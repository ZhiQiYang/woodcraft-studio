/* GZ-MOBILE:START plan-geometry — 牆、門窗與房間幾何 */
/* ---------- 幾何 ---------- */
/* 點是牆的內面轉角（室內淨尺寸），mm，y 往下。牆 i＝pts[i]→pts[i+1]；圍起來的最後一面是 pts[n-1]→pts[0]。牆往外長 */
const nW = r => r.closed ? r.pts.length : Math.max(0, r.pts.length - 1);
function pA(r) { const p = r.pts, n = p.length; let a = 0; for (let i = 0; i < n; i++) { const q = p[i], w = p[(i + 1) % n];
  a += q[0] * w[1] - w[0] * q[1]; } return a / 2; }
/* 隔間牆（kind:'wall'）：不是房間，永遠不圍起來、不算間數和合計，可以開門窗。pts 是量的那條線；
   side：c 線在牆的中心（預設），l / r 牆往線的一邊長（照點的順序算；反過來接著畫就對調，所以跟畫的方向無關） */
const pisW = r => !!r && r.kind === 'wall';
const psg = r => pisW(r) ? (r.side === 'r' ? 1 : -1) : pA(r) < 0 ? -1 : 1;
/* g.A、g.B：牆的內面（隔間牆線在中心時，是從線往外退半個牆厚的那一面）；牆往 (ox, oy) 長 t */
function wGeo(r, i, sg) { const A0 = r.pts[i], B0 = r.pts[(i + 1) % r.pts.length], dx = B0[0] - A0[0], dy = B0[1] - A0[1], L = Math.hypot(
  dx, dy), d = L || 1, ux = dx / d, uy = dy / d;
  if (!sg) sg = psg(r); const ox = sg * uy, oy = -sg * ux, t = r.t[i] || 0; let A = A0, B = B0;
  if (pisW(r) && r.side !== 'l' && r.side !== 'r' && t) { const h = t / 2; A = [A0[0] - ox * h, A0[1] - oy * h];
    B = [B0[0] - ox * h, B0[1] - oy * h]; }
  return { A, B, L, ux, uy, ox, oy, t }; }
/* 牆的外面：相鄰兩面牆的外面線交在一起（斜接）；太尖就切平 */
function pOutline(r) { const n = nW(r), sg = psg(r), G = [], S = [], E = [], IA = [], IB = [], extra = [];
  for (let i = 0; i < n; i++) { const g = wGeo(r, i, sg); G.push(g); S.push([g.A[0] + g.ox * g.t, g.A[1] + g.oy * g.t]);
    E.push([g.B[0] + g.ox * g.t, g.B[1] + g.oy * g.t]); IA.push(g.A); IB.push(g.B); }
  const m = r.closed ? n : n - 1, mid = pisW(r) && r.side !== 'l' && r.side !== 'r';
  const meet = (P, a, Q, b) => { const c = a.ux * b.uy - a.uy * b.ux, dx = Q[0] - P[0], dy = Q[1] - P[1], t = (dx * b.uy - dy * b.ux) / c;
    return [P[0] + a.ux * t, P[1] + a.uy * t]; };
  for (let k = 0; k < m; k++) { const a = G[k], j = (k + 1) % n, b = G[j], c = a.ux * b.uy - a.uy * b.ux;
    if (Math.abs(c) < 1e-9 || !a.L || !b.L) continue;
    const M = meet(E[k], a, S[j], b);
    /* 隔間牆線在中心：轉角裡面那一側也接起來（量的線在中間，兩邊都退了半個牆厚） */
    if (mid) { const I = meet(IB[k], a, IA[j], b); if (Math.hypot(I[0] - r.pts[j][0], I[1] - r.pts[j][1]) <= 4 * Math.max(a.t, b.t) + 1) {
      IB[k] = I; IA[j] = I; } }
    if (Math.hypot(M[0] - b.A[0], M[1] - b.A[1]) > 4 * Math.max(a.t, b.t) + 1) { extra.push([b.A, E[k], S[j]]); continue; }
    E[k] = M; S[j] = M; }
  return { G, S, E, IA, IB, extra }; }
function pin(q, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j];
  if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < (b[0] - a[0]) * (q[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function sdist(q, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy; const t = l2 ? clampN(((q[0] - a[0]) * dx + (
  q[1] - a[1]) * dy) / l2, 0, 1) : 0;
  return [Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy), t]; }
const pArea = a => `${r2(a / 1e6 / PING).toFixed(2)} 坪 · ${r2(a / 1e6).toFixed(2)} m²`;
/* 房間名字寫在哪：面積的重心；重心在房間外面（L 形）就放在那一高度最長的那一段中間 */
function plabel(r) { const P = r.pts, n = P.length; let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]; a += c; cx += (p[0] + q[0]) * c;
    cy += (p[1] + q[1]) * c; }
  if (!a) return [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n];
  cx /= 3 * a; cy /= 3 * a; if (pin([cx, cy], P)) return [cx, cy];
  const xs = []; for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; if ((p[1] > cy) !== (q[1] > cy)) xs.push(p[0] + (cy -
    p[1]) * (q[0] - p[0]) / (q[1] - p[1])); }
  xs.sort((m, k) => m - k); let best = null; for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] -
    best[0]) best = [xs[i], xs[i + 1]];
  return best ? [(best[0] + best[1]) / 2, cy] : [cx, cy]; }
