import io,sys
# 118D（2026-12-18）：補 118B 的反方向問題與兩個小漏改
#  1) 118B 只讓帶 seamSkip 的規則篩板縫；但 854d863 上線期間建立／存過的格線細分規則沒有這個欄位、料卻已照「篩過」排好，
#     新版打開會把貼板縫的細分料加回來（瀏覽器實測：新工項 #11 從 17 支變 18 支並自動存檔）。
#     改法（審查者 rv118/E/fixB_sugg.py 草案）：遇到沒有 seamSkip 欄位的格線細分規則，依「現有細分料支數」判斷是哪一版排的：
#     等於篩過的支數 → true；篩不篩結果一樣 → true（打開時不會有任何變化，之後使用者自己改尺寸才用新排法）；其他（117E 以前的舊資料）→ false。
#     判定結果 true/false 都存下來，之後不再重判。
#  2) 右鍵選單「顯示全部畫面（F）」：F 沒選取時會回講解視角，文字改成一致。
#  3) WebGL 中斷提示：存檔狀態改變時同步更新提示文字（之前只在提示出現那一刻讀一次）。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
R("    const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids) : mrWant(D, t, r.module, r.within)).filter(x => !used.some(u => Math.abs(u - x) < t - 0.05));",
  "    if (!aux && r.grid && r.sub && typeof r.seamSkip !== 'boolean') { const fu = a => a.filter(x => !used.some(u => Math.abs(u - x) < t - 0.05)).length, nA = fu(mrWantGrid(D, t, { ...r, seamSkip: true }, grids)), nB = fu(mrWantGrid(D, t, { ...r, seamSkip: false }, grids)), n = (r.mids || []).filter(id => byId.has(id)).length; r.seamSkip = nA === nB || n === nA; } // 118D\n"
  "    const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids) : mrWant(D, t, r.module, r.within)).filter(x => !used.some(u => Math.abs(u - x) < t - 0.05));")
R("...(r.seamSkip ? { seamSkip: true } : {}), ", "...(typeof r.seamSkip === 'boolean' ? { seamSkip: r.seamSkip } : {}), ")
R("{ label: '顯示全部畫面', kbd: 'F', run: () => buildEditScene(true) }",
  "{ label: '回到講解視角（沒記過就顯示全部）', kbd: 'F', run: () => buildEditScene(true) }")
assert s.count("saveBad = false;")==1 and s.count("saveBad = true;")==1
s=s.replace("saveBad = false;","saveBad = false; try { if (glLost.size) glNoteSync(); } catch (e) {}",1)
s=s.replace("saveBad = true;","saveBad = true; try { if (glLost.size) glNoteSync(); } catch (e) {}",1)
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118D ok')
