import { cast, scenes } from "./case04-dialogue.js";
import { createView, handleAction } from "./case04-view.js";

const beats = {
  briefing: ["Briefing", "Venice · Grand Canal"],
  gala: ["Charity gala", "Venice · Foundation gala"],
  archive: ["Auction archive", "Venice · Foundation records"],
  verify: ["Verification", "Secure line · Novidia counsel"],
  board: ["Evidence board", "Investigation desk"],
  verdict: ["Verdict", "Executive decision"],
  epilogue: ["Epilogue", "Venice · The morning after"],
};
const sequence = Object.keys(beats);
const nextQuestions = {
  briefing: "Find out what Sofia knows about the prototype shipment.",
  gala: "Check whether the note in your jacket explains what Sofia said.",
  archive: "Compare the invitation copies and find out which account opened the private one.",
  verify: "Ask counsel for independent proof of what the broker received.",
  board: "Connect the destination, access and transfer.",
  verdict: "Cite the records that support your finding and choose a response.",
};

const evidence = {
  A: { title: "Auction provenance record", kind: "Fact", time: "17:40", source: "Foundation archive · signed auction record", text: "A Novidia prototype will ship after the auction. The archive cross-references the sealed routing inserts issued with the invitations. Only insert V-04 names the real destination: Marghera. V-04 was issued to the donor account Night Heron." },
  B: { title: "Shipment-access ledger", kind: "Fact", time: "18:12", source: "Novidia · signed access log", text: "Sofia Marin verified her identity and opened V-04 from the Night Heron donor account. The ledger shows access, not delivery to anyone else." },
  C: { title: "Duplicate invitation", kind: "Fact", time: "18:23", source: "Foundation archive · print counterfoil", text: "The archive kept a duplicate of Henson’s sealed invitation. It names Trieste, a placeholder, not Marghera. The printed invitation does not explain how Sofia knew the real destination." },
  D: { title: "Authenticated broker message", kind: "Fact", time: "18:31", source: "Broker’s records · independently verified by Novidia counsel", text: "The broker confirms receipt of V-04 from Sofia Marin and records a fee paid to Sofia for the shipment destination. Counsel matched the signed receipt to the original message and the fee to a settled payment." },
  E: { title: "Sealed invitation", kind: "Fact", time: "18:24", source: "Inside Henson’s jacket", text: "The envelope lists a private auction entrance and names Trieste. It gives no instructions to pass documents and does not mention Marghera." },
};
const connections = {
  AB: "Access: V-04 alone named Marghera, and Sofia opened it through her verified donor account.",
  AC: "Different copies: the archive’s duplicate names Trieste, not the genuine destination in V-04.",
  AD: "Contents and transfer: the broker received the one insert that named the real destination.",
  BD: "Access and transfer: independent records identify Sofia opening V-04 and sending it to the broker for a fee.",
  CE: "The jacket invitation matches the archive duplicate. Neither copy names Marghera.",
};
const suspects = { sofia: "Sofia Marin", routine: "No leak · routine gala business", defer: "Wait for more proof" };
const methods = { transfer: "Sent the private routing insert to a broker", printed: "Read the destination on the printed invitation", unknown: "Not established" };
const motives = { payment: "Payment for the destination", privacy: "Protect a beneficiary", unknown: "Not established" };
const responses = {
  contain: { label: "Contain the leak", detail: "Revoke private access, reroute the shipment, and preserve the records with counsel." },
  exchange: { label: "Arrange a supervised exchange", detail: "Secure the shipment first, then let counsel supervise Sofia’s debrief. Do not share any new shipment details." },
};
const allowedResponses = { sofia: ["contain", "exchange"], routine: ["contain"], defer: [] };
const optional = {
  confidence: { title: "Promise to keep the beneficiary’s identity private", text: "Sofia thanks you for not making the beneficiary part of the investigation." },
};
const hints = [
  "Check the auction archive. The printed invitations and the private routing insert contain different destinations.",
  "The shipment-access ledger identifies who opened V-04. Opening it is not proof of sending it.",
  "Ask counsel to authenticate the broker’s message. Cite the records that establish the contents, access and paid transfer.",
];
const outcomes = {
  contained: { title: "Leak contained", tag: "CASE CLOSED" },
  exchange: { title: "Supervised exchange", tag: "CASE CLOSED" },
  unproven: { title: "Suspicion unproven", tag: "REVIEW PENDING" },
  incorrect: { title: "The wrong conclusion", tag: "CONTAINMENT DELAYED" },
  deferred: { title: "Verdict deferred", tag: "CASE UNRESOLVED" },
};
const orchidLead = "Broker payment · V-04 payment ledger (authenticated by Novidia counsel) names Sofia Marin and Isabella Vale under the same ORCHID intermediary";
const proofChain = ["A", "B", "D"];