/* 凸的房間（沒有凹進來的角） */
function pconvex(r) { const P = r.pts, n = P.length, sg = Math.sign(pA(r)); for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n],
  b = P[i], c = P[(i + 1) % n];
  if (Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) === -sg) return false; } return true; }
/* 中心 c、半寬 hw、半高 hh 的框，放大幾倍會碰到線段（segs：[x0,y0,x1,y1]）。框跟線段的距離用「框的比例」量：max(|dx|/hw, |dy|/hh) */
function pboxK(c, hw, hh, segs) { let k = Infinity; const cx = c[0], cy = c[1];  /* 這個每一格會叫上萬次：不建陣列、不建函式（算法跟以前一樣） */
  for (let i = 0; i < segs.length; i++) { const q = segs[i], a = (q[0] - cx) / hw, b = (q[2] - q[0]) / hw, e = (q[1] - cy) / hh, d = (
    q[3] - q[1]) / hh;
    let m = Math.min(Math.max(Math.abs(a), Math.abs(e)), Math.max(Math.abs(a + b), Math.abs(e + d))), t, v;
    if (b) { t = -a / b; if (t > 0 && t < 1) { v = Math.max(Math.abs(a + b * t), Math.abs(e + d * t)); if (v < m) m = v; } }
    if (d) { t = -e / d; if (t > 0 && t < 1) { v = Math.max(Math.abs(a + b * t), Math.abs(e + d * t)); if (v < m) m = v; } }
    if (b - d) { t = (e - a) / (b - d); if (t > 0 && t < 1) { v = Math.max(Math.abs(a + b * t), Math.abs(e + d * t)); if (v < m) m = v; } }
    if (b + d) { t = -(a + e) / (b + d); if (t > 0 && t < 1) { v = Math.max(Math.abs(a + b * t), Math.abs(e + d * t)); if (v < m) m = v; } }
    if (m < k) k = m; }
  return k; }
const psegs = P => P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p[0], p[1], q[0], q[1]]; });
/* 寬 w、高 h（px）的房名框放在房間裡哪裡最寬敞：先看重心那一點，不夠好就在房間裡找（格子點再慢慢逼近）。
   ob：還要躲開的東西（mm 線段）。回傳 { c：中心（mm），fit：放不放得下 }
   找過的位置記起來：房間的點、框的長寬比、要躲的東西（四捨五入到 mm）都一樣就直接用（平移時這些都不變）
   手指還在縮放（pQuick）：先試上一次找到的位置，還放得下就先用它；手指放開再好好找一次 */
const plabC = new Map(), plabL = new Map(); let plabH = 0, plabM = 0, plabQ = 0, pQuick = false;
function plabelAt(r, w, h, s, ob) { const P = r.pts, asp = Math.round(w / h * 100) / 100, segs = ob ? psegs(P).concat(ob) : psegs(P), ev =
  c => pin(c, P) ? pboxK(c, asp, 1, segs) : -1;
  const kp = JSON.stringify(P) + '|' + asp + '|', key = kp + (ob ? ob.map(q => Math.round(q[0]) + ',' + Math.round(q[1]) + ',' +
    Math.round(q[2]) + ',' + Math.round(q[3])).join(';') : '-'); let c = plabC.get(key);
  if (!c && pQuick && ob) { const q = plabL.get(kp + segs.length); if (q && ev(q) * s >= h / 2) { plabQ++; return { c: q, fit: true }; } }
  if (c) plabH++; else { plabM++; const c0 = plabel(r), k0 = ev(c0), xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs),
    x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), G = 12;
    let best = c0, bk = k0; for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const q = [x0 + (i + 0.5) * (x1 - x0) / G, y0 + (j +
      0.5) * (y1 - y0) / G], k = ev(q); if (k > bk) { bk = k; best = q; } }
    let st = Math.max(x1 - x0, y1 - y0) / G / 2;
    for (let it = 0; it < 40 && st > 2; it++) { let mv = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1],
      [-1, 1], [-1, -1]]) { const q = [best[0] + dx * st, best[1] + dy * st], k = ev(q); if (k > bk + 1e-9) { bk = k; best = q; mv = true;
      } } if (!mv) st /= 2; }
    c = k0 >= 0.85 * bk ? c0 : best; if (plabC.size > 800) plabC.clear(); plabC.set(key, c); }
  if (ob) { if (plabL.size > 800) plabL.clear(); plabL.set(kp + segs.length, c); }
  return { c, fit: ev(c) * s >= h / 2 }; }
