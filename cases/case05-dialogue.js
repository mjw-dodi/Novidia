export const cast = {
  henson: { name: "Henson Juang", portrait: "cases/case02-portraits.svg#henson" },
  anika: { name: "Anika Rao", portrait: "cases/case02-portraits.svg#anika" },
  clara: { name: "Clara Weiss", portrait: "cases/case05-portraits.svg#clara" },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case05/${id}.mp3` });

export const scenes = {
  briefing: [
    line("briefing-detain", "anika", "A broker is selling the summit’s restricted policy memo. Clara quoted a sentence that never made it into the public release. I want security to detain her."),
    line("briefing-hold", "henson", "Give me until the press briefing. Knowing a sentence and selling it are two different things."),
  ],
  corridor: [
    line("corridor-press", "clara", "The press wants a quote. Your security chief wants my badge. Which one sent you?"),
    line("corridor-question", "henson", "Neither. I want to know how you saw that memo."),
  ],
  "corridor-private": [
    line("private-terms", "henson", "Let’s keep this between us while I check the facts."),
    line("private-disclosure", "clara", "I’m an intelligence liaison. My ministry authorized me to read our copy and ordered me not to discuss my role. I can introduce you to someone who’ll confirm both."),
  ],
  "corridor-direct": [
    line("direct-question", "henson", "You quoted the restricted copy. Who gave you access?"),
    line("direct-disclosure", "clara", "My ministry did. I’m their intelligence liaison, and I wasn’t allowed to tell you that before. I’ll introduce you to someone who can confirm it."),
  ],
  records: [
    line("records-marks", "anika", "The secretariat puts a different set of marks on each restricted copy. We can compare the broker’s copy with the ones they issued."),
    line("records-limit", "henson", "That tells us which copy got out. We still need a record of who sent it."),
  ],
  verify: [
    line("verify-sources", "anika", "We need two independent answers: did the ministry authorize Clara, and what does the relay operator say it delivered?"),
    line("verify-choose", "henson", "Counsel can contact both offices formally, or we can start with Clara’s introduction. Either way, ask for signed records."),
  ],
  "verify-counsel": [
    line("counsel-order", "anika", "Counsel checked the signed order with the ministry. Clara could read the liaison copy, and the order required her to keep her role confidential."),
    line("counsel-receipt", "anika", "The relay operator authenticated its receipt separately. It says Novidia’s ORCHID service account sent GVA-S to the broker under an approval from our strategy office."),
  ],
  "verify-liaison": [
    line("liaison-order", "clara", "You have the ministry’s direct confirmation. My order covers the liaison copy. It doesn’t give me access to Novidia’s copy."),
    line("liaison-receipt", "anika", "I checked the separate relay receipt with its operator. ORCHID sent GVA-S, the Strategy copy. The approval points to our strategy office, not to a person yet."),
  ],
  "ending-confirmed": [
    line("confirmed-contained", "anika", "I shut down the account and preserved the approval. It’s a verified link to Strategy, but it doesn’t tell us who ordered the leak."),
    line("confirmed-reckoning", "henson", "We came here looking for someone outside the company. Next time, let’s start with what we can prove."),
  ],
  "ending-unproven": [
    line("unproven-review", "anika", "We had the right account in mind, but we couldn’t support that finding in time. Counsel has cleared Clara and is reviewing our access controls."),
    line("unproven-evidence", "henson", "Getting the answer right isn’t the same as showing our work."),
  ],
  "ending-incorrect": [
    line("incorrect-clear", "anika", "The ministry cleared Clara. An account inside Novidia sent the broker our copy. I wish we’d spent that hour looking at our own records."),
    line("incorrect-repair", "henson", "Correct the report. Put my name on the correction, not hers."),
  ],
  "ending-public": [
    line("public-cost", "clara", "Your press statement exposed my role. The ministry can correct a false charge; it can’t give me back my cover."),
    line("public-correction", "henson", "I’ll retract it on the record. Novidia owes you more than a private apology."),
  ],
  "ending-deferred": [
    line("deferred-closure", "anika", "I restricted access and kept Clara’s name out of it. The later review found the account, but we missed our chance to follow the approval here."),
    line("deferred-next", "henson", "Keep the file open. We’ll need a better answer before the keynote."),
  ],
};
