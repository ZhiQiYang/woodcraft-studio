'use strict';
// 剖面：手指放開後「快出畫面的牆自動收回來」。2026-12 實機回報：工具盒放在畫面右下角（房間下方的空白處），
// 稍微放大、平移後一放開，右牆被推出工具盒那一整條，左牆反而被擠出畫面。
// 這裡跑出貨的 fit／clampView／tidy／go；畫面大小、工具盒位置由測試給。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
function shippedFunction(name) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(script);
  assert(match, 'shipped function must exist: ' + name);
  let end = script.indexOf('\n', match.index);
  while (end >= 0) { const candidate = script.slice(match.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; } catch (_) { end = script.indexOf('\n', end + 1); } }
  throw new Error('cannot extract shipped function: ' + name);
}
const line = start => { const at = script.indexOf(start); assert(at >= 0, 'shipped line must exist: ' + start); return script.slice(at, script.indexOf('\n', at)); };
const camera = ['fit', 'clampView', 'tidy', 'go', 'fitAll'].map(shippedFunction).join('\n');

/* 390 × 600 的畫布，房間 3600 × 2800。ballTop：工具盒浮在右邊（或左邊）時它的上緣；null＝收在工具列裡 */
function fixture({ ballTop = null, side = 'r', width = 390, height = 600 } = {}) {
  const c = vm.createContext({ console, input: { ballTop, side, width, height } });
  vm.runInContext(`
    let H = 2800; const EDGE = 28, FLOOR = 22, BW = 56, BH = 52, env = { room: true, RW: 3600 };
    let ballPos = input.ballTop == null ? null : { side: input.side, y: 0 }, view = { s: 0.1, ox: 28, oy: 400 }, anim = 0, slActiveId = null;
    const plan = { sections: [] }, ball = { style: { top: input.ballTop == null ? '' : input.ballTop + 'px' } };
    const W = () => input.width, VH = () => input.height, LS = () => false, render = () => {}, cancelAnimationFrame = () => {};
    ${line('const gutL = ')}
    ${line('const OUT_X = ')}
    ${camera}
    function release(v) { const t = Object.assign({}, v); if (tidy(t)) go(t, false); else view = t; return view; }
  `, c);
  return { run: code => JSON.parse(JSON.stringify(vm.runInContext(code, c))) };
}
const walls = v => ({ left: Math.round(v.ox), right: Math.round(v.ox + 3600 * v.s) });

test('工具盒在房間下方的空白處：看全部用滿整個寬度，不為它縮小', () => {
  const docked = fixture().run('fitAll(false), view'), below = fixture({ ballTop: 505 }).run('fitAll(false), view');
  assert.deepEqual(below, docked);
  assert.deepEqual(walls(below), { left: 28, right: 362 });
  assert.ok(below.oy < 505 - 8, '地板在工具盒上面：' + below.oy);
});

test('工具盒就在房間旁邊：看全部把它那一側讓出來', () => {
  const beside = fixture({ ballTop: 300 }).run('fitAll(false), view');
  assert.deepEqual(walls(beside), { left: 28, right: 390 - 28 - 72 });
  const left = fixture({ ballTop: 300, side: 'l' }).run('fitAll(false), view');
  assert.deepEqual(walls(left), { left: 28 + 72, right: 362 });
});

test('實機回報的情況：工具盒在右下角，稍微放大後平移，放開不會把左牆擠出畫面', () => {
  const f = fixture({ ballTop: 505 });
  for (const ox of [36, 39, 45, 50]) { const v = f.run(`release({ s: 0.0845, ox: ${ox}, oy: 440 })`);
    assert.equal(v.ox, ox, '留在手指放開的地方'); assert.ok(walls(v).left >= 28 && walls(v).right <= 362, JSON.stringify(walls(v))); }
});

test('工具盒在房間旁邊、兩面牆本來都看得到：不為了讓工具盒把另一面牆擠出去', () => {
  const f = fixture({ ballTop: 300 });
  const v = f.run('release({ s: 0.0845, ox: 39, oy: 440 })');
  assert.equal(v.ox, 39); assert.deepEqual(walls(v), { left: 39, right: 343 });
});

test('房間只比畫面寬一點：左右不亂彈，只擋住一邊露出多餘混凝土', () => {
  for (const ballTop of [null, 505]) { const f = fixture({ ballTop }), rw = 3600 * 0.1076, lo = 390 - 28 - rw;
    for (const ox of [-20, -5, 1, 16, 27]) assert.equal(f.run(`release({ s: 0.1076, ox: ${ox}, oy: 470 })`).ox, ox, '在兩種對齊之間：不動');
    assert.equal(f.run('release({ s: 0.1076, ox: 55, oy: 470 })').ox, 28, '左牆外露太多：收到左牆對齊');
    assert.ok(Math.abs(f.run('release({ s: 0.1076, ox: -60, oy: 470 })').ox - lo) < 1e-9, '右牆外露太多：收到右牆對齊');
    const once = f.run('release({ s: 0.1076, ox: 55, oy: 470 })'), twice = f.run('release(view)');
    assert.deepEqual(twice, once, '放開第二次不會再跳'); }
});

test('放大看一面牆時照舊：快出畫面的那面牆收回來，連放兩次結果一樣', () => {
  const f = fixture();
  const a = f.run('release({ s: 0.5, ox: 5, oy: 900 })'); assert.equal(a.ox, 28);
  assert.deepEqual(f.run('release(view)'), a);
  const b = f.run('release({ s: 0.5, ox: 390 - 10 - 1800, oy: 900 })'); assert.equal(b.ox, 390 - 28 - 1800);
  assert.deepEqual(f.run('release(view)'), b);
  const mid = f.run('release({ s: 0.5, ox: -600, oy: 900 })'); assert.equal(mid.ox, -600, '兩面牆都不在附近：不動');
});

test('放大後工具盒擋到牆：它那一側仍然讓出來', () => {
  const f = fixture({ ballTop: 300 });
  const v = f.run('release({ s: 0.5, ox: 390 - 10 - 1800, oy: 900 })');
  assert.equal(v.ox, 390 - 28 - 72 - 1800);
  assert.deepEqual(f.run('release(view)'), v);
});

test('天花快出畫面照舊收回來', () => {
  const v = fixture().run('release({ s: 0.5, ox: 28, oy: 1410 })');  /* 天花在畫面上緣下面 10px */
  assert.equal(Math.round(v.oy - 2800 * v.s), 28);
});
