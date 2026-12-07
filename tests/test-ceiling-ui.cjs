'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/ceiling-layout/index.html'), 'utf8');
const scripts = ['ceiling-core', 'ceiling-app'].map(id => {
  const match = html.match(new RegExp('<script\\b[^>]*\\bid=["\']' + id + '["\'][^>]*>([\\s\\S]*?)<\\/script>', 'i'));
  assert.ok(match, 'shipped script exists: ' + id);
  return new vm.Script(match[1], { filename: id + '.js' });
});

// Run the shipped UI and its actual event registrations. The fixture supplies
// browser I/O seams only: DOM nodes, hit testing, pointer capture, and timers.
function fixture({ failSave = false, stored = null } = {}) {
  let hit = null;
  let serial = 0;
  const frames = new Map();
  const timers = new Map();
  const writes = [];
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
    focus() {}
    append(node) { node.parent = this; }
    remove() { this.parent = null; }
    click() { return this.emit('click'); }
    setPointerCapture(id) { this.captured.add(id); }
    hasPointerCapture(id) { return this.captured.has(id); }
    releasePointerCapture(id) { if (this.captured.has(id)) this.emit('lostpointercapture', { pointerId: id }); }
  }
  for (const match of html.slice(0, html.indexOf('<script')).matchAll(/\bid="([^"]+)"/g)) nodes.set(match[1], new Element(match[1]));
  for (const [type, values, container] of [
    ['spec', ['915x1830', '910x1820'], 'spec-choices'],
    ['orientation', ['horizontal', 'vertical'], 'orientation-choices'],
    ['corner', ['tl', 'tr', 'bl', 'br'], 'corner-choices']
  ]) for (const value of values) {
    const node = new Element('', { [type]: value }); node.parent = nodes.get(container); dataNodes.push(node);
  }
  const document = new Element('document');
  document.getElementById = id => { assert.ok(nodes.has(id), 'real UI node: ' + id); return nodes.get(id); };
  document.querySelectorAll = selector => dataNodes.filter(node => node.closest(selector) === node);
  document.elementFromPoint = () => hit;
  document.createElement = () => new Element();
  document.body = new Element('body');
  document.hidden = false;
  const windowEvents = new Element('window');
  const context = {
    document, Intl, console, Blob,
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
    URL: { createObjectURL: () => 'blob:ceiling-test', revokeObjectURL() {} }
  };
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
    nodes, writes, timers, plan, flush,
    config: () => stored ? JSON.parse(stored).config : null,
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
