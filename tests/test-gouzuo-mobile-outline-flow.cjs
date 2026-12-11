'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture, outline, rectangle, lengths, plain } = require('./gouzuo-mobile-outline-fixture.cjs');

test('outline strokes autosave and undo corners without entering the room undo history', () => {
  const f = fixture(); f.run('pOutlineStart()');
  const points = [[0, 0], [2000, 0], [2000, 1800]];
  f.run(`pOutlineSave(${JSON.stringify(points)})`); f.flush();
  assert.deepEqual(f.state().plan.outlineDraft.pts, points);
  assert.equal(f.state().plan.rooms.length, 0);
  assert.equal(f.state().pU.length, 0);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).outlineDraft.pts, points);
  f.run('pUndo()');
  assert.deepEqual(f.state().plan.outlineDraft.pts, points.slice(0, -1));
  assert.equal(f.state().pU.length, 0);
  f.run('pRedo()');
  assert.deepEqual(f.state().plan.outlineDraft.pts, points);
  assert.equal(f.state().pU.length, 0);
});

test('stopping and reloading an unfinished outline preserves its tail and local corner undo', () => {
  const f = fixture(); f.run('pOutlineStart()');
  f.run('pOutlineSave([[0,0],[2000,0],[2000,1800]])'); f.run('pOutlineStop(false)'); f.flush();
  assert.equal(f.state().ptrace, null);
  const reloaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  assert.deepEqual(reloaded.state().plan.outlineDraft.pts, [[0, 0], [2000, 0], [2000, 1800]]);
  reloaded.run('pOutlineStart()'); reloaded.run('pUndo()');
  assert.deepEqual(reloaded.state().plan.outlineDraft.pts, [[0, 0], [2000, 0]]);
  assert.equal(reloaded.state().pU.length, 0);
});

test('a completed outline is exactly one undo step and redo restores the unmeasured polygon', () => {
  const f = fixture(); f.run('pOutlineStart()');
  f.run(`pOutlineSave(${JSON.stringify(rectangle.slice(0, 3))})`);
  f.run(`pOutlineCommit(${JSON.stringify(rectangle)})`);
  const completed = f.snapshot();
  assert.equal(completed.rooms.length, 1);
  assert.equal(completed.outlineDraft, undefined);
  assert.deepEqual(completed.rooms[0].measure.values, [null, null, null, null]);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().ppad.mode, 'measure');
  assert.equal(f.state().ppad.index, 0);
  f.run('pUndo()');
  assert.equal(f.state().plan.rooms.length, 0);
  assert.equal(f.state().plan.outlineDraft, undefined);
  assert.equal(f.state().ppad, null, 'undo must not leave a keypad referencing the removed room');
  assert.equal(f.state().pU.length, 0);
  assert.equal(f.state().pR.length, 1);
  f.run('pRedo()');
  assert.deepEqual(f.snapshot(), completed);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().pR.length, 0);
});

test('invalid or crossing contours retain the draft and add no room or undo step', () => {
  for (const points of [
    [[0, 0], [2000, 0], [2000, 1000]],
    [[0, 0], [2000, 0], [2000, 2000], [1000, 2000], [1000, -1000], [0, -1000]]
  ]) {
    const f = fixture(); f.run('pOutlineStart()');
    f.run(`pOutlineSave(${JSON.stringify(points)})`);
    const before = f.snapshot();
    assert.equal(f.run(`pOutlineCommit(${JSON.stringify(points)})`), false);
    assert.deepEqual(f.snapshot(), before);
    assert.equal(f.state().pU.length, 0);
    assert.match(f.messages.at(-1), /4 面|水平或垂直|交叉/);
  }
});

test('the close-outline command adds right-angle connectors then opens measurement', () => {
  const f = fixture(); f.run('pOutlineStart()');
  f.run('pOutlineSave([[0,0],[3000,0],[3000,2400]])');
  assert.equal(f.run('pOutlineFinish(true)'), true);
  assert.deepEqual(f.state().plan.rooms[0].pts, rectangle);
  assert.equal(f.state().pU.length, 1);
  assert.equal(f.state().ppad.mode, 'measure');
});

test('量測按下一面和直接換面都只取景一次，保留單步復原', () => {
  for (const move of [f => f.key('next'), f => f.choose(1)]) {
    const f = fixture(); outline(f);
    f.type('0300078'); assert.equal(f.state().ppad.v, '30007');
    f.key('bk'); assert.equal(f.state().ppad.v, '3000');
    const count = f.views.length, undo = f.state().pU.length;
    move(f);
    assert.equal(f.views.length, count + 1);
    assert.equal(f.state().ppad.index, 1);
    assert.equal(f.snapshot().rooms[0].measure.values[0], 3000);
    assert.equal(f.state().pU.length, undo + 1);
    f.key('undo'); assert.equal(f.snapshot().rooms[0].measure.values[0], null);
  }
});

