'use strict';
// 立面圖：先畫線（線只管哪一支頂到哪一支），再照慣例把角材套到線上。
// 最外圈的線是角材外緣、裡面的線是角材中心；頂到別支中段的那支被夾住；轉角和交叉照「誰通長」。
// 這裡跑的是出貨的計算（線 → 角材 → 料單、加線、移線、改線長、等距排、帶入冷氣包樑、存檔檢查）；畫面和手勢在觸控檢查裡跑。
const { html, script, section } = require('./gouzuo-mobile-source.cjs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const wrap = section('const AW_KEY =', '/* GZ-MOBILE:END ac-wrap');
const elevation = section('/* GZ-MOBILE:START elevation', '/* GZ-MOBILE:END elevation');
const plain = value => JSON.parse(JSON.stringify(value));

function fixture(stored) {
  const store = new Map(stored === undefined ? [] : [['gz-elev', typeof stored === 'string' ? stored : JSON.stringify(stored)]]);
  const c = vm.createContext({ console, store, window: {}, addEventListener() {}, requestAnimationFrame() {} });
  c.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => store.delete(k) };
  vm.runInContext(`const NF = new Intl.NumberFormat('en-US'), fmt = n => NF.format(Math.round(n)), IC = {};
    const esc = s => String(s), pnum = v => typeof v === 'number' && Number.isFinite(v), pjson = s => { try { return JSON.parse(s); } catch { return null; } };
    ${wrap}
    ${elevation}
    globalThis.api = { EL_DEF, EL_EDGE, EL_JOINT, IC, elN, elBox, elInfo, elMembers, elBill, elText, elAdd, elNear, elMove, elLen, elArray, elDivide, elFromWrap, elLoad,
      EL_MAX, elProblem, elFit, elZoom, elCommit, elHist, elDo, elUp, use: st => { el = st; }, save: st => { el = st; elSave(); }, elSync, elSettle, elImport, elFile, elPack, awPlan, AW_DEF };`, c);
  return c;
}
const api = fixture().api;
const O = more => ({ ...plain(api.EL_DEF), ...more });
const frame = (w, h) => [[0, 0, w, 0], [0, h, w, h], [0, 0, 0, h], [w, 0, w, h]];
const lens = (segs, o) => plain(api.elBill(segs, o).cuts);
const pieces = (segs, o, i) => plain(api.elMembers(segs, o)).filter(m => m.i === i).map(m => [m.lo, m.hi, m.len]);

test('外框 2,400 × 600：最外圈的線是角材外緣，長的通長、短的夾在中間', () => {
  const segs = frame(2400, 600);
  assert.deepEqual(lens(segs, O()), [{ len: 2400, n: 2 }, { len: 546, n: 2 }], '上下兩支 2,400 通長，左右兩支 600 − 27 × 2');
  const mem = plain(api.elMembers(segs, O()));
  assert.deepEqual(mem.map(m => m.c), [13.5, 586.5, 13.5, 2386.5], '角材往裡面長：中心離線半支');
  assert.deepEqual(pieces(segs, O(), 2), [[27, 573, 546]]);
  const bill = plain(api.elBill(segs, O()));
  assert.equal(bill.n, 4); assert.equal(bill.bad, 0); assert.equal(bill.total, 2400 * 2 + 546 * 2); assert.equal(bill.sticks, 3);
});

test('誰通長可以改：直的通長時左右兩支整支、上下夾中間；一樣長時直的通長', () => {
  assert.deepEqual(lens(frame(2400, 600), O({ joint: 'v' })), [{ len: 2346, n: 2 }, { len: 600, n: 2 }]);
  assert.deepEqual(lens(frame(2400, 600), O({ joint: 'h' })), [{ len: 2400, n: 2 }, { len: 546, n: 2 }]);
  assert.deepEqual(lens(frame(600, 2400), O()), [{ len: 2400, n: 2 }, { len: 546, n: 2 }], '長的通長：高的框是直的通長');
  assert.deepEqual(lens(frame(600, 2400), O({ joint: 'h' })), [{ len: 2346, n: 2 }, { len: 600, n: 2 }], '橫的通長：上下檻整支，立柱夾中間');
  assert.deepEqual(lens(frame(900, 900), O()), [{ len: 900, n: 2 }, { len: 846, n: 2 }]);
  assert.deepEqual(pieces(frame(900, 900), O(), 2), [[0, 900, 900]], '一樣長：直的通長');
});

test('線代表角材的哪裡：外緣、中心、內緣，量出來的外圍和淨內尺寸對得上', () => {
  const segs = frame(2400, 600);
  assert.deepEqual(lens(segs, O({ edge: 'center', joint: 'h' })), [{ len: 2427, n: 2 }, { len: 573, n: 2 }], '中心線：通長的那支兩頭各多半支');
  assert.deepEqual(lens(segs, O({ edge: 'inner', joint: 'h' })), [{ len: 2454, n: 2 }, { len: 600, n: 2 }], '內緣：畫的是淨內尺寸，立柱就是 600');
  assert.deepEqual(plain(api.elMembers(segs, O({ edge: 'inner' }))).map(m => m.c), [-13.5, 613.5, -13.5, 2413.5]);
  assert.deepEqual(lens([[0, 0, 1200, 0]], O()), [{ len: 1200, n: 1 }], '只有一條線：線就是中心，角材和線一樣長');
});

test('頂到別支中段的那支被夾住：立柱夾在上下角材中間，橫料夾在兩支立柱中間', () => {
  const segs = frame(2400, 600).concat([[444, 0, 444, 600], [902, 0, 902, 600], [444, 300, 902, 300]]);
  assert.deepEqual(pieces(segs, O(), 4), [[27, 573, 546]], '裡面的線是角材中心，兩端切到上下角材的內面');
  assert.deepEqual(pieces(segs, O(), 6), [[457.5, 888.5, 431]], '橫料 458 − 27');
  assert.deepEqual(pieces(segs, O({ joint: 'v' }), 6), [[457.5, 888.5, 431]], '頂到中段：不看誰通長，一律被夾住');
  assert.deepEqual(lens(segs, O()), [{ len: 2400, n: 2 }, { len: 546, n: 4 }, { len: 431, n: 1 }]);
  assert.deepEqual(pieces(frame(2400, 600).concat([[0, 300, 500, 300]]), O(), 4), [[27, 500, 473]], '一端頂著、一端沒頂：沒頂的那端就是線的端點');
});

test('兩條線互相穿過：輸的那支在交叉的地方斷成兩段', () => {
  const segs = frame(2400, 600).concat([[0, 300, 2400, 300], [444, 0, 444, 600], [902, 0, 902, 600]]);
  assert.deepEqual(pieces(segs, O(), 4), [[27, 2373, 2346]], '長的通長：整條橫料不斷');
  assert.deepEqual(pieces(segs, O(), 5), [[27, 286.5, 259.5], [313.5, 573, 259.5]], '立柱在橫料上下各一段');
  assert.deepEqual(pieces(segs, O({ joint: 'v' }), 5), [[27, 573, 546]], '直的通長：立柱不斷');
  assert.deepEqual(pieces(segs, O({ joint: 'v' }), 4), [[27, 430.5, 403.5], [457.5, 888.5, 431], [915.5, 2373, 1457.5]], '橫料斷成三段');
  assert.equal(api.elBill(segs, O({ joint: 'v' })).n, 9);
});

test('太短的段留在圖上、不算進料單', () => {
  const segs = frame(2400, 600).concat([[20, 300, 60, 300]]);
  const bill = plain(api.elBill(segs, O()));
  assert.equal(bill.bad, 0, '40 長的線，一端沒頂到別的線：算一支 40');
  const tight = frame(2400, 600).concat([[444, 0, 444, 600], [475, 0, 475, 600], [444, 300, 475, 300]]);
  const b2 = plain(api.elBill(tight, O()));
  assert.equal(b2.bad, 1, '兩支立柱中心只差 31：中間的橫料剩 4，不算'); assert.equal(b2.n, 6);
  assert.match(api.elText(tight, O()), /有 1 段不到 10，沒有算進來/);
});

test('加線：整理成左到右、下到上；斜的和太短的不收；同一直線上疊到的併成一條，只是頭尾相接的不併', () => {
  assert.deepEqual(plain(api.elAdd([], [500, 600, 500, 0])), [[500, 0, 500, 600]]);
  assert.deepEqual(plain(api.elAdd([], [900.2, 0, 0, 0])), [[0, 0, 900, 0]], '取到 0.5');
  assert.equal(api.elAdd([], [0, 0, 300, 200]), null); assert.equal(api.elAdd([], [5, 5, 5, 5.2]), null);
  assert.deepEqual(plain(api.elAdd([[0, 0, 1000, 0], [0, 600, 500, 600]], [800, 0, 1500, 0])), [[0, 600, 500, 600], [0, 0, 1500, 0]]);
  assert.deepEqual(plain(api.elAdd([[0, 0, 1000, 0]], [1000, 0, 1500, 0])), [[0, 0, 1000, 0], [1000, 0, 1500, 0]], '頭尾相接＝兩支對接');
  assert.deepEqual(plain(api.elAdd([[0, 0, 400, 0], [600, 0, 1000, 0]], [300, 0, 700, 0])), [[0, 0, 1000, 0]], '一次把兩條接起來');
  const before = [[0, 0, 1000, 0]]; api.elAdd(before, [0, 0, 0, 500]); assert.deepEqual(before, [[0, 0, 1000, 0]], '不改原來那一份');
});

test('選到的線旁邊：只看同方向、範圍有疊到的線，量線到線', () => {
  const segs = frame(2400, 600).concat([[444, 0, 444, 600], [902, 0, 902, 600], [444, 300, 902, 300], [1500, 700, 1500, 900]]);
  const near = plain(api.elNear(segs, 4));
  assert.equal(near.lo.d, 444); assert.equal(near.lo.j, 2); assert.equal(near.hi.d, 458); assert.equal(near.hi.j, 5);
  const mid = plain(api.elNear(segs, 6)); assert.equal(mid.lo.d, 300); assert.equal(mid.hi.d, 300);
  const left = plain(api.elNear(segs, 2)); assert.equal(left.lo, null); assert.equal(left.hi.d, 444);
  const far = plain(api.elNear(segs, 7)); assert.equal(far.lo, null); assert.equal(far.hi, null, '高度沒疊到的線不算旁邊');
});

test('移線：頂在它上面的線跟著伸縮；會離開它頂著的線、會疊到別條線、會把別條線壓沒就不移', () => {
  const segs = frame(2400, 600).concat([[444, 0, 444, 600], [902, 0, 902, 600], [444, 300, 902, 300]]);
  const moved = plain(api.elMove(segs, 4, 56));
  assert.deepEqual(moved[4], [500, 0, 500, 600]); assert.deepEqual(moved[6], [500, 300, 902, 300], '橫料跟著縮短');
  assert.deepEqual(moved.slice(0, 4), frame(2400, 600), '外框不動');
  assert.deepEqual(plain(segs[4]), [444, 0, 444, 600], '不改原來那一份');
  assert.match(api.elMove(frame(2400, 600).concat([[444, 0, 444, 600]]), 4, 2500), /離開它頂著的那條線/);
  assert.match(api.elMove(segs, 4, 458), /頂著它的線就沒有長度/);
  assert.match(api.elMove(frame(2400, 600).concat([[444, 0, 444, 600], [902, 0, 902, 600]]), 4, 458), /已經有一條線/);
  const wide = plain(api.elMove(segs, 3, 600));
  assert.deepEqual(wide[3], [3000, 0, 3000, 600]); assert.deepEqual(wide[0], [0, 0, 3000, 0]); assert.deepEqual(wide[1], [0, 600, 3000, 600], '移外框右邊：上下兩條跟著變長');
  const high = plain(api.elMove(segs, 1, 300));
  assert.deepEqual([high[2], high[4], high[5]], [[0, 0, 0, 900], [444, 0, 444, 900], [902, 0, 902, 900]], '移上面那條：立柱都跟著變長');
  assert.deepEqual(high[6], [444, 300, 902, 300], '中間的橫料不動');
});

test('改線長：一端頂著別的線就動另一端；兩端都頂著，就是把右邊（上面）那條線移開', () => {
  const segs = frame(2400, 600).concat([[444, 0, 444, 600], [0, 300, 300, 300], [1000, 1000, 1400, 1000]]);
  assert.deepEqual(plain(api.elLen(segs, 5, 444))[5], [0, 300, 444, 300], '左端頂著外框：右端伸出去');
  assert.deepEqual(plain(api.elLen(segs, 6, 600))[6], [1000, 1000, 1600, 1000], '兩端都沒頂：動右端');
  const tall = plain(api.elLen(segs, 4, 900));
  assert.deepEqual(tall[1], [0, 900, 2400, 900]); assert.deepEqual(tall[4], [444, 0, 444, 900]); assert.deepEqual(tall[2], [0, 0, 0, 900]);
  const wide = plain(api.elLen(segs, 0, 3000)); assert.deepEqual(wide[3], [3000, 0, 3000, 600]); assert.deepEqual(wide[1], [0, 600, 3000, 600]);
  assert.match(api.elLen(segs, 6, 0), /至少 1/);
  const right = frame(2400, 600).concat([[2000, 300, 2400, 300]]);
  assert.deepEqual(plain(api.elLen(right, 4, 900))[4], [1500, 300, 2400, 300], '右端頂著：動左端');
});

test('等距排：排到它頂著的那兩條線的盡頭，會跟現有角材疊到的位置跳過，原來的線不動', () => {
  const segs = frame(2400, 600).concat([[444, 0, 444, 600]]);
  const r = plain(api.elArray(segs, 4, 1, 458, O()));
  assert.equal(r.n, 4); assert.deepEqual(r.segs.slice(5).map(s => s[0]), [902, 1360, 1818, 2276]);
  assert.deepEqual(r.segs.slice(5).map(s => [s[1], s[3]]), [[0, 600], [0, 600], [0, 600], [0, 600]]);
  assert.equal(segs.length, 5);
  const l = plain(api.elArray(segs, 4, -1, 200, O())); assert.deepEqual(l.segs.slice(5).map(s => s[0]), [244, 44], '往左排到外框的角材前面');
  const tight = plain(api.elArray(segs, 4, -1, 420, O())); assert.equal(tight.n, 0, '離外框那支角材太近：不排');
  const skip = plain(api.elArray(segs.concat([[910, 0, 910, 600]]), 4, 1, 458, O()));
  assert.deepEqual(skip.segs.slice(6).map(s => s[0]), [1360, 1818, 2276], '902 會跟 910 那支疊到，跳過');
  const rows = plain(api.elArray(frame(2400, 1200).concat([[0, 300, 2400, 300]]), 4, 1, 300, O()));
  assert.deepEqual(rows.segs.slice(5).map(s => s[1]), [600, 900], '橫料往上排');
  const loose = plain(api.elArray([[0, 0, 1000, 0], [0, 0, 0, 500], [1000, 0, 1000, 500], [300, 100, 300, 400]], 3, 1, 300, O()));
  assert.deepEqual(loose.segs.slice(4).map(s => s[0]), [600, 900], '沒頂著別的線：排在整張圖的範圍裡');
  assert.equal(api.elArray(segs, 4, 1, 0, O()).n, 0);
});

test('平分（打 916 ÷ 3）：在那段裡平分，不會排過頭；盡頭沒有線就補一條', () => {
  const segs = frame(2400, 600).concat([[916, 0, 916, 600]]);
  const r = plain(api.elDivide(segs, 2, 1, 916, 3, O()));
  assert.equal(r.n, 2, '916 那裡已經有立柱：只放中間兩支'); assert.deepEqual(r.segs.slice(5).map(s => s[0]), [305.5, 610.5]);
  assert.deepEqual(r.segs.slice(5).map(s => [s[1], s[3]]), [[0, 600], [0, 600]]);
  assert.equal(segs.length, 5, '原來的線不動');
  const end = plain(api.elDivide(frame(2400, 600), 2, 1, 1200, 4, O()));
  assert.deepEqual(end.segs.slice(4).map(s => s[0]), [300, 600, 900, 1200], '盡頭 1,200 沒有線：補一條');
  const back = plain(api.elDivide(segs, 4, -1, 916, 2, O()));
  assert.deepEqual(back.segs.slice(5).map(s => s[0]), [458], '從 916 往左平分到外框');
  const all = plain(api.elDivide(frame(2400, 600), 2, 1, 2400, 5, O()));
  assert.deepEqual(all.segs.slice(4).map(s => s[0]), [480, 960, 1440, 1920], '整段平分：盡頭就是外框，不重複');
  const seven = plain(api.elDivide(frame(2400, 600), 2, 1, 2400, 7, O()));
  assert.deepEqual(seven.segs.slice(4).map(s => s[0]), [343, 685.5, 1028.5, 1371.5, 1714.5, 2057], '除不盡：每支各自取到 0.5，誤差不會累積到最後一格');
  const rows = plain(api.elDivide(frame(2400, 1200), 0, 1, 1200, 3, O()));
  assert.deepEqual(rows.segs.slice(4).map(s => s[1]), [400, 800], '橫料往上平分');
  const skip = plain(api.elDivide(segs.concat([[300, 0, 300, 600]]), 2, 1, 916, 3, O()));
  assert.deepEqual(skip.segs.slice(6).map(s => s[0]), [610.5], '305.5 會跟 300 那支疊到，跳過');
  assert.match(api.elDivide(segs, 2, 1, 3000, 3, O()), /只到 2,400/, '超出外框');
  assert.match(api.elDivide(segs, 2, -1, 300, 2, O()), /只到 0/, '左邊沒有地方');
  assert.match(api.elDivide(segs, 2, 1, 60, 3, O()), /比角材的寬/, '每格比角材窄');
  assert.match(api.elDivide(segs, 2, 1, 916, 1, O()), /最少分 2 格/);
});

test('帶入冷氣包樑：線套上角材，裁出來的跟冷氣包樑那一頁正面骨架的料單一樣', () => {
  const cases = [{}, { rs: 1 }, { bw: 1220 }, { Hd: 700, rt: 340 }, { rl: 27 }, { L: 3600 }, { L: 3000, rl: 2000, rw: 900 }, { rl: 1673 }];
  for (const more of cases) {
    const p = { ...plain(api.AW_DEF), ...more }, pl = api.awPlan(p); assert.deepEqual(plain(pl.err), [], JSON.stringify(more));
    const w = plain(api.elFromWrap(pl, p)), got = new Map(lens(w.segs, w.o).map(q => [q.len, q.n])), want = new Map();
    for (const [len, n] of [[p.L, 2], [pl.studLen, pl.studs.length], [p.rw, pl.low ? 2 : 1]]) want.set(len, (want.get(len) || 0) + n);
    assert.deepEqual([...got].sort((a, b) => a[0] - b[0]), [...want].sort((a, b) => a[0] - b[0]), JSON.stringify(more));
    assert.deepEqual(w.o, { w: 27, stock: p.stock, edge: 'outer', joint: 'h' });
    const mem = plain(api.elMembers(w.segs, w.o)).filter(m => m.ax === 1).map(m => m.c - 13.5).sort((a, b) => a - b);
    assert.deepEqual(mem, plain(pl.studs).map(s => s.x), '每一支立柱的左邊都在同一個位置：' + JSON.stringify(more));
    assert.equal(api.elBill(w.segs, w.o).bad, 0);
  }
});

test('料單的字：一樣長的算在一起、長的排前面，比一支長的寫要接，講清楚這張圖怎麼算', () => {
  const text = api.elText(frame(3600, 600).concat([[444, 0, 444, 600], [902.5, 0, 902.5, 600], [444, 300, 902.5, 300]]), O());
  assert.deepEqual(text.split('\n'), ['立面骨架料單', '■ 角材（正面看到 27）', '・3,600 × 2 支（比一支長，要接）', '・546 × 4 支', '・431.5 × 1 支',
    '合計 9.8 m，約 5 支（一支 2,400，沒算鋸路和損耗）', '■ 這張圖怎麼算的', '・線的範圍 3,600 × 600（寬 × 高）',
    '・最外圈的線＝角材外緣，裡面的線是角材中心', '・轉角、交叉：長的通長；頂到別支中段的那支被夾住']);
  assert.equal(api.elText([], O()), '');
  assert.match(api.elText(frame(900, 900), O({ edge: 'center', joint: 'v', w: 33, stock: 3600 })), /正面看到 33[\s\S]*一支 3,600[\s\S]*・每條線都是角材中心\n・轉角、交叉：直的通長/);
  assert.equal(api.elN(1234.5), '1,234.5'); assert.equal(api.elN(580.96), '581'); assert.equal(api.elN(580.04), '580'); assert.equal(api.elN(0.5), '0.5');
});

test('存檔：沒存過用預設；壞掉的、不認得的設定、斜線和離譜的數字都不收；存了讀得回來', () => {
  assert.deepEqual(plain(fixture().api.elLoad()), { segs: [], o: { w: 27, stock: 2400, edge: 'outer', joint: 'long' } });
  assert.deepEqual(plain(fixture('{oops').api.elLoad()).segs, []);
  assert.deepEqual(plain(fixture('[1,2]').api.elLoad()).o, plain(api.EL_DEF));
  const dirty = plain(fixture({ v: 1, o: { w: '27', stock: 99999, edge: 'constructor', joint: 'h' }, segs: [[0, 0, 900, 0], [0, 0, 300, 300], [0, 0, 0, 1e9],
    'x', [1, 2, 3], [0, 0, 0, NaN], [900, 500, 900, 0], [100, 0, 500, 0]] }).api.elLoad());
  assert.deepEqual(dirty.o, { w: 27, stock: 2400, edge: 'outer', joint: 'h' });
  assert.deepEqual(dirty.segs, [[900, 0, 900, 500], [0, 0, 900, 0]], '斜線、太大、不是四個數字的丟掉；疊到的併起來');
  const c = fixture(), st = { segs: frame(1200, 600).concat([[444.5, 0, 444.5, 600]]), o: O({ w: 33, stock: 3600, edge: 'inner', joint: 'v' }) };
  c.api.save(st); assert.deepEqual(JSON.parse(c.store.get('gz-elev')).v, 1);
  assert.deepEqual(plain(c.api.elLoad()), plain(st));
});

test('大圖：跨過舊的 600 條界線，存檔及連續兩次重開都保留完整座標、順序與設定', () => {
  for (const n of [599, 600, 601, 667, api.EL_MAX]) {
    const original = { segs: Array.from({ length: n }, (_, i) => [i * 10, 0, i * 10, 6000]), o: O({ w: 5 }) };
    const c = fixture({ v: 1, ...original });
    for (let i = 0; i < 2; i++) {
      const st = c.api.elLoad();
      assert.deepEqual(plain(st), original);
      c.api.save(st);
      assert.deepEqual(JSON.parse(c.store.get('gz-elev')), { v: 1, ...original });
    }
  }
});

test('異常原檔不被覆寫，超量整批拒絕，空間不足時提示並可重試', () => {
  const tooMany = Array(api.EL_MAX + 1).fill([0, 0, 100, 0]);
  assert.match(api.elProblem(tooMany), /最多/);
  assert.match(api.elProblem([[0, 0, 100001, 0]]), /範圍/);
  for (const raw of ['{oops', { v: 2, segs: [] }, { segs: tooMany }, { segs: [...frame(100, 200), null] }, { segs: [], o: { w: -1 } }]) {
    const c = fixture(raw), before = c.store.get('gz-elev'), st = c.api.elLoad();
    assert.ok(st.issue);
    assert.equal(st.original, before);
    st.segs = frame(1000, 400); c.api.save(st);
    assert.equal(c.store.get('gz-elev'), before);
  }
  const c = fixture(), st = c.api.elLoad(), set = c.localStorage.setItem;
  c.localStorage.setItem = () => { throw Error('quota'); };
  c.api.save(st); assert.match(st.issue, /寫入失敗/);
  c.localStorage.setItem = set; c.api.save(st); assert.equal(st.issue, undefined);
  c.localStorage.getItem = () => { throw Error('denied'); };
  const blocked = c.api.elLoad(); assert.match(blocked.issue, /無法讀取/);
  blocked.segs = frame(100, 200); c.api.save(blocked);
  assert.deepEqual(JSON.parse(c.store.get('gz-elev')).segs, []);
});

test('這一頁接在手機版上：工具盒有入口、開著的時候底下的工具列和鍵盤不搶', () => {
  assert.match(script, /\['elev', '立面圖', elOpen\]/);
  assert.match(script, /if \(app\.classList\.contains\('pg-elev'\)\) return elKey\(e\);/);
  assert.match(script, /dock\.inert = sh \|\| pd \|\| ev;/);
  assert.equal(typeof api.IC.elev, 'string');
  assert.match(html, /#app\.pg-elev #elv\{display:flex\}/);
  assert.match(html, /#app\.pg-elev #toast\{z-index:38\}/);
});

test('等距排超出容量不改圖、不動歷史；復原與重做同步更新料單和存檔', () => {
  const c = fixture(), state = { ...c.api.elLoad(), U: [], R: [] };
  c.api.use(state);
  c.api.elCommit('畫框', frame(2400, 600), -1);
  const old = c.store.get('gz-elev');
  state.bill = c.api.elBill(state.segs, state.o);
  c.api.elCommit('等距排', Array(api.EL_MAX + 1).fill([0, 0, 10, 0]), 0);
  assert.equal(state.segs.length, 4); assert.equal(state.U.length, 1);
  assert.equal(state.bill.n, 4); assert.equal(c.store.get('gz-elev'), old);
  c.api.elHist(state.U, state.R, '復原'); assert.equal(state.bill, null);
  assert.equal(JSON.parse(c.store.get('gz-elev')).segs.length, 0);
  c.api.elHist(state.R, state.U, '重做'); assert.equal(c.store.get('gz-elev'), old);
});

function editor(stored) {
  const c = fixture(stored);
  const st = { ...c.api.elLoad(), U: [], R: [], sel: -1, pts: new Map(), v: { s: .2 } };
  c.api.use(st);
  c.openSheet = (title, body) => {
    const alert = { scrollIntoView() {} };
    c.sheet = { title, body, classList: { add() {} }, alert, querySelector: () => alert };
  };
  c.closeSheet = () => { c.sheet = null; }; c.toasts = []; c.pfname = () => '構作-平面-1.json'; c.toast = t => c.toasts.push(t); c.elOpen = () => {};
  c.keypad = (title, value, presets, ok) => ok(value);
  const click = (selector, elo) => c.sheet.onclick({ target: { closest: sel => sel === selector && { dataset: { elo } } } });
  return { ...c, st, opts: k => { c.api.elDo('opts'); click('[data-elo]', k); },
    confirm: () => click('[data-el-confirm]'), active: () => c.sheet };
}

test('立面畫線預設只畫一條，只有主動開連畫才連續畫，停畫後重開回到單次', () => {
  const { api, st } = editor({ segs: frame(2400, 600) });
  const stroke = x => {
    st.pts.set(1, {}); st.g = { k: 'draw', moved: true };
    st.live = { a: [x, 0], b: [x, 600] };
    api.elUp({ pointerId: 1, type: 'pointerup' });
  };
  api.elDo('draw'); stroke(400);
  assert.equal(st.segs.length, 5); assert.equal(st.draw, false); assert.match(st.msg, /單指可平移/);
  api.elDo('draw'); api.elDo('repeat'); stroke(800); stroke(1200);
  assert.equal(st.segs.length, 7); assert.equal(st.draw, true); assert.match(st.msg, /連畫中/);
  api.elDo('draw'); assert.equal(st.draw, false);
  api.elDo('draw'); stroke(1600); assert.equal(st.draw, false);
});

test('非空立面清空、重畫外框、帶入包樑須確認，重開後可找回上一份線和角材設定', () => {
  const original = { v: 1, segs: frame(3600, 900), o: O({ w: 38, joint: 'v' }) };
  for (const k of ['clear', 'rect', 'wrap']) {
    const { api, st, store, active, confirm, opts, closeSheet } = editor(original);
    const start = () => k === 'rect' ? api.elDo('rect') : opts(k);
    start(); assert.match(active().body, /data-el-confirm/); closeSheet();
    assert.equal(st.U.length, 0); assert.equal(store.has('gz-elev-prev'), false);
    assert.deepEqual(JSON.parse(store.get('gz-elev')), original);
    start(); confirm();
    assert.deepEqual(JSON.parse(store.get('gz-elev-prev')), original);
    const now = store.get('gz-elev');
    assert.notDeepEqual(JSON.parse(now).segs, original.segs);
    assert.equal(st.U.length, 1); assert.equal(st.draw, false);
    const reopened = editor(now);
    reopened.store.set('gz-elev-prev', store.get('gz-elev-prev'));
    reopened.opts('restore');
    if (k !== 'clear') {
      assert.match(reopened.active().body, /data-el-confirm/);
      reopened.confirm(); assert.equal(reopened.store.get('gz-elev-prev'), now);
    }
    assert.deepEqual(JSON.parse(reopened.store.get('gz-elev')), original);
  }
});

test('確認前另一個分頁存了新圖，清空及後續編輯都不會覆寫新圖或備份', () => {
  const { api, st, store, opts, active, confirm } = editor({ segs: frame(1200, 300) });
  const recent = JSON.stringify({ v: 1, segs: frame(2400, 600), o: O() });
  opts('clear'); store.set('gz-elev', recent); confirm();
  assert.match(active().alert.textContent, /另一個分頁/);
  assert.equal(st.U.length, 0); assert.equal(store.get('gz-elev'), recent);
  api.elCommit('移動一條線', frame(900, 300), -1);
  assert.match(st.issue, /另一個分頁/); assert.equal(store.get('gz-elev'), recent);
  assert.equal(store.has('gz-elev-prev'), false);
});

test('清空失敗保留圖和原備份，成功清空後新畫外框不洗掉備份，損壞的備份不提供找回', () => {
  const original = { v: 1, segs: frame(900, 900), o: O() };
  const { api, st, store, localStorage, opts, active, confirm } = editor(original);
  store.set('gz-elev-prev', '{oops');
  api.elDo('opts'); assert.doesNotMatch(active().body, /data-elo="restore"/);
  const set = localStorage.setItem;
  for (const key of ['gz-elev-prev', 'gz-elev']) {
    localStorage.setItem = (k, value) => { if (k === key) throw Error('quota'); set(k, value); };
    opts('clear'); confirm();
    assert.match(active().alert.textContent, /未變更/);
    assert.equal(st.U.length, 0); assert.deepEqual(plain(st.segs), original.segs);
    assert.deepEqual(JSON.parse(store.get('gz-elev')), original); assert.equal(store.get('gz-elev-prev'), '{oops');
  }
  localStorage.setItem = set;
  opts('clear'); confirm(); assert.deepEqual(plain(st.segs), []);
  api.elDo('rect'); assert.deepEqual(plain(st.segs), frame(2400, 600));
  assert.deepEqual(JSON.parse(store.get('gz-elev-prev')), original);
});

function camera(segs, o = O()) {
  const el = { o, bill: api.elBill(segs, o) }, box = api.elBox(segs);
  const { elFit, elZoom, use } = fixture().api;
  use(el);
  const fit = (w, h, force) => elFit(box, w, h, force);
  fit(390, 540);
  return { el, fit, elZoom };
}

test('看全部：依角材實際外緣留白，單條線不多算兩端', () => {
  for (const [edge, width] of [['inner', 478], ['center', 389], ['outer', 300]]) {
    const o = O({ edge, w: 89 }), { el } = camera(frame(300, 300), o);
    assert.equal(el.v.s, (390 - 128) / width);
    assert.ok(Math.abs(el.v.ox - (width - 300) / 2 * el.v.s - 64) < 1e-8);
    assert.equal(camera([[0, 0, 300, 0]], o).el.v.s, (390 - 128) / 300);
  }
});

test('看全部：手機旋轉後大框四邊仍可見，第一次滾輪或雙指縮放不會跳回 .02', () => {
  const p = { x: 100, y: 80 };
  for (const [w, h] of [[20000, 6000], [6000, 20000]]) {
    const { el, fit, elZoom } = camera(frame(w, h));
    for (const [cw, ch] of [[390, 540], [320, 400], [640, 96]]) {
      fit(cw, ch);
      const { s, ox, oy } = el.v;
      assert.ok(s > 0 && ox > 0 && ox + w * s < cw && oy - h * s > 0 && oy < ch);
    }
    const { s, ox, oy } = el.v;
    elZoom(el.v, .9, p);
    assert.equal(el.v.s, s);
    elZoom(el.v, 1.1, p, { x: 112, y: 91 });
    assert.equal(el.v.s, s * 1.1);
    assert.ok(Math.abs(el.v.ox + (p.x - ox) * 1.1 - 112) < 1e-8 && Math.abs(el.v.oy + (p.y - oy) * 1.1 - 91) < 1e-8);
  }
  const { el, elZoom, fit } = camera(frame(2400, 600));
  assert.equal(el.v.s, (390 - 128) / 2400);
  elZoom(el.v, .01, p);
  assert.equal(el.v.s, .02);
  fit(390, 540, true);
  assert.equal(el.v.s, (390 - 128) / 2400);
});

const drawing = (w, more) => ({ v: 1, segs: frame(w, 600), o: O(more) });
test('存成檔案再讀進來：線和角材設定一樣；舊版匯出的原始資料和平面檔裡附的立面圖也讀得到', () => {
  const from = editor(drawing(3600, { w: 38, joint: 'v' })); from.api.elDo('opts');
  assert.match(from.active().body, /存成檔案.*從檔案讀進來.*貼上文字讀進來/s);
  const sent = JSON.parse(from.api.elFile(from.st)); assert.equal(sent.kind, 'elev'); assert.deepEqual(sent.elev, drawing(3600, { w: 38, joint: 'v' }));
  for (const file of [sent, sent.elev, { app: 'gouzuo', kind: 'plan', v: 1, plan: {}, elev: sent.elev }]) {
    const empty = editor(); empty.api.elImport(JSON.stringify(file));
    assert.deepEqual(JSON.parse(empty.store.get('gz-elev')), sent.elev, '空白圖直接讀進來');
    const busy = editor(drawing(1200)); busy.api.elImport(JSON.stringify(file));
    assert.deepEqual(JSON.parse(busy.store.get('gz-elev')), drawing(1200), '有圖先問'); busy.confirm();
    assert.deepEqual(JSON.parse(busy.store.get('gz-elev')), sent.elev); assert.deepEqual(JSON.parse(busy.store.get('gz-elev-prev')), drawing(1200));
  }
});

test('讀不懂、太新、空的、壞掉一條線或沒有立面圖的檔案都不讀，原圖不動', () => {
  const bad = [['{oops', /不是立面圖/], [{ app: 'gouzuo', kind: 'plan', v: 1, plan: {} }, /沒有立面圖/], [{ app: 'gouzuo', kind: 'elev', v: 2 }, /比較新/],
    [{ v: 1, segs: [] }, /空的/], [{ v: 1, segs: [...frame(900, 600), [0, 0, 5, 9]] }, /部分線段異常/], [{ rooms: [] }, /不是立面圖/]];
  for (const [file, why] of bad) {
    const c = editor(drawing(1200)); let said = '';
    c.api.elImport(typeof file === 'string' ? file : JSON.stringify(file), t => { said = t; });
    assert.match(said, why); assert.equal(c.st.U.length, 0); assert.deepEqual(JSON.parse(c.store.get('gz-elev')), drawing(1200));
  }
});

test('別的分頁存了新圖：這裡沒有未存的改動就直接更新，接著畫不會蓋掉對方', () => {
  const c = editor(drawing(1200)); c.sheet = { style: {} };
  c.api.elCommit('畫線', frame(1500, 600), -1); assert.equal(c.st.U.length, 1);
  c.store.set('gz-elev', JSON.stringify(drawing(2400, { w: 38 }))); c.api.elSync();
  assert.deepEqual(plain(c.st.segs), frame(2400, 600)); assert.equal(c.st.o.w, 38); assert.equal(c.st.U.length, 0, '舊的復原不可蓋回去');
  c.api.elCommit('畫線', frame(3000, 600), -1);
  assert.equal(c.st.issue, undefined); assert.deepEqual(JSON.parse(c.store.get('gz-elev')).segs, frame(3000, 600));
});

test('兩個分頁都改過：不自動蓋，選哪一份都把另一份留在「找回上一張圖」', () => {
  for (const mine of [true, false]) {
    const c = editor(drawing(1200)); c.sheet = { style: {} };
    c.store.set('gz-elev', JSON.stringify(drawing(2400))); c.api.elCommit('畫線', frame(3000, 600), -1);
    assert.match(c.st.issue, /另一個分頁/); assert.ok(c.st.clash); assert.deepEqual(JSON.parse(c.store.get('gz-elev')), drawing(2400));
    c.api.elSync(); assert.deepEqual(plain(c.st.segs), frame(3000, 600), '有未存的改動，不自動換掉');
    c.store.set('gz-elev', JSON.stringify(drawing(2700))); c.api.elSettle(mine);
    assert.match(c.toasts.at(-1), /又存了一次/); assert.deepEqual(JSON.parse(c.store.get('gz-elev')), drawing(2700));
    c.api.elSettle(mine);
    assert.equal(c.st.issue, undefined); assert.equal(c.st.clash, undefined);
    assert.deepEqual(plain(c.st.segs), frame(mine ? 3000 : 2700, 600));
    assert.deepEqual(JSON.parse(c.store.get('gz-elev')).segs, frame(mine ? 3000 : 2700, 600));
    assert.deepEqual(JSON.parse(c.store.get('gz-elev-prev')).segs, frame(mine ? 2700 : 3000, 600));
    c.api.elCommit('畫線', frame(900, 600), -1); assert.equal(c.st.issue, undefined, '選完可以繼續存');
  }
});

test('對方那份損壞或是較新版本：照原檔保護，不給一鍵蓋掉；備份寫不進去時兩份都不動', () => {
  for (const raw of ['{oops', JSON.stringify({ v: 2, segs: [] })]) {
    const c = editor(drawing(1200)); c.sheet = { style: {} }; c.store.set('gz-elev', raw); c.api.elSync();
    assert.deepEqual(plain(c.st.segs), frame(1200, 600));
    c.api.elCommit('畫線', frame(3000, 600), -1);
    assert.equal(c.st.clash, undefined); assert.equal(c.st.original, raw); assert.match(c.st.issue, /已保留原檔/); assert.equal(c.store.get('gz-elev'), raw);
  }
  const c = editor(drawing(1200)), set = c.localStorage.setItem, theirs = JSON.stringify(drawing(2400));
  c.store.set('gz-elev', theirs); c.api.elCommit('畫線', frame(3000, 600), -1);
  c.localStorage.setItem = () => { throw Error('quota'); };
  for (const mine of [true, false]) { c.api.elSettle(mine); assert.match(c.toasts.at(-1), /兩份都沒動/); assert.equal(c.store.get('gz-elev'), theirs); assert.deepEqual(plain(c.st.segs), frame(3000, 600)); }
  c.localStorage.setItem = set;
});
