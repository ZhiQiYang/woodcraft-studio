'use strict';

// Exercise the shipped depth schema, setters, history, import/export and tab sync.
// The adapters replace only DOM drawing and storage, never the state transitions.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
function shipped(name, kind = 'function') {
  const m = new RegExp('^' + kind + ' ' + name + '\\b', 'm').exec(script);
  assert(m, 'shipped declaration ' + name);
  for (let end = script.indexOf('\n', m.index); end >= 0; end = script.indexOf('\n', end + 1)) {
    const s = script.slice(m.index, end); try { new vm.Script(s); return s; } catch (_) {}
  }
  throw Error('cannot extract ' + name);
}
const begin = script.indexOf('/* ---------- 剖面連動存檔 ---------- */');
const end = script.indexOf('/* ---------- 剖面連動存檔結束 ---------- */', begin);
assert(begin > 0 && end > begin);
const block = script.slice(begin, end);
const depthBegin = script.indexOf('/* ---------- 材料深度存檔 ---------- */');
const depthEnd = script.indexOf('/* ---------- 材料深度存檔結束 ---------- */', depthBegin);
assert(depthBegin > 0 && depthEnd > depthBegin);
const depthBlock = ['sdRangeError', 'sdRepeatError'].map(n => shipped(n)).join('\n') + '\n' + script.slice(depthBegin, depthEnd);
const geometry = script.slice(script.indexOf('/* ---------- 剖面線幾何 ---------- */'),
  script.indexOf('/* ---------- 剖面線幾何結束 ---------- */'));
const plain = o => JSON.parse(JSON.stringify(o));
const scene = (id = 1, RW = 4000) => ({ H: 2800, RW, nextId: id + 1, items: [{ id, k: 'cal', x: 100, y: 100, w: 600, h: 9, fixed: false, stud: false }], lines: [] });
const cut = (id = 1, extra = {}) => ({ id, label: String.fromCharCode(64 + id), rid: 1, axis: 'h', side: 1, at: [2000, 1200], section: scene(10 + id), ...extra });
const room = () => ({ id: 1, name: '客廳', closed: true, pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], t: [120, 120, 120, 120], ops: [] });

