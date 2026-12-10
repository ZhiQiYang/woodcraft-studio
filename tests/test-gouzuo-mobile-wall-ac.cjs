'use strict';
// 壁掛冷氣和管線：包樑時要先留給冷氣師傅的條件。資料上是 RC 塊加記號，不進用料。
// 全部只提醒、不擋：上方／前方留空被擋到、背後鎖不住、管線遠端放不下。
// 這裡跑的是出貨的檢查、放置、改數字與讀檔程式；只有畫面、提示與鏡頭是替身。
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
const equipment = section('/* ---------- 冷氣、管線（壁掛式）', '/* 改房間只移動原本貼右牆');
const commands = ['slState', 'editField', 'snapPos', 'sdStoredSetting', 'scheck', 'roomTry', 'setRoom'].map(shippedFunction).join('\n');
const plain = value => JSON.parse(JSON.stringify(value));
const RW = 3600, H = 2800;
const ac = (id, x, y, side = 'l', more = {}) => ({ id, k: 'rc', rc: true, ac: side, stud: false, w: 230, h: 300, x, y, fixed: false, ct: 100, cf: 300, ...more });
const pipe = (id, x, y, run) => ({ id, k: 'rc', rc: true, pipe: true, stud: false, w: 65, h: 65, x, y, fixed: false, ...(run ? { run } : {}) });
const rc = (id, x, y, w, h) => ({ id, k: 'rc', rc: true, stud: false, w, h, x, y, fixed: false });
const stud = (id, x, y, w = 27, h = 33) => ({ id, k: 'studV', stud: true, x, y, w, h, fixed: false });
const board = (id, k, x, y, w, h) => ({ id, k, stud: false, x, y, w, h, edge: 'long', fixed: false });
/* 包樑：左上角一支 RC 樑，側面三支角材，外面一片 17 的木心板（右面在 444） */
const beam = () => [rc(1, 0, 2300, 400, 500), stud(2, 400, 2767), stud(3, 400, 2520), stud(4, 400, 2300), board(5, 'core', 427, 2140, 17, 660)];

function fixture(items = [], extra = {}) {
  const input = plain({ RW, H, items, lines: [], ...extra });
  const c = vm.createContext({ console, input, events: [] });
  c.keypad = (title, init, presets, onOK, onCancel, ext) => { c.dialog = { title, init, presets, onOK, onCancel, ext }; };
  vm.runInContext(`
    const env = {room:true,RW:input.RW}; let H=input.H, slActiveId=null, sdDepth=null, mtSourceId=null, mtRoomBounds=false;
    let items=input.items, lines=input.lines, nextId=50, sel=null, selL=null, mode=null, undoStack=[], redoStack=[];
    const NF=new Intl.NumberFormat('en-US'), fmt=n=>NF.format(Math.round(n));
    const pnum = v => typeof v === 'number' && isFinite(v), pinR = (v, m) => pnum(v) && Math.abs(v) <= m;
    const sdRangeError=()=>'', sdRepeatError=()=>'', setTimeout=fn=>fn();
    const view={s:0.1,ox:20,oy:300}, sx=x=>view.ox+x*view.s, sy=y=>view.oy-y*view.s, W=()=>390;
    const r2=x=>Math.round(x*100)/100, esc=s=>String(s);
    const sheet={style:{display:'none'}}, menuOpen=()=>false, closeMenu=()=>{}, closeSheet=()=>{}, hideBar=()=>events.push('hideBar');
    const render=()=>{}, fitAll=()=>{}, zoomTo=()=>{}, go=()=>{}, liftAbove=()=>null, showBar=()=>{}, barInset=()=>0;
    const toast=(message, undo)=>events.push({message,undo});
    ${materials}
    ${historyAndCollision}
    ${equipment}
    ${commands}
  `, c);
  return { c, run: code => vm.runInContext(code, c), items: () => plain(vm.runInContext('items', c)), last: () => c.events.filter(e => e && e.message).at(-1)?.message,
    check: id => plain(vm.runInContext(`acCheck(items.find(i => i.id === ${id}))`, c)) };
}
const kinds = list => list.map(c => c.k).join(',');
const tapAt = (x, y, dx = 0) => `({ x: sx(${x}) + ${dx}, y: sy(${y}) })`;

