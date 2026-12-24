'use strict';

// Run the shipped menu, drawer and automatic-menu callbacks. The small element
// model supplies the DOM boundary; it does not replace selection or menu logic.
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const { script, shipped, constant } = require('./gouzuo-mobile-source.cjs');

class Classes {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach(name => this.values.add(name)); }
  remove(...names) { names.forEach(name => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force = !this.contains(name)) { force ? this.add(name) : this.remove(name); return force; }
}

function fixture(selected, landscape = false, planSelection) {
  const effects = [], writes = [], doc = { activeElement: null, lastModified: '2026-12-07T00:00:00Z', title: '構作 手機版 v2.3.4' };
  class Element {
    constructor(tag = 'div', attrs = {}) {
      this.tagName = tag.toUpperCase(); this.attrs = attrs; this.dataset = {};
      this.classList = new Classes(); this.style = { display: 'none', setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } }; this.children = []; this.ownText = ''; this.listeners = {};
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
      this.markup = value; this.children = []; this.ownText = '';
      const stack = [this];
      // Preserve real wrapper ancestry so footer placement and event bubbling
      // are tested against the shipped menu, rather than a flattened button list.
      for (const token of value.match(/<!--[^]*?-->|<[^>]+>|[^<]+/g) || []) {
        if (token.startsWith('<!--')) continue;
        const end = /^<\/([\w-]+)/.exec(token);
        if (end) { if (stack.length > 1) stack.pop(); continue; }
        const start = /^<([\w-]+)\b([^>]*)>/.exec(token);
        if (start) {
          const attrs = {};
          for (const attr of start[2].matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) attrs[attr[1]] = attr[2] || '';
          const node = new Element(start[1], attrs); stack.at(-1).appendChild(node);
          if (!/\/$/.test(start[2]) && !/^(input|img|br|hr|meta|link)$/i.test(start[1])) stack.push(node);
        } else stack.at(-1).ownText += token;
      }
    }
    get innerHTML() { return this.markup || ''; }
    get textContent() { return this.ownText + this.children.map(node => node.textContent).join(''); }
    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.firstChild; }
    get lastElementChild() { return this.children.at(-1) || null; }
    appendChild(node) {
      if (node.parentNode) node.parentNode.children = node.parentNode.children.filter(child => child !== node);
      node.parentNode = this; this.children.push(node); return node;
    }
    removeChild(node) { this.children = this.children.filter(child => child !== node); node.parentNode = null; return node; }
    remove() { this.parentNode?.removeChild(this); }
    append(...nodes) { for (const node of nodes) this.appendChild(node); }
    replaceChildren(...nodes) { this.children.forEach(node => { node.parentNode = null; }); this.children = []; this.append(...nodes); }
    after(node) {
      const parent = this.parentNode; parent.appendChild(node); parent.children.pop();
      parent.children.splice(parent.children.indexOf(this) + 1, 0, node);
    }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    matches(selector) {
      if (/^[a-z]+$/i.test(selector)) return this.tagName === selector.toUpperCase();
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
    setAttribute(name, value) { this.attrs[name] = String(value); if (name === 'id') this.id = String(value); if (name === 'class') this.className = String(value); }
    getAttribute(name) { return this.attrs[name] ?? null; }
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    removeAttribute(name) { delete this.attrs[name]; }
    insertAdjacentHTML(where, text) {
      const fragment = new Element(); fragment.innerHTML = text; const nodes = [...fragment.children];
      if (where === 'beforebegin') { const parent = this.parentNode, index = parent.children.indexOf(this); for (const node of nodes) node.parentNode = parent; parent.children.splice(index, 0, ...nodes); }
      else for (const node of nodes) this.appendChild(node);
    }
    focus() { doc.activeElement = this; }
    click() {
      const event = { target: this, stopPropagation() { this.stopped = true; } };
      for (let node = this; node && !event.stopped; node = node.parentNode) {
        node.onclick?.(event); for (const listener of node.listeners.click || []) listener(event);
      }
    }
  }
  const names = ['app', 'dock', 'ball', 'menu', 'scrim', 'sheet', 'toastEl', 'hint', 'bar', 'ov', 'pov', 'pcv', 'klist', 'padEl', 'sectionHead'];
  const elements = Object.fromEntries(names.map(name => [name, new Element()]));
  const { app, dock, ball, menu, sheet } = elements;
  app.clientWidth = 390; app.clientHeight = 844; doc.body = new Element('body'); doc.body.appendChild(app);
  app.appendChild(dock); dock.appendChild(ball); dock.appendChild(menu);
  names.filter(name => !['app', 'dock', 'ball', 'menu'].includes(name)).forEach(name => app.appendChild(elements[name]));
  doc.createElement = tag => new Element(tag);
  elements.sectionHead.setAttribute('id', 'section-head');
  doc.getElementById = id => app.querySelector('#' + id);
  doc.activeElement = ball; if (landscape) app.classList.add('ls');
  const board = { id: 1, k: 'ply', stud: false, w: 9, h: 1830, x: 0, y: 0, fixed: false };
  const stud = { id: 2, k: 'studH', stud: true, w: 33, h: 27, x: 0, y: 1830, fixed: false };
  const rc = { id: 3, k: 'rc', rc: true, w: 400, h: 500, x: 3200, y: 2300, fixed: false };
  const line = { id: 4, pts: [[20, 20], [1000, 20]] };
  const state = { board, stud, rc, line };
  const context = vm.createContext({ ...elements, document: doc, APP_VERSION: '2.3.1', APP_UPDATED_AT: '2026-08-09T10:11:12+08:00',
    items: selected === 'rc-only' ? [rc] : [board, stud, rc], lines: selected === 'rc-only' ? [] : [line],
    sel: selected === 'rc-only' ? rc.id : state[selected] && selected !== 'line' ? state[selected].id : null,
    selL: selected === 'line' ? line.id : null, mode: null, nextId: 5,
    env: { room: true, RW: 3600 }, H: 2800, undoStack: ['before'], redoStack: ['redo-before'],
    page: planSelection === undefined ? 'sec' : 'plan',
    plan: { v: 1, T: 120, rooms: [{ id: 11, name: '房間', closed: true, pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], ops: [{ id: 21, k: 'd', dt: '' }, { id: 22, k: 'w' }] }], notes: [{ id: 31, text: '只有備註也能清空' }] },
    ptrace: null, psel: planSelection ?? null, pstart: null, pnotePick: false, slActiveId: null, mtSourceId: null, sdDepth: null, mtRoomBounds: false,
    NOAUTO: false, amKey: null, amOff: null, pts: new Map(), ballPos: null,
    panelClose: null, sheetClose: null, sheetOpener: null, kpKey: null, orientTmp: null,
    boardDir: 'v', view: { s: 0.2, ox: 50, oy: 700 }, BW: 56, BH: 52,
    MATS: [{ k: 'ply', h: 1830, w: 9, name: '夾板', size: '厚 9', short: '夾板' }],
    TPLS: [{ name: '空房間', sub: '測試範本', items: () => [] }],
    $: selector => app.querySelector(selector), LS: () => landscape, W: () => 390, VH: () => 780,
    ic: name => `<svg data-icon="${name}"></svg>`, esc: text => String(text), fmt: value => String(Math.round(value)),
    BALL_N: '<b>工具</b>', BALL_O: '<b>收起</b>', syncViews: () => {}, focusBack: element => (element || ball).focus(),
    toast: text => effects.push(['toast', text]), toastOff: () => {}, relayout: () => {}, render: () => {},
    openOrient: () => effects.push(['orientation']), switchPage: page => effects.push(['page', page]),
    startRepeat: item => effects.push(['repeat', item.id]), cutBoard: item => effects.push(['cut', item.id]), copyBoard: item => effects.push(['copy', item.id]),
    sdOpenItem: id => { effects.push(['material-depth', id]); context.openSheet('材料深度', '<p>深度輸入邊界</p>'); },
    sdOpenBill: () => { effects.push(['material-bill']); context.openSheet('用料清單', '<p>用料輸出邊界</p>'); },
    awOpen: () => { effects.push(['ac-wrap']); context.openSheet('冷氣包樑', '<p>冷氣包樑那一頁的邊界</p>'); },
    elOpen: () => { effects.push(['elevation']); },
    swapEdge: item => effects.push(['swap', item.id]), rotate: item => effects.push(['rotate', item.id]),
    fitHome: value => effects.push(['home', value]), fitAll: value => effects.push(['all', value]),
    fitItems: () => {}, fitWork: () => {}, keepWork: () => true, go: (target, animated) => effects.push(['camera', target, animated]),
    startPins: (_mat, item, near) => effects.push(['pins', item && item.id, near]),
    matMini: () => '', thumb: () => '', sheetInset: () => ({}), barInset: () => ({}),
    // These existing navigation tests start with an empty personal library;
    // library persistence and its dialogs have dedicated integration tests.
    mtRead: () => ({ ok: true, store: { v: 1, rev: 0, entries: [] } }),
    sy: value => value, sx: value => value, keypad: () => {}, startRC: () => {},
    localStorage: { getItem: () => '1', setItem: (...args) => writes.push(args) },
    pAct: action => effects.push(['plan-action', action]), pClear: () => effects.push(['plan-clear']),
    pisW: room => room.k === 'wall', wGeo: () => ({ t: 120, L: 4000 }),
    Date, effects
  });
  const functions = ['slState', 'openMenu', 'openGlobalTools', 'autoMenu', 'showPanel', 'menuMore', 'menuFocus', 'closeMenu',
    'openSheet', 'closeSheet', 'syncBall', 'syncInert', 'openRoom', 'openSite', 'openTemplates', 'openMaterials', 'startLine', 'lineBar', 'showBar', 'hideBar', 'cancelMode', 'secClear', 'clearCanvas',
    'syncMenuClear', 'withMenuClear', 'openMoreActions', 'menuScroll', 'layoutMenuColumns', 'dismissMenu', 'toggleMenu', 'openPlanMenu',
    'slLinked', 'scGet', 'scSelected', 'scName', 'scEligible', 'pMeasurePending', 'mtCanSave', 'mtSourceEntry', 'mtSaveDialog', 'mtUpdateCurrent',
    'mtTemplateCards', 'mtApplyBuiltin', 'pMenuContent'];
  const declarations = ['isBoard', 'boardLen', 'specOf', 'edgeOf', 'SPECS', 'matOf', 'label', 'menuOpen', 'boardMat', 'panelThumb', 'snapshot', 'pushUndo', 'setBall', 'PAGE_ITEM', 'verLine'];
  const api = vm.runInContext(declarations.map(constant).join('\n') + '\n' + functions.map(shipped).join('\n') + `
    function syncViews() { syncMenuClear(); }
    function proom(id) { return plan.rooms.find(room => room.id === id); }
    function focusItem() { return items.find(item => item.id === sel) || null; }
    ({ openMenu, openPlanMenu, closeMenu, closeSheet, autoMenu, toggleMenu, syncMenuClear,
       state: () => JSON.stringify({items, lines, sel, selL, mode, undoStack, redoStack, plan, psel}),
       select: id => { sel = id; selL = null; },
       setEmptyPlan: keepNotes => { plan.rooms = []; if (!keepNotes) delete plan.notes; psel = null; },
       setMode: value => { mode = value; },
       selection: () => [sel, selL], mode: () => mode,
       cutEdge: edge => { items[0].edge = edge; items[0].h = 600; },
       setOnlyRC: () => { items = items.filter(item => item.rc); lines = []; sel = items[0].id; selL = null; }
    });`, context);
  const pageListener = script.split('\n').find(line => line.startsWith("menu.addEventListener('click'") && line.includes('data-qa=\"page\"'));
  assert(pageListener, 'missing delegated narrow-screen page switch');
  vm.runInContext(pageListener, context);
  function click(container, text) {
    const button = container.querySelectorAll('button').find(node => node.textContent === text);
    assert(button, 'missing visible action: ' + text); assert(!button.disabled, 'disabled action: ' + text); button.focus();
    button.click();
  }
  const open = () => { api.openMenu(selected !== 'line' && selected !== null); click(menu, '全部工具'); };
  return { ...elements, api, effects, writes, click, open, title: () => sheet.querySelector('#sheetT').textContent };
}

