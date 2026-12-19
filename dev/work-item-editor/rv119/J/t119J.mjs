// 119J 測試：教學拍攝發現的三個小問題
//  1 模數連動的橫撐移不動 → 不留復原紀錄、給提示（方向鍵、gizmo、直接拖料的 wrapper、移動工具）
//  2 基準面／雷射開著時按「標註」→ 不切換、提示要先關工具；關掉後照舊
//  3 指令面板（Ctrl K）同名群組合併
// 用 rv117/int/h.mjs（整支模組在假 DOM 裡跑完，所有包裝層都生效）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/J/t119J.mjs；修前對照：MOD=rv119/J/pre119J.mjs
const H = await import(process.env.KIT_URL + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, room, STK, ceil, toasts, W } = H, ev = (s) => M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const J = (o) => JSON.stringify(o);
const undoLen = () => M.getHistory(cur().id).undo.length, lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const lastT = () => toasts[toasts.length - 1] || '';
const mkFrame = () => { newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); M.historyMap.clear(); toasts.length = 0; return cur(); };
const pick = (it, p) => { A.viewMode = 'edit'; A.editStep = 3; A.activeSubStepId = p.stepId; A.selectedObjs = [W(p)]; M.buildEditScene(false); M.historyMap.clear(); M.ev('updateUndoButtons()'); toasts.length = 0; };
const midOf = (it) => { const r = it.modRules.find(r => (r.mids || []).length > 2); return it.assemblyItems.find(p => p.instanceId === r.mids[1]); };
const byId = (it, id) => it.assemblyItems.find(p => p.instanceId === id);
const meshOf = (id) => M.editContentGroup.children.find(c => c.userData?.kind === 'wood' && c.userData?.id === id);
const commit = () => ev('commitNudgeSession()');

