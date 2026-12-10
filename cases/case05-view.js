const beats = {
  briefing: ["Briefing", "Geneva · Summit command"],
  corridor: ["Private corridor", "Geneva · Delegate wing"],
  records: ["Records room", "Geneva · Summit secretariat"],
  verify: ["Verification", "Geneva · Secure line"],
  board: ["Evidence board", "Investigation desk"],
  verdict: ["Verdict", "Executive decision"],
  epilogue: ["Epilogue", "After the summit"],
};

const nextQuestions = {
  briefing: "Choose a personal objective before approaching Clara.",
  corridor: state => state.interview
    ? "Clara has explained her access. Check the official distribution manifest in the records room."
    : "Ask Clara how she knew what was in the memo.",
  records: "Compare the broker’s copy with the copies the summit issued.",
  verify: "Find independent records of Clara’s authority and the transfer.",
  board: "Compare the fingerprints and the transfer record. Does either implicate Clara?",
  verdict: "Decide what the evidence supports and how to respond.",
};

const objectives = { protect: "Protect the liaison’s identity", prove: "Build a finding that will stand up to review" };
const approaches = { private: "Offer to speak in confidence", direct: "Ask how she got the memo" };
const routes = { counsel: "Ask Novidia counsel", liaison: "Use Clara’s ministry introduction" };

