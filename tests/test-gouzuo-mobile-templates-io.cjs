'use strict';

// Run the shipped library, IO, backup, section schema and history functions.
// Browser sharing/rendering and the already-tested plan geometry validator are
// the fixture boundaries; import choices and storage transactions are real.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Blob } = require('node:buffer');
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
function block(name) {
  const start = script.indexOf('/* ---------- ' + name + ' ---------- */');
  const end = script.indexOf('/* ---------- ' + name + '結束 ---------- */', start);
  assert(start >= 0 && end > start, 'shipped block ' + name);
  return script.slice(start, end);
}
const plain = value => JSON.parse(JSON.stringify(value));
const scene = (id = 1, RW = 4000) => ({
  H: 2800, RW, depth: 3600, nextId: id + 3,
  items: [
    { id, k: 'cal', x: 0, y: 0, w: 900, h: 9, fixed: false, stud: false, depth: { mode: 'range', start: 100, end: 2500 } },
    { id: id + 1, k: 'studH', x: 0, y: 9, w: 27, h: 33, fixed: false, stud: true, depth: { mode: 'repeat', start: 0, end: 3200, spacing: 450, size: 33 } },
  ],
  lines: [{ id: id + 2, pts: [[50, 80], [900, 80], [900, 500]] }],
});
const room = (id = 1) => ({ id, name: id === 1 ? '客廳' : '廚房', closed: true, pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], t: [120, 120, 120, 120], ops: [] });
const planData = (id = 1) => ({ v: 1, T: 120, nextId: id + 1, nextSectionId: 2, rooms: [room(id)], sections: [{ id: 1, rid: id, label: 'A', axis: 'h', side: 1, at: [2000, 1200], section: scene(id + 10) }] });
const entry = (id = 'local-one', name = '客廳天花', section = scene(101)) => ({ id, name, createdAt: 100, updatedAt: 200, section });
const bundle = (...entries) => ({ v: 1, entries });
const file = (templates, id = 2) => ({ app: 'gouzuo', kind: 'plan', v: 1, savedAt: 900, plan: planData(id), sec: scene(id + 30), ...(templates === undefined ? {} : { templates }) });

function fixture() {
  const storage = new Map(), writes = [], messages = [], failures = new Set();
  const ctx = vm.createContext({
    console, seed: { plan: planData(), sec: scene() }, storage, writes, messages, mtRoomBounds: false,
    localStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem(key, value) { if (failures.has(key)) { const error = Error('full'); error.name = 'QuotaExceededError'; throw error; } storage.set(key, value); writes.push({ key, value }); },
    },
    lsGet: key => storage.get(key) ?? null,
    stPut(key, value) { if (failures.has(key)) return false; storage.set(key, value); writes.push({ key, value }); if (ctx.afterBackup && key === 'gz-plan-prev') ctx.afterBackup(); return true; },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pnum: value => typeof value === 'number' && Number.isFinite(value), pinR: (value, cap) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= cap,
    matOf: k => k === 'cal' || k === 'studH' ? { name: k } : null, SPECS: {},
    navigator: { userAgent: 'test Line/1' }, HTMLAnchorElement: function () {}, Blob,
    setTimeout: () => 1, clearTimeout() {},
    ptext(txt, name) { ctx.exported = { txt, name }; }, toast: text => messages.push(text),
    showBar(text, actions) { ctx.confirmation = { text, actions }; ctx.bar.style.display = 'flex'; }, hideBar() { ctx.bar.style.display = 'none'; },
    sheet: { style: { display: 'none' } }, bar: { style: { display: 'none' } },
    menuOpen: () => false, closeMenu() {}, closeSheet() { ctx.sheet.style.display = 'none'; },
    openSheet(title, markup) { ctx.sheet.title = title; ctx.sheet.markup = markup; ctx.sheet.style.display = 'flex'; },
    pquiet() {}, closePad() {}, fitHome() {}, fitAll() {}, pfitAll() {}, render() {}, psave() {},
    pcheck: value => value && value.v === 1 && Array.isArray(value.rooms) ? { plan: value, bad: 0 } : null,
    pnRooms: p => p.rooms.length + ' 間', pping: () => '3.63', pbaks: () => [], ic: () => '', esc: value => String(value),
  });
  const declarations = ['sCore', 'snapshot', 'pushUndo', 'sEmpty', 'pkeepPrev', 'two', 'pfname', 'pdate', 'inApp', 'isLine', 'LINE_TXT', 'PFILE_MAX'];
  const functions = ['sdRangeError', 'sdRepeatError', 'scheck', 'sapply', 'ppush', 'pkeepThen', 'pprev', 'prestoreCopy',
    'pexport', 'pimport', 'papply', 'openSaveSheet'];
  vm.runInContext(`
    const PREV='gz-plan-prev';
    let plan=seed.plan,H=seed.sec.H,env={RW:seed.sec.RW,room:false},items=seed.sec.items,lines=seed.sec.lines,nextId=seed.sec.nextId,sdDepth=seed.sec.depth;
    let mtSourceId=null,sel=null,selL=null,mode=null,g=null,undoStack=[],redoStack=[],page='sec',psel={rid:1},pdraw=null,ppad=null,pU=[],pR=[],pK=null;
    const pts=new Map(),svFail={p:'',s:''};
    const switchPage=to=>{page=to;},pdone=message=>toast(message);
    ${block('剖面連動存檔')}
    ${block('材料深度存檔')}
    ${block('我的範本資料')}
    ${block('我的範本：存檔合併')}
    ${declarations.map(name => shipped(name, 'const')).join('\n')}
    ${functions.map(name => shipped(name)).join('\n')}
  `, ctx);
  const run = code => vm.runInContext(code, ctx), get = code => plain(run(code));
  const click = label => { const action = ctx.confirmation && ctx.confirmation.actions.find(a => a[0] === label); assert(action, 'visible action: ' + label); action[1](); };
  const readLibrary = () => plain(JSON.parse(storage.get('gz-tpls') || '{"v":1,"rev":0,"entries":[]}'));
  const setLibrary = (...entries) => storage.set('gz-tpls', JSON.stringify({ v: 1, rev: 4, entries }));
  const importFile = data => { ctx.incomingText = JSON.stringify(data); run('pimport(incomingText)'); };
  const state = () => get('({plan,sec:JSON.parse(sCore()),pU,pR,undoStack,redoStack,psel,pdraw})');
  return { ctx, storage, writes, messages, failures, run, get, click, setLibrary, readLibrary, importFile, state };
}

