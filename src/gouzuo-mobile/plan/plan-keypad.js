/* GZ-MOBILE:START plan-keypad — 數字畫牆與圍合 */
/* ---------- 畫牆鍵盤 ---------- */
const PDIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0], ur: [S2, -S2], ul: [-S2, -S2], dr: [S2, S2], dl: [-S2, S2] };
const PANG = { u: 0, ur: 45, r: 90, dr: 135, d: 180, dl: 225, l: 270, ul: 315 }, PNM = { u: '上', d: '下', l: '左', r: '右', ur: '右上', ul:
  '左上', dr: '右下', dl: '左下' };
function padHTML(part) { const k = (q, html, cls, lab, x) => `<button type="button" class="${cls}" data-qk="${q}"${lab ? ` aria-label="${
  lab}"` : ''}${x || ''}>${html}</button>`;
  const d = n => k(n, n, 'pl-dg'), a = q => k(q, `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${
    PANG[q]}deg)">${IC.arr}</svg>`, 'pl-ar', '往' + PNM[q]);
  return `<div class="pl-ro" tabindex="-1"><div><b id="padT"></b><span></span></div><output></output></div>` + d(7) + d(8) + d(9) + a(
    'ul') + a('u') + a('ur') + d(4) + d(5) + d(6) + a('l') + (part ? k('close', '畫好了', 'pl-cl', '隔間牆畫好了：收起鍵盤') : k('close', '圍起來',
    'pl-cl', '圍起來：接回起點')) + a('r')
    + d(1) + d(2) + d(3) + a('dl') + a('d') + a('dr') + k('bk', ic('back'), 'pl-bk', '刪一位') + d(0) + k('back', ic('undo') +
      '<span>退一面</span>', 'pl-tb')
    + k('sk', '斜<small>偏出去</small>', 'pl-sk', '斜的牆：先打直走多長、點方向，再打偏多少、點方向', ' aria-pressed="false"') + k('done', '先停', 'pl-dn', part ?
      '先停：收起鍵盤' : '先停：收起鍵盤，這間還沒圍起來'); }
function padRows() { if (ppad && ppad.mode === 'measure') { padEl.style.gridTemplateRows = LS() ?
  '52px 36px repeat(4,minmax(38px,52px))' : app.classList.contains('pl-gapc') ? '52px' : `52px 36px repeat(4,${app.clientHeight < 700 ?
  44 : 46}px)`; app.style.setProperty('--padh', padEl.offsetHeight + 'px'); return; } padEl.style.gridTemplateRows = LS() ? '' :
  app.classList.contains('pl-gapc') ? '46px' : padEl.classList.contains('pl-n5') ? '46px repeat(6,40px)' : `46px repeat(4,${
  app.clientHeight < 700 ? 44 : 46}px)`; if (ppad) app.style.setProperty('--padh', padEl.offsetHeight + 'px'); }
function openPad(start, kind, head) { if (ptrace) pOutlineStop(true); padEl.classList.remove('pl-measure'); closeMenu(true);
  ppadDown = null; const dr = pdraw != null && proom(pdraw); ppad = { v: '', head: !!head, start: start || null, base: pU.length, sk:
  null, dirT: 0, kind: kind || (pisW(dr) ? 'wall' : null) }; padEl.innerHTML = padHTML(ppad.kind === 'wall'); app.classList.add('pl-pad'); padRows();
  const ae = document.activeElement; padOpener = ae && ae !== document.body && app.contains(ae) && !padEl.contains(ae) ? ae : null;
  syncBall(); hint.style.display = 'none'; toastOff(); pPadDraw(); prender(); psync(); syncInert(); padEl.querySelector('.pl-ro').focus({
    preventScroll: true }); }
let padOpener = null;
function closePad() { padEl.classList.remove('pl-measure'); if (ppad && ppad.mode === 'measure' && bar.style.display === 'flex') hideBar(
  ); app.classList.remove('pl-gapc'); if (pgap) { pgap = null; if (bar.style.display === 'flex') bar.style.display = 'none'; syncBall();
  } if (!ppad) return; ppad = null; const fin = padEl.contains(document.activeElement); app.classList.remove('pl-pad'); padEl.innerHTML = '';
  syncBall(); syncInert(); const op = padOpener; padOpener = null; if (fin || document.activeElement === document.body) focusBack(op); pask(true); }