/* 要躲開的東西變成 mm 線段：選到的房間的黃色數字（轉了角度的長方形）、沒選到的房間的尺寸（外框） */
function pobsChips(C, v) { const out = []; for (const c of C) { const a = c.a * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), hw =
  c.w / 2, hh = 11;
    const Q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([p, q]) => [(c.x + p * ux - q * uy - v.ox) / v.s, (c.y + p * uy + q * ux -
      v.oy) / v.s]); out.push(...psegs(Q)); } return out; }
function pobsBoxes(B, v) { const out = []; for (const d of B) { const cx = d.wx != null ? d.wx : (d.x - v.ox) / v.s, cy = d.wy != null ?
  d.wy : (d.y - v.oy) / v.s, x0 = cx - d.hw / v.s, x1 = cx + d.hw / v.s, y0 = cy - d.hh / v.s, y1 = cy + d.hh / v.s;
    out.push(...psegs([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])); } return out; }
/* 差一點點才正（1.2 度以內）卻歪了 3mm 以上：多半是哪一面打錯了 */
function pskew(g) { if (!g.L) return 0; const ang = Math.atan2(g.B[1] - g.A[1], g.B[0] - g.A[0]), q = Math.PI / 4, d = ang - Math.round(
  ang / q) * q, e = g.L * Math.abs(Math.sin(d));
  return Math.abs(d) <= 1.2 * Math.PI / 180 && e >= 3 ? Math.round(e) : 0; }
/* 座標到 0.1 mm（斜 45 度的牆打 1200 就是 1,200）；牆長一律四捨五入到 1 mm：黃色數字、門窗的三段、檢查都用這一個 */
const rr = v => Math.round(v * 10) / 10;
const pLen = (r, i) => Math.round(wGeo(r, i).L);
const pax = g => Math.abs(g.ux) < 1e-4 || Math.abs(g.uy) < 1e-4;  /* 橫的或直的牆 */
const pallAx = r => { for (let i = 0; i < nW(r); i++) { const g = wGeo(r, i); if (g.L && !pax(g)) return false; } return true; };
const pnm = op => op.k === 'd' ? '門' : '窗';
/* 門的種類：op.k 一直是 'd'（2.1.0 也讀得懂），op.dt：沒有＝單開、slide 拉門、double 雙開、open 門洞（沒有門片）。
   高度（可有可無）：op.h 門高／窗高、op.sill 窗台高（地板到窗下緣），都是 mm */
const PDT = { slide: '拉門', double: '雙開', open: '門洞' }, pdtName = op => PDT[op.dt] || '單開';
const pnmOp = op => op.k === 'd' ? (op.dt === 'slide' ? '拉門' : op.dt === 'open' ? '門洞' : '門') : '窗';
const phgt = op => [op.h ? `H${fmt(op.h)}` : '', op.k === 'w' && op.sill != null ? `台 ${fmt(op.sill)}` : ''].filter(Boolean).join(' · ');
function pWallAt(g) { return (d, n) => [g.A[0] + g.ux * d + g.ox * n, g.A[1] + g.uy * d + g.oy * n]; }
/* 門的符號（mm）：leaf 門片（線段）、arcs 門片掃過的弧（圓心 c、半徑 r、從 a 畫到 b）、arrow 拉門往哪邊收。畫面和傳出去的圖都用這個 */
function pdoor(g, op) { const T = g.t, w = op.w, a0 = op.at, a1 = op.at + w, at = pWallAt(g);
  const base = op.out ? T : 0, nn = op.out ? 1 : -1, o = { leaf: [], arcs: [], arrow: null };
  const swing = (h, f, r) => { const H = at(h, base), F = at(f, base), Tp = [H[0] + g.ox * nn * r, H[1] + g.oy * nn * r];
    o.leaf.push([H, Tp]); o.arcs.push({ c: H, r, a: Tp, b: F }); };
  if (op.dt === 'open') return o;
  if (op.dt === 'double') { swing(a0, a0 + w / 2, w / 2); swing(a1, a1 - w / 2, w / 2); return o; }
  if (op.dt === 'slide') { const dl = T ? (op.out ? T * 0.72 : T * 0.28) : nn * 30, m = (a0 + a1) / 2, sd = op.hinge ? 1 : -1, off =
    base + nn * Math.min(w * 0.22, 260);
    o.leaf.push([at(a0, dl), at(a1, dl)]); o.arrow = [at(m - sd * w * 0.18, off), at(m + sd * w * 0.36, off)]; return o; }
  swing(op.hinge ? a1 : a0, op.hinge ? a0 : a1, w); return o; }
