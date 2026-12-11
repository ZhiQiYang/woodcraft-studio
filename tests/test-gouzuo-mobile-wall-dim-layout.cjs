'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const start = '/* ---------- 平面牆尺寸線：純畫面配置 ---------- */';
const end = '/* ---------- 平面牆尺寸線：純畫面配置結束 ---------- */';
const source = process.env.GOUZUO_WALL_DIM_SNIPPET ? fs.readFileSync(process.env.GOUZUO_WALL_DIM_SNIPPET, 'utf8') : html.slice(html.indexOf(start), html.indexOf(end) + end.length);
assert(source.startsWith(start) && source.includes(end), 'the shipped wall-dimension layout core must be present');
const pointInPolygon = html.slice(html.indexOf('function pin('), html.indexOf('function sdist('));
const api = vm.runInNewContext(pointInPolygon + source + '\n({ pDimLayout, pDimRect, pDimUnion, pDimOverlap, pDimHitsLine, pDimInBounds, pDimHitsRoom });');

const plain = value => JSON.parse(JSON.stringify(value));
function freeze(value) { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }
const close = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-6, `${message}: ${a} != ${b}`);
const pointClose = (a, b, message) => { close(a[0], b[0], message + ' x'); close(a[1], b[1], message + ' y'); };
const fixtures = {
  notch: [[0, 0], [4000, 0], [4000, 3000], [3750, 3000], [3750, 2800], [3500, 2800], [3500, 4000], [1500, 4000], [1500, 3500], [0, 3500]],
  stairs: [[0, 0], [4200, 0], [4200, 3000], [4000, 3000], [4000, 3200], [3800, 3200], [3800, 3400], [3600, 3400], [3600, 4000], [0, 4000]],
  shortTop: [[0, 0], [4200, 0], [4200, 220], [4000, 220], [4000, 500], [4500, 500], [4500, 3400], [2200, 3400], [2200, 3200], [0, 3200]],
};
const screens = {
  '390 x 700': { x0: 8, y0: 14, x1: 382, y1: 374 },
  '320 x 568': { x0: 8, y0: 14, x1: 312, y1: 250 },
  '844 x 390': { x0: 8, y0: 14, x1: 524, y1: 382 },
};
/* Captured from the loaded RubikNum browser font, including the value span's
   3px padding on each side. Small auto text adds 48px plus a 4px gap. */
const rubikOuterWidths = { '4,000': 49.85, '3,000': 49.65, '250': 35.01, '200': 35.55, '1,200': 46.8, '2,000': 49.5, '500': 35.52, '1,500': 46.77, '3,500': 49.25, '？': 21 };

function wallsFor(points, scale, dx = 0, dy = 0, mode = 'known', rid = 27) {
  const signed = points.reduce((sum, a, i) => { const b = points[(i + 1) % points.length]; return sum + a[0] * b[1] - a[1] * b[0]; }, 0);
  const winding = signed < 0 ? -1 : 1;
  return points.map((a, index) => {
    const b = points[(index + 1) % points.length], vx = b[0] - a[0], vy = b[1] - a[1], length = Math.hypot(vx, vy);
    const unknown = mode === 'unknown' || mode === 'mixed' && [0, 3, 4].includes(index);
    const auto = mode !== 'unknown' && index >= points.length - 2;
    const text = unknown ? '？' : Math.round(length).toLocaleString('en-US');
    const small = auto ? '算出來的' : '';
    const numberWidth = rubikOuterWidths[text] || [...text].reduce((sum, ch) => sum + (ch === ',' ? 4 : 9), 0) + 6;
    const w = numberWidth + (small ? 52 : 0);
    return { rid, index, qc: 'w:' + index, A: [a[0] * scale + dx, a[1] * scale + dy], B: [b[0] * scale + dx, b[1] * scale + dy], normal: [winding * vy / length, -winding * vx / length], thickness: 120 * scale, w, h: 22, unknown, auto, text, small, active: index === 0 };
  });
}

