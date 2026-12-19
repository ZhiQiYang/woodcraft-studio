# 120E：使用者 2026-12-19「先修橫拿時小條和小卡重疊」。
#   重現（瀏覽器 844×390，兩支料、距左牆 600）：參考線小條 365～756 × 268～318，選取小卡 430～760 × 274～324 → 小卡「已選 2 個物件」蓋住小條的字。
#   原因：120B ipLift 橫向「抬到小卡上方會蓋到把手就不抬」，120D 直式改放畫布上方，橫向沒跟上；直式上下都蓋把手時也維持原位（又和小卡重疊）。
#   → 小條和小卡重疊時，候選位置＝(1) 小卡正上方、(2) 畫布上方那排（按鈕列、尺寸條、透視視角、吸附徽章、另一個已在上方的小條）的下面；
#      先挑完全不碰把手觸控範圍的；都會碰到就挑蓋到把手面積較小的那個（小卡的按鈕被蓋住更糟：「整組調整」「刪除」按不到）。直式、橫向同一規則。
#      都碰得到時，參考線小條先試縮窄（≥190px）放到把手左邊或右邊，或原位縮到小卡旁邊；再不行才在「不蓋把手中心」的位置裡挑蓋得少的；
#      全都會蓋把手中心就維持原位（被小卡蓋住只是小條看不到；蓋住把手中心＝整組把手按不到，料拖不動）。
#      （第一版只挑蓋得少的：瀏覽器 844×390 實測綠箭頭尖端被移上去的小條蓋住、手指拖不動 → 加縮窄。
#        對抗審查：667×375、640×360 單選時兩格都縮不出 240，按面積挑到小卡正上方，整個蓋住把手中心 → 最小寬度 190、加「原位縮到小卡旁邊」、不選蓋中心的位置。
#        第二路審查：360×640、375×667 把手在畫面中間時，上方那格只碰到綠箭頭尖端（面積小）就被選上，尖端被小條蓋住拖不動 → 退路也不能蓋任一軸的兩端（12px 手指誤差）。
#        第二次審查：740×360 開 ?ai 時，縮窄的小條右端伸到 121A 角色底下、按 × 變成開聊天 → 上方那格右邊不超過原本的右緣。
#        已知：568×320（畫布只有 208px 高、小卡 98px）怎樣都放不下，維持原位被小卡蓋住。）
#      放得下的條件：小卡正上方那格不能伸進上方那排（直式另外保留畫布上緣 96px，同 120B）；上方那格的底邊不能低於小卡上緣。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

R("""  let nb = pk.top - 6, top = false; if (hit(nb)) { nb = ipLand() ? null : ipTopY(W) + H; top = true; if (nb != null && (hit(nb) || nb > pk.top - 6)) nb = null; }""",
  """  const T0 = ipTopY(W, P), ctr = ipGizmoCtr(), MINW = 190, cand = [], ovA = (c) => g ? Math.max(0, Math.min(c.r, g.r) - Math.max(c.l, g.l)) * Math.max(0, Math.min(c.nb, g.b) - Math.max(c.nb - H, g.t)) : 0, ax = ipGizmoAxes(), near = (c, q) => q[0] > c.l - 12 && q[0] < c.r + 12 && q[1] > c.nb - H - 12 && q[1] < c.nb + 12, onC = (c) => (!!ctr && near(c, ctr)) || (!!ax && Object.values(ax).some(ps => near(c, ps[0]) || near(c, ps[ps.length - 1])));
  const slot = (nb, lo, hi, full) => { if (full) cand.push({ nb, l: R.left, r: R.right }); if (key !== '--gd-b' || !g) return; /* 參考線小條才縮窄（gdPlace 每次會重設 left/right）；基準面小條只上下移 */
    for (const [a, b] of [[lo, Math.min(hi, g.l - 6)], [Math.max(lo, g.r + 6), hi]]) if (b - a >= MINW) cand.push({ nb, l: a, r: b, nar: true }); };
  if (pk.top - 6 - H >= Math.max(T0, ipLand() ? W.top : W.top + 96)) slot(pk.top - 6, R.left, R.right, true); /* 120E 候選 1：小卡正上方（左右照 gdPlace 排好的，避開底部那排） */
  if (T0 + H <= pk.top - 6) slot(T0 + H, W.left + 14, Math.min(W.right - 14, R.right), true); /* 候選 2：畫布上方那排下面（左邊可以伸到畫布邊；右邊不超過 gdPlace 原本留給座標方塊／121A 角色的那欄） */
  if (key === '--gd-b') for (const [a, b] of [[R.left, pk.left - 6], [pk.right + 6, R.right]]) if (b - a >= MINW) { cand.push({ nb: R.bottom, l: a, r: b, nar: true }); slot(R.bottom, a, b, false); } /* 候選 3：原位、縮到小卡旁邊 */
  const free = cand.filter(c => !ovA(c)); let c = free.find(c => !c.nar) || free.sort((a, b) => (b.r - b.l) - (a.r - a.l))[0]; /* 先挑不碰把手、全寬的；再挑不碰把手、縮窄裡最寬的 */
  if (!c) { const ok = cand.filter(c => !onC(c)); if (ok.length) c = ok.reduce((a, k) => ovA(k) < ovA(a) ? k : a); } /* 都碰到把手：不蓋把手中心、也不蓋任一軸的兩端（含 12px 手指誤差）的位置裡挑蓋得少的；都不行 → 維持原位（被小卡蓋住只是小條看不到，料還拖得動） */
  const nb = c ? c.nb : null; if (c && c.nar) { P.style.setProperty('left', Math.round(c.l - W.left) + 'px', 'important'); P.style.setProperty('right', Math.round(W.right - c.r) + 'px', 'important'); }""")
