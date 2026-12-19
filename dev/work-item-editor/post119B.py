import io,sys
# 119B（2026-12-18）基準面／雷射水平儀＋墨線 第 2 段（A2 前半：工具與顯示）
#  1 工具列按鈕 data-pal="datum"（第 91 段之前插在 stretch 後面）、MENUS.more、PH_MORE「標註」組、「更多」提示文字
#  2 DT 狀態、dtStart／dtEnd／dtToggle、面板 datumPanel（電腦版右側浮出，樣式照 guidePanel；手機走第 101 段 as-sheet）
#  3 新增四種面（水平、X、Z、點一個面＋偏移）、改數值、改名、隱藏、全部隱藏、刪除、［基準面｜雷射］、雷射點放置
#  4 dtG 群組顯示（面、交線、雷射線、雷射儀圖示，只在編輯步驟 3）；點線候選段查找 dtPick（螢幕投影＋遮擋驗證）給下一段彈墨線用
#  5 接線：modeNow、toSelectTool、7388 清單、Esc（dtBusy）、typingDist、syncAnno、Ctrl K、KEY_SHEET、L 鍵、tbView／touchTap／tbVal、editTap、bodyDrag 讓路
#  墨線本身（彈線、addMarks、跟著走、改尺寸、刪除、複製、步驟）留給下一段（post119C）
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119B 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# ---------- CSS ----------
CSS = r'''
/* 119B 基準面／雷射面板：樣式照 #guide-panel，電腦版浮在畫布右側（右邊的屬性面板先讓開） */
#datum-panel{position:absolute;right:14px;top:56px;z-index:9;width:318px;max-height:calc(100% - 270px);overflow:auto;display:none;flex-direction:column;gap:10px;padding:12px 13px 13px;background:rgba(255,255,255,.96);backdrop-filter:blur(18px);border-radius:16px;box-shadow:var(--sh-3);font-size:12px;cursor:var(--cur-arrow)}
body:has(#datum-panel[style*="flex"]) #right-inspector{display:none}
.dt-add{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.dt-all{display:flex;justify-content:flex-end}
.dt-seg{display:inline-flex;border-radius:9px;background:#e6e8ec;padding:2px;flex:none}.dt-seg button{border:none;background:transparent;border-radius:7px;padding:3px 9px;font:inherit;font-weight:650;cursor:var(--cur-hand);color:var(--text-secondary)}.dt-seg button.on{background:#fff;color:#2563eb;box-shadow:var(--sh-1)}.dt-seg button.on[data-n="1"]{color:#dc2626}
.dt-name{font-weight:650;border-color:transparent!important;background:transparent!important;padding-left:2px}.dt-name:focus{border-color:var(--border-strong)!important;background:#fff!important}
.dt-cnt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dt-row .guide-top input.num{min-width:0}
.dt-draft{background:#eff6ff;outline:1.5px solid #93c5fd}.dt-act{justify-content:flex-end}
.dt-foot{line-height:1.6;border-top:1px solid var(--border);padding-top:8px}
body.phone-ui #datum-panel .btn,body.phone-ui #datum-panel .dt-seg button,body.phone-ui #datum-panel .left-x{min-height:44px;min-width:44px}body.phone-ui #datum-panel .input{font-size:16px;min-height:44px}body.phone-ui #datum-panel .dt-val{flex:1}
#touch-bar .tb-u{align-self:center;padding:0 2px;font-weight:650}#touch-bar .dt-seg2 button{flex:1}
'''
R("\n</style>\n<script type=\"importmap\">", CSS.rstrip('\n') + "\n</style>\n<script type=\"importmap\">")
# 手機面板讓位清單（CSS 998 的 :has()）
R("#guide-panel.as-sheet,#site-panel.as-sheet,#check-panel.as-sheet,#dwg-win.as-sheet)",
  "#guide-panel.as-sheet,#site-panel.as-sheet,#check-panel.as-sheet,#dwg-win.as-sheet,#datum-panel.as-sheet)")

# ---------- 第 101 段：底部升起面板清單（list 與 all 各一次） ----------
R("guidePanel, sitePanel, checkPanel, dwgWin]", "guidePanel, sitePanel, checkPanel, dwgWin, datumPanel]", 2)

# ---------- 既有流程讓路 ----------
R("st?.stage === 'drag' || sk?.segs || wl);", "st?.stage === 'drag' || sk?.segs || wl || dtTyping());")
R("if (cp || st || ghost || relMode || bodyDrag?.on || palFlyOpen) return;", "if (cp || st || ghost || relMode || bodyDrag?.on || palFlyOpen || dtBusy()) return;")
R("appState.assemblyTool !== 'translate' || relMode || ghost || transformControls.axis", "appState.assemblyTool !== 'translate' || relMode || ghost || (typeof DT === 'object' && DT.on) || transformControls.axis")
R("    else if (k === 'm') { stop(); setTool(appState.assemblyTool === 'dim' ? 'translate' : 'dim'); }\n",
  "    else if (k === 'm') { stop(); setTool(appState.assemblyTool === 'dim' ? 'translate' : 'dim'); }\n    else if (k === 'l') { stop(); dtToggle(); }\n")
R("if (s3 && !annoVisible && ['fastener', 'note', 'dim'].includes(appState.assemblyTool))",
  "if (s3 && !annoVisible && (['fastener', 'note', 'dim'].includes(appState.assemblyTool) || (typeof DT === 'object' && DT.on)))")

# ---------- 第 91 段：選單 ----------
R("more: [['鋪滿板材', P('tile')], ['參考線', P('guide')], ['拆步驟', P('split')], ['順序畫筆', T('paint'), 'O']] };",
  "more: [['鋪滿板材', P('tile')], ['參考線', P('guide')], ['基準面／雷射', P('datum'), 'L'], ['拆步驟', P('split')], ['順序畫筆', T('paint'), 'O']].filter(m => m[1]) };")
R("['備忘', T('note')], ['參考線', P('guide')]].filter(", "['備忘', T('note')], ['參考線', P('guide')], ['基準面', P('datum'), 'L']].filter(")
R("'更多工具：鋪滿板材、參考線、拆步驟、順序畫筆'", "'更多工具：鋪滿板材、參考線、基準面／雷射、拆步驟、順序畫筆'")
R("if (wl && !['wall', 'guide'].includes(b.dataset.pal)) wlEnd(); if (tl && b.dataset.rel) tlEnd(); }, true);",
  "if (wl && !['wall', 'guide'].includes(b.dataset.pal)) wlEnd(); if (tl && b.dataset.rel) tlEnd(); if (DT.on && !['datum', 'guide'].includes(b.dataset.pal)) dtEnd(); }, true);")

# ---------- 第 91 段之前：狀態、面板元素、按鈕（第 101 段的 all 清單在載入時就要拿得到 datumPanel） ----------
EARLY = r'''
/* ── 119B. 基準面／雷射：狀態與按鈕（要在第 91 段排工具列、第 101 段收面板清單之前就存在） ── */
var DT = { on: false, sub: 'idle', draft: null, typed: '', t0: null, cand: null, edit: null, face: null, off: 0, lz: null, lo: null, tbx: false, focus: false, segs: [], solids: [], sMap: new Map(), cnt: new Map(), inTo: new Map(), psig: '', iid: null, mv: null, raf: 0 };
const datumPanel = document.createElement('div'); datumPanel.id = 'datum-panel'; editCanvasWrap.appendChild(datumPanel);
palette.querySelector('[data-pal="stretch"]').insertAdjacentHTML('afterend', `<button type="button" data-pal="datum" data-tip="基準面／雷射：打一個水平或直立的面，在料上彈墨線" aria-label="基準面／雷射">${palIc('<path d="M2.5 12h5.5M16 12h5.5"/><rect x="8" y="8.5" width="8" height="7" rx="1.2"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><path d="M10 15.5 8.5 20M14 15.5l1.5 4.5"/>')}</button>`);
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-pal="datum"]')) return; dtToggle(); }, true);
'''
R("\n/* ── 91. 工具列：圖示加文字", EARLY.rstrip('\n') + "\n/* ── 91. 工具列：圖示加文字")

