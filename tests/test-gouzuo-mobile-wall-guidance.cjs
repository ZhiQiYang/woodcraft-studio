'use strict';

// Run the shipped keypad, geometry, renderer and history callbacks. The DOM,
// viewport and persistence adapters are boundaries; no wall command is replaced.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML ||
  path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');

function shipped(name, declaration = false) {
  const start = new RegExp('^' + (declaration ? 'const ' : 'function ') + name + '\\b', 'm').exec(html);
  assert(start, 'missing shipped implementation: ' + name);
  for (let end = html.indexOf('\n', start.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(start.index, end);
    try { new vm.Script(declaration ? source : '(' + source + ')'); return source; } catch (_) {}
  }
  throw new Error('cannot extract shipped implementation: ' + name);
}

function fixture({ kind = null, width = 390, height = 700, landscape = false } = {}) {
  const storage = new Map(), writes = [], timers = new Map(), frames = new Map(), messages = [];
  const doc = { activeElement: null };
  let now = 1000, timerId = 0;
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
      for (const [name, value] of Object.entries(attrs)) if (name.startsWith('data-')) this.dataset[name.slice(5)] = value;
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
  const names = ['app', 'padEl', 'bar', 'sheet', 'hint', 'planEl', 'pgridEl', 'pcv', 'pov'];
  const nodes = Object.fromEntries(names.map(name => [name, new Element()]));
  nodes.app.clientWidth = width; nodes.app.clientHeight = height;
  nodes.padEl.offsetWidth = landscape ? 312 : width; nodes.padEl.offsetHeight = 284;
  doc.body = new Element('body'); doc.activeElement = doc.body;
  const context = vm.createContext({ ...nodes, document: doc, slActiveId: null,
    plan: { v: 1, T: 120, nextId: 1, rooms: [] }, ptrace: null, ppad: null, pdraw: null, psel: null,
    pview: { s: 0.01, ox: 100, oy: 100 }, pU: [], pR: [], pK: null,
    ppadDown: null, padOpener: null, pgap: null, pstart: null, pstartR: null, pnd: null,
    pauto: null, pnotePick: false, pdirty: false, psaveT: 0, pRO: false, pLastRaw: null, pRevN: 0,
    page: 'plan', ppts: new Map(), PG: null, pkx: null,
    prq: 0, prqF: false, pBoot: 0, pN: 0, pQuick: false, povR: null, povSeen: null,
    pSumRO: null, pSb: 0, pvR: null, pWL: null, pPat: [],
    S2: Math.SQRT1_2, PING: 3.305785,
    Date: class extends Date { static now() { return now; } },
    setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: callback => { const id = ++timerId; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    W: () => width, VH: () => landscape ? height : height - 62, LS: () => landscape,
    gutL: () => 0, gutR: () => 0,
    ic: name => `<svg data-icon="${name}"></svg>`, IC: { arr: '<path/>' },
    fmt: value => Math.round(value).toLocaleString('en-US'), esc: value => String(value),
    toast: message => messages.push(message), toastOff() {}, focusBack() {},
    closeMenu() {}, menuOpen: () => false, closeSheet() {}, syncBall() {}, syncInert() {}, psync() {},
    pgapOff() {}, pnoteOff() {}, pbarOff() {}, hideBar() {}, pfollow() {}, pfitBox() {},
    klistSync() {}, refocus() {}, pchips: () => [], ptw: text => [...text].length * 8,
    pstats: () => ({ n: 0, open: [], pending: [], xn: 0, warn: [], inside: new Map() }),
    povNew: () => '',
    lsGet: key => storage.get(key) ?? null,
    stPut: (key, value) => { storage.set(key, value); writes.push({ key, value }); return true; },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pnum: value => typeof value === 'number' && Number.isFinite(value),
    pconflict: () => { throw new Error('unexpected persistence conflict'); }, pnoteRO() {}, pbak() {}
  });
  const geoStart = html.indexOf('/* ---------- 幾何 ---------- */'), geoEnd = html.indexOf('function pbox(', geoStart);
  assert(geoStart >= 0 && geoEnd > geoStart);
  const declarations = ['PKEY', 'proom', 'clampN', 'pnew', 'pbb', 'ppen', 'PDIR', 'PANG', 'pcopy', 'pdegen', 'proomPing', 'r2', 'pperimT'];
  const functions = ['slLinked', 'slCommit', 'pOutlinePoints', 'padHTML', 'padRows', 'openPad', 'closePad', 'padInfo', 'padLength', 'padPreview', 'pPadDraw', 'shake', 'padDigits', 'padKey', 'padDir', 'padSkew',
    'padWall', 'padStore', 'pRev', 'padBack', 'padClose', 'padBad', 'padNo', 'padDone', 'pfinish', 'pminW', 'pcross', 'pputR', 'pmergeClose',
    'pcloseB', 'pshouldLand', 'ppush', 'pquiet', 'prestore', 'pUndo', 'pRedo', 'pdone', 'psave', 'psaveNow', 'pbox', 'pvis', 'prender', 'pscale', 'pouter', 'playout', 'prot', 'pperim', 'pask', 'pflush'];
  vm.runInContext(html.slice(geoStart, geoEnd) + '\n' + declarations.map(name => shipped(name, true)).join('\n') + '\n' + functions.map(name => shipped(name)).join('\n'), context);
  for (const line of html.split('\n').filter(line => /^padEl\.addEventListener\('(pointerdown|click)'/.test(line))) vm.runInContext(line, context);
  const run = source => vm.runInContext(source, context);
  const state = () => JSON.parse(run('JSON.stringify({plan, pU, pR, pdraw, ppad})'));
  const persistentState = () => JSON.parse(run('JSON.stringify({plan, pU, pR})'));
  const flush = () => { for (let i = 0; timers.size && i < 10; i++) { const queue = [...timers]; timers.clear(); for (const [, callback] of queue) callback(); } assert.equal(timers.size, 0); };
  const paint = () => { for (let i = 0; frames.size && i < 10; i++) { const queue = [...frames]; frames.clear(); for (const [, callback] of queue) callback(); } assert.equal(frames.size, 0); };
  const key = q => run(`padKey(${JSON.stringify(String(q))})`);
  const type = value => { for (const digit of String(value)) key(digit); };
  const wall = (length, direction) => { if (length != null) type(length); now += 400; key(direction); };
  const text = () => nodes.padEl.querySelector('.pl-ro').querySelector('span').textContent;
  run(`openPad([0,0],${JSON.stringify(kind)})`);
  return { ...nodes, run, state, persistentState, flush, paint, storage, writes, messages, key, type, wall, text,
    tick: ms => { now += ms; },
    arrows: () => nodes.padEl.querySelectorAll('.pl-ar'),
    preview: () => JSON.parse(run('JSON.stringify(padPreview())')),
    rays: () => nodes.pcv.querySelectorAll('.pl-wall-preview'),
    click: (q, pointer = true) => { const b = nodes.padEl.querySelector(`[data-qk="${q}"]`); assert(b); const e = { target: b, detail: 1 }; if (pointer) for (const f of nodes.padEl.listeners.pointerdown || []) f(e); for (const f of nodes.padEl.listeners.click || []) f(e); }
  };
}

test('wall keypad keeps the established key order and all eight direction buttons operable', () => {
  const f = fixture();
  assert.deepEqual(f.padEl.querySelectorAll('button').map(button => button.dataset.qk),
    ['7', '8', '9', 'ul', 'u', 'ur', '4', '5', '6', 'l', 'close', 'r', '1', '2', '3', 'dl', 'd', 'dr', 'bk', '0', 'back', 'sk', 'done']);
  assert.equal(f.arrows().length, 8);
  for (const b of f.arrows()) assert.equal(b.disabled, false, b.dataset.qk);
  const before = f.persistentState();
  f.click('r', false);
  assert.deepEqual(f.persistentState(), before, 'the click that opened the keypad must not draw a wall');
  f.click('r');
  assert.equal(f.text(), '先打長度');
  assert(f.padEl.querySelector('.pl-ro').classList.contains('pl-shake'));
  assert.deepEqual(f.persistentState(), before);
});

test('wall keypad retains previous-previous length reuse and the 350 ms duplicate guard', () => {
  const f = fixture();
  f.wall(3000, 'r');
  f.type(2400); f.tick(349); f.key('d');
  assert.equal(f.state().plan.rooms[0].pts.length, 2);
  assert.equal(f.state().ppad.v, '2400');
  assert.equal(f.state().pU.length, 1);
  f.tick(1); f.key('d');
  assert.equal(f.text(), '不打數字＝跟第 1 面一樣');
  assert.equal(f.state().pU.length, 2);
  f.wall(null, 'l');
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3000, 0], [3000, 2400], [0, 2400]]);
  assert.equal(f.state().pU.length, 3);
  assert.equal(f.text(), '不打數字＝跟第 2 面一樣');
});

