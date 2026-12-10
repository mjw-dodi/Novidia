  const beats = {
    briefing: ["Briefing", "Executive dispatch"],
    dinner: ["The dinner", "Marina Bay · Private salon"],
    office: ["Hotel office", "Marina Bay · Suite 39"],
    verify: ["Verification", "Secure line · Singapore"],
    board: ["Evidence board", "Investigation desk"],
    verdict: ["Verdict", "Executive decision"],
    epilogue: ["Epilogue", "The morning after"],
  };
  const objectives = {
    discretion: ["Keep it discreet", "Protect confidences while finding the source."],
    integrity: ["Earn the board’s trust", "Build a record that can stand on its own."],
    connections: ["Keep doors open", "Find room for cooperation after containment."],
  };
  const nextQuestions = {
    briefing: "Choose a personal objective before dinner.",
    dinner: "Find out why Isabella mentioned the unpublished valuation.",
    office: "Compare the two copies and check who had access.",
    verify: "Look for independent proof of whether the file was sent.",
    board: "Test the link between confidential contents, access and delivery.",
    verdict: "Decide what the evidence supports and how to respond.",
  };

function dinnerScenes(state) {
  if (state.dinnerScenes?.length) return state.dinnerScenes;
  const scenes = ["dinner"];
  if (state.approach) scenes.push(`dinner-${state.approach}`);
  if (state.followup && state.dinnerDialogue !== "followup") scenes.push("followup");
  if (state.askedAnika) scenes.push("ask-anika");
  if (state.followup && state.dinnerDialogue === "followup") scenes.push("followup");
  return scenes;
}

