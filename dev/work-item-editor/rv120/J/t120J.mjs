// 120J 測試：第二十四輪報告（取代時舊那套柱邊的衍生板、續接補強料避柱、新放的料不進牆角、Z 箭頭、地板再分預設、按鈕字）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/J/t120J.mjs
const H = await import(process.env.KIT_FILE + process.env.KIT_DIR + '/rv119/S/hS.mjs');
const { newItem, save, toasts } = H, ev = (s) => H.M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const sc = (n, f) => { try { f(); } catch (e) { F++; console.log('✗', n, '例外', e.stack); } };
const COL = (x = -1800, z = -1300, s = 400) => ({ id: 'col', name: 'RC 柱', size: [s, 2600, s], pos: [x, 1300, z] });
const BEAM = { id: 'bm', name: 'RC 樑', beam: 1, size: [4000, 500, 300], pos: [0, 2350, -1350] };
const mk = (site) => { newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), ...site], stock: H.STK() }); save(); H.M.renderAll(false); toasts.length = 0; };
// 再產生一次，問重複時選「取代」（照對話框按鈕做的事）
const again = (o, k = 'a') => ev(`(() => { let o = ${JSON.stringify(o)}; for (let i = 0; i < 4; i++) { if (frameBuild(o) !== false) return i; try { closeModal(); } catch {} if (o._ask) o = { ...o, dup: 'replace', _del: o._ask, _ask: undefined }; else if (o._beam) o = fbBeamGo(o, '${k}'); else return 'stop'; } })()`);
const C_IN = `(() => { const it = getCurrentItem(), C = (it.site || []).filter(x => !x.hide && /柱/.test(x.name || '')).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), ov = b => C.some(c => [0,1,2].every(k => Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 1.5));
  return it.assemblyItems.filter(p => ov(objExtent(it, { kind: 'wood', id: p.instanceId }))).map(p => p.name).concat(it.extraLayers.filter(l => ov(objExtent(it, { kind: 'layer', id: l.id }))).map(l => l.name)); })()`;
const sp = () => ev(`getCurrentItem().assemblyItems.filter(p => p.spOff).map(p => p.length).sort((a, b) => a - b)`);
const cutsOk = () => ev(`(() => { const it = getCurrentItem(); return it.cutRequests.filter(c => c.qty !== cutPlaced(it, c.id)).map(c => [c.name, c.targetLength, c.qty, cutPlaced(it, c.id)]); })()`);
// 每片板都屬於現在的某條規則（layerIds），或是從那片挖出來的
const stray = () => ev(`(() => { const it = getCurrentItem(), L = new Set((it.modRules || []).flatMap(r => r.layerIds || [])); return it.extraLayers.filter(l => !L.has(l.id) && !(l.colOf && L.has(l.colOf))).map(l => [l.name, l.w, l.d, l.pos.map(Math.round)]); })()`);
const clash = () => ev(`computeStructureIssues(getCurrentItem()).map(x => x.text || x.msg || x.title || '').filter(t => /互相穿插|柱/.test(t))`);

sc('中1 取代舊的那套：舊那套柱邊挖出來的板一起刪', () => {
  mk([COL()]); ev(`frameBuild(${JSON.stringify(H.ceil(2400))})`); const n0 = ev('getCurrentItem().extraLayers.length'), k0 = ev('getCurrentItem().extraLayers.filter(l => l.colOf).length');
  ok(k0 > 0, '第一次就有挖柱位拆出來的板', k0);
  ev(`getCurrentItem().site.push(${JSON.stringify(BEAM)}); saveLibraryToStorage(); renderAll(false)`); toasts.length = 0;
  again(H.ceil(2400), 'a');
  const t = toasts.find(x => /已取代舊的那套/.test(x)) || ''; ok(!!t, '有取代', toasts);
  ok(!stray().length, '沒有留下舊那套的板', stray()); ok(!clash().length, '結構健檢沒有互相穿插、穿柱', clash());
  const m = /刪掉 (\d+) 支料、(\d+) 片板/.exec(t); ok(m && +m[2] === n0 - k0, `提示的片數＝原本整片的片數（${n0 - k0}）`, t);
  again(H.ceil(2400), 'b');
  ok(!stray().length, '再選「降到樑下」取代一次：也沒有留下', stray()); ok(!clash().length, '健檢沒有穿插', clash());
  ok(!ev(C_IN).length, '新那套也不穿柱', ev(C_IN));
});

