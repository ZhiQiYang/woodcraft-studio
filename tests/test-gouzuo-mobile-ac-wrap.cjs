'use strict';
// 冷氣包樑：木作只看圖面的完成面，和冷氣師傅畫在牆上的框。
// 框投到完成面就是洞口；洞口左右各一支立柱、上下各一支橫角材，正上方那一格嵌木心板。
// 立柱的位置有根據：先定冷氣那一格（洞口兩邊立柱＋木心板），再照板寬排接縫和板中間，只補冷氣那一格沒托到的地方。
// 角材看受力擺：正面那一片 33 朝前後、底面那一片 33 朝上下；貼天花、貼牆的兩支因此都是 33 貼 RC。
// 這裡跑的是出貨的排骨架、料單、畫圖與開頁程式；只有抽屜、鍵盤、提示與儲存是替身。
const { section } = require('./gouzuo-mobile-source.cjs');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const shipped = section('/* ---------- 冷氣包樑 ----------', '/* ---------- 冷氣包樑結束 ---------- */');
const plain = value => JSON.parse(JSON.stringify(value));
// 測試用的固定樣本（洞在中間，上下都有橫角材）；App 的預設值另外測。
const DEF = { L: 2400, D: 700, Hd: 700, rw: 700, rh: 80, rl: 600, rt: 340, bw: 915, rs: 0, stock: 2400 };
const APP_DEF = { ...DEF, Hd: 640, rt: 527 };

function fixture(stored) {
  const store = new Map(stored === undefined ? [] : [['gz-acwrap', typeof stored === 'string' ? stored : JSON.stringify(stored)]]);
  const c = vm.createContext({ console, events: [], store });
  c.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => { store.set(k, String(v)); } };
  c.keypad = (title, init, presets, onOK, onCancel, ext) => { c.dialog = { title, init, presets, onOK, onCancel, ext }; };
  c.openSheet = (title, body) => { c.drawer = { title, body }; c.sheet.className = ''; };
  c.sb = { scrollTop: 0 };
  c.sheet = { className: '', onclick: null, querySelector: () => c.sb };
  c.toast = message => c.events.push(message);
  c.navigator = { clipboard: { writeText: text => { c.copied = text; return { then: ok => ok() }; } } };
  vm.runInContext(`const NF = new Intl.NumberFormat('en-US'), fmt = n => NF.format(Math.round(n));
    const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    ${shipped}
    globalThis.api = { awPlan, awText, awFront, awSide, awLoad, awSave, awOpen, awGrid, awSticks, AW_DEF, AW_F };`, c);
  return c;
}
const plan = more => plain(fixture().api.awPlan({ ...DEF, ...more }));
const click = (c, hit) => c.sheet.onclick({ target: { closest: selector => hit[selector] || null } });

test('預設那一組：洞口兩邊各一支立柱、上下各一支橫角材，木心板就是洞口正上方那一格', () => {
  const pl = plan();
  assert.deepEqual(pl.err, []);
  assert.deepEqual(pl.studs.filter(s => s.edge).map(s => s.x), [573, 1300], '立柱內側貼著洞的左右邊');
  assert.equal(pl.xl + pl.b, DEF.rl); assert.equal(pl.xr, DEF.rl + DEF.rw);
  assert.equal(pl.coreH, 340 - 27 - 27, '木心板從上角材底到洞上橫角材頂');
  assert.equal(pl.hb, 420); assert.equal(pl.low, true);
  assert.deepEqual(pl.studs.map(s => s.x), [0, 444, 573, 1300, 1359, 1817, 2274, 2373]);
  assert.deepEqual(pl.cuts, [{ name: '上角材（貼天花）', len: 2400, n: 1 }, { name: '下角材', len: 2400, n: 1 }, { name: '貼牆角材', len: 2400, n: 1 },
    { name: '立柱', len: 640, n: 8 }, { name: '洞口橫角材', len: 700, n: 2 },
    { name: '底面角材（牆到前面骨架）', len: 634, n: 7 }]);
  assert.equal(pl.total, 2400 * 3 + 640 * 8 + 700 * 2 + 634 * 7);
  assert.equal(pl.sticks, 9); assert.equal(pl.sheets, 3, '正面、底面各三片，一片 1,830 長的板裁得出兩片');
});

