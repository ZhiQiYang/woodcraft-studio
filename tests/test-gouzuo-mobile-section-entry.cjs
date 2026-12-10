'use strict';

// Run the shipped menu callbacks, page switch, placement and section geometry.
// DOM layout, rendering and storage are boundaries; no placement rule is mocked.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));
function shipped(name, kind = 'function') {
  const match = new RegExp('^' + kind + ' ' + name + (kind === 'function' ? '\\(' : '\\b'), 'm').exec(html);
  assert(match, 'missing shipped function: ' + name);
  for (let end = html.indexOf('\n', match.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(match.index, end);
    try { new vm.Script(kind === 'function' ? '(' + source + ')' : source); return source; } catch (_) {}
  }
  throw Error('cannot extract shipped function: ' + name);
}

const room = (id = 1, x = 0, extra = {}) => ({
  id, name: id === 1 ? '客廳' : '廚房', closed: true,
  pts: [[x, 0], [x + 4000, 0], [x + 4000, 3000], [x, 3000]],
  t: [120, 120, 120, 120], ops: [], ...extra
});
const incomplete = () => room(3, 10000, { measure: { v: 1, values: [4000, null, 4000, null], auto: [] } });
const noop = () => {};

function buttons(markup) {
  return [...markup.matchAll(/<button\b([^>]*)>([^]*?)<\/button>/g)].map(match => {
    const attrs = Object.fromEntries([...match[1].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map(a => [a[1], a[2] ?? '']));
    const dataset = Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v]));
    return { attrs, dataset, disabled: 'disabled' in attrs, text: match[2].replace(/<[^>]*>/g, ''),
      getAttribute: key => attrs[key] ?? null,
      closest(selector) { return selector === '[data-qm]' && 'qm' in dataset || selector === '[data-a]' && 'a' in dataset ? this : null; }
    };
  });
}

