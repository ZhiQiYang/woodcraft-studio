/* GZ-MOBILE:START plan-sharing — 分享圖片、列印與文字 */
/* ---------- 傳出去：整張圖畫成一張 PNG、或一段字（房間和坪數） ---------- */
/* 圖用 Canvas 2D 畫（字型用頁面裡內嵌的那兩套，先等它載好）；最大 2400×3200；不管畫面放大縮小，每個尺寸都寫 */
const PX = { W: 2400, H: 3200, M: 140, top: 124, kmax: 0.2 };
const pstamp = d => `${d.getFullYear()}/${two(d.getMonth() + 1)}/${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
const pimgName = d => `構作-平面-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}.png`;
function pfonts() { const cs = getComputedStyle(app); return { ui: (cs.getPropertyValue('--ui') || '').trim() || 'sans-serif', num: (
  cs.getPropertyValue('--num') || '').trim() || 'sans-serif' }; }
function pfontsReady() { const F = pfonts(); let L = []; try { L = ['700 34px ', '500 24px ', '600 24px '].flatMap(w =>
  [document.fonts.load(w + F.ui, '構作平面圖坪'), document.fonts.load(w + F.num, '0123456789,.')]); } catch (e) {}
  return Promise.race([Promise.all(L).catch(() => {}), new Promise(r => setTimeout(r, 1500))]); }
/* 每一間（圍好的、不是隔間牆）：名字（沒有名字寫「第 N 間」）、坪、m²、周長 */
function prows() { const ST = pstats(plan.rooms); return plan.rooms.filter(r => r.closed && !pisW(r) && !(r.measure && pMeasurePending(
  r))).map((r, k) => { const a = Math.abs(pA(r)), [pl, pn] = pperim(r);
  return { r, name: r.name || `第 ${k + 1} 間`, ping: ST.ping(r).toFixed(2), m2: r2(a / 1e6).toFixed(2), per: `${pl.toFixed(2)} m（扣門 ${
    pn.toFixed(2)} m）`, ex: !!r.ex }; }); }
function ptotal() { const ST = pstats(plan.rooms); return `合計 室內 ${ST.P.toFixed(2)} 坪（${ST.M.toFixed(2)} m²）${ST.xn ? `＋ ${ST.xlab} ${
  ST.XP.toFixed(2)} 坪` : ''}`; }
const pchainName = op => op.k === 'w' ? '窗' : op.dt === 'double' ? '雙開門' : pnmOp(op);
/* 畫在 cv 上，回傳畫上去的每一段字 */
let pexpB = null;  /* 最後一次畫的圖：字、門弧門片的位置（測試用） */
function pexpDraw(cv, now) { const TX = [], ST = pstats(plan.rooms), rs = plan.rooms, notes = plan.notes || [], d = now || new Date(), F =
  pfonts(), rows = prows();
  const wb = pouter(rs) || [0, 0, 3000, 3000], ob = wb.slice(); for (const n of notes) { ob[0] = Math.min(ob[0], n.x);
    ob[1] = Math.min(ob[1], n.y); ob[2] = Math.max(ob[2], n.x); ob[3] = Math.max(ob[3], n.y); }
  const bw = Math.max(ob[2] - ob[0], 600), bh = Math.max(ob[3] - ob[1], 600), M = PX.M, top = PX.top, rowH = 50, nH = 46;
  const extra = (ST.open.length ? 1 : 0) + (ST.pending.length ? 1 : 0) + (ST.warn.length ? 1 : 0), foot = 100 + extra * 40;
  let tN = rows.length, nN = notes.length; const lists = () => (tN ? 76 + tN * rowH + (tN < rows.length ? rowH : 0) : 0) + (nN ? 70 + nN *
    nH + (nN < notes.length ? nH : 0) : 0);
  while (PX.H - top - 2 * M - lists() - foot < 700 && (tN > 3 || nN > 3)) { if (tN >= nN) tN--; else nN--; }
  const k = Math.min(PX.kmax, (PX.W - 2 * M) / bw, (PX.H - top - 2 * M - lists() - foot) / bh);
  const CW = Math.round(clampN(bw * k + 2 * M, 1400, PX.W)), planH = Math.round(bh * k + 2 * M), CH = Math.min(PX.H, Math.round(top +
    planH + lists() + foot));
  cv.width = CW; cv.height = CH; const x = cv.getContext('2d');
  const ox = (CW - bw * k) / 2 - (ob[0] + ob[2] - bw) / 2 * k, oy = top + M - (ob[1] + ob[3] - bh) / 2 * k, X = v => ox + v * k, Y = v =>
    oy + v * k, P = q => [X(q[0]), Y(q[1])];
  const font = (w, sz, f) => { x.font = `${w} ${sz}px ${f}`; };
  const text = (t, px, py, o) => { o = o || {}; if (!o.raw) TX.push(t); x.save(); x.translate(px, py); if (o.a) x.rotate(o.a * Math.PI /
    180); x.textAlign = o.al || 'center'; x.textBaseline = 'middle'; font(o.w || 600, o.sz || 24, o.f || F.num);
    if (o.halo !== false) { x.lineWidth = o.hw || 7; x.strokeStyle = '#fff'; x.lineJoin = 'round'; x.strokeText(t, 0, 0);
      } x.fillStyle = o.c || '#23272b'; x.fillText(t, 0, 0); x.restore(); };
  const tw = (t, w, sz, f) => { font(w, sz, f); return x.measureText(t).width; };
  /* 字不疊在一起：寫過的字（OBt）、門弧門片和備註圓點（OBd）都記下來。put：放在 cands 裡第一個兩種都沒壓到的位置；
     都壓到就挑沒壓到字的；還是壓到字：must 就放第一個，不然不寫（離角這種算得出來的才會不寫） */
  const OBt = [], OBs = [], OBd = [], hit = (L, b) => L.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const tb = (t, px, py, o) => { const W = tw(t, o.w || 600, o.sz || 24, o.f || F.num), r = (o.a || 0) * Math.PI / 180, c = Math.abs(
    Math.cos(r)), s = Math.abs(Math.sin(r)), h = (o.sz || 24) * 1.1;
    return [px - c * W / 2 - s * h / 2 - 2, py - s * W / 2 - c * h / 2 - 2, px + c * W / 2 + s * h / 2 + 2, py + s * W / 2 + c * h / 2 + 2]; };
  const box = (pts, m) => [Math.min(...pts.map(q => q[0])) - m, Math.min(...pts.map(q => q[1])) - m, Math.max(...pts.map(q => q[0])) + m,
    Math.max(...pts.map(q => q[1])) + m];
  /* ex：另外要躲的（隔間牆） */
  const pick = (cands, bx, ex) => cands.find(p => { const B = bx(p); return !B.some(b => hit(OBt, b) || hit(OBd, b) || ex && hit(ex, b));
    }) || ex && cands.find(p => !bx(p).some(b => hit(OBt, b) || hit(ex, b))) || cands.find(p => !bx(p).some(b => hit(OBt, b)));
  const put = (t, cands, o, must, ex) => { const p = pick(cands, p => [tb(t, p[0], p[1], o)], ex) || (must ? cands[0] : null);
    if (!p) return false; OBt.push(tb(t, p[0], p[1], o)); OBs.push(t); text(t, p[0], p[1], o); return true; };
  const path = (pts, close) => { x.beginPath(); pts.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); if (close) x.closePath(); };
  const line = (pts, c, lw, dash) => { path(pts); x.strokeStyle = c; x.lineWidth = lw; x.setLineDash(dash || []); x.lineCap = 'round';
    x.stroke(); x.setLineDash([]); };
  const fill = (pts, c) => { path(pts, true); x.fillStyle = c; x.fill(); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, CW, CH);
  /* 抬頭 */
  text(`構作 平面圖 · ${pstamp(d)} · 室內淨尺寸 mm`, 56, 62, { al: 'left', w: 800, sz: 40, f: F.ui, halo: false });
  line([[56, 108], [CW - 56, 108]], '#c9ced3', 2);
  /* 地板、牆 */
  const RS = rs.map(r => ({ r, O: pOutline(r) }));
  for (const { r } of RS) if (r.closed && !pisW(r)) fill(r.pts.map(P), r.ex ? '#f4f1ea' : '#fbfbfa');
  for (const { O } of RS) { O.G.forEach((g, i) => { if (!g.L) return; if (!g.t) return line([P(g.A), P(g.B)], '#9aa1a8', 2, [8, 6]);
    fill([O.IA[i], O.IB[i], O.E[i], O.S[i]].map(P), '#2f3439'); });
    for (const t of O.extra) fill(t.map(P), '#2f3439'); }
  /* 門窗 */
  for (const { cut, jambs, dashed, door: D, frame, glass } of pOpenings(RS, 1 / k, P)) {
    if (cut) { fill(cut, '#fff'); for (const edge of jambs) line(edge, '#2f3439', 2, dashed ? [6, 4] : null); }
    if (D) {
      for (const a of D.arcs) {
        const c = P(a.c), A = P(a.a), B = P(a.b);
        OBd.push(box(pArcPoints(c, A, B, a.r, k), 2)); x.beginPath();
        x.arc(c[0], c[1], a.r * k, Math.atan2(A[1] - c[1], A[0] - c[0]), Math.atan2(B[1] - c[1], B[0] - c[0]), !pArcSweep(c, A, B));
        x.strokeStyle = '#8f969d'; x.lineWidth = 1.5; x.setLineDash([]); x.stroke();
      }
      for (const q of D.leaf) { const points = q.map(P); line(points, '#2f3439', 3.5); OBd.push(box(points, 3)); }
      if (D.arrow) {
        const [A, B] = D.arrow.map(P);
        OBd.push(box([A, B], 14)); line([A, B], '#2f3439', 2); line(pArrowHead(A, B, 12), '#2f3439', 2);
      }
    } else { for (const edge of frame) line(edge, '#2f3439', 1.5); line(glass, '#4f8fc9', 3); }
  }
  for (const n of notes) { const c = P([n.x, n.y]); OBd.push([c[0] - 26, c[1] - 26, c[0] + 26, c[1] + 26]); }
  /* 整張圖的總寬、總深（含牆） */
  if (!ST.pending.length) { const x0 = X(wb[0]), x1 = X(wb[2]), y0 = Y(wb[1]), y1 = Y(wb[3]), ly = y0 - 56, lx = x0 - 56, tk = (p, q) =>
    line([p, q], '#5f666d', 2);
    line([[x0, y0 - 10], [x0, ly - 10]], '#9aa1a8', 1.5); line([[x1, y0 - 10], [x1, ly - 10]], '#9aa1a8', 1.5);
      line([[x0, ly], [x1, ly]], '#5f666d', 2); tk([x0 - 8, ly + 8], [x0 + 8, ly - 8]); tk([x1 - 8, ly + 8], [x1 + 8, ly - 8]);
    put(fmt(wb[2] - wb[0]), [[(x0 + x1) / 2, ly - 22]], { w: 700, sz: 28 }, 1);
    line([[x0 - 10, y0], [lx - 10, y0]], '#9aa1a8', 1.5); line([[x0 - 10, y1], [lx - 10, y1]], '#9aa1a8', 1.5);
      line([[lx, y0], [lx, y1]], '#5f666d', 2); tk([lx - 8, y0 + 8], [lx + 8, y0 - 8]); tk([lx - 8, y1 + 8], [lx + 8, y1 - 8]);
    put(fmt(wb[3] - wb[1]), [[lx - 22, (y0 + y1) / 2]], { w: 700, sz: 28, a: -90 }, 1); }
  /* 隔間牆：牆長、房名都躲開 */
  const OBw = []; for (const { r, O } of RS) if (pisW(r)) O.G.forEach((g, i) => { if (g.L && g.t) for (const b of pquadBoxes([O.IA[i],
    O.IB[i], O.E[i], O.S[i]].map(P), 2)) OBw.push(Object.assign(b, { rid: r.id })); });
  /* 每面牆的長度（寫在牆裡面），有門窗的牆再往裡一行寫 離角／寬／離角 */
  for (const { r, O } of RS) O.G.forEach((g, i) => { if (!g.L) return; const sk = pskew(g), a = prot(g);
    { const t = r.measure && r.measure.values[i] == null ? '？' : `${r.measure && r.measure.auto.includes(i) ? '算出來的 ' : sk ? `斜 ${
      sk} · ` : ''}${fmt(g.L)}`, o = { a, sz: 24, w: 600 }, Lp = g.L * k, half = tw(t, 600, 24, F.num) / 2 + 6, at2 = (f, off) => [X(
      g.A[0] + g.ux * g.L * f) - g.ox * off, Y(g.A[1] + g.uy * g.L * f) - g.oy * off];
      /* 牆中間（裡面）；壓到門弧、別的字就沿著牆往兩頭挪，再不行寫到牆外面 */
      const cands = [at2(0.5, 22)]; for (const f of [0.3, 0.7, 0.15, 0.85]) if (Math.abs(f - 0.5) * Lp + half <= Lp / 2) cands.push(at2(f,
        22)); cands.push(at2(0.5, -(g.t * k + 22)));
      put(t, cands, o, 1, OBw.filter(b => b.rid !== r.id)); }
    const os = r.ops.filter(o => o.e === i).sort((p, q) => p.at - q.at); if (!os.length) return; const L = pLen(r, i), seg = []; let cur = 0;
    for (const op of os) { if (op.at - cur >= 1) seg.push([cur, op.at, fmt(op.at - cur), 0]); const hs = phgt(op);
      seg.push([op.at, op.at + op.w, `${pchainName(op)} ${fmt(op.w)}${hs ? ' · ' + hs : ''}`, 1]); cur = Math.max(cur, op.at + op.w); }
    if (L - cur >= 1) seg.push([cur, L, fmt(L - cur), 0]);
    const pt = (dd, off) => [X(g.A[0] + g.ux * dd) - g.ox * off, Y(g.A[1] + g.uy * dd) - g.oy * off], C0 = 50;
    line([pt(0, C0), pt(L, C0)], '#9aa1a8', 1.5); for (const dd of [0, ...seg.map(q => q[1])]) line([pt(dd, C0 - 7), pt(dd, C0 + 7)], '#5f666d', 2);
    let row = 0; for (const q of seg) { const t = q[2], wpx = (q[1] - q[0]) * k, need = tw(t, 600, 21, q[3] ? F.ui : F.num);
      row = need > wpx - 6 ? row + 1 : 0; const m = (q[0] + q[1]) / 2;
      /* 寫在尺寸線裡面那一行；壓到別的字、門片就再往裡一行，或寫到尺寸線外面；離角都壓到就不寫（門窗那段一定寫） */
      const sl = (q[1] - q[0]) / 2 - (need / 2 + 6) / k, r0 = C0 + 17 + (row % 3) * 26;  /* 段夠長：先在自己那段裡往兩頭挪 */
      const cands = [pt(m, r0)].concat(sl > 0 ? [pt(m - sl, r0), pt(m + sl, r0)] : [], [1, 2].map(j => pt(m, C0 + 17 + ((row + j) % 3) *
        26)), [pt(m, C0 - 17)]);
      put(t, cands, { a, sz: 21, w: q[3] ? 700 : 600, f: q[3] ? F.ui : F.num, c: q[3] ? '#1d5f8a' : '#3b4148' }, q[3]); } });
  /* 房名、坪數 */
  const rowOf = new Map(rows.map(q => [q.r, q]));
  /* 房名坪數：放不下就小字、拆兩行、只寫房名；整塊在房間裡、不壓字和圓點。都不行：小字房名放在壓最少的地方 */
  const LBX = [], ovA = (L, b) => L.reduce((a2, o) => a2 + Math.max(0, Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * Math.max(0,
    Math.min(b[3], o[3]) - Math.max(b[1], o[1])), 0);
  for (const { r } of RS) { const pending = r.measure && pMeasurePending(r), q = rowOf.get(r) || (pending ? {
    name: r.name || '房間' } : null); if (!q) continue; const c = plabel(r), nc = r.name ? '#23272b' : '#6a7178', ar = pending ? '尺寸未填完' :
    pArea(Math.abs(pA(r))), inn = ST.inside.get(r.id);
    const xl = sz => (r.ex ? [['（不算室內合計）', 600, sz, F.ui, '#6a7178']] : []).concat(inn ? [[`（含${inn.map(z => `${z.name || '一間'} ${ST.ping(
      z).toFixed(2)}`).join('、')}）`, 600, sz, F.ui, '#4a5157']] : []);
    const ch = [...q.name], h2 = Math.ceil(ch.length / 2), nm1 = sz => [[q.name, 700, sz, F.ui, nc]], nm2 = sz => ch.length >= 4 ?
      [[ch.slice(0, h2).join(''), 700, sz, F.ui, nc, 1], [ch.slice(h2).join(''), 700, sz, F.ui, nc, 1]] : null;
    const arL = (sz, x2) => [[ar, 500, sz, pending ? F.ui : F.num, '#3b4148']].concat(pending ? [] : xl(x2));
    const VS = [nm1(34).concat(arL(25, 21)), nm1(28).concat(arL(21, 19)), nm1(24).concat(arL(21, 19)), nm2(28) && nm2(28).concat(arL(21,
      19)), nm2(24) && nm2(24).concat(arL(21, 19)),
      nm1(34), nm1(28), nm1(24), nm2(28), nm2(24), nm1(20), nm2(20)].filter(Boolean);
    const bb = box(r.pts.map(P), 0), c0 = [X(c[0]), Y(c[1])];
    const lay = L2 => { const tot = L2.reduce((a2, l) => a2 + l[2] + 8, -8), mw = Math.max(...L2.map(l => tw(l[0], l[1], l[2], l[3])));
      return { L2, tot, mw,
      lb: p => { let yy = p[1] - tot / 2; return L2.map(l => { const b2 = tb(l[0], p[0], yy + l[2] / 2, { w: l[1], sz: l[2], f: l[3] });
        yy += l[2] + 8; return b2; }); },
      inR: p => [[p[0] - mw / 2, p[1] - tot / 2], [p[0] + mw / 2, p[1] - tot / 2], [p[0] + mw / 2, p[1] + tot / 2], [p[0] - mw / 2, p[1] +
        tot / 2]].every(z => pin([(z[0] - ox) / k, (z[1] - oy) / k], r.pts)) }; };
    const G = 14, grid = [c0]; for (let i = 0; i <= G; i++) for (let j = 0; j <= G; j++) grid.push([bb[0] + (bb[2] - bb[0]) * i / G,
      bb[1] + (bb[3] - bb[1]) * j / G]);
    grid.sort((m1, m2) => Math.hypot(m1[0] - c0[0], m1[1] - c0[1]) - Math.hypot(m2[0] - c0[0], m2[1] - c0[1]));
    const LY = VS.map(lay).filter(v => v.mw <= bb[2] - bb[0] - 8 && v.tot <= bb[3] - bb[1] - 8), cl = (v, p, d) => !v.lb(p).some(b2 =>
      hit(OBt, b2) || hit(OBw, b2) || d && hit(OBd, b2));
    let got = null;
    for (const d of [1, 0]) { for (const v of LY) { const p = grid.find(p2 => v.inR(p2) && cl(v, p2, d)); if (p) { got = [v, p]; break;
      } } if (got) break; }
    if (!got) { const v = [nm1(20), nm2(20)].filter(Boolean).map(lay).sort((m1, m2) => m1.mw - m2.mw)[0], C = grid.filter(v.inR);
      if (!C.length) C.push(c0);
      let bp = C[0], bo = Infinity; for (const p2 of C) { const o2 = v.lb(p2).reduce((a2, b2) => a2 + ovA(OBt, b2) + ovA(OBw, b2), 0);
        if (o2 < bo - 1e-6) { bo = o2; bp = p2; } } got = [v, bp]; }
    const [v, p] = got, B = v.lb(p); OBt.push(...B); LBX.push(...B); OBs.push(...v.L2.map(l => l[0])); let yy = p[1] - v.tot / 2;
    if (v.L2.some(l => l[5])) TX.push(q.name);  /* 房名拆成兩行：記整個房名 */
    for (const l of v.L2) { text(l[0], p[0], yy + l[2] / 2, { w: l[1], sz: l[2], f: l[3], c: l[4], raw: l[5] }); yy += l[2] + 8; } }
  /* 備註圓點：壓到房名就挪到旁邊，原位畫小點拉線 */
  const NB = []; notes.forEach((n, i) => { const c = P([n.x, n.y]), R = 21, bx = p => [p[0] - R - 3, p[1] - R - 3, p[0] + R + 3, p[1] +
    R + 3]; let at = c;
    if (hit(LBX, bx(c))) { const H = LBX.filter(b2 => pbbHit(b2, bx(c), 0)), u = box(H.flatMap(b2 => [[b2[0], b2[1]], [b2[2], b2[3]]]), 0), C = [];
      for (const p2 of [[c[0], u[1] - R - 6], [c[0], u[3] + R + 6], [u[0] - R - 6, c[1]], [u[2] + R + 6, c[1]], [u[0] - R - 6, u[1] - R -
        6], [u[2] + R + 6, u[1] - R - 6], [u[0] - R - 6, u[3] + R + 6], [u[2] + R + 6, u[3] + R + 6]]) C.push(p2);
      C.sort((m1, m2) => Math.hypot(m1[0] - c[0], m1[1] - c[1]) - Math.hypot(m2[0] - c[0], m2[1] - c[1]));
      at = C.find(p2 => !hit(LBX, bx(p2)) && !hit(NB, bx(p2)) && !hit(OBt, bx(p2))) || C.find(p2 => !hit(LBX, bx(p2))) || C[0];
      line([c, at], '#b4470d', 2); x.beginPath(); x.arc(c[0], c[1], 5, 0, Math.PI * 2); x.fillStyle = '#b4470d'; x.fill(); }
    NB.push(bx(at)); x.beginPath(); x.arc(at[0], at[1], R, 0, Math.PI * 2); x.fillStyle = '#b4470d'; x.fill(); x.lineWidth = 3;
      x.strokeStyle = '#fff'; x.stroke(); text(String(i + 1), at[0], at[1] + 1, { w: 800, sz: 24, c: '#fff', halo: false, raw: 1 }); });
  /* 比例尺 */
  { const m = [1, 2, 5, 10, 20, 50].find(v => v * 1000 * k >= 90) || 50, L = m * 1000 * k, bx = 56, by = top + planH - 40;
    x.fillStyle = '#23272b'; x.fillRect(bx, by - 7, L / 2, 14); x.fillStyle = '#fff'; x.fillRect(bx + L / 2, by - 7, L / 2, 14);
      x.lineWidth = 2; x.strokeStyle = '#23272b'; x.strokeRect(bx, by - 7, L, 14);
    text(`${m} m`, bx + L + 14, by, { al: 'left', w: 700, sz: 24 }); }
  /* 表：房間 / 坪 / m² / 周長（扣門） */
  let y = top + planH; const col = [56, Math.round(CW * 0.36), Math.round(CW * 0.52), Math.round(CW * 0.68)];
  if (tN) { line([[56, y], [CW - 56, y]], '#c9ced3', 2); y += 40; ['房間', '坪', 'm²', '周長（扣門）'].forEach((t, i) => text(t, col[i], y, {
    al: 'left', w: 800, sz: 26, f: F.ui, c: '#5f666d', halo: false })); y += 36;
    rows.slice(0, tN).forEach(q => { y += rowH / 2; text(q.name + (q.ex ? '（不算）' : ''), col[0], y, { al: 'left', w: 700, sz: 28, f: F.ui,
      halo: false }); text(`${q.ping} 坪`, col[1], y, { al: 'left', sz: 28, halo: false }); text(`${q.m2} m²`, col[2], y, {
      al: 'left', sz: 28, halo: false }); text(q.per, col[3], y, { al: 'left', sz: 26, halo: false }); y += rowH / 2; });
    if (tN < rows.length) { y += rowH / 2; text(`…還有 ${rows.length - tN} 間`, col[0], y, { al: 'left', sz: 26, f: F.ui, c: '#6a7178', halo:
      false }); y += rowH / 2; } }
  /* 備註的字 */
  if (nN) { y += 24; text('備註', 56, y + 14, { al: 'left', w: 800, sz: 28, f: F.ui, halo: false }); y += 46;
    notes.slice(0, nN).forEach((n, i) => { const cy = y + nH / 2; x.beginPath(); x.arc(74, cy, 17, 0, Math.PI * 2);
      x.fillStyle = '#b4470d'; x.fill(); text(String(i + 1), 74, cy + 1, { w: 800, sz: 20, c: '#fff', halo: false, raw: 1 });
      TX.push(n.text); let t = n.text; font(600, 28, F.ui); while (t.length > 1 && x.measureText(t).width > CW - 160) t = t.slice(0, -2) +
        '…'; text(t, 104, cy, { al: 'left', sz: 28, f: F.ui, halo: false, raw: 1 }); y += nH; });
    if (nN < notes.length) { text(`…還有 ${notes.length - nN} 個備註`, 104, y + nH / 2, { al: 'left', sz: 26, f: F.ui, c: '#6a7178', halo:
      false }); y += nH; } }
  /* 合計 */
  y += 20; line([[56, y], [CW - 56, y]], '#c9ced3', 2); y += 46; text(ptotal(), 56, y, { al: 'left', w: 800, sz: 34, f: F.ui, halo: false });
  if (ST.open.length) { y += 40; text(`（${ST.open.length} 間還沒圍起來，沒算）`, 56, y, { al: 'left', sz: 24, f: F.ui, c: '#6b4300', halo: false }); }
  if (ST.pending.length) { y += 40; text(`（${ST.pending.length} 間尺寸還沒填完，沒算）`, 56, y, { al: 'left', sz: 24, f: F.ui, c: '#6b4300', halo: false }); }
  if (ST.warn.length) { y += 40; text(`（有房間疊到了，重疊的沒算兩次）`, 56, y, { al: 'left', sz: 24, f: F.ui, c: '#6b4300', halo: false }); }
  pexpB = { t: OBt, s: OBs, d: OBd, lb: LBX, n: NB, w: OBw }; return TX; }
/* 做好的圖（打開「傳出去」就先開始做；點「傳圖片」時多半已經好了，直接交給分享，不會因為等太久被瀏覽器擋掉） */
let pimgJob = null, pimgV = null;
function pimgMake() { const sig = JSON.stringify(plan); if (pimgJob && pimgJob.sig === sig) return pimgJob.p; pimgV = null;
  const job = { sig }; job.p = pfontsReady().then(() => new Promise((res, rej) => { const d = new Date(), cv = document.createElement(
    'canvas'); pexpDraw(cv, d); const name = pimgName(d);
    const done = b => { if (!b) return rej(new Error('png')); let f = null; try { f = new File([b], name, { type: 'image/png' });
      } catch (e) {} const v = { cv, blob: b, file: f, name }; if (pimgJob === job) pimgV = v; res(v); };
    if (cv.toBlob) cv.toBlob(done, 'image/png'); else { try { const u = cv.toDataURL('image/png'), bin = atob(u.split(',')[1]), a =
      new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); done(new Blob([a], {
      type: 'image/png' })); } catch (e) { rej(e); } } }));
  pimgJob = job; return job.p; }
function openShare() { if (!plan.rooms.length) return toast('還沒有東西可以傳。'); pimgMake().catch(() => {});
  const opt = (a, icon, b, s2, cls) => `<button class="btn opt${cls || ''}" type="button" data-sh="${a}">${ic(icon)}<span><b>${
    b}</b><small>${s2}</small></span></button>`;
  openSheet('傳出去', `<div class="opts">${opt('img', 'share', '傳圖片', '整張圖：每面牆、門窗、房間坪數、合計，傳到 LINE 或存到相簿')}${opt('txt', 'text', '傳文字（房間和坪數）',
    '一間一行，加上合計')}${opt('file', 'save', '存成檔案', '「存檔」裡的那個：之後可以讀回來改')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-sh]'); if (!b) return; closeSheet(true); const a = b.dataset.sh;
    if (a === 'img') pshareImg(); else if (a === 'txt') pshareText(); else pexport(); }; }
