/* GZ-MOBILE:START plan-controls — 平面工具列與選單 */
/* ---------- 工具列、選單 ---------- */
/* 工具列右邊那三格：跟著選到的東西變 */
function pkeyList() { const s = psel, r = s && proom(s.rid), K = [], add = (qa, icon, text, cls, dis, lab) => K.push([qa, icon, text,
  cls || '', !!dis || !!pstart, lab || '']);
  if (s && s.k === 'section') { const c = scSelected(); if (c) { add('scview', 'room', '看剖面', 'go'); add('scflip', 'swap', '換邊看');
    add('scdepth', 'dimW', '深度'); add('scaxis', 'rot', c.axis === 'h' ? '改直切' : '改橫切'); add('scdel', 'trash', '刪除', 'dan'); return K; } }
  if (ptrace) { add('traceclose', 'check', '圍起來', 'go'); add('tracestop', 'close', '先停');
    add('fit', 'fit', '看全部', '', !plan.outlineDraft && !plan.rooms.length); return K; }
  if (r && r.measure && pMeasurePending(r)) { add('measure', 'dimW', r.measure.review ? '核對尺寸' : '填尺寸', 'go'); add('name', 'name', '名稱');
    add('del', 'trash', '刪除', 'dan'); return K; }
  if (s && s.k === 'note') { add('ntext', 'text', '改字', '', false, '改這個備註的字'); add('del', 'trash', '刪除', 'dan', false, '刪除這個備註'); return K; }
  if (!r) { add('draw', 'pen', '畫牆', 'go'); add('rect', 'rect', '長方形', '', false, '畫一間長方形房間');
    add('fit', 'fit', '看全部', '', !plan.rooms.length, '看全部：整張平面圖'); return K; }
  if (s.k === 'room') { if (scEligible(r)) add('scnew', 'cut', '剖面線', 'go'); add('name', 'name', '名稱'); add('thick', 'thick', '牆厚');
    add('del', 'trash', '刪除', 'dan', false, '刪除這間'); }
  else if (s.k === 'wall') { const g = wGeo(r, s.i), no = !g.t || g.L < 300; add('door', 'door', '門', '', no, '在這面牆放門');
    add('win', 'win', '窗', '', no, '在這面牆放窗'); add('thick', 'thick', '牆厚'); }
  else if (s.k === 'corner') {
    if (!r.closed && (s.i === 0 || s.i === r.pts.length - 1)) add('cont', 'cont', '接著畫', 'go');
    else add('twolen', 'twolen', '兩面牆長', 'go');
    add('delpt', 'uncorner', '拿掉轉角', 'dan', r.closed ? r.pts.length <= 3 : r.pts.length <= 2, '拿掉這個轉角（兩面牆接成一面）'); }
  else if (s.k === 'op') { const op = r.ops.find(o => o.id === s.oid);
    if (op && op.k === 'd') { if (op.dt !== 'open') add('out', 'flip', '開向', '', false, op.dt === 'slide' ? '開向：門片在牆的哪一側，點一下改到另一側' :
      op.out ? '開向：往外開，點一下改往內' : '開向：往內開，點一下改往外');
      if (!op.dt) add('hinge', 'hinge', '鉸鍊'); else if (op.dt === 'slide') add('hinge', 'hinge', '收哪邊', '', false, '拉門往哪一邊收，點一下改到另一邊');
        else add('kind', 'kind', '種類', '', false, '門的種類：' + pdtName(op));
      if (op.dt === 'open') add('width', 'dimW', '寬度'); }
    else add('width', 'dimW', '寬度'); add('del', 'trash', '刪除', 'dan', false, '刪除這個' + (op ? pnmOp(op) : '門')); }
  return K; }
