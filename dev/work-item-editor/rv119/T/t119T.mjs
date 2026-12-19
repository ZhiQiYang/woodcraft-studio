// 119T 測試：參考線 共通修正＋改法 B（2026-12-19 使用者拍板「先做共通修正＋B」；基準面不動）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/T/t119T.mjs
// 修改前對照：MOD=rv119/T/preT.mjs HTML=rv119/T/preT.html node rv119/T/t119T.mjs（應該有失敗）
// 整支模組跑在 rv119/T/hT.mjs（假 DOM＋本機 three）；射線用真的 three 對現場方塊算；模數骨架用真的 frameBuild。
// 修改前沒有新函式的項目，改走舊面板的 data-g 監聽器（同一個使用者動作），看行為差在哪裡。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
const { M, A, newItem, save, cur, room, STK, ceil, toasts, W } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const NEW = ev('typeof gdSnapGo') === 'function', NEW2 = ev('typeof mrRailsLock') === 'function';
/* 假 DOM 的每個元素都回報 800×800 的框（所有面板都疊在一起）→ 面板擺放一律放不下會自動收起；擺放以外的項目先關掉擺放，擺放另外用指定的框測（第二輪 R12、R13） */
if (NEW) ev('globalThis.__gdPlace = gdPlace; gdPlace = function () {}');
const scs = []; const sc = (name, f) => scs.push([name, f]);
const J = (o) => JSON.stringify(o), near = (a, b, t = 0.6) => Math.abs(a - b) <= t;
const undoLen = () => (M.getHistory(cur().id) || { undo: [] }).undo.length, lastT = () => toasts[toasts.length - 1] || '';
const ray = (o, t) => `(() => { const o = new THREE.Vector3(${o}), t = new THREE.Vector3(${t}); return new THREE.Ray(o, t.clone().sub(o).normalize()); })()`;
const wd = (id, name, length, pos, rot = [0, 0, 0]) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const CUT = () => [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }];
// 房間淨寬 3600（左牆室內面 x=-1800）、深 3000、高 2600
const setupRoom = (parts = [], guides = []) => { const it = newItem({ site: room({ w: 3600, d: 3000, h: 2600 }), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '骨架' }] }); parts.forEach(p => it.assemblyItems.push(p)); if (guides.length) it.guides = guides; save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };
const mkFrame = () => { newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); M.historyMap.clear(); toasts.length = 0; return cur(); };
// 舊面板（修改前）：呼叫 guidePanel 上 data-g 的 click 監聽器（capture 的 A10 先，停了就不往下）
const clickOld = (ds) => { const LS = globalThis.__LS || []; const L = LS.filter(x => x.ty === 'click' && /closest\??\.?\('\[data-g\]'\)/.test(String(x.fn))); const btn = { dataset: ds, closest: (q) => q === '[data-g]' ? btn : null }; let stop = false; const e = { target: btn, stopPropagation() { stop = true; }, preventDefault() {} }; for (const l of L.filter(l => l.o === true)) { l.fn(e); if (stop) return; } for (const l of L.filter(l => l.o !== true)) l.fn(e); };
const snapUI = (id, m) => NEW ? ev(`gdSnapGo(guideList(getCurrentItem()).find(x => x.id === '${id}'), '${m}')`) : clickOld({ g: 'snap', id, m });
const edgeUI = (axis, side, off) => NEW ? ev(`gdEdgeGo('${axis}', ${side}, ${off})`) : clickOld({ g: 'edge', axis, side: String(side) });
const sel = (...ps) => { A.selectedObjs = ps.map(W); M.buildEditScene(false); };
const info = () => ev("typeof gdSnapInfo === 'undefined' ? null : gdSnapInfo");
const snapMesh = (dims, pos) => ev(`(() => { snapTol = () => 50; const m = new THREE.Mesh(new THREE.BoxGeometry(${dims})); m.position.set(${pos}); applyMagneticSnapping(m); const b = new THREE.Box3().setFromObject(m); return { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] }; })()`);
const guideMeshes = (id) => M.editContentGroup.children.filter(c => c.userData?.guide === id);
const dirAx = (it, r) => { const a = it.assemblyItems.find(p => p.instanceId === r.first), b = it.assemblyItems.find(p => p.instanceId === r.last); const d = [0, 1, 2].map(k => Math.abs(a.pos[k] - b.pos[k])); return d[0] >= d[2] ? 'x' : 'z'; };

/* ---------- 共通 1：模數連動料按貼線 ---------- */
sc('1a 頭尾橫撐（rails）前邊貼線：修改前骨架歪、多一支；修改後不動、不重排、說明用拉伸、不留復原', () => {
  const it = mkFrame(), r = it.modRules.find(r => (r.rails || []).length), p = it.assemblyItems.find(q => q.instanceId === r.first), n0 = it.assemblyItems.length, j0 = J(it);
  sel(p); const e = M.objExtent(it, W(p)); it.guides = [{ id: 'g1', axis: 'z', v: Math.round(e.max[2] + 400) }]; save(); M.historyMap.clear(); toasts.length = 0; const j1 = J(cur());
  snapUI('g1', 'max'); const it2 = cur();
  ok(it2.assemblyItems.length === n0, `料的支數不變（修改前：${n0} → ${it2.assemblyItems.length}，多出一支）`, [n0, it2.assemblyItems.length]);
  ok(J(it2) === j1, '整個工項一模一樣（頭尾橫撐沒被移動，模數沒有重排，骨架不歪）');
  ok(undoLen() === 0, '沒有實際改變 → 不留「對齊參考線」復原紀錄', M.getHistory(it2.id).undo.map(x => x.label));
  ok(/頭尾橫撐/.test(lastT()) && /拉伸/.test(lastT()) && lastT().includes(p.name), '提示：頭尾橫撐跟著主料兩端，用「拉伸」改主料長度（mrStuckMsg）', toasts);
});
sc('1b 中間的連動橫撐：兩個方向貼線都不動、不留紀錄、提示要先解除連動', () => {
  const it = mkFrame(), r = it.modRules.find(r => (r.mids || []).length > 2), p = it.assemblyItems.find(q => q.instanceId === r.mids[1]);
  sel(p); const e = M.objExtent(it, W(p)), k = dirAx(it, r) === 'x' ? 0 : 2;
  for (const ax of ['x', 'z']) {
    const a = ax === 'x' ? 0 : 2; cur().guides = [{ id: 'g' + ax, axis: ax, v: Math.round((e.min[a] + e.max[a]) / 2 + 120) }]; save(); M.historyMap.clear(); toasts.length = 0; const j1 = J(cur());
    snapUI('g' + ax, 'mid');
    ok(J(cur()) === j1, `${ax}：中間橫撐沒動（${ax === 'xz'[k / 2] ? '模數方向' : '橫向'}）`);
    ok(undoLen() === 0, `${ax}：不留復原紀錄`, M.getHistory(cur().id).undo.map(x => x.label));
    ok(/模數連動的橫撐/.test(lastT()) && /解除連動/.test(lastT()) && /屬性面板/.test(lastT()), `${ax}：提示先在屬性面板按「解除連動」`, toasts);
  }
});
sc('1c 多選混合（中間連動橫撐＋一般的料）：一般的照動、連動的不動，提示說哪支沒動；留一筆復原', () => {
  const it = mkFrame(), r = it.modRules.find(r => (r.mids || []).length > 2), mid = it.assemblyItems.find(q => q.instanceId === r.mids[1]);
  const free = { ...JSON.parse(J(mid)), instanceId: 'free1', name: '自由角材', pos: [mid.pos[0] + 37, mid.pos[1] - 300, mid.pos[2] + 41] }; it.assemblyItems.push(free); save();
  const n0 = cur().assemblyItems.length; sel(cur().assemblyItems.find(q => q.instanceId === mid.instanceId), cur().assemblyItems.find(q => q.instanceId === 'free1'));
  const fe = M.objExtent(cur(), { kind: 'wood', id: 'free1' }); cur().guides = [{ id: 'gm', axis: 'z', v: Math.round(fe.max[2] + 250) }]; save(); M.historyMap.clear(); toasts.length = 0;
  const mid0 = J(cur().assemblyItems.find(q => q.instanceId === mid.instanceId).pos);
  snapUI('gm', 'max'); const it2 = cur(), f2 = M.objExtent(it2, { kind: 'wood', id: 'free1' });
  ok(f2 && near(f2.max[2], Math.round(fe.max[2] + 250)), '一般的料：前緣靠到線', f2 && f2.max);
  ok(J(it2.assemblyItems.find(q => q.instanceId === mid.instanceId)?.pos) === mid0, '連動的中間橫撐沒動');
  ok(it2.assemblyItems.length === n0, '支數不變');
  ok(undoLen() === 1, '有動到料：留一筆復原', M.getHistory(it2.id).undo.map(x => x.label));
  ok(/已靠線/.test(lastT()) && lastT().includes(`「${mid.name}」`) && /沒動/.test(lastT()) && /解除連動/.test(lastT()), '提示：已靠線，並說哪一支沒動、為什麼', toasts);
});