function fixture(rooms = [room(), room(2, 5000)]) {
  const effects = [], writes = [], undo = [];
  const element = () => { const classes = new Set(); return { style: { display: 'none' }, dataset: {}, innerHTML: '', onclick: null,
    classList: { contains: key => classes.has(key), add: key => classes.add(key), remove: key => classes.delete(key),
      toggle: (key, value) => value ? classes.add(key) : classes.delete(key) } }; };
  const menu = element(), bar = element(), sheet = element();
  const context = vm.createContext({
    console, plan: { v: 1, T: 120, nextId: 4, rooms: plain(rooms) }, psel: null, ptrace: null, pstart: null,
    scPlacing: null, scAxis: 'h', slActiveId: null, pview: { s: .1, ox: 20, oy: 30 }, page: 'plan',
    items: [{ id: 9, k: 'studH', x: 10, y: 20, w: 33, h: 27 }], lines: [{ id: 10, pts: [[0, 0], [100, 0]] }],
    sel: null, selL: null, mode: null, env: { room: false, RW: 3600 }, H: 2800, nextId: 11, undoStack: ['legacy-undo'], redoStack: ['legacy-redo'],
    app: element(), menu, bar, sheet, scrim: element(), dock: element(), hint: element(), toastEl: element(), vPage: element(),
    document: { title: '構作 手機版 v2.7.5' }, location: { hash: '#sec' }, history: { replaceState: noop },
    toastT: 0, anim: 0, panim: 0, pts: new Map(), ppts: new Map(), g: null, chipDown: null, pchip: null,
    ppad: null, pnotePick: false, pnd: null, PG: null, pdraw: null, pseen: true, sHome: false,
    clearTimeout: noop, cancelAnimationFrame: noop, localStorage: { setItem: (...args) => writes.push(args) },
    W: () => 390, VH: () => 700, LS: () => false, ic: () => '', esc: value => String(value),
    pisW: r => r?.kind === 'wall', mtCanSave: () => true, mtSourceEntry: () => null,
    toast: message => effects.push(['toast', message]),
    showBar(text, actions) { bar.style.display = 'flex'; bar.text = text; bar.actions = actions; },
    hideBar() { bar.style.display = 'none'; },
    closeMenu: () => effects.push(['close-menu']), closeSheet: noop, showPanel: noop,
    pfitAbove: rooms => effects.push(['fit-rooms', rooms.map(r => r.id)]), scFit: c => effects.push(['fit-cut', c.id]),
    ppush: () => undo.push(JSON.stringify(context.plan)),
    pdone: message => effects.push(['done', message]),
    prender: noop, psync: noop, pRelayout: noop, pfitAll: noop, render: noop, relayout: noop,
    syncBall: noop, pageKey: noop, scHeader: noop, syncViews: noop, closePad: noop, pndCancel: noop, psaveNow: noop,
    openGlobalTools: noop, openMaterials: noop, startLine: noop, openTemplates: noop, openRoom: noop, openSite: noop,
    mtSaveDialog: noop, mtUpdateCurrent: noop, sdOpenBill: noop, scMenu: noop, scBack: noop,
    openOrient: noop, fitHome: noop, fitAll: noop, setBall: noop,
    pOutlineStop: noop, isBoard: () => false, rotate: noop, startRepeat: noop, sdOpenItem: noop,
    scOverflow: () => false, scOverflowMenu: noop,
    effects, writes
  });
  const geometry = html.slice(html.indexOf('/* ---------- 剖面線幾何 ---------- */'), html.indexOf('/* ---------- 剖面線幾何結束 ---------- */'));
  vm.runInContext(`const proom=id=>plan.rooms.find(r=>r.id===id);
    ${geometry}
    ${['pA', 'pMeasurePending', 'scEligible', 'scGet', 'scSelected', 'scName', 'slLabel', 'scStart', 'scPlace', 'scAction', 'pAct',
      'pMenuContent', 'openPlanMenu', 'openMenu', 'switchPage', 'pKey'].map(name => shipped(name)).join('\n')}`, context);
  const run = source => vm.runInContext(source, context), get = source => plain(run(source));
  const state = () => get('({plan,items,lines,env,H,nextId,undoStack,redoStack})');
  function click(label) {
    const button = buttons(menu.innerHTML).find(b => b.text === label);
    assert(button, 'missing visible menu action: ' + label);
    assert(!button.disabled, 'the actual button must receive the tap: ' + label);
    menu.onclick({ target: button }); return button;
  }
  const tap = (x, y) => { context.point = { x: x * context.pview.s + context.pview.ox, y: y * context.pview.s + context.pview.oy }; run('scPlace(point)'); };
  return { context, run, get, state, click, tap, effects, writes, undo, menu, bar, buttons: () => buttons(menu.innerHTML) };
}

test('unselected plan toolbox exposes section next to partition without modifying the plan', () => {
  const f = fixture(), before = f.state(); f.run('openPlanMenu()');
  const list = f.buttons(), cut = list.findIndex(b => b.text === '剖面線'), partition = list.findIndex(b => b.text === '隔間牆');
  assert(cut >= 0, 'section entry is discoverable without selecting a room');
  assert.equal(cut, partition + 1);
  assert.equal(list[cut].disabled, false);
  assert.notEqual(list[cut].getAttribute('aria-disabled'), 'true');
  assert.deepEqual(f.state(), before); assert.equal(f.run('psel'), null); assert.deepEqual(f.writes, []);
});

test('an unavailable section entry stays visible and explains what must be completed when tapped', () => {
  const unavailable = [[], [room(1, 0, { closed: false })], [incomplete()],
    [room(1, 0, { kind: 'wall' })], [room(1, 0, { measure: { v: 1, values: [4000, 3000, 4000, 3000], auto: [], review: true } })]];
  for (const rooms of unavailable) {
    const f = fixture(rooms), before = f.state(); f.run('openPlanMenu()');
    const b = f.buttons().find(b => b.text === '剖面線'); assert(b, JSON.stringify(rooms));
    assert.equal(b.getAttribute('aria-disabled'), 'true');
    f.click('剖面線');
    assert.equal(f.effects.at(-1)[1], '先把房間圍好、填完尺寸，再畫剖面線');
    assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none');
    assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
  }
});

