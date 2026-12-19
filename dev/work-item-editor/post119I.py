import io,sys
# 119I（2026-12-18）基準面／雷射＋墨線 第三批（規格十一【第三批】；教學那條已另外做完）
#  1 laserVis 角度分桶（360 桶）：每個區間只看重疊那一桶的段（原本每個區間都整理一次 act 清單），結果跟原本一樣
#  2 拖曳料（TransformControls、直接拖料）或移動雷射點（滑鼠停在表面上預覽）時，rAF 節流即時重算交線與雷射線；
#    一次超過 16ms 就降級成放開後再算
#  3 墨線加一條螢幕上固定寬 2.5px 的粗線（自寫 ShaderMaterial：兩端點在螢幕上往兩側各推 1.25px），遠看不會太細；
#    原本貼在面上的 3mm 細帶和 1px 線照舊（近看貼面）；不放進料裡，陣列預覽、bdGhost、貼齊、包圍盒都不受影響
#  4 基準面每列「⋯」展開：顯示在哪一步（step，預設所有步驟）、雷射範圍 fan（90／180，預設 360 不寫）＋朝向 fa（度）、
#    墨線兩頭短記號 tick；只在非預設值時寫入，dtClean 白名單加這四個鍵，舊檔輸出不變
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119I 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# ---------- 1) laserVis：整支換成分桶版（演算法、浮點運算順序都照原本，只改「每個區間找候選段」的方法） ----------
LV = r'''function laserVis(pl, o, solids, segs, opt) {
  const n = pl.n, B = dtBasis(n), U = B[0], V = B[1], O = dtProj(pl, o), minL = opt && Number.isFinite(opt.min) ? opt.min : 0.5, PI = Math.PI, NB = opt && opt.nb > 0 ? Math.floor(opt.nb) : 360;
  /* 119D：雷射點剛好在表面上＝當作在外面（容許 -0.5mm），那個物件照樣擋光 */
  for (let pass = 0; pass < 3; pass++) { let mv = false; for (const s of solids) { const R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), d0 = O[0] - s.pos[0], d1 = O[1] - s.pos[1], d2 = O[2] - s.pos[2], lo = [d0 * R[0] + d1 * R[3] + d2 * R[6], d0 * R[1] + d1 * R[4] + d2 * R[7], d0 * R[2] + d1 * R[5] + d2 * R[8]]; if ((Math.abs(lo[0]) < h[0] - 0.5 && Math.abs(lo[1]) < h[1] - 0.5 && Math.abs(lo[2]) < h[2] - 0.5) || !(Math.abs(lo[0]) <= h[0] + 0.01 && Math.abs(lo[1]) <= h[1] + 0.01 && Math.abs(lo[2]) <= h[2] + 0.01)) continue; let bd = Infinity, bm = null; for (let i = 0; i < 3; i++) { const g = lo[i] < 0 ? -1 : 1, N = [R[i] * g, R[3 + i] * g, R[6 + i] * g], dn = N[0] * n[0] + N[1] * n[1] + N[2] * n[2], Np = [N[0] - dn * n[0], N[1] - dn * n[1], N[2] - dn * n[2]], q2 = Np[0] * Np[0] + Np[1] * Np[1] + Np[2] * Np[2]; if (q2 < 1e-4) continue; const t = (h[i] + 0.05 - Math.abs(lo[i])) / q2, dist = t * Math.sqrt(q2); if (dist < bd) { bd = dist; bm = Np.map(x => x * t); } } if (bm && bd <= 1) { for (let k = 0; k < 3; k++) O[k] += bm[k]; mv = true; } } if (!mv) break; }
  const Ox = O[0], Oy = O[1], Oz = O[2], Ux = U[0], Uy = U[1], Uz = U[2], Vx = V[0], Vy = V[1], Vz = V[2];
  const KR = { wood: 0, layer: 1, site: 2 }, inside = [], S = [], box = [];
  for (let si = 0; si < solids.length; si++) {
    const s = solids[si], R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), P = s.pos, dx = Ox - P[0], dy = Oy - P[1], dz = Oz - P[2];
    if (Math.abs(dx * R[0] + dy * R[3] + dz * R[6]) < h[0] - 0.5 && Math.abs(dx * R[1] + dy * R[4] + dz * R[7]) < h[1] - 0.5 && Math.abs(dx * R[2] + dy * R[5] + dz * R[8]) < h[2] - 0.5) { inside.push(s.name || s.id); continue; }
    const L = segs ? segs[si] || [] : dtBoxSegs(pl, s), rk = KR[s.k] ?? 3, q0 = S.length;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let gi = 0; gi < L.length; gi++) {
      const g = L[gi]; if (g.cop) continue;
      const a = g.a, b = g.b, A = [P[0] + R[0] * a[0] + R[1] * a[1] + R[2] * a[2], P[1] + R[3] * a[0] + R[4] * a[1] + R[5] * a[2], P[2] + R[6] * a[0] + R[7] * a[1] + R[8] * a[2]], Bw = [P[0] + R[0] * b[0] + R[1] * b[1] + R[2] * b[2], P[1] + R[3] * b[0] + R[4] * b[1] + R[5] * b[2], P[2] + R[6] * b[0] + R[7] * b[1] + R[8] * b[2]];
      const Mx = (A[0] + Bw[0]) / 2 - Ox, My = (A[1] + Bw[1]) / 2 - Oy, Mz = (A[2] + Bw[2]) / 2 - Oz, fi = 'xyz'.indexOf(g.f[1]);
      let f = g.f, dv = (g.f[0] === '-' ? -1 : 1) * (R[fi] * Mx + R[3 + fi] * My + R[6 + fi] * Mz);
      if (g.f2) { const f2i = 'xyz'.indexOf(g.f2[1]), d2 = (g.f2[0] === '-' ? -1 : 1) * (R[f2i] * Mx + R[3 + f2i] * My + R[6 + f2i] * Mz); if (d2 < dv) { f = g.f2; dv = d2; } }
      if (!(dv < -1e-6)) continue;
      const ax = A[0] - Ox, ay = A[1] - Oy, az = A[2] - Oz, bx = Bw[0] - Ox, by = Bw[1] - Oy, bz = Bw[2] - Oz, a2 = [ax * Ux + ay * Uy + az * Uz, ax * Vx + ay * Vy + az * Vz], b2 = [bx * Ux + by * Uy + bz * Uz, bx * Vx + by * Vy + bz * Vz], wx = b2[0] - a2[0], wy = b2[1] - a2[1], len = Math.sqrt(wx * wx + wy * wy);
      if (!(len > 1e-9) || Math.abs(a2[0] * b2[1] - a2[1] * b2[0]) / len < 1e-6) continue;
      S.push({ si, s, f, A, B: Bw, p: a2, w: [wx, wy], len, rk });
      if (a2[0] < x0) x0 = a2[0]; if (a2[0] > x1) x1 = a2[0]; if (a2[1] < y0) y0 = a2[1]; if (a2[1] > y1) y1 = a2[1];
      if (b2[0] < x0) x0 = b2[0]; if (b2[0] > x1) x1 = b2[0]; if (b2[1] < y0) y0 = b2[1]; if (b2[1] > y1) y1 = b2[1];
    }
    if (S.length > q0) { const q = []; for (let k = q0; k < S.length; k++) q.push(k); box.push({ si, q, x0, x1, y0, y1 }); }
  }
  /* 角度事件：端點＋段與段的交叉點（只比 2D 範圍重疊的物件） */
  const ev = [-PI, PI], pcs = [];
  for (let q = 0; q < S.length; q++) {
    const g = S[q], a = g.p, b0 = a[0] + g.w[0], b1 = a[1] + g.w[1], ccw = a[0] * b1 - a[1] * b0 > 0, ts = ccw ? Math.atan2(a[1], a[0]) : Math.atan2(b1, b0), te = ccw ? Math.atan2(b1, b0) : Math.atan2(a[1], a[0]);
    if (te >= ts) pcs.push({ q, s: ts, e: te }); else { pcs.push({ q, s: ts, e: PI }); pcs.push({ q, s: -PI, e: te }); }
    ev.push(ts, te);
  }
  box.sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length && box[j].x0 <= box[i].x1; j++) {
    const A = box[i], Bx = box[j]; if (Bx.y0 > A.y1 || Bx.y1 < A.y0) continue;
    for (const qa of A.q) { const g = S[qa]; for (const qb of Bx.q) { const k = S[qb], den = g.w[0] * k.w[1] - g.w[1] * k.w[0]; if (Math.abs(den) < 1e-12) continue; const ex = k.p[0] - g.p[0], ey = k.p[1] - g.p[1], t = (ex * k.w[1] - ey * k.w[0]) / den, u = (ex * g.w[1] - ey * g.w[0]) / den; if (t > 0 && t < 1 && u > 0 && u < 1) ev.push(Math.atan2(g.p[1] + t * g.w[1], g.p[0] + t * g.w[0])); } }
  }
  const es = Float64Array.from(ev).sort(), E = [es[0]]; for (let i = 1; i < es.length; i++) if (es[i] - E[E.length - 1] > 1e-9) E.push(es[i]);
  pcs.sort((a, b) => a.s - b.s);
  /* 119I 角度分桶：每個區間只看重疊那一桶的段（原本每個區間都整理一次 act 清單），順序跟原本一樣（依起始角），結果相同 */
  const bi = (t) => { const v = Math.floor((t + PI) / (2 * PI) * NB); return v < 0 ? 0 : v >= NB ? NB - 1 : v; }, cnt = new Int32Array(NB + 1);
  for (let i = 0; i < pcs.length; i++) { const x = pcs[i]; for (let b = bi(x.s), b1 = bi(x.e); b <= b1; b++) cnt[b + 1]++; }
  for (let b = 0; b < NB; b++) cnt[b + 1] += cnt[b];
  const fill = cnt.slice(0, NB), idx = new Int32Array(cnt[NB]);
  for (let i = 0; i < pcs.length; i++) { const x = pcs[i]; for (let b = bi(x.s), b1 = bi(x.e); b <= b1; b++) idx[fill[b]++] = i; }
  const better = (ga, gb) => ga.rk !== gb.rk ? ga.rk < gb.rk : ga.s.id !== gb.s.id ? ga.s.id < gb.s.id : ga.f < gb.f, uAt = (g, c, sn) => { const den = c * g.w[1] - sn * g.w[0]; return Math.max(0, Math.min(1, (g.p[0] * sn - g.p[1] * c) / den)); };
  const parts = new Array(S.length);
  let cPrev = Math.cos(E[0]), sPrev = Math.sin(E[0]);
  for (let k = 0; k + 1 < E.length; k++) {
    const mid = (E[k] + E[k + 1]) / 2, c = Math.cos(mid), sm = Math.sin(mid), cN = Math.cos(E[k + 1]), sN = Math.sin(E[k + 1]), b = bi(mid);
    let bq = -1, bt = Infinity;
    for (let j = cnt[b], j1 = cnt[b + 1]; j < j1; j++) {
      const x = pcs[idx[j]]; if (!(x.s < mid && x.e > mid)) continue;
      const g = S[x.q], den = c * g.w[1] - sm * g.w[0]; if (Math.abs(den) < 1e-15) continue;
      const t = (g.p[0] * g.w[1] - g.p[1] * g.w[0]) / den; if (!(t > 0)) continue;
      if (bq < 0 || t < bt - 1e-7 * Math.max(1, bt) || (Math.abs(t - bt) <= 1e-7 * Math.max(1, bt) && better(g, S[bq]))) { bq = x.q; bt = t; }
    }
    if (bq >= 0) { const g = S[bq], u1 = uAt(g, cPrev, sPrev), u2 = uAt(g, cN, sN); (parts[bq] || (parts[bq] = [])).push([Math.min(u1, u2), Math.max(u1, u2)]); }
    cPrev = cN; sPrev = sN;
  }
  const vis = [], hit = new Set();
  for (let q = 0; q < S.length; q++) {
    const Lq = parts[q]; if (!Lq) continue;
    const g = S[q], L = Lq.sort((a, b) => a[0] - b[0]), M = [], gap = 1e-3 / g.len;
    for (const r of L) { const last = M[M.length - 1]; if (last && r[0] <= last[1] + gap) last[1] = Math.max(last[1], r[1]); else M.push([r[0], r[1]]); }
    for (const [u0, u1] of M) { if ((u1 - u0) * g.len < minL) continue; vis.push({ si: g.si, s: g.s, k: g.s.k, id: g.s.id, name: g.s.name, f: g.f, a: [g.A[0] + (g.B[0] - g.A[0]) * u0, g.A[1] + (g.B[1] - g.A[1]) * u0, g.A[2] + (g.B[2] - g.A[2]) * u0], b: [g.A[0] + (g.B[0] - g.A[0]) * u1, g.A[1] + (g.B[1] - g.A[1]) * u1, g.A[2] + (g.B[2] - g.A[2]) * u1], w: 1 }); hit.add(g.si); }
  }
  return { vis, inside, n: hit.size };
}
'''
i0 = s.find('function laserVis(pl, o, solids, segs, opt) {\n')
if i0 < 0 or s.count('function laserVis(pl, o, solids, segs, opt) {\n') != 1: print('post119I 錨點不符：function laserVis'); sys.exit(1)
i1 = s.find('\n}\n', i0) + 3
R(s[i0:i1], LV)
R("  /* 119I 角度分桶", "  /* 119I 角度分桶")  # 確認換上了

