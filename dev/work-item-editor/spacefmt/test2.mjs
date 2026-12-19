import fs from 'node:fs';
import { spValidate, spToBoxes } from './core.mjs';
const validate = (d) => ({ errors: spValidate(d) }), toBoxes = spToBoxes;
const md = fs.readFileSync(process.argv[2], 'utf8');
const ex = {}; for (const m of md.matchAll(/<!-- example:(\w+) -->\s*```json\n([\s\S]*?)```/g)) ex[m[1]] = JSON.parse(m[2]);
let pass = 0, fail = 0; const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL', msg); } };
const inB = (b, p) => [0, 1, 2].every(a => Math.abs(p[a] - b.pos[a]) < b.size[a] / 2 - 1e-6);
const hit = (bs, x, y, z) => bs.filter(b => inB(b, [x, z, y])); // 文件座標 (x,y,z) → 編輯器 [x,z,y]
ok(ex.A && ex.B, '文件裡找得到範例 A、B');
// --- A:與編輯器「建立房間」(六面全開,T=150)逐點比對
{ const v = validate(ex.A); ok(!v.errors.length, 'A 驗證通過 ' + v.errors.join(';'));
  const r = toBoxes(ex.A), Wd = 3600, Dp = 3000, H = 2600, T = 150, cx = 1800, cz = 1500;
  const ed = [ { size: [Wd + 2 * T, T, Dp + 2 * T], pos: [cx, -T / 2, cz] }, { size: [Wd + 2 * T, T, Dp + 2 * T], pos: [cx, H + T / 2, cz] }, { size: [Wd + 2 * T, H, T], pos: [cx, H / 2, cz - Dp / 2 - T / 2] }, { size: [Wd + 2 * T, H, T], pos: [cx, H / 2, cz + Dp / 2 + T / 2] }, { size: [T, H, Dp], pos: [cx - Wd / 2 - T / 2, H / 2, cz] }, { size: [T, H, Dp], pos: [cx + Wd / 2 + T / 2, H / 2, cz] } ];
  let diff = 0, n = 0; for (let x = -262.5; x < 3900; x += 75) for (let y = -262.5; y < 3300; y += 75) for (let z = -262.5; z < 2900; z += 75) { n++; if (!!r.boxes.some(b => inB(b, [x, z, y])) !== !!ed.some(b => inB(b, [x, z, y]))) diff++; }
  ok(diff === 0, `A 與建立房間的實體範圍一致(取樣 ${n} 點,不一致 ${diff})`); ok(r.boxes.length === 6, 'A 轉出 6 個方塊,實得 ' + r.boxes.length); ok(!r.skipped.length && r.notes.length === 1 && /牆厚/.test(r.notes[0]), 'A 沒有略過,並註記牆厚用了預設值'); let ov = 0; for (let x = -262.5; x < 3900; x += 75) for (let y = -262.5; y < 3300; y += 75) for (let z = -112.5; z < 2800; z += 75) if (r.boxes.filter(b => inB(b, [x, z, y])).length > 1) ov++; ok(ov === 0, 'A 的方塊互不重疊(重疊取樣點 ' + ov + ')'); }
