/* GZ-MOBILE:START plan-gestures — 平面選取、拖曳與縮放 */
/* ---------- 手勢 ---------- */
/* 點到什麼：選到的房間的轉角 → 門窗 → 牆 → 房間裡面 → 空白 */
function phit(p, noOp) { if (!noOp && plan.sections) { const cut = scHit(p); if (cut) return cut; } const s = pview.s, m = [(p.x -
  pview.ox) / s, (p.y - pview.oy) / s], sr = psel ? proom(psel.rid) : null;
  if (sr) { let best = null, bd = 22; sr.pts.forEach((q, i) => { const d = Math.hypot(pview.ox + q[0] * s - p.x, pview.oy + q[1] * s -
    p.y); if (d <= bd) { bd = d; best = { k: 'corner', rid: sr.id, i }; } }); if (best) return best; }
  const order = sr ? [sr].concat(plan.rooms.filter(r => r !== sr)) : plan.rooms;
  let best = null, bd = Infinity;
  if (!noOp) for (const r of order) for (const op of r.ops) { if (op.e >= nW(r)) continue; const g = wGeo(r, op.e), dx = m[0] - g.A[0],
    dy = m[1] - g.A[1], al = dx * g.ux + dy * g.uy, pe = dx * g.ox + dy * g.oy;
    let d = Math.abs(pe - g.t / 2) * s;
    /* 選到的門：門片掃過的那一塊也算門（拖門片就是拖門） */
    const dep = op.dt === 'double' ? op.w / 2 : op.dt ? 0 : op.w;
    if (d > 22 && dep && op.k === 'd' && psel && psel.k === 'op' && psel.oid === op.id && al >= op.at && al <= op.at + op.w && (op.out ?
      pe >= g.t && pe <= g.t + dep : pe <= 0 && pe >= -dep)) d = 21;
    if (d <= 22 && al >= op.at - 8 / s && al <= op.at + op.w + 8 / s && d < bd) { bd = d; best = { k: 'op', rid: r.id, oid: op.id }; } }
  if (best) return best;
  for (const r of order) { const n = nW(r), sg = psg(r); for (let i = 0; i < n; i++) { const g = wGeo(r, i, sg), h2 = g.t / 2;
      const [d0, t] = sdist(m, [g.A[0] + g.ox * h2, g.A[1] + g.oy * h2], [g.B[0] + g.ox * h2, g.B[1] + g.oy * h2]), d = d0 * s;
      if (d <= Math.max(14, g.t * s / 2 + 8) && d < bd) { bd = d; best = { k: 'wall', rid: r.id, i, ref: t < 0.5 ? 0 : 1, tap: Math.round(
        (t < 0.5 ? t : 1 - t) * g.L) }; } } }
  if (best) return best;
  const ins = plan.rooms.filter(r => r.closed && pin(m, r.pts)); if (!ins.length) return null;
  const r = ins.includes(sr) ? sr : ins.sort((a, b) => Math.abs(pA(a)) - Math.abs(pA(b)))[0]; return { k: 'room', rid: r.id }; }
/* 點到 r 的哪一面牆；沒有 -1 */
function pwallAt(r, p) { const s = pview.s, m = [(p.x - pview.ox) / s, (p.y - pview.oy) / s], sg = psg(r); let best = -1, bd = Infinity;
  for (let i = 0; i < nW(r); i++) { const g = wGeo(r, i, sg), h2 = g.t / 2, d = sdist(m, [g.A[0] + g.ox * h2, g.A[1] + g.oy * h2],
    [g.B[0] + g.ox * h2, g.B[1] + g.oy * h2])[0] * s;
    if (d <= Math.max(18, g.t * s / 2 + 12) && d < bd) { bd = d; best = i; } }
  return best; }
