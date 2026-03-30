export const robustJSONParse = (rawText) => {
  let text = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const start = text.indexOf("{");
  if (start === -1) throw new Error("JSON 객체를 찾을 수 없습니다.");
  text = text.slice(start);

  try { return JSON.parse(text); } catch (_) { /* continue */ }

  const last = text.lastIndexOf('"}');
  if (last !== -1) {
    const r = text.slice(0, last + 2) + "]}";
    try { return JSON.parse(r); } catch (_) { /* continue */ }
    try { return JSON.parse(r.replace(/,\s*\]}/g, "]}")); } catch (_) { /* continue */ }
  }

  let depth = 0, inStr = false, esc = false;
  const fix = text.trimEnd().replace(/,\s*$/, "");
  for (let i = 0; i < fix.length; i++) {
    const c = fix[i];
    if (esc) { esc = false; continue; }
    if (c === "\\" && inStr) { esc = true; continue; }
    if (c === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") depth--;
  }

  let close = "";
  for (let i = 0; i < depth; i++) close += i === 0 ? "]}" : "}";
  try { return JSON.parse(fix + close); } catch (_) { /* continue */ }

  throw new Error("JSON 파싱 실패. 다시 시도해주세요.");
};