for (const selection of ['board', 'stud', 'rc', 'line', null]) {
  test(`F09: global tools stay reachable with ${selection || 'no selection'} and opening them preserves the drawing`, () => {
    const f = fixture(selection), before = f.api.state();
    f.api.openMenu(selection !== 'line' && selection !== null);
    const first = { board: ['裁長度', '深度'], stud: ['再放一支', '深度'], rc: ['放材料', '轉向'] };
    assert.deepEqual(f.menu.querySelectorAll('button').slice(0, 2).map(b => b.textContent), first[selection] || ['全部工具', '放材料']);
    const names = f.menu.querySelectorAll('button').map(b => b.textContent);
    assert.equal(names.includes('複製') && names.includes('接一片') && !names.includes('再放一支'), selection === 'board', '板子有複製、接一片；其他沒有');
    f.click(f.menu, '全部工具');
    assert.equal(f.title(), '全部工具');
    assert.equal(f.sectionHead.inert, true, 'the section switcher is inert while a drawer is open');
    for (const label of ['放材料', '畫完成面線', '樑柱、磁磚冷氣、管線', '房間尺寸', '範本', '冷氣包樑', '看牆面', '看全部', '平面圖', '立面圖', '畫面方向', '清空畫布']) {
      assert(f.sheet.querySelectorAll('button').some(node => node.textContent === label), label);
    }
    assert.equal(f.sheet.querySelector('a.mfull').attrs.href, '../?classic=1');
    assert.equal(f.sheet.querySelector('a.mfull').textContent, '完整版', '手機版的版號不能寫在「完整版」上');
    assert.equal(f.sheet.querySelector('.app-ver').textContent, '手機版 v2.3.1，08/09 更新');
    assert.equal(f.api.state(), before, 'opening a menu must not alter selection, geometry or history');
    assert.deepEqual(f.writes, [], 'opening the tool list must not write storage');
    f.api.closeSheet();
    assert.equal(f.sectionHead.inert, false, 'closing the drawer restores section navigation');
    assert.equal(f.api.state(), before, 'cancelling must retain the selected object');
    assert(f.dock.classList.contains('mopen'), 'closing the list returns to the object action menu');
  });
}