test('measurement uses only digit and navigation keys, keeping unknown walls out of totals', () => {
  const f = fixture(); outline(f);
  assert.deepEqual(f.padEl.querySelectorAll('button').map(b => String(b.dataset.qk)),
    ['7', '8', '9', 'prev', '4', '5', '6', 'next', '1', '2', '3', 'undo', 'bk', '0', 'done']);
  assert.equal(f.padEl.querySelectorAll('.pl-ar').length, 0);
  assert.match(f.padEl.textContent, /這面牆量起來多長？（室內淨尺寸 mm）/);
  assert.match(f.padEl.querySelector('output').textContent, /？/);
  assert.deepEqual(f.stats(), { n: 0, P: 0, M: 0 });
  const before = f.snapshot(); f.key('next');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 1);
  assert.match(f.padEl.querySelector('.pl-ro').textContent, /先打這面牆的長度/);
});

test('typing alone changes no geometry or history, next commits a wall and updates the selected edge', () => {
  const f = fixture(); outline(f); const before = f.snapshot();
  f.type(3600);
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 1);
  f.key('next');
  const room = f.state().plan.rooms[0];
  assert.equal(room.measure.values[0], 3600);
  assert.equal(lengths(room)[0], 3600);
  assert.equal(f.state().ppad.index, 1);
  assert.equal(f.state().pU.length, 2);
  assert.deepEqual(f.stats(), { n: 0, P: 0, M: 0 });
});

test('sequential rectangle measurements preserve entered lengths and calculate the final two walls', () => {
  const f = fixture(); outline(f);
  f.apply(3600); f.apply(2400);
  const room = f.state().plan.rooms[0];
  assert.deepEqual(lengths(room), [3600, 2400, 3600, 2400]);
  assert.deepEqual(room.measure.values, [3600, 2400, 3600, 2400]);
  assert.deepEqual(room.measure.auto, [2, 3]);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.state().ppad, null);
  assert.deepEqual(f.stats(), { n: 1, P: 2.61, M: 8.64 });
  assert.match(f.messages.at(-1), /算出來的.*量一下對不對/);
});

test('direct wall selection commits the current entry and preserves all previous measured walls', () => {
  const f = fixture(); f.run('pOutlineStart()');
  const L = [[0, 0], [3000, 0], [3000, 1000], [1000, 1000], [1000, 3000], [0, 3000]];
  f.run(`pOutlineCommit(${JSON.stringify(L)})`);
  f.type(3600); f.choose(4);
  assert.equal(f.state().ppad.index, 4);
  assert.equal(f.state().plan.rooms[0].measure.values[0], 3600);
  f.type(1800); f.choose(1);
  assert.equal(f.state().plan.rooms[0].measure.values[4], 1800);
  f.type(1000); f.key('next');
  const room = f.state().plan.rooms[0];
  assert.equal(lengths(room)[0], 3600);
  assert.equal(lengths(room)[4], 1800);
  assert.equal(lengths(room)[1], 1000);
  assert.deepEqual(f.stats(), { n: 0, P: 0, M: 0 });
});

test('stop saves the current valid entry and reloading resumes at the next unmeasured wall', () => {
  const f = fixture(); outline(f); f.type(4200); f.key('done'); f.flush();
  assert.equal(f.state().ppad, null);
  const raw = JSON.parse(f.storage.get('gz-plan'));
  assert.deepEqual(raw.rooms[0].measure.values, [4200, null, null, null]);
  const loaded = fixture(raw);
  assert.deepEqual(loaded.state().plan.rooms[0].measure.values, [4200, null, null, null]);
  assert.deepEqual(loaded.stats(), { n: 0, P: 0, M: 0 });
  loaded.run('pMeasureOpen(plan.rooms[0])');
  assert.equal(loaded.state().ppad.index, 1);
  assert.match(loaded.padEl.querySelector('output').textContent, /？/);
});

test('measurement undo and redo restore exact constraints and invalidate the area cache', () => {
  const f = fixture(); outline(f); f.apply(3600);
  const oneWall = f.snapshot(); f.apply(2400);
  const complete = f.snapshot(); assert.equal(f.stats().n, 1);
  f.run('pUndo()');
  assert.deepEqual(f.snapshot(), oneWall);
  assert.equal(f.stats().n, 0);
  assert.equal(f.state().ppad.index, 1);
  assert.deepEqual(f.read('psel'), { k: 'wall', rid: 1, i: 1 });
  f.run('pRedo()');
  assert.deepEqual(f.snapshot(), complete);
  assert.equal(f.stats().n, 1);
});