function psync() { vUndo.disabled = ptrace ? pOutlinePoints().length < 2 : !pU.length; vRedo.disabled = ptrace ? !ptrace.redo.length : !pR.length;
  app.classList.toggle('sc-placing', scPlacing != null);
  syncMenuClear();
  const K = pkeyList(), sig = JSON.stringify(K); if (sig === pksig) return;
  /* 固定三格，保留主動作與刪除。中間鍵展開這次選取能編輯的欄位。 */
  if (K.length > 3 && (psel.k === 'room' || psel.k === 'section')) {
    const room = psel.k === 'room';
    K.splice(1, K.length - 2, ['pedit', room ? 'thick' : 'dimW', room ? '名稱牆厚' : '方向深度', '', !!pstart]);
  }
  pksig = sig; pkeys.style.setProperty('--n', Math.max(1, K.length));
  const fk = pkeys.contains(document.activeElement) ? document.activeElement : null;  /* 鍵變成另一組：焦點留在同一個鍵，不在了就回工具盒 */
  pkeys.innerHTML = K.map(k => `<button type="button" data-qa="${k[0]}" class="${k[3]}"${k[4] ? ' disabled' : ''}${k[5] ? ` aria-label="${
    k[5]}"` : ''}>${ic(k[1])}<span>${k[2]}</span></button>`).join('');
  if (fk) focusBack(fk); }
pkeys.addEventListener('click', e => { const b = e.target.closest('[data-qa]'); if (b && !b.disabled) { hint.style.display = 'none';
  closeMenu(); if (b.dataset.qa === 'pedit') pEditOptions(); else pAct(b.dataset.qa); } });