test('角材看受力擺：正面那一片 33 朝前後、正面看到 27；底面那一片 33 朝上下；貼天花、貼牆的兩支都是 33 貼 RC', () => {
  const pl = plan();
  assert.equal(pl.a, 33); assert.equal(pl.b, 27);
  assert.equal(pl.studLen, 700 - 6 - 27 - 27, '上、下角材在正面看各佔 27');
  assert.equal(pl.railY, 700 - 6 - 27);
  assert.equal(pl.jl, 700 - 6 - 33 - 27, '底面角材從貼牆那支（27 厚）接到正面那一片的背面（33 深）');
  const c = fixture(), side = c.api.awSide(c.api.awPlan(DEF)), front = c.api.awFront(c.api.awPlan(DEF));
  assert.match(side, /<rect x="661" y="0" width="33" height="27" class="st"\/>/, '上角材：33 那一面貼天花');
  assert.match(side, /<rect x="661" y="27" width="33" height="640" class="st bk"\/>/, '立柱：33 朝前後');
  assert.match(side, /<rect x="661" y="667" width="33" height="27" class="st"\/>/, '轉角那支下角材兩面共用：照慣例跟正面，33 朝前後');
  assert.match(side, /<rect x="661" y="313" width="33" height="27" class="st ed"\/><rect x="661" y="420" width="33" height="27" class="st ed"\/>/, '洞口橫角材也是 33 深');
  assert.match(side, /<rect x="0" y="661" width="27" height="33" class="st"\/>/, '貼牆角材：33 那一面貼牆');
  assert.match(side, /<rect x="27" y="661" width="634" height="33" class="st"\/>/, '底面角材：33 朝上下，跟貼牆那支上下都齊');
  assert.match(front, /<rect x="0" y="0" width="2400" height="27" class="st"\/><rect x="0" y="667" width="2400" height="27" class="st"\/>/);
  assert.match(front, /<rect x="573" y="27" width="27" height="640" class="st ed"\/>/, '正面看立柱是 27 那一面');
  assert.doesNotMatch(front + side, /width="27" height="6\d\d" class="st bk"/, '沒有哪一支立柱是扁的那一面朝前');
});

test('封板的面一定貼著骨架：每一支角材、木心板都貼到正面的板或底面的板，中間沒有空隙', () => {
  const c = fixture();
  for (const more of [{}, { D: 66 }, { D: 300, Hd: 400, rt: 200 }, { D: 696, Hd: 711, rl: 595, rt: 340, rh: 78 }, { Hd: 1400, rw: 900 }, { rt: 500, rh: 167 }, { L: 3600, D: 1300 }]) {
    const p = { ...DEF, ...more }, pl = c.api.awPlan(p); assert.deepEqual(plain(pl.err), [], JSON.stringify(more));
    const rects = [...c.api.awSide(pl).matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([-\d.]+)" height="([-\d.]+)" class="(st[^"]*|co)"\/>/g)]
      .map(m => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4], k: m[5] }));
    assert(rects.length >= 6, JSON.stringify(more));
    const face = p.D - 6, under = p.Hd - 6;
    for (const r of rects) {
      assert(r.x >= 0 && r.y >= 0 && r.x + r.w <= face && r.y + r.h <= under, `${JSON.stringify(more)} 超出板的背面 ${JSON.stringify(r)}`);
      assert(r.x + r.w === face || r.y + r.h === under, `${JSON.stringify(more)} 沒貼到板 ${JSON.stringify(r)}`);
    }
    assert(rects.some(r => r.y === 0 && r.x + r.w === face && r.w === 33), '上角材 33 貼天花');
    assert(rects.some(r => r.x === 0 && r.y + r.h === under && r.h === 33), '貼牆角材 33 貼牆');
  }
});

// 檢查用：把立柱和冷氣那一格當成「托得到板的範圍」，回傳合併後的區段
const cover = (pl, list, bay) => { const iv = list.map(s => [s.x, s.x + 27]).concat(bay ? [[pl.xl, pl.xr + 27]] : []).sort((m, n) => m[0] - n[0]), out = [];
  for (const v of iv) { if (out.length && v[0] <= out.at(-1)[1]) out.at(-1)[1] = Math.max(out.at(-1)[1], v[1]); else out.push([...v]); } return out; };

test('立柱有根據：先定冷氣那一格，再照板寬看哪裡沒托到，只補那些位置', () => {
  const pl = plan({ Hd: 640, rt: 527 });
  assert.deepEqual(pl.studs.map(s => [s.x, s.why]), [[0, '端'], [444, '板中間'], [573, '洞邊'], [1300, '洞邊'], [1359, '板中間'], [1817, '接縫'], [2274, '板中間'], [2373, '端']]);
  assert.deepEqual(pl.joints, [{ x: 915, on: '木心板' }, { x: 1830, on: '補的立柱' }], '915 那條接縫落在木心板上，不補立柱；1,830 那條後面補一支');
  assert.deepEqual(pl.widths, [915, 915, 570]);
  assert.deepEqual(pl.joists.map(s => [s.x, s.why]), [[0, '端'], [444, '板中間'], [902, '接縫'], [1359, '板中間'], [1817, '接縫'], [2274, '板中間'], [2373, '端']],
    '底面沒有冷氣那一格：每條接縫、每片中間都要一支');
});

