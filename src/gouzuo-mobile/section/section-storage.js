/* GZ-MOBILE:START section-storage — 剖面資料檢查、保存與分頁同步 */
/* ---------- 剖面的存檔 ---------- */
/* ---------- 材料深度存檔 ---------- */
/* 只檢查可保存的資料格式；是否超出目前剖面深度由操作介面判斷。
   房間改短時仍保留原設定，不能在載入時悄悄縮短或刪掉材料。 */
function sdStoredSetting(value) { if (sdRangeError(value) || value.mode === 'repeat' && sdRepeatError(value)) return null;
  const { mode, start, end, spacing, size } = value;
  return mode === 'range' ? { mode, start, end } : { mode, start, end, spacing, size }; }
function sdSetDepth(value) { if (slActiveId != null || value !== null && !(Number.isFinite(value) &&
  value >= 10 && value <= 2e6) || sdDepth === value) return false;
  pushUndo(); sdDepth = value; render(); return true; }
function sdSetItemDepth(id, setting) { const it = items.find(q => q.id === id); if (!it || it.rc) return false;
  const next = setting == null ? null : sdStoredSetting(setting); if (setting != null && !next) return false;
  if (next ? JSON.stringify(sdStoredSetting(it.depth)) === JSON.stringify(next) : !Object.prototype.hasOwnProperty.call(it, 'depth')) return false;
  pushUndo(); if (next) it.depth = next; else delete it.depth; sel = it.id; render(); return true; }
/* ---------- 材料深度存檔結束 ---------- */
/* 數字都要是有限的；位置、大小不超過 10 萬 mm；房間寬、高 600～20000；最多 2000 個東西。壞掉的一個一個拿掉 */
function scheck(o, linked = false) { const rng = v => pnum(v) && v >= 600 && v <= 20000;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null; if (o.v != null && o.v !== 1) return pnum(o.v) && o.v > 1 ? {
    newer: true } : null;
  const extended = linked || o.templateRoom === true, cap = extended ? 2e6 : 1e5;
  let bad = 0; const its = [], lns = [];
  for (const it of Array.isArray(o.items) ? o.items : []) {
    const ok = it && typeof it === 'object' && pinR(it.x, cap) && pinR(it.y, cap) && pnum(it.w) && it.w > 0 && it.w <= cap && pnum(
      it.h) && it.h > 0 && it.h <= cap && (it.rc ? it.k === 'rc' : !!matOf(it.k));
    if (!ok || its.length >= SECTION_ITEM_LIMIT) { bad++; continue; }
    it.stud = !!it.stud; it.fixed = !!it.fixed; if (it.rc) it.rc = true; if (it.tile != null) { if (it.rc && it.tile === true) it.tile = true; else delete it.tile; }
    if (it.ac != null && !(it.rc && !it.tile && (it.ac === 'l' || it.ac === 'r'))) delete it.ac; if (it.pipe != null && !(it.rc && !it.tile && !it.ac && it.pipe === true)) delete it.pipe;
    for (const k of ['ct', 'cf']) if (it[k] != null && !(it.ac && pnum(it[k]) && it[k] >= 0 && it[k] <= 3000)) delete it[k]; if (it.run != null && !(it.pipe && pnum(it.run) && it.run > 0 && it.run <= 50000)) delete it.run;
      if (it.lo != null && !(it.tile && pnum(it.lo) && it.lo > 0 && it.lo < it.h)) delete it.lo; if (it.spec != null && !SPECS[it.spec]) delete it.spec;
      if (it.edge != null && !['long', 'short'].includes(it.edge)) delete it.edge;
    if (Object.prototype.hasOwnProperty.call(it, 'depth')) { const d = it.rc ? null : sdStoredSetting(it.depth); if (d) it.depth = d;
      else { delete it.depth; bad++; } } its.push(it); }
  for (const l of Array.isArray(o.lines) ? o.lines : []) {
    if (!(l && typeof l === 'object' && Array.isArray(l.pts) && l.pts.length >= 1 && l.pts.length <= 2000 && l.pts.every(q =>
      Array.isArray(q) && q.length === 2 && pinR(q[0], cap) && pinR(q[1], cap)))) { bad++; continue; }
    lns.push(l); }
  const all = its.concat(lns), ids = new Set(); let mx = 0; for (const x of all) if (pnum(x.id) && x.id > mx) mx = x.id;
  let nid = Math.max(pnum(o.nextId) ? Math.floor(o.nextId) : 1, Math.floor(mx) + 1);
  for (const x of all) { if (!pnum(x.id) || ids.has(x.id)) x.id = nid++; ids.add(x.id); }
  const H2 = rng(o.H) ? o.H : 2800, RW2 = (extended ? pnum(o.RW) && o.RW > 0 && o.RW <= 2e6 : rng(o.RW)) ? o.RW : 3600;
    if (H2 !== o.H) bad++; if (RW2 !== o.RW) bad++;
  const depth = Number.isFinite(o.depth) && o.depth >= 10 && o.depth <= 2e6 ? o.depth : null; if (Object.prototype.hasOwnProperty.call(o,
    'depth') && depth == null) bad++;
  const templateId = typeof o.templateId === 'string' && o.templateId.trim() === o.templateId && o.templateId ? o.templateId : null;
  return { st: { H: H2, RW: RW2, items: its, lines: lns, nextId: nid, ...(depth != null ? { depth } : {}), ...(templateId ? {
    templateId } : {}), ...(o.templateRoom === true ? { templateRoom: true } : {}) }, bad }; }
