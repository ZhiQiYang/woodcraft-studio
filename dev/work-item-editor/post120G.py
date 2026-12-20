# 120G：第二十三輪全路徑巡檢（2026-12-20）低度問題（文字、版面、小行為）。編號照報告「低」那一節。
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

# 低 1：原料／加工件表單打 0、空白、-5 → 原本提示「已修正為 50」卻同時加進清單。改成：把修正後的數字填回欄位，不加，請使用者看過再按一次
R("""    appState.lastRawForm = { name, w, h, length, qty }; pushUndoSnapshot(`新增原料「${name}」`);""",
  """    if (fmFixed([['inp-raw-w', w, '寬度'], ['inp-raw-h', h, '厚度'], ['inp-raw-len', length, '長度'], ['inp-raw-qty', qty, '支數']], '加入原料清單')) return;
    appState.lastRawForm = { name, w, h, length, qty }; pushUndoSnapshot(`新增原料「${name}」`);""")
R("""    appState.lastCutForm = { name, targetLength, qty }; pushUndoSnapshot(`新增加工件裁切 ${targetLength}mm`);""",
  """    if (fmFixed([['inp-cut-len', targetLength, '長度'], ['inp-cut-qty', qty, '支數']], '加入裁切')) return;
    appState.lastCutForm = { name, targetLength, qty }; pushUndoSnapshot(`新增加工件裁切 ${targetLength}mm`);""")
JS.append(r"""/* 低 1：欄位的數字不能用 → 填回修正後的數字、這次不加 */
function fmFixed(list, btn) {
  const bad = []; list.forEach(([id, v, nm]) => { const el = document.getElementById(id); if (!el) return; const t = String(el.value).trim(); if (t === '' || !Number.isFinite(Number(t)) || Number(t) !== v) { bad.push(`${nm}改成 ${v}`); el.value = v; } });
  if (!bad.length) return false; showToast(`${bad.join('、')}（原本填的不能用），還沒加入。看過沒問題再按一次「${btn}」`, 'warning'); return true;
}""")

# 低 2：放角材打了長度，第一次 Esc 只收起游標、長度還是打的那個 → 要按兩次。改成一次就結束，長度回到打之前
R("""  if (e.key === 'Escape') { eat(); if (ghost.typed) { ghost.typed = ''; return fgBarDraw(); } return fgEnd(); }""",
  """  if (e.key === 'Escape') { eat(); if (ghost.typed && ghost.len0) fgLast.len = ghost.len0; ghost.typed = ''; return fgEnd(); } /* 120G 打了長度也一次結束；沒放下的長度不記 */""")

# 低 3：透視工具「重設」也關掉本步高亮、餘料清單，標註恢復顯示（教學寫「重設全部：恢復原狀」）
R("""document.getElementById('fx-reset').onclick = () => setFx({ explode: 0, cut: 0, xray: false });""",
  """document.getElementById('fx-reset').onclick = () => fxResetAll();""")
JS.append(r"""/* 低 3：重設全部 */
function fxResetAll() {
  setFx({ explode: 0, cut: 0, xray: false });
  if (appState.stepDiff) { appState.stepDiff = false; try { localStorage.setItem(STEP_DIFF_KEY, '0'); } catch {} syncStepDiffBtn(); if (appState.viewMode === 'overview') buildBigCanvasFlowchart(false); }
  if (leftVisible) setLeft(false); if (!annoVisible) setAnno(true, true); syncFxPanel(); showToast('已重設：爆炸、剖面、X 光、本步高亮、餘料清單都關掉，標註恢復顯示');
}""")

# 低 4：上視圖點兩支同高料的頂面 → 「兩點太近」（其實量的是兩個平行面的距離 0）
R("""  if (len < 1) { showToast('兩點太近，沒有建立尺寸', 'warning'); buildEditScene(false); return true; }""",
  """  if (len < 1) { showToast(a.distanceTo(h.p) >= 1 ? '兩個面互相平行、在同一個平面上，面和面的距離是 0，沒有建立尺寸。要量兩支料之間的距離，請點它們相對的側面' : '兩點太近，沒有建立尺寸', 'warning'); buildEditScene(false); return true; }""")

# 低 7：中間補做完，狀態條還寫「點第二個面」，和下方「再點這兩支任一處可繼續補」不一致
R("""['rel', '兩面間補一支', !relMode.a ? '點第一個面' : '點第二個面']""", """['rel', '兩面間補一支', !relMode.a ? '點第一個面' : !relMode.b ? '點第二個面' : '再點這兩支可繼續補']""")

# 低 8：視角標籤：右邊叫「側視圖」、左邊叫「左側視圖」→ 右邊也寫「右側視圖」
R("""preset === 'front' ? '正交・前視圖' : '正交・側視圖'); updateEditCameraAspect();""", """preset === 'front' ? '正交・前視圖' : '正交・右側視圖'); updateEditCameraAspect();""")
R("""{ label: '側視圖', run: () => setEditCameraView('side') }""", """{ label: '右側視圖', run: () => setEditCameraView('side') }""")

