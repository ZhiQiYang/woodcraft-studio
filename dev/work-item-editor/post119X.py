# 119X：Claude Duet 第十六輪（2026-12-19）的 7 個問題。接在 post119W 之後套用。
#  1【中】多選兩支料，按在其中一支料上拖不動、打距離跳「先往要移的方向拖一點」：
#     原因＝移動把手（TransformControls）掛在最後選的那支料中心，它「看不見的點選範圍」（picker：粗圓柱、方塊）比畫出來的箭頭大很多，
#     一般縮放下會蓋住整支料、甚至旁邊那支；直接拖料的 pointerdown 先問 pointerHover，有碰到 picker 就讓給把手，
#     把手鎖在那一軸（常常是 Y 或 Z），滑鼠橫著拖投影到那一軸幾乎是 0 → 料不動，打的距離也找不到方向。
#     → 多選時：按在「選取中的料」上、而且不是按在看得到的把手上（箭頭、軸線、中心塊、平面方塊，3px 內）＝直接拖整組（bodyDrag），
#       這次按下暫時關掉把手（transformControls.enabled=false），放開恢復。單選維持原樣（按到 picker 照舊給把手）。
#     另外 pointerdown 第一行原本「把手 axis 有值就不拖」：滑鼠移過 picker 時 axis 已經被 hover 設好，改成交給第三行重新判斷。
#  2【低】骨架重疊警告：碰到的只是一支單獨放的料（不成套）時，不寫「牆腳或轉角」，改寫「和單獨放的「名稱」重疊」；
#     和 119U 的「和「名稱」重疊，要移開嗎？」講同一支時只留 119U 那句。
#  3【低】自動骨架（自由放置、有房間）原位置（房間正中央）有東西、往旁邊找空位時，成功提示加「房間正中央已經有「名稱」，骨架往右移了 400mm…」；
#     沒有房間、已有料時（一律放在既有料右邊隔 300mm）也說。
#  4【低】拆步驟面板每列：料、板算「件」，固定點另寫「點」：「6 件」「6 件＋10 點」「10 點」；滑過顯示完整寫法（uSelSay）。
#  5【低】複製給 AI 的現場環境：墨線逐條寫在哪個物件的哪一面、兩端世界座標、長度、從哪個基準面彈的。
#  6【低】屬性面板改旋轉（X／Y／Z 欄或 ±90° 鈕）後，料的最低點比旋轉前低、而且低於地面 → 提醒「下緣低於地面 N mm，把 Y 改成…，或 Alt＋↑」。不自動抬高。
#  7【低】「N 件原本貼牆的料現在離開牆了」：原本只算「現在一面牆都沒碰到」的料，撐滿牆寬的料兩端還貼著側牆就不算 → 改成每支料記下貼著哪幾面牆，
#     離開其中任何一面就算，並寫出離開哪面牆。
#  8【中】（Muse 第十七輪）拖料吸到參考線，滑鼠停住時徽章 0.5 秒就熄、尺寸條卻還被 119W 藏著 → 拖曳中（直接拖料、把手、放置中）這一格有吸附就一直亮著（不倒數），
#     這一格沒吸附就熄；拖完 0.5 秒再熄；徽章熄了尺寸條立刻回來（熄的那一刻重量一次；滑鼠移動時徽章沒亮卻還藏著＝放回來）。方向鍵等不是拖曳的吸附照舊倒數。
#  9【中】（Muse 第十七輪）建線後面板沒讓開：119W 的 gdScrRect 投影超過畫布 55% 回 null，gdLineRect 就不避這條線 →
#     框太大（或有一角在相機後面）時改避「線的標籤＋線在地面那條邊（水平線、或地面邊看不到時取螢幕上最靠近中間的邊），邊切成小段框」；
#     還是放不下照 119W 自動收成小條。電腦版畫布高度 < 520px、找到的空位放不下完整面板（要捲動）時也收成小條（自動收起後展開的判斷用同一條件，不會來回跳）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# ── CSS ──
CSS = "#split-panel .sp-n{white-space:nowrap}"
R("\n</style>\n<script type=\"importmap\">", "\n" + CSS + "\n</style>\n<script type=\"importmap\">")