function inputEntrypoints(f) {
  const handlers = {}, input = { style: {}, files: [], value: '', setAttribute() {}, addEventListener(name, callback) { handlers[name] = callback; } }, textarea = { value: '', focus() {} };
  Object.assign(f.ctx, {
    document: { createElement: () => input }, app: { appendChild() {} }, $: () => textarea,
    FileReader: class { readAsText(file) { this.result = file.text; this.onload(); } },
  });
  const start = script.indexOf('const fileIn ='), end = script.indexOf('\nfunction pimport(', start);
  assert(start >= 0 && end > start, 'shipped file input callback');
  f.run(script.slice(start, end) + '\n' + shipped('ppaste'));
  return {
    fromFile(text, size = Buffer.byteLength(text, 'utf8')) { input.value = 'selected.json'; input.files = [{ size, text }]; handlers.change(); },
    fromPaste(text) { f.run('ppaste()'); textarea.value = text; f.ctx.sheet.onclick({ target: { closest: selector => selector === '[data-imp]' ? {} : null } }); },
    input,
  };
}

test('project export carries complete versioned templates, material depth and finish lines without local revision', () => {
  const f = fixture(), saved = entry(); f.setLibrary(saved); f.run('pexport()');
  const exported = JSON.parse(f.ctx.exported.txt);
  assert.deepEqual(exported.templates, bundle(saved));
  assert.deepEqual(exported.sec, f.get('slState()'));
  assert.deepEqual(exported.plan.sections[0].section, f.get('plan.sections[0].section'));
  assert.equal(exported.templates.rev, undefined);
  assert.equal(f.writes.length, 0);
});

test('export without a template library keeps the old optional-field shape and explicit raw export stays byte-for-byte', () => {
  const f = fixture(); f.run('pexport()'); assert.equal('templates' in JSON.parse(f.ctx.exported.txt), false);
  f.setLibrary(entry()); f.ctx.rawBackup = '{broken raw backup'; f.run('pexport(rawBackup,"原文.json")');
  assert.equal(f.ctx.exported.txt, '{broken raw backup'); assert.equal(f.ctx.exported.name, '原文.json');
});

test('unique template import backs up the previous library and both drawings before committing one merge', () => {
  const f = fixture(), local = entry(), incoming = entry('imported', '窗簾盒', scene(201, 5000)), before = f.state(); f.setLibrary(local);
  f.importFile(file(bundle(incoming))); assert.equal(f.writes.length, 0); f.click('平面和剖面都換');
  const backup = JSON.parse(f.storage.get('gz-plan-prev'));
  assert.deepEqual(backup.templates, bundle(local)); assert.deepEqual(backup.plan, before.plan); assert.deepEqual(backup.sec, before.sec);
  assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev', 'gz-tpls']);
  assert.deepEqual(f.readLibrary().entries, [local, incoming]);
  assert.deepEqual(f.get('plan'), file(bundle(incoming)).plan); assert.deepEqual(f.get('JSON.parse(sCore())'), file(bundle(incoming)).sec);
  assert.equal(f.run('pU.length'), 1); assert.equal(f.run('undoStack.length'), 1);
});

