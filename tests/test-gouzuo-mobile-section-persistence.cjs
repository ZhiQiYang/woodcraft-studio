'use strict';

// Exercise the shipped linked-document controller, history and storage. Geometry
// and browser drawing have their own tests; these fixtures only adapt the DOM.
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const { namedSection, shipped, constant } = require('./gouzuo-mobile-source.cjs');

const block = namedSection('剖面連動存檔');
const geometry = namedSection('剖面線幾何');
const plain = o => JSON.parse(JSON.stringify(o));
const scene = (id = 1, RW = 4000) => ({ H: 2800, RW, nextId: id + 1, items: [{ id, k: 'cal', x: 100, y: 100, w: 600, h: 9, fixed: false, stud: false }], lines: [] });
const cut = (id = 1, extra = {}) => ({ id, label: String.fromCharCode(64 + id), rid: 1, axis: 'h', side: 1, at: [2000, 1200], section: scene(10 + id), ...extra });
const room = () => ({ id: 1, name: '客廳', closed: true, pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]], t: [120, 120, 120, 120], ops: [] });

function fixture(storage = new Map()) {
  const writes = [], timers = new Map(), notes = new Map(), toasts = []; let tid = 0;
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
    hideBar() { ctx.bar.style.display = 'none'; }, toast(text, undo, ms, label) { toasts.push(text); ctx.notice = { undo, label }; }, note: (id, value) => value ? notes.set(id, value) : notes.delete(id),
    syncBall() {}, syncViews() {}, psync() {}, prender() {}, pbarOff() {}, pquiet() {}, closePad() {}, pPadDraw() {}, pfitAll() {},
    povNew: () => '', pMeasureAfterEdit() {}, bootMsg: text => toasts.push(text), svBadge() {},
    pconflict: () => notes.set('tab-p', true), sconflict: () => notes.set('tab-s', true),
    pprev: () => null, pbak: () => true, pnRooms: p => String(p.rooms.length), pping: () => '3.63',
    pcheck: o => o.v > 1 ? { newer: true } : { plan: o, bad: 0 },
    showBar(text, actions) { ctx.confirmation = { text, actions }; ctx.bar.style.display = 'flex'; },
  });
  const declarations = ['SECTION_ITEM_LIMIT', 'proom', 'MT_KEY', 'mtFail', 'sCore', 'snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'sclean', 'pclean', 'sEmpty', 'pkeepPrev', 'mtCopy'];
  const functions = ['pMeasurePending', 'scEligible', 'scSyncPlan', 'mtReadRaw', 'mtRead', 'mtIOCurrent', 'pload', 'pbakMigrate', 'scheck', 'sapply', 'sload', 'ssave', 'ssaveNow', 'sput', 'sext', 'stheirs', 'sforce', 'ppush', 'punpush', 'prestore', 'pUndo', 'pRedo', 'pdone', 'psave', 'psaveNow', 'pput', 'pextSaved', 'pkeepThen', 'pClear', 'papply', 'gPush', 'gBack', 'flushAll'];
  vm.runInContext(`
    const SKEY='gz-sec',PKEY='gz-plan',PREV='gz-plan-prev',BAKS='gz-plan-baks';
    let H=seed.legacy.H,items=seed.legacy.items,lines=seed.legacy.lines,nextId=seed.legacy.nextId,env={RW:seed.legacy.RW,room:false};
    let sel=null,selL=null,mode=null,g=null,undoStack=[],redoStack=[],sdDepth=null,mtSourceId=null,mtRoomBounds=false;
    const pts=new Map();let page='sec';
    let plan=seed.plan,pU=[],pR=[],pK=null,psel=null,pdraw=null,ppad=null,pstart=null,PG=null,ptrace=null,povSeen=null;
    let pdirty=false,psaveT=0,pRO=false,pLastRaw=null,pRevN=0,sRO=false,sLast=null,sRaw=null,sRev=0,sT=0;
    const svFail={s:'',p:''};
    const render=()=>ssave(),fitHome=render,fitAll=render,zoomTo=render,fitItems=render;
    const switchPage=to=>{page=to;};
    ${geometry}
    ${block}
    ${declarations.map(constant).join('\n')}
    ${functions.map(shipped).join('\n')}
    scSyncPlan();sLast=sCore();
  `, ctx);
  const run = s => vm.runInContext(s, ctx);
  const get = s => plain(run(s));
  const flush = () => { for (let n = 0; timers.size && n < 20; n++) { const q = [...timers.values()]; timers.clear(); q.forEach(fn => fn()); } assert.equal(timers.size, 0); };
  return { ctx, run, get, storage, writes, notes, toasts, flush };
}

