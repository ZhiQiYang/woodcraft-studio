// 120D 測試：Muse 第二十輪（全選後參考線小條飄到畫面中段 → 改放畫布上方；按鈕列黑條 → 拿掉 mask 改淡出片）
// 用法（工具箱資料夾，先 . ./env.sh）：node rv120/D/t120D.mjs（MOD 預設 mod87.mjs）；修改前：MOD=rv120/D/preD.mjs
// 假 DOM 只測位置計算；版面、淡出片、點得到按鈕在瀏覽器驗：br/v120D.cjs（390×844／540×1104／844×390 觸控）。
// iOS WebKit 的 mask＋backdrop-filter 黑條雲端無法重現（只有 Chromium），只驗證 mask 已拿掉，要靠 Muse 真機確認。
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const has = (f) => ev(`typeof ${f}`) === 'function';
const scs = []; const sc = (name, f) => scs.push([name, f]);
const W8 = '{ left: 0, top: 0, width: 390, height: 580, right: 390, bottom: 580 }';

sc('上方那排的下緣（按鈕列、尺寸條、吸附徽章、透視視角）', () => {
  ok(has('ipTopY'), '有 ipTopY'); if (!has('ipTopY')) return;
  const y = ev(`(() => { const rs = { 'edit-pills': [14, 46, 376, 86], 'edit-dims-hud': [229, 12, 376, 39], 'snap-badge': [31, 83, 133, 105] }, el = (r) => ({ getBoundingClientRect: () => ({ left: r[0], top: r[1], right: r[2], bottom: r[3], width: r[2] - r[0], height: r[3] - r[1] }) });
    const g0 = document.getElementById, q0 = editCanvasWrap.querySelectorAll, gc = globalThis.getComputedStyle; document.getElementById = (id) => rs[id] ? el(rs[id]) : g0.call(document, id); editCanvasWrap.querySelectorAll = () => [el([14, 12, 82, 37])]; globalThis.getComputedStyle = () => ({ display: 'block' });
    try { return ipTopY(${W8}); } finally { document.getElementById = g0; editCanvasWrap.querySelectorAll = q0; globalThis.getComputedStyle = gc; } })()`);
  ok(y === 111, '最低的是吸附徽章 105 → 111', y);
});
sc('【中】抬到小卡上方會蓋把手 → 放畫布上方，不再停在畫面中段', () => {
  ok(has('ipTopY'), '有 ipTopY');
  const lift = (gz, top) => JSON.parse(ev(`(() => { const R = ${W8}; editCanvasWrap.getBoundingClientRect = () => R; window.__ipr ||= ipPeekRect; ipPeekRect = () => ({ left: 14, top: 471, right: 302, bottom: 521, width: 288, height: 50 }); window.__igr ||= ipGizmoRect; ipGizmoRect = () => (${J(gz)}); if (typeof ipTopY === 'function') { window.__itop ||= ipTopY; ipTopY = () => ${top}; }
    const P = { style: { display: 'flex', v: {}, setProperty(k, x) { this.v[k] = x; }, getPropertyValue(k) { return this.v[k] || ''; } }, getBoundingClientRect: () => ({ left: 20, top: 480, right: 370, bottom: 530, width: 350, height: 50 }) };
    const r = ipLift(P, '--gd-b'); ipPeekRect = window.__ipr; ipGizmoRect = window.__igr; if (window.__itop) ipTopY = window.__itop; return JSON.stringify([r, P.style.v['--gd-b'] || null]); })()`));
  /* 實測 390×844：小卡 612、把手 485～600 → 120B 放到 377～427（畫面中央）。這裡畫布 0～580，小卡 471，把手 344～460 */
  let r = lift({ l: 150, r: 300, t: 344, b: 460 }, 111); ok(r[0] === true && r[1] === '369px', '放到上方那排下面（底邊 161＝111＋50）', r);
  r = lift({ l: 150, r: 300, t: 100, b: 470 }, 111); ok(r[0] === true && r[1] === '65px', '把手很大（上下都會蓋到、蓋的面積一樣）→ 小卡上方（120E：不再維持和小卡重疊）', r);
  r = lift({ l: 150, r: 300, t: 100, b: 200 }, 111); ok(r[0] === true && r[1] === '65px', '把手在中間、不擋小卡上方 → 照常抬到小卡上方', r);
});

for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { F++; console.log('  ✗ 例外', e.message); } console.log((F === f0 ? '✓ ' : '✗ ') + name); }
console.log(`t120D pass ${P} fail ${F}`);
process.exit(0);
