// 115F 驗證：MOD=rv115/F/mod.mjs node rv115/F/tF.mjs（在 scratchpad 資料夾執行）
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv115/F/mod.mjs';
import fs from 'fs';
const H = await import('./hF.mjs'); const { api, cur, newItem, save, S, toasts } = H;
const M = fs.readFileSync(process.env.MOD, 'utf8');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const near = (a, b, e = 1) => Math.abs(a - b) <= e;
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600, extra = []) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 })).concat(extra); };
const STK = () => [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
const ceil = (atH = 2400, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH } });
const E = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId });
const hist = () => S.hist.I || { undo: [], redo: [] };
const ov = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
const isHg = (it, p) => api.hgrIs(it, p);
const rails = it => it.assemblyItems.filter(p => /^主料/.test(p.name));
const build = (site, o = {}, atH = 2400) => { newItem({ site, stock: STK() }); save(); api.frameBuild(ceil(atH, o)); save(); toasts.length = 0; return cur(); };
const allRefs = it => it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId }));
// 不貼牆、z 最接近 0 的那支主骨（中間那支，2424 段在 -x 側）
const midRail = it => { const r = rails(it).filter(p => !api.hgrWall(it, api.hgrChain(it, p, api.hgrBoxes(it)))); return r.sort((a, b) => Math.abs(a.pos[2]) - Math.abs(b.pos[2]) || a.pos[0] - b.pos[0])[0]; };