R(" /* 抬上去會蓋到移動把手（手指點把手會被小條吃掉）：直式 → 再抬到把手上方（下一行檢查放得下）；橫向畫布矮 → 不抬，維持原位 */\n", "\n")
R("  if (nb == null || (!top && nb - H < W.top + 96)) return false;", "  if (nb == null) return false; /* 放得下的條件已在候選裡檢查 */")
R("function ipTopY(W) { let y = W.top + 8;\n  ['edit-pills', 'edit-dims-hud', 'snap-badge'].map(id => document.getElementById(id)).concat([...editCanvasWrap.querySelectorAll(':scope > .cam-mode-pill')]).forEach(e => {\n    if (!e) return;",
  "function ipTopY(W, me) { let y = W.top + 8;\n  ['edit-pills', 'edit-dims-hud', 'snap-badge'].map(id => document.getElementById(id)).concat([...editCanvasWrap.querySelectorAll(':scope > .cam-mode-pill')], [typeof guidePanel !== 'undefined' ? guidePanel : null, typeof datumPanel !== 'undefined' ? datumPanel : null].filter(e => e && e !== me && e.style && e.style.display === 'flex')).forEach(e => { /* 120E：另一個小條已在上方 → 排在它下面 */\n    if (!e) return;")
R("/* ── 120D end ── */\n</script>", "/* ── 120D end ── */\n" + r"""/* ---------- 120E：移動把手中心在螢幕上的位置（小條蓋住這裡＝整組把手都按不到） ---------- */
function ipGizmoCtr() { try { const o = transformControls.object; if (!o || !o.getWorldPosition) return null; const W = editCanvasWrap.getBoundingClientRect(), v = new THREE.Vector3(); o.getWorldPosition(v); v.project(editCamera); if (!(v.z < 1) || !isFinite(v.x)) return null; return [W.left + (v.x + 1) / 2 * W.width, W.top + (1 - v.y) / 2 * W.height]; } catch (err) { return null; } }
function ipGizmoAxes() { /* 把手 X／Y／Z 三軸 picker 沿軸取 7 點的螢幕位置（第一點、最後一點＝兩端的箭頭）；軸被相機看成一個點而藏起來的不算 */
  try { const tc = transformControls, gz = tc._gizmo || (tc.getHelper && tc.getHelper().children[0]) || tc.children?.[0], pk = gz?.picker?.[tc.mode]; if (!pk || !tc.object || !pk.children) return null; gz.updateMatrixWorld?.(true);
    const W = editCanvasWrap.getBoundingClientRect(), out = {};
    for (const A of ['X', 'Y', 'Z']) { const B = new THREE.Box3(); pk.children.forEach(ch => { if (ch.name === A && ch.visible !== false) B.expandByObject(ch); }); if (B.isEmpty()) continue;
      const c = B.getCenter(new THREE.Vector3()), i = 'XYZ'.indexOf(A), lo = B.min.getComponent(i), hi = B.max.getComponent(i), ps = [];
      for (let k = 0; k <= 6; k++) { const v = c.clone(); v.setComponent(i, lo + (hi - lo) * k / 6); v.project(editCamera); if (v.z < 1 && isFinite(v.x)) ps.push([W.left + (v.x + 1) / 2 * W.width, W.top + (1 - v.y) / 2 * W.height]); }
      if (ps.length) out[A] = ps; }
    return Object.keys(out).length ? out : null; } catch (err) { return null; } }
/* ── 120E end ── */
""" + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post120E ok')
