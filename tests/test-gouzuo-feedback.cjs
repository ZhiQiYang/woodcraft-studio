'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const source = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).find(s => s.includes('  function status(message'));

function shippedFunction(name) {
  const found = new RegExp('^  function ' + name + '\\(', 'm').exec(source);
  if (!found) return '';
  let end = source.indexOf('\n', found.index);
  while (end >= 0) {
    const candidate = source.slice(found.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; }
    catch (_) { end = source.indexOf('\n', end + 1); }
  }
  throw Error('Cannot read shipped function: ' + name);
}

function fixture(mode = 'section') {
  const nodes = new Map(), scheduled = [], updates = [];
  for (const id of ['status', 'operationFeedback', 'operationFeedbackText', 'workspace', 'app', 'canvasPane', 'elevationPane', 'genCanvasArea']) {
    const classes = new Set(), attributes = new Map();
    let content = '';
    nodes.set('#' + id, {
      id, hidden: id === 'operationFeedback' || id === 'elevationPane', scrollTop: 0, scrollLeft: 0, dataset: {}, style: {},
      get textContent() { return content; },
      set textContent(value) { content = String(value); updates.push({ id, value: content }); },
      classList: { contains: value => classes.has(value), toggle(value, on) { if (on) classes.add(value); else classes.delete(value); } },
      setAttribute: (key, value) => attributes.set(key, String(value)),
      getAttribute: key => attributes.get(key),
      getBoundingClientRect() { throw Error('Feedback must not inspect or reposition a canvas.'); },
    });
  }
  const state = {
    $: key => nodes.get(key), window: { innerWidth: 390 },
    sectionEdit: { placement: mode === 'placement' ? {} : null, paletteDrag: null }, prefs: { collapsed: true },
    generationActive: mode === 'generation', elevationActive: mode === 'elevation',
    mobilePlacementViewport: () => true, syncMobilePlacementBar() {}, performance: { now: () => 0 },
    requestAnimationFrame: callback => scheduled.push({ kind: 'frame', callback }),
    setTimeout: (callback, delay) => scheduled.push({ kind: 'timeout', callback, delay }), clearTimeout() {},
  };
  vm.createContext(state);
  vm.runInContext('let operationFeedbackTimer = 0;\n' + ['operationFeedbackSurface', 'positionOperationFeedback', 'hideOperationFeedback', 'shouldSurfaceOperationFeedback', 'showOperationFeedback', 'status'].map(shippedFunction).join('\n'), state);
  return { state, nodes, scheduled, updates, emit: (message, error = false) => state.status(message, error) };
}

test('undo confirmation uses only the footer and schedules no floating notification or expiry', () => {
  const f = fixture();
  const message = '已復原：新增兩點標註；標註工具保留，請選第一點';
  f.emit(message);
  assert.equal(f.nodes.get('#status').textContent, message);
  assert.equal(f.nodes.get('#operationFeedback').hidden, true, 'the drawing must not receive an overlay');
  assert.equal(f.scheduled.length, 0, 'feedback cannot schedule geometry work or timed layout changes');
  assert.deepEqual(f.updates.map(x => x.id), ['status']);
});

test('operation errors retain their exact text and accessible announcement in every workspace', () => {
  for (const mode of ['section', 'selection', 'placement', 'elevation', 'generation', 'rc-edit']) {
    const f = fixture(mode), message = '材料與 RC 牆重疊；請調整位置，材料保持原位。';
    f.emit(message, true);
    const node = f.nodes.get('#status');
    assert.equal(node.textContent, message, mode + ': placement error ownership must keep exact text');
    assert.equal(node.classList.contains('error-status'), true, mode);
    assert.equal(node.getAttribute('role'), 'alert', mode);
    assert.equal(node.getAttribute('aria-live'), 'assertive', mode);
    assert.equal(f.nodes.get('#operationFeedback').hidden, true, mode);
    assert.equal(f.scheduled.length, 0, mode + ': error must persist without an expiry');
    f.emit('已確認位置');
    assert.equal(node.getAttribute('role'), 'status', mode);
    assert.equal(node.getAttribute('aria-live'), 'polite', mode);
    assert.equal(node.classList.contains('error-status'), false, mode);
  }
});

test('repeated feedback preserves reading position; a new message starts at its beginning', () => {
  const f = fixture(), node = f.nodes.get('#status');
  f.emit('材料位置無效，請先修正。', true);
  node.scrollTop = 24;
  const updates = f.updates.length;
  f.emit('材料位置無效，請先修正。', true);
  assert.equal(f.updates.length, updates, 'identical feedback must not be reannounced');
  assert.equal(node.scrollTop, 24);
  f.emit('已套用修正，可繼續放置。');
  assert.equal(node.scrollTop, 0);
});

test('reading keys in the status area keep native scrolling instead of moving materials', () => {
  const calls = [];
  const state = {
    handleMaterialResizeKeyboard() { calls.push('resize'); return false; },
    shortcutContext: () => ({}), shortcutCommands: [],
    shortcutController: { keydown() { calls.push('shortcut'); return null; } },
  };
  vm.createContext(state);
  vm.runInContext(shippedFunction('handleShortcutKeyDown'), state);
  const statusTarget = { closest: selector => selector === '#status' ? {} : null };
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar']) {
    state.handleShortcutKeyDown({ key, target: statusTarget, preventDefault() { assert.fail('native reading must remain available'); } });
    assert.deepEqual(calls, [], key + ': reading must not enter material or canvas shortcuts');
  }
  state.handleShortcutKeyDown({ key: 'ArrowDown', target: { closest: () => null } });
  assert.deepEqual(calls, ['resize', 'shortcut'], 'drawing shortcuts remain available outside the status area');
  calls.length = 0;
  state.handleShortcutKeyDown({ key: 'Escape', target: statusTarget });
  assert.deepEqual(calls, ['resize', 'shortcut'], 'unrelated commands keep their existing precedence');
});

