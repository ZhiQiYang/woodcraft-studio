# 119S：使用者在 5eb9056 版實測回報兩個問題（4m×3m 房間，後牆上方一支「RC 樑」貼著後牆）
#  問題 1 貼牆放料：游標指在後牆有樑的那一段，預覽變成一支貼著樑（或樑背面、牆外側）的料，長度取樑全長、高度夾在樑的範圍
#    原因：wNow 用「高 > 薄邊」判斷牆，樑 500 > 300 也算牆；wlPick 只挑 .wall 的面，就把樑的面當成牆
#    做法：(a) 名稱有「樑／梁」的現場物件不算貼牆放料的牆（和 p110SiteName、roomBox、siteFit 一樣只看名稱；
#              不用「懸空長條」幾何猜測：門楣、隔間牆上方的牆段也是懸空長條，t105c 就有一段沒名字的門楣要當牆用）
#              wlPick 判斷室內外時整個不看樑（樑擋在牆前面，不會讓後面那道牆被當成「牆體裡面」）
#          (b) 射線先碰到樑：略過樑，用同一條射線後面那道真正的牆（室內面），左右照舊撐到兩邊的牆
#          (c) 水平：沒鎖定高度、料會撞到正上方的樑 → 頂面貼樑底（提示「頂到樑底」）；已鎖定（含打的數字）又會撞到 → 顯示放不下的理由，不穿進樑
#          (d) 直立：游標點在樑那一段，起算點改在樑底下，照舊從地板頂到樑底
#          只改貼牆放料用到的判斷（wNow 多帶 beam 旗標，wall 定義不動），拖曳、放料、複製、wEncl/wInner/wStop/wPush 不受影響
#  問題 2 拉伸：端面只會吸現場物件，旁邊的料直接穿過去
#    做法：拉長（往外）時，算出每一支會動／變長的料的前端面，到前方「側向有重疊」的料（角材、板材）的距離，取最近的；
#          拉過頭就停在頂到的位置，25mm 內吸過去，提示「頂到旁邊的料」（工具提示、底部列一致）；按住 Alt 不吸也不擋。
#          不算障礙：這次一起動／變長的料、已經重疊的料、後面步驟（畫面上看不到）的料；縮短（往內）不擋。
#          打數字／底部列輸入超過頂到的位置：夾在頂到的位置，打字時先提示、完成時說明「前面有料擋住，停在頂到的位置」。
#  對抗審查後補：
#    - 樑的判斷：「＋ RC 樑」、匯入的樑（kind beam）記 beam:1（讀檔驗證保留），改名、英文名稱都認得；沒有記號才看名稱，名稱有牆、柱的不算樑
#    - 按住 Alt 可以直接貼樑的側面（包樑）；游標在樑上沒按 Alt 時提示「放在後面的牆，要貼樑側面按住 Alt」
#    - 直立：從樑往下移後落在樑下的料裡，繼續移到那支料底下（從地板頂到那支料）
#    - 拉伸：只有往外拉才吸旁邊的料（A2b 吸牆柱樑也一樣：往內縮短、還沒動不往外吸）；夾住後重算續接／上限說法；
#      放開 Alt 再打數字、按 Enter 照樣會擋；障礙用實際方塊（分離軸）算，斜放的料不再用外框
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# ── 問題 1 ──
# wNow：多帶 beam（wall 不變）；判斷用的函式放在 105 區段裡（t105c 會整段抽出來跑）
R("/* 目前看得到的現場環境方塊 */\nfunction wNow() {", "/* 119S 樑：「＋ RC 樑」或匯入的樑會記 beam（改名也不會失效）；沒有記號時看名稱有「樑／梁」，但「樑下隔間牆」「樑柱」這種名稱裡有牆、柱的不算。貼牆放料不把它當牆 */\nfunction wBeamSite(x) { const n = x?.name || ''; return !!x?.beam || (/樑|梁/.test(n) && !/牆|柱/.test(n)); }\n/* 目前看得到的現場環境方塊 */\nfunction wNow() {")
# beam 記號：「＋ RC 樑」、匯入（spImport 的 kind 'beam'）都記；讀檔驗證時保留（和 room／imp／hide 同處）
R(": type === 'beam' ? { name: 'RC 樑', size: [wide, 500, 300]", ": type === 'beam' ? { name: 'RC 樑', beam: 1, size: [wide, 500, 300]")
R("if (c.id != null && hidden.has(c.id)) bx.hide = 1; solidsOut.push(bx);", "if (c.id != null && hidden.has(c.id)) bx.hide = 1; if (c.kind === 'beam') bx.beam = 1; solidsOut.push(bx);")
R("...(b.hide ? { hide: 1 } : {}) }; }), skipped: fin(), notes, center };", "...(b.hide ? { hide: 1 } : {}), ...(b.beam ? { beam: 1 } : {}) }; }), skipped: fin(), notes, center };")
R("imp: 1, ...(b.hide ? { hide: 1 } : {}) }))", "imp: 1, ...(b.hide ? { hide: 1 } : {}), ...(b.beam ? { beam: 1 } : {}) }))")
R("...(x.room ? { room: 1 } : {}), ...(x.imp ? { imp: 1 } : {}),", "...(x.room ? { room: 1 } : {}), ...(x.imp ? { imp: 1 } : {}), ...(x.beam ? { beam: 1 } : {}),")
R("filter(Boolean).map(x => ({ id: x.id, wall: x.size[1] > Math.min(x.size[0], x.size[2]), min:", "filter(Boolean).map(x => ({ id: x.id, beam: wBeamSite(x), wall: x.size[1] > Math.min(x.size[0], x.size[2]), min:")
# wlPick：樑整個不看（不能當牆、也不影響室內外判斷）→ 射線穿過樑，拿到後面那道牆的室內面
R("function wlPick() {\n  const B = wNow(), raw = wRaw().filter(h => h.face && Math.abs(h.face.normal.y) < 0.5 && B.find(b => b.id === h.object.userData.site)?.wall); wl.many = 0; if (!raw.length) return null; if (wAlt) return raw[0];",
  "function wlPick() {\n  const A = wNow(), B = A.filter(b => !b.beam), all = wRaw().filter(h => h.face && Math.abs(h.face.normal.y) < 0.5), wOf = (h) => A.find(b => b.id === h.object.userData.site), isB = (h) => !!wOf(h)?.beam, raw = all.filter(h => B.find(b => b.id === h.object.userData.site)?.wall);\n"
  "  /* 第二輪：看得到的面＝朝相機，而且是室內那一面。牆照沒按 Alt 的判斷（wFaceOk）；樑用其他全部的方塊判斷（埋在牆裡、貼著牆的那幾面不算）。\n"
  "     樑自己不算：樑高 > 厚，wall＝true，算進去會變成「圍住自己背面」的牆，開放房間（少一面牆、天花）時樑正面就被當成室外面、包不了樑\n"
  "     正交前視圖時射線第一個碰到的是前牆外表面，不能拿來貼，也不能拿來判斷「游標在樑上」 */\n"
  "  const seen = (h) => { if (!(h.face.normal.dot(raycaster.ray.direction) < 0)) return false; if (isB(h)) { const W = wOf(h), a = wAx(h.face.normal); return wInner(A.filter(b => b !== W), W, a, Math.sign(h.face.normal.getComponent(a)) || 1, wArr(h.point)); } return raw.includes(h) && wFaceOk(B, h); }, h0 = all.find(seen);\n"
  "  wl.many = 0; wl.beamHit = false; wl.beamNear = !!h0 && isB(h0);\n"
  "  if (wAlt && h0) { wl.beamHit = isB(h0); return h0; } /* 按住 Alt：直接貼游標指的那一面（第一個看得到的室內面），樑的側面也可以（包樑）；一面都沒有時照沒按 Alt 的方式找。\n     注意：貼牆放料的 Alt 只用來包樑，不能貼牆的外表面（和第 105 節其他工具「Alt 可以碰外側」不同） */ if (!raw.length) return null;")