# 低 9：「已加參考線「「加工件 100mm」右邊」」引號重複
R("""  gdAfterAdd(id); showToast(`已加參考線「${name}」`); return true;""", """  gdAfterAdd(id); showToast(`已加參考線：${name}`); return true;""")

# 低 10：「加工件「1200mm 加工件」調整為 3 支」→ 和清單一樣「加工件 1200mm」，不重複「加工件」
R("""cutName = (c) => (c.autoSpliceName ? `加工件 ${c.targetLength}mm` : c.name) || `${c.targetLength}mm 加工件`;""",
  """cutName = (c) => (c.autoSpliceName ? `加工件 ${c.targetLength}mm` : c.name) || `加工件 ${c.targetLength}mm`;""")
R("""msgs.push(`加工件「${cutName(c)}」調整為 ${u} 支（施工步驟已用 ${u} 支）`);""", """msgs.push(`${/^加工件/.test(cutName(c)) ? '' : '加工件'}「${cutName(c)}」調整為 ${u} 支（施工步驟已用 ${u} 支）`);""")

# 低 24（這輪驗證時看到）：拉伸時打數字，游標旁還留著打字前游標位置的「「…」不能再短」→ 打字時照打的數字重算這一行
JS.append(r"""/* 低 24：打數字時，紅字說明照打的數字算（不留游標位置那時候的） */
{ const _tp = stTipShow; stTipShow = function () {
  if (st && st.stage === 'drag' && st.a >= 0 && st.typed && st.plan) { const abs = st.typed[0] === '=', tn = Number(abs ? st.typed.slice(1) : st.typed), rf = st.ref, dv = abs ? (rf ? tn - (rf.kind === 'wood' ? rf.d.length : rf.d[rf.key]) : NaN) : tn;
    const keep = { delta: st.delta, woodCut: st.woodCut, snapTo: st.snapTo, snapD: st.snapD, spN: st.spN, spLim: st.spLim };
    if (isFinite(dv) && st.typed !== '-') { try { stClamp(Math.round(dv)); } catch {} } else st.note = ''; Object.assign(st, keep); }
  return _tp.apply(this, arguments); }; }""")

# 低 5：空步驟提示卡在放料中仍蓋在畫布中央 → 有工具在用（放料、貼牆、拉伸、複製…）時收起來
JS.append(r"""/* 低 5 */
document.head.insertAdjacentHTML('beforeend', '<style>.empty-guide.tool-on{display:none!important}</style>');
{ const _ms = modeSync; modeSync = function (...a) { const r = _ms.apply(this, a); try { const g = document.getElementById('empty-guide'), s3 = appState.viewMode === 'edit' && appState.editStep === 3; g && g.classList.toggle('tool-on', s3 && modeNow()[0] !== 'select'); } catch {} return r; }; }""")

# 低 6：電腦版底部提示蓋住子步驟列和「新增步驟」→ 子步驟列有顯示時，提示移到它上面
JS.append(r"""/* 低 6 */
{ const _sh = showToast; showToast = function (m, l) { const r = _sh.apply(this, arguments); try { const el = document.getElementById('toast'), tb = document.getElementById('substep-timeline'), B = document.body.classList;
  if (!B.contains('phone-ui') && !B.contains('viewer-mode') && tb && tb.classList.contains('visible') && tb.getClientRects().length) { const R = tb.getBoundingClientRect(); el.style.bottom = R.top < innerHeight ? Math.max(26, Math.round(innerHeight - R.top + 8)) + 'px' : ''; } else el.style.bottom = ''; } catch {} return r; }; }""")

# 低 11：陣列「固定間距」沒有範圍欄位，卻還寫「範圍會自動找…可以自己改」
R("""<div class="row-sub">範圍會自動找這個方向最近的料或牆面，可以自己改。步驟 2 的裁切和步驟 1 的備料會自動補上。</div>""",
  """<div class="row-sub"><span id="m-arr-reachtip">範圍會自動找這個方向最近的料或牆面，可以自己改。</span>步驟 2 的裁切和步驟 1 的備料會自動補上。</div>""")
JS.append(r"""/* 低 11 */
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'm-arr-how') { const t = document.getElementById('m-arr-reachtip'); if (t) t.style.display = e.target.value === 'fix' ? 'none' : ''; } }, true);""")

# 低 12：設成模數橫撐選到不在同一排的料（斜向）→ 對話框先提醒
R("""bodyHtml: `<p style="margin:0 0 10px;line-height:1.6;">沿 ${axN} 方向排列，頭尾相距 ${Math.round(D)}mm。""",
  """bodyHtml: `<p style="margin:0 0 10px;line-height:1.6;">${axI < 0 ? '<b style="color:#b45309">選的料不在同一排（頭尾兩支是斜的），橫撐會沿斜線排。通常是選錯料，請確認後再建立。</b><br>' : ''}沿 ${axN} 方向排列，頭尾相距 ${Math.round(D)}mm。""")

