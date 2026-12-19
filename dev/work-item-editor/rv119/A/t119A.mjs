// 119A 單元測試（規格 dp/spec.md 十、測試計畫 node 部分）：基準面／雷射＋墨線的純函式與 validateWorkItem 白名單
// 執行（在 scratchpad）：MOD=mod87.mjs node rv119/A/t119A.mjs
import { N, OLD, ok, done, uidReset, THREE } from './h119.mjs';
const { dtClean, mkClean, dtRot, dtSolidOf, dtSolids, dtVisKeys, dtPlane, dtBasis, dtProj, dtBoxSegs, laserVis, dtLaser, dtFaceName, dtFromFace, dtAutoName, mkW2L, mkL2W, mkOwner, mkFromSeg, mkRebase, mkCatch, mkSweep, mkRoomRemap, mkFix, mkCopy, mkStepDel, mkStepMove, validateWorkItem, poseT } = N;
const H = await import(process.env.KIT_URL + 'h108.mjs');
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len3 = (a) => Math.hypot(a[0], a[1], a[2]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dist = (a, b) => len3(sub(a, b));
const segLen = (g) => dist(g.a, g.b), near = (a, b, t = 0.01) => Math.abs(a - b) <= t;
let seed = 12345; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, rr = (a, b) => a + (b - a) * rnd();
const wood = (id, length, h, w, pos, rot = [0, 0, 0], x = {}) => ({ instanceId: id, stepId: 's1', cutReqId: 'c', name: id, w, h, length, pos, rot, color: '#e09f3e', ...x });
const layer = (id, w, h, d, pos, rot = [0, 0, 0]) => ({ id, stepId: 's1', name: id, w, h, d, pos, rot, color: '#a78bfa', opacity: 0.9 });
const site = (id, size, pos, x = {}) => ({ id, name: id, size, pos, ...x });
const T = 150, room = (W, D, Hh, x0 = -W / 2, z0 = -D / 2, ids = 'r', skip = []) => { const cx = x0 + W / 2, cz = z0 + D / 2, L = [['房間・地板', [W + T * 2, T, D + T * 2], [cx, -T / 2, cz]], ['房間・天花樓板', [W + T * 2, T, D + T * 2], [cx, Hh + T / 2, cz]], ['房間・後牆', [W + T * 2, Hh, T], [cx, Hh / 2, cz - D / 2 - T / 2]], ['房間・前牆', [W + T * 2, Hh, T], [cx, Hh / 2, cz + D / 2 + T / 2]], ['房間・左牆', [T, Hh, D], [cx - W / 2 - T / 2, Hh / 2, cz]], ['房間・右牆', [T, Hh, D], [cx + W / 2 + T / 2, Hh / 2, cz]]]; return L.filter(([n]) => !skip.includes(n)).map(([name, size, pos], i) => ({ id: ids + i, name, size, pos, room: 1 })); };
const item = (x = {}) => ({ id: 'I', name: 't', rawMaterials: [], cutRequests: [], assemblyItems: [], extraLayers: [], fasteners: [], notes: [], dims: [], site: [], assemblySteps: [{ id: 's1', title: '一', desc: '', phase: '' }, { id: 's2', title: '二', desc: '', phase: '' }], ...x });
const total = (L) => L.reduce((t, g) => t + segLen(g), 0);
const W2 = (s, p) => mkL2W(s, p);

/* 1. dtPlane、dtBasis */
{
  const D = [{ ax: 'y', v: 1000 }, { ax: 'x', v: 1200 }, { ax: 'z', v: -300 }, { ax: 'n', n: [1, 2, 3], v: 7 }, { ax: 'n', n: [0.1, 0.99, 0.05], v: 7 }];
  for (let i = 0; i < 20; i++) D.push({ ax: 'n', n: [rr(-1, 1), rr(-1, 1), rr(-1, 1)], v: rr(-500, 500) });
  D.forEach(d => { const pl = dtPlane(d), [U, V] = dtBasis(pl.n); ok(near(len3(pl.n), 1, 1e-12) && near(len3(U), 1, 1e-12) && near(len3(V), 1, 1e-12), '1 單位長度', d); ok(Math.abs(dot(U, V)) < 1e-12 && Math.abs(dot(U, pl.n)) < 1e-12 && Math.abs(dot(V, pl.n)) < 1e-12, '1 兩兩正交', d); ok(pl.c === d.v, '1 c=v'); });
  ok(JSON.stringify(dtPlane(D[0]).n) === '[0,1,0]' && JSON.stringify(dtBasis([0, 1, 0])) === '[[1,0,0],[0,0,1]]', '1 水平 U=+X V=+Z');
  ok(JSON.stringify(dtPlane(D[1]).n) === '[1,0,0]' && dtBasis([1, 0, 0])[1].join() === '0,1,0' && dtBasis([1, 0, 0])[0][1] === 0, '1 直立 X：U 水平 V=+Y');
  ok(JSON.stringify(dtPlane(D[2]).n) === '[0,0,1]' && dtBasis([0, 0, 1])[1].join() === '0,1,0' && dtBasis([0, 0, 1])[0][1] === 0, '1 直立 Z：U 水平 V=+Y');
  const n4 = dtPlane(D[3]).n, b4 = dtBasis(n4); ok(Math.abs(b4[0][1]) < 1e-12 && near(dot(b4[1], [0, 1, 0]), Math.sqrt(1 - n4[1] ** 2), 1e-9), '1 ax=n：|n.y|<0.9 時 U 水平');
  const b5 = dtBasis(dtPlane(D[4]).n); ok(Math.abs(b5[0][0]) < 1e-12, '1 ax=n：|n.y|≥0.9 時 e=+X，U ⟂ X');
  ok(JSON.stringify(dtProj({ n: [0, 1, 0], c: 1000 }, [5, 3, 7])) === '[5,1000,7]', '1 dtProj');
}

/* 2. dtBoxSegs */
{
  const st = dtSolidOf('wood', wood('A', 2400, 33, 27, [100, 1200, 50], [0, 0, Math.PI / 2])), pl = dtPlane({ ax: 'y', v: 1000 }), L = dtBoxSegs(pl, st);
  ok(L.length === 4, '2 立著的角材被 y=1000 切成 4 段', L.length); ok(near(total(L.map(g => ({ a: W2(st, g.a), b: W2(st, g.b) }))), 2 * (33 + 27), 1e-9), '2 總長 = 2(h+w)', total(L));
  ok(L.map(g => g.f).sort().join() === '+y,+z,-y,-z', '2 f 正確（±y ±z）', L.map(g => g.f));
  ok(L.every(g => near(W2(st, g.a)[1], 1000, 1e-9) && near(W2(st, g.b)[1], 1000, 1e-9)), '2 端點都在 y=1000');
  // 斜 30°＋繞 z 轉 20° 的料，隨機 200 個平面
  const sk = dtSolidOf('wood', wood('S', 1800, 45, 90, [300, 900, -200], [Math.PI / 6, 0, 20 * Math.PI / 180])); let bad = 0, cut = 0, segs = 0, badTxt = '';
  for (let k = 0; k < 200; k++) {
    const n = [rr(-1, 1), rr(-1, 1), rr(-1, 1)], Ln = len3(n), nn = n.map(x => x / Ln), ext = sk.h.reduce((t, h, i) => t + h * Math.abs(dot(nn, [sk.R[i], sk.R[3 + i], sk.R[6 + i]])), 0), c = dot(nn, sk.pos) + rr(-1.2, 1.2) * ext, p = { n: nn, c }, G = dtBoxSegs(p, sk);
    if (G.length) cut++; segs += G.length;
    const inside = Math.abs(c - dot(nn, sk.pos)) < ext - 0.1; if (inside && (G.length < 3 || G.length > 6)) { bad++; badTxt = 'n=' + G.length; }
    G.forEach(g => { for (const q of [g.a, g.b]) { const w = W2(sk, q), i = 'xyz'.indexOf(g.f[1]), sg = g.f[0] === '-' ? -1 : 1; if (Math.abs(dot(nn, w) - c) >= 1e-6) { bad++; badTxt = 'plane ' + (dot(nn, w) - c); } if (Math.abs(q[i] - sg * sk.h[i]) > 1e-6 || q.some((v, j) => Math.abs(v) > sk.h[j] + 1e-6)) { bad++; badTxt = 'surf'; } } if (segLen(g) < 0.05) { bad++; badTxt = 'short'; } });
  }
  ok(bad === 0, '2 斜料×200 平面：端點都在平面上（<1e-6）也都在盒面上、切到時 3–6 段', badTxt); ok(cut > 100 && segs > 300, '2 斜料：有足夠多的平面切到', cut + '/' + segs);
  // 平面剛好在料頂面 → cop；在料外 0.1mm → 0 段
  const fl = dtSolidOf('wood', wood('F', 1200, 33, 27, [0, 500, 0])), top = dtBoxSegs(dtPlane({ ax: 'y', v: 516.5 }), fl);
  ok(top.length === 4 && top.every(g => g.cop === 1 && g.f === '+y'), '2 平面＝料頂面：回傳頂面四邊 cop', top.map(g => g.f + g.cop));
  ok(near(total(top), 2 * (1200 + 27), 1e-9), '2 cop 四邊總長＝頂面周長');
  ok(dtBoxSegs(dtPlane({ ax: 'y', v: 516.6 }), fl).length === 0, '2 平面在料外 0.1mm：0 段');
  ok(dtBoxSegs(dtPlane({ ax: 'y', v: 483.5 }), fl).every(g => g.cop && g.f === '-y'), '2 平面＝料底面：底面 cop');
  // 剛好切過稜線：繞 z 轉 45° 的料，水平面只碰到最上面那條稜
  const dg = dtSolidOf('wood', wood('D', 1000, 40, 60, [0, 0, 0], [0, 0, Math.PI / 4])), yTop = 500 * Math.SQRT1_2 + 20 * Math.SQRT1_2, eg = dtBoxSegs({ n: [0, 1, 0], c: yTop }, dg);
  ok(eg.length === 1 && near(segLen(eg[0]), 60, 1e-6) && eg[0].f2, '2 平面只碰到一條稜：只有 1 段、長度＝寬、標 f2', eg);
  // 斜面剛好穿過兩條對角稜：矩形 4 段，沒有重複段、沒有長度 0 的段
  const cube = dtSolidOf('site', site('C', [100, 100, 100], [0, 0, 0])), dp = { n: [0, Math.SQRT1_2, Math.SQRT1_2], c: 0 }, dgs = dtBoxSegs(dp, cube);
  const key = (g) => [g.a, g.b].map(p => p.map(v => v.toFixed(4)).join(',')).sort().join('|');
  ok(dgs.length === 4 && new Set(dgs.map(key)).size === 4 && dgs.every(g => segLen(g) > 0.05), '2 斜面穿過兩條對角稜：4 段不重複、無 0 長', dgs.map(key));
  ok(near(total(dgs), 2 * 100 + 2 * 100 * Math.SQRT2, 1e-6), '2 對角切口周長正確', total(dgs));
  ok(dgs.filter(g => g.f2).length === 2, '2 兩條稜段各標一次 f2');
  // 板材、現場物件各一例
  const ly = dtSolidOf('layer', layer('L1', 600, 12, 1200, [0, 600, -100], [Math.PI / 2, 0, 0])), lg = dtBoxSegs(dtPlane({ ax: 'y', v: 1000 }), ly);
  ok(lg.length === 4 && near(total(lg), 2 * (600 + 12), 1e-9), '2 立起來的板材：4 段、周長 2(w+h)', total(lg));
  const wl = dtSolidOf('site', site('W', [3000, 2400, 150], [0, 1200, -1500])), wg = dtBoxSegs(dtPlane({ ax: 'y', v: 1000 }), wl);
  ok(wg.length === 4 && near(total(wg), 2 * (3000 + 150), 1e-9), '2 現場牆：4 段、周長 2(長+厚)', total(wg));
  ok(dtBoxSegs(dtPlane({ ax: 'x', v: 0 }), wl).length === 4 && near(total(dtBoxSegs(dtPlane({ ax: 'x', v: 0 }), wl)), 2 * (2400 + 150), 1e-9), '2 現場牆被 X 面切');
}

/* 3. laserVis */
const visOf = (r, id) => r.vis.filter(v => v.id === id), lenOf = (r, id) => visOf(r, id).reduce((t, v) => t + dist(v.a, v.b), 0);
{
  const W = 4000, D = 3000, Hh = 2400, it = item({ site: room(W, D, Hh) }), S = dtSolids(it, null), pl = dtPlane({ ax: 'y', v: 1000 });
  for (const o of [[0, 1000, 0], [300, 1000, -200], [-1700, 1200, 1100]]) { const r = laserVis(pl, o, S); ok(near(total(r.vis), 2 * (W + D), 0.5), '3 房間內打一圈：可見總長＝房間內周長', [o, total(r.vis)]); ok(r.n === 4 && r.inside.length === 0, '3 照到 4 面牆', r.n); ok(r.vis.every(v => Math.abs(v.a[1] - 1000) < 1e-9), '3 雷射線在 y=1000'); }
  // 加一根柱子：後牆上的缺口＝相似三角形
  const col = site('柱', [100, Hh, 100], [0, Hh / 2, -1000]), S2 = dtSolids(item({ site: [...room(W, D, Hh), col] }), null), r2 = laserVis(pl, [0, 1000, 0], S2), back = 'r2';
  const gap = W - lenOf(r2, back), want = 100 * 1500 / 950;
  ok(near(gap, want, 0.5), '3 柱子在後牆的陰影＝相似三角形', [gap, want]); ok(near(lenOf(r2, '柱'), 100, 1e-6), '3 柱子正面 100 全照到', lenOf(r2, '柱'));
  ok(visOf(r2, back).every(v => Math.abs(v.a[0]) >= want / 2 - 0.5 && Math.abs(v.b[0]) >= want / 2 - 0.5), '3 陰影區沒有雷射線');
  // 兩支料前後排
  const fr = wood('前', 400, 33, 27, [0, 1000, -500]), bk = wood('後', 1000, 33, 27, [0, 1000, -1000]), r3 = laserVis(pl, [0, 1000, 0], dtSolids(item({ assemblyItems: [fr, bk] }), null)), hid = 200 * 986.5 / 486.5;
  ok(near(lenOf(r3, '後'), 1000 - 2 * hid, 0.5), '3 前後兩支料：後面那支露出的長度正確', [lenOf(r3, '後'), 1000 - 2 * hid]); ok(near(lenOf(r3, '前'), 400, 1e-6), '3 前面那支正面全照到');
  ok(visOf(r3, '後').every(v => Math.min(Math.abs(v.a[0]), Math.abs(v.b[0])) >= hid - 0.5), '3 後面那支被擋住的部分不顯示');
  // 兩支料共邊（並排貼齊）：接縫沒有碎片
  for (const ox of [10, -10, 0.3]) { const A = site('A', [300, 200, 100], [-150, 1000, -550]), B = site('B', [300, 200, 100], [150, 1000, -550]), r4 = laserVis(pl, [ox, 1000, 0], dtSolids(item({ site: [A, B] }), null)); ok(r4.vis.length === 2 && r4.vis.every(v => v.f === '+z') && near(total(r4.vis), 600, 1e-6), '3 共邊兩塊：只有兩段正面、總長 600、接縫沒有碎片', [ox, r4.vis.map(v => v.id + v.f + dist(v.a, v.b).toFixed(3))]); }
  // 雷射點在料裡面：那支料排除並回報
  const inn = wood('角材 A', 1200, 33, 27, [0, 1000, 0]), r5 = laserVis(pl, [100, 1000, 3], dtSolids(item({ assemblyItems: [inn], site: room(W, D, Hh) }), null));
  ok(r5.inside.length === 1 && r5.inside[0] === '角材 A' && visOf(r5, '角材 A').length === 0, '3 雷射點在料裡面：排除並回報名字', r5.inside); ok(near(total(r5.vis), 2 * (W + D), 0.5), '3 排除後照常打到四面牆');
  const r5b = laserVis(pl, [600, 1000, 0], dtSolids(item({ assemblyItems: [inn] }), null)); ok(r5b.inside.length === 0, '3 雷射點剛好在料表面（端面）上：當作在外面');
  const r5c = laserVis(pl, [599.7, 1000, 0], dtSolids(item({ assemblyItems: [inn] }), null)); ok(r5c.inside.length === 0, '3 在表面內 0.3mm（容許 −0.5mm）：當作在外面');
  // 段跨過 ±π：結果跟沒跨的一樣
  const L = site('L', [100, 500, 1000], [-1000, 1000, 0]), Rr = site('R', [100, 500, 1000], [1000, 1000, 0]), rl = laserVis(pl, [0, 1000, 0], dtSolids(item({ site: [L] }), null)), rrr = laserVis(pl, [0, 1000, 0], dtSolids(item({ site: [Rr] }), null));
  ok(rl.vis.length === 1 && rrr.vis.length === 1 && near(total(rl.vis), total(rrr.vis), 1e-6) && near(total(rl.vis), 1000, 1e-6), '3 段跨過 ±π：合併成一段、長度跟沒跨的相同', [rl.vis.length, total(rl.vis), total(rrr.vis)]);
  const rv = laserVis(pl, [0, 1000, 0], dtSolids(item({ site: [L, Rr] }), null)); ok(near(total(rv.vis), 2000, 1e-6) && rv.vis.length === 2, '3 兩側都有：各一段');
  // 平手：結果穩定、可重現（id 小的、wood 優先）
  const b1 = wood('b1', 600, 33, 27, [0, 1000, -800]), b2 = wood('b2', 600, 33, 27, [0, 1000, -800]), s3 = site('s0', [600, 33, 27], [0, 1000, -800]);
  const t1 = laserVis(pl, [0, 1000, 0], [dtSolidOf('wood', b2), dtSolidOf('wood', b1), dtSolidOf('site', s3)]), t2 = laserVis(pl, [0, 1000, 0], [dtSolidOf('site', s3), dtSolidOf('wood', b1), dtSolidOf('wood', b2)]);
  ok(t1.vis.length === 1 && t1.vis[0].id === 'b1' && t2.vis.length === 1 && t2.vis[0].id === 'b1', '3 平手：wood 優先、id 小的優先、不受順序影響', [t1.vis.map(v => v.id), t2.vis.map(v => v.id)]);
  ok(JSON.stringify(t1.vis.map(v => [v.id, v.f, v.a, v.b])) === JSON.stringify(t2.vis.map(v => [v.id, v.f, v.a, v.b])), '3 平手：兩次結果逐字相同');
  // 直立面（X）的雷射：打在牆上是垂直線
  const rx = laserVis(dtPlane({ ax: 'x', v: 500 }), [500, 1000, 0], dtSolids(item({ site: room(W, D, Hh) }), null)); ok(near(total(rx.vis), 2 * (D + Hh), 0.5) && rx.vis.every(v => near(v.a[0], 500, 1e-9)), '3 直立 X 面：可見總長＝房間剖面周長', total(rx.vis));
  // 碎片下限
  ok(laserVis(pl, [0, 1000, 0], S2).vis.every(v => dist(v.a, v.b) >= 0.5), '3 小於 0.5mm 的碎片丟掉');
}

/* 3h. 取樣對照：隨機 30 個盒子 × 50 組，每組 3600 條射線，第一個打到的 own、f 都要落在解析結果的可見段上 */
{
  let rays = 0, hits = 0, miss = 0, front = 0, empty = 0, txt = '';
  for (let gi = 0; gi < 50; gi++) {
    const kinds = ['wood', 'layer', 'site'], sol = [];
    for (let b = 0; b < 30; b++) {
      const k = kinds[Math.floor(rnd() * 3)], pos = [rr(-1500, 1500), rr(-300, 1800), rr(-1500, 1500)], dm = [rr(20, 900), rr(20, 900), rr(20, 900)], rot = k === 'site' ? [0, 0, 0] : gi % 5 === 0 ? [0, 0, 0] : [rr(-3, 3), rr(-3, 3), rr(-3, 3)];
      sol.push(k === 'wood' ? dtSolidOf('wood', wood('w' + b, dm[0], dm[1], dm[2], pos, rot)) : k === 'layer' ? dtSolidOf('layer', layer('l' + b, dm[0], dm[1], dm[2], pos, rot)) : dtSolidOf('site', site('s' + b, dm, pos)));
    }
    const ty = gi % 4, d = ty === 0 ? { ax: 'y', v: rr(0, 1200) } : ty === 1 ? { ax: 'x', v: rr(-500, 500) } : ty === 2 ? { ax: 'z', v: rr(-500, 500) } : { ax: 'n', n: [rr(-1, 1), rr(-1, 1), rr(-1, 1)], v: rr(-300, 300) };
    const pl = dtPlane(d), [U, V] = dtBasis(pl.n), O = dtProj(pl, [rr(-400, 400), rr(300, 1200), rr(-400, 400)]), res = laserVis(pl, O, sol, null, { min: 0 });
    const exc = new Set(sol.filter(s => { const l = mkW2L(s, O); return l.every((v, i) => Math.abs(v) < s.h[i] - 0.5); }).map(s => s.id));
    ok(exc.size === res.inside.length, '3h 排除的物件數一致', [gi, exc.size, res.inside]);
    const ph = Math.PI * 2 * rnd();
    for (let r = 0; r < 3600; r++) {
      rays++; const a = ph + (r + 0.5) * Math.PI * 2 / 3600, Dd = [0, 1, 2].map(i => U[i] * Math.cos(a) + V[i] * Math.sin(a));
      let bt = Infinity, bs = null, bf = '', bl = null;
      for (const s of sol) {
        if (exc.has(s.id)) continue; const ol = mkW2L(s, O), dl = mkW2L({ pos: [0, 0, 0], R: s.R }, Dd); let tn = -Infinity, tf = Infinity, fa = '', no = false;
        for (let i = 0; i < 3; i++) { if (Math.abs(dl[i]) < 1e-12) { if (Math.abs(ol[i]) > s.h[i]) no = true; continue; } let t1 = (-s.h[i] - ol[i]) / dl[i], t2 = (s.h[i] - ol[i]) / dl[i]; if (t1 > t2) [t1, t2] = [t2, t1]; if (t1 > tn) { tn = t1; fa = (dl[i] > 0 ? '-' : '+') + 'xyz'[i]; } if (t2 < tf) tf = t2; }
        if (no || tn > tf || !(tn > 1e-9)) continue; if (tn < bt) { bt = tn; bs = s; bf = fa; bl = ol.map((v, i) => v + tn * dl[i]); }
      }
      const vs = res.vis;
      if (!bs) { empty++; const cross = vs.some(v => { const A = sub(v.a, O), B = sub(v.b, O), a2 = [dot(A, U), dot(A, V)], b2 = [dot(B, U), dot(B, V)], w = [b2[0] - a2[0], b2[1] - a2[1]], c = Math.cos(a), sn = Math.sin(a), den = c * w[1] - sn * w[0]; if (Math.abs(den) < 1e-12) return false; const t = (a2[0] * w[1] - a2[1] * w[0]) / den, u = (a2[0] * sn - a2[1] * c) / den; return t > 0 && u > 1e-6 && u < 1 - 1e-6; }); if (cross) { miss++; txt = `g${gi} r${r} 沒打到東西卻有可見段`; } continue; }
      hits++; const Hp = O.map((v, i) => v + bt * Dd[i]), edge = bl.filter((v, i) => Math.abs(v) >= bs.h[i] - 1e-4).length >= 2;
      const okv = vs.some(v => { if (v.id !== bs.id || (!edge && v.f !== bf)) return false; const ab = sub(v.b, v.a), L2 = dot(ab, ab), u = Math.max(0, Math.min(1, dot(sub(Hp, v.a), ab) / L2)); return dist(Hp, v.a.map((x, i) => x + u * ab[i])) < 0.01; });
      if (!okv) { miss++; txt = `g${gi} r${r} 打到 ${bs.id}${bf} t=${bt.toFixed(3)} 不在可見段上`; }
      const inFront = vs.some(v => { const A = sub(v.a, O), B = sub(v.b, O), a2 = [dot(A, U), dot(A, V)], b2 = [dot(B, U), dot(B, V)], w = [b2[0] - a2[0], b2[1] - a2[1]], c = Math.cos(a), sn = Math.sin(a), den = c * w[1] - sn * w[0]; if (Math.abs(den) < 1e-12) return false; const t = (a2[0] * w[1] - a2[1] * w[0]) / den, u = (a2[0] * sn - a2[1] * c) / den; return t > 0 && t < bt - 0.01 && u > 1e-6 && u < 1 - 1e-6; });
      if (inFront) { front++; txt = `g${gi} r${r} 第一個打到的前面還有可見段`; }
    }
  }
  ok(miss === 0 && front === 0, '3h 取樣對照：每條射線第一個打到的 own、f 都落在可見段上、前面沒有多出來的段', { rays, hits, empty, miss, front, txt });
  ok(rays === 180000 && hits > 60000, '3h 取樣量足夠', { rays, hits });
}

/* 4. mkW2L、mkL2W 來回；改 pos、rot（含整組旋轉 90°）後世界端點＝poseT */
{
  let worst = 0, wp = 0;
  for (let k = 0; k < 300; k++) {
    const own = { pos: [rr(-2000, 2000), rr(-2000, 2000), rr(-2000, 2000)], rot: [rr(-3, 3), rr(-3, 3), rr(-3, 3)] }, p = [rr(-500, 500), rr(-50, 50), rr(-50, 50)], w = mkL2W(own, p), back = mkW2L(own, w); worst = Math.max(worst, dist(back, p));
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...own.rot)), v = new THREE.Vector3(...p).applyMatrix4(m).add(new THREE.Vector3(...own.pos)); worst = Math.max(worst, dist([v.x, v.y, v.z], w));
    const nw = { pos: [rr(-2000, 2000), rr(-2000, 2000), rr(-2000, 2000)], rot: [rr(-3, 3), rr(-3, 3), rr(-3, 3)] }; wp = Math.max(wp, dist(mkL2W(nw, p), poseT(own, nw)(w)));
  }
  ok(worst < 0.01, '4 局部↔世界來回誤差 <0.01mm，且與 THREE Euler XYZ 一致', worst); ok(wp < 0.087, '4 改 pos、rot 後世界端點＝poseT（poseT 每軸取 0.1mm，三軸合計誤差 ≤0.0866）', wp);
  const own = { pos: [500, 300, -200], rot: [0.2, 0.4, 0] }, p = [100, 16.5, -5], W = mkL2W(own, p), piv = [0, 0, 0], q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), np = new THREE.Vector3(...own.pos).sub(new THREE.Vector3(...piv)).applyQuaternion(q).add(new THREE.Vector3(...piv)), ne = new THREE.Euler().setFromQuaternion(q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...own.rot))));
  const g = { pos: [np.x, np.y, np.z], rot: [ne.x, ne.y, ne.z] }, wv = new THREE.Vector3(...W).applyQuaternion(q);
  ok(dist(mkL2W(g, p), [wv.x, wv.y, wv.z]) < 0.01 && dist(mkL2W(g, p), poseT(own, g)(W)) < 0.08, '4 整組繞 Y 轉 90°：墨線世界端點跟著轉、＝poseT');
  ok(JSON.stringify(mkW2L({ pos: [1, 2, 3] }, [11, 22, 33])) === '[10,20,30]' && dtRot(undefined).every((v, i) => v === [1, 0, 0, 0, 1, 0, 0, 0, 1][i]), '4 現場物件：局部＝世界−pos');
}

