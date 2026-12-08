'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { timing, sampleCount, sampleOrder, measureRedrawBatch, readSettledDOM,
  waitForStableDOM, signature, signatureDifferences, differenceExcerpt, HOOK,
} = require('../scripts/benchmark-gouzuo-mobile.cjs');

const rows = value => Array.from({ length: 20 }, () => ({ loadMs: value, redrawMs: value / 10 }));
const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test('without control noise, exactly 5% passes and a larger slowdown fails', () => {
  const boundary = timing(rows(100), rows(105), rows(100), 'loadMs');
  assert.equal(boundary.pass, true);
  assert.equal(boundary.limitPercent, 5);
  assert.equal(boundary.noisePercent, 0);
  assert.equal(timing(rows(100), rows(105.01), rows(100), 'loadMs').pass, false);
});

test('positive and negative same-source noise add five percentage points, not a percentage multiplier', () => {
  for (const control of [94.5, 105.5]) {
    const result = timing(rows(100), rows(105.77), rows(control), 'loadMs');
    assert.equal(result.pass, true, 'the former +5.77% false rejection is within observed noise');
    near(result.noisePercent, 5.5);
    near(result.controlChangePercent, control - 100);
    near(result.limitPercent, 10.5);
    assert.equal(result.controlMedianMs, control);
    assert.equal(result.samplesPerLabel, 20);
    assert.equal(timing(rows(100), rows(110.5), rows(control), 'loadMs').pass, true);
    assert.equal(timing(rows(100), rows(110.51), rows(control), 'loadMs').pass, false);
    assert.equal(timing(rows(100), rows(120), rows(control), 'loadMs').pass, false, 'a real 20% regression still fails');
    assert.equal(timing(rows(100), rows(80), rows(control), 'loadMs').pass, true);
  }
});

test('each metric uses its own medians and noise, retaining outliers in input', () => {
  const before = rows(100), after = rows(104), control = rows(100);
  after[0].loadMs = 900;
  for (const row of after) row.redrawMs = 12;
  for (const row of control) row.redrawMs = 10.5;
  assert.equal(timing(before, after, control, 'loadMs').pass, true);
  const draw = timing(before, after, control, 'redrawMs');
  assert.equal(draw.pass, false);
  near(draw.noisePercent, 5);
  near(draw.limitPercent, 10);
  assert.equal(after[0].loadMs, 900, 'the original samples are not filtered or overwritten');
});

test('missing, nonfinite, nonpositive or incomplete samples cannot yield a pass', () => {
  for (const value of [0, -1, NaN, Infinity, undefined]) {
    for (let group = 0; group < 3; group++) {
      const sets = [rows(100), rows(100), rows(100)];
      sets[group][4].loadMs = value;
      assert.throws(() => timing(...sets, 'loadMs'), /invalid .* timing/);
    }
  }
  for (const bad of [[], rows(100).slice(1), rows(100).slice(2), null]) {
    assert.throws(() => timing(rows(100), rows(100), bad, 'loadMs', 20), /incomplete .* samples/);
  }
  assert.throws(() => timing(rows(100), rows(100), rows(100), 'loadMs', 22), /incomplete/);
});

test('symmetric blocks rotate all positions and collect the exact requested count per label', () => {
  assert.deepEqual(sampleOrder(0), ['before', 'after', 'control', 'control', 'after', 'before']);
  const positions = { before: new Set(), after: new Set(), control: new Set() };
  for (let block = 0; block < 3; block++) {
    const order = sampleOrder(block);
    assert.deepEqual(order, [...order].reverse());
    order.forEach((label, index) => positions[label].add(index));
  }
  for (const indices of Object.values(positions)) assert.equal(indices.size, 6);
  for (const samples of [20, 40, 60]) {
    assert.equal(sampleCount(samples), samples);
    const count = { before: 0, after: 0, control: 0 };
    for (let block = 0; block < samples / 2; block++) for (const label of sampleOrder(block)) count[label]++;
    assert.deepEqual(count, { before: samples, after: samples, control: samples });
  }
  for (const invalid of [0, 18, 21, 20.5, NaN, Infinity]) assert.throws(() => sampleCount(invalid), /even integer/);
});

