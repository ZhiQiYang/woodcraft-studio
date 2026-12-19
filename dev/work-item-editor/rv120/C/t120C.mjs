// 120C 測試：使用者決定 🔒「拖單軸箭頭只吸那一軸」（平面把手兩軸、中心自由移動三軸照舊）
// 用法（工具箱資料夾，先 . ./env.sh）：node rv120/C/t120C.mjs（MOD 預設 mod87.mjs）
// 修改前：MOD=rv120/C/preC.mjs node rv120/C/t120C.mjs（單軸、平面兩項要失敗）
// 整支模組跑在 rv119/T/hT.mjs（假 DOM＋本機 three 0.186）；瀏覽器（three 0.160、390×844 觸控、1920×959 滑鼠）另驗：br/v120C.cjs。
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M, newItem, save } = H, ev = (s) => M.ev(s);
const scs = []; const sc = (name, f) => scs.push([name, f]);
const wd = (id, pos) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name: '角材', w: 27, h: 33, length: 600, pos, rot: [0, 0, 0], color: '#e09f3e' });
/* a 選取中、掛把手；b 擺在 a 的 +X 側（X 向只差 gap mm、高 120 mm，Y 向不在吸附範圍）；a 底面離地 lift mm */
const setup = (gap, lift) => {
  newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }], assemblyItems: [wd('a', [0, 13.5, 0]), wd('b', [2000, 13.5, 0])] }); save();
  ev(`appState.magneticSnap = true; appState.viewMode = 'edit'; appState.editStep = 3; appState.assemblyTool = 'translate'; appState.selectedObjs = [{ kind: 'wood', id: 'a' }]; renderAll(false); buildEditScene(false);`);
  ev(`(() => { const ms = (id) => editContentGroup.children.find(c => c.userData?.id === id), a = ms('a'), b = ms('b'); a.updateMatrixWorld(true); const A = new THREE.Box3().setFromObject(a); a.position.y += ${lift} - A.min.y; a.updateMatrixWorld(true); const A2 = new THREE.Box3().setFromObject(a); b.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(b); b.position.x += (A2.max.x + ${gap}) - B.min.x; b.position.y = a.position.y + 120; b.updateMatrixWorld(true); window.__a = a; return 1; })()`);
  M.historyMap.clear();
};
const drag = (axis) => JSON.parse(ev(`(() => { const a = window.__a, tc = transformControls; if (tc.object !== a) tc.attach(a); const p0 = a.position.clone(); tc.axis = ${axis === null ? 'null' : `'${axis}'`}; tc.dragging = true; try { applyMagneticSnapping(a); } finally { tc.dragging = false; tc.axis = null; } const d = a.position.clone().sub(p0); a.position.copy(p0); a.updateMatrixWorld(true); return JSON.stringify([d.x, d.y, d.z].map(v => Math.round(v * 10) / 10)); })()`));

sc('對照：中心自由移動（XYZ）三軸都吸 → X 被吸過去、Y 吸到地面', () => {
  setup(4, 3); const d = drag('XYZ'); ok(Math.abs(d[0] - 4) < 0.6, 'X 吸到旁邊那支（+4）', d); ok(Math.abs(d[1] + 3) < 0.6, 'Y 吸到地面（-3）', d);
});
sc('🔒 拖綠箭頭（Y）：只吸 Y，不往旁邊吸', () => {
  setup(4, 3); const d = drag('Y'); ok(d[0] === 0 && d[2] === 0, 'X、Z 不動', d); ok(Math.abs(d[1] + 3) < 0.6, 'Y 照樣吸地面（-3）', d);
});
sc('🔒 拖紅箭頭（X）：只吸 X，不吸到地面', () => {
  setup(4, 3); const d = drag('X'); ok(Math.abs(d[0] - 4) < 0.6, 'X 吸到旁邊那支（+4）', d); ok(d[1] === 0 && d[2] === 0, 'Y、Z 不動（不被吸到地面）', d);
});
sc('🔒 拖平面把手（XZ）：只吸 X、Z', () => {
  setup(4, 3); const d = drag('XZ'); ok(Math.abs(d[0] - 4) < 0.6, 'X 吸到旁邊那支', d); ok(d[1] === 0, 'Y 不動', d);
});
sc('不是把手拖曳（直接拖料身／放料預覽）照舊三軸', () => {
  setup(4, 3); const d = JSON.parse(ev(`(() => { const a = window.__a, p0 = a.position.clone(); transformControls.axis = 'Y'; transformControls.dragging = false; applyMagneticSnapping(a); transformControls.axis = null; const d = a.position.clone().sub(p0); a.position.copy(p0); return JSON.stringify([d.x, d.y, d.z].map(v => Math.round(v * 10) / 10)); })()`));
  ok(Math.abs(d[0] - 4) < 0.6 && Math.abs(d[1] + 3) < 0.6, 'X、Y 都吸', d);
});

sc('審查補：拖曳中按方向鍵、W、Ctrl＋Z 不理（原本會微調 X、換工具、復原，拖曳卡住）', () => {
  setup(400, 200);
  const key = (k, o = {}) => ev(`(() => { const L = (globalThis.__LS || []).filter(l => l.n === 'window' && l.ty === 'keydown'), cap = L.filter(l => l.o === true || (l.o && l.o.capture)), bub = L.filter(l => !cap.includes(l));
    let stop = false, pd = false; const e = { key: ${JSON.stringify(k)}, ctrlKey: ${!!o.ctrl}, metaKey: false, shiftKey: false, altKey: false, target: { tagName: 'BODY' }, preventDefault() { pd = true; }, stopPropagation() { stop = true; }, stopImmediatePropagation() { stop = true; } };
    for (const l of [...cap, ...bub]) { try { l.fn(e); } catch (err) { } if (stop) break; } return JSON.stringify({ stop, pd }); })()`);
  const pos = () => ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos))`), tool = () => ev('appState.assemblyTool');
  ev(`transformControls.attach(window.__a); transformControls.axis = 'Y'; transformControls.dragging = true;`);
  const p0 = pos(); let r = JSON.parse(key('ArrowLeft')); ok(r.stop && r.pd && pos() === p0, '拖曳中 ← 不動料', [r, p0, pos()]);
  r = JSON.parse(key('w')); ok(r.stop && tool() === 'translate', '拖曳中 W 不換工具', r);
  r = JSON.parse(key('e')); ok(r.stop && tool() === 'translate', '拖曳中 E 不換成旋轉', [r, tool()]);
  r = JSON.parse(key('z', { ctrl: true })); ok(r.stop && pos() === p0, '拖曳中 Ctrl＋Z 不理', r);
  ev(`transformControls.dragging = false; transformControls.axis = null;`);
  r = JSON.parse(key('ArrowLeft')); ok(pos() !== p0, '沒在拖：← 照常微調', [r, p0, pos()]);
});
for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { F++; console.log('  ✗ 例外', e.message); } console.log((F === f0 ? '✓ ' : '✗ ') + name); }
console.log(`t120C pass ${P} fail ${F}`);
process.exit(0);