/* 5. mkRebase（拉伸、改 h、縮短到墨線外面＋復原） */
{
  const s0 = wood('A', 2400, 33, 27, [0, 500, 0]), own0 = dtSolidOf('wood', s0), mk = { id: 'mk1', stepId: 's1', own: { k: 'wood', id: 'A' }, f: '+y', a: [500, 16.5, -13.5], b: [500, 16.5, 13.5], dm: [2400, 33, 27] }, w0 = mkL2W(own0, mk.a);
  const negS = dtSolidOf('wood', { ...s0, length: 3000, pos: [300, 500, 0] }), r1 = mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, negS);
  ok(r1 && near(dist(mkL2W(negS, r1.a), w0), 0, 0.06) && near(r1.a[0] + 1500, 1700, 0.06), '5 負端固定拉長：墨線到負端距離不變', r1 && r1.a); ok(r1 && r1.dm.join() === '3000,33,27', '5 dm 更新成新尺寸');
  const posS = dtSolidOf('wood', { ...s0, length: 3000, pos: [-300, 500, 0] }), r2 = mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, posS);
  ok(r2 && near(dist(mkL2W(posS, r2.a), w0), 0, 0.06) && near(1500 - r2.a[0], 700, 0.06), '5 正端固定拉長：墨線到正端距離不變', r2 && r2.a);
  const bothS = dtSolidOf('wood', { ...s0, length: 3000, pos: [0, 500, 0] }), r3 = mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, bothS); ok(r3 && r3.a[0] === 500, '5 兩端都動：以中心為準', r3 && r3.a);
  const r4 = mkRebase(mk, null, dtSolidOf('wood', { ...s0, length: 3000 })); ok(r4 && r4.a[0] === 800 && r4.b[0] === 800, '5 沒有快照：跟著近端（正端）走', r4 && r4.a);
  const r4b = mkRebase({ ...mk, a: [-500, 16.5, -13.5], b: [-500, 16.5, 13.5] }, null, dtSolidOf('wood', { ...s0, length: 3000 })); ok(r4b && r4b.a[0] === -800, '5 沒有快照：在負端那半邊就跟著負端走', r4b && r4b.a);
  const rot = [0.3, 0.7, -0.2], sr = wood('B', 2400, 33, 27, [100, 200, 300], rot), srS = dtSolidOf('wood', sr), ax = [srS.R[0], srS.R[3], srS.R[6]], nsr = { ...sr, length: 2000, pos: sr.pos.map((v, i) => v - ax[i] * 200) }, r5 = mkRebase(mk, { pos: sr.pos, rot, dm: [2400, 33, 27] }, dtSolidOf('wood', nsr));
  ok(r5 && near(dist(mkL2W(dtSolidOf('wood', nsr), r5.a), mkL2W(srS, mk.a)), 0, 0.06), '5 斜放的料、正端固定縮短：墨線世界位置不變');
  const hS = dtSolidOf('wood', { ...s0, h: 40 }), r6 = mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, hS); ok(r6 && r6.a[1] === 20 && r6.b[1] === 20, '5 改 h：墨線仍貼在頂面', r6 && r6.a);
  const wS = dtSolidOf('wood', { ...s0, w: 20 }), r7 = mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, wS); ok(r7 && r7.a[2] === -10 && r7.b[2] === 10, '5 改 w：墨線裁進料內', r7 && [r7.a, r7.b]);
  ok(mkRebase(mk, { pos: s0.pos, rot: s0.rot, dm: [2400, 33, 27] }, dtSolidOf('wood', { ...s0, length: 800, pos: [-800, 500, 0] })) === null, '5 縮短到墨線外面：回傳 null');
  // 經 mkFix＋harness 的 pushUndoSnapshot/performUndo：被刪掉並計數，undo 後回來
  const it = H.newItem({ assemblyItems: [{ ...s0, stepId: 's1', cutReqId: 'c', color: '#e09f3e' }], marks: [{ ...mk }, { ...mk, id: 'mk2', a: [-1100, 16.5, -13.5], b: [-1100, 16.5, 13.5] }] });
  H.api.pushUndoSnapshot('改長度'); const cat = mkCatch(H.cur()); const p = H.cur().assemblyItems[0]; p.length = 800; p.pos = [-800, 500, 0];
  const fx = mkFix(H.cur(), cat); ok(fx.cut === 1 && H.cur().marks.length === 1 && H.cur().marks[0].id === 'mk2' && H.cur().marks[0].a[0] === -300, '5 縮短：外面那條刪除並計數、裡面那條跟著負端', [fx, H.cur().marks]);
  H.api.performUndo(); ok(H.cur().marks.length === 2 && H.cur().marks[0].a[0] === 500 && H.cur().assemblyItems[0].length === 2400, '5 復原後墨線回來', H.cur().marks);
  ok(cat.get('wood:A').dm.join() === '2400,33,27' && cat.get('wood:A').name === 'A', '5 mkCatch 記下擁有者姿態與名字');
  ok(mkCatch(item()) === null, '5 沒有墨線時 mkCatch 回傳 null');
  void it;
}

