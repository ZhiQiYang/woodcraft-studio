// 115A 驗證：MOD=rv115/A/mod.mjs node rv115/A/tA.mjs（在 scratchpad 資料夾執行）
process.chdir(process.env.KIT_DIR);
import fs from 'fs';
const H = await import('../../rv113/h113.mjs');
const { api, cur, newItem, save, S, toasts, THREE } = H;
const M = fs.readFileSync(process.env.MOD || 'rv115/A/mod.mjs', 'utf8');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600, beam = true) => { const T = 150, X = w / 2, Z = d / 2; const s = [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 })); if (beam) s.push(bx('RC 樑', -X, h - 500, -Z, X, h, -Z + 300)); return s; };
const STK = () => [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
const W = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId }), hitBox = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
const SB = it => it.site.filter(x => !x.hide).map(x => ({ n: x.name, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
const sig = it => JSON.stringify({ parts: it.assemblyItems.length, sp: it.assemblyItems.filter(p => p.spOff).length, cuts: it.cutRequests.filter(c => c.qty > 0).map(c => c.targetLength + 'x' + c.qty).sort().join(' '), raw: it.rawMaterials.map(r => r.qty).join(), stock: (it.stock || []).map(s => s.qty).join(), layers: it.extraLayers.length, rules: (it.modRules || []).length, fx: it.fasteners.length });
const ceil = (atH = 2400, extra = {}, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...extra } });
const hist = () => S.hist.I || { undo: [], redo: [] };

// ── #1 重按產生骨架：問、取代算一個復原點、仍要再加 ──
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save();
  api.frameBuild(ceil()); save(); const one = sig(cur()), u1 = hist().undo.length, ids1 = cur().assemblyItems.map(p => p.instanceId);
  ok(cur().assemblyItems.every(p => typeof p.fg === 'string') && new Set(cur().assemblyItems.map(p => p.fg)).size === 1, '#1 產生的料都帶同一個 fg');
  ok(cur().modRules.every(r => r.fg) && cur().fasteners.every(f => f.fg), '#1 規則、固定點也帶 fg');
  toasts.length = 0; const o2 = ceil(), r2 = api.frameBuild(o2);
  ok(r2 === false, '#1 第二次回傳 false（視窗不關）'); ok(sig(cur()) === one, '#1 第二次沒有疊上去', sig(cur()) + ' vs ' + one); ok(hist().undo.length === u1, '#1 問的時候不留復原點', hist().undo.length);
  ok(o2._ask && o2._ask.nw === 31 && o2._ask.nl === 12, '#1 算出會刪 31 支料、12 片板', JSON.stringify(o2._ask && [o2._ask.nw, o2._ask.nl]));
  ok(/這間房已經有一套天花骨架（完成面 2400，31 支料、12 片板）/.test(toasts.join('|')), '#1 提示寫出支數片數', toasts.join('|'));
  toasts.length = 0; const r3 = api.frameBuild({ ...o2, dup: 'replace', _del: o2._ask }); save();
  ok(r3 !== false, '#1 取代成功'); ok(sig(cur()) === one, '#1 取代後還是一套的量（料、裁切、備料、板材）', sig(cur()) + ' vs ' + one);
  ok(!cur().assemblyItems.some(p => ids1.includes(p.instanceId)), '#1 舊的料都刪掉了'); ok(hist().undo.length === u1 + 1, '#1 取代只算一個復原點', hist().undo.length);
  ok(/已取代舊的那套（刪掉 31 支料、12 片板）/.test(toasts.join('|')), '#1 取代後的提示', toasts.join('|'));
  api.performUndo(); ok(sig(cur()) === one && cur().assemblyItems.every(p => ids1.includes(p.instanceId)), '#1 按一次復原回到取代前', sig(cur()));
  // 仍要再加一套
  const o4 = ceil(); api.frameBuild(o4); api.frameBuild({ ...o4, dup: 'add' }); save(); ok(cur().assemblyItems.length === 62, '#1 仍要再加 → 兩套', cur().assemblyItems.length);
}
// 舊資料沒有 fg：照重疊判斷，補強料、橫撐、板一起刪
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); api.frameBuild(ceil()); save(); const one = sig(cur());
  const c = cur(); c.assemblyItems.forEach(p => delete p.fg); c.modRules.forEach(r => delete r.fg); c.fasteners.forEach(f => delete f.fg);
  const o = ceil(); ok(api.frameBuild(o) === false && o._ask.nw === 31 && o._ask.nl === 12, '#1 舊資料（沒 fg）也認得出整套', JSON.stringify(o._ask && [o._ask.nw, o._ask.nl]));
  api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); ok(sig(cur()) === one, '#1 舊資料取代後也是一套', sig(cur()) + ' vs ' + one);
}
// 手動多備的保留
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); api.frameBuild(ceil()); save(); const r0 = cur().rawMaterials[0].qty; cur().rawMaterials[0].qty = r0 + 5; save();
  const o = ceil(); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); ok(cur().rawMaterials[0].qty === r0 + 5, '#1 手動多備的 5 支保留', cur().rawMaterials[0].qty + ' vs ' + (r0 + 5)); }
