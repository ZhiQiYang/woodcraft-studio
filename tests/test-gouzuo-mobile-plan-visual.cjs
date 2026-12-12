'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { shipped, constant } = require('./gouzuo-mobile-source.cjs');

function load(names, extra = {}) {
  const context = vm.createContext({
    plan: { rooms: [], T: 120, nextId: 1 }, pstart: null, ptrace: null,
    keypad: (...args) => { context.pad = args; },
    ...extra
  });
  vm.runInContext(names.map(shipped).join('\n'), context);
  return context;
}

test('zero dimensions are rejected in the current rectangle drawer, keeping the width for a retry', () => {
  const f = load(['pRect'], { kT: t => t, ppush() {}, pfinish() {}, pdegen: () => false });
  f.pRect();
  assert.match(f.pad[5].check(0), /寬度至少 10/);
  assert.equal(f.pad[5].check(4200), '');
  f.pad[3](4200);
  for (const depth of [0, 9]) assert.match(f.pad[5].check(depth), /深度至少 10/);
  assert.equal(f.plan.rooms.length, 0);
  assert.equal(f.pad[5].check(2500), '');
  f.pad[3](2500);
  assert.deepEqual([...f.plan.rooms[0].pts[2]], [4200, 2500]);
});

test('both steps of corner measurement keep the ring and arrow outside the keypad and restore the initial view', () => {
  for (const landscape of [false, true]) {
    const room = { id: 1, closed: true, pts: [[0, 0], [3600, 0], [3600, 3500], [0, 3500]] };
    const initial = { s: .08, ox: 50, oy: 180 };
    const f = load(['pTwoLen', 'plift', 'pkview', 'pkeyList'], {
      proom: () => room, psel: { k: 'corner', i: 0, rid: 1 }, pLen: () => 3500,
      W: () => landscape ? 778 : 320, VH: () => landscape ? 390 : 506,
      LS: () => landscape, app: { clientWidth: 844, clientHeight: 568 },
      sheet: { firstElementChild: {}, offsetHeight: 445, offsetWidth: 340 }, toastEl: { style: {} },
      pview: initial, pkx: null, pgo: view => { f.pview = view; }, plive: () => true,
      pkeep: v => v, prender() {}
    });
    assert.equal(f.pkeyList()[0][0], 'twolen');
    const visible = () => {
      const { ox, oy, s } = f.pview, { ring, arrow } = f.pkx;
      const right = landscape ? 504 : 320, bottom = landscape ? 390 : 123;
      assert(ox + ring[0] * s >= 15 && ox + ring[0] * s <= right - 15);
      assert(oy + ring[1] * s >= 15 && oy + ring[1] * s <= bottom - 15);
      const x = ox + arrow.p[0] * s + 40 * arrow.u[0], y = oy + arrow.p[1] * s + 40 * arrow.u[1];
      assert(x >= 4 && x <= right - 4 && y >= 4 && y <= bottom - 4);
    };
    f.pTwoLen(); visible(); assert.deepEqual([...f.pkx.ring], room.pts[3]);
    f.pad[3](3500); visible(); assert.deepEqual([...f.pkx.ring], room.pts[1]);
    f.pad[4](); assert.equal(f.pkx, null); assert.deepEqual({ ...f.pview }, initial);
    room.closed = false; assert.equal(f.pkeyList()[0][0], 'cont');
  }
});

test('the selected note moves clear of room area, side dimensions and other markers on a 320px screen', () => {
  const f = load(['pntx'], { esc: t => t });
  vm.runInContext(constant('clampN'), f);
  const obstacles = [{ x: 148, y: 224, hw: 18, hh: 18 }, { x: 140, y: 250, hw: 65, hh: 16 },
    { x: 62, y: 264, hw: 10, hh: 45 }, { x: 170, y: 112, hw: 25, hh: 10 }];
  const note = '此牆有水管、保留原門框、冷氣孔、地板高低差、插座';
  const html = f.pntx(note, 148, 224, 320, 506, obstacles);
  const [, l, t, w] = html.match(/left:(\d+)px;top:(\d+)px;.*width:(\d+)px/).map(Number);
  assert(html.includes(note));
  assert(l >= 8 && l + w <= 312 && t >= 72 && t + 50 <= 466);
  for (const b of obstacles) assert(l + w < b.x - b.hw || l > b.x + b.hw || t + 50 < b.y - b.hh || t > b.y + b.hh);
});

test('room and section have three visible toolbar keys with direct deletion and all edit actions', () => {
  for (const room of [true, false]) {
    const f = load(['psync', 'pkeyList', 'pEditOptions'], {
      psel: { k: room ? 'room' : 'section', rid: 1 }, proom: () => ({}), scEligible: () => true,
      scSelected: () => ({ axis: 'h' }), vUndo: {}, vRedo: {}, pU: [], pR: [], scPlacing: null,
      pkeys: { style: { setProperty() {} }, contains: () => false }, pksig: '', app: { classList: { toggle() {} } },
      syncMenuClear() {}, ic: () => '', document: {}, sheet: {}, openSheet: (_, html) => { f.body = html; },
      closeSheet() {}, pAct: action => { f.action = action; }
    });
    f.psync();
    assert.deepEqual([...f.pkeys.innerHTML.matchAll(/data-qa="(\w+)"/g)].map(m => m[1]),
      room ? ['scnew', 'pedit', 'del'] : ['scview', 'pedit', 'scdel']);
    f.pEditOptions();
    for (const edit of room ? ['name', 'thick'] : ['scflip', 'scdepth', 'scaxis']) {
      assert(f.body.includes('data-edit="' + edit + '"'));
      f.sheet.onclick({ target: { closest: () => ({ dataset: { edit } }) } });
      assert.equal(f.action, edit);
    }
    f.psel = { k: 'op', rid: 1, oid: 2 };
    f.proom = () => ({ ops: [{ id: 2, k: 'd' }] });
    f.pnmOp = () => '門';
    f.psync();
    assert.deepEqual([...f.pkeys.innerHTML.matchAll(/data-qa="(\w+)"/g)].map(m => m[1]), ['out', 'hinge', 'del']);
  }
});