test('cancel at replacement or same-name choice changes neither library, drawings nor undo history', () => {
  for (const atConflict of [false, true]) {
    const f = fixture(); f.setLibrary(entry()); const raw = f.storage.get('gz-tpls'), before = f.state();
    f.importFile(file(bundle(entry('incoming', '客廳天花', scene(201)))));
    if (atConflict) { f.click('平面和剖面都換'); assert.match(f.ctx.confirmation.text, /同名/); }
    f.click('取消'); assert.deepEqual(f.state(), before); assert.equal(f.storage.get('gz-tpls'), raw); assert.deepEqual(f.writes, []);
  }
});

test('overwrite same-name import preserves local identity and creation date while remapping all source references', () => {
  const f = fixture(), local = entry(), incoming = entry('from-other-phone', local.name, scene(301)), data = file(bundle(incoming));
  f.setLibrary(local); data.sec.templateId = incoming.id; data.plan.sections[0].section.templateId = incoming.id;
  f.importFile(data); f.click('平面和剖面都換'); f.click('覆蓋');
  const saved = f.readLibrary().entries;
  assert.equal(saved.length, 1); assert.equal(saved[0].id, local.id); assert.equal(saved[0].createdAt, local.createdAt);
  assert.deepEqual(saved[0].section, incoming.section); assert(saved[0].updatedAt > local.updatedAt);
  assert.equal(f.run('plan.sections[0].section.templateId'), local.id);
  assert.equal(f.run('JSON.parse(sCore()).templateId'), local.id);
});

test('keep-both import preserves the original and updates source references when imported IDs collide', () => {
  const f = fixture(), local = entry(), incoming = entry(local.id, local.name, scene(401)), data = file(bundle(incoming));
  f.setLibrary(local); data.sec.templateId = incoming.id; data.plan.sections[0].section.templateId = incoming.id;
  f.importFile(data); f.click('平面和剖面都換'); f.click('保留兩份');
  const saved = f.readLibrary().entries;
  assert.deepEqual(saved[0], local); assert.equal(saved.length, 2); assert.equal(saved[1].name, '客廳天花（2）'); assert.notEqual(saved[1].id, local.id);
  assert.deepEqual(saved[1].section, incoming.section); assert.equal(f.run('plan.sections[0].section.templateId'), saved[1].id);
  assert.equal(f.run('JSON.parse(sCore()).templateId'), saved[1].id);
});

test('unknown imported source references are detached instead of accidentally updating an unrelated local template', () => {
  const f = fixture(); f.setLibrary(entry()); const data = file(bundle(entry('included', '其他範本')));
  data.sec.templateId = 'local-one'; data.plan.sections[0].section.templateId = 'not-in-file';
  f.importFile(data); f.click('平面和剖面都換');
  assert.equal(f.run('Object.hasOwn(JSON.parse(sCore()),"templateId")'), false);
  assert.equal(f.run('Object.hasOwn(plan.sections[0].section,"templateId")'), false);
});

test('only-plan import still merges templates but retains the independent legacy drawing and its history', () => {
  const f = fixture(), before = f.state(), incoming = entry('new', '廚房天花'); f.setLibrary(entry());
  f.importFile(file(bundle(incoming))); f.click('只換平面');
  assert.deepEqual(f.get('JSON.parse(sCore())'), before.sec); assert.deepEqual(f.get('undoStack'), before.undoStack);
  assert.equal(f.run('plan.rooms[0].id'), 2); assert.equal(f.readLibrary().entries.length, 2); assert.equal(f.run('pU.length'), 1);
});

test('old exports with no templates preserve the current library and still restore complete depth data', () => {
  const f = fixture(); f.setLibrary(entry()); const raw = f.storage.get('gz-tpls'), data = file(undefined);
  f.importFile(data); f.click('平面和剖面都換');
  assert.equal(f.storage.get('gz-tpls'), raw); assert.deepEqual(f.get('JSON.parse(sCore())'), data.sec); assert.deepEqual(f.get('plan'), data.plan);
  assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev']);
  assert.deepEqual(JSON.parse(f.storage.get('gz-plan-prev')).templates, bundle(entry()));
});

