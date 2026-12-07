'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const source = html.match(/<script\b[^>]*\bid=["']ceiling-core["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(source, 'the delivered page includes its geometry core');
const context = {};
vm.runInNewContext(source[1], context, { filename: 'ceiling-core.js', timeout: 2000 });
const C = context.CeilingLayoutCore;
const plain = value => JSON.parse(JSON.stringify(value));
const stockChoices = ['915x1830', '910x1820'];
const orientations = ['horizontal', 'vertical'];

// This checks the actual cut perimeter, not the piece's bounding rectangle or
// the core's own containment helper. A board across a notch can share a grid
// cell with the anchor while being a different, disconnected component.
function touchesOrigin(piece, origin) {
  return piece.rings.some(ring => ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length];
    const cross = (b.x - a.x) * (origin.y - a.y) - (b.y - a.y) * (origin.x - a.x);
    return Math.abs(cross) < 1e-6 &&
      origin.x >= Math.min(a.x, b.x) - 1e-7 && origin.x <= Math.max(a.x, b.x) + 1e-7 &&
      origin.y >= Math.min(a.y, b.y) - 1e-7 && origin.y <= Math.max(a.y, b.y) + 1e-7;
  }));
}

function ringArea(ring) {
  return Math.abs(ring.reduce((sum, p, i) => {
    const next = ring[(i + 1) % ring.length];
    return sum + p.x * next.y - next.x * p.y;
  }, 0)) / 2;
}

function verify(layout, expectedArea, label) {
  assert.ok(layout.pieces.length, label + ': there are installed pieces');
  assert.ok(touchesOrigin(layout.pieces[0], layout.config.origin), label + ': the first physical piece touches the selected start');
  let measuredArea = 0;
  for (const [i, piece] of layout.pieces.entries()) {
    assert.equal(piece.id, 'p' + (i + 1), label + ': piece IDs follow the displayed laying order');
    assert.equal(piece.index, i + 1);
    measuredArea += ringArea(piece.rings[0]) - piece.rings.slice(1).reduce((sum, ring) => sum + ringArea(ring), 0);
    for (const p of piece.rings.flat()) {
      assert.ok(p.x >= piece.sourceX - 1e-7 && p.x <= piece.sourceX + layout.board.width + 1e-7);
      assert.ok(p.y >= piece.sourceY - 1e-7 && p.y <= piece.sourceY + layout.board.height + 1e-7);
    }
  }
  assert.ok(Math.abs(measuredArea - expectedArea) < 1e-5, label + ': unchanged cut geometry covers the required area');
  assert.ok(Math.abs(layout.stats.area - expectedArea) < 1e-5);
  assert.ok(Math.abs(layout.stats.coveredArea - expectedArea) < 1e-5);
  assert.equal(layout.stats.total, layout.pieces.length);
  assert.equal(layout.stats.full + layout.stats.cut, layout.stats.total);
  const grouped = [];
  for (const group of layout.stats.cutGroups) {
    assert.equal(group.count, group.pieceIds.length);
    assert.equal(group.samplePieceId, group.pieceIds[0], label + ': the cut-list button names its displayed first example');
    for (const id of group.pieceIds) {
      const piece = layout.pieces.find(p => p.id === id);
      assert.ok(piece && !piece.full);
      assert.equal(piece.shapeKey, group.shapeKey);
      grouped.push(id);
    }
  }
  assert.equal(new Set(grouped).size, layout.stats.cut);
  assert.equal(grouped.length, layout.stats.cut);
}

