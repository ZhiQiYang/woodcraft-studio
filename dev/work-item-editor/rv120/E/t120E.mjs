// 120E 測試：手機橫拿時參考線小條和選取小卡重疊（使用者 2026-12-19「先修橫拿時小條和小卡重疊」）
// 用法（工具箱資料夾，先 . ./env.sh）：node rv120/E/t120E.mjs（MOD 預設 mod87.mjs）；修改前：MOD=rv120/E/preE.mjs
// 假 DOM 只測位置計算；實際版面在瀏覽器驗：br/v120D.cjs（844×390 觸控，橫向也檢查不和小卡重疊）。
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const has = (f) => ev(`typeof ${f}`) === 'function';
const scs = []; const sc = (name, f) => scs.push([name, f]);
/* 實測 844×390：畫布 48～326，按鈕列底約 153，小條 365～756 × 268～318，小卡 430～760 × 274～324 */
const W8 = '{ left: 78, top: 48, width: 760, height: 278, right: 838, bottom: 326 }';
const lift = (gz, top, land = true, pk = [430, 274, 760, 324], pr = [365, 268, 756, 318], ctr = null, w8 = W8, ax = null) => JSON.parse(ev(`(() => { const R = ${w8}; editCanvasWrap.getBoundingClientRect = () => R; window.__igc ||= (typeof ipGizmoCtr === 'function' ? ipGizmoCtr : null); if (window.__igc) ipGizmoCtr = () => (${J(ctr)}); window.__iga ||= (typeof ipGizmoAxes === 'function' ? ipGizmoAxes : null); if (window.__iga) ipGizmoAxes = () => (${J(ax)});
  window.__ipr ||= ipPeekRect; ipPeekRect = () => ({ left: ${pk[0]}, top: ${pk[1]}, right: ${pk[2]}, bottom: ${pk[3]}, width: ${pk[2] - pk[0]}, height: ${pk[3] - pk[1]} });
  window.__igr ||= ipGizmoRect; ipGizmoRect = () => (${J(gz)}); window.__ild ||= ipLand; ipLand = () => ${land}; if (typeof ipTopY === 'function') { window.__itop ||= ipTopY; ipTopY = () => ${top}; }
  const P = { style: { display: 'flex', v: {}, setProperty(k, x) { this.v[k] = x; }, getPropertyValue(k) { return this.v[k] || ''; } }, getBoundingClientRect: () => ({ left: ${pr[0]}, top: ${pr[1]}, right: ${pr[2]}, bottom: ${pr[3]}, width: ${pr[2] - pr[0]}, height: ${pr[3] - pr[1]} }) };
  try { const r = ipLift(P, '--gd-b'); return JSON.stringify([r, P.style.v['--gd-b'] || null, P.style.v.left || null, P.style.v.right || null]); } finally { ipPeekRect = window.__ipr; ipGizmoRect = window.__igr; ipLand = window.__ild; if (window.__itop) ipTopY = window.__itop; if (window.__igc) ipGizmoCtr = window.__igc; if (window.__iga) ipGizmoAxes = window.__iga; } })()`));

