import { cast, scenes } from "./case06-dialogue.js";
import { beats, createView, handleAction, nextQuestions } from "./case06-view.js";

const evidence = {
  A: { title: "Authenticated export approval", kind: "Fact", time: "17:26", source: "Novidia security archive · signature verified by Anika Rao", text: "Adrian Kessler personally approved the strategy service account’s export of the complete design as package LK-06. The approval identifies his signing credential, not just his office." },
  B: { title: "Production access chronology", kind: "Fact", time: "17:41", source: "Tess Morgan’s chronology · verified against venue records", text: "Tess’s production account removed a rehearsal video from the show folder at 17:41. The show folder contained video, not chip designs. The threat names a package already approved at 17:26." },
  C: { title: "Client engagement order", kind: "Fact", time: "17:12", source: "Outside counsel’s verified copy · strategy contracts register", text: "Kessler signed order O-61, retaining ORCHID’s intermediary for commercial intelligence and directing it to hold LK-06 as leverage for a licensing deal. The order names Kessler as the client, not an approver acting for someone else." },
  D: { title: "Intermediary delivery acknowledgment", kind: "Fact", time: "17:34", source: "Intermediary’s retained records · authenticated by an independent examiner", text: "The intermediary acknowledged receipt of the complete LK-06 design from Kessler under order O-61. The message records his instruction to threaten publication at launch unless the board approved his outside licensing deal." },
  E: { title: "Broker payment ledger", kind: "Fact", time: "17:06", source: "Venice broker inquiry · counsel’s authenticated evidence copy", text: "Isabella Vale and Sofia Marin accepted payment for intelligence assignments from the same ORCHID intermediary. The ledger links the two earlier leaks to the network but does not name the client who hired it." },
  F: { title: "Independent approval receipt", kind: "Fact", time: "17:27", source: "Independent records escrow · validated by outside counsel", text: "An escrow receipt countersigns Adrian Kessler’s personal approval to export the complete LK-06 design through the strategy service account. The separate escrow copy confirms who authorized the export." },
  G: { title: "Rehearsal edit note", kind: "Claim", time: "17:43", source: "Stage producer’s edit notes", text: "The producer says the deleted file was a clip of Henson losing his temper at a rehearsal cue. The note does not, by itself, establish what production could access." },
  H: { title: "ORCHID release threat", kind: "Fact", time: "17:54", source: "Novidia incident command · retained board message", text: "The board received a preview bearing the private LK-06 package tag. The message demands approval of an outside licensing deal or ORCHID will release the complete design when the keynote starts." },
};

const connections = {
  AD: "The signed authorization names Kessler and LK-06. The independent receipt puts that exact package in the intermediary’s hands.",
  BG: "The chronology and edit note explain the deletion: a rehearsal video was removed, not a design file.",
  BH: "The threat names a design package that was already approved before Tess deleted a file. The chronology places that file in a different system.",
  CD: "The strategy register names the client and the terms of order O-61. The independent acknowledgment confirms that the intermediary acted on that order.",
  CE: "The intermediary on O-61 is the same one that paid Isabella and Sofia. The ledger explains their role without establishing who sent the design.",
  DF: "Outside escrow confirms Kessler approved the package named in the intermediary’s acknowledgment.",
  DH: "The delivery instructions match the threat sent to the board: same package, same licensing demand and same launch deadline.",
};

const objectives = {
  protect: "Protect the design",
  disclose: "Tell the public what happened",
  cooperate: "Secure witnesses for a lawful inquiry",
};
const suspects = { adrian: "Adrian Kessler", tess: "Tess Morgan", clara: "Clara Weiss", defer: "No finding yet" };
const methods = { export: "Authorized an internal design export to an intermediary", production: "Copied the design through show production", policy: "Passed the design through a policy briefing" };
const motives = { licensing: "Force the board to approve an outside licensing deal", embarrass: "Hide an embarrassing rehearsal", policy: "Influence an international policy decision" };
const responses = {
  expose: { label: "Expose the full scandal", detail: "Cut access and switch to a public-only keynote. Release counsel’s verified findings, not the design, and refer the evidence to regulators." },
  cooperate: { label: "Negotiate lawful cooperation", detail: "Cut access and postpone the technical launch. Refer the evidence and ask counsel to arrange monitored witness cooperation with no immunity promises." },
  refer: { label: "Contain and refer privately", detail: "Suspend access, hold the launch and let the board preserve the records without naming anyone publicly." },
};
const allowedResponses = { adrian: ["expose", "cooperate", "refer"], tess: ["expose", "refer"], clara: ["expose", "refer"] };
const deferPreview = "Hold the technical launch, restrict access and leave the case open without naming an orchestrator.";
const optional = {
  rehearsal: { title: "Ask the producer what was cut", text: "The producer logged a single edit: a rehearsal clip, not a technical asset." },
};
const hints = [
  "Tess can account for the missing clip. For the design itself, look for a signed approval at incident command.",
  "The broker ledger names the people who were paid, not who paid for the operation. Compare who signed order O-61 with who acknowledged it.",
  "Cite the engagement order, the independent delivery acknowledgment and either authenticated approval record. Look for the same order and package in separate records.",
];
const approvalLead = "Executive approval · Adrian Kessler’s LK-06 authorization and intermediary records (verified by Novidia security and outside counsel)";
const seasonLeadTypes = ["Intermediary", "Broker payment", "Service account", "Executive approval"];
const seasonLeadCount = leads => seasonLeadTypes.filter(type => leads.some(lead => lead.startsWith(type + " · "))).length;
const outcomes = {
  dismantled: { title: "The King of Chips", status: "ORCHID dismantled", scene: "dismantled" },
  contained: { title: "The Golden Parachute", status: "ORCHID partially contained", scene: "contained" },
  wrongful: { title: "The Wrong Woman", status: "ORCHID still active", scene: "wrongful" },
  active: { title: "The Spy Who Got Away", status: "ORCHID still active", scene: "active" },
};

