// 116C 回歸測試：吊筋位置與步驟（review.json hang 組 F-3～F-9）
// 執行（任何資料夾都可以）：MOD=rv116/C/mod.mjs node <KIT>/rv116/C/tC.mjs
// 對照組：MOD=rv115/base115F.mjs 跑，F-3～F-9 的斷言應該失敗
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv116/C/mod.mjs';
const H = await import(process.env.KIT_URL + 'rv116/C/hC.mjs');
const { api, cur, newItem, save, S, toasts } = H;
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1) => Math.abs(a - b) <= e, r1 = v => Math.round(v * 10) / 10;
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600, extra = []) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 })).concat(extra); };
const STK = (w = 915, d = 1830) => [{ id: 'st', name: '矽酸鈣板', w, h: 6, d, qty: 1, color: '#ffffff' }];
const ceil = (atH = 2400, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH } });
const E = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId }), EL = (it, l) => api.objExtent(it, { kind: 'layer', id: l.id });
const ov = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
const rails = it => it.assemblyItems.filter(p => /^主料/.test(p.name)), allRefs = it => it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId }));
const hist = () => S.hist.I || { undo: [], redo: [] };
const build = (site, o = {}, stk = STK(), atH = 2400) => { newItem({ site, stock: stk }); save(); api.frameBuild(ceil(atH, o)); save(); toasts.length = 0; return cur(); };
const midRail = it => { const r = rails(it).filter(p => !api.hgrWall(it, api.hgrChain(it, p, api.hgrBoxes(it)))); return r.sort((a, b) => Math.abs(a.pos[2]) - Math.abs(b.pos[2]) || a.pos[0] - b.pos[0])[0]; };
// 一支主骨的副骨格子、吊筋位置（hgrSpots）與檢查用的量
const spotsOf = (it, p) => { const BX = api.hgrBoxes(it), ch = api.hgrChain(it, p, BX); ch.raw = api.hgrRaw(it, p); const subs = api.hgrSubs(it, ch, BX), sp = api.hgrSpots(ch, subs);
  const nP = subs.filter(x => x.s === 1).length, sd = nP >= subs.length - nP ? 1 : -1, cs = [...new Set(subs.filter(x => x.s === sd).map(x => r1(x.t)))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1);
  const lim = 2 * sp.cell + Math.max(2, sp.cell * 0.01); return { ch, sp, cs, lim, cell: sp.cell, BX }; };
// 支撐點（兩端副骨＋吊筋）相鄰都不超過兩格；兩端的吊筋都不是多吊的（拿掉後仍在兩格內、接頭也有別支顧著，就算多吊）
const checkSpots = (tag, q) => { const { ch, sp, cs, lim, cell } = q, ts = sp.ts, sup = [cs[0], ...ts, cs[cs.length - 1]];
  ok(sup.slice(1).every((v, i) => v - sup[i] <= lim + 1e-6), `${tag}：相鄰支撐點都在兩格內（${r1(lim)}）`, sup.slice(1).map((v, i) => r1(v - sup[i])));
  ok(ch.joints.every(j => ts.some(t => Math.abs(t - j) <= cell + 0.5)), `${tag}：接頭前後 1 格內有吊筋`);
  const redundant = i => { const rest = ts.filter((_, k) => k !== i), s2 = [cs[0], ...rest, cs[cs.length - 1]]; return s2.slice(1).every((v, k) => v - s2[k] <= lim) && ch.joints.every(j => rest.some(t => Math.abs(t - j) <= cell + 0.5)); };
  ok(!ts.length || (!redundant(0) && !redundant(ts.length - 1)), `${tag}：兩端沒有多吊的吊筋`, ts.map(t => r1(ch.t1 - t))); };
const legsFromPlusX = (it, ch, made) => (made || []).filter(q => /豎臂/.test(q.name)).map(q => { const e = E(it, q); return r1(ch.t1 - ch.T([(e.min[0] + e.max[0]) / 2, 0, (e.min[2] + e.max[2]) / 2])); }).sort((a, b) => a - b);

