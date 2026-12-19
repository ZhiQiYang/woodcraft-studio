import io,sys
# 119C（2026-12-18）基準面／雷射水平儀＋墨線 第 3 段（A2 後半：墨線）
#  1 彈線：工具開著、待命時點交線／雷射線 → 寫成墨線（電腦直接彈＋toast 附復原；手機先亮起候選，小條［取消］［彈線］）；同一條再彈＝「這條已經彈過了」
#  2 刪墨線：點墨線開小選單（照 dimMenu）；滑鼠停在墨線上按 Delete；手機小條［刪除這條］［刪除這支料的全部］［取消］
#  3 addMarks（mkDraw）：包在 _pno69 之後的 populateNodeObjects 外層 → 編輯畫面、流程卡片、單一舞台都畫；
#    每個擁有者一個 Group（userData.mark，覆寫 updateMatrixWorld／updateWorldMatrix 跟著擁有者的 matrixWorld），子物件點不到；computeGroupBounds 排除
#  4 跟著料走：pushUndoSnapshot 最外層記擁有者姿態（mkCatch，grpNoSnap 也記）；saveLibraryToStorage 最外層存檔前
#    合併步驟搬 stepId → 步驟不見了的墨線刪掉 → mkRoomRemap → mkRebase → mkSweep → 原本的存檔；有刪掉就 toast
#  5 刪料 toast 加條數、cloneMoved 帶墨線（換 id、指到複本、複本的步驟）、合併步驟、標註開關 toast 文字
#  6 對齊：dtPick 只認畫面上看得到的墨線（步驟可見性跟 mkDraw 一樣）；滑過的提示接在 tipTick；Esc 先取消手機候選
#  規格：dp/spec.md；🔒2A 墨線存擁有者局部座標、畫的時候跟著擁有者當下的姿態走
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119C 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# ---------- 既有程式的小修改 ----------
# computeGroupBounds 排除墨線群組
R("if (!c.userData?.site && !c.userData?.guide) box.expandByObject(c);",
  "if (!c.userData?.site && !c.userData?.guide && !c.userData?.mark) box.expandByObject(c);")
# 標註開關 toast
R("'已顯示標註（固定點、備忘、尺寸）'", "'已顯示標註（固定點、備忘、尺寸、墨線）'")
# 滑過提示：工具開著時改由墨線提示接手（t105c 沙盒抽區段跑，所以用 typeof 防呆）
R("  if (relMode || bodyDrag?.on || cp || st || tl) return clearTip();\n",
  "  if (relMode || bodyDrag?.on || cp || st || tl) return clearTip();\n  if (typeof DT === 'object' && DT.on && typeof mkHover === 'function') return mkHover(e);\n")
# 119B 留的掛鉤：待命時點畫面＝彈線／點墨線
R("function dtIdleTap(e) {\n  return false;\n}", "function dtIdleTap(e) {\n  return mkIdleTap(e);\n}")
# dtPick 只認畫面上看得到的墨線（mark.stepId 在目前可見的步驟裡）
R("  if (annoOn()) (item.marks || []).forEach(m => { const s = DT.sMap.get(m.own.k + ':' + m.own.id); if (s) L.push(",
  "  const mvis = mkVisSteps(item, appState.activeSubStepId, appState.assemblyTool === 'paint' || !!appState.splitMode);\n  if (annoOn()) (item.marks || []).forEach(m => { const s = mvis && mvis.has(m.stepId) ? DT.sMap.get(m.own.k + ':' + m.own.id) : null; if (s) L.push(")
# 手機有候選（要彈的線／點到的墨線）時，管理面板先讓給小條
R("show = !!(DT.on && s3 && item && !(byTouch() && DT.sub !== 'idle'));",
  "show = !!(DT.on && s3 && item && !(byTouch() && (DT.sub !== 'idle' || DT.cand)));")
