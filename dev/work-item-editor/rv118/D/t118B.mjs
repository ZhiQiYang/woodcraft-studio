// 118B 測試：第 21 項「細分料離板縫太近就不放」只套在新建立的規則，舊專案打開不被重排
// 執行（在 scratchpad）：node rv118/D/t118B.mjs        （預設 MOD=mod87.mjs＝rebuild118 產物；OLD=live854/modOld117E.mjs）
//   對照：MOD=live854/modNew854.mjs node rv118/D/t118B.mjs → (b) 應該失敗（證明測試抓得到 854 的問題）
process.chdir(process.env.KIT_DIR);
const H_URL = process.env.KIT_URL + 'rv118/A/xhang_h.mjs';
const NEW = process.env.MOD || 'mod87.mjs', OLDM = process.env.OLD || 'live854/modOld117E.mjs';
process.env.SOFT ||= '1';
process.env.MOD = OLDM; const O = await import(H_URL + '?old');
process.env.MOD = NEW; const N = await import(H_URL + '?new');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const r1 = v => Math.round(v * 10) / 10;
const ST1 = { assemblySteps: [{ id: 's1', title: '骨架', desc: '', phase: '' }] }; // validateWorkItem 要求步驟有 title
const STK = (w = 915, d = 1830) => [{ id: 'st', name: '矽酸鈣板', w, h: 6, d, qty: 1, color: '#ffffff' }];
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 })); };
const ceil = (atH = 2400, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH } });
const wall = (spin, roll) => ({ L: 2400, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'block', stag: false, sub: 360, ra: 'r', rb: 'r', fx: false, plane: { tilt: 90, yaw: 0, spin, roll, at: 'back' } });
// 沿主料方向，每一條橫撐線的中心位置、料厚（同 rv118/A/t21.mjs）
const lines = (H, it) => {
  const X = it.assemblyItems.map(p => { const e = H.api.objExtent(it, { kind: 'wood', id: p.instanceId }), s = [0, 1, 2].map(k => e.max[k] - e.min[k]), c = [0, 1, 2].map(k => (e.min[k] + e.max[k]) / 2); return { p, s, c, ax: s.indexOf(Math.max(...s)) }; });
  const R = X.filter(q => /^主料/.test(q.p.name)); const g = R.length ? R[0].ax : 0;
  const cr = X.filter(q => q.ax !== g && !/^主料|續接/.test(q.p.name));
  const pos = [...new Set(cr.map(q => r1(q.c[g])))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.5);
  return { g, pos, t: cr.length ? r1(Math.min(...cr.map(q => q.s[g]))) : 0 };
};
const near = ({ pos, t }) => pos.slice(1).map((v, i) => [pos[i], v]).filter(([a, b]) => b - a < 1.5 * t - 1e-6);
// 料的指紋：id → 位置；裁切：id → 數量
const snap = it => ({ n: it.assemblyItems.length, pos: Object.fromEntries(it.assemblyItems.map(p => [p.instanceId, p.pos.map(r1).join(',')])), cut: Object.fromEntries(it.cutRequests.map(c => [c.id, c.qty])), mids: (it.modRules || []).map(r => (r.mids || []).length).join(','), fx: it.fasteners.length });
const diff = (a, b) => { const d = []; if (a.n !== b.n) d.push(`料數 ${a.n}→${b.n}`); for (const k of Object.keys(a.pos)) if (a.pos[k] !== b.pos[k]) d.push(`${k}: ${a.pos[k]}→${b.pos[k] || '(刪掉)'}`); for (const k of Object.keys(a.cut)) if (a.cut[k] !== b.cut[k]) d.push(`裁切 ${k}: ${a.cut[k]}→${b.cut[k]}`); if (a.mids !== b.mids) d.push(`細分數 ${a.mids}→${b.mids}`); if (a.fx !== b.fx) d.push(`固定點 ${a.fx}→${b.fx}`); return d; };

// ── (a) 新產生：立面 2400×1830／915×1830／再分 360，沒有貼板縫的料；新規則都有 seamSkip，存檔載入後還在 ──
console.log('(a) 新產生的立面：');
for (const spin of [90, 0]) for (const roll of [false, true]) {
  N.newItem({ ...ST1, stock: STK(915, 1830) }); N.save(); N.api.frameBuild(wall(spin, roll)); N.save();
  const it = N.cur(), L = lines(N, it), nr = near(L);
  ok(!nr.length, `(a) 立面 spin=${spin} roll=${roll}：沒有兩支橫撐貼在一起`, nr);
  const gr = (it.modRules || []).filter(r => r.grid);
  ok(gr.length > 0 && gr.every(r => r.seamSkip === true), `(a) spin=${spin} roll=${roll}：新建的格線規則都帶 seamSkip`, gr.map(r => r.seamSkip));
  const v = N.api.validateWorkItem(JSON.parse(JSON.stringify(it)));
  ok(v.ok && v.item.modRules.filter(r => r.grid).every(r => r.seamSkip === true), `(a) spin=${spin} roll=${roll}：validateWorkItem（載入／匯入）保留 seamSkip`, v.ok ? '' : v.reason);
  // 載入後再存檔，排法不變
  if (v.ok) { const s0 = snap(it); N.S.appState.library = [v.item]; N.save(); const d = diff(s0, snap(N.cur())); ok(!d.length, `(a) spin=${spin} roll=${roll}：載入後再存檔，料與裁切都不變`, d.slice(0, 6)); }
  console.log(`  spin=${spin} roll=${roll}：${JSON.stringify(L.pos)}`);
}