// 牆和天花在角落相交、不算重複
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); api.frameBuild(ceil()); save(); const n = cur().assemblyItems.length;
  const r = api.frameBuild({ L: 4000, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, at: 'back' } }); save();
  ok(r !== false && cur().assemblyItems.length > n, '#1 另一面的骨架不會被當成重複'); }

// ── #9 補強料逐個接頭決定（自動、一面）──
for (const [tag, ex] of [['自動', {}], ['一面', { two: false }]]) {
  newItem({ site: room(), stock: STK() }); save(); const pre = JSON.stringify(cur()); toasts.length = 0;
  api.frameBuild(ceil(2050, ex)); save(); const c = cur(), sb = SB(c), sp = c.assemblyItems.filter(p => p.spOff), nUp = new THREE.Vector3(0, -1, 0);
  const back = sp.filter(p => Math.abs(new THREE.Vector3(...p.spOff).normalize().dot(nUp)) > 0.7).length, inn = sp.length - back;
  ok(back === 3 && inn === 2, `#9 ${tag}：3 支背面、2 支夾在中間`, back + '/' + inn);
  ok(!c.assemblyItems.some(p => sb.some(w => hitBox(W(c, p), w))), `#9 ${tag}：不撞樑、牆、樓板`);
  const E = c.assemblyItems.map(p => W(c, p)); let pp = 0; E.forEach((a, i) => E.forEach((b, j) => { if (j > i && hitBox(a, b, 0.8)) pp++; })); ok(pp === 0, `#9 ${tag}：料之間不互撞`, pp);
  ok(/3 支放在封板面的背面；2 支因為背面碰到「RC 樑」，改夾在同一個厚度裡/.test(toasts[0]), `#9 ${tag}：提示分開數`, toasts[0]);
  ok(S.hist.I.undo.length === 1, `#9 ${tag}：只有一個復原點`, S.hist.I.undo.length); api.performUndo(); ok(JSON.stringify(cur()) === pre, `#9 ${tag}：復原一次回到產生前`);
}
// 重做時主料位置和沒有樑時一樣（_site 沒偏）
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); api.frameBuild(ceil(2050)); const A = cur().assemblyItems.filter(p => !p.spOff && /^主料/.test(p.name)).map(p => W(cur(), p)).map(e => [e.min[1], e.max[1], e.min[2], e.max[2]].map(Math.round).join()).sort();
  newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2050)); const B = cur().assemblyItems.filter(p => !p.spOff && /^主料/.test(p.name)).map(p => W(cur(), p)).map(e => [e.min[1], e.max[1], e.min[2], e.max[2]].map(Math.round).join()).sort();
  ok(JSON.stringify([...new Set(A)]) === JSON.stringify([...new Set(B)]), '#9 有樑重做後主料位置不變'); }
// 整組都頂到樓板（一面）：全部夾在中間，提示寫原因
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2600, { two: false })); save(); const c = cur();
  ok(c.assemblyItems.filter(p => p.spOff).every(p => Math.abs(p.spOff[1]) < 0.5), '#9 一面、頂到樓板：補強料都夾在中間'); ok(/因為背面碰到「天花樓板」，都夾在同一個厚度裡/.test(toasts[0]), '#9 全部夾在中間的提示', toasts[0]); }
// (b) 主料本身已經在樑裡：樑不算，不會誤報「只對接」
{ newItem({ site: room(), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2400)); save(); await wait(2700);
  ok(!/只對接/.test(toasts.join('|')) && /放在封板面的背面，/.test(toasts[0]), '#9 主料已穿樑時不誤報', toasts[0]); }

