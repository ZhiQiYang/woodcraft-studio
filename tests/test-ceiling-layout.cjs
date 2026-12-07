'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

// Extract the core that actually ships inside the offline-capable app.
const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const match = html.match(/<script\b[^>]*\bid=["']ceiling-core["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(match, 'the deployed page includes its ceiling-core script');
const sandbox = {};
vm.runInNewContext(match[1], sandbox, { filename: 'ceiling-core.js', timeout: 1000 });
const C = sandbox.CeilingLayoutCore;
const plain = value => JSON.parse(JSON.stringify(value));
const base = (patch = {}) => ({
  room: { width: 4000, depth: 3000 },
  boardSpec: '915x1830',
  orientation: 'horizontal',
  origin: { x: 0, y: 0 },
  direction: { x: 1, y: 1 },
  corner: null,
  ...patch
});
const tenth = value => Math.round(value * 10);

function assertCoverage(layout) {
  const width = tenth(layout.config.room.width);
  const depth = tenth(layout.config.room.depth);
  const boardWidth = tenth(layout.board.width);
  const boardHeight = tenth(layout.board.height);
  const rects = layout.pieces.map(p => ({
    x: tenth(p.x), y: tenth(p.y), width: tenth(p.width), height: tenth(p.height)
  }));
  let area = 0;
  rects.forEach((r, index) => {
    assert.ok(r.width > 0 && r.height > 0, 'no zero or negative boundary pieces');
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= width && r.y + r.height <= depth, 'piece stays inside the room');
    assert.ok(r.width <= boardWidth && r.height <= boardHeight, 'piece fits its selected stock orientation');
    assert.equal(layout.pieces[index].full, r.width === boardWidth && r.height === boardHeight);
    assert.equal(layout.pieces[index].area, r.width * r.height / 100);
    assert.equal(layout.pieces[index].index, index + 1);
    assert.equal(layout.pieces[index].id, 'p' + (index + 1));
    area += r.width * r.height;
  });
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], b = rects[j];
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      assert.ok(overlapX <= 0 || overlapY <= 0, 'different pieces never overlap');
    }
  }
  assert.equal(area, width * depth, 'non-overlapping pieces exactly cover the room');
  assert.equal(layout.stats.coveredArea, width * depth / 100);
  assert.equal(layout.stats.area, width * depth / 100);
  assert.equal(layout.stats.total, layout.pieces.length);
  assert.equal(layout.stats.full, layout.pieces.filter(p => p.full).length);
  assert.equal(layout.stats.cut, layout.pieces.filter(p => !p.full).length);
  assert.equal(layout.stats.full + layout.stats.cut, layout.stats.total);
  const groupedIds = layout.stats.cutGroups.flatMap(group => {
    assert.equal(group.count, group.pieceIds.length);
    for (const id of group.pieceIds) {
      const piece = layout.pieces.find(p => p.id === id);
      assert.ok(piece && !piece.full);
      assert.equal(piece.width, group.width);
      assert.equal(piece.height, group.height);
    }
    return group.pieceIds;
  });
  assert.equal(new Set(groupedIds).size, layout.stats.cut);
  assert.equal(groupedIds.length, layout.stats.cut);
}

test('整除房間沒有假裁切，旋轉後正確區分鋪設片數與完整板片', () => {
  const room = { width: 3660, depth: 2745 };
  const horizontal = C.buildLayout(base({ room }));
  assertCoverage(horizontal);
  assert.equal(horizontal.stats.total, 6);
  assert.equal(horizontal.stats.full, 6);
  assert.equal(horizontal.stats.cut, 0);
  assert.equal(horizontal.stats.area, 10046700);
  const vertical = C.buildLayout(base({ room, orientation: 'vertical' }));
  assertCoverage(vertical);
  assert.equal(vertical.stats.total, 8);
  assert.equal(vertical.stats.full, 4);
  assert.deepEqual(plain(vertical.stats.cutGroups), [{
    width: 915, height: 915, count: 4, pieceIds: ['p2', 'p4', 'p6', 'p8']
  }]);
  assert.equal(Object.hasOwn(vertical.stats, 'purchaseSheets'), false, 'cut pieces are not advertised as stock consumption');
});

