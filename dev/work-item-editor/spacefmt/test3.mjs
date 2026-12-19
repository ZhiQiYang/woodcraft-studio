// 三個工具實際接受並存下來的專案 → 交換格式 → 現場方塊
import fs from 'node:fs';
import { spValidate, spToBoxes, spLoad } from './core.mjs';
let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };
const inB = (b, p) => [0, 1, 2].every(a => Math.abs(p[a] - b.pos[a]) < b.size[a] / 2 - 1e-6), hit = (bs, x, y, z) => bs.filter(b => inB(b, [x, z, y]));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), F = (n) => fs.readFileSync(`fixtures/${n}.json`, 'utf8');
// ---------- 房間模擬器
{ const ld = spLoad(F('room-space')); ok(ld.kind === 'room-space' && ld.label === '房間模擬器', '認得出房間模擬器'); const m = ld.make(), d = m.doc, r = d.rooms[0];
  ok(eq(spValidate(d), []), '轉出的檔案有效 ' + spValidate(d).join(';'));
  ok(eq(r.outline, [[0, 0], [6000, 0], [6000, 2500], [3000, 2500], [3000, 4500], [0, 4500]]), '同一直線上的中間轉角已合併 ' + JSON.stringify(r.outline)); ok(r.height === 2800 && r.wallThickness === 120, '淨高與牆厚');
  const o = Object.fromEntries(r.openings.map(x => [x.id, x]));
  ok(o['mk-win'].edge === 0 && o['mk-win'].offset === 1500 && o['mk-win'].width === 1200 && o['mk-win'].type === 'window', '跨過中間轉角的窗 → edge 0、offset 1500'); ok(o['mk-door'].edge === 5 && o['mk-door'].offset === 1000 && o['mk-door'].type === 'door', '門 → edge 5、offset 1000'); ok(o['mk-ent'].edge === 4 && o['mk-ent'].offset === 500 && o['mk-ent'].type === 'door', '入口當成門 → edge 4');
  ok(d.solids.length === 6 && eq(m.hidden, ['col-hid']), '6 個構件,1 個隱藏');
  const R = spToBoxes(d, { hidden: m.hidden }), B = R.boxes; ok(!R.error && !R.needHeight, '可以直接轉(檔案有淨高)');
  ok(R.skipped.length === 1 && /斜柱/.test(R.skipped[0]), '只略過轉 30° 的柱:' + R.skipped.join('/'));
  ok(!hit(B, 2100, -60, 1500).length && hit(B, 2100, -60, 500).length === 1 && hit(B, 2100, -60, 2300).length === 1, '窗洞是空的,上下有牆'); ok(hit(B, 1450, -60, 1500).length === 1 && hit(B, 2750, -60, 1500).length === 1 && !hit(B, 1550, -60, 1500).length && !hit(B, 2650, -60, 1500).length, '窗在 x 1500–2700');
  ok(!hit(B, -60, 3050, 1000).length && hit(B, -60, 3050, 2300).length === 1 && hit(B, -60, 3550, 1000).length === 1 && hit(B, -60, 2550, 1000).length === 1, '門在左牆 y 2600–3500'); ok(!hit(B, 2000, 4560, 1000).length && hit(B, 2550, 4560, 1000).length === 1 && hit(B, 1450, 4560, 1000).length === 1, '入口在下牆 x 1500–2500');
  const g = (n) => B.find(b => b.name === n); ok(eq([g('隔間 01').pos, g('隔間 01').size], [[4500, 1400, 1250], [100, 2800, 2500]]), '轉 90° 的隔間長寬對調 ' + JSON.stringify(g('隔間 01'))); ok(eq([g('樑 01').pos, g('樑 01').size], [[3000, 2600, 175], [6000, 400, 350]]), '樑'); ok(g('隱藏柱').hide === 1 && !g('柱 01').hide, '隱藏的構件帶進來一樣隱藏');
  ok(R.notes.filter(x => /高度/.test(x)).length === 3 && m.notes.some(x => /隱藏/.test(x)), '三個門窗註記用了預設高度,並說明有隱藏構件'); ok(eq(R.center, [3000, 2250]), '中心點是輪廓外接框中心');
  let bad = 0; const poly = r.outline, inP = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  for (let x = 37.5; x < 6000; x += 75) for (let y = 37.5; y < 4500; y += 75) if (inP(x, y) && hit(B, x, y, 1000).some(b => b.name.startsWith('匯入測試空間・'))) bad++; ok(bad === 0, '室內沒有牆侵入 ' + bad); console.log('房間模擬器方塊數', B.length); }