const sequence = Object.keys(beats);
function fresh(campaign) {
  return {
    version: 1, stage: sequence[0], unlocked: sequence[0], evidence: [], links: [], optionals: [],
    hint: 0, outcome: null, campaign, objective: "", interview: "",
    verdict: { suspect: "", method: "", motive: "", response: "", proof: [] },
  };
}

function collect(state, id) {
  if (Object.hasOwn(evidence, id) && !state.evidence.includes(id)) state.evidence.push(id);
}
function optionalAction(state, id, unlimited) {
  if (!Object.hasOwn(optional, id) || state.optionals.includes(id) || (!unlimited && state.optionals.length >= 3)) return false;
  state.optionals.push(id);
  collect(state, "G");
  return true;
}
function pair(state, first, second) {
  if (first === second || !state.evidence.includes(first) || !state.evidence.includes(second)) return "Select two different sources you’ve collected.";
  const key = [first, second].sort().join("");
  if (!connections[key]) return "This pair doesn’t establish a new claim. Try records that identify the same package, order or event.";
  if (!state.links.includes(key)) state.links.push(key);
  return connections[key];
}
function missingProof(proof) {
  return [
    !proof.includes("A") && !proof.includes("F") && "the authenticated approval of LK-06",
    !proof.includes("C") && "the client engagement order",
    !proof.includes("D") && "the independent delivery acknowledgment",
  ].filter(Boolean);
}
function canReview(verdict) {
  return verdict.suspect === "defer" || (
    Object.hasOwn(methods, verdict.method) && Object.hasOwn(motives, verdict.motive) &&
    allowedResponses[verdict.suspect]?.includes(verdict.response) &&
    verdict.proof.length >= 2 && verdict.proof.length <= 3 && new Set(verdict.proof).size === verdict.proof.length
  );
}
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function resolve(state) {
  const { verdict, campaign } = state;
  if (state.outcome || !canReview(verdict) || verdict.proof.some(id => !state.evidence.includes(id))) return false;
  const { suspect, method, motive, proof, response } = verdict;
  const correct = suspect === "adrian" && method === "export" && motive === "licensing" && !missingProof(proof).length;
  const incorrect = suspect === "tess" || suspect === "clara";
  state.finding = correct ? "substantiated" : incorrect ? "incorrect" : suspect === "defer" ? "deferred" : "unsupported";
  const trust = (name, delta) => {
    campaign.trust[name] = clamp((campaign.trust[name] || 0) + delta, -2, 2);
  };

  if (state.interview === "private") trust("Tess", 1);
  if (suspect === "tess") trust("Tess", -2);
  if (suspect === "clara") trust("Clara", -2);
  if (correct) {
    const security = { expose: 8, cooperate: 12, refer: 4 };
    const reputation = { expose: 8, cooperate: 4, refer: 0 };
    campaign.security = clamp(campaign.security + security[response], 0, 100);
    campaign.reputation = clamp(campaign.reputation + reputation[response], 0, 100);
    trust("Anika", 1);
    if (response === "cooperate") trust("Clara", 1);
    if (!campaign.orchid.includes(approvalLead)) campaign.orchid.push(approvalLead);
  } else {
    campaign.security = clamp(campaign.security - (suspect === "defer" ? 6 : 12), 0, 100);
    campaign.reputation = clamp(campaign.reputation - (response === "expose" ? 15 : incorrect ? 4 : 0), 0, 100);
    if (incorrect || response === "expose") trust("Anika", -1);
  }

  const fullTrail = seasonLeadCount(campaign.orchid) === seasonLeadTypes.length;
  state.outcome = correct ? (fullTrail && campaign.security >= 70 ? "dismantled" : "contained") :
    incorrect && campaign.reputation < 40 ? "wrongful" : "active";
  state.stage = state.unlocked = "epilogue";
  return true;
}

export default {
  version: 1, location: "Las Vegas · Launch night", sequence, beats, earlyStages: ["board"], nextQuestions,
  fresh, evidence, optional, hints, collect, optionalAction, pair, connections, objectives, seasonLeadCount, seasonLeadTypes,
  suspects, methods, motives, responses, allowedResponses, deferPreview, missingProof, canReview, resolve, outcomes,
  createView, handleAction, cast, scenes,
};
