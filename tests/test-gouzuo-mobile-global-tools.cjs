'use strict';

// Run the shipped menu, drawer and automatic-menu callbacks. The small element
// model supplies the DOM boundary; it does not replace selection or menu logic.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');

function shippedFunction(name) {
  const start = new RegExp('^function ' + name + '\\(', 'm').exec(html);
  assert(start, 'missing shipped function: ' + name);
  for (let end = html.indexOf('\n', start.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const text = html.slice(start.index, end);
    try { new vm.Script('(' + text + ')'); return text; } catch (_) {}
  }
  throw new Error('cannot extract shipped function: ' + name);
}

function sourceLine(name) {
  const match = new RegExp('^const ' + name + '\\b[^\\n]*', 'm').exec(html);
  assert(match, 'missing shipped declaration: ' + name);
  return match[0];
}

class Classes {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach(name => this.values.add(name)); }
  remove(...names) { names.forEach(name => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force = !this.contains(name)) { force ? this.add(name) : this.remove(name); return force; }
}

function fixture(selected, landscape = false) {
  const effects = [], writes = [], doc = { activeElement: null, lastModified: '2026-12-07T00:00:00Z' };
  class Element {
    constructor(tag = 'div', attrs = {}) {
      this.tagName = tag.toUpperCase(); this.attrs = attrs; this.dataset = {};
      this.classList = new Classes(); this.style = { display: 'none' }; this.children = [];
      this.scrollLeft = this.scrollTop = 0; this.scrollWidth = this.clientWidth = 200;
      this.scrollHeight = this.clientHeight = this.offsetHeight = 52; this.offsetWidth = 64;
      this.offsetLeft = this.offsetTop = 12; this.disabled = 'disabled' in attrs;
      this.className = attrs.class || ''; this.id = attrs.id || '';
      for (const [key, value] of Object.entries(attrs)) if (key.startsWith('data-')) this.dataset[key.slice(5)] = value;
    }
    get className() { return [...this.classList.values].join(' '); }
    set className(value) { this.classList.values = new Set(value.split(/\s+/).filter(Boolean)); }
    get previousElementSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) - 1] || null; }
    set innerHTML(value) {
      this.markup = value; this.children = [];
      for (const m of value.matchAll(/<(button|a|h2)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
        const attrs = {};
        for (const a of m[2].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) attrs[a[1]] = a[2] || '';
        const node = new Element(m[1], attrs); node.innerHTML = m[3]; this.appendChild(node);
      }
    }
    get innerHTML() { return this.markup || ''; }
    get textContent() { return this.innerHTML.replace(/<[^>]*>/g, ''); }
    appendChild(node) {
      if (node.parentNode) node.parentNode.children = node.parentNode.children.filter(child => child !== node);
      node.parentNode = this; this.children.push(node); return node;
    }
    after(node) {
      const parent = this.parentNode; parent.appendChild(node); parent.children.pop();
      parent.children.splice(parent.children.indexOf(this) + 1, 0, node);
    }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    matches(selector) {
      if (selector === 'button:not([disabled])') return this.tagName === 'BUTTON' && !this.disabled;
      if (selector === 'a[href]') return this.tagName === 'A' && 'href' in this.attrs;
      if (selector.startsWith('#')) return this.id === selector.slice(1);
      const attr = /^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/.exec(selector);
      if (attr) return attr[1] in this.attrs && (attr[2] == null || this.attrs[attr[1]] === attr[2]);
      const cls = /^(\w+)?\.([\w-]+)$/.exec(selector);
      return !!cls && (!cls[1] || this.tagName === cls[1].toUpperCase()) && this.classList.contains(cls[2]);
    }
    closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector) || null; }
    querySelectorAll(selector) {
      const choices = selector.split(','), result = [];
      const walk = parent => { for (const child of parent.children) { if (choices.some(s => child.matches(s))) result.push(child); walk(child); } };
      walk(this); return result;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    setAttribute(name, value) { this.attrs[name] = String(value); }
    removeAttribute(name) { delete this.attrs[name]; }
    insertAdjacentHTML(_where, text) { this.innerHTML += text; }
    focus() { doc.activeElement = this; }
  }
  const names = ['app', 'dock', 'ball', 'menu', 'scrim', 'sheet', 'toastEl', 'hint', 'bar', 'ov', 'pov', 'pcv', 'klist', 'padEl', 'vClear'];
  const elements = Object.fromEntries(names.map(name => [name, new Element()]));
  const { app, dock, ball, menu, sheet } = elements;
  app.clientWidth = 390; app.clientHeight = 844; doc.body = new Element('body'); doc.body.appendChild(app);
  app.appendChild(dock); dock.appendChild(ball); dock.appendChild(menu);
  names.filter(name => !['app', 'dock', 'ball', 'menu'].includes(name)).forEach(name => app.appendChild(elements[name]));
  doc.activeElement = ball; if (landscape) app.classList.add('ls');
  const board = { id: 1, k: 'ply', stud: false, w: 9, h: 1830, x: 0, y: 0, fixed: false };
  const stud = { id: 2, k: 'studH', stud: true, w: 33, h: 27, x: 0, y: 1830, fixed: false };
  const rc = { id: 3, k: 'rc', rc: true, w: 400, h: 500, x: 3200, y: 2300, fixed: false };
  const line = { id: 4, pts: [[20, 20], [1000, 20]] };
  const state = { board, stud, rc, line };
  const context = vm.createContext({ ...elements, document: doc, APP_VERSION: '2.3.1',
    items: selected === 'rc-only' ? [rc] : [board, stud, rc], lines: selected === 'rc-only' ? [] : [line],
    sel: selected === 'rc-only' ? rc.id : state[selected] && selected !== 'line' ? state[selected].id : null,
    selL: selected === 'line' ? line.id : null, mode: null, nextId: 5,
    env: { room: true, RW: 3600 }, H: 2800, undoStack: ['before'], redoStack: ['redo-before'],
    page: 'sec', NOAUTO: false, amKey: null, amOff: null, pts: new Map(), ballPos: null,
    panelClose: null, sheetClose: null, sheetOpener: null, kpKey: null, orientTmp: null,
    boardDir: 'v', view: { s: 0.2, ox: 50, oy: 700 }, BW: 56, BH: 52,
    MATS: [{ k: 'ply', h: 1830, w: 9, name: '夾板', size: '厚 9', short: '夾板' }],
    TPLS: [{ name: '空房間', sub: '測試範本', items: () => [] }],
    $: selector => app.querySelector(selector), LS: () => landscape, W: () => 390, VH: () => 780,
    ic: name => `<svg data-icon="${name}"></svg>`, esc: text => String(text), fmt: value => String(Math.round(value)),
    setBall: () => {}, syncViews: () => {}, focusBack: element => (element || ball).focus(),
    toast: text => effects.push(['toast', text]), toastOff: () => {}, relayout: () => {}, render: () => {},
    openOrient: () => effects.push(['orientation']), switchPage: page => effects.push(['page', page]),
    startRepeat: item => effects.push(['repeat', item.id]), cutBoard: item => effects.push(['cut', item.id]),
    swapEdge: item => effects.push(['swap', item.id]), rotate: item => effects.push(['rotate', item.id]),
    fitHome: value => effects.push(['home', value]), fitAll: value => effects.push(['all', value]),
    fitItems: () => {}, fitWork: () => {}, keepWork: () => true, go: () => {},
    startPins: (_mat, item, near) => effects.push(['pins', item && item.id, near]),
    matMini: () => '', thumb: () => '', sheetInset: () => ({}), barInset: () => ({}),
    sy: value => value, sx: value => value, keypad: () => {}, startRC: () => {},
    localStorage: { getItem: () => '1', setItem: (...args) => writes.push(args) },
    Date, effects
  });
  const functions = ['openMenu', 'openGlobalTools', 'autoMenu', 'showPanel', 'menuMore', 'menuFocus', 'closeMenu',
    'openSheet', 'closeSheet', 'syncBall', 'syncInert', 'openRoom', 'openTemplates', 'openMaterials', 'startLine', 'lineBar', 'showBar', 'hideBar', 'cancelMode', 'secClear'];
  const declarations = ['isBoard', 'boardLen', 'specOf', 'edgeOf', 'SPECS', 'matOf', 'label', 'menuOpen', 'boardMat', 'panelThumb', 'snapshot', 'pushUndo'];
  const api = vm.runInContext(declarations.map(sourceLine).join('\n') + '\n' + functions.map(shippedFunction).join('\n') + `
    function focusItem() { return items.find(item => item.id === sel) || null; }
    ({ openMenu, closeSheet, autoMenu,
       state: () => JSON.stringify({items, lines, sel, selL, mode, undoStack, redoStack}),
       selection: () => [sel, selL], mode: () => mode,
       cutEdge: edge => { items[0].edge = edge; items[0].h = 600; },
       setOnlyRC: () => { items = items.filter(item => item.rc); lines = []; sel = items[0].id; selL = null; }
    });`, context);
  function click(container, text) {
    const button = container.children.find(node => node.tagName === 'BUTTON' && node.textContent === text);
    assert(button, 'missing visible action: ' + text); button.focus(); container.onclick({ target: button });
  }
  const open = () => { api.openMenu(selected !== 'line' && selected !== null); click(menu, '全部工具'); };
  return { ...elements, api, effects, writes, click, open, title: () => sheet.querySelector('#sheetT').textContent };
}

