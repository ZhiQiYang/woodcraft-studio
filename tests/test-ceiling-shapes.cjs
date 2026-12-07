'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

// Test the core embedded in the delivered, offline-capable HTML. The coverage
// oracle below is an independent scanline check; it does not call the app's
// polygon intersection, point-containment, or area helpers.
const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const source = html.match(/<script\b[^>]*\bid=["']ceiling-core["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(source, 'the delivered app contains its geometry core');
const context = {};
vm.runInNewContext(source[1], context, { filename: 'ceiling-core.js', timeout: 2000 });
const C = context.CeilingLayoutCore;
const plain = value => JSON.parse(JSON.stringify(value));
const EPS = 1e-5;
function close(actual, expected, label, tolerance = EPS) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} != ${expected}`);
}
function polygonRoom(coords, holes = []) {
  return {
    width: Math.max(...coords.map(p => p[0])), depth: Math.max(...coords.map(p => p[1])),
    points: coords.map(([x, y], i) => ({ id: 'v' + (i + 1), x, y })), holes
  };
}
function configuration(room, patch = {}) {
  const first = room.points[0];
  return { room, boardSpec: '915x1830', orientation: 'horizontal',
    origin: { x: first.x, y: first.y }, direction: { x: 1, y: 1 }, corner: null, ...patch };
}
function ringArea(ring) {
  let twice = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    twice += a.x * b.y - a.y * b.x;
  }
  return Math.abs(twice) / 2;
}
function ringsArea(rings) { return ringArea(rings[0]) - rings.slice(1).reduce((a, r) => a + ringArea(r), 0); }
function ringIntervals(rings, y) {
  const xs = [];
  for (const ring of rings) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
  }
  xs.sort((a, b) => a - b);
  assert.equal(xs.length % 2, 0, 'every scanline has matched polygon crossings');
  const intervals = [];
  for (let i = 0; i < xs.length; i += 2) if (xs[i + 1] - xs[i] > EPS) intervals.push([xs[i], xs[i + 1]]);
  return intervals;
}
function mergeIntervals(intervals, rejectOverlap = false) {
  const result = [];
  for (const [a, b] of intervals.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1])) {
    const prior = result.at(-1);
    if (!prior || a > prior[1] + EPS) result.push([a, b]);
    else {
      if (rejectOverlap) assert.ok(a >= prior[1] - EPS, 'installed pieces must not overlap in their interiors');
      prior[1] = Math.max(prior[1], b);
    }
  }
  return result;
}
function expectedIntervals(room, y) {
  let intervals = ringIntervals([room.points], y);
  const holes = mergeIntervals((room.holes || []).filter(h => y > h.y && y < h.y + h.depth).map(h => [h.x, h.x + h.width]));
  for (const [left, right] of holes) {
    const next = [];
    for (const [a, b] of intervals) {
      if (right <= a || left >= b) next.push([a, b]);
      else {
        if (a < left) next.push([a, left]);
        if (right < b) next.push([right, b]);
      }
    }
    intervals = next;
  }
  return intervals;
}
function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function verifyCoverage(layout, expectedArea) {
  const { room } = layout.config;
  assert.ok(layout.pieces.length > 0);
  let measured = 0;
  const yLevels = [...room.points.map(p => p.y), ...(room.holes || []).flatMap(h => [h.y, h.y + h.depth])];
  const stockArea = layout.board.width * layout.board.height;
  for (const [i, piece] of layout.pieces.entries()) {
    assert.equal(piece.id, 'p' + (i + 1));
    assert.equal(piece.index, i + 1);
    assert.ok(Array.isArray(piece.rings) && piece.rings.length > 0, 'each installed component carries its actual outline');
    const outline = piece.rings.flat();
    for (const ring of piece.rings) {
      assert.ok(ring.length >= 3, 'a piece ring has at least three corners');
      assert.notDeepEqual(plain(ring[0]), plain(ring.at(-1)), 'rings do not duplicate the closing vertex');
    }
    for (const p of outline) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));
      assert.ok(p.x >= -EPS && p.x <= room.width + EPS && p.y >= -EPS && p.y <= room.depth + EPS, 'piece stays in the room bounds');
      assert.ok(p.x >= piece.sourceX - EPS && p.x <= piece.sourceX + layout.board.width + EPS && p.y >= piece.sourceY - EPS && p.y <= piece.sourceY + layout.board.height + EPS, 'piece fits its source board position');
      yLevels.push(p.y);
    }
    close(piece.x, Math.min(...outline.map(p => p.x)), 'piece left bound');
    close(piece.y, Math.min(...outline.map(p => p.y)), 'piece top bound');
    close(piece.width, Math.max(...outline.map(p => p.x)) - piece.x, 'piece width');
    close(piece.height, Math.max(...outline.map(p => p.y)) - piece.y, 'piece height');
    const area = ringsArea(piece.rings);
    assert.ok(area > 0, 'no zero-area installed pieces');
    close(piece.area, area, 'piece area matches its rings');
    assert.equal(piece.full, Math.abs(area - stockArea) <= EPS, 'a cut or pierced board must not be called full merely because its bounding box is full-sized');
    assert.ok(piece.sourceCellId !== undefined && piece.sourceCellId !== null);
    assert.ok(piece.labelPoint && pointInRing(piece.labelPoint, piece.rings[0]), 'piece label is inside its component');
    assert.ok(piece.rings.slice(1).every(r => !pointInRing(piece.labelPoint, r)), 'piece label avoids holes');
    measured += area;
  }
  close(measured, expectedArea, 'sum of independently measured piece areas', Math.max(EPS, expectedArea * 1e-10));
  close(layout.stats.area, expectedArea, 'net ceiling area', Math.max(EPS, expectedArea * 1e-10));
  close(layout.stats.coveredArea, expectedArea, 'covered area', Math.max(EPS, expectedArea * 1e-10));
  assert.equal(layout.stats.total, layout.pieces.length);
  assert.equal(layout.stats.full, layout.pieces.filter(p => p.full).length);
  assert.equal(layout.stats.cut, layout.pieces.filter(p => !p.full).length);
  const cuts = layout.stats.cutGroups.flatMap(group => {
    assert.equal(group.count, group.pieceIds.length);
    group.pieceIds.forEach(id => assert.ok(layout.pieces.find(p => p.id === id && !p.full)));
    return group.pieceIds;
  });
  assert.equal(cuts.length, layout.stats.cut);
  assert.equal(new Set(cuts).size, cuts.length, 'each cut piece is listed once');
  // Between consecutive vertex heights, all polygon edges are linear. Two
  // different interior scanlines verify positions and slopes independently.
  const levels = [...new Set(yLevels)].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - levels[i - 1] < EPS) continue;
    for (const fraction of [1 / 3, 2 / 3]) {
      const y = levels[i - 1] + (levels[i] - levels[i - 1]) * fraction;
      const expected = expectedIntervals(room, y);
      const actual = mergeIntervals(layout.pieces.flatMap(p => ringIntervals(p.rings, y)), true);
      assert.equal(actual.length, expected.length, `ceiling interval count at Y=${y}`);
      for (let j = 0; j < actual.length; j++) {
        close(actual[j][0], expected[j][0], 'coverage left edge');
        close(actual[j][1], expected[j][1], 'coverage right edge');
      }
    }
  }
}

test('L 形四個缺角方向、兩種規格與鋪板方向都精確覆蓋實際輪廓', () => {
  for (const corner of ['tl', 'tr', 'br', 'bl']) for (const boardSpec of ['915x1830', '910x1820']) for (const orientation of ['horizontal', 'vertical']) {
    const room = C.createPresetRoom('l', 4000, 3000, { corner, cutWidth: 1200, cutDepth: 900 });
    assert.equal(room.points.length, 6);
    const before = JSON.stringify(room);
    verifyCoverage(C.buildLayout(configuration(room, { boardSpec, orientation })), 10920000);
    assert.equal(JSON.stringify(room), before, 'layout calculation must not mutate input geometry');
  }
});

test('U 形跨過同一原板位置時，兩個分離部分算兩片且保留共同來源格', () => {
  const room = polygonRoom([[0, 0], [500, 0], [500, 1200], [1330, 1200], [1330, 0], [1830, 0], [1830, 1830], [0, 1830]]);
  const layout = C.buildLayout(configuration(room));
  verifyCoverage(layout, 2352900);
  assert.equal(layout.pieces.length, 3);
  const upper = layout.pieces.filter(p => p.sourceY === 0);
  assert.equal(upper.length, 2);
  assert.equal(upper[0].sourceCellId, upper[1].sourceCellId);
  assert.equal(upper[0].width, 500);
  assert.equal(upper[1].width, 500);
  assert.ok(layout.pieces.some(p => !p.isRectangle), 'the connected bottom component retains its U-shaped cut');
});

test('單片內的凹角與內孔保留真實形狀，不以整張外接框假報完整板', () => {
  const concave = polygonRoom([[0, 0], [1430, 0], [1430, 300], [1830, 300], [1830, 915], [0, 915]]);
  const layout = C.buildLayout(configuration(concave));
  verifyCoverage(layout, 1554450);
  assert.equal(layout.pieces.length, 1);
  assert.equal(layout.pieces[0].isRectangle, false);
  assert.equal(layout.pieces[0].full, false);
  assert.equal(layout.pieces[0].rings[0].length, 6);
  const pierced = polygonRoom([[0, 0], [1830, 0], [1830, 915], [0, 915]], [{ id: 'column', x: 400, y: 300, width: 250, depth: 200 }]);
  const hole = C.buildLayout(configuration(pierced));
  verifyCoverage(hole, 1624450);
  assert.equal(hole.pieces.length, 1);
  assert.equal(hole.pieces[0].rings.length, 2);
  assert.equal(hole.pieces[0].isRectangle, false);
  assert.equal(hole.pieces[0].full, false);
});

test('不鋪區域跨板縫、互相重疊或貼外牆，都只扣實際聯集且不漏片', () => {
  const rectangle = [[0, 0], [3660, 0], [3660, 1830], [0, 1830]];
  const across = polygonRoom(rectangle, [{ id: 'cross', x: 1700, y: 700, width: 300, depth: 500 }]);
  verifyCoverage(C.buildLayout(configuration(across)), 6547800);
  const overlap = polygonRoom(rectangle, [
    { id: 'a', x: 400, y: 400, width: 300, depth: 300 },
    { id: 'b', x: 550, y: 550, width: 300, depth: 300 }
  ]);
  verifyCoverage(C.buildLayout(configuration(overlap)), 6540300);
  const split = polygonRoom([[0, 0], [1830, 0], [1830, 915], [0, 915]], [{ id: 'strip', x: 800, y: 0, width: 200, depth: 915 }]);
  const divided = C.buildLayout(configuration(split));
  verifyCoverage(divided, 1491450);
  assert.equal(divided.pieces.length, 2);
  assert.equal(divided.pieces[0].sourceCellId, divided.pieces[1].sourceCellId);
});

test('外接框相同而孔洞不同的裁切板，不混成同一裁切規格', () => {
  const room = polygonRoom([[0, 0], [3660, 0], [3660, 915], [0, 915]], [
    { id: 'a', x: 100, y: 100, width: 100, depth: 100 },
    { id: 'b', x: 2000, y: 100, width: 100, depth: 200 }
  ]);
  const layout = C.buildLayout(configuration(room));
  verifyCoverage(layout, 3318900);
  assert.equal(layout.stats.cutGroups.length, 2);
  assert.ok(layout.stats.cutGroups.every(g => g.count === 1));
});

test('斜牆、三角形與小數邊界產生真實多邊形板片', () => {
  const angled = polygonRoom([[0, 0], [3000, 0], [4000, 1000], [4000, 3000], [0, 3000]]);
  for (const orientation of ['horizontal', 'vertical']) verifyCoverage(C.buildLayout(configuration(angled, { orientation })), 11500000);
  const triangle = polygonRoom([[0, 0], [1830, 0], [0, 915]]);
  const single = C.buildLayout(configuration(triangle));
  verifyCoverage(single, 837225);
  assert.equal(single.pieces.length, 1);
  assert.equal(single.pieces[0].rings[0].length, 3);
  const decimal = polygonRoom([[0, 0], [3660.1, 0], [3660.1, 2745], [0, 2745]]);
  const slivers = C.buildLayout(configuration(decimal));
  verifyCoverage(slivers, 3660.1 * 2745);
  assert.equal(slivers.pieces.filter(p => Math.abs(p.width - 0.1) < EPS).length, 3, '0.1 mm boundary strips are retained');
});

test('U 形範本四面牆皆按指定起端量位置，面積保持一致', () => {
  for (const side of ['top', 'right', 'bottom', 'left']) {
    const room = C.createPresetRoom('u', 4800, 3600, { side, start: 600, cutWidth: 1200, cutDepth: 500 });
    assert.equal(room.points.length, 8);
    verifyCoverage(C.buildLayout(configuration(room)), 16680000);
  }
});

test('範本只改缺角尺寸時保留總尺寸，選定轉角 id 隨牆移動', () => {
  const room = C.createPresetRoom('l', 4000, 3000, { corner: 'tr', cutWidth: 1200, cutDepth: 900 });
  const corner = room.points.find(p => p.x === 2800 && p.y === 0);
  assert.ok(corner);
  const config = C.normalizeConfig(configuration(room, { originVertex: corner.id }));
  const nextRoom = C.updatePresetRoom(room, { cutWidth: 1500 });
  assert.equal(nextRoom.width, 4000);
  assert.equal(nextRoom.depth, 3000);
  const changed = C.normalizeConfig({ ...config, room: nextRoom });
  assert.deepEqual(plain(changed.origin), { x: 2500, y: 0 });
  assert.equal(changed.originVertex, corner.id);
  verifyCoverage(C.buildLayout(changed), 10650000);
});

test('切角與斜角分別扣矩形和三角形，未修改的轉角保留 id', () => {
  const room = C.createPresetRoom('rectangle', 4000, 3000);
  const topRight = room.points.find(p => p.x === 4000 && p.y === 0);
  const bottomLeft = room.points.find(p => p.x === 0 && p.y === 3000);
  const cut = C.cutCorner(room, topRight.id, 600, 400);
  verifyCoverage(C.buildLayout(configuration(cut)), 11760000);
  assert.ok(cut.points.some(p => p.id === bottomLeft.id));
  const chamfer = C.chamferCorner(room, topRight.id, 600, 400);
  verifyCoverage(C.buildLayout(configuration(chamfer)), 11880000);
  assert.equal(chamfer.points.length, 5);
  assert.throws(() => C.cutCorner(room, topRight.id, 5000, 400));
  assert.throws(() => C.chamferCorner(room, topRight.id, 600, 4000));
});

test('牆面凹凸可從另一端量，向外增加時同步平移內部不鋪區域', () => {
  let room = C.createPresetRoom('rectangle', 4000, 3000);
  const inset = C.offsetEdge(room, 0, { start: 500, width: 1000, depth: 300, direction: 'inset' });
  verifyCoverage(C.buildLayout(configuration(inset)), 11700000);
  const fromEnd = C.offsetEdge(room, 0, { start: 2500, width: 1000, depth: 300, direction: 'inset', fromEnd: true });
  assert.deepEqual(plain(inset.points.map(({ x, y }) => [x, y])), plain(fromEnd.points.map(({ x, y }) => [x, y])));
  room = C.addHole(room, { id: 'column', x: 2000, y: 1000, width: 300, depth: 300 });
  const outset = C.offsetEdge(room, 0, { start: 500, width: 1000, depth: 300, direction: 'outset' });
  assert.equal(outset.depth, 3300);
  assert.equal(outset.holes[0].y, 1300);
  verifyCoverage(C.buildLayout(configuration(outset)), 12210000);
  assert.throws(() => C.offsetEdge(room, 0, { start: 3500, width: 1000, depth: 300, direction: 'inset' }));
  assert.throws(() => C.offsetEdge(room, 0, { start: 500, width: 1000, depth: 4000, direction: 'inset' }));
});

test('牆長編輯與直角移點維持相鄰牆對齊，非法變更不改原物件', () => {
  const room = C.createPresetRoom('rectangle', 4000, 3000);
  const before = JSON.stringify(room);
  const wider = C.editEdge(room, 0, 5000, { fixed: 'start', orthogonal: true });
  assert.equal(wider.width, 5000);
  assert.equal(wider.depth, 3000);
  verifyCoverage(C.buildLayout(configuration(wider)), 15000000);
  const opposite = C.editEdge(room, 0, 5000, { fixed: 'end', orthogonal: true });
  verifyCoverage(C.buildLayout(configuration(opposite)), 15000000);
  const corner = room.points.find(p => p.x === 4000 && p.y === 0);
  const moved = C.moveVertex(room, corner.id, 4300, 0, { orthogonal: true });
  assert.equal(moved.width, 4300);
  verifyCoverage(C.buildLayout(configuration(moved)), 12900000);
  assert.throws(() => C.editEdge(room, 0, 0));
  assert.throws(() => C.moveVertex(room, corner.id, 0, 0, { orthogonal: true }));
  assert.equal(JSON.stringify(room), before, 'successful or rejected edits never mutate their source');
});

test('凹凸區段碰到牆的起端、末端或佔滿整面牆，合併端點後仍正確閉合', () => {
  const room = C.createPresetRoom('rectangle', 4000, 3000);
  for (const start of [0, 3000]) {
    const inset = C.offsetEdge(room, 0, { start, width: 1000, depth: 300, direction: 'inset' });
    assert.equal(inset.points.length, 6, 'corner cut has six distinct vertices');
    verifyCoverage(C.buildLayout(configuration(inset)), 11700000);
  }
  for (let edge = 0; edge < 4; edge++) for (const direction of ['inset', 'outset']) {
    const width = edge % 2 ? 3000 : 4000;
    const edited = C.offsetEdge(room, edge, { start: 0, width, depth: 300, direction });
    assert.equal(edited.points.length, 4, 'moving the whole wall leaves a rectangle');
    verifyCoverage(C.buildLayout(configuration(edited)), 12000000 + width * 300 * (direction === 'inset' ? -1 : 1));
  }
});

test('不鋪區域新增、修改、刪除與全房縮放後維持實際面積', () => {
  const room = C.createPresetRoom('rectangle', 4000, 3000);
  const added = C.addHole(room, { id: 'column', x: 1000, y: 1000, width: 300, depth: 200 });
  verifyCoverage(C.buildLayout(configuration(added)), 11940000);
  const edited = C.updateHole(added, 'column', { x: 1200, width: 500 });
  verifyCoverage(C.buildLayout(configuration(edited)), 11900000);
  const enlarged = C.resizeRoom(edited, 8000, 6000);
  verifyCoverage(C.buildLayout(configuration(enlarged)), 47600000);
  const removed = C.removeHole(edited, 'column');
  verifyCoverage(C.buildLayout(configuration(removed)), 12000000);
  assert.equal(added.holes[0].width, 300);
  assert.throws(() => C.addHole(room, { id: 'outside', x: 3900, y: 100, width: 200, depth: 100 }));
  assert.throws(() => C.addHole(room, { id: 'all', x: 0, y: 0, width: 4000, depth: 3000 }));
  const l = C.createPresetRoom('l', 4000, 3000, { corner: 'tr', cutWidth: 1200, cutDepth: 900 });
  assert.throws(() => C.addHole(l, { id: 'not-inside', x: 2700, y: 300, width: 200, depth: 200 }));
});

test('自訂輪廓拒絕交叉、重疊、退化、重複 id 與非法精度', () => {
  const invalid = [
    [[0, 0], [4000, 3000], [4000, 0], [0, 3000]],
    [[0, 0], [4000, 0], [2000, 0], [4000, 3000], [0, 3000]],
    [[0, 0], [1000, 0], [2000, 0]],
    [[0, 0], [4000, 0], [4000, 3000], [0, 3000], [0, 0]],
    [[0, 0], [4000.01, 0], [4000, 3000], [0, 3000]]
  ];
  for (const coords of invalid) assert.throws(() => C.normalizeConfig(configuration(polygonRoom(coords))));
  const duplicate = polygonRoom([[0, 0], [4000, 0], [4000, 3000], [0, 3000]]);
  duplicate.points[1].id = duplicate.points[0].id;
  assert.throws(() => C.normalizeConfig(configuration(duplicate)));
  const negative = polygonRoom([[0, 0], [4000, 0], [4000, 3000], [-100, 3000]]);
  assert.throws(() => C.normalizeConfig(configuration(negative)));
});

test('起點必須位於可鋪範圍，失效的轉角 id 不會偷偷改到其他位置', () => {
  const room = C.createPresetRoom('l', 4000, 3000, { corner: 'tr', cutWidth: 1200, cutDepth: 900 });
  assert.throws(() => C.normalizeConfig(configuration(room, { origin: { x: 3500, y: 400 } })));
  assert.throws(() => C.normalizeConfig(configuration(room, { originVertex: 'removed-corner' })));
  const withHole = C.addHole(room, { id: 'h', x: 500, y: 500, width: 300, depth: 300 });
  assert.throws(() => C.normalizeConfig(configuration(withHole, { origin: { x: 600, y: 600 } })));
  assert.doesNotThrow(() => C.normalizeConfig(configuration(withHole, { origin: { x: 500, y: 600 } })), 'an actual inner hole boundary may anchor the grid');
  const blockedCorner = C.addHole(C.createPresetRoom('rectangle', 4000, 3000), { id: 'corner-column', x: 0, y: 0, width: 400, depth: 400 });
  for (const origin of [{ x: 0, y: 0 }, { x: 0, y: 200 }]) {
    assert.throws(() => C.normalizeConfig(configuration(blockedCorner, { origin })), 'a hole edge is not usable when no ceiling material adjoins it');
  }
  assert.doesNotThrow(() => C.normalizeConfig(configuration(blockedCorner, { origin: { x: 400, y: 0 } })));
});

test('待重新選起點的狀態可保存，舊專案不會被加上未提供的狀態欄位', () => {
  const room = C.createPresetRoom('l', 4000, 3000, { corner: 'tr', cutWidth: 1200, cutDepth: 900 });
  const pending = configuration(room, { originNeedsSelection: true });
  assert.equal(C.normalizeConfig(pending).originNeedsSelection, true);
  const parsed = C.parseProject(C.serializeProject(pending));
  assert.equal(parsed.originNeedsSelection, true, 'reopening must still request a deliberate new anchor');
  const normal = C.normalizeConfig(configuration(room));
  assert.equal(Object.hasOwn(normal, 'originNeedsSelection'), false);
  for (const invalid of ['true', 1, null]) assert.throws(() => C.normalizeConfig(configuration(room, { originNeedsSelection: invalid })));
  const blocked = C.addHole(C.createPresetRoom('rectangle', 4000, 3000), { id: 'h', x: 0, y: 0, width: 400, depth: 400 });
  const waiting = configuration(blocked, { origin: { x: 0, y: 0 }, originNeedsSelection: true });
  const reopened = C.parseProject(C.serializeProject(waiting));
  assert.equal(reopened.originNeedsSelection, true, 'a newly excluded old anchor can remain only as a pending choice');
  assert.deepEqual(plain(reopened.origin), { x: 0, y: 0 });
  assert.throws(() => C.normalizeConfig({ ...reopened, originNeedsSelection: false }), 'pending may not be silently cleared without selecting a valid anchor');
  assert.throws(() => C.normalizeConfig({ ...waiting, origin: { x: -1, y: 0 } }), 'pending does not permit out-of-bounds coordinates');
  assert.throws(() => C.normalizeConfig({ ...waiting, originVertex: 'missing' }), 'pending does not permit dangling corner references');
});

test('自由輪廓可沿任一繞行方向建立，非等邊斜角四方向皆保持實測退縮量', () => {
  const coords = [[0, 0], [3000, 0], [4000, 1000], [4000, 3000], [0, 3000]];
  const reversed = polygonRoom(coords.slice().reverse());
  verifyCoverage(C.buildLayout(configuration(reversed)), 11500000);
  for (const corner of ['tl', 'tr', 'bl', 'br']) {
    const room = C.createPresetRoom('angled', 4000, 3000, { corner, cutWidth: 900, cutDepth: 600 });
    assert.equal(room.points.length, 5);
    verifyCoverage(C.buildLayout(configuration(room)), 11730000);
  }
});

test('schema 2 往返保存輪廓、孔洞與起點關係，schema 1 舊專案照常可讀', () => {
  const room = C.addHole(C.createPresetRoom('l', 4800, 3600, { corner: 'br', cutWidth: 1200, cutDepth: 900 }), { id: 'h', x: 500, y: 500, width: 300, depth: 300 });
  const config = C.normalizeConfig(configuration(room, { originVertex: room.points[0].id, boardSpec: '910x1820' }));
  const serialized = C.serializeProject(config);
  const envelope = JSON.parse(serialized);
  assert.equal(envelope.schemaVersion, 2);
  assert.deepEqual(Object.keys(envelope).sort(), ['app', 'config', 'schemaVersion']);
  assert.deepEqual(plain(C.parseProject(serialized)), plain(config));
  assert.deepEqual(plain(C.buildLayout(C.parseProject(serialized))), plain(C.buildLayout(config)));
  const old = { room: { width: 4000, depth: 3000 }, boardSpec: '915x1830', orientation: 'horizontal', origin: { x: 0, y: 0 }, direction: { x: 1, y: 1 }, corner: null };
  const oldEnvelope = { app: 'ceiling-layout', schemaVersion: 1, config: old };
  assert.deepEqual(plain(C.parseProject(JSON.stringify(oldEnvelope))), old);
  assert.equal(JSON.parse(C.serializeProject(old)).schemaVersion, 1);
  for (const corrupt of [
    { ...envelope, schemaVersion: 3 }, { ...envelope, schemaVersion: '2' },
    { ...envelope, app: 'room-space' },
    { ...envelope, config: { ...config, originVertex: 'missing' } },
    { ...envelope, config: { ...config, room: { ...room, points: [] } } }
  ]) assert.throws(() => C.parseProject(JSON.stringify(corrupt)));
});

test('不同凹角、起點、規格與方向的組合維持全覆蓋，重算結果可重現', () => {
  let seed = 20261207;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 24; i++) {
    const width = 2500 + Math.floor(rand() * 5000);
    const depth = 2000 + Math.floor(rand() * 4000);
    const cutWidth = 200 + Math.floor(rand() * (width / 2));
    const cutDepth = 200 + Math.floor(rand() * (depth / 2));
    const room = C.createPresetRoom('l', width, depth, { corner: ['tl', 'tr', 'bl', 'br'][i % 4], cutWidth, cutDepth });
    const vertex = room.points[i % room.points.length];
    const input = configuration(room, { originVertex: vertex.id, direction: { x: i % 2 ? 1 : -1, y: i % 3 ? 1 : -1 }, orientation: i % 2 ? 'horizontal' : 'vertical', boardSpec: i % 3 ? '915x1830' : '910x1820' });
    const layout = C.buildLayout(input);
    verifyCoverage(layout, width * depth - cutWidth * cutDepth);
    assert.deepEqual(plain(C.buildLayout(input)), plain(layout));
  }
});