# ── 1 多選按料直接拖 ──
R("(typeof DT === 'object' && DT.on) || transformControls.axis || transformControls.dragging) return;",
  "(typeof DT === 'object' && DT.on) || transformControls.axis && !(transformControls.object && typeof transformControls._getPointer === 'function') || transformControls.dragging) return;")
R("if (transformControls.axis) return; }", "if (transformControls.axis && !(typeof gzBodyOk === 'function' && gzBodyOk(e))) return; }")

# ── 2 骨架重疊：單獨放的料 ──
R("let same = 0, cor = 0;", "let same = 0, cor = 0, lone = 0; const loneQ = [];")
R("same++; else cor++; });",
  "same++; else if (hit.some(q => axOf.get(q.instanceId) >= 0)) cor++; else { lone++; hit.forEach(q => { if (!loneQ.includes(q)) loneQ.push(q); }); } });\n    o._lone = { n: lone, q: loneQ.map(q => ({ name: String(q.name || '') })) };")
R("const _uo = uFbOver(item, made); if (_uo) say.push(_uo);",
  "const _uo = uFbOver(item, made); if (_uo) say.push(_uo); const _ul = typeof fbLoneSay === 'function' ? fbLoneSay(o._lone, _uo) : ''; if (_ul) say.push(_ul);")

# ── 3 自動骨架換位置 ──
R("function framePlace(R, pl, B, old, sheet, Bn) {\n  const N = Bn || B;", "function framePlace(R, pl, B, old, sheet, Bn) {\n  framePlace.last = null; const N = Bn || B;")
R("if (hit(0, 0)) { const L = [];",
  "if (hit(0, 0)) { framePlace.last = { i: old.findIndex(o => [0, 1, 2].every(k => B.max[k] + v[k] > o.min[k] + 1 && B.min[k] + v[k] < o.max[k] - 1)), d: null }; const L = [];")
R("if (g) { v[0] += g[0]; v[2] += g[1]; }", "if (g) { v[0] += g[0]; v[2] += g[1]; framePlace.last.d = [g[0], g[1]]; }")
R("// 有房間就照選的那一面放，不放到牆外",
  "// 有房間就照選的那一面放，不放到牆外\n  if (!o._mv) { const _fl = framePlace.last; o._fp = RB ? (_fl && _fl.d ? { d: [..._fl.d], n: _fl.i >= 0 && _fl.i < old.length ? String(old[_fl.i].name || '料') : _fl.i >= old.length ? '板材' : '東西' } : null) : (old.length ? { side: 1 } : null); }")
R("+ more + twoTip + dupSay);", "+ more + twoTip + dupSay + (typeof fpSay === 'function' ? fpSay(o) : ''));")

# ── 4 拆步驟每列件數 ──
R("const n = all.filter(o => o.d.stepId === s.id).length, up = i > 0 && planSubMove",
  "const _sr = all.filter(o => o.d.stepId === s.id), n = _sr.length, _sn = typeof uStepN === 'function' ? uStepN(_sr) : { t: `${n} 件`, full: '' }, up = i > 0 && planSubMove")
R('value="${esc(s.title)}" data-sp-title aria-label="步驟名稱"><span class="sp-n">${n} 件</span>',
  'value="${esc(s.title)}" data-sp-title aria-label="步驟名稱"><span class="sp-n" title="${esc(_sn.full)}">${_sn.t}</span>')

# ── 5 複製給 AI：墨線位置 ──
R("if (MK.length) L.push(`墨線 ${MK.length} 條`);", "if (MK.length) (typeof uMarkLines === 'function' ? uMarkLines(item, MK) : [`墨線 ${MK.length} 條`]).forEach(x => L.push(x));")

