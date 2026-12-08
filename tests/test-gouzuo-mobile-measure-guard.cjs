'use strict';

// Reuse the outline integration fixture without registering its tests. It runs
// the shipped geometry, measurement, history and persistence controllers; DOM
// rendering, the confirmation bar and viewport fitting remain observable seams.
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const helperSource = fs.readFileSync(path.join(__dirname, 'test-gouzuo-mobile-outline-flow.cjs'), 'utf8');
const firstTest = helperSource.indexOf("test('outline strokes autosave");
assert(firstTest > 0, 'the existing integration fixture must precede its tests');
const { fixture, outline, lengths, shipped, html } = new Function('require', '__dirname', 'process',
  helperSource.slice(0, firstTest) + '\nreturn { fixture, outline, lengths, shipped, html };')(require, __dirname, process);

const L = [[0, 0], [3000, 0], [3000, 1000], [1000, 1000], [1000, 3000], [0, 3000]];
const makeL = () => {
  const f = fixture(); f.run('pOutlineStart()'); f.run(`pOutlineCommit(${JSON.stringify(L)})`); return f;
};
const linkedRoom = () => {
  const f = fixture(), start = html.indexOf('/* ---------- 剖面線幾何 ---------- */');
  const end = html.indexOf('/* ---------- 剖面線幾何結束 ---------- */', start);
  assert(start >= 0 && end > start, 'linked measurement must use the shipped section geometry');
  f.run(html.slice(start, end) + '\n' + shipped('scSyncPlan'));
  outline(f); f.apply(3000); f.apply(2400);
  f.run(`ppush();
    plan.sections = [Object.assign(scCreate(plan.rooms[0], [1500, 1200], 'h', 1), {
      id: 1, label: 'A', rid: 1,
      section: { H: 2800, RW: 3000, nextId: 2,
        items: [{ id: 1, k: 'cal', x: 100, y: 100, w: 600, h: 9, fixed: false, stud: false }], lines: [] }
    })];
    plan.nextSectionId = 2; scSyncPlan(); pMeasureOpen(plan.rooms[0], 0);`);
  return f;
};
const undoButton = f => {
  const button = f.padEl.querySelector('[data-qk="undo"]');
  assert(button, 'measurement keypad must expose its own undo key');
  assert.match(button.textContent, /復原/);
  return button;
};
const actions = f => JSON.parse(JSON.stringify((f.bar.actions || []).map(action => action[0])));
const assertWarning = (f, length, before, history, index) => {
  assert.equal(f.bar.style.display, 'flex');
  assert.match(f.bar.textContent, new RegExp(length.toLocaleString('en-US') + ' mm'));
  assert.match(f.bar.textContent, /和畫的形狀差很多.*確定嗎/);
  assert.deepEqual(actions(f), ['確定', '重打']);
  assert.deepEqual(f.snapshot(), before, 'confirmation must not change the room');
  assert.equal(f.state().pU.length, history, 'confirmation must not add an undo step');
  assert.equal(f.state().ppad.index, index, 'the pending entry must keep its original wall');
};

test('measurement undo is disabled before an entered dimension and cannot remove the outline', () => {
  const f = makeL(), before = f.snapshot();
  assert.equal(f.state().pU.length, 1, 'the outline itself already has one normal undo step');
  assert.equal(undoButton(f).disabled, true);
  f.key('undo');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().pR.length, 0);
  assert.equal(f.state().ppad.index, 0);
});

