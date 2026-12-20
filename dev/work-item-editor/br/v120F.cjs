// 120F 瀏覽器：(4) 骨架點一支料 → 按「選整組」→ Shift+→，整組（含模數連動的橫撐、面材）一起動
//              (1) 拉伸工具：真的鍵盤打 800 + Enter，不穿過後牆
// 用法：T160=… node br/v120F.cjs   （HTML=… 換舊版比較）
const { room } = require('./lib.cjs');
let P = 0, F = 0; const ok = (c, m, d) => { if (c) P++; else F++; console.log(c ? '✓' : '✗', m, d === undefined ? '' : JSON.stringify(d)); };
(async () => {
  const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } });
  await ev(`(() => { const it = getCurrentItem(); pushUndoSnapshot('x'); it.assemblyItems = []; it.stock = it.stock || []; it.stock.push({ id: 'stx', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }); saveLibraryToStorage(); buildEditScene(); renderAll(); return 1; })()`);
  await ev('sfOpen()'); await page.waitForTimeout(400); await page.click('[data-rf^="m-sf|ceil"]'); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelector('#modal-confirm, .modal-footer .btn-primary').click()); await page.waitForTimeout(3500);
  const snap = () => ev('JSON.stringify({ w: getCurrentItem().assemblyItems.map(p => [p.instanceId, p.name, p.pos[0]]), l: getCurrentItem().extraLayers.map(l => l.pos[0]) })').then(JSON.parse);
  const s0 = await snap(); ok(s0.w.length > 10, '產生天花骨架', s0.w.length);
  await ev(`(() => { const r = getCurrentItem().modRules.find(r => (r.rails || []).length); appState.selectedObjs = [{ kind: 'wood', id: r.rails[0] }]; inspOpen = true; refreshStep3SelectionUI(); renderAll(false); return 1; })()`); await page.waitForTimeout(400);
  const gb = await page.$('[data-grp-all]'); ok(!!gb, '小條有「選整組」'); if (gb) await gb.click(); await page.waitForTimeout(400);
  const nSel = await ev('appState.selectedObjs.length'); ok(nSel >= s0.w.length, '選到整組', { nSel, all: s0.w.length + s0.l.length });
  await ev('window.__T.length = 0'); await page.mouse.move(700, 450); await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  await page.keyboard.down('Shift'); await page.keyboard.press('ArrowRight'); await page.keyboard.up('Shift'); await page.waitForTimeout(1200);
  const s1 = await snap(), T = JSON.parse(await ev('JSON.stringify(window.__T)'));
  const stay = s1.w.filter(([id, n, x]) => { const o = s0.w.find(q => q[0] === id); return o && Math.abs(x - o[2] - 100) > 0.6; });
  ok(s1.w.length === s0.w.length && !stay.length, 'Shift+→：每一支料都往右 100（含模數連動的橫撐）', stay.map(x => x[1]));
  const lx = s1.l.slice().sort((a, b) => a - b), want = s0.l.map(x => x + 100).sort((a, b) => a - b);
  ok(lx.length === want.length && lx.every((v, i) => Math.abs(v - want[i]) < 0.6), '面材也往右 100', { before: s0.l, after: s1.l });
  ok(!T.some(t => /解除連動|不能單獨移動/.test(t)), '沒有「要先解除連動」的提示', T);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(600); const s2 = await snap();
  ok(s2.w.every(([id, , x]) => { const o = s0.w.find(q => q[0] === id); return o && Math.abs(x - o[2]) < 0.6; }), 'Ctrl+Z 一次整組回原位');
  await b.close();

  // (1) 拉伸打數字：真的鍵盤
  const r2 = await room({ vp: { width: 1440, height: 900 } }); const pg = r2.page, ev2 = r2.ev;
  const id = await ev2(`(() => { const it = getCurrentItem(); pushUndoSnapshot('x'); it.assemblyItems = []; const raw = it.rawMaterials[0]; const p = partAdd(it, raw, 1465, [0, 1000, -732.5], [0, Math.PI / 2, 0], { stepId: appState.activeSubStepId }); saveLibraryToStorage(); buildEditScene(); renderAll(); return p.instanceId; })()`);
  const back = await ev2(`(() => { const w = getCurrentItem().site.find(x => /後牆/.test(x.name)); return w.pos[2] + w.size[2] / 2; })()`);
  const sp = JSON.parse(await ev2(`(() => { const v = new THREE.Vector3(0, 1016, -1440).project(editCamera), r = editRenderer.domElement.getBoundingClientRect(); return JSON.stringify([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); })()`));
  await ev2('stStart()'); await pg.waitForTimeout(200); await pg.mouse.move(sp[0], sp[1]); await pg.waitForTimeout(150); await pg.mouse.click(sp[0], sp[1]); await pg.waitForTimeout(300);
  const stg = await ev2(`(() => { if (!st || !st.cands) return 'stage ' + (st && st.stage); const c = st.cands.find(c => c.a === 2 && c.sgn === -1); if (!c) return 'no cand ' + JSON.stringify(st.cands.map(c => [c.a, c.sgn])); stUse(c); return 'ok'; })()`);
  ok(stg === 'ok', '真的點到料的後端、選往後拉', { stg, sp });
  await ev2('window.__T.length = 0'); await pg.mouse.move(700, 450);
  for (const k of '800') await pg.keyboard.press(k); await pg.waitForTimeout(200);
  const tip = await ev2('stTip.innerHTML'); ok(/會撞到牆/.test(tip), '打 800：游標旁提示會撞到牆', tip.replace(/<[^>]+>/g, ' ').slice(0, 200));
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(500);
  const ex = await ev2(`(() => { const it = getCurrentItem(); return it.assemblyItems.map(p => objExtent(it, { kind: 'wood', id: p.instanceId }).min[2]); })()`), T2 = JSON.parse(await ev2('JSON.stringify(window.__T)'));
  ok(Math.min(...ex) >= back - 0.6, 'Enter 之後料的後端沒有穿過後牆面', { min: Math.min(...ex), wall: back });
  ok(T2.some(t => /前面有牆擋住/.test(t)), '提示前面有牆擋住', T2);
  await r2.b.close();
  console.log(`v120F pass ${P} fail ${F}`);
})();
