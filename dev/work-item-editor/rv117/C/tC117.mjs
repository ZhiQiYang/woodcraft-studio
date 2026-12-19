// 117C 回歸測試：天花吊筋（rv116 review2.json hang 組 C116-1～C116-5、C116-7～C116-9）
// 執行（在 scratchpad）：MOD=rv117/C/mod.mjs node rv117/C/tC117.mjs
// 對照組：MOD=rv117/base116.mjs node rv117/C/tC117.mjs → 各發現的斷言應該失敗
// 測試環境 rv117/C/hang_hC.mjs：rv116/B/h/hang_h.mjs 的副本，另外載入 116B、117C 附加區段（包裝），才看得到完整模組行為
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv117/C/mod.mjs';
const { api, cur, newItem, save, S, toasts, room, bx, STK, ceil, rails, r1, E, EL, allRefs, steps, sheetSteps } = await import(process.env.KIT_URL + 'rv117/C/hang_cmC.mjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const ttl = it => it.assemblySteps.map(s => s.title || '').join(',');
const at = (it, id) => it.assemblySteps.findIndex(s => s.id === id);
const cx = e => (e.min[0] + e.max[0]) / 2;
const isH = (it, p) => api.hgrIs(it, p);
// 一支主骨上，實際加上去的吊筋（豎臂位置 t、橫臂外框）
const onChain = (it, ch, made) => (made || []).filter(q => /豎臂/.test(q.name)).map(q => { const e = E(it, q), c = [(e.min[0] + e.max[0]) / 2, 0, (e.min[2] + e.max[2]) / 2]; return { t: ch.T(c), x: ch.X(c) }; }).filter(o => Math.abs(o.x - ch.xc) < 60).map(o => o.t).sort((a, b) => a - b);
const armsOn = (it, ch, made) => (made || []).filter(q => /橫臂/.test(q.name)).map(q => E(it, q)).filter(e => Math.abs(ch.X([(e.min[0] + e.max[0]) / 2, 0, (e.min[2] + e.max[2]) / 2]) - ch.xc) < 60);
const ovl = (a, b) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.5);

