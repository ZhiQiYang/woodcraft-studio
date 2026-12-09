'use strict';
// 在空白處按住不放：不開選單，直接在手指的地方再放一支上次的材料。
// 這裡跑的是出貨的判定與放置程式；畫面、提示、計時器是替身（計時器由測試手動觸發）。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];

function section(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start);
  assert(start >= 0 && end > start, 'shipped section must exist: ' + from);
  return script.slice(start, end);
}
function shippedFunction(name) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(script);
  assert(match, 'shipped function must exist: ' + name);
  let end = script.indexOf('\n', match.index);
  while (end >= 0) {
    const candidate = script.slice(match.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; }
    catch (_) { end = script.indexOf('\n', end + 1); }
  }
  throw new Error('cannot extract shipped function: ' + name);
}

const materials = section('const MATS = [', '/* ---------- 狀態');
const historyAndCollision = section('const snapshot = ', '/* ---------- 畫面');
const commands = ['slState', 'snapPos', 'place', 'dropAt', 'againMat', 'holdArm', 'holdFire', 'dragLock'].map(shippedFunction).join('\n');
const holdMs = Number(/const HOLD_MS = (\d+);/.exec(script)[1]);
const plain = value => JSON.parse(JSON.stringify(value));
const stud = (id, x, y) => ({ id, k: 'studV', stud: true, x, y, w: 27, h: 33, fixed: false });
const ply = (id, x, y, w = 9, h = 1830) => ({ id, k: 'ply', stud: false, x, y, w, h, spec: '36', edge: 'long', fixed: false });
const rc = (id, x, y, w, h) => ({ id, k: 'rc', rc: true, stud: false, x, y, w, h, fixed: false });

/* 畫面：1 mm = 0.1 px，左牆在 x=20，地板在 y=300（房間 3600 × 2800 → 360 × 280 px） */
function fixture(items = []) {
  const input = plain({ items });
  const c = vm.createContext({ console, input, events: [], timers: [] });
  vm.runInContext(`
    const env = {room:true,RW:3600}; let H=2800, slActiveId=null, sdDepth=null, mtSourceId=null, mtRoomBounds=false;
    let items=input.items, lines=[], nextId=50, sel=null, selL=null, mode=null, undoStack=[], redoStack=[], g=null, page='sec';
    const NF=new Intl.NumberFormat('en-US'), fmt=n=>NF.format(Math.round(n));
    const view={s:0.1,ox:20,oy:300}, sx=x=>view.ox+x*view.s, sy=y=>view.oy-y*view.s, W=()=>390, VH=()=>600, gutL=()=>0, gutR=()=>0;
    const pts=new Map(), sheet={style:{display:'none'}}, bar={style:{display:'none'}}, navigator={};
    const setTimeout=(fn, ms)=>{ timers.push({fn, ms}); return timers.length; };
    const hideBar=()=>{}, render=()=>events.push('render'), zoomTo=()=>events.push('zoom'), keepWork=()=>events.push('keep');
    const hitLine=()=>input.onLine||null, openMaterials=()=>events.push('materials');
    const localStorage={getItem:()=>'1'}, HOLD_MS=${holdMs};
    const toast=(message, undo)=>events.push({message,undo});
    ${materials}
    ${historyAndCollision}
    ${commands}
    function down(x, y, opt) { const p={x,y}; pts.clear(); pts.set(1,p); g=Object.assign({t:'tap',p0:p,hit:null,lp:null,hd:null}, opt||{}); holdArm({button:0}, p); return g; }
  `, c);
  const run = code => vm.runInContext(code, c);
  return { c, run, items: () => plain(run('items')), mats: () => plain(run('items')).filter(i => !i.rc),
    fire: () => { const t = c.timers.shift(); if (t) t.fn(); return t; },
    last: () => c.events.filter(e => e && e.message).at(-1)?.message };
}

test('上次的材料：最後放上去的那一支決定種類與方向', () => {
  assert.equal(fixture().run('againMat()'), null);
  assert.equal(fixture([rc(1, 0, 0, 300, 300)]).run('againMat()'), null, 'RC 樑柱不算材料');
  assert.equal(fixture([ply(1, 0, 0), stud(2, 500, 0)]).run('againMat().k'), 'studV');
  const cut = fixture([stud(1, 0, 0), ply(5, 100, 0, 9, 1200)]);
  assert.deepEqual(plain(cut.run('(m => [m.k, m.w, m.h])(againMat())')), ['ply', 9, 1830], '裁過的板子：再放的是整片');
  const flat = fixture([stud(1, 0, 0), ply(5, 100, 0, 1200, 9)]);
  assert.deepEqual(plain(flat.run('(m => [m.k, m.w, m.h, m.name])(againMat())')), ['ply', 1830, 9, '夾板 橫放']);
  assert.equal(flat.run('MATS.find(m => m.k === "ply").w'), 9, '材料表本身不能被改');
});

test('按住空白 0.48 秒：在手指的地方放一支，畫面不動，可以復原', () => {
  const f = fixture([stud(1, 0, 1000)]);
  f.run('down(200, 150)');
  assert.equal(f.c.timers.length, 1); assert.equal(f.c.timers[0].ms, holdMs); assert.ok(holdMs >= 400 && holdMs <= 600);
  f.fire();
  const added = f.mats()[1];
  assert.deepEqual([added.k, added.w, added.h], ['studV', 27, 33]);
  assert.ok(Math.abs(added.x + 13.5 - 1800) <= 20 && Math.abs(added.y + 16.5 - 1500) <= 20, JSON.stringify(added));
  assert.equal(f.run('sel'), added.id); assert.equal(f.run('undoStack.length'), 1);
  assert.match(f.last(), /^再放一支角材立放：.*手指不放可以直接拖。$/);
  assert.ok(f.c.events.includes('render') && !f.c.events.includes('zoom') && !f.c.events.includes('keep'), '畫面留在手指下面，不重新取景');
  assert.equal(f.run('g.t'), 'held'); assert.equal(f.run('g.hit.id'), added.id);
  assert.deepEqual(plain(f.run('g.i0')), { x: added.x, y: added.y });
});

