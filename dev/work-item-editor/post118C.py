import io,sys
# 118C：854d863 其他補正（審查 R5／R16／R3／R2，實測 OTHER 第 1 點）
#  1) 第 5 項改到 F 鍵：需求是「讓按鈕跟 F 一樣」，854 卻讓按鈕與 F 都 buildEditScene(true, true)（一律顯示全部、忽略講解視角）。
#     改回沒選取時 buildEditScene(true)：有講解視角就回講解視角，沒有就顯示全部（原本 F 的行為）；按鈕與快捷鍵表的說明改成準確說法。
#  2) 第 16 項副作用：裁切計畫存成 name='加工件'（autoSpliceName）後，只顯示名稱的地方會出現好幾個一樣的「加工件」。
#     凡是 c.name || (長度) 當顯示名稱的地方，autoSpliceName 一律顯示「加工件 406mm」。
#     cutFor 比不到名稱、改用同長度計畫時，若那筆是 autoSpliceName 的計畫、而新料帶了名稱（如「橫撐」），計畫改成那個名字並清掉 autoSpliceName
#     （和 854 之前 name='' 時 mk／partAdd 的 if (!c.name) c.name = name 結果一樣）。改在 function cutFor 本體：外層 cutFor 包裝（73）會先呼叫它，兩層都生效。
#  3) 第 3 項 WebGL：瀏覽器約 3 秒還沒恢復，就在畫面上方顯示提示；恢復後消失。編輯、流程卡片、單一舞台三個 renderer 都走 watchGL。
#     每個修改都會立刻 saveLibraryToStorage 寫進 localStorage（存檔失敗時 saveBad=true），所以存檔正常才寫「資料已自動儲存」；存檔失敗改提示先匯出備份。
#  4) 第 2 項：屬性面板固定按鈕列改成依實際可捲高度判斷：固定時中間可捲區 < 220px 且內容放不下，就改成跟著內容排（整個面板捲）。
#     理由：可捲區高度不只看視窗高，還看有沒有旋轉列、多選動作列、補強料換面列把面板墊高（bottom 176px）等；只改門檻 760 時 760–830 高仍只剩約 150–220px。
#  5) 多選且小條上有「加吊筋」時（天花骨架選整組 71 件），展開後標題被截成「已選 71…」：比照第 15 項，有 加吊筋 按鈕時名稱自己佔一行。
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:100],s.count(a)); s=s.replace(a,b)

# ── 1) F 鍵／聚焦按鈕 ──
R("? focusSelectedObjects() : buildEditScene(true, true);", "? focusSelectedObjects() : buildEditScene(true); // 118C：沒選取 → 有講解視角就回講解視角，否則顯示全部（原本 F 的行為）")
R("['F', '聚焦選取物件（沒選取則顯示全部）']", "['F', '聚焦選取物件（沒選取則回到講解視角，沒記過就顯示全部）']")
R('title="聚焦選取物件（沒選取則顯示全部）(F)"', 'title="聚焦選取物件（沒選取則回到這一步的講解視角，沒記過就顯示全部）(F)"')

# ── 2) 加工件顯示名稱 ──
NM = "(c.autoSpliceName ? `加工件 ${c.targetLength}mm` : c.name)"
R("加工件「${c.name || c.targetLength + 'mm'}」找不到原料", "加工件「${" + NM + " || c.targetLength + 'mm'}」找不到原料")
R("加工件「${c.name || c.targetLength + 'mm'}」對應的原料已不存在。", "加工件「${" + NM + " || c.targetLength + 'mm'}」對應的原料已不存在。", 2)
R("刪除「${c.name || c.targetLength + 'mm'}」裁切計畫", "刪除「${" + NM + " || c.targetLength + 'mm'}」裁切計畫")
R("cutName = (c) => c.name || `${c.targetLength}mm 加工件`;", "cutName = (c) => " + NM + " || `${c.targetLength}mm 加工件`;")
R("title: `裁${c.name || c.targetLength + 'mm 加工件'}`", "title: `裁${" + NM + " || c.targetLength + 'mm 加工件'}`")
R("const nm = c ? (c.name || `${c.targetLength}mm 加工件`) : (p.name || '加工件')", "const nm = c ? (" + NM + " || `${c.targetLength}mm 加工件`) : (p.name || '加工件')")
R("件: c.name || `${c.targetLength}mm 加工件`, 材料", "件: " + NM + " || `${c.targetLength}mm 加工件`, 材料")
# cutFor：autoSpliceName 的計畫被帶名稱的新料沿用 → 改成那個名字
R("x.targetLength === len), made = false;",
  "x.targetLength === len), made = false;\n"
  "  if (c && c.autoSpliceName && like && !like.id && typeof like.name === 'string' && like.name && like.name !== c.name) { c.name = like.name; delete c.autoSpliceName; } // 118C：只看「帶名稱的新料」（{ name }），傳裁切計畫當樣板（stSetLen）時照舊")
R("const c = cutFor(item, raw.id, len, null).c; if (m.sp && !c.name) c.name = m.scrap ? '續接補強料（餘料）' : '續接補強料';",
  "const c = cutFor(item, raw.id, len, null).c; if (m.sp && (!c.name || c.autoSpliceName)) { c.name = m.scrap ? '續接補強料（餘料）' : '續接補強料'; delete c.autoSpliceName; } // 118C")

