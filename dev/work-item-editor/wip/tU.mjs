// 119U 測試：第十四輪實測（Claude Duet 2026-12-19）的介面修正 2、3、4、5、6、8、9
// 用法（scratchpad 資料夾）：MOD=wip/build/mod87.mjs HTML=wip/build/work-item-editor.html node wip/tU.mjs
//        修改前對照：MOD=wip/base/mod87.mjs HTML=wip/base/work-item-editor.html node wip/tU.mjs（應該失敗）
// 整支模組跑在 wip/hU.mjs（假 DOM＋本機 three）；retargetPart／longRetarget／paintStepAt／splitRender／scrCopyText／dwgSettings／frameBuild 都是真的程式（含所有包裝）
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const fails = new Set(); let cur = '';
const ok = (c, m, d = '') => { if (c) P++; else { F++; fails.add(cur); console.log('✗', `[${cur}]`, m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'wip/hU.mjs');
const { M, newItem, save, toasts } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'wip/build/work-item-editor.html'), 'utf8');
const near = (a, b, t = 0.6) => Math.abs(a - b) <= t;
const last = () => toasts[toasts.length - 1] || '';
const scs = []; const sc = (name, f) => scs.push([name, f]);
const it = () => M.getCurrentItem();
const W = (id, len, pos, o = {}) => ({ instanceId: id, stepId: 's1', cutReqId: 'c' + len, name: o.name || `加工件 ${len}mm`, w: 27, h: 33, length: len, pos, rot: o.rot || [0, 0, 0], color: '#e09f3e', ...o.ex });
const cuts = (...L) => L.map(([len, qty]) => ({ id: 'c' + len, rawId: 'r', name: '', targetLength: len, qty, color: '#e09f3e' }));
const ends = (p) => { const e = ev(`objExtent(getCurrentItem(), { kind: 'wood', id: '${p}' })`); return e; };
const part = (id) => it().assemblyItems.find(p => p.instanceId === id);