test('從右邊開始封：整段左右翻過來排，接縫和補的立柱跟著換位置', () => {
  const pl = plan({ rs: 1 });
  assert.deepEqual(pl.widths, [570, 915, 915]); assert.deepEqual(pl.joints.map(j => j.x), [570, 1485]);
  assert.deepEqual(pl.studs.filter(s => s.edge).map(s => s.x), [573, 1300], '冷氣那一格不會動');
  assert.deepEqual(pl.studs.map(s => s.x), [0, 99, 546, 573, 1300, 1471, 1929, 2373]);
  assert.equal(pl.studs.find(s => s.x === 546).why, '接縫', '570 那條接縫差 3 壓不到洞邊立柱，在旁邊貼一支');
  const left = plan(), mirror = left.studs.map(s => 2400 - 27 - s.x).reverse();
  assert.deepEqual(plan({ rs: 1, rl: 2400 - 600 - 700 }).studs.map(s => s.x), mirror, '左右對調的框從右邊封，就是原本那一組的鏡像');
});

test('接縫剛好落在原本的立柱上就不補；板中間離原本的角材不到半片板寬也不補', () => {
  let pl = plan({ rl: 929 });
  assert.deepEqual(pl.joints[0], { x: 915, on: '原本的立柱' }); assert.deepEqual(pl.studs.map(s => s.x), [0, 444, 902, 1629, 1817, 2274, 2373]);
  pl = plan({ rw: 300 });
  assert.deepEqual(pl.joints[0], { x: 915, on: '原本的立柱' }, '洞右邊那支立柱在 900～927，915 壓得到');
  pl = plan({ bw: 1220 });
  assert.deepEqual(pl.studs.map(s => [s.x, s.why]), [[0, '端'], [573, '洞邊'], [1300, '洞邊'], [1817, '板中間'], [2373, '端']], '4×8 板：第一片的中間和接縫都落在冷氣那一格');
  assert.deepEqual(pl.joints, [{ x: 1220, on: '木心板' }]); assert.equal(pl.long, 2440);
  pl = plan({ L: 900, rl: 100, rw: 500 });
  assert.deepEqual(pl.studs.map(s => s.x), [0, 73, 600, 873], '一片板就封完：只有兩端和洞邊'); assert.deepEqual(pl.joints, []); assert.deepEqual(pl.widths, [900]);
});

test('不管怎麼排：每條接縫兩邊的板都壓得到、沒有哪一段空超過半片板寬、洞口那一格裡沒有別的立柱', () => {
  for (const bw of [915, 1220, 600]) for (const rs of [0, 1]) for (const rl of [27, 54, 200, 430, 600, 888, 900, 915, 1000, 1160]) for (const L of [1800, 1830, 1860, 2400, 2745, 3050, 3660])
    for (const rw of [300, 315, 640, 700, 1100]) {
    const tag = `${bw}/${rs}/${rl}/${L}/${rw}`, pl = plan({ bw, rs, rl, L, rw }), gr = L - rl - rw; if (pl.err.length) { assert(gr !== 27 && gr < 54, `${tag}: ${pl.err}`); continue; }
    const xs = pl.studs.map(s => s.x);
    assert.deepEqual(xs, [...xs].sort((m, n) => m - n), tag); assert.equal(new Set(xs).size, xs.length, tag);
    assert.equal(xs[0], 0, tag); assert.equal(xs.at(-1), L - 27, tag);
    for (let i = 1; i < xs.length; i++) { assert(xs[i] - xs[i - 1] >= 27, `${tag} 立柱重疊 ${xs}`); if (xs[i - 1] === pl.xl) assert.equal(xs[i], pl.xr, `${tag} 洞口那一格裡多了立柱`); }
    assert.equal(pl.widths.reduce((m, n) => m + n, 0), L, tag); assert(pl.widths.every(w => w > 0 && w <= bw), tag);
    assert.deepEqual(pl.joints.map(j => j.x), Array.from({ length: Math.ceil(L / bw) - 1 }, (_, i) => rs ? L - (Math.ceil(L / bw) - 1 - i) * bw : (i + 1) * bw), tag);
    for (const [name, list, bay] of [['正面', pl.studs, true], ['底面', pl.joists, false]]) { const cv = cover(pl, list, bay);
      for (const j of pl.joints) for (const at of [j.x - 8, Math.min(j.x + 8, L)])   // 接縫兩邊的板，各自離板邊 8 的地方都有角材壓著
        assert(cv.some(v => v[0] <= at && v[1] >= at), `${tag} ${name}接縫 ${j.x} 後面沒有角材 ${JSON.stringify(cv)}`);
      for (let i = 1; i < cv.length; i++) assert(cv[i][0] - cv[i - 1][1] <= bw / 2, `${tag} ${name} ${cv[i - 1][1]}～${cv[i][0]} 空太大`);
      assert.equal(cv[0][0], 0, tag); assert.equal(cv.at(-1)[1], L, tag); }
    assert.equal(pl.crip, undefined, tag); assert(!pl.cuts.some(q => /短立柱/.test(q.name)), tag);
  }
});