test('每個 L／U／斜角房型的起鋪轉角，首片都真正接觸起點；兩種原板與方向共 348 組', () => {
  const cases = [];
  for (const side of ['top', 'right', 'bottom', 'left']) {
    cases.push({ room: C.createPresetRoom('u', 4000, 4000, { side, start: 1000, cutWidth: 2000, cutDepth: 3000 }), area: 10000000 });
  }
  for (const corner of ['tl', 'tr', 'bl', 'br']) for (const type of ['l', 'angled']) {
    cases.push({ room: C.createPresetRoom(type, 4000, 3000, { corner, cutWidth: 2300, cutDepth: 2200 }), area: 12000000 - 2300 * 2200 / (type === 'angled' ? 2 : 1) });
  }
  cases.push({ room: C.createPresetRoom('u', 1500, 1500, { side: 'top', start: 500, cutWidth: 500, cutDepth: 1000 }), area: 1750000 });
  // The narrow tip has no material on either 45-degree diagonal. Starting
  // there must work without relying on four diagonal point probes.
  cases.push({ room: C.createRoom([{ x: 0, y: 100 }, { x: 4000, y: 0 }, { x: 4000, y: 200 }]), area: 400000 });
  let count = 0;
  for (const { room, area } of cases) for (const origin of room.points) {
    const direction = { x: origin.x >= room.width / 2 ? -1 : 1, y: origin.y >= room.depth / 2 ? -1 : 1 };
    for (const boardSpec of stockChoices) for (const orientation of orientations) {
      const config = { room, origin, direction, corner: null, originVertex: origin.id, boardSpec, orientation };
      const layout = C.buildLayout(config);
      verify(layout, area, `${JSON.stringify(room.preset || 'triangle')} ${origin.id} ${boardSpec} ${orientation}`);
      assert.deepEqual(plain(C.parseProject(C.serializeProject(config))), plain(layout.config), 'the same start and geometry survive project export/import');
      count++;
    }
  }
  assert.equal(count, 348);
});

test('同一原板格跨過 U 形缺口而分成兩片時，從實際接觸起點的那一片開始', () => {
  const room = C.createPresetRoom('u', 1500, 1500, { side: 'top', start: 500, cutWidth: 500, cutDepth: 1000 });
  const layout = C.buildLayout({ room, origin: { x: 1500, y: 0 }, direction: { x: -1, y: 1 }, corner: null, boardSpec: '915x1830', orientation: 'horizontal' });
  verify(layout, 1750000, 'two disconnected pieces from the first source cell');
  const first = layout.pieces[0];
  assert.equal(first.x, 1000, 'starting from the right corner lays the right leg first');
  assert.equal(first.y, 0);
  assert.equal(first.width, 500);
  assert.equal(first.height, 915);
  const sibling = layout.pieces.find(piece => piece.sourceCellId === first.sourceCellId && piece.id !== first.id);
  assert.ok(sibling, 'the other physical piece still retains its shared stock grid identity');
  assert.equal(sibling.x, 0);
  assert.equal(sibling.y, 0);
  const group = layout.stats.cutGroups.find(g => g.pieceIds.includes(first.id));
  assert.equal(group.samplePieceId, first.id, 'the cut-list preview stays tied to the renumbered first piece');
});

test('不鋪區域的邊界與任意位置起鋪，四個優先方向皆由接觸起點的實體板片開始', () => {
  const room = C.addHole(C.createPresetRoom('rectangle', 4000, 4000), { id: 'opening', x: 1000, y: 0, width: 2000, depth: 3000 });
  const origins = [{ x: 1000, y: 0 }, { x: 1000, y: 3000 }, { x: 3000, y: 3000 }, { x: 3000, y: 0 }, { x: 1730.3, y: 3560.7 }];
  let count = 0;
  for (const origin of origins) for (const x of [-1, 1]) for (const y of [-1, 1]) {
    for (const boardSpec of stockChoices) for (const orientation of orientations) {
      const layout = C.buildLayout({ room, origin, direction: { x, y }, corner: null, boardSpec, orientation });
      verify(layout, 10000000, `hole boundary ${JSON.stringify(origin)} ${x},${y} ${boardSpec} ${orientation}`);
      count++;
    }
  }
  assert.equal(count, 80);
});

test('舊長方形與同尺寸輪廓長方形的四角起鋪順序保持一致', () => {
  for (const corner of ['tl', 'tr', 'bl', 'br']) for (const boardSpec of stockChoices) for (const orientation of orientations) {
    const config = { room: { width: 4000, depth: 3000 }, corner, boardSpec, orientation };
    const oldLayout = C.buildLayout(config);
    const polygonLayout = C.buildLayout({ ...config, room: C.createPresetRoom('rectangle', 4000, 3000) });
    assert.deepEqual(plain(polygonLayout.pieces), plain(oldLayout.pieces), 'existing rectangular geometry and complete piece order do not change');
  }
});