function sapply(st) { const ch = st.RW !== env.RW || st.H !== H; items = st.items; lines = st.lines; env.RW = st.RW; H = st.H;
  nextId = st.nextId; sdDepth = Number.isFinite(st.depth) && st.depth >= 10 && st.depth <= 2e6 ? st.depth : null;
  mtSourceId = typeof st.templateId === 'string' && st.templateId ? st.templateId : null;
  mtRoomBounds = st.templateRoom === true; sel = null; selL = null;
  if (mode) { mode = null; hideBar(); } return ch; }
const sEmpty = () => { const s = slActiveId != null && slLegacy ? slLegacy : { items, lines };
  return !s.items.length && !s.lines.length; };
function sload() { const raw = lsGet(SKEY); sRaw = raw;
  if (raw != null) { const o = pjson(raw), c = scheck(o);
    if (c && c.newer) stReadOnly(SKEY, raw);
    else if (c) { sapply(c.st); sRev = pnum(o.rev) ? o.rev : 0; if (c.bad) bootMsg(`剖面的存檔有 ${c.bad} 個東西壞掉，沒載入。`); }
    else bootMsg('剖面的存檔讀不出來，從空白開始。'); }
  sLast = sCore(); }
function ssave() { if (slActiveId != null) { if (slCommit()) psave(); return; } clearTimeout(sT); sT = setTimeout(ssaveNow, 400); }
function ssaveNow(expected, planFlushed = false) {
  clearTimeout(sT); sT = 0;
  if (!planFlushed && slActiveId != null) psaveNow();
  if (sRO || sLast == null) return; const c = sCore();
  if (c === sLast && expected === undefined) { if (svFail.s) { svFail.s = ''; svBadge(); } return; }
  const cur = lsGet(SKEY); let rev = sRev + 1;
  if (expected !== undefined) {
    const o = stCheckOverwrite(SKEY, expected, cur); if (!o) return;
    if (pnum(o.rev)) rev = Math.max(sRev, o.rev) + 1;
  } else if (cur != null && cur !== sRaw) { const o = pjson(cur);
    if (pnum(o?.v) && o.v > 1) return stReadOnly(SKEY, cur);
    if (o && o.v === 1) { sconflict(cur); return; } }
  const raw = `{"v":1,"rev":${rev},"savedAt":${Date.now()},` + c.slice(1);
  if (!stPut(SKEY, raw, 's')) return false;
  sLast = c; sRaw = raw; sRev = rev; return true; }
const sconflict = (raw = lsGet(SKEY)) => note('tab-s', { text: '另一個分頁改過剖面圖', btns: [['載入那份', stheirs], ['用這份蓋過去', () => sforce(raw)]] });
function sput(c, raw, msg) { const linked = slActiveId != null; if (page === 'sec' && !linked) {
  if (menuOpen()) closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true); }
  const ch = slLegacyApply(c.st, true); sRaw = raw; sRev = pnum(c.rev) ? c.rev : sRev; sLast = sCore(); note('tab-s', null);
  if (linked) toast('未連平面的剖面已更新。'); else if (page === 'sec') { ch ? fitHome(false) : render(); toast(msg, true); } else { fitHome(false);
    toast(msg); } }
function stheirs() { note('tab-s', null); const cur = lsGet(SKEY), o = pjson(cur), c = scheck(o); if (!c) return;
  if (c.newer) return stReadOnly(SKEY, cur);
  c.rev = o.rev; sput(c, cur, '換成另一個分頁的剖面圖了。'); }
function sforce(expected) { if (ssaveNow(expected)) note('tab-s', null); }
/* 別的分頁存了：這頁沒有沒存的東西就直接換成那份；有的話跳條讓人選 */
const sclean = () => sCore() === sLast && (slActiveId != null || !mode && !g && (page !== 'sec' ||
  sheet.style.display !== 'flex' && bar.style.display !== 'flex'));
function sext() { if (sRO) return; const cur = lsGet(SKEY); if (cur == null || cur === sRaw) return; const o = pjson(cur), c = scheck(o);
  if (!c) return;
  if (c.newer) return stReadOnly(SKEY, cur);
  if (!sclean()) return sconflict(cur); c.rev = o.rev; sput(c, cur, '另一個分頁改過，已更新'); }

/* GZ-MOBILE:END section-storage */
