# 119J（2026-12-18）教學拍攝發現的三個小問題
#  1 模數連動的橫撐（applyModRules 每次存檔都會把中間那幾支排回模數位置、頭尾跟著主料兩端）用方向鍵、gizmo、
#    直接拖料、「移動」工具移動時：存檔後被排回原位，卻照樣留下「方向鍵微調位置／移動物件…」復原紀錄。
#    改成：動作結束（存檔、模數規則排完）後，如果工項跟動作前一模一樣，就拿掉這筆復原紀錄；
#    有模數連動的料被排回原位時，提示為什麼不能動、要怎麼辦（屬性面板的「解除連動」、或用「拉伸」改主料）。
#    模數連動本身的規則不改。
#  2 基準面／雷射開著時（syncAnno 會強制顯示標註）按「標註」：原本先藏、又被強制打開，跳出矛盾的「已顯示標註」。
#    改成：工具開著時不切換，提示「關掉基準面／雷射後再切換」；工具關掉後照舊。
#  3 指令面板（Ctrl K）同名群組合併：後加的項目（結構健檢、加吊筋、基準面／雷射…）原本接在清單尾巴，
#    群組標題重複出現；改成依群組第一次出現的順序合併，群組內順序不變（搜尋比對不變）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

JS = r'''/* ── 119J. 拍攝修正：模數橫撐移不動不留復原紀錄並說明原因、基準面開著時的標註按鈕、指令面板群組合併 ── */
/* 1) 選到的料裡，有模數連動的那幾支（記下動作前的位置；動作完被排回原位＝移不動） */
function mrStuckRec(refs) {
  const it = getCurrentItem(); if (!it || !Array.isArray(it.modRules) || !it.modRules.length) return [];
  return (refs || appState.selectedObjs || []).filter(r => r && r.kind === 'wood').map(r => {
    const rule = mrRuleOf(it, r.id), p = rule && getObjectData(it, r);
    return p && Array.isArray(p.pos) ? { id: r.id, name: p.name || '橫撐', pos: [...p.pos], role: rule.first === r.id ? 'first' : rule.last === r.id ? 'last' : 'mid', rails: !!(rule.rails && rule.rails.length) } : null;
  }).filter(Boolean);
}
function mrStuckMsg(L) {
  const x = L.find(o => o.role === 'mid') || L[0], who = `「${x.name}」${L.length > 1 ? `等 ${L.length} 支` : ''}`;
  if (x.role !== 'mid' && x.rails) return `${who}是模數連動的頭尾橫撐，位置跟著主料兩端走，不能單獨移動。要改位置請用「拉伸」改主料長度，或先在屬性面板按「解除連動」`;
  return `${who}是模數連動的橫撐，位置照模數自動排，不能單獨移動。要移動請先在屬性面板按「解除連動」`;
}
/* 動作前記下復原堆疊頂端；動作後頂端換了（或被改名）而且工項跟那筆一模一樣＝沒有實際改變，拿掉 */
function mrUndoMark() { const it = getCurrentItem(); if (!it) return null; const h = getHistory(it.id), t = h.undo[h.undo.length - 1]; return { id: it.id, t, l: t && t.label }; }
function mrNoMove(mk, rec) {
  const it = getCurrentItem(); if (!it) return 0; let drop = 0;
  if (mk && mk.id === it.id) { const h = getHistory(it.id), t = h.undo[h.undo.length - 1]; if (t && (mk.any || t !== mk.t || t.label !== mk.l) && t.data === JSON.stringify(it)) { dropNoopUndo(h, it); updateUndoButtons(); drop = 1; } }
  const stuck = (rec || []).filter(x => { const p = getObjectData(it, { kind: 'wood', id: x.id }); return p && Array.isArray(p.pos) && p.pos.every((v, k) => Math.abs(v - x.pos[k]) < 0.05); });
  if (stuck.length) { if (appState.viewMode === 'edit' && appState.editStep === 3 && !transformControls.dragging) buildEditScene(false); mrStuckN++; mrStuckTxt = mrStuckMsg(stuck); showToast(mrStuckTxt, 'warning'); }
  return drop;
}
var mrNudge = null, mrStuckN = 0, mrStuckTxt = '';
{ const _n = nudgeSelectedObjects; nudgeSelectedObjects = function (...a) { if (!nudgeSessionActive && appState.selectedObjs.length) mrNudge = { mk: mrUndoMark(), rec: mrStuckRec() }; return _n.apply(this, a); };
  const _c = commitNudgeSession; commitNudgeSession = function (...a) { const on = nudgeSessionActive, g = mrNudge; const v = _c.apply(this, a); if (on && g) { mrNudge = null; mrNoMove(g.mk, g.rec); } return v; }; }
/* gizmo：這個監聽最後才加，主程式的存檔（模數規則排回）和觸控的「已移動」提示都已經跑完；按下時主程式已先推了「移動物件／旋轉物件」，所以放開時頂端那筆跟現在一樣就拿掉（any） */
{ let g = null; const keys = () => appState.selectedObjs.map(r => selKey(r.kind, r.id)).join();
  transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object;
    if (ev.value) { g = { mk: { ...(mrUndoMark() || {}), any: 1 }, rec: transformControls.mode === 'translate' ? mrStuckRec() : [], p0: o ? o.position.clone() : null, k: keys() }; return; }
    const x = g; g = null; if (!x) return; const moved = !!(x.p0 && o && o.position.distanceTo(x.p0) > 0.05) && x.k === keys(); mrNoMove(x.mk, moved ? x.rec : null); }); }
/* 直接拖料、「移動」工具 */
{ const _b = bodyDragEnd; bodyDragEnd = function (commit, ...a) { const bd = bodyDrag, mv = !!(commit && bd && bd.on && !bd.copy && bd.main && bd.main.m.position.distanceTo(bd.main.p0) > 0.5), mk = mrUndoMark(), rec = mv ? mrStuckRec() : null; const v = _b.call(this, commit, ...a); if (bd && bd.on) mrNoMove(mk, rec); return v; }; }
/* 119K：拖曳中打距離（bdTypedGo）：bodyDragEnd 跳完模數提示後，它又跳「已往右移 N mm」蓋掉；被排回原位時最後再跳一次模數提示 */
{ const _tg = bdTypedGo; bdTypedGo = function (...a) { const n0 = mrStuckN; const v = _tg.apply(this, a); if (mrStuckN !== n0) showToast(mrStuckTxt, 'warning'); return v; }; }
{ const _cc = cpCommit; cpCommit = function (vec, ...a) { const mo = !!(cp && cp.moveOnly && vec && vec.length() >= 1), mk = mrUndoMark(), rec = mo ? mrStuckRec(cp.refs) : null; const v = _cc.call(this, vec, ...a); if (mo) mrNoMove(mk, rec); return v; }; }
/* 2) 基準面／雷射開著時標註一定顯示（syncAnno 會強制打開）：不切換，說明要先關工具 */
function annoLocked() { return typeof DT === 'object' && !!DT && !!DT.on && appState.viewMode === 'edit' && appState.editStep === 3; }
/* 只擋使用者按的（不帶 quiet）；程式內部 quiet 呼叫照舊 */
{ const _sa = setAnno; setAnno = function (v, quiet) { if (!v && !quiet && annoLocked()) { showToast('基準面／雷射開著時，標註會一直顯示（墨線要看得到）。要隱藏標註，請先關掉基準面／雷射再按', 'info'); return; } return _sa.apply(this, arguments); }; }
/* 3) 指令面板：同名群組合併（照群組第一次出現的順序，群組內順序不變） */
function cmdkGroup(L) { const ord = []; L.forEach(x => { if (!ord.includes(x.g)) ord.push(x.g); }); return ord.flatMap(g => L.filter(x => x.g === g)); }
{ const _bc = buildCmdkItems; buildCmdkItems = function (...a) { return cmdkGroup(_bc.apply(this, a)); }; }
/* ── 119J end ── */
'''
R("/* ── 119I end ── */\n", "/* ── 119I end ── */\n" + JS)
open(p, 'w', encoding='utf-8').write(s)
print('post119J ok')
