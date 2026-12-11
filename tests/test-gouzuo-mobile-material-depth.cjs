'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const geometryStart = '/* ---------- 剖面線幾何 ---------- */', geometryEnd = '/* ---------- 剖面線幾何結束 ---------- */';
const start = '/* ---------- 材料深度與用料：純計算 ---------- */', end = '/* ---------- 材料深度與用料：純計算結束 ---------- */';
const geometry = html.slice(html.indexOf(geometryStart), html.indexOf(geometryEnd) + geometryEnd.length);
const numbers = html.match(/^const pnum = [^\n]+/m)[0];
const source = process.env.GOUZUO_MATERIAL_DEPTH_SNIPPET ? fs.readFileSync(process.env.GOUZUO_MATERIAL_DEPTH_SNIPPET, 'utf8') : html.slice(html.indexOf(start), html.indexOf(end) + end.length);
assert(geometry.startsWith(geometryStart) && geometry.includes(geometryEnd), 'the shipped section geometry must be loaded');
assert(source.startsWith(start) && source.includes(end), 'the shipped material-depth calculation must be loaded');
const api = vm.runInNewContext(numbers + '\n' + geometry + '\n' + source + '\n({ scCreate, scGeometry, sdProfile, sdResolve, sdValidate, sdDefaultSize, sdBill });');
const plain = x => JSON.parse(JSON.stringify(x));
const near = (a, b, eps = 1e-7) => assert(Math.abs(a - b) <= eps, `${a} differs from ${b}`);
function freeze(o) { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; }
const room = pts => ({ id: 1, closed: true, pts, t: pts.map(() => 120), ops: [] });
const rect = () => room([[0, 0], [4000, 0], [4000, 5000], [0, 5000]]);
const lRoom = () => room([[0, 0], [5000, 0], [5000, 1000], [2000, 1000], [2000, 5000], [0, 5000]]);
const uRoom = () => room([[0, 0], [5000, 0], [5000, 5000], [4000, 5000], [4000, 1000], [1000, 1000], [1000, 5000], [0, 5000]]);
const cut = (r, at, axis = 'h', side = 1) => { const c = plain(api.scCreate(r, at, axis, side)); assert(c); return c; };
const timber = (extra = {}) => ({ id: 1, k: 'studV', stud: true, x: 100, y: 100, w: 27, h: 33, ...extra });
const board = (extra = {}) => ({ id: 2, k: 'cal', stud: false, x: 100, y: 100, w: 915, h: 9, ...extra });
const resolve = (it, ctx) => plain(api.sdResolve(it, ctx));
const bill = (items, ctx) => plain(api.sdBill(items, ctx));

for (const [axis, side, expected] of [['h', 1, 3500], ['h', -1, 1500], ['v', 1, 3000], ['v', -1, 1000]])
  test(`rectangle ${axis} side ${side}: full depth follows the current viewing direction`, () => {
    const r = rect(), c = cut(r, [1000, 1500], axis, side), it = timber({ x: 0, w: 800 });
    assert.deepEqual(plain(api.sdProfile(r, c, it)), { min: expected, max: expected, varies: false });
    const q = resolve(it, { room: r, cut: c });
    assert.equal(q.mode, 'full'); assert.equal(q.start, 0); assert.equal(q.end, expected); assert.equal(q.length, expected); assert.equal(q.count, 1); assert.equal(q.known, true);
    assert.equal(it.depth, undefined, 'default full depth never adds a stored item field');
  });

test('L shape gives different full lengths to materials at different section positions', () => {
  const r = lRoom(), c = cut(r, [1000, 500]);
  const short = resolve(timber({ x: 0, w: 500 }), { room: r, cut: c });
  const long = resolve(timber({ x: 3500, w: 500 }), { room: r, cut: c });
  assert.equal(short.length, 500); assert.equal(long.length, 4500);
  assert.equal(short.varies, false); assert.equal(long.varies, false);
});