/* 畫面與分享圖共用門窗輪廓。bleed 是挖牆時兩側多留的 mm，P 轉成各自的畫布座標。 */
function* pOpenings(rooms, bleed, P) {
  for (const { r, O } of rooms) for (const op of r.ops) {
    const g = O.G[op.e]; if (!g) continue;
    const at = pWallAt(g), t = g.t, span = n => [P(at(op.at, n)), P(at(op.at + op.w, n))];
    const cut = t && [...span(-bleed), ...span(t + bleed).reverse()], door = op.k === 'd' && pdoor(g, op);
    const inside = span(0), outside = span(t);
    yield { op, cut, jambs: [[inside[0], outside[0]], [inside[1], outside[1]]], dashed: door && op.dt === 'open',
      door, frame: [inside, outside], glass: !door && span(t / 2) };
  }
}
function pArrowHead(A, B, max) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, h = Math.min(max, L / 2), x = dx / L * h, y = dy / L * h;
  return [[B[0] - x - y * 0.7, B[1] - y + x * 0.7], B, [B[0] - x + y * 0.7, B[1] - y - x * 0.7]];
}
function pArcSweep(c, A, B) { return (A[0] - c[0]) * (B[1] - c[1]) > (A[1] - c[1]) * (B[0] - c[0]); }
function pArcPoints(c, A, B, r, k = 1) {
  const mx = (A[0] + B[0]) / 2 - c[0], my = (A[1] + B[1]) / 2 - c[1], ml = Math.hypot(mx, my) || 1;
  return [c, A, B, [c[0] + mx / ml * r * k, c[1] + my / ml * r * k]];
}
/* 門畫出來佔的點（算外框用） */
function pdoorPts(g, op) { const D = pdoor(g, op), out = [];
  for (const a of D.arcs) out.push(...pArcPoints(a.c, a.a, a.b, a.r));
  for (const q of D.leaf) out.push(q[0], q[1]); if (D.arrow) out.push(D.arrow[0], D.arrow[1]); return out; }
/* 四個點的一塊切成幾段外框（斜牆不會變一個大框） */
function pquadBoxes(Q, m) { const L = Math.max(Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), Math.hypot(Q[2][0] - Q[3][0], Q[2][1] -
  Q[3][1])), n = Math.max(1, Math.min(40, Math.ceil(L / 30))), out = [];
  const lp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, P = [lp(Q[0], Q[1], t0), lp(Q[0], Q[1], t1), lp(Q[3], Q[2], t1), lp(
    Q[3], Q[2], t0)], b = pbb(P); out.push([b[0] - m, b[1] - m, b[2] + m, b[3] + m]); }
  return out; }
/* 門窗離「量的那個角」多遠（ref=1 從牆尾那個角量）：改形狀之前記下來 */
function popsKeep(r) { return r.ops.map(op => ({ op, gap: op.e < nW(r) ? (op.ref ? pLen(r, op.e) - op.at - op.w : op.at) : 0 })); }
/* 改完照同一個角放回去；放不下（牆變短）才往回推，回傳說明（門離角從 300 變成 0） */
function popsPut(r, K) { const msg = [];
  for (const { op, gap } of K) { if (!r.ops.includes(op) || op.e >= nW(r)) continue; const L = pLen(r, op.e); if (op.w > L) continue;
    const g = clampN(gap, 0, L - op.w); op.at = op.ref ? L - g - op.w : g; if (Math.abs(g - gap) >= 0.5) msg.push(`${pnm(op)}離角從 ${fmt(
      gap)} 變成 ${fmt(g)}`); }
  return msg; }
/* 同一面牆上跟別的門窗疊到：回傳 [疊到的那個, 疊了幾 mm]（not：不算這一個） */
function poverlap(r, e, at, w, not) { let best = null;
  for (const o of r.ops) { if (o === not || o.e !== e) continue; const d = Math.min(at + w, o.at + o.w) - Math.max(at, o.at);
    if (d >= 0.5 && (!best || d > best[1])) best = [o, d]; }
  return best; }
const povMsg = ov => `跟另一個${pnm(ov[0])}疊到了 ${fmt(ov[1])} mm`;
function povAll(r) { for (const op of r.ops) { const ov = poverlap(r, op.e, op.at, op.w, op); if (ov) return povMsg(ov); } return ''; }
/* 每面牆都要放得下上面的門窗（寬加起來）：放不下就說是哪個 */
function pshort(r, i0) { for (let j = 0; j < nW(r); j++) { const os = r.ops.filter(o => o.e === j); if (!os.length) continue;
  const need = os.reduce((a, o) => a + o.w, 0);
    if (pLen(r, j) < need) { const nm = pnm(os.reduce((a, o) => o.w > a.w ? o : a)); return `${j === i0 ? '這面牆' : '旁邊那面牆'}會比${nm}窄（${
      nm} ${fmt(need)}），先改${nm}寬或刪除${nm}`; } }
  return ''; }