// --- B
{ const v = validate(ex.B); ok(!v.errors.length, 'B 驗證通過 ' + v.errors.join(';'));
  const r = toBoxes(ex.B), B = r.boxes, names = (l) => l.map(b => b.name).join('|'), shell = (l) => l.filter(b => b.name.startsWith('主臥・'));
  ok(!r.error && !r.skipped.length, 'B 沒有略過'); ok(B.length <= 300 && B.every(b => b.name.length <= 40 && b.size.every(s => s > 0)), 'B 方塊數與名稱合規');
  const poly = ex.B.rooms[0].outline, inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  let bad = 0, nf = 0, nc = 0, n = 0; for (let x = 37.5; x < 4200; x += 75) for (let y = 37.5; y < 3600; y += 75) if (inside(x, y)) { n++; for (const z of [50, 1000, 2550]) if (shell(hit(B, x, y, z)).length) bad++; if (!hit(B, x, y, -75).some(b => /地板/.test(b.name))) nf++; if (!hit(B, x, y, 2675).some(b => /樓板/.test(b.name))) nc++; }
  ok(bad === 0, `B 室內沒有牆或樓板侵入(取樣 ${n} 點,侵入 ${bad})`); ok(nf === 0 && nc === 0, `B 室內每一點下有地板、上有樓板(缺地板 ${nf}、缺樓板 ${nc})`);
  ok(!hit(B, 2100, -120, 1500).length, 'B 窗洞是空的'); ok(shell(hit(B, 2100, -120, 500)).length === 1, 'B 窗台下有牆'); ok(shell(hit(B, 2100, -120, 2125)).length === 1, 'B 窗上有牆:' + names(hit(B, 2100, -120, 2125)));
  ok(shell(hit(B, 600, -120, 1500)).length === 1 && shell(hit(B, 3600, -120, 1500)).length === 1, 'B 窗兩側有牆'); ok(!hit(B, 1100, -120, 1500).length === false && !hit(B, 1250, -120, 1500).length, 'B 窗左緣在 x=1200'); ok(!hit(B, 2950, -120, 1500).length && hit(B, 3050, -120, 1500).length === 1, 'B 窗右緣在 x=3000');
  ok(!hit(B, 1950, 3675, 1000).length, 'B 門洞是空的'); ok(shell(hit(B, 1950, 3675, 2300)).length === 1, 'B 門上有牆'); ok(hit(B, 2450, 3675, 1000).length === 1 && !hit(B, 2350, 3675, 1000).length, 'B 門右緣在 x=2400'); ok(!hit(B, 1550, 3675, 1000).length && hit(B, 1450, 3675, 1000).length === 1, 'B 門左緣在 x=1500');
  ok(!hit(B, 2775, 3000, 1000).length, 'B 第 3 面(厚度 0)沒有牆'); ok(shell(hit(B, 3500, 2475, 1000)).length === 1, 'B 第 2 面有牆'); ok(!hit(B, 3500, 3200, -75).length && !hit(B, 3500, 3200, 2675).length, 'B 缺角外面沒有地板、樓板');
  ok(shell(hit(B, 4275, -120, 1000)).length >= 1, 'B 右後外角補滿'); ok(shell(hit(B, -75, -120, 1000)).length >= 1, 'B 左後外角補滿'); ok(shell(hit(B, -75, 3675, 1000)).length >= 1, 'B 左前外角補滿');
  ok(hit(B, 2100, -120, -75).length >= 1 && hit(B, 2100, -200, -75).length >= 1 && !hit(B, 2100, -300, -75).length, 'B 地板伸到後牆(厚 240)外緣為止');
  const bm = B.find(b => b.name === '後牆大樑'), cl = B.find(b => b.name === '角柱'), ac = B.find(b => b.name === '壁掛冷氣');
  ok(bm && JSON.stringify([bm.pos, bm.size]) === JSON.stringify([[2100, 2375, 150], [4200, 450, 300]]), 'B 樑的位置尺寸 ' + JSON.stringify(bm)); ok(cl && JSON.stringify([cl.pos, cl.size]) === JSON.stringify([[200, 1300, 200], [400, 2600, 400]]), 'B 柱從地到天花 ' + JSON.stringify(cl)); ok(ac && JSON.stringify([ac.pos, ac.size]) === JSON.stringify([[4050, 2350, 1200], [300, 300, 800]]), 'B 冷氣 ' + JSON.stringify(ac));
  console.log('B 方塊數', B.length, '\n' + B.map(b => `  ${b.name} pos=${b.pos} size=${b.size}`).join('\n'));
  // 反向繞行結果相同
  const rev = JSON.parse(JSON.stringify(ex.B)), ro = rev.rooms[0], n0 = ro.outline.length; ro.outline = [ro.outline[0], ...ro.outline.slice(1).reverse()]; const map = (e) => n0 - 1 - e; ro.walls.forEach(w => w.edge = map(w.edge)); ro.openings.forEach(o => { const L = Math.hypot(...[0, 1].map(k => ex.B.rooms[0].outline[(o.edge + 1) % n0][k] - ex.B.rooms[0].outline[o.edge][k])); o.offset = L - o.offset - o.width; o.edge = map(o.edge); });
  ok(!validate(rev).errors.length, '反向繞行驗證通過'); const R2 = toBoxes(rev).boxes; let d2 = 0; for (let x = -262.5; x < 4500; x += 75) for (let y = -262.5; y < 3900; y += 75) for (const z of [-75, 500, 1000, 1500, 2125, 2300, 2675]) if (!!B.some(b => inB(b, [x, z, y])) !== !!R2.some(b => inB(b, [x, z, y]))) d2++;
  ok(d2 === 0, 'B 輪廓順逆時針寫,實體範圍相同(不一致 ' + d2 + ')'); }