function fixture() {
  const storage = new Map(), writes = [], timers = new Map(), notes = new Map(), toasts = []; let tid = 0;
  const ctx = vm.createContext({
    console, storage, writes, notes, toasts, seed: { legacy: scene(1, 3600), plan: { v: 1, T: 120, nextId: 2, nextSectionId: 3, rooms: [room()], sections: [cut(), cut(2, { axis: 'v' })] } },
    setTimeout(fn) { const id = ++tid; timers.set(id, fn); return id; }, clearTimeout(id) { timers.delete(id); },
    lsGet: key => storage.get(key) ?? null, stPut(key, value) { storage.set(key, value); writes.push({ key, value }); return true; },
    localStorage: { getItem: key => storage.get(key) ?? null },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pnum: value => typeof value === 'number' && Number.isFinite(value), pinR: (value, cap) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= cap,
    matOf: k => k === 'cal' || k === 'studH' ? { name: k } : null, SPECS: {},
    menuOpen: () => false, closeMenu() {}, closeSheet() { ctx.sheet.style.display = 'none'; },
    sheet: { style: { display: 'none' } }, bar: { style: { display: 'none' } },
    hideBar() { ctx.bar.style.display = 'none'; }, toast: text => toasts.push(text), note: (id, value) => value ? notes.set(id, value) : notes.delete(id),
    syncBall() {}, syncViews() {}, psync() {}, prender() {}, pbarOff() {}, pquiet() {}, closePad() {}, pPadDraw() {}, pfitAll() {},
    povNew: () => '', pMeasureAfterEdit() {}, bootMsg: text => toasts.push(text), svBadge() {},
    pconflict: () => notes.set('tab-p', true), sconflict: () => notes.set('tab-s', true), pnoteRO() {},
    pprev: () => null, pbak: () => true, pnRooms: p => String(p.rooms.length), pping: () => '3.63',
    pcheck: o => ({ plan: o, bad: 0 }),
    showBar(text, actions) { ctx.confirmation = { text, actions }; ctx.bar.style.display = 'flex'; },
  });
  const declarations = ['proom', 'MT_KEY', 'mtFail', 'sCore', 'snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'sclean', 'pclean', 'sEmpty', 'pkeepPrev', 'mtCopy'];
  const functions = ['pMeasurePending', 'scEligible', 'scSyncPlan', 'mtReadRaw', 'mtRead', 'mtIOCurrent', 'scheck', 'sapply', 'sload', 'ssave', 'ssaveNow', 'sput', 'sext', 'stheirs', 'sforce', 'ppush', 'punpush', 'prestore', 'pUndo', 'pRedo', 'pdone', 'psave', 'psaveNow', 'pput', 'pextSaved', 'pkeepThen', 'pClear', 'papply', 'gPush', 'gBack', 'flushAll', 'secClear'];
  vm.runInContext(`
    const SKEY='gz-sec',PKEY='gz-plan',PREV='gz-plan-prev';
    let H=seed.legacy.H,items=seed.legacy.items,lines=seed.legacy.lines,nextId=seed.legacy.nextId,env={RW:seed.legacy.RW,room:false};
    let sdDepth=null,sel=null,selL=null,mode=null,g=null,undoStack=[],redoStack=[],mtSourceId=null,mtRoomBounds=false;
    const pts=new Map();let page='sec';
    let plan=seed.plan,pU=[],pR=[],pK=null,psel=null,pdraw=null,ppad=null,pstart=null,PG=null,ptrace=null,povSeen=null;
    let pdirty=false,psaveT=0,pRO=false,pLastRaw=null,pRevN=0,sRO=false,sLast=null,sRaw=null,sRev=0,sT=0;
    const svFail={s:'',p:''};
    const render=()=>ssave(),fitHome=()=>render(),fitAll=()=>render();
    const switchPage=to=>{page=to;};
    ${geometry}
    ${block}
    ${depthBlock}
    ${declarations.map(n => shipped(n, 'const')).join('\n')}
    ${functions.map(n => shipped(n)).join('\n')}
    scSyncPlan();sLast=sCore();
  `, ctx);
  const run = s => vm.runInContext(s, ctx);
  const get = s => plain(run(s));
  const flush = () => { for (let n = 0; timers.size && n < 20; n++) { const q = [...timers.values()]; timers.clear(); q.forEach(fn => fn()); } assert.equal(timers.size, 0); };
  return { ctx, run, get, storage, writes, notes, toasts, flush };
}

// Use the real drawer/keypad controller for replacement/undo lifecycle tests.
// These small nodes provide DOM measurements and text slots, not save behavior.
function drawerFixture() {
  const f = fixture(), classes = { add() {}, remove() {}, contains() { return false; } }, readout = { innerHTML: '', classList: classes, offsetWidth: 200 };
  Object.assign(f.ctx.sheet, { classList: classes, className: '', innerHTML: '', offsetHeight: 320, contains: () => false, setAttribute() {}, querySelector: () => readout });
  Object.assign(f.ctx, {
    document: { activeElement: null, body: {} }, app: { clientHeight: 700, contains: () => false }, hint: { style: {} }, toastEl: { style: { display: 'none' } },
    $: () => ({ focus() {} }), ic: () => '', esc: value => String(value), fmt: value => String(Math.round(value)), LS: () => false,
    focusBack() {}, autoMenu() {}, syncInert() {}, relayout() {}, toastOff() {}, sdFocus() {}, zoomTo() {}, label: it => `材料 ${it.id}`, sdDefaultSize: () => 27,
    sdResolve: () => ({ known: true, count: 1, start: 0, end: 3000, length: 3000 }), sdValidate: () => '',
    scName: c => `${c.label}–${c.label}′`,
  });
  f.run(`let sheetClose=null,sheetOpener=null,kpKey=null,orientTmp=null,lsOn=false,view={s:1,ox:0,oy:3000};
    const W=()=>390,go=v=>{view={...v};};
    ${['openSheet', 'closeSheet', 'keypad', 'sdContext', 'sdOpenItem', 'sdSectionDepth'].map(n => shipped(n)).join('\n')}`);
  f.click = (selector, dataset = {}) => {
    const handler = f.ctx.sheet.onclick; if (!handler) return false;
    handler({ target: { closest: target => target === selector ? { dataset } : null } }); return true;
  };
  return f;
}

test('legacy scenes remain depth-free in snapshots, linked state and serialized storage', () => {
  const f = fixture(), original = f.get('slState()'); f.ctx.old = plain(original);
  assert.equal(f.run('sdDepth'), null); assert.equal(f.run('"depth" in JSON.parse(snapshot())'), false);
  assert.equal(f.run('"depth" in slState()'), false); assert.equal(f.run('"depth" in scheck(old).st'), false);
  assert.deepEqual(JSON.parse(f.run('sCore()')), original); assert.equal(f.run('scheck(old).bad'), 0);
  f.storage.set('gz-sec', JSON.stringify({ v: 1, ...original })); f.run('sload();flushAll()');
  assert.equal(f.run('sdDepth'), null); assert.equal(f.writes.length, 0);
});

test('manual depth is a single reversible change and removing it restores optional-field absence', () => {
  const f = fixture(); assert.equal(f.run('sdSetDepth(3600)'), true); assert.equal(f.run('undoStack.length'), 1);
  f.flush(); assert.equal(JSON.parse(f.storage.get('gz-sec')).depth, 3600);
  f.run('doUndo()'); f.flush(); assert.equal(f.run('sdDepth'), null); assert.equal('depth' in JSON.parse(f.storage.get('gz-sec')), false);
  f.run('doRedo()'); assert.equal(f.run('sdDepth'), 3600); assert.equal(f.run('sdSetDepth(null)'), true); assert.equal(f.run('sdDepth'), null);
  f.run('doUndo()'); assert.equal(f.run('sdDepth'), 3600); f.run('doRedo()'); assert.equal(f.run('sdDepth'), null);
});

test('manual-depth no-ops and invalid values preserve geometry, selection and redo', () => {
  const f = fixture(); f.run('sdSetDepth(3000);pushUndo();items[0].x=777;render();doUndo();sel=1');
  const state = () => f.get('({sdDepth,items,sel,undoStack,redoStack})'), before = state();
  for (const value of [3000, 0, 9, -1, 2e6 + 1, NaN, Infinity, '3000', undefined]) {
    f.ctx.value = value; assert.equal(f.run('sdSetDepth(value)'), false); assert.deepEqual(state(), before);
  }
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 777);
  for (const value of [10, 2e6]) { f.ctx.value = value; assert.equal(f.run('sdSetDepth(value)'), true); assert.equal(f.run('sdDepth'), value); }
});