// ── C116-1：兩套天花在不同步驟，一次選兩套加吊筋：每套各自「骨架 → 吊筋 → 封板」 ──
{ newItem({ site: room(8000, 3000), stock: STK(), assemblySteps: [{ id: 's1', title: '客廳天花' }, { id: 's2', title: '走道天花' }] }); save();
  S.appState.activeSubStepId = 's1'; api.frameBuild(ceil(2400, { L: 3600 })); save(); const it = cur();
  it.assemblyItems.forEach(p => { p.pos[0] -= 2000; }); it.fasteners.forEach(f => { f.pos[0] -= 2000; }); it.extraLayers.forEach(l => { l.pos[0] -= 2000; }); save();
  S.appState.activeSubStepId = 's2'; const ob = ceil(2400, { L: 3600 }); ob.plane.trim = { x0: 0, x1: 4000, z0: -1500, z1: 1500 }; api.frameBuild(ob); save();
  S.appState.activeSubStepId = 's1'; const r = api.hgrAdd(cur(), allRefs(cur())); save(); const c = cur();
  console.log('  C116-1 加吊筋後：', steps(c), '|', sheetSteps(c));
  const side = sg => { const W = c.assemblyItems.filter(p => !isH(c, p) && sg * cx(E(c, p)) > 0), H = c.assemblyItems.filter(p => isH(c, p) && sg * cx(E(c, p)) > 0), L = c.extraLayers.filter(l => sg * cx(EL(c, l)) > 0);
    return { w: [...new Set(W.map(p => at(c, p.stepId)))], h: [...new Set(H.map(p => at(c, p.stepId)))], l: [...new Set(L.map(l => at(c, l.stepId)))], L }; };
  const A = side(-1), B = side(1);
  ok(r.n === 30, 'C116-1 兩套一起加 30 組', r.n);
  ok(A.w.length === 1 && A.h.length === 1 && A.l.length === 1 && A.w[0] < A.h[0] && A.h[0] < A.l[0], 'C116-1 客廳：骨架 → 吊筋 → 封板（吊筋在封板前）', JSON.stringify(A));
  ok(B.w.length === 1 && B.h.length === 1 && B.l.length === 1 && B.w[0] < B.h[0] && B.h[0] < B.l[0], 'C116-1 走道：骨架 → 吊筋 → 封板', JSON.stringify(B));
  ok(A.l[0] < B.w[0], 'C116-1 客廳的封板排在走道骨架之前（各自排在自己那套後面，不借用別套的吊筋步驟）', ttl(c));
  ok(c.assemblySteps[A.h[0]].title === '吊筋' && c.assemblySteps[A.l[0]].title === '封板' && c.assemblySteps[B.h[0]].title === '吊筋' && c.assemblySteps[B.l[0]].title === '封板', 'C116-1 步驟名稱對得上內容', ttl(c));
  ok((c.modRules || []).filter(r => r.sheet).every(r => { const L = c.extraLayers.filter(l => (r.layerIds || []).includes(l.id)); return L.length && L.every(l => l.stepId === r.sheet.stepId); }), 'C116-1 每條規則的 sheet.stepId 和它的面材同一步', sheetSteps(c));
  ok(/放在 2 個「吊筋」子步驟/.test(r.msg) && /2 套天花的面材原本和主骨在同一步，已各自移到自己吊筋之後的「封板」/.test(r.msg), 'C116-1 訊息照實說（2 個吊筋步驟、2 套各自封板）', r.msg);
  ok(S.appState.activeSubStepId === c.assemblySteps[A.h[0]].id && r.step === S.appState.activeSubStepId, 'C116-1 停在第一個「吊筋」步驟');
  const n0 = c.assemblyItems.length; api.performUndo(); ok(cur().assemblyItems.length === n0 - 60 && ttl(cur()) === '客廳天花,走道天花', 'C116-1 一次復原回到加吊筋前', ttl(cur())); }
// 單一套：訊息、步驟和原本一樣
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const r = api.hgrAdd(cur(), allRefs(cur())); save(); const c = cur();
  ok(ttl(c) === ',吊筋,封板' && /放在子步驟「吊筋」/.test(r.msg) && /面材原本和主骨在同一步，已把「封板」另開成下一步，排在吊筋之後/.test(r.msg), 'C116-1 單一套：1.骨架 2.吊筋 3.封板，訊息照舊', ttl(c) + ' | ' + r.msg); }
// 同一步有兩套，先吊 A、再吊 B：B 的面材併進已經在吊筋後面的「封板」，不再多開一組
{ newItem({ site: room(8000, 3000), stock: STK() }); save(); api.frameBuild(ceil(2400, { L: 3600 })); save(); const it = cur(); const A = it.assemblyItems.slice();
  A.forEach(p => { p.pos[0] -= 2000; }); it.fasteners.forEach(f => { f.pos[0] -= 2000; }); it.extraLayers.forEach(l => { l.pos[0] -= 2000; }); save();
  const ob = ceil(2400, { L: 3600 }); ob.plane.trim = { x0: 0, x1: 4000, z0: -1500, z1: 1500 }; api.frameBuild(ob); save(); const B = cur().assemblyItems.filter(p => !A.includes(p));
  api.hgrAdd(cur(), A.map(p => ({ kind: 'wood', id: p.instanceId }))); save(); const r2 = api.hgrAdd(cur(), B.map(p => ({ kind: 'wood', id: p.instanceId }))); save(); const c = cur();
  ok(ttl(c) === ',吊筋,封板' && c.extraLayers.every(l => at(c, l.stepId) === 2) && c.assemblyItems.filter(p => isH(c, p)).every(p => at(c, p.stepId) === 1), '先吊 A 再吊 B：還是 1.骨架 2.吊筋 3.封板（B 的板併進同一個封板）', steps(c) + ' | ' + r2.msg);
  ok(/已移到吊筋之後的「封板」/.test(r2.msg), '先吊 A 再吊 B：訊息說移到現成的「封板」', r2.msg); }

