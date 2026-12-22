# 120L：2026-12-22 操作介面總審查找到的 12 項（使用者：「12 項全部修」）。
#  1 步驟 1 加入同規格原料會多一筆，放料只算第一筆 → 總表多備料。改成合併：自動跟著用量的那筆，填幾支就是備幾支；自己填過的那筆，再加就是相加；都不低於裁切需要的支數。
#  2 刪除工項救不回來，按 Ctrl+Z 還退掉別的工項的動作 → 刪除後、做下一個修改之前，復原會先把工項拿回來。
#  3 手機新增工項後工項庫蓋住畫面 → 新增後自動收起；工項庫開著時點旁邊就收。
#  4 手機步驟 1、2 只看到 3D → 切到步驟 1、2 自動打開表單，收起來後畫布上有「加原料／加裁切」按鈕。
#  5 手機舞台進度條寬 0 → 自己一排。
#  6 電腦版底部提示互相蓋 → 提示讓開底部的小條；橫幅和左下小條講同一件事時只留橫幅。
#  7 按下的按鈕滑鼠停在上面會白底白字。   8 搜尋框找得到工具。
#  9 有房間時沒選哪一面也能產生骨架 → 先問；真的要照預設大小放地板就再按一次。
# 10 重疊提醒沒有按鈕、叫手機按 Ctrl+Z → 提醒帶「復原」鈕，手指操作時的文字改成「復原」。
# 11 手機提示蓋住頂列和視窗標題 → 改放工具列下面；開視窗就收掉舊提示；有復原鈕的 6 秒改 4.5 秒。
# 12 手機頂列按鈕加高；骨架視窗的選單不再被切字。
# 另外兩項（修的時候測到的，線上版也有）：
#  a 用 Tab 跳到數字欄馬上打字，新數字會接在舊的後面或少一個字 → 一進欄位就全選，已經開始打字就不再重選。
#  b 骨架總長、總寬打錯成幾公里，整個網頁卡死 → 超過 30 公尺、或估計超過 1200 支就擋下來說原因。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1: print('FAIL', n, old[:90]); sys.exit(1)
    s = s.replace(old, new)

# 1
R("pushUndoSnapshot(`新增原料「${name}」`); item.rawMaterials.push({ id: uid('raw'), name, w, h, length, qty, color: '#d4a373' }); saveLibraryToStorage(); renderAll(false); return;",
  "pushUndoSnapshot(`新增原料「${name}」`); const same = typeof rawMerge === 'function' ? rawMerge(item, { name, w, h, length, qty }) : ''; if (!same) item.rawMaterials.push({ id: uid('raw'), name, w, h, length, qty, color: '#d4a373' }); saveLibraryToStorage(); renderAll(false); if (same) showToast(same); return;")
# 2
R("個施工子步驟，刪除後無法復原。`, () => { appState.library = appState.library.filter(x => x.id !== id);",
  "個施工子步驟。刪錯了馬上按「復原」可以拿回來，做了其他修改就不行了。`, () => { if (typeof delKeep === 'function') delKeep(t); appState.library = appState.library.filter(x => x.id !== id);")