/* ---------- 共通 2：貼線成功提示、吸附徽章與亮線 ---------- */
sc('2a 貼線成功提示「已靠線：料左緣對齊「距左牆 600」」', () => {
  setupRoom([wd('a', '橫撐 A', 600, [-500, 2400, 0])], [{ id: 'gw', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }]);
  sel(cur().assemblyItems[0]); snapUI('gw', 'min'); const e = M.objExtent(cur(), { kind: 'wood', id: 'a' });
  ok(e && near(e.min[0], -1200), '料左緣到 X=-1200', e && e.min);
  ok(toasts.some(t => t === '已靠線：料左緣對齊「距左牆 600」'), '成功提示', toasts);
  ok(undoLen() === 1, '一筆復原');
});
sc('2b 拖料吸附：徽章寫吸到哪條線、料哪一邊；那條線亮起', () => {
  setupRoom([], [{ id: 'gw', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }]); ev('wAlt = false');
  const b = snapMesh('600, 33, 27', '-880, 1200, 0'); // 左緣 -1180 → 吸到 -1200
  ok(near(b.min[0], -1200), '左緣吸到線', b.min);
  const s = info(); ok(s && s.txt === '吸到參考線「距左牆 600」（料左緣）', '徽章文字', s);
  const ln = guideMeshes('gw').find(c => c.userData.gdK === 'line' || c.isLine);
  ok(ln && ln.material.color.getHex() === 0x6d28d9, '被吸到的線變深紫（亮起）', ln && ln.material.color.getHex().toString(16));
  ok(html.includes('<span id="snap-badge-t">已磁吸對齊表面</span>'), '徽章文字有自己的欄位（吸到牆、料時照原意）');
  const b2 = snapMesh('500, 33, 27', '-1530, 1200, 0'); const s2 = info(); // 左緣 -1780 → 牆 -1800；右緣 -1280 離線 80（太遠）
  ok(near(b2.min[0], -1800) && s2 && s2.txt === '已磁吸對齊牆面', '吸到牆：寫牆面，不說是參考線', [b2.min, s2]);
});

/* ---------- 共通 3：參考線比牆近吸參考線；料貼牆照舊；Alt 不吸參考線；吸附開關副字 ---------- */
sc('3a 參考線比牆近（線 20mm、牆 30mm）→ 吸參考線（修改前 2.4 倍規則讓牆贏）', () => {
  setupRoom([], [{ id: 'gn', axis: 'x', v: -1750 }]); ev('wAlt = false');
  const b = snapMesh('600, 33, 27', '-1470, 1200, 0'); // 左緣 -1770：線 +20、牆 -30
  ok(near(b.min[0], -1750), '左緣吸到參考線 -1750（不是牆 -1800）', b.min);
});
sc('3b 不變：沒有參考線時料貼牆；參考線比牆遠時也貼牆（兩版一樣，回歸保護）', () => {
  setupRoom(); ev('wAlt = false'); let b = snapMesh('600, 33, 27', '-1470, 1200, 0'); ok(near(b.min[0], -1800), '沒有線：貼牆 -1800', b.min);
  setupRoom([], [{ id: 'gf', axis: 'x', v: -1730 }]); b = snapMesh('600, 33, 27', '-1470, 1200, 0'); ok(near(b.min[0], -1800), '線 40mm、牆 30mm：貼牆', b.min);
});
sc('3c 按住 Alt：參考線也不吸（修改前照吸）', () => {
  setupRoom([], [{ id: 'ga', axis: 'x', v: 20 }]); ev('wAlt = true');
  const b = snapMesh('600, 33, 27', '300, 1200, 0'); ok(near(b.min[0], 0), '左緣停在 0，不吸到 20', b.min); ev('wAlt = false');
  const b2 = snapMesh('600, 33, 27', '300, 1200, 0'); ok(near(b2.min[0], 20), '放開 Alt：照吸', b2.min);
});
sc('3d 吸附開關關掉：面板副字改成「吸附已關」', () => {
  setupRoom([], [{ id: 'g', axis: 'x', v: 0 }]); ev('guideOpen = true; appState.magneticSnap = false; syncGuide(true)');
  const h = ev('guidePanel.innerHTML'); ok(/吸附已關/.test(h) && !/拖料靠近會自動吸附/.test(h), '副字', h.slice(0, 300));
  ev('appState.magneticSnap = true; syncGuide(true)'); ok(/拖料靠近會吸附/.test(ev('guidePanel.innerHTML')), '開回來：照原意');
  ev('guideOpen = false; syncGuide(true)');
});

