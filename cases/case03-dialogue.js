const portrait = id => `cases/case03-portraits.svg#${id}`;
export const cast = {
  henson: { name: "Henson Juang", portrait: portrait("henson") },
  anika: { name: "Anika Rao", portrait: portrait("anika") },
  lena: { name: "Dr. Lena Park", portrait: portrait("lena") },
  clara: { name: "Clara Weiss", portrait: portrait("clara") },
  eva: { name: "Eva Keller", portrait: portrait("eva") },
};

const line = (id, speaker, text) => ({ id, speaker, text, audio: `audio/case03/${id}.mp3` });
export const scenes = {
  briefing: [
    line("briefing-match", "anika", "A research director recognized our benchmark in Lena Park’s paper. He wants to know who showed it to her."),
    line("briefing-sponsor", "henson", "The board has already put ‘state-backed’ in the meeting title. I take it they don’t have a state, or a backer."),
    line("briefing-chronology", "anika", "They have a match. We need dates and originals before this becomes an accusation."),
  ],
  reception: [
    line("reception-introduction", "clara", "Henson. If you’re here about my closed briefing, you’ll have to survive a discussion about peer review."),
    line("reception-result", "lena", "He’s here about my paper. Novidia’s research director called it proprietary on a panel this morning. I’d like to know which part he thinks he owns."),
  ],
  "reception-respectful": [
    line("reception-respectful-question", "henson", "Could you walk me through the experiment? I’d like to see the path to the result, not just the result."),
    line("reception-respectful-answer", "lena", "Of course. I burned a week on the first two passes. Come to the institute and I’ll show you the notes, mistakes included."),
  ],
  "reception-direct": [
    line("reception-direct-question", "henson", "Novidia says your result came from a confidential benchmark. Did anyone share a file with you?"),
    line("reception-direct-answer", "lena", "No. You can see my drafts at the institute. Ask someone who doesn’t work for either of us to verify the dates."),
  ],
  institute: [
    line("institute-notebook", "lena", "The notebook has the runs I threw out before the preprint. You can inspect it here. My unfinished work stays in this room."),
    line("institute-revisions", "anika", "And here’s Novidia’s signed revision history. Read the first run and the later summary separately: they're not the same record."),
    line("institute-dates", "henson", "Right. The latest document may not be the first place the method appeared."),
  ],
  "board-invitation": [
    line("board-invitation-date", "henson", "Your invitation went out after the first Novidia run. What did you need a closed room for?"),
    line("board-invitation-purpose", "clara", "To get universities to talk candidly about pressure from funders. We were there to set ground rules, not to exchange private results."),
  ],
  verify: [
    line("verify-custodian", "anika", "The university kept copies that neither team can revise. You can meet the archivist, or I’ll have records verify them through our usual channel."),
  ],
  "verify-university": [
    line("verify-university-deposit", "eva", "We sealed these notebook pages on March fifth and recorded the public release of the matching preprint on the sixth."),
    line("verify-university-signature", "eva", "I checked both originals. The result and all three passes were there before Novidia’s first run."),
  ],
  "verify-security": [
    line("verify-security-records", "anika", "University records certified the sealed notebook deposit on March fifth and the public release on the sixth."),
    line("verify-security-signature", "anika", "They checked the original copies. Both had the result and all three passes before our first run."),
  ],
  epilogue: [
    line("epilogue-orchid-document", "anika", "An ORCHID document turned up later. It contains the March twentieth revision, the one we never published."),
    line("epilogue-orchid-difference", "henson", "Different calibration, different scores. Not the version in Lena’s paper."),
    line("epilogue-orchid-confirmation", "anika", "Exactly. Security matched that private revision to our records. It’s a separate leak, and we still don’t know who sent it."),
  ],
};