test('measurement undo reuses consecutive history steps, selects each reverted wall and refits it', () => {
  const f = makeL(), snapshots = [f.snapshot()];
  for (const value of [3000, 1000, 2000]) { f.apply(value); snapshots.push(f.snapshot()); }
  assert.equal(f.state().ppad.index, 3);
  assert.equal(f.state().pU.length, 4);
  for (let index = 2; index >= 0; index--) {
    assert.equal(undoButton(f).disabled, false);
    const fits = f.views.length;
    f.key('undo');
    assert.deepEqual(f.snapshot(), snapshots[index]);
    assert.equal(f.state().ppad.mode, 'measure');
    assert.equal(f.state().ppad.index, index);
    assert.equal(f.state().ppad.v, '');
    assert.deepEqual(f.read('psel'), { k: 'wall', rid: 1, i: index });
    assert.equal(f.state().pU.length, index + 1);
    assert.equal(f.state().pR.length, 3 - index);
    assert(f.views.length > fits, 'undo must fit the restored room above the keypad');
    assert.deepEqual(f.views.at(-1)[0], f.snapshot().rooms[0], 'fit must use the restored geometry');
  }
  assert.equal(undoButton(f).disabled, true);
  f.key('undo');
  assert.deepEqual(f.snapshot(), snapshots[0]);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().pR.length, 3);
});

test('keypad undo and the existing redo share exactly the same history', () => {
  const f = makeL(); f.apply(3000); f.apply(1000);
  const two = f.snapshot(); f.key('undo');
  const one = f.snapshot();
  assert.equal(f.state().pU.length, 2);
  assert.equal(f.state().pR.length, 1);
  f.run('pRedo()');
  assert.deepEqual(f.snapshot(), two);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.state().pR.length, 0);
  assert.equal(f.state().ppad, null, 'general redo must keep its existing close-keypad behavior');
  f.run('pMeasureOpen(plan.rooms[0],4)'); f.key('undo');
  assert.deepEqual(f.snapshot(), one);
  assert.equal(f.state().ppad.index, 1, 'reopening on another wall must not change which entry is undone');
});

test('undoing a correction restores its previous measured value without making it unknown', () => {
  const f = makeL(); f.apply(3000); f.apply(1000); f.choose(0);
  const before = f.snapshot(); f.apply(3200);
  assert.equal(f.snapshot().rooms[0].measure.values[0], 3200);
  assert.equal(f.state().pU.length, 4);
  f.key('undo');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.snapshot().rooms[0].measure.values[0], 3000);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, 3);
});

test('re-entering an unchanged value adds no history and undo still finds the last real dimension', () => {
  const f = makeL(), blank = f.snapshot(); f.apply(3000); f.choose(0); f.apply(3000);
  assert.equal(f.state().pU.length, 2);
  f.key('undo');
  assert.deepEqual(f.snapshot(), blank);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, 1);
});

test('undo restores the calculated marker when confirming an automatic dimension changed no geometry', () => {
  const f = fixture(); outline(f); f.apply(3000); f.apply(2400);
  const calculated = f.snapshot();
  assert.deepEqual(calculated.rooms[0].measure.auto, [2, 3]);
  f.run('pMeasureOpen(plan.rooms[0],2)'); f.apply(3000);
  const confirmed = f.snapshot();
  assert.deepEqual(confirmed.rooms[0].pts, calculated.rooms[0].pts);
  assert.deepEqual(confirmed.rooms[0].measure.values, calculated.rooms[0].measure.values);
  assert.deepEqual(confirmed.rooms[0].measure.sketch, calculated.rooms[0].measure.sketch);
  assert.deepEqual(confirmed.rooms[0].measure.auto, [3]);
  assert.equal(f.state().pU.length, 4);
  f.run('pMeasureOpen(plan.rooms[0],3)');
  assert.equal(undoButton(f).disabled, false);
  f.key('undo');
  assert.deepEqual(f.snapshot(), calculated);
  assert.equal(f.state().ppad.index, 2);
  assert.deepEqual(f.read('psel'), { k: 'wall', rid: 1, i: 2 });
  assert.match(f.padEl.querySelector('.pl-ro').textContent, /算出來的/);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.state().pR.length, 1);
});