const pbusy = () => scPlacing != null || !!ppad || sheet.style.display === 'flex' || !!pstart || pnotePick || !!pnd;
function pcvDown(e) { pchipQ = null; if (pchip && pchip.id !== e.pointerId) { const d = pchip; pchip = null; pHand(d); } try {
  pcv.setPointerCapture(e.pointerId); } catch (er) {} const p = loc(e.clientX, e.clientY); ppts.set(e.pointerId, p); cancelAnimationFrame(panim);
  if (ppts.size === 1) { const D = plan.outlineDraft && plan.outlineDraft.pts, tail = D && D[D.length - 1], near = tail && Math.hypot(
    p.x - pview.ox - tail[0] * pview.s, p.y - pview.oy - tail[1] * pview.s) <= 40;
    if (ptrace || !pbusy() && (!plan.rooms.length || near)) return pOutlineBegin(p, e);
    PG = { t: 'tap', p0: p, v0: Object.assign({}, pview), hit: pbusy() ? null : phit(p) }; }
  else if (ppts.size === 2) pPinch(); }
pcv.addEventListener('pointerdown', pcvDown); pgridEl.addEventListener('pointerdown', pcvDown);  /* 平移、縮放中圖移開了：手指落在露出來的格線上也算畫布 */
/* 兩指：以兩指中間為準縮放＋平移；正在拖的東西停在原地 */
function pPinch() { const [a, b] = [...ppts.values()], ed = PG && PG.t !== 'tap' && PG.t !== 'pan' && PG.t !== 'pinch' && PG.t !==
  'trace' && PG.t !== 'tracewait'; if (PG && PG.t === 'trace') pask(true); if (ed) { const m = pEndEdit(PG);
  for (const r of plan.rooms) if (r.measure) pMeasureAfterEdit(r); psave(); psync(); if (m) toast(m[0], m[1]); }
  PG = { t: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: Object.assign({
    }, pview) }; if (ptrace) psync(); if (ed) pask(true); }  /* 只是平移變縮放：畫面不用重畫 */
/* 黃色數字上的手指交給畫布：一指＝平移，已經有一指在畫布上＝兩指縮放 */
function pHand(d, moved) { try { pcv.setPointerCapture(d.id); } catch (er) {} cancelAnimationFrame(panim); ppts.set(d.id, d.p);
  if (ppts.size === 1) { const r = moved && psel && psel.k === 'op' && /^o[awb]$/.test(d.qc || '') ? proom(psel.rid) : null, op = r &&
    r.ops.find(x => x.id === psel.oid);
    if (op) { ppush(); PG = { t: 'op', p0: d.p, v0: Object.assign({}, pview), r, op, at0: op.at, snap: true }; } else PG = {
      t: 'pan', p0: d.p, v0: Object.assign({}, pview) }; }
  else if (ppts.size === 2) pPinch(); }
function pfixAll() { for (const r of plan.rooms) pfixOps(r); }
/* 拖完（放開，或第二隻手指放下來改成縮放）：收尾，回傳 [提示, 要不要復原鍵]；什麼都沒變就不算一步 */
function pEndEdit(was) { let m;
  if (was.t === 'section') { if (pU.length && !scChanged(scGet(was.id), was.cut0)) { punpush(); return null; } scSyncPlan();
    slRefresh(); return [was.part === 'depth' ? '深度改好了。' : '剖面線移好了。', true]; }
  if (was.t === 'corner') m = pCornerDrop(was);
  else if (was.t === 'op') { const L = pLen(was.r, was.op.e); m = [`離兩邊的角 ${fmt(was.op.at)}、${fmt(L - was.op.at - was.op.w)}。`, true]; }
  else { const n = pfixOps(was.r); m = [n ? '移好了。牆太短，上面的門窗拿掉了。' : '移好了。', true]; }
  pfixAll(); if (m[1] && pU.length && pU[pU.length - 1].snap === JSON.stringify(plan)) { punpush(); return null; } return m; }
