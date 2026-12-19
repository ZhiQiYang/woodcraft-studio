// 119R 測試：尺寸工具「量高度」（2026-12-19 使用者：量樑底高度只量到兩點斜距）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/R/t119R.mjs
// 實際點樑、貼齊邊緣、畫面在瀏覽器驗；這裡驗邏輯：切換、貼齊計算、建立標線、復原、匯入保留、說法一致。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/R/hR.mjs');
const { M, newItem, save, toasts } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const scs = []; const sc = (name, f) => scs.push([name, f]);
const beam = H.bx('樑', -2000, 2300, -100, 2000, 2600, 100);
const setup = () => { const it = newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), beam], assemblySteps: [{ id: 's1', title: '骨架' }] }); save(); M.renderAll(false); ev("setTool('dim')"); return it; };
const stub = (pt, nrm, site = true) => ev(`surfPick = () => ({ point: new THREE.Vector3(${pt}), face: { normal: new THREE.Vector3(${nrm}) }, object: Object.assign(new THREE.Object3D(), { userData: ${site ? '{ site: 1 }' : "{ kind: 'wood', id: 'p1' }"} }) })`);

sc('1) 說法一致、樣式、匯入保留、料移動維持垂直', () => {
  ok(html.includes("if (t === 'dim') return ['tool', '尺寸', dimMode === 'h' ? '點一下量離地高度' : '依序點兩個面量距離'];"), '左下工具標籤：兩種量法各自的說法（不再寫「點兩個點」）');
  ok(!html.includes("'點兩個點量距離'"), '舊的「點兩個點量距離」不見了');
  ok(html.includes("['M', '尺寸標註：點兩個面量間距（Tab 切換量高度）']"), '快捷鍵表');
  ok(html.includes("'尺寸 (M)：依序點兩個面量距離；切到「量高度」點一下量離地高度'"), '工具列說明');
  ok(/#dim-banner \.dim-seg\{pointer-events:auto/.test(html), '標語上的切換鈕可以按（標語本身不擋點擊）');
  ok(html.includes("a: [...d.a], b: [...d.b], ...(d.h === 1 ? { h: 1 } : {}) }))"), '匯入檢查保留 h');
  ok(html.includes("if (d.h === 1) d.a = [d.b[0], 0, d.b[2]]; });") && html.includes("if (d.h === 1 && k === 'a') return;"), '料移動後：高度標線的地面端不跟著料走，固定在地面、維持垂直');
  ok(html.includes("dimTexture((d.h ? '離地 ' : '') + Math.round(dimLen(d)), dim)"), '標線數字寫「離地 N」');
});
sc('2) 切換量法：標語按鈕、提示', () => {
  setup(); ok(ev('dimMode') === 'two', '預設是兩點距離');
  ev("dimModeSet('h')"); ok(ev('dimMode') === 'h', '切到量高度');
  const b = ev('dimBanner.innerHTML'); ok(/data-dm="h" class="on"/.test(b) && /點要量的地方，標出離地高度（靠近邊緣會貼齊）/.test(b) && /class="kb-only">｜Tab 切換｜Esc 退出/.test(b), '標語：量高度亮起、說明、鍵盤提示（手機會藏）', b);
  ev("dimModeSet('two')"); ok(ev('dimMode') === 'two' && /data-dm="two" class="on"/.test(ev('dimBanner.innerHTML')) && /依序點兩個面/.test(ev('dimBanner.innerHTML')), '切回兩點距離');
});
sc('3) 貼齊計算（純計算）', () => {
  const toScr = '(v) => [v.x * 0.1, -v.y * 0.1]', C = "[{ y: 2300, lo: true, name: '樑' }, { y: 2600, lo: false, name: '樑' }]";
  let r = ev(`dimHSnap({ x: 0, y: 2350, z: 0 }, 0, ${C}, ${toScr}, 14)`); ok(r.y === 2300 && r.snap === '貼齊「樑」下緣', '靠近樑側面下緣（5px）→ 貼齊樑底', r);
  r = ev(`dimHSnap({ x: 0, y: 2560, z: 0 }, 0, ${C}, ${toScr}, 14)`); ok(r.y === 2600 && r.snap === '貼齊「樑」上緣', '靠近上緣 → 貼齊上緣', r);
  r = ev(`dimHSnap({ x: 0, y: 2450, z: 0 }, 0, ${C}, ${toScr}, 14)`); ok(r.y === 2450 && r.snap === '', '離兩條邊都遠（15px）→ 照游標高度', r);
  r = ev(`dimHSnap({ x: 0, y: 2300, z: 0 }, -1, ${C}, ${toScr}, 14)`); ok(r.y === 2300 && r.snap === '底面', '點到朝下的面（從下面看樑底）→ 直接用那個高度', r);
  r = ev(`dimHSnap({ x: 0, y: 0, z: 0 }, 1, [], ${toScr}, 14)`); ok(r.y === 0 && r.snap === '頂面', '朝上的面', r);
});
sc('4) 可貼齊的高度：現場物件取含這個點的方塊', () => {
  const it = setup();
  const c = ev("dimHCands(getCurrentItem(), { point: new THREE.Vector3(500, 2400, 100), object: { userData: { site: 1 } } })");
  ok(c.some(k => k.y === 2300 && k.lo && k.name === '樑') && c.some(k => k.y === 2600 && !k.lo), '樑側面上的點：樑底 2300、樑頂 2600', c);
  ok(!c.some(k => k.name.includes('地板')), '不相干的地板不算', c);
  it.site.find(x => x.name === '樑').hide = 1; const c2 = ev("dimHCands(getCurrentItem(), { point: new THREE.Vector3(500, 2400, 100), object: { userData: { site: 1 } } })");
  ok(!c2.some(k => k.name === '樑'), '藏起來的現場物件不算', c2);
});
sc('5) 量高度：點一下建立垂直標線；地面不建；復原；兩點模式不受影響', () => {
  const it = setup(); ev('globalThis.__sp0 = surfPick'); ev("dimModeSet('h')");
  stub('500, 2380, 100', '0, 0, 1'); toasts.length = 0; const n0 = (it.dims || []).length;
  ok(ev('dimClickAt({})') === true, '點擊有處理');
  const cur = ev('getCurrentItem()'), d = (cur.dims || [])[n0];
  ok(d && d.h === 1 && JSON.stringify(d.a) === '[500,0,100]' && JSON.stringify(d.b) === '[500,2380,100]' && d.stepId === ev('appState.activeSubStepId'), '建立垂直標線：地面 → 點到的高度', d);
  ok(toasts.some(t => /^已標註離地 2380 mm/.test(t)), '提示離地高度', toasts);
  ok(ev("getHistory(getCurrentItem().id).undo.at(-1).label") === '新增高度標線', '有復原點');
  stub('300, 0, 0', '0, 1, 0'); toasts.length = 0; ev('dimClickAt({})');
  ok((ev('getCurrentItem()').dims || []).length === n0 + 1 && toasts.some(t => /這裡就是地面/.test(t)), '點在地面：不建、提示', toasts);
  const v = ev('validateWorkItem(JSON.parse(JSON.stringify(getCurrentItem())))'); ok(v.ok && v.item.dims.some(x => x.h === 1), '存檔／匯入後還記得是高度標線', v.ok);
  ev('performUndo()'); ok((ev('getCurrentItem()').dims || []).length === n0, '復原後標線不見');
  ev("dimModeSet('two')"); stub('0, 1000, 0', '1, 0, 0'); ev('dimClickAt({})'); ok(!!ev('dimFirst'), '兩點距離：第一下照舊記第一點');
  ev('surfPick = globalThis.__sp0'); ev("setTool('translate')"); ok(!ev('dimFirst'), '換工具清掉');
});
sc('6) Tab 切換（只在尺寸工具、不在輸入框時）', () => {
  setup(); ev('globalThis.__qs0 = document.querySelector; document.querySelector = () => null');
  const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("dimModeSet(dimMode === 'h' ? 'two' : 'h')"));
  ok(L.length === 1, '有 Tab 監聽', L.length);
  const fire = (target) => { let pd = 0; L[0].fn({ key: 'Tab', target, preventDefault() { pd++; }, stopPropagation() {} }); return pd; };
  ev("appState.viewMode = 'edit'; appState.editStep = 3"); ev("setTool('dim')"); const m0 = ev('dimMode');
  ok(fire({ tagName: 'CANVAS' }) === 1 && ev('dimMode') !== m0, 'Tab 切換量法');
  ok(fire({ tagName: 'INPUT' }) === 0, '在輸入框裡按 Tab 不攔');
  ev("setTool('translate')"); const m1 = ev('dimMode'); ok(fire({ tagName: 'CANVAS' }) === 0 && ev('dimMode') === m1, '不是尺寸工具時不攔 Tab');
  ev('document.querySelector = globalThis.__qs0'); ev("dimModeSet('two')");
});

