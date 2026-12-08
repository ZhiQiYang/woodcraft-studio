'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML ||
  path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const start = '/* ---------- 畫輪廓後填尺寸：純幾何 ---------- */';
const end = '/* ---------- 畫輪廓後填尺寸：純幾何結束 ---------- */';
const source = process.env.GOUZUO_MEASURE_SNIPPET ? fs.readFileSync(process.env.GOUZUO_MEASURE_SNIPPET, 'utf8') :
  html.slice(html.indexOf(start), html.indexOf(end) + end.length);
assert(source.startsWith(start) && source.includes(end), 'the shipped pure dimension solver must be present');
const api = vm.runInNewContext(source + '\n({ pMeasureInit, pMeasurePending, pMeasureNormalize, pMeasureEdges, pMeasureValid, pMeasureTry, pMeasureSolve });');

const plain = x => JSON.parse(JSON.stringify(x));
function freeze(x) { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; }
function room(points) {
  const r = { id: 7, name: '要量的房間', closed: true, pts: plain(points), t: points.map(() => 120), ops: [], custom: { retained: true } };
  r.measure = plain(api.pMeasureInit(r)); return r;
}
const rectangle = () => room([[0, 0], [300, 0], [300, 400], [0, 400]]);
const lShape = () => room([[0, 0], [500, 0], [500, 100], [200, 100], [200, 500], [0, 500]]);
const uShape = () => room([[0, 0], [500, 0], [500, 500], [400, 500], [400, 100], [100, 100], [100, 500], [0, 500]]);
const lengths = r => plain(api.pMeasureEdges(r)).map(e => e.length);
function attempt(r, edge, value) {
  const before = plain(r); freeze(r); const result = plain(api.pMeasureTry(r, edge, value));
  assert.deepEqual(r, before, 'a candidate must never mutate the current room');
  if (result.room) {
    assert.equal(api.pMeasureValid(result.room.pts), '', 'the candidate must be a simple nondegenerate polygon');
    const after = lengths(result.room);
    before.measure.values.forEach((fixed, i) => {
      if (fixed != null && i !== edge && !before.measure.auto.includes(i)) assert.ok(Math.abs(after[i] - fixed) < 1e-5, 'already measured edge ' + i + ' must retain its exact length');
    });
    assert.deepEqual(result.room.custom, before.custom, 'unknown optional data survives');
    assert.equal(result.room.id, before.id);
    assert.deepEqual(result.room.ops, before.ops);
    assert.deepEqual(result.room.t, before.t);
    assert.deepEqual(result.room.pts[0], before.pts[0], 'the room anchor remains fixed');
  }
  return result;
}
function measure(r, edge, value) { const result = attempt(r, edge, value); assert.equal(result.err, undefined, result.err); return result.room; }
function exact(r, expected) { lengths(r).forEach((v, i) => assert.ok(Math.abs(v - expected[i]) < 1e-5, 'edge ' + i + ': ' + v + ' vs ' + expected[i])); }

test('legacy rooms without dimension metadata stay legacy, while a new outline starts entirely unmeasured', () => {
  const old = rectangle(); delete old.measure;
  assert.equal(api.pMeasureNormalize(old), null);
  assert.equal(api.pMeasurePending(old), false);
  assert.deepEqual(plain(api.pMeasureInit(old)), { v: 1, values: [null, null, null, null], auto: [] });
  assert.equal(api.pMeasurePending(rectangle()), true);
});

test('a rectangle uses its first horizontal and vertical measurements and derives the final two walls', () => {
  let r = measure(rectangle(), 0, 3000);
  assert.deepEqual(r.measure.values, [3000, null, null, null]);
  exact(r, [3000, 400, 3000, 400]);
  const result = attempt(r, 1, 2400); assert.equal(result.err, undefined); r = result.room;
  exact(r, [3000, 2400, 3000, 2400]);
  assert.deepEqual(r.measure, { v: 1, values: [3000, 2400, 3000, 2400], auto: [2, 3] });
  assert.deepEqual(result.auto, [2, 3]);
  assert.equal(api.pMeasurePending(r), false);
});