/* 放開轉角：疊到隔壁的角就併成一個角；牆會交叉、或折回去疊在一起，就退回原位 */
function pCornerDrop(was) { const r = was.r, i = was.i, n = r.pts.length, q = r.pts[i], back = msg => { r.pts[i] = was.q0;
  if (was.K) popsPut(r, was.K); punpush(); return [msg, false]; };
  const nb = [r.closed || i > 0 ? (i - 1 + n) % n : -1, r.closed || i < n - 1 ? (i + 1) % n : -1];
  if (nb.some(j => j >= 0 && Math.hypot(r.pts[j][0] - q[0], r.pts[j][1] - q[1]) <= 1)) {
    if (r.closed ? n <= 3 : n <= 2) return back('兩個角疊在一起了，沒有移。');
    const lost = pDelPtCore(r, i); if (pcross(r, -1)) { punpush(true); return ['這樣牆會交叉，沒有移。', false]; }
    if (psel && psel.rid === r.id) psel = pauto = { k: 'room', rid: r.id };
    return [lost ? '兩個角併成一個了。放不下的門窗拿掉了。' : '兩個角併成一個了。', true]; }
  if (pcross(r, i)) return back('這樣牆會交叉，沒有移。');
  const mv = was.K ? popsPut(r, was.K) : [], lost = pfixOps(r), ov = povAll(r);
  return [`移好了。${mv.length ? mv.join('，') + '。' : ''}${ov ? ov + '。' : ''}${lost ? '牆太短，上面的門窗拿掉了。' : ''}`, true]; }
/* 拖門窗：只能在左右兩個門窗中間滑，不會疊上去 */
function popLim(r, op, L) { let lo = 0, hi = L - op.w;
  for (const o of r.ops) { if (o === op || o.e !== op.e) continue; if (o.at + o.w / 2 <= op.at + op.w / 2) lo = Math.max(lo, o.at + o.w);
    else hi = Math.min(hi, o.at - op.w); }
  return lo <= hi ? [lo, hi] : [0, L - op.w]; }
/* 第 i 個角兩邊的牆（i < 0：每一面）有沒有跟同一間的牆交叉（不相鄰的兩面碰到，或相鄰兩面折回去疊在一起） */
function pcross(r, i) { const P = r.pts, n = nW(r), m = P.length, S = k => [P[k], P[(k + 1) % m]], mine = k => i < 0 || k === i || k === (
  i - 1 + m) % m;
  const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const on = (a, b, c) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <=
    Math.max(a[1], b[1]);
  const hit = (p1, p2, p3, p4) => { const d1 = o(p3, p4, p1), d2 = o(p3, p4, p2), d3 = o(p1, p2, p3), d4 = o(p1, p2, p4);
    return d1 * d2 < 0 && d3 * d4 < 0 || !d1 && on(p3, p4, p1) || !d2 && on(p3, p4, p2) || !d3 && on(p1, p2, p3) || !d4 && on(p1, p2, p4); };
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { if (!mine(a) && !mine(b)) continue; const [A0, A1] = S(a), [B0, B1] = S(
    b), adj = b === a + 1 || r.closed && a === 0 && b === n - 1;
    if (!adj) { if (hit(A0, A1, B0, B1)) return true; continue; }
    const [u0, u1] = b === a + 1 ? [A0, B1] : [B0, A1], v = b === a + 1 ? A1 : A0; /* 相鄰：共用 v；兩面的另一頭 u0、u1 */
    if (!o(u0, v, u1) && (u0[0] - v[0]) * (u1[0] - v[0]) + (u0[1] - v[1]) * (u1[1] - v[1]) > 0) return true; }
  return false; }
