'use strict';
// 磁磚：泥作貼在 RC 牆上的那一層。它有自己的厚度，材料貼的是磁磚面，磁磚以上才是 RC 牆面。
// 這裡跑的是出貨的幾何、貼牆判定、放置與讀檔程式；只有畫面、提示與鏡頭是替身。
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
const commands = ['slState', 'candidates', 'roomTry', 'setRoom', 'placeTile', 'editField', 'snapPos', 'sdStoredSetting', 'scheck'].map(shippedFunction).join('\n');
const plain = value => JSON.parse(JSON.stringify(value));
const tile = (id, right, h = 1200, w = 20, RW = 3600) => ({ id, k: 'rc', rc: true, tile: true, stud: false, w, h, x: right ? RW - w : 0, y: 0, fixed: false });
const stud = (id, x, y, w = 27, h = 33) => ({ id, k: 'studV', stud: true, x, y, w, h, fixed: false });
const ply = (id, x, y, h = 1830) => ({ id, k: 'ply', stud: false, x, y, w: 9, h, spec: '36', edge: 'long', fixed: false });

function fixture(items = [], extra = {}) {
  const input = plain({ RW: 3600, H: 2800, items, ...extra });
  const c = vm.createContext({ console, input, events: [] });
  c.keypad = (title, init, presets, onOK, onCancel, ext) => { c.dialog = { title, init, presets, onOK, onCancel, ext }; };
  vm.runInContext(`
    const env = {room:true,RW:input.RW}; let H=input.H, slActiveId=null, sdDepth=null, mtSourceId=null, mtRoomBounds=false;
    let items=input.items, lines=[], nextId=50, sel=null, selL=null, mode=null, undoStack=[], redoStack=[];
    const NF=new Intl.NumberFormat('en-US'), fmt=n=>NF.format(Math.round(n));
    const pnum = v => typeof v === 'number' && isFinite(v), pinR = (v, m) => pnum(v) && Math.abs(v) <= m;
    const sdRangeError=()=>'', sdRepeatError=()=>'', setTimeout=fn=>fn();
    const view={s:0.1,ox:20,oy:300}, sx=x=>view.ox+x*view.s, sy=y=>view.oy-y*view.s, W=()=>390;
    const sheet={style:{display:'none'}}, menuOpen=()=>false, closeMenu=()=>{}, closeSheet=()=>{}, hideBar=()=>events.push('hideBar');
    const render=()=>{}, fitAll=()=>{}, zoomTo=()=>{}, go=()=>{}, liftAbove=()=>null;
    const toast=(message, undo)=>events.push({message,undo});
    ${materials}
    ${historyAndCollision}
    ${commands}
  `, c);
  return { c, run: code => vm.runInContext(code, c), items: () => plain(vm.runInContext('items', c)), last: () => c.events.filter(e => e && e.message).at(-1)?.message };
}

test('磁磚有自己的名稱，和 RC 樑柱分開', () => {
  const f = fixture([tile(1, false), { id: 2, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 2300, fixed: false }]);
  assert.equal(f.run('label(items[0])'), '磁磚 凸出 20 × 高 1,200');
  assert.equal(f.run('label(items[1])'), 'RC 400 × 500');
});

test('材料貼的是磁磚面；磁磚以上貼的是 RC 牆面', () => {
  const f = fixture([tile(1, false)]);
  assert.deepEqual(plain(f.run('pushOut({w:27,h:33}, 0, 600)')), [20, 600], '磁磚高度以內：推到磁磚面');
  assert.deepEqual(plain(f.run('pushOut({w:27,h:33}, 0, 1500)')), [0, 1500], '磁磚以上：貼在 RC 牆面');
  assert.deepEqual(plain(f.run('pushOut({w:9,h:1830}, 0, 0)')), [20, 0], '比磁磚高的板子整片站在磁磚面外');
});