// ── #2 撞到之後：列出哪幾支、撞到什麼，板也算，選取撞到的料 ──
{ newItem({ site: room(), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2400)); save(); await wait(2700); const w = toasts.find(t => /穿進/.test(t)) || '';
  ok(/有 14 支料、6 片板穿進「RC 樑」：主料 4、橫撐 8、補強料 2、板 6（已選取/.test(w), '#2 提示寫出物件名和各類支數', w);
  ok(/RC 樑底 2100，完成面要低於 2061 才不會碰到樑/.test(w), '#2 提示寫出樑底與完成面上限', w);
  const so = S.appState.selectedObjs; ok(so.length === 20 && so.filter(x => x.kind === 'layer').length === 6, '#2 撞到的 14 支料、6 片板被選取', so.length);
  newItem({ site: room(), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2061)); save(); await wait(2700); ok(!toasts.some(t => /穿進/.test(t)) && !S.appState.selectedObjs.length, '#2 完成面 2061 不撞、不選取', toasts.join('|')); }

// ── #3 水平面副骨淨距 > 450 提醒 ──
{ newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2400)); await wait(2700); ok(toasts.some(t => /副骨淨距 1805mm，超過 450mm.*建議「每片面材內再分」填 366\.4/.test(t)), '#3 天花沒再分 → 提醒', toasts.join('|'));
  newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); toasts.length = 0; api.frameBuild(ceil(2400, {}, { sub: 366.4 })); save(); await wait(2700); ok(!toasts.some(t => /副骨淨距/.test(t)), '#3 填 366.4 → 不提醒', toasts.join('|'));
  const bars = cur().assemblyItems.filter(p => /^橫撐/.test(p.name)), xs = [...new Set(bars.map(p => Math.round(W(cur(), p).min[0] * 10) / 10))].sort((a, b) => a - b), g = xs.slice(1).map((x, i) => x - xs[i] - 27); ok(Math.max(...g) <= 450, '#3 366.4 時副骨淨距都 ≤ 450', Math.max(...g));
  newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); toasts.length = 0; api.frameBuild({ L: 4000, W: 2400, st: 'st', gap: 2, dir: 'long', joint: 'rail', sub: 0, ra: 'r', rb: 'r', fx: false, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, at: 'back' } }); await wait(2700); ok(!toasts.some(t => /副骨淨距/.test(t)), '#3 立面不提醒', toasts.join('|'));
  newItem({}); toasts.length = 0; api.frameBuild({ L: 1830, W: 915, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } }); await wait(2700); ok(!toasts.some(t => /副骨淨距/.test(t)), '#3 模數 450 水平面不提醒', toasts.join('|'));
  newItem({}); toasts.length = 0; api.frameBuild({ L: 1830, W: 915, mods: '600', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } }); await wait(2700); ok(toasts.some(t => /副骨淨距 573mm.*模數改小/.test(t)), '#3 模數 600 水平面提醒', toasts.join('|')); }