# Esc：先取消手機候選
R("function dtEsc() { if (DT.typed)", "function dtEsc() { if (DT.sub === 'idle' && DT.cand) return mkCandSet(null); if (DT.typed)")
# Delete：刪掉滑鼠下的墨線
R("  if (e.key === 'Escape') { stop(); return dtEsc(); }\n",
  "  if (e.key === 'Escape') { stop(); return dtEsc(); }\n  if (e.key === 'Delete' && DT.sub === 'idle' && DT.hov && DT.hov.k === 'mark') { stop(); return mkHovDel(); }\n")

# ---------- 主程式（接在 119B 後面，包裝層都在最外面） ----------
JS = r'''
/* ── 119C. 墨線（A2 後半）──
   item.marks：{id, stepId, own:{k,id}, f, a, b, dm, dt?}，a、b 是擁有者局部座標（🔒2A）。
   畫：mkDraw 接在 populateNodeObjects 最外層（編輯畫面、流程卡片、單一舞台都走這裡）；每個擁有者一個 Group，
       覆寫 updateMatrixWorld：matrixWorld＝擁有者的 matrixWorld（擁有者排在前面先更新），拖曳、落下動畫、爆炸圖都即時跟著。
   存檔前：合併步驟搬 stepId → 步驟不見了的刪掉 → mkRoomRemap → mkRebase（尺寸變了）→ mkSweep（擁有者不見了），都可以復原。 */
var MK = { cap: null, capId: null, quiet: 0, merge: null };
/* 這一步的畫面看得到哪些步驟（跟 populateNodeObjects 的 visibleIds 一樣）；key 不是步驟回傳 null */
function mkVisSteps(item, key, showAll) {
  const S = (item && item.assemblySteps) || [], i = S.findIndex(x => x.id === key);
  if (i < 0) return null;
  return new Set(S.slice(0, showAll ? S.length : i + 1).map(x => x.id));
}
/* 新墨線放在哪一步：目前這一步；擁有者在更後面的步驟就跟擁有者 */
function mkStepOf(item, own, act) {
  const S = item.assemblySteps || [], ai = S.findIndex(x => x.id === act), d = own.k === 'wood' ? (item.assemblyItems || []).find(p => p.instanceId === own.id) : own.k === 'layer' ? (item.extraLayers || []).find(l => l.id === own.id) : null, oi = d ? S.findIndex(x => x.id === d.stepId) : -1;
  return oi > ai ? d.stepId : ai >= 0 ? act : (S[0] || {}).id;
}
/* 一條墨線在擁有者局部座標裡的畫法：法向軸一律設到目前的面上（h＝目前半邊長）；tri＝寬 wid 的細帶（墊高 lift），la、lb＝線（墊高 liftL） */
function mkGeom(m, h, wid, lift, liftL) {
  const i = 'xyz'.indexOf(m.f[1]), g = m.f[0] === '-' ? -1 : 1, a = [...m.a], b = [...m.b];
  a[i] = b[i] = g * h[i];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]);
  if (!(L > 1e-6)) return null;
  const N = [0, 0, 0]; N[i] = g;
  const u = d.map(x => x / L), S = [N[1] * u[2] - N[2] * u[1], N[2] * u[0] - N[0] * u[2], N[0] * u[1] - N[1] * u[0]].map(x => x * wid / 2), up = (p, t) => p.map((v, k) => v + N[k] * t);
  const A = up(a, lift), B = up(b, lift), a0 = A.map((v, k) => v - S[k]), a1 = A.map((v, k) => v + S[k]), b0 = B.map((v, k) => v - S[k]), b1 = B.map((v, k) => v + S[k]);
  return { a, b, tri: [...a0, ...a1, ...b1, ...a0, ...b1, ...b0], la: up(a, liftL), lb: up(b, liftL) };
}
function mkWhose(k) {
  return k === 'wood' ? '支料' : k === 'layer' ? '片板' : '個物件';
}
/* 存檔前要跳的提示；沒有就回傳 '' */
function mkFixMsg(r) {
  if (!r) return '';
  const L = [];
  if (r.room) L.push(`房間重建，牆上的 ${r.room} 條墨線已移到新牆${r.roomGone ? `；${r.roomGone} 條不在新牆上，已移除（可復原）` : ''}`);
  else if (r.roomGone) L.push(`房間重建，牆上的 ${r.roomGone} 條墨線不在新牆上，已移除（可復原）`);
  if (r.cut) L.push(`料變短，有 ${r.cut} 條墨線已不在料上，已移除（可復原）`);
  return L.join('；');
}
/* addMarks：把看得到的墨線畫進 g（擁有者真的畫在 g 裡、標註開著、mark.stepId 在可見步驟內） */
function mkDraw(g, item, key, opts) {
  const o = opts || {}, M = item && item.marks;
  if (!g || !Array.isArray(M) || !M.length || !annoOn()) return 0;
  const vis = mkVisSteps(item, key, !!o.showAll); if (!vis) return 0;
  const cur = (id) => o.curIds ? o.curIds.has(id) : id === key, own = new Map(), by = new Map();
  g.children.forEach(c => { const u = c.userData || {}; if (u.kind === 'wood' || u.kind === 'layer') own.set(u.kind + ':' + u.id, c); else if (u.site) own.set('site:' + u.site, c); });
  M.forEach(m => { if (!vis.has(m.stepId)) return; const k = m.own.k + ':' + m.own.id; if (!own.has(k)) return; (by.get(k) || by.set(k, []).get(k)).push(m); });
  if (!by.size) return 0;
  const clip = g !== editContentGroup && viewFx.cut > 0 ? cutPlane(item) : null, cp = clip ? { clippingPlanes: [clip] } : {};
  let n = 0;
  by.forEach((L, k) => {
    const ob = own.get(k), s = mkOwner(item, L[0].own); if (!s) return;
    const grp = new THREE.Group(); grp.userData = { mark: 1 };
    [false, true].forEach(dim => {
      const Ls = L.filter(m => !!(o.dimPrev && !cur(m.stepId)) === dim); if (!Ls.length) return;
      const col = dim ? 0x9a9ea8 : 0x111827, op = dim ? 0.45 : 1, tri = [];
      Ls.forEach(m => {
        const G = mkGeom(m, s.h, 3, 0.15, 0.3); if (!G) return; tri.push(...G.tri);
        const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(G.la[0], G.la[1], G.la[2]), new THREE.Vector3(G.lb[0], G.lb[1], G.lb[2])]), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, ...cp }));
        ln.renderOrder = 7; ln.userData = { markId: m.id }; grp.add(ln); n++;
      });
      if (tri.length) { const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); const bm = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...cp })); bm.renderOrder = 7; grp.add(bm); }
    });
    grp.traverse(x => { x.raycast = () => {}; x.frustumCulled = false; });
    /* 跟著擁有者走：three 每格先更新排在前面的擁有者，再輪到這個 Group */
    grp.updateMatrixWorld = function () { this.matrixWorld.copy(ob.matrixWorld); this.matrixWorldNeedsUpdate = false; for (const c of this.children) c.updateMatrixWorld(true); };
    grp.updateWorldMatrix = function (up, down) { ob.updateWorldMatrix(!!up, false); this.matrixWorld.copy(ob.matrixWorld); if (down) for (const c of this.children) c.updateWorldMatrix(false, true); };
    g.add(grp);
  });
  return n;
}
{ const _pn = populateNodeObjects; populateNodeObjects = function (g, item, key, opts = {}) { const r = _pn(g, item, key, opts); try { if (typeof key === 'string' && !key.startsWith('cut')) mkDraw(g, item, key, opts); } catch (e) { console.warn(e); } return r; }; }
/* ---------- 彈線、刪除 ---------- */
function mkUndoBtn() {
  if (byTouch()) return; const b = document.getElementById('toast-undo'), el = document.getElementById('toast'); if (!b || !el) return;
  b.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 6000);
}
/* c＝dtPick 的結果（k:'seg'）；寫入一條墨線，回傳 true／false */
function mkSnap(c) {
  const item = getCurrentItem(); if (!item || !c || !c.seg) return false;
  const m = mkFromSeg(c.seg, item.marks), s = c.s;
  if (m.dup) { showToast('這條已經彈過了', 'warning'); return false; }
  if ((item.marks || []).length >= 3000) { showToast('墨線最多 3000 條', 'warning'); return false; }
  const { dup, ...rest } = m, fn = dtFaceName(s, m.f);
  pushUndoSnapshot('彈墨線');
  if (!Array.isArray(item.marks)) item.marks = [];
  item.marks.push({ id: uid('mk'), stepId: mkStepOf(item, m.own, appState.activeSubStepId), ...rest, ...(typeof c.seg.dt === 'string' ? { dt: c.seg.dt } : {}) });
  DT.cand = null; DT.hov = null; dtHiShow(null);
  saveLibraryToStorage(); renderAll(false);
  showToast(`已在『${s.name || '物件'}』${fn}彈線，料移動時墨線會跟著走`); mkUndoBtn();
  return true;
}
function mkDel(ids) {
  const item = getCurrentItem(), S = new Set(ids || []); if (!item || !Array.isArray(item.marks)) return 0;
  const n = item.marks.filter(m => S.has(m.id)).length; if (!n) return 0;
  pushUndoSnapshot('刪除墨線'); item.marks = item.marks.filter(m => !S.has(m.id));
  DT.hov = null; DT.cand = null; dtHiShow(null); clearTip();
  saveLibraryToStorage(); renderAll(false); showToast(n > 1 ? `已刪除 ${n} 條墨線` : '已刪除墨線'); try { tbSync(); } catch {}
  return n;
}
function mkSameOwner(item, m) {
  return ((item && item.marks) || []).filter(q => q.own.k === m.own.k && q.own.id === m.own.id);
}
/* 點墨線的小選單（寫法照 dimMenu） */
function mkMenu(c, x, y) {
  const item = getCurrentItem(), m = c && c.mark; if (!item || !m) return;
  const all = mkSameOwner(item, m);
  showCtxMenu(x, y, [{ label: '刪除這條墨線', danger: true, run: () => mkDel([m.id]) }, all.length > 1 ? { label: `刪除這${mkWhose(m.own.k)}上全部墨線（${all.length}）`, danger: true, run: () => mkDel(all.map(q => q.id)) } : null], `『${c.s.name || '物件'}』${dtFaceName(c.s, m.f)}的墨線`);
}
function mkHovDel() {
  const h = DT.hov; if (!DT.on || DT.sub !== 'idle' || !h || h.k !== 'mark') return false;
  return mkDel([h.mark.id]) > 0;
}
/* 滑過：那一段亮起來，游標旁提示（由 tipTick 呼叫，已經是 rAF 節流） */
function mkTipHtml(c) {
  const nm = esc(c.s.name || '物件'), fn = dtFaceName(c.s, c.f);
  if (c.k === 'mark') return `<strong>墨線：${nm}・${fn}</strong><span>點一下可以刪除；按 Delete 直接刪掉</span>`;
  return `<strong>點一下彈線：${nm}・${fn}・長 ${Math.round(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]))}mm</strong>`;
}
function mkHover(e) {
  if (DT.sub !== 'idle' || e.buttons || e.pointerType === 'touch' || DT.cand) { if (DT.hov) { DT.hov = null; dtHiShow(DT.cand ? DT.cand.c : null); } return clearTip(); }
  const c = dtPick(e), sig = c ? [c.k, c.s.k, c.s.id, c.f, ...c.A, ...c.B].join() : '';
  if (sig !== DT.hsig || !!c !== !!dtHiG.children.length) { DT.hsig = sig; dtHiShow(c); }
  DT.hov = c;
  if (!c) return clearTip();
  objTip.innerHTML = mkTipHtml(c); placeTip(e); editCanvasWrap.classList.remove('over-obj');
}
editRenderer.domElement.addEventListener('pointerleave', () => { if (DT.hov) { DT.hov = null; DT.hsig = ''; dtHiShow(DT.cand ? DT.cand.c : null); } });
/* 手機候選：{k:'seg'|'mark', c}；null＝清掉 */
function mkCandSet(v) {
  DT.cand = v || null; dtHiShow(v ? v.c : null); dtPanel(); try { tbSync(); } catch {} modeSync();
}
/* 待命時點畫面（119B 的 dtIdleTap 掛鉤）：電腦直接彈線／開刪除選單；手機先亮起候選，小條確定 */
function mkIdleTap(e) {
  const touch = e.pointerType === 'touch', c = dtPick(e);
  if (!touch) {
    DT.hov = null; DT.hsig = ''; dtHiShow(null); clearTip();
    if (!c) return false;
    if (c.k === 'mark') { mkMenu(c, e.clientX, e.clientY); return true; }
    mkSnap(c); return true;
  }
  mkCandSet(c ? { k: c.k, c } : null); return true;
}
function mkTb() {
  const v = DT.cand, c = v.c, nm = esc(c.s.name || '物件'), fn = dtFaceName(c.s, c.f);
  if (v.k === 'mark') {
    const m = c.mark, n = mkSameOwner(getCurrentItem(), m).length;
    return { sig: `mk|m|${m.id}|${n}`, ok: true, vals: {}, msg: '', html: `<div class="tb-msg">『${nm}』${fn}的墨線</div><div class="tb-foot"><button type="button" data-tb="dtmd1">刪除這條</button>${n > 1 ? `<button type="button" data-tb="dtmdall">刪除這${mkWhose(m.own.k)}的全部</button>` : ''}<button type="button" data-tb="dtcx">取消</button></div>` };
  }
  const L = Math.round(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]));
  return { sig: `mk|s|${c.s.k}|${c.s.id}|${c.f}|${[...c.A, ...c.B].map(Math.round).join()}`, ok: true, vals: {}, msg: '', html: `<div class="tb-msg">在『${nm}』${fn}彈線（長 ${L}mm）</div><div class="tb-foot"><button type="button" data-tb="dtcx">取消</button><button type="button" class="pri" data-tb="dtsnap">彈線</button></div>` };
}
function mkTbAct(a) {
  const v = DT.cand; if (!v) return false;
  if (a === 'dtcx') { mkCandSet(null); return true; }
  if (a === 'dtsnap' && v.k === 'seg') { mkSnap(v.c); mkCandSet(null); return true; }
  if (a === 'dtmd1' && v.k === 'mark') { mkDel([v.c.mark.id]); mkCandSet(null); return true; }
  if (a === 'dtmdall' && v.k === 'mark') { mkDel(mkSameOwner(getCurrentItem(), v.c.mark).map(q => q.id)); mkCandSet(null); return true; }
  return false;
}
{ const _dtb = dtTb; dtTb = function () { if (DT.on && DT.sub === 'idle' && DT.cand) return mkTb(); return _dtb(); }; }
tbar.addEventListener('click', (e) => { if (!DT.on) return; const b = e.target.closest('[data-tb]'); if (!b || b.disabled || !/^dt(cx|snap|md1|mdall)$/.test(b.dataset.tb)) return; e.stopPropagation(); e.preventDefault(); mkTbAct(b.dataset.tb); }, true);
/* ---------- 跟著料走、改尺寸、刪除、複製、步驟 ---------- */
/* 存檔前整理目前的工項；回傳 {room, roomGone, cut, swept, step} 或 null */
function mkSaveFix() {
  const it = getCurrentItem(); if (!it || !Array.isArray(it.marks) || !it.marks.length) return null;
  if (MK.merge) mkStepMove(it, [MK.merge.from], MK.merge.to);
  const sid = new Set((it.assemblySteps || []).map(x => x.id)), lost = [...new Set(it.marks.filter(m => !sid.has(m.stepId)).map(m => m.stepId))], step = lost.length ? mkStepDel(it, lost) : 0;
  return { ...mkFix(it, MK.capId === it.id ? MK.cap : null), step };
}
function mkFixToast(r) {
  const w = mkFixMsg(r); if (!w || MK.quiet) return;
  showToast(w, 'warning');
  queueMicrotask(() => { try { const m = document.getElementById('toast-msg'), t = m ? String(m.textContent || '') : ''; if (t && !t.includes(w)) showToast(t + '；' + w, 'warning'); } catch {} });
}
function mkRecap() { try { const it = getCurrentItem(); MK.cap = mkCatch(it); MK.capId = it ? it.id : null; } catch (e) { MK.cap = null; } }
{ const _p = pushUndoSnapshot; pushUndoSnapshot = function (...a) { const v = _p.apply(this, a); mkRecap(); return v; };
  const _s = saveLibraryToStorage; saveLibraryToStorage = function (...a) { let r = null; try { r = mkSaveFix(); } catch (e) { console.error(e); } const v = _s.apply(this, a); mkRecap(); if (r) mkFixToast(r); return v; };
  const _u = performUndo; performUndo = function (...a) { MK.cap = null; return _u.apply(this, a); }; const _r = performRedo; performRedo = function (...a) { MK.cap = null; return _r.apply(this, a); }; }
/* 刪料：實際刪墨線由存檔前的 mkSweep 做；這裡只在原本的 toast 後面加條數 */
{ const _ds = deleteSelectedObjects; deleteSelectedObjects = function (...a) {
  const it = getCurrentItem(), k = (appState.selectedObjs || []).length, n0 = it && Array.isArray(it.marks) ? it.marks.length : 0;
  if (!it || !n0 || !k) return _ds.apply(this, a);
  const _t = showToast; let last = null, v; showToast = function (m, l) { last = [m, l]; };
  MK.quiet = 1; try { v = _ds.apply(this, a); } finally { showToast = _t; MK.quiet = 0; }
  const n = getCurrentItem() === it ? n0 - (Array.isArray(it.marks) ? it.marks.length : 0) : 0;
  if (last) showToast(n > 0 ? `${last[0]}，連同上面的 ${n} 條墨線` : last[0], last[1]); else if (n > 0) showToast(`已移除 ${k} 件，連同上面的 ${n} 條墨線`);
  return v; }; }
/* 複製：墨線跟著複製，換新 id，own 指到複本，stepId＝複本所在的步驟 */
{ const _cm = cloneMoved; cloneMoved = function (item, rows, ...a) {
  const out = _cm(item, rows, ...a);
  try { if (item && Array.isArray(item.marks) && item.marks.length && Array.isArray(rows) && Array.isArray(out)) { const P = []; rows.forEach((x, i) => { const o = out[i]; if (!x || !x.r || !o || x.r.kind === 'fastener' || o.kind !== x.r.kind) return; const d = getObjectData(item, o); P.push([{ k: x.r.kind, id: x.r.id }, { k: o.kind, id: o.id }, d && d.stepId]); }); if (P.length) mkCopy(item, P); } } catch (e) { console.warn(e); }
  return out; }; }
/* 合併步驟：墨線的 stepId 改成合併後的步驟（刪步驟則由存檔前「步驟不見了」一起刪） */
{ const _md = subMergeDel109; subMergeDel109 = function (fromId, toId, ...a) { MK.merge = { from: fromId, to: toId }; try { return _md.call(this, fromId, toId, ...a); } finally { MK.merge = null; } }; }
/* ── 119C end ── */
'''
R("/* ── 119B end ── */\n", "/* ── 119B end ── */\n" + JS.lstrip('\n'))
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119C ok')
