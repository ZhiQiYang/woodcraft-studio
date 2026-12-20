// 120H 瀏覽器：用畫面上的「依面材排骨架」對話框做天花，房間角落有 RC 柱（有沒有樑（對話框裡的樑做法照預設；降到樑下、做到樑邊兩種在 rv120/H/t120H.mjs 測）、再產生一次取代），看有沒有穿柱、提示、截圖
// 用法：T160=… node br/v120H.cjs   （HTML=… 可換別的版本比較；SHOT=資料夾 存截圖）
const { room } = require('./lib.cjs'); const path = require('path');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
(async () => {
  for (const [withBeam, mode] of [[false, ''], [true, 'beam'], [false, 'again'], [false, 'floor'], [false, 'back']]) {
    const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } }), tag = `${withBeam ? '樑＋柱' : '柱'}${mode ? '／' + mode : ''}`;
    await ev(`(() => { const it = getCurrentItem(); pushUndoSnapshot('x'); it.assemblyItems = []; it.site.push({ id: 'col', name: 'RC 柱', size: [400, 2600, 400], pos: [0, 0, 0] }); siteFit(it, it.site.find(x => x.id === 'col'), 'bl', true); ${withBeam ? "it.site.push({ id: 'bm', name: 'RC 樑', beam: 1, size: [4000, 500, 300], pos: [0, 2350, 0] }); siteFit(it, it.site.find(x => x.id === 'bm'), 'back', true);" : ''} it.stock = it.stock || []; it.stock.push({ id: 'stx', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }); saveLibraryToStorage(); buildEditScene(); renderAll(); })()`);
    const gen = async () => { await ev('window.__T.length = 0; sfOpen()'); await page.waitForTimeout(500); await page.click('[data-rf^="m-sf|' + (mode === 'floor' || mode === 'back' ? mode : 'ceil') + '"]'); await page.waitForTimeout(300); if (withBeam) await page.evaluate(() => { const i = document.getElementById('m-sf-ath'); i.value = '2400'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); await page.evaluate(() => document.querySelector('#modal-confirm, .modal-footer .btn-primary').click()); await page.waitForTimeout(800);
      const bm = await page.$('[data-bm="' + (mode === 'b' ? 'b' : 'a') + '"]'); if (bm) { await bm.click(); await page.waitForTimeout(800); } };
    await gen(); if (mode === 'again') { await page.waitForTimeout(3000); await gen(); const r = await page.$('[data-dup="replace"]'); ok(!!r, tag + '：問要不要取代'); if (r) { await r.click(); await page.waitForTimeout(800); } }
    await page.waitForTimeout(3200);
    const r = JSON.parse(await ev(`JSON.stringify((() => { const it = getCurrentItem(), C = (it.site || []).filter(x => !x.hide && /柱/.test(x.name || '')).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), ov = b => C.some(c => [0,1,2].every(k => Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 0.5));
      return { n: it.assemblyItems.length, w: it.assemblyItems.filter(p => ov(objExtent(it, { kind: 'wood', id: p.instanceId }))).map(p => p.name), l: it.extraLayers.filter(l => ov(objExtent(it, { kind: 'layer', id: l.id }))).map(l => l.name), col: it.assemblyItems.filter(p => p.col).length, lcol: it.extraLayers.filter(l => l.col).length, iss: computeStructureIssues(it).map(x => x.text || '').filter(t => /柱/.test(t)) }; })())`));
    const T = JSON.parse(await ev('JSON.stringify(window.__T)'));
    ok(r.n > 10 && !r.w.length && !r.l.length, tag + '：沒有料或板穿進柱子', r); ok(r.col > 0 && r.lcol > 0, tag + '：有截到柱邊、挖柱位', r); ok(!r.iss.length, tag + '：結構健檢沒有穿入柱子', r.iss);
    ok(T.some(t => /遇到「RC 柱」已自動避開/.test(t)), tag + '：完成提示寫避開柱子', T); ok(!T.some(t => /穿進「RC 柱」/.test(t)), tag + '：沒有穿進柱子的提醒', T.filter(t => /穿進/.test(t)));
    if (process.env.SHOT && !mode) { await ev(`(() => { getCurrentItem().site.forEach(x => { if (/天花樓板/.test(x.name)) x.hide = true; }); appState.selectedObjs = []; buildEditScene(); setEditCameraView('top'); })()`); await page.waitForTimeout(800); await page.screenshot({ path: path.join(process.env.SHOT, 'h120-top.png') });
      await ev(`setEditCameraView('iso')`); await page.waitForTimeout(800); await page.screenshot({ path: path.join(process.env.SHOT, 'h120-iso.png') }); }
    await b.close();
  }
  console.log(`v120H pass ${P} fail ${F}`); process.exit(0);
})();
