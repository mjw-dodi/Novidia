import { beats, nextQuestions, createView, handleAction } from "./case01-view.js";
import { cast, scenes } from "./case01-dialogue.js";

const evidence = {
  A: { title: "Sponsor’s rehearsal recording", kind: "Fact", time: "17:12", source: "Sponsor production archive", text: "The recording catches Henson saying “LANTERN” over a blank slide. He gives no design details." },
  B: { title: "Public caption transcript", kind: "Fact", time: "17:19", source: "Sponsor press preview · published copy", text: "The rehearsal caption “LANTERN” went live at 17:19. The preview had no login and included no design files." },
  C: { title: "Maya’s interview request", kind: "Fact", time: "17:31", source: "Novidia press inbox · received timestamp", text: "Maya asks what LANTERN is. Her email quotes the preview and links to the exact page that carried the caption." },
  D: { title: "Design-room access log", kind: "Fact", time: "17:40", source: "Novidia security · verified audit", text: "Security found no Maya or sponsor access and no unexplained downloads in the relevant window. The log doesn’t rule out every possible route to a design." },
  E: { title: "Photo with a competitor", kind: "Fact", time: "16:52", source: "Event photographer · press wall", text: "Maya poses beside a rival chip executive. The camera captures a handshake, not a transfer or an agreement." },
};

const connections = {
  AB: "The spoken rehearsal line matches the public caption. What was meant for the room made it into the press preview.",
  BC: "The linked caption was public twelve minutes before Maya’s request. Her question doesn’t require access to a design room.",
  CD: "Maya’s request shows knowledge of a word, not possession of a design. The access audit found no evidence of a file transfer.",
  CE: "The press-wall photo doesn’t explain the quote in Maya’s email. The link in her request is evidence; a handshake isn’t.",
};

const suspects = { exposure: "No spy proven · accidental exposure", maya: "Maya Voss", tess: "Tess Morgan", defer: "Wait for more proof" };
const methods = { captions: "Rehearsal captions went public", theft: "Took files from the design room", unknown: "Not established" };
const motives = { accident: "Publishing error · no hostile motive shown", rival: "Help a competitor", unknown: "Not established" };
const responses = {
  quiet: { label: "Correct the leak quietly", detail: "Remove the rehearsal preview and check future caption exports before they go live." },
  acknowledge: { label: "Acknowledge the leak publicly", detail: "Explain the caption error on the record without repeating the codename or naming a source." },
  review: { label: "Refer privately to security", detail: "Ask Anika to investigate your allegation without naming anyone publicly." },
  accuse: { label: "Accuse publicly", detail: "Name your suspect on the record. An unsupported accusation puts their reputation and Novidia’s at risk." },
};
const allowedResponses = { exposure: ["quiet", "acknowledge"], maya: ["review", "accuse"], tess: ["review", "accuse"], defer: [] };
const sourceChoices = { protect: "Protect Maya’s source", demand: "Demand Maya disclose her source" };
const optional = {
  listen: { title: "Ask Maya about her reporting", text: "Maya explains why she always gives a company a chance to comment before filing. She appreciates being asked rather than profiled." },
  checkin: { title: "Check in with Tess", text: "Tess admits she’s more worried about the captioner getting scapegoated than about a bad headline." },
};
const hints = [
  "Location: the rehearsal desk holds the recording and the press preview. Check both.",
  "Contradiction: the timestamp on Maya’s question is later than the public preview. Check the link she sent.",
  "Connection: compare the transcript and the interview request; then ask whether the actual access log supports a claim of design theft.",
];
const outcomes = {
  supported: ["Caption leak confirmed", "CASE CLOSED"],
  unproven: ["Finding not supported", "REVIEW PENDING"],
  incorrect: ["The wrong person", "CORRECTION REQUIRED"],
  deferred: ["Verdict deferred", "CASE UNRESOLVED"],
};
const sequence = ["briefing", "afterparty", "rehearsal", "board", "verify", "verdict", "epilogue"];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const trust = (state, name, change) => {
  state.campaign.trust[name] = clamp((state.campaign.trust[name] || 0) + change, -2, 2);
};

function fresh(campaign) {
  return { version: 1, stage: "briefing", unlocked: "briefing", objective: "", approach: "", route: "",
    evidence: [], links: [], optionals: [], hint: 0, outcome: null, sourceChoice: "", campaign,
    verdict: { suspect: "", method: "", motive: "", response: "", proof: [] } };
}

function collect(state, id) {
  if (Object.hasOwn(evidence, id) && !state.evidence.includes(id)) state.evidence.push(id);
}

function optionalAction(state, id, unlimited) {
  if (!Object.hasOwn(optional, id) || state.optionals.includes(id) || (!unlimited && state.optionals.length >= 3)) return false;
  state.optionals.push(id);
  trust(state, id === "listen" ? "Maya" : "Tess", 1);
  return true;
}

function pair(state, first, second) {
  if (first === second || ![first, second].every(id => state.evidence.includes(id))) return "Select two different sources you’ve collected.";
  const key = [first, second].sort().join("");
  if (!connections[key]) return "This pair doesn’t establish a new claim. Compare timestamps and check what each source actually records.";
  if (!state.links.includes(key)) state.links.push(key);
  return connections[key];
}

function canReview(state) {
  const { suspect, method, motive, response, proof } = state.verdict;
  const cited = proof.filter(Boolean);
  return suspect === "defer" || Boolean(allowedResponses[suspect]?.includes(response) && Object.hasOwn(methods, method) &&
    Object.hasOwn(motives, motive) && Object.hasOwn(sourceChoices, state.sourceChoice) && cited.length >= 2 && cited.length <= 3 &&
    new Set(cited).size === cited.length && cited.every(id => state.evidence.includes(id)));
}

function resolve(state) {
  if (state.outcome || !canReview(state)) return false;
  const { suspect, method, motive, response, proof } = state.verdict;
  const supported = method === "captions" && motive === "accident" && state.evidence.includes("A") &&
    ["B", "C", "D"].every(id => proof.includes(id));
  const outcome = suspect === "defer" ? "deferred" : suspect !== "exposure" ? "incorrect" : supported ? "supported" : "unproven";
  const campaign = state.campaign;
  campaign.security = clamp(campaign.security + { supported: 8, unproven: -4, incorrect: -8, deferred: -4 }[outcome], 0, 100);
  campaign.reputation = clamp(campaign.reputation + (response === "accuse" ? -15 :
    outcome === "supported" && response === "acknowledge" ? 8 : outcome === "incorrect" ? -4 : 0), 0, 100);
  if (outcome !== "deferred") trust(state, "Maya", state.sourceChoice === "protect" ? 1 : -1);
  if (suspect === "maya" || suspect === "tess") trust(state, suspect === "maya" ? "Maya" : "Tess", -2);
  if (outcome === "supported") trust(state, "Anika", 1);
  state.outcome = outcome;
  state.stage = state.unlocked = "epilogue";
  return true;
}

export default { version: 1, location: "SAN FRANCISCO, CA", titleTeaser: "An unreleased codename. A public preview. A question you weren’t ready for.",
  sequence, beats, nextQuestions, earlyStages: ["board"], fresh, evidence, connections, optional, hints,
  collect, optionalAction, pair, suspects, methods, motives, responses, allowedResponses, sourceChoices, outcomes, canReview, resolve,
  deferPreview: "No finding will be issued. Anika will take the preview down and continue checking how the codename escaped.",
  createView, handleAction, cast, scenes };
