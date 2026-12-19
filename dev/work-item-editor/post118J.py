import io,sys
# 118J（2026-12-18）：118I 對抗審查補修
#  A ①「取代舊的那套」只取代一套：最符合新骨架位置的那一套（面上重疊面積最大；一樣時離新骨架最近〔天花＝高度最接近〕；再一樣時取最早產生的）。
#     Ctrl+D（同高度 +60）、原地複製、「仍要再加一套」多做的那套都留著；牆、地板也一樣只取一套。確認框、取代後提示的支數只算那一套。
#  B ① 吊筋歸屬看幾何：豎臂貼著主骨側面、下端齊主骨底 → 屬於那支主骨那一套（好幾支都貼著時取排在它前面、最晚產生的那支）；
#     橫臂跟著上端齊平、貼著的豎臂（好幾支時取產生順序最靠近的那支：加吊筋時橫臂、豎臂一前一後）。
#     只刪要刪那一套的吊筋（複本只往下移 100～190mm，豎臂碰到原套主骨也不算）；找不到歸屬（舊資料、手動改過）才退回「碰到要刪的主骨」。
#  C ② 改主料走向：記住使用者最後一次填總長／總寬（或按做在房間的某一面、或程式一起改了長寬走向）時的 L、W、主料走向，
#     使用者改主料走向時，和記下的走向一樣就填回 L／W，不一樣就填 W／L（plBind 自動改走向不會讓之後的對調出錯）。打開視窗時以初始值當基準。
#  D ③ 手機小條有額外鈕時料名也靠左（.ip-main 是 grid 時 justify-items 由 place-items:center 繼承成置中）。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# A
R("    const C0 = G.filter(isCeil), C1 = C0.filter(flat), xzI = g => [0, 2].reduce((t, k) => t * Math.max(0, Math.min(g.B.max[k], NB.max[k]) - Math.max(g.B.min[k], NB.min[k])), 1), dyC = g => Math.abs((g.B.min[1] + g.B.max[1]) / 2 - (NB.min[1] + NB.max[1]) / 2), CS = C1.length ? C1 : C0.length ? [C0.reduce((a, b) => (xzI(b) > xzI(a) + 1 || (Math.abs(xzI(b) - xzI(a)) <= 1 && dyC(b) < dyC(a)) ? b : a))] : []; // 118I：天花規則一次只認一套（複本帶著 at＝ceil 也不會被一起刪）\n"
  "    const DG = G.filter(g => (g.ceil = CS.includes(g)) || flat(g)), CG = DG.filter(g => g.ceil);\n",
  "    // 118J：「取代舊的那套」只取代一套——面上重疊面積最大；一樣時離新骨架最近（天花＝高度最接近）；再一樣時取最早產生的。複本（Ctrl+D、原地複製）、刻意多加的那套都留著\n"
  "    const oiD = new Map(item.assemblyItems.map((q, i) => [q.instanceId, i])), fbBest = (L, n) => { const pa = [0, 1, 2].filter(k => k !== n), ar = g => pa.reduce((t, k) => t * Math.max(0, Math.min(g.B.max[k], NB.max[k]) - Math.max(g.B.min[k], NB.min[k])), 1), dn = g => Math.abs((g.B.min[n] + g.B.max[n]) / 2 - (NB.min[n] + NB.max[n]) / 2), i0 = g => Math.min(...g.w.map(q => oiD.has(q.instanceId) ? oiD.get(q.instanceId) : Infinity)); return L.reduce((a, b) => { const x = ar(b) - ar(a), y = dn(b) - dn(a); return x > 1 || (Math.abs(x) <= 1 && (y < -0.5 || (Math.abs(y) <= 0.5 && i0(b) < i0(a)))) ? b : a; }); };\n"
  "    const C0 = G.filter(isCeil), C1 = C0.filter(flat), CS = C1.length ? [fbBest(C1, 1)] : C0.length ? [fbBest(C0, 1)] : [], FL = CS.length ? [] : G.filter(flat); // 118I：天花規則一次只認一套\n"
  "    const DG = CS.length ? CS : FL.length ? [fbBest(FL, nAx)] : []; G.forEach(g => { g.ceil = CS.includes(g); }); const CG = DG.filter(g => g.ceil);\n")
