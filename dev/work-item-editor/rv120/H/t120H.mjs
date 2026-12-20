// 120H 測試：在房間裡產生的骨架自動避開柱子（第二十三輪中度 3）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/H/t120H.mjs
const H = await import(process.env.KIT_FILE + process.env.KIT_DIR + '/rv119/S/hS.mjs');
const { newItem, save, toasts } = H, ev = (s) => H.M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const sc = (n, f) => { try { f(); } catch (e) { F++; console.log('✗', n, '例外', e.stack); } };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const COL = (x = -1800, z = -1300, s = 400) => ({ id: 'col', name: 'RC 柱', size: [s, 2600, s], pos: [x, 1300, z] });
const BEAM = { id: 'bm', name: 'RC 樑', beam: 1, size: [4000, 500, 300], pos: [0, 2350, -1350] };
const mk = (site, o = {}) => { newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), ...site], stock: H.STK() }); save(); H.M.renderAll(false); toasts.length = 0; return ev(`frameBuild(${JSON.stringify(H.ceil(2400, o))})`); };
// 骨架（主料、橫撐、補強料以外的料）和板有沒有穿進柱子
const hits = () => ev(`(() => { const it = getCurrentItem(), C = (it.site || []).filter(x => !x.hide && /柱/.test(x.name || '')).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), ov = b => C.some(c => [0,1,2].every(k => Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 0.5));
  return { w: it.assemblyItems.filter(p => ov(objExtent(it, { kind: 'wood', id: p.instanceId }))).map(p => p.name), l: it.extraLayers.filter(l => ov(objExtent(it, { kind: 'layer', id: l.id }))).map(l => l.name) }; })()`);
const st = () => ev(`(() => { const it = getCurrentItem(); return { fx: it.fasteners.length, fxp: JSON.stringify(it.fasteners.map(f => f.pos.map(v => Math.round(v)).join(',')).sort()), n: it.assemblyItems.length, nl: it.extraLayers.length, col: it.assemblyItems.filter(p => p.col).length, kid: it.assemblyItems.filter(p => p.colOf).length, lcol: it.extraLayers.filter(l => l.col).length, lkid: it.extraLayers.filter(l => l.colOf).length,
  badCut: it.cutRequests.filter(c => c.qty !== cutPlaced(it, c.id)).map(c => [c.name, c.targetLength, c.qty, cutPlaced(it, c.id)]), noCut: it.assemblyItems.filter(p => !it.cutRequests.some(c => c.id === p.cutReqId)).length,
  lenCut: it.assemblyItems.filter(p => { const c = it.cutRequests.find(c => c.id === p.cutReqId); return c && Math.abs(c.targetLength - p.length) > 0.05; }).map(p => p.name),
  used: (it.stock || []).map(s => stockUsed(it, s.id)), ids: it.assemblyItems.map(p => p.instanceId).join(), lids: it.extraLayers.map(l => l.id).join(), sig: JSON.stringify([it.assemblyItems.map(p => [p.instanceId, p.length, p.pos]), it.extraLayers.map(l => [l.id, l.w, l.d, l.pos])]) }; })()`);
const issues = () => ev(`computeStructureIssues(getCurrentItem()).map(x => x.text || x.msg || x.title || JSON.stringify(x)).filter(t => /柱/.test(t))`);

