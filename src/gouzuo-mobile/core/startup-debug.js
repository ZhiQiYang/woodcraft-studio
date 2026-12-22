/* GZ-MOBILE:START startup-debug — 啟動、深連結與既有除錯介面 */
/* ---------- 開始 ---------- */
/* 離開、切到背景：兩頁都馬上存。先掛上去，後面出錯也照樣存 */
addEventListener('pagehide', flushAll); document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); else elSync(); });
addEventListener('storage', onStorage);
/* 先決定打開哪一頁：只畫那一頁、只畫一次（另一頁第一次換過去的時候才畫） */
const startLink = linkedPage(), sp0 = startLink && startLink !== 'elev' ? startLink : lsGet('gz-page');
try { sload(); } catch (e) { items = []; lines = []; sLast = sCore(); bootMsg('剖面的存檔讀不出來，從空白開始。'); }
try { pload(); } catch (e) { plan = pnew(); bootMsg(PBAD('整張圖')); }
/* 先把 LINE 存檔提醒排好，第一次取景才能留出它實際占用的高度。進入操作後收起，存檔頁仍能看說明。 */
if (isLine && lsGet('gz-hint-line') == null) { stPut('gz-hint-line', '1');
  let href = '?openExternalBrowser=1'; try { const q = new URLSearchParams(location.search); q.set('openExternalBrowser', '1');
    href = '?' + q + location.hash; } catch (e) {}
  const dismiss = e => {
    if (e && notesEl.contains(e.target)) return;
    app.removeEventListener('pointerdown', dismiss, true);
    note('line', null);
  };
  note('line', { text: LINE_TXT, btns: [['用 Safari 打開', href, 'a'], ['知道了', () => dismiss()]] });
  app.addEventListener('pointerdown', dismiss, true);
}
setBall(false); relayout(); if (sp0 === 'plan') sHome = true; else fitHome(false, true);
if (startLink === 'sec') switchBasePage('sec');
if (sp0 === 'plan') { pBoot = 1;  /* 放好畫面（pview）先不畫：等數字的字型載入好（最多 0.4 秒），下一格畫一次 */
  try { switchBasePage('plan'); } catch (e) { plan = pnew(); pdirty = false; try { switchBasePage('plan'); } catch (er) {} }
  let bootDone = false; const bootEnd = () => { if (bootDone) return; bootDone = true;
    requestAnimationFrame(() => { pBoot = 0; if (page !== 'plan') return;
      try { prender(); psync(); } catch (e) { plan = pnew(); pdirty = false; try { pfitAll(false); psync(); } catch (er) {} } }); };
  try { Promise.all([document.fonts.load('600 15px "Rubik Num"', '0'), document.fonts.load('500 13px "Barlow Semi Condensed"',
    '·²')]).then(bootEnd, bootEnd); } catch (e) { bootEnd(); }  /* 坪數那一行的 · ² 是 Barlow 的字 */
  setTimeout(bootEnd, 400); }
addEventListener('hashchange', () => {
  const to = linkedPage();
  if (to) switchPage(to);
  else if (!location.hash && app.classList.contains('pg-elev')) switchPage(page);
});
if (startLink === 'elev') try { elOpen(); } catch (e) {}
if (bootQ.length) toast(bootQ.join(' '), false, 9000);
window.__gz = { toast: (t, u, ms) => toast(t, u, ms), get nR() { return sN; }, get stk() { return [undoStack, redoStack]; }, get items() {
  return items; }, get sel() { return sel; }, get view() { return view; }, get mode() { return mode; }, get lines() { return lines;
  }, get selL() { return selL; }, get H() { return H; }, env,
  get page() { return page; }, get plan() { return plan; }, get pview() { return pview; }, get psel() { return psel; }, get pdraw() {
    return pdraw; }, get ppad() { return ppad; }, get pstk() { return [pU, pR]; }, get pkx() { return pkx; }, get pgap() { return pgap;
    }, switchPage, prender: () => { prender(); psync(); },  /* 測試直接換掉房間時，下面的鍵（看全部能不能按）也要跟著更新 */
  psave, psaveNow, ssaveNow, flushAll, get pRO() { return pRO; }, get sRO() { return sRO; } };
app.classList.add('ready');  /* 都準備好了才露出工具列（之前顯示「載入中…」） */
/* 平面圖的測試用：傳出去那張圖上畫了哪些字 */
window.__gzPlan = { get nR() { return pN; }, get lab() { return { hit: plabH, miss: plabM, quick: plabQ }; }, exportTexts: () => pexpDraw(
  document.createElement('canvas')), get expBoxes() { return pexpB; }, get plan() { return plan; }, get view() { return pview; }, outer: () => pouter(plan.rooms),
  perim: r => pperim(r), scale: s => pscale(s), textLines: ptextLines, makePNG: () => pimgMake().then(v => ({
  w: v.cv.width, h: v.cv.height, size: v.blob.size, name: v.name })), dataURL: () => pimgMake().then(v => v.cv.toDataURL('image/png')) };
/* GZ-MOBILE:END startup-debug */
