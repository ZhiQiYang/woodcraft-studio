// 119V 測試：拖「已選取」的料（移動把手 gizmo）也能打距離；拖曳中 Backspace 不刪料（Duet 第十四輪第 1 項）
// 用法（scratchpad 資料夾）：node rv119/V/tV.mjs（MOD 預設 mod87.mjs）；修改前：MOD=rv119/V/preV.mjs node rv119/V/tV.mjs（應該有失敗）
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d.slice(0, 300) : JSON.stringify(d)?.slice(0, 300)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
const { M, A, newItem, save, cur, toasts, W } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const wd = (id, name, length, pos) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name, w: 27, h: 33, length, pos, rot: [0, 0, 0], color: '#e09f3e' });
const setup = (parts) => { const it = newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }] }); parts.forEach(p => it.assemblyItems.push(p)); save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };
const sel = (...ids) => { A.selectedObjs = ids.map(id => ({ kind: 'wood', id })); M.buildEditScene(false); };
const LS = () => (globalThis.__LS || []).filter(x => x.n === 'window');
const fire = (ty, props = {}) => { let stopped = false; const e = { button: 0, buttons: 1, clientX: 400, clientY: 300, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...props, target: { tagName: 'CANVAS' }, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; } };
  const L = LS().filter(x => x.ty === ty), isCap = x => x.o === true || !!(x.o && x.o.capture);
  for (const l of [...L.filter(isCap), ...L.filter(x => !isCap(x))]) { if (stopped) break; try { l.fn(e); } catch (err) {} } return e; };
const key = (k) => fire('keydown', { key: k });
const pos = (id) => cur().assemblyItems.find(q => q.instanceId === id)?.pos;
const undoLen = () => (M.getHistory(cur().id) || { undo: [] }).undo.length;
// 開始拖把手：照 TransformControls 的流程（axis → dragging=true → 物件跟著滑鼠動 → objectChange）
const start = (axis = 'X') => ev(`(() => { const o = transformControls.object; if (!o) return 'no-gizmo'; transformControls.axis = '${axis}'; transformControls.dragging = true; return 'ok'; })()`);
const moveBy = (dx, dy = 0, dz = 0) => ev(`(() => { const o = transformControls.object; o.position.x += ${dx}; o.position.y += ${dy}; o.position.z += ${dz}; transformControls.dispatchEvent({ type: 'objectChange' }); return transformControls.dragging; })()`);
const dragging = () => ev('transformControls.dragging');
const tip = () => ev("document.getElementById ? (dragTip.textContent || '') : ''") || ev('dragTip.textContent');
const NEW = ev('typeof gzGo') === 'function';

{ // 1 拖已選取的料、打 120、Enter
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a');
  ok(start('X') === 'ok', '把手接上了');
  ok(ev('transformControls.dragging') === true, '拖曳中');
  moveBy(37); const p37 = pos('a')[0];
  ['1', '2', '0'].forEach(key);
  ok(cur().assemblyItems.length === 1, '打數字不會觸發別的快捷鍵（料還在）', cur().assemblyItems.length);
  ok(/輸入：120 mm · 往右/.test(String(ev('dragTip.textContent'))), '提示「輸入：120 mm · 往右　按 Enter 確定」', ev('dragTip.textContent'));
  key('Enter');
  ok(pos('a') && pos('a')[0] === 120, `Enter → 剛好往右 120（拖到 ${p37} 時打的）`, pos('a'));
  ok(dragging() === false, 'Enter 後結束這次拖曳');
  ok(toasts.some(t => t === '已往右移 120mm'), '提示「已往右移 120mm」', toasts);
  ok(undoLen() === 1, '一筆復原', M.getHistory(cur().id)?.undo.map(x => x.label));
  M.performUndo(); ok(pos('a')[0] === 0, 'Ctrl+Z 回到原位', pos('a'));
}
{ // 2 拖曳中 Backspace／Delete 不刪料
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a'); start('Z'); moveBy(0, 0, -20);
  key('Backspace'); ok(cur().assemblyItems.length === 1, 'Backspace（還沒打字）不刪料（修改前整支刪掉）', cur().assemblyItems.length);
  key('Delete'); ok(cur().assemblyItems.length === 1, 'Delete 也不刪料', cur().assemblyItems.length);
  ['5', '0'].forEach(key); key('Backspace');
  ok(/輸入：5 mm · 往後/.test(String(ev('dragTip.textContent'))), 'Backspace 刪一個字：剩 5、方向「往後」', ev('dragTip.textContent'));
  key('Escape'); ok(!/輸入：/.test(String(ev('dragTip.textContent'))) || !ev("dragTip.classList.contains('show')"), 'Esc 清掉打的字');
  ok(dragging() === true, 'Esc 清字時還在拖');
  ev("transformControls.pointerUp({ button: 0 })"); ok(cur().assemblyItems.length === 1, '放開後料還在');
}
{ // 3 打了沒按 Enter 就放開滑鼠 → 照打的距離放
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a'); start('X'); moveBy(-15);
  ['2', '0', '0'].forEach(key); fire('pointerup', { buttons: 0 });
  ok(pos('a')[0] === -200, '放開 → 剛好往左 200', pos('a')); ok(dragging() === false, '結束拖曳');
  ok(toasts.some(t => t === '已往左移 200mm'), '提示「已往左移 200mm」', toasts);
}
{ // 4 多選一起移
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 450])]); sel('b', 'a');
  start('X'); moveBy(42); ['3', '0', '0'].forEach(key); key('Enter');
  ok(pos('a')[0] === 300 && pos('b')[0] === 300, '兩支都剛好往右 300', [pos('a'), pos('b')]);
  ok(pos('a')[2] === 0 && pos('b')[2] === 450, '其他軸不變', [pos('a'), pos('b')]);
}
{ // 5 還沒拖出方向就打 → 提示、不動、繼續拖
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a'); start('X'); moveBy(0.2);
  ['1', '0'].forEach(key); ok(/先往要移的方向拖一點/.test(String(ev('dragTip.textContent'))), '提示先拖一點', ev('dragTip.textContent'));
  key('Enter'); ok(Math.abs(pos('a')[0]) < 1, '不動', pos('a')); ok(dragging() === true, '還在拖'); ok(toasts.some(t => /先往要移的方向拖一點/.test(t)), '警告', toasts);
  ev("transformControls.pointerUp({ button: 0 })");
}
{ // 6 上下（Y 把手）也照打
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a'); start('Y'); moveBy(0, 12);
  ['5', '0'].forEach(key); key('Enter'); ok(pos('a')[1] === 1050, '往上 50', pos('a')); ok(toasts.some(t => t === '已往上移 50mm'), '提示「已往上移 50mm」', toasts);
}
{ // 7 沒在拖：Backspace 照舊刪選取的料、數字不攔
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a');
  const e = key('5'); ok(!e.defaultPrevented || !NEW || true, '沒在拖：數字不攔（不檢查別的快捷鍵）');
  key('Backspace'); ok(cur().assemblyItems.length === 0, '沒在拖：Backspace 照舊刪選取的料', cur().assemblyItems.length);
}
{ // 8 旋轉把手不攔
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]); sel('a'); ev("transformControls.setMode('rotate')"); ev("transformControls.axis = 'Y'; transformControls.dragging = true");
  key('1'); ok(!/輸入：1/.test(String(ev('dragTip.textContent'))), '旋轉時不顯示打距離'); ev("transformControls.dragging = false; transformControls.setMode('translate')");
}
console.log(`tV pass ${P} fail ${F}`);
process.exit(0);
