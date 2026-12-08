'use strict';

// Exercise the shipped confirmation, history and storage callbacks. Rendering
// and the small confirmation DOM are boundaries, not substitute clear logic.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');

function shipped(name, declaration = false) {
  const start = new RegExp('^' + (declaration ? 'const ' : 'function ') + name + '\\b', 'm').exec(html);
  assert(start, 'missing shipped implementation: ' + name);
  for (let end = html.indexOf('\n', start.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(start.index, end);
    try { new vm.Script(declaration ? source : '(' + source + ')'); return source; } catch (_) {}
  }
  throw new Error('cannot extract shipped implementation: ' + name);
}

function element() {
  const classes = new Set();
  return {
    style: { display: 'none', visibility: '', setProperty() {} }, disabled: false, hidden: false,
    children: [], dataset: {}, attrs: {},
    classList: {
      contains: name => classes.has(name),
      add: (...names) => names.forEach(name => classes.add(name)),
      remove: (...names) => names.forEach(name => classes.delete(name)),
      toggle(name, force = !classes.has(name)) { force ? classes.add(name) : classes.delete(name); return force; }
    },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    contains: () => false,
    set innerHTML(value) {
      this.markup = value;
      this.children = [...value.matchAll(/<button\b[^>]*data-b="(\d+)"[^>]*>([^<]*)<\/button>/g)].map(m => ({
        textContent: m[2], dataset: { b: m[1] }, closest: () => ({ dataset: { b: m[1] } })
      }));
    },
    get innerHTML() { return this.markup || ''; }
  };
}

function fixture(page = 'sec') {
  const storage = new Map(), writes = [], timers = new Map(), messages = [];
  const nodes = Object.fromEntries(['app', 'ball', 'bar', 'sheet', 'hint', 'menu', 'vMat', 'vUndo', 'vRedo',
    'dock', 'ov', 'pov', 'pcv', 'klist', 'padEl', 'pkeys', 'sectionHead'].map(name => [name, element()]));
  let timerId = 0, now = 1000, rejectBackup = false;
  const context = vm.createContext({
    ...nodes, document: { activeElement: null, getElementById: id => nodes[id === 'section-head' ? 'sectionHead' : id] || null }, page, mode: null, nextId: 5, H: 2800, env: { room: true, RW: 3600, grid: true },
    items: [
      { id: 1, k: 'ca', w: 9, h: 1820, x: 0, y: 33, fixed: true, spec: '910', edge: 'long' },
      { id: 2, k: 'studH', stud: true, w: 27, h: 33, x: 0, y: 0, fixed: false },
      { id: 3, k: 'rc', rc: true, w: 400, h: 500, x: 3200, y: 2300, fixed: false }
    ],
    lines: [{ id: 4, pts: [[50, 80], [900, 80], [900, 500]] }],
    sel: 1, selL: 4, undoStack: [], redoStack: [], slActiveId: null, sdDepth: null, mtSourceId: null, mtRoomBounds: false,
    plan: { v: 1, T: 120, rooms: [{ id: 1, name: '客廳', closed: true, pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]] }], notes: [{ text: '保留這份原圖' }] },
    ptrace: null, psel: { rid: 1 }, pdraw: null, ppad: null, pstart: null, pstartR: null, pnd: null, povSeen: null, scPlacing: null,
    pU: [], pR: [], pK: null, pksig: null, pdirty: false, psaveT: 0, pRO: false, pLastRaw: null, pRevN: 0,
    sLast: null, sRaw: null, sRev: 0, sT: 0, sRO: false, svFail: { s: '' },
    sheetOpener: null, sheetClose: null, kpKey: null, orientTmp: null,
    Date: class extends Date { static now() { return now; } },
    setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    localStorage: { getItem: key => storage.get(key) ?? null }, lsGet: key => storage.get(key) ?? null,
    stPut: (key, value) => {
      if (rejectBackup && key === 'gz-plan-prev') return false;
      storage.set(key, value); writes.push({ key, value }); return true;
    },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pnum: value => typeof value === 'number' && Number.isFinite(value),
    esc: value => String(value), toast: message => messages.push(message), toastOff() {},
    menuOpen: () => false, closeMenu() {}, autoMenu() {}, syncMenuClear() {}, focusBack() {}, relayout() {},
    pkeyList: () => [], pgapOff() {}, pnoteOff() {}, pbarOff() {}, closePad() {}, pPadDraw() {},
    povNew: () => '', prender() {},
    pnRooms: plan => plan.rooms.length + ' 間', pping: () => '3.63',
    pexport: () => messages.push('export'), svBadge() {},
    pconflict: () => { throw Error('unexpected plan storage conflict'); },
    sconflict: () => { throw Error('unexpected section storage conflict'); },
    pnoteRO: () => {}, note() {},
    $: selector => nodes[selector.slice(1)] || null
  });
  const declarations = ['MT_KEY', 'mtFail', 'PKEY', 'PREV', 'SKEY', 'sCore', 'snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'pkeepPrev'];
  const functions = ['slState', 'slLinked', 'slCommit', 'mtReadRaw', 'mtRead', 'mtIOCurrent', 'clearCanvas', 'secClear', 'showBar', 'hideBar', 'closeSheet', 'syncBall', 'syncViews', 'syncInert', 'psync', 'ssave', 'ssaveNow',
    'pClear', 'pkeepThen', 'pprev', 'ppush', 'pquiet', 'prestore', 'pUndo', 'pRedo', 'pdone', 'psave', 'psaveNow'];
  vm.runInContext(declarations.map(name => shipped(name, true)).join('\n') + '\n' + functions.map(name => shipped(name)).join('\n') + `
    function render() { ssave(); syncViews(); }
    function fitAll() { render(); }
    sLast = sCore();
  `, context);
  const run = source => vm.runInContext(source, context);
  const state = () => JSON.parse(run('JSON.stringify({items, lines, H, env, nextId, sel, selL, mode, undoStack, redoStack, plan, psel, pdraw, pU, pR})'));
  const click = label => {
    const button = nodes.bar.children.find(button => button.textContent === label);
    assert(button, 'confirmation action is visible: ' + label);
    now += 1000;
    nodes.bar.onclick({ target: button });
  };
  const flush = () => {
    for (let round = 0; timers.size && round < 10; round++) {
      const pending = [...timers]; timers.clear();
      pending.forEach(([, callback]) => callback());
    }
    assert.equal(timers.size, 0);
  };
  return { ...nodes, run, state, click, flush, storage, writes, messages, rejectBackup: () => { rejectBackup = true; } };
}

