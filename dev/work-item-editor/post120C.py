# 120C：使用者決定（2026-12-19，看了 120B 報告後回「改成只吸那一軸」🔒）：
#   拖移動把手的單一箭頭時，磁吸只在那一軸作用，不再把料往旁邊吸。
#   起因：Muse 第十九輪／120B 瀏覽器實測 390×844，拖綠箭頭往上 1277 mm，料同時被別支料／牆吸過去 ΔX +112，
#         提示「已移動 ΔX +112　ΔY +1277 mm」，使用者明明只拉 Y。
#   規則：把手拖曳中（transformControls 拖的正是這支料、移動模式）
#     - 單軸箭頭 X／Y／Z：只吸那一軸（含地面：拉 X 時不再吸到地面）。
#     - 平面把手 XY／YZ／XZ：只吸那兩軸。
#     - 中心自由移動（XYZ）、直接拖料身、放料預覽：照舊三軸都吸。
#   被擋掉的那幾軸也不畫吸附參考面、不點亮參考線、徽章文字不提。貼牆提醒、碰到內牆就停（wGizmo）不變。
#   把手一律世界座標（沒有 setSpace），箭頭軸＝世界軸。
# 審查補：拖曳中按方向鍵／W／E／Ctrl＋Z／Y／D 會微調別的軸或重建場景、讓拖曳卡住（拖綠箭頭結果多了 ΔX）→ 拖曳中不理，提示放開再按。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 119T 版 applyMagneticSnapping（11822 那份；舊的 2080 那份已被覆寫）：每軸結果定案後、套用前，擋掉把手沒拉的軸
R("  [[bestDx, pX], [bestDy, pY], [bestDz, pZ]] = B;\n  let snapped = false;",
  "  [[bestDx, pX], [bestDy, pY], [bestDz, pZ]] = B;\n"
  "  { const m = gzSnapMask(dragObj); if (m) { if (!m[0]) { bestDx = null; pX = null; src[0] = ''; } if (!m[1]) { bestDy = null; pY = null; src[1] = ''; } if (!m[2]) { bestDz = null; pZ = null; src[2] = ''; } } } /* 120C 🔒 拖單軸箭頭只吸那一軸 */\n"
  "  let snapped = false;")

JS = r"""/* ---------- 120C 🔒 拖把手：只吸被拉的那幾軸（單軸箭頭一軸、平面把手兩軸、中心自由移動三軸） ---------- */
function gzSnapMask(o) {
  const tc = transformControls; if (!tc || !tc.dragging || tc.mode !== 'translate' || !o || tc.object !== o) return null;
  const a = String(tc.axis || ''); if (!/^[XYZ]{1,2}$/.test(a)) return null; /* XYZ（中心）、沒有軸 → 照舊三軸 */
  return [a.includes('X'), a.includes('Y'), a.includes('Z')];
}
/* 拖曳中（把手或直接拖料身）按方向鍵、W／E、Ctrl＋Z／Y／D：原本會微調別的軸、換工具、復原，並重建場景讓拖曳卡住（拖綠箭頭結果多了 ΔX）→ 拖曳中不理，放開再按。
   數字、Backspace、Enter、Esc 給「拖曳中打距離」用，不擋；Ctrl 單按切換複製也不擋。 */
{ let said = 0; window.addEventListener('keydown', (e) => {
    if (!(transformControls.dragging || (typeof bodyDrag !== 'undefined' && bodyDrag && bodyDrag.on))) return;
    const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
    if (!(/^arrow/.test(k) || (!c && (k === 'w' || k === 'e')) || (c && (k === 'z' || k === 'y' || k === 'd')))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (performance.now() - said > 2500) { said = performance.now(); showToast('拖曳中先不用方向鍵、快捷鍵；放開後再按', 'info'); } }, true); }
/* ── 120C end ── */
"""
R("/* ── 120B end ── */\n</script>", "/* ── 120B end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post120C ok')