/* 6. mkRoomRemap：建房 → 後牆彈線 → 改房間尺寸重建 → 墨線轉到新的「房間・後牆」；刪後牆再重建 → 清掉 */
{
  const W = 4000, D = 3000, Hh = 2400, it = item({ site: room(W, D, Hh, -2000, -1500, 'old') }), bw = it.site.find(x => x.name === '房間・後牆'), sb = dtSolidOf('site', bw);
  const seg = dtBoxSegs(dtPlane({ ax: 'y', v: 1000 }), sb).find(g => g.f === '+z'), m0 = { id: 'mk1', stepId: 's1', ...mkFromSeg({ ...seg, s: sb }) }; delete m0.dup; it.marks = [m0];
  const wA = mkL2W(sb, m0.a), wB = mkL2W(sb, m0.b);
  ok(near(wA[1], 1000, 1e-9) && near(wA[2], -1500, 1e-9) && near(dist(wA, wB), W + 2 * T, 1e-9), '6 後牆上彈線：在室內面 y=1000', [wA, wB]);
  const cat = mkCatch(it); it.site = room(5000, 3200, 2600, -2000, -1500, 'new'); const fx = mkFix(it, cat), nb = it.site.find(x => x.name === '房間・後牆'), m1 = it.marks[0];
  ok(fx.room === 1 && it.marks.length === 1 && m1.own.id === nb.id && m1.f === '+z', '6 改房間尺寸重建：墨線轉到新的後牆', [fx, m1]);
  const ns = dtSolidOf('site', nb), a1 = mkL2W(ns, m1.a), b1 = mkL2W(ns, m1.b); ok(near(a1[1], 1000, 0.06) && near(b1[1], 1000, 0.06) && near(a1[2], -1500, 0.06) && near(b1[2], -1500, 0.06) && near(Math.min(a1[0], b1[0]), -2150, 0.06) && near(Math.max(a1[0], b1[0]), 2150, 0.06), '6 新位置合理：高度不變、貼在新牆室內面、長度裁到原本範圍', [a1, b1]);
  ok(m1.dm.join() === ns.dm.join(), '6 dm 更新成新牆尺寸');
  const cat2 = mkCatch(it); it.site = room(5000, 3200, 2600, -2000, -1500, 'nb', ['房間・後牆']); const fx2 = mkFix(it, cat2); ok(fx2.roomGone + fx2.swept === 1 && fx2.roomGone === 1 && it.marks.length === 0, '6 刪掉後牆再重建：墨線被清掉（119D：算進「不在新牆上，已移除」）', fx2);
  const it3 = item({ site: room(W, D, Hh, -2000, -1500, 'o3') }), sb3 = dtSolidOf('site', it3.site[2]); it3.marks = [{ id: 'm', stepId: 's1', own: { k: 'site', id: sb3.id }, f: '+z', a: [-1500, 1000 - 1200, 75], b: [-1000, 1000 - 1200, 75], dm: sb3.dm }];
  const c3 = mkCatch(it3); it3.site = room(W, D, Hh, 0, -1500, 'n3'); const fx3 = mkFix(it3, c3); ok(fx3.roomGone === 1 && it3.marks.length === 0, '6 墨線不在新牆範圍內：刪除並計數', fx3);
  const it4 = item({ site: [site('x1', [100, 100, 100], [0, 0, 0])] }); it4.marks = [{ id: 'm', stepId: 's1', own: { k: 'site', id: 'x1' }, f: '+y', a: [0, 50, 0], b: [10, 50, 0], dm: [100, 100, 100] }]; const c4 = mkCatch(it4); it4.site = []; ok(mkRoomRemap(it4, c4).moved === 0 && mkSweep(it4) === 1, '6 不是房間的現場物件不轉移、交給 mkSweep');
}

