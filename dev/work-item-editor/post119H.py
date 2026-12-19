import io,sys
# 119H（2026-12-18）基準面／雷射＋墨線 第二批（規格十一【第二批】）
#  1 只彈一段：電腦版在交線／雷射線上按住拖曳，只彈拖過的那一段（放開才建立；<5px 當作點一下＝整段；端點吸附 10mm）
#    手機：候選小條多「只彈一段」→ 從起算端［±］到［長度］mm（起算端＝亮點那一端，可換另一端），按「彈這一段」才建立
#  2 選取工具下也能點墨線開小選單（同 mkMenu）；右鍵料多一項「清除這支料的墨線（N）」（N=0 不顯示）
#  3 基準面面板每一列加「清除這個面彈的墨線（N 條）」（依 mark.dt；N=0 不顯示）
#  4 步驟計數（stepCounts109、刪步驟視窗）、步驟是否為空（流程卡片「尚未放置物件」、步驟條「還沒放料」）、
#    工料表／列印／時序導覽（stepExtras）、CSV 加「墨線 N 條」；只有 N>0 才顯示，舊資料輸出不變
#  所有清除都可復原（pushUndoSnapshot），toast「已清除 N 條墨線」＋復原
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119H 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# ---------- 既有程式的小修改 ----------
# dtPick 可以只找墨線（選取工具下點墨線用）
R("function dtPick(e, tol) {", "function dtPick(e, tol, only) {")
R("  (DT.segs || []).forEach(g => L.push({ k: 'seg', seg: g, s: g.s, f: g.f, A: g.A, B: g.B, pr: 1 }));",
  "  if (!only) (DT.segs || []).forEach(g => L.push({ k: 'seg', seg: g, s: g.s, f: g.f, A: g.A, B: g.B, pr: 1 }));")
# 滑過交線的提示：多一句拖曳只彈一段
R("  return `<strong>點一下彈線：${nm}・${fn}・長 ${Math.round(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]))}mm</strong>`;",
  "  return `<strong>點一下彈線：${nm}・${fn}・長 ${Math.round(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]))}mm</strong><span>對準線按住、順著線拖＝只彈拖過的那一段</span>`;")
# 面板每一列：清除這個面彈的墨線（N 條）
R("function dtPanelHtml(item) {\n",
  "function dtPanelHtml(item) {\n  const mkN = new Map(); (item.marks || []).forEach(m => { if (m && typeof m.dt === 'string') mkN.set(m.dt, (mkN.get(m.dt) || 0) + 1); });\n")
R("aria-label=\"刪除基準面\">×</button></div>\n      ${lz ?",
  "aria-label=\"刪除基準面\">×</button></div>\n      ${mkN.get(d.id) ? `<div class=\"guide-top\"><button type=\"button\" class=\"btn btn-sm btn-ghost\" data-dt=\"clrmk\" data-id=\"${id}\">清除這個面彈的墨線（${mkN.get(d.id)} 條）</button></div>` : ''}\n      ${lz ?")
# 工料表、列印、時序導覽：每一步加「墨線 N 條」
R("  return { notes, dims, fixes, memos };\n}",
  "  const mk = typeof mkStepN === 'function' ? mkStepN(item, s.id) : 0;\n  return { notes, dims, fixes, memos, mk };\n}")
R("const x = stepExtras(item, s); if (!x.notes.length && !x.dims.length && !x.fixes.length && !x.memos.length) return '';",
  "const x = stepExtras(item, s); if (!x.notes.length && !x.dims.length && !x.fixes.length && !x.memos.length && !x.mk) return '';")
R("${x.memos.map(m => `<div class=\"sx-dims\">固定說明：${esc(m)}</div>`).join('')}</div>`;",
  "${x.memos.map(m => `<div class=\"sx-dims\">固定說明：${esc(m)}</div>`).join('')}${x.mk ? `<div class=\"sx-dims\">墨線 ${x.mk} 條</div>` : ''}</div>`;")
