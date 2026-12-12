/* GZ-MOBILE:START plan-camera — 平面視角與可見範圍 */
/* ---------- 畫面：平移、縮放、看全部 ---------- */
/* 看得到的畫布：鍵盤或抽屜蓋住的地方不算 */
function pvis() { const ls = LS(); let x1 = W(), y1 = VH();
  if (ppad) { if (ls) x1 = app.clientWidth - padEl.offsetWidth; else y1 = app.clientHeight - padEl.offsetHeight; }
  return { x0: 0, y0: 0, x1, y1 }; }
/* 放圖時下面要留多少：左下角有比例尺和合計那一條（鍵盤開著時沒有），圖不要放到它們底下 */
function pinB() { if (ppad || !plan.rooms.length) return 24; const sm = pov.querySelector('.pl-sum'); let sh = sm ? sm.offsetHeight : 0;
  if (!sm) { const ST = pstats(plan.rooms); if (ST.n >= 2 || ST.open.length || ST.pending.length || ST.xn || ST.warn.length) sh = 27; }
  return 8 + (sh ? sh + 6 : 0) + 15 + 10; }
function pfitBox(b, animate, cap, xl) { const v = pvis(), i = { t: 56, b: pinB(), l: 24 + (xl || 0) + gutL(), r: 24 + gutR() }, aw =
  v.x1 - v.x0 - i.l - i.r, ah = v.y1 - v.y0 - i.t - i.b;
  const sr = psel && proom(psel.rid); if (sr) { const z = pDimViewport(); z.x0 += xl || 0; return pgo(pDimFitView(sr, pview, z, cap ||
    0.5, b), animate); }
  const s = clampN(Math.min(aw / (b.x1 - b.x0), ah / (b.y1 - b.y0)), 0.004, cap || 0.5);
  pgo(pkeep({ s, ox: v.x0 + i.l + (aw - (b.x1 - b.x0) * s) / 2 - b.x0 * s, oy: v.y0 + i.t + (ah - (b.y1 - b.y0) * s) / 2 - b.y0 * s }), animate); }
/* 鍵盤開著的時候轉了手機：回到原本的畫面已經不對了，改成把選到的房間放到畫面中間（太大就拉遠） */
function pcenterSel() { const r = psel && proom(psel.rid); if (!r) return pclamp(Object.assign({}, pview)); const b = pbox([r]), v = pvis(
  ), i = { t: 56, b: pinB(), l: 24 + gutL(), r: 24 + gutR() }, aw = v.x1 - v.x0 - i.l - i.r, ah = v.y1 - v.y0 - i.t - i.b;
  const s = Math.max(0.004, Math.min(pview.s, aw / (b.x1 - b.x0), ah / (b.y1 - b.y0))); return pkeep({ s, ox: v.x0 + i.l + aw / 2 - (
    b.x0 + b.x1) / 2 * s, oy: v.y0 + i.t + ah / 2 - (b.y0 + b.y1) / 2 * s }); }
/* 看全部：左邊多留一點，放得下整張圖的總深 */
const pfitAll = animate => plan.outlineDraft ? pOutlineFit(animate) : pfitBox(pbox(plan.rooms), animate, 0, plan.rooms.some(r => r.closed) ? 16 : 0);
/* 平移不會把整張圖推出畫面：至少留 80px 看得到 */
function pclamp(v) { const P = plan.outlineDraft && plan.outlineDraft.pts, rs = P ? plan.rooms.concat([{ pts: P, t: [], closed: false,
  ops: [] }]) : plan.rooms;
  const b = pbox(rs), z = pvis(), m = 80, X0 = v.ox + b.x0 * v.s, X1 = v.ox + b.x1 * v.s, Y0 = v.oy + b.y0 * v.s, Y1 = v.oy + b.y1 * v.s;
  if (X1 < z.x0 + m) v.ox += z.x0 + m - X1; else if (X0 > z.x1 - m) v.ox -= X0 - (z.x1 - m);
  if (Y1 < z.y0 + m) v.oy += z.y0 + m - Y1; else if (Y0 > z.y1 - m) v.oy -= Y0 - (z.y1 - m);
  return v; }
function pgo(t, animate, ms) { cancelAnimationFrame(panim);
  if (animate === false || reduced()) { pview = t; prender(); return; }
  const f = Object.assign({}, pview), t0 = performance.now(), T = ms || 220;
  const step = now => { const p = clampN((now - t0) / T, 0, 1), e = 1 - Math.pow(1 - p, 3);
    pview = { s: f.s + (t.s - f.s) * e, ox: f.ox + (t.ox - f.ox) * e, oy: f.oy + (t.oy - f.oy) * e }; prender();
      if (p < 1) panim = requestAnimationFrame(step); };
  panim = requestAnimationFrame(step); }
/* 點到很小的房間（裡面不到 170px，例如看全部時的浴室）：放大到看得清楚、黃色數字點得到 */
function pzoomSel() { const r = psel && proom(psel.rid); if (!r || !r.closed) return false; const s = pview.s, xs = r.pts.map(q => q[0]),
  ys = r.pts.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), wm = x1 - x0, hm = y1 - y0, T = Math.max(0, ...r.t);
  if (Math.min(wm, hm) * s >= 170 || !wm || !hm) return false;
  const v = pvis(), i = { t: 56, b: pinB(), l: 24 + gutL(), r: 24 + gutR() }, aw = v.x1 - v.x0 - i.l - i.r, ah = v.y1 - v.y0 - i.t - i.b;
  const ns = Math.min(220 / Math.min(wm, hm), (aw - 60) / (wm + 2 * T), (ah - 60) / (hm + 2 * T), 0.5); if (ns <= s * 1.05) return false;
  pgo(pkeep({ s: ns, ox: v.x0 + i.l + aw / 2 - (x0 + x1) / 2 * ns, oy: v.y0 + i.t + ah / 2 - (y0 + y1) / 2 * ns }), true); return true; }