for (const selection of ['board', 'stud', 'rc', 'line', null]) {
  test(`F09: global tools stay reachable with ${selection || 'no selection'} and opening them preserves the drawing`, () => {
    const f = fixture(selection), before = f.api.state();
    f.api.openMenu(selection !== 'line' && selection !== null);
    assert.equal(f.menu.children[0].textContent, '全部工具');
    f.click(f.menu, '全部工具');
    assert.equal(f.title(), '全部工具');
    for (const label of ['放材料', '畫完成面線', '範本', '房間和樑柱', '看牆面', '看全部', '平面圖', '畫面方向', '清空畫布']) {
      assert(f.sheet.children.some(node => node.textContent === label), label);
    }
    assert.equal(f.sheet.querySelector('a.mfull').attrs.href, '../?classic=1');
    assert.equal(f.api.state(), before, 'opening a menu must not alter selection, geometry or history');
    assert.deepEqual(f.writes, [], 'opening the tool list must not write storage');
    f.api.closeSheet();
    assert.equal(f.api.state(), before, 'cancelling must retain the selected object');
    assert(f.dock.classList.contains('mopen'), 'closing the list returns to the object action menu');
  });
}

for (const selection of ['board', 'rc', 'line']) {
  test(`F09: ${selection} selection can open room settings directly without deselecting`, () => {
    const f = fixture(selection), before = f.api.state(); f.open(); f.click(f.sheet, '房間和樑柱');
    assert.equal(f.title(), '房間'); assert.equal(f.api.state(), before);
    assert.equal(f.sheet.style.display, 'flex'); assert.equal(f.dock.inert, true);
  });
}