test('a conflicting measured value on a calculated wall enters mismatch without mutating the room', () => {
  const f = fixture(); outline(f); f.apply(3600); f.apply(2400);
  f.run('pMeasureOpen(plan.rooms[0],2)');
  assert.match(f.padEl.querySelector('.pl-ro').textContent, /算出來的.*量一下對不對/);
  const before = f.snapshot(), steps = f.state().pU.length;
  f.type(3500); f.key('next');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  assert.match(f.bar.textContent, /量的尺寸對不起來.*100 mm/);
  assert.deepEqual(plain(f.bar.actions.map(a => a[0])), ['拉成方正', '重打一面']);
  f.confirm('拉成方正');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  assert.equal(f.state().ppad.v, '');
  f.key('done'); assert.equal(f.state().ppad, null);
});

test('legacy plans load without measurement flags and still contribute their original area', () => {
  const legacy = { v: 1, T: 120, nextId: 2, rooms: [{ id: 1, name: '舊房間', closed: true, pts: rectangle, t: [120, 120, 120, 120], ops: [] }] };
  const f = fixture(legacy);
  assert.deepEqual(f.state().plan.rooms[0], legacy.rooms[0]);
  assert.deepEqual(f.stats(), { n: 1, P: 2.18, M: 7.2 });
});

test('malformed draft data is discarded without losing valid legacy rooms', () => {
  const legacy = { v: 1, T: 120, nextId: 2, rooms: [{ id: 1, name: '', closed: true, pts: rectangle, t: [120, 120, 120, 120], ops: [] }], outlineDraft: { pts: [[0, 0], [100, 100]] } };
  const f = fixture(legacy);
  assert.equal(f.state().plan.rooms.length, 1);
  assert.equal(f.state().plan.outlineDraft, undefined);
  assert.equal(f.stats().n, 1);
});

test('one finger draws on an empty canvas and pointer cancellation creates no draft or history', () => {
  const f = fixture();
  f.down(1, 80, 120); f.move(1, 230, 120); f.up(1, 230, 120, 'pointercancel');
  assert.equal(f.state().plan.rooms.length, 0);
  assert.equal(f.state().plan.outlineDraft, undefined);
  assert.equal(f.state().pU.length, 0);
  assert.equal(f.vUndo.disabled, true);
  f.down(2, 80, 120); f.move(2, 230, 120); f.up(2, 230, 120);
  assert.equal(f.state().plan.outlineDraft.pts.length, 2);
  assert.equal(f.state().pU.length, 0);
});

test('a second finger switches an in-flight stroke to pan/zoom without adding a wall', () => {
  const f = fixture(); f.run('pOutlineStart()'); f.run('pOutlineSave([[0,0],[2000,0]])');
  const before = f.snapshot();
  f.down(1, 240, 80); f.move(1, 240, 180);
  f.down(2, 100, 100);
  assert.equal(f.run('PG.t'), 'pinch');
  f.move(2, 80, 100); f.up(1, 240, 180); f.up(2, 80, 100);
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 0);
});

test('tapping a saved unfinished room reopens the measurement keypad', () => {
  const f = fixture(); outline(f); f.apply(3600); f.key('done');
  f.down(1, 190, 190); f.up(1, 190, 190);
  assert.equal(f.state().ppad?.mode, 'measure');
  assert.equal(f.state().ppad.index, 1);
});

test('a complete finger stroke closes automatically and adds exactly one unmeasured room', () => {
  const f = fixture();
  f.down(1, 80, 120);
  for (const [x, y] of [[230, 122], [231, 165], [230, 200], [150, 201], [80, 200], [79, 155], [80, 122]]) f.move(1, x, y);
  f.up(1, 80, 122);
  const state = f.state();
  assert.equal(state.plan.rooms.length, 1);
  assert.equal(state.plan.rooms[0].closed, true);
  assert.equal(state.plan.rooms[0].pts.length, 4);
  assert.deepEqual(state.plan.rooms[0].measure.values, [null, null, null, null]);
  assert.equal(state.plan.outlineDraft, undefined);
  assert.equal(state.pU.length, 1);
  assert.equal(state.ppad.mode, 'measure');
});

test('physical Enter advances measurement and Escape saves before closing the numeric-only keypad', () => {
  const f = fixture(); outline(f); f.type(3000);
  f.run("pKey({key:'Enter',target:document.body,preventDefault(){}})");
  assert.equal(f.state().ppad.index, 1);
  assert.equal(f.state().plan.rooms[0].measure.values[0], 3000);
  f.type(2400);
  f.run("pKey({key:'Escape',target:document.body,preventDefault(){}})");
  assert.equal(f.state().ppad, null);
  assert.deepEqual(f.state().plan.rooms[0].measure.values, [3000, 2400, 3000, 2400]);
});

test('a tap on a different wall selects it while the measurement keypad is already open', () => {
  const f = fixture(); outline(f); f.apply(3000);
  f.down(1, 40, 200); f.up(1, 40, 200);
  assert.equal(f.state().ppad?.mode, 'measure');
  assert.equal(f.state().ppad.index, 3);
  assert.equal(f.state().plan.rooms[0].measure.values[0], 3000);
});

