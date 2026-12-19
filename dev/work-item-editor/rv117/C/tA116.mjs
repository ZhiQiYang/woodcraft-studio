// 116A 回歸測試（rv115 對抗審查 frame F1～F10、hang F-2）——117C 副本：C116-4 之後，取代時加吊筋自動開的「封板」變空也一起拿掉（原本只拿掉「吊筋」，預期步驟數少 1，現在少 2）
// 執行：MOD=rv116/A/mod.mjs node <KIT>/rv116/A/tA116.mjs
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv117/C/mod.mjs';
import fs from 'fs';
const H = await import('../../rv116/A/hA.mjs');
const { api, cur, newItem, save, S, toasts, FD, THREE } = H;
const M = fs.readFileSync(process.env.MOD, 'utf8');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (beams = [], w = 4000, d = 3000, h = 2600) => { const T = 150, X = w / 2, Z = d / 2;
  const s = [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 }));
  beams.forEach((b, i) => { const yb = b.yb ?? 2100, wd = b.wd ?? 300, nm = 'RC 樑' + (i ? i + 1 : ''); if (b.side === 'back') s.push(bx(nm, b.from ?? -X, yb, -Z, b.to ?? X, h, -Z + wd)); if (b.side === 'mid') s.push(bx(nm, -X, yb, -wd / 2, X, h, wd / 2)); }); return s; };
const STK = (w = 915, d = 1830, h = 6) => [{ id: 'st', name: '矽酸鈣板', w, h, d, qty: 1, color: '#ffffff' }];
const W = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId }), hitBox = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
const SB = it => it.site.filter(x => !x.hide).map(x => ({ n: x.name, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
const inSite = (it, P) => P.filter(p => SB(it).some(w => hitBox(W(it, p), w))).length;
const ext = (it, k, L) => { const E = (L || it.assemblyItems).map(p => W(it, p)); return [Math.min(...E.map(e => e.min[k])), Math.max(...E.map(e => e.max[k]))]; };
const ceil = (atH = 2400, extra = {}, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...extra } });
const wall = (at, L, two) => ({ L, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: { back: 0, front: 180, left: 90, right: -90 }[at], spin: 90, roll: false, at, ...(two === undefined ? {} : { two }) } });
const floor = (st, two) => ({ L: 4000, W: 3000, ...(st ? { st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false } : { mods: '450' }), sub: 0, ra: 'r', rb: 'r', fx: false, plane: { tilt: 0, yaw: 0, spin: 90, roll: false, at: 'floor', ...(two === undefined ? {} : { two }) } });
const ids = it => new Set(it.assemblyItems.map(p => p.instanceId));
const sel = L => { S.appState.selectedObjs = L; };

// ── F1：做另一面牆或地板，不當成重複；真的重複還是會問 ──
for (const [first, second, nm] of [[() => wall('back', 4000), () => floor(false), '後牆→地板'], [() => wall('left', 3000), () => floor(true), '左牆→地板(面材)'], [() => floor(false), () => wall('back', 4000), '地板→後牆'], [() => wall('back', 4000), () => wall('left', 3000), '後牆→左牆'], [() => wall('back', 4000), () => ceil(2400), '後牆→天花']]) {
  for (const two of [undefined, false]) {
    newItem({ site: room(), stock: STK() }); save(); const a = first(); if (two === false) a.plane.two = false; api.frameBuild(a); save(); const A = ids(cur());
    const b = second(); if (two === false) b.plane.two = false; const r = api.frameBuild(b); save();
    ok(r !== false && !b._ask, `F1 ${nm}（${two === false ? '一面' : '自動'}）：不問重複、直接產生`, b._ask && b._ask.msg);
    ok([...A].every(id => cur().assemblyItems.some(p => p.instanceId === id)), `F1 ${nm}：第一套一支都沒少`);
  }
}
for (const [mk, nm] of [[() => wall('back', 4000), '後牆→後牆'], [() => floor(false), '地板→地板'], [() => wall('left', 3000, false), '左牆→左牆（一面）']]) {
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(mk()); save(); const n0 = cur().assemblyItems.length; const o = mk(); const r = api.frameBuild(o);
  ok(r === false && o._ask && o._ask.nw === n0, `F1 ${nm}：真的重複 → 問，算出整套 ${n0} 支`, o._ask && o._ask.nw);
  api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); ok(cur().assemblyItems.length === n0, `F1 ${nm}：取代後還是一套`, cur().assemblyItems.length);
}
{ // 牆改窄（同一面、過半被蓋住）→ 問
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 4000)); save(); const A = ids(cur()); const o = wall('back', 3000); api.frameBuild(o);
  ok(!!o._ask, 'F1 同一面牆改窄 → 問'); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); ok(![...A].some(id => cur().assemblyItems.some(p => p.instanceId === id)), 'F1 同一面牆改窄 → 舊的整套刪光'); }
{ // 牆腳重疊：產生後提醒
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 4000, false)); save(); toasts.length = 0; api.frameBuild(floor(false, false)); save(); await wait(2700);
  ok(toasts.some(t => /支料和旁邊的骨架重疊（牆腳或轉角），現場要截掉一邊/.test(t)), 'F1 牆腳有料重疊 → 產生後提醒', toasts.join('|')); }