// ── 1. 選一支主骨：位置、構件、步驟、裁切備料、復原、重按 ──
{ const it = build(room()); const p = midRail(it), BX = api.hgrBoxes(it), ch = api.hgrChain(it, p, BX);
  ok(ch && ch.ids.length === 2 && near(ch.t1 - ch.t0, 4000, 0.2), '1 主骨含續接，長 4000', ch && [ch.ids.length, ch.t1 - ch.t0]);
  const pk = api.hgrPick(it, [{ kind: 'wood', id: p.instanceId }]); ok(pk.chains.length === 1, '1 單選主骨可以加吊筋');
  const subs = api.hgrSubs(it, ch, BX), sp = api.hgrSpots(ch, subs); ok(near(sp.cell, 366.4, 0.2), '1 格子 366.4', sp.cell);
  const fromStart = sp.ts.map(t => Math.round((ch.t1 - t) * 10) / 10).sort((a, b) => a - b); // 起鋪端在 +x 那頭
  console.log('  吊筋離起鋪端', fromStart.join(', '), ' 接頭', ch.joints.map(j => Math.round(ch.t1 - j)));
  const want = [549.6, 1282.4, 2015.2, 2748, 3480.8]; ok(fromStart.length === 5 && want.every((w, i) => near(fromStart[i], w, 1)), '1 五支吊筋約在 549.6、1282.4、2015.2、2748、3480.8', fromStart);
  ok(ch.joints.every(j => sp.ts.some(t => Math.abs(t - j) <= sp.cell + 0.5)), '1 每個接頭前後 1 格內有吊筋');
  const sup = [Math.min(...subs.map(x => x.t)), ...sp.ts, Math.max(...subs.map(x => x.t))].sort((a, b) => a - b); ok(sup.slice(1).every((v, i) => v - sup[i] <= 2 * sp.cell + 1), '1 相鄰支撐點不超過 2 格');
  // 加
  const before = JSON.stringify(cur()), u0 = hist().undo.length, raw0 = it.rawMaterials[0].qty, nP = it.assemblyItems.length; appState().selectedObjs = [{ kind: 'wood', id: p.instanceId }];
  const r = api.hgrAdd(cur(), appState().selectedObjs); const c = cur();
  ok(r.n === 5 && c.assemblyItems.length === nP + 10, '1 加 5 組＝10 支料', [r.n, c.assemblyItems.length - nP]);
  ok(hist().undo.length === u0 + 1, '1 一次按鈕一個復原點');
  ok(/^已加 5 組吊筋（橫臂 450、豎臂現場逐支量，代表長度 194）/.test(r.msg) && r.msg.includes('子步驟「吊筋」'), '1 提示文字', r.msg);
  const hs = c.assemblySteps.find(s => s.title === '吊筋'); ok(hs && c.assemblySteps.indexOf(hs) === c.assemblySteps.findIndex(s => s.id === p.stepId) + 1, '1 新子步驟「吊筋」插在主骨那一步後面');
  ok(appState().activeSubStepId === hs.id, '1 切到吊筋那一步（才看得到）');
  ok(r.made.every(q => q.stepId === hs.id), '1 吊筋都在吊筋那一步');
  ok(JSON.stringify(appState().selectedObjs) === JSON.stringify([{ kind: 'wood', id: p.instanceId }]), '1 放下的料不自動選取');
  const arms = r.made.filter(q => /橫臂/.test(q.name)), legs = r.made.filter(q => /豎臂/.test(q.name)), rb = E(c, p);
  ok(arms.length === 5 && legs.length === 5, '1 橫臂 5、豎臂 5');
  ok(arms.every(q => q.length === 450) && legs.every(q => q.length === 194), '1 橫臂 450、豎臂 194（2600 − 2406）', [arms.map(q => q.length), legs.map(q => q.length)]);
  const pieces = ch.ids.map(id => c.assemblyItems.find(q => q.instanceId === id)), railBox = { min: [0, 1, 2].map(k => Math.min(...pieces.map(q => E(c, q).min[k]))), max: [0, 1, 2].map(k => Math.max(...pieces.map(q => E(c, q).max[k]))) };
  arms.forEach((q, i) => { const e = E(c, q); ok(near(e.max[1], 2600, 0.1) && near(e.max[1] - e.min[1], 27, 0.1) && near(e.max[0] - e.min[0], 450, 0.1) && near(e.max[2] - e.min[2], 33, 0.1), `1 橫臂 ${i} 頂貼樓板、寬面朝上、順主骨`, [e.min, e.max]);
    ok(e.min[2] <= railBox.min[2] + 6.1 && e.max[2] >= railBox.max[2] - 6.1, `1 橫臂 ${i} 在主骨正上方`); });
  legs.forEach((q, i) => { const e = E(c, q); ok(near(e.min[1], railBox.min[1], 0.1) && near(e.max[1], 2600, 0.1), `1 豎臂 ${i} 下端齊主骨底、上端齊橫臂頂`, [e.min[1], e.max[1]]);
    ok(near(e.max[2] - e.min[2], 27, 0.1) && near(e.max[0] - e.min[0], 33, 0.1), `1 豎臂 ${i} 寬面貼主骨側面`);
    ok(near(e.max[2], railBox.min[2], 0.15) || near(e.min[2], railBox.max[2], 0.15), `1 豎臂 ${i} 貼著主骨側面`, [e.min[2], e.max[2], railBox.min[2], railBox.max[2]]);
    const a = arms[i], ea = E(c, a); ok(near(ea.max[2], e.min[2], 0.15) || near(ea.min[2], e.max[2], 0.15), `1 豎臂 ${i} 也貼著橫臂側面`);
    ok(!c.assemblyItems.some(o => o !== q && !r.made.includes(o) && ov(E(c, o), e)), `1 豎臂 ${i} 沒撞到別的料`); });
  ok(!r.made.some(q => (c.site || []).some(x => ov(E(c, q), { min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }))), '1 吊筋沒插進樓板或牆');
  const ca = c.cutRequests.find(x => x.name === '吊筋橫臂'), cl = c.cutRequests.find(x => x.name === '吊筋豎臂（現場逐支量）');
  ok(ca && ca.targetLength === 450 && ca.qty === 5 && cl && cl.targetLength === 194 && cl.qty === 5, '1 裁切：另開吊筋橫臂 ×5、吊筋豎臂（現場逐支量）×5', [ca?.qty, cl?.qty]);
  ok(c.rawMaterials[0].qty > raw0, '1 步驟 1 備料跟著增加', [raw0, c.rawMaterials[0].qty]);
  const plan = api.computeCuttingPlan(c), placed = plan.results.flatMap(x => x.bins.flatMap(b => b.segments)).length; ok(placed >= c.cutRequests.reduce((t, x) => t + x.qty, 0), '1 裁切計畫排得下所有加工件', [placed]);
  // 重按：同一支主骨已有吊筋 → 略過，不疊兩套、不留復原點
  const n1 = c.assemblyItems.length, u1 = hist().undo.length, r2 = api.hgrAdd(c, [{ kind: 'wood', id: p.instanceId }]);
  ok(r2.n === 0 && c.assemblyItems.length === n1 && hist().undo.length === u1, '1 重按不疊兩套、不留復原點');
  ok(/已經有吊筋/.test(r2.msg), '1 重按提示已經有吊筋', r2.msg);
  // 選另一段（續接的另一支）也算同一支主骨
  const r3 = api.hgrAdd(c, [{ kind: 'wood', id: ch.ids[1] }]); ok(r3.n === 0 && /已經有吊筋/.test(r3.msg), '1 點續接的另一段也認得已經有吊筋');
  // 選到吊筋本身不出按鈕
  ok(api.hgrPick(c, [{ kind: 'wood', id: arms[0].instanceId }]).chains.length === 0, '1 選吊筋本身不出「加吊筋」');
  // 復原一次回原狀
  api.performUndo(); ok(JSON.stringify(cur()) === before, '1 復原一次回到加吊筋之前');
  ok(!cur().assemblySteps.some(s => s.title === '吊筋'), '1 復原後吊筋步驟也拿掉');
}

