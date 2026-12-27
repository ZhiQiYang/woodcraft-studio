// 120N 測試（不開瀏覽器）：同尺寸、同顏色但名稱不同的板材分開備料。用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/N/t120N.mjs
const H = await import(process.env.KIT_FILE + process.env.KIT_DIR + '/rv119/S/hS.mjs'), { M, A, newItem, save, cur } = H, ev = (s) => M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, String(JSON.stringify(d)).slice(0, 300)); } };
const reload = () => { const id = cur().id; ev('appState.library = []; historyMap.clear(); loadLibraryFromStorage(); libBaseReset(); libDirty.clear();'); A.activeItemId = id; ev('renderAll(false)'); };
const B = (name, o = {}) => ({ name, w: 1220, h: 6, d: 2440, color: '#e5e7eb', opacity: .9, ...o }), S = () => cur().stock.map(s => `${s.name}×${s.qty}`).sort().join('、');
const start = (o = {}) => { newItem(o); A.viewMode = 'edit'; A.editStep = 3; A.activeSubStepId = cur().assemblySteps[0].id; save(); };
const put = (b) => { ev(`addLayerToCurrentSub(${JSON.stringify(b)})`); ev('supplyGuard(false)'); save(); return cur().extraLayers.at(-1); };
const hint = (b) => ev(`stockHint(getCurrentItem(), ${JSON.stringify(b)})`);

// 1 分開算
start(); put(B('防火板')); ok(/尚未備料/.test(hint(B('壓克力'))), '還沒放壓克力：清單寫尚未備料', hint(B('壓克力')));
put(B('壓克力')); ok(S() === ['壓克力×1', '防火板×1'].sort().join('、'), '防火板、壓克力各一筆', S());
put(B('壓克力')); ok(S() === ['壓克力×2', '防火板×1'].sort().join('、'), '再放壓克力：只加壓克力', S());
ok(/備料 1 件 · 已用 1/.test(hint(B('防火板'))) && /備料 2 件 · 已用 2/.test(hint(B('壓克力'))), '清單上的件數各算各的', [hint(B('防火板')), hint(B('壓克力'))]);
{ const m = cur().stock.map(s => ev(`stockUsed(getCurrentItem(), ${JSON.stringify(s.id)})`)).sort().join(); ok(m === '1,2', '已用件數', m); }
reload(); ok(S() === ['壓克力×2', '防火板×1'].sort().join('、'), '重新整理後不變', S());
// 2 同名照舊合併
start(); put(B('防火板')); put(B('防火板 #2')); ok(S() === '防火板×2', '同名（含 #2）合併', S());
put(B(' 防火板 ')); ok(S() === '防火板×3', '名稱前後空白不算不同', S());
put(B('防火板', { color: '#111111' })); ok(S() === '防火板×4', '同名同尺寸換顏色：照舊合併', S());
put(B('防火板', { h: 9 })); ok(cur().stock.length === 2, '厚度不同：分開', S());
start(); put(B('')); put(B('')); ok(cur().stock.length === 1 && cur().stock[0].qty === 2, '沒名稱的構件仍是同一筆', S());
{ const L = '很長的板材名稱'.repeat(8); start(); put(B(L)); reload(); put(B(L)); ok(cur().stock.length === 1 && cur().stock[0].qty === 2, '名稱超過 40 字、重新整理後再放：仍同一筆', S()); }
// 3 已登記來源的構件不動：改構件名稱、改備料名稱、複製、舊專案
start(); put(B('木心板')).name = '左側板'; put(B('木心板')).name = '右側板'; ev('supplyGuard(false)'); save(); reload(); ok(S() === '木心板×2', '構件改名（左側板、右側板）：來源仍是木心板', S());
cur().stock[0].name = '木心板 A 級'; save(); ev('supplyGuard(false)'); ok(S() === '木心板 A 級×2', '備料改名：已放的跟著', S());
{ start({ stock: [{ id: 'k1', ...B('防火板'), qty: 2 }], extraLayers: [['a', '防火板'], ['b', '壓克力']].map(([id, n]) => ({ id, stepId: 's1', ...B(n), pos: [0, 3, 0], rot: [0, 0, 0], stockId: 'k1' })) }); reload(); ok(S() === '防火板×2', '舊專案已併在一起的：開啟時不自動改', S());
  cur().extraLayers = cur().extraLayers.filter(l => l.id !== 'b'); ev('supplyGuard(false)'); save(); put(B('壓克力')); const s = Object.fromEntries(cur().stock.map(x => [x.name, ev(`stockUsed(getCurrentItem(), ${JSON.stringify(x.id)})`)])); ok(s['防火板'] === 1 && s['壓克力'] === 1, '刪掉再放一次就分開', s); }
// 內建範例：隔音岩棉就是清單上的隔音岩棉塊
{ const it = A.library.find(x => x.id === 'item_ceiling_915') || ev('createDefaultPresets()').find(x => x.id === 'item_ceiling_915'); A.library = [it]; A.activeItemId = it.id; A.viewMode = 'edit'; A.editStep = 3; A.activeSubStepId = it.assemblySteps[0].id; ev('supplyGuard(false)'); const cl = ev('createDefaultCommonLayers()')[1];
  ok(/備料 4 件 · 已用 4/.test(hint(cl)), '內建範例：清單的隔音岩棉塊顯示備料 4 件', hint(cl)); put({ ...cl }); ok(cur().stock.length === 2 && cur().stock.some(s => s.name === '隔音岩棉' && s.qty === 5), '再放一塊：併進隔音岩棉', S()); }
// 4 使用者自己先備好的料
start({ stock: [{ id: 'k1', ...B('防火板'), qty: 5 }, { id: 'k2', ...B('壓克力'), qty: 3 }] }); put(B('壓克力')); ok(cur().extraLayers[0].stockId === 'k2' && S() === ['壓克力×3', '防火板×5'].sort().join('、'), '兩種都先備好：放壓克力扣壓克力', [cur().extraLayers[0].stockId, S()]);
console.log(`t120N pass ${P} fail ${F}`); process.exit(0);
