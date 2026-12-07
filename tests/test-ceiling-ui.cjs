'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const scripts = ['ceiling-core', 'ceiling-piece-detail', 'ceiling-app', 'ceiling-editor'].map(id => {
  const match = html.match(new RegExp('<script\\b[^>]*\\bid=["\']' + id + '["\'][^>]*>([\\s\\S]*?)<\\/script>', 'i'));
  assert.ok(match, 'shipped script exists: ' + id);
  return new vm.Script(match[1], { filename: id + '.js' });
});

// Run the shipped UI and its actual event registrations. The fixture supplies
// browser I/O seams only: DOM nodes, hit testing, pointer capture, and timers.
function fixture({ failSave = false, stored = null, fixedNow = null } = {}) {
  let hit = null;
  let serial = 0;
  const frames = new Map();
  const timers = new Map();
  const writes = [];
  const downloads = [];
  const nodes = new Map();
  const dataNodes = [];
  class Element {
    constructor(id = '', dataset = {}) {
      this.id = id; this.dataset = dataset; this.listeners = new Map(); this.attributes = new Map();
      // Browser form properties coerce assignments to strings; keeping raw
      // numbers here would conceal .trim() and value comparisons in UI flows.
      for (const property of ['value', 'max', 'textContent']) {
        let text = '';
        Object.defineProperty(this, property, { get: () => text, set: value => { text = String(value); } });
      }
      this.textContent = ''; this.value = ''; this.innerHTML = ''; this.hidden = false;
      this.disabled = false; this.parent = null; this.captured = new Set();
      this.tagName = 'DIV'; this.checked = false;
      this.style = { setProperty(name, value) { this[name] = String(value); }, removeProperty(name) { delete this[name]; } };
      const classes = new Set();
      this.classList = {
        add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value),
        toggle(value, enabled) { if (enabled) classes.add(value); else classes.delete(value); }
      };
    }
    addEventListener(name, callback) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(callback); }
    emit(name, patch = {}) {
      if (name === 'lostpointercapture') this.captured.delete(patch.pointerId);
      const event = { type: name, target: this, preventDefault() {}, ...patch };
      return (this.listeners.get(name) || []).map(fn => fn(event));
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    removeAttribute(name) { this.attributes.delete(name); }
    getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 360, right: 390, bottom: 360 }; }
    contains(node) { return node === this || node?.parent === this; }
    closest(selector) {
      const key = /^\[data-([a-z-]+)\]$/.exec(selector)?.[1]?.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      return key && Object.hasOwn(this.dataset, key) ? this : this.parent?.closest(selector) ?? null;
    }
    querySelector() { return null; }
    scrollIntoView() {}
    focus() { document.activeElement = this; }
    select() { this.selectionStart = 0; this.selectionEnd = this.value.length; }
    append(node) { node.parent = this; }
    remove() { this.parent = null; }
    click() { return this.emit('click'); }
    setPointerCapture(id) { this.captured.add(id); }
    hasPointerCapture(id) { return this.captured.has(id); }
    releasePointerCapture(id) { if (this.captured.has(id)) this.emit('lostpointercapture', { pointerId: id }); }
  }
  for (const match of html.slice(0, html.indexOf('<script')).matchAll(/\bid="([^"]+)"/g)) nodes.set(match[1], new Element(match[1]));
  // Preserve native form defaults (especially select options and checked
  // boxes), rather than teaching the fixture a second set of UI defaults.
  const markup = html.slice(0, html.indexOf('<script'));
  for (const match of markup.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
    const node = nodes.get(match[3]); if (!node) continue;
    node.tagName = match[1].toUpperCase();
    node.checked = /(?:^|\s)checked(?:\s|=|$)/.test(match[2]);
    node.hidden = /(?:^|\s)hidden(?:\s|=|$)/.test(match[2]);
    node.disabled = /(?:^|\s)disabled(?:\s|=|$)/.test(match[2]);
    const value = /(?:^|\s)value="([^"]*)"/.exec(match[2]);
    if (value) node.value = value[1];
  }
  for (const match of markup.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)) {
    const options = [...match[2].matchAll(/<option\b([^>]*)>/g)];
    const selected = options.find(option => /(?:^|\s)selected(?:\s|=|$)/.test(option[1])) || options[0];
    if (selected) nodes.get(match[1]).value = /\bvalue="([^"]*)"/.exec(selected[1])?.[1] ?? '';
  }
  for (const [type, values, container] of [
    ['spec', ['915x1830', '910x1820'], 'spec-choices'],
    ['orientation', ['horizontal', 'vertical'], 'orientation-choices'],
    ['corner', ['tl', 'tr', 'bl', 'br'], 'corner-choices'],
    ['editorKind', ['preset', 'edge', 'vertex', 'hole'], 'editor-kind-choices'],
    ['roomShape', ['rectangle', 'l', 'u', 'custom'], 'preset-choices'],
    ['edgeMode', ['length', 'offset', 'split'], 'edge-modes']
  ]) for (const value of values) {
    const attribute = type.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
    assert.ok(markup.includes(`data-${attribute}="${value}"`), 'the fixture choice exists in the actual HTML');
    const node = new Element('', { [type]: value }); node.parent = nodes.get(container); dataNodes.push(node);
  }
  const document = new Element('document');
  document.getElementById = id => { assert.ok(nodes.has(id), 'real UI node: ' + id); return nodes.get(id); };
  document.querySelectorAll = selector => dataNodes.filter(node => node.closest(selector) === node);
  document.elementFromPoint = () => hit;
  document.createElement = () => new Element();
  document.body = new Element('body');
  document.documentElement = new Element('html');
  document.activeElement = document.body;
  document.hidden = false;
  const windowEvents = new Element('window');
  const context = {
    document, Intl, console, Blob, innerWidth: 390, innerHeight: 844,
    localStorage: {
      getItem: () => stored,
      setItem(key, text) { if (failSave) throw new Error('quota exceeded'); writes.push({ key, text }); stored = text; }
    },
    requestAnimationFrame(fn) { const id = ++serial; frames.set(id, fn); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout(fn) { const id = ++serial; timers.set(id, fn); return id; },
    clearTimeout(id) { timers.delete(id); },
    ResizeObserver: class { observe() {} },
    addEventListener: windowEvents.addEventListener.bind(windowEvents),
    URL: { createObjectURL(blob) { downloads.push(blob); return 'blob:ceiling-test'; }, revokeObjectURL() {} }
  };
  if (fixedNow !== null) context.Date = class extends Date { static now() { return fixedNow; } };
  context.window = context;
  vm.createContext(context);
  scripts.forEach(script => script.runInContext(context));
  function flush() {
    let batches = 0;
    while (frames.size) {
      assert.ok(++batches < 10, 'drawing work settles');
      const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn());
    }
  }
  flush();
  const plan = nodes.get('plan');
  return {
    nodes, writes, timers, plan, flush, document, downloads,
    core: context.CeilingLayoutCore, ui: context.CeilingUI, editor: context.CeilingRoomEditor,
    config: () => stored ? JSON.parse(stored).config : null,
    input(id, value, event = 'input') { const node = nodes.get(id); node.value = value; node.emit(event); flush(); },
    click(id) { nodes.get(id).click(); flush(); },
    hit(dataset) { hit = new Element('', dataset); hit.parent = plan; return hit; },
    choice(container, key, value) {
      const target = dataNodes.find(node => node.dataset[key] === value);
      assert.ok(target); nodes.get(container).emit('click', { target }); flush();
    },
    pointer(type, id, x, y) { return plan.emit(type, { pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y }); },
    frameRect() {
      const match = plan.innerHTML.match(/<g clip-path="url\(#plan-clip\)"><rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"/);
      assert.ok(match, 'room outline is present');
      return { x: Number(match[1]) + 5, y: Number(match[2]) + 5, width: Number(match[3]) - 10, height: Number(match[4]) - 10 };
    }
  };
}

test('手機單次點角點只套用一次，接續的瀏覽器 click 不重複寫入', () => {
  const f = fixture(); f.hit({ planCorner: 'tr' });
  f.pointer('pointerdown', 1, 336, 74.25); f.pointer('pointerup', 1, 336, 74.25);
  f.plan.emit('click', { clientX: 336, clientY: 74.25 }); f.flush();
  assert.equal(f.writes.length, 1);
  assert.equal(f.config().corner, 'tr');
});

