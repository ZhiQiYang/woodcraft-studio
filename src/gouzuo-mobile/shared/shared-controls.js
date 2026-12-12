/* GZ-MOBILE:START shared-controls — 鍵盤焦點、提示、工具盒與抽屜 */
/* ---------- 鍵盤選取 ---------- */
/* 畫布上的材料、房間沒辦法用 Tab 走到：左上角一排看不到的鍵（Tab 到的時候才出現），每一支材料、每一間房一顆 */
let klSig = '';
function klistSync(L, cur) { const sig = JSON.stringify(L);
  if (sig !== klSig) { klSig = sig; const ch = [...klist.children], fi = ch.indexOf(document.activeElement);
    klist.innerHTML = L.map(([k, t]) => `<button type="button" data-k="${k}" aria-label="${esc(t)}" aria-pressed="false">${esc(
      t)}</button>`).join('');
    if (fi >= 0) { const b = klist.children[Math.min(fi, klist.children.length - 1)]; if (b) b.focus({ preventScroll: true }); } }
  for (const b of klist.children) { const on = String(b.dataset.k === String(cur)); if (b.getAttribute('aria-pressed') !==
    on) b.setAttribute('aria-pressed', on); } }
klist.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const id = +b.dataset.k; hint.style.display = 'none';
  if (page === 'plan') { const r = proom(id); if (!r) return; if (r.measure && pMeasurePending(r)) return pMeasureOpen(r); psel = {
    k: 'room', rid: r.id }; pauto = null; prender(); psync(); return; }
  const it = items.find(i => i.id === id); if (!it) return; sel = it.id; selL = null; if (Math.max(it.w, it.stud ? it.h : 0) * view.s <
    34) zoomTo(it, true); else if (!revealHandles(it)) render(); });
/* ---------- 提示 ---------- */
let toastT = 0, toastUndo = null;
/* 吐司留多久：照字數（每字 120ms），最少 3 秒（有復原鍵 5 秒），最多 8 秒。ms＝'stay'：說明，留著直到點掉（右邊一個 ✕） */
function toast(text, withUndo, ms, undoLabel = '復原') {
  clearTimeout(toastT); toastUndo = typeof withUndo === 'function' ? withUndo : null; const stay = ms === 'stay';
  toastEl.classList.toggle('mt-notice', sheet.style.display === 'flex' && (sheet.classList.contains('mt-library') ||
    sheet.classList.contains('mt-name') || sheet.classList.contains('mt-conflict')));
  toastEl.innerHTML = `<span>${esc(text)}</span>` + (withUndo ? `<button type="button" data-undo>${esc(undoLabel)}</button>` : stay ?
    '<button type="button" class="tx" data-tx aria-label="知道了，關掉">✕</button>' : '<span style="width:8px"></span>');
  toastEl.style.display = 'flex'; toastAside(); if (stay) return;
  const t = Math.min(8000, Math.max(withUndo ? 5000 : 3000, 120 * String(text).length)); toastT = setTimeout(() => toastEl.style.display =
    'none', Math.max(+ms || 0, t));
}
const toastOff = () => { clearTimeout(toastT); toastUndo = null; toastEl.style.display = 'none'; };
/* 吐司還是疊到放在畫面邊上的工具盒（字很長、折成兩行）：那一邊讓出工具盒的寬度 */
function toastAside() { toastEl.style.left = toastEl.style.right = '';
  if (!ballPos || ball.style.visibility === 'hidden' || toastEl.style.display !== 'flex') return;
  const a = toastEl.getBoundingClientRect(), b = ball.getBoundingClientRect();
  if (a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top) return;
  toastEl.style[ballPos.side === 'r' ? 'right' : 'left'] = (BW + 24) + 'px'; }
toastEl.addEventListener('click', e => { const u = e.target.closest('[data-undo]'), own = toastUndo; toastOff(); if (u) own ? own() : page === 'plan' ? pUndo() : doUndo(); });  /* 範本刪除復原獨立於畫布；其他提示沿用原本的復原 */
addEventListener('pointerdown', e => { if (toastEl.style.display !== 'flex' || toastEl.contains(e.target)) return;
  const r = toastEl.getBoundingClientRect();
  if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) toastOff(); }, true);
function showBar(text, btns, o) { bar.innerHTML = `<span>${esc(text)}</span>` + btns.map((b, i) => `<button class="btn ${b[2] ||
  ''}" type="button" data-b="${i}">${esc(b[0])}</button>`).join(''); bar.classList.toggle('wrap', !(o && o.row) && (btns.length > 2 ||
  text.length > 24)); bar.style.display = 'flex'; const t0 = Date.now();
  /* o.row：兩個鍵一定排在右邊同一排（字長也不折到下一排，鍵才不會換位置）。o.guard：紅色的鍵剛出來那幾百毫秒不理（連按兩下的第二下不算） */
  bar.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; const d = btns[+b.dataset.b];
    if (o && o.guard && d[2] === 'dan' && Date.now() - t0 < o.guard) return; d[1](); }; syncBall(); hint.style.display = 'none'; syncViews(); }
function hideBar() { bar.style.display = 'none'; syncBall(); syncViews(); autoMenu(); }
/* 提示列、抽屜、畫牆鍵盤沒開才顯示工具盒，避免中斷未完成的操作。 */
function syncBall() { const busy = bar.style.display === 'flex' || sheet.style.display === 'flex' || app.classList.contains('pl-pad');
  ball.style.visibility = busy ? 'hidden' : ''; }
function clearCanvas() {
  if (bar.style.display === 'flex' || sheet.style.display === 'flex' || app.classList.contains('pl-pad') || mode || ptrace) return;
  const hasContent = page === 'plan' ? plan.rooms.length || (plan.notes || []).length || !!plan.outlineDraft : items.some(i => !i.rc) || lines.length;
  if (!hasContent) return;
  hint.style.display = 'none'; closeMenu(true); toastOff(); page === 'plan' ? pClear() : secClear();
}

