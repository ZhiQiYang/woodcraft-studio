'use strict';

// Exercise the shipped depth drawers, numeric keypad, placement and text-share
// callbacks. The adapters provide only DOM, viewport, storage and share surfaces.
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const { script, section, namedSection, shipped, constant } = require('./gouzuo-mobile-source.cjs');

const plain = value => JSON.parse(JSON.stringify(value));

const material = changes => ({ id: 1, k: 'cal', stud: false, x: 500, y: 500, w: 600, h: 9, fixed: false, spec: '36', edge: 'long', ...changes });
const room = changes => ({ id: 11, name: '客廳', closed: true, pts: [[0, 0], [6000, 0], [6000, 4000], [0, 4000]], ...changes });
const cut = changes => ({ id: 1, label: 'A', rid: 11, roomName: '客廳', axis: 'h', side: 1, at: [3000, 1000], resolvedDepth: 3000, ...changes });

function fixture(options = {}) {
  const seed = plain({ items: [material()], depth: 3600, width: 390, height: 700, landscape: false, reducedMotion: true, RW: 6000, H: 6000, ...options });
  const classes = () => {
    const names = new Set();
    return { add: (...xs) => xs.forEach(x => names.add(x)), remove: (...xs) => xs.forEach(x => names.delete(x)), contains: x => names.has(x) };
  };
  const node = () => ({ innerHTML: '', classList: classes(), offsetWidth: 0, focus() {}, select() {}, setSelectionRange() {},
    get textContent() { return this.innerHTML.replace(/<[^>]*>/g, ''); } });
  const nodes = { '.readout': node(), '.chips': node(), '#svtx': node() };
  const sheet = { classList: classes(), style: { display: 'none' }, offsetHeight: seed.landscape ? seed.height : 420,
    offsetWidth: seed.landscape ? 340 : seed.width, firstElementChild: {},
    querySelector: selector => nodes[selector] || null, contains: () => false };
  const ctx = vm.createContext({ console, seed, sheet, events: [], writes: [], views: [], navigator: {},
    document: { activeElement: null, execCommand: () => true },
    matchMedia: () => ({ matches: seed.reducedMotion }),
    performance: { now: () => 0 },
    requestAnimationFrame: callback => { callback(300); return 1; }, cancelAnimationFrame() {},
    openSheet(title, body, onCancel) {
      ctx.dialog = { title, body, onCancel }; sheet.style.display = 'flex'; sheet.firstElementChild = {};
      if (seed.drawerHeights) {
        const currentMode = /data-sdmode="(full|range|repeat)" aria-pressed="true"/.exec(body)?.[1] || 'keypad';
        sheet.offsetHeight = seed.landscape ? seed.height : seed.drawerHeights[currentMode];
      }
      for (const n of Object.values(nodes)) n.innerHTML = '';
    },
    closeSheet(silent) {
      const callback = ctx.dialog?.onCancel;
      sheet.style.display = 'none'; sheet.onclick = null;
      if (!silent && callback) callback();
    },
    $: selector => nodes[selector] || null,
  });
  const declarations = ['snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'mk', 'maxX', 'hit2', 'overlaps', 'repDir', 'sheetInset', 'OUT_X', 'pnum'];
  vm.runInContext(`
    let items=seed.items,lines=[],nextId=20,sel=items[0]?.id??null,selL=null,mode=null;
    let H=seed.H,env={room:true,RW:seed.RW},sdDepth=seed.depth,undoStack=[],redoStack=[];
    let slActiveId=seed.cut ? seed.cut.id : null,mtSourceId=null,mtRoomBounds=false;
    let plan={rooms:seed.room?[seed.room]:[],sections:seed.cut?[seed.cut]:[]};
    let view={s:.25,ox:30,oy:620},pview={s:.1,ox:20,oy:30},kpKey=null,anim=0;
    const lsOn=seed.landscape,app={clientWidth:seed.width,clientHeight:seed.height};
    const dock={offsetWidth:64,offsetHeight:56};
    ${script.match(/\bconst EDGE = [^\n;]+;/)[0]}
    const W=()=>seed.width-(lsOn?dock.offsetWidth:0),VH=()=>seed.height-(lsOn?0:dock.offsetHeight);
    const LS=()=>lsOn,gutL=()=>0,gutR=()=>0;
    const sx=x=>view.ox+x*view.s,sy=y=>view.oy-y*view.s;
    const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:0});
    const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const ic=n=>'<svg data-icon="'+n+'"></svg>',toastEl={style:{display:'none'}},toastOff=()=>{};
    const toast=(text,undo)=>events.push({text,undo});
    const slLinked=()=>plan.sections.find(c=>c.id===slActiveId)||null,proom=id=>plan.rooms.find(r=>r.id===id);
    const menuOpen=()=>false,closeMenu=()=>{},hideBar=()=>{},keepWork=()=>true;
    let saved=JSON.stringify({items,lines,sdDepth});
    const render=()=>{views.push({...view});const now=JSON.stringify({items,lines,sdDepth});if(now!==saved){writes.push(now);saved=now;}};
    const pgo=(v,animate)=>{pview={...v};views.push({pview:{...v},animate});};
    const zoomTo=()=>render(),fitItems=()=>render(),fitWork=()=>{},scFit=()=>{};
    const ppush=()=>{undoStack.push(JSON.stringify(plan));redoStack=[];};
    const scChange=(id,fn)=>{const c=plan.sections.find(q=>q.id===id);if(!c)return false;const before=JSON.stringify(plan);fn(c);if(JSON.stringify(plan)!==before){undoStack.push(before);redoStack=[];return true;}return false;};
    ${section('const MATS = [', '/* ---------- 狀態')}
    ${namedSection('剖面線幾何')}
    ${namedSection('材料深度與用料：純計算')}
    ${namedSection('材料深度存檔')}
    ${namedSection('材料深度操作')}
    ${declarations.map(constant).join('\n')}
    ${['slState','kpCalc','keypad','fit','fitAll','go','clampView','tidy','scGet','scName','scChanged','scAssign','scDepthSheet','repeatGhosts','startRepeat','place','pcopyText'].map(shipped).join('\n')}
  `, ctx);
  const run = source => vm.runInContext(source, ctx);
  const get = source => plain(run(source));
  const state = () => run('JSON.stringify({items,lines,sdDepth,sel,selL,undoStack,redoStack,plan,mode})');
  function click(kind, value = '') {
    const attr = 'data-' + kind;
    const pattern = new RegExp('\\b' + attr + (value === '' ? '(?:[\\s=>])' : '="' + String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"'));
    assert(pattern.test(ctx.dialog.body), 'missing visible depth control: ' + attr + '=' + value);
    const target = { dataset: { [kind.replace(/-([a-z])/g, (_, c) => c.toUpperCase())]: String(value) },
      closest(selector) { return selector === '[' + attr + ']' ? this : null; } };
    assert.equal(sheet.style.display, 'flex'); assert.equal(typeof sheet.onclick, 'function');
    sheet.onclick({ target });
    if (kind === 'x') ctx.closeSheet();
  }
  const type = value => { for (let n = 0; n < 8; n++) click('bk'); for (const digit of String(value)) click('n', digit); };
  const field = (key, value) => { click('sdf', key); type(value); click('ok'); };
  return { ctx, run, get, state, sheet, nodes, click, type, field, body: () => ctx.dialog.body, title: () => ctx.dialog.title,
    readout: () => nodes['.readout'].textContent };
}

test('material depth drawer and its child keypad keep edits private until apply', () => {
  const f = fixture(); f.run('redoStack.push("redo-preserved")'); const before = f.state();
  f.run('sdOpenItem(1)');
  assert.equal(f.title(), '材料深度');
  for (const mode of ['full', 'range', 'repeat']) assert.match(f.body(), new RegExp('data-sdmode="' + mode + '"'));
  f.click('sdmode', 'range'); f.field('start', 300); f.field('end', 2700);
  assert.equal(f.state(), before); assert.deepEqual(f.ctx.writes, []);
  f.click('sdf', 'start'); f.type(700); f.ctx.closeSheet();
  assert.equal(f.title(), '材料深度');
  assert.match(f.body(), /data-sdf="start"><small>從多少開始<\/small>300/);
  assert.equal(f.state(), before);
  f.click('x'); assert.equal(f.sheet.style.display, 'none');
  assert.equal(f.state(), before); assert.deepEqual(f.ctx.writes, []);
});

test('applying custom depth records one undo and restores the original cross-section on undo/redo', () => {
  const f = fixture(), original = f.get('items[0]');
  f.run('sdOpenItem(1)'); f.click('sdmode', 'range'); f.field('start', 300); f.field('end', 2700);
  f.click('sd-apply');
  assert.equal(f.sheet.style.display, 'none');
  assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 300, end: 2700 });
  assert.equal(f.run('undoStack.length'), 1); assert.equal(f.run('sel'), 1);
  const configured = f.get('items[0]'); delete configured.depth; assert.deepEqual(configured, original);
  f.run('doUndo()'); assert.deepEqual(f.get('items[0]'), original);
  f.run('doRedo()'); assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 300, end: 2700 });
});