pcv.addEventListener('pointermove', e => { if (!ppts.has(e.pointerId) || !PG) return; const p = loc(e.clientX, e.clientY); ppts.set(e.pointerId, p);
  if (PG.t === 'trace') { const samples = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const sample of samples) { const q = loc(sample.clientX, sample.clientY); PG.stroke = pTraceMove(PG.stroke, [q.x, q.y], sample.timeStamp); }
    const last = samples[samples.length - 1]; if (!last || last.timeStamp !== e.timeStamp || last.clientX !== e.clientX ||
      last.clientY !== e.clientY) PG.stroke = pTraceMove(PG.stroke, [p.x, p.y], e.timeStamp);
    if (vUndo.disabled && pTracePoints(PG.stroke).length >= 2) psync(); pask(true); return; }
  if (PG.t === 'tracewait') return;
  if (PG.t === 'pinch') { if (ppts.size < 2) return; const [a, b] = [...ppts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), c = {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v = PG.v0;
    const s = clampN(v.s * d / PG.d0, 0.004, 1.5), wx = (PG.c0.x - v.ox) / v.s, wy = (PG.c0.y - v.oy) / v.s; pview = {
      s, ox: c.x - wx * s, oy: c.y - wy * s }; pask(false); return; }
  const dx = p.x - PG.p0.x, dy = p.y - PG.p0.y, h = PG.hit;
  if (PG.t === 'tap' && Math.hypot(dx, dy) > (h && h.k === 'corner' ? 10 : 8)) {
    const r = h && proom(h.rid);
    if (h && h.k === 'section') scDragBegin(PG, h);
    else if (h && h.k === 'corner' && psel && psel.rid === h.rid && !(r.measure && pMeasurePending(r))) { ppush(); PG.snap = true;
      Object.assign(PG, { t: 'corner', r, i: h.i, q0: r.pts[h.i].slice(), K: popsKeep(r) }); }
    else if (h && h.k === 'op' && psel && psel.k === 'op' && psel.oid === h.oid) { ppush(); PG.snap = true;
      const op = r.ops.find(x => x.id === h.oid); Object.assign(PG, { t: 'op', r, op, at0: op.at }); }
    else if (h && h.k === 'room' && psel && psel.k === 'room' && psel.rid === h.rid && psel !== pauto) { ppush(); PG.snap = true;
      Object.assign(PG, { t: 'room', r, p0s: r.pts.map(q => q.slice()), ws: pinWalls(r).map(W => [W, W.pts.map(q => q.slice())]) }); }
    else PG.t = 'pan'; }
  const s = pview.s;
  if (PG.t === 'section') { scDrag(PG, dx, dy); }
  else if (PG.t === 'pan') { pview = { s: PG.v0.s, ox: PG.v0.ox + dx, oy: PG.v0.oy + dy }; pask(false); }
  else if (PG.t === 'corner') { const r = PG.r, i = PG.i, n = r.pts.length; let x = r10(PG.q0[0] + dx / s), y = r10(PG.q0[1] + dy / s),
    lx = false, ly = false; PG.guides = [];
    const nb = [i > 0 || r.closed ? r.pts[(i - 1 + n) % n] : null, i < n - 1 || r.closed ? r.pts[(i + 1) % n] : null];
    for (const q of nb) if (q) { if (!lx && Math.abs(x - q[0]) * s <= 8) { x = q[0]; lx = true; } if (!ly && Math.abs(y - q[1]) * s <=
      8) { y = q[1]; ly = true; } }
    for (const R of plan.rooms) for (const q of R.pts) { if (q === r.pts[i]) continue;
      if (!lx && Math.abs(x - q[0]) * s <= 10) { x = q[0]; lx = true; PG.guides.push([pview.ox + x * s, 0, pview.ox + x * s, VH()]); }
      if (!ly && Math.abs(y - q[1]) * s <= 10) { y = q[1]; ly = true; PG.guides.push([0, pview.oy + y * s, W(), pview.oy + y * s]); } }
    /* 牆不能比上面的門窗窄：拖到那裡就停住；門窗跟著量的那個角 */
    r.pts[i] = [x, y]; PG.stop = pshort(r); if (PG.stop) { r.pts[i] = (PG.last || PG.q0).slice(); x = r.pts[i][0]; y = r.pts[i][1];
      } else PG.last = [x, y];
    popsPut(r, PG.K); const L = j => fmt(wGeo(r, j).L), parts = [];
    if (nb[0]) parts.push(L((i - 1 + n) % n)); if (nb[1]) parts.push(L(i)); if (PG.stop) parts.push(PG.stop.replace(/，.*$/, ''));
    PG.cross = [pview.ox + x * s, pview.oy + y * s]; PG.tip = { x: p.x, y: p.y < 90 ? p.y + 72 : p.y - 72, text: parts.join(' · ') }; pask(true); }
  else if (PG.t === 'op') { const g = wGeo(PG.r, PG.op.e), L = pLen(PG.r, PG.op.e), op = PG.op; if (!PG.lim) PG.lim = popLim(PG.r, op, L);
    op.at = clampN(r10(PG.at0 + (dx * g.ux + dy * g.uy) / s), PG.lim[0], PG.lim[1]);
    PG.tip = { x: p.x, y: p.y < 90 ? p.y + 72 : p.y - 72, text: `${fmt(op.at)} · ${fmt(L - op.at - op.w)}` }; pask(true); }
  else if (PG.t === 'room') { const r = PG.r; let mx = dx / s, my = dy / s; PG.guides = [];
    const faces = (R, ax) => { const out = []; for (let i = 0; i < nW(R); i++) { const g = wGeo(R, i); if (ax === 'x' ? Math.abs(g.ux) <
      1e-6 : Math.abs(g.uy) < 1e-6) { const v = ax === 'x' ? g.A[0] : g.A[1], n = ax === 'x' ? g.ox : g.oy; out.push(v, v + n * g.t);
      } } return out; };
    const tmp = Object.assign({}, r, { pts: PG.p0s });
    for (const ax of ['x', 'y']) { const mine = faces(tmp, ax), d0 = ax === 'x' ? mx : my; let best = null;
      for (const R of plan.rooms) if (R !== r) for (const f of faces(R, ax)) for (const a of mine) { const d = f - (a + d0);
        if (Math.abs(d) * s <= 16 && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, f }; }
      if (best) { if (ax === 'x') { mx += best.d; PG.guides.push([pview.ox + best.f * s, 0, pview.ox + best.f * s, VH()]); } else {
        my += best.d; PG.guides.push([0, pview.oy + best.f * s, W(), pview.oy + best.f * s]); } }
      else if (ax === 'x') mx = r10(mx); else my = r10(my); }
    r.pts = PG.p0s.map(q => [rr(q[0] + mx), rr(q[1] + my)]); for (const [W, P0] of PG.ws) W.pts = P0.map(q => [rr(q[0] + mx), rr(q[1] +
      my)]); pask(true); } });
