# 119T：參考線 共通修正＋改法 B（2026-12-19 使用者拍板 🔒「先做共通修正＋B」；基準面 🔒 1A 2A 3B 不動、不併入基準面）
#  依據：dp/ux_guide.json 的實測（電腦離牆 600 要 14 步、手機 24 步）與審查更正（ch.missed、ch.recommendationRisks）
#  共通修正
#   1 模數連動料按貼線：跳和拖曳一樣的說明（mrStuckMsg：頭尾橫撐→拉伸、中間→解除連動）；料完全沒動不留復原紀錄；
#     多選混了可動／不可動：可動的照動，提示說哪幾支沒動。不放一鍵解除連動。
#   2 貼線成功提示「已靠線：料左緣對齊「距左牆 600」」；拖料吸附徽章寫吸到哪條線、料哪一邊，那條線亮起（變深紫、填色加深）；
#     吸到牆／料時徽章照原意（牆＝「已磁吸對齊牆面」，其他＝「已磁吸對齊表面」）
#   3 參考線比牆近 → 吸參考線（2.4 倍規則只留給料與牆的比較，料貼牆照舊）；按住 Alt 參考線也不吸；吸附關掉時面板副字跟著改
#   4 新增後保留方向、往料外偏移、離牆距離；方向用白話（前後向的線（量離左右牆）／左右向的線（量離前後牆）／高度線（離地）），下拉獨佔一行不截斷
#   5 面板可收起成一條；電腦版實際量位置避開基準面、現場環境、按鈕列、工具列、狀態列、座標軸、檢視列；手機收成小條（不算底部抽屜）
#  改法 B
#   6 「從牆量…」：點牆朝室內的那一面 → 打距離 → Enter 建線（正數往室內），自動命名「距左牆 600」，記 name、wall、d；
#     改房間後線不動，距離照實算（找同名的牆，找不到只顯示名稱）；Esc 取消；不和選取、拖料、基準面搶點擊
#   7 從料畫線：多選時用第一支選的料，「往料外 N mm」
#   8 繪製：前後向／左右向的線畫成房間範圍內的淡紫直立框（地面線＋房間高度上緣線＋兩端豎線＋很淡的填色），沒有房間用料的範圍；
#     高度線維持方框＋十字；全部改用參考線自己的紫色（0x8b5cf6），線旁有名稱／距離標籤
#   9 面板每列顯示名稱與距離＋座標
#  10 資料：guides 元素選填 name（≤30）、wall（≤20）、d（有限數）；舊檔沒有這些欄位，讀寫照舊
#  做法：舊的 syncGuide／addGuides／applyMagneticSnapping 宣告保留（par/mt/t110 會抽出來測），在檔尾整個換成新版；
#        新面板用 data-gd 屬性（舊的 data-g 監聽器不會誤觸）；bodyDrag 讓路用一個後註冊的 pointerdown 取消（t119B_static 檢查原句）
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
CSS_ANCHOR = ".guide-snap{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.guide-snap .btn{flex:1;white-space:nowrap}"
R(CSS_ANCHOR, CSS_ANCHOR +
  "#guide-panel .gd-sec{display:flex;align-items:center;gap:8px;flex-wrap:wrap}"
  "#guide-panel .gd-cap{margin-bottom:-4px}"
  "#guide-panel .gd-add{flex-wrap:wrap}#guide-panel .gd-add select{flex:1 1 100%;min-width:0}#guide-panel .gd-add input{flex:1 1 7em;min-width:0}"
  "#guide-panel .gd-from-t{flex:1 1 100%;line-height:1.5;white-space:normal}"
  "#guide-panel .guide-edges{flex-wrap:wrap}#guide-panel .guide-edges .btn{flex:1 1 3.6em;padding-left:4px;padding-right:4px}"
  "#guide-panel .guide-ax{color:#6d28d9}"
  "#guide-panel .gd-nm{flex:1;min-width:0;font-weight:650;color:#5b21b6;overflow-wrap:anywhere}"
  "#guide-panel .gd-sw{flex:none;width:10px;height:10px;border-radius:3px;background:#8b5cf6;box-shadow:0 0 0 2px #ede9fe}"
  "#guide-panel .guide-row.gd-hi{outline:2px solid #8b5cf6;outline-offset:-2px}"
  "#guide-panel .gd-draft{background:#f5f3ff;outline:1px solid #c4b5fd;outline-offset:-1px}#guide-panel .gd-draft input{flex:1;min-width:0}"
  "#guide-panel .gd-minb{flex:none;align-self:center;padding:2px 10px}"
  "#guide-panel .gd-err{color:#b42318;background:#fef3f2;border-radius:8px;padding:5px 8px;line-height:1.5;white-space:normal;font-size:12px}#guide-panel .gd-pk.gd-err{padding:3px 8px}"
  "#guide-panel.gd-min{gap:0;padding:6px 6px 6px 13px;width:auto;max-width:min(380px,calc(100% - 28px))}#guide-panel.gd-min .left-head{align-items:center;gap:6px}"
  "#guide-panel .gd-peek{cursor:var(--cur-hand)}#guide-panel .gd-peek .row-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
  "#guide-panel .gd-pkrow{flex-wrap:wrap;row-gap:4px}#guide-panel .gd-pk{display:flex;align-items:baseline;gap:6px;min-width:0;flex:1 1 auto}#guide-panel .gd-pkrow input{width:6.5em;flex:1 1 5em;min-width:0}"
  "body.phone-ui #guide-panel.gd-min{left:14px!important;right:14px;width:auto;max-width:none;top:auto!important;bottom:var(--gd-b,66px);max-height:none!important;padding:3px 3px 3px 12px;border-radius:14px;overflow:hidden;box-shadow:var(--sh-2)}"
  ".snap-badge{max-width:calc(100% - 24px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}")

# ── 徽章：文字放在 span，吸到什麼就寫什麼 ──
R('<div class="snap-badge" id="snap-badge"><i data-ic="magnet"></i>已磁吸對齊表面</div>',
  '<div class="snap-badge" id="snap-badge"><i data-ic="magnet"></i><span id="snap-badge-t">已磁吸對齊表面</span></div>')

# ── 讀檔驗證：guides 保留選填 name、wall、d（舊檔沒有這些欄位 → 輸出不變） ──
R("map(x => ({ id: x.id, axis: x.axis, v: x.v, ...(x.hide ? { hide: 1 } : {}) }))",
  "map(x => ({ id: x.id, axis: x.axis, v: x.v, ...(x.hide ? { hide: 1 } : {}), ...(typeof x.name === 'string' && x.name.trim() ? { name: x.name.trim().slice(0, 60) } : {}), ...(typeof x.wall === 'string' && x.wall.trim() ? { wall: x.wall.trim().slice(0, 40) } : {}), ...(isFiniteNum(x.d) && Math.abs(x.d) <= 1e6 ? { d: x.d } : {}), ...(typeof x.wid === 'string' && x.wid.trim() && x.wid.length <= 80 ? { wid: x.wid.trim() } : {}), ...(x.sg === 1 || x.sg === -1 ? { sg: x.sg } : {}) }))")

# ── 手機：參考線面板收成小條時不算底部抽屜（畫布不縮、不重新取景） ──
R("inspOpen ? insp : null, guidePanel, sitePanel", "inspOpen ? insp : null, guidePanel.classList.contains('gd-min') ? null : guidePanel, sitePanel")

# ── Esc：從牆量進行中先取消它（要排在其他 Esc 監聽前面，所以插在參考線面板程式後面） ──
GP_ANCHOR = "['pointerdown', 'wheel', 'dblclick', 'contextmenu'].forEach(t => guidePanel.addEventListener(t, (e) => e.stopPropagation()));"
R(GP_ANCHOR, GP_ANCHOR + "\n/* 119T：從牆量進行中按 Esc＝只取消從牆量（不關面板、不清選取、不關基準面） */\nwindow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && typeof gdPickEsc === 'function' && gdPickEsc(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);")

# ── 使用者實測補：加柱子提示少空格（「已加入RC 柱」→「已加入 RC 柱」）；狀態列 Alt 說法；拉伸／貼牆放料提示框不被畫布切掉 ──
R("showToast(al ? `已加入${o.name}，照房間", "showToast(al ? `已加入${gdSp(o.name)}，照房間")
R(": `已加入${o.name}，尺寸與位置可在面板", ": `已加入${gdSp(o.name)}，尺寸與位置可在面板")
R("R 轉 90° · 按住 Alt 可穿牆`]", "R 轉 90° · 按住 Alt：不擋牆、不吸牆和參考線`]")
# 欄位規則（Esc 還原、離開前套用）涵蓋參考線列的座標欄位
R("[data-site-id],[data-g-v],[data-sp-title]'", "[data-site-id],[data-g-v],[data-gd-v],[data-sp-title]'")

