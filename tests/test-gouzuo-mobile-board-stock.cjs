'use strict';
// Use the shipped keypad, board commands, gestures, history and draft validator.
// DOM/viewport adapters below only provide the surfaces those functions draw to.
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const { section, shipped, constant } = require('./gouzuo-mobile-source.cjs');

const materials = section('const MATS = [', '/* ---------- 狀態');
const history = section('const snapshot = ', '/* ---------- 畫面');
const commands = ['slState', 'kpCalc', 'keypad', 'cutBoard', 'cutNote', 'editField', 'studMids', 'boardSeams', 'seamOf', 'dragLen', 'swapEdge', 'rotate', 'startRepeat', 'copySpot', 'copyBoard', 'place', 'gPush', 'gBack', 'scheck', 'sapply']
  .map(shipped).join('\n');
const run = (c, code) => vm.runInContext(code, c);
const plain = value => JSON.parse(JSON.stringify(value));
const panel = (overrides = {}) => ({ id: 1, k: 'cal', stud: false, x: 100, y: 100, w: 800, h: 6, fixed: false, spec: '36', edge: 'long', ...overrides });

function fixture(initial = {}) {
  const input = plain({ RW: 6000, H: 6000, room: true, items: [panel()], lines: [], ...initial });
  const classList = { add() {}, remove() {}, contains() { return false; } };
  const node = () => ({ innerHTML: '', outerHTML: '', classList, offsetWidth: 0,
    get textContent() { return this.innerHTML.replace(/<[^>]*>/g, ''); } });
  const nodes = { '.readout': node(), '.chips': node(), '.spec': node() };
  const sheet = { style: { display: 'none' }, classList, offsetHeight: 280,
    querySelector(selector) { return nodes[selector] || null; }, contains() { return false; } };
  const c = vm.createContext({ console, input, events: [], sheet, document: { activeElement: null } });
  c.openSheet = (title, body, onCancel) => {
    c.dialog = { title, body, onCancel }; sheet.style.display = 'flex';
    for (const n of Object.values(nodes)) n.innerHTML = '';
  };
  c.closeSheet = quiet => { sheet.style.display = 'none'; if (!quiet) c.dialog.onCancel?.(); };
  run(c, `
    const env={room:input.room,RW:input.RW}; let H=input.H,slActiveId=null,sdDepth=null,mtSourceId=null,mtRoomBounds=false;
    let items=input.items,lines=input.lines,nextId=20,sel=items[0]?.id ?? null,selL=null,mode=null;
    let undoStack=[],redoStack=[],view={s:1,ox:0,oy:6000},kpKey=null,g=null,lastUp=0;
    const pts=new Map(),NF=new Intl.NumberFormat('en-US'),fmt=n=>NF.format(Math.round(n));
    const menuOpen=()=>false,closeMenu=()=>{},hideBar=()=>{},syncViews=()=>{};
    const render=()=>events.push('render'),fitAll=()=>events.push('fit'),zoomTo=()=>events.push('zoom');
    const toast=(message,undo)=>events.push({message,undo});
    const gutL=()=>0,gutR=()=>0,keepWork=()=>{events.push('keep');return true;};
    const W=()=>390,VH=()=>844,sx=x=>x,sy=y=>y,liftAbove=()=>null,go=()=>{},offFrame=()=>false;
    const ic=()=>'',lsOn=false,toastEl={style:{display:'none'}},app={clientHeight:844};
    ${constant('pnum')}
    ${materials}
    ${history}
    ${constant('sCore')}
    ${commands}
    ${constant('up')}
  `);
  c.click = (kind, value = '') => {
    const target = { dataset: { [kind]: String(value) }, closest(selector) { return selector === '[data-' + kind + ']' ? this : null; } };
    assert.equal(typeof sheet.onclick, 'function', 'the shipped keypad must be open');
    sheet.onclick({ target });
  };
  c.type = value => { for (let i = 0; i < 6; i++) c.click('bk'); for (const digit of String(value)) c.click('n', digit); };
  c.readout = () => nodes['.readout'].textContent;
  return c;
}
function capture(c, seed = false) {
  if (seed) run(c, 'undoStack=[snapshot()];redoStack=[snapshot()];');
  return { state: run(c, 'JSON.stringify({items,lines,RW:env.RW,H,nextId,sel,selL,mode,undoStack,redoStack})'), items: run(c, 'items'), item: run(c, 'items[0]') };
}
function unchanged(c, before) {
  assert.equal(capture(c).state, before.state, 'rejection/cancellation must preserve geometry, metadata, selection and both histories');
  assert.equal(run(c, 'items'), before.items); assert.equal(run(c, 'items[0]'), before.item);
}
const scene = c => plain(run(c, '({RW:env.RW,H,items,lines})'));
function oneUndo(c, before, after) {
  assert.equal(run(c, 'undoStack.length'), 1); assert.equal(run(c, 'redoStack.length'), 0);
  run(c, 'doUndo()'); assert.deepEqual(scene(c), before);
  run(c, 'doRedo()'); assert.deepEqual(scene(c), after);
}
function beginDrag(c, end = 'b') {
  c.dragEnd = end;
  run(c, `g={t:'len',hd:{it:items[0],hz:items[0].w>items[0].h,end:dragEnd},i0:{x:items[0].x,y:items[0].y,w:items[0].w,h:items[0].h}};pts.set(1,{x:0,y:0});gPush(g);`);
}
function endDrag(c, cancel = false) { run(c, `up({pointerId:1,type:'${cancel ? 'pointercancel' : 'pointerup'}'})`); }

