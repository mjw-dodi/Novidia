import { cases, firstPlayable } from "./cases/registry.js";
import { loadCampaign, loadCase, mergeCompletions, persistCase, persistCampaign, campaignForRun, recordCompletion } from "./campaign.js";
import { createVoicePlayer, renderDialogue } from "./dialogue.js";

(async () => {
  const defaults = { scale: 100, access: false, contrast: false, voice: true, volume: 80 };
  const scales = { 100: "100%", 115: "115%", 130: "130%", 150: "150%" };
  const validScale = value => Object.hasOwn(scales, value) ? Number(value) : defaults.scale;
  const saved = loadCampaign();
  const unsavedCases = new Map();
  const newRunId = () => Math.random().toString(36).slice(2);
  let caseId, C, state, archive;
  let settings = { ...defaults, ...saved.settings };
  settings.scale = validScale(settings.scale);
  const volume = value => Math.max(0, Math.min(100, Number(value) || 0));
  settings.volume = volume(settings.volume);
  let screen = saved.screen;
  let notice = "";
  let noticeTrigger = null;
  let pairSelection = ["", ""];
  let confirmVerdict = false;
  let tab = "agenda";
  let saveAvailable = true;
  const app = document.querySelector("#app");
  const modal = document.querySelector("#utility");
  const announce = document.querySelector("#announce");
  const voicePlayer = createVoicePlayer();
  const atHome = () => screen !== "case";

  async function activate(id) {
    if (id === caseId && C) return true;
    const entry = cases.get(id);
    if (!entry?.load) return false;
    C = (await entry.load()).default;
    caseId = id;
    const savedCase = unsavedCases.get(id) || loadCase(id);
    state = savedCase.state?.version === C.version ? savedCase.state : null;
    archive = savedCase.archive?.version === C.version ? savedCase.archive : null;
    if (state && !state.runId) state.runId = newRunId();
    if (archive && !archive.runId) archive.runId = newRunId();
    recordCompletion(saved.completed, id, archive);
    recordCompletion(saved.completed, id, state);
    pairSelection = ["", ""];
    tab = "agenda";
    return true;
  }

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
      persistCase(caseId, state, archive);
      unsavedCases.delete(caseId);
    } catch {
      unsavedCases.set(caseId, { state, archive });
      saveAvailable = false;
      return;
    }
    try {
      saved.completed = persistCampaign({ settings, activeCase: caseId, screen, completed: saved.completed });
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
  function campaignScreen() {
    saved.completed = mergeCompletions(saved.completed);
    const progress = campaignForRun(saved.completed);
    return `<main id="main" class="title-shell"><section class="section campaign-screen">${label("NOVIDIA CASE FILES / SEASON 01")}
      ${heading("Campaign", "Choose a case file. Your first completed run in each case contributes to the campaign; replays are saved separately.")}
      <p>IP security: ${progress.security}/100 · Reputation: ${progress.reputation}/100 · ORCHID leads: ${progress.orchid.length}/4</p>
      <ol class="cards campaign-cases">${[...cases].map(([id, entry]) => `<li class="evidence-card">${label(`CASE ${id}`)}<h3>${entry.title}</h3>
        ${entry.load ? choice(saved.completed[id] ? "Open completed case" : "Open case", "open-case", id, "primary") : "<p>Locked · Coming soon</p>"}</li>`).join("")}</ol>
      ${choice("Return to title", "title")}</section></main>`;
  }
  function title() {
    const [stripLocation, stripCopy] = C.titleStrip || [
      caseId === "02" ? "SINGAPORE / 20:00 SGT" : C.location,
      C.titleTeaser || cases.get(caseId).title,
    ];
    return `<main id="main" class="title-shell"><div class="title-hero" data-case="${caseId}">
      <div class="title-content">${label("NOVIdIA CASE FILES".toUpperCase() + " / SEASON 01")}
        <h1 tabindex="-1">Henson<br>Juang<span>.</span></h1>
        <p class="subtitle">The Spy Who GPU’d Me</p>
        <p class="title-copy">Everyone wants a piece of his chips.<br>Some want more than that.</p>
        <div class="actions">${state ? choice(state.outcome ? "View case summary →" : "Continue investigation →", "resume", "", "primary") : choice("Open case file →", "start", "", "primary")}
        ${state ? choice("Replay case", "replay") : ""}</div>
        ${state ? `<p class="saved-title">${state.evidence.length} sources collected · Last stop: ${C.beats[state.stage][0]} ${archive ? '· <button class="text-button" data-action="archive">Restore earlier run</button>' : ""}</p>` : ""}
      </div>
      <div class="title-stamp"><b>${caseId}</b><span>PLAYABLE CASE<br>${cases.get(caseId).title.toUpperCase()}</span></div>
    </div><div class="title-strip">${label(stripLocation)}<span>${stripCopy}</span><span class="build-mark">INVESTIGATION SIMULATION / 01</span></div></main>`;
  }
  const allEvidence = () => Object.fromEntries([...state.evidence].sort().map(id => [id, `${id} · ${C.evidence[id].title}`]));
  function caseView() {
    return C.createView({ C, state, choice, next, heading, label, select, card, optional,
      allEvidence, pairSelection, trustNames, confidenceLevels, dialogue });
  }
  function dialogueIndex(scene) {
    return Math.min(state.dialogueSteps?.[scene] || 0, C.scenes[scene].length - 1);
  }
  function dialogue(scene, earlierScenes = []) {
    return C.scenes?.[scene]?.length
      ? renderDialogue(scene, dialogueIndex(scene), C.cast, C.scenes[scene], choice,
        earlierScenes.flatMap(id => C.scenes[id] || []))
      : "";
  }
  function cueDialogue(announceLine = true) {
    const scene = app.querySelector("[data-dialogue]")?.dataset.dialogue;
    if (!scene) return voicePlayer.stop();
    const line = C.scenes[scene][dialogueIndex(scene)];
    if (announceLine) announce.textContent = `${C.cast[line.speaker].name}: ${line.text}`;
    voicePlayer.play(line.audio, settings);
  }
  function advanceDialogue(scene, skip) {
    if (app.querySelector("[data-dialogue]")?.dataset.dialogue !== scene) return;
    const last = C.scenes[scene].length - 1;
    const index = skip ? last : Math.min(dialogueIndex(scene) + 1, last);
    (state.dialogueSteps ||= {})[scene] = index;
    save();
    render(index === last ? `dialogue-log-${scene}` : "");
    if (skip) {
      voicePlayer.stop();
      announce.textContent = "Dialogue skipped. All lines are available in the dialogue log.";
    } else cueDialogue();
  }
  function render(focus = "") {
    const active = document.activeElement;
    const identity = active?.dataset?.action ? [active.dataset.action, active.dataset.value] : null;
    document.querySelector('[data-action="phone"]').disabled = atHome();
    app.innerHTML = screen === "campaign" ? campaignScreen() : atHome() ? title() : `
      <div class="case-shell">
        <aside class="case-rail"><div class="case-id">${label("FIELD INVESTIGATION")}<strong>CASE ${caseId}</strong><small>${C.location}</small></div>
          <nav aria-label="Case progress">${C.sequence.map((beat, i) => {
            const unavailable = state.outcome || (!C.earlyStages?.includes(beat) && i > C.sequence.indexOf(state.unlocked));
            return `<button data-action="jump" data-value="${beat}" ${state.stage === beat ? 'aria-current="step"' : ""} ${unavailable && state.stage !== beat ? "disabled" : ""}><span>${String(i + 1).padStart(2, "0")}</span>${C.beats[beat][0]}</button>`;
          }).join("")}</nav>
          <div class="rail-agenda">${label("OPTIONAL AGENDA")}<b>${settings.access ? "Unlimited optional slots" : `${remaining()} optional slots left`}</b>
            <small>Bonus actions only · required clues are free</small>
            <small>${saveAvailable ? "Progress autosaves" : "Save unavailable in this browser"}</small></div>
        </aside>
        <main id="main" class="case-main" data-case="${caseId}"><div class="case-banner">${label(C.beats[state.stage][1])}${label(`CASE ${caseId} / ${String(C.sequence.indexOf(state.stage) + 1).padStart(2, "0")}`)}</div>
          ${notice ? `<section class="notice" aria-label="Latest update"><button type="button" data-action="dismiss" aria-label="Dismiss update">×</button><div class="notice-content" tabindex="0" role="region" aria-label="Update details">${notice}</div></section>` : ""}
          ${caseView().renderBeat[state.stage]()}</main></div>`;
    if (focus === "heading" || focus === "heading-still") app.querySelector("h1").focus({ preventScroll: focus === "heading-still" });
    else if (focus === "notice") app.querySelector(".notice button")?.focus({ preventScroll: true });
    else if (focus === "dialogue") app.querySelector(".dialogue-stage")?.focus({ preventScroll: true });
    else if (focus && document.getElementById(focus)) document.getElementById(focus).focus();
    else if (identity) {
      const target = [...app.querySelectorAll("[data-action]")].find(el => el.dataset.action === identity[0] && el.dataset.value === identity[1]);
      if (target) (target.disabled ? app.querySelector("h1") : target).focus({ preventScroll: true });
    }
  }
  function recordView(replace = false) {
    const view = { novidiaView: atHome() ? screen : state.stage, caseId, run: state?.runId };
    if (replace) history.replaceState(view, "");
    else if (history.state?.novidiaView !== view.novidiaView || history.state?.caseId !== view.caseId || history.state?.run !== view.run) history.pushState(view, "");
  }
  function recapNotice() {
    if (!state || state.outcome) return "";
    const sources = Object.values(allEvidence()).join("; ");
    const question = C.nextQuestions[state.stage];
    return `<h2 class="recap-title">Back on the case</h2><p>${sources ? `Collected: ${sources}.` : "No sources collected yet."}</p><p><b>Next question:</b> ${typeof question === "function" ? question(state) : question}</p>`;
  }
  function showHome(view = "title", record = true) {
    voicePlayer.stop();
    screen = view;
    notice = "";
    save();
    if (record) recordView();
    render("heading");
    window.scrollTo(0, 0);
  }
  function move(stage, record = true, unlock = true, recap = false) {
    voicePlayer.stop();
    screen = "case";
    if (unlock && C.sequence.indexOf(stage) > C.sequence.indexOf(state.unlocked)) state.unlocked = stage;
    state.stage = stage;
    notice = recap ? recapNotice() : "";
    save();
    if (record) recordView();
    render("heading");
    window.scrollTo(0, 0);
    if (record && !recap) cueDialogue();
  }
  if (!await activate(saved.activeCase)) await activate(firstPlayable);
  if (screen === "case" && !state) screen = "title";

  window.addEventListener("popstate", async ({ state: view }) => {
    modal.close();
    if (view?.caseId && view.caseId !== caseId) await activate(view.caseId);
    if (view?.novidiaView === "campaign") return showHome("campaign", false);
    if (!state || view?.novidiaView === "title") return showHome("title", false);
    const stage = view?.novidiaView;
    const index = C.sequence.indexOf(stage);
    const canVisit = !state.outcome && view?.run === state.runId && index >= 0 && (C.earlyStages?.includes(stage) || index <= C.sequence.indexOf(state.unlocked));
    move(canVisit ? stage : state.stage, false, false);
  });
  function updateNotice(markup, message, focus = "notice") {
    const trigger = document.activeElement;
    noticeTrigger = [trigger?.dataset.action, trigger?.dataset.value];
    notice = markup;
    render(focus);
    if (caseId === "05") app.querySelector(".notice")?.scrollIntoView({ block: "nearest" });
    announce.textContent = message;
    return true;
  }
  function openDialog(view, reveal = false) {
    voicePlayer.stop();
    const content = {
      settings: () => `<h2 id="utility-title">Settings</h2>
        ${select("scale", "Text size", scales, String(settings.scale), "")}
        <label class="check"><input id="access" type="checkbox" ${settings.access ? "checked" : ""}> Accessibility mode · unlimited optional agenda</label>
        <label class="check"><input id="contrast" type="checkbox" ${settings.contrast ? "checked" : ""}> High-contrast mode</label>
        <label class="check"><input id="voice" type="checkbox" ${settings.voice ? "checked" : ""}> Play dialogue voices when available</label>
        <label class="field">Voice volume <input id="voice-volume" type="range" min="0" max="100" step="5" value="${settings.volume}"></label>
        <p class="note">Use Tab / Shift+Tab to move, Enter or Space to activate, and Escape to close a panel. The game has no timers; opening this panel never costs a slot.</p>`,
      phone: () => `<h2 id="utility-title">Executive phone</h2><div class="phone-tabs" aria-label="Phone sections">${Object.entries({ agenda: "Agenda", contacts: "Contacts", messages: "Messages", journal: "Journal", hints: "Hints" }).map(([id, name]) =>
        `<button class="button small ${tab === id ? "selected" : ""}" data-action="tab" data-value="${id}" aria-pressed="${tab === id}">${name}</button>`).join("")}</div>
        ${{
          agenda: `<h3>${settings.access ? "Unlimited optional slots" : `${remaining()} optional slots left`}</h3><p>Essential clues and both verification routes are free.</p><ul>${Object.entries(C.optional).map(([id, o]) => `<li>${o.title} · ${state.optionals.includes(id) ? "Complete" : "Not used"}</li>`).join("")}</ul>`,
          ...caseView().phone,
          hints: `<h3>Investigator’s hints</h3>${state.hint ? `<ol>${C.hints.slice(0, state.hint).map((hint, index) => `<li ${index === state.hint - 1 ? 'id="latest-hint" tabindex="-1"' : ""}>${hint}</li>`).join("")}</ol>` : "<p>Reveal a hint when you’re stuck. Hints do not spend agenda slots.</p>"}${choice("Reveal next hint", "hint", "", "", state.hint >= C.hints.length)}<div role="status" class="sr-only" id="hint-announcement"></div>`,
        }[tab]}`,
      replay: () => `<h2 id="utility-title">Replay Case ${caseId}?</h2><p>A fresh run starts from the briefing. The current run is kept as a separate checkpoint, replacing any earlier checkpoint.</p>` + choice("Start new run", "start", "replay", "primary"),
      archive: () => '<h2 id="utility-title">Restore earlier run?</h2><p>Swap your current run with the earlier checkpoint.</p>' + choice("Restore checkpoint", "restore", "", "primary"),
      review: () => `<h2 id="utility-title">Lock this verdict?</h2><p><b>${C.suspects[state.verdict.suspect]}</b></p>${state.verdict.suspect === "defer" ?
        `<p>${C.deferPreview || "No finding will be issued."}</p>` :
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

  function startRun() {
    saved.completed = mergeCompletions(saved.completed);
    const base = campaignForRun(saved.completed, caseId);
    state = C.fresh(structuredClone(base));
    state.campaignStart = base;
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button || button.disabled) return;
    const { action, value } = button.dataset;
    if (action === "settings" || action === "phone" || action === "replay" || action === "archive") return openDialog(action);
    if (action === "close") return modal.close();
    if (action === "tab") { tab = value; return openDialog("phone"); }
    if (action === "title" || action === "campaign") { modal.close(); return showHome(action); }
    if (action === "open-case") {
      if (!await activate(value)) return;
      const resume = Boolean(state);
      if (!resume) startRun();
      if (!state.runId) state.runId = newRunId();
      return move(state.stage, true, false, resume);
    }
    if (action === "start" || action === "resume" || action === "restore") {
      modal.close();
      if (action === "start") { if (value === "replay") archive = state; startRun(); }
      if (action === "restore") [state, archive] = [archive, state];
      if (!state.runId) state.runId = newRunId();
      pairSelection = ["", ""];
      return move(state.stage, true, false, action !== "start");
    }
    if (!state || atHome()) return;
    if (action === "dialogue-next" || action === "dialogue-skip") return advanceDialogue(value, action === "dialogue-skip");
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
    if (action === "confidence") state.verdict.confidence = value;
    if (action === "collect") {
      C.collect(state, value);
      save();
      return updateNotice(card(value), `Source collected: ${C.evidence[value].title}`);
    }
    if (action === "optional") {
      const before = new Set(state.evidence);
      if (!C.optionalAction(state, value, settings.access)) return;
      save();
      const result = `optional-result-${value}`;
      const collected = state.evidence.filter(id => !before.has(id));
      const entry = C.optional[value];
      if (collected.length) return updateNotice(collected.map(card).join(""), entry.announcement ||
        `${collected.length === 1 ? "Source" : "Sources"} collected: ${collected.map(id => C.evidence[id].title).join("; ")}`, result);
      render(result);
      announce.textContent = entry.text;
      return;
    }
    if (action === "pair") {
      const result = C.pair(state, ...pairSelection);
      save();
      return updateNotice(`<p>${result}</p>`, result);
    }
    if (C.handleAction?.({ action, value, C, state, save, updateNotice, card, render, cueDialogue })) return;
    if (action === "review") { confirmVerdict = true; return openDialog("review"); }
    if (action === "submit" && confirmVerdict) {
      state.verdict.proof = state.verdict.suspect === "defer" ? [] : state.verdict.proof.filter(Boolean);
      if (C.resolve(state)) {
        recordCompletion(saved.completed, caseId, state);
        modal.close();
        return move(state.stage);
      }
    }
    save();
    render();
  });

  document.addEventListener("change", ({ target }) => {
    const { id, value, checked } = target;
    if (target.matches(".picker select")) target.previousElementSibling.textContent = target.selectedOptions[0]?.textContent || "";
    if (id === "scale") settings.scale = validScale(value);
    else if (id === "access" || id === "contrast" || id === "voice") settings[id] = checked;
    else if (id === "voice-volume") settings.volume = volume(value);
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
  if (!atHome()) notice = recapNotice();
  if (state) save();
  recordView(true);
  render();
})();