test('非整除房間的邊緣尺寸與完整片數可手算核對', () => {
  const layout = C.buildLayout(base());
  assertCoverage(layout);
  assert.equal(layout.stats.total, 12);
  assert.equal(layout.stats.full, 6);
  assert.equal(layout.stats.cut, 6);
  assert.deepEqual(plain(layout.stats.cutGroups.map(({ width, height, count }) => ({ width, height, count }))), [
    { width: 340, height: 915, count: 3 },
    { width: 1830, height: 255, count: 2 },
    { width: 340, height: 255, count: 1 }
  ]);
  const other = C.buildLayout(base({ room: { width: 3600, depth: 2700 } }));
  assertCoverage(other);
  assert.equal(other.stats.total, 6);
  assert.equal(other.stats.full, 2);
  assert.equal(other.pieces.at(-1).width, 1770);
  assert.equal(other.pieces.at(-1).height, 870);
});

test('四角均朝內起鋪，裁切側隨角點鏡射且順序先沿長邊', () => {
  for (const orientation of ['horizontal', 'vertical']) {
    for (const corner of ['tl', 'tr', 'bl', 'br']) {
      const layout = C.buildLayout(base({ corner, orientation }));
      assertCoverage(layout);
      const right = corner.endsWith('r');
      const bottom = corner.startsWith('b');
      const first = layout.pieces[0];
      assert.equal(first.x, right ? 4000 - layout.board.width : 0);
      assert.equal(first.y, bottom ? 3000 - layout.board.height : 0);
      assert.equal(first.full, true);
      const next = layout.pieces[1];
      if (orientation === 'horizontal') {
        assert.equal(next.y, first.y);
        assert.equal(next.x, first.x + (right ? -1 : 1) * layout.board.width);
      } else {
        assert.equal(next.x, first.x);
        // For a partial second piece, compare the touching edge to its predecessor.
        assert.equal(bottom ? next.y + next.height : next.y, bottom ? first.y : first.y + first.height);
      }
      const opposite = layout.pieces.at(-1);
      assert.equal(right ? opposite.x : opposite.x + opposite.width, right ? 0 : 4000);
      assert.equal(bottom ? opposite.y : opposite.y + opposite.height, bottom ? 0 : 3000);
    }
  }
});

test('內部起點四個優先象限皆補齊起點前後，不漏房間任何一側', () => {
  for (const orientation of ['horizontal', 'vertical']) {
    for (const dx of [1, -1]) for (const dy of [1, -1]) {
      const layout = C.buildLayout(base({ orientation, origin: { x: 2200.3, y: 1800.7 }, direction: { x: dx, y: dy } }));
      assertCoverage(layout);
      const first = layout.pieces[0];
      assert.equal(dx === 1 ? first.x : first.x + first.width, 2200.3);
      assert.equal(dy === 1 ? first.y : first.y + first.height, 1800.7);
      assert.ok(layout.pieces.some(p => p.x === 0));
      assert.ok(layout.pieces.some(p => p.y === 0));
      assert.ok(layout.pieces.some(p => tenth(p.x) + tenth(p.width) === 40000));
      assert.ok(layout.pieces.some(p => tenth(p.y) + tenth(p.height) === 30000));
    }
  }
});

test('邊界起點與朝外優先方向不會產生零尺寸板片', () => {
  for (const origin of [{ x: 0, y: 0 }, { x: 3660, y: 2745 }, { x: 3660, y: 0 }, { x: 0, y: 2745 }, { x: 1830, y: 0 }]) {
    for (const x of [-1, 1]) for (const y of [-1, 1]) {
      const layout = C.buildLayout(base({ room: { width: 3660, depth: 2745 }, origin, direction: { x, y } }));
      assertCoverage(layout);
      assert.equal(layout.stats.total, 6);
    }
  }
});

