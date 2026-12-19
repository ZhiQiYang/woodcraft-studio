import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
fs.writeFileSync(path.join(here, 'core.mjs'), fs.readFileSync(path.join(here, '..', 'new89_spot.js'), 'utf8') + '\nexport { spotHalf, spotFree, findNonOverlappingPos };\n');
const { spotHalf, spotFree, findNonOverlappingPos } = await import(pathToFileURL(path.join(here, 'core.mjs')).href);
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;
const wood = (len, pos, rot = [0, 0, 0]) => ({ length: len, h: 27, w: 33, pos, rot });
const boxOf = o => ({ c: o.pos, h: o.size ? o.size.map(v => v / 2) : o.length !== undefined ? spotHalf(o.rot, o.length / 2, o.h / 2, o.w / 2) : spotHalf(o.rot, o.w / 2, o.h / 2, o.d / 2) });
// 兩個外框在三個方向都重疊（水平方向留 gap）才算撞到
const clash = (a, b, gap) => Math.abs(a.c[0] - b.c[0]) < a.h[0] + b.h[0] + gap && Math.abs(a.c[1] - b.c[1]) < a.h[1] + b.h[1] - 3 && Math.abs(a.c[2] - b.c[2]) < a.h[2] + b.h[2] + gap;
// spotHalf
let h = spotHalf([0, 0, 0], 600, 13.5, 16.5); ok(near(h[0], 600) && near(h[1], 13.5) && near(h[2], 16.5), 'half identity');
h = spotHalf([0, Math.PI / 2, 0], 600, 13.5, 16.5); ok(near(h[0], 16.5) && near(h[1], 13.5) && near(h[2], 600), 'half rotY90');
h = spotHalf([0, 0, Math.PI / 2], 600, 13.5, 16.5); ok(near(h[0], 13.5) && near(h[1], 600) && near(h[2], 16.5), 'half rotZ90 (立起來)');
h = spotHalf([Math.PI / 2, 0, 0], 600, 13.5, 16.5); ok(near(h[0], 600) && near(h[1], 16.5) && near(h[2], 13.5), 'half rotX90');
h = spotHalf([0, Math.PI / 4, 0], 600, 13.5, 16.5); ok(near(h[0], (600 + 16.5) / Math.SQRT2) && near(h[2], (600 + 16.5) / Math.SQRT2), 'half rotY45');
h = spotHalf(undefined, 1, 2, 3); ok(near(h[0], 1) && near(h[1], 2) && near(h[2], 3), 'half no rot');
// 空場景
const item = () => ({ assemblyItems: [], extraLayers: [], site: [] });
let it = item(); let p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[1] === 73.5 && p[2] === 0, 'empty -> origin');
// F01：連放兩支 1200，不可重疊
it.assemblyItems.push(wood(1200, p)); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]);
ok(p[0] === 0 && Math.abs(p[2]) === 73 && p[1] === 73.5, 'F01 second goes sideways 73: ' + p);
ok(!clash(boxOf(it.assemblyItems[0]), { c: p, h: [600, 13.5, 16.5] }, 39), 'F01 no clash');
// 連放 14 支，兩兩不重疊，而且都貼著原點附近（不會跑很遠）
it = item(); for (let i = 0; i < 14; i++) it.assemblyItems.push(wood(1200, findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5])));
let bad = 0, far = 0; it.assemblyItems.forEach((a, i) => { if (Math.abs(a.pos[2]) > 73 * 7 + 1 || a.pos[0] !== 0) far++; it.assemblyItems.forEach((b, j) => { if (j > i && clash(boxOf(a), boxOf(b), 39)) bad++; }); });
ok(bad === 0, '14 pieces pairwise free, bad=' + bad); ok(far === 0, '14 pieces stay near, far=' + far);
ok(new Set(it.assemblyItems.map(a => a.pos.join())).size === 14, '14 distinct positions');
// 不同長度混放
it = item(); [2400, 534, 1200, 300, 846, 1326].forEach(L => it.assemblyItems.push(wood(L, findNonOverlappingPos(it, 73.5, [L / 2, 13.5, 16.5]))));
bad = 0; it.assemblyItems.forEach((a, i) => it.assemblyItems.forEach((b, j) => { if (j > i && clash(boxOf(a), boxOf(b), 39)) bad++; })); ok(bad === 0, 'mixed lengths free');
// 已經放到地面的料（在下方，垂直不重疊）不擋：新料仍浮在原點上方
it = item(); it.assemblyItems.push(wood(1200, [0, 13.5, 0])); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'part on ground below does not block');
// 下方的大板材不擋
it = item(); it.extraLayers.push({ w: 1830, h: 6, d: 915, pos: [0, 3, 0], rot: [0, 0, 0] }); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'board below does not block');
// 板材放入時要落在躺在地上的骨架頂面（27mm 高的角材，板材中心高 h/2+27）：不可以被推開
it = item(); it.assemblyItems.push(wood(1200, [0, 13.5, 0]), wood(1200, [0, 13.5, 567]), wood(534, [-583, 13.5, 284], [0, Math.PI / 2, 0])); p = findNonOverlappingPos(it, 6 / 2 + 27, [457.5, 3, 915]); ok(p[0] === 0 && p[2] === 0, 'board lands on top of a 27mm frame: ' + p);
// 第二片板材要排在第一片旁邊，不疊上去
it.extraLayers.push({ w: 915, h: 6, d: 1830, pos: p, rot: [0, 0, 0] }); p = findNonOverlappingPos(it, 30, [457.5, 3, 915]); ok(near(Math.hypot(p[0], p[2]), 915 + 40, 0.06) && p[2] === 0, 'second board beside the first: ' + p);
// 骨架上已經蓋了板，再放角材（浮在上方 60）仍在原點
p = findNonOverlappingPos(it, 13.5 + 60, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'wood above frame+board stays at origin');
// 同高度的板材會擋，推到板外最近處（前後方向 915/2+16.5+40）
it = item(); it.extraLayers.push({ w: 1830, h: 6, d: 915, pos: [0, 73.5, 0], rot: [0, 0, 0] }); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && near(Math.abs(p[2]), 457.5 + 16.5 + 40, 0.06), 'board at same height pushes out: ' + p);
// 轉了 90° 的料（長向沿 Z）
it = item(); it.assemblyItems.push(wood(1200, [0, 73.5, 0], [0, Math.PI / 2, 0])); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]);
ok(!clash(boxOf(it.assemblyItems[0]), { c: p, h: [600, 13.5, 16.5] }, 39), 'rotated obstacle free: ' + p); ok(near(Math.hypot(p[0], p[2]), 656.5, 0.06), 'rotated obstacle nearest 656.5: ' + p);
// 立起來的料（柱）在原點
it = item(); it.assemblyItems.push(wood(2400, [0, 1200, 0], [0, 0, Math.PI / 2])); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && near(Math.abs(p[2]), 13.5 + 16.5 + 40 + 0, 3.1), 'standing stud pushes sideways: ' + p);
// 現場的柱在原點
it = item(); it.site.push({ pos: [0, 1300, 0], size: [400, 2600, 400] }); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(!clash(boxOf(it.site[0]), { c: p, h: [600, 13.5, 16.5] }, -1.5) && near(Math.hypot(p[0], p[2]), 216.5, 0.06), 'site column avoided, flush beside it: ' + p);
// 現場的樓板在腳下（頂面 0）與天花在頭上都不擋
it = item(); it.site.push({ pos: [0, -75, 0], size: [3600, 150, 3000] }, { pos: [0, 2675, 0], size: [3600, 150, 3000] }); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'floor/ceiling slabs do not block');
// 壞資料不會讓它壞掉
it = item(); it.assemblyItems.push({ length: 1200, h: 27, w: 33, pos: [NaN, 0, 0], rot: [0, 0, 0] }, { length: 'x', h: 27, w: 33, pos: [0, 73.5, 0], rot: [0, 0, 0] }, { pos: null }); it.site.push({ pos: [0, 0, 0] }); delete it.extraLayers;
p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p.every(Number.isFinite), 'bad data -> finite: ' + p);
p = findNonOverlappingPos(item(), 50, undefined); ok(p.join() === '0,50,0', 'missing half ok');
// 構件（板材）連放三片
it = item(); for (let i = 0; i < 3; i++) it.extraLayers.push({ w: 915, h: 6, d: 1830, rot: [0, 0, 0], pos: findNonOverlappingPos(it, 30, [457.5, 3, 915]) });
bad = 0; it.extraLayers.forEach((a, i) => it.extraLayers.forEach((b, j) => { if (j > i && clash(boxOf(a), boxOf(b), 39)) bad++; })); ok(bad === 0, 'three boards free: ' + it.extraLayers.map(l => l.pos.join('/')).join(' '));
// 房間裡（後牆離原點 916、左牆在 -1500）：第一片板材不可貼進後牆，第二片排在第一片旁邊而且不跑出去很遠
it = item(); it.site.push({ pos: [0, -75, 284], size: [3300, 150, 2700] }, { pos: [0, 2675, 284], size: [3300, 150, 2700] }, { pos: [0, 1300, -991], size: [3300, 2600, 150] }, { pos: [-1575, 1300, 284], size: [150, 2600, 2400] });
it.assemblyItems.push(wood(1200, [0, 13.5, 0]), wood(1200, [0, 13.5, 567]));
p = findNonOverlappingPos(it, 30, [457.5, 3, 915]); ok(p[0] === 0 && p[2] === 0, 'board in room may sit flush near back wall: ' + p);
it.extraLayers.push({ w: 915, h: 6, d: 1830, pos: p, rot: [0, 0, 0] }); p = findNonOverlappingPos(it, 30, [457.5, 3, 915]);
ok(Math.abs(p[0]) === 955 && p[2] === 0, 'second board in room goes beside (not 1.9m away): ' + p); ok(!it.extraLayers.map(boxOf).some(b => clash(b, { c: p, h: [457.5, 3, 915] }, 39)) && !it.site.map(boxOf).some(b => clash(b, { c: p, h: [457.5, 3, 915] }, -1.5)), 'second board in room free');
// 東西很多（超過 60 個擋住）時走保底，仍然找得到空位
it = item(); for (let i = 0; i < 90; i++) it.assemblyItems.push(wood(1200, [((i * 37) % 11 - 5) * 90, 73.5, ((i * 53) % 13 - 6) * 60], [0, (i % 4) * 0.4, 0]));
p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p.every(Number.isFinite) && !it.assemblyItems.map(boxOf).some(b => clash(b, { c: p, h: [600, 13.5, 16.5] }, 39)), '90 obstacles fallback free: ' + p);
// 房間寬度接近料長：料要留在房間裡，不可以被兩側的牆擠到房外（審查發現）
const room = (W, D) => [{ pos: [0, -75, 0], size: [W + 300, 150, D + 300] }, { pos: [0, 1300, -D / 2 - 75], size: [W + 300, 2600, 150] }, { pos: [-W / 2 - 75, 1300, 0], size: [150, 2600, D] }, { pos: [W / 2 + 75, 1300, 0], size: [150, 2600, D] }];
it = item(); it.site = room(2440, 3000); p = findNonOverlappingPos(it, 73.5, [1200, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, '2400 stud in 2440 room stays at origin: ' + p);
it.assemblyItems.push(wood(2400, p)); p = findNonOverlappingPos(it, 73.5, [1200, 13.5, 16.5]); ok(p[0] === 0 && Math.abs(p[2]) === 73, 'second 2400 stud in 2440 room beside the first, inside: ' + p);
it = item(); it.site = room(2400, 3000); p = findNonOverlappingPos(it, 73.5, [1200, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'wall-to-wall 2400 in 2400 room (flush) stays: ' + p);
it = item(); it.site = room(1250, 3000); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, '1200 in 1250 room stays: ' + p);
it = item(); it.site = room(2440, 3000); p = findNonOverlappingPos(it, 73.5, [1500, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, '3000 wood longer than the room stays near origin (not thrown outside): ' + p);
it = item(); it.site = room(3000, 1830); p = findNonOverlappingPos(it, 30, [457.5, 3, 915]); ok(Math.abs(p[0]) < 1000 && Math.abs(p[2]) <= 1, '1830 board in 1830-deep room stays inside: ' + p);
// 原點被一大塊（看不見的）現場物件包住：不要丟到 1.5m 外
it = item(); it.site.push({ pos: [0, 1000, 0], size: [3000, 2000, 3000], hide: 1 }); p = findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5]); ok(p[0] === 0 && p[2] === 0, 'origin inside a huge site box -> stay: ' + p);
// 清單裡混了 null、half 是字串：不丟例外，也不會退回重疊
it = item(); it.assemblyItems.push(null, wood(1200, [0, 73.5, 0])); it.extraLayers.push(undefined); it.site.push(null); p = findNonOverlappingPos(it, 73.5, ['600', '13.5', '16.5']); ok(p[0] === 0 && Math.abs(p[2]) === 73, 'null entries + string half: ' + p);
p = findNonOverlappingPos(null, 73.5, [600, 13.5, 16.5]); ok(p.join() === '0,73.5,0', 'null item');
p = findNonOverlappingPos({ assemblyItems: [wood(1200, [0, 73.5, 0])], site: [{ pos: [0, 0, 0], size: [1e308, 1e308, 1e308] }] }, 73.5, [600, 13.5, 16.5]); ok(p.every(Number.isFinite) && Math.abs(p[2]) === 73, 'absurd site size -> finite: ' + p);
// 連放 110 支：超過 60 支以後也要排得一樣緊，不可以突然排成一長條
it = item(); for (let i = 0; i < 110; i++) it.assemblyItems.push(wood(1200, findNonOverlappingPos(it, 73.5, [600, 13.5, 16.5])));
bad = 0; it.assemblyItems.forEach((a, i) => it.assemblyItems.forEach((b, j) => { if (j > i && clash(boxOf(a), boxOf(b), 39)) bad++; })); ok(bad === 0, '110 pieces pairwise free');
{ const d = it.assemblyItems.map(a => Math.hypot(a.pos[0], a.pos[2])), d60 = Math.max(...d.slice(0, 60)), d110 = Math.max(...d); console.log('110 pieces: farthest of first 60 =', Math.round(d60), ', of all =', Math.round(d110)); ok(d110 < d60 * 1.6 && d110 < 2200, '110 pieces stay compact: ' + Math.round(d60) + ' -> ' + Math.round(d110)); }
// 亂數場景：結果一定是有限數字，而且不撞到任何垂直重疊的外框
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
let fz = 0, worst = 0;
for (let t = 0; t < 2000; t++) {
  const it2 = item(), n = Math.floor(rnd() * 25);
  for (let i = 0; i < n; i++) { const r = [0, 0, 0]; if (rnd() < .5) r[Math.floor(rnd() * 3)] = [Math.PI / 2, Math.PI / 4, 0.3, -1.1][Math.floor(rnd() * 4)]; const pos = [(rnd() - .5) * 1500, rnd() < .7 ? 73.5 : rnd() * 300, (rnd() - .5) * 1500];
    if (rnd() < .7) it2.assemblyItems.push(wood(100 + rnd() * 2400, pos, r)); else if (rnd() < .6) it2.extraLayers.push({ w: 100 + rnd() * 1800, h: 6 + rnd() * 20, d: 100 + rnd() * 1800, pos, rot: r }); else it2.site.push({ pos, size: [50 + rnd() * 600, 50 + rnd() * 2600, 50 + rnd() * 600] }); }
  const half = [50 + rnd() * 1200, 13.5, 16.5], baseY = 73.5, q = findNonOverlappingPos(it2, baseY, half);
  if (!q.every(Number.isFinite) || q[1] !== baseY) { fz++; continue; }
    if ([...it2.assemblyItems, ...it2.extraLayers].map(boxOf).some(b => clash(b, { c: q, h: half }, 39))) fz++;
  worst = Math.max(worst, Math.hypot(q[0], q[2]));
}
ok(fz === 0, 'fuzz 2000 scenes (never overlaps a part or board), failures=' + fz); ok(worst < 2500, 'fuzz worst distance ' + Math.round(worst));
console.log('worst distance in fuzz', Math.round(worst));
console.log(`pass ${pass} fail ${fail}`); process.exit(fail ? 1 : 0);
