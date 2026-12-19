// 117A 回歸測試：rv116 dup 組 A116-1～A116-5（frameBuild 重複判斷與分組、cloneMoved 的規則複製）
// 執行（在 scratchpad）：MOD=rv117/A/mod.mjs node rv117/A/tA117.mjs
// 載入 rv117/A/hA117.mjs（含 116B、117A 附加區段的包裝），所以 mrChain 保險也跑得到
import fs from 'fs';
const C = await import(process.env.KIT_URL + 'rv117/A/dup_common.mjs');
const { api, cur, newItem, save, toasts, STK, W, L, box, room, wall, floor, ceil, ids, sig, grp, THREE } = C;
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const M = fs.readFileSync(process.env.MOD, 'utf8');
const lift = (it, A, y0, z0) => { const Q = it.assemblyItems.filter(p => A.has(p.instanceId)), B = box(Q.map(p => W(it, p))), dy = y0 - B.min[1], dz = z0 - B.min[2]; Q.forEach(p => { p.pos = [p.pos[0], p.pos[1] + dy, p.pos[2] + dz]; }); it.fasteners.forEach(f => { if (f.fg && Q.some(p => p.fg === f.fg)) f.pos = [f.pos[0], f.pos[1] + dy, f.pos[2] + dz]; }); };
const plain = (Lx, Wx, mods = '450') => ({ L: Lx, W: Wx, mods, ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } });
const cpCreate = (it, refs, vec, n) => { api.pushUndoSnapshot('複製'); const made = []; for (let i = 1; i <= n; i++) made.push(...api.cloneMoved(it, refs.map(r => ({ r, d: api.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + vec[0] * i, x.d.pos[1] + vec[1] * i, x.d.pos[2] + vec[2] * i] })))); save(); return made; };
const strip = (it, at = false) => { it.assemblyItems.forEach(p => { delete p.fg; delete p.two; if (at) delete p.at; }); it.fasteners.forEach(f => delete f.fg); (it.modRules || []).forEach(r => { delete r.fg; if (at) delete r.at; }); };
const cross = (it, A) => it.modRules.filter(r => { const s = [r.first, r.last, ...(r.rails || []), ...(r.mids || [])]; return s.some(id => A.has(id)) && s.some(id => !A.has(id)); }).length;

// ── A116-1：天花只認 at＝ceil 的那套 ──
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const it = cur();
  ok(it.assemblyItems.every(p => p.at === 'ceil') && it.modRules.every(r => r.at === 'ceil'), 'A116-1 按天花板產生：料和規則都記 at＝ceil');
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 4000)); save();
  ok(cur().assemblyItems.every(p => p.at === 'back') && cur().modRules.every(r => r.at === 'back'), 'A116-1 按後牆產生：記 at＝back');
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(plain(1800, 600)); save();
  ok(cur().assemblyItems.every(p => p.at === 'free') && cur().modRules.every(r => r.at === 'free'), 'A116-1 不按房間的面：記 at＝free');
  ok(/typeof p\.at === 'string' && p\.at\.length <= 12 \? \{ at: p\.at \}/.test(M) && /typeof r\.at === 'string' && r\.at\.length <= 12 \? \{ at: r\.at \}/.test(M), 'A116-1 匯入檔案時保留料、規則的 at'); }
// (1) 吊櫃底板 1900
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(plain(1800, 600)); save(); let it = cur(); const A = ids(it); lift(it, A, 1900, -1500); save();
  const o = ceil(2400), r = api.frameBuild(o); save(); it = cur();
  ok(r !== false && !o._ask, 'A116-1 只有吊櫃底板（離地 1900）時按天花板：不問', o._ask && o._ask.msg);
  ok(it.assemblyItems.filter(p => A.has(p.instanceId)).length === A.size, 'A116-1 吊櫃底板一支都沒少');
  ok(it.assemblyItems.length === A.size + 31, 'A116-1 天花照常產生 31 支', it.assemblyItems.length); }
// (2) 層板 1400
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(plain(1200, 400, '400')); save(); const it = cur(); const A = ids(it); lift(it, A, 1400, -1500); save();
  const o = ceil(2400); api.frameBuild(o); ok(!o._ask, 'A116-1 離地 1400 的層板：按天花板不問', o._ask && o._ask.msg); }
