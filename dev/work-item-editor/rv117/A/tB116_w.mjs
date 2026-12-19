// 117A：rv116/B/tB116.mjs 的副本，改用 rv117/A/hA117.mjs（含 117A mrChain 保險），並更新「舊資料貼齊」的預期（見檔內註解）
// 116B 回歸測試：review.json group B-1～B-4、hang F-1
// 執行（scratchpad 資料夾）：MOD=rv116/B/mod.mjs node rv116/B/tB116.mjs
// 測試環境 h/hB.mjs＝rv115/B/hB.mjs 加上 hgr* 函式與 116B 附加區段（原本的環境只抽具名函式，看不到重新指定的包裝）
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv116/B/mod.mjs';
const { api, cur, newItem, save, undo, S, THREE } = await import('./hA117.mjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const STK = () => [{ id: 'st', name: '板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
const W = (p) => ({ kind: 'wood', id: p.instanceId }), E = (it, p) => api.objExtent(it, W(p)), isHg = (it, p) => api.hgrIs(it, p);
const SH = (plane, x = {}) => ({ L: 3600, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', sub: 0, ra: 'r', rb: 'r', fx: false, plane, ...x });
const flat = { tilt: 0, yaw: 0, spin: 0, roll: false };
const build = (o) => { const it = cur(), a0 = new Set(it.assemblyItems.map(p => p.instanceId)), l0 = new Set(it.extraLayers.map(l => l.id)); const r = api.frameBuild(o); save(); return { ok: r !== false, w: it.assemblyItems.filter(p => !a0.has(p.instanceId)), l: it.extraLayers.filter(l => !l0.has(l.id)) }; };

// ── B-1：兩套頭尾貼齊，各自保持原樣；選整組只選到點到的那一套 ──
{ newItem({ stock: STK() }); save(); const it = cur(); const o = SH(flat); api.frameBuild(o); save(); api.frameBuild(o); save();
  const fgs = [...new Set(it.assemblyItems.map(p => p.fg))]; ok(fgs.length === 2 && fgs.every(Boolean), 'B-1 兩套各有 fg', fgs);
  const stat = (fg) => { const w = cur().assemblyItems.filter(p => p.fg === fg), L = (cur().modRules || []).filter(r => r.fg === fg).flatMap(r => r.layerIds || []); return { n: w.length, cross: w.filter(p => /橫撐/.test(p.name)).length, sh: L.length, z: [Math.min(...w.map(p => E(cur(), p).min[2])), Math.max(...w.map(p => E(cur(), p).max[2]))] }; };
  const s0 = fgs.map(stat); ok(s0.every(s => s.n === 15 && s.cross === 6 && s.sh === 4), 'B-1 產生後各 15 支料、6 橫撐、4 片面材', JSON.stringify(s0));
  const g2 = api.grpOfPart(it, W(it.assemblyItems.find(p => p.fg === fgs[1]))), g1 = api.grpOfPart(it, W(it.assemblyItems.find(p => p.fg === fgs[0]))), b1 = api.grpBox(it, g1), b2 = api.grpBox(it, g2);
  S.appState.selectedObjs = g2; const r = api.grpMove(it, g2, [b1.min[0] - b2.min[0], 0, b1.max[2] - b2.min[2]], '整組移動');
  const s1 = fgs.map(stat); ok(s1[0].n === 15 && s1[0].cross === 6 && s1[0].sh === 4 && s1[0].z[0] === -1800 && s1[0].z[1] === 1800, 'B-1 第一套不變（料 15、面材 4、Z -1800～1800）', JSON.stringify(s1[0]));
  ok(s1[1].n === 15 && s1[1].cross === 6 && s1[1].sh === 4 && s1[1].z[0] === 1800 && s1[1].z[1] === 5400, 'B-1 第二套只平移（料 15、面材 4、Z 1800～5400）', JSON.stringify(s1[1]));
  const heads = it.assemblyItems.filter(p => /橫撐 \d-[頭尾]/.test(p.name)); ok(heads.filter(p => p.fg === fgs[0]).every(p => Math.abs(Math.abs(p.pos[2]) - 1786.5) < 0.2) && heads.filter(p => p.fg === fgs[1]).every(p => [1813.5, 5386.5].some(z => Math.abs(p.pos[2] - z) < 0.2)), 'B-1 頭尾橫撐各留在自己的端點', heads.map(p => p.pos[2]).join(','));
  ok(S.appState.selectedObjs.length === 19, 'B-1 移動後選取仍是第二套 19 件', S.appState.selectedObjs.length);
  ok(r && !/頭尾貼在一起/.test(r.warn || ''), 'B-1 有分套標記時不必警告', r && r.warn);
  const g = api.grpOfPart(it, W(it.assemblyItems.find(p => p.fg === fgs[1] && /主料/.test(p.name)))); ok(g.length === 19 && g.every(x => x.kind !== 'wood' || api.getObjectData(it, x).fg === fgs[1]), 'B-1 移動後點第二套選整組＝19 件，沒有第一套的', g.length);
  undo(); ok(fgs.map(stat).every(s => s.n === 15 && s.sh === 4), 'B-1 Ctrl+Z 一次回原樣'); }
// 直接改座標＋存檔（模擬拖曳）也不合併
{ newItem({ stock: STK() }); save(); const it = cur(); const o = SH(flat); api.frameBuild(o); save(); api.frameBuild(o); save(); const f = [...new Set(it.assemblyItems.map(p => p.fg))];
  const g2 = api.grpOfPart(it, W(it.assemblyItems.find(p => p.fg === f[1]))), g1 = api.grpOfPart(it, W(it.assemblyItems.find(p => p.fg === f[0]))), b1 = api.grpBox(it, g1), b2 = api.grpBox(it, g2), dv = [b1.min[0] - b2.min[0], 0, b1.max[2] - b2.min[2]];
  g2.forEach(r => { const d = api.getObjectData(it, r); d.pos = d.pos.map((v, k) => v + dv[k]); }); save();
  ok(f.every(fg => it.assemblyItems.filter(p => p.fg === fg).length === 15), 'B-1 拖曳貼齊也各自 15 支（mrChain 不跨套）', f.map(fg => it.assemblyItems.filter(p => p.fg === fg).length).join('/')); }
// 各種排法：選整組不會選到另一套
const run = (tag, o1, rel, n) => { newItem({ stock: STK() }); save(); const it = cur(); const f1 = build(o1), f2 = build(o1); const g1 = api.grpOfPart(it, W(f1.w[0])), g2a = api.grpOfPart(it, W(f2.w[0])), b1 = api.grpBox(it, g1), b2 = api.grpBox(it, g2a);
  S.appState.selectedObjs = g2a; api.grpMove(it, g2a, [0, 1, 2].map(k => b1.min[k] + rel[k] - b2.min[k]), '整組移動'); const g2 = api.grpOfPart(it, W(f2.w.find(p => /主料/.test(p.name)) || f2.w[0])), fg1 = f1.w[0].fg, L1 = new Set((it.modRules || []).filter(r => r.fg === fg1).flatMap(r => r.layerIds || []));
  const extra = g2.filter(r => r.kind === 'wood' ? api.getObjectData(it, r).fg === fg1 : L1.has(r.id)).length; ok(g2.length === n && !extra, `B-1 ${tag}：選整組 ${n} 件、0 件屬於第一套`, `${g2.length}/${extra}`); };
run('天花頭尾相接', SH(flat), [0, 0, 3600], 19);
run('天花並排', SH(flat), [1830, 0, 0], 19);
run('參數骨架頭尾相接', { L: 2000, W: 900, mods: '450', ra: 'r', rb: 'r', fx: false, plane: flat }, [0, 0, 2000], 8);
run('立面 spin90 左右相鄰', SH({ tilt: 90, yaw: 0, spin: 90, roll: false }, { L: 2400, W: 2400 }), [2400, 0, 0], 19);
// 手動料頭接主料尾端：照舊被規則納入（79 號「手動延長主料」）
{ newItem({ stock: STK() }); save(); const it = cur(); const f1 = build(SH(flat)); const r = f1.w.find(p => /主料 2424/.test(p.name));
  api.partAdd(it, it.rawMaterials[0], 600, [r.pos[0], r.pos[1], r.pos[2] + 1212 + 300], r.rot, {}); save(); ok(api.grpOfPart(it, W(r)).length === 22, 'B-1 手動料接主料尾端仍納入（22 件）', api.grpOfPart(it, W(r)).length); }
// 舊資料（沒有 fg）：照舊會接成一條，但要警告；留 3mm 不警告
// 117A 更新預期：A116-2 的 mrChain 保險讓沒有 fg 的兩套貼齊後也不接成同一條主料 → 不必警告；另外檢查料數不變、沒有規則跨兩套
for (const [tag, gap, want] of [['貼齊', 0, false], ['留 3mm', 3, false]]) {
  newItem({ stock: STK() }); save(); const it = cur(); const o = SH(flat); api.frameBuild(o); save(); api.frameBuild(o); save();
  const f = [...new Set(it.assemblyItems.map(p => p.fg))], A = new Set(it.assemblyItems.filter(p => p.fg === f[1]).map(p => p.instanceId)), p2 = it.assemblyItems.find(p => p.fg === f[1]);
  it.assemblyItems.forEach(p => { delete p.fg; }); (it.modRules || []).forEach(r => { delete r.fg; }); save();
  const g2 = api.grpOfPart(it, W(p2)), g1 = api.grpOfPart(it, W(it.assemblyItems.find(p => !A.has(p.instanceId)))), b1 = api.grpBox(it, g1), b2 = api.grpBox(it, g2);
  S.appState.selectedObjs = g2; const r = api.grpMove(it, g2, [b1.min[0] - b2.min[0], 0, b1.max[2] + gap - b2.min[2]], '整組移動');
  ok(/兩套骨架頭尾貼在一起/.test((r && r.warn) || '') === want, `B-1 舊資料${tag}：${want ? '要' : '不'}警告接成同一條主料`, r && r.warn);
  save(); const n2 = cur().assemblyItems.length, cx = cur().modRules.filter(q => { const s = [q.first, q.last, ...(q.rails || []), ...(q.mids || [])]; return s.some(id => A.has(id)) && s.some(id => !A.has(id)); }).length; ok(n2 === 30 && cx === 0, `B-1 舊資料${tag}：存檔後兩套各管各的（料 30、跨套規則 0）`, `${n2}/${cx}`);
}

// ── B-2／F-1：吊筋跟著整組走 ──
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w, d, h = 2600) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 })); };
const CEIL = (L, Wd) => ({ L, W: Wd, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH: 2400 } });
const legOn = (it) => { const legs = it.assemblyItems.filter(q => isHg(it, q) && /豎臂/.test(q.name)), R = it.assemblyItems.filter(q => /^主料/.test(q.name)).map(q => E(it, q));
  return legs.filter(q => { const e = E(it, q); return R.some(b => Math.abs(b.min[1] - e.min[1]) < 0.2 && (Math.abs(b.max[2] - e.min[2]) < 0.2 || Math.abs(b.min[2] - e.max[2]) < 0.2 || Math.abs(b.max[0] - e.min[0]) < 0.2 || Math.abs(b.min[0] - e.max[0]) < 0.2) && [0, 2].some(k => Math.min(b.max[k], e.max[k]) - Math.max(b.min[k], e.min[k]) > 1)); }).length; };
