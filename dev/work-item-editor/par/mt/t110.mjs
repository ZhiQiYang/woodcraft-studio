// 110 的邏輯測試：從 out.mjs 抽函式出來跑
import fs from 'fs'; import { createRequire } from 'module'; import * as THREE from 'three';
const require = createRequire(import.meta.url), acorn = require(process.env.KIT_DIR + '/node_modules/acorn/dist/acorn.js');
const SRC = fs.readFileSync(new URL('./out.mjs', import.meta.url), 'utf8'), AST = acorn.parse(SRC, { ecmaVersion: 2023, sourceType: 'module' });
const fn = (name) => { const n = AST.body.find(x => x.type === 'FunctionDeclaration' && x.id.name === name); if (!n) throw Error('no ' + name); return SRC.slice(n.start, n.end); };
const varOf = (name) => { const n = AST.body.find(x => x.type === 'VariableDeclaration' && x.declarations.some(d => d.id.name === name)); if (!n) throw Error('no var ' + name); return SRC.slice(n.start, n.end); };
const blockHas = (txt) => { const n = AST.body.find(x => x.type === 'BlockStatement' && SRC.slice(x.start, x.end).includes(txt)); if (!n) throw Error('no block ' + txt); return SRC.slice(n.start, n.end); };
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('  未過：', m); } }, near = (a, b, t = 0.6) => Math.abs(a - b) <= t;
const appState = { activeSubStepId: 's1', selectedObjs: [], viewMode: 'edit', editStep: 3, magneticSnap: true };
const getObjectData = (item, ref) => ref.kind === 'wood' ? item.assemblyItems.find(p => p.instanceId === ref.id) : ref.kind === 'layer' ? item.extraLayers.find(p => p.id === ref.id) : item.fasteners.find(p => p.id === ref.id);
const lib = [fn('makeObb'), fn('stObb'), fn('stPlan'), fn('stockFits'), fn('spotHalf'), fn('objExtent'), varOf('skR3'), fn('skArrSteps'), varOf('p110r'), fn('p110Box'), fn('p110Later'), fn('p110SiteName'), fn('p110Pieces'), fn('stLinked'), fn('stPlanLinked'), fn('stSnapSite'), fn('btOrient'), fn('p110HalfY'), fn('arBox110'), fn('arReach'), fn('arFill'), fn('wlVertCore'), fn('wlVertRot')].join('\n');
const L = new Function('THREE', 'appState', 'getObjectData', lib + '\nreturn { makeObb, stPlan, stLinked, stPlanLinked, stSnapSite, btOrient, p110HalfY, arReach, arFill, wlVertCore, wlVertRot, objExtent, spotHalf };')(THREE, appState, getObjectData);
const ext = (pos, rot, hx, hy, hz) => { const o = L.makeObb(pos, rot, hx, hy, hz); return [0, 1, 2].map(a => 2 * [0, 1, 2].reduce((t, i) => t + o.h[i] * Math.abs(o.ax[i].getComponent(a)), 0)); };
const H = Math.PI / 2, raw = { id: 'r', name: '角材', w: 33, h: 27, length: 2424 };
let n = 0; const stud = (x, y0, len, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, cutReqId: 'c1', name: '直料', w: 33, h: 27, length: len, pos: [x, y0 + len / 2, z], rot: [0, 0, H] });
const rail = (x0, x1, y, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, cutReqId: 'c1', name: '橫料', w: 33, h: 27, length: x1 - x0, pos: [(x0 + x1) / 2, y, z], rot: [0, 0, 0] });

