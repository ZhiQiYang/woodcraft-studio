'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const start = '/* ---------- 剖面線幾何 ---------- */', end = '/* ---------- 剖面線幾何結束 ---------- */';
const source = process.env.GOUZUO_SECTION_GEOMETRY_SNIPPET ? fs.readFileSync(process.env.GOUZUO_SECTION_GEOMETRY_SNIPPET, 'utf8') : html.slice(html.indexOf(start), html.indexOf(end) + end.length);
assert(source.startsWith(start) && source.includes(end), 'the mobile app must ship the tested pure section geometry');
const api = vm.runInNewContext(source + '\n({ scRoomBox, scPointInRoom, scIntervals, scFarthest, scGeometry, scReconcile, scCreate, scMove, scDepth, scPlanPoint });');
const plain = x => JSON.parse(JSON.stringify(x));
const room = pts => ({ id: 7, name: '客廳', closed: true, pts, t: pts.map(() => 120), ops: [] });
const rect = () => room([[0, 0], [4000, 0], [4000, 5000], [0, 5000]]);
const lRoom = () => room([[0, 0], [5000, 0], [5000, 1000], [2000, 1000], [2000, 5000], [0, 5000]]);
const uRoom = () => room([[0, 0], [5000, 0], [5000, 5000], [4000, 5000], [4000, 1000], [1000, 1000], [1000, 5000], [0, 5000]]);
const create = (r, p, axis, side) => { const s = plain(api.scCreate(r, p, axis, side)); assert(s); return s; };
const geometry = (r, s) => { const g = plain(api.scGeometry(r, s)); assert(g); return g; };
const near = (a, b, m = 1e-6) => assert(Math.abs(a - b) <= m, `${a} differs from ${b}`);
function freeze(x) { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; }
function onWall(r, p) { return r.pts.some((a, i) => { const b = r.pts[(i + 1) % r.pts.length]; return Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) < 1e-5 && p[0] >= Math.min(a[0], b[0]) - 1e-6 && p[0] <= Math.max(a[0], b[0]) + 1e-6 && p[1] >= Math.min(a[1], b[1]) - 1e-6 && p[1] <= Math.max(a[1], b[1]) + 1e-6; }); }

for (const [axis, expectedWidth, expectedDepth, expectedA, expectedB] of [
  ['h', 4000, 3500, [0, 1500], [4000, 1500]],
  ['v', 5000, 3000, [1000, 0], [1000, 5000]]
]) test(`rectangle ${axis}: inner-wall intersections, RW, and farthest default depth`, () => {
  const r = rect(), s = create(r, [1000, 1500], axis, 1), g = geometry(r, s);
  assert.deepEqual(g.a, expectedA); assert.deepEqual(g.b, expectedB);
  assert.equal(g.RW, expectedWidth); assert.equal(g.depth, expectedDepth); assert.equal(g.maxDepth, expectedDepth);
  assert(!Object.hasOwn(s, 'depth'), 'default depth is dynamic, not frozen into the save');
  assert.equal(Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), g.RW);
  assert(onWall(r, g.a) && onWall(r, g.b));
  near(g.depth, Math.hypot(g.endA[0] - g.a[0], g.endA[1] - g.a[1]));
});

for (const [axis, at, rw, far] of [['h', [1000, 500], 5000, 4500], ['v', [1000, 500], 5000, 4000]])
  test(`L-shaped room ${axis}: default depth uses farthest wall within the entire cut span`, () => {
    const r = lRoom(), s = create(r, at, axis, 1), g = geometry(r, s);
    assert.equal(g.RW, rw); assert.equal(g.maxDepth, far); assert.equal(g.depth, far);
    assert(onWall(r, g.a) && onWall(r, g.b));
  });

test('L-shaped lower leg cuts only the local room span, and flipping reaches the opposite farthest wall', () => {
  const r = lRoom(), s = create(r, [800, 2500], 'h', 1), g = geometry(r, s), flipped = geometry(r, { ...s, side: -1 });
  assert.equal(g.RW, 2000); assert.equal(g.maxDepth, 2500); assert.equal(flipped.maxDepth, 2500);
  assert.deepEqual(g.a, [0, 2500]); assert.deepEqual(g.b, [2000, 2500]);
});

for (const axis of ['h', 'v']) test(`flip ${axis}: section-left and section-right swap, and plan mapping follows the viewer`, () => {
  const r = rect(), s = create(r, [1000, 1500], axis, 1), g = geometry(r, s), other = geometry(r, { ...s, side: -1 });
  assert.deepEqual(g.left, other.right); assert.deepEqual(g.right, other.left);
  assert.deepEqual(g.view, other.view.map(x => x === 0 ? 0 : -x));
  assert.deepEqual(plain(api.scPlanPoint(g, 0, 0)), g.left);
  assert.deepEqual(plain(api.scPlanPoint(g, g.RW, 0)), g.right);
  assert.deepEqual(plain(api.scPlanPoint(g, g.RW / 2, 100)), [g.mid[0] + g.view[0] * 100, g.mid[1] + g.view[1] * 100]);
});