test('貼著磁磚、或貼著磁磚外面那支角材，都算貼牆，文字講明是磁磚', () => {
  const f = fixture([tile(1, false), stud(2, 20, 600), ply(3, 47, 0), stud(4, 20, 1500), tile(5, true), stud(6, 3553, 300)]);
  assert.equal(f.run('onL(items[1])'), true, '角材貼著左牆磁磚');
  assert.equal(f.run('onL(items[2])'), true, '板子貼著磁磚外面的角材');
  assert.equal(f.run('onL(items[3])'), false, '磁磚以上、離牆 20 的角材沒有貼牆');
  assert.equal(f.run('onR(items[5])'), true, '角材貼著右牆磁磚');
  assert.equal(f.run('where(items[1])'), '貼左牆磁磚、離地 600');
  assert.equal(f.run('where(items[5])'), '貼右牆磁磚、離地 300');
  assert.equal(f.run('where(items[0])'), '貼左牆、貼地', '磁磚自己貼的是牆');
  assert.equal(f.run('rcTouch(items[1])'), 'v');
});

test('沒有磁磚時，貼牆判定和原本一樣', () => {
  const f = fixture([stud(1, 0, 0), ply(2, 27, 0), stud(3, 27, 600), stud(4, 20, 900)]);
  assert.deepEqual(plain(f.run('items.map(onL)')), [true, true, true, false]);
  assert.equal(f.run('where(items[3])'), '離左牆 20、離地 900');
});

test('建議位置跟著磁磚面走', () => {
  const f = fixture([tile(1, false), tile(2, true, 900, 15)]);
  const studs = plain(f.run('candidates(MATS[0], null).map(c => [c.label, c.x, c.y])'));
  assert.deepEqual(studs, [['左下角', 20, 0], ['左上角', 0, 2767], ['右下角', 3600 - 15 - 27, 0]]);
  f.run(`items.push(${JSON.stringify(stud(3, 20, 600))})`);
  const next = plain(f.run('candidates(MATS[0], null).map(c => [c.label, c.x, c.y])'));
  assert.deepEqual(next.find(c => c[0] === '上一支往上 400'), ['上一支往上 400', 20, 1000], '還在磁磚高度內：貼磁磚面');
  f.run(`items.push(${JSON.stringify(stud(4, 0, 1500))})`);
  const board = plain(f.run('candidates(MATS[3], null).map(c => [c.label, c.x, c.y])'));
  assert.deepEqual(board, [['貼在角材外面', 47, 0]], '板子的面取最外面那支角材');
});

test('橫跨到右牆的板子：左端貼磁磚不會被說成貼右牆磁磚', () => {
  const f = fixture([tile(1, false), { id: 2, k: 'ply', stud: false, x: 20, y: 300, w: 3580, h: 9, spec: '48', edge: 'long', fixed: false }]);
  assert.equal(f.run('where(items[1])'), '貼右牆、離地 300');
});

test('牆邊有 RC 柱時，板子照舊接在柱子上面', () => {
  const f = fixture([{ id: 1, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 0, fixed: false }]);
  assert.deepEqual(plain(f.run('candidates(MATS[3], null).map(c => [c.label, c.x, c.y])')), [['接在上面', 0, 500]]);
});

test('沒有角材時，板子貼在磁磚面外', () => {
  const f = fixture([tile(1, false)]);
  assert.deepEqual(plain(f.run('candidates(MATS[3], null).map(c => [c.x, c.y])')), [[20, 0]]);
});

test('改房間寬度：右牆的磁磚和貼著它的角材跟著牆走', () => {
  const f = fixture([tile(1, true), stud(2, 3553, 300), stud(3, 0, 0)]);
  assert.equal(f.run('setRoom("w", 3000)'), true);
  assert.deepEqual(f.items().map(i => [i.x, i.y]), [[2980, 0], [2953, 300], [0, 0]]);
});