console.log('A2 拉伸只動接著的料');
{ // 牆 A：兩支直料＋上橫料（0~600）；牆 B：離很遠的一組（2000~2600），一樣高
  const a1 = stud(13.5, 0, 2000), a2 = stud(600 - 13.5, 0, 2000), at = rail(0, 600, 2000 + 13.5), b1 = stud(2013.5, 0, 2000), b2 = stud(2586.5, 0, 2000), bt = rail(2000, 2600, 2013.5);
  const later = rail(0, 600, 1000, 30, 's2'); // 後面步驟、貼在牆 A 上（z 方向距離 30-16.5-16.5=-3 → 碰到）
  const item = { assemblySteps: [{ id: 's1' }, { id: 's2' }], assemblyItems: [a1, a2, at, b1, b2, bt, later], extraLayers: [], cutRequests: [{ id: 'c1', rawId: 'r', targetLength: 2000, qty: 9 }], rawMaterials: [raw], stock: [], fasteners: [{ id: 'f1', pos: [300, 2027, 0], stepId: 's1' }, { id: 'f2', pos: [2300, 2027, 0], stepId: 's1' }] };
  const cut = 2000 + 27 - 2; // 點上橫料頂面往上拉
  const cut2 = 1900, oldS = L.stPlan(item, 1, 1, cut2); ok(oldS.rows.filter(r => r.act === 'grow').length === 4, '原本：四支直料都會變長 ' + oldS.rows.filter(r => r.act === 'grow').length);
  const link = L.stLinked(item, a1), p = L.stPlanLinked(L.stPlan, item, 1, 1, cut2, link);
  ok(link.set.has(a2) && link.set.has(at) && link.set.has(later) && !link.set.has(b1) && !link.set.has(bt), '接著的料：牆 A 三支＋後面步驟一支，牆 B 不算');
  ok(p.rows.filter(r => r.act === 'grow').length === 2 && p.rows.filter(r => r.act === 'move').length === 1 && p.rows.every(r => link.set.has(r.d)), '只拉牆 A：2 支變長、上橫料平移 ' + JSON.stringify(p.rows.map(r => r.d.instanceId + r.act)));
  ok(p.fix.length === 1 && p.fix[0].id === 'f1', '固定點只動牆 A 上的');
  const p2 = L.stPlanLinked(L.stPlan, item, 1, -1, 1000 + 10, link); ok(p2.later === 1, '往下拉時後面步驟那支跟著動，提示件數 = ' + p2.later);
  // 3mm 以內算接著，4mm 不算
  const c1 = stud(5000, 0, 1000), c2 = stud(5000 + 27 + 3, 0, 1000), c3 = stud(5000 + 54 + 3 + 4, 0, 1000); item.assemblyItems.push(c1, c2, c3);
  const l2 = L.stLinked(item, c1); ok(l2.set.has(c2) && !l2.set.has(c3), '外框相距 3mm 算接著、4mm 不算');
}

console.log('A2b 拉到牆、樓板 25mm 內吸住');
{ const s1 = stud(1000, 0, 2400), item = { site: [{ id: 'slab', name: '天花樓板', pos: [1500, 2660, 1500], size: [4000, 120, 4000] }, { id: 'wl', name: '右牆', pos: [3050, 1300, 1500], size: [100, 2600, 4000] }] };
  const rows = [{ kind: 'wood', d: s1, act: 'grow' }];
  let r = L.stSnapSite(item, rows, 1, 1, 185); ok(r && near(r.d, 200) && r.n === '樓板', '往上拉 185 → 吸到 200（頂到樓板） ' + JSON.stringify(r));
  r = L.stSnapSite(item, rows, 1, 1, 170); ok(!r, '差 30mm 不吸');
  r = L.stSnapSite(item, rows, 1, 1, 222); ok(r && near(r.d, 200), '拉過頭 22mm 也拉回到樓板面');
  const rl = rail(0, 2900, 1200); r = L.stSnapSite(item, [{ kind: 'wood', d: rl, act: 'grow' }], 0, 1, 90); ok(r && near(r.d, 100) && r.n === '牆', '橫料往右拉 90 → 吸到右牆 100 ' + JSON.stringify(r));
  r = L.stSnapSite({ site: [] }, rows, 1, 1, 185); ok(!r, '沒有現場就不吸');
}