function padInfo() { let r = pdraw != null ? proom(pdraw) : null; if (r && ppad && ppad.head) { r = JSON.parse(JSON.stringify(r));
  pRev(r); } const n = r ? nW(r) : 0; return { r, n, ph: n >= 2 ? Math.round(wGeo(r, n - 2).L) : 0 }; }
/* 從原起點接續：鍵盤使用反向複本，提交時轉回原點列；單純開啟或先停不改房間。 */
function padStore(r) { const R = r && proom(r.id); if (!R || R === r) return r; if (ppad && ppad.head) pRev(r); pputR(R, r); return R; }
/* 沿用長度只適用一般畫牆；斜牆兩步都要輸入，已打的 0 也不能改用沿用值。 */
function padLength() { return !ppad ? 0 : ppad.v ? +ppad.v : ppad.sk ? 0 : padInfo().ph; }
function padPreview() { const pen = ppad && ppen(), L = padLength(); if (!pen || !(L > 0)) return [];
  const { r, n } = padInfo(), last = n ? wGeo(r, n - 1) : null;
  return ['u', 'd', 'l', 'r'].filter(q => !last || Math.abs(PDIR[q][0] * last.ux + PDIR[q][1] * last.uy) < 0.9999)
    .map(q => ({ q, points: [pen.slice(), [pen[0] + L * PDIR[q][0], pen[1] + L * PDIR[q][1]]] })); }
/* info：說明（黑字）；沒有 info 的 msg 是不行的原因（紅字） */
function pPadDraw(msg, info) { if (!ppad) return; if (ppad.mode === 'measure') return pMeasureDraw(msg, info); const {
  n, ph } = padInfo(), ro = padEl.querySelector('.pl-ro'), sp = ro.querySelector('span'), sk = ppad.sk;
  const part = ppad.kind === 'wall', wn = part ? `隔間牆第 ${n + 1} 段` : `第 ${n + 1} 面牆`, first = !n && !ppad.v && !(sk && sk.L) && !msg;
  ro.querySelector('b').textContent = sk ? sk.L ? `${wn}：往${PNM[sk.q]} ${fmt(sk.L)}，再偏` : `${wn}（斜的）` : wn;
  sp.textContent = msg || (first ? '① 打長度　② 點方向' : sk ? sk.L ? '往哪邊偏多少？打數字，點方向' : '先打直走多長，點方向' : ph && !part ? `不打數字＝跟第 ${n - 1} 面一樣` :
    part ? '打長度（量的是牆中心），點方向' : '打室內淨尺寸，點方向'); sp.classList.toggle('pl-bad', !!msg && !info); sp.classList.toggle('pl-steps', first);
  ro.querySelector('output').innerHTML = ppad.v ? `${fmt(+ppad.v)}<small>mm</small>` : `<i>${fmt(sk ? 0 : ph)}</i><small>mm</small>`;
  const ready = padLength() > 0; for (const key of padEl.querySelectorAll('.pl-ar')) key.classList.toggle('pl-wait', !ready);
  const kb = padEl.querySelector('[data-qk="sk"]'); if (kb) kb.setAttribute('aria-pressed', String(!!sk)); pask(true); }
function shake(msg) { const ro = padEl.querySelector('.pl-ro'); pPadDraw(msg); ro.classList.remove('pl-shake'); void ro.offsetWidth;
  ro.classList.add('pl-shake'); }