# ---------- 雷射扇形：dtLaser 快取簽章加 fan、fa，算完再裁到扇形裡 ----------
R("sig = JSON.stringify([d.ax, d.v, d.n || 0, o, solids", "sig = JSON.stringify([d.ax, d.v, d.n || 0, d.fan || 0, d.fa || 0, o, solids")
R("  const r = laserVis(dtPlane(d), o, solids);\n", "  const r0 = laserVis(dtPlane(d), o, solids), r = d.fan ? dtFanClip(dtPlane(d), o, r0, d.fan, d.fa || 0) : r0;\n")

# ---------- 白名單：step、fan（90／180）、fa（0–360，0 不寫）、tick ----------
R("...(d.hide ? { hide: 1 } : {}) });",
  "...(d.hide ? { hide: 1 } : {}), ...(typeof d.step === 'string' && d.step && d.step.length <= 80 ? { step: d.step } : {}), ...(d.fan === 90 || d.fan === 180 ? { fan: d.fan } : {}), ...(typeof d.fa === 'number' && Number.isFinite(d.fa) && r10(((d.fa % 360) + 360) % 360) % 360 ? { fa: r10(((d.fa % 360) + 360) % 360) % 360 } : {}), ...(d.tick ? { tick: 1 } : {}) });")

# ---------- 顯示：只在某一步、雷射點預覽（滑鼠停在表面上）、扇形範圍線 ----------
R("lo = DT.on && DT.sub === 'laser' && DT.lz === d.id && DT.lo ? DT.lo : null; dtDrawOne(item, d, box, !d.hide && !editing, false, lo); });",
  "lo = DT.on && DT.sub === 'laser' && DT.lz === d.id && (DT.lo || DT.hlo) ? (DT.lo || DT.hlo) : null; dtDrawOne(item, d, box, !d.hide && dtStepOk(item, d, appState.activeSubStepId) && !editing, false, lo); });")
