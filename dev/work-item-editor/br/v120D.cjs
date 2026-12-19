// 120D 瀏覽器驗證（Muse 第二十輪）：全選後參考線小條不飄到畫面中央、不蓋把手／小卡／上方那排；按鈕列不用 mask、兩端淡出片。
// 用法：T160=<three 0.160 資料夾> W=390 H=844 node br/v120D.cjs（也跑 540×1104、844×390；HTML=<舊版> 對照）
const { room, toasts: _ts } = require('./lib.cjs'); const { tl } = require('./touch.cjs');
let P = 0, F = 0; const LAND = +(process.env.W || 390) > +(process.env.H || 844);
const ok = (c, m, d = '') => { if (c) P++; else F++; console.log((c ? '  ✓ ' : '  ✗ ') + m, c ? '' : JSON.stringify(d).slice(0, 300)); };
const ovl = (a, b) => a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
(async () => {
  const VP = { width: +(process.env.W || 390), height: +(process.env.H || 844) };
  const { b, page, ev } = await room({ vp: VP, touch: true }); const T = await tl(page); const toasts = () => _ts(page);
  const shot = (n) => process.env.OUT ? page.screenshot({ path: require('path').join(process.env.OUT, n) }) : null;
  const proj = async (p) => JSON.parse(await ev(`(() => { const rc = editRenderer.domElement.getBoundingClientRect(); editCamera.updateMatrixWorld(true); const q = new THREE.Vector3(${p}).project(editCamera); return JSON.stringify([(q.x + 1) / 2 * rc.width + rc.left, (1 - q.y) / 2 * rc.height + rc.top]); })()`));
  const R = (sel) => `(() => { const e = ${sel}; if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' ? { l: r.left, t: r.top, r: r.right, b: r.bottom } : null; })()`;
  const lay = async () => JSON.parse(await ev(`JSON.stringify({ g: ${R('guidePanel')}, pk: ${R(`document.querySelector('#right-inspector.peek.visible')`)}, gz: typeof ipGizmoRect === 'function' ? ipGizmoRect() : null, W: ${R('editCanvasWrap')}, pills: ${R(`document.getElementById('edit-pills')`)}, dims: ${R(`document.getElementById('edit-dims-hud')`)}, cam: ${R(`editCanvasWrap.querySelector(':scope > .cam-mode-pill')`)}, ce: (() => { const c = typeof ipGizmoCtr === 'function' ? ipGizmoCtr() : null; if (!c) return null; const e = document.elementFromPoint(c[0], c[1]); return e ? (e.closest('#guide-panel') ? 'guide' : e.closest('#right-inspector') ? 'card' : e.tagName) : 'none'; })() })`));
  const check = (L, tag) => {
    if (!L.g) return ok(false, tag + '：參考線小條在', L);
    const mid = L.g.t > L.W.t + L.W.b * 0 + (L.W.b - L.W.t) * 0.3 && L.g.b < L.W.t + (L.W.b - L.W.t) * 0.75 && !(L.pk && L.g.b <= L.pk.t && L.pk.t - L.g.b < 20);
    ok(L.ce !== 'guide', tag + '：小條不蓋移動把手中心（120E 審查）', L.ce);
    if (LAND) { /* 120E：橫向也不和小卡重疊；把手太大時挑蓋得少的位置（只記錄） */ if (VP.height < 340) console.log('    （568×320 這種很矮的橫向：放不下時維持原位，已知）', JSON.stringify({ g: L.g, pk: L.pk })); else ok(!ovl(L.g, L.pk), tag + '：橫向小條不和小卡重疊', L); ok(![L.pills, L.dims, L.cam].some(r => ovl(L.g, r)), tag + '：橫向不蓋上方按鈕列／尺寸條／透視視角', L); console.log('    （橫向：把手觸控範圍是否碰到小條：', ovl(L.g, L.gz) ? '有（挑了蓋得少的位置）' : '沒有', JSON.stringify({ g: L.g, gz: L.gz }), '）'); return; }
    ok(!mid, tag + '：小條不停在畫面中段（在小卡正上方或畫布上方）', L);
    ok(!ovl(L.g, L.pk), tag + '：不和小卡重疊', L); ok(!ovl(L.g, L.gz && { l: L.gz.l + 6, r: L.gz.r - 6, t: L.gz.t + 6, b: L.gz.b - 6 }), tag + '：不蓋移動把手（picker 外框，不含 ipGizmoRect 加的 6px 邊）', L);
    ok(![L.pills, L.dims, L.cam].some(r => ovl(L.g, r)), tag + '：不蓋上方按鈕列／尺寸條／透視視角', L);
  };
  await ev(`(() => { getCurrentItem().assemblyItems.splice(2); saveLibraryToStorage(); renderAll(); return 1; })()`); await page.waitForTimeout(400);
  console.log('1 參考線小條位置');
  { const [x, y] = await proj('-500,27,-800'); await T.tap(x, y); }
  await ev(`(document.querySelector('[data-pal="guide"]').click(), 1)`); await page.waitForTimeout(500);
  await ev(`(document.querySelector('[data-gd="wall"]').click(), 1)`); await page.waitForTimeout(600);
  { const [x, y] = await proj('-1795,1300,0'); await T.tap(x, y); await page.waitForTimeout(400); await page.keyboard.type('600'); await page.keyboard.press('Enter'); await page.waitForTimeout(800); }
  check(await lay(), '單選建線後');
  await page.keyboard.press('Control+a'); await page.waitForTimeout(700); check(await lay(), '全選後'); await shot('d1-multi.png');
  const em = JSON.parse(await ev(`(() => { const r = document.querySelector('#right-inspector .insp-peek .ip-main').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
  await T.tap(em[0], em[1]); await page.waitForTimeout(800); const Lo = await lay(); ok(!!Lo.g && !ovl(Lo.g, JSON.parse(await ev(`JSON.stringify(${R(`document.getElementById('right-inspector')`)})`))), '整組調整展開：小條不被屬性表蓋', Lo);
  const cl = JSON.parse(await ev(`(() => { const r = document.querySelector('#right-inspector .ip-main').getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`));
  await T.tap(cl[0], cl[1]); await page.waitForTimeout(900); check(await lay(), '整組調整收起後'); await shot('d1-closed.png');
  console.log('1b 把手在畫面中間（第二路審查：小條不能蓋到任一軸的兩端或中心）');
  for (const sel of ['one', 'all']) {
    await ev(`(() => { const its = getCurrentItem().assemblyItems; appState.selectedObjs = its.slice(0, ${sel === 'one' ? 1 : 2}).map(p => ({ kind: 'wood', id: p.instanceId })); renderAll(); return 1; })()`); await page.waitForTimeout(600);
    await ev(`(() => { const o = transformControls.object; if (!o) return 0; const v = new THREE.Vector3(); o.getWorldPosition(v); const d = editCamera.position.clone().sub(editOrbit.target); editOrbit.target.copy(v); editCamera.position.copy(v).add(d); editOrbit.update(); if (typeof gdPlaceSoon === 'function') gdPlaceSoon(); return 1; })()`); await page.waitForTimeout(800);
    const q = JSON.parse(await ev(`(() => { const W = editCanvasWrap.getBoundingClientRect(), pj = (v) => { editCamera.updateMatrixWorld(true); v.project(editCamera); return v.z < 1 && isFinite(v.x) ? [W.left + (v.x + 1) / 2 * W.width, W.top + (1 - v.y) / 2 * W.height] : null; }; /* 測試自己算（不靠 120E 的 ipGizmoAxes，舊版也能比） */
      const tc = transformControls, gz = tc._gizmo || (tc.getHelper && tc.getHelper().children[0]) || tc.children?.[0], pk = gz?.picker?.[tc.mode]; gz?.updateMatrixWorld?.(true); let ax = null; if (pk && tc.object) { ax = {}; for (const A of ['X', 'Y', 'Z']) { const B = new THREE.Box3(); pk.children.forEach(ch => { if (ch.name === A && ch.visible !== false) B.expandByObject(ch); }); if (B.isEmpty()) continue; const cc = B.getCenter(new THREE.Vector3()), i = 'XYZ'.indexOf(A), a0 = cc.clone(), a1 = cc.clone(); a0.setComponent(i, B.min.getComponent(i)); a1.setComponent(i, B.max.getComponent(i)); const p0 = pj(a0), p1 = pj(a1); if (p0 && p1) ax[A] = [p0, p1]; } }
      const ov = new THREE.Vector3(); if (tc.object) tc.object.getWorldPosition(ov); const c = tc.object ? pj(ov) : null, hit = (p) => { const e = p && document.elementFromPoint(p[0], p[1]); return e ? (e.closest('#guide-panel') ? 'guide' : e.closest('#right-inspector') ? 'card' : e.tagName) : 'none'; }, out = { c: hit(c), g: (() => { const r = guidePanel.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })(), pk: (() => { const e = document.querySelector('#right-inspector.peek.visible'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })() }; if (ax) for (const k in ax) { out[k + '0'] = hit(ax[k][0]); out[k + '1'] = hit(ax[k][ax[k].length - 1]); out[k + 'tip'] = ax[k][ax[k].length - 1]; } return JSON.stringify(out); })()`));
    const bad = Object.entries(q).filter(([k, v]) => v === 'guide').map(([k]) => k), kept = q.pk && q.g[0] < q.pk[2] && q.pk[0] < q.g[2] && q.g[1] < q.pk[3] && q.pk[1] < q.g[3];
    if (kept) console.log('    ～ 每個候選都會蓋把手中心或軸端 → 維持原位（和小卡疊；120D 也是這樣）', JSON.stringify({ bad })); else ok(!bad.length, `把手在中間（${sel === 'one' ? '單選' : '全選'}）：小條沒蓋把手中心和三軸兩端`, { bad, q });
    if (sel === 'all' && q.Ytip) { const y0 = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`)); await T.drag(q.Ytip[0], q.Ytip[1] + 4, 0, -60, 10); await page.waitForTimeout(500); const y1 = JSON.parse(await ev(`JSON.stringify(getCurrentItem().assemblyItems.map(p => p.pos[1]))`)); const pb = JSON.parse(await ev(`JSON.stringify(document.getElementById('edit-pills').getBoundingClientRect().bottom)`)); if (q.Ytip[1] < pb + 16) console.log('    ～ 綠箭頭尖端貼著上方按鈕列（手指會被吸到按鈕上；120D 也一樣，已知）', JSON.stringify({ tip: q.Ytip, pb, moved: y1[0] > y0[0] + 5 })); else ok(y1[0] > y0[0] + 5, '把手在中間：手指拖綠箭頭尖端拖得動', { y0, y1, tip: q.Ytip }); await ev('(performUndo(), 1)'); await page.waitForTimeout(400); }
  }
  await shot('d1b-center.png');
  console.log('2 按鈕列淡出（不用 mask）');
  const pl = `document.getElementById('edit-pills')`;
  const st = async () => JSON.parse(await ev(`(() => { const p = ${pl}, cs = getComputedStyle(p), f = (c) => { const e = p.querySelector(':scope > .pl-fade.' + c); if (!e) return null; const r = e.getBoundingClientRect(); return { on: getComputedStyle(e).display !== 'none', l: r.left, r: r.right, first: p.firstElementChild === e, last: p.lastElementChild === e }; }, r = p.getBoundingClientRect();
    return JSON.stringify({ mask: cs.webkitMaskImage || cs.maskImage || 'none', m2: cs.maskImage || 'none', sw: p.scrollWidth, cw: p.clientWidth, sl: p.scrollLeft, cls: p.className, pr: r.right, pl: r.left, L: f('l'), Rr: f('r') }); })()`));
  let s = await st(); console.log('  ', JSON.stringify(s));
  ok(s.mask === 'none' && s.m2 === 'none', '按鈕列沒有 mask-image', s);
  if (s.sw > s.cw + 2) {
    ok(s.Rr && s.Rr.on && Math.abs(s.Rr.r - s.pr) < 2 && s.Rr.last, '右端淡出片在右緣、是最後一個', s.Rr); ok(s.L && !s.L.on && s.L.first, '最左邊時左淡出片不顯示', s.L);
    await ev(`(${pl}.scrollLeft = 99999, 1)`); await page.waitForTimeout(200); s = await st();
    ok(s.L.on && Math.abs(s.L.l - s.pl) < 2 && !s.Rr.on, '捲到底：左淡出片在左緣、右淡出片消失', s);
    ok(s.sw - s.cw - s.sl <= 1, '淡出片不改變能捲的長度（最後一顆完整可見）', s);
    await ev(`(${pl}.scrollLeft = 0, 1)`); await page.waitForTimeout(200);
    const hit = JSON.parse(await ev(`(() => { const p = ${pl}, f = p.querySelector(':scope > .pl-fade.r').getBoundingClientRect(), x = f.left + f.width / 2, y = f.top + f.height / 2, e = document.elementFromPoint(x, y); return JSON.stringify([x, y, e && e.className, e && (e.closest('#edit-pills > *:not(.pl-fade)') || {}).id]); })()`));
    ok(hit[2] === 'pl-fade r', '‹ › 淡出片接得到點（不穿透到底下半露的按鈕）', hit);
    await ev(`(() => { window.__pc = 0; for (const e of ${pl}.querySelectorAll(':scope > :not(.pl-fade)')) e.addEventListener('click', () => window.__pc++); return 1; })()`);
    await page.mouse.click(hit[0], hit[1]); await page.waitForTimeout(700);
    const s2 = await st(), pc = await ev('window.__pc');
    ok(s2.sl > 40, '點右邊 › 會往右捲', s2.sl); ok(pc === 0, '點 › 不會觸發底下的按鈕', pc);
    await ev(`(${pl}.scrollLeft = 0, 1)`); await page.waitForTimeout(200);
    const fc = JSON.parse(await ev(`(() => { const p = ${pl}, fr = p.querySelector(':scope > .pl-fade.r'), fz = fr.getBoundingClientRect(), pr = p.getBoundingClientRect(); const cand = [...p.children].filter(e => !e.classList.contains('pl-fade') && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().right > fz.left + 1 && e.getBoundingClientRect().left < pr.right - 4); const t = cand[0]; if (!t) return JSON.stringify(null); const f = t.matches('button,[tabindex]') ? t : t.querySelector('button,[tabindex]'); (f || t).focus(); return JSON.stringify(null); })()`));
    await page.waitForTimeout(500);
    const fo = JSON.parse(await ev(`(() => { const p = ${pl}, a = document.activeElement, fr = p.querySelector(':scope > .pl-fade.r'), on = getComputedStyle(fr).display !== 'none', ar = a.getBoundingClientRect(), fz = fr.getBoundingClientRect(); return JSON.stringify({ id: a.id, in: p.contains(a), on, ar: [ar.left, ar.right], fz: [fz.left, fz.right], sl: p.scrollLeft }); })()`));
    ok(!fo.in || !fo.on || fo.ar[1] <= fo.fz[0] + 2, '聚焦到被淡出片蓋住的按鈕：捲到淡出片外', fo);
  } else console.log('  ～ 這個寬度沒溢出');
  await shot('d2-pills.png');
  console.log(`v120D ${VP.width}x${VP.height} pass ${P} fail ${F}`); await b.close();
})();
