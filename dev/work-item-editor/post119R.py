# 119R：尺寸工具加「量高度」（2026-12-19 使用者：量樑底高度時只量到兩點斜距，「目前沒有功能可以讓我很方便量高度的嗎?」→「好，加量高度」）
#  原因：尺寸工具只有兩面平行才量垂直間距；從上往下看點不到樑的底面，點到的是樑側面（直立）→ 跟地板不平行 → 變成兩點斜距。
#  做法：尺寸工具分「兩點距離／量高度」（標語上的切換鈕，或 Tab）。量高度：游標停在任何表面即時顯示「離地 N mm」，
#        靠近水平的邊（例如樑側面的下緣）會貼齊那個高度；點一下畫一條垂直到地面的標線，標「離地 N」。
#        標線記 h:1；料移動時標線維持垂直（地面端跟著上端的 X、Z）。兩行提示說法統一。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 標線數字：量高度的標「離地 N」
R("const tex = dimTexture(String(Math.round(dimLen(d))), dim)", "const tex = dimTexture((d.h ? '離地 ' : '') + Math.round(dimLen(d)), dim)")
# 匯入檢查保留 h
R("a: [...d.a], b: [...d.b] }))", "a: [...d.a], b: [...d.b], ...(d.h === 1 ? { h: 1 } : {}) }))")
# 料移動帶著標線端點走之後：量高度的標線維持垂直
R("(item.dims || []).forEach(d => { const o = c.D.get(d.id); if (!o) return; ['a', 'b'].forEach((k, i) => { if (!ownSame(o[i], d[k])) return;", "(item.dims || []).forEach(d => { const o = c.D.get(d.id); if (!o) return; ['a', 'b'].forEach((k, i) => { if (d.h === 1 && k === 'a') return; if (!ownSame(o[i], d[k])) return;")
R("if (m) { d[k] = m.T(o[i]); n++; } }); });", "if (m) { d[k] = m.T(o[i]); n++; } }); if (d.h === 1) d.a = [d.b[0], 0, d.b[2]]; });")
# 刪料：高度標線只看上端
R("item.dims.filter(d => !lost(d.a) && !lost(d.b))", "item.dims.filter(d => (d.h === 1 || !lost(d.a)) && !lost(d.b))")
# 步驟卡片、列印、刪除選單：寫「離地」
R("const dims = (item.dims || []).filter(d => d.stepId === s.id).map(d => Math.round(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1], d.a[2] - d.b[2])));", "const dims = (item.dims || []).filter(d => d.stepId === s.id).map(d => (d.h === 1 ? '離地 ' : '') + Math.round(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1], d.a[2] - d.b[2])));")
R("], `尺寸 ${Math.round(dimLen(d))} mm`);", "], `${d.h === 1 ? '離地' : '尺寸'} ${Math.round(dimLen(d))} mm`);")
# 左下工具標籤、提示列、工具列說明、快捷鍵表：說法一致
R("if (t === 'dim') return ['tool', '尺寸', '點兩個點量距離'];", "if (t === 'dim') return ['tool', '尺寸', dimMode === 'h' ? '點一下量離地高度' : '依序點兩個面量距離'];")
R("dim: '尺寸：依序點兩個面 ｜ 兩面平行時量垂直間距 ｜ 點數字可刪除'", "dim: dimMode === 'h' ? '量高度：點一下標出離地高度 ｜ 靠近邊緣會貼齊 ｜ 點數字可刪除 ｜ Tab 換回兩點距離' : '尺寸：依序點兩個面 ｜ 兩面平行時量垂直間距 ｜ 點數字可刪除 ｜ Tab 換成量高度'")
R("'尺寸 (M)：依序點兩個面，拉出尺寸標線'", "'尺寸 (M)：依序點兩個面量距離；切到「量高度」點一下量離地高度'")
R('data-tool="dim" title="依序點兩個面，拉出尺寸標線 (M)"', 'data-tool="dim" title="依序點兩個面量距離；切到「量高度」點一下量離地高度 (M)"')
R("['M', '尺寸標註：點兩個面量間距']", "['M', '尺寸標註：點兩個面量間距（Tab 切換量高度）']")

CSS = """
#dim-banner{width:max-content;max-width:calc(100% - 24px)}
#dim-banner .dim-seg{pointer-events:auto;display:inline-flex;gap:2px;padding:2px;border-radius:99px;background:rgba(255,255,255,.16);flex:none}
#dim-banner .dim-seg button{all:unset;cursor:var(--cur-hand,pointer);padding:3px 11px;border-radius:99px;font-size:12px;font-weight:700;color:rgba(255,255,255,.78);white-space:nowrap}
#dim-banner .dim-seg button.on{background:#fff;color:var(--text)}
#dim-banner .dim-seg button:focus-visible{outline:2px solid #fff;outline-offset:1px}
"""
R("#dim-banner{background:var(--text);color:#fff}", "#dim-banner{background:var(--text);color:#fff}" + CSS)

