# 119N：#obj-tip 長提示超出深色底框（教學拍攝發現：「點一下彈線：房間・左牆・室內面・長 3000mm」265px > max-width 240 + nowrap）
# 作法：底框最寬放到 360px，超過才換行；短提示（<240px）外觀與位置完全不變。placeTip 依實際寬度夾在畫布內。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
R("box-shadow:0 8px 20px -6px rgba(24,24,32,.5);max-width:240px;white-space:nowrap}",
  "box-shadow:0 8px 20px -6px rgba(24,24,32,.5);max-width:min(360px,calc(100% - 16px));white-space:normal;overflow-wrap:anywhere}")
R("objTip.style.left = `${Math.max(8, Math.min(wr.width - 220, e.clientX - wr.left + 16))}px`;",
  "objTip.style.left = `${Math.max(8, Math.min(wr.width - Math.max(220, (objTip.offsetWidth || 0) + 8), e.clientX - wr.left + 16))}px`;")
open(p, 'w', encoding='utf-8').write(s)
print('post119N ok')
