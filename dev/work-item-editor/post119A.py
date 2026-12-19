import io,sys
# 119A（2026-12-18）基準面／雷射水平儀＋墨線 第 1 段（A1）：資料白名單＋純函式，畫面不動
#  1 validateWorkItem：datums（上限 50）、marks（上限 3000）白名單，有內容才帶鍵 → 舊檔輸出逐字不變
#  2 1441 重複 id 補號加 datums、marks；1442 不存在的 stepId 改到第一步加 marks
#  3 純函式（頂層 function，h108 可抽）：dtClean mkClean dtRot dtSolidOf dtSolids dtVisKeys dtPlane dtBasis dtProj
#    dtBoxSegs laserVis dtLaser dtFaceName dtFromFace dtAutoName mkW2L mkL2W mkOwner mkFromSeg mkRebase
#    mkCatch mkSweep mkRoomRemap mkFix mkCopy mkStepDel mkStepMove
#  規格：dp/spec.md；🔒1A 雷射只照第一個碰到的表面、🔒2A 墨線存擁有者局部座標、🔒3B 水平／X／Z／點面偏移
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119A 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# 1) 白名單：先整理 datums、marks，再進重複 id 與 stepId 修補
R("  const repairs = [];\n  [[rawMaterials, 'id', '原料', 'raw'],",
  "  const datums = dtClean(raw.datums), marks = mkClean(raw.marks);\n  const repairs = [];\n  [[rawMaterials, 'id', '原料', 'raw'],")
R("[extraLayers, 'id', '構件', 'layer']].forEach(([list, key, label, pre]) =>",
  "[extraLayers, 'id', '構件', 'layer'], [datums, 'id', '基準面', 'dt'], [marks, 'id', '墨線', 'mk']].forEach(([list, key, label, pre]) =>")
R("[assemblyItems, fasteners, extraLayers].forEach(list => list.forEach(x => { if (!sids.has(x.stepId)) { x.stepId = fbSub; n++; } }));",
  "[assemblyItems, fasteners, extraLayers, marks].forEach(list => list.forEach(x => { if (!sids.has(x.stepId)) { x.stepId = fbSub; n++; } }));")
R("nodePositions, manualLayout: typeof raw.manualLayout === 'boolean'",
  "...(datums.length ? { datums } : {}), ...(marks.length ? { marks } : {}), nodePositions, manualLayout: typeof raw.manualLayout === 'boolean'")

