# 119L（2026-12-18）瀏覽器驗收修正
#  1 拖曳只彈一段：方向偏離線超過 45° 時要接手轉視角。three 0.160 的 OrbitControls 沒有 _onPointerDown
#    （只有建構子裡的區域函式 onPointerDown），所以建 editOrbit 時先記下它註冊的 pointerdown 監聽，接手時呼叫它。
#  2 Windows 真實右鍵的順序是 pointerdown→pointerup→contextmenu：pointerup 會先跑 editTap 改選取、重建場景，
#    contextmenu 用還沒更新的 matrixWorld 打射線，打不到料（只跳背景選單）。改成右鍵放開不跑 editTap
#    （選取交給右鍵選單的 ensureSelected），contextmenu 之前先更新場景矩陣。
#  3 拖曳／雷射預覽的即時重算降級：單次 >16ms 就降級太嚴（9 支料也會）。改成連續 3 次 >45ms、或單次 >150ms 才降級；
#    降級提示同一個工項只跳一次（拖曳、雷射預覽各一次）。
#  4 模數連動的橫撐拖過半個模數：模數規則照位置重排，跟隔壁那支對調（留紀錄、沒提示）。改成整個退回動作前、
#    拿掉這筆紀錄、跳模數提示。
#  5 gizmo 拖曳中按鍵（例如 3＝切到步驟 3、打 300）會切步驟、重建場景，放開後固定點被移離料。拖曳中不處理快捷鍵。
#  6 手機「只彈一段」：起算端亮點固定 12mm，畫面上看不到 → 改成畫面上約 8px（跟著縮放更新）；
#    標題「全長」與小條「彈線（長 …）」改成跟數值欄一樣取到 0.1mm（817.5 不再寫成 818）。
#  7 820px 寬時雷射位置 X/Z 數字框太窄：數字框至少 7.2em，放不下時「點畫面放」換到下一行。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 1) 建 editOrbit 時記下 OrbitControls 註冊的 pointerdown 監聽（0.160 沒有 _onPointerDown）
R("const editOrbit = new OrbitControls(editCamera, editRenderer.domElement);",
  "var EDIT_ORBIT_PD = null; const editOrbit = (() => { const el = editRenderer.domElement, own = Object.prototype.hasOwnProperty.call(el, 'addEventListener'), ad = el.addEventListener; el.addEventListener = function (t, f, o) { if (t === 'pointerdown' && !EDIT_ORBIT_PD) EDIT_ORBIT_PD = f; return ad.call(this, t, f, o); }; try { return new OrbitControls(editCamera, el); } finally { if (own) el.addEventListener = ad; else delete el.addEventListener; } })();")
R("try { if (typeof editOrbit._onPointerDown === 'function') editOrbit._onPointerDown({",
  "try { const pd = typeof editOrbit._onPointerDown === 'function' ? (x) => editOrbit._onPointerDown(x) : EDIT_ORBIT_PD; if (pd) pd({")

# 3) 降級門檻
R("if (ms > 16 && !DT.lslow) { DT.lslow = true; dtLiveSlow(); }",
  "if (!DT.lslow && dtLiveTooSlow(ms)) { DT.lslow = true; dtLiveSlow(); }")
R("showToast('料很多，拖曳時基準線先不跟著動，放開後再更新', 'info');",
  "dtSlowTell('d', '料很多，拖曳時基準線先不跟著動，放開後再更新');")
R("showToast('料很多，移動滑鼠時先不預覽雷射，點一下就放在那裡', 'info');",
  "dtSlowTell('l', '料很多，移動滑鼠時先不預覽雷射，點一下就放在那裡');")

# 5) gizmo 拖曳中不處理快捷鍵
R("if (ghost || skOn() || (typingDist() && /^[-*xX\\/=+_]$/.test(e.key))) return;",
  "if (ghost || skOn() || transformControls.dragging || (typingDist() && /^[-*xX\\/=+_]$/.test(e.key))) return;")

# 6) 手機只彈一段：亮點大小、長度取到 0.1mm
R("const S = p.rev ? c.B : c.A, dot = new THREE.Mesh(new THREE.SphereGeometry(12, 12, 12),",
  "const S = p.rev ? c.B : c.A, dot = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 12),")
R("dot.renderOrder = 21; dot.position.set(S[0], S[1], S[2]);",
  "dot.renderOrder = 21; dot.position.set(S[0], S[1], S[2]); dot.userData.mkDot = 1; dot.scale.setScalar(mkDotR(dot.position));")
R("全長 ${Math.round(L)}mm", "全長 ${r10(L)}mm")
R("const L = Math.round(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]));",
  "const L = r10(Math.hypot(c.B[0] - c.A[0], c.B[1] - c.A[1], c.B[2] - c.A[2]));")

# 7) 雷射位置數字框
R(".dt-stepnote{color:#2563eb}\n",
  ".dt-stepnote{color:#2563eb}\n/* 119L 雷射位置的數字框至少放得下「-1757.5」；放不下時「點畫面放」換到下一行 */\n#datum-panel .guide-top:has(> input[data-dt-o]),#datum-panel .guide-top:has(> input[data-dt-do]){flex-wrap:wrap}#datum-panel .guide-top > input[data-dt-o],#datum-panel .guide-top > input[data-dt-do]{flex:1 1 7.2em;min-width:7.2em}\n")