test('changing a board section direction reports success once without a second temporary message', () => {
  const messages = [], placement = { draft: { w: 915, h: 17, zLength: 1830 } };
  let synced = 0;
  const state = {
    sectionEdit: { placement }, flushMaterialPlacementForm: () => true,
    document: { activeElement: null }, runGuiCommandSync: () => true,
    sectionEditor: { sectionDirectionInfo: () => ({ available: true }) },
    showNumber: String, performance: { now: () => 100 },
    syncMobilePlacementBar() { synced++; }, status: (text, error = false) => messages.push({ text, error }),
  };
  vm.createContext(state);
  vm.runInContext(shippedFunction('setPlacementSectionDirection'), state);
  assert.equal(state.setPlacementSectionDirection('width'), true);
  assert.equal(placement.mobileFeedback, undefined, 'the placement head must keep placement information, without duplicate success feedback');
  assert.equal(synced, 1);
  assert.deepEqual(messages, [{ text: '剖面 915 × 17 mm · 另一邊 1830 mm · 板厚不變；確認位置後放置。', error: false }]);
});

test('the sole global status is outside the drawing and no tool state hides its fixed reading area', () => {
  const footer = html.indexOf('<footer class="statusbar">'), status = html.indexOf('<div id="status"');
  assert(footer > html.indexOf('</main>') && status > footer && status < html.indexOf('</footer>', footer));
  assert.equal((html.match(/id="operationFeedback"/g) || []).length, 0, 'remove the drawing overlay itself');
  const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (match[1].split(',').some(selector => /#status\b/.test(selector))) {
      assert(!/display\s*:\s*none\b/.test(match[2]), 'a tool state still hides the global message: ' + match[1]);
    }
  }
  const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m => m[1].trim() === '#status')[2];
  for (const property of ['height', 'min-height', 'max-height']) assert(new RegExp('(?:^|[;\\s])' + property + '\\s*:').test(rule));
  assert.match(rule, /overflow-y\s*:\s*auto/);
  assert.match(rule, /white-space\s*:\s*normal/);
});