// ── F-3：遠端多吊一支 ──
{ const it = build(room(), { sub: 348.9 }, STK(1220, 2440)); const p = midRail(it), q = spotsOf(it, p), fx = q.sp.ts.map(t => r1(q.ch.t1 - t)).sort((a, b) => a - b);
  console.log('  F-3 1220×2440、副骨 348.9：吊筋離 +x 端', fx.join(', '));
  ok(fx.length === 5 && [523.3, 1221.2, 1919, 2615.9, 3314.2].every((w, i) => near(fx[i], w, 0.6)), 'F-3 一支主骨 5 組，不在 3912 多吊', fx);
  ok(!fx.some(v => v > 3900), 'F-3 最後一支不在離遠端 88mm 的畸零格');
  checkSpots('F-3 348.9', q);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); ok(r.n === 5 && !/沒加/.test(r.msg), 'F-3 按加吊筋：5 組、沒有「沒加」', r.msg);
  const it2 = build(room(), { sub: 348.9 }, STK(1220, 2440)); const r2 = api.hgrAdd(it2, allRefs(it2)); ok(r2.n === 10, 'F-3 整組（2440 板只有 2 支中間主骨）共 10 組（原本 12 組）', r2.n); }
for (const Lr of [3000, 3400, 3700, 4000, 4300, 4600, 5000]) { // 掃房長
  const it = build(room(Lr, 3000), { L: Lr }); const p = midRail(it), q = spotsOf(it, p); checkSpots(`F-3 房長 ${Lr}`, q);
  if (Lr === 3400) { const fx = q.sp.ts.map(t => r1(q.ch.t1 - t)).sort((a, b) => a - b); ok(fx.length === 4 && near(r1(q.ch.t1 - q.ch.t0) - fx[3], 652, 1), 'F-3 房長 3400：4 支，最後一支離遠端 652（不再在 58 多吊）', fx); } }

// ── F-4：每兩格一支固定、第一支 1.5 格；>450 只提示；容差；畸零格不吊 ──
for (const [sub, nWant] of [[366.4, 5], [305, 6], [280, 7], [458, 4]]) {
  const it = build(room(), { sub }); const p = midRail(it), q = spotsOf(it, p), { ch, sp, cs } = q;
  const rev = (() => { const d = cs.slice(1).map((v, i) => v - cs[i]); return Math.abs(d[d.length - 1] - sp.cell) < Math.abs(d[0] - sp.cell) - 0.5; })(), st = rev ? ch.t1 : ch.t0; // 起鋪端的牆（主骨端）
  const fromSt = sp.ts.map(t => r1(Math.abs(t - st))).sort((a, b) => a - b), gaps = fromSt.slice(1).map((v, i) => r1(v - fromSt[i]));
  console.log(`  F-4 副骨 ${sub}：吊筋離起鋪端的牆 ${fromSt.join(', ')}；間距 ${gaps.join(', ')}`);
  ok(near(sp.cell, sub, 0.6), `F-4 副骨 ${sub}：格子 ${sub}`, sp.cell);
  ok(near(fromSt[0], 1.5 * sub, 1), `F-4 副骨 ${sub}：第一支離牆 1.5 格（${r1(1.5 * sub)}）`, fromSt[0]);
  ok(near(gaps[0], 2 * sub, 1.5), `F-4 副骨 ${sub}：第二支再隔 2 格（${r1(2 * sub)}）`, gaps[0]);
  ok(gaps.every(g => g <= 2 * sub + Math.max(2, sub * 0.01) + 1e-6), `F-4 副骨 ${sub}：相鄰吊筋都不超過 2 格`, gaps);
  ok(sp.ts.length === nWant, `F-4 副骨 ${sub}：一支主骨 ${nWant} 組`, sp.ts.length);
  ok(sp.wide === (sub > 450 ? 1 : 0), `F-4 副骨 ${sub}：wide 旗標`, sp.wide);
  checkSpots(`F-4 副骨 ${sub}`, q);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]);
  ok(r.n === nWant && !/沒加/.test(r.msg), `F-4 副骨 ${sub}：按下去 ${nWant} 組、沒有多餘的「沒加」`, r.msg);
  ok(sub > 450 ? /副骨間距 458mm 超過 450：吊筋照樣每兩格一支，請先確認副骨間距/.test(r.msg) : !/超過 450/.test(r.msg), `F-4 副骨 ${sub}：>450 才提示確認副骨間距`, r.msg);
}
{ // 副骨 250：每片面材邊有 81mm 的畸零格，不吊在畸零格裡
  const it = build(room(), { sub: 250 }); const p = midRail(it), q = spotsOf(it, p), { sp, cs } = q, cells = cs.slice(1).map((v, i) => ({ a: cs[i], b: v }));
  const inSliver = sp.ts.filter(t => cells.some(c => t > c.a && t < c.b && c.b - c.a < 133));
  ok(inSliver.length === 0, 'F-4 副骨 250：沒有吊筋落在畸零格（< 133mm）', inSliver.map(t => r1(q.ch.t1 - t)));
  checkSpots('F-4 副骨 250', q);
  // 面材接縫旁的畸零格逼得兩支只隔 250～330，橫臂（450）會互相擋到：最多 1 處，且只會是「和另一組吊筋擋到」（已知限制，見回報）
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); console.log('  F-4 副骨 250：', r.msg); ok(r.n >= sp.ts.length - 1 && !/沒加：(?!和另一組吊筋擋到)/.test(r.msg), 'F-4 副骨 250：沒有因為畸零格冒出的「沒加」', r.msg); }
{ // 只有面材接縫的橫撐（一格 1818）：每格中間一支、補到 900 以內，並提示
  const it = build(room(), { sub: 0 }); const p = midRail(it), q = spotsOf(it, p), sup = [q.cs[0], ...q.sp.ts, q.cs[q.cs.length - 1]];
  ok(q.sp.wide === 2 && sup.slice(1).every((v, i) => v - sup[i] <= 901), 'F-4 一格 1818：間距補到 900 以內', sup.slice(1).map((v, i) => r1(v - sup[i])));
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); ok(/副骨間距 1818mm，一格就超過 900/.test(r.msg), 'F-4 一格 1818：提示確認副骨間距', r.msg); }