JS = r"""
/* ── 119T 參考線：共通修正＋改法 B ── */
var GD_COL = 0x8b5cf6, GD_HI = 0x6d28d9;
var gdUi = { ax: 'x', off: 0, d: '', v: '', min: false, sel: null, auto: false, natH: 0, natW: 0 };
var GP = { on: false, stage: '', w: null };
var gdSnapInfo = null, gdHiIds = [], gdHiTimer = null;
const gdR1 = (v) => Math.round(v * 10) / 10, gdN = (v) => String(gdR1(v)), gdAxI = (ax) => ax === 'x' ? 0 : ax === 'y' ? 1 : 2;
function gdPhone() { return !!(typeof PHONE_MQ === 'object' && PHONE_MQ && PHONE_MQ.matches); }
function gdSelWL() { return appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'); }
/* 料的哪一邊：x 左緣／右緣、z 後緣／前緣、y 底面／頂面 */
function gdEdgeW(ax, m) { if (m === 'mid') return '中心'; const lo = m === 'min'; return ax === 'x' ? (lo ? '左緣' : '右緣') : ax === 'z' ? (lo ? '後緣' : '前緣') : (lo ? '底面' : '頂面'); }
function gdAxName(ax) { return ax === 'x' ? '前後向的線（量離左右牆）' : ax === 'z' ? '左右向的線（量離前後牆）' : '高度線（離地）'; }
function gdSubText() { return !appState.magneticSnap ? '吸附已關：拖料不會吸到線' : gdPhone() ? '拖料靠近會自動吸附' : '拖料靠近會吸附・按住 Alt 不吸'; }
/* 牆：夠高、比厚度長很多的直立方塊；樑、柱不算 */
function gdIsWall(x) {
  if (!x || !Array.isArray(x.size) || !Array.isArray(x.pos) || x.size.length !== 3) return false; const n = String(x.name || '');
  if ((typeof wBeamSite === 'function' && wBeamSite(x)) || /柱/.test(n)) return false;
  const t = Math.min(x.size[0], x.size[2]), L = Math.max(x.size[0], x.size[2]); return x.size[1] >= 1200 && x.size[1] > t && L >= 3 * t;
}
function gdWallNm(x) { return String((x && x.name) || '').replace(/^房間・/, '').trim(); }
/* 房間：用參考線所在的位置判斷屬於哪一間（不看相機）；site 內容沒變就用快取 */
var gdRC = { k: null, base: null, m: new Map() };
function gdSiteKey(item) { return (item && item.id) + '|' + JSON.stringify(item && item.site || []); }
function gdBase(item) {
  const k = gdSiteKey(item); if (gdRC.k !== k) { gdRC = { k, base: undefined, m: new Map() }; }
  if (gdRC.base !== undefined) return gdRC.base;
  const L = (item.site || []).filter(x => !x.hide && Array.isArray(x.size) && Array.isArray(x.pos) && !/樑|梁|柱/.test(x.name || '')), B = L.map(x => ({ n: x.name || '', wall: x.size[1] > Math.min(x.size[0], x.size[2]) && x.size[1] >= 1200, min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })), W = B.filter(b => b.wall), F = B.filter(b => !b.wall);
  if (!W.length) return (gdRC.base = null);
  const lo = [0, 2].map(a => Math.min(...B.map(b => b.min[a]))), hi = [0, 2].map(a => Math.max(...B.map(b => b.max[a]))), wl = [0, 1, 2].map(a => Math.min(...W.map(b => b.min[a]))), wh = [0, 1, 2].map(a => Math.max(...W.map(b => b.max[a])));
  return (gdRC.base = { B, W, F, lo, hi, y: wl[1] + 100, wall: { x0: wl[0], x1: wh[0], z0: wl[2], z1: wh[2], y0: wl[1], y1: wh[1] } });
}
/* 參考線（或一個點）所在的房間 {x0,x1,z0,z1,y0,y1}；找不到房間＝所有牆的範圍（.room=false）；沒有牆＝null */
function gdRoomAt(item, ax, v) {
  const b = item && gdBase(item); if (!b) return null; const key = ax === 'y' || !Number.isFinite(v) ? 'y' : ax + '|' + gdR1(v); if (gdRC.m.has(key)) return gdRC.m.get(key);
  const n = 7, xs = [], zs = [], fx = (i, l, h) => l + (h - l) * (i + 0.5) / n;
  for (let i = 0; i < n; i++) { xs.push(fx(i, b.lo[0], b.hi[0])); zs.push(fx(i, b.lo[1], b.hi[1])); }
  const pts = ax === 'x' ? zs.map(z => [v, z]) : ax === 'z' ? xs.map(x => [x, v]) : xs.flatMap(x => zs.map(z => [x, z]));
  let best = null, be = -2, bd = Infinity; const cx = (b.lo[0] + b.hi[0]) / 2, cz = (b.lo[1] + b.hi[1]) / 2;
  pts.forEach(([x, z]) => { let e = -1; try { e = wEncl(b.W, [x, b.y, z]); } catch {} const d = Math.hypot(x - cx, z - cz); if (e > be || (e === be && d < bd)) { be = e; bd = d; best = { x, z }; } });
  let R = null; if (best && be >= 2) { try { R = roomAtPt(best, b.y, b.W, b.F, b.B, b.lo, b.hi); } catch { R = null; } }
  R = R && [R.x0, R.x1, R.z0, R.z1, R.y0, R.y1].every(Number.isFinite) ? { x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, y0: R.y0, y1: R.y1, room: true } : { ...b.wall, room: false };
  gdRC.m.set(key, R); return R;
}
/* 相容：整個工項的代表房間（牆的中心那間） */
function gdRoom(item) { return gdRoomAt(item, 'y', NaN); }
function gdThickAx(x) { return x.size[0] <= x.size[2] ? 0 : 2; }
/* 從牆量的線：到那面牆朝室內那一面的距離（正＝室內）。先用牆的 id，再用全名；用建線時記下的室內方向 sg；找不到牆＝null */
function gdWallDist(item, gd) {
  if (!item || !gd || (!gd.wall && !gd.wid) || gd.axis === 'y') return null; const a = gdAxI(gd.axis), site = item.site || [];
  let x = gd.wid ? site.find(s => s && s.id === gd.wid && Array.isArray(s.size) && Array.isArray(s.pos)) : null;
  if (!x && gd.wall) x = site.find(s => !s.hide && gdIsWall(s) && gdWallNm(s) === gd.wall && gdThickAx(s) === a);
  if (x && gdThickAx(x) === a) { const sg = gd.sg === 1 || gd.sg === -1 ? gd.sg : (gd.v >= x.pos[a] ? 1 : -1), f = x.pos[a] + sg * x.size[a] / 2; return gdR1((gd.v - f) * sg); }
  /* 沒名字的牆存的是房間的左／右／前／後牆：用參考線所在房間的邊界 */
  const sd = { 左牆: [0, 1, 'x0'], 右牆: [0, -1, 'x1'], 後牆: [2, 1, 'z0'], 前牆: [2, -1, 'z1'] }[gd.wall], R = sd && sd[0] === a ? gdRoomAt(item, gd.axis, gd.v) : null;
  if (R && R.room && site.some(s => !s.hide && gdIsWall(s) && ['', '牆'].includes(gdWallNm(s)))) return gdR1((gd.v - R[sd[2]]) * sd[1]);
  return null;
}
/* 沒有記牆的線：到所在房間最近那面牆的距離（高度線＝離地） */
function gdNear(item, gd) {
  const R = gdRoomAt(item, gd.axis, gd.v); if (gd.axis === 'y') return `離地 ${gdN(gd.v - (R ? R.y0 : 0))}`; if (!R) return '';
  const [lo, hi, nl, nh] = gd.axis === 'x' ? [R.x0, R.x1, '左牆', '右牆'] : [R.z0, R.z1, '後牆', '前牆']; if (!R.room && hi - lo < 600) return '';
  const a = gd.v - lo, b = hi - gd.v; return Math.abs(a) <= Math.abs(b) ? `離${nl} ${gdN(a)}` : `離${nh} ${gdN(b)}`;
}
function gdTitle(item, gd) {
  if (gd.wall) { const d = gdWallDist(item, gd); return d == null ? String(gd.name || `距${gd.wall}`) : `距${gd.wall} ${gdN(d)}`; }
  if (gd.name) return String(gd.name);
  return gdNear(item, gd) || (gd.axis === 'y' ? `高度 ${gdN(gd.v)}` : `${gd.axis.toUpperCase()} = ${gdN(gd.v)}`);
}
/* ---------- 面板 ---------- */
/* 收成小條：手機＝從牆量時或使用者收起；電腦＝使用者收起，或畫面放不下整個面板（gdUi.auto，放得下就自動展開） */
function gdMinNow() { return gdPhone() ? (GP.on || gdUi.min) : GP.on ? !!gdUi.auto : (gdUi.min || !!gdUi.auto); }
function gdDraftHtml(strip) {
  const w = GP.w, er = GP.err ? `<div class="gd-err" role="alert">${esc(GP.err)}</div>` : '';
  if (GP.stage !== 'dist' || !w) return strip ? (er ? `<span class="gd-pk gd-err">${esc(GP.err)}</span><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消</button>` : `<span class="gd-pk"><b>從牆量</b><span class="row-sub">點牆朝室內的那一面</span></span><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消</button>`)
    : `<div class="guide-row gd-draft"><div class="guide-top"><b>從牆量</b><span class="row-sub" style="flex:1;white-space:normal;">點左、右、前、後牆朝室內的那一面（滑過的牆面會變紫色；上視圖點牆頂也可以）</span></div>${er}<div class="guide-top dt-act"><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消（Esc）</button></div></div>`;
  const inp = `<input class="input num" id="gd-d" type="number" step="1" inputmode="decimal" value="${esc(String(gdUi.d))}" placeholder="例如 600" aria-label="離${esc(w.nm)}幾 mm" />`;
  if (strip) return `<span class="gd-pk"><b>離${esc(w.nm)}</b></span>${inp}<span class="row-sub">mm</span><button type="button" class="btn btn-sm btn-primary" data-gd="wallok">建線</button><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消</button>`;
  return `<div class="guide-row gd-draft"><div class="guide-top"><b>離${esc(w.nm)}</b>${inp}<span class="row-sub">mm</span></div><div class="row-sub" style="white-space:normal;line-height:1.5;">正數＝往室內。Enter 建線；點別面牆可以換牆。</div><div class="guide-top dt-act"><button type="button" class="btn btn-sm btn-primary" data-gd="wallok">建線</button><button type="button" class="btn btn-sm btn-ghost" data-gd="pickx">取消</button></div></div>`;
}
function gdPeekHtml(item) {
  if (GP.on) return `<div class="left-head gd-peek gd-pkrow">${gdDraftHtml(true)}</div>`;
  const n = (item?.guides || []).length;
  return `<div class="left-head gd-peek"><strong>參考線</strong><span class="row-sub">${n ? `${n} 條` : '還沒有'}・${gdSelWL().length && n ? `已選 ${gdSelWL().length} 支，展開可靠線` : appState.magneticSnap ? '拖料會吸附' : '吸附已關'}</span><button type="button" class="btn btn-sm gd-minb" data-gd="min" aria-expanded="false" title="打開參考線清單">展開</button><button type="button" class="left-x" data-gd="close" aria-label="關閉">×</button></div>`;
}
function gdRowHtml(item, gd, sel) {
  const id = esc(gd.id), ax = gd.axis, lab = ax === 'y' ? '高度 =' : `${ax.toUpperCase()} =`, kind = ax === 'x' ? '前後向' : ax === 'z' ? '左右向' : '高度線', ttl = gdTitle(item, gd), ex = gd.name && !gd.wall ? gdNear(item, gd) : '';
  return `<div class="guide-row ${gd.hide ? 'off' : ''}${gdHiIds.includes(gd.id) ? ' gd-hi' : ''}" data-gd-row="${id}"><div class="guide-top"><span class="gd-sw" aria-hidden="true"></span><b class="gd-nm">${esc(ttl)}</b><span class="row-sub">${kind}</span><button type="button" class="btn btn-sm btn-ghost" data-gd="hide" data-id="${id}">${gd.hide ? '顯示' : '隱藏'}</button><button type="button" class="btn btn-sm btn-ghost" data-gd="del" data-id="${id}" aria-label="刪除參考線">×</button></div>`
    + `<div class="guide-top"><span class="guide-ax">${lab}</span><input class="input num" data-gd-v="${id}" type="number" step="1" value="${gdR1(gd.v)}" aria-label="參考線位置（${lab.replace(' =', '')}）" /><span class="row-sub">mm${ex && ex !== ttl ? `　${esc(ex)}` : ''}</span></div>`
    + (sel.length ? `<div class="guide-snap"><span class="row-sub">選取的料</span>${['min', 'mid', 'max'].map(m => `<button type="button" class="btn btn-sm" data-gd="snap" data-id="${id}" data-m="${m}" title="把選取的料的${gdEdgeW(ax, m)}對到這條線">${m === 'mid' ? '中心對線' : gdEdgeW(ax, m) + '靠線'}</button>`).join('')}</div>` : '') + '</div>';
}
function gdPanelHtml(item) {
  if (gdMinNow()) return gdPeekHtml(item);
  const sel = gdSelWL(), first = sel.length ? getObjectData(item, sel[0]) : null, L = guideList(item);
  const head = `<div class="left-head"><strong>參考線</strong><span class="row-sub gd-sub">${esc(gdSubText())}</span>${GP.on ? '' : '<button type="button" class="btn btn-sm btn-ghost gd-minb" data-gd="min" aria-expanded="true" title="收成一條，參考線照樣顯示">收起</button>'}<button type="button" class="left-x" data-gd="close" aria-label="關閉">×</button></div>`;
  const wall = GP.on ? gdDraftHtml(false) : `<div class="gd-sec"><button type="button" class="btn btn-sm btn-primary" data-gd="wall" title="點一面牆，再打離牆幾 mm，自動建線並命名">從牆量…</button><span class="row-sub">點牆，打離牆幾 mm</span></div>`;
  const opts = ['x', 'z', 'y'].map(a => `<option value="${a}"${gdUi.ax === a ? ' selected' : ''}>${gdAxName(a)}</option>`).join('');
  const add = `<div class="row-sub gd-cap">或直接打座標位置</div><div class="guide-add gd-add"><select class="input" id="gd-axis" aria-label="線的方向">${opts}</select><input class="input num" id="gd-v" type="number" step="1" value="${esc(String(gdUi.v))}" placeholder="${gdUi.ax === 'y' ? '離地高度' : gdUi.ax.toUpperCase() + ' 座標'} mm" aria-label="位置 mm" /><button type="button" class="btn btn-sm" data-gd="add">新增</button></div>`;
  const from = first ? `<div class="guide-from"><span class="row-sub gd-from-t">從${sel.length > 1 ? '第一支選的料' : '選取的料'}「${esc(String(first.name || '料').slice(0, 14))}」的邊畫線，往料外</span><input class="input num" id="gd-off" type="number" step="1" value="${esc(String(gdUi.off))}" aria-label="往料外幾 mm" /><span class="row-sub">mm</span><div class="guide-edges">${[['x', -1, '左邊'], ['x', 1, '右邊'], ['z', -1, '後邊'], ['z', 1, '前邊'], ['y', 1, '頂面'], ['y', -1, '底面']].map(([a, sd, t]) => `<button type="button" class="btn btn-sm" data-gd="edge" data-axis="${a}" data-side="${sd}" title="從料的${t}畫線，往料外偏移">${t}</button>`).join('')}</div></div>`
    : `<div class="row-sub" style="line-height:1.5;">選一支料，可以從它的邊畫線（可往料外偏移）。</div>`;
  return head + wall + add + from + `<div class="left-list">${L.map(gd => gdRowHtml(item, gd, sel)).join('') || '<div class="row-sub">還沒有參考線。</div>'}</div>`;
}
syncGuide = function (s3) {
  guidePill.style.display = s3 ? 'flex' : 'none'; const show = !!(s3 && guideOpen); if (!show && GP.on) gdPickOff(true);
  const item = getCurrentItem(), n = (item?.guides || []).length, b = document.getElementById('btn-guide'); if (b) { b.textContent = n ? `參考線 ${n}` : '參考線'; b.classList.toggle('on', show); }
  const sk = gdSelWL().map(r => r.kind + ':' + r.id).join(); if (show && gdPhone() && !GP.on && sk && gdUi.sel != null && sk !== gdUi.sel) gdUi.min = true; gdUi.sel = show ? sk : null;
  const mn = show && gdMinNow(); if (guidePanel.classList.contains('gd-min') !== mn) guidePanel.classList.toggle('gd-min', mn);
  guidePanel.style.display = show ? 'flex' : 'none'; if (!show || !item) return;
  const ae = document.activeElement, fid = ae && guidePanel.contains(ae) ? ae.id : '';
  guidePanel.innerHTML = gdPanelHtml(item);
  if (GP.on && GP.stage === 'dist') { const i = guidePanel.querySelector('#gd-d'); if (i && document.activeElement !== i && (GP.focus || fid === 'gd-d')) { try { i.focus(); i.select?.(); } catch {} } GP.focus = false; }
  else if (fid) { const i = guidePanel.querySelector('#' + fid); try { i?.focus?.(); } catch {} }
  try { gdPlace(); } catch (err) { console.warn(err); }
};
function gdSubSync() { try { const t = guidePanel.querySelector('.gd-sub'); if (t && t.textContent !== gdSubText()) t.textContent = gdSubText(); } catch {} }
/* 新增後：手機收成小條（畫布全高）；剛加的那條亮一下 */
function gdAfterAdd(id) { if (gdPhone()) gdUi.min = true; gdUi.v = ''; syncGuide(true); if (id) gdHiFlash([id]); }
function gdAdd(axis, v) {
  const item = getCurrentItem(); if (!item || !['x', 'y', 'z'].includes(axis)) return false;
  if (!Number.isFinite(v)) { showToast('請輸入位置（mm）', 'warning'); return false; }
  gdUi.ax = axis; let id = ''; guideChanged(axis === 'y' ? '新增高度參考線' : '新增參考線', () => guideList(item).push({ id: id = uid('gd'), axis, v: gdR1(v) }));
  gdAfterAdd(id); const gd = guideList(getCurrentItem()).find(x => x.id === id); showToast(`已加參考線「${gd ? gdTitle(getCurrentItem(), gd) : gdN(v)}」`); return true;
}
/* 從料畫線：多選時用第一支選的料；偏移一律往料外 */
function gdEdgeGo(ax, side, off) {
  const item = getCurrentItem(); if (!item || !['x', 'y', 'z'].includes(ax)) return false; const sel = gdSelWL(); if (!sel.length) { showToast('先選一支料', 'warning'); return false; }
  const x = objExtent(item, sel[0]); if (!x) return false; const a = gdAxI(ax), sd = side > 0 ? 1 : -1, o = Number.isFinite(off) ? off : 0; gdUi.off = o;
  const v = gdR1((sd > 0 ? x.max[a] : x.min[a]) + sd * o), word = ax === 'x' ? (sd > 0 ? '右邊' : '左邊') : ax === 'z' ? (sd > 0 ? '前邊' : '後邊') : (sd > 0 ? '頂面' : '底面');
  const name = `「${String(x.d.name || '料').slice(0, 12)}」${word}${o ? `往外 ${gdN(o)}` : ''}`;
  let id = ''; guideChanged(ax === 'y' ? '新增高度參考線' : '新增參考線', () => guideList(item).push({ id: id = uid('gd'), axis: ax, v, name }));
  gdAfterAdd(id); showToast(`已加參考線「${name}」`); return true;
}
/* 貼線（靠線）：模數連動的料（頭尾橫撐、中間橫撐）一律不動、也不觸發模數重排（實測：頭尾橫撐被直接改位置 → 重排後骨架歪、多一支）；
   跳 mrStuckMsg 的說明（頭尾→拉伸改主料長度、中間→先解除連動）；全部都不能動＝不留復原紀錄；多選混合 → 能動的照動，說哪幾支沒動 */
function gdSnapGo(gd, m) {
  const item = getCurrentItem(); if (!item || !gd) return false; m = m === 'min' || m === 'max' ? m : 'mid';
  const a = gdAxI(gd.axis), ttl = gdTitle(item, gd), ew = gdEdgeW(gd.axis, m);
  const xs = gdSelWL().map(r => ({ r, x: objExtent(item, r) })).filter(o => o.x); if (!xs.length) { showToast('先選要靠線的料', 'warning'); return false; }
  const cur = (x) => m === 'min' ? x.min[a] : m === 'max' ? x.max[a] : (x.min[a] + x.max[a]) / 2, need = xs.filter(o => Math.abs(gd.v - cur(o.x)) > 0.05);
  if (!need.length) { showToast(`已經靠線了：料${ew}就在「${ttl}」上`, 'info'); gdHiFlash([gd.id]); return true; }
  const isMod = (o) => o.r.kind === 'wood' && mrFixed(item, o.r.id), mods = need.filter(isMod), go = need.filter(o => !isMod(o));
  const sRec = mods.length ? mrStuckRec(mods.map(o => o.r)) : [], modMsg = () => sRec.length ? mrStuckMsg(sRec) : '是模數連動的橫撐，位置照模數自動排，不能單獨移動';
  if (!go.length) { mrStuckN++; mrStuckTxt = modMsg(); showToast(mrStuckTxt, 'warning'); return false; }
  const mk = mrUndoMark(), before = go.map(o => ({ r: o.r, name: String(o.x.d.name || '料'), pos: [...o.x.d.pos] }));
  pushUndoSnapshot(gd.axis === 'y' ? '對齊高度參考線' : '對齊參考線');
  go.forEach(o => { o.x.d.pos[a] = gdR1(o.x.d.pos[a] + gd.v - cur(o.x)); }); saveLibraryToStorage();
  const it = getCurrentItem(), same = (b) => { const d = getObjectData(it, b.r); return !d || !Array.isArray(d.pos) || d.pos.every((v, k) => Math.abs(v - b.pos[k]) < 0.05); };
  const moved = before.filter(b => !same(b)), back = before.filter(same), stuckNm = [...mods.map(o => String(o.x.d.name || '橫撐')), ...back.map(b => b.name)], bRec = back.length ? mrStuckRec(back.map(b => b.r)) : [];
  if (!moved.length) {
    if (mk && mk.id === it.id) { const h = getHistory(it.id), t = h.undo[h.undo.length - 1]; if (t && (t !== mk.t || t.label !== mk.l) && t.data === JSON.stringify(it)) { dropNoopUndo(h, it); updateUndoButtons(); } }
    renderAll(false); mrStuckN++; mrStuckTxt = mods.length ? modMsg() : bRec.length ? mrStuckMsg(bRec) : '選取的料被其他規則排回原位，沒有移動'; showToast(mrStuckTxt, 'warning'); return false;
  }
  if (gdPhone()) gdUi.min = true; renderAll(false); gdHiFlash([gd.id]);
  const who = moved.length > 1 ? `${moved.length} 支料的${ew}` : `料${ew}`;
  if (stuckNm.length) { const nm = stuckNm.slice(0, 3).map(n => `「${n}」`).join('') + (stuckNm.length > 3 ? ` 等 ${stuckNm.length} 支` : ''); mrStuckN++; mrStuckTxt = `已靠線：${who}對齊「${ttl}」。${nm}沒動——${mods.length ? modMsg() : bRec.length ? mrStuckMsg(bRec) : '被其他規則排回原位'}`; showToast(mrStuckTxt, 'warning'); }
  else showToast(`已靠線：${who}對齊「${ttl}」`);
  return true;
}
/* ---------- 模數連動的料：移動前就排除（方向鍵、移動工具、直接拖料、gizmo、靠線） ----------
   有主料（rails）的模數規則：頭尾、中間橫撐都跟著主料與模數走，移動它們會讓整組重排（骨架歪、支數變）→ 一律不動。
   沒有主料的規則：頭尾可以動（照舊重排中間）；中間那幾支本來就會被排回原位 → 靠線時一樣先排除。 */
function mrRailsLock(it, id) { return !!(it && (it.modRules || []).some(r => r && (r.rails || []).length && (r.first === id || r.last === id || (r.mids || []).includes(id)))); }
function mrFixed(it, id) { return mrRailsLock(it, id) || (it.modRules || []).some(r => r && (r.mids || []).includes(id)); }
function mrLockSplit(refs) { const it = getCurrentItem(), L = (refs || []).filter(Boolean); if (!it) return { go: L, lock: [] }; const lock = L.filter(r => r.kind === 'wood' && mrRailsLock(it, r.id)); return { go: L.filter(r => !lock.includes(r)), lock }; }
function mrLockTell(lock, pre) { const rec = mrStuckRec(lock); if (!rec.length) return; mrStuckN++; mrStuckTxt = (pre || '') + mrStuckMsg(rec); showToast(mrStuckTxt, 'warning'); }
/* 方向鍵：只動可以動的；全部不能動 → 不動、不記復原（同一串按鍵只說一次：放開方向鍵或微調存檔後才會再說） */
var mrKeyTold = 0;
{ const _n = nudgeSelectedObjects; nudgeSelectedObjects = function (...a) {
  const all = appState.selectedObjs.slice(), { go, lock } = mrLockSplit(all); if (!lock.length) return _n.apply(this, a);
  const tell = !mrKeyTold; mrKeyTold = 1;
  if (!go.length) { if (tell) mrLockTell(lock); return; }
  appState.selectedObjs = go; let r; try { r = _n.apply(this, a); } finally { appState.selectedObjs = all; }
  try { buildEditScene(false); } catch (err) { console.warn(err); } if (tell) mrLockTell(lock, '其他的料已移動。'); return r; };
  const _c = commitNudgeSession; commitNudgeSession = function (...a) { mrKeyTold = 0; return _c.apply(this, a); }; }
window.addEventListener('keyup', (e) => { if (/^Arrow/.test(e.key || '')) mrKeyTold = 0; });
/* 移動工具（打距離或點一下放下） */
{ const _cc = cpCommit; cpCommit = function (vec, ...a) {
  if (!(cp && cp.moveOnly && vec && vec.length() >= 1)) return _cc.call(this, vec, ...a);
  const { go, lock } = mrLockSplit(cp.refs); if (!lock.length) return _cc.call(this, vec, ...a);
  if (!go.length) { try { cpEnd(); } catch {} mrLockTell(lock); try { renderAll(false); } catch {} return; }
  cp.refs = go; const r = _cc.call(this, vec, ...a); mrLockTell(lock, '其他的料已移動。'); return r; }; }
/* 直接拖料：開始拖的那一刻（bd.on 剛打開）把連動的料拿出拖曳群組；全部都是 → 取消這次拖曳 */
window.addEventListener('pointermove', () => {
  const bd = bodyDrag; if (!bd || !bd.on || bd.mrChk || !bd.group) return; bd.mrChk = 1; if (bd.copy) return;
  const it = getCurrentItem(), lk = bd.group.filter(x => x.r.kind === 'wood' && mrRailsLock(it, x.r.id)); if (!lk.length) return;
  lk.forEach(x => { try { x.m.position.copy(x.p00 || x.p0); } catch {} });
  const keep = bd.group.map((x, i) => [x, bd.boxes ? bd.boxes[i] : null]).filter(([x]) => !lk.includes(x));
  if (!keep.length) { bodyDragEnd(false); mrLockTell(lk.map(x => x.r)); return; }
  bd.group = keep.map(k => k[0]); if (bd.boxes) bd.boxes = keep.map(k => k[1]);
  if (lk.includes(bd.main)) { const nm = bd.group[0]; bd.main = nm; bd.pos = nm.m.position.clone(); }
  bd.mb = bd.group.indexOf(bd.main); bd.mrLk = lk.map(x => x.r);
});
{ const _be = bodyDragEnd; bodyDragEnd = function (commit, ...a) { const bd = bodyDrag; let lk = [];
  if (bd && bd.on && !bd.copy && bd.group) { const it = getCurrentItem(); lk = bd.group.filter(x => x.r.kind === 'wood' && mrRailsLock(it, x.r.id)); lk.forEach(x => { try { x.m.position.copy(x.p00 || x.p0); } catch {} }); }
  const all = lk.length && lk.length === bd.group.length, r = _be.call(this, commit, ...a), L = [...(bd && bd.mrLk || []), ...lk.map(x => x.r)];
  if (bd && commit && L.length) mrLockTell(L, all ? '' : '其他的料已移動。'); return r; }; }
/* gizmo：連動的料每一格都放回原位（gizmo 自己從起點算位移，不會累積）；其他選取的料照樣跟著動 */
var mrGz = null;
transformControls.addEventListener('dragging-changed', (ev) => {
  if (ev.value) { mrGz = null; if (transformControls.mode !== 'translate') return; const it = getCurrentItem(), lock = appState.selectedObjs.filter(r => r.kind === 'wood' && mrRailsLock(it, r.id)); if (!lock.length) return;
    mrGz = { n0: mrStuckN, L: lock.map(r => { const d = getObjectData(it, r), m = editContentGroup.children.find(c => c.userData?.kind === r.kind && c.userData?.id === r.id); return d && m ? { r, d, m, p: [...d.pos], mp: m.position.clone() } : null; }).filter(Boolean), moved: false }; return; }
  const g = mrGz; mrGz = null; if (g && g.moved && mrStuckN === g.n0) mrLockTell(g.L.map(x => x.r)); });
transformControls.addEventListener('objectChange', () => { const g = mrGz; if (!g || !transformControls.dragging) return; g.L.forEach(x => { if (x.m.position.distanceToSquared(x.mp) > 1e-6) g.moved = true; x.m.position.copy(x.mp); x.d.pos = [...x.p]; }); });
/* ---------- 從牆量 ---------- */
const gdFaceHov = relFaceMake(0xa78bfa, 0.4), gdFacePk = relFaceMake(GD_COL, 0.5);
function gdFaceShow(mesh, r) { if (!r || !r.hit) { mesh.visible = false; return; } const n = new THREE.Vector3(); n.setComponent(r.a, r.sg); relFaceShow(mesh, { hit: { object: r.hit.object, face: { normal: n } } }); }
function gdPickLive() {
  return !!(GP.on && guideOpen && appState.viewMode === 'edit' && appState.editStep === 3 && !cp && !st && !wl && !tl && !ghost && !relMode && !appState.splitMode
    && !(typeof DT === 'object' && DT && DT.on && DT.sub !== 'idle') && !(typeof skOn === 'function' && skOn()));
}
function gdPickStart() {
  const item = getCurrentItem(); if (!item) return false;
  if (!(item.site || []).some(x => !x.hide && gdIsWall(x))) { showToast('還沒有牆。先在「現場環境」建立房間或加一面牆，再從牆量', 'warning'); return false; }
  try { cpEnd(); stEnd(); tlEnd(); wlEnd(); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (appState.splitMode) splitSet(false); arPick = false; } catch (err) { console.warn(err); }
  if (typeof DT === 'object' && DT && DT.on && DT.sub !== 'idle') { try { dtCancel(); } catch {} }
  GP = { on: true, stage: 'pick', w: null, err: '' }; try { transformControls.detach(); } catch {}
  syncGuide(true); try { modeSync(); } catch {} return true;
}
function gdPickOff(quiet) {
  const was = GP.on; GP = { on: false, stage: '', w: null, err: '' }; gdFaceHov.visible = false; gdFacePk.visible = false; if (!was) return;
  try { modeSync(); } catch {} if (!quiet) syncGuide(true);
  try { if (appState.selectedObjs.length && appState.viewMode === 'edit' && appState.editStep === 3) refreshStep3SelectionUI(); } catch {}
}
function gdPickEsc(e) {
  if (!GP.on || modalBackdrop.classList.contains('open')) return false;
  if (!gdPickLive()) { gdPickOff(true); try { syncGuide(true); } catch {} return false; } /* 別的工具接手了：Esc 交給那個工具 */
  gdPickOff(); showToast('已取消從牆量', 'info'); return true;
}
/* 目前的射線（raycaster）點到哪面牆：{ax, a, sg（往室內）, f（室內面座標）, nm, id, hit} 或 {bad: 說明}
   只接受「面朝相機、而且是室內那一面」的牆面；被看穿的近牆（室外面、背面）、地板、樓板、天花都略過，不自動把室外面翻成室內面。
   點到牆頂（上視圖）或端面（前、後、左、右視圖）：那面牆只有一側是室內就用那一側；兩側都是室內（隔間牆）就看點在牆厚中線的哪一側 */
function gdFlat(x) { return Array.isArray(x.size) && x.size[1] < Math.min(x.size[0], x.size[2]); }
function gdPickRay() {
  const item = getCurrentItem(); if (!item) return null; try { editScene.updateMatrixWorld(true); } catch {}
  const objs = editContentGroup.children.filter(c => c.visible !== false && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer'));
  const ph = raycaster.intersectObjects(objs, false)[0], dir = raycaster.ray.direction, site = item.site || [], B = wNow();
  const woodBad = () => { const d = getObjectData(item, { kind: ph.object.userData.kind, id: ph.object.userData.id }); return { bad: `點到的是料「${(d && (d.name || d.label)) || '料'}」。請點牆朝室內的那一面` }; };
  let other = null;
  for (const h of wRaw()) {
    if (!h.face || h.object.visible === false) continue; const x = site.find(s => s.id === h.object.userData.site); if (!x || !Array.isArray(x.size)) continue;
    const n = h.face.normal; if (n.dot(dir) >= -1e-6) continue; /* 背面：從房間裡面看穿出去的那一面 */
    if (!gdIsWall(x)) { if (!other && !gdFlat(x)) other = gdWallNm(x) || '現場物件'; continue; } /* 地板、樓板、天花略過；柱、樑記下來，最後沒有牆才說 */
    const a = wAx(n), t = gdThickAx(x), P = wArr(h.point), w = B.find(b => b.id === x.id) || { id: x.id, wall: true, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) };
    let sg = 0;
    if (a === t) { const s0 = Math.sign(n.getComponent(a)) || 1; if (!wInner(B, w, a, s0, P)) continue; sg = s0; } /* 室外那一面：被看穿的近牆，略過 */
    else { const pi = wInner(B, w, t, 1, P), ni = wInner(B, w, t, -1, P); sg = pi && !ni ? 1 : ni && !pi ? -1 : pi && ni ? (P[t] >= (w.min[t] + w.max[t]) / 2 ? 1 : -1) : 0; if (!sg) continue; }
    if (ph && ph.distance < h.distance - 0.5) return woodBad();
    const g = gdWallNm(x), nm = g && g !== '牆' ? g : t === 0 ? (sg > 0 ? '左牆' : '右牆') : (sg > 0 ? '後牆' : '前牆');
    return { ax: t === 0 ? 'x' : 'z', a: t, sg, f: gdR1(sg > 0 ? w.max[t] : w.min[t]), id: x.id, nm, hit: h };
  }
  if (ph) return woodBad();
  if (other) return { bad: `點到的是「${other}」，不是牆。請點左、右、前、後牆朝室內的那一面` };
  return { bad: '沒有點到牆。請點左、右、前、後牆朝室內的那一面（上視圖可以點牆頂）' };
}
function gdPickTap(e) {
  if (!GP.on) return false; cpRay(e); const r = gdPickRay();
  if (!r || r.bad) { GP.err = r ? r.bad : '請點牆朝室內的那一面'; showToast(GP.err, 'warning'); syncGuide(true); return true; }
  GP.err = ''; GP.stage = 'dist'; GP.w = r; GP.focus = true; gdFaceShow(gdFacePk, r); gdFaceHov.visible = false; syncGuide(true); try { modeSync(); } catch {} return true;
}
function gdWallCommit(d) {
  const item = getCurrentItem(), w = GP.w; if (!item || !GP.on || GP.stage !== 'dist' || !w) return false;
  if (!Number.isFinite(d)) { showToast(`請輸入離${w.nm}幾 mm`, 'warning'); return false; }
  const dd = gdR1(d), v = gdR1(w.f + w.sg * dd), name = `距${w.nm} ${gdN(dd)}`.slice(0, 60);
  gdUi.d = String(dd); gdUi.ax = w.ax; gdPickOff(true);
  let id = ''; guideChanged('新增參考線', () => guideList(item).push({ id: id = uid('gd'), axis: w.ax, v, name, wall: String(w.nm).slice(0, 40), d: dd, wid: w.id, sg: w.sg }));
  gdAfterAdd(id); showToast(`已建參考線「${name}」（${w.ax.toUpperCase()} = ${gdN(v)}）`); return true;
}
/* 點擊：從牆量時由這裡接（在基準面、選取之前）；別的工具接手了就自動取消從牆量 */
{ const _et = editTap; editTap = function (e) { if (GP.on) { if (gdPickLive()) { if (e && e.button > 0) return; gdPickTap(e); return; } gdPickOff(true); syncGuide(true); } return _et.apply(this, arguments); }; }
{ const _tt = touchTap; touchTap = function (e) { if (GP.on) { if (gdPickLive()) { try { editScene.updateMatrixWorld(true); } catch {} gdPickTap(e); return; } gdPickOff(true); syncGuide(true); } return _tt.apply(this, arguments); }; }
/* 直接拖料：從牆量時不開始（拖曳的 pointerdown 已先建好 bodyDrag，這裡取消） */
editCanvasWrap.addEventListener('pointerdown', () => { if (bodyDrag && !bodyDrag.on && gdPickLive()) { bodyDrag = null; editOrbit.enabled = true; } }, true);
/* 滑過牆面：可以點的面變淡紫色 */
editRenderer.domElement.addEventListener('pointermove', (e) => {
  if (!GP.on) return; if (e.pointerType === 'touch' || e.buttons || !gdPickLive()) { if (gdFaceHov.visible) gdFaceHov.visible = false; return; }
  GP.mv = { clientX: e.clientX, clientY: e.clientY, pointerType: e.pointerType }; if (GP.raf) return;
  GP.raf = requestAnimationFrame(() => { GP.raf = 0; if (!gdPickLive() || !GP.mv) return; cpRay(GP.mv); const r = gdPickRay(); gdFaceShow(gdFaceHov, r && !r.bad ? r : null); });
});
editRenderer.domElement.addEventListener('pointerleave', () => { gdFaceHov.visible = false; });
/* 基準面開始新增／點面／修改：從牆量讓位 */
/* 其他工具開始（複製／移動、拉伸、貼牆放料、量尺、放角材）：從牆量自動關掉 */
['cpStart', 'stStart', 'wlStart', 'tlStart', 'fgStart'].forEach(k => { try { const f = eval(k); if (typeof f !== 'function') return; const w = function (...a) { if (GP.on) { gdPickOff(true); try { syncGuide(true); } catch {} } return f.apply(this, a); }; eval(k + ' = w'); } catch (err) { console.warn(err); } });
['dtFaceStart', 'dtNew', 'dtEditStart'].forEach(k => { try { const f = eval(k); if (typeof f !== 'function') return; const w = function (...a) { if (GP.on) { gdPickOff(true); syncGuide(true); } return f.apply(this, a); }; if (k === 'dtFaceStart') dtFaceStart = w; else if (k === 'dtNew') dtNew = w; else dtEditStart = w; } catch (err) { console.warn(err); } });
{ const _mn = modeNow; modeNow = function () { if (GP.on && gdPickLive()) return GP.stage === 'dist' && GP.w ? ['rel', '參考線・從牆量', `打離${GP.w.nm}幾 mm（正數＝往室內），Enter 建線 · Esc 取消`] : ['rel', '參考線・從牆量', '點左、右、前、後牆朝室內的那一面 · Esc 取消']; return _mn(); }; }
{ const _b = buildEditScene; buildEditScene = function (...a) { const r = _b.apply(this, a); try { if (GP.on) transformControls.detach(); gdSubSync(); if (gdHiIds.length) gdHiApply(); gdBadgeC.k = ''; gdLabelFit(); gdSelPlace(); } catch (err) { console.warn(err); } return r; }; }
/* 選取改變、相機轉動停下：重新擺參考線面板（不蓋住選取的料） */
var gdSelK = '';
function gdSelPlace() { const k = (appState.selectedObjs || []).map(r => r.kind + ':' + r.id).join(); if (k === gdSelK) return; gdSelK = k; gdPlaceSoon(); }
/* ---------- 面板事件（新面板用 data-gd，舊的 data-g 監聽器碰不到） ---------- */
guidePanel.addEventListener('click', (e) => {
  const item = getCurrentItem(); if (!item) return; const b = e.target.closest?.('[data-gd]');
  if (!b) { if (guidePanel.classList.contains('gd-min') && !GP.on && !e.target.closest?.('button,input,select,a,label') && e.target.closest?.('.gd-peek')) { gdUi.min = false; syncGuide(true); } return; }
  const act = b.dataset.gd, L = guideList(item), gd = L.find(x => x.id === b.dataset.id), val = (q) => { const i = guidePanel.querySelector(q); return i && i.value !== '' && i.value != null ? Number(i.value) : NaN; };
  if (act === 'close') { guideOpen = false; gdUi.auto = false; gdUi.keep = false; gdPickOff(true); return syncGuide(true); }
  if (act === 'min') { if (GP.on && !gdUi.auto) return; const was = gdMinNow(); if (was && gdUi.auto) { gdUi.auto = false; gdUi.keep = true; } gdUi.min = !was; if (gdUi.min) gdUi.keep = false; syncGuide(true); if (!gdUi.min) { try { guidePanel.scrollTop = 0; } catch {} } return; }
  if (act === 'wall') return gdPickStart();
  if (act === 'pickx') { gdPickOff(); return syncGuide(true); }
  if (act === 'wallok') return gdWallCommit(val('#gd-d'));
  if (act === 'add') { const sel = guidePanel.querySelector('#gd-axis'); return gdAdd(sel && ['x', 'y', 'z'].includes(sel.value) ? sel.value : gdUi.ax, val('#gd-v')); }
  if (act === 'edge') { const o = val('#gd-off'); return gdEdgeGo(b.dataset.axis, Number(b.dataset.side), Number.isFinite(o) ? o : 0); }
  if (!gd) return;
  if (act === 'del') return guideChanged('刪除參考線', () => { item.guides = L.filter(x => x !== gd); });
  if (act === 'hide') return guideChanged(gd.hide ? '顯示參考線' : '隱藏參考線', () => { if (gd.hide) delete gd.hide; else gd.hide = 1; });
  if (act === 'snap') return gdSnapGo(gd, b.dataset.m);
});
guidePanel.addEventListener('input', (e) => { const t = e.target; if (!t || !t.id) return; if (t.id === 'gd-d') gdUi.d = t.value; else if (t.id === 'gd-v') gdUi.v = t.value; else if (t.id === 'gd-off') { const v = Number(t.value); gdUi.off = t.value === '' || !Number.isFinite(v) ? 0 : v; } });
guidePanel.addEventListener('change', (e) => {
  const t = e.target; if (!t) return;
  if (t.id === 'gd-axis') { gdUi.ax = ['x', 'y', 'z'].includes(t.value) ? t.value : 'x'; const i = guidePanel.querySelector('#gd-v'); if (i) i.placeholder = `${gdUi.ax === 'y' ? '離地高度' : gdUi.ax.toUpperCase() + ' 座標'} mm`; return; }
  const id = t.dataset && t.dataset.gdV; if (!id) return; const item = getCurrentItem(), gd = guideList(item).find(x => x.id === id), v = Number(t.value);
  if (!gd || t.value === '' || !Number.isFinite(v)) return syncGuide(true); if (Math.abs(gd.v - v) < 0.05) return; guideChanged('移動參考線', () => { gd.v = gdR1(v); });
});
guidePanel.addEventListener('keydown', (e) => {
  const t = e.target; if (e.key !== 'Enter' || !t) return;
  if (t.id === 'gd-v') { e.preventDefault(); guidePanel.querySelector('[data-gd="add"]')?.click(); }
  else if (t.id === 'gd-d') { e.preventDefault(); gdWallCommit(t.value !== '' ? Number(t.value) : NaN); }
  else if (t.dataset && t.dataset.gdV) { e.preventDefault(); t.blur?.(); }
});
/* ---------- 繪製：房間範圍內的淡紫直立框、高度線方框＋十字、名稱標籤；吸到時亮起 ---------- */
function gdSpan(item, gd) {
  const R = gd ? gdRoomAt(item, gd.axis, gd.v) : gdRoom(item); if (R && R.y1 > R.y0 && R.x1 > R.x0 && R.z1 > R.z0) return { x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, y0: R.y0, y1: R.y1, room: !!R.room };
  let s = [-3000, 3000, -3000, 3000]; try { s = p110Span(item); } catch {}
  const tops = (item.assemblyItems || []).map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean).map(b => b.max[1] + 200);
  return { x0: s[0], x1: s[1], z0: s[2], z1: s[3], y0: 0, y1: Math.max(2400, ...tops), room: false };
}
const gdTexCache = new Map();
function gdTex(text) {
  if (gdTexCache.has(text)) return gdTexCache.get(text);
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 48px system-ui, sans-serif'; x.font = font; const w = Math.ceil(x.measureText(text).width) + 44; c.width = w; c.height = 76;
  x.font = font; x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = '#7c3aed'; x.lineWidth = 5; x.beginPath(); x.roundRect(4, 4, w - 8, 68, 20); x.fill(); x.stroke();
  x.fillStyle = '#5b21b6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { aspect: w / 76 }; if (gdTexCache.size > 80) gdTexCache.clear(); gdTexCache.set(text, t); return t;
}
addGuides = function (g, item) {
  if (g !== editContentGroup || appState.editStep !== 3) return; const L = (item.guides || []).filter(gd => gd && !gd.hide && ['x', 'y', 'z'].includes(gd.axis) && Number.isFinite(gd.v)); if (!L.length) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z); let S0 = null; const span = (gd) => { const R = gdRoomAt(item, gd.axis, gd.v); if (R && R.y1 > R.y0 && R.x1 > R.x0 && R.z1 > R.z0) return R; return S0 || (S0 = gdSpan(item)); };
  L.forEach(gd => {
    const S = span(gd), hi = gdHiIds.includes(gd.id), seg = []; let fill = null, lp = null;
    if (gd.axis === 'y') { const y = gd.v, { x0, x1, z0, z1 } = S, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; seg.push(V(x0, y, z0), V(x1, y, z0), V(x1, y, z0), V(x1, y, z1), V(x1, y, z1), V(x0, y, z1), V(x0, y, z1), V(x0, y, z0), V(x0, y, cz), V(x1, y, cz), V(cx, y, z0), V(cx, y, z1)); lp = V(x0 + (x1 - x0) * 0.12, y, z1); }
    else {
      const ax = gd.axis === 'x', v = gd.v, { y0, y1 } = S, c0 = ax ? S.z0 : S.x0, c1 = ax ? S.z1 : S.x1, P = (c, y) => ax ? V(v, y, c) : V(c, y, v);
      seg.push(P(c0, y0), P(c1, y0), P(c0, y1), P(c1, y1), P(c0, y0), P(c0, y1), P(c1, y0), P(c1, y1));
      fill = new THREE.Mesh(new THREE.PlaneGeometry(c1 - c0, y1 - y0), new THREE.MeshBasicMaterial({ color: GD_COL, transparent: true, opacity: hi ? 0.14 : 0.045, side: THREE.DoubleSide, depthWrite: false }));
      if (ax) fill.rotation.y = Math.PI / 2; fill.position.copy(P((c0 + c1) / 2, (y0 + y1) / 2)); lp = P(c1 - (c1 - c0) * 0.08, y0 + (y1 - y0) * 0.86);
    }
    const ln = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), new THREE.LineBasicMaterial({ color: hi ? GD_HI : GD_COL, transparent: true, opacity: hi ? 1 : 0.8, depthTest: false }));
    ln.renderOrder = 5; ln.userData = { guide: gd.id, gdK: 'line' }; ln.raycast = () => {}; g.add(ln);
    if (fill) { fill.renderOrder = 4; fill.userData = { guide: gd.id, gdK: 'fill' }; fill.raycast = () => {}; g.add(fill); }
    /* 名稱標籤：螢幕上固定大小（約 22px 高、字約 14px），遠處或被料擋住也看得到，不攔滑鼠 */
    try { const tex = gdTex(gdTitle(item, gd)), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true })); sp.position.copy(lp); sp.renderOrder = 21; sp.userData = { guide: gd.id, gdK: 'label', asp: tex.userData.aspect }; sp.raycast = () => {}; g.add(sp); } catch (err) { console.warn(err); }
  });
  gdLabelFit();
};
/* 標籤大小：照「這個位置 1px 是幾 mm」換算（和起算端亮點、量尺同一套），轉視角、縮放時跟著更新 */
var GD_LBL_PX = 22;
function gdLabelFit() {
  const L = editContentGroup.children.filter(c => c.isSprite && c.userData && c.userData.gdK === 'label'); if (!L.length) return 0;
  let rect = null; try { rect = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rect || !(rect.width > 0 && rect.height > 0)) return 0;
  try { editCamera.updateMatrixWorld(true); } catch {} const ax = new THREE.Vector3().setFromMatrixColumn(editCamera.matrixWorld, 0), q = new THREE.Vector3(), sc = (v) => { q.copy(v).project(editCamera); return [(q.x + 1) / 2 * rect.width, (1 - q.y) / 2 * rect.height]; };
  L.forEach(sp => { const a = sc(sp.position), b = sc(sp.position.clone().add(ax)), k = 1 / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1])), h = Number.isFinite(k) ? Math.min(2e5, GD_LBL_PX * k) : 100; sp.scale.set(h * (sp.userData.asp || 3), h, 1); });
  return L.length;
}
try { editOrbit.addEventListener('change', () => { try { gdLabelFit(); } catch (err) { console.warn(err); } }); } catch (err) { console.warn(err); }
function gdHiApply() {
  editContentGroup.children.forEach(c => { const u = c.userData; if (!u || !u.guide || !u.gdK || !c.material) return; const on = gdHiIds.includes(u.guide);
    if (u.gdK === 'line') { c.material.color.setHex(on ? GD_HI : GD_COL); c.material.opacity = on ? 1 : 0.8; } else if (u.gdK === 'fill') c.material.opacity = on ? 0.14 : 0.045; });
  try { guidePanel.querySelectorAll('[data-gd-row]').forEach(r => r.classList.toggle('gd-hi', gdHiIds.includes(r.dataset.gdRow))); } catch {}
}
function gdHiSet(ids, ms) {
  const nx = ids ? [...ids] : []; if (gdHiTimer) { clearTimeout(gdHiTimer); gdHiTimer = null; }
  const ch = nx.join() !== gdHiIds.join(); gdHiIds = nx; if (ch) gdHiApply();
  if (nx.length) gdHiTimer = setTimeout(() => { gdHiTimer = null; gdHiIds = []; gdHiApply(); }, ms || 700);
}
function gdHiFlash(ids) { gdHiSet(ids, 1600); }
/* ---------- 吸附：參考線比牆近吸參考線；Alt 不吸參考線；徽章寫吸到什麼 ---------- */
var gdBadgeC = { k: '', t: '' };
function gdBadgeText(src, gS, lock, best) {
  const it = getCurrentItem(), ks = [0, 1, 2].filter(k => k !== lock && best[k] !== null);
  const gs = ks.filter(k => src[k] === 'g' && gS[k]);
  /* 拖曳中每格都會呼叫：吸到的線（和料的哪一邊）沒變就沿用上次的字 */
  const key = (it && it.id) + '|' + ks.map(k => src[k] + (src[k] === 'g' && gS[k] ? gS[k][2].id + '@' + gS[k][2].v + gS[k][3] : '')).join(',');
  if (key === gdBadgeC.k) return gdBadgeC.t; gdBadgeC.k = key; gdBadgeC.t = gdBadgeText0(it, ks, gs, src, gS); return gdBadgeC.t;
}
function gdBadgeText0(it, ks, gs, src, gS) {
  if (gs.length) return '吸到參考線' + gs.map(k => `「${gdTitle(it, gS[k][2])}」（料${gdEdgeW(gS[k][2].axis, gS[k][3])}）`).join('、');
  return ks.length && ks.every(k => src[k] === 'w') ? '已磁吸對齊牆面' : '已磁吸對齊表面';
}
applyMagneticSnapping = function (dragObj) {
  clearSnapGuides(); gdSnapInfo = null; if (!appState.magneticSnap || transformControls.mode !== 'translate') { gdHiSet(null); return; }
  dragObj.updateMatrixWorld(true);
  const dragBox = new THREE.Box3().setFromObject(dragObj), TH = snapTol(dragObj), PROX = 160;
  let bestDx = null, bestDy = null, bestDz = null, pX = null, pY = null, pZ = null;
  const tryA = (cd, nd, pl, cp) => (Math.abs(nd) <= TH && (cd === null || Math.abs(nd) < Math.abs(cd))) ? [nd, pl] : [cd, cp];
  [bestDy, pY] = tryA(bestDy, -dragBox.min.y, 0, pY);
  const selSet = new Set(appState.selectedObjs.map(s => selKey(s.kind, s.id)));
  const wB = wAlt ? [] : wNow(), wS = [null, null, null], wC = [0, 1, 2].map(k => (dragBox.min.getComponent(k) + dragBox.max.getComponent(k)) / 2);
  wB.forEach(w => [0, 1, 2].forEach(a => { if (![0, 1, 2].every(k => k === a || (dragBox.max.getComponent(k) > w.min[k] + 1 && dragBox.min.getComponent(k) < w.max[k] - 1))) return;
    [[w.max[a] - dragBox.min.getComponent(a), 1, w.max[a]], [w.min[a] - dragBox.max.getComponent(a), -1, w.min[a]]].forEach(([d, sg, p]) => { if (Math.abs(d) > TH * (a === 1 ? 1 : 2.4) || (wS[a] && Math.abs(wS[a][0]) <= Math.abs(d)) || (!wAlt && !wInner(wB, w, a, sg, wC))) return; wS[a] = [d, p]; }); }));
  for (const other of editContentGroup.children) { if (other.userData?.site) continue;
    if (other === dragObj || (other.userData?.kind !== 'wood' && other.userData?.kind !== 'layer' && !other.userData?.site) || selSet.has(selKey(other.userData.kind, other.userData.id))) continue;
    const o = new THREE.Box3().setFromObject(other);
    if (dragBox.max.y + PROX >= o.min.y && dragBox.min.y - PROX <= o.max.y && dragBox.max.z + PROX >= o.min.z && dragBox.min.z - PROX <= o.max.z) [[o.max.x - dragBox.min.x, o.max.x], [o.min.x - dragBox.max.x, o.min.x], [o.min.x - dragBox.min.x, o.min.x], [o.max.x - dragBox.max.x, o.max.x]].forEach(([d, p]) => { [bestDx, pX] = tryA(bestDx, d, p, pX); });
    if (dragBox.max.x + PROX >= o.min.x && dragBox.min.x - PROX <= o.max.x && dragBox.max.z + PROX >= o.min.z && dragBox.min.z - PROX <= o.max.z) [[o.max.y - dragBox.min.y, o.max.y], [o.min.y - dragBox.max.y, o.min.y], [o.min.y - dragBox.min.y, o.min.y], [o.max.y - dragBox.max.y, o.max.y]].forEach(([d, p]) => { [bestDy, pY] = tryA(bestDy, d, p, pY); });
    if (dragBox.max.x + PROX >= o.min.x && dragBox.min.x - PROX <= o.max.x && dragBox.max.y + PROX >= o.min.y && dragBox.min.y - PROX <= o.max.y) [[o.max.z - dragBox.min.z, o.max.z], [o.min.z - dragBox.max.z, o.min.z], [o.min.z - dragBox.min.z, o.min.z], [o.max.z - dragBox.max.z, o.max.z]].forEach(([d, p]) => { [bestDz, pZ] = tryA(bestDz, d, p, pZ); });
  }
  farAlign(dragObj, dragBox, selSet, (d, p) => { [bestDx, pX] = tryA(bestDx, d, p, pX); }, (d, p) => { [bestDz, pZ] = tryA(bestDz, d, p, pZ); });
  /* 參考線：每軸最近的一條（下緣、上緣、中心取最近）；按住 Alt 不吸；直接拖料鎖住的那一軸（離地高度）不算 */
  const lock = bodyDrag && bodyDrag.on && bodyDrag.main && bodyDrag.main.m === dragObj ? bodyDrag.lk : -1, gS = [null, null, null];
  if (!wAlt) guideSnapList().forEach(gd => { const k = gdAxI(gd.axis); if (k === lock || !Number.isFinite(gd.v)) return; const lo = dragBox.min.getComponent(k), hi = dragBox.max.getComponent(k), c = (lo + hi) / 2;
    [[gd.v - lo, 'min'], [gd.v - hi, 'max'], [gd.v - c, 'mid']].forEach(([d, e]) => { if (Math.abs(d) <= TH && (!gS[k] || Math.abs(d) < Math.abs(gS[k][0]))) gS[k] = [d, gd.v, gd, e]; }); });
  const B = [[bestDx, pX], [bestDy, pY], [bestDz, pZ]], src = ['', '', ''];
  [0, 1, 2].forEach(k => { const g = gS[k]; if (g && (B[k][0] === null || Math.abs(g[0]) < Math.abs(B[k][0]))) { B[k] = [g[0], g[1]]; src[k] = 'g'; } });
  /* 牆：照舊對料用 2.4 倍規則（料貼牆不變）；但參考線比牆近時吸參考線 */
  [0, 1, 2].forEach(k => { const w = wS[k]; if (!w || !(B[k][0] === null || Math.abs(w[0]) / (k === 1 ? 1 : 2.4) <= Math.abs(B[k][0]))) return; const g = gS[k]; if (g && Math.abs(g[0]) < Math.abs(w[0])) { B[k] = [g[0], g[1]]; src[k] = 'g'; } else { B[k] = w; src[k] = 'w'; } });
  [[bestDx, pX], [bestDy, pY], [bestDz, pZ]] = B;
  let snapped = false;
  if (bestDx !== null) { dragObj.position.x += bestDx; snapped = true; } if (bestDy !== null) { dragObj.position.y += bestDy; snapped = true; } if (bestDz !== null) { dragObj.position.z += bestDz; snapped = true; }
  const badge = document.getElementById('snap-badge'), best = [bestDx, bestDy, bestDz], hiIds = [0, 1, 2].filter(k => src[k] === 'g' && k !== lock && best[k] !== null && gS[k]).map(k => gS[k][2].id);
  gdHiSet(hiIds);
  if (snapped) {
    if (pX !== null) drawSnapPlaneGuide('x', pX, dragObj.position); if (pY !== null) drawSnapPlaneGuide('y', pY, dragObj.position); if (pZ !== null) drawSnapPlaneGuide('z', pZ, dragObj.position);
    const txt = gdBadgeText(src, gS, lock, best); gdSnapInfo = { txt, hi: hiIds, src: [...src] }; const bt = document.getElementById('snap-badge-t'); if (bt) bt.textContent = txt; badge.title = txt;
    badge.classList.add('active'); if (snapBadgeTimer) clearTimeout(snapBadgeTimer); snapBadgeTimer = setTimeout(() => badge.classList.remove('active'), 500);
  }
};
/* ---------- 放的位置 ---------- */
/* 選取的料投影到畫面上的範圍（相對 editCanvasWrap）；沒有選取＝null */
function gdSelRect(W) {
  const sel = appState.selectedObjs || []; if (!sel.length) return null; const ms = editContentGroup.children.filter(c => c.userData && sel.some(r => r.kind === c.userData.kind && r.id === c.userData.id)); if (!ms.length) return null;
  let rc = null; try { rc = editRenderer.domElement.getBoundingClientRect(); } catch {} if (!rc || !(rc.width > 0)) return null; try { editCamera.updateMatrixWorld(true); } catch {}
  const b = new THREE.Box3(); ms.forEach(m => b.expandByObject(m)); if (b.isEmpty()) return null; const q = new THREE.Vector3(); let l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity;
  for (let i = 0; i < 8; i++) { q.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(editCamera); const x = (q.x + 1) / 2 * rc.width + rc.left - W.left, y = (1 - q.y) / 2 * rc.height + rc.top - W.top; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); bt = Math.max(bt, y); }
  if (![l, t, r, bt].every(Number.isFinite)) return null; l = Math.max(0, l - 12); t = Math.max(0, t - 12); r = Math.min(W.width, r + 12); bt = Math.min(W.height, bt + 12); return r > l && bt > t ? { l, t, r, b: bt } : null;
}
var gdPlaceN = 0;
function gdPlace() {
  const P = guidePanel; if (P.style.display !== 'flex') return;
  const W = editCanvasWrap.getBoundingClientRect(); if (!(W.width > 0 && W.height > 0)) return;
  const vis = (el) => { if (!el || el === P || P.contains(el)) return null; const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return null; if (b.right <= W.left || b.left >= W.right || b.bottom <= W.top || b.top >= W.bottom) return null; return b; };
  const clr = () => ['left', 'right', 'top', 'bottom', 'max-height'].forEach(k => P.style.removeProperty(k)), px = (k, v) => P.style.setProperty(k, Math.round(v) + 'px', 'important');
  clr();
  if (gdPhone() || document.body.classList.contains('phone-ui')) {
    if (!gdMinNow()) return;
    if (GP.on && GP.stage === 'dist') { const pl = vis(document.getElementById('edit-pills')); px('top', pl ? pl.bottom - W.top + 8 : 60); P.style.setProperty('bottom', 'auto', 'important'); return; }
    /* 基準面小條也在下緣：參考線小條排在它上面（基準面的位置不動） */
    const dm = datumPanel && datumPanel.style.display === 'flex' && (typeof dtMinNow === 'function' ? dtMinNow() : datumPanel.classList.contains('dt-min')) ? vis(datumPanel) : null;
    const vb = vis(viewBar), gz = vis(axisGz), L = vb ? vb.right - W.left + 8 : 14, Rt = gz ? W.right - gz.left + 8 : 14;
    if (dm) { P.style.setProperty('--gd-b', Math.round(W.bottom - dm.top + 6) + 'px'); return; }
    if (W.width - L - Rt >= 240) { px('left', L); px('right', Rt); P.style.setProperty('--gd-b', '8px'); return; }
    const R = P.getBoundingClientRect(); let b = 10; [viewBar, axisGz].forEach(el => { const r = vis(el); if (!r || r.right <= R.left || r.left >= R.right) return; b = Math.max(b, W.bottom - r.top + 8); });
    P.style.setProperty('--gd-b', Math.round(b) + 'px'); return;
  }
  /* 電腦：找一個不碰到其他面板／按鈕列／工具列／狀態列／座標軸、也不蓋住選取的料的位置；整個放不下就自動收成小條（小條也找空位） */
  const mini = gdMinNow(), R0 = P.getBoundingClientRect(), x0 = R0.left - W.left, t0 = R0.top - W.top, M = 8;
  P.style.setProperty('max-height', 'none', 'important'); const natH = Math.max(P.scrollHeight || 0, P.getBoundingClientRect().height); P.style.removeProperty('max-height');
  if (!mini) { gdUi.natH = natH; gdUi.natW = R0.width; }
  const pw = mini ? R0.width : R0.width, fullW = gdUi.natW || 318, fullH = gdUi.natH || 300;
  const pills = document.getElementById('edit-pills'), byId = (id) => document.getElementById(id);
  const els = [...(pills ? pills.children : []), datumPanel, sitePanel, byId('add-palette'), byId('mode-chip'), axisGz, byId('axis-gizmo'), viewBar, byId('edit-dims-hud'), editCanvasWrap.querySelector('.cam-mode-pill'), byId('cam-mark'), byId('right-inspector'),
    typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null];
  const rs = [...new Set(els)].map(vis).filter(Boolean).map(b => ({ l: b.left - W.left, t: b.top - W.top, r: b.right - W.left, b: b.bottom - W.top }));
  const sr = gdSelRect(W), big = sr && (sr.r - sr.l) * (sr.b - sr.t) > W.width * W.height * 0.55;
  const pal = vis(byId('add-palette'));
  const search = (w, need, obs, xsOnly) => {
    const xs = (xsOnly || [...new Set([x0, pal ? pal.right - W.left + 10 : x0, 14, W.width - w - 14, ...obs.map(r => r.r + 10), ...obs.map(r => r.l - w - 10)].map(Math.round))]).filter(x => x >= 4 && x + w <= W.width - 4);
    const tops = [...new Set([t0, 12, ...obs.map(r => r.b + M)].map(Math.round))].filter(t => t >= 8 && t < W.height - 40).sort((a, b) => a - b);
    const room = (x, t) => { const hx = (r) => r.r > x - 4 && r.l < x + w + 4; if (obs.some(r => hx(r) && r.t < t + 4 && r.b > t - 4)) return -1; let lim = W.height - M; obs.forEach(r => { if (hx(r) && r.t >= t) lim = Math.min(lim, r.t - M); }); return lim - t; };
    let pick = null; for (const t of tops) for (const x of xs) { const h = room(x, t); if (h >= need && (!pick || Math.abs(x - x0) + Math.abs(t - t0) < Math.abs(pick.x - x0) + Math.abs(pick.t - t0))) pick = { x, t, h }; }
    return pick;
  };
  const withSel = sr && !big ? rs.concat([sr]) : rs, needFull = Math.min(fullH, 260);
  /* 電腦版的收起（使用者按的）：小條照樣找空位 */
  const placeMini = () => { const h = Math.max(36, R0.height); const c = search(pw, h, withSel) || search(pw, h, rs); if (!c) return false; if (Math.abs(c.x - x0) > 0.5) px('left', c.x); if (Math.abs(c.t - t0) > 0.5) px('top', c.t); return true; };
  if (mini && !gdUi.auto) { placeMini(); return; }
  let c = search(fullW, needFull, withSel);
  /* 避不開選取的料：貼畫布左緣或右緣（離選取的料遠的那一邊） */
  if (!c && sr && !big) { const cx = (sr.l + sr.r) / 2, edges = cx > W.width / 2 ? [14, W.width - fullW - 14] : [W.width - fullW - 14, 14]; c = search(fullW, needFull, rs, edges.map(Math.round)); }
  if (!c) c = search(fullW, needFull, rs);
  if (mini) { /* 自動收起中：放得下整個就展開 */
    if (c && gdPlaceN < 3) { gdUi.auto = false; gdPlaceN++; try { syncGuide(true); } finally { gdPlaceN--; } return; }
    placeMini(); return;
  }
  if (!c && gdUi.keep) { c = search(fullW, 90, rs); if (c) { if (Math.abs(c.x - x0) > 0.5) px('left', c.x); if (Math.abs(c.t - t0) > 0.5) px('top', c.t); px('max-height', Math.max(90, Math.min(c.h, natH))); } return; }
  if (!c) { if (gdPlaceN < 3) { gdUi.auto = true; gdPlaceN++; try { syncGuide(true); } finally { gdPlaceN--; } return; } return; }
  if (Math.abs(c.x - x0) > 0.5) px('left', c.x); if (Math.abs(c.t - t0) > 0.5) px('top', c.t); if (c.h < natH - 0.5) px('max-height', Math.max(90, c.h));
}
let gdPlaceRaf = 0; function gdPlaceSoon() { if (gdPlaceRaf || guidePanel.style.display !== 'flex') return; gdPlaceRaf = requestAnimationFrame(() => { gdPlaceRaf = 0; try { gdPlace(); } catch (err) { console.warn(err); } }); }
try { const mo = new MutationObserver(gdPlaceSoon); [datumPanel, sitePanel].forEach(el => el && mo.observe(el, { attributes: true, attributeFilter: ['style', 'class'] })); const pl = document.getElementById('edit-pills'); if (pl) mo.observe(pl, { attributes: true, subtree: true, childList: true, attributeFilter: ['style', 'class'] }); new ResizeObserver(gdPlaceSoon).observe(editCanvasWrap); window.addEventListener('resize', gdPlaceSoon); } catch (err) { console.warn(err); }
{ const _f = dtPanelFit; dtPanelFit = function (...a) { const r = _f.apply(this, a); gdPlaceSoon(); return r; }; }
try { editOrbit.addEventListener('end', () => { if (appState.selectedObjs.length) gdPlaceSoon(); }); } catch (err) { console.warn(err); }
/* 基準面開、關、收起（有過場動畫或晚一格才定位）：稍後再擺一次 */
try { const mo2 = new MutationObserver(() => { gdPlaceSoon(); setTimeout(gdPlaceSoon, 260); }); if (datumPanel) mo2.observe(datumPanel, { attributes: true, attributeFilter: ['style', 'class'] }); } catch (err) { console.warn(err); }
/* ---------- 使用者實測補 ---------- */
/* 名稱開頭是英數字（RC 柱、RC 樑）前面空一格 */
function gdSp(n) { n = String(n == null ? '' : n); return /^[A-Za-z0-9]/.test(n) ? ' ' + n : n; }
/* 游標旁的提示框：靠近畫布右緣／下緣時改到游標左邊／上方，整個框留在畫布內 */
function tipFit(el, cx, cy) {
  const wr = editCanvasWrap.getBoundingClientRect(), W = Number(wr.width) || 0, H = Number(wr.height) || 0, w = Number(el.offsetWidth) || 0, h = Number(el.offsetHeight) || 0, mx = cx - wr.left, my = cy - wr.top;
  let x = mx + 18, y = my + 20; if (x + w > W - 8) x = mx - 18 - w; if (y + h > H - 8) y = my - 14 - h;
  x = Math.max(8, Math.min(W - w - 8, x)); y = Math.max(8, Math.min(H - h - 8, y)); el.style.left = `${Math.round(x)}px`; el.style.top = `${Math.round(y)}px`; return [x, y];
}
{ const _s = stTipShow; stTipShow = function (...a) { const r = _s.apply(this, a); try { if (st && st.stage === 'drag' && Number.isFinite(st.mx) && Number.isFinite(st.my)) tipFit(stTip, st.mx, st.my); } catch (err) { console.warn(err); } return r; }; }
{ const _w = wlShow; wlShow = function (e, ...a) { const r = _w.call(this, e, ...a); try { if (e && Number.isFinite(e.clientX) && Number.isFinite(e.clientY) && wl && wl.c && !wl.c.bad) tipFit(wlTip, e.clientX, e.clientY); } catch (err) { console.warn(err); } return r; }; }
/* ── 119T end ── */
"""
R("/* ── 119S end ── */\n</script>", "/* ── 119S end ── */" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119T ok')