// ── #5 記住「兩面」 ──
const wall = (two) => { const it = newItem({}); api.frameBuild({ L: 2000, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, ...(two === undefined ? {} : { two }) } }); save(); return it; };
const stretch = (it) => { const all = it.assemblyItems, rails = all.filter(p => Math.abs(api.spAxes(p.rot)[0].x) > 0.9 && p.length > 1500).sort((a, b) => b.pos[1] - a.pos[1]), d = rails[0], joints = []; api.stSplice(it, d, 3600, 0, 1, it.rawMaterials[0], joints); try { api.applyModRules(it, []); } catch {} api.stSpliceBars(it, joints); save(); return it.assemblyItems.filter(p => p.spOff); };
{ let it = wall(true); ok(it.assemblyItems.every(p => p.two === 1), '#5 兩面：料都帶 two'); let sp = stretch(it); ok(sp.length === 1 && Math.abs(sp[0].spOff[2]) < 0.5, '#5 兩面產生後拉伸：補強料夾在中間', sp.map(p => p.spOff.join('/')));
  it = wall(true); it.extraLayers.push({ id: 'sh', w: 2000, h: 9, d: 2400, pos: [0, 1200, 33 + 4.5], rot: [Math.PI / 2, 0, 0] }); sp = stretch(it); ok(sp.length === 1 && Math.abs(sp[0].spOff[2]) < 0.5, '#5 兩面、只封了一面板再拉伸：還是夾在中間', sp.map(p => p.spOff.join('/')));
  it = wall(undefined); ok(!it.assemblyItems.some(p => p.two), '#5 自動（單面）料不帶 two'); sp = stretch(it); ok(sp.length === 1 && Math.abs(sp[0].spOff[2]) > 30, '#5 單面拉伸：照舊放背面', sp.map(p => p.spOff.join('/')));
  it = wall(undefined); it.extraLayers.push({ id: 'sh', w: 2000, h: 9, d: 2400, pos: [0, 1200, 33 + 4.5], rot: [Math.PI / 2, 0, 0] }); sp = stretch(it); ok(sp.length === 1 && sp[0].spOff[2] < -30, '#5 單面封板的牆：補強料在板的另一面（不被 two 誤判）', sp.map(p => p.spOff.join('/')));
  // 舊資料沒有 two、但已經有夾在中間的補強料 → 沿用
  it = newItem({}); api.frameBuild({ L: 3600, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, two: true } }); save(); it.assemblyItems.forEach(p => delete p.two);
  const top = it.assemblyItems.filter(p => !p.spOff && Math.abs(api.spAxes(p.rot)[0].x) > 0.9).sort((a, b) => b.pos[1] - a.pos[1])[0]; const hb = [top.length / 2, top.h / 2, top.w / 2], N = api.spNear(top.pos, top.rot, hb, api.spThings(it, new Set([top.instanceId]))), Fc = api.spFace(it, top.pos, top.rot, hb, N); ok(Fc.two === true, '#5 舊資料：旁邊的補強料夾在中間 → 判斷為兩面', JSON.stringify(Fc));
  const wallL = (two) => { newItem({}); toasts.length = 0; api.frameBuild({ L: 3600, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, ...(two === undefined ? {} : { two }) } }); };
  wallL(undefined); ok(/如果兩面都要封板，按 Ctrl\+Z 後把基準面改成「兩面」再產生/.test(toasts[0]), '#5 立面自動、放背面 → 提示改選兩面', toasts[0]);
  wallL(false); ok(/放在封板面的背面/.test(toasts[0]) && !/如果兩面都要封板/.test(toasts[0]), '#5 明選一面就不提示', toasts[0]); }

// ── #8a 水平面預設左右向 ──
{ newItem({}); api.frameBuild({ L: 900, W: 400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } }); const a = cur().assemblyItems, E = k => Math.round(Math.max(...a.map(p => W(cur(), p).max[k])) - Math.min(...a.map(p => W(cur(), p).min[k]))); ok(E(0) === 900 && E(2) === 400, '#8a 預設 spin 90：寬 900、深 400', E(0) + '×' + E(2)); }

// ── UI：PL_HTML、plBind、plSync、rfBeam（用假的 DOM）──
const grab = (start) => { const i = M.indexOf(start); if (i < 0) throw Error('no ' + start); let j = M.indexOf('\n', i); if (M.startsWith('function plSync', i)) j = M.indexOf('\n}\n', i) + 2; return M.slice(i, j); };
const els = {}; const el = (id, v = '', extra = {}) => (els[id] = { id, value: v, dataset: {}, hidden: false, textContent: '', L: {}, addEventListener(t, f) { (this.L[t] ||= []).push(f); }, ...extra });
const doc = { getElementById: id => els[id] || null };
const it0 = newItem({ site: room(), stock: STK() });
const ui = new Function('document', 'getCurrentItem', 'esc', 'roomBox', `${grab('const PL_HTML')}\n${grab('function plBind(')}\n${grab('function plSync(')}\n${grab('function rfBeam(')}\n${grab('function rfBeamSpan(')}\nreturn { PL_HTML, plBind, plSync, rfBeam, rfBeamSpan };`)(doc, () => cur(), s => String(s), (it) => api.roomBox(it));
{ const h = ui.PL_HTML('m-sf'); ok(/<select class="input" id="m-sf-spin"><option value="90">左右向／橫向（立面：上下檻）<\/option><option value="0">前後向／順著坡度（立面：直立）<\/option>/.test(h), '#8a 主料走向預設左右向、選項改名');
  ok(/id="m-sf-dthint" hidden[^>]*>隔間牆兩面都要封板，請選「兩面」</.test(h), '#5 基準面旁有隔間牆提示（預設隱藏）'); ok(/水平面選「左右向」時，總長是左右的寬，總寬是前後的深/.test(h), '#8a 說明總長、總寬方向'); }