/* ---------- 懸浮鈕 ---------- */
/* 工具盒固定在工具列最右邊（橫放時在右邊那一條的最上面）；提示貼在它旁邊 */
/* 工具盒平常固定在工具列（直放在最右邊，橫放在右邊那一條最上面）。
   按住拖動可以拿出來，放在畫面左邊或右邊、任何高度；拖回工具列就收回去。位置會記住。 */
const BALL_KEY = 'gz-ball-pos';
let ballPos = null;  /* null＝在工具列裡；{ side: 'l'|'r', y: 0..1 }＝放在畫面邊上，y 是離畫面頂端的比例 */
try { const p = JSON.parse(localStorage.getItem(BALL_KEY) || 'null'); if (p && (p.side === 'l' || p.side === 'r') && p.y >= 0 && p.y <=
  1) ballPos = p; } catch (e) {}
function placeBall(animate) { railFit(); const ls = LS();
  if (!ballPos) { if (ball.parentNode !== dock) dock.appendChild(ball); ball.classList.remove('float', 'snap'); ball.style.left = ball.style.top = '';
    hint.style.left = 'auto'; hint.style.right = (ls ? dock.offsetWidth + 10 : 10) + 'px'; hint.style.top = (ls ? Math.max(8,
      ball.offsetTop) : VH() - 56) + 'px'; }
  else { if (ball.parentNode !== app) app.appendChild(ball); ball.classList.add('float'); ball.classList.toggle('snap', !!animate);
    const x = ballPos.side === 'r' ? W() - BW - 12 : 12, y = Math.max(BALL_Y0, Math.min(VH() - BH - 12, ballPos.y * VH()));
    ball.style.left = x + 'px'; ball.style.top = y + 'px';
    hint.style.top = Math.max(8, y - 74) + 'px';  /* 提示在工具盒上面 */
    if (ballPos.side === 'r') { hint.style.left = 'auto'; hint.style.right = (app.clientWidth - W() + 12) + 'px'; } else {
      hint.style.left = '12px'; hint.style.right = 'auto'; } }
  syncViews(); }