// (3) 天花 2400＋吊櫃 1900 改 2300
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); let it = cur(); const Cc = ids(it);
  api.frameBuild(plain(1800, 600)); save(); it = cur(); const A = new Set([...ids(it)].filter(id => !Cc.has(id))); lift(it, A, 1900, -1500); save();
  const o = ceil(2300); api.frameBuild(o);
  ok(o._ask && /完成面 2400，31 支料、12 片板/.test(o._ask.msg), 'A116-1 天花＋吊櫃：提示只算天花那套（完成面 2400，31 支料、12 片板）', o._ask && o._ask.msg);
  ok(o._ask && !o._ask.w.some(id => A.has(id)), 'A116-1 要刪的料不含吊櫃');
  if (o._ask) { api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); it = cur(); }
  ok(it.assemblyItems.filter(p => Cc.has(p.instanceId)).length === 0 && it.assemblyItems.filter(p => A.has(p.instanceId)).length === A.size, 'A116-1 取代後：舊天花 0 支、吊櫃 7/7'); }
// (4) 舊存檔（沒有 at）：照幾何判斷——蓋住房間的天花會問；吊櫃底板不會
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); let it = cur(); strip(it, true); save(); const n0 = it.assemblyItems.length;
  const o = ceil(2400); api.frameBuild(o); ok(o._ask && /天花骨架/.test(o._ask.msg) && o._ask.nw === n0, 'A116-1 舊存檔（沒有 at、fg）天花：照幾何認得出來，整套算進去', o._ask && o._ask.nw);
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(plain(1800, 600)); save(); it = cur(); const A = ids(it); lift(it, A, 1900, -1500); strip(it, true); save();
  const o2 = ceil(2400); api.frameBuild(o2); ok(!o2._ask, 'A116-1 舊存檔吊櫃底板（只蓋房間 9%）：不當成天花', o2._ask && o2._ask.msg); }
// (5) 用參數產生、搬到高處的大平台（at＝free）：不當成天花
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(plain(3600, 2600, '400')); save(); const it = cur(); const A = ids(it); lift(it, A, 1900, -1450); save();
  const o = ceil(2400); api.frameBuild(o); ok(!o._ask, 'A116-1 閣樓平台（at＝free，離地 1900、蓋住大半房間）：不當成天花', o._ask && o._ask.msg); }

// ── A116-2：舊存檔整套複製 ──
{ newItem({ site: room({ w: 6000 }), stock: STK() }); save(); api.frameBuild(wall('back', 1800)); save(); let it = cur(); strip(it); save(); it = cur();
  const A = ids(it), s0 = sig(it, [...A]), g = grp(it, it.assemblyItems[0]), bA = box(it.assemblyItems.map(p => W(it, p))), dx = bA.max[0] - bA.min[0];
  cpCreate(it, g, [dx, 0, 0], 1); save(); save(); it = cur(); const B = new Set([...ids(it)].filter(id => !A.has(id)));
  ok(it.assemblyItems.length === 14, 'A116-2 舊存檔貼齊複製：料 14 支', it.assemblyItems.length);
  ok(sig(it, [...A]) === s0, 'A116-2 原套位置、長度不變');
  ok(cross(it, A) === 0, 'A116-2 沒有規則同時管兩套');
  const fa = new Set(it.assemblyItems.filter(p => A.has(p.instanceId)).map(p => p.fg)), fb = new Set(it.assemblyItems.filter(p => B.has(p.instanceId)).map(p => p.fg));
  ok(fa.size === 1 && fb.size === 1 && ![...fa][0] === false && [...fa][0] !== [...fb][0], 'A116-2 原套補了一個 fg，複本是另一個', [...fa, ...fb].join(','));
  ok(it.modRules.filter(r => A.has(r.first)).every(r => fa.has(r.fg)) && it.modRules.filter(r => B.has(r.first)).every(r => fb.has(r.fg)), 'A116-2 規則的 fg 和料一致');
  const heads = it.assemblyItems.filter(p => /頭/.test(p.name)); ok(heads.length === 2 && Math.abs(heads[0].pos[0] - heads[1].pos[0]) > 1000, 'A116-2 兩套的頭不重疊', heads.map(p => p.pos[0]).join(','));
  const o = wall('back', 1800); api.frameBuild(o);
  ok(o._ask && o._ask.w.filter(id => A.has(id)).length === 7 && !o._ask.w.some(id => B.has(id)), 'A116-2 在原位再產生：會問，只算原位那 7 支', o._ask && o._ask.w.length);
  if (o._ask) { api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); it = cur(); }
  ok(it.assemblyItems.filter(p => B.has(p.instanceId)).length === 7 && it.assemblyItems.length === 14, 'A116-2 取代後複本 7/7 還在、共 14 支', it.assemblyItems.length); }
