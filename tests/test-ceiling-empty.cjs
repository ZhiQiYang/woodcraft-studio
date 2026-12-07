'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const match = html.match(/<script\b[^>]*\bid=["']ceiling-core["'][^>]*>([\s\S]*?)<\/script>/i);
assert.ok(match, 'test the core included in the deployed HTML');
const sandbox = {};
vm.runInNewContext(match[1], sandbox, { filename: 'ceiling-core.js', timeout: 1000 });
const C = sandbox.CeilingLayoutCore;
const plain = value => JSON.parse(JSON.stringify(value));
const empty = (patch = {}) => ({ room: null, boardSpec: '915x1830', orientation: 'horizontal', ...patch });

test('清空是明確的空專案，保留板材偏好並移除舊起點與待選狀態', () => {
  const source = empty({
    boardSpec: '910x1820', orientation: 'vertical',
    origin: { x: 1800, y: 1200 }, direction: { x: -1, y: -1 },
    corner: 'br', originVertex: 'v3', originNeedsSelection: true
  });
  const before = JSON.stringify(source);
  const result = C.normalizeConfig(source);
  assert.deepEqual(plain(result), {
    room: null, boardSpec: '910x1820', orientation: 'vertical',
    origin: null, direction: { x: 1, y: 1 }, corner: null
  });
  assert.equal(JSON.stringify(source), before, 'normalization must not mutate the undo snapshot');
  assert.deepEqual(plain(C.normalizeConfig(result)), plain(result), 'empty project normalization is stable');
  assert.deepEqual(plain(C.normalizeConfig(empty())), {
    room: null, boardSpec: '915x1830', orientation: 'horizontal',
    origin: null, direction: { x: 1, y: 1 }, corner: null
  });
});

test('空專案沒有預設房間、板片或面積，兩種規格與方向仍提供正確原板尺寸', () => {
  const cases = [
    ['915x1830', 'horizontal', 1830, 915],
    ['915x1830', 'vertical', 915, 1830],
    ['910x1820', 'horizontal', 1820, 910],
    ['910x1820', 'vertical', 910, 1820]
  ];
  for (const [boardSpec, orientation, width, height] of cases) {
    const result = C.buildLayout(empty({ boardSpec, orientation }));
    assert.equal(result.config.room, null);
    assert.equal(result.config.origin, null);
    assert.deepEqual(plain(result.board), { width, height });
    assert.deepEqual(plain(result.pieces), []);
    assert.deepEqual(plain(result.region), []);
    assert.deepEqual(plain(result.stats), {
      total: 0, full: 0, cut: 0, area: 0, coveredArea: 0, cutGroups: [], gridCells: 0
    });
  }
});

test('只有明確 room:null 可作空專案，缺失或錯誤房間及板材設定仍被拒絕', () => {
  for (const boardSpec of [undefined, null, 0, '', 'constructor', '__proto__', '900x1800']) {
    assert.throws(() => C.normalizeConfig(empty({ boardSpec })), /板材規格/);
  }
  for (const orientation of [undefined, null, 0, '', 'diagonal']) {
    assert.throws(() => C.normalizeConfig(empty({ orientation })), /長邊方向/);
  }
  for (const room of [undefined, false, 0, '', [], {}, { width: 0, depth: 3000 }]) {
    assert.throws(() => C.normalizeConfig(empty({ room })), 'invalid geometry cannot become a blank project');
  }
  assert.throws(() => C.normalizeRoom(null), 'null is project state, not a geometric room');
});

test('空專案以 schema 2 保存並可重開，schema 1 與缺輪廓的非空新檔仍拒絕', () => {
  const config = C.normalizeConfig(empty({ boardSpec: '910x1820', orientation: 'vertical' }));
  const text = C.serializeProject(config);
  const data = JSON.parse(text);
  assert.equal(data.app, 'ceiling-layout');
  assert.equal(data.schemaVersion, 2);
  assert.deepEqual(Object.keys(data).sort(), ['app', 'config', 'schemaVersion']);
  assert.deepEqual(data.config, plain(config));
  const restored = C.parseProject(text);
  assert.deepEqual(plain(restored), plain(config));
  assert.deepEqual(plain(C.buildLayout(restored)), plain(C.buildLayout(config)));
  assert.throws(() => C.parseProject(JSON.stringify({ ...data, schemaVersion: 1 })), /新版專案格式/);
  for (const room of [undefined, false, 0, '', [], {}, { width: 4000, depth: 3000 }]) {
    assert.throws(() => C.parseProject(JSON.stringify({ ...data, config: { ...data.config, room } })), /缺少輪廓/);
  }
  for (const config of [undefined, null, false, [], {}]) {
    assert.throws(() => C.parseProject(JSON.stringify({ ...data, config })), /缺少輪廓/);
  }
});