test('框剛好離端 27：端柱就當洞邊的立柱，不多放一支', () => {
  let pl = plan({ rl: 27 });
  assert.deepEqual(pl.err, []); assert.equal(pl.studs[0].x, 0); assert.equal(pl.studs[0].edge, true); assert.equal(pl.studs[1].x, 727);
  pl = plan({ rl: 2400 - 27 - 700 });
  assert.deepEqual(pl.err, []); assert.equal(pl.studs.at(-1).x, 2373); assert.equal(pl.studs.at(-1).edge, true);
  assert.equal(pl.studs.at(-2).x, 2373 - 727);
});

test('排不出來的時候講原因，不硬排', () => {
  const why = more => plan(more).err.join(' ');
  assert.match(why({ rl: 10 }), /左邊離左端 10，放不下立柱/);
  assert.match(why({ rl: 50 }), /剛好 27.*54 以上/);
  assert.match(why({ rl: 1690 }), /右邊離右端 10，放不下立柱/);
  assert.match(why({ rl: 1800 }), /超出這一段的右端 100/);
  assert.match(why({ rt: 54 }), /上緣離天花 54，太近.*共 54/);
  assert.deepEqual(plan({ rt: 55 }).err, []);
  assert.match(why({ rt: 600, rh: 80 }), /下緣離天花 680，比下角材（667）還低/);
  assert.match(why({ rt: 570, rh: 80 }), /只剩 17，放不下一支橫角材/);
  assert.deepEqual(plan({ rt: 560, rh: 80 }).err, [], '剛好留 27 就放得下');
  assert.match(why({ D: 65 }), /太淺.*至少要 66/);
  assert.match(why({ Hd: 60, rt: 55, rh: 5 }), /至少要 61/);
  const bad = plan({ rl: 10 });
  assert.equal(bad.studs, undefined, '有錯就不排骨架');
});

test('洞底剛好貼著下角材：不另外加洞下橫角材', () => {
  const pl = plan({ rt: 500, rh: 167 });
  assert.deepEqual(pl.err, []); assert.equal(pl.low, false);
  assert.deepEqual(pl.cuts.find(q => q.name === '洞口橫角材'), { name: '洞口橫角材', len: 700, n: 1 });
  assert.match(fixture().api.awText(fixture().api.awPlan({ ...DEF, rt: 500, rh: 167 })), /洞的下緣就是下角材/);
});

test('冷氣那一格（兩支洞邊立柱中間）裡面一支都不補：洞下面再高、接縫落在裡面也一樣', () => {
  const c = fixture();
  for (const more of [{}, { rw: 900 }, { Hd: 1400, rw: 900 }, { Hd: 1800, rt: 400, L: 3000, rl: 300, rw: 2000 }, { bw: 1220, Hd: 1400 }, { rs: 1, Hd: 1400, rw: 1100 }]) {
    const pl = c.api.awPlan({ ...DEF, ...more }), tag = JSON.stringify(more); assert.deepEqual(plain(pl.err), [], tag);
    assert(pl.studs.every(s => s.x <= pl.xl || s.x >= pl.xr), `${tag} 洞邊立柱中間多了立柱`);
    assert.deepEqual(plain(pl.cuts.map(q => q.name)), ['上角材（貼天花）', '下角材', '貼牆角材', '立柱', '洞口橫角材', '底面角材（牆到前面骨架）'], tag);
    const inside = [...c.api.awFront(pl).matchAll(/<rect x="([-\d.]+)" y="[-\d.]+" width="27" height="[-\d.]+" class="st"\/>/g)].map(m => +m[1]).filter(x => x > pl.xl && x < pl.xr);
    assert.deepEqual(inside, [], `${tag} 圖上洞口那一格裡畫了直的角材`);
    assert.doesNotMatch(c.api.awText(pl), /短立柱/, tag);
  }
});