test('F09: a selected finish line can open and cancel the template picker without changing the line', () => {
  const f = fixture('line'), before = f.api.state(); f.open(); f.click(f.sheet, '範本');
  assert.equal(f.title(), '範本'); assert.equal(f.api.state(), before);
  f.api.closeSheet(); assert.equal(f.api.state(), before);
});

test('F09: closing all tools restores callbacks for the same selected board', () => {
  const f = fixture('board'); f.open(); f.api.closeSheet(); f.click(f.menu, '轉向');
  assert.deepEqual(f.effects, [['rotate', 1]]);
});

for (const [edge, action] of [['long', '換短邊'], ['short', '換長邊']]) {
  test(`F08/F09: a shortened ${edge} stock edge keeps the correct switch action after closing global tools`, () => {
    const f = fixture('board'); f.api.cutEdge(edge); f.open(); f.api.closeSheet(); f.click(f.menu, action);
    assert.deepEqual(f.effects, [['swap', 1]]);
  });
}

test('F09: material placement retains its selected neighbor and leaves the automatic action menu', () => {
  const f = fixture('board'), before = f.api.state(); f.open(); f.click(f.sheet, '放材料');
  assert.equal(f.sheet.style.display, 'none'); assert(f.menu.classList.contains('mats'));
  assert.equal(f.menu.dataset.auto, undefined); assert(!f.dock.classList.contains('am'));
  f.api.autoMenu(); assert(f.menu.classList.contains('mats'), 'automatic actions must not replace the material picker');
  assert.equal(f.api.state(), before);
  const material = f.menu.querySelector('[data-m]'); f.menu.onclick({ target: material });
  assert.deepEqual(f.effects, [['pins', 1, true]]);
});

test('F09: starting a finish line from the list enters the existing draw mode without changing materials or history', () => {
  const f = fixture('board'), before = JSON.parse(f.api.state()); f.open(); f.click(f.sheet, '畫完成面線');
  const after = JSON.parse(f.api.state());
  assert.equal(after.sel, null); assert.equal(after.selL, null); assert.deepEqual(after.mode, { t: 'line', pts: [] });
  for (const key of ['items', 'lines', 'undoStack', 'redoStack']) assert.deepEqual(after[key], before[key], key);
});

test('F09: view actions retain the selected object and work in landscape', () => {
  const f = fixture('rc', true), before = f.api.state(); f.open(); f.click(f.sheet, '看全部');
  assert.deepEqual(f.effects, [['all', true]]); assert.equal(f.api.state(), before);
});

test('F09: clear is disabled for an RC-only drawing and cannot fire through the drawer callback', () => {
  const f = fixture('rc-only'), before = f.api.state(); f.open();
  const clear = f.sheet.children.find(node => node.textContent === '清空畫布'); assert.equal(clear.disabled, true);
  f.sheet.onclick({ target: clear }); assert.equal(f.title(), '全部工具'); assert.equal(f.api.state(), before);
});
