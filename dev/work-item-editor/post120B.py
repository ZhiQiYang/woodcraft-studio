# 120B：Muse 第十九輪（2026-12-19，測 120A＝ad4f56500eb75235；iPhone App 內瀏覽器，截圖 540×1104，CSS 寬推測約 390，手指操作）。接在 post120A 之後套用。
# 5 個調查員在雲端瀏覽器（three 0.160，540×1104／390×844／844×390／1920×959，觸控與滑鼠）重現後的修法：
#  1【中】手機：底部選取小卡（#right-inspector.peek，「加工件…／改尺寸」）蓋住參考線小條、「從牆量：點牆朝室內的那一面」只露上半。
#     原因＝選取小卡 CSS 固定在畫布下緣；gdPlace 手機分支只避檢視列、座標軸（電腦分支有避 right-inspector，手機漏了）；模式膠囊 gdChipFit 也沒看小卡；
#            小卡出現／消失時沒人叫 gdPlace 重擺。
#     → 照 119W ③「上下排開」：小卡不動，參考線小條／基準面小條／模式膠囊和小卡重疊時抬到小卡上方 6px；小卡變化時重擺。電腦版不變。
#       抬上去若會蓋到移動把手（ipGizmoRect＝把手觸控範圍投影到螢幕）：直式畫布夠高（>500px）就再抬到把手上方；橫向手機畫布矮，不抬、維持原位
#       （瀏覽器 844×390 實測：抬上去剛好壓在把手上，手指點綠箭頭被小條吃掉，比重疊更糟）。橫向的小卡／小條重疊列為已知。
#  2【中】手機手指拖移動把手：ΔY 數字在手指右下 +16/+18px（被手指和手掌蓋住）；放開後提示只寫「已移動 607 mm」，看不出往哪、哪一軸。
#     → 手指拖把手時：直式手機數字固定在畫布左上（拖曳中上方按鈕列已淡掉，那裡是空的），其他觸控放在手指上方；字放大一點。
#       放開提示改寫方向和軸：「已往上移 607 mm（ΔY +607）」；斜著拖寫「已移動 ΔX +… ΔZ -… mm」。滑鼠不變。
#       （拖單軸但磁吸貼牆／貼料同時動到側向時，提示照實列出每個方向，例如「已移動 ΔX +112　ΔY +1277 mm」；吸附本身不改，見 SSOT 待決）
#  3【中】手機手指拖料身轉視角：照 SSOT「手機容錯與防呆」設計如此（手指拖料身＝轉視角；移整組用把手、整組平移），不改。調查時另外抓到兩個真 bug：
#     a 手指拖把手到一半被系統手勢取消（pointercancel）：three r160 TransformControls 不聽 pointercancel，把手停在「拖曳中」、畫面不能轉，
#       下一指按哪裡都接著推把手（看起來像拖料身也能移），這段沒有自己的復原紀錄。→ pointercancel 時照放開處理。
#     b 提示上的「復原」鈕只看「上一筆復原 1.2 秒內」：建參考線後馬上 Ctrl+A，「已選取這一步的 2 個物件」也掛了「復原」，按下去復原的是參考線。
#       → 選取類提示不掛「復原」。
#     c 把手拖完後尺寸條標題從「目前階段總尺寸」變「總包絡尺寸」（下次重繪又變回來），測試員容易誤讀 → 用同一個標題。
#  4【低】手機側欄：按鈕本身開關正常。Muse 看到「按側欄不收合」其實是：展開過「改尺寸」屬性表 → 開側欄（屬性表被 CSS 藏起來，inspOpen 沒重設）→
#     關側欄，整張屬性表又升回來。側欄開著時點畫布空白只取消選取、不收側欄。
#     → 側欄打開時屬性表退回小條；手機側欄開著時點畫布＝只收側欄（不選料、不取消選取；拖曳轉視角不受影響；多選開關開著時照舊）。
#  5【低】手機上方按鈕列（記住講解視角…參考線、圖面）：CSS 寬 ≤445px 會溢出（iPhone 390～430 一定會），可以用手指左右滑，但沒有捲軸、沒有任何提示；
#     滑鼠滾輪和按住拖都捲不動。多選時底部小卡按鈕寫「改尺寸」，打開的卻是整組位置／平移／旋轉。
#     → 溢出時兩端淡出提示（mask，不多佔面積）；滑鼠滾輪、按住拖都能捲（拖過 6px 才算，放開不誤按）。多選時小卡按鈕寫「整組調整」；單選「改尺寸」、電腦版「屬性」不變。
# 對抗審查（3 位審查＋3 位反駁，2026-12-19）後補修：
#  - 按鈕列滑鼠拖捲：按鈕列本身擋了 pointerup 冒泡 → 放開沒被看到，拖完放開仍會按到那顆、放開後滑鼠一動還在捲 → 放開／取消改在 capture 聽；
#    最左兩顆（記住講解視角、結構健檢）自己擋了 pointerdown／wheel → 按鈕列的 pointerdown、wheel 也改 capture；只認左鍵；沒按著就不捲。
#  - 抬小條在 120A 標籤避讓之後才做 → 抬了（或模式膠囊動了）就重排一次標籤；拖完把手（位置變了）手機上重擺小條。
#  - 直式手機「抬到把手上方」不再看畫布 >500px，改只在橫向不抬（放不放得下另有檢查）。
#  - 手機側欄開著時手指點畫布：原本只包 editTap，工具點選（量測、參考線點牆…）和「換一支」仍會跑 → 改包 touchTap 最外層；滑鼠右鍵不收側欄。
#  - 不掛「復原」的選取提示補上「已選這組…」「已框選…」「框內沒有可選取…」。
#  - 審查提出、反駁成立而不改：pointercancel 沒比對 pointerId（畫布 touch-action:none，第二指不會單獨被取消）；601～760px 不算手機側欄（那是電腦版側面板，刻意打開的）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