R("x.memos.map(m => `<br><b>固定說明：</b>${esc(m)}`).join('');\n}",
  "x.memos.map(m => `<br><b>固定說明：</b>${esc(m)}`).join('') + (x.mk ? `<br><b>墨線</b> ${x.mk} 條` : '');\n}")
# 步驟計數、刪步驟視窗
R("return { w: n(item.assemblyItems), l: n(item.extraLayers), f: n(item.fasteners), nt: n(item.notes), d: n(item.dims) };",
  "return { w: n(item.assemblyItems), l: n(item.extraLayers), f: n(item.fasteners), nt: n(item.notes), d: n(item.dims), mk: typeof mkStepN === 'function' ? mkStepN(item, sid) : 0 };")
R("if (!(c.w + c.l + c.f + c.nt + c.d)) return _dss109(subId);", "if (!(c.w + c.l + c.f + c.nt + c.d + (c.mk || 0))) return _dss109(subId);")
R("c.d ? `${c.d} 條尺寸` : ''].filter(Boolean).join('、');", "c.d ? `${c.d} 條尺寸` : '', c.mk ? `墨線 ${c.mk} 條` : ''].filter(Boolean).join('、');")
# 流程卡片：階段摘要、單一步驟（步驟裡只有墨線就不算「尚未放置物件」）
R("if (f) chips.push(`+固定點 ${f}`);\n      defs.push({ key: phaseNodeKey(p)",
  "if (f) chips.push(`+固定點 ${f}`); { const mk = typeof mkStepN === 'function' ? mkStepN(item, idSet) : 0; if (mk) chips.push(`+墨線 ${mk} 條`); }\n      defs.push({ key: phaseNodeKey(p)")
R("if (f) chips.push(`+固定點 ${f}`); if (!chips.length) chips.push('尚未放置物件');",
  "if (f) chips.push(`+固定點 ${f}`); { const mk = typeof mkStepN === 'function' ? mkStepN(item, s.id) : 0; if (mk) chips.push(`+墨線 ${mk} 條`); } if (!chips.length) chips.push('尚未放置物件');")
# 工料總表 CSV：施工步驟的備註欄
R("return [d, m.length ? `要裝的料：${m.join('、')}` : ''].filter(Boolean).join('；'); };",
  "const mk = typeof mkStepN === 'function' ? mkStepN(item, s.id) : 0; return [d, m.length ? `要裝的料：${m.join('、')}` : '', mk ? `墨線 ${mk} 條` : ''].filter(Boolean).join('；'); };")

