// 120I-2 瀏覽器：複製工具（C）沿 X 拖，複本端面靠近別支料的端面（差幾 mm）→ 吸過去對齊；按住 Alt 不吸；離很遠不吸
// 用法：T160=… node br/v120I-align.cjs   （HTML=… 可換別的版本比較）
const { room } = require('./lib.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
(async () => {
  const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } });
  const scr = async (p) => JSON.parse(await ev(`(() => { const v = new THREE.Vector3(${p.join(',')}).project(editCamera), r = editRenderer.domElement.getBoundingClientRect(); return JSON.stringify([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); })()`));
  await ev(`setEditCameraView('top')`); await page.waitForTimeout(600);
  const B = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.find(p => Math.abs(p.pos[0] - 200) < 1 && Math.abs(p.pos[2]) < 1))`)), A = JSON.parse(await ev(`JSON.stringify(objExtent(getCurrentItem(), { kind: 'wood', id: getCurrentItem().assemblyItems.find(p => Math.abs(p.pos[0] + 500) < 1).instanceId }))`)).max[0];
  const run = async (off, alt) => {
    await ev(`appState.selectedObjs = [{ kind: 'wood', id: '${B.instanceId}' }]; renderAll(false)`); await page.waitForTimeout(200); await ev('cpStart()'); await page.waitForTimeout(300);
    const g = [B.pos[0] + 300, 27, 0], [x, y] = await scr(g); await page.mouse.click(x, y); await page.waitForTimeout(300);
    const st = await ev('cp && cp.stage'); const p0 = JSON.parse(await ev('JSON.stringify(cp.p0.toArray())'));
    const want = A - (B.pos[0] + B.length / 2), [x2, y2] = await scr([p0[0] + want + off, p0[1], p0[2]]); if (alt) await page.keyboard.down('Alt'); await page.mouse.move(x2, y2, { steps: 8 }); await page.waitForTimeout(150);
    const r = JSON.parse(await ev(`JSON.stringify({ v: cp.vec.x, lock: cp.lock, tip: cpTip.textContent })`)); if (alt) await page.keyboard.up('Alt'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    return { st, want, ...r };
  };
  let r = await run(5); ok(r.st === 'move' && r.lock === 'x' && Math.abs(r.v - r.want) < 0.06, '差 5mm：吸到對面那支的端面', r); ok(/對齊「.*」的端面/.test(r.tip), '提示寫對齊哪支的端面', r.tip);
  r = await run(-6); ok(Math.abs(r.v - r.want) < 0.06, '差 -6mm（另一側）：也吸', r);
  r = await run(5, true); ok(Math.abs(r.v - r.want) > 2 && !/對齊/.test(r.tip), '按住 Alt：不吸', r);
  r = await run(300); ok(Math.abs(r.v - r.want - 300) < 2 && !/對齊/.test(r.tip), '差 300mm：不吸', r);
  await b.close(); console.log(`v120I-align pass ${P} fail ${F}`); process.exit(0);
})();
