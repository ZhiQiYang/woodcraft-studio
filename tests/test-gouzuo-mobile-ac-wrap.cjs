'use strict';
// 冷氣包樑：木作只看圖面的完成面，和冷氣師傅畫在牆上的框。
// 框投到完成面就是洞口；洞口左右各一支立柱、上下各一支橫角材，正上方那一格嵌木心板。
// 角材看受力擺：正面那一片 33 朝前後、底面那一片 33 朝上下；貼天花、貼牆的兩支因此都是 33 貼 RC。
// 這裡跑的是出貨的排骨架、料單、畫圖與開頁程式；只有抽屜、鍵盤、提示與儲存是替身。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
const from = script.indexOf('/* ---------- 冷氣包樑 ----------'), to = script.indexOf('/* ---------- 冷氣包樑結束 ---------- */', from);
assert(from >= 0 && to > from, 'shipped 冷氣包樑 section must exist');
const shipped = script.slice(from, to);
const plain = value => JSON.parse(JSON.stringify(value));
// 測試用的固定樣本（洞在中間，上下都有橫角材）；App 的預設值另外測。
const DEF = { L: 2400, D: 700, Hd: 700, rw: 700, rh: 80, rl: 600, rt: 340, sp: 450, stock: 2400 };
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
    globalThis.api = { awPlan, awText, awFront, awSide, awLoad, awSave, awOpen, awSheets, awSticks, AW_DEF, AW_F };`, c);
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
  assert.deepEqual(pl.studs.map(s => s.x), [0, 287, 573, 1300, 1658, 2015, 2373]);
  assert.deepEqual(pl.crip, [], '洞下面那一條板有上下兩支橫的托著，不補短立柱');
  assert.deepEqual(pl.cuts, [{ name: '上角材（貼天花）', len: 2400, n: 1 }, { name: '下角材', len: 2400, n: 1 }, { name: '貼牆角材', len: 2400, n: 1 },
    { name: '立柱', len: 640, n: 7 }, { name: '洞口橫角材', len: 700, n: 2 }, { name: '底面角材（牆到前面骨架）', len: 634, n: 7 }]);
  assert.equal(pl.total, 2400 * 3 + 640 * 7 + 700 * 2 + 634 * 7);
  assert.equal(pl.sticks, 9); assert.equal(pl.sheets, 2);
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

test('照師傅畫的那個模型的尺寸排：洞口那一格、立柱支數跟模型一樣', () => {
  const pl = plan({ D: 696, Hd: 711, rl: 595, rw: 700, rt: 340, rh: 78, sp: 600 });
  assert.deepEqual(pl.err, []);
  assert.deepEqual(pl.studs.map(s => s.x), [0, 568, 1295, 1834, 2373]);
  assert.equal(pl.studLen, 651); assert.equal(pl.jl, 630); assert.equal(pl.railY, 678);
  assert.equal(pl.coreH, 286); assert.equal(pl.hb, 418);
});

test('立柱：洞口那一格不排；其他每一格中心到中心都不超過設定的間距', () => {
  for (const sp of [300, 360, 400, 450, 600]) for (const rl of [27, 54, 200, 600, 1000]) for (const L of [1800, 2400, 3050]) {
    const pl = plan({ sp, rl, L }), gr = L - rl - DEF.rw; if (pl.err.length) { assert(gr !== 27 && gr < 54, `${sp}/${rl}/${L}: ${pl.err}`); continue; }
    const xs = pl.studs.map(s => s.x);
    assert.deepEqual(xs, [...xs].sort((m, n) => m - n)); assert.equal(new Set(xs).size, xs.length);
    assert.equal(xs[0], 0); assert.equal(xs.at(-1), L - 27);
    for (let i = 1; i < xs.length; i++) {
      const gap = xs[i] - xs[i - 1];
      if (xs[i - 1] === pl.xl) assert.equal(xs[i], pl.xr, '洞口兩支立柱中間沒有別的立柱');
      else { assert(gap <= sp, `${sp}/${rl}/${L}: ${gap}`); assert(gap >= 27, '立柱不重疊'); }
    }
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

test('洞下面又高又寬，才補短立柱；補了就進料單', () => {
  const pl = plan({ Hd: 1400, rw: 900, rl: 600 });
  assert.deepEqual(pl.err, []); assert.equal(pl.cg, 1400 - 6 - 27 - 420 - 27);
  assert.deepEqual(pl.crip, [573 + 309, 573 + 618]);
  assert.deepEqual(pl.cuts.find(q => q.name === '洞下短立柱'), { name: '洞下短立柱', len: 920, n: 2 });
  assert.deepEqual(plan({ Hd: 1400, rw: 400 }).crip, [], '洞不寬就不用');
});

test('提醒：木心板太矮、哪一面比一片板大', () => {
  assert.match(plan({ rt: 120 }).warn.join(), /木心板只有 66 高/);
  assert.deepEqual(plan().warn, []);
  const long = plan({ L: 3600, stock: 2400 });
  assert.match(long.warn.join(), /^正面、底面比一片板（1,220 × 2,440）大，板要接/);
  assert.match(plan({ Hd: 1400 }).warn.join(), /^正面比一片板/);
  assert.match(plan({ D: 1300 }).warn.join(), /^底面比一片板/);
  assert.deepEqual(plan({ L: 1200, rl: 300, rw: 500, Hd: 1400 }).warn, [], '窄的那一段可以把板轉過來，一片就夠');
  assert.equal(long.sheets, 3, '正面、底面各切成 2,440＋1,160：兩條長的各佔一片，兩條短的併一片');
  const c = fixture(), text = c.api.awText(c.api.awPlan({ ...DEF, L: 3600 }));
  assert.match(text, /上角材（貼天花） 3,600 × 1 支（比一支長，要接）/);
  assert.match(text, /・正面 3,600 × 700（比一片板大，要接），開洞/); assert.match(text, /・底面 3,600 × 694（比一片板大，要接）/);
});

test('算幾支角材、幾片板', () => {
  const { awSticks, awSheets } = fixture().api;
  assert.equal(awSticks([{ len: 1200, n: 4 }], 2400), 2);
  assert.equal(awSticks([{ len: 1300, n: 4 }], 2400), 4);
  assert.equal(awSticks([{ len: 3600, n: 2 }], 2400), 3, '3,600 切成 2,400＋1,200，兩段 1,200 併一支');
  assert.equal(awSticks([{ len: 628, n: 7 }], 2400), 3);
  assert.equal(awSheets([[2400, 600], [2400, 600]], 2440, 1220), 1);
  assert.equal(awSheets([[2400, 700], [2400, 694]], 2440, 1220), 2);
  assert.equal(awSheets([[1200, 600], [1200, 600], [1200, 600], [1200, 600]], 2440, 1220), 1);
  assert.equal(awSheets([[600, 1500]], 2440, 1220), 1, '直的那一片轉過來放');
});

test('料單文字：材料、尺寸、怎麼擺、位置都在，數字跟排出來的一樣', () => {
  const c = fixture(), text = c.api.awText(c.api.awPlan(DEF));
  for (const line of ['■ 冷氣包樑', '這一段長 2,400；完成面凸出牆 700、離天花 700', '冷氣師傅的框：寬 700 × 高 80，左邊離左端 600、上緣離天花 340',
    '■ 角材 33×27', '・上角材（貼天花） 2,400 × 1 支', '・下角材 2,400 × 1 支', '・貼牆角材 2,400 × 1 支', '・立柱 640 × 7 支', '・洞口橫角材 700 × 2 支',
    '・底面角材（牆到前面骨架） 634 × 7 支', '合計 17.5 m，約 9 支（一支 2,400，沒算鋸路和損耗）', '■ 角材怎麼擺',
    '・正面那一片：每一支都是 33 朝前後（頂正面來的力），正面看到 27。上角材就是 33 那一面貼天花',
    '・底面那一片：每一支都是 33 朝上下，從下面看到 27。貼牆那支就是 33 那一面貼牆', '・轉角那支下角材兩面共用，照慣例跟正面擺（對底面是扁的）', '■ 木心板 厚 17',
    '・700 × 286 × 1 片（洞口正上方，嵌在兩支立柱中間，正面跟立柱齊）', '■ 矽酸鈣板 厚 6',
    '・正面 2,400 × 700 × 1 片，開洞 700 × 80（洞左邊離左端 600、洞上緣離天花 340）', '・底面 2,400 × 694 × 1 片', '約 2 片 4×8 板',
    '・立柱 7 支，左邊離左端：0、287、573、1,300、1,658、2,015、2,373', '・洞上橫角材：底面離天花 340', '・洞下橫角材：頂面離天花 420',
    '・下角材頂面離天花 667；貼牆角材頂面離天花 661', '・底面角材 7 支，對著每一支立柱']) assert(text.split('\n').includes(line), line);
  assert.doesNotMatch(text, /NaN|undefined/);
});

test('兩張圖：每一支料都畫到，洞和木心板的位置對，沒有壞掉的數字', () => {
  const c = fixture(), pl = c.api.awPlan(DEF), front = c.api.awFront(pl), side = c.api.awSide(pl);
  for (const svg of [front, side]) { assert.match(svg, /^<svg viewBox="[-\d. ]+"( style="max-width:\d+px")? role="img"/); assert.doesNotMatch(svg, /NaN|undefined|Infinity/); }
  assert.equal((front.match(/class="st( ed)?"/g) || []).length, 2 + 7 + 2, '上下角材、七支立柱、洞口上下橫角材');
  assert.equal((front.match(/class="st ed"/g) || []).length, 4, '洞口四邊');
  assert.match(front, /<rect x="600" y="340" width="700" height="80" class="ho"\/>/);
  assert.match(front, /<rect x="600" y="27" width="700" height="286" class="co"\/>/);
  assert.match(front, />木心板</);
  for (const x of ['0', '287', '573', '1,300', '1,658', '2,015', '2,373']) assert(front.includes(`>${x}</text>`), x);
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
  const c = fixture(); c.api.awSave({ ...DEF, sp: 360 });
  assert.equal(plain(c.api.awLoad()).sp, 360);
});

test('開頁：九個數字都能點；改了就存、重排；排不出來只給原因，不給圖和料單', () => {
  const c = fixture(); c.api.awOpen();
  assert.equal(c.drawer.title, '冷氣包樑'); assert.equal(c.sheet.className, 'full aw');
  assert.deepEqual([...c.drawer.body.matchAll(/data-aw="(\w+)"/g)].map(m => m[1]), ['L', 'D', 'Hd', 'rw', 'rh', 'rl', 'rt', 'sp', 'stock']);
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
});
