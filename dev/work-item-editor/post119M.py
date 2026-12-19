#  119M（2026-12-18）基準面／雷射 第二、三批瀏覽器重驗後的修正
#  1 手機「只彈一段」起算端亮點被它所在的面擋住：板子（opacity 0.9）是半透明，在不透明物件之後才畫；
#    亮點原本是不透明＋depthTest:false（WebGL 關掉深度測試時也不寫深度），所以板子後畫就整個蓋上去。
#    改成透明佇列（transparent、depthTest/depthWrite 都關）＋ renderOrder 25（比雷射線 20、板子 0 都後畫）。
#    電腦版拖曳時亮起的那段（dtHiShow）也一起：不寫深度、renderOrder 24。
#  2 gizmo 拖曳中按 Ctrl 切複製／移動：立刻排一次即時重算（直接拖料那支本來就會補送 pointermove）。
#  3 雷射位置 X 欄改完按 Tab：面板重繪會把下一欄拆掉，焦點跑去第一個名稱欄、捲回頂端。
#    改成面板自己處理 Tab：先記下畫面順序的下一欄（用 data-* 屬性當鑰匙），讓目前這欄 blur（觸發 change、重繪），
#    再到新畫好的面板找回那一欄聚焦；面板重繪時保留捲動位置。
#  4 960×660 桌面：面板 max-height calc(100% - 320px) 只剩約 120px。改由 JS 依實際位置算上限：
#    底部留 54px 給狀態條；浮在畫布裡、跟面板左右重疊的檢視列一律讓開（119D）；座標軸小方塊能讓就讓，
#    讓了不到 240px 時面板至少 240px（可以蓋到小方塊上緣，不會蓋到檢視列與狀態條）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 1) 起算端亮點：透明佇列、不測也不寫深度、最後畫
R("dot = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false }));\n  dot.renderOrder = 21; dot.position.set(S[0], S[1], S[2]);",
  "dot = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf59e0b, depthTest: false, depthWrite: false, transparent: true, opacity: 1 }));\n  dot.renderOrder = 25; dot.position.set(S[0], S[1], S[2]);")
# 1b) 拖曳時亮起的那段：不寫深度、排在雷射線之後
R("x.material.depthTest = false; x.renderOrder = 19; dtHiG.add(dtNoPick(x));",
  "x.material.depthTest = false; x.material.depthWrite = false; x.material.transparent = true; x.renderOrder = 24; dtHiG.add(dtNoPick(x));")

# 2) gizmo 拖曳中按 Ctrl：立刻重算雷射
R("showToast(gzCopy.on ? '複製：原本那支留在原位' : '移動'); }",
  "showToast(gzCopy.on ? '複製：原本那支留在原位' : '移動'); try { dtDragLive(); } catch (err) { console.warn(err); } }")

# 4) CSS 維持 119D 的 calc(100% - 320px) 當後備（JS 沒跑時也不蓋到浮在預設位置的檢視列）；實際高度由下面的 dtPanelFit 用行內樣式設定