test('range setting is cloned, selected and independently undoable without changing cross-section geometry', () => {
  const f = fixture(); f.ctx.setting = { mode: 'range', start: 150, end: 2100 }; const original = f.get('items[0]');
  assert.equal(f.run('sdSetItemDepth(1,setting)'), true); assert.equal(f.run('sel'), 1); assert.equal(f.run('undoStack.length'), 1);
  f.ctx.setting.end = 9999; assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 150, end: 2100 });
  const configured = f.get('items[0]'); assert.deepEqual({ ...configured, depth: undefined }, { ...original, depth: undefined });
  f.run('doUndo()'); assert.deepEqual(f.get('items[0]'), original);
  f.run('doRedo()'); assert.deepEqual(f.get('items[0]'), configured);
});

test('same item depth, full defaults and invalid edits do not consume redo or change selection', () => {
  const f = fixture(); f.run('sdSetItemDepth(1,{mode:"repeat",start:0,end:3000,spacing:450,size:27});pushUndo();items[0].x=888;render();doUndo();sel=1');
  const state = () => f.get('({items,sel,undoStack,redoStack})'), before = state();
  assert.equal(f.run('sdSetItemDepth(1,{size:27,spacing:450,end:3000,start:0,mode:"repeat"})'), false);
  for (const config of [{ mode: 'full' }, { mode: 'range', start: -1, end: 10 }, { mode: 'repeat', start: 0, end: 100, spacing: 0, size: 27 }]) {
    f.ctx.setting = config; assert.equal(f.run('sdSetItemDepth(1,setting)'), false); assert.deepEqual(state(), before);
  }
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 888);
  assert.equal(f.run('sdSetItemDepth(1,null)'), true); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
  f.run('doUndo()'); assert.equal(f.run('items[0].depth.mode'), 'repeat'); f.run('doRedo()');
  const full = state(); assert.equal(f.run('sdSetItemDepth(1,null)'), false); assert.deepEqual(state(), full);
});