CSS = r"""/* ── 120B ── */
#obj-tip.tip-finger{font-size:15px;padding:8px 12px}
@media (max-width:1000px){
  #edit-pills.pl-r{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent)}
  #edit-pills.pl-l{-webkit-mask-image:linear-gradient(90deg,transparent,#000 32px);mask-image:linear-gradient(90deg,transparent,#000 32px)}
  #edit-pills.pl-l.pl-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,transparent,#000 32px,#000 calc(100% - 32px),transparent)}
}"""
R("\n</style>\n<script type=\"importmap\">", "\n" + CSS + "\n</style>\n<script type=\"importmap\">")

# ── 2 放開提示寫方向和軸 ──
R("showToast(f.m === 'rotate' ? '已旋轉' : `已移動 ${Math.round(d)} mm`)", "showToast(f.m === 'rotate' ? '已旋轉' : mvSay(o.position.clone().sub(f.p)))")
# ── 3b 選取類提示不掛「復原」 ──
R("const on = touchUI && (!l || l === 'success') && !!mark", "const on = touchUI && (!l || l === 'success') && !/^(已選取|已選這組|已框選|框內沒有可選取|這一步還沒有物件)/.test(String(m)) && !!mark")
# ── 3c 把手拖完：尺寸條標題和平常一樣 ──
R("saveLibraryToStorage(); document.getElementById('edit-dims-hud').textContent = formatBoundsText(editContentGroup); }",
  "saveLibraryToStorage(); document.getElementById('edit-dims-hud').textContent = formatBoundsText(editContentGroup, appState.editStep === 1 ? '原料區尺寸' : appState.editStep === 2 ? '加工展開尺寸' : '目前階段總尺寸'); }")