test('completing dimensions invalidates area cache even when no vertex coordinates change', () => {
  const f = fixture(); outline(f); const points = f.state().plan.rooms[0].pts;
  assert.equal(f.stats().n, 0);
  f.apply(3000); assert.equal(f.stats().n, 0);
  f.apply(2400);
  assert.deepEqual(f.state().plan.rooms[0].pts, points);
  assert.deepEqual(f.stats(), { n: 1, P: 2.18, M: 7.2 });
});

test('accepting the right-angle value fills an as-yet-unmeasured but already constrained wall', () => {
  const f = fixture(); outline(f); f.apply(3000); f.choose(2);
  assert.equal(f.state().plan.rooms[0].measure.values[2], null);
  const points = f.state().plan.rooms[0].pts, steps = f.state().pU.length;
  f.type(2900); f.key('next');
  assert.match(f.bar.textContent, /量的尺寸對不起來/);
  f.confirm('拉成方正');
  assert.equal(f.state().plan.rooms[0].measure.values[2], 3000);
  assert.deepEqual(f.state().plan.rooms[0].pts, points);
  assert.equal(f.state().pU.length, steps + 1);
});

test('remeasuring a completed room rejects a shrink that would overlap existing doors', () => {
  const room = { id: 1, name: '有門的房間', closed: true, pts: rectangle, t: [120, 120, 120, 120],
    measure: { v: 1, values: [3000, 2400, 3000, 2400], auto: [2, 3] },
    ops: [
      { id: 2, e: 0, k: 'd', at: 300, w: 900, hinge: 0, out: 0, ref: 0 },
      { id: 3, e: 0, k: 'd', at: 1800, w: 900, hinge: 1, out: 0, ref: 1 }
    ] };
  const f = fixture({ v: 1, T: 120, nextId: 4, rooms: [room] });
  f.run('pMeasureOpen(plan.rooms[0],0)');
  const before = f.snapshot(), steps = f.state().pU.length;
  f.type(2200); f.key('next');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  assert.match(f.padEl.querySelector('.pl-ro').textContent, /門|疊/);
});

test('continuing after zooming out preserves existing short screen-space corners', () => {
  const f = fixture(), prefix = [[0, 0], [4000, 0], [4000, 500], [6500, 500]];
  f.run('pOutlineStart()'); f.run(`pOutlineSave(${JSON.stringify(prefix)})`);
  f.run('pview={s:0.01,ox:40,oy:80}');
  f.down(1, 105, 85); f.move(1, 105, 185); f.up(1, 105, 185);
  assert.deepEqual(f.state().plan.outlineDraft.pts.slice(0, prefix.length), prefix);
  assert.deepEqual(f.state().plan.outlineDraft.pts.at(-1), [6500, 10500]);
  assert.equal(f.state().pU.length, 0);
});

test('explicit closing after zooming out keeps the saved contour corners', () => {
  const f = fixture(), points = [[0, 0], [4000, 0], [4000, 500], [6500, 500], [6500, 10000]];
  f.run('pOutlineStart()'); f.run(`pOutlineSave(${JSON.stringify(points)})`);
  f.run('pview={s:0.01,ox:40,oy:80}');
  f.run('pOutlineFinish(true)');
  assert.equal(f.state().plan.rooms.length, 1);
  assert.deepEqual(f.state().plan.rooms[0].pts.slice(0, points.length), points);
  assert.equal(f.state().pU.length, 1);
});

test('a tap on the outline tail after undo neither auto-closes nor discards redo', () => {
  const f = fixture(), points = [[0, 0], [2000, 0], [2000, 1800], [800, 1800]];
  f.run('pOutlineStart()'); f.run(`pOutlineSave(${JSON.stringify(points)})`);
  f.run('pUndo()'); f.flush();
  const before = f.snapshot(), redo = f.state().ptrace.redo, writes = f.writes.length;
  f.run('pview={s:0.01,ox:40,oy:80}');
  f.down(1, 60, 98); f.up(1, 60, 98); f.flush();
  assert.deepEqual(f.snapshot(), before);
  assert.deepEqual(f.state().ptrace.redo, redo);
  assert.equal(f.writes.length, writes);
  f.run('pRedo()');
  assert.deepEqual(f.state().plan.outlineDraft.pts, points);
  assert.equal(f.state().pU.length, 0);
});