// 1. 報告的情況：房間 4000×3000、RC 柱在左後角，依面材排骨架做天花
let base = null;
sc('1 角落 RC 柱：產生後不穿柱', () => {
  mk([]); base = st();
  mk([COL()]); const h = hits(), s = st();
  ok(!h.w.length && !h.l.length, '沒有料或板穿進柱子', h);
  ok(s.col > 0 && s.lcol > 0, '有料截到柱邊、有板挖柱位', s);
  ok(/遇到「RC 柱」已自動避開：\d+ 支料截到柱邊、\d+ 片板挖掉柱位/.test(toasts.find(t => /已依面材排好骨架/.test(t)) || ''), '完成提示寫避開柱子', toasts);
  ok(!s.badCut.length, '每個加工件的數量＝實際支數', s.badCut); ok(!s.noCut && !s.lenCut.length, '每支料的加工件長度和料一樣', s.lenCut);
  ok(s.used[0] <= base.used[0], `用料張數不會因為挖柱位變多（沒柱 ${base.used[0]}，有柱 ${s.used[0]}）`, s.used);
  ok(!issues().length, '結構健檢沒有「穿入柱子」', issues());
  const fin = ev(`(() => { const it = getCurrentItem(), C = (it.site || []).filter(x => /柱/.test(x.name || '')).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })); return it.fasteners.filter(f => C.some(c => [0, 1, 2].every(k => f.pos[k] > c.min[k] + 0.5 && f.pos[k] < c.max[k] - 0.5))).length; })()`);
  ok(fin === 0, '沒有固定點留在柱子裡', fin); const s2 = st(); ok(s2.fx === base.fx - 2 * (base.n - (s2.n - s2.kid)), '固定點只少了不放的那幾支中間橫撐的（其他移到柱面，不刪）', [s2.fx, base.fx, base.n, s2.n, s2.kid]);
});
await wait(2700);
ok(!toasts.some(t => /穿進「RC 柱」/.test(t)), '沒有「穿進 RC 柱」的提醒', toasts.filter(t => /穿進/.test(t)));

sc('2 重排多次結果一樣（id 也不變）', () => {
  const a = st(); for (let i = 0; i < 4; i++) { ev('reconcileSupply(getCurrentItem())'); ev('saveLibraryToStorage()'); H.M.renderAll(false); }
  const b = st(); ok(a.sig === b.sig && a.ids === b.ids && a.lids === b.lids, '重排四次：料、板、id 都不變', { a: a.n, b: b.n });
  ok(!toasts.some(t => /模數橫撐.*新增|移除/.test(t) && toasts.indexOf(t) > 2), '重排不會一直跳模數提示');
});

sc('3 選整組含截出來的料／板，整組移動後仍避開柱子；復原回原狀', () => {
  const s0 = st(), rail = ev('getCurrentItem().modRules.find(r => (r.rails || []).length).rails[0]'), g = ev(`grpOfPart(getCurrentItem(), { kind: 'wood', id: '${rail}' })`);
  const kids = ev('getCurrentItem().assemblyItems.filter(p => p.colOf).map(p => p.instanceId).concat(getCurrentItem().extraLayers.filter(l => l.colOf).map(l => l.id))');
  ok(kids.every(id => g.some(r => r.id === id)), '選整組有包含截出來的另一段、挖柱位拆出的板', { kids: kids.length, g: g.length });
  ev(`appState.selectedObjs = ${JSON.stringify(g)}`); ev('mrKeyTold = 0; nudgeSelectedObjects(0, 300); commitNudgeSession()'); ev('reconcileSupply(getCurrentItem())');
  const h = hits(), s1 = st(); ok(!h.w.length && !h.l.length, '整組往右 300 後仍不穿柱', h); ok(!s1.badCut.length && !s1.lenCut.length, '移動後加工件數量、長度仍對', s1);
  ok(s1.sig !== s0.sig, '離柱子遠了，截的長度跟著變');
  ev('performUndo()'); ev('reconcileSupply(getCurrentItem())'); const s2 = st(); ok(s2.sig === s0.sig, 'Ctrl+Z 回到原本的樣子', { s0: s0.n, s2: s2.n });
});

sc('4 柱子拿掉：料和板回到原本的長度', () => {
  ev("getCurrentItem().site = getCurrentItem().site.filter(x => x.id !== 'col')"); ev('reconcileSupply(getCurrentItem())'); const s = st();
  ok(!s.col && !s.kid && !s.lcol && !s.lkid, '沒有截短的料、挖過的板', s); ok(!s.badCut.length && !s.noCut && !s.lenCut.length, '加工件數量、長度對', s);
  ok(s.n === base.n && s.nl === base.nl && s.used[0] === base.used[0] && s.fxp === base.fxp, '件數、板數、用料張數、固定點位置都和沒有柱子時一樣', { s: [s.n, s.nl, s.used], base: [base.n, base.nl, base.used] });
  ev("getCurrentItem().site.push(" + JSON.stringify(COL()) + ")"); ev('reconcileSupply(getCurrentItem())'); ok(!hits().w.length && !hits().l.length, '柱子加回來：又避開');
});