test('提醒：木心板太矮、哪一面比板的長邊還長；幾片板照裁出來的片數算', () => {
  assert.match(plan({ rt: 120 }).warn.join(), /木心板只有 66 高/);
  assert.deepEqual(plan().warn, []);
  assert.match(plan({ Hd: 1900 }).warn.join(), /^正面比板的長邊（1,830）還長，那個方向也要接/);
  assert.match(plan({ D: 1900 }).warn.join(), /^底面比板的長邊（1,830）還長/);
  assert.deepEqual(plan({ Hd: 1900, bw: 1220 }).warn, [], '4×8 板長 2,440，夠');
  const long = plan({ L: 3600 });
  assert.deepEqual(long.warn, [], '這一段再長也只是多封幾片'); assert.deepEqual(long.widths, [915, 915, 915, 855]);
  assert.equal(long.sheets, 4, '正面四片 700、底面四片 694；一片 1,830 長的板裁得出兩片');
  assert.equal(plan({ Hd: 400, rt: 200, D: 300 }).sheets, 2, '正面三片 400、底面三片 294：一片板裁 400×3＋294×2，另一片裁剩下的 294');
  const c = fixture(), text = c.api.awText(c.api.awPlan({ ...DEF, L: 3600 }));
  assert.match(text, /上角材（貼天花） 3,600 × 1 支（比一支長，要接）/);
  assert.match(text, /・正面 4 片，由左到右寬 915、915、915、855，都裁成 700 高/); assert.match(text, /・底面 4 片，由左到右寬 915、915、915、855，都裁成 694/);
});

test('算幾支角材；照板寬排支撐位置', () => {
  const { awSticks, awGrid } = fixture().api;
  assert.equal(awSticks([{ len: 1200, n: 4 }], 2400), 2);
  assert.equal(awSticks([{ len: 1300, n: 4 }], 2400), 4);
  assert.equal(awSticks([{ len: 3600, n: 2 }], 2400), 3, '3,600 切成 2,400＋1,200，兩段 1,200 併一支');
  assert.equal(awSticks([{ len: 628, n: 7 }], 2400), 3);
  assert.equal(awSticks([{ len: 20000, n: 4000 }], 900), 89000, '每支用 22 整支，剩餘的 200 四段共用一支');
  assert.deepEqual(plain(awGrid(2400, 915, 27, null)), [{ c: 457.5, joint: false, x: 444 }, { c: 915, joint: true, x: 902 }, { c: 1372.5, joint: false, x: 1359 },
    { c: 1830, joint: true, x: 1817 }, { c: 2287.5, joint: false, x: 2274 }]);
  assert.deepEqual(plain(awGrid(1830, 915, 27, null)).map(g => g.x), [444, 902, 1359], '剛好兩片：尾端就是端柱，不再多一條接縫');
  assert.deepEqual(plain(awGrid(2400, 915, 27, { a: 573, b: 1300 })), [{ c: 457.5, joint: false, x: 444 }, { c: 915, joint: true, in: true }, { c: 1372.5, joint: false, x: 1359 },
    { c: 1830, joint: true, x: 1817 }, { c: 2287.5, joint: false, x: 2274 }]);
  assert.deepEqual(plain(awGrid(2400, 915, 27, { a: 1803, b: 2100 })).find(g => g.c === 1830), { c: 1830, joint: true, on: true }, '接縫在洞的左邊緣：左片整支壓在洞邊立柱上，右片壓木心板');
  assert.deepEqual(plain(awGrid(2400, 915, 27, { a: 1826, b: 2100 })).find(g => g.c === 1830), { c: 1830, joint: true, x: 1799 }, '左片只壓得到 4：在洞邊立柱外側貼一支');
  assert.deepEqual(plain(awGrid(2400, 915, 27, { a: 1500, b: 1808 })).find(g => g.c === 1830), { c: 1830, joint: true, x: 1835 }, '右片只壓得到 5：在另一邊貼一支');
  assert(plain(awGrid(2400, 915, 27, { a: 573, b: 1300 })).every(g => g.x == null || g.x + 27 <= 573 || g.x >= 1327), '補的角材不會跑進冷氣那一格');
});