function integrated() {
  const f = fixture();
  Object.assign(f.ctx, { scFit() {}, pask() {}, fmt: n => String(Math.round(n)) });
  f.run(`let scPlacing=null,scAxis='h',pview={s:1,ox:0,oy:0};
    ${['scGet', 'scName', 'scPlace', 'scChanged', 'scAssign', 'scChange', 'scFlip', 'scRotate', 'scDelete', 'scOverflow', 'scDragBegin', 'scDrag'].map(shipped).join('\n')}`);
  return f;
}

test('legacy gz-sec loads without adding linked fields or changing its geometry', () => {
  const f = fixture(), old = scene(1, 3600); f.storage.set('gz-sec', JSON.stringify({ v: 1, rev: 7, ...old }));
  f.run('sload()'); assert.deepEqual(f.get('slState()'), old); assert.deepEqual(JSON.parse(f.run('sCore()')), old);
  assert.equal(f.run('slActiveId'), null); assert.equal(f.run('sRev'), 7);
  const legacyPlan = { v: 1, T: 120, nextId: 2, rooms: [room()] }; f.ctx.oldPlan = plain(legacyPlan);
  assert.equal(f.run('slPlanOK(oldPlan)'), 0); assert.deepEqual(f.get('oldPlan'), legacyPlan);
});

test('linked edits save to plan while gz-sec and exported legacy remain unchanged', () => {
  const f = fixture(), legacy = JSON.parse(f.run('sCore()')); f.run('slSelect(1);pushUndo();items[0].x=900;render()'); f.flush();
  assert.equal(f.run('pU.length'), 1); assert.equal(f.run('undoStack.length'), 0);
  assert.equal(JSON.parse(f.storage.get('gz-plan')).sections[0].section.items[0].x, 900);
  assert.equal(f.storage.has('gz-sec'), false); assert.deepEqual(JSON.parse(f.run('sCore()')), legacy);
  f.run('slSelect(2)'); assert.equal(f.run('items[0].id'), 12); assert.equal(f.run('plan.sections[0].section.items[0].x'), 900);
  const reloaded = fixture(f.storage); reloaded.run('sload();pload()');
  assert.deepEqual(reloaded.get('slState()'), f.get('slState()'));
  f.run('slSelect(null)'); assert.deepEqual(f.get('slState()'), legacy); assert.equal(f.run('env.room'), false);
});

test('linked material edits and line edits share chronological undo and redo', () => {
  const f = fixture(); f.run('slSelect(1);ppush();plan.sections[0].depth=1800;pdone();pushUndo();items[0].x=800;render()');
  assert.equal(f.run('pU.length'), 2); f.run('doUndo()');
  assert.equal(f.run('items[0].x'), 100); assert.equal(f.run('plan.sections[0].depth'), 1800);
  f.run('doUndo()'); assert.equal(f.run('plan.sections[0].depth'), undefined); assert.equal(f.run('items[0].x'), 100);
  f.run('doRedo();doRedo()'); assert.equal(f.run('items[0].x'), 800); assert.equal(f.run('plan.sections[0].depth'), 1800);
});

