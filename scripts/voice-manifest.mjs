import { mkdir, rename, stat, writeFile } from "node:fs/promises";
import { cases } from "../cases/registry.js";

const voices = {
  "Anika Rao": "EXAVITQu4vr4xnSDxMaL", // Sarah
  "Henson Juang": "TX3LPaxmHKxFdv7VOQHJ", // Liam
  "Maya Voss": "FGY2WhTYpPnrIDTdsKH5", // Laura
  "Tess Morgan": "Xb7hH8MSUJpSbSDYk0k2", // Alice
  "Robin Chen · Sponsor producer": "SAz9YHcvj6GT2YYXdXww", // River
  "Isabella Vale": "XB0fDUnXU5powFXDhCwa", // Charlotte
  "Compliance officer": "pqHfZKP75CvOlQylNhV4", // Bill
  "Panel organizer": "cgSgspJ2msm6clMCkdW9", // Jessica
  "Clara Weiss": "pFZP5JQG7iQjIQuC4Bku", // Lily
  "Dr. Lena Park": "XrExE9yKIg1WjnnlVkGX", // Matilda
  "Eva Keller": "9BWtsMINqrJLrRacOk9x", // Aria
  "Sofia Marin": "jsCqWAovK2LkecY7zXl4", // Freya
  "Lucia Bellini": "AZnzlk1XvdvUeBnXmlld", // Domi
  "Adrian Kessler": "onwK4e9ZLuTAKqWW03F9", // Daniel
};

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

async function writeAtomically(file, data) {
  const temp = new URL(`${file.href}.tmp`);
  await writeFile(temp, data);
  await rename(temp, file);
}

async function generate() {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is required for voice generation.");

  const paths = new Set();
  for (const { case: id, id: lineId, speaker, audio } of rows) {
    if (!audio) continue;
    if (!Object.hasOwn(voices, speaker)) throw new Error(`No ElevenLabs voice assigned to ${speaker}.`);
    if (audio !== `audio/case${id}/${lineId}.mp3` || paths.has(audio)) {
      throw new Error(`Invalid or duplicate clip path: ${audio}`);
    }
    paths.add(audio);
  }

  const clips = [];
  const voicedRows = rows.filter(row => row.audio);
  for (const { speaker, audio, text } of voicedRows) {
    const file = new URL(`../${audio}`, import.meta.url);
    const existing = await stat(file).catch(error => {
      if (error.code !== "ENOENT") throw error;
      return null;
    });
    if (!existing?.isFile() || !existing.size) {
      const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${voices[speaker]}?output_format=mp3_44100_64`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
        signal: AbortSignal.timeout(60_000),
      }).catch(() => { throw new Error(`ElevenLabs request failed for ${audio}.`); });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        const status = result?.detail?.status;
        const reason = typeof status === "string" && /^[a-z_]{1,40}$/.test(status) ? ` (${status})` : "";
        throw new Error(`ElevenLabs returned HTTP ${response.status}${reason} for ${audio}.`);
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!response.headers.get("content-type")?.startsWith("audio/mpeg") || !bytes.length) {
        throw new Error(`ElevenLabs did not return MP3 audio for ${audio}.`);
      }
      await mkdir(new URL(".", file), { recursive: true });
      await writeAtomically(file, bytes);
      console.log(`Generated ${audio}`);
    }
    clips.push(audio);
  }
  await writeAtomically(new URL("../audio/clips.js", import.meta.url), `export default ${JSON.stringify(clips, null, 2)};\n`);
  console.log(`Indexed ${clips.length} dialogue clips.`);
}

if (process.argv.includes("--generate")) {
  try {
    await generate();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else {
  console.log(JSON.stringify(rows, null, 2));
}