// ───────── 2 改長度 ─────────
// 使用者的情境：房間淨寬 3600（左牆內面 x=-1800）；2424 料左端頂左牆，右端接 300 續接料（再加一支跨接縫的補強料、續接料上一個固定點）
const setup2 = (o = {}) => {
  const site = o.noRoom ? [] : H.room({ w: o.w || 3600, d: 3000, h: 2600 });
  const A = W('A', 2424, [-1800 + 1212, 16.5, 0]), B = W('B', 300, [-1800 + 2424 + 150, 16.5, 0]);
  const parts = o.parts || [A, B];
  const x = newItem({ site, rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 4 }], cutRequests: cuts([2424, 2], [300, 1], [600, 1]), assemblyItems: parts, fasteners: o.fx || [] });
  save(); M.renderAll(false); toasts.length = 0; return x;
};
sc('2a) 使用者情境：左端頂牆、右端接續接料 → 左端不動、續接料（和補強料、固定點）跟著移', () => {
  const SPL = W('SP', 600, [624, 16.5, 27], { ex: { spOff: [0, 0, 27] }, name: '續接補強料 600mm' });
  setup2({ parts: [W('A', 2424, [-588, 16.5, 0]), W('B', 300, [774, 16.5, 0]), SPL], fx: [{ id: 'f1', stepId: 's1', pos: [800, 33, 0], label: '固定點' }, { id: 'f0', stepId: 's1', pos: [-1000, 33, 0], label: '固定點' }] });
  const r = ev(`retargetPart(getCurrentItem().assemblyItems.find(p => p.instanceId === 'A'), 2000)`);
  const A = part('A'), B = part('B'), S = part('SP'), eA = ends('A'), eB = ends('B');
  ok(r === true && A.length === 2000, '改成 2000', { r, len: A.length });
  ok(near(eA.min[0], -1800), '左端還頂著左牆（x=-1800；改之前從中心縮會變 -1588，離牆 212）', eA.min[0]);
  ok(near(eA.max[0], 200), '右端在 200', eA.max[0]);
  ok(near(eB.min[0], eA.max[0]), '續接的 300 料跟著移，接縫沒有斷開（改之前空出 212）', { A: eA.max[0], B: eB.min[0] });
  ok(near(B.length, 300), '續接料長度不變', B.length);
  ok(near(S.pos[0], 624 - 424), '跨接縫的補強料跟著移 424', S.pos[0]);
  const f = it().fasteners; ok(near(f.find(x => x.id === 'f1').pos[0], 800 - 424) && near(f.find(x => x.id === 'f0').pos[0], -1000), '續接料上的固定點跟著移、2424 上的不動', f.map(x => x.pos[0]));
  ok(/^已改為 2000mm（左端頂牆不動，另一端接著的 1 支續接料和 1 支補強料跟著移 424mm），步驟 2 的裁切已同步$/.test(last()), '提示說固定哪一端、誰跟著移', last());
  M.performUndo(); ok(near(ends('A').min[0], -1800) && part('A').length === 2424 && near(part('B').pos[0], 774), 'Ctrl+Z 一次全部復原', { A: part('A').length, B: part('B').pos });
});
sc('2b) 只有一端頂牆（另一端沒接東西）→ 固定頂牆那端', () => {
  setup2({ parts: [W('A', 2424, [1800 - 1212, 16.5, 0])] });
  ev(`retargetPart(getCurrentItem().assemblyItems[0], 1800)`); const e = ends('A');
  ok(near(e.max[0], 1800) && near(e.min[0], 0), '右端還頂右牆，左端縮到 0', e);
  ok(last().startsWith('已改為 1800mm（右端頂牆不動）'), '提示：右端頂牆不動', last());
});
sc('2c) 兩端都沒頂住 → 照舊從中心縮', () => {
  setup2({ parts: [W('A', 2424, [0, 16.5, 0])] });
  ev(`retargetPart(getCurrentItem().assemblyItems[0], 2000)`); const e = ends('A');
  ok(near(e.min[0], -1000) && near(e.max[0], 1000), '中心不動，兩端各縮 212', e);
  ok(last() === '已改為 2000mm，步驟 2 的裁切已同步', '提示照舊', last());
});
sc('2d) 兩端都頂牆（牆到牆）→ 照舊從中心縮', () => {
  setup2({ w: 2424, parts: [W('A', 2424, [0, 16.5, 0])] });
  ev(`retargetPart(getCurrentItem().assemblyItems[0], 2000)`); const e = ends('A');
  ok(near(e.min[0], -1000) && near(e.max[0], 1000), '兩端都頂住：從中心縮', e); ok(last() === '已改為 2000mm，步驟 2 的裁切已同步', '提示照舊', last());
});
sc('2e) 沒有房間、只有一端接著別的料（端面相接，留 0.8mm 縫也算）→ 固定接著的那端', () => {
  setup2({ noRoom: true, parts: [W('A', 2424, [-1212, 16.5, 0]), W('B', 300, [150.8, 16.5, 0])] });
  ev(`retargetPart(getCurrentItem().assemblyItems.find(p => p.instanceId === 'A'), 2000)`); const e = ends('A');
  ok(near(e.max[0], 0) && near(e.min[0], -2000), '右端（接著 300 料）不動，左端縮', e);
  ok(near(part('B').pos[0], 150.8), '接著的那支不動', part('B').pos);
  ok(last().startsWith('已改為 2000mm（右端接著「加工件 300mm」不動）'), '提示：右端接著「…」不動', last());
});
sc('2f) 直立料站在地上 → 下端貼地不動', () => {
  setup2({ parts: [W('A', 2424, [0, 1212, 0], { rot: [0, 0, Math.PI / 2] })] });
  ev(`retargetPart(getCurrentItem().assemblyItems[0], 2000)`); const e = ends('A');
  ok(near(e.min[1], 0) && near(e.max[1], 2000), '下端還在地面 y=0', e); ok(last().startsWith('已改為 2000mm（下端貼地不動）'), '提示：下端貼地不動', last());
});
sc('2g) 屬性面板的長度欄（電腦「屬性」、手機「改尺寸」共用 insp-len）也套用', () => {
  setup2(); M.appState.selectedObjs = [{ kind: 'wood', id: 'A' }];
  const L = (globalThis.__LS || []).filter(l => l.ty === 'change' && /insp-len/.test(String(l.fn)) && /retargetPart/.test(String(l.fn)));
  ok(L.length === 1, '找到長度欄的 change 監聽器', L.length);
  if (L.length) L[0].fn({ target: { id: 'insp-len', value: '2000' }, stopPropagation() {} });
  const eA = ends('A'), eB = ends('B'); ok(part('A').length === 2000 && near(eA.min[0], -1800) && near(eB.min[0], eA.max[0]), '從長度欄改：左端頂牆、續接料沒斷', { len: part('A').length, eA, eB });
});
sc('2h) 改得比原料長（自動續接那條路）：頂牆那端不動，續接料跟著往外移', () => {
  setup2(); ev(`retargetPart(getCurrentItem().assemblyItems.find(p => p.instanceId === 'A'), 3000)`);
  const main = it().assemblyItems.filter(p => !p.spOff && p.instanceId !== 'B'), lo = Math.min(...main.map(p => ends(p.instanceId).min[0])), hi = Math.max(...main.map(p => ends(p.instanceId).max[0])), eB = ends('B');
  ok(near(lo, -1800) && near(hi, 1200), '新的 3000（分段）從左牆 -1800 到 1200', { lo, hi });
  ok(near(eB.min[0], 1200) && near(eB.max[0], 1500), '原本接著的 300 料跟著移到 1200～1500', eB);
  ok(/；左端頂牆不動，另一端接著的 1 支續接料跟著移 576mm$/.test(last()), '提示補上固定哪一端', last());
});

