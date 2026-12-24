'use strict';
// 板縫要落在角材中間，兩片板各吃一半。跑的是出貨的吸附程式。
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const { section, shipped } = require('./gouzuo-mobile-source.cjs');

const materials = section('const MATS = [', '/* ---------- 狀態');
const functions = ['studMids', 'boardSeams', 'seamOf', 'snapPos'].map(shipped).join('\n');
const stud = (id, x, y) => ({ id, k: 'studH', stud: true, x, y, w: 27, h: 33, fixed: false });
const cal = (id, x, y, w, h = 6) => ({ id, k: 'cal', stud: false, x, y, w, h, spec: '36', edge: 'long', fixed: false });
const plain = value => JSON.parse(JSON.stringify(value));

/* scale：1 mm 幾 px。0.2 是手機看整面牆的大小，角材只有 5px 寬 */
function fixture(items, scale = 0.2) {
  const c = vm.createContext({ input: plain(items) });
  vm.runInContext(`const env={room:true,RW:3600}; let H=2800, items=input, lines=[]; const view={s:${scale}};
    const maxX=w=>env.RW-w; ${materials}\n${functions}`, c);
  const run = code => vm.runInContext(code, c);
  return { run, snap: (code, x, y) => plain(run(`snapPos(${code}, ${x}, ${y}, 14, 10)`)) };
}
const pair = () => [cal(1, 0, 500, 915), cal(2, 915, 500, 915)];

test('角材拖到板縫附近：中心對到縫，不會停在旁邊的邊上', () => {
  for (const x of [880, 890, 902, 915, 925]) {
    const f = fixture([...pair(), stud(3, x, 520)]);
    assert.equal(f.snap('items[2]', x, 506)[0], 902, `從 ${x} 放開`);
  }
  const f = fixture([...pair(), stud(3, 902, 506)]);
  assert.deepEqual(plain(f.run('seamOf(items[2])')), { hz: true, at: 915 });
  assert.equal(fixture([...pair(), stud(3, 905, 506)]).run('seamOf(items[2])'), null, '差 3 mm 不算對到');
});

test('放大以後還是可以對到邊', () => {
  const f = fixture([...pair(), stud(3, 915, 506)], 2);
  assert.equal(f.snap('items[2]', 915, 506)[0], 915);
  assert.equal(f.snap('items[2]', 903, 506)[0], 902);
});

test('直的板子上下相接也一樣；留了伸縮縫就對縫的中間', () => {
  const f = fixture([cal(1, 33, 0, 6, 1200), cal(2, 33, 1204, 6, 1200), stud(3, 6, 1100)]);
  assert.equal(f.snap('items[2]', 6, 1175)[1], 1186);
  assert.deepEqual(plain(f.run('boardSeams(false)')), [1202]);
});

test('不是板縫的不算：隔太開、不同層、只有一片', () => {
  assert.deepEqual(plain(fixture([cal(1, 0, 500, 900), cal(2, 915, 500, 915)]).run('boardSeams(true)')), []);
  assert.deepEqual(plain(fixture([cal(1, 0, 500, 915), cal(2, 915, 800, 915)]).run('boardSeams(true)')), []);
  assert.deepEqual(plain(fixture([cal(1, 0, 500, 915)]).run('boardSeams(true)')), []);
});

test('整片板拖過來：端對到中間那支角材的中心，貼牆那支不對中心', () => {
  const f = fixture([stud(1, 0, 506), stud(2, 902, 506), cal(3, 300, 300, 915)]);
  assert.equal(f.snap('items[2]', 925, 500)[0], 916, '左端對角材中心');
  assert.equal(f.snap('items[2]', 5, 500)[0], 0, '靠牆還是貼牆');
  assert.deepEqual(plain(f.run('studMids(items[2], true)')), [915.5]);
});

test('完成面線的點不受影響', () => {
  const f = fixture([...pair(), stud(3, 902, 506)]);
  assert.equal(f.snap('{w:0,h:0}', 912, 300)[0], 915);
});