const ovl = (a, b) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.5);
// group_hanger：4000×4000 房間、3000×3000 天花，對全部主骨加吊筋 → 選整組 → 轉 90°
{ newItem({ site: room(4000, 4000), stock: STK() }); save(); const it = cur(); api.frameBuild(CEIL(3000, 3000)); save();
  const rails = it.assemblyItems.filter(p => /^主料/.test(p.name)); const r = api.hgrAdd(it, rails.map(W)); save(); const hg = it.assemblyItems.filter(p => isHg(it, p));
  ok(r.n === 20 && hg.length === 40, 'B-2 加吊筋 20 組 40 支', `${r.n}/${hg.length}`);
  const g = api.grpOfPart(it, W(rails[0])); ok(g.filter(x => hg.some(h => h.instanceId === x.id)).length === 40, 'B-2 選整組含全部 40 支吊筋', g.length);
  ok(g[g.length - 1].id === rails[0].instanceId, 'B-2 點到的那支仍排在最後（移動箭頭在它身上）');
  const H0 = hg.map(p => [...p.pos]); S.appState.selectedObjs = g; const t = api.grpTurn(it, g, 90);
  ok(hg.filter((p, i) => p.pos.some((v, k) => Math.abs(v - H0[i][k]) > 0.5)).length === 40, 'B-2 轉 90° 後 40 支吊筋都跟著動');
  ok(legOn(it) === 20, 'B-2 轉完 20 支豎臂都還貼著主骨', legOn(it));
  const p2 = api.hgrPlan(cur(), cur().assemblyItems.filter(p => /^主料/.test(p.name)).map(W)); ok(p2.out.length === 0 && p2.has === 5 && !p2.loose, 'B-2 轉完再加吊筋：5 支主骨都算已經有吊筋，不重加', `${p2.out.length}/${p2.has}/${p2.loose}`);
  ok(!/吊筋/.test((t && t.warn) || ''), 'B-2 沒有吊筋留在原地的警告', t && t.warn); }
