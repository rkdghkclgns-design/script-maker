const stripTags = (t = "") =>
  t.replace(/<accent>/g, "")
    .replace(/<\/accent>/g, "")
    .replace(/<pause>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const toSrtTime = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
};

export const srtTimeToSec = (t = "") => {
  const m = t.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return parseInt(m[1]) * 3600 + parseInt(m[2]) * 60 + parseInt(m[3]) + parseInt(m[4]) / 1000;
};

export const buildSRT = (scripts) => {
  let idx = 1;
  const lines = [];
  let globalOffset = 0;

  scripts.forEach((s) => {
    const scenes = s.data.scenes || [];
    const totalSec = s.data.estimated_duration_seconds || scenes.length * 15;
    const perScene = totalSec / Math.max(scenes.length, 1);

    scenes.forEach((scene, si) => {
      const plain = stripTags(scene.script);
      if (!plain) return;
      const words = plain.split(" ");
      let chunk = "";
      const chunks = [];
      words.forEach((w) => {
        if ((chunk + " " + w).trim().length > 72) {
          chunks.push(chunk.trim());
          chunk = w;
        } else {
          chunk = (chunk + " " + w).trim();
        }
      });
      if (chunk) chunks.push(chunk.trim());

      const chunkDur = perScene / Math.max(chunks.length, 1);
      const sceneStart = globalOffset + si * perScene;
      chunks.forEach((c, ci) => {
        const start = sceneStart + ci * chunkDur;
        const end = start + chunkDur - 0.1;
        lines.push(`${idx}\n${toSrtTime(start)} --> ${toSrtTime(end)}\n${c}\n`);
        idx++;
      });
    });
    globalOffset += totalSec;
  });

  return lines.join("\n");
};

export const parseSRT = (text) => {
  const cues = [];
  const blocks = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split(/\n\n+/);
  blocks.forEach((block) => {
    const lines = block.trim().split("\n");
    if (lines.length < 3) return;
    const num = lines[0].trim();
    const time = lines[1].trim();
    const txt = lines.slice(2).join("\n").trim();
    if (!time.includes("-->")) return;
    const [start, end] = time.split("-->").map((t) => t.trim());
    cues.push({ num, start, end, text: txt });
  });
  return cues;
};

export const cuesToSRT = (cues) =>
  cues.map((c, i) => `${i + 1}\n${c.start} --> ${c.end}\n${c.text}\n`).join("\n");
