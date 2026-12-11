/* GZ-MOBILE:START linked-sections — 連動剖面狀態與歷史 */
/* ---------- 剖面連動存檔 ---------- */
/* gz-sec 永遠是原本未連平面的那張；連動剖面跟剖面線一起放在 gz-plan.sections。
   連動材料及平面操作共用 pU / pR，避免復原剖面線時把後來的材料悄悄倒退。
   畫面使用複本：拖曳與編輯只有在 render / save 時提交，換資料時不拿舊畫面覆蓋新檔。 */
let slActiveId = null, slLegacy = null, slLegacyHistory = null, slLegacyRoom = true;
function slState(s = { H, RW: env.RW, items, lines, nextId, depth: sdDepth, templateId: mtSourceId, templateRoom: mtRoomBounds }) {
  const { H, RW, items, lines, nextId, depth, templateId, templateRoom } = s;
  return { H, RW, items, lines, nextId, ...(depth != null ? { depth } : {}), ...(typeof templateId === 'string' && templateId ? {
    templateId } : {}), ...(templateRoom === true ? { templateRoom: true } : {}) }; }
function slLinked() { return slActiveId == null ? null : (plan.sections || []).find(c => c.id === slActiveId) || null; }
function slPending() { const c = slLinked(); return !!c && JSON.stringify(slState(c.section)) !== JSON.stringify(slState()); }
function slCommit() { const c = slLinked(); if (!c) return false; const state = JSON.stringify(slState());
  if (state === JSON.stringify(slState(c.section))) return false; c.section = JSON.parse(state); return true; }
function slQuiet() { if (menuOpen()) closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true);
  mode = null; g = null; pts.clear(); sel = null; selL = null; hideBar(); }
function slSelect(id, discard) { const c = id == null ? null : (plan.sections || []).find(q => q.id === id); if (id != null && !c) return false;
  if (!discard && slCommit()) psave();
  if (id === slActiveId) { if (c) slRefresh(); return true; }
  slQuiet();
  if (slActiveId == null && c) { slLegacy = mtCopy(slState()); slLegacyHistory = { u: undoStack, r: redoStack }; slLegacyRoom = env.room;
    undoStack = []; redoStack = []; }
  slActiveId = c ? c.id : null; stPut('gz-section', JSON.stringify(slActiveId));
  if (c) { env.room = true; sapply(mtCopy(c.section)); }
  else if (slLegacy) { sapply(mtCopy(slLegacy)); env.room = slLegacyRoom; undoStack = slLegacyHistory ? slLegacyHistory.u : [];
    redoStack = slLegacyHistory ? slLegacyHistory.r : []; slLegacy = null; slLegacyHistory = null; }
  return true; }
/* 在 plan 已換成另一份／復原之後呼叫；刻意不先 slCommit。 */
function slRefresh() { if (slActiveId == null) return false; const c = slLinked(); if (!c) { slSelect(null, true); return true; }
  const state = JSON.stringify(slState(c.section));
  if (state !== JSON.stringify(slState())) { const picked = sel, pickedLine = selL; sapply(JSON.parse(state));
    sel = items.some(i => i.id === picked) ? picked : null; selL = lines.some(l => l.id === pickedLine) ? pickedLine : null; }
  return true; }
function slLegacyApply(st, history) { if (slActiveId != null) { if (history && slLegacyHistory) { slLegacyHistory.u.push(JSON.stringify(
  slLegacy)); if (slLegacyHistory.u.length > 60) slLegacyHistory.u.shift(); slLegacyHistory.r = []; } slLegacy = mtCopy(st); return false; }
  if (history) pushUndo(); return sapply(st); }
function slLabel(n) { let s = ''; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + (x - 1) % 26) + s;
  return s || 'A'; }
/* 這些都是 v:1 的可選欄位；舊存檔沒有 sections 時完全不新增欄位。 */
function slPlanOK(o) { if (o.sections == null) return 0; if (!Array.isArray(o.sections)) { delete o.sections; return 1; }
  const ids = new Set(), labels = new Set(), keep = []; let bad = 0;
  let next = Math.max(1, Number.isSafeInteger(o.nextSectionId) ? o.nextSectionId : 1, ...o.sections.map(c => c && Number.isSafeInteger(
    c.id) && c.id > 0 ? c.id + 1 : 1));
  for (const c of o.sections) { if (!c || typeof c !== 'object' || keep.length >= 200 || !['h', 'v'].includes(c.axis) || !Array.isArray(
    c.at) || c.at.length !== 2 || !c.at.every(v => pinR(v, 1e6)) || !pnum(c.rid)) { bad++; continue; }
    if (!Number.isSafeInteger(c.id) || c.id < 1 || ids.has(c.id)) c.id = next++; ids.add(c.id);
    if (typeof c.label !== 'string' || !/^[A-Z]{1,12}$/.test(c.label) || labels.has(c.label)) { let n = c.id; do { c.label = slLabel(n++);
      } while (labels.has(c.label)); } labels.add(c.label);
    c.side = c.side === -1 ? -1 : 1;
    if (!(pnum(c.depth) && c.depth >= 10 && c.depth <= 2e6)) delete c.depth;
    const checked = scheck(c.section, true); if (!checked || checked.newer) { bad++; continue; } c.section = checked.st;
      if (checked.bad) bad += checked.bad;
    if (!o.rooms.some(r => r.id === c.rid)) c.detached = true; else delete c.detached;
    keep.push(c); }
  o.sections = keep; o.nextSectionId = next; return bad; }
/* ---------- 剖面連動存檔結束 ---------- */

/* GZ-MOBILE:END linked-sections */