test('switching between linked drawings cannot mix scenes or overwrite legacy undo history', () => {
  const f = fixture(); f.run('pushUndo();items[0].x=222;slSelect(1);pushUndo();items[0].x=444;render();slSelect(2);pushUndo();items[0].x=666;render();doUndo()');
  assert.equal(f.run('items[0].x'), 100); assert.equal(f.run('plan.sections[0].section.items[0].x'), 444);
  f.run('slSelect(null)'); assert.equal(f.run('items[0].x'), 222); assert.equal(f.run('undoStack.length'), 1);
  f.run('doUndo()'); assert.equal(f.run('items[0].x'), 100);
});

test('cancelled linked material drag restores geometry and the previous redo stack', () => {
  const f = fixture(); f.run('slSelect(1);pushUndo();items[0].x=300;render();doUndo();g={t:"drag",hit:items[0],i0:{x:items[0].x,y:items[0].y}};gPush(g);items[0].x=555;render();gBack(g)');
  assert.equal(f.run('items[0].x'), 100); assert.equal(f.run('plan.sections[0].section.items[0].x'), 100);
  assert.equal(f.run('pU.length'), 0); assert.equal(f.run('pR.length'), 1); f.run('doRedo()'); assert.equal(f.run('items[0].x'), 300);
});

test('deleting a linked cut is reversible with all materials and dimensions intact', () => {
  const f = fixture(), before = f.get('plan.sections[0]'); f.run('slSelect(1);ppush();plan.sections=plan.sections.filter(c=>c.id!==1);pdone()');
  assert.equal(f.run('slActiveId'), null); assert.equal(f.run('plan.sections.length'), 1);
  f.run('pUndo()'); assert.deepEqual(f.get('plan.sections[0]'), before);
  f.run('pRedo()'); assert.equal(f.run('plan.sections.some(c=>c.id===1)'), false);
});

test('clearing the plan preserves linked drawings and its backup contains their materials', () => {
  const f = fixture(); f.run('page="plan";pClear()'); f.ctx.confirmation.actions.find(a => a[0] === '清空')[1]();
  assert.equal(f.run('plan.rooms.length'), 0); assert.equal(f.run('plan.sections.length'), 2);
  assert.equal(JSON.parse(f.storage.get('gz-plan-prev')).plan.sections[0].section.items[0].id, 11);
  f.run('pUndo()'); assert.equal(f.run('plan.rooms.length'), 1); assert.equal(f.run('plan.sections[0].section.items[0].id'), 11);
});

test('plan sync treats active linked edits, gestures and drawers as conflicts', () => {
  const f = fixture(); f.run('slSelect(1)'); assert.equal(f.run('pclean()'), true);
  f.run('items[0].x=701'); assert.equal(f.run('pclean()'), false);
  f.run('ssaveNow()'); assert.equal(f.run('pclean()'), true);
  for (const [set, reset] of [['mode={t:"free"}', 'mode=null'], ['g={t:"drag"}', 'g=null'], ['sheet.style.display="flex"', 'sheet.style.display="none"']]) {
    f.run(set); assert.equal(f.run('pclean()'), false, set); f.run(reset);
  }
  f.run('items[0].x=900'); f.storage.set('gz-plan', JSON.stringify({ ...f.get('plan'), rev: 99 })); f.run('pextSaved()');
  assert.equal(f.notes.has('tab-p'), true); assert.equal(f.run('items[0].x'), 900);
});

function conflicted(kind) {
  const f = fixture(), key = kind === 'p' ? 'gz-plan' : 'gz-sec', id = 'tab-' + kind;
  f.run(`${constant('sconflict')}\n${constant('pconflict')}\n${['pforce', 'ptheirs', 'stCheckOverwrite', 'stReadOnly'].map(shipped).join('\n')}`);
  const remote = kind === 'p' ? f.get('plan') : scene(33);
  const update = (rev, v = 1) => f.storage.set(key, JSON.stringify({ ...remote, v, rev }));
  update(5);
  f.run(kind === 'p' ? 'pdirty=true;psaveNow()' : 'items[0].x=600;ssaveNow()');
  const confirm = () => f.notes.get(id).btns[1][1]();
  return { ...f, key, id, update, confirm };
}

