const objectives = { discretion: "Keep the source out of the story", candor: "Correct the record publicly" };
const approaches = { direct: "Ask where she heard it", private: "Offer to talk away from the crowd" };
const routes = { sponsor: "Check with the sponsor’s producer", security: "Have Anika trace the preview" };

export const beats = {
  briefing: ["Briefing", "EXECUTIVE DISPATCH"], afterparty: ["Afterparty", "KEYNOTE AFTERPARTY"],
  rehearsal: ["Rehearsal desk", "SPONSOR PRODUCTION DESK"], board: ["Evidence board", "SOURCES & TIMELINE"],
  verify: ["Verification", "CHECK THE THEORY"], verdict: ["Verdict", "EXECUTIVE SIGN-OFF"], epilogue: ["Aftermath", "FIELD REPORT"],
};
export const nextQuestions = {
  briefing: "Why does a journalist know an unreleased codename?",
  afterparty: "What can Maya tell you about the origin of her question?",
  rehearsal: "What was said in rehearsal, and what made it out of the room?",
  board: "Which independent sources explain what Maya knew?",
  verify: "Can someone corroborate the public export and check design-room access?",
  verdict: "What finding can you support, and how will you handle it?",
};

export function createView({ C, state, choice, next, heading, label, select, card, optional, allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  const section = body => `<section class="section">${body}</section>`;
  const actions = body => `<div class="actions">${body}</div>`;
  const dispatch = caption => `<div class="scene dispatch"><span class="scene-caption">${caption}</span></div>`;
  const buttons = (options, action, selected) => actions(Object.entries(options).map(([id, text]) =>
    choice(text, action, id, selected === id ? "selected" : "", false, selected === id)).join(""));
  const collect = (id, text) => choice(text + (state.evidence.includes(id) ? " ✓" : ""), "collect", id);
  const timeline = () => `<h2>Case timeline <span class="count">${state.evidence.length}</span></h2><div class="cards">${[...state.evidence]
    .sort((a, b) => C.evidence[a].time.localeCompare(C.evidence[b].time)).map(card).join("")}</div>`;

  function briefing() {
    return dispatch("01 / SAN FRANCISCO · KEYNOTE NIGHT") + section(
      heading("The Woman in the Leather Jacket", "A journalist wants a comment on an unreleased chip. Find out what got out before Novidia points a finger.") +
      dialogue("briefing") +
      "<h2>People in the case</h2><p>Maya Voss · Investigative journalist<br>Tess Morgan · Executive communications<br>Anika Rao · Chief security officer</p>" +
      (state.unlocked === "briefing" ? "<h2>Choose a personal objective</h2>" + buttons(objectives, "objective", state.objective) :
        `<h2>Personal objective</h2><p>${objectives[state.objective]}</p>`) +
      actions(next("Go to the afterparty", "afterparty", !state.objective)));
  }
  function afterparty() {
    return section(heading("The afterparty", "Maya catches you by the bar. Her leather jacket gets a better reception than yours.") +
      (state.approach ? dialogue(`maya-${state.approach}`, ["afterparty"]) : dialogue("afterparty")) +
      (state.approach ? "" : buttons(approaches, "approach", "")) +
      actions(collect("C", "Read Maya’s interview request") + collect("E", "Look at the press-wall photo")) +
      (state.approach ? optional("listen") : "") + actions(next("Check the rehearsal desk", "rehearsal")));
  }
  function rehearsal() {
    return section(heading("The rehearsal desk", "The sponsor archived the rehearsal and kept a copy of the press preview.") +
      dialogue("rehearsal") +
      actions(collect("A", "Inspect the sponsor’s recording") + collect("B", "Read the public caption transcript")) +
      optional("checkin") + actions(next("Open the evidence board", "board")));
  }
  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    return section(heading("Evidence board", "Compare independent sources. A connection supports a claim; it isn’t a verdict.") +
      `<div class="pairing"><h2>What do these sources show together?</h2><div class="choice-grid two">
        ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
        ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}</div>
        ${actions(choice("Compare sources", "pair", "", "primary", state.evidence.length < 2))}</div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key =>
        `<li>${label(key.split("").join(" + ") + " / INFERENCE")}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}` +
      timeline() + actions(early ? choice("Return to investigation", "jump", state.unlocked, "primary") : next("Test your theory", "verify")));
  }
  function verify() {
    return section(heading("Test the lead", "Trace the caption to its public preview, then check the design room separately. Both checks are free.") +
      (state.route ? dialogue(`verify-${state.route}`, ["verify"]) : dialogue("verify")) +
      (state.route ? "" : buttons(routes, "verify", "")) +
      actions(collect("D", "Read the design-room access log")) +
      actions(next("Prepare your verdict", "verdict")));
  }
  function verdict() {
    const v = state.verdict;
    const responses = C.allowedResponses[v.suspect] || [];
    const proof = v.proof.filter(Boolean);
    return section(heading("Make your finding", "Decide what the evidence proves, how Novidia should respond, and how to treat Maya’s source.") +
      select("suspect", "What happened?", C.suspects, v.suspect) +
      (!v.suspect || v.suspect === "defer" ? "" : `
      <div class="choice-grid two">${select("method", "How did it happen?", C.methods, v.method)}${select("motive", "Why?", C.motives, v.motive)}</div>
      <fieldset><legend>Proof slots · Attach 2–3 different sources</legend>
        <p class="note">For a caption finding, check the rehearsal recording and cite the records that establish what went public, when Maya asked, and whether there’s evidence of design-room access.</p>
        <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}`, allEvidence(), v.proof[i] || "")).join("")}</div>
        ${new Set(proof).size !== proof.length ? '<p class="note proof-error">A source can only fill one proof slot.</p>' : ""}</fieldset>
      <fieldset><legend>Confidence in your finding</legend>
        ${actions(Object.entries(confidenceLevels).map(([id, text]) =>
          choice(text, "confidence", id, "small", false, (v.confidence || "tentative") === id)).join(""))}</fieldset>
      ${select("response", "Novidia’s response", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
      <h2>Maya’s source</h2>${buttons(C.sourceChoices, "source-choice", state.sourceChoice)}`) +
      actions(choice("Review decision →", "review", "", "primary", !C.canReview(state))));
  }
  function epilogue() {
    const [title, tag] = C.outcomes[state.outcome];
    const { security, reputation, trust, orchid } = state.campaign;
    const maya = trust.Maya || 0;
    const v = state.verdict;
    const response = v.response === "accuse" ? "Novidia retracts the accusation publicly." : state.outcome === "supported" ?
      (v.response === "quiet" ? "Tess removes the preview without repeating the codename." : "Tess publicly explains the caption error without naming a source.") :
      "Anika takes the preview down pending review.";
    const source = state.sourceChoice === "protect" ? "You leave Maya’s sources out of it." : "Maya refuses to name a source. She won’t give you another off-the-record conversation tonight.";
    const fulfilled = state.objective === "discretion" ? state.sourceChoice === "protect" : state.outcome === "supported" && v.response === "acknowledge";
    return dispatch("07 / CONFIDENTIAL FIELD REPORT") + section(label(tag) +
      heading(title, "Anika reports back on the rehearsal incident.") +
      dialogue(`ending-${state.outcome}`) +
      `<p>${response}${v.suspect === "defer" ? "" : " " + source}</p>` +
      `<div class="metrics"><div>${label("IP SECURITY")}<b>${security} / 100</b></div>
        <div>${label("REPUTATION")}<b>${reputation} / 100</b></div>
        <div>${label("MAYA TRUST")}<b>${maya > 0 ? "+" : ""}${maya}</b><small>${trustNames[maya + 2]}</small></div></div>
      <h2>Case recap</h2><dl class="recap">
        <dt>Objective</dt><dd>${objectives[state.objective]} · ${fulfilled ? "Met" : "Not met"}</dd>
        <dt>Finding</dt><dd>${C.suspects[v.suspect]}</dd>
        ${v.suspect === "defer" ? "" : `<dt>Response</dt><dd>${C.responses[v.response].label}</dd>
          <dt>Source</dt><dd>${C.sourceChoices[state.sourceChoice]}</dd>
          <dt>Proof</dt><dd>${v.proof.map(id => C.evidence[id].title).join("; ")}</dd>`}
        <dt>Collected sources</dt><dd>${Object.values(allEvidence()).join("; ") || "None"}</dd>
      </dl><div class="teaser">${label("INCOMING · UNVERIFIED")}<h2>Project ORCHID</h2>
        <p>A suspicious design-access request arrived marked ORCHID. Anika hasn’t authenticated its sender. It isn’t a finding in this case.</p>
        <p>Authenticated campaign links: ${orchid.length} / 4</p></div>` +
      actions(choice("Return to title", "title") + choice("Case files", "campaign") + choice("Replay case →", "replay", "", "primary")));
  }
  return {
    renderBeat: { briefing, afterparty, rehearsal, board, verify, verdict, epilogue },
    phone: {
      contacts: "<h3>Secure contacts</h3><p><b>Maya Voss:</b> Investigative journalist.</p><p><b>Tess Morgan:</b> Executive communications.</p><p><b>Anika Rao:</b> Chief security officer.</p>",
      messages: `<h3>Secure messages</h3><p><b>Anika:</b> Check the public material before assuming a design file went missing.</p>
        ${state.outcome ? "<p><b>Anika:</b> New access request marked ORCHID. Sender unverified.</p>" : ""}`,
      journal: `<h3>Case 01 · ${beats[state.stage][0]}</h3>${state.evidence.length ? timeline() : "<p>No sources collected yet.</p>"}`,
    },
  };
}

export function handleAction({ action, value, C, state, save, updateNotice, card, render, cueDialogue }) {
  if (action === "objective" && state.unlocked === "briefing" && Object.hasOwn(objectives, value)) state.objective = value;
  else if (action === "approach" && state.stage === "afterparty" && !state.approach && Object.hasOwn(approaches, value)) state.approach = value;
  else if (action === "source-choice" && state.stage === "verdict" && Object.hasOwn(C.sourceChoices, value)) state.sourceChoice = value;
  else if (action === "verify" && state.stage === "verify" && !state.route && Object.hasOwn(routes, value)) {
    state.route = value;
    const missing = ["A", "B", "D"].filter(id => !state.evidence.includes(id));
    missing.forEach(id => C.collect(state, id));
    save();
    if (missing.length) {
      updateNotice(missing.map(card).join(""), `Verified sources: ${missing.map(id => C.evidence[id].title).join("; ")}`);
      cueDialogue(false);
    } else {
      render("dialogue");
      cueDialogue();
    }
    return true;
  } else return false;
  save();
  render(action === "approach" ? "dialogue" : "");
  if (action === "approach") cueDialogue();
  return true;
}
