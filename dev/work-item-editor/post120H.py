# 120H：第二十三輪中度 3「自動產生的天花骨架會穿進房間角落的 RC 柱」→ 使用者決定：自動避開柱子（2026-12-20）
# 做法（只對這版以後「在房間裡產生」的骨架，規則帶 col＝1；舊存檔不動）：
#   1. 料（主料、頭尾橫撐、中間橫撐、接縫短料）碰到柱子 → 沿長度截到柱面；柱子在中間 → 切成兩段（另一段是衍生料，colOf＝原料）
#   2. 一格的頭尾橫撐整支都在柱子裡（窄格、柱子比格子寬）→ 移到柱邊（順著主料方向，往格子裡面），固定點跟著移
#   3. 中間橫撐整支在柱子裡、或落在移到柱邊的頭尾橫撐後面 → 不放（模數照算，只是那一格少一支）
#   3b. 截掉那段上的固定點移到料現在的端點（柱面），不留在柱子裡
#   4. 面材碰到柱子 → 挖掉柱位（拆成幾塊長方形，最大那塊是原本那片，其他是衍生板）；用料張數照原本整片算
# 每次模數重排（applyModRules）前先還原成原本的長度與位置，重排後再重新避柱，所以移動、重排、改模數之後仍然避開；
# 使用者自己改過長度（拉伸）的料就不再管（當成一般的料）。截短的料改登記到對應長度的加工件，原本那個加工件的數量照實際支數。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
JS = []

# 產生骨架：有房間時規則記 col＝1（之後避柱）
# （121B 會把 push 之前那段抽成 finishFrame()，所以接在 push 後面，不動它要抽的那段）
R("""item.modRules.push(...rules); const more = (spAt.length ?""",
  """item.modRules.push(...rules); if (RB) rules.forEach(r => { r.col = 1; }); /* 120H 在房間裡產生的骨架會避開柱子 */ const more = (spAt.length ?""")
# 完成提示加一句避柱
R("""+ dupSay + (typeof fpSay === 'function' ? fpSay(o) : ''));""",
  """+ dupSay + (typeof fpSay === 'function' ? fpSay(o) : '') + (typeof colSayOf === 'function' ? colSayOf(item, rules) : ''));""")
# 模數重排：整支在柱子裡（或在移到柱邊的頭尾橫撐後面）的中間橫撐不放
R("""    const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids, subs) : r.endSkip && r.within ? mrEndSkip(D, t, mrWant(D, t, r.module, r.within), used) : mrWant(D, t, r.module, r.within)).filter(x => !used.some(u => Math.abs(u - x) < t - 0.05));""",
  """    const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids, subs) : r.endSkip && r.within ? mrEndSkip(D, t, mrWant(D, t, r.module, r.within), used) : mrWant(D, t, r.module, r.within)).filter(x => !used.some(u => Math.abs(u - x) < t - 0.05)).filter(x => !(r.col && typeof colSkip === 'function' && colSkip(item, A, dir, D, t, x)));""")

# 面材整片都在柱子裡 → 不放（在排板時就拿掉，重排時穩定）
R("""  const sig = pcs.map(q => q.map(r1).join('-')).join(',') + '@'""",
  """  if (r.col && typeof colSheetGone === 'function') { const keep = pcs.filter(q => !colSheetGone(item, A, dir, sh, off, g, q)); pcs.length = 0; pcs.push(...keep); } /* 120H */
  const sig = pcs.map(q => q.map(r1).join('-')).join(',') + '@'""")