for (const kind of ['p', 's']) {
  const title = kind === 'p' ? '平面' : '剖面';
  test(title + '跨分頁覆寫：提示之後另一頁又存檔，要再確認；成功才更新版次', () => {
    const f = conflicted(kind);
    f.update(7); const newer = f.storage.get(f.key);
    f.confirm();
    assert.equal(f.storage.get(f.key), newer);
    assert.ok(f.notes.has(f.id));
    f.confirm();
    assert.equal(JSON.parse(f.storage.get(f.key)).rev, 8);
    assert.ok(!f.notes.has(f.id));
    if (kind === 'p') assert.equal(JSON.parse(f.storage.get('gz-plan-prev')).plan.rev, 7);
  });
  test(title + '跨分頁覆寫：確認前資料升級成不支援的格式，切成唯讀', () => {
    const f = conflicted(kind);
    f.update(7, 2); const newer = f.storage.get(f.key);
    f.confirm(); f.run('flushAll()');
    assert.equal(f.storage.get(f.key), newer);
    assert.ok(f.run(kind + 'RO'));
    assert.ok(!f.notes.has(f.id));
    assert.equal(f.writes.length, 0);
  });
  test(title + '跨分頁覆寫：寫入失敗不宣稱成功，不更新已存的版次，可以重試', () => {
    const f = conflicted(kind), before = f.storage.get(f.key), put = f.ctx.stPut;
    f.ctx.stPut = (key, value) => key === f.key ? false : put(key, value);
    f.confirm();
    assert.equal(f.storage.get(f.key), before);
    assert.ok(!f.toasts.some(t => t.includes('蓋過去了')));
    assert.deepEqual(f.get(kind === 'p' ? '[pLastRaw,pRevN]' : '[sRaw,sRev]'), [null, 0]);
    assert.ok(f.notes.has(f.id));
    f.ctx.stPut = put; f.confirm();
    assert.equal(JSON.parse(f.storage.get(f.key)).rev, 6);
    assert.ok(!f.notes.has(f.id));
  });
  test(title + '跨分頁覆寫：先收到新版存檔事件或點載入，移除舊提示並保留唯讀提醒', () => {
    for (const action of ['storage', 'load']) {
      const f = conflicted(kind);
      f.update(8, 2);
      if (action === 'load') f.notes.get(f.id).btns[0][1]();
      else f.run(kind === 'p' ? 'pextSaved()' : 'sext()');
      assert.ok(f.run(kind + 'RO'));
      assert.ok(!f.notes.has(f.id));
      assert.ok(f.notes.has(kind === 'p' ? 'ro' : 'sro'));
      assert.equal(f.writes.length, 0);
    }
  });
}

test('平面跨分頁覆寫：備份失敗的詢問期間若有新版本，舊按鈕不生效', () => {
  const f = conflicted('p'), put = f.ctx.stPut;
  f.ctx.stPut = (key, value) => key === 'gz-plan-prev' ? false : put(key, value);
  f.confirm();
  f.update(6, 2); const newer = f.storage.get(f.key);
  f.ctx.confirmation.actions[1][1]();
  assert.equal(f.storage.get(f.key), newer);
  assert.ok(f.run('pRO'));
});

test('loading a remote plan refreshes the active drawing without committing stale runtime back', () => {
  const f = fixture(); f.run('slSelect(1)'); f.ctx.remote = f.get('plan');
  f.ctx.remote.rooms[0].pts[1][0] = f.ctx.remote.rooms[0].pts[2][0] = 2400; f.ctx.remote.sections[0].section.items[0].x = 2100;
  f.run('pput(remote,JSON.stringify(remote),true)'); assert.equal(f.run('env.RW'), 2400); assert.equal(f.run('items[0].x'), 2100);
  assert.equal(f.run('plan.sections[0].section.items[0].x'), 2100); assert.equal(f.run('slPending()'), false);
  f.run('doUndo()'); assert.equal(f.run('env.RW'), 4000); assert.equal(f.run('items[0].x'), 100);
});