test('invalid or newer template bundles fail before replacement, backup or library writes', () => {
  const invalids = [null, { v: 2, entries: [] }, { v: 1, entries: [{ ...entry(), section: { ...scene(), items: [{ id: 1, k: 'unknown' }] } }] }];
  for (const invalid of invalids) {
    const f = fixture(); f.setLibrary(entry()); const before = f.state(), raw = f.storage.get('gz-tpls'); f.importFile(file(invalid));
    assert.deepEqual(f.state(), before); assert.equal(f.storage.get('gz-tpls'), raw); assert.deepEqual(f.writes, []);
    assert.match(f.messages.at(-1), /範本讀不出來/); assert.equal(f.ctx.confirmation, undefined);
  }
});

test('library quota failure leaves drawings, selection and histories intact after a complete backup', () => {
  const f = fixture(); f.setLibrary(entry()); const before = f.state(), raw = f.storage.get('gz-tpls'); f.failures.add('gz-tpls');
  f.importFile(file(bundle(entry('new', '新範本')))); f.click('平面和剖面都換');
  assert.deepEqual(f.state(), before); assert.equal(f.storage.get('gz-tpls'), raw); assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev']);
  assert.match(f.messages.at(-1), /圖面也沒有更換.*空間不足/);
});

test('backup failure can cancel without mutations or continue without losing keep-both choice', () => {
  for (const keepGoing of [false, true]) {
    const f = fixture(), local = entry(); f.setLibrary(local); f.failures.add('gz-plan-prev'); const before = f.state(), raw = f.storage.get('gz-tpls');
    f.importFile(file(bundle(entry('incoming', local.name, scene(501))))); f.click('平面和剖面都換'); f.click('保留兩份');
    assert.match(f.ctx.confirmation.text, /沒辦法先留一份/); assert.deepEqual(f.writes, []);
    f.click(keepGoing ? '還是讀進來' : '取消');
    if (!keepGoing) { assert.deepEqual(f.state(), before); assert.equal(f.storage.get('gz-tpls'), raw); }
    else { assert.deepEqual(f.readLibrary().entries[0], local); assert.equal(f.readLibrary().entries[1].name, '客廳天花（2）'); assert.equal(f.run('plan.rooms[0].id'), 2); }
  }
});

test('a concurrent same-name edit while waiting is shown again before any overwrite', () => {
  const f = fixture(), local = entry(); f.setLibrary(local); const before = f.state();
  f.importFile(file(bundle(entry('incoming', local.name, scene(601))))); f.click('平面和剖面都換');
  const changed = { ...local, updatedAt: 900, section: scene(701) }; f.setLibrary(changed); f.click('覆蓋');
  assert.match(f.ctx.confirmation.text, /同名/); assert.deepEqual(f.readLibrary().entries, [changed]); assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []);
  f.click('保留兩份'); assert.deepEqual(f.readLibrary().entries[0], changed); assert.equal(f.readLibrary().entries.length, 2);
});

test('a concurrent addition during backup is rechecked instead of using stale merge consent', () => {
  const f = fixture(), incoming = entry('incoming', '另一分頁的新名稱'); f.setLibrary(entry()); const before = f.state();
  f.ctx.afterBackup = () => { f.ctx.afterBackup = null; f.setLibrary(entry(), entry('other-tab', incoming.name, scene(801))); };
  f.importFile(file(bundle(incoming))); f.click('平面和剖面都換');
  assert.match(f.ctx.confirmation.text, /同名/); assert.deepEqual(f.state(), before); assert.equal(f.readLibrary().entries.length, 2);
  assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev']); f.click('取消'); assert.deepEqual(f.state(), before);
});

test('template-only data is backed up even when both drawings are empty', () => {
  const f = fixture(), local = entry(); f.setLibrary(local); f.run('plan={v:1,rooms:[],nextId:1,T:120};items=[];lines=[];nextId=1');
  f.ctx.incoming = file(bundle(entry('new', '新範本'))); f.run('papply(incoming.plan,null,incoming.templates)');
  const backup = JSON.parse(f.storage.get('gz-plan-prev'));
  assert.deepEqual(backup.templates, bundle(local)); assert.deepEqual(backup.plan.rooms, []); assert.equal(backup.sec, undefined);
  assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev', 'gz-tpls']);
});

