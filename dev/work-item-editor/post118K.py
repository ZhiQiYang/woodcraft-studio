import io,sys
# 118K（2026-12-18）：118J 對抗審查補修
#  1 ② 總長／總寬打算式（例如 915-15）：118J 的基準記到算式字串，改主料走向時填回算式 → 產生失敗。基準改記計算後的數字（和 evalNumField 同一套算法，不改欄位、不跳提示）。
#  2 ① 吊筋歸屬：一支豎臂同時符合要刪那套和要留那套的主骨（共線、原地複製後才對原套加吊筋）時不看「最晚產生」，退回碰觸規則（照舊刪）。
#     只有「整套連吊筋一起複製」能認出是複本的：找得到同一位移、貼著要刪那套主骨的原本那支豎臂，而且產生順序是 原本那支 → 複本主骨 → 這支。
#  3 ① 只取代一套：選出最符合的那套 S 後，候選裡和 S 在面上重疊的（複本、刻意疊加的）排除；和 S 不重疊、同樣被新骨架蓋住、符合同類條件的（同一個面分兩片做）一起取代。
#  4 ③ 手機選到補強料時 #sp-flip 不再疊在小條上：直向放到畫布上方（工具列下面）、可換行；橫向放到小條右邊。電腦版不動。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)
# 1
R("function spinRef(px) { const g = id => document.getElementById(px + id), s = g('-spin'), l = g('-l'), w = g('-w'); if (s && l && w && s.dataset) { s.dataset.refL = String(l.value); s.dataset.refW = String(w.value); s.dataset.refSpin = String(s.value); } }\n",
  "function spinRef(px) { const g = id => document.getElementById(px + id), s = g('-spin'), l = g('-l'), w = g('-w'), nv = v => { let t = String(v); try { t = (typeof halfNum === 'function' ? halfNum(t) : t).trim().replace(/^(-?\\d{1,3}(?:,\\d{3})+)(\\.\\d+)?$/, (m, a, b) => a.replace(/,/g, '') + (b || '')); const raw = t.replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/^=/, ''); if (raw && !/^-?\\d*\\.?\\d+$/.test(raw) && /^[\\d\\s.+\\-*/()]+$/.test(raw)) { const n = Function(`\"use strict\";return (${raw})`)(); if (Number.isFinite(n)) return String(Math.round(n * 100) / 100); } } catch {} return t; }; if (s && l && w && s.dataset) { s.dataset.refL = nv(l.value); s.dataset.refW = nv(w.value); s.dataset.refSpin = String(s.value); } } // 118K：打算式（915-15）時基準記計算後的數字（和 evalNumField 同一套算法），不記算式字串\n")
# 2
R("      HL.forEach(h => hOwn.set(h, hPk(h, ow, (m, b) => tch(b, m, 1) && Math.abs(b.min[1] - m.min[1]) <= 1.5)));",
  "      // 118K：豎臂同時符合要刪那套和要留那套的主骨（共線、原地複製後才對原套加吊筋）→ 不看產生先後，退回碰觸規則（照舊刪）。只有整套連吊筋一起複製的才認得出是複本那套：找得到原本那支豎臂（貼著要刪那套的某支主骨 d，而這支主骨 k 正好是 d 平移同一個位移），而且先有原本那支、再有複本主骨、最後才有這支\n"
  "      const hF = (m, b) => tch(b, m, 1) && Math.abs(b.min[1] - m.min[1]) <= 1.5; HL.forEach(h => { const b = OB.get(h.instanceId), c = ow.filter(x => OB.get(x.instanceId) && hF(OB.get(x.instanceId), b)), cd = c.filter(x => Wd.has(x.instanceId)), ck = c.filter(x => !Wd.has(x.instanceId)); if (!cd.length || !ck.length) { hOwn.set(h, hPk(h, ow, hF)); return; } const i = oiD.get(h.instanceId), tw = ck.find(k => oiD.get(k.instanceId) < i && HL.some(h2 => { if (h2 === h || !(oiD.get(h2.instanceId) < oiD.get(k.instanceId))) return false; const v = h.pos.map((x, n) => x - h2.pos[n]); return ow.some(d => Wd.has(d.instanceId) && d.pos.every((x, n) => Math.abs(x + v[n] - k.pos[n]) < 1) && hF(OB.get(d.instanceId), OB.get(h2.instanceId))); })); hOwn.set(h, tw || null); });")
# 3
R("    const C0 = G.filter(isCeil), C1 = C0.filter(flat), CS = C1.length ? [fbBest(C1, 1)] : C0.length ? [fbBest(C0, 1)] : [], FL = CS.length ? [] : G.filter(flat); // 118I：天花規則一次只認一套\n"
  "    const DG = CS.length ? CS : FL.length ? [fbBest(FL, nAx)] : [];",
  "    // 118K：選出最符合的那套後，和它在面上重疊的（複本、刻意疊加的）留著；不重疊、同樣被新骨架蓋住、條件相同的（同一個面分兩片做）一起取代\n"
  "    const fbPick = (L, n) => { const pa = [0, 1, 2].filter(k => k !== n), ov = (a, b) => pa.every(k => Math.min(a.B.max[k], b.B.max[k]) - Math.max(a.B.min[k], b.B.min[k]) > 1), out = []; let Rm = L.slice(); while (Rm.length) { const b = fbBest(Rm, n); out.push(b); Rm = Rm.filter(g => g !== b && !out.some(x => ov(x, g))); } return out; };\n"
  "    const C0 = G.filter(isCeil), C1 = C0.filter(flat), CS = C1.length ? fbPick(C1, 1) : C0.length ? fbPick(C0, 1) : [], FL = CS.length ? [] : G.filter(flat); // 118I：天花規則一次只認一套\n"
  "    const DG = CS.length ? CS : FL.length ? fbPick(FL, nAx) : [];")
# 4
R("#sp-flip b{margin:0 2px;color:#ffd08a}\n",
  "#sp-flip b{margin:0 2px;color:#ffd08a}\n"
  "/* 118K：手機的小條在畫布下方（bottom:182px），換面列放下面會疊在小條第二排上。直向改放畫布上方、工具列下面，可換行；橫向小條在左下，換面列放右下、不跨進小條那一塊 */\n"
  "body.phone-ui #sp-flip{left:8px;right:8px;top:92px;bottom:auto;transform:none;white-space:normal;flex-wrap:wrap;row-gap:6px}\n"
  "body.phone-ui #sp-flip>span{flex:1 1 100%}\n"
  "body.phone-ui.land-ui #sp-flip{left:auto;top:auto;bottom:52px;max-width:calc(100% - 340px)}\n")
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118K ok')