test('invalid depth range stays open without committing and can be corrected in place', () => {
  const f = fixture(), before = f.state(); f.run('sdOpenItem(1)'); f.click('sdmode', 'range');
  f.field('start', 3000); f.field('end', 1000); f.click('sd-apply');
  assert.equal(f.sheet.style.display, 'flex'); assert.equal(f.title(), '材料深度');
  assert.match(f.ctx.events.at(-1).text, /終點.*起點/); assert.equal(f.state(), before); assert.deepEqual(f.ctx.writes, []);
  f.field('end', 4000); f.click('sd-apply'); assert.match(f.ctx.events.at(-1).text, /超過剖面深度/); assert.equal(f.state(), before);
  f.field('start', 200); f.field('end', 3000); f.click('sd-apply');
  assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 200, end: 3000 }); assert.equal(f.run('undoStack.length'), 1);
});

test('repeat drawer uses the other cross-section size and shows the computed full-piece count', () => {
  const f = fixture({ depth: 1800, items: [material({ k: 'studH', stud: true, w: 33, h: 27 })] });
  f.run('sdOpenItem(1)'); f.click('sdmode', 'repeat');
  assert.match(f.body(), /data-sdf="size"><small>每支深度尺寸<\/small>27/);
  f.field('start', 100); f.field('end', 1700); f.field('spacing', 450); f.field('size', 33);
  assert.match(f.body(), /共 4 支 · 每支深 33 mm/);
  f.click('sd-apply');
  assert.deepEqual(f.get('items[0].depth'), { mode: 'repeat', start: 100, end: 1700, spacing: 450, size: 33 });
  assert.equal(f.run('undoStack.length'), 1);
});

