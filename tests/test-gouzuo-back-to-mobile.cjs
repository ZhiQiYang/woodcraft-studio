'use strict';
// 手機上開了完整版（網址帶 ?classic=1，同一分頁記住），要回得去手機版：
// 頁首多一顆「手機版」，點了忘掉「選了完整版」，連到 ./mobile/。電腦上不出現，手機沒選完整版照舊轉到手機版。
// 這裡跑的是出貨頁面開頭那一段轉頁程式；瀏覽器、螢幕和分頁記憶是替身。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const from = html.indexOf('/* 手機（觸控、螢幕短邊小於 600px）改開手機介面'), to = html.indexOf('  var root = document.documentElement;', from);
assert(from >= 0 && to > from, 'shipped redirect block must exist');
const block = html.slice(from, to);

function run({ phone, search = '', hash = '', classic = false }) {
  const session = new Map(classic ? [['gz-classic', '1']] : []), classes = new Set(), clicks = [];
  const link = { addEventListener: (type, fn) => clicks.push([type, fn]) };
  const c = {
    window: {}, screen: { width: phone ? 390 : 1440, height: phone ? 844 : 900 },
    location: { search, hash, replaced: null, replace(url) { this.replaced = url; } },
    sessionStorage: { getItem: k => session.has(k) ? session.get(k) : null, setItem: (k, v) => session.set(k, String(v)), removeItem: k => session.delete(k) },
    document: { documentElement: { style: {}, classList: { add: n => classes.add(n) } }, getElementById: id => id === 'toMobile' ? link : null }
  };
  c.window.matchMedia = c.matchMedia = q => ({ matches: q === '(pointer: coarse)' ? phone : false });
  vm.runInNewContext(block, c);
  return { c, session, classes, clicks };
}

test('手機沒選完整版：照舊直接轉到手機版，網址的 # 帶過去', () => {
  const r = run({ phone: true, hash: '#plan' });
  assert.equal(r.c.location.replaced, './mobile/#plan');
  assert.equal(r.c.document.documentElement.style.visibility, 'hidden');
  assert.equal(r.classes.size, 0);
});

test('手機選了完整版：留在完整版，頁首的「手機版」露出來；點了忘掉這個選擇', () => {
  const r = run({ phone: true, search: '?classic=1' });
  assert.equal(r.c.location.replaced, null);
  assert.deepEqual([...r.classes], ['gz-phone-classic']);
  assert.equal(r.session.get('gz-classic'), '1');
  assert.equal(r.clicks.length, 1); assert.equal(r.clicks[0][0], 'click');
  r.clicks[0][1](); assert.equal(r.session.has('gz-classic'), false, '之後再開構作會回到手機版');
  const again = run({ phone: true, classic: true });
  assert.equal(again.c.location.replaced, null, '同一分頁重新整理：還是完整版');
  assert.deepEqual([...again.classes], ['gz-phone-classic'], '按鈕也還在');
});

test('電腦：不轉頁，也沒有「手機版」', () => {
  for (const search of ['', '?classic=1']) {
    const r = run({ phone: false, search });
    assert.equal(r.c.location.replaced, null); assert.equal(r.classes.size, 0); assert.equal(r.clicks.length, 0);
  }
});

test('頁首的「手機版」：連到 ./mobile/，平常藏著，只有手機選了完整版才顯示，窄的頁首讓出位置', () => {
  assert.match(html, /<div class="header-actions">\s*<a class="to-mobile" id="toMobile" href="\.\/mobile\/" aria-label="回手機版"[^>]*>手機版<\/a>/);
  assert.match(html, /\.header-actions \.to-mobile \{ display: none; \}/);
  assert.match(html, /\.gz-phone-classic \.header-actions \.to-mobile \{ display: inline-flex;[^}]*min-height: 42px;/);
  assert.match(html, /@media \(max-width: 600px\) \{ html\.gz-phone-classic #app #saveState,/);
});