test('冷氣和管線有自己的名稱，和 RC 樑柱分開', () => {
  const f = fixture([ac(8, 444, 2400), pipe(9, 170, 2235)]);
  assert.equal(f.run('label(items[0])'), '冷氣 深 230 × 高 300');
  assert.equal(f.run('label(items[1])'), '管線 ø65');
  assert.equal(f.run('isBoard(items[0]) || isBoard(items[1])'), false, '不是板子，不進裁切');
});

test('貼著冷氣的材料不算貼 RC', () => {
  const f = fixture([...beam(), ac(8, 444, 2400), stud(20, 674, 2500)]);
  assert.equal(f.run('rcTouch(items.find(i => i.id === 20))'), '');
});

test('掛在包樑的加強板上、上方前方都留夠、後面有角材：沒有提醒', () => {
  const f = fixture([...beam(), ac(8, 444, 2400)]);
  assert.deepEqual(f.check(8), []);
});

test('上方留空：離天花不夠就提醒，數字照實寫；把要留的改成 0 就不提醒', () => {
  const f = fixture([...beam(), ac(8, 444, 2473)]);
  const [c] = f.check(8);
  assert.equal(c.k, 'top'); assert.equal(c.short, '上方剩 27');
  assert.match(c.msg, /上方只剩 27，設定要留 100/);
  f.run('items.find(i => i.id === 8).ct = 0');
  assert.deepEqual(f.check(8), []);
  f.run('items.find(i => i.id === 8).ct = 27');
  assert.deepEqual(f.check(8), [], '剛好夠不提醒');
});

test('上方留空：上面有別的材料擋到也提醒；只是在旁邊不算', () => {
  const over = fixture([...beam(), ac(8, 444, 2300), board(20, 'cal', 444, 2640, 600, 6)]);
  assert.equal(over.check(8)[0].short, '上方剩 40');
  const beside = fixture([...beam(), ac(8, 444, 2300), board(20, 'cal', 674, 2640, 600, 6)]);
  assert.deepEqual(beside.check(8), [], '從冷氣正面外側開始的板子不在上方範圍裡');
});

test('前方留空：出風口前面有東西就提醒；朝左的冷氣量的是左邊', () => {
  const right = fixture([...beam(), ac(8, 444, 2400), stud(20, 790, 2516)]);
  const [c] = right.check(8);
  assert.equal(c.k, 'front'); assert.equal(c.short, '前方剩 116');
  const higher = fixture([...beam(), ac(8, 444, 2400), stud(20, 790, 2000)]);
  assert.deepEqual(higher.check(8), [], '不在冷氣的高度裡不算');
  const left = fixture([ac(8, RW - 230, 2000, 'r'), stud(20, RW - 230 - 150 - 27, 2100)]);
  assert.equal(left.check(8)[0].short, '前方剩 150');
  const wall = fixture([rc(1, 500, 0, 300, H), ac(8, 800, 2000, 'l'), rc(2, 1230, 0, 300, H)]);
  assert.equal(wall.check(8)[0].short, '前方剩 200');
});

test('前方留空：房間太窄，對面的牆也算', () => {
  const f = fixture([ac(8, 0, 1200, 'l')], { RW: 500 });
  assert.equal(f.check(8)[0].short, '前方剩 270');
});