// ── F2：複製給新的 fg；整套複製時規則跟著複製 ──
{ newItem({ site: room([], 6000, 3000), stock: STK() }); save(); api.frameBuild(wall('back', 1800)); save(); const A = cur().assemblyItems.slice(), fgA = A[0].fg, nR = cur().modRules.length;
  sel(A.map(p => ({ kind: 'wood', id: p.instanceId }))); api.duplicateSelectedObjects(); const B = cur().assemblyItems.filter(p => !A.includes(p));
  ok(B.length === A.length && B.every(p => p.fg && p.fg !== fgA) && new Set(B.map(p => p.fg)).size === 1, 'F2 Ctrl D 整套複製：複本共用一個新的 fg', JSON.stringify([...new Set(B.map(p => p.fg))]));
  const BI = new Set(B.map(p => p.instanceId)), NR = cur().modRules.slice(nR);
  ok(NR.length === nR && NR.every(r => [r.first, r.last, ...(r.rails || []), ...(r.mids || [])].every(id => BI.has(id)) && r.fg === B[0].fg), 'F2 整套複製：規則也複製一份、指到複本', NR.length + '/' + nR);
  const pos0 = JSON.stringify(B.map(p => p.pos)); save(); ok(JSON.stringify(cur().assemblyItems.filter(p => BI.has(p.instanceId)).map(p => p.pos)) === pos0 && cur().assemblyItems.length === 2 * A.length, 'F2 存檔後複本位置、支數不變（規則沒有亂排）');
  // 複本搬到原本那套右邊緊貼，在原位再產生一次 → 只問原位那一套，取代後複本整套都在
  const dx = ext(cur(), 0, A)[1] - ext(cur(), 0, A)[0] - 60; cur().assemblyItems.filter(p => BI.has(p.instanceId)).forEach(p => { p.pos = [p.pos[0] + dx, p.pos[1], p.pos[2] - 60]; });
  const o = wall('back', 1800); api.frameBuild(o); const d = o._ask;
  ok(d && d.nw === A.length && !d.w.some(id => BI.has(id)), 'F2 原位再產生：只算原位那一套（不含複本）', d && [d.nw, d.w.filter(id => BI.has(id)).length]);
  api.frameBuild({ ...o, dup: 'replace', _del: d }); ok([...BI].every(id => cur().assemblyItems.some(p => p.instanceId === id)), 'F2 取代後複本整套都在'); }
{ // 只複製一部分：新的 fg、不帶規則；兩次複製各自不同 fg
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(wall('back', 1800)); save(); const A = cur().assemblyItems.slice(), nR = cur().modRules.length, rail = A.find(p => /^主料/.test(p.name));
  const c1 = api.cloneMoved(cur(), [{ r: { kind: 'wood', id: rail.instanceId }, d: rail, pos: [rail.pos[0], rail.pos[1], rail.pos[2] + 300] }]), c2 = api.cloneMoved(cur(), [{ r: { kind: 'wood', id: rail.instanceId }, d: rail, pos: [rail.pos[0], rail.pos[1], rail.pos[2] + 600] }]);
  const g1 = api.getObjectData(cur(), c1[0]).fg, g2 = api.getObjectData(cur(), c2[0]).fg;
  ok(g1 && g2 && g1 !== rail.fg && g2 !== rail.fg && g1 !== g2 && cur().modRules.length === nR, 'F2 複製一支：新的 fg、不帶規則；每次複製各自一個 fg'); }
{ // 整套旋轉複製（拖曳複製按 R）：面材規則的偏移跟著轉，存檔後面材落在複本上
  newItem({ site: [], stock: STK() }); save(); api.frameBuild({ L: 3000, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: true, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } }); save();
  const it = cur(), nL = it.extraLayers.length, rows0 = [...it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...it.extraLayers.map(l => ({ kind: 'layer', id: l.id }))], Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), off = [0, 0, 4000];
  const rows = rows0.map(r => { const d = api.getObjectData(it, r), v = new THREE.Vector3(...d.pos).applyQuaternion(Q), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...d.rot)).premultiply(Q), 'XYZ'); return { r, d, pos: [v.x + off[0], v.y + off[1], v.z + off[2]], rot: [e.x, e.y, e.z] }; });
  const made = api.cloneMoved(it, rows); save(); const cw = made.filter(r => r.kind === 'wood').map(r => api.getObjectData(cur(), r)).filter(Boolean), box = { min: [0, 1, 2].map(k => Math.min(...cw.map(p => W(cur(), p).min[k]))), max: [0, 1, 2].map(k => Math.max(...cw.map(p => W(cur(), p).max[k]))) };
  const L2 = cur().extraLayers.map(l => api.objExtent(cur(), { kind: 'layer', id: l.id })).filter(e => e.min[2] > 1000);
  ok(cur().extraLayers.length === 2 * nL && L2.length === nL && L2.every(e => e.min[0] >= box.min[0] - 1 && e.max[0] <= box.max[0] + 1 && e.min[2] >= box.min[2] - 1 && e.max[2] <= box.max[2] + 1), 'F2 旋轉複製：面材跟著轉、落在複本範圍裡', cur().extraLayers.length + ' ' + L2.length); }

