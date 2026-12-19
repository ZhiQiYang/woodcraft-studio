# 119E：點線的遮擋驗證只算看得到實體的料和板；牆、樓板是半透明外殼，跟一般點選一樣不擋（瀏覽器實測：房間外看進去全部點不到）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
R("const objs = editContentGroup.children.filter(c => c.visible !== false && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer' || c.userData?.site)), cp = cam.position.clone()",
  "const objs = editContentGroup.children.filter(c => c.visible !== false && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer')), cp = cam.position.clone()")
open(p, 'w', encoding='utf-8').write(s)
print('post119E ok')
