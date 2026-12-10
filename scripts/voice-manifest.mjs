import { cases } from "../cases/registry.js";

const rows = [];
const keys = new Set();
for (const [id, entry] of cases) {
  if (!entry.load) continue;
  const { default: episode } = await entry.load();
  for (const lines of Object.values(episode.scenes || {})) {
    for (const line of lines) {
      const key = `${id}/${line.id}`;
      if (keys.has(key)) throw new Error(`Duplicate dialogue line ID: ${key}`);
      keys.add(key);
      rows.push({ case: id, id: line.id, speaker: episode.cast[line.speaker].name, text: line.text, audio: line.audio });
    }
  }
}

if (process.argv.includes("--generate")) {
  if (!process.env.ELEVENLABS_API_KEY) {
    console.error("ELEVENLABS_API_KEY is required for voice generation.");
  } else {
    console.error("Voice generation is not yet enabled. Assign ElevenLabs voice IDs to speakers before implementing the batch request.");
  }
  process.exitCode = 1;
} else {
  console.log(JSON.stringify(rows, null, 2));
}
