/* GZ-MOBILE:START section-cuts — 平面剖面線幾何與操作 */
/* ---------- 剖面線幾何 ---------- */
/* 平面座標是室內淨面，y 往下；h 的 side=1 朝下，v 的 side=1 朝右。
   at 指定同一條掃描線中哪一段房間，凹房間的分離區間不跨接。純函式不改原圖。 */
const SC_EPS = 1e-7;
function scRoomBox(r) { if (!r || !Array.isArray(r.pts) || r.pts.length < 3) return null;
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of r.pts) { if (!Array.isArray(p) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
    b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
  return b[2] > b[0] && b[3] > b[1] ? b : null; }
function scPointInRoom(r, p, boundary) { if (!r || !Array.isArray(r.pts) || !p) return false; let yes = false;
  for (let i = 0, j = r.pts.length - 1; i < r.pts.length; j = i++) { const a = r.pts[j], b = r.pts[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const cross = (p[0] - a[0]) * dy - (p[1] - a[1]) * dx, len = Math.hypot(dx, dy);
    if (len > SC_EPS && Math.abs(cross) <= SC_EPS * len && p[0] >= Math.min(a[0], b[0]) - SC_EPS && p[0] <= Math.max(a[0], b[0]) +
      SC_EPS && p[1] >= Math.min(a[1], b[1]) - SC_EPS && p[1] <= Math.max(a[1], b[1]) + SC_EPS) return !!boundary;
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) yes = !yes; }
  return yes; }
/* 交點含碰角與共線牆的兩端，再以區間中點判斷室內；因此不會跨過凹口或沿牆冒出另一段。 */
function scIntervals(r, axis, at) { const ai = axis === 'v' ? 1 : 0, ni = 1 - ai, cuts = [], out = [];
  if (!r || !Array.isArray(r.pts) || !Number.isFinite(at)) return out;
  for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], d = b[ni] - a[ni];
    if (Math.abs(d) <= SC_EPS) { if (Math.abs(at - a[ni]) <= SC_EPS) cuts.push(a[ai], b[ai]); }
    else { const t = (at - a[ni]) / d; if (t >= -SC_EPS && t <= 1 + SC_EPS) cuts.push(a[ai] + (b[ai] - a[ai]) * Math.max(0, Math.min(1, t))); } }
  cuts.sort((a, b) => a - b); const C = cuts.filter((a, i) => !i || a - cuts[i - 1] > SC_EPS);
  for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], p = []; p[ai] = (a + b) / 2; p[ni] = at;
    if (b - a > SC_EPS && scPointInRoom(r, p)) out.push([a, b]); }
  return out; }
function scFarthest(r, axis, position, lo, hi, side) { const ai = axis === 'v' ? 1 : 0, ni = 1 - ai; let far = 0;
  /* 只看剖面線寬度內的輪廓。線性邊與這個長條相交後，最遠點必在裁切後的端點。 */
  for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], d = b[ai] - a[ai]; let t0 = 0, t1 = 1;
    if (Math.abs(d) < SC_EPS) { if (a[ai] < lo - SC_EPS || a[ai] > hi + SC_EPS) continue; }
    else { const u = (lo - a[ai]) / d, v = (hi - a[ai]) / d; t0 = Math.max(0, Math.min(u, v)); t1 = Math.min(1, Math.max(u, v));
      if (t1 < t0 - SC_EPS) continue; }
    for (const t of [t0, t1]) far = Math.max(far, side * (a[ni] + (b[ni] - a[ni]) * t - position)); }
  return Math.max(0, far); }