console.log('A3 補一支：斷面方向跟鄰料');
{ const box = (pos, rot, len, h, w) => { const e = ext(pos, rot, len / 2, h / 2, w / 2); return { min: { x: pos[0] - e[0] / 2, y: pos[1] - e[1] / 2, z: pos[2] - e[2] / 2 }, max: { x: pos[0] + e[0] / 2, y: pos[1] + e[1] / 2, z: pos[2] + e[2] / 2 } }; };
  const chk = (k, len, A, B, want, msg) => { const o = L.btOrient(k, len, raw, A, B), e = ext([0, 0, 0], o.rot, len / 2, raw.h / 2, raw.w / 2); ok(e.every((v, i) => near(v, want[i], 0.01)) && o.half.every((v, i) => near(v * 2, want[i], 0.01)), `${msg} 得到 ${e.map(v => v.toFixed(1))} half ${o.half}`); };
  // 立柱：長向 y，x 方向 27、z 方向 33（一般擺法）
  const pA = box([0, 1200, 0], [0, 0, H], 2400, 27, 33), pB = box([600, 1200, 0], [0, 0, H], 2400, 27, 33); chk(0, 573, pA, pB, [573, 27, 33], '立柱 z=33：橫料也 z=33');
  // 立柱轉 90 度：x 方向 33、z 方向 27
  const qA = box([0, 1200, 0], [H, 0, H], 2400, 27, 33), qB = box([600, 1200, 0], [H, 0, H], 2400, 27, 33); chk(0, 567, qA, qB, [567, 33, 27], '立柱 z=27：橫料也 z=27（y 變 33）');
  chk(0, 567, qA, pB, [567, 33, 27], '兩支不一致：以第一支為準');
  chk(0, 567, box([0, 1200, 0], [0, 0, 0], 100, 90, 90), qB, [567, 33, 27], '第一支配不上：用第二支');
  const big = box([0, 1200, 0], [0, 0, 0], 100, 90, 90); chk(0, 500, big, big, [500, 27, 33], '兩支都配不上：照舊');
  // 沿 z 補（兩支橫料前後排），鄰料是沿 x 的橫料、y=33 z=27
  const rA = box([0, 1000, 0], [H, 0, 0], 600, 27, 33), rB = box([0, 1000, 500], [H, 0, 0], 600, 27, 33); chk(2, 473, rA, rB, [27, 33, 473], '沿 z 補：y 方向跟鄰料一樣是 33');
  // 沿 y 補（上下兩支橫料之間補一支直的），鄰料 x 長、z=33
  const uA = box([0, 0, 0], [0, 0, 0], 600, 27, 33), uB = box([0, 800, 0], [0, 0, 0], 600, 27, 33); chk(1, 773, uA, uB, [27, 773, 33], '沿 y 補：z 方向跟鄰料一樣是 33');
  const vA = box([0, 0, 0], [H, 0, 0], 600, 27, 33), vB = box([0, 800, 0], [H, 0, 0], 600, 27, 33); chk(1, 767, vA, vB, [33, 767, 27], '沿 y 補：鄰料 z=27 → 補的 z 也 27');
}

console.log('A7 底面離地');
{ ok(near(L.p110HalfY({ pos: [0, 100, 0], rot: [0, 0, 0], length: 600, h: 27, w: 33 }), 13.5), '平放角材半高 13.5');
  ok(near(L.p110HalfY({ pos: [0, 100, 0], rot: [0, 0, H], length: 600, h: 27, w: 33 }), 300), '立起來的角材半高 300');
  ok(near(L.p110HalfY({ pos: [0, 100, 0], rot: [0, 0, 0], w: 910, h: 6, d: 1820 }), 3), '板材半高 3');
  ok(L.p110HalfY({ pos: [0, 0, 0], label: '固定點' }) === null, '固定點不顯示'); }