test('料單文字：材料、尺寸、怎麼擺、位置都在，數字跟排出來的一樣', () => {
  const c = fixture(), text = c.api.awText(c.api.awPlan(DEF));
  for (const line of ['■ 冷氣包樑', '這一段長 2,400；完成面凸出牆 700、離天花 700', '冷氣師傅的框：寬 700 × 高 80，左邊離左端 600、上緣離天花 340',
    '■ 角材 33×27', '・上角材（貼天花） 2,400 × 1 支', '・下角材 2,400 × 1 支', '・貼牆角材 2,400 × 1 支', '・立柱 640 × 8 支', '・洞口橫角材 700 × 2 支',
    '・底面角材（牆到前面骨架） 634 × 7 支', '合計 18.2 m，約 9 支（一支 2,400，沒算鋸路和損耗）', '■ 角材怎麼擺',
    '・正面那一片：每一支都是 33 朝前後（頂正面來的力），正面看到 27。上角材就是 33 那一面貼天花',
    '・底面那一片：每一支都是 33 朝上下，從下面看到 27。貼牆那支就是 33 那一面貼牆', '・轉角那支下角材兩面共用，照慣例跟正面擺（對底面是扁的）', '■ 木心板 厚 17',
    '・700 × 286 × 1 片（洞口正上方，嵌在兩支立柱中間，正面跟立柱齊）', '■ 矽酸鈣板 厚 6（一片 915 × 1,830，從左邊開始封）',
    '・正面 3 片，由左到右寬 915、915、570，都裁成 700 高', '・正面開洞 700 × 80（洞左邊離左端 600、洞上緣離天花 340）',
    '・底面 3 片，由左到右寬 915、915、570，都裁成 694', '約 3 片', '■ 立柱為什麼在那裡',
    '・先定冷氣那一格：洞口兩邊各一支立柱，中間木心板。這一格自己就托得住板', '・再看板：每 915 一條接縫，後面要有角材；每片中間再一支，一片至少三支托著',
    '・冷氣那一格（兩支洞邊立柱中間）裡面一支都不補；只補它外面沒托到的位置',
    '・立柱 8 支，左邊離左端：0（端）、444（板中間）、573（洞邊）、1,300（洞邊）、1,359（板中間）、1,817（接縫）、2,274（板中間）、2,373（端）',
    '・板的接縫離左端：915（落在木心板）、1,830（落在補的立柱）', '・洞上橫角材：底面離天花 340', '・洞下橫角材：頂面離天花 420',
    '・下角材頂面離天花 667；貼牆角材頂面離天花 661', '・底面角材 7 支，左邊離左端：0（端）、444（板中間）、902（接縫）、1,359（板中間）、1,817（接縫）、2,274（板中間）、2,373（端）']) assert(text.split('\n').includes(line), line);
  assert.doesNotMatch(text, /NaN|undefined/);
  const right = c.api.awText(c.api.awPlan({ ...DEF, rs: 1, bw: 1220 }));
  assert.match(right, /■ 矽酸鈣板 厚 6（一片 1,220 × 2,440，從右邊開始封）/); assert.match(right, /・正面 2 片，由左到右寬 1,180、1,220/);
  assert.match(c.api.awText(c.api.awPlan({ ...DEF, L: 900, rl: 100, rw: 500 })), /・一片板就封完，沒有接縫/);
});

test('兩張圖：每一支料都畫到，洞和木心板的位置對，沒有壞掉的數字', () => {
  const c = fixture(), pl = c.api.awPlan(DEF), front = c.api.awFront(pl), side = c.api.awSide(pl);
  for (const svg of [front, side]) { assert.match(svg, /^<svg viewBox="[-\d. ]+"( style="max-width:\d+px")? role="img"/); assert.doesNotMatch(svg, /NaN|undefined|Infinity/); }
  assert.equal((front.match(/class="st( ed)?"/g) || []).length, 2 + 8 + 2, '上下角材、八支立柱、洞口上下橫角材');
  assert.equal((front.match(/class="st ed"/g) || []).length, 4, '洞口四邊');
  assert.match(front, /<rect x="600" y="340" width="700" height="80" class="ho"\/>/);
  assert.match(front, /<rect x="600" y="27" width="700" height="286" class="co"\/>/);
  assert.match(front, />木心板</);
  // 字不能被接縫線壓到：放在洞口這一格裡最寬的那一段中間；每一段都放不下就不寫
  const label = (more, word) => { const p2 = c.api.awPlan({ ...DEF, ...more }), m = c.api.awFront(p2).match(new RegExp(`<text x="([\\d.]+)"[^>]*>${word}</text>`)); return { x: m ? +m[1] : null, joints: plain(p2.joints).map(j => j.x) }; };
  assert.deepEqual(label({}, '木心板'), { x: 1107.5, joints: [915, 1830] }, '915 的接縫把這一格切成 315 和 385：字放在 385 那一段中間');
  assert.equal(label({ rs: 1 }, '木心板').x, 950, '從右邊封，接縫不在這一格裡：字在正中間');
  assert.equal(label({ rl: 665, rw: 500 }, '木心板').x, null, '接縫把這一格切成 250 和 250，兩段都放不下三個字就不寫');
  assert.equal(label({ rh: 200, rt: 340 }, '洞').x, 1107.5, '「洞」字也一樣閃開接縫');
  for (const more of [{}, { rs: 1 }, { bw: 1220 }, { bw: 600 }, { rl: 300, rw: 1500, L: 3000 }, { rl: 900 }, { bw: 1220, rs: 1, rw: 1100 }]) for (const word of ['木心板', '洞']) {
    const got = label({ rh: 200, ...more }, word), half = word.length * 11 * Math.max(({ ...DEF, ...more }).L / 330, 700 / 240) / 2;
    if (got.x != null) for (const j of got.joints) assert(Math.abs(j - got.x) >= half, `${JSON.stringify(more)} 接縫 ${j} 壓到「${word}」（字在 ${got.x}）`);
  }
  for (const x of ['0', '444', '573', '1,300', '1,359', '1,817', '2,274', '2,373']) assert(front.includes(`>${x}</text>`), x);
  assert.deepEqual([...front.matchAll(/<path d="M(\d+) [-\d.]+V[\d.]+" class="jt"\/>/g)].map(m => +m[1]), [915, 1830], '板的接縫畫成直線');
  assert.match(side, /<rect x="677" y="27" width="17" height="286" class="co"\/>/, '木心板正面跟骨架齊，外面是板');
  assert.match(side, /<rect x="694" y="0" width="6" height="340" class="ca"\/><rect x="694" y="420" width="6" height="280" class="ca"\/>/, '正面的板在洞那裡斷開');
  assert.match(side, /<rect x="0" y="694" width="694" height="6" class="ca"\/>/);
});

