import io,sys
# 118G（2026-12-18）：118F 對抗審查（rv118/G）兩項修正
#  🔒 細分料離端料淨距 ≤100 才拿掉，且拿掉後端格中心距 ≤450（副骨跨距防垂硬上限），每端最多拿 1 支；只影響新骨架（endSkip）。
#  (1)（中，違反🔒 450）交錯排＋短料（block＋stag）的新骨架，使用者在右側面板只改其中一組細分料的模數後，
#      mrWantGrid 推算兄弟組料位時用的是本組的 r.module → 兩組各自以為「拿掉自己那支還 ≤450」，同一端拿 2 支、端格可達 489.5。
#      改法：applyModRules 與 frameBuild 的 midZ 傳入兄弟組實際的 {grid, module}（第 5 個參數 subs），
#      mrWantGrid 對每個兄弟組用它自己的 module 推算，合起來當一排料判斷，兩組得到同一個結果。沒傳 subs 時照舊（每個 grid 用本組 module）。
#  (2)（低）hgrSpots 選邊：交錯排時端料規則少一支料，讓「副骨比較多的那一側」翻邊，部分主骨吊筋比 e69bc5b 多 1 支。
#      改法：兩側都有副骨（而且兩側格子一樣大）時兩側都算，依序挑：橫臂 450 優先 → 吊筋較少 → 最大間距較小 → 平手維持原本那側。
#      取代 118F 只在「只能排 400」時才觸發的換邊再試。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# ── (1) applyModRules：兄弟組（同一對端料、帶 grid＋sub 的細分規則，含自己）實際的 {grid, module} ──
R("      .map(p => p.grid) : undefined;\n",
  "      .map(p => p.grid) : undefined, subs = r.grid && r.sub && r.endSkip ? item.modRules /* 118G：兄弟組各自的模數（使用者可能只改其中一組） */\n"
  "      .filter(p => p.first === r.first && p.last === r.last && p.grid && p.sub && !p.sheetOnly && !p.blockOnly).map(p => ({ grid: p.grid, module: p.module })) : undefined;\n")
R("r.grid ? mrWantGrid(D, t, r, grids) : r.endSkip", "r.grid ? mrWantGrid(D, t, r, grids, subs) : r.endSkip")
# ── (1) mrWantGrid：第 5 個參數 subs；J 用每個兄弟組自己的 module ──
R("function mrWantGrid(D, t, r, grids = [r.grid]) {", "function mrWantGrid(D, t, r, grids = [r.grid], subs) {")
R("const J = []; [...grids.flatMap(grid => sk(mrWantGrid(D, t, { ...r, grid, seamSkip: false, endSkip: false }))), ...kept]",
  "/* 118G：兄弟組各用自己的 module 推算（subs＝[{grid, module}]；沒給就每個 grid 用本組 module，與 118F 相同） */\n"
  "  const J = []; [...(subs || grids.map(grid => ({ grid, module: r.module }))).flatMap(q => sk(mrWantGrid(D, t, { ...r, grid: q.grid, module: q.module, seamSkip: false, endSkip: false }))), ...kept]")
# ── (1) frameBuild midZ：明確傳入各 grid 搭配 o.sub（新骨架兩組模數相同，結果與 applyModRules 一致） ──
R("mrWantGrid(2 * e, tB, { grid, module: o.sub, sub: true, seamSkip: true, endSkip: true }, grids)",
  "mrWantGrid(2 * e, tB, { grid, module: o.sub, sub: true, seamSkip: true, endSkip: true }, grids, grids.map(q => ({ grid: q, module: o.sub })))")
# ── (2) hgrSpots：兩側都算，依序挑（取代 118F 的換邊再試） ──
R("  /* 118F：這一側只能排 400 → 用另一側的副骨再試一次（交錯排兩側格子不同；另一側能排 450、格子一樣大、吊筋不比較多才換） */\n"
  "  if (!sdF && ha === 400 && subs.some(x => x.s === -sd)) { const o = hgrSpots(ch, subs, -sd); if (o.ha === 450 && o.wide === wide && o.cell !== null && Math.abs(o.cell - cell) < 1 && o.ts.length <= ts.length) return o; }\n"
  "  return { ts, cell, wide, arms, ha, ends, gl };\n}",
  "  /* 118G（取代 118F 的換邊再試）：交錯排主骨兩側各一排副骨，端料規則少一支料就可能讓「副骨比較多的那一側」翻邊。\n"
  "     兩側都有副骨、而且兩側格子一樣大時，兩側都算，依序挑：橫臂 450 優先 → 吊筋較少 → 最大間距（主骨兩端與吊筋之間）較小 → 平手維持原本那側 */\n"
  "  const res = { ts, cell, wide, arms, ha, ends, gl };\n"
  "  if (!sdF && cell !== null && subs.some(x => x.s === -sd)) { const o = hgrSpots(ch, subs, -sd), mg = q => { const v = [ch.t0, ...q.ts, ch.t1].sort((a, b) => a - b); return Math.max(...v.slice(1).map((x, i) => x - v[i])); };\n"
  "    if (o.cell !== null && o.wide === wide && Math.abs(o.cell - cell) < 1 && ((o.ha === 450) - (ha === 450) || ts.length - o.ts.length || (mg(res) - mg(o) > 0.05 ? 1 : 0)) > 0) return o; }\n"
  "  return res;\n}")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118G ok')