test('改房間高度：從地板貼到頂的磁磚留在地板上', () => {
  const f = fixture([tile(1, false, 2800)]);
  assert.equal(f.run('setRoom("h", 3000)'), true);
  assert.deepEqual(f.items().map(i => [i.y, i.h]), [[0, 2800]]);
});

test('加磁磚：點哪面牆貼哪面，從地板貼到 1,200，接著馬上問現場量到的段差', () => {
  const f = fixture();
  f.run('placeTile({x: sx(3600) - 10, y: 200})');
  assert.equal(f.c.dialog.title, '磁磚比牆面凸出多少？'); assert.equal(f.c.dialog.init, 20);
  assert.match(f.c.dialog.ext.top, /不用知道磁磚多厚。拿角材貼著磁磚往上靠，量角材和 RC 牆中間的縫/);
  assert.deepEqual(f.items(), [{ id: 50, k: 'rc', rc: true, tile: true, stud: false, w: 20, h: 1200, x: 3580, y: 0, fixed: false }]);
  assert.equal(f.run('sel'), 50); assert.equal(f.run('undoStack.length'), 1);
  f.run('placeTile({x: sx(0) + 10, y: 200})');
  assert.deepEqual(f.items().map(i => i.x), [3580, 0]);
});

test('加磁磚：會壓到已經放好的東西就不加，並說明原因', () => {
  const f = fixture([stud(1, 0, 300)]), before = JSON.stringify(f.items());
  f.run('mode={t:"tile"}; placeTile({x: sx(0) + 10, y: 200})');
  assert.equal(JSON.stringify(f.items()), before); assert.equal(f.run('undoStack.length'), 0);
  assert.match(f.last(), /左牆下面貼著「角材 27 × 33」，磁磚會壓到它，沒有加/); assert.equal(f.c.dialog, undefined, '沒加上去就不問凸出');
  assert.equal(f.run('mode.t'), 'tile', '還在加磁磚的狀態，可以改點另一面牆');
  f.run('placeTile({x: sx(3600) - 10, y: 200})'); f.run('mode={t:"tile"}; placeTile({x: sx(3600) - 10, y: 200})');
  assert.match(f.last(), /右牆已經有磁磚了/); assert.equal(f.items().length, 2);
});

test('改磁磚：厚度有範圍、不能左右移、變厚會壓到材料就不改', () => {
  const f = fixture([tile(1, true), stud(2, 3553, 300)]);
  f.run('sel=1; editField("w")');
  assert.equal(f.c.dialog.title, '磁磚比牆面凸出多少？'); assert.deepEqual(plain(f.c.dialog.presets), [10, 15, 20, 25, 30]);
  assert.match(f.c.dialog.ext.check(0), /1～100/); assert.match(f.c.dialog.ext.check(150), /1～100/); assert.ok(!f.c.dialog.ext.check(25));
  f.c.dialog.onOK(30); assert.match(f.last(), /會壓到「角材 27 × 33」，沒有改/); assert.equal(f.items()[0].w, 20);
  f.run('sel=1; editField("w")'); f.c.dialog.onOK(20); assert.match(f.last(), /凸出照舊/); assert.equal(f.run('undoStack.length'), 0, '沒改就不多記一步復原');
  f.run('sel=1; editField("w")'); f.c.dialog.onOK(10); assert.match(f.last(), /改好了。點黃色的「最高」「最低」，改磁磚貼到多高/);
  assert.deepEqual([f.items()[0].x, f.items()[0].w], [3590, 10], '右牆的磁磚變薄後仍貼著右牆');
  f.run('sel=1; editField("h")'); assert.equal(f.c.dialog.title, '磁磚最高貼到多高？'); assert.ok(!f.c.dialog.ext.top); f.c.dialog.onOK(1800);
  assert.deepEqual([f.items()[0].y, f.items()[0].h], [0, 1800]);
  f.c.dialog = null; f.run('sel=1; editField("xr")'); assert.equal(f.c.dialog, null); assert.match(f.last(), /磁磚貼在牆上，不能左右移/);
});