// ───────── 3 順序畫筆換下一層 ─────────
const setup3 = () => {
  const x = newItem({ assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補料' }], cutRequests: cuts([2424, 2]), stock: H.STK(),
    assemblyItems: [W('br', 2424, [0, 16.5, 0], { name: '橫撐 #2' })],
    extraLayers: [{ id: 'bd', stepId: 's1', stockId: 'st', name: '915×1830 矽酸鈣板 (6mm)', w: 915, h: 6, d: 1830, pos: [0, 36, 0], rot: [0, 0, 0], color: '#ffffff' }] });
  M.appState.activeSubStepId = 's2'; M.appState.assemblyTool = 'paint'; save(); M.renderAll(false); toasts.length = 0; return x;
};
const scr = (x, y, z) => ev(`(() => { setEditCameraView('top'); editCamera.updateMatrixWorld(true); editCamera.updateProjectionMatrix(); const p = new THREE.Vector3(${x}, ${y}, ${z}).project(editCamera); return [(p.x + 1) / 2 * 800, (1 - p.y) / 2 * 800]; })()`);
// 真的瀏覽器每一格畫面都會更新矩陣；假環境沒有繪製迴圈，點之前先更新（不然 renderAll 新建的物件還在原點）
const click = ([cx, cy]) => ev(`(editContentGroup.updateMatrixWorld(true), handleNoteClick({ clientX: ${cx}, clientY: ${cy}, pointerType: 'mouse' }))`);
const stepOf = (kind, id) => (kind === 'wood' ? it().assemblyItems.find(p => p.instanceId === id) : it().extraLayers.find(l => l.id === id)).stepId;
sc('3) 上視圖點被板蓋住的橫撐：同一點再點一次換下一層', () => {
  setup3(); const pt = scr(300, 16.5, 0);
  click(pt); ok(stepOf('layer', 'bd') === 's2' && stepOf('wood', 'br') === 's1', '第一下：最上層的板改到 3-2', { bd: stepOf('layer', 'bd'), br: stepOf('wood', 'br') });
  ok(last() === '「915×1830 矽酸鈣板 (6mm)」改到步驟 3-2', '第一下提示照舊', last());
  click([pt[0] + 3, pt[1] - 2]);
  ok(stepOf('wood', 'br') === 's2', '第二下（同一位置 6px 內）：換到下一層的橫撐，改到 3-2（改之前一直點到板）', stepOf('wood', 'br'));
  ok(stepOf('layer', 'bd') === 's1', '上一下誤改的板放回原本的 3-1', stepOf('layer', 'bd'));
  ok(last() === '換到下一層：「橫撐 #2」改到步驟 3-2（「915×1830 矽酸鈣板 (6mm)」放回步驟 3-1）', '提示「換到下一層：「橫撐 #2」」', last());
  M.performUndo(); ok(stepOf('wood', 'br') === 's1' && stepOf('layer', 'bd') === 's2', 'Ctrl+Z 一次：回到第一下之後的狀態', { bd: stepOf('layer', 'bd'), br: stepOf('wood', 'br') });
  M.performRedo();
  click([pt[0] + 3, pt[1] - 2]); ok(last().startsWith('回到最上層：「915×1830 矽酸鈣板 (6mm)」'), '第三下：繞回最上層', last());
  const far = scr(-300, 16.5, 0); click(far); ok(last().startsWith('「915×1830 矽酸鈣板 (6mm)」'), '點不同位置：從最上層開始', last());
  click([far[0] + 20, far[1]]); ok(!/換到下一層/.test(last()), '離開超過 6px 不算同一位置', last());
});