for (const selection of ['board', 'rc', 'line']) {
  test(`F09: ${selection} selection can open room settings directly without deselecting`, () => {
    const f = fixture(selection), before = f.api.state(); f.open(); f.click(f.sheet, '房間尺寸');
    assert.equal(f.title(), '房間尺寸'); assert.equal(f.api.state(), before);
    assert.equal(f.sheet.style.display, 'flex'); assert.equal(f.dock.inert, true);
  });
}

test('工具選單每一格的名稱一行最多四個字，長的分兩行；沒選東西時直接看得到樑柱、磁磚、冷氣、管線', () => {
  for (const selection of ['board', 'stud', 'rc', 'line', null]) {
    for (const auto of [true, false]) {
      const f = fixture(selection); f.api.openMenu(auto);
      const labels = [...f.menu.innerHTML.matchAll(/<button[^>]*class="([^"]*)"[^>]*>.*?<span>(.*?)<\/span><\/button>/g)];
      assert(labels.length >= 3, String(selection));
      for (const [, cls, label] of labels) {
        const lines = label.split('<br>');
        assert(lines.length <= 2 && lines.every(line => [...line].length >= 1 && [...line].length <= 4), `${selection}: ${label}`);
        assert.equal(/(^| )l2( |$)/.test(cls), lines.length === 2, `${selection}: ${label}`);
      }
    }
  }
  const f = fixture(null); f.api.openMenu();
  assert.match(f.menu.innerHTML, /<span>樑柱磁磚<br>冷氣管線<\/span>/);
  assert.deepEqual(f.menu.querySelectorAll('button').slice(0, 3).map(node => node.textContent), ['全部工具', '放材料', '樑柱磁磚冷氣管線']);
  f.click(f.menu, '樑柱磁磚冷氣管線');
  assert.equal(f.title(), '加現場的東西');
  assert.deepEqual(f.sheet.querySelectorAll('button').map(node => node.textContent).filter(Boolean), ['樑、柱牆或天花凸出來的 RC', '磁磚泥作貼在牆上的那一段', '冷氣壁掛式，掛在牆或包樑上', '管線冷氣的冷媒管、排水管', '冷氣包樑木作要做的：排骨架、木心板、洞口，出料單']);
});