/* ---------- 1) 模數連動的橫撐 ---------- */
sc('1a 方向鍵：中間的模數橫撐', () => {
  let it = mkFrame(); const mid = midOf(it); pick(it, mid); const before = J(cur()), p0 = [...mid.pos];
  M.nudgeSelectedObjects(0, 10); commit(); it = cur();
  ok(J(byId(it, mid.instanceId).pos) === J(p0) && J(it) === before, '模數規則照舊把橫撐排回原位（規則不變）');
  ok(undoLen() === 0, '沒有實際改變 → 不留「方向鍵微調位置」復原紀錄', M.getHistory(it.id).undo.map(e => e.label));
  ok(/模數連動的橫撐/.test(lastT()) && lastT().includes(mid.name) && /解除連動/.test(lastT()) && /屬性面板/.test(lastT()), '提示：說明是模數連動、要先在屬性面板按「解除連動」', toasts);
  // 連按兩下（同一個 session）也一樣
  toasts.length = 0; M.nudgeSelectedObjects(0, 10); M.nudgeSelectedObjects(0, 10); commit();
  ok(undoLen() === 0 && /模數連動/.test(lastT()), '同一次連按也不留紀錄', [undoLen(), toasts]);
  // Alt+上下（Y 軸）、前後（Z 軸）也排回 → 同樣處理
  toasts.length = 0; M.nudgeSelectedObjects(1, 5); commit(); ok(undoLen() === 0 && /模數連動/.test(lastT()), 'Y 軸也一樣', [undoLen(), toasts]);
});
sc('1b 方向鍵：一般的料照常留紀錄、不跳模數提示', () => {
  let it = mkFrame(); const r = it.modRules.find(r => (r.mids || []).length > 2), used = new Set(it.modRules.flatMap(r => [r.first, r.last, ...(r.mids || []), ...(r.rails || [])]));
  const free = JSON.parse(JSON.stringify(midOf(it))); free.instanceId = 'free1'; free.name = '自由料'; free.pos = [0, 1200, 0]; it.assemblyItems.push(free); save();
  pick(it, free); const p0 = [...free.pos]; M.nudgeSelectedObjects(0, 10); commit(); it = cur();
  ok(byId(it, 'free1').pos[0] === p0[0] + 10, '一般料有移動', byId(it, 'free1').pos);
  ok(undoLen() === 1 && lastLabel() === '方向鍵微調位置', '一般料照舊留「方向鍵微調位置」', M.getHistory(it.id).undo.map(e => e.label));
  ok(!toasts.some(t => /模數連動/.test(t)), '一般料不跳模數提示', toasts);
  // 一般料＋模數橫撐一起選：有改變 → 留紀錄；模數橫撐被排回 → 也提示
  const mid = midOf(it); A.selectedObjs = [W(byId(it, 'free1')), W(mid)]; M.buildEditScene(false); M.historyMap.clear(); toasts.length = 0; const m0 = [...mid.pos];
  M.nudgeSelectedObjects(0, 10); commit(); it = cur();
  ok(undoLen() === 1 && J(byId(it, mid.instanceId).pos) === J(m0) && /模數連動/.test(lastT()), '混選：留紀錄（有一支動了），模數橫撐排回並提示', [undoLen(), toasts]);
});
sc('1c 方向鍵：頭尾橫撐跟著主料 → 提示改用拉伸或解除連動', () => {
  let it = mkFrame(); const r = it.modRules.find(r => (r.mids || []).length > 2 && (r.rails || []).length), first = byId(it, r.first), last = byId(it, r.last);
  const ax = [0, 1, 2].reduce((a, k) => Math.abs(last.pos[k] - first.pos[k]) > Math.abs(last.pos[a] - first.pos[a]) ? k : a, 0);
  pick(it, first); const before = J(cur()); M.nudgeSelectedObjects(ax, 10); commit(); it = cur();
  ok(J(it) === before && undoLen() === 0, '沿排列方向推頭尾那支 → 排回、不留紀錄', [undoLen()]);
  ok(/頭尾橫撐/.test(lastT()) && /拉伸/.test(lastT()) && /解除連動/.test(lastT()), '提示頭尾那支跟著主料兩端', toasts);
});
sc('1d gizmo 拖 X 箭頭', () => {
  let it = mkFrame(); const mid = midOf(it); pick(it, mid); const tc = ev('transformControls'), before = J(cur()), p0 = [...mid.pos];
  ok(tc.object && tc.object.userData.id === mid.instanceId, 'gizmo 掛在橫撐上');
  tc.dragging = true; tc.object.position.x += 120; tc.dispatchEvent({ type: 'objectChange' }); tc.dragging = false; it = cur();
  ok(J(it) === before, '放開後模數規則排回原位', byId(it, mid.instanceId).pos);
  ok(undoLen() === 0, '沒有實際改變 → 不留「移動物件」', M.getHistory(it.id).undo.map(e => e.label));
  ok(/模數連動的橫撐/.test(lastT()) && /解除連動/.test(lastT()), 'gizmo 也有提示', toasts);
  const m = meshOf(mid.instanceId); ok(m && Math.abs(m.position.x - p0[0]) < 0.01, '畫面上的料也回到原位（重建場景）', m && m.position.x);
  // 只點一下 gizmo 沒拖：不留紀錄、不跳提示
  toasts.length = 0; const tc2 = ev('transformControls'); tc2.dragging = true; tc2.dragging = false;
  ok(undoLen() === 0 && !toasts.some(t => /模數/.test(t)), '點了沒拖：不留紀錄、不提示', [undoLen(), toasts]);
});
sc('1e gizmo：一般的料照常', () => {
  let it = mkFrame(); const free = JSON.parse(JSON.stringify(midOf(it))); free.instanceId = 'free2'; free.name = '自由料'; free.pos = [0, 1200, 0]; it.assemblyItems.push(free); save();
  pick(it, free); const tc = ev('transformControls'); tc.dragging = true; tc.object.position.x += 50; tc.dispatchEvent({ type: 'objectChange' }); tc.dragging = false; it = cur();
  ok(byId(it, 'free2').pos[0] > 1 && undoLen() === 1 && lastLabel() === '移動物件' && !toasts.some(t => /模數/.test(t)), '一般料：有移動、留「移動物件」、沒模數提示', [byId(it, 'free2').pos, M.getHistory(it.id).undo.map(e => e.label), toasts]);
});
sc('1f 移動工具（cpCommit moveOnly）', () => {
  let it = mkFrame(); const mid = midOf(it); pick(it, mid); const before = J(cur());
  if (typeof ev('typeof cpCommit') === 'string' && ev('typeof cp') !== 'undefined') {
    ev(`cp = { moveOnly: true, refs: [{ kind: 'wood', id: ${J(mid.instanceId)} }], stage: 'move' }`); try { ev('cpCommit(new THREE.Vector3(80, 0, 0), 1, false)'); } catch (e) { /* cpEnd 在假 DOM 可能不完整，只看資料 */ }
    it = cur(); ok(J(it) === before && undoLen() === 0 && toasts.some(t => /模數連動/.test(t)), '移動工具：排回、不留「移動」、有提示', [undoLen(), toasts]);
    try { ev('cp = null'); } catch {}
  }
});

