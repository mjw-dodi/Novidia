const beats = {
  briefing: ["Briefing", "Executive dispatch"],
  reception: ["Academic reception", "Zurich · Academic reception"],
  institute: ["Research institute", "Zurich · Records room"],
  board: ["Evidence board", "Investigation desk"],
  verify: ["Verification", "Zurich · University records"],
  verdict: ["Verdict", "Executive decision"],
  epilogue: ["Epilogue", "Later · Secure dispatch"],
};

const nextQuestions = {
  briefing: "Choose an objective before meeting Lena and Clara.",
  reception: "Ask Lena how she arrived at the disputed result.",
  institute: "Find out when each team ran its experiment and where the methods came from.",
  board: "Compare the dates and determine what the overlap proves.",
  verify: "Ask the university or Anika to authenticate the dates independently.",
  verdict: "Decide whether the records implicate anyone and what Novidia should do.",
};

function createView({ C, state, choice, next, heading, label, select, card, optional,
  allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  const has = id => state.evidence.includes(id);
  const source = id => choice(`<span class="spot-code">${id}</span><span>${C.evidence[id].title}</span>${has(id) ? '<span aria-label="collected">✓</span>' : ""}`,
    "collect", id);
  const canVerify = has("C") && (has("A") || has("B"));

  function briefing() {
    return `<div class="scene dispatch" aria-hidden="true"></div><section class="section">
      ${label("CASE 03 / BRIEFING")}${heading("The Professor’s Paradox", "A public paper appears to contain a result Novidia never released. Find out why the work matches.")}
      ${dialogue("briefing")}
      <h2>What matters to you?</h2><div class="choice-grid">${Object.entries(C.objectives).map(([id, [title, detail]]) =>
        choice(`<b>${title}</b><small>${detail}</small>`, "objective", id, "", false, state.objective === id)).join("")}</div>
      <div class="actions">${next("Go to the reception", "reception", !state.objective)}</div></section>`;
  }

  function reception() {
    return `<section class="section">${label("INTERVIEW / RECEPTION")}
      ${heading("After the keynote", "Lena Park and policy adviser Clara Weiss are talking away from the crowd.")}
      ${state.approach ? dialogue(`reception-${state.approach}`, ["reception"]) : dialogue("reception")}
      ${state.approach ? `<h2>Reception records</h2><div class="actions">${source("E")}</div>
        ${optional("invitation")}` : `<h2>How do you open the interview?</h2><div class="choice-grid two">${Object.entries(C.approaches)
        .map(([id, text]) => choice(text, "approach", id)).join("")}</div>`}
      <div class="actions">${next("Visit the research institute", "institute", !state.approach)}</div></section>`;
  }

  function institute() {
    return `<section class="section">${label("INVESTIGATION / RESEARCH INSTITUTE")}
      ${heading("The institute records room", "Inspect Lena’s research materials and the signed Novidia records Anika brought.")}
      ${dialogue("institute")}
      <h2>Inspect the records</h2><div class="choice-grid">${["A", "B", "C"].map(source).join("")}</div>
      ${optional("consent")}${optional("audit")}
      <div class="actions">${next("Compare the records", "board")}</div></section>`;
  }

  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    const timeline = Object.keys(allEvidence()).sort((a, b) => parseInt(C.evidence[a].time) - parseInt(C.evidence[b].time));
    return `<section class="section">${label("ANALYSIS / SOURCES & TIMELINE")}
      ${heading("Evidence board", "Compare two independent sources. A matching result doesn’t tell you which way the information moved.")}
      <div class="callout"><b>People in the case</b><p>Dr. Lena Park · Independent researcher. Clara Weiss · Chip-policy adviser. Anika Rao · Novidia security chief.</p></div>
      <div class="pairing"><h2>What do these sources prove together?</h2><div class="choice-grid two">
        ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
        ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}</div>
        <div class="actions">${choice("Compare sources", "pair", "", "primary", state.evidence.length < 2)}</div></div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key =>
        `<li>${label(`${key.split("").join(" + ")} / INFERENCE`)}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}
      ${state.links.includes("CE") ? state.briefingFollowup ? dialogue("board-invitation") :
        `<div class="actions">${choice("Ask Clara about the closed briefing", "briefing-followup")}</div>` : ""}
      <h2>Case timeline <span class="count">${timeline.length}</span></h2><div class="cards">${timeline.map(card).join("")}</div>
      <div class="actions">${early ? choice("Return to investigation", "jump", state.unlocked, "primary") :
        next(state.route ? "Review verification" : "Seek independent verification", "verify")}</div></section>`;
  }

  function verify() {
    return `<section class="section">${label("TEST / CHAIN OF CUSTODY")}
      ${heading("Find an independent record", "The university can authenticate both the notebook deposit and the release of the preprint. Both routes are free.")}
      ${state.route ? dialogue(`verify-${state.route}`, ["verify"]) : dialogue("verify")}
      ${state.route ? `<div class="cards">${card("D")}</div>` : `<div class="choice-grid two">
        ${choice("Meet the university archivist", "verify", "university", "", !canVerify)}
        ${choice("Ask Anika to verify with university records", "verify", "security", "", !canVerify)}</div>`}
      ${!canVerify ? '<p class="note">Find the revision history and either the preprint or the notebook before requesting verification.</p>' : ""}
      ${optional("counsel")}
      <div class="actions">${choice("Return to the evidence board", "jump", "board")}
        ${next(state.route ? "Prepare your verdict" : "Prepare a verdict without verification", "verdict")}</div></section>`;
  }

  function verdict() {
    const v = state.verdict;
    const proof = v.proof.filter(Boolean);
    const responses = C.allowedResponses[v.suspect] || [];
    return `<section class="section">${label("DECISION / EXECUTIVE SIGN-OFF")}
      ${heading("Make your finding", "Say what the benchmark overlap proves, support your claim, and choose how Novidia should respond.")}
      ${select("suspect", "What is your conclusion?", C.suspects, v.suspect)}
      ${!v.suspect ? "" : v.suspect === "defer" ? `<p class="callout">${C.deferPreview}</p>` : `
        <div class="choice-grid two">${select("method", "How did the results overlap?", C.methods, v.method)}
          ${select("motive", "Why did it happen?", C.motives, v.motive)}</div>
        <fieldset><legend>Proof slots · Attach 2–3 different sources</legend>
          <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}${i === 2 ? " (optional)" : ""}`, allEvidence(), v.proof[i] || "")).join("")}</div>
          ${new Set(proof).size !== proof.length ? '<p class="note proof-error">Choose a different source for each slot.</p>' : ""}
        </fieldset>
        <fieldset><legend>Confidence in your finding</legend>
          <div class="actions">${Object.entries(confidenceLevels).map(([id, text]) => choice(text, "confidence", id, "small", false, (v.confidence || "tentative") === id)).join("")}</div>
        </fieldset>
        ${select("response", "What should Novidia do?", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
        ${responses.includes(v.response) ? `<p class="callout">${C.responses[v.response].detail}</p>` : ""}`}
      <div class="actions">${choice("Review decision →", "review", "", "primary", !C.validVerdict({ ...v, proof }))}</div></section>`;
  }

  function epilogue() {
    const result = C.outcomes[state.outcome];
    const { security, reputation, trust, orchid } = state.campaign;
    const { suspect, response, proof } = state.verdict;
    const objectiveMet = state.outcome === "confirmed" && (response === "collaborate" || (state.objective === "credit" && response === "credit"));
    return `<section class="section">${label(result.tag)}${heading(result.title, result.text)}
      ${state.outcome === "unproven" && !C.proven(proof) ? "<p>To substantiate the chronology, cite the revision history, the certified university archive, and the preprint or notebook.</p>" : ""}
      ${state.outcome === "unproven" && !C.soundTheory(state.verdict) ? "<p>The method or motive you chose did not support a finding of independent research.</p>" : ""}
      <p>${C.consequence(state)}</p>
      <p class="note">Personal objective: ${C.objectives[state.objective][0]} · ${objectiveMet ? "Met" : "Not met"}.</p>
      <p class="note">Finding: ${C.suspects[suspect]}${proof.length ? ` · Cited proof: ${proof.join(" + ")}` : ""}.</p>
      <h2>A different leak</h2>${dialogue("epilogue")}
      <p class="note">Novidia Security authenticated the leaked revision. The match does not identify a sender or establish a new link in the ORCHID chain.</p>
      <div class="metrics"><div>${label("IP SECURITY")}<b>${security}<small> / 100</small></b></div>
        <div>${label("REPUTATION")}<b>${reputation}<small> / 100</small></b></div>
        <div>${label("ORCHID LINKS")}<b>${orchid.length}<small> / 4 authenticated</small></b></div></div>
      <div class="trust">${["Lena", "Clara", "Anika"].map(name => `<span><b>${name}</b> ${trustNames[trust[name] + 2]}</span>`).join("")}</div>
      <div class="actions">${choice("Case files", "campaign", "", "primary")}</div></section>`;
  }

  return {
    renderBeat: { briefing, reception, institute, board, verify, verdict, epilogue },
    phone: {
      contacts: "<h3>Secure contacts</h3><p><b>Anika Rao:</b> Novidia security chief and records liaison.</p><p><b>Dr. Lena Park:</b> Independent researcher.</p><p><b>Clara Weiss:</b> Chip-policy adviser.</p><p><b>Eva Keller:</b> University archivist.</p>",
      messages: `<h3>Secure messages</h3><p><b>Anika:</b> A match is not a direction of travel. Start with the earliest independently dated copy.</p>
        ${state.route ? "<p><b>University records:</b> Certified notebook deposit and preprint release on file.</p>" : ""}
        ${state.outcome ? "<p><b>Anika:</b> We authenticated the private March 20 revision in a later ORCHID document. Separate incident; sender unknown.</p>" : ""}`,
      journal: `<h3>Case 03 · ${beats[state.stage][0]}</h3><p>${state.outcome ? C.outcomes[state.outcome].text : nextQuestions[state.stage]}</p>
        ${state.evidence.length ? `<div class="cards">${Object.keys(allEvidence()).map(card).join("")}</div>` : "<p>No sources collected yet.</p>"}`,
    },
  };
}

function handleAction({ action, value, C, state, save, card, updateNotice, render, cueDialogue }) {
  if (action === "objective") {
    if (Object.hasOwn(C.objectives, value)) { state.objective = value; save(); render(); }
    return true;
  }
  if (action === "approach") {
    if (C.chooseApproach(state, value)) { save(); render("dialogue"); cueDialogue(); }
    return true;
  }
  if (action === "briefing-followup") {
    if (state.links.includes("CE") && !state.briefingFollowup) {
      state.briefingFollowup = true;
      save();
      render("dialogue");
      cueDialogue();
    }
    return true;
  }
  if (action === "verify") {
    if (C.verify(state, value)) {
      save();
      updateNotice(card("D"), "Source collected: Corroborating university archive");
      cueDialogue(false);
    }
    return true;
  }
  return false;
}

export { beats, nextQuestions, createView, handleAction };