test('legacy tab sync while linked updates only the unlinked drawing', () => {
  const f = fixture(); f.run('slSelect(1)'); const foreign = { v: 1, rev: 3, ...scene(33, 6000) }; foreign.items[0].x = 1777;
  f.storage.set('gz-sec', JSON.stringify(foreign)); f.run('sext()');
  assert.equal(f.run('items[0].id'), 11); assert.equal(f.run('pU.length'), 0); assert.equal(JSON.parse(f.run('sCore()')).items[0].x, 1777);
  f.run('slSelect(null)'); assert.equal(f.run('items[0].id'), 33); assert.equal(f.run('env.RW'), 6000);
});

test('importing linked drawings and legacy together retains the previous complete backup', () => {
  const f = fixture(); f.run('slSelect(1);items[0].x=1234;render()'); f.ctx.imported = f.get('plan'); f.ctx.imported.sections[0].section.items[0].x = 876;
  f.ctx.importedLegacy = { st: scene(44, 4500) }; f.run('papply(imported,importedLegacy)');
  assert.equal(f.run('plan.sections[0].section.items[0].x'), 876); assert.equal(JSON.parse(f.run('sCore()')).items[0].id, 44);
  const backup = JSON.parse(f.storage.get('gz-plan-prev')); assert.equal(backup.plan.sections[0].section.items[0].x, 1234); assert.equal(backup.sec.items[0].id, 1);
});

test('讀檔和找回都能一次復原與重做兩張，連動剖面開著時獨立剖面也確實寫入', () => {
  for (const linked of [false, true]) for (const recovery of [false, true]) {
    const f = fixture();
    f.run(shipped('prestoreCopy'));
    if (linked) f.run('slSelect(1)');
    f.ctx.imported = f.get('plan'); f.ctx.imported.rooms[0].name = '新案'; f.ctx.imported.sections[0].section.items[0].x = 870;
    f.ctx.other = scene(44, 4500);
    f.run(recovery ? 'prestoreCopy(imported,"備份",other)' : 'papply(imported,{st:other})');
    f.flush();
    const check = (name, legacy, x) => {
      const saved = JSON.parse(f.storage.get('gz-plan'));
      assert.equal(saved.rooms[0].name, name); assert.equal(saved.sections[0].section.items[0].x, x);
      assert.equal(JSON.parse(f.storage.get('gz-sec')).items[0].id, legacy);
      assert.equal(JSON.parse(f.run('sCore()')).items[0].id, legacy);
      if (linked) assert.equal(f.run('items[0].x'), x);
    };
    check('新案', 44, 870);
    assert.equal(f.ctx.notice.label, '復原兩張'); f.ctx.notice.undo(); f.flush(); check('客廳', 1, 100);
    assert.match(f.toasts.at(-1), /一起復原/);
    f.run('pRedo()'); f.flush(); check('新案', 44, 870);
    f.run('pUndo()'); f.flush(); check('客廳', 1, 100);
  }
});

test('匯入後又編輯或切換畫面，舊提示不能撤銷其他工作，平面復原不覆蓋另改的獨立剖面', () => {
  const f = fixture(); f.ctx.other = scene(44); f.ctx.imported = f.get('plan'); f.ctx.imported.rooms[0].name = '新案';
  f.run('papply(imported,{st:other})'); const undo = f.ctx.notice.undo;
  f.run('page="sec";pushUndo();items[0].x=900;render()'); undo();
  assert.equal(f.run('plan.rooms[0].name'), '新案'); assert.equal(f.run('items[0].x'), 900);
  f.run('page="plan";ppush();plan.rooms[0].name="再更名"'); undo();
  assert.equal(f.run('plan.rooms[0].name'), '再更名');
  f.run('pUndo();pUndo()'); f.flush();
  assert.equal(f.run('plan.rooms[0].name'), '客廳'); assert.match(f.toasts.at(-1), /另有變動/);
  assert.equal(JSON.parse(f.storage.get('gz-sec')).items[0].x, 900);
  f.run('pRedo()'); f.flush(); assert.equal(f.run('items[0].x'), 900);
});

