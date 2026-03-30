import { useState } from 'react';
import { Ico, I } from './Icons.jsx';
import { srtTimeToSec, toSrtTime } from '../utils/srt.js';

const SRTCueCard = ({ cue, idx, onChange, onDelete }) => {
  const [editText, setEditText] = useState(false);
  const [editTime, setEditTime] = useState(false);
  const [textVal, setTextVal] = useState("");
  const [startVal, setStartVal] = useState("");
  const [endVal, setEndVal] = useState("");

  const saveText = () => { onChange({ ...cue, text: textVal }); setEditText(false); };

  const saveTime = () => {
    let s = srtTimeToSec(startVal), e = srtTimeToSec(endVal);
    if (isNaN(s) || isNaN(e) || s < 0) s = srtTimeToSec(cue.start);
    if (isNaN(e) || e <= s) e = s + 1;
    onChange({ ...cue, start: toSrtTime(s), end: toSrtTime(e) });
    setStartVal(toSrtTime(s)); setEndVal(toSrtTime(e));
    setEditTime(false);
  };

  const shift = (delta) => {
    let s = srtTimeToSec(cue.start) + delta;
    let e = srtTimeToSec(cue.end) + delta;
    if (s < 0) { e -= s; s = 0; }
    const ns = toSrtTime(s), ne = toSrtTime(e);
    setStartVal(ns); setEndVal(ne);
    onChange({ ...cue, start: ns, end: ne });
  };

  const mono = { fontFamily: "'DM Mono',monospace" };

  return (
    <div
      style={{
        borderRadius: 10, border: "1px solid #15152a", background: "#0d0d1e",
        padding: "10px 14px", transition: "border .15s", position: "relative",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#252540")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#15152a")}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 7 }}>
        <span style={{
          ...mono, fontSize: 9, color: "#38bdf8", fontWeight: 700,
          background: "#061824", padding: "2px 7px", borderRadius: 3,
          border: "1px solid #0a2a3a", flexShrink: 0,
        }}>
          #{idx + 1}
        </span>

        {editTime ? (
          <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1, flexWrap: "wrap" }}>
            <input value={startVal} onChange={(e) => setStartVal(e.target.value)}
              style={{ ...mono, width: 110, padding: "2px 6px", borderRadius: 4, border: "1px solid #0ea5e9", background: "#060e14", color: "#38bdf8", fontSize: 10, outline: "none" }} />
            <span style={{ ...mono, fontSize: 9, color: "#334" }}>&#x2192;</span>
            <input value={endVal} onChange={(e) => setEndVal(e.target.value)}
              style={{ ...mono, width: 110, padding: "2px 6px", borderRadius: 4, border: "1px solid #0ea5e9", background: "#060e14", color: "#38bdf8", fontSize: 10, outline: "none" }} />
            <button onClick={saveTime} style={{ padding: "2px 8px", borderRadius: 4, border: "none", background: "#0d3a28", color: "#4ade80", fontSize: 10, fontWeight: 700, cursor: "pointer" }}>&#x2713;</button>
            <button onClick={() => setEditTime(false)} style={{ padding: "2px 6px", borderRadius: 4, border: "none", background: "transparent", color: "#f87171", fontSize: 10, cursor: "pointer" }}>&#x2715;</button>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: 4, flex: 1 }}>
            <span style={{ ...mono, fontSize: 9, color: "#3a4a6a", cursor: "pointer", padding: "2px 5px", borderRadius: 3, transition: "all .15s" }}
              onClick={() => { setStartVal(cue.start); setEndVal(cue.end); setEditTime(true); }}
              title="클릭하여 타이밍 편집"
              onMouseEnter={(e) => { e.currentTarget.style.background = "#0a1830"; e.currentTarget.style.color = "#38bdf8"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#3a4a6a"; }}>
              {cue.start}
            </span>
            <span style={{ ...mono, fontSize: 8, color: "#223" }}>&#x2192;</span>
            <span style={{ ...mono, fontSize: 9, color: "#3a4a6a", cursor: "pointer", padding: "2px 5px", borderRadius: 3, transition: "all .15s" }}
              onClick={() => { setStartVal(cue.start); setEndVal(cue.end); setEditTime(true); }}
              title="클릭하여 타이밍 편집"
              onMouseEnter={(e) => { e.currentTarget.style.background = "#0a1830"; e.currentTarget.style.color = "#38bdf8"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#3a4a6a"; }}>
              {cue.end}
            </span>
            <button onClick={() => shift(-0.5)} title="-0.5초"
              style={{ marginLeft: 2, width: 18, height: 18, borderRadius: 3, border: "none", background: "#12121e", color: "#555", fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, flexShrink: 0, transition: "all .1s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#1a2a3a"; e.currentTarget.style.color = "#38bdf8"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "#12121e"; e.currentTarget.style.color = "#555"; }}>&#x2039;</button>
            <button onClick={() => shift(0.5)} title="+0.5초"
              style={{ width: 18, height: 18, borderRadius: 3, border: "none", background: "#12121e", color: "#555", fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1, flexShrink: 0, transition: "all .1s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#1a2a3a"; e.currentTarget.style.color = "#38bdf8"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "#12121e"; e.currentTarget.style.color = "#555"; }}>&#x203A;</button>
          </div>
        )}

        <button onClick={onDelete} title="삭제"
          style={{ width: 18, height: 18, borderRadius: 3, border: "none", background: "transparent", color: "#333", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .1s" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#1f0808"; e.currentTarget.style.color = "#f87171"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#333"; }}>
          <Ico d={I.trash} size={11} color="currentColor" />
        </button>
      </div>

      {editText ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
          <textarea autoFocus value={textVal} onChange={(e) => setTextVal(e.target.value)} rows={2}
            onKeyDown={(e) => { if (e.key === "Escape") { setTextVal(cue.text); setEditText(false); } if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) saveText(); }}
            style={{ width: "100%", padding: "6px 8px", borderRadius: 6, border: "1px solid #0ea5e9", background: "#060e14", color: "#ccd", fontSize: 13, outline: "none", resize: "vertical", lineHeight: 1.6, fontFamily: "inherit" }} />
          <div style={{ display: "flex", gap: 5 }}>
            <button onClick={saveText} style={{ flex: 1, padding: "4px", borderRadius: 5, border: "none", background: "#0d3a28", color: "#4ade80", fontWeight: 700, fontSize: 11, cursor: "pointer" }}>저장</button>
            <button onClick={() => setEditText(false)} style={{ flex: 1, padding: "4px", borderRadius: 5, border: "none", background: "#1f0808", color: "#f87171", fontWeight: 600, fontSize: 11, cursor: "pointer" }}>취소</button>
          </div>
          <div style={{ fontSize: 9, color: "#334" }}>Ctrl+Enter 저장 / Esc 취소</div>
        </div>
      ) : (
        <div onClick={() => { setTextVal(cue.text); setEditText(true); }} title="클릭하여 자막 편집"
          style={{ fontSize: 13, color: "#ccd", lineHeight: 1.7, fontWeight: 400, wordBreak: "keep-all", cursor: "text", borderRadius: 5, padding: "4px 5px", margin: "-4px -5px", transition: "background .13s", minHeight: 28 }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#0d0d28")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
          {cue.text || <span style={{ color: "#333", fontStyle: "italic" }}>빈 자막</span>}
        </div>
      )}
    </div>
  );
};

export default SRTCueCard;