function createView({ C, state, choice, next, heading, label, select, card, optional, allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  const sources = allEvidence();
  const { campaign, verdict: v } = state;
  const cards = () => Object.keys(sources).length ? `<div class="cards">${Object.keys(sources).map(card).join("")}</div>` : "<p>No sources collected yet.</p>";

  function briefing() {
    return `<section class="section">${label("CASE 05 · INCIDENT REPORT")}
      ${heading("The Summit of Secrets", "At Geneva’s international semiconductor summit, a restricted policy memo has surfaced on the black market. Clara Weiss knows what’s in it. Find out how the memo got out before security detains her.")}
      ${dialogue("briefing")}
      <p class="note">IP security: ${campaign.security}/100 · Reputation: ${campaign.reputation}/100 · Authenticated ORCHID leads: ${campaign.orchid.length}</p>
      <h2>Personal objective</h2>${state.unlocked === "briefing" ? `<div class="actions">${Object.entries(objectives).map(([id, text]) =>
        choice(text, "objective", id, state.objective === id ? "selected" : "", false, state.objective === id)).join("")}</div>` : `<p>${objectives[state.objective]}</p>`}
      <div class="actions">${next("Find Clara", "corridor", !state.objective)}</div></section>`;
  }

  function corridor() {
    return `<section class="section">${label("10:35 CET · DELEGATE WING")}
      ${heading("The private corridor", "Clara steps away from the press. She knows why you’re here.")}
      ${state.interview ? dialogue(`corridor-${state.interview}`, ["corridor"]) : dialogue("corridor")}
      ${state.interview ? optional("privacy") : `<div class="choice-grid two">${Object.entries(approaches).map(([id, text]) => choice(text, "interview", id)).join("")}</div>`}
      <div class="actions">${next("Visit the records room", "records", !state.interview)}</div></section>`;
  }

  function records() {
    return `<section class="section">${label("10:50 CET · SECRETARIAT")}
      ${heading("The records room", "The summit marks every restricted copy differently. Compare the official release register and the recovered copy before deciding who had access.")}
      ${dialogue("records")}
      <div class="choice-grid two">${[["A", "Inspect the distribution manifest"], ["C", "Compare document fingerprints"]].map(([id, text]) =>
        choice(state.evidence.includes(id) ? `${text} · Collected` : text, "collect", id)).join("")}</div>
      <div class="actions">${next("Check with independent sources", "verify")}</div></section>`;
  }

  function verify() {
    const ready = state.evidence.includes("A");
    return `<section class="section">${label("11:10 CET · SECURE LINE")}
      ${heading("Verify the records", "The issuing ministry can confirm Clara’s authority. The relay operator, not Novidia Strategy, holds the transfer receipt.")}
      ${state.route ? dialogue(`verify-${state.route}`, ["verify"]) : dialogue("verify")}
      ${state.route ? '<p class="note">The validated authorization and authenticated transfer record are in your journal.</p>' : `
        <div class="choice-grid two">${Object.entries(routes).map(([id, text]) => choice(text, "verify", id, "", !ready)).join("")}</div>
        ${ready ? "" : '<p class="note">Either route needs the official distribution manifest from the records room.</p>'}`}
      ${optional("safeguard")}
      <div class="actions">${next(state.route ? "Open the evidence board" : "Open the board without verification", "board")}</div></section>`;
  }

  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    return `<section class="section">${label("ANALYSIS · SOURCES & TIMELINE")}
      ${heading("Evidence board", "Test which copy went to the broker, who transferred it and whether Clara had permission to read the memo.")}
      ${cards()}
      <fieldset><legend>Connect two independent sources</legend>
        <div class="choice-grid two">${select("pair-first", "First source", sources, pairSelection[0])}${select("pair-second", "Second source", sources, pairSelection[1])}</div>
        <div class="actions">${choice("Test connection", "pair", "", "primary", state.evidence.length < 2)}</div>
      </fieldset>
      ${state.links.length ? `<h2>Established connections</h2><ul>${state.links.map(id => `<li>${C.connections[id]}</li>`).join("")}</ul>` : ""}
      <div class="actions">${early ? choice("Return to investigation", "jump", state.unlocked, "primary") : next("Prepare your verdict", "verdict")}</div></section>`;
  }

  function verdict() {
    const proof = v.proof.filter(Boolean);
    const deferring = v.suspect === "defer";
    const responses = C.allowedResponses[v.suspect] || [];
    return `<section class="section">${label("DECISION · EXECUTIVE SIGN-OFF")}
      ${heading("Make your finding", "Choose who or what leaked the memo, cite your evidence and decide what Novidia should do.")}
      ${select("suspect", "Who or what leaked the memo?", C.suspects, v.suspect)}
      ${!v.suspect || deferring ? "" : `
        <div class="choice-grid two">${select("method", "How did the leak happen?", C.methods, v.method)}${select("motive", "Why did it happen?", C.motives, v.motive)}</div>
        <fieldset><legend>Proof slots · Attach 2–3 different sources</legend>
          <p class="note">For an account finding, show who had authorization, which copy leaked and who transferred it.</p>
          <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}${i === 2 ? " (required for a confirmed finding)" : ""}`, sources, v.proof[i] || "")).join("")}</div>
          ${new Set(proof).size !== proof.length ? '<p class="note proof-error">A source can only fill one proof slot.</p>' : ""}
        </fieldset>
        <fieldset><legend>Confidence in your finding</legend><div class="actions">${Object.entries(confidenceLevels).map(([id, name]) =>
          choice(name, "confidence", id, "small", false, (v.confidence || "tentative") === id)).join("")}</div></fieldset>
        ${select("response", "Response", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
        ${responses.includes(v.response) ? `<p class="note">${C.responses[v.response].detail}</p>` : ""}`}
      ${deferring ? `<p class="note">${C.deferPreview}</p>` : ""}
      <div class="actions">${choice("Review decision →", "review", "", "primary", !C.canReview(state, { ...v, proof }))}</div></section>`;
  }

  function epilogue() {
    const { title, text } = C.outcomes[state.outcome];
    const met = state.objective === "protect" ? v.response !== "public" : state.outcome === "confirmed";
    const missing = C.requiredProof.filter(id => !v.proof.includes(id));
    return `<section class="section">${label("CONFIDENTIAL FIELD REPORT")}${heading(title, text)}
      ${state.outcome === "unproven" ? `<p>${missing.length ? `Missing citations: ${missing.map(id => C.evidence[id].title).join("; ")}.` : "The cited records don’t support your chosen method or motive."}</p>` : ""}
      ${dialogue(state.outcome === "incorrect" && v.response === "public" ? "ending-public" : `ending-${state.outcome}`)}
      <div class="metrics"><div>${label("IP SECURITY")}<b>${campaign.security}/100</b></div><div>${label("REPUTATION")}<b>${campaign.reputation}/100</b></div><div>${label("ORCHID LEADS")}<b>${campaign.orchid.length}/4</b></div></div>
      ${campaign.orchid.length ? `<ul>${campaign.orchid.map(item => `<li>${item}</li>`).join("")}</ul>` : "<p>No authenticated ORCHID leads on file.</p>"}
      <h2>Case recap</h2><dl class="recap"><dt>Objective</dt><dd>${objectives[state.objective]} · ${met ? "Met" : "Not met"}</dd>
      <dt>Finding</dt><dd>${C.suspects[v.suspect]}</dd><dt>Response</dt><dd>${C.responses[v.response || "restrict"].label}</dd>
      <dt>Verification</dt><dd>${routes[state.route] || "Skipped"}</dd><dt>Clara’s trust</dt><dd>${trustNames[(campaign.trust.Clara || 0) + 2]}</dd></dl>
      <div class="actions">${choice("Case files", "campaign")}${choice("Return to title", "title")}${choice("Replay case →", "replay", "", "primary")}</div></section>`;
  }

  return {
    renderBeat: { briefing, corridor, records, verify, board, verdict, epilogue },
    phone: {
      agenda: `<h3>Summit agenda</h3><p>Interview Clara, check the release records and verify the transfer. Essential evidence is free.</p>
        <ul>${Object.entries(C.optional).map(([id, item]) => `<li>${item.title} · ${state.optionals.includes(id) ? "Complete" : "Not used"}</li>`).join("")}</ul>`,
      contacts: "<h3>Summit contacts</h3><p><b>Anika Rao</b> · Novidia chief security officer</p><p><b>Clara Weiss</b> · International chip-policy adviser</p>",
      messages: `<h3>Secure messages</h3><p><b>Anika:</b> Hold the regular press briefing until we know which copy leaked.</p>${state.route ? "<p><b>Counsel:</b> The issuing ministry and relay operator have independently confirmed their records.</p>" : ""}`,
      journal: `<h3>Case 05 · ${beats[state.stage][0]}</h3>${cards()}`,
    },
  };
}

function handleAction({ action, value, C, state, save, updateNotice, card, render, cueDialogue }) {
  if (action === "objective" && state.unlocked === "briefing" && Object.hasOwn(objectives, value)) {
    state.objective = value;
    save();
    render();
    return true;
  }
  let ids;
  if (action === "interview" && state.stage === "corridor" && !state.interview && Object.hasOwn(approaches, value)) {
    state.interview = value;
    ids = ["E"];
  } else if (action === "verify" && state.stage === "verify" && !state.route && state.evidence.includes("A") && Object.hasOwn(routes, value)) {
    state.route = value;
    ids = ["B", "D"];
  } else return false;
  ids.forEach(id => C.collect(state, id));
  save();
  updateNotice(ids.map(card).join(""), `${ids.length === 1 ? "Source" : "Sources"} collected: ${ids.map(id => C.evidence[id].title).join("; ")}`);
  cueDialogue(false);
  return true;
}

export { beats, nextQuestions, createView, handleAction };
