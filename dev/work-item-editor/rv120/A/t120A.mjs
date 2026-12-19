// 120A 測試：Muse 第十八輪（標籤疊到先換位置、從牆量後面板避開牆到線那段、箭頭尖端算把手）
// 用法（工具箱資料夾，先 . ./env.sh）：node rv120/A/t120A.mjs（MOD 預設 mod87.mjs）
// 修改前：MOD=rv120/A/preA.mjs node rv120/A/t120A.mjs（每一項至少一條失敗）
// 整支模組跑在 rv119/T/hT.mjs（假 DOM＋本機 three 0.186，畫布 800×800）；瀏覽器（three 0.160、1920×959）另驗過。
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M, A, newItem, save, cur, room, toasts } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const NEW = ev('typeof gdGapRect') === 'function';
const scs = []; const sc = (name, f) => scs.push([name, f]);
const ovl = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const wd = (id, name, length, pos) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name, w: 27, h: 33, length, pos, rot: [0, 0, 0], color: '#e09f3e' });
const CUT = () => [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }];
/* 畫布 800×800 */
const R8 = '({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 })';
ev(`editRenderer.domElement.getBoundingClientRect = () => ${R8}; editCanvasWrap.getBoundingClientRect = () => ${R8}; if (transformControls.domElement) transformControls.domElement.getBoundingClientRect = () => ${R8};`);
const LW = '房間・左牆';
const g = (id, d, o = {}) => ({ id, axis: 'x', v: -1800 + d, name: `距左牆 ${d}`, wall: '左牆', d, wid: LW, sg: 1, ...o });
const setupRoom = (guides = [], parts = []) => { const it = newItem({ site: room({ w: 3600, d: 3000, h: 2600 }), cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '骨架' }] }); parts.forEach(p => it.assemblyItems.push(p)); it.guides = guides; save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };
const topView = (h = 9000) => ev(`editCamera.position.set(0, ${h}, 0.01); editCamera.up.set(0, 0, -1); editCamera.lookAt(0, 0, 0); editCamera.updateProjectionMatrix && editCamera.updateProjectionMatrix(); editCamera.updateMatrixWorld(true)`);
const isoView = () => ev('editCamera.up.set(0, 1, 0); editCamera.position.set(4200, 4200, 5200); editCamera.lookAt(0, 800, 0); editCamera.updateMatrixWorld(true)');
const lbl = () => ev(`(() => { editScene.updateMatrixWorld(true); editCamera.updateMatrixWorld(true); const q = new THREE.Vector3(); return editContentGroup.children.filter(c => c.isSprite && c.userData.gdK === 'label').map(sp => { q.copy(sp.position).project(editCamera); const x = (q.x + 1) / 2 * 800, y = (1 - q.y) / 2 * 800, w = GD_LBL_PX * (sp.userData.asp || 3), h = GD_LBL_PX; return { id: sp.userData.guide, vis: sp.visible !== false, home: !sp.userData.home || sp.position.equals(sp.userData.home), l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }; }); })()`);
const pairs = (L) => { let n = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (ovl(L[i], L[j])) n++; return n; };
const inCv = (r) => r.l >= 0 && r.t >= 0 && r.r <= 800 && r.b <= 800;