// mrChain 保險：複製後再把 fg 全拿掉（模擬更舊的資料），存檔重排仍然各管各的
{ newItem({ site: room({ w: 6000 }), stock: STK() }); save(); api.frameBuild(wall('back', 1800)); save(); let it = cur(); strip(it); save(); it = cur();
  const A = ids(it), s0 = sig(it, [...A]), g = grp(it, it.assemblyItems[0]), bA = box(it.assemblyItems.map(p => W(it, p)));
  cpCreate(it, g, [bA.max[0] - bA.min[0], 0, 0], 1); it = cur(); strip(it); save(); save(); it = cur();
  ok(it.assemblyItems.length === 14 && cross(it, A) === 0 && sig(it, [...A]) === s0, 'A116-2 保險：兩套都沒有 fg 也不串成同一條主料', `${it.assemblyItems.length} 跨套 ${cross(it, A)}`); }
// 保險不影響同一套相鄰兩格共用中間主料（舊存檔、寬 3000 → 3 支主料 2 格；有續接）
for (const Lx of [1800, 4000]) { newItem({ site: room({ w: 9000 }), stock: STK() }); save(); api.frameBuild({ ...wall('back', Lx), W: 3000 }); save(); let it = cur();
  const n0 = it.assemblyItems.length, R0 = it.modRules.map(r => (r.rails || []).length).join(','); strip(it); const s0 = sig(it, [...ids(it)]); save(); save(); it = cur();
  ok(it.assemblyItems.length === n0 && sig(it, [...ids(it)]) === s0 && it.modRules.map(r => (r.rails || []).length).join(',') === R0, `A116-2 保險：舊存檔 ${Lx}×3000（${it.modRules.length} 條規則）重排不變`, `${n0}→${it.assemblyItems.length} rails ${R0}→${it.modRules.map(r => (r.rails || []).length).join(',')}`); }

// ── A116-3：沒有規則也沒有 fg 的料，碰到就併成一套 ──
for (const [nm, mk] of [['後牆', () => wall('back', 4000)], ['左牆', () => wall('left', 3000)], ['地板', () => floor(false)], ['天花', () => ceil(2400)], ['後牆 一面', () => wall('back', 4000, false)]]) {
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(mk()); save(); let it = cur(); it.modRules = []; strip(it); save(); it = cur();
  const A = ids(it), o = mk(); api.frameBuild(o);
  ok(o._ask && o._ask.w.filter(id => A.has(id)).length === A.size, `A116-3 ${nm}（拿掉規則和 fg）：會問，整套 ${A.size} 支都算進去`, o._ask ? o._ask.w.length : '沒問');
  if (o._ask) { api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); }
  ok(cur().assemblyItems.filter(p => A.has(p.instanceId)).length === 0, `A116-3 ${nm}：取代後舊料 0 支`); }
// 牆腳：手動排的後牆和地板互相碰到，不併成一套
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 4000)); save(); let it = cur(); const Wb = ids(it); api.frameBuild(floor(false)); save(); it = cur(); const Fl = new Set([...ids(it)].filter(id => !Wb.has(id)));
  it.modRules = []; strip(it); save();
  const o = wall('back', 4000); api.frameBuild(o);
  ok(o._ask && o._ask.w.filter(id => Wb.has(id)).length === Wb.size && !o._ask.w.some(id => Fl.has(id)), 'A116-3 後牆＋地板（都拿掉規則和 fg）再產生後牆：只算後牆那套，地板不算', o._ask && `${o._ask.w.filter(id => Wb.has(id)).length}/${o._ask.w.filter(id => Fl.has(id)).length}`);
  const o2 = floor(false); api.frameBuild(o2);
  ok(o2._ask && o2._ask.w.filter(id => Fl.has(id)).length === Fl.size && !o2._ask.w.some(id => Wb.has(id)), 'A116-3 再產生地板：只算地板那套', o2._ask && `${o2._ask.w.filter(id => Fl.has(id)).length}/${o2._ask.w.filter(id => Wb.has(id)).length}`);
  const o3 = wall('left', 3000); const r3 = api.frameBuild(o3); ok(r3 !== false && !o3._ask, 'A116-3 再產生左牆（轉角）：不問', o3._ask && o3._ask.msg); }