test('material keypad shows the actual range and never commits clamped sizes or offsets', () => {
  for (const [field, value, limit] of [['w', 0, '1～3,600'], ['w', 9999, '1～3,600'], ['h', 0, '1～2,800'], ['h', 2801, '1～2,800'],
    ['x', 3574, '0～3,573'], ['xr', 3574, '0～3,573'], ['y', 2768, '0～2,767'], ['yt', 2768, '0～2,767']]) {
    const c = fixture({ RW: 3600, H: 2800, items: [panel({ k: 'studV', stud: true, w: 27, h: 33 })] });
    const before = capture(c, true);
    c.editField(field); assert.ok(c.readout().includes(limit));
    c.type(value); c.click('ok');
    assert.equal(c.sheet.style.display, 'flex'); assert.ok(c.readout().includes('請輸入 ' + limit)); unchanged(c, before);
    c.type(limit.startsWith('0') ? 0 : 36); c.click('ok');
    assert.equal(c.sheet.style.display, 'none'); assert.equal(run(c, 'undoStack.length'), 2);
  }
});

test('F08: the real keypad retains an over-stock entry and rejects it without history or geometry changes', () => {
  const c = fixture(), before = capture(c, true);
  c.cutBoard(run(c, 'items[0]')); c.type(3000); c.click('ok');
  assert.equal(c.sheet.style.display, 'flex'); assert.match(c.readout(), /3,000/); assert.match(c.readout(), /1,830/);
  unchanged(c, before);
  c.type(1500); c.click('ok');
  assert.equal(c.sheet.style.display, 'none'); assert.equal(run(c, 'items[0].w'), 1500);
});

test('F08: each selected stock edge enforces its own limit after cropping', () => {
  for (const [spec, edge, limit] of [['36', 'long', 1830], ['36', 'short', 915], ['48', 'long', 2440], ['48', 'short', 1220]]) {
    const c = fixture({ items: [panel({ w: 700, spec, edge })] }), before = capture(c, true);
    c.cutBoard(run(c, 'items[0]')); c.type(limit + 1); c.click('ok');
    assert.equal(c.sheet.style.display, 'flex', spec + ' ' + edge + ' cannot exceed its raw edge'); unchanged(c, before);
    c.type(limit); c.click('ok');
    assert.equal(run(c, 'items[0].w'), limit); assert.equal(run(c, 'items[0].edge'), edge);
  }
});

test('F08: a stock length that cannot fit the room is rejected rather than silently shortened', () => {
  for (const horizontal of [true, false]) {
    const c = fixture({ RW: 1400, H: 1400, items: [panel(horizontal ? { w: 800, h: 6 } : { w: 6, h: 800 })] }), before = capture(c, true);
    c.cutBoard(run(c, 'items[0]')); c.type(1500); c.click('ok');
    assert.equal(c.sheet.style.display, 'flex'); assert.match(c.readout(), /1,400/); unchanged(c, before);
  }
});

