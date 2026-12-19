# 119V：Claude Duet 第十四輪第 1 項（2026-12-19）。接在 post119U 之後套用。
#  拖「已經選取」的料時，按下去通常落在移動把手（gizmo）上，走的是 TransformControls 的拖曳，
#  原本沒有「拖著打距離」：數字被忽略，Backspace 還會走到刪除快捷鍵把料刪掉。
#  改成和拖「沒選取」的料一樣：拖著打數字 → 提示「輸入：120 mm · 往右　按 Enter 確定」；
#  Enter（或打了沒按 Enter 就放開）→ 從按下時的位置沿拖最多的那個軸剛好移這段距離，結束這次拖曳；
#  拖曳中 Backspace／Delete 只刪打的字、不刪料；Esc 先清掉打的字。不吸附、不擋牆（和拖沒選取的料打距離一樣，撞到會警告）。
#  多選一起動、連動橫撐擋下、Ctrl 複製都照原本拖曳結束的流程；整次拖曳一筆復原。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
def R(old, new):
    global s
    n = s.count(old)
    if n != 1: raise SystemExit(f'anchor count {n}: {old[:60]!r}')
    s = s.replace(old, new)

JS = r"""/* ── 119V：拖已選取的料（移動把手）也能直接打距離 ── */
var gzT = { on: false, typed: '', p0: null, ax: '', exact: false, mx: 0, my: 0, n0: 0, c0: null };
{ const _ams = applyMagneticSnapping; applyMagneticSnapping = function (o) { if (gzT.exact) return; return _ams.apply(this, arguments); }; }
{ const _w = wGizmo; if (typeof _w === 'function') wGizmo = function (o) { if (gzT.exact) return; return _w.apply(this, arguments); }; }
function gzVec(dist) {
  const o = transformControls.object; if (!o || !gzT.p0 || !Number.isFinite(dist)) return null;
  const d = o.position.clone().sub(gzT.p0), a = [d.x, d.y, d.z]; let ok = [0, 1, 2];
  if (!gzT.ax || gzT.ax === 'XYZ') { const dir = editCamera.getWorldDirection(new THREE.Vector3()), lk = editCamera.isOrthographicCamera && Math.abs(dir.y) < 0.3 ? (Math.abs(dir.x) > Math.abs(dir.z) ? 0 : 2) : 1; ok = ok.filter(i => i !== lk); }
  let k = -1; ok.forEach(i => { if (Math.abs(a[i]) > 0.5 && (k < 0 || Math.abs(a[i]) > Math.abs(a[k]))) k = i; });
  if (k < 0) return null; const v = [0, 0, 0]; v[k] = Math.sign(a[k]) * dist; return v;
}
function gzPos() { const wr = editCanvasWrap.getBoundingClientRect(); dragTip.style.left = `${Math.max(4, Math.min(wr.width - 190, gzT.mx - wr.left + 16))}px`; dragTip.style.top = `${Math.max(4, gzT.my - wr.top + 18)}px`; }
function gzTip() {
  if (!gzT.typed) { dragTip.classList.remove('show'); return; }
  const v = gzVec(Number(gzT.typed) || 0);
  dragTip.textContent = `輸入：${gzT.typed} mm${v ? ' · ' + bdDirName(v) : ' · 先往要移的方向拖一點'}　按 Enter 確定`; gzPos(); dragTip.classList.add('show');
}
function gzGo() {
  const o = transformControls.object, n = Number(gzT.typed); gzT.typed = ''; if (!o || !gzT.on || !transformControls.dragging) return;
  if (!(n > 0) || n > 30000) { gzTip(); showToast('距離請打大於 0 的數字', 'warning'); return; }
  const v = gzVec(n); if (!v) { gzTip(); showToast('先往要移的方向拖一點，再打距離', 'warning'); return; }
  const n0 = gzT.n0, c0 = gzT.c0, p0 = gzT.p0.clone(), copy = !!(typeof gzCopy === 'object' && gzCopy && gzCopy.on);
  gzT.exact = true; try { o.position.set(p0.x + v[0], p0.y + v[1], p0.z + v[2]); transformControls.dispatchEvent({ type: 'objectChange' }); } finally { gzT.exact = false; }
  dragTip.classList.remove('show');
  if (typeof transformControls.pointerUp === 'function') transformControls.pointerUp({ button: 0 }); else transformControls.dragging = false;
  if (copy || mrStuckN !== n0 || o.position.distanceTo(p0) < 0.5) return;
  let w = ''; try { if (c0) w = clashSay(c0, siteClash(getCurrentItem())); } catch {}
  if (w) showToast(`已${bdDirName(v)}移 ${n}mm；${w}`, 'warning'); else showToast(`已${bdDirName(v)}移 ${n}mm`);
}
transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object;
  if (ev.value) { const ok = !!o && transformControls.mode === 'translate' && appState.viewMode === 'edit' && appState.editStep === 3;
    gzT.on = ok; gzT.typed = ''; gzT.p0 = ok ? o.position.clone() : null; gzT.ax = transformControls.axis || ''; gzT.n0 = mrStuckN; gzT.c0 = null; if (ok) gzT.c0 = grpClash(getCurrentItem()); return; }
  if (gzT.on && gzT.typed) dragTip.classList.remove('show'); gzT.on = false; gzT.typed = ''; });
window.addEventListener('pointerdown', (e) => { gzT.mx = e.clientX; gzT.my = e.clientY; }, true);
window.addEventListener('pointermove', (e) => { if (!gzT.on) return; gzT.mx = e.clientX; gzT.my = e.clientY; if (gzT.typed) gzTip(); }, true);
window.addEventListener('pointerup', (e) => { if (gzT.on && gzT.typed && transformControls.dragging && e.button === 0) gzGo(); }, true);
window.addEventListener('keydown', (e) => {
  if (!gzT.on || !transformControls.dragging || e.ctrlKey || e.metaKey || e.altKey) return;
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (/^[0-9.]$/.test(e.key)) { eat(); if (gzT.typed.length < 7) gzT.typed += e.key; return gzTip(); }
  if (e.key === 'Backspace' || e.key === 'Delete') { eat(); if (gzT.typed) { gzT.typed = gzT.typed.slice(0, -1); gzTip(); } return; }
  if (e.key === 'Enter') { eat(); if (gzT.typed) gzGo(); return; }
  if (e.key === 'Escape' && gzT.typed) { eat(); gzT.typed = ''; gzTip(); }
}, true);
/* ── 119V end ── */
"""
R("/* ── 119U end ── */\n</script>", "/* ── 119U end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119V ok')
