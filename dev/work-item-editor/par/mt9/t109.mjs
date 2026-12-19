// 109 的邏輯測試：從 base-src 抽出真的函式 + out.html 裡的 new109 程式，DOM 用假物件
import fs from 'fs';
const SRC = fs.readFileSync(process.env.KIT_DIR + '/par/mt9/base.mjs', 'utf8').split('\n');
const L = (a, b) => SRC.slice(a - 1, b).join('\n');
const OUT = (s => s.slice(0, s.indexOf('/* ── 110.')))(fs.readFileSync('out.mjs', 'utf8')); const k0 = OUT.indexOf('/* ── 109. 把完成的結構'); if (k0 < 0) throw Error('no 109');
const NEW = OUT.slice(k0);
const base = [L(50, 50), L(59, 67), L(117, 206), L(209, 222), L(284, 287), L(673, 680), L(1910, 1918), L(2329, 2333)].join('\n');
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  未過：', m); } };
const toasts = [], modals = [];
const el = () => ({ style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, querySelector: () => null, querySelectorAll: () => [], insertAdjacentHTML(p, h) { this._adj = h; }, before(b) { this._before = b; }, contains: () => false, addEventListener() {}, innerHTML: '' });
const els = {}; const getEl = (id) => (els[id] ||= el());
const harness = `
let item0 = null; const getCurrentItem = () => appState.library.find(i => i.id === appState.activeItemId);
const libDirty = new Set(), saveLibraryToStorage = () => {}, updateUndoButtons = () => {}, renderAll = (...a) => { H.renders++; }, closeAllDropdowns = () => {}, selectWorkItem = (id) => { appState.activeItemId = id; };
const computeLayoutPositions = (it) => Object.fromEntries(it.assemblySteps.map((s, i) => [s.id, { x: i * 400, y: 0 }]));
const showToast = (m, t) => H.toasts.push([m, t || '']); const openModal = (o) => H.modals.push(o); const closeModal = () => {}; const openConfirmModal = (t, m, y, c) => H.modals.push({ title: t, bodyHtml: m, onConfirm: y, confirmText: c });
const modalDialog = { querySelectorAll: () => [] }; const document = { getElementById: H.getEl, querySelector: (q) => H.q(q), createElement: H.el }; const window = { addEventListener: (t, f, c) => H.win.push([t, f, c]) };
const keySheet = H.el(), viewerBar = H.el(), btnViewer = H.el(), splitPanel = H.el(), palette = H.el(); viewerBar.querySelector = (q) => q === '.viewer-tag' ? viewerBar : null;
const SPLIT_COL = ['#111', '#222', '#333']; const splitAll = (it) => it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId, d: p }));
const getObjectData = (it, r) => it.assemblyItems.find(p => p.instanceId === r.id);
function splitMove(sid, label) { const it = getCurrentItem(); appState.selectedObjs.forEach(r => { const d = getObjectData(it, r); if (d) d.stepId = sid; }); appState.selectedObjs = []; }
const cutLastKey = () => 'cut', flowNodes = [], focusNode = () => {}, ic = () => '', fitAllNodes = () => {}, updateTourProgressUI = () => {}, bigWorkspace = H.el();
let tourTimer = null; const stopTour = () => { tourTimer = null; }; const setTimeout = (f) => { H.timers.push(f); return 1; };
const isSampleItem = (i) => ['item_ceiling_915', 'item_partition_wall', 'item_shelf_900'].includes(i.id);
const computeCuttingPlan = (it) => H.plan(it), cutTag = () => '', bomLayerRows = () => [], cutSteps = () => [];
const saveCommonLayers = () => {}; const dwgGet = (id) => H.dwgGet(id), dwgPut = (id, b) => H.dwgPut(id, b);
let deleteSubStep = (id) => H.orig.push(['del', id]), stepExtrasPrint = () => '<br>原本的附註', exportBomCsv = () => {}, openSubStepModal = () => {}, subMenuItems = () => [], splitRender = () => {}, cutDo = () => {};
let applyBigCanvasLayoutMode = (m) => { const it = getCurrentItem(); it.layoutMode = m; it.manualLayout = false; it.nodePositions = computeLayoutPositions(it); };
let toggleBigCanvasTour = () => {}, buildVisibleFlowNodeDefs = (it) => H.defs(it);
const moveSubStep = () => {}, menuFrom = () => {};
let stSteps = []; let stBuildSteps = () => { const it = getCurrentItem(); stSteps = it.assemblySteps.map((s, i) => ({ key: s.id, desc: s.desc || '', sub: s })); };
`;
const H = { toasts, modals, el, getEl, win: [], timers: [], renders: 0, orig: [], q: () => null, plan: () => ({ results: [], issues: [] }), defs: () => [], dwgStore: new Map() };
H.dwgGet = async (id) => H.dwgStore.get(id); H.dwgPut = async (id, b) => { H.dwgStore.set(id, { blob: b }); };
const names = ['H']; const api = new Function(...names, `${harness}\n${base}\n${NEW}\nreturn { appState, historyMap, getHistory, performUndo, validateWorkItem, createDefaultPresets, stepMats109, descOf109, subMergeDel109, subDelAll109, get deleteSubStep() { return deleteSubStep; }, get stepExtrasPrint() { return stepExtrasPrint; }, get openSubStepModal() { return openSubStepModal; }, get subMenuItems() { return subMenuItems; }, spNew109, spMove109, sampleSig109, factorySigs109, sampleEdited109, get cutDo() { return cutDo; }, cardUndo109, get applyBigCanvasLayoutMode() { return applyBigCanvasLayoutMode; }, get toggleBigCanvasTour() { return toggleBigCanvasTour; }, get buildVisibleFlowNodeDefs() { return buildVisibleFlowNodeDefs; }, yieldAll109, KEY_SHEET, keySheet, viewerBar, dwgDecode109, dwgPack109, dwgUnpack109, b64of109, mergePlan109, itemSig109, flowNodes, get stSteps() { return stSteps; }, get stBuildSteps() { return stBuildSteps; }, setTour(v) { tourTimer = v; }, getTour: () => tourTimer, checkPhaseContiguity };`)(H);
const A = api;
const mkItem = () => ({ id: 'it1', name: '測試', category: '', kerf: 3, rawMaterials: [{ id: 'r', name: '角材', w: 33, h: 27, length: 2424, qty: 5, color: '#d4a373' }], cutRequests: [{ id: 'c', rawId: 'r', name: '立柱', targetLength: 2400, qty: 4, color: '#e09f3e' }],
  assemblySteps: [{ id: 'a', title: '一', desc: '', phase: 'P' }, { id: 'b', title: '二', desc: '自訂施工子步驟', phase: 'P' }, { id: 'c2', title: '三', desc: '', phase: 'Q' }],
  assemblyItems: [1, 2, 3, 4].map(i => ({ instanceId: 'p' + i, stepId: 'b', cutReqId: 'c', name: `立柱 2400mm #${i}`, w: 33, h: 27, length: 2400, pos: [i * 100, 0, 0], rot: [0, 0, 0] })),
  extraLayers: [{ id: 'l1', stepId: 'b', name: '矽酸鈣板', w: 915, h: 6, d: 1830, pos: [0, 0, 0], rot: [0, 0, 0], color: '#e2e8f0', opacity: 0.9 }, { id: 'l2', stepId: 'b', name: '矽酸鈣板', w: 915, h: 6, d: 1830, pos: [0, 0, 0], rot: [0, 0, 0], color: '#e2e8f0', opacity: 0.9 }],
  fasteners: [{ id: 'f1', stepId: 'b', pos: [0, 0, 0], label: '釘' }], notes: [{ id: 'n1', stepId: 'b', text: 'x' }], dims: [{ id: 'd1', stepId: 'b' }], modRules: [{ id: 'm1', sheet: { stepId: 'b' } }, { id: 'm2', block: { stepId: 'b' } }, { id: 'm3', sheet: { stepId: 'a' } }],
  nodePositions: { a: { x: 0, y: 0 }, b: { x: 400, y: 0 }, c2: { x: 800, y: 0 } }, manualLayout: true, layoutMode: 'auto', collapsedPhases: [] });
