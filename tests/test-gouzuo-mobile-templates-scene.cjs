'use strict';

// Run the actual template apply/capture/thumbnail commands together with section
// history and linked-document switching. Only browser drawing and storage are
// adapted; expected geometry is stated independently of the implementation.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];

function shipped(name) {
  const start = new RegExp('^(?:function|const|let) ' + name + '\\b', 'm').exec(script);
  assert(start, 'missing shipped declaration: ' + name);
  for (let end = script.indexOf('\n', start.index); end >= 0; end = script.indexOf('\n', end + 1)) {
    const code = script.slice(start.index, end);
    try { new vm.Script(code); return code; } catch (_) {}
  }
  throw Error('cannot extract shipped declaration: ' + name);
}
function block(from, to) {
  const a = script.indexOf(from), b = script.indexOf(to, a);
  assert(a >= 0 && b > a, 'missing block: ' + from);
  return script.slice(a, b);
}
const plain = value => JSON.parse(JSON.stringify(value));
const material = (id, extra = {}) => ({ id, k: 'cal', x: 100, y: 100, w: 600, h: 9, fixed: false, stud: false, ...extra });
const base = () => ({ H: 2800, RW: 4000, items: [material(1)], lines: [], nextId: 2 });
const saved = (id = 'tpl-alpha') => ({
  id, name: '客廳天花範本', createdAt: 1765000000000, updatedAt: 1765000000000,
  section: {
    H: 3200, RW: 5000, depth: 2400, nextId: 90,
    items: [
      material(31, { x: 0, y: 0, w: 1830, depth: { mode: 'range', start: 100, end: 1100 } }),
      material(32, { k: 'studV', x: 4000, y: 200, w: 27, h: 33, stud: true,
        depth: { mode: 'repeat', start: 0, end: 2400, spacing: 600, size: 33 } }),
    ],
    lines: [{ id: 70, pts: [[50, 500], [1600, 500], [1600, 1300]] }],
  },
});

function fixture() {
  const toasts = [], storage = new Map(), fits = [], classes = new Set(), sheet = {
    style: { display: 'none' }, innerHTML: '', onclick: null,
    classList: { add(...names) { names.forEach(name => classes.add(name)); }, remove(...names) { names.forEach(name => classes.delete(name)); }, contains(name) { return classes.has(name); } },
  };
  const seed = {
    legacy: base(),
    plan: { v: 1, T: 120, nextId: 2, nextSectionId: 3,
      rooms: [{ id: 1, name: '客廳', closed: true, pts: [[0, 0], [4000, 0], [4000, 3600], [0, 3600]] }],
      sections: [1, 2].map(id => ({ id, label: id === 1 ? 'A' : 'B', rid: 1, axis: 'h', side: 1,
        at: [2000, 1200], resolvedDepth: 2400, section: { ...base(), items: [material(10 + id)], nextId: 12 + id } })),
    },
  };
  const context = vm.createContext({
    seed, sheet, storage, toasts, fits, console,
    pnum: v => typeof v === 'number' && Number.isFinite(v),
    pinR: (v, cap) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= cap,
    matOf: k => ['cal', 'studV', 'studH', 'wood'].includes(k) ? { name: k } : null,
    SPECS: {}, fmt: n => String(Math.round(n)), label: i => i.rc ? 'RC' : i.k,
    esc: value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    ic: name => `<i data-icon="${name}"></i>`,
    toast: (...args) => toasts.push(args), menuOpen: () => false, closeMenu() {}, hideBar() {},
    closeSheet() { sheet.style.display = 'none'; },
    openSheet(title, text) { sheet.title = title; sheet.innerHTML = text; sheet.style.display = 'flex'; },
    note() {}, pquiet() {}, pbarOff() {}, closePad() {}, pPadDraw() {}, psync() {}, syncBall() {},
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    lsGet: key => storage.get(key) ?? null,
    stPut: (key, value) => { storage.set(key, value); return true; },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
  });
  const functions = [
    'sCore', 'snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'hit2', 'changedCollision',
    'sdStoredSetting', 'scheck', 'sapply', 'sdContext', 'scOverflow',
    'pMeasurePending', 'scEligible', 'scSyncPlan', 'ppush', 'prestore', 'pUndo', 'pRedo',
    'mtCanSave', 'mtCapture', 'mtAdapt', 'mtApply', 'mtThumb', 'thumb', 'stud', 'TPLS',
    'mtSourceEntry', 'openTemplates', 'mtOpenEntry',
    'mtTemplateCards', 'mtApplyBuiltin',
  ];
  vm.runInContext(`
    const SKEY='gz-sec';
    let H=seed.legacy.H,env={RW:seed.legacy.RW,room:true},items=seed.legacy.items,lines=seed.legacy.lines,nextId=seed.legacy.nextId;
    let sdDepth=null,mtSourceId=null,mtRoomBounds=false,sel=null,selL=null,mode=null,g=null,undoStack=[],redoStack=[];
    const pts=new Map();let page='sec',plan=seed.plan,pU=[],pR=[],pK=null,psel=null,povSeen=null,ptrace=null,pdraw=null,ppad=null;
    const proom=id=>plan.rooms.find(r=>r.id===id);
    const render=()=>slCommit(),prender=()=>{},psave=()=>slCommit();
    const fitItems=(...args)=>{fits.push(args);render();},fitAll=fitItems,fitHome=fitItems;
    ${block('/* ---------- 剖面線幾何 ---------- */', '/* ---------- 剖面線幾何結束 ---------- */')}
    ${block('/* ---------- 我的範本資料 ---------- */', '/* ---------- 我的範本資料結束 ---------- */')}
    ${block('/* ---------- 剖面連動存檔 ---------- */', '/* ---------- 剖面連動存檔結束 ---------- */')}
    ${functions.map(shipped).join('\n')}
  `, context);
  const run = code => vm.runInContext(code, context);
  const get = code => plain(run(code));
  const put = (name, value) => { context[name] = plain(value); };
  return { run, get, put, context, sheet, storage, toasts, fits };
}