/* 7. validateWorkItem */
{
  const rich = () => ({ id: 'I9', name: ' 測試工項 ', category: '天花', kerf: 3, rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 3 }], cutRequests: [{ id: 'c', rawId: 'r', name: '主骨', targetLength: 1200, qty: 2 }], assemblySteps: [{ id: 's1', title: '一', desc: 'x', phase: 'A', cam: { p: [1, 2, 3], t: [0, 0, 0] } }, { id: 's2', title: '二' }], assemblyItems: [{ instanceId: 'i1', stepId: 's1', cutReqId: 'c', name: '主骨 1', w: 27, h: 33, length: 1200, pos: [0, 2000, 0], rot: [0, 0, 0], color: '#e09f3e', fg: 'g1' }, { instanceId: 'i2', stepId: 'zz', cutReqId: 'c', w: 27, h: 33, length: 1200, pos: [0, 2000, 400], rot: [0, 0.5, 0] }], fasteners: [{ id: 'f1', stepId: 's1', pos: [0, 0, 0], label: '釘' }], extraLayers: [{ id: 'L', stepId: 's2', name: '板', w: 600, h: 9, d: 1200, pos: [0, 2020, 0], rot: [0, 0, 0], opacity: 0.8 }], notes: [{ id: 'n', stepId: 's1', pos: [1, 1, 1], text: ' 備忘 ' }], dims: [{ id: 'd', stepId: 's1', a: [0, 0, 0], b: [1, 0, 0] }], site: [{ id: 'w', name: '牆', pos: [0, 1200, -1500], size: [3000, 2400, 150], room: 1 }], guides: [{ id: 'g', axis: 'y', v: 1000 }], drawings: [], nodePositions: { s1: { x: 1, y: 2 } }, layoutMode: 'grid', collapsedPhases: ['A'], fixTypes: [{ id: 't', name: '釘', color: '#ff0000' }], stock: [{ id: 'k', name: '板', w: 600, h: 9, d: 1200, qty: 2 }] });
  const olds = [rich(), { name: '最小', rawMaterials: [], cutRequests: [], assemblyItems: [], fasteners: [] }, { ...rich(), datums: [], marks: [] }, { ...rich(), datums: 'x', marks: null }];
  olds.forEach((o, i) => { uidReset(); const a = JSON.stringify(validateWorkItem(JSON.parse(JSON.stringify(o)))); uidReset(); const b = JSON.stringify(OLD.validateWorkItem(JSON.parse(JSON.stringify(o)))); ok(a === b, '7 舊 item 往返：JSON 跟 118 版逐字相同', i); ok(!/"datums"|"marks"/.test(a), '7 沒有新的鍵', i); });
  uidReset(); const once = validateWorkItem(rich()).item, twice = validateWorkItem(JSON.parse(JSON.stringify(once))).item; ok(JSON.stringify(once) === JSON.stringify(twice), '7 往返兩次穩定');
  const DT = [{ id: 'dt1', name: '  一米線  ', ax: 'y', v: 1000, laser: true, o: [0, 1000, 0], hide: 'yes', junk: 1 }, { id: 'dt2', ax: 'n', n: [0, 3, 4], v: 5, src: { k: 'wood', id: 'i1', off: 20, x: 9 } }, { id: 'dt3', ax: 'x', v: 1200, o: [1, 2] }];
  const MK = [{ id: 'mk1', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '+y', a: [100, 16.5, -13.5], b: [100, 16.5, 13.5], dm: [1200, 33, 27], dt: 'dt1', junk: 2 }, { id: 'mk2', stepId: 'nope', own: { k: 'site', id: 'w' }, f: '+z', a: [0, -200, 75], b: [500, -200, 75], dm: [0, 2, 3] }];
  uidReset(); const r = validateWorkItem({ ...rich(), datums: DT, marks: MK }), v = r.item;
  ok(r.ok && v.datums.length === 3 && v.marks.length === 2, '7 含新欄位往返：資料保留', r.reason);
  ok(JSON.stringify(v.datums[0]) === JSON.stringify({ id: 'dt1', name: '一米線', ax: 'y', v: 1000, laser: 1, o: [0, 1000, 0], hide: 1 }), '7 datum：name 去空白、laser/hide 只存 1、多的欄位丟掉', v.datums[0]);
  ok(JSON.stringify(v.datums[1]) === JSON.stringify({ id: 'dt2', ax: 'n', v: 5, n: [0, 0.6, 0.8], src: { k: 'wood', id: 'i1', off: 20 } }), '7 datum ax=n：n 正規化、src 保留', v.datums[1]);
  ok(!('o' in v.datums[2]), '7 datum：o 不是 Vec3 就不留');
  ok(JSON.stringify(v.marks[0]) === JSON.stringify({ id: 'mk1', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '+y', a: [100, 16.5, -13.5], b: [100, 16.5, 13.5], dm: [1200, 33, 27], dt: 'dt1' }), '7 mark 保留且欄位順序固定', v.marks[0]);
  ok(v.marks[1].stepId === 's1' && r.repairs.some(x => /指向不存在的步驟/.test(x)), '7 不存在的 stepId 改到第一步', [v.marks[1].stepId, r.repairs]);
  ok(JSON.stringify(v.marks[1].dm) === JSON.stringify(rich().site.find(x => x.id === 'w').size), '7 dm 不合法：119D 先用擁有者目前的尺寸補上', [v.marks[1].dm, rich().site.find(x => x.id === 'w')?.size]);
  const v2 = validateWorkItem(JSON.parse(JSON.stringify(v))).item; ok(JSON.stringify(v2) === JSON.stringify(v), '7 含新欄位往返兩次穩定');
  const bad = validateWorkItem({ ...rich(), datums: [null, 5, { id: 1, ax: 'y', v: 1 }, { id: 'a', ax: 'q', v: 1 }, { id: 'b', ax: 'y', v: NaN }, { id: 'c', ax: 'y', v: '1' }, { id: 'd', ax: 'n', n: [0, 0, 0], v: 1 }, { id: 'e', ax: 'n', n: [1, 2], v: 1 }, { id: 'f', ax: 'z', v: 3, name: '   ', src: { k: 'bad', id: 'x' } }, { id: 'g', ax: 'y', v: 1, name: 'x'.repeat(40) }], marks: [{ id: 'm0', stepId: 's1', own: { k: 'fastener', id: 'f1' }, f: '+y', a: [0, 0, 0], b: [1, 0, 0] }, { id: 'm1', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: 'top', a: [0, 0, 0], b: [1, 0, 0] }, { id: 'm2', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '+y', a: [0, 0, 2e6], b: [1, 0, 0] }, { id: 'm3', stepId: 's1', own: { k: 'wood' }, f: '+y', a: [0, 0, 0], b: [1, 0, 0] }, { id: 'm4', own: { k: 'wood', id: 'i1' }, f: '+y', a: [0, 0, 0], b: [1, 0, 0] }, { id: 'm5', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '-x', a: [0, 0, 0], b: [0, 1, 0] }] }).item;
  ok(bad.datums.map(d => d.id).join() === 'f,g' && !('name' in bad.datums[0]) && !('src' in bad.datums[0]) && bad.datums[1].name.length === 30, '7 不合法的 datum 被過濾、空名省略、名稱截到 30 字', bad.datums);
  ok(bad.marks.map(m => m.id).join() === 'm5' && bad.marks[0].dm.join() === [rich().assemblyItems.find(p => p.instanceId === 'i1')].map(p => [p.length, p.h, p.w].join())[0], '7 不合法的墨線被過濾（own.k、f、|a|>1e6、缺 id/stepId）', bad.marks);
  const many = validateWorkItem({ ...rich(), datums: Array.from({ length: 60 }, (_, i) => ({ id: 'd' + i, ax: 'y', v: i })), marks: Array.from({ length: 3100 }, (_, i) => ({ id: 'm' + i, stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '+y', a: [i, 0, 0], b: [i, 0, 1] })) }).item;
  ok(many.datums.length === 50 && many.marks.length === 3000 && many.datums[49].id === 'd49' && many.marks[2999].id === 'm2999', '7 超過上限截斷（50／3000）');
  uidReset(); const dup = validateWorkItem({ ...rich(), datums: [{ id: 'x', ax: 'y', v: 1 }, { id: 'x', ax: 'y', v: 2 }], marks: [MK[0], { ...MK[0] }] });
  ok(dup.item.datums[0].id === 'x' && dup.item.datums[1].id !== 'x' && /^dt_/.test(dup.item.datums[1].id) && dup.item.marks[1].id !== 'mk1' && /^mk_/.test(dup.item.marks[1].id), '7 重複 id 補號（dt_、mk_）', [dup.item.datums.map(d => d.id), dup.item.marks.map(m => m.id)]);
  ok(dup.repairs.some(x => /基準面 ID「x」重複/.test(x)) && dup.repairs.some(x => /墨線 ID「mk1」重複/.test(x)), '7 重複 id 有修補訊息', dup.repairs);
  const em = validateWorkItem({ ...rich(), datums: [{ id: 'a', ax: 'q', v: 1 }], marks: [] }).item; ok(!('datums' in em) && !('marks' in em), '7 全被過濾掉時不帶鍵');
  ok(dtClean(undefined).length === 0 && mkClean('x').length === 0, '7 dtClean/mkClean 吃到非陣列回傳空陣列');
}