# 2) 純函式
FN = r'''
/* ── 119A. 基準面／雷射水平儀＋墨線（A1：資料與純函式）──
   基準面 item.datums：{id, name?, ax:'y'|'x'|'z'|'n', v, n?, src?, laser?, o?, hide?}，平面 n·p = v。
   墨線 item.marks：{id, stepId, own:{k,id}, f:'+x'…'-z', a, b, dm, dt?}，a、b 是擁有者的局部座標（盒子中心為原點）。
   擁有者局部軸：角材 x=length y=h z=w；板材 x=w y=h z=d；現場物件不旋轉（局部＝世界−pos）。
   🔒1A 雷射只照到第一個碰到的表面（laserVis 事件角度掃描）；🔒2A 墨線跟著擁有者走（存局部座標）。 */
function dtClean(list) {
  const out = [];
  for (const d of Array.isArray(list) ? list : []) {
    if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !['y', 'x', 'z', 'n'].includes(d.ax) || typeof d.v !== 'number' || !Number.isFinite(d.v)) continue;
    let n = null;
    if (d.ax === 'n') { if (!isVec3(d.n)) continue; const L = Math.hypot(d.n[0], d.n[1], d.n[2]); if (!(L > 1e-6)) continue; n = Math.abs(L - 1) > 1e-12 ? d.n.map(x => x / L) : [...d.n]; }
    const nm = typeof d.name === 'string' ? d.name.trim().slice(0, 30) : '', s = d.src, srcOk = s && typeof s === 'object' && ['wood', 'layer', 'site'].includes(s.k) && typeof s.id === 'string' && s.id.length <= 80;
    out.push({ id: d.id, ...(nm ? { name: nm } : {}), ax: d.ax, v: d.v, ...(n ? { n } : {}), ...(srcOk ? { src: { k: s.k, id: s.id, off: typeof s.off === 'number' && Number.isFinite(s.off) ? s.off : 0 } } : {}), ...(d.laser ? { laser: 1 } : {}), ...(isVec3(d.o) ? { o: [...d.o] } : {}), ...(d.hide ? { hide: 1 } : {}) });
    if (out.length >= 50) break;
  }
  return out;
}
function mkClean(list) {
  const out = [], ok3 = (v) => isVec3(v) && v.every(x => Math.abs(x) <= 1e6);
  for (const m of Array.isArray(list) ? list : []) {
    if (!m || typeof m !== 'object' || typeof m.id !== 'string' || typeof m.stepId !== 'string' || !m.own || typeof m.own !== 'object' || !['wood', 'layer', 'site'].includes(m.own.k) || typeof m.own.id !== 'string' || !['+x', '-x', '+y', '-y', '+z', '-z'].includes(m.f) || !ok3(m.a) || !ok3(m.b)) continue;
    const dm = isVec3(m.dm) && m.dm.every(x => x > 0) ? [...m.dm] : [0, 1, 2].map(i => Math.max(0.1, 2 * Math.max(Math.abs(m.a[i]), Math.abs(m.b[i]))));
    out.push({ id: m.id, stepId: m.stepId, own: { k: m.own.k, id: m.own.id }, f: m.f, a: [...m.a], b: [...m.b], dm, ...(typeof m.dt === 'string' ? { dt: m.dt } : {}) });
    if (out.length >= 3000) break;
  }
  return out;
}
/* 旋轉矩陣（列優先 9 格，第 i 欄＝局部第 i 軸在世界的方向），同 THREE.Euler(rot,'XYZ') */
function dtRot(rot) {
  const r = rot || [0, 0, 0], a = Math.cos(r[0]), b = Math.sin(r[0]), c = Math.cos(r[1]), d = Math.sin(r[1]), e = Math.cos(r[2]), f = Math.sin(r[2]), ae = a * e, af = a * f, be = b * e, bf = b * f;
  return [c * e, -c * f, d, af + be * d, ae - bf * d, -b * c, bf - ae * d, be + af * d, a * c];
}
function dtSolidOf(k, d) {
  const dm = k === 'wood' ? [d.length, d.h, d.w] : k === 'layer' ? [d.w, d.h, d.d] : [...d.size], rot = k === 'site' ? [0, 0, 0] : [...(d.rot || [0, 0, 0])];
  return { k, id: k === 'wood' ? d.instanceId : d.id, name: typeof d.name === 'string' ? d.name : '', pos: [...d.pos], rot, dm, h: dm.map(x => x / 2), R: dtRot(rot), ...(k === 'site' && d.room ? { room: 1 } : {}) };
}
/* 參與計算的物件；visKeys＝畫面上真的有畫的（'wood:id'、'layer:id'、'site:id'），null＝全部（隱藏的現場物件除外） */
function dtSolids(item, visKeys) {
  const L = [], ok = (k, id) => visKeys ? visKeys.has(k + ':' + id) : true;
  (item.assemblyItems || []).forEach(p => { if (ok('wood', p.instanceId)) L.push(dtSolidOf('wood', p)); });
  (item.extraLayers || []).forEach(l => { if (ok('layer', l.id)) L.push(dtSolidOf('layer', l)); });
  (item.site || []).forEach(x => { if (visKeys ? ok('site', x.id) : !x.hide) L.push(dtSolidOf('site', x)); });
  return L;
}
function dtVisKeys(g) {
  const S = new Set();
  ((g && g.children) || []).forEach(o => { const u = o.userData || {}; if (o.visible === false) return; if (u.kind === 'wood' || u.kind === 'layer') S.add(u.kind + ':' + u.id); else if (u.site) S.add('site:' + u.site); });
  return S;
}
function dtPlane(d) {
  if (d.ax === 'x') return { n: [1, 0, 0], c: d.v };
  if (d.ax === 'z') return { n: [0, 0, 1], c: d.v };
  if (d.ax === 'n' && Array.isArray(d.n)) { const L = Math.hypot(d.n[0], d.n[1], d.n[2]) || 1; return { n: d.n.map(x => x / L), c: d.v }; }
  return { n: [0, 1, 0], c: d.v };
}
/* 面內座標軸 [U, V]：水平面 U=+X V=+Z；直立面 U 水平、V=+Y */
function dtBasis(n) {
  const x = n[0], y = n[1], z = n[2], E = 1e-12;
  if (Math.abs(x) < E && Math.abs(z) < E) return [[1, 0, 0], [0, 0, 1]];
  if (Math.abs(y) < E && Math.abs(z) < E) return [[0, 0, 1], [0, 1, 0]];
  if (Math.abs(x) < E && Math.abs(y) < E) return [[1, 0, 0], [0, 1, 0]];
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], e = Math.abs(y) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = cr(e, n), L = Math.hypot(u[0], u[1], u[2]), U = u.map(v => v / L);
  return [U, cr(n, U)];
}
function dtProj(pl, p) {
  const n = pl.n, d = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - pl.c;
  return [p[0] - d * n[0], p[1] - d * n[1], p[2] - d * n[2]];
}
/* 平面切定向盒 → [{f, a, b, cop?, f2?}]（局部座標）。共面（0.05mm）回傳那一面四邊＋cop；落在稜上的段只回一次，f2＝共用的另一面 */
function dtBoxSegs(pl, s) {
  const n = pl.n, R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), P = s.pos, out = [], E = 1e-6, AX = 'xyz', FN = ['+x', '-x', '+y', '-y', '+z', '-z'];
  const nl = [n[0] * R[0] + n[1] * R[3] + n[2] * R[6], n[0] * R[1] + n[1] * R[4] + n[2] * R[7], n[0] * R[2] + n[1] * R[5] + n[2] * R[8]], cl = pl.c - (n[0] * P[0] + n[1] * P[1] + n[2] * P[2]);
  if (Math.abs(cl) > Math.abs(nl[0]) * h[0] + Math.abs(nl[1]) * h[1] + Math.abs(nl[2]) * h[2] + 0.05) return out;
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3, k = (i + 2) % 3;
    if (nl[j] * nl[j] + nl[k] * nl[k] >= 1e-12) continue;
    for (const sg of [1, -1]) {
      if (Math.abs(nl[i] * sg * h[i] - cl) > 0.05) continue;
      const f = (sg > 0 ? '+' : '-') + AX[i], C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, w]) => { const p = [0, 0, 0]; p[i] = sg * h[i]; p[j] = u * h[j]; p[k] = w * h[k]; return p; });
      return C.map((p, q) => ({ f, a: p, b: C[(q + 1) % 4], cop: 1 }));
    }
  }
  for (let fi = 0; fi < 6; fi++) {
    const i = fi >> 1, sg = fi & 1 ? -1 : 1, j = (i + 1) % 3, k = (i + 2) % 3, dd = nl[j] * nl[j] + nl[k] * nl[k];
    if (dd < 1e-12) continue;
    const r = cl - nl[i] * sg * h[i], u0 = r * nl[j] / dd, w0 = r * nl[k] / dd, L = Math.sqrt(dd), du = -nl[k] / L, dw = nl[j] / L;
    let t0 = -Infinity, t1 = Infinity, bad = false;
    for (let q = 0; q < 2; q++) {
      const p0 = q ? w0 : u0, dv = q ? dw : du, hh = q ? h[k] : h[j];
      if (Math.abs(dv) < 1e-12) { if (Math.abs(p0) > hh + E) bad = true; continue; }
      let ta = (-hh - p0) / dv, tb = (hh - p0) / dv;
      if (ta > tb) { const tt = ta; ta = tb; tb = tt; }
      if (ta > t0) t0 = ta;
      if (tb < t1) t1 = tb;
    }
    if (bad || !(t1 - t0 >= 0.05)) continue;
    const a = [0, 0, 0], b = [0, 0, 0];
    a[i] = b[i] = sg * h[i];
    a[j] = Math.max(-h[j], Math.min(h[j], u0 + du * t0)); a[k] = Math.max(-h[k], Math.min(h[k], w0 + dw * t0));
    b[j] = Math.max(-h[j], Math.min(h[j], u0 + du * t1)); b[k] = Math.max(-h[k], Math.min(h[k], w0 + dw * t1));
    const seg = { f: FN[fi], a, b };
    let skip = false;
    for (let e = 0; e < 4; e++) {
      const m = e < 2 ? j : k, sm = e & 1 ? -1 : 1;
      if (sm * a[m] >= h[m] - E && sm * b[m] >= h[m] - E) { if (m * 2 + (e & 1) < fi) skip = true; else seg.f2 = FN[m * 2 + (e & 1)]; }
    }
    if (!skip) out.push(seg);
  }
  return out;
}
/* 🔒1A 雷射：從 o 在面內 360° 打出去，只留第一個碰到的表面。事件角度法 O(E·K)。
   回傳 {vis:[{si,s,k,id,name,f,a,b,w:1}]（世界座標）, inside:[被排除的物件名], n:照到幾個物件}；opt.min＝碎片下限（預設 0.5mm） */
function laserVis(pl, o, solids, segs, opt) {
  const n = pl.n, B = dtBasis(n), U = B[0], V = B[1], O = dtProj(pl, o), minL = opt && Number.isFinite(opt.min) ? opt.min : 0.5, PI = Math.PI;
  const to2 = (Q) => { const x = Q[0] - O[0], y = Q[1] - O[1], z = Q[2] - O[2]; return [x * U[0] + y * U[1] + z * U[2], x * V[0] + y * V[1] + z * V[2]]; };
  const KR = { wood: 0, layer: 1, site: 2 }, inside = [], S = [], box = [];
  solids.forEach((s, si) => {
    const R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), P = s.pos, dx = O[0] - P[0], dy = O[1] - P[1], dz = O[2] - P[2];
    const W = (p) => [P[0] + R[0] * p[0] + R[1] * p[1] + R[2] * p[2], P[1] + R[3] * p[0] + R[4] * p[1] + R[5] * p[2], P[2] + R[6] * p[0] + R[7] * p[1] + R[8] * p[2]];
    if ([0, 1, 2].every(i => Math.abs(dx * R[i] + dy * R[3 + i] + dz * R[6 + i]) < h[i] - 0.5)) { inside.push(s.name || s.id); return; }
    const L = segs ? segs[si] || [] : dtBoxSegs(pl, s), mine = [];
    L.forEach(g => {
      if (g.cop) return;
      const A = W(g.a), Bw = W(g.b), M = [(A[0] + Bw[0]) / 2 - O[0], (A[1] + Bw[1]) / 2 - O[1], (A[2] + Bw[2]) / 2 - O[2]];
      const fd = (f) => { const i = 'xyz'.indexOf(f[1]), sg = f[0] === '-' ? -1 : 1; return sg * (R[i] * M[0] + R[3 + i] * M[1] + R[6 + i] * M[2]); };
      let f = g.f, dv = fd(f);
      if (g.f2) { const d2 = fd(g.f2); if (d2 < dv) { f = g.f2; dv = d2; } }
      if (!(dv < -1e-6)) return;
      const a2 = to2(A), b2 = to2(Bw), wx = b2[0] - a2[0], wy = b2[1] - a2[1], len = Math.sqrt(wx * wx + wy * wy);
      if (!(len > 1e-9) || Math.abs(a2[0] * b2[1] - a2[1] * b2[0]) / len < 1e-6) return;
      const q = S.length; S.push({ si, s, f, A, B: Bw, p: a2, w: [wx, wy], len, rk: KR[s.k] ?? 3 }); mine.push(q);
    });
    if (mine.length) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; mine.forEach(q => { const g = S[q]; for (const v of [g.p, [g.p[0] + g.w[0], g.p[1] + g.w[1]]]) { if (v[0] < x0) x0 = v[0]; if (v[0] > x1) x1 = v[0]; if (v[1] < y0) y0 = v[1]; if (v[1] > y1) y1 = v[1]; } }); box.push({ si, q: mine, x0, x1, y0, y1 }); }
  });
  const ev = [-PI, PI], pcs = [];
  S.forEach((g, q) => {
    const a = g.p, b = [a[0] + g.w[0], a[1] + g.w[1]], ccw = a[0] * b[1] - a[1] * b[0] > 0, st = ccw ? a : b, en = ccw ? b : a, ts = Math.atan2(st[1], st[0]), te = Math.atan2(en[1], en[0]);
    if (te >= ts) pcs.push({ q, s: ts, e: te }); else { pcs.push({ q, s: ts, e: PI }); pcs.push({ q, s: -PI, e: te }); }
    ev.push(ts, te);
  });
  box.sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length && box[j].x0 <= box[i].x1; j++) {
    const A = box[i], Bx = box[j]; if (Bx.y0 > A.y1 || Bx.y1 < A.y0) continue;
    A.q.forEach(qa => Bx.q.forEach(qb => { const g = S[qa], k = S[qb], den = g.w[0] * k.w[1] - g.w[1] * k.w[0]; if (Math.abs(den) < 1e-12) return; const ex = k.p[0] - g.p[0], ey = k.p[1] - g.p[1], t = (ex * k.w[1] - ey * k.w[0]) / den, u = (ex * g.w[1] - ey * g.w[0]) / den; if (t > 0 && t < 1 && u > 0 && u < 1) ev.push(Math.atan2(g.p[1] + t * g.w[1], g.p[0] + t * g.w[0])); }));
  }
  ev.sort((a, b) => a - b);
  const E = [ev[0]]; for (let i = 1; i < ev.length; i++) if (ev[i] - E[E.length - 1] > 1e-9) E.push(ev[i]);
  pcs.sort((a, b) => a.s - b.s);
  const better = (ga, gb) => ga.rk !== gb.rk ? ga.rk < gb.rk : ga.s.id !== gb.s.id ? ga.s.id < gb.s.id : ga.f < gb.f, uAt = (g, c, sn) => { const den = c * g.w[1] - sn * g.w[0]; return Math.max(0, Math.min(1, (g.p[0] * sn - g.p[1] * c) / den)); };
  const cs = E.map(Math.cos), sn = E.map(Math.sin), parts = new Map();
  let act = [], ptr = 0;
  for (let k = 0; k + 1 < E.length; k++) {
    const mid = (E[k] + E[k + 1]) / 2, c = Math.cos(mid), sm = Math.sin(mid);
    while (ptr < pcs.length && pcs[ptr].s < mid) act.push(pcs[ptr++]);
    act = act.filter(x => x.e > mid);
    let bq = -1, bt = Infinity;
    for (const x of act) {
      const g = S[x.q], den = c * g.w[1] - sm * g.w[0]; if (Math.abs(den) < 1e-15) continue;
      const t = (g.p[0] * g.w[1] - g.p[1] * g.w[0]) / den; if (!(t > 0)) continue;
      if (bq < 0 || t < bt - 1e-7 * Math.max(1, bt) || (Math.abs(t - bt) <= 1e-7 * Math.max(1, bt) && better(g, S[bq]))) { bq = x.q; bt = t; }
    }
    if (bq < 0) continue;
    const g = S[bq], u1 = uAt(g, cs[k], sn[k]), u2 = uAt(g, cs[k + 1], sn[k + 1]);
    (parts.get(bq) || parts.set(bq, []).get(bq)).push([Math.min(u1, u2), Math.max(u1, u2)]);
  }
  const vis = [], hit = new Set();
  [...parts.keys()].sort((a, b) => a - b).forEach(q => {
    const g = S[q], L = parts.get(q).sort((a, b) => a[0] - b[0]), M = [], gap = 1e-3 / g.len;
    L.forEach(r => { const last = M[M.length - 1]; if (last && r[0] <= last[1] + gap) last[1] = Math.max(last[1], r[1]); else M.push([...r]); });
    M.forEach(([u0, u1]) => { if ((u1 - u0) * g.len < minL) return; const at = (u) => [0, 1, 2].map(i => g.A[i] + (g.B[i] - g.A[i]) * u); vis.push({ si: g.si, s: g.s, k: g.s.k, id: g.s.id, name: g.s.name, f: g.f, a: at(u0), b: at(u1), w: 1 }); hit.add(g.si); });
  });
  return { vis, inside, n: hit.size };
}
/* 雷射結果快取：基準面內容＋雷射點＋參與物件的位置、方向、尺寸都沒變就不重算 */
function dtLaser(d, solids, o) {
  const C = dtLaser.c || (dtLaser.c = new Map()), sig = JSON.stringify([d.ax, d.v, d.n || 0, o, solids.map(s => [s.k, s.id, s.pos, s.rot, s.dm])]);
  const hit = C.get(sig); if (hit) return hit;
  const r = laserVis(dtPlane(d), o, solids);
  if (C.size > 40) C.clear();
  C.set(sig, r); return r;
}
/* 面名：依世界法向量最接近哪一軸（X 大＝右、Z 大＝前） */
function dtFaceName(s, f) {
  const R = s.R || dtRot(s.rot), i = 'xyz'.indexOf(f[1]), g = f[0] === '-' ? -1 : 1, w = [R[i] * g, R[3 + i] * g, R[6 + i] * g];
  const m = Math.abs(w[1]) >= Math.abs(w[0]) - 1e-9 && Math.abs(w[1]) >= Math.abs(w[2]) - 1e-9 ? 1 : Math.abs(w[0]) >= Math.abs(w[2]) - 1e-9 ? 0 : 2;
  return [['右面', '左面'], ['頂面', '底面'], ['前面', '後面']][m][w[m] > 0 ? 0 : 1];
}
/* 🔒3B「點一個面再偏移」：點 P、世界法向 N（單位）、往外偏移 off → 基準面（貼著軸就存成 x/y/z） */
function dtFromFace(P, N, off, src) {
  const L = Math.hypot(N[0], N[1], N[2]) || 1, n = N.map(x => x / L), o = Number(off) || 0;
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, k = (i + 2) % 3; if (Math.hypot(n[j], n[k]) < 1e-6) return { ax: 'xyz'[i], v: r10(P[i] + Math.sign(n[i]) * o), ...(src ? { src: { k: src.k, id: src.id, off: o } } : {}) }; }
  return { ax: 'n', n, v: r10(n[0] * P[0] + n[1] * P[1] + n[2] * P[2] + o), ...(src ? { src: { k: src.k, id: src.id, off: o } } : {}) };
}
function dtAutoName(d, srcName, faceName) {
  if (d.src) { const o = Number(d.src.off) || 0; return `貼『${String(srcName || '物件').slice(0, 12)}』${faceName || ''} ${o >= 0 ? '+' : ''}${o}`.slice(0, 30); }
  return d.ax === 'x' ? `前後向 X=${d.v}` : d.ax === 'z' ? `左右向 Z=${d.v}` : d.ax === 'y' ? `水平 ${d.v}` : '斜面';
}
/* 🔒2A 局部↔世界：mkW2L＝R⁻¹(P−pos)、mkL2W＝pos+R·p；現場物件 R＝單位矩陣 */
function mkW2L(own, P) {
  const R = own.R || dtRot(own.rot), x = P[0] - own.pos[0], y = P[1] - own.pos[1], z = P[2] - own.pos[2];
  return [R[0] * x + R[3] * y + R[6] * z, R[1] * x + R[4] * y + R[7] * z, R[2] * x + R[5] * y + R[8] * z];
}
function mkL2W(own, p) {
  const R = own.R || dtRot(own.rot), P = own.pos;
  return [P[0] + R[0] * p[0] + R[1] * p[1] + R[2] * p[2], P[1] + R[3] * p[0] + R[4] * p[1] + R[5] * p[2], P[2] + R[6] * p[0] + R[7] * p[1] + R[8] * p[2]];
}
function mkOwner(item, own) {
  const d = !own ? null : own.k === 'wood' ? (item.assemblyItems || []).find(p => p.instanceId === own.id) : own.k === 'layer' ? (item.extraLayers || []).find(l => l.id === own.id) : own.k === 'site' ? (item.site || []).find(x => x.id === own.id) : null;
  return d ? dtSolidOf(own.k, d) : null;
}
/* 彈線：段（dtBoxSegs 的局部段，或 laserVis 的世界段 w:1）→ 墨線內容；marks 裡已有同一條（兩端 0.5mm 內、不論方向）就帶 dup */
function mkFromSeg(seg, marks) {
  const s = seg.s, a = seg.w ? mkW2L(s, seg.a) : seg.a, b = seg.w ? mkW2L(s, seg.b) : seg.b, m = { own: { k: s.k, id: s.id }, f: seg.f, a: a.map(r10), b: b.map(r10), dm: [...s.dm] };
  const nr = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= 0.5, d = (marks || []).find(x => x.own.k === m.own.k && x.own.id === m.own.id && x.f === m.f && ((nr(x.a, m.a) && nr(x.b, m.b)) || (nr(x.a, m.b) && nr(x.b, m.a))));
  if (d) m.dup = d.id;
  return m;
}
/* 擁有者尺寸變了：old＝pushUndoSnapshot 記下的舊姿態 {pos,rot,dm}（沒有就 null，改用「跟著近端走」），now＝擁有者現況（dtSolidOf）。
   回傳調整後的新墨線；整條都在料外回傳 null */
function mkRebase(mark, old, now) {
  const nd = now.dm, od = mark.dm, a = [...mark.a], b = [...mark.b], Rn = now.R || dtRot(now.rot), Ro = old ? dtRot(old.rot) : null;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(nd[i] - od[i]) < 0.02) continue;
    let sh = 0;
    if (old) {
      const pd = old.dm || od, end = (pos, R, L, sg) => [0, 1, 2].map(k => pos[k] + sg * R[k * 3 + i] * L / 2), far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) >= 0.5;
      const negFix = !far(end(old.pos, Ro, pd[i], -1), end(now.pos, Rn, nd[i], -1)), posFix = !far(end(old.pos, Ro, pd[i], 1), end(now.pos, Rn, nd[i], 1));
      sh = negFix && !posFix ? (od[i] - nd[i]) / 2 : posFix && !negFix ? (nd[i] - od[i]) / 2 : 0;
    } else { const mid = (a[i] + b[i]) / 2; sh = Math.abs(mid) < 0.05 ? 0 : mid < 0 ? (od[i] - nd[i]) / 2 : (nd[i] - od[i]) / 2; }
    a[i] += sh; b[i] += sh;
  }
  const fi = 'xyz'.indexOf(mark.f[1]), fs = mark.f[0] === '-' ? -1 : 1, h = nd.map(x => x / 2);
  a[fi] = b[fi] = fs * h[fi];
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    if (k === fi) continue;
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-12) { if (Math.abs(a[k]) > h[k] + 1e-6) return null; continue; }
    let ta = (-h[k] - a[k]) / d, tb = (h[k] - a[k]) / d;
    if (ta > tb) { const tt = ta; ta = tb; tb = tt; }
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
  }
  const A = a.map((v, k) => v + (b[k] - v) * t0), B = a.map((v, k) => v + (b[k] - v) * t1);
  if (!(t1 > t0) || Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) < 0.5) return null;
  return { ...mark, own: { ...mark.own }, a: A.map(r10), b: B.map(r10), dm: [...nd] };
}
/* pushUndoSnapshot 時記下每個有墨線的擁有者 {pos, rot, dm, name, room} */
function mkCatch(item) {
  if (!item || !Array.isArray(item.marks) || !item.marks.length) return null;
  const P = new Map();
  item.marks.forEach(m => { const key = m.own.k + ':' + m.own.id; if (P.has(key)) return; const s = mkOwner(item, m.own); if (s) P.set(key, { pos: s.pos, rot: s.rot, dm: s.dm, name: s.name, room: s.room ? 1 : 0 }); });
  return P;
}
/* 擁有者已經不在的墨線刪掉，回傳刪掉幾條 */
function mkSweep(item) {
  const M = item.marks; if (!Array.isArray(M) || !M.length) return 0;
  const K = new Set([...(item.assemblyItems || []).map(p => 'wood:' + p.instanceId), ...(item.extraLayers || []).map(l => 'layer:' + l.id), ...(item.site || []).map(x => 'site:' + x.id)]), keep = M.filter(m => K.has(m.own.k + ':' + m.own.id)), n = M.length - keep.length;
  if (n) item.marks = keep;
  return n;
}
/* 房間重建（buildRoom 會換掉牆的 id）：牆上的墨線依舊名字找新的同名房間物件，轉進新牆局部座標；不在新牆上的刪掉 */
function mkRoomRemap(item, cat) {
  const r = { moved: 0, gone: 0 }; if (!cat || !Array.isArray(item.marks) || !item.marks.length) return r;
  const has = new Set((item.site || []).map(x => x.id)), out = [];
  item.marks.forEach(m => {
    if (m.own.k !== 'site' || has.has(m.own.id)) return out.push(m);
    const o = cat.get('site:' + m.own.id), nw = o && o.room ? (item.site || []).find(x => x.room && x.name === o.name) : null;
    if (!nw) return out.push(m);
    const s = dtSolidOf('site', nw), tmp = { ...m, own: { k: 'site', id: nw.id }, a: mkW2L(s, mkL2W(o, m.a)), b: mkW2L(s, mkL2W(o, m.b)), dm: s.dm }, nm = mkRebase(tmp, null, s);
    if (nm) { out.push(nm); r.moved++; } else r.gone++;
  });
  item.marks = out; return r;
}
/* 存檔前整理：房間重建轉移 → 尺寸變了的擁有者 mkRebase → 孤兒清掉。回傳 {room, roomGone, cut, swept} */
function mkFix(item, cat) {
  const r = { room: 0, roomGone: 0, cut: 0, swept: 0 }; if (!item || !Array.isArray(item.marks) || !item.marks.length) return r;
  const rm = mkRoomRemap(item, cat); r.room = rm.moved; r.roomGone = rm.gone;
  const own = new Map(), out = [];
  item.marks.forEach(m => {
    const key = m.own.k + ':' + m.own.id; if (!own.has(key)) own.set(key, mkOwner(item, m.own));
    const s = own.get(key); if (!s || s.dm.every((v, i) => Math.abs(v - m.dm[i]) < 0.02)) return out.push(m);
    const nm = mkRebase(m, (cat && cat.get(key)) || null, s); if (nm) out.push(nm); else r.cut++;
  });
  item.marks = out; r.swept = mkSweep(item); return r;
}
/* 複製料時墨線跟著複製：pairs＝[[舊 own, 新 own, 新 stepId], …]，回傳複製幾條（上限 3000） */
function mkCopy(item, pairs) {
  const M = Array.isArray(item.marks) ? item.marks : []; if (!M.length || !pairs || !pairs.length) return 0;
  const add = [];
  pairs.forEach(([o, nw, st]) => M.forEach(m => { if (m.own.k === o.k && m.own.id === o.id) add.push({ ...m, id: uid('mk'), stepId: st || m.stepId, own: { k: nw.k, id: nw.id }, a: [...m.a], b: [...m.b], dm: [...m.dm] }); }));
  const room = Math.max(0, 3000 - M.length), n = Math.min(add.length, room);
  item.marks = M.concat(add.slice(0, n)); return n;
}
function mkStepDel(item, ids) {
  const M = item.marks; if (!Array.isArray(M) || !M.length) return 0;
  const S = new Set(ids), keep = M.filter(m => !S.has(m.stepId)), n = M.length - keep.length;
  if (n) item.marks = keep;
  return n;
}
function mkStepMove(item, ids, to) {
  const S = new Set(ids); let n = 0;
  (item.marks || []).forEach(m => { if (S.has(m.stepId) && m.stepId !== to) { m.stepId = to; n++; } });
  return n;
}
'''
R("\nconst sanitizeCommonLayersList = (arr) =>", FN.rstrip('\n') + "\nconst sanitizeCommonLayersList = (arr) =>")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119A ok')
