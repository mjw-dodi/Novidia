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
        ${heading("The Billion-Dollar Dinner", "Novidia’s unpublished acquisition valuation may have reached a rival bidder. Find out whether anyone disclosed it, how they did it, and what you can prove.")}
        ${roster()}
        <p class="note">Case stakes: IP security starts at 70/100 (how exposed Novidia’s work is), and reputation at 60/100 (board and public support). Your finding and response change both.</p>
        ${locked ? `<h2>Personal objective</h2><p><b>${objectives[state.objective][0]}</b> · Locked when you left the briefing.</p>` :
          `<h2>Choose a personal objective</h2><div class="choice-grid">${Object.entries(objectives).map(([id, [name, text]]) => choice(`<b>${name}</b><small>${text}</small>`, "objective", id, state.objective === id ? "selected" : "", false, state.objective === id)).join("")}</div>`}
        <div class="actions">${next("Attend the dinner", "dinner", !state.objective)}</div>
      </section>`;
  }
  function dinner() {
    const branch = C.approaches[state.approach];
    return `<section class="section">${label("20:00 SGT · MARINA BAY")}
        ${heading("The dinner", "The board hasn’t seen the new valuation. Isabella leans across the table before your first course arrives.")}
        <div class="dialogue"><span class="portrait isabella" aria-hidden="true">IV</span><div>${label("ISABELLA VALE")}<blockquote>“Forty-seven billion seems a little ambitious, Henson.”</blockquote></div></div>
        ${branch ? `<div class="actions dinner-actions">${choice("Read the menu", "collect", "E", "small", state.evidence.includes("E"))}
            ${choice("Follow up with Isabella", "followup", "", "small", state.followup)}
            ${choice("Ask Anika about distribution", "ask-anika", "", "small", state.askedAnika)}</div>
          <div class="transcript"><p><b>Henson Juang</b> ${branch.line}</p><p><b>Isabella Vale</b> ${C.dinnerCover} ${branch.answer}</p>
          ${state.followup ? "<p><b>Henson Juang</b> “I won’t quote you. Who can confirm what happened?”</p><p><b>Isabella Vale</b> “Ask the panel organizer for the compliance contact. That keeps my name off the request.”</p>" : ""}</div>
          ${state.askedAnika ? '<div class="callout"><b>Anika Rao</b><p>“I pulled the signed access record. NOV-A is the identifying stamp on the advisory copy. Isabella opened it, but opening a file isn’t sending it.”</p></div>' : ""}
          <div class="actions">${next("Search the hotel office", "office")}</div>
          ${optional("toast")}` :
          `<h2>How do you respond?</h2><div class="choice-grid">${Object.entries(C.approaches).map(([id, { label: name, line }]) => choice(`<b>${name}</b><small>${line}</small>`, "approach", id)).join("")}</div>`}
      </section>${scenery("dinner-scene", "02 / PRIVATE INVESTOR DINNER")}`;
  }
  function office() {
    const spots = { A: "Deal folder A", B: "Research folder B", C: "Secure terminal", F: "Venue calendar" };
    return `<section class="section">${label("21:10 SGT · SUITE 39")}
      ${heading("Hotel office", "Inspect the folders, terminal and venue calendar. Each term-sheet copy has its own watermark: an ID stamped on the document.")}</section>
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
      ${heading("Verify the delivery", "Knowing who opened a copy isn’t the same as proving it was sent. Ask the rival’s compliance office for an independent record.")}
      <div class="dialogue"><span class="portrait anika" aria-hidden="true">AR</span><div>${label("ANIKA RAO")}<blockquote>“Get me an authenticated delivery record. I won’t act on a wine list.”</blockquote></div></div>
      ${state.route ? `<div class="callout"><b>${state.route === "security" ? "Anika’s security review" : "Panel organizer interview"}</b>${state.route === "security" ?
        "<p>Anika requests the record through counsel. The rival’s compliance officer sends an authenticated copy directly to Novidia.</p>" :
        "<p><b>Panel organizer:</b> “I can’t speak for their deal team. The compliance office will have the intake record.”</p><p><b>Compliance officer:</b> “I checked the signature against our intake log. I’m sending the record to your counsel; they can verify it independently.”</p>"}<p>Novidia’s deal archive matches the receipt’s watermark to Version A.</p></div>` :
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
      <div class="pairing"><h2>Corroborate a claim</h2><div class="choice-grid two">
      ${select("pair-first", "First source", allEvidence(), pairSelection[0])}
      ${select("pair-second", "Second source", allEvidence(), pairSelection[1])}</div>
      <div class="actions">${choice("Compare sources", "pair", "", "primary", state.evidence.length < 2)}</div></div>
      ${state.links.length ? `<h2>Linked claims</h2><ul class="links">${state.links.map(key => `<li>${label(`${key.split("").join(" + ")} / INFERENCE`)}<p>${C.connections[key]}</p></li>`).join("")}</ul>` : ""}
      ${state.links.includes("EG") ? `<div class="callout"><b>Follow-up · The wine explanation</b>
        ${state.boardFollowup ? '<p id="board-followup" tabindex="-1"><b>Henson:</b> “The menu says forty-seven dollars. Why did you say billion?”</p><p><b>Isabella:</b> “You asked if I knew the valuation. All I’m willing to say is where the number came from.”</p><p>The answer doesn’t explain the unit. Check the records before drawing a conclusion.</p>' :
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
      ${heading("Make your finding", "Choose your conclusion, describe your theory and cite its sources. The decision is final for this run.")}
      ${select("suspect", "Conclusion", C.suspects, v.suspect)}
      ${!v.suspect || deferring ? "" : `
        <h2>Your theory</h2>
        <div class="choice-grid two">${select("method", "Proposed method", C.methods, v.method)}${select("motive", "Proposed motive", C.motives, v.motive)}</div>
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
      ${state.outcome === "confirmed" ? '<div class="dialogue"><span class="portrait isabella" aria-hidden="true">IV</span><div><span class="kicker">ISABELLA VALE</span><blockquote>“I sold them your ceiling, Henson. The handler paid me more for one number than I made on your whole advisory contract.”</blockquote></div></div>' : ""}
      <p>${C.consequence(state)}</p>
      <div class="metrics"><div>${label("IP SECURITY")}<b>${progress(security, 70)}</b></div>
        <div>${label("REPUTATION")}<b>${progress(reputation, 60)}</b></div>
        <div>${label("ORCHID LINKS")}<b>${orchid.length}<small> / 4 authenticated</small></b></div></div>
      <p class="note">The ORCHID links are leads to a wider intelligence operation. ${orchid.length ? orchid[0] : "No link was authenticated in this run."}</p>
      <h2>Trust updates</h2><p class="note">Trust reflects both your earlier conversations and how you responded to the findings.</p><div class="trust">${["Isabella", "Anika", "Lena"].map(name => `<span><b>${name}</b> ${trustNames[trust[name] + 2]} (${trust[name] > 0 ? "+" : ""}${trust[name]})</span>`).join("")}</div>
      <h2>Case recap</h2><dl class="recap">
        <dt>Objective</dt><dd>${objectives[state.objective][0]} · ${fulfilled ? "Met" : "Not met"}</dd>
        <dt>Dinner approach</dt><dd>${C.approaches[state.approach].label}</dd>
        <dt>Verification</dt><dd>${{ security: "Anika / counsel", interview: "Panel organizer interview" }[state.route] || "Skipped"}</dd>
        <dt>Conclusion</dt><dd>${C.suspects[state.verdict.suspect]}</dd>
        ${state.verdict.suspect === "defer" ? "" : `<dt>Method / motive</dt><dd>${C.methods[state.verdict.method]} / ${C.motives[state.verdict.motive]}</dd>
          <dt>Response</dt><dd>${C.responses[response].label}</dd><dt>Confidence</dt><dd>${confidenceLevels[state.verdict.confidence || "tentative"]}</dd><dt>Cited proof</dt><dd>${state.verdict.proof.join(" + ")}</dd>`}
        <dt>Collected sources</dt><dd>${Object.values(allEvidence()).join("; ")}</dd>
      </dl><div class="teaser">${label("TRANSMISSION INTERRUPTED")}<h2>Cases 1, 3–6 coming soon</h2><p>The dinner is over. The season isn’t.</p></div>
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

function handleAction({ action, value, C, state, save, updateNotice, card, render }) {
    if (action === "objective" && state.unlocked === "briefing") state.objective = value;
    else if (action === "approach") C.approach(state, value);
    else if (action === "followup") state.followup = true;
    if (action === "ask-anika") {
      state.askedAnika = true;
      C.collect(state, "C");
      save();
      return updateNotice(card("C"), "Anika shared the signed portal receipt.");
    }
    const hadVersionA = state.evidence.includes("A");
    if (action === "verify" && C.verify(state, value)) {
      save();
      return updateNotice(card("D") + (hadVersionA ? "" : card("A")), hadVersionA ? "Source collected: authenticated rival receipt" : "Sources collected: authenticated rival receipt and Version A");
    }
    if (action === "board-followup" && state.links.includes("EG")) {
      state.boardFollowup = true;
      save();
      render("board-followup");
      return true;
    }
    if (["objective", "approach", "followup"].includes(action)) {
      save();
      render(action === "approach" ? "heading" : "");
      return true;
    }
}

export { beats, nextQuestions, createView, handleAction };
