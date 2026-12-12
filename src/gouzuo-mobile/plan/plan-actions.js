/* GZ-MOBILE:START plan-actions — 房間、牆、門窗編輯動作 */
/* ---------- 動作 ---------- */
/* 有還沒圍起來的那間：一樣先問起點（可以畫新的一間），條上多一顆「接著畫」；點那間的牆尾也是接著畫 */
function pStartDraw() { if (pstart) return; psel = null;
  const op = () => plan.rooms.filter(r => !r.closed && !pisW(r)).pop(), open = op(), resume = open && (() => { const o = op();
    if (!o) return; pdraw = o.id; openPad(); pfollow(true); });
  if (!plan.rooms.length) { openPad([0, 0]); const v = pvis(), vw = v.x1 - v.x0, vh = v.y1 - v.y0, s = Math.min(vw, vh) / 6000;
    return pgo({ s, ox: v.x0 + vw * 0.25, oy: v.y0 + vh * 0.25 }, true); }
  pAskStart(pt => { openPad(pt); pfollow(true); }, resume); }
/* 第二間以後：先點要貼著的那面牆（筆放到那面牆的外面，兩道牆剛好疊在一起），或點空白處。先把每一間都放進條上面看得到的地方 */
let pstartIn = 0;
function pAskStart(cb, resume, inner) { psel = null; pstart = cb; pstartR = resume || null; pstartIn = inner ? 1 : 0; prender();
  const no = () => { pstart = null; pstartR = null; hideBar(); };
  showBar(inner ? '隔間牆從哪面牆開始？點那面牆，點在哪一頭就從那個角量；或點空白處' : '點要貼著的那面牆：點在哪一頭，就從那個角開始畫；或點空白處', resume ? [['接著畫', () => { no(); resume();
    }, 'pri'], ['取消', no]] : [['取消', no]], resume ? null : { row: 1 }); pfitAbove(plan.rooms); }
/* 這幾間整個放進條上面（鍵盤開著就是鍵盤上面的條）看得到的地方 */
/* 很矮（條上面不到 220px）：上下留少一點 */
function pfitAbove(rs, animate) { if (!rs.length) return; const v = pvis(); if (bar.style.display === 'flex') v.y1 = Math.min(v.y1,
  bar.offsetTop - 8);
  const sm = v.y1 - v.y0 < 220, b = pbox(rs), i = { t: sm ? 22 : 66, b: sm ? 12 : 30, l: 34 + gutL(), r: 34 + gutR() }, aw = Math.max(40,
    v.x1 - v.x0 - i.l - i.r), ah = Math.max(40, v.y1 - v.y0 - i.t - i.b);
  const s = clampN(Math.min(aw / (b.x1 - b.x0), ah / (b.y1 - b.y0)), 0.004, 0.5);
  pgo({ s, ox: v.x0 + i.l + (aw - (b.x1 - b.x0) * s) / 2 - b.x0 * s, oy: v.y0 + i.t + (ah - (b.y1 - b.y0) * s) / 2 - b.y0 * s }, animate !== false); }
/* 點起點的那一下是放開手指時處理的：接著打開的鍵盤（長方形房間的「房間多寬？」）滑到手指下面，
   瀏覽器跟著送來的 click 會按到鍵盤上的鍵。這一下的 click 用 swallowClick() 吃掉（只吃一次，400ms 內） */
/* 點到牆：從點的那一頭的角開始，再問「從黃圈的角量過去多遠？」（預設 0），筆沿著牆移過去 */
function pickStart(p) { swallowClick(); const R = pstartR, open = R && plan.rooms.filter(r => !r.closed && !pisW(r)).pop(), inner =
  pstartIn; pstartIn = 0;
  if (open) { const e = open.pts[open.pts.length - 1]; if (Math.hypot(pview.ox + e[0] * pview.s - p.x, pview.oy + e[1] * pview.s - p.y) <=
    24) { pstart = null; pstartR = null; hideBar(); return R(); } }
  const h = phit(p, true), cb = pstart;
  pstart = null; pstartR = null; hideBar();
  if (h && h.k === 'wall') { const r = proom(h.rid), g = wGeo(r, h.i), P = h.ref ? g.B : g.A, F = h.ref ? g.A : g.B, L = pLen(r, h.i), u =
    [(F[0] - P[0]) / (g.L || 1), (F[1] - P[1]) / (g.L || 1)];
    const pt0 = inner ? [rr(P[0]), rr(P[1])] : [rr(P[0] + g.ox * g.t), rr(P[1] + g.oy * g.t)], info = { o: [g.ox, g.oy], f: [F[0] - P[0],
      F[1] - P[1]] }, kv = pkview(); let back = null;
    keypad('從黃圈的角量過去多遠？', 0, [0, 300, 600, 900, 1200], v => { pkx = null; prender(); cb(v ? [rr(pt0[0] + u[0] * v), rr(pt0[1] + u[1] *
      v)] : pt0, info); },
      () => { pkx = null; prender(); kv(back); },
      { blank: 1, note: v => [`牆 ${fmt(L)}`, v > L], check: v => v > L ? `最多 ${fmt(L)}（牆長）` : '' });
    pkx = { el: sheet.firstElementChild, ring: P.slice(), arrow: { p: P.slice(), u } }; prender(); back = plift(P); return; }
  cb([Math.round((p.x - pview.ox) / pview.s / 100) * 100, Math.round((p.y - pview.oy) / pview.s / 100) * 100], null); }
function pRect() { const make = (pt, info) => keypad(kT('房間多寬？（左右，室內）', '房間多寬？（左右）'), 3600, [2400, 3000, 3600, 4200, 4800], W0 => { if (!W0) return;
    keypad(kT('房間多深？（上下，室內）', '房間多深？（上下）'), 2400, [1800, 2400, 3000, 3600, 4200], D => { if (!D) return;
      const sgn = (o, f) => Math.abs(o) > 0.5 ? Math.sign(o) : Math.abs(f) > 0.5 ? Math.sign(f) : 1, sx = info ? sgn(info.o[0],
        info.f[0]) : 1, sy = info ? sgn(info.o[1], info.f[1]) : 1, [x, y] = pt;
      ppush(); const r = { id: plan.nextId++, name: '', pts: [[x, y], [x + sx * W0, y], [x + sx * W0, y + sy * D], [x, y + sy * D]], t:
        [plan.T, plan.T, plan.T, plan.T], closed: true, ops: [] };
      plan.rooms.push(r); pfinish(r, null); }, null, { check: v => v < 10 ? '深度至少 10 mm' :
        pdegen({ pts: [[0, 0], [W0, 0], [W0, v], [0, v]] }) ? '太小了，圍起來沒有面積' : '' }); },
    null, { check: v => v < 10 ? '寬度至少 10 mm' : '' });
  if (!plan.rooms.length) make([0, 0], null); else pAskStart(make); }
