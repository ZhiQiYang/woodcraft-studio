import io,sys
# 118F（2026-12-18）：118E 端料規則的對抗審查修正（rv118/F）
#  使用者🔒：細分料貼著端料的多餘料拿掉，照收邊規則「末格淨寬 ≤ 10 cm 不放短副骨」；只影響之後新產生的骨架，舊檔打開不變。
#  既有🔒硬規則（flat-nailed-ceiling edge-rule.md）：副骨跨距 ≤ 450 防垂上限。兩條衝突取保守：
#    只有「淨距 ≤ 100」而且「拿掉後端料到下一支剩下的料的中心距 ≤ 450」才拿掉。
#  (1)(2) mrWantGrid：118E 把離端料 ≤ 100 的細分料全部拿掉（細分 ≤ 140 時一端拿好幾支；366.4 天花端格中心距最多約 491 > 450）
#         → 新函式 mrEndSkip：兩端各只看最靠近端料的那一支細分料，與端料淨距 ≤ 100 且拿掉後合併的那一格中心距 ≤ 450 才拿掉。
#         frameBuild 的 midZ 預估直接呼叫同一個 mrWantGrid（帶 endSkip），自然一致。
#  (3)   「用參數產生骨架」（沒有面材：mods＋格內模數，走 mrWant 的 within 路徑）也套同一條：
#         frameBuild 參數模式新建立的格內模數規則標 endSkip；applyModRules 對帶 endSkip 的 within 規則用 mrEndSkip（其他料＝同一組先排好的料 used）；
#         midZ 預估用同樣的算法（其他料＝各主模數 mrWant）。舊規則沒有 endSkip → 不動。validateWorkItem 本來就保留 endSkip。
#  (4)   hgrSpots：118A 的 ew（比一格寬但寬出 ≤ 1.5 支料寬的格子算一格）原意只針對板縫旁被省掉細分料的格子；
#         端格（靠端料的第一格與最後一格）照實際長度算，不套 ew（xs 也不算端格）。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# ── (1)(2) 新函式 mrEndSkip ＋ mrWantGrid 改用 ──
# （測試環境用「行」抽函式：mrEndSkip 接在 mrWant 同一行後面，抽 mrWant 時一起帶到）
R("\nfunction applyModRules(item, msgs) {\n",
  " /* 118F：端料旁的細分料（只對帶 endSkip 的新規則）。xs＝細分料位置，others＝同一組其他料（板縫料／主模數料）。"
  "兩端各只看最靠近端料的那一支細分料：與端料淨距（中心距 − t）≤ 100（末格淨寬 ≤ 10 cm 不放）"
  "而且拿掉後合併的那一格（靠端料那側最近的料——通常就是端料，或端料與它之間的板縫料——到另一側下一支剩下的料，細分料或其他料取最近者；都沒有就是另一頭端料）中心距 ≤ 450（副骨跨距防垂上限）才拿掉；兩條衝突取保守 */ "
  "function mrEndSkip(D, t, xs, others = []) { const os = others.filter(u => u >= t - 0.05 && u <= D - t + 0.05), ov = xs.map(x => os.some(u => Math.abs(u - x) < t - 0.05)), drop = xs.map(() => false), live = k => !ov[k] && !drop[k]; "
  "for (const d of [v => v, v => D - v]) { let i = -1; xs.forEach((x, k) => { if (live(k) && (i < 0 || d(x) < d(xs[i]))) i = k; }); "
  "if (i < 0 || d(xs[i]) - t > 100 + 1e-6) continue; const di = d(xs[i]), near = Math.max(0, ...os.map(d).filter(v => v < di)), "
  "far = Math.min(D, ...os.map(d).filter(v => v > di), ...xs.filter((x, k) => k !== i && live(k)).map(d)); if (far - near <= 450 + 1e-6) drop[i] = true; } "
  "return xs.filter((x, k) => !drop[k]); }"
  "\nfunction applyModRules(item, msgs) {\n")
R("""  const seams = grids.flatMap(grid => mrWantGrid(D, t, { grid }));
  /* 118E：新規則連兩端的端料也算——末格淨寬 ≤ 10 cm 不放細分料（使用者 2026-12-10 確認的收邊規則；中心距 ≤ 料寬 + 100） */
  return out.filter(x => !seams.some(s => Math.abs(x - s) < 1.5 * t - 1e-6) && !(r.endSkip && (x - t <= 100 + 1e-6 || D - x - t <= 100 + 1e-6)));""",
"""  const seams = grids.flatMap(grid => mrWantGrid(D, t, { grid })), sk = q => q.filter(x => !seams.some(s => Math.abs(x - s) < 1.5 * t - 1e-6)), kept = sk(out);
  if (!r.endSkip) return kept;
  /* 118E→118F：新規則連兩端的端料也算——末格淨寬 ≤ 10 cm 不放細分料，但合併後那一格中心距不得超過 450（每端最多拿 1 支）。
     同一對端料之間可能有好幾組細分規則（交錯排＋短料：每種板縫各一組，料排在同一排），照 grids 的順序合起來當一排料看，
     每組規則都算出同一個結果，再各自拿掉屬於自己的那支（frameBuild 的 midZ 與 applyModRules 一致） */
  const J = []; [...grids.flatMap(grid => sk(mrWantGrid(D, t, { ...r, grid, seamSkip: false, endSkip: false }))), ...kept].forEach(x => { if (!J.some(z => Math.abs(z - x) < t - 0.05)) J.push(x); });
  const keep = mrEndSkip(D, t, J, seams), gone = J.filter(x => !keep.includes(x));
  return kept.filter(x => !gone.some(z => Math.abs(z - x) < t - 0.05));""")
