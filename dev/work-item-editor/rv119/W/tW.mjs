// 119W 測試：Claude Duet 第十五輪（參考線 7 個介面問題）
// 用法（scratchpad 資料夾）：node rv119/W/tW.mjs（MOD 預設 mod87.mjs、HTML 預設 build2/work-item-editor.html）
// 修改前：MOD=rv119/W/preW.mjs HTML=rv119/W/preW.html node rv119/W/tW.mjs（每一項至少一條失敗）
// 整支模組跑在 rv119/T/hT.mjs（假 DOM＋本機 three）；版面項目用指定的框測判斷邏輯（瀏覽器另驗）。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
const { M, A, newItem, save, cur, room, STK, ceil, toasts, W } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const NEW = ev('typeof gdBadgeHud') === 'function';
ev('globalThis.__gdPlace = gdPlace; gdPlace = function () {}');
const near = (a, b, t = 0.6) => Math.abs(a - b) <= t, undoLen = () => (M.getHistory(cur().id) || { undo: [] }).undo.length;
const wd = (id, name, length, pos, rot = [0, 0, 0]) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const CUT = () => [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }];
const setupRoom = (parts = [], guides = []) => { const it = newItem({ site: room({ w: 3600, d: 3000, h: 2600 }), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '骨架' }] }); parts.forEach(p => it.assemblyItems.push(p)); if (guides.length) it.guides = guides; save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };
const sel = (...ps) => { A.selectedObjs = ps.map(W); M.buildEditScene(false); };
const LS = () => (globalThis.__LS || []).filter(x => x.n === 'window');
const fire = (ty, props = {}) => { let stopped = false; const e = { button: 0, buttons: 0, clientX: 400, clientY: 300, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, pointerType: 'mouse', ...props, target: { tagName: 'CANVAS' }, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { stopped = true; } };
  const L = LS().filter(x => x.ty === ty), isCap = x => x.o === true || !!(x.o && x.o.capture);
  for (const l of [...L.filter(isCap), ...L.filter(x => !isCap(x))]) { if (stopped) break; try { l.fn(e); } catch (err) {} } return e; };
const key = (k, o = {}) => fire('keydown', { key: k, ...o });
const ray = (o, t) => `(() => { const o = new THREE.Vector3(${o}), t = new THREE.Vector3(${t}); return new THREE.Ray(o, t.clone().sub(o).normalize()); })()`;
const ovl = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const scs = []; const sc = (name, f) => scs.push([name, f]);
/* 假 DOM 的元素：指定框、會記 class 的 classList */
const CL = `(() => { const S = new Set(); return { add: (...a) => a.forEach(x => S.add(x)), remove: (...a) => a.forEach(x => S.delete(x)), toggle: (x, f) => { const on = f === undefined ? !S.has(x) : !!f; if (on) S.add(x); else S.delete(x); return on; }, contains: (x) => S.has(x) }; })()`;
const stubEls = (o) => ev(`(() => { globalThis.__E = {}; ${Object.entries(o).map(([k, v]) => `globalThis.__E[${J(k)}] = ${v};`).join(' ')} if (!globalThis.__gidE) { globalThis.__gidE = document.getElementById; } document.getElementById = (id) => globalThis.__E[id] || globalThis.__gidE(id); return 1; })()`);
const unstubEls = () => ev(`(() => { if (globalThis.__gidE) { document.getElementById = globalThis.__gidE; globalThis.__gidE = null; } globalThis.__E = {}; return 1; })()`);
/* 電腦版擺放：和 t119T 同一套，多了 right-inspector；gdSelRect 可以指定 */
const layout = (o) => ev(`(() => { gdPlace = globalThis.__gdPlace; const Z = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, R = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }), o = ${J(o)};
  globalThis.__st = {}; guidePanel.style.setProperty = (k, v) => { globalThis.__st[k] = v; }; guidePanel.style.removeProperty = (k) => { delete globalThis.__st[k]; }; guidePanel.contains = () => false;
  editCanvasWrap.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editRenderer.domElement.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editCanvasWrap.querySelector = () => null;
  guidePanel.getBoundingClientRect = () => gdMinNow() ? R(o.G[0], o.G[1], 300, 40) : R(o.G[0], o.G[1], 318, o.G[2]);
  const z = document.createElement('div'); z.getBoundingClientRect = () => Z; const ids = { 'add-palette': o.pal, 'axis-gizmo': o.gz, 'right-inspector': o.insp }; globalThis.__gid = document.getElementById; document.getElementById = (id) => { if (!ids[id]) return z; const e = document.createElement('div'); e.getBoundingClientRect = () => R(...ids[id]); return e; };
  [datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) e.getBoundingClientRect = () => Z; });
  if (o.sel) { if (!globalThis.__gsr) globalThis.__gsr = gdSelRect; gdSelRect = () => (${J(o.sel)}); } return 1; })()`);