function scGeometry(r, section) { const box = scRoomBox(r); if (!box || !section || !Array.isArray(section.at) || !section.at.every(
  Number.isFinite)) return null;
  const axis = section.axis === 'v' ? 'v' : 'h', ai = axis === 'v' ? 1 : 0, ni = 1 - ai, side = section.side === -1 ? -1 : 1, at =
    section.at[ni], u = section.at[ai];
  const spans = scIntervals(r, axis, at); if (!spans.length) return null;
  const distance = s => Math.max(s[0] - u, u - s[1], 0), span = spans.reduce((a, b) => distance(b) < distance(a) ? b : a), lo = span[0], hi = span[1];
  const point = (along, normal) => { const p = []; p[ai] = along; p[ni] = normal; return p; }, a = point(lo, at), b = point(hi, at), mid =
    point((lo + hi) / 2, at);
  const maxDepth = scFarthest(r, axis, at, lo, hi, side), depth = Math.min(maxDepth, Math.max(10, Number.isFinite(section.depth) ?
    section.depth : maxDepth));
  const view = axis === 'h' ? [0, side] : [side, 0], forward = axis === 'h' ? side === -1 : side === 1, left = forward ? a : b, right =
    forward ? b : a;
  /* 距牆沿保存的定位點量；跨過凹角時線長與中點會變，不能因此悄悄換成另一面參考牆。 */
  const inset = Math.min(0.01, (hi - lo) / 4), anchor = point(Math.max(lo + inset, Math.min(hi - inset, u)), at);
  const endA = point(lo, at + side * depth), endB = point(hi, at + side * depth), normalSpans = scIntervals(r, axis === 'h' ? 'v' : 'h', anchor[ai]);
  const normalSpan = normalSpans.find(s => at >= s[0] - SC_EPS && at <= s[1] + SC_EPS), from = normalSpan ? (side === 1 ? normalSpan[0] :
    normalSpan[1]) : at;
  return { axis, side, a, b, left, right, mid, view, RW: hi - lo, maxDepth, depth, endA, endB, band: [a, b, endB, endA], anchor, roomBox: box,
    offset: Math.abs(at - from), offsetFrom: point(anchor[ai], from), offsetTo: anchor, maxOffset: normalSpan ? normalSpan[1] - normalSpan[0] : 0 }; }
/* roomBox 是可選的舊外框：房間平移時一起平移，改尺寸時按原位置比例移動，再落回有效室內區間。 */
function scReconcile(r, section) { const box = scRoomBox(r); if (!box || !r.closed || r.kind === 'wall' || !section || !Array.isArray(
  section.at) || !section.at.every(Number.isFinite)) return null;
  const s = Object.assign({}, section, { axis: section.axis === 'v' ? 'v' : 'h', side: section.side === -1 ? -1 : 1, at: section.at.slice(
    ), roomBox: box.slice() });
  const old = section.roomBox; if (Array.isArray(old) && old.length === 4 && old.every(Number.isFinite) && old.some((n, i) => n !==
    box[i])) for (let k = 0; k < 2; k++) {
    if (old[k + 2] > old[k]) s.at[k] = box[k] + (s.at[k] - old[k]) * (box[k + 2] - box[k]) / (old[k + 2] - old[k]); }
  const ai = s.axis === 'v' ? 1 : 0, ni = 1 - ai, eps = Math.min(0.01, (box[ni + 2] - box[ni]) / 10000), wanted = s.at[ni];
  s.at[ni] = Math.max(box[ni] + eps, Math.min(box[ni + 2] - eps, s.at[ni]));
  let g = scGeometry(r, s);
  if (!g || g.maxDepth < 10 - SC_EPS) {
    const levels = [...new Set(r.pts.map(p => p[ni]))].sort((a, b) => a - b), candidates = [];
    if (g) candidates.push(s.at[ni] - s.side * (10 - g.maxDepth + eps));
    for (let i = 1; i < levels.length; i++) { const a = levels[i - 1], b = levels[i]; if (b - a <= 2 * eps) continue;
      candidates.push(a + eps, b - eps, (a + b) / 2); }
    candidates.sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted)); g = null;
    for (const p of candidates) { if (p <= box[ni] || p >= box[ni + 2]) continue; const c = Object.assign({}, s, { at: s.at.slice() });
      c.at[ni] = p; const q = scGeometry(r, c);
      if (q && q.maxDepth >= 10 - SC_EPS) { s.at[ni] = p; g = q; break; } }
  }
  if (!g) return null; s.at = g.anchor.slice();
  if (Number.isFinite(s.depth)) s.depth = Math.max(10, Math.min(g.maxDepth, s.depth)); else delete s.depth;
  return s; }
