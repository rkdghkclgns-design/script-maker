import { useState } from 'react';
import { Ico, I } from './Icons.jsx';
import { buildSRT, parseSRT, cuesToSRT, srtTimeToSec, toSrtTime } from '../utils/srt.js';
import { fmtDur, downloadFile } from '../utils/helpers.jsx';
import SRTCueCard from './SRTCueCard.jsx';

const SRTModal = ({ scripts, uploadedSRT, onClose }) => {
  const [tab, setTab] = useState(uploadedSRT ? "upload" : "export");
  const baseSRTStr = buildSRT(scripts);
  const [editCues, setEditCues] = useState(() => parseSRT(baseSRTStr));
  const [uploadCues, setUploadCues] = useState(() => uploadedSRT ? parseSRT(uploadedSRT) : []);
  const [dirty, setDirty] = useState(false);

  const cues = tab === "upload" ? uploadCues : editCues;
  const setCues = tab === "upload" ? setUploadCues : setEditCues;

  const updateCue = (i, updated) => {
    setCues((prev) => prev.map((c, j) => (j === i ? updated : c)));
    setDirty(true);
  };
  const deleteCue = (i) => {
    setCues((prev) => prev.filter((_, j) => j !== i).map((c, j) => ({ ...c, num: String(j + 1) })));
    setDirty(true);
  };
  const resetCues = () => { setEditCues(parseSRT(baseSRTStr)); setDirty(false); };

  const exportStr = cuesToSRT(cues);

  const handleDownloadSRT = () => {
    downloadFile(exportStr, "스크립트_자막.srt", "text/plain");
  };

  const [globalShift, setGlobalShift] = useState("");
  const applyGlobalShift = () => {
    const delta = parseFloat(globalShift);
    if (isNaN(delta)) return;
    setCues((prev) =>
      prev.map((c) => {
        let s = srtTimeToSec(c.start) + delta;
        let e = srtTimeToSec(c.end) + delta;
        if (s < 0) { e -= s; s = 0; }
        return { ...c, start: toSrtTime(s), end: toSrtTime(e) };
      })
    );
    setGlobalShift(""); setDirty(true);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,.97)", zIndex: 1100,
      display: "flex", flexDirection: "column", animation: "fadeUp .2s ease",
    }}>
      {/* Header */}
      <div style={{
        padding: "11px 20px", borderBottom: "1px solid #1a1a28",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#080812", flexShrink: 0, gap: 12,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            background: "linear-gradient(135deg,#0ea5e9,#6366f1)", borderRadius: 7,
            padding: "5px 6px", display: "flex",
          }}>
            <Ico d={I.srt} size={14} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 13, color: "#e8e8f0" }}>SRT 자막 편집기</span>
          <div style={{
            display: "flex", gap: 2, marginLeft: 6, background: "#12121e",
            borderRadius: 6, padding: 2, border: "1px solid #1e1e2e",
          }}>
            <button onClick={() => setTab("export")}
              style={{
                padding: "3px 11px", borderRadius: 4, border: "none",
                background: tab === "export" ? "linear-gradient(135deg,#0ea5e9,#6366f1)" : "transparent",
                color: tab === "export" ? "white" : "#666", fontSize: 11,
                fontWeight: 600, cursor: "pointer", transition: "all .15s",
              }}>
              생성된 SRT {dirty && tab === "export" && <span style={{ fontSize: 8, marginLeft: 3, color: "#fbbf24" }}>&#x25CF;</span>}
            </button>
            {uploadedSRT && (
              <button onClick={() => setTab("upload")}
                style={{
                  padding: "3px 11px", borderRadius: 4, border: "none",
                  background: tab === "upload" ? "linear-gradient(135deg,#0ea5e9,#6366f1)" : "transparent",
                  color: tab === "upload" ? "white" : "#666", fontSize: 11,
                  fontWeight: 600, cursor: "pointer", transition: "all .15s",
                }}>
                업로드된 SRT
              </button>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 4, background: "#0d0d1a",
            border: "1px solid #1e1e2e", borderRadius: 6, padding: "3px 8px",
          }}>
            <Ico d={I.clock} size={11} color="#555" />
            <span style={{ fontSize: 10, color: "#555", whiteSpace: "nowrap" }}>전체 이동</span>
            <input value={globalShift} onChange={(e) => setGlobalShift(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") applyGlobalShift(); }}
              placeholder="&#xB1;초"
              style={{
                width: 48, padding: "2px 5px", borderRadius: 4, border: "1px solid #2a2a3a",
                background: "#06060e", color: "#ccc", fontSize: 11, outline: "none",
                fontFamily: "'DM Mono',monospace", textAlign: "center",
              }} />
            <button onClick={applyGlobalShift}
              style={{
                padding: "2px 7px", borderRadius: 4, border: "none",
                background: "#1a2a4e", color: "#a5b4fc", fontSize: 10,
                fontWeight: 700, cursor: "pointer",
              }}>
              적용
            </button>
          </div>

          {dirty && tab === "export" && (
            <button onClick={resetCues}
              style={{
                padding: "5px 10px", borderRadius: 6, border: "1px solid #2a2a10",
                background: "#1a1a08", color: "#fbbf24", fontWeight: 600,
                fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center",
                gap: 4, transition: "all .15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#252510")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#1a1a08")}>
              <Ico d={I.alert} size={11} color="#fbbf24" /> 초기화
            </button>
          )}

          <button onClick={handleDownloadSRT}
            style={{
              padding: "5px 12px", borderRadius: 6, border: "1px solid #1e3a2e",
              background: "#0d1f18", color: "#4ade80", fontWeight: 600,
              fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center",
              gap: 4, transition: "all .15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "#122b1f")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "#0d1f18")}>
            <Ico d={I.download} size={12} color="#4ade80" /> SRT 다운로드
          </button>

          <button onClick={onClose}
            style={{
              background: "#1a1a28", border: "1px solid #2a2a3a", borderRadius: 6,
              padding: "5px 11px", cursor: "pointer", color: "#888",
              display: "flex", alignItems: "center", gap: 4, fontSize: 11,
              fontWeight: 600, transition: "all .15s",
            }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#f87171"; e.currentTarget.style.color = "#f87171"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#888"; }}>
            <Ico d={I.close} size={12} color="currentColor" /> 닫기
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{
        padding: "5px 20px", background: "#06060e", borderBottom: "1px solid #1a1a28",
        display: "flex", alignItems: "center", gap: 14, flexShrink: 0,
      }}>
        <span style={{ fontSize: 10, color: "#446", display: "flex", alignItems: "center", gap: 4 }}>
          <Ico d={I.type} size={10} color="#0ea5e9" />
          <span style={{ color: "#38bdf8", fontWeight: 600 }}>{cues.length}</span>개 자막
        </span>
        <span style={{ fontSize: 10, color: "#446", display: "flex", alignItems: "center", gap: 4 }}>
          <Ico d={I.clock} size={10} color="#0ea5e9" />
          <span style={{ color: "#38bdf8", fontWeight: 600 }}>
            {fmtDur(scripts.reduce((a, s) => a + (s.data.estimated_duration_seconds || 0), 0))}
          </span>
        </span>
        <span style={{ marginLeft: "auto", fontSize: 9, color: "#2a2a3a", fontFamily: "'DM Mono',monospace" }}>
          클릭하여 자막/타이밍 편집
        </span>
      </div>

      {/* Cue grid */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px", background: "#060610" }}>
        {cues.length === 0 ? (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: "#333" }}>
            <Ico d={I.srt} size={48} color="#1a1a28" />
            <p style={{ fontSize: 13 }}>자막 데이터가 없습니다</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))", gap: 7, alignContent: "start" }}>
            {cues.map((cue, i) => (
              <SRTCueCard key={cue.num + "-" + cue.start} cue={cue} idx={i}
                onChange={(updated) => updateCue(i, updated)}
                onDelete={() => deleteCue(i)} />
            ))}
          </div>
        )}
      </div>

      {/* Raw SRT accordion */}
      <div style={{ flexShrink: 0, borderTop: "1px solid #1a1a28", background: "#040408" }}>
        <details>
          <summary style={{
            padding: "7px 20px", fontSize: 10, color: "#3a3a5a", cursor: "pointer",
            userSelect: "none", display: "flex", alignItems: "center", gap: 5,
          }}>
            <Ico d={I.file} size={10} color="#3a3a5a" /> 원본 SRT 텍스트
            {dirty && <span style={{ color: "#fbbf24", fontSize: 9 }}>(수정됨)</span>}
          </summary>
          <pre style={{
            padding: "10px 20px 14px", fontSize: 9, color: "#444",
            fontFamily: "'DM Mono',monospace", maxHeight: 150, overflowY: "auto",
            lineHeight: 1.8, whiteSpace: "pre-wrap", wordBreak: "break-all",
            background: "#040408",
          }}>
            {exportStr.slice(0, 4000)}{exportStr.length > 4000 ? "...(생략)" : ""}
          </pre>
        </details>
      </div>
    </div>
  );
};

export default SRTModal;