function pEditOptions() {
  const keys = pkeyList().slice(1, -1);
  openSheet(psel.k === 'room' ? '編輯房間' : '編輯剖面線', `<div class="opts">${keys.map(([action, icon, label]) =>
    `<button type="button" class="btn opt" data-edit="${action}">${ic(icon)}${label}</button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-edit]'); if (!b) return; closeSheet(true); pAct(b.dataset.edit); };
}
function pMenuContent(s, r) {
  const acts = []; let html = '';
  const add = (icon, text, a, cls, dis, explain) => { acts.push(a); const t = text.split('|'); html += `<button type="button" class="${cls || ''}${
    t.length > 1 ? ' l2' : ''}" data-qm="${acts.length - 1}"${dis ? explain ? ' aria-disabled="true"' : ' disabled' : ''}>${ic(icon)}<span>${
    t.map(esc).join('<br>')}</span></button>`; };
  if (s && s.k === 'section') { const c = scSelected(); if (c) { add('room', '看剖面', 'scview', 'pri'); add('rot', c.axis === 'h' ? '改直切' :
    '改橫切', 'scaxis'); add('swap', '換邊看', 'scflip'); add('dimW', '深度', 'scdepth'); add('trash', '刪除', 'scdel', 'dan'); } }
  else if (r && r.measure && pMeasurePending(r)) { add('dimW', r.measure.review ? '核對尺寸' : '接著|填尺寸', 'measure', 'pri');
    add('name', '名稱', 'name'); add('fit', '看這間', 'fitroom'); add('pen', '畫下一間', 'draw'); add('dimW', '用數字畫', 'numeric');
    add('save', '存檔', 'save'); add('trash', '刪除', 'del', 'dan'); }
  else if (s && s.k === 'note') { add('text', '改字', 'ntext'); add('trash', '刪除', 'del', 'dan'); }
  /* 有圍好的房間：第一格（主要的）是「傳出去」，畫牆還在工具列上 */
  else if (!r) { const room = plan.rooms.some(x => x.closed && !pisW(x)); if (room) add('share', '傳出去', 'share', 'pri');
    else add('pen', '畫牆', 'draw', 'pri');
    add('rect', '長方形', 'rect'); add('dimW', '用數字畫', 'numeric'); add('thick', `新牆厚|${plan.T}`, 'thick'); add('save', '存檔', 'save');
    if (plan.rooms.length && !room) add('share', '傳出去', 'share'); if (plan.rooms.length) add('note', '備註', 'note');
      if (room) add('part', '隔間牆', 'part');
    add('cut', '剖面線', 'scnew', '', !plan.rooms.some(scEligible), true);
    if (app.classList.contains('uN') || app.classList.contains('lsU')) add('fit', '看全部', 'fit', '',
      !plan.rooms.length);  /* 超窄：工具列只留第一個鍵；橫放很矮：第三格收進來 */
    add(LS() ? 'phoneL' : 'phoneP', '畫面方向', 'orient');
    /* 完整版：跟剖面同一格（版本從標題讀，發布時標題是「… v2.1.0」） */
    const ver = (document.title.match(/v(\d+(?:\.\d+)+)/) || [])[1]; html += `<a class="mfull" href="../?classic=1">完整版${ver ?
      `<small class="release-version">v${ver}</small>` : ''}</a>`; }
  else if (s.k === 'room') { if (scEligible(r)) add('cut', '剖面線', 'scnew', 'pri'); add('name', '名稱', 'name'); add('thick', '牆厚', 'thick');
    if (r.closed) add('sumx', r.ex ? '算進合計' : '不算合計', 'ex'); if (r.closed && r.pts.length === 4) add('diag', '對角線', 'diag');
    add('fit', '看這間', 'fitroom'); add('fit', '看全部', 'fit'); if (!r.closed) add('cont', '接著畫', 'cont');
    add('pen', '畫牆', 'draw'); add('rect', '長方形', 'rect'); add('dimW', '用數字畫', 'numeric'); add('trash', '刪除', 'del', 'dan'); }  /* 選著房間也可以直接畫下一間 */
  else if (s.k === 'wall' && pisW(r)) { const g = wGeo(r, s.i), no = !g.t || g.L < 300; add('door', '門', 'door', '', no);
    add('win', '窗', 'win', '', no); add('thick', '牆厚', 'thick'); add('side', '線在哪', 'side'); add('dimW', '長度', 'len');
    add('trash', '刪除', 'del', 'dan'); }
  else if (s.k === 'wall') { const g = wGeo(r, s.i), no = !g.t || g.L < 300; add('door', '門', 'door', '', no);
    add('win', '窗', 'win', '', no); add('dimW', '長度', 'len'); add('thick', '牆厚', 'thick'); add('addpt', '這裡加角', 'addpt', '', wGeo(r,
    s.i).L < 20); add('room', '這間', 'room'); }
  else if (s.k === 'corner') { const end = !r.closed && (s.i === 0 || s.i === r.pts.length - 1); add('uncorner', '拿掉轉角', 'delpt', 'dan',
    r.closed ? r.pts.length <= 3 : r.pts.length <= 2); if (!end) add('twolen', '兩面牆長', 'twolen'); if (end) add('cont', '接著畫', 'cont');
    if (pisW(r)) { add('side', '線在哪', 'side'); add('trash', '刪除', 'del', 'dan'); } else add('room', '這間', 'room'); }
  else { const op = r.ops.find(o => o.id === s.oid); add('dimW', '寬度', 'width');
    if (op && op.k === 'd') { add('kind', '種類', 'kind'); if (op.dt !== 'open') add('flip', '開向', 'out'); if (!op.dt) add('hinge', '鉸鍊',
      'hinge'); else if (op.dt === 'slide') add('hinge', '收哪邊', 'hinge'); }
    add('hgt', '高度', 'hgt'); add('trash', '刪除', 'del', 'dan'); }
  return { html, acts };
}
function openPlanMenu() { if (ptrace) { pOutlineStop(true); prender(); psync(); } if (sheet.style.display === 'flex' ||
  app.classList.contains('pl-pad')) return; const s = psel, r = s && proom(s.rid);
  const { html, acts } = pMenuContent(s, r);
  menu.innerHTML = html;
  menu.onclick = e => { const b = e.target.closest('[data-qm]'); if (b && !b.disabled) { closeMenu(); pAct(acts[+b.dataset.qm]); } };
  showPanel(); }
