const portrait = id => `cases/case01-portraits.svg#${id}`;
export const cast = {
  anika: { name: "Anika Rao", portrait: portrait("anika") },
  henson: { name: "Henson Juang", portrait: portrait("henson") },
  maya: { name: "Maya Voss", portrait: portrait("maya") },
  producer: { name: "Robin Chen · Sponsor producer", portrait: portrait("producer") },
  tess: { name: "Tess Morgan", portrait: portrait("tess") },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case01/${id}.mp3` });

export const scenes = {
  briefing: [
    line("briefing-request", "anika", "Maya Voss just asked about LANTERN. We haven’t announced the name. Before anyone says ‘spy,’ find out what she actually knows."),
    line("briefing-rehearsal", "henson", "I said it once at rehearsal. I thought the only people listening were paid not to."),
  ],
  afterparty: [
    line("afterparty-question", "maya", "Is LANTERN a chip, Henson, or just what you call the thing that’s going to save the quarter?"),
  ],
  "maya-direct": [
    line("direct-question", "henson", "Where did you hear that name?"),
    line("direct-reply", "maya", "I sent you the link before I came over. It was on the sponsor’s press page. I was hoping you’d tell me what it meant."),
  ],
  "maya-private": [
    line("private-question", "henson", "Let’s get away from the microphones. What did you actually see?"),
    line("private-reply", "maya", "One word in the sponsor’s captions. The link’s in my interview request. A word isn’t a schematic."),
  ],
  rehearsal: [
    line("rehearsal-archive", "tess", "I signed off on the slides, not the preview. The sponsor kept its own recording and the exact captions that went live. Check those before you check my calendar."),
  ],
  verify: [
    line("verify-instructions", "anika", "The caption and the design room are separate questions. Check what the public could see, then check the actual access records."),
  ],
  "verify-sponsor": [
    line("sponsor-export", "producer", "That was my rehearsal export. I picked the wrong caption file for the press preview. It went up before anyone checked it."),
    line("sponsor-audit", "anika", "My team checked the design-room log separately. Nothing in that window points to a design theft."),
  ],
  "verify-security": [
    line("security-export", "anika", "The preview copy matches the sponsor’s rehearsal recording. The publisher confirmed they exported the rehearsal captions by mistake."),
    line("security-audit", "anika", "The preview held no designs. Our access audit found no sign of a design leaving the room, either."),
  ],
  "ending-supported": [
    line("supported-finding", "anika", "Maya got the name from a public rehearsal caption. There’s no evidence she stole a design. Let’s fix the export, not punish the person who noticed it."),
    line("supported-orchid", "anika", "One other thing: a new design-access request came in under ORCHID. I don’t know who’s behind it yet."),
  ],
  "ending-unproven": [
    line("unproven-finding", "anika", "You had the right place to look, but not enough to sign off. The completed audit traced the name to a rehearsal caption. It found no evidence of design theft."),
    line("unproven-orchid", "anika", "There’s also a new access request marked ORCHID. That’s a separate lead, and it isn’t verified."),
  ],
  "ending-incorrect": [
    line("incorrect-finding", "anika", "The audit traced the name to the public rehearsal caption, not to your suspect. Maya didn’t need anyone in the design room to learn it."),
    line("incorrect-orchid", "anika", "Now there’s a different problem: a design-access request marked ORCHID. We haven’t verified the sender."),
  ],
  "ending-deferred": [
    line("deferred-finding", "anika", "I kept the file open. The audit traced the word to the public rehearsal captions and found no evidence a design was stolen."),
    line("deferred-orchid", "anika", "A separate access request just came in marked ORCHID. I’m holding it until we can verify the sender."),
  ],
};
