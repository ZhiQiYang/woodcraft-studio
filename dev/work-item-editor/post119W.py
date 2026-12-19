# 119W：Claude Duet 第十五輪（參考線新版 119T 上線後的 7 個介面問題，2026-12-19）。接在 post119V 之後套用。
#  1【中】吸附徽章被「目前階段總尺寸」條蓋住（選料後尺寸條移到 top 80px、left 12px，和徽章同一格）
#     → 徽章亮起時量一下：和尺寸條疊到就把尺寸條暫時藏起來（gdBadgeHud），徽章熄了 0.7 秒內恢復。不改兩者的位置規則。
#  2【中】斜視角選料後面板沒讓開：119T 找不到不蓋料的位置時會退回「蓋住也放」，改成自動收成小條（gdPlace 的退路拿掉）；
#     轉視角停下 0.25 秒重擺（editOrbit change 去抖動）；選取改變 0.42 秒後再擺一次（屬性卡滑入後）；
#     電腦版新增參考線（從牆量建線、打座標、從料畫線）後，面板也避開剛建的那條線（gdAvoid／gdLineRect），選別的料或點面板就不再避。
#  3【中】手機：參考線小條開著時開基準面，參考線不再被關掉（原本是完整面板才關，維持 119D「手機只開一個面板」）；
#     兩條小條上下排開（119T 已有），模式膠囊 #mode-chip 移到兩條小條上面（--mc-b）照常顯示（只有基準面小條時照 119Q 藏起來）。
#  4【中】電腦版「從牆量」等點牆時面板收成一條小條（「從牆量：點左、右、前、後牆朝室內的那一面 · Esc 取消」＋取消），
#     小條也盡量避開牆在畫面上的範圍（gdWallRects）；點到牆後展開顯示「離左牆 [ ] mm」。
#  5【低】拖料按住 Alt：徽章寫「Alt：不擋牆、不吸牆和參考線」（料和料之間吸到時後面加「 · 已磁吸對齊表面」），顏色換成褐色。
#  6【低】模數連動的頭尾橫撐：選它 → W → 直接打 400 → Enter：跳 mrStuckMsg 的說明，不動、不記復原。
#  7【低】參考線標籤在螢幕上疊到就先不畫（吸附中／亮起的線、面板上滑過的那條優先），20 條以內的簡單矩形比對。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# ── CSS（放在最後一個 <style> 的尾端，排在原本的規則後面） ──
CSS = ("#edit-dims-hud.gd-under-badge{visibility:hidden!important}"
       ".snap-badge.gd-alt{background:#b45309;box-shadow:0 4px 14px -2px rgba(180,83,9,.5)}"
       "body.phone-ui #mode-chip{bottom:var(--mc-b,58px)!important}"
       "body.phone-ui:not(.tb-on):has(#datum-panel.dt-min[style*=\"flex\"]):has(#guide-panel[style*=\"flex\"]) #mode-chip[style*=\"flex\"]:not([data-kind=select]){display:flex!important}"
       "body:not(.phone-ui) #guide-panel.gd-min:has(.gd-pkrow){max-width:min(520px,calc(100% - 28px))}body:not(.phone-ui) #guide-panel .gd-pkrow .gd-pk{flex:1 1 16em}body:not(.phone-ui) #guide-panel .gd-pk .row-sub{white-space:normal;overflow:visible}")
R("\n</style>\n<script type=\"importmap\">", "\n" + CSS + "\n</style>\n<script type=\"importmap\">")

# ── 4 電腦版從牆量等點牆時收成小條 ──
R("function gdMinNow() { return gdPhone() ? (GP.on || gdUi.min) : GP.on ? !!gdUi.auto : (gdUi.min || !!gdUi.auto); }",
  "function gdMinNow() { return gdPhone() ? (GP.on || gdUi.min) : GP.on ? (GP.stage === 'pick' || !!gdUi.auto) : (gdUi.min || !!gdUi.auto); }")