/* 只有「手指按下去就在這顆鍵上」才算：點空白處開始畫的那一下，放開後鍵盤才滑上來，瀏覽器補發的 click 會落在鍵上 */
padEl.addEventListener('pointerdown', e => { ppadDown = e.target.closest('[data-qk]'); });
padEl.addEventListener('click', e => { const b = e.target.closest('[data-qk]'), d = ppadDown; ppadDown = null; if (!b || !ppad || e.detail !== 0 && b !== d) return; padKey(b.dataset.qk); });
/* 畫牆、逐面量測共用輸入規則。空字串是刪完，null 表示這顆鍵要交給各自的動作。 */
function padDigits(value, q) {
  if (q === 'bk') return value.slice(0, -1);
  if (/^\d$/.test(q)) return value.length < 5 ? String(+(value + q)) : value;
  return null;
}
function padKey(q) { if (!ppad) return; if (ppad.mode === 'measure') return pMeasureKey(q);
  /* 條開著時按「圍起來」：不自己決定怎麼圍（會把打的數字改掉），條留著，要人先選條上的 */
  if (pgap && q === 'close' && ppad.kind !== 'wall') { const o = [...bar.querySelectorAll('button')].map(x => x.textContent.trim(
    )).filter(t => t && t !== '取消');
    shake(pgap.redo ? '先點要重打的那面牆，或按「取消」' : `先選上面的：${o.join('／')}`); const sp = padEl.querySelector('.pl-ro span');
    if (sp && sp.scrollWidth > sp.clientWidth + 1) pPadDraw(pgap.redo ? '先點要重打的那面牆' : '先在上面選一個');  /* 寫不下（窄的手機）就寫短的 */
    return; }
  if (pgap) pgapOff(q !== 'back');  /* 條開著時按鍵盤：條收起來，照常打（疊到第一面的那一面先拿掉） */
  if (ppad.sk && (q === 'back' || q === 'close')) { ppad.sk = null; ppad.v = ''; if (q === 'back') return pPadDraw(); }
  const v = padDigits(ppad.v, q);
  if (v != null) ppad.v = v;
  else if (q === 'back') return padBack();
  else if (q === 'done') return padDone();
  else if (q === 'close') return ppad.kind === 'wall' ? padDone() : padClose();
  else if (q === 'sk') { ppad.sk = ppad.sk ? null : {}; ppad.v = ''; }
  else if (PDIR[q]) return padDir(q);
  pPadDraw(); }
/* 退一面：這次打開鍵盤後畫的牆用復原退；還沒畫就拿掉這間（接著畫的那間）最後一面；新的一間還沒畫牆就只提醒，不動到之前做的事 */
function padBack() { if (pU.length > ppad.base) return pUndo();
  const { r, n } = padInfo(); if (!r || !n) return shake('還沒畫牆');
  ppush(); r.pts.pop(); r.t.pop(); pfixOps(r); padStore(r); ppad.base = pU.length;
  if (r.pts.length < 2) { const q = r.pts[0]; plan.rooms = plan.rooms.filter(x => x.id !== r.id); pdraw = null; ppad.start = q.slice();
    ppad.head = false; }
  ppad.v = ''; pPadDraw(); prender(); psave(); psync(); toast('退了一面。'); }
/* 方向鍵：數字窗空的＝跟前前一面一樣長（轉彎用）；空的又跟上一面同方向不算（連按兩下）；跟上一下方向鍵不到 350ms 也不算 */
function padDir(q) { const now = Date.now(); if (now - ppad.dirT < 350) return;
  if (ppad.sk) return padSkew(q, now);
  const { r, n, ph } = padInfo(), dv = PDIR[q], last = n ? wGeo(r, n - 1) : null, dot = last ? dv[0] * last.ux + dv[1] * last.uy : 0;
  if (!ppad.v && last && dot > 0.9999) return shake('同一個方向要先打長度');
  const L = ppad.v ? +ppad.v : ph; if (!L) return shake('先打長度');
  if (last && dot < -0.9999) return shake('方向跟上一面相反');
  const P = ppen(); if (padWall([rr(P[0] + L * dv[0]), rr(P[1] + L * dv[1])], dv, L) && ppad) ppad.dirT = now; }
/* 斜：先打直走多長、點上下左右，再打往旁邊偏多少、點跟它垂直的方向；畫一面斜的牆（長度是斜邊） */
function padSkew(q, now) { const sk = ppad.sk, dv = PDIR[q];
  if (q.length > 1) return shake('斜的牆要點上下左右');
  if (!sk.L) { if (!ppad.v) return shake('先打直走多長'); const { r, n } = padInfo(), last = n ? wGeo(r, n - 1) : null;
    if (last && dv[0] * last.ux + dv[1] * last.uy < -0.9999) return shake('方向跟上一面相反');
    ppad.sk = { L: +ppad.v, q }; ppad.v = ''; ppad.dirT = now; return pPadDraw(); }
  const d0 = PDIR[sk.q]; if (Math.abs(dv[0] * d0[0] + dv[1] * d0[1]) > 0.01) return shake(`要點跟「${PNM[sk.q]}」垂直的方向`);
  if (!ppad.v) return shake('先打偏多少');
  const O = +ppad.v, P = ppen(), np = [rr(P[0] + sk.L * d0[0] + O * dv[0]), rr(P[1] + sk.L * d0[1] + O * dv[1])], L = Math.hypot(sk.L, O);
  if (padWall(np, [(np[0] - P[0]) / L, (np[1] - P[1]) / L], L)) { if (ppad) { ppad.sk = null; ppad.dirT = now; pPadDraw(); } } }
