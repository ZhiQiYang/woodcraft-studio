"use strict";

// Run the shipped screen layout, viewport fit, SVG/HTML renderer and existing
// pointer delegation together. Font metrics, animation, canvas and DOM are the
// only boundaries; room geometry, dimensions and selection use shipped code.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML ||
  path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
const extractionCache = new Map();
function shipped(name, declaration = false) {
  const key = String(declaration) + ':' + name;
  if (extractionCache.has(key)) return extractionCache.get(key);
  const start = new RegExp('^' + (declaration ? '(?:const|let) ' : 'function ') + name + '\\b', 'm').exec(html);
  assert(start, 'missing shipped implementation: ' + name);
  for (let end = html.indexOf('\n', start.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(start.index, end);
    try { new vm.Script(declaration ? source : '(' + source + ')'); extractionCache.set(key, source); return source; } catch (_) {}
  }
  throw new Error('cannot extract shipped implementation: ' + name);
}
function statementAt(prefix) {
  const start = html.indexOf(prefix); assert(start >= 0, 'missing shipped event: ' + prefix);
  for (let end = html.indexOf('\n', start); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(start, end);
    try { new vm.Script(source); return source; } catch (_) {}
  }
  throw new Error('cannot extract shipped event: ' + prefix);
}
const tenCorners = [[0, 0], [4000, 0], [4000, 3000], [3750, 3000], [3750, 2800],
  [3500, 2800], [3500, 4000], [1500, 4000], [1500, 3500], [0, 3500]];
function room({ pts = tenCorners, measured = 'mixed', id = 1, name = '十面短牆' } = {}) {
  const lengths = pts.map((p, i) => Math.hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]));
  const r = { id, name, closed: true, pts: plain(pts), t: pts.map(() => 120), ops: [] };
  if (measured) r.measure = { v: 1, values: lengths.map((n, i) => measured === 'empty' || measured === 'mixed' && [0, 3, 4].includes(i) ? null : n), auto: measured === 'auto' ? [pts.length - 2, pts.length - 1] : [] };
  return r;
}
const viewports = [[390, 700, false], [320, 568, false], [844, 390, true]];
// Browser QA measurements from the embedded Rubik numeric font, in CSS px.
// These are glyph widths: the shipped adapter adds its 6px label padding and,
// for calculated walls, the 48px small label plus its 4px gap.
const rubikWidths = {
  '4,000': 43.85, '3,000': 43.65, '250': 29.01, '200': 29.55,
  '1,200': 40.8, '2,000': 43.5, '500': 29.52, '1,500': 40.77, '3,500': 43.25
};
function fixture({ width = 390, height = 700, landscape = false, rooms = [room()], selected = true, measure = true, fontWidths = null } = {}) {
  const doc = { activeElement: null }, listeners = {}, views = [], writes = [];
  let now = 1000;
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
  nodes.padEl.offsetWidth = landscape ? 312 : width;
  nodes.padEl.offsetHeight = landscape ? height : height < 700 ? 310 : 318;
  nodes.pcv.setPointerCapture = () => {};
  doc.body = new Element('body'); doc.activeElement = doc.body;
  // Keep the original synthetic font metrics, with separate real-font cases.
  const textWidth = (text, kind) => {
    if (kind === 'c' && fontWidths && Object.prototype.hasOwnProperty.call(fontWidths, String(text))) return fontWidths[String(text)];
    return [...String(text)].reduce((n, ch) => n +
      (ch.charCodeAt(0) > 255 ? kind === 's' ? 12 : 15 : /[,. ]/.test(ch) ? 4 : kind === 's' ? 7 : 9), 0);
  };
  const context = vm.createContext({ ...nodes, document: doc,
    // The legacy dimension flow has no pending section-line placement.
    scPlacing: null,
    plan: { v: 1, T: 120, nextId: rooms.length + 1, rooms: plain(rooms) }, ptrace: null,
    ppad: measure ? { mode: 'measure', rid: rooms[0].id, index: 0, v: '', gap: null } : null,
    psel: selected ? { k: 'wall', rid: rooms[0].id, i: 0 } : null,
    pview: { s: 0.1, ox: 50, oy: 80 }, pU: ['kept undo'], pR: ['kept redo'], pK: null,
    pdraw: null, pauto: null, pgap: null, pstart: null, pstartR: null, pnd: null, pnotePick: false,
    ppts: new Map(), PG: null, pkx: null, pchip: null, pchipQ: null, pup: 0, panim: 0,
    page: 'plan', prq: 0, prqF: false, pBoot: 0, pN: 0, povR: null, povSeen: null,
    pSumRO: null, pSb: 0, pvR: null, pWL: null, pPat: [], pexpB: null,
    Date: class extends Date { static now() { return now; } },
    performance: { now: () => now }, cancelAnimationFrame() {}, requestAnimationFrame() { return 1; },
    setTimeout() { return 1; }, clearTimeout() {},
    addEventListener: (type, callback) => { (listeners[type] ||= []).push(callback); },
    W: () => landscape ? width - 62 : width, VH: () => landscape ? height : height - 62, LS: () => landscape,
    gutL: () => 0, gutR: () => 0, loc: (x, y) => ({ x, y }),
    ptw: textWidth, fmt: value => Math.round(value).toLocaleString('en-US'),
    esc: value => String(value).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])),
    ic: name => `<svg data-icon="${name}"></svg>`,
    klistSync() {}, refocus() {}, psync() {}, syncBall() {}, syncInert() {},
    hideBar: () => { nodes.bar.style.display = 'none'; },
    toast() {}, closePad() {}, pAct() {}, pMeasureApply: () => { throw new Error('selection must not alter a dimension'); },
    psave: () => { writes.push('unexpected save'); },
    pgo: (v, animate) => { views.push({ v: plain(v), animate }); context.pview = plain(v); context.prender(); },
    getComputedStyle: () => ({ getPropertyValue: () => 'test-font' })
  });
  const geoStart = html.indexOf('/* ---------- 幾何 ---------- */'), geoEnd = html.indexOf('function pbox(', geoStart);
  const statsStart = html.indexOf('/* ---------- 房間之間：重疊、合計 ---------- */'), statsEnd = html.indexOf('/* ---------- 存檔、復原 ---------- */', statsStart);
  assert(geoStart >= 0 && geoEnd > geoStart && statsStart >= 0 && statsEnd > statsStart);
  const declarations = ['PKEY', 'proom', 'clampN', 'ppen', 'pperimT', 'proomPing', 'pext', 'pbusy', 'two', 'PX', 'pstamp', 'pchainName'];
  const functions = ['pbox', 'pvis', 'pinB', 'pfitBox', 'pkeep', 'pchips', 'pchipSpread', 'prender', 'playout', 'prot', 'pperim', 'pscale', 'pouter', 'pOutlinePoints', 'padPreview', 'padRows',
    'pMeasurePending', 'pMeasureHTML', 'pMeasureRoom', 'pMeasureFit', 'pMeasureDraw', 'pMeasureSelect', 'pChip', 'pkview', 'pask', 'pflush', 'pHand', 'pPinch',
    'pfonts', 'prows', 'ptotal', 'pexpDraw'];
  for (const m of html.matchAll(/^function (pDim\w*)\(/gm)) functions.push(m[1]);
  vm.runInContext(html.slice(geoStart, geoEnd) + '\n' + html.slice(statsStart, statsEnd) + '\n' +
    declarations.map(name => shipped(name, true)).join('\n') + '\n' + [...new Set(functions)].map(name => shipped(name)).join('\n'), context);
  vm.runInContext(statementAt("pov.addEventListener('pointerdown',"), context);
  vm.runInContext(statementAt("pov.addEventListener('click',"), context);
  vm.runInContext(statementAt("addEventListener('pointermove', e => { if (!pchip"), context);
  vm.runInContext(shipped('pchipUp', true), context);
  const run = source => vm.runInContext(source, context);
  const read = source => plain(run(source));
  nodes.padEl.innerHTML = run('pMeasureHTML()');
  const fit = () => { run('pMeasureFit(false)'); return read('({view:pview, bounds:pDimViewport(),chips:pchips(pview)})'); };
  const click = (element, pointer = true, point = [100, 100]) => {
    assert(element, 'expected a rendered dimension target'); now += 500;
    const event = { target: element, pointerId: 1, clientX: point[0], clientY: point[1], detail: 1 };
    if (pointer) for (const f of nodes.pov.listeners.pointerdown || []) f(event);
    for (const f of listeners.pointerup || []) f(event);
    for (const f of nodes.pov.listeners.click || []) f(event);
  };
  // Browser hit order: later HTML buttons capture their full transparent
  // rectangles before the earlier SVG, then later 14px SVG hit strokes win.
  const elementAt = point => {
    const chips = read('pchips(pview)'), byQc = new Map(chips.map(c => [c.qc, c]));
    for (const el of nodes.pov.querySelectorAll('.pl-dim-num').reverse()) {
      const b = byQc.get(el.dataset.qc).hitBounds;
      if (point[0] >= b.x0 && point[0] <= b.x1 && point[1] >= b.y0 && point[1] <= b.y1) return el;
    }
    for (const el of nodes.pov.querySelectorAll('.pl-dim-hit').reverse()) {
      const d = byQc.get(el.dataset.qc).dim, A = d.A, B = d.B, dx = B[0] - A[0], dy = B[1] - A[1];
      const t = ((point[0] - A[0]) * dx + (point[1] - A[1]) * dy) / (dx * dx + dy * dy);
      // SVG's default butt caps stop the hit stroke at the two endpoints.
      if (t >= 0 && t <= 1 && Math.hypot(point[0] - A[0] - t * dx, point[1] - A[1] - t * dy) <= 7) return el;
    }
    return null;
  };
  const snapshot = () => read('({plan,pU,pR})');
  const resize = (w, h, ls) => {
    nodes.app.clientWidth = w; nodes.app.clientHeight = h; nodes.padEl.offsetWidth = ls ? 312 : w;
    Object.defineProperty(nodes.padEl, 'offsetHeight', { configurable: true, get: () => ls ? h : nodes.app.classList.contains('pl-gapc') ? 68 : h < 700 ? 310 : 318 });
    context.W = () => ls ? w - 62 : w; context.VH = () => ls ? h : h - 62; context.LS = () => ls;
  };
  resize(width, height, landscape);
  return { ...nodes, run, read, fit, click, snapshot, views, writes, context, listeners, resize, elementAt };
}
const overlaps = (a, b) => a.x0 < b.x1 - 0.01 && a.x1 > b.x0 + 0.01 && a.y0 < b.y1 - 0.01 && a.y1 > b.y0 + 0.01;
const contains = (b, p) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1;
function within(b, safe, reason) {
  assert(b.x0 >= safe.x0 - 0.1 && b.y0 >= safe.y0 - 0.1 && b.x1 <= safe.x1 + 0.1 && b.y1 <= safe.y1 + 0.1,
    reason + ': ' + JSON.stringify({ box: b, safe }));
}
function hitsOrthogonalLine(b, [a, z]) {
  if (Math.abs(a[1] - z[1]) < 1e-8) return a[1] > b.y0 && a[1] < b.y1 && Math.max(a[0], z[0]) > b.x0 && Math.min(a[0], z[0]) < b.x1;
  assert(Math.abs(a[0] - z[0]) < 1e-8, 'this fixture is orthogonal');
  return a[0] > b.x0 && a[0] < b.x1 && Math.max(a[1], z[1]) > b.y0 && Math.min(a[1], z[1]) < b.y1;
}
// Independent screen-space check: a locally outward normal at a concave
// corner may still cross a narrow notch and put the number in another arm of
// its own room. Check the actual polygon, not just the layout's side flag.
function overlapsRoomFloor(b, polygon) {
  const inside = point => {
    let crossings = 0;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i], z = polygon[(i + 1) % polygon.length];
      if ((a[1] > point[1]) !== (z[1] > point[1])) {
        const x = a[0] + (point[1] - a[1]) * (z[0] - a[0]) / (z[1] - a[1]);
        if (x > point[0]) crossings++;
      }
    }
    return crossings % 2 === 1;
  };
  if ([[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].some(inside)) return true;
  if (polygon.some(point => contains(b, point))) return true;
  return polygon.some((a, i) => hitsOrthogonalLine(b, [a, polygon[(i + 1) % polygon.length]]));
}
function association(c, r, v) {
  const a = r.pts[c.index], b = r.pts[(c.index + 1) % r.pts.length], screen = q => [v.ox + q[0] * v.s, v.oy + q[1] * v.s];
  assert.deepEqual(c.dim.wallA, screen(a)); assert.deepEqual(c.dim.wallB, screen(b));
  const A = screen(a), B = screen(b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  for (const [anchor, end] of [[A, c.dim.A], [B, c.dim.B]]) {
    assert(Math.abs((end[0] - anchor[0]) * u[0] + (end[1] - anchor[1]) * u[1]) < 1e-6, 'ticks project to this wall inside corners');
  }
  assert(Math.abs(Math.hypot(c.dim.B[0] - c.dim.A[0], c.dim.B[1] - c.dim.A[1]) - L) < 1e-6);
  if (c.dim.leader) {
    assert.deepEqual(c.dim.leader[1], c.dim.mid, 'leader must end at this dimension midpoint');
    assert(Math.abs((c.x - c.dim.mid[0]) * u[0] + (c.y - c.dim.mid[1]) * u[1]) < 1e-6, 'label moves only along its own normal');
  } else {
    assert(Math.abs(c.x - c.dim.mid[0]) < 1e-6 && Math.abs(c.y - c.dim.mid[1]) < 1e-6);
  }
}
function inspectFit(result, r, label) {
  const { chips, view, bounds } = result;
  const floor = r.pts.map(p => [view.ox + p[0] * view.s, view.oy + p[1] * view.s]);
  assert.equal(chips.length, r.pts.length, label + ': every wall retains a dimension');
  for (const c of chips) {
    association(c, r, view);
    if (c.side === 1) assert(!overlapsRoomFloor(c.labelBounds, floor), label + `: outward wall ${c.index} number crosses the notch into its own room`);
    for (const [kind, b] of [['line and leader', c.dim.bounds], ['label', c.labelBounds], ['touch', c.hitBounds]]) within(b, bounds, label + ` wall ${c.index} ${kind}`);
    assert(c.hitBounds.x1 - c.hitBounds.x0 >= 40 - 1e-6 && c.hitBounds.y1 - c.hitBounds.y0 >= 40 - 1e-6);
    if (c.L < c.w) assert(c.dim.leader, label + ': short wall has its own leader');
    for (const other of chips) if (c.index !== other.index) {
      assert(!overlaps(c.labelBounds, other.labelBounds), label + `: labels ${c.index}/${other.index} overlap`);
      assert(![[other.dim.A, other.dim.B], ...other.dim.ticks].some(line => hitsOrthogonalLine(c.labelBounds, line)), label + `: label ${c.index} hides wall ${other.index} line`);
      // Number buttons are appended in chip order; a later transparent hit area
      // must not capture a tap on an earlier visible number.
      if (other.index > c.index) assert(!contains(other.hitBounds, [c.x, c.y]), label + `: wall ${other.index} touch area steals wall ${c.index} number`);
    }
  }
}

for (const [width, height, landscape] of viewports) for (const measured of ['empty', 'mixed', 'auto']) {
  test(`wall dimensions fit ${width}x${height} ${measured} with ten walls and three sub-300mm segments`, () => {
    const r = room({ measured }), lengths = r.pts.map((p, i) => Math.hypot(p[0] - r.pts[(i + 1) % 10][0], p[1] - r.pts[(i + 1) % 10][1]));
    assert.equal(lengths.filter(n => n < 300).length, 3);
    const f = fixture({ width, height, landscape, rooms: [r] }), before = f.snapshot();
    const result = f.fit();
    inspectFit(result, r, `${width}x${height} ${measured}`);
    if (width === 320) assert(4000 * result.view.s >= 100, 'fit must keep the 4m room at least 100px high, not shrink the shape to make labels fit');
    assert.deepEqual(f.snapshot(), before, 'fitting and rendering never change geometry, measurement or history');
    assert.deepEqual(f.writes, []);
  });
}

test('rendered dimension lines and numbers select the same correct measurement wall', () => {
  const f = fixture(); f.fit(); const before = f.snapshot();
  for (const kind of ['.pl-dim-num', '.pl-dim-hit']) for (let i = 0; i < 10; i++) {
    const target = f.pov.querySelectorAll(kind).find(el => el.dataset.qc === 'w:' + i);
    const chip = f.read('pchips(pview)').find(c => c.index === i);
    f.click(target, true, kind === '.pl-dim-hit' ? chip.dim.mid : [chip.x, chip.y]);
    assert.deepEqual(f.read('({index:ppad.index,selected:psel.i})'), { index: i, selected: i });
    assert.equal(f.padEl.querySelector('.pl-ro').querySelector('b').textContent, `第 ${i + 1} 面／共 10 面`);
    const activeLine = f.pov.querySelectorAll('.pl-wall-dim').filter(el => el.classList.contains('pl-measure-active'));
    assert.equal(activeLine.length, 1); assert.equal(activeLine[0].dataset['wall-index'], String(i));
    assert.equal(activeLine[0].getAttribute('stroke'), '#1f5fe0');
    const activeNumber = f.pov.querySelectorAll('.pl-dim-num').filter(el => el.classList.contains('pl-measure-active'));
    assert.equal(activeNumber.length, 1); assert.equal(activeNumber[0].dataset.qc, 'w:' + i);
  }
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});

test('unknown, filled and calculated dimensions retain separate visual states', () => {
  const r = room({ measured: 'mixed' }); r.measure.auto = [8, 9];
  const f = fixture({ rooms: [r] }); const result = f.fit();
  for (const c of result.chips) {
    const group = f.pov.querySelectorAll('.pl-wall-dim').find(el => el.dataset['wall-index'] === String(c.index));
    const number = f.pov.querySelectorAll('.pl-dim-num').find(el => el.dataset.qc === c.qc);
    const baseline = group.querySelector('.pl-dim-baseline');
    assert.equal(baseline.getAttribute('stroke-dasharray') != null, r.measure.values[c.index] == null);
    const positions = baseline.getAttribute('d').match(/-?[\d.]+/g).map(Number);
    const expected = [...c.dim.A, ...c.dim.B];
    positions.forEach((value, i) => assert(Math.abs(value - expected[i]) <= 0.01, 'rendered baseline belongs to this number and wall'));
    const leader = group.querySelector('.pl-dim-leader');
    assert.equal(!!leader, !!c.dim.leader);
    if (leader) {
      const coords = leader.getAttribute('d').match(/-?[\d.]+/g).map(Number);
      const expectedRoute = (c.dim.leaderPath || c.dim.leader).flat();
      assert.equal(coords.length, expectedRoute.length, 'render the complete leader route');
      coords.forEach((value, i) => assert(Math.abs(value - expectedRoute[i]) <= 0.01, 'rendered leader follows its unobstructed route to its own line'));
    }
    assert.equal(number.textContent.includes('？'), r.measure.values[c.index] == null);
    assert.equal(number.textContent.includes('算出來的'), r.measure.auto.includes(c.index));
    const style = number.getAttribute('style');
    assert(Number(style.match(/width:([\d.]+)px/)[1]) >= 40 && Number(style.match(/height:([\d.]+)px/)[1]) >= 40);
    assert.match(number.querySelector('.pl-dim-value').getAttribute('style'), new RegExp(`rotate\\(${c.a}deg\\)`));
  }
  const unknownWalls = f.pcv.querySelectorAll('.pl-measure-wall');
  assert.equal(unknownWalls.length, r.measure.values.filter(v => v == null).length);
  for (const wall of unknownWalls) {
    assert(wall.getAttribute('stroke-dasharray'), 'unmeasured room walls are visibly dashed');
    assert.equal(wall.getAttribute('stroke'), wall.dataset['wall-index'] === '0' ? '#1f5fe0' : '#2f3439');
  }
  const overlay = f.pov.querySelector('.pl-dim-lines');
  assert.match(overlay.getAttribute('style'), /pointer-events:none/);
  for (const hit of overlay.querySelectorAll('.pl-dim-hit')) assert.equal(hit.getAttribute('pointer-events'), 'stroke');
});

test('a synthetic click after a redraw does not select a dimension without its pointerdown', () => {
  const f = fixture(); f.fit();
  const target = f.pov.querySelectorAll('.pl-dim-hit').find(el => el.dataset.qc === 'w:7');
  const point = f.read('pchips(pview)').find(c => c.index === 7).dim.mid;
  f.click(target, false, point); assert.equal(f.read('ppad.index'), 0);
  f.click(target, true, point); assert.equal(f.read('ppad.index'), 7);
});

test('unselected rooms keep simplified labels and have no interactive dimension overlay', () => {
  const r = room({ pts: [[0, 0], [3000, 0], [3000, 2400], [0, 2400]], measured: false });
  const f = fixture({ rooms: [r], selected: false, measure: false });
  f.run('prender()');
  assert.equal(f.pov.querySelectorAll('.pl-dim-num').length, 0);
  assert.equal(f.pov.querySelectorAll('.pl-dim-lines').length, 0);
  assert.equal(f.pcv.querySelectorAll('.pl-dim').length, 4);
  assert(f.pcv.querySelectorAll('.pl-dim').some(el => el.textContent === '3,000'));
});

test('selected openings retain the existing three-part yellow labels and height', () => {
  for (const kind of ['d', 'w']) {
    const r = room({ pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], measured: false });
    r.ops = [{ id: 11, e: 0, k: kind, at: 500, w: 900, h: 2100, sill: kind === 'w' ? 900 : 0 }];
    const f = fixture({ rooms: [r], measure: false });
    f.run("psel={k:'op',rid:1,oid:11};pview={s:.07,ox:50,oy:160};prender()");
    const chips = f.read('pchips(pview,{bounds:null})');
    assert.deepEqual(chips.filter(c => !c.dim).map(c => c.qc), ['oa', 'ow', 'ob', 'oh']);
    assert.equal(chips.filter(c => c.dim).length, 3);
    assert(!chips.some(c => c.qc === 'w:0'), 'opening wall does not acquire a conflicting full length label');
    assert.equal(f.pov.querySelectorAll('.pl-num').length, 4);
    assert.equal(f.pcv.querySelectorAll(kind === 'd' ? '.pl-door' : '.pl-win').length, 1);
  }
});