# B
R("      // 掛在要刪的主骨上的吊筋：豎臂貼著主骨、橫臂貼著豎臂\n"
  "      const HG = old.filter(hg), DB = [...Wd].map(id => OB.get(id)).filter(Boolean), Hw = HG.filter(h => DB.some(b => tch(OB.get(h.instanceId), b, 1))); HG.forEach(h => { if (!Hw.includes(h) && Hw.some(x => tch(OB.get(h.instanceId), OB.get(x.instanceId), 1))) Hw.push(h); }); Hw.forEach(h => Wd.add(h.instanceId));\n",
  "      // 掛在要刪的主骨上的吊筋：豎臂貼著主骨、橫臂貼著豎臂\n"
  "      // 118J：先看每組吊筋屬於哪一套——豎臂貼著主骨側面、下端齊主骨底 → 那支主骨；橫臂 → 上端齊平、貼著的那支豎臂。只刪屬於要刪那一套的；找不到歸屬（舊資料、手動改過）才看有沒有碰到要刪的主骨\n"
  "      const HG = old.filter(hg), DB = [...Wd].map(id => OB.get(id)).filter(Boolean), hOwn = new Map(), hPk = (h, L, f, near) => { const b = OB.get(h.instanceId), c = L.filter(x => x !== h && OB.get(x.instanceId) && f(OB.get(x.instanceId), b)); if (!c.length) return null; const i = oiD.get(h.instanceId), j = x => oiD.get(x.instanceId), pre = c.filter(x => j(x) < i); return near ? c.reduce((a, x) => (Math.abs(j(x) - i) < Math.abs(j(a) - i) ? x : a)) : pre.length ? pre.reduce((a, x) => (j(x) > j(a) ? x : a)) : c.reduce((a, x) => (j(x) < j(a) ? x : a)); }, HL = HG.filter(h => /豎臂/.test(String(h.name || '')));\n"
  "      HL.forEach(h => hOwn.set(h, hPk(h, ow, (m, b) => tch(b, m, 1) && Math.abs(b.min[1] - m.min[1]) <= 1.5))); HG.forEach(h => { if (hOwn.has(h)) return; const l = hPk(h, HL, (x, b) => tch(b, x, 1) && Math.abs(b.max[1] - x.max[1]) <= 1.5, 1); hOwn.set(h, l ? hOwn.get(l) : null); });\n"
  "      const Hw = HG.filter(h => hOwn.get(h) ? Wd.has(hOwn.get(h).instanceId) : DB.some(b => tch(OB.get(h.instanceId), b, 1))); HG.forEach(h => { if (!hOwn.get(h) && !Hw.includes(h) && Hw.some(x => tch(OB.get(h.instanceId), OB.get(x.instanceId), 1))) Hw.push(h); }); Hw.forEach(h => Wd.add(h.instanceId));\n")
# C
R("document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-spin$/.exec(e.target?.id || ''); if (!m) return; const g = id => document.getElementById(m[1] + id); const l = g('-l'), w = g('-w'); if (l && w) { const t = l.value; l.value = w.value; w.value = t; } });\n",
  "document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-spin$/.exec(e.target?.id || ''); if (!m) return; const g = id => document.getElementById(m[1] + id); const l = g('-l'), w = g('-w'); if (l && w) { const r = e.target.dataset || {}; if (r.refL !== undefined && r.refW !== undefined && r.refSpin !== undefined) { const same = String(e.target.value) === r.refSpin; l.value = same ? r.refL : r.refW; w.value = same ? r.refW : r.refL; } else { const t = l.value; l.value = w.value; w.value = t; } } });\n"
  "/* 118J：記下「使用者最後一次填總長／總寬、按做在房間的某一面、或程式把長寬和走向一起改掉（做到樑邊）」時的 L、W、主料走向。只有作用的面自動改了走向（plBind）時不動，之後使用者改走向照這組填回 */\n"
  "function spinRef(px) { const g = id => document.getElementById(px + id), s = g('-spin'), l = g('-l'), w = g('-w'); if (s && l && w && s.dataset) { s.dataset.refL = String(l.value); s.dataset.refW = String(w.value); s.dataset.refSpin = String(s.value); } }\n"
  "{ const _pb = plBind; plBind = function (px) { _pb(px); spinRef(px); }; const _rb = rfBmSync; rfBmSync = function (px) { const g = id => document.getElementById(px + id), F = ['-l', '-w', '-spin'], v0 = F.map(k => g(k)?.value), k = _rb(px); if (F.some((q, i) => g(q)?.value !== v0[i])) spinRef(px); return k; };\n"
  "  document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-(?:l|w)$/.exec(e.target?.id || ''); if (m) spinRef(m[1]); }); document.addEventListener('click', (e) => { const b = e.target?.closest?.('[data-rf]'); if (b) spinRef(String(b.dataset.rf || '').split('|')[0]); }); }\n")
# D
R("body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) .ip-main{flex:1 0 100%}\n",
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) .ip-main{flex:1 0 100%}\n"
  "body.phone-ui #right-inspector.peek>.insp-peek:has(.ip-cyc,.ip-grp) .ip-main{justify-items:start}\n")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118J ok')