const BALL_N = "<svg aria-hidden=\"true\" viewBox=\"0 0 84 78\"><defs><linearGradient id=\"wbn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b98450\"/><stop offset=\"1\" stop-color=\"#93622f\"/></linearGradient><linearGradient id=\"ebn\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#c8935a\"/><stop offset=\"1\" stop-color=\"#a87039\"/></linearGradient><linearGradient id=\"dbn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e6c08a\"/><stop offset=\".5\" stop-color=\"#c48d52\"/><stop offset=\"1\" stop-color=\"#8f5d2c\"/></linearGradient><linearGradient id=\"gbn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3a7b66\"/><stop offset=\"1\" stop-color=\"#235243\"/></linearGradient><linearGradient id=\"kbn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4a4540\"/><stop offset=\"1\" stop-color=\"#2a2622\"/></linearGradient><linearGradient id=\"sbn\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#eef0f2\"/><stop offset=\"1\" stop-color=\"#a9afb5\"/></linearGradient></defs><path d=\"M4 74V16a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5v58z\" fill=\"url(#ebn)\" stroke=\"#3b2a17\" stroke-width=\"1.4\"/><circle cx=\"9\" cy=\"15.5\" r=\"2.2\" fill=\"#5e3a17\"/><path d=\"M70 74V16a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5v58z\" fill=\"url(#ebn)\" stroke=\"#3b2a17\" stroke-width=\"1.4\"/><circle cx=\"75\" cy=\"15.5\" r=\"2.2\" fill=\"#5e3a17\"/><g transform=\"translate(0 0)\"><path d=\"M19 42V13h22v5H24v24z\" fill=\"url(#sbn)\" stroke=\"#4a5056\" stroke-width=\"1\"/><path d=\"M26 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M29 13v2\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M32 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M35 13v2\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M38 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/></g><g transform=\"translate(0 0)\"><path d=\"M55.5 44l5-27\" stroke=\"#5e3a17\" stroke-width=\"5.5\" stroke-linecap=\"round\"/><path d=\"M55.5 44l5-27\" stroke=\"#d6a466\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><path d=\"M52 14.5l15.5 2.8-.9 5-15.5-2.8z\" fill=\"#5a5f66\" stroke=\"#2c3034\" stroke-width=\"1\"/><path d=\"M66.6 17.2l3.2 1.2-.6 3.2-3.5-.4z\" fill=\"#3d4248\"/></g><rect x=\"7\" y=\"11.8\" width=\"70\" height=\"7.4\" rx=\"3.7\" fill=\"url(#dbn)\" stroke=\"#3b2a17\" stroke-width=\"1.3\"/><path d=\"M2 36h80v36a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z\" fill=\"url(#wbn)\" stroke=\"#3b2a17\" stroke-width=\"1.5\"/><rect x=\"2.8\" y=\"36.8\" width=\"78.4\" height=\"3.2\" fill=\"#e2bd86\"/><path d=\"M3 38.1h78M3 39.2h78\" stroke=\"#8a5a2a\" stroke-width=\".45\" opacity=\".8\"/><path d=\"M4 46C26.8 44.8 49.6 47.4 80 45.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 52C26.8 50.8 49.6 53.4 80 51.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 60C26.8 58.8 49.6 61.4 80 59.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 68C26.8 66.8 49.6 69.4 80 67.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><circle cx=\"6.5\" cy=\"44\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"6.5\" cy=\"66\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"77.5\" cy=\"44\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"77.5\" cy=\"66\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><rect x=\"13\" y=\"42\" width=\"58\" height=\"28\" rx=\"3\" fill=\"url(#gbn)\" stroke=\"#12332a\" stroke-width=\"1\"/><circle cx=\"16.5\" cy=\"45.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"16.5\" cy=\"66.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"67.5\" cy=\"45.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"67.5\" cy=\"66.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><text x=\"42.0\" y=\"62.48\" text-anchor=\"middle\" font-family=\"Noto Sans TC,PingFang TC,Microsoft JhengHei,sans-serif\" font-size=\"18\" font-weight=\"900\" letter-spacing=\"2\" fill=\"#ffffff\">工具</text></svg>",
  BALL_O = "<svg aria-hidden=\"true\" viewBox=\"0 0 84 78\"><defs><linearGradient id=\"wbo\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b98450\"/><stop offset=\"1\" stop-color=\"#93622f\"/></linearGradient><linearGradient id=\"ebo\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#c8935a\"/><stop offset=\"1\" stop-color=\"#a87039\"/></linearGradient><linearGradient id=\"dbo\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#e6c08a\"/><stop offset=\".5\" stop-color=\"#c48d52\"/><stop offset=\"1\" stop-color=\"#8f5d2c\"/></linearGradient><linearGradient id=\"gbo\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3a7b66\"/><stop offset=\"1\" stop-color=\"#235243\"/></linearGradient><linearGradient id=\"kbo\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4a4540\"/><stop offset=\"1\" stop-color=\"#2a2622\"/></linearGradient><linearGradient id=\"sbo\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#eef0f2\"/><stop offset=\"1\" stop-color=\"#a9afb5\"/></linearGradient></defs><path d=\"M4 74V16a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5v58z\" fill=\"url(#ebo)\" stroke=\"#3b2a17\" stroke-width=\"1.4\"/><circle cx=\"9\" cy=\"15.5\" r=\"2.2\" fill=\"#5e3a17\"/><path d=\"M70 74V16a5 5 0 0 1 5-5h0a5 5 0 0 1 5 5v58z\" fill=\"url(#ebo)\" stroke=\"#3b2a17\" stroke-width=\"1.4\"/><circle cx=\"75\" cy=\"15.5\" r=\"2.2\" fill=\"#5e3a17\"/><g transform=\"translate(0 -7)\"><path d=\"M19 42V13h22v5H24v24z\" fill=\"url(#sbo)\" stroke=\"#4a5056\" stroke-width=\"1\"/><path d=\"M26 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M29 13v2\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M32 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M35 13v2\" stroke=\"#4a5056\" stroke-width=\".6\"/><path d=\"M38 13v3\" stroke=\"#4a5056\" stroke-width=\".6\"/></g><g transform=\"translate(0 -7)\"><path d=\"M55.5 44l5-27\" stroke=\"#5e3a17\" stroke-width=\"5.5\" stroke-linecap=\"round\"/><path d=\"M55.5 44l5-27\" stroke=\"#d6a466\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><path d=\"M52 14.5l15.5 2.8-.9 5-15.5-2.8z\" fill=\"#5a5f66\" stroke=\"#2c3034\" stroke-width=\"1\"/><path d=\"M66.6 17.2l3.2 1.2-.6 3.2-3.5-.4z\" fill=\"#3d4248\"/></g><rect x=\"7\" y=\"11.8\" width=\"70\" height=\"7.4\" rx=\"3.7\" fill=\"url(#dbo)\" stroke=\"#3b2a17\" stroke-width=\"1.3\"/><path d=\"M2 36h80v36a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z\" fill=\"url(#wbo)\" stroke=\"#3b2a17\" stroke-width=\"1.5\"/><rect x=\"2.8\" y=\"36.8\" width=\"78.4\" height=\"3.2\" fill=\"#e2bd86\"/><path d=\"M3 38.1h78M3 39.2h78\" stroke=\"#8a5a2a\" stroke-width=\".45\" opacity=\".8\"/><path d=\"M4 46C26.8 44.8 49.6 47.4 80 45.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 52C26.8 50.8 49.6 53.4 80 51.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 60C26.8 58.8 49.6 61.4 80 59.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><path d=\"M4 68C26.8 66.8 49.6 69.4 80 67.6\" fill=\"none\" stroke=\"#5e3a17\" stroke-width=\".7\" opacity=\"0.22\"/><circle cx=\"6.5\" cy=\"44\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"6.5\" cy=\"66\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"77.5\" cy=\"44\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><circle cx=\"77.5\" cy=\"66\" r=\"1.1\" fill=\"#3b2a17\" opacity=\".75\"/><rect x=\"13\" y=\"42\" width=\"58\" height=\"28\" rx=\"3\" fill=\"url(#kbo)\" stroke=\"#12332a\" stroke-width=\"1\"/><circle cx=\"16.5\" cy=\"45.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"16.5\" cy=\"66.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"67.5\" cy=\"45.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><circle cx=\"67.5\" cy=\"66.5\" r=\"1.3\" fill=\"#d9dcdf\" stroke=\"#12332a\" stroke-width=\".5\"/><path d=\"M20 52.8l6.4 6.4M26.4 52.8l-6.4 6.4\" stroke=\"#ffffff\" stroke-width=\"2\" stroke-linecap=\"round\"/><text x=\"47.0\" y=\"61.4\" text-anchor=\"middle\" font-family=\"Noto Sans TC,PingFang TC,Microsoft JhengHei,sans-serif\" font-size=\"15\" font-weight=\"900\" letter-spacing=\"1\" fill=\"#ffffff\">收起</text></svg>";