test('undo during a live stroke removes one segment and releasing the finger cannot restore it', () => {
  const f = fixture();
  f.down(1, 80, 120); f.move(1, 230, 120); f.move(1, 230, 170); f.move(1, 230, 220);
  const live = f.read('pOutlinePoints()');
  assert.equal(live.length, 3);
  assert.equal(f.state().plan.outlineDraft, undefined);
  assert.equal(f.vUndo.disabled, false);
  f.run('pUndo()');
  assert.deepEqual(f.state().plan.outlineDraft.pts, live.slice(0, -1));
  assert.equal(f.run('PG'), null);
  assert.equal(f.run('ppts.size'), 0);
  f.up(1, 230, 220);
  assert.deepEqual(f.state().plan.outlineDraft.pts, live.slice(0, -1));
  f.run('pRedo()');
  assert.deepEqual(f.state().plan.outlineDraft.pts, live);
  assert.equal(f.state().pU.length, 0);
});

test('ordinary edits keep valid measured metadata and drop it when the geometry no longer matches', () => {
  const f = fixture(); outline(f); f.apply(3000); f.apply(2400);
  const measure = f.state().plan.rooms[0].measure;
  f.run('plan.rooms[0].pts=plan.rooms[0].pts.map(q=>[q[0]+500,q[1]+250]);pdone()');
  assert.deepEqual(f.state().plan.rooms[0].measure, measure);
  f.run('plan.rooms[0].pts[1][0]+=200;pdone()');
  assert.equal(f.state().plan.rooms[0].measure, undefined);
  assert.equal(f.stats().n, 1);
  f.flush();
  const reloaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  assert.deepEqual(reloaded.state().plan.rooms[0], f.state().plan.rooms[0]);
});

test('a low mismatch bar in narrow portrait collapses the keypad until the wall is re-entered', () => {
  const f = fixture(); f.app.clientWidth = 320; f.app.clientHeight = 568; f.bar.offsetTop = 140;
  outline(f); f.apply(3000); f.apply(2400); f.run('pMeasureOpen(plan.rooms[0],2)');
  const before = f.snapshot(), steps = f.state().pU.length;
  f.type(2900); f.key('next');
  assert.match(f.bar.textContent, /量的尺寸對不起來/);
  assert.equal(f.app.classList.contains('pl-gapc'), true);
  assert.equal(f.padEl.style.gridTemplateRows, '52px');
  assert.equal(f.state().ppad.mode, 'measure');
  assert(f.state().ppad.gap);
  f.confirm('重打一面');
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.equal(f.padEl.style.gridTemplateRows, '52px 36px repeat(4,44px)');
  assert.equal(f.state().ppad.gap, null);
  assert.equal(f.bar.style.display, 'none');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
});

test('accepting the calculated mismatch restores all measurement keys without a no-op undo', () => {
  const f = fixture(); f.app.clientWidth = 320; f.app.clientHeight = 568; f.bar.offsetTop = 140;
  outline(f); f.apply(3000); f.apply(2400); f.run('pMeasureOpen(plan.rooms[0],2)');
  const before = f.snapshot(), steps = f.state().pU.length;
  f.type(2900); f.key('next');
  assert.equal(f.app.classList.contains('pl-gapc'), true);
  f.confirm('拉成方正');
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.equal(f.padEl.style.gridTemplateRows, '52px 36px repeat(4,44px)');
  assert.equal(f.state().ppad.gap, null);
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
});

test('landscape keeps the measurement keys visible and rotation releases portrait collapse', () => {
  const f = fixture(); f.app.clientWidth = 320; f.app.clientHeight = 568; f.bar.offsetTop = 140;
  outline(f); f.apply(3000); f.apply(2400); f.run('pMeasureOpen(plan.rooms[0],2)');
  f.type(2900); f.key('next');
  assert.equal(f.app.classList.contains('pl-gapc'), true);
  f.app.clientWidth = 700; f.app.clientHeight = 390;
  f.run('LS=()=>true;pMeasureFit(false)');
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.equal(f.padEl.style.gridTemplateRows, '52px 36px repeat(4,minmax(38px,52px))');
  assert(f.state().ppad.gap);
  assert.match(f.bar.textContent, /量的尺寸對不起來/);
  f.confirm('重打一面'); f.type(2900); f.key('next');
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.equal(f.padEl.style.gridTemplateRows, '52px 36px repeat(4,minmax(38px,52px))');
});

test('undo returns to the measured wall and clears the mismatch without changing legacy numeric pad sizing', () => {
  const f = fixture(); f.app.clientWidth = 320; f.app.clientHeight = 568; f.bar.offsetTop = 140;
  outline(f); f.apply(3000); f.apply(2400); f.run('pMeasureOpen(plan.rooms[0],2)');
  f.type(2900); f.key('next');
  assert.equal(f.app.classList.contains('pl-gapc'), true);
  f.run('pUndo()');
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.equal(f.padEl.classList.contains('pl-measure'), true);
  assert.equal(f.state().ppad.index, 1);
  assert.equal(f.bar.style.display, 'none');
  f.run("closePad();ppad={v:'',start:[0,0]};padRows()");
  assert.equal(f.padEl.style.gridTemplateRows, '46px repeat(4,44px)');
  f.run("app.classList.add('pl-gapc');padRows()");
  assert.equal(f.padEl.style.gridTemplateRows, '46px');
  f.run('LS=()=>true;padRows()');
  assert.equal(f.padEl.style.gridTemplateRows, '');
});