test('a near-orthogonal wall keeps its skew amount and the diagonal overlay survives', () => {
  const r = room({ pts: [[0, 0], [4000, 40], [4000, 3000], [0, 3000]], measured: false });
  const f = fixture({ rooms: [r], measure: false });
  f.run('pview={s:.06,ox:50,oy:160};prender()');
  const first = f.read('pchips(pview,{bounds:null})[0]');
  assert.match(first.html, /斜 40/); assert.equal(first.warn, true); assert(first.a > 0);
  f.sheet.innerHTML = '<div></div>'; f.sheet.style.display = 'flex';
  f.run('pkx={el:sheet.firstElementChild,line:[[0,0],[4000,3000]]};prender()');
  assert.equal(f.pcv.querySelectorAll('.pl-kline').length, 1);
});

test('screen fitting does not affect shared image dimension output', () => {
  const r = room({ measured: 'auto' }), f = fixture({ rooms: [r] });
  const canvas = () => {
    const calls = [], properties = {};
    const ctx = new Proxy({}, {
      set(_, key, value) { properties[key] = value; calls.push(['set', key, value]); return true; },
      get(_, key) { if (key in properties) return properties[key]; if (key === 'measureText') return text => ({ width: String(text).length * 12 }); return (...args) => calls.push([key, ...args]); }
    });
    return { calls, width: 0, height: 0, getContext: () => ctx };
  };
  f.context.exportCanvas = canvas();
  const baseline = f.read('pexpDraw(exportCanvas,new Date(2026,0,2,3,4))');
  const beforeCalls = plain(f.context.exportCanvas.calls), beforeSize = [f.context.exportCanvas.width, f.context.exportCanvas.height];
  f.fit(); f.context.exportCanvas = canvas();
  const selected = f.read('pexpDraw(exportCanvas,new Date(2026,0,2,3,4))');
  assert.deepEqual(selected, baseline); assert.deepEqual(plain(f.context.exportCanvas.calls), beforeCalls);
  assert.deepEqual([f.context.exportCanvas.width, f.context.exportCanvas.height], beforeSize);
  f.run('psel=null;ppad=null'); f.context.exportCanvas = canvas();
  assert.deepEqual(f.read('pexpDraw(exportCanvas,new Date(2026,0,2,3,4))'), baseline);
  assert.deepEqual(plain(f.context.exportCanvas.calls), beforeCalls);
});