const BW = 56, BH = 52;  /* 工具盒的大小 */
const BALL_Y0 = 72;  /* 工具盒放在畫面邊上時最高到這裡：上面是提示（吐司）那一條，復原鍵不能被它蓋住 */
const vMat = $('#vMat'), vHome = $('#vHome'), vAll = $('#vAll');
const vUndo = $('#vUndo'), vRedo = $('#vRedo');
vUndo.innerHTML = ic('undo') + '<span>復原</span>'; vRedo.innerHTML = ic('redo') + '<span>重做</span>';
vUndo.addEventListener('click', () => { hint.style.display = 'none'; closeMenu(); page === 'plan' ? pUndo() : doUndo(); });
  vRedo.addEventListener('click', () => { hint.style.display = 'none'; closeMenu(); page === 'plan' ? pRedo() : doRedo(); });
/* 工具盒在畫面邊上、選單開著時按工具列：先默默收起選單（不跳回打開材料欄以前的畫面），再做那個鍵的事 */
dock.addEventListener('click', e => { if (menu.classList.contains('col') && !menu.contains(e.target)) closeMenu(true); }, true);
vMat.innerHTML = ic('zoom') + '<span>看材料</span>'; vHome.innerHTML = ic('wallH') + '<span>看牆面</span>'; vAll.innerHTML = ic('fit') + '<span>看全部</span>';
vHome.addEventListener('click', () => { hint.style.display = 'none'; sel = null; selL = null; fitHome(true); });
vMat.addEventListener('click', () => { hint.style.display = 'none'; fitMats(); });
vAll.addEventListener('click', () => { hint.style.display = 'none'; sel = null; selL = null; fitAll(true); });
/* 底部工具列：沒有材料時「看材料」、沒有步驟時「復原」「重做」變淡 */
function syncViews() { if (page === 'plan') return psync(); vMat.disabled = !items.some(i => !i.rc); syncMenuClear();
  const linked = slActiveId != null;
  vUndo.disabled = !(linked ? pU : undoStack).length; vRedo.disabled = !(linked ? pR : redoStack).length; }
const setBall = open => { ball.innerHTML = open ? BALL_O : BALL_N; ball.setAttribute('aria-label', open ? '收起工具' : '打開工具'); ball.setAttribute('aria-expanded', String(!!open)); };
let bd = null;
/* 放開的地方在工具列上：收回工具列 */
const overDock = (x, y) => LS() ? x + BW / 2 > W() : y + BH / 2 > VH();
ball.addEventListener('pointerdown', e => { if (!bd) bd = { id: e.pointerId, p: loc(e.clientX, e.clientY), moved: false }; });
/* 按住滑動超過 10px 就是在拖工具盒；拖的時候它跟著手指，可以拖到工具列外面。移動和放開聽在整個視窗上，因為工具盒會換到別的容器 */
addEventListener('pointermove', e => { if (!bd || e.pointerId !== bd.id) return; const q = loc(e.clientX, e.clientY);
  if (!bd.moved) { if (Math.hypot(q.x - bd.p.x, q.y - bd.p.y) <= 10) return;
    bd.moved = true; closeMenu(); hint.style.display = 'none';
    const inDock = ball.parentNode === dock; bd.bx = (inDock ? dock.offsetLeft : 0) + ball.offsetLeft; bd.by = (inDock ? dock.offsetTop :
      0) + ball.offsetTop;
    if (!inDock) { bd.bx = parseFloat(ball.style.left) || bd.bx; bd.by = parseFloat(ball.style.top) || bd.by; }
    app.appendChild(ball); ball.classList.add('float', 'drag'); ball.classList.remove('snap'); }
  const x = Math.max(0, Math.min(app.clientWidth - BW, bd.bx + q.x - bd.p.x)), y = Math.max(0, Math.min(app.clientHeight - BH, bd.by + q.y - bd.p.y));
  ball.style.left = x + 'px'; ball.style.top = y + 'px'; dock.classList.toggle('drop', overDock(x, y)); });
const ballUp = e => { if (!bd || e.pointerId !== bd.id) return; const d = bd; bd = null;
  ballUpT = Date.now();  /* 接著來的那個 click 不要再開關一次 */
  if (d.moved) { ball.classList.remove('drag'); dock.classList.remove('drop');
    const x = parseFloat(ball.style.left), y = parseFloat(ball.style.top), was = ballPos;
    ballPos = overDock(x, y) ? null : { side: x + BW / 2 > W() / 2 ? 'r' : 'l', y: Math.max(0, Math.min(1, y / VH())) };
    try { ballPos ? localStorage.setItem(BALL_KEY, JSON.stringify(ballPos)) : localStorage.removeItem(BALL_KEY); } catch (er) {}
    placeBall(true); if (page === 'plan') pgo(pclamp(Object.assign({}, pview)), true); else go(Object.assign({}, view), true);  /* 牆剛好在工具盒底下：讓開 */
    if (!ballPos && was) toast('工具盒收回工具列了。');
    else if (ballPos && !was) toast(`工具盒放在這裡了。拖回${LS() ? '右邊' : '下面'}的工具列就收回去。`);
    return; }
  if (e.type === 'pointercancel') return;
  toggleMenu(); if (menuOpen()) swallowClick(); };  /* 選單一開版面就動（很窄時選單蓋到工具盒原來的位置）：同一下的 click 不能落到選單裡的鍵 */