// hang_group：先選整組（75 件）→ 加吊筋 → 用原本的選取整組旋轉／往下移
const hb = () => { newItem({ site: room(4000, 3000), stock: STK() }); save(); const it = cur(); api.frameBuild(CEIL(4000, 3000)); save(); const R = it.assemblyItems.filter(p => /^主料/.test(p.name));
  const ch = (p) => api.hgrChain(it, p, api.hgrBoxes(it)), p = R.filter(q => !api.hgrWall(it, ch(q))).sort((a, b) => Math.abs(a.pos[2]) - Math.abs(b.pos[2]) || a.pos[0] - b.pos[0])[0]; const g = api.grpOfPart(it, W(p)); S.appState.selectedObjs = g; const r = api.hgrAdd(it, g); save(); return { it, p, g, r }; };
{ const { it, p, g, r } = hb(); ok(g.length === 75 && r.n === 15 && r.made.length === 30, 'F-1 選整組 75 件、加 15 組 30 支', `${g.length}/${r.n}`);
  ok(S.appState.selectedObjs.length === 75, 'F-1 加完吊筋不自動選取（選取仍 75 件）');
  const g2 = api.grpOfPart(it, W(p)); ok(g2.length === 105 && g2.filter(x => isHg(it, api.getObjectData(it, x))).length === 30, 'F-1 再按選整組＝105 件，含 30 支吊筋', g2.length);
  const t = api.grpTurn(it, S.appState.selectedObjs, 90); const it2 = cur(); ok(legOn(it2) === 15, 'F-1 用原本 75 件的選取轉 90°，吊筋也跟著轉（豎臂 15/15 貼主骨）', legOn(it2));
  const H = it2.assemblyItems.filter(q => isHg(it2, q)).map(q => E(it2, q)), Fr = it2.assemblyItems.filter(q => !isHg(it2, q)).map(q => E(it2, q)); ok(H.filter(h => Fr.some(f => ovl(h, f))).length === 0, 'F-1 轉完沒有吊筋插進骨架料');
  ok(S.appState.selectedObjs.length === 105 && S.appState.selectedObjs.filter(x => isHg(it2, api.getObjectData(it2, x) || {})).length === 30, 'F-1 轉完選取＝105 件（跟著動的 30 支吊筋也在選取裡）', S.appState.selectedObjs.length); }
{ const { it, g } = hb(); const m = api.grpMove(it, S.appState.selectedObjs, [0, -100, 0], '整組平移'); const it2 = cur();
  const legs = it2.assemblyItems.filter(q => isHg(it2, q) && /豎臂/.test(q.name)).map(q => E(it2, q)), rb = Math.min(...it2.assemblyItems.filter(q => /^主料/.test(q.name)).map(q => E(it2, q).min[1]));
  ok(legs.every(e => Math.abs(e.min[1] - rb) < 0.2) && legOn(it2) === 15, 'F-1 整組往下移 100：豎臂下端跟主骨底一起（15/15）', `${rb}/${legOn(it2)}`); }
