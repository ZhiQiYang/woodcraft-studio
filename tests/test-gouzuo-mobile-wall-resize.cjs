'use strict';

// Execute the shipped mobile geometry. Only the persistence boundary is observed;
// the test does not substitute wall movement, opening placement or collision rules.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = process.env.GOUZUO_MOBILE_TEST_HTML ||
  path.join(__dirname, '../public/apps/gouzuo/mobile/index.html');
const html = fs.readFileSync(sourcePath, 'utf8');
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).find(script => script.includes('function plenTry('));
assert(source, 'the shipped mobile wall-length editor must be present');

function sourceLine(name) {
  const match = new RegExp('^const ' + name + '\\b[^\\n]*', 'm').exec(source);
  assert(match, 'shipped declaration must exist: ' + name);
  return match[0];
}

function shippedFunction(name) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(source);
  assert(match, 'shipped function must exist: ' + name);
  let end = source.indexOf('\n', match.index);
  while (end >= 0) {
    const candidate = source.slice(match.index, end);
    try {
      new vm.Script('(' + candidate + ')');
      return candidate;
    } catch (_) {
      end = source.indexOf('\n', end + 1);
    }
  }
  throw new Error('Cannot extract shipped function: ' + name);
}

const geometryStart = source.indexOf('/* ---------- 幾何 ---------- */');
const geometryEnd = source.indexOf('function pbox(', geometryStart);
assert(geometryStart >= 0 && geometryEnd > geometryStart, 'the mobile geometry block must exist');
const geometry = source.slice(geometryStart, geometryEnd);
const candidateScript = new vm.Script([
  "'use strict';",
  sourceLine('NF'), sourceLine('clampN'), sourceLine('PLIM'), sourceLine('pnum'), sourceLine('pcopy'),
  geometry,
  shippedFunction('pcross'),
  shippedFunction('proomOK'), shippedFunction('pnotesOK'), shippedFunction('slPlanOK'), shippedFunction('pcheck'),
  '({ resize: plenTry, readPlan: pcheck });'
].join('\n'), { filename: 'gouzuo-mobile-wall-resize.js' });

const plain = value => JSON.parse(JSON.stringify(value));

function freezeTree(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezeTree(child);
    Object.freeze(value);
  }
  return value;
}

function candidate(room, wall, length, move = 'B') {
  const before = plain(room);
  const effects = [];
  const observe = name => (...args) => { effects.push([name, ...args]); };
  const context = vm.createContext({
    plan: { rooms: [room] },
    ppush: observe('undo'), pdone: observe('commit'), psave: observe('save'),
    stPut: observe('store'),
    localStorage: { setItem: observe('storage.setItem'), removeItem: observe('storage.removeItem') }
  });
  const api = candidateScript.runInContext(context);
  freezeTree(room);
  let result;
  try {
    result = api.resize(room, wall, length, move);
  } finally {
    assert.deepEqual(room, before, 'calculating either outcome must not mutate the live room');
    assert.deepEqual(effects, [], 'a candidate must not change undo, commit or persistence');
  }
  if (!result.err) {
    assert.notStrictEqual(result.pts, room.pts, 'candidate points must be isolated');
    assert.notStrictEqual(result.ops, room.ops, 'candidate openings must be isolated');
    result.pts.forEach((point, i) => assert.notStrictEqual(point, room.pts[i]));
    result.ops.forEach(op => assert.notStrictEqual(op, room.ops.find(old => old.id === op.id)));
  }
  return plain(result);
}

function opening(id, edge, at, width, ref, kind = 'd') {
  return { id, e: edge, k: kind, at, w: width, ref, hinge: ref, out: 0,
    ...(kind === 'd' ? { h: 2100 } : { h: 1200, sill: 900 }) };
}

function rectangle(ops, width = 3000, height = 2400) {
  return { id: 1, name: '測試房間', closed: true,
    pts: [[0, 0], [width, 0], [width, height], [0, height]],
    t: [120, 120, 120, 120], ops };
}

function twoOpenings(edge = 0, secondKind = 'd') {
  return [opening(2, edge, 300, 900, 0), opening(3, edge, 1800, 900, 1, secondKind)];
}

function expectOverlapError(result, kinds = ['門']) {
  assert.equal(typeof result.err, 'string', 'overlap must reject the candidate, not become a success message');
  assert.match(result.err, /疊/, 'the error must explain the opening conflict');
  assert.match(result.err, /200/, 'the error must report the 200 mm overlap');
  for (const kind of kinds) assert.ok(result.err.includes(kind), 'the error must identify ' + kind);
}