const TPRE = [[0, '<small>沒牆</small>0'], [100, '<small>輕隔間</small>100'], [120, '<small>磚牆</small>120'], [150, '<small>RC</small>150'],
  [200, '<small>外牆</small>200']];
/* 鍵盤開著時畫在圖上的：ring＝黃圈（量的那個角、改長度時不動的那頭），arrow＝箭頭（改長度時會動的那頭）；el：哪一個抽屜（抽屜不是這一個就不畫） */
let pkx = null;
const proomPing = r => r.measure && pMeasurePending(r) ? '—' : r2(Math.abs(pA(r)) / 1e6 / PING).toFixed(2);
/* ---------- 共用的牆：一起推、兩間打通 ---------- */
/* R 外面朝 u 的那幾面牆：{ p：內面在 u 方向的位置，lo..hi：沿牆的範圍，t：牆厚 }（only：只看這幾面） */
function pfaces(R, u, only) { const out = [], v = [-u[1], u[0]];
  for (let j = 0; j < nW(R); j++) { if (only && !only(j)) continue; const g = wGeo(R, j); if (!g.L || g.ox * u[0] + g.oy * u[1] < 0.999) continue;
    const a = g.A[0] * v[0] + g.A[1] * v[1], b = g.B[0] * v[0] + g.B[1] * v[1]; out.push({ p: g.A[0] * u[0] + g.A[1] * u[1], lo: Math.min(
      a, b), hi: Math.max(a, b), t: g.t }); }
  return out; }
/* 貼在 F 那幾面外面的牆（外面朝 -u，內面在 F 外面一個牆厚以內；gap：剛好隔這麼多 ±3）：[[房間, 第幾面], …] */
function ptouch(F, u, not, gap) { const out = [], v = [-u[1], u[0]];
  for (const R of plan.rooms) { if (not.has(R) || pisW(R) || !R.closed) continue;
    for (let j = 0; j < nW(R); j++) { const g = wGeo(R, j); if (!g.L || g.ox * u[0] + g.oy * u[1] > -0.999) continue;
      const q = g.A[0] * u[0] + g.A[1] * u[1], a = g.A[0] * v[0] + g.A[1] * v[1], b = g.B[0] * v[0] + g.B[1] * v[1], lo = Math.min(a, b),
        hi = Math.max(a, b);
      if (F.some(f => Math.min(hi, f.hi) - Math.max(lo, f.lo) > 10 && (gap != null ? Math.abs(q - f.p - gap) <= 3 : q - f.p >= -3 && q -
        f.p <= Math.max(f.t, g.t) + 5))) out.push([R, j]); } }
  return out; }
/* 一起推的有哪些：碰到 F 的房間、再碰到它們的（同一個方向，一間接一間），還有整道在這些房間裡面的隔間牆 */
function pchain(r, F, u, first) { const seen = new Set([r]), out = []; let hit = first || ptouch(F, u, seen);
  while (hit.length) { const nx = []; for (const [R] of hit) { if (seen.has(R)) continue; seen.add(R); out.push(R);
    nx.push(...pfaces(R, u)); } hit = nx.length ? ptouch(nx, u, seen) : []; }
  for (const X of out.slice()) for (const W of pinWalls(X)) if (!out.includes(W)) out.push(W);
  return out; }
/* 整道在 r 裡面的隔間牆（每一段的中點都在房間裡）：拖房間、一起推的時候跟著動 */
const pinWalls = r => plan.rooms.filter(W => pisW(W) && W.pts.slice(1).every((q, k) => pin([(q[0] + W.pts[k][0]) / 2, (q[1] +
  W.pts[k][1]) / 2], r.pts)));
/* 改長度動的是共用的那頭：動的那一面（外面朝 u）外面貼著的房間 */
function ppushPrep(r, i, mv) { if (!r.closed || pisW(r) || !pallAx(r)) return null; const { set, u } = pmoveSet(r, i, mv), n = r.pts.length;
  const F = pfaces(r, u, j => set.includes(j) && set.includes((j + 1) % n)); if (!F.length) return null;
  const rs = pchain(r, F, u); return rs.some(R => !pisW(R)) ? { rs, u } : null; }
/* 第 i 面牆的外面貼著別間的牆（同一道牆畫了兩次） */
function pthickNb(r, i) { if (pisW(r) || !r.closed) return null; const g = wGeo(r, i); if (!g.L || !g.t) return null; const u = [g.ox, g.oy];
  const F = pfaces(r, u, j => j === i); return F.length ? { F, u, hit: ptouch(F, u, new Set([r]), g.t), d0: g.t } : null; }
/* 問一下的條：按的時候圖已經被改過（復原、別的編輯）就不做 */
let pbarOn = false;
function pbarOff() { if (pbarOn) { pbarOn = false; if (bar.style.display === 'flex') hideBar(); } }
function pbarAsk(text, yes, label) { const sig = JSON.stringify(plan.rooms); pbarOn = true;
  showBar(text, [[label, () => { pbarOn = false; hideBar(); if (JSON.stringify(plan.rooms) !== sig) return toast('圖已經改過了，沒有動。'); yes();
    }, 'pri'], ['不用', () => { pbarOn = false; hideBar(); }]], { row: 1 }); }
function pofferPush(rs, u, d, thick) { const R0 = rs.find(R => !pisW(R)); if (!R0 || Math.abs(d) < 0.5) return;
  const cnt = rs.filter(R => !pisW(R)).length, grow = d > 0, verb = grow ? '推過去' : '移過來';
  pbarAsk(`隔壁的${R0.name || '那間'}${cnt > 1 ? `（連後面共 ${cnt} 間）` : ''}要一起${verb}嗎？`, () => { ppush();
    for (const R of rs) R.pts = R.pts.map(q => [rr(q[0] + u[0] * d), rr(q[1] + u[1] * d)]);
    if (thick) for (const [R, j] of thick.w) R.t[j] = thick.v;
    pdone(`${R0.name || '隔壁那間'}${cnt > 1 ? `等 ${cnt} 間` : ''}一起${verb}了 ${fmt(Math.abs(d))} mm${thick ? `，兩邊的牆都是厚 ${thick.v}` : ''}。`);
      }, grow ? '一起推' : '一起移'); }