// ── C116-9：只對 A 加吊筋，隔壁 B 的面材不動 ──
{ newItem({ site: room(8000, 3000), stock: STK() }); save(); api.frameBuild(ceil(2400, { L: 3600 })); save(); const it = cur(); const A = it.assemblyItems.slice();
  A.forEach(p => { p.pos[0] -= 2000; }); it.fasteners.forEach(f => { f.pos[0] -= 2000; }); it.extraLayers.forEach(l => { l.pos[0] -= 2000; }); save();
  const ob = ceil(2400, { L: 3600 }); ob.plane.trim = { x0: 0, x1: 4000, z0: -1500, z1: 1500 }; api.frameBuild(ob); save();
  const rB = (cur().modRules || []).filter(r => r.sheet && cur().extraLayers.some(l => (r.layerIds || []).includes(l.id) && cx(EL(cur(), l)) > 0)), s0 = rB.map(r => r.sheet.stepId);
  const g = api.hgrAdd(cur(), A.map(p => ({ kind: 'wood', id: p.instanceId }))); save(); const c = cur();
  const LA = c.extraLayers.filter(l => cx(EL(c, l)) < 0), LB = c.extraLayers.filter(l => cx(EL(c, l)) > 0);
  ok(g.n === 15, 'C116-9 只吊 A：15 組', g.n);
  ok(LA.length === 8 && LA.every(l => c.assemblySteps[at(c, l.stepId)].title === '封板'), 'C116-9 A 的面材移到「封板」');
  ok(LB.length === 8 && LB.every(l => at(c, l.stepId) === 0), 'C116-9 B 的面材留在第 1 步（B 還沒吊，不搬）', steps(c));
  ok(rB.length && rB.every((r, i) => r.sheet.stepId === s0[i]), 'C116-9 B 的 sheet.stepId 不變', sheetSteps(c)); }

// ── C116-2：樑橫跨房間中央、主骨和樑垂直：樑下那段不吊，其他段照吊 ──
{ const beam = bx('RC 樑', -150, 2100, -1500, 150, 2600, 1500);
  newItem({ site: room(4000, 3000, 2600, [beam]), stock: STK() }); save(); const o = ceil(2400); api.frameBuild(o); const o2 = api.fbBeamGo(o, 'a'); api.frameBuild(o2); save(); const it = cur();
  const pk = api.hgrPick(it, allRefs(it)), r = api.hgrAdd(it, allRefs(it)); save(); const c = cur();
  console.log('  C116-2 樑在中間：', r.n, '組｜', r.msg);
  ok(pk.chains.length === 3 && pk.tight.length === 0, 'C116-2 3 支中間主骨都可以吊（不再整支判 tight）', `${pk.chains.length}/${pk.tight.length}`);
  ok(r.n >= 9, 'C116-2 樑兩邊照吊', r.n);
  const legs = (r.made || []).filter(q => /豎臂/.test(q.name)).map(q => E(c, q)), arms = (r.made || []).filter(q => /橫臂/.test(q.name)).map(q => E(c, q));
  ok(!legs.some(e => e.max[0] > -150 && e.min[0] < 150) && !arms.some(e => e.max[0] > -150 && e.min[0] < 150), 'C116-2 樑下沒有吊筋（豎臂、橫臂都不在樑下）');
  ok(legs.some(e => cx(e) < -150) && legs.some(e => cx(e) > 150), 'C116-2 樑的兩邊都有吊筋');
  ok(arms.every(e => Math.abs(e.max[1] - 2600) < 0.6), 'C116-2 橫臂都貼樓板（不是貼樑底）');
  ok(/3 支主骨在樑下 300mm 那段不吊（離樑底只有 21mm，放不下橫臂）：那段用墊木直接釘樑底，其他段照吊/.test(r.msg), 'C116-2 提示「樑下 300mm 那段不吊」', r.msg);
  ok(!/用墊木直接釘樑底$/.test(r.msg.split('；').find(s => /^樑下 \d+ 支主骨/.test(s)) || '') && !/處沒加：主骨離樑底不到/.test(r.msg), 'C116-2 不再出整支「樑下 N 支主骨離樑底只有…」、也不重複列「沒加」', r.msg); }