function assertOpeningProperties(before, after) {
  assert.equal(after.length, before.length, 'resizing a wall must retain its openings');
  for (const old of before) {
    const current = after.find(op => op.id === old.id);
    assert(current, 'opening ID must survive: ' + old.id);
    const { at: oldAt, ...oldProperties } = old;
    const { at: newAt, ...newProperties } = current;
    assert.deepEqual(newProperties, oldProperties, 'width, reference, type and other opening properties must survive');
  }
}

for (const move of ['A', 'B']) {
  test(`F04: moving end ${move} cannot shrink two 900 mm doors into a 200 mm overlap`, () => {
    expectOverlapError(candidate(rectangle(twoOpenings()), 0, 2200, move));
  });
}

test('F04: changing an empty wall also validates doors and windows on the opposite wall', () => {
  expectOverlapError(candidate(rectangle(twoOpenings(2, 'w')), 0, 2200), ['門', '窗']);
});

test('F04: lengthening a diagonal wall validates openings on the adjacent wall it shortens', () => {
  const room = {
    id: 1, name: '梯形', closed: true,
    pts: [[0, 0], [3000, 0], [2500, 2400], [0, 2400]],
    t: [120, 120, 120, 120],
    ops: [opening(2, 2, 200, 500, 0), opening(3, 2, 1800, 500, 1, 'w')]
  };
  expectOverlapError(candidate(room, 1, 3000), ['門', '窗']);
});

for (const [length, secondAt] of [[2400, 1200], [2500, 1300]]) {
  test(`F04: a legal ${length} mm wall preserves both openings and their reference corners`, () => {
    const room = rectangle(twoOpenings());
    const result = candidate(room, 0, length);
    assert.equal(result.err, undefined);
    assert.deepEqual(result.pts, [[0, 0], [length, 0], [length, 2400], [0, 2400]]);
    assert.deepEqual(result.ops.map(op => [op.at, op.w]), [[300, 900], [secondAt, 900]]);
    assertOpeningProperties(room.ops, result.ops);
  });
}

for (const ref of [0, 1]) {
  test(`F04: a single door referenced from end ${ref} may move back to fit without shrinking`, () => {
    const op = { ...opening(2, 0, ref ? 1800 : 300, 900, ref), dt: 'slide', out: 1, hinge: 1 - ref };
    const room = rectangle([op]);
    const result = candidate(room, 0, 900);
    assert.equal(result.err, undefined);
    assert.deepEqual(result.pts, [[0, 0], [900, 0], [900, 2400], [0, 2400]]);
    assert.equal(result.ops[0].at, 0);
    assertOpeningProperties(room.ops, result.ops);
  });
}

test('F04: an unchanged legacy overlap on another wall does not block a legal wall edit', () => {
  const room = rectangle([
    opening(2, 0, 300, 900, 0),
    opening(3, 1, 300, 900, 0),
    opening(4, 1, 1000, 900, 0, 'w')
  ]);
  const result = candidate(room, 0, 2500);
  assert.equal(result.err, undefined, 'only openings affected by this edit should block it');
  assert.deepEqual(result.pts, [[0, 0], [2500, 0], [2500, 2400], [0, 2400]]);
  assert.deepEqual(result.ops, room.ops, 'the unrelated legacy conflict must not be silently repaired');
});

test('F04: shortening a wall cannot delete a small opening accepted by the shipped file reader', () => {
  // Prove this is an accepted drawing, rather than assuming the add-dialog allows 100 mm.
  const api = candidateScript.runInNewContext({ plan: { rooms: [] } });
  const loaded = plain(api.readPlan({ v: 1, T: 120, nextId: 3,
    rooms: [rectangle([opening(2, 0, 250, 100, 0, 'w')], 600, 1200)] }));
  assert.equal(loaded.bad, 0);
  assert.equal(loaded.plan.rooms.length, 1);
  const room = loaded.plan.rooms[0];
  assert.equal(room.ops.length, 1);
  assert.equal(room.ops[0].w, 100);
  const result = candidate(room, 0, 200);
  assert.equal(typeof result.err, 'string', 'the candidate must reject unexpected opening loss');
  assert.match(result.err, /窗|門窗|開口/, 'explain which existing object cannot be preserved');
});