/* ---------- 共通 4：方向與偏移保留、白話方向、不截斷 ---------- */
sc('4 新增後保留方向與偏移；方向用白話，不再寫紅軸／藍軸／綠軸', () => {
  setupRoom([wd('a', '橫撐 A', 600, [0, 2400, 0])]); ev('guideOpen = true');
  if (NEW) { ev("gdAdd('z', 500)"); sel(cur().assemblyItems[0]); ev("gdEdgeGo('x', 1, 50)"); } else clickOld({ g: 'add' });
  ev('syncGuide(true)'); const h = ev('guidePanel.innerHTML');
  ok(/<option value="z" selected>/.test(h), '方向保留上次的「左右向」', h.slice(0, 600));
  ok(/id="gd-off"[^>]*value="50"/.test(h), '往料外偏移保留 50');
  ok(h.includes('前後向的線（量離左右牆）') && h.includes('左右向的線（量離前後牆）') && h.includes('高度線（離地）'), '白話方向');
  ok(!/紅軸|藍軸|綠軸/.test(h), '不再出現紅軸／藍軸／綠軸');
  ok(/#guide-panel \.gd-add select\{flex:1 1 100%/.test(html), '方向下拉自己一行（不截斷）');
  ev('guideOpen = false; syncGuide(true)');
});

/* ---------- 共通 5：收起成一條；手機小條不算底部抽屜 ---------- */
sc('5 面板收起／手機小條', () => {
  const mq = (v) => ev(`Object.defineProperty(PHONE_MQ, 'matches', { value: ${v}, configurable: true, writable: true }); PHONE_MQ.matches`);
  setupRoom(); ev('guideOpen = true'); mq(false);
  ok(NEW && /data-gd="min"[^>]*>收起</.test(ev('(syncGuide(true), guidePanel.innerHTML)')), '電腦：標題列有「收起」');
  if (NEW) { ev('gdUi.min = true; syncGuide(true)'); const h = ev('guidePanel.innerHTML'); ok(/gd-peek/.test(h) && />展開</.test(h) && !/data-gd="add"/.test(h), '收起：一條（名稱、條數、展開、×）', h); ev('gdUi.min = false'); }
  mq(true); if (NEW) { ev('gdUi.min = false; syncGuide(true)'); ev("gdAdd('x', -1200)"); ok(ev('gdMinNow()') === true && /gd-peek/.test(ev('guidePanel.innerHTML')), '手機：新增後自動收成小條'); }
  else ok(false, '手機：新增後自動收成小條（修改前沒有）');
  ok(html.includes("inspOpen ? insp : null, guidePanel.classList.contains('gd-min') ? null : guidePanel, sitePanel"), '小條不算底部抽屜（畫布不縮、不重新取景）');
  ok(/body\.phone-ui #guide-panel\.gd-min\{left:14px!important;right:14px;width:auto;max-width:none;top:auto!important;bottom:var\(--gd-b,66px\)/.test(html), '手機小條放在畫布下緣');
  ok(/function gdPlace\(\)/.test(html) && /datumPanel, sitePanel, byId\('add-palette'\), byId\('mode-chip'\), axisGz, (byId\('axis-gizmo'\), )?viewBar/.test(html), '電腦：量位置避開基準面、現場環境、工具列、狀態列、座標軸、檢視列（瀏覽器另驗）');
  mq(false); ev('guideOpen = false; if (typeof gdUi === "object") gdUi.min = false; syncGuide(true)');
});

/* ---------- 改法 B 6：從牆量 ---------- */
sc('6a 從牆量：點左牆室內面、打 600 → 線在 X=-1200，名稱「距左牆 600」，記 wall、d', () => {
  setupRoom(); ev('guideOpen = true; syncGuide(true)');
  ok(NEW && ev('gdPickStart()') === true && ev('GP.stage') === 'pick', '按「從牆量」進入點牆');
  if (!NEW) return;
  ev(`globalThis.__R = ${ray('0,1500,0', '-1800,1500,0')}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`);
  ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })");
  const w = ev('GP.w && { ax: GP.w.ax, f: GP.w.f, sg: GP.w.sg, nm: GP.w.nm }'); ok(ev('GP.stage') === 'dist' && w && w.ax === 'x' && w.f === -1800 && w.sg === 1 && w.nm === '左牆', '點到左牆室內面（-1800，往室內 +X）', w);
  ok(/id="gd-d"/.test(ev('guidePanel.innerHTML')) && /離左牆/.test(ev('guidePanel.innerHTML')), '面板出現「離左牆 [ ] mm」');
  ok(ev('gdWallCommit(600)') === true, '打 600 Enter');
  const g = cur().guides.at(-1); ok(g && g.axis === 'x' && g.v === -1200 && g.name === '距左牆 600' && g.wall === '左牆' && g.d === 600, '線 X=-1200、name、wall、d', g);
  ok(ev(`gdTitle(getCurrentItem(), getCurrentItem().guides.at(-1))`) === '距左牆 600', '標示「距左牆 600」');
  const h = ev('guidePanel.innerHTML'); ok(h.includes('距左牆 600') && /data-gd-v="[^"]+"[^>]*value="-1200"/.test(h) && h.includes('X ='), '面板列：名稱＋距離＋X 座標', h.slice(0, 900));
  ok(ev('GP.on') === false && toasts.some(t => /已建參考線「距左牆 600」（X = -1200）/.test(t)), '完成提示、離開點牆', toasts);
  ok(ev('gdUi.d') === '600', '保留上次的距離 600');
  ev('cpRay = globalThis.__cp');
});
sc('6b 從外面看穿近牆：略過近牆的室外面，取到對面那面牆的室內面；點地板、點料給提示；Esc 取消', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom([wd('a', '橫撐 A', 600, [0, 1500, 0], [0, Math.PI / 2, 0])]); ev('guideOpen = true; syncGuide(true); gdPickStart()');
  const at = (o, t) => ev(`(() => { raycaster.ray.copy(${ray(o, t)}); const r = gdPickRay(); return r && (r.bad ? { bad: r.bad } : { f: r.f, sg: r.sg, nm: r.nm, ax: r.ax }); })()`);
  let r = at('-3000,1500,800', '3000,1500,800'); ok(r && r.f === 1800 && r.sg === -1 && r.nm === '右牆', '從左牆外面水平看進去：不把左牆外側翻成室內面，取到右牆室內面', r);
  r = at('0,1500,500', '0,-100,500'); ok(r && /沒有點到牆/.test(r.bad), '點地板：地板略過，提示沒有點到牆', r);
  r = at('0,1500,-1000', '0,1500,1500'); ok(r && /點到的是料「橫撐 A」/.test(r.bad), '點到料：提示', r);
  r = at('500,1500,0', '500,1500,1600'); ok(r && r.ax === 'z' && r.f === 1500 && r.sg === -1 && r.nm === '前牆', '前牆室內面（往室內 -Z）', r);
  const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes('gdPickEsc'));
  toasts.length = 0; L.forEach(l => l.fn({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} }));
  ok(L.length === 1 && ev('GP.on') === false && ev('guideOpen') === true && toasts.some(t => /已取消從牆量/.test(t)), 'Esc：只取消從牆量，面板還開著', toasts);
  ev('guideOpen = false; syncGuide(true)');
});
sc('6c 不和基準面、選取、拖料互搶；別的工具接手自動取消', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom([wd('a', '橫撐 A', 600, [0, 2400, 0])]); sel(cur().assemblyItems[0]); ev('dtStart()'); ok(ev('DT.on') === true, '基準面開著');
  ev('guideOpen = true; syncGuide(true); gdPickStart()'); ev(`globalThis.__R = ${ray('0,1500,0', '-1800,1500,0')}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`);
  const m0 = (cur().marks || []).length; ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })");
  ok(ev('GP.stage') === 'dist' && (cur().marks || []).length === m0 && ev('DT.on') === true, '點擊給從牆量（不彈墨線、基準面不關）');
  ev("dtNew('y')"); ok(ev('GP.on') === false && ev('DT.sub') === 'new', '基準面開始新增：從牆量讓位');
  ev('dtCancel(); dtEnd(); gdPickStart()'); ev("bodyDrag = { on: false, ref: { kind: 'wood', id: 'a' } }");
  const L = (globalThis.__LS || []).filter(x => x.ty === 'pointerdown' && String(x.fn).includes('bodyDrag && !bodyDrag.on && gdPickLive()')); L.forEach(l => l.fn({}));
  ok(L.length === 1 && ev('bodyDrag') === null, '從牆量時不開始直接拖料');
  ev("appState.selectedObjs = [{ kind: 'wood', id: 'a' }]"); ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })");
  ok(ev('appState.selectedObjs.length') === 1 && ev('GP.stage') === 'dist', '點擊不改選取');
  ev('cpRay = globalThis.__cp; gdPickOff(true); guideOpen = false; syncGuide(true)');
});
sc('6d 改房間：線位置不動，距離照實算；牆改名找不到就只顯示名稱', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  const it = setupRoom([], [{ id: 'gw', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }]);
  const lw = it.site.find(s => s.name === '房間・左牆'); lw.pos[0] -= 100; save(); M.renderAll(false);
  ok(cur().guides[0].v === -1200 && ev("gdTitle(getCurrentItem(), getCurrentItem().guides[0])") === '距左牆 700', '左牆往外 100：線不動，顯示距左牆 700', ev("gdTitle(getCurrentItem(), getCurrentItem().guides[0])"));
  cur().site.find(s => s.name === '房間・左牆').name = '房間・電視牆'; save();
  ok(ev("gdTitle(getCurrentItem(), getCurrentItem().guides[0])") === '距左牆 600', '找不到同名的牆：只顯示名稱');
});

/* ---------- 改法 B 7：多選從第一支料畫線 ---------- */
sc('7 多選時從第一支選的料畫線，往料外 N mm', () => {
  setupRoom([wd('a', '橫撐 A', 600, [-500, 2400, 0]), wd('b', '橫撐 B', 600, [700, 2400, 300])]); ev('guideOpen = true');
  sel(cur().assemblyItems[0], cur().assemblyItems[1]); ev('syncGuide(true)');
  ok(/第一支選的料「橫撐 A」/.test(ev('guidePanel.innerHTML')), '多選：面板不消失，寫「第一支選的料」');
  const n0 = (cur().guides || []).length; edgeUI('x', 1, 50); const g = (cur().guides || []).at(-1);
  ok((cur().guides || []).length === n0 + 1 && g && g.axis === 'x' && g.v === -150, '從 A 的右邊往料外 50 → X=-150', g);
  ok(g && g.name === '「橫撐 A」右邊往外 50', '自動命名', g);
  ev('guideOpen = false; syncGuide(true)');
});