function fresh(campaign) {
  return {
    version: 1, stage: sequence[0], unlocked: sequence[0], evidence: [], links: [], optionals: [], hint: 0, outcome: null, campaign,
    verdict: { suspect: "", method: "", motive: "", response: "", proof: [] },
  };
}

function collect(state, id) {
  if (Object.hasOwn(evidence, id) && !state.evidence.includes(id)) state.evidence.push(id);
}

function changeTrust(state, name, delta) {
  state.campaign.trust[name] = Math.max(-2, Math.min(2, (state.campaign.trust[name] || 0) + delta));
}

function optionalAction(state, id, unlimited) {
  if (!Object.hasOwn(optional, id) || state.optionals.includes(id) || (!unlimited && state.optionals.length >= 3)) return false;
  state.optionals.push(id);
  changeTrust(state, "Sofia", 1);
  return true;
}

function pair(state, first, second) {
  if (first === second || !state.evidence.includes(first) || !state.evidence.includes(second)) return "Select two different sources you’ve collected.";
  const key = [first, second].sort().join("");
  if (!Object.hasOwn(connections, key)) return "These sources don’t establish a new claim together. Compare the copy IDs, destinations and times.";
  if (!state.links.includes(key)) state.links.push(key);
  return connections[key];
}

function canRenderVerdict(state, proof) {
  const { suspect, method, motive, response } = state.verdict;
  if (!Object.hasOwn(suspects, suspect)) return false;
  if (suspect === "defer") return true;
  return Object.hasOwn(methods, method) && Object.hasOwn(motives, motive) && allowedResponses[suspect].includes(response) &&
    proof.length >= 2 && proof.length <= 3 && new Set(proof).size === proof.length && proof.every(id => id !== "E" && state.evidence.includes(id));
}

function missingProof(proof) {
  return proofChain.filter(id => !proof.includes(id));
}

function transferTheory({ method, motive }) {
  return method === "transfer" && (motive === "payment" || motive === "unknown");
}

function resolve(state) {
  const { suspect, proof, response } = state.verdict;
  if (state.outcome || !canRenderVerdict(state, proof)) return false;
  const outcome = suspect === "defer" ? "deferred" : suspect !== "sofia" ? "incorrect" :
    missingProof(proof).length || !transferTheory(state.verdict) ? "unproven" : response === "exchange" ? "exchange" : "contained";
  const confirmed = outcome === "exchange" || outcome === "contained";
  const campaign = state.campaign;
  const security = { contained: 8, exchange: 8, unproven: -8, incorrect: -12, deferred: -6 };
  campaign.security = Math.max(0, Math.min(100, campaign.security + security[outcome]));
  if (confirmed) {
    changeTrust(state, "Anika", 1);
    changeTrust(state, "Sofia", outcome === "exchange" ? 1 : -1);
    if (!campaign.orchid.includes(orchidLead)) campaign.orchid.push(orchidLead);
  } else if (outcome === "unproven") changeTrust(state, "Sofia", -2);
  else if (outcome === "incorrect") changeTrust(state, "Anika", -1);
  state.outcome = outcome;
  state.stage = state.unlocked = "epilogue";
  return true;
}

export default {
  version: 1, location: "VENICE, IT", sequence, beats, earlyStages: ["board"], nextQuestions, fresh,
  evidence, optional, hints, collect, optionalAction, pair, connections,
  suspects, methods, motives, responses, allowedResponses, resolve, outcomes, canRenderVerdict, missingProof, transferTheory,
  deferPreview: "No finding will be issued. Anika will restrict access while counsel keeps the records open.",
  createView, handleAction, cast, scenes,
};