test('完成面線穿過留空範圍也算擋到；沿著範圍的邊走不算', () => {
  const cross = fixture([...beam(), ac(8, 444, 2300)], { lines: [{ id: 30, pts: [[444, 2650], [1500, 2650]] }] });
  assert.equal(cross.check(8)[0].short, '上方剩 50');
  const edge = fixture([...beam(), ac(8, 444, 2300)], { lines: [{ id: 30, pts: [[444, 2700], [1500, 2700]] }, { id: 31, pts: [[444, 2100], [444, 2800]] }] });
  assert.deepEqual(edge.check(8), []);
  const front = fixture([...beam(), ac(8, 444, 2300)], { lines: [{ id: 30, pts: [[800, 2000], [800, 2800]] }] });
  assert.deepEqual(kinds(front.check(8)), 'front');
  assert.equal(front.check(8)[0].short, '前方剩 126');
});

test('背面貼 RC 牆、RC 樑、磁磚：可以鎖，不提醒', () => {
  assert.deepEqual(fixture([ac(8, 0, 2000, 'l')]).check(8), []);
  assert.deepEqual(fixture([ac(8, RW - 230, 2000, 'r')]).check(8), []);
  assert.deepEqual(fixture([rc(1, 0, 2300, 400, 500), ac(8, 400, 2400, 'l')]).check(8), []);
  const tile = { id: 1, k: 'rc', rc: true, tile: true, stud: false, w: 20, h: 2800, x: 0, y: 0, fixed: false };
  assert.deepEqual(fixture([tile, ac(8, 20, 2000, 'l')]).check(8), []);
});

test('背面是空的：提醒沒有東西可以鎖', () => {
  const f = fixture([ac(8, 1200, 2000)]);
  assert.deepEqual(f.check(8).map(c => c.short), ['背後是空的']);
});

test('背面是矽酸鈣板或薄夾板：提醒要加強板，並說出是哪一片', () => {
  const cal = fixture([rc(1, 0, 2300, 400, 500), stud(3, 400, 2520), board(5, 'cal', 427, 2140, 6, 660), ac(8, 433, 2400)]);
  const [c] = cal.check(8);
  assert.equal(c.k, 'back'); assert.equal(c.short, '背後要加強板');
  assert.match(c.msg, /「矽酸鈣板 厚 6」/); assert.match(c.msg, /17 以上的木心板或夾板/);
  const thin = fixture([rc(1, 0, 2300, 400, 500), stud(3, 400, 2520), board(5, 'ply', 427, 2140, 9, 660), ac(8, 436, 2400)]);
  assert.match(thin.check(8)[0].msg, /「夾板 厚 9」/);
  const thick = fixture([rc(1, 0, 2300, 400, 500), stud(3, 400, 2520), board(5, 'ply', 427, 2140, 18, 660), ac(8, 445, 2400)]);
  assert.deepEqual(thick.check(8), [], '18 的夾板可以');
});

test('矽酸鈣板後面有一層夠厚的木心板，再後面有角材：不提醒', () => {
  const f = fixture([...beam(), board(6, 'cal', 444, 2140, 6, 660), ac(8, 450, 2400)]);
  assert.deepEqual(f.check(8), []);
  const glued = fixture([board(6, 'cal', 0, 0, 6, 2800), ac(8, 6, 2000)]);
  assert.deepEqual(glued.check(8), [], '薄板直接貼在 RC 牆上，鎖得到牆');
});

test('加強板比冷氣矮：提醒有一段沒有東西可以鎖', () => {
  const f = fixture([rc(1, 0, 2300, 400, 500), stud(3, 400, 2520), board(5, 'core', 427, 2500, 17, 300), ac(8, 444, 2400)]);
  const [c] = f.check(8);
  assert.equal(c.short, '背後要加強板'); assert.match(c.msg, /冷氣高 300，能鎖的只有 200/);
});

test('加強板後面在冷氣這一段沒有角材：提醒要角材；後面是 RC 就不用', () => {
  const none = fixture([rc(1, 0, 2300, 400, 500), stud(2, 400, 2767), board(5, 'core', 427, 2140, 17, 660), ac(8, 444, 2300)]);
  assert.deepEqual(none.check(8).map(c => c.short), ['後面要角材']);
  const onRC = fixture([rc(1, 0, 2000, 400, 800), board(5, 'core', 400, 2000, 17, 800), ac(8, 417, 2300)]);
  assert.deepEqual(onRC.check(8), []);
  const onWall = fixture([board(5, 'core', 0, 1800, 17, 800), ac(8, 17, 2000)]);
  assert.deepEqual(onWall.check(8), []);
});