function scCreate(r, point, axis, side) { if (!r || !r.closed || r.kind === 'wall' || !scPointInRoom(r, point)) return null;
  return scReconcile(r, { axis: axis === 'v' ? 'v' : 'h', at: point.slice(), side: side === -1 ? -1 : 1, roomBox: scRoomBox(r) }); }
function scMove(r, section, coordinate) { if (!Number.isFinite(coordinate)) return null;
  const s = Object.assign({}, section, { at: section.at.slice(), roomBox: scRoomBox(r) }); s.at[s.axis === 'v' ? 0 : 1] = coordinate;
    return scReconcile(r, s); }
function scDepth(r, section, value) { const s = Object.assign({}, section, { at: section.at.slice(), roomBox: scRoomBox(r) });
  if (value == null) delete s.depth; else if (Number.isFinite(value)) s.depth = value; else return null; return scReconcile(r, s); }
function scPlanPoint(geometry, x, depth) { const g = geometry, d = Number.isFinite(depth) ? depth : 0, f = g.RW ? x / g.RW : 0;
  return [g.left[0] + (g.right[0] - g.left[0]) * f + g.view[0] * d, g.left[1] + (g.right[1] - g.left[1]) * f + g.view[1] * d]; }
/* ---------- 剖面線幾何結束 ---------- */

/* ---------- 剖面線操作 ---------- */
let scPlacing = null, scAxis = 'h';  // null：未放置；'any'：點擊時選房；數字：只在指定房間放置。
function scEligible(r) { return !!r && r.closed && r.kind !== 'wall' && !pMeasurePending(r); }
function scGet(id) { return (plan.sections || []).find(c => c.id === id) || null; }
function scSelected() { return psel && psel.k === 'section' ? scGet(psel.sid) : null; }
function scName(c) { return `${c.label}–${c.label}′`; }
function scOverflow(it, rw = env.RW, height = H) { return it.x < -0.01 || it.y < -0.01 || it.x + it.w > rw + 0.01 || it.y + it.h > height + 0.01; }
function scSyncPlan() {
  for (const c of plan.sections || []) {
    const r = proom(c.rid); if (!scEligible(r)) { c.detached = true; continue; }
    const next = scReconcile(r, c), g = next && scGeometry(r, next);
    if (!g) { c.detached = true; continue; }
    Object.assign(c, next); delete c.detached; c.roomName = r.name || '房間'; c.resolvedDepth = g.depth; c.maxDepth = g.maxDepth;
    c.section.RW = g.RW;
  }
}
function scStart(r) {
  const rooms = r == null ? plan.rooms.filter(scEligible) : scEligible(r) ? [r] : [];
  if (!rooms.length) return toast('先把房間圍好、填完尺寸，再畫剖面線');
  if ((plan.sections || []).length >= 200) return toast('一份圖最多 200 張剖面，請先刪除不用的剖面。');
  switchPage('plan'); closeMenu(true); scPlacing = r == null ? 'any' : r.id; psel = r == null ? null : { k: 'room', rid: r.id }; pauto = null;
  showBar('點房間裡要切的位置', [['取消', () => { scPlacing = null; hideBar(); psync(); }]]);
  pfitAbove(rooms, true); prender(); psync();
}
function scPlace(p) {
  const any = scPlacing === 'any', at = [(p.x - pview.ox) / pview.s, (p.y - pview.oy) / pview.s];
  const r = any ? plan.rooms.filter(r => scEligible(r) && scPointInRoom(r, at)).sort((a, b) => Math.abs(pA(a)) - Math.abs(pA(b)))[0] : proom(scPlacing);
  if (!scEligible(r)) { if (any) return toast('點在房間裡面'); scPlacing = null; hideBar(); return; }
  const q = scCreate(r, at, scAxis, 1); if (!q) return toast('請點在這間房間裡，並留至少 10 mm 的深度。');
  ppush(); if (!plan.sections) plan.sections = [];
  const used = new Set(plan.sections.map(c => c.label)); let id = Math.max(plan.nextSectionId || 1, 1, ...plan.sections.map(c => c.id + 1));
  while (used.has(slLabel(id))) id++; plan.nextSectionId = id + 1;
  const g = scGeometry(r, q), c = Object.assign({ id, label: slLabel(id), rid: r.id, roomName: r.name || '房間' }, q,
    { section: { H: 2800, RW: g.RW, items: [], lines: [], nextId: 1 }, resolvedDepth: g.depth, maxDepth: g.maxDepth });
  plan.sections.push(c); scPlacing = null; hideBar(); psel = { k: 'section', rid: r.id, sid: id };
  pdone(`${scName(c)} 畫好了。拖切線移位置；拖虛線調深度。`); scFit(c, true);
}
function scChanged(a, b) { return !a || a.depth !== b.depth || a.at.some((v, i) => v !== b.at[i]); }
function scAssign(c, next) { if (!next || !scChanged(c, next)) return false; Object.assign(c, next); return true; }
function scChange(id, fn, message) { const c = scGet(id); if (!c) return false; ppush();
  if (!fn(c)) { punpush(); return false; } scSyncPlan(); slRefresh(); pdone(message); return true; }