test('RC and missing materials reject depth edits without mutating the scene', () => {
  const f = fixture(); f.run('items.push({id:2,k:"rc",rc:true,x:0,y:0,w:300,h:300});sel=2');
  const before = f.get('({items,sel,undoStack,redoStack})');
  assert.equal(f.run('sdSetItemDepth(2,{mode:"range",start:0,end:100})'), false);
  assert.equal(f.run('sdSetItemDepth(999,{mode:"range",start:0,end:100})'), false);
  assert.deepEqual(f.get('({items,sel,undoStack,redoStack})'), before);
});

test('the saved schema preserves valid finite ranges and repetition settings beyond current depth', () => {
  const f = fixture();
  for (const setting of [
    { mode: 'range', start: 0, end: 2e6 }, { mode: 'range', start: 100.5, end: 200.75 },
    { mode: 'repeat', start: 50, end: 3100, spacing: 450, size: 27 }, { mode: 'repeat', start: 0, end: 10, spacing: 2e6, size: 10 }
  ]) {
    f.ctx.saved = { ...scene(), depth: 500 }; f.ctx.saved.items[0].depth = plain(setting);
    const checked = f.get('scheck(saved)'); assert.equal(checked.bad, 0); assert.deepEqual(checked.st.items[0].depth, setting); assert.equal(checked.st.depth, 500);
  }
});

test('malformed material depth is removed with a warning while the material itself remains intact', () => {
  const f = fixture();
  const bad = [null, [], 'full', {}, { mode: 'full' }, { mode: 'range', start: -1, end: 10 }, { mode: 'range', start: 10, end: 10 },
    { mode: 'range', start: 10, end: 9 }, { mode: 'range', start: 0, end: 2e6 + 1 }, { mode: 'range', start: 0, end: Infinity },
    { mode: 'range', start: NaN, end: 100 }, { mode: 'range', start: '0', end: 100 },
    { mode: 'repeat', start: 0, end: 100, spacing: 10, size: 101 }, { mode: 'repeat', start: 0, end: 100, spacing: -1, size: 10 },
    { mode: 'repeat', start: 0, end: 100, spacing: 10, size: 0 }, { mode: 'repeat', start: 0, end: 100, spacing: Infinity, size: 10 }];
  for (const setting of bad) {
    f.ctx.saved = scene(); f.ctx.saved.items[0].depth = setting; const checked = f.get('scheck(saved)');
    assert.equal(checked.bad, 1); assert.equal(checked.st.items.length, 1); assert.equal(checked.st.items[0].id, 1); assert.equal('depth' in checked.st.items[0], false);
  }
  f.ctx.saved = { ...scene(), items: [{ id: 2, k: 'rc', rc: true, x: 0, y: 0, w: 500, h: 300, depth: { mode: 'range', start: 0, end: 100 } }] };
  const checked = f.get('scheck(saved)'); assert.equal(checked.bad, 1); assert.equal(checked.st.items.length, 1); assert.equal(checked.st.items[0].rc, true); assert.equal('depth' in checked.st.items[0], false);
});