// ── A116-4：新的落在舊的裡面也算重複；提醒依面分類 ──
for (const [nm, a, b] of [['後牆 4000 → 1500', () => wall('back', 4000), () => wall('back', 1500)], ['後牆 4000 → 2400', () => wall('back', 4000), () => wall('back', 2400)], ['地板 4000×3000 → 2000×1500', () => floor(false), () => ({ ...floor(false), L: 2000, W: 1500 })]]) {
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(a()); save(); const A = ids(cur()); const o = b(), r = api.frameBuild(o);
  ok(r === false && o._ask && o._ask.w.filter(id => A.has(id)).length === A.size, `A116-4 ${nm}：會問，整套算進去`, o._ask ? o._ask.w.length : '沒問'); }
// 轉角：照舊不問，提醒寫「牆腳或轉角」
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 4000)); save(); await wait(2700); toasts.length = 0; const o = floor(false); api.frameBuild(o); save(); await wait(2700);
  const t = toasts.join(' / '); ok(!o._ask && /牆腳或轉角/.test(t) && !/同一面上/.test(t), 'A116-4 後牆→地板：不問，提醒寫牆腳或轉角', t.slice(0, 160)); }
// 同一面上只疊一小段（兩邊都沒過半）：不問，提醒寫「同一面上的舊骨架」
{ newItem({ stock: STK() }); save(); api.frameBuild({ ...plain(1800, 1200), _mv: [0, 0, 0] }); save(); await wait(2700); const A = ids(cur()); toasts.length = 0;
  const o = { ...plain(1800, 1200), _mv: [0, 0, 700] }; api.frameBuild(o); save(); await wait(2700); const t = toasts.join(' / ');
  ok(!o._ask && cur().assemblyItems.length === 2 * A.size, 'A116-4 同一面疊 500（兩邊都沒過半）：不問', o._ask && o._ask.msg);
  ok(/同一面上的舊骨架重疊/.test(t) && !/牆腳或轉角/.test(t), 'A116-4 同一面重疊的提醒不寫牆腳或轉角', t.slice(0, 160)); }

// ── A116-5：舊格式面材（sheet.x／y）複製 ──
for (const rotDeg of [0, 90]) {
  newItem({ stock: STK() }); save(); api.frameBuild({ L: 3000, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: false, plane: { tilt: 0, yaw: 0, spin: 0, roll: false } }); save(); let it = cur();
  it.modRules.forEach(r => { const sh = r.sheet, A = it.assemblyItems.find(p => p.instanceId === r.first); if (!sh || !Array.isArray(sh.off)) return; sh.x = A.pos[0] + sh.off[0]; sh.y = A.pos[1] + sh.off[1]; delete sh.off; }); save(); it = cur();
  const A = ids(it), LA = new Set(it.extraLayers.map(l => l.id)), LP = JSON.stringify(it.extraLayers.map(l => [l.id, l.pos]));
  const rows0 = [...it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...it.extraLayers.map(l => ({ kind: 'layer', id: l.id }))], Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotDeg * Math.PI / 180);
  const rows = rows0.map(r => { const d = api.getObjectData(it, r), v = new THREE.Vector3(...d.pos).applyQuaternion(Q), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...d.rot)).premultiply(Q), 'XYZ'); return { r, d, pos: [v.x + 2000, v.y, v.z + 4000], rot: rotDeg ? [e.x, e.y, e.z] : undefined }; });
  api.pushUndoSnapshot('拖曳複製'); api.cloneMoved(it, rows); save(); it = cur();
  const RB = it.modRules.filter(r => r.sheet && !A.has(r.first)), RA = it.modRules.filter(r => r.sheet && A.has(r.first));
  ok(RB.length && RB.every(r => Array.isArray(r.sheet.off) && !('x' in r.sheet) && !('y' in r.sheet)), `A116-5 ${rotDeg ? '旋轉' : '平移'}複製：複本的面材規則換成 off`);
  ok(RA.every(r => Array.isArray(r.sheet.off) && !('x' in r.sheet)), `A116-5 ${rotDeg ? '旋轉' : '平移'}複製：原套也換成 off`);
  ok(JSON.stringify(it.extraLayers.filter(l => LA.has(l.id)).map(l => [l.id, l.pos])) === LP, `A116-5 ${rotDeg ? '旋轉' : '平移'}複製：原套面材不動（id、位置都一樣）`);
  RB.forEach(r => { r.sig = ''; }); RA.forEach(r => { r.sig = ''; }); save(); it = cur(); // 強迫重排（等同之後拉伸、移動）
  const cw = it.assemblyItems.filter(p => !A.has(p.instanceId)), cb = box(cw.map(p => W(it, p))), cl = it.extraLayers.filter(l => RB.some(r => (r.layerIds || []).includes(l.id))).map(l => L(it, l));
  const inside = cl.filter(e => e.min[0] >= cb.min[0] - 1 && e.max[0] <= cb.max[0] + 1 && e.min[2] >= cb.min[2] - 1 && e.max[2] <= cb.max[2] + 1).length;
  ok(cl.length === 4 && inside === 4, `A116-5 ${rotDeg ? '旋轉' : '平移'}複製後重排：複本面材 4/4 落在複本骨架上`, `${inside}/${cl.length}`);
  const ab = box(it.assemblyItems.filter(p => A.has(p.instanceId)).map(p => W(it, p))), al = it.extraLayers.filter(l => RA.some(r => (r.layerIds || []).includes(l.id))).map(l => L(it, l));
  ok(al.length === 4 && al.every(e => e.min[0] >= ab.min[0] - 1 && e.max[0] <= ab.max[0] + 1 && e.min[2] >= ab.min[2] - 1 && e.max[2] <= ab.max[2] + 1), `A116-5 ${rotDeg ? '旋轉' : '平移'}：原套重排後面材仍在原套骨架上`); }