test('returning to full depth removes the optional field and a second apply is a history no-op', () => {
  const f = fixture({ items: [material({ depth: { mode: 'range', start: 300, end: 2000 } })] });
  f.run('sdOpenItem(1)'); f.click('sdmode', 'full'); f.click('sd-apply');
  assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false); assert.equal(f.run('undoStack.length'), 1);
  f.run('sdOpenItem(1)'); f.click('sd-apply'); assert.equal(f.run('undoStack.length'), 1);
  f.run('doUndo()'); assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 300, end: 2000 });
});

test('unknown legacy depth is explicit and source setup returns to the uncommitted material draft', () => {
  const f = fixture({ depth: null }), before = f.state();
  f.run('sdOpenItem(1)'); assert.match(f.body(), /未設定深度/); f.click('sdmode', 'range'); f.click('sd-apply');
  assert.match(f.ctx.events.at(-1).text, /先設定剖面深度/); assert.equal(f.state(), before);
  f.click('sd-source'); f.type(0); f.click('ok');
  assert.match(f.readout(), /10～2,000,000/); assert.equal(f.sheet.style.display, 'flex'); assert.equal(f.state(), before);
  f.type(3600); f.click('ok'); assert.equal(f.title(), '材料深度');
  assert.equal(f.run('sdDepth'), 3600); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
  assert.equal(f.run('undoStack.length'), 1, 'only explicit source-depth setup commits; the material mode remains a draft');
  f.click('x'); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
});

test('only new depth keypads accept seven digits; ordinary size keys retain the five-digit cap', () => {
  const f = fixture({ depth: null }); f.run('sdSectionDepth()'); f.type(2000000); f.click('ok');
  assert.equal(f.run('sdDepth'), 2000000);
  f.run('keypad("舊尺寸",0,[],value=>{events.push({value});})'); f.type(1234567); f.click('ok');
  assert.equal(f.ctx.events.at(-1).value, 12345);
});

for (const source of ['section', 'plan']) {
  test(`unchanged ${source} depth input preserves automatic far-wall behavior even with fractional limits`, () => {
    const r = room({ pts: [[0, 0], [6000, 0], [6000, 4000.8], [0, 4000.8]] }), c = cut({ resolvedDepth: 3000.8 });
    const f = fixture({ room: r, cut: c }), before = f.state();
    f.run(source === 'section' ? 'sdSectionDepth()' : 'scDepthSheet(1)');
    assert.match(f.readout(), /3,001/); f.click('ok');
    assert.equal(f.sheet.style.display, 'none'); assert.equal(f.state(), before);
    assert.equal(f.run('Object.hasOwn(plan.sections[0],"depth")'), false);
  });
}