test('預設那一組：框緊接在 500 的樑底下面，包樑底只低一小段，洞的下緣就是下角材', () => {
  const c = fixture(), pl = plain(c.api.awPlan(c.api.AW_DEF));
  assert.deepEqual(plain(c.api.AW_DEF), APP_DEF);
  assert.deepEqual(pl.err, []); assert.deepEqual(pl.warn, []);
  assert(APP_DEF.rt >= 500, '框在樑底以下：樑底以上是樑，不是牆');
  assert.equal(pl.hb, pl.railY, '洞的下緣剛好是下角材'); assert.equal(pl.low, false);
  assert(APP_DEF.Hd - 500 <= 150, '包樑底不會比樑底低太多');
  assert.equal(pl.coreH, 527 - 54); assert.equal(pl.studLen, 580);
});

test('存的數字：壞的、超出範圍的不收，其他照存的來', () => {
  assert.deepEqual(plain(fixture().api.awLoad()), APP_DEF);
  assert.deepEqual(plain(fixture('{壞掉').api.awLoad()), APP_DEF);
  assert.deepEqual(plain(fixture({ L: 3000, D: 'x', Hd: 5, rw: 650.4, extra: 1 }).api.awLoad()), { ...APP_DEF, L: 3000, rw: 650 });
  assert.deepEqual(plain(fixture({ bw: 1220, rs: 1 }).api.awLoad()), { ...APP_DEF, bw: 1220, rs: 1 });
  assert.deepEqual(plain(fixture({ bw: 200, rs: 'x', sp: 360 }).api.awLoad()), APP_DEF, '舊版存的間距不理它；亂的起點當成左邊');
  const c = fixture(); c.api.awSave({ ...DEF, bw: 1220, rs: 1 });
  assert.equal(plain(c.api.awLoad()).bw, 1220); assert.equal(plain(c.api.awLoad()).rs, 1);
});

test('寫入失敗保留工作中的尺寸與封板方向，重開、料單和帶入立面都讀同一份，重試成功才解除警告', () => {
  const c = fixture(APP_DEF), set = c.localStorage.setItem;
  c.api.awOpen();
  c.localStorage.setItem = () => { throw Error('quota'); };
  click(c, { '[data-aw]': { dataset: { aw: 'L' } } });
  c.dialog.onOK(3000);
  assert.match(c.drawer.body, /沒存到/);
  assert.match(c.drawer.body, /這一段多長<\/small>3,000/);
  click(c, { '[data-aw-from]': {} });
  c.api.awOpen();
  assert.deepEqual(plain(c.api.awLoad()), { ...APP_DEF, L: 3000, rs: 1 });
  assert.deepEqual(JSON.parse(c.store.get('gz-acwrap')), APP_DEF);
  click(c, { '[data-aw-copy]': {} });
  assert.match(c.copied, /這一段長 3,000/);
  c.localStorage.setItem = set;
  click(c, { '[data-aw-retry]': {} });
  assert.doesNotMatch(c.drawer.body, /沒存到/);
  assert.deepEqual(JSON.parse(c.store.get('gz-acwrap')), { ...APP_DEF, L: 3000, rs: 1 });
});

test('包樑尚未存入時其他分頁已更新，重試不會覆寫那份', () => {
  const c = fixture(APP_DEF);
  c.api.awOpen();
  c.store.set('gz-acwrap', JSON.stringify({ ...APP_DEF, L: 3600 }));
  click(c, { '[data-aw-from]': {} });
  assert.match(c.drawer.body, /另一個分頁/);
  assert.equal(c.api.awLoad().rs, 1);
  assert.equal(JSON.parse(c.store.get('gz-acwrap')).L, 3600);
  c.confirm = () => false;
  click(c, { '[data-aw-reload]': {} });
  assert.equal(c.api.awLoad().L, 2400);
  c.confirm = () => true;
  click(c, { '[data-aw-reload]': {} });
  assert.equal(c.api.awLoad().L, 3600);
});

