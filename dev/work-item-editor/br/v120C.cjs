// 120C 🔒 瀏覽器驗證：拖單軸箭頭只吸那一軸；拖曳中方向鍵／W／E 不理。用法：T160=<three 0.160 資料夾> node br/v120C.cjs（預設 390×844 觸控；MOUSE=1 改 1920×959 滑鼠；HTML=<舊版> 對照）
// 重現 120B 實測的情況：兩支料選著，拖綠箭頭往上，原本被旁邊的料吸過去 ΔX +112。
const { room, toasts: _ts } = require('./lib.cjs'); const { tl, axisPts } = require('./touch.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else F++; console.log((c ? '  ✓ ' : '  ✗ ') + m, c ? '' : JSON.stringify(d).slice(0, 300)); };
(async () => {
  const MOUSE = !!process.env.MOUSE, VP = MOUSE ? { width: 1920, height: 959 } : { width: +(process.env.W || 390), height: +(process.env.H || 844) };
  const { b, page, ev } = await room({ vp: VP, touch: !MOUSE }); const toasts = () => _ts(page); const T = MOUSE ? null : await tl(page);
  const ids = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.instanceId))`));
  await ev(`(() => { getCurrentItem().assemblyItems.splice(2); saveLibraryToStorage(); appState.selectedObjs = ${JSON.stringify(ids.slice(0, 2).map(id => ({ kind: 'wood', id })))}; renderAll(); return 1; })()`); await page.waitForTimeout(600);
  /* 參考線放在主料左緣旁 8 mm：拖綠箭頭時 X 方向就在吸附範圍內（120B 實測的 ΔX 就是這樣來的） */
  console.log('   guide', await ev(`(() => { const o = transformControls.object; o.updateMatrixWorld(true); const B = new THREE.Box3().setFromObject(o), it = getCurrentItem(); it.guides = [{ id: 'tg1', axis: 'x', v: Math.round(B.min.x - 8), name: '測試線' }]; saveLibraryToStorage(); renderAll(); return JSON.stringify([B.min.x, it.guides[0].v]); })()`)); await page.waitForTimeout(600); await toasts();
  const pos = async () => JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos))`));
  const down = async (x, y) => MOUSE ? (await page.mouse.move(x, y), await page.mouse.down()) : T.tp('touchStart', [[x, y]]);
  const move = async (x, y) => MOUSE ? page.mouse.move(x, y) : T.tp('touchMove', [[x, y]]);
  const up = async () => MOUSE ? page.mouse.up() : T.tp('touchEnd', []);
  const go = async (ax, dx, dy, n) => { const A = await axisPts(ev); if (!A[ax]) return null; const [mx, my] = A[ax].mid, [tx, ty] = A[ax].tip; let x = null, y = null;
    for (const f of [0.75, 0.6, 0.9, 0.45, 0.3]) { const px = Math.round(mx + (tx - mx) * f), py = Math.round(my + (ty - my) * f); /* 箭頭上、沒被小卡或小條蓋住的一點 */
      if (await ev(`(() => { const C = editRenderer.domElement; for (const [ox, oy] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) if (document.elementFromPoint(${px} + ox, ${py} + oy) !== C) return false; return true; })()`)) { x = px; y = py; break; } } /* 周圍 20px 都是畫布（手指觸控校正會吸到旁邊的按鈕） */
    if (x === null) { console.log('   ' + ax + ' 箭頭被蓋住，略過'); return null; }
    if (process.env.DBGX) console.log('   pt', ax, x, y, JSON.stringify(A[ax]), JSON.stringify(A.XYZ), await ev(`(() => { const rc = editRenderer.domElement.getBoundingClientRect(), tc = transformControls; tc.pointerHover({ x: (${x} - rc.left) / rc.width * 2 - 1, y: -(${y} - rc.top) / rc.height * 2 + 1, button: 0 }); const a = tc.axis; tc.axis = null; return a; })()`)); const sx = x, sy = y; await down(sx, sy);
    const seen = []; for (let i = 1; i <= n; i++) { await move(sx + dx * i, sy + dy * i); await page.waitForTimeout(25); seen.push(await ev(`JSON.stringify([transformControls.axis, transformControls.object && transformControls.object.position.toArray().map(Math.round)])`)); }
    await up(); await page.waitForTimeout(500); return seen.map(JSON.parse); };
  console.log(`拖綠箭頭往上（${MOUSE ? '滑鼠' : '手指'}）`);
  const p0 = await pos(); const seen = await go('Y', 0, -12, 12); const p1 = await pos(); const t = await toasts();
  ok(seen && seen.every(s => s[0] === 'Y'), '整段都是 Y 軸', seen && seen.map(s => s[0]));
  ok(p1.every((p, i) => p[0] === p0[i][0] && p[2] === p0[i][2]), 'X、Z 完全沒動（不被吸到旁邊）', { p0, p1 });
  ok(p1.every((p, i) => p[1] > p0[i][1] + 10), '兩支一起往上', { p0, p1 });
  ok(MOUSE || t.some(s => /^已往上移 \d+ mm（ΔY \+\d+）$/.test(s)), MOUSE ? '（滑鼠放開不跳提示，略）' : '提示「已往上移 N mm（ΔY +N）」', t);
  await ev('(performUndo(), 1)'); await page.waitForTimeout(400); await toasts();
  console.log('拖紅箭頭往旁邊（只動 X）');
  const q0 = await pos(); const s2 = await go('X', 12, 0, 10); const q1 = await pos(); const t2 = await toasts();
  if (!s2) console.log('  ～ 略過（橫向畫面紅箭頭被面板蓋住，已知）'); else ok(s2.every(s => s[0] === 'X'), '整段都是 X 軸', s2.map(s => s[0]));
  ok(q1.every((p, i) => p[1] === q0[i][1] && p[2] === q0[i][2]), 'Y、Z 完全沒動', { q0, q1 }); console.log('   ', t2);
  if (MOUSE) { console.log('拖曳中按 ←、W、E（滑鼠）');
    await ev(`(performUndo(), appState.selectedObjs = [{ kind: 'wood', id: ${JSON.stringify(ids[1])} }], renderAll(), 1)`); await page.waitForTimeout(500); await toasts(); /* 單選：按在箭頭上一定是把手 */
    const A = await axisPts(ev), [mx, my] = A.Y.mid, [tx, ty] = A.Y.tip, L = Math.hypot(tx - mx, ty - my), x = Math.round(tx + (mx - tx) * 6 / L), y = Math.round(ty + (my - ty) * 6 / L), r0 = await pos();
    await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 5; i++) { await page.mouse.move(x, y - 12 * i); await page.waitForTimeout(25); }
    const pre = JSON.parse(await ev(`JSON.stringify([transformControls.dragging, transformControls.axis])`)); ok(pre[0] && pre[1] === 'Y', '（前提）正在拖 Y', { pre, x, y, A: A.Y });
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('w'); await page.keyboard.press('e'); /* Ctrl＋Z 在 harness 測（瀏覽器按 Ctrl 會先觸發「移動途中按 Ctrl＝複製」） */ await page.waitForTimeout(100);
    const mid = JSON.parse(await ev(`JSON.stringify([transformControls.dragging, transformControls.axis, appState.assemblyTool])`)); const ya = JSON.parse(await ev('JSON.stringify(transformControls.object.position.y)'));
    for (let i = 6; i <= 10; i++) { await page.mouse.move(x, y - 12 * i); await page.waitForTimeout(25); } const yb = JSON.parse(await ev('JSON.stringify(transformControls.object.position.y)'));
    await page.mouse.up(); await page.waitForTimeout(400); const r1 = await pos(), t3 = await toasts();
    ok(mid[0] === true && mid[1] === 'Y' && mid[2] === 'translate', '按鍵後仍在拖 Y、工具沒被換成旋轉（沒被重建卡住）', mid); ok(yb > ya + 5, '按鍵後繼續往上拖得動', { ya, yb });
    ok(r1.every((p, i) => p[0] === r0[i][0] && p[2] === r0[i][2]), 'X、Z 沒被 ← 微調', { r0, r1 }); ok(t3.some(s => /拖曳中先不用方向鍵/.test(s)), '提示放開後再按', t3);
    await ev('(performUndo(), 1)'); await page.waitForTimeout(300); }
  console.log(`v120C ${MOUSE ? 'mouse 1920x959' : VP.width + 'x' + VP.height} pass ${P} fail ${F}`); await b.close();
})();