for (const dimensions of [[390, 700, false], [320, 700, false], [700, 390, true]]) {
  test(`material remains visible outside depth drawer and child keypad at ${dimensions[0]}×${dimensions[1]}`, () => {
    const f = fixture({ width: dimensions[0], height: dimensions[1], landscape: dimensions[2] });
    const visible = () => {
      const box = f.get('({x0:sx(items[0].x),x1:sx(items[0].x+items[0].w),y0:sy(items[0].y+items[0].h),y1:sy(items[0].y)})');
      assert(box.x0 >= 0 && box.y0 >= 76, JSON.stringify(box));
      assert(box.x1 <= dimensions[0] - (dimensions[2] ? f.sheet.offsetWidth : 0), JSON.stringify(box));
      assert(box.y1 <= dimensions[1] - (dimensions[2] ? 0 : f.sheet.offsetHeight), JSON.stringify(box));
      assert.equal(f.sheet.firstElementChild._sdid, 1, 'rotation/relayout can identify the material being edited');
    };
    f.run('sdOpenItem(1)'); visible(); f.click('sdmode', 'range'); f.click('sdf', 'end'); visible();
    f.type(2400); f.click('ok'); visible();
  });
}

// DOM dimensions remain a measurement boundary. The 533.3 px repeat drawer is
// from the 390×700 browser failure; narrower wrapped content and the side drawer
// supply additional dimensions. Camera fitting, clamping and animation execute
// the shipped implementation, including the final view used for these bounds.
const depthViewports = [
  { width: 390, height: 700, landscape: false, reducedMotion: false, drawerHeights: { full: 330, range: 443, repeat: 533.3, keypad: 374 } },
  { width: 320, height: 700, landscape: false, reducedMotion: true, drawerHeights: { full: 354, range: 464, repeat: 574, keypad: 394 } },
  { width: 844, height: 390, landscape: true, reducedMotion: false, drawerHeights: { full: 390, range: 390, repeat: 390, keypad: 390 } }
];

function assertMaterialOutsideDrawer(f, viewport, description) {
  const b = f.get('({x0:sx(items[0].x),x1:sx(items[0].x+items[0].w),y0:sy(items[0].y+items[0].h),y1:sy(items[0].y)})');
  const right = viewport.width - (viewport.landscape ? f.sheet.offsetWidth : 0);
  const bottom = viewport.height - (viewport.landscape ? 0 : f.sheet.offsetHeight);
  const label = `${description}: ${JSON.stringify({ material: b, right, bottom, view: f.get('view') })}`;
  assert(b.x0 >= -0.01 && b.x1 <= right + 0.01, 'material is outside the side drawer: ' + label);
  assert(b.y0 >= 75.99 && b.y1 <= bottom - 7.99, 'material is above the drawer and below the section header: ' + label);
  assert.equal(f.sheet.firstElementChild._sdid, 1, 'the active material remains identifiable through relayout');
}

for (const viewport of depthViewports) {
  test(`real camera clamp keeps corner timber visible as depth drawer changes height at ${viewport.width}×${viewport.height}`, () => {
    for (const [x, y] of [[0, 0], [3567, 0], [0, 2773], [3567, 2773]]) {
      const f = fixture({ ...viewport, RW: 3600, H: 2800, items: [material({ k: 'studH', stud: true, x, y, w: 33, h: 27 })] });
      f.run('go({...view},false)'); const originalView = f.get('view'), originalState = f.state();
      f.run('sdOpenItem(1)'); assertMaterialOutsideDrawer(f, viewport, `full (${x},${y})`);
      f.click('sdmode', 'range'); assertMaterialOutsideDrawer(f, viewport, `range (${x},${y})`);
      f.click('sdmode', 'repeat'); assertMaterialOutsideDrawer(f, viewport, `repeat (${x},${y})`);
      f.click('sdf', 'end'); assertMaterialOutsideDrawer(f, viewport, `child keypad (${x},${y})`);
      f.ctx.closeSheet(); assertMaterialOutsideDrawer(f, viewport, `return from child (${x},${y})`);
      f.click('sd-source'); assertMaterialOutsideDrawer(f, viewport, `source depth keypad (${x},${y})`);
      f.ctx.closeSheet(); assertMaterialOutsideDrawer(f, viewport, `return from source (${x},${y})`);
      f.click('x');
      assert.deepEqual(f.get('view'), originalView, 'cancel restores the original valid camera with ordinary clamping');
      assert.equal(f.state(), originalState, 'camera fitting and mode changes must not alter history or scene data');
      assert.deepEqual(f.ctx.writes, []);
    }
  });
}