test('restoring a backup merges its templates and leaves newer unrelated templates available', () => {
  const f = fixture(), old = entry(), changed = { ...old, updatedAt: 300, section: scene(901) }, recent = entry('recent', '後來新增'); f.setLibrary(changed, recent);
  const backup = { plan: planData(3), sec: scene(66), templates: bundle(old) }; f.ctx.backup = plain(backup);
  f.run('prestoreCopy(backup.plan,"前一份",backup.sec,backup.templates)'); assert.match(f.ctx.confirmation.text, /同名/); f.click('覆蓋');
  const saved = f.readLibrary().entries; assert.equal(saved.length, 2); assert.deepEqual(saved[1], recent); assert.deepEqual(saved[0].section, old.section);
  assert.deepEqual(f.get('plan'), backup.plan); assert.deepEqual(f.get('JSON.parse(sCore())'), backup.sec);
  const previous = JSON.parse(f.storage.get('gz-plan-prev')); assert.deepEqual(previous.templates, bundle(changed, recent));
});

test('an old backup without templates restores normally without touching the library', () => {
  const f = fixture(); f.setLibrary(entry()); const raw = f.storage.get('gz-tpls'); f.ctx.backup = { plan: planData(3), sec: scene(77) };
  f.run('prestoreCopy(backup.plan,"舊備份",backup.sec)'); assert.equal(f.run('plan.rooms[0].id'), 3); assert.equal(f.run('items[0].id'), 77);
  assert.equal(f.storage.get('gz-tpls'), raw); assert.deepEqual(f.writes.map(w => w.key), ['gz-plan-prev']);
});

test('the save drawer exposes backup template count and its restore action includes the library', () => {
  const f = fixture(), saved = entry('backup-only', '備份範本'); f.storage.set('gz-plan-prev', JSON.stringify({ savedAt: 500, plan: planData(3), sec: scene(77), templates: bundle(saved) }));
  f.run('openSaveSheet()'); assert.match(f.ctx.sheet.markup, /平面、剖面和我的範本一起存/); assert.match(f.ctx.sheet.markup, /我的範本 1 個/);
  f.ctx.sheet.onclick({ target: { closest: () => ({ dataset: { rs: '0' } }) } });
  assert.deepEqual(f.readLibrary().entries, [saved]); assert.equal(f.run('plan.rooms[0].id'), 3);
});

test('unreadable local template data blocks a partial export and a template-bearing import without discarding it', () => {
  const f = fixture(); f.storage.set('gz-tpls', '{broken'); f.run('pexport()'); assert.equal(f.ctx.exported, undefined); assert.match(f.messages.at(-1), /沒辦法一起存成檔案/);
  const before = f.state(); f.importFile(file(bundle(entry('new', '新範本')))); f.click('平面和剖面都換');
  assert.deepEqual(f.state(), before); assert.equal(f.storage.get('gz-tpls'), '{broken'); assert.deepEqual(f.writes, []); assert.match(f.messages.at(-1), /範本讀不進來/);
});

test('exported template libraries above the previous 4 MB cap can return through file and paste entrypoints', () => {
  const source = fixture(), large = scene(1);
  large.items = Array.from({ length: 2000 }, (_, i) => ({ ...large.items[0], id: i + 1, x: i * 2, depth: { mode: 'repeat', start: 0, end: 3200, spacing: 450, size: 33 } }));
  large.lines[0].id = 2001; large.nextId = 2002;
  const entries = Array.from({ length: 14 }, (_, i) => entry('large-' + i, '大量範本 ' + i, large));
  source.setLibrary(...entries); source.run('pexport()'); const exported = source.ctx.exported.txt, bytes = Buffer.byteLength(exported, 'utf8');
  assert(bytes > 4e6 && bytes < 32e6, 'actual complete project is larger than the old gate');
  for (const method of ['fromFile', 'fromPaste']) {
    const f = fixture(), input = inputEntrypoints(f); input[method](exported); f.click('平面和剖面都換');
    const stored = f.readLibrary().entries; assert.equal(stored.length, entries.length); assert.deepEqual(stored.at(-1), entries.at(-1));
    assert.deepEqual(f.get('JSON.parse(sCore())'), JSON.parse(exported).sec); assert.deepEqual(f.get('plan'), JSON.parse(exported).plan);
  }
});

test('file and paste reject more than 32 MB before parsing; Chinese text uses its UTF-8 byte size', () => {
  const f = fixture(), input = inputEntrypoints(f), before = f.state();
  input.fromFile('{}', 32e6 + 1); assert.match(f.messages.at(-1), /32 MB/); assert.equal(input.input.value, '');
  input.fromPaste('中'.repeat(10666667)); assert.match(f.messages.at(-1), /32 MB/);
  assert.deepEqual(f.state(), before); assert.deepEqual(f.writes, []); assert.equal(f.ctx.confirmation, undefined);
});
