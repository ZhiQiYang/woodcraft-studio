# 120A：Muse 第十八輪（2026-12-19，測 119X＝f8f7fa5dfc3837e4）。接在 post119X 之後套用。
#  1【中】上視圖拉近、從牆量建「距左牆 900」（旁邊已有「距左牆 600」）：畫布上看不到「距左牆 900」標籤，面板停在左邊蓋住左牆。
#     原因 a＝標籤固定放在線框的同一個角（直立線：遠端 8%、高 86%），平行的線靠近時標籤一定疊；119W ⑦「疊到就藏」照建立順序，
#            藏掉的正好是剛建的那條。上視圖拉近時那個角還可能在畫布外。
#     原因 b＝119W／119X 只避「線本身」；線是一條細線，面板擺在線的左邊就算讓開了，可是蓋住了量起的那面牆和中間那段距離。
#     → a：標籤疊到（或在畫布外）時先沿著線框換位置（沿線方向、再換高度），全部試過都疊才藏；剛建的線優先放（排在選取、懸停之後）。
#       沒有疊、在畫布內的標籤位置不變。
#     → b：從牆量剛建好的線（記有 wid／d／sg）：面板另外避開「那面牆＋牆到線這一段」在畫面上的範圍；放不下照 119W 收成小條。
#  2【低】多選後沒先移到箭頭上、直接按綠色箭頭尖端往上拖 → 變成拖料身（地板上拖、吸牆）。
#     原因＝119X 的「看得到的把手」只認游標 3px 內；圓錐尖端是一個點，按在尖端或箭頭邊上 4～8px 就不算 → 讓給拖料身。
#     → 改成 9px 內（3／6／9px 各 8 個方向）。箭頭是細線，料身大部分照樣直接拖整組。
#  不改（寫進 SSOT）：
#  - 第 5 項「2 件原本貼牆的料現在離開「後牆」了」：只在打數字移動時提示（拖曳中打距離、多選面板的整組平移），滑鼠拖放本來就不提示，
#    瀏覽器實測拖曳中打 800 Enter 提示正確。第十八輪提示詞要測試員用滑鼠拖，是提示詞寫錯，下一輪改測法。
#  - 第 7 項浮字：Muse 已讀到完整寫法「11 支料＋10 個固定點」（title），截圖拍不到瀏覽器原生提示框，屬工具限制。
#  - 第 6 項骨架往前移而不是往右：照實寫方向，正確。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# ── 2 看得到的把手：3px → 9px ──
R("const GZ_HANDLE_OFFS = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];",
  "/* 120A：3px → 9px（3／6／9px 各 8 個方向）；圓錐尖端是一個點，按在尖端或箭頭邊上幾 px 也要算把手 */\n"
  "const GZ_HANDLE_OFFS = (() => { const o = [[0, 0]]; for (const r of [3, 6, 9]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o.push([Math.round(r * Math.cos(a)), Math.round(r * Math.sin(a))]); } return o; })();")
R("/* 游標 3px 內有沒有「畫出來看得到」的把手", "/* 游標 9px 內（120A，原本 3px）有沒有「畫出來看得到」的把手")