test('unavailable-room guidance takes precedence over detached-section capacity', () => {
  const f = fixture([]);
  f.run('plan.sections=Array.from({length:200},(_,i)=>({id:i+1,label:String(i+1),detached:true}))');
  const before = f.state(); f.run('openPlanMenu()');
  const button = f.buttons().find(b => b.text === '剖面線');
  assert.equal(button.getAttribute('aria-disabled'), 'true');
  f.click('剖面線');
  assert.equal(f.effects.at(-1)[1], '先把房間圍好、填完尺寸，再畫剖面線');
  assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none');
  assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
});

test('global placement enters the existing prompt and creates the section in the room actually tapped', () => {
  const f = fixture([room(), incomplete(), room(2, 5000)]), before = f.state();
  f.run('openPlanMenu()'); f.click('剖面線');
  assert.equal(f.bar.text, '點房間裡要切的位置'); assert.equal(f.bar.style.display, 'flex');
  assert.notEqual(f.run('scPlacing'), null); assert.equal(f.run('psel'), null);
  assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
  assert.deepEqual(f.effects.find(e => e[0] === 'fit-rooms')[1], [1, 2], 'all usable rooms remain available for the location tap');
  f.tap(6500, 900);
  assert.equal(f.run('plan.sections.length'), 1); assert.equal(f.run('plan.sections[0].rid'), 2);
  assert.deepEqual(f.get('plan.sections[0].at'), [6500, 900]);
  assert.equal(f.run('plan.sections[0].section.RW'), 4000);
  assert.equal(f.run('plan.sections[0].resolvedDepth'), 2100);
  assert.deepEqual(f.get('psel'), { k: 'section', rid: 2, sid: 1 });
  assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none'); assert.equal(f.undo.length, 1);
  assert.deepEqual(JSON.parse(f.undo[0]), before.plan, 'one undo snapshot retains the complete pre-placement plan');
});

test('outside taps leave generic placement active and a later valid tap creates exactly one section', () => {
  const f = fixture(), before = f.state(); f.run('scStart()');
  for (const point of [[-100, 1000], [4500, 1000], [9500, 3200], [0, 1000]]) {
    f.tap(...point);
    assert.equal(f.effects.at(-1)[1], '點在房間裡面');
    assert.notEqual(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'flex');
    assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
  }
  f.tap(1000, 1000); assert.equal(f.run('plan.sections.length'), 1); assert.equal(f.run('plan.sections[0].rid'), 1);
  assert.equal(f.undo.length, 1);
});

test('room picking respects the actual concave interior and excludes unfinished rooms', () => {
  const lRoom = room(1, 0, { pts: [[0, 0], [4000, 0], [4000, 1000], [1500, 1000], [1500, 3000], [0, 3000]] });
  const f = fixture([lRoom, incomplete()]), before = f.state(); f.run('scStart()');
  for (const point of [[3000, 2000], [11000, 1000]]) {
    f.tap(...point); assert.equal(f.run('(plan.sections||[]).length'), 0);
    assert.notEqual(f.run('scPlacing'), null); assert.deepEqual(f.state(), before);
  }
  f.tap(700, 2000); assert.equal(f.run('plan.sections[0].rid'), 1); assert.equal(f.run('plan.sections[0].section.RW'), 1500);
});

test('nested room taps choose the smaller usable room regardless of array or winding order', () => {
  const inner = room(2, 0, { pts: [[1000, 1000], [1000, 2000], [2000, 2000], [2000, 1000]] });
  for (const rooms of [[room(), inner], [inner, room()]]) {
    const f = fixture(rooms); f.run('scStart()'); f.tap(1500, 1500);
    assert.equal(f.run('plan.sections[0].rid'), 2); assert.equal(f.run('plan.sections[0].section.RW'), 1000);
    assert.deepEqual(f.get('plan.rooms'), rooms, 'hit ordering must not reorder persisted rooms');
  }
});

test('global placement keeps the current vertical cut direction and converts the viewport tap', () => {
  const f = fixture(); f.run('scAxis="v";pview={s:.07,ox:-83,oy:56};scStart()'); f.tap(6100, 1700);
  assert.equal(f.run('plan.sections[0].axis'), 'v'); assert.equal(f.run('plan.sections[0].rid'), 2);
  const at = f.get('plan.sections[0].at'); assert(Math.abs(at[0] - 6100) < 1e-6); assert(Math.abs(at[1] - 1700) < 1e-6);
  assert.equal(f.run('plan.sections[0].section.RW'), 3000);
});