/* ---------- 改法 B 8：繪製 ---------- */
sc('8 繪製：在房間範圍內的直立框／方框、紫色、有標籤', () => {
  setupRoom([], [{ id: 'gx', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }, { id: 'gz', axis: 'z', v: 300 }, { id: 'gy', axis: 'y', v: 1000 }]);
  const all = ['gx', 'gz', 'gy'].flatMap(guideMeshes); ok(all.length >= 3, '有畫', all.length);
  const T = H.THREE, inR = (p) => p.x >= -1800.5 && p.x <= 1800.5 && p.y >= -0.5 && p.y <= 2600.5 && p.z >= -1500.5 && p.z <= 1500.5;
  const bad = all.filter(c => { if (c.isSprite) return !inR(c.position); const b = new T.Box3().setFromObject(c); return !(inR(b.min) && inR(b.max)); });
  ok(!bad.length, '線、填色、標籤都在房間範圍內（不再是 9000 長）', bad.map(c => c.type));
  const lines = all.filter(c => c.isLine); ok(lines.length === 3 && lines.every(c => c.material.color.getHex() === 0x8b5cf6), '紫色 0x8b5cf6（不和基準面藍撞色）', lines.map(c => c.material.color.getHex().toString(16)));
  const fx = guideMeshes('gx').find(c => c.isLine), ys = []; const pa = fx.geometry.attributes.position.array; for (let i = 1; i < pa.length; i += 3) ys.push(pa[i]);
  ok(fx && Math.min(...ys) === 0 && Math.max(...ys) === 2600, 'X 線是直立框：地面線＋房間高度上緣線', [Math.min(...ys), Math.max(...ys)]);
  ok(['gx', 'gz', 'gy'].every(id => guideMeshes(id).some(c => c.isSprite)), '每條線旁有名稱／距離標籤');
  ok(guideMeshes('gx').some(c => c.isMesh && !c.isSprite && c.material.opacity < 0.1), '很淡的填色');
});

/* ---------- 改法 B 9：面板每列名稱與距離 ---------- */
sc('9 面板每列顯示名稱與距離', () => {
  setupRoom([], [{ id: 'gw', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }, { id: 'gt', axis: 'x', v: 1500 }]); ev('guideOpen = true; syncGuide(true)');
  const h = ev('guidePanel.innerHTML'); ok(h.includes('距左牆 600') && h.includes('離右牆 300'), '從牆量的線、打座標的線都有名稱／距離', h.slice(0, 1200));
  ev('guideOpen = false; syncGuide(true)');
});

/* ---------- 改法 B 10：資料 ---------- */
sc('10 讀寫：新欄位保留（限制長度、型別）；舊檔照舊', () => {
  const base = (guides) => ({ id: 'V1', name: '驗證', rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 1 }], cutRequests: [], assemblySteps: [{ id: 's1', title: '' }], assemblyItems: [], fasteners: [], guides });
  const v1 = ev(`validateWorkItem(${J(base([{ id: 'a', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }, { id: 'b', axis: 'z', v: 5, name: 'N'.repeat(50), wall: 'W'.repeat(40), d: 'x' }, { id: 'c', axis: 'y', v: 1, name: 3, wall: null, d: Infinity }]))})`);
  const g = v1 && v1.item && v1.item.guides; ok(g && J(g[0]) === J({ id: 'a', axis: 'x', v: -1200, name: '距左牆 600', wall: '左牆', d: 600 }), 'name、wall、d 保留', g && g[0]);
  ok(g && g[1].name.length === 50 && g[1].wall.length === 40 && !('d' in g[1]), '名稱 ≤60、牆名 ≤40（全名比對用）、d 不是數字就丟掉', g && g[1]);
  ok(g && J(g[2]) === J({ id: 'c', axis: 'y', v: 1 }), '型別不對的欄位丟掉', g && g[2]);
  const old = [{ id: 'o1', axis: 'x', v: 300 }, { id: 'o2', axis: 'y', v: 1000, hide: 1 }], v2 = ev(`validateWorkItem(${J(base(old))})`);
  ok(v2 && J(v2.item.guides) === J(old), '舊檔沒有新欄位：輸出不變', v2 && v2.item.guides);
});

/* ---------- 使用者實測補 ---------- */
sc('11 拉伸提示框（#st-tip）靠右／靠下時改到游標左邊／上方，不被畫布切掉（畫布 800×800）', () => {
  setupRoom(); ev("stTip.offsetWidth = 330; stTip.offsetHeight = 120; st = { stage: 'drag', a: -1, mx: 780, my: 790 }; stTipShow()");
  const x = parseFloat(ev('stTip.style.left')), y = parseFloat(ev('stTip.style.top'));
  ok(x >= 8 && x + 330 <= 792, '左右整個在畫布內（改到游標左邊）', x); ok(y >= 8 && y + 120 <= 792, '上下整個在畫布內（改到游標上方）', y);
  ev("st = { stage: 'drag', a: -1, mx: 100, my: 100 }; stTipShow()"); ok(parseFloat(ev('stTip.style.left')) === 118 && parseFloat(ev('stTip.style.top')) === 120, '不靠邊：照舊在游標右下', [ev('stTip.style.left'), ev('stTip.style.top')]);
  ev('st = null');
});
sc('11b 貼牆放料提示框（#wl-tip）同樣留在畫布內', () => {
  setupRoom(); ev(`wl = { h: null, flip: false, typed: '', c: null, rawId: 'r' }; wlLastH = null; wAlt = false; wlTip.offsetWidth = 260; wlTip.offsetHeight = 90; wl.c = wlCalc({ ray: ${ray('0,1800,0', '0,2000,-1500')} })`);
  ok(ev('!!(wl.c && !wl.c.bad)'), '有預覽', ev('wl.c && wl.c.bad'));
  ev('wlShow({ clientX: 790, clientY: 790 })'); const x = parseFloat(ev('wlTip.style.left')), y = parseFloat(ev('wlTip.style.top'));
  ok(x >= 8 && x + 260 <= 792 && y >= 8 && y + 90 <= 792, '整個在畫布內', [x, y]); ev('wl = null');
});
sc('12 加柱子提示「已加入 RC 柱」（RC 前空一格）；狀態列 Alt 說法', () => {
  setupRoom(); toasts.length = 0; ev("addSiteObject('col')");
  ok(toasts.some(t => /^已加入 RC 柱/.test(t)) && !toasts.some(t => /已加入RC/.test(t)), '已加入 RC 柱', toasts);
  ok(!/已加入RC/.test(html), '全檔沒有「已加入RC」');
  ok(html.includes('R 轉 90° · 按住 Alt：不擋牆、不吸牆和參考線`]') && !html.includes('按住 Alt 可穿牆'), '拖料狀態列：按住 Alt 不擋牆、不吸牆和參考線（和實際行為一致）');
});
sc('13 手機：面板開著時選料 → 收成小條（「改尺寸」看得到、畫布不跟著一直縮）', () => {
  const mq = (v) => ev(`Object.defineProperty(PHONE_MQ, 'matches', { value: ${v}, configurable: true, writable: true }); PHONE_MQ.matches`);
  setupRoom([wd('a', '橫撐 A', 600, [-500, 2400, 0])], [{ id: 'g', axis: 'x', v: -1200 }]); mq(true); A.selectedObjs = [];
  ev('guideOpen = true; if (typeof gdUi === "object") gdUi.min = false; syncGuide(true)'); ok(!/gd-peek/.test(ev('guidePanel.innerHTML')), '剛打開：完整面板');
  sel(cur().assemblyItems[0]); ev('syncGuide(true)'); const h = ev('guidePanel.innerHTML');
  ok(/gd-peek/.test(h) && /已選 1 支，展開可靠線/.test(h), '選料後收成小條（不算底部抽屜）', h.slice(0, 300));
  if (NEW) { ev('gdUi.min = false; syncGuide(true)'); ok(/data-gd="snap"/.test(ev('guidePanel.innerHTML')), '按展開：有靠線按鈕'); }
  mq(false); ev('guideOpen = false; syncGuide(true)'); A.selectedObjs = [];
});