/* 畫一面牆到 np（dv：方向，L：長度）。畫好回傳 true。
   第三面以後落在起點 5mm 以內：接起來（最後那個角移到起點，不多一面短牆）；
   應該落在起點卻差一點（落在第一面牆那條線上、起點在這面牆那條線上、或折回去碰到第一面）：畫上去，跳條說差多少 */
function padWall(np, dv, L) { const { r, n } = padInfo(), last = n ? wGeo(r, n - 1) : null, same = !!last && dv[0] * last.ux + dv[1] *
  last.uy > 0.9999, P = ppen();
  if (r && n >= 2 && !pisW(r)) { const P0 = r.pts[0], gap = Math.hypot(np[0] - P0[0], np[1] - P0[1]);
    if (gap <= Math.min(5, 0.1 * L)) { const c = pcopy(r); if (same) c.pts[c.pts.length - 1] = np; else { c.pts.push(np); c.t.push(plan.T); }
      pcloseB(c); const bad = padBad(c); if (bad) { padNo(bad, '圍'); return false; }
      ppush(); ppad.v = ''; pputR(r, c); pfinish(padStore(r), gap >= 0.5 ? `差 ${Math.round(gap)} mm，已接起來 · ${proomPing(r)} 坪` : null); return true; }
    if (pshouldLand(r, P, np, L)) { ppush(); ppad.v = ''; if (same) r.pts[r.pts.length - 1] = np; else { r.pts.push(np); r.t.push(plan.T); }
      const R = padStore(r); psave(); pgapShow(ppad && ppad.head ? padInfo().r : R, 'B'); return true; } }
  if (r) { const pts = r.pts.slice(); if (same) pts[pts.length - 1] = np; else pts.push(np);
    const bad = padBad({ pts, closed: false }); if (bad) { padNo(bad, '畫'); return false; } }
  ppush(); ppad.v = '';
  let R = r; if (!R) { R = { id: plan.nextId++, name: '', pts: [P.slice()], t: [], closed: false, ops: [] };
    if (ppad.kind === 'wall') Object.assign(R, { kind: 'wall', side: 'c' }); plan.rooms.push(R); pdraw = R.id; ppad.start = null; }
  if (same) R.pts[R.pts.length - 1] = np; else { R.pts.push(np); R.t.push(plan.T); }
  padStore(R); pPadDraw(); prender(); psave(); psync(); pfollow(true); return true; }
function padClose() { const { r, n } = padInfo(); if (n < 2) return shake('至少要兩面牆');
  let c, msg = null;
  if (n === 2) { c = pcopy(r); const [p0, p1, p2] = c.pts; c.pts.push([rr(p0[0] + p2[0] - p1[0]), rr(p0[1] + p2[1] - p1[1])]);
    c.t.push(plan.T, plan.T); c.closed = true; }
  else { const P = r.pts, k = P.length - 1, Lk = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]), g0 = Math.hypot(P[k][0] -
    P[0][0], P[k][1] - P[0][1]);
    /* 最後打的那面已經落在起點旁邊：不多畫一面短牆，照「最後一面該落在起點」處理 */
    if (n >= 3 && g0 <= Math.min(5, 0.1 * Lk)) { c = pcloseB(pcopy(r)); const bad = padBad(c); if (bad) return padNo(bad, '圍'); ppush();
      pputR(r, c); return pfinish(padStore(r), g0 >= 0.5 ? `差 ${Math.round(g0)} mm，已接起來 · ${proomPing(r)} 坪` : null); }
    if (n >= 3 && pshouldLand(r, P[k - 1], P[k], Lk)) return pgapShow(r, 'B');
    let gi = pgapCalc(r, 'A');
    if (gi && gi.d > 5) { if (pallAx(r)) return pgapShow(r, 'A'); gi = null; }  /* 有斜的牆（打的、45 度的）：最後一面本來就可能是斜的，直接圍 */
    const sq = gi && pgapSq(r, 'A', gi);
    if (sq) c = sq.c;
    else { c = pcopy(r); if (gi) { const k = c.pts.length - 1; c.pts[k] = [rr(c.pts[k][0] - gi.g[0]), rr(c.pts[k][1] - gi.g[1])];
      } c.t.push(plan.T); c.closed = true; pmergeClose(c); pfixOps(c); }
    if (gi) msg = `差 ${gi.d} mm，已接起來`; }
  const bad = padBad(c); if (bad) return padNo(bad, '圍');
  ppush(); pputR(r, c); pfinish(padStore(r), msg && `${msg} · ${proomPing(r)} 坪`); }