addEventListener('pointerup', ballUp); addEventListener('pointercancel', ballUp);
/* 工具盒打開／收起選單：手指點（pointerup）、鍵盤 Enter／空白鍵、VoiceOver 的「按兩下」（只送 click）都走這裡 */
let ballUpT = 0;
function toggleMenu() { hint.style.display = 'none'; if (menuOpen()) { dismissMenu(); return; }
  (page === 'plan' ? openPlanMenu : openMenu)(); if (!menuOpen()) return;
  /* 換頁鍵收起來的時候（太窄、太矮）：放在沒選東西時那份選單的最後（完整版前面）；選到東西的選單不放 */
  const idle = page === 'plan' ? !psel : sel == null && selL == null;
  if (app.classList.contains('pgN') && idle) { const body = menuScroll(), a = body.querySelector('a.mfull') || body.querySelector('[data-clear]');
    a ? a.insertAdjacentHTML('beforebegin', PAGE_ITEM()) : body.insertAdjacentHTML('beforeend', PAGE_ITEM()); layoutMenuColumns(); menuMore(); }
  menuFocus(); }
ball.addEventListener('click', () => { if (Date.now() - ballUpT < 700) return; toggleMenu(); });

/* ---------- 選單 ---------- */
function menuScroll() { return menu.querySelector('.menu-actions') || menu; }
function syncMenuClear() { const b = menu.querySelector('[data-clear]'); if (!b) return;
  const isPlan = page === 'plan', hasContent = isPlan ? plan.rooms.length || (plan.notes || []).length || !!plan.outlineDraft :
    items.some(i => !i.rc) || lines.length;
  const busy = !!mode || !!ptrace || bar.style.display === 'flex' || sheet.style.display === 'flex' || app.classList.contains('pl-pad');
  b.disabled = !hasContent || busy;
  b.title = busy ? '請先完成或取消目前操作' : !hasContent ? (isPlan ? '目前沒有可清除的房間或備註' : '目前沒有可清除的材料或完成面線') : (isPlan ? '清除平面圖，保留剖面材料與 RC 樑柱' :
    `清除材料與完成面線，保留房間與 RC 樑柱${items.some(i => i.tile) ? '、磁磚' : ''}${items.some(i => i.ac || i.pipe) ? '、冷氣管線' : ''}`); }
function withMenuClear() {
  menu.innerHTML = `<div class="menu-actions">${
    menu.innerHTML}<button type="button" class="dan" data-clear aria-label="清空畫布">${ic(
    'trash')}<span>清空畫布</span></button></div><button type="button" data-more aria-haspopup="dialog">${ic('menu')}<span>更多</span></button>`;
  menuScroll().addEventListener('scroll', menuMore, { passive: true });
  menu.querySelector('[data-more]').addEventListener('click', openMoreActions);
  menu.querySelector('[data-clear]').addEventListener('click', clearCanvas); syncMenuClear(); }
/* 同一組命令的展開檢視。用原按鈕執行，保留停用原因、平面圖委派事件與清空確認。 */
function openMoreActions() {
  const auto = !!menu.dataset.auto, actions = [...menuScroll().querySelectorAll('button,a[href]')];
  const keys = actions.map((b, i) => {
    if (b.matches('a[href]')) return `<a class="btn mfull" href="${esc(b.getAttribute('href'))}">${b.innerHTML}</a>`;
    const style = b.classList.contains('pri') ? 'go' : b.classList.contains('dan') ? 'dan' : '';
    const state = b.disabled ? ' disabled' : b.getAttribute('aria-disabled') ? ' aria-disabled="true"' : '';
    return `<button type="button" class="btn ${style}" data-command="${i}"${state}>${b.innerHTML || esc(b.textContent)}</button>`;
  });
  const clear = keys.pop();
  openSheet('更多操作', `<div class="global-grid"><div class="gg">${keys.join('')}</div><div class="gg end">${clear}</div></div>`, () => {
    if (!auto) toggleMenu();
  });
  sheet.onclick = e => {
    const key = e.target.closest('[data-command]'); if (!key || key.disabled) return;
    const b = actions[+key.dataset.command];
    closeSheet(true, true);
    if (menu.contains(b)) b.click();
  };
}
/* 只有使用者明確收起才記住：同一塊材料不要在下一次重畫時又把操作列打開。 */
function dismissMenu() { if (page === 'sec' && !menu.classList.contains('mats')) amOff = sel; closeMenu(); }
function layoutMenuColumns() { if (menu.classList.contains('mats') || !menu.classList.contains('side')) return;
  const body = menuScroll(); menu.classList.remove('two'); body.style.removeProperty('--menu-rows');
  if (body.scrollHeight > body.clientHeight + 1) { menu.classList.add('two'); body.style.setProperty('--menu-rows', Math.ceil(
    body.children.length / 2)); }
  const bx = ball.offsetLeft, mw = menu.offsetWidth;
  menu.style.left = (ballPos.side === 'r' ? Math.max(4, bx - 8 - mw) : Math.min(W() - mw - 4, bx + BW + 8)) + 'px'; }