// ── F-5：吊筋排在封板之前 ──
for (const D of [1800, 3000]) {
  const it = build(room(4000, D), { W: D }); const s0 = it.assemblySteps[0].id, nL = it.extraLayers.length, fx0 = it.fasteners.map(f => f.stepId).join(), before = JSON.stringify(it), u0 = hist().undo.length;
  const r = api.hgrAdd(it, allRefs(it)); const St = it.assemblySteps, at = id => St.findIndex(s => s.id === id);
  console.log(`  F-5 房深 ${D}：`, St.map((s, i) => `${i + 1}.${s.title || '(骨架)'}`).join(' '));
  const ih = St.findIndex(s => s.title === '吊筋'), is = St.findIndex(s => s.title === '封板');
  ok(St.length === 3 && at(s0) === 0 && ih === 1 && is === 2, `F-5 房深 ${D}：步驟是 骨架 → 吊筋 → 封板`, St.map(s => s.title || ''));
  ok(it.extraLayers.length === nL && is >= 0 && it.extraLayers.every(l => l.stepId === St[is].id), `F-5 房深 ${D}：面材 ${nL} 片都移到「封板」`);
  ok(it.assemblyItems.filter(q => !api.hgrIs(it, q)).every(q => q.stepId === s0), `F-5 房深 ${D}：骨架料都留在原步驟`);
  ok(ih >= 0 && r.made.every(q => q.stepId === St[ih].id), `F-5 房深 ${D}：吊筋都在「吊筋」`);
  ok(is >= 0 && it.modRules.filter(m => m.sheet).every(m => m.sheet.stepId === St[is].id), `F-5 房深 ${D}：規則的 sheet.stepId 也改成「封板」（重排面材時不會跑回骨架那步）`);
  ok(it.fasteners.map(f => f.stepId).join() === fx0, `F-5 房深 ${D}：副骨接主骨的固定點留在骨架那一步`);
  ok(/已把「封板」另開成下一步，排在吊筋之後/.test(r.msg), `F-5 房深 ${D}：提示封板另開`, r.msg);
  ok(hist().undo.length === u0 + 1, `F-5 房深 ${D}：還是一個復原點`);
  api.performUndo(); ok(JSON.stringify(cur()) === before, `F-5 房深 ${D}：復原一次回到原狀（封板步驟也拿掉）`);
}
{ // 面材本來就在後面的步驟：不再另開封板，吊筋插在主骨後、封板前
  newItem({ site: room(), stock: STK(), assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '封板' }] }); save(); const it = cur(); S.appState.activeSubStepId = 's1'; api.frameBuild(ceil(2400)); save();
  it.extraLayers.forEach(l => { l.stepId = 's2'; }); it.modRules.forEach(m => { if (m.sheet) m.sheet.stepId = 's2'; }); save();
  const r = api.hgrAdd(cur(), allRefs(cur())); const St = cur().assemblySteps;
  ok(St.map(s => s.title).join() === '骨架,吊筋,封板' && !/另開/.test(r.msg), 'F-5 面材已在後面的步驟：骨架 → 吊筋 → 封板，不另開', St.map(s => s.title)); }

