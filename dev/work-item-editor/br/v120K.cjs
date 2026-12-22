// 120K 瀏覽器：真的重新整理頁面（page.reload）後避柱骨架不變、照樣會更新；手機放料在地板上；連排不跳「已復原」；提示框不被畫布右側切掉
// 用法：T160=… node br/v120K.cjs   （HTML=… 可換別的版本比較；SHOT=資料夾 存截圖）
const { boot, room } = require('./lib.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400)); } };
const SHOT = process.env.SHOT;
const T3 = async (page) => { await page.evaluate(async () => { document.getElementById('btn-new-item').click(); await __wait(500); }); await page.evaluate(async () => { await __click('~工項編輯'); await __wait(800); }).catch(() => {}); await page.evaluate(async () => { (document.querySelector('#s3-step-3, [data-step="3"]') || __q('~施工子步驟') || __q('~3')).click(); await __wait(500); }); };
const T = 150, SITE = [['房間・地板', [0, -75, 0], [4300, 150, 3300]], ['房間・天花樓板', [0, 2675, 0], [4300, 150, 3300]], ['房間・後牆', [0, 1300, -1575], [4300, 2600, 150]], ['房間・左牆', [-2075, 1300, 0], [150, 2600, 3000]]].map((r, i) => ({ id: 's' + i, room: 1, name: r[0], pos: r[1], size: r[2] }));
const COL = (x, z, s = 400) => ({ id: 'col', name: 'RC 柱', pos: [x, 1300, z], size: [s, 2600, s] });
const PL = { ceil: { L: 4000, W: 3000, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH: 2400 } }, floor: { L: 4000, W: 3000, plane: { tilt: 0, yaw: 90, spin: 0, roll: false, at: 'floor', atH: 0 } } };
(async () => {
  { const { b, page, ev } = await boot({ vp: { width: 1440, height: 900 } });
    const build = async (site, at) => { await T3(page); await ev(`(() => { const it = getCurrentItem(); it.site = ${JSON.stringify(site)}; it.stock = [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }]; saveLibraryToStorage(); renderAll(false); const r = it.rawMaterials[0].id; frameBuild({ st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, fx: true, ...${JSON.stringify(PL[at])}, ra: r, rb: r }); })()`); await page.waitForTimeout(700); };
    const st = async () => JSON.parse(await ev(`(() => { const it = getCurrentItem(); return JSON.stringify({ nm: it.name, iss: computeStructureIssues(it).map(x => x.text).slice(0, 4), col: [it.modRules.filter(r => r.col).length, it.assemblyItems.filter(p => p.col || p.colOf).length, it.extraLayers.filter(l => l.col || l.colOf).length, it.fasteners.filter(f => f.col).length, (it.colHid || []).length], sig: JSON.stringify([it.assemblyItems.map(p => [p.instanceId, p.length, p.pos]), it.extraLayers.map(l => [l.id, l.w, l.d, l.pos]), it.fasteners.map(f => [f.id, f.pos]), it.cutRequests.map(c => [c.id, c.qty, c.targetLength]), it.stock.map(s => [s.id, s.qty]), it.rawMaterials.map(r => [r.id, r.qty])]) }); })()`));
    const geo = async () => ev(`(() => { const it = getCurrentItem(), k = v => Math.round(v); return JSON.stringify([it.assemblyItems.map(p => [k(p.length), ...p.pos.map(k)].join()).sort(), it.extraLayers.map(l => [k(l.w), k(l.d), ...l.pos.map(k)].join()).sort(), it.fasteners.length]); })()`);
    const reload = async () => { await page.reload(); await page.waitForFunction(() => window.__booted, null, { timeout: 30000 }); await page.waitForTimeout(700); };
    const mv = async (c) => { await ev(`(() => { const it = getCurrentItem(); it.site = it.site.filter(x => x.id !== 'col'); ${c ? `it.site.push(${JSON.stringify(c)});` : ''} saveLibraryToStorage(); renderAll(false); })()`); await page.waitForTimeout(400); };
    const same = async (n) => { const a = await st(); await reload(); const c = await st(); ok(a.nm === c.nm && a.sig === c.sig, `${n}：重新整理後料、板、固定點、備料都不變`, [a.col, c.col]); ok(JSON.stringify(a.col) === JSON.stringify(c.col), `${n}：避柱記號都在`, [a.col, c.col]); ok(!c.iss.length, `${n}：重新整理後健檢沒有異常`, c.iss); return c; };
    await build(SITE, 'ceil'); const full = await geo(); await same('沒有柱子的天花');
    await build([...SITE, COL(-1800, -1300)], 'ceil'); const a0 = await st(); ok(a0.col[0] > 0 && a0.col[1] > 0 && a0.col[2] > 0, '有避柱', a0.col);
    if (SHOT) await page.screenshot({ path: SHOT + '/k-重新整理前.png' }); await same('左後角柱'); if (SHOT) await page.screenshot({ path: SHOT + '/k-重新整理後.png' }); await same('左後角柱第二次');
    await mv(COL(-300, 584)); let c = await st(); ok(!c.iss.length, '重新整理後柱子移到中間：照樣避開', c.iss); await same('柱子在中間');
    const sp = JSON.parse(await ev(`JSON.stringify((() => { const p = getCurrentItem().assemblyItems.find(p => p.spOff && !p.col && !p.colOf); return p.pos; })())`)); await mv(COL(sp[0], sp[2], 1000)); c = await st(); ok(c.col[4] > 0, '大柱包住補強料：收起來', c.col); await same('大柱（有收起來的補強料）');
    await mv(null); ok(await geo() === full, '重新整理後把柱子刪掉：和沒有柱子時完全一樣'); await same('刪掉柱子後');
    await build([...SITE, COL(-1800, -1300)], 'floor'); await same('地板遇柱');
    await b.close(); }
  { const { b, page, ev } = await boot({ vp: { width: 390, height: 844 }, touch: true }); await T3(page); await ev(`(() => { getCurrentItem().site = ${JSON.stringify(SITE)}; saveLibraryToStorage(); renderAll(false); setEditCameraView('iso'); })()`);
    for (const L of [1200, 800]) { await page.evaluate(() => document.querySelector('[data-pal="free"]').click()); await page.waitForTimeout(400); await page.fill('#pal-len', String(L)); await page.evaluate(() => document.querySelector('[data-pf="go"]').click()); await page.waitForTimeout(500); }
    await ev(`addLayerToCurrentSub({ name: '夾板', w: 600, h: 18, d: 400 })`); await page.waitForTimeout(300);
    const r = JSON.parse(await ev(`(() => { const it = getCurrentItem(); return JSON.stringify({ y: [...it.assemblyItems.map(p => objExtent(it, { kind: 'wood', id: p.instanceId }).min[1]), ...it.extraLayers.map(l => objExtent(it, { kind: 'layer', id: l.id }).min[1])], iss: computeStructureIssues(it).map(x => x.text) }); })()`));
    ok(r.y.length === 3 && r.y.every(y => Math.abs(y) < 0.1), '手機放兩支料、一片板：底面都在地板 Y 0', r); ok(!r.iss.length, '健檢沒有懸空、穿插、穿牆', r.iss); if (SHOT) await page.screenshot({ path: SHOT + '/k-手機放料.png' }); await b.close(); }
  { const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } }); const scr = async (p) => JSON.parse(await ev(`(() => { const v = new THREE.Vector3(${p.join(',')}).project(editCamera), r = editRenderer.domElement.getBoundingClientRect(); return JSON.stringify([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); })()`));
    await ev(`setEditCameraView('top')`); await page.waitForTimeout(600);
    const B = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.find(p => Math.abs(p.pos[0] - 200) < 1 && Math.abs(p.pos[2]) < 1))`));
    // 低 4：先把對齊的料名弄長，鏡頭移到料在畫布右側
    await ev(`(() => { const it = getCurrentItem(); it.assemblyItems[0].name = '很長的料名稱用來看提示框會不會被切掉 2424mm'; const t = editOrbit.target, d = -1700; t.x += d; editCamera.position.x += d; editOrbit.update(); appState.selectedObjs = [{ kind: 'wood', id: '${B.instanceId}' }]; renderAll(false); cpStart(); })()`); await page.waitForTimeout(400);
    const A = JSON.parse(await ev(`JSON.stringify(objExtent(getCurrentItem(), { kind: 'wood', id: getCurrentItem().assemblyItems[0].instanceId }))`)).max[0], g = [B.pos[0] + 900, 27, 0], [x, y] = await scr(g); await page.mouse.click(x, y); await page.waitForTimeout(300);
    const p0 = JSON.parse(await ev('JSON.stringify(cp && cp.p0 ? cp.p0.toArray() : null)')); ok(!!p0, '複製工具抓到料'); const want = A - (B.pos[0] + B.length / 2), [x2, y2] = await scr([p0[0] + want + 5, p0[1], p0[2]]); await page.mouse.move(x2, y2, { steps: 8 }); await page.waitForTimeout(200);
    const q = JSON.parse(await ev(`(() => { const a = cpTip.getBoundingClientRect(), w = editCanvasWrap.getBoundingClientRect(); return JSON.stringify({ t: cpTip.textContent, l: a.left - w.left, r: w.right - a.right, sw: cpTip.scrollWidth - cpTip.clientWidth, mx: ${x2} - w.left, w: w.width }); })()`));
    ok(/對齊「很長/.test(q.t), '有對齊提示', q); ok(q.r >= 0 && q.l >= 0 && q.sw <= 1, '提示框整個都在畫布裡', q); if (SHOT) await page.screenshot({ path: SHOT + '/k-提示框.png' });
    // 低 3：複製工具 *3、拖曳複製 *3 → 沒有「已復原」
    await page.mouse.click(x2, y2); await page.waitForTimeout(300); await ev('window.__T.length = 0'); await page.keyboard.type('*3'); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    let t = JSON.parse(await ev('JSON.stringify(window.__T.splice(0))')); ok(t.some(m => /已複製 3 件/.test(m)) && !t.some(m => /已復原/.test(m)), '複製工具 *3：沒有跳「已復原」', t);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await ev(`(() => { const it = getCurrentItem(), p = it.assemblyItems[0], r = [{ kind: 'wood', id: p.instanceId }]; pushUndoSnapshot('拖曳複製'); appState.selectedObjs = cloneMoved(it, [{ r: r[0], d: p, pos: p.pos.map((v, i) => v + (i === 1 ? 300 : 0)) }]); saveLibraryToStorage(); renderAll(false); dcRemember(it, r, [0, 300, 0]); window.__T.length = 0; dcGo('*3'); })()`);
    t = JSON.parse(await ev('JSON.stringify(window.__T.splice(0))')); ok(t.some(m => /已連排 3 份/.test(m)) && !t.some(m => /已復原/.test(m)), '拖曳複製 *3：沒有跳「已復原」', t);
    await ev('performUndo()'); t = JSON.parse(await ev('JSON.stringify(window.__T.splice(0))')); ok(t.some(m => /已復原：拖曳複製/.test(m)), '自己按復原：照樣有提示', t); await b.close(); }
  console.log(`v120K pass ${P} fail ${F}`); process.exit(0);
})().catch(e => { console.log('✗ 例外', e.stack); console.log(`v120K pass ${P} fail ${F + 1}`); process.exit(1); });
