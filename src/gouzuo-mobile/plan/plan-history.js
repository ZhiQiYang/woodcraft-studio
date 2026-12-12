/* GZ-MOBILE:START plan-history — 平面資料檢查、保存與歷史 */
/* ---------- 存檔、復原 ---------- */
/* 讀存檔要檢查範圍：座標不超過 100 萬 mm、牆厚 0～1000、最多 500 間、一間最多 200 個角、60 個門窗、名字 40 個字 */
const PLIM = { c: 1e6, t: 1000, rooms: 500, pts: 200, ops: 60, name: 40, hgt: 10000, notes: 200, note: 60 };
const pnum = v => typeof v === 'number' && isFinite(v), pinR = (v, m) => pnum(v) && Math.abs(v) <= m;
/* 一間房間對不對；壞掉的門窗（牆的編號不是 0 以上的整數、數字不對）只拿掉那一個，房間留著 */
function proomOK(r) {
  if (!r || typeof r !== 'object' || !pnum(r.id) || !Array.isArray(r.pts) || !Array.isArray(r.t) || typeof r.closed !== 'boolean') return false;
  if (r.pts.length > PLIM.pts || !r.pts.every(q => Array.isArray(q) && q.length === 2 && pinR(q[0], PLIM.c) && pinR(q[1], PLIM.c))) return false;
  if (r.pts.length < (r.closed ? 3 : 2) || r.t.length !== (r.closed ? r.pts.length : r.pts.length - 1) || !r.t.every(t => pnum(t) && t >=
    0 && t <= PLIM.t)) return false;
  if (!Array.isArray(r.ops)) r.ops = []; if (r.ops.length > PLIM.ops) return false;
  r.name = typeof r.name === 'string' ? r.name.slice(0, PLIM.name) : '';
  if (r.measure) { const m = pMeasureNormalize(r); if (m) r.measure = m; else delete r.measure; }
  if (r.kind === 'wall') { if (r.closed) delete r.kind; else r.side = r.side === 'l' || r.side === 'r' ? r.side : 'c'; }
  if (r.ex != null) r.ex = r.ex ? 1 : 0;
  r.ops = r.ops.filter(op => op && typeof op === 'object' && Number.isInteger(op.e) && op.e >= 0 && pinR(op.at, PLIM.c) && pinR(op.w,
    PLIM.c) && (op.k === 'd' || op.k === 'w'));
  /* 門的種類、高度：不認得的拿掉（門窗本身留著） */
  for (const op of r.ops) { if (op.k !== 'd' || !PDT[op.dt]) delete op.dt; if (!(pnum(op.h) && op.h >= 1 && op.h <=
    PLIM.hgt)) delete op.h; else op.h = Math.round(op.h);
    if (op.k !== 'w' || !(pnum(op.sill) && op.sill >= 0 && op.sill <= PLIM.hgt)) delete op.sill; else op.sill = Math.round(op.sill); }
  return true; }
/* 備註：{ id, x, y, text }，最多 200 個、一個 60 個字；壞掉的那一個拿掉 */
function pnotesOK(o) { if (o.notes == null) return; if (!Array.isArray(o.notes)) { delete o.notes; return; }
  o.notes = o.notes.filter(n => n && typeof n === 'object' && pinR(n.x, PLIM.c) && pinR(n.y, PLIM.c) && typeof n.text === 'string' &&
    n.text.trim()).slice(0, PLIM.notes).map(n => ({ id: n.id, x: n.x, y: n.y, text: n.text.slice(0, PLIM.note) })); }
/* 整份平面圖：回傳 { plan, bad：沒載入幾間 }；比較新的版本做的回傳 { newer: true }；根本不是平面圖回傳 null。
   v 一直是 1；之後加的欄位（op.dt、op.h、op.sill、r.kind、r.side、r.ex、notes、rev、savedAt）都是可有可無，原樣留著 */