test('closing the keypad keeps all selected room dimensions inside the ordinary plan view', () => {
  const r = room({ measured: 'auto' }), f = fixture({ width: 320, height: 568, rooms: [r] }), before = f.snapshot();
  f.fit(); f.run("ppad=null;psel={k:'room',rid:1};prender();pfitBox(pbox(plan.rooms),false,.5)");
  inspectFit(f.read('({view:pview,bounds:pDimViewport(),chips:pchips(pview)})'), r, 'closed keypad');
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});

test('revealing a selected room includes dimension ticks, leaders and touch areas', () => {
  const r = room({ measured: 'auto' }), f = fixture({ rooms: [r], measure: false });
  f.run('pfitBox(pbox(plan.rooms),false,.5)');
  const before = f.snapshot();
  f.run('pview.ox-=15;pview.oy-=12;pview=pkeep(pview);prender()');
  inspectFit(f.read('({view:pview,bounds:pDimViewport(),chips:pchips(pview)})'), r, 'revealed room');
  assert.deepEqual(f.snapshot(), before);
});

test('320 × 568 量測警告時讓出尺寸位置，恢復空間後再顯示房間狀態', () => {
  const pts = [[0, 0], [3000, 0], [3000, 1000], [1000, 1000], [1000, 3000], [0, 3000]];
  const r = room({ pts, measured: 'empty', name: '' }); r.measure.values[0] = 3000;
  const f = fixture({ width: 320, height: 568, rooms: [r], fontWidths: rubikWidths }), before = f.snapshot();
  f.bar.offsetTop = 172; f.bar.style.display = 'flex';
  f.run("ppad.index=psel.i=1;ppad.v='30';ppad.warn={index:1,value:'30'}");
  assert.equal(f.fit().chips.length, 6);
  assert.match(f.pov.innerHTML, /3,000/);
  assert.doesNotMatch(f.pov.innerHTML, /尺寸未填完/);
  f.bar.style.display = 'none'; f.run("ppad.warn=null;ppad.v=''");
  f.resize(390, 844, false); f.fit();
  assert.match(f.pov.innerHTML, /尺寸未填完/);
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});