test('窄到 0.1 mm 的餘條保留且精確覆蓋，小於原板的房間只裁一片', () => {
  const tiny = C.buildLayout(base({ room: { width: 3660.1, depth: 2745 } }));
  assertCoverage(tiny);
  assert.equal(tiny.stats.total, 9);
  assert.equal(tiny.stats.full, 6);
  assert.equal(tiny.pieces.filter(p => p.width === 0.1).length, 3);
  const small = C.buildLayout(base({ room: { width: 1829, depth: 914 } }));
  assertCoverage(small);
  assert.equal(small.stats.total, 1);
  assert.equal(small.pieces[0].width, 1829);
  assert.equal(small.pieces[0].height, 914);
});

test('整間切換板材規格後重新計算尺寸與完整片判斷', () => {
  const input = base({ room: { width: 1820, depth: 1820 }, boardSpec: '910x1820' });
  const a = C.buildLayout(input);
  assertCoverage(a);
  assert.equal(a.stats.total, 2);
  assert.equal(a.stats.full, 2);
  const b = C.buildLayout({ ...input, boardSpec: '915x1830' });
  assertCoverage(b);
  assert.equal(b.stats.total, 2);
  assert.equal(b.stats.full, 0);
  assert.deepEqual(plain(b.pieces.map(p => [p.width, p.height])), [[1820, 915], [1820, 905]]);
  assert.equal(input.boardSpec, '910x1820', 'calculating a different specification does not mutate the original config');
});

test('裁切清單保留平面 X／Y 方向，不把旋轉後同尺寸的裁切件合併', () => {
  const layout = C.buildLayout(base({ room: { width: 3245, depth: 2330 }, origin: { x: 500, y: 500 } }));
  assertCoverage(layout);
  const narrow = layout.stats.cutGroups.find(g => g.width === 500 && g.height === 915);
  const wide = layout.stats.cutGroups.find(g => g.width === 915 && g.height === 500);
  assert.ok(narrow && wide, 'both plan orientations remain separate groups');
  assert.equal(narrow.count, 2);
  assert.equal(wide.count, 1);
  const topLeft = layout.pieces.find(p => p.x === 0 && p.y === 0);
  assert.equal(topLeft.sourceX, -1330);
  assert.equal(topLeft.sourceY, -415);
  assert.equal(topLeft.width, 500);
  assert.equal(topLeft.height, 500);
});

test('角點隨房間尺寸改變，任意點越界則拒絕，不偷偷移動起點', () => {
  const old = C.normalizeConfig(base({ corner: 'br' }));
  const changed = C.normalizeConfig({ ...old, room: { width: 2100.3, depth: 1999.9 } });
  assert.deepEqual(plain(changed.origin), { x: 2100.3, y: 1999.9 });
  assert.deepEqual(plain(changed.direction), { x: -1, y: -1 });
  assert.deepEqual(plain(old.origin), { x: 4000, y: 3000 });
  assert.throws(() => C.normalizeConfig({ ...old, corner: null, room: { width: 2100, depth: 1999 } }), /起鋪位置/);
});

test('尺寸、規格、方向與座標非法時嚴格拒絕，不把字串與空值當數字', () => {
  for (const width of [0, 99.9, 30000.1, -5, NaN, Infinity, '4000', null, 4000.01]) {
    assert.throws(() => C.normalizeConfig(base({ room: { width, depth: 3000 } })));
  }
  for (const patch of [
    { boardSpec: 'constructor' }, { boardSpec: '__proto__' }, { boardSpec: '900x1800' },
    { orientation: 'diagonal' }, { corner: 'constructor' }, { corner: 0 },
    { origin: { x: -0.1, y: 0 } }, { origin: { x: 4000.1, y: 0 } },
    { origin: { x: 0, y: 3000.01 } }, { origin: { x: '0', y: 0 } },
    { direction: { x: 0, y: 1 } }, { direction: { x: 1, y: '1' } },
    { room: [] }, { origin: null }, { direction: null }
  ]) assert.throws(() => C.normalizeConfig(base(patch)));
});

