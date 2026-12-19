// 115D：貼牆放料「打了就生效」。從 MOD 抽出區段 66 真正的 wlShow／wlCommit／pointer／keydown 程式碼，只有 wlCalc 與場景用替身
import fs from 'fs'; import * as THREE from 'three';
const S = fs.readFileSync(process.env.MOD || 'rv115/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b, i); if (i < 0 || j < 0) throw Error('找不到 ' + a); return S.slice(i, j); };
const src = cut('function wlShow(e) {', "document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal=\"wall\"]'))") + cut("window.addEventListener('pointerdown', (e) => { if (!wl) return;", '/* ── 67.');
let pass = 0, fail = 0; const ok = (c, m, x = '') => { if (c) pass++; else { fail++; console.log('✗', m, x); } };
const H = {}, window = { addEventListener: (t, f) => (H[t] ||= []).push(f) }, canvas = { tag: 'CANVAS' }, toasts = [];
const WALL = { lo: 0, hi: 2800 }; // 牆面高度範圍
const item = { rawMaterials: [{ id: 'r', w: 30, h: 36, length: 3640 }], assemblyItems: [], cutRequests: [] };
const ctx = {
  window, THREE, editRenderer: { domElement: canvas }, appState: { viewMode: 'edit', editStep: 3, activeSubStepId: 's1' },
  showToast: (m, l) => toasts.push([m, l]), esc: (x) => String(x), wl: null, wlLastH: null,
  wlEnd() { ctx.wl = null; }, wlClear() {}, wlG: { add() {}, children: [] },
  wlTip: { innerHTML: '', style: {}, classList: { add() {}, remove() {} } }, editCanvasWrap: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 800 }) },
  // 替身 wlCalc：和真的一樣「wl.h 有值就用 wl.h，否則照游標吸附（這裡固定 1350）」，再夾在牆面範圍內
  wlCalc: (e) => { if (ctx.wl.vert) return { vert: true, yb: 0, len: 2800, pieces: [2800], raw: item.rawMaterials[0] }; const V = 36; let yb = ctx.wl.h != null ? ctx.wl.h : 1350; yb = Math.max(WALL.lo, Math.min(WALL.hi - V, yb)); return { na: 2, ns: 1, ta: 0, p0: 0, yb: Math.round(yb * 10) / 10, V, T: 30, lo: 0, len: 3000, pieces: [3000], raw: item.rawMaterials[0], snapN: '' }; },
  wlBoxes: (c) => [{ pos: [1500, c.yb + c.V / 2, 15], size: [3000, c.V, 30], L: 3000 }],
  getCurrentItem: () => item, pushUndoSnapshot() {}, cutFor: () => ({ c: { id: 'k', qty: 1, name: '' } }), cutPlaced: () => 0, uid: () => 'u' + Math.random(), sanitizeColor: (c, d) => d,
  saveLibraryToStorage() {}, renderAll() {}, tbSync() { ctx.tbN++; }, tbN: 0,
};
const commits = []; const realCommit = () => ctx.wlCommit;
const run = new Function('ctxRef', `with (ctxRef) { ${src}; ctxRef.wlCommit = wlCommit; ctxRef.wlShow = wlShow; }`);
run(ctx);
{ const w = ctx.wlCommit; ctx.wlCommitT = (c) => { commits.push(c.vert ? 'vert' : c.yb); return w(c); }; }
// 用替身包一層，記下每次放下的高度（pointerup 呼叫的是 with 範圍內的 wlCommit，所以直接攔 wlBoxes 來記）
const _b = ctx.wlBoxes; ctx.wlBoxes = (c) => { return _b(c); };
const _push = item.assemblyItems.push.bind(item.assemblyItems); item.assemblyItems.push = (...a) => { a.forEach(p => commits.push(Math.round((p.pos[1] - 18) * 10) / 10)); return _push(...a); };
const fire = (t, e) => H[t].forEach(f => f({ preventDefault() {}, stopImmediatePropagation() {}, stopPropagation() {}, target: canvas, button: 0, pointerType: 'mouse', clientX: 100, clientY: 100, buttons: 0, ...e }));
const key = (k) => fire('keydown', { key: k, target: { tagName: 'CANVAS' } });
const type = (t) => t.split('').forEach(key);
const move = () => fire('pointermove', {});
const click = (e = {}) => { fire('pointerdown', e); fire('pointerup', e); };
// 觸控：點牆（5624 那段：算 wl.c、記 wl.ev）→ 底部列「放上去」（5714：wlCommit(wl.c); wl.ev = null）
const tap = () => { const ev = { clientX: 100, clientY: 100, ray: {} }, c = ctx.wlCalc(ev); ctx.wl.ev = ev; ctx.wl.c = c; ctx.wlShow(ev); };
const okBtn = () => { if (ctx.wl?.c) { ctx.wlCommit(ctx.wl.c); ctx.wl.ev = null; } };
const start = () => { ctx.wl = { h: ctx.wlLastH, flip: false, typed: '', c: null, rawId: 'r' }; };
function sc(name, fn) { ctx.wlLastH = null; start(); commits.length = 0; toasts.length = 0; fn(); return [...commits]; }