# ---------- 主程式（接在 script 最後，包裝層都在最外面） ----------
JS = r'''
/* ── 119B. 基準面／雷射：工具與顯示（A2 前半）──
   DT.sub：idle 待命｜new 打數值（新增或修改）｜face 等著點一個面｜off 點好面、打偏移｜laser 放雷射點。
   面板 datumPanel：電腦版右側浮出；手機走第 101 段的底部升起，打數值時改用底部小條（tbView）。
   顯示 dtG：只在編輯畫面步驟 3、沒隱藏的才畫；不在 editContentGroup 裡，點不到、不算進包圍盒。 */
function dtIsFlat(d) {
  return d.ax === 'y' || (d.ax === 'n' && Array.isArray(d.n) && Math.abs(d.n[1]) / (Math.hypot(d.n[0], d.n[1], d.n[2]) || 1) >= 0.9);
}
/* 列上的數值欄：[欄位名稱, 數值] */
function dtFieldOf(d) {
  if (!d) return ['', 0];
  if (d.ax === 'y') return ['離地高度', d.v];
  if (d.ax === 'x') return ['X 位置', d.v];
  if (d.ax === 'z') return ['Z 位置', d.v];
  return d.src ? ['往外偏移', Number(d.src.off) || 0] : ['位置', d.v];
}
/* 改數值：斜面（點一個面建的）改的是偏移，平面沿法向量平移；雷射點跟著投影回新的面 */
function dtApplyVal(d, val) {
  const o = { ...d };
  if (d.ax === 'n' && d.src) { const off = Number(d.src.off) || 0; o.v = r10(d.v + (val - off)); o.src = { ...d.src, off: r10(val) }; }
  else o.v = r10(val);
  if (Array.isArray(d.o)) o.o = dtProj(dtPlane(o), d.o).map(r10);
  return o;
}
/* 一群物件的世界座標包圍盒（定向盒的 8 個角） */
function dtExtent(S) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  (S || []).forEach(s => { const h = s.h || s.dm.map(x => x / 2); for (let q = 0; q < 8; q++) { const p = mkL2W(s, [q & 1 ? h[0] : -h[0], q & 2 ? h[1] : -h[1], q & 4 ? h[2] : -h[2]]); for (let i = 0; i < 3; i++) { if (p[i] < lo[i]) lo[i] = p[i]; if (p[i] > hi[i]) hi[i] = p[i]; } } });
  return lo[0] <= hi[0] ? { min: lo, max: hi } : null;
}
/* 新增時的預設值：水平 1000（一米線）；直立面取結構中心，取整到 10 */
function dtDefV(item, ax) {
  if (ax === 'y') return 1000;
  const all = dtSolids(item, null), S = all.filter(s => s.k !== 'site'), b = dtExtent(S.length ? S : all), i = ax === 'x' ? 0 : 2;
  return b ? Math.round((b.min[i] + b.max[i]) / 20) * 10 : 0;
}
/* 雷射點預設：房間中心，沒有房間就結構中心；直立面高度 1000 */
function dtDefO(item, d) {
  const rooms = (item.site || []).filter(x => x.room && !x.hide), all = dtSolids(item, null), S = all.filter(s => s.k !== 'site');
  const b = dtExtent(rooms.length ? rooms.map(x => dtSolidOf('site', x)) : S.length ? S : all), c = b ? b.min.map((v, i) => (v + b.max[i]) / 2) : [0, 1000, 0];
  return dtProj(dtPlane(d), [c[0], dtIsFlat(d) ? c[1] : 1000, c[2]]).map(r10);
}
/* 面要畫多大：範圍（結構＋現場）外擴 pad，投影到面上取四角 */
function dtRect(pl, box, pad) {
  const p = pad == null ? 300 : pad, lo = box ? box.min.map(v => v - p) : [-1500, -p, -1500], hi = box ? box.max.map(v => v + p) : [1500, 2400 + p, 1500], c = lo.map((v, i) => (v + hi[i]) / 2), O = dtProj(pl, c), B = dtBasis(pl.n), U = B[0], V = B[1];
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let q = 0; q < 8; q++) { const P = [q & 1 ? hi[0] : lo[0], q & 2 ? hi[1] : lo[1], q & 4 ? hi[2] : lo[2]], d = [P[0] - O[0], P[1] - O[1], P[2] - O[2]], u = d[0] * U[0] + d[1] * U[1] + d[2] * U[2], v = d[0] * V[0] + d[1] * V[1] + d[2] * V[2]; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
  const at = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v, O[2] + U[2] * u + V[2] * v];
  return { O, U, V, u0, u1, v0, v1, C: [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] };
}
/* 雷射位置的兩個數字：水平面是 X、Z；直立面是沿面座標（dtBasis 的 U）與高度 */
function dtLzGet(d, o) {
  if (!o) return [0, 0];
  if (dtIsFlat(d)) return [r10(o[0]), r10(o[2])];
  const U = dtBasis(dtPlane(d).n)[0];
  return [r10(o[0] * U[0] + o[1] * U[1] + o[2] * U[2]), r10(o[1])];
}
function dtLzSet(d, o0, a, b) {
  const pl = dtPlane(d), n = pl.n;
  if (dtIsFlat(d)) return [a, Math.abs(n[1]) > 1e-9 ? (pl.c - n[0] * a - n[2] * b) / n[1] : (o0 ? o0[1] : 0), b];
  const B = dtBasis(n), U = B[0], V = B[1], base = dtProj(pl, o0 || [0, b, 0]), du = a - (base[0] * U[0] + base[1] * U[1] + base[2] * U[2]), p = base.map((v, i) => v + U[i] * du);
  if (Math.abs(V[1]) > 1e-9) { const t = (b - p[1]) / V[1]; for (let i = 0; i < 3; i++) p[i] += V[i] * t; }
  return p;
}
/* 點表面放雷射：水平面保留點到的 X、Z；直立面只取沿面的水平座標，高度沿用原本的（像腳架放地上、高度另外調） */
function dtLzPick(d, o0, P) {
  const pl = dtPlane(d);
  if (dtIsFlat(d)) return dtProj(pl, P);
  const U = dtBasis(pl.n)[0], u = P[0] * U[0] + P[1] * U[1] + P[2] * U[2], h = o0 ? o0[1] : 1000;
  return dtLzSet(d, o0 || dtProj(pl, [P[0], h, P[2]]), u, h);
}
/* 點到的面：世界法向 nW（有誤差）→ 擁有者的哪一面 f、精確的世界法向 N、貼在面上的點 P */
function dtFaceOf(s, nW, pW) {
  const R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), nl = [R[0] * nW[0] + R[3] * nW[1] + R[6] * nW[2], R[1] * nW[0] + R[4] * nW[1] + R[7] * nW[2], R[2] * nW[0] + R[5] * nW[1] + R[8] * nW[2]];
  const i = Math.abs(nl[0]) >= Math.abs(nl[1]) && Math.abs(nl[0]) >= Math.abs(nl[2]) ? 0 : Math.abs(nl[1]) >= Math.abs(nl[2]) ? 1 : 2, sg = nl[i] < 0 ? -1 : 1, pl = mkW2L(s, pW);
  pl[i] = sg * h[i];
  return { f: (sg > 0 ? '+' : '-') + 'xyz'[i], N: [R[i] * sg, R[3 + i] * sg, R[6 + i] * sg], P: mkL2W(s, pl) };
}
/* 草稿 → 要存的基準面（v、o 取到 0.1mm，o 先投影回面上） */
function dtFinal(dr, item) {
  const d = { ax: dr.ax, v: r10(dr.v) };
  if (dr.ax === 'n') { const L = Math.hypot(dr.n[0], dr.n[1], dr.n[2]) || 1; d.n = dr.n.map(x => x / L); }
  if (dr.src) d.src = { k: dr.src.k, id: dr.src.id, off: r10(Number(dr.src.off) || 0) };
  if (dr.laser) { d.laser = 1; d.o = dtProj(dtPlane(d), dr.o || dtDefO(item, d)).map(r10); }
  else if (Array.isArray(dr.o)) d.o = dtProj(dtPlane(d), dr.o).map(r10);
  return d;
}
function dtName(item, d) {
  if (d.name) return d.name;
  const s = d.src ? mkOwner(item, d.src) : null;
  return dtAutoName(d, s ? s.name : '', '');
}
/* 狀態條：[kind, 名稱, 提示]；工具沒開回傳 null */
function dtModeNow(dt) {
  if (!dt || !dt.on) return null;
  if (dt.sub === 'face') return ['rel', '基準面', '點一個面（料、板、牆都可以）'];
  if (dt.sub === 'off') return ['rel', '基準面', '往外偏移幾 mm？Enter 確定（負數＝往裡面）'];
  if (dt.sub === 'laser') return ['rel', '雷射', '點一下放雷射的位置'];
  if (dt.sub === 'new' && dt.draft) return ['rel', dt.edit ? '修改基準面' : dt.draft.ax === 'y' ? '新增水平面' : dt.draft.ax === 'n' ? '新增基準面' : '新增直立面', `打${dtFieldOf(dt.draft)[0]}，Enter 確定${dt.draft.laser ? ' · 點畫面放雷射' : ''}`];
  return ['rel', '基準面／雷射', '點線一下就彈墨線'];
}
/* 螢幕上點到線：點到線段的距離與參數 t */
function dtSegDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy;
  let t = L2 > 1e-12 ? ((px - x0) * dx + (py - y0) * dy) / L2 : 0;
  t = Math.max(0, Math.min(1, t));
  return { d: Math.hypot(x0 + dx * t - px, y0 + dy * t - py), t };
}
/* 世界線段 → 螢幕線段 [x0,y0,x1,y1]（畫布像素）。VM＝相機 matrixWorldInverse、PM＝projectionMatrix（three 的行優先 elements）；透視相機先在近裁面切掉相機後面的部分 */
function dtScrSeg(A, B, VM, PM, W, H, near, persp) {
  const v = (P) => [VM[0] * P[0] + VM[4] * P[1] + VM[8] * P[2] + VM[12], VM[1] * P[0] + VM[5] * P[1] + VM[9] * P[2] + VM[13], VM[2] * P[0] + VM[6] * P[1] + VM[10] * P[2] + VM[14]];
  let a = v(A), b = v(B);
  if (persp) {
    const z0 = -(near || 1e-3) - 1e-6;
    if (a[2] > z0 && b[2] > z0) return null;
    if (a[2] > z0 || b[2] > z0) { const t = (z0 - a[2]) / (b[2] - a[2]), m = a.map((x, i) => x + (b[i] - x) * t); if (a[2] > z0) a = m; else b = m; }
  }
  const s = (p) => { const x = PM[0] * p[0] + PM[4] * p[1] + PM[8] * p[2] + PM[12], y = PM[1] * p[0] + PM[5] * p[1] + PM[9] * p[2] + PM[13], w = PM[3] * p[0] + PM[7] * p[1] + PM[11] * p[2] + PM[15]; return [(x / w + 1) / 2 * W, (1 - y / w) / 2 * H]; };
  const p = s(a), q = s(b);
  return [p[0], p[1], q[0], q[1]];
}
/* 容許範圍內的候選，先比優先序 pr（墨線 0、交線 1），再比距離 */
function dtCands(list, x, y, tol) {
  const out = [];
  (list || []).forEach(o => { if (!o.scr) return; const r = dtSegDist(x, y, o.scr[0], o.scr[1], o.scr[2], o.scr[3]); if (r.d <= tol) out.push({ ...o, d: r.d, t: r.t }); });
  return out.sort((a, b) => (a.pr || 0) - (b.pr || 0) || a.d - b.d);
}
/* 射線 O+tD 與線段 A→B 最接近的點，回傳線段參數（0–1） */
function dtRaySeg(O, D, A, B) {
  const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [A[0] - O[0], A[1] - O[1], A[2] - O[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const a = dot(u, u), b = dot(u, D), c = dot(D, D), d = dot(u, w), e = dot(D, w), den = a * c - b * b;
  if (a < 1e-12) return 0;
  const t = den > 1e-12 * a * c ? (b * e - c * d) / den : 0;
  return Math.max(0, Math.min(1, t));
}
function dtFaceN(s, f) {
  const R = s.R || dtRot(s.rot), i = 'xyz'.indexOf(f[1]), g = f[0] === '-' ? -1 : 1;
  return [R[i] * g, R[3 + i] * g, R[6 + i] * g];
}
function dtBusy() {
  return !!(DT && DT.on);
}
/* 打數值中（給 typingDist）：1、2、3 不會切換步驟，數字交給基準面 */
function dtTyping() {
  return !!(DT && DT.on && (DT.sub === 'new' || DT.sub === 'off' || DT.sub === 'laser'));
}
const dtG = new THREE.Group(), dtHiG = new THREE.Group(); dtG.name = 'datum-g'; dtHiG.name = 'datum-hi'; editScene.add(dtG); editScene.add(dtHiG);
const dtFaceHov = relFaceMake(0xffb066, 0.45), dtFacePk = relFaceMake(0xf97316, 0.35), dtRc = new THREE.Raycaster();
function dtClear(g) { while (g.children.length) { const c = g.children.pop(); c.traverse(o => { o.geometry?.dispose?.(); [].concat(o.material || []).forEach(m => m.dispose?.()); }); } }
function dtNoPick(o) { o.traverse(x => { x.raycast = () => {}; }); return o; }
/* 線＋貼在面上的細帶：recs＝[{s, f, A, B}]（世界座標），沿面法向墊高 lift */
function dtBand(recs, lift, wid, color, po, dashed) {
  const lp = [], tp = [];
  recs.forEach(g => { const N = dtFaceN(g.s, g.f), A = g.A.map((v, k) => v + N[k] * lift), B = g.B.map((v, k) => v + N[k] * lift), D = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(D[0], D[1], D[2]); if (L < 1e-6) return; const d = D.map(x => x / L), S0 = [N[1] * d[2] - N[2] * d[1], N[2] * d[0] - N[0] * d[2], N[0] * d[1] - N[1] * d[0]], SL = Math.hypot(S0[0], S0[1], S0[2]) || 1, S = S0.map(x => x / SL * wid / 2);
    lp.push(...A, ...B); if (!dashed) { const a0 = A.map((v, k) => v - S[k]), a1 = A.map((v, k) => v + S[k]), b0 = B.map((v, k) => v - S[k]), b1 = B.map((v, k) => v + S[k]); tp.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0); } });
  const out = []; if (!lp.length) return out;
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const ln = new THREE.LineSegments(lg, dashed ? new THREE.LineDashedMaterial({ color, dashSize: 24, gapSize: 14, transparent: true, depthWrite: false }) : new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false }));
  if (dashed) ln.computeLineDistances(); ln.renderOrder = 6; out.push(ln);
  if (tp.length) { const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); const m = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: po, polygonOffsetUnits: po })); m.renderOrder = 6; out.push(m); }
  return out;
}
function dtDrawOne(item, d, box, show, draft, oOver) {
  const pl = dtPlane(d), sol = DT.solids || [];
  if (d.laser) {
    const o = dtProj(pl, oOver || d.o || dtDefO(item, d)), r = dtLaser(d, sol, o), key = draft ? '_draft' : d.id;
    if (!draft) DT.cnt.set(d.id, r.n);
    const ins = r.inside.join('、'); if (ins && DT.inTo.get(key) !== ins) showToast(`雷射點在『${r.inside[0]}』裡面，這個物件先不算`, 'warning'); DT.inTo.set(key, ins);
    if (!show) return;
    const recs = r.vis.map(v => ({ s: v.s, f: v.f, a: v.a, b: v.b, w: 1, dt: d.id, A: v.a, B: v.b }));
    dtBand(recs, 0.5, 2, 0xef4444, -2).forEach(x => dtG.add(dtNoPick(x)));
    const ic = new THREE.Group(), cyl = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 50, 24), new THREE.MeshBasicMaterial({ color: 0x374151, transparent: true, opacity: 0.85, depthWrite: false })), dot = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444, depthTest: false }));
    dot.renderOrder = 20; ic.add(cyl, dot); ic.position.set(o[0], o[1], o[2]); ic.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(pl.n[0], pl.n[1], pl.n[2])); dtG.add(dtNoPick(ic));
    if (!draft) DT.segs.push(...recs);
    return;
  }
  const W = [], C = []; let n = 0;
  sol.forEach(s => { const L = dtBoxSegs(pl, s); if (!L.length) return; n++; if (!show) return; L.forEach(g => { const rec = { s, f: g.f, a: g.a, b: g.b, dt: d.id, A: mkL2W(s, g.a), B: mkL2W(s, g.b), ...(g.f2 ? { f2: g.f2 } : {}) }; (g.cop ? C : W).push(rec); }); });
  if (!draft) DT.cnt.set(d.id, n);
  if (!show) return;
  const rc = dtRect(pl, box), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(rc.C.flat(), 3)); pg.setIndex([0, 1, 2, 0, 2, 3]);
  const pm = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: draft ? 0.16 : 0.10, side: THREE.DoubleSide, depthWrite: false })); pm.renderOrder = 3; dtG.add(dtNoPick(pm));
  dtBand(W, 0.3, 2, 0x2563eb, -1).forEach(x => dtG.add(dtNoPick(x)));
  dtBand(C, 0.3, 2, 0x2563eb, -1, true).forEach(x => dtG.add(dtNoPick(x)));
  if (draft && d.ax !== 'y') { const ctr = rc.C.reduce((a, p) => a.map((v, i) => v + p[i] / 4), [0, 0, 0]), ar = new THREE.ArrowHelper(new THREE.Vector3(pl.n[0], pl.n[1], pl.n[2]), new THREE.Vector3(ctr[0], ctr[1], ctr[2]), 320, 0x2563eb, 90, 55); dtG.add(dtNoPick(ar)); }
  if (!draft) DT.segs.push(...W);
}
/* 重畫所有基準面＋草稿；DT.segs＝目前畫在畫面上、可以點的段（給 dtPick） */
function dtDraw() {
  dtClear(dtG); DT.segs = []; DT.cnt = new Map();
  const item = getCurrentItem(), s3 = appState.viewMode === 'edit' && appState.editStep === 3; if (!item || !s3) return;
  const L = item.datums || [], box = dtExtent(dtSolids(item, null));
  L.forEach(d => { const editing = DT.on && DT.edit === d.id && !!DT.draft, lo = DT.on && DT.sub === 'laser' && DT.lz === d.id && DT.lo ? DT.lo : null; dtDrawOne(item, d, box, !d.hide && !editing, false, lo); });
  if (DT.on && DT.draft) dtDrawOne(item, DT.draft, box, true, true, null);
}
function dtSync() {
  const s3 = appState.viewMode === 'edit' && appState.editStep === 3, item = getCurrentItem();
  if (!s3 || !item) { if (DT.on) dtEnd(); dtClear(dtG); dtClear(dtHiG); DT.segs = []; return; }
  if (DT.iid !== item.id) { DT.iid = item.id; if (DT.sub !== 'idle') dtReset(); DT.inTo = new Map(); }
  DT.solids = dtSolids(item, dtVisKeys(editContentGroup)); DT.sMap = new Map(DT.solids.map(x => [x.k + ':' + x.id, x]));
  dtDraw(); dtPanel();
}
function dtReset() { DT.sub = 'idle'; DT.draft = null; DT.edit = null; DT.face = null; DT.typed = ''; DT.t0 = null; DT.lz = null; DT.lo = null; DT.tbx = false; DT.cand = null; dtFaceHov.visible = false; dtFacePk.visible = false; }
function dtRefresh() { dtDraw(); dtPanel(); modeSync(); }
function dtChanged(label, fn) { pushUndoSnapshot(label); fn(); saveLibraryToStorage(); renderAll(false); modeSync(); }
function dtStart() {
  if (appState.viewMode !== 'edit' || appState.editStep !== 3) { appState.viewMode = 'edit'; appState.editStep = 3; renderAll(true); }
  const item = getCurrentItem(); if (!item || DT.on) return;
  if (typeof skOn === 'function' && skOn()) return;
  toSelectTool(); try { transformControls.detach(); } catch {} appState.selectedObjs = [];
  DT.on = true; dtReset(); DT.psig = ''; renderAll(false); dtPanel(); modeSync();
}
function dtEnd() {
  if (!DT.on) return;
  DT.on = false; dtReset(); DT.psig = ''; dtClear(dtHiG); datumPanel.style.display = 'none';
  palette.querySelector('[data-pal="datum"]')?.classList.remove('toggled'); dtDraw(); modeSync();
}
function dtToggle() { if (DT.on) dtEnd(); else dtStart(); }
function dtNew(ax) {
  const item = getCurrentItem(); if (!item) return;
  if ((item.datums || []).length >= 50) return showToast('基準面最多 50 個', 'warning');
  dtReset(); DT.sub = 'new'; DT.draft = { ax, v: dtDefV(item, ax) }; DT.focus = true; dtRefresh();
}
function dtFaceStart() {
  const item = getCurrentItem(); if (!item) return;
  if ((item.datums || []).length >= 50) return showToast('基準面最多 50 個', 'warning');
  dtReset(); DT.sub = 'face'; dtRefresh();
}
function dtEditStart(d) {
  const { id, name, hide, ...rest } = d; dtReset(); DT.sub = 'new'; DT.edit = id; DT.draft = JSON.parse(JSON.stringify(rest)); DT.focus = true; dtRefresh();
}
function dtCancel() { dtReset(); dtRefresh(); }
/* 目前在打的那一欄的數值 */
function dtFieldVal() { return DT.sub === 'off' ? DT.off : dtFieldOf(DT.draft)[1]; }
function dtSetField(v) {
  if (!Number.isFinite(v)) return;
  if (DT.sub === 'off' && DT.face) { const keep = DT.draft && DT.draft.laser ? { laser: 1, o: DT.draft.o } : {}; DT.off = v; DT.draft = { ...dtFromFace(DT.face.P, DT.face.N, v, DT.face.src), ...keep }; if (DT.draft.o) DT.draft.o = dtProj(dtPlane(DT.draft), DT.draft.o); }
  else if (DT.draft) DT.draft = dtApplyVal(DT.draft, v);
}
function dtDraftLaser(on) {
  const item = getCurrentItem(); if (!item || !DT.draft) return;
  if (on) { DT.draft.laser = 1; DT.draft.o = DT.draft.o || dtDefO(item, DT.draft); } else delete DT.draft.laser;
  DT.focus = true; dtRefresh();
}
function dtCommit() {
  const item = getCurrentItem(), dr = DT.draft; if (!item || !dr || !(DT.sub === 'new' || DT.sub === 'off')) return;
  const L = item.datums || [], old = DT.edit ? L.find(x => x.id === DT.edit) : null;
  if (!old && L.length >= 50) return showToast('基準面最多 50 個', 'warning');
  const d = dtFinal(dr, item), name = !old && dr.src && DT.face ? dtAutoName(d, DT.face.name, DT.face.fname) : '';
  dtReset();
  dtChanged(old ? '修改基準面' : '新增基準面', () => {
    if (old) { ['ax', 'v', 'n', 'src', 'laser', 'o'].forEach(k => { delete old[k]; }); Object.assign(old, d); }
    else { item.datums = L; L.push({ id: uid('dt'), ...(name ? { name } : {}), ...d }); }
  });
}
function dtModeSet(d, on) {
  if (!!d.laser === on) return;
  const item = getCurrentItem();
  dtChanged('切換雷射', () => { if (on) { d.laser = 1; d.o = dtProj(dtPlane(d), d.o || dtDefO(item, d)).map(r10); } else delete d.laser; });
  if (on) { dtReset(); DT.sub = 'laser'; DT.lz = d.id; dtRefresh(); }
}
function dtLaserCommit(o) {
  const d = (getCurrentItem()?.datums || []).find(x => x.id === DT.lz); dtReset(); if (!d || !o) return dtRefresh();
  dtChanged('移動雷射', () => { d.o = dtProj(dtPlane(d), o).map(r10); });
}
/* 點到的表面：{hit, s（擁有者）, f, P, N, k, id, name}；料、板、牆（朝室內那面）都可以 */
function dtHitAt(e) {
  cpRay(e); const hit = surfPick(e, true); if (!hit || !hit.face) return null;
  const u = hit.object.userData || {}, k = u.kind === 'wood' || u.kind === 'layer' ? u.kind : u.site ? 'site' : null; if (!k) return null;
  const s = mkOwner(getCurrentItem(), { k, id: k === 'site' ? u.site : u.id }); if (!s) return null;
  const nw = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), F = dtFaceOf(s, [nw.x, nw.y, nw.z], [hit.point.x, hit.point.y, hit.point.z]);
  return { hit, s, f: F.f, P: F.P, N: F.N, k, id: s.id, name: s.name };
}
/* 待命時點畫面：下一段（彈墨線）接手，這裡先不做事 */
function dtIdleTap(e) {
  return false;
}
function dtTap(e) {
  if (DT.sub === 'idle') return dtIdleTap(e);
  const item = getCurrentItem(), h = dtHitAt(e), touch = e.pointerType === 'touch'; if (!item) return true;
  if (!h) { showToast('請點在料、板或牆的表面上', 'warning'); return true; }
  if (DT.sub === 'face' || DT.sub === 'off') {
    DT.face = { P: h.P, N: h.N, src: { k: h.k, id: h.id }, name: h.name || '物件', fname: dtFaceName(h.s, h.f) }; relFaceShow(dtFacePk, { hit: h.hit });
    if (DT.sub === 'face') { DT.sub = 'off'; DT.off = 0; DT.typed = ''; DT.focus = true; DT.draft = null; }
    dtSetField(DT.off);
  } else if (DT.sub === 'new' && DT.draft) {
    if (DT.draft.laser) DT.draft.o = dtLzPick(DT.draft, DT.draft.o || dtDefO(item, DT.draft), h.P);
    else { const dr = DT.draft, P = h.P; DT.typed = ''; if (dr.ax === 'n') { const n = dtPlane(dr).n, np = n[0] * P[0] + n[1] * P[1] + n[2] * P[2]; dtSetField(Math.round(dr.src ? np - (dr.v - (Number(dr.src.off) || 0)) : np)); } else dtSetField(Math.round(P[dr.ax === 'x' ? 0 : dr.ax === 'z' ? 2 : 1])); }
    DT.focus = true;
  } else if (DT.sub === 'laser') {
    const d = (item.datums || []).find(x => x.id === DT.lz); if (!d) { dtCancel(); return true; }
    const o = dtLzPick(d, DT.lo || d.o || dtDefO(item, d), h.P);
    if (!touch) { dtLaserCommit(o); return true; }
    DT.lo = o;
  }
  dtRefresh(); return true;
}
/* 給下一段（彈墨線）用：滑鼠或手指附近的交線／雷射線／墨線。
   做法：把可見段與墨線（mkL2W 換成世界座標）投影到螢幕，找容許範圍內最近的（滑鼠 8px、觸控 16px，墨線優先）；
   再從相機往那一點打 raycast（料、板、現場點選方塊），第一個打到的不是這段的擁有者、又比那一點近 1mm 以上＝被擋住，換下一個候選。
   回傳 null 或 {k:'seg'|'mark', seg?:{s,f,a,b,w?,dt}（可直接給 mkFromSeg）, mark?, s, f, A, B（世界）, P（點到的世界點）, px（螢幕距離）} */
function dtPick(e, tol) {
  const item = getCurrentItem(); if (!item || !(appState.viewMode === 'edit' && appState.editStep === 3)) return null;
  const cv = editRenderer.domElement, rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top, T = tol != null ? tol : e.pointerType === 'touch' ? 16 : 8, cam = editCamera;
  cam.updateMatrixWorld(); const VM = cam.matrixWorldInverse.elements, PM = cam.projectionMatrix.elements, ps = !!cam.isPerspectiveCamera, L = [];
  if (annoOn()) (item.marks || []).forEach(m => { const s = DT.sMap.get(m.own.k + ':' + m.own.id); if (s) L.push({ k: 'mark', mark: m, s, f: m.f, A: mkL2W(s, m.a), B: mkL2W(s, m.b), pr: 0 }); });
  (DT.segs || []).forEach(g => L.push({ k: 'seg', seg: g, s: g.s, f: g.f, A: g.A, B: g.B, pr: 1 }));
  L.forEach(o => { o.scr = dtScrSeg(o.A, o.B, VM, PM, rect.width, rect.height, cam.near, ps); });
  const C = dtCands(L, x, y, T); if (!C.length) return null;
  const objs = editContentGroup.children.filter(c => c.visible !== false && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer' || c.userData?.site)), cp = cam.position.clone(), fw = cam.getWorldDirection(new THREE.Vector3());
  for (const c of C.slice(0, 16)) {
    const sx = c.scr[0] + (c.scr[2] - c.scr[0]) * c.t, sy = c.scr[1] + (c.scr[3] - c.scr[1]) * c.t;
    dtRc.setFromCamera(new THREE.Vector2(sx / rect.width * 2 - 1, -(sy / rect.height) * 2 + 1), cam);
    const ro = dtRc.ray.origin, rd = dtRc.ray.direction, t = dtRaySeg([ro.x, ro.y, ro.z], [rd.x, rd.y, rd.z], c.A, c.B), P = c.A.map((v, i) => v + (c.B[i] - v) * t), Pv = new THREE.Vector3(P[0], P[1], P[2]);
    if (ps) dtRc.set(cp, Pv.clone().sub(cp).normalize()); else dtRc.set(Pv.clone().addScaledVector(fw, -1e5), fw.clone());
    const dist = Pv.clone().sub(dtRc.ray.origin).dot(dtRc.ray.direction), h = dtRc.intersectObjects(objs, false)[0];
    if (h && h.distance < dist - 1) { const u = h.object.userData || {}, hk = u.site ? 'site' : u.kind, hid = u.site || u.id; if (!(hk === c.s.k && hid === c.s.id)) continue; }
    let f = c.f, seg;
    if (c.k === 'seg') { seg = { ...c.seg }; if (seg.f2) { const V = ps ? [cp.x - P[0], cp.y - P[1], cp.z - P[2]] : [-fw.x, -fw.y, -fw.z], n1 = dtFaceN(c.s, seg.f), n2 = dtFaceN(c.s, seg.f2); if (n2[0] * V[0] + n2[1] * V[1] + n2[2] * V[2] > n1[0] * V[0] + n1[1] * V[1] + n1[2] * V[2]) seg.f = seg.f2; delete seg.f2; } f = seg.f; }
    return { k: c.k, ...(seg ? { seg } : { mark: c.mark }), s: c.s, f, A: c.A, B: c.B, P, px: c.d };
  }
  return null;
}
/* 候選段高亮（#f59e0b，3mm）；c＝dtPick 的結果，null＝清掉 */
function dtHiShow(c) {
  dtClear(dtHiG); if (!c) return;
  dtBand([{ s: c.s, f: c.f, A: c.A, B: c.B }], 0.8, 3, 0xf59e0b, -6).forEach(x => { x.material.depthTest = false; x.renderOrder = 19; dtHiG.add(dtNoPick(x)); });
}
/* ---------- 面板 ---------- */
function dtPanelHtml(item) {
  const L = item.datums || [], tch = byTouch(), dr = DT.draft, num = (v) => Number.isFinite(v) ? r10(v) : '', lzLab = (d) => dtIsFlat(d) ? ['X', 'Z'] : ['沿面', '高度'];
  const seg = (on, act, id) => { const di = id ? ` data-id="${esc(id)}"` : ''; return `<div class="dt-seg" role="group" aria-label="顯示方式"><button type="button" data-dt="${act}"${di} data-n="0" class="${on ? '' : 'on'}">基準面</button><button type="button" data-dt="${act}"${di} data-n="1" class="${on ? 'on' : ''}">雷射</button></div>`; };
  let draft = '';
  if (DT.sub === 'face') draft = `<div class="guide-row dt-draft"><div class="guide-top"><b>點一個面</b><span class="row-sub" style="flex:1">點料、板或牆的表面，滑過的面會變橘色</span><button type="button" class="btn btn-sm btn-ghost" data-dt="cancel">取消</button></div></div>`;
  else if ((DT.sub === 'new' || DT.sub === 'off') && dr) {
    const fv = DT.sub === 'off' ? ['往外偏移', DT.off] : dtFieldOf(dr), lz = dr.laser ? dtLzGet(dr, dr.o || dtDefO(item, dr)) : null, ll = lzLab(dr);
    const ttl = DT.edit ? '修改基準面' : DT.sub === 'off' ? `貼『${esc(DT.face ? DT.face.name : '物件')}』${esc(DT.face ? DT.face.fname : '')}` : dr.ax === 'y' ? '新增水平面' : dr.ax === 'x' ? '新增直立面・前後向（X）' : dr.ax === 'z' ? '新增直立面・左右向（Z）' : '新增基準面';
    draft = `<div class="guide-row dt-draft"><div class="guide-top"><b>${ttl}</b></div>
      <div class="guide-top"><span class="guide-ax">${fv[0]}</span><input class="input num" type="number" step="1" data-dt-draft value="${num(fv[1])}" aria-label="${fv[0]}" /><span class="row-sub">mm</span></div>
      <div class="row-sub">${DT.sub === 'off' ? '負數＝往裡面。也可以再點別的面重選' : dr.laser ? '直接打數字；點畫面上的表面＝放雷射' : '直接打數字，或點畫面上的表面取那一點的值'}</div>
      <div class="guide-top">${seg(!!dr.laser, 'dmode')}</div>${lz ? `<div class="guide-top"><span class="guide-ax">雷射位置</span><input class="input num" type="number" step="1" data-dt-do="0" value="${lz[0]}" aria-label="雷射位置 ${ll[0]}" title="${ll[0]}" /><input class="input num" type="number" step="1" data-dt-do="1" value="${lz[1]}" aria-label="雷射位置 ${ll[1]}" title="${ll[1]}" /></div>` : ''}
      <div class="guide-top dt-act"><button type="button" class="btn btn-sm btn-primary" data-dt="ok">確定</button><button type="button" class="btn btn-sm btn-ghost" data-dt="cancel">取消</button></div></div>`;
  }
  const rows = L.map(d => {
    const fv = dtFieldOf(d), n = DT.cnt.get(d.id), lz = d.laser ? dtLzGet(d, d.o || dtDefO(item, d)) : null, ll = lzLab(d), act = DT.sub === 'laser' && DT.lz === d.id, id = esc(d.id);
    return `<div class="guide-row dt-row ${d.hide ? 'off' : ''} ${act ? 'dt-draft' : ''}">
      <div class="guide-top"><input class="input dt-name" type="text" maxlength="30" data-dt-name="${id}" value="${esc(dtName(item, d))}" aria-label="名稱（點一下可以改）" title="點一下可以改名稱" /></div>
      <div class="guide-top">${tch ? `<button type="button" class="btn btn-sm dt-val" data-dt="edit" data-id="${id}">${fv[0]} ${num(fv[1])} mm</button>` : `<span class="guide-ax">${fv[0]}</span><input class="input num" type="number" step="1" data-dt-v="${id}" value="${num(fv[1])}" aria-label="${fv[0]}" /><span class="row-sub">mm</span>`}</div>
      <div class="guide-top">${seg(!!d.laser, 'mode', d.id)}<span class="row-sub dt-cnt">${n == null ? '' : n ? `照到 ${n} 個` : '沒碰到任何東西'}</span><button type="button" class="btn btn-sm btn-ghost" data-dt="hide" data-id="${id}">${d.hide ? '顯示' : '隱藏'}</button><button type="button" class="btn btn-sm btn-ghost" data-dt="del" data-id="${id}" aria-label="刪除基準面">×</button></div>
      ${lz ? `<div class="guide-top"><span class="guide-ax">雷射位置</span>${tch ? `<button type="button" class="btn btn-sm dt-val" data-dt="lz" data-id="${id}">${ll[0]} ${lz[0]}・${ll[1]} ${lz[1]}</button>` : `<input class="input num" type="number" step="1" data-dt-o="${id}" data-i="0" value="${lz[0]}" aria-label="雷射位置 ${ll[0]}" title="${ll[0]}" /><input class="input num" type="number" step="1" data-dt-o="${id}" data-i="1" value="${lz[1]}" aria-label="雷射位置 ${ll[1]}" title="${ll[1]}" /><button type="button" class="btn btn-sm" data-dt="lz" data-id="${id}" title="再點畫面上的表面放雷射">點畫面放</button>`}</div>${act ? '<div class="row-sub">點畫面上的表面放雷射（Esc 取消）</div>' : ''}` : ''}</div>`;
  }).join('');
  return `<div class="left-head"><strong>基準面／雷射</strong><span class="row-sub">點線一下＝彈墨線</span><button type="button" class="left-x" data-dt="close" aria-label="關閉">×</button></div>
    <div class="dt-add"><span class="row-sub">新增：</span><button type="button" class="btn btn-sm" data-dt="new" data-ax="y">水平</button><button type="button" class="btn btn-sm" data-dt="new" data-ax="x">直立・前後向（X）</button><button type="button" class="btn btn-sm" data-dt="new" data-ax="z">直立・左右向（Z）</button><button type="button" class="btn btn-sm" data-dt="face">點一個面</button></div>
    ${draft}${L.length ? `<div class="dt-all"><button type="button" class="btn btn-sm btn-ghost" data-dt="allhide">${L.some(d => !d.hide) ? '全部隱藏' : '全部顯示'}</button></div>` : ''}
    <div class="left-list">${rows || '<div class="row-sub">還沒有基準面。先按上面的『水平』試試看。</div>'}</div>
    <div class="dt-foot row-sub">已彈的墨線不會跟著基準面移動<br>刪除基準面，已彈的墨線會留著</div>`;
}
function dtPanel() {
  const s3 = appState.viewMode === 'edit' && appState.editStep === 3, item = getCurrentItem(), show = !!(DT.on && s3 && item && !(byTouch() && DT.sub !== 'idle'));
  palette.querySelector('[data-pal="datum"]')?.classList.toggle('toggled', !!DT.on);
  if (!show) { if (datumPanel.style.display !== 'none') datumPanel.style.display = 'none'; return; }
  const html = dtPanelHtml(item);
  if (datumPanel.style.display !== 'flex') datumPanel.style.display = 'flex';
  if (html !== DT.psig) { DT.psig = html; datumPanel.innerHTML = html; }
  if (DT.focus) { DT.focus = false; if (!byTouch()) setTimeout(() => { const i = datumPanel.querySelector('[data-dt-draft]'); if (i) { i.focus(); i.select?.(); } }, 30); }
}
datumPanel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dt]'); if (!b || b.disabled) return; const item = getCurrentItem(); if (!item) return;
  const act = b.dataset.dt, L = item.datums || [], d = L.find(x => x.id === b.dataset.id);
  if (act === 'close') return dtEnd();
  if (act === 'new') return dtNew(b.dataset.ax);
  if (act === 'face') return dtFaceStart();
  if (act === 'ok') return dtCommit();
  if (act === 'cancel') return dtCancel();
  if (act === 'dmode') return dtDraftLaser(b.dataset.n === '1');
  if (act === 'allhide') { if (!L.length) return; const any = L.some(x => !x.hide); return dtChanged(any ? '隱藏基準面' : '顯示基準面', () => L.forEach(x => { if (any) x.hide = 1; else delete x.hide; })); }
  if (!d) return;
  if (act === 'mode') return dtModeSet(d, b.dataset.n === '1');
  if (act === 'hide') return dtChanged(d.hide ? '顯示基準面' : '隱藏基準面', () => { if (d.hide) delete d.hide; else d.hide = 1; });
  if (act === 'del') { if (DT.lz === d.id || DT.edit === d.id) dtReset(); dtChanged('刪除基準面', () => { item.datums = L.filter(x => x !== d); }); return showToast('已刪除基準面，彈好的墨線會留著'); }
  if (act === 'lz') { dtReset(); DT.sub = 'laser'; DT.lz = d.id; return dtRefresh(); }
  if (act === 'edit') return dtEditStart(d);
});
datumPanel.addEventListener('input', (e) => {
  const t = e.target, v = Number(t.value); if (t.value === '' || !Number.isFinite(v)) return;
  if (t.matches('[data-dt-draft]')) { DT.typed = ''; dtSetField(v); dtDraw(); }
  else if (t.matches('[data-dt-do]') && DT.draft) { const item = getCurrentItem(), base = DT.draft.o || dtDefO(item, DT.draft), cur = dtLzGet(DT.draft, base); cur[Number(t.dataset.dtDo)] = v; DT.draft.o = dtLzSet(DT.draft, base, cur[0], cur[1]); dtDraw(); }
});
datumPanel.addEventListener('change', (e) => {
  const t = e.target, item = getCurrentItem(); if (!item) return; const L = item.datums || [], v = Number(t.value), redo = () => { DT.psig = ''; dtPanel(); };
  if (t.dataset.dtV) { const d = L.find(x => x.id === t.dataset.dtV); if (!d || t.value === '' || !Number.isFinite(v)) return redo(); if (Math.abs(dtFieldOf(d)[1] - v) < 0.05) return; return dtChanged('修改基準面', () => { Object.assign(d, dtApplyVal(d, v)); }); }
  if (t.dataset.dtName) { const d = L.find(x => x.id === t.dataset.dtName); if (!d) return; const nm = t.value.trim().slice(0, 30); if (nm === dtName(item, d)) return; return dtChanged('修改基準面', () => { if (nm) d.name = nm; else delete d.name; }); }
  if (t.dataset.dtO) { const d = L.find(x => x.id === t.dataset.dtO); if (!d || t.value === '' || !Number.isFinite(v)) return redo(); const base = d.o || dtDefO(item, d), cur = dtLzGet(d, base); cur[Number(t.dataset.i)] = v; const o = dtLzSet(d, base, cur[0], cur[1]); return dtChanged('移動雷射', () => { d.o = dtProj(dtPlane(d), o).map(r10); }); }
});
datumPanel.addEventListener('keydown', (e) => {
  const t = e.target;
  if (e.key === 'Enter') { if (t.matches?.('[data-dt-draft],[data-dt-do]')) { e.preventDefault(); dtCommit(); } else if (t.matches?.('input')) { e.preventDefault(); t.blur(); } }
  else if (e.key === 'Escape') { e.preventDefault(); if (DT.sub !== 'idle') dtCancel(); else t.blur?.(); }
  e.stopPropagation();
});
['pointerdown', 'wheel', 'dblclick', 'contextmenu'].forEach(t => datumPanel.addEventListener(t, (e) => e.stopPropagation()));
/* ---------- 鍵盤（照貼牆放料：capture 層，自己吃掉的鍵 stopImmediatePropagation） ---------- */
function dtTypedUse() { const v = Number(DT.typed); if (DT.typed && DT.typed !== '-' && Number.isFinite(v)) dtSetField(v); else if (!DT.typed && DT.t0 != null) dtSetField(DT.t0); const i = datumPanel.querySelector('[data-dt-draft]'); if (i) i.value = DT.typed || (Number.isFinite(dtFieldVal()) ? r10(dtFieldVal()) : ''); dtDraw(); try { tbSync(); } catch {} }
function dtEsc() { if (DT.typed) { DT.typed = ''; if (DT.t0 != null) dtSetField(DT.t0); DT.t0 = null; return dtRefresh(); } if (DT.sub !== 'idle') return dtCancel(); dtEnd(); }
window.addEventListener('keydown', (e) => {
  if (!DT.on || appState.viewMode !== 'edit' || appState.editStep !== 3) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (modalBackdrop.classList.contains('open') || keySheet.classList.contains('open') || cmdk.classList.contains('open')) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'Escape') { stop(); return dtEsc(); }
  if (DT.sub === 'new' || DT.sub === 'off') {
    if (/^[0-9.\-]$/.test(e.key)) { stop(); if (!DT.typed) DT.t0 = dtFieldVal(); if (DT.typed.length < 9) DT.typed += e.key; return dtTypedUse(); }
    if (e.key === 'Backspace' && DT.typed) { stop(); DT.typed = DT.typed.slice(0, -1); return dtTypedUse(); }
    if (e.key === 'Enter') { stop(); return dtCommit(); }
  }
  if (DT.sub === 'laser' && /^[0-9.\-]$/.test(e.key)) { const i = datumPanel.querySelector(`[data-dt-o="${CSS.escape(DT.lz || '')}"]`); if (i) { stop(); i.focus(); i.value = e.key; } return; }
  if (e.key === 'Tab') { const L = [...datumPanel.querySelectorAll('[data-dt-draft],input')]; if (L.length && datumPanel.style.display === 'flex') { stop(); L[0].focus(); L[0].select?.(); } }
}, true);
/* 點一個面：滑過的面變淡橘色（rAF 節流） */
editRenderer.domElement.addEventListener('pointermove', (e) => {
  if (!DT.on) return;
  if (e.pointerType === 'touch' || e.buttons || !(DT.sub === 'face' || DT.sub === 'off')) { if (dtFaceHov.visible) dtFaceHov.visible = false; return; }
  DT.mv = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }; if (DT.raf) return;
  DT.raf = requestAnimationFrame(() => { DT.raf = 0; if (!DT.on || !(DT.sub === 'face' || DT.sub === 'off') || !DT.mv) return; cpRay(DT.mv); const h = surfPick(DT.mv, true); relFaceShow(dtFaceHov, h && h.face ? { hit: h } : null); });
});
editRenderer.domElement.addEventListener('pointerleave', () => { dtFaceHov.visible = false; });
/* ---------- 手機：底部小條（tbView／tbVal／touchTap） ---------- */
function dtLzBase() {
  const item = getCurrentItem(); if (!item) return null;
  if ((DT.sub === 'new' || DT.sub === 'off') && DT.draft && DT.draft.laser) return { d: DT.draft, o: DT.draft.o || dtDefO(item, DT.draft), draft: true };
  if (DT.sub === 'laser') { const d = (item.datums || []).find(x => x.id === DT.lz); if (d) return { d, o: DT.lo || d.o || dtDefO(item, d), draft: false }; }
  return null;
}
function dtTb() {
  if (!DT.on || DT.sub === 'idle') return null;
  const foot = `<div class="tb-foot"><button type="button" data-tb="dtend">取消</button><button type="button" class="pri" data-tb="dtok">確定</button></div>`, mm = (h) => h.replace(/<\/div>$/, '<span class="tb-u">mm</span></div>');
  if (DT.sub === 'face') return { sig: 'dt|face', html: `<div class="tb-one"><span><b>基準面</b>　先點要對齊的表面</span><button type="button" data-tb="dtend">取消</button></div>` };
  const lb = dtLzBase(), lz = lb ? dtLzGet(lb.d, lb.o) : null, ll = lb ? (dtIsFlat(lb.d) ? ['X', 'Z'] : ['沿面', '高度']) : null;
  const lzRow = lb ? `<div class="tb-msg">雷射位置：點畫布上要放的地方</div>${DT.tbx ? mm(tbNum('dto0', ll[0])) + mm(tbNum('dto1', ll[1])) : '<div class="tb-seg"><button type="button" data-tb="dtx">展開數字微調</button></div>'}` : '';
  if (DT.sub === 'laser') return !lb ? null : { sig: `dt|lz|${DT.tbx}|${ll}`, ok: true, vals: { dto0: lz[0], dto1: lz[1] }, msg: '', html: lzRow + foot };
  if (!DT.draft) return null;
  const fv = DT.sub === 'off' ? ['往外偏移', DT.off] : dtFieldOf(DT.draft), mn = dtModeNow(DT);
  const seg = `<div class="tb-seg dt-seg2"><button type="button" data-tb="dtmode" data-n="0" class="${DT.draft.laser ? '' : 'on'}">基準面</button><button type="button" data-tb="dtmode" data-n="1" class="${DT.draft.laser ? 'on' : ''}" style="--tc:#dc2626">雷射</button></div>`;
  return { sig: `dt|${DT.sub}|${fv[0]}|${!!DT.draft.laser}|${DT.tbx}|${ll}`, ok: Number.isFinite(fv[1]), vals: { dtv: r10(fv[1]), ...(lz ? { dto0: lz[0], dto1: lz[1] } : {}) }, msg: DT.sub === 'off' ? `貼『${DT.face ? DT.face.name : '物件'}』${DT.face ? DT.face.fname : ''}，負數＝往裡面` : mn ? mn[1] : '',
    html: `<div class="tb-msg" data-tbm></div>${mm(tbNum('dtv', fv[0]))}${seg}${lzRow}${foot}` };
}
function dtTbGet(k) { if (k === 'dtv') return dtFieldVal(); const lb = dtLzBase(); return lb ? dtLzGet(lb.d, lb.o)[k === 'dto0' ? 0 : 1] : 0; }
function dtTbVal(k, v) {
  if (!Number.isFinite(v)) return;
  if (k === 'dtv') { DT.typed = ''; dtSetField(v); }
  else { const lb = dtLzBase(); if (!lb) return; const cur = dtLzGet(lb.d, lb.o); cur[k === 'dto0' ? 0 : 1] = v; const o = dtLzSet(lb.d, lb.o, cur[0], cur[1]); if (lb.draft) DT.draft.o = o; else DT.lo = o; }
  dtDraw(); tbSync();
}
tbar.addEventListener('click', (e) => {
  if (!DT.on) return; const b = e.target.closest('[data-tb]'); if (!b || b.disabled) return; const a = b.dataset.tb;
  if (a === 'add' ? !/^dt/.test(b.dataset.k || '') : !/^dt/.test(a)) return;
  e.stopPropagation(); e.preventDefault(); if (tbar.contains(document.activeElement) && document.activeElement.matches('input')) document.activeElement.blur();
  if (a === 'add') { const k = b.dataset.k, s = Number(b.dataset.n), v = dtTbGet(k); return dtTbVal(k, Math.abs(s) >= 10 ? (s > 0 ? Math.floor(v / 10 + 1e-6) : Math.ceil(v / 10 - 1e-6)) * 10 + s : v + s); }
  if (a === 'dtend') return dtCancel();
  if (a === 'dtok') { if (DT.sub === 'laser') return DT.lo ? dtLaserCommit(DT.lo) : dtCancel(); return dtCommit(); }
  if (a === 'dtmode') return dtDraftLaser(b.dataset.n === '1');
  if (a === 'dtx') { DT.tbx = !DT.tbx; return tbSync(); }
}, true);
{ const _tv = tbView; tbView = function () { if (DT.on && byTouch() && appState.viewMode === 'edit' && appState.editStep === 3) { const v = dtTb(); if (v) return v; } return _tv(); }; }
{ const _tb = tbVal; tbVal = function (k, v) { if (DT.on && /^dt/.test(String(k))) return dtTbVal(k, v); return _tb(k, v); }; }
{ const _tt = touchTap; touchTap = function (e) { if (DT.on && appState.viewMode === 'edit' && appState.editStep === 3) { editScene.updateMatrixWorld(true); return dtTap(e); } return _tt(e); }; }
{ const _et = editTap; editTap = function (e) { if (DT.on && appState.viewMode === 'edit' && appState.editStep === 3) return dtTap(e); return _et(e); }; }
/* ---------- 工具框架接線 ---------- */
{ const _ts = toSelectTool; toSelectTool = function () { dtEnd(); return _ts(); }; }
{ const _mn = modeNow; modeNow = function () { const r = dtModeNow(DT); return r || _mn(); }; }
{ const _b = buildEditScene; buildEditScene = function (...a) { const r = _b(...a); try { dtSync(); } catch (err) { console.warn(err); } return r; }; }
{ const _bc = buildCmdkItems; buildCmdkItems = function () { const L = _bc(); L.push({ g: '工具', icon: 'target', label: '基準面／雷射', sub: '打水平線、垂直線，在料上彈墨線（L）', kw: '基準面 雷射 水平儀 墨線 墨斗 彈線 水平線 垂直線 一米線 laser datum', run: dtStart }); return L; }; }
KEY_SHEET.push(['基準面／雷射', [['L', '開啟或關閉基準面／雷射'], ['數字', '直接改數值'], ['Enter', '確定'], ['Esc', '取消，再按一次結束'], ['Tab', '換欄位'], ['Delete', '刪除滑鼠下的墨線']]]);
keySheet.innerHTML = `<div class="key-sheet-panel" role="dialog" aria-label="鍵盤快捷鍵"><div class="key-sheet-head"><span>鍵盤快捷鍵</span><kbd>Esc</kbd></div><div class="key-sheet-cols">${KEY_SHEET.map(([g, rows]) => `<div class="key-sheet-col"><div class="key-sheet-group">${g}</div>${rows.map(([k, d]) => `<div class="key-row"><span class="key-keys">${k.split(' ／ ').map(x => `<kbd>${esc(x)}</kbd>`).join('')}</span><span>${esc(d)}</span></div>`).join('')}</div>`).join('')}</div></div>`;
/* ── 119B end ── */
'''
R("/* ── 117D end ── */\n</script>", "/* ── 117D end ── */\n" + JS.lstrip('\n') + "</script>")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119B ok')
