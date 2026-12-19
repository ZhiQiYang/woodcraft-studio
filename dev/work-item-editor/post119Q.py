# 119Q：基準面面板不擋畫面（2026-12-19 實測回報）
#  電腦：面板在右上，擋住「圖面」等按鈕列和一部分 3D 畫面
#    → 面板一律放在按鈕列／尺寸提示下面（實際量位置，按鈕列換行、視窗窄、工項庫打開都一樣）；標題列加「收起」，收成一條。
#  手機：存好一個面後，面板佔下半畫面，蓋住工具列和步驟條，要先關掉才能繼續
#    → 存好之後自動收成一小條（跟選到料時的小條同一種做法），工具列和步驟條露出來、畫布恢復全高；點小條或「展開」再打開。
#    要新增／修改時自動展開。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

CSS_ANCHOR = "#datum-panel{position:absolute;right:14px;top:56px;z-index:9;width:318px;max-height:calc(100% - 320px);overflow:auto;display:none;flex-direction:column;gap:10px;padding:12px 13px 13px;background:rgba(255,255,255,.96);backdrop-filter:blur(18px);border-radius:16px;box-shadow:var(--sh-3);font-size:12px;cursor:var(--cur-arrow)}"
R(CSS_ANCHOR, CSS_ANCHOR +
  "#datum-panel .dt-minb{flex:none;align-self:center;padding:2px 10px}"
  "#datum-panel.dt-min{gap:0;padding:6px 6px 6px 13px}#datum-panel.dt-min .left-head{align-items:center}"
  "#datum-panel .dt-peek .row-sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#datum-panel .dt-peek{cursor:var(--cur-hand)}"
  "body.phone-ui:has(#datum-panel.dt-min[style*=\"flex\"]) #mode-chip{display:none!important}"
  "body.phone-ui #datum-panel.dt-min{left:14px;right:14px;width:auto;top:auto;bottom:var(--dt-b,66px);max-height:none!important;padding:3px 3px 3px 12px;border-radius:14px;overflow:hidden;box-shadow:var(--sh-2)}")

# 手機底部抽屜：收成小條時不算抽屜（畫布不用縮、工具列和步驟條照常顯示）
R("checkPanel, dwgWin, datumPanel];\n  const all = [",
  "checkPanel, dwgWin, datumPanel.classList.contains('dt-min') ? null : datumPanel];\n  const all = [")