test('capture saves live materials, finish lines and depth independently of the source template', () => {
  const f = fixture(), entry = saved(); f.put('entry', entry);
  f.run('sapply(entry.section);mtSourceId=entry.id');
  const captured = f.get('mtCapture()');
  assert.deepEqual(captured, entry.section);
  assert.equal(Object.hasOwn(captured, 'templateId'), false);
  f.run('const copied=mtCapture();copied.items[0].depth.end=999;copied.lines[0].pts[0][0]=888');
  assert.equal(f.run('items[0].depth.end'), 1100);
  assert.equal(f.run('lines[0].pts[0][0]'), 50);
  f.run('slSelect(1);items[0].x=723;lines=[{id:80,pts:[[0,250],[900,250]]}];nextId=81;sdDepth=999');
  assert.equal(f.run('plan.sections[0].section.items[0].x'), 100);
  const linked = f.get('mtCapture()');
  assert.equal(linked.items[0].x, 723, 'capture the edited live section, not its last save');
  assert.deepEqual(linked.lines, [{ id: 80, pts: [[0, 250], [900, 250]] }]);
  assert.equal(linked.depth, 2400, 'copy the current resolved linked depth for later standalone use');
  f.run('slLinked().detached=true');
  assert.equal(Object.hasOwn(f.get('mtCapture()'), 'depth'), false, 'a detached room has no current resolved depth');
});

test('opening an unlinked template replaces the whole scene with one reversible history step', () => {
  const f = fixture(), entry = saved(); f.put('entry', entry);
  f.run('sdDepth=1500;mtSourceId="tpl-before"'); const before = f.get('slState()');
  assert.equal(f.run('mtApply(entry).ok'), true);
  assert.deepEqual(f.get('slState()'), { ...entry.section, templateId: entry.id });
  assert.equal(f.run('undoStack.length'), 1); assert.equal(f.run('redoStack.length'), 0);
  f.run('items[0].depth.end=1234;lines[0].pts[0][0]=555');
  assert.deepEqual(f.get('entry'), entry, 'opening must not alias the saved template data');
  f.run('doUndo()'); assert.deepEqual(f.get('slState()'), before);
  f.run('doRedo()'); assert.equal(f.run('mtSourceId'), entry.id);
  assert.equal(f.run('items[0].depth.end'), 1234); assert.equal(f.run('lines[0].pts[0][0]'), 555);
  assert.equal(f.run('env.RW'), 5000); assert.equal(f.run('H'), 3200); assert.equal(f.run('sdDepth'), 2400);
});