// 吊筋已經和主骨脫開（只拖了骨架、沒帶吊筋）→ 加吊筋提示先刪掉；不再說「旁邊有「吊筋橫臂」擋住」
for (const [tag, dy] of [['骨架往下 100（吊筋懸空）', -100], ['骨架往上 20（吊筋插進主骨）', 20]]) {
  const { it, g } = hb(); g.forEach(x => { const d = api.getObjectData(it, x); if (d) d.pos = d.pos.map((v, k) => k === 1 ? v + dy : v); }); save();
  const n0 = it.assemblyItems.filter(q => isHg(it, q)).length, g2 = api.grpOfPart(it, g[g.length - 1]); ok(g2.filter(x => isHg(it, api.getObjectData(it, x))).length === 0, `F-1 ${tag}：脫開的吊筋不算這組`);
  const r = api.hgrAdd(it, g2); ok(r.n === 0 && /15 組舊吊筋已和主骨脫開，請先刪掉再加/.test(r.msg) && !/旁邊有「吊筋/.test(r.msg) && !/已經有吊筋/.test(r.msg), `F-1 ${tag}：提示「15 組舊吊筋已和主骨脫開，請先刪掉再加」`, r.msg);
  ok(it.assemblyItems.filter(q => isHg(it, q)).length === n0, `F-1 ${tag}：沒有多加吊筋`);
  // 刪掉舊吊筋後就能重加
  it.assemblyItems = it.assemblyItems.filter(q => !isHg(it, q)); save(); const r2 = api.hgrAdd(it, g2); ok(r2.n === 15 && !/脫開/.test(r2.msg), `F-1 ${tag}：刪掉舊吊筋後可重加 15 組`, r2.n + ' ' + r2.msg);
}
// 還貼著的吊筋：照舊算「已經有吊筋」，不會說脫開
{ const { it, g } = hb(); const r = api.hgrAdd(it, api.grpOfPart(it, g[g.length - 1])); ok(r.n === 0 && /已經有吊筋/.test(r.msg) && !/脫開/.test(r.msg), 'F-1 吊筋還貼著：提示已經有吊筋', r.msg); }
// 沒有吊筋的骨架：選整組照舊
{ newItem({ site: room(4000, 3000), stock: STK() }); save(); const it = cur(); api.frameBuild(CEIL(4000, 3000)); save(); const p = it.assemblyItems.find(q => /^主料/.test(q.name)); ok(api.grpOfPart(it, W(p)).length === 75, 'F-1 沒有吊筋時選整組仍 75 件'); }