test('管線：走多長就降多少（每 100 降 1，不足進位）；沒填長度不檢查', () => {
  const f = fixture([pipe(9, 170, 2235, 3000)]);
  assert.equal(f.run('pipeDrop(items[0])'), 30);
  assert.equal(f.run('pipeDrop({ run: 3050 })'), 31);
  assert.equal(f.run('pipeDrop({})'), 0);
  assert.deepEqual(f.check(9), []);
});

test('管線遠端壓到材料、低過地板、穿過完成面線都提醒', () => {
  const floorBoard = board(7, 'cal', 0, 2140, 427, 6);
  const fits = fixture([...beam(), floorBoard, pipe(9, 170, 2235, 8000)]);
  assert.deepEqual(fits.check(9), [], '降 80 還在底板上面');
  const hit = fixture([...beam(), floorBoard, pipe(9, 170, 2235, 12000)]);
  const [c] = hit.check(9);
  assert.equal(c.k, 'drop'); assert.equal(c.short, '遠端放不下');
  assert.match(c.msg, /管線走 12,000 要降 120，遠端會壓到「矽酸鈣板 厚 6」/);
  const floor = fixture([pipe(9, 170, 20, 5000)]);
  assert.equal(floor.check(9)[0].short, '遠端低過地板');
  const line = fixture([pipe(9, 170, 2235, 5000)], { lines: [{ id: 30, pts: [[0, 2200], [1000, 2200]] }] });
  assert.equal(line.check(9)[0].short, '遠端穿過完成面');
});

test('acNote 只回報這一步多出來的提醒', () => {
  const f = fixture([...beam(), ac(8, 444, 2473)]);
  f.run('globalThis.before = acMsgs()');
  assert.equal(f.run('acNote(before)'), '');
  f.run('items.push(' + JSON.stringify(stud(20, 790, 2516)) + ')');
  assert.match(f.run('acNote(before)'), /冷氣前方只剩 116/);
});

test('拖完只有正面那一邊貼著東西：背面自動換邊；兩邊都貼或都沒貼就不動', () => {
  const f = fixture([ac(8, RW - 230, 2000, 'l')]);
  assert.equal(f.run('acSide(items[0])'), true); assert.equal(f.items()[0].ac, 'r');
  assert.equal(f.run('acSide(items[0])'), false);
  const free = fixture([ac(8, 1200, 2000, 'r')]);
  assert.equal(free.run('acSide(items[0])'), false); assert.equal(free.items()[0].ac, 'r');
  assert.equal(fixture([ac(8, 0, 2000, 'l')]).run('acBack(items[0])'), true);
  assert.equal(free.run('acBack(items[0])'), false);
});

test('加冷氣：點板子的右面就掛在那一面，背面朝左；預設上方留 100、前方留 300', () => {
  const f = fixture(beam());
  f.run(`mode = { t: 'ac' }; placeAC(${tapAt(444, 2500, 2)})`);
  const it = f.items().at(-1);
  assert.deepEqual({ ac: it.ac, x: it.x, w: it.w, h: it.h, ct: it.ct, cf: it.cf, rc: it.rc, k: it.k }, { ac: 'l', x: 444, w: 230, h: 300, ct: 100, cf: 300, rc: true, k: 'rc' });
  assert.equal(it.y, 2350, '整台留在板子的範圍裡，以手指的高度為中心');
  assert.equal(f.run('mode'), null); assert.equal(f.run('sel'), it.id);
  assert.match(f.last(), /^冷氣放上去了。點黃色數字/);
  assert.equal(f.run('undoStack.length'), 1);
});