test('F08: the thickness keypad cannot bypass stock limits or turn thickness into the length axis', () => {
  for (const horizontal of [true, false]) for (const value of [800, 3000]) {
    const c = fixture({ items: [panel(horizontal ? { w: 800, h: 6 } : { w: 6, h: 800 })] }), before = capture(c, true);
    c.editField(horizontal ? 'h' : 'w'); c.type(value); c.click('ok');
    assert.equal(c.sheet.style.display, 'flex'); assert.match(c.readout(), /板厚|單片/); unchanged(c, before);
  }
});

test('F08: ordinary thickness edits preserve stock selection and undo while unchanged thickness preserves redo', () => {
  const c = fixture(), before = scene(c); c.editField('h'); c.type(12); c.click('ok');
  const after = scene(c); assert.equal(after.items[0].w, 800); assert.equal(after.items[0].h, 12); assert.equal(after.items[0].edge, 'long'); oneUndo(c, before, after);
  const noop = fixture(), untouched = capture(noop, true); noop.editField('h'); noop.click('ok'); unchanged(noop, untouched);
});

test('F08: cuts at or below the thickness keep the original axis and the input open', () => {
  for (const horizontal of [true, false]) for (const value of [5, 6]) {
    const c = fixture({ items: [panel(horizontal ? { w: 800, h: 6 } : { w: 6, h: 800 })] }), before = capture(c, true);
    c.cutBoard(run(c, 'items[0]')); c.type(value); c.click('ok');
    assert.equal(c.sheet.style.display, 'flex'); assert.match(c.readout(), /板厚/); unchanged(c, before);
  }
});

test('F08: changing spec preserves a cropped draft value and never changes the board before confirmation', () => {
  const c = fixture(), before = capture(c, true);
  c.cutBoard(run(c, 'items[0]')); c.type(1700); c.click('spec', '48');
  assert.match(c.readout(), /1,700/); unchanged(c, before);
  c.closeSheet(false); unchanged(c, before);
});

test('F08: confirming an unchanged cut preserves redo and does not add inferred metadata to old boards', () => {
  for (const legacy of [false, true]) {
    const p = panel(); if (legacy) { delete p.spec; delete p.edge; }
    const c = fixture({ items: [p] }), before = capture(c, true);
    c.cutBoard(run(c, 'items[0]')); c.click('ok');
    assert.equal(c.sheet.style.display, 'none'); unchanged(c, before);
  }
});

test('F08: switching to smaller short-edge stock preserves an invalid draft for correction', () => {
  const c = fixture({ items: [panel({ w: 1000, spec: '48', edge: 'short' })] }), before = capture(c, true);
  c.cutBoard(run(c, 'items[0]')); c.click('spec', '36'); c.click('ok');
  assert.equal(c.sheet.style.display, 'flex'); assert.match(c.readout(), /1,000/); assert.match(c.readout(), /915/); unchanged(c, before);
  c.click('spec', '48'); c.click('ok');
  assert.equal(run(c, 'items[0].w'), 1000); assert.equal(run(c, 'items[0].spec'), '48'); assert.equal(run(c, 'items[0].edge'), 'short');
});

test('F08: selecting a full stock edge then changing spec intentionally follows that edge, with one undo', () => {
  const c = fixture({ items: [panel({ w: 1830 })] }), before = scene(c);
  c.cutBoard(run(c, 'items[0]')); c.click('p', 915); c.click('spec', '48');
  assert.match(c.readout(), /1,220/); c.click('ok');
  const after = scene(c); assert.equal(after.items[0].w, 1220); assert.equal(after.items[0].spec, '48'); assert.equal(after.items[0].edge, 'short');
  oneUndo(c, before, after);
});

test('F08: a cropped explicit long edge stays long and swapEdge chooses the opposite original edge', () => {
  for (const edge of ['long', 'short']) {
    const c = fixture({ items: [panel({ w: 700, spec: '48', edge })] }), before = scene(c);
    c.swapEdge(run(c, 'items[0]'));
    const after = scene(c), other = edge === 'long' ? 'short' : 'long';
    assert.equal(after.items[0].edge, other); assert.equal(after.items[0].w, 700);
    oneUndo(c, before, after);
  }
});

