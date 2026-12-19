import io,sys
# 118A：吊筋退步（854d863 之後 房 4500×3000、副骨 300 從 27 組／橫臂 450 變成 30 組／橫臂 400）
#  起因：第 21 項把「離板縫 < 1.5 支料寬的細分料」丟掉（mrWantGrid），板縫旁那一格變成 副骨 + 31 = 331。
#  骨架本身合理（那支料離板縫料只有 4mm 淨距，沒有作用），但 hgrSpots 用「兩格 = 2 × 副骨中位數 + 1%」的數值判斷，
#  300 + 331 = 631 > 603 → 以為超過兩格，每支主骨多補一組、相鄰吊筋只剩 ~315，450 的橫臂排不開才被迫縮成 400。
#  使用者規則是「數格子」：每兩格一支、相鄰支撐點超過兩格才補（hanger.md §4）。板縫旁那格只是少了一支貼著板縫的料，數格子時還是一格。
#  改法 1（hgrSpots）：算「幾格」時，比副骨寬、但寬出不到 1.5 支料寬的格子（被省掉一支料的那格、板縫的 +1mm）當一格算；
#    其他格照原本的數值算（畸零窄格照比例，不變）。gl（訊息裡「超過兩格」的門檻）跟著加上這些格子多出來的寬度。
#  （第 21 項的漏網「細分料貼端料」另寫在 post118A_opt_endbar.py，會改到天花 366.4 的部分房長，等使用者決定，本檔不含。）
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# ── 改法 1：hgrSpots 數格子 ──
R("let cell = null, wide = 0, ha = 450;", "let cell = null, wide = 0, ha = 450, xs = 0;")
R("J = ch.joints.map(P).sort((a, b) => a - b), got = [];",
  "J = ch.joints.map(P).sort((a, b) => a - b), got = [];\n"
  "      /* 118A：數格子。W(v) = 從起鋪端到 v 有「幾格長」（換成 mm）：比副骨寬、但寬出不到 1.5 支料寬的格子（細分料貼板縫被省掉的那格、板縫 +1mm）算一格；其他照實際長度 */\n"
  "      const PC = C.map(P), ew = w => (w > cell && w <= cell + 1.5 * aW) ? cell : w, WC = PC.map((v, i) => (i ? v - PC[i - 1] : 0)).map(ew).map((w, i, a) => a.slice(0, i + 1).reduce((x, y) => x + y, 0)), W = v => { let k = 0; while (k + 2 < PC.length && v > PC[k + 1]) k++; const w = PC[k + 1] - PC[k]; return w > 0 ? WC[k] + (v - PC[k]) * (WC[k + 1] - WC[k]) / w : WC[k]; };\n"
  "      { const ex = PC.slice(1).map((v, i) => (v - PC[i]) - ew(v - PC[i])).sort((a, b) => b - a); xs = (ex[0] || 0) + (ex[1] || 0); }")
R("if (E - s <= lim && j0 === undefined) break;", "if (W(E) - W(s) <= lim && j0 === undefined) break;")
R("const bd = Math.min(s + lim, j0 === undefined ? Infinity : j0 + cj); let m = cand.filter(x => x > s + 1 && x <= bd + 1e-6).pop();",
  "const bj = j0 === undefined ? Infinity : j0 + cj; let m = cand.filter(x => x > s + 1 && W(x) - W(s) <= lim + 1e-6 && x <= bj + 1e-6).pop();")
R("if (v > 1 && v <= lim && okJ(-Infinity, v))", "if (v > 1 && W(v) <= lim && okJ(-Infinity, v))")
R("if (v - cand[j] > lim || v - cand[j] <= 1 || !okJ(cand[j], v)) continue;", "if (W(v) - W(cand[j]) > lim || v - cand[j] <= 1 || !okJ(cand[j], v)) continue;")
R("if (E - v > lim || !okJ(v, Infinity)) return;", "if (W(E) - W(v) > lim || !okJ(v, Infinity)) return;")
R("gl = cell === null || wide === 2 ? MAX + 1 : 2 * cell + Math.max(2, cell * 0.01);", "gl = cell === null || wide === 2 ? MAX + 1 : 2 * cell + Math.max(2, cell * 0.01) + xs;")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118A ok')
