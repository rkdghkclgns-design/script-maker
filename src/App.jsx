import { useState, useRef, useCallback } from 'react';
import { Ico, I, Spin } from './components/Icons.jsx';
import EditableLine from './components/EditableLine.jsx';
import SceneCard from './components/SceneCard.jsx';
import InsertBar from './components/InsertBar.jsx';
import PreviewModal from './components/PreviewModal.jsx';
import SRTModal from './components/SRTModal.jsx';
import { parseCSV, parseScriptCSV, buildCSV } from './utils/csv.js';
import { fmtDur, newScene, downloadFile } from './utils/helpers.jsx';
import { generateScriptAPI, fetchReferenceContent } from './api/supabase.js';

export default function App() {
  const [topic, setTopic] = useState("");
  const [content, setContent] = useState("");
  const [tone, setTone] = useState("친절하고 쉽게 (초보자용)");
  const [curriculum, setCurriculum] = useState(null);
  const [expandedUnits, setExpanded] = useState([0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingUnitIdx, setGenIdx] = useState(null);
  const [researchStatus, setResearchStatus] = useState("");
  const [scripts, setScripts] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [error, setError] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showSRT, setShowSRT] = useState(false);
  const [uploadedSRT, setUploadedSRT] = useState(null);

  const fileInputRef = useRef(null);
  const csvUploadRef = useRef(null);
  const srtUploadRef = useRef(null);
  const outputRef = useRef(null);

  const tones = [
    "친절하고 쉽게 (초보자용)", "전문적이고 신뢰감 있게",
    "열정적이고 에너지 넘치게", "차분하고 감성적으로", "유머러스하고 재치 있게",
  ];

  // ── Curriculum CSV ──
  const handleCurriculumUpload = useCallback((e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const buf = evt.target.result;
      const u8 = new Uint8Array(buf);
      let text = "";
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(u8); }
      catch { text = new TextDecoder("euc-kr").decode(u8); }
      const rows = parseCSV(text);
      let ui = 0, ti = 2, di = 4, ri = -1;
      const hdr = rows[0];
      if (hdr) {
        const a = hdr.findIndex((h) => h.includes("단원"));
        const b = hdr.findIndex((h) => h.includes("세부"));
        const c = hdr.findIndex((h) => h.includes("상세") || h.includes("설명"));
        const r = hdr.findIndex((h) => h.includes("참고") || h.includes("링크") || h.toLowerCase().includes("url") || h.toLowerCase().includes("reference"));
        if (a !== -1) ui = a; if (b !== -1) ti = b; if (c !== -1) di = c; if (r !== -1) ri = r;
      }
      const parsed = [];
      let cur = { unit: "기본 단원", items: [], refs: [] };
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i]; if (r.length === 1 && !r[0]) continue;
        const u = r[ui]?.trim(), t = r[ti]?.trim(), d = r[di]?.trim();
        const ref = ri >= 0 ? r[ri]?.trim() || "" : "";
        if (u) { cur = { unit: u, items: [], refs: [] }; parsed.push(cur); }
        if (t || d) cur.items.push({ title: t, desc: d, ref });
        if (ref && ref.match(/https?:\/\//)) {
          const urls = ref.match(/https?:\/\/[^\s,，"]+/g) || [];
          urls.forEach((url) => { if (!cur.refs.includes(url)) cur.refs.push(url); });
        }
      }
      if (parsed.length === 0 && cur.items.length > 0) parsed.push(cur);
      setCurriculum(parsed); setScripts([]); setGenIdx(null); setError(""); setResearchStatus(""); setExpanded([0]);
    };
    reader.readAsArrayBuffer(file); e.target.value = null;
  }, []);

  // ── Script CSV upload ──
  const handleScriptUpload = useCallback((e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const buf = evt.target.result;
      const u8 = new Uint8Array(buf);
      let text = "";
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(u8); }
      catch { text = new TextDecoder("euc-kr").decode(u8); }
      const parsed = parseScriptCSV(text);
      if (!parsed || parsed.length === 0) { setError("유효한 스크립트 CSV가 아닙니다."); return; }
      setScripts(parsed); setActiveIdx(0); setCurriculum([]); setError("");
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    };
    reader.readAsArrayBuffer(file); e.target.value = null;
  }, []);

  // ── SRT file upload ──
  const handleSRTUpload = useCallback((e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const buf = evt.target.result;
      const u8 = new Uint8Array(buf);
      let text = "";
      try { text = new TextDecoder("utf-8", { fatal: true }).decode(u8); }
      catch { text = new TextDecoder("euc-kr").decode(u8); }
      setUploadedSRT(text);
      setShowSRT(true);
    };
    reader.readAsArrayBuffer(file); e.target.value = null;
  }, []);

  // ── Scene mutations ──
  const updateScene = (ui, si, f, v) =>
    setScripts((prev) => prev.map((s, i) => i !== ui ? s : {
      ...s, data: { ...s.data, scenes: s.data.scenes.map((sc, j) => j !== si ? sc : { ...sc, [f]: v }) },
    }));

  const deleteScene = (ui, si) =>
    setScripts((prev) => prev.map((s, i) => i !== ui ? s : {
      ...s, data: { ...s.data, scenes: s.data.scenes.filter((_, j) => j !== si).map((sc, j) => ({ ...sc, scene_number: j + 1 })) },
    }));

  const moveScene = (ui, si, dir) =>
    setScripts((prev) => prev.map((s, i) => {
      if (i !== ui) return s;
      const arr = [...s.data.scenes];
      const to = si + dir;
      if (to < 0 || to >= arr.length) return s;
      [arr[si], arr[to]] = [arr[to], arr[si]];
      return { ...s, data: { ...s.data, scenes: arr.map((sc, j) => ({ ...sc, scene_number: j + 1 })) } };
    }));

  const insertScene = (ui, afterIdx) =>
    setScripts((prev) => prev.map((s, i) => {
      if (i !== ui) return s;
      const arr = [...s.data.scenes];
      arr.splice(afterIdx + 1, 0, newScene(0));
      return { ...s, data: { ...s.data, scenes: arr.map((sc, j) => ({ ...sc, scene_number: j + 1 })) } };
    }));

  const insertAIScene = (ui, afterIdx, sceneData) =>
    setScripts((prev) => prev.map((s, i) => {
      if (i !== ui) return s;
      const arr = [...s.data.scenes];
      arr.splice(afterIdx + 1, 0, { ...sceneData, scene_number: 0 });
      return { ...s, data: { ...s.data, scenes: arr.map((sc, j) => ({ ...sc, scene_number: j + 1 })) } };
    }));

  // ── Generation ──
  const handleManualGenerate = async () => {
    if (!topic.trim() || !content.trim()) { setError("주제와 내용을 모두 입력해주세요."); return; }
    setError(""); setIsGenerating(true); setScripts([]); setResearchStatus("");
    const onWait = (s) => setResearchStatus(s > 0 ? `API 한도 대기 중... ${s}초` : "");
    try {
      const result = await generateScriptAPI(topic, content, tone, "", onWait);
      setScripts([{ unitTitle: topic, data: result, refs: [] }]); setActiveIdx(0);
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (err) {
      setError(`생성 실패: ${err.message}`);
    } finally {
      setIsGenerating(false); setResearchStatus("");
    }
  };

  const handleAutoGenerate = async () => {
    setError(""); setIsGenerating(true); setScripts([]); setResearchStatus("");
    const onWait = (s) => setResearchStatus(s > 0 ? `API 한도 대기 중... ${s}초` : "");
    const acc = [];
    for (let i = 0; i < curriculum.length; i++) {
      setGenIdx(i);
      if (!expandedUnits.includes(i)) setExpanded((p) => [...p, i]);
      const u = curriculum[i];
      const title = u.unit.split("\n")[0];
      const cnt = u.items.map((it) => `[세부: ${it.title}]\n${it.desc}`).join("\n\n");

      let refContent = "";
      if (u.refs && u.refs.length > 0) {
        setResearchStatus(`'${title}' 참고자료 분석 중... (${u.refs.length}개 URL)`);
        const refResult = await fetchReferenceContent(u.refs, onWait);
        refContent = refResult.content;
        if (refResult.warning) {
          setError(refResult.warning);
        }
        setResearchStatus("");
      }

      try {
        const result = await generateScriptAPI(title, cnt, tone, refContent, onWait);
        acc.push({ unitTitle: title, data: result, refs: u.refs || [] });
        setScripts([...acc]); setActiveIdx(acc.length - 1);
        if (i < curriculum.length - 1) {
          const gap = 4000;
          setResearchStatus(`다음 단원 준비 중... (${gap / 1000}초)`);
          await new Promise((r) => setTimeout(r, gap));
          setResearchStatus("");
        }
      } catch (err) {
        const msg = err.message.includes("한도 초과") || err.message.includes("429")
          ? `'${title}': API 요청 한도 초과 - 잠시 후 다시 시도해주세요.`
          : `'${title}' 오류: ${err.message}`;
        setError(msg);
        break;
      }
    }
    setGenIdx(null); setIsGenerating(false); setResearchStatus("");
  };

  // ── Export CSV (direct download) ──
  const exportCSV = () => {
    if (!scripts.length) return;
    const csv = buildCSV(scripts);
    downloadFile(csv, "교육영상_대본.csv", "text/csv");
  };

  // ── Derived ──
  const isManualMode = curriculum !== null && curriculum.length === 0;
  const isCSVMode = curriculum !== null && curriculum.length > 0;
  const totalSecs = scripts.reduce((a, s) => a + (s.data.estimated_duration_seconds || 0), 0);
  const activeScript = scripts[activeIdx];
  const activeRefs = activeScript?.refs || [];

  return (
    <>
      <div style={{ display: "flex", height: "100vh", background: "#080810", position: "relative" }}>
        {showPreview && scripts.length > 0 && <PreviewModal scripts={scripts} onClose={() => setShowPreview(false)} />}
        {showSRT && <SRTModal scripts={scripts} uploadedSRT={uploadedSRT} onClose={() => setShowSRT(false)} />}

        {/* ── LEFT PANEL ── */}
        <div style={{
          width: 310, minWidth: 290, display: "flex", flexDirection: "column",
          height: "100vh", background: "#0d0d1a", borderRight: "1px solid #1e1e30", flexShrink: 0,
        }}>
          <div style={{ padding: "16px 20px 12px", borderBottom: "1px solid #1a1a28" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 2 }}>
              <div style={{
                width: 28, height: 28, borderRadius: 8,
                background: "linear-gradient(135deg,#6366f1,#a855f7)",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                <Ico d={I.film} size={14} color="white" sw={2} />
              </div>
              <span style={{ fontFamily: "'Bebas Neue',sans-serif", fontSize: 19, letterSpacing: 2, color: "#e8e8f0" }}>
                SCRIPT MAKER
              </span>
            </div>
            <p style={{ fontSize: 10, color: "#555", letterSpacing: "0.05em" }}>AI 교육 영상 대본 자동 생성기</p>
          </div>

          <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {curriculum === null ? (
              /* Welcome Screen */
              <div style={{
                flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", padding: 22, gap: 9,
              }}>
                <div style={{
                  width: 68, height: 68, borderRadius: 18,
                  background: "linear-gradient(135deg,#1a1a2e,#16213e)",
                  border: "1px solid #2a2a4a", display: "flex", alignItems: "center",
                  justifyContent: "center", marginBottom: 4,
                }}>
                  <Ico d={I.upload} size={30} color="#6366f1" />
                </div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "#e8e8f0", textAlign: "center" }}>시작하기</h2>
                <p style={{ fontSize: 11, color: "#666", textAlign: "center", lineHeight: 1.8, marginBottom: 4 }}>
                  커리큘럼 CSV로 자동 생성하거나<br />직접 입력해 대본을 만드세요
                </p>
                <button onClick={() => fileInputRef.current.click()}
                  style={{
                    width: "100%", padding: "11px", borderRadius: 10, border: "none",
                    background: "linear-gradient(135deg,#6366f1,#8b5cf6)", color: "white",
                    fontWeight: 700, fontSize: 12, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                    transition: "opacity .2s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = ".87")}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}>
                  <Ico d={I.file} size={14} color="white" /> CSV 커리큘럼 불러오기
                </button>
                <button onClick={() => setCurriculum([])}
                  style={{
                    width: "100%", padding: "11px", borderRadius: 10,
                    border: "1px solid #2a2a3a", background: "transparent", color: "#aaa",
                    fontWeight: 500, fontSize: 12, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                    transition: "all .2s",
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#6366f1"; e.currentTarget.style.color = "#e8e8f0"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#aaa"; }}>
                  <Ico d={I.edit} size={14} color="#888" /> 직접 내용 입력
                </button>
                <div style={{
                  width: "100%", marginTop: 6, borderTop: "1px solid #1a1a28", paddingTop: 12,
                  display: "flex", flexDirection: "column", gap: 6,
                }}>
                  <p style={{ fontSize: 10, color: "#555", textAlign: "center" }}>이미 만든 파일 불러오기</p>
                  <button onClick={() => csvUploadRef.current.click()}
                    style={{
                      width: "100%", padding: "9px", borderRadius: 9,
                      border: "1px dashed #2a2a3a", background: "transparent", color: "#666",
                      fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center",
                      justifyContent: "center", gap: 7, fontWeight: 500, transition: "all .2s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#a855f7"; e.currentTarget.style.color = "#d8b4fe"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#666"; }}>
                    <Ico d={I.preview} size={13} color="currentColor" /> 자막 CSV 프리뷰 &amp; 편집
                  </button>
                  <button onClick={() => srtUploadRef.current.click()}
                    style={{
                      width: "100%", padding: "9px", borderRadius: 9,
                      border: "1px dashed #1a2a3a", background: "transparent", color: "#5a7a8a",
                      fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center",
                      justifyContent: "center", gap: 7, fontWeight: 500, transition: "all .2s",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#0ea5e9"; e.currentTarget.style.color = "#38bdf8"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1a2a3a"; e.currentTarget.style.color = "#5a7a8a"; }}>
                    <Ico d={I.srt} size={13} color="currentColor" /> SRT 파일 프리뷰
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", padding: "12px 16px" }}>
                {/* CSV curriculum tree */}
                {isCSVMode && (
                  <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", marginBottom: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 7 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 9, fontWeight: 700, color: "#666", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        <Ico d={I.folder} size={11} color="#6366f1" /> 커리큘럼
                      </div>
                      <button onClick={() => fileInputRef.current.click()} disabled={isGenerating}
                        style={{ fontSize: 9, color: "#6366f1", background: "transparent", border: "1px solid #2a2a40", padding: "2px 8px", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}>
                        다시 불러오기
                      </button>
                    </div>
                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}>
                      {curriculum.map((unit, uIdx) => {
                        const t = unit.unit.split("\n")[0];
                        const done = scripts.some((s) => s.unitTitle === t);
                        const now = generatingUnitIdx === uIdx;
                        const exp = expandedUnits.includes(uIdx);
                        const hasRefs = unit.refs && unit.refs.length > 0;
                        return (
                          <div key={uIdx} style={{ borderRadius: 8, overflow: "hidden", border: `1px solid ${now ? "#6366f1" : done ? "#1e3a2e" : "#1e1e2e"}`, transition: "border .2s" }}>
                            <button onClick={() => setExpanded((p) => p.includes(uIdx) ? p.filter((i) => i !== uIdx) : [...p, uIdx])}
                              style={{
                                width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                                padding: "8px 10px", background: now ? "#1a1a30" : done ? "#0d1f18" : "#12121e",
                                border: "none", cursor: "pointer", color: now ? "#a5b4fc" : done ? "#4ade80" : "#ccc",
                                fontSize: 10, fontWeight: 600, textAlign: "left", gap: 4,
                              }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden", flex: 1 }}>
                                {now ? <Spin size={11} /> : done ? <Ico d={I.check} size={11} color="#4ade80" /> : <div style={{ width: 11 }} />}
                                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t}</span>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                                {hasRefs && (
                                  <span title={`참고 URL ${unit.refs.length}개`} style={{ fontSize: 9, color: "#0ea5e9", background: "#061824", border: "1px solid #0a2a3a", padding: "1px 5px", borderRadius: 3, display: "flex", alignItems: "center", gap: 2 }}>
                                    <Ico d={I.link} size={8} color="#0ea5e9" /> {unit.refs.length}
                                  </span>
                                )}
                                <Ico d={exp ? I.chevD : I.chevR} size={11} color="#555" />
                              </div>
                            </button>
                            {exp && (
                              <div style={{ background: "#0a0a14", padding: "5px 0" }}>
                                {unit.items.map((item, iIdx) => (
                                  <div key={iIdx} style={{ padding: "4px 12px", fontSize: 9, color: "#666", display: "flex", gap: 4, alignItems: "flex-start" }}>
                                    <span style={{ marginTop: 4, width: 3, height: 3, borderRadius: "50%", background: "#3a3a5a", flexShrink: 0 }} />
                                    <span style={{ lineHeight: 1.6, flex: 1 }}>{item.title}</span>
                                    {item.ref && item.ref.match(/https?:\/\//) && (
                                      <a href={item.ref} target="_blank" rel="noreferrer" style={{ color: "#0ea5e9", flexShrink: 0 }} title={item.ref}>
                                        <Ico d={I.link} size={9} color="#0ea5e9" />
                                      </a>
                                    )}
                                  </div>
                                ))}
                                {hasRefs && (
                                  <div style={{ padding: "4px 12px 6px", display: "flex", flexWrap: "wrap", gap: 3 }}>
                                    {unit.refs.map((url, ri) => (
                                      <a key={ri} href={url} target="_blank" rel="noreferrer"
                                        style={{
                                          fontSize: 8, color: "#0ea5e9", background: "#061824",
                                          border: "1px solid #0a2a3a", padding: "2px 6px", borderRadius: 3,
                                          textDecoration: "none", display: "flex", alignItems: "center",
                                          gap: 3, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                        title={url}>
                                        <Ico d={I.link} size={7} color="#0ea5e9" /> {url.replace(/^https?:\/\/(www\.)?/, "")}
                                      </a>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Deep research status banner */}
                {researchStatus && (
                  <div style={{
                    padding: "8px 11px", borderRadius: 8, background: "#06101e",
                    border: "1px solid #0a2a3a", color: "#38bdf8", fontSize: 11,
                    display: "flex", alignItems: "center", gap: 7, marginBottom: 8,
                    animation: "researchPulse 1.4s ease infinite",
                  }}>
                    <Spin size={13} /><span>{researchStatus}</span>
                  </div>
                )}

                {/* Form */}
                <div style={{ display: "flex", flexDirection: "column", gap: 9, flexShrink: 0 }}>
                  {isManualMode && (
                    <>
                      <div>
                        <label style={{ fontSize: 9, color: "#666", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 4 }}>단원 주제</label>
                        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="예: 파이썬 기초 문법"
                          style={{ width: "100%", padding: "8px 11px", borderRadius: 8, border: "1px solid #2a2a3a", background: "#12121e", color: "#e8e8f0", fontSize: 12, outline: "none", transition: "border .2s" }}
                          onFocus={(e) => (e.target.style.borderColor = "#6366f1")} onBlur={(e) => (e.target.style.borderColor = "#2a2a3a")} />
                      </div>
                      <div>
                        <label style={{ fontSize: 9, color: "#666", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 4 }}>설명할 내용</label>
                        <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="설명할 세부 내용..." rows={5}
                          style={{ width: "100%", padding: "8px 11px", borderRadius: 8, border: "1px solid #2a2a3a", background: "#12121e", color: "#e8e8f0", fontSize: 12, outline: "none", resize: "vertical", lineHeight: 1.7, transition: "border .2s" }}
                          onFocus={(e) => (e.target.style.borderColor = "#6366f1")} onBlur={(e) => (e.target.style.borderColor = "#2a2a3a")} />
                      </div>
                    </>
                  )}
                  <div>
                    <label style={{ fontSize: 9, color: "#666", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 4 }}>대화 톤</label>
                    <div style={{ position: "relative" }}>
                      <select value={tone} onChange={(e) => setTone(e.target.value)} disabled={isGenerating}
                        style={{ width: "100%", padding: "8px 30px 8px 11px", borderRadius: 8, border: "1px solid #2a2a3a", background: "#12121e", color: "#e8e8f0", fontSize: 12, outline: "none", appearance: "none", cursor: "pointer" }}>
                        {tones.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                      <div style={{ position: "absolute", right: 9, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                        <Ico d={I.chevD} size={12} color="#555" />
                      </div>
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid #1a1a28", paddingTop: 9, display: "flex", flexDirection: "column", gap: 5 }}>
                    <button onClick={() => csvUploadRef.current.click()}
                      style={{ width: "100%", padding: "7px", borderRadius: 8, border: "1px dashed #2a2a3a", background: "transparent", color: "#555", fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontWeight: 500, transition: "all .2s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#a855f7"; e.currentTarget.style.color = "#d8b4fe"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#2a2a3a"; e.currentTarget.style.color = "#555"; }}>
                      <Ico d={I.preview} size={12} color="currentColor" /> 자막 CSV 불러와서 편집
                    </button>
                    <button onClick={() => srtUploadRef.current.click()}
                      style={{ width: "100%", padding: "7px", borderRadius: 8, border: "1px dashed #1a2a3a", background: "transparent", color: "#446", fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, fontWeight: 500, transition: "all .2s" }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "#0ea5e9"; e.currentTarget.style.color = "#38bdf8"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#1a2a3a"; e.currentTarget.style.color = "#446"; }}>
                      <Ico d={I.srt} size={12} color="currentColor" /> SRT 파일 프리뷰
                    </button>
                  </div>
                  {error && (
                    <div style={{ padding: "8px 11px", borderRadius: 8, background: "#1f0d0d", border: "1px solid #3f1414", color: "#f87171", fontSize: 11, display: "flex", alignItems: "flex-start", gap: 6 }}>
                      <Ico d={I.alert} size={12} color="#f87171" /><span style={{ lineHeight: 1.6 }}>{error}</span>
                    </div>
                  )}
                  {isCSVMode && curriculum.length > 5 && !isGenerating && (
                    <div style={{ padding: "7px 10px", borderRadius: 7, background: "#1a1500", border: "1px solid #3a3000", color: "#fbbf24", fontSize: 10, display: "flex", alignItems: "flex-start", gap: 5 }}>
                      <Ico d={I.alert} size={11} color="#fbbf24" />
                      <span style={{ lineHeight: 1.6 }}>단원이 {curriculum.length}개입니다. 429 방지를 위해 단원 사이 자동 대기가 적용됩니다.</span>
                    </div>
                  )}
                  <button onClick={isCSVMode ? handleAutoGenerate : handleManualGenerate} disabled={isGenerating}
                    style={{
                      padding: "12px", borderRadius: 10, border: "none",
                      background: isGenerating ? "#2a2a4a" : "linear-gradient(135deg,#6366f1,#8b5cf6)",
                      color: isGenerating ? "#888" : "white", fontWeight: 700, fontSize: 12,
                      cursor: isGenerating ? "not-allowed" : "pointer",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 7,
                      transition: "opacity .2s",
                    }}
                    onMouseEnter={(e) => { if (!isGenerating) e.currentTarget.style.opacity = ".87"; }}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}>
                    {isGenerating ? (
                      <><Spin size={14} /> 생성 중...</>
                    ) : (
                      <><Ico d={I.sparkle} size={14} color="white" />{isCSVMode ? "전체 단원 자동 생성" : "스크립트 생성하기"}</>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          {/* Toolbar */}
          <div style={{
            padding: "12px 24px", borderBottom: "1px solid #1a1a28",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            background: "#0d0d1a", flexShrink: 0, position: "relative", zIndex: 10,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              {scripts.length > 0 ? (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Ico d={I.check} size={14} color="#4ade80" />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#e8e8f0" }}>
                      {isCSVMode ? `${scripts.length}개 단원` : "대본 완성"}
                    </span>
                  </div>
                  <div style={{ height: 13, width: 1, background: "#2a2a3a" }} />
                  <span style={{ fontSize: 12, color: "#888", display: "flex", alignItems: "center", gap: 4 }}>
                    <Ico d={I.clock} size={11} color="#6366f1" />
                    <span style={{ color: "#a5b4fc", fontWeight: 600 }}>{fmtDur(totalSecs)}</span>
                  </span>
                  {activeRefs.length > 0 && (
                    <span style={{ fontSize: 10, color: "#38bdf8", background: "#061824", border: "1px solid #0a2a3a", padding: "2px 8px", borderRadius: 4, display: "flex", alignItems: "center", gap: 4 }}>
                      <Ico d={I.search} size={10} color="#38bdf8" /> 딥리서치 적용됨
                    </span>
                  )}
                </>
              ) : isGenerating ? (
                <div style={{ display: "flex", alignItems: "center", gap: 7, color: "#a5b4fc", fontSize: 12, animation: "pulse 1.5s ease infinite" }}>
                  <Spin size={13} />
                  {researchStatus || "스크립트 생성 중..."}
                </div>
              ) : (
                <span style={{ fontSize: 13, color: "#444" }}>결과가 여기에 표시됩니다</span>
              )}
            </div>
            {scripts.length > 0 && (
              <div style={{ display: "flex", gap: 7 }}>
                <button onClick={() => setShowPreview(true)}
                  style={{ padding: "6px 13px", borderRadius: 8, border: "1px solid #2a2a4a", background: "#1a1a2e", color: "#a5b4fc", fontWeight: 600, fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all .2s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#1e1e38")} onMouseLeave={(e) => (e.currentTarget.style.background = "#1a1a2e")}>
                  <Ico d={I.eye} size={12} color="#a5b4fc" /> 프리뷰
                </button>
                <button onClick={() => setShowSRT(true)}
                  style={{ padding: "6px 13px", borderRadius: 8, border: "1px solid #0a2a3a", background: "#061824", color: "#38bdf8", fontWeight: 600, fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all .2s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#082030")} onMouseLeave={(e) => (e.currentTarget.style.background = "#061824")}>
                  <Ico d={I.srt} size={12} color="#38bdf8" /> SRT
                </button>
                <button onClick={exportCSV}
                  style={{ padding: "6px 13px", borderRadius: 8, border: "1px solid #1e3a2e", background: "#0d1f18", color: "#4ade80", fontWeight: 600, fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all .2s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#122b1f")} onMouseLeave={(e) => (e.currentTarget.style.background = "#0d1f18")}>
                  <Ico d={I.download} size={12} color="#4ade80" /> CSV
                </button>
              </div>
            )}
          </div>

          {/* Unit Tabs */}
          {scripts.length > 1 && (
            <div style={{
              display: "flex", gap: 2, padding: "7px 24px 0", overflowX: "auto",
              flexShrink: 0, borderBottom: "1px solid #1a1a28", background: "#0d0d1a",
              position: "relative", zIndex: 10,
            }}>
              {scripts.map((s, i) => (
                <button key={i} onClick={() => setActiveIdx(i)}
                  style={{
                    padding: "6px 13px", borderRadius: "7px 7px 0 0", border: "none",
                    background: activeIdx === i ? "#080810" : "transparent",
                    color: activeIdx === i ? "#a5b4fc" : "#555",
                    fontWeight: activeIdx === i ? 700 : 500, fontSize: 11, cursor: "pointer",
                    whiteSpace: "nowrap",
                    borderTop: activeIdx === i ? "1px solid #6366f1" : "1px solid transparent",
                    transition: "all .2s", display: "flex", alignItems: "center", gap: 5,
                  }}>
                  단원 {i + 1}
                  <span style={{ fontSize: 9, color: activeIdx === i ? "#6366f1" : "#3a3a5a" }}>
                    ({s.data.scenes?.length || 0})
                  </span>
                  {s.refs?.length > 0 && <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#0ea5e9", flexShrink: 0 }} />}
                </button>
              ))}
            </div>
          )}

          {/* Output area */}
          <div ref={outputRef} style={{ flex: 1, overflowY: "auto", padding: "24px 32px", background: "#080810", position: "relative", zIndex: 0 }}>
            {scripts.length === 0 && !isGenerating ? (
              <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#333" }}>
                <Ico d={I.film} size={64} color="#1a1a28" />
                <p style={{ marginTop: 16, fontSize: 13, color: "#3a3a3a" }}>좌측에서 설정 후 생성하거나 CSV/SRT를 업로드하세요</p>
              </div>
            ) : activeScript ? (
              <div style={{ maxWidth: 860, margin: "0 auto", animation: "fadeUp .35s ease" }}>
                {/* Unit header */}
                <div style={{ marginBottom: 24 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 6 }}>
                    <span style={{ fontFamily: "'DM Mono',monospace", fontSize: 9, color: "#6366f1", background: "#1a1a2e", padding: "3px 9px", borderRadius: 4, border: "1px solid #2a2a4a", letterSpacing: "0.1em" }}>
                      UNIT {activeIdx + 1}
                    </span>
                    <div style={{ flex: 1, height: 1, background: "#1e1e2e" }} />
                    {activeRefs.map((url, ri) => (
                      <a key={ri} href={url} target="_blank" rel="noreferrer"
                        style={{
                          fontSize: 9, color: "#38bdf8", background: "#061824",
                          border: "1px solid #0a2a3a", padding: "2px 7px", borderRadius: 3,
                          textDecoration: "none", display: "flex", alignItems: "center",
                          gap: 3, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                        title={url}>
                        <Ico d={I.link} size={8} color="#38bdf8" /> {url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 20)}...
                      </a>
                    ))}
                  </div>
                  <EditableLine
                    value={activeScript.data.title || activeScript.unitTitle}
                    onChange={(v) => setScripts((prev) => prev.map((s, i) => i !== activeIdx ? s : { ...s, data: { ...s.data, title: v } }))}
                    fontSize={22} color="#e8e8f0" placeholder="제목 입력..."
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 7 }}>
                    <span style={{ fontSize: 11, color: "#666", display: "flex", alignItems: "center", gap: 4 }}>
                      <Ico d={I.clock} size={11} color="#6366f1" /> {fmtDur(activeScript.data.estimated_duration_seconds)}
                    </span>
                    <span style={{ fontSize: 11, color: "#666", display: "flex", alignItems: "center", gap: 4 }}>
                      <Ico d={I.play} size={10} color="#6366f1" fill="#6366f1" /> {activeScript.data.scenes?.length}개 장면
                    </span>
                  </div>
                </div>

                {/* Scenes with insert bars */}
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <InsertBar
                    afterIdx={-1} unitIdx={activeIdx} tone={tone}
                    contextBefore="(맨 처음)"
                    contextAfter={activeScript.data.scenes?.[0]?.script?.slice(0, 80) || ""}
                    onInsertBlank={insertScene} onInsertAI={insertAIScene}
                  />
                  {activeScript.data.scenes?.map((scene, idx) => (
                    <div key={`${activeIdx}-${idx}`} style={{ animation: `sceneIn .3s ease ${idx * .04}s both` }}>
                      <SceneCard
                        scene={scene} sceneIdx={idx} unitIdx={activeIdx}
                        onUpdate={updateScene} onDelete={deleteScene}
                        onMoveUp={(ui, si) => moveScene(ui, si, -1)}
                        onMoveDown={(ui, si) => moveScene(ui, si, 1)}
                        isFirst={idx === 0} isLast={idx === activeScript.data.scenes.length - 1}
                        total={activeScript.data.scenes.length}
                      />
                      <InsertBar
                        afterIdx={idx} unitIdx={activeIdx} tone={tone}
                        contextBefore={scene.script?.slice(0, 80) || ""}
                        contextAfter={activeScript.data.scenes?.[idx + 1]?.script?.slice(0, 80) || "(마지막)"}
                        onInsertBlank={insertScene} onInsertAI={insertAIScene}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : isGenerating ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 12, color: "#555", animation: "pulse 1.5s ease infinite" }}>
                <Spin size={28} />
                <p style={{ fontSize: 12 }}>{researchStatus || "다음 단원 생성 중..."}</p>
              </div>
            ) : null}

            {scripts.length > 0 && isGenerating && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: 32, gap: 9, color: "#555" }}>
                <Spin size={20} />
                <p style={{ fontSize: 11, animation: "pulse 1.5s ease infinite" }}>{researchStatus || "다음 단원 생성 중..."}</p>
              </div>
            )}
          </div>
        </div>

        {/* Hidden file inputs */}
        <input type="file" accept=".csv" ref={fileInputRef} onChange={handleCurriculumUpload} style={{ display: "none" }} />
        <input type="file" accept=".csv" ref={csvUploadRef} onChange={handleScriptUpload} style={{ display: "none" }} />
        <input type="file" accept=".srt,.txt" ref={srtUploadRef} onChange={handleSRTUpload} style={{ display: "none" }} />
      </div>
    </>
  );
}
