import { useState } from 'react';
import { Ico, I, Spin } from './Icons.jsx';
import { generateSingleSceneAPI } from '../api/supabase.js';

const InsertBar = ({ afterIdx, unitIdx, tone, contextBefore, contextAfter, onInsertBlank, onInsertAI }) => {
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [mode, setMode] = useState(null);
  const [desc, setDesc] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const close = () => { setExpanded(false); setMode(null); setDesc(""); setErr(""); };

  const handleInsertBlank = () => { onInsertBlank(unitIdx, afterIdx); close(); };

  const handleInsertAI = async () => {
    if (!desc.trim()) { setErr("추가할 내용을 입력해주세요."); return; }
    setLoading(true); setErr("");
    try {
      const ctx = `앞 장면: ${contextBefore}\n뒷 장면: ${contextAfter}`;
      const onWait = (s) => setErr(s > 0 ? `\u23F3 API 한도 대기 중... ${s}초` : "");
      const scene = await generateSingleSceneAPI(desc, tone, ctx, onWait);
      onInsertAI(unitIdx, afterIdx, scene);
      close();
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: "relative", zIndex: 1, isolation: "isolate" }}>
      <div
        style={{
          height: 32, display: "flex", alignItems: "center", cursor: "pointer",
          opacity: hovered || expanded ? 1 : 0, transition: "opacity .2s",
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { if (!expanded) setHovered(false); }}
        onClick={() => { setExpanded((e) => !e); setMode(null); }}
      >
        <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,transparent,#3a3a6a,transparent)" }} />
        <div style={{
          display: "flex", alignItems: "center", gap: 6, padding: "4px 12px",
          borderRadius: 20, border: "1px solid #3a3a6a", background: "#0d0d20",
          color: "#a5b4fc", fontSize: 11, fontWeight: 600, margin: "0 12px",
          whiteSpace: "nowrap", boxShadow: "0 0 12px rgba(99,102,241,.15)",
        }}>
          <Ico d={I.plus} size={12} color="#a5b4fc" /> 여기에 Scene 삽입
        </div>
        <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,#3a3a6a,transparent)" }} />
      </div>

      {!hovered && !expanded && (
        <div
          style={{
            position: "absolute", top: "50%", left: 0, right: 0,
            height: 2, background: "#1a1a28", cursor: "pointer", zIndex: 1,
          }}
          onMouseEnter={() => setHovered(true)}
        />
      )}

      {expanded && (
        <div style={{
          margin: "0 0 8px", borderRadius: 12, border: "1px solid #2a2a4a",
          background: "#0d0d1e", padding: "14px 16px", animation: "fadeUp .18s ease",
        }}>
          {mode === null && (
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setMode("blank")}
                style={{
                  flex: 1, padding: "10px 12px", borderRadius: 9,
                  border: "1px solid #2a2a3a", background: "#12121e",
                  color: "#ccc", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  gap: 7, transition: "all .15s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#6366f1"; e.currentTarget.style.color = "#a5b4fc"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#ccc"; }}
              >
                <Ico d={I.plus} size={14} color="currentColor" /> 빈 Scene 추가
              </button>
              <button
                onClick={() => setMode("ai")}
                style={{
                  flex: 1, padding: "10px 12px", borderRadius: 9,
                  border: "1px solid #3a2a5a", background: "#130d20",
                  color: "#c084fc", fontSize: 12, fontWeight: 600, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  gap: 7, transition: "all .15s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#a855f7"; e.currentTarget.style.background = "#1a1028"; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#3a2a5a"; e.currentTarget.style.background = "#130d20"; }}
              >
                <Ico d={I.wand} size={14} color="currentColor" /> AI로 내용 생성
              </button>
              <button
                onClick={close}
                style={{
                  width: 32, height: 36, borderRadius: 8, border: "1px solid #222",
                  background: "transparent", color: "#555", cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0, transition: "all .15s",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "#f87171"; e.currentTarget.style.borderColor = "#3f1414"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "#555"; e.currentTarget.style.borderColor = "#222"; }}
              >
                <Ico d={I.close} size={13} color="currentColor" />
              </button>
            </div>
          )}

          {mode === "blank" && (
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#888", flex: 1 }}>빈 Scene이 이 위치에 추가됩니다.</span>
              <button
                onClick={handleInsertBlank}
                style={{
                  padding: "8px 16px", borderRadius: 8, border: "none",
                  background: "#1e2a4e", color: "#a5b4fc", fontWeight: 700,
                  fontSize: 12, cursor: "pointer",
                }}
              >
                추가
              </button>
              <button
                onClick={() => setMode(null)}
                style={{
                  padding: "8px 12px", borderRadius: 8, border: "1px solid #222",
                  background: "transparent", color: "#555", fontSize: 12, cursor: "pointer",
                }}
              >
                취소
              </button>
            </div>
          )}

          {mode === "ai" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 11, color: "#666", display: "flex", alignItems: "center", gap: 5 }}>
                <Ico d={I.wand} size={11} color="#a855f7" /> 추가할 내용을 입력하면 AI가 Scene을 생성합니다
              </div>
              <textarea
                autoFocus
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="예: Button 컴포넌트의 Props 종류 설명 (variant, size, disabled 등)"
                rows={3}
                style={{
                  width: "100%", padding: "10px 12px", borderRadius: 8,
                  border: "1px solid #3a2a5a", background: "#0a0a14", color: "#d4d4e8",
                  fontSize: 13, outline: "none", resize: "vertical", lineHeight: 1.7,
                  fontFamily: "inherit", transition: "border .15s",
                }}
                onFocus={(e) => (e.target.style.borderColor = "#a855f7")}
                onBlur={(e) => (e.target.style.borderColor = "#3a2a5a")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleInsertAI();
                  if (e.key === "Escape") setMode(null);
                }}
              />
              {err && (
                <div style={{
                  fontSize: 11, color: "#f87171", background: "#1f0d0d",
                  borderRadius: 6, padding: "6px 10px",
                }}>
                  {err}
                </div>
              )}
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={handleInsertAI}
                  disabled={loading}
                  style={{
                    flex: 1, padding: "9px", borderRadius: 8, border: "none",
                    background: loading ? "#2a1a40" : "linear-gradient(135deg,#7c3aed,#a855f7)",
                    color: loading ? "#888" : "white", fontWeight: 700, fontSize: 12,
                    cursor: loading ? "not-allowed" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                  }}
                >
                  {loading ? (
                    <><Spin size={13} /> AI 생성 중...</>
                  ) : (
                    <><Ico d={I.sparkle} size={13} color="white" /> Scene 생성 &amp; 삽입</>
                  )}
                </button>
                <button
                  onClick={() => { setMode(null); setDesc(""); setErr(""); }}
                  style={{
                    padding: "9px 14px", borderRadius: 8, border: "1px solid #222",
                    background: "transparent", color: "#555", fontSize: 12, cursor: "pointer",
                  }}
                >
                  취소
                </button>
              </div>
              <div style={{ fontSize: 10, color: "#3a3a5a" }}>Ctrl+Enter 로 빠르게 생성</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InsertBar;