// ---------- 構作手機版平面圖
{ const ld = spLoad(F('gouzuo-plan')); ok(ld.kind === 'gouzuo', '認得出構作平面圖'); const m = ld.make(), d = m.doc; ok(eq(spValidate(d), []), '轉出的檔案有效 ' + spValidate(d).join(';'));
  ok(d.rooms.length === 2 && d.rooms[0].name === '客廳' && d.rooms[1].name === '臥室', '只帶入兩間量好的房間'); ok(m.notes.some(x => /草圖房/.test(x) && /尺寸/.test(x)) && m.notes.some(x => /沒圍起來/.test(x) && /圍起來/.test(x)), '尺寸未填完、沒圍起來的各有一條說明:' + m.notes.join('/'));
  const a = d.rooms[0]; ok(a.wallThickness === 120 && eq(a.walls, [{ edge: 3, thickness: 240 }]), '每面牆厚'); ok(eq(a.openings[0], { id: 'op-10', edge: 1, type: 'door', offset: 1000, width: 900, bottom: 0, height: 2100 }) && eq(a.openings[1], { id: 'op-11', edge: 0, type: 'window', offset: 500, width: 1500, bottom: 900, height: 1200 }) && eq(a.openings[2], { id: 'op-12', edge: 2, type: 'door', offset: 300, width: 800 }), '門窗欄位 ' + JSON.stringify(a.openings));
  ok(spToBoxes(d).needHeight === true, '沒有淨高 → 要求補值'); const R = spToBoxes(d, { height: 2600 }), B = R.boxes, S = B.filter(b => /^(客廳|臥室)・/.test(b.name)), P = B.filter(b => /^隔間牆/.test(b.name)); ok(!R.error && !R.skipped.length, '沒有略過');
  ok(!hit(S, 4060, 1450, 1000).length && hit(S, 4060, 1450, 2300).length === 1 && hit(S, 4060, 500, 1000).length === 1 && hit(S, 4060, 2500, 1000).length === 1, '兩間共用牆上的門是通的,牆只有一份');
  ok(!hit(S, 1250, -60, 1500).length && hit(S, 1250, -60, 500).length === 1, '客廳的窗'); ok(!hit(S, 3300, 3060, 1000).length && hit(S, 3300, 3060, 2300).length === 1 && hit(S, 3750, 3060, 1000).length === 1 && hit(S, 2850, 3060, 1000).length === 1, '客廳下牆的門在 x 2900–3700(沒寫高度,用 2100)');
  ok(hit(S, -200, 1500, 1000).length === 1 && !hit(S, -260, 1500, 1000).length, '左牆厚 240'); ok(!hit(S, 7060, 1400, 1500).length && hit(S, 7060, 1400, 500).length === 1, '臥室的窗(沒寫高度,用預設)');
  ok(P.length >= 4 && !hit(P, 2000, 700, 1000).length && hit(P, 2000, 700, 2300).length === 1 && hit(P, 2000, 150, 1000).length === 1 && hit(P, 2000, 1300, 1000).length === 1, '隔間牆上的門洞是空的,其餘是實心 ' + P.length); ok(hit(P, 1960, 700, 2300).length === 1 && !hit(P, 1940, 700, 2300).length && hit(P, 2040, 700, 2300).length === 1 && !hit(P, 2060, 700, 2300).length, '隔間牆線在中心:x 1950–2050');
  ok(hit(P, 2500, 1500, 1000).length === 1 && hit(P, 2500, 1460, 1000).length === 1 && !hit(P, 2500, 1440, 1000).length && hit(P, 1975, 1525, 1000).length >= 1 && !hit(P, 3050, 1500, 1000).length, '隔間牆第二段與轉角'); ok(P.every(b => Math.abs(b.pos[1] + b.size[1] / 2 - 2600) < 0.2), '隔間牆頂到所在房間的淨高');
  ok(m.notes.some(x => /隔間牆/.test(x) && /預設/.test(x)) && R.notes.filter(x => /高度/.test(x)).length === 2, '沒寫高度的門窗都有註記'); let bad = 0, ov = 0; for (let x = 37.5; x < 7000; x += 75) for (let y = 37.5; y < 3000; y += 75) { if ((x < 4000 || x > 4120) && hit(S, x, y, 1000).length) bad++; }
  for (let x = -262.5; x < 7300; x += 75) for (let y = -262.5; y < 3300; y += 75) for (const z of [-75, 1000, 2300, 2675]) if (hit(S, x, y, z).length > 1) ov++; ok(bad === 0 && ov === 0, `室內沒有牆侵入(${bad})、牆與樓板不重疊(${ov})`);
  const one = spToBoxes(d, { height: 2600, rooms: [1] }); ok(one.boxes.some(b => b.name.startsWith('臥室・')) && !one.boxes.some(b => b.name.startsWith('客廳・')), '可以只帶入臥室'); ok(!one.boxes.some(b => /^隔間牆/.test(b.name)) && spToBoxes(d, { height: 2600, rooms: [0] }).boxes.filter(b => /^隔間牆/.test(b.name)).length === P.length, '沒勾選的房間裡的隔間牆不帶,勾選的照帶'); console.log('構作方塊數', B.length);
  ok(spLoad(JSON.stringify(JSON.parse(F('gouzuo-plan')).plan)).kind === 'gouzuo', '沒有外層包裝的平面圖也認得'); }