/* 鍵盤畫的這一面（t：畫上去以後的樣子）跟同一間前面的牆交叉、折回去疊在一起，或圍起來沒有面積 → 回傳原因；沒做任何改變，復原、重做都不動 */
function padBad(t) { const m = t.pts.length; if (pcross(t, t.closed ? 0 : m - 1)) return '牆會交叉';
  if (t.closed && pdegen(t)) return '圍起來沒有面積'; return null; }
/* 沒有面積：面積不到 1000 mm²，或最窄的地方不到 10 mm（兩種畫法、長方形都用這一條） */
function pminW(P) { const S = P.map(q => q.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] -
  o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const p of S) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <=
    0) up.pop(); up.push(p); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1)); if (H.length < 3) return 0; let w = Infinity;
  for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!L) continue; let m = 0; for (const q of H) m = Math.max(m, Math.abs(cr(a, b, q)) / L); w = Math.min(w, m); }
  return w; }
const pdegen = t => Math.abs(pA(t)) < 1000 || pminW(t.pts) < 10;
function padNo(why, verb) { ppad.v = ''; shake(why + '，再打一次'); toast(`這樣${why}，沒有${verb}。`); }
const pcopy = r => ({ id: r.id, name: r.name, closed: r.closed, pts: r.pts.map(q => q.slice()), t: r.t.slice(), ops: r.ops.map(o => Object.assign({}, o)) });
function pputR(r, c) { r.pts = c.pts; r.t = c.t; r.ops = c.ops; r.closed = c.closed; }
/* 圍起來時：最後一面跟前一面同方向就併成一面；最後一面跟第一面同方向（從牆的中間開始畫）也併成一面，拿掉 pts[0] */
function pmergeClose(c) { const col = (a, b) => a.L && b.L && Math.abs(a.ux * b.uy - a.uy * b.ux) < 1e-5 && a.ux * b.ux + a.uy * b.uy > 0;
  if (c.pts.length > 3) { const k = c.pts.length - 1, a = wGeo(c, k - 1), b = wGeo(c, k);
    if (col(a, b)) { const La = a.L; c.t[k - 1] = Math.max(c.t[k - 1], c.t[k]); c.pts.pop(); c.t.pop();
      for (const op of c.ops) if (op.e === k) { op.e = k - 1; op.at = rr(op.at + La); } } }
  if (c.pts.length > 3) { const k = c.pts.length - 1, a = wGeo(c, k), b = wGeo(c, 0);
    if (col(a, b)) { const La = a.L, t0 = Math.max(c.t[k], c.t[0]); c.pts.shift(); c.t = c.t.slice(1, k).concat([t0]);
      for (const op of c.ops) { if (op.e === 0) { op.e = k - 1; op.at = rr(op.at + La); } else if (op.e === k) op.e = k - 1; else op.e--; } } }
  return c; }
