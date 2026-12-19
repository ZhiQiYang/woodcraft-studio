// 120B 手機版瀏覽器驗證（觸控）。用法：T160=<three 0.160 資料夾> W=540 H=1104 node br/v120B-touch.cjs（也跑 390×844、844×390；橫向的小卡／小條重疊列為「已知」）
const { room, toasts: _ts } = require('./lib.cjs'); const { tl, axisPts } = require('./touch.cjs');
let P = 0, F = 0; const LAND = +(process.env.W || 540) > +(process.env.H || 1104), KNOWN = LAND ? /小條不和小卡重疊|直式手機/ : /^$/;
const ok = (c, m, d = '') => { if (!c && KNOWN.test(m)) { console.log('  ～ 已知（橫向）' + m, JSON.stringify(d).slice(0, 200)); return; } if (c) P++; else F++; console.log((c ? '  ✓ ' : '  ✗ ') + m, c ? '' : JSON.stringify(d).slice(0, 300)); };
const ovl = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
(async () => {
  const VP = { width: +(process.env.W || 540), height: +(process.env.H || 1104) };
  const { b, page, ev } = await room({ vp: VP, touch: true }); const toasts = () => _ts(page); const proj = async (p) => JSON.parse(await ev(`(() => { const rc = editRenderer.domElement.getBoundingClientRect(); editCamera.updateMatrixWorld(true); const q = new THREE.Vector3(${p}).project(editCamera); return JSON.stringify([(q.x + 1) / 2 * rc.width + rc.left, (1 - q.y) / 2 * rc.height + rc.top]); })()`)); const shot = (n) => process.env.OUT ? page.screenshot({ path: require('path').join(process.env.OUT, n) }) : null; /* OUT＝截圖資料夾（不設就不截） */ const T = await tl(page);
  const rect = async (sel) => JSON.parse(await ev(`(() => { const e = ${sel}; if (!e) return 'null'; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' ? JSON.stringify({ l: r.left, t: r.top, r: r.right, b: r.bottom }) : 'null'; })()`));
  const peek = () => rect(`document.querySelector('#right-inspector.peek.visible')`), gp = () => rect('guidePanel'), chip = () => rect(`document.getElementById('mode-chip')`);
  const ids = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.instanceId))`));
  await ev(`(() => { getCurrentItem().assemblyItems.splice(2); saveLibraryToStorage(); renderAll(); return 1; })()`); await page.waitForTimeout(400); await toasts();
  console.log('1 選取小卡 vs 參考線小條');
  { const [x, y] = await proj('-500,27,-800'); await T.tap(x, y); }
  ok((await ev('appState.selectedObjs.length')) === 1, '點一支料＝選到 1 支');
  await ev(`(document.querySelector('[data-pal="guide"]').click(), 1)`); await page.waitForTimeout(500);
  await ev(`(document.querySelector('[data-gd="wall"]').click(), 1)`); await page.waitForTimeout(600);
  let pk = await peek(), g = await gp(), c = await chip(); ok(pk && g && !ovl(pk, g), '從牆量等點牆：小條不和選取小卡重疊', { pk, g }); ok(!c || !ovl(pk, c), '模式膠囊不和小卡重疊', { pk, c });
  await shot('p1-pick.png');
  { const [x, y] = await proj('-1795,1300,0'); await T.tap(x, y); await page.waitForTimeout(400); await page.keyboard.type('900'); await page.keyboard.press('Enter'); await page.waitForTimeout(800); }
  console.log('   toasts', await toasts());
  pk = await peek(); g = await gp(); ok(pk && g && !ovl(pk, g), '建線後：小條不和小卡重疊', { pk, g, sel: await ev('appState.selectedObjs.length') });
  await shot('p1-built.png');
  await page.keyboard.press('Control+a'); await page.waitForTimeout(600);
  const tz = await toasts(); const undoVis = await ev(`!document.getElementById('toast-undo').hidden`);
  ok(!undoVis, '建線後馬上 Ctrl+A：「已選取…」提示沒有「復原」鈕', tz);
  pk = await peek(); g = await gp(); ok(pk && g && !ovl(pk, g), '多選：小條不和小卡重疊', { pk, g });
  ok(/整組調整/.test(await ev(`document.querySelector('#right-inspector .insp-peek .ip-main em')?.textContent || ''`)), '多選小卡按鈕寫「整組調整」');
  await shot('p1-multi.png');
  console.log('2 手指拖綠箭頭');
  const A = ((r) => typeof r === "string" ? JSON.parse(r) : r)(await axisPts(ev)); const yQ = A && A.Y, yP = yQ && { x: yQ.tip[0], y: yQ.tip[1] + 6 }; console.log('   axis Y', yP && [yP.x, yP.y], JSON.stringify(A), await ev(`(() => { const e = document.elementFromPoint(${yP && yP.x}, ${yP && yP.y}); return e ? e.tagName + '#' + e.id : 'none'; })()`)); await shot('p2-pre.png');
  const y0 = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`));
  await ev(`(() => { window.__pe = []; for (const t of ['pointerdown','pointercancel','pointerup','touchstart']) window.addEventListener(t, (e) => window.__pe.push(t + ':' + (e.target.id || e.target.tagName) + '.' + e.target.className + '<' + (e.target.parentElement?.id || e.target.parentElement?.className) + ' ' + JSON.stringify(e.target.getBoundingClientRect()) + ':' + e.defaultPrevented), true); return 1; })()`);
  const P0 = await ev(`JSON.stringify([getCurrentItem().assemblyItems.map(p => p.pos), transformControls.object && transformControls.object.position.toArray(), appState.magneticSnap, transformControls.axis])`); console.log('   P0', P0);
  if (yP) {
    await T.tp('touchStart', [[yP.x, yP.y]]); await page.waitForTimeout(60); console.log('   start', await ev(`JSON.stringify([window.__pe, transformControls.axis, transformControls.dragging, editOrbit.enabled, document.activeElement?.tagName, !!document.querySelector('#guide-panel input:focus')])`)); for (let i = 1; i <= 10; i++) { await T.tp('touchMove', [[yP.x, yP.y - 12 * i]]); await page.waitForTimeout(30); }
    const mid = JSON.parse(await ev(`JSON.stringify({ drag: transformControls.dragging, txt: objTip.innerText, show: objTip.classList.contains('show'), fin: objTip.classList.contains('tip-finger'), r: (() => { const r = objTip.getBoundingClientRect(), w = editCanvasWrap.getBoundingClientRect(); return [r.left - w.left, r.top - w.top, r.width]; })() })`));
    await shot('p2-mid.png');
    ok(mid.drag && mid.show && /ΔY \+\d+/.test(mid.txt), '拖曳中顯示 ΔY', mid); ok(mid.fin && mid.r[0] < 30 && mid.r[1] < 40, '直式手機：數字在畫布左上', mid);
    console.log('   mid', JSON.stringify(mid), await ev(`JSON.stringify([transformControls.axis, transformControls.object.position.toArray()])`)); await T.tp('touchEnd', []); await page.waitForTimeout(500);
    console.log('   P1', await ev(`JSON.stringify([getCurrentItem().assemblyItems.map(p => p.pos), transformControls.object && transformControls.object.position.toArray()])`));
    const t2 = await toasts(); const PP = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems[1].pos)`)), side = Math.abs(PP[0] - 200) > 0.5 || Math.abs(PP[2]) > 0.5;
    ok(!side, 'X、Z 不動（120C 🔒 拖單軸箭頭只吸那一軸）', PP); ok(t2.some(t => /^已往上移 \d+ mm（ΔY \+\d+）$/.test(t)), '放開提示「已往上移 N mm（ΔY +N）」', t2);
    const y1 = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`)); ok(y1.every((v, i) => v > y0[i] + 10), '兩支一起往上', { y0, y1 });
    await ev('(performUndo(), 1)'); await page.waitForTimeout(400); await toasts();
    console.log('3 拖到一半被系統取消（pointercancel）');
    await ev(`(() => { appState.selectedObjs = ${JSON.stringify(ids.slice(0, 2).map(id => ({ kind: 'wood', id })))}; renderAll(); return 1; })()`); await page.waitForTimeout(500);
    const A2 = ((r) => typeof r === "string" ? JSON.parse(r) : r)(await axisPts(ev)), y2q = A2 && A2.Y, y2 = y2q && { x: y2q.tip[0], y: y2q.tip[1] + 6 };
    await T.tp('touchStart', [[y2.x, y2.y]]); for (let i = 1; i <= 6; i++) { await T.tp('touchMove', [[y2.x, y2.y - 12 * i]]); await page.waitForTimeout(30); }
    await T.tp('touchCancel', []); await page.waitForTimeout(400);
    ok((await ev('transformControls.dragging')) === false, '取消後不再是拖曳中');
    ok((await ev('editOrbit.enabled')) === true, '畫面可以轉（orbit 恢復）');
    const nU = await ev('getHistory(getCurrentItem().id).undo.length'), cam0 = await ev('JSON.stringify(editCamera.position.toArray().map(Math.round))'), pz0 = await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos))`);
    const L = VP.width > VP.height; const BP = L ? [700, 160] : JSON.parse(await ev(`(() => { for (const y of [300, 360, 420, 480]) { const e = document.elementFromPoint(270, y); if (e && e.tagName === 'CANVAS') return JSON.stringify([270, y]); } return '[270,300]'; })()`)); console.log('   blank pt', BP); await T.drag(BP[0], BP[1], 60, 40, 10); /* 120D：小條移到上方後 y300 可能落在小條上，改找真的畫布點 */ await page.waitForTimeout(400);
    const pz1 = await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos))`), cam1 = await ev('JSON.stringify(editCamera.position.toArray().map(Math.round))');
    ok(pz0 === pz1, '下一指在空白處拖：料不動', { pz0, pz1 }); ok(cam0 !== cam1, '下一指在空白處拖：轉視角', { cam0, cam1 });
    ok((await ev('getHistory(getCurrentItem().id).undo.length')) === nU, '沒有多出復原紀錄');
    await toasts();
  }
  console.log('4 側欄');
  await ev(`(() => { appState.selectedObjs = [{ kind: 'wood', id: ${JSON.stringify(ids[0])} }]; renderAll(); return 1; })()`); await page.waitForTimeout(400);
  await ev(`(document.querySelector('#right-inspector .insp-peek .ip-main').click(), 1)`); await page.waitForTimeout(500);
  ok((await ev('inspOpen')) === true, '按「改尺寸」展開屬性表');
  const sbBtn = await rect(`document.getElementById('btn-toggle-sidebar')`); const tapSb = async () => { await T.tap((sbBtn.l + sbBtn.r) / 2, (sbBtn.t + sbBtn.b) / 2); await page.waitForTimeout(500); };
  await tapSb(); ok((await ev(`document.getElementById('sidebar').classList.contains('collapsed')`)) === false, '按側欄：打開');
  ok((await ev('inspOpen')) === false, '側欄打開時屬性表退回小條');
  await tapSb(); ok((await ev(`document.getElementById('sidebar').classList.contains('collapsed')`)) === true, '再按側欄：收起');
  ok((await ev(`document.getElementById('right-inspector').classList.contains('as-sheet')`)) === false, '收起側欄後沒有冒出整張屬性表');
  await shot('p4-closed.png');
  await tapSb(); const sbR = await rect(`document.getElementById('sidebar')`);
  const tx = Math.min(VP.width - 30, sbR.r + 60), ty = Math.min(600, Math.round(VP.height * 0.6)); console.log('   sb', JSON.stringify(sbR), tx, ty, await ev(`(() => { const e = document.elementFromPoint(${tx}, ${ty}); return e ? e.tagName + '#' + e.id + '.' + e.className : 'none'; })()`)); await shot('p4-open.png'); await T.tap(tx, ty); await page.waitForTimeout(400);
  ok((await ev(`document.getElementById('sidebar').classList.contains('collapsed')`)) === true, '側欄開著時點畫布：收側欄');
  ok((await ev('selCyc')) == null, '…點那一下不跑「換一支」', await ev('JSON.stringify(selCyc)'));
  ok((await ev('appState.selectedObjs.length')) === 1, '…而且不取消選取');
  console.log('5 按鈕列');
  const pl = JSON.parse(await ev(`JSON.stringify({ sw: document.getElementById('edit-pills').scrollWidth, cw: document.getElementById('edit-pills').clientWidth, cls: document.getElementById('edit-pills').className })`));
  console.log('   pills', pl);
  if (pl.sw > pl.cw + 1) { ok(/pl-r/.test(pl.cls) && !/pl-l/.test(pl.cls), '溢出：右邊淡出'); await ev(`(() => { const p = document.getElementById('edit-pills'); p.scrollLeft = p.scrollWidth; return 1; })()`); await page.waitForTimeout(200); const c2 = await ev(`document.getElementById('edit-pills').className`); ok(/pl-l/.test(c2) && !/pl-r/.test(c2), '捲到底：左邊淡出', c2); }
  else ok(!/pl-[lr]/.test(pl.cls), '沒溢出：不加淡出');
  await shot('p5.png');
  console.log(`v1 ${VP.width}x${VP.height} pass ${P} fail ${F}`); await b.close();
})();