// 整支都離樓板太近：才算 tight，提示直接釘
{ newItem({ site: room(4000, 3000, 2100), stock: STK() }); save(); api.frameBuild(ceil(2040)); save(); const it = cur();
  const pk = api.hgrPick(it, allRefs(it)), r = api.hgrAdd(it, allRefs(it));
  ok(pk.chains.length === 0 && pk.tight.length === 3 && r.n === 0 && /3 支主骨離樓板只有 21mm，放不下吊筋橫臂（要 27mm）：用墊木直接釘樓板/.test(r.msg), 'C116-2 整支都放不下才算 tight（離樓板 21mm）', r.msg); }
// 主骨和樑平行（整支在樑下）：照舊整支 tight
{ const beam = bx('RC 樑', -2000, 2100, -100, 2000, 2600, 100);
  newItem({ site: room(4000, 3000, 2600, [beam]), stock: STK() }); save(); const o = ceil(2400); api.frameBuild(o); const o2 = api.fbBeamGo(o, 'a'); api.frameBuild(o2); save(); const it = cur();
  const BX = api.hgrBoxes(it), pk = api.hgrPick(it, allRefs(it), BX); const under = rails(it).filter(p => { const e = E(it, p); return e.max[2] > -100 && e.min[2] < 100; });
  const ids = new Set(pk.chains.flatMap(ch => ch.ids)); ok(!under.length || under.every(p => !ids.has(p.instanceId)), 'C116-2 整支壓在樑下的主骨不吊', under.length);
  const r = api.hgrAdd(it, allRefs(it)); ok(r.n > 0, 'C116-2 平行時其他主骨照吊', r.n); }