test('mismatch fitting stays above the action bar and rotation keeps dimensions outside the side keypad', () => {
  const r = room({ measured: 'mixed' }), f = fixture({ width: 320, height: 568, rooms: [r] });
  f.bar.offsetTop = 240; f.bar.style.display = 'flex'; f.run('ppad.gap={wall:0}');
  const before = f.snapshot();
  let result = f.fit(); inspectFit(result, r, 'portrait mismatch');
  assert(result.bounds.y1 < f.bar.offsetTop);
  f.resize(844, 390, true); f.bar.offsetTop = 344;
  result = f.fit(); inspectFit(result, r, 'landscape mismatch');
  assert.equal(result.bounds.x1, 844 - 312 - 8); assert(result.bounds.y1 < f.bar.offsetTop);
  assert.equal(f.app.classList.contains('pl-gapc'), false);
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});


for (const [width, height, measured] of [[390, 700, 'empty'], [390, 700, 'mixed'], [320, 568, 'auto']]) {
  test(`physical taps on all dimension midpoints and numbers select their own wall at ${width}x${height} ${measured}`, () => {
    const r = room({ measured }), f = fixture({ width, height, rooms: [r] }); f.fit(); const before = f.snapshot();
    for (const kind of ['line', 'number']) for (let i = 0; i < r.pts.length; i++) {
      const c = f.read('pchips(pview)').find(c => c.index === i);
      const point = kind === 'line' ? c.dim.mid : [c.x, c.y], target = f.elementAt(point);
      assert(target, `${kind} ${i} has a reachable DOM target`);
      f.click(target, true, point);
      assert.equal(f.read('ppad.index'), i, `${kind} ${i} at ${point} was intercepted by ${target.dataset.qc}`);
    }
    assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
  });
}