# 開工具：只有樑、沒有牆 → 照舊提示先加牆
R("if (!(item.site || []).some(x => !x.hide && x.size[1] > Math.min(x.size[0], x.size[2]))) { showToast('這個工項還沒有牆", "if (!(item.site || []).some(x => !x.hide && x.size[1] > Math.min(x.size[0], x.size[2]) && !wBeamSite(x))) { showToast('這個工項還沒有牆")
# wlCalc：吸附高度的說法分清楚樑和天花
R("(item.site || []).filter(x => x !== sx && !x.hide).map(box).forEach(b => { tryY(b.min[1] - V, '頂面貼天花'); tryY(b.max[1], '放在它上面'); });",
  "(item.site || []).filter(x => x !== sx && !x.hide).forEach(x => { const b = box(x), bm = wBeamSite(x); tryY(b.min[1] - V, bm ? '和樑底同高' : '頂面貼天花'); tryY(b.max[1], bm ? '放在樑上面' : '放在它上面'); });")
# wlCalc：正上方有樑 → 放到樑底下／鎖定高度撞到就說放不下
R("const nlo = Math.min(p0, p0 + ns * T), nhi = Math.max(p0, p0 + ns * T), tc = h.point.getComponent(ta); let lo = W.min[ta], hi = W.max[ta], blocked = false;\n",
  "const nlo = Math.min(p0, p0 + ns * T), nhi = Math.max(p0, p0 + ns * T), tc = h.point.getComponent(ta); let lo = W.min[ta], hi = W.max[ta], blocked = false;\n"
  "  { const r = wlBeamY((item.site || []).filter(x => x !== sx && !x.hide && Array.isArray(x.size) && wBeamSite(x)).map(box), na, nlo, nhi, ta, tc, yb, V, W.min[1], wl.h != null); if (r.bad) return { bad: r.bad }; if (r.n) { yb = r.y; snapN = r.n; } }\n")