/* 兩間打通：兩邊的牆都沒牆；比較晚畫的那間，那面牆移到早畫的那間的內面上（中間那一條地板算進去，外牆不缺一角） */
function pofferOpen(r, i, hit, d0) { const [R, j] = hit;
  pbarAsk(`跟隔壁的${R.name || '那間'}中間這道牆也拿掉，兩間打通？`, () => { const [N, k] = R.id > r.id ? [R, j] : [r, i], g = wGeo(N, k), c = pcopy(N), K =
    popsKeep(c), n = c.pts.length, a0 = Math.abs(pA(N));
    for (const m of [k, (k + 1) % n]) c.pts[m] = [rr(c.pts[m][0] + g.ox * d0), rr(c.pts[m][1] + g.oy * d0)];
    c.t[k] = 0; popsPut(c, K); pfixOps(c); if (pcross(c, -1) || pdegen(c)) return toast('這樣牆會交叉，沒有打通。');
    ppush(); r.t[i] = 0; R.t[j] = 0; pputR(N, c); const g1 = pdropOps(r, [i]), g2 = pdropOps(R, [j]);
    pdone(`打通了，地板多 ${r2((Math.abs(pA(N)) - a0) / 1e6 / PING).toFixed(2)} 坪${pgoneTxt({ d: g1.d + g2.d, w: g1.w + g2.w }, 1)}。`); }, '兩間打通'); }
/* 不算合計（陽台、雨遮…）：名字是陽台、前陽台、後陽台、露台、雨遮就自動不算 */
const PEX = /陽台|露台|雨遮/;
function pEx() { const r = psel && proom(psel.rid); if (!r || !r.closed || pisW(r)) return; ppush(); r.ex = r.ex ? 0 : 1;
  pdone(r.ex ? '這間不算進室內合計，合計後面另外寫。' : '這間算進室內合計了。'); }
/* 隔間牆：線在哪（中心／牆的這一面／那一面）。改的是牆往哪邊長，量的那條線不動 */
function pSideLab(r, i, sd) { const g = wGeo(Object.assign({}, r, { side: sd }), i), hz = Math.abs(g.ux) >= Math.abs(g.uy);
  return hz ? (g.oy > 0 ? '上面' : '下面') : (g.ox > 0 ? '左邊' : '右邊'); }
function pSide() { const s = psel, r = s && proom(s.rid); if (!pisW(r)) return; const i = s.k === 'wall' || s.k === 'corner' ? Math.min(
  s.i, nW(r) - 1) : 0, cur = r.side === 'l' || r.side === 'r' ? r.side : 'c';
  const set = sd => { hideBar(); if (!plive(r)) return; if (sd === cur) return toast('沒有改。'); ppush(); r.side = sd;
    pdone(sd === 'c' ? '線改在牆的中心。' : `線改在牆的${pSideLab(r, i, sd)}，牆往另一邊長。`); };
  const two = ['l', 'r'].map(sd => [pSideLab(r, i, sd), () => set(sd), cur === sd ? 'pri' : '']).sort((a, b) => (/上|左/.test(a[0]) ? 0 :
    1) - (/上|左/.test(b[0]) ? 0 : 1));
  showBar('量的線在牆的哪裡？', [['中心', () => set('c'), cur === 'c' ? 'pri' : '']].concat(two, [['取消', hideBar]])); }
/* 隔間牆：先點從哪面牆開始（筆放在那面牆的內面，可以打離角多遠），或點空白處；鍵盤沒有「圍起來」 */
function pPart() { if (pstart) return; psel = null;
  if (!plan.rooms.length) { openPad([0, 0], 'wall'); const v = pvis(), vw = v.x1 - v.x0, vh = v.y1 - v.y0, s = Math.min(vw, vh) / 6000;
    return pgo({ s, ox: v.x0 + vw * 0.25, oy: v.y0 + vh * 0.25 }, true); }
  pAskStart(pt => { openPad(pt, 'wall'); pfollow(true); }, null, 1); }
/* 一樣的數字按確定：不算一步，說「沒有改」。空的按確定＝取消；0（沒牆）只能點「沒牆 0」那顆 */
/* 牆改成沒牆（厚 0）：那面上的門窗一起拿掉（沒有牆，門窗不能浮在空中）；回傳要接在提示後面的字 */
function pdropOps(r, ws) { const n = { d: 0, w: 0 }; r.ops = r.ops.filter(o => { if (!ws.includes(o.e)) return true;
  n[o.k === 'w' ? 'w' : 'd']++; return false; }); return n; }
const pgoneTxt = (n, one) => n.d || n.w ? `，${one ? '這面的' : ''}${[n.d ? `門 ${n.d} 個` : '', n.w ? `窗 ${n.w} 個` : ''].filter(Boolean).join(
  '、')}拿掉了` : '';
function pThick() { const s = psel, r = s && proom(s.rid), wall = s && s.k === 'wall';
  const cur = wall ? r.t[s.i] : r ? Math.max(...r.t) : plan.T, nz = r && !wall && r.t.some(t => t) ? r.t.filter(t => !t).length : 0;
  keypad('牆多厚？', cur, TPRE, v => { if (r && !plive(r)) return;
    const nt = r && !wall ? (r.t.some(t => t) ? r.t.map(t => t ? v : 0) : r.t.map(() => v)) : null;  /* 整間：沒牆的那幾面不動（全部都沒牆就全部改） */
    if (wall ? v === r.t[s.i] : r ? nt.join() === r.t.join() : v === plan.T) return toast('沒有改。');
    const t0 = wall ? r.t[s.i] : 0, nb = wall && t0 ? pthickNb(r, s.i) : null;
    ppush();
    if (wall) { r.t[s.i] = v; const gone = v ? { d: 0, w: 0 } : pdropOps(r, [s.i]); pdone(v ? `這面牆厚 ${v}。` : `這面改成沒牆（虛線）${pgoneTxt(gone, 1)}。`);
      /* 這面跟隔壁那間的牆疊在一起（同一道牆畫了兩次）：沒牆 → 問要不要兩間打通；改厚度 → 問隔壁要不要一起推（兩份都改） */
      if (nb && nb.hit.length) { if (!v) { const h = nb.hit.find(([R, j]) => R.t[j] <= 0.5 || Math.abs(R.t[j] - t0) <= 3);
        if (h) pofferOpen(r, s.i, h, nb.d0); }
        else { const same = nb.hit.filter(([R, j]) => Math.abs(R.t[j] - t0) <= 3); if (same.length) pofferPush(pchain(r, nb.F, nb.u,
          same), nb.u, v - t0, { w: same, v }); } } }
    else if (r) { r.t = nt; const gone = v ? { d: 0, w: 0 } : pdropOps(r, nt.map((t, j) => j)); pdone(`這間的牆都改成${v ? `厚 ${v}` : '沒牆'}${v &&
      nz ? `（沒牆的 ${nz} 面不變）` : ''}${pgoneTxt(gone)}。`); }
    else { plan.T = v; pdone(`之後畫的牆厚 ${v}。`, false); } }, null,
    { blank: 1, check: (v, pre) => v > 600 ? '最厚 600' : !v && !pre && v !== cur ? '要沒牆請點「沒牆 0」' : '' }); }