test('a short recess can be measured first and followed by a longer wall through the real keypad controller', () => {
  const f = fixture(), points = [[0, 0], [3000, 0], [3000, 3000], [2000, 3000], [2000, 2000],
    [1000, 2000], [1000, 2500], [250, 2500], [250, 1500], [0, 1500]];
  f.run('pOutlineStart()'); f.run(`pOutlineCommit(${JSON.stringify(points)})`);
  f.choose(3); f.type(100); f.key('next');
  const previous = f.snapshot(), steps = f.state().pU.length;
  f.choose(5); f.type(1000); f.key('next');
  f.confirm('確定'); // 相對第一個短凹口的草圖比例差 20 倍，先確認再沿用原本的尺寸求解。
  const after = f.snapshot();
  assert.equal(after.rooms[0].measure.values[3], 100);
  assert.equal(after.rooms[0].measure.values[5], 1000);
  assert.ok(Math.abs(lengths(after.rooms[0])[3] - 100) < 1e-5);
  assert.ok(Math.abs(lengths(after.rooms[0])[5] - 1000) < 1e-5);
  assert.equal(f.state().ppad.index, 6);
  assert.equal(f.state().ppad.v, '');
  assert.equal(f.state().pU.length, steps + 1);
  f.run('pUndo()'); assert.deepEqual(f.snapshot(), previous);
  f.run('pRedo()'); assert.deepEqual(f.snapshot(), after);
  f.flush();
  const reloaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  assert.deepEqual(reloaded.state().plan.rooms[0], after.rooms[0]);
  assert.equal(reloaded.stats().n, 0);
});

test('stop discards only an invalid current measurement while retaining saved geometry and undo steps', () => {
  for (const invalid of [0, 5]) {
    const f = fixture(); outline(f); f.apply(3000);
    const before = f.snapshot(), steps = f.state().pU.length;
    f.type(invalid); f.key('next');
    assert(f.state().ppad, 'the invalid entry remains editable after next');
    f.key('done');
    assert.equal(f.state().ppad, null, 'stop must leave the keypad even if the draft is invalid');
    assert.equal(f.app.classList.contains('pl-pad'), false);
    assert.equal(f.app.classList.contains('pl-gapc'), false);
    assert.deepEqual(f.snapshot(), before);
    assert.equal(f.state().pU.length, steps);
    assert.match(f.messages.at(-1), /未套用|沒套用|未採用|捨棄/);
    f.flush();
    const loaded = fixture(JSON.parse(f.storage.get('gz-plan')));
    assert.deepEqual(loaded.state().plan.rooms[0], before.rooms[0]);
    loaded.run('pMeasureOpen(plan.rooms[0])');
    assert.equal(loaded.state().ppad.index, 1);
    assert.equal(loaded.state().ppad.v, '');
  }
});

test('stop exits a measurement mismatch without accepting the conflicting value or adding history', () => {
  const f = fixture(); outline(f); f.apply(3000); f.apply(2400);
  f.run('pMeasureOpen(plan.rooms[0],2)');
  const before = f.snapshot(), steps = f.state().pU.length;
  f.type(2900); f.key('next');
  assert(f.state().ppad.gap);
  assert.match(f.bar.textContent, /量的尺寸對不起來/);
  f.key('done');
  assert.equal(f.state().ppad, null);
  assert.equal(f.bar.style.display, 'none');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  assert.match(f.messages.at(-1), /未套用|沒套用|未採用|捨棄/);
});

const oldEditedPartialPlan = () => ({ v: 1, T: 120, nextId: 2, rooms: [{
  id: 1, name: '舊版改過的房間', closed: true, pts: [[0, 0], [3000, 0], [3200, 2400], [0, 2400]],
  t: [120, 120, 120, 120], ops: [], measure: { v: 1, values: [3000, null, null, null], auto: [] }
}] });

test('an old nonorthogonal partial plan stays outside area totals and retains review metadata through storage', () => {
  const original = oldEditedPartialPlan(), f = fixture(original);
  assert.deepEqual(f.state().plan.rooms[0].pts, original.rooms[0].pts);
  assert.deepEqual(f.state().plan.rooms[0].measure, { v: 1, values: [3000, null, null, null], auto: [], review: true });
  assert.deepEqual(f.stats(), { n: 0, P: 0, M: 0 });
  f.run('psave()'); f.flush();
  const saved = JSON.parse(f.storage.get('gz-plan'));
  assert.equal(saved.v, 1);
  assert.equal(saved.rooms[0].measure.review, true);
  const loaded = fixture(saved);
  assert.deepEqual(loaded.state().plan.rooms[0], f.state().plan.rooms[0]);
  assert.deepEqual(loaded.stats(), { n: 0, P: 0, M: 0 });
});