function pOpeningsFit(r, c, i, eps = 0) { const sh = pshort(c, i); if (sh) return { err: sh };
  const msg = popsPut(c, popsKeep({ ...r, ops: c.ops })), lost = pfixOps(c);
  if (lost || c.ops.some((op, k) => op.id !== r.ops[k].id || op.e !== r.ops[k].e || op.w !== r.ops[k].w)) return { err: '這樣會縮小或移除門窗，請先調整門窗或加長牆。' };
  /* 對面、相鄰斜牆也可能跟著縮短；所有受影響的開口都要放得下。未變動牆上的舊衝突留給原圖另行修正。 */
  const affected = new Set([i]); for (let j = 0; j < nW(r); j++) if (Math.abs(pLen(c, j) - pLen(r, j)) > eps) affected.add(j);
  c.ops.forEach((op, k) => { if (Math.abs(op.at - r.ops[k].at) > eps) affected.add(op.e); });
  for (const op of c.ops) if (affected.has(op.e)) { const ov = poverlap(c, op.e, op.at, op.w, op);
    if (ov) return { err: `第 ${op.e + 1} 面牆的${pnm(op)}和${pnm(ov[0])}會重疊 ${fmt(ov[1])} mm，請加長牆或調整門窗位置。` }; }
  return { msg }; }
/* 這個角在別間的牆上（兩間共用的那道牆：角到那面牆的距離不超過牆厚，而且落在那面牆的範圍裡），而且往 u 移會離開那道牆 */
function pheld(r, q, u) { const tr = Math.max(0, ...r.t);
  for (const R of plan.rooms) { if (R === r) continue; for (let j = 0; j < nW(R); j++) { const g = wGeo(R, j); if (!g.L) continue;
      const al = (q[0] - g.A[0]) * g.ux + (q[1] - g.A[1]) * g.uy, pe = Math.abs((q[0] - g.A[0]) * g.uy - (q[1] - g.A[1]) * g.ux);
      if (al >= -2 && al <= g.L + 2 && pe <= Math.max(g.t, tr) + 5 && Math.abs(u[0] * g.uy - u[1] * g.ux) > 0.1) return true; } }
  return false; }
/* 改第 i 面牆的長度，mv＝'B' 牆尾那一頭動、'A' 牆頭那一頭動：要移哪些角、往哪移（u：牆變長的方向）。
   方正的房間：那一頭以外的角整片移，改完還是方正。有斜的牆：從動的那一頭沿著牆走，走到第一面斜的牆為止，那面斜的牆吸收 */
function pmoveSet(r, i, mv) { const g = wGeo(r, i), n = r.pts.length, set = [], s = mv === 'A' ? -1 : 1;
  /* 還沒圍起來：只整段平移動的那一頭（牆尾以後、或牆頭以前的角），別面牆的長度都不變（不為了「方正」去改人家打的牆） */
  if (!r.closed) r.pts.forEach((q, j) => { if (mv === 'A' ? j <= i : j > i) set.push(j); });
  else if (pallAx(r)) r.pts.forEach((q, j) => { const p = (q[0] - g.A[0]) * g.ux + (q[1] - g.A[1]) * g.uy;
    if (mv === 'A' ? p <= 0.5 : p >= g.L - 0.5) set.push(j); });
  else { let j = mv === 'A' ? i : (i + 1) % n;
    for (let k = 0; k < n && !set.includes(j); k++) { set.push(j); if (!r.closed && (mv === 'A' ? j === 0 : j === n - 1)) break;
      const w = mv === 'A' ? (j - 1 + n) % n : j; if (w === i) break; const gw = wGeo(r, w); if (gw.L && !pax(gw)) break;
      j = mv === 'A' ? (j - 1 + n) % n : (j + 1) % n; } }
  return { set, u: [s * g.ux, s * g.uy] }; }
/* 哪一頭動：跟別間共用的那頭不動；兩頭都可以動（方正的房間）就讓人選，預設 dflt；有斜的牆選要移的角比較少的那頭 */
function pends(r, i, dflt) { const g = wGeo(r, i), o = {};
  for (const mv of ['A', 'B']) { const m = pmoveSet(r, i, mv); o[mv] = { held: m.set.some(j => pheld(r, r.pts[j], m.u)), n: m.set.length }; }
  const held = { A: o.A.held, B: o.B.held };
  if (!pax(g)) { const mv = o.B.held && !o.A.held ? 'A' : 'B'; return { mv, ask: false, held }; }
  /* 一頭跟別間共用：預設動另一頭；方正的房間還是可以自己選動共用的那頭（改完問隔壁要不要一起推） */
  if (o.A.held !== o.B.held) return { mv: o.A.held ? 'B' : 'A', ask: pallAx(r) && r.closed, held };
  if (pallAx(r)) return { mv: dflt || 'B', ask: true, held };
  return { mv: o.A.n < o.B.n ? 'A' : 'B', ask: false, held }; }
