const beats = {
  briefing: ["Briefing", "Las Vegas · Executive dispatch"],
  rehearsal: ["Launch stage", "Main stage · Dress rehearsal"],
  command: ["Incident command", "Secure operations · Design vault"],
  board: ["Evidence board", "Investigation desk"],
  verdict: ["Boardroom", "Emergency board session"],
  epilogue: ["Epilogue", "Season one · Final dispatch"],
};

const nextQuestions = {
  briefing: "Choose your objective and read the ORCHID threat.",
  rehearsal: "Ask Tess what she deleted, then check which system her account could reach.",
  command: "Authenticate the export approval and compare it with records from each side of the deal.",
  board: "Test what the records show about the client, the intermediary and the missing clip.",
  verdict: "Decide what you can prove and how to contain the launch risk.",
};

const escape = value => value.replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

function createView({ C, state, choice, next, heading, label, select, card, optional, allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  const source = (id, text) => choice(text || C.evidence[id].title, "collect", id, "small", state.evidence.includes(id));
  const actions = content => `<div class="actions">${content}</div>`;
  const panel = (tag, title, intro, content) =>
    `<section class="section">${label(tag)}${heading(title, intro)}${content}</section>`;
  const leads = state.campaign.orchid;
  const leadList = leads.length ? `<ul class="links">${leads.map(lead => `<li>${escape(lead)}</li>`).join("")}</ul>` :
    "<p>No authenticated ORCHID leads carried forward. The records in this case are available either way.</p>";

  function roster() {
    return `<div class="roster">${[
      ["adrian", "Strategy chief · Authorizes strategy-office work"],
      ["tess", "Communications director · Runs show production"],
      ["clara", "Policy adviser · Investigating the intermediary"],
    ].map(([id, role]) => `<div><svg class="character-art" viewBox="0 0 96 104" aria-hidden="true"><use href="${C.cast[id].portrait}"></use></svg><div><b>${C.cast[id].name}</b><small>${role}</small></div></div>`).join("")}</div>`;
  }

  function briefing() {
    const locked = state.unlocked !== "briefing";
    return panel("CASE 06 · LAS VEGAS", "The Final Keynote", "The audience is waiting. ORCHID has given Novidia’s board until the opening cue.", `
      ${dialogue("briefing")}
      ${actions(source("H", "Read the ORCHID threat"))}
      <h2>People in the case</h2>${roster()}
      ${locked ? `<h2>Personal objective</h2><p>${C.objectives[state.objective]}</p>` : `
        <h2>Choose a personal objective</h2><div class="choice-grid">${Object.entries(C.objectives).map(([id, title]) =>
          choice(title, "objective", id, "", false, state.objective === id)).join("")}</div>`}
      ${actions(next("Go to the launch stage", "rehearsal", !state.objective))}`);
  }

  function rehearsal() {
    return panel("LAUNCH STAGE · LAST CUE", "At the launch stage", "A rehearsal file disappeared minutes before the threat. Tess Morgan is at the production desk.", `
      ${state.interview ? dialogue(`tess-${state.interview}`, ["rehearsal"]) : dialogue("rehearsal")}
      ${state.interview ? actions(source("B", "Check Tess’s production access chronology")) : `
        <h2>How do you ask about the deletion?</h2>
        ${actions(choice("Ask Tess privately", "interview", "private") + choice("Put the question on the record", "interview", "formal"))}`}
      ${optional("rehearsal")}
      ${actions(next("Go to incident command", "command"))}`);
  }

  function command() {
    return panel("INCIDENT COMMAND · ACCESS SUSPENDED", "Trace the design package", "Use either approval record to establish who authorized the export. Then read the records from the two sides of the transaction.", `
      ${dialogue("command")}
      <h2>Verify the approval</h2>
      ${actions(source("A", "Verify with Novidia security") + source("F", "Verify through independent escrow"))}
      <h2>Trace the intermediaries</h2>
      ${actions(source("C") + source("D") + source("E"))}
      <details><summary>Authenticated ORCHID leads carried forward</summary>${leadList}</details>
      ${actions(next("Open the evidence board", "board"))}`);
  }

  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    return panel("ANALYSIS · SOURCES AND TIMELINE", "Evidence board", "Compare independent sources. A linked claim is an inference, not a finding.", `
      <h2>People in the case</h2>${roster()}
      <div class="pairing"><h2>What do these sources show together?</h2><div class="choice-grid two">
        ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
        ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}</div>
        ${actions(choice("Compare sources", "pair", "", "primary", state.evidence.length < 2))}
      </div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key =>
        `<li>${label(`${key.split("").join(" + ")} / INFERENCE`)}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}
      <h2>Case timeline <span class="count">${state.evidence.length}</span></h2>
      ${state.evidence.length ? `<div class="cards">${[...state.evidence].sort((a, b) => C.evidence[a].time.localeCompare(C.evidence[b].time)).map(card).join("")}</div>` :
        "<p>No sources collected yet.</p>"}
      ${actions(early ? choice("Return to investigation", "jump", state.unlocked, "primary") :
        next("Present your findings to the board", "verdict"))}`);
  }

  function verdict() {
    const v = state.verdict;
    const proof = v.proof.filter(Boolean);
    const responses = C.allowedResponses[v.suspect] || [];
    const duplicate = new Set(proof).size !== proof.length;
    return panel("EXECUTIVE DECISION · BOARDROOM", "Make your finding", "Tell the board who, if anyone, orchestrated the threat. Then decide what to do about it.", `
      ${dialogue("boardroom")}
      ${select("suspect", "Who orchestrated the threat?", C.suspects, v.suspect)}
      ${responses.length ? `<div class="choice-grid two">
        ${select("method", "How did it happen?", C.methods, v.method)}
        ${select("motive", "Why did they do it?", C.motives, v.motive)}</div>
        <fieldset><legend>Proof slots · Attach 2–3 different sources</legend>
          <p class="note">To connect the design to the intermediary, show who approved the export, who hired the intermediary, and what the intermediary received.</p>
          <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}${i === 2 ? " (optional)" : ""}`, allEvidence(), v.proof[i] || "")).join("")}</div>
          ${duplicate ? '<p class="note proof-error">Choose a different source or clear the duplicate.</p>' : ""}
        </fieldset>
        <fieldset><legend>Confidence in your finding</legend>
          ${actions(Object.entries(confidenceLevels).map(([id, text]) =>
            choice(text, "confidence", id, "small", false, (v.confidence || "tentative") === id)).join(""))}
        </fieldset>
        <h2>Contain the launch risk</h2>
        ${select("response", "Response", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
        ${responses.includes(v.response) ? `<p class="note">${C.responses[v.response].detail}</p>` : ""}` : ""}
      ${v.suspect === "defer" ? `<p class="callout">${C.deferPreview}</p>` : ""}
      ${actions(choice("Review decision →", "review", "", "primary", !C.canReview({ ...v, proof })))}`);
  }

  function epilogue() {
    const { title, status, scene } = C.outcomes[state.outcome];
    const { security, reputation, trust } = state.campaign;
    const v = state.verdict;
    const correct = state.finding === "substantiated";
    const missing = C.missingProof(v.proof);
    const goalMet = state.objective === "protect" ? security >= 70 && correct :
      correct && v.response === ({ disclose: "expose", cooperate: "cooperate" })[state.objective];
    const responseText = correct ? {
      expose: "The public-only keynote went ahead. Counsel published the verified findings and sent the complete records to regulators.",
      cooperate: "The technical launch was postponed. Counsel secured supervised witness cooperation without promising immunity.",
      refer: "The board held the launch and sent the evidence to counsel under seal.",
    }[v.response] : v.response === "expose" ?
      "The board withdrew the public accusation. The technical launch stayed on hold while counsel reviewed the records." :
      "Anika held the technical launch and restricted access. The board kept the inquiry open without a substantiated finding.";

    return panel("SEASON ONE · FINAL REPORT", title, status, `
      ${dialogue(scene)}
      <p>${responseText}</p>
      ${state.finding === "unsupported" ? `<p>${missing.length ? `Your citations didn’t establish ${missing.join("; ")}.` :
        "Your cited records didn’t support the method or motive you gave the board."}</p>` : ""}
      <div class="metrics">
        <div>${label("IP SECURITY")}<b>${security}<small> / 100</small></b></div>
        <div>${label("REPUTATION")}<b>${reputation}<small> / 100</small></b></div>
        <div>${label("AUTHENTICATED ORCHID TRAIL")}<b>${C.seasonLeadCount(leads)}<small> / ${C.seasonLeadTypes.length}</small></b></div>
      </div>
      <h2>Trust updates</h2><div class="trust">${["Anika", "Tess", "Clara"].map(name => `<span><b>${name}</b> ${trustNames[(trust[name] || 0) + 2]}</span>`).join("")}</div>
      <h2>Case recap</h2><dl class="recap">
        <dt>Objective</dt><dd>${C.objectives[state.objective]} · ${goalMet ? "Met" : "Not met"}</dd>
        <dt>Finding</dt><dd>${C.suspects[v.suspect]} · ${state.finding}</dd>
        <dt>Response</dt><dd>${C.responses[v.response]?.label || "Hold the launch without a finding"}</dd>
        ${v.proof.length ? `<dt>Cited sources</dt><dd>${v.proof.map(id => C.evidence[id].title).join("; ")}</dd>` : ""}
        <dt>Collected sources</dt><dd>${Object.values(allEvidence()).join("; ") || "None"}</dd>
      </dl>
      <details><summary>Authenticated ORCHID leads</summary>${leadList}</details>
      ${actions(choice("Return to title", "title") + choice("Case files", "campaign") + choice("Replay case →", "replay", "", "primary"))}`);
  }

  return {
    renderBeat: { briefing, rehearsal, command, board, verdict, epilogue },
    phone: {
      contacts: `<h3>Keynote contacts</h3><p><b>Anika Rao:</b> Novidia chief security officer.</p>${roster()}`,
      messages: '<h3>Secure messages</h3><p><b>Anika Rao:</b> The demo is on hold. Before we name anyone, check the export approval and both ends of the delivery.</p>',
      journal: `<h3>Case 06 · ${beats[state.stage][0]}</h3><p>${nextQuestions[state.stage] || C.outcomes[state.outcome].status}</p>
        ${state.evidence.length ? `<div class="cards">${Object.keys(allEvidence()).map(card).join("")}</div>` : "<p>No sources collected yet.</p>"}
        <details><summary>Authenticated ORCHID leads</summary>${leadList}</details>`,
    },
  };
}

function handleAction({ action, value, C, state, save, render, cueDialogue }) {
  if (action === "objective" && state.stage === "briefing" && state.unlocked === "briefing" && Object.hasOwn(C.objectives, value)) {
    state.objective = value;
    save();
    render();
    return true;
  }
  if (action === "interview" && state.stage === "rehearsal" && !state.interview && ["private", "formal"].includes(value)) {
    state.interview = value;
    save();
    render("dialogue");
    cueDialogue();
    return true;
  }
  return false;
}

export { beats, createView, handleAction, nextQuestions };