function assertAttached(walls, result) {
  assert.equal(result.items.length, walls.length, 'every wall must have exactly one dimension');
  for (const item of result.items) {
    const wall = walls.find(w => w.rid === item.rid && w.index === item.index), dim = item.dim;
    assert.ok(wall, 'a dimension must identify its original wall');
    assert.equal(item.qc, wall.qc);
    pointClose(dim.wallA, wall.A, 'inner corner A retained');
    pointClose(dim.wallB, wall.B, 'inner corner B retained');
    const expectedOffset = item.side > 0 ? wall.thickness + 14 : -14;
    close(dim.offset, expectedOffset, '14px from the relevant wall face');
    for (const [actual, inner] of [[dim.A, wall.A], [dim.B, wall.B]]) {
      pointClose(actual, [inner[0] + wall.normal[0] * expectedOffset, inner[1] + wall.normal[1] * expectedOffset], 'dimension endpoint matches its own inner corner');
    }
    pointClose(dim.mid, [(dim.A[0] + dim.B[0]) / 2, (dim.A[1] + dim.B[1]) / 2], 'baseline midpoint');
    for (const [tick, endpoint] of dim.ticks.map((tick, i) => [tick, i ? dim.B : dim.A])) {
      pointClose([(tick[0][0] + tick[1][0]) / 2, (tick[0][1] + tick[1][1]) / 2], endpoint, 'end tick sits on its own endpoint');
      close((tick[1][0] - tick[0][0]) * (dim.B[0] - dim.A[0]) + (tick[1][1] - tick[0][1]) * (dim.B[1] - dim.A[1]), 0, 'tick is perpendicular');
    }
    close((item.x - dim.mid[0]) * (wall.B[0] - wall.A[0]) + (item.y - dim.mid[1]) * (wall.B[1] - wall.A[1]), 0, 'text moves only on its own wall normal');
    assert.ok(((item.x - dim.mid[0]) * wall.normal[0] + (item.y - dim.mid[1]) * wall.normal[1]) * item.side >= -1e-6, 'an offset always moves towards the chosen side');
    if (Math.hypot(wall.B[0] - wall.A[0], wall.B[1] - wall.A[1]) < wall.w) assert.ok(item.layer > 0 && dim.leader, 'a short wall must place its number beyond the ticks with a leader');
    if (item.layer > 0) {
      assert.ok(dim.leader, 'an offset label needs a leader');
      pointClose(dim.leader[1], dim.mid, 'leader returns to the correct dimension midpoint');
      close((dim.leader[0][0] - item.x) * (wall.B[0] - wall.A[0]) + (dim.leader[0][1] - item.y) * (wall.B[1] - wall.A[1]), 0, 'leader leaves the label along the same normal');
    } else assert.equal(dim.leader, null);
    assert.ok(item.hitBounds.x1 - item.hitBounds.x0 >= 40 - 1e-6);
    assert.ok(item.hitBounds.y1 - item.hitBounds.y0 >= 40 - 1e-6);
    assert.ok(api.pDimInBounds(item.labelBounds, item.hitBounds), 'the transparent hit area contains the visible text');
    assert.ok(api.pDimInBounds(item.hitBounds, result.bounds), 'autofit includes the entire touch area');
    assert.ok(api.pDimInBounds(dim.bounds, result.bounds), 'autofit includes the baseline, ticks and leader');
  }
}

function assertClear(result) {
  for (let i = 0; i < result.items.length; i++) for (let j = i + 1; j < result.items.length; j++) {
    const a = result.items[i], b = result.items[j];
    assert.equal(api.pDimOverlap(a.labelBounds, b.labelBounds, 1), false, `numbers ${a.index} and ${b.index} overlap`);
    for (const [text, other] of [[a, b], [b, a]]) {
      for (const [A, B] of other.dim.lines) assert.equal(api.pDimHitsLine(text.labelBounds, A, B, 1), false, `number ${text.index} covers dimension/tick ${other.index}`);
      assert.equal(api.pDimHitsLine(text.hitBounds, other.dim.A, other.dim.B), false, `wall ${text.index}'s transparent target intercepts dimension line ${other.index}`);
      const hit = other.hitBounds;
      assert.ok(!(text.x > hit.x0 && text.x < hit.x1 && text.y > hit.y0 && text.y < hit.y1), `wall ${other.index}'s transparent target intercepts number ${text.index}`);
    }
  }
}

/* Same invariant as autofit: use the complete exterior dimensions before centring,
   then apply the real keyboard-free viewport. Recomputing after translation must remain safe. */
