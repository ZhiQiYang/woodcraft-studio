# 120N 同尺寸、同顏色但名稱不同的板材分開備料（使用者 2026-12-28 決定：「分開算」）
#   原本 stockSame 尺寸相同時，名稱相同「或顏色相同」就當成同一種：防火板＋壓克力 → 「防火板 2 件」，會買錯料。→ 只看尺寸和名稱
#   顏色原本順便蓋掉的兩種名稱落差改在比名稱時處理：沒名稱＝「構件」；備料名稱存檔時只留 40 字
#   內建範例的「隔音岩棉」和清單內建的「隔音岩棉塊 (840×410×24mm)」是同一種料、兩個名字，視為同名（否則範例的清單會列兩次）
#   已登記來源（stockId）的構件不重新配對：舊專案已併在一起的不自動拆，構件或備料改名也不影響
# 測試 rv120/N/t120N.mjs
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('120N anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

R("function stockSame(x, l) { const base = (n) => String(n || '').replace(/\\s*#\\d+$/, ''); return x.w === l.w && x.h === l.h && x.d === l.d && (base(x.name) === base(l.name) || x.color === l.color); }",
  "function stockSame(x, l) { const base = (n) => String(n || '構件').replace(/\\s*#\\d+$/, '').slice(0, 40).trim().replace(/^隔音岩棉塊 \\(840×410×24mm\\)$/, '隔音岩棉'); return x.w === l.w && x.h === l.h && x.d === l.d && base(x.name) === base(l.name); }")
R('/* ── 120M end ── */\n', '/* ── 120M end ── */\n/* ── 120N end ── */\n')
open(p, 'w', encoding='utf-8').write(s)
print('post120N ok')
