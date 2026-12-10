const portrait = id => `cases/case06-portraits.svg#${id}`;
export const cast = {
  henson: { name: "Henson Juang", portrait: portrait("henson") },
  anika: { name: "Anika Rao", portrait: portrait("anika") },
  tess: { name: "Tess Morgan", portrait: portrait("tess") },
  adrian: { name: "Adrian Kessler", portrait: portrait("adrian") },
  clara: { name: "Clara Weiss", portrait: portrait("clara") },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case06/${id}.mp3` });
export const scenes = {
  briefing: [
    line("briefing-threat", "anika", "ORCHID just sent the board a page from our new design. Approve an outside licensing deal, or they publish the whole thing when you walk onstage."),
    line("briefing-hold", "henson", "Can we hold the technical demo without switching off the giant hologram of my face? Actually, start with the demo."),
    line("briefing-evidence", "anika", "I can hold the demo now. If you want the board to act on a name, bring me a signed approval and records from both sides of the handoff."),
  ],
  rehearsal: [
    line("rehearsal-deletion", "tess", "Yes, I deleted a file. No, it wasn’t a chip design. If you want to know what I cut, ask me off headset."),
    line("rehearsal-difference", "henson", "You own the show folder. Who can tell me whether that account ever touched the design archive?"),
  ],
  "tess-private": [
    line("private-promise", "henson", "Off headset. I’m asking what you did, not who you embarrassed."),
    line("private-clip", "tess", "It was the clip of you shouting at the rehearsal countdown. I wanted the crew to get through tonight without becoming somebody’s viral video."),
    line("private-record", "tess", "Here’s my access chronology. Check it against the venue logs. The show folder and design archive are separate."),
  ],
  "tess-formal": [
    line("formal-record", "henson", "Let’s put the deletion on the record. Which account, which file?"),
    line("formal-clip", "tess", "Production account. Rehearsal video. You yelled at a countdown clock and I cut the clip. Check the chronology if you need it in that much detail."),
  ],
  command: [
    line("command-verification", "anika", "I can verify the export approval here, or you can get a countersigned copy from independent escrow. Either way, compare it with the engagement order and delivery receipt."),
    line("command-ledger", "clara", "I was following the intermediary, not handing it documents. Counsel brought the Venice payment ledger. It shows who took assignments but not who called the shots."),
    line("command-scope", "henson", "Then we need the person who signed the order, the person who approved the export, and a receipt that connects the two."),
  ],
  boardroom: [
    line("boardroom-denial", "adrian", "The strategy office approves exports every day. An approval doesn’t tell this board who delivered a file."),
    line("boardroom-citations", "anika", "That part’s true. An approval gives you authorization. The engagement order and the other side’s receipt tell you who commissioned the delivery and what they wanted."),
    line("boardroom-choice", "henson", "I can tell the board what the records prove. What we do with that is a separate decision."),
  ],
  dismantled: [
    line("dismantled-adrian", "anika", "The board removed Adrian Kessler’s access. We traced the orders, the intermediary payments and the approvals. Investigators shut down ORCHID’s remaining channels before the design went out."),
    line("dismantled-witnesses", "clara", "Isabella and Sofia took the assignments knowingly. Their ledger was a route into the network, not permission for anyone to look the other way."),
    line("dismantled-close", "henson", "No slide for that. Tell the crew they’ve done enough tonight."),
  ],
  contained: [
    line("contained-adrian", "anika", "Your finding held up. Adrian Kessler directed the export and threatened the board. We cut his access, but we couldn’t close every channel before launch."),
    line("contained-witnesses", "clara", "Isabella and Sofia knew who they were working for. I was tracing the payments. The evidence we still have may help find whoever’s left."),
  ],
  wrongful: [
    line("wrongful-reckoning", "anika", "Independent review cleared the person you named and identified Adrian Kessler’s order. He was the client. ORCHID kept operating while the board dealt with the fallout."),
    line("wrongful-close", "henson", "I gave them a name before I had a case. I’ll put the correction on the record myself."),
  ],
  active: [
    line("active-reckoning", "anika", "A later review established that Adrian Kessler commissioned the export. By then the intermediary had gone quiet. The launch hold slowed ORCHID down, but didn’t dismantle it."),
    line("active-close", "henson", "Keep the records and make sure we can explain what they prove. Next time, that has to come before the keynote."),
  ],
};