test('指定起點時拖曳或雙指操作不會意外提交起點', () => {
  const f = fixture(); f.hit({ piece: 'p1' }); f.nodes.get('pick-origin').click();
  f.pointer('pointerdown', 1, 150, 150); f.pointer('pointermove', 1, 170, 160);
  f.pointer('pointerup', 1, 170, 160); f.plan.emit('click', { clientX: 170, clientY: 160 });
  assert.equal(f.writes.length, 0);
  assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'true');
  f.pointer('pointerdown', 2, 150, 150); f.pointer('pointerdown', 3, 250, 150);
  f.pointer('pointermove', 3, 280, 170); f.pointer('pointerup', 2, 150, 150); f.pointer('pointerup', 3, 280, 170);
  f.plan.emit('click', { clientX: 280, clientY: 170 });
  assert.equal(f.writes.length, 0);
  assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'true');
});

test('雙指中一指失去 capture 後，剩餘手指抬起不得成為起點點擊', () => {
  const f = fixture(); f.hit({ piece: 'p1' }); f.nodes.get('pick-origin').click();
  f.pointer('pointerdown', 1, 150, 150); f.pointer('pointerdown', 2, 230, 150);
  f.plan.emit('lostpointercapture', { pointerId: 1 });
  f.pointer('pointerup', 2, 230, 150); f.plan.emit('click', { clientX: 230, clientY: 150 });
  assert.equal(f.writes.length, 0, 'a cancelled multi-touch sequence cannot edit geometry');
  assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'true');
});

test('雙指同時縮放與平移時，舊中點下的房間位置跟隨新中點', () => {
  const f = fixture(); const before = f.frameRect();
  f.pointer('pointerdown', 1, 150, 180); f.pointer('pointerdown', 2, 250, 180);
  f.pointer('pointermove', 2, 300, 210); f.flush();
  const after = f.frameRect(); const ratio = after.width / before.width;
  const expectedX = 225 + (before.x - 200) * ratio;
  const expectedY = 195 + (before.y - 180) * ratio;
  assert.ok(Math.abs(after.x - expectedX) < 1e-7, `room X drifts from pinch centre: ${after.x} vs ${expectedX}`);
  assert.ok(Math.abs(after.y - expectedY) < 1e-7, `room Y drifts from pinch centre: ${after.y} vs ${expectedY}`);
});

test('換板材後停止演示、清除舊片號與選起點模式，重新呈現完整排版', () => {
  const f = fixture();
  f.nodes.get('piece-select').emit('change', { target: { value: 'p3' } });
  f.nodes.get('play').click(); assert.equal(f.timers.size, 1);
  f.choice('spec-choices', 'spec', '910x1820');
  assert.equal(f.timers.size, 0);
  assert.equal(f.config().boardSpec, '910x1820');
  assert.equal(f.nodes.get('piece-select').value, '');
  assert.equal(f.nodes.get('progress').value, f.nodes.get('progress').max);
  assert.equal(f.nodes.get('coverage-text').textContent, '已鋪滿整間');
  f.nodes.get('pick-origin').click();
  f.choice('orientation-choices', 'orientation', 'vertical');
  assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'false');
});

test('尚未套用的空白或數字尺寸草稿，在換規格與方向後仍保留且不偷偷改房間', () => {
  for (const draft of ['', '4500.5']) {
    const f = fixture();
    const width = f.nodes.get('room-width');
    const caption = f.nodes.get('plan-caption').textContent;
    width.value = draft;
    f.choice('spec-choices', 'spec', '910x1820');
    assert.equal(width.value, draft, 'changing stock keeps the room field draft');
    assert.deepEqual(f.config().room, { width: 4000, depth: 3000 });
    assert.equal(f.nodes.get('plan-caption').textContent, caption);
    f.choice('orientation-choices', 'orientation', 'vertical');
    assert.equal(width.value, draft, 'changing orientation keeps the room field draft');
    assert.deepEqual(f.config().room, { width: 4000, depth: 3000 });
    assert.equal(f.nodes.get('plan-caption').textContent, caption);
    if (draft) {
      f.nodes.get('room-form').emit('submit'); f.flush();
      assert.equal(f.config().room.width, 4500.5, 'the retained draft still applies through the real form');
      assert.equal(width.value, '4500.5');
    }
  }
});

test('三指操作遭取消或失去 capture 後不誤點、不拋錯，下一次新點擊仍可操作', () => {
  for (const interruption of ['pointercancel', 'lostpointercapture']) {
    const f = fixture(); f.hit({ piece: 'p1' }); f.nodes.get('pick-origin').click();
    assert.doesNotThrow(() => {
      f.pointer('pointerdown', 1, 120, 150);
      f.pointer('pointerdown', 2, 220, 150);
      f.pointer('pointerdown', 3, 250, 190);
      if (interruption === 'pointercancel') f.pointer(interruption, 1, 120, 150);
      else f.plan.emit(interruption, { pointerId: 1 });
      f.pointer('pointerup', 2, 220, 150);
      f.pointer('pointerup', 3, 250, 190);
      f.plan.emit('click', { clientX: 250, clientY: 190 });
      f.flush();
    });
    assert.equal(f.writes.length, 0, interruption + ' must not turn remaining fingers into edits');
    assert.equal(f.plan.captured.size, 0, 'no pointer capture leaks after all fingers leave');
    assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'true');
    f.hit({ planCorner: 'br' });
    f.pointer('pointerdown', 4, 336, 285.75);
    f.pointer('pointerup', 4, 336, 285.75);
    f.plan.emit('click', { clientX: 336, clientY: 285.75 }); f.flush();
    assert.equal(f.writes.length, 1, 'a new intentional tap commits exactly once');
    assert.equal(f.config().corner, 'br');
  }
});

test('本機儲存失敗仍能計算及操作，並清楚標示未能自動保存', () => {
  const f = fixture({ failSave: true });
  assert.doesNotThrow(() => f.choice('spec-choices', 'spec', '910x1820'));
  assert.match(f.nodes.get('piece-select').innerHTML, /1,820/);
  assert.match(f.nodes.get('save-state').textContent, /無法自動保存/);
  assert.match(f.nodes.get('storage-note').textContent, /匯出專案/);
  assert.equal(f.nodes.get('coverage-text').textContent, '已鋪滿整間');
});

test('損壞的專案匯入不覆蓋目前房間或已保存設定，檔案欄位可再試', async () => {
  const f = fixture(); f.choice('corner-choices', 'corner', 'br');
  const before = f.writes.at(-1).text;
  const caption = f.nodes.get('plan-caption').textContent;
  const input = f.nodes.get('import-file'); input.files = [{ size: 12, text: async () => '{invalid-json' }]; input.value = 'broken.json';
  await Promise.all(input.emit('change')); f.flush();
  assert.equal(f.writes.length, 1);
  assert.equal(f.writes.at(-1).text, before);
  assert.equal(f.nodes.get('plan-caption').textContent, caption);
  assert.match(f.nodes.get('notice').textContent, /無法匯入/);
  assert.equal(input.value, '');
});

test('手機房型流程：L 形預覽、套用尺寸、復原重做、選角點後顯示真實鋪板', () => {
  const f = fixture();
  f.choice('preset-choices', 'roomShape', 'l');
  assert.equal(f.ui.getMode(), 'room');
  assert.equal(f.editor.getRenderState().preview.points.length, 6);
  assert.equal(f.writes.length, 0, 'a shape preview is not yet a saved room');
  f.click('editor-apply');
  assert.equal(f.config().room.preset.type, 'l');
  assert.equal(f.ui.getLayout().stats.area, 10920000);
  assert.equal(JSON.parse(f.writes.at(-1).text).schemaVersion, 2);
  f.input('shape-cut-width', '1500');
  f.click('editor-apply');
  assert.equal(f.ui.getLayout().stats.area, 10650000);
  f.click('undo-edit');
  assert.equal(f.config().room.preset.cutWidth, 1200);
  f.click('redo-edit');
  assert.equal(f.config().room.preset.cutWidth, 1500);
  f.click('room-next');
  assert.equal(f.ui.getMode(), 'origin');
  const vertex = f.config().room.points.find(p => p.x === 2500 && p.y === 0);
  f.input('origin-vertex-select', vertex.id, 'change');
  f.click('origin-done');
  assert.equal(f.ui.getMode(), 'layout');
  assert.equal(f.config().originVertex, vertex.id);
  assert.deepEqual(f.config().origin, { x: 2500, y: 0 });
  assert.match(f.plan.innerHTML, /data-piece="p1"[^>]*><path /, 'the installed piece uses a polygon path');
});