sc('7) 審查修正：料移動、刪地板料、斜料不貼齊、紙本寫離地、Tab 只在畫布', () => {
  const it = newItem({ assemblySteps: [{ id: 's1', title: 'a' }] }); save(); M.renderAll(false); const cur = ev('getCurrentItem()'), sid = cur.assemblySteps[0].id;
  cur.assemblyItems.push({ instanceId: 'p1', stepId: sid, name: '立柱', w: 90, h: 2400, length: 90, pos: [0, 1200, 0], rot: [0, 0, 0], color: '#e09f3e' });
  cur.extraLayers.push({ id: 'L1', stepId: sid, name: '地板夾板', w: 3000, h: 12, d: 3000, pos: [0, 6, 0], rot: [0, 0, 0] });
  cur.dims = [{ id: 'd1', stepId: sid, a: [45, 0, 10], b: [45, 2400, 10], h: 1 }, { id: 'd2', stepId: sid, a: [800, 0, 800], b: [800, 2100, 800], h: 1 }]; save();
  ev("pushUndoSnapshot('抬高')"); ev("getCurrentItem().assemblyItems.find(p => p.instanceId === 'p1').pos[1] = 1300"); ev('saveLibraryToStorage()');
  const d1 = ev('getCurrentItem()').dims.find(x => x.id === 'd1'); ok(JSON.stringify(d1.a) === '[45,0,10]' && d1.b[1] === 2500 && Math.round(ev('dimLen')(d1)) === 2500, '立柱抬高 100：上端跟著到 2500，地面端留在地面，標「離地 2500」', d1);
  ev("pushUndoSnapshot('x')"); ev("getCurrentItem().extraLayers.find(l => l.id === 'L1').pos[1] = 56"); ev('saveLibraryToStorage()');
  const d2 = ev('getCurrentItem()').dims.find(x => x.id === 'd2'); ok(JSON.stringify(d2.a) === '[800,0,800]' && d2.b[1] === 2100, '地板夾板抬高：量樑的標線不變', d2);
  ev("appState.selectedObjs = [{ kind: 'layer', id: 'L1' }]"); ev('deleteSelectedObjects()');
  ok(!!ev('getCurrentItem()').dims.find(x => x.id === 'd2'), '刪掉地上的夾板：量樑的高度標線還在');
  const ex = ev(`stepExtras(getCurrentItem(), getCurrentItem().assemblySteps[0])`); ok(ex.dims.some(v => /^離地 \d+$/.test(String(v))), '步驟卡片／列印寫「離地 N」', ex.dims);
  const tilt = ev("(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1000, 40, 90)); m.position.set(0, 600, 0); m.rotation.z = Math.PI / 6; m.updateMatrixWorld(); m.userData = { kind: 'wood', id: 'zz' }; return dimHCands(getCurrentItem(), { point: new THREE.Vector3(0, 600, 45), object: m }); })()");
  ok(Array.isArray(tilt) && tilt.length === 0, '斜放的料：不提供外框貼齊（避免貼到不存在的高度）', tilt);
  const flat = ev("(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1000, 40, 90)); m.position.set(0, 600, 0); m.rotation.y = 0.7; m.updateMatrixWorld(); m.userData = { kind: 'wood', id: 'zz' }; return dimHCands(getCurrentItem(), { point: new THREE.Vector3(0, 600, 45), object: m }); })()");
  ok(flat.length === 2 && Math.abs(flat[0].y - 580) < 0.01 && Math.abs(flat[1].y - 620) < 0.01, '只繞垂直軸轉的料：上下緣照常可貼齊', flat);
  ev('globalThis.__qs1 = document.querySelector; document.querySelector = () => null');
  const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("dimModeSet(dimMode === 'h' ? 'two' : 'h')"));
  ev("appState.viewMode = 'edit'; appState.editStep = 3"); ev("setTool('dim')"); const m0 = ev('dimMode'); let pd = 0; const fire = (target) => L[0].fn({ key: 'Tab', target, preventDefault() { pd++; }, stopPropagation() {}, closest: null });
  fire({ tagName: 'BUTTON', closest: () => null }); ok(pd === 0 && ev('dimMode') === m0, '焦點在其他按鈕上：Tab 照常換焦點，不切量法');
  ev('document.querySelector = globalThis.__qs1'); ev("setTool('translate')"); ev("dimModeSet('two')");
});
for (const [n, f] of scs) { try { f(); } catch (e) { F++; console.log('✗ 例外', n, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); } }
console.log(`t119R pass ${P} fail ${F}`);
process.exit(0);
