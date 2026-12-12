/* GZ-MOBILE:START page-switch — 剖面與平面切頁 */
/* ---------- 切頁 ---------- */
/* page 和 gz-page 只記底圖。網址原本有圖面錨點時才跟著換，立面返回與換圖走同一條路。 */
function linkedPage() {
  const to = location.hash.slice(1);
  return to === 'sec' || to === 'plan' || to === 'elev' ? to : null;
}
function switchPage(to) {
  if (to !== 'plan' && to !== 'elev') to = 'sec';
  if (to === 'elev') elShow();
  else {
    if (app.classList.contains('pg-elev')) elClose();
    switchBasePage(to);
  }
  const link = linkedPage();
  if (link && link !== to) try { history.replaceState(history.state, '', '#' + to); } catch (e) {}
}
function switchBasePage(to) {
  try { localStorage.setItem('gz-page', to); } catch (e) {}
  if (to === page) return;
  closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true);
  if (bar.style.display === 'flex') bar.style.display = 'none';
  clearTimeout(toastT); toastEl.style.display = 'none'; hint.style.display = 'none';
  if (page === 'sec') { if (mode) mode = null; cancelAnimationFrame(anim); pts.clear(); g = null; chipDown = null; }
  else { if (ptrace) pOutlineStop(true); closePad(); pstart = null; pnotePick = false; pndCancel(); PG = null; ppts.clear(); pchip = null;
    cancelAnimationFrame(panim); psel = null; pdraw = null; psaveNow(); }
  scPlacing = null; app.classList.remove('sc-placing'); syncBall(); page = to; app.classList.toggle('pg-plan', to === 'plan');
  vPage.dataset.page = to; pageKey();
  if (to === 'plan') { if (!pseen) { pseen = true; pw = W(); ph = VH(); pfitAll(false); } else pRelayout(); }
  else { relayout(); if (sHome) { sHome = false; fitHome(false, true); } else render(); }
  scHeader(); syncViews(); }
/* 換圖：剖面、平面、立面三張選一張。立面圖是蓋在上面的一整頁，開著的時候它自己頂上也有同一個鍵 */
function pagePick() {
  hint.style.display = 'none'; const cur = app.classList.contains('pg-elev') ? 'elev' : page;
  const opt = [['sec', 'room', '剖面圖', '從側面切開看：天花、牆、地板和材料'], ['plan', 'plan', '平面圖', '從上面往下看：房間、牆、門窗'],
    ['elev', 'elev', '立面圖', '從正面看：畫線排骨架、出料單']];
  openSheet('要看哪一張圖？', `<div class="opts">${opt.map(o => `<button class="btn opt" type="button" data-pg="${o[0]}" aria-pressed="${cur === o[0]}">${
    ic(o[1])}<span><b>${o[2]}${cur === o[0] ? '（現在這張）' : ''}</b><small>${o[3]}</small></span></button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-pg]'); if (!b) return; const to = b.dataset.pg; closeSheet(true);
    if (to !== cur) switchPage(to); };
}
vPage.addEventListener('click', pagePick);

/* GZ-MOBILE:END page-switch */
