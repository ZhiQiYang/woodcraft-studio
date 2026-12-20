# 120I：拖曳複製（拖著料按 Ctrl、或拉彩色箭頭時按 Ctrl）完成後，打 *5 按 Enter 連排成 5 支、/5 把這段距離分成 5 等分（2026-12-20 使用者回報：
# 複製之後打 *5 沒反應，以為會重複複製 5 次）。原本只有「複製」工具（C）做完可以打 *3、/3，拖曳複製沒有。
# 規則照複製工具：*N＝連同剛複製的那支共 N 份、每份間距＝剛拖的距離；/N＝剛拖的距離分成 N 等分、共 N 份（最後一份在剛放的位置）；
# 另：複製／移動工具（C）沿軸拖時，複本的端面離別支料（板）的端面在吸附範圍內（電腦約 9 像素）就吸過去對齊，提示框寫「對齊「料名」的端面」；按住 Alt 不吸。
# 打錯可再打一次（重新排，不會疊加）；Ctrl+Z 一次回到複製前。只在複製完沒做別的事、選取還是剛複製出來的料時有效；旋轉複製不支援。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
JS = []

# 拖著料（料身）按 Ctrl 複製
R("""pushUndoSnapshot('拖曳複製'); appState.selectedObjs = cloneMoved(it, rows); saveLibraryToStorage(); showToast(`已複製 ${rows.length} 件，原本的留在原位`); } }""",
  """pushUndoSnapshot('拖曳複製'); appState.selectedObjs = cloneMoved(it, rows); saveLibraryToStorage(); const rep = !bd.turn && typeof dcRemember === 'function' && dcRemember(it, rows.map(x => x.r), [dv.x, dv.y, dv.z]); showToast(`已複製 ${rows.length} 件，原本的留在原位${rep ? dcHint() : ''}`); } }""")
# 拉彩色箭頭時按 Ctrl 複製
R("""const made = cloneMoved(item, rows.map(x => ({ r: x.r, d: x.d, p0: x.p0, pos: [...x.d.pos] }))); rows.forEach(x => { x.d.pos = [...x.p0]; }); appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); showToast(`已複製 ${made.length} 件，原本的留在原位`);""",
  """const gv = rows[0].d.pos.map((v, i) => v - rows[0].p0[i]), made = cloneMoved(item, rows.map(x => ({ r: x.r, d: x.d, p0: x.p0, pos: [...x.d.pos] }))); rows.forEach(x => { x.d.pos = [...x.p0]; }); appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); const rep = typeof dcRemember === 'function' && dcRemember(item, rows.map(x => x.r), gv); showToast(`已複製 ${made.length} 件，原本的留在原位${rep ? dcHint() : ''}`);""")