function pcheck(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (o.v !== 1) return pnum(o.v) && o.v > 1 ? { newer: true } : null;
  if (!Array.isArray(o.rooms)) return null;
  const keep = []; for (const r of o.rooms) if (keep.length < PLIM.rooms && proomOK(r)) keep.push(r);
  const bad = o.rooms.length - keep.length; o.rooms = keep;
  if (!(pnum(o.T) && o.T >= 0 && o.T <= PLIM.t)) o.T = 120; if (!pnum(o.nextId)) o.nextId = 1; pnotesOK(o); if (o.outlineDraft) pOutlineDraftOK(o);
  /* 編號：房間、門窗、備註的編號不重複，nextId 比用過的都大 */
  const ids = new Set(), maxId = Math.max(0, ...o.rooms.map(r => r.id), ...o.rooms.flatMap(r => r.ops.map(op => pnum(op.id) ? op.id : 0)),
    ...(o.notes || []).map(n => pnum(n.id) ? n.id : 0));
  o.nextId = Math.max(Math.floor(o.nextId), Math.floor(maxId) + 1);
  for (const r of o.rooms) { if (ids.has(r.id)) r.id = o.nextId++; ids.add(r.id);
    for (const op of r.ops) { if (!pnum(op.id) || ids.has(op.id)) op.id = o.nextId++; ids.add(op.id); op.hinge = op.hinge ? 1 : 0;
      op.out = op.out ? 1 : 0; op.ref = op.ref == null ? op.hinge : op.ref ? 1 : 0; }
    pfixOps(r); }
  for (const n of o.notes || []) { if (!pnum(n.id) || ids.has(n.id)) n.id = o.nextId++; ids.add(n.id); }
  const badSections = slPlanOK(o);
  return { plan: o, bad, ...(badSections ? { badSections } : {}) }; }
/* 存檔：gz-plan。讀不出來的原文留在 gz-plan-baks（最多 3 份，新的在前，同樣的不存兩次）；清空、讀檔、找回之前的那張留在 gz-plan-prev。
   rev：每存一次加 1。寫之前先看存的那份還是不是自己上次寫的：別的分頁寫過就不蓋，跳條讓人選 */
const PREV = 'gz-plan-prev', BAKS = 'gz-plan-baks';
let pLastRaw = null, pRevN = 0, pRO = false;
const PBAD = n => `存檔有問題：${n}沒載入。原本的存檔另外留著，可以從選單「存檔」→「找回」拿回來。`;
function pbaks() { const a = pjson(lsGet(BAKS) || '[]'); return Array.isArray(a) ? a.filter(b => b && typeof b.raw === 'string') : []; }
function pbak(raw) { const a = pbaks(); if (a.some(b => b.raw === raw)) return true; a.unshift({ at: Date.now(), raw });
  return stPut(BAKS, JSON.stringify(a.slice(0, 3))); }
/* 舊版只留一份 gz-plan-bak：第一次用到時搬進 gz-plan-baks，舊的那個 key 不動 */
function pbakMigrate() { if (lsGet(BAKS) != null) return; const old = lsGet('gz-plan-bak'); if (old != null) stPut(BAKS, JSON.stringify([{
  at: 0, raw: old }])); }
/* 先留一份：p＝平面，sec＝剖面（sCore() 的字串；讀檔連剖面一起讀進來時才留）。寫不進去回傳 false。
   平面是空的：之前留的平面照舊留著 */
const pkeepPrev = (p, sec) => { const o = !(p && Array.isArray(p.rooms) && (p.rooms.length || p.outlineDraft || (p.notes || []).length ||
  (p.sections || []).length)) && pprev(), keep = o && Array.isArray(o.plan.rooms) && (o.plan.rooms.length || o.plan.outlineDraft || (
  o.plan.notes || []).length || (o.plan.sections || []).length) ? o.plan : null;
  const t = mtIOCurrent(); if (!t.ok) { toast('我的範本沒辦法先留一份：' + t.error); return false; }
  return stPut(PREV, JSON.stringify(Object.assign({ savedAt: Date.now(), plan: keep || p }, sec ? { sec: JSON.parse(sec) } : {
    }, t.bundle ? { templates: t.bundle } : {}))); };