function pshareImg() { const go = v => { const f = v.file;
    try { if (f && !inApp() && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) {
        navigator.share({ files: [f] }).then(() => toast('傳出去了。'), e => { if (!e || e.name !== 'AbortError') pimgShow(v); }); return; } } catch (e) {}
    pimgShow(v); };
  if (pimgV && pimgJob && pimgJob.sig === JSON.stringify(plan)) return go(pimgV);
  toast('圖做好就傳…', false, 4000); pimgMake().then(go, () => toast('圖做不出來，試試「傳文字」或截圖。'));
}
/* 不能直接分享（LINE 裡面、或瀏覽器沒有分享）：整張圖放大給人長按存起來 */
function pimgShow(v) { let u = ''; try { u = v.cv.toDataURL('image/png'); } catch (e) {}
  if (!u) return toast('圖做不出來，試試「傳文字」或截圖。');
  openSheet('傳圖片', `<p class="sv-note">長按圖片 →「加入照片」或「分享」</p><img class="pl-shot" src="${u}" alt="平面圖（${esc(v.name)}）">
    <div class="row2"><a class="btn pl-dl" href="${u}" download="${esc(
      v.name)}">下載圖片</a><button class="btn pri" type="button" data-x>關閉</button></div>`); sheet.className = 'full pl-shotsh'; }