// ── 2. 選整組：只取不貼牆的主骨；副骨、牆邊的不吊 ──
{ const it = build(room()); const pk = api.hgrPick(it, allRefs(it)); ok(pk.chains.length === 3 && pk.wall === 2, '2 整組選取：3 支中間主骨、2 支貼牆的不吊', [pk.chains.length, pk.wall]);
  const sub = it.assemblyItems.find(p => /^橫撐/.test(p.name)); ok(api.hgrPick(it, [{ kind: 'wood', id: sub.instanceId }]).chains.length === 0, '2 單選副骨不出按鈕');
  const wr = rails(it).find(p => api.hgrWall(it, api.hgrChain(it, p, api.hgrBoxes(it)))); ok(wr && api.hgrPick(it, [{ kind: 'wood', id: wr.instanceId }]).chains.length === 0, '2 單選貼牆主骨（壁邊材）不出按鈕');
  const nR = it.rawMaterials[0].qty; const r = api.hgrAdd(it, allRefs(it)); ok(r.n === 15, '2 整組按一次加 15 組', r.n);
  ok(/貼牆的 2 支是壁邊材/.test(r.msg), '2 提示貼牆的不吊', r.msg);
  const hs = it.assemblySteps.find(s => s.title === '吊筋'); const rows = api.hgrRows(it, rails(it).map(p => p.instanceId)); console.log('  排數', rows, '說明', hs.desc.slice(0, 40));
  ok(rows === 4 && /副骨有 4 排（4 排以上）：每固定好一支主骨就先吊這支/.test(hs.desc), '2 房深 3000 是 4 排：說明改成每固定一支主骨就先吊', rows);
  // 每支主骨的接頭旁都有吊筋
  const BX = api.hgrBoxes(it); api.hgrPick(it, allRefs(it), BX).chains.forEach(ch => { const legs = it.assemblyItems.filter(q => /豎臂/.test(q.name)).map(q => E(it, q)).filter(e => [0, 1, 2].every(k => e.min[k] < ch.box.max[k] + 1 && e.max[k] > ch.box.min[k] - 1)).map(e => ch.T([(e.min[0] + e.max[0]) / 2, 0, (e.min[2] + e.max[2]) / 2]));
    ok(legs.length === 5 && ch.joints.every(j => legs.some(t => Math.abs(t - j) <= 366.4 + 0.5)), '2 接頭旁有吊筋', [legs.length]); });
  // 手動多備的保留：吊筋橫臂多備 2，再加一支手放的主骨，備的 2 還在
  const ca = it.cutRequests.find(x => x.name === '吊筋橫臂'); ca.qty += 2; save(); const q0 = ca.qty;
  const st = api.partAdd(it, it.rawMaterials[0], 1500, [0, 2480, 1300], [0, 0, 0], { name: '手放', stepId: 's1' }); save();
  const r2 = api.hgrAdd(it, [{ kind: 'wood', id: st.main[0].instanceId }]); ok(r2.n === 1 && ca.qty === q0 + 1 && ca.qty - api.cutPlaced(it, ca.id) === 2, '2 手動多備 2 支保留，新需求另外加', [r2.n, ca.qty, api.cutPlaced(it, ca.id)]);
  ok(it.assemblySteps.filter(s => s.title === '吊筋').length === 1 && r2.made.every(q => q.stepId === hs.id), '2 已有「吊筋」步驟就放進去');
  ok(it.rawMaterials[0].qty >= nR, '2 備料沒有變少');
}