const reset = (it = mkItem()) => { A.appState.library = [it]; A.appState.activeItemId = it.id; A.appState.activeSubStepId = 'b'; A.appState.selectedObjs = []; A.historyMap.clear(); toasts.length = 0; modals.length = 0; return it; };

console.log('C3 這一步的料');
{ const it = reset(); const m = A.stepMats109(it, 'b'); ok(m.join('、') === '立柱 2400mm ×4、矽酸鈣板 915×1830 ×2', m.join('、'));
  ok(A.stepExtrasPrint(it, it.assemblySteps[1]).startsWith('<br><b>這一步要裝的料：</b>立柱 2400mm ×4、矽酸鈣板 915×1830 ×2<br>原本的附註'), '列印附上料');
  it.extraLayers[0].name = '915×1830 矽酸鈣板 (6mm)'; ok(A.stepMats109(it, 'b').includes('915×1830 矽酸鈣板 (6mm) ×1'), '名稱已含尺寸不重複'); }

console.log('C1 刪除步驟併料');
{ let it = reset(); A.deleteSubStep('b'); ok(modals.length === 1 && modals[0].confirmText === '刪步驟，料併到上一步', '有料時兩個選擇'); ok(els['modal-ok']?._before?.textContent === '連料一起刪', '次要按鈕');
  modals[0].onConfirm(); it = A.appState.library[0]; ok(it.assemblySteps.map(s => s.id).join() === 'a,c2', '步驟刪掉');
  ok(it.assemblyItems.every(p => p.stepId === 'a') && it.extraLayers.every(l => l.stepId === 'a') && it.fasteners[0].stepId === 'a' && it.notes[0].stepId === 'a' && it.dims[0].stepId === 'a', '料都併到 a');
  ok(it.modRules[0].sheet.stepId === 'a' && it.modRules[1].block.stepId === 'a', 'modRules 跟著改'); ok(!it.nodePositions.b && it.nodePositions.c2.x === 800, '手動排版其他卡不動'); ok(A.appState.activeSubStepId === 'a', '目前步驟換到 a');
  A.performUndo(); it = A.appState.library[0]; ok(it.assemblySteps.length === 3 && it.assemblyItems.every(p => p.stepId === 'b') && it.modRules[0].sheet.stepId === 'b', '一次 Ctrl+Z 復原');
  // 第一步併到下一步
  it = reset(); it.assemblyItems[0].stepId = 'a'; modals.length = 0; A.deleteSubStep('a'); ok(modals[0].confirmText === '刪步驟，料併到下一步', '第一步併到下一步'); modals[0].onConfirm(); ok(A.appState.library[0].assemblyItems[0].stepId === 'b', '併到 b');
  // 連料一起刪
  it = reset(); modals.length = 0; A.deleteSubStep('b'); els['modal-ok']._before.onclick(); it = A.appState.library[0]; ok(it.assemblySteps.length === 2 && it.assemblyItems.length === 0 && it.extraLayers.length === 0, '連料一起刪');
  // 沒料照舊
  it = reset(); H.orig.length = 0; A.deleteSubStep('c2'); ok(H.orig.length === 1 && H.orig[0][1] === 'c2', '沒料走原本流程'); }