test('the actual injected batch forces layout after every draw and measures the whole batch only once', () => {
  for (const [page, iterations] of [['sec', 5], ['plan', 25]]) {
    const events = [], clocks = [100, 100 + iterations * 4];
    const overlay = { getBoundingClientRect() { events.push('rect'); return { width: 390, height: 638 }; } };
    const context = {
      window: {}, page, ov: overlay, pov: overlay,
      performance: { now() { events.push('clock'); assert(clocks.length); return clocks.shift(); } },
      render() { events.push('sec'); }, prender() { events.push('plan'); },
      document: { body: { get offsetHeight() { events.push('height'); return 700; } } },
    };
    vm.runInNewContext(HOOK, context);
    const measured = context.window.__gzBenchmark.redrawBatch();
    assert.equal(measured.iterations, iterations);
    assert.equal(measured.totalMs, iterations * 4);
    assert.equal(measured.averageMs, 4);
    assert.deepEqual(Array.from(measured.layout), [390, 638, 700]);
    assert.deepEqual(events, ['clock', ...Array.from({ length: iterations }, () => [page, 'rect', 'height']).flat(), 'clock']);
  }
  assert.throws(() => measureRedrawBatch(() => [], 1), /at least two/);
  assert.throws(() => measureRedrawBatch(() => [], 2, () => NaN), /Invalid redraw batch timing/);
});

function scheduler() {
  let id = 0;
  const frames = new Map(), timers = new Map(), delays = [];
  return {
    frames, timers, delays,
    requestFrame(fn) { const key = ++id; frames.set(key, fn); return key; },
    cancelFrame(key) { frames.delete(key); },
    setTimer(fn, delay) { const key = ++id; timers.set(key, fn); delays.push(delay); return key; },
    clearTimer(key) { timers.delete(key); },
    frame() { const pending = [...frames.values()]; frames.clear(); pending.forEach(fn => fn()); },
    expire() { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); },
  };
}

function planDOM() {
  const state = { sb: '0px', height: 27, text: '10 rooms', missing: false };
  const root = {
    get outerHTML() { return `<main><summary>${state.text}</summary><scale style="--sb:${state.sb}"></scale></main>`; },
    querySelector(selector) {
      if (state.missing) return null;
      return selector === '.pl-scale' ? { style: { getPropertyValue: () => state.sb } } : { offsetHeight: state.height };
    },
  };
  return { state, root };
}

test('a delayed ResizeObserver is awaited without changing its styles, then the complete DOM must remain stable', async () => {
  const { state, root } = planDOM(), clock = scheduler();
  const waiting = waitForStableDOM(() => readSettledDOM(root, 'plan'), clock);
  for (let i = 0; i < 3; i++) clock.frame();
  assert.equal(state.sb, '0px', 'waiting never writes app styles');
  assert.equal(clock.frames.size, 1, 'matching DOM alone cannot bypass the pending observer');
  state.sb = '33px'; // The observer now delivers the real sum height + 6.
  clock.frame();
  state.text = 'A real content change';
  clock.frame(); clock.frame();
  assert.equal(clock.frames.size, 1, 'a content change restarts the stability count');
  clock.frame();
  const result = await waiting;
  assert.equal(result.stableFrames, 2);
  assert.equal(state.text, 'A real content change');
  assert.equal(clock.frames.size, 0);
  assert.equal(clock.timers.size, 0);
  assert.deepEqual(clock.delays, [5000], 'one deadline covers the whole wait');
});

test('missing plan nodes or a permanently wrong scale offset time out and clean pending frames', async () => {
  for (const missing of [false, true]) {
    const { state, root } = planDOM(), clock = scheduler();
    state.missing = missing;
    const waiting = waitForStableDOM(() => readSettledDOM(root, 'plan'), clock);
    clock.frame(); clock.frame(); clock.frame();
    clock.expire();
    await assert.rejects(waiting, missing ? /missing .pl-scale or .pl-sum/ : /--sb has not settled/);
    assert.equal(clock.frames.size, 0);
    assert.equal(clock.timers.size, 0);
    assert.deepEqual(clock.delays, [5000]);
  }
});

test('the deadline still rejects when no animation frame ever arrives', async () => {
  const clock = scheduler();
  const waiting = waitForStableDOM(() => { throw Error('must not be called'); }, clock);
  clock.expire();
  await assert.rejects(waiting, /5000 ms: No animation frame received/);
  assert.equal(clock.frames.size, 0);
  assert.equal(clock.timers.size, 0);
});