{ // 小房間（深 1800，2 排）：骨架做完再吊
  newItem({ site: room(4000, 1800), stock: STK() }); save(); api.frameBuild(ceil(2400, { W: 1800 })); save(); const it = cur(); const r = api.hgrAdd(it, allRefs(it)); const hs = it.assemblySteps.find(s => s.title === '吊筋');
  ok(r.n > 0 && hs && /^整個骨架做完再吊/.test(hs.desc), '2 小房間（2 排）說明是骨架做完再吊', [r.n, api.hgrRows(it, rails(it).map(p => p.instanceId))]); }
// ── 3. 樑下自動變短；主骨穿進樑的略過；橫臂碰到樑邊會挪開 ──
{ const beam = [bx('RC 樑', -1050, 2500, -1500, -450, 2600, 1500)];
  const it = build(room(4000, 3000, 2600, beam)); const p = midRail(it); const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]);
  const legs = r.made.filter(q => /豎臂/.test(q.name)), L = legs.map(q => q.length).sort((a, b) => a - b); console.log('  樑下', L.join(','), r.msg);
  ok(r.n === 5 && L[0] === 94 && L.filter(v => v === 194).length === 4, '3 樑下那支豎臂 94（樑底 2500 − 主骨底 2406），其他 194', L);
  ok(/樑下 1 支較短（最短 94）/.test(r.msg) && /代表長度 194/.test(r.msg), '3 提示樑下較短', r.msg);
  const sb = it.site.map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })); ok(!r.made.some(q => sb.some(w => ov(E(it, q), w))), '3 吊筋都沒插進樑或樓板');
  const cuts = it.cutRequests.filter(x => /^吊筋豎臂/.test(x.name)).map(x => x.targetLength + 'x' + x.qty).sort().join(' '); ok(cuts === '194x4 94x1', '3 不同長度各一筆裁切', cuts);
  const arm = r.made.find(q => /橫臂/.test(q.name) && Math.abs(E(it, q).max[1] - 2500) < 0.2); ok(arm, '3 樑下那支橫臂貼樑底');
}
{ // 橫臂碰到樑邊：往旁邊挪，豎臂不動
  const beam = [bx('RC 樑', 300, 2500, -1500, 700, 2600, 1500)]; const it = build(room(4000, 3000, 2600, beam)); const p = midRail(it); const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]);
  const sb = it.site.map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })); ok(r.n === 5 && !r.made.some(q => sb.some(w => ov(E(it, q), w))), '3b 橫臂避開樑邊、沒插進樑', r.msg);
  const pairs = r.made.filter(q => /橫臂/.test(q.name)).map((a, i) => { const ea = E(it, a), el = E(it, r.made.filter(q => /豎臂/.test(q.name))[i]); return el.min[0] >= ea.min[0] - 0.1 && el.max[0] <= ea.max[0] + 0.1 && near(ea.max[1], el.max[1], 0.1); });
  ok(pairs.every(Boolean), '3b 豎臂都在自己橫臂的範圍內、上端齊橫臂頂');
}
{ // 主骨穿進樑：那幾處略過並說明
  const beam = [bx('RC 樑', -1050, 2420, -1500, -450, 2600, 1500)]; newItem({ site: room(4000, 3000, 2600, beam), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const it = cur(); const p = midRail(it);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); ok(r.n === 4 && /1 處沒加：主骨穿進「RC 樑」/.test(r.msg), '3c 主骨穿進樑的那處略過並提示', r.msg);
}

// ── 4. 沒有副骨可參考：平均分、間距 900 以內；接頭旁一定有 ──
{ newItem({ site: room() }); save(); const it = cur(); const a = api.partAdd(it, it.rawMaterials[0], 2000, [0, 2400, 0], [0, 0, 0], { name: '手放', stepId: 's1' }); save();
  const BX = api.hgrBoxes(it), ch = api.hgrChain(it, a.main[0], BX), sp = api.hgrSpots(ch, api.hgrSubs(it, ch, BX)); const sup = [ch.t0, ...sp.ts, ch.t1];
  ok(sp.cell === null && sp.ts.length === 2 && sup.slice(1).every((v, i) => v - sup[i] <= 900.5), '4 沒有副骨：2000 長平均分 2 支，間距 ≤ 900', sp.ts);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: a.main[0].instanceId }]); ok(r.n === 2 && r.made.filter(q => /豎臂/.test(q.name)).every(q => q.length === 2600 - 2383.5), '4 豎臂長度 216.5', r.made.map(q => q.length));
  const b = api.partAdd(it, it.rawMaterials[0], 3000, [0, 2400, 800], [0, 0, 0], { name: '手放', stepId: 's1' }); save(); const ch2 = api.hgrChain(it, b.main[0], api.hgrBoxes(it)), sp2 = api.hgrSpots(ch2, []);
  ok(ch2.joints.length === 1 && ch2.joints.every(j => sp2.ts.some(t => Math.abs(t - j) <= 450)), '4 續接的手放料：接頭 450 內有一支', [ch2.joints, sp2.ts]);
}