/* 畫牆時：筆和剛畫的那面牆跑出看得到的地方，就拉遠或移過去（只拉遠，不拉近） */
function pfollow(animate) { const pen = ppen(); if (!pen) return; const v = pvis(), m = 40, s = pview.s, r = pdraw != null ? proom(pdraw) : null;
  const inside = q => { const x = pview.ox + q[0] * s, y = pview.oy + q[1] * s; return x >= v.x0 + m && x <= v.x1 - m && y >= v.y0 + m &&
    y <= v.y1 - m; };
  const chk = r && r.pts.length > 1 ? (ppad && ppad.head ? r.pts.slice(0, 2) : r.pts.slice(-2)) : [pen]; if (chk.every(inside)) return;
  const P = (r ? r.pts : []).concat([pen]); let x0 = Math.min(...P.map(q => q[0])) - 1200, x1 = Math.max(...P.map(q => q[0])) + 1200, y0 =
    Math.min(...P.map(q => q[1])) - 1200, y1 = Math.max(...P.map(q => q[1])) + 1200;
  const ns = Math.max(0.004, Math.min(s, (v.x1 - v.x0 - 2 * m) / (x1 - x0), (v.y1 - v.y0 - 2 * m) / (y1 - y0)));
  pgo({ s: ns, ox: (v.x0 + v.x1) / 2 - (x0 + x1) / 2 * ns, oy: (v.y0 + v.y1) / 2 - (y0 + y1) / 2 * ns }, animate, 200); }
/* 抽屜（數字鍵盤）打開時，正在改的地方移到抽屜外面看得到的地方；回傳原本的畫面，取消時移回去 */
/* 記在抽屜上（開別的抽屜就不見）：抽屜開著時轉了手機，再移一次 */
function plift(q, ring) { const back = Object.assign({}, pview), X = pview.ox + q[0] * pview.s, Y = pview.oy + q[1] * pview.s, sh =
  sheet.firstElementChild; let dx = 0, dy = 0;
  if (sh) { sh._pq = q; sh._ring = ring; }
  /* 兩面牆長每一步都對準當前的兩端。箭頭向外留 46px，黃圈留 18px。 */
  if (ring) {
    const w = LS() ? app.clientWidth - sheet.offsetWidth : W(), h = LS() ? VH() : app.clientHeight - sheet.offsetHeight;
    const top = toastEl.style.display === 'flex' ? toastEl.offsetTop + toastEl.offsetHeight : 0;
    const ux = q[0] - ring[0], uy = q[1] - ring[1], d = Math.hypot(ux, uy) || 1;
    const ax = ux / d * 46, ay = uy / d * 46;
    const s = Math.max(.004, Math.min(.5, (w - 34 - Math.abs(ax)) / (Math.abs(ux) || 1), (h - top - 34 - Math.abs(ay)) / (Math.abs(uy) || 1)));
    pgo({ s, ox: (w - (q[0] + ring[0]) * s - ax + Math.sign(ax) * 8) / 2,
      oy: (top + h - 6 - (q[1] + ring[1]) * s - ay + Math.sign(ay) * 8) / 2 }, true);
    return back; }
  if (LS()) { const vis = app.clientWidth - sheet.offsetWidth; if (!(X < vis - 64 && X > 24)) dx = vis * 0.5 - X;
    if (Y < 56 || Y > VH() - 40) dy = VH() * 0.5 - Y; }
  else { const vis = app.clientHeight - sheet.offsetHeight, top = toastEl.style.display === 'flex' ? toastEl.offsetTop +
    toastEl.offsetHeight + 40 : 72;  /* 上面 72 是吐司那一條；吐司還在（帶復原）就再往下，連牆外的黃色數字都不被蓋到 */
    if (!(Y < vis - 64 && Y > top)) dy = Math.max(top, vis * 0.55) - Y; if (X < 24 || X > W() - 24) dx = W() * 0.5 - X; }
  if (!dx && !dy) return null; pgo({ s: pview.s, ox: pview.ox + dx, oy: pview.oy + dy }, true); return back; }
function pRelayout() { const w = W(), h = VH(); if (pgap) pgapKb(pgapFit()); else padRows(); if (w === pw && h === ph) return prender();
  placeBall(false); if (menuOpen()) closeMenu();
  if (pw) { const cx = (pw / 2 - pview.ox) / pview.s, cy = (ph / 2 - pview.oy) / pview.s; pview = pclamp({
    s: pview.s, ox: w / 2 - cx * pview.s, oy: h / 2 - cy * pview.s }); }
  pw = w; ph = h; const sh = sheet.style.display === 'flex' && sheet.firstElementChild;
  if (psel && !sh) pview = pkeep(pview); if (ppad) { if (ppad.mode === 'measure') pMeasureFit(false); else pfollow(false); } prender();
  if (sh && sh._scid && scGet(sh._scid)) scFit(scGet(sh._scid), false); else if (sh && sh._pq && psel) plift(sh._pq, sh._ring);
    if (pstart) pfitAbove(plan.rooms, false); else if (pgap && proom(pgap.rid)) pfitAbove([proom(pgap.rid)], false); }

/* GZ-MOBILE:END plan-camera */