test('輪廓尺寸草稿在切板規格、點同表單尺寸及切步驟時都保留', () => {
  for (const draft of ['', '1500']) {
    const f = fixture();
    f.choice('preset-choices', 'roomShape', 'l'); f.click('editor-apply');
    f.input('shape-cut-width', draft);
    f.choice('spec-choices', 'spec', '910x1820');
    assert.equal(f.nodes.get('shape-cut-width').value, draft);
    assert.equal(f.config().room.preset.cutWidth, 1200);
    f.editor.onDimension('width'); f.flush();
    assert.equal(f.document.activeElement, f.nodes.get('shape-width'));
    assert.equal(f.nodes.get('draft-actions').hidden, true, 'moving within the same form does not open a leave-draft prompt');
    assert.equal(f.nodes.get('shape-cut-width').value, draft);
    f.click('mode-origin');
    assert.equal(f.ui.getMode(), 'room');
    assert.equal(f.nodes.get('draft-actions').hidden, false);
    f.click('draft-continue');
    assert.equal(f.nodes.get('shape-cut-width').value, draft);
    f.click('editor-cancel');
    assert.equal(f.nodes.get('shape-cut-width').value, '1200');
  }
});

test('輸入法確認文字時不提交輪廓，組字結束後才可明確套用', () => {
  const f = fixture(); f.choice('preset-choices', 'roomShape', 'l');
  const form = f.nodes.get('editor-form');
  form.emit('compositionstart'); f.input('shape-cut-width', '1500');
  form.emit('submit'); f.flush();
  assert.equal(f.writes.length, 0, 'a submit generated while composing cannot apply a draft');
  assert.equal(f.nodes.get('shape-cut-width').value, '1500');
  form.emit('compositionend'); f.click('editor-apply');
  assert.equal(f.config().room.preset.cutWidth, 1500);
});

test('換轉角操作先保護草稿，取消離開保留數字，明確套用可使用預設斜角尺寸', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'vertex');
  assert.equal(f.nodes.get('vertex-mode').value, 'cut', 'native default is cut, never an empty remove mode');
  f.input('vertex-a', '600');
  f.input('vertex-mode', 'chamfer', 'change');
  assert.equal(f.nodes.get('vertex-mode').value, 'cut');
  assert.equal(f.nodes.get('vertex-a').value, '600');
  assert.equal(f.nodes.get('draft-actions').hidden, false);
  f.click('draft-continue');
  assert.equal(f.nodes.get('vertex-a').value, '600');
  f.input('vertex-mode', 'chamfer', 'change');
  f.click('draft-discard');
  assert.equal(f.nodes.get('vertex-mode').value, 'chamfer');
  assert.equal(f.editor.getRenderState().dirty, false);
  f.click('editor-apply');
  assert.equal(f.config().room.points.length, 5);
  assert.equal(f.ui.getLayout().stats.area, 11625000);
});

test('新增不鋪區域可直接套用預設值，換參考側會換算淨距而不移動區域', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'hole');
  f.click('editor-apply');
  assert.equal(f.config().room.holes.length, 1, 'an explicit add click applies the displayed default dimensions');
  const first = f.config().room.holes[0];
  assert.deepEqual([first.x, first.y, first.width, first.depth], [1400, 1050, 400, 400]);
  f.input('hole-ref-x', 'right', 'change');
  f.input('hole-ref-y', 'bottom', 'change');
  assert.equal(f.nodes.get('hole-x').value, '2200');
  assert.equal(f.nodes.get('hole-y').value, '1550');
  assert.equal(f.editor.getRenderState().dirty, false, 'a reference-side change alone does not edit geometry');
  assert.deepEqual(JSON.parse(JSON.stringify(f.editor.getRenderState().preview.holes[0])), first);
  f.input('hole-width', '500');
  const before = JSON.parse(JSON.stringify(f.editor.getRenderState().preview.holes[0]));
  f.input('hole-ref-x', 'left', 'change');
  assert.equal(f.nodes.get('hole-x').value, '1300');
  assert.equal(f.editor.getRenderState().dirty, true, 'existing dimension edits remain pending');
  assert.deepEqual(JSON.parse(JSON.stringify(f.editor.getRenderState().preview.holes[0])), before);
  f.click('editor-apply');
  assert.equal(f.config().room.holes[0].width, 500);
  assert.equal(f.config().room.holes[0].x, 1300);
});

test('牆面凹凸與加轉角切換量測端時，預覽位置保持一致', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'edge');
  f.choice('edge-modes', 'edgeMode', 'offset');
  f.input('edge-start', '500'); f.input('edge-width', '1000'); f.input('edge-depth', '300');
  const coords = state => JSON.parse(JSON.stringify(state.preview.points.map(({ x, y }) => [x, y])));
  const before = coords(f.editor.getRenderState());
  f.input('edge-from-end', 'end', 'change');
  assert.equal(f.nodes.get('edge-start').value, '2500');
  assert.deepEqual(coords(f.editor.getRenderState()), before);
  f.click('editor-apply');
  assert.equal(f.ui.getLayout().stats.area, 11700000);
  const split = fixture();
  split.choice('editor-kind-choices', 'editorKind', 'edge');
  split.choice('edge-modes', 'edgeMode', 'split');
  split.input('edge-from-end', 'end', 'change');
  assert.equal(split.nodes.get('edge-start').value, '3000');
  split.click('editor-apply');
  assert.equal(split.config().room.points.length, 5);
  assert.ok(split.config().room.points.some(p => p.x === 1000 && p.y === 0));
  assert.equal(split.ui.getLayout().stats.area, 12000000);
});

test('切換量測端遇到空白尺寸，保留草稿與原參考端而不猜測位置', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'hole');
  f.input('hole-width', '');
  f.input('hole-ref-x', 'right', 'change');
  assert.equal(f.nodes.get('hole-ref-x').value, 'left');
  assert.equal(f.nodes.get('hole-width').value, '');
  assert.equal(f.nodes.get('hole-x').value, '1400');
  assert.equal(f.nodes.get('editor-error').hidden, false);
  assert.equal(f.writes.length, 0);
});

test('明確套用預設凹凸有效，僅瀏覽凹凸工具再下一步不會偷偷改房間', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'edge'); f.choice('edge-modes', 'edgeMode', 'offset');
  f.click('room-next');
  assert.deepEqual(JSON.parse(JSON.stringify(f.ui.getConfig().room)), { width: 4000, depth: 3000 });
  f.click('mode-room'); f.click('editor-apply');
  assert.equal(f.config().room.points.length, 8);
  assert.equal(f.ui.getLayout().stats.area, 11100000);
});

test('U 形選不同牆面時清楚顯示量測起端', () => {
  const f = fixture(); f.choice('preset-choices', 'roomShape', 'u');
  for (const [side, label] of [['top', '左端'], ['right', '上端'], ['bottom', '右端'], ['left', '下端']]) {
    f.input('shape-side', side, 'change');
    assert.match(f.nodes.get('shape-start-label').textContent, new RegExp(label));
  }
});

test('原起點被不鋪區域占用時會保留待選狀態，重新開啟也不能跳過重選', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'hole');
  f.input('hole-x', '0'); f.input('hole-y', '0'); f.click('editor-apply');
  assert.equal(f.config().originNeedsSelection, true);
  f.click('mode-layout');
  assert.equal(f.ui.getMode(), 'origin');
  assert.doesNotMatch(f.plan.innerHTML, /data-piece=/);
  assert.equal(f.nodes.get('play').disabled, true);
  assert.doesNotMatch(f.nodes.get('coverage-text').textContent, /已鋪滿/);
  const reopened = fixture({ stored: f.writes.at(-1).text });
  assert.equal(reopened.ui.getMode(), 'origin');
  reopened.click('origin-done');
  assert.equal(reopened.ui.getMode(), 'origin');
  assert.equal(reopened.ui.getConfig().originNeedsSelection, true);
  const valid = reopened.ui.getConfig().room.points.find(p => reopened.core.pointInRoom(reopened.ui.getConfig().room, p));
  reopened.input('origin-vertex-select', valid.id, 'change'); reopened.click('origin-done');
  assert.equal(reopened.ui.getConfig().originNeedsSelection, false);
  assert.equal(reopened.ui.getMode(), 'layout');
  assert.match(reopened.plan.innerHTML, /data-piece=/);
});