// ── F3：取代時舊的整套刪乾淨（不留在樑裡） ──
{ newItem({ site: room([{ side: 'back', yb: 2100 }]), stock: STK() }); save(); const o0 = ceil(2400); api.frameBuild(o0); api.frameBuild(api.fbBeamGo(o0, 'keep')); save(); const old = ids(cur());
  const ob = ceil(2400, { bm: 'b', trim: { x0: -2000, x1: 2000, z0: -1200, z1: 1500 } }, { W: 2700 }); api.frameBuild(ob); ok(ob._ask && ob._ask.nw === old.size, 'F3 天花照填的做 → 做到樑邊：算出整套', ob._ask && ob._ask.nw);
  api.frameBuild({ ...ob, dup: 'replace', _del: ob._ask }); save(); const rem = cur().assemblyItems.filter(p => old.has(p.instanceId));
  ok(rem.length === 0 && inSite(cur(), cur().assemblyItems) === 0, 'F3 取代後舊料 0 支、沒有料留在樑裡', rem.map(p => p.name).join());
  ok(!(cur().modRules || []).some(r => [r.first, r.last, ...(r.rails || [])].some(id => !cur().assemblyItems.some(p => p.instanceId === id))), 'F3 沒有規則指到刪掉的料'); }
for (const legacy of [true, false]) { newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save();
  if (legacy) { cur().assemblyItems.forEach(p => { delete p.fg; delete p.two; }); cur().fasteners.forEach(f => delete f.fg); (cur().modRules || []).forEach(r => delete r.fg); save(); }
  const old = ids(cur()), fx0 = new Set(cur().fasteners.map(f => f.id)); const o = ceil(2400, {}, { W: 2700 }); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save();
  ok(!!o._ask && !cur().assemblyItems.some(p => old.has(p.instanceId)), `F3 ${legacy ? '舊存檔（沒有 fg）' : '新存檔'}：總寬 3000→2700 取代後舊料 0 支`, cur().assemblyItems.filter(p => old.has(p.instanceId)).length);
  ok(!cur().fasteners.some(f => fx0.has(f.id)), `F3 ${legacy ? '舊存檔' : '新存檔'}：舊的固定點也刪掉`); }