/* 蓋掉、清空之前先留一份：留好了才做 go(true)；沒東西要留 go(false)；留不下來就先問（不說「可以找回」） */
function pkeepThen(verb, p, sec, go, cancel) { if (p === plan) slCommit(); const t = mtIOCurrent();
  if (!(p && Array.isArray(p.rooms) && (p.rooms.length || p.outlineDraft || (p.notes || []).length || (p.sections || []).length)) &&
    !sec && t.ok && !t.bundle) return go(false); if (pkeepPrev(p, sec)) return go(true);
  showBar(`沒辦法先留一份（可能是儲存空間不夠）。先「存成檔案」再${verb}？`, [['存成檔案', () => { hideBar(); pexport(); if (cancel) cancel(); }], [`還是${verb}`, () => {
    hideBar(); go(false); }, 'dan'], ['取消', () => { hideBar(); if (cancel) cancel(); }]]); }
function pprev() { const o = pjson(lsGet(PREV)); return o && o.plan && typeof o.plan === 'object' ? o : null; }
function pload() { pbakMigrate(); const raw = lsGet(PKEY); if (raw == null) return; pLastRaw = raw;
  const c = pcheck(pjson(raw));
  if (c && c.newer) return stReadOnly(PKEY, raw);
  if (c) { plan = c.plan; pRevN = pnum(plan.rev) ? plan.rev : 0; if (c.bad || c.badSections) { if (pbak(raw)) pdirty = true;
    if (c.bad) bootMsg(PBAD(c.bad + ' 間')); if (c.badSections) bootMsg(`剖面線的存檔有 ${c.badSections} 個資料無法讀取，原文已保留在「存檔」→「找回」。`);
    } if (plan.sections) scSyncPlan();
    if (!slSelect(pjson(lsGet('gz-section')))) stPut('gz-section', 'null'); return; }
  if (pbak(raw)) pdirty = true; bootMsg(PBAD('整張圖')); }
function psaveNow(expected) { clearTimeout(psaveT); if (slCommit()) pdirty = true; if (!pdirty || pRO) return;
  const cur = lsGet(PKEY); let rev = pRevN + 1;
  if (expected !== undefined) {
    const o = stCheckOverwrite(PKEY, expected, cur); if (!o) return;
    if (pnum(o.rev)) rev = Math.max(pRevN, o.rev) + 1;
  } else if (cur != null && cur !== pLastRaw) { const o = pjson(cur);
    if (pnum(o?.v) && o.v > 1) return stReadOnly(PKEY, cur);
    if (o && o.v === 1) { pconflict(cur); return; }
    pbak(cur); }
  const raw = JSON.stringify(Object.assign({}, plan, { rev, savedAt: Date.now() }));  /* 畫面上的 plan 不動，rev 只寫進存檔 */
  if (!stPut(PKEY, raw, 'p')) { if (expected !== undefined) pconflict(expected); return false; }
  pdirty = false; pLastRaw = raw; pRevN = rev; return true; }
function psave() { if (plan.sections) { slCommit(); scSyncPlan(); slRefresh(); }
  pdirty = true; clearTimeout(psaveT); psaveT = setTimeout(psaveNow, 300); }
/* 記一步（重做清掉）；這步沒做成（被退回、或什麼都沒變）就用 punpush 拿掉，復原、重做都回到記之前的樣子 */
let pK = null;
function ppush(measure, project) { slCommit(); pK = { r: pR, s: null }; pU.push({ snap: JSON.stringify(plan), measure, project });
  if (pU.length > 80) pK.s = pU.shift(); pR = []; }
function punpush(back) { if (!pU.length) return; const s = pU.pop(); if (back) plan = JSON.parse(s.snap); if (pK) { if (pK.s) pU.unshift(pK.s);
  pR = pK.r; } pK = null;
  if (back) { slRefresh(); if (plan.sections) psave(); } }