test('舊任意起點遇到房間輪廓修改，明確要求重新確認且不自行宣告完成', () => {
  const config = { room: { width: 4000, depth: 3000 }, boardSpec: '915x1830', orientation: 'horizontal', corner: null, origin: { x: 1000, y: 1000 }, direction: { x: 1, y: 1 } };
  const f = fixture({ stored: JSON.stringify({ app: 'ceiling-layout', schemaVersion: 1, config }) });
  f.choice('preset-choices', 'roomShape', 'l'); f.click('editor-apply');
  assert.equal(f.config().originNeedsSelection, true);
  assert.deepEqual(f.config().origin, { x: 1000, y: 1000 });
  f.click('mode-layout');
  assert.equal(f.ui.getMode(), 'origin');
  assert.doesNotMatch(f.plan.innerHTML, /data-piece=/);
});

test('切換房型或缺口方向時重用的角點 id 不會靜默換起點，同範本尺寸修改仍追蹤原角', () => {
  function selectOrigin(f, room, id) {
    const vertex = room.points.find(point => point.id === id);
    assert.ok(vertex);
    f.ui.applyConfig({ ...f.ui.getConfig(), room, corner: null, originVertex: id, origin: { x: vertex.x, y: vertex.y }, originNeedsSelection: false });
    f.flush();
    assert.equal(f.config().originNeedsSelection, false);
    f.click('mode-room');
  }
  const cases = [
    { type: 'rectangle', options: {}, id: 'v2', change: f => f.choice('preset-choices', 'roomShape', 'l'), expected: ['l', 'tr', undefined] },
    { type: 'l', options: { corner: 'tr', cutWidth: 1200, cutDepth: 900 }, id: 'v0', change: f => f.input('shape-corner', 'tl', 'change'), expected: ['l', 'tl', undefined] },
    { type: 'u', options: { side: 'top', start: 600, cutWidth: 1200, cutDepth: 500 }, id: 'v0', change: f => f.input('shape-side', 'right', 'change'), expected: ['u', undefined, 'right'] }
  ];
  for (const scenario of cases) {
    const f = fixture(), room = f.core.createPresetRoom(scenario.type, 4000, 3000, scenario.options);
    selectOrigin(f, room, scenario.id);
    scenario.change(f); f.click('editor-apply');
    const config = f.config(), preset = config.room.preset;
    assert.deepEqual([preset.type, preset.corner, preset.side], scenario.expected);
    assert.ok(config.room.points.some(point => point.id === scenario.id), 'the old id still exists, so an id lookup alone cannot detect a different physical corner');
    assert.equal(config.originNeedsSelection, true, scenario.type + ' must require a deliberate new origin after changing the template');
    f.click('mode-layout');
    assert.equal(f.ui.getMode(), 'origin');
    assert.doesNotMatch(f.plan.innerHTML, /data-piece=/);
  }
  const f = fixture(), room = f.core.createPresetRoom('l', 4000, 3000, { corner: 'tr', cutWidth: 1200, cutDepth: 900 });
  const vertex = room.points.find(point => point.x === 2800 && point.y === 0);
  assert.ok(vertex);
  selectOrigin(f, room, vertex.id);
  f.input('shape-cut-width', '1500'); f.click('editor-apply');
  assert.equal(f.config().originNeedsSelection, false, 'dimension edits within the same template preserve the confirmed corner');
  assert.equal(f.config().originVertex, vertex.id);
  assert.deepEqual(f.config().origin, { x: 2500, y: 0 });
  f.click('mode-layout');
  assert.equal(f.ui.getMode(), 'layout');
  assert.match(f.plan.innerHTML, /data-piece=/);
});

test('自己畫以方向與長度逐段建立，退一步、閉合預覽與套用完成可用', () => {
  const f = fixture(); f.choice('preset-choices', 'roomShape', 'custom');
  f.click('draw-add');
  f.input('draw-length', '4000'); f.input('draw-direction', 'right', 'change'); f.click('draw-add');
  f.input('draw-length', '3000'); f.input('draw-direction', 'down', 'change'); f.click('draw-add');
  assert.equal(f.editor.getRenderState().draftPoints.length, 3);
  f.click('draw-back');
  assert.equal(f.editor.getRenderState().draftPoints.length, 2);
  f.click('draw-add'); f.click('draw-close');
  assert.equal(f.editor.getRenderState().preview.points.length, 4, 'orthogonal closure previews the missing corner');
  assert.equal(f.writes.length, 0);
  f.click('editor-apply');
  assert.equal(f.config().room.width, 4000);
  assert.equal(f.config().room.depth, 3000);
  assert.equal(f.ui.getLayout().stats.area, 12000000);
});

test('自己畫斜牆可輸入方向角，錯誤閉合不覆蓋目前房間', () => {
  const f = fixture(); f.choice('preset-choices', 'roomShape', 'custom');
  f.nodes.get('draw-orthogonal').checked = false; f.nodes.get('draw-orthogonal').emit('change'); f.flush();
  f.click('draw-add');
  f.input('draw-length', '4000'); f.input('draw-angle', '0'); f.click('draw-add');
  f.input('draw-length', '3000'); f.input('draw-angle', '90'); f.click('draw-add');
  f.click('draw-close'); f.click('editor-apply');
  assert.equal(f.config().room.points.length, 3, 'free-angle closure uses the requested diagonal');
  assert.equal(f.ui.getLayout().stats.area, 6000000);
  const before = f.writes.at(-1).text;
  f.choice('preset-choices', 'roomShape', 'custom');
  f.click('draw-add');
  f.input('draw-length', '4000'); f.input('draw-angle', '0'); f.click('draw-add');
  f.input('draw-length', '2000'); f.input('draw-angle', '180'); f.click('draw-add');
  f.click('draw-close'); f.click('editor-apply');
  assert.equal(f.writes.at(-1).text, before);
  assert.equal(f.editor.getRenderState().draftPoints.length, 3, 'invalid outline remains editable');
  assert.equal(f.nodes.get('editor-error').hidden, false);
});

test('同一時刻連續新增區域與分段不產生重複 id', () => {
  const f = fixture({ fixedNow: 123456 });
  f.choice('editor-kind-choices', 'editorKind', 'hole'); f.click('editor-apply');
  f.input('hole-select', 'new', 'change'); f.input('hole-x', '2200'); f.click('editor-apply');
  const holes = f.config().room.holes;
  assert.equal(holes.length, 2);
  assert.equal(new Set(holes.map(h => h.id)).size, 2);
  f.choice('editor-kind-choices', 'editorKind', 'edge'); f.choice('edge-modes', 'edgeMode', 'split');
  f.click('editor-apply'); f.click('editor-apply');
  assert.equal(f.config().room.points.length, 6);
  assert.equal(new Set(f.config().room.points.map(p => p.id)).size, 6);
});

test('異形板片顯示外框與實際裁切詳圖，孔洞不會被當成實心板', () => {
  const f = fixture();
  const room = f.core.addHole(f.core.createPresetRoom('rectangle', 1830, 915), { id: 'column', x: 400, y: 300, width: 250, depth: 200 });
  f.ui.applyRoom(room); f.flush();
  f.input('origin-vertex-select', room.points.find(point => point.x === 0 && point.y === 0).id, 'change');
  f.click('mode-layout');
  f.input('piece-select', 'p1', 'change');
  assert.match(f.nodes.get('piece-title').textContent, /異形裁切板/);
  assert.match(f.nodes.get('piece-size').textContent, /外框/);
  assert.match(f.nodes.get('piece-description').textContent, /內孔/);
  assert.equal(f.nodes.get('piece-shape-detail').hidden, false);
  assert.match(f.nodes.get('piece-shape-detail').innerHTML, /fill-rule="evenodd"/);
  assert.match(f.plan.innerHTML, /data-piece="p1"[^>]*><path d="[^\"]*Z[^\"]*M[^\"]*Z"/, 'the board path includes a separate hole ring');
});

test('有效新版匯入遇到未套用草稿會先保護草稿，損壞新版仍不覆蓋現況', async () => {
  const f = fixture(); f.choice('preset-choices', 'roomShape', 'l');
  const candidate = f.core.normalizeConfig({ ...f.ui.getConfig(), room: f.core.createPresetRoom('u', 5000, 4000, { side: 'top', start: 1500, cutWidth: 2000, cutDepth: 800 }) });
  const input = f.nodes.get('import-file'), valid = f.core.serializeProject(candidate);
  input.files = [{ size: valid.length, text: async () => valid }];
  await Promise.all(input.emit('change')); f.flush();
  assert.equal(f.nodes.get('draft-actions').hidden, false);
  assert.equal(f.writes.length, 0);
  f.click('draft-continue');
  assert.equal(f.editor.getRenderState().shapeType, 'l');
  assert.equal(f.editor.getRenderState().dirty, true);
  await Promise.all(input.emit('change')); f.flush(); f.click('draft-discard');
  assert.equal(f.config().room.preset.type, 'u');
  const before = f.writes.at(-1).text;
  const invalid = JSON.parse(valid); invalid.config.room.points[0].x = -10;
  const bad = JSON.stringify(invalid); input.files = [{ size: bad.length, text: async () => bad }];
  await Promise.all(input.emit('change')); f.flush();
  assert.equal(f.writes.at(-1).text, before);
  assert.match(f.nodes.get('notice').textContent, /無法匯入/);
});

