# 120M 自行審查第一批（審查對話 2026-12-19 對 120C／120D 重現；2026-12-27 對 121H 再確認四項都還在）
#   1 重新載入後「只吊天花」的記號 hgAt 不見：離地 1500 的夾層骨架重新整理後按「加吊筋」會加 6 組。→ 驗證時保留 hgAt
#   2 兩個分頁：空的 Ctrl+Z 會讓另一個分頁刪掉的工項復活；只按下拖曳沒改，會多出「另一個分頁的版本」。→ 和上次存檔比對，真的改過才算改過
#   3 匯入檔的 id／名稱原樣進 HTML（畫骨架材料選單、拆步驟清單、鋪滿吸附提示）。→ 補跳脫
#   4 備料數量被拒絕時仍留一筆復原、仍取消自動管理。→ 真的有改才拍快照、存檔、取消 auto
#   5 重畫：每支料的方塊邊線改用固定樣板乘尺寸（和 EdgesGeometry 結果逐點相同）
# 都改在原本的函式裡（開頁讀檔在模組中段就執行）。測試 rv120/M/t120M.mjs
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('120M anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 1
R("...(typeof r.at === 'string' && r.at.length <= 12 ? { at: r.at } : {}), first: r.first,",
  "...(typeof r.at === 'string' && r.at.length <= 12 ? { at: r.at } : {}), ...(['ceil', 'floor', 'side'].includes(r.hgAt) ? { hgAt: r.hgAt } : {}), first: r.first,")
# 2
R("function libMergeStored() {\n",
  "/* 這邊真的改過（和上次存檔比，去掉只在記憶體裡的欄位）；libDirty 只代表「可能改過」 */\n"
  "function libChanged(i) {\n"
  "  if (!libDirty.has(i.id)) return false; const b = memBase.get(i.id), m = JSON.stringify(i); if (b === undefined) return true; if (b === m) return false;\n"
  "  const nz = (t) => { const v = validateWorkItem(JSON.parse(t)); return v.ok ? JSON.stringify(v.item) : t; }; return nz(b) !== nz(m);\n"
  "}\n"
  "function libMergeStored() {\n")
R("if (!libDirty.has(x.id)) { mem[k] = v.item;", "if (!libChanged(mem[k])) { mem[k] = v.item;")
R("if (!stIds.has(i.id) && libBase.has(i.id) && !libDirty.has(i.id)) {", "if (!stIds.has(i.id) && libBase.has(i.id) && !libChanged(i)) {")
# 3
R('<option value="raw:${r.id}"', '<option value="raw:${esc(r.id)}"')
R('<option value="stk:${x.id}"', '<option value="stk:${esc(x.id)}"')
R('<div class="sp-row" data-id="${s.id}">', '<div class="sp-row" data-id="${esc(s.id)}">')
R("已吸附到「${t.snap.name}」", "已吸附到「${esc(t.snap.name)}」")
# 4
R("if (!st) return; pushUndoSnapshot(label); const r = fn(st, item); delete st.auto; saveLibraryToStorage(); renderAll(false); if (typeof r === 'string') showToast(r, 'warning'); }",
  "if (!st) return; const nx = { ...st }, r = fn(nx, item); if (JSON.stringify(nx) !== JSON.stringify(st)) { pushUndoSnapshot(label); Object.assign(st, nx); delete st.auto; saveLibraryToStorage(); } renderAll(false); if (typeof r === 'string') showToast(r, 'warning'); }")
# 5（寫在 createBoxMesh 裡面：有幾支測試只抽這一個函式出來跑）
R("new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: board ?", "new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: board ?")
R("isBoard = false) {\n  const geo = new THREE.BoxGeometry(w, h, d), mat =",
  "isBoard = false) {\n"
  "  /* 方塊的 12 條邊：單位方塊算一次，之後只乘尺寸（結果和 new THREE.EdgesGeometry(geo) 相同） */\n"
  "  const e1 = createBoxMesh.e1 ||= Array.from(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)).attributes.position.array), k = [w, h, d], eg = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(Float32Array.from(e1, (v, i) => v * k[i % 3]), 3));\n"
  "  const geo = new THREE.BoxGeometry(w, h, d), mat =")
R('/* ── 120L end ── */\n', '/* ── 120L end ── */\n/* ── 120M end ── */\n')
open(p, 'w', encoding='utf-8').write(s)
print('post120M ok')