// ---------- 天花板鋪板
{ const ld = spLoad(F('ceiling')); ok(ld.kind === 'ceiling' && ld.holes === 1, '認得出天花板鋪板,有 1 個不鋪區域'); const m0 = ld.make({ holes: false }), m1 = ld.make({ holes: true });
  ok(eq(spValidate(m0.doc), []) && eq(spValidate(m1.doc), []), '轉出的檔案有效'); ok(eq(m0.doc.rooms[0].outline, [[0, 0], [3000, 0], [3000, 750], [4000, 750], [4000, 3000], [0, 3000]]) && !m0.doc.solids, '輪廓直接搬,預設不帶不鋪區域'); ok(spToBoxes(m0.doc).needHeight === true, '沒有淨高 → 要求補值');
  const R = spToBoxes(m1.doc, { height: 2400 }), h = R.boxes.find(b => /不鋪區域/.test(b.name)); ok(h && eq([h.pos, h.size], [[650, 1200, 650], [300, 2400, 300]]), '勾選後不鋪區域當成到天花的柱 ' + JSON.stringify(h)); ok(R.notes.some(x => /牆厚/.test(x)), '註記牆厚用預設值'); ok(!hit(R.boxes, 3500, 400, 1000).length && hit(R.boxes, 3500, 675, 1000).length === 1, '缺角處的牆位置正確');
  const v1 = spLoad(JSON.stringify({ app: 'ceiling-layout', schemaVersion: 1, config: { room: { width: 4000, depth: 3000 } } })); ok(eq(v1.make().doc.rooms[0].outline, [[0, 0], [4000, 0], [4000, 3000], [0, 3000]]), '舊版長方形專案轉成四個角'); ok(/空白/.test(spLoad(JSON.stringify({ app: 'ceiling-layout', schemaVersion: 2, config: { room: null } })).error || ''), '空白專案有說明'); }
// ---------- 認不出來的東西
{ ok(/JSON/.test(spLoad('{"schema":').error || ''), '半截文字'); ok(/工項/.test(spLoad(JSON.stringify({ id: 'x', name: 'y', rawMaterials: [], assemblyItems: [] })).error || ''), '工項檔案有專屬說明'); ok(/平面圖/.test(spLoad(JSON.stringify({ app: 'gouzuo', kind: 'section', v: 1 })).error || ''), '構作但不是平面圖'); ok(/認不出/.test(spLoad('{"a":1}').error || ''), '其他 JSON'); ok(/不是/.test(spLoad('[1,2]').error || ''), '陣列');
  ok(spLoad(JSON.stringify({ schemaVersion: 3, units: 'mm', room: { points: 'x' } })).error, '房間模擬器但 points 壞掉 → 認不出'); const brk = spLoad(JSON.stringify({ schemaVersion: 3, units: 'mm', room: { points: [{ x: 0, y: 0 }] }, markers: 5 })).make(); ok(brk.failed || spValidate(brk.doc).length > 0, '內容不完整的檔案不會當掉,會回報'); }
console.log(`\npass ${pass} fail ${fail}`); process.exit(fail ? 1 : 0);
