export const parseCSV = (str) => {
  const rows = [];
  let row = [], cell = "", inQ = false;
  for (let i = 0; i < str.length; i++) {
    const c = str[i], n = str[i + 1];
    if (c === '"') {
      if (inQ && n === '"') { cell += '"'; i++; }
      else inQ = !inQ;
    } else if (c === ',' && !inQ) {
      row.push(cell); cell = "";
    } else if ((c === '\n' || c === '\r') && !inQ) {
      if (c === '\r' && n === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else {
      cell += c;
    }
  }
  if (cell || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
};

export const parseScriptCSV = (str) => {
  const rows = parseCSV(str);
  if (rows.length < 2) return null;

  const unitMap = new Map();
  const unitOrder = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 5 || (!r[0] && !r[4])) continue;
    const unitTitle = r[0]?.trim() || "";
    const sceneNum = parseInt(r[1]) || i;
    const visual = r[2]?.trim() || "";
    const speaker = r[3]?.trim() || "강사";
    let script = r[4]?.trim() || "";
    script = script
      .replace(/【강조:\s*(.*?)】/g, "<accent>$1</accent>")
      .replace(/\[1초 쉼\]/g, "<pause>");

    if (!unitMap.has(unitTitle)) {
      unitMap.set(unitTitle, {
        unitTitle,
        data: { title: unitTitle, estimated_duration_seconds: 0, scenes: [] },
      });
      unitOrder.push(unitTitle);
    }
    unitMap.get(unitTitle).data.scenes.push({
      scene_number: sceneNum,
      visual_direction: visual,
      speaker,
      script,
    });
  }

  if (unitOrder.length === 0) return null;
  return unitOrder.map((t) => unitMap.get(t));
};

export const buildCSV = (scripts) => {
  const BOM = "\uFEFF";
  let csv = BOM + "학습 단원,Scene,화면 연출,화자,대본(스크립트)\n";
  scripts.forEach((s) => {
    const unit = `"${s.unitTitle.replace(/"/g, '""')}"`;
    s.data.scenes?.forEach((sc) => {
      const v = `"${(sc.visual_direction || "").replace(/"/g, '""')}"`;
      const sp = `"${(sc.speaker || "").replace(/"/g, '""')}"`;
      const raw = (sc.script || "")
        .replace(/<accent>/g, "【강조: ")
        .replace(/<\/accent>/g, "】")
        .replace(/<pause>/g, "[1초 쉼]");
      csv += `${unit},${sc.scene_number},${v},${sp},"${raw.replace(/"/g, '""')}"\n`;
    });
  });
  return csv;
};