JS = r"""/* ── 120B：Muse 第十九輪（手機：選取小卡和小條排開、手指拖把手的數字與提示、把手卡住、側欄、按鈕列捲動提示、多選小卡文字） ── */
/* ---------- 1 手機：選取小卡（#right-inspector.peek）和參考線／基準面小條、模式膠囊上下排開（小卡不動，其他抬到它上方） ---------- */
function ipPeekRect() { const ip = document.getElementById('right-inspector'); if (!ip || !ip.classList.contains('peek') || !ip.classList.contains('visible') || document.body.classList.contains('tb-on')) return null; const r = ip.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(ip).display !== 'none' ? r : null; }
function ipGizmoRect() { /* 移動把手的觸控範圍（picker 的世界外框投影到螢幕）；拿不到就用物件中心 ±72px */
  const tc = transformControls, o = tc.object; if (!o) return null; const W = editCanvasWrap.getBoundingClientRect(), P = (v) => { v.project(editCamera); return [W.left + (v.x + 1) / 2 * W.width, W.top + (1 - v.y) / 2 * W.height, v.z]; };
  try { const gz = tc._gizmo || (tc.getHelper && tc.getHelper().children[0]) || tc.children?.[0], pk = gz?.picker?.[tc.mode]; if (pk) { gz.updateMatrixWorld?.(true); const B = new THREE.Box3().setFromObject(pk); if (!B.isEmpty()) { let l = 1e9, r = -1e9, t = 1e9, b = -1e9, ok = false; for (let i = 0; i < 8; i++) { const q = P(new THREE.Vector3(i & 1 ? B.max.x : B.min.x, i & 2 ? B.max.y : B.min.y, i & 4 ? B.max.z : B.min.z)); if (q[2] > 1) continue; ok = true; l = Math.min(l, q[0]); r = Math.max(r, q[0]); t = Math.min(t, q[1]); b = Math.max(b, q[1]); } if (ok && r - l < W.width * 0.9) return { l: l - 6, r: r + 6, t: t - 6, b: b + 6 }; } } } catch (err) { }
  const v = new THREE.Vector3(); o.getWorldPosition(v); const q = P(v); if (q[2] > 1) return null; return { l: q[0] - 72, r: q[0] + 72, t: q[1] - 72, b: q[1] + 72 }; }
function ipLand() { return document.body.classList.contains('land-ui'); }
function ipLift(P, key) { /* 小條和選取小卡重疊 → 小條往上抬到小卡上方 6px */
  if (!P || P.style.display !== 'flex') return false; const pk = ipPeekRect(); if (!pk) return false; const R = P.getBoundingClientRect();
  if (!(R.width > 0) || R.right <= pk.left || R.left >= pk.right || R.bottom <= pk.top - 6 || R.top >= pk.bottom) return false;
  const W = editCanvasWrap.getBoundingClientRect(), g = ipGizmoRect(), H = R.bottom - R.top, hit = (nb) => g && R.right > g.l && R.left < g.r && nb > g.t && nb - H < g.b;
  let nb = pk.top - 6; if (hit(nb)) nb = ipLand() ? null : g.t - 6; /* 抬上去會蓋到移動把手（手指點把手會被小條吃掉）：直式 → 再抬到把手上方（下一行檢查放得下）；橫向畫布矮 → 不抬，維持原位 */
  if (nb == null || nb - H < W.top + 96) return false;
  const cur = parseFloat(P.style.getPropertyValue(key)) || parseFloat(getComputedStyle(P).bottom) || 0; P.style.setProperty(key, Math.round(cur + (R.bottom - nb)) + 'px'); return true; }
{ const _p = dtPanelPlace; dtPanelPlace = function (...a) { const r = _p.apply(this, a); try { if (document.body.classList.contains('phone-ui') && datumPanel.classList.contains('dt-min')) ipLift(datumPanel, '--dt-b'); } catch (err) { console.warn(err); } return r; }; }
{ const _p = gdPlace; gdPlace = function (...a) { const r = _p.apply(this, a); try { if ((gdPhone() || document.body.classList.contains('phone-ui')) && gdMinNow() && !(GP.on && GP.stage === 'dist')) { const C = document.getElementById('mode-chip'), mc = C && C.style.getPropertyValue('--mc-b'), up = ipLift(guidePanel, '--gd-b'); gdChipFit(); if ((up || (C && C.style.getPropertyValue('--mc-b') !== mc)) && typeof gdLabelCull === 'function') gdLabelCull(); /* 120A 的標籤避讓量的是抬高前的位置 → 抬了就重排一次標籤 */ } } catch (err) { console.warn(err); } return r; }; }
{ const _c = gdChipFit; gdChipFit = function (...a) { const r = _c.apply(this, a); try { const C = document.getElementById('mode-chip'), pk = ipPeekRect(); if (r != null && C && pk) { const W = editCanvasWrap.getBoundingClientRect(), b = gdChipB(W.bottom, W.height, [pk]); if (b > r) { C.style.setProperty('--mc-b', b + 'px'); return b; } } } catch (err) { console.warn(err); } return r; }; }
try { const ip = document.getElementById('right-inspector'), re = () => { gdPlaceSoon(); gdChipSoon(); try { if (DT.on) dtPanelFit(); } catch (err) { console.warn(err); } }; new MutationObserver(re).observe(ip, { attributes: true, attributeFilter: ['class', 'style'] }); new ResizeObserver(re).observe(ip); } catch (err) { console.warn(err); }
/* ---------- 2 手指拖把手：數字不放在手指右下；放開提示寫方向和軸（+X 往右、+Y 往上、+Z 往前，和整組平移欄位一致） ---------- */
function mvSay(v) {
  const r = (n) => Math.round(n), ax = [['X', v.x, '往右', '往左'], ['Y', v.y, '往上', '往下'], ['Z', v.z, '往前', '往後']].filter(a => Math.abs(a[1]) >= 0.5);
  if (!ax.length) return '已移動 0 mm';
  if (ax.length === 1) { const [a, n, pz, ng] = ax[0]; return `已${n > 0 ? pz : ng}移 ${Math.abs(r(n))} mm（Δ${a} ${n > 0 ? '+' : ''}${r(n)}）`; }
  return `已移動 ${ax.map(([a, n]) => `Δ${a} ${n > 0 ? '+' : ''}${r(n)}`).join('　')} mm`;
}
{ const _pt = placeTip; placeTip = function (e) { _pt(e); if (!e || e.pointerType !== 'touch' || !transformControls.dragging) return;
    const wr = editCanvasWrap.getBoundingClientRect(), w = objTip.offsetWidth || 120, h = objTip.offsetHeight || 30; let l, t;
    if (document.body.classList.contains('phone-ui') && !document.body.classList.contains('land-ui')) { l = 8; t = 10; } /* 直式手機：畫布左上（拖曳中按鈕列已淡掉） */
    else { l = e.clientX - wr.left - w / 2; t = e.clientY - wr.top - h - 64; if (t < 4) { t = Math.max(4, e.clientY - wr.top - h / 2); l = e.clientX - wr.left - w - 56; if (l < 4) l = e.clientX - wr.left + 56; } } /* 其他觸控：手指上方，太靠上改放旁邊 */
    objTip.style.left = `${Math.max(4, Math.min(wr.width - w - 4, l))}px`; objTip.style.top = `${t}px`; objTip.classList.add('tip-finger'); };
  transformControls.addEventListener('dragging-changed', (ev) => { if (ev.value) return; objTip.classList.remove('tip-finger'); if (document.body.classList.contains('phone-ui')) { try { gdPlaceSoon(); if (DT.on) dtPanelFit(); } catch (err) { } } }); } /* 拖完把手位置變了 → 小條重擺（避把手） */
/* ---------- 3a 拖把手被系統手勢取消（pointercancel）：照放開處理，不留在「拖曳中」 ---------- */
function gzCancelDrag(e) {
  const tc = transformControls; if (!tc || !tc.dragging) return false; const ev = { pointerId: e && e.pointerId, clientX: e ? e.clientX : 0, clientY: e ? e.clientY : 0, button: 0, pointerType: (e && e.pointerType) || 'touch' };
  try { if (typeof tc._onPointerUp === 'function' && tc.enabled) tc._onPointerUp(ev); else tc.pointerUp(typeof tc._getPointer === 'function' ? tc._getPointer(ev) : { x: 0, y: 0, button: 0 }); } catch (err) { console.warn(err); }
  if (tc.dragging) { let saw = false; const h = () => { saw = true; }; try { tc.addEventListener('dragging-changed', h); tc.dragging = false; tc.axis = null; if (!saw) tc.dispatchEvent({ type: 'dragging-changed', value: false }); tc.dispatchEvent({ type: 'mouseUp', mode: tc.mode }); } catch (err) { console.warn(err); } finally { tc.removeEventListener('dragging-changed', h); } } /* r160 的 dragging setter 自己會送 dragging-changed，別送兩次 */
  return true;
}
try { editRenderer.domElement.addEventListener('pointercancel', gzCancelDrag); window.addEventListener('pointercancel', (e) => { if (e.target !== editRenderer.domElement) gzCancelDrag(e); }); } catch (err) { console.warn(err); }
/* ---------- 4 手機側欄（蓋在畫布上的抽屜）：打開時屬性表退回小條；開著時點畫布＝只收側欄 ---------- */
{ const sb = document.getElementById('sidebar'), open = () => !!sb && PHONE_MQ.matches && appState.viewMode === 'edit' && !sb.classList.contains('collapsed');
  const _tt = touchTap; touchTap = function (e) { if (open() && !multiOn) { sb.classList.add('collapsed'); return; } return _tt.apply(this, arguments); }; /* 手指：最外層，工具點選、換一支都不跑 */
  const _et = editTap; editTap = function (e) { if (open() && !multiOn && !(e && e.button > 0)) { sb.classList.add('collapsed'); return; } return _et.apply(this, arguments); };
  if (sb) new MutationObserver(() => { if (open() && inspOpen) { inspOpen = false; renderRightInspector(); } }).observe(sb, { attributes: true, attributeFilter: ['class'] }); }
/* ---------- 5 按鈕列溢出：兩端淡出提示；滑鼠滾輪、按住拖都能捲（拖過 6px 才算，放開不誤按）。多選小卡寫「整組調整」 ---------- */
{ const pl = document.getElementById('edit-pills');
  if (pl) {
    const set = (c, v) => { if (pl.classList.contains(c) !== v) pl.classList.toggle(c, v); }; /* 狀態有變才動 class，免得一直觸發監看按鈕列的 MutationObserver */
    const upd = () => { const m = pl.scrollWidth - pl.clientWidth, x = pl.scrollLeft; set('pl-l', m > 1 && x > 1); set('pl-r', m > 1 && x < m - 1); };
    pl.addEventListener('scroll', upd, { passive: true }); try { new ResizeObserver(upd).observe(pl); } catch {}
    try { new MutationObserver(upd).observe(pl, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] }); } catch {}
    pl.addEventListener('wheel', (e) => { /* capture：最左兩顆自己擋了 wheel／pointerdown */ if (pl.scrollWidth <= pl.clientWidth + 1 || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; pl.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false, capture: true });
    pl.addEventListener('focusin', (e) => { try { e.target.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch {} });
    let d = null, eat = false;
    pl.addEventListener('pointerdown', (e) => { d = e.pointerType === 'mouse' && e.button === 0 && pl.scrollWidth > pl.clientWidth + 1 ? { x: e.clientX, s: pl.scrollLeft, mv: false } : null; }, true);
    window.addEventListener('pointermove', (e) => { if (!d) return; if (!(e.buttons & 1)) { d = null; return; } const dx = e.clientX - d.x; if (!d.mv && Math.abs(dx) > 6) d.mv = true; if (d.mv) pl.scrollLeft = d.s - dx; });
    const end = (e) => { eat = e.type === 'pointerup' && !!(d && d.mv); d = null; if (eat) setTimeout(() => { eat = false; }, 0); }; /* capture：按鈕列自己擋了 pointerup 冒泡 */
    window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
    pl.addEventListener('click', (e) => { if (eat) { e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
    upd();
  }
}
{ const _r = renderRightInspector; renderRightInspector = function (...a) { const r = _r.apply(this, a);
    try { const em = document.querySelector('#right-inspector .insp-peek .ip-main em'); if (em && !inspOpen && appState.selectedObjs.length > 1 && document.body.classList.contains('phone-ui')) em.textContent = '整組調整'; } catch (err) { console.warn(err); }
    return r; }; }
/* ── 120B end ── */
"""
R("/* ── 120A end ── */\n</script>", "/* ── 120A end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post120B ok')