test('looking down means the plan right endpoint is the section left wall; looking right means plan top is left', () => {
  const r = rect();
  assert.deepEqual(geometry(r, create(r, [1000, 1500], 'h', 1)).left, [4000, 1500]);
  assert.deepEqual(geometry(r, create(r, [1000, 1500], 'v', 1)).left, [1000, 0]);
});

test('a concave U does not draw the section across empty space between separate line intervals', () => {
  const r = uRoom();
  assert.deepEqual(plain(api.scIntervals(r, 'h', 3000)), [[0, 1000], [4000, 5000]]);
  const left = geometry(r, create(r, [500, 3000], 'h', 1)), right = geometry(r, create(r, [4500, 3000], 'h', 1));
  assert.deepEqual([left.a, left.b], [[0, 3000], [1000, 3000]]);
  assert.deepEqual([right.a, right.b], [[4000, 3000], [5000, 3000]]);
  assert.equal(api.scCreate(r, [2500, 3000], 'h', 1), null);
});

test('a line exactly level with the L notch stops where it touches the notch wall', () => {
  const r = lRoom(), s = create(r, [500, 1000], 'h', 1), g = geometry(r, s);
  assert.equal(g.RW, 2000); assert.deepEqual(g.b, [2000, 1000]);
});

test('farthest depth clips diagonal walls to the cut width, instead of using whole-room bounds', () => {
  const r = room([[0, 0], [6000, 0], [6000, 1000], [1000, 6000], [0, 6000]]), s = create(r, [500, 4000], 'h', -1), g = geometry(r, s);
  assert.equal(g.RW, 3000); assert.equal(g.maxDepth, 4000);
  const down = geometry(r, { ...s, side: 1 }); assert.equal(down.maxDepth, 2000);
  assert(onWall(r, g.a) && onWall(r, g.b));
});

test('line movement changes only its perpendicular coordinate while within the same room span', () => {
  const r = rect(), s = create(r, [1000, 1500], 'h', 1), next = plain(api.scMove(r, s, 2000));
  assert.deepEqual(next.at, [1000, 2000]); assert.equal(geometry(r, next).RW, 4000); assert.equal(geometry(r, next).depth, 3000);
  const v = create(r, [1000, 1500], 'v', 1), moved = plain(api.scMove(r, v, 2000));
  assert.deepEqual(moved.at, [2000, 1500]); assert.equal(geometry(r, moved).depth, 2000);
});

test('moving a cut past a concave notch attaches to the nearest valid interval without crossing empty space', () => {
  const r = lRoom(), s = create(r, [4000, 500], 'h', 1), next = plain(api.scMove(r, s, 2000)), g = geometry(r, next);
  assert.equal(next.at[1], 2000); assert(next.at[0] < 2000); assert.equal(g.RW, 2000);
  assert(api.scPointInRoom(r, next.at));
});

test('custom depth clamps to 10 mm and the current farthest wall, and reset removes the override', () => {
  const r = rect(), s = create(r, [1000, 1500], 'h', 1);
  assert.equal(geometry(r, api.scDepth(r, s, 1)).depth, 10);
  assert.equal(geometry(r, api.scDepth(r, s, 999999)).depth, 3500);
  const custom = plain(api.scDepth(r, s, 750)); assert.equal(custom.depth, 750); assert.equal(geometry(r, custom).depth, 750);
  const reset = plain(api.scDepth(r, custom, null)); assert(!Object.hasOwn(reset, 'depth')); assert.equal(geometry(r, reset).depth, 3500);
  assert.equal(api.scDepth(r, s, NaN), null);
});

test('near-wall creation or dragging maintains at least 10 mm depth, and impossible thin rooms are rejected', () => {
  const r = rect(), s = create(r, [1000, 4999], 'h', 1), g = geometry(r, s); assert(g.maxDepth >= 10 - 1e-7);
  const end = plain(api.scMove(r, s, 50000)); assert(geometry(r, end).maxDepth >= 10 - 1e-7);
  const thin = room([[0, 0], [4000, 0], [4000, 5], [0, 5]]); assert.equal(api.scCreate(thin, [500, 2], 'h', 1), null);
});

test('position dimension references the nearest wall behind the viewer at the saved anchor', () => {
  const r = rect(), s = create(r, [1000, 1500], 'h', 1), g = geometry(r, s), reverse = geometry(r, { ...s, side: -1 });
  assert.equal(g.offset, 1500); assert.deepEqual(g.offsetFrom, [1000, 0]); assert.deepEqual(g.offsetTo, [1000, 1500]);
  assert.equal(reverse.offset, 3500); assert.deepEqual(reverse.offsetFrom, [1000, 5000]); assert.equal(g.maxOffset, 5000);
});