function pOpen(k) { const s = psel; if (!s || s.k !== 'wall') return; const r = proom(s.rid), g = wGeo(r, s.i), L = pLen(r, s.i);
  if (L < 300 || !g.t) return;
  const w = Math.min(k === 'd' ? 900 : 1200, L), nm = k === 'd' ? '門' : '窗', d0 = clampN(r10(s.tap || 0), 0, L - w), at = v => s.ref ? L - v - w : v;
  const kv = pkview(); let back = null;
  keypad(kT(`從黃圈的角量到${nm}邊多遠？`, `黃圈的角到${nm}邊多遠？`), d0, [0, 100, 200, 300, 600], v => { if (!plive(r)) return; ppush(); const op = {
    id: plan.nextId++, e: s.i, k, at: at(v), w, hinge: s.ref ? 1 : 0, out: 0, ref: s.ref ? 1 : 0 };
    r.ops.push(op); psel = { k: 'op', rid: r.id, oid: op.id }; pdone(`${nm}放好了。`); kv(back); }, () => kv(back),
    { note: v => [`牆 ${fmt(L)}，${nm} ${fmt(w)}`, v + w > L], blank: 1,
      check: v => { if (v + w > L) return `${nm}放不下，最多 ${fmt(L - w)}`; const ov = poverlap(r, s.i, at(v), w);
        return ov ? povMsg(ov) + '，改一下距離' : ''; } });
  back = plift(s.ref ? g.B : g.A); }
/* 鍵盤收起來：回到打開前的畫面（黃色數字被切到就再移一下）；中間轉過手機就改成把房間放中間 */
function pkview() { const w0 = W(), h0 = VH(); return back => { if (W() !== w0 || VH() !== h0) pgo(pcenterSel(), true);
  else if (back) pgo(pkeep(back), true); else preveal(); }; }
