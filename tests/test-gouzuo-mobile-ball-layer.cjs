'use strict';
// 工具盒拖出工具列以後會帶著陰影在畫布上移動。iPhone 的 Safari 對「陰影掛在裡面那張圖上」的元素只重畫盒子本身，
// 陰影凸出去的部分留在原地變成殘影（2026-12 實機回報）。做法：浮動時自己一層，陰影掛在這一層身上。
// 模擬的 Chromium 重現不出殘影，所以這裡只守住樣式本身。
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const css = /<style>([\s\S]*?)<\/style>/.exec(html)[1];
const rule = selector => { const at = css.indexOf('\n' + selector + '{'); assert(at >= 0, 'rule must exist: ' + selector); return css.slice(at + selector.length + 2, css.indexOf('}', at)); };

test('浮動的工具盒自己一層，陰影掛在這一層身上', () => {
  const float = rule('#ball.float');
  assert.match(float, /will-change:transform/);
  assert.match(float, /filter:drop-shadow\(0 3px 0 #2b1a0d\) drop-shadow\(0 8px 7px rgba\(43,26,13,\.42\)\)/);
  assert.match(rule('#ball.float svg'), /^filter:none$/);
  assert.match(rule('#ball.float:active'), /filter:drop-shadow/);
});

test('樣式的先後順序：拖著不要動畫、歸位時只動位置', () => {
  const order = ['#ball.float{', '#ball.float svg{', '#ball.drag{', '#ball.snap{'].map(s => css.indexOf('\n' + s));
  assert.ok(order.every(i => i >= 0) && order.every((v, i) => !i || v > order[i - 1]), String(order));
  assert.ok(css.indexOf('\n#ball.float svg{') > css.indexOf('\n#ball:active svg{'), '浮動時裡面那張圖的陰影要關得掉');
  assert.match(rule('#ball.drag'), /transition:none/);
  assert.match(rule('#ball.snap'), /^transition:left \.22s .+,top \.22s /);
});

test('工具列裡的工具盒照舊：陰影在圖上，不另開一層', () => {
  assert.doesNotMatch(rule('#ball'), /will-change|filter/);
  assert.match(rule('#ball svg'), /filter:drop-shadow\(0 3px 0 #2b1a0d\)/);
});
