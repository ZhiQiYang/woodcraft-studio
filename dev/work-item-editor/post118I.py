import io,sys
# 118I（2026-12-18）：第六輪測試回報
#  ① 天花整套複製到別的高度（複本照抄 at＝ceil）後，再產生天花按「取代舊的那套」，複本也被刪。
#     改法：天花規則（isCeil）一次只認一套——有和新骨架同一平面的天花套就只認那些；沒有就挑平面重疊最多、一樣多時高度最近的那一套。
#     其他帶 at＝ceil 的套只照原本的「同一平面、過半重疊」（flat）判斷。
#  ② 改主料走向時，沒按「做在房間的 ○○」（-at 是空的）總長、總寬不會對調，做出來整片轉 90 度。
#     改法：116A 監聽器拿掉 -at 的條件，使用者改主料走向一律對調（程式設 -spin 不送 input，不會連換兩次）。
#  ③ 手機小條有「換一支／選整組／加吊筋」時，料名被壓到 0 寬、「改尺寸」溢出蓋到旁邊的鈕、✕ 被裁掉。
#     改法：只加 CSS——手機小條有額外鈕時換行，料名那一列獨佔一行；額外鈕左右留白 10→8，375 寬也排得下 ✕。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# ①
R("    const DG = G.filter(g => (g.ceil = isCeil(g)) || flat(g)), CG = DG.filter(g => g.ceil);\n",
  "    const C0 = G.filter(isCeil), C1 = C0.filter(flat), xzI = g => [0, 2].reduce((t, k) => t * Math.max(0, Math.min(g.B.max[k], NB.max[k]) - Math.max(g.B.min[k], NB.min[k])), 1), dyC = g => Math.abs((g.B.min[1] + g.B.max[1]) / 2 - (NB.min[1] + NB.max[1]) / 2), CS = C1.length ? C1 : C0.length ? [C0.reduce((a, b) => (xzI(b) > xzI(a) + 1 || (Math.abs(xzI(b) - xzI(a)) <= 1 && dyC(b) < dyC(a)) ? b : a))] : []; // 118I：天花規則一次只認一套（複本帶著 at＝ceil 也不會被一起刪）\n"
  "    const DG = G.filter(g => (g.ceil = CS.includes(g)) || flat(g)), CG = DG.filter(g => g.ceil);\n")
# ②
R("/* ── 116A. 改主料走向：已經指定做在房間的哪一面時，總長、總寬對調（同一面換方向，不是換一面） ── */\n"
  "document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-spin$/.exec(e.target?.id || ''); if (!m) return; const g = id => document.getElementById(m[1] + id); if (!g('-at')?.value) return; const l = g('-l'), w = g('-w');",
  "/* ── 116A. 改主料走向：總長、總寬對調，做出來的外框大小不變（同一面換方向，不是換一面；118I：不管有沒有按「做在房間的 ○○」都對調） ── */\n"
  "document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-spin$/.exec(e.target?.id || ''); if (!m) return; const g = id => document.getElementById(m[1] + id); const l = g('-l'), w = g('-w');")
# ③
R("#right-inspector:not(.peek)>.insp-peek:has([data-grp-all],[data-hgr-add]) [data-ip=del]{margin-left:auto}\n",
  "#right-inspector:not(.peek)>.insp-peek:has([data-grp-all],[data-hgr-add]) [data-ip=del]{margin-left:auto}\n"
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp){flex-wrap:wrap;row-gap:4px}\n"
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) .ip-main{flex:1 0 100%}\n"
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) [data-ip=del]{margin-left:auto}\n"
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) :is(.ip-cyc,.ip-grp){padding:0 8px!important}\n")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118I ok')
