# 120K：第二十五輪報告（版本 8b529fcef28aef77）：高 1、中 1、低 2。
# 高 1 有 RC 柱的天花骨架，重新整理頁面後就亂掉（料、板互相穿插、穿牆穿柱，避柱記號全沒了）。
#      120J 以為修好了讀檔，其實沒有：補丁用「包一層再換掉函式」的寫法，裝在模組最後面；但開頁時讀檔（loadLibraryFromStorage）
#      和第一次重排（renderAll → supplyGuard → applyModRules）在模組中段就跑完了，那時候補丁還沒裝上——記號被讀檔丟掉，再用沒有避柱的舊函式把截過的料重排一次、存回去。
#      → 讀檔、重排、用料張數三處直接寫進原本的函式，不再用包的；開頁會用到的小工具從 const 改成 function（const 在宣告之前不能用，會讓開頁直接失敗）。
#      規則：讀檔、開頁第一次重排會走到的改動，一律寫在原本的函式裡，而且瀏覽器測試要真的重新整理頁面。
# 中 2 手機放一支角材（和構件）浮在地板上 60mm：手機沒有游標可以跟，料就停在預設高度 → 手機直接放在地板上。電腦版照舊跟著游標。
# 低 3 連排（*N、/N）重排時跳一下「已復原：拖曳複製」→ 內部那次復原不出提示（拖曳複製、複製工具都是）。
# 低 4 料靠畫布右側時，複製／移動的提示框後半段被切掉（原本只留 230 寬）→ 照提示框實際寬度往左移，太窄就換行。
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

# ── 高 1：讀檔 ──
R("""  return { ok: true, repairs, item: { id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : uid('item'), name,""",
  """  return (typeof colKeepR === 'function' ? colKeepR : (_r, v) => v)(raw, { ok: true, repairs, item: { id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : uid('item'), name,""")
R("""raw.layoutMode : 'auto', collapsedPhases } };""", """raw.layoutMode : 'auto', collapsedPhases } });""")
R("""{ const _vw = validateWorkItem; validateWorkItem = function (raw) { const r = _vw.apply(this, arguments); try { if (r && r.ok) colKeep(raw, r.item); } catch (e) { console.warn(e); } return r; }; }""",
  """function colKeepR(raw, r) { try { colKeep(raw, r.item); } catch (e) { console.warn(e); } return r; } /* 120K：validateWorkItem 直接呼叫（開頁讀檔時就要有效） */""")
# ── 高 1：重排（121B 還會改 applyModRules 的參數列，這裡只在函式開頭加一行）──
R("""function applyModRules(item, msgs) {
""", """function applyModRules(item, msgs) {
  if (typeof colHas === 'function' && !applyModRules.col && colHas(item)) { applyModRules.col = 1; const S = colRestore(item); try { return applyModRules.apply(this, arguments); } finally { applyModRules.col = 0; try { colApply(item, S); } catch (e) { console.warn(e); } } } /* 120K 避柱：先還原成沒截的樣子、重排、再截（開頁第一次重排也要） */
""")
R("""{ const _amr = applyModRules; applyModRules = function (item, msgs, detached) {
    if (!item || !Array.isArray(item.assemblyItems) || !Array.isArray(item.extraLayers)) return _amr.apply(this, arguments);
    const has = (item.modRules || []).some(r => r && r.col) || item.assemblyItems.some(p => p.col || p.colOf) || item.extraLayers.some(l => l.col || l.colOf); if (!has) return _amr.apply(this, arguments);
    const S = colRestore(item); try { return _amr.apply(this, arguments); } finally { try { colApply(item, S); } catch (e) { console.warn(e); } } }; }
""", """function colHas(item) { return !!item && Array.isArray(item.assemblyItems) && Array.isArray(item.extraLayers) && ((item.modRules || []).some(r => r && r.col) || item.assemblyItems.some(p => p.col || p.colOf) || item.extraLayers.some(l => l.col || l.colOf)); }
""")
# ── 高 1：用料張數 ──
R("""stockUsed = function (item, id) {
  const L =""", """stockUsed = function (item, id) {
  if (item && (item.extraLayers || []).some(l => l.col || l.colOf)) item = { ...item, extraLayers: item.extraLayers.filter(l => !l.colOf).map(l => (l.col ? { ...l, w: l.col.w, d: l.col.d } : l)) }; /* 120K 挖過柱位的板照原本整片算 */
  const L =""")
R("""{ const _su = stockUsed; stockUsed = function (item, id) { if (!item || !(item.extraLayers || []).some(l => l.col || l.colOf)) return _su.apply(this, arguments); return _su({ ...item, extraLayers: item.extraLayers.filter(l => !l.colOf).map(l => (l.col ? { ...l, w: l.col.w, d: l.col.d } : l)) }, id); }; }
""", "")
# ── 高 1：小工具改成 function（開頁時 const 還不能用）──
R("""const COL_R1 = v => Math.round(v * 10) / 10, COL_MIN = 30, COL_LMIN = 10;""", """function COL_R1(v) { return Math.round(v * 10) / 10; } /* 120K 開頁時就會用到，不能用 const */""")
R("""a1 - a0 >= COL_MIN""", """a1 - a0 >= 30""")
R("""a1 - a0 >= COL_LMIN && c1 - c0 >= COL_LMIN""", """a1 - a0 >= 10 && c1 - c0 >= 10""")
R("""const colL2W = (rot, o) => {""", """function colL2W(rot, o) {""")
R("""return [v.x, v.y, v.z]; }, colW2L = (rot, o) => { const v = new THREE.Vector3(...o).applyQuaternion(colQ(rot).invert()); return [v.x, v.y, v.z]; };""",
  """return [v.x, v.y, v.z]; } function colW2L(rot, o) { const v = new THREE.Vector3(...o).applyQuaternion(colQ(rot).invert()); return [v.x, v.y, v.z]; }""")