test('F08: changing edge in the cutter keeps a custom draft until the user explicitly requests the full edge', () => {
  const c = fixture({ items: [panel({ w: 2440, spec: '48' })] });
  c.cutBoard(run(c, 'items[0]')); c.type(600); c.click('p', 1220);
  assert.match(c.readout(), /600mm/); c.click('ok');
  assert.equal(run(c, 'items[0].w'), 600); assert.equal(run(c, 'items[0].edge'), 'short');
  c.cutBoard(run(c, 'items[0]')); c.click('p', 1220); c.click('ok');
  assert.equal(run(c, 'items[0].w'), 1220);
});

test('F08: a long-edge cut too wide for the short edge is not silently shortened', () => {
  const c = fixture({ items: [panel({ w: 1550, spec: '48' })] }), before = capture(c, true);
  c.swapEdge(run(c, 'items[0]')); unchanged(c, before);
  assert.match(c.events.at(-1).message, /1,220/);
  c.cutBoard(run(c, 'items[0]')); c.click('p', 1220); c.click('ok');
  assert.match(c.readout(), /1,220/); assert.match(c.readout(), /1,550/);
  assert.equal(c.sheet.style.display, 'flex'); unchanged(c, before);
});

test('F08: a rejected edge swap preserves spec, chosen edge, geometry and redo', () => {
  const c = fixture({ items: [panel({ w: 915, edge: 'short' }), { id: 2, k: 'rc', rc: true, stud: false, x: 1100, y: 0, w: 300, h: 500, fixed: false }] });
  const before = capture(c, true); c.swapEdge(run(c, 'items[0]')); unchanged(c, before);
});

test('F08: rotation preserves stock selection and cut length, including undo and redo', () => {
  const c = fixture({ items: [panel({ w: 900, spec: '48', edge: 'short' })] }), before = scene(c);
  c.rotate(run(c, 'items[0]')); const after = scene(c);
  assert.equal(after.items[0].w, 6); assert.equal(after.items[0].h, 900); assert.equal(after.items[0].spec, '48'); assert.equal(after.items[0].edge, 'short');
  oneUndo(c, before, after);
});

test('F08: both drag endpoints and orientations stop at the selected raw edge, including the 915 mm non-grid limit', () => {
  for (const edge of ['long', 'short']) for (const hz of [true, false]) for (const end of ['a', 'b']) {
    const p = panel({ x: 2500, y: 2500, w: hz ? 700 : 6, h: hz ? 6 : 700, edge });
    const c = fixture({ items: [p] }), before = scene(c); beginDrag(c, end);
    c.distance = end === 'a' ? -4000 : 4000; run(c, 'dragLen(g,distance)'); endDrag(c);
    const after = scene(c), it = after.items[0], limit = edge === 'long' ? 1830 : 915;
    assert.equal(hz ? it.w : it.h, limit); assert.equal(it.edge, edge);
    assert.equal(hz ? it.x + (end === 'a' ? it.w : 0) : it.y + (end === 'a' ? it.h : 0), 2500 + (end === 'a' ? 700 : 0));
    oneUndo(c, before, after);
  }
});

test('F08: drag snapping cannot cross stock limits and still respects room/material boundaries', () => {
  const c = fixture({ items: [panel({ w: 700, edge: 'short' })], lines: [{ id: 5, pts: [[1025, 0], [1025, 500]] }] });
  beginDrag(c); run(c, 'dragLen(g,325)'); assert.equal(run(c, 'items[0].w'), 915); endDrag(c);
  const blocked = fixture({ items: [panel({ w: 500 }), { id: 2, k: 'rc', rc: true, stud: false, x: 900, y: 0, w: 300, h: 500, fixed: false }] });
  beginDrag(blocked); run(blocked, 'dragLen(g,2000)'); endDrag(blocked); assert.equal(run(blocked, 'items[0].w'), 800);
  const room = fixture({ RW: 1000, items: [panel({ w: 500 })] });
  beginDrag(room); run(room, 'dragLen(g,2000)'); endDrag(room); assert.equal(run(room, 'items[0].w'), 900);
});