test('側欄房間與起點提交保護輪廓草稿，套用後繼續使用當時輸入值並保留舊縮小夾限', () => {
  const room = fixture(); room.choice('preset-choices', 'roomShape', 'l');
  room.input('shape-width', '4800');
  room.input('room-width', '5000'); room.input('room-depth', '3200');
  room.nodes.get('room-form').emit('submit'); room.flush();
  assert.equal(room.writes.length, 0);
  assert.equal(room.nodes.get('draft-actions').hidden, false);
  room.click('draft-apply-next');
  assert.equal(room.config().room.preset.type, 'l', 'the outline draft is applied before the pending sidebar command');
  assert.equal(room.config().room.width, 5000, 'synchronizing controls while applying the draft must not replace the captured sidebar width');
  assert.equal(room.config().room.depth, 3200);
  const origin = fixture(); origin.choice('preset-choices', 'roomShape', 'l');
  origin.input('origin-x', '500'); origin.input('origin-y', '600'); origin.input('origin-direction', '-1,1', 'change');
  origin.nodes.get('origin-form').emit('submit'); origin.flush();
  assert.equal(origin.writes.length, 0);
  assert.equal(origin.nodes.get('draft-actions').hidden, false);
  origin.click('draft-apply-next');
  assert.equal(origin.config().room.preset.type, 'l');
  assert.deepEqual(origin.config().origin, { x: 500, y: 600 });
  assert.deepEqual(origin.config().direction, { x: -1, y: 1 });
  const old = { room: { width: 4000, depth: 3000 }, boardSpec: '915x1830', orientation: 'horizontal', corner: null, origin: { x: 3200, y: 2600 }, direction: { x: 1, y: 1 } };
  const shrink = fixture({ stored: JSON.stringify({ app: 'ceiling-layout', schemaVersion: 1, config: old }) });
  shrink.input('room-width', '3000'); shrink.input('room-depth', '2400');
  shrink.nodes.get('room-form').emit('submit'); shrink.flush();
  assert.deepEqual(shrink.config().room, { width: 3000, depth: 2400 });
  assert.deepEqual(shrink.config().origin, { x: 3000, y: 2400 });
  assert.match(shrink.nodes.get('notice').textContent, /最近牆邊/);
});

test('側欄選角與圖上指定起點不能繞過草稿保護，取消指定後不再改起點', () => {
  const corner = fixture(); corner.choice('preset-choices', 'roomShape', 'l');
  corner.choice('corner-choices', 'corner', 'br');
  assert.equal(corner.writes.length, 0);
  assert.equal(corner.nodes.get('draft-actions').hidden, false);
  corner.click('draft-continue');
  assert.equal(corner.editor.getRenderState().dirty, true);
  assert.equal(corner.ui.getConfig().corner, 'tl');
  corner.choice('corner-choices', 'corner', 'br'); corner.click('draft-apply-next');
  assert.equal(corner.config().room.preset.type, 'l');
  assert.equal(corner.config().corner, 'br');
  for (const cancel of ['button', 'escape']) {
    const f = fixture(); f.choice('preset-choices', 'roomShape', 'l');
    f.click('pick-origin');
    assert.equal(f.ui.getMode(), 'room');
    assert.equal(f.nodes.get('draft-actions').hidden, false);
    f.click('draft-discard');
    assert.equal(f.ui.getMode(), 'origin');
    assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'true');
    if (cancel === 'button') f.click('cancel-pick'); else f.document.emit('keydown', { key: 'Escape' });
    assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'false');
    const frame = f.frameRect(); f.hit({});
    const x = frame.x + frame.width / 2, y = frame.y + frame.height / 2;
    f.pointer('pointerdown', 1, x, y); f.pointer('pointerup', 1, x, y); f.plan.emit('click', { clientX: x, clientY: y }); f.flush();
    assert.equal(f.writes.length, 0, cancel + ' must really stop arbitrary-point selection');
    assert.equal(f.ui.getConfig().corner, 'tl');
  }
});

test('清空已鋪且含不鋪區域的畫布可復原重做，重新開啟仍保持真正空白', () => {
  const f = fixture();
  const room = f.core.addHole(f.core.createPresetRoom('l', 4800, 3600, { corner: 'tr', cutWidth: 1200, cutDepth: 900 }),
    { id: 'column', x: 1600, y: 1200, width: 400, depth: 500 });
  f.ui.applyRoom(room); f.flush();
  f.input('origin-vertex-select', room.points.find(p => p.x === 0 && p.y === 0).id, 'change');
  f.click('mode-layout');
  f.choice('spec-choices', 'spec', '910x1820');
  f.choice('orientation-choices', 'orientation', 'vertical');
  f.input('piece-select', 'p2', 'change'); f.click('play');
  assert.equal(f.timers.size, 1);
  const before = JSON.parse(JSON.stringify(f.ui.getConfig()));
  f.click('clear-canvas');
  assert.equal(f.timers.size, 0, 'clearing stops the active installation timer');
  assert.equal(f.config().room, null);
  assert.equal(f.config().origin, null);
  assert.equal(f.config().boardSpec, '910x1820');
  assert.equal(f.config().orientation, 'vertical');
  assert.equal(f.ui.getMode(), 'room');
  assert.equal(f.ui.getLayout().pieces.length, 0);
  assert.equal(f.ui.getLayout().region.length, 0);
  assert.equal(f.ui.getLayout().stats.area, 0);
  assert.equal(f.nodes.get('empty-canvas').hidden, false);
  assert.equal(f.nodes.get('piece-select').value, '');
  assert.equal(f.nodes.get('piece-shape-detail').hidden, true);
  assert.equal(f.nodes.get('total-count').textContent, '0');
  assert.doesNotMatch(f.plan.innerHTML, /data-(?:piece|plan-hole|plan-edge|plan-vertex|origin-vertex|room-dimension)=/);
  assert.doesNotMatch(f.nodes.get('coverage-text').textContent, /已鋪滿/);
  assert.equal(f.editor.getRenderState().preview, null);
  assert.equal(f.editor.getRenderState().draftPoints.length, 0);
  f.click('undo-edit');
  assert.deepEqual(f.config(), before, 'undo restores the exact room, holes, origin, and board settings');
  assert.match(f.plan.innerHTML, /data-piece=/);
  f.click('redo-edit');
  assert.equal(f.config().room, null);
  assert.equal(f.nodes.get('empty-canvas').hidden, false);
  const reopened = fixture({ stored: f.writes.at(-1).text });
  assert.equal(reopened.ui.getConfig().room, null, 'a reload must not silently resurrect the default or previous room');
  assert.equal(reopened.ui.getMode(), 'room');
  assert.equal(reopened.nodes.get('empty-canvas').hidden, false);
  assert.equal(reopened.ui.getLayout().stats.total, 0);
  assert.doesNotMatch(reopened.plan.innerHTML, /data-(?:piece|plan-hole|plan-edge|plan-vertex|origin-vertex|room-dimension)=/);
});

test('清空後復原會還原尚未套用的尺寸草稿，包含空白輸入，再套用仍有效', () => {
  for (const value of ['', '1500']) {
    const f = fixture(); f.choice('preset-choices', 'roomShape', 'l'); f.click('editor-apply');
    const applied = JSON.parse(JSON.stringify(f.ui.getConfig()));
    f.input('shape-cut-width', value);
    assert.equal(f.editor.getRenderState().dirty, true);
    f.click('clear-canvas');
    assert.equal(f.config().room, null);
    assert.equal(f.nodes.get('draft-actions').hidden, true, 'the explicit clear action leaves no stale pending operation');
    f.click('undo-edit');
    assert.deepEqual(f.config(), applied, 'restoring a draft must not implicitly commit its candidate room');
    assert.equal(f.ui.getMode(), 'room');
    assert.equal(f.editor.getRenderState().kind, 'preset');
    assert.equal(f.editor.getRenderState().shapeType, 'l');
    assert.equal(f.editor.getRenderState().dirty, true);
    assert.equal(f.nodes.get('shape-cut-width').value, value);
    if (value === '') assert.equal(f.nodes.get('editor-error').hidden, false);
    f.input('shape-cut-width', '1500'); f.click('editor-apply');
    assert.equal(f.config().room.preset.cutWidth, 1500);
    assert.equal(f.editor.getRenderState().dirty, false);
  }
});