test('全部工具分成四組，每組有小標題；樑柱、磁磚、冷氣、管線從這裡也進得去', () => {
  const f = fixture(null), before = f.api.state(); f.open();
  assert.deepEqual([...f.sheet.innerHTML.matchAll(/<h3>(.*?)<\/h3>/g)].map(match => match[1]), ['放進圖裡', '房間、圖面', '範本、用料', '畫面']);
  f.click(f.sheet, '樑柱、磁磚冷氣、管線');
  assert.equal(f.title(), '加現場的東西'); assert.equal(f.api.state(), before);
});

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
  const clear = f.sheet.querySelectorAll('button').find(node => node.textContent === '清空畫布'); assert.equal(clear.disabled, true);
  f.sheet.onclick({ target: clear }); assert.equal(f.title(), '全部工具'); assert.equal(f.api.state(), before);
});

test('更多固定在外側，清空只出現在捲動內容末端，所有選取狀態均可使用', () => {
  for (const selection of ['board', 'stud', 'rc', 'line', null, 'rc-only']) {
    for (const landscape of [false, true]) {
      const f = fixture(selection, landscape), before = f.api.state();
      f.api.openMenu();
      const clear = f.menu.querySelector('[data-clear]');
      assert(clear, String(selection));
      assert.equal(clear.textContent, '清空畫布');
      assert.equal(f.menu.querySelectorAll('[data-clear]').length, 1);
      assert.equal(clear.closest('.menu-actions').lastElementChild, clear);
      assert.equal(clear.disabled, selection === 'rc-only');
      assert.equal(f.menu.lastElementChild, f.menu.querySelector('[data-more]'));
      f.click(f.menu, '更多');
      assert.equal(f.title(), '更多操作');
      assert.equal(f.sheet.querySelectorAll('button').at(-1).disabled, selection === 'rc-only');
      assert.equal(f.api.state(), before, 'opening tools must retain selection, geometry and history');
      assert.deepEqual(f.writes, []);
    }
  }
});