JS = r"""/* ── 120A：Muse 第十八輪（標籤疊到先換位置、從牆量後面板避開牆到線那段、箭頭尖端算把手） ── */
/* ---------- 1a 參考線標籤：疊到或在畫布外 → 沿線框換位置，都不行才藏；剛建的線優先 ---------- */
/* 候選位置：原本的位置（home）先；再沿線框的長邊（直立框＝水平那一邊，水平框＝前後那一邊）換，最後換高度 */
const GD_LBL_F = [0.92, 0.08, 0.75, 0.25, 0.5, 0.62, 0.38];
function gdLblCands(sp) {
  const u = sp.userData; if (!u.home) u.home = sp.position.clone(); const home = u.home, out = [home.clone()];
  const ln = editContentGroup.children.find(c => c.userData && c.userData.gdK === 'line' && c.userData.guide === u.guide); if (!ln || !ln.geometry) return out;
  const g = ln.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (!bb || bb.isEmpty()) return out;
  const mn = bb.min.toArray(), mx = bb.max.toArray(), hv = home.toArray(), ext = [0, 1, 2].map(k => mx[k] - mn[k]), fix = ext.findIndex(e => e < 1); if (fix < 0) return out;
  const free = [0, 1, 2].filter(k => k !== fix), outer = free.includes(1) ? 1 : 2, inner = free.find(k => k !== outer);
  const fr = (k) => { const h = ext[k] > 0 ? (hv[k] - mn[k]) / ext[k] : 0.5, L = [h]; (k === 1 ? [0.86, 0.5, 0.14] : GD_LBL_F).forEach(f => { if (!L.some(x => Math.abs(x - f) < 0.02)) L.push(f); }); return L; };
  const FO = fr(outer), FI = fr(inner);
  FO.forEach((fo, io) => FI.forEach((fi, ii) => { if (!io && !ii) return; const v = hv.slice(); v[outer] = mn[outer] + ext[outer] * fo; v[inner] = mn[inner] + ext[inner] * fi; out.push(new THREE.Vector3(v[0], v[1], v[2])); }));
  return out;
}
/* 標籤換位置後重算大小（和 gdLabelFit 同一套：這個位置 1px 是幾 mm） */
function gdLblScale(sp, rect) {
  const ax = new THREE.Vector3().setFromMatrixColumn(editCamera.matrixWorld, 0), q = new THREE.Vector3(), sc = (v) => { q.copy(v).project(editCamera); return [(q.x + 1) / 2 * rect.width, (1 - q.y) / 2 * rect.height]; };
  const a = sc(sp.position), b = sc(sp.position.clone().add(ax)), k = 1 / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1])), h = Number.isFinite(k) ? Math.min(2e5, GD_LBL_PX * k) : 100; sp.scale.set(h * (sp.userData.asp || 3), h, 1);
}
/* 畫布上浮著的按鈕列、尺寸條、面板（相對畫布） */
function gdLblObs(rc) {
  const pills = document.getElementById('edit-pills'), byId = (id) => document.getElementById(id), out = [];
  [...(pills && pills.children ? pills.children : []), byId('edit-dims-hud'), byId('mode-chip'), editCanvasWrap.querySelector('.cam-mode-pill'), guidePanel, typeof datumPanel === 'object' ? datumPanel : null, typeof axisGz === 'object' ? axisGz : null, typeof viewBar === 'object' ? viewBar : null].forEach(el => {
    if (!el || typeof el.getBoundingClientRect !== 'function') return; const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return;
    try { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return; } catch {}
    out.push({ l: b.left - rc.left - 2, t: b.top - rc.top - 2, r: b.right - rc.left + 2, b: b.bottom - rc.top + 2 }); });
  return out;
}
gdLabelCull = function () {
  const L = editContentGroup.children.filter(c => c.isSprite && c.userData && c.userData.gdK === 'label'); if (!L.length) return 0;
  let rc = null; try { rc = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rc || !(rc.width > 0 && rc.height > 0)) { L.forEach(sp => { sp.visible = true; }); return L.length; }
  try { editCamera.updateMatrixWorld(true); } catch {}
  const q = new THREE.Vector3(), h = GD_LBL_PX + 4, M = 4, newId = typeof gdUi === 'object' && gdUi && !gdPhone() ? gdUi.newId : '';
  const box = (sp, p) => { q.copy(p).project(editCamera); const ok = q.z < 1 && q.z > -1 && Number.isFinite(q.x) && Number.isFinite(q.y), x = (q.x + 1) / 2 * rc.width, y = (1 - q.y) / 2 * rc.height, w = GD_LBL_PX * (sp.userData.asp || 3) + 4; return { ok, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }; };
  const inside = (r) => r.l >= M && r.t >= M && r.r <= rc.width - M && r.b <= rc.height - M, hit = (r, put) => put.some(p => p.l < r.r && r.l < p.r && p.t < r.b && r.t < p.b);
  const ord = L.map((sp, i) => { const id = sp.userData.guide; return { sp, i, pri: gdHiIds.includes(id) ? 3 : id && id === gdLblHov ? 2 : id && id === newId ? 1 : 0 }; }).sort((a, b) => (b.pri - a.pri) || (a.i - b.i));
  const put = [], on = new Set(), obs = gdLblObs(rc);
  for (const o of ord) {
    const C = gdLblCands(o.sp), r0 = box(o.sp, C[0]);
    if (!r0.ok) { o.sp.position.copy(C[0]); on.add(o.i); continue; } /* 在相機後面：照舊留在原處（畫不出來） */
    let pick = -1, rr = null; const R = C.map((p, k) => k ? box(o.sp, p) : r0);
    for (const ob of [put.concat(obs), put]) { for (let k = 0; k < C.length; k++) { const r = R[k]; if (!r.ok || !inside(r) || hit(r, ob)) continue; pick = k; rr = r; break; } if (pick >= 0) break; } /* 先連按鈕列、面板一起避；避不開只避其他標籤 */
    if (pick < 0 && !inside(r0) && !hit(r0, put)) { pick = 0; rr = r0; } /* 整條線都在畫布外：留原處 */
    const want = pick >= 0 ? C[pick] : C[0];
    if (!o.sp.position.equals(want)) { o.sp.position.copy(want); try { gdLblScale(o.sp, rc); } catch {} }
    o.sp.userData.lblK = pick; if (pick >= 0) { put.push(rr); on.add(o.i); }
  }
  L.forEach((sp, i) => { sp.visible = on.has(i); }); return on.size;
};
/* 剛建好、或剛清掉「剛建的線」：重排一次標籤 */
{ const _a3 = gdAfterAdd; gdAfterAdd = function (id) { const r = _a3.apply(this, arguments); try { gdLabelCull(); } catch (err) { console.warn(err); } return r; }; }
/* 面板換位置後，標籤再避一次（面板不會因為標籤再動，不會來回跳） */
{ const _p2 = gdPlace; gdPlace = function () { const r = _p2.apply(this, arguments); try { gdLabelCull(); } catch (err) { console.warn(err); } return r; }; }
/* ---------- 1b 從牆量剛建的線：面板另外避開「那面牆＋牆到線這一段」 ---------- */
function gdGapRect(W, id) {
  const item = getCurrentItem(), gd = item && id ? guideList(item).find(x => x.id === id) : null; if (!gd || gd.hide || !gd.wid || !(Number(gd.d) > 0) || !['x', 'z'].includes(gd.axis) || !Number.isFinite(gd.v)) return null;
  const S = gdSpan(item, gd), sg = gd.sg === -1 ? -1 : 1, face = gd.v - sg * Number(gd.d), wall = (item.site || []).find(x => x.id === gd.wid), k = gd.axis === 'x' ? 0 : 2;
  const back = wall ? Math.min(SITE_T, wall.size[k]) : SITE_T, a = face - sg * back, b = gd.v, P = (c, y, e) => gd.axis === 'x' ? [c, y, e] : [e, y, c];
  const lo = gd.axis === 'x' ? S.z0 : S.x0, hi = gd.axis === 'x' ? S.z1 : S.x1, pts = (ys) => { const o = []; for (const c of [a, b]) for (const y of ys) for (const e of [lo, hi]) o.push(P(c, y, e)); return o; };
  return gdScrRect(W, pts([S.y0, S.y1]), 8) || gdScrRect(W, pts([S.y0]), 8); /* 太大（拉很近）時只避地面那一片 */
}
{ const _av2 = gdAvoid; gdAvoid = function (W, sr) { const A = _av2.apply(this, arguments); try { if (gdUi.newId && !gdPhone()) { const r = gdGapRect(W, gdUi.newId); if (r) A.push(r); } } catch (err) { console.warn(err); } return A; }; }
/* ── 120A end ── */
"""
R("/* ── 119X end ── */\n</script>", "/* ── 119X end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post120A ok')