test('opening an old nonorthogonal partial room shows a review sheet rather than the orthogonal measurement keypad', () => {
  const f = fixture(oldEditedPartialPlan()), before = f.snapshot(), steps = f.state().pU.length;
  f.run('pMeasureOpen(plan.rooms[0])');
  assert.equal(f.state().ppad, null);
  assert.equal(f.sheet.style.display, 'flex');
  assert.match(f.sheet.textContent, /核對房間尺寸/);
  assert.match(f.sheet.textContent, /圖上計算長度/);
  assert.match(f.sheet.textContent, /未實測|未量|未填|還沒量|待核對/);
  assert.match(f.sheet.textContent, /不計坪數|不算坪數|不列入.*坪數|不.*合計/);
  assert.match(f.sheet.textContent, /3,000/);
  assert.match(f.sheet.textContent, /2,408/);
  assert.match(f.sheet.textContent, /3,200/);
  assert.match(f.sheet.textContent, /2,400/);
  f.run('closeSheet()');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  f.run('pMeasureOpen(plan.rooms[0])');
  f.sheetClick('保留待核對');
  assert.equal(f.sheet.style.display, 'none');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, steps);
  assert.equal(f.stats().n, 0);
});

test('a review room can use the existing wall editor while remaining unverified and excluded from totals', () => {
  const f = fixture(oldEditedPartialPlan());
  f.run('pMeasureOpen(plan.rooms[0])');
  const wall = f.sheet.querySelector('[data-measure-edit="0"]');
  assert(wall, 'each review row must provide a wall editor action');
  assert.equal(typeof f.sheet.onclick, 'function');
  f.sheet.onclick({ target: wall });
  assert(f.numeric(), 'review must provide a usable legacy wall editor');
  assert.match(f.numeric().title, /這面牆多長/);
  const before = f.snapshot(), steps = f.state().pU.length;
  f.acceptNumeric(3400);
  const changed = f.snapshot();
  assert.ok(Math.abs(lengths(changed.rooms[0])[0] - 3400) < 1e-5);
  assert.equal(changed.rooms[0].measure.review, true);
  assert.notEqual(changed.rooms[0].measure.values[0], 3000, 'the old stale measurement must not survive a different wall length');
  assert.equal(f.run('pMeasurePending(plan.rooms[0])'), true);
  assert.equal(f.stats().n, 0);
  assert.equal(f.state().pU.length, steps + 1);
  f.run('pUndo()'); assert.deepEqual(f.snapshot(), before);
  f.run('pRedo()'); assert.deepEqual(f.snapshot(), changed);
  f.flush();
  const loaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  assert.equal(loaded.state().plan.rooms[0].measure.review, true);
  assert.equal(loaded.stats().n, 0);
});

test('ordinary edits cannot silently clear review even when every previous measurement was populated', () => {
  const seed = oldEditedPartialPlan(), r = seed.rooms[0];
  r.measure = { v: 1, values: lengths(r), auto: [], review: true };
  const f = fixture(seed);
  assert.equal(f.stats().n, 0);
  f.run('plan.rooms[0].pts[2][0]+=100;pdone()');
  assert.equal(f.state().plan.rooms[0].measure.review, true);
  assert.equal(f.run('pMeasurePending(plan.rooms[0])'), true);
  assert.equal(f.stats().n, 0);
  f.run('plan.rooms[0].pts[2][0]=3000;pdone()');
  assert.equal(f.state().plan.rooms[0].measure.review, true, 'becoming rectangular again is not explicit verification');
  assert.equal(f.stats().n, 0);
});

test('editing a partially measured outline preserves its original proportions in the saved room', () => {
  const f = fixture(); outline(f); f.apply(6000); f.key('done');
  f.run('plan.rooms[0].pts[2][0]+=200;pdone()');
  f.flush(); const loaded = fixture(JSON.parse(f.storage.get('gz-plan'))).snapshot().rooms[0];
  assert.deepEqual(loaded.pts, [[0, 0], [6000, 0], [6200, 2400], [0, 2400]]);
  assert.deepEqual(loaded.measure.values, [6000, null, null, null]);
  assert.deepEqual(loaded.measure.sketch, [3000, 2400, 3000, 2400]);
});

test('a triangular unfinished old plan remains reviewable and does not contribute area', () => {
  const seed = oldEditedPartialPlan(); seed.rooms[0].pts = [[0, 0], [3000, 0], [0, 2400]];
  seed.rooms[0].t = [120, 120, 120];
  const f = fixture(seed);
  assert.equal(f.state().plan.rooms.length, 1);
  assert.deepEqual(f.state().plan.rooms[0].pts, seed.rooms[0].pts);
  assert.deepEqual(f.state().plan.rooms[0].measure, { v: 1, values: [3000, null, null], auto: [], review: true });
  assert.equal(f.stats().n, 0);
  f.run('pMeasureOpen(plan.rooms[0])');
  assert.equal(f.state().ppad, null);
  assert.match(f.sheet.textContent, /核對房間尺寸/);
  assert.equal(f.sheet.querySelectorAll('[data-measure-edit]').length, 3);
});