// ── C116-3：副骨 300（面材接縫旁兩格只差一格）：橫臂排開，沒有超過兩格的空檔 ──
const sweep = (L, sub) => { newItem({ site: room(L, 3000), stock: STK() }); save(); api.frameBuild(ceil(2400, { L, W: 3000, sub })); save(); const it = cur();
  const P0 = api.hgrPlan(it, allRefs(it)), r = api.hgrAdd(it, allRefs(it)); save(); const c = cur(), bad = [];
  P0.chains.forEach(ch => { const sp = ch.sp; if (!sp) { bad.push('沒有 sp（舊版）'); return; } const on = onChain(c, ch, r.made), sup = [sp.ends[0], ...on, sp.ends[1]], g = sup.slice(1).map((v, i) => v - sup[i]);
    if (g.some(v => v > sp.gl + 0.5)) bad.push(`xc=${r1(ch.xc)} 間距 ${g.map(r1)}`);
    const A = armsOn(c, ch, r.made); A.forEach((a, i) => A.slice(i + 1).forEach(b => { if (ovl(a, b)) bad.push(`xc=${r1(ch.xc)} 橫臂疊在一起`); })); });
  return { r, bad, P0 }; };
{ const { r, bad, P0 } = sweep(4500, 300);
  ok(!/沒加/.test(r.msg) && !bad.length, 'C116-3 副骨 300、房長 4500：每支主骨都沒有「沒加」，相鄰支撐點都 ≤ 兩格（603）', bad.join('；') + ' | ' + r.msg);
  ok(r.n === 21 && P0.out.every(g => g.arm.len === 450), 'C116-3 副骨 300：21 組（每支主骨 7 組，每兩格一支），橫臂都是 450（118A：854d863 省掉貼板縫的細分料後，舊的 27 組是那支多餘料造成的多補）', r.n); }
{ let bad = [], nm = 0; for (const sub of [250, 300]) for (let L = 1800; L <= 6000; L += 450) { const q = sweep(L, sub); if (/沒加/.test(q.r.msg)) nm++; bad.push(...q.bad.map(b => `副骨 ${sub} 房長 ${L} ${b}`)); }
  ok(!nm && !bad.length, 'C116-3 掃副骨 250／300、房長 1800～6000：沒有「沒加」、沒有超過兩格、橫臂不疊', `${nm} 次沒加；` + bad.slice(0, 4).join('；')); }
{ const { r, bad, P0 } = sweep(2550, 250);
  ok(!bad.length && !/沒加/.test(r.msg) && P0.out.every(g => g.arm.len === 400) && /橫臂 400（吊筋靠太近，450 排不開）/.test(r.msg), 'C116-3 副骨 250、房長 2550：450 怎麼排都疊到 → 這幾支主骨橫臂縮成 400，訊息講明', r.msg);
  const c = cur(); ok(c.cutRequests.some(x => x.name === '吊筋橫臂' && x.targetLength === 400 && x.qty === P0.out.length), 'C116-3 橫臂 400 另開加工件、數量對', c.cutRequests.filter(x => /吊筋/.test(x.name)).map(x => `${x.name} ${x.targetLength}×${x.qty}`).join('、')); }
// 真的放不下（上面有一片燈箱板擋住 1200mm）：明講「N 段超過兩格沒吊」
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const it = cur();
  it.extraLayers.push({ id: 'lbox', stepId: it.assemblySteps[0].id, name: '燈箱板', w: 1200, h: 10, d: 3000, pos: [900, 2500, 0], rot: [0, 0, 0], color: '#cccccc' }); save();
  const r = api.hgrAdd(it, allRefs(it)); console.log('  C116-3 燈箱板擋住：', r.msg);
  ok(r.n > 0 && /\d+ 段超過兩格沒吊（最大 \d+mm）：那裡放不下吊筋，請現場看位置補一支/.test(r.msg), 'C116-3 放不下時明講「N 段超過兩格沒吊（最大 …mm）」', r.msg);
  ok(cur().extraLayers.find(l => l.id === 'lbox').stepId === cur().assemblySteps[0].id, 'C116-9 燈箱板不是這套天花的面材，不搬'); }
// 上方局部是別的現場物件（不是樓板、不是樑）：提示寫它的名字，不叫人釘樓板
{ const pipe = bx('排水管', 300, 2450, -1500, 1500, 2600, 1500); newItem({ site: room(4000, 3000, 2600, [pipe]), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const it = cur();
  const r = api.hgrAdd(it, allRefs(it)); ok(r.n > 0 && /3 支主骨有 1200mm 那段上方被「排水管」擋住（只剩 11mm），不吊，其他段照吊/.test(r.msg), 'C116-2 局部被排水管擋住：寫名字、其他段照吊', r.msg); }

// ── C116-4／C116-5：取代 ──
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); api.hgrAdd(cur(), allRefs(cur())); save();
  ok(ttl(cur()) === ',吊筋,封板', 'C116-4 加吊筋後 1.骨架 2.吊筋 3.封板', ttl(cur()));
  const o = ceil(2400); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); let c = cur();
  ok(ttl(c) === '' && c.assemblySteps.length === 1 && c.extraLayers.every(l => l.stepId === c.assemblySteps[0].id), 'C116-4 取代後空的「吊筋」「封板」都拿掉，只剩骨架那一步', steps(c));
  api.hgrAdd(cur(), allRefs(cur())); save(); c = cur(); ok(ttl(c) === ',吊筋,封板', 'C116-4 再加吊筋：1.骨架 2.吊筋 3.封板（沒有多一個空的封板）', steps(c)); }
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); api.hgrAdd(cur(), allRefs(cur())); save(); const s1 = cur().assemblySteps[0].id;
  S.appState.activeSubStepId = cur().assemblySteps.find(s => s.title === '封板').id;
  const o = ceil(2400); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); let c = cur();
  ok(S.appState.activeSubStepId === s1 && c.assemblyItems.length && c.assemblyItems.every(p => p.stepId === s1) && c.assemblySteps.length === 1, 'C116-5 停在「封板」按取代：新骨架放回原骨架那一步', steps(c));
  api.hgrAdd(cur(), allRefs(cur())); save(); c = cur(); ok(ttl(c) === ',吊筋,封板' && c.assemblyItems.filter(p => !isH(c, p)).every(p => p.stepId === s1), 'C116-5 再加吊筋：1.骨架 2.吊筋 3.封板', steps(c)); }