// ───────── 4 拆步驟件數 ─────────
const setup4 = (nl = 1, nf = 10) => {
  const ws = Array.from({ length: 8 }, (_, i) => W('w' + i, 2424, [0, 16.5, i * 400]));
  const ls = Array.from({ length: nl }, (_, i) => ({ id: 'l' + i, stepId: 's1', stockId: 'st', name: '板', w: 915, h: 6, d: 1830, pos: [0, 36, 0], rot: [0, 0, 0], color: '#fff' }));
  const fs2 = Array.from({ length: nf }, (_, i) => ({ id: 'f' + i, stepId: 's1', pos: [i * 10, 33, 0], label: '固定點' }));
  newItem({ cutRequests: cuts([2424, 8]), stock: H.STK(), assemblyItems: ws, extraLayers: ls, fasteners: fs2, assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '步驟 2' }] });
  M.appState.splitMode = true; save(); M.renderAll(false);
  M.appState.selectedObjs = [...ws.map(p => ({ kind: 'wood', id: p.instanceId })), ...ls.map(l => ({ kind: 'layer', id: l.id })), ...fs2.map(f => ({ kind: 'fastener', id: f.id }))];
  ev('splitRender()'); return ev('splitPanel.innerHTML');
};
sc('4) 拆步驟：件數把料、板、固定點分開寫', () => {
  const h = setup4(); ok(h.includes('已選 <b>9 件（8 支料、1 片板）＋10 個固定點</b>'), '「已選 9 件（8 支料、1 片板）＋10 個固定點」（改之前「已選 19 件」）', (h.match(/已選 <b>[^<]*<\/b>[^。]*/) || [''])[0]);
  ok(h.includes('＋ 把選取的 9 件（8 支料、1 片板）＋10 個固定點拆成新步驟'), '按鈕同樣寫法（改之前「把選取的 19 件」）', (h.match(/把選取的[^<]*/) || [''])[0]);
  const h2 = setup4(0, 0); ok(h2.includes('已選 <b>8 支料</b>') && !/＋0|0 個固定點/.test(h2) && h2.includes('把選取的 8 支料拆成新步驟'), '只有料：「8 支料」，不寫「＋0 個固定點」', (h2.match(/已選 <b>[^<]*<\/b>/) || [''])[0]);
  setup4(); toasts.length = 0; ev("splitMove('s2', '步驟 2')"); ok(last() === '已把 9 件（8 支料、1 片板）＋10 個固定點 移到「步驟 2」', '移入的提示也分開寫', last());
});

