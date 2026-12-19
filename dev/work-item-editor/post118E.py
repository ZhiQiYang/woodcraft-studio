import io,sys
# 118E（2026-12-18 使用者拍板「好」🔒）：細分料貼著「端料」（兩端那支）也不放——和第 21 項「貼板縫不放」同理。
#  例：立面 1830×2400、面材 915×1830、細分 360：874.5 與端料 901.5 貼死；天花 366.4 房長 4050、2250 靠牆兩支貼著。
#  只影響之後新產生的骨架：新規則帶 endSkip；舊規則（含 854／e69bc5b 期間做的）沒有 endSkip → 打開不變，也不做推斷。
#  門檻照使用者確認的「末格淨寬 ≤ 10 cm 不放短副骨」：細分料與端料的淨距 ≤ 100mm 就不放（草稿 rv118/A/post118A_opt_endbar.py 原本只篩 < 1.5 支料寬，太鬆）。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
R("""  const seams = grids.flatMap(grid => mrWantGrid(D, t, { grid }));
  return out.filter(x => !seams.some(s => Math.abs(x - s) < 1.5 * t - 1e-6));""",
"""  const seams = grids.flatMap(grid => mrWantGrid(D, t, { grid }));
  /* 118E：新規則連兩端的端料也算——末格淨寬 ≤ 10 cm 不放細分料（使用者 2026-12-10 確認的收邊規則；中心距 ≤ 料寬 + 100） */
  return out.filter(x => !seams.some(s => Math.abs(x - s) < 1.5 * t - 1e-6) && !(r.endSkip && (x - t <= 100 + 1e-6 || D - x - t <= 100 + 1e-6)));""")
# frameBuild 產生前的預估位置（midZ）要和實際一致
R("{ grid, module: o.sub, sub: true, seamSkip: true }", "{ grid, module: o.sub, sub: true, seamSkip: true, endSkip: true }")
# 新建規則帶旗標
R("if (r.grid) r.seamSkip = true;", "if (r.grid) { r.seamSkip = true; r.endSkip = true; }")
# 存檔／載入白名單
R("...(typeof r.seamSkip === 'boolean' ? { seamSkip: r.seamSkip } : {}), ", "...(typeof r.seamSkip === 'boolean' ? { seamSkip: r.seamSkip } : {}), ...(r.endSkip ? { endSkip: true } : {}), ")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118E ok')
