const portrait = id => `cases/case04-portraits.svg#${id}`;
export const cast = {
  henson: { name: "Henson Juang", portrait: portrait("henson") },
  anika: { name: "Anika Rao", portrait: portrait("anika") },
  sofia: { name: "Sofia Marin", portrait: portrait("sofia") },
  archivist: { name: "Lucia Bellini", portrait: portrait("archivist") },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case04/${id}.mp3` });

export const scenes = {
  briefing: [
    line("briefing-gala", "anika", "The foundation auctions the prototype tonight. It ships after the gala. The destination stays private until it arrives."),
    line("briefing-jacket", "henson", "I wore the jacket with the inside pocket. In Venice, even the coat check has a waiting list."),
  ],
  gala: [
    line("gala-marghera", "sofia", "Will the prototype reach Marghera before dawn? I’d like the winning bidder to hear from me first."),
    line("gala-question", "henson", "Marghera? That destination wasn’t announced. And there’s a sealed invitation in my jacket. Did you put it there?"),
    line("gala-invitation", "sofia", "My staff handed out the invitations. The auction archive keeps a copy. If you think I wrote you a secret note, check it."),
    line("gala-pseudonym", "sofia", "You’ll also see Night Heron on the donor list. That’s my account. I use a different name so nobody can trace the grant to the person it helps."),
  ],
  archive: [
    line("archive-intro", "archivist", "I’m Lucia, the foundation archivist. I have the auction provenance record and a duplicate of the invitation in your pocket."),
    line("archive-compare", "archivist", "The printed invitation names Trieste. Only one private insert names Marghera. Compare the insert number with Novidia’s shipment-access ledger."),
    line("archive-access", "anika", "The log can tell us who opened that insert. It can’t tell us who sent it on."),
  ],
  verify: [
    line("verify-counsel", "anika", "Counsel got a message from the broker’s records. Let me request the original so we can check the signature and payment."),
  ],
  receipt: [
    line("receipt-verified", "anika", "Counsel checked the original. The broker says Sofia sent V-04. The payment cleared. She sold the destination."),
    line("receipt-proof", "henson", "Then the name on the donor list isn’t the proof. It’s the same numbered insert in the archive, the access log and the broker’s receipt."),
  ],
  "receipt-archive": [
    line("receipt-archive-reference", "archivist", "I gave counsel the reference for V-04. They found the original receipt for that exact insert."),
    line("receipt-archive-verified", "anika", "The broker’s signature checked out. Sofia sent V-04, and the broker paid her for it. The account name alone never told us that."),
  ],
  contained: [
    line("contained-reroute", "anika", "We revoked Sofia’s access and rerouted the prototype. Counsel preserved the broker’s payment ledger."),
    line("orchid-ledger", "anika", "Counsel verified the payment ledger. It names Sofia Marin and Isabella Vale. The same ORCHID intermediary paid them both."),
  ],
  exchange: [
    line("exchange-reroute", "anika", "Access is revoked. The prototype is on a new route. Counsel is staying for the debrief."),
    line("exchange-sofia", "sofia", "I can tell you who sent the payments. But the beneficiary has nothing to do with this."),
    line("exchange-henson", "henson", "We’re asking about the payments, not the beneficiary."),
    line("exchange-ledger", "anika", "Counsel verified what you told us against the original ledger. The same ORCHID intermediary paid you and Isabella Vale."),
  ],
  unproven: [
    line("unproven-review", "anika", "I’ll restrict access while counsel reviews the case. Your finding doesn’t establish a paid transfer. We can’t act on it as if it does."),
  ],
  incorrect: [
    line("incorrect-audit", "anika", "A later audit found that Sofia sold the real destination. The printed invitation was a distraction. We moved the prototype, but the delay cost us."),
  ],
  deferred: [
    line("deferred-review", "anika", "No finding. I’ll restrict access and keep the records open. The broker stopped answering before we could ask about the network."),
  ],
};