// ── 5. 不該出按鈕的：直立料、地面上的料（豎臂超過一支料長）、上面沒有樓板、緊貼樓板 ──
{ newItem({ site: room() }); save(); const it = cur(); const R0 = it.rawMaterials[0];
  const st = api.partAdd(it, R0, 2000, [0, 1000, 0], [0, 0, Math.PI / 2], { name: '直立', stepId: 's1' }), fl = api.partAdd(it, R0, 1500, [0, 16.5, 600], [0, 0, 0], { name: '地上', stepId: 's1' }), tp = api.partAdd(it, R0, 1500, [0, 2600 - 16.5, -600], [0, 0, 0], { name: '頂', stepId: 's1' }); save();
  ok(api.hgrPick(it, [{ kind: 'wood', id: st.main[0].instanceId }]).chains.length === 0, '5 直立料不出按鈕');
  ok(api.hgrPick(it, [{ kind: 'wood', id: fl.main[0].instanceId }]).chains.length === 0, '5 地上的料（豎臂超過一支料長）不出按鈕');
  ok(api.hgrPick(it, [{ kind: 'wood', id: tp.main[0].instanceId }]).chains.length === 0, '5 緊貼樓板的料（橫臂放不下）不出按鈕');
  const r = api.hgrAdd(it, [{ kind: 'wood', id: tp.main[0].instanceId }]); ok(r.n === 0 && hist().undo.length === 0, '5 硬按也不加、不留復原點', r.msg);
  newItem({ site: [] }); save(); const it2 = cur(); const fr = api.partAdd(it2, it2.rawMaterials[0], 1500, [0, 2400, 0], [0, 0, 0], { name: '浮', stepId: 's1' }); save(); ok(api.hgrPick(it2, [{ kind: 'wood', id: fr.main[0].instanceId }]).chains.length === 0, '5 上面沒有樓板不出按鈕');
  const r2 = api.hgrAdd(it2, []); ok(r2.n === 0 && /先點天花的主骨/.test(r2.msg), '5 沒選主骨時的提示', r2.msg);
}