test('invalid manual depth is dropped while old and valid scenes retain their original field shape', () => {
  const f = fixture();
  for (const value of [null, 0, 9, -1, 2e6 + 1, NaN, Infinity, '3600']) {
    f.ctx.saved = { ...scene(), depth: value }; const checked = f.get('scheck(saved)'); assert.equal(checked.bad, 1); assert.equal('depth' in checked.st, false); assert.equal(checked.st.items.length, 1);
  }
  for (const value of [10, 3600.5, 2e6]) { f.ctx.saved = { ...scene(), depth: value }; assert.equal(f.run('scheck(saved).st.depth'), value); assert.equal(f.run('scheck(saved).bad'), 0); }
  f.ctx.saved = scene(); assert.equal(f.run('scheck(saved).bad'), 0); assert.equal(f.run('Object.hasOwn(scheck(saved).st,"depth")'), false);
});

test('switching linked drawings retains legacy manual depth and saves item settings through plan history', () => {
  const f = fixture(); f.run('sdSetDepth(4200);slSelect(1)'); assert.equal(f.run('sdDepth'), null); assert.equal(f.run('sdSetDepth(3000)'), false);
  assert.equal(JSON.parse(f.run('sCore()')).depth, 4200); assert.equal(f.run('sdSetItemDepth(11,{mode:"range",start:100,end:2500})'), true); f.flush();
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan')).sections[0].section.items[0].depth, { mode: 'range', start: 100, end: 2500 });
  assert.equal(f.run('pU.length'), 1); f.run('doUndo()'); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
  f.run('doRedo();slSelect(2)'); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
  f.run('slSelect(1)'); assert.equal(f.run('items[0].depth.end'), 2500); f.run('slSelect(null)'); assert.equal(f.run('sdDepth'), 4200);
  assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false); f.run('doUndo()'); assert.equal(f.run('sdDepth'), null);
});

test('optional per-scene depth survives state snapshots without replacing linked cut depth', () => {
  const f = fixture(); f.run('plan.sections[0].depth=1800;plan.sections[0].section.depth=2500;slSelect(1);sdSetItemDepth(11,{mode:"repeat",start:0,end:1400,spacing:300,size:27})');
  assert.equal(f.run('sdDepth'), 2500); assert.equal(f.run('plan.sections[0].depth'), 1800); assert.equal(f.run('plan.sections[0].section.depth'), 2500);
  f.run('doUndo()'); assert.equal(f.run('sdDepth'), 2500); assert.equal(f.run('plan.sections[0].depth'), 1800);
  f.run('slSelect(2)'); assert.equal(f.run('sdDepth'), null); f.run('slSelect(1)'); assert.equal(f.run('sdDepth'), 2500);
});

test('replacing a shallow-copied item setting cannot change the original material', () => {
  const f = fixture(); f.run('sdSetItemDepth(1,{mode:"range",start:0,end:1500});items.push(Object.assign({},items[0],{id:2}));sdSetItemDepth(2,{mode:"range",start:200,end:2100})');
  assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 0, end: 1500 }); assert.deepEqual(f.get('items[1].depth'), { mode: 'range', start: 200, end: 2100 });
  assert.equal(f.run('items[0].depth===items[1].depth'), false); assert.equal(f.run('sel'), 2);
});