/* 最後打的那一面落在起點：最後那個點拿掉，最後一面直接接回起點 */
function pcloseB(c) { c.pts.pop(); c.closed = true; pmergeClose(c); pfixOps(c); return c; }
/* 應該落在起點卻差一點：差得不多（30mm 內（很短的牆：牆長的 30%），或這面牆長的 15%、最多 600），而且落在第一面那條線上、起點在這面那條線上、或碰到第一面 */
function pshouldLand(r, A, np, L) { const P0 = r.pts[0], P1 = r.pts[1], g = Math.hypot(np[0] - P0[0], np[1] - P0[1]), near = Math.min(30, 0.3 * L);
  if (g <= Math.min(5, 0.1 * L) || g > Math.max(near, Math.min(600, 0.15 * L))) return false; if (g <= near) return true;
  const w = wGeo(r, 0), on0 = Math.abs((np[0] - P0[0]) * w.uy - (np[1] - P0[1]) * w.ux) <= 1;
  const ux = (np[0] - A[0]) / (L || 1), uy = (np[1] - A[1]) / (L || 1), onN = Math.abs((P0[0] - A[0]) * uy - (P0[1] - A[1]) * ux) <= 1;
  const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), hit = o(P0, P1, A) * o(P0, P1, np) <=
    0 && o(A, np, P0) * o(A, np, P1) <= 0;
  return on0 || onN || hit; }
/* 量的尺寸對不起來差多少：A＝按「圍起來」（最後一面沒打，差不多是直的才算），B＝最後打的那面該落在起點。
   回傳 { g：差（x、y），d：mm，text：條上的字（每個方向往兩邊的牆各加起來多少）} */
function pgapCalc(r, mode) { const P = r.pts, P0 = P[0], Pk = P[P.length - 1], g = [Pk[0] - P0[0], Pk[1] - P0[1]];
  if (mode === 'A') { const M = Math.max(Math.abs(g[0]), Math.abs(g[1])), mi = Math.abs(g[0]) >= Math.abs(g[1]) ? 1 : 0, m = Math.abs(g[mi]);
    if (!M || m < 0.5 || m > M * 0.1405) return null; g[1 - mi] = 0; }
  const d = Math.round(Math.hypot(g[0], g[1])); if (!d) return null;
  const parts = []; for (const a of [0, 1]) { if (Math.abs(g[a]) < 0.5) continue; const S = [0, 0], order = []; let ax = 0, sl = 0;
    for (let i = 0; i < nW(r); i++) { const w = wGeo(r, i), cp = w.B[a] - w.A[a]; if (Math.abs(cp) < 0.5) continue;
      const k = cp > 0 ? 0 : 1; if (!order.includes(k)) order.push(k); S[k] += Math.abs(cp); if (Math.abs(a ? w.uy : w.ux) > 0.9999) ax++;
      else sl++; }
    if (order.length < 2) order.push(order[0] === 1 ? 0 : 1);
    parts.push(`${a ? '左右' : '上下'}${ax === 2 && !sl ? '兩面' : '的牆加起來'} ${fmt(S[order[0]])} / ${fmt(S[order[1]])}`); }
  return { g, d, text: `量的尺寸差 ${d} mm：${parts.join('，')}` }; }
