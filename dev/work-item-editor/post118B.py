import io,sys
# 118B：第 21 項不可靜默改動舊專案（🔒「新需求另開一支新料，舊料不動」）
#  起因：854d863 的 mrWantGrid 新增「細分料離板縫 < 1.5 支料寬就不放」，applyModRules 每次 reconcileSupply（存檔、render）都會重算，
#        舊專案一打開就被自動拿掉一支料、移動其他料、改裁切數量、跳訊息並存檔。
#  改法：只有「新建立」的格線規則才帶 seamSkip 旗標；mrWantGrid 只在 r.seamSkip 為真時過濾。舊資料沒有這個旗標 → 行為與 854 之前相同。
#   1) mrWantGrid：沒有 seamSkip 就照舊回傳（不篩）。
#   2) frameBuild：產生前預估位置（midZ，用來避開續接補強料）也帶 seamSkip，和實際排出來的一致。
#   3) frameBuild：新建立、帶 grid 的規則一律標 seamSkip（唯一建立 grid 規則的地方；mrCreate／再加一組模數 建的是一般模數規則，沒有 grid）。
#   4) validateWorkItem：欄位白名單保留 seamSkip（載入 localStorage／匯入時才不會被洗掉）。複製（cloneMoved）用 JSON 整份複製，本來就會帶著。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# 1) mrWantGrid
R("  // 只篩細分料。板縫若靠近端點，以板縫料實際移入後的位置為準。\n",
  "  // 118B：只有新建立的規則（seamSkip）才篩；舊專案的規則照 854 之前的排法，打開時不會被重排\n"
  "  if (!r.seamSkip) return out;\n"
  "  // 只篩細分料。板縫若靠近端點，以板縫料實際移入後的位置為準。\n")
# 2) frameBuild midZ 預估
R("{ grid, module: o.sub, sub: true }, grids)", "{ grid, module: o.sub, sub: true, seamSkip: true }, grids)")
# 3) frameBuild 新規則標旗標
R("rules.forEach(r => { r.fg = fg; r.at = pl.at || 'free'; });",
  "rules.forEach(r => { r.fg = fg; r.at = pl.at || 'free'; if (r.grid) r.seamSkip = true; });")
# 4) validateWorkItem 白名單
R("...(r.sub ? { sub: true } : {}), ", "...(r.sub ? { sub: true } : {}), ...(r.seamSkip ? { seamSkip: true } : {}), ")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118B ok')