test('section clear preserves manual depth and restores material settings through undo and redo', () => {
  const f = fixture(); f.run('sdSetDepth(4000);sdSetItemDepth(1,{mode:"range",start:0,end:3000});items.push({id:2,k:"rc",rc:true,x:0,y:0,w:300,h:300});secClear()');
  f.ctx.confirmation.actions.find(a => a[0] === '清空')[1](); assert.equal(f.run('sdDepth'), 4000); assert.equal(f.run('items.length'), 1); assert.equal(f.run('items[0].rc'), true);
  f.run('doUndo()'); assert.equal(f.run('sdDepth'), 4000); assert.equal(f.run('items[0].depth.end'), 3000);
  f.run('doRedo()'); assert.equal(f.run('sdDepth'), 4000); assert.equal(f.run('items.length'), 1);
});

test('legacy tab synchronization updates manual depth while an active linked drawing stays untouched', () => {
  const f = fixture(); f.run('sdSetDepth(4000);flushAll();slSelect(1);sdSetItemDepth(11,{mode:"range",start:0,end:1500});flushAll()');
  const foreign = { v: 1, rev: 99, ...scene(33, 6000), depth: 5100 }; foreign.items[0].depth = { mode: 'repeat', start: 0, end: 4500, spacing: 600, size: 27 };
  f.storage.set('gz-sec', JSON.stringify(foreign)); f.run('sext()'); assert.equal(f.run('sdDepth'), null); assert.equal(f.run('items[0].depth.end'), 1500);
  assert.equal(JSON.parse(f.run('sCore()')).depth, 5100); f.run('slSelect(null)'); assert.equal(f.run('sdDepth'), 5100); assert.equal(f.run('items[0].depth.mode'), 'repeat');
});

test('remote plan sync preserves linked settings and leaves the legacy manual depth independent', () => {
  const f = fixture(); f.run('sdSetDepth(4000);slSelect(1)'); f.ctx.remote = f.get('plan');
  f.ctx.remote.sections[0].section.items[0].depth = { mode: 'repeat', start: 200, end: 2200, spacing: 400, size: 33 };
  f.run('pput(remote,JSON.stringify(remote),true)'); assert.equal(f.run('items[0].depth.spacing'), 400); assert.equal(JSON.parse(f.run('sCore()')).depth, 4000);
  f.run('doUndo()'); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false); assert.equal(JSON.parse(f.run('sCore()')).depth, 4000);
});

test('real export/import roundtrip retains manual depth, material ranges and linked repetition settings', () => {
  const f = fixture(); Object.assign(f.ctx, { HTMLAnchorElement: { prototype: {} }, navigator: {}, pfname: () => 'drawing.json', ptext: text => { f.ctx.exported = text; } });
  f.run(`${shipped('PLIM', 'const')}\n${['proomOK', 'pnotesOK', 'pfixOps', 'pcheck', 'pexport', 'pimport'].map(n => shipped(n)).join('\n')}`);
  f.run('sdSetDepth(4200);sdSetItemDepth(1,{mode:"range",start:0,end:3500});slSelect(1);sdSetItemDepth(11,{mode:"repeat",start:50,end:1700,spacing:400,size:27});pexport()');
  const exported = JSON.parse(f.ctx.exported); assert.equal(exported.sec.depth, 4200); assert.equal(exported.sec.items[0].depth.end, 3500);
  assert.equal(exported.plan.sections[0].section.items[0].depth.spacing, 400); assert.equal('depth' in exported.plan.sections[0].section, false);
  f.run('sdSetItemDepth(11,null);pimport(exported)'); f.ctx.confirmation.actions.find(a => a[0] === '平面和剖面都換')[1](); f.flush();
  assert.equal(f.run('items[0].depth.spacing'), 400); assert.equal(JSON.parse(f.run('sCore()')).depth, 4200); assert.equal(JSON.parse(f.run('sCore()')).items[0].depth.end, 3500);
  const backup = JSON.parse(f.storage.get('gz-plan-prev')); assert.equal(backup.sec.depth, 4200); assert.equal(backup.sec.items[0].depth.end, 3500);
});