// ── F4：降到樑下 → 做到樑邊，要問；提示寫舊的完成面 ──
{ newItem({ site: room([{ side: 'back', yb: 2100 }]), stock: STK() }); save(); const o0 = ceil(2400); api.frameBuild(o0); api.frameBuild(api.fbBeamGo(o0, 'a')); save(); const n0 = cur().assemblyItems.length, l0 = cur().extraLayers.length;
  const ob = ceil(2400, { bm: 'b', trim: { x0: -2000, x1: 2000, z0: -1200, z1: 1500 } }, { W: 2700 }); const r = api.frameBuild(ob);
  ok(r === false && ob._ask && /這間房已經有一套天花骨架（完成面 2040，31 支料、12 片板）/.test(ob._ask.msg), 'F4 換做法（a→b）會問，寫舊的完成面', ob._ask && ob._ask.msg);
  ok(cur().assemblyItems.length === n0 && cur().extraLayers.length === l0, 'F4 問的時候不動舊的');
  api.frameBuild({ ...ob, dup: 'replace', _del: ob._ask }); save(); ok(cur().assemblyItems.every(p => p.pos[1] > 2300) && cur().extraLayers.length < 2 * l0, 'F4 取代後只剩新的一層', cur().assemblyItems.length + '/' + cur().extraLayers.length); }
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const o = ceil(2200); api.frameBuild(o); ok(!!o._ask, 'F4 只改完成面高度也會問'); }

// ── F5：樑沒有跨滿整面牆 → 做到樑邊反灰並說明 ──
for (const [from, to, full] of [[-2000, 2000, true], [-2000, 0, false], [-500, 500, false], [1200, 2000, false]]) {
  newItem({ site: room([{ side: 'back', yb: 2100, from, to }]), stock: STK() }); save(); const P2 = api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400);
  ok(full ? P2.b.ok : !P2.b.ok && /沒有跨滿整面牆/.test(P2.b.why) && P2.def === 'a', `F5 樑 x ${from}～${to}：做到樑邊${full ? '可以用' : '不能用、寫原因、預設降到樑下'}`, P2.b.why);
  const o = ceil(2400); api.frameBuild(o); ok(o._beam && !!o._beam.b.ok === full, `F5 樑 x ${from}～${to}：產生時問的框也一樣`); }