# 純計算（放在 wlCalc 和 wlBoxes 中間，t105c 抽 wlCalc～wlShow 時會一起帶到）
R("function wlBoxes(c) {", r"""/* 119S 水平貼牆：bs＝樑的方塊；料在 na 軸 nlo～nhi、ta 軸游標 tc、高度 yb～yb+V。回傳 { y, n } 或 { bad } */
function wlBeamY(bs, na, nlo, nhi, ta, tc, yb, V, ymin, locked) {
  const r1 = (v) => Math.round(v * 10) / 10, over = bs.filter(b => b.max[na] > nlo + 0.5 && b.min[na] < nhi - 0.5 && b.min[ta] < tc - 0.5 && b.max[ta] > tc + 0.5), hit = (y) => over.filter(b => b.max[1] > y + 0.5 && b.min[1] < y + V - 0.5);
  let hs = hit(yb); if (!hs.length) return { y: yb, n: over.some(b => Math.abs(b.min[1] - (yb + V)) < 0.6) ? '頂到樑底' : '' };
  if (locked) { const bot = Math.min(...hs.map(b => b.min[1])); return { bad: `放不下：離地 ${r1(yb)} 會撞到樑（樑底離地 ${r1(bot)} mm），高度要在 ${r1(bot - V)} 以下` }; }
  let y = yb; for (let i = 0; i < 8 && hs.length; i++) { y = Math.min(...hs.map(b => b.min[1])) - V; hs = hit(y); }
  if (hs.length || y < ymin - 0.5) return { bad: '樑下面的空間放不下這支料' };
  return { y: r1(y), n: '頂到樑底' };
}
/* 119S 直立貼牆：游標點在樑那一段（點到的是樑後面的牆），起算點改到樑底下，照舊從地板頂到樑底 */
function wlBeamPt(item, sx, pt, na, ns, T) {
  const box = (x) => ({ min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) }), W = box(sx), p0 = ns > 0 ? W.max[na] : W.min[na], nlo = Math.min(p0, p0 + ns * T), nhi = Math.max(p0, p0 + ns * T), ta = na === 0 ? 2 : 0, q = [...pt];
  const bs = (item.site || []).filter(x => x !== sx && !x.hide && Array.isArray(x.size) && wBeamSite(x)).map(box);
  const at = (b) => b.max[na] > nlo + 0.5 && b.min[na] < nhi - 0.5 && b.min[ta] < q[ta] && b.max[ta] > q[ta] && b.min[1] < q[1] + 0.5 && b.max[1] > q[1]; let moved = false, parts = null;
  for (let i = 0; i < 16; i++) { let b = bs.find(at);
    /* 從樑往下移之後落在樑下已經放好的料（例如樑下的頂料）裡：繼續移到那支料底下，從地板頂到那支料 */
    if (!b && moved) { parts ||= (item.assemblyItems || []).map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean); b = parts.find(at); }
    if (!b) break; q[1] = b.min[1] - 1; moved = true; }
  return q;
}
function wlBoxes(c) {""")
R("return wlVertCore(item, sx, [h.point.x, h.point.y, h.point.z], na, Math.sign(h.face.normal.getComponent(na)) || 1, raw, wl.flip);",
  "const ns = Math.sign(h.face.normal.getComponent(na)) || 1;\n  return wlVertCore(item, sx, wlBeamPt(item, sx, [h.point.x, h.point.y, h.point.z], na, ns, wl.flip ? Math.max(raw.w, raw.h) : Math.min(raw.w, raw.h)), na, ns, raw, wl.flip);")