test('cancel and Escape abandon generic placement without creating fields or history', () => {
  for (const cancel of ['button', 'escape']) {
    const f = fixture(), before = f.state(); f.run('scStart()');
    assert.notEqual(f.run('scPlacing'), null);
    if (cancel === 'button') f.bar.actions.find(a => a[0] === '取消')[1]();
    else f.run('pKey({key:"Escape",target:null})');
    assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none');
    assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0); assert.equal(f.run('plan.sections'), undefined);
  }
});

test('selected-room entry remains fixed to that room and keeps the existing actions', () => {
  const f = fixture(); f.run('psel={k:"room",rid:1};openPlanMenu()');
  assert.equal(f.buttons().filter(b => b.text === '剖面線').length, 1);
  for (const text of ['名稱', '牆厚', '看這間', '看全部', '刪除']) assert(f.buttons().some(b => b.text === text), text);
  f.click('剖面線'); assert.equal(f.run('scPlacing'), 1);
  f.tap(6500, 1000); assert.equal(f.run('(plan.sections||[]).length'), 0); assert.equal(f.run('scPlacing'), 1);
  assert.match(f.effects.at(-1)[1], /這間房間裡/);
  f.tap(1000, 1000); assert.equal(f.run('plan.sections[0].rid'), 1); assert.equal(f.undo.length, 1);
});

test('unlinked section toolbox switches page and starts the same flow without touching its drawing', () => {
  const f = fixture(); f.run('page="sec";psel={k:"room",rid:1};openMenu()'); const before = f.state();
  f.click('從平面圖切剖面');
  assert.equal(f.run('page'), 'plan'); assert.equal(f.run('psel'), null);
  assert.notEqual(f.run('scPlacing'), null, 'the page switch must not clear the newly started operation');
  assert.equal(f.bar.text, '點房間裡要切的位置'); assert.equal(f.bar.style.display, 'flex');
  assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
  assert.deepEqual(f.writes, [['gz-page', 'plan']], 'navigation must not save or replace the independent section');
  f.tap(6500, 1000); assert.equal(f.run('plan.sections[0].rid'), 2);
  for (const key of ['items', 'lines', 'env', 'H', 'nextId', 'undoStack', 'redoStack']) assert.deepEqual(f.state()[key], before[key], key);
});

test('section bridge works from either toolbox opening when an unlinked drawing has usable rooms', () => {
  const cases = [{ rooms: [], active: null }, { rooms: [incomplete()], active: null },
    { rooms: [room()], active: 8 }, { rooms: [room()], active: null, auto: true }, { rooms: [room()], active: null, auto: false }];
  for (const c of cases) {
    const f = fixture(c.rooms); f.context.slActiveId = c.active;
    f.run(`page="sec";openMenu(${!!c.auto})`); const before = f.state(), available = c.auto !== undefined;
    assert.equal(f.buttons().some(b => b.text === '從平面圖切剖面'), available, JSON.stringify(c));
    if (available) { f.click('從平面圖切剖面'); assert.equal(f.run('page'), 'plan');
      assert.equal(f.bar.text, '點房間裡要切的位置'); assert.deepEqual(f.state(), before); }
  }
});

test('section capacity protection still applies to both global and selected-room entry', () => {
  for (const selected of [false, true]) {
    const f = fixture(); f.run('plan.sections=Array.from({length:200},(_,i)=>({id:i+1,label:String(i+1)}))'); const before = f.state();
    f.run(selected ? 'scStart(proom(1))' : 'scStart()');
    assert.equal(f.run('scPlacing'), null); assert.match(f.effects.at(-1)[1], /最多 200 張剖面/);
    assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0);
  }
});