function scFlip(c) {
  const r = proom(c.rid), opposite = r && scGeometry(r, c) && scGeometry(r, { ...c, side: -c.side });
  if (!opposite || opposite.maxDepth < 10) return toast('這一邊沒有足夠的室內深度。');
  scChange(c.id, cur => { cur.side = -cur.side; const st = cur.section;
    st.items.forEach(it => { it.x = st.RW - it.x - it.w; }); st.lines.forEach(l => l.pts.forEach(p => { p[0] = st.RW - p[0]; })); return true;
  }, '已換邊看，剖面左右也對調了。');
}
function scRotate(c) {
  const r = proom(c.rid), q = r && scCreate(r, c.at, c.axis === 'h' ? 'v' : 'h', c.side);
  if (!q) return toast('這個位置無法轉成另一個切向。請先移動剖面線。');
  scChange(c.id, cur => { Object.assign(cur, q); delete cur.depth; return true; }, '切向改好了，寬度跟著平面更新；原有材料保留。');
}
function scDelete(c) {
  const go = () => { hideBar(); scChange(c.id, () => { plan.sections = plan.sections.filter(q => q.id !== c.id); psel = null; return true;
    }, `${scName(c)} 已刪除，復原可連材料一起拿回來。`); };
  if (c.section.items.length || c.section.lines.length) showBar(`${scName(c)} 已有材料或完成面線，要連剖面一起刪除？`, [['刪除', go, 'dan'], ['取消', hideBar]]); else go();
}
function scAction(a) {
  if (a === 'scnew') return scStart(psel && proom(psel.rid));
  const c = scSelected(); if (!c) return;
  if (a === 'scview') scOpen(c.id); else if (a === 'scflip') scFlip(c); else if (a === 'scaxis') scRotate(c);
  else if (a === 'scdepth') scDepthSheet(c.id); else if (a === 'scdel') scDelete(c);
}
function scFit(c, animate) {
  const r = proom(c.rid); if (!r) return;
  const v = pvis(), sh = sheet.style.display === 'flex';
  if (sh) { if (LS()) v.x1 = Math.min(v.x1, app.clientWidth - sheet.offsetWidth); else v.y1 = Math.min(v.y1, app.clientHeight - sheet.offsetHeight); }
  if (bar.style.display === 'flex') v.y1 = Math.min(v.y1, bar.offsetTop - 8);
  const b = pbox([r]), top = sh ? 24 : 58, bottom = sh ? 24 : 42, left = 48 + gutL(), right = 48 + gutR(), aw = Math.max(60, v.x1 - left - right), ah =
    Math.max(20, v.y1 - top - bottom);
  const s = Math.max(.004, Math.min(.5, aw / Math.max(1, b.x1 - b.x0), ah / Math.max(1, b.y1 - b.y0)));
  pgo({ s, ox: left + aw / 2 - (b.x0 + b.x1) * s / 2, oy: top + ah / 2 - (b.y0 + b.y1) * s / 2 }, animate);
}
function scDepthSheet(id) {
  const c = scGet(id), r = c && proom(c.rid), g = r && scGeometry(r, c); if (!g) return;
  /* 與圖上尺寸同樣四捨五入到 mm，寫回時 scDepth 仍以實際牆面為界。 */
  const back = Object.assign({}, pview), done = () => pgo(back, true), limit = Math.round(g.maxDepth), initial = Math.round(g.depth);
  const reset = () => { closeSheet(true); scChange(id, q => q.depth != null && delete q.depth, '深度回到最遠的牆。'); done(); };
  keypad(`${scName(c)} 看多深？`, initial, [500, 1000, 1800, 2400], value => {
    if (value === initial) return done();
    scChange(id, q => scAssign(q, scDepth(proom(q.rid), q, value)), '深度改好了。'); done();
  }, done, { cls: 'sc-kp', top: `<div class="sc-kp-info"><span>10～${fmt(limit)} mm<br>淡色區域是看的範圍</span><button type="button" class="btn" data-sc-reset>回到最遠的牆</button></div>`,
    check: value => !Number.isFinite(value) || value < 10 || value > limit ? `請輸入 10～${fmt(limit)} mm` : '',
    click: e => { if (!e.target.closest('[data-sc-reset]')) return false; reset(); return true; } });
  scFit(c, true); if (sheet.firstElementChild) sheet.firstElementChild._scid = id;
}
function scOffsetSheet(id) {
  const c = scGet(id), r = c && proom(c.rid), g = r && scGeometry(r, c); if (!g) return;
  const axis = c.axis === 'h' ? 1 : 0, sign = c.side, base = g.offsetFrom[axis], back = Object.assign({
    }, pview), target = value => scMove(r, c, base + sign * value);
  keypad('離這面牆多遠？', g.offset, [100, 300, 600, 1000], value => {
    scChange(id, q => scAssign(q, target(value)), '剖面線位置改好了。'); pgo(back, true);
  }, () => pgo(back, true), { cls: 'sc-kp', top: `<div class="sc-kp-info"><span>沿圖上的距離線，從牆的室內淨面量到 ${scName(c)}。</span></div>`,
    check: value => { const next = target(value); return value < 1 || !next || Math.abs(next.at[axis] - (base + sign * value)) > .1 ?
      '這個距離超出房間，或深度不足 10 mm。' : ''; } });
  scFit(c, true); if (sheet.firstElementChild) sheet.firstElementChild._scid = id;
}
function scOpen(id) {
  const c = scGet(id); if (!c) return; scPlacing = null; slSelect(id); switchPage('sec'); fitAll(false); scHeader();
}
function scBack() {
  const id = slActiveId, c = scGet(id); switchPage('plan');
  if (c && proom(c.rid)) { psel = { k: 'section', rid: c.rid, sid: id }; prender(); psync(); scFit(c, true); }
  else { psel = null; prender(); psync(); }
}
function scMenu() {
  slCommit(); const choices = [{ id: null, title: '未連平面的剖面', sub: '原本的剖面，寬度自行設定' }].concat((plan.sections || []).map(c => ({
    id: c.id, title: `${scName(c)} · ${c.roomName || '房間'}`, sub: c.detached ? '房間已移除或尺寸待完成；材料仍保留' : `寬 ${fmt(c.section.RW)} · 深 ${fmt(
    c.resolvedDepth || 10)} mm` })));
  openSheet('選剖面', `<div class="opts">${choices.map((q, i) => `<button type="button" class="btn opt${q.id === slActiveId ? ' pri' :
    ''}" data-sc-choice="${i}"><span>${esc(q.title)}<small>${esc(q.sub)}</small></span></button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-sc-choice]'); if (!b) return; closeSheet(true); const id = choices[+b.dataset.scChoice].id;
    slSelect(id); switchPage('sec'); fitAll(false); scHeader(); };
}
function scHeader() {
  const el = $('#section-head'); if (!el) return; const c = slLinked(), show = page === 'sec' && (!!c || !!(plan.sections || []).length);
  el.hidden = !show; app.classList.toggle('linked-head', show); if (!show) return;
  const over = c ? items.filter(it => scOverflow(it)).length : 0;
  const text = c ? `${scName(c)} · ${c.roomName || '房間'}` : '未連平面的剖面', small = c ? c.detached ? '平面房間待處理 · 材料保留' : `深 ${fmt(
    c.resolvedDepth || 10)} mm` : '切換其他剖面';
  el.innerHTML = `<button type="button" data-sc-switch aria-label="切換剖面：${esc(text)}"><b>${esc(text)} ▾</b><small>${small}${over ?
    ` · <em>超出房間 ${over} 個</em>` : ''}</small></button><button type="button" data-sc-back>回平面圖</button>`;
  el.onclick = e => { if (e.target.closest('[data-sc-switch]')) scMenu(); else if (e.target.closest('[data-sc-back]')) scBack(); };
}
function scOverflowMenu() {
  const list = items.filter(it => scOverflow(it)); if (!list.length) return;
  openSheet('超出房間', `<p class="sv-note">平面改過尺寸，這些材料保留原尺寸。點一個後可移動、裁切或刪除。</p><div class="opts">${list.map(it =>
    `<button class="btn opt" type="button" data-sc-over="${it.id}">${esc(label(it))}<small>超出房間</small></button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-sc-over]'); if (!b) return; const it = items.find(q => q.id === +
    b.dataset.scOver); closeSheet(true); if (it) { sel = it.id; zoomTo(it, true); } };
}
function scHit(p) {
  if (!(plan.sections || []).length) return null; const q = [(p.x - pview.ox) / pview.s, (p.y - pview.oy) / pview.s], chosen = scSelected();
  const order = chosen ? [chosen].concat(plan.sections.filter(c => c !== chosen)) : plan.sections; let best = null, dist = Infinity;
  for (const c of order) { const r = proom(c.rid), g = r && scGeometry(r, c); if (!g || c.detached) continue;
    for (const part of chosen === c ? ['depth', 'line'] : ['line']) { const a = part === 'depth' ? g.endA : g.a, b = part === 'depth' ?
      g.endB : g.b, d = sdist(q, a, b)[0] * pview.s;
      if (d <= 16 && d < dist) { dist = d; best = { k: 'section', rid: c.rid, sid: c.id, part }; } }
  } return best;
}
function scDragBegin(pg, hit) {
  const c = scGet(hit.sid); if (!c) return false; ppush(); pg.snap = true;
  Object.assign(pg, { t: 'section', id: c.id, part: hit.part, cut0: JSON.parse(JSON.stringify(c)), r: proom(c.rid) }); psel = {
    k: 'section', rid: c.rid, sid: c.id }; return true;
}
function scDrag(pg, dx, dy) {
  const c = scGet(pg.id), q = pg.cut0, r = pg.r, d = (q.axis === 'h' ? dy : dx) / pview.s, g = scGeometry(r, q); if (!c || !g) return;
  const next = pg.part === 'depth' ? scDepth(r, q, Math.max(10, Math.min(g.maxDepth, Math.round(g.depth + d * q.side)))) : scMove(r, q,
    q.at[q.axis === 'h' ? 1 : 0] + d);
  if (next) Object.assign(c, next); scSyncPlan(); slRefresh(); pask(true);
}
function scDraw(v) {
  const X = x => v.ox + x * v.s, Y = y => v.oy + y * v.s, path = points => points.map((q, i) => `${i ? 'L' : 'M'}${X(q[0])} ${Y(
    q[1])}`).join(''), selected = scSelected(), labels = []; let svg = '', html = '';
  for (const c of plan.sections || []) {
    const r = proom(c.rid), g = r && scGeometry(r, c); if (!g || c.detached) continue; const on = selected === c, color = on ? '#1f5fe0' : '#70508c';
    if (on) svg += `<defs><clipPath id="scclip-${c.id}"><path d="${path(r.pts)}Z"/></clipPath></defs><path d="${path(
      g.band)}Z" clip-path="url(#scclip-${c.id})" fill="#1f5fe0" opacity=".09"/><path class="sc-end" d="${path([g.endA,
      g.endB])}" stroke="${color}" stroke-width="2" stroke-dasharray="5 5" fill="none"/>`;
    svg += `<path class="sc-cut" data-section="${c.id}" d="${path([g.a, g.b])}" stroke="${color}" stroke-width="${on ? 3 :
      2}" stroke-dasharray="16 5 3 5" fill="none"/>`;
    [g.left, g.right].forEach((q, i) => { const x = X(q[0]), y = Y(q[1]), dx = g.view[0], dy = g.view[1], tip = [x + dx * 22, y + dy *
      22], tx = x - dx * 14, ty = y - dy * 14;
      svg += `<path d="M${x} ${y}L${tip[0]} ${tip[1]}M${tip[0] - dx * 8 - dy * 5} ${tip[1] - dy * 8 + dx * 5}L${tip[0]} ${tip[1]}L${
        tip[0] - dx * 8 + dy * 5} ${tip[1] - dy * 8 - dx * 5}" fill="none" stroke="${
        color}" stroke-width="2.5"/><text class="sc-letter" x="${tx}" y="${ty + 5}" text-anchor="middle" fill="${color}">${esc(c.label)}${
        i ? '′' : ''}</text>`;
    });
    if (on) {
      const mid = g.mid, end = [mid[0] + g.view[0] * g.depth, mid[1] + g.view[1] * g.depth];
      svg += `<path d="${path([g.offsetFrom, g.offsetTo])}${path([mid, end])}" stroke="${color}" stroke-width="1" fill="none" opacity=".7"/>`;
      /* 用畫面像素排兩個數字。短深度或貼畫面邊緣時改上下錯開；透明點擊區也不重疊。 */
      const width = text => Math.min(W() - 16, Math.max(76, Math.ceil([...text].reduce((n, ch) => n + (/[0-9]/.test(ch) ? 7.8 : ch ===
        ',' ? 4 : ch === ' ' ? 4 : 13), 0) + 20)));
      const make = (key, point, text, label, direction) => {
        const w = width(text), anchor = [X(point[0]), Y(point[1])], shift = c.axis === 'v' ? direction * (w / 2 + 10) : direction * 24;
        return { key: `${key}:${c.id}`, text, label, w, h: 40, anchor,
          x: clampN(anchor[0] + (c.axis === 'v' ? shift : 0), 8 + w / 2, W() - 8 - w / 2),
          y: clampN(anchor[1] + (c.axis === 'h' ? shift : 0), 28, VH() - 28) };
      };
      const chips = [
        make('scoffset', [(g.offsetFrom[0] + g.offsetTo[0]) / 2, (g.offsetFrom[1] + g.offsetTo[1]) / 2], `離牆 ${fmt(g.offset)}`, '離這面牆多遠', -c.side),
        make('scdepth', [(mid[0] + end[0]) / 2, (mid[1] + end[1]) / 2], `深 ${fmt(g.depth)}`, `${scName(c)} 深度 ${fmt(g.depth)}，點一下改`, c.side)
      ];
      const [first, second] = chips;
      if (Math.abs(first.x - second.x) < (first.w + second.w) / 2 + 8 && Math.abs(first.y - second.y) < 48) {
        const cy = clampN((first.y + second.y) / 2, 52, VH() - 52), reverse = first.y > second.y;
        first.y = cy + (reverse ? 24 : -24); second.y = cy + (reverse ? -24 : 24);
      }
      for (const chip of chips) {
        const box = { x0: chip.x - chip.w / 2, y0: chip.y - 20, x1: chip.x + chip.w / 2, y1: chip.y + 20 }, [ax, ay] = chip.anchor;
        const end = [clampN(ax, box.x0, box.x1), clampN(ay, box.y0, box.y1)];
        if (Math.hypot(end[0] - ax, end[1] - ay) > 1e-7) svg += `<path class="sc-leader" data-sc-leader="${chip.key}" d="M${ax} ${ay}L${
          end[0]} ${end[1]}" stroke="${color}" stroke-width="1" fill="none"/>`;
        html += `<button class="sc-number" data-qc="${chip.key}" aria-label="${esc(chip.label)}" style="left:${chip.x}px;top:${
          chip.y}px;width:${chip.w}px;min-width:0;height:40px">${chip.text}</button>`;
        labels.push({ key: chip.key, anchor: chip.anchor, box });
      }
    }
  } return { svg, html, labels };
}
/* ---------- 剖面線操作結束 ---------- */


/* GZ-MOBILE:END section-cuts */