// A number's full visible surface is a target. Testing only its centre misses
// a later 40px transparent button covering the bottom/side of another number.
const visibleNumberSamples = [
  ['centre', .5, .5], ['top left', 0, 0], ['top right', 1, 0],
  ['bottom left', 0, 1], ['bottom right', 1, 1],
  ['top', .5, 0], ['right', 1, .5], ['bottom', .5, 1], ['left', 0, .5]
];
for (const [width, height, landscape] of viewports) for (const measured of ['empty', 'mixed', 'auto']) {
  test(`F1 every visible number point selects its own wall at ${width}x${height} ${measured}`, () => {
    const r = room({ measured }), f = fixture({ width, height, landscape, rooms: [r], fontWidths: rubikWidths });
    f.fit(); const before = f.snapshot();
    for (let i = 0; i < r.pts.length; i++) for (const [where, fx, fy] of visibleNumberSamples) {
      const c = f.read('pchips(pview)').find(c => c.index === i), b = c.labelBounds;
      const point = [b.x0 + 1 + (b.x1 - b.x0 - 2) * fx, b.y0 + 1 + (b.y1 - b.y0 - 2) * fy];
      assert(contains(b, point), `${where} is inside the visible number, not its transparent margin`);
      const target = f.elementAt(point);
      assert(target, `wall ${i + 1} ${where} has a reachable DOM target`);
      f.click(target, true, point);
      assert.equal(f.read('ppad.index'), i,
        `visible wall ${i + 1} number ${where} at ${point} was intercepted by ${target.dataset.qc}`);
      assert.equal(f.read('psel.i'), i, 'canvas highlight and keypad identify the same wall');
      assert.equal(f.padEl.querySelector('.pl-ro').querySelector('b').textContent, `第 ${i + 1} 面／共 10 面`);
    }
    assert.deepEqual(f.snapshot(), before, 'selecting visible text never changes measurements or history');
    assert.deepEqual(f.writes, [], 'selecting a number does not save a new project state');
  });
}