test('專案格式往返保留幾何、起點和順序，輸出只保存來源設定', () => {
  const config = base({ room: { width: 4178.6, depth: 3020.7 }, boardSpec: '910x1820', orientation: 'vertical', origin: { x: 400.4, y: 670.2 }, direction: { x: -1, y: 1 } });
  const before = JSON.stringify(config);
  const text = C.serializeProject(config);
  const envelope = JSON.parse(text);
  assert.equal(envelope.app, 'ceiling-layout');
  assert.equal(envelope.schemaVersion, 1);
  assert.deepEqual(Object.keys(envelope).sort(), ['app', 'config', 'schemaVersion']);
  const restored = C.parseProject(text);
  assert.deepEqual(plain(restored), config);
  assert.deepEqual(plain(C.buildLayout(restored)), plain(C.buildLayout(config)));
  assert.equal(JSON.stringify(config), before);
  const corner = C.normalizeConfig(base({ corner: 'tr' }));
  assert.deepEqual(plain(C.parseProject(C.serializeProject(corner))), plain(corner));
});

test('匯入拒絕其他工具、未知版本、損壞或非法設定', () => {
  const valid = { app: 'ceiling-layout', schemaVersion: 1, config: base() };
  for (const text of [
    '', '{', 'null', '[]', JSON.stringify({ ...valid, app: 'room-space' }),
    JSON.stringify({ ...valid, schemaVersion: 2 }), JSON.stringify({ ...valid, schemaVersion: '1' }),
    JSON.stringify({ ...valid, config: base({ room: { width: -4000, depth: 3000 } }) }),
    JSON.stringify({ ...valid, config: base({ origin: { x: 5000, y: 0 } }) }),
    ' '.repeat(100001)
  ]) assert.throws(() => C.parseProject(text));
  assert.throws(() => C.parseProject(valid), /JSON 文字/);
});

test('同一網格移動一個原板週期後幾何相同，且跨規格隨機案例均完整覆蓋', () => {
  function geometry(layout) {
    return layout.pieces.map(p => [p.x, p.y, p.width, p.height]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  const first = C.buildLayout(base({ origin: { x: 200, y: 100 } }));
  const shifted = C.buildLayout(base({ origin: { x: 2030, y: 1015 } }));
  assert.deepEqual(plain(geometry(first)), plain(geometry(shifted)));
  let seed = 20261207;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 48; i++) {
    const widthUnits = 1000 + Math.floor(random() * 89000);
    const depthUnits = 1000 + Math.floor(random() * 89000);
    const config = base({
      room: { width: widthUnits / 10, depth: depthUnits / 10 },
      boardSpec: i % 2 ? '915x1830' : '910x1820',
      orientation: i % 3 ? 'horizontal' : 'vertical',
      origin: { x: Math.floor(random() * (widthUnits + 1)) / 10, y: Math.floor(random() * (depthUnits + 1)) / 10 },
      direction: { x: i % 2 ? -1 : 1, y: i % 4 > 1 ? -1 : 1 }
    });
    assertCoverage(C.buildLayout(config));
  }
});

test('最大房間仍在有限板片量內並完整覆蓋，小數角點不產生多餘細片', () => {
  const max = C.buildLayout(base({ room: { width: 30000, depth: 30000 }, boardSpec: '910x1820', origin: { x: 15000.1, y: 15000.1 } }));
  assert.ok(max.stats.total < 700, 'room limits also bound mobile rendering work');
  assertCoverage(max);
  const decimal = C.buildLayout(base({ room: { width: 3660.3, depth: 2745.7 }, corner: 'br' }));
  assertCoverage(decimal);
  assert.equal(decimal.stats.total, 12);
  assert.equal(decimal.stats.full, 6);
  assert.equal(decimal.pieces.filter(p => p.width === 0.3).length, 4);
  assert.equal(decimal.pieces.filter(p => p.height === 0.7).length, 3);
});
