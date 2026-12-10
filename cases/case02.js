import { beats, nextQuestions, createView, handleAction } from "./case02-view.js";

export default (() => {
  const evidence = {
    A: { title: "Term sheet · Version A", kind: "Fact", time: "14:05", source: "Novidia deal archive", text: "$47 billion. NOV-A is the watermark, a unique ID stamped on this copy. The distribution manifest assigns it to Isabella Vale’s advisory portal." },
    B: { title: "Term sheet · Version B", kind: "Fact", time: "14:07", source: "Novidia deal archive", text: "$45 billion. NOV-B is the watermark, a different ID stamped on this copy. It was sent to Dr. Lena Park for a separate research asset assessment." },
    C: { title: "Signed portal receipt", kind: "Fact", time: "15:42", source: "Authorized security review", text: "An identity-verified session belonging to Isabella Vale opened NOV-A before the rival revised its bid. Authorized access is not itself a leak." },
    D: { title: "Authenticated rival receipt", kind: "Fact", time: "16:11", source: "Rival bidder’s compliance office", text: "A signed delivery record names Isabella Vale as sender, the rival’s deal desk as recipient, and NOV-A as the attachment. Compliance verified the signature against its independent intake record." },
    E: { title: "Dinner menu", kind: "Fact", time: "20:00", source: "Printed menu at the dinner", text: "Late-harvest dessert wine: S$47 per glass. The number appears on the menu but says nothing about who had a valuation." },
    F: { title: "Authenticated calendar entry", kind: "Fact", time: "16:11", source: "Verified venue calendar and moderator’s check-in", text: "The moderator confirmed Lena was on stage for a Q&A at the panel venue at 16:11, away from the hotel. Her location alone cannot rule out remote contact." },
    G: { title: "Isabella’s account", kind: "Claim", time: "20:05", source: "Dinner conversation · Isabella Vale", text: "Isabella says the number was a guess based on the dessert wine. She does not explain why she singled out the board’s unpublished figure." },
    H: { title: "Bid revision memo", kind: "Fact", time: "16:26", source: "Novidia counsel’s bid timeline", text: "The rival revised its offer at 16:26. The memo does not say by how much, in which direction, or why." },
  };

  const connections = {
    AC: "Access established: Isabella’s verified session opened the copy with the unpublished $47B valuation.",
    AD: "Copy traced: the rival received the exact deal-room copy assigned to Isabella’s advisory portal.",
    BD: "Copy mismatch: Lena’s research draft was NOV-B, but the rival’s receipt names NOV-A. Her draft does not explain this delivery.",
    CD: "Access and action: separate records identify Isabella opening and sending NOV-A. Neither record identifies what valuation NOV-A contained.",
    BF: "Competing theory weakened: Lena had the $45B research draft and was in a moderated Q&A at 16:11. Neither record ties her to the $47B valuation.",
    EG: "Account tested: the menu makes 47 a plausible guess, but doesn’t establish how Isabella knew the $47B valuation.",
    DH: "Sequence established: the rival revised its bid 15 minutes after receiving NOV-A. The timing is consistent with a bidding advantage, but it doesn’t establish Isabella’s reason for sending the file.",
  };

  const approaches = {
    friendly: { label: "Friendly", line: "“Forty-seven? I was hoping you’d tell me that was the wine.”", answer: "“At these prices, the bottle ought to come with a board seat.” She lowers her voice. “If you can keep my name out of it, I can point you to someone who’ll answer on the record.”" },
    direct: { label: "Direct", line: "“That figure hasn’t gone to my board. Where did you hear it?”", answer: "She sets down her fork. “Ask your security chief what your team sent out this afternoon.”" },
    skeptical: { label: "Skeptical", line: "“An oddly precise guess. Let’s see whether the records agree.”", answer: "“Then check the records. If you want a witness, ask me without an audience.”" },
  };
  const dinnerCover = "“I guessed from the wine list. Forty-seven a glass.”";

  const suspects = { isabella: "Isabella Vale", lena: "Dr. Lena Park", coincidence: "Coincidence / no operative", defer: "Defer · insufficient proof" };
  const methods = { disclosure: "Forwarded the advisory copy", panel: "Shared her research draft", guess: "Guessed from the menu", unknown: "Not established" };
  const motives = { leverage: "Give the rival bidding leverage", research: "Protect independent research", innocent: "No hostile motive", unknown: "Not established" };
  const responses = {
    confront: { label: "Confront discreetly", detail: "Meet in private; revoke deal-room access with Anika present." },
    refer: { label: "Refer to counsel", detail: "Preserve the records for independent review. A substantiated referral strengthens the board’s confidence." },
    cooperate: { label: "Offer supervised cooperation", detail: "Contain the leak, then offer a monitored agreement about her handler." },
    contain: { label: "Contain and protect", detail: "Restrict access without naming anyone publicly." },
    public: { label: "Accuse publicly", detail: "Go on the record. A substantiated disclosure can strengthen Novidia’s reputation, but going public risks trust. An unsupported accusation damages reputation." },
  };
  const allowedResponses = {
    isabella: Object.keys(responses),
    lena: ["refer", "contain", "public"],
    coincidence: ["refer", "contain"],
    defer: [],
  };

  const optional = {
    toast: { title: "Stay for a quiet toast", text: "Isabella admits she’s tired of translating what founders want into what markets will let them have. She thanks you for keeping the conversation off the record." },
    timeline: { title: "Request an expanded bid timeline", text: "Counsel confirms that the rival revised its bid at 16:26. The memo does not say what prompted the revision." },
    checkin: { title: "Check in with Lena", text: "You promise not to turn a conference appearance into a public accusation. Lena offers to keep the line open." },
  };

  const outcomes = {
    confirmed: { title: "Disclosure confirmed", tag: "CASE CLOSED", text: "NOV-A was Isabella’s copy. Her verified portal session shows she opened it; the independent compliance record shows she delivered it to the rival." },
    unproven: { title: "Suspicion unproven", tag: "REVIEW PENDING", text: "Anika restricts deal-room access pending review. An independent audit later traces NOV-A to Isabella, after the rival has already acted on it." },
    incorrect: { title: "The wrong conclusion", tag: "CONTAINMENT DELAYED", text: "The rival keeps its advantage while Novidia pursues the wrong explanation. Anika’s team contains the immediate exposure at extra cost. A later audit shows Isabella opened NOV-A and sent it herself; neither Lena’s panel nor the wine menu explains the transmission." },
    deferred: { title: "Verdict deferred", tag: "CASE UNRESOLVED", text: "You decline to make a finding. Anika preserves the file, but several witnesses stop returning calls." },
  };

  const hints = [
    "Location: the hotel office has two term sheets. Inspect both before picking a theory.",
    "Contradiction: the $47 on the menu is a price. Which actual term sheet contains the unpublished $47 billion valuation?",
    "Connection: pair the $47B term sheet with proof of who opened it. Then look for independent evidence of whether anyone sent it.",
  ];
  const sequence = ["briefing", "dinner", "office", "verify", "board", "verdict", "epilogue"];

  function fresh(campaign) {
    return {
      version: 1, stage: "briefing", unlocked: "briefing", objective: "", approach: "", evidence: [],
      links: [], optionals: [], hint: 0, followup: false, route: "", outcome: null,
      verdict: { suspect: "", method: "", motive: "", response: "", proof: [] },
      campaign,
    };
  }

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function trust(state, name, delta) {
    state.campaign.trust[name] = clamp(state.campaign.trust[name] + delta, -2, 2);
  }
  function collect(state, id) {
    if (!state.evidence.includes(id)) state.evidence.push(id);
  }
  function approach(state, choice) {
    if (state.approach || !approaches[choice]) return;
    state.approach = choice;
    collect(state, "G");
    if (choice === "friendly") trust(state, "Isabella", 1);
    if (choice === "skeptical") trust(state, "Isabella", -1);
    if (choice === "direct") trust(state, "Anika", 1);
  }
  function optionalAction(state, id, openAgenda) {
    if (!optional[id] || state.optionals.includes(id) || (!openAgenda && state.optionals.length >= 3)) return false;
    state.optionals.push(id);
    if (id === "toast") trust(state, "Isabella", 1);
    if (id === "checkin") trust(state, "Lena", 1);
    if (id === "timeline") collect(state, "H");
    if (id === "counsel") trust(state, "Anika", 1);
    return true;
  }
  optional.counsel = { title: "Arrange a private counsel consult", text: "Counsel advises restricting access first and preserving evidence independently. Anika appreciates that you asked before going on record." };

  function verify(state, route) {
    if (state.route || !state.evidence.includes("C")) return false;
    if (route === "interview" && !state.followup) return false;
    if (route !== "security" && route !== "interview") return false;
    state.route = route;
    collect(state, "A");
    collect(state, "D");
    return true;
  }

  function pair(state, first, second) {
    if (first === second || !state.evidence.includes(first) || !state.evidence.includes(second)) return "Select two different sources you’ve collected.";
    const key = [first, second].sort().join("");
    if (!connections[key]) return "These sources don’t independently support a new claim. Compare their dates, copy IDs and provenance.";
    if (!state.links.includes(key)) state.links.push(key);
    return connections[key];
  }

  function canRenderVerdict(verdict) {
    return Boolean(suspects[verdict.suspect] && (verdict.suspect === "defer" ||
      (methods[verdict.method] && motives[verdict.motive] && allowedResponses[verdict.suspect].includes(verdict.response) &&
        new Set(verdict.proof).size === verdict.proof.length && verdict.proof.length >= 2 && verdict.proof.length <= 3)));
  }

  function finalResponse(verdict) {
    return verdict.suspect === "defer" ? "contain" : verdict.response;
  }

  function disclosureTheory(verdict) {
    return verdict.method === "disclosure" && ["leverage", "unknown"].includes(verdict.motive);
  }

  const disclosureLinks = {
    A: "Version A linking NOV-A to the confidential $47B valuation",
    C: "the signed portal receipt establishing that Isabella opened NOV-A",
    D: "the authenticated rival receipt establishing that Isabella sent NOV-A",
  };
  const missingDisclosureLinks = (proof) => Object.keys(disclosureLinks).filter(id => !proof.includes(id)).map(id => disclosureLinks[id]);

  function resolve(state) {
    const verdict = state.verdict;
    if (state.outcome || !canRenderVerdict(verdict) ||
      (verdict.suspect !== "defer" && verdict.proof.some(id => id === "E" || !state.evidence.includes(id)))) return false;
    const { suspect, proof } = verdict;
    const response = finalResponse(verdict);
    const complete = disclosureTheory(verdict) && missingDisclosureLinks(proof).length === 0;
    const outcome = suspect === "defer" ? "deferred" : suspect !== "isabella" ? "incorrect" : !complete ? "unproven" : "confirmed";
    const campaign = state.campaign;
    const exposure = { confirmed: 8, unproven: -8, incorrect: -12, deferred: -6 }[outcome];
    const publicAccusation = response === "public";
    campaign.security = clamp(campaign.security + exposure, 0, 100);
    campaign.reputation = clamp(campaign.reputation + (outcome === "confirmed" && (response === "refer" || publicAccusation) ? 8 :
      outcome !== "confirmed" && publicAccusation ? -15 : outcome === "incorrect" ? -4 : 0), 0, 100);
    if (suspect === "isabella") trust(state, "Isabella", outcome === "unproven" ? -2 : response === "cooperate" ? 1 : -1);
    if (suspect === "lena") trust(state, "Lena", -2);
    if (outcome === "confirmed") {
      trust(state, "Anika", response === "public" ? -1 : 1);
      campaign.orchid.push("Intermediary · Isabella’s handler correspondence (verified by Novidia counsel)");
    } else if (outcome === "incorrect") trust(state, "Anika", -1);
    state.outcome = outcome;
    state.stage = state.unlocked = "epilogue";
    return true;
  }

  const aftermath = {
    confront: "In private, Isabella hands over the handler’s correspondence. Anika revokes access before dessert.",
    refer: "Counsel takes custody of the records, cuts off access and verifies the handler correspondence. The board backs the referral.",
    cooperate: "With access revoked, Isabella agrees to a monitored debrief and gives counsel the handler correspondence. She won’t promise friendship.",
    contain: "Anika freezes the advisory account. Counsel independently obtains and verifies the handler correspondence.",
    public: "You go on the record. Isabella walks out, and Anika warns that the spectacle has put future sources on notice. Counsel independently recovers and authenticates the handler correspondence from the retained advisory-portal records.",
  };

  function consequence(state) {
    const response = finalResponse(state.verdict);
    if (state.outcome === "deferred") {
      return state.evidence.includes("D")
        ? "Anika keeps the authenticated NOV-A delivery receipt on file. Despite the evidence of Isabella’s involvement, the opportunity to question her about the handler passes without a finding."
        : "Anika keeps the file open. In a later incident, a compliance reviewer authenticates the NOV-A delivery, exposing Isabella after the trail to her handler has gone cold.";
    }
    if (state.outcome !== "confirmed") {
      return response === "public"
        ? "You went on the record before the evidence was ready. The board issues a correction and investors demand answers."
        : "Anika handles containment behind closed doors and keeps a record of the missing proof.";
    }
    return aftermath[response] + " The handler’s message says, “Our ORCHID client has authorized payment.”";
  }

  return { version: 1, beats, nextQuestions, createView, handleAction, location: "SINGAPORE, SG", earlyStages: ["board"],
    evidence, connections, approaches, dinnerCover, suspects, methods, motives, responses, allowedResponses, optional, outcomes, hints, sequence,
    fresh, collect, approach, optionalAction, verify, pair, canRenderVerdict, finalResponse, disclosureTheory, missingDisclosureLinks, resolve, consequence };
})();