/* ================= 第二輪（對抗審查 a1–a5、主迴圈實測 B1–B5） ================= */
const R2 = (name, f) => sc('R' + name, f);
const pickAt = (o, t) => ev(`(() => { raycaster.ray.copy(${ray(o, t)}); const r = gdPickRay(); return r && (r.bad ? { bad: r.bad } : { f: r.f, sg: r.sg, nm: r.nm, ax: r.ax }); })()`);
const commitAt = (o, t, d) => { ev('guideOpen = true; syncGuide(true); gdPickStart()'); ev(`globalThis.__R = ${ray(o, t)}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`); ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })"); const ok1 = ev('GP.stage') === 'dist'; ev(`gdWallCommit(${d})`); ev('cpRay = globalThis.__cp; guideOpen = false; syncGuide(true)'); return ok1 ? cur().guides.at(-1) : null; };
const titleOf = (id) => ev(`gdTitle(getCurrentItem(), getCurrentItem().guides.find(g => g.id === '${id}'))`);
const tgt = (x, z) => ev(`editOrbit.target.set(${x}, 1000, ${z}); 0`);
const siteWith = (extra, f) => { const it = newItem({ site: (f ? room({ w: 3600, d: 3000, h: 2600 }).filter(f) : room({ w: 3600, d: 3000, h: 2600 })).concat(extra), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '骨架' }] }); save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };

