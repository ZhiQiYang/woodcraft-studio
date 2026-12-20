// 120G 瀏覽器：第二十三輪低度問題（真的 DOM＋真的鍵盤）
// 用法：T160=… node br/v120G.cjs   （HTML=… 換舊版比較）
const { room } = require('./lib.cjs'); const fs = require('fs'), path = require('path'), os = require('os');
let P = 0, F = 0; const ok = (c, m, d) => { if (c) P++; else F++; console.log(c ? '✓' : '✗', m, d === undefined ? '' : JSON.stringify(d).slice(0, 300)); };
const T = async (ev) => JSON.parse(await ev('JSON.stringify(window.__T.splice(0))'));
(async () => {
  { const { b, page, ev } = await room({ vp: { width: 1440, height: 900 } });
    // 低 1：原料長度 0 → 不加、欄位改成 50；再按一次才加
    await page.click('.edit-step-btn[data-edit-step="1"]'); await page.waitForTimeout(400); await T(ev);
    const n0 = await ev('getCurrentItem().rawMaterials.length'); await page.click('#inp-raw-len'); await page.waitForTimeout(300); await page.fill('#inp-raw-len', '0'); await page.click('#btn-add-raw'); await page.waitForTimeout(300);
    let t = await T(ev); ok(await ev('getCurrentItem().rawMaterials.length') === n0 && await page.inputValue('#inp-raw-len') === '50' && t.some(x => /長度改成 50.*還沒加入/.test(x)), '低1 原料長度 0：不加，欄位改成 50，說還沒加入', t);
    await page.click('#btn-add-raw'); await page.waitForTimeout(300); ok(await ev('getCurrentItem().rawMaterials.length') === n0 + 1, '低1 看過再按一次：加入（長 50）', await ev('getCurrentItem().rawMaterials.slice(-1)[0].length'));
    await page.click('#inp-raw-len'); await page.waitForTimeout(300); await page.fill('#inp-raw-len', ''); await page.click('#btn-add-raw'); await page.waitForTimeout(300); ok(await ev('getCurrentItem().rawMaterials.length') === n0 + 1, '低1 長度空白：不加');
    await T(ev); await page.evaluate(() => { document.getElementById('inp-raw-len').value = '2424'; }); await page.click('#btn-add-raw'); await page.waitForTimeout(300); const t1 = await T(ev); ok(await ev('getCurrentItem().rawMaterials.length') === n0 + 2, '低1 正常數字：一次就加', { t1, vals: await page.evaluate(() => ['w', 'h', 'len', 'qty'].map(k => document.getElementById('inp-raw-' + k).value)) });
    await page.click('.edit-step-btn[data-edit-step="3"]'); await page.waitForTimeout(500); await T(ev);
    // 低 2：放角材打 700，Esc 一次就結束，長度回到打之前
    const L0 = await ev('(fgStart(), fgLast.len)'); await page.mouse.move(700, 450); await page.waitForTimeout(200);
    for (const k of '700') await page.keyboard.press(k); ok(await ev('fgLast.len') === 700, '低2 打 700：長度變 700');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); ok(await ev('!ghost') && await ev('fgLast.len') === L0, '低2 Esc 一次：結束放料、長度回到 ' + L0, { ghost: await ev('!!ghost'), len: await ev('fgLast.len') });
    // 低 5：放料中空步驟提示卡收起來
    await ev("(() => { const it = getCurrentItem(); pushUndoSnapshot('x'); it.assemblyItems = []; it.site.forEach(x => { x.hide = true; }); saveLibraryToStorage(); renderAll(false); return 1; })()"); await page.waitForTimeout(300);
    const vis = () => page.evaluate(() => getComputedStyle(document.getElementById('empty-guide')).display !== 'none');
    ok(await vis(), '低5 空的步驟：提示卡在'); await ev('fgStart()'); await page.waitForTimeout(300); ok(!(await vis()), '低5 放料中：提示卡收起來');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300); ok(await vis(), '低5 結束放料：提示卡回來');
    await ev("(() => { getCurrentItem().site.forEach(x => { x.hide = false; }); saveLibraryToStorage(); renderAll(false); return 1; })()");
    // 低 6：提示不蓋子步驟列
    await ev("showToast('測試提示')"); await page.waitForTimeout(700);
    const tr = await page.evaluate(() => { const a = document.getElementById('toast').getBoundingClientRect(), b = document.getElementById('substep-timeline').getBoundingClientRect(); return { tb: a.bottom, tt: b.top, h: b.height }; });
    ok(tr.h > 0 && tr.tb <= tr.tt + 1, '低6 提示的下緣在子步驟列上面', tr);
    // 低 3：透視工具重設全部
    await ev("(() => { appState.viewMode = 'overview'; renderAll(true); return 1; })()"); await page.waitForTimeout(500);
    await ev("(() => { if (!appState.stepDiff) toggleStepDiff(); setLeft(true); setAnno(false, true); setFx({ explode: 0.5, xray: true }); return 1; })()"); await page.waitForTimeout(300); await T(ev);
    await ev("document.getElementById('fx-reset').click()"); await page.waitForTimeout(300);
    const st3 = JSON.parse(await ev('JSON.stringify({ d: !!appState.stepDiff, l: !!leftVisible, a: !!annoVisible, e: viewFx.explode, x: !!viewFx.xray })'));
    ok(!st3.d && !st3.l && st3.a && !st3.e && !st3.x, '低3 重設：本步高亮、餘料清單關掉，標註顯示，爆炸／X 光歸零', st3);
    await ev("(() => { appState.viewMode = 'edit'; appState.editStep = 3; renderAll(true); return 1; })()"); await page.waitForTimeout(500);
    // 低 8：右側視圖
    await ev("setEditCameraView('side')"); await page.waitForTimeout(300); const lab = await page.evaluate(() => [...document.querySelectorAll('.cam-mode-pill')].map(e => e.textContent).join('|'));
    ok(/右側視圖/.test(lab) && !/・側視圖/.test(lab), '低8 視角標籤：右側視圖', lab); await ev("setEditCameraView('iso')").catch(() => {});
    // 低 16：貼牆放料按 H
    await T(ev); await ev('wlStart()'); await page.waitForTimeout(200); await page.mouse.move(700, 450); await ev('wl.h = 1200; wlLastH = 1200'); await page.keyboard.press('h'); await page.waitForTimeout(200);
    t = await T(ev); ok(t.some(x => /已解鎖高度/.test(x)) && await ev('wl && wl.h == null'), '低16 H：解鎖高度並提示', t); await page.keyboard.press('Escape');
    // 低 18：切子步驟後，提示框收起來
    await ev("(() => { const it = getCurrentItem(); if (it.assemblySteps.length < 2) { it.assemblySteps.push({ id: 'sx2', title: 'b' }); saveLibraryToStorage(); renderAll(false); } objTip.classList.add('show'); appState.activeSubStepId = it.assemblySteps[1].id; renderAll(false); return 1; })()"); await page.waitForTimeout(300);
    ok(!(await ev("objTip.classList.contains('show')")), '低18 切到別的子步驟：滑鼠提示框收起來');
    // 低 19：圖面選單的右邊留給箭頭
    const pr = await page.evaluate(() => { const s = document.getElementById('dw-sel'); return s ? parseFloat(getComputedStyle(s).paddingRight) : -1; }); ok(pr >= 24, '低19 圖面選單右邊留 24px 給箭頭', pr);
    // 低 11：陣列固定間距不寫範圍
    await page.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div id="__t11"><select id="m-arr-how"><option value="fill">a</option><option value="fix">b</option></select><span id="m-arr-reachtip">x</span></div>'); const s = document.getElementById('m-arr-how'); s.value = 'fix'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    ok(await page.evaluate(() => document.getElementById('m-arr-reachtip').style.display === 'none'), '低11 改成固定間距：範圍那句收起來'); await page.evaluate(() => document.getElementById('__t11').remove());
    // 低 20：匯入同名工項
    const ex = await ev('JSON.stringify(getCurrentItem())'), nm = await ev('getCurrentItem().name'), fp = path.join(os.tmpdir(), 'w120g-' + process.pid + '.json'); fs.writeFileSync(fp, ex);
    await page.setInputFiles('#file-import', fp); await page.waitForTimeout(1200); fs.unlinkSync(fp);
    const names = await ev('appState.library.map(x => x.name)'); ok(names.filter(x => x === nm).length === 1 && names.includes(nm + '（匯入）'), '低20 匯入同名：新的那張叫「…（匯入）」', names);
    // 低 24：拉伸打數字不留「不能再短」
    await ev("(() => { appState.activeItemId = appState.library.find(x => x.name === '" + nm + "').id; const it = getCurrentItem(); appState.activeSubStepId = it.assemblySteps[0].id; appState.viewMode = 'edit'; appState.editStep = 3; pushUndoSnapshot('x'); it.assemblyItems = []; partAdd(it, it.rawMaterials[0], 1000, [0, 1000, 0], [0, 0, 0], { stepId: appState.activeSubStepId }); saveLibraryToStorage(); renderAll(true); return 1; })()"); await page.waitForTimeout(500);
    const id = await ev('getCurrentItem().assemblyItems[0].instanceId');
    const sp = JSON.parse(await ev(`(() => { const v = new THREE.Vector3(495, 1000, 0).project(editCamera), r = editRenderer.domElement.getBoundingClientRect(); return JSON.stringify([r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]); })()`));
    await ev('stStart()'); await page.mouse.click(sp[0], sp[1]); await page.waitForTimeout(300);
    const s24 = await ev(`(() => { if (!st || !st.cands) return 'stage ' + (st && st.stage); const c = st.cands.find(c => c.a === 0 && c.sgn === 1); if (!c) return 'nocand'; stUse(c); st.delta = -2000; stClamp(-2000); stTipShow(); return st.note; })()`);
    for (const k of '300') await page.keyboard.press(k); await page.waitForTimeout(200); const tip = await ev('stTip.innerHTML');
    ok(/不能再短/.test(s24) && !/不能再短/.test(tip) && /1300/.test(tip), '低24 縮到底時寫「不能再短」，打 300（拉長）後這句不見', { s24, tip: tip.replace(/<[^>]+>/g, ' ').slice(0, 160) });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await b.close(); }
  // 低 22a：手機直式建房間後看得到整間
  { const { b, page, ev } = await room({ vp: { width: 390, height: 844 }, touch: true });
    await ev("(() => { try { siteFrame(); } catch (e) { return String(e); } return 1; })()"); await page.waitForTimeout(400);
    const inV = JSON.parse(await ev(`(() => { const B = roomBox(getCurrentItem()), pts = []; for (const x of [B.x0, B.x1]) for (const y of [B.y0, B.y0 + B.h]) for (const z of [B.z0, B.z1]) pts.push(new THREE.Vector3(x, y, z)); /* 室內的 8 個角（樓板、地板外緣比牆多出去，不算） */ editCamera.updateMatrixWorld(); const out = pts.map(p => p.clone().project(editCamera)).filter(v => Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02); return JSON.stringify({ n: pts.length, out: out.length }); })()`));
    ok(inV.out === 0, '低22a 390×844 房間框起來：室內 8 個角都在畫面裡', inV);
    // 低 23：按鈕列捲到最右邊，左邊出現 ‹
    const f = await page.evaluate(async () => { const pl = document.getElementById('edit-pills'); if (!pl) return null; pl.scrollLeft = pl.scrollWidth; await new Promise(r => setTimeout(r, 400)); const l = pl.querySelector('.pl-fade.l'), r = pl.querySelector('.pl-fade.r'); const d = (e) => e ? getComputedStyle(e).display : 'none'; return { sw: pl.scrollWidth, cw: pl.clientWidth, sl: pl.scrollLeft, l: d(l), r: d(r) }; });
    ok(f && (f.sw <= f.cw || (f.l !== 'none' && f.r === 'none')), '低23 捲到最右：左邊有 ‹、右邊沒有 ›', f);
    await b.close(); }
  console.log(`v120G pass ${P} fail ${F}`);
})();
