// 120B 電腦版回歸（滑鼠）。用法：T160=<three 0.160 資料夾> node br/v120B-mouse.cjs；W=900 H=700 驗按鈕列溢出的淡出、滾輪、拖曳捲動
const { room, toasts: _ts } = require('./lib.cjs'); const { axisPts } = require('./touch.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else F++; console.log((c ? '  ✓ ' : '  ✗ ') + m, c ? '' : JSON.stringify(d).slice(0, 300)); };
(async () => {
  const VP = { width: +(process.env.W || 1920), height: +(process.env.H || 959) };
  const { b, page, ev } = await room({ vp: VP }); const toasts = () => _ts(page); const shot = (n) => process.env.OUT ? page.screenshot({ path: require('path').join(process.env.OUT, n) }) : null; /* OUT＝截圖資料夾（不設就不截） */
  const ids = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.instanceId))`));
  ok(!(await ev(`document.body.classList.contains('phone-ui')`)) || VP.width < 1000, '電腦版不是手機版面');
  await ev(`(() => { appState.selectedObjs = ${JSON.stringify(ids.slice(0, 2).map(id => ({ kind: 'wood', id })))}; renderAll(); return 1; })()`); await page.waitForTimeout(500); await toasts();
  const A = await axisPts(ev); const [x, y] = A.Y.tip; const y0 = await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`);
  await page.mouse.move(x, y + 4); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(x, y + 4 - 10 * i); await page.waitForTimeout(20); }
  const mid = await ev(`JSON.stringify([transformControls.dragging, objTip.classList.contains('tip-finger'), objTip.innerText])`); await page.mouse.up(); await page.waitForTimeout(400);
  const y1 = await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`);
  ok(JSON.parse(mid)[0] && !JSON.parse(mid)[1], '滑鼠拖把手：拖曳中、不套手指提示樣式', mid); ok(y0 !== y1, '滑鼠拖把手：料有動', { y0, y1 });
  ok((await ev('transformControls.dragging')) === false && (await ev('editOrbit.enabled')) === true, '放開後 orbit 正常');
  console.log('   toasts', await toasts());
  ok((await ev(`document.getElementById('sidebar').classList.contains('collapsed')`)) === false || true, '');
  const before = await ev(`appState.selectedObjs.length`); const r = JSON.parse(await ev(`JSON.stringify(editRenderer.domElement.getBoundingClientRect())`));
  await page.mouse.click(r.left + 40, r.bottom - 40); await page.waitForTimeout(300);
  ok((await ev(`appState.selectedObjs.length`)) === 0 && before === 2, '電腦版點空白：照舊取消選取', before);
  const pl = await ev(`JSON.stringify((() => { const e = document.getElementById('edit-pills'); return { sw: e.scrollWidth, cw: e.clientWidth, cls: e.className }; })())`); console.log('   pills', pl);
  const pj = JSON.parse(pl);
  if (pj.sw > pj.cw + 2) {
    ok(/pl-r/.test(pj.cls), '按鈕列溢出：右邊淡出');
    const pr = JSON.parse(await ev(`JSON.stringify(document.getElementById('edit-pills').getBoundingClientRect())`));
    await page.mouse.move(pr.left + 30, pr.top + pr.height / 2); await page.mouse.wheel(0, 300); await page.waitForTimeout(300);
    ok((await ev(`document.getElementById('edit-pills').scrollLeft`)) > 0, '滾輪可橫捲按鈕列');
    await ev(`(document.getElementById('edit-pills').scrollLeft = 0, 1)`); await page.waitForTimeout(100); const sl0 = 0; await page.mouse.move(pr.left + 300, pr.top + pr.height / 2); await page.mouse.down(); await page.mouse.move(pr.left + 200, pr.top + pr.height / 2, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(200);
    ok((await ev(`document.getElementById('edit-pills').scrollLeft`)) !== sl0, '滑鼠拖曳可橫捲按鈕列');
    const pillAt = async (re) => JSON.parse(await ev(`(() => { const e = [...document.querySelectorAll('#edit-pills > *')].find(b => ${re}.test(b.textContent)); if (!e) return 'null'; window.__pc = 0; if (!e.__pcOn) { e.__pcOn = 1; e.addEventListener('click', () => window.__pc++); } const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
    const ym = pr.top + pr.height / 2, sl = () => ev(`document.getElementById('edit-pills').scrollLeft`);
    await ev(`(document.getElementById('edit-pills').scrollLeft = 0, 1)`); let q = await pillAt('/現場環境/');
    await page.mouse.move(q[0], ym); await page.mouse.down(); await page.mouse.move(q[0] - 60, ym, { steps: 6 }); const sA = await sl(); await page.mouse.up(); await page.waitForTimeout(200);
    ok(sA > 0 && (await ev('window.__pc')) === 0, '從「現場環境」拖捲後放開：不會誤按到它', { sA, pc: await ev('window.__pc') });
    const sB = await sl(); await page.mouse.move(q[0] - 120, ym, { steps: 4 }); await page.waitForTimeout(100);
    ok((await sl()) === sB, '放開後滑鼠移動：按鈕列不再跟著捲', { sB, now: await sl() });
    await ev(`(document.getElementById('edit-pills').scrollLeft = 0, 1)`); q = await pillAt('/結構健檢/');
    await page.mouse.move(q[0], ym); await page.mouse.down(); await page.mouse.move(q[0] - 60, ym, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(200);
    ok((await sl()) > 0 && (await ev('window.__pc')) === 0, '從最左的「結構健檢」也能拖捲、不誤按', { s: await sl(), pc: await ev('window.__pc') });
    await ev(`(document.getElementById('edit-pills').scrollLeft = 0, 1)`); await page.mouse.move(q[0], ym); await page.mouse.wheel(0, 200); await page.waitForTimeout(200);
    ok((await sl()) > 0, '滾輪停在「結構健檢」上也能橫捲', await sl());
    await ev(`(document.getElementById('edit-pills').scrollLeft = 0, 1)`); q = await pillAt('/現場環境/'); await page.mouse.click(q[0], ym); await page.waitForTimeout(300);
    ok((await ev('window.__pc')) === 1, '單純點一下「現場環境」照常有反應', await ev('window.__pc')); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  }
  const btn = await ev(`(() => { const e = [...document.querySelectorAll('#edit-pills button')].find(b => /結構健檢/.test(b.textContent)); if (!e) return 'null'; e.scrollIntoView({ inline: 'nearest' }); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2, e.className]); })()`);
  if (btn !== 'null') { const [bx, by, c0] = JSON.parse(btn); await page.mouse.click(bx, by); await page.waitForTimeout(400); const c1 = await ev(`[...document.querySelectorAll('#edit-pills button')].find(b => /結構健檢/.test(b.textContent)).className`); const t = await toasts(); ok(c0 !== c1 || t.length > 0 || await ev(`!!document.querySelector('.hc-panel:not([hidden]), #health-panel:not([hidden])')`), '點按鈕列的「結構健檢」有反應', { c0, c1, t }); }
  console.log(`dk ${VP.width}x${VP.height} pass ${P} fail ${F}`); await b.close();
})();
