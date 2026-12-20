# 120F：第二十三輪全路徑巡檢（2026-12-20，雲端 Playwright，線上 7b15412595facb60）中度問題。
#   (1) 拉伸會穿進牆、樓板：25mm 內吸住，拉過頭 35mm 就穿過去（端點 Z -792、牆面 -757）；打 800 Enter 穿過後牆 593mm、沒有警告。
#       原因：119S 的「頂到為止」只看料和板材；現場的牆、樓板、樑、柱只有 A2b 的 25mm 吸附。
#       → 現場物件（沒隱藏的）也當障礙，和料一樣：拉過頭停在頂到的位置、打數字先提示「會撞到牆」並夾住；按住 Alt 不吸也不擋；往內縮短不擋；已經穿進去的不卡。
#       （119S 測試 14 原本記「柱子照舊可以穿過去」只是記錄當時行為，不是使用者的決定；這次改成停在柱子。）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# (1) 拉伸：現場物件也擋
R(""".filter(x => !mine.has(x.d) && !later.has(x.d.stepId) && Array.isArray(x.d.pos)).map(x => ({ x, b: p110Box(x.kind, x.d) }));""",
  """.filter(x => !mine.has(x.d) && !later.has(x.d.stepId) && Array.isArray(x.d.pos)).map(x => ({ x, b: p110Box(x.kind, x.d) })).concat(stSiteObs(item)); /* 120F 現場的牆、樓板、樑、柱也擋 */""")
R("""const t = stSweep(A, stObb(x.kind, x.d), u);""", """const t = stSweep(A, x.kind === 'site' ? stSiteObb(x.d) : stObb(x.kind, x.d), u);""")
R("""best = { d: Math.floor(d + 0.05), name: x.d.name || '' };""", """best = { d: Math.floor(d + 0.05), name: x.kind === 'site' ? p110SiteName(x.d, a, sgn) : (x.d.name || ''), site: x.kind === 'site' };""")
R("""st.woodCut = req > w.d + 0.5; st.snapTo = ST_WOOD; st.snapD = w.d; return r;""", """st.woodCut = req > w.d + 0.5; st.snapTo = stStopNm(w); st.snapD = w.d; return r;""")
R("""    st.delta = v; st.woodCut = cut; st.snapTo = ST_WOOD; st.snapD = w.d; stDraw(); stTipShow();""", """    st.delta = v; st.woodCut = cut; st.snapTo = stStopNm(w); st.snapD = w.d; stDraw(); stTipShow();""")
R("""會撞到${ST_WOOD}：按 Enter""", """會撞到${stStopNm(w)}：按 Enter""")
R("""st.note = '前面有料擋住，停在頂到的位置';""", """st.note = `前面有${stWoodOf()?.site ? stWoodOf().name : '料'}擋住，停在頂到的位置`;""")
R("""const s = stSnapSite(getCurrentItem(), st.plan.rows, st.a, st.sgn, st.delta); if (!s) return; const d0 = st.delta, v = stClamp(s.d);""",
  """const s = stSnapSite(getCurrentItem(), st.plan.rows, st.a, st.sgn, st.delta); if (!s) return; const d0 = st.delta, cut = st.woodCut, v = stClamp(s.d); st.woodCut = cut; /* 120F 吸到牆時保留「拉過頭被擋住」 */""")
R("""const ST_WOOD = '旁邊的料';\n""", """const ST_WOOD = '旁邊的料';
/* 120F 現場物件當拉伸的障礙：沒隱藏、有尺寸的方塊（現場物件不旋轉） */
function stSiteObs(item) { return (item?.site || []).filter(x => !x.hide && Array.isArray(x.size) && Array.isArray(x.pos)).map(d => ({ x: { kind: 'site', d }, b: { min: d.pos.map((v, k) => v - d.size[k] / 2), max: d.pos.map((v, k) => v + d.size[k] / 2) } })); }
function stSiteObb(d) { return makeObb(d.pos, [0, 0, 0], d.size[0] / 2, d.size[1] / 2, d.size[2] / 2); }
const stStopNm = (w) => w && w.site ? w.name : ST_WOOD;
""")

