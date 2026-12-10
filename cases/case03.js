import { beats, nextQuestions, createView, handleAction } from "./case03-view.js";
import { cast, scenes } from "./case03-dialogue.js";

const sequence = ["briefing", "reception", "institute", "board", "verify", "verdict", "epilogue"];
const evidence = {
  A: { title: "Dated public preprint", kind: "Fact", time: "06 Mar", source: "University public preprint repository · version 1", text: "Lena Park's public paper reports the disputed benchmark result and describes a distinctive three-pass calibration. Its publication record is dated 6 March." },
  B: { title: "Experiment notebook", kind: "Fact", time: "04 Mar", source: "Research institute lab notebook · folios 18–21", text: "Lena's working notes derive the result using three passes. The failed trials and corrected intermediate values precede the final entry, dated 4 March." },
  C: { title: "Internal benchmark revision history", kind: "Fact", time: "14–20 Mar", source: "Novidia research records · signed revision history", text: "Novidia first ran the disputed experiment on 14 March. On 16 March an internal summary imported Lena's published method and linked to her version 1 preprint. A different calibration and new scores were recorded on 20 March and never published." },
  D: { title: "Corroborating university archive", kind: "Fact", time: "05–06 Mar", source: "University records office · certified deposit and release ledger", text: "The university sealed a copy of notebook folios 18–21 on 5 March and made the matching version 1 preprint public on 6 March. The archivist verified both against the originals, including the disputed result and three-pass method." },
  E: { title: "Closed policy briefing invitation", kind: "Fact", time: "19 Mar", source: "Clara Weiss · reception invitation", text: "Clara invited Lena to a private discussion on rules for sharing research findings. The invitation was sent after both experiments. It names no sponsor, private results, or transfer of Novidia material." },
};

const connections = {
  AB: "The notebook shows how Lena worked toward the result later stated in the preprint. A date in a notebook still needs independent corroboration.",
  AC: "The apparent contradiction runs the other way: the preprint's version is dated before Novidia's first run, and the Novidia summary cites that public version.",
  AD: "The archive independently confirms that Lena's paper contained the disputed result when it went public on 6 March.",
  BC: "Lena's recorded derivation predates Novidia's experiment. Compare her notebook with a copy held by an independent custodian.",
  BD: "The sealed deposit independently fixes Lena's derivation before Novidia's experiment; the notebook was not reconstructed after the fact.",
  CD: "The university sealed Lena's notes and released her paper before Novidia's first run. The later internal summary points back to that public version.",
  CE: "Clara's invitation came after the preprint and Novidia's first experiment. It doesn't account for the overlap or establish a transfer.",
};

const objectives = {
  credit: ["Set the record straight", "Give credit where the evidence points."],
  collaborate: ["Keep a door open", "Find a way to work with independent researchers without compromising their work."],
  discretion: ["Resolve it without a public statement", "Correct Novidia's attribution without putting the people involved on the record."],
};
const approaches = { respectful: "Ask Lena to walk you through the research", direct: "Put the allegation to Lena directly" };
const suspects = { independent: "No spy proven · independent research", lena: "Dr. Lena Park", clara: "Clara Weiss", defer: "Wait for more proof" };
const methods = { public: "Novidia reused a public method", copied: "Used Novidia's confidential benchmark", policy: "Passed the benchmark through a policy briefing", unknown: "Not established" };
const motives = { research: "Pursue independent research", state: "Help a state sponsor", leverage: "Gain policy leverage", unknown: "Not established" };
const responses = {
  credit: { label: "Give Lena credit", detail: "Correct Novidia's attribution and make the chronology public without releasing the private revision." },
  collaborate: { label: "Invite Lena to collaborate", detail: "Correct the attribution and offer an opt-in replication project that leaves Lena in control of her work." },
  bury: { label: "Bury the issue", detail: "Close the file without correcting Novidia's summary. That shields the company from immediate embarrassment at a cost to scientific credibility." },
  refer: { label: "Refer privately to security", detail: "Ask security to review the allegation without identifying either woman publicly." },
  public: { label: "Accuse publicly", detail: "Put the allegation on the record. If the evidence doesn't support it, Novidia will owe a public correction." },
};
const allowedResponses = {
  independent: ["credit", "collaborate", "bury"],
  lena: ["refer", "public"],
  clara: ["refer", "public"],
  defer: [],
};
const deferPreview = "Make no public finding. Anika will preserve the records while the credit dispute remains open.";

const optional = {
  consent: { title: "Ask permission to quote the notebook", text: "Lena appreciates being asked. She agrees to the dates and method being cited, but asks you not to publish her early drafts." },
  invitation: { title: "Check the briefing guest list with Clara", text: "Clara shares the agenda: rules for publishing research and protecting peer review. There is no benchmark demonstration or transfer listed.", announcement: "Source collected: Closed policy briefing invitation" },
  audit: { title: "Ask Anika to preserve the original revisions", text: "Anika retains the signed history independently of the team that wrote the summary. The later private revision stays restricted." },
  counsel: { title: "Ask counsel about a public correction", text: "Counsel confirms you can correct attribution without disclosing private scores or publishing Lena's notebook." },
};

const hints = [
  "Location: look for the public preprint and Novidia’s signed revision history at the institute.",
  "Contradiction: which came first, the public paper or Novidia’s first run? What did the later internal summary cite?",
  "Connection: compare the university’s certified archive with the revision history. Cite both, plus either the published paper or the archived notebook.",
];