// ── B-3：畫骨架套用到 3D（視窗關掉）之後也能選整組；只收簽章沒被改過的料 ──
{ const it = newItem(); save(); const sig = api.get('skSig'); const put = (L, pos, rot) => api.partAdd(it, it.rawMaterials[0], L, pos, rot, {}).main[0];
  const ps = [put(1800, [0, 16.5, 0], [0, 0, 0]), put(1800, [0, 16.5, 900], [0, 0, 0]), put(873, [-886.5, 16.5, 450], [0, Math.PI / 2, 0]), put(873, [886.5, 16.5, 450], [0, Math.PI / 2, 0])]; save();
  const done = { w: Object.fromEntries(ps.map(p => [p.instanceId, sig(p)])), l: {} };
  api.sk = { item: 'I', done, segs: [] }; ok(api.grpOfPart(it, W(ps[0])).length === 4, 'B-3 畫線視窗開著：選整組 4 件');
  api.sk = { keep: { segs: [], opts: {}, view: null, item: 'I', done } }; ok(api.grpOfPart(it, W(ps[0])).length === 4, 'B-3 套用後視窗關掉：選整組 4 件', api.grpOfPart(it, W(ps[0])).length);
  ps[3].pos = [ps[3].pos[0] + 300, ps[3].pos[1], ps[3].pos[2]]; ok(api.grpOfPart(it, W(ps[0])).length === 3, 'B-3 套用後被拖開的那支不再算進這組（3 件）', api.grpOfPart(it, W(ps[0])).length);
  ok(api.grpOfPart(it, W(ps[3])).length === 0, 'B-3 點被拖開的那支：沒有「選整組」');
  api.sk = { keep: { segs: [], opts: {}, view: null, item: 'OTHER', done } }; ok(api.grpOfPart(it, W(ps[0])).length === 0, 'B-3 別的工項畫的那一份不算');
  api.sk = null; ok(api.grpOfPart(it, W(ps[0])).length === 0, 'B-3 沒有畫骨架紀錄：不算一組'); }