test('更多可直接裁板，取消或要求清空均不會偷偷改圖，平面圖沿用相同動作', () => {
  const f = fixture('board'), before = f.api.state();
  f.api.autoMenu(); f.click(f.menu, '更多'); f.api.closeSheet();
  assert.equal(f.menu.dataset.auto, '1');
  f.click(f.menu, '更多'); f.click(f.sheet, '裁長度');
  assert.deepEqual(f.effects, [['cut', 1]]);
  f.api.autoMenu(); f.click(f.menu, '更多'); f.click(f.sheet, '清空畫布');
  assert.match(f.bar.textContent, /清空畫布/); assert.equal(f.api.state(), before);
  const p = fixture(null, false, null); p.api.openPlanMenu(); p.click(p.menu, '更多'); p.click(p.sheet, '長方形');
  assert.deepEqual(p.effects, [['plan-action', 'rect']]);
});

test('one toolbox tap closes automatic material actions until another material is selected', () => {
  const f = fixture('board'), before = f.api.state();
  f.api.autoMenu();
  assert.equal(f.menu.dataset.auto, '1');
  assert(f.dock.classList.contains('am'), 'automatic actions keep the history group');
  assert(f.menu.querySelector('[data-clear]'));
  assert.equal(f.ball.textContent, '收起');
  assert.equal(f.ball.getAttribute('aria-expanded'), 'true');
  assert.equal(f.ball.getAttribute('aria-label'), '收起工具');

  f.api.toggleMenu();
  f.api.autoMenu();
  assert(!f.dock.classList.contains('mopen'), 'the same selection must not immediately reopen the dismissed menu');
  assert.equal(f.ball.getAttribute('aria-expanded'), 'false');
  assert.equal(f.api.state(), before);

  f.api.select(2); f.api.autoMenu();
  assert.equal(f.menu.dataset.auto, '1', 'choosing a different material can show its shortcuts');
  assert(f.menu.querySelector('[data-clear]'));
  assert.deepEqual(f.writes, []);
});