function openMenu(auto) { if (sheet.style.display === 'flex' || app.classList.contains('pl-pad')) return;  /* 抽屜或鍵盤開著：不疊第二層 */
  const it = items.find(i => i.id === sel), ln = lines.find(l => l.id === selL), acts = [];
  let h = '';
  /* 側邊那一欄一格只有 56 寬：名稱一行最多四個字，長的用「|」分成兩行，不擠字距、不裁字。 */
  const add = (icon, text, fn, cls, dis) => { acts.push(fn); const t = text.split('|'); h += `<button type="button" class="${cls || ''}${
    t.length > 1 ? ' l2' : ''}" data-a="${acts.length - 1}"${dis ? ' disabled' : ''}>${ic(icon)}<span>${t.map(esc).join('<br>')}</span></button>`; };
  /* 選取後先給兩個當下用得到的動作，窄螢幕也不必盲滑工具列。 */
  const global = () => add('menu', '全部工具', openGlobalTools, 'global-tools');
  const place = () => add('plus', '放材料', openMaterials, 'pri');
  if (!it) { global(); place(); }
  /* 現場本來就有的東西自己一格，名稱直接把四樣都寫出來。 */
  if (!it && !ln) add('plus', '樑柱磁磚|冷氣管線', openSite, 'site');
  if (it) {
    if (it.rc) place();
    else if (isBoard(it)) add('cut', '裁長度', () => cutBoard(it), 'pri');
    else add('copy', '再放一支', () => startRepeat(it), 'pri');
    if (!it.rc) add('wallH', '深度', () => sdOpenItem(it.id));
    if (!it.tile && !it.ac && !it.pipe) add('rot', '轉向', () => rotate(it));
    if (!it.rc) place();
    global();
    if (isBoard(it)) { const S = SPECS[specOf(it)], to = edgeOf(it) === 'long' ? S.short : S.long;
      add('copy', '再放一支', () => startRepeat(it)); add('swap', `換${to === S.long ? '長邊' : '短邊'}`, () => swapEdge(it)); }
    add('trash', '刪除', () => { if (!items.includes(it)) return; pushUndo(); items = items.filter(i => i !== it); sel = null; render();
      toast(`刪除了「${label(it)}」。`, true); }, 'dan');
    add('pin', it.fixed ? '解除鎖住' : '鎖住不動', () => { if (!items.includes(it)) return; pushUndo(); it.fixed = !it.fixed; render();
      toast(it.fixed ? '已鎖住，手指拖不動它。' : '已解除，可以拖動。', true); });
  }
  if (ln) add('trash', '刪除|這條線', () => { pushUndo(); lines = lines.filter(l => l !== ln); selL = null; render(); toast('刪除了「完成面線」。', true); }, 'dan');
  /* 超窄：工具列放不下看牆面、看全部，改放在選單裡 */
  if (app.classList.contains('uN')) { add('wallH', '看牆面', () => { sel = null; selL = null; fitHome(true); }); add('fit', '看全部', () => {
    sel = null; selL = null; fitAll(true); }); }
  else if (app.classList.contains('lsU')) add('fit', '看全部', () => { sel = null; selL = null; fitAll(true); });
  if (!it && !ln) add('line', '完成面線', startLine);
  if (!it && !ln) add('room', '房間尺寸', openRoom);
  if (!it && !ln) add('tpl', '範本', openTemplates);
  /* 手動開工具時才讀範本庫。全部工具也一直有儲存入口。 */
  if (auto !== true) { add('tpl', '存成範本', mtSaveDialog, '', !mtCanSave()); if (mtSourceEntry()) add('tpl', '更新範本', mtUpdateCurrent, '',
    !mtCanSave()); }
  add('text', '用料', sdOpenBill);
  if (slActiveId == null && plan.rooms.some(scEligible)) add('cut', '從平面圖|切剖面', () => scStart(), 'sc-from-plan');
  if ((plan.sections || []).length) { add('swap', '切換剖面', scMenu); if (slActiveId != null) add('plan', '回平面圖', scBack); }
  if (slActiveId != null && items.some(it => scOverflow(it))) add('room', '超出房間', scOverflowMenu, 'dan');
  menu.innerHTML = h; menu.onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { closeMenu(); acts[+b.dataset.a](); } };
  showPanel();
  if (auto === true) { scrim.style.display = 'none'; menu.dataset.auto = '1'; dock.classList.add('am'); }  /* 自己展開的不擋畫布 */
}
/* 全局工具不跟著選取消失。只開關這份清單不改選取；啟動工具才走各自原本的操作。 */
function openGlobalTools() {
  const sec = (plan.sections || []).length, on = slActiveId != null;
  /* 一組一個小標題：要放東西、要改房間、要存要算、要換畫面，各找各的。 */
  const groups = [
    ['放進圖裡', [['plus', '放材料', openMaterials, 'go'], ['line', '畫完成面線', startLine], ['plus', '樑柱、磁磚|冷氣、管線', openSite]]],
    ['房間、圖面', [['room', '房間尺寸', openRoom], ['plan', '平面圖', () => switchPage('plan')], ['elev', '立面圖', elOpen], sec && ['swap', '切換剖面', scMenu],
      on && ['plan', '回平面圖', scBack], on && items.some(it => scOverflow(it)) && ['room', '超出房間', scOverflowMenu]]],
    ['範本、用料', [['tpl', '範本', openTemplates], ['tpl', '存成範本', mtSaveDialog, '', !mtCanSave()],
      mtSourceEntry() && ['tpl', '更新這個範本', mtUpdateCurrent, '', !mtCanSave()], ['text', '用料', sdOpenBill], ['text', '冷氣包樑', awOpen]]],
    ['畫面', [['wallH', '看牆面', () => fitHome(true)], ['fit', '看全部', () => fitAll(true)], [LS() ? 'phoneL' : 'phoneP', '畫面方向', openOrient]]]
  ];
  const tools = [], key = t => { tools.push(t); return `<button type="button" class="btn ${t[3] || ''}" data-tool="${tools.length - 1}"${
    t[4] ? ' disabled' : ''}>${ic(t[0])}<span>${t[1].split('|').map(esc).join('<br>')}</span></button>`; };
  openSheet('全部工具', `<div class="global-grid">${groups.map(g => `<h3>${g[0]}</h3><div class="gg">${g[1].filter(Boolean).map(key).join(
    '')}</div>`).join('')}<div class="gg end">${key(['trash', '清空畫布', secClear, 'dan', !items.some(i => !i.rc) && !lines.length])
    }<a class="btn mfull" href="../?classic=1"><span>完整版<small class="release-version">v${APP_VERSION}</small></span></a></div></div>`, () =>
    { openMenu(); menuFocus(); });
  sheet.onclick = e => { const b = e.target.closest('[data-tool]'); if (!b || b.disabled) return;
    /* closeSheet 會重開所選材料的自動操作列；先收好再交給工具，材料盒才不會被那一列換掉。 */
    closeSheet(true); closeMenu(true); tools[+b.dataset.tool][2](); };
}
/* 選到材料，工具盒自己展開（「再放一支」「轉向」就在眼前）。沒選、正在放東西、抽屜或提示列開著：收起來。
   自己按「收起」的那一支不再自動打開，換選別支才再開。網址帶 noauto：不自動（舊的測試用） */