// 拖曳複製（gzCopy）：原件已經被拖到新位置（d.pos），另給原本的 p0；複製完原件放回 p0
{ newItem({ stock: STK() }); save(); api.frameBuild({ L: 3000, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: false, plane: { tilt: 0, yaw: 0, spin: 0, roll: false } }); save(); let it = cur();
  it.modRules.forEach(r => { const sh = r.sheet, A = it.assemblyItems.find(p => p.instanceId === r.first); if (!sh || !Array.isArray(sh.off)) return; sh.x = A.pos[0] + sh.off[0]; sh.y = A.pos[1] + sh.off[1]; delete sh.off; }); save(); it = cur();
  const A = ids(it), want = it.modRules.filter(r => r.sheet).map(r => { const H = it.assemblyItems.find(p => p.instanceId === r.first); return [r.sheet.x - H.pos[0], r.sheet.y - H.pos[1], 0]; });
  const rows = [...it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...it.extraLayers.map(l => ({ kind: 'layer', id: l.id }))].map(r => { const d = api.getObjectData(it, r), p0 = [...d.pos]; d.pos = [p0[0] + 2000, p0[1], p0[2] + 4000]; return { r, d, p0 }; });
  api.pushUndoSnapshot('拖曳複製'); api.cloneMoved(it, rows.map(x => ({ r: x.r, d: x.d, p0: x.p0, pos: [...x.d.pos] }))); rows.forEach(x => { x.d.pos = [...x.p0]; }); save(); it = cur();
  const RA = it.modRules.filter(r => r.sheet && A.has(r.first)), RB = it.modRules.filter(r => r.sheet && !A.has(r.first));
  ok(JSON.stringify(RA.map(r => r.sheet.off.map(v => Math.round(v * 10) / 10))) === JSON.stringify(want.map(o => o.map(v => Math.round(v * 10) / 10))), 'A116-5 拖曳複製：原套用原本的位置換算 off', JSON.stringify(RA.map(r => r.sheet.off)));
  RA.concat(RB).forEach(r => { r.sig = ''; }); save(); it = cur();
  const inB = (Aset, R) => { const b = box(it.assemblyItems.filter(p => Aset(p.instanceId)).map(p => W(it, p))), ls = it.extraLayers.filter(l => R.some(r => (r.layerIds || []).includes(l.id))).map(l => L(it, l)); return ls.length === 4 && ls.every(e => e.min[0] >= b.min[0] - 1 && e.max[0] <= b.max[0] + 1 && e.min[2] >= b.min[2] - 1 && e.max[2] <= b.max[2] + 1); };
  ok(inB(id => A.has(id), RA) && inB(id => !A.has(id), RB), 'A116-5 拖曳複製後重排：原套、複本的面材都在各自的骨架上'); }

console.log(`tA117 pass ${P} fail ${F}`);
