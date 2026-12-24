'use strict';
const { section, shipped, constant } = require('./gouzuo-mobile-source.cjs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const app = [
  section('const MATS = [', '/* ---------- 狀態'),
  section('const snapshot = ', '/* ---------- 畫面'),
  ...['pnum', 'repDir', 'AC_CT'].map(constant),
  ...['slState', 'placeRC', 'placeTile', 'placeAC', 'placePipe', 'place', 'candidates', 'studMids', 'boardSeams', 'seamOf', 'snapPos', 'dropAt',
      'startRepeat', 'repeatGhosts', 'scheck'].map(shipped)
].join('\n');

const stud = (id, x, y) => ({ id, k: 'studV', stud: true, w: 27, h: 33, x, y, fixed: false });
const beam = { id: 1, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 2300, fixed: false };
function fixture(items) {
  const sheet = { style: {} }, messages = [], noop = () => {};
  const c = vm.createContext({
    items, H: 2800, env: { room: true, RW: 3600 }, sel: items.at(-1)?.id, mode: null, nextId: items.length + 1, lines: [],
    mtRoomBounds: false, mtSourceId: null, slActiveId: null, sdDepth: null, undoStack: [], redoStack: [],
    sheet, sheetInset: noop, openSheet: (name, body) => { sheet.body = body; }, closeSheet: noop, hideBar: noop,
    zoomTo: noop, fitItems: noop, fitWork: noop, fitAll: noop, render: noop, menuOpen: () => false, setTimeout: noop,
    view: { ox: 0, oy: 300, s: .1 }, sx: x => x * .1, sy: y => 300 - y * .1, acCheck: () => [],
    fmt: n => n.toLocaleString('en-US'), toast: text => messages.push(text)
  });
  vm.runInContext(app, c);
  return {
    run: code => vm.runInContext(code, c),
    click: key => sheet.onclick({ target: { closest: selector => selector === '[data-' + key + ']' } }),
    sheet, messages
  };
}

test('上一支往上 400 遇到左上 RC，不能建議這個位置，舊編號也不能再放', () => {
  const f = fixture([beam, stud(2, 0, 2000)]);
  for (const near of [false, true])
    assert.equal(f.run(`candidates(MATS[0], items[1], ${near}).some(c => c.y === 2400 && c.x === 0)`), false);
  const old = f.run('snapshot()');
  f.run("place(MATS[0], 0, 2400, null, '放好了')");
  assert.equal(f.run('snapshot()'), old);
  assert.equal(f.run('undoStack.length'), 0);
  assert.match(f.messages.at(-1), /RC/);
  f.run('place(MATS[0], 400, 2400)');
  assert.equal(f.run('items.length'), 3, '貼著柱面放得下');
  f.run('doUndo()'); assert.equal(f.run('snapshot()'), old);
});

test('RC 也不能反過來壓進角材，直接手點放料仍可推到 RC 外面', () => {
  const f = fixture([stud(1, 0, 2400)]);
  f.run('placeRC({x:10,y:30})');
  assert.equal(f.run('items.length'), 1);
  assert.equal(f.run('undoStack.length'), 0);
  const g = fixture([beam]);
  assert.ok(g.run('dropAt(MATS[0], {x:10,y:45})'));
  assert.equal(g.run('hit2(items[0],items[1].x,items[1].y,27,33)'), false);
});

test('直板整片會碰到伸出的樑就不建議，照剩餘高度裁短能完整放下', () => {
  const f = fixture([{ ...beam, y: 1400 }, stud(2, 0, 0)]);
  assert.equal(f.run('candidates(MATS[2], null).length'), 0);
  const g = fixture([{ ...beam, y: 1200, h: 600 }]);
  const pin = g.run('candidates(MATS[2], null)[0]');
  assert.equal(pin.y, 1800);
  assert.equal(pin.box.h, 1000);
  g.run('place(MATS[2], 0, 1800, { h: 1000 })');
  assert.equal(g.run('items.at(-1).h'), 1000);
});

function grid(n) {
  return Array.from({ length: n }, (_, i) => stud(i + 1, 100 + (i % 50) * 50, Math.floor(i / 50) * 60));
}

test('1,996 件再往上排 6 支超量，整批不放、不記復原，仍可只放 1 支', () => {
  const f = fixture([...grid(1995), stud(1996, 0, 0)]);
  const old = f.run('snapshot()');
  f.run('startRepeat(items.at(-1))');
  assert.equal(f.run('repeatGhosts().length'), 6);
  assert.match(f.sheet.body, /data-all disabled/);
  assert.doesNotMatch(f.sheet.body, /data-one disabled/);
  f.click('all');
  assert.equal(f.run('items.length'), 1996);
  assert.equal(f.run('snapshot()'), old);
  assert.equal(f.run('undoStack.length'), 0);
  assert.match(f.sheet.body, /2,000/);
  f.click('one');
  assert.equal(f.run('items.length'), 1997);
  f.run('doUndo()'); assert.equal(f.run('snapshot()'), old);
});

test('恰好排滿 2,000 件能讀回，之後所有新增入口都不能改圖、消耗編號或記復原', () => {
  const f = fixture([...grid(1993), stud(1994, 0, 0)]);
  f.run('startRepeat(items.at(-1))'); f.click('all');
  assert.equal(f.run('items.length'), 2000);
  assert.equal(f.run('scheck(JSON.parse(snapshot())).st.items.length'), 2000);
  const old = f.run('snapshot()');
  for (const call of ['place(MATS[0], 3100, 0)', 'dropAt(MATS[0], {x:320,y:150})',
    'placeRC({x:350,y:30})', 'placeTile({x:350,y:150})', 'placeAC({x:350,y:150})', 'placePipe({x:320,y:150})']) {
    f.run(call);
    assert.equal(f.run('items.length'), 2000, call);
    assert.equal(f.run('undoStack.length'), 1, call);
    assert.match(f.messages.at(-1), /2,000/, call);
  }
  assert.equal(f.run('snapshot()'), old);
});

test('滿載時橫板與直板接續都不能多放一片', () => {
  for (const [w, h] of [[6, 600], [600, 6]]) {
    const f = fixture([...grid(1999), { id: 2000, k: 'cal', x: 2700, y: 0, w, h, stud: false }]);
    const old = f.run('snapshot()');
    f.run('startRepeat(items.at(-1))');
    assert.match(f.messages.at(-1), /2,000/);
    assert.equal(f.run('items.length'), 2000);
    assert.equal(f.run('undoStack.length'), 0);
    assert.equal(f.run('snapshot()'), old);
  }
});