// 停在「吊筋」按取代（116A 原本就對）：維持
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const g = api.hgrAdd(cur(), allRefs(cur())); save(); const s1 = cur().assemblySteps[0].id; ok(S.appState.activeSubStepId === g.step, '停在吊筋');
  const o = ceil(2400); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); const c = cur(); ok(S.appState.activeSubStepId === s1 && c.assemblyItems.every(p => p.stepId === s1), '停在「吊筋」按取代：新骨架也回原骨架那一步'); }
// 使用者自己開的「封板」（說明自己寫的）：取代後就算空了也不動
{ newItem({ site: room(), stock: STK(), assemblySteps: [{ id: 's1', title: '天花骨架' }, { id: 'sP', title: '封板', desc: '自己寫的：板要錯縫' }] }); save(); S.appState.activeSubStepId = 's1'; api.frameBuild(ceil(2400)); save();
  cur().extraLayers.forEach(l => { l.stepId = 'sP'; }); (cur().modRules || []).forEach(r => { if (r.sheet) r.sheet.stepId = 'sP'; }); save();
  const o = ceil(2400); api.frameBuild(o); api.frameBuild({ ...o, dup: 'replace', _del: o._ask }); save(); const c = cur();
  ok(c.assemblySteps.some(s => s.id === 'sP'), 'C116-4 使用者自己開的「封板」步驟不拿掉', ttl(c)); }

// ── C116-7：畸零格門檻改用「豎臂寬＋100」：166mm 的格子可以吊，不多吊 ──
for (const [L, want] of [[2400, [499.5, 1165.5, 1748]], [3600, [499.5, 1165.5, 1748, 2331.5, 2997.5]], [4200, [499.5, 1165.5, 1748, 2331.5, 2997.5, 3580]]]) {
  newItem({ site: room(L, 3000), stock: STK() }); save(); api.frameBuild(ceil(2400, { L, W: 3000, sub: 333 })); save(); const it = cur(), BX = api.hgrBoxes(it);
  const p = rails(it).find(p => { const ch = api.hgrChain(it, p, BX); return ch && !api.hgrWall(it, ch); }), ch = api.hgrChain(it, p, BX); ch.raw = api.hgrRaw(it, p);
  const sp = api.hgrSpots(ch, api.hgrSubs(it, ch, BX)), got = sp.ts.map(t => r1(ch.t1 - t)).sort((a, b) => a - b), en = sp.ends || [ch.t0, ch.t1], sup = [en[0], ...sp.ts, en[1]];
  ok(got.length === want.length && want.every((w, i) => Math.abs(got[i] - w) < 0.6), `C116-7 房長 ${L}、副骨 333：${want.length} 支（166mm 的格子也能吊，不再多吊）`, got);
  ok(sup.slice(1).every((v, i) => v - sup[i] <= (sp.gl || 2 * sp.cell + 2) + 1e-6), `C116-7 房長 ${L}：相鄰支撐點都在兩格內`);
  const r = api.hgrAdd(it, [{ kind: 'wood', id: p.instanceId }]); ok(r.n === want.length && !/沒加/.test(r.msg), `C116-7 房長 ${L}：按下去 ${want.length} 組`, r.msg); }
