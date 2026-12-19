# 119O：選取工具滑過料沒有物件提示（#obj-tip）— 有房間的工項（教學示範：天花骨架 3-1）幾乎滑不出提示
# 病因：tipTick 只用游標正中一條射線找料；點選（editTap）用 tolPick（±10px 容許範圍）且跳過鎖住的前面步驟。
#       有房間的工項畫面要框整個房間，骨架角材在畫面上只有 4–6px 寬，偏一點就沒提示，但點下去照樣選得到。（base118 就是這樣）
# 作法：提示改用跟 editTap 一樣的挑法（tolPick、wood/layer/fastener、跳過鎖住的步驟）。備忘、墨線、固定點預覽等其他判斷不動。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
R("  const hits = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind), true);\n  if (!hits.length) return clearTip();\n  let root = hits[0].object;",
  "  const hits = tolPick(e, editContentGroup.children.filter(c => { const k = c.userData?.kind; return (k === 'wood' || k === 'layer' || k === 'fastener') && !(appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId); }), true);\n  if (!hits.length) return clearTip();\n  let root = hits[0].object;")
open(p, 'w', encoding='utf-8').write(s)
print('post119O ok')