/* 改長度：先在一份複本上算好；不行回傳 { err }，可以回傳 { pts, ops, msg }（msg：其他跟著變的、門窗被推的） */
function plenTry(r, i, nv, mv) { const c = { closed: r.closed, pts: r.pts.map(q => q.slice()), t: r.t.slice(), ops: r.ops.map(o =>
  Object.assign({}, o)) };
  const g = wGeo(c, i), n = c.pts.length, old = [], sk = x => { let k = 0; for (let j = 0; j < nW(x);
    j++) if (pskew(wGeo(x, j))) k++; return k; }, sk0 = sk(c);
  for (let j = 0; j < nW(c); j++) old.push(pLen(c, j));
  if (!g.L) return { err: '這面牆沒有長度' };
  if (!pax(g)) { /* 斜的牆：動的那一頭沿著下一面牆滑（那面牆角度不變，只有長度變）；橫的、直的牆不會變斜 */
    const jm = mv === 'A' ? i : (i + 1) % n, F = mv === 'A' ? c.pts[(i + 1) % n] : c.pts[i], P = c.pts[jm], last = !c.closed && (mv ===
      'A' ? i === 0 : i === n - 2);
    let d; if (last) d = mv === 'A' ? [-g.ux, -g.uy] : [g.ux, g.uy]; else { const h = wGeo(c, mv === 'A' ? (i - 1 + n) % n : (i + 1) % n);
      d = mv === 'A' ? [-h.ux, -h.uy] : [h.ux, h.uy]; }
    const wx = P[0] - F[0], wy = P[1] - F[1], b = wx * d[0] + wy * d[1], disc = b * b - (wx * wx + wy * wy) + nv * nv;
    if (disc < 0) return { err: `這面牆最短 ${fmt(Math.ceil(Math.sqrt(wx * wx + wy * wy - b * b)))}` };
    const t1 = -b + Math.sqrt(disc), t2 = -b - Math.sqrt(disc), t = Math.abs(t1) <= Math.abs(t2) ? t1 : t2;
    if (!last) { const h = wGeo(c, mv === 'A' ? (i - 1 + n) % n : (i + 1) % n); if (t >= h.L - 1) return { err: '旁邊那面牆會不見' }; }
    c.pts[jm] = [rr(P[0] + t * d[0]), rr(P[1] + t * d[1])]; }
  else { const { set, u } = pmoveSet(c, i, mv), dd = nv - g.L; for (const j of set) c.pts[j] = [rr(c.pts[j][0] + dd * u[0]), rr(
    c.pts[j][1] + dd * u[1])]; }
  /* 還沒圍起來、改完最後一個角落在起點上（重打一面）：當成圍起來的樣子檢查 */
  const k = c.pts.length - 1, shut = !c.closed && k >= 3 && Math.hypot(c.pts[k][0] - c.pts[0][0], c.pts[k][1] - c.pts[0][1]) <= 5, X =
    shut ? { closed: true, pts: c.pts.slice(0, -1) } : c;
  if (pcross(X, -1) && !pcross(r, -1)) return { err: '這樣牆會交叉' };
  const openings = pOpeningsFit(r, c, i), msg = []; if (openings.err) return openings;
  const j = old.findIndex((l, j) => j !== i && pLen(c, j) !== l);
  if (j >= 0) { const a = wGeo(c, i), b2 = wGeo(c, j), par = Math.abs(a.ux * b2.uy - a.uy * b2.ux) < 1e-3; msg.push(`${par ? '對面那面也跟著變' :
    '旁邊那面變成'} ${fmt(wGeo(c, j).L)}`); }
  if (sk0 && !sk(c)) msg.push('不斜了');
  msg.push(...openings.msg);
  return { pts: c.pts, ops: c.ops, msg }; }
/* 門窗留在牆上：牆變短就往回推，牆短於 300 就拿掉 */
function pfixOps(r) { const n0 = r.ops.length; r.ops = r.ops.filter(op => { if (op.e >= nW(r)) return false; const L = pLen(r, op.e);
  if (L < 300) return false;
  op.w = clampN(op.w, 1, L); op.at = clampN(op.at, 0, L - op.w); return true; }); return n0 - r.ops.length; }
function pbox(rs) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (q, t) => { x0 = Math.min(x0, q[0] - t);
  y0 = Math.min(y0, q[1] - t); x1 = Math.max(x1, q[0] + t); y1 = Math.max(y1, q[1] + t); };
  for (const r of rs) { const t = Math.max(0, ...r.t); for (const q of r.pts) add(q, t); }
  if (x0 > x1) return { x0: 0, y0: 0, x1: 5000, y1: 4000 };
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, mw = Math.max(x1 - x0, 600) / 2, mh = Math.max(y1 - y0, 600) / 2; return {
    x0: cx - mw, x1: cx + mw, y0: cy - mh, y1: cy + mh }; }