function fitted(points, bounds, mode, keepOutside = false) {
  for (let s = .11; s >= .004; s *= .97) {
    const ideal = api.pDimLayout(wallsFor(points, s, 0, 0, mode), keepOutside ? { floor: points.map(p => [p[0] * s, p[1] * s]) } : {}), b = ideal.bounds;
    if (b.x1 - b.x0 > bounds.x1 - bounds.x0 || b.y1 - b.y0 > bounds.y1 - bounds.y0) continue;
    const dx = (bounds.x0 + bounds.x1 - b.x0 - b.x1) / 2, dy = (bounds.y0 + bounds.y1 - b.y0 - b.y1) / 2;
    const walls = wallsFor(points, s, dx, dy, mode), floor = keepOutside ? points.map(p => [p[0] * s + dx, p[1] * s + dy]) : null, result = api.pDimLayout(walls, { bounds, floor });
    if (!api.pDimInBounds(result.bounds, bounds)) continue;
    return { walls, result, scale: s, floor };
  }
  assert.fail('the ten-wall room and its dimensions should fit the keyboard-free viewport: ' + JSON.stringify({ bounds, mode }));
}

for (const [name, points] of Object.entries(fixtures)) {
  const shorts = points.filter((a, i) => { const b = points[(i + 1) % points.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) < 300; });
  assert.equal(points.length, 10); assert.ok(shorts.length >= 3);
  for (const [screen, bounds] of Object.entries(screens)) for (const mode of ['unknown', 'mixed', 'known']) {
    test(`ten-wall ${name}, ${screen}, ${mode}: numbers and lines stay attached, readable and inside the keyboard-free canvas`, () => {
      const { walls, result, scale } = fitted(points, bounds, mode); assertAttached(walls, result); assertClear(result);
      if (name === 'notch' && screen === '320 x 568') assert.ok(4000 * scale >= 100, 'fitting dimensions must retain a recognizable room shape, rather than shrink the 4m room below 100px');
      for (const item of result.items) {
        assert.equal(item.side, 1, 'clear exterior space must not silently switch a dimension inside');
        assert.equal(item.unknown, walls[item.index].unknown); assert.equal(item.auto, walls[item.index].auto);
      }
    });
  }
}

test('clockwise and counter-clockwise outlines both place dimension baselines outside', () => {
  for (const pts of [fixtures.notch, fixtures.notch.slice().reverse()]) {
    const walls = wallsFor(pts, .08), result = api.pDimLayout(walls); assertAttached(walls, result); assertClear(result);
    result.items.forEach(item => assert.equal(item.side, 1));
  }
});

test('a narrow concave notch moves its outside labels beyond the actual room floor, not into another part of the same room', () => {
  for (const [screen, bounds] of Object.entries(screens)) for (const mode of ['unknown', 'mixed', 'known']) {
    const { walls, result, scale, floor } = fitted(fixtures.notch, bounds, mode, true);
    assertAttached(walls, result); assertClear(result);
    if (screen === '320 x 568') assert.ok(4000 * scale >= 100, 'the floor constraint must preserve a readable room size');
    for (const item of result.items) {
      assert.equal(item.side, 1, 'its own floor is not a reason to flip a dimension inside');
      assert.equal(api.pDimHitsRoom(item.labelBounds, floor), false, `outside label ${item.index} re-enters its own room floor`);
    }
  }
});

for (const [screen, bounds] of Object.entries(screens)) for (const mode of ['unknown', 'mixed', 'known']) {
  test(`F4 neighbouring short-wall leader routes stay clear of numbers at ${screen} ${mode}`, () => {
    const { walls, result } = fitted(fixtures.notch, bounds, mode, true);
    assertAttached(walls, result); assertClear(result);
    let leaders = 0;
    for (const item of result.items) {
      if (!item.dim.leader) continue;
      leaders++;
      const points = item.dim.leaderPath || item.dim.leader;
      pointClose(points[0], item.dim.leader[0], 'route starts at the number edge');
      pointClose(points.at(-1), item.dim.mid, 'route ends at the original wall midpoint');
      for (let i = 1; i < points.length; i++) {
        const A = points[i - 1], B = points[i];
        for (const other of result.items) if (other.index !== item.index) {
          assert.equal(api.pDimHitsLine(other.labelBounds, A, B), false,
            `wall ${item.index + 1} leader crosses the visible number of wall ${other.index + 1}`);
        }
        const segment = { x0: Math.min(A[0], B[0]), y0: Math.min(A[1], B[1]), x1: Math.max(A[0], B[0]), y1: Math.max(A[1], B[1]) };
        assert(api.pDimInBounds(segment, item.dim.bounds), 'autofit includes every leader detour');
        assert(api.pDimInBounds(segment, bounds), 'leader detours remain outside the keypad and viewport edges');
      }
    }
    assert(leaders >= 3, 'multiple nearby short-wall leaders must be exercised');
  });
}