// --- 缺高度
{ const d = JSON.parse(JSON.stringify(ex.A)); delete d.rooms[0].height; ok(!validate(d).errors.length, '沒寫淨高仍是有效檔案'); ok(toBoxes(d).needHeight === true && !toBoxes(d).boxes.length, '沒寫淨高時要求補值,不自行假設'); ok(toBoxes(d, { height: 2400 }).boxes.length === 6, '補了淨高就能轉'); }
// --- 開口沒寫高度 → 用預設並註記
{ const d = JSON.parse(JSON.stringify(ex.B)); d.rooms[0].openings.forEach(o => { delete o.bottom; delete o.height; }); const r = toBoxes(d); ok(r.notes.length === 2, '兩個開口都註記用了預設值'); ok(!hit(r.boxes, 2100, -120, 1500).length && hit(r.boxes, 2100, -120, 500).length === 1, '窗的預設高度生效'); }
// --- 斜牆與轉角度的實體
{ const d = { schema: 'interior-space', version: 0, units: 'mm', coordinateSystem: 'x-right-y-down-z-up', rooms: [{ outline: [[0, 0], [3000, 0], [3600, 600], [3600, 3000], [0, 3000]], height: 2600 }], solids: [{ kind: 'column', center: [1000, 1000], size: [400, 600], rotation: 30 }, { kind: 'column', center: [2000, 1000], size: [400, 600], rotation: 90 }] };
  ok(!validate(d).errors.length, '斜牆檔案本身有效'); const r = toBoxes(d); ok(r.skipped.length === 3, '略過 3 件(斜牆、地板樓板、轉 30° 的柱):' + r.skipped.join(' / ')); ok(r.boxes.filter(b => /牆/.test(b.name)).length === 4, '其餘 4 面牆照常匯入'); const c = r.boxes.find(b => /柱/.test(b.name)); ok(c && c.size[0] === 600 && c.size[2] === 400, '轉 90° 的柱長寬對調'); }
// --- 錯誤檔案(要被對的規則擋下)
{ const base = () => JSON.parse(JSON.stringify(ex.B)), bad = (name, f, want) => { const d = base(); f(d); const e = validate(d).errors; ok(e.length > 0 && e.some(m => m.includes(want)), `應拒收:${name}(要有「${want}」,實得:${e.join(';') || '無'})`); };
  bad('schema 不對', d => d.schema = 'room-space', 'schema'); bad('version 2', d => d.version = 2, '版本'); bad('version 1(草案期間)', d => d.version = 1, '版本'); bad('units cm', d => d.units = 'cm', 'units'); bad('座標系不對', d => d.coordinateSystem = 'x-right-y-up-z-depth', 'coordinateSystem');
  bad('輪廓交叉', d => { d.rooms[0].outline = [[0, 0], [3000, 3000], [3000, 0], [0, 3000]]; d.rooms[0].walls = []; d.rooms[0].openings = []; }, '交叉'); bad('重複的點', d => d.rooms[0].outline.splice(1, 0, [0, 0]), '不到 1 mm'); bad('只有兩點', d => d.rooms[0].outline = [[0, 0], [1, 1]], '3–200');
  bad('輪廓折回', d => { d.rooms[0].outline = [[0, 0], [3000, 0], [1500, 0], [1500, 2000], [0, 2000]]; d.rooms[0].walls = []; d.rooms[0].openings = []; }, '折回'); bad('輪廓共線重疊', d => { d.rooms[0].outline = [[0, 0], [3000, 0], [3000, 3000], [1000, 3000], [1000, 0]]; d.rooms[0].walls = []; d.rooms[0].openings = []; }, '相碰'); bad('轉角碰到別的邊', d => { d.rooms[0].outline = [[0, 0], [3000, 0], [3000, 3000], [1500, 0], [0, 3000]]; d.rooms[0].walls = []; d.rooms[0].openings = []; }, '相碰');
  bad('edge 超出範圍', d => d.rooms[0].walls[0].edge = 6, 'edge 必須是'); bad('edge 是小數', d => d.rooms[0].walls[0].edge = 1.5, 'edge 必須是'); bad('edge 是負的', d => d.rooms[0].openings[0].edge = -1, 'edge 必須是'); bad('同一面牆寫兩次', d => d.rooms[0].walls.push({ edge: 0, thickness: 100 }), '重複設定'); bad('開口超出牆長', d => d.rooms[0].openings[1].offset = 2000, '超出牆長'); bad('開口重疊', d => d.rooms[0].openings.push({ edge: 0, type: 'door', offset: 2500, width: 900 }), '互相重疊');
  bad('開口頂超出牆高', d => d.rooms[0].openings[0].height = 2000, '超出牆高'); bad('只寫下緣且高過矮牆', d => { d.rooms[0].walls[0].height = 1000; d.rooms[0].openings[0] = { edge: 0, type: 'window', offset: 1200, width: 1800, bottom: 1500 }; }, '不低於牆高'); bad('矮牆高過淨高', d => d.rooms[0].walls[0].height = 3000, '不超過房間淨高');
  bad('type 不認得', d => d.rooms[0].openings[0].type = 'gate', 'type'); bad('實體之間 id 重複', d => d.solids[1].id = 'b1', '重複'); bad('房間與實體 id 重複', d => d.solids[1].id = 'r1', '重複'); bad('開口與實體 id 重複', d => d.solids[1].id = 'w1', '重複'); bad('size 是負的', d => d.solids[0].size = [4200, -300], 'size'); bad('數字是字串', d => d.rooms[0].height = '2600', 'height'); bad('座標超出範圍', d => d.solids[0].center = [200000, 0], 'center'); bad('什麼都沒有', d => { d.rooms = []; d.solids = []; }, '裡面沒有房間'); }