test('manual clear reaches the shipped confirmation and cancelling retains the selected drawing', () => {
  const f = fixture('board'), before = f.api.state();
  f.api.openMenu(); f.click(f.menu, '清空畫布');
  assert.equal(f.bar.style.display, 'flex');
  assert.match(f.bar.textContent, /材料 2 個/);
  assert.match(f.bar.textContent, /完成面線 1 條/);
  assert.equal(f.api.state(), before);
  assert.deepEqual(f.writes, []);
  f.click(f.bar, '取消');
  assert.equal(f.bar.style.display, 'none');
  assert.equal(f.api.state(), before);
  // Cancelling can restore automatic material actions. One toolbox tap must
  // still reach the same clear entry without deselecting that material.
  f.api.toggleMenu();
  assert(f.menu.querySelector('[data-clear]'));
  assert.equal(f.api.state(), before);
});

test('a clear action already in the menu becomes disabled while another operation is pending', () => {
  const states = [
    f => { f.bar.style.display = 'flex'; },
    f => { f.sheet.style.display = 'flex'; },
    f => { f.app.classList.add('pl-pad'); },
    f => f.api.setMode({ t: 'line', pts: [[10, 20], [500, 20]] })
  ];
  for (const setup of states) {
    const f = fixture('board'); f.api.openMenu(); setup(f);
    const before = f.api.state();
    f.api.syncMenuClear();
    const clear = f.menu.querySelector('[data-clear]');
    assert.equal(clear.disabled, true);
    assert.equal(clear.title, '請先完成或取消目前操作');
    assert.equal(f.api.state(), before);
    assert.deepEqual(f.writes, []);
  }
});

test('manual clear is available for every plan selection, including notes without rooms', () => {
  const selections = [null,
    { k: 'room', rid: 11 }, { k: 'wall', rid: 11, i: 0 }, { k: 'corner', rid: 11, i: 0 },
    { k: 'op', rid: 11, oid: 21 }, { k: 'op', rid: 11, oid: 22 }, { k: 'note', id: 31 }];
  for (const selection of selections) {
    const f = fixture(null, false, selection), before = f.api.state();
    f.api.openPlanMenu();
    const clear = f.menu.querySelector('[data-clear]');
    assert(clear, JSON.stringify(selection));
    assert.equal(clear.disabled, false);
    assert.equal(clear.closest('.menu-actions').lastElementChild, clear);
    assert.equal(f.menu.querySelectorAll('button').filter(node => /^清空/.test(node.textContent)).length, 1);
    assert.equal(f.api.state(), before);
    f.click(f.menu, '清空畫布');
    assert.deepEqual(f.effects, [['plan-clear']], 'the shared entry routes to the current page');
    assert.equal(f.api.state(), before);
  }
  for (const keepNotes of [true, false]) {
    const f = fixture(null, false, null); f.api.setEmptyPlan(keepNotes);
    f.api.openPlanMenu();
    const clear = f.menu.querySelector('[data-clear]');
    assert(clear, 'empty plans keep the same discoverable entry');
    assert.equal(clear.disabled, !keepNotes);
  }
});