# ── (3) 參數骨架的格內模數 ──
R("const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids) : mrWant(D, t, r.module, r.within))",
  "const want = aux ? [] : (r.grid ? mrWantGrid(D, t, r, grids) : r.endSkip && r.within ? mrEndSkip(D, t, mrWant(D, t, r.module, r.within), used) : mrWant(D, t, r.module, r.within))")
R("...(o.sub ? mrWant(2 * e, tB, o.sub, mods[0]) : [])",
  "...(o.sub ? (mm => mrEndSkip(2 * e, tB, mrWant(2 * e, tB, o.sub, mods[0]).filter(x => !mm.some(u => Math.abs(u - x) < tB - 0.05)), mm))(mods.flatMap(M => mrWant(2 * e, tB, M))) : [])")
#   （順便：midZ 原本沒扣掉和主模數料重疊的格內料——applyModRules 會被 used 濾掉；e69bc5b 起就有的小差異，例 L3700 mods1830 sub360 多預估 1 支，一起改成一致）
R("if (r.grid) { r.seamSkip = true; r.endSkip = true; }",
  "if (r.grid) { r.seamSkip = true; r.endSkip = true; } else if (r.within) r.endSkip = true;")
# ── (4) hgrSpots：端格不套 ew ──
R(".map(ew).map((w, i, a) =>", ".map((w, i, a) => (i === 1 || i === a.length - 1 ? w : ew(w))).map((w, i, a) =>")
R("{ const ex = PC.slice(1).map((v, i) => (v - PC[i]) - ew(v - PC[i])).sort((a, b) => b - a);",
  "{ const ex = PC.slice(1).map((v, i, a) => (i === 0 || i === a.length - 1 ? 0 : (v - PC[i]) - ew(v - PC[i]))).sort((a, b) => b - a);")
R("/* 118A：數格子。W(v)", "/* 118A／118F：數格子（端格照實際長度，不套 ew）。W(v)")
# ── (5) hgrSpots：端格比一般格寬（細分料被省掉）時，規劃橫臂排不開的替代方案時，多一個候選位置：從內側副骨量一般格的一半（等於原本那支細分料還在時那一格的中間）。
#        只加在 plan（貪婪挑法橫臂排不開才用），貪婪挑法本身不變；位置與副骨的距離＝一般格的一半，豎臂加一把槍的空間和一般格中間相同。
R("{ const plan = HA => { const dmA = HA / 2 - aW / 2,",
  "{ const cX = (() => { const n = PC.length, x = [...cand]; if (n >= 3 && cell >= minW - 0.01) { if (PC[1] - PC[0] > cell + 0.5) x.push(PC[1] - cell / 2); if (PC[n - 1] - PC[n - 2] > cell + 0.5) x.push(PC[n - 2] + cell / 2); } return [...new Set(x)].sort((a, b) => a - b); })(); /* 118F：端格比一般格寬時，從內側副骨量半格多一個候選 */\n"
  "        const plan = HA => { const cand = cX, dmA = HA / 2 - aW / 2,")
#        另外：交錯排時主骨兩側各是一排副骨（兩種板縫），hgrSpots 用「副骨比較多的那一側」數格子；端料規則在其中一側少一支料就會讓選邊翻過去，
#        改用另一側的格子排，有時 450 排不開。改法：這一側只能排 400、另一側也有副骨時，再用另一側試一次；另一側能排 450、格子大小一樣、吊筋不比較多，就用另一側。
R("function hgrSpots(ch, subs) {", "function hgrSpots(ch, subs, sdF) {")
R("sd = nP >= subs.length - nP ? 1 : -1,", "sd = sdF || (nP >= subs.length - nP ? 1 : -1),")
R("  return { ts, cell, wide, arms, ha, ends, gl };\n}",
  "  /* 118F：這一側只能排 400 → 用另一側的副骨再試一次（交錯排兩側格子不同；另一側能排 450、格子一樣大、吊筋不比較多才換） */\n"
  "  if (!sdF && ha === 400 && subs.some(x => x.s === -sd)) { const o = hgrSpots(ch, subs, -sd); if (o.ha === 450 && o.wide === wide && o.cell !== null && Math.abs(o.cell - cell) < 1 && o.ts.length <= ts.length) return o; }\n"
  "  return { ts, cell, wide, arms, ha, ends, gl };\n}")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118F ok')