JS.append(r"""/* 120I：拖曳複製後打 *N、/N 連排 */
var dcRep = null;
function dcHint() { return typeof byTouch === 'function' && byTouch() ? '' : '。打 *5 按 Enter 可連排成 5 支、/5 把這段距離分 5 等分'; }
function dcRemember(item, src, vec) {
  if (!item || !Array.isArray(vec) || Math.hypot(...vec) < 1) { dcRep = null; return false; }
  dcRep = { item: item.id, src: src.filter(r => r.kind === 'wood' || r.kind === 'layer' || r.kind === 'fastener'), vec: [...vec], n: 1, div: false, lv: getHistory(item.id).undo.length, sel: appState.selectedObjs.map(r => r.kind + '|' + r.id).sort().join(), typed: '' }; return true;
}
/* 還能接著連排：同一個工項、複製完沒有做別的（復原紀錄沒變）、選取還是剛複製出來的那些 */
function dcLive() {
  const d = dcRep, item = getCurrentItem(); if (!d || !item || item.id !== d.item || appState.viewMode !== 'edit' || appState.editStep !== 3) return false;
  if (getHistory(item.id).undo.length !== d.lv || appState.selectedObjs.map(r => r.kind + '|' + r.id).sort().join() !== d.sel) { dcRep = null; return false; } return true;
}
function dcGo(t) {
  const d = dcRep; let m, n, div; if ((m = /^[*xX×](\d{1,2})$/.exec(t))) { n = +m[1]; div = false; } else if ((m = /^\/(\d{1,2})$/.exec(t))) { n = +m[1]; div = true; } else { showToast('看不懂這個輸入。可以打 *5（連排成 5 支）或 /5（分成 5 等分）', 'warning'); return; }
  if (n < 1 || n > 50) { showToast('份數請打 1 到 50', 'warning'); return; }
  const item = getCurrentItem(), step = d.div ? d.vec.map(v => v / d.n) : d.vec, total = d.div ? d.vec : d.vec.map(v => v * d.n), unit = div ? total.map(v => v / n) : step; /* 再打一次：用同一段距離重排 */
  if (Math.hypot(...unit) < 1) { showToast('間距太小了，沒有排', 'warning'); return; }
  performUndo(); const it = getCurrentItem(), rows = d.src.map(r => ({ r, d: getObjectData(it, r) })).filter(x => x.d); if (!rows.length) { dcRep = null; return; }
  pushUndoSnapshot(`拖曳複製 ×${n}`); const made = [];
  for (let k = 1; k <= n; k++) made.push(...cloneMoved(it, rows.map(x => ({ r: x.r, d: x.d, pos: x.d.pos.map((v, i) => Math.round((v + unit[i] * k) * 10) / 10) }))));
  appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false);
  d.n = n; d.div = div; d.vec = div ? total : unit; d.lv = getHistory(it.id).undo.length; d.sel = appState.selectedObjs.map(r => r.kind + '|' + r.id).sort().join();
  showToast(`已連排 ${n} 份，共 ${made.length} 件（間距 ${Math.round(Math.hypot(...unit))}mm）。可再打 *N 或 /N 重排，Ctrl+Z 回到複製前`);
}
window.addEventListener('keydown', (e) => {
  if (!dcRep || e.ctrlKey || e.metaKey || e.altKey || (typeof bodyDrag !== 'undefined' && bodyDrag?.on) || (typeof cp !== 'undefined' && cp)) return;
  const tg = e.target; if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
  const d = dcRep; if (!d.typed && !/^[*xX×/]$/.test(e.key)) return; if (!dcLive()) return;
  const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); }, say = () => showToast(`連排：${d.typed}　按 Enter 確定，Esc 取消`);
  if (!d.typed) { eat(); d.typed = e.key === '/' ? '/' : '*'; return say(); }
  if (/^[0-9]$/.test(e.key)) { eat(); if (d.typed.length < 3) d.typed += e.key; return say(); }
  if (e.key === 'Backspace') { eat(); d.typed = d.typed.slice(0, -1); return d.typed ? say() : showToast('已取消連排'); }
  if (e.key === 'Escape') { eat(); d.typed = ''; return showToast('已取消連排'); }
  if (e.key === 'Enter') { eat(); const t = d.typed; d.typed = ''; return dcGo(t); }
  if (/^[*xX×/]$/.test(e.key)) { eat(); d.typed = e.key === '/' ? '/' : '*'; return say(); }
}, true);
/* 打連排份數時，數字不要被「按 1／2／3 切換步驟」吃掉 */
{ const _td = typingDist; typingDist = function () { return _td.apply(this, arguments) || !!(dcRep && dcRep.typed); }; }
/* 120I-2：複製／移動工具沿軸拖時，複本的端面吸到別的料（板）的端面（使用者回報：複製到這裡想對齊，要瞄得很準才對得到） */
function cpAlign() {
  if (!cp) return; cp.alignNm = ''; if (cp.stage !== 'move' || !cp.lock || cp.butt || (typeof wAlt !== 'undefined' && wAlt)) return;
  const item = getCurrentItem(), k = ['x', 'y', 'z'].indexOf(cp.lock), own = new Set(cp.refs.map(r => r.kind + '|' + r.id)), E = cp.refs.map(r => objExtent(item, r)).filter(Boolean), m0 = cp.refs.map(relMeshOf).find(Boolean); if (!E.length || !m0 || k < 0) return;
  const lo = Math.min(...E.map(e => e.min[k])), hi = Math.max(...E.map(e => e.max[k])), d = cp.vec.getComponent(k), tol = snapTol(m0); if (Math.abs(d) < 1) return; let best = null;
  [...item.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId, n: p.name })), ...item.extraLayers.map(l => ({ kind: 'layer', id: l.id, n: l.name }))].forEach(o => { if (own.has(o.kind + '|' + o.id)) return; const e = objExtent(item, o); if (!e) return;
    [e.min[k], e.max[k]].forEach(t => [lo, hi].forEach(f => { const dd = t - (f + d); if (Math.abs(dd) <= tol && (!best || Math.abs(dd) < Math.abs(best.dd) - 0.01)) best = { dd, n: String(o.n || '料') }; })); });
  if (!best) return; cp.vec.setComponent(k, Math.round((d + best.dd) * 10) / 10); cp.alignNm = best.n; cpDraw();
}
{ const _cm = cpMove; cpMove = function (e) { _cm.apply(this, arguments); try { cpAlign(); cpTipShow(); } catch (err) { console.warn(err); } }; }
{ const _ct = cpTouchMove; cpTouchMove = function (e) { _ct.apply(this, arguments); try { cpAlign(); cpTipShow(); } catch (err) { console.warn(err); } }; }
{ const _ts = cpTipShow; cpTipShow = function () { _ts.apply(this, arguments); if (cp && cp.stage === 'move' && !cp.typed && cp.alignNm) cpTip.insertAdjacentHTML('beforeend', ` · <b style="color:#86d99b">對齊「${esc(cp.alignNm)}」的端面</b>`); }; }
/* 快捷鍵表 */
if (typeof KEY_SHEET !== 'undefined') { const g = KEY_SHEET.find(x => Array.isArray(x) && /移動/.test(x[0])); if (g && Array.isArray(g[1])) g[1].push(['*5、/5', '拖曳複製（拖著料按 Ctrl）放開後：打 *5 按 Enter 連排成 5 支、/5 分成 5 等分']); }""")

s = s.replace('/* ── 120H end ── */\n', '/* ── 120H end ── */\n' + '\n'.join(JS) + '\n/* ── 120I end ── */\n', 1)
if '/* ── 120I end ── */' not in s: print('no 120H end'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('post120I ok')