R("  if (DT.on && DT.draft) dtDrawOne(item, DT.draft, box, true, true, null);",
  "  if (DT.on && DT.draft) dtDrawOne(item, DT.draft, box, true, true, DT.sub === 'new' && DT.draft.laser && DT.hlo && !DT.hlz ? DT.hlo : null);")
# 119K：新增雷射草稿點過位置之後，滑鼠再移動不再預覽（畫的、存的都是點下去的位置）
R("if (DT.draft.laser) DT.draft.o = dtLzPick(DT.draft, DT.draft.o || dtDefO(item, DT.draft), h.P);",
  "if (DT.draft.laser) { DT.draft.o = dtLzPick(DT.draft, DT.draft.o || dtDefO(item, DT.draft), h.P); DT.hlo = null; DT.hlz = 1; }")
# 119K：即時重算時（DT.live）看不到的基準面不算（照上一次的「照到 N 個」）；預覽、拖曳中不跳「雷射點在…裡面」
R("  dtClear(dtG); DT.segs = []; DT.cnt = new Map();", "  DT.cnt0 = DT.cnt; dtClear(dtG); DT.segs = []; DT.cnt = new Map();")
R("  const pl = dtPlane(d), sol = DT.solids || [];\n  if (d.laser) {",
  "  if (!show && !draft && DT.live) { if (DT.cnt0 && DT.cnt0.has(d.id)) DT.cnt.set(d.id, DT.cnt0.get(d.id)); return; }\n  const pl = dtPlane(d), sol = DT.solids || [];\n  if (d.laser) {")