/* 右邊那一條太矮（橫放、高度不到 332），或直放太窄（不到 340，例如 320 寬）：切頁鍵收起來，改放在工具盒選單的第一格 */
/* 直放太窄（工具盒在工具列裡時六顆 42 寬的鍵放不下，不到 358 寬，例如 320）也一樣；超窄（不到 300，Safari 字放大）鍵只留圖示 */
function railFit() { const h = app.clientHeight, w = app.clientWidth, docked = !ballPos, u = !lsOn && w < 300;
  const n = docked && lsOn && h < 332, t = lsOn && docked && !n && h < 353;
  /* 超窄到六欄放不下 40 寬的鍵（不到 254，Safari 字放到 175%）：畫牆的鍵盤改五欄，方向鍵排到下面 */
  const uP = !lsOn && w < 254, pe = document.getElementById('ppad'); pe.classList.toggle('pl-n', u); if (uP !== pe.classList.contains(
    'pl-n5')) { pe.classList.toggle('pl-n5', uP); if (app.classList.contains('pl-pad')) padRows(); }
  app.classList.toggle('lsN', n); app.classList.toggle('lsT', t); app.classList.toggle('uN', u); app.classList.toggle('lsU', n && h < 300);
  app.classList.toggle('pgN', n || u || !lsOn && docked && w < 358);
  app.classList.toggle('nar', !lsOn && docked && w < 388); app.classList.toggle('shortH', h <= 640); }
/* 換圖鍵收起來時放在選單裡的兩格：另一頁（剖面／平面）、立面圖 */
const PAGE_ITEM = () => `<button type="button" data-qa="page">${ic(page === 'plan' ? 'room' : 'plan')}<span>${page === 'plan' ? '剖面圖' : '平面圖'}</span></button><button type="button" data-qa="elev">${ic('elev')}<span>立面圖</span></button>`;
menu.addEventListener('click', e => { if (e.target.closest('[data-qa="page"]')) { e.stopPropagation(); closeMenu(true); switchPage(page === 'plan' ? 'sec' : 'plan'); } else if (e.target.closest('[data-qa="elev"]')) { e.stopPropagation(); closeMenu(true); elOpen(); } }, true);
function pKey(e) { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.isComposing || e.keyCode ===
  229) return;  /* 輸入法還在選字：Enter 不算 */ const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape') { if (scPlacing != null) { scPlacing = null; hideBar(); psync(); return; } if (sheet.style.display ===
    'flex') closeSheet(); else if (menuOpen()) dismissMenu(); else if (pstart) { pstart = null; pstartR = null; hideBar();
    } else if (pnotePick) pnoteOff(); else if (ptrace) pOutlineStop(false); else if (ppad) padDone(); else if (psel) { psel = null;
    prender(); psync(); } return; }
  if (mod && (k === 'y' || k === 'z' && e.shiftKey)) { e.preventDefault(); return pRedo(); } if (mod && k === 'z') { e.preventDefault();
    return pUndo(); }
  if (!ppad || mod || sheet.style.display === 'flex') return;
  if (ppad.mode === 'measure') { const q = /^\d$/.test(k) ? k : { backspace: 'bk', enter: 'next' }[k]; if (q) { e.preventDefault();
    pMeasureKey(q); } return; }
  const map = { arrowup: 'u', arrowdown: 'd', arrowleft: 'l', arrowright: 'r', backspace: 'bk', enter: 'close' }, q = /^\d$/.test(k) ? k : map[k];
  if (q) { e.preventDefault(); if (ppad && /^[udlr]$/.test(q)) ppad.dirT = 0; padKey(q); } }  /* 實體鍵盤沒有手指連點的問題：方向鍵不用等 350ms */

/* GZ-MOBILE:END plan-controls */