function pChip(qc, reviewEdit) { if (/^scdepth:/.test(qc)) return scDepthSheet(+qc.split(':')[1]);
  if (/^scoffset:/.test(qc)) return scOffsetSheet(+qc.split(':')[1]); const r = psel && proom(psel.rid); if (!r) return; let back = null;
  const kv = pkview(), undoView = () => { pkx = null; kv(back); if (reviewEdit && r.measure && r.measure.review && plan.rooms.includes(
  r)) pMeasureReview(r); };
  if (qc.startsWith('w:') && r.measure && !(reviewEdit && r.measure.review)) { const i = +qc.slice(2);
    return ppad && ppad.mode === 'measure' && ppad.rid === r.id ? pMeasureSelect(i) : pMeasureOpen(r, i); }
  if (qc.startsWith('w:')) { const i = +qc.slice(2); if (!(i < nW(r))) return; const g = wGeo(r, i), L = Math.round(g.L);
    /* 哪一頭動：預設是黃圈（點牆時靠近的那個角）的另一頭 */
    const E = pends(r, i, psel.k === 'wall' && psel.i === i && psel.ref ? 'A' : 'B'); let mv = E.mv;
    const hz = Math.abs(g.ux) >= Math.abs(g.uy), aFirst = hz ? g.A[0] <= g.B[0] : g.A[1] <= g.B[1], lab = hz ? ['◀ 左邊', '右邊 ▶'] : ['▲ 上面',
      '下面 ▼'], ends = aFirst ? ['A', 'B'] : ['B', 'A'];
    const mark = () => { pkx = { el: sheet.firstElementChild, ring: (mv === 'A' ? g.B : g.A).slice(), arrow: {
      p: (mv === 'A' ? g.A : g.B).slice(), u: mv === 'A' ? [-g.ux, -g.uy] : [g.ux, g.uy] } }; prender(); };
    const ext = { cls: E.ask ? 'kt' : '', top: E.ask ? `<div class="kside" role="group" aria-label="動哪一頭"><span>動哪一頭</span>${ends.map((m,
      k) => `<button class="btn" type="button" data-side="${m}" aria-pressed="${m === mv}">${lab[k]}</button>`).join('')}</div>` : '', blank: 1,
      click: e => { const b = e.target.closest('[data-side]'); if (!b) return false; mv = b.dataset.side;
        sheet.querySelectorAll('[data-side]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.side === mv))); ext.redraw();
        mark(); return true; },
      check: v => { if (!v || v === L) return ''; if (v > 99999) return '太長了'; const t = plenTry(r, i, v, mv);
        return t.err && t.err !== '這樣牆會交叉' ? t.err : ''; } };
    keypad(kT('這面牆多長？（室內淨尺寸）', '這面牆多長？（淨尺寸）'), L, [1200, 1800, 2400, 3000, 3600], v => { pkx = null; if (!plive(r)) return;
      if (!v || v === L) { toast('沒有改。'); return undoView(); }
      const t = plenTry(r, i, v, mv); if (t.err) { prender(); toast(`${t.err}，沒有改。`); return undoView(); }
      const push = E.held && E.held[mv] ? ppushPrep(r, i, mv) : null, d = v - g.L;  /* 自己選了動共用的那頭：改完問隔壁要不要一起推 */
      ppush(); r.pts = t.pts; r.ops = t.ops; pdone(`改好了${t.msg.length ? '，' + t.msg.join('，') : ''}。`); undoView(); pgapAfter(r);
        if (push) pofferPush(push.rs, push.u, d); }, undoView, ext);
    mark(); back = plift([(g.A[0] + g.B[0]) / 2, (g.A[1] + g.B[1]) / 2]); return; }
  const op = r.ops.find(o => o.id === psel.oid); if (!op) return; const g = wGeo(r, op.e), L = pLen(r, op.e), nm = pnm(op);
  if (qc === 'oh') return pHgt();
  if (qc === 'ow') { /* 寬度：從量的那個角那一邊不動 */
    const nat = v => op.ref ? op.at + op.w - v : op.at, fit = v => clampN(nat(v), 0, L - v);
    keypad(`${nm}多寬？`, op.w, op.k === 'd' ? [700, 800, 900, 1000, 1200] : [600, 900, 1200, 1800, 2400], v => { if (!plive(r)) return;
      if (v === op.w) { toast('沒有改。'); return undoView(); }
      const gap0 = op.ref ? L - op.at - op.w : op.at; ppush(); op.at = fit(v); op.w = v; const gap1 = op.ref ? L - op.at - op.w : op.at;
      pdone(`${nm}寬 ${fmt(v)}。${gap1 !== gap0 ? `${nm}離角從 ${fmt(gap0)} 變成 ${fmt(gap1)}。` : ''}`); undoView(); }, undoView,
      { blank: 1, check: v => { if (v === op.w) return ''; if (v < 300) return '最少 300'; if (v > L) return `最多 ${fmt(L)}（牆長）`;
        const ov = poverlap(r, op.e, fit(v), v, op); return ov ? povMsg(ov) : ''; } }); }
  else { /* 離角：從黃圈的角量；量的是哪個角就記成那個角（之後改牆長，門跟著這個角） */
    const fromB = qc === 'ob', cur = fromB ? L - op.at - op.w : op.at, nat = v => fromB ? L - v - op.w : v;
    keypad(kT(`從黃圈的角量到${nm}邊多遠？`, `黃圈的角到${nm}邊多遠？`), cur, [0, 100, 200, 300, 600], v => { pkx = null; if (!plive(r)) return;
      if (v === cur) { toast('沒有改。'); return undoView(); }
      ppush(); op.at = nat(v); op.ref = fromB ? 1 : 0; pdone(`離兩邊的角 ${fmt(op.at)}、${fmt(L - op.at - op.w)}。`); undoView(); }, undoView,
      { note: v => [`牆 ${fmt(L)}，${nm} ${fmt(op.w)}`, v + op.w > L], blank: 1,
        check: v => { if (v === cur) return ''; if (v + op.w > L) return `${nm}放不下，最多 ${fmt(L - op.w)}`; const ov = poverlap(r, op.e, nat(
          v), op.w, op); return ov ? povMsg(ov) : ''; } });
    pkx = { el: sheet.firstElementChild, ring: (fromB ? g.B : g.A).slice() }; prender(); }
  const c = op.at + (qc === 'ob' ? op.w : 0); back = plift([g.A[0] + g.ux * c, g.A[1] + g.uy * c]); }
function pFlip(f) { const r = psel && proom(psel.rid), op = r && r.ops.find(o => o.id === psel.oid); if (!op) return; ppush(); op[f] = op[f] ? 0 : 1;
  const nm = pnmOp(op); pdone(f === 'out' ? (op.dt === 'slide' ? (op.out ? '門片改到牆外面那一側。' : '門片改到牆裡面那一側。') : op.out ? `${nm}改成往外開。` : `${
    nm}改成往內開。`) : op.dt === 'slide' ? '改成往另一邊收。' : '鉸鍊改到另一邊。'); }
/* 門的種類：四個大按鈕（單開、拉門、雙開、門洞） */
function pKind() { const r = psel && proom(psel.rid), op = r && psel.k === 'op' && r.ops.find(o => o.id === psel.oid);
  if (!op || op.k !== 'd') return;
  const K = [['', 'dsingle', '單開', '一片門，轉開'], ['slide', 'dslide', '拉門', '門片沿著牆滑開'], ['double', 'ddouble', '雙開', '兩片門，從中間開'], ['open',
    'dopen', '門洞', '只有開口，沒有門片']];
  openSheet('門的種類', `<div class="opts pl-kinds">${K.map(k => `<button class="btn opt pl-kb" type="button" data-dt="${
    k[0]}" aria-pressed="${(op.dt || '') === k[0]}">${ic(k[1])}<span><b>${k[2]}</b><small>${k[3]}</small></span></button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-dt]'); if (!b) return; closeSheet(true); if (!plive(r) || !r.ops.includes(
    op)) return; const v = b.dataset.dt;
    if ((op.dt || '') === v) return toast('沒有改。'); ppush(); if (v) op.dt = v; else delete op.dt; pdone(`改成${pdtName(op)}。`); }; }
/* 高度：門→門高；窗→窗高，接著窗台高。打 0 或空白＝不記 */
function pHgt() { const r = psel && proom(psel.rid), op = r && psel.k === 'op' && r.ops.find(o => o.id === psel.oid); if (!op) return;
  const ok = v => !v || v >= 300 && v <= PLIM.hgt ? '' : `要 300～${fmt(PLIM.hgt)}，不記就打 0`;
  const put = (h, sill) => { if (!plive(r) || !r.ops.includes(op)) return; const was = JSON.stringify([op.h, op.sill]);
    const o2 = Object.assign({}, op); if (h) o2.h = h; else delete o2.h; if (sill !== undefined) { if (sill == null) delete o2.sill;
      else o2.sill = sill; }
    if (JSON.stringify([o2.h, o2.sill]) === was) { toast('沒有改。'); return preveal(); }
    ppush(); if (o2.h) op.h = o2.h; else delete op.h; if (o2.sill != null) op.sill = o2.sill; else delete op.sill;
    const t = phgt(op); pdone(t ? `${pnmOp(op)}高度記好了：${t}。` : '高度不記了。'); preveal(); };
  if (op.k === 'd') return keypad(kT('門多高？（地板到門框上緣）', '門多高？（到門框上緣）'), op.h || '', [2000, 2100, 2200, 2400], v => put(v, undefined), null,
    { blank: 1, check: ok });
  keypad(kT('窗多高？（窗框上緣到下緣）', '窗多高？（框上緣到下緣）'), op.h || '', [600, 900, 1200, 1500], h => {
    keypad(kT('窗台多高？（地板到窗下緣）', '窗台多高？（到窗下緣）'), op.sill != null ? op.sill : 900, [0, 800, 900, 1000, 1200], v => put(h, v), () => put(h,
      undefined), { blank: 1, check: v => v > PLIM.hgt ? '太高了' : '' }); }, null, { blank: 1, check: ok }); }
