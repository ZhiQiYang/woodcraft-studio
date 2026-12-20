// 120J 瀏覽器：手機（390×844、觸控）建房間後關掉現場面板整間房還在畫面裡；放一支角材 → 放置 不會進牆角；電腦版依面材排骨架選地板自動填「每片面材內再分」
// 用法：T160=… node br/v120J.cjs   （HTML=… 可換別的版本比較；SHOT=資料夾 存截圖）
const { boot } = require('./lib.cjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const SHOT = process.env.SHOT;
const open = async (vp, touch) => { const r = await boot({ vp, touch }); const { page } = r;
  await page.evaluate(async () => { document.getElementById('btn-new-item').click(); await __wait(500); });
  await page.evaluate(async () => { await __click('~工項編輯'); await __wait(800); }).catch(() => {});
  await page.evaluate(async () => { (document.querySelector('#s3-step-3, [data-step="3"]') || __q('~施工子步驟') || __q('~3')).click(); await __wait(600); document.querySelector('[data-pal="site"]').click(); await __wait(600); document.getElementById('site-rw').value = 4000; document.getElementById('site-rd').value = 3000; document.getElementById('site-rh').value = 2600; document.querySelector('[data-site-act="room"]').click(); await __wait(900); });
  return r; };
const view = (ev) => ev(`(() => { const it = getCurrentItem(); let mx = 0; it.site.filter(x => !x.hide).forEach(x => { for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) { const q = new THREE.Vector3(x.pos[0] + a * x.size[0] / 2, x.pos[1] + b * x.size[1] / 2, x.pos[2] + c * x.size[2] / 2).project(editCamera); mx = Math.max(mx, Math.abs(q.x), Math.abs(q.y)); } }); return JSON.stringify({ mx: +mx.toFixed(3), h: editRenderer.domElement.clientHeight, cam: editCamera.position.toArray().map(Math.round) }); })()`).then(JSON.parse);
(async () => {
  { const { b, page, ev } = await open({ width: 390, height: 844 }, true);
    const a = await view(ev); await page.evaluate(async () => { [...document.querySelectorAll('[data-site-act="close"]')].find(x => x.offsetParent).click(); await __wait(900); });
    const c = await view(ev); if (SHOT) await page.screenshot({ path: SHOT + '/j-手機關掉現場面板.png' });
    ok(c.h > a.h + 100, '關掉面板後畫布變高', [a.h, c.h]); ok(c.mx <= 1, '關掉面板後整間房（含牆、樓板外框）都在畫面裡', c);
    // 自己轉過視角就不再自動對準
    await ev(`(() => { editCamera.position.set(1500, 2500, 2500); editOrbit.update(); })()`); const c0 = await view(ev);
    await page.setViewportSize({ width: 390, height: 700 }); await page.waitForTimeout(700); const c1 = await view(ev); ok(JSON.stringify(c0.cam) === JSON.stringify(c1.cam), '自己動過鏡頭後畫布再變：不會被拉回去', [c0.cam, c1.cam]);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    // 等角 → 放一支角材 1200、800 → 放置
    await ev(`setEditCameraView('iso')`); await page.waitForTimeout(400);
    for (const L of [1200, 800]) { await page.evaluate(() => document.querySelector('[data-pal="free"]').click()); await page.waitForTimeout(400); await page.fill('#pal-len', String(L)); await page.evaluate(() => document.querySelector('[data-pf="go"]').click()); await page.waitForTimeout(500); }
    const r = JSON.parse(await ev(`(() => { const it = getCurrentItem(), W = it.site.filter(x => /牆/.test(x.name)).map(x => ({ n: x.name, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })); return JSON.stringify(it.assemblyItems.map(p => { const e = objExtent(it, { kind: 'wood', id: p.instanceId }); return { L: p.length, pos: p.pos, in: W.filter(w => [0, 1, 2].every(k => Math.min(e.max[k], w.max[k]) - Math.max(e.min[k], w.min[k]) > 1.5)).map(w => w.n) }; })); })()`));
    if (SHOT) await page.screenshot({ path: SHOT + '/j-手機放置.png' });
    ok(r.length === 2, '放了兩支', r); ok(r.every(x => !x.in.length), '兩支都不在牆裡', r);
    const iss = JSON.parse(await ev(`JSON.stringify(computeStructureIssues(getCurrentItem()).map(x => x.text || x.msg || x.title || '').filter(t => /穿入現場/.test(t)))`)); ok(!iss.length, '健檢沒有穿入牆', iss);
    await b.close(); }
  { const { b, page, ev } = await open({ width: 1440, height: 900 }, false);
    await page.keyboard.press('Escape'); await ev('sfOpen()'); await page.waitForTimeout(500);
    const f = await page.evaluate(async () => { const b = [...document.querySelectorAll('[data-rf]')].find(x => /\|floor\|/.test(x.dataset.rf)); b.click(); await __wait(300); return document.getElementById('m-sf-sub').value; });
    ok(Number(f) > 0 && Number(f) <= 450, '選地板：「每片面材內再分」自動填（≤ 450）', f);
    const c = await page.evaluate(async () => { const b = [...document.querySelectorAll('[data-rf]')].find(x => /\|ceil\|/.test(x.dataset.rf)); b.click(); await __wait(300); return document.getElementById('m-sf-sub').value; }); ok(Number(c) > 0, '天花照舊自動填', c);
    const w = await page.evaluate(async () => { const b = [...document.querySelectorAll('[data-rf]')].find(x => /\|back\|/.test(x.dataset.rf)); b.click(); await __wait(300); return document.getElementById('m-sf-sub').value; }); ok(w === '', '後牆（直立面）照舊不自動填', w);
    if (SHOT) await page.screenshot({ path: SHOT + '/j-地板再分.png' });
    await b.close(); }
  console.log(`v120J pass ${P} fail ${F}`); process.exit(0);
})();