// ── F6：水平面固定水平轉向 0，主料走向決定方向，和選單字一樣 ──
{ const lab = v => new RegExp(`<option value="${v}">([^<]*)</option>`).exec(M.slice(M.indexOf('id="${px}-spin"')))?.[1];
  for (const [w, d] of [[4000, 3000], [3000, 4000]]) { newItem({ site: room([], w, d), stock: STK() }); save();
    const h = api.roomFillHtml('m-sf'), rf = at => new RegExp(`data-rf="m-sf\\|${at}\\|([^"]*)"`).exec(h)[1].split('|').map(Number);
    for (const at of ['ceil', 'floor']) { const [L, Wd, tilt, yaw, spin] = rf(at); ok(yaw === 0 && spin === (w >= d ? 90 : 0) && L === Math.max(w, d), `F6 ${w}×${d} 按${at === 'ceil' ? '天花板' : '地板'}：水平轉向 0、主料走向 ${w >= d ? 90 : 0}`, [L, Wd, tilt, yaw, spin].join());
      newItem({ site: room([], w, d), stock: STK() }); save(); api.frameBuild({ ...ceil(2400, { tilt, yaw, spin, at }, { L, W: Wd }) }); save();
      const r = cur().assemblyItems.find(p => /^主料/.test(p.name) && !p.spOff), e = W(cur(), r), alongX = e.max[0] - e.min[0] > e.max[2] - e.min[2];
      ok(alongX === (w >= d) && (/^左右向/.test(lab(String(spin))) === alongX), `F6 ${w}×${d} ${at}：選單「${lab(String(spin))}」和主料實際方向一致`, alongX ? '沿 x' : '沿 z');
      const ex = [ext(cur(), 0), ext(cur(), 2)]; ok(ex[0][0] >= -w / 2 - 0.5 && ex[0][1] <= w / 2 + 0.5 && ex[1][0] >= -d / 2 - 0.5 && ex[1][1] <= d / 2 + 0.5, `F6 ${w}×${d} ${at}：骨架在房間裡`, JSON.stringify(ex)); } }
  ok(JSON.stringify(api.rfBmFlat(4000, 2700, '90', '0')) === '[4000,2700,0,90]' && JSON.stringify(api.rfBmFlat(4000, 2700, '0', '90')) === '[4000,2700,0,90]' && JSON.stringify(api.rfBmFlat(4000, 2700, '0', '0')) === '[2700,4000,0,0]' && JSON.stringify(api.rfBmFlat(4000, 2700)) === '[4000,2700,0,90]', 'F6 rfBmFlat：照目前主料方向、水平轉向固定 0');
  newItem({ site: room([{ side: 'back', yb: 2100 }]), stock: STK() }); save(); const o = ceil(2400); api.frameBuild(o); const ob = api.fbBeamGo(o, 'b');
  ok(ob.plane.yaw === 0 && ob.plane.spin === 90 && ob.L === 4000 && ob.W === 2700, 'F6 做到樑邊：水平轉向 0、左右向 90', JSON.stringify([ob.L, ob.W, ob.plane.yaw, ob.plane.spin]));
  ok(/\(\?:pl\|tilt\|yaw\)\$\/\.exec\(e\.target\.id/.test(M) && !/\(\?:pl\|tilt\|yaw\|spin\)\$/.test(M), 'F6 改主料走向不再清掉「做在房間的」');
  // 改主料走向：已指定房間的面時，總長總寬對調
  const blk = M.slice(M.indexOf('/* ── 116A. 改主料走向'), M.indexOf('\n', M.indexOf("document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-spin$/")) + 1), L = [], els = {}, el = (id, v) => (els[id] = { id, value: v });
  new Function('document', blk)({ addEventListener: (t, f) => L.push(f), getElementById: id => els[id] || null });
  el('m-fg-at', 'ceil'); el('m-fg-l', '4000'); el('m-fg-w', '3000'); el('m-fg-spin', '0'); L.forEach(f => f({ type: 'input', target: els['m-fg-spin'] }));
  ok(els['m-fg-l'].value === '3000' && els['m-fg-w'].value === '4000', 'F6 天花改前後向：總長總寬對調');
  els['m-fg-at'].value = ''; L.forEach(f => f({ type: 'input', target: els['m-fg-spin'] })); ok(els['m-fg-l'].value === '4000' && els['m-fg-w'].value === '3000', 'F6 沒指定房間的面：也對調（118I 改：第六輪回報②）'); }

// ── F7：明選一面＋按牆或地板：骨架貼齊牆面／地面，補強料夾中間 ──
for (const at of ['back', 'front', 'left', 'right', 'floor']) for (const mode of ['mods', 'st']) {
  newItem({ site: room(), stock: STK() }); save(); toasts.length = 0; const o = at === 'floor' ? floor(mode === 'st', false) : { ...wall(at, ['left', 'right'].includes(at) ? 3000 : 4000, false), ...(mode === 'st' ? { st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, mods: undefined } : {}) };
  api.frameBuild(o); save(); const it = cur(), R = api.roomBox(it), main = it.assemblyItems.filter(p => !p.spOff), sp = it.assemblyItems.filter(p => p.spOff);
  const g = { back: ext(it, 2, main)[0] - R.z0, front: R.z1 - ext(it, 2, main)[1], left: ext(it, 0, main)[0] - R.x0, right: R.x1 - ext(it, 0, main)[1], floor: ext(it, 1, main)[0] - R.y0 }[at];
  const ax = { back: 2, front: 2, left: 0, right: 0, floor: 1 }[at], mm = ext(it, ax, main);
  ok(Math.abs(g) < 0.3, `F7 ${at} ${mode} 一面：骨架貼齊`, g);
  ok(sp.length > 0 && sp.every(p => { const e = W(it, p); return e.min[ax] >= mm[0] - 0.3 && e.max[ax] <= mm[1] + 0.3; }), `F7 ${at} ${mode} 一面：補強料夾在中間、兩面齊平`, sp.length);
  ok(inSite(it, it.assemblyItems) === 0, `F7 ${at} ${mode}：不穿牆、不穿地`);
  ok(/因為背面碰到「(後牆|前牆|左牆|右牆|地面)/.test(toasts.join('|')), `F7 ${at} ${mode}：提示寫原因`, toasts.join('|').slice(0, 160)); }
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400, { two: false })); save(); const sp = cur().assemblyItems.filter(p => p.spOff); ok(sp.length && sp.every(p => p.spOff[1] > 20), 'F7 天花一面、沒頂到樓板：補強料照舊放背面'); }

