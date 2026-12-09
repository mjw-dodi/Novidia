(() => {
  const C = CaseFile;
  const saveKey = "novidia-case-02-v1";
  const defaults = { scale: 100, access: false, contrast: false };
  const scales = { 100: "100%", 115: "115%", 130: "130%", 150: "150%" };
  const validScale = value => Object.hasOwn(scales, value) ? Number(value) : defaults.scale;
  function load() {
    try { return JSON.parse(localStorage.getItem(saveKey)) || {}; } catch { return {}; }
  }
  const saved = load();
  const newRunId = () => Math.random().toString(36).slice(2);
  let state = saved.state?.version === 1 ? saved.state : null;
  let archive = saved.archive?.version === 1 ? saved.archive : null;
  let settings = { ...defaults, ...saved.settings };
  settings.scale = validScale(settings.scale);
  let atTitle = !state || saved.atTitle === true;
  if (state && !state.runId) state.runId = newRunId();
  let notice = "";
  let noticeTrigger = null;
  let pairSelection = ["", ""];
  let confirmVerdict = false;
  let tab = "agenda";
  let saveAvailable = true;
  const app = document.querySelector("#app");
  const modal = document.querySelector("#utility");
  const announce = document.querySelector("#announce");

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
  const trustNames = ["Hostile", "Guarded", "Neutral", "Receptive", "Allied"];
  const confidenceLevels = { tentative: "Tentative", likely: "Likely", confident: "Confident" };
  const choice = (label, action, value = "", style = "", disabled = false, pressed) =>
    `<button type="button" class="button ${style}" data-action="${action}" data-value="${value}" ${disabled ? "disabled" : ""} ${pressed === undefined ? "" : `aria-pressed="${pressed}"`}>${label}</button>`;
  const next = (label, value, disabled = false) => choice(`${label} <span aria-hidden="true">→</span>`, "advance", value, "primary", disabled);
  const heading = (title, text) => `<h1 tabindex="-1">${title}</h1><p class="lede">${text}</p>`;
  const label = (text) => `<span class="kicker">${text}</span>`;
  const select = (id, caption, options, value, placeholder = "Select…") => `<label class="field">${caption}<span class="picker">
    <span class="picker-value${id.startsWith("proof-") && options[value] ? " source-summary" : ""}" aria-hidden="true">${options[value] || placeholder}</span>
    <select id="${id}">${placeholder ? `<option value="">${placeholder}</option>` : ""}${Object.entries(options).map(([key, text]) => `<option value="${key}" ${value === key ? "selected" : ""}>${text}</option>`).join("")}</select></span></label>`;
  const card = (key) => {
    const e = C.evidence[key];
    return `<article class="evidence-card">${label(`${key} / ${e.kind} / ${e.time}`)}<h3>${e.title}</h3><p>${e.text}</p><small>Source: ${e.source}</small></article>`;
  };

  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify({ state, archive, settings, atTitle }));
      saveAvailable = true;
    } catch { saveAvailable = false; }
  }
  function applySettings() {
    document.documentElement.style.fontSize = `${settings.scale}%`;
    document.documentElement.classList.toggle("contrast", settings.contrast);
  }
  function remaining() {
    return settings.access ? "Unlimited" : `${Math.max(0, 3 - state.optionals.length)} of 3`;
  }
  function optional(id) {
    const used = state.optionals.includes(id);
    const exhausted = !settings.access && state.optionals.length >= 3;
    return `<div class="optional"><div>${label(settings.access ? "OPTIONAL · NO COST" : "OPTIONAL · 1 AGENDA SLOT")}
      ${used ? `<p id="optional-result-${id}" tabindex="-1">${C.optional[id].text}</p>` : ""}
      ${exhausted && !used ? '<p>No optional slots left. The essential investigation can continue.</p>' : ""}</div>
      ${used ? '<span class="badge">COMPLETE</span>' : choice(C.optional[id].title, "optional", id, "small", exhausted)}</div>`;
  }
  function title() {
    return `<main id="main" class="title-shell"><div class="title-hero">
      <div class="title-content">${label("NOVIdIA CASE FILES".toUpperCase() + " / SEASON 01")}
        <h1 tabindex="-1">Henson<br>Juang<span>.</span></h1>
        <p class="subtitle">The Spy Who GPU’d Me</p>
        <p class="title-copy">Everyone wants a piece of his chips.<br>Some want more than that.</p>
        <div class="actions">${state ? choice(state.outcome ? "View case summary →" : "Continue investigation →", "resume", "", "primary") : choice("Open case file →", "start", "", "primary")}
        ${state ? choice("Replay case", "replay") : ""}</div>
        ${state ? `<p class="saved-title">${state.evidence.length} sources collected · Last stop: ${beats[state.stage][0]} ${archive ? '· <button class="text-button" data-action="archive">Restore earlier run</button>' : ""}</p>` : ""}
      </div>
      <div class="title-stamp"><b>02</b><span>PLAYABLE CASE<br>THE BILLION-DOLLAR DINNER</span></div>
    </div><div class="title-strip">${label("SINGAPORE / 20:00 SGT")}<span>An unpublished valuation. A private dinner. Public stakes.</span><span class="build-mark">INVESTIGATION SIMULATION / 01</span></div></main>`;
  }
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
  const allEvidence = () => Object.fromEntries([...state.evidence].sort().map(id => [id, `${id} · ${C.evidence[id].title}`]));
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
      <div class="actions">${choice("Return to title", "title")}${choice("Replay case →", "replay", "", "primary")}</div></section>`;
  }

  const renderBeat = { briefing, dinner, office, verify: verification, board, verdict, epilogue };
  function render(focus = "") {
    const active = document.activeElement;
    const identity = active?.dataset?.action ? [active.dataset.action, active.dataset.value] : null;
    document.querySelector('[data-action="phone"]').disabled = atTitle;
    app.innerHTML = atTitle ? title() : `
      <div class="case-shell">
        <aside class="case-rail"><div class="case-id">${label("FIELD INVESTIGATION")}<strong>CASE 02</strong><small>SINGAPORE, SG</small></div>
          <nav aria-label="Case progress">${C.sequence.map((beat, i) => {
            const unavailable = state.outcome || (beat !== "board" && i > C.sequence.indexOf(state.unlocked));
            return `<button data-action="jump" data-value="${beat}" ${state.stage === beat ? 'aria-current="step"' : ""} ${unavailable && state.stage !== beat ? "disabled" : ""}><span>${String(i + 1).padStart(2, "0")}</span>${beats[beat][0]}</button>`;
          }).join("")}</nav>
          <div class="rail-agenda">${label("OPTIONAL AGENDA")}<b>${settings.access ? "Unlimited optional slots" : `${remaining()} optional slots left`}</b>
            <small>Bonus actions only · required clues are free</small>
            <small>${saveAvailable ? "Progress autosaves" : "Save unavailable in this browser"}</small></div>
        </aside>
        <main id="main" class="case-main"><div class="case-banner">${label(beats[state.stage][1])}${label(`CASE 02 / ${String(C.sequence.indexOf(state.stage) + 1).padStart(2, "0")}`)}</div>
          ${notice ? `<section class="notice" aria-label="Latest update"><button type="button" data-action="dismiss" aria-label="Dismiss update">×</button><div class="notice-content" tabindex="0" role="region" aria-label="Update details">${notice}</div></section>` : ""}
          ${renderBeat[state.stage]()}</main></div>`;
    if (focus === "heading" || focus === "heading-still") app.querySelector("h1").focus({ preventScroll: focus === "heading-still" });
    else if (focus === "notice") app.querySelector(".notice button")?.focus({ preventScroll: true });
    else if (focus && document.getElementById(focus)) document.getElementById(focus).focus();
    else if (identity) {
      const target = [...app.querySelectorAll("[data-action]")].find(el => el.dataset.action === identity[0] && el.dataset.value === identity[1]);
      if (target) (target.disabled ? app.querySelector("h1") : target).focus({ preventScroll: true });
    }
  }
  function recordView(replace = false) {
    const view = { novidiaView: atTitle ? "title" : state.stage, run: state?.runId };
    if (replace) history.replaceState(view, "");
    else if (history.state?.novidiaView !== view.novidiaView || history.state?.run !== view.run) history.pushState(view, "");
  }
  function recapNotice() {
    if (!state || state.outcome) return "";
    const sources = Object.values(allEvidence()).join("; ");
    return `<h2 class="recap-title">Back on the case</h2><p>${sources ? `Collected: ${sources}.` : "No sources collected yet."}</p><p><b>Next question:</b> ${nextQuestions[state.stage]}</p>`;
  }
  function showTitle(record = true) {
    atTitle = true;
    notice = "";
    save();
    if (record) recordView();
    render("heading");
    window.scrollTo(0, 0);
  }
  function move(stage, record = true, unlock = true, recap = false) {
    atTitle = false;
    if (unlock && C.sequence.indexOf(stage) > C.sequence.indexOf(state.unlocked)) state.unlocked = stage;
    state.stage = stage;
    notice = recap ? recapNotice() : "";
    save();
    if (record) recordView();
    render("heading");
    window.scrollTo(0, 0);
  }
  window.addEventListener("popstate", ({ state: view }) => {
    modal.close();
    if (!state || view?.novidiaView === "title") return showTitle(false);
    const stage = view?.novidiaView;
    const index = C.sequence.indexOf(stage);
    const canVisit = !state.outcome && view?.run === state.runId && index >= 0 && (stage === "board" || index <= C.sequence.indexOf(state.unlocked));
    move(canVisit ? stage : state.stage, false, false);
  });
  function updateNotice(markup, message, focus = "notice") {
    const trigger = document.activeElement;
    noticeTrigger = [trigger?.dataset.action, trigger?.dataset.value];
    notice = markup;
    render(focus);
    announce.textContent = message;
  }
  function openDialog(view, reveal = false) {
    const content = {
      settings: () => `<h2 id="utility-title">Settings</h2>
        ${select("scale", "Text size", scales, String(settings.scale), "")}
        <label class="check"><input id="access" type="checkbox" ${settings.access ? "checked" : ""}> Accessibility mode · unlimited optional agenda</label>
        <label class="check"><input id="contrast" type="checkbox" ${settings.contrast ? "checked" : ""}> High-contrast mode</label>
        <p class="note">Use Tab / Shift+Tab to move, Enter or Space to activate, and Escape to close a panel. The game has no timers; opening this panel never costs a slot.</p>`,
      phone: () => `<h2 id="utility-title">Executive phone</h2><div class="phone-tabs" aria-label="Phone sections">${Object.entries({ agenda: "Agenda", contacts: "Contacts", messages: "Messages", journal: "Journal", hints: "Hints" }).map(([id, name]) =>
        `<button class="button small ${tab === id ? "selected" : ""}" data-action="tab" data-value="${id}" aria-pressed="${tab === id}">${name}</button>`).join("")}</div>
        ${{
          agenda: `<h3>${settings.access ? "Unlimited optional slots" : `${remaining()} optional slots left`}</h3><p>Essential clues and both verification routes are free.</p><ul>${Object.entries(C.optional).map(([id, o]) => `<li>${o.title} · ${state.optionals.includes(id) ? "Complete" : "Not used"}</li>`).join("")}</ul>`,
          contacts: '<h3>Secure contacts</h3><p><b>Anika Rao:</b> “Keep the provenance on everything. If you need outside verification, ask through counsel.”</p><p><b>Isabella Vale:</b> Advisory investor and dinner host.</p><p><b>Dr. Lena Park:</b> Independent research and asset assessment.</p>',
          messages: `<h3>Secure messages</h3>
            <p><b>Anika Rao · Case opened:</b> Keep the provenance on everything. If you need outside verification, ask through counsel.</p>
            ${state.evidence.includes("C") ? "<p><b>Anika Rao · Portal review:</b> C is signed and on file. It records access, not transmission.</p>" : ""}
            ${state.evidence.includes("H") ? "<p><b>Novidia Counsel · Bid timeline:</b> H is in your journal. It records the revision time, not the reason.</p>" : ""}
            ${state.evidence.includes("D") ? "<p><b>Novidia Counsel · Rival reply:</b> We authenticated D independently of our portal review. Compare the intake record with the other sources.</p>" : ""}`,
          journal: `<h3>Case 02 · ${beats[state.stage][0]}</h3><p>${state.evidence.includes("D") ?
            "The rival received NOV-A. Trace the copy and test what the evidence shows." :
            "Find out whether the unpublished valuation reached the rival bidding team and, if it did, how."}</p>${state.evidence.length ? `<div class="cards">${Object.keys(allEvidence()).map(card).join("")}</div>` : "<p>No sources collected yet.</p>"}`,
          hints: `<h3>Investigator’s hints</h3>${state.hint ? `<ol>${C.hints.slice(0, state.hint).map((hint, index) => `<li ${index === state.hint - 1 ? 'id="latest-hint" tabindex="-1"' : ""}>${hint}</li>`).join("")}</ol>` : "<p>Reveal a hint when you’re stuck. Hints do not spend agenda slots.</p>"}${choice("Reveal next hint", "hint", "", "", state.hint >= C.hints.length)}<div role="status" class="sr-only" id="hint-announcement"></div>`,
        }[tab]}`,
      replay: () => '<h2 id="utility-title">Replay Case 02?</h2><p>A fresh run starts from the briefing. The current run is kept as a separate checkpoint, replacing any earlier checkpoint.</p>' + choice("Start new run", "start", "replay", "primary"),
      archive: () => '<h2 id="utility-title">Restore earlier run?</h2><p>Swap your current run with the earlier checkpoint.</p>' + choice("Restore checkpoint", "restore", "", "primary"),
      review: () => `<h2 id="utility-title">Lock this verdict?</h2><p><b>${C.suspects[state.verdict.suspect]}</b></p>${state.verdict.suspect === "defer" ?
        "<p>No finding will be issued. Anika will restrict access pending review.</p>" :
        `<p>${C.methods[state.verdict.method]} · ${C.motives[state.verdict.motive]}</p><p>Confidence: ${confidenceLevels[state.verdict.confidence || "tentative"]}.</p><p>Cited proof: ${state.verdict.proof.filter(Boolean).map(id => C.evidence[id].title).join("; ")}.</p><p><b>${C.responses[state.verdict.response].label}:</b> ${C.responses[state.verdict.response].detail}</p>`}${choice("Confirm verdict", "submit", "", "primary")}`,
    };
    modal.innerHTML = `<div class="dialog-body"><button class="close" data-action="close" aria-label="Close panel">×</button>${content[view]()}</div>`;
    if (!modal.open) modal.showModal();
    const focus = reveal ? modal.querySelector(state.hint < C.hints.length ? '[data-action="hint"]' : "#latest-hint") : modal.querySelector(".close");
    focus.focus();
    if (reveal) {
      const live = modal.querySelector("#hint-announcement");
      requestAnimationFrame(() => { live.textContent = C.hints[state.hint - 1]; });
    }
  }
  modal.addEventListener("close", () => { confirmVerdict = false; });

  document.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    const { action, value } = button.dataset;
    if (action === "settings" || action === "phone" || action === "replay" || action === "archive") return openDialog(action);
    if (action === "close") return modal.close();
    if (action === "tab") { tab = value; return openDialog("phone"); }
    if (action === "title") { modal.close(); return showTitle(); }
    if (action === "start" || action === "resume" || action === "restore") {
      modal.close();
      if (action === "start") { if (value === "replay") archive = state; state = C.fresh(); }
      if (action === "restore") [state, archive] = [archive, state];
      if (!state.runId) state.runId = newRunId();
      pairSelection = ["", ""];
      return move(state.stage, true, false, action !== "start");
    }
    if (!state || atTitle) return;
    if (action === "hint") { state.hint = Math.min(state.hint + 1, C.hints.length); save(); return openDialog("phone", true); }
    if (action === "dismiss") {
      notice = "";
      render("heading-still");
      const trigger = [...app.querySelectorAll("button[data-action]")].find(el =>
        el.dataset.action === noticeTrigger?.[0] && el.dataset.value === noticeTrigger?.[1]);
      if (trigger && !trigger.disabled) trigger.focus({ preventScroll: true });
      return;
    }
    if (state.outcome) return;
    if (action === "advance" || action === "jump") return move(value, true, action === "advance");
    if (action === "objective" && state.unlocked === "briefing") state.objective = value;
    if (action === "confidence") state.verdict.confidence = value;
    if (action === "approach") C.approach(state, value);
    if (action === "followup") state.followup = true;
    if (action === "ask-anika") {
      state.askedAnika = true;
      C.collect(state, "C");
      save();
      return updateNotice(card("C"), "Anika shared the signed portal receipt.");
    }
    if (action === "collect") {
      C.collect(state, value);
      save();
      return updateNotice(card(value), `Source collected: ${C.evidence[value].title}`);
    }
    if (action === "optional" && C.optionalAction(state, value, settings.access)) {
      save();
      const result = `optional-result-${value}`;
      if (value === "timeline") return updateNotice(card("H"), "Source collected: bid revision memo", result);
      render(result);
      announce.textContent = C.optional[value].text;
      return;
    }
    const hadVersionA = state.evidence.includes("A");
    if (action === "verify" && C.verify(state, value)) {
      save();
      return updateNotice(card("D") + (hadVersionA ? "" : card("A")), hadVersionA ? "Source collected: authenticated rival receipt" : "Sources collected: authenticated rival receipt and Version A");
    }
    if (action === "pair") {
      const result = C.pair(state, ...pairSelection);
      save();
      return updateNotice(`<p>${result}</p>`, result);
    }
    if (action === "board-followup" && state.links.includes("EG")) {
      state.boardFollowup = true;
      save();
      render("board-followup");
      return;
    }
    if (action === "review") { confirmVerdict = true; return openDialog("review"); }
    if (action === "submit" && confirmVerdict) {
      state.verdict.proof = state.verdict.suspect === "defer" ? [] : state.verdict.proof.filter(Boolean);
      if (C.resolve(state)) { modal.close(); return move("epilogue"); }
    }
    save();
    render(action === "approach" ? "heading" : "");
  });

  document.addEventListener("change", ({ target }) => {
    const { id, value, checked } = target;
    if (target.matches(".picker select")) target.previousElementSibling.textContent = target.selectedOptions[0]?.textContent || "";
    if (id === "scale") settings.scale = validScale(value);
    else if (id === "access" || id === "contrast") settings[id] = checked;
    else if (id === "pair-first" || id === "pair-second") {
      pairSelection[id === "pair-first" ? 0 : 1] = value;
      return;
    } else if (state && !state.outcome && ["suspect", "method", "motive", "response", "proof-0", "proof-1", "proof-2"].includes(id)) {
      if (id.startsWith("proof-")) state.verdict.proof[Number(id.at(-1))] = value;
      else {
        state.verdict[id] = value;
        if (id === "suspect" && !C.allowedResponses[value]?.includes(state.verdict.response)) state.verdict.response = "";
      }
      save();
      render(id);
      if (id.startsWith("proof-")) announce.textContent = app.querySelector(".proof-error")?.textContent || "";
      return;
    } else return;
    save();
    applySettings();
    render();
  });

  applySettings();
  if (!atTitle) notice = recapNotice();
  recordView(true);
  render();
})();