test('ordinary camera movement still clamps to room bounds after closing material depth', () => {
  const f = fixture({ ...depthViewports[0], RW: 3600, H: 2800, items: [material({ k: 'studH', stud: true, x: 0, y: 0, w: 33, h: 27 })] });
  f.run('sdOpenItem(1)'); f.click('sdmode', 'repeat'); assertMaterialOutsideDrawer(f, depthViewports[0], 'open repeat');
  f.click('x');
  for (const [target, expected] of [
    [{ s: 1, ox: 99999, oy: -99999 }, { s: 1, ox: 64, oy: 464 }],
    [{ s: .1, ox: -99999, oy: 99999 }, { s: .1, ox: 2, oy: 614 }]  /* 房間 360px 比畫面放得下的 334px 寬：往右看到底＝右牆收好（390 − 28 − 360） */
  ]) {
    f.ctx.target = target;
    f.run('go({...target},false)'); assert.deepEqual(f.get('view'), expected);
    assert.notDeepEqual(f.get('view'), target, 'unclamped fitting must be limited to explicit drawer focus calls');
  }
});

for (const viewport of depthViewports) {
  test(`real camera fits a full-length board beside the repeat-depth drawer at ${viewport.width}×${viewport.height}`, () => {
    const f = fixture({ ...viewport, RW: 3600, H: 2800, items: [material({ x: 0, y: 0, w: 9, h: 1830 })] });
    f.run('sdOpenItem(1)'); f.click('sdmode', 'repeat');
    assertMaterialOutsideDrawer(f, viewport, '1830 mm board');
    const before = f.get('items[0]'); f.click('sdf', 'size'); assertMaterialOutsideDrawer(f, viewport, '1830 mm board child keypad');
    f.ctx.closeSheet(); assertMaterialOutsideDrawer(f, viewport, '1830 mm board returned to repeat');
    assert.deepEqual(f.get('items[0]'), before); assert.equal(f.run('undoStack.length'), 0);
  });
}

test('non-default depth markers are visible, non-interactive and absent from full/RC materials', () => {
  const f = fixture(); assert.equal(f.run('sdMarker(items[0])'), '');
  f.run('items[0].depth={mode:"range",start:0,end:2000}');
  assert.match(f.run('sdMarker(items[0])'), /data-depth-item="1" pointer-events="none"/);
  f.run('items[0].rc=true'); assert.equal(f.run('sdMarker(items[0])'), '');
  const before = f.state(); f.run('sdOpenItem(1)'); assert.equal(f.ctx.dialog, undefined); assert.equal(f.state(), before);
});

for (const shape of ['horizontal board', 'vertical board', 'stud']) {
  test(`repeating a ${shape} preserves depth in independent new objects and one undo step`, () => {
    const options = shape === 'horizontal board' ? {} : shape === 'vertical board' ? { w: 9, h: 600 } : { k: 'studH', stud: true, w: 33, h: 27 };
    const setting = { mode: 'repeat', start: 0, end: 3000, spacing: 450, size: 27 };
    const f = fixture({ items: [material({ ...options, depth: setting })] }), before = f.get('items');
    f.run('startRepeat(items[0])'); if (shape === 'stud') f.click('all');
    assert(f.run('items.length') > 1);
    assert.equal(f.run('undoStack.length'), 1);
    for (const it of f.get('items')) assert.deepEqual(it.depth, setting);
    assert(f.run('items.slice(1).every(it=>it.depth!==items[0].depth)'), 'copies cannot share a mutable settings object');
    f.run('items[1].depth.start=17'); assert.equal(f.run('items[0].depth.start'), 0);
    if (shape === 'stud') assert.equal(f.run('items[2].depth.start'), 0, 'repeated siblings are independent too');
    f.run('doUndo()'); assert.deepEqual(f.get('items'), before);
  });
}

test('repeat for vertical boards seeds a usable thickness, keeps edits private and refits after rotation', () => {
  const f = fixture({ items: [material({ w: 9, h: 2440, spec: '48' })], depth: 2400 });
  f.run('sdOpenItem(1)'); f.click('sdmode', 'range'); f.field('start', 300); f.click('sdmode', 'repeat');
  assert.match(f.body(), /共 6 片 · 每片深 9 mm/); assert.doesNotMatch(f.body(), /放不下/);
  assert.ok(f.sheet.classList.contains('sd-focus'));
  f.run('seed.width=320;seed.height=568;sheet.offsetHeight=424;sdFocus(items[0])');
  assertMaterialOutsideDrawer(f, { width: 320, height: 568 }, 'short portrait');
  assert.equal(f.run('undoStack.length'), 0);
  f.click('sd-apply');
  assert.deepEqual(f.get('items[0].depth'), { mode: 'repeat', start: 300, end: 2400, spacing: 400, size: 9 });
});

