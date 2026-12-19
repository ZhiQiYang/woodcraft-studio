// 119L 測試：瀏覽器驗收修正（轉視角接手、真實右鍵順序、即時重算降級門檻、模數橫撐對調、gizmo 拖曳中快捷鍵、手機亮點與長度、雷射位置欄寬）
// 用 rv119/L/hL.mjs（= rv117/int/h.mjs 加上記錄 addEventListener，可以照真實順序呼叫監聽器）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/L/t119L.mjs
// 修前對照：MOD=rv119/L/preL.mjs HTML=rv119/L/preL.html node rv119/L/t119L.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const J = (o) => JSON.stringify(o);
const H = await import(process.env.KIT_FILE + SP + 'rv119/L/hL.mjs');
const { M, A, newItem, save, cur, toasts, room, STK, ceil, W: WR } = H, ev = (s) => M.ev(s), DT = ev('DT');
const LS = globalThis.__LS || [];
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const undoLen = () => M.getHistory(cur().id).undo.length;
const has = (n) => ev(`typeof ${n}`) !== 'undefined';
const wd = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const cam = ev('editCamera'), W = 800, Hh = 800;
ev('editRenderer.domElement = editRenderer.domElement'); const CV = ev('editRenderer.domElement');
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p, pt = 'mouse', x = {}) => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: pt, buttons: 0, button: 0, target: CV, pointerId: 1, ...x }; };
const mv = (e, dx, dy, x = {}) => ({ ...e, clientX: e.clientX + dx, clientY: e.clientY + dy, ...x });
const segOf = (id, f) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f));
const meshOf = (id) => M.editContentGroup.children.find(c => c.userData && c.userData.kind === 'wood' && c.userData.id === id);
const orbit = () => ev('editOrbit.enabled');
const RQ = []; const rafOn = () => { RQ.length = 0; globalThis.requestAnimationFrame = (cb) => { RQ.push(cb); return RQ.length; }; }, rafOff = () => { globalThis.requestAnimationFrame = () => 0; }, rafRun = () => { const L = RQ.splice(0); L.forEach(f => { try { f(performance.now()); } catch (e) { ok(false, 'rAF 回呼例外', String(e)); } }); return L.length; };
/* 這一格重算「花了 ms 毫秒」（假的 performance.now） */
const runMs = (ms) => { const pn = performance.now; let fake = 0; performance.now = () => (fake += ms); try { return rafRun(); } finally { performance.now = pn; } };
const setup = (laser, len2 = 1200) => {
  const it = newItem({ site: [...H.room({ w: 4000, d: 3000 })], assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wd('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wd('p2', '橫料 B', len2, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(900)'); if (laser) ev('dtDraftLaser(true)'); ev('dtCommit()'); return it;
};
const snapP2 = () => { const g = segOf('p2', '+z'); ev('mkSnap')({ k: 'seg', seg: { ...g, f: '+z' }, s: g.s, f: '+z', A: g.A, B: g.B }); };
/* 照名稱／種類／原始碼特徵找真的監聽器 */
const lis = (n, ty, re, cap) => LS.filter(x => x.n === n && x.ty === ty && (!re || re.test(String(x.fn))) && (cap === undefined || !!(x.o === true || (x.o && x.o.capture)) === cap));

/* ================= 1) 轉視角接手（three 0.160 沒有 _onPointerDown） ================= */
const P0 = [-302, 900, -986.5];
sc('偏離線方向：接手轉視角，不靠 _onPointerDown', () => {
  setup(); shot([300, 1300, 500], [0, 900, -1000]); toasts.length = 0; const n0 = (cur().marks || []).length;
  ok(has('EDIT_ORBIT_PD') && typeof ev('EDIT_ORBIT_PD') === 'function', '建 editOrbit 時記下了 OrbitControls 的 pointerdown 監聽');
  if (!has('EDIT_ORBIT_PD')) return;
  ok(ev('EDIT_ORBIT_PD') === ev('editOrbit._onPointerDown'), '（r186）記下的就是 OrbitControls 自己掛的那個監聽');
  ok(lis('renderer.domElement', 'pointerdown').some(x => x.fn === ev('EDIT_ORBIT_PD')), '監聽照常掛在畫布上（攔截只是旁聽）');
  ok(ev("Object.prototype.hasOwnProperty.call(editRenderer.domElement, 'addEventListener')") === false, '建好後畫布的 addEventListener 還原');
  /* 模擬 0.160：沒有 _onPointerDown */
  const o = ev('editOrbit'), orig = o._onPointerDown, pd0 = ev('EDIT_ORBIT_PD'), calls = []; globalThis.__pd0 = pd0; delete o._onPointerDown; globalThis.__spyL = (x) => calls.push(x); ev('EDIT_ORBIT_PD = globalThis.__spyL');
  try {
    ok(typeof o._onPointerDown !== 'function', '（前提）沒有 _onPointerDown');
    const e0 = scr(P0); ev('mkDragDown')(e0); ok(orbit() === false && !!DT.drag, '（前提）按在線上：先停用轉視角');
    const r = ev('mkDragMove')(mv(e0, 2, -40, { buttons: 1 }));
    ok(r === false && !DT.drag && orbit() === true, '往上拖（跟線垂直）：放棄只彈一段、恢復轉視角');
    ok(calls.length === 1 && calls[0].button === 0 && calls[0].pointerType === 'mouse' && near(calls[0].clientY, e0.clientY - 40, 1e-9) && calls[0].pointerId === 1, '這一下就交給 OrbitControls 的 pointerdown（左鍵、目前位置）', calls.map(c => [c.button, c.clientX, c.clientY, c.pointerId]));
    ev('mkDragUp')(mv(e0, 2, -60)); ok((cur().marks || []).length === n0 && toasts.length === 0, '放開：不彈線、不提示', toasts);
  } finally { o._onPointerDown = orig; ev('EDIT_ORBIT_PD = globalThis.__pd0'); }
  ok(ev('EDIT_ORBIT_PD') === pd0, '（還原）');
});
sc('有 _onPointerDown（新版 three）時照舊用它', () => {
  shot([300, 1300, 500], [0, 900, -1000]); const o = ev('editOrbit'), orig = o._onPointerDown, calls = []; o._onPointerDown = (x) => calls.push(x);
  try { const e0 = scr(P0); ev('mkDragDown')(e0); ev('mkDragMove')(mv(e0, 2, -40, { buttons: 1 })); ok(calls.length === 1, '呼叫 _onPointerDown 一次', calls.length); ev('mkDragUp')(mv(e0, 2, -60)); }
  finally { o._onPointerDown = orig; }
});

/* ================= 2) 真實右鍵：pointerdown → pointerup → contextmenu ================= */
const rclick = (p, button = 2) => {
  const e = { ...scr(p), button, buttons: button === 2 ? 2 : 1, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false };
  ev('ctxItems = []');
  lis('window', 'pointerdown', /rDown/).forEach(x => x.fn({ ...e, type: 'pointerdown' }));
  lis('renderer.domElement', 'pointerdown', /editDownXY/).forEach(x => x.fn({ ...e, type: 'pointerdown' }));
  lis('renderer.domElement', 'pointerup', /editTap/).forEach(x => x.fn({ ...e, type: 'pointerup', buttons: 0 }));
  if (button === 2) { lis('window', 'contextmenu', null, true).forEach(x => x.fn({ ...e, type: 'contextmenu', buttons: 0 })); lis('document', 'contextmenu', /objectMenuItems/).forEach(x => x.fn({ ...e, type: 'contextmenu', buttons: 0 })); }
  return ev('ctxItems').filter(x => x && x !== '-').map(x => x.label);
};
sc('真實右鍵順序：料的選單有「清除這支料的墨線」', () => {
  ok(lis('renderer.domElement', 'pointerup', /editTap/).length === 1 && lis('document', 'contextmenu', /objectMenuItems/).length === 1, '（前提）找得到畫布的 pointerup 與文件的 contextmenu 監聽');
  setup(); shot([300, 1300, 500], [0, 900, -1000]); snapP2(); ev('dtEnd()'); A.assemblyTool = 'translate'; A.lockPreviousSteps = false;
  CV.closest = () => null;
  try {
    A.selectedObjs = []; M.renderAll(false);
    let L = rclick([-400, 916, -986.5]);
    ok(L.some(t => /^清除這支料的墨線（1）$/.test(t)) && L.includes('刪除') && J(A.selectedObjs.map(s => s.id)) === '["p2"]', '沒先選：右鍵料 → 物件選單，有「清除這支料的墨線（1）」，選到這支料', { L, sel: A.selectedObjs });
    M.renderAll(false); L = rclick([-400, 916, -986.5]);
    ok(L.some(t => /^清除這支料的墨線（1）$/.test(t)), '先選好再右鍵：一樣有清除項', L);
    A.selectedObjs = [{ kind: 'wood', id: 'p1' }, { kind: 'wood', id: 'p2' }]; M.renderAll(false); L = rclick([-400, 916, -986.5]);
    ok(A.selectedObjs.length === 2 && L.some(t => /^清除這 2 件的墨線（1）$/.test(t)) && L.includes('刪除這 2 個'), '多選時右鍵其中一支：選取保留（放開右鍵不會先改成單選）', { L, sel: A.selectedObjs });
    A.selectedObjs = []; M.renderAll(false); L = rclick([1500, 300, 1400]);
    ok(L.includes('選取這一步的全部物件') && !L.some(t => /清除/.test(t)), '右鍵空白處：背景選單', L);
    /* 左鍵照舊選取 */
    A.selectedObjs = []; M.renderAll(false); rclick([-400, 916, -986.5], 0);
    ok(J(A.selectedObjs.map(s => s.id)) === '["p2"]', '左鍵點料照舊選取', A.selectedObjs);
    A.selectedObjs = []; M.renderAll(false); rclick([0, 1500, 0], 0); ok(J(A.selectedObjs.map(s => s.id)) === '["p1"]', '左鍵點另一支照舊選取', A.selectedObjs);
  } finally { delete CV.closest; A.selectedObjs = []; ev('ctxItems = []'); }
});

/* ================= 3) 即時重算的降級門檻 ================= */
sc('拖曳即時重算：偶爾超過 16ms 不降級；連續 3 次 >45ms 或單次 >150ms 才降級；提示同一工項只一次', () => {
  setup(true); shot([300, 1300, 500], [0, 900, -1000]); ev('dtEnd()'); M.renderAll(false); rafOn(); toasts.length = 0;
  const xa = () => Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0 = xa(), m2 = meshOf('p2'), slowN = () => toasts.filter(t => /料很多.*放開後再更新/.test(t)).length;
  const step = (dx, ms) => { m2.position.x += dx; ev('dtDragLive()'); runMs(ms); return DT.lslow; };
  let bad = 0; for (let i = 1; i <= 5; i++) if (step(20, [14, 30, 43, 28, 40][i - 1])) bad++;
  ok(bad === 0 && near(xa(), x0 + 100, 1e-6) && slowN() === 0, '每次 14～43ms：照樣即時跟著動，不降級', { bad, x: xa(), x0, toasts });
  ok(step(20, 60) === false && step(20, 60) === false, '連續 2 次 60ms：還不降級');
  ok(step(20, 60) === true && near(xa(), x0, 1e-6) && slowN() === 1, '第 3 次：降級，線畫回拖之前的位置，跳一次提示', { x: xa(), x0, toasts });
  ev('dtDragDone()'); m2.position.x -= 160; ok(DT.lslow === false, '放開：解除降級');
  ok(step(10, 60) === false && step(10, 60) === false && step(10, 60) === true && slowN() === 1, '同一個工項再拖一次又降級：不再跳提示', toasts);
  ev('dtDragDone()'); m2.position.x -= 30;
  ok(step(10, 60) === false && step(10, 30) === false && step(10, 60) === false && step(10, 60) === false && step(10, 60) === true, '中間有一次夠快：重新計算連續次數');
  ev('dtDragDone()'); m2.position.x -= 50;
  ok(step(10, 200) === true, '單次 200ms：馬上降級', DT.lms);
  ev('dtDragDone()'); m2.position.x -= 10; M.renderAll(false);
  /* 換一個工項：提示重新說一次 */
  setup(true); ev('dtEnd()'); M.renderAll(false); toasts.length = 0; const m3 = meshOf('p2'); m3.position.x += 50; ev('dtDragLive()'); runMs(200);
  ok(DT.lslow === true && toasts.filter(t => /料很多.*放開後再更新/.test(t)).length === 1, '別的工項第一次降級：照樣提示', toasts);
  ev('dtDragDone()'); m3.position.x -= 50; M.renderAll(false); rafOff();
});
sc('雷射點預覽：一次 31ms 照樣預覽；連續太慢才降級（提示一次）', () => {
  const d = cur().datums[0]; shot([0, 3200, 2600], [0, 0, 0]); ev('dtStart()'); ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`); rafOn(); toasts.length = 0;
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([1200, 0, 700]))); runMs(31);
  ok(DT.lslow === false && !!DT.hlo && near(DT.hlo[0], 1200, 2), '31ms：不降級，照樣預覽', { lslow: DT.lslow, hlo: DT.hlo });
  for (const p of [[800, 0, 500], [600, 0, 400], [400, 0, 300]]) { ev('dtLiveReq')(() => ev('dtLzHover')(scr(p))); runMs(80); }
  ok(DT.lslow === true && !DT.hlo && toasts.filter(t => /料很多.*點一下就放在那裡/.test(t)).length === 1, '連續 3 次 80ms：降級、預覽清掉、提示一次', toasts);
  ev('dtEnd()'); ev('dtStart()'); ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`);
  for (const p of [[800, 0, 500], [600, 0, 400], [400, 0, 300]]) { ev('dtLiveReq')(() => ev('dtLzHover')(scr(p))); runMs(80); }
  ok(DT.lslow === true && toasts.filter(t => /料很多.*點一下就放在那裡/.test(t)).length === 1, '同一個工項再放一次又太慢：不再重複提示', toasts);
  ev('dtEnd()'); rafOff();
});

/* ================= 4) 模數連動的橫撐拖過隔壁：不對調 ================= */
const mkFrame = () => { newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); M.historyMap.clear(); toasts.length = 0; return cur(); };
const byId = (it, id) => it.assemblyItems.find(p => p.instanceId === id);
const pick = (p) => { ev('dtEnd()'); A.viewMode = 'edit'; A.editStep = 3; A.assemblyTool = 'translate'; A.activeSubStepId = p.stepId; A.selectedObjs = [WR(p)]; M.buildEditScene(false); M.historyMap.clear(); ev('updateUndoButtons()'); toasts.length = 0; };
const frameMid = () => { const it = mkFrame(), r = it.modRules.find(r => (r.mids || []).length > 2), mid = byId(it, r.mids[1]), nb = byId(it, r.mids[0]), ax = [0, 1, 2].reduce((a, k) => Math.abs(nb.pos[k] - mid.pos[k]) > Math.abs(nb.pos[a] - mid.pos[a]) ? k : a, 0); return { it, r, mid, nb, ax, d: nb.pos[ax] - mid.pos[ax] }; };
const swapOk = (tag, before, id, p0) => {
  const it = cur(), fx = J(it.fasteners.map(f => [f.id, f.pos]));
  ok(J(it) === before && J(byId(it, id).pos) === J(p0), `${tag}：整個退回動作前（不跟隔壁對調，固定點也沒動）`, { pos: byId(it, id).pos, p0 });
  ok(undoLen() === 0, `${tag}：不留復原紀錄`, M.getHistory(it.id).undo.map(e => e.label));
  ok(/模數連動的橫撐/.test(toasts[toasts.length - 1] || '') && /解除連動/.test(toasts[toasts.length - 1] || ''), `${tag}：跳模數提示`, toasts);
  return fx;
};
sc('模數橫撐 gizmo 拖過隔壁那支', () => {
  const { mid, ax, d } = frameMid(); pick(mid); const before = J(cur()), p0 = [...mid.pos], tc = ev('transformControls');
  ok(tc.object && tc.object.userData.id === mid.instanceId, '（前提）gizmo 掛在橫撐上');
  tc.dragging = true; tc.object.position.setComponent(ax, tc.object.position.getComponent(ax) + d * 1.3); tc.dispatchEvent({ type: 'objectChange' }); tc.dragging = false;
  swapOk('gizmo', before, mid.instanceId, p0);
  const m = meshOf(mid.instanceId); ok(m && near(m.position.getComponent(ax), p0[ax], 0.01), 'gizmo：畫面上的料也回原位', m && m.position.toArray());
  ok(J(A.selectedObjs) === J([WR(mid)]), 'gizmo：選取的還是同一支', A.selectedObjs);
});
sc('模數橫撐 方向鍵推過隔壁那支', () => {
  const { mid, ax, d } = frameMid(); pick(mid); const before = J(cur()), p0 = [...mid.pos];
  M.nudgeSelectedObjects(ax, d * 1.3); ev('commitNudgeSession()'); swapOk('方向鍵', before, mid.instanceId, p0);
});
sc('模數橫撐 直接拖料拖過隔壁那支', () => {
  const { mid, ax, d } = frameMid(); pick(mid); const before = J(cur()), p0 = [...mid.pos], m = meshOf(mid.instanceId); globalThis.__mL = m; globalThis.__idL = mid.instanceId;
  ev(`(() => { const m = globalThis.__mL, d = getObjectData(getCurrentItem(), { kind: 'wood', id: globalThis.__idL }), p0 = m.position.clone(); m.position.setComponent(${ax}, m.position.getComponent(${ax}) + ${d * 1.3}); const x = { r: { kind: 'wood', id: d.instanceId }, d, m, p0: p0.clone(), p00: p0.clone() }; bodyDrag = { ref: x.r, plane: null, lk: 1, q0: null, x: 0, y: 0, on: true, group: [x], main: x, typed: '', copy: false, B: [], boxes: [] }; })()`);
  ev('bodyDragEnd(true)'); swapOk('直接拖料', before, mid.instanceId, p0); ev('bodyDrag = null');
});
sc('模數橫撐 「移動」工具移過隔壁那支', () => {
  const { mid, ax, d } = frameMid(); pick(mid); const before = J(cur()), p0 = [...mid.pos], v = [0, 0, 0]; v[ax] = d * 1.3;
  ev(`cp = { moveOnly: true, refs: [{ kind: 'wood', id: ${J(mid.instanceId)} }], stage: 'move' }`); try { ev(`cpCommit(new THREE.Vector3(${v.join(',')}), 1, false)`); } catch (e) { /* 假 DOM 下 cpEnd 可能不完整 */ }
  swapOk('移動工具', before, mid.instanceId, p0); try { ev('cp = null'); } catch {}
});
sc('模數橫撐 拖不到隔壁（舊行為維持）、解除連動後可以正常移動', () => {
  const { it, r, mid, ax, d } = frameMid(); pick(mid); const before = J(cur()), p0 = [...mid.pos];
  M.nudgeSelectedObjects(ax, d * 0.3); ev('commitNudgeSession()');
  ok(J(cur()) === before && undoLen() === 0 && /模數連動/.test(toasts[toasts.length - 1] || ''), '推一點點：排回原位、不留紀錄、提示（119J 行為）', toasts);
  /* 一般的料：推多遠都照樣移動、留紀錄 */
  const free = JSON.parse(JSON.stringify(mid)); free.instanceId = 'freeL'; free.name = '自由料'; free.pos = [0, 1200, 0]; cur().assemblyItems.push(free); save(); pick(byId(cur(), 'freeL'));
  M.nudgeSelectedObjects(ax, d * 1.3); ev('commitNudgeSession()');
  ok(near(Math.abs(byId(cur(), 'freeL').pos[ax] - [0, 1200, 0][ax]), Math.abs(d * 1.3), 0.11) && undoLen() === 1 && !toasts.some(t => /模數/.test(t)), '一般的料：照常移動、留紀錄、不提示', { pos: byId(cur(), 'freeL').pos, toasts });
});