{ // 只點中間一支主骨：整套天花的面材一起移到「封板」（不會只搬那支底下的）；板上的固定點跟著板走；重排面材後還在「封板」
  const it = build(room()); const p = midRail(it), s0 = it.assemblySteps[0].id, sx = it.extraLayers[0], ex = EL(it, sx);
  it.fasteners.push({ id: 'fxSheet', stepId: s0, pos: [(ex.min[0] + ex.max[0]) / 2, ex.min[1], (ex.min[2] + ex.max[2]) / 2], label: '固定點' }); save();
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); const St = it.assemblySteps, sh = St.find(x => x.title === '封板');
  ok(r.n === 5 && sh && it.extraLayers.every(l => l.stepId === sh.id), 'F-5 單選一支主骨：整套面材都移到「封板」', it.extraLayers.map(l => l.stepId));
  ok(!!sh && it.fasteners.find(f => f.id === 'fxSheet').stepId === sh.id && it.fasteners.filter(f => f.id !== 'fxSheet').every(f => f.stepId === s0), 'F-5 板上的固定點跟著板、骨架的固定點留下');
  it.modRules.forEach(m => { m.sig = ''; }); api.applyModRules(it, []); ok(!!sh && it.extraLayers.length > 0 && it.extraLayers.every(l => l.stepId === sh.id), 'F-5 重排面材（applyModRules）後面材仍在「封板」', it.extraLayers.map(l => l.stepId)); }
// ── F-6：已有的「吊筋」步驟在主骨之前，另開新的 ──
{ newItem({ site: room(), assemblySteps: [{ id: 's1', title: '客廳天花主骨' }, { id: 's2', title: '封板' }, { id: 's3', title: '走道天花主骨' }] }); save(); const it = cur(); const R0 = it.rawMaterials[0];
  const A = api.partAdd(it, R0, 2000, [0, 2400, -1000], [0, 0, 0], { name: '主骨A', stepId: 's1' }), B = api.partAdd(it, R0, 2000, [0, 2400, 1000], [0, 0, 0], { name: '主骨B', stepId: 's3' }); save();
  S.appState.activeSubStepId = 's1'; const ra = api.hgrAdd(cur(), [{ kind: 'wood', id: A.main[0].instanceId }]);
  S.appState.activeSubStepId = 's3'; const rb = api.hgrAdd(cur(), [{ kind: 'wood', id: B.main[0].instanceId }]); const c = cur(), at = id => c.assemblySteps.findIndex(s => s.id === id);
  console.log('  F-6 步驟：', c.assemblySteps.map((s, i) => `${i + 1}.${s.title}`).join(' '));
  ok(rb.n > 0 && rb.made.every(q => at(q.stepId) > at(B.main[0].stepId)), 'F-6 主骨B 的吊筋排在主骨B 之後', [at(B.main[0].stepId), at(rb.made[0]?.stepId)]);
  ok(ra.made.every(q => at(q.stepId) === 1) && c.assemblySteps.filter(s => s.title === '吊筋').length === 2, 'F-6 客廳的吊筋還在第 2 步，走道另開一個「吊筋」');
  ok(c.assemblySteps.map(s => s.title).join() === '客廳天花主骨,吊筋,封板,走道天花主骨,吊筋', 'F-6 步驟順序', c.assemblySteps.map(s => s.title)); }