test('加冷氣：點右牆就貼右牆、背面朝右；點在空曠的地方不放，留在模式裡', () => {
  const f = fixture(beam());
  f.run(`mode = { t: 'ac' }; placeAC(${tapAt(RW, 2000, -1)})`);
  const it = f.items().at(-1);
  assert.deepEqual({ ac: it.ac, x: it.x, y: it.y }, { ac: 'r', x: RW - 230, y: 1850 });
  const g = fixture(beam());
  g.run(`mode = { t: 'ac' }; view.s = 0.5; placeAC(${tapAt(1800, 1500)})`);
  assert.equal(g.items().length, beam().length); assert.equal(g.run('mode.t'), 'ac');
  assert.match(g.last(), /冷氣要有一面可以掛/);
  assert.equal(g.run('undoStack.length'), 0);
});

test('加冷氣：一放上去就不夠的，提示直接講哪裡不夠', () => {
  const f = fixture([rc(1, 0, 2300, 400, 500), board(5, 'cal', 400, 2140, 6, 660)]);
  f.run(`mode = { t: 'ac' }; placeAC(${tapAt(406, 2600, 2)})`);
  assert.match(f.last(), /^冷氣放上去了。冷氣上方只剩 50/);
});

test('加管線：會壓到東西就推到旁邊，放好馬上問走管長度', () => {
  const f = fixture(beam());
  f.run(`mode = { t: 'pipe' }; placePipe(${tapAt(200, 2310)})`);
  const it = f.items().at(-1);
  assert.equal(it.pipe, true); assert.equal(it.w, 65); assert.equal(it.h, 65);
  assert.equal(it.y + it.h <= 2300, true, '不能壓在 RC 樑裡');
  assert.equal(f.c.dialog.title, '管子從冷氣走到排水的地方有多長？');
  f.c.dialog.onOK(3000);
  assert.equal(f.items().at(-1).run, 3000);
  assert.match(f.last(), /走 3,000 要降 30/);
});

test('改冷氣的數字：上方留、前方留各自記；深度改了背面不動；高度改了上緣不動', () => {
  const f = fixture([ac(8, RW - 230, 2000, 'r')]);
  f.run('sel = 8; editField("ct")');
  assert.equal(f.c.dialog.title, '冷氣上方要留多少？'); assert.equal(f.c.dialog.init, 100);
  assert.equal(f.c.dialog.ext.check(-1) !== '', true); assert.equal(f.c.dialog.ext.check(0), '');
  f.c.dialog.onOK(150); assert.equal(f.items()[0].ct, 150);
  f.run('editField("cf")'); f.c.dialog.onOK(500); assert.equal(f.items()[0].cf, 500);
  f.run('editField("w")'); assert.equal(f.c.dialog.title, '冷氣多深？'); f.c.dialog.onOK(280);
  assert.deepEqual([f.items()[0].x, f.items()[0].w], [RW - 280, 280], '背面還在右牆上');
  f.run('editField("h")'); f.c.dialog.onOK(350);
  assert.deepEqual([f.items()[0].y, f.items()[0].h], [1950, 350], '上緣還在 2,300');
  assert.equal(f.run('undoStack.length'), 4, '每改一次記一步復原');
});

test('改冷氣的大小會壓到別的東西就不改', () => {
  const f = fixture([...beam(), ac(8, 444, 2400), stud(20, 700, 2500)]);
  f.run('sel = 8; editField("w")'); f.c.dialog.onOK(300);
  assert.equal(f.items().find(i => i.id === 8).w, 230);
  assert.match(f.last(), /會壓到「角材 27 × 33」，沒有改/);
});

test('改管線：粗細以中心為準、壓到東西會讓開；走管填 0 就不算遠端', () => {
  const f = fixture([...beam(), pipe(9, 170, 2235, 3000)]);
  f.run('sel = 9; editField("w")'); assert.equal(f.c.dialog.title, '管線這一束有多粗？'); f.c.dialog.onOK(75);
  const it = f.items().find(i => i.id === 9);
  assert.deepEqual([it.w, it.h, it.x, it.y], [75, 75, 165, 2225]);
  f.run('editField("run")'); f.c.dialog.onOK(0);
  assert.equal('run' in f.items().find(i => i.id === 9), false);
});