test('next material IDs remain unique after template open, undo and redo', () => {
  const f = fixture(), entry = saved(); entry.section.nextId = 71; f.put('entry', entry);
  assert.equal(f.run('mtApply(entry).ok'), true);
  assert(f.run('nextId') > 70, 'both material and finish-line IDs reserve the next ID');
  f.run('pushUndo();items.push({id:nextId++,k:"cal",x:0,y:20,w:100,h:9,stud:false,fixed:false});render()');
  const newId = f.run('items[2].id'); f.run('doUndo();doRedo()');
  assert.equal(f.run('items[2].id'), newId);
  f.run('doUndo();pushUndo();lines.push({id:nextId++,pts:[[0,30],[100,30]]});render()');
  const ids = f.get('items.concat(lines).map(i=>i.id)'); assert.equal(new Set(ids).size, ids.length);
  assert(f.run('nextId') > Math.max(...ids));
});

function anchorScene() {
  return { H: 2800, RW: 4000, nextId: 20, depth: 3300,
    items: [
      material(1, { k: 'studV', stud: true, x: 3973, y: 100, w: 27, h: 33 }),
      material(2, { x: 3373, y: 100 }),
      material(3, { k: 'studH', stud: true, x: 100, y: 2767, w: 33, h: 33 }),
      material(4, { x: 100, y: 2758 }),
      material(5, { k: 'studV', stud: true, x: 3973, y: 2767, w: 27, h: 33 }),
      material(6, { x: 200, y: 300, w: 400 }),
      material(7, { k: 'studV', stud: true, x: 0, y: 100, w: 27, h: 33 }),
    ], lines: [{ id: 12, pts: [[100, 500], [3500, 500]] }],
  };
}

test('linked-size adaptation moves direct and stud-adjacent right/top anchors using original coordinates', () => {
  const f = fixture(), source = anchorScene(); f.put('source', source);
  const result = f.get('mtAdapt(source,2000,2400)'); assert.equal(result.ok, true);
  assert.equal(result.section.RW, 2000); assert.equal(result.section.H, 2400);
  assert.deepEqual(result.section.items.map(i => [i.id, i.x, i.y]), [
    [1, 1973, 100], [2, 1373, 100], [3, 100, 2367], [4, 100, 2358],
    [5, 1973, 2367], [6, 200, 300], [7, 0, 100],
  ]);
  assert.deepEqual(result.section.lines, source.lines, 'existing resize rules leave finish-line coordinates intact');
  assert.deepEqual(f.get('source'), source, 'adaptation is pure');
  f.run('source.items.reverse()'); const reversed = f.get('mtAdapt(source,2000,2400).section.items');
  assert.deepEqual(reversed.sort((a, b) => a.id - b.id), result.section.items);
});

test('opening a linked template retains current width, height and section depth, and retains overflow', () => {
  const f = fixture(); const entry = saved('tpl-linked');
  entry.section = { H: 3200, RW: 5000, depth: 900, nextId: 12,
    items: [material(8, { x: 500, y: 200, w: 4500 }),
      material(9, { k: 'rc', rc: true, x: 0, y: 3000, w: 400, h: 200 })],
    lines: [{ id: 10, pts: [[100, 700], [4800, 700]] }],
  };
  f.put('entry', entry); f.run('slSelect(1)'); const before = f.get('slState()');
  assert.equal(f.run('mtApply(entry).ok'), true);
  assert.equal(f.run('env.RW'), 4000); assert.equal(f.run('H'), 2800);
  assert.equal(f.run('sdContext().depth'), 2400);
  assert.equal(f.run('sdDepth'), null, 'do not substitute the template depth into a linked section');
  assert.equal(f.run('items.length'), 2); assert.equal(f.run('items[0].x'), -500);
  assert.equal(f.run('scOverflow(items[0])'), true); assert.equal(f.run('items[1].y'), 2600);
  assert.deepEqual(f.get('lines'), entry.section.lines);
  assert.equal(f.run('pU.length'), 1); assert.equal(f.run('undoStack.length'), 0);
  assert.equal(f.run('plan.sections[0].section.templateId'), entry.id);
  f.run('doUndo()'); assert.deepEqual(f.get('slState()'), before);
  f.run('doRedo()'); assert.equal(f.run('mtSourceId'), entry.id); assert.equal(f.run('items[0].x'), -500);
});