test('a wide material across an L notch takes the longest first-wall length and explicitly reports variation', () => {
  const r = lRoom(), c = cut(r, [1000, 500]), it = board({ x: 0, w: 5000 });
  const q = resolve(it, { room: r, cut: c });
  assert.deepEqual([q.min, q.max, q.length, q.varies], [500, 4500, 4500, true]);
  const result = bill([it], { room: r, cut: c });
  assert.equal(result.groups[0].variants[0].varies, true);
  assert.equal(result.warnings[0].type, 'varies'); assert.equal(result.warnings[0].itemId, it.id);
  near(result.totals.areaM2, 22.5);
});

test('vertical L cuts map section-left to plan-top and use each position first wall', () => {
  const r = lRoom(), c = cut(r, [1000, 500], 'v', 1);
  assert.equal(resolve(timber({ x: 0, w: 500 }), { room: r, cut: c }).length, 4000);
  assert.equal(resolve(timber({ x: 1500, w: 500 }), { room: r, cut: c }).length, 1000);
  const flipped = { ...c, side: -1 };
  assert.equal(resolve(timber({ x: 0, w: 500 }), { room: r, cut: flipped }).length, 1000);
  assert.equal(resolve(timber({ x: 4500, w: 500 }), { room: r, cut: flipped }).length, 1000);
});

test('flipping a horizontal L cut looks toward the upper wall instead of reusing the former extrusion', () => {
  const r = lRoom(), c = cut(r, [1000, 500]), it = board({ x: 0, w: 5000 });
  const q = resolve(it, { room: r, cut: { ...c, side: -1 } });
  assert.equal(q.length, 500); assert.equal(q.varies, false); assert.equal(q.min, 500);
});

for (const [axis, at, side, itemX] of [['v', [500, 500], 1, 2500], ['v', [4500, 500], -1, 2000], ['h', [500, 500], 1, 2500]])
  test(`U shape ${axis} side ${side}: first wall stops before the void and does not reach the far leg`, () => {
    const r = uRoom(), c = cut(r, at, axis, side), g = plain(api.scGeometry(r, c));
    assert.equal(g.maxDepth, 4500, 'section depth still correctly includes its farthest wall');
    const q = resolve(timber({ x: itemX, w: 100 }), { room: r, cut: c });
    assert.equal(q.length, 500, 'material must stop at the first wall before the recess');
  });

test('section depth caps every local first-wall result and removes irrelevant variation beyond the ending plane', () => {
  const r = lRoom(), c = { ...cut(r, [1000, 500]), depth: 1000 }, it = board({ x: 0, w: 5000 });
  assert.deepEqual(plain(api.sdProfile(r, c, it)), { min: 500, max: 1000, varies: true });
  assert.deepEqual(plain(api.sdProfile(r, { ...c, depth: 300 }, it)), { min: 300, max: 300, varies: false });
});

test('sloping walls use exact linear extremes rather than sample-only estimates', () => {
  const r = room([[0, 0], [4000, 0], [3000, 5000], [0, 5000]]), c = cut(r, [1000, 1000]), q = resolve(board({ x: 0, w: 800 }), { room: r, cut: c });
  near(q.min, 0); near(q.max, 4000); near(q.length, 4000); assert.equal(q.varies, true);
});

test('a narrow recess inside a wide piece is detected even when ordinary fixed sample points would miss it', () => {
  const r = room([[0, 0], [5000, 0], [5000, 5000], [1244, 5000], [1244, 1000], [1234, 1000], [1234, 5000], [0, 5000]]);
  const c = cut(r, [500, 500]), q = resolve(board({ x: 0, w: 5000 }), { room: r, cut: c });
  assert.equal(q.min, 500); assert.equal(q.max, 4500); assert.equal(q.varies, true);
});

test('materials flush to either section side have real depth, while overflow stays explicit and excluded from quantities', () => {
  const r = rect(), c = cut(r, [1000, 1500]);
  for (const x of [0, 3200]) assert.equal(resolve(timber({ x, w: 800 }), { room: r, cut: c }).length, 3500);
  for (const x of [-1, 3500]) {
    const it = timber({ x, w: 800 }), before = plain(it), q = resolve(it, { room: r, cut: c });
    assert.match(q.error, /超出剖面寬度/); assert.deepEqual(it, before);
    const b = bill([it], { room: r, cut: c }); assert.equal(b.errorCount, 1); assert.equal(b.totals.lengthM, 0); assert.equal(b.groups[0].count, 1);
  }
});