let r;
r = sc('A', () => { move(); type('2400'); click(); }); ok(r.join() === '2400', 'A 打 2400 → 直接點牆 = 2400', r);
r = sc('B', () => { move(); type('2400'); key('Enter'); click(); }); ok(r.join() === '2400', 'B 打 2400 → Enter → 點牆 = 2400', r);
r = sc('C', () => { move(); click(); type('2400'); click(); }); ok(r.join() === '1350,2400', 'C 先放一支(1350) → 打 2400 → 點下一面牆 = 2400', r);
// 打的時候預覽就跟著變
sc('live', () => { move(); type('24'); ok(ctx.wl.c.yb === 24 && ctx.wl.h === 24, '打 24 預覽就到 24', ctx.wl.c.yb); type('00'); ok(ctx.wl.c.yb === 2400, '打完 2400 預覽到 2400', ctx.wl.c.yb); ok(/離地 <b>2400<\/b>（點牆就放；Enter 鎖定、Esc 取消）/.test(ctx.wlTip.innerHTML), '提示寫「離地 2400（點牆就放；Enter 鎖定、Esc 取消）」', ctx.wlTip.innerHTML); ok(!/已鎖定/.test(ctx.wlTip.innerHTML), '還沒鎖定就不寫已鎖定'); ok(ctx.wlLastH === null, '還沒放、沒 Enter 不寫 wlLastH'); ok(ctx.tbN > 0, '打字也更新底部列'); });
// Backspace
sc('bs', () => { move(); type('2400'); key('Backspace'); ok(ctx.wl.h === 240, 'Backspace 後 240', ctx.wl.h); key('Backspace'); key('Backspace'); key('Backspace'); ok(ctx.wl.h === null && ctx.wl.typed === '', '全部刪掉回到原本（吸附）', ctx.wl.h); ok(ctx.wl.c.yb === 1350, '預覽回吸附高度'); });
// Esc 還原
r = sc('esc', () => { move(); click(); type('2400'); key('Escape'); ok(ctx.wl && ctx.wl.h === 1350 && ctx.wl.typed === '', 'Esc 還原成原本鎖定的 1350', ctx.wl?.h); click(); }); ok(r.join() === '1350,1350', 'Esc 後點牆還是 1350', r);
sc('esc2', () => { move(); type('2400'); key('Escape'); ok(ctx.wl && ctx.wl.h === null, '原本沒鎖定 → Esc 回到沒鎖定'); key('Escape'); ok(ctx.wl === null, '再按 Esc 結束'); });
// Enter 鎖定：結束再開，延續 2400
sc('enter', () => { move(); type('2400'); key('Enter'); ok(ctx.wlLastH === 2400 && ctx.wl.typed === '', 'Enter 鎖定 wlLastH=2400'); ctx.wlEnd(); start(); ok(ctx.wl.h === 2400, '下次開貼牆放料還是 2400'); });
// 打了沒放、沒 Enter 就結束：不改 wlLastH
sc('end', () => { move(); click(); type('2400'); ctx.wlEnd(); ok(ctx.wlLastH === 1350, '打了沒放就結束 → 保留原本 1350', ctx.wlLastH); });
// Shift＋點連放 + 再放下一面牆
r = sc('shift', () => { move(); type('2400'); click({ shiftKey: true }); click({ shiftKey: true }); click(); }); ok(r.join() === '2400,2400,2400', 'Shift 連放、下一面牆都延續 2400', r);
// 觸控：點牆 → 打 2400 → 放上去 → 點下一面牆 → 放上去
r = sc('touch', () => { tap(); type('2400'); ok(ctx.wl.c.yb === 2400, '觸控：點了牆再打數字，預覽即時到 2400', ctx.wl.c.yb); okBtn(); tap(); okBtn(); }); ok(r.join() === '2400,2400', '觸控「放上去」與下一面牆都是 2400', r);
r = sc('touch2', () => { tap(); okBtn(); type('2400'); tap(); okBtn(); }); ok(r.join() === '1350,2400', '觸控：放一支後打 2400 再點下一面 = 2400', r);
// 超出牆
sc('clamp', () => { move(); type('5000'); ok(ctx.wl.c.yb === 2764 && /放不到這個高度，會放在離地 2764 mm/.test(ctx.wlTip.innerHTML), '超出牆面會說明實際高度', ctx.wlTip.innerHTML); });
// H 解除鎖定也清掉打到一半的
sc('h', () => { move(); type('24'); key('h'); ok(ctx.wl.h === null && ctx.wl.typed === '', 'H 解除鎖定並清掉輸入'); });
// 直立不吃數字
sc('vert', () => { move(); click(); ctx.wl.vert = true; const h0 = ctx.wl.h; type('2400'); ok(ctx.wl.h === h0 && ctx.wl.typed === '', '直立：打數字不改高度', ctx.wl.h); ok(toasts.some(t => /直立時不用打高度/.test(t[0])), '直立：有提示「直立時不用打高度」'); });
// 打到一半按 V：數字先鎖定
sc('v', () => { move(); type('2400'); key('v'); ok(ctx.wlLastH === 2400 && ctx.wl.typed === '' && ctx.wl.h === 2400, '打到一半換直立 → 2400 先鎖定'); });
// 輸入框裡打字不吃
sc('input', () => { move(); fire('keydown', { key: '5', target: { tagName: 'INPUT' } }); ok(ctx.wl.typed === '' && ctx.wl.h === null, '在輸入框打字不影響'); });
// 介面文字
ok(S.includes("打數字改離地高度，打了就套用") && !S.includes('按 Enter 確認<br>') && !S.includes('打數字＝指定離地高度') && !S.includes('打數字指定離地高度'), '提示與工具提示都改成打了就套用');
console.log(`wl_typed2：${pass} pass, ${fail} fail`); if (fail) process.exit(1);