test('a new overlap caused by linked-size adaptation rejects before mutating scene or history', () => {
  const f = fixture(), entry = saved('tpl-collision');
  entry.section = { H: 2800, RW: 6000, nextId: 3, items: [
    material(1, { x: 100, y: 100, w: 1800 }), material(2, { x: 3600, y: 100, w: 2400 }),
  ], lines: [] };
  f.put('entry', entry); f.run('slSelect(1);mtSourceId="tpl-existing";slCommit()');
  const before = f.get('({state:slState(),plan,pU,pR})');
  const result = f.get('mtApply(entry)'); assert.equal(result.ok, false); assert.match(result.error, /壓|重疊/);
  assert.deepEqual(f.get('({state:slState(),plan,pU,pR})'), before);
});

test('source association follows linked/unlinked switching, scene serialization and history', () => {
  const f = fixture(); f.put('a', saved('tpl-standalone')); f.put('b', saved('tpl-linked-A')); f.put('c', saved('tpl-linked-B'));
  f.run('mtApply(a);slSelect(1)'); assert.equal(f.run('mtSourceId'), null);
  f.run('mtApply(b);slSelect(2)'); assert.equal(f.run('mtSourceId'), null);
  f.run('mtApply(c);slSelect(1)'); assert.equal(f.run('mtSourceId'), 'tpl-linked-A');
  assert.equal(JSON.parse(f.run('sCore()')).templateId, 'tpl-standalone', 'gz-sec still saves the independent scene');
  assert.equal(f.run('scheck(JSON.parse(JSON.stringify(plan.sections[0].section)),true).st.templateId'), 'tpl-linked-A');
  f.run('slSelect(null)'); assert.equal(f.run('mtSourceId'), 'tpl-standalone');
  f.run('doUndo()'); assert.equal(f.run('mtSourceId'), null);
  f.run('doRedo()'); assert.equal(f.run('mtSourceId'), 'tpl-standalone');
  assert.equal(f.run('scheck(JSON.parse(sCore())).st.templateId'), 'tpl-standalone');
});

test('save availability includes RC-only and finish-lines-only scenes and excludes only an empty scene', () => {
  const f = fixture(); f.run('items=[];lines=[]'); assert.equal(!!f.run('mtCanSave()'), false);
  f.run('items=[{id:1,k:"rc",rc:true,x:0,y:2300,w:400,h:500}]'); assert.equal(!!f.run('mtCanSave()'), true);
  f.run('items=[];lines=[{id:1,pts:[[0,100],[1000,100]]}]'); assert.equal(!!f.run('mtCanSave()'), true);
});

test('legacy section files without template fields still read without inventing an association', () => {
  const f = fixture(); f.put('legacy', base());
  const loaded = f.get('scheck(legacy)'); assert.equal(loaded.bad, 0); assert.deepEqual(loaded.st, base());
  f.run('mtSourceId="tpl-old";sapply(scheck(legacy).st)'); assert.equal(f.run('mtSourceId'), null);
  assert.equal(Object.hasOwn(f.get('slState()'), 'templateId'), false);
});

test('a template captured from a narrow linked section remains intact when opened and reloaded independently', () => {
  const f = fixture(), entry = saved('tpl-narrow');
  entry.section = { H: 2800, RW: 250, nextId: 4, depth: 2200,
    items: [material(1, { x: 150000, w: 100 })],
    lines: [{ id: 3, pts: [[-100, 500], [150100, 500]] }],
  };
  f.put('entry', entry); assert.equal(f.run('mtApply(entry).ok'), true);
  const loaded = f.get('scheck(JSON.parse(sCore()))'); assert.equal(loaded.bad, 0);
  assert.equal(loaded.st.RW, 250); assert.equal(loaded.st.H, 2800);
  assert.deepEqual(loaded.st.items, entry.section.items); assert.deepEqual(loaded.st.lines, entry.section.lines);
  assert.equal(loaded.st.templateId, entry.id);
  f.run('sapply(scheck(JSON.parse(sCore())).st)'); assert.equal(f.run('env.RW'), 250);
  assert.equal(f.run('items[0].x'), 150000); assert.equal(f.run('mtSourceId'), entry.id);
});

