// 116D 回歸：D-typed-not-cleared（改寫自 rv115/rv/ui_wl_tbar.mjs）
// 用法（scratchpad 資料夾）：MOD=rv116/D/mod.mjs node rv116/D/t_wl.mjs
// 作法照 rv115/D/wl_typed2.mjs：抽出區段 66 真正的 wlShow／wlCommit／pointer／keydown，另外抽真正的 wlRe、tbVal；只有 wlCalc 與場景是替身
import fs from 'fs'; import * as THREE from 'three';
const S = fs.readFileSync(process.env.MOD || 'rv116/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b, i); if (i < 0 || j < 0) throw Error('找不到 ' + a); return S.slice(i, j); };
const line = (a) => { const i = S.indexOf(a); if (i < 0) throw Error('找不到 ' + a); return S.slice(i, S.indexOf('\n', i)); };
const src = cut('function wlShow(e) {', "document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal=\"wall\"]'))") + cut("window.addEventListener('pointerdown', (e) => { if (!wl) return;", '/* ── 67.') + '\n' + line('function wlRe() {') + '\n' + line('function tbVal(k, v) {') + '\n' + line('function wlVert(on) {');
const H = {}, window = { addEventListener: (t, f) => (H[t] ||= []).push(f) }, canvas = { tag: 'CANVAS' }, toasts = [];
const WALL = { lo: 0, hi: 2800 }, item = { rawMaterials: [{ id: 'r', w: 30, h: 36, length: 3640 }], assemblyItems: [], cutRequests: [] };
const ctx = { window, THREE, editRenderer: { domElement: canvas }, appState: { viewMode: 'edit', editStep: 3, activeSubStepId: 's1' }, cp: null, st: null,
  showToast: (m, l) => toasts.push([m, l]), esc: (x) => String(x), wl: null, wlLastH: null, wlEnd() { ctx.wl = null; }, wlClear() {}, wlG: { add() {}, children: [] },
  wlTip: { innerHTML: '', style: {}, classList: { add() {}, remove() {} } }, editCanvasWrap: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }) },
  wlCalc: (e) => { if (ctx.wl.vert) return { vert: true, yb: 0, V: 2800, T: 30, len: 2800, pieces: [2800], raw: item.rawMaterials[0], snapN: '' }; const V = 36; let yb = ctx.wl.h != null ? ctx.wl.h : 1350; yb = Math.max(WALL.lo, Math.min(WALL.hi - V, yb)); return { na: 2, ns: 1, ta: 0, p0: 0, yb: Math.round(yb * 10) / 10, V, T: 30, lo: 0, len: 3000, pieces: [3000], raw: item.rawMaterials[0], snapN: '' }; },
  wlBoxes: (c) => [{ pos: [1500, c.yb + c.V / 2, 15], size: [3000, c.V, 30], L: 3000 }],
  getCurrentItem: () => item, modeSync() {}, pushUndoSnapshot() {}, cutFor: () => ({ c: { id: 'k', qty: 1, name: '' } }), cutPlaced: () => 0, uid: () => 'u', sanitizeColor: (c, d) => d, saveLibraryToStorage() {}, renderAll() {}, tbSync() {} };
new Function('ctxRef', `with (ctxRef) { ${src}; ctxRef.wlShow = wlShow; ctxRef.tbVal = tbVal; ctxRef.wlVert = wlVert; }`)(ctx);
const placed = []; const _p = item.assemblyItems.push.bind(item.assemblyItems); item.assemblyItems.push = (...a) => { a.forEach(p => placed.push(Math.round((p.pos[1] - 18) * 10) / 10)); return _p(...a); };
const fire = (t, e) => H[t].forEach(f => f({ preventDefault() {}, stopImmediatePropagation() {}, stopPropagation() {}, target: canvas, button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, buttons: 0, ...e }));
const key = (k) => fire('keydown', { key: k, target: { tagName: 'CANVAS' } }), type = (t) => t.split('').forEach(key), click = () => { fire('pointerdown', {}); fire('pointerup', {}); };
const txt = () => ctx.wlTip.innerHTML.replace(/<[^>]+>/g, '').split('長 ')[0];
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };
const fresh = () => { placed.length = 0; ctx.wlLastH = null; ctx.wl = { h: null, flip: false, typed: '', c: null, rawId: 'r' }; fire('pointermove', {}); };
// 情境一：打 2400（沒按 Enter）→ 底部列「離地」改成 1200
fresh(); type('2400'); ok(ctx.wl.h === 2400 && ctx.wl.typed === '2400', '1) 鍵盤打 2400 後 wl.h=2400');
ctx.tbVal('yb', 1200);
ok(ctx.wl.typed === '', '2) 底部列改高度：打到一半的數字清掉', JSON.stringify(ctx.wl.typed));
ok(ctx.wl.h === 1200 && ctx.wlLastH === 1200 && ctx.wl.c.yb === 1200, '2) 高度 1200 鎖定', `${ctx.wl.h} ${ctx.wlLastH} ${ctx.wl.c.yb}`);
ok(!/2400/.test(txt()) && !/放不到/.test(txt()), '2) 提示不再寫 2400，也沒有「放不到這個高度」', txt());
ok(/1200/.test(txt()) && /已鎖定/.test(txt()), '2) 提示寫底面離地 1200（已鎖定）', txt());
click(); ok(placed.join(',') === '1200', '3) 點牆放在 1200（使用者最後填的）', placed.join(','));
// 同情境，改完後按 Esc → 沒有打到一半的數字 → 直接結束工具（和鍵盤一致），wlLastH 留 1200
fresh(); type('2400'); ctx.tbVal('yb', 1200); key('Escape'); ok(ctx.wl === null, '4) 底部列改完後按 Esc：結束工具'); ok(ctx.wlLastH === 1200, '4) wlLastH 是 1200', ctx.wlLastH);
// 底部列 ±10（tbVal 也是同一條路）
fresh(); type('2400'); ctx.tbVal('yb', 2410); ok(ctx.wl.typed === '' && ctx.wl.h === 2410, '5) ±10 也清掉打到一半的數字', `${JSON.stringify(ctx.wl.typed)} ${ctx.wl.h}`);
// 情境二：打 2400 → 按「換直立」按鈕（不是 V 鍵）
fresh(); type('2400'); ctx.wlVert();
ok(ctx.wl.vert === true && ctx.wl.typed === '' && ctx.wlLastH === 2400, '6) 換直立按鈕：2400 鎖定成 wlLastH、清掉 typed', `${JSON.stringify(ctx.wl.typed)} ${ctx.wlLastH}`);
key('Escape'); ok(ctx.wl === null, '7) 直立時按 Esc：工具結束');
fresh(); type('2400'); ctx.wlVert(); ctx.wlVert(); fire('pointermove', {}); click(); ok(placed.join(',') === '2400', '8) 換直立再換回水平，點牆放在 2400（和 V 鍵一樣）', placed.join(','));
// 沒打數字時換直立：不動 wlLastH
fresh(); ctx.wlLastH = 900; ctx.wl.h = 900; ctx.wlVert(); ok(ctx.wlLastH === 900 && ctx.wl.typed === '', '9) 沒打數字時換直立，不改鎖定高度');
// 原本鍵盤路徑不受影響：打 2400 + Enter → 點牆 2400
fresh(); type('2400'); key('Enter'); click(); ok(placed.join(',') === '2400', '10) 鍵盤 Enter 鎖定照舊', placed.join(','));
console.log(`t_wl pass ${p} fail ${f}`); if (f) process.exitCode = 1;