let amKey = null, amOff = null; const NOAUTO = /noauto/.test(location.href);
function autoMenu() { if (page !== 'sec' || NOAUTO) return;
  const it = items.find(i => i.id === sel); if (!it || it.id !== amOff) amOff = null;
  const want = it && !mode && !amOff && sheet.style.display !== 'flex' && bar.style.display !== 'flex';
  if (!want) { amKey = null; if (menuOpen() && menu.dataset.auto) closeMenu(true); return; }
  if (menuOpen() && !menu.dataset.auto) return;  /* 自己點開的選單、材料列：不動它 */
  const key = [it.id, it.fixed, it.w, it.h, it.x, it.y, LS(), !!ballPos, app.className].join();
  if (menuOpen() && key === amKey) return; if (!menuOpen() && pts.size) return;  /* 手指還在畫布上：放開再開，版面不在手指下面跳 */
  if (menuOpen()) closeMenu(true); amKey = key; openMenu(true); }

/* 清空畫布：放的材料和完成面線都拿掉，房間和樑柱留著。走復原那一疊，所以「復原」「重做」可以來回 */
function secClear() { const n = items.filter(i => !i.rc).length, m = lines.length; if (!n && !m) return;
  showBar(`清空畫布？（${[n ? `材料 ${n} 個` : '', m ? `完成面線 ${m} 條` : ''].filter(Boolean).join('、')}）房間尺寸與 RC 樑柱${items.some(i => i.tile) ? '、磁磚' : ''}${items.some(i => i.ac || i.pipe) ? '、冷氣管線' : ''}會保留。`, [['清空', () => { hideBar();
    if (!items.some(i => !i.rc) && !lines.length) return;
    pushUndo(); items = items.filter(i => i.rc); lines = []; sel = null; selL = null; render(); toast('清空了。按「復原」可以拿回來。', true);
      }, 'dan'], ['取消', hideBar]]); }
/* 選單和材料列共用的地方：工具盒在工具列裡就在工具列裡展開，工具盒在畫面邊上就在它那一欄展開。都不蓋畫布 */
let panelClose = null;
function showPanel(onClose) {
  panelClose = onClose || null;
  delete menu.dataset.auto; dock.classList.remove('am'); menu.classList.remove('more', 'two');
  menu.scrollLeft = menu.scrollTop = 0; scrim.style.display = 'block'; setBall(true);
  /* 完整版那一格（剖面是發布時加的，平面是自己寫的）：不是選單項目的 role；版本下面加一行更新日期 */
  for (const a of menu.querySelectorAll('[role=menuitem]')) a.removeAttribute('role');
  const mf = menu.querySelector('a.mfull'); if (mf && !mf.querySelector('.mupd')) { const d = new Date(document.lastModified);
    if (!isNaN(d)) mf.insertAdjacentHTML('beforeend', `<small class="mupd">更新 ${String(d.getMonth() + 1).padStart(2, '0')}/${String(
    d.getDate()).padStart(2, '0')}</small>`); }
  if (!menu.classList.contains('mats')) withMenuClear();
  if (!ballPos) { if (menu.parentNode !== dock || menu.previousElementSibling !== ball) ball.parentNode === dock ? ball.after(menu) :
    dock.appendChild(menu); dock.classList.add('mopen'); }
  else if (LS()) {  /* 橫放、工具盒在畫面邊上：選單在工具盒旁邊，從上排到下（上下各留 8），放不下就排兩欄 */
    if (menu.parentNode !== app || menu.previousElementSibling !== ball) ball.after(menu); menu.classList.add('col', 'side');
    const h = VH() - 16; menu.style.top = '8px'; menu.style.height = h + 'px'; menu.style.maxHeight = h + 'px';
    if (!menu.classList.contains('mats')) layoutMenuColumns(); else if (menu.scrollHeight > menu.clientHeight + 1) menu.classList.add('two');
    const bx = ball.offsetLeft, mw = menu.offsetWidth; menu.style.left = (ballPos.side === 'r' ? Math.max(4, bx - 8 - mw) : Math.min(W() -
      mw - 4, bx + BW + 8)) + 'px'; }
  else {  /* 工具盒在畫面邊上：在它那一欄展開，上下哪邊空間多就往哪邊 */
    if (menu.parentNode !== app || menu.previousElementSibling !== ball) ball.after(menu); menu.classList.add('col');
    const bx = ball.offsetLeft, by = ball.offsetTop, room = VH() - 8, below = room - (by + BH + 6), above = by - 6 - 8, up = above > below;
    menu.style.left = Math.max(4, Math.min(W() - menu.offsetWidth - 4, Math.round(bx + BW / 2 - menu.offsetWidth / 2))) + 'px';
      menu.style.maxHeight = Math.max(120, up ? above : below) + 'px';
    menu.classList.toggle('up', up); menu.style.top = (up ? Math.max(8, by - 6 - menu.offsetHeight) : by + BH + 6) + 'px'; }
  const body = menuScroll(); body.scrollLeft = body.scrollTop = 0;  /* 選單顯示出來以後才歸零：還沒顯示時歸零沒用，瀏覽器會回到上次滑到的地方 */
  syncViews(); menuMore();
}
/* 選單打開：焦點放到第一個鍵（鍵盤、VoiceOver 接著就在選單裡） */
function menuFocus() { const b = menu.querySelector('button:not([disabled]),a[href]'); if (b) b.focus({ preventScroll: true }); }
/* 選單放不下、還能往後滑：尾端淡出 */
function menuMore() { const body = menuScroll(), vertical = LS() || menu.classList.contains('col');
  const rest = menu.classList.contains('side') && body === menu ? 0 : vertical ? body.scrollHeight - body.clientHeight - body.scrollTop :
    body.scrollWidth - body.clientWidth - body.scrollLeft;
  if (body !== menu) menu.classList.remove('more'); body.classList.toggle('more', rest > 4); }