/* 刪門窗：刪完什麼都不選（連按兩下不會接著刪到房間）。刪一整間先問：取消在左、刪除在右、不折行（刪除鍵正上方是取消），剛跳出來 0.4 秒內按不到刪除 */
function pDel() { const s = psel; if (s && s.k === 'note') return pNoteDel(); const r = s && proom(s.rid); if (!r) return;
  if (s.k === 'op') { const op = r.ops.find(o => o.id === s.oid); if (!op) return; ppush(); r.ops = r.ops.filter(o => o !== op);
    psel = pauto = null; return pdone(`刪除了「${pnmOp(op)}」。`); }
  const nm = pisW(r) ? '這道隔間牆' : r.name ? `「${r.name}」` : '這間', info = (pisW(r) ? [] : [r.closed ? `${proomPing(r)} 坪` : '還沒圍起來']).concat(
    r.ops.length ? [`${r.ops.length} 個門窗`] : []);
  showBar(`刪除${nm}？${info.length ? `（${info.join('，')}）` : ''}`, [['取消', hideBar], ['刪除', () => { hideBar(); if (!plive(r)) return;
    ppush(); plan.rooms = plan.rooms.filter(x => x !== r); if (psel && psel.rid === r.id) psel = pauto = null;
    pdone(`刪除了「${pisW(r) ? '隔間牆' : r.name || '房間'}」。`); }, 'dan']], { row: 1, guard: 400 }); }
/* 拿掉轉角：前後兩面牆接成一面（厚度取厚的那面）；上面的門窗放得下就留著。四個角的房間會變三角形：先問 */
function pDelPt() { const s = psel, r = s && proom(s.rid); if (!r || s.k !== 'corner') return; const n = r.pts.length, i = s.i;
  if (r.closed ? n <= 3 : n <= 2) return;
  const end = !r.closed && (i === 0 || i === n - 1), a0 = r.closed ? proomPing(r) : '';
  const go = () => { if (!plive(r) || r.pts.length !== n) return; const bad0 = pcross(r, -1); ppush(); const lost = pDelPtCore(r, i);
    if (!bad0 && pcross(r, -1)) { punpush(true); prender(); psync(); return toast('這樣牆會交叉，沒有拿掉。'); }
    psel = pauto = null; pdone(`${end ? '拿掉了一面牆' : `兩面牆接成一面了${r.closed ? `（${a0} → ${proomPing(r)} 坪）` : ''}`}。${lost ? '放不下的門窗拿掉了。' : ''}`); };
  if (r.closed && n === 4) { const c = { closed: true, pts: r.pts.map(q => q.slice()), t: r.t.slice(), ops: r.ops.map(o => Object.assign({
    }, o)) }; pDelPtCore(c, i);
    return showBar(`拿掉這個角，房間會變三角形（${a0} → ${proomPing(c)} 坪）`, [['拿掉', () => { hideBar(); go(); }, 'dan'], ['取消', hideBar]]); }
  go(); }
function pDelPtCore(r, i) { const n = r.pts.length, before = r.ops.length;
  const abs = r.ops.map(op => { const g = wGeo(r, op.e), c = op.at + op.w / 2; return { op, c: [g.A[0] + g.ux * c, g.A[1] + g.uy * c] }; });
  if (!r.closed && (i === 0 || i === n - 1)) { const ew = i === 0 ? 0 : n - 2; r.pts.splice(i, 1); r.t.splice(ew, 1);
    r.ops = r.ops.filter(op => op.e !== ew); if (i === 0) r.ops.forEach(op => op.e--); }
  else { const a = (i - 1 + n) % n, b = i, ma = b < a ? a - 1 : a; r.t[a] = Math.max(r.t[a], r.t[b]); r.pts.splice(i, 1); r.t.splice(b, 1);
    const keep = []; for (const { op, c } of abs) { if (op.e === a || op.e === b) { op.e = ma; const g = wGeo(r, ma), at = Math.round((
      c[0] - g.A[0]) * g.ux + (c[1] - g.A[1]) * g.uy - op.w / 2); if (at < 0 || at + op.w > g.L) continue; op.at = at;
      } else if (op.e > b) op.e--; keep.push(op); }
    r.ops = keep; }
  pfixOps(r); return before - r.ops.length; }
/* 兩圓交點：圓心 A 半徑 a、圓心 B 半徑 b，取離 near 近的那個；沒有交點回傳 null */
function pcirc(A, a, B, b, near) { const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy); if (!d || d > a + b + 0.05 || d <
  Math.abs(a - b) - 0.05) return null;
  const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), mx = A[0] + dx * x / d, my = A[1] + dy * x / d,
    c1 = [mx - dy * h / d, my + dx * h / d], c2 = [mx + dy * h / d, my - dx * h / d];
  return Math.hypot(c1[0] - near[0], c1[1] - near[1]) <= Math.hypot(c2[0] - near[0], c2[1] - near[1]) ? c1 : c2; }
/* 改了角的位置之後：交叉、門窗放不下就不行；門窗照量的那個角放回去 */
function ptryPts(r, pts, i0) { const c = pcopy(r), K = popsKeep(c); c.pts = pts.map(q => [rr(q[0]), rr(q[1])]);
  if (pcross(c, -1) && !pcross(r, -1)) return { err: '這樣牆會交叉' }; if (c.closed && pdegen(c)) return { err: '這樣圍起來沒有面積' };
  const sh = pshort(c, i0); if (sh) return { err: sh }; const mv = popsPut(c, K), lost = pfixOps(c), ov = povAll(c);
  return { c, msg: mv.concat(ov ? [ov] : [], lost ? ['牆太短，上面的門窗拿掉了'] : []) }; }