# ── 問題 2 ──
JS = r"""
/* ── 119S 拉伸遇到旁邊的料：吸住、頂到為止（按住 Alt 不吸也不擋） ── */
/* 純計算：plan＝拉伸計畫（rows 裡的料一起動／變長，不算障礙）、a／sgn＝方向。回傳最近的 { d（還能拉多少）, name } 或 null */
function stWoodStop(item, plan, a, sgn) {
  if (!item || !plan?.rows?.length) return null; const mine = new Set(plan.rows.map(r => r.d)), later = p110Later(item);
  const obs = (item.assemblyItems || []).map(d => ({ kind: 'wood', d })).concat((item.extraLayers || []).map(d => ({ kind: 'layer', d }))).filter(x => !mine.has(x.d) && !later.has(x.d.stepId) && Array.isArray(x.d.pos)).map(x => ({ x, b: p110Box(x.kind, x.d) }));
  const lat = [0, 1, 2].filter(k => k !== a), out = (b) => sgn > 0 ? b.max[a] : -b.min[a], u = new THREE.Vector3(); u.setComponent(a, sgn); let best = null;
  plan.rows.forEach(r => { const b = p110Box(r.kind, r.d), o = out(b), cap = r.act === 'grow' ? r.cap : Infinity, A = stObb(r.kind, r.d);
    obs.forEach(({ x, b: q }) => { if (!lat.every(k => q.max[k] > b.min[k] && q.min[k] < b.max[k])) return; if ((sgn > 0 ? q.max[a] : -q.min[a]) < o - b.max[a] + b.min[a] - 0.5) return; /* 外框粗篩：側向碰不到、整支在後面 */
      const t = stSweep(A, stObb(x.kind, x.d), u); if (!t || t[1] <= 0.5 || t[0] < -0.5) return; /* 碰不到／在後面／已經重疊：不卡 */
      const d = Math.max(0, t[0]); if (d > cap + 0.05) return; /* 到規格上限前碰不到 */ if (!best || d < best.d) best = { d: Math.floor(d + 0.05), name: x.d.name || '' }; /* 取整數 mm：完成時長度會四捨五入成整數，不可以多出來 */ }); });
  return best;
}
/* 料 A（stObb）沿 u 平移 t 時和 B 相交的 t 範圍 [t0, t1]（分離軸）；碰不到回傳 null。斜放的料也照實際的方塊算，不用外框
   垂直於移動方向的軸要真的重疊 0.5mm 以上才算（只是貼著不算）；沿移動方向的接觸照實算（頂到＝剛好碰到） */
function stSweep(A, B, u) {
  const ax = [...A.ax, ...B.ax]; A.ax.forEach(p => B.ax.forEach(q => { const c = new THREE.Vector3().crossVectors(p, q); if (c.lengthSq() > 1e-8) ax.push(c.normalize()); }));
  const D = B.c.clone().sub(A.c); let t0 = -Infinity, t1 = Infinity;
  for (const L of ax) { const R = [0, 1, 2].reduce((s, i) => s + A.h[i] * Math.abs(A.ax[i].dot(L)) + B.h[i] * Math.abs(B.ax[i].dot(L)), 0), s = D.dot(L), v = u.dot(L);
    if (Math.abs(v) < 1e-6) { if (Math.abs(s) >= R - 0.5) return null; continue; }
    const lo = (s - R) / v, hi = (s + R) / v; t0 = Math.max(t0, Math.min(lo, hi)); t1 = Math.min(t1, Math.max(lo, hi)); if (t0 > t1) return null; }
  return [t0, t1];
}
const ST_WOOD = '旁邊的料';
function stWoodOf() { const p = st?.plan; if (!p || st.a < 0) return null; if (!('ws' in p)) p.ws = stWoodStop(getCurrentItem(), p, st.a, st.sgn); return p.ws; }
/* 按住 Alt 不擋：拖曳時記在 st.alt，放開 Alt（keyup）或打字的按鍵事件會把 wAlt 改回 false → 放開 Alt 再打數字、按 Enter 照樣會擋 */
const stAltNow = () => !!st?.alt && wAlt;
{ const _cl = stClamp;
  stClamp = function (v) {
    const req = v; v = _cl(v); st.woodCut = false; if (stAltNow() || !(v > 0)) return v; const w = stWoodOf(); if (!w || v <= w.d + 0.5) return v;
    const r = _cl(w.d); /* 用夾住後的長度重算「會自動續接」、上限的說法 */ st.woodCut = req > w.d + 0.5; st.snapTo = ST_WOOD; st.snapD = w.d; return r;
  };
  const _mv = stMove;
  stMove = function (e) {
    if (st) st.alt = wAlt = !!e.altKey && e.pointerType !== 'touch'; _mv(e); if (!st || st.stage !== 'drag' || st.a < 0 || e.altKey || !st.plan) return; const w = stWoodOf(); if (!w) return;
    if (st.snapTo && st.snapTo !== ST_WOOD && st.snapD != null && Math.abs(st.delta - st.snapD) < 0.6) return; /* 已經吸到更近的牆、柱、樑 */
    if (!(st.delta > 0) || st.delta < w.d - 25) return; /* 只有往外拉才吸；往內縮短、還沒動都不吸 */ const cut = st.woodCut, v = stClamp(w.d); if (Math.abs(v - w.d) > 0.5) return; /* 頂到的位置超過規格上限：照原本的 */
    st.delta = v; st.woodCut = cut; st.snapTo = ST_WOOD; st.snapD = w.d; stDraw(); stTipShow();
  };
  const _tip = stTipShow;
  stTipShow = function () { if (st?.typed) st.alt = false; /* 打得進數字＝沒按著 Alt（拉伸的按鍵監聽遇到 Alt 不收） */ _tip(); if (!st || st.stage !== 'drag' || st.a < 0 || !st.typed || stAltNow()) return; const w = stWoodOf(); if (!w) return;
    const abs = st.typed[0] === '=', tn = Number(abs ? st.typed.slice(1) : st.typed), rf = st.ref, dv = abs ? (rf ? tn - (rf.kind === 'wood' ? rf.d.length : rf.d[rf.key]) : NaN) : tn;
    if (isFinite(dv) && dv > w.d + 0.5) stTip.innerHTML += `<br><b style="color:#ffcf7a">會撞到${ST_WOOD}：按 Enter 會停在頂到的位置（+${Math.round(w.d)} mm）</b>`; };
  const _cm = stCommit;
  stCommit = function () { if (st && st.a >= 0 && st.woodCut && !st.note) st.note = '前面有料擋住，停在頂到的位置'; return _cm(); };
}
/* 第二輪：拉伸打數字超過頂到旁邊的料的位置時，游標旁的長度、件數、續接說法都照「按 Enter 之後真正的結果」（夾在頂到的位置） */
function stTipDv(v) { if (!st?.typed || !isFinite(v)) return v; const p = st.plan; v = Math.round(v); /* 和按 Enter 一樣：四捨五入、夾在規格上下限（縮短到不能再短 → 下限） */ if (p) { if (v > p.max) v = p.max; if (v < p.min) v = p.min; }
  if (!(v > 0) || stAltNow()) return v; const w = stWoodOf(); return w && v > w.d + 0.5 ? w.d : v; }
function stTipSp(dv) { const sp = (st?.plan?.rows || []).filter(r => r.act === 'grow' && r.raw && r.d.length + Math.min(dv, r.cap) > r.lim + 0.5); return { n: sp.length, lim: [...new Set(sp.map(r => r.lim))].join('、') }; }
/* 貼牆放料：樑平常不當牆；按住 Alt 可以直接貼樑的側面（包樑），提示寫清楚 */
{ const _s = wlShow;
  wlShow = function (e) { _s(e); const c = wl?.c; if (!c || c.bad) return;
    if (wl.beamHit) wlTip.innerHTML += '<br><b style="color:#ffcf7a">貼在樑的側面（按住 Alt）</b>'; else if (wl.beamNear) wlTip.innerHTML += '<br><span style="opacity:.7">游標在樑上：料放在後面的牆。要貼樑的側面（包樑）請按住 Alt</span>'; };
}
/* ── 119S end ── */
"""
R("const d = f - far, g = Math.abs(delta - d); if (g <= 25", "const d = f - far, g = Math.abs(delta - d); if (d > 0.5 && !(delta > 0)) return; /* 119S 往內縮短、還沒動：不往外吸 */ if (g <= 25")
R("/* ── 119R end ── */\n", "/* ── 119R end ── */\n" + JS)