test('F08: dragging a custom thick board shorter cannot flip the existing length axis', () => {
  for (const horizontal of [true, false]) {
    const c = fixture({ items: [panel(horizontal ? { w: 500, h: 33 } : { w: 33, h: 500 })] });
    beginDrag(c); run(c, 'dragLen(g,-1000)'); endDrag(c);
    assert.equal(run(c, horizontal ? 'items[0].w' : 'items[0].h'), 34);
    assert.equal(run(c, horizontal ? 'items[0].h' : 'items[0].w'), 33);
  }
});

test('F08: cancelling a drag restores geometry, optional stock metadata and both histories', () => {
  const p = panel({ w: 1830 }); delete p.edge;
  const c = fixture({ items: [p] }), before = capture(c, true); beginDrag(c); run(c, 'dragLen(g,-1000)'); endDrag(c, true); unchanged(c, before);
});

test('F08: blocked legacy overlength drags keep the old drawing and discard their provisional undo', () => {
  for (const distance of [-10, 10, -2000]) {
    const p = panel({ w: 3000 }); delete p.edge;
    const c = fixture({ items: [p] }), before = capture(c, true); beginDrag(c); c.distance = distance; run(c, 'dragLen(g,distance)'); endDrag(c);
    unchanged(c, before); assert.match(c.events.filter(e => e.message).at(-1).message, /裁|原板|規格/);
  }
});

test('F08: a drag already at the stock limit is a no-op that preserves redo', () => {
  const c = fixture({ items: [panel({ w: 915, edge: 'short' })] }), before = capture(c, true);
  beginDrag(c); run(c, 'dragLen(g,500)'); endDrag(c); unchanged(c, before);
});

test('F08: repeating a board preserves selected stock edge and custom thickness in both orientations', () => {
  for (const hz of [true, false]) for (const [spec, edge, limit] of [['48', 'long', 2440], ['36', 'short', 915]]) {
    const c = fixture({ items: [panel({ w: hz ? 700 : 12, h: hz ? 12 : 700, spec, edge })] }), before = scene(c);
    c.startRepeat(run(c, 'items[0]'));
    const after = scene(c), added = after.items[1]; assert(added);
    assert.equal(added.spec, spec); assert.equal(added.edge, edge); assert.equal(hz ? added.w : added.h, limit); assert.equal(hz ? added.h : added.w, 12);
    assert.equal(hz ? added.x : added.y, 800); oneUndo(c, before, after);
  }
});

test('複製板子：尺寸、板規格、深度都一樣，放在最近的空位並且選好；復原一次就拿掉', () => {
  for (const hz of [true, false]) {
    const depth = { mode: 'range', start: 100, end: 900 };
    const c = fixture({ items: [panel({ w: hz ? 700 : 12, h: hz ? 12 : 700, spec: '36', edge: 'short', fixed: true, depth })] }), before = scene(c);
    c.copyBoard(run(c, 'items[0]')); const after = scene(c), [a, b] = after.items;
    assert.deepEqual([b.w, b.h, b.spec, b.edge, b.k], [a.w, a.h, '36', 'short', a.k]); assert.deepEqual(b.depth, depth); assert.equal(b.fixed, false, '鎖住不跟著複製，才拖得動');
    assert.equal(hz ? b.x : b.y, hz ? a.x : a.y); assert.equal(Math.abs(hz ? b.y - a.y : b.x - a.x), 62, '離原來那片 50');
    run(c, 'items[1].depth.end=5'); assert.equal(run(c, 'items[0].depth.end'), 900, '深度各改各的'); run(c, 'items[1].depth.end=900');
    assert.equal(run(c, 'sel'), b.id); oneUndo(c, before, after);
  }
});