test('wall keypad still closes a rectangle in one step and undo/redo retain their step counts', () => {
  const f = fixture(); f.wall(3000, 'r'); f.wall(2400, 'd');
  f.key('close');
  assert.equal(f.state().ppad, null);
  assert.equal(f.state().plan.rooms[0].closed, true);
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3000, 0], [3000, 2400], [0, 2400]]);
  assert.equal(f.state().pU.length, 3);
  f.run('pUndo()');
  assert.equal(f.state().plan.rooms[0].closed, false);
  assert.equal(f.state().plan.rooms[0].pts.length, 3);
  assert.deepEqual([f.state().pU.length, f.state().pR.length], [2, 1]);
  f.run('pRedo()');
  assert.equal(f.state().plan.rooms[0].closed, true);
  assert.deepEqual([f.state().pU.length, f.state().pR.length], [3, 0]);
});

test('back and stop retain existing draft and history behavior', () => {
  const f = fixture(); f.wall(3000, 'r'); f.wall(2400, 'd');
  f.key('back');
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3000, 0]]);
  assert.deepEqual([f.state().pU.length, f.state().pR.length], [1, 1]);
  f.key('done');
  assert.equal(f.state().ppad, null); assert.equal(f.state().pdraw, null);
  assert.deepEqual([f.state().pU.length, f.state().pR.length], [1, 1]);
  assert.equal(f.state().plan.rooms[0].closed, false);
});