test('the three built-in template scenes and their original two-argument previews stay unchanged', () => {
  const f = fixture(); f.run('H=3200;env.RW=5000');
  assert.deepEqual(f.get('TPLS.map(t=>t.name)'), ['牆上一支角材', '有樑的房間', '空的']);
  assert.deepEqual(f.get('TPLS.map(t=>t.items())'), [
    [{ k: 'studV', stud: true, w: 27, h: 33, x: 0, y: 300, fixed: false }],
    [{ k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 2700, fixed: false }],
    [],
  ]);
  // v2.6.0 fixture fingerprints at H=3200, RW=5000. The new saved-scene preview
  // branch must not change the existing room thumbnails or RC wall continuity.
  const hashes = [
    '95fb3428264e991e25c62a1ecad89d3168077703efa4f0b970f56bcfa2973773',
    '2ee23f8417f158bc4f0b7407ab62ec6340b52ff3e9013af9c2a4740d7a966e43',
    '2b80907a46a8f7e205adda2fd7bdc7cca8428d8c0f3e90e0eb2506963cdbfb1f',
  ];
  f.get('TPLS.map(t=>thumb(t.items(),true))').forEach((svg, i) => {
    assert.equal(crypto.createHash('sha256').update(svg).digest('hex'), hashes[i]);
  });
});

function click(f, attr, value) {
  assert.match(f.sheet.innerHTML, new RegExp(attr + '="' + value + '"'), 'the clicked button is present in the current drawer');
  const key = attr.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const button = { disabled: false, dataset: { [key]: String(value) } };
  f.sheet.onclick({ target: { closest: query => query === `[${attr}]` ? button : null } });
}

test('opening each built-in template still clears lines, keeps dimensions/depth and has one undo step', () => {
  for (const index of [0, 1, 2]) {
    const f = fixture(), entry = saved(); f.put('entry', entry);
    f.storage.set('gz-tpls', JSON.stringify({ v: 1, entries: [entry] }));
    f.run('mtApply(entry)'); const before = f.get('slState()'), undo = f.run('undoStack.length');
    f.run('openTemplates()');
    assert(f.sheet.innerHTML.indexOf('我的範本') < f.sheet.innerHTML.indexOf('內建範本'));
    assert.match(f.sheet.innerHTML, /data-mt-update/);
    click(f, 'data-t', index);
    assert.equal(f.run('items.length'), index === 2 ? 0 : 1); assert.deepEqual(f.get('lines'), []);
    assert.equal(f.run('env.RW'), 5000); assert.equal(f.run('H'), 3200); assert.equal(f.run('sdDepth'), 2400);
    assert.equal(f.run('mtSourceId'), null); assert.equal(f.run('undoStack.length'), undo + 1);
    if (index !== 2) { assert.equal(f.run('items[0].id'), 90); assert.equal(f.run('items[0].y'), index === 0 ? 300 : 2700); }
    f.run('doUndo()'); assert.deepEqual(f.get('slState()'), before);
    f.run('doRedo()'); assert.equal(f.run('mtSourceId'), null); assert.equal(f.run('items.length'), index === 2 ? 0 : 1);
  }
});

test('narrow standalone dimensions survive builtin source clearing, reload and undo/redo', () => {
  const f = fixture(), entry = saved('tpl-narrow-then-empty');
  entry.section = { H: 2800, RW: 250, nextId: 2, items: [material(1, { x: 100, w: 100 })], lines: [] };
  f.put('entry', entry); f.run('mtApply(entry);openTemplates()'); click(f, 'data-t', 2);
  assert.equal(f.run('mtSourceId'), null); assert.equal(f.run('env.RW'), 250);
  let loaded = f.get('scheck(JSON.parse(sCore()))'); assert.equal(loaded.bad, 0); assert.equal(loaded.st.RW, 250);
  assert.equal(loaded.st.templateRoom, true); assert.equal(Object.hasOwn(loaded.st, 'templateId'), false);
  f.run('doUndo()'); assert.equal(f.run('mtSourceId'), entry.id); assert.equal(f.run('env.RW'), 250);
  f.run('doRedo()'); loaded = f.get('scheck(JSON.parse(sCore()))');
  assert.equal(loaded.bad, 0); assert.equal(loaded.st.RW, 250); assert.equal(loaded.st.templateRoom, true);
  f.run('sapply(scheck(JSON.parse(sCore())).st)'); assert.equal(f.run('env.RW'), 250);
});