sc('5 柱子在房間中間：穿過的料切成兩段', () => {
  mk([COL(150, 100, 400)]); const h = hits(), s = st();
  ok(!h.w.length && !h.l.length, '中間柱子：不穿柱', h); ok(s.kid > 0, '有料切成兩段', s); ok(s.lkid > 0, '板挖掉中間的柱位（拆成幾塊）', s);
  ok(!s.badCut.length && !s.lenCut.length, '加工件數量、長度對', s);
});

sc('6 有 RC 樑＋角落柱：做到樑邊、降到樑下都避開柱子', () => {
  for (const k of ['b', 'a']) {
    newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), BEAM, COL()], stock: H.STK() }); save(); H.M.renderAll(false); toasts.length = 0;
    const r = ev(`(() => { const o = ${JSON.stringify(H.ceil(2400))}; const a = frameBuild(o); if (a !== false || !o._beam) return 'noask'; return frameBuild(fbBeamGo(o, '${k}')); })()`);
    const h = hits(); ok(r !== 'noask' && !h.w.length && !h.l.length, `樑${k === 'a' ? '降到樑下' : '做到樑邊'}：不穿柱`, { r, h });
    ok(!issues().length, `樑${k === 'a' ? '降到樑下' : '做到樑邊'}：結構健檢沒有穿入柱子`, issues());
  }
});

sc('7 沒有房間、或舊存檔（規則沒記 col）：不動', () => {
  newItem({ site: [COL(0, 0, 400)], stock: H.STK() }); save(); H.M.renderAll(false); ev(`frameBuild(${JSON.stringify(H.plain ? H.plain(1800, 900) : H.ceil(2400))})`);
  ok(!ev('getCurrentItem().modRules.some(r => r.col)'), '沒有房間：規則不記 col');
  mk([COL()]); ev('getCurrentItem().modRules.forEach(r => { delete r.col; })'); ev('reconcileSupply(getCurrentItem())'); const s = st();
  ok(!s.col && !s.kid && !s.lcol && !s.lkid && !s.badCut.length && !s.noCut, '舊存檔（沒有 col）：記號清掉、料照原本', s);
});

sc('8 使用者自己改過截短那支的長度：不再改回去', () => {
  mk([COL()]); const id = ev("getCurrentItem().assemblyItems.find(p => p.col && !getCurrentItem().modRules.some(r => r.first === p.instanceId || r.last === p.instanceId)).instanceId");
  ev(`(() => { const p = getCurrentItem().assemblyItems.find(p => p.instanceId === '${id}'); p.length = p.length - 100; })()`); ev('reconcileSupply(getCurrentItem())');
  const p = ev(`(() => { const p = getCurrentItem().assemblyItems.find(p => p.instanceId === '${id}'); return p ? { len: p.length, col: !!p.col } : null; })()`);
  ok(p && !p.col, '改過長度的料不再自動避柱（當成一般的料）', p);
});

sc('9 匯出再匯入（存檔格式）：一樣避開、不會重複截', () => {
  mk([COL()]); const a = st(), js = ev('JSON.stringify(getCurrentItem())');
  newItem(JSON.parse(js)); save(); H.M.renderAll(false); ev('reconcileSupply(getCurrentItem())'); const b = st();
  ok(a.sig === b.sig && a.n === b.n && a.nl === b.nl, '讀回來後一樣', { a: [a.n, a.nl], b: [b.n, b.nl] });
});

sc('10 地板骨架遇柱也避開', () => {
  newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), COL()], stock: H.STK() }); save(); H.M.renderAll(false);
  ev(`frameBuild(${JSON.stringify(H.ceil(2400, { plane: { tilt: 0, yaw: 90, spin: 0, roll: false, at: 'floor', atH: 0 } }))})`);
  const h = hits(), n = ev('getCurrentItem().assemblyItems.length'); ok(n > 4 && !h.w.length && !h.l.length, '地板骨架：不穿柱', { n, h });
});

console.log(`t120H pass ${P} fail ${F}`);
process.exit(0);