test('空畫布自己畫到一半再清空，可復原未閉合轉角與下一段輸入並繼續完成', () => {
  const f = fixture(); f.click('clear-canvas');
  f.choice('preset-choices', 'roomShape', 'custom');
  f.click('draw-add'); f.input('draw-length', '4000'); f.click('draw-add');
  f.input('draw-direction', 'down', 'change'); f.input('draw-length', '3000');
  const before = JSON.parse(JSON.stringify(f.editor.getRenderState().draftPoints));
  assert.equal(before.length, 2);
  assert.equal(f.ui.getConfig().room, null);
  assert.equal(f.nodes.get('clear-canvas').disabled, false, 'an uncommitted outline is still content that can be cleared');
  f.click('clear-canvas');
  assert.equal(f.ui.getConfig().room, null);
  assert.equal(f.editor.getRenderState().draftPoints.length, 0);
  assert.equal(f.editor.getRenderState().preview, null);
  f.click('undo-edit');
  assert.equal(f.ui.getConfig().room, null);
  assert.equal(f.editor.getRenderState().kind, 'draw');
  assert.equal(f.editor.getRenderState().dirty, true);
  assert.deepEqual(JSON.parse(JSON.stringify(f.editor.getRenderState().draftPoints)), before);
  assert.equal(f.nodes.get('draw-direction').value, 'down');
  assert.equal(f.nodes.get('draw-length').value, '3000');
  assert.equal(f.nodes.get('draw-orthogonal').checked, true);
  f.click('draw-add'); f.click('draw-close'); f.click('editor-apply');
  assert.equal(f.config().room.width, 4000);
  assert.equal(f.config().room.depth, 3000);
  assert.equal(f.config().room.points.length, 4);
  assert.equal((f.config().room.holes || []).length, 0);
  assert.equal(f.config().originNeedsSelection, true);
});

test('清空後重新選房型不帶回舊區域，建立輪廓後仍須明確選起點', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'hole'); f.click('editor-apply');
  assert.equal(f.config().room.holes.length, 1);
  f.click('clear-canvas');
  f.choice('preset-choices', 'roomShape', 'l');
  f.input('shape-width', '5000'); f.input('shape-depth', '3500');
  f.input('shape-cut-width', '1000'); f.input('shape-cut-depth', '800');
  assert.equal(f.ui.getConfig().room, null, 'selecting a template only previews it');
  assert.equal(f.editor.getRenderState().preview.points.length, 6);
  f.click('editor-apply');
  assert.equal(f.config().room.preset.type, 'l');
  assert.equal((f.config().room.holes || []).length, 0);
  assert.equal(f.ui.getLayout().stats.area, 16700000);
  assert.equal(f.config().originNeedsSelection, true);
  f.click('mode-layout');
  assert.equal(f.ui.getMode(), 'origin');
  assert.doesNotMatch(f.plan.innerHTML, /data-piece=/);
  const first = f.ui.getConfig().room.points[0];
  f.input('origin-vertex-select', first.id, 'change'); f.click('origin-done');
  assert.equal(f.ui.getMode(), 'layout');
  assert.equal(f.ui.getConfig().originNeedsSelection, false);
  assert.match(f.plan.innerHTML, /data-piece=/);
});

test('空畫布不能跳過建房選起點或播放，切換板材與方向也不會自動建立房間', () => {
  const f = fixture(); f.click('clear-canvas');
  assert.equal(f.nodes.get('play').disabled, true);
  assert.equal(f.nodes.get('step').disabled, true);
  assert.equal(f.nodes.get('fill').disabled, true);
  for (const action of ['mode-origin', 'mode-layout', 'origin-done', 'room-next', 'pick-origin']) {
    f.click(action);
    assert.equal(f.ui.getMode(), 'room', action + ' cannot bypass creating a room');
    assert.equal(f.ui.getConfig().room, null);
    assert.equal(f.nodes.get('pick-origin').getAttribute('aria-pressed'), 'false');
  }
  for (const button of f.document.querySelectorAll('[data-editor-kind]')) {
    if (button.dataset.editorKind !== 'preset') assert.equal(button.disabled, true, 'there is no existing wall, corner, or void to edit yet');
  }
  f.choice('spec-choices', 'spec', '910x1820'); f.choice('orientation-choices', 'orientation', 'vertical');
  assert.equal(f.config().room, null);
  assert.equal(f.config().boardSpec, '910x1820');
  assert.equal(f.config().orientation, 'vertical');
  assert.equal(f.ui.getLayout().stats.total, 0);
  assert.equal(f.nodes.get('empty-canvas').hidden, false);
  assert.equal(f.timers.size, 0);
});

test('匯出遇到未套用輪廓先詢問，套用後下載的是畫面上的新房間', async () => {
  const f = fixture();
  f.choice('preset-choices', 'roomShape', 'l'); f.input('shape-width', '4800');
  f.click('export-project');
  assert.equal(f.downloads.length, 0, 'choosing export must not silently save the old room');
  assert.equal(f.nodes.get('draft-actions').hidden, false);
  f.click('draft-apply-next');
  assert.equal(f.downloads.length, 1);
  const exported = f.core.parseProject(await f.downloads[0].text());
  assert.equal(exported.room.width, 4800);
  assert.equal(exported.room.preset.type, 'l');
  assert.equal(f.editor.getRenderState().dirty, false);
  assert.equal(f.nodes.get('draft-actions').hidden, true);
});

test('匯出時明確捨棄草稿才下載原有房間，並清除待執行動作', async () => {
  const f = fixture();
  const original = f.core.serializeProject(f.ui.getConfig());
  f.choice('preset-choices', 'roomShape', 'l'); f.input('shape-width', '4800');
  f.click('export-project'); f.click('draft-discard');
  assert.equal(f.downloads.length, 1);
  assert.equal(await f.downloads[0].text(), original);
  assert.equal(f.editor.getRenderState().dirty, false);
  f.input('shape-width', '4600'); f.click('editor-apply');
  assert.equal(f.downloads.length, 1, 'a later edit must not repeat the previous export');
});

test('匯出時選擇繼續編輯保留草稿，之後套用不會偷偷開始下載', () => {
  const f = fixture();
  f.choice('preset-choices', 'roomShape', 'l'); f.input('shape-width', '4800');
  f.click('export-project'); f.click('draft-continue');
  assert.equal(f.downloads.length, 0);
  assert.equal(f.editor.getRenderState().dirty, true);
  assert.equal(f.nodes.get('shape-width').value, '4800');
  f.click('editor-apply');
  assert.equal(f.downloads.length, 0);
  assert.equal(f.ui.getConfig().room.width, 4800);
});

test('無效或未閉合輪廓不能匯出成舊房間並宣告成功', () => {
  for (const unfinishedDrawing of [false, true]) {
    const f = fixture();
    if (unfinishedDrawing) {
      f.choice('preset-choices', 'roomShape', 'custom'); f.click('draw-add');
    } else {
      f.choice('preset-choices', 'roomShape', 'l'); f.input('shape-width', '');
    }
    f.click('export-project'); f.click('draft-apply-next');
    assert.equal(f.downloads.length, 0);
    assert.equal(f.nodes.get('editor-error').hidden, false);
    assert.equal(f.editor.getRenderState().dirty, true);
    assert.doesNotMatch(f.nodes.get('notice').textContent, /已匯出/);
  }
});

test('草稿提示後用 Enter 套用等同按鈕，成功才繼續原操作並清除提示', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'edge');
  f.input('edge-length', '');
  f.choice('editor-kind-choices', 'editorKind', 'hole');
  f.nodes.get('editor-form').emit('submit'); f.flush();
  assert.equal(f.editor.getRenderState().kind, 'edge');
  assert.equal(f.nodes.get('draft-actions').hidden, false);
  assert.equal(f.nodes.get('edge-length').value, '');
  assert.equal(f.writes.length, 0, 'invalid dimensions do not apply or consume the pending operation');
  f.input('edge-length', '5000');
  f.nodes.get('editor-form').emit('submit'); f.flush();
  assert.equal(f.config().room.width, 5000);
  assert.equal(f.editor.getRenderState().kind, 'hole', 'Enter completes the same requested switch as the apply button');
  assert.equal(f.nodes.get('draft-actions').hidden, true);
  f.click('mode-origin'); f.click('mode-room');
  assert.equal(f.nodes.get('draft-actions').hidden, true, 'a stale prompt does not return');
});

