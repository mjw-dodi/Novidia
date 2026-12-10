import { beats, nextQuestions, createView, handleAction } from "./case05-view.js";
import { cast, scenes } from "./case05-dialogue.js";

const version = 1;
const sequence = Object.keys(beats);
const evidence = {
  A: { title: "Official distribution manifest", kind: "Fact", time: "08:40", source: "Summit secretariat · signed release register", text: "The secretariat issued two individually marked copies of the restricted policy memo: GVA-L to Clara’s liaison office and GVA-S to Novidia Strategy’s briefing account." },
  B: { title: "Validated liaison authorization", kind: "Fact", time: "08:35", source: "Issuing ministry · sealed credential and confirmation", text: "The ministry signed a standing order authorizing Clara Weiss to read GVA-L and requiring her to keep her government affiliation confidential. The ministry confirmed the order was valid on the day of the summit." },
  C: { title: "Document fingerprint comparison", kind: "Fact", time: "10:20", source: "Summit document control · broker copy and release proofs", text: "Document control matched the copy recovered from the broker to GVA-S using marks specific to each recipient. Clara’s GVA-L copy carries different marks. The comparison identifies the leaked copy, not who transferred it." },
  D: { title: "Authenticated transfer record", kind: "Fact", time: "09:12", source: "Independent relay operator · signed delivery record", text: "The relay’s signed receipt records Novidia’s ORCHID service account sending GVA-S to the broker. A linked approval signed by Novidia’s strategy office grants ORCHID that access. The records identify the account and approving office, not the person who directed the transfer." },
  E: { title: "Clara’s disclosure", kind: "Claim", time: "10:35", source: "Clara Weiss · private corridor interview", text: "Clara says she works as an intelligence liaison and had permission to read the memo. She acknowledges withholding her affiliation from Henson. Her account is not independent verification." },
};
const connections = {
  AB: "The distribution manifest lists Clara’s office as a recipient; the ministry confirmed Clara’s own authority to read its copy.",
  AC: "The leaked fingerprint belongs to Novidia Strategy’s briefing account, not the copy issued to Clara’s office.",
  AD: "The summit register records where GVA-S was issued. The relay independently records where it went.",
  BE: "The issuing ministry corroborates Clara’s account. Knowing the contents and keeping her affiliation confidential were both authorized.",
  CD: "The copy on the black market matches the copy the ORCHID service account delivered to the broker.",
};
const optional = {
  privacy: { title: "Keep Clara’s affiliation out of the press notes", text: "Clara agrees to keep the liaison channel open. Protecting her identity doesn’t change what you can verify." },
  safeguard: { title: "Ask Anika to protect the remaining summit copies", text: "Anika arranges for the secretariat to restrict access to the unaffected copies while the investigation continues." },
};
const hints = [
  "Location: check the release register and the fingerprint comparison in the summit records room.",
  "Contradiction: Clara knew the memo, but the broker’s copy carries a different mark. Verify her authority instead of assuming knowledge proves theft.",
  "Connection: match the fingerprint comparison with the relay’s transfer record. Cite the validated authorization too, to explain why Clara knew the contents.",
];
const suspects = { orchid: "ORCHID service account", clara: "Clara Weiss", defer: "Wait for more proof" };
const methods = { transfer: "Transferred Novidia Strategy’s marked copy", liaison: "Passed on the copy issued to Clara’s office", unknown: "Not established" };
const motives = { broker: "Supply restricted policy intelligence to the broker", government: "Act for her government outside her authority", unknown: "Not established" };
const responses = {
  cooperate: { label: "Cooperate with Clara", detail: "Suspend the account, preserve the records and pursue a confidential inquiry with the liaison." },
  restrict: { label: "Restrict access while verifying authority", detail: "Suspend the relevant access and keep the file confidential while counsel reviews the evidence." },
  public: { label: "Accuse Clara publicly", detail: "Name Clara before the summit press. An unsupported accusation exposes her role and puts Novidia’s reputation at risk." },
};
const allowedResponses = { orchid: ["cooperate", "restrict"], clara: ["restrict", "public"], defer: [] };
const requiredProof = ["B", "C", "D"];
const lead = "Service account · ORCHID approval signed by Novidia Strategy (authenticated via the summit relay’s delivery record)";
const outcomes = {
  confirmed: { title: "The transfer traced", text: "Clara was authorized to read the memo. The copy sold by the broker came from Novidia Strategy and was sent by the ORCHID service account." },
  unproven: { title: "The account is not proven", text: "Anika restricts access while counsel reconstructs the transfer. A later review clears Clara and traces the memo to ORCHID, too late to preserve a usable lead to its sponsor." },
  incorrect: { title: "The wrong target", text: "Clara’s government confirms that she was an authorized liaison. While Novidia pursued her, the ORCHID account continued to expose its work." },
  deferred: { title: "Finding deferred", text: "Anika limits access while counsel confirms Clara’s authority. A later review traces the leak to the ORCHID service account, after the summit inquiry has lost its chance to act on the approval." },
};