console.log('A9 陣列平均排滿');
{ const j0 = rail(0, 3000, 2600 - 13.5, 100), mk = (extra) => ({ assemblySteps: [{ id: 's1' }, { id: 's2' }], assemblyItems: [j0, ...extra], extraLayers: [], fasteners: [], site: [{ id: 'back', name: '後牆', pos: [1500, 1300, -50], size: [3200, 2600, 100] }, { id: 'front', name: '前牆', pos: [1500, 1300, 3050], size: [3200, 2600, 100] }, { id: 'slab', name: '天花樓板', pos: [1500, 2660, 1500], size: [3200, 120, 3200] }] });
  // 選的料：沿 x 的橫料，z 方向寬 33，中心 z=100；往前（+z）到前牆內側 3000
  let item = mk([]); const refs = [{ kind: 'wood', id: j0.instanceId }]; let r = L.arReach(item, refs, 2, 1);
  ok(r && near(r.D, 3000 - 16.5 - 100) && !r.line && r.n === '牆', '往前：範圍到前牆內側（最後一支貼牆）' + JSON.stringify(r));
  let s = L.arFill(r.D, 455, r); ok(s.length === Math.ceil(r.D / 455) && near(s[s.length - 1], r.D, 0.01) && s.every((v, i) => near(v, (i + 1) * r.D / s.length, 0.01)), `排滿 ${s.length} 支、間距 ${(r.D / s.length).toFixed(1)}`);
  ok(r.D / s.length <= 455, '間距不超過 455');
  r = L.arReach(item, refs, 2, -1); ok(r && near(r.D, 100 - 16.5) && r.n === '牆', '往後：到後牆 ' + JSON.stringify(r));
  // 對面有一支料（z=1920）：範圍＝中心到中心，最後一支不疊上去
  const j1 = rail(0, 3000, 2600 - 13.5, 1920), j2 = rail(0, 3000, 2600 - 13.5, 2500, 's2'); item = mk([j1, j2]); r = L.arReach(item, refs, 2, 1);
  ok(r && near(r.D, 1820) && r.line, '對面是料：範圍 1820（中心到中心） ' + JSON.stringify(r)); s = L.arFill(r.D, 455, r); ok(s.length === 3 && near(s[2], 1365, 0.01), '1820 用 455 分 4 格 → 加 3 支（最後一格是原本那支） ' + s);
  s = L.arFill(2000, 455, r); ok(s.length === 5, '自己改範圍 2000 → 不扣最後一支，加 5 支 ' + s.length);
  const j3 = rail(0, 3000, 1000, 600); item = mk([j3]); r = L.arReach(item, refs, 2, 1); ok(r && !r.line, '高度不一樣的料不算對面');
  item = mk([rail(0, 3000, 2600 - 13.5, 700, 's2')]); appState.activeSubStepId = 's1'; r = L.arReach(item, refs, 2, 1); ok(r && !r.line, '後面步驟（看不到）的料不算對面');
  r = L.arReach({ assemblySteps: [], assemblyItems: [j0], extraLayers: [], fasteners: [], site: [] }, refs, 2, 1); ok(r === null, '沒有對面 → null（視窗改用固定間距）');
  ok(L.arFill(0, 455, null).length === 0 && L.arFill(900, 0, null).length === 0, '範圍或間距是 0 → 不加');
}

console.log('A11 直立貼牆');
{ const site = [{ id: 'fl', name: '地板', pos: [1500, -60, 1500], size: [3200, 120, 3200] }, { id: 'ce', name: '天花樓板', pos: [1500, 2660, 1500], size: [3200, 120, 3200] }, { id: 'back', name: '後牆', pos: [1500, 1300, -50], size: [3200, 2600, 100] }, { id: 'left', name: '左牆', pos: [-50, 1300, 1500], size: [100, 2600, 3200] }, { id: 'right', name: '右牆', pos: [3050, 1300, 1500], size: [100, 2600, 3200] }];
  const item = { site, assemblyItems: [], extraLayers: [], fasteners: [] }, back = site[2];
  let c = L.wlVertCore(item, back, [1000, 1200, 0], 2, 1, raw, false);
  ok(c.vert && near(c.yb, 0) && near(c.top, 2600) && near(c.len, 2600), '地板頂到樓板 2600 ' + JSON.stringify([c.yb, c.top, c.len, c.dnN, c.upN]));
  ok(c.pieces.length === 2 && near(c.pieces.reduce((a, b) => a + b, 0), 2600), '比原料 2424 長 → 分 2 段對接 ' + c.pieces);
  ok(near(c.tc, 1000) && near(c.T, 27) && near(c.Wd, 33) && near(c.p0, 0), '左右跟游標、貼牆出 27');
  c = L.wlVertCore(item, back, [30, 1200, 0], 2, 1, raw, false); ok(near(c.tc, 16.5), '靠近牆角 → 吸到牆角 ' + c.tc);
  c = L.wlVertCore(item, back, [5, 1200, 0], 2, 1, raw, false); ok(near(c.tc, 16.5), '游標在牆角外側 → 推回室內 ' + c.tc);
  const s1 = { instanceId: 'x1', length: 2600, w: 33, h: 27, pos: [600, 1300, 13.5], rot: [0, 0, H] }; item.assemblyItems = [s1];
  c = L.wlVertCore(item, back, [640, 1200, 0], 2, 1, raw, false); ok(near(c.tc, 600 + 13.5 + 16.5) && c.snapN, '靠近既有直料 → 貼在它旁邊 ' + c.tc + c.snapN);
  c = L.wlVertCore(item, back, [600, 1200, 0], 2, 1, raw, false); ok(c.bad || !near(c.tc, 600, 30), '點在既有料位置 → 不會疊上去 ' + JSON.stringify(c.bad || c.tc));
  const plate = { instanceId: 'x2', length: 3000, w: 33, h: 27, pos: [1500, 2400, 13.5], rot: [0, 0, 0] }; item.assemblyItems = [plate];
  c = L.wlVertCore(item, back, [1000, 1200, 0], 2, 1, raw, false); ok(near(c.top, 2400 - 13.5) && c.upN === '料', '上面有橫料 → 頂到橫料下緣 ' + c.top);
  const beam = { id: 'bm', name: '大樑', pos: [1500, 2450, 200], size: [3000, 300, 400] }; item.assemblyItems = []; item.site = site.concat(beam);
  c = L.wlVertCore(item, back, [1000, 1200, 0], 2, 1, raw, false); ok(near(c.top, 2300) && c.upN === '樑', '貼牆的樑 → 頂到樑底 ' + c.top + c.upN);
  c = L.wlVertCore({ site, assemblyItems: [] }, back, [1000, 1200, 0], 2, 1, raw, true); ok(near(c.T, 33) && near(c.Wd, 27), 'R 換方向：貼牆出 33');
  // 轉向：長度朝 y，厚度朝牆的法線
  for (const [na, T] of [[2, 27], [2, 33], [0, 27], [0, 33]]) { const rot = L.wlVertRot(na, T, raw), e = ext([0, 0, 0], rot, 1000, raw.h / 2, raw.w / 2), want = [0, 0, 0]; want[1] = 2000; want[na] = T; want[na === 0 ? 2 : 0] = T === 27 ? 33 : 27; ok(e.every((v, i) => near(v, want[i], 0.01)), `直立轉向 na=${na} T=${T} → ${e.map(v => v.toFixed(1))}`); }
}