const unlayout = () => ev(`(() => { document.getElementById = globalThis.__gid; if (globalThis.__gsr) { gdSelRect = globalThis.__gsr; globalThis.__gsr = null; } [guidePanel, editCanvasWrap, editRenderer.domElement, datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) delete e.getBoundingClientRect; }); delete editCanvasWrap.querySelector; delete guidePanel.contains; delete guidePanel.style.setProperty; delete guidePanel.style.removeProperty; if (GP.on) gdPickOff(true); gdUi.auto = false; gdUi.keep = false; gdUi.min = false; if (typeof gdUi.newId !== 'undefined') gdUi.newId = ''; guideOpen = false; syncGuide(true); gdPlace = function () {}; return 1; })()`);
/* 面板目前的框（left/top 沒改＝原位；max-height 沒設＝原高） */
const pbox = (G) => { const st = ev('globalThis.__st'), mini = ev('gdMinNow()'), x = parseFloat(st.left ?? G[0]), y = parseFloat(st.top ?? G[1]), w = mini ? 300 : 318, h = mini ? 40 : Math.min(parseFloat(st['max-height'] ?? G[2]), G[2]); return { l: x, t: y, r: x + w, b: y + h, mini }; };
/* 3D 點投影到 W 框（測試自己算，和程式無關） */
const proj = (pts, Wd) => ev(`(() => { editCamera.updateMatrixWorld(true); const q = new THREE.Vector3(); let l = 1e9, t = 1e9, r = -1e9, b = -1e9; for (const p of ${J(pts)}) { q.set(...p).project(editCamera); const x = (q.x + 1) / 2 * ${Wd[0]}, y = (1 - q.y) / 2 * ${Wd[1]}; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); } return { l, t, r, b }; })()`);
const topView = () => ev('editCamera.position.set(0, 9000, 0.01); editCamera.up.set(0, 0, -1); editCamera.lookAt(0, 0, 0); editCamera.updateProjectionMatrix && editCamera.updateProjectionMatrix(); editCamera.updateMatrixWorld(true)');
const resetCam = () => ev('editCamera.up.set(0, 1, 0); editCamera.position.set(0, 1500, 6000); editCamera.lookAt(0, 1300, 0); editCamera.updateMatrixWorld(true)');

