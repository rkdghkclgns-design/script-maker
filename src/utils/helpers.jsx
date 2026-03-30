import React from 'react';

export const fmtDur = (s) => {
  if (!s) return "-";
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  if (m > 0 && sec > 0) return `${m}분 ${sec}초`;
  if (m > 0) return `${m}분`;
  return `${sec}초`;
};

export const renderCues = (text) => {
  if (!text) return null;
  return text.split(/(<accent>.*?<\/accent>|<pause>)/g).map((p, i) => {
    if (p === "<pause>")
      return (
        <span
          key={i}
          style={{
            display: "inline-flex",
            alignItems: "center",
            background: "#1e2a3a",
            color: "#60a5fa",
            padding: "2px 10px",
            borderRadius: "999px",
            fontSize: 11,
            margin: "0 4px",
            fontWeight: 600,
            border: "1px solid #2a3a4a",
            verticalAlign: "middle",
          }}
        >
          &#x23F8; 쉬기
        </span>
      );
    if (p.startsWith("<accent>") && p.endsWith("</accent>"))
      return (
        <span
          key={i}
          style={{
            color: "#f87171",
            fontWeight: 700,
            background: "#1f0a0a",
            padding: "1px 5px",
            borderRadius: 4,
            borderBottom: "2px solid #dc2626",
          }}
        >
          {p.slice(8, -9)}
        </span>
      );
    return (
      <span key={i} style={{ lineHeight: 2 }}>
        {p}
      </span>
    );
  });
};

export const newScene = (n) => ({
  scene_number: n,
  visual_direction: "",
  speaker: "강사",
  script: "",
});

export const downloadFile = (content, filename, mimeType = "text/plain") => {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};