test('只換平面只復原平面，另一個分頁剛存的獨立剖面也不覆寫', () => {
  const f = fixture(); f.ctx.other = scene(44); f.ctx.imported = f.get('plan'); f.ctx.imported.rooms[0].name = '新案';
  f.run('papply(imported,null)'); assert.equal(f.ctx.notice.label, '復原平面'); f.ctx.notice.undo(); f.flush();
  assert.equal(f.storage.has('gz-sec'), false);
  f.run('papply(imported,{st:other})'); f.flush();
  const external = JSON.stringify({ v: 1, rev: 99, ...scene(50) }); f.storage.set('gz-sec', external);
  f.run('pUndo()'); f.flush(); assert.equal(f.storage.get('gz-sec'), external); assert.match(f.toasts.at(-1), /另有變動/);
});

test('linked validation preserves out-of-room materials and accepts narrow cuts while legacy bounds remain', () => {
  const f = fixture(); f.ctx.narrow = scene(55, 80); f.ctx.narrow.items[0].x = 900;
  const linked = f.get('scheck(narrow,true)'); assert.equal(linked.st.RW, 80); assert.equal(linked.st.items[0].x, 900); assert.equal(linked.bad, 0);
  assert.equal(f.run('scheck(narrow).st.RW'), 3600);
  f.run('plan.sections.push({...mtCopy(plan.sections[0]),label:"A"});plan.sections[1].rid=999;slPlanOK(plan)');
  assert.equal(f.run('new Set(plan.sections.map(c=>c.id)).size'), 3); assert.equal(f.run('new Set(plan.sections.map(c=>c.label)).size'), 3); assert.equal(f.run('plan.sections[1].detached'), true);
});

test('linked save loading preserves positive cuts shorter than 10 mm without changing legacy validation', () => {
  const f = fixture();
  for (const width of [0.25, 1, 5, 9.99, 10, 2e6]) {
    f.ctx.tiny = scene(55, width); const checked = f.get('scheck(tiny,true)');
    assert.equal(checked.st.RW, width); assert.equal(checked.bad, 0); assert.equal(checked.st.items[0].x, 100);
  }
  for (const width of [0, -5, Infinity, NaN, 2e6 + 1]) {
    f.ctx.invalid = scene(55, width); assert.equal(f.run('scheck(invalid,true).st.RW'), 3600); assert.equal(f.run('scheck(invalid,true).bad'), 1);
  }
  f.run('plan.sections[0].section.RW=5;const readBack=mtCopy(plan);slPlanOK(readBack)');
  assert.equal(f.run('readBack.sections[0].section.RW'), 5);
  f.ctx.legacy = scene(55, 5); assert.equal(f.run('scheck(legacy).st.RW'), 3600); assert.equal(f.run('scheck(legacy).bad'), 1);
  f.ctx.legacy = scene(55, 600); assert.equal(f.run('scheck(legacy).st.RW'), 600); assert.equal(f.run('scheck(legacy).bad'), 0);
});

test('pagehide flush commits pending linked data to plan without replacing legacy storage', () => {
  const f = fixture(); f.run(`slSelect(1);items[0].x=2020;
    const originalCommit = slCommit; let commits = 0;
    slCommit = () => { commits++; return originalCommit(); };
    flushAll()`);
  assert.equal(JSON.parse(f.storage.get('gz-plan')).sections[0].section.items[0].x, 2020); assert.equal(f.storage.has('gz-sec'), false);
  assert.equal(f.run('commits'), 1);
  f.run('flushAll()');
  assert.equal(f.run('commits'), 2, '即使未修改也只比對一次');
});