JS = r'''/* ── 119L. 瀏覽器驗收修正：轉視角接手、真實右鍵、即時重算降級門檻、模數橫撐對調、拖曳中快捷鍵、手機亮點 ── */
/* 2) 右鍵放開不跑 editTap（Windows 的 contextmenu 在 pointerup 之後；選取交給右鍵選單的 ensureSelected） */
{ const _et = editTap; editTap = function (e) { if (e && e.button === 2) return; return _et.apply(this, arguments); }; }
/* 右鍵選單打射線之前先更新場景矩陣（剛重建的 mesh 還沒算過 matrixWorld） */
window.addEventListener('contextmenu', (e) => { try { if (e.target === editRenderer.domElement) editScene.updateMatrixWorld(true); } catch (err) { console.warn(err); } }, true);
/* 3) 即時重算：連續 DT_LIVE_N 次超過 DT_LIVE_SOFT ms、或單次超過 DT_LIVE_HARD ms 才降級 */
var DT_LIVE_SOFT = 45, DT_LIVE_HARD = 150, DT_LIVE_N = 3, DT_SLOW_TOLD = new Set();
function dtLiveTooSlow(ms) { DT.lbad = ms > DT_LIVE_SOFT ? (DT.lbad || 0) + 1 : 0; return ms > DT_LIVE_HARD || DT.lbad >= DT_LIVE_N; }
/* 降級提示：同一個工項，拖曳（d）和雷射預覽（l）各只說一次 */
function dtSlowTell(k, msg) { const it = getCurrentItem(), key = (it ? it.id : '') + '|' + k; if (DT_SLOW_TOLD.has(key)) return false; DT_SLOW_TOLD.add(key); showToast(msg, 'info'); return true; }
{ const _ds = dtSync; dtSync = function (...a) { DT.lbad = 0; return _ds.apply(this, a); }; }
{ const _rs = dtReset; dtReset = function (...a) { DT.lbad = 0; return _rs.apply(this, a); }; }
{ const _dl = dtDragLive; dtDragLive = function (...a) { if (!DT.ldrag) DT.lbad = 0; return _dl.apply(this, a); }; }
transformControls.addEventListener('dragging-changed', (ev) => { if (ev.value) DT.lbad = 0; });
/* 4) 模數橫撐被重排到隔壁的位置（跟隔壁那支對調）：整個退回動作前，拿掉紀錄，跳模數提示 */
function mrSlots(it, r) { return [r.first, r.last, ...(r.mids || [])].map(id => getObjectData(it, { kind: 'wood', id })).filter(p => p && Array.isArray(p.pos)).map(p => p.pos.map(v => Math.round(v * 10) / 10).join()).sort(); }
{ const _sr = mrStuckRec; mrStuckRec = function (...a) {
  const L = _sr.apply(this, a); if (!L.length) return L;
  const it = getCurrentItem(); L.d0 = JSON.stringify(it); L.forEach(x => { const r = mrRuleOf(it, x.id); x.slots = r ? mrSlots(it, r) : null; }); return L; }; }
function mrSwapped(rec) {
  const it = getCurrentItem(); if (!it || !rec || !rec.length || !rec.d0) return [];
  return rec.filter(x => { if (x.role !== 'mid' || !x.slots) return false; const p = getObjectData(it, { kind: 'wood', id: x.id }); if (!p || !Array.isArray(p.pos) || p.pos.every((v, k) => Math.abs(v - x.pos[k]) < 0.05)) return false; const r = mrRuleOf(it, x.id); return !!r && (r.mids || []).includes(x.id) && JSON.stringify(mrSlots(it, r)) === JSON.stringify(x.slots); });
}
{ const _nm = mrNoMove; mrNoMove = function (mk, rec) {
  const sw = mrSwapped(rec), it = getCurrentItem(), i = sw.length && it ? appState.library.findIndex(x => x.id === it.id) : -1;
  if (i < 0) return _nm.apply(this, arguments);
  libDirty.add(it.id); appState.library[i] = JSON.parse(rec.d0); keepSelection(); saveLibraryToStorage();
  const it2 = getCurrentItem(), h = getHistory(it2.id); dropNoopUndo(h, it2); updateUndoButtons();
  if (appState.viewMode === 'edit' && appState.editStep === 3 && !transformControls.dragging) renderAll(false);
  mrStuckN++; mrStuckTxt = mrStuckMsg(sw); showToast(mrStuckTxt, 'warning'); return 1; }; }
/* 6) 手機「只彈一段」起算端亮點：畫面上約 8px（最少 12mm），縮放時跟著更新 */
function mkDotR(P) { try { const v = tlPx(P.isVector3 ? P : new THREE.Vector3(P[0], P[1], P[2])) * 8; return Number.isFinite(v) ? Math.max(12, Math.min(600, v)) : 12; } catch { return 12; } }
editOrbit.addEventListener('change', () => { try { dtHiG.children.forEach(c => { if (c.userData && c.userData.mkDot) c.scale.setScalar(mkDotR(c.position)); }); } catch (err) { console.warn(err); } });
/* ── 119L end ── */
'''
R("/* ── 119J end ── */\n", "/* ── 119J end ── */\n" + JS)
open(p, 'w', encoding='utf-8').write(s)
print('post119L ok')