test('mobile section clear asks first; cancel preserves drawing, selection, history and storage', () => {
  const f = fixture(), before = f.state();
  f.run('secClear()');
  assert.equal(f.bar.style.display, 'flex');
  assert.match(f.bar.innerHTML, /材料 2 個/);
  assert.match(f.bar.innerHTML, /完成面線 1 條/);
  assert.deepEqual(f.state(), before);
  assert.deepEqual(f.writes, []);
  f.click('取消'); f.flush();
  assert.equal(f.bar.style.display, 'none');
  assert.deepEqual(f.state(), before);
  assert.deepEqual(f.writes, []);
});

test('mobile section clear, undo and redo retain RC and room data and persist the resulting drawing', () => {
  const f = fixture(), before = f.state();
  f.run('redoStack.push(snapshot()); secClear()'); f.click('清空'); f.flush();
  const cleared = f.state();
  assert.deepEqual(cleared.items, before.items.filter(item => item.rc));
  assert.deepEqual(cleared.lines, []);
  for (const key of ['H', 'env', 'nextId', 'plan']) assert.deepEqual(cleared[key], before[key], key);
  assert.equal(cleared.sel, null); assert.equal(cleared.selL, null);
  assert.equal(cleared.undoStack.length, 1); assert.equal(cleared.redoStack.length, 0);
  const savedClear = JSON.parse(f.storage.get('gz-sec'));
  assert.equal(savedClear.v, 1);
  assert.deepEqual(savedClear.items, cleared.items); assert.deepEqual(savedClear.lines, []);
  assert.equal(savedClear.RW, before.env.RW); assert.equal(savedClear.H, before.H);
  f.run('doUndo()'); f.flush();
  assert.deepEqual(f.state().items, before.items); assert.deepEqual(f.state().lines, before.lines);
  assert.deepEqual(JSON.parse(f.storage.get('gz-sec')).items, before.items);
  f.run('doRedo()'); f.flush();
  assert.deepEqual(f.state().items, cleared.items); assert.deepEqual(f.state().lines, []);
  assert.deepEqual(JSON.parse(f.storage.get('gz-sec')).items, cleared.items);
});

test('mobile section clear does nothing when only RC remains, while finish lines alone can be cleared', () => {
  const f = fixture();
  f.run('items = items.filter(item => item.rc); lines = []; sel = 3; selL = null;');
  const before = f.state();
  f.run('secClear()'); f.flush();
  assert.equal(f.bar.style.display, 'none'); assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
  f.run('lines = [{id: 4, pts: [[0, 0], [100, 0]]}]; secClear()');
  assert.match(f.bar.innerHTML, /完成面線 1 條/);
  f.click('清空');
  assert.deepEqual(f.state().items, before.items); assert.deepEqual(f.state().lines, []);
  f.run('doUndo()');
  assert.deepEqual(f.state().lines, [{ id: 4, pts: [[0, 0], [100, 0]] }]);
});

test('mobile plan clear cancel leaves both plans and their backup untouched', () => {
  const f = fixture('plan'), before = f.state();
  f.run('pClear()');
  assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
  f.click('取消'); f.flush();
  assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
});

test('mobile plan clear stores its previous drawing; undo and redo preserve the section and plan metadata', () => {
  const f = fixture('plan'), before = f.state();
  f.run('pClear()'); f.click('清空'); f.flush();
  const cleared = f.state();
  assert.deepEqual(cleared.plan, { v: 1, T: 120, rooms: [] });
  assert.equal(cleared.psel, null); assert.equal(cleared.pdraw, null);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan-prev')).plan, before.plan);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).rooms, []);
  assert.deepEqual(cleared.items, before.items); assert.deepEqual(cleared.lines, before.lines);
  assert.equal(f.storage.has('gz-sec'), false);
  f.run('pUndo()'); f.flush();
  assert.deepEqual(f.state().plan, before.plan);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).rooms, before.plan.rooms);
  f.run('pRedo()'); f.flush();
  assert.deepEqual(f.state().plan, cleared.plan);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).rooms, []);
});