// ── F-7：樑下主骨放不下橫臂要講清楚 ──
const beam = bx('RC 樑', -2000, 2100, -1500, 2000, 2600, -1200); // 沿後牆、寬 300、樑底 2100
{ newItem({ site: room(4000, 3000, 2600, [beam]), stock: STK() }); save(); const o = ceil(2400); api.frameBuild(o); api.frameBuild(api.fbBeamGo(o, 'a')); save(); toasts.length = 0; const it = cur();
  const ub = rails(it).find(p => { const e = E(it, p); return e.min[2] > -1500 && e.max[2] < -1200; }), e = E(it, ub); ok(ub && near(2100 - e.max[1], 21, 0.6), 'F-7 樑下主骨離樑底 21', ub && 2100 - e.max[1]);
  const pk = api.hgrPick(it, [{ kind: 'wood', id: ub.instanceId }]); ok(pk.chains.length === 0 && (pk.tight || []).length === 1 && pk.tight[0].beam && near(pk.tight[0].gap, 21, 0.6), 'F-7 hgrPick 記下放不下的主骨（tight）', pk.tight);
  const u0 = hist().undo.length, r = api.hgrAdd(it, [{ kind: 'wood', id: ub.instanceId }]);
  ok(r.n === 0 && /^樑下 1 支主骨離樑底只有 21mm，放不下吊筋橫臂（要 27mm）：用墊木直接釘樑底/.test(r.msg) && !/先點天花的主骨/.test(r.msg) && hist().undo.length === u0, 'F-7 單選硬按：明講用墊木直接釘樑底，不回「先點天花的主骨」', r.msg);
  const r2 = api.hgrAdd(it, allRefs(it)); ok(r2.n === 10 && /樑下 1 支主骨離樑底只有 21mm，放不下吊筋橫臂（要 27mm）：用墊木直接釘樑底/.test(r2.msg), 'F-7 選整組：提示裡有這支', r2.msg);
  ok(!api.hgrWall(it, api.hgrChain(it, ub, api.hgrBoxes(it))), 'F-7 樑在主骨上方、不是側面：不算壁邊材'); }
{ newItem({ site: room() }); save(); const it = cur(); const tp = api.partAdd(it, it.rawMaterials[0], 1500, [0, 2600 - 16.5, -600], [0, 0, 0], { name: '頂', stepId: 's1' }); save();
  const r = api.hgrAdd(it, [{ kind: 'wood', id: tp.main[0].instanceId }]); ok(r.n === 0 && /^1 支主骨已經頂到樓板：直接用鋼釘釘樓板，不用吊筋/.test(r.msg), 'F-7 主骨貼著樓板：提示直接釘樓板', r.msg); }

