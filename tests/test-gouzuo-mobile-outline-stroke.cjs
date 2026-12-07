'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

// Default: execute the exact geometry shipped in the mobile HTML. A snippet path
// is only for developing this block before integration; CI never uses it.
const source = fs.readFileSync(process.env.GOUZUO_TRACE_TEST_SNIPPET ||
  process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const names = ['pTraceStart', 'pTraceMove', 'pTracePoints', 'pTraceSimplify', 'pTraceValidate', 'pTraceClose'];
function shipped(name) {
  const start = new RegExp('^function ' + name + '\\(', 'm').exec(source);
  assert(start, 'the shipped mobile implementation must contain ' + name);
  for (let end = source.indexOf('\n', start.index); end >= 0; end = source.indexOf('\n', end + 1)) {
    const code = source.slice(start.index, end);
    try { new vm.Script('(' + code + ')'); return code; } catch (_) {}
  }
  throw new Error('Cannot extract ' + name);
}
const api = vm.runInNewContext(names.map(shipped).join('\n') + '\n({ ' + names.join(', ') + ' })');
const plain = value => JSON.parse(JSON.stringify(value));
const points = state => plain(api.pTracePoints(state));
const close = (P, opts) => plain(api.pTraceClose(P, opts));
function freeze(value) { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }

function trace(polyline, { existing = [], jitter = 0, step = 8 } = {}) {
  let state = api.pTraceStart(existing, polyline[0], 0), tick = 0, sample = 0;
  for (let i = 1; i < polyline.length; i++) {
    const A = polyline[i - 1], B = polyline[i], dx = B[0] - A[0], dy = B[1] - A[1];
    const count = Math.max(2, Math.ceil(Math.hypot(dx, dy) / step));
    for (let k = 1; k <= count; k++) {
      const p = [A[0] + dx * k / count, A[1] + dy * k / count], off = Math.sin(++sample * 1.4) * jitter;
      p[Math.abs(dx) >= Math.abs(dy) ? 1 : 0] += off;
      state = api.pTraceMove(state, p, tick += 16);
    }
  }
  return state;
}
function assertOrthogonal(P, closed = false) {
  for (let i = 0; i < (closed ? P.length : P.length - 1); i++) {
    const A = P[i], B = P[(i + 1) % P.length];
    assert((Math.abs(A[0] - B[0]) < 1e-6) !== (Math.abs(A[1] - B[1]) < 1e-6), 'every edge has exactly one changing coordinate');
    assert(Math.hypot(A[0] - B[0], A[1] - B[1]) >= 24 - 1e-6, 'a small jitter edge must not remain');
  }
}

test('a freehand rectangle becomes exactly four axis-aligned walls on release near its start', () => {
  const state = trace([[40, 50], [240, 50], [240, 250], [40, 250], [40, 56]]);
  const out = close(points(state), { end: [40, 56] });
  assert.equal(out.closed, true); assert.equal(out.err, null);
  assert.deepEqual(out.pts, [[40, 50], [240, 50], [240, 250], [40, 250]]);
  assertOrthogonal(out.pts, true);
});

test('starting vertically and drawing counterclockwise also closes without a duplicate endpoint', () => {
  const P = [[80, 80], [80, 280], [280, 280], [280, 80], [82, 80]];
  const out = close(points(trace(P)), { end: P.at(-1) });
  assert.equal(out.closed, true); assert.equal(out.pts.length, 4);
  assert.deepEqual(out.pts, P.slice(0, -1));
});

test('L-shaped and U-shaped strokes preserve all their intended concave corners', () => {
  for (const P of [
    [[20, 20], [260, 20], [260, 140], [140, 140], [140, 260], [20, 260], [20, 23]],
    [[20, 20], [120, 20], [120, 160], [220, 160], [220, 20], [320, 20], [320, 280], [20, 280], [20, 24]]
  ]) {
    const out = close(points(trace(P)), { end: P.at(-1) });
    assert.equal(out.err, null); assert.equal(out.closed, true);
    assert.deepEqual(out.pts, P.slice(0, -1)); assertOrthogonal(out.pts, true);
  }
});

test('small finger jitter does not turn a straight wall into extra corners', () => {
  const state = trace([[40, 40], [300, 40]], { jitter: 10 });
  assert.deepEqual(points(state), [[40, 40], [300, 40]]);
});

test('small finger jitter around concave L and U shapes preserves their intended topology', () => {
  for (const P of [
    [[20, 20], [260, 20], [260, 140], [140, 140], [140, 260], [20, 260], [20, 23]],
    [[20, 20], [120, 20], [120, 160], [220, 160], [220, 20], [320, 20], [320, 280], [20, 280], [20, 24]]
  ]) {
    const out = close(points(trace(P, { jitter: 10 })), { end: P.at(-1) });
    assert.equal(out.closed, true); assert.equal(out.err, null);
    assert.equal(out.pts.length, P.length - 1); assertOrthogonal(out.pts, true);
  }
});

test('only two to three samples per wall still preserve right-angle turns in an L or U outline', () => {
  for (const P of [
    [[20, 20], [260, 20], [260, 140], [140, 140], [140, 260], [20, 260], [20, 23]],
    [[20, 20], [120, 20], [120, 160], [220, 160], [220, 20], [320, 20], [320, 280], [20, 280], [20, 24]]
  ]) {
    const out = close(points(trace(P, { step: 100 })), { end: P.at(-1) });
    assert.equal(out.closed, true); assert.equal(out.err, null);
    assert.deepEqual(out.pts, P.slice(0, -1));
  }
});

test('a single departure beyond 28px that returns immediately does not create a corner', () => {
  let s = trace([[0, 0], [150, 0]]);
  s = api.pTraceMove(s, [150, 31], 500);
  assert.deepEqual(points(s), [[0, 0], [150, 0]]);
  s = api.pTraceMove(s, [165, 6], 516);
  assert.deepEqual(points(s), [[0, 0], [165, 0]]);
});

test('continued perpendicular travel makes a corner only after the departure persists', () => {
  let s = trace([[0, 0], [160, 0]]);
  s = api.pTraceMove(s, [160, 29], 600);
  assert.equal(points(s).length, 2);
  s = api.pTraceMove(s, [160, 33], 620);
  assert.equal(points(s).length, 2);
  s = api.pTraceMove(s, [160, 38], 630);
  assert.deepEqual(points(s), [[0, 0], [160, 0], [160, 38]]);
});

test('a held perpendicular departure also confirms a turn without requiring more travel', () => {
  let s = trace([[0, 0], [160, 0]]);
  s = api.pTraceMove(s, [160, 32], 600);
  s = api.pTraceMove(s, [160, 32], 654);
  assert.equal(points(s).length, 2);
  s = api.pTraceMove(s, [160, 32], 655);
  assert.deepEqual(points(s), [[0, 0], [160, 0], [160, 32]]);
});

test('less than 24px of initial travel remains a point and makes no tiny wall', () => {
  const s = api.pTraceMove(api.pTraceStart([], [10, 10], 0), [33, 14], 60);
  assert.deepEqual(points(s), [[10, 10]]);
  const out = close(points(s), { force: true });
  assert.equal(out.closed, false); assert.match(out.err, /至少.*4.*面/);
});

test('short internal jogs merge back into the long wall and remain orthogonal', () => {
  const P = [[0, 0], [100, 0], [100, 12], [200, 12], [200, 120]];
  const out = plain(api.pTraceSimplify(P, false, 24));
  assert.deepEqual(out, [[0, 0], [200, 0], [200, 120]]);
  assertOrthogonal(out);
});

test('a too-short tail is removed without changing any earlier corner', () => {
  const P = [[0, 0], [100, 0], [100, 120], [90, 120]];
  assert.deepEqual(plain(api.pTraceSimplify(P, false, 24)), P.slice(0, -1));
});

test('separate strokes can continue from an imprecise touch near the existing endpoint', () => {
  const existing = [[40, 40], [200, 40]], before = plain(existing);
  const s = trace([[207, 46], [207, 180]], { existing });
  assert.deepEqual(points(s), [[40, 40], [200, 40], [200, 174]]);
  assert.deepEqual(existing, before, 'touch tolerance must not alter the earlier stroke');
});

test('continuing in the same direction extends the existing edge instead of adding a corner', () => {
  const s = trace([[205, 43], [305, 43]], { existing: [[40, 40], [200, 40]] });
  assert.deepEqual(points(s), [[40, 40], [300, 40]]);
});

test('zooming out before continuation cannot erase previously drawn short onscreen edges', () => {
  const existing = [[0, 0], [20, 0], [20, 40]];
  const s = trace([[20, 40], [160, 40]], { existing });
  assert.deepEqual(points(s), [...existing, [160, 40]]);
  const out = close(points(s), { preserve: true });
  assert.equal(out.closed, false); assert.equal(out.err, null);
  assert.deepEqual(out.pts, [...existing, [160, 40]]);
});

test('explicit close after zooming out preserves the earlier corners instead of snapping the room into a rectangle', () => {
  const P = [[0, 0], [30, 0], [30, 30], [10, 30], [10, 20]];
  const out = close(P, { force: true, preserve: true });
  assert.equal(out.closed, true); assert.equal(out.err, null);
  assert.deepEqual(out.pts, [...P, [0, 20]]);
});

test('explicit close of a small onscreen U shape retains all its previous walls', () => {
  const P = [[0, 0], [10, 0], [10, 15], [20, 15], [20, 0], [30, 0], [30, 30], [0, 30]];
  const out = close(P, { force: true, preserve: true });
  assert.equal(out.closed, true); assert.equal(out.err, null); assert.deepEqual(out.pts, P);
});

test('release farther than 40px leaves an open outline available for continuation', () => {
  const P = [[0, 0], [160, 0], [160, 160], [0, 160], [0, 41]];
  const out = close(P);
  assert.equal(out.closed, false); assert.equal(out.err, null); assert.deepEqual(out.pts, P);
});

test('release exactly 40px from the starting point closes and straightens the final corner', () => {
  const P = [[0, 0], [180, 0], [180, 180], [8, 180], [8, 30]];
  const out = close(P, { end: [0, 40] });
  assert.equal(out.closed, true);
  assert.deepEqual(out.pts, [[0, 0], [180, 0], [180, 180], [0, 180]]);
});

test('explicit close extends the third wall and supplies a perpendicular fourth wall', () => {
  const out = close([[0, 0], [220, 0], [220, 170], [45, 170]], { force: true });
  assert.equal(out.closed, true);
  assert.deepEqual(out.pts, [[0, 0], [220, 0], [220, 170], [0, 170]]);
});

test('explicit close can supply two perpendicular sides to an open right-angle outline', () => {
  const out = close([[0, 0], [220, 0], [220, 170]], { force: true });
  assert.equal(out.closed, true); assert.equal(out.pts.length, 4);
  assertOrthogonal(out.pts, true);
});

test('fewer than four resulting walls, diagonal input and zero-area shapes explain rejection', () => {
  assert.match(close([[0, 0], [200, 0]], { force: true }).err, /至少.*4.*面/);
  assert.match(api.pTraceValidate([[0, 0], [100, 0], [70, 80], [0, 80]], true), /水平.*垂直/);
  assert(api.pTraceValidate([[0, 0], [100, 0], [200, 0], [300, 0]], true));
});

test('self-crossing and non-adjacent touching are rejected for open and closed outlines', () => {
  const crossing = [[0, 0], [200, 0], [200, 200], [0, 200], [0, 100], [250, 100]];
  assert.match(close(crossing).err, /交叉/);
  assert.match(close(crossing, { force: true }).err, /交叉|重疊/);
  const touching = [[0, 0], [200, 0], [200, 200], [100, 200], [100, 0], [0, 0]];
  assert.match(api.pTraceValidate(touching, false), /交叉/);
});

test('a deliberate reverse over the previous edge is rejected instead of erasing the crossing', () => {
  const P = [[0, 0], [200, 0], [80, 0]];
  const out = close(P);
  assert.equal(out.closed, false); assert.match(out.err, /重疊/);
});

test('all recognition helpers preserve frozen input and previous transient states', () => {
  const input = freeze([[20, 20], [200, 20]]), start = freeze(api.pTraceStart(input, freeze([202, 23]), 0));
  const before = plain(start), moved = api.pTraceMove(start, freeze([202, 143]), 100);
  assert.deepEqual(plain(start), before);
  assert.deepEqual(plain(input), [[20, 20], [200, 20]]);
  const geometry = freeze(points(moved)), snapshot = plain(geometry);
  close(geometry, { force: true });
  assert.deepEqual(plain(geometry), snapshot);
});

test('pixel thresholds do not depend on world scale or camera origin', () => {
  const P = [[40, 50], [240, 50], [240, 250], [40, 250], [40, 56]], css = close(points(trace(P))).pts;
  for (const view of [{ s: 0.04, ox: 30, oy: -100 }, { s: 0.4, ox: -200, oy: 70 }]) {
    const world = css.map(([x, y]) => [(x - view.ox) / view.s, (y - view.oy) / view.s]);
    assert(Math.abs(Math.hypot(world[1][0] - world[0][0], world[1][1] - world[0][1]) * view.s - 200) < 1e-8);
    assert.deepEqual(world.map(([x, y]) => [Math.round(x * view.s + view.ox), Math.round(y * view.s + view.oy)]), css);
  }
});