test('按在牆邊：貼牆放', () => {
  const f = fixture([stud(1, 0, 1000)]);
  f.run('down(50, 150)'); f.fire();
  assert.equal(f.mats()[1].x, 0);
  const r = fixture([stud(1, 0, 1000)]); r.run('down(350, 150)'); r.fire();
  assert.equal(r.mats()[1].x, 3600 - 27);
});

test('這些情況按住不會放材料', () => {
  const cases = {
    '按在材料上': f => f.run('down(22, 198, {hit: items[0]})'),
    '按在選著的 RC 樑柱上': f => { f.run('items.push({id:9,k:"rc",rc:true,stud:false,x:1000,y:0,w:300,h:300,fixed:false}); sel=9; down(125, 290, {hit: items[1]})'); },
    '按在把手上': f => f.run('down(200, 150, {hd: {}})'),
    '按在線的端點上': f => f.run('down(200, 150, {lp: {}})'),
    '正在放別的東西': f => f.run('mode={t:"pins"}; down(200, 150)'),
    '滑鼠右鍵': f => f.run('pts.set(1,{x:200,y:150}); g={t:"tap",p0:{x:200,y:150},hit:null,lp:null,hd:null}; holdArm({button:2},{x:200,y:150})')
  };
  for (const [name, arm] of Object.entries(cases)) { const f = fixture([stud(1, 0, 1000)]); arm(f); const n = f.items().length;
    assert.equal(f.c.timers.length, 0, name + '：不計時'); assert.equal(f.items().length, n, name); }
  const line = fixture([stud(1, 0, 1000)]); line.c.input.onLine = { id: 1 }; line.run('down(200, 150)');
  assert.equal(line.c.timers.length, 0, '按在完成面線上');
});

test('計時到之前手指動了、放開了、多了一指、開了抽屜：都不放', () => {
  const after = { '變成移動畫面': 'g.t="pan"', '手指放開': 'g=null; pts.clear()', '換了一次觸控': 'g={t:"tap"}', '第二指落下': 'pts.set(2,{x:1,y:1})',
    '開始放別的': 'mode={t:"line"}', '抽屜開著': 'sheet.style.display="flex"', '提示列開著': 'bar.style.display="flex"', '換到平面': 'page="plan"' };
  for (const [name, change] of Object.entries(after)) { const f = fixture([stud(1, 0, 1000)]); f.run('down(200, 150)'); f.run(change); f.fire();
    assert.equal(f.mats().length, 1, name); assert.equal(f.run('undoStack.length'), 0, name); }
});

test('未選取的 RC 樑柱旁邊可以按住放，材料會被推到樑柱外面', () => {
  const f = fixture([stud(1, 0, 1000), rc(2, 1000, 0, 300, 300)]);
  f.run('down(130, 285, {hit: items[1]})'); assert.equal(f.c.timers.length, 1); f.fire();
  const added = f.mats()[1]; assert.ok(added, '有放出來');
  const beam = f.items()[1];
  assert.ok(!(added.x < beam.x + beam.w && added.x + added.w > beam.x && added.y < beam.y + beam.h && added.y + added.h > beam.y), JSON.stringify(added));
});

test('還沒放過材料：打開材料列並說明', () => {
  const f = fixture(); f.run('down(200, 150)'); f.fire();
  assert.ok(f.c.events.includes('materials')); assert.equal(f.items().length, 0);
  assert.match(f.last(), /按住不放/); assert.equal(f.run('g.t'), 'held'); assert.equal(f.run('g.i0'), undefined);
});

test('放不下：說明原因，不留下半支', () => {
  const f = fixture([ply(1, 0, 0, 3600, 9), stud(2, 0, 1000)]);
  f.run('items.length = 0; items.push({id:1,k:"studV",stud:true,x:0,y:0,w:3600,h:2800,fixed:true})');
  f.run('down(200, 150)'); f.fire();
  assert.equal(f.items().length, 1); assert.match(f.last(), /放不下/); assert.equal(f.run('undoStack.length'), 0);
});

test('一般放材料（點編號以外的地方）照舊：會重新取景，提示不變', () => {
  const f = fixture([stud(1, 0, 1000)]);
  const it = f.run('dropAt(MATS[0], {x:200,y:150}, undefined)');
  assert.ok(it); assert.match(f.last(), /^放好了：/); assert.ok(f.c.events.includes('zoom'));
  const w = fixture([stud(1, 0, 1000)]); w.run('dropAt(MATS[0], {x:50,y:150}, undefined)');
  assert.match(w.last(), /^貼上去了：貼左牆、.*拖它可以沿著牆移動。$/);
});

test('畫布的手勢接上了按住：按下時開始計時，按住後移動超過 8px 才變成拖', () => {
  assert.match(script, /hd: mode \?\s*null : hitHandle\(p\) \}; holdArm\(e, p\); \}/);
  assert.match(script, /if \(g\.t === 'held' && g\.i0 && Math\.hypot\(dx, dy\) > 8\) \{ g\.t = 'drag'; dragLock\(g, g\.hit, dx, dy\); \}/);
  assert.match(script, /return dropAt\(mode\.mat, p, mode\.near \? 'near' : undefined\);/);
});
