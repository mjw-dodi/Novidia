# Authoring a case

Use the GDD for the authored culprit, required clues and consequences. Each case should live entirely in its own `caseNN.js`, with optional siblings such as `caseNN-view.js`, `caseNN-dialogue.js`, and `caseNN-portraits.svg`. Follow Case 02 for a working example. In `registry.js`, edit **only your case’s row**, adding `load: () => import("./caseNN.js")` when the case is playable. No shared HTML, workflow, or engine edit is needed to register it; Pages already ships this directory and any `audio/` directory.

## Case module contract

Default-export an object with:

| Property | Contract |
| --- | --- |
| `version`, `location`, `sequence`, `beats` | Positive save schema version, location label, ordered stage IDs, and a map from each stage ID to `[progress label, banner label]`. |
| `earlyStages`, `nextQuestions` | Optional array of stages the progress rail can open early; recap guidance keyed by in-progress stage. |
| `fresh(campaign)` | Return a new serializable run: `version`, `stage`, `unlocked`, `evidence: []`, `links: []`, `optionals: []`, `hint: 0`, `outcome: null`, the supplied `campaign`, and a `verdict` with `suspect`, `method`, `motive`, `response`, and `proof: []`. Put other case-specific flags on the run. |
| `evidence`, `optional`, `hints` | Evidence ID → `{ title, kind, time, source, text }`; optional-action ID → `{ title, text, announcement? }`; ordered hint strings. |
| `collect`, `optionalAction`, `pair` | `collect(state, evidenceId)` acquires evidence; `optionalAction(state, id, unlimited)` returns true on success; `pair(state, firstId, secondId)` returns feedback and can update discovered links. |
| `suspects`, `methods`, `motives`, `responses`, `allowedResponses`, `resolve` | Verdict ID → label maps, except responses use `{ label, detail }`. `allowedResponses` maps suspect IDs to arrays of response IDs. Use `defer` for the no-finding path, with optional `deferPreview` copy. `resolve(state)` validates the final choice again, applies its consequences, sets `outcome` and the ending stage, and returns true on success. |
| `createView(ctx)` | Return `{ renderBeat, phone }`. `renderBeat` maps every stage to a function returning HTML. `phone` supplies the `agenda`, `contacts`, `messages`, and `journal` HTML; the engine supplies hints. |
| `handleAction(ctx)` | Optional extra case actions. Return true once handled. Use `save()` before `render()` after mutating the run. |
| `cast`, `scenes` | Optional dialogue maps described below. |

`createView` gets the module as `C`, the active `state`, and HTML helpers `choice(label, action, value?, style?, disabled?, pressed?)`, `next(label, stage, disabled?)`, `heading(title, text)`, `label(text)`, `select(id, caption, options, value, placeholder?)`, `card(evidenceId)`, `optional(id)`, `allEvidence()`, and `dialogue(sceneId, earlierSceneIds?)`. Pass completed scene IDs in order to include them in the current log. It also gets `pairSelection`, `trustNames`, and `confidenceLevels`. Use engine actions `advance`/ `jump`, `collect`, `optional`, `pair`, `confidence`, and `review` where appropriate. Use selector IDs `pair-first`, `pair-second`, `suspect`, `method`, `motive`, `response`, and `proof-0` through `proof-2` for shared form handling.

`handleAction` gets `{ action, value, C, state, save, updateNotice, card, render, cueDialogue }`. Use `render("dialogue")` then `cueDialogue()` for a scene started by a player action, or keep notice focus with `updateNotice(markup, announcement)` and then call `cueDialogue(false)` so it does not replace the discovery announcement.

## Continuity

Each case saves its run and a replay checkpoint under `novidia-case-NN-v1`. Shared preferences, the active case, and the first completed result for each case live under `novidia-campaign-v1`. A new run receives the other completed cases’ cumulative security, reputation, character trust, and authenticated ORCHID leads. Existing runs retain their starting snapshot. Replays do not pay out the same result twice or overwrite the campaign’s first result. Case 02 reads existing version-1 saves in place.

Campaign state is `{ security, reputation, trust, orchid }`. Security and reputation use 0–100; trust maps recurring character keys to −2…+2. Add only authenticated ORCHID leads to `orchid`, using stable descriptions that include provenance. Preserve other cases’ fields and leads when applying consequences.

## Dialogue and voice clips

Each speaker in `cast` is `{ name, portrait? }`, where `portrait` points to an SVG symbol with a 96×104 viewBox. Each `scenes[sceneId]` is an array of `{ id, speaker, text, audio? }` lines. IDs are stable and unique within a case. The text is the subtitle and log; stage story facts there, not only in the recording. Scene keys are used in DOM IDs, so use lowercase letters, digits and hyphens. Use paths such as `audio/case02/briefing-warning.mp3`, relative to the site root. No clips are required to play.

With Node 22+, `node scripts/voice-manifest.mjs` prints the current line IDs, speakers, text, and clip paths. To render missing MP3s, set `ELEVENLABS_API_KEY` in the environment and run `node scripts/voice-manifest.mjs --generate`. This sends the dialogue text to ElevenLabs using the character-to-voice map in the script. Existing nonempty clips are reused; delete the corresponding MP3 before regenerating an edited line. The command writes `audio/clips.js` after all clips are present. Commit the MP3s and the updated index together. The browser only requests audio listed there, and does not contact ElevenLabs. Do not commit API keys.