// ── F8：只有明選兩面才標 two ──
for (const [two, want] of [[undefined, 0], [false, 0], [true, 1]]) { newItem({ site: room([], 6000, 6000), stock: STK() }); save(); api.frameBuild({ ...wall('back', 2000, two) }); save();
  const n = cur().assemblyItems.filter(p => p.two).length; ok(want ? n === cur().assemblyItems.length : n === 0, `F8 ${two === undefined ? '自動' : two ? '兩面' : '一面'}：two 標記 ${n}/${cur().assemblyItems.length}`); }

// ── F9：每片面材內再分：不用再分就不帶入 ──
{ const el = (id, x = {}) => (FD[id] = { id, value: '', checked: false, hidden: false, disabled: false, textContent: '', dataset: {}, ...x }), px = 'm-sf';
  const setup = (w, d, dir) => { Object.keys(FD).forEach(k => { if (!k.startsWith('__')) delete FD[k]; }); el(px + '-tilt', { value: '180' }); el(px + '-at', { value: 'ceil' }); el(px + '-sub'); el(px + '-gap', { value: '2' }); el(px + '-dir', { value: dir }); el(px + '-st', { value: 'st', selectedOptions: [{ dataset: { big: String(Math.max(w, d)), small: String(Math.min(w, d)), h: '9' } }] }); el(px + '-ath', { value: '2400' }); };
  for (const [w, d, dir, want] of [[915, 1830, 'long', '366.4'], [915, 1830, 'cross', '305.7'], [120, 1820, 'cross', ''], [300, 600, 'cross', ''], [300, 300, 'long', '']]) {
    newItem({ site: room(), stock: [{ id: 'st', name: '板', w, h: 9, d, qty: 1, color: '#fff' }] }); save(); setup(w, d, dir); api.plSync(px);
    ok(FD[px + '-sub'].value === want, `F9 ${w}×${d} ${dir}：帶入「${want || '空白'}」`, FD[px + '-sub'].value); toasts.length = 0;
    ok(api.frameBuild(ceil(2400, {}, { sub: Number(FD[px + '-sub'].value) || 0, dir, L: 3600, W: 2400 })) !== false, `F9 ${w}×${d} ${dir}：能產生`, toasts.join('|')); }
  newItem({ site: room(), stock: STK() }); setup(915, 1830, 'long'); api.plSync(px); FD[px + '-st'].selectedOptions = [{ dataset: { big: '1820', small: '120', h: '9' } }]; FD[px + '-dir'].value = 'cross'; api.plSync(px);
  ok(FD[px + '-sub'].value === '' && !FD[px + '-sub'].dataset.auto, 'F9 換成小面材：之前自動帶的清掉'); }

// ── F10：只是問一下，復原、重做歷史不變 ──
{ const hs = () => { const h = S.hist.I; return JSON.stringify({ u: h.undo.map(e => [e.label, e.data.length, e.prevRedo ? e.prevRedo.length : -1]), r: h.redo.map(e => [e.label, e.data.length]) }); };
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); for (let i = 0; i < 60; i++) { api.pushUndoSnapshot('x' + i); cur().notes.push('n' + i); save(); }
  api.performUndo(); const h0 = hs(), s0 = JSON.stringify(cur()), o = ceil(2400); ok(api.frameBuild(o) === false && !!o._ask, 'F10 滿 50 步：問重複');
  ok(hs() === h0 && JSON.stringify(cur()) === s0, 'F10 滿 50 步：問完復原、重做歷史和工項都不變');
  newItem({ site: room([{ side: 'back', yb: 2100 }]), stock: STK() }); save(); api.pushUndoSnapshot('y'); cur().notes.push('y'); save(); api.performUndo(); const h1 = hs(); const ob = ceil(2400); api.frameBuild(ob);
  ok(!!ob._beam && hs() === h1, 'F10 問樑：復原、重做歷史不變（重做那一步還在）');
  newItem({ site: room([{ side: 'back', yb: 2100 }]), stock: STK() }); save(); api.frameBuild(ceil(2050)); save(); ok(S.hist.I.undo.length === 1, 'F10 補強料重做（_re）只留一個復原點', S.hist.I.undo.length); }

