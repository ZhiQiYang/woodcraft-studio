import io,sys
# 118L（2026-12-18）：118K 對抗審查補修
#  1 ① fbPick 判斷「和選中那套重疊」改成看重疊面積：面上重疊 ≥ 兩套中較小那套面積的 25% 才算複本／刻意疊加（留著）；
#     同一個面分兩片做、接縫壓到幾公分的，照樣一起取代。（Ctrl+D 複本幾乎 100% 重疊、平移 1800 的 4000 寬複本 55%，仍留著）
#  2 ③ 手機橫放（寬 761–960 時小條靠右）換面列仍疊在小條上、也蓋到視角方塊：橫放也和直放一樣放到畫布上方。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
R("ov = (a, b) => pa.every(k => Math.min(a.B.max[k], b.B.max[k]) - Math.max(a.B.min[k], b.B.min[k]) > 1), out = [];",
  "ar = g => pa.reduce((t, k) => t * Math.max(1, g.B.max[k] - g.B.min[k]), 1), ov = (a, b) => pa.reduce((t, k) => t * Math.max(0, Math.min(a.B.max[k], b.B.max[k]) - Math.max(a.B.min[k], b.B.min[k])), 1) >= 0.25 * Math.min(ar(a), ar(b)), out = [];")
R("body.phone-ui.land-ui #sp-flip{left:auto;top:auto;bottom:52px;max-width:calc(100% - 340px)}\n", "body.phone-ui.land-ui #sp-flip>span{flex:0 1 auto} /* 118L：橫放畫布矮，放得下就排成一行 */\n")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118L ok')