console.log('A10 高度參考線：拖曳時上下吸附');
{ const snap = fn('applyMagneticSnapping'); const guides = [{ id: 'g1', axis: 'y', v: 1000 }]; const drawn = [];
  const f = new Function('THREE', 'appState', 'transformControls', 'clearSnapGuides', 'snapTol', 'wNow', 'wInner', 'wAlt', 'selKey', 'editContentGroup', 'farAlign', 'guideSnapList', 'drawSnapPlaneGuide', 'document', 'snapBadgeTimer', 'setTimeout', 'clearTimeout', snap + '\nreturn applyMagneticSnapping;')(THREE, appState, { mode: 'translate' }, () => {}, () => 15, () => [], () => true, false, (a, b) => a + b, { children: [] }, () => {}, () => guides, (a, p) => drawn.push([a, p]), { getElementById: () => ({ classList: { add() {}, remove() {} } }) }, null, () => 0, () => {});
  const m = new THREE.Mesh(new THREE.BoxGeometry(600, 33, 27)); m.position.set(0, 1010, 0); f(m); ok(near(m.position.y, 1016.5, 0.01) && drawn.some(d => d[0] === 'y' && d[1] === 1000), '底面 993.5 → 吸到參考線 1000 ' + m.position.y);
  m.position.set(0, 990, 0); f(m); ok(near(m.position.y, 983.5, 0.01), '頂面 1006.5 → 吸到 1000 ' + m.position.y);
  m.position.set(0, 1500, 0); f(m); ok(near(m.position.y, 1500, 0.01), '離很遠不吸');
  m.position.set(500, 1500, 0); guides[0] = { id: 'g2', axis: 'z', v: 10 }; f(m); ok(near(m.position.z, 10 - 13.5, 0.01) || near(m.position.z, 10 + 13.5, 0.01) || near(m.position.z, 10, 0.01), '原本的前後線照舊 ' + m.position.z);
  // 畫線
  const ag = fn('addGuides'), body = SRC.slice(SRC.indexOf('addGuides = function'), SRC.indexOf('{ const _sg = syncGuide;'));
  const grp = new THREE.Group(); const run = new Function('THREE', 'appState', 'editContentGroup', 'roomBox', 'objExtent', 'p110r', 'let addGuides;' + fn('p110Span') + '\n' + body + '\nreturn addGuides;')(THREE, appState, grp, () => ({ x0: 0, x1: 3000, z0: 0, z1: 3000 }), L.objExtent, (v) => Math.round(v * 10) / 10);
  run(grp, { guides: [{ id: 'a', axis: 'y', v: 1200 }, { id: 'b', axis: 'x', v: 300 }, { id: 'c', axis: 'y', v: 50, hide: 1 }], assemblyItems: [], site: [] });
  const ys = grp.children.filter(c => c.userData.guide === 'a'), xs = grp.children.filter(c => c.userData.guide === 'b');
  ok(ys.length === 1 && ys[0].isLineSegments && [...ys[0].geometry.attributes.position.array].filter((_, i) => i % 3 === 1).every(v => v === 1200), '高度線：在 1200 畫方框＋十字');
  const xsP = ys[0].geometry.attributes.position.array; ok(Math.min(...[...xsP].filter((_, i) => i % 3 === 0)) === 0 && Math.max(...[...xsP].filter((_, i) => i % 3 === 0)) === 3000, '方框照房間大小');
  ok(xs.length === 1 && !xs[0].isLineSegments && xs[0].geometry.attributes.position.array[0] === 300, 'X 線照舊'); ok(!grp.children.some(c => c.userData.guide === 'c'), '隱藏的不畫');
}