// ───────── 5 複製給 AI 附現場環境 ─────────
sc('5) 複製給 AI：另附「現場環境（參考，不要寫進劇本）」，劇本 JSON 不變', () => {
  newItem({ cutRequests: cuts([2424, 3]), assemblyItems: [W('a', 2424, [0, 16.5, -1200], { name: '橫撐 頭' }), W('b', 2424, [0, 16.5, 1200], { name: '橫撐 尾' }), W('m', 2424, [0, 16.5, 0])] }); save(); M.renderAll(false);
  const t0 = ev('scrCopyText(getCurrentItem())'); ok(!t0.includes('現場環境'), '沒有現場物件、基準面、墨線、連動規則：整段不出現（和以前一樣）');
  const x = it(); x.site = [...H.room({ w: 3600, d: 3000, h: 2600 }), { id: 'beam', name: 'RC 樑', size: [3600, 500, 300], pos: [0, 2350, -1350], fit: 'back' }, { id: 'col', name: 'RC 柱', size: [400, 2600, 400], pos: [-1600, 1300, -1300], fit: 'bl' }];
  x.datums = [{ id: 'dt1', ax: 'y', v: 1000 }, { id: 'dt2', name: '直立 X −1200', ax: 'x', v: -1200 }];
  x.modRules = [{ id: 'mr1', first: 'a', last: 'b', rails: ['m'], mids: [], module: 450, fx: {} }]; save(); M.renderAll(false);
  const t = ev('scrCopyText(getCurrentItem())'), seg = (t.split('【現場環境（參考，不要寫進劇本）】')[1] || '').split('【我的要求】')[0];
  ok(t.includes('【現場環境（參考，不要寫進劇本）】'), '有「現場環境（參考，不要寫進劇本）」段（改之前沒有）');
  ok(t.indexOf('【現場環境') > t.indexOf('檢查') && t.indexOf('【現場環境') < t.indexOf('【我的要求】'), '放在檢查報告之後、【我的要求】之前');
  ok(seg.includes('房間淨尺寸：寬 3600 × 深 3000 × 高 2600 mm'), '房間淨尺寸', seg.split('\n').find(l => l.startsWith('房間')) || '');
  ok(seg.includes('- RC 樑：中心 [0, 2350, -1350]，尺寸 [3600, 500, 300]') && seg.includes('- RC 柱：中心 [-1600, 1300, -1300]，尺寸 [400, 2600, 400]') && seg.includes('- 房間・左牆：中心 ['), '每個現場物件：名稱、中心、尺寸');
  ok(/基準面 2 個：「[^」]+」、「直立 X −1200」/.test(seg), '基準面條數與名稱', seg.split('\n').find(l => l.startsWith('基準面')) || '');
  ok(seg.includes('模數連動規則 1 組') && seg.includes('- 頭「橫撐 頭」、尾「橫撐 尾」：每 450mm 一支，中間現有 0 支；跟著 1 支主料'), '模數連動規則摘要', seg.split('\n').filter(l => /連動|頭「/.test(l)).join(' / '));
  const js = ev('scrStringify(itemToScript(getCurrentItem()))'); ok(t.includes('```json\n' + js + '\n```'), '劇本 JSON 照舊（格式不變）');
  ok(!/```json[\s\S]*現場環境[\s\S]*```/.test(t.split('【現場環境')[0] + '```'), '現場環境不在 JSON 區塊裡');
  ok(html.includes("檢查報告${uEnvText(item) ? '、現場環境（參考）' : ''}。"), '視窗說明也提到現場環境');
});

// ───────── 6 圖面隱藏／顯示 ─────────
const dwgRun = (hide, name = 'plan') => {
  const els = { 'm-dw-name': { value: name }, 'm-pin-x': { value: '0' }, 'm-pin-y': { value: '0' }, 'm-pin-z': { value: '0' }, 'm-pin-hide': { checked: hide }, 'm-pin-pl': { value: 'floor' }, 'm-pin-r': { value: '0' }, 'm-pin-st': { value: 'line' } };
  globalThis.__uEls = els; return ev(`(() => { const _g = document.getElementById; document.getElementById = (id) => (globalThis.__uEls[id] || _g(id)); let cfg = null; const _om = openModal; openModal = (c) => { cfg = c; }; try { dwgSettings(); const r = cfg && cfg.onConfirm(); return { r, has: !!cfg }; } finally { openModal = _om; document.getElementById = _g; } })()`);
};
sc('6) 圖面設定勾／取消「暫時不顯示這張底圖」：提示說隱藏／顯示', () => {
  newItem({ drawings: [{ id: 'dw1', name: 'plan', w: 800, h: 600, pin: { pl: 'floor', r: 0, st: 'line', W: 3604, ax: 0.1, ay: 0.1, p: [0, 0, 0] } }] }); save(); ev("dwgCur = 'dw1'");
  toasts.length = 0; toasts.push('已把「plan」貼到地面（整張約 3604 × 2403 mm）');
  const r = dwgRun(true); ok(r.has, '打開了圖面設定', r);
  ok(it().drawings[0].pin.hide === 1, '勾選後 pin.hide=1');
  ok(last() === '已隱藏「plan」的底圖', '提示「已隱藏「plan」的底圖」（改之前沒有新提示，畫面還留著「已把「plan」貼到地面…」）', last());
  dwgRun(false); ok(!it().drawings[0].pin.hide && last() === '已顯示「plan」的底圖', '取消勾選 →「已顯示「plan」的底圖」', last());
  dwgRun(false, '平面圖'); ok(it().drawings[0].name === '平面圖' && last() === '已更新圖面設定', '只改名稱 →「已更新圖面設定」', last());
});