/* 8. 孤兒清理、刪料、複製帶墨線、刪步驟、合併步驟、mkFromSeg 去重、dtSolids/visKeys、dtFaceName、dtFromFace、dtAutoName、dtLaser 快取 */
{
  const it = item({ assemblyItems: [wood('A', 1000, 33, 27, [0, 0, 0]), wood('B', 1000, 33, 27, [0, 0, 500])], extraLayers: [layer('L', 600, 9, 1200, [0, 100, 0])], site: [site('S', [100, 100, 100], [0, 0, 0]), site('H', [10, 10, 10], [0, 0, 0], { hide: 1 })] });
  const M = (id, k, oid, st = 's1') => ({ id, stepId: st, own: { k, id: oid }, f: '+y', a: [0, 16.5, -10], b: [0, 16.5, 10], dm: [1000, 33, 27] });
  it.marks = [M('1', 'wood', 'A'), M('2', 'wood', 'B', 's2'), M('3', 'layer', 'L'), M('4', 'site', 'S'), M('5', 'wood', 'gone')];
  ok(mkSweep(it) === 1 && it.marks.length === 4, '8 孤兒清理：擁有者不在的刪掉');
  it.assemblyItems = it.assemblyItems.filter(p => p.instanceId !== 'B'); ok(mkSweep(it) === 1 && !it.marks.some(m => m.own.id === 'B'), '8 刪料後 mkSweep 一起刪');
  uidReset(); ok(mkCopy(it, [[{ k: 'wood', id: 'A' }, { k: 'wood', id: 'A2' }, 's2']]) === 1 && it.marks.length === 4, '8 複製料：墨線跟著複製');
  const cp = it.marks[3]; ok(cp.own.id === 'A2' && cp.stepId === 's2' && cp.id === 'mk_1' && cp.a !== it.marks[0].a && JSON.stringify(cp.a) === JSON.stringify(it.marks[0].a), '8 複本：新 id、own 指到複本、stepId 改成複本所在步驟、座標是新陣列', cp);
  ok(mkStepMove(it, ['s2'], 's1') === 1 && it.marks.every(m => m.stepId === 's1'), '8 合併步驟：stepId 改成合併後的步驟');
  it.marks[0].stepId = 's2'; ok(mkStepDel(it, ['s2']) === 1 && it.marks.length === 3, '8 刪步驟：那一步的墨線一起刪');
  const big = { marks: Array.from({ length: 2999 }, (_, i) => M('x' + i, 'wood', 'A')) }; ok(mkCopy(big, [[{ k: 'wood', id: 'A' }, { k: 'wood', id: 'Z' }, 's1']]) === 1 && big.marks.length === 3000, '8 複製到上限 3000 就停');
  const S = dtSolids(it, null); ok(S.length === 3 && !S.some(s => s.id === 'H'), '8 dtSolids：全部（隱藏的現場物件除外）');
  const vk = dtVisKeys({ children: [{ userData: { kind: 'wood', id: 'A' } }, { userData: { kind: 'fastener', id: 'f' } }, { userData: { site: 'S' } }, { userData: { kind: 'layer', id: 'L' }, visible: false }, { userData: {} }] });
  ok([...vk].join() === 'wood:A,site:S', '8 dtVisKeys 從畫面物件收集', [...vk]); ok(dtSolids(it, vk).map(s => s.k + s.id).join() === 'woodA,siteS', '8 dtSolids 只取畫面上有的');
  ok(mkOwner(it, { k: 'layer', id: 'L' }).dm.join() === '600,9,1200' && mkOwner(it, { k: 'wood', id: 'nope' }) === null, '8 mkOwner');
  const sA = dtSolidOf('wood', it.assemblyItems[0]), g = dtBoxSegs(dtPlane({ ax: 'x', v: 100 }), sA).find(x => x.f === '+y'), m1 = mkFromSeg({ ...g, s: sA }, []);
  ok(m1.own.id === 'A' && m1.f === '+y' && [m1.a.join(), m1.b.join()].sort().join('|') === '100,16.5,-13.5|100,16.5,13.5' && m1.dm.join() === '1000,33,27' && !m1.dup, '8 mkFromSeg：基準面模式直接用局部座標', m1);
  const m2 = mkFromSeg({ s: sA, f: '+y', a: mkL2W(sA, [100.3, 16.5, 13.5]), b: mkL2W(sA, [99.8, 16.5, -13.5]), w: 1 }, [{ id: 'k1', ...m1 }]); ok(m2.dup === 'k1' && near(m2.a[0], 100.3, 1e-9), '8 mkFromSeg：雷射段先轉回局部、反方向 0.5mm 內視為同一條', m2);
  ok(!mkFromSeg({ ...g, s: sA, a: [101, 16.5, -13.5] }, [{ id: 'k1', ...m1 }]).dup, '8 mkFromSeg：差 1mm 不算重複');
  const tilt = { R: dtRot([0, 0, Math.PI / 2]) }; ok(dtFaceName(sA, '+y') === '頂面' && dtFaceName(sA, '-y') === '底面' && dtFaceName(sA, '+x') === '右面' && dtFaceName(sA, '-x') === '左面' && dtFaceName(sA, '+z') === '前面' && dtFaceName(sA, '-z') === '後面' && dtFaceName(tilt, '+x') === '頂面' && dtFaceName(tilt, '+y') === '左面', '8 dtFaceName：依世界法向量');
  const f1 = dtFromFace([10, 516.5, 3], [0, 1, 0], 20, { k: 'wood', id: 'A' }); ok(JSON.stringify(f1) === JSON.stringify({ ax: 'y', v: 536.5, src: { k: 'wood', id: 'A', off: 20 } }), '8 dtFromFace：頂面往上 20 → 水平 536.5', f1);
  const f2 = dtFromFace([-500, 0, 0], [-1, 1e-8, 0], 10, null); ok(f2.ax === 'x' && f2.v === -510, '8 dtFromFace：貼 −X 面往外 10 → X=−510（夾角 <1e-6 吸附）', f2);
  const n3 = [Math.SQRT1_2, 0, Math.SQRT1_2], f3 = dtFromFace([100, 0, 100], n3, -5, null); ok(f3.ax === 'n' && near(f3.v, 100 * Math.SQRT2 - 5, 0.051) && near(len3(f3.n), 1, 1e-12) && !f3.src, '8 dtFromFace：斜面存 ax=n、v＝n·P+off', f3);
  ok(dtAutoName({ ax: 'y', v: 1000 }) === '水平 1000' && dtAutoName({ ax: 'x', v: 1200 }) === '前後向 X=1200' && dtAutoName({ ax: 'z', v: -300 }) === '左右向 Z=-300' && dtAutoName({ ax: 'y', v: 536.5, src: { k: 'layer', id: 'x', off: 20 } }, '側板 A', '頂面') === '貼『側板 A』頂面 +20', '8 dtAutoName 自動命名');
  const Sx = dtSolids(item({ site: room(4000, 3000, 2400) }), null), d0 = { ax: 'y', v: 1000 }, la = dtLaser(d0, Sx, [0, 1000, 0]), lb = dtLaser({ ...d0 }, dtSolids(item({ site: room(4000, 3000, 2400) }), null), [0, 1000, 0]);
  ok(la === lb, '8 dtLaser：資料沒變就用快取'); const Sy = dtSolids(item({ site: room(4000, 3000, 2400) }), null); Sy[2].pos = [0, 1200, -1600]; ok(dtLaser(d0, Sy, [0, 1000, 0]) !== la && dtLaser({ ...d0, v: 1100 }, Sx, [0, 1000, 0]) !== la && dtLaser(d0, Sx, [1, 1000, 0]) !== la, '8 dtLaser：物件、面、雷射點有變就重算');
}