console.log('A8 連續使用（包裝函式的流程）');
{ const blk = blockHas('const _sc = stCommit;'); let toasts = [], st = { stage: 'drag', plan: { later: 2 } };
  const ctx = { appState, editCanvasWrap: { classList: { add() {} } }, modeSync() {} };
  const f = new Function('ctx', `let st = ctx.st, showToast = (m, l) => ctx.toasts.push([m, l]), stCommit = () => { if (ctx.fail) return showToast('先往要拉的方向移動游標', 'warning'); st = null; showToast('已拉長 100mm：2 件變長、1 件平移'); }; const { appState, editCanvasWrap, modeSync } = ctx;\n${blk}\nreturn { run: () => stCommit(), st: () => st, set: (v) => { st = v; } };`);
  ctx.toasts = toasts; ctx.st = st; const w = f(ctx); w.run(); ok(w.st() && w.st().stage === 'pick', '拉完回到點料階段'); ok(/含後面步驟 2 件/.test(toasts[0][0]) && /Esc 結束/.test(toasts[0][0]), '完成訊息有後面步驟件數 ' + toasts[0][0]);
  ctx.fail = true; w.set({ stage: 'drag', a: -1, plan: {} }); w.run(); ok(w.st().stage === 'drag' && toasts[1][1] === 'warning', '沒拉動：維持原狀');
}
{ // 貼齊
  const blk = [blockHas('const _rs = relStart;'), blockHas('const _hc = handleRelClick;')].join('\n'); const log = [];
  const ctx = { appState: { selectedObjs: [], assemblyTool: 'translate' } }; let hit = null, attached = 0;
  const f = new Function('ctx', `let relMode = null; const appState = ctx.appState, setTool = () => {}, relSync = () => {}, refreshStep3SelectionUI = () => {}, showToast = (m, l) => ctx.log.push([m, l]), relHit = () => ctx.hit(), relSame = (a, b) => a === b, relMeshOf = (r) => r ? 'm' + r.id : undefined, attachTo = () => { ctx.att++; return true; };
    let relStart = (t) => { relMode = { type: t, ref: appState.selectedObjs[0] }; }, handleRelClick = () => false;\n${blk}\nreturn { relStart: (t) => relStart(t), click: () => handleRelClick({}), mode: () => relMode };`);
  ctx.log = log; ctx.att = 0; ctx.hit = () => hit; const w = f(ctx); w.relStart('attach'); ok(w.mode() && w.mode().type === 'attach' && !w.mode().ref, '沒選料也能進貼齊');
  hit = { root: { userData: { kind: 'wood', id: 'p1' } } }; w.click(); ok(w.mode().ref?.id === 'p1' && ctx.appState.selectedObjs[0].id === 'p1', '第一下點到要移動的料');
  hit = { root: 'mp2', hit: {} }; hit.root = { userData: { kind: 'wood', id: 'p2' } }; w.click(); ok(ctx.att === 1 && w.mode() && !w.mode().ref, '第二下貼上去，回到第一下（沒退出）');
  ctx.appState.selectedObjs = [{ kind: 'wood', id: 'p9' }]; const f2 = f(ctx); f2.relStart('attach'); ok(f2.mode().ref?.id === 'p9', '先選了一支再按：照舊直接等目標面');
}
{ // 提示列
  const blk = blockHas('const _mn = modeNow;'); const ctx = {};
  const f = new Function('ctx', `let arPick = false, relMode = null, st = null, wl = null, cp = null, ghost = null, tl = null; const appState = {}, palette = { querySelector: () => null }; ${fn('arPickLive')}\nconst modeChip = { style: {}, querySelector: () => null, insertAdjacentHTML() {} }; let modeNow = () => ctx.base, modeSync = () => {};\n${blk}\nreturn { now: () => modeNow(), set: (k, v) => { if (k === 'arPick') arPick = v; if (k === 'st') st = v; if (k === 'wl') wl = v; if (k === 'rel') relMode = v; } };`);
  const w = f(ctx); w.set('arPick', true); ok(w.now()[1] === '陣列', '陣列點料：' + w.now()[2]); w.set('arPick', false);
  ctx.base = ['rel', '拉伸', 'x']; w.set('st', { stage: 'pick' }); ok(/接著點下一支/.test(w.now()[2]), '拉伸：' + w.now()[2]); w.set('st', null);
  ctx.base = ['rel', '貼牆放料', '游標移到牆面上']; w.set('wl', { vert: true }); ok(w.now()[1] === '貼牆直立', '直立模式的提示'); w.set('wl', { vert: false }); ok(/按 V 換直立/.test(w.now()[2]), '水平模式提示 V');
  ctx.base = ['rel', '貼齊', '點另一支料的面']; w.set('rel', { type: 'attach', ref: null }); ok(w.now()[2] === '先點要移動的料', '貼齊第一下的提示');
}
{ // 修正：陣列點料途中改用拉伸／貼牆，點料自動取消（不會同時開出排列視窗）
  const blk = blockHas('const _mn = modeNow;'); const ctx = { base: ['rel', '拉伸', 'x'] };
  const f = new Function('ctx', `let arPick = false, relMode = null, st = null, wl = null, cp = null, ghost = null, tl = null; const appState = {}, palette = { querySelector: () => null }; ${fn('arPickLive')}\nconst modeChip = { style: {}, querySelector: () => null, insertAdjacentHTML() {} }; let modeNow = () => ctx.base, modeSync = () => {};\n${blk}\nreturn { now: () => modeNow(), live: () => arPickLive(), get: () => arPick, set: (k, v) => { if (k === 'arPick') arPick = v; if (k === 'st') st = v; if (k === 'wl') wl = v; if (k === 'cp') cp = v; } };`);
  const w = f(ctx); w.set('arPick', true); w.set('st', { stage: 'pick' }); ok(w.now()[1] === '拉伸' && w.get() === false, '點料途中開拉伸：陣列點料取消 ' + w.now()[1]);
  w.set('st', null); w.set('arPick', true); w.set('wl', {}); ok(w.live() === false, '點料途中開貼牆：陣列點料取消'); w.set('wl', null);
  w.set('arPick', true); ok(w.live() === true, '沒有別的工具：照舊點料');
}
{ // 修正：拉伸吸附的目標超過上限時，不偷偷改長度
  const src = blockHas('const _mv = stMove;'), mvBlk = src.slice(0, src.indexOf('const _tm = stTouchMove;')) + '}';
  const f = new Function('ctx', `let st = ctx.st; let stMove = (e) => { st.delta = ctx.raw; }; const stClamp = (v) => Math.min(v, ctx.max), getCurrentItem = () => ({}), stDraw = () => { ctx.draw++; }, stTipShow = () => {}, stSnapSite = () => ctx.snap;\n${mvBlk}\nreturn (e) => { stMove(e); return st; };`);
  let ctx = { st: { stage: 'drag', a: 1, sgn: 1, plan: { rows: [] } }, raw: 380, max: 390, snap: { d: 400, n: '樓板' }, draw: 0 };
  let r = f(ctx)({ altKey: false }); ok(r.delta === 380 && !r.snapTo, '吸附會超過上限：長度維持 380，不顯示頂到 ' + r.delta);
  ctx = { st: { stage: 'drag', a: 1, sgn: 1, plan: { rows: [] } }, raw: 380, max: 900, snap: { d: 400, n: '樓板' }, draw: 0 };
  r = f(ctx)({ altKey: false }); ok(r.delta === 400 && r.snapTo === '樓板' && ctx.draw === 1, '正常吸附：400、頂到樓板、重畫');
  ctx = { st: { stage: 'drag', a: 1, sgn: 1, plan: { rows: [] } }, raw: 380, max: 900, snap: { d: 400, n: '樓板' }, draw: 0 };
  r = f(ctx)({ altKey: true }); ok(r.delta === 380 && !r.snapTo, '按住 Alt 不吸');
}
console.log(`\n通過 ${pass}，未過 ${fail}`); process.exit(fail ? 1 : 0);
