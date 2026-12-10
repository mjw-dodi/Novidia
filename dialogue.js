import shippedClips from "./audio/clips.js";

const availableClips = new Set(shippedClips);

const escape = text => text.replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

export function renderDialogue(scene, index, cast, lines, choice, history) {
  const line = lines[index];
  const actor = cast[line.speaker];
  const complete = index === lines.length - 1;
  return `<section class="dialogue" aria-label="Dialogue" data-dialogue="${scene}">
    <div class="dialogue-stage" tabindex="-1">
      ${actor.portrait ? `<svg class="character-art" viewBox="0 0 96 104" aria-hidden="true"><use href="${actor.portrait}"></use></svg>` : ""}
      <div class="dialogue-line"><b class="kicker">${escape(actor.name)}</b><blockquote>${escape(line.text)}</blockquote></div>
    </div>
    <div class="dialogue-actions">
      ${!complete ? choice("Next line", "dialogue-next", scene, "small primary") + choice("Skip dialogue", "dialogue-skip", scene, "small") : ""}
      <details class="dialogue-log"><summary id="dialogue-log-${scene}">Dialogue log</summary><ol tabindex="0">
        ${[...history, ...lines.slice(0, index + 1)].map(item => `<li><b>${escape(cast[item.speaker].name)}:</b> ${escape(item.text)}</li>`).join("")}
      </ol></details>
    </div>
  </section>`;
}

export function createVoicePlayer() {
  let clip;
  function stop() {
    if (!clip) return;
    clip.pause();
    clip = null;
  }
  function play(path, settings) {
    stop();
    if (!settings.voice || !settings.volume || !availableClips.has(path)) return;
    try {
      clip = new Audio(path);
      clip.volume = settings.volume / 100;
      clip.play()?.catch(() => {});
    } catch { /* Text remains available when browser audio is unavailable. */ }
  }
  return { play, stop };
}
