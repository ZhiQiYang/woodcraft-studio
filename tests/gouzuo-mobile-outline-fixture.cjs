'use strict';

// Exercise the shipped outline/measurement controllers, geometry, history and
// persistence together. Rendering, viewport fitting and the DOM are observed
// boundaries; no wall, constraint, undo or storage command is substituted.
const { script, shipped, declaration, statementAt, planGeometry, padEvents } = require('./gouzuo-mobile-source.cjs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const plain = value => JSON.parse(JSON.stringify(value));

function fixture(seed) {
  const storage = new Map(seed ? [['gz-plan', JSON.stringify(seed)]] : []);
  const writes = [], timers = new Map(), frames = new Map(), messages = [], views = [];
  const doc = { activeElement: null }; let now = 1000, timerId = 0, renders = 0, numeric = null;
  class Element {
    constructor(tag = 'div', attrs = {}) {
      this.tagName = tag.toUpperCase(); this.attrs = attrs; this.dataset = {};
      this.children = []; this.ownText = ''; this.listeners = {}; this.classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
      this.style = { display: 'none', setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
      this.clientWidth = this.offsetWidth = 300; this.clientHeight = this.offsetHeight = 46;
      this.scrollWidth = 0; this.disabled = 'disabled' in attrs;
      this.classList = {
        contains: name => this.classes.has(name),
        add: (...names) => names.forEach(name => this.classes.add(name)),
        remove: (...names) => names.forEach(name => this.classes.delete(name)),
        toggle: (name, force = !this.classes.has(name)) => { force ? this.classes.add(name) : this.classes.delete(name); return force; }
      };
      for (const [name, value] of Object.entries(attrs)) if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
    get className() { return [...this.classes].join(' '); }
    set className(value) { this.classes = new Set(value.split(/\s+/).filter(Boolean)); }
    get textContent() { return this.ownText + this.children.map(node => node.textContent).join(''); }
    set textContent(value) { this.children = []; this.ownText = String(value); }
    set innerHTML(value) {
      this.markup = value; this.children = []; this.ownText = ''; const stack = [this];
      for (const token of value.match(/<!--[^]*?-->|<[^>]+>|[^<]+/g) || []) {
        if (token.startsWith('<!--')) continue;
        if (/^<\//.test(token)) { if (stack.length > 1) stack.pop(); continue; }
        const start = /^<([\w-]+)\b([^>]*)>/.exec(token);
        if (start) {
          const attrs = {};
          for (const attr of start[2].matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) attrs[attr[1]] = attr[2] || '';
          const node = new Element(start[1], attrs); node.parentNode = stack.at(-1); stack.at(-1).children.push(node);
          if (!/\/$/.test(start[2]) && !/^(input|img|br|hr|meta|link)$/i.test(start[1])) stack.push(node);
        } else stack.at(-1).ownText += token;
      }
    }
    get innerHTML() { return this.markup || ''; }
    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.firstChild; }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    matches(selector) {
      if (selector.includes(',')) return selector.split(',').some(choice => this.matches(choice.trim()));
      if (/^[a-z]+$/i.test(selector)) return this.tagName === selector.toUpperCase();
      const attr = /^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/.exec(selector);
      if (attr) return attr[1] in this.attrs && (attr[2] == null || this.attrs[attr[1]] === attr[2]);
      const cls = /^(\w+)?\.([\w-]+)$/.exec(selector);
      return !!cls && (!cls[1] || this.tagName === cls[1].toUpperCase()) && this.classes.has(cls[2]);
    }
    closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector) || null; }
    querySelectorAll(selector) {
      const found = [], choices = selector.split(',');
      const walk = node => { for (const child of node.children) { if (choices.some(choice => child.matches(choice.trim()))) found.push(child); walk(child); } };
      walk(this); return found;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    setAttribute(name, value) { this.attrs[name] = String(value); if (name === 'class') this.className = String(value); }
    getAttribute(name) { return this.attrs[name] ?? null; }
    removeAttribute(name) { delete this.attrs[name]; }
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    focus() { doc.activeElement = this; }
  }

  const names = ['app', 'padEl', 'bar', 'sheet', 'hint', 'planEl', 'pgridEl', 'pcv', 'pov', 'pkeys', 'vUndo', 'vRedo', 'ball', 'klist', 'dock', 'ov'];
  const nodes = Object.fromEntries(names.map(name => [name, new Element()]));
  nodes.app.clientWidth = 390; nodes.app.clientHeight = 700;
  nodes.padEl.offsetWidth = 390; nodes.padEl.offsetHeight = 284;
  nodes.pcv.setPointerCapture = () => {};
  doc.body = new Element('body'); doc.activeElement = doc.body;
  const context = vm.createContext({ ...nodes, document: doc, slActiveId: null,
    // No section placement is active in these existing outline/measurement flows.
    scPlacing: null,
    plan: { v: 1, T: 120, nextId: 1, rooms: [] }, ppad: null, pdraw: null, psel: null, ptrace: null,
    pview: { s: 0.1, ox: 40, oy: 80 }, pU: [], pR: [], pK: null,
    ppadDown: null, padOpener: null, pgap: null, pstart: null, pstartR: null, pnd: null,
    pauto: null, pnotePick: false, pdirty: false, psaveT: 0, pRO: false, pLastRaw: null, pRevN: 0,
    page: 'plan', ppts: new Map(), PG: null, pkx: null, pchip: null, pchipQ: null,
    ptap: 0, ptapP: null, pup: 0, panim: 0, pksig: '', prq: 0, prqF: false, pBoot: 0,
    pN: 0, pQuick: false, povR: null, povSeen: null, pbarOn: false,
    Date: class extends Date { static now() { return now; } },
    performance: { now: () => now },
    setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: callback => { const id = ++timerId; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    W: () => 390, VH: () => 638, LS: () => false,
    gutL: () => 0, gutR: () => 0, loc: (x, y) => ({ x, y }),
    ic: name => `<svg data-icon="${name}"></svg>`, IC: { arr: '<path/>' },
    fmt: value => Math.round(value).toLocaleString('en-US'), esc: value => String(value),
    toast: message => messages.push(message), toastOff() {}, focusBack() {},
    closeMenu() {}, menuOpen: () => false, closeSheet: () => { nodes.sheet.style.display = 'none'; },
    openSheet: (title, body, onClose) => { nodes.sheet.innerHTML = `<div class="sh"><h2>${title}</h2></div><div class="sb">${body}</div>`;
      nodes.sheet.style.display = 'flex'; nodes.sheet.onClose = onClose; },
    // Numeric rendering is a boundary; pChip, plenTry, the commit callback,
    // normalization, history and storage remain the shipped implementations.
    keypad: (title, initial, presets, onOK, onCancel, ext) => { numeric = { title, initial, presets, onOK, onCancel, ext };
      nodes.sheet.innerHTML = `<div class="sh"><h2>${title}</h2></div><div class="sb"></div>`; nodes.sheet.style.display = 'flex'; },
    kT: title => title, pkview: () => () => {}, plift: () => null, pgapAfter() {},
    syncBall() {}, syncInert() {}, syncMenuClear() {}, refocus() {}, klistSync() {},
    pgapOff() {}, pnoteOff() {}, pbarOff() {}, pfollow() {}, swallowClick() {},
    showBar: (text, buttons, options) => { nodes.bar.style.display = 'flex'; nodes.bar.textContent = text; nodes.bar.actions = buttons; nodes.bar.options = options; },
    hideBar: () => { nodes.bar.style.display = 'none'; nodes.bar.actions = []; },
    pfitBox: (...args) => { views.push(plain(args)); },
    pgo: value => { context.pview = plain(value); },
    pfitAbove: (...args) => { views.push(plain(args)); },
    // View fitting is a boundary here; the real dimensions/viewport integration
    // is covered by test-gouzuo-mobile-wall-dim-flow.cjs.
    pDimFitView: (...args) => { views.push(plain(args)); return plain(context.pview); },
    pfitAll: () => {}, preveal: () => {}, pzoomSel: () => false,
    prender: () => { renders++; }, pfastOK: () => false,
    lsGet: key => storage.get(key) ?? null,
    stPut: (key, value) => { storage.set(key, value); writes.push({ key, value }); return true; },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pconflict: () => { throw new Error('unexpected persistence conflict'); }, pnoteRO() {}, pbak() {}, pbakMigrate() {}, bootMsg: value => messages.push(value)
  });
  const geometry = planGeometry(true);
  const declarations = ['PKEY', 'proom', 'plive', 'clampN', 'pnew', 'PDIR', 'PANG', 'pcopy', 'pdegen', 'proomPing', 'PLIM', 'pnum', 'pbusy'];
  const functions = ['slLinked', 'slCommit', 'slRefresh', 'slSelect', 'slPlanOK', 'scEligible', 'padRows', 'closePad', 'pPadDraw', 'padDigits', 'padKey', 'shake', 'padDone', 'padBad', 'pfinish', 'pkeyList', 'psync', 'pKey',
    'pminW', 'pcross', 'pputR', 'ppush', 'punpush', 'pquiet', 'prestore', 'pUndo', 'pRedo', 'pdone',
    'psave', 'psaveNow', 'pload', 'proomOK', 'pnotesOK', 'pcheck', 'pvis', 'pDimViewport', 'pinB', 'pclamp', 'pask', 'pflush',
    'pcvDown', 'pPinch', 'pHand', 'phit', 'pwallAt', 'pChip'];
  for (const match of script.matchAll(/^function (p(?:Trace|Measure|Outline)\w*)\(/gm)) {
    if (!geometry.includes('function ' + match[1] + '(')) functions.push(match[1]);
  }
  const defs = [...new Set(functions)].map(shipped);
  vm.runInContext(geometry + '\n' + declarations.map(declaration).join('\n') + '\n' + defs.join('\n'), context);
  vm.runInContext(statementAt("pcv.addEventListener('pointermove',"), context);
  vm.runInContext(declaration('pupH'), context);
  vm.runInContext(padEvents(), context);
  const run = source => vm.runInContext(source, context);
  const state = () => plain(run('({plan, pU, pR, pdraw, ppad, ptrace})'));
  const flush = () => { for (let i = 0; timers.size && i < 20; i++) { const queue = [...timers]; timers.clear(); for (const [, callback] of queue) callback(); } assert.equal(timers.size, 0); };
  const key = q => run(`padKey(${JSON.stringify(String(q))})`);
  const type = value => { for (const digit of String(value)) key(digit); };
  const choose = index => run(`pMeasureSelect(${index})`);
  const apply = (value, index) => { if (index != null) choose(index); type(value); key('next'); };
  const read = expression => plain(run(expression));
  const down = (id, x, y) => run(`pcvDown({pointerId:${id},clientX:${x},clientY:${y},timeStamp:${now}})`);
  const move = (id, x, y, dt = 70) => { now += dt; for (const fn of nodes.pcv.listeners.pointermove || []) fn({ pointerId: id, clientX: x, clientY: y, timeStamp: now }); };
  const up = (id, x, y, type = 'pointerup') => { now += 30; return run(`pupH({pointerId:${id},clientX:${x},clientY:${y},timeStamp:${now},type:${JSON.stringify(type)}})`); };
  if (seed) run('pload()');
  return { ...nodes, run, read, state, flush, storage, writes, messages, views, key, type, choose, apply, down, move, up,
    tick: ms => { now += ms; }, renders: () => renders,
    stats: () => read('({n:pstats(plan.rooms).n,P:pstats(plan.rooms).P,M:pstats(plan.rooms).M})'),
    snapshot: () => read('plan'),
    numeric: () => numeric,
    acceptNumeric: value => { assert(numeric, 'the wall editor must be open'); const editor = numeric;
      assert.equal(editor.ext?.check?.(value) || '', '', 'the real wall-length validation must accept the chosen value');
      numeric = null; nodes.sheet.style.display = 'none'; editor.onOK(value); },
    sheetClick: text => { const button = nodes.sheet.querySelectorAll('button').find(b => b.textContent === text);
      assert(button, 'missing sheet action: ' + text); assert.equal(typeof nodes.sheet.onclick, 'function'); nodes.sheet.onclick({ target: button }); },
    confirm: text => { const action = nodes.bar.actions.find(a => a[0] === text); assert(action, 'missing confirmation ' + text); action[1](); }
  };
}

const rectangle = [[0, 0], [3000, 0], [3000, 2400], [0, 2400]];
const outline = f => { f.run('pOutlineStart()'); f.run(`pOutlineCommit(${JSON.stringify(rectangle)})`); };
const lengths = room => room.pts.map((p, i) => Math.hypot(room.pts[(i + 1) % room.pts.length][0] - p[0], room.pts[(i + 1) % room.pts.length][1] - p[1]));

module.exports = { fixture, outline, rectangle, lengths, plain };