test('mobile plan backup failure offers recovery choices and cancelling still retains the drawing', () => {
  const f = fixture('plan'), before = f.state(); f.rejectBackup();
  f.run('pClear()'); f.click('清空');
  assert.match(f.bar.innerHTML, /沒辦法先留一份/);
  assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
  f.click('取消'); f.flush();
  assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
});

test('mobile clear entry targets the current page without changing data before confirmation', () => {
  for (const page of ['sec', 'plan']) {
    const f = fixture(page), before = f.state();
    f.run('syncBall(); syncViews(); clearCanvas()');
    assert.equal(f.bar.style.display, 'flex');
    assert.deepEqual(f.state(), before);
    assert.deepEqual(f.writes, []);
    f.click('清空'); f.flush();
    if (page === 'sec') {
      assert.deepEqual(f.state().items, before.items.filter(item => item.rc));
      assert.deepEqual(f.state().lines, []);
      assert.deepEqual(f.state().plan, before.plan);
    } else {
      assert.deepEqual(f.state().plan.rooms, []);
      assert.deepEqual(f.state().items, before.items);
      assert.deepEqual(f.state().lines, before.lines);
    }
  }
});

test('mobile clear is a no-op for empty canvases even with a retained selection', () => {
  for (const page of ['sec', 'plan']) {
    const f = fixture(page);
    f.run('syncBall(); syncViews()');
    f.run(page === 'sec' ? 'items = items.filter(item => item.rc); lines = [];' : 'plan.rooms = []; delete plan.notes;');
    const before = f.state();
    f.run('syncBall(); syncViews(); clearCanvas()'); f.flush();
    assert.equal(f.bar.style.display, 'none');
    assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
  }
});

test('mobile clear cannot interrupt a confirmation, a sheet, a drawing keypad or an unfinished draft', () => {
  for (const setup of [
    "bar.style.display = 'flex'",
    "sheet.style.display = 'flex'",
    "app.classList.add('pl-pad')",
    "mode = {t: 'line', pts: [[10, 20], [500, 20]]}"
  ]) {
    const f = fixture(); f.run(setup);
    const before = f.state(), originalPrompt = f.bar.innerHTML;
    f.run('syncBall(); syncInert(); clearCanvas()'); f.flush();
    assert.deepEqual(f.state(), before, setup);
    assert.equal(f.bar.innerHTML, originalPrompt, 'must not replace the active confirmation or draft');
    assert.deepEqual(f.writes, []);
    if (setup.includes('sheet') || setup.includes('pl-pad')) assert.equal(f.dock.inert, true);
  }
});

test('mobile plan notes remain clearable even without rooms and are restored by undo', () => {
  const f = fixture('plan'); f.run('plan.rooms = []; syncViews();');
  const before = f.state();
  f.run('clearCanvas()');
  assert.match(f.bar.innerHTML, /備註 1 則/);
  f.click('清空'); f.flush();
  assert.equal(f.state().plan.notes, undefined);
  f.run('pUndo()'); f.flush();
  assert.deepEqual(f.state().plan, before.plan);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).notes, before.plan.notes);
});

test('mobile repeat-sheet cancellation restores the toolbox and allows clearing through confirmation', () => {
  const f = fixture(); f.run('sel = 2; selL = null;');
  const before = f.state();
  // Capture the real repeat action's cancellation callback at the sheet boundary.
  // The shipped closeSheet must refresh visibility after this callback clears mode.
  f.run(shipped('startRepeat') + `
    function repDir() { return 'u'; }
    function repeatGhosts() { return []; }
    function sheetInset() { return {}; }
    function fitWork() {}
    function openSheet(title, body, onClose) {
      sheet.innerHTML = body; sheet.style.display = 'flex'; sheetClose = onClose;
      syncBall(); syncInert();
    }
    startRepeat(items[1]);
  `);
  assert.equal(f.state().mode.t, 'repeat');
  assert.equal(f.sheet.style.display, 'flex');
  assert.equal(f.ball.style.visibility, 'hidden');
  f.run('closeSheet()'); f.flush();
  assert.equal(f.sheet.style.display, 'none');
  assert.equal(f.state().mode, null);
  assert.notEqual(f.ball.style.visibility, 'hidden');
  assert.equal(f.dock.inert, false);
  assert.deepEqual(f.state(), before);
  assert.deepEqual(f.writes, []);
  f.run('clearCanvas()');
  assert.equal(f.bar.style.display, 'flex');
  assert.match(f.bar.innerHTML, /材料 2 個/);
  f.click('取消'); f.flush();
  assert.deepEqual(f.state(), before);
  assert.deepEqual(f.writes, []);
});