test('紅字：被擋到的範圍和原因畫得出來；沒事的時候沒有紅字', () => {
  const bad = fixture([...beam(), ac(8, 444, 2473)]);
  const svg = bad.run('acMarks()');
  assert.match(svg, /上方剩 27/); assert.match(svg, /#b1251b/);
  const ok = fixture([...beam(), ac(8, 444, 2400), pipe(9, 170, 2235, 3000)]);
  const fine = ok.run('view.s = 0.5; acMarks()');
  assert.doesNotMatch(fine, /#b1251b/); assert.match(fine, /遠端降 30/); assert.match(fine, /stroke-dasharray/);
});

test('讀檔：冷氣和管線的欄位留著；放錯地方或壞掉的欄位拿掉，東西還在', () => {
  const f = fixture();
  const out = plain(f.run(`scheck(${JSON.stringify({ v: 1, RW, H, nextId: 60, lines: [], items: [
    ac(8, 444, 2400), pipe(9, 170, 2235, 3000),
    { ...stud(10, 0, 0), ac: 'l', ct: 100, run: 500 },
    { ...ac(11, 1000, 1000), ac: 'x', ct: -5, cf: 99999 },
    { ...pipe(12, 2000, 1000), run: -3, pipe: 'yes' },
    { ...ac(13, 0, 100), tile: true }
  ] })})`));
  assert.equal(out.bad, 0, '欄位壞掉只拿掉欄位，東西不算壞');
  const by = id => out.st.items.find(i => i.id === id);
  assert.deepEqual([by(8).ac, by(8).ct, by(8).cf], ['l', 100, 300]);
  assert.deepEqual([by(9).pipe, by(9).run], [true, 3000]);
  assert.deepEqual(['ac' in by(10), 'ct' in by(10), 'run' in by(10)], [false, false, false]);
  assert.deepEqual(['ac' in by(11), 'ct' in by(11), 'cf' in by(11), by(11).rc], [false, false, false, true]);
  assert.deepEqual(['pipe' in by(12), 'run' in by(12)], [false, false]);
  assert.deepEqual([by(13).tile, 'ac' in by(13)], [true, false], '磁磚不能同時是冷氣');
});

test('冷氣、管線不算材料：最近放的材料、用料都看不到它們', () => {
  const f = fixture([...beam(), ac(8, 444, 2400), pipe(9, 170, 2235, 3000)]);
  assert.equal(f.run('items.filter(i => !i.rc).length'), 4);
  assert.equal(f.run('items.filter(i => i.rc && !i.ac && !i.pipe).length'), 1);
});

test('改房間：冷氣跟著它掛的那一面走（那一面跟著天花或右牆移動時）', () => {
  const up = fixture([...beam(), ac(8, 444, 2400)]);
  assert.equal(up.run('setRoom("h", 3000)'), true);
  assert.equal(up.items().find(i => i.id === 8).y, 2600, '加強板頂到天花，跟著天花升 200；冷氣一起升');
  assert.equal(up.check(8).some(c => c.k === 'back' || c.k === 'top'), false, '還掛在加強板上，上方照樣留 100');
  const wide = fixture([stud(2, RW - 27, 2000), stud(3, RW - 27, 2200), board(5, 'core', RW - 44, 1800, 17, 800), ac(8, RW - 44 - 230, 2000, 'r')]);
  assert.equal(wide.run('setRoom("w", 4000)'), true);
  assert.equal(wide.items().find(i => i.id === 8).x, 4000 - 44 - 230);
  assert.deepEqual(wide.check(8), []);
  const left = fixture([ac(8, 0, 2000, 'l')]);
  left.run('setRoom("w", 4000)');
  assert.equal(left.items()[0].x, 0, '掛在左牆的不動');
});
