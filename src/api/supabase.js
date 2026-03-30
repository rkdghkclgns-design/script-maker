import { robustJSONParse } from '../utils/json.js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://pkwbqbxuujpcvndpacsc.supabase.co";
const EDGE_FN_URL = `${SUPABASE_URL}/functions/v1/script-maker-ai`;
const MAX_CONTENT_LENGTH = 5000;
const MAX_DESC_LENGTH = 500;

const callEdgeFunction = async (body, { onWait } = {}) => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const maxRetries = 4;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    let res;
    try {
      res = await fetch(EDGE_FN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (networkErr) {
      if (attempt < maxRetries) {
        await sleep(2000 * attempt);
        continue;
      }
      throw new Error("네트워크 오류. 인터넷 연결을 확인해주세요.");
    }

    if (res.status === 429) {
      let waitSec = 20;
      try {
        const ra = res.headers.get("retry-after");
        if (ra) {
          const v = parseFloat(ra);
          if (!isNaN(v) && v > 0) waitSec = Math.ceil(v);
        }
      } catch (_) { /* ignore */ }

      waitSec = Math.min(Math.max(waitSec, 5), 90);
      if (attempt < maxRetries) {
        if (onWait) {
          for (let s = waitSec; s > 0; s--) {
            onWait(s);
            await sleep(1000);
          }
          onWait(0);
        } else {
          await sleep(waitSec * 1000);
        }
        continue;
      }
      throw new Error(`API 요청 한도 초과. 잠시 후 다시 시도해주세요.`);
    }

    if (!res.ok) {
      let msg = `API 오류: ${res.status}`;
      try {
        const e = await res.json();
        msg = e?.error || msg;
      } catch (_) { /* ignore */ }
      if (attempt < maxRetries) {
        await sleep(Math.min(3000 * attempt, 15000));
        continue;
      }
      throw new Error(msg);
    }

    return await res.json();
  }
  throw new Error("API 호출 실패. 다시 시도해주세요.");
};

export const fetchReferenceContent = async (urls, onWait) => {
  if (!urls || urls.length === 0) return { content: "", warning: null };
  try {
    const data = await callEdgeFunction(
      { action: "research-refs", urls },
      { onWait }
    );
    return { content: data.content || "", warning: null };
  } catch (e) {
    return { content: "", warning: `참고자료 분석 실패: ${e.message}` };
  }
};

export const generateScriptAPI = async (topic, content, tone, refContent = "", onWait) => {
  if (content.length > MAX_CONTENT_LENGTH) {
    throw new Error(`내용이 너무 깁니다. ${MAX_CONTENT_LENGTH}자 이내로 입력해주세요. (현재: ${content.length}자)`);
  }
  for (let a = 1; a <= 4; a++) {
    const data = await callEdgeFunction(
      { action: "generate-script", topic, content, tone, refContent },
      { onWait }
    );

    if (data.error) throw new Error(data.error);

    const raw = data.text || "";
    try {
      return robustJSONParse(raw);
    } catch (e) {
      if (a < 4) {
        await new Promise((r) => setTimeout(r, 1000 * a));
        continue;
      }
      throw new Error(`파싱 실패: ${e.message}`);
    }
  }
  throw new Error("스크립트 생성 실패. 다시 시도해주세요.");
};

export const generateSingleSceneAPI = async (description, tone, context, onWait) => {
  if (description.length > MAX_DESC_LENGTH) {
    throw new Error(`설명이 너무 깁니다. ${MAX_DESC_LENGTH}자 이내로 입력해주세요.`);
  }
  const data = await callEdgeFunction(
    { action: "generate-scene", description, tone, context },
    { onWait }
  );

  if (data.error) throw new Error(data.error);

  const raw = data.text || "";
  return robustJSONParse(raw);
};