function createView({ C, state, choice, next, heading, label, select, card, optional, allEvidence, pairSelection, trustNames, confidenceLevels, dialogue }) {
  function scenery(type, caption) {
    return `<div class="scene ${type}"><span class="scene-caption">${caption}</span></div>`;
  }
  function roster() {
    return `<div class="roster">
      <div><span class="portrait isabella" aria-hidden="true">IV</span><div><b>Isabella Vale</b><small>Investor · Advisory portal access</small></div></div>
      <div><span class="portrait lena" aria-hidden="true">LP</span><div><b>Dr. Lena Park</b><small>Researcher · Separate asset review</small></div></div>
      <div><span class="portrait anika" aria-hidden="true">AR</span><div><b>Anika Rao</b><small>Novidia chief security officer</small></div></div>
    </div>`;
  }
  function briefing() {
    const locked = state.unlocked !== "briefing";
    return `${scenery("dispatch", "01 / NOVIdIA EXECUTIVE DISPATCH".toUpperCase())}
      <section class="section">${label("CASE 02 · INCIDENT REPORT")}
        ${heading("The Billion-Dollar Dinner", "You’re Henson Juang, Novidia’s CEO. A rival may know what your company is willing to pay for a deal. Find out how the number got out and what you can prove.")}
        ${dialogue("briefing")}
        ${roster()}
        <p class="note">Novidia’s security is ${state.campaign.security}/100 and its reputation is ${state.campaign.reputation}/100. How you handle the case can protect the company’s work and earn its board’s trust.</p>
        ${locked ? `<h2>Personal objective</h2><p><b>${objectives[state.objective][0]}</b> · Locked when you left the briefing.</p>` :
          `<h2>Choose a personal objective</h2><div class="choice-grid">${Object.entries(objectives).map(([id, [name, text]]) => choice(`<b>${name}</b><small>${text}</small>`, "objective", id, state.objective === id ? "selected" : "", false, state.objective === id)).join("")}</div>`}
        <div class="actions">${next("Attend the dinner", "dinner", !state.objective)}</div>
      </section>`;
  }
  function dinner() {
    const branch = C.approaches[state.approach];
    const conversations = dinnerScenes(state);
    return `<section class="section">${label("20:00 SGT · MARINA BAY")}
        ${heading("The dinner", "The board hasn’t seen the estimate of what the deal is worth. Isabella leans across the table.")}
        ${dialogue(conversations.at(-1), conversations.slice(0, -1))}
        ${branch ? `<div class="actions dinner-actions">${choice("Read the menu", "collect", "E", "small", state.evidence.includes("E"))}
            ${choice("Follow up with Isabella", "followup", "", "small", state.followup)}
            ${choice("Ask Anika who opened the file", "ask-anika", "", "small", state.askedAnika)}</div>
          <div class="actions">${next("Search the hotel office", "office")}</div>
          ${optional("toast")}` :
          `<h2>How do you respond?</h2><div class="choice-grid">${Object.entries(C.approaches).map(([id, { label: name, preview }]) => choice(`<b>${name}</b><small>${preview}</small>`, "approach", id)).join("")}</div>`}
      </section>${scenery("dinner-scene", "02 / PRIVATE INVESTOR DINNER")}`;
  }
  function office() {
    const spots = { A: "Deal folder A", B: "Research folder B", C: "Secure terminal", F: "Venue calendar" };
    return `<section class="section">${label("21:10 SGT · SUITE 39")}
      ${heading("Hotel office", "The term sheet is a draft of the deal. Each copy has a different stamp, called a watermark, that shows which copy you’re looking at. Check both folders, the terminal and the venue calendar.")}</section>
      <div class="scene office-scene"><span class="scene-caption">03 / EXECUTIVE HOTEL OFFICE</span>
      <div class="hotspots">${Object.entries(spots).map(([id, name]) =>
        choice(`<span class="spot-code">${id}</span><span>${name}</span>${state.evidence.includes(id) ? '<span aria-label="collected">✓</span>' : ""}`, "collect", id, "hotspot")).join("")}</div>
      </div><section class="section">
      ${optional("timeline")}
      <div class="actions">${next("Verify the delivery", "verify")}</div></section>`;
  }
  function verification() {
    const ready = state.evidence.includes("C");
    return `<section class="section">${label("21:25 SGT · SECURE LINE")}
      ${heading("Verify the delivery", "An access log tells you who opened a copy, not who sent it. Choose how to ask the rival’s compliance office for its own delivery record.")}
      ${dialogue(state.route ? `verify-${state.route}` : "verify")}
      ${state.route ? '<p class="note">Novidia’s archive matches the stamp on the delivery receipt to Version A.</p>' :
        `<div class="choice-grid two">
         ${choice("<b>Ask Anika</b><small>Send a formal request via Novidia counsel.</small>", "verify", "security", "", !ready)}
         ${choice("<b>Interview the panel organizer</b><small>Make contact via Isabella’s dinner lead.</small>", "verify", "interview", "", !ready || !state.followup)}
        </div>
        ${!ready ? '<p class="note">Both routes need the signed portal receipt. Ask Anika at dinner or check the hotel-office terminal.</p>' : ""}
        ${!state.followup ? '<p class="note">To open the interview route, follow up with Isabella at dinner.</p>' : ""}`}
      ${optional("checkin")}${optional("counsel")}
      <div class="actions">${next(state.route ? "Open the evidence board" : "Open the board without verifying", "board")}</div></section>`;
  }
  function board() {
    const early = C.sequence.indexOf(state.unlocked) < C.sequence.indexOf("board");
    const ready = C.missingDisclosureLinks(state.evidence).length === 0;
    return `<section class="section">${label("ANALYSIS / SOURCES & TIMELINE")}${heading("Evidence board", "Pair independent sources to test a claim. A connection is an inference, not a verdict.")}
      <div class="callout"><b>What are you trying to prove?</b><p>If a confidential valuation was disclosed, your finding needs to connect three things: what was in the copy, who opened it, and who sent it. You do not need to link every pair on the board.</p>
        <p>${ready ? "You have sources to test all three links. Compare them, then cite the relevant records in your verdict." :
          "You’re still missing a source for at least one link. You can keep investigating or reach a finding based on what you have."}</p></div>
      <h2>People in the case</h2>${roster()}
      <div class="pairing"><h2>What do these sources prove together?</h2><div class="choice-grid two">
      ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
      ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}</div>
      <div class="actions">${choice("Compare sources", "pair", "", "primary", state.evidence.length < 2)}</div></div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key => `<li>${label(`${key.split("").join(" + ")} / INFERENCE`)}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}
      ${state.links.includes("EG") ? `<div class="callout"><b>Follow-up · The wine explanation</b>
        ${state.boardFollowup ? `<p id="board-followup" tabindex="-1">Isabella still hasn’t explained why she said “billion.” Check the records before drawing a conclusion.</p>${dialogue("board-followup")}` :
          `<p>The menu explains the number, but not the unit. Put that difference to Isabella.</p><div class="actions">${choice("Question Isabella about the wine explanation", "board-followup")}</div>`}</div>` : ""}
      <h2>Case timeline <span class="count">${state.evidence.length}</span></h2><div class="cards">${[...state.evidence].sort((a, b) => C.evidence[a].time.localeCompare(C.evidence[b].time)).map(card).join("")}</div>
      <div class="actions">${early ? choice("Return to investigation", "jump", state.unlocked, "primary") : next(ready ? "Prepare your verdict" : "Prepare a verdict with current evidence", "verdict")}</div></section>`;
  }
  function verdict() {
    const v = state.verdict;
    const deferring = v.suspect === "defer";
    const proof = v.proof.filter(Boolean);
    const duplicateProof = new Set(proof).size !== proof.length;
    const access = Object.fromEntries(Object.entries(allEvidence()).filter(([id]) => id !== "E"));
    const responses = C.allowedResponses[v.suspect] || [];
    return `<section class="section">${label("DECISION / EXECUTIVE SIGN-OFF")}
      ${heading("Make your finding", "Decide who, if anyone, passed the number to the rival. Show your proof, choose what Novidia should do and review before you commit.")}
      ${select("suspect", "Who passed on the number?", C.suspects, v.suspect)}
      ${!v.suspect || deferring ? "" : `
        <h2>Your theory</h2>
        <div class="choice-grid two">${select("method", "How did it happen?", C.methods, v.method)}${select("motive", "Why might they have done it?", C.motives, v.motive)}</div>
        <fieldset><legend>Proof slots · Attach 2–3 different sources</legend>
          <p class="note">For a disclosure finding, cite the records that establish the confidential contents, access and delivery. The menu can explain the dinner remark, not whether a file was sent.</p>
          <div class="proof-grid">${[0, 1, 2].map(i => select(`proof-${i}`, `Source ${i + 1}${i === 2 ? " (optional)" : ""}`, access, v.proof[i] || "")).join("")}</div>
          ${duplicateProof ? '<p class="note proof-error">A source can only fill one proof slot. Choose a different source or clear the duplicate.</p>' : ""}
        </fieldset>
        <fieldset><legend>Confidence in your finding</legend>
          <p class="note">This records your judgment separately from your citations and response.</p>
          <div class="actions">${Object.entries(confidenceLevels).map(([id, text]) => choice(text, "confidence", id, "small", false, (v.confidence || "tentative") === id)).join("")}</div>
        </fieldset>
        <h2>What should Novidia do?</h2>
        ${select("response", "Response", Object.fromEntries(responses.map(id => [id, C.responses[id].label])), v.response)}
        ${responses.includes(v.response) ? `<div class="callout"><b>Proposed action</b><p>${C.responses[v.response].detail}</p></div>` : ""}`}
      ${deferring ? '<div class="callout"><b>Proposed action</b><p>Restrict deal-room access while Anika keeps the file open. No finding will be issued.</p></div>' : ""}
      <div class="actions">${choice("Review decision →", "review", "", "primary", !C.canRenderVerdict({ ...v, proof }))}</div></section>`;
  }
  function epilogue() {
    const result = C.outcomes[state.outcome];
    const { security, reputation, trust, orchid } = state.campaign;
    const progress = (value, initial) => `${value}<small> / 100 · ${value - initial >= 0 ? "+" : "−"}${Math.abs(value - initial)}</small>`;
    const response = C.finalResponse(state.verdict);
    const missingLinks = C.missingDisclosureLinks(state.verdict.proof);
    const fulfilled = state.objective === "discretion" ? response !== "public" :
      state.objective === "integrity" ? state.outcome === "confirmed" : state.outcome === "confirmed" && response === "cooperate";
    return `${scenery("dispatch", "07 / CONFIDENTIAL FIELD REPORT")}<section class="section">
      ${label(result.tag)}${heading(result.title, result.text)}
      ${state.outcome === "unproven" && !C.disclosureTheory(state.verdict) ? "<p>Your proposed method or motive did not support a deliberate disclosure to give the rival bidding leverage.</p>" : ""}
      ${state.outcome === "unproven" && missingLinks.length ? `<p>Your citations were missing ${missingLinks.join("; ")}.</p>` : ""}
      ${state.outcome === "confirmed" ? dialogue("confirmed") : ""}
      <p>${C.consequence(state)}</p>
      <div class="metrics"><div>${label("IP SECURITY")}<b>${progress(security, 70)}</b></div>
        <div>${label("REPUTATION")}<b>${progress(reputation, 60)}</b></div>
        <div>${label("ORCHID LINKS")}<b>${orchid.length}<small> / 4 authenticated</small></b></div></div>
      <p class="note">ORCHID leads are verified clues about a wider operation. ${orchid.length ? orchid.join("; ") : "You haven’t verified a lead yet."}</p>
      <h2>Trust updates</h2><p class="note">Trust reflects both your earlier conversations and how you responded to the findings.</p><div class="trust">${["Isabella", "Anika", "Lena"].map(name => `<span><b>${name}</b> ${trustNames[trust[name] + 2]} (${trust[name] > 0 ? "+" : ""}${trust[name]})</span>`).join("")}</div>
      <h2>Case recap</h2><dl class="recap">
        <dt>Objective</dt><dd>${objectives[state.objective][0]} · ${fulfilled ? "Met" : "Not met"}</dd>
        <dt>Dinner approach</dt><dd>${C.approaches[state.approach].label}</dd>
        <dt>Verification</dt><dd>${{ security: "Anika / counsel", interview: "Panel organizer interview" }[state.route] || "Skipped"}</dd>
        <dt>Conclusion</dt><dd>${C.suspects[state.verdict.suspect]}</dd>
        ${state.verdict.suspect === "defer" ? "" : `<dt>Method / motive</dt><dd>${C.methods[state.verdict.method]} / ${C.motives[state.verdict.motive]}</dd>
          <dt>Response</dt><dd>${C.responses[response].label}</dd><dt>Confidence</dt><dd>${confidenceLevels[state.verdict.confidence || "tentative"]}</dd><dt>Cited proof</dt><dd>${state.verdict.proof.join(" + ")}</dd>`}
        <dt>Collected sources</dt><dd>${Object.values(allEvidence()).join("; ")}</dd>
      </dl><div class="teaser">${label("TRANSMISSION INTERRUPTED")}<h2>The season continues</h2><p>The dinner is over. Open Case files for the other investigations.</p></div>
      <div class="actions">${choice("Return to title", "title")}${choice("Case files", "campaign")}${choice("Replay case →", "replay", "", "primary")}</div></section>`;
  }

  const renderBeat = { briefing, dinner, office, verify: verification, board, verdict, epilogue };
  const phone = {
          contacts: '<h3>Secure contacts</h3><p><b>Anika Rao:</b> “Keep the provenance on everything. If you need outside verification, ask through counsel.”</p><p><b>Isabella Vale:</b> Advisory investor and dinner host.</p><p><b>Dr. Lena Park:</b> Independent research and asset assessment.</p>',
          messages: `<h3>Secure messages</h3>
            <p><b>Anika Rao · Case opened:</b> Keep the provenance on everything. If you need outside verification, ask through counsel.</p>
            ${state.evidence.includes("C") ? "<p><b>Anika Rao · Portal review:</b> C is signed and on file. It records access, not transmission.</p>" : ""}
            ${state.evidence.includes("H") ? "<p><b>Novidia Counsel · Bid timeline:</b> H is in your journal. It records the revision time, not the reason.</p>" : ""}
            ${state.evidence.includes("D") ? "<p><b>Novidia Counsel · Rival reply:</b> We authenticated D independently of our portal review. Compare the intake record with the other sources.</p>" : ""}`,
          journal: `<h3>Case 02 · ${beats[state.stage][0]}</h3><p>${state.evidence.includes("D") ?
            "The rival received NOV-A. Trace the copy and test what the evidence shows." :
            "Find out whether the unpublished valuation reached the rival bidding team and, if it did, how."}</p>${state.evidence.length ? `<div class="cards">${Object.keys(allEvidence()).map(card).join("")}</div>` : "<p>No sources collected yet.</p>"}`,
  };
  return { renderBeat, phone };
}

function handleAction({ action, value, C, state, save, updateNotice, card, render, cueDialogue }) {
    function startDinnerScene(scene) {
      state.dinnerScenes = [...dinnerScenes(state), scene];
    }
    if (action === "objective" && state.unlocked === "briefing") state.objective = value;
    else if (action === "approach") {
      startDinnerScene(`dinner-${value}`);
      C.approach(state, value);
    } else if (action === "followup") {
      startDinnerScene("followup");
      state.followup = true;
    }
    if (action === "ask-anika") {
      startDinnerScene("ask-anika");
      state.askedAnika = true;
      C.collect(state, "C");
      save();
      updateNotice(card("C"), "Anika shared the signed portal receipt.");
      cueDialogue(false);
      return true;
    }
    const hadVersionA = state.evidence.includes("A");
    if (action === "verify" && C.verify(state, value)) {
      save();
      updateNotice(card("D") + (hadVersionA ? "" : card("A")), hadVersionA ? "Source collected: authenticated rival receipt" : "Sources collected: authenticated rival receipt and Version A");
      cueDialogue(false);
      return true;
    }
    if (action === "board-followup" && state.links.includes("EG")) {
      state.boardFollowup = true;
      save();
      render("board-followup");
      cueDialogue();
      return true;
    }
    if (["objective", "approach", "followup"].includes(action)) {
      save();
      render(action === "objective" ? "" : "dialogue");
      if (action !== "objective") cueDialogue();
      return true;
    }
}

export { beats, nextQuestions, createView, handleAction };
