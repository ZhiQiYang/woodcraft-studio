// 119K 測試：審查修正（119H 拖曳只彈一段／選取工具點墨線、119I 雷射預覽與即時重算、119J 打距離移動模數橫撐）
// 用整支模組（rv117/int/h.mjs 假 DOM）跑；用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/K/t119K.mjs
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const J = (o) => JSON.stringify(o);
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts, room, STK, ceil, W: WR } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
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
const slowRun = () => { const pn = performance.now; let fake = 0; performance.now = () => (fake += 200); try { return rafRun(); } finally { performance.now = pn; } };
const setup = (laser, extraSite) => {
  const it = newItem({ site: [...H.room({ w: 4000, d: 3000 }), ...(extraSite || [])], assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wd('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wd('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(900)'); if (laser) ev('dtDraftLaser(true)'); ev('dtCommit()'); return it;
};
/* OrbitControls 接手：換成記錄呼叫（測試環境沒有真的指標事件） */
const orbitSpy = () => { const o = ev('editOrbit'), orig = o._onPointerDown, calls = []; o._onPointerDown = (x) => calls.push(x); return { calls, done: () => { o._onPointerDown = orig; } }; };

/* ================= 119H：拖曳只彈一段 ================= */
const P0 = [-302, 900, -986.5], P1 = [213, 900, -986.5];
sc('拖曳中按 Esc：只取消拖曳、工具不關，放開不彈線', () => {
  setup(); shot([300, 1300, 500], [0, 900, -1000]); toasts.length = 0;
  ok(ev('mkDragDown')(scr(P0)) === true && DT.drag && orbit() === false, '（前提）在交線上按下開始拖曳');
  ev('mkDragMove')(scr(P1, 'mouse', { buttons: 1 }));
  ev('dtEsc()');
  ok(DT.on === true && !DT.drag && orbit() === true && ev('dtHiG.children.length') === 0, 'Esc：拖曳結束、轉視角恢復、亮段清掉，基準面工具還開著', { on: DT.on, drag: !!DT.drag, orbit: orbit() });
  ev('mkDragMove')(scr([250, 900, -986.5], 'mouse', { buttons: 1 })); ev('mkDragUp')(scr([250, 900, -986.5]));
  ok((cur().marks || []).length === 0 && toasts.length === 0 && ev('dtHiG.children.length') === 0, '之後再移動、放開：不彈線、沒有提示', { marks: cur().marks, toasts });
  ok(DT.on === true, 'Esc 只取消拖曳；再按一次 Esc 才關工具'); ev('dtEsc()'); ok(DT.on === false, '第二次 Esc：關工具'); ev('dtStart()'); M.renderAll(false);
});
sc('拖曳中按 L 關工具／換步驟：拖曳一起結束，放開不彈線', () => {
  toasts.length = 0; const n0 = (cur().marks || []).length;
  ev('mkDragDown')(scr([400, 900, -986.5])); ev('mkDragMove')(scr([520, 900, -986.5], 'mouse', { buttons: 1 }));
  ev('dtToggle()'); ok(DT.on === false && !DT.drag && orbit() === true, 'L：工具關掉，拖曳也結束、轉視角恢復');
  ev('mkDragMove')(scr([560, 900, -986.5], 'mouse', { buttons: 1 })); ok(ev('dtHiG.children.length') === 0, '工具關掉後再移動：不畫亮段');
  ev('mkDragUp')(scr([560, 900, -986.5])); ok((cur().marks || []).length === n0 && !toasts.some(t => /彈線/.test(t)), '放開：不彈線', toasts);
  ev('dtStart()'); M.renderAll(false);
  ev('mkDragDown')(scr([400, 900, -986.5])); ev('mkDragMove')(scr([520, 900, -986.5], 'mouse', { buttons: 1 }));
  A.editStep = 2; ev('dtSync()'); ok(DT.on === false && !DT.drag && orbit() === true, '拖曳中換到別的步驟（dtSync）：拖曳結束');
  A.editStep = 3; M.renderAll(false); ev('mkDragUp')(scr([520, 900, -986.5])); ok((cur().marks || []).length === n0, '放開：不彈線');
  ev('dtStart()'); M.renderAll(false);
  /* 拖曳中 DT.sub 變了（例如按了「水平」開始新增）：放開也不彈線 */
  ev('mkDragDown')(scr([400, 900, -986.5])); ev('mkDragMove')(scr([520, 900, -986.5], 'mouse', { buttons: 1 }));
  ev("DT.sub = 'face'"); ev('mkDragUp')(scr([520, 900, -986.5])); ok((cur().marks || []).length === n0 && !DT.drag && orbit() === true, '拖曳中工具換成別的狀態：放開不彈線'); ev('dtCancel()');
});
sc('開始拖曳要按在線的 4px 內；橫著拖＝轉視角', () => {
  shot([300, 1300, 500], [0, 900, -1000]); toasts.length = 0; const n0 = (cur().marks || []).length;
  const e0 = scr(P0);
  ok(ev('mkDragDown')(mv(e0, 0, 6)) === false && !DT.drag && orbit() === true, '離線 6px 按下：不開始拖曳（點一下還是 8px 內都算）');
  ok(ev('dtPick')(mv(e0, 0, 6))?.k === 'seg', '（對照）6px 點一下照樣找得到這條交線');
  ok(ev('mkDragDown')(mv(e0, 0, 3)) === true && !!DT.drag, '離線 3px 按下：開始拖曳'); ev('mkDragEnd()');
  /* 橫著拖（垂直於線） */
  const sp = orbitSpy();
  try {
    ev('mkDragDown')(e0); ok(orbit() === false, '按下：先停用轉視角');
    ok(ev('mkDragMove')(mv(e0, 0, -3, { buttons: 1 })) === true && !!DT.drag, '5px 內：還不判斷');
    const r = ev('mkDragMove')(mv(e0, 2, -40, { buttons: 1 }));
    ok(r === false && !DT.drag && orbit() === true, '往上拖（跟線垂直）：放棄只彈一段、轉視角恢復');
    ok(sp.calls.length === 1 && sp.calls[0].button === 0 && near(sp.calls[0].clientY, e0.clientY - 40, 1e-9) && sp.calls[0].pointerId === 1, '從目前位置接手轉視角（OrbitControls 的 pointerdown，左鍵）', sp.calls.map(c => [c.button, c.clientX, c.clientY, c.pointerId]));
    ev('mkDragUp')(mv(e0, 2, -60)); ok((cur().marks || []).length === n0 && toasts.length === 0, '放開：不彈線、不跳「拖得太短」', toasts);
    /* 斜著拖（45° 以上）：一樣轉視角 */
    sp.calls.length = 0; ev('mkDragDown')(e0); ev('mkDragMove')(mv(e0, 20, -30, { buttons: 1 })); ok(!DT.drag && sp.calls.length === 1, '斜著拖（跟線夾角大於 45°）：轉視角');
    /* 沒有中間的移動就直接在垂直方向放開：不彈線、不提示 */
    sp.calls.length = 0; ev('mkDragDown')(e0); ev('mkDragUp')(mv(e0, 0, -40)); ok((cur().marks || []).length === n0 && toasts.length === 0 && !DT.drag && orbit() === true, '直接在垂直方向放開：不彈線、不提示');
    /* 大致沿著線（約 22°）：照樣只彈一段 */
    const e1 = scr(P1); ev('mkDragDown')(e0); ev('mkDragMove')(mv(e1, 0, -0.4 * Math.abs(e1.clientX - e0.clientX), { buttons: 1 }));
    ok(!!DT.drag && sp.calls.length === 0, '大致沿著線拖：還是只彈一段');
    ev('mkDragMove')(mv(e1, 0, 0, { buttons: 1 })); ev('mkDragUp')(e1);
    const m = cur().marks[cur().marks.length - 1]; ok(cur().marks.length === n0 + 1 && J([m.a[0], m.b[0]].sort((a, b) => a - b)) === '[-300,210]' && lastLabel() === '彈墨線', '放開：只彈拖過的那一段', m);
  } finally { sp.done(); }
});

/* ================= 119H：選取工具下點墨線 ================= */
sc('選取工具：墨線上的固定點照常選得到', () => {
  setup(); shot([300, 1300, 500], [0, 900, -1000]);
  const g = segOf('p2', '+z'); ev('mkSnap')({ k: 'seg', seg: { ...g, f: '+z' }, s: g.s, f: '+z', A: g.A, B: g.B });
  ev('dtEnd()'); A.assemblyTool = 'fastener'; M.renderAll(false);
  ev('editTap')(scr([100, 900, -986.5])); const fx = cur().fasteners[cur().fasteners.length - 1];
  ok(!!fx && near(fx.pos[0], 100, 30), '（前提）在墨線上放了一顆固定點', fx && fx.pos);
  A.assemblyTool = 'translate'; A.selectedObjs = []; M.renderAll(false); ev('ctxItems = []');
  ev('editTap')(scr(fx.pos));
  ok(ev('ctxItems').length === 0 && A.selectedObjs.length === 1 && A.selectedObjs[0].kind === 'fastener' && A.selectedObjs[0].id === fx.id, '點固定點：選到固定點，不開墨線選單', { menu: ev('ctxItems').map(x => x && x.label), sel: A.selectedObjs });
  A.selectedObjs = []; M.renderAll(false); ev('ctxItems = []');
  ev('editTap')(scr([-400, 900, -986.5])); ok(ev('ctxItems').some(x => x && x.label === '刪除這條墨線') && A.selectedObjs.length === 0, '點墨線上沒有固定點的地方：照舊開墨線選單', ev('ctxItems').map(x => x && x.label));
  ev('ctxItems = []'); A.lockPreviousSteps = false;
});
sc('選取工具：細料遠看時，點料身照常選料', () => {
  const tap = (p) => { A.selectedObjs = A.selectedObjs || []; M.renderAll(false); ev('ctxItems = []'); ev('editTap')(scr(p)); return { menu: ev('ctxItems').map(x => x && x.label), sel: A.selectedObjs.map(s => s.id) }; };
  for (const pos of [[300, 1300, 500], [300, 1500, 2500], [0, 1500, 6000]]) {
    shot(pos, [0, 900, -1000]);
    for (const dy of [8, 12]) { A.selectedObjs = []; const r = tap([-400, 900 + dy, -986.5]); ok(r.menu.length === 0 && J(r.sel) === '["p2"]', `相機 ${pos}：點墨線上方 ${dy}mm（33mm 寬的面）→ 選到料、不開選單`, r); }
  }
  shot([300, 1300, 500], [0, 900, -1000]); A.selectedObjs = [];
  let r = tap([-400, 900, -986.5]); ok(r.menu.includes('刪除這條墨線') && r.sel.length === 0, '近看：點在墨線正上方 → 開墨線選單', r);
  shot([300, 1500, 2500], [0, 900, -1000]); A.selectedObjs = [];
  r = tap([-400, 900, -986.5]); ok(r.menu.includes('刪除這條墨線') && r.sel.length === 0, '遠看（3.6m）：正點在墨線上 → 還是開墨線選單', r);
  A.selectedObjs = [];
  r = tap([-400, 908, -986.5]); ok(r.menu.length === 0 && J(r.sel) === '["p2"]', '遠看：點偏 8mm（約 2px）→ 先選到料', r);
  r = tap([-400, 908, -986.5]); ok(r.menu.includes('刪除這條墨線'), '料已經選起來時再點一次：照原本 6px 範圍開墨線選單', r);
  A.selectedObjs = []; M.renderAll(false); ev('ctxItems = []');
});

/* ================= 119I：雷射預覽、即時重算 ================= */
sc('新增雷射：點下去之後滑鼠再移動，畫的、存的都是點的位置', () => {
  setup(); shot([0, 3200, 2600], [0, 0, 0]); rafOn();
  const icon = () => { const g = ev('dtG.children').find(c => c.children && c.children.some(x => x.geometry && x.geometry.type === 'CylinderGeometry')); return g ? [g.position.x, g.position.z].map(Math.round) : null; };
  ev("dtNew('y')"); ev('dtSetField(900)'); ev('dtDraftLaser(true)');
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([-1000, 0, -500]))); rafRun(); ok(J(icon()) === '[-1000,-500]' && DT.hlo, '點之前：滑鼠在哪就預覽在哪', icon());
  ev('dtTap')(scr([-1000, 0, -500])); const o = J(DT.draft.o.map(Math.round));
  ok(o === '[-1000,900,-500]' && !DT.hlo && DT.hlz === 1, '點一下：草稿放好、預覽清掉', o);
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([1000, 0, 500]))); rafRun();
  ok(J(icon()) === '[-1000,-500]' && !DT.hlo && J(DT.draft.o.map(Math.round)) === o, '再移動滑鼠：雷射儀留在點的位置，不再跟著滑鼠', { icon: icon(), hlo: DT.hlo });
  const tb = ev('dtTb()').vals; ok(Math.round(tb.dto0) === -1000 && Math.round(tb.dto1) === -500, '小條數值跟畫的位置一致', tb);
  ev('dtTap')(scr([500, 0, 300])); ok(J(DT.draft.o.map(Math.round)) === '[500,900,300]' && J(icon()) === '[500,300]', '再點別處：改放到新的位置');
  ev('dtCommit()'); const d = cur().datums[cur().datums.length - 1]; ok(J(d.o.map(Math.round)) === '[500,900,300]' && !DT.hlz, '存下的位置＝畫面上的位置，狀態清掉', d.o);
  ev("dtNew('y')"); ev('dtDraftLaser(true)'); ev('dtLiveReq')(() => ev('dtLzHover')(scr([-800, 0, 600]))); rafRun(); ok(J(icon()) === '[-800,600]' || !!DT.hlo, '下一次新增：又可以預覽'); ev('dtCancel()');
  rafOff();
});
sc('降級：拖曳中第一次算太慢 → 畫回拖之前的樣子並說明', () => {
  setup(true); shot([300, 1300, 500], [0, 900, -1000]); ev('dtEnd()'); M.renderAll(false); rafOn(); toasts.length = 0;
  const x0 = Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), m2 = meshOf('p2');
  m2.position.x += 400; ok(ev('dtDragLive()') === true, '（前提）拖曳中排一次重算');
  slowRun();
  ok(DT.lslow === true && near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0, 1e-6), '算了 200ms（119L：單次 >150ms）→ 降級，線畫回拖之前的位置（不是停在拖到一半）', [x0, segOf('p2', '+z')?.A]);
  ok(toasts.some(t => /料很多.*放開後再更新/.test(t)), '跳提示：放開後再更新', toasts);
  m2.position.x -= 400; ev('dtDragDone()'); ok(DT.lslow === false, '放開：解除降級'); M.renderAll(false);
  rafOff();
});
sc('降級：移動雷射點時第一次算太慢 → 預覽回到存好的位置並說明', () => {
  const d = cur().datums[0], o0 = J(d.o.map(Math.round)); shot([0, 3200, 2600], [0, 0, 0]);
  ev('dtStart()'); ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`); rafOn(); toasts.length = 0;
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([1200, 0, 700]))); slowRun();
  const ic = ev('dtG.children').find(c => c.children && c.children.some(x => x.geometry && x.geometry.type === 'CylinderGeometry'));
  ok(DT.lslow === true && !DT.hlo && ic && J([ic.position.x, ic.position.y, ic.position.z].map(Math.round)) === o0, '降級：預覽清掉，雷射儀回到存好的位置', { hlo: DT.hlo, ic: ic && ic.position });
  ok(toasts.some(t => /料很多.*點一下就放在那裡/.test(t)), '跳提示：點一下就放在那裡', toasts);
  ok(ev('dtLiveReq')(() => ev('dtLzHover')(scr([-1200, 0, -700]))) === false && !DT.hlo, '之後不再預覽');
  ev('dtTap')(scr([-1200, 0, -700])); ok(near(cur().datums[0].o[0], -1200, 1) && lastLabel() === '移動雷射', '點一下照樣存到那個位置'); ev('dtEnd()');
  rafOff();
});
sc('預覽、拖曳中不跳「雷射點在…裡面」', () => {
  setup(true, [{ id: 'cab', name: '高櫃', pos: [1500, 1000, 1000], size: [600, 2000, 600] }]); shot([0, 3200, 2600], [0, 0, 0]);
  const d = cur().datums[0]; ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`); rafOn(); toasts.length = 0;
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([1500, 2000, 1000]))); rafRun();
  ok(DT.hlo && near(DT.hlo[0], 1500, 2) && !toasts.some(t => /裡面/.test(t)), '滑到高櫃頂上（預覽點在高櫃裡）：不跳警告', toasts);
  ev('dtLiveReq')(() => ev('dtLzHover')(scr([0, 0, 0]))); rafRun(); ev('dtLiveReq')(() => ev('dtLzHover')(scr([1500, 2000, 1000]))); rafRun();
  ok(!toasts.some(t => /裡面/.test(t)), '來回滑過：還是不跳');
  ev('dtTap')(scr([1500, 2000, 1000])); ok(toasts.some(t => /雷射點在『高櫃』裡面/.test(t)), '真的點下去存了：才跳一次警告', toasts);
  ev('dtEnd()'); M.renderAll(false);
  /* 拖曳中：料拖過雷射點也不跳 */
  const o = cur().datums[0].o; ev('dtStart()'); ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`); ev('dtTap')(scr([-1500, 0, 1000])); ev('dtEnd()'); M.renderAll(false); toasts.length = 0;
  const lo = cur().datums[0].o, m2 = meshOf('p2'), p0 = m2.position.clone(); m2.position.set(lo[0], lo[1], lo[2]);
  ev('dtDragLive()'); rafRun(); ok(DT.ldrag === true && !toasts.some(t => /裡面/.test(t)), '拖曳中料蓋住雷射點：不跳警告', toasts);
  m2.position.copy(p0); ev('dtDragDone()'); M.renderAll(false); void o;
  rafOff();
});
sc('即時重算：看不到的雷射不算（照上一次的照到 N 個）', () => {
  const it = setup(true); shot([300, 1300, 500], [0, 900, -1000]); ev('dtEnd()');
  const d = it.datums[0]; it.datums.push({ ...JSON.parse(J(d)), id: 'dtH', name: '藏起來', hide: 1, o: [d.o[0] + 100, d.o[1], d.o[2] + 50] }, { ...JSON.parse(J(d)), id: 'dtS', name: '只在補強', step: 's2', o: [d.o[0] - 100, d.o[1], d.o[2] + 50] });
  A.activeSubStepId = 's1'; save(); M.renderAll(false);
  const c0 = J([...ev('DT.cnt')].sort());
  let n = 0; ev('globalThis.__lvK = laserVis'); globalThis.__lvN = () => n++; ev('laserVis = function (...a) { globalThis.__lvN(); return globalThis.__lvK(...a); }');
  try {
    rafOn(); const m2 = meshOf('p2'); m2.position.x += 300; ev('dtDragLive()'); rafRun();
    ok(n === 1, '拖曳中一格：只算看得到的那一個雷射（原本 3 個都算）', n);
    ok(J([...ev('DT.cnt')].sort()) === c0, '看不到的雷射「照到 N 個」保留上一次的', [c0, J([...ev('DT.cnt')].sort())]);
    m2.position.x -= 300; ev('dtDragDone()'); ok(J([...ev('DT.cnt')].sort()) === c0 && DT.ldrag === false && !ev('DT.live'), '放開：照資料重算，三個雷射的照到 N 個都在', J([...ev('DT.cnt')].sort()));
    rafOff();
  } finally { ev('laserVis = globalThis.__lvK'); }
  M.renderAll(false);
});
sc('複製拖曳（Ctrl）：原料留在原位照樣擋光', () => {
  setup(true); shot([300, 1300, 500], [0, 900, -1000]); ev('dtEnd()'); M.renderAll(false);
  const k0 = J(DT.segs.filter(g => g.s.id === 'p2').map(g => [g.f, ...g.A, ...g.B].map(v => typeof v === 'number' ? Math.round(v) : v)).sort()), m2 = meshOf('p2'), p0 = m2.position.clone();
  ok(k0 !== '[]', '（前提）雷射照到橫料 B');
  m2.position.y += 500;
  ev('bodyDrag = { on: true, copy: false }'); ev('dtLiveRun(dtLiveDrag)');
  ok(!DT.segs.some(g => g.s.id === 'p2'), '（對照）一般拖曳：料拖離雷射面，原位不再有線');
  ev('bodyDrag = { on: true, copy: true }'); ev('dtLiveRun(dtLiveDrag)');
  const k1 = J(DT.segs.filter(g => g.s.id === 'p2').map(g => [g.f, ...g.A, ...g.B].map(v => typeof v === 'number' ? Math.round(v) : v)).sort());
  ok(k1 === k0 && DT.solids.some(s => s.id === 'p2~copy') && DT.solids.some(s => s.id === 'p2' && near(s.pos[1], 900, 1e-6)), '複製拖曳：原料還在原位，線照舊；拖著的複本另外算', { k0, k1 });
  ev('gzCopy = { on: true }'); ev('bodyDrag = null'); ev('dtLiveRun(dtLiveDrag)'); ok(DT.solids.some(s => s.id === 'p2~copy'), 'gizmo 的 Ctrl 複製也一樣'); ev('gzCopy = null');
  m2.position.copy(p0); ev('bodyDrag = null'); M.renderAll(false);
});

/* ================= 119J：拖曳中打距離移動模數橫撐 ================= */
sc('打距離（bdTypedGo）移動模數橫撐：最後顯示的是模數提示', () => {
  newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); M.historyMap.clear(); toasts.length = 0;
  const it = cur(), r = it.modRules.find(r => (r.mids || []).length > 2), mid = it.assemblyItems.find(p => p.instanceId === r.mids[1]);
  A.viewMode = 'edit'; A.editStep = 3; A.activeSubStepId = mid.stepId; A.selectedObjs = [WR(mid)]; M.buildEditScene(false); M.historyMap.clear(); toasts.length = 0;
  const before = J(cur()), m = meshOf(mid.instanceId), f = it.assemblyItems.find(p => p.instanceId === r.mids[0]), g = it.assemblyItems.find(p => p.instanceId === r.mids[2]), ax = Math.abs(f.pos[0] - g.pos[0]) > Math.abs(f.pos[2] - g.pos[2]) ? 'x' : 'z';
  globalThis.__mK = m; globalThis.__idK = mid.instanceId;
  ev(`(() => { const m = globalThis.__mK, d = getObjectData(getCurrentItem(), { kind: 'wood', id: globalThis.__idK }), p0 = m.position.clone(); m.position.${ax} += 40; const x = { r: { kind: 'wood', id: d.instanceId }, d, m, p0: p0.clone(), p00: p0.clone() }; bodyDrag = { ref: x.r, plane: null, lk: 1, q0: null, x: 0, y: 0, on: true, group: [x], main: x, typed: '300', copy: false, B: [], boxes: [] }; })()`);
  ev('bdTypedGo()');
  ok(J(cur()) === before && M.getHistory(cur().id).undo.length === 0, '（前提）料沒動、沒留復原紀錄');
  ok(/模數連動的橫撐/.test(toasts[toasts.length - 1] || '') && toasts.some(t => /已往.移 300mm/.test(t)), '「已往…移 300mm」之後再跳一次模數提示，最後看到的是模數提示', toasts);
  ev('bodyDrag = null');
});
sc('打距離移動一般的料：照舊顯示「已往…移 N mm」', () => {
  setup(); ev('dtEnd()'); A.assemblyTool = 'translate'; A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; M.renderAll(false); toasts.length = 0;
  const m = meshOf('p2'); globalThis.__mK = m;
  ev(`(() => { const m = globalThis.__mK, d = getObjectData(getCurrentItem(), { kind: 'wood', id: 'p2' }), p0 = m.position.clone(); m.position.x += 40; const x = { r: { kind: 'wood', id: 'p2' }, d, m, p0: p0.clone(), p00: p0.clone() }; bodyDrag = { ref: x.r, plane: null, lk: 1, q0: null, x: 0, y: 0, on: true, group: [x], main: x, typed: '300', copy: false, B: [], boxes: [] }; })()`);
  ev('bdTypedGo()');
  ok(near(cur().assemblyItems.find(p => p.instanceId === 'p2').pos[0], 300, 0.05) && /^已往右移 300mm/.test(toasts[toasts.length - 1] || ''), '料移動 300mm，最後的提示是「已往右移 300mm」', { pos: cur().assemblyItems.find(p => p.instanceId === 'p2').pos, toasts });
  ev('bodyDrag = null');
});

console.log(`t119K pass ${P} fail ${F}`);
process.exit(0);