const pupH = e => { if (!ppts.has(e.pointerId)) return; const p = ppts.get(e.pointerId); ppts.delete(e.pointerId); const was = PG;
  if (ppts.size === 0) PG = null; else { if (was && was.t === 'pinch') PG = { t: 'pan', p0: [...ppts.values()][0], v0: Object.assign({
    }, pview) }; return; }
  if (!was) return;
  if (e.type === 'pointercancel') { if (was.snap) punpush(true); prender(); if (ptrace) psync(); return; }
  if (was.t !== 'tap') pup = Date.now();
  if (was.t === 'trace') { const q = loc(e.clientX, e.clientY); was.stroke = pTraceMove(was.stroke, [q.x, q.y], e.timeStamp);
    return pOutlineFinish(false, was, [q.x, q.y]); }
  if (was.t === 'tracewait') return;
  if (was.t === 'pan' || was.t === 'pinch') { const t = pclamp(Object.assign({}, pview)); if (Math.abs(t.ox - pview.ox) > 0.5 || Math.abs(
    t.oy - pview.oy) > 0.5) pgo(t, true); else prender(); return; }
  if (was.t === 'section' || was.t === 'corner' || was.t === 'room' || was.t === 'op') { const m = pEndEdit(was);
    return m ? pdone(m[0], m[1]) : pdone(null); }
  if (was.t !== 'tap') return;
  if (scPlacing != null) return scPlace(p);
  if (pstart) return pickStart(p);
  if (pnotePick) return pNotePlace(p);
  /* 重打一面：點牆也算；點別處就提醒 */
  if (pgap && pgap.redo) { const r = pgapRoom(), i = r ? pwallAt(r, p) : -1; if (i >= 0) return pChip('w:' + i);
    if (r) shake('點要重打的那面牆（或它的數字），或按「取消」'); return; }
  if (ppad && ppad.mode === 'measure') { const r = pMeasureRoom(), i = r ? pwallAt(r, p) : -1; if (i >= 0) pMeasureSelect(i); return; }
  if (pbusy()) return;
  const now = Date.now(), h = was.hit, dbl = now - ptap < 320 && ptapP && Math.hypot(p.x - ptapP.x, p.y - ptapP.y) < 24;
  ptap = dbl ? 0 : now; ptapP = p;
  if (dbl) { if (!h) { psel = null; psync(); } return pfitAll(true); }  /* 連點兩下：在哪裡都是「看全部」（跟剖面一樣），點在房間裡也是 */
  if (h) { const R = proom(h.rid); if (R && R.measure && pMeasurePending(R)) return pMeasureOpen(R, h.k === 'wall' || h.k === 'corner' ?
    h.i : undefined); psel = h; prender(); psync(); if (!pzoomSel()) preveal(); }
  else if (psel) { psel = null; prender(); psync(); } };