// ── (b) 舊專案：用 57f9e92（117E）舊版產生帶貼板縫細分料的骨架 → JSON → 新版載入 + reconcileSupply／applyModRules，都不變 ──
console.log('(b) 舊專案打開：');
let sawNear = 0;
for (const spin of [90, 0]) for (const roll of [false, true]) {
  O.newItem({ ...ST1, stock: STK(915, 1830) }); O.save(); O.api.frameBuild(wall(spin, roll)); O.save();
  const it0 = O.cur(), L0 = lines(O, it0), nr0 = near(L0); if (nr0.length) sawNear++;
  const json = JSON.stringify(it0), s0 = snap(it0);
  ok(!(it0.modRules || []).some(r => 'seamSkip' in r), `(b) spin=${spin} roll=${roll}：舊版資料沒有 seamSkip`);
  const v = N.api.validateWorkItem(JSON.parse(json)); ok(v.ok, `(b) spin=${spin} roll=${roll}：新版能載入舊檔`, v.reason || '');
  if (!v.ok) continue;
  N.newItem(); N.S.appState.library = [v.item]; N.toasts.length = 0;
  const sv = snap(N.cur()); ok(!diff(s0, sv).length, `(b) spin=${spin} roll=${roll}：載入本身不改料`, diff(s0, sv).slice(0, 6));
  const msgs = []; N.api.applyModRules(N.cur(), msgs); N.save(); N.save();
  const s1 = snap(N.cur()), d = diff(s0, s1), L1 = lines(N, N.cur());
  ok(!d.length, `(b) spin=${spin} roll=${roll}：reconcileSupply／applyModRules 後料數、位置、裁切數量都不變`, d.slice(0, 8));
  ok(!msgs.length && !N.toasts.some(t => /模數/.test(String(t))), `(b) spin=${spin} roll=${roll}：沒有跳「模數橫撐…」訊息`, [...msgs, ...N.toasts]);
  ok(JSON.stringify(L0.pos) === JSON.stringify(L1.pos), `(b) spin=${spin} roll=${roll}：橫撐線位置不變`, [L0.pos, L1.pos]);
  console.log(`  spin=${spin} roll=${roll}：舊版 ${L0.pos.length} 條${nr0.length ? '（含貼板縫 ' + JSON.stringify(nr0) + '）' : ''} → 新版打開後 ${L1.pos.length} 條`);
}
ok(sawNear > 0, '(b) 舊版確實產生了貼板縫的細分料（測試前提）', sawNear);

// ── (c) 天花 366.4：新產生的位置和 117E 一樣（同 t21 的基準）；舊檔載入也不變 ──
console.log('(c) 天花 366.4：');
const E118 = a => { const b = [...a]; if (b.length >= 3 && b[1] - b[0] - 27 <= 100 && b[2] - b[0] <= 450) b.splice(1, 1); const n = b.length; if (n >= 3 && b[n - 1] - b[n - 2] - 27 <= 100 && b[n - 1] - b[n - 3] <= 450) b.splice(n - 2, 1); return b; }; /* 118E→118F：每端只看最靠近端料那支；淨距 ≤ 10 cm 且拿掉後端料到下一支中心距 ≤ 450 才不放（副骨跨距 ≤ 450 硬上限） */
const OLD = {"2250":[-1111.5,-1073.4,-706,-340.6,25.8,392.2,758.6,1111.5],"3000":[-1486.5,-1431.2,-1064.8,-698.4,-331,34.4,400.8,767.2,1133.6,1486.5],"4000":[-1986.5,-1663,-1297.6,-931.2,-564.8,-198.4,169,534.4,900.8,1267.2,1633.6,1986.5],"4050":[-2011.5,-1984.5,-1638,-1272.6,-906.2,-539.8,-173.4,194,559.4,925.8,1292.2,1658.6,2011.5],"4500":[-2236.5,-2146.8,-1780.4,-1413,-1047.6,-681.2,-314.8,51.6,419,784.4,1150.8,1517.2,1883.6,2236.5],"6000":[-2986.5,-2862.4,-2495,-2129.6,-1763.2,-1396.8,-1030.4,-663,-297.6,68.8,435.2,801.6,1169,1534.4,1900.8,2267.2,2633.6,2986.5]};
for (const Lr of Object.keys(OLD).map(Number)) {
  N.newItem({ ...ST1, site: room(Lr, 3000), stock: STK() }); N.save(); N.api.frameBuild(ceil(2400, { L: Lr, W: 3000 })); N.save();
  ok(JSON.stringify(lines(N, N.cur()).pos) === JSON.stringify(E118(OLD[Lr])), `(c) 天花 366.4 房長 ${Lr}：新產生的橫撐位置 = 117E 每端去掉最靠端料、淨距 ≤ 10 cm 且合併後 ≤ 450 的那支細分料`, lines(N, N.cur()).pos);
  O.newItem({ ...ST1, site: room(Lr, 3000), stock: STK() }); O.save(); O.api.frameBuild(ceil(2400, { L: Lr, W: 3000 })); O.save();
  const s0 = snap(O.cur()), v = N.api.validateWorkItem(JSON.parse(JSON.stringify(O.cur())));
  if (v.ok) { N.newItem(); N.S.appState.library = [v.item]; N.save(); const d = diff(s0, snap(N.cur())); ok(!d.length, `(c) 天花 366.4 房長 ${Lr}：舊檔用新版打開不變`, d.slice(0, 6)); } else ok(false, `(c) 房長 ${Lr} 載入`, v.reason);
}
console.log(`t118B pass ${P} fail ${F}`);