const setup = (px, o = {}) => { for (const k in els) delete els[k]; el(px + '-pl', '0'); el(px + '-tilt', '0'); el(px + '-spin', '90'); el(px + '-dt', ''); el(px + '-at', ''); el(px + '-ath', '2400'); el(px + '-ra', 'r'); el(px + '-rb', 'r'); el(px + '-roll', '0'); el(px + '-dthint'); el(px + '-beam'); if (px === 'm-sf') { el(px + '-sub', ''); el(px + '-gap', '2'); el(px + '-dir', 'long'); el(px + '-st', 'st', { selectedOptions: [{ dataset: { big: '1830', small: '915', h: '6' } }] }); } Object.assign(els[px + '-beam'].dataset, o.beam || {}); };
{ setup('m-sf'); ui.plBind('m-sf'); const s = els['m-sf-pl']; s.value = '0'; s.L.change[0](); ok(els['m-sf-spin'].value === '90', '#8a 切到水平面 → 左右向'); s.value = '90'; s.L.change[0](); ok(els['m-sf-spin'].value === '90', '#8a 切到立面 → 上下檻'); s.value = 'x'; s.L.change[0](); ok(els['m-sf-spin'].value === '0', '#8a 斜面 → 順著坡度');
  // 立面、沒貼牆、自動 → 提示；選兩面或按了後牆 → 不提示
  els['m-sf-tilt'].value = '90'; ui.plSync('m-sf'); ok(els['m-sf-dthint'].hidden === false, '#5 立面沒貼牆 → 顯示選兩面提示'); els['m-sf-dt'].value = '2'; ui.plSync('m-sf'); ok(els['m-sf-dthint'].hidden === true, '#5 選了兩面 → 提示收起');
  els['m-sf-dt'].value = ''; els['m-sf-at'].value = 'back'; ui.plSync('m-sf'); ok(els['m-sf-dthint'].hidden === true, '#5 按了後牆 → 不提示'); els['m-sf-at'].value = ''; els['m-sf-tilt'].value = '0'; ui.plSync('m-sf'); ok(els['m-sf-dthint'].hidden === true, '#5 水平面 → 不提示'); }
// #3 每片面材內再分：天花自動帶 366.4；改方向重算；立面清空；使用者改過就不動
{ setup('m-sf'); els['m-sf-at'].value = 'ceil'; els['m-sf-tilt'].value = '180'; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '366.4', '#3 天花：每片內再分帶入 366.4', els['m-sf-sub'].value);
  els['m-sf-st'].selectedOptions = [{ dataset: { big: '1820', small: '910', h: '6' } }]; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '364.4', '#3 換 1820 板 → 364.4', els['m-sf-sub'].value);
  els['m-sf-st'].selectedOptions = [{ dataset: { big: '2440', small: '1220', h: '9' } }]; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '348.9', '#3 換 2440 板 → 348.9', els['m-sf-sub'].value);
  els['m-sf-at'].value = ''; els['m-sf-tilt'].value = '180'; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '348.9', '#3 沒按天花按鈕但水平面朝下 → 也帶入');
  els['m-sf-tilt'].value = '90'; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '', '#3 改成立面 → 自動帶的清掉', els['m-sf-sub'].value);
  els['m-sf-tilt'].value = '0'; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '348.9', '#3 地板（朝上）→ 也帶入（120J 第二十四輪低 6：地板預設空白、產生後才提醒下垂，改成和天花一樣自動帶）', els['m-sf-sub'].value);
  els['m-sf-tilt'].value = '180'; els['m-sf-sub'].value = '300'; els['m-sf-sub'].dataset.user = '1'; ui.plSync('m-sf'); ok(els['m-sf-sub'].value === '300', '#3 使用者改過就不覆蓋'); }