test('opposite walls can be filled first; two same-axis unknowns do not dead-end and the last one derives', () => {
  let r = measure(rectangle(), 0, 3200); r = measure(r, 2, 3200);
  assert.deepEqual(r.measure.values, [3200, null, 3200, null]);
  assert.equal(api.pMeasurePending(r), true);
  r = measure(r, 3, 2700);
  exact(r, [3200, 2700, 3200, 2700]);
  assert.deepEqual(r.measure.auto, [1]);
});

test('L-shaped measurements keep every previous exact length and preserve the unmeasured notch visibly', () => {
  let r = measure(lShape(), 0, 5000); r = measure(r, 1, 1000);
  exact(r, [5000, 1000, 3000, 4000, 2000, 5000]);
  assert.deepEqual(r.measure.values, [5000, 1000, null, null, null, null]);
  r = measure(r, 2, 2800); r = measure(r, 3, 3500);
  exact(r, [5000, 1000, 2800, 3500, 2200, 4500]);
  assert.deepEqual(r.measure.auto, [4, 5]);
});

test('a shallow U shape remains simple and recognisable while dimensions are entered', () => {
  let r = measure(uShape(), 0, 5000); r = measure(r, 1, 200);
  exact(r, [5000, 200, 1000, 160, 3000, 160, 1000, 200]);
  for (const [i, value] of [[2, 1100], [3, 100], [4, 2700], [5, 120]]) r = measure(r, i, value);
  exact(r, [5000, 200, 1100, 100, 2700, 120, 1200, 220]);
  assert.deepEqual(r.measure.auto, [6, 7]);
});

test('measuring a calculated wall differently reports the signed gap without changing prior dimensions', () => {
  let r = measure(rectangle(), 0, 3000); r = measure(r, 1, 2400);
  const result = attempt(r, 2, 3100);
  assert.equal(result.err, '量的尺寸對不起來');
  assert.equal(result.mismatch.expected, 3000);
  assert.equal(result.mismatch.entered, 3100);
  assert.equal(result.mismatch.diff, 100);
  assert.deepEqual(result.mismatch.g, [-100, 0]);
  assert.match(result.mismatch.text, /差 100 mm/);
  assert.match(result.mismatch.text, /3000 \/ 3100/);
  assert.equal(result.room, undefined);
});

test('confirming a calculated length removes only that calculated label', () => {
  let r = measure(rectangle(), 0, 3000); r = measure(r, 1, 2400); r = measure(r, 2, 3000);
  assert.deepEqual(r.measure.auto, [3]);
  exact(r, [3000, 2400, 3000, 2400]);
});

test('explicitly correcting one measured wall recomputes derived walls and preserves all other measured values', () => {
  let r = measure(rectangle(), 0, 3000); r = measure(r, 1, 2400); r = measure(r, 0, 3400);
  exact(r, [3400, 2400, 3400, 2400]);
  assert.deepEqual(r.measure.auto, [2, 3]);
});

test('a fully measured opposite wall prevents silent correction and returns the mismatch instead', () => {
  let r = measure(rectangle(), 0, 3000); r = measure(r, 1, 2400); r = measure(r, 2, 3000);
  const result = attempt(r, 0, 3400);
  assert.equal(result.err, '量的尺寸對不起來');
  assert.equal(result.mismatch.expected, 3000);
  assert.equal(result.mismatch.diff, 400);
});

test('incompatible opposite input is reported even when the other axis still has two unknowns', () => {
  const result = attempt(measure(rectangle(), 0, 3000), 2, 2900);
  assert.equal(result.mismatch.expected, 3000);
  assert.equal(result.mismatch.diff, -100);
  assert.equal(result.room, undefined);
});

test('dimensions that would reverse or erase a remaining L-shaped wall are rejected unchanged', () => {
  const r = measure(lShape(), 0, 1000), result = attempt(r, 2, 1500);
  assert.match(result.err, /對不起來|消失/);
  assert.equal(result.room, undefined);
});