JS = r"""
/* ── 119R 尺寸工具：量高度 ── */
var dimMode = 'two', dimHPrev = null;
function dimBannerHtml() {
  const main = dimMode === 'h' ? '點要量的地方，標出離地高度（靠近邊緣會貼齊）' : '依序點兩個面，平行的面量垂直間距｜點數字可刪除';
  return `<span class="dim-seg" role="group" aria-label="量法"><button type="button" data-dm="two" class="${dimMode === 'two' ? 'on' : ''}" aria-pressed="${dimMode === 'two'}">兩點距離</button><button type="button" data-dm="h" class="${dimMode === 'h' ? 'on' : ''}" aria-pressed="${dimMode === 'h'}">量高度</button></span><span>${main}<i class="kb-only">｜Tab 切換｜Esc 退出</i></span>`;
}
function dimHPrevClear() { if (dimHPrev) { dimHPrev.visible = false; dimHPrev.userData.k = ''; } }
function dimModeSet(m) {
  dimMode = m === 'h' ? 'h' : 'two'; dimFirst = null; dimHPrevClear(); clearTip(); dimBanner.innerHTML = dimBannerHtml();
  renderEditStepTools(); buildEditScene(false); try { modeSync(); } catch {}
}
/* 這個點可能貼齊的高度：現場物件用「含這個點的方塊」上下緣；料用它的外框上下緣 */
function dimHCands(item, hit) {
  const p = hit.point, out = [];
  if (hit.object?.userData?.site) {
    (item?.site || []).forEach(x => { if (!x || x.hide || !Array.isArray(x.size) || !Array.isArray(x.pos)) return; const lo = x.pos.map((v, k) => v - x.size[k] / 2), hi = x.pos.map((v, k) => v + x.size[k] / 2);
      if ([p.x, p.y, p.z].every((v, k) => v >= lo[k] - 1.5 && v <= hi[k] + 1.5)) out.push({ y: lo[1], lo: true, name: x.name || '' }, { y: hi[1], lo: false, name: x.name || '' }); });
  } else if (hit.object) { hit.object.updateMatrixWorld?.(); const ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; hit.object.matrixWorld.extractBasis(ax[0], ax[1], ax[2]);
    if (!ax.some(v => v.lengthSq() > 0 && Math.abs(v.clone().normalize().y) > 0.9995)) return out; /* 斜放的料：外框的上下緣不是這裡的邊，不貼齊 */
    const b = new THREE.Box3().setFromObject(hit.object), wid = hit.object.userData?.id, nm = (item?.assemblyItems || []).find(q => q.instanceId === wid)?.name || ''; if (!b.isEmpty()) out.push({ y: b.min.y, lo: true, name: nm }, { y: b.max.y, lo: false, name: nm }); }
  return out;
}
/* 純計算：p＝點到的位置、ny＝面法向的 Y、cands＝可貼齊的高度、toScr＝3D→螢幕、tol＝貼齊範圍（px）。回傳 { y, snap } */
function dimHSnap(p, ny, cands, toScr, tol) {
  if (Math.abs(ny) > 0.985) return { y: p.y, snap: ny < 0 ? '底面' : '頂面' };
  const c = toScr(p); let best = tol, y = p.y, snap = '';
  cands.forEach(k => { const s = toScr({ x: p.x, y: k.y, z: p.z }), d = Math.hypot(s[0] - c[0], s[1] - c[1]); if (d <= best) { best = d; y = k.y; snap = `貼齊${k.name ? '「' + k.name + '」' : ''}${k.lo ? '下緣' : '上緣'}`; } });
  return { y, snap };
}
function dimHPick(e, hit) {
  const item = getCurrentItem(), n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), rect = editRenderer.domElement.getBoundingClientRect();
  const toScr = (v) => { const q = new THREE.Vector3(v.x, v.y, v.z).project(editCamera); return [(q.x + 1) / 2 * rect.width, (1 - q.y) / 2 * rect.height]; };
  const r = dimHSnap(hit.point, n.y, dimHCands(item, hit), toScr, e?.pointerType === 'touch' ? 24 : 14);
  return { x: Math.round(hit.point.x * 10) / 10, y: Math.round(r.y * 10) / 10, z: Math.round(hit.point.z * 10) / 10, snap: r.snap };
}
function dimHPrevShow(q) {
  if (!dimHPrev) { /* 只建一次，掛在場景上（不跟著重建），移動游標時只改位置 */
    const g = new THREE.Group(), ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineDashedMaterial({ color: 0xe5590f, dashSize: 40, gapSize: 25, depthTest: false, transparent: true }));
    ln.renderOrder = 22; ln.frustumCulled = false; g.add(ln); const sg = new THREE.SphereGeometry(9, 12, 12), sm = new THREE.MeshBasicMaterial({ color: 0xe5590f, depthTest: false });
    for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(sg, sm); m.renderOrder = 22; g.add(m); } g.userData = { dimPrev: 1, k: '' }; g.visible = false; editScene.add(g); dimHPrev = g; }
  const g = dimHPrev, k = `${q.x},${q.y},${q.z}`; g.visible = true; if (g.userData.k === k) return; g.userData.k = k;
  const [ln, m0, m1] = g.children, pa = ln.geometry.attributes.position; pa.setXYZ(0, q.x, 0, q.z); pa.setXYZ(1, q.x, q.y, q.z); pa.needsUpdate = true; ln.geometry.computeBoundingSphere(); ln.computeLineDistances();
  m0.position.set(q.x, 0, q.z); m1.position.set(q.x, q.y, q.z);
}
function dimHHover(e) {
  if (e.buttons) { dimHPrevClear(); return clearTip(); }
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const hit = surfPick(null, true); if (!hit || !hit.face) { dimHPrevClear(); return clearTip(); }
  const q = dimHPick(e, hit); dimHPrevShow(q);
  objTip.innerHTML = `<strong class="tip-delta">離地 ${Math.round(q.y)} mm</strong>${q.snap ? `<span style="display:block;font-size:11px;opacity:.75;margin-top:2px;">${esc(q.snap)}</span>` : ''}`; placeTip(e); editCanvasWrap.classList.remove('over-obj');
}
function dimHClick(e) {
  const hit = surfPick(e, true); if (!hit || !hit.face) { showToast('請點在模型表面上', 'warning'); return true; }
  const q = dimHPick(e, hit); dimHPrevClear(); clearTip();
  if (q.y < 1) { showToast('這裡就是地面（離地 0），點要量的地方', 'warning'); return true; }
  const item = getCurrentItem(); pushUndoSnapshot('新增高度標線'); item.dims = item.dims || [];
  item.dims.push({ id: uid('dim'), stepId: appState.activeSubStepId, a: [q.x, 0, q.z], b: [q.x, q.y, q.z], h: 1 }); saveLibraryToStorage(); renderAll(false);
  showToast(`已標註離地 ${Math.round(q.y)} mm${q.snap ? '（' + q.snap + '）' : ''}`); return true;
}
{ const _dc = dimClickAt; dimClickAt = function (e) { return dimMode === 'h' ? dimHClick(e) : _dc(e); }; }
{ const _dh = dimHover; dimHover = function (e) { if (dimMode === 'h') return dimHHover(e); dimHPrevClear(); return _dh(e); }; }
{ const _st = setTool; setTool = function (t) { const was = appState.assemblyTool; dimHPrevClear(); const r = _st(t); if (t === 'dim' && was !== 'dim' && dimMode === 'h') showToast('尺寸：目前是「量高度」（標語上可換回兩點距離）'); return r; }; }
{ const _be = buildEditScene; buildEditScene = function (...a) { if (appState.assemblyTool !== 'dim' || dimMode !== 'h' || appState.editStep !== 3) dimHPrevClear(); return _be.apply(this, a); }; }
dimBanner.innerHTML = dimBannerHtml();
['pointerdown', 'pointerup', 'dblclick', 'wheel', 'contextmenu'].forEach(t => dimBanner.addEventListener(t, (e) => { if (e.target.closest?.('.dim-seg')) e.stopPropagation(); }));
dimBanner.addEventListener('click', (e) => { const b = e.target.closest?.('[data-dm]'); if (!b) return; e.stopPropagation(); if (b.dataset.dm !== dimMode) dimModeSet(b.dataset.dm); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3 || appState.assemblyTool !== 'dim') return;
  const t = e.target; if (e.isComposing || (t && t !== document.body && t !== document.documentElement && t.tagName !== 'CANVAS' && !t.closest?.('#dim-banner'))) return;
  if (keySheet.classList.contains('open')) return;
  if (modalBackdrop.classList.contains('open') || document.querySelector('dialog[open]')) return;
  e.preventDefault(); e.stopPropagation(); dimModeSet(dimMode === 'h' ? 'two' : 'h');
}, true);
editRenderer.domElement.addEventListener('pointerleave', () => { if (dimHPrev?.visible) { dimHPrevClear(); clearTip(); } });
/* ── 119R end ── */
"""
R("/* ── 119Q end ── */\n", "/* ── 119Q end ── */\n" + JS)
open(p, 'w', encoding='utf-8').write(s)
print('post119R ok')