test('successive single timber repeats keep the last committed spacing without leaking a cancelled choice', () => {
  const f = fixture({ items: [material({ k: 'studV', stud: true, w: 27, h: 33 })] });
  f.run('startRepeat(items[0])'); f.click('sp', 300); f.click('one');
  f.run('startRepeat(items.at(-1))'); assert.match(f.body(), /data-sp="300" aria-pressed="true"/);
  f.click('sp', 450); f.ctx.closeSheet(); f.run('startRepeat(items.at(-1))'); f.click('one');
  assert.deepEqual(f.get('items.map(it=>it.y)'), [500, 800, 1100]);
  f.run('sel=1;startRepeat(items[0])'); assert.equal(f.run('mode.sp'), 400);
});

test('數字鍵盤打算式：先乘除後加減，接著現在的數字算，不行的不給確定', () => {
  const f = fixture({ depth: null }), calc = v => f.run(`kpCalc(${JSON.stringify(v)}).n`);
  assert.equal(calc('2440−17−17'), 2406); assert.equal(calc('2440−17×2'), 2406); assert.equal(calc('900+600÷2−50×3'), 1050); assert.equal(calc('2440−'), 2440);
  const open = (init, ext = 'undefined') => f.run(`events.length=0;keypad("測試",${init},[300,1220],value=>{events.push({value});},null,${ext})`);
  const press = s => { for (const x of s) /\d/.test(x) ? f.click('n', x) : f.click('op', x); }, got = () => f.ctx.events.at(-1)?.value;
  open(2400); press('−17−17'); assert.match(f.readout(), /^2,400 − 17 − 17 ＝2,366mm$/); f.click('ok'); assert.equal(got(), 2366);
  open(2400); press('916÷3'); assert.match(f.readout(), /＝ 305\.3305mm$/, '第一下按數字是重打；除不盡時取整數，也寫出原本多少'); f.click('ok'); assert.equal(got(), 305);
  open(2400); press('−×2'); f.click('ok'); assert.equal(got(), 4800, '連按兩個運算鍵，以後面那個為準');
  open(2440); press('−'); f.click('p', 300); f.click('ok'); assert.equal(got(), 2140, '按了運算鍵再點預設鍵：接進算式');
  open(2440); press('−1'); f.click('p', 1220); f.click('ok'); assert.equal(got(), 1220, '算式打到一半點預設鍵：換成那個數字');
  open(100); press('−17'); f.click('bk'); f.click('bk'); f.click('bk'); f.click('ok'); assert.equal(got(), 100, '刪掉算式，回到原來的數字');
  for (const [keys, why] of [['100−', /− 後面還沒打數字/], ['100−300', /比 0 小/], ['100÷0', /不能除以 0/], ['99999×9', /太大/]]) {
    open(5); press(keys); f.click('ok'); assert.equal(f.sheet.style.display, 'flex', keys); assert.match(f.readout(), why); assert.equal(got(), undefined); }
  open("''"); press('+'); assert.match(f.readout(), /先打數字，再按 \+/);
  open(1, '{check:v=>v>500?"最多 500":""}'); press('300+300'); f.click('ok'); assert.match(f.readout(), /最多 500/); press('−200'); f.click('ok'); assert.equal(got(), 400, '檢查的是算出來的答案');
  open(1); press('10+10+10+10+10+10+10+10+10+10'); f.click('ok'); assert.equal(got(), 100, '算式太長會先算完，答案不變');
  for (const [key, want] of [['+', 15], ['-', 5], ['*', 50], ['/', 2]]) { open(10); f.click('op', { '+': '+', '-': '−', '*': '×', '/': '÷' }[key]); press('5'); f.click('ok'); assert.equal(got(), want); }
});

test('平分的 ÷：前面的算式先算完，才平分', () => {
  const f = fixture({ depth: null }), press = s => { for (const x of s) /\d/.test(x) ? f.click('n', x) : f.click('op', x); };
  const open = () => f.run('events.length=0;keypad("平分","",[],(value,q)=>{events.push({value,q});},null,{div:true,blank:true,divBase:()=>1956})');
  open(); press('916−27÷3'); assert.match(f.readout(), /每格 296\.3889÷3格/); f.click('ok'); assert.deepEqual(plain(f.ctx.events[0].q), { span: 889, parts: 3 });
  open(); press('÷4'); f.click('ok'); assert.deepEqual(plain(f.ctx.events[0]), { value: 489, q: { span: 1956, parts: 4 } });
  open(); press('−56÷2'); f.click('ok'); assert.deepEqual(plain(f.ctx.events[0].q), { span: 1900, parts: 2 });
  open(); press('900÷3−'); assert.match(f.readout(), /平分後面不能再算/); f.click('ok'); assert.equal(f.ctx.events[0].value, 300);
  open(); press('900−17'); f.click('ok'); assert.deepEqual(plain(f.ctx.events[0]), { value: 883, q: null }, '沒按 ÷ 就是一般的間隔');
});