/* 兩面牆長：這個角兩邊的牆各打一個長度（量的是到黃圈那個角），角移到兩個長度都對的地方（兩個圓的交點，離原本近的那個） */
function pTwoLen() { const s = psel, r = s && proom(s.rid); if (!r || s.k !== 'corner') return; const n = r.pts.length, i = s.i;
  if (!r.closed && (i === 0 || i === n - 1)) return;
  const ia = (i - 1 + n) % n, ib = (i + 1) % n, A = r.pts[ia].slice(), B = r.pts[ib].slice(), Q = r.pts[i].slice(), La = pLen(r, ia), Lb =
    pLen(r, i), kv = pkview(), n0 = JSON.stringify(r.pts);
  const back = { ...pview }, undoView = () => { pkx = null; prender(); kv(back); }, PRE = [900, 1200, 1800, 2400, 3000, 3600];
  const tryIt = (a, b) => { const X = pcirc(A, a, B, b, Q); if (!X) return { err: '量不到這樣：兩面加起來比兩個黃圈的距離短' };
    const P = r.pts.map(q => q.slice()); P[i] = X; return ptryPts(r, P, i); };
  const mark = F => { pkx = { el: sheet.firstElementChild, ring: F.slice(), arrow: { p: Q.slice(), u: (() => {
    const d = Math.hypot(Q[0] - F[0], Q[1] - F[1]) || 1; return [(Q[0] - F[0]) / d, (Q[1] - F[1]) / d]; })() } }; plift(Q, F); };
  keypad('第 1 面：箭頭到黃圈', La, PRE, a => { if (!a || !plive(r) || JSON.stringify(r.pts) !== n0) return undoView();
    keypad('第 2 面：箭頭到黃圈', Lb, PRE, b => { pkx = null; if (!b || !plive(r) || JSON.stringify(r.pts) !== n0) return undoView();
      if (a === La && b === Lb) { toast('沒有改。'); return undoView(); }
      const t = tryIt(a, b); if (t.err) { toast(`${t.err}，沒有改。`); return undoView(); }
      ppush(); r.pts = t.c.pts; r.ops = t.c.ops; pdone(`改好了：${fmt(a)}、${fmt(b)}${t.msg.length ? '，' + t.msg.join('，') : ''}。`);
        undoView(); }, undoView,
      { blank: 1, check: b => { if (b < 10) return '牆長至少 10 mm'; if (a === La && b === Lb) return ''; const t = tryIt(a, b); return t.err && t.err !== '這樣牆會交叉' ? (
        /^量不到/.test(t.err) ? '量不到這樣' : t.err) : ''; } });
    mark(B); }, undoView, { blank: 1, check: a => a < 10 ? '牆長至少 10 mm' : '' });
  mark(A); }
/* 這裡加角：在點牆的地方（10mm 一格）多一個角，問「離黃圈的角多遠？」；門窗照原本的位置分到前後兩段 */
function pAddPt() { const s = psel, r = s && proom(s.rid); if (!r || s.k !== 'wall') return; const i = s.i, g = wGeo(r, i), L = pLen(r,
  i), n0 = r.pts.length;
  if (L < 20) return toast('這面牆太短了，加不了角。');
  const P = s.ref ? g.B : g.A, at = v => s.ref ? L - v : v, d0 = clampN(r10(s.tap || 0), 10, Math.floor((L - 10) / 10) * 10), kv = pkview(
    ); let back = null;
  const cut = v => { const x = at(v); return r.ops.find(op => op.e === i && op.at < x - 0.5 && op.at + op.w > x + 0.5); };
  keypad('離黃圈的角多遠？', d0, [300, 600, 900, 1200, 1500], v => { pkx = null; if (!plive(r) || r.pts.length !== n0) return kv(back);
      ppush(); const x = at(v), A0 = r.pts[i], q = [rr(A0[0] + g.ux * x), rr(A0[1] + g.uy * x)];
      r.pts.splice(i + 1, 0, q); r.t.splice(i + 1, 0, r.t[i]);
      for (const op of r.ops) { if (op.e > i) op.e++; else if (op.e === i) { if (op.at >= x - 0.5) { op.e = i + 1;
        op.at = Math.max(0, rr(op.at - x)); op.ref = 1; } else op.ref = 0; } }
      psel = { k: 'corner', rid: r.id, i: i + 1 }; pdone('加了一個角：拖它，或點「兩面牆長」打數字。'); kv(back); },
    () => { pkx = null; prender(); kv(back); },
    { blank: 1, note: v => [`牆 ${fmt(L)}`, v <= 0 || v >= L], check: v => v <= 0 || v >= L ? `要在 1 到 ${fmt(L - 1)} 之間` : cut(v) ? `${pnm(
      cut(v))}在這裡，加在別的地方` : '' });
  pkx = { el: sheet.firstElementChild, ring: P.slice() }; prender(); back = plift(P); }
/* 對角線（四個角、圍好的房間）：黃圈的角（第 1 個角）量到對面的角。第一面牆不動、四面牆長度都不變，另外兩個角算出來 */
function pDiag() { const r = psel && proom(psel.rid); if (!r || !r.closed || r.pts.length !== 4) return;
  const [P0, P1, P2, P3] = r.pts.map(q => q.slice()), D = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), a = D(P0, P1), b = D(P1, P2),
    c = D(P2, P3), d = D(P3, P0), D0 = Math.round(D(P0, P2));
  const lo = Math.max(Math.abs(a - b), Math.abs(c - d)), hi = Math.min(a + b, c + d), kv = pkview(), n0 = JSON.stringify(r.pts); let back = null;
  const tryIt = v => { if (v <= lo + 1 || v >= hi - 1) return { err: `量不到這樣：對角線要在 ${fmt(Math.ceil(lo + 1))} 到 ${fmt(Math.floor(hi - 1))} 之間` };
    const X2 = pcirc(P0, v, P1, b, P2), X3 = X2 && pcirc(X2, c, P0, d, P3); if (!X3) return { err: '量不到這樣' };
    return ptryPts(r, [P0, P1, X2, X3], 2); };
  const undoView = () => { pkx = null; prender(); kv(back); };
  keypad(kT('對角線多長？（黃圈的角量到對面的角）', '對角線多長？'), D0, [], v => { pkx = null; if (!plive(r) || JSON.stringify(r.pts) !== n0) return undoView();
      if (!v || v === D0) { toast('沒有改。'); return undoView(); }
      const t = tryIt(v); if (t.err) { toast(`${t.err}，沒有改。`); return undoView(); }
      ppush(); r.pts = t.c.pts; r.ops = t.c.ops; pdone(`改好了：對角線 ${fmt(v)}，四面牆的長度不變。${t.msg.length ? t.msg.join('，') + '。' : ''}`);
        undoView(); }, undoView,
    { blank: 1, note: v => [`四面 ${[a, b, c, d].map(fmt).join('、')}`, false], check: v => !v || v === D0 ? '' : tryIt(v).err || '' });
  pkx = { el: sheet.firstElementChild, ring: P0, line: [P0, P2] }; prender(); back = plift([(P0[0] + P2[0]) / 2, (P0[1] + P2[1]) / 2]); }
