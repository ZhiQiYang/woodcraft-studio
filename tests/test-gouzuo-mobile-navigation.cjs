'use strict';

// 執行出貨的換圖、立面返回和啟動程式，只有畫布、瀏覽器與儲存空間使用替身。
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { section, shipped } = require('./gouzuo-mobile-source.cjs');
const source = [
  section('const PAGE_ITEM =', 'function pKey('),
  section('function elOpen()', 'const elMargin ='),
  shipped('elDo'), shipped('elKey'),
  section('/* GZ-MOBILE:START page-switch', '/* GZ-MOBILE:END page-switch'),
  section('/* GZ-MOBILE:START startup-debug', '/* GZ-MOBILE:END startup-debug')
].join('\n');
const noop = () => {};
function boot(hash, saved) {
  const location = { hash }, classes = new Set(), events = {}, sheet = { style: {} };
  const listen = (key, cb) => { events[key] = cb; };
  const app = { classList: { add: k => classes.add(k), remove: k => classes.delete(k),
    contains: k => classes.has(k), toggle: (k, on) => on ? classes.add(k) : classes.delete(k) } };
  const ctx = vm.createContext({
    app, location, sheet, window: {}, document: { addEventListener: noop }, addEventListener: listen,
    history: { replaceState(_, __, next) { location.hash = next; } },
    localStorage: { setItem(key, value) { assert.equal(key, 'gz-page'); saved = value; } },
    lsGet: key => key === 'gz-page' ? saved : null,
    vPage: { dataset: {}, addEventListener: noop }, menu: { addEventListener: listen },
    page: 'sec', el: null, hint: { style: {} }, bar: { style: {} }, toastEl: { style: {} },
    ball: { focus: noop }, elDom: () => ({ querySelector: () => ({ focus: noop }) }),
    elLoad: () => ({ segs: [] }), elSync: noop, elSettle: noop, elDraw: noop, syncInert: noop, ic: () => '',
    openSheet() { sheet.style.display = 'flex'; }, closeSheet() { sheet.style.display = 'none'; },
    toastT: 0, anim: 0, panim: 0, pts: new Map(), ppts: new Map(), mode: null, ptrace: null, pseen: true,
    sHome: false, bootQ: [], isLine: false, env: {},
    setBall: noop, relayout: noop, fitHome: noop, sload: noop, pload: noop, closeMenu: noop, clearTimeout: noop,
    cancelAnimationFrame: noop, syncBall: noop, pageKey: noop, pRelayout: noop, scHeader: noop, syncViews: noop,
    closePad: noop, pndCancel: noop, render: noop, toastOff: noop, psave: noop, psaveNow: noop, ssaveNow: noop,
    flushAll: noop, onStorage: noop, ptextLines: noop, requestAnimationFrame: noop, setTimeout: noop
  });
  vm.runInContext(source, ctx);
  return {
    state: () => [classes.has('pg-elev') ? 'elev' : ctx.page, location.hash, saved],
    reload: () => boot(location.hash, saved),
    go(next) { location.hash = next; events.hashchange(); },
    pick(pg) { ctx.pagePick(); sheet.onclick({ target: { closest: () => ({ dataset: { pg } }) } }); },
    narrow() { events.click({ target: { closest: sel => sel === '[data-qa="elev"]' }, stopPropagation: noop }); },
    back() { ctx.elDo('back'); }, escape() { ctx.elKey({ key: 'Escape' }); }, ctx
  };
}

test('立面深連結換圖後再開啟，網址與畫面一致，包含換回原本的底圖', () => {
  for (const base of ['plan', 'sec']) for (const target of ['plan', 'sec']) {
    const f = boot('#elev', base);
    assert.deepEqual(f.state(), ['elev', '#elev', base]);
    f.pick(target);
    assert.deepEqual(f.state(), [target, '#' + target, target]);
    assert.deepEqual(f.reload().state(), f.state());
  }
});

test('網址從立面改成平面或剖面會收起立面和抽屜，即使底圖相同', () => {
  for (const base of ['plan', 'sec']) for (const target of ['plan', 'sec']) {
    const f = boot('#elev', base);
    f.ctx.pagePick();
    f.go('#' + target);
    assert.deepEqual(f.state(), [target, '#' + target, target]);
    assert.equal(f.ctx.sheet.style.display, 'none');
    assert.equal(f.ctx.el.on, false);
  }
});

test('窄螢幕選單、網址及換圖鍵進入立面都保留底圖，返回或 Escape 可重新整理', () => {
  for (const base of ['plan', 'sec']) {
    const f = boot('#' + base, base);
    f.narrow();
    assert.deepEqual(f.state(), ['elev', '#elev', base]);
    f.back();
    assert.deepEqual(f.state(), [base, '#' + base, base]);
    f.go('#elev');
    f.escape();
    assert.deepEqual(f.reload().state(), [base, '#' + base, base]);
    f.pick('elev');
    assert.deepEqual(f.state(), ['elev', '#elev', base]);
  }
});

test('原網址沒有圖面錨點時保留網址，只用 gz-page 記住底圖', () => {
  for (const hash of ['', '#custom']) {
    const f = boot(hash, 'plan');
    f.narrow();
    assert.deepEqual(f.state(), ['elev', hash, 'plan']);
    f.pick('sec');
    assert.deepEqual(f.state(), ['sec', hash, 'sec']);
    assert.deepEqual(f.reload().state(), f.state());
  }
});

test('明確指定的底圖優先於舊偏好，立面深連結重開後按返回仍回到該圖', () => {
  const f = boot('#sec', 'plan');
  f.pick('elev');
  const reloaded = f.reload();
  reloaded.back();
  assert.deepEqual(reloaded.state(), ['sec', '#sec', 'sec']);
  reloaded.go('#elev');
  reloaded.go('');
  assert.deepEqual(reloaded.state(), ['sec', '', 'sec']);
});

test('封鎖網址改寫與偏好儲存時仍可離開立面、切換底圖', () => {
  const f = boot('#elev', 'sec');
  f.ctx.history.replaceState = f.ctx.localStorage.setItem = () => { throw Error('denied'); };
  f.pick('plan');
  assert.equal(f.state()[0], 'plan');
  assert.equal(f.ctx.el.on, false);
});