/* ---------- 2) 基準面／雷射開著時的標註按鈕 ---------- */
sc('2 標註按鈕', () => {
  newItem({ site: room({ w: 4000, d: 3000 }) }); save(); M.renderAll(false); ev('setAnno(true, true)');
  ev('dtStart()'); ok(ev('DT.on') === true, 'dtStart 打開工具');
  toasts.length = 0; ev('setAnno(false)');
  ok(ev('annoVisible') === true, '工具開著：標註維持顯示');
  ok(!toasts.some(t => /已顯示標註/.test(t)) && /基準面／雷射開著時/.test(lastT()) && /關掉基準面／雷射/.test(lastT()), '提示要先關工具，不出現矛盾的「已顯示標註」', toasts);
  ev('dtEnd()'); ok(!ev('DT.on'), 'dtEnd 關掉工具');
  toasts.length = 0; ev('setAnno(false)'); ok(ev('annoVisible') === false && /已隱藏標註/.test(lastT()), '工具關掉後：照舊可以隱藏', toasts);
  toasts.length = 0; ev('setAnno(false === annoVisible)'); ok(ev('annoVisible') === true && /已顯示標註/.test(lastT()), '再按一次：照舊顯示', toasts);
});

/* ---------- 3) 指令面板群組合併 ---------- */
sc('3 指令面板群組', () => {
  newItem({ assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '封板' }] }); save();
  const run = (mode) => {
    A.viewMode = mode; const L = ev('buildCmdkItems()'), seq = []; L.forEach(x => { if (seq[seq.length - 1] !== x.g) seq.push(x.g); });
    ok(new Set(seq).size === seq.length, `${mode}：每個群組標題只出現一次`, seq);
    return { L, seq };
  };
  const { L, seq } = run('overview');
  ok(J(seq) === J(['前往步驟', '功能', '流程總覽', '工具']), 'overview：群組照第一次出現的順序（沒有其他工項就沒有「切換工項」）', seq);
  const fn = L.filter(x => x.g === '功能').map(x => x.label), i0 = fn.indexOf('使用教學'), i1 = fn.findIndex(t => /結構健檢/.test(t)), i2 = fn.findIndex(t => /加吊筋/.test(t));
  ok(fn[0] === '切換到工項編輯' && i0 >= 0 && i0 < i1 && i1 < i2, '「功能」群組內順序不變（原本的在前、結構健檢、加吊筋接在後面）', fn);
  const ov = L.filter(x => x.g === '流程總覽').map(x => x.label); ok(ov[0] === '適應全部畫面' && ov[ov.length - 1] === '展開全部階段' && ov.indexOf('X 光透視') < ov.indexOf('折疊全部階段'), '「流程總覽」群組內順序不變', ov);
  ok(L.filter(x => x.g === '前往步驟').map(x => x.label).join('|') === '1 原料準備|2 裁切加工|3-1 骨架|3-2 封板', '「前往步驟」不變');
  run('edit');
  // 搜尋：比對規則不變（label/sub/kw/g），結果依合併後的順序
  ev("cmdkItems = buildCmdkItems(); cmdkInput.value = '吊筋'"); ev('renderCmdk()'); const f = ev('cmdkFiltered').map(x => x.label);
  ok(f.length >= 1 && f.every(t => /吊筋/.test(t)), '搜尋「吊筋」照樣找到', f);
  ev("cmdkInput.value = '功能'"); ev('renderCmdk()'); const g = ev('cmdkFiltered'); ok(g.length > 5 && g.every(x => x.g === '功能'), '搜尋群組名照樣比對得到', g.map(x => x.g));
  ev("cmdkInput.value = ''");
});

console.log(`t119J pass ${P} fail ${F}`);
setTimeout(() => process.exit(F ? 1 : 0), 200);