function pRev(r) { const n = nW(r), centered = pisW(r) && r.side !== 'l' && r.side !== 'r'; for (const op of r.ops) {
  const L = wGeo(r, op.e).L; op.e = (n - (r.closed ? 2 : 1) - op.e + n) % n; op.at = Math.max(0, L - op.at - op.w);
  op.hinge = op.hinge ? 0 : 1; op.ref = op.ref ? 0 : 1; if (centered && op.k === 'd') op.out = op.out ? 0 : 1; } r.pts.reverse();
  r.t = r.closed ? r.t.slice(0, -1).reverse().concat(r.t.slice(-1)) : r.t.slice().reverse(); if (pisW(r) && (r.side === 'l' || r.side ===
  'r')) r.side = r.side === 'l' ? 'r' : 'l'; }
function pCont() { const s = psel, r = s && proom(s.rid); if (!r || r.closed) return; const head = s.k === 'corner' && s.i === 0;
  pdraw = r.id; psel = null; openPad(null, null, head); pfollow(true); }
function pName() { const r = psel && proom(psel.rid); if (!r) return; const N = ['客廳', '餐廳', '廚房', '主臥', '次臥', '小孩房', '書房', '浴室', '玄關',
  '陽台', '儲藏室', '走道'];
  /* 畫面被轉 90 度（固定方向跟手機拿的方向不一樣）：鍵盤會照手機的方向跳出來、蓋住抽屜。先只給快選的名字；
     要打字就按「打字」：暫時讓畫面跟著手機轉，收起抽屜再轉回來 */
  const typing = !rot, names = `<div class="pl-names">${N.map(n => `<button class="btn" type="button" data-qn="${n}">${n}</button>`).join('')}</div>`;
  const draw = kb => openSheet('這間叫什麼？', (kb ? `<input id="pname" type="text" maxlength="12" value="${esc(
    r.name)}" placeholder="打字，或點下面的名字" autocomplete="off" enterkeyhint="done" aria-label="房間名稱">` : '')
    + `<div class="row2"><button class="btn" type="button" data-qn="">清空</button>${kb ?
      '<button class="btn pri" type="button" data-qa="nameok">確定</button>' :
      '<button class="btn" type="button" data-qt>打字</button>'}</div>` + names);  /* 清空、確定緊接在輸入框下面：橫放時不用捲就按得到 */
  const set = nm => { closeSheet(true); if (!plive(r) || nm === r.name) return; ppush(); const x0 = PEX.test(r.name), x1 = PEX.test(nm);
    r.name = nm; if (r.closed && x0 !== x1) r.ex = x1 ? 1 : 0;
    pdone(nm ? `這間叫「${nm}」。${r.closed && x1 && x0 !== x1 ? '不算進室內合計（合計後面另外寫）。' : ''}` : '名稱清空了。'); };
  const wire = () => { sheet.onclick = e => { const b = e.target.closest('[data-qn]'); if (b) return set(b.dataset.qn);
    if (e.target.closest('[data-qa="nameok"]')) return set($('#pname').value.trim().slice(0, 12));
      if (e.target.closest('[data-qt]')) { orientTmp = 'auto'; relayout(); draw(true); wire(); const i = $('#pname'); i.focus();
        i.setSelectionRange(i.value.length, i.value.length); } };
    const i = $('#pname'); if (i) i.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault(); set(e.target.value.trim().slice(0, 12)); } }); };  /* 輸入法選字的 Enter 不算 */
  draw(typing); wire(); }
/* 合計下面那兩行：點了選到疊到的那兩間（放進畫面）、選到還沒圍起來的那間 */
function pSumOv() { const w = pstats(plan.rooms).warn[0]; if (!w) return; psel = { k: 'room', rid: w.b.id }; pauto = null; prender();
  psync(); pfitBox(pbox([w.a, w.b]), true); }
function pSumOpen() { const r = pstats(plan.rooms).open[0]; if (!r) return; psel = { k: 'room', rid: r.id }; prender(); psync();
  pfitBox(pbox([r]), true); }
function pAct(a) { if (/^sc(new|view|flip|axis|depth|del)$/.test(a)) return scAction(a); const s = psel, r = s && proom(s.rid);
  if (ptrace && !['draw', 'traceclose', 'tracestop', 'fit'].includes(a)) pOutlineStop(true);
  if (r && r.measure && pMeasurePending(r) && ['door', 'win', 'delpt', 'addpt', 'twolen', 'diag', 'len', 'cont'].includes(
    a)) return pMeasureOpen(r, s.i);
  const f = { draw: pOutlineStart, numeric: pStartDraw, traceclose: () => pOutlineFinish(true), tracestop: () => pOutlineStop(false),
    measure: () => r && pMeasureOpen(r, s.i), sumpending: () => { const R = pstats(plan.rooms).pending[0]; if (R) pMeasureOpen(R);
    }, rect: pRect, fit: () => pfitAll(true), name: pName, thick: pThick, del: pDel, door: () => pOpen('d'), win: () => pOpen('w'),
    out: () => pFlip('out'), hinge: () => pFlip('hinge'), width: () => pChip('ow'), delpt: pDelPt, cont: pCont, twolen: pTwoLen, addpt:
      pAddPt, diag: pDiag, len: () => s && pChip('w:' + s.i),
    room: () => { if (r) { psel = { k: 'room', rid: r.id }; prender(); psync(); } }, fitroom: () => r && pfitBox(pbox([r]), true), clear:
      pClear, orient: openOrient, save: openSaveSheet,
    part: pPart, side: pSide, ex: pEx, sumov: pSumOv, sumopen: pSumOpen, kind: pKind, hgt: pHgt, share: openShare, note: pNoteStart,
      ntext: pNoteEdit }[a];
  if (f) f(); }

/* GZ-MOBILE:END plan-actions */