test('only an adjacent room or a viewport edge allows a dimension to switch inside', () => {
  const rectangle = [[0, 0], [3000, 0], [3000, 2400], [0, 2400]], walls = wallsFor(rectangle, .08, 60, 70, 'unknown');
  const normal = api.pDimLayout(walls); assert.ok(normal.items.every(item => item.side === 1));
  const neighbour = { rid: 90, points: [[55, 0], [305, 0], [305, 69], [55, 69]] };
  const blocked = api.pDimLayout(walls, { rooms: [neighbour] }); assert.equal(blocked.items[0].side, -1); assert.equal(blocked.items[2].side, 1); assertAttached(walls, blocked); assertClear(blocked);
  const viewport = api.pDimLayout(walls, { bounds: { x0: 20, y0: 60, x1: 350, y1: 320 } });
  assert.equal(viewport.items[0].side, -1, 'top exterior is covered by the viewport edge'); assert.equal(viewport.items[2].side, 1); assertAttached(walls, viewport);
});

test('door/window text obstacles push a wall label out along its own normal, never to the other side', () => {
  const walls = wallsFor([[0, 0], [3000, 0], [3000, 2400], [0, 2400]], .1, 100, 150, 'unknown');
  const old = api.pDimLayout(walls), obstruction = old.items[0].labelBounds;
  const result = api.pDimLayout(walls, { obstacles: [obstruction] });
  assert.equal(result.items[0].side, 1); assert.ok(result.items[0].layer > 0); assert.equal(api.pDimOverlap(result.items[0].labelBounds, obstruction, 1), false);
  assertAttached(walls, result); assertClear(result);
});

test('diagonal labels keep readable wall rotation and their skew/measurement metadata', () => {
  const walls = wallsFor([[0, 0], [3000, 300], [2800, 2400], [0, 2400]], .1, 100, 150, 'known');
  walls[0].small = '斜 300'; walls[0].html = '<small>斜 300</small>3,015'; walls[0].warn = true;
  const result = api.pDimLayout(walls); assertAttached(walls, result); assertClear(result);
  assert.equal(result.items[0].html, walls[0].html); assert.equal(result.items[0].small, '斜 300'); assert.equal(result.items[0].warn, true);
  close(result.items[0].a, Math.atan2(300, 3000) * 180 / Math.PI, 'diagonal baseline text rotation');
});

test('layout is deterministic and cannot mutate room, view, saved measurements or undo inputs', () => {
  const walls = wallsFor(fixtures.notch, .06, 50, 60, 'mixed'), options = { obstacles: [], rooms: [] }, before = structuredClone({ walls, options });
  freeze(walls); freeze(options);
  const first = plain(api.pDimLayout(walls, options)), second = plain(api.pDimLayout(walls, options));
  assert.deepEqual(first, second); assert.deepEqual({ walls, options }, before); assertAttached(walls, first); assertClear(first);
});

test('pan and autofit translation cannot reorder equal short walls or change their dimension layers', () => {
  for (const points of Object.values(fixtures)) for (const mode of ['unknown', 'known']) {
    const scale = .035, base = api.pDimLayout(wallsFor(points, scale, 0, 0, mode));
    for (const [dx, dy] of [[132.271, 86.819], [-51.713, 201.183], [1001.111, -71.963]]) {
      const moved = api.pDimLayout(wallsFor(points, scale, dx, dy, mode));
      base.items.forEach((a, i) => {
        const b = moved.items[i]; assert.equal(b.index, a.index); assert.equal(b.side, a.side); assert.equal(b.layer, a.layer, 'equal-length tie ordering must not depend on float roundoff after translation');
        close(b.x, a.x + dx, 'pan preserves relative label x'); close(b.y, a.y + dy, 'pan preserves relative label y');
      });
      assertClear(moved);
    }
  }
});

test('no walls has no geometry and no misleading infinite autofit bounds', () => {
  assert.deepEqual(plain(api.pDimLayout([])), { items: [], bounds: null });
});