for (const [width, height, landscape] of viewports) for (const measured of ['empty', 'mixed', 'auto']) {
  test(`F4 rendered short-wall leaders avoid every other number at ${width}x${height} ${measured}`, () => {
    const r = room({ measured }), f = fixture({ width, height, landscape, rooms: [r], fontWidths: rubikWidths });
    const before = f.snapshot(), result = f.fit();
    inspectFit(result, r, `F4 ${width}x${height} ${measured}`);
    let leaders = 0;
    for (const c of result.chips) {
      if (!c.dim.leader) continue;
      leaders++;
      const points = c.dim.leaderPath || c.dim.leader;
      assert.deepEqual(points[0], c.dim.leader[0], 'leader starts at this number edge');
      assert.deepEqual(points.at(-1), c.dim.mid, 'leader ends at its own dimension line, even after a detour');
      const segments = points.slice(1).map((end, i) => [points[i], end]);
      for (const other of result.chips) if (other.index !== c.index) {
        assert(!segments.some(segment => hitsOrthogonalLine(other.labelBounds, segment)),
          `wall ${c.index + 1} leader is hidden by wall ${other.index + 1} number`);
      }
      const group = f.pov.querySelectorAll('.pl-wall-dim').find(el => el.dataset['wall-index'] === String(c.index));
      const line = group.querySelector('.pl-dim-leader');
      assert(line, 'the visible SVG contains the leader');
      const actual = line.getAttribute('d').match(/-?[\d.]+/g).map(Number), expected = points.flat();
      assert.equal(actual.length, expected.length, 'the renderer uses every route point, not the obstructed straight chord');
      actual.forEach((value, i) => assert(Math.abs(value - expected[i]) <= .01, 'SVG uses the collision-checked route'));
    }
    assert(leaders >= 3, 'the fixture exercises multiple neighbouring short-wall leaders');
    assert.deepEqual(f.snapshot(), before, 'leader routing does not alter measurements or history');
    assert.deepEqual(f.writes, []);
  });
}