menu.addEventListener('scroll', menuMore, { passive: true });
const menuOpen = () => dock.classList.contains('mopen') || menu.classList.contains('col');
function closeMenu(silent) { const f = panelClose, had = menuOpen(), foc = menu.contains(document.activeElement); panelClose = null;
  dock.classList.remove('mopen', 'am'); delete menu.dataset.auto; menu.classList.remove('col', 'up', 'mats', 'side', 'two', 'more');
  menu.style.left = menu.style.top = menu.style.maxHeight = menu.style.height = '';
  if (menu.parentNode !== dock) dock.appendChild(menu); scrim.style.display = 'none'; if (toastEl.querySelector('[data-tx]') &&
  toastEl.style.display === 'flex') toastOff();  /* 材料盒的說明只在盒子開著時有用：關盒子就收掉，不擋手指 */ setBall(false); syncViews();
  if (had && foc) focusBack(ball);  /* 焦點在選單裡（鍵盤、VoiceOver）：還給工具盒 */
  if (f && !silent) f(); }
/* 焦點還回去：那個鍵還看得到就給它，不然給工具盒，再不然給「復原」 */
function focusBack(el) { const ok = e => e && e.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' &&
  !e.closest('[inert]') && !e.disabled;
  /* 畫布上的數字每一格都重畫：原本那個鍵不在了，就找同一個（同一個 data-f／data-qc／data-qa） */
  if (el && !el.isConnected) { const a = ['data-f', 'data-qc', 'data-qa', 'data-seg', 'data-k'].find(k => el.hasAttribute(k));
    el = a ? app.querySelector(`[${a}="${CSS.escape(el.getAttribute(a))}"]`) : el.id ? document.getElementById(el.id) : null; }
  const t = [el, ball, vUndo].find(ok); if (t) t.focus({ preventScroll: true }); }
/* 這一下接著來的 click（400ms 內）吃掉：收選單、放開手指後長出來的東西，不能被同一下點到。兩頁共用 */
function swallowClick() { const f = e => { e.stopPropagation(); e.preventDefault(); off(); }, off = () => { clearTimeout(t);
  removeEventListener('click', f, true); }, t = setTimeout(off, 400);
  addEventListener('click', f, true); }
/* 用按下去就收：點工具盒打開時版面會動，不能讓同一下的 click 落到這層又把選單收掉。
   同一下的 click 也不能穿過去按到底下的黃色數字、「開始畫牆」 */
scrim.addEventListener('pointerdown', e => { e.preventDefault(); swallowClick(); dismissMenu(); });

/* ---------- 抽屜 ---------- */
let sheetClose = null;
/* 抽屜：打開時焦點移到標題（VoiceOver 從這裡開始念），後面的工具列、畫布上的鍵都不能按（inert）；關掉後焦點還給打開它的那個鍵 */
let sheetOpener = null, kpKey = null;
function openSheet(title, body, onClose) {
  const was = sheet.style.display === 'flex', ae = document.activeElement;
  closeMenu(); if (!was) sheetOpener = ae && ae !== document.body && app.contains(ae) && !sheet.contains(ae) ? ae : null;
  kpKey = null; sheet.className = ''; sheet.innerHTML = `<div class="sh"><h2 id="sheetT" tabindex="-1">${esc(
    title)}</h2><button type="button" aria-label="關閉" data-x>${ic('close')}</button></div><div class="sb">${body}</div>`;
  sheet.setAttribute('aria-labelledby', 'sheetT');
  sheet.style.display = 'flex'; syncBall(); hint.style.display = 'none'; sheetClose = onClose || null; syncViews(); syncInert();
  if (!was || LS()) toastEl.style.display = 'none';  /* 上一步的復原鍵不可蓋住新開的編輯器。 */
  $('#sheetT').focus({ preventScroll: true });
}
function closeSheet(silent, keepCommands = false) { const op = sheetOpener; sheetOpener = null; kpKey = null; sheet.style.display = 'none';
  sheet.onclick = null; if (orientTmp) { orientTmp = null; relayout(); } syncBall(); syncViews(); syncInert();
  if (sheet.contains(document.activeElement) || document.activeElement === document.body || !document.activeElement) focusBack(op);
  const f = sheetClose; sheetClose = null; if (f && !silent) f(); syncBall(); if (!keepCommands) autoMenu(); }
/* 抽屜或畫牆鍵盤開著：工具列不能按（Tab 不會走到被蓋住的鍵）；抽屜開著時畫布上的鍵也不能按 */
function syncInert() { const sh = sheet.style.display === 'flex', pd = app.classList.contains('pl-pad'), ev = app.classList.contains('pg-elev');
  dock.inert = sh || pd || ev; for (const e of [ov, pov, pcv, klist]) e.inert = sh || ev; { const r = document.getElementById('elv'); if (r) r.inert = sh; } const head = document.getElementById('section-head');
    if (head) head.inert = sh || pd; padEl.inert = sh && pd; }
sheet.addEventListener('click', e => { if (e.target.closest('[data-x]')) closeSheet(); });

/* GZ-MOBILE:END shared-controls */
