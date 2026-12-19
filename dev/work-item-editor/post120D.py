# 120D：Muse 第二十輪（2026-12-19 19:17，測線上 120B＝9c4155e4；iPhone App 內瀏覽器直拿，截圖 540×1104，手指）。
#   通過：小卡上方的從牆量提示與參考線小條、「已選取…」無復原、整組調整、側欄三步、點「圖面」有反應。
#   第 3 項「已移動 ΔX +12　ΔY +1497 mm」＋「吸到參考線…（料左緣）」＝參考線把料往旁邊吸，120C 🔒 已修（測的是 120B）。
#   1【中】全選後參考線小條停在畫布中段（Muse 以為是整組調整收起後才跑上去）。瀏覽器 390×844 重現：Ctrl＋A 後就在 377～427（畫布 141～720），
#      整組調整展開／收起不影響。原因＝120B ipLift：抬到小卡上方會蓋到移動把手時，直式改「抬到把手上方」，把手就在小卡正上方 → 小條飄到畫面正中央。
#      → 改放到畫布上方（按鈕列、尺寸條、透視視角、吸附徽章的下面）；那裡也會蓋到把手才維持原位。橫向照舊不抬。
#   2【待確認→修】上方按鈕列截圖整條黑色、看不到字（第十九輪同一台還看得到，只是被截）。120B 給按鈕列加了 mask-image 淡出，
#      按鈕本身有 backdrop-filter；iOS WebKit 遇到「有 mask 的父層＋backdrop-filter 子層」合成會出錯（雲端只有 Chromium，無法直接驗）。
#      → 拿掉 mask，改成按鈕列兩端各一個 sticky 的淡出片（白色漸層＋‹ ›），不碰按鈕本身的繪製。
#   審查（對抗式）：‹ › 看起來能按，但原本 pointer-events:none 會穿透點到底下半露的「參考線」→ 改成點 ‹ › 就往那邊捲；
#      鍵盤／VoiceOver 聚焦時按鈕停在淡出片底下 → 按鈕列加 scroll-padding-inline:36px；電腦版空 span 佔間距 → 頂層 display:none。
#   瀏覽器測試 v120B-touch「空白處拖轉視角」的測試點 y300 現在落在移上去的小條上 → 改找真的畫布點（行為正確，不是退步）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 1 小條：會蓋到把手 → 畫布上方
R("  let nb = pk.top - 6; if (hit(nb)) nb = ipLand() ? null : g.t - 6;",
  "  let nb = pk.top - 6, top = false; if (hit(nb)) { nb = ipLand() ? null : ipTopY(W) + H; top = true; if (nb != null && (hit(nb) || nb > pk.top - 6)) nb = null; }")
R("  if (nb == null || nb - H < W.top + 96) return false;",
  "  if (nb == null || (!top && nb - H < W.top + 96)) return false;")

# 2 按鈕列淡出：mask → sticky 淡出片
R("""  #edit-pills.pl-r{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 32px),transparent)}
  #edit-pills.pl-l{-webkit-mask-image:linear-gradient(90deg,transparent,#000 32px);mask-image:linear-gradient(90deg,transparent,#000 32px)}
  #edit-pills.pl-l.pl-r{-webkit-mask-image:linear-gradient(90deg,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(90deg,transparent,#000 32px,#000 calc(100% - 32px),transparent)}
""", """  #edit-pills>.pl-fade{position:sticky;z-index:2;flex:none;width:30px;align-self:stretch;cursor:pointer;display:none;align-items:center;font:600 17px/1 system-ui,sans-serif;color:var(--text-secondary)}
  #edit-pills>.pl-fade.r{right:0;margin-left:-36px;justify-content:flex-end;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.95) 65%)}
  #edit-pills>.pl-fade.l{left:0;margin-right:-36px;justify-content:flex-start;background:linear-gradient(270deg,rgba(255,255,255,0),rgba(255,255,255,.95) 65%)}
  #edit-pills>.pl-fade.r::after{content:'›';padding-right:2px}
  #edit-pills>.pl-fade.l::after{content:'‹';padding-left:2px}
  #edit-pills.pl-r>.pl-fade.r,#edit-pills.pl-l>.pl-fade.l{display:flex}
  #edit-pills{scroll-padding-inline:36px} /* 鍵盤／VoiceOver 聚焦時按鈕不停在淡出片底下 */
""")

R("@media (max-width:1000px){\n  #edit-pills>.pl-fade{position:sticky", "#edit-pills>.pl-fade{display:none} /* 電腦版（>1000px）不用淡出片；空的 span 也不能佔 flex 間距 */\n@media (max-width:1000px){\n  #edit-pills>.pl-fade{position:sticky")

JS = r"""/* ---------- 120D 1：參考線／基準面小條抬上去會蓋到把手時，放到畫布上方那排（按鈕列、尺寸條、透視視角、吸附徽章）的下面 ---------- */
function ipTopY(W) { let y = W.top + 8;
  ['edit-pills', 'edit-dims-hud', 'snap-badge'].map(id => document.getElementById(id)).concat([...editCanvasWrap.querySelectorAll(':scope > .cam-mode-pill')]).forEach(e => {
    if (!e) return; const r = e.getBoundingClientRect(); if (!(r.width > 0) || getComputedStyle(e).display === 'none' || r.top > W.top + W.height * 0.4 || r.bottom < W.top) return; y = Math.max(y, r.bottom); });
  return Math.round(y + 6); }
/* ---------- 120D 2：按鈕列兩端的淡出片（取代 mask；一頭一尾，有按鈕後加進來也維持在頭尾） ---------- */
{ const pl = document.getElementById('edit-pills');
  if (pl) { const mk = (c) => { const e = document.createElement('span'); e.className = 'pl-fade ' + c; e.setAttribute('aria-hidden', 'true'); return e; }, fl = mk('l'), fr = mk('r');
    const keep = () => { if (pl.firstElementChild !== fl) pl.prepend(fl); if (pl.lastElementChild !== fr) pl.append(fr); };
    keep(); try { new MutationObserver(keep).observe(pl, { childList: true }); } catch {}
    /* 點 ‹ › 就往那邊捲（不再穿透點到底下半露的按鈕） */
    for (const [e, k] of [[fl, -1], [fr, 1]]) e.addEventListener('click', (ev) => { ev.stopPropagation(); ev.preventDefault(); pl.scrollBy({ left: k * Math.max(80, Math.round(pl.clientWidth * 0.6)), behavior: 'smooth' }); }); } }
/* ── 120D end ── */
"""
R("/* ── 120C end ── */\n</script>", "/* ── 120C end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post120D ok')