test('real create, move and depth commands each create one reversible transaction', () => {
  const f = integrated(); f.run('plan.sections=[];plan.nextSectionId=1;scPlacing=1;scPlace({x:2000,y:1200})');
  assert.equal(f.run('pU.length'), 1); assert.equal(f.run('plan.sections[0].label'), 'A'); assert.equal(f.run('plan.sections[0].section.RW'), 4000);
  assert.equal(f.run('plan.sections[0].resolvedDepth'), 1800);
  f.run('scChange(1,c=>scAssign(c,scMove(proom(c.rid),c,1500)),"move");scChange(1,c=>scAssign(c,scDepth(proom(c.rid),c,800)),"depth")');
  assert.equal(f.run('pU.length'), 3); assert.equal(f.run('plan.sections[0].at[1]'), 1500); assert.equal(f.run('plan.sections[0].depth'), 800);
  f.run('pUndo()'); assert.equal(f.run('plan.sections[0].depth'), undefined); assert.equal(f.run('plan.sections[0].resolvedDepth'), 1500);
  f.run('pUndo()'); assert.equal(f.run('plan.sections[0].at[1]'), 1200);
  f.run('pUndo()'); assert.equal(f.run('plan.sections.length'), 0);
  f.run('pRedo();pRedo();pRedo()'); assert.equal(f.run('plan.sections[0].depth'), 800); assert.equal(f.run('plan.sections[0].at[1]'), 1500);
});

test('setting the current section depth again keeps both history stacks and selection unchanged', () => {
  const f = integrated(); f.run('slSelect(1);scChange(1,c=>scAssign(c,scDepth(proom(c.rid),c,800)),"depth");pushUndo();items[0].x=888;render();doUndo();sel=11');
  const before = f.get('({plan,pU,pR,sel,slActiveId})');
  assert.equal(f.run('scChange(1,c=>scAssign(c,scDepth(proom(c.rid),c,800)),"depth")'), false);
  assert.deepEqual(f.get('({plan,pU,pR,sel,slActiveId})'), before);
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 888);
});

test('resetting an already automatic depth is a no-op and preserves redo', () => {
  const f = integrated(); f.run('slSelect(1);pushUndo();items[0].x=777;render();doUndo()');
  assert.equal(f.run('plan.sections[0].depth'), undefined); const before = f.get('({plan,pU,pR,slActiveId})');
  assert.equal(f.run('scChange(1,c=>c.depth != null && delete c.depth,"reset")'), false);
  assert.deepEqual(f.get('({plan,pU,pR,slActiveId})'), before);
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 777);
});

test('real flip command mirrors all materials and finish lines and undo restores their coordinates', () => {
  const f = integrated(); f.run('plan.sections[0].section.lines=[{id:99,pts:[[100,300],[700,300]]}];slSelect(1)');
  const original = f.get('slState()'); f.run('scFlip(scGet(1))');
  assert.equal(f.run('items[0].x'), 3300); assert.deepEqual(f.get('lines[0].pts'), [[3900, 300], [3300, 300]]);
  assert.equal(f.run('slPending()'), false); assert.equal(f.run('pU.length'), 1);
  f.run('doUndo()'); assert.deepEqual(f.get('slState()'), original);
  f.run('doRedo()'); assert.equal(f.run('items[0].x'), 3300);
});

test('real delete command requires confirmation for a populated drawing and undo restores it', () => {
  const f = integrated(), original = f.get('plan.sections[0]'); f.run('scDelete(scGet(1))');
  assert.equal(f.run('plan.sections.length'), 2); assert.equal(f.run('pU.length'), 0); assert.match(f.ctx.confirmation.text, /材料/);
  f.ctx.confirmation.actions.find(a => a[0] === '取消')[1](); assert.equal(f.run('plan.sections.length'), 2);
  f.run('scDelete(scGet(1))'); f.ctx.confirmation.actions.find(a => a[0] === '刪除')[1](); assert.equal(f.run('plan.sections.length'), 1);
  assert.equal(f.run('pU.length'), 1); f.run('pUndo()'); assert.deepEqual(f.get('plan.sections[0]'), original);
});

