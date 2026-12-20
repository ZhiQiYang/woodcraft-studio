// 120I 瀏覽器：拖著料按 Ctrl 複製 → 放開後打 *5 Enter 連排成 5 支、/2 分 2 等分、Ctrl+Z 回到複製前；拉彩色箭頭按 Ctrl 複製也一樣
// 用法：T160=… node br/v120I.cjs   （HTML=… 可換別的版本比較）
const { room } = require('./lib.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
(async () => {
  const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } });
  const parts = async () => JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => [p.instanceId, p.pos]))`));
  const scr = async (p) => JSON.parse(await ev(`(() => { const v = new THREE.Vector3(${p.join(',')}).project(editCamera), r = editRenderer.domElement.getBoundingClientRect(); return JSON.stringify([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); })()`));
  await ev(`setEditCameraView('top')`); await page.waitForTimeout(600);
  const p0 = await parts(), id = p0.find(x => Math.abs(x[1][0] - 200) < 1 && Math.abs(x[1][2]) < 1)[0];
  // 從中間那支的料身往前拖、途中按 Ctrl
  const [x, y] = await scr([200 + 700, 27, 0]); await ev('appState.selectedObjs = []; renderAll(false)'); await page.waitForTimeout(300); /* 沒選取時直接拖料身（選取後會出現彩色箭頭，箭頭的情況在後面測） */
  const [x2, y2] = await scr([200 + 700, 27, 300]); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move((x + x2) / 2, (y + y2) / 2, { steps: 6 });
  await page.keyboard.press('Control'); await page.mouse.move(x2, y2, { steps: 6 }); await page.waitForTimeout(100);
  const dz = await ev(`bodyDrag && bodyDrag.on ? [bodyDrag.copy, Math.round(bodyDrag.main.m.position.z - bodyDrag.main.p0.z)] : null`); await page.mouse.up(); await page.waitForTimeout(400);
  ok(dz && dz[0] === true, '拖曳中按 Ctrl 變成複製', dz);
  const p1 = await parts(), T1 = JSON.parse(await ev('JSON.stringify(window.__T)')); ok(p1.length === p0.length + 1, '複製出 1 支', p1.length - p0.length);
  ok(T1.some(t => /打 \*5 按 Enter 可連排成 5 支/.test(t)), '提示說可以打 *5', T1.slice(-1));
  const c1 = p1.find(p => !p0.some(q => q[0] === p[0])), step = c1[1][2]; ok(Math.abs(step) > 50, '複本往前移了', step);
  await page.keyboard.type('*5'); await page.waitForTimeout(150); const live = await ev(`document.getElementById('toast-msg').textContent`); ok(/連排：\*5/.test(live), '打的時候提示「連排：*5」', live);
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  const p2 = await parts(), nw = p2.filter(p => !p0.some(q => q[0] === p[0])).map(p => p[1]).sort((a, b) => Math.sign(step) * (a[2] - b[2]));
  ok(nw.length === 5, '打 *5 Enter：共 5 支複本', nw.length); ok(nw.every((p, i) => Math.abs(p[2] - step * (i + 1)) < 0.6 && Math.abs(p[0] - 200) < 0.6), '等距排列（間距＝剛拖的距離）', nw.map(p => p[2]));
  ok(/已連排 5 份/.test(await ev(`document.getElementById('toast-msg').textContent`)), '提示已連排 5 份');
  if (process.env.DBG) console.log(await ev(`JSON.stringify([dcRep && dcRep.lv, getHistory(getCurrentItem().id).undo.length, dcRep && dcRep.sel, appState.selectedObjs.map(r => r.kind + '|' + r.id).sort().join()])`));
  await page.keyboard.type('/2'); if (process.env.DBG) console.log('T', await ev(`document.getElementById('toast-msg').textContent + ' / ' + (dcRep && dcRep.typed)`)); await page.keyboard.press('Enter'); await page.waitForTimeout(500); if (process.env.DBG) console.log('T2', await ev(`document.getElementById('toast-msg').textContent`));
  const p3 = await parts(), n3 = p3.filter(p => !p0.some(q => q[0] === p[0])).map(p => p[1][2]).sort((a, b) => Math.sign(step) * (a - b));
  ok(n3.length === 2 && Math.abs(n3[0] - step * 2.5) < 0.6 && Math.abs(n3[1] - step * 5) < 0.6, '再打 /2：整段（5 份的長度）分 2 等分，不疊加', n3);
  ok((await ev('appState.editStep')) === 3, '打 /2 的 2 不會切到步驟 2');
  await page.keyboard.press('Control+z'); await page.waitForTimeout(500); ok((await parts()).length === p0.length, 'Ctrl+Z 一次回到複製前', (await parts()).length);
  // 點別的地方後打 *5：不連排（不會吃掉按鍵）
  await page.mouse.click(x, y); await page.waitForTimeout(200); await page.keyboard.type('*5'); await page.keyboard.press('Enter'); await page.waitForTimeout(300); ok((await parts()).length === p0.length, '沒有剛複製時打 *5 不會做事');
  // 拉彩色箭頭時按 Ctrl 複製（用程式模擬箭頭拖曳）
  await ev(`(() => { const r = { kind: 'wood', id: '${id}' }; appState.selectedObjs = [r]; renderAll(false); const m = relMeshOf(r); transformControls.attach(m); transformControls.dispatchEvent({ type: 'dragging-changed', value: true }); gzCopy.on = true; m.position.x += 450; transformControls.dispatchEvent({ type: 'objectChange' }); transformControls.dispatchEvent({ type: 'dragging-changed', value: false }); })()`);
  await page.waitForTimeout(400); const g1 = await parts(); ok(g1.length === p0.length + 1, '箭頭 Ctrl 複製出 1 支', g1.length - p0.length);
  await page.keyboard.type('*3'); await page.keyboard.press('Enter'); ok((await ev('appState.editStep')) === 3, '打 *3 的 3 不會切到步驟 3'); await page.waitForTimeout(500);
  const g2 = (await parts()).filter(p => !p0.some(q => q[0] === p[0])).map(p => p[1][0]).sort((a, b) => a - b); ok(g2.length === 3 && g2.every((v, i) => Math.abs(v - (200 + 450 * (i + 1))) < 0.6), '箭頭複製後打 *3：往右 450 一支共 3 支', g2);
  await b.close(); console.log(`v120I pass ${P} fail ${F}`); process.exit(0);
})();