console.log('C4 新增步驟插在後面');
{ const fill = (v) => { els['m-sub-title'] = { value: v.t }; els['m-sub-desc'] = { value: v.d || '' }; els['m-sub-phase'] = { value: v.p ?? '' }; };
  let it = reset(); A.appState.activeSubStepId = 'a'; A.openSubStepModal(null, false); const m = modals.pop(); ok(/m-sub-phase" list="m-phase-list" value="P"/.test(m.bodyHtml), '階段預設跟目前那步一樣'); fill({ t: '新', p: 'P' }); m.onConfirm();
  it = A.appState.library[0]; ok(it.assemblySteps.map(s => s.title).join() === '一,新,二,三', '插在目前那步後面:' + it.assemblySteps.map(s => s.title)); const ns = it.assemblySteps[1]; ok(ns.desc === '', '沒填說明不塞預設文字'); ok(!!it.nodePositions[ns.id], '手動排版給新卡位置');
  A.performUndo(); ok(A.appState.library[0].assemblySteps.length === 3, '新增可以復原');
  it = reset(); A.openSubStepModal(null, true, 'c2'); fill({ t: '尾', p: 'Q' }); modals.pop().onConfirm(); ok(A.appState.library[0].assemblySteps.map(s => s.title).join() === '一,二,三,尾', '插在指定步驟之後');
  it = reset(); A.openSubStepModal(null, false, 'a'); fill({ t: '亂', p: 'Q' }); modals.pop().onConfirm(); H.timers.splice(0).forEach(f => f()); const cm = modals.pop(); ok(cm && /階段必須連續/.test(cm.title), '會拆開階段時詢問'); H.timers.length = 0;
  it = reset(); A.openSubStepModal(it.assemblySteps[1], false); const em = modals.pop(); ok(/<textarea[^>]*><\/textarea>/.test(em.bodyHtml), '舊預設說明編輯時顯示空白'); fill({ t: '二改', p: 'P' }); em.onConfirm(); ok(A.appState.library[0].assemblySteps[1].desc === '自訂施工子步驟', '沒改說明就不動資料');
  const mi = A.subMenuItems(it, it.assemblySteps[1], true).filter(x => x && x !== '-').map(x => x.label); ok(mi.join() === '在這之後新增一步…,改名…,編輯步驟內容…,往前移,往後移,刪除這個步驟', mi.join()); }

console.log('C5 拆步驟');
{ let it = reset(); A.appState.selectedObjs = [{ kind: 'wood', id: 'p1' }, { kind: 'wood', id: 'p2' }]; A.spNew109(); it = A.appState.library[0];
  ok(it.assemblySteps.map(s => s.id).slice(0, 2).join() === 'a,b' && it.assemblySteps[2].phase === 'P' && it.assemblySteps[3].id === 'c2', '新步驟插在 b 後面、同階段'); const nid = it.assemblySteps[2].id; ok(it.assemblyItems.filter(p => p.stepId === nid).length === 2, '料移過去'); ok(!!it.nodePositions[nid], '新卡有位置');
  ok(A.checkPhaseContiguity(it.assemblySteps).ok, '階段連續');
  it = reset(); A.spMove109(2, 1); it = A.appState.library[0]; ok(it.assemblySteps.map(s => s.id).join() === 'a,c2,b', '跨階段往前:' + it.assemblySteps.map(s => s.id + s.phase)); ok(A.checkPhaseContiguity(it.assemblySteps).ok, '移完仍連續'); ok(it.nodePositions.c2.x === 400 && it.nodePositions.b.x === 800, '卡片位置交換'); }

console.log('C6 範例比對');
{ const P = A.createDefaultPresets(); const sigs = A.factorySigs109(); const V = P.map(p => A.validateWorkItem(JSON.parse(JSON.stringify(p))).item);
  ok(V.every(v => !A.sampleEdited109(v, sigs)), '沒改過的範例（驗證過）判定為沒改'); ok(P.every(v => !A.sampleEdited109(v, sigs)), '沒改過的範例（原始）判定為沒改');
  const e = JSON.parse(JSON.stringify(V[0])); e.assemblyItems[0].pos[0] += 50; ok(A.sampleEdited109(e, sigs), '移動過料判定為改過'); const e2 = JSON.parse(JSON.stringify(V[1])); e2.nodePositions = { x: 1 }; e2.rawMaterials[0].qty += 3; ok(!A.sampleEdited109(e2, sigs), '只動卡片位置／備料數量不算改內容');
  const e3 = JSON.parse(JSON.stringify(V[2])); e3.assemblySteps[0].title += '!'; ok(A.sampleEdited109(e3, sigs), '改名算改過');
  A.appState.library = [e, V[1], V[2], { ...mkItem(), id: 'mine' }]; A.appState.activeItemId = 'mine'; modals.length = 0; els['btn-clear-samples'].onclick(); const m = modals.pop(); m.onConfirm(); ok(A.appState.library.map(i => i.id).join() === 'item_ceiling_915,mine', '只移除沒動過的:' + A.appState.library.map(i => i.id));
  els['btn-reset-presets'].onclick(); const r = modals.pop(); ok(/會補回/.test(r.bodyHtml), '列出要補的'); H.q = () => ({ value: 'fill' }); r.onConfirm(); ok(A.appState.library.length === 4 && A.appState.library.some(i => i.id === 'mine') && A.appState.library.find(i => i.id === 'item_ceiling_915') === e, '只補缺少的、改過的不動'); H.q = () => null; }

console.log('C8 拖卡片復原');
{ let it = reset(); it.manualLayout = false; it.nodePositions.b = { x: 900, y: 50 }; A.cardUndo109(it, 'b', 400, 0); it.manualLayout = true; A.performUndo(); it = A.appState.library[0]; ok(it.nodePositions.b.x === 400 && it.manualLayout === false, '拖曳可復原');
  reset(); const it2 = A.appState.library[0]; A.cardUndo109(it2, 'b', 400, 0); ok(A.getHistory(it2.id).undo.length === 0, '沒移動不記');
  reset(); A.applyBigCanvasLayoutMode('grid'); A.performUndo(); ok(A.appState.library[0].manualLayout === true && A.appState.library[0].nodePositions.c2.x === 800, '套用排列可復原'); }

console.log('C9 導覽接著播');
{ const nodes = [0, 1, 2, 3].map(i => ({ orderIdx: i, key: 'k' + i })); A.flowNodes.push(...nodes); A.appState.tourSpeedMs = 100;
  A.appState.tourIndex = 2; H.timers.length = 0; A.toggleBigCanvasTour(); ok(A.appState.tourIndex === 2, '從目前那步開始'); A.setTour(null);
  A.appState.tourIndex = 3; A.toggleBigCanvasTour(); ok(A.appState.tourIndex === 0, '在最後一步就從頭'); A.setTour(null); A.appState.tourIndex = -1; A.toggleBigCanvasTour(); ok(A.appState.tourIndex === 0, '沒在導覽從頭'); A.setTour(null); A.flowNodes.length = 0; }

console.log('C10／C13 卡片');
{ const it = reset(); it.rawMaterials.push({ id: 'r2', name: 'B', w: 45, h: 35, length: 3600, qty: 2 }, { id: 'r3', name: 'C', w: 25, h: 40, length: 2424, qty: 1 });
  H.plan = () => ({ results: [{ raw: it.rawMaterials[0], totalUsedStock: 4, yieldRate: '90.0' }, { raw: it.rawMaterials[1], totalUsedStock: 2, yieldRate: '50.0' }, { raw: it.rawMaterials[2], totalUsedStock: 0, yieldRate: '0.0' }], issues: [] });
  H.defs = () => [{ key: 'raw', kind: 'raw', stats: ['原料 8 支', 'x', '板材構件 3 件'] }, { key: 'cut', kind: 'cut', stats: [] }, ...it.assemblySteps.map(s => ({ key: s.id, kind: 'sub', subId: s.id, desc: s.desc || '自訂施工子步驟' }))];
  const d = A.buildVisibleFlowNodeDefs(it); ok(d[0].stats.join('|') === '原料 8 支|27×33×2424mm ×5|35×45×3600mm ×2|等 3 種|板材構件 3 件', d[0].stats.join('|'));
  const w = ((90 * 4 * 2424 + 50 * 2 * 3600) / (4 * 2424 + 2 * 3600)).toFixed(1); ok(d[1].stats[1] === `合計利用率 ${w}%`, d[1].stats.join('|'));
  ok(d[3].desc === '這一步要裝：立柱 2400mm ×4、矽酸鈣板 915×1830 ×2', '舊預設說明改顯示料:' + d[3].desc); ok(d[2].desc === '這一步還沒有放料，也還沒有說明。', d[2].desc); }

console.log('C12 快捷鍵');
{ const h = A.keySheet.innerHTML; for (const k of ['放角材時：直接打長度', '放角材時：換方向', '放角材時：翻面', '放角材時：連續放', '放角材時：取消', '切換成複製', 'Ctrl C', '離開目前的工具，回到選取', '畫骨架：複製線', '畫骨架：移動線', '畫骨架：等距排列']) ok(h.includes(k), '缺 ' + k);
  ok(A.viewerBar._adj && A.viewerBar._adj.includes('只在這台裝置看得到'), '檢視模式說明'); }

console.log('C2 圖面');
{ const png = new Uint8Array([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 1, 2, 3]), jpg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0, 16, 1, 2, 3, 4, 5, 6]);
  const it = reset(); it.drawings = [{ id: 'dw1', name: '平面', w: 100, h: 80 }, { id: 'dw2', name: '立面', w: 100, h: 80 }, { id: 'dw3', name: '不在', w: 10, h: 10 }]; it.assemblySteps[0].dwg = { id: 'dw1' };
  H.dwgStore.set('dw1', { blob: new Blob([png], { type: 'image/png' }) }); H.dwgStore.set('dw2', { blob: new Blob([jpg], { type: 'image/jpeg' }) });
  const p = await A.dwgPack109(it); ok(Object.keys(p.files).length === 2 && p.miss.join() === '不在' && p.bytes === png.length + jpg.length, '打包圖面');
  const json = JSON.parse(JSON.stringify({ ...it, drawingFiles: { ...p.files, dw3: 'data:text/html;base64,PHNjcmlwdD4=', evil: 'data:image/png;base64,' + Buffer.from('<svg onload=alert(1)>xxxxxxxx').toString('base64') } }));
  const v = A.validateWorkItem(json); if (!v.ok) console.log(v.reason); ok(v.ok && !('drawingFiles' in v.item), '驗證後不留未知欄位'); ok(v.item.drawings.length === 3, '圖面清單保留');
  H.dwgStore.clear(); const r = await A.dwgUnpack109(v.item, json.drawingFiles); ok(r.ok === 2 && r.bad === 1, '寫回 2 張、擋掉 1 張:' + JSON.stringify(r)); ok(H.dwgStore.size === 2 && !H.dwgStore.has('dw1'), '換新編號');
  ok(v.item.drawings[0].id !== 'dw1' && v.item.assemblySteps[0].dwg.id === v.item.drawings[0].id, '步驟記的圖面跟著換'); const back = new Uint8Array(await H.dwgStore.get(v.item.drawings[0].id).blob.arrayBuffer()); ok(back.length === png.length && back.every((x, i) => x === png[i]), '內容一樣');
  ok(A.dwgDecode109('data:image/png;base64,' + Buffer.from(jpg).toString('base64')) === null, '宣稱 PNG 其實是 JPG：拒絕'); ok(A.dwgDecode109('data:image/svg+xml;base64,PHN2Zz4=') === null, 'SVG 拒絕');
  ok(A.dwgDecode109('data:image/png;base64,' + 'A'.repeat(29e6)) === null, '太大拒絕'); ok(A.dwgDecode109({}) === null && A.dwgDecode109('data:image/png;base64,@@') === null, '亂資料拒絕');
  const r2 = await A.dwgUnpack109({ drawings: [{ id: '__proto__' }], assemblySteps: [] }, JSON.parse('{"__proto__":"x"}')); ok(r2.ok === 0, '原型污染名稱不處理'); }

