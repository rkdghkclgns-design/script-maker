import { useState } from 'react';
import { Ico, I } from './Icons.jsx';
import { fmtDur, renderCues } from '../utils/helpers.jsx';

const PreviewModal = ({ scripts, onClose }) => {
  const [unitIdx, setUnitIdx] = useState(0);
  const sc = scripts[unitIdx];

  if (!sc) return null;

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,.96)", zIndex: 1000,
      display: "flex", flexDirection: "column", animation: "fadeUp .2s ease",
    }}>
      <div style={{
        padding: "14px 28px", borderBottom: "1px solid #1a1a28",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "#0d0d1a", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)", borderRadius: 8,
            padding: "6px 8px", display: "flex",
          }}>
            <Ico d={I.eye} size={15} color="white" />
          </div>
          <span style={{ fontWeight: 700, fontSize: 14, color: "#e8e8f0" }}>스크립트 프리뷰</span>
          {scripts.length > 1 && (
            <div style={{ display: "flex", gap: 3, marginLeft: 8 }}>
              {scripts.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setUnitIdx(i)}
                  style={{
                    padding: "3px 11px", borderRadius: 5, border: "none",
                    background: unitIdx === i ? "#6366f1" : "#1a1a28",
                    color: unitIdx === i ? "white" : "#888",
                    fontWeight: 600, fontSize: 11, cursor: "pointer",
                  }}
                >
                  단원 {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            background: "#1a1a28", border: "1px solid #2a2a3a", borderRadius: 7,
            padding: "6px 12px", cursor: "pointer", color: "#888",
            display: "flex", alignItems: "center", gap: 5, fontSize: 12,
            fontWeight: 600, transition: "all .15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#f87171"; e.currentTarget.style.color = "#f87171"; }}
          onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#888"; }}
        >
          <Ico d={I.close} size={13} color="currentColor" /> 닫기
        </button>
      </div>

      <div style={{ padding: "18px 40px 10px", background: "#08080e", flexShrink: 0 }}>
        <div style={{
          fontFamily: "'DM Mono',monospace", fontSize: 10, color: "#6366f1",
          letterSpacing: "0.1em", marginBottom: 3,
        }}>
          UNIT {unitIdx + 1}
        </div>
        <h2 style={{ fontSize: 22, fontWeight: 900, color: "#e8e8f0" }}>{sc.data.title}</h2>
        <div style={{
          fontSize: 11, color: "#555", marginTop: 5, display: "flex",
          alignItems: "center", gap: 12,
        }}>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <Ico d={I.clock} size={11} color="#6366f1" /> {fmtDur(sc.data.estimated_duration_seconds)}
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <Ico d={I.play} size={10} color="#6366f1" fill="#6366f1" /> {sc.data.scenes?.length}개 장면
          </span>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "8px 40px 40px", background: "#08080e" }}>
        {sc.data.scenes?.map((scene, si) => (
          <div key={si} style={{
            marginBottom: 36, borderLeft: "2px solid #1e1e30",
            paddingLeft: 24, position: "relative",
          }}>
            <div style={{
              position: "absolute", left: -5, top: 2, width: 8, height: 8,
              borderRadius: "50%", background: "#6366f1",
            }} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <span style={{
                fontFamily: "'DM Mono',monospace", fontSize: 10, color: "#6366f1",
                letterSpacing: "0.12em", fontWeight: 700,
              }}>
                SCENE {String(scene.scene_number).padStart(2, "0")}
              </span>
              <span style={{
                fontSize: 10, color: "#555", background: "#12121e",
                padding: "2px 8px", borderRadius: 4,
              }}>
                {scene.speaker}
              </span>
              <span style={{ flex: 1, height: 1, background: "#1a1a28" }} />
            </div>
            <div style={{
              background: "#0d0d1a", border: "1px solid #1a1a28", borderRadius: 7,
              padding: "9px 12px", marginBottom: 12, fontSize: 11, color: "#666", lineHeight: 1.7,
            }}>
              <span style={{
                fontSize: 9, color: "#3a3a5a", fontWeight: 700,
                letterSpacing: "0.08em", marginRight: 7,
              }}>
                &#x25B6; 연출
              </span>
              {scene.visual_direction}
            </div>
            <div style={{
              fontSize: 22, color: "#e8e8f0", lineHeight: 2.5,
              fontWeight: 400, letterSpacing: "0.01em",
            }}>
              {renderCues(scene.script)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PreviewModal;