test('草稿提示中改按輪廓完成會採用這個新意圖，不在之後執行過期切換', () => {
  const f = fixture();
  f.choice('editor-kind-choices', 'editorKind', 'vertex');
  f.input('vertex-a', '600');
  f.input('vertex-mode', 'chamfer', 'change');
  assert.equal(f.nodes.get('draft-actions').hidden, false);
  f.click('room-next');
  assert.equal(f.ui.getMode(), 'origin');
  assert.equal(f.config().room.points.length, 6, 'the current cut draft was applied');
  assert.equal(f.nodes.get('draft-actions').hidden, true);
  f.click('mode-room'); f.click('editor-apply');
  assert.equal(f.nodes.get('vertex-mode').value, 'cut', 'the cancelled request to switch to chamfer cannot run later');
  assert.equal(f.nodes.get('draft-actions').hidden, true);
});

test('切角增加轉角後，套用後繼續仍選到使用者原本指定的轉角', () => {
  for (const route of ['select', 'tap', 'next', 'previous']) {
    const f = fixture();
    f.choice('editor-kind-choices', 'editorKind', 'vertex');
    const before = f.core.roomPoints(f.ui.getConfig().room);
    const target = before[route === 'next' ? 1 : route === 'previous' ? 3 : 2];
    f.input('vertex-a', '600');
    if (route === 'select') f.input('vertex-select', '2', 'change');
    else if (route === 'tap') { f.editor.onPlanTap({ target: f.hit({ planVertex: target.id }) }, { x: 0, y: 0 }, {}); f.flush(); }
    else f.click(route === 'next' ? 'vertex-next' : 'vertex-prev');
    assert.equal(f.nodes.get('draft-actions').hidden, false, route);
    f.click('draft-apply-next');
    const ps = f.core.roomPoints(f.ui.getConfig().room);
    assert.equal(ps.length, 6);
    assert.equal(ps[f.editor.getRenderState().vertexIndex].id, target.id, `${route}: selection follows the same physical corner after indices move`);
    assert.equal(f.nodes.get('vertex-select').value, String(ps.findIndex(p => p.id === target.id)));
  }
});

test('牆面加凹凸後，選單、圖面、尺寸與上一下一邊都保留原先待選牆面', () => {
  for (const route of ['select', 'tap', 'dimension', 'next', 'previous']) {
    const f = fixture();
    f.choice('editor-kind-choices', 'editorKind', 'edge');
    f.choice('edge-modes', 'edgeMode', 'offset');
    const before = f.core.roomPoints(f.ui.getConfig().room), index = route === 'next' ? 1 : route === 'previous' ? 3 : 2;
    const target = [before[index].id, before[(index + 1) % before.length].id];
    f.input('edge-start', '500');
    if (route === 'select') f.input('edge-select', String(index), 'change');
    else if (route === 'tap') { f.editor.onPlanTap({ target: f.hit({ planEdge: String(index) }) }, { x: 0, y: 0 }, {}); f.flush(); }
    else if (route === 'dimension') { f.editor.onDimension(String(index)); f.flush(); }
    else f.click(route === 'next' ? 'edge-next' : 'edge-prev');
    f.click('draft-apply-next');
    const ps = f.core.roomPoints(f.ui.getConfig().room), selected = f.editor.getRenderState().edgeIndex;
    assert.equal(ps.length, 8);
    assert.deepEqual([ps[selected].id, ps[(selected + 1) % ps.length].id], target, route);
    if (route === 'dimension') {
      assert.equal(f.editor.getRenderState().edgeMode, 'length');
      assert.equal(f.document.activeElement, f.nodes.get('edge-length'));
    }
  }
});

test('切換房型重用轉角 id 時不把舊的待選牆面誤認為新牆面', () => {
  const f = fixture();
  f.choice('preset-choices', 'roomShape', 'l'); f.click('editor-apply');
  f.choice('preset-choices', 'roomShape', 'u');
  f.editor.onDimension('2'); f.flush();
  f.click('draft-apply-next');
  assert.equal(f.config().room.preset.type, 'u', 'the valid requested outline is still applied');
  assert.equal(f.editor.getRenderState().kind, 'preset', 'no unrelated new wall is selected');
  assert.match(f.nodes.get('notice').textContent, /原先選取的牆面.*重新選取/);
  assert.equal(f.nodes.get('draft-actions').hidden, true);
});

test('清空與復原保留側欄未套用尺寸、起點、驗證提示和展開狀態', () => {
  for (const width of ['4800.5', '']) {
    const f = fixture();
    const original = f.core.serializeProject(f.ui.getConfig());
    f.input('room-width', width); f.input('room-depth', '3250.3');
    if (!width) { f.nodes.get('room-form').emit('submit'); f.flush(); }
    f.input('origin-x', '5000'); f.input('origin-y', '600.5'); f.input('origin-direction', '-1,-1', 'change');
    f.nodes.get('origin-form').emit('submit'); f.flush();
    const errors = ['room-error', 'origin-error'].map(id => ({id,text:f.nodes.get(id).textContent,hidden:f.nodes.get(id).hidden}));
    const invalid = f.nodes.get('room-width').getAttribute('aria-invalid');
    for (const id of ['room-settings', 'origin-details', 'project-settings']) f.nodes.get(id).open = true;
    f.click('clear-canvas'); f.click('undo-edit');
    for (const [id, value] of [['room-width',width],['room-depth','3250.3'],['origin-x','5000'],['origin-y','600.5'],['origin-direction','-1,-1']]) assert.equal(f.nodes.get(id).value,value,id+' keeps its unsubmitted value');
    assert.equal(f.nodes.get('room-width').getAttribute('aria-invalid'),invalid);
    for (const e of errors) { assert.equal(f.nodes.get(e.id).textContent,e.text); assert.equal(f.nodes.get(e.id).hidden,e.hidden); }
    for (const id of ['room-settings', 'origin-details', 'project-settings']) assert.equal(f.nodes.get(id).open,true);
    assert.equal(f.core.serializeProject(f.ui.getConfig()),original,'restoring form drafts must not apply them to geometry');
    f.click('redo-edit'); f.click('undo-edit');
    assert.equal(f.nodes.get('room-width').value,width);
    assert.equal(f.nodes.get('origin-x').value,'5000');
  }
});

test('兩次匯入讀取順序顛倒時，只保留使用者最後選的專案', async () => {
  const f = fixture(), input = f.nodes.get('import-file');
  const text = width => f.core.serializeProject({...f.ui.getConfig(), room:{width,depth:3000}});
  let finishFirst, finishSecond;
  input.files = [{size:500,text:()=>new Promise(resolve=>finishFirst=resolve)}];
  const first = Promise.all(input.emit('change'));
  input.files = [{size:500,text:()=>new Promise(resolve=>finishSecond=resolve)}];
  const second = Promise.all(input.emit('change'));
  finishSecond(text(6000)); await second; f.flush();
  assert.equal(f.ui.getConfig().room.width,6000);
  const writes = f.writes.length;
  finishFirst(text(5000)); await first; f.flush();
  assert.equal(f.ui.getConfig().room.width,6000);
  assert.equal(f.writes.length,writes,'the stale file read must not overwrite or save again');
});

test('清空包含原本已空的畫布，都取消尚未讀完的匯入', async () => {
  for (const alreadyEmpty of [false,true]) {
    const f = fixture(), input = f.nodes.get('import-file');
    const text = f.core.serializeProject({...f.ui.getConfig(),room:{width:6000,depth:4000}});
    if (alreadyEmpty) f.click('clear-canvas');
    let finish;
    input.files = [{size:500,text:()=>new Promise(resolve=>finish=resolve)}];
    const loading = Promise.all(input.emit('change'));
    f.click('clear-canvas');
    const writes = f.writes.length, message = f.nodes.get('notice').textContent;
    finish(text); await loading; f.flush();
    assert.equal(f.ui.getConfig().room,null,'a delayed file cannot resurrect the cleared room');
    assert.equal(f.writes.length,writes);
    assert.equal(f.nodes.get('notice').textContent,message);
  }
});