test('skew remains a two-input operation that creates exactly one undo step', () => {
  const f = fixture(); f.key('sk');
  f.type(3000); f.key('r');
  assert.deepEqual(f.state().ppad.sk, { L: 3000, q: 'r' });
  assert.equal(f.state().plan.rooms.length, 0); assert.equal(f.state().pU.length, 0);
  f.tick(400); f.key('d'); assert.equal(f.text(), '先打偏多少');
  f.type(400); f.key('d');
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3000, 400]]);
  assert.equal(f.state().pU.length, 1); assert.equal(f.state().ppad.sk, null);
});

test('partition mode keeps centered-wall geometry and finishes without closing a room', () => {
  const f = fixture({ kind: 'wall' });
  assert.equal(f.padEl.querySelector('[data-qk="close"]').textContent, '畫好了');
  f.wall(3000, 'r'); f.wall(2400, 'd'); f.key('close');
  assert.equal(f.state().ppad, null);
  const r = f.state().plan.rooms[0];
  assert.equal(r.kind, 'wall'); assert.equal(r.side, 'c'); assert.equal(r.closed, false);
  assert.deepEqual(r.pts, [[0, 0], [3000, 0], [3000, 2400]]);
  assert.equal(f.state().pU.length, 2);
});

test('first-wall guidance labels the pen and clearly states the two input steps', () => {
  const f = fixture(), before = f.persistentState();
  const start = f.pcv.querySelector('.pl-pen-start');
  assert(start); assert.equal(start.textContent, '起點');
  assert.equal(start.getAttribute('x'), '120'); assert.equal(start.getAttribute('y'), '80');
  assert.equal(f.text(), '① 打長度　② 點方向');
  assert(f.padEl.querySelector('.pl-ro').querySelector('span').classList.contains('pl-steps'));
  const baseFont = Number(/\.pl-ro span\{[^}]*font-size:(\d+)px/.exec(html)?.[1]);
  const stepFont = Number(/\.pl-ro span\.pl-steps\{[^}]*font-size:(\d+)px/.exec(html)?.[1]);
  assert(stepFont > baseFont && stepFont >= 15, 'first-wall instructions must be larger than the existing 12 px hint');
  f.paint(); f.flush(); assert.deepEqual(f.persistentState(), before); assert.deepEqual(f.writes, []);
  f.type(3000); f.paint();
  assert.equal(f.text(), '打室內淨尺寸，點方向');
  assert(f.pcv.querySelector('.pl-pen-start'), 'typing a length has not committed the first wall');
  f.key('r'); f.paint();
  assert.equal(f.pcv.querySelector('.pl-pen-start'), null, 'the label disappears only after the first wall is committed');
  assert.equal(f.text(), '打室內淨尺寸，點方向');
  assert.equal(f.padEl.querySelector('.pl-ro').querySelector('span').classList.contains('pl-steps'), false);
});

test('all empty direction buttons stay clickable, show the existing shake and create no history', () => {
  const f = fixture(), before = f.persistentState();
  for (const button of f.arrows()) {
    assert(button.classList.contains('pl-wait'), button.dataset.qk);
    assert.equal(button.disabled, false);
    f.click(button.dataset.qk);
    assert.equal(f.text(), '先打長度');
    assert(f.padEl.querySelector('.pl-ro').classList.contains('pl-shake'));
    assert(f.padEl.querySelector('.pl-ro').querySelector('span').classList.contains('pl-bad'));
  }
  f.paint(); f.flush(); assert.deepEqual(f.persistentState(), before); assert.deepEqual(f.writes, []);
});