test('同一張料單只算一次剖面幾何，房間修改後重新計算', () => {
  const measured = vm.runInNewContext(numbers + '\n' + geometry + '\n' + source + `
    const compute = scGeometry; let n = 0;
    scGeometry = (...args) => { n++; return compute(...args); };
    ({ sdBill, count: () => n })`);
  const r = rect(), ctx = { room: r, cut: cut(r, [1000, 1500]) };
  const pieces = Array.from({ length: 100 }, (_, i) => timber({ id: i + 1, x: i * 30,
    ...(i % 2 ? { depth: { mode: 'range', start: 100, end: 1600 } } : {}) }));
  const first = plain(measured.sdBill(pieces, ctx));
  assert.equal(measured.count(), 1);
  assert.equal(first.totals.lengthM, 250);
  r.pts[2][1] = r.pts[3][1] = 6000;
  const second = plain(measured.sdBill(pieces, ctx));
  assert.equal(measured.count(), 2);
  assert.equal(second.totals.lengthM, 300);
});

test('custom range preserves explicit start and end, using only their difference as material length', () => {
  const it = timber({ depth: { mode: 'range', start: 500, end: 2000 } }), q = resolve(it, { depth: 4000 });
  assert.deepEqual(q, { mode: 'range', start: 500, end: 2000, length: 1500, count: 1, known: true, varies: false, min: 1500, max: 1500 });
  assert.equal(api.sdValidate(it.depth, { depth: 4000 }), '');
});

test('custom range is validated against the chosen section depth without silently becoming a full-wall setting', () => {
  const r = lRoom(), c = cut(r, [1000, 500]), it = timber({ x: 0, w: 500, depth: { mode: 'range', start: 100, end: 1200 } });
  assert.equal(resolve(it, { room: r, cut: c }).length, 1100);
  assert.equal(it.depth.mode, 'range');
});

test('later reduction of section depth reports an invalid old range and retains its original values', () => {
  const it = freeze(timber({ depth: { mode: 'range', start: 500, end: 3000 } })), before = plain(it);
  const q = resolve(it, { depth: 2000 }); assert.match(q.error, /超過剖面深度/); assert.equal(q.length, null); assert.deepEqual(it, before);
  const b = bill([it], { depth: 2000 }); assert.equal(b.errorCount, 1); assert.equal(b.totals.lengthM, 0); assert.match(b.groups[0].variants[0].error, /調整起訖/);
});

for (const [end, size, spacing, count] of [[1000, 100, 300, 4], [999, 100, 300, 3], [1000, 1000, 300, 1], [999.9999999, 100, 300, 3], [999.9999, 100, 300, 3], [.3, .1, .1, 3]])
  test(`repeat range ending at ${end}, size ${size}, every ${spacing}: ${count} whole pieces fit`, () => {
    const it = timber({ depth: { mode: 'repeat', start: 0, end, size, spacing } }), q = resolve(it, { depth: 2000 });
    assert.equal(q.count, count); assert.equal(q.length, size); assert.equal(q.error, undefined);
    assert.equal(q.start, 0); assert.equal(q.end, end);
  });

test('repeat start offset moves the first piece and count is based on the whole available interval', () => {
  const it = timber({ depth: { mode: 'repeat', start: 500, end: 1700, spacing: 400, size: 200 } }), q = resolve(it, { depth: 2000 });
  assert.equal(q.count, 3); assert.equal(q.start, 500); assert.equal(q.length, 200); near(bill([it], { depth: 2000 }).totals.lengthM, .6);
});

test('microscopic spacing cannot amplify a fixed millimetre tolerance into extra pieces', () => {
  for (const [size, spacing, count] of [[1, 1e-9, 1], [.5, 1e-7, 5000001], [1, Number.MIN_VALUE, 1]]) {
    const setting = { mode: 'repeat', start: 0, end: 1, size, spacing };
    assert.equal(api.sdValidate(setting, { depth: 100 }), '');
    const q = resolve(timber({ depth: setting }), { depth: 100 });
    assert.equal(q.count, count); assert.equal(q.error, undefined);
    near(bill([timber({ depth: setting })], { depth: 100 }).totals.lengthM, size * count / 1000);
  }
});