// 格子窄到放不下豎臂加一把槍（< 133）：照舊不吊
{ const ch = { t0: 0, t1: 2000, joints: [], raw: { w: 27, h: 33 } }, subs = [0, 120, 470, 820, 1170, 1520, 1870, 2000].map(t => ({ t, s: 1 })), sp = api.hgrSpots(ch, subs);
  ok(!sp.ts.some(t => t > 0 && t < 120) && !sp.ts.some(t => t > 1870 && t < 2000), 'C116-7 120mm、130mm 的畸零格不吊', sp.ts); }

// ── C116-8：只吊天花：架高地板（沒有面材）不出按鈕、不加 ──
for (const withSt of [true, false]) {
  newItem({ site: room(), stock: STK() }); save();
  const o = { L: 4000, W: 3000, ...(withSt ? { st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false } : { mods: '450' }), sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 0, yaw: 90, spin: 0, roll: false, at: 'floor' } };
  api.frameBuild(o); save(); let c = cur(); ok((c.modRules || []).length && c.modRules.every(r => r.hgAt === 'floor'), `C116-8 ${withSt ? '面材' : '模數'}地板：規則記下是地板（hgAt）`);
  if (withSt) { c.extraLayers.length = 0; (c.modRules || []).forEach(r => { r.layerIds = []; delete r.sheet; }); save(); }
  api.grpMove(c, allRefs(c), [0, 800, 0], '整組平移'); c = cur(); const pk = api.hgrPick(c, allRefs(c)), r = api.hgrAdd(c, allRefs(c));
  ok(pk.chains.length === 0 && r.n === 0 && !c.assemblyItems.some(p => isH(c, p)), `C116-8 ${withSt ? '面材地板拿掉面材' : '模數地板'}架高 800：不出「加吊筋」、硬按也不加`, `${pk.chains.length} 條、${r.n} 組`);
  // 舊存檔（規則沒記）：看幾何，房高一半以下不吊
  c.modRules.forEach(r => { delete r.hgAt; delete r.at; }); ok(api.hgrPick(c, allRefs(c)).chains.length === 0, `C116-8 ${withSt ? '面材' : '模數'}地板（規則沒記是哪一面）：在房高一半以下，不吊`); }
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2400)); save(); const c = cur();
  ok(c.modRules.every(r => r.hgAt === 'ceil'), 'C116-8 天花：規則記下是天花');
  ok(api.hgrPick(c, allRefs(c)).chains.length === 3, 'C116-8 天花照常可以吊 3 條');
  c.modRules.forEach(r => { delete r.hgAt; }); ok(api.hgrPick(c, allRefs(c)).chains.length === 3, 'C116-8 舊存檔天花（規則沒記，下面是封板面）照常可以吊');
  c.extraLayers.length = 0; c.modRules.forEach(r => { r.layerIds = []; delete r.sheet; }); ok(api.hgrPick(c, allRefs(c)).chains.length === 3, 'C116-8 舊存檔天花還沒封板（房高一半以上）照常可以吊'); }
// 牆面骨架（at: back）：規則記成牆，不吊
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild({ L: 2000, W: 2400, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 90, yaw: 0, spin: 0, roll: false, at: 'back' } }); save(); const c = cur();
  ok((c.modRules || []).length && c.modRules.every(r => r.hgAt === 'side'), 'C116-8 牆面骨架：規則記成牆（side）', (c.modRules || []).map(r => r.hgAt)); }

console.log(`tC117 pass ${P} fail ${F}`);