test('real DOM and data differences remain failures even when performance is inside control noise', () => {
  const raw = { page: 'plan', counts: { items: 200, lines: 2, rooms: 10 },
    dom: '<main><span>10 rooms</span></main>', data: '{"width":4000}', svg: '<svg/>', debug: '{}' };
  const changed = { ...raw, dom: '<main><span>9 rooms</span></main>', data: '{"width":3999}' };
  assert.equal(timing(rows(100), rows(105.77), rows(94.5), 'loadMs').pass, true);
  const differences = signatureDifferences(signature(raw), signature(changed));
  assert.deepEqual(differences, ['data', 'dom']);
  assert.deepEqual(signatureDifferences(signature(raw), signature(raw)), []);
  const excerpt = differenceExcerpt(raw.dom, changed.dom);
  assert.equal(excerpt.offset, 12);
  assert.match(excerpt.before, /10 rooms/);
  assert.match(excerpt.after, /9 rooms/);
  assert.throws(() => signature({ ...raw, counts: { ...raw.counts, rooms: 9 } }), /complete benchmark fixture/);
});

// Execute the shipped resize path and the actual injected preparation together.
// Only browser layout/rendering are boundaries; padRows() is not reimplemented.
const mobileHTML = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
function shipped(name) {
  const start = mobileHTML.indexOf('function ' + name + '(');
  assert(start >= 0, 'missing shipped function: ' + name);
  for (let end = mobileHTML.indexOf('\n', start); end >= 0; end = mobileHTML.indexOf('\n', end + 1)) {
    const source = mobileHTML.slice(start, end);
    try { new vm.Script('(' + source + ')'); return source; } catch (_) {}
  }
  throw Error('cannot extract shipped function: ' + name);
}

function layoutFixture(width = 390, height = 700, page = 'plan') {
  const clock = scheduler(), events = [], writes = [], listeners = new Map(), orientationTimers = [];
  const classes = new Set(), properties = new Map();
  let grid = '', now = 0;
  const padEl = {
    classList: { contains: () => false }, offsetHeight: 260,
    style: {
      get gridTemplateRows() { return grid; },
      set gridTemplateRows(value) { grid = value; writes.push({ value, stack: new Error().stack }); events.push('pad-rows'); },
    },
  };
  const app = {
    clientHeight: height, classList: { contains: name => classes.has(name) },
    style: { setProperty: (key, value) => properties.set(key, value) },
    get outerHTML() { return `<main class="${[...classes].join(' ')}" style="${JSON.stringify([...properties])}"><div id="ppad" style="grid-template-rows:${grid}"></div><span>10 rooms</span></main>`; },
    querySelector(selector) {
      if (selector === '.pl-scale') return { style: { getPropertyValue: () => '33px' } };
      if (selector === '.pl-sum') return { offsetHeight: 27 };
      return null;
    },
    querySelectorAll: () => [],
  };
  const overlay = { getBoundingClientRect: () => ({ width, height }) };
  const context = vm.createContext({
    window: { __gz: {}, __gzPlan: {} }, app, padEl, page, pBoot: 0, ppad: null, pgap: null,
    pw: width, ph: height, lw: width, lh: height,
    W: () => width, VH: () => height, LS: () => width > height,
    applyLayout() { events.push('layout'); },
    pfitAll() { events.push('plan-fit'); }, fitAll() { events.push('sec-fit'); },
    prender() { events.push('plan-draw'); }, render() { events.push('sec-draw'); },
    ov: overlay, pov: overlay,
    document: { fonts: { status: 'loaded' }, body: { offsetHeight: height } },
    performance: { now() { events.push('clock'); return ++now; } },
    requestAnimationFrame: clock.requestFrame, cancelAnimationFrame: clock.cancelFrame,
    setTimeout(fn, delay) {
      if (delay === 60) { orientationTimers.push(fn); return -orientationTimers.length; }
      return clock.setTimer(fn, delay);
    },
    clearTimeout: clock.clearTimer,
    addEventListener(name, fn) { listeners.set(name, fn); },
    APP_VERSION: '2.7.6', H: 6000, env: { RW: 9000 }, items: Array.from({ length: 200 }, (_, id) => ({ id })),
    lines: [{ id: 201 }, { id: 202 }], nextId: 203, sdDepth: 3600,
    plan: { rooms: Array.from({ length: 10 }, (_, id) => ({ id })) },
  });
  const eventStart = mobileHTML.indexOf("addEventListener('orientationchange',");
  const eventEnd = mobileHTML.indexOf("addEventListener('keydown',", eventStart);
  assert(eventStart >= 0 && eventEnd > eventStart, 'missing shipped viewport event handlers');
  vm.runInContext(['relayout', 'pRelayout', 'padRows'].map(shipped).join('\n') + '\n' +
    mobileHTML.slice(eventStart, eventEnd) + HOOK, context);
  async function drain(promise) {
    let done = false, failure;
    promise.then(() => { done = true; }, error => { done = true; failure = error; });
    for (let i = 0; i < 60 && !done; i++) { clock.frame(); await Promise.resolve(); }
    assert(done, 'preparation must finish after the real DOM becomes stable');
    if (failure) throw failure;
    return promise;
  }
  return {
    context, clock, events, writes, classes, padEl, orientationTimers,
    drain,
    prepare: () => drain(context.window.__gzBenchmark.prepare()),
    settle: () => drain(context.window.__gzBenchmark.settle()),
    resize: () => listeners.get('resize')(),
    orientation: () => listeners.get('orientationchange')(),
    fingerprint: () => JSON.parse(JSON.stringify(signature(context.window.__gzBenchmark.signature(false)))),
  };
}

