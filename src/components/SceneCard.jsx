import React from 'react';
import { Ico, I } from './Icons.jsx';
import EditableLine from './EditableLine.jsx';
import EditableBlock from './EditableBlock.jsx';
import ScriptField from './ScriptField.jsx';

const SceneCard = ({ scene, sceneIdx, unitIdx, onUpdate, onDelete, onMoveUp, onMoveDown, isFirst, isLast, total }) => {
  const upd = (f, v) => onUpdate(unitIdx, sceneIdx, f, v);

  return (
    <div
      style={{
        borderRadius: 14, overflow: "hidden", border: "1px solid #1e1e2e",
        background: "#0d0d1a", transition: "border .2s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#2a2a3e")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#1e1e2e")}
    >
      <div style={{
        padding: "9px 16px", background: "#121220",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
          <span style={{
            fontFamily: "'DM Mono',monospace", fontSize: 10, color: "#6366f1",
            fontWeight: 700, letterSpacing: "0.1em", flexShrink: 0,
          }}>
            SCENE {String(scene.scene_number).padStart(2, "0")}
          </span>
          <div style={{ height: 12, width: 1, background: "#2a2a3a" }} />
          <EditableLine value={scene.speaker} onChange={(v) => upd("speaker", v)} fontSize={11} color="#999" placeholder="화자" />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 2, flexShrink: 0 }}>
          <button
            disabled={isFirst}
            onClick={() => onMoveUp(unitIdx, sceneIdx)}
            title="위로"
            style={{
              width: 26, height: 26, border: "none", background: "transparent",
              color: isFirst ? "#2a2a3a" : "#555", cursor: isFirst ? "default" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              borderRadius: 5, transition: "all .15s",
            }}
            onMouseEnter={(e) => { if (!isFirst) { e.currentTarget.style.background = "#1a1a28"; e.currentTarget.style.color = "#a5b4fc"; } }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = isFirst ? "#2a2a3a" : "#555"; }}
          >
            <Ico d={I.up} size={13} color="currentColor" />
          </button>
          <button
            disabled={isLast}
            onClick={() => onMoveDown(unitIdx, sceneIdx)}
            title="아래로"
            style={{
              width: 26, height: 26, border: "none", background: "transparent",
              color: isLast ? "#2a2a3a" : "#555", cursor: isLast ? "default" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              borderRadius: 5, transition: "all .15s",
            }}
            onMouseEnter={(e) => { if (!isLast) { e.currentTarget.style.background = "#1a1a28"; e.currentTarget.style.color = "#a5b4fc"; } }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = isLast ? "#2a2a3a" : "#555"; }}
          >
            <Ico d={I.down} size={13} color="currentColor" />
          </button>
          {total > 1 && (
            <button
              onClick={() => onDelete(unitIdx, sceneIdx)}
              title="삭제"
              style={{
                width: 26, height: 26, border: "none", background: "transparent",
                color: "#444", cursor: "pointer", display: "flex", alignItems: "center",
                justifyContent: "center", borderRadius: 5, transition: "all .15s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#1f0d0d"; e.currentTarget.style.color = "#f87171"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#444"; }}
            >
              <Ico d={I.trash} size={13} color="currentColor" />
            </button>
          )}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr" }}>
        <div style={{ padding: "16px 16px", borderRight: "1px solid #1a1a28" }}>
          <div style={{
            fontSize: 9, color: "#444", fontWeight: 700, letterSpacing: "0.1em",
            textTransform: "uppercase", marginBottom: 7, display: "flex", alignItems: "center", gap: 5,
          }}>
            <Ico d={I.play} size={9} color="#444" /> 화면 연출
          </div>
          <EditableBlock value={scene.visual_direction} onChange={(v) => upd("visual_direction", v)} placeholder="화면 연출 입력..." />
        </div>
        <div style={{ padding: "16px 18px" }}>
          <div style={{
            fontSize: 9, color: "#444", fontWeight: 700, letterSpacing: "0.1em",
            textTransform: "uppercase", marginBottom: 7, display: "flex", alignItems: "center", gap: 5,
          }}>
            <Ico d={I.type} size={9} color="#444" /> 대본
          </div>
          <ScriptField value={scene.script} onChange={(v) => upd("script", v)} />
        </div>
      </div>
    </div>
  );
};

export default SceneCard;