# 低 14：「…5 片板） 移到」多一個空格
R("""showToast(n ? `已把 ${uSelSay(item, mvd)} 移到「${label}」` : '這些料本來就在這個步驟'); }""", """showToast(n ? `已把 ${uSelSay(item, mvd)}移到「${label}」` : '這些料本來就在這個步驟'); }""")

# 低 15：畫骨架 2D 圖：平面圖左下角讀數的 Z 正負和 3D 相反（畫面往上＝往後＝Z 負）；現場物件的名字寫在左上角，柱子在樑的角落時只看到「RC 樑」→ 名字寫在中間
R("""stat += `　(${Math.round(sn.p[0])}, ${Math.round(sn.p[1])})`; }""", """stat += plan ? `　(X ${Math.round(sn.p[0])}, Z ${Math.round(-sn.p[1]) || 0})` : `　(X ${Math.round(sn.p[0])}, Y ${Math.round(sn.p[1])})`; }""")
R("""if (!r.face && b[0] - a[0] > 60 && b[1] - a[1] > 9) { g.font = '10.5px system-ui'; g.fillStyle = '#5b616b'; g.fillText(r.name, a[0] + 5, a[1] + Math.min(13, b[1] - a[1] - 1)); } });""",
  """if (!r.face && b[0] - a[0] > 36 && b[1] - a[1] > 9) { g.font = '10.5px system-ui'; g.fillStyle = '#5b616b'; const nm = String(r.name || '').replace(/^房間・/, ''), w = g.measureText(nm).width; if (w < b[0] - a[0] - 4) { g.textAlign = 'center'; g.fillText(nm, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4); g.textAlign = 'start'; } } });""")

# 低 16：貼牆放料按 H 解鎖高度沒有提示
R("""  if (e.key.toLowerCase() === 'h') { stop(); wl.h = wlLastH = null; wl.typed = ''; return re(); }""",
  """  if (e.key.toLowerCase() === 'h') { stop(); const had = wl.h != null || wlLastH != null; wl.h = wlLastH = null; wl.typed = ''; showToast(had ? '已解鎖高度：游標指到哪裡就放在那個高度' : '高度本來就沒有鎖定'); return re(); }""")

# 低 17：「新增直立面 打X 位置」少一個空格（只在英文字母開頭時加空格，「打離地高度」不變）
R("""'新增直立面', `打${dtFieldOf(dt.draft)[0]}，Enter 確定""", """'新增直立面', `打${/^[A-Za-z]/.test(dtFieldOf(dt.draft)[0]) ? ' ' : ''}${dtFieldOf(dt.draft)[0]}，Enter 確定""")

# 低 18：切換子步驟後，上一步構件的滑鼠提示框還留著
JS.append(r"""/* 低 18 */
{ let sid0 = null; const _be = buildEditScene; buildEditScene = function (...a) { if (appState.activeSubStepId !== sid0) { sid0 = appState.activeSubStepId; try { clearTip(); } catch {} } return _be.apply(this, a); }; }""")

# 低 19：圖面選單的字被下拉箭頭壓住
JS.append(r"""/* 低 19 */
document.head.insertAdjacentHTML('beforeend', '<style>.dw-head select{padding-right:24px!important;text-overflow:ellipsis}</style>');""")

# 低 20：匯入單一工項，工項庫出現兩張同名的，分不出哪張是匯入的 → 同名時加「（匯入）」
R("""    const go = async () => { const imp = res.item; imp.id = uid('item');""",
  """    const go = async () => { const imp = res.item; imp.id = uid('item'); { const nm = String(imp.name || ''); if (nm && appState.library.some(x => x.name === nm)) { let k = 1, n2; do { n2 = k === 1 ? `${nm}（匯入）` : `${nm}（匯入 ${k}）`; k++; } while (appState.library.some(x => x.name === n2)); imp.name = n2; } } /* 120G */""")

# 低 22a：手機建房間後停在牆角近景 → 拉遠時把畫面寬度算進去（直式手機水平視角很窄）
R("""const d = r / Math.sin(THREE.MathUtils.degToRad(cam.fov) / 2) * 0.82;""",
  """const hv = THREE.MathUtils.degToRad(cam.fov) / 2, d = r / Math.sin(Math.min(hv, Math.atan(Math.tan(hv) * (cam.aspect || 1)))) * 0.82; /* 120G 直式手機：照水平視角拉遠 */""")

s = s.replace('/* ── 120F end ── */\n', '/* ── 120F end ── */\n' + '\n'.join(JS) + '\n/* ── 120G end ── */\n', 1)
if '/* ── 120G end ── */' not in s: print('no 120F end'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('post120G ok')