test('a note inside a room forwards the placement touch to the canvas without moving the note', () => {
  const f = fixture();
  const start = html.indexOf("pov.addEventListener('pointerdown', e => { const b = e.target.closest('[data-nid]')");
  const end = html.indexOf("\naddEventListener('pointermove'", start);
  assert(start >= 0 && end > start, 'missing shipped note pointerdown listener');
  Object.assign(f.context, {
    pov: { addEventListener(type, handler) { assert.equal(type, 'pointerdown'); f.context.noteDown = handler; } },
    pcv: { setPointerCapture: noop }, loc: (x, y) => ({ x, y })
  });
  f.run(`${shipped('pbusy', 'const')}\n${shipped('pcvDown')}\n${shipped('pupH', 'const')}\n${html.slice(start, end)}`);
  f.run('plan.notes=[{id:7,text:"木作區",x:6500,y:1000}];scStart()');
  assert.notEqual(f.run('scPlacing'), null);
  const notes = f.get('plan.notes');
  const e = { pointerId: 17, clientX: 670, clientY: 130, type: 'pointerdown', preventDefault: noop, stopPropagation: noop,
    target: { closest: selector => selector === '[data-nid]' ? { dataset: { nid: '7' } } : null } };
  f.context.noteDown(e);
  assert.equal(f.run('pnd'), null, 'placement must not start a note drag');
  assert.equal(f.run('PG.t'), 'tap'); assert.equal(f.run('ppts.size'), 1);
  f.run('pupH({pointerId:17,type:"pointerup"})');
  assert.equal(f.run('plan.sections[0].rid'), 2); assert.equal(f.undo.length, 1);
  assert.deepEqual(f.get('plan.notes'), notes);
});

// Use the real prompt lifecycle and toolbar sync here. This also exercises the
// cached pkeyList path: placement must update visibility when button keys do not.
function promptFixture() {
  const f = fixture(), keyClasses = new Set();
  Object.assign(f.context, {
    vUndo: {}, vRedo: {}, vMat: {}, pU: [], pR: [], pksig: '', syncMenuClear: noop, autoMenu: noop, focusBack: noop,
    pkeys: { innerHTML: '', contains: () => false, style: { setProperty: noop },
      classList: { toggle: (key, value) => value ? keyClasses.add(key) : keyClasses.delete(key) } }
  });
  f.run(['pkeyList', 'psync', 'syncViews', 'showBar', 'hideBar'].map(name => shipped(name)).join('\n'));
  f.run('psync()');
  return f;
}

test('the placement visibility state follows prompt cancel, Escape, success and returning from another page', () => {
  for (const finish of ['cancel', 'escape', 'success', 'switch']) {
    const f = promptFixture(), before = f.state(), keys = f.run('pksig');
    assert.equal(f.run('app.classList.contains("sc-placing")'), false);
    f.run('scStart()');
    assert.equal(f.run('app.classList.contains("sc-placing")'), true, finish + ': summary and scale must yield to the placement prompt');
    assert.equal(f.run('pksig'), keys, 'placement visibility must update even when toolbar actions are unchanged');
    assert.equal(f.bar.style.display, 'flex'); assert.deepEqual(f.state(), before);
    f.tap(-100, 1000);
    assert.equal(f.run('app.classList.contains("sc-placing")'), true, 'an outside tap keeps the prompt layout');
    assert.deepEqual(f.state(), before);
    if (finish === 'cancel') f.bar.onclick({ target: { closest: selector => selector === '[data-b]' ? { dataset: { b: '0' } } : null } });
    else if (finish === 'escape') f.run('pKey({key:"Escape",target:null})');
    else if (finish === 'success') f.tap(6500, 1000);
    else {
      f.run('switchPage("sec")');
      assert.equal(f.run('app.classList.contains("sc-placing")'), false, 'leaving the plan clears the transient layout state immediately');
      f.run('switchPage("plan")');
    }
    assert.equal(f.run('scPlacing'), null); assert.equal(f.bar.style.display, 'none');
    assert.equal(f.run('app.classList.contains("sc-placing")'), false, finish + ': restore the normal summary and scale');
    if (finish === 'success') {
      assert.equal(f.run('plan.sections[0].rid'), 2); assert.equal(f.undo.length, 1);
      assert.deepEqual(f.get('plan.rooms'), before.plan.rooms);
      for (const key of ['items', 'lines', 'env', 'H', 'nextId', 'undoStack', 'redoStack']) assert.deepEqual(f.state()[key], before[key], key);
    } else { assert.deepEqual(f.state(), before); assert.equal(f.undo.length, 0); }
  }
});