test('複製板子：跳過旁邊的角材；太擠就靠近放；完全沒空位就說明，圖不變', () => {
  const stud = (id, x, y) => ({ id, k: 'studV', stud: true, x, y, w: 27, h: 33, fixed: false }), core = more => panel({ k: 'core', x: 60, y: 1000, w: 17, h: 80, spec: '48', edge: 'long', ...more });
  let c = fixture({ items: [core(), stud(2, 77, 1006), stud(3, 300, 1006)] }); c.copyBoard(run(c, 'items[0]'));
  assert.deepEqual([run(c, 'items[3].x'), run(c, 'items[3].y')], [154, 1000], '冷氣旁那片直的木心板：跳過緊貼的角材，放在兩支角材中間');
  c = fixture({ RW: 100, H: 400, items: [core({ x: 0, y: 0, h: 400 }), panel({ id: 2, k: 'core', x: 57, y: 0, w: 43, h: 400 })] }); c.copyBoard(run(c, 'items[0]'));
  assert.equal(run(c, 'items.length'), 3); assert.equal(run(c, 'items[2].x'), 17, '縫只有 40：貼著放');
  c = fixture({ RW: 30, H: 400, items: [core({ x: 0, y: 0, h: 400 })] }); const before = capture(c, true); c.copyBoard(run(c, 'items[0]')); unchanged(c, before);
});

test('F08: repeating cannot create a piece whose length is no longer greater than its thickness', () => {
  for (const initial of [
    { RW: 900, items: [panel({ w: 500, h: 300, edge: 'short' })] },
    { items: [panel({ w: 1500, h: 1000, edge: 'short' })] }
  ]) {
    const c = fixture(initial), before = capture(c, true); c.startRepeat(run(c, 'items[0]')); unchanged(c, before);
  }
});

test('F08: new clipped boards remember long-edge stock rather than guessing from a 915 mm cut', () => {
  const c = fixture({ items: [] }); run(c, "items.push(mk(matOf('cal'),0,0,{h:915}))");
  assert.equal(run(c, 'items[0].edge'), 'long');
  c.cutBoard(run(c, 'items[0]')); c.type(1500); c.click('ok'); assert.equal(run(c, 'items[0].h'), 1500);
});

test('F08: old drafts retain overlength geometry, and an explicit valid recut is undoable', () => {
  const p = panel({ w: 3000 }); delete p.edge;
  const c = fixture({ items: [p] }), before = scene(c);
  c.saved = { v: 1, RW: 6000, H: 6000, nextId: 20, items: [plain(p)], lines: [] };
  assert.deepEqual(plain(run(c, 'scheck(saved).st.items[0]')), p);
  c.cutBoard(run(c, 'items[0]')); assert.match(c.readout(), /3,000/); c.click('spec', '48'); c.type(2400); c.click('ok');
  const after = scene(c); assert.equal(after.items[0].w, 2400); assert.equal(after.items[0].spec, '48'); assert.equal(after.items[0].edge, 'long'); oneUndo(c, before, after);
});

test('F08: old exact short edges remain short while ambiguous old crops retain the long-edge allowance', () => {
  for (const [length, requested, allowed] of [[915, 1000, false], [700, 1000, true]]) {
    const p = panel({ w: length }); delete p.edge;
    const c = fixture({ items: [p] }), before = capture(c, true); c.cutBoard(run(c, 'items[0]')); c.type(requested); c.click('ok');
    assert.equal(c.sheet.style.display === 'none', allowed);
    if (!allowed) unchanged(c, before); else assert.equal(run(c, 'items[0].edge'), 'long');
  }
});

test('F08: section serialization and draft loading retain optional stock metadata and legacy geometry', () => {
  const legacy = panel({ id: 3, x: 2000, w: 3000 }); delete legacy.edge; delete legacy.spec;
  const boards = [panel({ edge: 'long', w: 700 }), panel({ id: 2, y: 300, spec: '48', edge: 'short', w: 1000 }), legacy];
  const c = fixture({ items: boards });
  run(c, 'const serialized=JSON.parse(sCore()),loaded=scheck(serialized);sapply(loaded.st);');
  assert.deepEqual(scene(c).items, boards);
  assert.equal(run(c, 'loaded.bad'), 0); assert.equal(run(c, 'Object.hasOwn(items[2],"edge")'), false);
});

test('dragging a board end lands on the middle stud centre so the next sheet gets the other half', () => {
  const c = fixture({ items: [panel({ x: 0, y: 500, w: 700 }), { id: 2, k: 'studH', stud: true, x: 900, y: 506, w: 27, h: 33, fixed: false }] });
  beginDrag(c); run(c, 'dragLen(g,205)'); endDrag(c);
  assert.equal(run(c, 'items[0].w'), 914);
});