test('剖面「再放一支」：間隔自己打，也可以平分到下一支；只放一支就接著平分剩下的', () => {
  const stud = (id, y, more) => material({ id, k: 'studV', stud: true, x: 0, y, w: 27, h: 33, ...more });
  const press = (f, s) => { for (const x of s) /\d/.test(x) ? f.click('n', x) : f.click('op', x); }, ys = f => f.get('items.map(it=>it.y)');
  let f = fixture({ H: 2400, items: [stud(1, 0), stud(2, 2367)] });
  f.run('startRepeat(items[0])'); f.click('own'); press(f, '305'); assert.equal(f.run('repeatGhosts().length'), 7, '打的時候就預覽'); f.click('ok');
  assert.match(f.body(), /data-own aria-pressed="true">間隔 305</); f.click('one'); assert.deepEqual(ys(f), [0, 2367, 305]);
  f.run('sel=3;startRepeat(items[2])'); assert.equal(f.run('mode.sp'), 305, '接著放沿用自己打的間隔'); f.ctx.closeSheet();

  f = fixture({ H: 2400, items: [stud(1, 0), stud(2, 2367)] });
  f.run('startRepeat(items[0])'); f.click('own'); press(f, '÷6'); f.click('ok'); assert.match(f.body(), /2,367 平分 6 格，每格 394\.5/); f.click('all');
  assert.deepEqual(ys(f), [0, 2367, 395, 789, 1184, 1578, 1973], '上面那支已經在，不會重疊再放一支'); assert.equal(f.run('undoStack.length'), 1);

  f = fixture({ H: 2400, items: [stud(1, 0)] });
  f.run('startRepeat(items[0])'); f.click('own'); press(f, '916÷3'); f.click('ok'); f.click('one');
  for (let n = 0; n < 2; n++) { f.run('sel=items.at(-1).id;startRepeat(items.at(-1))'); f.click('one'); }
  assert.deepEqual(ys(f), [0, 305, 611, 916], '一支一支放，最後正好落在 916');
  f.run('sel=items.at(-1).id;startRepeat(items.at(-1))'); assert.deepEqual(f.get('mode'), { t: 'repeat', sp: 400 }, '平分完就回到 400');

  f = fixture({ H: 2400, items: [stud(1, 0)] }); f.run('startRepeat(items[0])'); f.click('sp', 450); f.click('own'); press(f, '700'); f.ctx.closeSheet();
  assert.equal(f.run('mode.sp'), 450, '取消：回到原來的間隔'); assert.match(f.body(), /data-sp="450" aria-pressed="true"/);
  for (const [keys, why] of [['20', /間隔 20，角材就要 33/], ['100÷9', /每格只有 11\.1，角材就要 33/], ['5000÷4', /這邊只到 2,383，放不下 5,000/], ['3000', /排不下/]]) {
    f.click('own'); press(f, keys); f.click('ok'); assert.match(f.readout(), why, keys); f.ctx.closeSheet(); }
  f.ctx.closeSheet(); assert.equal(f.run('mode'), null); assert.deepEqual(ys(f), [0]);

  f = fixture({ H: 2400, RW: 3600, items: [stud(1, 2367, { x: 400, w: 33 }), stud(2, 2367, { x: 1600, w: 33 })] });
  f.run('startRepeat(items[0])'); f.click('own'); press(f, '÷3'); f.click('ok'); f.click('all');
  assert.deepEqual(f.get('items.map(it=>it.x)'), [400, 1600, 800, 1200], '貼天花的往旁邊平分');
});

test('takeoff splits stock variants and flags design faces needing joints in both UI and copied text', () => {
  const f = fixture({ depth: 2400, items: [material({ w: 9, h: 2440, spec: '48', depth: { mode: 'range', start: 300, end: 2400 } }),
    material({ id: 2, spec: '48', edge: 'long' }), material({ id: 3, spec: '48', edge: 'short' })] });
  f.run('sdOpenBill()');
  for (const output of [f.body(), f.run('sdBillText(sdBill(items, sdContext()), sdTitle())')]) {
    assert.match(output, /設計面 1 面 · 每面 2,440 × 2,100 mm · 5.124 m²/);
    assert.match(output, /原板 4×8 板 · 剖面 2,440 × 深 1,220 mm，超出單片尺寸，需拼板/);
    assert.match(output, /剖面 1,220 × 深 2,440 mm/);
    assert.equal(output.match(/需拼板/g).length, 2); assert.match(output, /面數不代表採購片數/);
  }
});

