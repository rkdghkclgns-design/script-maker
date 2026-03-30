import { useState } from 'react';
import { renderCues } from '../utils/helpers.jsx';

const ScriptField = ({ value, onChange }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);

  if (editing) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <textarea
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          rows={7}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setVal(value); setEditing(false); }
          }}
          style={{
            width: "100%", padding: "12px 14px", borderRadius: 9,
            border: "1px solid #6366f1", background: "#0a0a14", color: "#d4d4e8",
            fontSize: 15, outline: "none", resize: "vertical", lineHeight: 1.9,
            fontFamily: "inherit",
          }}
        />
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 10, color: "#444", flex: 1 }}>
            <code style={{ background: "#1a1a28", padding: "1px 5px", borderRadius: 3, color: "#a5b4fc", fontSize: 9 }}>
              &lt;accent&gt;강조&lt;/accent&gt;
            </code>{" "}
            <code style={{ background: "#1a1a28", padding: "1px 5px", borderRadius: 3, color: "#60a5fa", fontSize: 9 }}>
              &lt;pause&gt;
            </code>
          </span>
          <button
            onClick={() => { onChange(val); setEditing(false); }}
            style={{
              padding: "7px 16px", borderRadius: 7, border: "none",
              background: "#1e3a2e", color: "#4ade80", fontWeight: 700,
              fontSize: 12, cursor: "pointer",
            }}
          >
            &#x2713; 저장
          </button>
          <button
            onClick={() => { setVal(value); setEditing(false); }}
            style={{
              padding: "7px 12px", borderRadius: 7, border: "1px solid #2a1a1a",
              background: "transparent", color: "#f87171", fontWeight: 600,
              fontSize: 12, cursor: "pointer",
            }}
          >
            취소
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => { setVal(value); setEditing(true); }}
      title="클릭하여 편집"
      style={{
        cursor: "text", borderRadius: 8, padding: "8px 10px",
        margin: "-8px -10px", transition: "background .15s",
        minHeight: 52, position: "relative",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "#0d0d18";
        const h = e.currentTarget.querySelector(".edit-hint");
        if (h) h.style.opacity = "1";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
        const h = e.currentTarget.querySelector(".edit-hint");
        if (h) h.style.opacity = "0";
      }}
    >
      {value ? (
        <div style={{ fontSize: 16, color: "#d4d4e8", lineHeight: 2.2, fontWeight: 400 }}>
          {renderCues(value)}
        </div>
      ) : (
        <span style={{ fontSize: 14, color: "#333", fontStyle: "italic" }}>
          클릭하여 대본 입력...
        </span>
      )}
      <span
        className="edit-hint"
        style={{
          position: "absolute", top: 8, right: 8, fontSize: 10, color: "#555",
          background: "#1a1a28", padding: "2px 7px", borderRadius: 4,
          opacity: 0, transition: "opacity .15s", pointerEvents: "none",
        }}
      >
        &#x270F;&#xFE0F; 편집
      </span>
    </div>
  );
};

export default ScriptField;