JS = r"""
/* ── 119Q 基準面面板不擋畫面 ── */
/* 收起：只在沒有正在新增／修改時才收；要新增或修改時自動展開 */
function dtMinNow() { return !!(DT.min && DT.sub === 'idle' && !DT.draft); }
function dtPeekHtml(item) {
  const n = (item?.datums || []).length;
  return `<div class="left-head dt-peek"><strong>基準面／雷射</strong><span class="row-sub">${n ? `${n} 個` : '還沒有'}・點線一下＝彈墨線</span><button type="button" class="btn btn-sm dt-minb" data-dt="min" aria-expanded="false" title="打開基準面清單">展開</button><button type="button" class="left-x" data-dt="close" aria-label="關閉">×</button></div>`;
}
{ const _h = dtPanelHtml; dtPanelHtml = function (item) {
  if (dtMinNow()) return dtPeekHtml(item);
  const h = _h.call(this, item); if (DT.sub !== 'idle' || DT.draft) return h;
  return h.replace('<button type="button" class="left-x" data-dt="close" aria-label="關閉">×</button></div>',
    '<button type="button" class="btn btn-sm btn-ghost dt-minb" data-dt="min" aria-expanded="true" title="收成一條，基準面照樣顯示">收起</button><button type="button" class="left-x" data-dt="close" aria-label="關閉">×</button></div>'); }; }
{ const _dp = dtPanel; dtPanel = function (...a) {
  const m = dtMinNow(); if (datumPanel.classList.contains('dt-min') !== m) datumPanel.classList.toggle('dt-min', m);
  return _dp.apply(this, a); }; }
/* 放的位置：電腦放在按鈕列／尺寸提示的下面；手機收成小條時放在檢視列、座標軸小方塊的上面 */
function dtPanelPlace() {
  const P = datumPanel; if (P.style.display !== 'flex') return;
  const W = editCanvasWrap.getBoundingClientRect(); if (!(W.width > 0)) return;
  const vis = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? b : null; };
  if (document.body.classList.contains('phone-ui')) {
    if (P.style.top) P.style.top = '';
    if (!P.classList.contains('dt-min')) { if (P.style.left || P.style.right) { P.style.left = ''; P.style.right = ''; } return; }
    const vb = vis(viewBar), gz = vis(axisGz), L = vb ? vb.right - W.left + 8 : 14, Rt = gz ? W.right - gz.left + 8 : 14;
    if (W.width - L - Rt >= 240) { P.style.left = Math.round(L) + 'px'; P.style.right = Math.round(Rt) + 'px'; P.style.setProperty('--dt-b', '8px'); return; }
    if (P.style.left || P.style.right) { P.style.left = ''; P.style.right = ''; }
    const R = P.getBoundingClientRect(); let b = 10;
    [viewBar, axisGz].forEach(el => { const r = vis(el); if (!r || r.right <= R.left || r.left >= R.right) return; b = Math.max(b, W.bottom - r.top + 8); });
    P.style.setProperty('--dt-b', Math.round(b) + 'px'); return;
  }
  if (P.style.top) P.style.top = ''; if (P.style.left || P.style.right) { P.style.left = ''; P.style.right = ''; }
  const R = P.getBoundingClientRect(); const t0 = R.top - W.top; let t = t0;
  const pills = document.getElementById('edit-pills');
  const obs = [...(pills ? pills.children : []), document.getElementById('edit-dims-hud'), editCanvasWrap.querySelector('.cam-mode-pill')]
    .map(vis).filter(Boolean).sort((a, b) => a.top - b.top);
  for (const r of obs) { if (r.right <= R.left - 6 || r.left >= R.right + 6) continue; if (r.top - W.top > t + 4) continue; t = Math.max(t, r.bottom - W.top + 8); }
  if (t !== t0) P.style.top = Math.round(t) + 'px';
}
{ const _f = dtPanelFit; dtPanelFit = function (...a) { try { dtPanelPlace(); } catch (err) { console.warn(err); } return _f.apply(this, a); }; }
/* 手機：存好之後收成小條 */
{ const _c = dtCommit; dtCommit = function (...a) {
  const had = !!DT.draft; const r = _c.apply(this, a);
  if (had && !DT.draft && DT.on && PHONE_MQ.matches) { DT.min = true; dtPanel(); }
  return r; }; }
{ const _lc = dtLaserCommit; dtLaserCommit = function (...a) {
  const was = DT.sub === 'laser'; const r = _lc.apply(this, a);
  if (was && DT.sub === 'idle' && DT.on && PHONE_MQ.matches) { DT.min = true; dtPanel(); }
  return r; }; }
{ const _s = dtStart; dtStart = function (...a) { if (!DT.on) DT.min = false; return _s.apply(this, a); };
  const _e = dtEnd; dtEnd = function (...a) { DT.min = false; datumPanel.classList.remove('dt-min'); return _e.apply(this, a); }; }
datumPanel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dt="min"]');
  const pk = !b && datumPanel.classList.contains('dt-min') && !e.target.closest('button,input,select,a,label') && !!e.target.closest('.dt-peek');
  if (!b && !pk) return;
  if (DT.sub !== 'idle' || DT.draft) return;
  DT.min = b ? !dtMinNow() : false; dtPanel();
  if (!DT.min) { try { datumPanel.scrollTop = 0; } catch {} }
});
/* 按鈕列的按鈕會隨狀態出現／消失（例如「圖面」），面板開著時跟著重排 */
try { const pl = document.getElementById('edit-pills'); if (pl) new MutationObserver(() => { if (DT.on && datumPanel.style.display === 'flex') { try { dtPanelFit(); } catch (err) { console.warn(err); } } }).observe(pl, { attributes: true, subtree: true, childList: true, attributeFilter: ['style', 'class'] }); } catch (err) { console.warn(err); }
/* ── 119Q end ── */
"""
R("/* ── 119M end ── */\n</script>", "/* ── 119M end ── */" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119Q ok')