R("""const colOv = (b, c, k) => Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 0.5;""", """function colOv(b, c, k) { return Math.min(b.max[k], c.max[k]) - Math.max(b.min[k], c.min[k]) > 0.5; }""")
R("""const colBoxW = (p, pos = p.pos) => {""", """function colBoxW(p, pos = p.pos) {""")
R("""const colMem = r => [r.first, r.last, ...(r.rails || []), ...(r.mids || []), ...(r.blockIds || [])];""", """function colMem(r) { return [r.first, r.last, ...(r.rails || []), ...(r.mids || []), ...(r.blockIds || [])]; }""")
R("""function colSig(item) { return JSON.stringify([""", """function colSig(item) { return (Array.isArray(item.colHid) ? item.colHid.map(p => p.instanceId).join() : '') + JSON.stringify([""")
R("""{ const _cs = colSig; colSig = function (item) { return _cs.apply(this, arguments) + '|' + (Array.isArray(item.colHid) ? item.colHid.map(p => p.instanceId).join() : ''); }; }""", "")

# ── 中 2：手機放料放在地板上 ──
R("""pos = spec.pos || findNonOverlappingPos(item, spec.h / 2 + 27,""", """pos = spec.pos || findNonOverlappingPos(item, dropY(item, spec.h / 2, 27),""")
R("""pos = findNonOverlappingPos(item, raw.h / 2 + 60, [cut.targetLength / 2,""", """pos = findNonOverlappingPos(item, dropY(item, raw.h / 2, 60), [cut.targetLength / 2,""")
R("""pos = findNonOverlappingPos(item, raw.h / 2 + 60, [len / 2, raw.h / 2, raw.w / 2]);
""", """pos = findNonOverlappingPos(item, dropY(item, raw.h / 2, 60), [len / 2, raw.h / 2, raw.w / 2]);
""")
R("""const p = findNonOverlappingPos(item, raw.h / 2 + 60, [len / 2, raw.h / 2, raw.w / 2]), r = partAdd(""", """const p = findNonOverlappingPos(item, dropY(item, raw.h / 2, 60), [len / 2, raw.h / 2, raw.w / 2]), r = partAdd(""")
JS.append(r"""/* 120K 中 2：新放的料一開始的高度。電腦版會跟著游標走，照舊離地一點；手機沒有游標，直接放在地板上 */
function dropY(item, half, up) { if (!window.matchMedia('(hover: none)').matches) return half + up; let y0 = 0; try { const r = roomRead(item); if (r && Number.isFinite(r.y0)) y0 = r.y0; } catch {} return y0 + half; }""")

# ── 低 3：重排時內部的復原不出提示 ──
R("""redo = (vec, n, div) => { performUndo(); cpCommit(vec, n, div); };""", """redo = (vec, n, div) => { undoQuiet(); cpCommit(vec, n, div); };""")
R("""  performUndo(); const it = getCurrentItem(), rows = d.src.map(""", """  undoQuiet(); const it = getCurrentItem(), rows = d.src.map(""")
JS.append(r"""/* 120K 低 3：連排重排時先退掉上一次的複製，這次復原不出提示 */
function undoQuiet() { const t = showToast; showToast = () => {}; try { performUndo(); } finally { showToast = t; } }""")

# ── 低 4：提示框照實際寬度放，不超出畫布 ──
JS.append(r"""/* 120K 低 4：複製／移動的提示框加了「對齊…」後變長，照實際寬度往左移；比畫布寬就換行 */
{ const _ts = cpTipShow; cpTipShow = function () { _ts.apply(this, arguments); if (!cp || !cpTip.classList.contains('show')) return; const wr = editCanvasWrap.getBoundingClientRect(); if (!(wr.width > 0)) return;
    cpTip.style.whiteSpace = 'nowrap'; cpTip.style.maxWidth = ''; cpTip.style.left = '0px'; let w = cpTip.offsetWidth || 0; if (w > wr.width - 16) { cpTip.style.whiteSpace = 'normal'; cpTip.style.maxWidth = `${Math.max(120, wr.width - 16)}px`; w = cpTip.offsetWidth; }
    cpTip.style.left = `${Math.max(8, Math.min(wr.width - w - 8, cp.mx - wr.left + 18))}px`; const h = cpTip.offsetHeight || 0; cpTip.style.top = `${Math.max(8, Math.min(wr.height - h - 8, cp.my - wr.top + 20))}px`; }; }""")

s = s.replace('/* ── 120J end ── */\n', '/* ── 120J end ── */\n' + '\n'.join(JS) + '\n/* ── 120K end ── */\n', 1)
if '/* ── 120K end ── */' not in s: print('no 120J end'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('post120K ok')