pcv.addEventListener('pointerup', pupH); pcv.addEventListener('pointercancel', pupH);
/* 畫布本身也算「可以點」：Android（LINE）的瀏覽器點擊時會把手指吸到附近的按鈕上，點牆卻打開了旁邊的長度 */
pcv.addEventListener('click', () => {});
pcv.addEventListener('wheel', e => { e.preventDefault(); const p = loc(e.clientX, e.clientY), s = clampN(pview.s * Math.exp(-e.deltaY *
  0.0015), 0.004, 1.5), wx = (p.x - pview.ox) / pview.s, wy = (p.y - pview.oy) / pview.s;
  cancelAnimationFrame(panim); pview = { s, ox: p.x - wx * s, oy: p.y - wy * s }; prender(); clearTimeout(pwheelT);
    pwheelT = setTimeout(() => pgo(pclamp(Object.assign({}, pview)), true), 350); }, { passive: false });
/* 從黃色數字上開始拖：超過 8px 就交給畫布（平移），不算點 */
/* 只有「手指按下去就在這顆數字上」才算點它：點選房間、牆、門時，放開後才長出來的數字會吃到瀏覽器補發的 click，不能因此打開鍵盤 */
pov.addEventListener('pointerdown', e => { const c = e.target.closest('[data-qc]'); pchipQ = c ? c.dataset.qc : null; if (!c) return;
  const d = { id: e.pointerId, p: loc(e.clientX, e.clientY), qc: c.dataset.qc };
  /* 兩隻手指都按在數字上：兩隻都交給畫布（縮放），不是後面那隻蓋掉前面那隻 */
  if (pchip && pchip.id !== e.pointerId) { const d0 = pchip; pchip = null; pchipQ = null; pup = Date.now(); pHand(d0); pHand(d); return; }
  if (ppts.size) { pup = Date.now(); pHand(d); } else pchip = d; });
addEventListener('pointermove', e => { if (!pchip || e.pointerId !== pchip.id) return; const q = loc(e.clientX, e.clientY);
  if (Math.hypot(q.x - pchip.p.x, q.y - pchip.p.y) <= (/^o[awb]$/.test(pchip.qc) ? 10 : 8)) return;
  const d = pchip; pchip = null; pHand(d, true); });
const pchipUp = e => { if (pchip && e.pointerId === pchip.id) pchip = null; }; addEventListener('pointerup', pchipUp);
  addEventListener('pointercancel', pchipUp);
pov.addEventListener('click', e => { const c = e.target.closest('[data-qc]'), a = e.target.closest('[data-qa]'), q = pchipQ;
  pchipQ = null; if (Date.now() - pup < 400) return;
  if (c) { if (c.dataset.qc === q || e.detail === 0) { const p = e.detail === 0 ? null : loc(e.clientX, e.clientY);
      pChip(p && c.classList.contains('pl-dim-num') ? pDimPickNumber(p, c.dataset.qc) : p && c.classList.contains('pl-dim-hit') ?
        pDimPickLine(p, c.dataset.qc) : c.dataset.qc); }
  } else if (a) pAct(a.dataset.qa); });

/* GZ-MOBILE:END plan-gestures */