test('calculation input bounds match stored settings, including sub-micrometre oversize rejection', () => {
  const good = { mode: 'repeat', start: 0, end: 100, spacing: 50, size: 20 };
  for (const patch of [{ start: 2000001 }, { end: 2000001 }, { spacing: 2000001 }, { size: 2000001 }, { size: 100.0000005 }]) {
    const setting = { ...good, ...patch };
    assert(api.sdValidate(setting, { depth: 2000000 }), JSON.stringify(patch));
    assert(resolve(timber({ depth: setting }), { depth: 2000000 }).error);
  }
  assert.match(api.sdValidate({ mode: 'range', start: 0, end: 100.0000005 }, { depth: 100 }), /超過剖面深度/);
  assert.equal(api.sdValidate({ mode: 'repeat', start: 0, end: 2000000, spacing: 2000000, size: 2000000 }, { depth: 2000000 }), '');
});

test('repeat settings reject invalid intervals, nonpositive sizes and impossible whole pieces without mutating input', () => {
  const good = { mode: 'repeat', start: 0, end: 1000, spacing: 300, size: 100 };
  for (const patch of [{ start: -1 }, { end: 0 }, { spacing: 0 }, { spacing: -5 }, { size: 0 }, { size: 1001 }, { end: Infinity }, { spacing: Number.MIN_VALUE }]) {
    const value = freeze({ ...good, ...patch }), before = plain(value);
    assert(api.sdValidate(value, { depth: 2000 }), JSON.stringify(patch));
    assert(resolve(timber({ depth: value }), { depth: 2000 }).error); assert.deepEqual(plain(value), before);
  }
});

test('default piece depth comes from the other current cross-section dimension', () => {
  assert.equal(api.sdDefaultSize(timber()), 33); assert.equal(api.sdDefaultSize(timber({ w: 33, h: 27 })), 27);
  assert.equal(api.sdDefaultSize(board({ h: 12 })), 12);
});

test('same timber rotated flat or upright merges into one cross-section group with correct length variants', () => {
  const b = bill([timber({ id: 1, k: 'studV', w: 27, h: 33, depth: { mode: 'range', start: 0, end: 2000 } }),
    timber({ id: 2, k: 'studH', w: 33, h: 27, depth: { mode: 'range', start: 500, end: 3500 } }),
    timber({ id: 3, k: 'studH', w: 33, h: 27, depth: { mode: 'range', start: 1000, end: 3000 } })], { depth: 4000 });
  assert.equal(b.groups.length, 1); assert.deepEqual([b.groups[0].w, b.groups[0].h], [27, 33]); assert.equal(b.groups[0].count, 3);
  assert.equal(b.groups[0].variants.length, 2);
  assert.equal(b.groups[0].variants.find(v => v.length === 2000).count, 2);
  near(b.groups[0].lengthM, 7); near(b.totals.lengthM, 7); assert.equal(b.totals.areaM2, 0);
});

test('boards group by material and thickness while retaining individual piece dimensions', () => {
  const b = bill([board({ id: 1, w: 915, h: 9 }), board({ id: 2, w: 9, h: 915 }), board({ id: 3, w: 1220, h: 9 }), board({ id: 4, k: 'ply', w: 915, h: 9 }), board({ id: 5, w: 915, h: 12 })], { depth: 1830 });
  assert.equal(b.groups.length, 3); const g = b.groups.find(q => q.k === 'cal' && q.thickness === 9);
  assert.equal(g.count, 3); assert.equal(g.w, null); assert.equal(g.h, null); assert.equal(g.variants.length, 2);
  assert.equal(g.variants.find(v => v.width === 915).count, 2);
  near(g.areaM2, (915 * 2 + 1220) * 1830 / 1e6); assert.equal(g.lengthM, 0);
});