# ── 3) WebGL 一直不恢復時的提示 ──
R("""    retry = setTimeout(() => {
      if (gl.isContextLost()) ext?.restoreContext();
    }, 1000);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(retry);
""", """    retry = setTimeout(() => {
      if (gl.isContextLost()) ext?.restoreContext();
    }, 1000);
    clearTimeout(note); note = setTimeout(() => { if (gl.isContextLost()) { glLost.add(canvas); glNoteSync(); } }, 3000); // 118C
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(retry); clearTimeout(note); glLost.delete(canvas); glNoteSync();
""")
R("  let ext = gl.getExtension('WEBGL_lose_context'), retry;\n", "  let ext = gl.getExtension('WEBGL_lose_context'), retry, note;\n")
R("function watchGL(renderer, refresh) {\n",
  "/* 118C：3D 畫面中斷約 3 秒還沒恢復 → 畫面上方提示重新整理；任何一個畫面恢復就把它從清單拿掉，全部恢復提示就消失 */\n"
  "const glLost = new Set(); let glNote = null;\n"
  "function glNoteSync() {\n"
  "  if (!glLost.size) { if (glNote) { glNote.remove(); glNote = null; } return; }\n"
  "  if (!glNote) { glNote = document.createElement('div'); glNote.id = 'gl-lost-note'; glNote.setAttribute('role', 'alert');\n"
  "    glNote.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:400;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 24px);padding:10px 12px 10px 16px;border-radius:12px;background:var(--danger,#c0392b);color:#fff;font-size:13.5px;font-weight:600;line-height:1.45;box-shadow:0 8px 24px rgba(0,0,0,.25)';\n"
  "    glNote.addEventListener('click', (e) => { if (e.target.closest('[data-gl=reload]')) location.reload(); }); document.body.appendChild(glNote); }\n"
  "  glNote.innerHTML = saveBad ? '<span>3D 畫面中斷了。最近的修改沒能存進這台裝置，請先用「檔案」裡的匯出備份，再重新整理頁面</span>'\n"
  "    : '<span>3D 畫面中斷了，請重新整理頁面（資料已自動儲存）</span><button type=\"button\" data-gl=\"reload\" style=\"flex:none;height:30px;padding:0 12px;border:none;border-radius:8px;background:#fff;color:#181820;font:inherit;font-weight:650;cursor:pointer\">重新整理</button>';\n"
  "}\n"
  "function watchGL(renderer, refresh) {\n")

# ── 4) 屬性面板固定按鈕列：可捲區 < 220px 且放不下 → 改成跟著內容排 ──
R("body:not(.phone-ui):not(.kb-open) #right-inspector:not(.peek):has(>.insp-scroll){",
  "body:not(.phone-ui):not(.kb-open) #right-inspector:not(.peek):not(.insp-flow):has(>.insp-scroll){")
R("body:not(.phone-ui):not(.kb-open) #right-inspector:not(.peek)>.insp-scroll{",
  "body:not(.phone-ui):not(.kb-open) #right-inspector:not(.peek):not(.insp-flow)>.insp-scroll{")
R("@media (max-height:659px){\n  #right-inspector:has(>.insp-scroll)>.insp-actions{position:static}\n}\n",
  "@media (max-height:659px){\n  #right-inspector:has(>.insp-scroll)>.insp-actions{position:static}\n}\n"
  "#right-inspector.insp-flow:has(>.insp-scroll)>.insp-actions{position:static} /* 118C：可捲區太矮時，按鈕列跟著內容排 */\n")
R("  }).observe(insp, { childList: true });\n}\n",
  "  }).observe(insp, { childList: true });\n}\n"
  "/* 118C：固定按鈕列時，中間可捲區若不到 220px 又放不下內容，就改成跟著內容排（整個面板一起捲），避免一次只看得到一兩格 */\n"
  "{ const insp = document.getElementById('right-inspector'); let raf = 0;\n"
  "  const later = () => { if (!raf) raf = requestAnimationFrame(fit); }, moK = new MutationObserver(later), moA = new MutationObserver(later);\n"
  "  function fit() { raf = 0; const sc = insp.querySelector(':scope>.insp-scroll'), had = insp.classList.contains('insp-flow'); let want = false;\n"
  "    if (sc) { if (had) insp.classList.remove('insp-flow'); if (getComputedStyle(sc).display === 'flex') want = sc.clientHeight < 220 && sc.scrollHeight > sc.clientHeight + 1; }\n"
  "    insp.classList.toggle('insp-flow', want); moA.takeRecords(); }\n"
  "  moK.observe(insp, { childList: true, subtree: true }); moA.observe(insp, { attributes: true, attributeFilter: ['class', 'style'] });\n"
  "  window.addEventListener('resize', later); if (typeof ResizeObserver === 'function') new ResizeObserver(later).observe(insp); }\n")

# ── 5) 展開後標題完整：有「加吊筋」按鈕時也讓名稱自己佔一行 ──
R("#right-inspector:not(.peek)>.insp-peek:has([data-grp-all])", "#right-inspector:not(.peek)>.insp-peek:has([data-grp-all],[data-hgr-add])", 3)

if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post118C ok')