R("const ins = r.inside.join('、'); if (ins && DT.inTo.get(key) !== ins) showToast(`雷射點在『${r.inside[0]}』裡面，這個物件先不算`, 'warning'); DT.inTo.set(key, ins);",
  "const ins = r.inside.join('、'); if (!DT.live && !(oOver && oOver === DT.hlo)) { if (ins && DT.inTo.get(key) !== ins) showToast(`雷射點在『${r.inside[0]}』裡面，這個物件先不算`, 'warning'); DT.inTo.set(key, ins); }")
R("dtG.add(dtNoPick(ic));", "dtG.add(dtNoPick(ic)); if (d.fan) dtFanDraw(pl, o, d);")
R("  DT.solids = dtSolids(item, dtVisKeys(editContentGroup)); DT.sMap = new Map(DT.solids.map(x => [x.k + ':' + x.id, x]));",
  "  DT.solids = dtSolids(item, dtVisKeys(editContentGroup)); DT.sMap = new Map(DT.solids.map(x => [x.k + ':' + x.id, x])); DT.solids0 = DT.solids; DT.ldrag = false; DT.lslow = false;")
R("function dtReset() { DT.sub = 'idle';", "function dtReset() { DT.hlo = null; DT.hlz = 0; DT.lslow = false; DT.sub = 'idle';")

# ---------- 面板：每列「⋯」展開選項；只在某一步時列上說明 ----------
R("title=\"點一下可以改名稱\" /></div>",
  "title=\"點一下可以改名稱\" /><button type=\"button\" class=\"btn btn-sm btn-ghost dt-more\" data-dt=\"opt\" data-id=\"${id}\" aria-expanded=\"${DT.opt === d.id}\" aria-label=\"更多選項\" title=\"更多選項：顯示在哪一步、雷射範圍、墨線短記號\">⋯</button></div>")
R("（Esc 取消）</div>' : ''}` : ''}</div>`;\n  }).join('');",
  "（Esc 取消）</div>' : ''}` : ''}${dtStepNote(item, d)}${DT.opt === d.id ? dtOptHtml(item, d) : ''}</div>`;\n  }).join('');")

# ---------- 墨線：螢幕上固定寬的粗線＋兩頭短記號 ----------
R("  if (!by.size) return 0;\n", "  if (!by.size) return 0;\n  const tk = new Set((item.datums || []).filter(d => d && d.tick).map(d => d.id));\n")
R("const col = dim ? 0x9a9ea8 : 0x111827, op = dim ? 0.45 : 1, tri = [];", "const col = dim ? 0x9a9ea8 : 0x111827, op = dim ? 0.45 : 1, tri = [], fat = [];")
R("const G = mkGeom(m, s.h, 3, 0.15, 0.3); if (!G) return; tri.push(...G.tri);",
  "const G = mkGeom(m, s.h, 3, 0.15, 0.3); if (!G) return; tri.push(...G.tri); fat.push(G.la, G.lb); if (tk.has(m.dt)) mkTicks(m, G, s.h, 20).forEach(q => { const T = mkGeom({ f: m.f, a: q[0], b: q[1] }, s.h, 3, 0.15, 0.3); if (T) { tri.push(...T.tri); fat.push(T.la, T.lb); } });")
R("bm.renderOrder = 7; grp.add(bm); }\n    });", "bm.renderOrder = 7; grp.add(bm); }\n      if (fat.length) grp.add(mkFatLine(fat, col, op, cp));\n    });")

# ---------- 存檔前：基準面「只在這一步」跟著合併步驟搬（寫進 119C 的存檔包裝層，維持它在最外層） ----------
R("saveLibraryToStorage = function (...a) { let r = null; try { r = mkSaveFix(); }", "saveLibraryToStorage = function (...a) { let r = null; try { dtStepFix(); } catch (e) { console.warn(e); } try { r = mkSaveFix(); }")

