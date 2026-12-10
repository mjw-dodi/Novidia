function createView({ C, state, choice, next, heading, label, select, card, optional, allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  const has = id => state.evidence.includes(id);
  const actions = (...buttons) => `<div class="actions">${buttons.join("")}</div>`;
  const inspect = (text, id) => choice(text, "collect", id, "small", has(id));
  const roster = `<div class="roster">
    <div><span class="portrait" aria-hidden="true">SM</span><div><b>Sofia Marin</b><small>Foundation director</small></div></div>
    <div><span class="portrait" aria-hidden="true">LB</span><div><b>Lucia Bellini</b><small>Foundation archivist</small></div></div>
    <div><span class="portrait anika" aria-hidden="true">AR</span><div><b>Anika Rao</b><small>Novidia chief security officer</small></div></div>
  </div>`;
  const evidenceCards = () => `<div class="cards">${[...state.evidence].sort((a, b) => C.evidence[a].time.localeCompare(C.evidence[b].time)).map(card).join("")}</div>`;

  function briefing() {
    return `<section class="section">${label("CASE 04 · INCIDENT REPORT")}
      ${heading("The Woman Who Knew Too Much", "Venice, just before the foundation’s charity gala.")}
      ${dialogue("briefing")}${actions(next("Attend the gala", "gala"))}</section>`;
  }

  function gala() {
    return `<section class="section">${label("VENICE · FOUNDATION GALA")}
      ${heading("Charity gala", "Sofia catches you by the auction floor.")}
      ${dialogue("gala")}
      ${actions(inspect("Open the invitation in your jacket", "E"))}
      ${optional("confidence")}
      ${actions(next("Visit the auction archive", "archive"))}</section>`;
  }

  function archive() {
    return `<section class="section">${label("VENICE · AUCTION ARCHIVE")}
      ${heading("Auction archive", "Check what the invitation copies said and who opened the private version.")}
      ${dialogue("archive")}
      ${actions(inspect("Read the auction provenance record", "A"), inspect("Check the shipment-access ledger", "B"), inspect("Inspect the duplicate invitation", "C"))}
      ${actions(next("Verify the broker’s message", "verify"))}</section>`;
  }

  function verify() {
    return `<section class="section">${label("VENICE · SECURE LINE")}
      ${heading("Verify the transfer", "Who received the private routing insert?")}
      ${has("D") ? dialogue(state.receiptScene, ["verify"]) : dialogue("verify")}
      ${has("D") ? "" : actions(
        choice("Ask Anika to request the original", "verify-broker", "anika"),
        choice("Have Lucia submit the archive’s copy reference", "verify-broker", "archive", "", !has("A"))
      )}
      ${!has("A") && !has("D") ? '<p class="note">Lucia needs the provenance record before she can submit the copy reference.</p>' : ""}
      ${actions(next(has("D") ? "Open the evidence board" : "Open the board without verifying", "board"))}</section>`;
  }

  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    return `<section class="section">${label("ANALYSIS / SOURCES & TIMELINE")}
      ${heading("Evidence board", "Connect what was private, who opened it and what the broker received.")}
      <h2>People in the case</h2>${roster}
      <div class="pairing"><h2>What do these sources prove together?</h2><div class="choice-grid two">
        ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
        ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}
      </div>${actions(choice("Compare sources", "pair", "", "primary", state.evidence.length < 2))}</div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key => `<li>${label(`${key.split("").join(" + ")} / INFERENCE`)}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}
      <h2>Case timeline <span class="count">${state.evidence.length}</span></h2>${evidenceCards()}
      ${actions(early ? choice("Return to investigation", "jump", state.unlocked, "primary") : next("Prepare your verdict", "verdict"))}</section>`;
  }

  function verdict() {
    const v = state.verdict;
    const proof = v.proof.filter(Boolean);
    const options = Object.fromEntries(Object.entries(allEvidence()).filter(([id]) => id !== "E"));
    const responses = C.allowedResponses[v.suspect] || [];
    return `<section class="section">${label("DECISION / EXECUTIVE SIGN-OFF")}
      ${heading("Make your finding", "Decide whether someone leaked the shipment destination, what proves it and how Novidia should respond.")}
      ${select("suspect", "Who leaked the destination?", C.suspects, v.suspect)}
      ${v.suspect && v.suspect !== "defer" ? `
        <div class="choice-grid two">${select("method", "How did it happen?", C.methods, v.method)}${select("motive", "Why did it happen?", C.motives, v.motive)}</div>
        <fieldset><legend>Proof slots · Cite all three records to prove a paid transfer</legend>
          <p class="note">Cite the auction provenance record for the private destination, the shipment-access ledger for verified access, and the authenticated broker message for delivery and payment. You can submit with two sources, but a paid transfer finding will remain unproven.</p>
          <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}`, options, v.proof[i] || "")).join("")}</div>
          ${new Set(proof).size !== proof.length ? '<p class="note proof-error">A source can only fill one proof slot.</p>' : ""}
        </fieldset>
        <fieldset><legend>Confidence in your finding</legend>
          ${actions(...Object.entries(confidenceLevels).map(([id, text]) => choice(text, "confidence", id, "small", false, (v.confidence || "tentative") === id)))}
        </fieldset>
        ${select("response", "Response", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
        ${responses.includes(v.response) ? `<div class="callout"><b>Proposed action</b><p>${C.responses[v.response].detail}</p></div>` : ""}
      ` : ""}
      ${v.suspect === "defer" ? `<div class="callout"><b>Proposed action</b><p>${C.deferPreview}</p></div>` : ""}
      ${actions(choice("Review decision →", "review", "", "primary", !C.canRenderVerdict(state, proof)))}</section>`;
  }

  function epilogue() {
    const { security, reputation, trust, orchid } = state.campaign;
    const { title, tag } = C.outcomes[state.outcome];
    const v = state.verdict;
    const missing = C.missingProof(v.proof);
    return `<section class="section">${label(tag)}${heading(title, "The morning after the gala.")}
      ${dialogue(state.outcome)}
      ${state.outcome === "unproven" && missing.length ? `<p>Missing citations: ${missing.map(id => C.evidence[id].title).join("; ")}.</p>` : ""}
      ${state.outcome === "unproven" && !C.transferTheory(v) ? "<p>Your theory did not support deliberate transfer to the broker for payment.</p>" : ""}
      <div class="metrics"><div>${label("IP SECURITY")}<b>${security}<small> / 100</small></b></div>
      <div>${label("REPUTATION")}<b>${reputation}<small> / 100</small></b></div>
      <div>${label("ORCHID LINKS")}<b>${orchid.length}<small> / 4 authenticated</small></b></div></div>
      <p class="note">${orchid.length ? orchid.join("; ") : "You haven’t verified an ORCHID lead yet."}</p>
      <h2>Trust updates</h2><div class="trust">${["Sofia", "Anika"].map(name => `<span><b>${name}</b> ${trustNames[(trust[name] || 0) + 2]}</span>`).join("")}</div>
      <h2>Case recap</h2><dl class="recap">
        <dt>Conclusion</dt><dd>${C.suspects[v.suspect]}</dd>
        ${v.suspect === "defer" ? "" : `<dt>Proposed response</dt><dd>${C.responses[v.response].label}</dd><dt>Cited proof</dt><dd>${v.proof.join(" + ")}</dd>`}
        <dt>Collected sources</dt><dd>${Object.values(allEvidence()).join("; ") || "None"}</dd>
      </dl>
      ${actions(choice("Return to title", "title"), choice("Case files", "campaign"), choice("Replay case →", "replay", "", "primary"))}</section>`;
  }

  return {
    renderBeat: { briefing, gala, archive, verify, board, verdict, epilogue },
    phone: {
      contacts: `<h3>Secure contacts</h3>${roster}`,
      messages: `<h3>Secure messages</h3><p><b>Anika Rao:</b> The routing insert’s number matters. Match it across independent sources.</p>
        ${has("D") ? "<p><b>Novidia counsel:</b> The broker’s message and payment have been authenticated.</p>" : ""}`,
      journal: `<h3>Case 04 · ${C.beats[state.stage][0]}</h3>${state.evidence.length ? evidenceCards() : "<p>No sources collected yet.</p>"}`,
    },
  };
}

function handleAction({ action, value, C, state, save, updateNotice, card, cueDialogue }) {
  if (action !== "verify-broker") return false;
  if (state.stage !== "verify" || state.evidence.includes("D") ||
    (value !== "anika" && (value !== "archive" || !state.evidence.includes("A")))) return true;
  state.receiptScene = value === "archive" ? "receipt-archive" : "receipt";
  C.collect(state, "D");
  save();
  updateNotice(card("D"), "Source collected: Authenticated broker message");
  cueDialogue(false);
  return true;
}

export { createView, handleAction };
