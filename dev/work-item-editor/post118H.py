import io,sys
# 118H（2026-12-18）：補 118G 的回歸——交錯排＋短料的新骨架，對其中一組細分規則按「解除連動」後，
#  剩下那組只看得到自己的料，會在同一端再拿掉一支（同一端合計少 2 支，違反🔒「每端最多拿 1 支」；450 仍守住）。
#  改法（審查者 rv118/H/rev/modFix.mjs 已驗證）：兄弟排以板縫 grid 為骨幹，每個 grid 找對應的細分規則取它的模數；
#  找不到（已被解除）就用本組模數保留一個虛擬兄弟排（等同 118F 行為）；板縫規則被解除時，把不在 grids 裡的細分規則補進來。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
R("    const grids = r.grid && r.sub ? item.modRules\n      .filter(p => p.first === r.first && p.last === r.last && p.grid && !p.sub && !p.sheetOnly && !p.blockOnly)",
  "    let grids = r.grid && r.sub ? item.modRules\n      .filter(p => p.first === r.first && p.last === r.last && p.grid && !p.sub && !p.sheetOnly && !p.blockOnly)")
R(".filter(p => p.first === r.first && p.last === r.last && p.grid && p.sub && !p.sheetOnly && !p.blockOnly).map(p => ({ grid: p.grid, module: p.module })) : undefined;\n",
  ".filter(p => p.first === r.first && p.last === r.last && p.grid && p.sub && !p.sheetOnly && !p.blockOnly).map(p => ({ grid: p.grid, module: p.module })) : undefined;\n"
  "    if (subs) { const sg = (a, b) => Math.abs((a.shift || 0) - (b.shift || 0)) < 0.01 && Math.abs(a.P - b.P) < 0.01 && Math.abs((a.g0 || 0) - (b.g0 || 0)) < 0.01; subs = [...grids.map(g => ({ grid: g, module: (subs.find(q => sg(q.grid, g)) || { module: r.module }).module })), ...subs.filter(q => !grids.some(g => sg(q.grid, g)))]; } // 118H：解除其中一組後仍保留兄弟排\n")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118H ok')