/* ---------- 1a 標籤 ---------- */
sc('1a 【中】上視圖：距左牆 600／900 靠很近 → 兩個標籤都畫、不疊（修改前 900 被藏）', () => {
  setupRoom([g('a', 600), g('b', 900)]); topView(); ev('gdUi.newId = "b"; gdLabelFit()');
  const L = lbl(), a = L.find(x => x.id === 'a'), b = L.find(x => x.id === 'b');
  ok(a && b, '兩個標籤', L.length);
  ok(b && b.vis, '剛建的「距左牆 900」標籤畫出來', b);
  ok(a && a.vis, '舊的「距左牆 600」也畫出來（換位置，不是藏起來）', a);
  ok(pairs(L.filter(x => x.vis)) === 0, '畫出來的不互相重疊', L);
  ok(NEW && b && b.home, '剛建的線優先留在原本的位置，舊的讓它', b);
  ok(L.filter(x => x.vis).every(inCv), '都在畫布內', L);
  ev('gdUi.newId = ""');
});
sc('1a 【低】等角視圖三條線（600／900／1200）：三個都畫、不疊', () => {
  setupRoom([g('a', 600), g('b', 900), g('c', 1200)]); isoView(); ev('gdLabelFit()');
  const L = lbl(), V = L.filter(x => x.vis);
  ok(V.length === 3, `畫出 ${V.length} 個（要 3 個）`, L);
  ok(pairs(V) === 0, '不互相重疊', V);
});
sc('1a 分得開的兩條、單獨一條：位置不變（沒疊就不動）', () => {
  setupRoom([g('a', 300), g('b', 3300)]); topView(); ev('gdLabelFit()');
  const L = lbl(); ok(L.length === 2 && L.every(x => x.vis && x.home), '兩條都在原處、都畫', L);
  setupRoom([g('a', 600)]); topView(); ev('gdLabelFit()'); const L1 = lbl(); ok(L1.length === 1 && L1[0].vis && L1[0].home, '單獨一條：原處', L1);
});
sc('1a 拉近到原本那個角在畫布外：標籤換到畫布內', () => {
  setupRoom([g('a', 600)]); ev('editCamera.position.set(-1000, 2600, 0.01); editCamera.up.set(0, 0, -1); editCamera.lookAt(-1000, 0, 0); editCamera.updateMatrixWorld(true)'); ev('gdLabelFit()');
  const L = lbl(); ok(L.length === 1 && L[0].vis && inCv(L[0]), '標籤在畫布內看得到', L);
});
sc('1a 20 條線：畫出來的照樣不疊、畫得比修改前多、效能', () => {
  const G = Array.from({ length: 20 }, (_, i) => ({ id: 'g' + i, axis: 'x', v: -1700 + i * 170 }));
  setupRoom(G); ev('editCamera.up.set(0, 1, 0); editCamera.position.set(0, 1500, 6000); editCamera.lookAt(0, 1300, 0); editCamera.updateMatrixWorld(true)'); ev('gdLabelFit()');
  const V = lbl().filter(x => x.vis); ok(pairs(V) === 0, `畫出 ${V.length} 個不互相重疊`, V.length);
  ok(V.length >= 10, `畫出 ${V.length} 個（修改前約 6 個）`, V.length);
  ev("gdHiSet(['g7'], 5000)"); const L2 = lbl(); ok(L2.find(x => x.id === 'g7').vis === true && pairs(L2.filter(x => x.vis)) === 0, '吸附中（亮起）的 g7 一定畫'); ev('gdHiSet(null)');
  const t0 = performance.now(); for (let i = 0; i < 30; i++) ev('gdLabelFit()'); const per = (performance.now() - t0) / 30;
  ok(per < 8, `20 條：每次調整標籤 ${per.toFixed(2)} ms（< 8 ms）`, per);
});
/* ---------- 1b 從牆量剛建的線：面板避開牆到線 ---------- */
sc('1b 【中】上視圖剛從左牆量 900：面板要避開的範圍包含左牆和牆到線那段', () => {
  setupRoom([g('a', 600), g('b', 900)]); topView(); ev('gdUi.newId = "b"');
  const Wd = '({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 })';
  const wallX = ev(`(() => { const q = new THREE.Vector3(-1875, 2600, 0).project(editCamera); return (q.x + 1) / 2 * 800; })()`), lineX = ev(`(() => { const q = new THREE.Vector3(-900, 0, 0).project(editCamera); return (q.x + 1) / 2 * 800; })()`);
  const A = ev(`gdAvoid(${Wd}, null)`), hit = (x) => A.some(r => r.l <= x && x <= r.r);
  ok(hit(lineX), '線本身照舊要避', { A, lineX });
  ok(hit(wallX) && hit((wallX + lineX) / 2), '左牆（牆頂中間）和牆到線中間也要避（修改前只避線）', { A, wallX, lineX });
  ev('gdUi.newId = "a"'); const ra = NEW ? ev(`gdGapRect(${Wd}, "a")`) : null; ok(ra && ra.r < lineX, '600 那條：範圍到 600 的線為止，不包含 900', { ra, lineX });
  ev('gdUi.newId = ""'); ok(ev(`gdAvoid(${Wd}, null)`).length === 0, '沒有剛建的線：不多避');
  setupRoom([{ id: 'z', axis: 'x', v: -900, name: 'X = -900' }]); topView(); ev('gdUi.newId = "z"'); ok(!NEW || ev(`gdGapRect(${Wd}, "z")`) === null, '直接打座標建的線（不是從牆量）：不算牆到線'); ev('gdUi.newId = ""');
  setupRoom([{ id: 'f', axis: 'z', v: 1500 - 700, name: '距前牆 700', wall: '前牆', d: 700, wid: '房間・前牆', sg: -1 }]); topView();
  const rf = NEW ? ev(`gdGapRect(${Wd}, "f")`) : null, fy = (z) => ev(`(() => { const q = new THREE.Vector3(0, 0, ${z}).project(editCamera); return (1 - q.y) / 2 * 800; })()`);
  ok(rf && rf.t <= Math.min(fy(800), fy(1550)) + 9 && rf.b >= Math.max(fy(800), fy(1550)) - 9, '前牆量起（sg=-1）：範圍是線到前牆', { rf, a: fy(800), b: fy(1550) });
});
/* ---------- 2 箭頭尖端 ---------- */
sc('2 【低】多選：按在綠色箭頭尖端或箭頭邊上幾 px（下面剛好是選取的料）→ 歸把手', () => {
  const it = newItem({ cutRequests: CUT(), assemblySteps: [{ id: 's1', title: '骨架' }] }); it.assemblyItems.push(wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 200])); save(); M.renderAll(false);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }]; M.buildEditScene(false);
  ev(`(() => { editCamera.up.set(0, 1, 0); editCamera.position.set(0, 3000, 2500); editCamera.lookAt(0, 1000, 100); editOrbit.target.set(0, 1000, 100); editCamera.updateMatrixWorld(true); editCamera.updateProjectionMatrix(); editContentGroup.updateMatrixWorld(true); transformControls.camera = editCamera; const hp = typeof transformControls.getHelper === 'function' ? transformControls.getHelper() : transformControls; hp.updateMatrixWorld(true); return 1; })()`);
  const cone = JSON.parse(ev(`(() => { const tc = transformControls, gg = tc._gizmo.gizmo[tc.mode]; const out = []; gg.traverse(o => { if (!(o.isMesh && o.name === 'Y' && o.visible && o.geometry.parameters && o.geometry.parameters.radiusTop === 0)) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, P = []; for (let i = 0; i < 8; i++) { const v = new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld).project(editCamera); P.push([(v.x + 1) / 2 * 800, (1 - v.y) / 2 * 800]); } out.push([Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]); }); return JSON.stringify(out); })()`));
  ok(cone.length >= 1, '找得到綠色箭頭（圓錐）', cone);
  const c = cone.sort((x, y) => x[1] - y[1])[0], tip = [(c[0] + c[2]) / 2, c[1] + 1], mid = [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], half = (c[2] - c[0]) / 2;
  const at = (x, y) => ev(`gzHandleAt({ clientX: ${x}, clientY: ${y} })`);
  ok(at(...tip) === true, '尖端那一點：算把手（修改前 3px 內找不到圖形 → 讓給拖料）', { tip, c });
  ok(at(c[2] + 5, c[3] - 2) === true, '圓錐底邊外 5px：算把手（修改前只認 3px）', c);
  ok(at(mid[0] + half + 30, mid[1]) === false, '箭頭外 30px：不算（照舊直接拖料）', { mid, half });
  ok(ev('GZ_HANDLE_OFFS.length') === 25 && ev('Math.max(...GZ_HANDLE_OFFS.map(o => Math.hypot(o[0], o[1])))') <= 9.5, '取樣 25 點、最遠 9px');
  A.selectedObjs = [];
});

for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { F++; console.log('  ✗ 例外', e.message); } console.log((F === f0 ? '✓ ' : '✗ ') + name); }
console.log(`t120A pass ${P} fail ${F}`);
process.exit(0);