test('direction appearance follows typed length, backspace and inherited length without disabling keys', () => {
  const f = fixture();
  const faded = expected => { for (const b of f.arrows()) { assert.equal(b.classList.contains('pl-wait'), expected, b.dataset.qk); assert.equal(b.disabled, false); } };
  faded(true); f.key('9'); faded(false); f.key('bk'); faded(true);
  assert.equal(f.text(), '① 打長度　② 點方向');
  f.wall(3000, 'r'); faded(true);
  f.wall(2400, 'd'); faded(false);
  assert.equal(f.text(), '不打數字＝跟第 1 面一樣');
  f.key('0'); faded(true);
  assert.equal(f.run('padLength()'), 0, 'an explicit zero must not use the inherited 3000 mm');
  assert.deepEqual(f.preview(), []);
  f.key('bk'); faded(false);
  assert.equal(f.run('padLength()'), 3000);
});

test('preview rays begin at the pen, have the entered length and leave persistent state untouched', () => {
  const f = fixture(), before = f.persistentState();
  f.run('ppad.start = [-450,750]; pPadDraw()'); f.type(1200); f.paint();
  const rays = f.preview();
  assert.deepEqual(rays.map(ray => [ray.q, ray.points]), [
    ['u', [[-450, 750], [-450, -450]]], ['d', [[-450, 750], [-450, 1950]]],
    ['l', [[-450, 750], [-1650, 750]]], ['r', [[-450, 750], [750, 750]]]
  ]);
  for (const ray of rays) assert.equal(Math.hypot(ray.points[1][0] - ray.points[0][0], ray.points[1][1] - ray.points[0][1]), 1200);
  const pen = f.pcv.querySelector('.pl-pen');
  assert.equal(pen.getAttribute('pointer-events'), 'none', 'preview lines must not intercept drawing gestures');
  assert.equal(f.rays().length, 4);
  for (const path of f.rays()) assert.equal(path.getAttribute('stroke-dasharray'), '6 5');
  f.run('padPreview()[0].points[0][0] = 999999');
  assert.deepEqual(f.state().ppad.start, [-450, 750], 'preview endpoints are not aliases of live geometry');
  f.flush(); assert.deepEqual(f.persistentState(), before); assert.deepEqual(f.writes, []);
});

test('preview omits both parallel directions but explicit same-direction extension still works', () => {
  const f = fixture(); f.wall(3000, 'r'); f.type(500); f.paint();
  assert.deepEqual(f.preview().map(ray => ray.q), ['u', 'd']);
  assert.deepEqual(f.rays().map(ray => ray.dataset.dir), ['u', 'd']);
  f.tick(400); f.key('r');
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3500, 0]], 'preview exclusion must not remove the existing extension command');
  assert.equal(f.state().pU.length, 2);
  f.wall(2400, 'd');
  assert.deepEqual(f.preview().map(ray => ray.q), ['l', 'r']);
  assert(f.preview().every(ray => Math.hypot(ray.points[1][0] - ray.points[0][0], ray.points[1][1] - ray.points[0][1]) === 3500));
});

test('a diagonal previous wall leaves all four orthogonal preview choices', () => {
  const f = fixture(); f.wall(1000, 'dr'); f.type(700);
  assert.deepEqual(f.preview().map(ray => ray.q), ['u', 'd', 'l', 'r']);
  const pen = f.state().plan.rooms[0].pts.at(-1);
  assert.deepEqual(pen, [707.1, 707.1]);
  for (const ray of f.preview()) { assert.deepEqual(ray.points[0], pen); assert(Math.abs(Math.hypot(ray.points[1][0] - pen[0], ray.points[1][1] - pen[1]) - 700) < 1e-9); }
});

test('typing and deleting repaint preview geometry on the next frame; closing clears every pen overlay', () => {
  const f = fixture(), before = f.persistentState();
  f.type(3000); f.paint();
  const path = q => f.rays().find(ray => ray.dataset.dir === q)?.getAttribute('d');
  assert.equal(path('r'), 'M100 100L130 100');
  f.key('bk'); f.paint(); assert.equal(path('r'), 'M100 100L103 100');
  f.key('bk'); f.key('bk'); f.key('bk'); f.paint();
  assert.equal(f.rays().length, 0);
  f.type(3000); f.paint(); assert.equal(f.rays().length, 4);
  f.run('closePad()'); f.paint();
  assert.equal(f.pcv.querySelector('.pl-pen'), null);
  assert.equal(f.pcv.querySelector('.pl-pen-start'), null);
  assert.equal(f.rays().length, 0);
  f.flush(); assert.deepEqual(f.persistentState(), before); assert.deepEqual(f.writes, []);
});