for (const axis of ['h', 'v']) test(`L-shaped ${axis} offset keeps its reference wall when crossing the concave corner`, () => {
  const trans = p => axis === 'h' ? p.slice() : [p[1], p[0]], r = room(lRoom().pts.map(trans));
  const s = create(r, trans([1000, 2500]), axis, -1), before = geometry(r, s), normal = axis === 'h' ? 1 : 0;
  assert.equal(before.RW, 2000); assert.equal(before.offset, 2500);
  assert.deepEqual(before.offsetFrom, trans([1000, 5000]));
  const entered = 4500, moved = plain(api.scMove(r, s, before.offsetFrom[normal] + s.side * entered)), after = geometry(r, moved);
  assert.equal(after.RW, 5000, 'the cut becomes longer as it enters the wide leg');
  assert.deepEqual(moved.at, trans([1000, 500]));
  assert.deepEqual(after.offsetFrom, before.offsetFrom, 'the reference cannot jump to the notch wall');
  assert.deepEqual(after.offsetTo, moved.at, 'the distance ends at the saved anchor, not the moving midpoint');
  assert.equal(after.offset, entered, 'the 4500 mm entry must still display 4500 after the cut changes width');
  near(Math.hypot(after.offsetTo[0] - after.offsetFrom[0], after.offsetTo[1] - after.offsetFrom[1]), entered);
  assert.equal(geometry(r, api.scReconcile(r, moved)).offset, entered, 'saving/reconciling does not change the reference');
});

test('room resize updates RW and default depth; proportional anchor stays within the edited room', () => {
  const r = rect(), s = create(r, [1000, 1500], 'h', 1), grown = room([[0, 0], [6000, 0], [6000, 8000], [0, 8000]]);
  const next = plain(api.scReconcile(grown, s)), g = geometry(grown, next);
  assert.equal(g.RW, 6000); assert.deepEqual(next.at, [1500, 2400]); assert.equal(g.depth, 5600);
  assert.deepEqual(plain(api.scReconcile(grown, next)), next, 'repeat reconciliation is idempotent');
});

test('room translation moves the section and its position dimension without changing width or depth', () => {
  const r = rect(), s = create(r, [1000, 1500], 'v', -1), moved = room(r.pts.map(p => [p[0] - 5000, p[1] + 8000]));
  const next = plain(api.scReconcile(moved, s)), g = geometry(moved, next);
  assert.deepEqual(next.at, [-4000, 9500]); assert.equal(g.RW, 5000); assert.equal(g.depth, 1000); assert.equal(g.offset, 3000);
});

test('room shrink caps custom depth while preserving material and unknown section fields', () => {
  const r = rect(), s = { ...create(r, [1000, 1500], 'h', 1), id: 9, label: 'I', rid: 7, depth: 3000, section: { items: [{ id: 1, x: 3900, w: 400 }], RW: 4000 }, custom: { keep: true } };
  const shrunk = room([[0, 0], [2000, 0], [2000, 2000], [0, 2000]]), next = plain(api.scReconcile(shrunk, s));
  assert.equal(geometry(shrunk, next).RW, 2000); assert.equal(next.depth, 1400);
  assert.deepEqual(next.section, s.section, 'geometry must not discard or resize section materials'); assert.deepEqual(next.custom, s.custom);
  assert.equal(next.id, 9); assert.equal(next.label, 'I'); assert.equal(next.rid, 7);
});

test('an older section descriptor without roomBox can be reconciled without losing the line', () => {
  const r = rect(), s = { axis: 'h', at: [9000, 9000], side: -1 }, next = plain(api.scReconcile(r, s));
  assert(next); assert(api.scPointInRoom(r, next.at)); assert.deepEqual(next.roomBox, [0, 0, 4000, 5000]);
  assert.equal(geometry(r, next).RW, 4000);
});

test('create, drag, depth change and reconciliation are pure and do not append history or persisted drawing data', () => {
  const r = freeze(rect()), s = freeze({ ...create(r, [1000, 1500], 'h', 1), section: { H: 2800, RW: 4000, items: [{ id: 1 }], lines: [], nextId: 2 } });
  const before = plain(s), beforeR = plain(r);
  api.scGeometry(r, s); api.scMove(r, s, 2000); api.scDepth(r, s, 400); api.scReconcile(r, s);
  assert.deepEqual(s, before); assert.deepEqual(r, beforeR);
});

test('clockwise and anticlockwise room outlines produce identical cuts, depth and viewer mapping', () => {
  const r = lRoom(), reverse = room(r.pts.slice().reverse()), s = create(r, [1000, 500], 'h', 1);
  assert.deepEqual(geometry(r, s), geometry(reverse, s));
});

test('outside taps, boundary taps, partitions, open rooms and invalid coordinates cannot create section lines', () => {
  const r = rect();
  for (const p of [[-1, 100], [0, 100], [0, 0], [4000, 5000]]) assert.equal(api.scCreate(r, p, 'h', 1), null);
  assert.equal(api.scCreate({ ...r, closed: false }, [100, 100], 'h', 1), null);
  assert.equal(api.scCreate({ ...r, kind: 'wall' }, [100, 100], 'h', 1), null);
  assert.equal(api.scGeometry(r, { at: [NaN, 100], axis: 'h' }), null);
});