JS = r'''
/* ── 119H. 墨線第二批：只彈一段、選取工具點墨線、右鍵與面板清除、步驟與工料表條數 ── */
/* 一步（或一組步驟）裡的墨線條數；擁有者已經不在的不算（跟 119D 的「步驟是否為空」一樣） */
function mkStepN(item, sid) {
  const M = item && item.marks; if (!Array.isArray(M) || !M.length) return 0;
  const S = sid instanceof Set ? sid : new Set([sid]), K = new Set([...(item.assemblyItems || []).map(p => 'wood:' + p.instanceId), ...(item.extraLayers || []).map(l => 'layer:' + l.id), ...(item.site || []).map(x => 'site:' + x.id)]);
  return M.filter(m => m && m.own && S.has(m.stepId) && K.has(m.own.k + ':' + m.own.id)).length;
}
/* 段（dtBoxSegs 的局部段或雷射的世界段 w:1）取 u0–u1（0–1，從 a 算起）那一截；A、B（世界）一起切 */
function mkPart(seg, u0, u1) {
  const lo = Math.max(0, Math.min(1, Math.min(u0, u1))), hi = Math.max(0, Math.min(1, Math.max(u0, u1))), at = (p, q, u) => p.map((v, i) => v + (q[i] - v) * u), o = { ...seg, a: at(seg.a, seg.b, lo), b: at(seg.a, seg.b, hi) };
  if (Array.isArray(seg.A) && Array.isArray(seg.B)) { o.A = at(seg.A, seg.B, lo); o.B = at(seg.A, seg.B, hi); }
  return o;
}
/* 電腦拖曳：段長 L、按下與目前的參數 t0、t1 → 從 a 端算起的距離 [d0, d1]，吸附到 10mm（離兩端 5mm 內貼到端點）；太短回傳 null */
function mkDragRange(L, t0, t1) {
  if (!(L > 0)) return null;
  const sn = (t) => { const d = Math.max(0, Math.min(1, t)) * L; return d < 5 ? 0 : d > L - 5 ? L : Math.min(L, Math.round(d / 10) * 10); };
  const d0 = sn(Math.min(t0, t1)), d1 = sn(Math.max(t0, t1));
  return d1 - d0 >= 1 ? [d0, d1] : null;
}
/* 手機「只彈一段」：從起算端 off、長度 len，夾在 0–L 之間（取整到 1mm；長度最多到另一端） */
function mkPartFix(L, off, len) {
  const T = Math.max(0, L), o = Math.max(0, Math.min(T, Math.round(Number(off) || 0))), r = T - o, n = Math.round(Number(len) || 0);
  return { off: o, len: Math.max(0, n > r ? r : n) };
}
/* off、len（rev＝從 b 端起算）→ 參數 [u0, u1]；太短回傳 null */
function mkPartU(L, off, len, rev) {
  if (!(L > 0)) return null;
  const d0 = Math.max(0, Math.min(L, off)), d1 = Math.max(d0, Math.min(L, off + len));
  if (d1 - d0 < 0.5) return null;
  return rev ? [1 - d1 / L, 1 - d0 / L] : [d0 / L, d1 / L];
}
/* 起算端：畫面上偏橫的線從左邊那端、偏直的線從下面那端；回傳 true＝b 端 */
function mkStartRev(sa, sb) {
  const dx = sb[0] - sa[0], dy = sb[1] - sa[1];
  return Math.abs(dx) >= Math.abs(dy) ? dx < 0 : dy > 0;
}
function mkSegLen(c) { return Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]); }
/* 清除一批墨線：可復原，toast「已清除 N 條墨線」＋復原 */
function mkClear(ids) {
  const item = getCurrentItem(), S = new Set(ids || []); if (!item || !Array.isArray(item.marks)) return 0;
  const n = item.marks.filter(m => S.has(m.id)).length; if (!n) return 0;
  pushUndoSnapshot('清除墨線'); item.marks = item.marks.filter(m => !S.has(m.id));
  DT.hov = null; DT.cand = null; dtHiShow(null); clearTip();
  saveLibraryToStorage(); renderAll(false); showToast(`已清除 ${n} 條墨線`); mkUndoBtn(); try { tbSync(); } catch {}
  return n;
}
function mkClearDt(id) { const it = getCurrentItem(); return mkClear(((it && it.marks) || []).filter(m => m && m.dt === id).map(m => m.id)); }
function mkClearOwn(refs) { const it = getCurrentItem(), K = new Set((refs || []).map(r => r.kind + ':' + r.id)); return mkClear(((it && it.marks) || []).filter(m => m && m.own && K.has(m.own.k + ':' + m.own.id)).map(m => m.id)); }
/* ---------- 電腦：按住拖曳只彈一段 ---------- */
function mkRayT(e, c) {
  const rect = editRenderer.domElement.getBoundingClientRect();
  dtRc.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), editCamera);
  const o = dtRc.ray.origin, d = dtRc.ray.direction; return dtRaySeg([o.x, o.y, o.z], [d.x, d.y, d.z], c.A, c.B);
}
function mkDragDown(e) {
  if (!DT.on || DT.sub !== 'idle' || DT.cand || DT.drag || e.button !== 0 || e.pointerType === 'touch' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.target !== editRenderer.domElement) return false;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3) return false;
  /* 119K：開始拖曳要按在線的 4px 內（點一下照舊 8px），線旁邊按住拖還是轉視角 */
  editScene.updateMatrixWorld(true); const c = dtPick(e, MK_DRAG_TOL); if (!c || c.k !== 'seg') return false;
  DT.drag = { c, x: e.clientX, y: e.clientY, t0: mkRayT(e, c), r: null, pid: e.pointerId }; DT.hov = null; DT.hsig = ''; editOrbit.enabled = false; return true;
}
var MK_DRAG_TOL = 4;
function mkDragEnd() { if (!DT.drag) return; DT.drag = null; editOrbit.enabled = true; dtHiShow(null); clearTip(); }
/* 119K：第一次拖超過 5px 時看方向——大致沿著線（夾角 45° 以內）才是「只彈一段」；橫著拖＝想轉視角 */
function mkDragAlong(g, e) {
  const rect = editRenderer.domElement.getBoundingClientRect(), L = mkSegLen(g.c); if (!(L > 0)) return false;
  const t = Math.max(0, Math.min(1, g.t0)), dt = Math.min(1, 20 / L), ta = t + dt <= 1 ? t : t - dt, at = (w) => g.c.A.map((x, i) => x + (g.c.B[i] - x) * w);
  const pr = (P) => { const q = new THREE.Vector3(P[0], P[1], P[2]).project(editCamera); return [(q.x + 1) / 2 * rect.width, (1 - q.y) / 2 * rect.height, q.z]; }, a = pr(at(ta)), b = pr(at(ta + dt));
  if (!(a[2] < 1 && b[2] < 1)) return false;
  const lx = b[0] - a[0], ly = b[1] - a[1], mx = e.clientX - g.x, my = e.clientY - g.y, ll = Math.hypot(lx, ly), ml = Math.hypot(mx, my);
  if (!(ll > 1e-3) || !(ml > 0)) return false;
  return Math.abs(lx * mx + ly * my) / (ll * ml) >= Math.SQRT1_2;
}
/* 放棄「只彈一段」，這次手勢改成轉視角（OrbitControls 按下時被停用了，這裡從目前位置接手） */
function mkDragOrbit(e) {
  const g = DT.drag; mkDragEnd();
  try { if (typeof editOrbit._onPointerDown === 'function') editOrbit._onPointerDown({ pointerId: e.pointerId != null ? e.pointerId : g && g.pid, pointerType: e.pointerType || 'mouse', button: 0, buttons: 1, clientX: e.clientX, clientY: e.clientY, pageX: e.pageX != null ? e.pageX : e.clientX, pageY: e.pageY != null ? e.pageY : e.clientY, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, preventDefault() {} }); } catch (err) { console.warn(err); }
}
function mkDragMove(e) {
  const g = DT.drag; if (!g) return false;
  if (!e.buttons || !DT.on || DT.sub !== 'idle') { mkDragEnd(); return false; }
  if (Math.hypot(e.clientX - g.x, e.clientY - g.y) <= 5) { if (g.r !== 0) { g.r = 0; dtHiShow(g.c); clearTip(); } return true; }
  if (!g.dir) { if (!mkDragAlong(g, e)) { mkDragOrbit(e); return false; } g.dir = 1; }
  const L = mkSegLen(g.c), r = mkDragRange(L, g.t0, mkRayT(e, g.c)); g.r = r;
  if (!r) { dtHiShow(null); objTip.innerHTML = '<strong>拖長一點</strong><span>放開不會彈線</span>'; placeTip(e); return true; }
  const at = (w) => g.c.A.map((x, i) => x + (g.c.B[i] - x) * w);
  dtHiShow({ s: g.c.s, f: g.c.f, A: at(r[0] / L), B: at(r[1] / L) });
  objTip.innerHTML = `<strong>只彈這一段：長 ${Math.round(r[1] - r[0])}mm</strong><span>放開就彈線；拖回原處＝整段</span>`; placeTip(e); editCanvasWrap.classList.remove('over-obj');
  return true;
}
/* 放開：移動超過 5px＝只彈拖過的那一段；5px 以內交給原本的點一下（整段） */
function mkDragUp(e) {
  const g = DT.drag; if (!g) return false;
  mkDragEnd();
  if (!DT.on || DT.sub !== 'idle') return false;
  if (Math.hypot(e.clientX - g.x, e.clientY - g.y) <= 5) return false;
  if (!g.dir && !mkDragAlong(g, e)) return false;
  const L = mkSegLen(g.c), r = mkDragRange(L, g.t0, mkRayT(e, g.c));
  if (!r) { showToast('拖得太短，沒有彈線', 'warning'); return true; }
  mkSnap({ ...g.c, seg: mkPart(g.c.seg, r[0] / L, r[1] / L) });
  return true;
}
window.addEventListener('pointerdown', (e) => { mkDragDown(e); }, true);
window.addEventListener('pointermove', (e) => { if (DT.drag) mkDragMove(e); }, true);
window.addEventListener('pointerup', (e) => { if (DT.drag) mkDragUp(e); }, true);
window.addEventListener('pointercancel', () => { if (DT.drag) mkDragEnd(); }, true);
{ const _mh = mkHover; mkHover = function (e) { if (DT.drag) return; return _mh(e); }; }
/* 119K：拖曳中按 Esc＝只取消這次拖曳（工具不關）；工具被關掉、換步驟、重設時，拖曳一起結束（放開不會再彈線） */
{ const _es = dtEsc; dtEsc = function (...a) { if (DT.drag) { mkDragEnd(); return; } return _es.apply(this, a); }; }
{ const _rs = dtReset; dtReset = function (...a) { if (DT.drag) mkDragEnd(); return _rs.apply(this, a); }; }
/* ---------- 手機：只彈一段（從起算端［±］到［長度］mm） ---------- */
function mkPartShow(v) {
  const c = v.c, p = v.part, u = mkPartU(mkSegLen(c), p.off, p.len, p.rev), at = (w) => c.A.map((x, i) => x + (c.B[i] - x) * w);
  dtHiShow(u ? { s: c.s, f: c.f, A: at(u[0]), B: at(u[1]) } : null);
  const S = p.rev ? c.B : c.A, dot = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false }));
  dot.renderOrder = 21; dot.position.set(S[0], S[1], S[2]); dtHiG.add(dtNoPick(dot));
}
function mkPartTb(v) {
  const c = v.c, p = v.part, L = mkSegLen(c), fn = dtFaceName(c.s, c.f), mm = (h) => h.replace(/<\/div>$/, '<span class="tb-u">mm</span></div>');
  return { sig: `mk|p|${c.s.k}|${c.s.id}|${c.f}|${[...c.A, ...c.B].map(Math.round).join()}`, ok: p.len >= 1, vals: { dtpo: r10(p.off), dtpl: r10(p.len) }, msg: `只彈一段：『${c.s.name || '物件'}』${fn}，全長 ${Math.round(L)}mm，從亮點那一端起算`,
    html: `<div class="tb-msg" data-tbm></div>${mm(tbNum('dtpo', '從起算端'))}${mm(tbNum('dtpl', '長度'))}<div class="tb-seg"><button type="button" data-tb="dtprev">換另一端起算</button><button type="button" data-tb="dtpall">改回整段</button></div><div class="tb-foot"><button type="button" data-tb="dtcx">取消</button><button type="button" class="pri" data-tb="dtpok">彈這一段</button></div>` };
}
{ const _mt = mkTb; mkTb = function () {
  const v = DT.cand; if (!v || v.k !== 'seg') return _mt();
  if (v.part) return mkPartTb(v);
  const r = _mt(); return { ...r, sig: r.sig + '|p0', html: r.html.replace('<button type="button" class="pri" data-tb="dtsnap">', '<button type="button" data-tb="dtpart">只彈一段</button><button type="button" class="pri" data-tb="dtsnap">') }; }; }
function mkPartAct(a) {
  const v = DT.cand; if (!DT.on || !v || v.k !== 'seg') return false;
  if (a === 'dtpart') {
    const pr = (P) => { const q = new THREE.Vector3(P[0], P[1], P[2]).project(editCamera); return [q.x, -q.y]; };
    v.part = { off: 0, len: r10(mkSegLen(v.c)), rev: mkStartRev(pr(v.c.A), pr(v.c.B)) };
  } else if (a === 'dtprev' && v.part) v.part.rev = !v.part.rev;
  else if (a === 'dtpall' && v.part) { v.part = null; dtHiShow(v.c); try { tbSync(); } catch {} return true; }
  else if (a === 'dtpok' && v.part) {
    const L = mkSegLen(v.c), u = mkPartU(L, v.part.off, v.part.len, v.part.rev);
    if (!u) { showToast('長度太短，請加長一點', 'warning'); return true; }
    mkSnap({ ...v.c, seg: mkPart(v.c.seg, u[0], u[1]) }); mkCandSet(null); return true;
  } else return false;
  mkPartShow(v); try { tbSync(); } catch {} return true;
}
{ const _g = dtTbGet; dtTbGet = function (k) { const v = DT.cand; if ((k === 'dtpo' || k === 'dtpl') && v && v.part) return k === 'dtpo' ? v.part.off : v.part.len; return _g(k); }; }
{ const _v = dtTbVal; dtTbVal = function (k, val) {
  const v = DT.cand; if (!((k === 'dtpo' || k === 'dtpl') && v && v.part)) return _v(k, val);
  if (!Number.isFinite(val)) return;
  const L = mkSegLen(v.c), q = mkPartFix(L, k === 'dtpo' ? val : v.part.off, k === 'dtpl' ? val : v.part.len); v.part.off = q.off; v.part.len = q.len;
  mkPartShow(v); try { tbSync(); } catch {} }; }
tbar.addEventListener('click', (e) => { if (!DT.on) return; const b = e.target.closest('[data-tb]'); if (!b || b.disabled || !/^dtp(art|rev|all|ok)$/.test(b.dataset.tb)) return; e.stopPropagation(); e.preventDefault(); mkPartAct(b.dataset.tb); }, true);
/* ---------- 選取工具下點墨線：開同一個小選單 ---------- */
function mkSelPickOk(e) {
  if (!e || e.button > 0 || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || DT.on) return false;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || !['translate', 'rotate'].includes(appState.assemblyTool) || ghost || relMode || appState.splitMode || multiOn) return false;
  const it = getCurrentItem(); if (!it || !Array.isArray(it.marks) || !it.marks.length || !annoOn()) return false;
  if (noteEditor.classList.contains('open')) return false;
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  if (raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.note || c.userData?.dim), true).length) return false;
  /* 119K：原本這一下會選到固定點（跟 editTap 一樣的挑法）就交回去選固定點 */
  const pk = editContentGroup.children.filter(c => { const k = c.userData?.kind; return (k === 'wood' || k === 'layer' || k === 'fastener') && !(appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId); }), hs = tolPick(e, pk, true);
  if (hs.length) { let r = hs[0].object; while (r.parent && r.parent !== editContentGroup) r = r.parent; if (r.userData?.kind === 'fastener') return false; }
  return true;
}
/* 119K：墨線所在那個面，在畫面上橫過墨線方向有多寬（px）；細料遠看時很窄 */
function mkFaceScrW(c) {
  const s = c.s, i = 'xyz'.indexOf(String(c.f)[1]); if (!s || i < 0 || !c.P) return Infinity;
  const h = s.h || s.dm.map(x => x / 2), a = mkW2L(s, c.A), b = mkW2L(s, c.B), P = mkW2L(s, c.P), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]); if (!(L > 1e-6)) return Infinity;
  const N = [0, 0, 0]; N[i] = 1; const u = d.map(x => x / L), S0 = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]], SL = Math.hypot(S0[0], S0[1], S0[2]); if (!(SL > 1e-9)) return Infinity;
  const S = S0.map(x => x / SL); let t0 = -Infinity, t1 = Infinity;
  for (let k = 0; k < 3; k++) { if (k === i || Math.abs(S[k]) < 1e-12) continue; let ta = (-h[k] - P[k]) / S[k], tb = (h[k] - P[k]) / S[k]; if (ta > tb) { const tt = ta; ta = tb; tb = tt; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); }
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) return Infinity; if (!(t1 > t0)) return 0;
  const rect = editRenderer.domElement.getBoundingClientRect(), pr = (q) => { const v = new THREE.Vector3(...mkL2W(s, q)).project(editCamera); return [(v.x + 1) / 2 * rect.width, (1 - v.y) / 2 * rect.height, v.z]; }, E0 = pr(P.map((v, k) => v + S[k] * t0)), E1 = pr(P.map((v, k) => v + S[k] * t1));
  if (!(E0[2] < 1 && E1[2] < 1)) return Infinity;
  return Math.hypot(E1[0] - E0[0], E1[1] - E0[1]);
}
/* 119K：要不要把這一下當作點墨線：這支料已經選起來＝照原本範圍；還沒選＝範圍不超過面在畫面上寬度的 1/5（細料遠看時，點料身照常選料） */
function mkSelMarkOk(c, tol) {
  if (!c || c.k !== 'mark') return false;
  if ((appState.selectedObjs || []).some(r => r.kind === c.s.k && r.id === c.s.id)) return true;
  return !(c.px > Math.min(tol, 0.2 * mkFaceScrW(c)));
}
{ const _et = editTap; editTap = function (e) {
  try { if (mkSelPickOk(e)) { editScene.updateMatrixWorld(true); const tol = e.pointerType === 'touch' ? 12 : 6, c = dtPick(e, tol, true); if (mkSelMarkOk(c, tol)) { mkMenu(c, e.clientX, e.clientY); return; } } } catch (err) { console.warn(err); }
  return _et(e); }; }
/* ---------- 右鍵料：清除這支料的墨線（N） ---------- */
{ const _om = objectMenuItems; objectMenuItems = function (pt) {
  const L = _om(pt);
  try { const it = getCurrentItem(), sel = (appState.selectedObjs || []).filter(x => x.kind === 'wood' || x.kind === 'layer'), K = new Set(sel.map(x => x.kind + ':' + x.id)), n = appState.editStep === 3 && it && Array.isArray(it.marks) ? it.marks.filter(m => m && m.own && K.has(m.own.k + ':' + m.own.id)).length : 0;
    if (n) { const lab = sel.length > 1 ? `清除這 ${sel.length} 件的墨線（${n}）` : `清除這${mkWhose(sel[0].kind)}的墨線（${n}）`, i = L.lastIndexOf('-'); L.splice(i >= 0 ? i : L.length, 0, { label: lab, danger: true, run: () => mkClearOwn(sel) }); } } catch (e) { console.error(e); }
  return L; }; }
/* ---------- 面板：清除這個面彈的墨線（N 條） ---------- */
datumPanel.addEventListener('click', (e) => { const b = e.target.closest('[data-dt="clrmk"]'); if (!b || b.disabled) return; mkClearDt(b.dataset.id); });
/* ---------- 步驟條：這一步有幾條墨線 ---------- */
{ const _sc = subChipMeta; subChipMeta = function (item, id) { const r = _sc(item, id), n = mkStepN(item, id); if (!n) return r; const t = `墨線 ${n} 條`; return r === '還沒放料' ? t : `${r} · ${t}`; }; }
/* ── 119H end ── */
'''
R("/* ── 119D end ── */\n", "/* ── 119D end ── */\n" + JS.lstrip('\n'))
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119H ok')