/* 牆在房間的哪一邊（條、提示用） */
function pwallName(c, j) { const g = wGeo(c, j), xs = c.pts.map(q => q[0]), ys = c.pts.map(q => q[1]), cx = (Math.min(...xs) + Math.max(
  ...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  return Math.abs(g.ux) >= Math.abs(g.uy) ? (g.A[1] + g.B[1]) / 2 < cy ? '上面那面' : '下面那面' : (g.A[0] + g.B[0]) / 2 < cx ? '左邊那面' : '右邊那面'; }
/* 拉成方正：每面牆都是橫的或直的才可以。差的那個方向，最後打的那一面改長度（後面的角跟著移），改完圍起來 */
function pgapSq(r, mode, gi) { if (!pallAx(r)) return null; const c = pcopy(r), K = popsKeep(c), ch = [];
  for (const a of [0, 1]) { const ga = gi.g[a]; if (Math.abs(ga) < 0.05) continue; let j = -1;
    for (let i = 0; i < nW(c); i++) { const w = wGeo(c, i); if (w.L && Math.abs(a ? w.uy : w.ux) > 0.9999) j = i; }
    if (j < 0) return null; const w0 = wGeo(c, j), L0 = pLen(c, j);
    for (let k = j + 1; k < c.pts.length; k++) c.pts[k][a] = rr(c.pts[k][a] - ga);
    const w1 = wGeo(c, j); if (w1.L < 1 || w1.ux * w0.ux + w1.uy * w0.uy < 0) return null; ch.push({ j, from: L0, to: pLen(c, j) }); }
  const nm = ch.map(x => `${pwallName(c, x.j)}改成 ${fmt(x.to)}（原本打 ${fmt(x.from)}）`).join('；');
  popsPut(c, K);
  if (mode === 'B') { const k = c.pts.length - 1; if (Math.hypot(c.pts[k][0] - c.pts[0][0], c.pts[k][1] - c.pts[0][1]) > 0.5) return null;
    pcloseB(c); }
  else { c.t.push(plan.T); c.closed = true; pmergeClose(c); pfixOps(c); }
  if (padBad(c)) return null; return { c, msg: `拉成方正了：${nm}` }; }
/* 斜了多少 mm（離最近的 45 度方向） */
function pslant(g) { if (!g.L) return 0; const ang = Math.atan2(g.B[1] - g.A[1], g.B[0] - g.A[0]), q = Math.PI / 4, d = ang - Math.round(
  ang / q) * q; return Math.round(g.L * Math.abs(Math.sin(d))); }
/* 量的尺寸對不起來：條上寫差多少、兩邊各加起來多少；三個選擇：拉成方正（都是橫直的牆才有）、留斜的、重打一面 */
function pgapShow(r, mode) { const gi = pgapCalc(r, mode); if (!gi) { prender(); psync(); pPadDraw(); return; }
  pgap = { rid: r.id, mode, u: pU.length, cross: mode === 'B' && pcross(r, -1), redo: false };
  const btn = [], sq = pgapSq(r, mode, gi), col = pgapCol(r, mode); if (sq) btn.push(['拉成方正', pgapSquare, 'pri']);
  /* 差的就在最後那面的線上：接回起點只是改那面的長度，斜不了 → 不給「留斜的」；拉不成方正才給「接到起點」，而且說改了哪一面 */
  if (!col) btn.push(['留斜的', pgapSlant]); else if (!sq) btn.push(['接到起點', pgapSlant, 'pri']); btn.push(['重打一面', pgapRedo]);
  pgap.bar = [gi.text, btn]; showBar(gi.text, btn); pgapKb(pgapFit());
  pPadDraw(`量的尺寸差 ${gi.d} mm`, 1); prender(); psync(); pfitAbove([r]); }
/* 直放很矮：條被推出畫面時，鍵盤只留最上面一行，條上多「回鍵盤」 */
function pgapKb(on) { const G = pgap && pgap.bar; if (!G || on === bar.textContent.includes('回鍵盤')) return;
  showBar(G[0], on ? G[1].concat([['回鍵盤', () => pgapOff(true)]]) : G[1]); padRows(); }
function pgapFit() { app.classList.remove('pl-gapc'); padRows(); const on = !!(pgap && ppad && !LS() && bar.style.display === 'flex' &&
  bar.offsetTop < 100);
  if (on) { app.classList.add('pl-gapc'); padRows(); } return on; }
const pgapRoom = () => { const r = pgap && proom(pgap.rid); return r && !r.closed && pdraw === r.id && ppad ? r : null; };
function pgapSquare() { const r = pgapRoom(); if (!r) return pgapOff(); const draw = ppad.head ? padInfo().r : r, gi = pgapCalc(draw,
  pgap.mode), sq = gi && pgapSq(draw, pgap.mode, gi);
  if (!sq) return toast('拉不成方正，選別的。'); pgapOff(); ppush(); pputR(draw, sq.c); pfinish(padStore(draw), sq.msg); }
function pgapSlant() { const r = pgapRoom(); if (!r) return pgapOff(); const draw = ppad.head ? padInfo().r : r, c = pcopy(draw), col =
  pgapCol(draw, pgap.mode);
  if (pgap.mode === 'B') c.pts.pop(); else c.t.push(plan.T); c.closed = true; const e = pslant(wGeo(c, nW(c) - 1)), nm = col && pwallName(
    c, nW(c) - 1); pmergeClose(c); pfixOps(c);
  const bad = padBad(c); if (bad) return toast(`這樣${bad}，沒有圍。`);
  pgapOff(); ppush(); pputR(draw, c); padStore(draw);
  pfinish(r, col ? `接到起點了：${nm}改成 ${fmt(col.to)}（原本打 ${fmt(col.from)}） · ${proomPing(r)} 坪` : e ? `圍好了，最後一面斜了 ${e} mm · ${proomPing(r)} 坪` : null); }
/* 最後打的那面該落在起點，差的就在這面的線上（短了、長了）：回傳 { from：打的長度，to：接到起點的長度 }，不是就 null */
function pgapCol(r, mode) { if (mode !== 'B') return null; const P = r.pts, k = P.length - 1; if (k < 3) return null;
  const A = P[k - 1], B = P[k], P0 = P[0], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (!L) return null;
  const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, to = Math.hypot(P0[0] - A[0], P0[1] - A[1]);
  if (Math.abs((P0[0] - A[0]) * uy - (P0[1] - A[1]) * ux) > 0.5 || (P0[0] - A[0]) * ux + (P0[1] - A[1]) * uy <= 0) return null;
  return { from: L, to }; }
function pgapRedo() { const r = pgapRoom(); if (!r) return pgapOff(); pgap.redo = true; pgap.bar = null; psel = { k: 'room', rid: r.id };
  showBar('點要重打的那面牆', [['取消', () => pgapOff(true)]]); pgapFit(); pPadDraw('點要重打的那面牆', 1); prender(); psync(); pfitAbove([r]); }
/* 收起條：revert＝這面是疊到第一面的那一面，而且之後什麼都沒做 → 拿掉 */
function pgapOff(revert) { const G = pgap; if (!G) return; pgap = null; if (bar.style.display === 'flex') hideBar(); syncBall();
  if (app.classList.contains('pl-gapc')) { app.classList.remove('pl-gapc'); padRows(); }
  if (psel && psel.rid === G.rid && pdraw === G.rid) psel = null;
  if (revert && G.cross && pU.length === G.u) { const r = proom(G.rid); if (r && pcross(r, -1)) { punpush(true); toast('那一面會疊到第一面，沒有畫。'); } }
  prender(); psync(); if (ppad) pPadDraw(); }
/* 重打一面之後：再對一次。按「圍起來」來的就再圍一次；最後一面該落在起點的，差 5mm 內就接起來，還差就再跳條，不然回到鍵盤接著畫 */
function pgapAfter(r) { const G = pgap; if (!G || !G.redo || G.rid !== r.id || r.closed || !ppad || pdraw !== r.id) return;
  if (ppad.head) r = padInfo().r; pgapOff(); if (G.mode === 'A') return padClose();
  const P = r.pts, k = P.length - 1, gap = Math.hypot(P[k][0] - P[0][0], P[k][1] - P[0][1]);
  if (k >= 3 && gap <= Math.min(5, 0.1 * Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]))) { const c = pcloseB(pcopy(r)), bad =
    padBad(c); if (bad) return padNo(bad, '圍');
    ppush(); pputR(r, c); return pfinish(padStore(r), gap >= 0.5 ? `差 ${Math.round(gap)} mm，已接起來 · ${proomPing(r)} 坪` : null); }
  if (k >= 3 && pshouldLand(r, P[k - 1], P[k], Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]))) return pgapShow(r, 'B'); }