test('both winding directions and different starting corners preserve entered dimensions', () => {
  const shapes = [
    [rectangle(), [3000, 2400, 3000, 2400]],
    [lShape(), [5000, 1300, 2800, 2600, 2200, 3900]],
    [uShape(), [5000, 4200, 900, 2700, 2900, 2400, 1200, 3900]]
  ];
  for (const [base, desired] of shapes) for (const reverse of [false, true]) for (const start of [0, 1, base.pts.length - 1]) {
    const n = base.pts.length, indexes = Array.from({ length: n }, (_, i) => (start + (reverse ? -i : i) + n) % n);
    let r = room(indexes.map(i => base.pts[i]));
    const target = indexes.map(i => desired[reverse ? (i - 1 + n) % n : i]);
    const order = Array.from({ length: n }, (_, i) => (i + 2) % n);
    for (const i of order) r = measure(r, i, target[i]);
    exact(r, target); assert.equal(api.pMeasurePending(r), false);
  }
});

test('nonsequential wall selections finish L and U shapes without changing earlier measurements', () => {
  let seed = 23481;
  const random = n => { seed = (1664525 * seed + 1013904223) >>> 0; return seed % n; };
  for (const [create, desired] of [[lShape, [5000, 1300, 2800, 2600, 2200, 3900]], [uShape, [5000, 4200, 900, 2700, 2900, 2400, 1200, 3900]]]) {
    for (let sample = 0; sample < 20; sample++) {
      let r = create(); const order = r.pts.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = random(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
      for (const i of order) r = measure(r, i, desired[i]);
      exact(r, desired); assert.equal(api.pMeasurePending(r), false);
    }
  }
});

test('metadata sanitation rejects malformed values and invalid calculated-edge indexes without altering geometry', () => {
  const r = rectangle(); r.measure = { v: 1, values: [300, null, 300, 400], auto: [2, 2, -1, 99, 1, '3', 3] };
  const before = plain(r); freeze(r);
  assert.deepEqual(plain(api.pMeasureNormalize(r)), { v: 1, values: [300, null, 300, 400], auto: [2, 3] });
  assert.deepEqual(r, before);
  for (const bad of [{}, { v: 9, values: [300, 400, 300, 400] }, { v: 1, values: [300] }, true,
    { v: 1, sketch: [300] }, { v: 1, sketch: [300, 0, 300, 400] }, { v: 1, sketch: [300, Infinity, 300, 400] }]) {
    const c = rectangle(); c.measure = bad;
    assert.deepEqual(plain(api.pMeasureNormalize(c)), { v: 1, values: [null, null, null, null], auto: [] });
  }
});

test('a file edited by an older version retains geometry and downgrades stale dimensions to unknown', () => {
  let r = measure(rectangle(), 0, 3000); r = measure(r, 1, 2400);
  r.pts[1][0] = r.pts[2][0] = 3500;
  const points = plain(r.pts), normalized = plain(api.pMeasureNormalize(r));
  assert.deepEqual(normalized, { v: 1, values: [null, 2400, null, 2400], auto: [3] });
  assert.deepEqual(r.pts, points);
  r.measure = normalized; assert.equal(api.pMeasurePending(r), true);
});

test('partial dimensions survive JSON round-trip in the v1 plan without inventing measurements', () => {
  const r = measure(lShape(), 0, 5200), saved = JSON.parse(JSON.stringify({ v: 1, T: 120, nextId: 8, rooms: [r] }));
  saved.rooms[0].measure = plain(api.pMeasureNormalize(saved.rooms[0]));
  assert.equal(saved.v, 1);
  assert.deepEqual(saved.rooms[0].measure.values, [5200, null, null, null, null, null]);
  assert.equal(api.pMeasurePending(saved.rooms[0]), true);
  assert.deepEqual(saved.rooms[0].pts, r.pts);
});

test('invalid numeric input and nonorthogonal outlines cannot enter the solver', () => {
  for (const value of [0, -1, Infinity, NaN, '3000', 1000001]) assert.ok(attempt(rectangle(), 0, value).err);
  const r = rectangle(); r.pts[1][1] = 10;
  assert.match(attempt(r, 0, 3000).err, /直角輪廓/);
});

// The sketch's relative heights are approximate. Measuring a short recess first
// must not turn those temporary heights into extra dimensional constraints.
const recessSketch = [[0, 0], [3000, 0], [3000, 3000], [2000, 3000], [2000, 2000],
  [1000, 2000], [1000, 2500], [250, 2500], [250, 1500], [0, 1500]];
const recessMeasured = [[0, 0], [3000, 0], [3000, 3000], [2000, 3000], [2000, 2900],
  [1000, 2900], [1000, 3900], [250, 3900], [250, 1500], [0, 1500]];

test('measuring a short recess before a longer wall accepts feasible dimensions without imposing sketch coordinate order', () => {
  assert.equal(api.pMeasureValid(recessMeasured), '', 'a concrete simple polygon proves these measurements are feasible');
  let r = measure(room(recessSketch), 3, 100);
  r = measure(r, 5, 1000);
  assert.ok(Math.abs(lengths(r)[3] - 100) < 1e-5);
  assert.ok(Math.abs(lengths(r)[5] - 1000) < 1e-5);
  assert.deepEqual(r.measure.values, [null, null, null, 100, null, 1000, null, null, null, null]);
  assert.equal(api.pMeasurePending(r), true);
  const wanted = lengths(room(recessMeasured));
  for (const i of [1, 0, 2, 4, 6, 7, 8, 9]) r = measure(r, i, wanted[i]);
  exact(r, wanted);
  assert.equal(api.pMeasurePending(r), false);
});

test('valid short-recess measurements work in either winding, rotated axes, different starting corners and fill orders', () => {
  const n = recessSketch.length;
  for (const rotate of [false, true]) for (const reverse of [false, true]) for (const start of [0, 3]) {
    const indexes = Array.from({ length: n }, (_, i) => (start + (reverse ? -i : i) + n) % n);
    const point = p => rotate ? [-p[1], p[0]] : p.slice();
    const sketch = indexes.map(i => point(recessSketch[i])), measured = indexes.map(i => point(recessMeasured[i]));
    const edgeIndex = original => indexes.findIndex(i => (reverse ? (i - 1 + n) % n : i) === original);
    const wanted = lengths(room(measured));
    for (const originalOrder of [
      [3, 5, 1, 0, 2, 4, 6, 7, 8, 9],
      [5, 3, 9, 7, 1, 4, 2, 0, 8, 6],
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    ]) {
      let r = room(sketch); const directions = plain(api.pMeasureEdges(r)).map(({ axis, sign }) => [axis, sign]);
      for (const original of originalOrder) {
        const i = edgeIndex(original); r = measure(r, i, wanted[i]);
        assert.deepEqual(plain(api.pMeasureEdges(r)).map(({ axis, sign }) => [axis, sign]), directions,
          'fitting dimensions must retain each wall direction and corner order');
      }
      exact(r, wanted); assert.equal(api.pMeasurePending(r), false);
    }
  }
});

test('feasible ten-wall measurements retain their exact values when approximate recess heights change order', () => {
  let seed = 4427;
  const random = n => (seed = (1664525 * seed + 1013904223) >>> 0) % n;
  const polygon = () => {
    const g = 10 + random(1000), x = g + 10 + random(1000), c = x + 10 + random(1000), a = c + 10 + random(1000);
    const y = 10 + random(2000), b = y + 10 + random(2000), h = 10 + random(2000), f = Math.max(y, h) + 10 + random(2000);
    return [[0, 0], [a, 0], [a, b], [c, b], [c, y], [x, y], [x, f], [g, f], [g, h], [0, h]];
  };
  for (let sample = 0; sample < 100; sample++) {
    const sketch = polygon(), measured = polygon(), wanted = lengths(room(measured)), order = [...wanted.keys()];
    assert.equal(api.pMeasureValid(sketch), ''); assert.equal(api.pMeasureValid(measured), '');
    if (sample % 2) for (let i = order.length - 1; i > 0; i--) { const j = random(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    let r = room(sketch);
    for (const i of order) r = measure(r, i, wanted[i]);
    exact(r, wanted); assert.equal(api.pMeasurePending(r), false);
  }
});

test('an interrupted geometry search reports an unresolved placement instead of claiming the dimensions are wrong', () => {
  const r = measure(room(recessSketch), 3, 100), E = api.pMeasureEdges(r), values = r.measure.values.slice();
  values[5] = 1000;
  const before = plain(r), stopped = plain(api.pMeasureSolve(r, E, values, 1));
  assert.deepEqual(stopped, { limited: true });
  assert.deepEqual(r, before);
  const solved = api.pMeasureSolve(r, E, values);
  assert.equal(solved.err, undefined);
  assert.equal(api.pMeasureValid(solved.pts), '');
  const limited = vm.runInNewContext(source + '\npMeasureSolve = () => ({ limited: true });\n({ pMeasureTry });');
  const retry = plain(limited.pMeasureTry(r, 5, 1000));
  assert.equal(retry.retry, true);
  assert.match(retry.err, /沒算出|重試/);
  assert.doesNotMatch(retry.err, /對不起來|量錯/);
  assert.equal(retry.room, undefined);
});

test('valid measurements near either coordinate boundary move unknown corners inside the allowed range', () => {
  const sketch = [[999999, 997094], [999999, 998549], [999430, 998549], [999430, 998514], [998612, 998514],
    [998612, 999887], [998573, 999887], [998573, 998084], [998477, 998084], [998477, 997094]];
  const measured = [[999999, 997094], [999999, 999621], [999190, 999621], [999190, 998698], [998484, 998698],
    [998484, 999999], [998213, 999999], [998213, 998476], [997341, 998476], [997341, 997094]];
  const roundoffSketch = [[997949, 998782], [997949, 998432], [998415, 998432], [998415, 999999], [998270, 999999],
    [998270, 998476], [998124, 998476], [998124, 999179], [998045, 999179], [998045, 998782]];
  const roundoffMeasured = [[997949, 998782], [997949, 997864], [999999, 997864], [999999, 999431], [999302, 999431],
    [999302, 998508], [998972, 998508], [998972, 999379], [998749, 999379], [998749, 998782]];
  const cases = [[sketch, measured], [roundoffSketch, roundoffMeasured]];
  for (const [sketch, measured] of cases) for (const sign of [1, -1]) {
    const points = P => P.map(q => q.map(v => v * sign));
    assert.equal(api.pMeasureValid(points(measured)), '', 'a concrete in-range polygon proves feasibility');
    const wanted = lengths(room(points(measured))); let r = room(points(sketch));
    for (let i = 0; i < wanted.length; i++) {
      r = measure(r, i, wanted[i]);
      assert(r.pts.every(q => q.every(v => Math.abs(v) <= 1e6)));
    }
    exact(r, wanted); assert.equal(api.pMeasurePending(r), false);
  }
});

test('an older edit that makes an unfinished room nonorthogonal retains matching measurements and requires review', () => {
  const r = room([[0, 0], [3000, 0], [3200, 2400], [0, 2400]]);
  r.measure = { v: 1, values: [3000, 2400, null, 2400], auto: [1, 3] };
  const before = plain(r); freeze(r);
  const normalized = plain(api.pMeasureNormalize(r));
  assert.deepEqual(normalized, { v: 1, values: [3000, null, null, 2400], auto: [3], review: true });
  assert.deepEqual(r, before, 'normalizing old metadata must not rewrite its geometry');
  const saved = plain(r); saved.measure = normalized;
  assert.equal(api.pMeasurePending(saved), true);
  assert.deepEqual(plain(api.pMeasureNormalize(JSON.parse(JSON.stringify(saved)))), normalized);
});

test('explicit review state stays pending even when all lengths match or the room becomes orthogonal again', () => {
  const r = rectangle();
  r.measure = { v: 1, values: [300, 400, 300, 400], auto: [], review: true };
  assert.equal(api.pMeasurePending(r), true, 'a review flag can only be cleared by explicit confirmation');
  assert.deepEqual(plain(api.pMeasureNormalize(r)), r.measure);
});

test('an older deleted corner retains unfinished measurements on a valid triangular room', () => {
  const r = { id: 7, closed: true, pts: [[0, 0], [3000, 0], [0, 2400]],
    t: [120, 120, 120], ops: [], measure: { v: 1, values: [3000, null, null, null], auto: [] } };
  const normalized = plain(api.pMeasureNormalize(freeze(r)));
  assert.deepEqual(normalized, { v: 1, values: [3000, null, null], auto: [], review: true });
  assert.equal(api.pMeasurePending({ ...r, measure: normalized }), true);
});

test('a room awaiting explicit review cannot enter the orthogonal measurement solver', () => {
  const r = rectangle(); r.measure.review = true;
  const result = attempt(r, 0, 3000);
  assert.match(result.err, /核對/);
  assert.equal(result.room, undefined);
  assert.equal(result.mismatch, undefined);
});