/* 復原、重做的時候，開著的選單、抽屜（鍵盤、名稱）和「點起點」的條都收掉：它們記著的是復原之前的房間 */
/* 整張蓋掉之前（復原、重做、載入另一個分頁的）：開著的選單、抽屜、條都收掉，它們記著的是蓋掉之前的房間 */
/* 在剖面那頁：開著的選單、抽屜是剖面的，不關 */
function pquiet() { if (typeof scPlacing !== 'undefined' && scPlacing != null) { scPlacing = null; hideBar();
  } if (ptrace) pOutlineStop(true); if (ppad && ppad.mode === 'measure') closePad(); pgapOff(); pnoteOff(); pnd = null;
  if (page === 'plan') { if (menuOpen()) closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true); } if (pstart) {
  pstart = null; pstartR = null; hideBar(); } }
function prestore(snap, msg, project, redo = false) { const linked = slActiveId != null; if (linked) slQuiet(); pquiet();
  plan = JSON.parse(snap); psel = null; povSeen = null; pbarOff();
  if (plan.sections) scSyncPlan(); if (linked) slRefresh();
  if (project) {
    /* 只有匯入時兩張一起換且獨立剖面仍在同一步才一起回退。不可把後來的剖面編輯或別分頁的內容蓋掉。 */
    const verb = redo ? '重做' : '復原';
    msg = `已${verb}平面。`;
    if (project.pair) {
      const { before, after } = project.pair, current = redo ? before : after, target = redo ? after : before;
      const { u, r } = slLegacyHistory || { u: undoStack, r: redoStack }, src = redo ? r : u, dst = redo ? u : r;
      if (!project.separate && !sRO && lsGet(SKEY) === sRaw && sCore() === current && src[src.length - 1] === target) {
        src.pop(); dst.push(current); slLegacyApply(JSON.parse(target), false);
        if (slActiveId != null) ssaveNow(undefined, true); else fitHome(false, true);
        msg = `已一起${verb}平面和獨立剖面。`;
      } else { project.separate = true; msg += '獨立剖面另有變動，已保留。'; }
    }
    if (project.templates) msg += '已合併的範本保留。';
    if (page === 'plan') pfitAll(false);
  }
  if (pdraw != null) { const r = proom(pdraw); if (!r || r.closed) { pdraw = null; closePad(); } }
  if (ppad) pPadDraw(); syncBall(); if (linked && page === 'sec') fitHome(false, true); else prender(); psave(); psync(); toast(msg); }
function pUndo() { if (ptrace && pOutlineUndo()) return; slCommit(); pK = null;
  if (!pU.length) return toast('沒有可以復原的了。'); const step = pU.pop(); pR.push({ ...step, snap: JSON.stringify(plan) });
  prestore(step.snap, '已復原上一步。', step.project); if (page === 'plan' && step.measure) pMeasureOpen(proom(step.measure.rid), step.measure.index); }
function pRedo() { if (ptrace && pOutlineRedo()) return; slCommit(); pK = null;
  if (!pR.length) return toast('沒有可以重做的了。'); const step = pR.pop(); pU.push({ ...step, snap: JSON.stringify(plan) });
  prestore(step.snap, '已重做。', step.project, true); }
/* 改完一下：畫面、存檔、工具列 */
/* 改完之後新疊到別間：提示後面加「跟次臥疊到了 80 mm」，一定有復原鍵。quiet：不跳提示，回傳那句話（圍好了的提示自己帶） */
function pdone(msg, undo, quiet, undoLabel) { for (const r of plan.rooms) if (r.measure) pMeasureAfterEdit(r);
  psave(); prender(); psync(); const ov = povNew(); if (quiet) return ov;
  if (msg || ov) toast(ov ? (msg ? msg.replace(/[。]?$/, '。') : '') + ov + '。' : msg,
    typeof undo === 'function' ? undo : !!ov || undo !== false, undefined, undoLabel); return ov; }

/* GZ-MOBILE:END plan-history */