test('real preparation makes absent, early and late viewport events converge without excluding the hidden keypad', async () => {
  for (const [width, height] of [[390, 700], [320, 700], [844, 390]]) {
    let reference;
    for (const order of ['late-resize', 'late-orientation', 'none', 'early-resize']) {
      const f = layoutFixture(width, height);
      assert.equal(f.context.ppad, null);
      if (order === 'early-resize') f.resize();
      if (order === 'late-orientation') { f.orientation(); assert.equal(f.orientationTimers.length, 1); }
      await f.prepare();
      const beforeEvent = f.fingerprint();
      if (order === 'late-resize') f.resize();
      if (order === 'late-orientation') f.orientationTimers.shift()();
      await f.settle();
      assert.deepEqual(f.fingerprint(), beforeEvent, order + ' cannot mutate the prepared signature');
      if (reference) assert.deepEqual(beforeEvent, reference, order + ' must have the same complete DOM');
      else reference = beforeEvent;
      assert.equal(f.context.ppad, null, 'preparation must not open the keypad');
      assert.equal(f.classes.has('pl-pad'), false);
      assert(f.writes.length > 0, 'the real app layout must run even if no resize event arrives');
      assert(f.writes.every(write => /\bpadRows\b/.test(write.stack)), 'only the real app may write keypad row styles');
    }
  }
});

test('viewport preparation runs after boot settles and before fitting, warming or timed redraws', async () => {
  for (const page of ['sec', 'plan']) {
    const f = layoutFixture(390, 700, page);
    f.context.pBoot = 1;
    const preparation = f.context.window.__gzBenchmark.prepare();
    for (let i = 0; i < 5; i++) { f.clock.frame(); await Promise.resolve(); }
    assert.deepEqual(f.events, [], 'boot readiness must precede layout preparation');
    f.context.pBoot = 0;
    await f.drain(preparation);
    const fitIndex = f.events.indexOf(page + '-fit');
    assert.equal(f.events[0], 'layout');
    assert(fitIndex > 0);
    assert.equal(f.events.slice(fitIndex + 1).filter(event => event === page + '-draw').length, 5);
    assert(!f.events.includes('clock'), 'preparation must not enter either timed redraw clock');
    f.events.length = 0;
    f.context.window.__gzBenchmark.redrawBatch();
    assert.equal(f.events[0], 'clock');
    assert.equal(f.events.at(-1), 'clock');
    assert(!f.events.includes('layout'), 'layout preparation must stay outside the measured batch');
    assert(!f.events.includes('pad-rows'));
  }
});

test('complete signatures still reject real row-style differences in both hidden and visible keypads', async () => {
  for (const visible of [false, true]) {
    const f = layoutFixture();
    if (visible) { f.context.ppad = { mode: 'measure' }; f.classes.add('pl-pad'); }
    await f.prepare();
    const before = f.fingerprint();
    f.padEl.style.gridTemplateRows = '52px 36px repeat(4,47px)';
    await f.settle();
    assert.deepEqual(signatureDifferences(before, f.fingerprint()), ['dom'],
      (visible ? 'visible' : 'hidden') + ' keypad styles must remain in the complete DOM signature');
  }
});