// #2 天花完成面欄位旁的樑底提示
{ const R = api.roomBox(it0), b = ui.rfBeam(it0, R); ok(b && Math.round(b.y) === 2100 && b.n === 'RC 樑', '#2 找到最低的樑 RC 樑 2100', JSON.stringify(b)); ok(/data-yb="2100" data-nm="RC 樑" hidden/.test(ui.rfBeamSpan('m-sf', R)), '#2 欄位旁的樑底資料');
  const noBeam = newItem({ site: room(4000, 3000, 2600, false) }); ok(ui.rfBeam(noBeam, api.roomBox(noBeam)) === null && !/data-yb/.test(ui.rfBeamSpan('m-sf', api.roomBox(noBeam))), '#2 沒有樑 → 不顯示');
  newItem({ site: room(), stock: STK() });
  setup('m-sf', { beam: { yb: '2100', nm: 'RC 樑' } }); els['m-sf-at'].value = 'ceil'; ui.plSync('m-sf'); ok(!els['m-sf-beam'].hidden && els['m-sf-beam'].textContent.startsWith('RC 樑底 2100，完成面要低於 2061 才不會碰到樑'), '#2 依面材：RC 樑底 2100，完成面要低於 2061', els['m-sf-beam'].textContent);
  ok(/現在填 2400 會穿進樑/.test(els['m-sf-beam'].textContent), '#2 現在填的高度會撞時加註'); els['m-sf-ath'].value = '2050'; ui.plSync('m-sf'); ok(!/穿進/.test(els['m-sf-beam'].textContent), '#2 填 2050 不加註');
  setup('m-fg', { beam: { yb: '2100', nm: 'RC 樑' } }); els['m-fg-at'].value = 'ceil'; ui.plSync('m-fg'); ok(els['m-fg-beam'].textContent.startsWith('RC 樑底 2100，完成面要低於 2067'), '#2 參數產生（沒有面材）：2067', els['m-fg-beam'].textContent);
  els['m-fg-at'].value = 'back'; ui.plSync('m-fg'); ok(els['m-fg-beam'].hidden, '#2 不是天花就不顯示'); }

// #1 視窗裡的提示框（假的 DOM）：插在視窗最上面，按「取代」後關視窗
{ const fdSrc = M.slice(M.indexOf('function fgDupAsk('), M.indexOf('\n}\n', M.indexOf('function fgDupAsk(')) + 2); let closed = 0, box = null;
  const mk = () => ({ style: {}, dataset: {}, L: {}, setAttribute() {}, addEventListener(t, f) { (this.L[t] ||= []).push(f); }, querySelector() { return { focus() {} }; }, remove() { this.removed = 1; } });
  const body = { ...mk(), querySelector: () => null, prepend(b) { box = b; }, scrollTop: 5 };
  const docS = { querySelector: s => (s === '#modal-dialog .modal-body' ? body : null), createElement: () => mk() };
  const fgDupAsk = new Function('document', 'frameBuild', 'closeModal', 'esc', 'showToast', fdSrc + '\nreturn fgDupAsk;')(docS, (o) => api.frameBuild(o), () => { closed++; }, s => String(s), m => toasts.push(m));
  newItem({ site: room(4000, 3000, 2600, false), stock: STK() }); save(); api.frameBuild(ceil()); save(); const one = sig(cur()); const o = ceil(); api.frameBuild(o); fgDupAsk(o, o._ask);
  ok(box && /這間房已經有一套天花骨架（完成面 2400，31 支料、12 片板）/.test(box.innerHTML) && /選「取代」會刪掉舊的 31 支料、12 片板/.test(box.innerHTML) && /取代舊的那套/.test(box.innerHTML) && /仍要再加一套/.test(box.innerHTML), '#1 視窗裡的提示框寫出會刪幾支、幾片', box && box.innerHTML.slice(0, 200));
  ok(body.scrollTop === 0, '#1 捲到最上面看得到提示');
  box.L.click[0]({ target: { closest: () => ({ dataset: { dup: 'replace' } }) } }); save(); ok(closed === 1 && sig(cur()) === one, '#1 按「取代舊的那套」→ 一套、視窗關掉', sig(cur()));
  const o2 = ceil(); api.frameBuild(o2); fgDupAsk(o2, o2._ask); box.L.click[0]({ target: { closest: () => ({ dataset: { dup: 'add' } }) } }); save(); ok(closed === 2 && cur().assemblyItems.length === 62, '#1 按「仍要再加一套」→ 兩套', cur().assemblyItems.length); }

// ── 存檔、匯入保留 fg、two ──
{ const vSrc = M.slice(M.indexOf('function validateWorkItem('), M.indexOf('\n}\n', M.indexOf('function validateWorkItem(')) + 2);
  ok(/\.\.\.\(typeof p\.fg === 'string' && p\.fg\.length <= 60 \? \{ fg: p\.fg \} : \{\}\), \.\.\.\(p\.two \? \{ two: 1 \} : \{\}\)/.test(vSrc), '存檔：料保留 fg、two');
  ok(/fg: f\.fg/.test(vSrc) && /fg: r\.fg/.test(vSrc), '存檔：固定點、規則保留 fg'); }

console.log(`tA pass ${P} fail ${F}`);