// ── hang F-2：取代時一起刪吊筋、空的「吊筋」步驟；提示算進吊筋組數 ──
for (const [tag, o2] of [['同參數', {}], ['副骨 300', { sub: 300 }], ['完成面 2390', { atH: 2390 }]]) {
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400, {}, { sub: 366.4 })); save(); const all = () => cur().assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId }));
  const g = api.hgrAdd(cur(), all()); const nh = g.n; ok(nh > 0 && S.appState.activeSubStepId === g.step, `F-2 ${tag}：加了 ${nh} 組吊筋，停在「吊筋」那一步`);
  const o = ceil(o2.atH || 2400, {}, { sub: o2.sub || 366.4 }); api.frameBuild(o);
  ok(o._ask && o._ask.nh === nh && new RegExp(`${nh} 組吊筋`).test(o._ask.msg), `F-2 ${tag}：問的提示算進 ${nh} 組吊筋`, o._ask && o._ask.msg);
  const steps0 = cur().assemblySteps.length; toasts.length = 0; api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); const it = cur();
  ok(!it.assemblyItems.some(p => api.hgrIs(it, p)), `F-2 ${tag}：吊筋全部刪掉`); ok(!it.cutRequests.some(c => /^吊筋/.test(c.name || '')), `F-2 ${tag}：吊筋加工件也清掉`);
  ok(it.assemblySteps.length === steps0 - 2 && !it.assemblySteps.some(x => x.title === '吊筋' || x.title === '封板'), `F-2 ${tag}：空的「吊筋」和「封板」步驟都拿掉（117C C116-4）`, it.assemblySteps.map(x => x.title).join(','));
  ok(it.assemblyItems.every(p => it.assemblySteps.some(x => x.id === p.stepId)) && it.assemblySteps.some(x => x.id === S.appState.activeSubStepId), `F-2 ${tag}：新骨架放在還在的步驟`);
  ok(/已取代舊的那套（刪掉 \d+ 支料、12 片板、\d+ 組吊筋）；新的主骨要吊的話，點主骨再按「加吊筋」/.test(toasts.join('|')), `F-2 ${tag}：完成提示寫吊筋組數`, toasts.join('|').slice(-120));
  const g2 = api.hgrAdd(it, all()); ok(g2.n > 0, `F-2 ${tag}：取代後可以重新加吊筋`, g2.msg);
  api.performUndo(); api.performUndo(); ok(cur().assemblyItems.filter(p => api.hgrIs(cur(), p)).length === 2 * nh && cur().assemblySteps.some(x => x.title === '吊筋'), `F-2 ${tag}：復原取代 → 吊筋和步驟都回來`); }
{ // 「吊筋」步驟還有別套的吊筋：步驟留著
  newItem({ site: room([], 8000, 3000), stock: STK() }); save(); api.frameBuild(ceil(2400, {}, { L: 3600, sub: 366.4 })); save(); const A = cur().assemblyItems.slice(); A.forEach(p => { p.pos[0] -= 2000; }); cur().fasteners.forEach(f => { f.pos[0] -= 2000; }); cur().extraLayers.forEach(l => { l.pos[0] -= 2000; }); save();
  api.hgrAdd(cur(), A.map(p => ({ kind: 'wood', id: p.instanceId })));
  const o = ceil(2400, {}, { L: 3600, sub: 366.4 }); o.plane.trim = { x0: 0, x1: 4000, z0: -1500, z1: 1500 }; api.frameBuild(o); save(); const B = cur().assemblyItems.filter(p => !A.includes(p) && !api.hgrIs(cur(), p)); api.hgrAdd(cur(), B.map(p => ({ kind: 'wood', id: p.instanceId }))); save();
  const nAll = cur().assemblyItems.filter(p => api.hgrIs(cur(), p)).length, o3 = ceil(2400, {}, { L: 3600, sub: 366.4 }); o3.plane.trim = { x0: 0, x1: 4000, z0: -1500, z1: 1500 }; api.frameBuild(o3);
  ok(o3._ask && o3._ask.nh > 0 && o3._ask.nh * 2 < nAll, 'F-2 兩套天花：只算右邊那套的吊筋', o3._ask && [o3._ask.nh, nAll]);
  api.frameBuild({ ...o3, dup: 'replace', _del: o3._ask }); save(); ok(cur().assemblySteps.some(x => x.title === '吊筋') && cur().assemblyItems.filter(p => api.hgrIs(cur(), p)).length === nAll - 2 * o3._ask.nh, 'F-2 另一套的吊筋還在、「吊筋」步驟留著'); }

console.log(`tA116 pass ${P} fail ${F}`); process.exit(0);