test('skew guidance preserves the base ray, requires a fresh offset and removes previews on cancellation', () => {
  const f = fixture(); f.key('sk');
  assert.equal(f.text(), '① 打長度　② 點方向');
  assert(f.arrows().every(b => b.classList.contains('pl-wait')));
  f.type(3000); f.paint(); assert.equal(f.rays().length, 4);
  f.key('r'); f.paint();
  assert.equal(f.text(), '往哪邊偏多少？打數字，點方向');
  assert(f.arrows().every(b => b.classList.contains('pl-wait')));
  assert.equal(f.rays().length, 0, 'the saved base is not an offset length');
  assert.equal(f.pcv.querySelector('.pl-pen').querySelectorAll('path').length, 1, 'the established skew base preview remains visible');
  assert(f.pcv.querySelector('.pl-pen-start'), 'the skew base has not yet committed a wall');
  f.type(400); f.paint(); assert.equal(f.rays().length, 4);
  f.key('back'); f.paint();
  assert.equal(f.state().ppad.sk, null); assert.equal(f.rays().length, 0);
  assert.equal(f.pcv.querySelector('.pl-pen').querySelectorAll('path').length, 0);
  assert.equal(f.state().pU.length, 0); assert.equal(f.state().plan.rooms.length, 0);
});

test('skew does not inherit an older wall length even when ordinary mode can reuse it', () => {
  const f = fixture(); f.wall(3000, 'r'); f.wall(2400, 'd');
  assert.equal(f.run('padLength()'), 3000);
  f.key('sk'); f.paint();
  assert.equal(f.run('padLength()'), 0); assert.deepEqual(f.preview(), []);
  assert(f.arrows().every(b => b.classList.contains('pl-wait')));
  f.tick(400); f.key('l');
  assert.equal(f.text(), '先打直走多長');
  assert.equal(f.state().pU.length, 2);
  f.key('sk'); f.paint();
  assert.equal(f.run('padLength()'), 3000);
  assert(f.arrows().every(b => !b.classList.contains('pl-wait')));
});

test('preview-only edits preserve an existing redo branch and do not write the plan', () => {
  const f = fixture(); f.wall(3000, 'r'); f.wall(2400, 'd'); f.run('pUndo()'); f.flush();
  const before = f.persistentState(), stored = f.storage.get('gz-plan'); f.writes.length = 0;
  f.type(1800); f.paint(); f.key('bk'); f.paint();
  f.key('sk'); f.paint(); f.key('sk'); f.paint();
  f.run('closePad()'); f.paint(); f.flush();
  assert.deepEqual(f.persistentState(), before);
  assert.deepEqual([f.state().pU.length, f.state().pR.length], [1, 1]);
  assert.deepEqual(f.writes, []); assert.equal(f.storage.get('gz-plan'), stored);
  f.run('pRedo()');
  assert.deepEqual(f.state().plan.rooms[0].pts, [[0, 0], [3000, 0], [3000, 2400]]);
});

test('partition guidance keeps centerline instructions and the same preview availability', () => {
  const f = fixture({ kind: 'wall' });
  assert.equal(f.text(), '① 打長度　② 點方向');
  f.wall(3000, 'r'); assert.equal(f.text(), '打長度（量的是牆中心），點方向');
  assert.equal(f.pcv.querySelector('.pl-pen-start'), null);
  f.wall(2400, 'd');
  assert.equal(f.text(), '打長度（量的是牆中心），點方向');
  assert.equal(f.run('padLength()'), 3000);
  assert.deepEqual(f.preview().map(ray => ray.q), ['l', 'r']);
});

test('the empty card leads with drawing the outline and retains rectangle and numeric alternatives', () => {
  const f = fixture(); f.key('done'); f.paint();
  const card = f.pov.querySelector('.pl-empty'); assert(card);
  assert.equal(card.querySelector('p').textContent, '用手指把房間的形狀畫出來，不用準');
  const buttons = card.querySelectorAll('button');
  assert.deepEqual(buttons.map(b => b.dataset.qa), ['draw', 'rect', 'numeric']);
  assert.equal(buttons[0].textContent, '畫房間輪廓');
  assert(buttons[0].classList.contains('pl-go'));
  assert.equal(buttons[1].textContent, '長方形（寬 × 深）');
  assert.equal(buttons[2].textContent, '用數字畫');
  assert.equal(buttons[2].classList.contains('pl-go'), false);
  assert.equal(buttons[1].classList.contains('pl-go'), false);
});