console.log('C14 合併匯入');
{ const a = A.validateWorkItem(mkItem()).item, b = JSON.parse(JSON.stringify(a)); b.id = 'other'; const c = JSON.parse(JSON.stringify(a)); c.id = 'x3'; c.kerf = 5; const d = JSON.parse(JSON.stringify(a)); d.id = 'x4'; d.name = '別的';
  const pl = A.mergePlan109([a], [b, c, d].map(x => A.validateWorkItem(x).item)); ok(pl.same === 1 && pl.renamed === 1 && pl.add.length === 2 && pl.add[0].name === '測試（匯入）' && pl.add[1].name === '別的', JSON.stringify([pl.same, pl.renamed, pl.add.map(x => x.name)])); }

console.log('C7 裁切分步保留手動排版');
{ let it = reset(); els['sidebar'] = { scrollTop: 0 }; A.cutDo('新增裁切子步驟', (x) => { x.cutSteps = [{ id: 'cs1' }, { id: 'cs2' }]; }, '好', true); it = A.appState.library[0]; ok(it.manualLayout === true && it.nodePositions.b.x === 400, '手動排版沒被清掉'); A.performUndo(); ok(!A.appState.library[0].cutSteps, '可以復原'); }

console.log('審查追加');
{ // C3 同一種加工件、料名不同（左／右）要併在一起
  const it = reset(); it.cutRequests[0].name = '長邊主料'; it.assemblyItems.forEach((p, i) => { p.name = i % 2 ? '長邊主料 (右)' : '長邊主料 (左)'; });
  ok(A.stepMats109(it, 'b')[0] === '長邊主料 2400mm ×4', A.stepMats109(it, 'b')[0]);
  it.cutRequests[0].name = ''; it.assemblyItems.forEach(p => { p.name = '2400mm 加工件'; }); ok(A.stepMats109(it, 'b')[0] === '2400mm 加工件 ×4', A.stepMats109(it, 'b')[0]); }
{ // C13 單一舞台：舊預設說明改顯示料
  const it = reset(); A.stBuildSteps(); ok(A.stSteps[1].desc === '這一步要裝：立柱 2400mm ×4、矽酸鈣板 915×1830 ×2', A.stSteps[1].desc); ok(A.stSteps[0].desc === '', '空步驟沒說明'); }
{ // C2 匯出時不能超過匯入的上限
  const it = reset(); const big = new Uint8Array(21e6); big.set([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]); const mid = new Uint8Array(19e6); mid.set([0xFF, 0xD8, 0xFF, 0xE0]);
  it.drawings = [{ id: 'g1', name: '太大', w: 10, h: 10 }, ...Array.from({ length: 9 }, (_, i) => ({ id: 'm' + i, name: '中' + i, w: 10, h: 10 }))];
  H.dwgStore.clear(); H.dwgStore.set('g1', { blob: new Blob([big], { type: 'image/png' }) }); for (let i = 0; i < 9; i++) H.dwgStore.set('m' + i, { blob: new Blob([mid], { type: 'image/jpeg' }) });
  const p = await A.dwgPack109(it); ok(p.big.includes('太大') && p.bytes <= 150e6 && Object.keys(p.files).length === 7 && p.big.length === 3, JSON.stringify({ big: p.big, n: Object.keys(p.files).length, b: p.bytes }));
  const v = A.validateWorkItem(JSON.parse(JSON.stringify(it))).item; H.dwgStore.clear(); const r = await A.dwgUnpack109(v, p.files); ok(r.ok === 7 && r.bad === 0, '匯出的圖面全部匯得回來:' + JSON.stringify(r)); }
{ // C6 加了裁切分步、尺寸、改顏色都算改過
  const sigs = A.factorySigs109(), V = A.createDefaultPresets().map(x => A.validateWorkItem(JSON.parse(JSON.stringify(x))).item);
  const a = JSON.parse(JSON.stringify(V[0])); a.cutSteps = [{ id: 'x', title: 'a' }, { id: 'y', title: 'b' }]; ok(A.sampleEdited109(a, sigs), '裁切分步算改過');
  const b = JSON.parse(JSON.stringify(V[0])); b.dims = [{ id: 'd', stepId: 's1_1', a: [0, 0, 0], b: [1, 0, 0] }]; ok(A.sampleEdited109(b, sigs), '尺寸算改過');
  const c = JSON.parse(JSON.stringify(V[0])); c.extraLayers[0].color = '#000000'; ok(A.sampleEdited109(c, sigs), '改顏色算改過');
  ok(V.every(v => !A.sampleEdited109(v, sigs)), '沒動過的還是判定沒改'); ok(A.createDefaultPresets().every(v => !A.sampleEdited109(v, sigs)), '原始出廠也判定沒改'); }
{ // C9 沒在導覽時從剛點的卡片開始
  const nodes = [0, 1, 2, 3].map(i => ({ orderIdx: i, key: 'k' + i })); A.flowNodes.push(...nodes); A.appState.tourIndex = -1; A.appState.activeFlowCardKey = 'k1'; A.toggleBigCanvasTour(); ok(A.appState.tourIndex === 1, '從點過的卡片開始'); A.setTour(null); A.appState.activeFlowCardKey = null; A.flowNodes.length = 0; }

console.log(`\n通過 ${pass}，未過 ${fail}`); if (fail) process.exit(1);