test('loading measured dimensions does not manufacture undo history', () => {
  const f = makeL(); f.apply(3000); f.apply(1000); f.flush();
  const loaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  loaded.run('pMeasureOpen(plan.rooms[0])');
  const before = loaded.snapshot();
  assert.equal(loaded.state().pU.length, 0);
  assert.equal(undoButton(loaded).disabled, true);
  loaded.key('undo');
  assert.deepEqual(loaded.snapshot(), before);
  assert.equal(loaded.state().pU.length, 0);
  assert.equal(loaded.state().pR.length, 0);
});

test('measurement undo does not skip or remove an unrelated top history step', () => {
  const f = makeL(); f.apply(3000);
  f.run("ppush(); plan.rooms[0].name = '客廳'; psave(); pMeasureDraw()");
  const before = f.snapshot();
  assert.equal(undoButton(f).disabled, true);
  f.key('undo');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.state().pR.length, 0);
});

test('measurement undo restores a linked section after its width and anchor followed the room', () => {
  const f = linkedRoom(), before = f.snapshot(), history = f.state().pU.length;
  f.apply(3600);
  const changed = f.snapshot();
  assert.equal(changed.sections[0].section.RW, 3600);
  assert.deepEqual(changed.sections[0].at, [1800, 1200]);
  assert.deepEqual(changed.sections[0].section.items, before.sections[0].section.items);
  assert.equal(f.state().pU.length, history + 1);
  f.run('pMeasureOpen(plan.rooms[0],1)');
  assert.equal(undoButton(f).disabled, false);
  f.key('undo');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.snapshot().sections[0].section.RW, 3000);
  assert.deepEqual(f.snapshot().sections[0].at, [1500, 1200]);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().pR.length, 1);
  f.run('pRedo()');
  assert.deepEqual(f.snapshot(), changed, 'normal redo must restore the linked width with the measurement');
});

test('section material, height or axis changes cannot be undone as only a wall measurement', () => {
  for (const change of [
    'plan.sections[0].section.items[0].x = 200',
    'plan.sections[0].section.H = 3000',
    "plan.sections[0].axis = 'v'"
  ]) {
    const f = linkedRoom(); f.apply(3600);
    // Keep the same top snapshot: a dimension difference is not sufficient if
    // this transaction also changed something outside scSyncPlan's derivation.
    f.run(change + '; scSyncPlan(); pMeasureOpen(plan.rooms[0],0)');
    const before = f.snapshot(), history = f.state().pU.length;
    assert.equal(undoButton(f).disabled, true, change);
    f.key('undo');
    assert.deepEqual(f.snapshot(), before, change);
    assert.equal(f.state().pU.length, history, change);
    assert.equal(f.state().pR.length, 0, change);
  }
});

test('door offsets following a measured wall are reversible but door identity and width changes are not', () => {
  const setup = () => {
    const f = makeL();
    f.run("plan.rooms[0].ops = [{ id:1, k:'door', e:0, at:1800, w:900, ref:1, hand:0, side:1 }]");
    return f;
  };
  const f = setup(), before = f.snapshot(), history = f.state().pU.length;
  f.apply(3600);
  assert.equal(f.snapshot().rooms[0].ops[0].at, 2400, 'the door stays 300 mm from the measured end corner');
  assert.equal(undoButton(f).disabled, false);
  f.key('undo');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().pR.length, 1);
  for (const change of ['plan.rooms[0].ops[0].id = 2', 'plan.rooms[0].ops[0].w = 1000']) {
    const altered = setup(); altered.apply(3600); altered.run(change + '; pMeasureDraw()');
    const snapshot = altered.snapshot(), steps = altered.state().pU.length;
    assert.equal(undoButton(altered).disabled, true, change);
    altered.key('undo');
    assert.deepEqual(altered.snapshot(), snapshot, change);
    assert.equal(altered.state().pU.length, steps, change);
    assert.equal(altered.state().pR.length, 0, change);
  }
});