R("saveLibraryToStorage(); showToast('已刪除工項'); renderAll(true); });", "saveLibraryToStorage(); renderAll(true); showToast(`已刪除工項「${t?.name}」`); });")
R("function pushUndoSnapshot(label = '修改工項') { const item = getCurrentItem(); if (!item) return; ", "function pushUndoSnapshot(label = '修改工項') { const item = getCurrentItem(); if (!item) return; if (typeof delStack !== 'undefined' && delStack) delStack.length = 0; ")
# 4
R("'目前尚無原料。請在左側輸入規格與支數後點擊「加入原料清單」。'", "`目前尚無原料。請${document.body.classList.contains('phone-ui') ? '按「加原料」' : '在左側'}輸入規格與支數後點擊「加入原料清單」。`")
R("'目前尚無裁切計畫。請在左側選擇原料並設定加工件目標長度與支數。'", "`目前尚無裁切計畫。請${document.body.classList.contains('phone-ui') ? '按「加裁切」' : '在左側'}選擇原料並設定加工件目標長度與支數。`")
# a
R("  requestAnimationFrame(() => { if (document.activeElement === el) el.select(); });\n});\nfunction evalNumField", "  const v0 = el.value; el.select(); requestAnimationFrame(() => { if (document.activeElement === el && el.value === v0) el.select(); });\n});\nfunction evalNumField")
# b
R("return bad('總寬太小，放不下兩支主料和橫撐');\n", "return bad('總寬太小，放不下兩支主料和橫撐'); if (Math.max(L, W) > 30000) return bad(`${L > 30000 ? '總長' : '總寬'} ${Math.max(L, W)}mm 太大了，最多 30000mm（30 公尺），請確認單位是 mm`);\n")
R("return bad('有一格太窄，放不下橫撐，請調整總寬');\n", "return bad('有一格太窄，放不下橫撐，請調整總寬'); { const mod = o.sub || (st ? P : Math.min(...mods)), est = Math.round(xs.length * Math.ceil(L / ra.length) + cols.length * L / mod); if (est > 1200) return bad(`這樣大約會有 ${est} 支料，太多了會卡住，請分成幾區做，或把模數改大`); }\n")
# 9
R("onConfirm: () => frameBuild({ L: Number(document.getElementById('m-fg-l').value)", "onConfirm: () => rfAsk('m-fg') ? false : frameBuild({ L: Number(document.getElementById('m-fg-l').value)")
R("onConfirm: () => frameBuild({ L: Number(document.getElementById('m-sf-l').value)", "onConfirm: () => rfAsk('m-sf') ? false : frameBuild({ L: Number(document.getElementById('m-sf-l').value)")
# 10
R("重疊，要移開嗎？可以按 Ctrl+Z 復原。`", "重疊。不要的話按「復原」，或把其中一套移開。`")
R("JSON.stringify(getCurrentItem()) !== mark.n.data;\n", "JSON.stringify(getCurrentItem()) !== mark.n.data; toastUndoLive = live;\n")
# 11
R("toastTimer = setTimeout(() => el.classList.remove('show'), 6000); } };\n  b.addEventListener", "toastTimer = setTimeout(() => el.classList.remove('show'), 4500); } };\n  b.addEventListener")
R("  lastFocusedBeforeModal = document.activeElement;\n  modalDialog.innerHTML", "  lastFocusedBeforeModal = document.activeElement; if (typeof toastDrop === 'function') toastDrop();\n  modalDialog.innerHTML")

CSS = '''
/* 120L */
.btn.toggled:hover:not(:disabled){background:var(--text);color:#fff}
body:not(.phone-ui) #edit-canvas-wrap:has(.mode-banner.visible) #mode-chip{display:none!important}
#lib-scrim,#s12-open{display:none}
#lib-scrim{position:absolute;inset:0;z-index:65;background:rgba(40,38,34,.28)}
@media (max-width:760px){body:not(.viewer-mode):has(#library-drawer:not(.collapsed)) #lib-scrim{display:block}}
body.phone-ui:not(.viewer-mode):has(#library-drawer:not(.collapsed)) #lib-scrim{display:block}
body.phone-ui #s12-open.on{display:block;position:absolute;left:50%;bottom:72px;transform:translateX(-50%);z-index:12;height:46px;padding:0 22px;border:none;border-radius:99px;background:var(--text);color:#fff;font:inherit;font-size:14px;font-weight:650;box-shadow:var(--sh-2)}
body.phone-ui:not(.land-ui) #stage-bar{flex-wrap:wrap;row-gap:8px}
body.phone-ui:not(.land-ui) #stage-track{order:-1;flex:1 0 calc(100% - 24px);margin:0 12px}
body.phone-ui:not(.land-ui) #stage-close{margin-left:auto}
body.phone-ui:not(.land-ui) #stage-bar .btn{min-height:40px}
.rf-row.rf-ask{outline:2px solid var(--accent);outline-offset:6px;border-radius:8px}
#modal-dialog:not(.as-sheet):has(#m-fg-l,#m-sf-l){max-width:920px}
#modal-dialog:has(#m-fg-l,#m-sf-l) .form-grid-3:has(select){grid-template-columns:1.25fr 1fr 1.15fr;align-items:end}
@media (max-width:940px){#modal-dialog:has(#m-fg-l,#m-sf-l) .form-grid-3:has(select){grid-template-columns:1fr 1fr}}
@media (max-width:600px){#modal-dialog:has(#m-fg-l,#m-sf-l) .form-grid-3 .field:has(select){grid-column:1/-1}}
body.phone-ui.touch-ui header :is(.mode-btn,#btn-undo,#btn-redo,#btn-file-menu,#btn-toggle-lib,.cmdk-trigger){min-height:40px}
body.phone-ui.touch-ui header :is(#btn-undo,#btn-redo,#btn-file-menu,#btn-toggle-lib){min-width:40px}
body.phone-ui.touch-ui .sub-toolbar :is(button,select){min-height:38px}
body.phone-ui.touch-ui .dropdown-menu button{min-height:44px}
body.phone-ui.touch-ui .item-meta-inline :is(input,select){min-height:38px}
'''
i = s.index('</style>'); s = s[:i] + CSS.lstrip('\n') + s[i:]