test('takeoff drawer is read-only, describes unknown depth and provides source setup', () => {
  const f = fixture({ depth: null, items: [material(), material({ id: 2, k: 'studH', stud: true, w: 33, h: 27 }), material({ id: 3, k: 'rc', rc: true })] });
  const before = f.state(); f.run('sdOpenBill()');
  assert.equal(f.title(), '用料清單'); assert.match(f.body(), /未設定深度/);
  assert.match(f.body(), /設計面 1 面/); assert.match(f.body(), /1 支/); assert.match(f.body(), /2 件未設定深度/);
  assert.doesNotMatch(f.body(), /RC ·|RC.*斷面/);
  assert.equal(f.state(), before); assert.deepEqual(f.ctx.writes, []);
  f.click('sd-source'); f.type(3000); f.click('ok'); assert.equal(f.title(), '用料清單');
  assert.match(f.body(), /每面 600 × 3,000 mm/); assert.match(f.body(), /角材總長 3 m/);
  assert.equal(f.run('undoStack.length'), 1);
});

test('takeoff text carries actual board dimensions, timber totals, area conversion and varying-depth note', () => {
  const r = room({ pts: [[0, 0], [6000, 0], [6000, 1800], [2600, 1800], [2600, 4000], [0, 4000]] });
  // Looking down the plan makes its right-hand end the section's left wall.
  // Section x=3000..3800 crosses plan x=3000..2200, across the L-shaped notch.
  const f = fixture({ room: r, cut: cut(), items: [material({ x: 3000, w: 800, h: 9 }), material({ id: 2, k: 'studH', stud: true, x: 5000, w: 33, h: 27 })] });
  const text = f.run('sdBillText(sdBill(items,sdContext()),sdTitle())');
  assert.match(text, /A–A′ · 客廳/); assert.match(text, /每面 800 × 3,000 mm/);
  assert.match(text, /各處深 800～3,000 mm，取最長/); assert.match(text, /角材總長：3 m/);
  assert.match(text, /板材總面積：2.4 m²/); assert.match(text, /1 才＝30.3 × 30.3 cm/);
});

test('takeoff share success, cancellation and failure preserve the same generated text', async () => {
  const f = fixture(), shared = [], copied = [];
  f.ctx.navigator.share = payload => { shared.push(plain(payload)); return Promise.resolve(); };
  f.ctx.pcopyText = (text, subject) => copied.push({ text, subject });
  f.run('sdShareBill()'); await Promise.resolve();
  assert.match(shared[0].text, /構作用料清單/); assert.deepEqual(copied, []);
  assert.equal(f.ctx.events.at(-1).text, '傳出去了。');
  f.ctx.navigator.share = () => Promise.reject({ name: 'AbortError' });
  const eventCount = f.ctx.events.length; f.run('sdShareBill()'); await Promise.resolve();
  assert.deepEqual(copied, []); assert.equal(f.ctx.events.length, eventCount);
  f.ctx.navigator.share = () => Promise.reject(new Error('share unavailable'));
  f.run('sdShareBill()'); await Promise.resolve();
  assert.deepEqual(copied, [{ text: shared[0].text, subject: '用料清單' }]);
  delete f.ctx.navigator.share; f.run('sdShareBill()');
  assert.deepEqual(copied[1], copied[0]);
});

test('clipboard fallback identifies takeoff without changing the legacy room-text subject', async () => {
  const f = fixture(), copied = [];
  f.ctx.navigator.clipboard = { writeText: text => { copied.push(text); return Promise.resolve(); } };
  f.run('pcopyText("清單甲","用料清單")'); await Promise.resolve();
  assert.equal(f.ctx.events.at(-1).text, '用料清單複製好了，貼到 LINE 就可以。');
  f.run('pcopyText("客廳 3 坪")'); await Promise.resolve();
  assert.equal(f.ctx.events.at(-1).text, '房間和坪數複製好了，貼到 LINE 就可以。');
  assert.deepEqual(copied, ['清單甲', '客廳 3 坪']);
  delete f.ctx.navigator.clipboard; f.run('pcopyText("<清單>","用料清單")');
  assert.match(f.body(), /aria-label="用料清單">&lt;清單&gt;/);
  f.run('pcopyText("客廳 3 坪")'); assert.match(f.body(), /aria-label="房間和坪數"/);
});