# ---------- CSS ----------
CSS = r'''
/* 119I 基準面每列的「⋯」選項 */
.dt-more{flex:none;padding:3px 8px;font-weight:700;letter-spacing:1px}
.dt-opt{display:flex;flex-direction:column;gap:6px;padding-top:7px;border-top:1px dashed var(--border)}.dt-opt select.input{flex:1;min-width:0}.dt-opt .guide-ax{min-width:5.5em}
.dt-stepnote{color:#2563eb}
'''
R("\n</style>\n<script type=\"importmap\">", CSS.rstrip('\n') + "\n</style>\n<script type=\"importmap\">")

JS = r'''
/* ── 119I. 基準面／雷射第三批：分桶（見 laserVis）、拖曳即時重算、墨線粗線、每列選項（只在某一步、雷射範圍、短記號） ── */
/* 只在某一步顯示：step 指的步驟不存在（被刪了）就當作所有步驟 */
function dtStepOk(item, d, act) {
  if (!d || !d.step) return true;
  const S = (item && item.assemblySteps) || [];
  return !S.some(s => s.id === d.step) || act === d.step;
}
function dtFaNorm(v) {
  return r10(((Number(v) % 360) + 360) % 360) % 360;
}
/* 雷射扇形：只留朝向 fa（度，面內 dtBasis 的 U＝0°、V＝90°）左右各 fan/2 度以內的線（fan 只有 90、180；360＝不裁） */
function dtFanClip(pl, o, r, fan, fa) {
  if (!r || !(fan > 0) || fan >= 360) return r;
  const B = dtBasis(pl.n), U = B[0], V = B[1], O = dtProj(pl, o), hw = Math.min(fan, 180) / 2 * Math.PI / 180, c = (Number(fa) || 0) * Math.PI / 180, d1 = [Math.cos(c - hw), Math.sin(c - hw)], d2 = [Math.cos(c + hw), Math.sin(c + hw)];
  const to2 = (Q) => { const x = Q[0] - O[0], y = Q[1] - O[1], z = Q[2] - O[2]; return [x * U[0] + y * U[1] + z * U[2], x * V[0] + y * V[1] + z * V[2]]; }, vis = [], hit = new Set();
  r.vis.forEach(v => {
    const a = to2(v.a), b = to2(v.b), F = [[d1[0] * a[1] - d1[1] * a[0], d1[0] * b[1] - d1[1] * b[0]], [a[0] * d2[1] - a[1] * d2[0], b[0] * d2[1] - b[1] * d2[0]]];
    let t0 = 0, t1 = 1;
    for (const [fa0, fb0] of F) { if (fa0 < 0 && fb0 < 0) { t1 = -1; break; } if (fa0 < 0) t0 = Math.max(t0, fa0 / (fa0 - fb0)); else if (fb0 < 0) t1 = Math.min(t1, fa0 / (fa0 - fb0)); }
    const L = Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1], v.b[2] - v.a[2]); if (!(t1 > t0) || (t1 - t0) * L < 0.5) return;
    const at = (t) => [0, 1, 2].map(i => v.a[i] + (v.b[i] - v.a[i]) * t);
    vis.push(t0 <= 0 && t1 >= 1 ? v : { ...v, a: at(t0), b: at(t1) }); hit.add(v.si);
  });
  return { vis, inside: r.inside, n: hit.size };
}
/* 扇形邊界兩條線＋一段弧（世界座標點對，給 LineSegments） */
function dtFanRays(pl, o, fan, fa, len) {
  const B = dtBasis(pl.n), U = B[0], V = B[1], O = dtProj(pl, o), c = (Number(fa) || 0) * Math.PI / 180, hw = Math.min(fan, 360) / 2 * Math.PI / 180, at = (t, r) => [0, 1, 2].map(i => O[i] + (U[i] * Math.cos(t) + V[i] * Math.sin(t)) * r), P = [O, at(c - hw, len), O, at(c + hw, len)];
  for (let k = 0; k < 12; k++) P.push(at(c - hw + 2 * hw * k / 12, len * 0.6), at(c - hw + 2 * hw * (k + 1) / 12, len * 0.6));
  return P;
}
function dtFanDraw(pl, o, d) {
  const P = dtFanRays(pl, o, d.fan, d.fa || 0, 450), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3));
  const ls = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85, depthTest: false })); ls.renderOrder = 20; dtG.add(dtNoPick(ls));
}
/* 朝向的說明：0° 跟 90° 各指向哪邊（面內 U、V 最接近哪一軸） */
function dtFanHint(d) {
  const B = dtBasis(dtPlane(d).n), nm = (v) => { const i = Math.abs(v[0]) >= Math.abs(v[1]) && Math.abs(v[0]) >= Math.abs(v[2]) ? 0 : Math.abs(v[1]) >= Math.abs(v[2]) ? 1 : 2; return [['右', '左'], ['上', '下'], ['前', '後']][i][v[i] >= 0 ? 0 : 1]; };
  return `0°＝朝${nm(B[0])}、90°＝朝${nm(B[1])}、180°＝朝${nm(B[0].map(x => -x))}、270°＝朝${nm(B[1].map(x => -x))}`;
}
/* 墨線兩頭的短記號：在面上、跟墨線垂直，長 2×half（裁在面裡）；G＝mkGeom 的結果（a、b 已貼到面上） */
function mkTicks(m, G, h, half) {
  const i = 'xyz'.indexOf(m.f[1]), g = m.f[0] === '-' ? -1 : 1, d = [G.b[0] - G.a[0], G.b[1] - G.a[1], G.b[2] - G.a[2]], L = Math.hypot(d[0], d[1], d[2]); if (!(L > 1e-6)) return [];
  const N = [0, 0, 0]; N[i] = g;
  const u = d.map(x => x / L), S0 = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], SL = Math.hypot(S0[0], S0[1], S0[2]) || 1, S = S0.map(x => x / SL), out = [];
  [G.a, G.b].forEach(E => {
    let t0 = -half, t1 = half;
    for (let k = 0; k < 3; k++) { if (k === i || Math.abs(S[k]) < 1e-12) continue; let ta = (-h[k] - E[k]) / S[k], tb = (h[k] - E[k]) / S[k]; if (ta > tb) { const tt = ta; ta = tb; tb = tt; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); }
    if (t1 - t0 >= 0.5) out.push([E.map((v, k) => v + S[k] * t0), E.map((v, k) => v + S[k] * t1)]);
  });
  return out;
}
/* 粗線的頂點：每段 6 個頂點（兩個三角形），position＝這一端、other＝另一端、side＝往哪一側推（另一端的 side 反號，推到同一側） */
function mkFatGeo(pts) {
  const n = Math.floor(pts.length / 2), pos = new Float32Array(n * 18), oth = new Float32Array(n * 18), side = new Float32Array(n * 6), SD = [-1, 1, -1, -1, -1, 1], END = [0, 0, 1, 0, 1, 1];
  for (let k = 0; k < n; k++) { const P = pts[2 * k], Q = pts[2 * k + 1]; for (let v = 0; v < 6; v++) { const me = END[v] ? Q : P, ot = END[v] ? P : Q, o = (k * 6 + v) * 3; pos[o] = me[0]; pos[o + 1] = me[1]; pos[o + 2] = me[2]; oth[o] = ot[0]; oth[o + 1] = ot[1]; oth[o + 2] = ot[2]; side[k * 6 + v] = SD[v]; } }
  return { pos, oth, side, n };
}
/* 螢幕上固定寬 lw（CSS px）的線：兩端點投影到螢幕，沿垂直方向各推 lw/2；透視相機先把相機後面那端裁到近裁面 */
function mkFatVS() {
  return 'uniform vec2 res;\nuniform float lw;\nattribute vec3 other;\nattribute float side;\n#include <clipping_planes_pars_vertex>\nvoid main() {\n  vec4 a = modelViewMatrix * vec4(position, 1.0);\n  vec4 b = modelViewMatrix * vec4(other, 1.0);\n  if (projectionMatrix[2][3] == -1.0) {\n    float nz = -0.5 * projectionMatrix[3][2] / projectionMatrix[2][2];\n    if (a.z > nz && b.z < nz) a.xyz = mix(a.xyz, b.xyz, (nz - a.z) / (b.z - a.z));\n    else if (b.z > nz && a.z < nz) b.xyz = mix(b.xyz, a.xyz, (nz - b.z) / (a.z - b.z));\n  }\n  vec4 mvPosition = a;\n  vec4 ca = projectionMatrix * a;\n  vec4 cb = projectionMatrix * b;\n  vec2 d = (cb.xy / cb.w - ca.xy / ca.w) * res;\n  float L = length(d);\n  d = L > 1e-6 ? d / L : vec2(1.0, 0.0);\n  ca.xy += vec2(-d.y, d.x) * side * lw / res * ca.w;\n  gl_Position = ca;\n  #include <clipping_planes_vertex>\n}\n';
}
function mkFatFS() {
  return 'uniform vec3 color;\nuniform float opacity;\n#include <clipping_planes_pars_fragment>\nvoid main() {\n  #include <clipping_planes_fragment>\n  gl_FragColor = vec4(color, opacity);\n}\n';
}
var MK_LW = 2.5, mkVp4 = null;
function mkFatLine(pts, col, op, cp) {
  const G = mkFatGeo(pts), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(G.pos, 3)); g.setAttribute('other', new THREE.BufferAttribute(G.oth, 3)); g.setAttribute('side', new THREE.BufferAttribute(G.side, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color().setHex(col, THREE.LinearSRGBColorSpace) }, opacity: { value: op }, lw: { value: MK_LW }, res: { value: new THREE.Vector2(1000, 1000) } }, vertexShader: mkFatVS(), fragmentShader: mkFatFS(), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, clipping: true, ...(cp || {}) });
  const me = new THREE.Mesh(g, mat); me.renderOrder = 8; me.userData = { fat: 1 };
  me.onBeforeRender = function (rd) { const v = mkVp4 || (mkVp4 = new THREE.Vector4()); try { rd.getViewport(v); } catch (e) { return; } const u = this.material.uniforms.res.value; if (v.z > 0 && v.w > 0 && (u.x !== v.z || u.y !== v.w)) { u.set(v.z, v.w); this.material.uniformsNeedUpdate = true; } };
  return me;
}
/* ---------- 拖曳料、移動雷射點：rAF 節流即時重算（一次超過 16ms 就降級，放開後再算） ---------- */
/* base＝上次 dtSync 的物件；poses＝Map('wood:id' → {pos, rot})（畫面上那支料目前的位置），換掉這幾支的姿態 */
function dtSolidsMove(base, poses, copy) {
  if (!poses || !poses.size) return base;
  const mv = (s) => { const p = poses.get(s.k + ':' + s.id); if (!p || s.k === 'site') return null; const rot = [p.rot[0], p.rot[1], p.rot[2]]; return { ...s, pos: [p.pos[0], p.pos[1], p.pos[2]], rot, R: dtRot(rot) }; };
  /* 119K：複製拖曳（Ctrl）：原料留在原位照樣擋光，拖著的那支當作多出來的一支 */
  if (copy) { const add = []; base.forEach(s => { const m = mv(s); if (m) add.push({ ...m, id: s.id + '~copy' }); }); return add.length ? [...base, ...add] : base; }
  return base.map(s => mv(s) || s);
}
/* 畫面上被拖動的料：mesh 的位置、方向跟上次 dtSync 時不一樣的 */
function dtLivePoses() {
  const M = new Map();
  editContentGroup.children.forEach(c => { const u = c.userData || {}; if (!(u.kind === 'wood' || u.kind === 'layer')) return; const key = u.kind + ':' + u.id, s = DT.sMap.get(key); if (!s) return; const p = c.position, r = c.rotation; if (Math.abs(p.x - s.pos[0]) + Math.abs(p.y - s.pos[1]) + Math.abs(p.z - s.pos[2]) < 0.01 && Math.abs(r.x - s.rot[0]) + Math.abs(r.y - s.rot[1]) + Math.abs(r.z - s.rot[2]) < 1e-7) return; M.set(key, { pos: [p.x, p.y, p.z], rot: [r.x, r.y, r.z] }); });
  return M;
}
function dtLiveOn(item) {
  return !!(item && appState.viewMode === 'edit' && appState.editStep === 3 && (item.datums || []).some(d => !d.hide && dtStepOk(item, d, appState.activeSubStepId)));
}
function dtLiveRun(fn) {
  const t0 = performance.now(); DT.live = 1; try { fn(); } catch (e) { console.warn(e); } finally { DT.live = 0; }
  const ms = performance.now() - t0; DT.lms = ms; if (ms > 16 && !DT.lslow) { DT.lslow = true; dtLiveSlow(); } return ms;
}
/* 119K：剛降級：畫面不要停在算到一半的位置——拖曳中畫回拖之前的樣子、雷射預覽回到存好的位置，並說明 */
function dtLiveSlow() {
  try {
    if (DT.ldrag) { DT.solids = DT.solids0 || DT.solids; dtDraw(); showToast('料很多，拖曳時基準線先不跟著動，放開後再更新', 'info'); }
    else if (DT.hlo) { DT.hlo = null; dtDraw(); showToast('料很多，移動滑鼠時先不預覽雷射，點一下就放在那裡', 'info'); }
  } catch (e) { console.warn(e); }
}
/* 排到下一格畫面再算；同一格內只算最後一次。已降級就不排 */
function dtLiveReq(fn) {
  if (DT.lslow) return false;
  DT.lfn = fn; if (DT.lraf) return true;
  DT.lraf = requestAnimationFrame(() => { DT.lraf = 0; const f = DT.lfn; DT.lfn = null; if (f && !DT.lslow) dtLiveRun(f); }) || 0;
  return true;
}
function dtLiveDrag() {
  const item = getCurrentItem(); if (!item || !dtLiveOn(item)) return;
  const cp = !!((bodyDrag && bodyDrag.on && bodyDrag.copy) || (gzCopy && gzCopy.on));
  DT.solids = dtSolidsMove(DT.solids0 || DT.solids, dtLivePoses(), cp); dtDraw();
}
function dtDragLive() {
  const item = getCurrentItem(); if (!item || !dtLiveOn(item)) return false;
  if (!DT.ldrag) { DT.ldrag = true; DT.lslow = false; }
  return dtLiveReq(dtLiveDrag);
}
/* 拖曳放開：照資料重算一次（降級時就是這一次才更新） */
function dtDragDone() {
  if (!DT.ldrag && !DT.lslow) return;
  DT.ldrag = false; DT.lslow = false; DT.lfn = null; try { dtSync(); } catch (e) { console.warn(e); }
}
transformControls.addEventListener('objectChange', () => { if (transformControls.dragging) dtDragLive(); });
transformControls.addEventListener('dragging-changed', (ev) => { if (ev.value) { DT.ldrag = false; DT.lslow = false; } else dtDragDone(); });
window.addEventListener('pointermove', () => { if (bodyDrag && bodyDrag.on) dtDragLive(); });
/* 放雷射（電腦）：滑鼠停在表面上就先預覽雷射線，點下去才存 */
function dtLzHover(e) {
  const item = getCurrentItem(); if (!item || !DT.on || (DT.sub === 'new' && DT.hlz)) return false;
  const d = DT.sub === 'laser' ? (item.datums || []).find(x => x.id === DT.lz) : DT.sub === 'new' && DT.draft && DT.draft.laser ? DT.draft : null; if (!d) return false;
  const h = dtHitAt(e); if (!h) return false;
  DT.hlo = dtLzPick(d, (DT.sub === 'laser' ? DT.lo : null) || d.o || dtDefO(item, d), h.P); dtDraw(); return true;
}
editRenderer.domElement.addEventListener('pointermove', (e) => {
  if (!DT.on || e.pointerType === 'touch' || e.buttons) return;
  if (!(DT.sub === 'laser' || (DT.sub === 'new' && DT.draft && DT.draft.laser))) return;
  const ev = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }; dtLiveReq(() => dtLzHover(ev));
});
editRenderer.domElement.addEventListener('pointerleave', () => { if (DT.hlo) { DT.hlo = null; DT.lfn = null; dtDraw(); } });
/* ---------- 每列選項 ---------- */
function dtStepNote(item, d) {
  const S = item.assemblySteps || [], i = d && d.step ? S.findIndex(s => s.id === d.step) : -1; if (i < 0) return '';
  return `<div class="row-sub dt-stepnote">只在 3-${i + 1} 顯示${appState.activeSubStepId !== d.step ? '（這一步看不到）' : ''}</div>`;
}
function dtOptHtml(item, d) {
  const id = esc(d.id), S = item.assemblySteps || [], has = S.some(s => s.id === d.step), fan = d.fan || 360;
  const seg = (act, cur, vals, lab) => `<div class="dt-seg" role="group" aria-label="${lab}">${vals.map(([v, t]) => `<button type="button" data-dt="${act}" data-id="${id}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  return `<div class="dt-opt">
      <div class="guide-top"><span class="guide-ax">顯示在</span><select class="input" data-dt-step="${id}" aria-label="這個基準面顯示在哪一步"><option value="">所有步驟</option>${S.map((s, i) => `<option value="${esc(s.id)}"${has && d.step === s.id ? ' selected' : ''}>只在 3-${i + 1}${s.title ? ' ' + esc(s.title) : ''}</option>`).join('')}</select></div>
      ${d.laser ? `<div class="guide-top"><span class="guide-ax">雷射範圍</span>${seg('fan', fan, [[90, '90°'], [180, '180°'], [360, '360°']], '雷射範圍')}</div>${d.fan ? `<div class="guide-top"><span class="guide-ax">朝向</span><input class="input num" type="number" step="15" data-dt-fa="${id}" value="${r10(d.fa || 0)}" aria-label="雷射朝向（度）" /><span class="row-sub">度</span></div><div class="row-sub">${dtFanHint(d)}</div>` : ''}` : ''}
      <div class="guide-top"><span class="guide-ax">兩頭短記號</span>${seg('tick', d.tick ? 1 : 0, [[0, '不加'], [1, '加']], '墨線兩頭短記號')}</div>
      <div class="row-sub">短記號：這個面彈的墨線，兩頭各畫一小段橫線</div>
    </div>`;
}
/* 選項動作（面板按鈕、下拉、數字框共用；測試直接呼叫） */
function dtOptAct(act, id, val) {
  const item = getCurrentItem(), d = item && (item.datums || []).find(x => x.id === id); if (!d) return false;
  if (act === 'opt') { DT.opt = DT.opt === id ? null : id; DT.psig = ''; dtPanel(); return true; }
  if (act === 'fan') { const v = Number(val), nf = v === 90 || v === 180 ? v : 0; if ((d.fan || 0) === nf) return false; dtChanged('修改基準面', () => { if (nf) d.fan = nf; else delete d.fan; }); return true; }
  if (act === 'fa') { const v = Number(val); if (val === '' || val == null || !Number.isFinite(v)) { DT.psig = ''; dtPanel(); return false; } const a = dtFaNorm(v); if (a === (d.fa || 0)) { DT.psig = ''; dtPanel(); return false; } dtChanged('修改基準面', () => { if (a) d.fa = a; else delete d.fa; }); return true; }
  if (act === 'tick') { const on = String(val) === '1'; if (!!d.tick === on) return false; dtChanged('修改基準面', () => { if (on) d.tick = 1; else delete d.tick; }); return true; }
  if (act === 'step') { const v = String(val || ''); if ((v && !(item.assemblySteps || []).some(s => s.id === v)) || (d.step || '') === v) return false; dtChanged('修改基準面', () => { if (v) d.step = v; else delete d.step; }); return true; }
  return false;
}
datumPanel.addEventListener('click', (e) => { const b = e.target.closest('[data-dt]'); if (!b || b.disabled || !['opt', 'fan', 'tick'].includes(b.dataset.dt)) return; dtOptAct(b.dataset.dt, b.dataset.id, b.dataset.v); });
datumPanel.addEventListener('change', (e) => { const t = e.target; if (t.dataset && t.dataset.dtStep != null) dtOptAct('step', t.dataset.dtStep, t.value); else if (t.dataset && t.dataset.dtFa != null) dtOptAct('fa', t.dataset.dtFa, t.value); });
/* 存檔前（接在 119C 存檔包裝層的最前面）：合併步驟時「只在這一步顯示」跟著搬；步驟刪掉了就改回所有步驟 */
function dtStepFix() {
  const it = getCurrentItem(); if (!it || !Array.isArray(it.datums) || !it.datums.some(d => d && d.step)) return 0;
  const ids = new Set((it.assemblySteps || []).map(x => x.id)); let n = 0;
  it.datums.forEach(d => { if (!d || !d.step) return; if (MK.merge && d.step === MK.merge.from) { d.step = MK.merge.to; n++; } if (!ids.has(d.step)) { delete d.step; n++; } });
  return n;
}
/* ── 119I end ── */
'''
R("/* ── 119H end ── */\n", "/* ── 119H end ── */\n" + JS.lstrip('\n'))
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119I ok')