test('central save reconciles room edits even without pdone, retaining overflow materials', () => {
  const f = integrated(); f.run('slSelect(1);items[0].x=2900;render();ppush();plan.rooms[0].pts[1][0]=1000;plan.rooms[0].pts[2][0]=1000;psave()');
  assert.equal(f.run('plan.sections[0].section.RW'), 1000); assert.equal(f.run('env.RW'), 1000); assert.equal(f.run('items[0].x'), 2900);
  assert.equal(f.run('scOverflow(items[0])'), true); assert.equal(f.run('slPending()'), false);
  f.run('doUndo()'); assert.equal(f.run('env.RW'), 4000); assert.equal(f.run('items[0].x'), 2900);
});

test('real clear flow detaches linked drawings, preserves their contents and restores links on undo', () => {
  const f = integrated(); f.run('slSelect(1);page="plan";pClear()'); f.ctx.confirmation.actions.find(a => a[0] === '清空')[1]();
  assert.equal(f.run('plan.sections[0].detached'), true); assert.equal(f.run('items[0].id'), 11); assert.equal(f.run('env.RW'), 4000);
  f.run('pUndo()'); assert.equal(f.run('plan.sections[0].detached'), undefined); assert.equal(f.run('plan.sections[0].rid'), 1);
});

test('real export/import roundtrip carries every linked drawing and the independent legacy scene', () => {
  const f = integrated(); Object.assign(f.ctx, {
    HTMLAnchorElement: { prototype: {} }, navigator: {}, pfname: () => 'drawing.json', elPack: () => null, ptext: text => { f.ctx.exported = text; }
  });
  f.run(`${constant('PLIM')}\n${['proomOK', 'pnotesOK', 'pfixOps', 'pcheck', 'pexport', 'pimport'].map(shipped).join('\n')}`);
  f.run('slSelect(1);items[0].x=1111;pexport()'); const exported = JSON.parse(f.ctx.exported);
  assert.equal(exported.v, 1); assert.equal(exported.sec.items[0].id, 1); assert.equal(exported.plan.sections[0].section.items[0].x, 1111);
  assert.equal(exported.plan.sections[1].section.items[0].id, 12);
  f.run('items[0].x=999;render();pimport(exported)');
  f.ctx.confirmation.actions.find(a => a[0] === '平面和剖面都換')[1]();
  assert.equal(f.run('plan.sections[0].section.items[0].x'), 1111); assert.equal(f.run('items[0].x'), 1111);
  assert.equal(JSON.parse(f.run('sCore()')).items[0].id, 1); f.flush();
  const saved = JSON.parse(f.storage.get('gz-plan')); assert.equal(saved.sections.length, 2); assert.equal(saved.sections[0].section.items[0].x, 1111);
});

test('cancelled section drag refreshes active RW before flush and reverses any intermediate save', () => {
  const f = integrated(); f.run(`const ppts=new Map();${constant('pupH')}
    plan.rooms[0].pts=[[0,0],[6000,0],[6000,2000],[3000,2000],[3000,5000],[0,5000]];
    plan.rooms[0].t=[120,120,120,120,120,120];plan.sections=[{id:1,label:'A',rid:1,...scCreate(proom(1),[1500,1000],'h',1),section:mtCopy(plan.sections[0].section)}];scSyncPlan();
    slSelect(1);page='plan';pdirty=true;psaveNow();PG={};scDragBegin(PG,{sid:1,part:'line'});ppts.set(7,{x:1500,y:3500});scDrag(PG,0,2500);`);
  assert.equal(f.run('env.RW'), 3000); assert.equal(f.run('plan.sections[0].section.RW'), 3000);
  f.run('pdirty=true;psaveNow()'); assert.equal(JSON.parse(f.storage.get('gz-plan')).sections[0].section.RW, 3000);
  f.run('pupH({pointerId:7,type:"pointercancel"});flushAll()');
  assert.equal(f.run('env.RW'), 6000); assert.equal(f.run('plan.sections[0].section.RW'), 6000);
  assert.equal(JSON.parse(f.storage.get('gz-plan')).sections[0].section.RW, 6000); assert.equal(f.run('pU.length'), 0);
  assert.equal(f.run('slPending()'), false);
});