# ── 第二輪（瀏覽器實測）──
# 拉伸游標旁提示：打的數字超過頂到旁邊的料的位置 → 長度用夾住後的（stTipDv）；件數、會自動續接也照同一個數字算（原本看拖曳位置 st.delta／st.spN）
R("dv = !st.typed || !isFinite(tn) || st.typed === '-' ? st.delta : (st.typed[0] === '=' ? (rf ? tn - (rf.kind === 'wood' ? rf.d.length : rf.d[rf.key]) : st.delta) : tn);",
  "dv = stTipDv(!st.typed || !isFinite(tn) || st.typed === '-' ? st.delta : (st.typed[0] === '=' ? (rf ? tn - (rf.kind === 'wood' ? rf.d.length : rf.d[rf.key]) : st.delta) : tn));")
R("<span style=\"color:#7be0b0\">■</span> ${g} 件${dv < 0 ? '變短' : '變長'}",
  "<span style=\"color:#7be0b0\">■</span> ${st.plan.rows.filter(r => r.act === 'grow' && (dv < 0 || r.cap > 0)).length} 件${dv < 0 ? '變短' : '變長'}")
R("(st.spN ? `<br><b style=\"color:#9cc4ff\">${st.spN} 支超過原料 ${st.spLim}mm，會自動續接（對接＋補強料）</b>` : '')",
  "((q) => q.n ? `<br><b style=\"color:#9cc4ff\">${q.n} 支超過原料 ${q.lim}mm，會自動續接（對接＋補強料）</b>` : '')(stTipSp(dv))")
# 第 105 節標頭：寫明貼牆放料的 Alt 例外（只包樑，不碰牆外側）
R("按住 Alt 才可以碰外側、穿過牆 ── */", "按住 Alt 才可以碰外側、穿過牆（貼牆放料例外：Alt 只用來貼樑的側面＝包樑，不貼牆的外表面，見 wlPick） ── */")
# 貼牆放料中按 H：只解鎖高度（貼牆放料自己的按鍵監聽處理），全域的 H（隱藏選取的物件）不要跟著跑、跳「請先選取物件」
#   全域監聽器註冊得比貼牆放料早（同在 window 捕獲階段），貼牆放料的 stopImmediatePropagation 擋不到它，所以由全域這邊先看工具狀態
R("    else if (k === 'h') { stop(); hideSelectedObjects(); }", "    else if (k === 'h' && !wl) { stop(); hideSelectedObjects(); } /* 第二輪：貼牆放料中 H＝解鎖高度，交給貼牆放料的監聽器 */")
open(p, 'w', encoding='utf-8').write(s)
print('post119S ok')