/* 圍好了：收鍵盤、選這一間、整間放進畫面 */
/* 自動選的（沒點過）：在裡面拖是平移畫面，不會把房間拖走；點一下房間才拖得動 */
function pfinish(r, msg) { closePad(); pdraw = null; psel = pauto = { k: 'room', rid: r.id }; const e = pskew(wGeo(r, nW(r) - 1));
  pfixOps(r); const ov = pdone(null, true, true); pfitBox(pbox([r]), true, 0.5); const S = pstats(plan.rooms), tot = S.n >= 2 ? `（合計 ${
    S.P.toFixed(2)} 坪）` : '';
  toast((msg ? msg + (/坪$/.test(msg) ? tot : '') : e ? `圍好了。最後一面斜了 ${e} mm，量量看是哪一面打錯。` : `圍好了 · ${proomPing(r)} 坪${tot}`) + (ov ? ` ${
    ov}。` : ''), true); }
function padDone() { if (ppad && ppad.mode === 'measure') return pMeasureDone(true); pgapOff(true); const open = pdraw != null && proom(
  pdraw); closePad(); pdraw = null; prender(); psync();
  if (pisW(open)) toast('隔間牆畫好了，點它可以放門窗。'); else if (open && !open.closed) toast('這間還沒圍起來。按選單「用數字畫」→「接著畫」可以接著畫。'); }

/* GZ-MOBILE:END plan-keypad */