test('從地板貼到頂的磁磚改矮：留在地板上，不會掛在天花', () => {
  const f = fixture([tile(1, false, 2800)]);
  f.run('sel=1; editField("h")'); f.c.dialog.onOK(1200);
  assert.deepEqual([f.items()[0].y, f.items()[0].h], [0, 1200]);
});

test('上緣有高有低：另外記最低的地方，磁磚佔的範圍仍以最高為準', () => {
  const f = fixture([tile(1, false, 2400)]);
  f.run('sel=1; editField("lo")');
  assert.equal(f.c.dialog.title, '磁磚上緣最低的地方有多高？'); assert.equal(f.c.dialog.init, 2400);
  assert.match(f.c.dialog.ext.top, /天花完成面取得比它低，才蓋得住磁磚和 RC 的交界/);
  assert.match(f.c.dialog.ext.check(2450), /最低不能比最高（2,400）還高/); assert.equal(f.c.dialog.ext.check(2340), '');
  f.c.dialog.onOK(2340);
  assert.deepEqual([f.items()[0].h, f.items()[0].lo], [2400, 2340]); assert.equal(f.run('undoStack.length'), 1);
  assert.match(f.last(), /最低 2,340、最高 2,400。天花完成面要比 2,340 低/);
  assert.equal(f.run('label(items[0])'), '磁磚 凸出 20 × 高 2,340～2,400');
  assert.deepEqual(plain(f.run('pushOut({w:27,h:33}, 0, 2360)')), [20, 2360], '最低到最高之間仍當成有磁磚，材料不會壓進去');
  f.run('sel=1; editField("lo")'); f.c.dialog.onOK(2340); assert.match(f.last(), /沒有改/); assert.equal(f.run('undoStack.length'), 1);
  f.run('sel=1; editField("lo")'); f.c.dialog.onOK(2400); assert.equal('lo' in f.items()[0], false, '填回和最高一樣：當成水平'); assert.equal(f.run('undoStack.length'), 2);
});

test('最高改到最低以下：當成一樣高，復原可以連最低一起拿回來', () => {
  const f = fixture([{ ...tile(1, false, 2400), lo: 2340 }]);
  f.run('sel=1; editField("h")'); f.c.dialog.onOK(2300);
  assert.deepEqual([f.items()[0].h, 'lo' in f.items()[0]], [2300, false]);
  assert.deepEqual(JSON.parse(f.run('undoStack[0]')).items.map(i => [i.h, i.lo]), [[2400, 2340]]);
});

test('材料上緣與完成面線可以對齊磁磚最低點', () => {
  const f = fixture([{ ...tile(1, false, 2400), lo: 2340 }]);
  assert.equal(f.run('snapPos({w:1220,h:9}, 600, 2327, 14, 10)')[1], 2331, '板子上緣對到 2,340');
  assert.equal(f.run('snapPos({w:0,h:0}, 600, 2345, 16, 10)')[1], 2340, '完成面線的點對到 2,340');
});

test('讀檔：磁磚記號只留在 RC 塊上；舊版資料不受影響', () => {
  const f = fixture();
  const saved = { v: 1, H: 2800, RW: 3600, nextId: 9, lines: [], items: [{ ...tile(1, false), lo: 1150 }, { ...stud(2, 20, 0), tile: true, lo: 10 }, { ...tile(3, true), tile: 'yes', lo: 5000 },
    { id: 4, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 2300, fixed: false }] };
  f.c.saved = saved; const out = plain(f.run('scheck(saved)'));
  assert.equal(out.bad, 0);
  assert.deepEqual(out.st.items.map(i => [i.id, i.k, !!i.rc, i.tile]), [[1, 'rc', true, true], [2, 'studV', false, undefined], [3, 'rc', true, undefined],
    [4, 'rc', true, undefined]]);
  assert.deepEqual(out.st.items.map(i => i.lo), [1150, undefined, undefined, undefined], '最低只留在磁磚上，而且要比最高低');
});