function fresh(campaign) {
  return {
    version, stage: "briefing", unlocked: "briefing", evidence: [], links: [], optionals: [], hint: 0, outcome: null,
    objective: "", interview: "", route: "", verdict: { suspect: "", method: "", motive: "", response: "", proof: [] }, campaign,
  };
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function changeTrust(state, name, delta) {
  const trust = state.campaign.trust;
  trust[name] = clamp((trust[name] || 0) + delta, -2, 2);
}

function collect(state, id) {
  if (Object.hasOwn(evidence, id) && !state.evidence.includes(id)) state.evidence.push(id);
}

function optionalAction(state, id, unlimited) {
  if (!Object.hasOwn(optional, id) || state.optionals.includes(id) || (!unlimited && state.optionals.length >= 3)) return false;
  state.optionals.push(id);
  changeTrust(state, id === "privacy" ? "Clara" : "Anika", 1);
  return true;
}

function pair(state, first, second) {
  if (first === second || !state.evidence.includes(first) || !state.evidence.includes(second)) return "Select two different collected sources.";
  const key = [first, second].sort().join("");
  if (!connections[key]) return "These sources don’t establish a new connection. Compare the copy marks and who verified each record.";
  if (!state.links.includes(key)) state.links.push(key);
  return connections[key];
}

function canReview(state, { suspect, method, motive, response, proof }) {
  return suspect === "defer" || Boolean(allowedResponses[suspect]?.includes(response) && Object.hasOwn(methods, method) &&
    Object.hasOwn(motives, motive) && proof.length >= 2 && proof.length <= 3 && new Set(proof).size === proof.length &&
    proof.every(id => state.evidence.includes(id)));
}

function resolve(state) {
  const { suspect, method, motive, response, proof } = state.verdict;
  if (state.outcome || !canReview(state, state.verdict)) return false;
  const confirmed = method === "transfer" && ["broker", "unknown"].includes(motive) && requiredProof.every(id => proof.includes(id));
  const outcome = suspect === "defer" ? "deferred" : suspect === "clara" ? "incorrect" : confirmed ? "confirmed" : "unproven";
  const { campaign } = state;
  campaign.security = clamp(campaign.security + { confirmed: 8, unproven: -8, incorrect: -12, deferred: -6 }[outcome], 0, 100);
  campaign.reputation = clamp(campaign.reputation + (response === "public" ? -15 : outcome === "confirmed" ? 4 : 0), 0, 100);
  if (response === "public") changeTrust(state, "Clara", -2);
  if (outcome === "confirmed") {
    changeTrust(state, "Anika", 1);
    if (response === "cooperate") changeTrust(state, "Clara", 1);
    if (!campaign.orchid.includes(lead)) campaign.orchid.push(lead);
  }
  state.outcome = outcome;
  state.stage = state.unlocked = "epilogue";
  return true;
}

export default {
  version, location: "GENEVA, CH", titleStrip: ["GENEVA / 10:30 CET", "A restricted memo. A concealed affiliation. An inside line."],
  sequence, beats, nextQuestions, earlyStages: ["board"], fresh, evidence, optional, hints, connections, collect, optionalAction, pair,
  suspects, methods, motives, responses, allowedResponses, requiredProof, canReview, outcomes, resolve,
  deferPreview: "Keep the file confidential and restrict access while counsel checks Clara’s authority. No finding will be issued.",
  createView, handleAction, cast, scenes,
};