test('explicit review confirmation changes only verification state and adds exactly one reversible step', () => {
  const f = fixture(oldEditedPartialPlan());
  f.run('pMeasureOpen(plan.rooms[0])');
  const before = f.snapshot(), steps = f.state().pU.length;
  f.sheetClick('已逐面核對，使用這張圖');
  const after = f.snapshot();
  assert.equal(after.rooms[0].measure, undefined);
  assert.deepEqual(after.rooms[0].pts, before.rooms[0].pts);
  assert.deepEqual(f.stats(), { n: 1, P: 2.25, M: 7.44 });
  assert.equal(f.state().pU.length, steps + 1);
  assert.equal(f.sheet.style.display, 'none');
  f.run('pUndo()');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.stats().n, 0);
  f.run('pRedo()');
  assert.deepEqual(f.snapshot(), after);
  assert.equal(f.stats().n, 1);
  f.flush();
  const loaded = fixture(JSON.parse(f.storage.get('gz-plan')));
  assert.equal(loaded.state().plan.rooms[0].measure, undefined);
  assert.equal(loaded.stats().n, 1);
});

test('review confirmation is harmless after its room was removed or already confirmed', () => {
  const f = fixture(oldEditedPartialPlan());
  f.run('pMeasureOpen(plan.rooms[0]);plan.rooms=[]');
  const empty = f.snapshot(), steps = f.state().pU.length;
  f.run('pMeasureConfirmReview(1)');
  assert.deepEqual(f.snapshot(), empty);
  assert.equal(f.state().pU.length, steps);
  const done = fixture({ v: 1, T: 120, nextId: 2, rooms: [{ id: 1, name: '', closed: true, pts: rectangle, t: [120, 120, 120, 120], ops: [] }] });
  const before = done.snapshot(); done.run('pMeasureConfirmReview(1)');
  assert.deepEqual(done.snapshot(), before);
  assert.equal(done.state().pU.length, 0);
});

test('review confirmation cannot accept a self-intersecting room or bypass the geometry gate', () => {
  const f = fixture(oldEditedPartialPlan());
  f.run('plan.rooms[0].pts=[[0,0],[3000,2400],[0,2400],[3000,0]];pMeasureOpen(plan.rooms[0])');
  const before = f.snapshot(), steps = f.state().pU.length;
  assert.equal(f.run('padBad(plan.rooms[0])'), '牆會交叉');
  f.sheetClick('已逐面核對，使用這張圖');
  assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().plan.rooms[0].measure.review, true);
  assert.equal(f.state().pU.length, steps);
  assert.equal(f.sheet.style.display, 'flex');
  assert.deepEqual(f.stats(), { n: 0, P: 0, M: 0 });
  assert.match(f.messages.at(-1), /交叉/);
});

test('section placement on a legacy room numbered zero blocks drawing and quiet reset cancels only the transient prompt', () => {
  const seed = { v: 1, T: 120, nextId: 1, rooms: [{ id: 0, name: '舊房間', pts: rectangle, t: [120, 120, 120, 120], closed: true, ops: [] }] };
  const f = fixture(seed), before = f.snapshot();
  f.run("scPlacing=0;showBar('點房間裡要切的位置',[])");
  assert.equal(f.run('pbusy()'), true, 'room id zero must still represent active placement');
  f.run('pquiet()');
  assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none');
  assert.equal(f.run('pbusy()'), false); assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 0); assert.equal(f.state().pR.length, 0);
});

test('undo and redo cancel pending section placement without retaining an obsolete room reference', () => {
  const seed = { v: 1, T: 120, nextId: 2, rooms: [{ id: 1, name: '客廳', pts: rectangle, t: [120, 120, 120, 120], closed: true, ops: [] }] };
  const f = fixture(seed), before = f.snapshot();
  f.run("ppush();plan.rooms[0].name='更名';scPlacing=1;showBar('點房間裡要切的位置',[])");
  const edited = f.snapshot(); f.run('pUndo()');
  assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none'); assert.deepEqual(f.snapshot(), before);
  assert.equal(f.state().pU.length, 0); assert.equal(f.state().pR.length, 1);
  f.run("scPlacing=1;showBar('點房間裡要切的位置',[]);pRedo()");
  assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none'); assert.deepEqual(f.snapshot(), edited);
  assert.equal(f.state().pU.length, 1); assert.equal(f.state().pR.length, 0);
});