sc('中2 柱子移到中間：續接補強料也截到柱面，移走後恢復', () => {
  mk([COL()]); ev(`frameBuild(${JSON.stringify(H.ceil(2400))})`); const s0 = sp(); ok(s0.length >= 3, '有續接補強料', s0);
  const at = ev(`(() => { const p = getCurrentItem().assemblyItems.filter(p => p.spOff).sort((a, b) => a.pos[0] - b.pos[0])[0]; return [p.pos[0], p.pos[2], p.length]; })()`);
  const mv = (x, z, s = 400) => { ev(`(() => { const it = getCurrentItem(), c = it.site.find(x => x.id === 'col'); c.pos = [${x}, 1300, ${z}]; c.size = [${s}, 2600, ${s}]; reconcileSupply(it); saveLibraryToStorage(); renderAll(false); })()`); };
  mv(at[0] + 124, at[1]); ok(!ev(C_IN).length, '柱子壓在補強料上：沒有料或板穿柱', ev(C_IN)); ok(!clash().length, '健檢沒有穿柱', clash()); ok(!cutsOk().length, '加工件數量＝實際支數', cutsOk());
  ok(sp().length === s0.length + 1, '那支補強料切成兩段', [s0, sp()]);
  mv(at[0], at[1], 1000); ok(!ev(C_IN).length, '柱子大到把整支補強料包住：也不穿柱', ev(C_IN)); ok(sp().length === s0.length - 1, '那支先收起來', [s0, sp()]); ok(!cutsOk().length, '加工件數量＝實際支數（收起來的不算）', cutsOk());
  const js = ev('JSON.stringify(getCurrentItem())'), v = ev(`(() => { const r = validateWorkItem(JSON.parse(${JSON.stringify(js)})); return r.ok ? (r.item.colHid || []).length : -1; })()`); ok(v === 1, '存檔再讀回：收起來的那支還在', v);
  mv(1800, 1300); ok(JSON.stringify(sp()) === JSON.stringify(s0), '柱子移走：補強料全部回到原本的長度', [s0, sp()]); ok(!cutsOk().length, '加工件數量也回來', cutsOk());
  ok(!ev('(getCurrentItem().colHid || []).length'), '沒有收起來的了');
});

sc('中3 預設房間（只有後牆、左牆）新放的料不會進牆角', () => {
  newItem({ site: H.room({ w: 4000, d: 3000, h: 2600 }).filter(x => !/前牆|右牆/.test(x.name)), stock: H.STK() }); save(); H.M.renderAll(false);
  const p = ev(`(() => { const it = getCurrentItem(), raw = it.rawMaterials[0]; takeLength(1200); takeLength(800); return it.assemblyItems.map(q => objExtent(it, { kind: 'wood', id: q.instanceId })); })()`);
  const W = ev(`getCurrentItem().site.filter(x => /牆/.test(x.name)).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }))`);
  const inW = p.filter(b => W.some(w => [0, 1, 2].every(k => Math.min(b.max[k], w.max[k]) - Math.max(b.min[k], w.min[k]) > 1.5)));
  ok(p.length === 2 && !inW.length, '兩支都不在牆裡', p.map(b => [b.min, b.max]));
  ok(!ev(`computeStructureIssues(getCurrentItem()).map(x => x.text || x.msg || x.title || '').filter(t => /穿入現場/.test(t))`).length, '健檢沒有穿入牆');
  newItem({ site: H.room({ w: 4000, d: 3000, h: 2600, ox: 6000 }), stock: H.STK() }); save(); H.M.renderAll(false);
  const q = ev(`(() => { const it = getCurrentItem(); takeLength(1200); const p = it.assemblyItems[0]; return p.pos; })()`); ok(q[0] > 4000 && q[0] < 8000, '四面牆的房間不在原點：照舊放進房間裡', q);
});

sc('另 存檔讀回（validateWorkItem）：避柱的記號還在，柱子再移也會更新', () => {
  mk([COL()]); ev(`frameBuild(${JSON.stringify(H.ceil(2400))})`); const js = ev('JSON.stringify(getCurrentItem())');
  const v = ev(`(() => { const r = validateWorkItem(JSON.parse(${JSON.stringify(js)})); return r.ok ? JSON.stringify(r.item) : ''; })()`); ok(!!v, '讀得回來');
  const c = (x) => [x.modRules.filter(r => r.col).length, x.assemblyItems.filter(p => p.col).length, x.extraLayers.filter(l => l.col).length, x.extraLayers.filter(l => l.colOf).length, x.fasteners.filter(f => f.col).length];
  ok(JSON.stringify(c(JSON.parse(js))) === JSON.stringify(c(JSON.parse(v))), '規則、料、板、固定點的避柱記號都留著', [c(JSON.parse(js)), c(JSON.parse(v))]);
  newItem(JSON.parse(v)); save(); H.M.renderAll(false); ev('reconcileSupply(getCurrentItem())');
  const n0 = ev('getCurrentItem().extraLayers.length'); ok(n0 === JSON.parse(js).extraLayers.length, '讀回後重排：板數一樣（不會重複挖）', [n0, JSON.parse(js).extraLayers.length]);
  ev(`(() => { const it = getCurrentItem(); it.site = it.site.filter(x => x.id !== 'col'); reconcileSupply(it); saveLibraryToStorage(); renderAll(false); })()`);
  ok(ev('getCurrentItem().extraLayers.filter(l => l.colOf || l.col).length') === 0 && ev('getCurrentItem().assemblyItems.filter(p => p.col || p.colOf).length') === 0, '讀回後把柱子拿掉：骨架和板回到完整', ev('getCurrentItem().extraLayers.length'));
});

const fs = await import('node:fs'), SRC = fs.readFileSync(process.env.HTML, 'utf8');
sc('低5 平面圖的 Z 箭頭朝前（往下），寫「Z 前」', () => {
  ok(!/fillText\(plan \? 'Z 後'/.test(SRC) && /fillText\(plan \? 'Z 前'/.test(SRC), '標籤寫 Z 前');
  ok(/g\.lineTo\(o0\[0\], o0\[1\] \+ \(plan \? 46 : -46\)\)/.test(SRC), '平面時箭頭往下（數字變大的方向）');
});
sc('低7 加工件表單提示寫「加入裁切計畫」', () => { ok(/'加入裁切計畫'\)\) return;/.test(SRC) && !/'加入裁切'\)\) return;/.test(SRC), '提示和按鈕同名'); });

console.log(`t120J pass ${P} fail ${F}`); process.exit(0);