test('匯入讀取期間的明確修改優先，過期讀取錯誤也不覆蓋最新提示', async () => {
  const f = fixture(), input = f.nodes.get('import-file');
  const text = f.core.serializeProject({...f.ui.getConfig(),room:{width:6000,depth:4000}});
  let finish;
  input.files = [{size:500,text:()=>new Promise(resolve=>finish=resolve)}];
  const loading = Promise.all(input.emit('change'));
  f.choice('spec-choices','spec','910x1820');
  finish(text); await loading; f.flush();
  assert.equal(f.ui.getConfig().room.width,4000);
  assert.equal(f.ui.getConfig().boardSpec,'910x1820');
  let reject;
  input.files = [{size:500,text:()=>new Promise((resolve,rejectRead)=>reject=rejectRead)}];
  const failing = Promise.all(input.emit('change'));
  f.click('clear-canvas'); const message = f.nodes.get('notice').textContent;
  reject(new Error('file read failed')); await failing; f.flush();
  assert.equal(f.nodes.get('notice').textContent,message);
  assert.equal(f.ui.getConfig().room,null);
});

test('手機保存與載入入口可從空畫布開啟，來回不套用或丟棄輪廓草稿', () => {
  const f = fixture(); f.click('clear-canvas');
  f.click('mobile-project-link');
  assert.equal(f.nodes.get('project-settings').open,true);
  assert.equal(f.ui.getConfig().room,null);
  assert.equal(f.ui.getMode(),'room');
  f.click('return-to-plan');
  f.choice('preset-choices','roomShape','l'); f.input('shape-width','4800');
  const draft = JSON.stringify(f.editor.getSnapshot()), writes = f.writes.length;
  f.click('mobile-project-link'); f.click('return-to-plan');
  assert.equal(JSON.stringify(f.editor.getSnapshot()),draft);
  assert.equal(f.ui.getMode(),'room');
  assert.equal(f.writes.length,writes);
  assert.equal(f.nodes.get('draft-actions').hidden,true);
});

test('自己畫尚未閉合的長段與負座標輪廓，都能看全部並繼續點圖輸入', () => {
  function markers(f) {
    return [...f.plan.innerHTML.matchAll(/data-draw-point="(\d+)"[^]*?<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>({index:Number(m[1]),x:Number(m[2]),y:Number(m[3])}));
  }
  function visible(points) {
    assert.ok(points.length>=2);
    for(const p of points) assert.ok(p.x>=22&&p.x<=390-22&&p.y>=22&&p.y<=360-22,`draft corner ${p.index+1} remains visible: ${p.x},${p.y}`);
  }
  const wide=fixture();wide.click('clear-canvas');wide.click('empty-draw');wide.click('draw-add');
  wide.input('draw-direction','right','change');wide.input('draw-length','10000');wide.click('draw-add');
  assert.ok(markers(wide)[1].x>390,'the new long segment starts beyond the original view');
  wide.click('fit-view');visible(markers(wide));
  wide.click('zoom-in');wide.click('fit-view');visible(markers(wide));
  assert.equal(wide.editor.getRenderState().closedDraft,null);
  const negative=fixture();negative.click('clear-canvas');negative.click('empty-draw');negative.click('draw-add');
  negative.input('draw-direction','left','change');negative.input('draw-length','10000');negative.click('draw-add');
  negative.input('draw-direction','up','change');negative.input('draw-length','6000');negative.click('draw-add');
  negative.click('fit-view');const points=markers(negative);visible(points);
  const x=points[1].x+(points[0].x-points[1].x)*.4,y=points[2].y;
  negative.hit({});negative.pointer('pointerdown',1,x,y);negative.pointer('pointerup',1,x,y);negative.flush();
  const last=negative.editor.getRenderState().draftPoints.at(-1);
  assert.equal(last.x,-6000,'after fitting negative coordinates, tapping uses the actual room coordinate system');
  assert.equal(last.y,-6000);
});

test('自己畫從非原點或負座標閉合時，預覽與草稿對齊，改路徑和退一步不漂移', () => {
  function renderedCorners(f) {
    return [...f.plan.innerHTML.matchAll(/data-draw-point="(\d+)"[^]*?<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>({x:Number(m[2]),y:Number(m[3])}));
  }
  function aligned(f) {
    const d = /<path d="([^"]+)" fill="#dfe8ff" fill-opacity="\.5"/.exec(f.plan.innerHTML)?.[1];
    assert.ok(d, 'a closed preview is actually rendered');
    const outline = [...d.matchAll(/[ML]([-\d.e+]+),([-\d.e+]+)/g)].map(m=>({x:Number(m[1]),y:Number(m[2])}));
    for (const p of renderedCorners(f)) assert.ok(outline.some(q=>Math.hypot(p.x-q.x,p.y-q.y)<1e-7), `draft point ${p.x},${p.y} is on the preview, not on a displaced copy`);
  }
  for (const negative of [false,true]) {
    const f = fixture(); f.click('clear-canvas'); f.click('empty-draw');
    const start = negative ? {x:0,y:0} : {x:1000,y:500};
    f.editor.onPlanTap({target:f.hit({})},start,{ox:0,oy:0,scale:1}); f.flush();
    f.input('draw-direction',negative?'left':'right','change'); f.input('draw-length','4000'); f.click('draw-add');
    f.input('draw-direction',negative?'up':'down','change'); f.input('draw-length','3000'); f.click('draw-add');
    const draft = JSON.stringify(f.editor.getRenderState().draftPoints);
    f.click('draw-close'); f.click('fit-view');
    const offset=f.editor.getRenderState().previewOffset;
    assert.deepEqual([offset.x,offset.y],negative?[-4000,-3000]:[1000,500]);
    aligned(f);
    f.input('draw-close-route','vertical','change');
    assert.equal(f.editor.getRenderState().preview,null,'an overlapping closure is rejected');
    assert.equal(f.editor.getRenderState().previewOffset,null);
    assert.doesNotMatch(f.nodes.get('draw-count').textContent,/已閉合/,'an invalid route also clears the visible closed status');
    assert.equal(JSON.stringify(f.editor.getRenderState().draftPoints),draft,'an invalid closure never moves the draft');
    f.input('draw-close-route','horizontal','change');
    assert.equal(f.nodes.get('editor-error').hidden,true,'switching back previews the valid route immediately');
    aligned(f);
    f.click('draw-back');
    assert.equal(f.editor.getRenderState().previewOffset,null);
    assert.equal(f.editor.getRenderState().draftPoints.length,2);
    f.click('draw-add'); f.click('draw-close'); aligned(f);
    f.click('clear-canvas'); f.click('undo-edit'); aligned(f);
    f.click('editor-apply');
    assert.equal(f.editor.getRenderState().previewOffset,null);
    const ps=f.config().room.points;
    assert.equal(Math.min(...ps.map(p=>p.x)),0,'saved coordinates keep the existing normalized contract');
    assert.equal(Math.min(...ps.map(p=>p.y)),0);
    assert.equal(f.ui.getLayout().stats.area,12000000);
  }
});

test('非原點自畫閉合的孔洞預覽留在原位置，套用後才轉成房間相對座標', () => {
  const f=fixture();
  f.choice('editor-kind-choices','editorKind','hole'); f.click('editor-apply');
  const original=f.config().room.holes[0];
  f.choice('preset-choices','roomShape','custom');
  f.editor.onPlanTap({target:f.hit({})},{x:400,y:300},{ox:0,oy:0,scale:1}); f.flush();
  f.input('draw-direction','right','change'); f.input('draw-length','3000'); f.click('draw-add');
  f.input('draw-direction','down','change'); f.input('draw-length','2000'); f.click('draw-add');
  f.click('draw-close'); f.click('fit-view');
  const markers=[...f.plan.innerHTML.matchAll(/data-draw-point="(\d+)"[^]*?<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>({x:Number(m[2]),y:Number(m[3])}));
  const rect=new RegExp('data-plan-hole="'+original.id+'"[^]*?<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)"').exec(f.plan.innerHTML);
  assert.ok(rect,'the existing excluded region is shown in the closed preview');
  const scale=(markers[1].x-markers[0].x)/3000;
  assert.ok(Math.abs(Number(rect[1])-(markers[0].x+(original.x-400)*scale))<1e-7);
  assert.ok(Math.abs(Number(rect[2])-(markers[0].y+(original.y-300)*scale))<1e-7);
  assert.ok(Math.abs(Number(rect[3])-original.width*scale)<1e-7);
  assert.ok(Math.abs(Number(rect[4])-original.depth*scale)<1e-7);
  f.click('editor-apply');
  const saved=f.config().room.holes[0];
  assert.deepEqual([saved.x,saved.y,saved.width,saved.depth],[1000,750,400,400]);
  assert.equal(f.ui.getLayout().stats.area,5840000);
});