test('the material picker and its direction rebuild do not inherit the manual clear footer', () => {
  const f = fixture('board'), before = f.api.state();
  f.api.openMenu(); f.click(f.menu, '放材料');
  assert(f.menu.classList.contains('mats'));
  assert.equal(f.menu.querySelector('[data-clear]'), null);
  f.click(f.menu, '方向直的');
  assert(f.menu.querySelector('[data-dir="v"]'), 'the picker switched to horizontal boards');
  assert.equal(f.menu.querySelector('[data-clear]'), null);
  f.api.autoMenu();
  assert(f.menu.classList.contains('mats'), 'automatic shortcuts cannot replace a manually opened picker');
  f.api.closeMenu();
  assert.equal(f.effects[0][0], 'camera', 'cancelling restores the picker opening view');
  assert.equal(f.api.state(), before);

  const placed = fixture('board');
  placed.api.openMenu(); placed.click(placed.menu, '放材料');
  const material = placed.menu.querySelector('[data-m]');
  placed.menu.onclick({ target: material });
  assert.deepEqual(placed.effects, [['pins', 1, true]], 'choosing material preserves the neighbor and does not run cancellation');
});

test('narrow-screen page switching stays in the scrollable actions before clear', () => {
  const f = fixture(null); f.app.classList.add('pgN');
  f.api.toggleMenu();
  const pageSwitch = f.menu.querySelector('[data-qa="page"]'), clear = f.menu.querySelector('[data-clear]');
  assert(pageSwitch);
  assert(pageSwitch.closest('.menu-actions'));
  assert.equal(clear.closest('.menu-actions').lastElementChild, clear);
  f.click(f.menu, '平面圖');
  assert.deepEqual(f.effects, [['page', 'plan']]);
  assert(!f.dock.classList.contains('mopen'));
});

test('narrow-screen menu also opens the elevation page in one tap', () => {
  const f = fixture(null); f.app.classList.add('pgN');
  f.api.toggleMenu();
  const elev = f.menu.querySelector('[data-qa="elev"]');
  assert(elev && elev.closest('.menu-actions'));
  f.click(f.menu, '立面圖');
  assert.deepEqual(f.effects, [['elevation']]);
  assert(!f.dock.classList.contains('mopen'));
});

for (const selection of ['board', 'stud', 'rc', 'line', null]) {
  test(`material depth: ${selection || 'empty'} selection keeps takeoff reachable in both tool menus`, () => {
    const f = fixture(selection), before = f.api.state();
    f.api.openMenu(selection !== 'line' && selection !== null);
    const depth = f.menu.querySelectorAll('button').find(node => node.textContent === '深度');
    assert.equal(!!depth, selection === 'board' || selection === 'stud', 'only construction materials expose the material-depth action');
    f.click(f.menu, '用料');
    assert.equal(f.title(), '用料清單');
    assert.equal(f.api.state(), before, 'viewing takeoff must preserve the selected material, drawing and history');
    assert(!f.dock.classList.contains('mopen'), 'the automatic material menu must not cover the takeoff drawer');
    f.api.autoMenu();
    assert(!f.dock.classList.contains('mopen'));
    f.api.closeSheet();
    f.open(); f.click(f.sheet, '用料');
    assert.equal(f.title(), '用料清單');
    assert.equal(f.api.state(), before);
    assert(!f.dock.classList.contains('mopen'), 'launching takeoff from all tools must close the restored automatic menu');
    assert.deepEqual(f.effects, [['material-bill'], ['material-bill']]);
    assert.deepEqual(f.writes, []);
  });
}

for (const [selection, id] of [['board', 1], ['stud', 2]]) {
  test(`material depth: opening and cancelling the ${selection} drawer restores the same automatic actions`, () => {
    const f = fixture(selection), before = f.api.state();
    f.api.autoMenu(); f.click(f.menu, '深度');
    assert.equal(f.title(), '材料深度');
    assert.deepEqual(f.effects, [['material-depth', id]]);
    assert.equal(f.api.state(), before);
    assert.equal(f.dock.inert, true);
    assert(!f.dock.classList.contains('mopen'));
    f.api.autoMenu(); assert(!f.dock.classList.contains('mopen'));
    f.api.closeSheet();
    assert.equal(f.dock.inert, false);
    assert(f.menu.dataset.auto, 'closing depth restores automatic actions for the selected material');
    f.click(f.menu, '轉向');
    assert.deepEqual(f.effects, [['material-depth', id], ['rotate', id]]);
    assert.equal(f.api.state(), before);
    assert.deepEqual(f.writes, []);
  });
}