// ── 6. 介面接上了 ──
{ ok(/renderRightInspector = function \(\) \{ _ri\(\); try \{ hgrPeek\(\);/.test(M), '6 右上小條包裝');
  ok(M.includes("btn.dataset.palMenu === 'frame'") && M.includes("label: '加吊筋（先選天花主骨）'"), '6 自動骨架選單有「加吊筋」');
  ok(M.includes("{ label: '加吊筋', run: hgrGo }") && M.includes("label: '加吊筋（天花主骨）'"), '6 右鍵選單、Ctrl K 有入口');
  ok(M.includes('data-hgr-add="1"') && /class="ip-grp ip-hgr"/.test(M), '6 小條按鈕');
  ok(/performUndo = function \(\.\.\.a\) \{ const a0 = appState\.activeSubStepId/.test(M), '6 復原後回到原本那一步');
}
// ── 7. 小條按鈕與按下去（假的 DOM） ──
{ const LN = M.split('\n'), fnSrc = n => { const i = LN.findIndex(l => l.startsWith('function ' + n + '(')); const o = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { o.push(LN[k]); if (LN[k] === '}') break; } return o.join('\n'); };
  let html = '', T = []; const bar = { querySelector: q => q === '[data-hgr-add]' ? (html.includes('data-hgr-add') ? {} : null) : q === '[data-ip="del"]' ? { insertAdjacentHTML: (w, h) => { html += h; } } : null, insertAdjacentHTML: (w, h) => { html += h; } };
  const doc = { querySelector: q => q === '#right-inspector .insp-peek' ? bar : null };
  const mk = new Function('document', 'appState', 'getCurrentItem', 'hgrPick', 'hgrAdd', 'showToast', 'renderAll', 'commitNudgeSession', fnSrc('hgrPeek') + '\n' + fnSrc('hgrGo') + '\nreturn { hgrPeek, hgrGo };');
  const U = mk(doc, S.appState, cur, (...a) => api.hgrPick(...a), (...a) => api.hgrAdd(...a), (m, t) => T.push([m, t || 'ok']), () => {}, () => {});
  const it = build(room()); const p = midRail(it), sub = it.assemblyItems.find(q => /^橫撐/.test(q.name));
  S.appState.selectedObjs = [{ kind: 'wood', id: sub.instanceId }]; html = ''; U.hgrPeek(); ok(html === '', '7 選副骨：小條沒有「加吊筋」');
  S.appState.selectedObjs = [{ kind: 'wood', id: p.instanceId }]; html = ''; U.hgrPeek(); ok(/>加吊筋<\/button>/.test(html) && /在這支主骨加 T 字吊筋/.test(html), '7 選主骨：小條有「加吊筋」', html);
  S.appState.selectedObjs = allRefs(it); html = ''; U.hgrPeek(); ok(/在這 3 支主骨加/.test(html), '7 選整組：按鈕寫這 3 支', html);
  S.appState.editStep = 2; html = ''; U.hgrPeek(); ok(html === '', '7 不在施工步驟不出按鈕'); U.hgrGo(); ok(T.pop()?.[1] === 'warning', '7 不在施工步驟按下去只提示'); S.appState.editStep = 3;
  S.appState.selectedObjs = [{ kind: 'wood', id: p.instanceId }]; U.hgrGo(); const t1 = T.pop(); ok(t1 && t1[1] === 'ok' && /^已加 5 組吊筋/.test(t1[0]), '7 按下去：加 5 組、一般提示', t1);
  U.hgrGo(); const t2 = T.pop(); ok(t2 && t2[1] === 'warning' && /已經有吊筋/.test(t2[0]), '7 再按：警告已經有吊筋', t2);
}
function appState() { return S.appState; }
console.log(`tF pass ${P} fail ${F}`);