test('cancelled material drag retains depth settings and does not add a history step', () => {
  const f = fixture(); f.run('slSelect(1);sdSetItemDepth(11,{mode:"range",start:100,end:1700});pushUndo();items[0].x=999;render();doUndo();g={t:"drag",hit:items[0],i0:{x:items[0].x,y:items[0].y}};gPush(g);items[0].x=555;render();gBack(g);flushAll()');
  assert.equal(f.run('items[0].x'), 100); assert.equal(f.run('pU.length'), 1); assert.equal(f.run('pR.length'), 1); assert.equal(f.run('items[0].depth.end'), 1700);
  assert.equal(JSON.parse(f.storage.get('gz-plan')).sections[0].section.items[0].depth.end, 1700);
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 999); assert.equal(f.run('items[0].depth.end'), 1700);
});

test('loading a foreign linked plan closes a real material draft before it can overwrite matching item IDs', () => {
  const f = drawerFixture(); f.run('slSelect(1);sel=11;sdOpenItem(11)');
  f.click('[data-sdmode]', { sdmode: 'range' }); f.click('[data-sdf]', { sdf: 'end' }); f.click('[data-p]', { p: '1500' }); f.click('[data-ok]');
  assert.equal(f.ctx.sheet.style.display, 'flex'); assert.equal(f.run('pU.length'), 0); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
  f.ctx.remote = f.get('plan'); f.ctx.remote.sections[0].section.items[0].depth = { mode: 'range', start: 100, end: 2700 };
  f.run('pput(remote,JSON.stringify(remote),true)');
  assert.equal(f.ctx.sheet.style.display, 'none'); assert.equal(f.ctx.sheet.onclick, null); assert.equal(f.run('sheetClose'), null);
  assert.equal(f.run('sel'), 11); assert.deepEqual(f.get('items[0].depth'), { mode: 'range', start: 100, end: 2700 });
  assert.equal(f.click('[data-sd-apply]'), false); assert.equal(f.run('items[0].depth.end'), 2700);
  f.run('doUndo()'); assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false); assert.equal(f.ctx.sheet.style.display, 'none');
});

test('foreign linked replacement silently closes a source-depth child keypad without reopening the old parent', () => {
  const f = drawerFixture(); f.run('slSelect(1);sel=11;sdOpenItem(11)'); f.click('[data-sd-source]');
  assert.match(f.ctx.sheet.innerHTML, /看多深/); assert.equal(typeof f.run('sheetClose'), 'function');
  f.ctx.remote = f.get('plan'); f.ctx.remote.sections[0].section.items[0].x = 777;
  f.run('pput(remote,JSON.stringify(remote),true)');
  assert.equal(f.ctx.sheet.style.display, 'none'); assert.equal(f.ctx.sheet.onclick, null); assert.equal(f.run('sheetClose'), null);
  assert.equal(f.run('items[0].x'), 777); assert.equal(f.click('[data-ok]'), false);
  assert.equal(f.run('Object.hasOwn(plan.sections[0],"depth")'), false); assert.equal(f.run('pU.length'), 1);
});

test('linked undo and redo silently close child keyboards instead of reviving stale depth drafts', () => {
  const f = drawerFixture(); f.run('slSelect(1);pushUndo();items[0].x=777;render();sdOpenItem(11)');
  f.click('[data-sdmode]', { sdmode: 'range' }); f.click('[data-sdf]', { sdf: 'end' });
  assert.equal(typeof f.run('sheetClose'), 'function'); f.run('doUndo()');
  assert.equal(f.ctx.sheet.style.display, 'none'); assert.equal(f.ctx.sheet.onclick, null); assert.equal(f.run('items[0].x'), 100);
  f.run('sdOpenItem(11)'); f.click('[data-sd-source]'); f.run('doRedo()');
  assert.equal(f.ctx.sheet.style.display, 'none'); assert.equal(f.ctx.sheet.onclick, null); assert.equal(f.run('items[0].x'), 777);
  assert.equal(f.run('Object.hasOwn(items[0],"depth")'), false);
});