// ───────── 8 柱子對齊後的提示 ─────────
sc('8) RC 柱按「左後角」：提示說靠到哪裡', () => {
  newItem({ site: [...H.room({ w: 3600, d: 3000, h: 2600 }), { id: 'col', name: 'RC 柱', size: [400, 2600, 400], pos: [0, 1300, 0] }, { id: 'beam', name: 'RC 樑', size: [3000, 500, 300], pos: [0, 2350, 0] }] }); save(); M.renderAll(false);
  const L = (globalThis.__LS || []).filter(l => l.ty === 'click' && /data-site-fit/.test(String(l.fn)) && /siteFit\(it, x, w\)/.test(String(l.fn)));
  ok(L.length === 1, '找到對齊鈕的點擊監聽器', L.length);
  const fire = (v) => L[0] && L[0].fn({ target: { closest: (q) => (q === '[data-site-fit]' ? { dataset: { siteFit: v } } : null) } });
  toasts.length = 0; toasts.push('已加入 RC 柱，尺寸與位置可在面板裡調整'); fire('col|bl');
  const c = it().site.find(x => x.id === 'col'); ok(near(c.pos[0], -1600) && near(c.pos[2], -1300), '柱子靠到左後角', c.pos);
  ok(last() === 'RC 柱已靠到左後角', '提示「RC 柱已靠到左後角」（改之前還是「已加入 RC 柱…」）', last());
  fire('col|fr'); ok(last() === 'RC 柱已靠到右前角', '右前角', last());
  fire('beam|back'); ok(/^樑長 3600mm/.test(last()), '樑照舊說樑長', last());
});

// ───────── 9 骨架和同一步驟的料重疊 ─────────
sc('9) 自動骨架放下時和同一步驟的料重疊：跳警告（不阻擋）', async () => {
  const run = async (step) => {
    newItem({ site: H.room({ w: 3600, d: 3000, h: 2600 }), rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 1 }], cutRequests: cuts([2424, 1]), assemblySteps: [{ id: 's1', title: '' }, { id: 's2', title: '' }],
      assemblyItems: [W('old', 2424, [0, 500, -1500 + 13.5], { name: '貼牆角材 2424mm', ex: { stepId: step } })] }); save(); M.renderAll(false); toasts.length = 0;
    const n0 = it().assemblyItems.length, v = M.frameBuild(H.wall('back', 2400)); await new Promise(r => setTimeout(r, 2900));
    return { v, n: it().assemblyItems.length - n0, t: [...toasts] };
  };
  const a = await run('s1'); ok(a.v !== false && a.n > 5, '骨架照樣放下（不阻擋）', a);
  ok(a.t.some(t => /和「貼牆角材 2424mm」重疊，要移開嗎？可以按 Ctrl\+Z 復原/.test(t)), '警告「和「貼牆角材 2424mm」重疊，要移開嗎？可以按 Ctrl+Z 復原」（改之前沒有提醒）', a.t);
  const b = await run('s2'); ok(!b.t.some(t => /重疊，要移開嗎/.test(t)), '舊料在別的步驟：不提醒', b.t);
});

for (const [name, f] of scs) { cur = name; try { await f(); } catch (e) { ok(false, name + ' 例外', String(e?.stack || e).split('\n').slice(0, 4).join(' | ')); } }
if (H.errs.length) console.log('unhandled:', H.errs);
console.log(`\n119U：${P} 通過、${F} 失敗` + (fails.size ? `；失敗的情境：${[...fails].map(s => s.split(')')[0]).join(', ')}` : ''));
process.exit(F ? 1 : 0);