JS = r'''/* ── 119M. 第二、三批瀏覽器重驗：亮點最上層、gizmo 切複製即時重算、面板 Tab 與捲動、面板高度 ── */
/* 3) 面板裡的欄位鑰匙：標籤＋所有 data-* 屬性（重繪後用來找回同一欄） */
function dtElKey(el) { if (!el) return ''; const ds = el.dataset || {}; return String(el.tagName || '') + '|' + Object.keys(ds).sort().map(k => k + '=' + ds[k]).join('&'); }
function dtFocusables() { return [...datumPanel.querySelectorAll('input,select,textarea,button,[tabindex]')].filter(el => el && !el.disabled && !(el.tabIndex < 0) && el.type !== 'hidden' && (typeof el.getClientRects !== 'function' || el.getClientRects().length > 0)); }
function dtFindKey(k, n) { if (!k) return null; const L = dtFocusables().filter(el => dtElKey(el) === k); return L.length ? L[Math.min(n || 0, L.length - 1)] : null; }
function dtFocusEl(el) { if (!el) return false; try { el.focus(); if (typeof el.select === 'function' && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) el.select(); } catch (err) { console.warn(err); } return true; }
/* Tab／Shift+Tab：照畫面順序到下一欄；這一欄 blur 觸發 change（可能重繪），再到新的面板找回那一欄 */
function dtPanelTab(e) {
  if (!e || e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.defaultPrevented) return false;
  const t = e.target, L = dtFocusables(), i = L.indexOf(t); if (i < 0) return false;
  const j = i + (e.shiftKey ? -1 : 1); if (j < 0 || j >= L.length) return false;
  const k = dtElKey(L[j]), n = L.slice(0, j).filter(el => dtElKey(el) === k).length;
  e.preventDefault(); const tt = DT.tabTo = { k, n, at: Date.now() };
  try { if (typeof t.blur === 'function') t.blur(); } catch (err) { console.warn(err); }
  const go = () => { if (DT.tabTo !== tt) return; const el = dtFindKey(k, n); if (el && document.activeElement !== el) dtFocusEl(el); };
  go(); setTimeout(() => { go(); if (DT.tabTo === tt) DT.tabTo = null; }, 0);
  return true;
}
datumPanel.addEventListener('keydown', dtPanelTab);
/* 4) 電腦版面板高度：底部留給狀態條；浮在畫布裡的檢視列一律讓開；座標軸小方塊讓得開就讓，讓了不到 240px 時至少 240px */
var DT_PANEL_MIN = 240, DT_PANEL_FOOT = 54;
function dtPanelFit() {
  const P = datumPanel; if (!P) return null;
  if (P.style.display !== 'flex' || PHONE_MQ.matches) { if (P.style.maxHeight) P.style.maxHeight = ''; return null; }
  const W = editCanvasWrap.getBoundingClientRect(), R = P.getBoundingClientRect(), H = Number(editCanvasWrap.clientHeight) || W.height;
  if (!(H > 0) || !(W.width > 0) || !(R.width > 0)) return null;
  const top = R.top - W.top;
  const below = (el) => { if (!el || el.parentElement !== editCanvasWrap) return null; const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return null; if (b.right <= R.left || b.left >= R.right) return null; const t = b.top - W.top; return t > top + 24 ? t - 10 : null; };
  let hard = H - DT_PANEL_FOOT; const v = below(viewBar); if (v != null) hard = Math.min(hard, v);
  const g = below(axisGz), soft = g != null ? Math.min(hard, g) : hard;
  const lim = soft - top >= DT_PANEL_MIN ? soft : Math.min(hard, Math.max(soft, top + DT_PANEL_MIN));
  const mh = Math.max(80, Math.floor(lim - top)); P.style.maxHeight = mh + 'px'; return mh;
}
/* 面板重繪：保留捲動位置，重算高度 */
{ const _dp = dtPanel; dtPanel = function (...a) {
  const sig = DT.psig, st = Number(datumPanel.scrollTop) || 0; const r = _dp.apply(this, a);
  if (DT.psig !== sig && st > 0 && datumPanel.style.display === 'flex') { try { datumPanel.scrollTop = st; } catch (err) { console.warn(err); } }
  try { dtPanelFit(); } catch (err) { console.warn(err); } return r; }; }
window.addEventListener('resize', () => { try { if (DT.on) dtPanelFit(); } catch (err) { console.warn(err); } });
try { new ResizeObserver(() => { try { if (DT.on) dtPanelFit(); } catch (err) { console.warn(err); } }).observe(editCanvasWrap); } catch (err) { console.warn(err); }
/* 檢視列／座標軸小方塊拖完：重算 */
window.addEventListener('pointerup', () => { if (DT.on) setTimeout(() => { try { dtPanelFit(); } catch (err) { console.warn(err); } }, 0); });
/* ── 119M end ── */
'''
R("/* ── 119L end ── */\n", "/* ── 119L end ── */\n" + JS)
open(p, 'w', encoding='utf-8').write(s)
print('post119M ok')