// --- 超過上限
{ const d = { schema: 'interior-space', version: 0, units: 'mm', coordinateSystem: 'x-right-y-down-z-up', solids: Array.from({ length: 301 }, (_, i) => ({ center: [i * 10, 0], size: [5, 5], bottom: 0, height: 100 })) }; ok(!validate(d).errors.length && !!toBoxes(d).error, '超過 300 個方塊整份不匯入'); }
// --- 兩間房共用一道牆:門只寫在其中一間
{ const H0 = { schema: 'interior-space', version: 0, units: 'mm', coordinateSystem: 'x-right-y-down-z-up' };
  const d = { ...H0, rooms: [ { id: 'a', name: '甲', outline: [[0, 0], [3000, 0], [3000, 3000], [0, 3000]], height: 2600, wallThickness: 150, openings: [{ edge: 1, type: 'door', offset: 1000, width: 900, bottom: 0, height: 2100 }] }, { id: 'b', name: '乙', outline: [[3150, 0], [6000, 0], [6000, 3000], [3150, 3000]], height: 2400, wallThickness: 150 } ], solids: [{ kind: 'column', name: '乙的柱', center: [5800, 200], size: [400, 400] }, { kind: 'column', name: '甲的柱', center: [200, 200], size: [400, 400] }] };
  ok(!validate(d).errors.length, '兩間房的檔案有效'); const r = toBoxes(d), S = r.boxes.filter(b => !/柱/.test(b.name));
  ok(!hit(S, 3075, 1450, 1000).length, '共用牆上的門是通的(另一間的牆也被挖開)'); ok(hit(S, 3075, 1450, 2300).length === 1, '門上方有牆'); ok(hit(S, 3075, 500, 1000).length === 1 && hit(S, 3075, 2500, 1000).length === 1, '門兩側有牆,而且只有一份');
  let ov = 0, intr = 0; for (let x = -262.5; x < 6300; x += 75) for (let y = -262.5; y < 3300; y += 75) for (const z of [-75, 50, 1000, 2300, 2450, 2500, 2675]) { const h = hit(S, x, y, z).length; if (h > 1) ov++; if (h && z > 0 && ((x > 0 && x < 3000 && y > 0 && y < 3000 && z < 2600) || (x > 3150 && x < 6000 && y > 0 && y < 3000 && z < 2400))) intr++; }
  ok(ov === 0, '兩間房的牆與樓板互不重疊(重疊取樣點 ' + ov + ')'); ok(intr === 0, '沒有任何牆或樓板長進兩間房的室內(侵入 ' + intr + ')');
  const ca = r.boxes.find(b => b.name === '甲的柱'), cb = r.boxes.find(b => b.name === '乙的柱'); ok(ca.size[1] === 2600 && cb.size[1] === 2400, '沒寫高度的柱用它所在房間的淨高(甲 2600、乙 2400)');
  const one = toBoxes(d, { rooms: [1] }); ok(one.boxes.every(b => !b.name.startsWith('甲・')) && one.boxes.some(b => b.name.startsWith('乙・')), '可以只匯入其中一間'); console.log('兩間房方塊數', r.boxes.length);
  // 矮牆
  const e = JSON.parse(JSON.stringify(d)); e.rooms[0].walls = [{ edge: 3, height: 1000 }]; const re = toBoxes(e); ok(!validate(e).errors.length && hit(re.boxes, -75, 1500, 500).length === 1 && !hit(re.boxes, -75, 1500, 1500).length, '矮牆只到 1000 高');
  // 旋轉 180 / 270 / -90
  const f = { ...H0, solids: [{ center: [0, 0], size: [400, 600], rotation: 180, height: 100 }, { center: [0, 0], size: [400, 600], rotation: 270, height: 100 }, { center: [0, 0], size: [400, 600], rotation: -90, height: 100 }] }, rf = toBoxes(f).boxes;
  ok(rf.length === 3 && rf[0].size[0] === 400 && rf[1].size[0] === 600 && rf[2].size[0] === 600, '旋轉 180 不變、270 與 -90 長寬對調');
  // 同一直線上的轉角,兩段牆厚不同
  const g = { ...H0, rooms: [{ outline: [[0, 0], [1500, 0], [3000, 0], [3000, 3000], [0, 3000]], height: 2600, wallThickness: 150, walls: [{ edge: 1, thickness: 300 }] }] }, rg = toBoxes(g).boxes;
  ok(!validate(g).errors.length && hit(rg, 750, -100, 1000).length === 1 && !hit(rg, 750, -200, 1000).length && hit(rg, 2250, -250, 1000).length === 1 && hit(rg, 2250, -250, -75).length === 1 && !hit(rg, 750, -250, -75).length, '同一直線上兩段不同牆厚,牆與地板都照各自厚度');
  // 比牆厚還窄的凹槽
  const k = { ...H0, rooms: [{ outline: [[0, 0], [1450, 0], [1450, 1000], [1550, 1000], [1550, 0], [3000, 0], [3000, 3000], [0, 3000]], height: 2600, wallThickness: 150 }] }, rk = toBoxes(k).boxes, pk = k.rooms[0].outline; let ik = 0, nk = 0;
  for (let x = 12.5; x < 3000; x += 25) for (let y = 12.5; y < 3000; y += 25) if ((x < 1450 || x > 1550 || y > 1000)) { nk++; if (hit(rk, x, y, 1000).length) ik++; }
  ok(!validate(k).errors.length && ik === 0, `比牆厚還窄的凸牆不會長進室內(取樣 ${nk} 點,侵入 ${ik})`); ok(hit(rk, 1500, 500, 1000).length === 1, '凸牆本身是實心的'); }
// --- 文件範例 C、以及範例 B「讀法」寫的冷氣範圍
{ ok(!!ex.C && !validate(ex.C).errors.length, '範例 C 有效'); const r = toBoxes(ex.C); ok(!r.error && !r.skipped.length && !hit(r.boxes, 3075, 1450, 1000).length && hit(r.boxes, 3075, 1450, 2300).length === 1 && hit(r.boxes, 3075, 500, 1000).length === 1, '範例 C:門只寫在甲,共用牆上的門是通的,牆只有一份');
  const ac = toBoxes(ex.B).boxes.find(b => b.name === '壁掛冷氣'), lo = [0, 1, 2].map(a => ac.pos[a] - ac.size[a] / 2), hi = [0, 1, 2].map(a => ac.pos[a] + ac.size[a] / 2); ok(JSON.stringify([lo, hi]) === JSON.stringify([[3900, 2200, 800], [4200, 2500, 1600]]), '範例 B 冷氣範圍與讀法相同 ' + JSON.stringify([lo, hi])); }
console.log(`\npass ${pass} fail ${fail}`); process.exit(fail ? 1 : 0);