// ── B-4：舊格式面材（sheet.x／y）整組旋轉、平移後面材跟著到對的位置 ──
const Qy = (deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180);
const rotP = (p, c, deg) => { const v = new THREE.Vector3(p[0] - c[0], p[1], p[2] - c[1]).applyQuaternion(Qy(deg)); return [v.x + c[0], v.y, v.z + c[1]]; };
for (const [tag, dv, deg] of [['整組轉 90°', null, 90], ['整組轉 -90°', null, -90], ['整組平移 ΔX=+500', [500, 0, 0], 0], ['整組平移 ΔZ=-300', [0, 0, -300], 0]]) {
  const it = newItem({ stock: STK() }); save(); api.frameBuild(SH(flat, { sub: 0 })); save(); const byId = new Map(it.assemblyItems.map(p => [p.instanceId, p]));
  it.modRules.forEach(r => { if (!r.sheet) return; const A = byId.get(r.first); r.sheet.x = A.pos[0] + r.sheet.off[0]; r.sheet.y = A.pos[1] + r.sheet.off[1]; delete r.sheet.off; r.sig = ''; }); save();
  const L0 = it.extraLayers.map(l => [...l.pos]), g = api.grpOfPart(it, W(it.assemblyItems.find(p => /主料/.test(p.name)))), b = api.grpBox(it, g), c = [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
  S.appState.selectedObjs = g; if (deg) api.grpTurn(it, g, deg); else api.grpMove(it, g, dv); save();
  const want = L0.map(p => deg ? rotP(p, c, deg) : p.map((v, k) => v + dv[k])), got = it.extraLayers.map(l => l.pos), off = Math.max(...want.map(w => Math.min(...got.map(q => Math.hypot(q[0] - w[0], q[1] - w[1], q[2] - w[2])))));
  ok(got.length === 4 && off < 0.5, `B-4 舊格式 ${tag}：4 片面材到對的位置（最遠差 ${off.toFixed(1)}mm）`);
  ok(it.modRules.filter(r => r.sheet).every(r => Array.isArray(r.sheet.off) && r.sheet.x === undefined && r.sheet.y === undefined), `B-4 ${tag}：已換成 off 格式`);
  undo(); const back = Math.max(...L0.map(w => Math.min(...cur().extraLayers.map(q => Math.hypot(q.pos[0] - w[0], q.pos[1] - w[1], q.pos[2] - w[2])))));
  ok(back < 0.5, `B-4 ${tag}：Ctrl+Z 後面材回原位`, back);
}
// 新格式不受影響
{ const it = newItem({ stock: STK() }); save(); api.frameBuild(SH(flat)); save(); const offs = JSON.stringify(it.modRules.filter(r => r.sheet).map(r => r.sheet.off)); const g = api.grpOfPart(it, W(it.assemblyItems.find(p => /主料/.test(p.name))));
  api.grpMove(it, g, [100, 0, 0]); ok(JSON.stringify(it.modRules.filter(r => r.sheet).map(r => r.sheet.off)) === offs, 'B-4 新格式 off 平移後不變'); }
console.log(`tB116 pass ${P} fail ${F}`);