R("""  if (GP.stage !== 'dist' || !w) return strip ? (er ? `<span class="gd-pk gd-err">""",
  """  if (GP.stage !== 'dist' || !w) return strip && !gdPhone() ? `<span class="gd-pk">${GP.err ? `<span class="gd-err" role="alert">${esc(GP.err)}</span>` : '<b>從牆量：</b><span class="row-sub">點左、右、前、後牆朝室內的那一面 · Esc 取消</span>'}</span><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消</button>`
    : strip ? (er ? `<span class="gd-pk gd-err">""")

# ── 2 擺放：避不開選取的料（或剛建的線）就收起，不再退回蓋住 ──
R("const withSel = sr && !big ? rs.concat([sr]) : rs, needFull = Math.min(fullH, 260);",
  "const avd = gdAvoid(W, sr && !big ? sr : null), withSel = rs.concat(avd), needFull = Math.min(fullH, 260);")
R("const placeMini = () => { const h = Math.max(36, R0.height); const c = search(pw, h, withSel) || search(pw, h, rs); if (!c) return false;",
  "const placeMini = () => { const h = Math.max(36, R0.height), wr = GP.on && GP.stage === 'pick' ? gdWallRects(W) : []; const c = (wr.length ? search(pw, h, withSel.concat(wr)) || search(pw, h, rs.concat(wr)) : null) || search(pw, h, withSel) || search(pw, h, rs); if (!c) return false;")
R("""  /* 避不開選取的料：貼畫布左緣或右緣（離選取的料遠的那一邊） */
  if (!c && sr && !big) { const cx = (sr.l + sr.r) / 2, edges = cx > W.width / 2 ? [14, W.width - fullW - 14] : [W.width - fullW - 14, 14]; c = search(fullW, needFull, rs, edges.map(Math.round)); }
  if (!c) c = search(fullW, needFull, rs);
""", """  /* 119W：避不開選取的料（或剛建的線）＝收成小條；不再退回「蓋住也放」（斜視角實測整支料被蓋住） */
""")
R("if (!c && gdUi.keep) { c = search(fullW, 90, rs);", "if (!c && gdUi.keep) { c = search(fullW, 90, withSel) || search(fullW, 90, rs);")

# ── 3 手機：參考線已經是小條時開基準面，不關參考線（完整面板照 119D 關掉） ──
R("if (PHONE_MQ.matches && guideOpen) { guideOpen = false; syncGuide(true); }",
  "if (PHONE_MQ.matches && guideOpen) { if (typeof gdMinNow === 'function' && gdMinNow() && !GP.on) syncGuide(true); else { guideOpen = false; syncGuide(true); } }")