sc('【中】橫向：小卡上方會蓋把手 → 放畫布上方那排下面（不再和小卡重疊）', () => {
  ok(has('ipLift'), '有 ipLift'); if (!has('ipLift')) return;
  /* 把手 400～520 × 200～280：小卡上方（218～268）會蓋到；上方那排下面（159～209）不會 */
  let r = lift({ l: 400, r: 520, t: 212, b: 280 }, 159); ok(r[0] === true && r[1] === '109px', '放到上方那排下面（底邊 209；318－209＝109）', r);
  r = lift(null, 159); ok(r[0] === true && r[1] === '50px', '沒把手：抬到小卡正上方（底邊 268）', r);
  r = lift({ l: 400, r: 520, t: 60, b: 150 }, 159); ok(r[0] === true && r[1] === '50px', '把手在上面：小卡正上方不碰 → 小卡正上方', r);
});
sc('上下都會碰把手 → 參考線小條縮窄放到把手旁邊；還不行才挑蓋得少的，不再維持和小卡重疊', () => {
  /* 瀏覽器 844×390 第一版只挑蓋得少的：綠箭頭尖端被小條蓋住、手指拖不動 → 加縮窄 */
  let r = lift({ l: 400, r: 520, t: 190, b: 300 }, 159); ok(r[0] === true && r[1] === '109px' && r[2] === '14px' && r[3] === '444px', '上方那格縮窄到把手左邊（92～394，302px，比小卡上方右邊 230px 寬）', r);
  r = lift({ l: 400, r: 520, t: 150, b: 230 }, 159); ok(r[0] === true && r[1] === '109px' && r[2] === '14px', '不碰把手的縮窄位置裡挑最寬的（上方左邊 302px）', r);
  r = lift({ l: 200, r: 700, t: 190, b: 300 }, 159); ok(r[0] === true && r[1] === '109px' && r[2] === null, '把手太寬縮不出 240 → 挑蓋得少的：上方（19px）', r);
  r = lift({ l: 200, r: 700, t: 150, b: 230 }, 159); ok(r[0] === true && r[1] === '50px' && r[2] === null, '把手太寬 → 挑蓋得少的：小卡上方（12px）', r);
});
sc('審查：小橫向手機（667×375）兩格都縮不出 240 → 最小寬 190；不選會蓋住把手中心的位置', () => {
  const w = '{ left: 70, top: 48, width: 591, height: 263, right: 661, bottom: 311 }', pk = [72, 259, 382, 309], pr = [84, 253, 579, 303];
  let r = lift({ l: 308, r: 431, t: 157, b: 287 }, 159, true, pk, pr, [370, 222], w); ok(r[0] === true && r[1] === '50px' && r[2] === '14px' && r[3] === '359px', '小卡正上方縮到把手左邊（84～302，218px）', r);
  r = lift({ l: 80, r: 650, t: 150, b: 300 }, 159, true, pk, pr, [360, 205], w); ok(r[0] === true && r[1] === '0px' && r[2] === '318px' && r[3] === '82px', '把手太大、上下兩格都蓋中心 → 原位縮到小卡右邊（388～579，不蓋中心）', r);
  const p2 = [84, 253, 500, 303];
  r = lift({ l: 80, r: 650, t: 150, b: 300 }, 159, true, pk, p2, [360, 205], w); ok(r[0] === false, '小卡旁邊也縮不出 190、上下兩格都蓋中心 → 維持原位（不讓整組把手按不到）', r);
  r = lift({ l: 80, r: 650, t: 150, b: 300 }, 159, true, pk, p2, [360, 235], w); ok(r[0] === true && r[1] === '94px' && r[2] === null, '只有小卡上方會蓋中心 → 上方那格（蓋到把手但不蓋中心）', r);
});
sc('小卡在左下（740×360 那種版面）：原位縮到小卡右邊也是候選', () => {
  const w = '{ left: 70, top: 48, width: 664, height: 248, right: 734, bottom: 296 }';
  let r = lift({ l: 300, r: 470, t: 60, b: 290 }, 159, true, [72, 244, 382, 294], [84, 238, 652, 288], [385, 175], w); ok(r[0] === true && r[1] === '50px' && r[2] === '14px' && r[3] === '440px', '把手佔滿中間 → 小卡上方縮到把手左邊（84～294）；上方那格右邊不超過原本右緣 652（第二次審查：不伸到 121A 角色底下）', r);
  r = lift({ l: 300, r: 470, t: 60, b: 290 }, 200, true, [72, 244, 382, 294], [84, 238, 652, 288], [385, 175], w); ok(r[0] === true && r[1] === '0px' && r[2] === '318px' && r[3] === '82px', '上方放不下 → 原位縮到小卡右邊（388～652；碰到把手但不蓋中心）', r);
});
sc('第二路審查：直式 360×640 把手在中間，上方那格只碰到綠箭頭尖端也不行（尖端被蓋就拖不動）', () => {
  const w = '{ left: 6, top: 141, width: 348, height: 375, right: 354, bottom: 516 }', pk = [14, 408, 272, 458], pr = [20, 372, 340, 422], gz = { l: 94, r: 263, t: 253, b: 421 };
  const ax = { Y: [[180, 400], [182, 380], [184, 360], [185, 340], [186, 318], [187, 296], [189, 273]], X: [[100, 360], [263, 300]], Z: [[120, 300], [240, 360]] };
  let r = lift(gz, 252, false, pk, pr, [180, 329], w, ax); ok(r[0] === false, '小卡上方蓋中心、上方那格蓋 Y 尖端（273）→ 維持原位', r);
  const ax2 = { Y: [[180, 400], [189, 340]], X: [[100, 380], [263, 380]], Z: [[120, 390], [240, 370]] };
  r = lift(gz, 252, false, pk, pr, [180, 329], w, ax2); ok(r[0] === true && r[1] === '120px', '尖端在 340（離上方那格 302 超過 12px）→ 上方那格（只碰到把手外框）', r);
  r = lift(gz, 252, false, pk, pr, [180, 329], w, null); ok(r[0] === true && r[1] === '120px', '拿不到軸的位置時只看中心', r);
});
sc('放不下就維持原位（不伸進上方那排、不低於小卡上緣）', () => {
  let r = lift({ l: 400, r: 520, t: 100, b: 300 }, 230); ok(r[0] === false, '畫布太矮：上方那排底 230＋50 超過小卡上緣，小卡上方又會伸進那排 → 不動', r);
  r = lift({ l: 400, r: 520, t: 212, b: 280 }, 159, false); ok(r[0] === true && r[1] === '109px', '直式同一規則', r);
});
sc('上方那排包含另一個已在上方的小條（基準面／參考線）', () => {
  ok(has('ipTopY'), '有 ipTopY'); if (!has('ipTopY')) return;
  const y = ev(`(() => { const el = (r) => ({ getBoundingClientRect: () => ({ left: r[0], top: r[1], right: r[2], bottom: r[3], width: r[2] - r[0], height: r[3] - r[1] }) });
    const g0 = document.getElementById, q0 = editCanvasWrap.querySelectorAll, gc = globalThis.getComputedStyle, dd = datumPanel.style.display, db = datumPanel.getBoundingClientRect, gd = guidePanel.style.display;
    document.getElementById = (id) => id === 'edit-pills' ? el([90, 94, 500, 153]) : null; editCanvasWrap.querySelectorAll = () => []; globalThis.getComputedStyle = (e) => ({ display: (e.style && e.style.display) || 'block' });
    try { guidePanel.style.display = 'none'; datumPanel.style.display = 'flex'; datumPanel.getBoundingClientRect = () => ({ left: 365, top: 159, right: 756, bottom: 209, width: 391, height: 50 }); const a = ipTopY(${W8}, guidePanel);
      const c = ipTopY(${W8}, datumPanel); datumPanel.style.display = 'none'; const b = ipTopY(${W8}, guidePanel); return JSON.stringify([a, b, c]); }
    finally { document.getElementById = g0; editCanvasWrap.querySelectorAll = q0; globalThis.getComputedStyle = gc; datumPanel.style.display = dd; datumPanel.getBoundingClientRect = db; guidePanel.style.display = gd; } })()`);
  const [a, b, c] = JSON.parse(y); ok(a === 215, '基準面小條已在上方（底 209）→ 參考線小條排在它下面 215', a); ok(c === 159, '算自己的位置時不把自己算進去', c); ok(b === 159, '沒顯示的不算 → 按鈕列底 153＋6', b);
});

for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { F++; console.log('  ✗ 例外', e.message); } console.log((F === f0 ? '✓ ' : '✗ ') + name); }
console.log(`t120E pass ${P} fail ${F}`);
process.exit(0);