const ppen = () => { const r = pdraw != null ? proom(pdraw) : null; return r ? r.pts[ppad && ppad.head ? 0 : r.pts.length - 1] : ppad &&
  ppad.start; };

/* ---------- 房間之間：重疊、合計 ---------- */
/* 坪、m² 一律四捨五入到 0.01（.xx5 進位）；合計＝每間寫出來的數字加起來，師傅自己加會一樣 */
const r2 = x => Math.round(x * 100 + 1e-9) / 100, h2 = x => Math.round(x * 100 + 1e-9);
const parea = Q => { let a = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length];
  a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
/* 圍好的房間切成三角形（ear clipping），每個三角形面積都是正的；同樣的形狀記起來 */
const ptriC = new Map();
function ptris(P) { const key = JSON.stringify(P); let T = ptriC.get(key); if (T) return T; T = [];
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), sg = Math.sign(parea(P)) || 1, idx = P.map((q, i) => i);
  const put = (a, b, c) => { if (Math.abs(cr(a, b, c)) > 1e-6) T.push(sg > 0 ? [a, b, c] : [a, c, b]); };
  for (let guard = 0; idx.length > 3 && guard < 4000; guard++) { let cut = false;
    for (let k = 0; k < idx.length && !cut; k++) { const m = idx.length, a = P[idx[(k + m - 1) % m]], b = P[idx[k]], c = P[idx[(k + 1) %
      m]], v = cr(a, b, c) * sg;
      if (Math.abs(v) <= 1e-6) { idx.splice(k, 1); cut = true; break; }  /* 三點一直線：那個點拿掉 */
      if (v < 0) continue;
      let ear = true; for (const j of idx) { const q = P[j]; if (q === a || q === b || q === c || (q[0] === a[0] && q[1] === a[1]) || (
        q[0] === b[0] && q[1] === b[1]) || (q[0] === c[0] && q[1] === c[1])) continue;
        if (cr(a, b, q) * sg >= 0 && cr(b, c, q) * sg >= 0 && cr(c, a, q) * sg >= 0) { ear = false; break; } }
      if (ear) { put(a, b, c); idx.splice(k, 1); cut = true; } }
    if (!cut) break; }
  if (idx.length === 3) put(P[idx[0]], P[idx[1]], P[idx[2]]);
  if (ptriC.size > 400) ptriC.clear(); ptriC.set(key, T); return T; }
/* 多邊形 S 用凸多邊形 C（面積是正的）切：留下 C 裡面的那一塊（Sutherland–Hodgman） */
function pclip(S, C) { let out = S;
  for (let i = 0; i < C.length && out.length; i++) { const a = C[i], b = C[(i + 1) % C.length], inp = out, side = p => (b[0] - a[0]) * (
    p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); out = [];
    for (let k = 0; k < inp.length; k++) { const P = inp[k], Q = inp[(k + 1) % inp.length], sp = side(P), sq = side(Q);
      if (sp >= 0) out.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (
        Q[1] - P[1]) * t]); } } }
  return out; }
const pbb = Q => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of Q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]);
  x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); } return [x0, y0, x1, y1]; };
const pbbHit = (a, b, m) => a[0] < b[2] + m && b[0] < a[2] + m && a[1] < b[3] + m && b[1] < a[3] + m;
/* 兩間圍好的房間：裡面疊到多少（mm²、每一塊）；房間 a 的牆壓到 b 的地板多深（mm），反過來也算。
   depth：疊到的那一塊最窄的地方（裡面疊到）或牆壓進去多深，取大的。三間疊在同一個地方不另外算（很少見，合計會多扣一次） */
function povPair(a, b, Oa, Ob) { const res = { area: 0, pieces: [], band: [], depth: 0 }, Ta = ptris(a.pts), Tb = ptris(b.pts), pts = [];
  for (const ta of Ta) { const ba = pbb(ta); for (const tb of Tb) { if (!pbbHit(ba, pbb(tb), 0)) continue; const q = pclip(ta, tb);
    if (q.length < 3) continue; const ar = Math.abs(parea(q)); if (ar < 1) continue; res.area += ar; res.pieces.push(q); pts.push(...q); } }
  if (res.area >= 1) res.depth = pminW(pts);
  for (const [O, T] of [[Oa, Tb], [Ob, Ta]]) O.G.forEach((g, i) => { if (!g.t || !g.L) return; const band = [O.IA[i], O.IB[i], O.E[i],
    O.S[i]], bb = pbb(band); let lo = Infinity, hi = -Infinity;
    for (const t of T) { if (!pbbHit(bb, pbb(t), 0)) continue; const q = pclip(band, t); if (q.length < 3 || Math.abs(parea(q)) <
      1) continue; res.band.push(q);
      for (const v of q) { const d = (v[0] - g.A[0]) * g.ox + (v[1] - g.A[1]) * g.oy; lo = Math.min(lo, d); hi = Math.max(hi, d); } }
    if (hi > lo) res.depth = Math.max(res.depth, hi - lo); });
  return res; }