test('board area uses square metres and exactly 303 by 303 mm per cai', () => {
  const b = bill([board({ w: 303, h: 9 })], { depth: 303 });
  near(b.totals.areaM2, .091809); near(b.totals.areaCai, 1);
  const r = bill([board({ w: 2440, h: 12, depth: { mode: 'repeat', start: 0, end: 2000, spacing: 600, size: 300 } })], { depth: 2400 });
  assert.equal(r.groups[0].count, 3); assert.equal(r.groups[0].variants[0].length, 300);
  near(r.totals.areaM2, 2.196); near(r.totals.areaCai, 2196000 / (303 * 303));
});

test('mixed known quantities total framing length and board area independently', () => {
  const b = bill([timber({ depth: { mode: 'range', start: 300, end: 2300 } }), timber({ id: 3, depth: { mode: 'repeat', start: 0, end: 1800, spacing: 600, size: 300 } }), board({ w: 1000, h: 9 })], { depth: 3000 });
  assert.equal(b.totals.count, 5); near(b.totals.lengthM, 2.9); near(b.totals.areaM2, 3); near(b.totals.areaCai, 3000000 / 91809);
});

test('legacy unset depth preserves sections and counts, reports unknown lengths and excludes RC', () => {
  const items = [timber(), board(), { id: 3, k: 'rc', rc: true, w: 400, h: 500 }, { id: 4, k: 'rc', w: 400, h: 500 }], b = bill(items, {});
  assert.equal(b.groups.length, 2); assert.equal(b.totals.count, 2); assert.equal(b.unknownCount, 2); assert.equal(b.errorCount, 0);
  assert.deepEqual(b.totals, { count: 2, lengthM: 0, areaM2: 0, areaCai: 0 });
  for (const g of b.groups) { assert.equal(g.variants[0].known, false); assert.equal(g.variants[0].length, null); assert.equal(g.count, 1); }
  const q = resolve(timber(), {}); assert.equal(q.known, false); assert.equal(q.count, 1); assert.equal(q.length, null);
});

test('entering a legacy section depth activates the same default full calculation', () => {
  const items = [timber(), board({ w: 1000 })], b = bill(items, { depth: 3600 });
  assert.equal(b.unknownCount, 0); near(b.totals.lengthM, 3.6); near(b.totals.areaM2, 3.6);
  assert(items.every(it => !Object.hasOwn(it, 'depth')));
});

test('legacy depth outside the stored 10 to 2000000 mm range is not used for quantities', () => {
  for (const depth of [5, 0, -1, 2000001, Infinity, NaN]) {
    const q = resolve(timber(), { depth }); assert.equal(q.known, false); assert.equal(q.length, null);
    const b = bill([timber(), board()], { depth }); assert.equal(b.unknownCount, 2); assert.equal(b.totals.lengthM, 0); assert.equal(b.totals.areaM2, 0);
  }
  for (const depth of [10, 2000000]) assert.equal(resolve(timber(), { depth }).length, depth);
});

test('missing linked rooms produce a visible error instead of fabricating depth from an unrelated legacy value', () => {
  const r = rect(), c = cut(r, [1000, 1500]), q = resolve(timber(), { room: null, cut: c, depth: 3600 });
  assert.equal(q.known, false); assert.match(q.error, /平面房間待處理/); assert.equal(q.length, null);
  const b = bill([timber()], { room: r, cut: { ...c, detached: true } }); assert.equal(b.errorCount, 1); assert.equal(b.totals.lengthM, 0);
});

test('all calculations accept frozen drawing data and leave defaults and explicit settings unchanged', () => {
  const r = freeze(lRoom()), c = freeze(cut(r, [1000, 500])), items = freeze([timber({ x: 3500 }), board({ x: 0, w: 5000 }), timber({ id: 9, depth: { mode: 'range', start: 100, end: 400 } })]), before = plain({ r, c, items });
  const ctx = freeze({ room: r, cut: c }); api.sdProfile(r, c, items[0]); items.forEach(it => { api.sdResolve(it, ctx); api.sdValidate(it.depth, ctx); }); api.sdBill(items, ctx);
  assert.deepEqual(plain({ r, c, items }), before);
});