const outcomes = {
  confirmed: { title: "Independent research confirmed", tag: "CASE CLOSED", text: "Lena derived the result before Novidia ran the experiment. The overlap came from Novidia’s later summary using Lena’s public method. No spy was proven in this case." },
  unproven: { title: "Finding not substantiated", tag: "REVIEW PENDING", text: "Your finding did not establish the direction of the copying. A subsequent review confirms Lena’s research came first and Novidia’s summary reused her public method." },
  incorrect: { title: "The wrong conclusion", tag: "FINDING CORRECTED", text: "Neither Lena nor Clara is implicated by the benchmark overlap. A subsequent review traces the shared method back to Lena’s public work, not a private Novidia file." },
  deferred: { title: "Verdict deferred", tag: "CASE UNRESOLVED", text: "Anika preserves the records. A subsequent review confirms Lena derived the result before Novidia’s first run; Novidia’s later summary used her public method." },
};

function fresh(campaign) {
  return { version: 1, stage: "briefing", unlocked: "briefing", evidence: [], links: [],
    optionals: [], hint: 0, outcome: null, objective: "", approach: "", route: "", campaign,
    verdict: { suspect: "", method: "", motive: "", response: "", proof: [] } };
}

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
function trust(state, name, change) {
  state.campaign.trust[name] = clamp((state.campaign.trust[name] || 0) + change, -2, 2);
}

function chooseApproach(state, approach) {
  if (!Object.hasOwn(approaches, approach) || state.approach) return false;
  state.approach = approach;
  if (approach === "respectful") trust(state, "Lena", 1);
  return true;
}

function collect(state, id) {
  if (Object.hasOwn(evidence, id) && !state.evidence.includes(id)) state.evidence.push(id);
}

function optionalAction(state, id, unlimited) {
  if (!Object.hasOwn(optional, id) || state.optionals.includes(id) || (!unlimited && state.optionals.length >= 3)) return false;
  state.optionals.push(id);
  if (id === "consent") trust(state, "Lena", 1);
  if (id === "invitation") { collect(state, "E"); trust(state, "Clara", 1); }
  if (id === "audit") trust(state, "Anika", 1);
  return true;
}

function pair(state, first, second) {
  if (first === second || !state.evidence.includes(first) || !state.evidence.includes(second)) return "Select two different sources you’ve collected.";
  const key = [first, second].sort().join("");
  if (!connections[key]) return "These sources don't independently support a new claim. Compare their dates and who kept each record.";
  if (!state.links.includes(key)) state.links.push(key);
  return connections[key];
}

function verify(state, route) {
  if (state.route || !["university", "security"].includes(route) ||
    !state.evidence.includes("C") || !state.evidence.some(id => id === "A" || id === "B")) return false;
  state.route = route;
  collect(state, "D");
  return true;
}

function validVerdict(verdict) {
  const { suspect, method, motive, response, proof } = verdict;
  return suspect === "defer" || Boolean(Object.hasOwn(suspects, suspect) && Object.hasOwn(methods, method) &&
    Object.hasOwn(motives, motive) && allowedResponses[suspect].includes(response) &&
    proof.length >= 2 && proof.length <= 3 && new Set(proof).size === proof.length);
}

const proven = proof => proof.includes("C") && proof.includes("D") && (proof.includes("A") || proof.includes("B"));
const soundTheory = ({ method, motive }) => method === "public" && ["research", "unknown"].includes(motive);

function resolve(state) {
  const verdict = state.verdict;
  if (state.outcome || !validVerdict(verdict) ||
    (verdict.suspect !== "defer" && verdict.proof.some(id => !state.evidence.includes(id)))) return false;
  const { suspect, response, proof } = verdict;
  const outcome = suspect === "defer" ? "deferred" : suspect !== "independent" ? "incorrect" :
    proven(proof) && soundTheory(verdict) ? "confirmed" : "unproven";
  const confirmed = outcome === "confirmed";
  const { campaign } = state;
  const reputation = outcome === "incorrect" && response === "public" ? -15 :
    confirmed && response === "credit" ? 8 : confirmed && response === "collaborate" ? 5 :
    confirmed && response === "bury" ? -8 : 0;
  campaign.reputation = clamp(campaign.reputation + reputation, 0, 100);
  if (outcome === "incorrect") trust(state, suspect === "lena" ? "Lena" : "Clara", -2);
  if (confirmed) trust(state, "Lena", response === "bury" ? -1 : response === "collaborate" ? 2 : 1);
  state.outcome = outcome;
  state.stage = state.unlocked = "epilogue";
  return true;
}

function consequence({ outcome, verdict: { response } }) {
  if (outcome === "confirmed") return {
    credit: "You publish a correction crediting Lena’s work without disclosing Novidia’s private scores.",
    collaborate: "You correct the attribution. Lena agrees to discuss a joint replication, provided she can publish independently and walk away at any time.",
    bury: "You close the file without correcting the summary. Researchers lose confidence in Novidia’s willingness to credit work it uses.",
  }[response];
  if (outcome === "incorrect" && response === "public") return "Novidia retracts your allegation. The public correction costs the company credibility.";
  if (outcome === "incorrect") return "Anika keeps the allegation private and closes it when the records clear both women.";
  if (outcome === "unproven") return "Anika holds your proposed response. The case stays open until a separate review establishes the chronology.";
  return "No public finding was issued. The university keeps its original record available for the review.";
}

export default {
  version: 1, location: "ZURICH, CH", sequence, beats, nextQuestions, earlyStages: ["board"],
  cast, scenes, createView, handleAction, objectives, approaches, evidence, optional, hints, connections,
  suspects, methods, motives, responses, allowedResponses, deferPreview, outcomes,
  fresh, collect, optionalAction, pair, chooseApproach, verify, validVerdict, proven, soundTheory, resolve, consequence,
};