test('template drawer refreshes external additions/deletions and safely displays Chinese or HTML-like names', () => {
  const f = fixture(), entry = saved(); entry.name = '客廳中文範本 <b>&" 完成面 '.repeat(4);
  f.run('items=[];lines=[];openTemplates()');
  assert.match(f.sheet.innerHTML, /data-mt-save disabled/); assert.doesNotMatch(f.sheet.innerHTML, /data-mt-open=/);
  f.storage.set('gz-tpls', JSON.stringify({ v: 1, entries: [entry] })); f.run('openTemplates()');
  assert.match(f.sheet.innerHTML, /data-mt-open="0"/); assert.match(f.sheet.innerHTML, /客廳中文範本 &lt;b&gt;&amp;&quot;/);
  assert.doesNotMatch(f.sheet.innerHTML, /<b>&"/);
  f.storage.set('gz-tpls', JSON.stringify({ v: 1, rev: 2, entries: [] })); f.run('openTemplates()');
  assert.doesNotMatch(f.sheet.innerHTML, /data-mt-open=/); assert.match(f.sheet.innerHTML, /把常用的剖面做法存起來/);
});

test('clicking an already-open template card reads fresh data and handles another tab deleting it', () => {
  const f = fixture(), entry = saved(); f.storage.set('gz-tpls', JSON.stringify({ v: 1, entries: [entry] }));
  f.run('openTemplates()'); entry.section.items[0].x = 200; entry.updatedAt++;
  f.storage.set('gz-tpls', JSON.stringify({ v: 1, rev: 2, entries: [entry] })); click(f, 'data-mt-open', 0);
  assert.equal(f.run('items[0].x'), 200, 'opening a card does not apply a stale cached scene');
  f.run('openTemplates()'); const before = f.get('({state:slState(),undoStack,redoStack})');
  f.storage.set('gz-tpls', JSON.stringify({ v: 1, rev: 3, entries: [] })); click(f, 'data-mt-open', 0);
  assert.deepEqual(f.get('({state:slState(),undoStack,redoStack})'), before);
  assert.match(f.toasts.at(-1)[0], /另一個分頁刪除/); assert.doesNotMatch(f.sheet.innerHTML, /data-mt-open=/);
});

function svgElement(svg, attr, value) {
  for (const match of svg.matchAll(/<([a-z][\w:-]*)\b([^>]*)>/gi)) {
    const attrs = {};
    for (const pair of match[2].matchAll(/([:\w-]+)(?:="([^"]*)")?/g)) attrs[pair[1]] = pair[2] ?? '';
    if (Object.hasOwn(attrs, attr) && (value == null || attrs[attr] === String(value))) return { tag: match[1], attrs };
  }
  assert.fail(`SVG missing ${attr}${value == null ? '' : '=' + value}`);
}
function rect(svg, attr, value) {
  const { tag, attrs } = svgElement(svg, attr, value); assert.equal(tag, 'rect');
  const result = Object.fromEntries(['x', 'y', 'width', 'height'].map(name => [name, Number(attrs[name])]));
  for (const [name, number] of Object.entries(result)) assert(Number.isFinite(number), `${attr} ${name} must be finite`);
  return result;
}
function points(element) {
  const { tag, attrs } = element;
  if (tag === 'polyline' || tag === 'polygon') {
    const numbers = attrs.points.match(/-?(?:\d*\.)?\d+(?:e[+-]?\d+)?/gi).map(Number);
    return Array.from({ length: numbers.length / 2 }, (_, i) => numbers.slice(i * 2, i * 2 + 2));
  }
  assert.equal(tag, 'path');
  const tokens = attrs.d.match(/[MLHVmlhv]|-?(?:\d*\.)?\d+(?:e[+-]?\d+)?/gi), result = [];
  let command, x = 0, y = 0;
  for (let i = 0; i < tokens.length;) {
    if (/^[MLHVmlhv]$/.test(tokens[i])) command = tokens[i++];
    const relative = command === command.toLowerCase(), kind = command.toUpperCase();
    if (kind === 'M' || kind === 'L') { x = Number(tokens[i++]) + (relative ? x : 0); y = Number(tokens[i++]) + (relative ? y : 0); }
    else if (kind === 'H') x = Number(tokens[i++]) + (relative ? x : 0);
    else if (kind === 'V') y = Number(tokens[i++]) + (relative ? y : 0);
    else assert.fail('unsupported finish-line path command');
    result.push([x, y]);
  }
  return result;
}
function close(actual, expected, reason) { assert(Math.abs(actual - expected) < 0.02, `${reason}: ${actual} !== ${expected}`); }

test('saved-template previews use their own room aspect ratio and correctly locate materials and finish lines', () => {
  const f = fixture(); const scene = { H: 2000, RW: 4000, nextId: 12,
    items: [material(3, { x: 1000, y: 500, w: 500, h: 500 })],
    lines: [{ id: 11, pts: [[200, 250], [1200, 250], [1200, 1250]] }],
  };
  f.put('scene', scene); const svg = f.run('mtThumb(scene)');
  assert.equal(f.run('thumb(scene.items,true,scene)'), svg, 'the new optional thumbnail branch uses scene data');
  const room = rect(svg, 'data-mt-room'), part = rect(svg, 'data-mt-item', 3);
  close(room.width / room.height, 2, 'room keeps its 4000 by 2000 aspect ratio');
  const scale = room.width / scene.RW;
  close(part.x, room.x + 1000 * scale, 'material horizontal coordinate');
  close(part.y, room.y + room.height - 1000 * scale, 'material vertical coordinate');
  close(part.width, 500 * scale, 'material width'); close(part.height, 500 * scale, 'material height');
  const plotted = points(svgElement(svg, 'data-mt-line', 11)); assert.equal(plotted.length, scene.lines[0].pts.length);
  scene.lines[0].pts.forEach(([x, y], i) => {
    close(plotted[i][0], room.x + x * scale, 'finish-line x coordinate');
    close(plotted[i][1], room.y + room.height - y * scale, 'finish-line y coordinate');
  });
  f.run('H=15000;env.RW=800'); assert.equal(f.run('mtThumb(scene)'), svg, 'preview ignores the currently open room');
  assert.deepEqual(f.get('scene'), scene, 'rendering a preview never mutates saved data');
  f.run('scene.H=4000;scene.RW=2000'); const tall = rect(f.run('mtThumb(scene)'), 'data-mt-room');
  close(tall.width / tall.height, 0.5, 'a different template uses its own dimensions');
});

test('saved-template preview bounds include overflow materials and finish lines instead of clamping them into the room', () => {
  const f = fixture(); const scene = { H: 2000, RW: 4000, nextId: 5,
    items: [material(1, { x: 3800, y: 1700, w: 600, h: 600 }), material(2, { x: -500, y: 200, w: 300, h: 300 })],
    lines: [{ id: 4, pts: [[-700, 100], [4600, 100], [4600, 2500]] }],
  };
  f.put('scene', scene); const svg = f.run('mtThumb(scene)'), room = rect(svg, 'data-mt-room');
  const bounds = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const right = rect(svg, 'data-mt-item', 1), left = rect(svg, 'data-mt-item', 2);
  assert(right.x + right.width > room.x + room.width, 'right overflow remains outside the drawn right wall');
  assert(right.y < room.y, 'top overflow remains above the drawn ceiling');
  assert(left.x + left.width < room.x, 'left overflow remains outside the drawn left wall');
  for (const part of [room, right, left]) {
    assert(part.x >= bounds[0] && part.y >= bounds[1] && part.x + part.width <= bounds[0] + bounds[2] && part.y + part.height <= bounds[1] + bounds[3], 'complete material fits the SVG viewBox');
  }
  for (const [x, y] of points(svgElement(svg, 'data-mt-line', 4))) assert(x >= bounds[0] && x <= bounds[0] + bounds[2] && y >= bounds[1] && y <= bounds[1] + bounds[3], 'complete finish line fits the preview');
  const onlyLines = { ...scene, items: [] }; f.put('onlyLines', onlyLines);
  assert.equal(points(svgElement(f.run('mtThumb(onlyLines)'), 'data-mt-line', 4)).length, 3);
});