/* 9. 效能：1000 支料穿過平面，基準面模式 <10ms、laserVis <80ms */
{
  const P = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 25; j++) P.push(wood('p' + i + '_' + j, 2400, 33, 27, [i * 150 - 3000 + (j % 2) * 40, 1200, j * 160 - 2000], [0, (i * 7 + j) * 0.1, Math.PI / 2]));
  const it = item({ assemblyItems: P, site: room(8000, 6000, 2400) }), pl = dtPlane({ ax: 'y', v: 1000 }), t = (f) => { const a = performance.now(); f(); return performance.now() - a; }, med = (L) => L.sort((a, b) => a - b)[Math.floor(L.length / 2)];
  let nseg = 0; const basis = () => { const S = dtSolids(it, null); nseg = 0; S.forEach(s => { nseg += dtBoxSegs(pl, s).length; }); };
  for (let k = 0; k < 5; k++) basis(); const tb = med(Array.from({ length: 9 }, () => t(basis)));
  ok(nseg >= 4000 && tb < 10, '9 效能：1000 支料基準面模式 <10ms', `${tb.toFixed(2)}ms、${nseg} 段`);
  const S = dtSolids(it, null); let res; for (let k = 0; k < 2; k++) laserVis(pl, [15, 1000, 75], S); const tl = med(Array.from({ length: 5 }, () => t(() => { res = laserVis(pl, [15, 1000, 75], S); })));
  ok(tl < 80 && res.n > 20, '9 效能：1000 支料 laserVis <80ms', `${tl.toFixed(2)}ms、照到 ${res.n} 個、${res.vis.length} 段`);
  console.log(`  效能：基準面模式 ${tb.toFixed(2)}ms（${nseg} 段）、laserVis ${tl.toFixed(2)}ms（照到 ${res.n} 個、${res.vis.length} 段）`);
  const tc = t(() => dtLaser({ ax: 'y', v: 1000 }, S, [15, 1000, 75])), tc2 = t(() => dtLaser({ ax: 'y', v: 1000 }, S, [15, 1000, 75])); ok(tc2 < tc, '9 快取命中比重算快', `${tc.toFixed(1)} → ${tc2.toFixed(1)}ms`);
}
done('t119A');