JS = r'''
/* ── 120L. 操作介面總審查的 12 項 ── */
var toastUndoLive, delStack = [];
/* 1 同名同尺寸的原料合併成一筆。跟著用量走的那筆不算使用者備的，填幾支就是備幾支；自己填過的就相加 */
function rawMerge(item, r) {
  const key = (n) => String(n || '').replace(/\s/g, ''), x = item.rawMaterials.find(q => key(q.name) === key(r.name) && q.w === r.w && q.h === r.h && q.length === r.length); if (!x) return '';
  const need = (computeCuttingPlan(item).results.find(q => q.raw.id === x.id)?.bins || []).length, had = x.fol !== undefined && x.qty === x.fol ? (x.own || 0) : x.qty, want = Math.min(999, had + r.qty);
  delete x.own; delete x.fol; x.qty = Math.max(need, want); if (want < need) { x.own = want; x.fol = x.qty; }
  return `清單裡已經有「${x.name}」，合併成一筆，共 ${x.qty} 支${want < need ? `（裁切要用 ${need} 支）` : ''}`;
}
/* 2 刪除工項的復原：下一個修改之前都能拿回來 */
function delKeep(t) { if (!t) return; delStack.push({ item: t, i: appState.library.indexOf(t), act: appState.activeItemId === t.id, sub: appState.activeSubStepId }); if (delStack.length > 10) delStack.shift(); }
function delBack() {
  const d = delStack.pop(); if (!d) return false; if (appState.library.some(x => x.id === d.item.id)) return delBack();
  appState.library.splice(Math.max(0, Math.min(d.i, appState.library.length)), 0, d.item); libDirty.add(d.item.id);
  if (d.act) { stopTour(); appState.activeItemId = d.item.id; appState.activeSubStepId = d.sub; appState.selectedObjs = []; appState.userManualView = false; }
  saveLibraryToStorage(); renderAll(true); showToast(`已拿回工項「${d.item.name}」`); return true;
}
{ const _u = performUndo; performUndo = function (...a) { if (delStack.length && delBack()) return; return _u.apply(this, a); };
  const _ub = updateUndoButtons; updateUndoButtons = function (...a) { const v = _ub.apply(this, a), d = delStack[delStack.length - 1], u = document.getElementById('btn-undo'); if (d && u) { u.disabled = false; u.title = `復原：刪除工項「${d.item.name}」 (Ctrl+Z)`; } return v; }; }
/* 6、10、11 提示的位置、復原鈕、手機文字 */
function toastDrop() { const el = document.getElementById('toast'); if (el && !el.matches('.warning,.error')) el.classList.remove('show'); }
function touchKeys(t) { return typeof touchUI !== 'undefined' && touchUI && typeof t === 'string' ? t.replace(/\s?Ctrl\+Z(?: 復原)?/g, '「復原」') : t; }
function toastSeat() {
  const el = document.getElementById('toast'); if (!el || !el.offsetHeight) return; const c = document.body.classList, box = (q) => [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
  el.style.top = el.style.bottom = ''; if (c.contains('viewer-mode') || c.contains('kb-open')) return;
  const foot = modalBackdrop.classList.contains('open') ? box('#modal-dialog .modal-footer')[0] : null, phone = c.contains('phone-ui');
  if (foot) { el.style.top = 'auto'; el.style.bottom = Math.max(8, Math.round(innerHeight - foot.top + 8)) + 'px'; return; }
  if (phone) { if (c.contains('land-ui')) return; const low = Math.max(0, ...box('header,#edit-workspace>.sub-toolbar,#big-canvas-workspace>.sub-toolbar,.mode-banner.visible').map(r => r.bottom)); el.style.top = Math.round(low + 6) + 'px'; return; }
  const w = el.offsetWidth, h = el.offsetHeight, x0 = innerWidth / 2 - w / 2, obs = box('.mode-banner.visible,#mode-chip,#fg-bar.show,#sp-flip.show,#stage-bar,#edit-hint-wrap .hud-hint-text,#big-hint-wrap .hud-hint-text,#touch-bar,.cp-tipbox.show,#substep-timeline'); let b = parseFloat(getComputedStyle(el).bottom) || 26; const b0 = b;
  for (let k = 0; k < 8; k++) { const t = innerHeight - b - h, o = obs.find(r => r.left < x0 + w + 8 && r.right > x0 - 8 && r.top < t + h + 6 && r.bottom > t - 6); if (!o) break; b = innerHeight - o.top + 8; }
  if (b !== b0 && b < innerHeight - h - 60) el.style.bottom = Math.round(b) + 'px';
}
{ let tm = 0; const _st = showToast; showToast = function (m, l, ...a) {
    const v = _st.call(this, touchKeys(m), l, ...a), el = document.getElementById('toast'), b = document.getElementById('toast-undo'), s = String(m), del = delStack.length > 0 && /^已刪除工項/.test(s);
    if (b && (del || (/按(?:「復原」| ?Ctrl\+Z)/.test(s) && typeof toastUndoLive === 'function' && toastUndoLive()))) { b.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), del ? 6000 : 8000); }
    try { toastSeat(); clearInterval(tm); tm = setInterval(() => { if (!el.classList.contains('show')) return clearInterval(tm); toastSeat(); }, 200); } catch (e) { console.warn(e); } return v; };
  document.getElementById('toast-undo')?.addEventListener('click', (e) => { if (!delStack.length || !/^已刪除工項/.test(document.getElementById('toast-msg').textContent)) return; e.stopImmediatePropagation(); document.getElementById('toast').classList.remove('show'); delBack(); }, true);
  const _om = openModal; openModal = function (o, ...a) { return _om.call(this, o && o.bodyHtml ? { ...o, bodyHtml: touchKeys(o.bodyHtml) } : o, ...a); }; }
/* 3 工項庫蓋在畫面上時：新增後收起、點旁邊收起 */
{ const lib = document.getElementById('library-drawer'), sc = document.createElement('div'); sc.id = 'lib-scrim'; lib.parentElement?.append(sc); sc.addEventListener('click', () => lib.classList.add('collapsed'));
  document.getElementById('btn-new-item').addEventListener('click', () => { if (innerWidth <= 760 || PHONE_MQ.matches) lib.classList.add('collapsed'); }); }
/* 4 手機步驟 1、2：切過去就打開表單；收起來後畫布上留一顆大按鈕 */
{ const sb = document.getElementById('sidebar'), bt = document.createElement('button'); bt.type = 'button'; bt.id = 's12-open'; editCanvasWrap.appendChild(bt); let last = '', mine = false;
  const st = () => appState.viewMode === 'edit' ? Number(appState.editStep) : 0, paint = () => { const n = st(); bt.textContent = n === 1 ? '＋ 加原料' : '＋ 加裁切'; bt.classList.toggle('on', PHONE_MQ.matches && (n === 1 || n === 2) && sb.classList.contains('collapsed')); };
  ['pointerdown', 'pointerup', 'dblclick', 'wheel'].forEach(t => bt.addEventListener(t, (e) => e.stopPropagation())); bt.addEventListener('click', (e) => { e.stopPropagation(); mine = true; sb.classList.remove('collapsed'); });
  const _ra = renderAll; renderAll = function (...a) { const v = _ra.apply(this, a); try { const n = st(), k = n + '|' + (n ? appState.activeItemId : ''); if (PHONE_MQ.matches && k !== last) { if (n === 1 || n === 2) { mine = true; sb.classList.remove('collapsed'); } else if (n === 3 && mine) { mine = false; sb.classList.add('collapsed'); } } last = k; paint(); } catch (e) { console.warn(e); } return v; };
  if (sb) new MutationObserver(paint).observe(sb, { attributes: true, attributeFilter: ['class'] }); PHONE_MQ.addEventListener('change', paint); }
/* 8 搜尋框找得到步驟 3 的工具 */
{ const TOOLS = [['放一支角材', '[data-pal="free"]', '放角材 放料 木條 立柱 橫料'], ['貼牆放角材', '[data-pal="wall"]', '貼牆 牆 靠牆'], ['中間補一支', '[data-rel="between"]', '中間補 兩支之間 橫撐'], ['畫線建骨架', '[data-pal="sketch"]', '畫骨架 草圖 線段'], ['自動骨架：用參數產生', '[data-pal="frame"]', '骨架 天花板 隔間 平釘 模數'], ['自動骨架：依面材排', '[data-pal="sheetframe"]', '骨架 天花板 隔間 封板 矽酸鈣板'], ['現場環境', '[data-pal="site"]', '現場 房間 牆 柱 樑 門 窗 地板'], ['圖面', '#btn-dwg', '圖面 平面圖 立面圖 PDF 描圖'], ['複製', '[data-pal="copy"]', '複製 拷貝 連排'], ['等距陣列', '[data-pal="array"]', '陣列 等距 排列 重複'], ['拉伸', '[data-pal="stretch"]', '拉伸 加長 縮短 改長度'], ['貼齊', '[data-rel="attach"]', '貼齊 對齊 靠齊'], ['旋轉', '[data-ptool="rotate"]', '旋轉 轉向 角度'], ['鋪滿板材', '[data-pal="tile"]', '鋪滿 板材 封板 夾板'], ['參考線', '[data-pal="guide"]', '參考線 輔助線'], ['拆步驟', '[data-pal="split"]', '拆步驟 分步'], ['順序畫筆', '[data-ptool="paint"]', '順序 畫筆 歸到步驟'], ['固定點', '[data-ptool="fastener"]', '固定點 釘子 螺絲 鎖'], ['尺寸標註', '[data-ptool="dim"]', '尺寸 標註 量 測量 高度'], ['備忘', '[data-ptool="note"]', '備忘 備註 筆記']];
  const go = (q) => () => { if (appState.viewMode !== 'edit' || appState.editStep !== 3) { stopTour(); appState.viewMode = 'edit'; appState.editStep = 3; renderAll(true); } toSelectTool(); if (q === '#btn-dwg' && dwgOpen) return; document.querySelector(q)?.click(); };
  const _bc = buildCmdkItems; buildCmdkItems = function (...a) { const L = _bc.apply(this, a); TOOLS.forEach(([label, q, kw]) => { if (document.querySelector(q)) L.push({ g: '工具', icon: 'target', label, sub: '步驟 3', kw, run: go(q) }); }); return cmdkGroup(L); }; }
/* 9 有房間卻沒選哪一面、也沒改過大小：先問；再按一次就照預設大小放地板 */
function rfAsk(px) {
  const at = document.getElementById(px + '-at'); if (!at || at.value || at.dataset.own || at.dataset.asked) return false; at.dataset.asked = '1'; const row = at.closest('.rf-row'); row?.classList.add('rf-ask'); row?.scrollIntoView?.({ block: 'center' });
  showToast(`先選要做在房間的哪一面。不指定的話再按一次「產生」，會照 ${document.getElementById(px + '-l').value}×${document.getElementById(px + '-w').value} 放在地板上`, 'warning'); return true;
}
['input', 'change'].forEach(t => document.addEventListener(t, (e) => { const m = /^(m-(?:fg|sf))-(?:l|w|pl|tilt|yaw)$/.exec(e.target.id || ''), h = m && e.isTrusted !== false && document.getElementById(m[1] + '-at'); if (h) h.dataset.own = '1'; }));
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-rf]'); if (b) b.closest('.rf-row')?.classList.remove('rf-ask'); });
'''
R('/* ── 120K end ── */\n', '/* ── 120K end ── */\n' + JS + '/* ── 120L end ── */\n')
open(p, 'w', encoding='utf-8').write(s)
print('post120L ok')