test('確認載入另一份後讀取失敗、遺失或內容不完整，保留原草稿和警告，直到重試成功', () => {
  const c = fixture(APP_DEF), get = c.localStorage.getItem;
  c.api.awOpen();
  c.store.set('gz-acwrap', JSON.stringify({ ...APP_DEF, L: 3600 }));
  click(c, { '[data-aw]': { dataset: { aw: 'L' } } });
  c.dialog.onOK(3000);
  c.confirm = () => true;
  for (const raw of [undefined, null, '{壞掉', '{}', JSON.stringify({ ...APP_DEF, rs: 2 }), JSON.stringify({ ...APP_DEF, L: -1 })]) {
    c.localStorage.getItem = () => { if (raw === undefined) throw Error('denied'); return raw; };
    click(c, { '[data-aw-reload]': {} });
    assert.equal(c.api.awLoad().L, 3000);
    assert.match(c.drawer.body, /data-aw-reload/);
    assert.match(c.events.pop(), /已保留/);
  }
  c.localStorage.getItem = get;
  click(c, { '[data-aw-reload]': {} });
  assert.equal(c.api.awLoad().L, 3600);
  assert.doesNotMatch(c.drawer.body, /沒存到/);
});

test('開頁：九個數字都能點、從哪邊開始封可以切；改了就存、重排；排不出來只給原因，不給圖和料單', () => {
  const c = fixture(); c.api.awOpen();
  assert.equal(c.drawer.title, '冷氣包樑'); assert.equal(c.sheet.className, 'full aw');
  assert.deepEqual([...c.drawer.body.matchAll(/data-aw="(\w+)"/g)].map(m => m[1]), ['L', 'D', 'Hd', 'rw', 'rh', 'rl', 'rt', 'bw', 'stock']);
  assert.match(c.drawer.body, /data-aw-from><small>從哪邊開始封<\/small>左邊<\/button>/);
  assert.match(c.drawer.body, /aria-label="正面骨架圖"/); assert.match(c.drawer.body, /aria-label="側面圖"/);
  assert.match(c.drawer.body, /<b>角材 33×27<\/b>/); assert.match(c.drawer.body, /data-aw-copy/);
  assert.equal(c.store.size, 0, '只是打開不寫儲存');
  c.sb.scrollTop = 240; click(c, { '[data-aw]': { dataset: { aw: 'rt' } } });
  assert.equal(c.dialog.title, '框的上緣，離天花多少？'); assert.equal(c.dialog.init, 527);
  assert.equal(c.dialog.ext.check(3001), '最多 3,000'); assert.equal(c.dialog.ext.check(300), '');
  c.sb.scrollTop = 0; c.dialog.onOK(50);
  assert.equal(JSON.parse(c.store.get('gz-acwrap')).rt, 50);
  assert.equal(c.sb.scrollTop, 240, '改完回到剛才捲到的地方');
  assert.match(c.drawer.body, /class="aw-msg bad"><p>框的上緣離天花 50，太近/);
  assert.doesNotMatch(c.drawer.body, /<svg|data-aw-copy|aw-bill/);
  click(c, { '[data-aw-copy]': {} }); assert.equal(c.copied, undefined, '排不出來就沒有料單可以複製');
  click(c, { '[data-aw]': { dataset: { aw: 'rt' } } }); c.dialog.onOK(300);
  assert.match(c.drawer.body, /木心板/); assert.match(c.drawer.body, /・700 × 246 × 1 片/);
  click(c, { '[data-aw-copy]': {} });
  assert.match(c.copied, /^■ 冷氣包樑\n/); assert.match(c.copied, /洞上橫角材：底面離天花 300/);
  assert.deepEqual(plain(c.events), ['料單複製好了，可以貼到 LINE。']);
  c.dialog.onCancel(); assert.equal(c.drawer.title, '冷氣包樑', '取消鍵盤回到這一頁');
  c.sb.scrollTop = 120; click(c, { '[data-aw-from]': {} });
  assert.equal(JSON.parse(c.store.get('gz-acwrap')).rs, 1); assert.match(c.drawer.body, /<small>從哪邊開始封<\/small>右邊<\/button>/);
  assert.match(c.drawer.body, /從右邊開始封/); assert.equal(c.sb.scrollTop, 120);
  click(c, { '[data-aw-from]': {} }); assert.equal(JSON.parse(c.store.get('gz-acwrap')).rs, 0);
});