R2('1 【高】從牆量：斜視角隔著被看穿的近牆點遠處的牆 → 取到看到的那面牆（審查 a5、實測 B1）', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom(); ev('guideOpen = true; syncGuide(true); gdPickStart(); editScene.updateMatrixWorld(true)');
  let r = pickAt('3000,3500,3500', '-1800,1200,0'); ok(r && r.nm === '左牆' && r.sg === 1 && r.f === -1800, '相機在右前上方、瞄左牆室內面 → 左牆（修改前：前牆）', r);
  r = pickAt('3000,3500,3500', '0,1200,-1500'); ok(r && r.nm === '後牆' && r.sg === 1 && r.f === -1500, '瞄後牆室內面 → 後牆（修改前：天花樓板，不是牆）', r);
  r = pickAt('-3000,3500,3500', '1800,1200,0'); ok(r && r.nm === '右牆' && r.sg === -1 && r.f === 1800, '相機在左前上方、瞄右牆 → 右牆（修改前：前牆）', r);
  r = pickAt('-3000,1500,800', '3000,1500,800'); ok(r && r.nm === '右牆', '從牆外水平點左牆：不翻面，取到看得到的右牆室內面', r);
  ev('gdPickOff(true); guideOpen = false; syncGuide(true)');
});
R2('2 【高】上視圖點牆頂、正交前視圖點牆的端面；略過天花樓板（實測 B2）；隔間牆看點在中線哪一側', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom(); ev('guideOpen = true; syncGuide(true); gdPickStart(); editScene.updateMatrixWorld(true)');
  let r = pickAt('-1850,5000,0', '-1850,0,0'); ok(r && r.nm === '左牆' && r.sg === 1 && r.f === -1800, '上視圖點左牆牆頂（上面有天花樓板）→ 左牆，往室內 +X（修改前：天花樓板，不是牆）', r);
  r = pickAt('0,5000,1560', '0,0,1560'); ok(r && r.nm === '前牆' && r.sg === -1 && r.f === 1500, '上視圖點前牆牆頂 → 前牆', r);
  r = pickAt('-1850,1200,5000', '-1850,1200,0'); ok(r && r.nm === '左牆' && r.sg === 1, '正交前視圖點左牆的端面 → 左牆', r);
  r = pickAt('0,5000,0', '0,0,0'); ok(r && /沒有點到牆/.test(r.bad), '上視圖點房間中間：天花、地板都略過，提示沒有點到牆', r);
  ev('gdPickOff(true)');
  siteWith([H.bx('隔間牆', 500, 0, -1500, 600, 2600, 1500)]); ev('guideOpen = true; syncGuide(true); gdPickStart(); editScene.updateMatrixWorld(true)');
  r = pickAt('520,5000,0', '520,0,0'); ok(r && r.nm === '隔間牆' && r.sg === -1 && r.f === 500, '隔間牆牆頂、點在中線左側 → 左面（往 -X）', r);
  r = pickAt('580,5000,0', '580,0,0'); ok(r && r.nm === '隔間牆' && r.sg === 1 && r.f === 600, '點在中線右側 → 右面（往 +X）', r);
  ev('gdPickOff(true); guideOpen = false; syncGuide(true)');
});
R2('3 【高】距離標籤：存牆 id 與室內方向，不跟相機變；隔間牆、單面牆、同名牆、長名稱（審查 a1）', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  siteWith([H.bx('隔間牆', 500, 0, -1500, 600, 2600, 1500)]); tgt(-800, 0);
  let g = commitAt('1500,1500,0', '0,1500,0', 600); ok(g && g.v === 1200 && g.wid && g.sg === 1, '點隔間牆右面 600 → X=1200，記下牆 id、方向', g);
  tgt(-800, 0); const a1 = titleOf(g.id); tgt(1200, 0); const a2 = titleOf(g.id);
  ok(a1 === '距隔間牆 600' && a2 === '距隔間牆 600', '標籤不隨相機目標改變（修改前：-700／600）', [a1, a2]);
  ev("getCurrentItem().guides.push({ id: 'gp', axis: 'x', v: -1200 })"); save(); tgt(-800, 0); const b1 = titleOf('gp'); tgt(1200, 0); const b2 = titleOf('gp');
  ok(b1 === '離左牆 600' && b2 === '離左牆 600', '打座標的線：用線所在的房間算（修改前目標在右半變「離左牆 -1800」）', [b1, b2]);
  const sp = ev("JSON.stringify(gdSpan(getCurrentItem(), getCurrentItem().guides.find(g => g.id === 'gp')))"); ok(sp && JSON.parse(sp).x0 === -1800 && JSON.parse(sp).x1 === 500, '繪製範圍＝線所在那一間', sp);
  newItem({ site: [H.bx('RC 牆', -2000, 0, -1575, 2000, 2600, -1425)], cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '' }] }); save(); M.renderAll(false); tgt(0, 0);
  g = commitAt('0,1500,0', '0,1500,-3000', -300); ok(g && g.v === -1725 && titleOf(g.id) === '距RC 牆 -300', '單面牆、負數距離（修改前標成 150）', g && titleOf(g.id));
  siteWith([{ ...H.bx('RC 牆', -1950, 0, -1650, 1950, 2600, -1500), id: 'w1' }, { ...H.bx('RC 牆', -1950, 0, 1500, 1950, 2600, 1650), id: 'w2' }], x => !/前牆|後牆/.test(x.name)); tgt(0, 0);
  g = commitAt('0,1500,0', '0,1500,1700', 500); ok(g && g.wid === 'w2' && titleOf(g.id) === '距RC 牆 500', '兩道同名的牆：用 id 找到點的那一道（修改前標成 2500）', g && titleOf(g.id));
  siteWith([], null); cur().site.forEach(x => { if (/左牆/.test(x.name)) x.name = '房間・左邊靠窗的那一道磚牆含粉光'; }); save(); M.renderAll(false);
  g = commitAt('0,1500,0', '-1800,1500,0', 600); ok(g && g.wall === '左邊靠窗的那一道磚牆含粉光', '長名稱：存全名（修改前截成 12 字）', g);
  cur().site.find(s => /左邊/.test(s.name)).pos[0] -= 100; save(); ok(titleOf(g.id) === '距左邊靠窗的那一道磚牆含粉光 700', '牆往外 100：距離照實算（修改前停在 600）', titleOf(g.id));
  ev('gdRC.k = null'); cur().guides.at(-1).wid = 'nope'; save(); ok(titleOf(g.id) === '距左邊靠窗的那一道磚牆含粉光 700', 'id 找不到：用全名比對', titleOf(g.id));
  const v = ev(`validateWorkItem(${J({ id: 'V', name: 'v', rawMaterials: [], cutRequests: [], assemblySteps: [{ id: 's1', title: '' }], assemblyItems: [], fasteners: [], guides: [{ id: 'a', axis: 'x', v: 1, wid: 'w2', sg: -1 }, { id: 'b', axis: 'x', v: 1, wid: 5, sg: 2 }] })})`);
  ok(v && v.item && J(v.item.guides) === J([{ id: 'a', axis: 'x', v: 1, wid: 'w2', sg: -1 }, { id: 'b', axis: 'x', v: 1 }]), '讀檔保留 wid、sg（型別不對就丟掉）', v && v.item && v.item.guides);
});
const railHead = () => { const it = mkFrame(), r = it.modRules.find(r => (r.rails || []).length); return { it, r, p: it.assemblyItems.find(q => q.instanceId === r.first), n0: it.assemblyItems.length, j0: J(it) }; };
R2('4a 【高】方向鍵移動頭尾橫撐（rails）：不動、不重排、不記復原（審查 a2，改版前就有）', () => {
  const { p, n0, j0 } = railHead(); sel(p); toasts.length = 0; M.nudgeSelectedObjects(2, 400); ev('commitNudgeSession()');
  ok(cur().assemblyItems.length === n0, `支數不變（修改前 ${n0} → 多一支）`, cur().assemblyItems.length); ok(J(cur()) === j0, '工項不變（骨架不歪）'); ok(undoLen() === 0, '不記復原', M.getHistory(cur().id).undo.map(x => x.label));
  ok(toasts.some(t => /頭尾橫撐/.test(t) && /拉伸/.test(t)), '提示：頭尾橫撐、用拉伸', toasts);
});
R2('4b 【高】移動工具（cpCommit）移動頭尾橫撐：不動、不重排', () => {
  const { p, n0, j0 } = railHead(); sel(p); toasts.length = 0;
  ev('cpStart(); if (cp) { cp.moveOnly = true; cp.refs = appState.selectedObjs.slice(); } cpCommit(new THREE.Vector3(0, 0, 400))');
  ok(cur().assemblyItems.length === n0 && J(cur()) === j0, `支數、工項都不變（修改前 ${n0} → 少兩支）`, cur().assemblyItems.length); ok(undoLen() === 0, '不記復原'); ok(toasts.some(t => /頭尾橫撐/.test(t)), '提示', toasts);
});
R2('4c 【高】gizmo 拖頭尾橫撐：放回原位、不重排、不記復原；多選時其他料照動', () => {
  const { p, n0, j0 } = railHead(); sel(p); toasts.length = 0;
  const drag = (dz) => ev(`(() => { const o = transformControls.object; if (!o) return 'no-gizmo'; transformControls.dragging = true; transformControls.dispatchEvent({ type: 'dragging-changed', value: true }); o.position.z += ${dz}; transformControls.dispatchEvent({ type: 'objectChange' }); transformControls.dragging = false; transformControls.dispatchEvent({ type: 'dragging-changed', value: false }); return 'ok'; })()`);
  ok(drag(400) === 'ok', 'gizmo 有接上');
  ok(cur().assemblyItems.length === n0 && J(cur()) === j0, `支數、工項都不變`, cur().assemblyItems.length); ok(undoLen() === 0, '不記復原', M.getHistory(cur().id).undo.map(x => x.label)); ok(toasts.some(t => /頭尾橫撐/.test(t)), '提示', toasts);
  const free = { ...JSON.parse(J(p)), instanceId: 'free9', name: '自由角材', pos: [p.pos[0] + 300, p.pos[1] - 400, p.pos[2]] }; cur().assemblyItems.push(free); save(); M.historyMap.clear(); toasts.length = 0;
  sel(cur().assemblyItems.find(q => q.instanceId === 'free9'), cur().assemblyItems.find(q => q.instanceId === p.instanceId)); const z0 = free.pos[2];
  drag(250); const it = cur(); ok(near(it.assemblyItems.find(q => q.instanceId === 'free9').pos[2], z0 + 250) && J(it.assemblyItems.find(q => q.instanceId === p.instanceId).pos) === J(p.pos) && it.assemblyItems.length === n0 + 1, '頭尾橫撐當 gizmo 主體：它不動、另一支照動', it.assemblyItems.find(q => q.instanceId === 'free9').pos);
  ok(toasts.some(t => /頭尾橫撐/.test(t)), '提示哪一支沒動', toasts);
});
R2('4d 【高】直接拖料：頭尾橫撐不跟著拖；全部都是 → 取消這次拖曳', () => {
  const { p, n0, j0 } = railHead(); sel(p); toasts.length = 0;
  const PM = (globalThis.__LS || []).filter(x => x.n === 'window' && x.ty === 'pointermove');
  ev(`(() => { const m = relMeshOf({ kind: 'wood', id: '${p.instanceId}' }); const y = m.position.y; bodyDrag = { ref: { kind: 'wood', id: '${p.instanceId}' }, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), lk: 1, q0: m.position.clone(), x: 0, y: 0, on: false }; })()`);
  PM.forEach(l => { try { l.fn({ clientX: 60, clientY: 40, buttons: 1, pointerType: 'mouse' }); } catch (e) {} });
  ev('bodyDragEnd(true)');
  ok(cur().assemblyItems.length === n0 && J(cur()) === j0, '支數、工項都不變', cur().assemblyItems.length); ok(undoLen() === 0, '不記復原', M.getHistory(cur().id).undo.map(x => x.label));
  ok(!NEW2 || toasts.some(t => /頭尾橫撐/.test(t)), '提示（修改後）', toasts);
});
R2('4e 方向鍵多選混合：一般的料照動，頭尾橫撐不動並提示', () => {
  const { p, n0 } = railHead(); ev('typeof mrKeyTold !== "undefined" && (mrKeyTold = 0)'); const free = { ...JSON.parse(J(p)), instanceId: 'free8', name: '自由角材', pos: [p.pos[0] + 300, p.pos[1] - 400, p.pos[2]] }; cur().assemblyItems.push(free); save(); M.historyMap.clear(); toasts.length = 0;
  const fz0 = free.pos[2]; sel(cur().assemblyItems.find(q => q.instanceId === p.instanceId), cur().assemblyItems.find(q => q.instanceId === 'free8')); M.nudgeSelectedObjects(2, 400); ev('commitNudgeSession()');
  const it = cur(); ok(near(it.assemblyItems.find(q => q.instanceId === 'free8').pos[2], fz0 + 400) && J(it.assemblyItems.find(q => q.instanceId === p.instanceId).pos) === J(p.pos) && it.assemblyItems.length === n0 + 1, '一般的料移 400、頭尾橫撐不動、支數不變', [free.pos, it.assemblyItems.find(q => q.instanceId === 'free8').pos, p.pos, it.assemblyItems.find(q => q.instanceId === p.instanceId).pos, n0, it.assemblyItems.length]);
  ok(toasts.some(t => /其他的料已移動/.test(t) && /頭尾橫撐/.test(t)), '提示', toasts); ok(undoLen() === 1, '一筆復原');
});
R2('5 【中】沒有主料的模數規則：頭尾料可以靠線（審查 a2-1）', () => {
  if (!NEW) return ok(false, '修改前沒有新面板');
  const it = newItem({ site: room({ w: 5000, d: 4000 }), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '' }] });
  it.assemblyItems.push(wd('a', '橫撐 1-頭', 600, [0, 1000, 0]), wd('b', '橫撐 #1', 600, [0, 1000, 450]), wd('c', '橫撐 2-尾', 600, [0, 1000, 900]));
  it.modRules = [{ id: 'mr1', first: 'a', last: 'c', mids: ['b'], module: 450, fx: {} }]; it.guides = [{ id: 'g', axis: 'z', v: -100 }]; save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0;
  sel(cur().assemblyItems[0]); const r = snapUI('g', 'mid'); const a = cur().assemblyItems.find(q => q.instanceId === 'a');
  ok(r === true && a && near(a.pos[2], -100) && undoLen() === 1, '頭料中心靠到 X=-100（上一版：不准動）', [r, a && a.pos, toasts]);
  const mid = (cur().modRules[0].mids || [])[0]; ok(!!mid, '有中間那支', cur().modRules); if (!mid) return; sel(cur().assemblyItems.find(q => q.instanceId === mid)); toasts.length = 0; const r2 = snapUI('g', 'mid'); ok(r2 === false && /解除連動/.test(lastT()), '中間那支照舊不動、提示解除連動', toasts);
});
R2('6 【中】效能：20 條線、面板開著，renderAll 不超過改版前的 1.5 倍；房間只算一次並快取；徽章只在吸到的線改變時重算；拖曳吸附每格 < 1 ms（審查 a3）', () => {
  const mk = (ng) => { newItem({ site: room({ w: 5000, d: 4000 }), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '' }] }); for (let i = 0; i < 20; i++) cur().assemblyItems.push(wd('p' + i, '料' + i, 600, [-2000 + i * 200, 1000, 0])); cur().guides = Array.from({ length: ng }, (_, i) => ({ id: 'g' + i, axis: ['x', 'z', 'y'][i % 3], v: -1500 + i * 150, ...(i % 2 ? { wall: '左牆', name: 'x' } : {}) })); save(); ev('guideOpen = true'); A.selectedObjs = [{ kind: 'wood', id: 'p0' }]; };
  const med = (f, n) => { f(); const a = []; for (let i = 0; i < n; i++) { const s = performance.now(); f(); a.push(performance.now() - s); } a.sort((x, y) => x - y); return a[n >> 1]; };
  mk(20); if (NEW) ev('globalThis.__rb = 0; { const _r = roomBox; roomBox = function (...a) { globalThis.__rb++; return _r.apply(this, a); }; }');
  const t20 = med(() => M.renderAll(false), 21), BF = SP + 'rv119/T/perf_base.json';
  if (!NEW) { fs.writeFileSync(BF, J({ t20, at: new Date().toISOString() })); ok(true, ''); }
  const base = fs.existsSync(BF) ? JSON.parse(fs.readFileSync(BF, 'utf8')).t20 : null;
  ok(!base || t20 <= Math.max(base * 1.5, base + 8), `renderAll（20 條、面板開著）${t20.toFixed(1)} ms；改版前 ${base ? base.toFixed(1) : '—'} ms（上一版約 157 ms）`, [t20, base]);
  ok(!NEW2 || ev('globalThis.__rb') === 0, '每次 render 不再呼叫 roomBox（上一版每次 41 次）', NEW && ev('globalThis.__rb'));
  ok(NEW2 && ev('(() => { const b = gdRC.base; M.renderAll(false); renderAll(false); syncGuide(true); return gdRC.base === b && !!b; })()'.replace('M.renderAll(false); ', '')), '房間資料快取：site 沒變就不重算');
  if (NEW2) ev('globalThis.__bt = 0; { const f = gdBadgeText0; gdBadgeText0 = function (...a) { globalThis.__bt++; return f.apply(this, a); }; }');
  const ts = med(() => snapMesh('600, 33, 27', '-1190, 1200, 500'), 41); ok(ts < 1, `拖曳吸附每格 ${ts.toFixed(2)} ms`, ts);
  ok(NEW2 && ev('globalThis.__bt') <= 1, '同一條線拖 42 格：徽章文字只算 1 次', NEW2 && ev('globalThis.__bt'));
  const sg = med(() => ev('syncGuide(true)'), 9); console.log(`  效能：renderAll ${t20.toFixed(1)} ms（改版前 ${base ? base.toFixed(1) : '—'}）、吸附每格 ${ts.toFixed(2)} ms、面板重畫 ${sg.toFixed(2)} ms`); ok(sg < 5, `面板重畫 ${sg.toFixed(2)} ms（上一版約 65 ms）`, sg);
  ev('guideOpen = false; syncGuide(true)');
});
R2('7 【中】欄位規則涵蓋參考線座標欄位 [data-gd-v]（審查 a4-3）', () => { ok(/FIELD_SEL = '[^']*\[data-gd-v\]/.test(html), 'FIELD_SEL 含 [data-gd-v]'); });
R2('8 【中】其他工具接手：從牆量自動關掉；Esc 交給那個工具（審查 a4-1）', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom([wd('a', '橫撐 A', 600, [0, 1000, 0])]); const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes('gdPickEsc'));
  for (const k of ['stStart', 'cpStart', 'tlStart', 'wlStart']) { ev('guideOpen = true; syncGuide(true); gdPickStart()'); ev(`try { ${k}(); } catch (e) {}`); ok(ev('GP.on') === false, `${k} 開始 → 從牆量關掉`); try { ev('stEnd(); cpEnd(); tlEnd(); wlEnd()'); } catch {} }
  ev('guideOpen = true; syncGuide(true); gdPickStart(); st = { stage: "pick" }'); toasts.length = 0; let stopped = false;
  L.forEach(l => l.fn({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() { stopped = true; } })); ok(!stopped && !toasts.some(t => /已取消從牆量/.test(t)), 'Esc 不被從牆量吃掉（交給拉伸）', toasts); ev('st = null; guideOpen = false; syncGuide(true)');
});
R2('9 【中】按住 Alt：牆、參考線都不吸；料貼料照吸（審查 a4-2、SSOT）', () => {
  setupRoom([wd('n', '旁邊的料', 600, [0, 1200, 400])]); ev('wAlt = true');
  const b = snapMesh('600, 33, 27', '-1470, 1200, 0'); ok(near(b.min[0], -1770), 'Alt：料左緣停在 -1770，不吸牆 -1800', b.min);
  const c = snapMesh('600, 33, 27', '20, 1200, 380'); ok(near(c.min[0], -300) && near(c.max[0], 300), 'Alt：料貼料（左右緣對齊旁邊的料）照吸', [c.min, c.max]); ev('wAlt = false');
  const d = snapMesh('600, 33, 27', '-1470, 1200, 0'); ok(near(d.min[0], -1800), '放開 Alt：照吸牆', d.min);
  ok(html.includes('按住 Alt：不擋牆、不吸牆和參考線'), '狀態列說法');
});
R2('10 【中】手機：不藏 #mode-chip；參考線小條排在基準面小條上面（基準面不動）（審查 a9）', () => {
  ok(!/#guide-panel\.gd-min\[style\*="flex"\]\) #mode-chip\{display:none/.test(html), '不再隱藏狀態列 #mode-chip');
  if (!NEW) return ok(false, '修改前沒有小條');
  setupRoom([], [{ id: 'g', axis: 'x', v: 0 }]); ev(`Object.defineProperty(PHONE_MQ, 'matches', { value: true, configurable: true, writable: true })`);
  ev(`globalThis.__st = {}; guidePanel.style.setProperty = (k, v) => { globalThis.__st[k] = v; }; guidePanel.style.removeProperty = (k) => { delete globalThis.__st[k]; };
    editCanvasWrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 390, bottom: 700, width: 390, height: 700 }); datumPanel.getBoundingClientRect = () => ({ left: 14, top: 600, right: 376, bottom: 640, width: 362, height: 40 }); datumPanel.style.display = 'flex'; guidePanel.contains = () => false; globalThis.__dt = { min: DT.min, sub: DT.sub, draft: DT.draft }; DT.min = true; DT.sub = 'idle'; DT.draft = null;`);
  ev('guideOpen = true; gdUi.min = true; syncGuide(true); globalThis.__gdPlace()'); const gb = ev("globalThis.__st['--gd-b']");
  ok(gb === '106px', '參考線小條底邊在基準面小條上面（700 − 600 + 6）', gb);
  ev(`datumPanel.style.display = 'none'; Object.assign(DT, globalThis.__dt); delete guidePanel.contains; delete editCanvasWrap.getBoundingClientRect; delete datumPanel.getBoundingClientRect; delete guidePanel.style.setProperty; delete guidePanel.style.removeProperty; Object.defineProperty(PHONE_MQ, 'matches', { value: false, configurable: true, writable: true }); gdUi.min = false; guideOpen = false; syncGuide(true)`);
});
R2('11 【中】標籤螢幕上固定大小（約 22px 高、字 ≥ 12px），縮放後一樣；不攔點擊（實測 B3）', () => {
  setupRoom([], [{ id: 'gx', axis: 'x', v: -1200, name: '距左牆 600' }]); ev('editScene.updateMatrixWorld(true)');
  const px = () => ev(`(() => { const sp = editContentGroup.children.find(c => c.isSprite && c.userData.guide === 'gx'); if (!sp) return null; if (typeof gdLabelFit === 'function') gdLabelFit(); editCamera.updateMatrixWorld(true); const r = editRenderer.domElement.getBoundingClientRect(), a = sp.position.clone().project(editCamera), b = sp.position.clone().add(new THREE.Vector3().setFromMatrixColumn(editCamera.matrixWorld, 1).multiplyScalar(sp.scale.y)).project(editCamera); return Math.abs(a.y - b.y) / 2 * r.height; })()`);
  ev('editCamera.position.set(0, 1500, 6000); editCamera.lookAt(0, 1300, 0); editCamera.updateMatrixWorld(true)'); const h1 = px();
  ev('editCamera.position.set(0, 1500, 20000); editCamera.lookAt(0, 1300, 0); editCamera.updateMatrixWorld(true)'); const h2 = px();
  ok(h1 && near(h1, 22, 1.5) && near(h2, 22, 1.5), `標籤高度 ${h1 && h1.toFixed(1)}px、拉遠後 ${h2 && h2.toFixed(1)}px（上一版跟著距離變小）`, [h1, h2]);
  const hit = ev(`(() => { const sp = editContentGroup.children.find(c => c.isSprite && c.userData.guide === 'gx'); const rc = new THREE.Raycaster(); rc.camera = editCamera; rc.ray.origin.copy(editCamera.position); rc.ray.direction.copy(sp.position.clone().sub(editCamera.position).normalize()); return rc.intersectObject(sp).length; })()`);
  ok(hit === 0, '標籤不攔射線（點擊照樣點到後面的料）', hit);
});
/* 電腦版擺放：用指定的框（假 DOM 每個元素都是 800×800，必須自己指定） */
const layout = (o) => ev(`(() => { gdPlace = globalThis.__gdPlace; const Z = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, R = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }), o = ${J(o)};
  globalThis.__st = {}; guidePanel.style.setProperty = (k, v) => { globalThis.__st[k] = v; }; guidePanel.style.removeProperty = (k) => { delete globalThis.__st[k]; }; guidePanel.contains = () => false;
  editCanvasWrap.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editRenderer.domElement.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editCanvasWrap.querySelector = () => null;
  guidePanel.getBoundingClientRect = () => gdMinNow() ? R(o.G[0], o.G[1], 300, 40) : R(o.G[0], o.G[1], 318, o.G[2]);
  const z = document.createElement('div'); z.getBoundingClientRect = () => Z; const ids = { 'add-palette': o.pal, 'axis-gizmo': o.gz }; globalThis.__gid = document.getElementById; document.getElementById = (id) => { if (!ids[id]) return z; const e = document.createElement('div'); e.getBoundingClientRect = () => R(...ids[id]); return e; };
  [datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) e.getBoundingClientRect = () => Z; });
  if (o.dt) datumPanel.getBoundingClientRect = () => R(...o.dt); if (o.gz) axisGz.getBoundingClientRect = () => R(...o.gz); return 1; })()`);
const unlayout = () => ev(`(() => { document.getElementById = globalThis.__gid; [guidePanel, editCanvasWrap, editRenderer.domElement, datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) delete e.getBoundingClientRect; }); delete editCanvasWrap.querySelector; delete guidePanel.contains; delete guidePanel.style.setProperty; delete guidePanel.style.removeProperty; gdUi.auto = false; gdUi.keep = false; gdUi.min = false; guideOpen = false; syncGuide(true); gdPlace = function () {}; return 1; })()`);
const box = () => { const s = ev('globalThis.__st'); return s; };
const ovl = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
R2('12 【中】1280×800 選了料：面板不蓋住選取的料（實測 B4）', () => {
  if (!NEW2) return ok(false, '修改前沒有避開選取的料');
  setupRoom([wd('a', '橫撐 A', 600, [0, 1300, 0])], [{ id: 'g', axis: 'x', v: 0 }]); ev('editCamera.position.set(0, 1300, 4000); editCamera.lookAt(0, 1300, 0); editCamera.updateMatrixWorld(true)');
  sel(cur().assemblyItems[0]); layout({ W: [1280, 740], G: [108, 166, 420], pal: [14, 120, 82, 400] });
  const sr = ev('gdSelRect(editCanvasWrap.getBoundingClientRect())'); ok(sr && sr.l > 300 && sr.r < 1000, '選取的料在畫面中間', sr);
  ev('guideOpen = true; syncGuide(true)'); ev('gdUi.natH = 420; gdUi.natW = 318'); const G0 = [sr.l - 20, sr.t - 40]; ev(`guidePanel.getBoundingClientRect = () => gdMinNow() ? { left: ${G0[0]}, top: ${G0[1]}, right: ${G0[0] + 300}, bottom: ${G0[1] + 40}, width: 300, height: 40 } : { left: ${G0[0]}, top: ${G0[1]}, right: ${G0[0] + 318}, bottom: ${G0[1] + 420}, width: 318, height: 420 }`);
  ev('globalThis.__gdPlace()'); const st = box(), x = parseFloat(st.left ?? G0[0]), y = parseFloat(st.top ?? G0[1]), h = parseFloat(st['max-height'] ?? 420);
  ok(!ovl([x, y, 318, h], [sr.l, sr.t, sr.r - sr.l, sr.b - sr.t]), '面板移開，不蓋住選取的料', { st, sr });
  unlayout();
});
R2('13 【高】1024×700：基準面面板、座標軸不蓋住參考線面板；放不下就自動收成小條；基準面關掉後自動展開（實測 B5）', () => {
  if (!NEW) return ok(false, '修改前沒有擺放');
  setupRoom([], [{ id: 'g', axis: 'x', v: 0 }]); A.selectedObjs = [];
  const L = { W: [700, 560], G: [108, 166, 460], pal: [14, 120, 82, 400], dt: [368, 56, 318, 344], gz: [600, 440, 86, 108] }; layout(L);
  ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; syncGuide(true)'); ev('gdUi.natH = 460; gdUi.natW = 318'); ev('globalThis.__gdPlace()');
  const mini = ev('gdMinNow()'), st = box(), x = parseFloat(st.left ?? 108), y = parseFloat(st.top ?? 166), w = mini ? 300 : 318, h = mini ? 40 : parseFloat(st['max-height'] ?? 460);
  ok(mini === true && ev('gdUi.auto') === true, '放不下整個面板 → 自動收成小條', { mini, auto: ev('gdUi.auto') });
  ok(!ovl([x, y, w, h], [368, 56, 318, 344]) && !ovl([x, y, w, h], [600, 440, 86, 108]) && !ovl([x, y, w, h], [14, 120, 82, 400]), '小條不被基準面、座標軸、工具列蓋住', { x, y, w, h });
  layout({ ...L, dt: null }); ev('globalThis.__gdPlace()'); ok(ev('gdMinNow()') === false && ev('gdUi.auto') === false, '基準面關掉：自動展開成完整面板');
  unlayout();
});
R2('14 【低】從牆量點錯的提示也顯示在面板裡（不怕被步驟條蓋住）', () => {
  if (!NEW) return ok(false, '修改前沒有從牆量');
  setupRoom(); ev('guideOpen = true; syncGuide(true); gdPickStart()'); ev(`globalThis.__R = ${ray('0,5000,0', '0,0,0')}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`);
  ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })"); const h = ev('guidePanel.innerHTML');
  ok(/class="gd-err"[^>]*>沒有點到牆/.test(h), '面板裡有紅字說明', h.slice(0, 600)); ev('cpRay = globalThis.__cp; gdPickOff(true); guideOpen = false; syncGuide(true)');
});

for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } console.log(`${F > f0 ? '✗' : '✓'} ${name}${F > f0 ? `（${F - f0} 項未過）` : ''}`); }
console.log(`pass ${P} fail ${F}`);
process.exit(0);