JS = r"""/* ── 119W：參考線第十五輪介面修正 ── */
/* ---------- 共用：一組 3D 點投影到畫面上的範圍（相對 editCanvasWrap）；在相機後面或大到蓋半個畫面以上＝null ---------- */
function gdScrRect(W, pts, pad) {
  let rc = null; try { rc = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rc || !(rc.width > 0 && rc.height > 0)) return null; try { editCamera.updateMatrixWorld(true); } catch {}
  const q = new THREE.Vector3(); let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  for (const p of pts) { q.set(p[0], p[1], p[2]).project(editCamera); if (!(q.z < 1)) return null; const x = (q.x + 1) / 2 * rc.width + rc.left - W.left, y = (1 - q.y) / 2 * rc.height + rc.top - W.top; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  pad = pad || 0; l = Math.max(0, l - pad); t = Math.max(0, t - pad); r = Math.min(W.width, r + pad); b = Math.min(W.height, b + pad);
  if (![l, t, r, b].every(Number.isFinite) || !(r > l && b > t) || (r - l) * (b - t) > W.width * W.height * 0.55) return null; return { l, t, r, b };
}
/* 參考線畫出來的範圍（直立框或水平方框） */
function gdLineRect(W, id) {
  const item = getCurrentItem(), gd = item && id ? guideList(item).find(x => x.id === id) : null; if (!gd || gd.hide || !['x', 'y', 'z'].includes(gd.axis) || !Number.isFinite(gd.v)) return null;
  const S = gdSpan(item, gd), v = gd.axis, pts = [];
  for (let i = 0; i < 4; i++) { const a = i & 1, b = i & 2; pts.push(v === 'x' ? [gd.v, a ? S.y1 : S.y0, b ? S.z1 : S.z0] : v === 'z' ? [a ? S.x1 : S.x0, b ? S.y1 : S.y0, gd.v] : [a ? S.x1 : S.x0, gd.v, b ? S.z1 : S.z0]); }
  return gdScrRect(W, pts, 8);
}
/* 牆在畫面上的範圍（從牆量等點牆時，小條盡量不要蓋到） */
function gdWallRects(W) {
  const item = getCurrentItem(); if (!item) return [];
  return (item.site || []).filter(x => !x.hide && gdIsWall(x)).map(x => { const pts = []; for (let i = 0; i < 8; i++) pts.push([0, 1, 2].map(k => x.pos[k] + ((i >> k) & 1 ? 0.5 : -0.5) * x.size[k])); return gdScrRect(W, pts, 6); }).filter(Boolean);
}
/* 面板要避開的範圍：選取的料＋剛建的線（電腦版） */
function gdAvoid(W, sr) { const A = sr ? [sr] : []; if (gdUi.newId && !gdPhone()) { const r = gdLineRect(W, gdUi.newId); if (r) A.push(r); } return A; }
{ const _a = gdAfterAdd; gdAfterAdd = function (id) { gdUi.newId = !gdPhone() && id ? id : ''; return _a.apply(this, arguments); }; }
{ const _sp = gdSelPlace; gdSelPlace = function () { const k = (appState.selectedObjs || []).map(r => r.kind + ':' + r.id).join(); if (k !== gdSelK) { gdUi.newId = ''; setTimeout(() => { try { gdPlaceSoon(); } catch {} }, 420); } return _sp.apply(this, arguments); }; }
guidePanel.addEventListener('pointerdown', () => { gdUi.newId = ''; });
/* 轉視角、縮放停下 0.25 秒：重擺面板（OrbitControls 有慣性，'end' 時相機還在動） */
var gdCamT = 0;
function gdCamStop() { gdCamT = 0; if (guidePanel.style.display === 'flex' && ((appState.selectedObjs || []).length || gdUi.auto || GP.on || gdUi.newId)) gdPlaceSoon(); }
try { editOrbit.addEventListener('change', () => { if (guidePanel.style.display !== 'flex') return; if (gdCamT) clearTimeout(gdCamT); gdCamT = setTimeout(gdCamStop, 250); }); } catch (err) { console.warn(err); }
/* ---------- 1 吸附徽章和尺寸條疊到：徽章亮著時把尺寸條藏起來 ---------- */
function gdBadgeHudHit(b, h) { return !!(b && h && b.w > 0 && b.h > 0 && h.r > h.l && h.b > h.t && b.l < h.r && h.l < b.l + b.w && b.t < h.b && h.t < b.t + b.h); }
var gdHudT = 0, gdHudAt = 0;
function gdBadgeHud() {
  const bd = document.getElementById('snap-badge'), hud = document.getElementById('edit-dims-hud'); if (!bd || !hud) return false;
  let hit = false;
  if (bd.classList.contains('active')) { const W = editCanvasWrap.getBoundingClientRect(), hr = hud.getBoundingClientRect(); hit = gdBadgeHudHit({ l: bd.offsetLeft, t: bd.offsetTop, w: bd.offsetWidth, h: bd.offsetHeight }, { l: hr.left - W.left, t: hr.top - W.top, r: hr.right - W.left, b: hr.bottom - W.top }); }
  if (hud.classList.contains('gd-under-badge') !== hit) hud.classList.toggle('gd-under-badge', hit);
  if (gdHudT) clearTimeout(gdHudT); gdHudT = hit ? setTimeout(() => { gdHudT = 0; try { gdBadgeHud(); } catch {} }, 700) : 0;
  return hit;
}
function gdBadgeHudSoon() { const now = performance.now(); if (now - gdHudAt < 150) return; gdHudAt = now; gdBadgeHud(); }
/* ---------- 5 按住 Alt 拖料：徽章直接寫 Alt 的作用 ---------- */
const GD_ALT_T = 'Alt：不擋牆、不吸牆和參考線';
var gdBadgeNow = { txt: '', alt: false };
function gdDragNow() { return !!((typeof bodyDrag !== 'undefined' && bodyDrag && bodyDrag.on) || transformControls.dragging || (typeof ghost !== 'undefined' && ghost)); }
function gdAltText(snapTxt) { return snapTxt ? `${GD_ALT_T} · ${snapTxt}` : GD_ALT_T; }
function gdAltBadge(snapTxt) {
  const bd = document.getElementById('snap-badge'), bt = document.getElementById('snap-badge-t'); if (!bd) return '';
  if (!(wAlt && gdDragNow())) { if (gdBadgeNow.alt) { bd.classList.remove('gd-alt'); if (!snapTxt) bd.classList.remove('active'); } gdBadgeNow = { txt: snapTxt || '', alt: false }; return ''; }
  const t = gdAltText(snapTxt); gdBadgeNow = { txt: t, alt: true }; if (bt) bt.textContent = t; bd.title = t; bd.classList.add('gd-alt'); bd.classList.add('active');
  if (snapBadgeTimer) clearTimeout(snapBadgeTimer); snapBadgeTimer = setTimeout(() => bd.classList.remove('active'), 1200); return t;
}
{ const _a = applyMagneticSnapping; applyMagneticSnapping = function (o) {
  const r = _a.apply(this, arguments); if (typeof gzT === 'object' && gzT && gzT.exact) return r;
  try { gdAltBadge(gdSnapInfo && gdSnapInfo.txt); gdBadgeHudSoon(); } catch (err) { console.warn(err); } return r; }; }
['keydown', 'keyup'].forEach(t => window.addEventListener(t, (e) => { if (e.key !== 'Alt' || !gdDragNow()) return; try { gdAltBadge(''); gdBadgeHud(); } catch (err) { console.warn(err); } }));
/* ---------- 3 手機：模式膠囊放在參考線小條、基準面小條上面 ---------- */
function gdChipB(Wb, Wh, rs) { let b = 58; (rs || []).forEach(r => { if (!r || !(r.bottom > r.top) || Wb - r.bottom > Wh * 0.45) return; b = Math.max(b, Math.round(Wb - r.top + 6)); }); return b; }
function gdChipFit() {
  const C = document.getElementById('mode-chip'); if (!C || !C.style) return null;
  if (!(gdPhone() || document.body.classList.contains('phone-ui'))) { C.style.removeProperty('--mc-b'); return null; }
  const W = editCanvasWrap.getBoundingClientRect(); if (!(W.height > 0)) return null;
  const rs = [];
  if (guidePanel.style.display === 'flex' && gdMinNow()) rs.push(guidePanel.getBoundingClientRect());
  if (datumPanel && datumPanel.style.display === 'flex' && (typeof dtMinNow === 'function' ? dtMinNow() : datumPanel.classList.contains('dt-min'))) rs.push(datumPanel.getBoundingClientRect());
  const b = gdChipB(W.bottom, W.height, rs.filter(r => r && r.width > 0 && r.height > 0 && r.bottom > W.top && r.top < W.bottom)); C.style.setProperty('--mc-b', b + 'px'); return b;
}
let gdChipRaf = 0; function gdChipSoon() { if (gdChipRaf) return; gdChipRaf = requestAnimationFrame(() => { gdChipRaf = 0; try { gdChipFit(); } catch (err) { console.warn(err); } }); }
{ const _p = gdPlace; gdPlace = function () { const r = _p.apply(this, arguments); try { gdChipFit(); } catch (err) { console.warn(err); } return r; }; }
{ const _s = syncGuide; syncGuide = function () { const r = _s.apply(this, arguments); gdChipSoon(); return r; }; }
{ const _f = dtPanelFit; dtPanelFit = function (...a) { const r = _f.apply(this, a); gdChipSoon(); return r; }; }
{ const _m = modeSync; modeSync = function (...a) { const r = _m.apply(this, a); gdChipSoon(); return r; }; }
try { const mo = new MutationObserver(() => { gdChipSoon(); setTimeout(gdChipSoon, 260); }); if (datumPanel) mo.observe(datumPanel, { attributes: true, attributeFilter: ['style', 'class'] }); } catch (err) { console.warn(err); }
/* ---------- 6 模數連動的頭尾橫撐：選它、移動工具、直接打距離＋Enter → 說明為什麼不能動（不動、不記復原） ---------- */
var mrTyped = { s: '', k: '' };
function mrTypedIdle() {
  return appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'translate' && (appState.selectedObjs || []).length > 0 && !transformControls.dragging && !typingDist()
    && !cp && !st && !wl && !tl && !ghost && !relMode && !appState.splitMode && !GP.on && !(typeof DT === 'object' && DT && DT.on && DT.sub !== 'idle') && !(typeof skOn === 'function' && skOn()) && !modalBackdrop.classList.contains('open');
}
window.addEventListener('keydown', (e) => {
  const tg = e.target; if ((tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) || e.ctrlKey || e.metaKey || e.altKey || !mrTypedIdle()) { mrTyped.s = ''; return; }
  const k = appState.selectedObjs.map(r => r.kind + ':' + r.id).join();
  if (/^[0-9.]$/.test(e.key)) { if (mrTyped.k !== k) mrTyped.s = ''; mrTyped.k = k; mrTyped.s = (mrTyped.s + e.key).slice(-8); return; }
  if (e.key === 'Enter' && mrTyped.s) { const n = Number(mrTyped.s), same = mrTyped.k === k; mrTyped.s = ''; if (!same || !(n > 0)) return; const { lock } = mrLockSplit(appState.selectedObjs.slice()); if (!lock.length) return; e.preventDefault(); mrLockTell(lock); return; }
  if (e.key !== 'Shift') mrTyped.s = '';
}, true);
window.addEventListener('pointerdown', () => { mrTyped.s = ''; }, true);
/* ---------- 7 參考線標籤：螢幕上疊到就先不畫（亮起／吸附中、面板上滑過的那條優先） ---------- */
var gdLblHov = '';
function gdLblPick(L) {
  const ord = L.map((x, i) => [x, i]).sort((a, b) => (b[0].pri - a[0].pri) || (a[1] - b[1])), put = [], on = new Set();
  for (const [x, i] of ord) { if (!x.ok) { on.add(i); continue; } if (put.some(p => p.l < x.r && x.l < p.r && p.t < x.b && x.t < p.b)) continue; put.push(x); on.add(i); }
  return on;
}
function gdLabelCull() {
  const L = editContentGroup.children.filter(c => c.isSprite && c.userData && c.userData.gdK === 'label'); if (L.length < 2) { L.forEach(sp => { sp.visible = true; }); return L.length; }
  let rc = null; try { rc = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rc || !(rc.width > 0 && rc.height > 0)) return L.length;
  const q = new THREE.Vector3(), h = GD_LBL_PX + 4;
  const items = L.map(sp => { q.copy(sp.position).project(editCamera); const ok = q.z < 1 && q.z > -1 && Number.isFinite(q.x) && Number.isFinite(q.y), x = (q.x + 1) / 2 * rc.width, y = (1 - q.y) / 2 * rc.height, w = GD_LBL_PX * (sp.userData.asp || 3) + 4, id = sp.userData.guide;
    return { ok, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2, pri: gdHiIds.includes(id) ? 2 : id && id === gdLblHov ? 1 : 0 }; });
  const on = gdLblPick(items); L.forEach((sp, i) => { sp.visible = on.has(i); }); return on.size;
}
{ const _lf = gdLabelFit; gdLabelFit = function () { const n = _lf.apply(this, arguments); try { gdLabelCull(); } catch (err) { console.warn(err); } return n; }; }
{ const _ha = gdHiApply; gdHiApply = function () { const r = _ha.apply(this, arguments); try { gdLabelCull(); } catch (err) { console.warn(err); } return r; }; }
guidePanel.addEventListener('pointerover', (e) => { const r = e.target && e.target.closest ? e.target.closest('[data-gd-row]') : null, id = r ? r.dataset.gdRow : ''; if (id !== gdLblHov) { gdLblHov = id; try { gdLabelCull(); } catch {} } });
guidePanel.addEventListener('pointerleave', () => { if (gdLblHov) { gdLblHov = ''; try { gdLabelCull(); } catch {} } });
/* ── 119W end ── */
"""
R("/* ── 119V end ── */\n</script>", "/* ── 119V end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119W ok')