/* ================= 5) gizmo 拖曳中按鍵 ================= */
sc('gizmo 拖曳中按 3：不切步驟', () => {
  const kd = lis('window', 'keydown', /data-edit-step/); ok(kd.length === 1, '（前提）找得到快捷鍵監聽');
  const { mid } = frameMid(); pick(mid); const tc = ev('transformControls'), q = [], doc = ev('document'); doc.querySelector = (s) => { q.push(s); return null; };
  const key = (k) => { const e = { key: k, target: { tagName: 'BODY', isContentEditable: false }, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }; kd.forEach(x => x.fn(e)); };
  try {
    tc.dragging = true; key('3'); key('0'); key('0'); key('h');
    ok(!q.some(s => /data-edit-step/.test(s)) && A.selectedObjs.length === 1, '拖曳中按 3／0／H：不切步驟、不隱藏', { q, sel: A.selectedObjs });
    tc.dragging = false; q.length = 0; key('3');
    ok(q.some(s => /data-edit-step="3"/.test(s)), '放開後按 3：照常切到步驟 3', q);
  } finally { delete doc.querySelector; }
});

/* ================= 6) 手機「只彈一段」：亮點大小、長度數字 ================= */
sc('只彈一段：起算端亮點在畫面上看得到、長度取到 0.1mm', () => {
  setup(false, 817.5); shot([0, 2200, 4200], [0, 900, -1000]);
  const g = segOf('p2', '+z'), c = { k: 'seg', seg: { ...g, f: '+z' }, s: g.s, f: '+z', A: g.A, B: g.B }, L = Math.hypot(g.B[0] - g.A[0], g.B[1] - g.A[1], g.B[2] - g.A[2]);
  ok(near(L, 817.5, 0.01), '（前提）線長 817.5', L);
  DT.cand = { k: 'seg', c }; let v = ev('mkTb()'); ok(v.html.includes('彈線（長 817.5mm）'), '候選小條：長 817.5mm（不再寫 818）', v.html.slice(0, 120));
  DT.cand = { k: 'seg', c, part: { off: 0, len: 817.5, rev: false } }; v = ev('mkPartTb')(DT.cand);
  ok(v.msg.includes('全長 817.5mm') && v.vals.dtpl === 817.5, '只彈一段的標題：全長 817.5mm，跟長度欄一樣', [v.msg, v.vals]);
  ev('mkPartShow')(DT.cand); const dot = () => ev('dtHiG.children').find(x => x.geometry && x.geometry.type === 'SphereGeometry');
  const d1 = dot(), r1 = d1 && d1.geometry.parameters.radius * d1.scale.x, px = r1 / ev('tlPx')(d1.position.clone());
  ok(d1 && r1 > 12 && near(px, 8, 0.5), `遠看：亮點半徑約 8px（${r1 && r1.toFixed(1)}mm，${px && px.toFixed(2)}px）`, { r1, px });
  shot([0, 1000, -700], [0, 900, -1000]); ev("editOrbit.dispatchEvent({ type: 'change' })");
  const r2 = d1.geometry.parameters.radius * d1.scale.x; ok(r2 < r1 && r2 >= 12, `拉近：亮點跟著變小（${r2.toFixed(1)}mm），最少 12mm`, { r1, r2 });
  DT.cand = null; ev('dtHiShow(null)');
});

/* ================= 7) 雷射位置欄寬（CSS） ================= */
sc('雷射位置數字框不被擠扁', () => {
  const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
  ok(/#datum-panel \.guide-top > input\[data-dt-o\],#datum-panel \.guide-top > input\[data-dt-do\]\{flex:1 1 7\.2em;min-width:7\.2em\}/.test(html) && /#datum-panel \.guide-top:has\(> input\[data-dt-o\]\),#datum-panel \.guide-top:has\(> input\[data-dt-do\]\)\{flex-wrap:wrap\}/.test(html), '數字框至少 7.2em，放不下時換行');
});

console.log(`t119L pass ${P} fail ${F}`);
process.exit(0);
