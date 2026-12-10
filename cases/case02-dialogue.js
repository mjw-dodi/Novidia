const portrait = id => `cases/case02-portraits.svg#${id}`;
export const cast = {
  henson: { name: "Henson Juang", portrait: portrait("henson") },
  isabella: { name: "Isabella Vale", portrait: portrait("isabella") },
  anika: { name: "Anika Rao", portrait: portrait("anika") },
  organizer: { name: "Panel organizer", portrait: portrait("organizer") },
  compliance: { name: "Compliance officer", portrait: portrait("compliance") },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case02/${id}.mp3` });
export const scenes = {
  briefing: [
    line("briefing-warning", "anika", "Someone may have sent our confidential purchase estimate to a rival bidder."),
    line("briefing-job", "henson", "I’ll find out what they got, who sent it, and what we can prove."),
  ],
  dinner: [
    line("dinner-number", "isabella", "Forty-seven billion seems a little ambitious, Henson."),
  ],
  "dinner-friendly": [
    line("friendly-question", "henson", "Forty-seven? I was hoping you’d tell me that was the wine."),
    line("friendly-cover", "isabella", "I guessed from the wine list. Forty-seven a glass."),
    line("friendly-answer", "isabella", "At these prices, the bottle ought to come with a board seat."),
  ],
  "dinner-direct": [
    line("direct-question", "henson", "That figure hasn’t gone to my board. Where did you hear it?"),
    line("direct-cover", "isabella", "I guessed from the wine list. Forty-seven a glass."),
    line("direct-answer", "isabella", "If that's not enough, ask Anika what your team sent out this afternoon."),
  ],
  "dinner-skeptical": [
    line("skeptical-question", "henson", "That’s an oddly precise guess. Let’s see if the records agree."),
    line("skeptical-cover", "isabella", "I guessed from the wine list. Forty-seven a glass."),
    line("skeptical-answer", "isabella", "Then check the records. If you want a witness, ask me without an audience."),
  ],
  followup: [
    line("followup-question", "henson", "I won’t quote you. Who can check what happened?"),
    line("followup-contact", "isabella", "Ask the panel organizer for the compliance contact. That keeps my name out of it."),
  ],
  "ask-anika": [
    line("anika-record", "anika", "I found the signed access record. Isabella opened the copy marked NOV-A. That’s the identifying stamp on her copy."),
    line("anika-distinction", "anika", "Opening a file isn’t the same as sending it. We still need proof of delivery."),
  ],
  verify: [
    line("verify-request", "anika", "We need a record from the rival showing what they received."),
  ],
  "verify-security": [
    line("security-request", "anika", "Our lawyers asked the rival’s compliance office for an independent copy."),
    line("security-reply", "compliance", "I’ve sent you the signed delivery record. It matches our own log."),
  ],
  "verify-interview": [
    line("interview-organizer", "organizer", "I can’t speak for their deal team. The compliance office will have the intake record."),
    line("interview-compliance", "compliance", "I checked the signature against our intake log. Your lawyers can check the record themselves."),
  ],
  "board-followup": [
    line("board-question", "henson", "The menu says forty-seven dollars. Why did you say billion?"),
    line("board-answer", "isabella", "You asked where the number came from. That’s all I’m willing to tell you."),
  ],
  confirmed: [
    line("confirmed-isabella", "isabella", "I sold them your ceiling, Henson. The handler paid me to tell them the most you’d pay."),
  ],
};