JS = r"""
/* ── 119X：Duet 第十六輪（多選按料拖、重疊提醒、骨架換位置、拆步驟件數、墨線位置、旋轉入地、離開牆的支數） ── */
/* ---------- 1 多選：按在選取的料上（不是看得到的把手）＝直接拖整組 ---------- */
var gzOffTC = false;
const GZ_HANDLE_OFFS = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]];
/* 游標 3px 內有沒有「畫出來看得到」的把手（箭頭、中心塊、平面方塊）；拿不到把手的資料時當作有（照舊讓給把手） */
function gzHandleAt(e) {
  const tc = transformControls, gz = tc && tc._gizmo, g = gz && gz.gizmo && gz.gizmo[tc.mode]; if (!g) return true;
  let rect = null; try { rect = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rect || !(rect.width > 0 && rect.height > 0)) return true;
  const cam = tc.camera || editCamera, rc = new THREE.Raycaster(), p = new THREE.Vector2(), vis = (o) => { for (let x = o; x; x = x.parent) { if (!x.visible) return false; if (x === g) return true; } return true; };
  for (const [dx, dy] of GZ_HANDLE_OFFS) { p.set(((e.clientX + dx - rect.left) / rect.width) * 2 - 1, -((e.clientY + dy - rect.top) / rect.height) * 2 + 1); rc.setFromCamera(p, cam); if (rc.intersectObject(g, true).some(h => vis(h.object))) return true; }
  return false;
}
/* 直接拖料的 pointerdown：把手的點選範圍有碰到，但這次要拖料 → true（同時把這次按下的把手關掉，放開恢復） */
function gzBodyOk(e) {
  if (appState.selectedObjs.length < 2 || transformControls.mode !== 'translate') return false;
  const h = relHit(e, false); if (!h) return false; const k = h.root.userData.kind, id = h.root.userData.id;
  if (!appState.selectedObjs.some(r => r.kind === k && r.id === id)) return false;
  if (appState.lockPreviousSteps && h.root.userData.stepId !== appState.activeSubStepId) return false;
  if (gzHandleAt(e)) return false;
  transformControls.axis = null; transformControls.enabled = false; gzOffTC = true;
  queueMicrotask(() => { if (gzOffTC && !bodyDrag) gzTCOn(); }); /* 後面沒開始拖料（被別的條件擋下）→ 立刻還給把手 */
  return true;
}
function gzTCOn() { if (!gzOffTC) return; gzOffTC = false; try { transformControls.enabled = true; } catch {} }
window.addEventListener('pointerup', gzTCOn, true);
window.addEventListener('pointercancel', gzTCOn, true);
{ const _be = bodyDragEnd; bodyDragEnd = function () { try { return _be.apply(this, arguments); } finally { gzTCOn(); } }; }
/* ---------- 2 骨架重疊：碰到的是單獨放的料（frameBuild 記在 o._lone） ---------- */
function fbLoneSay(L, uo) {
  if (!L || !L.n || !L.q || !L.q.length) return ''; const q = L.q, nm = String(q[0].name || '料');
  if (uo && uo.includes(`「${nm}」`)) return ''; /* 119U 那句已經點名同一支 */
  return `有 ${L.n} 支料和單獨放的「${nm}」${q.length > 1 ? `等 ${q.length} 支料` : ''}重疊，現場要截掉一邊，或把那${q.length > 1 ? '些' : '支'}料移開。`;
}
/* ---------- 3 自動骨架換位置（framePlace.last 記下原位置碰到誰、往哪移；frameBuild 記在 o._fp） ---------- */
function fpSay(o) {
  const f = o && o._fp; if (!f) return ''; if (f.side) return '；畫面上已經有料，骨架放在它們右邊（隔 300mm）';
  const d = f.d || [0, 0], dir = [Math.abs(d[0]) >= 0.5 && `往${d[0] > 0 ? '右' : '左'}移了 ${Math.round(Math.abs(d[0]))}mm`, Math.abs(d[1]) >= 0.5 && `往${d[1] > 0 ? '前' : '後'}移了 ${Math.round(Math.abs(d[1]))}mm`].filter(Boolean).join('、');
  return dir ? `；房間正中央已經有「${f.n}」，骨架${dir}，放在旁邊的空位` : '';
}
/* ---------- 4 拆步驟每列：料和板算件，固定點另算 ---------- */
function uStepN(rows) {
  let pc = 0, fc = 0; (rows || []).forEach(o => { if (o.kind === 'fastener') fc++; else pc++; });
  return { t: !fc ? `${pc} 件` : !pc ? `${fc} 點` : `${pc} 件＋${fc} 點`, full: (pc || fc) ? uSelSay(null, (rows || []).map(o => ({ kind: o.kind, id: o.id }))) : '0 件' };
}
/* ---------- 5 複製給 AI：墨線逐條寫位置 ---------- */
function uMarkLines(item, MK) {
  const r1 = v => Math.round(Number(v) * 10) / 10, D = Array.isArray(item.datums) ? item.datums : [], N = 60, out = [`墨線 ${MK.length} 條（在哪個物件的哪一面；兩端座標 [x, y, z]，mm）：`];
  MK.slice(0, N).forEach(m => {
    try {
      const s = m && m.own ? mkOwner(item, m.own) : null; if (!s) { out.push('- （墨線所在的物件已經不在）'); return; }
      const A = mkL2W(s, m.a).map(r1), B = mkL2W(s, m.b).map(r1), len = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2])), kw = s.k === 'wood' ? '料' : s.k === 'layer' ? '板' : '現場物件';
      const dt = typeof m.dt === 'string' ? D.find(d => d && d.id === m.dt) : null; let dn = ''; if (dt) { try { dn = dtName(item, dt); } catch (err) { dn = ''; } }
      out.push(`- ${kw}「${String(s.name || kw)}」${dtFaceName(s, m.f)}：[${A.join(', ')}] → [${B.join(', ')}]，長 ${len} mm${dt ? `（基準面「${dn || '基準面'}」彈的）` : ''}`);
    } catch (err) { out.push('- （讀不到這條墨線的位置）'); }
  });
  if (MK.length > N) out.push(`- 另外 ${MK.length - N} 條省略`);
  return out;
}
/* ---------- 6 屬性面板改旋轉：料插進地面就提醒（不自動抬高） ---------- */
var uRotW = null;
function uRotWatch(t) {
  if (!t || !(/^insp-r[xyz]$/.test(String(t.id || '')) || (t.dataset && t.dataset.rot) || (typeof t.closest === 'function' && t.closest('[data-rot]')))) return null;
  const item = getCurrentItem(); if (!item || appState.selectedObjs.length !== 1) return null; const ref = appState.selectedObjs[0]; if (ref.kind !== 'wood' && ref.kind !== 'layer') return null;
  const e = objExtent(item, ref); if (!e) return null; const w = { item: item.id, ref, low: e.min[1] }; uRotW = w; setTimeout(() => { try { uRotCheck(w); } catch (err) { console.warn(err); } }, 0); return w;
}
function uRotCheck(w) {
  if (!w || uRotW !== w) return ''; uRotW = null; const item = getCurrentItem(); if (!item || item.id !== w.item) return '';
  const d = getObjectData(item, w.ref), e = d ? objExtent(item, w.ref) : null; if (!e) return '';
  let g = 0; try { const rr = roomRead(item); if (rr && Number.isFinite(rr.y0)) g = rr.y0; } catch (err) { g = 0; }
  const low = e.min[1]; if (!(low < g - 0.5 && low < w.low - 0.5)) return '';
  const N = Math.round((g - low) * 10) / 10, y = Math.round((d.pos[1] + g - low) * 10) / 10, msg = `旋轉後「${d.name || '料'}」的下緣低於地面 ${N} mm。要放回地面上，把 Y 改成 ${y}，或按 Alt＋↑ 往上移。`;
  showToast(msg, 'warning'); return msg;
}
{ const P = document.getElementById('right-inspector'); if (P && typeof P.addEventListener === 'function') { P.addEventListener('change', (e) => { uRotWatch(e.target); }, true); P.addEventListener('click', (e) => { uRotWatch(e.target); }, true); } }
/* ---------- 7 離開牆：每支料記下貼著哪幾面牆（軸、方向、牆面位置），離開其中一面就算 ---------- */
function wTouchK(B, b) {
  const out = [];
  for (const w of B) if (w.wall) for (const a of [0, 2]) { const t = a === 0 ? 2 : 0; if (!(b.max[1] > w.min[1] + 1 && b.min[1] < w.max[1] - 1 && b.max[t] > w.min[t] + 1 && b.min[t] < w.max[t] - 1)) continue;
    if (Math.abs(b.min[a] - w.max[a]) < 0.6) out.push({ k: a + '-' + Math.round(w.max[a]), n: w.n }); if (Math.abs(b.max[a] - w.min[a]) < 0.6) out.push({ k: a + '+' + Math.round(w.min[a]), n: w.n }); }
  return out;
}
{ const _sc = siteClash; siteClash = function (item) { const r = _sc.apply(this, arguments);
  try { const B = (item.site || []).filter(x => !x.hide).map(x => ({ n: String(x.name || '').replace(/^房間・/, '').trim(), wall: x.size[1] > Math.min(x.size[0], x.size[2]), min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })), tw = new Map();
    [...item.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...item.extraLayers.map(l => ({ kind: 'layer', id: l.id }))].forEach(ref => { const b = objExtent(item, ref); if (!b) return; const L = wTouchK(B, b); if (L.length) tw.set(ref.id, L); });
    if (r && typeof r === 'object') r.tw = tw; } catch (err) { console.warn(err); }
  return r; }; }
{ const _cs = clashSay; clashSay = function (a, b) {
  if (!a || !b || !(a.tw instanceof Map) || !(b.tw instanceof Map)) return _cs.apply(this, arguments);
  const h = [...b.hit].filter(i => !a.hit.has(i)).length, names = new Set(); let t = 0;
  a.tw.forEach((L, id) => { if (b.hit.has(id)) return; const now = new Set((b.tw.get(id) || []).map(x => x.k)), lost = L.filter(x => !now.has(x.k)); if (!lost.length) return; t++; lost.forEach(x => names.add(x.n)); });
  const nm = [...names].filter(Boolean), where = nm.length && !names.has('') && nm.length <= 2 ? nm.map(n => `「${n}」`).join('、') : '牆';
  return [h && `${h} 件料現在卡在牆或樓板裡`, t && `${t} 件原本貼牆的料現在離開${where}了`].filter(Boolean).join('、'); }; }
/* ---------- 8 拖曳中吸附：徽章一直亮著；沒吸附就熄；拖完 0.5 秒熄；徽章熄了尺寸條就回來 ---------- */
var gdBadgeHeld = false, gdBadgeRelT = 0;
function gdBadgeHold() {
  const bd = document.getElementById('snap-badge'); if (!bd || !bd.classList) return;
  if (!gdDragNow()) { if (gdBadgeHeld) gdBadgeRelease(); return; } /* 不是拖曳（方向鍵等）：照原本 0.5 秒倒數 */
  if (snapBadgeTimer) { clearTimeout(snapBadgeTimer); snapBadgeTimer = null; } if (gdBadgeRelT) { clearTimeout(gdBadgeRelT); gdBadgeRelT = 0; }
  const on = !!gdSnapInfo || !!(gdBadgeNow && gdBadgeNow.alt);
  if (on) bd.classList.add('active'); else bd.classList.remove('active'); gdBadgeHeld = on;
  try { gdBadgeHud(); } catch (err) { console.warn(err); }
}
function gdBadgeRelease() {
  gdBadgeHeld = false; if (gdBadgeRelT) clearTimeout(gdBadgeRelT);
  gdBadgeRelT = setTimeout(() => { gdBadgeRelT = 0; const bd = document.getElementById('snap-badge'); if (bd && bd.classList && !gdBadgeHeld) bd.classList.remove('active'); try { gdBadgeHud(); } catch (err) { console.warn(err); } }, 500);
}
{ const _a = applyMagneticSnapping; applyMagneticSnapping = function (o) { const r = _a.apply(this, arguments); if (!(typeof gzT === 'object' && gzT && gzT.exact)) { try { gdBadgeHold(); } catch (err) { console.warn(err); } } return r; }; }
transformControls.addEventListener('dragging-changed', (ev) => { if (!ev.value && gdBadgeHeld) gdBadgeRelease(); });
{ const _be = bodyDragEnd; bodyDragEnd = function () { try { return _be.apply(this, arguments); } finally { if (gdBadgeHeld) gdBadgeRelease(); } }; }
window.addEventListener('pointerup', () => { setTimeout(() => { if (gdBadgeHeld && !gdDragNow()) gdBadgeRelease(); }, 0); });
window.addEventListener('pointermove', () => {
  if (gdBadgeHeld && !gdDragNow()) gdBadgeRelease();
  const hud = document.getElementById('edit-dims-hud'); if (!hud || !hud.classList || !hud.classList.contains('gd-under-badge')) return;
  const bd = document.getElementById('snap-badge'); if (!(bd && bd.classList && bd.classList.contains('active'))) hud.classList.remove('gd-under-badge');
});
/* ---------- 9 剛建的線投影太大：改避標籤＋一條邊（切成小段框）；矮畫布放不下完整面板就收成小條 ---------- */
function gdShort(W, c, need) { return !!(c && !gdPhone() && !document.body.classList.contains('phone-ui') && W && W.height > 0 && W.height < 520 && c.h < need - 0.5); }
function gdScrPt(W, rc, p) { const q = new THREE.Vector3(p[0], p[1], p[2]).project(editCamera); if (!(q.z < 1) || !Number.isFinite(q.x) || !Number.isFinite(q.y)) return null; return [(q.x + 1) / 2 * rc.width + rc.left - W.left, (1 - q.y) / 2 * rc.height + rc.top - W.top]; }
function gdLineRectsBig(W, id) {
  const item = getCurrentItem(), gd = item && id ? guideList(item).find(x => x.id === id) : null; if (!gd || gd.hide || !['x', 'y', 'z'].includes(gd.axis) || !Number.isFinite(gd.v)) return [];
  let rc = null; try { rc = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rc || !(rc.width > 0 && rc.height > 0)) return []; try { editCamera.updateMatrixWorld(true); } catch {}
  const out = [], clip = (r) => { const l = Math.max(0, r.l), t = Math.max(0, r.t), rr = Math.min(W.width, r.r), b = Math.min(W.height, r.b); if (rr > l && b > t) out.push({ l, t, r: rr, b }); };
  /* 標籤 */
  const sp = editContentGroup.children.find(c => c.isSprite && c.userData && c.userData.gdK === 'label' && c.userData.guide === id);
  if (sp) { const c = gdScrPt(W, rc, [sp.position.x, sp.position.y, sp.position.z]); if (c) { const w = GD_LBL_PX * (sp.userData.asp || 3) + 4, h = GD_LBL_PX + 4; clip({ l: c[0] - w / 2 - 6, t: c[1] - h / 2 - 6, r: c[0] + w / 2 + 6, b: c[1] + h / 2 + 6 }); } }
  /* 邊：直立的線取地面那條邊；看不到（或水平的線）取螢幕上最靠近中間的邊 */
  const S = gdSpan(item, gd), v = gd.v, P = (a, b) => gd.axis === 'x' ? [v, a, b] : gd.axis === 'z' ? [a, b, v] : [a, v, b];
  const E = gd.axis === 'x' ? [[[S.y0, S.z0], [S.y0, S.z1]], [[S.y1, S.z0], [S.y1, S.z1]], [[S.y0, S.z0], [S.y1, S.z0]], [[S.y0, S.z1], [S.y1, S.z1]]]
    : gd.axis === 'z' ? [[[S.x0, S.y0], [S.x1, S.y0]], [[S.x0, S.y1], [S.x1, S.y1]], [[S.x0, S.y0], [S.x0, S.y1]], [[S.x1, S.y0], [S.x1, S.y1]]]
    : [[[S.x0, S.z0], [S.x1, S.z0]], [[S.x0, S.z1], [S.x1, S.z1]], [[S.x0, S.z0], [S.x0, S.z1]], [[S.x1, S.z0], [S.x1, S.z1]]];
  const N = 16, inC = (q) => q && q[0] >= -40 && q[0] <= W.width + 40 && q[1] >= -40 && q[1] <= W.height + 40;
  const smp = E.map(([a, b]) => { const L = []; for (let i = 0; i <= N; i++) { const t = i / N; L.push(gdScrPt(W, rc, P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))); } return L; });
  const seen = (L) => L.filter(inC).length >= 2;
  let k = gd.axis !== 'y' && seen(smp[0]) ? 0 : -1;
  if (k < 0) { let best = Infinity; smp.forEach((L, i) => { const V = L.filter(inC); if (V.length < 2) return; const m = V.reduce((s, q) => [s[0] + q[0] / V.length, s[1] + q[1] / V.length], [0, 0]), d = Math.hypot(m[0] - W.width / 2, m[1] - W.height / 2); if (d < best) { best = d; k = i; } }); }
  if (k >= 0) { const L = smp[k]; for (let i = 0; i < N; i++) { const a = L[i], b = L[i + 1]; if (!inC(a) || !inC(b)) continue; clip({ l: Math.min(a[0], b[0]) - 8, t: Math.min(a[1], b[1]) - 8, r: Math.max(a[0], b[0]) + 8, b: Math.max(a[1], b[1]) + 8 }); } }
  return out;
}
{ const _av = gdAvoid; gdAvoid = function (W, sr) { const A = _av.apply(this, arguments); try { if (gdUi.newId && !gdPhone() && !gdLineRect(W, gdUi.newId)) gdLineRectsBig(W, gdUi.newId).forEach(r => A.push(r)); } catch (err) { console.warn(err); } return A; }; }
/* 9b 剛建好線：取消「手動展開保留」，讓開不了線時照樣自動收成小條（1019×469 實測手動展開後建線，面板蓋住新線） */
{ const _a2 = gdAfterAdd; gdAfterAdd = function (id) { if (id && !gdPhone()) gdUi.keep = false; return _a2.apply(this, arguments); }; }
/* ── 119X end ── */
"""
# ── 9 矮畫布：完整面板要捲動才放得下 → 收成小條 ──
R("if (c && gdPlaceN < 3) { gdUi.auto = false;", "if (c && gdPlaceN < 3 && !(typeof gdShort === 'function' && gdShort(W, c, fullH))) { gdUi.auto = false;")
R("if (Math.abs(c.x - x0) > 0.5) px('left', c.x); if (Math.abs(c.t - t0) > 0.5) px('top', c.t); if (c.h < natH - 0.5) px('max-height', Math.max(90, c.h));",
  "if (typeof gdShort === 'function' && gdShort(W, c, natH) && gdPlaceN < 3) { gdUi.auto = true; gdPlaceN++; try { syncGuide(true); } finally { gdPlaceN--; } return; }\n  if (Math.abs(c.x - x0) > 0.5) px('left', c.x); if (Math.abs(c.t - t0) > 0.5) px('top', c.t); if (c.h < natH - 0.5) px('max-height', Math.max(90, c.h));")

R("/* ── 119W end ── */\n</script>", "/* ── 119W end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119X ok')