test('a first dimension under 100 mm waits for confirmation and retype changes nothing', () => {
  const f = makeL(), before = f.snapshot(), history = f.state().pU.length;
  f.type(30); f.key('next');
  assertWarning(f, 30, before, history, 0);
  f.confirm('重打');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().ppad.v, '');
  assert.equal(f.bar.style.display, 'none');
  f.type(3000); f.key('next');
  assert.equal(f.snapshot().rooms[0].measure.values[0], 3000);
  assert.equal(f.state().pU.length, history + 1);
  assert.equal(f.state().ppad.index, 1);
});

for (const value of [100, 30000]) test(`the first dimension ${value} mm has no sketch-scale warning`, () => {
  const f = makeL(); f.apply(value);
  assert.equal(f.snapshot().rooms[0].measure.values[0], value);
  assert.equal(f.state().pU.length, 2);
  assert.equal(f.state().ppad.index, 1);
  assert.notEqual(f.bar.style.display, 'flex');
});

for (const value of [200, 5000]) test(`the ${value} mm ratio boundary waits for confirmation`, () => {
  const f = makeL(); f.apply(3000);
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(value); f.key('next');
  assertWarning(f, value, before, history, 1);
  f.confirm('確定');
  assert.equal(f.snapshot().rooms[0].measure.values[1], value);
  assert.equal(lengths(f.snapshot().rooms[0])[1], value);
  assert.equal(f.state().pU.length, history + 1);
  assert.equal(f.state().ppad.index, 2);
  assert.equal(f.bar.style.display, 'none');
});

for (const value of [201, 4999]) test(`a ${value} mm dimension inside the ratio limits applies immediately`, () => {
  const f = makeL(); f.apply(3000); f.apply(value);
  assert.equal(f.snapshot().rooms[0].measure.values[1], value);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.state().ppad.index, 2);
  assert.notEqual(f.bar.style.display, 'flex');
});

test('suspicious dimensions still ask after saving and reopening the measured room', () => {
  for (const reload of [false, true]) for (const value of [400, 10000]) {
    let f = makeL(); f.apply(6000); f.key('done'); f.flush();
    if (reload) f = fixture(JSON.parse(f.storage.get('gz-plan')));
    f.run('pMeasureOpen(plan.rooms[0])');
    assert.equal(lengths(f.snapshot().rooms[0])[1], 1000);
    const before = f.snapshot(), history = f.state().pU.length;
    f.type(value); f.key('next'); assertWarning(f, value, before, history, 1);
  }
});

test('sketch scaling and measurement undo stay with the selected room despite matching edge directions elsewhere', () => {
  const f = makeL(); f.apply(6000); f.key('done');
  const firstRoom = f.snapshot().rooms[0];
  // Same six directions, but a different vertical proportion and origin. Room
  // 1 would predict 2000; this room must predict 6000 after its first 6000 entry.
  const second = [[10000, 0], [13000, 0], [13000, 3000], [11000, 3000], [11000, 9000], [10000, 9000]];
  f.run('pOutlineStart()'); f.run(`pOutlineCommit(${JSON.stringify(second)})`);
  const secondBlank = f.snapshot(), initialHistory = f.state().pU.length;
  assert.equal(f.state().ppad.rid, 2);
  f.apply(6000);
  assert.equal(lengths(f.snapshot().rooms[1])[1], 3000);
  const before = f.snapshot(); f.type(1200); f.key('next');
  assertWarning(f, 1200, before, initialHistory + 1, 1);
  assert.deepEqual(f.snapshot().rooms[0], firstRoom);
  f.key('undo');
  assert.deepEqual(f.snapshot(), secondBlank);
  assert.deepEqual(f.snapshot().rooms[0], firstRoom);
  assert.deepEqual(f.read('psel'), { k: 'wall', rid: 2, i: 0 });
  assert.equal(f.state().ppad.rid, 2);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, initialHistory);
  assert.equal(f.state().pR.length, 1);
});

