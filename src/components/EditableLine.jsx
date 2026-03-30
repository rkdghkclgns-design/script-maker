import { useState } from 'react';

const EditableLine = ({ value, onChange, fontSize = 13, color = "#ccc", placeholder = "" }) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);

  if (editing) {
    return (
      <input
        autoFocus
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") { onChange(val); setEditing(false); }
          if (e.key === "Escape") { setVal(value); setEditing(false); }
        }}
        onBlur={() => { onChange(val); setEditing(false); }}
        style={{
          padding: "2px 8px", borderRadius: 5, border: "1px solid #6366f1",
          background: "#0a0a14", color: "#d4d4e8", fontSize, outline: "none",
          fontFamily: "inherit", width: "auto", minWidth: 60,
        }}
      />
    );
  }

  return (
    <span
      onClick={() => { setVal(value); setEditing(true); }}
      title="클릭하여 편집"
      style={{
        cursor: "text", color, fontSize, borderRadius: 4, padding: "2px 5px",
        margin: "-2px -5px", transition: "background .15s", display: "inline-block",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "#1a1a28")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      {value || <span style={{ color: "#444", fontStyle: "italic" }}>{placeholder}</span>}
    </span>
  );
};

export default EditableLine;
