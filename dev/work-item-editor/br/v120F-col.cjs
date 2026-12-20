// 120F 瀏覽器：天花依面材排遇 RC 柱（＋樑時選降到樑下），看最後畫面上留的提示
// 用法：T160=… node br/v120F-col.cjs   （HTML=… 可換別的版本比較）
const { room } = require('./lib.cjs');
(async () => {
  for (const [withBeam, mode] of [[false, ''], [true, ''], [true, 'ask'], [true, 'again']]) {
    const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } });
    await ev(`(() => { const it = getCurrentItem(); pushUndoSnapshot('x'); it.assemblyItems = []; it.site.push({ id: 'col', name: 'RC 柱', size: [400, 2600, 400], pos: [0, 0, 0] }); const c = it.site.find(x => x.id === 'col'); siteFit(it, c, 'bl', true); ${withBeam ? "it.site.push({ id: 'bm', name: 'RC 樑', beam: 1, size: [4000, 500, 300], pos: [0, 2350, 0] }); siteFit(it, it.site.find(x => x.id === 'bm'), 'back', true);" : ''} it.stock = it.stock || []; it.stock.push({ id: 'stx', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }); saveLibraryToStorage(); buildEditScene(); renderAll(); return JSON.stringify(it.site.filter(x => !x.room)); })()`).then(s => console.log('site', s));
    await ev('window.__T.length = 0; sfOpen()'); await page.waitForTimeout(500);
    const gen = async () => { await page.click('[data-rf^="m-sf|ceil"]'); await page.waitForTimeout(300);
      if (mode === 'ask') await page.evaluate(() => { const i = document.getElementById('m-sf-ath'); i.value = '2400'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
      await page.evaluate(() => document.querySelector('#modal-confirm, .modal-footer .btn-primary').click()); await page.waitForTimeout(800); };
    await gen();
    if (mode === 'again') { await page.waitForTimeout(3500); await ev('window.__T.length = 0; sfOpen()'); await page.waitForTimeout(500); await gen(); const r = await page.$('[data-dup="replace"]'); console.log('  問取代', !!r); if (r) await r.click(); }
    const bm = await page.$('[data-bm="a"]'); console.log(withBeam ? '有樑' : '只有柱', mode, '問樑的框', !!bm);
    if (bm) { await bm.click(); }
    const seen = [];
    for (let t = 0; t < 14; t++) { await page.waitForTimeout(500); const v = await page.evaluate(() => { const e = document.getElementById('toast'); return e.classList.contains('show') ? document.getElementById('toast-msg').textContent : ''; }); if (v && seen[seen.length - 1] !== v) seen.push(v); }
    console.log('  畫面上出現過的提示：'); seen.forEach(s => console.log('   -', s.slice(0, 160)));
    console.log('  全部 toast：', JSON.stringify(await ev('JSON.stringify(window.__T)')).slice(0, 900));
    await b.close();
  }
})();