test('F4 legacy skew review keeps short-wall leaders clear after a modest manual zoom', () => {
  const r = room({ measured: 'auto' });
  // A legacy editor moved just one corner. Its old values still describe the
  // original room; normalize must preserve the matching values for review.
  r.pts[1][1] = 40;
  const f = fixture({ width: 844, height: 390, landscape: true, rooms: [r], measure: false, fontWidths: rubikWidths });
  f.run(shipped('pMeasureEdges') + '\n' + shipped('pMeasureNormalize'));
  f.run('plan.rooms[0].measure=pMeasureNormalize(plan.rooms[0])');
  assert.deepEqual(f.read('plan.rooms[0].measure'), {
    v: 1, values: [null, null, 250, 200, 250, 1200, 2000, 500, 1500, 3500], auto: [8, 9], review: true
  });
  assert.equal(f.read('ppad'), null, 'legacy review uses the existing editor, not the orthogonal measurement keypad');
  const before = f.snapshot();
  // Populate the sum strip before fitting, as the real room selection does.
  // Then simulate a 15% pinch around a visible part of the room. All labels
  // still fit, but an end-to-end sideways detour is blocked at its far end.
  f.run('prender();pfitBox(pbox(plan.rooms),false,.5)');
  f.run('pview={s:pview.s*1.15,ox:480-(480-pview.ox)*1.15,oy:95-(95-pview.oy)*1.15};prender()');
  const C = f.read('pchips(pview)'), safe = f.read('pDimViewport()'), short = C.find(c => c.index === 3);
  assert(short.dim.leader, 'the 200mm wall requires a leader');
  for (const c of C) {
    within(c.bounds, safe, `legacy review wall ${c.index + 1}`);
    if (!c.dim.leader) continue;
    const P = c.dim.leaderPath || c.dim.leader;
    assert.deepEqual(P[0], c.dim.leader[0]); assert.deepEqual(P.at(-1), c.dim.mid);
    for (let i = 1; i < P.length; i++) for (const other of C) if (other.index !== c.index) {
      assert(!hitsOrthogonalLine(other.labelBounds, [P[i - 1], P[i]]),
        `legacy review wall ${c.index + 1} leader crosses wall ${other.index + 1} text`);
    }
  }
  const group = f.pov.querySelectorAll('.pl-wall-dim').find(el => el.dataset['wall-index'] === '3');
  const actual = group.querySelector('.pl-dim-leader').getAttribute('d').match(/-?[\d.]+/g).map(Number);
  const expected = (short.dim.leaderPath || short.dim.leader).flat();
  assert.equal(actual.length, expected.length);
  actual.forEach((value, i) => assert(Math.abs(value - expected[i]) <= .01));
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});