# (2) 尺寸線（固定點、備忘同理）只跟著「同一步或更早步驟」的料走：
#     報告：3-1 量了 200 的尺寸線，3-2 放一片背面貼在量的面上的板子再移動 → 端點跟著板子跑，變成 17。
#     3-1 的標註畫面上看不到 3-2 的東西，不可能是量在它身上。
R("""  const look = (k, id, d) => { const o = c.P.get(k + id); if (!o || !ownSame(o.dm, ownDims(k, d)) || (ownSame(o.pos, d.pos) && ownSame(o.rot, d.rot || [0, 0, 0]))) return; mv.push({ on: ownBox(k, d, o), T: poseT(o, d) }); };""",
  """  const SI = (sid) => (item.assemblySteps || []).findIndex(s => s.id === sid), may = (x, sid) => { const a = SI(sid); return a < 0 || x.si < 0 || x.si <= a; }; /* 120F 只跟同一步或更早步驟的料 */
  const look = (k, id, d) => { const o = c.P.get(k + id); if (!o || !ownSame(o.dm, ownDims(k, d)) || (ownSame(o.pos, d.pos) && ownSame(o.rot, d.rot || [0, 0, 0]))) return; mv.push({ on: ownBox(k, d, o), T: poseT(o, d), si: SI(d.stepId) }); };""")
R("""const m = mv.find(x => x.on(o)); if (!m) return; f.pos = m.T(o);""", """const m = mv.find(x => may(x, f.stepId) && x.on(o)); if (!m) return; f.pos = m.T(o);""")
R("""const m = mv.find(x => x.on(o)); if (m) { t.pos = m.T(o); n++; } });""", """const m = mv.find(x => may(x, t.stepId) && x.on(o)); if (m) { t.pos = m.T(o); n++; } });""")
R("""const m = mv.find(x => x.on(o[i])); if (m) { d[k] = m.T(o[i]); n++; } });""", """const m = mv.find(x => may(x, d.stepId) && x.on(o[i])); if (m) { d[k] = m.T(o[i]); n++; } });""")

# (4) 選整組後方向鍵：模數連動的橫撐留在原地（報告：Shift+→ 主料動了，5 支橫撐沒動，提示要先解除連動）。
#     整條規則（主料、頭尾、中間）都在選取裡＝整組一起平移，規則的相對關係不變 → 一起動。只選到一部分才照舊鎖住。
R("""const lock = L.filter(r => r.kind === 'wood' && mrRailsLock(it, r.id)); return { go: L.filter(r => !lock.includes(r)), lock }; }""",
  """const S = new Set(L.filter(r => r.kind === 'wood').map(r => r.id)), whole = (id) => (it.modRules || []).filter(r => r && (r.rails || []).length && (r.first === id || r.last === id || (r.mids || []).includes(id))).every(r => [r.first, r.last, ...r.rails, ...(r.mids || [])].filter(Boolean).every(x => S.has(x) || !getObjectData(it, { kind: 'wood', id: x }))); /* 120F 整組都選了：一起動 */
  const lock = L.filter(r => r.kind === 'wood' && mrRailsLock(it, r.id) && !whole(r.id)); return { go: L.filter(r => !lock.includes(r)), lock }; }""")

R("""const it = getCurrentItem(), lk = bd.group.filter(x => x.r.kind === 'wood' && mrRailsLock(it, x.r.id)); if (!lk.length) return;""",
  """const it = getCurrentItem(), LK = new Set(mrLockSplit(bd.group.map(x => x.r)).lock.map(r => r.id)), lk = bd.group.filter(x => x.r.kind === 'wood' && LK.has(x.r.id)); if (!lk.length) return; /* 120F 整組都在拖：一起動 */""")
R("""const it = getCurrentItem(); lk = bd.group.filter(x => x.r.kind === 'wood' && mrRailsLock(it, x.r.id));""",
  """const LK = new Set(mrLockSplit(bd.group.map(x => x.r)).lock.map(r => r.id)); lk = bd.group.filter(x => x.r.kind === 'wood' && LK.has(x.r.id));""")
R("""lock = appState.selectedObjs.filter(r => r.kind === 'wood' && mrRailsLock(it, r.id)); if (!lock.length) return;""",
  """lock = mrLockSplit(appState.selectedObjs).lock; if (!lock.length) return; /* 120F 整組都選了：gizmo 一起動 */""")

s = s.replace('/* ── 120E end ── */\n', '/* ── 120E end ── */\n/* ── 120F end ── */\n', 1) if '/* ── 120F end ── */' not in s else s
open(p, 'w', encoding='utf-8').write(s)
print('post120F ok')
