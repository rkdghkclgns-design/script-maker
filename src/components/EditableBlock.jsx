import { useState } from 'react';

const EditableBlock = ({ value, onChange, fontSize = 12, color = "#888", placeholder = "" }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);

  if (editing) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <textarea
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          rows={3}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setVal(value); setEditing(false); }
          }}
          style={{
            width: "100%", padding: "8px 10px", borderRadius: 7,
            border: "1px solid #6366f1", background: "#0a0a14", color: "#d4d4e8",
            fontSize, outline: "none", resize: "vertical", lineHeight: 1.7,
            fontFamily: "inherit",
          }}
        />
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onClick={() => { onChange(val); setEditing(false); }}
            style={{
              flex: 1, padding: "5px", borderRadius: 6, border: "none",
              background: "#1e3a2e", color: "#4ade80", fontWeight: 700,
              fontSize: 11, cursor: "pointer",
            }}
          >
            저장
          </button>
          <button
            onClick={() => { setVal(value); setEditing(false); }}
            style={{
              flex: 1, padding: "5px", borderRadius: 6, border: "none",
              background: "#2a1a1a", color: "#f87171", fontWeight: 600,
              fontSize: 11, cursor: "pointer",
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
        cursor: "text", borderRadius: 6, padding: "4px 6px",
        margin: "-4px -6px", transition: "background .15s",
        minHeight: 24, color, fontSize, lineHeight: 1.8,
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#141420")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {value || (
        <span style={{ color: "#333", fontStyle: "italic" }}>
          {placeholder || "클릭하여 입력..."}
        </span>
      )}
    </div>
  );
};

export default EditableBlock;