/* 整張圖的合計：每間（四捨五入過的）加起來，扣掉兩兩疊到的（也四捨五入過）。
   ex：不算合計的（陽台、雨遮…）另外加；整間在別間裡面（衣櫃）不算疊到，大的那間寫「含衣櫃 0.36」 */
let pstK = null, pstV = null;
function pstats(rooms) { const key = JSON.stringify(rooms.map(r => [r.id, r.pts, r.t, r.closed, r.kind, r.ex, r.name, r.measure]));
  if (rooms === plan.rooms && key === pstK) return pstV;
  const C = rooms.filter(r => r.closed && !pisW(r) && !(r.measure && pMeasurePending(r))), info = new Map();
  for (const r of C) { const a = Math.abs(pA(r)); info.set(r, { a, P: h2(a / 1e6 / PING), M: h2(a / 1e6), O: pOutline(r), bb: pbb(r.pts),
    T: Math.max(0, ...r.t) }); }
  const pairs = [], warn = [], inside = new Map();
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const a = C[i], b = C[j], A = info.get(a), B = info.get(b);
    if (!pbbHit(A.bb, B.bb, Math.max(A.T, B.T) + 1)) continue; const o = povPair(a, b, A.O, B.O); if (o.area < 1 && o.depth < 2) continue;
    const small = A.a <= B.a ? a : b, big = small === a ? b : a, nested = o.area >= info.get(small).a - Math.max(2000, 1e-4 * info.get(small).a);
    const w = { a, b, key: a.id + '-' + b.id, area: o.area, P: h2(o.area / 1e6 / PING), M: h2(o.area / 1e6), depth: Math.round(o.depth),
      nested, pieces: o.pieces, band: o.band };
    pairs.push(w); if (nested) { if (!inside.has(big.id)) inside.set(big.id, []); inside.get(big.id).push(small);
      } else if (o.depth >= 2) warn.push(w); }
  let P = 0, M = 0, XP = 0, XM = 0; for (const r of C) { const f = info.get(r); if (r.ex) { XP += f.P; XM += f.M; } else { P += f.P; M += f.M; } }
  for (const w of pairs) { if (w.a.ex || w.b.ex) { XP -= w.P; XM -= w.M; } else { P -= w.P; M -= w.M; } }
  const X = C.filter(r => r.ex), xn = [...new Set(X.map(r => r.name).filter(Boolean))];
  const v = { n: C.length, open: rooms.filter(r => !r.closed && !pisW(r)), pending: rooms.filter(r => r.measure && pMeasurePending(r)), P:
    Math.max(0, P) / 100, M: Math.max(0, M) / 100, XP: Math.max(0, XP) / 100, XM: Math.max(0, XM) / 100,
    xn: X.length, xlab: xn.length === 1 && xn[0] ? xn[0] : '陽台等', pairs, warn, inside, ping: r => r.measure && pMeasurePending(r) ? 0 : (
      info.get(r) || { P: h2(Math.abs(pA(r)) / 1e6 / PING) }).P / 100 };
  if (rooms === plan.rooms) { pstK = key; pstV = v; } return v; }
/* 疊到的那一對，誰是誰：選到的那間說「跟次臥疊到了 80 mm」 */
let povSeen = null, povR = null;  /* povR：記的是哪一份房間（讀檔、刪房間之後是新的一份，就重新記） */
const pnm2 = r => r.name || '隔壁那間';
function povMsg2(w) { const sid = psel && psel.rid; return w.a.id === sid ? `跟${pnm2(w.b)}疊到了 ${fmt(w.depth)} mm` : w.b.id === sid ? `跟${
  pnm2(w.a)}疊到了 ${fmt(w.depth)} mm` : w.a.name && w.b.name ? `${w.a.name}跟${w.b.name}疊到了 ${fmt(w.depth)} mm` : `兩間疊到了 ${fmt(w.depth)} mm`; }
/* 改完之後：有新疊到的就回傳要加在提示後面的字（之前就疊著的不再說） */
function povNew() { const W2 = pstats(plan.rooms).warn, old = povSeen; povSeen = new Set(W2.map(w => w.key)); if (!old) return '';
  const nw = W2.filter(w => !old.has(w.key)); if (!nw.length) return ''; return povMsg2(nw[0]) + (nw.length > 1 ? `（還有 ${nw.length - 1} 處）` : ''); }

/* GZ-MOBILE:END plan-geometry */