test('dimension targets keep drag-to-pan and two-finger pinch delegation without changing history', () => {
  const f = fixture(); f.fit(); const before = f.snapshot();
  const chips = f.read('pchips(pview)'), first = chips[2], point = first.dim.mid;
  const target = f.pov.querySelectorAll('.pl-dim-hit').find(el => el.dataset.qc === first.qc);
  const down = (el, id, p) => { for (const listener of f.pov.listeners.pointerdown || []) listener({ target: el, pointerId: id, clientX: p[0], clientY: p[1] }); };
  down(target, 1, point);
  assert.equal(f.read('pchip.qc'), first.qc);
  for (const listener of f.listeners.pointermove || []) listener({ pointerId: 1, clientX: point[0] + 12, clientY: point[1] + 3 });
  assert.equal(f.read('PG.t'), 'pan'); assert.equal(f.read('ppts.size'), 1);
  const second = chips[8], number = f.pov.querySelectorAll('.pl-dim-num').find(el => el.dataset.qc === second.qc);
  down(number, 2, [second.x, second.y]);
  assert.equal(f.read('PG.t'), 'pinch'); assert.equal(f.read('ppts.size'), 2);
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});


for (const [width, height, landscape] of viewports) {
  test(`measured Rubik glyph widths keep the ten-wall room readable at ${width}x${height}`, () => {
    const r = room({ measured: 'auto' }), f = fixture({ width, height, landscape, rooms: [r], fontWidths: rubikWidths }), before = f.snapshot();
    const result = f.fit();
    for (const [index, expected] of [[0, 49.85], [2, 35.01], [8, 98.77], [9, 101.25]]) {
      assert(Math.abs(result.chips[index].w - expected) < 0.001, 'use the actual measured outer label width');
    }
    inspectFit(result, r, `${width}x${height} actual Rubik font`);
    if (width === 320) {
      assert(4000 * result.view.s >= 100, 'actual Rubik glyphs must not shrink the 4m room below 100px');
      for (const kind of ['line', 'number']) for (let i = 0; i < r.pts.length; i++) {
        const c = f.read('pchips(pview)').find(c => c.index === i);
        const point = kind === 'line' ? c.dim.mid : [c.x, c.y], target = f.elementAt(point);
        assert(target, `${kind} ${i} stays reachable with the shipped font`);
        f.click(target, true, point);
        assert.equal(f.read('ppad.index'), i, `${kind} ${i} selects its own wall with measured Rubik widths`);
      }
    }
    assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
  });
}

test('numeric font loading remeasures and refits the active measurement room without changing saved state', () => {
  const widths = Object.fromEntries(Object.keys(rubikWidths).map(text => [text, [...text].reduce((n, c) => n + (c === ',' ? 4 : 9), 0)]));
  const r = room({ measured: 'auto' }), f = fixture({ width: 320, height: 568, rooms: [r], fontWidths: widths });
  let loaded = null;
  f.context.document.fonts = { addEventListener: (type, callback) => { assert.equal(type, 'loadingdone'); loaded = callback; } };
  // Load the real text cache as well as the real font listener; only canvas
  // glyph measurement is replaced with observed/synthetic font metrics.
  f.context.ptwC = new Map(); f.context.ptwM = f.context.ptw;
  f.run(shipped('ptw'));
  f.run(statementAt("try { document.fonts.addEventListener('loadingdone',"));
  f.fit(); const before = f.snapshot(), oldViewCount = f.views.length;
  assert.equal(f.read("ptwC.get('c\\u00014,000')"), 40);
  Object.assign(widths, rubikWidths);
  loaded({ fontfaces: [{ family: 'Unrelated Font' }] });
  assert.equal(f.views.length, oldViewCount, 'unrelated font events do not refit the plan');
  loaded({ fontfaces: [{ family: 'Rubik Num' }] });
  assert.equal(f.views.length, oldViewCount + 1, 'a changed numeric font refits rather than only repainting');
  assert.equal(f.read("ptwC.get('c\\u00014,000')"), 43.85, 'the stale width is replaced after the font arrives');
  const result = f.read('({view:pview,bounds:pDimViewport(),chips:pchips(pview)})');
  inspectFit(result, r, 'loaded Rubik font');
  assert(4000 * result.view.s >= 100, 'font arrival retains a readable room outline');
  loaded({ fontfaces: [{ family: 'Rubik Num' }] });
  assert.equal(f.views.length, oldViewCount + 1, 'unchanged glyph metrics do not refit again');
  assert.deepEqual(f.snapshot(), before); assert.deepEqual(f.writes, []);
});