/* ---------- 1 吸附徽章被尺寸條蓋住 ---------- */
const badgeEls = (hud) => stubEls({ 'snap-badge': `{ classList: ${CL}, offsetLeft: 12, offsetTop: 80, offsetWidth: 210, offsetHeight: 26, title: '', style: {} }`, 'snap-badge-t': `{ textContent: '' }`, 'edit-dims-hud': `{ classList: ${CL}, getBoundingClientRect: () => (${J(hud)}) }` });
const snapMesh = (dims, pos) => ev(`(() => { snapTol = () => 50; const m = new THREE.Mesh(new THREE.BoxGeometry(${dims})); m.position.set(${pos}); applyMagneticSnapping(m); const b = new THREE.Box3().setFromObject(m); return { min: [b.min.x, b.min.y, b.min.z], max: [b.max.x, b.max.y, b.max.z] }; })()`);
sc('1 【中】吸附徽章亮起時和「目前階段總尺寸」條疊到 → 尺寸條暫時藏起來；沒疊到就不藏', () => {
  ok(NEW && ev('gdBadgeHudHit({ l: 12, t: 80, w: 210, h: 26 }, { l: 12, t: 80, r: 262, b: 105 })') === true, '判斷：徽章（12,80）和尺寸條（12,80）疊到');
  ok(NEW && ev('gdBadgeHudHit({ l: 12, t: 80, w: 210, h: 26 }, { l: 900, t: 12, r: 1200, b: 37 })') === false, '判斷：尺寸條在右上＝沒疊到');
  setupRoom([wd('n', '旁邊的料', 600, [0, 1200, 400])]); ev('wAlt = false; editCanvasWrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1000, bottom: 700, width: 1000, height: 700 })');
  badgeEls({ left: 12, top: 80, right: 262, bottom: 105, width: 250, height: 25 }); ev('typeof gdHudAt !== "undefined" && (gdHudAt = 0)');
  snapMesh('600, 33, 27', '20, 1200, 380');
  ok(ev("globalThis.__E['snap-badge'].classList.contains('active')") === true, '拖料吸到旁邊的料：徽章亮起');
  ok(ev("globalThis.__E['edit-dims-hud'].classList.contains('gd-under-badge')") === true, '尺寸條和徽章同一格（選料後 top 80、left 12）→ 尺寸條藏起來（修改前疊在一起）');
  badgeEls({ left: 700, top: 12, right: 990, bottom: 37, width: 290, height: 25 }); ev('typeof gdHudAt !== "undefined" && (gdHudAt = 0)'); snapMesh('600, 33, 27', '20, 1200, 380');
  ok(ev("globalThis.__E['edit-dims-hud'].classList.contains('gd-under-badge')") === false, '尺寸條在右上（沒選料）：不藏');
  ok(/#edit-dims-hud\.gd-under-badge\{visibility:hidden!important\}/.test(html), 'CSS：藏起來＝visibility:hidden（位置不動，徽章熄了就回來）');
  unstubEls(); ev('delete editCanvasWrap.getBoundingClientRect');
});

/* ---------- 2 斜視角選料後面板沒讓開 ---------- */
sc('2a 【中】選取的料在中間、左右上下都放不下整個面板 → 自動收成小條，小條不蓋料（修改前退回「蓋住也放」）', () => {
  setupRoom([wd('a', '橫撐 A', 600, [0, 1300, 0])], [{ id: 'g', axis: 'x', v: 0 }]); A.selectedObjs = [{ kind: 'wood', id: 'a' }];
  const SR = { l: 150, t: 120, r: 560, b: 600 }, G = [180, 200, 407];
  layout({ W: [1000, 700], G, pal: [14, 120, 82, 400], insp: [700, 0, 300, 700], sel: SR });
  ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; gdUi.keep = false; syncGuide(true)'); ev('gdUi.natH = 407; gdUi.natW = 318'); ev('globalThis.__gdPlace()');
  const b = pbox(G);
  ok(b.mini === true && ev('gdUi.auto') === true, '放不下又避不開選取的料 → 自動收成小條', b);
  ok(!ovl(b, SR), '面板（或小條）不蓋住選取的料', { b, SR });
  ok(!ovl(b, { l: 700, t: 0, r: 1000, b: 700 }) && !ovl(b, { l: 14, t: 120, r: 96, b: 520 }), '也不蓋屬性卡、工具列', b);
  layout({ W: [1000, 700], G, pal: [14, 120, 82, 400], insp: [700, 0, 300, 700], sel: { l: 450, t: 300, r: 560, b: 420 } }); ev('globalThis.__gdPlace()');
  const b2 = pbox(G); ok(b2.mini === false && !ovl(b2, { l: 450, t: 300, r: 560, b: 420 }), '料小、旁邊放得下：自動展開，放在料旁邊', b2);
  unlayout();
});
sc('2b 【中】轉視角停下（相機 change 停 0.25 秒）→ 重擺面板（修改前只在放開滑鼠的瞬間擺一次）', async () => {
  setupRoom([wd('a', '橫撐 A', 600, [0, 1300, 0])]); A.selectedObjs = [{ kind: 'wood', id: 'a' }];
  ev('guideOpen = true; syncGuide(true); globalThis.__pn = 0; globalThis.__gps = gdPlaceSoon; gdPlaceSoon = () => { globalThis.__pn++; }');
  ev("for (let i = 0; i < 5; i++) editOrbit.dispatchEvent({ type: 'change' })"); const n0 = ev('globalThis.__pn');
  await new Promise(r => setTimeout(r, 450)); const n1 = ev('globalThis.__pn');
  ok(n0 === 0 && n1 === 1, `轉動中不擺、停下後擺一次（${n0} → ${n1}）`, [n0, n1]);
  ev('gdPlaceSoon = globalThis.__gps; guideOpen = false; syncGuide(true)');
});
sc('2c 【中】電腦版建線後：面板蓋到剛建的線就讓開（上視圖）', () => {
  setupRoom(); A.selectedObjs = []; topView(); const Wd = [800, 800]; /* 假 DOM 的 editRenderer.domElement 每次都是新的 800×800 元素，畫布框也用 800×800 才對得起來 */
  const LR = proj([[-1200, 0, -1500], [-1200, 0, 1500], [-1200, 2600, -1500], [-1200, 2600, 1500]], Wd);
  ok(LR.r - LR.l < 90 && LR.b - LR.t > 150, '上視圖：X = -1200 的線在畫面上是一條直的', LR);
  const G = [Math.round(LR.l - 120), Math.round(LR.t + 20), 300];
  layout({ W: Wd, G, pal: [14, 120, 82, 400] }); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; syncGuide(true)'); ev('gdUi.natH = 300; gdUi.natW = 318');
  ok(ovl({ l: G[0], t: G[1], r: G[0] + 318, b: G[1] + 300 }, LR), '面板原位會蓋到線（測試前提）');
  ev("gdAdd('x', -1200)"); const b = pbox(G);
  ok(!ovl(b, LR), '新增後面板讓開剛建的線（修改前原地不動、蓋住線）', { b, LR });
  sel(cur().assemblyItems[0] || { instanceId: 'none' }); ok(!NEW || ev('gdUi.newId') === '', '選別的東西後不再避這條線');
  unlayout(); resetCam();
});

/* ---------- 3 手機：參考線小條＋基準面小條 ---------- */
const mq = (on) => ev(`Object.defineProperty(PHONE_MQ, 'matches', { value: ${on}, configurable: true, writable: true })`);
sc('3a 【中】手機：參考線小條開著時開基準面 → 參考線小條還在（修改前整個關掉）；完整面板照舊關掉（一次只開一個面板）', () => {
  setupRoom([wd('a', '橫撐 A', 600, [0, 1300, 0])], [{ id: 'g', axis: 'x', v: 0 }]); sel(cur().assemblyItems[0]); mq(true);
  ev('guideOpen = true; gdUi.min = true; syncGuide(true)'); ev('dtStart()');
  ok(ev('DT.on') === true && ev('guideOpen') === true && ev('gdMinNow()') === true, '基準面開了，參考線小條還在', [ev('DT.on'), ev('guideOpen')]);
  ev('dtEnd()'); ev('guideOpen = true; gdUi.min = false; syncGuide(true)'); ev('dtStart()');
  ok(ev('DT.on') === true && ev('guideOpen') === false, '參考線是完整面板時：開基準面照舊先收掉參考線（119D）', ev('guideOpen'));
  ev('dtEnd()'); mq(false); ev('gdUi.min = false; guideOpen = false; syncGuide(true)');
});
sc('3b 【中】手機：兩條小條上下排開；模式膠囊放在兩條上面照常顯示', () => {
  ok(NEW && ev('gdChipB(700, 700, [{ top: 600, bottom: 640 }, { top: 554, bottom: 594 }])') === 152, '膠囊底邊 = 700 − 554 + 6（在上面那條的上面）');
  ok(NEW && ev('gdChipB(700, 700, [])') === 58, '沒有小條：照原本 58px');
  ok(NEW && ev('gdChipB(700, 700, [{ top: 60, bottom: 100 }])') === 58, '在畫面上半部的小條（從牆量打距離時）不算');
  setupRoom([], [{ id: 'g', axis: 'x', v: 0 }]); mq(true);
  ev(`globalThis.__st = {}; guidePanel.style.setProperty = (k, v) => { globalThis.__st[k] = v; }; guidePanel.style.removeProperty = (k) => { delete globalThis.__st[k]; };
    editCanvasWrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 390, bottom: 700, width: 390, height: 700 }); datumPanel.getBoundingClientRect = () => ({ left: 14, top: 600, right: 376, bottom: 640, width: 362, height: 40 }); datumPanel.style.display = 'flex'; guidePanel.contains = () => false; globalThis.__dt = { min: DT.min, sub: DT.sub, draft: DT.draft, on: DT.on }; DT.on = true; DT.min = true; DT.sub = 'idle'; DT.draft = null;
    guidePanel.getBoundingClientRect = () => ({ left: 14, top: 554, right: 376, bottom: 594, width: 362, height: 40 });`);
  stubEls({ 'mode-chip': `{ style: { _v: {}, setProperty(k, v) { this._v[k] = v; }, removeProperty(k) { delete this._v[k]; } } }` });
  ev('guideOpen = true; gdUi.min = true; syncGuide(true); globalThis.__gdPlace()');
  ok(ev("globalThis.__st['--gd-b']") === '106px', '參考線小條排在基準面小條上面（119T 原設計）', ev('globalThis.__st'));
  ok(ev("globalThis.__E['mode-chip'].style._v['--mc-b']") === '152px', '膠囊移到兩條小條上面（--mc-b = 152px）', ev("globalThis.__E['mode-chip'].style._v"));
  ok(/body\.phone-ui #mode-chip\{bottom:var\(--mc-b,58px\)!important\}/.test(html), 'CSS：手機膠囊的底邊照 --mc-b');
  ok(/body\.phone-ui:not\(\.tb-on\):has\(#datum-panel\.dt-min\[style\*="flex"\]\):has\(#guide-panel\[style\*="flex"\]\) #mode-chip\[style\*="flex"\]:not\(\[data-kind=select\]\)\{display:flex!important\}/.test(html), 'CSS：兩條都在時膠囊照常顯示（只有基準面小條時照 119Q 藏）');
  unstubEls(); ev(`datumPanel.style.display = 'none'; Object.assign(DT, globalThis.__dt); delete guidePanel.contains; delete guidePanel.getBoundingClientRect; delete editCanvasWrap.getBoundingClientRect; delete datumPanel.getBoundingClientRect; delete guidePanel.style.setProperty; delete guidePanel.style.removeProperty; gdUi.min = false; guideOpen = false; syncGuide(true)`); mq(false);
});

/* ---------- 4 從牆量等點牆時 ---------- */
sc('4a 【中】電腦版按「從牆量」：面板收成一條小條（說明＋取消）；點到牆後展開顯示「離左牆 [ ] mm」', () => {
  setupRoom(); mq(false); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; syncGuide(true); gdPickStart()');
  const h = ev('guidePanel.innerHTML');
  ok(ev('GP.stage') === 'pick' && ev('gdMinNow()') === true, '等點牆：收成小條（修改前是完整面板，蓋住左牆）');
  ok(h.includes('<b>從牆量：</b><span class="row-sub">點左、右、前、後牆朝室內的那一面 · Esc 取消</span>') && /data-gd="pickx"[^>]*>取消</.test(h) && !/id="gd-v"/.test(h), '小條：「從牆量：點左、右、前、後牆朝室內的那一面 · Esc 取消」＋取消鈕', h.slice(0, 500));
  ev(`globalThis.__R = ${ray('0,1500,0', '-1800,1500,0')}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`); ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })");
  const h2 = ev('guidePanel.innerHTML');
  ok(ev('GP.stage') === 'dist' && ev('gdMinNow()') === false && /id="gd-d"/.test(h2) && /離左牆/.test(h2), '點到左牆：展開，出現「離左牆 [ ] mm」', h2.slice(0, 300));
  ev('cpRay = globalThis.__cp; gdPickOff(true); guideOpen = false; syncGuide(true)');
  setupRoom(); ev('guideOpen = true; syncGuide(true); gdPickStart()'); ev(`globalThis.__R = ${ray('0,5000,0', '0,0,0')}; globalThis.__cp = cpRay; cpRay = () => { raycaster.ray.copy(globalThis.__R); }`);
  ev("editTap({ clientX: 10, clientY: 10, button: 0, pointerType: 'mouse' })"); const h3 = ev('guidePanel.innerHTML');
  ok(/class="gd-err"[^>]*>沒有點到牆/.test(h3) && ev('gdMinNow()') === true, '點錯：小條裡寫紅字說明', h3.slice(0, 400));
  ev('cpRay = globalThis.__cp; gdPickOff(true); guideOpen = false; syncGuide(true)');
});
sc('4b 【中】上視圖等點牆：小條不蓋住牆（修改前完整面板蓋住左牆）', () => {
  setupRoom(); A.selectedObjs = []; topView(); const Wd = [800, 800]; /* 假 DOM 的 editRenderer.domElement 每次都是新的 800×800 元素，畫布框也用 800×800 才對得起來 */
  const walls = cur().site.filter(x => /牆/.test(x.name)).map(x => { const pts = []; for (let i = 0; i < 8; i++) pts.push([0, 1, 2].map(k => x.pos[k] + ((i >> k) & 1 ? 0.5 : -0.5) * x.size[k])); return { n: x.name, r: proj(pts, Wd) }; });
  const LW = walls.find(w => /左牆/.test(w.n)).r, G = [Math.round(LW.l - 60), Math.round((LW.t + LW.b) / 2 - 60), 320];
  layout({ W: Wd, G, pal: [14, 120, 82, 400] }); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; syncGuide(true)'); ev('gdUi.natH = 320; gdUi.natW = 318');
  ok(ovl({ l: G[0], t: G[1], r: G[0] + 318, b: G[1] + 320 }, LW), '面板原位會蓋到左牆（測試前提）');
  ev('gdPickStart()');   ev('gdPickStart()'); const b = pbox(G), hit = walls.filter(w => ovl(b, w.r)).map(w => w.n);
  ok(b.mini === true && !hit.length, '小條不蓋任何一面牆', { b, hit });
  ok(!ovl(b, { l: 14, t: 120, r: 96, b: 520 }), '也不蓋工具列', b);
  unlayout(); resetCam();
});

/* ---------- 5 按住 Alt 拖料 ---------- */
sc('5 【低】拖料按住 Alt：徽章寫「Alt：不擋牆、不吸牆和參考線」（吸到料時後面加吸附說明）', () => {
  setupRoom([wd('n', '旁邊的料', 600, [0, 1200, 400])]); badgeEls({ left: 700, top: 12, right: 990, bottom: 37, width: 290, height: 25 });
  const T = () => ev("globalThis.__E['snap-badge-t'].textContent"), on = () => ev("globalThis.__E['snap-badge'].classList.contains('active')");
  ev('transformControls.dragging = true; wAlt = true');
  const c = snapMesh('600, 33, 27', '20, 1200, 380'); ok(near(c.min[0], -300), 'Alt：料貼料照吸（測試前提）', c.min);
  ok(T() === 'Alt：不擋牆、不吸牆和參考線 · 已磁吸對齊表面' && on(), '吸到料：「Alt：不擋牆、不吸牆和參考線 · 已磁吸對齊表面」（修改前只寫「已磁吸對齊表面」）', T());
  ok(ev("globalThis.__E['snap-badge'].classList.contains('gd-alt')") === true, '徽章換顏色（gd-alt）');
  ev("globalThis.__E['snap-badge'].classList.remove('active'); globalThis.__E['snap-badge-t'].textContent = ''");
  snapMesh('600, 33, 27', '1000, 1700, -600'); ok(T() === 'Alt：不擋牆、不吸牆和參考線' && on(), '什麼都沒吸到：徽章照樣亮、寫 Alt 的作用', T());
  ev('wAlt = false'); snapMesh('600, 33, 27', '20, 1200, 380');
  ok(T() === '已磁吸對齊表面' && ev("globalThis.__E['snap-badge'].classList.contains('gd-alt')") === false, '放開 Alt：照原本「已磁吸對齊表面」、顏色恢復', T());
  ev("globalThis.__E['snap-badge'].classList.remove('active'); globalThis.__E['snap-badge-t'].textContent = ''");
  key('Alt', { altKey: true }); ok(T() === 'Alt：不擋牆、不吸牆和參考線' && on(), '拖曳中一按 Alt（還沒移動）就顯示', T());
  key('Alt', { altKey: false }); fire('keyup', { key: 'Alt', altKey: false }); ok(!on(), '放開 Alt：Alt 徽章熄掉');
  ev('transformControls.dragging = false; wAlt = false'); ev("globalThis.__E['snap-badge'].classList.remove('active')"); key('Alt', { altKey: true }); ok(!on(), '沒在拖：按 Alt 不顯示'); ev('wAlt = false');
  unstubEls();
});

/* ---------- 6 模數連動的頭尾橫撐：W → 打 400 → Enter ---------- */
const mkFrame = () => { newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); M.historyMap.clear(); toasts.length = 0; return cur(); };
sc('6 【低】頭尾橫撐：選它 → W → 直接打 400 → Enter：跳 mrStuckMsg 的說明，不動、不記復原', () => {
  const it = mkFrame(), r = it.modRules.find(r => (r.rails || []).length), p = it.assemblyItems.find(q => q.instanceId === r.first), n0 = it.assemblyItems.length, j0 = J(it);
  sel(p); toasts.length = 0; ['w', '4', '0', '0', 'Enter'].forEach(k => key(k));
  ok(toasts.some(t => /頭尾橫撐/.test(t) && /拉伸/.test(t)), '提示：頭尾橫撐跟著主料兩端，用「拉伸」改主料長度（修改前沒反應）', toasts);
  ok(cur().assemblyItems.length === n0 && J(cur()) === j0 && undoLen() === 0, '不動、不重排、不記復原');
  toasts.length = 0; ['4', '0', '0'].forEach(k => key(k)); fire('pointerdown', { buttons: 1 }); key('Enter'); ok(!toasts.length, '打了數字又點畫面 → Enter 不提示', toasts);
  toasts.length = 0; key('Enter'); ok(!toasts.length, '沒打數字只按 Enter：不提示', toasts);
  const free = { ...JSON.parse(J(p)), instanceId: 'free7', name: '自由角材', pos: [p.pos[0] + 300, p.pos[1] - 400, p.pos[2]] }; cur().assemblyItems.push(free); save(); M.historyMap.clear();
  sel(cur().assemblyItems.find(q => q.instanceId === 'free7')); toasts.length = 0; ['w', '4', '0', '0', 'Enter'].forEach(k => key(k)); ok(!toasts.length, '一般的料：不多跳提示', toasts);
});

/* ---------- 7 標籤疊在一起 ---------- */
const lbl = () => ev(`(() => { editScene.updateMatrixWorld(true); editCamera.updateMatrixWorld(true); const rc = editRenderer.domElement.getBoundingClientRect(), q = new THREE.Vector3(); return editContentGroup.children.filter(c => c.isSprite && c.userData.gdK === 'label').map(sp => { q.copy(sp.position).project(editCamera); const x = (q.x + 1) / 2 * rc.width, y = (1 - q.y) / 2 * rc.height, w = GD_LBL_PX * (sp.userData.asp || 3), h = GD_LBL_PX; return { id: sp.userData.guide, vis: sp.visible !== false, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }; }); })()`);
const pairs = (L) => { let n = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (ovl(L[i], L[j])) n++; return n; };
sc('7 【低】20 條線標籤疊在一起：疊到的先不畫；吸附中／亮起的那條優先；效能', () => {
  ok(NEW && J([...ev('gdLblPick([{ ok: true, l: 0, r: 100, t: 0, b: 20, pri: 0 }, { ok: true, l: 50, r: 150, t: 5, b: 25, pri: 0 }, { ok: true, l: 200, r: 300, t: 0, b: 20, pri: 0 }])')]) === J([0, 2]), '判斷：第 2 個和第 1 個疊到 → 不畫');
  ok(NEW && J([...ev('gdLblPick([{ ok: true, l: 0, r: 100, t: 0, b: 20, pri: 0 }, { ok: true, l: 50, r: 150, t: 5, b: 25, pri: 2 }])')]) === J([1]), '判斷：吸附中的那條優先');
  const G = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, axis: 'x', v: -1700 + i * 170 }));
  setupRoom([], G); resetCam(); ev('gdLabelFit()'); const L = lbl(), V = L.filter(x => x.vis);
  ok(L.length === 20, '20 個標籤', L.length);
  ok(pairs(V) === 0 && V.length < 20 && V.length >= 2, `畫出來的 ${V.length} 個不互相重疊（修改前 20 個全畫、${pairs(L)} 對疊在一起）`, { vis: V.length, ovl: pairs(V) });
  ev("gdHiSet(['g7'], 5000)"); const L2 = lbl(); ok(L2.find(x => x.id === 'g7').vis === true && pairs(L2.filter(x => x.vis)) === 0, '吸附中（亮起）的 g7 一定畫出來，其他讓它');
  ev('gdHiSet(null)');
  setupRoom([], [{ id: 'a', axis: 'x', v: -1500 }, { id: 'b', axis: 'x', v: 0 }, { id: 'c', axis: 'x', v: 1500 }]); resetCam(); ev('gdLabelFit()'); ok(lbl().every(x => x.vis), '分得開的線：全部畫');
  setupRoom([], G); resetCam(); const t0 = performance.now(); for (let i = 0; i < 50; i++) ev('gdLabelFit()'); const per = (performance.now() - t0) / 50;
  ok(per < 4, `20 條：每次調整標籤 ${per.toFixed(2)} ms（< 4 ms）`, per);
  const t1 = performance.now(); for (let i = 0; i < 5; i++) M.renderAll(false); const rper = (performance.now() - t1) / 5; console.log(`  （參考）20 條線 renderAll 每次 ${rper.toFixed(1)} ms`);
});

for (const [name, f] of scs) { const f0 = F; try { await f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } console.log(`${F > f0 ? '✗' : '✓'} ${name}${F > f0 ? `（${F - f0} 項未過）` : ''}`); }
console.log(`tW pass ${P} fail ${F}`);
process.exit(0);