test('a measured wall can be corrected below 100 mm only after explicit confirmation', () => {
  const f = makeL(); f.apply(3000); f.choose(0);
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(99); f.key('next');
  assertWarning(f, 99, before, history, 0);
  f.confirm('確定');
  assert.equal(f.snapshot().rooms[0].measure.values[0], 99);
  assert.equal(f.state().pU.length, history + 1);
});

for (const intent of ['prev', 'select', 'done']) test(`confirmation preserves the pending ${intent} navigation intent`, () => {
  const f = makeL(); f.apply(3000);
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(200);
  if (intent === 'select') f.choose(4); else f.key(intent);
  assertWarning(f, 200, before, history, 1);
  f.confirm('確定');
  assert.equal(f.snapshot().rooms[0].measure.values[1], 200);
  assert.equal(f.state().pU.length, history + 1);
  if (intent === 'done') assert.equal(f.state().ppad, null);
  else assert.equal(f.state().ppad.index, intent === 'prev' ? 0 : 4);
});

test('retype while stopping stays on the original wall with the keypad open', () => {
  const f = makeL(); f.apply(3000);
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(30); f.key('done'); assertWarning(f, 30, before, history, 1);
  f.confirm('重打');
  assert.equal(f.state().ppad.mode, 'measure');
  assert.equal(f.state().ppad.index, 1);
  assert.equal(f.state().ppad.v, '');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, history);
});

test('confirmed suspicious input still uses the existing dimension-mismatch workflow', () => {
  const f = fixture(); outline(f); f.apply(3000); f.apply(2400);
  f.run('pMeasureOpen(plan.rooms[0],2)');
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(30); f.key('next'); assertWarning(f, 30, before, history, 2);
  f.confirm('確定');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, history);
  assert.match(f.bar.textContent, /量的尺寸對不起來.*2,970 mm/);
  assert.deepEqual(actions(f), ['拉成方正', '重打一面']);
  f.confirm('重打一面');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().ppad.v, '');
});

test('stop after a confirmed suspicious mismatch exits without asking again or changing history', () => {
  const f = fixture(); outline(f); f.apply(3000); f.apply(2400);
  f.run('pMeasureOpen(plan.rooms[0],2)');
  const before = f.snapshot(), history = f.state().pU.length;
  f.type(30); f.key('next'); assertWarning(f, 30, before, history, 2);
  f.confirm('確定');
  assert.match(f.bar.textContent, /量的尺寸對不起來/);
  assert.deepEqual(actions(f), ['拉成方正', '重打一面']);
  f.key('done');
  assert.equal(f.state().ppad, null);
  assert.equal(f.bar.style.display, 'none');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().pR.length, 0);
  assert.match(f.messages.at(-1), /未套用|沒套用|未採用|捨棄/);
});

test('confirming an entry twice cannot duplicate its transaction or navigation', () => {
  const f = makeL(); f.type(30); f.key('next');
  const accept = f.bar.actions?.find(action => action[0] === '確定')?.[1];
  assert.equal(typeof accept, 'function');
  accept(); const after = f.snapshot(), history = f.state().pU.length, index = f.state().ppad.index;
  accept();
  assert.deepEqual(f.snapshot(), after);
  assert.equal(f.state().pU.length, history);
  assert.equal(f.state().ppad.index, index);
});

test('undo cancels a pending warning so its stale confirm action cannot reapply the entry', () => {
  const f = makeL(), blank = f.snapshot(); f.apply(3000); f.type(30); f.key('next');
  const accept = f.bar.actions?.find(action => action[0] === '確定')?.[1];
  assert.equal(typeof accept, 'function');
  f.key('undo');
  assert.deepEqual(f.snapshot(), blank);
  assert.equal(f.state().ppad.index, 0);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().pR.length, 1);
  accept();
  assert.deepEqual(f.snapshot(), blank);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().pR.length, 1);
});