// ── F-8：貼樑側的主骨算壁邊材 ──
{ newItem({ site: room(4000, 3000, 2600, [beam]), stock: STK() }); save(); const o = ceil(2400, { sub: 0 }); api.frameBuild(o); api.frameBuild(api.fbBeamGo(o, 'b')); save(); toasts.length = 0; const it = cur(); const BX = api.hgrBoxes(it);
  const sr = rails(it).find(p => { const ch = api.hgrChain(it, p, BX); return ch && near(-ch.xc, -1186.5, 1); }), ch = api.hgrChain(it, sr, BX);
  ok(api.hgrWall(it, ch) === true && api.hgrWall(it, ch, 'beam') === true, 'F-8 貼樑側的主骨 hgrWall＝true');
  ok(api.hgrPick(it, [{ kind: 'wood', id: sr.instanceId }]).chains.length === 0, 'F-8 單選它：小條不出「加吊筋」');
  const pk = api.hgrPick(it, allRefs(it)); ok(pk.chains.length === 2 && pk.wall === 2 && pk.wallBeam === 1, 'F-8 整組：2 支可吊、壁邊材 2 支（其中 1 支在樑側）', [pk.chains.length, pk.wall, pk.wallBeam]);
  const r = api.hgrAdd(it, allRefs(it)); ok(/貼牆或樑側的 2 支是壁邊材，用鋼釘釘牆／樑側，不吊/.test(r.msg) && !/橫臂碰到「RC 樑」/.test(r.msg) && !/沒加/.test(r.msg), 'F-8 提示壁邊材含樑側、沒有「橫臂碰到樑」的失敗', r.msg);
  const r2 = api.hgrAdd(it, [{ kind: 'wood', id: sr.instanceId }]); ok(r2.n === 0 && /貼樑側的 1 支是壁邊材，用鋼釘釘樑側，不吊/.test(r2.msg), 'F-8 單選硬按：說明是樑側的壁邊材', r2.msg);
  const pillar = [bx('RC 柱', 1700, 0, -1500, 2000, 2600, -1200)]; newItem({ site: room(4000, 3000, 2600, pillar), stock: STK() }); save(); const it2 = cur(); const pk2 = api.hgrPick(it2, []); ok(pk2.wallBeam === 0, 'F-8 柱子不受影響'); }

// ── F-9：只吊天花；豎臂、橫臂碰到面材算擋住 ──
{ newItem({ site: room(), stock: STK() }); save();
  const o = { L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 0, yaw: 90, spin: 0, roll: false, at: 'floor' } };
  api.frameBuild(o); save(); let lift = 0;
  for (const up of [300, 450, 800]) { api.grpMove(cur(), allRefs(cur()), [0, up - lift, 0], '整組平移'); lift = up; const c = cur(), b = Math.min(...c.assemblyItems.map(p => E(c, p).min[1]));
    const pk = api.hgrPick(c, allRefs(c)); ok(near(b, up, 0.6) && pk.chains.length === 0, `F-9 架高地板（底面 ${up}）：不出「加吊筋」`, [b, pk.chains.length]);
    const nI = c.assemblyItems.length, u0 = hist().undo.length, r = api.hgrAdd(c, allRefs(c)); ok(r.n === 0 && c.assemblyItems.length === nI && hist().undo.length === u0, `F-9 架高地板（底面 ${up}）：硬按也不加`, r.msg);
    ok(!/放不下吊筋橫臂|頂到|支是壁邊材/.test(r.msg) && /^先點天花的主骨/.test(r.msg), `F-9 架高地板（底面 ${up}）：只說先點天花的主骨，不冒出樑下／壁邊材的說明`, r.msg); } }
{ // 天花上方另有一片水平板（例如維修口的蓋板）：碰到的那幾組略過並說明，其他照吊；吊筋不穿板
  const it = build(room()); const p = midRail(it), e = E(it, p);
  it.extraLayers.push({ id: 'lyX', stepId: it.assemblySteps[0].id, name: '夾板 #1', w: 600, h: 12, d: 600, pos: [-1200, 2520, (e.min[2] + e.max[2]) / 2], rot: [0, 0, 0], color: '#cc9', opacity: 1 }); save();
  const lb = EL(it, it.extraLayers.find(l => l.id === 'lyX')); ok(lb && lb.min[1] > e.max[1] && lb.max[1] < 2600, 'F-9 測試板放在主骨上方、樓板下方', lb);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); console.log('  F-9 天花上方有板：', r.msg);
  ok(r.n >= 3 && /處沒加：碰到面材「夾板」/.test(r.msg), 'F-9 碰到面材的那幾組略過並說明', r.msg);
  ok(!(r.made || []).some(q => ov(E(it, q), lb)), 'F-9 沒有吊筋穿過那片板');
  const it2 = build(room()); const p2 = midRail(it2); const r2 = api.hgrAdd(it2, [{ kind: 'wood', id: p2.instanceId }]); ok(r2.n === 5, 'F-9 一般天花照常 5 組', r2.n); }

console.log(`tC pass ${P} fail ${F}`);