function ptextLines() { return prows().map(q => `${q.name} ${q.ping} 坪（${q.m2} m²）${q.ex ? '（不算室內合計）' : ''}`).concat(plan.rooms.filter(
  r => r.measure && pMeasurePending(r)).map(r => `${r.name || '房間'}：尺寸還沒填完，沒算坪數`), [ptotal()]); }
function pshareText() { const t = ptextLines().join('\n');
  try { if (navigator.share) { navigator.share({ text: t }).then(() => toast('傳出去了。'), e => {
    if (!e || e.name !== 'AbortError') pcopyText(t); }); return; } } catch (e) {}
  pcopyText(t); }
function pcopyText(t, subject = '房間和坪數') { const show = () => { openSheet('傳文字',
  `<p class="sv-note">按「複製」，再貼到 LINE。</p><textarea id="svtx" readonly aria-label="${esc(subject)}">${esc(
  t)}</textarea><button class="btn pri wide" type="button" data-cp>複製</button>`);
    sheet.onclick = e => { if (!e.target.closest('[data-cp]')) return; const a = $('#svtx'); a.focus(); a.select();
      a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand('copy'); } catch (er) {
      } toast(ok ? '複製好了。' : '已經全部選起來了，按「拷貝」。'); }; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast(`${
    subject}複製好了，貼到 LINE 就可以。`), show); else show(); }

/* GZ-MOBILE:END plan-sharing */