JS.append(r"""/* 120H：骨架避開柱子 */
const COL_R1 = v => Math.round(v * 10) / 10, COL_MIN = 30, COL_LMIN = 10;
function colBoxes(item) { return (item.site || []).filter(x => x && !x.hide && /柱/.test(String(x.name || '')) && Array.isArray(x.pos) && Array.isArray(x.size)).map(x => ({ n: String(x.name).replace(/^房間・/, ''), min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })); }
function colQ(rot) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])); }
/* 物件三個本地軸各對到哪個世界軸；有斜的就不處理（回 null） */
function colAx(rot) { const q = colQ(rot), out = []; for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const w = new THREE.Vector3(...v).applyQuaternion(q); let a = 0; for (let k = 1; k < 3; k++) if (Math.abs(w.getComponent(k)) > Math.abs(w.getComponent(a))) a = k; if (Math.abs(w.getComponent(a)) < 0.999) return null; out.push({ a, s: Math.sign(w.getComponent(a)) }); } return out; }
const colL2W = (rot, o) => { const v = new THREE.Vector3(...o).applyQuaternion(colQ(rot)); return [v.x, v.y, v.z]; }, colW2L = (rot, o) => { const v = new THREE.Vector3(...o).applyQuaternion(colQ(rot).invert()); return [v.x, v.y, v.z]; };
const colOv = (b, c, k) => Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 0.5;
const colBoxW = (p, pos = p.pos) => { const e = [0, 1, 2].map(k => mrExt(p, k) / 2); return { min: pos.map((v, k) => v - e[k]), max: pos.map((v, k) => v + e[k]) }; };
/* 整支都在柱子裡（長度方向整段被柱子包住） */
function colInside(C, p, pos) { const ax = colAx(p.rot); if (!ax) return null; const la = ax[0].a, b = colBoxW(p, pos); return C.find(c => [0, 1, 2].every(k => colOv(b, c, k)) && b.min[la] >= c.min[la] - 0.5 && b.max[la] <= c.max[la] + 0.5) || null; }
function colDirAx(dir) { let d = 0; for (let k = 1; k < 3; k++) if (Math.abs(dir.getComponent(k)) > Math.abs(dir.getComponent(d))) d = k; return Math.abs(dir.getComponent(d)) < 0.999 ? -1 : d; }
/* 頭尾橫撐整支在柱子裡 → 順著方向移到柱面外（頭往尾、尾往頭）。回傳新的位置（沿 dir 從 A 量起）；放不下就照舊 */
function colEnds(C, A, dir, D, t) {
  const d = colDirAx(dir); if (d < 0 || !colAx(A.rot)) return { f: 0, l: D }; const sd = Math.sign(dir.getComponent(d)), at = x => A.pos.map((v, k) => v + dir.getComponent(k) * x);
  let f = 0, l = D; for (let i = 0; i < 4; i++) { const c = colInside(C, A, at(f)); if (!c) break; f = sd > 0 ? c.max[d] - A.pos[d] + t / 2 : A.pos[d] - c.min[d] + t / 2; }
  for (let i = 0; i < 4; i++) { const c = colInside(C, A, at(l)); if (!c) break; l = sd > 0 ? c.min[d] - A.pos[d] - t / 2 : A.pos[d] - c.max[d] - t / 2; }
  if (f > D - t + 0.05) f = 0; if (l < t - 0.05 || l < f + t - 0.05) l = D; return { f: COL_R1(f), l: COL_R1(l) };
}
function colSheetGone(item, A, dir, sh, off, g, [u0, u1]) {
  const C = colBoxes(item), ax = colAx(Array.isArray(sh.rot) ? sh.rot : [0, 0, 0]); if (!C.length || !ax) return false; const m = (u0 + u1) / 2 - g.g0, pos = [0, 1, 2].map(k => A.pos[k] + off[k] + dir.getComponent(k) * m), dm = [sh.w, sh.h, u1 - u0], e = [0, 1, 2].map(k => dm.reduce((t, v, i) => t + (ax[i].a === k ? v / 2 : 0), 0)), b = { min: pos.map((v, k) => v - e[k]), max: pos.map((v, k) => v + e[k]) };
  return C.some(c => [0, 1, 2].every(k => colOv(b, c, k)) && [ax[0].a, ax[2].a].every(k => b.min[k] >= c.min[k] - 0.5 && b.max[k] <= c.max[k] + 0.5));
}
function colSkip(item, A, dir, D, t, x) {
  const C = colBoxes(item); if (!C.length || !colAx(A.rot)) return false;
  if (colInside(C, A, A.pos.map((v, k) => v + dir.getComponent(k) * x))) return true;
  const E = colEnds(C, A, dir, D, t); return x < E.f + t - 0.05 || x > E.l - t + 0.05;
}
const colMem = r => [r.first, r.last, ...(r.rails || []), ...(r.mids || []), ...(r.blockIds || [])];
function colSig(item) { return JSON.stringify([item.assemblyItems.filter(p => p.col || p.colOf).map(p => [p.instanceId, p.length, p.pos, p.cutReqId]), item.extraLayers.filter(l => l.col || l.colOf).map(l => [l.id, l.w, l.d, l.pos]), (item.fasteners || []).filter(f => f.col).map(f => [f.id, f.pos])]); }
/* 還原：拿掉衍生料／板，截短或移過的料回到原本的長度與位置（重排用原本的樣子算） */
function colRestore(item) {
  const S = { kidsW: new Map(), kidsL: new Map(), sig0: colSig(item), cuts: new Set(), hint: new Map() }, R = (item.modRules || []).filter(r => r && r.col), mw = new Set(R.flatMap(colMem)), ml = new Set(R.flatMap(r => r.layerIds || []));
  const take = (arr, K, keep) => arr.filter(q => { if (!q.colOf) return true; if (!keep(q.colOf)) { delete q.colOf; return true; } if (!K.has(q.colOf)) K.set(q.colOf, []); K.get(q.colOf).push(q); if (q.cutReqId) S.cuts.add(q.cutReqId); return false; });
  item.assemblyItems = take(item.assemblyItems, S.kidsW, id => mw.has(id)); item.extraLayers = take(item.extraLayers, S.kidsL, id => ml.has(id));
  (item.fasteners || []).forEach(f => { if (!f.col) return; const o = f.col.o || [0, 0, 0]; delete f.col; f.pos = f.pos.map((v, k) => COL_R1(v - o[k])); });
  const fxById = new Map((item.fasteners || []).map(f => [f.id, f]));
  item.assemblyItems.forEach(p => { const c = p.col; if (!c) return; delete p.col; if (!mw.has(p.instanceId) || (c.tl !== undefined && Math.abs(p.length - c.tl) > 0.05)) return; /* 不再連動、或使用者自己改過長度：當成一般的料 */
    const o = colL2W(p.rot, c.o || [0, 0, 0]), fo = colL2W(p.rot, c.fo || [0, 0, 0]); p.pos = p.pos.map((v, k) => COL_R1(v - o[k])); (c.fx || []).forEach(id => { const f = fxById.get(id); if (f) f.pos = f.pos.map((v, k) => COL_R1(v - fo[k])); });
    S.cuts.add(p.cutReqId); p.length = c.len; if (c.name !== undefined) p.name = c.name; S.hint.set(p.instanceId, c);
    let cu = item.cutRequests.find(x => x.id === c.cut); if (!cu && typeof cutFor === 'function') { cu = cutFor(item, c.raw, c.len, { name: c.cname || '' }).c; } if (cu) { p.cutReqId = cu.id; S.cuts.add(cu.id); } });
  item.extraLayers.forEach(l => { const c = l.col; if (!c) return; delete l.col; if (!ml.has(l.id) || (c.tw !== undefined && (Math.abs(l.w - c.tw) > 0.05 || Math.abs(l.d - c.td) > 0.05))) return;
    const o = colL2W(l.rot || [0, 0, 0], c.o || [0, 0, 0]); l.pos = l.pos.map((v, k) => COL_R1(v - o[k])); l.w = c.w; l.d = c.d; });
  return S;
}
function colInitW(item, p, S) { if (p.col) return p.col; const h = S && S.hint.get(p.instanceId), cu = item.cutRequests.find(x => x.id === p.cutReqId); p.col = { len: p.length, o: [0, 0, 0], fo: [0, 0, 0], fx: [], cut: h ? h.cut : p.cutReqId, raw: h ? h.raw : cu && cu.rawId, cname: h ? h.cname : cu ? cu.name || '' : '', name: p.name }; if (S) S.cuts.add(p.col.cut); return p.col; }
function colAdd(a, b) { return a.map((v, k) => COL_R1(v + b[k])); }
/* 沿長度截掉柱子裡的那段 */
function colTrim(item, p, C, S) {
  const ax = colAx(p.rot); if (!ax) return 0; const la = ax[0].a, b = colBoxW(p), blk = C.filter(c => [0, 1, 2].every(k => colOv(b, c, k))).map(c => [c.min[la], c.max[la]]); if (!blk.length) return 0;
  let seg = [[b.min[la], b.max[la]]]; blk.forEach(([u, v]) => { seg = seg.flatMap(([a0, a1]) => (v <= a0 || u >= a1 ? [[a0, a1]] : [[a0, Math.min(u, a1)], [Math.max(v, a0), a1]])).filter(([a0, a1]) => a1 - a0 >= COL_MIN); });
  if (!seg.length) return 0; seg.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]));
  const c0 = colInitW(item, p, S), len0 = c0.len, raw = c0.raw, cname = c0.cname, base = JSON.parse(JSON.stringify(p)); delete base.col;
  const cutOf = L => { const cu = item.cutRequests.find(x => x.id === c0.cut); if (cu && Math.abs(cu.targetLength - L) < 0.05) return cu.id; if (!raw || typeof cutFor !== 'function') return p.cutReqId; const r = cutFor(item, raw, L, { name: cname }); if (r.made) r.c.colMade = 1; S.cuts.add(r.c.id); return r.c.id; };
  const nm = L => String(c0.name || '').replace(new RegExp(`${String(len0).replace('.', '\\.')}mm`), `${L}mm`);
  const put = (q, [a0, a1]) => { const L = COL_R1(a1 - a0), m = COL_R1((a0 + a1) / 2), dv = m - q.pos[la]; q.pos = q.pos.map((v, k) => (k === la ? m : v)); q.length = L; q.cutReqId = cutOf(L); q.name = nm(L); return dv; };
  const dv = put(p, seg[0]); c0.o = colAdd(c0.o, colW2L(p.rot, [0, 1, 2].map(k => (k === la ? dv : 0)))); c0.tl = p.length;
  const K = S.kidsW.get(p.instanceId) || []; seg.slice(1).forEach(sg => { const old = K.shift(), q = JSON.parse(JSON.stringify(base)); q.instanceId = old ? old.instanceId : uid('inst'); q.colOf = p.instanceId; q.pos = [...base.pos]; put(q, sg); item.assemblyItems.push(q); });
  return 1;
}
/* 板挖掉柱位：拆成長方形，最大那塊留在原本那片 */
function colSplitL(item, l, C, S) {
  const ax = colAx(l.rot || [0, 0, 0]); if (!ax) return 0; const aw = ax[0].a, ah = ax[1].a, ad = ax[2].a, e = [0, 1, 2].map(k => [l.w, l.h, l.d].reduce((t, v, i) => t + (ax[i].a === k ? v / 2 : 0), 0)), b = { min: l.pos.map((v, k) => v - e[k]), max: l.pos.map((v, k) => v + e[k]) };
  const hs = C.filter(c => [0, 1, 2].every(k => colOv(b, c, k))); if (!hs.length) return 0;
  const cut = (rs, h, alongW) => rs.flatMap(r => { const [[x0, x1], [z0, z1]] = r, hx0 = Math.max(x0, h.min[aw]), hx1 = Math.min(x1, h.max[aw]), hz0 = Math.max(z0, h.min[ad]), hz1 = Math.min(z1, h.max[ad]); if (hx1 - hx0 <= 0.5 || hz1 - hz0 <= 0.5) return [r];
    return (alongW ? [[[x0, x1], [z0, hz0]], [[x0, x1], [hz1, z1]], [[x0, hx0], [hz0, hz1]], [[hx1, x1], [hz0, hz1]]] : [[[x0, hx0], [z0, z1]], [[hx1, x1], [z0, z1]], [[hx0, hx1], [z0, hz0]], [[hx0, hx1], [hz1, z1]]]).filter(([[a0, a1], [c0, c1]]) => a1 - a0 >= COL_LMIN && c1 - c0 >= COL_LMIN); });
  const ar = r => (r[0][1] - r[0][0]) * (r[1][1] - r[1][0]), big = L => (L.length ? Math.max(...L.map(ar)) : 0), r0 = [[[b.min[aw], b.max[aw]], [b.min[ad], b.max[ad]]]], A1 = hs.reduce((L, h) => cut(L, h, true), r0), A2 = hs.reduce((L, h) => cut(L, h, false), r0), pcs = (big(A1) >= big(A2) ? A1 : A2).sort((x, y) => ar(y) - ar(x)); if (!pcs.length) return 0;
  const nom = { w: l.w, d: l.d, pos: [...l.pos] }, base = JSON.parse(JSON.stringify(l)); delete base.col;
  const put = (q, [[x0, x1], [z0, z1]]) => { const dW = COL_R1(x1 - x0), dD = COL_R1(z1 - z0), pos = [...nom.pos]; pos[aw] = COL_R1((x0 + x1) / 2); pos[ad] = COL_R1((z0 + z1) / 2); q.pos = pos; q.w = dW; q.d = dD; };
  put(l, pcs[0]); l.col = { w: nom.w, d: nom.d, o: colW2L(l.rot || [0, 0, 0], l.pos.map((v, k) => v - nom.pos[k])), tw: l.w, td: l.d };
  const K = S.kidsL.get(l.id) || []; pcs.slice(1).forEach(pc => { const old = K.shift(), q = JSON.parse(JSON.stringify(base)); q.id = old ? old.id : uid('layer'); q.colOf = l.id; put(q, pc); item.extraLayers.push(q); });
  return 1;
}
/* 重排後：頭尾橫撐移到柱邊、料截短、板挖柱位；有變動時把加工件數量對齊實際支數 */
function colApply(item, S) {
  const C = colBoxes(item), R = (item.modRules || []).filter(r => r && r.col);
  if (C.length && R.length) {
    const byId = new Map(item.assemblyItems.map(p => [p.instanceId, p])), fxById = new Map((item.fasteners || []).map(f => [f.id, f])), seen = new Set();
    R.forEach(r => { const A = byId.get(r.first), B = byId.get(r.last), k = r.first + '|' + r.last; if (!A || !B || seen.has(k)) return; seen.add(k); const { dir, D } = mrDir(A, B), t = mrExtV(A, dir), E = colEnds(C, A, dir, D, t);
      const fxOf = p => [...new Set(R.filter(q => q.first === r.first && q.last === r.last).flatMap(q => (q.fx && q.fx[p.instanceId]) || []))];
      [[A, E.f], [B, E.l - D]].forEach(([p, dx]) => { if (Math.abs(dx) < 0.05) return; const v = [0, 1, 2].map(k => dir.getComponent(k) * dx), c = colInitW(item, p, S), lv = colW2L(p.rot, v); p.pos = colAdd(p.pos, v); c.o = colAdd(c.o, lv); c.fo = colAdd(c.fo, lv); c.fx = fxOf(p); c.fx.forEach(id => { const f = fxById.get(id); if (f) f.pos = colAdd(f.pos, v); }); c.tl = p.length; }); });
    const ids = new Set(R.flatMap(colMem)); [...ids].map(id => byId.get(id)).filter(p => p && !p.spOff).forEach(p => colTrim(item, p, C, S));
    /* 截掉那段上的固定點（在柱子裡）→ 移到料現在的端點（柱面）；還原時移回去 */
    const by2 = new Map(item.assemblyItems.map(p => [p.instanceId, p])), FX = new Map(); R.forEach(r => Object.entries(r.fx || {}).forEach(([pid, a]) => (Array.isArray(a) ? a : []).forEach(fid => FX.set(fid, pid))));
    FX.forEach((pid, fid) => { const f = fxById.get(fid), p = by2.get(pid), ax = p && colAx(p.rot); if (!f || !ax || !C.some(c => [0, 1, 2].every(k => f.pos[k] > c.min[k] + 0.5 && f.pos[k] < c.max[k] - 0.5))) return; const la = ax[0].a; let best = null;
      [p, ...item.assemblyItems.filter(q => q.colOf === pid)].forEach(q => { const b = colBoxW(q), v = Math.min(Math.max(f.pos[la], b.min[la]), b.max[la]), d = Math.abs(v - f.pos[la]); if (!best || d < best.d) best = { d, v }; });
      const np = f.pos.map((v, k) => (k === la ? COL_R1(best.v) : v)); f.col = { o: np.map((v, k) => COL_R1(v - f.pos[k])) }; f.pos = np; });
    const LI = new Map(item.extraLayers.map(l => [l.id, l])); [...new Set(R.flatMap(r => r.layerIds || []))].map(id => LI.get(id)).filter(Boolean).forEach(l => colSplitL(item, l, C, S));
  }
  if (colSig(item) === S.sig0) return;
  item.assemblyItems.forEach(p => { if (p.col || p.colOf) S.cuts.add(p.cutReqId); });
  S.cuts.forEach(id => { const c = item.cutRequests.find(x => x.id === id); if (c) c.qty = cutPlaced(item, id); });
  item.cutRequests = item.cutRequests.filter(c => !(c.colMade && S.cuts.has(c.id) && c.qty <= 0));
}
{ const _amr = applyModRules; applyModRules = function (item, msgs, detached) {
    if (!item || !Array.isArray(item.assemblyItems) || !Array.isArray(item.extraLayers)) return _amr.apply(this, arguments);
    const has = (item.modRules || []).some(r => r && r.col) || item.assemblyItems.some(p => p.col || p.colOf) || item.extraLayers.some(l => l.col || l.colOf); if (!has) return _amr.apply(this, arguments);
    const S = colRestore(item); try { return _amr.apply(this, arguments); } finally { try { colApply(item, S); } catch (e) { console.warn(e); } } }; }
/* 用料張數：挖過柱位的板照原本整片算，拆出來的小塊不另外算 */
{ const _su = stockUsed; stockUsed = function (item, id) { if (!item || !(item.extraLayers || []).some(l => l.col || l.colOf)) return _su.apply(this, arguments); return _su({ ...item, extraLayers: item.extraLayers.filter(l => !l.colOf).map(l => (l.col ? { ...l, w: l.col.w, d: l.col.d } : l)) }, id); }; }
/* 選整組：截出來的另一段、挖柱位拆出來的板也算同一組 */
{ const _g = grpOfPart; grpOfPart = function (item, ref) { const L = _g.apply(this, arguments); if (!item || !L.length) return L; const k = new Set(L.map(r => r.kind + '|' + r.id)), more = [];
    item.assemblyItems.forEach(q => { if (q.colOf && k.has('wood|' + q.colOf) && !k.has('wood|' + q.instanceId)) more.push({ kind: 'wood', id: q.instanceId }); }); item.extraLayers.forEach(q => { if (q.colOf && k.has('layer|' + q.colOf) && !k.has('layer|' + q.id)) more.push({ kind: 'layer', id: q.id }); });
    if (!more.length) return L; const last = L[L.length - 1]; return [...L.slice(0, -1), ...more, last]; }; }
function colSayOf(item, rules) {
  const R = new Set((rules || []).filter(r => r.col)), W = new Set([...R].flatMap(colMem)), Ly = new Set([...R].flatMap(r => r.layerIds || [])); if (!R.size) return '';
  const nw = item.assemblyItems.filter(p => p.col && W.has(p.instanceId)).length, nl = item.extraLayers.filter(l => l.col && Ly.has(l.id)).length; if (!nw && !nl) return '';
  const nm = [...new Set(colBoxes(item).map(c => c.n))].map(n => `「${n}」`).join('、');
  return `；遇到${nm}已自動避開：${nw ? `${nw} 支料截到柱邊` : ''}${nw && nl ? '、' : ''}${nl ? `${nl} 片板挖掉柱位` : ''}`;
}""")

s = s.replace('/* ── 120G end ── */\n', '/* ── 120G end ── */\n' + '\n'.join(JS) + '\n/* ── 120H end ── */\n', 1)
if '/* ── 120H end ── */' not in s: print('no 120G end'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('post120H ok')
