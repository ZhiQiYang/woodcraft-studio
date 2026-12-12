/* GZ-MOBILE:START plan-drawing — 平面尺寸配置、圖層與重繪 */
/* ---------- 畫圖 ---------- */
/* 字有多寬（px）：房名 15px 粗體、坪數 12px 數字字型；量一次記起來 */
const ptwC = new Map(); let ptwX = null, ptwF = null;
function ptw(t, k) { const key = k + '\u0001' + t; let w = ptwC.get(key); if (w != null) return w;
  w = ptwM(t, k); ptwC.set(key, w); return w; }
function ptwM(t, k) { let w;
  if (!ptwX) { try { ptwX = document.createElement('canvas').getContext('2d'); } catch (e) {} }
  if (!ptwF) { const cs = getComputedStyle(app); ptwF = [cs.getPropertyValue('--ui') || 'sans-serif', cs.getPropertyValue('--num') || 'sans-serif']; }
  const [ui, num] = ptwF;
  /* b 房名、c 黃色數字、s 數字前面的小字、其他：坪數 */
  const F = { b: [`700 15px ${ui}`, 15, 9], c: [`600 15px ${num}`, 15, 9], s: [`700 12px ${ui}`, 12, 7.5] }[k] || [`500 13px ${num}`, 13,
    7.5];  /* P7：數字前的小字 12px、坪數 13px */
  if (ptwX) { ptwX.font = F[0]; w = ptwX.measureText(t).width; }
  else w = [...t].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? F[1] : F[2]), 0);
  return w; }
/* 字型載入完成：只管數字用的字型（Rubik Num、Barlow），而且記下來的字重新量真的變寬變窄了，才清掉、下一格重畫一次 */
try { document.fonts.addEventListener('loadingdone', e => { if (e && e.fontfaces && !e.fontfaces.some(f => /Rubik Num|Barlow/.test(f.family))) return;
    if (page === 'sec') sask();  /* 剖面用實際 DOM 字寬；數字字型到齊後再排一次。 */
    let ch = false; for (const [key, w] of ptwC) { const i = key.indexOf('\u0001'); if (Math.abs(ptwM(key.slice(i + 1), key.slice(0, i)) -
      w) > 0.01) { ch = true; break; } }
    if (!ch) return; ptwC.clear(); if (page === 'plan' && pvR) { if (ppad && ppad.mode === 'measure') pMeasureFit(false); else pask(true);
      } }); } catch (e) {}
/* 沿著牆寫的字的角度：不會上下顛倒 */
function prot(g) { let a = Math.atan2(g.uy, g.ux) * 180 / Math.PI; if (a > 89.99) a -= 180; else if (a <= -90.01) a += 180;
  return Math.round(a * 10) / 10; }
/* 選到的房間，黃色數字放牆裡面還是外面：橫的那幾面看房間寬（夠寬、上下也放得下房名坪數），直的那幾面看房間高 */
function playout(r, s) { const xs = r.pts.map(q => q[0]), ys = r.pts.map(q => q[1]), iw = (Math.max(...xs) - Math.min(...xs)) * s, ih = (
  Math.max(...ys) - Math.min(...ys)) * s;
  const nmW = r.name ? ptw(r.name, 'b') : 0, arW = r.closed ? ptw(r.measure && pMeasurePending(r) ? '尺寸未填完' : pArea(Math.abs(pA(r))),
    'span') : 0, lw = Math.max(nmW, arW), lh = (r.name ? 19 : 0) + (r.closed ? 16 : 0);
  return { iw, ih, inH: iw >= 120 && ih >= Math.max(100, lh + 72), inV: ih >= 120 && iw >= Math.max(100, lw + 72) }; }
/* ---------- 平面牆尺寸線：純畫面配置 ---------- */
/* 所有距離都是 CSS px。只配置文字和尺寸線，不改房間、量測值、視角或復原紀錄。 */
function pDimUnion(rects) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const b of rects) if (b) { x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null; }
function pDimRect(x, y, w, h, a) { const t = (a || 0) * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)), hw = (c * w +
  s * h) / 2, hh = (s * w + c * h) / 2;
  return { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh }; }
function pDimOverlap(a, b, gap) { gap = (gap || 0) - 1e-7; return a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.y0 < b.y1 + gap && a.y1 > b.y0 - gap; }
function pDimInBounds(a, b) { return !b || a.x0 >= b.x0 - 0.01 && a.y0 >= b.y0 - 0.01 && a.x1 <= b.x1 + 0.01 && a.y1 <= b.y1 + 0.01; }
/* 線與矩形的實際相交，不用線的外接大矩形，避免斜牆誤擋整片空白。 */
function pDimHitsLine(rect, A, B, pad) { pad = (pad || 0) + 1e-7; const box = { x0: rect.x0 - pad, y0: rect.y0 - pad, x1: rect.x1 + pad,
  y1: rect.y1 + pad };
  let lo = 0, hi = 1; const dx = B[0] - A[0], dy = B[1] - A[1];
  for (const [p, q] of [[-dx, A[0] - box.x0], [dx, box.x1 - A[0]], [-dy, A[1] - box.y0], [dy, box.y1 - A[1]]]) {
    if (Math.abs(p) < 1e-10) { if (q < 0) return false; } else { const t = q / p; if (p < 0) lo = Math.max(lo, t);
      else hi = Math.min(hi, t); if (lo > hi) return false; }
  } return true; }
function pDimHitsRoom(rect, P) { if (!P || P.length < 3) return false;
  if ([[rect.x0, rect.y0], [rect.x1, rect.y0], [rect.x1, rect.y1], [rect.x0, rect.y1]].some(p => pin(p, P))) return true;
  for (let i = 0; i < P.length; i++) if (pDimHitsLine(rect, P[i], P[(i + 1) % P.length])) return true;
  return false; }
/* 文字分層後，引線也要避開別面的文字；端點不換牆，只把中段往最近的空隙繞。 */
function pDimLeaderRoute(A, B, obstacles) {
  const clear = P => P.slice(1).every((p, i) => obstacles.every(b => !pDimHitsLine(b, P[i], p, 1)));
  if (clear([A, B])) return [A, B];
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), u = [-dy / L, dx / L], dot = p => p[0] * u[0] + p[1] * u[1], at = dot(
    A), offsets = [];
  for (const b of obstacles) { const q = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(dot); offsets.push(Math.min(...q) -
    at - 3, Math.max(...q) - at + 3); }
  offsets.sort((a, b) => Math.abs(a) - Math.abs(b));
  for (const t of offsets) { const P = [A, [A[0] + u[0] * t, A[1] + u[1] * t], [B[0] + u[0] * t, B[1] + u[1] * t], B]; if (clear(P)) return P; }
  /* 平行繞到終點仍被擋：只包住直線遇到的字，越過後立即接回原線。 */
  const v = [dx / L, dy / L], point = (s, t) => [A[0] + v[0] * s + u[0] * t, A[1] + v[1] * s + u[1] * t];
  const boxes = obstacles.filter(b => pDimHitsLine(b, A, B, 1)).map(b => {
    const Q = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(p => { const x = p[0] - A[0], y = p[1] - A[1];
      return [x * v[0] + y * v[1], x * u[0] + y * u[1]]; });
    return { s0: Math.min(...Q.map(p => p[0])), s1: Math.max(...Q.map(p => p[0])), t0: Math.min(...Q.map(p => p[1])), t1: Math.max(
      ...Q.map(p => p[1])) }; });
  if (boxes.length > 1) boxes.push({ s0: Math.min(...boxes.map(b => b.s0)), s1: Math.max(...boxes.map(b => b.s1)), t0: Math.min(
    ...boxes.map(b => b.t0)), t1: Math.max(...boxes.map(b => b.t1)) });
  const candidates = []; for (const b of boxes) { const s0 = Math.max(0, b.s0 - 3), s1 = Math.min(L, b.s1 + 3);
    for (const t of [b.t0 - 3, b.t1 + 3]) candidates.push([A, point(s0, 0), point(s0, t), point(s1, t), point(s1, 0), B]); }
  const length = P => P.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
  candidates.sort((a, b) => length(a) - length(b)); return candidates.find(clear) || null; }
function pDimLayout(walls, options) { options = options || {}; const gap = options.gap == null ? 14 : options.gap, tick = 4, spacing = 1;
  const obstacles = options.obstacles || [], rooms = options.rooms || [], viewport = options.bounds || null, floor = options.floor;
  const W = walls.filter(w => w && w.A && w.B && Math.hypot(w.B[0] - w.A[0], w.B[1] - w.A[1]) > 0.001).map(w => {
    const dx = w.B[0] - w.A[0], dy = w.B[1] - w.A[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L], n0 = w.normal || [u[1], -u[0]], nl =
      Math.hypot(...n0) || 1;
    let a = Number.isFinite(w.a) ? w.a : Math.atan2(dy, dx) * 180 / Math.PI; if (a > 89.99) a -= 180; else if (a <= -90.01) a += 180;
    return Object.assign({}, w, { A: w.A.slice(), B: w.B.slice(), normal: [n0[0] / nl, n0[1] / nl], a, w: Math.max(1, w.w || 1), h:
      Math.max(1, w.h || 22), L, side: 1 });
  });
  const dimFor = (w, side) => { const n = w.normal, offset = side > 0 ? Math.max(0, w.thickness || 0) + gap : -gap;
    const shift = P => [P[0] + n[0] * offset, P[1] + n[1] * offset], A = shift(w.A), B = shift(w.B), mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const ticks = [A, B].map(P => [[P[0] - n[0] * tick, P[1] - n[1] * tick], [P[0] + n[0] * tick, P[1] + n[1] * tick]]);
    const lines = [[A, B], ...ticks], bounds = pDimUnion(lines.map(([a, b]) => ({ x0: Math.min(a[0], b[0]) - 1, y0: Math.min(a[1], b[1]) -
      1, x1: Math.max(a[0], b[0]) + 1, y1: Math.max(a[1], b[1]) + 1 })));
    return { A, B, mid, ticks, lines, wallA: w.A.slice(), wallB: w.B.slice(), normal: n.slice(), offset, bounds }; };
  /* 外移後用 2px 小步尋找第一個空位；固定大格距會讓短凹槽在窄機上越縮越散。 */
  const labelFor = (w, d, side, layer) => { const distance = layer ? w.h / 2 + 12 + (layer - 1) * 2 : 0;
    const x = d.mid[0] + w.normal[0] * side * distance, y = d.mid[1] + w.normal[1] * side * distance, labelBounds = pDimRect(x, y, w.w, w.h, w.a);
    const hw = Math.max(20, (labelBounds.x1 - labelBounds.x0) / 2), hh = Math.max(20, (labelBounds.y1 - labelBounds.y0) / 2), hitBounds =
      { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh };
    const leader = layer ? [[x - w.normal[0] * side * w.h / 2, y - w.normal[1] * side * w.h / 2], d.mid.slice()] : null;
    const leaderBounds = leader ? { x0: Math.min(leader[0][0], leader[1][0]), y0: Math.min(leader[0][1], leader[1][1]), x1: Math.max(
      leader[0][0], leader[1][0]), y1: Math.max(leader[0][1], leader[1][1]) } : null;
    return { x, y, layer, distance, inline: layer === 0, labelBounds, hitBounds, leader, bounds: pDimUnion([hitBounds, labelBounds,
      d.bounds, leaderBounds]) }; };
  const otherRooms = w => rooms.filter(r => r.rid !== w.rid && (r.points || r.pts));
  const centresConflict = (c, o) => (c.x > o.hitBounds.x0 - 0.01 && c.x < o.hitBounds.x1 + 0.01 && c.y > o.hitBounds.y0 - 0.01 && c.y <
    o.hitBounds.y1 + 0.01) ||
    (o.x > c.hitBounds.x0 - 0.01 && o.x < c.hitBounds.x1 + 0.01 && o.y > c.hitBounds.y0 - 0.01 && o.y < c.hitBounds.y1 + 0.01);
  const obstructed = (w, d, c) => { if (!pDimInBounds(pDimUnion([d.bounds, c.hitBounds]), viewport)) return true;
    return otherRooms(w).some(r => { const P = r.points || r.pts; return pDimHitsRoom(c.labelBounds, P) || d.lines.some(([A, B]) => {
      /* Thin segment bounds are exact for orthogonal rooms; diagonals also check the segment itself below. */
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if ([A, M, B].some(p => pin(p, P))) return true;
      return P.some((p, i) => { const q = P[(i + 1) % P.length], u = [B[0] - A[0], B[1] - A[1]], v = [q[0] - p[0], q[1] - p[1]], den =
        u[0] * v[1] - u[1] * v[0];
        if (Math.abs(den) < 1e-9) return false; const h = [p[0] - A[0], p[1] - A[1]], t = (h[0] * v[1] - h[1] * v[0]) / den, s = (h[0] *
          u[1] - h[1] * u[0]) / den; return t >= 0 && t <= 1 && s >= 0 && s <= 1; });
    }); }); };
  /* 外側本身被別間房或可見邊界擋住才改到內側。文字相撞只沿法線分層。 */
  /* w 已含文字左右各 3px 留白；不再加一次，避免窄機把放得下的字誤推到外層。 */
  for (const w of W) { const d = dimFor(w, 1), c = labelFor(w, d, 1, w.L >= w.w ? 0 : 1); if (obstructed(w, d, c)) w.side = -1; }
  let result = [];
  for (let pass = 0; pass <= W.length; pass++) { const D = W.map(w => dimFor(w, w.side)), done = [], order = W.map((w, i) => i).sort((a,
    b) => Math.abs(W[b].L - W[a].L) > 0.01 ? W[b].L - W[a].L : W[a].index - W[b].index); let retry = false;
    for (const wi of order) { const w = W[wi], d = D[wi], first = w.L >= w.w ? 0 : 1; let pick = null, soft = null, blockedOutside = false;
      for (let layer = first; layer <= 512; layer++) { const c = labelFor(w, d, w.side, layer); if (obstructed(w, d, c)) {
        if (w.side > 0) blockedOutside = true; continue; }
        /* 凹槽的外法線可能穿回同一房間；文字繼續往外走，不能只憑 side 認定已在房外。 */
        if (w.side > 0 && floor && pDimHitsRoom(c.labelBounds, floor)) continue;
        if (obstacles.some(b => pDimOverlap(c.labelBounds, b, spacing))) continue;
        if (done.some(o => pDimOverlap(c.labelBounds, o.labelBounds, spacing))) continue;
        if (D.some((other, oi) => oi !== wi && other.lines.some(([A, B]) => pDimHitsLine(c.labelBounds, A, B, spacing)))) continue;
        /* 透明數字按鈕也不能攔截別面牆的尺寸線；點在線上應始終選回那面牆。 */
        if (D.some((other, oi) => oi !== wi && pDimHitsLine(c.hitBounds, other.A, other.B, 1))) continue;
        if (done.some(o => centresConflict(c, o))) continue;
        /* 40px 透明點擊區也儘量分開；若空間不夠，仍優先保住看得到的數字和尺寸線。 */
        const touchConflict = done.some(o => pDimOverlap(c.hitBounds, o.hitBounds, 1));
        if (!soft) soft = c; if (!touchConflict) { pick = c; break; } if (layer >= soft.layer + 3) break;
      }
      pick = pick || soft;
      if (!pick && w.side > 0 && blockedOutside) { w.side = -1; retry = true; break; }
      /* 手動放大後可能兩側都超出畫面：回傳可追溯的外移位置，交給既有看全部／量測置中。 */
      if (!pick) { for (let layer = first; layer <= 1024; layer++) { const c = labelFor(w, d, w.side, layer);
          if (!(w.side > 0 && floor && pDimHitsRoom(c.labelBounds, floor)) && !done.some(o => pDimOverlap(c.labelBounds, o.labelBounds,
            spacing) || centresConflict(c, o)) && !obstacles.some(b => pDimOverlap(c.labelBounds, b, spacing)) && !D.some((other, oi) =>
            oi !== wi && (pDimHitsLine(c.hitBounds, other.A, other.B, 1) || other.lines.some(([A, B]) => pDimHitsLine(c.labelBounds, A, B,
            spacing))))) { pick = c; break; } }
      }
      if (!pick) pick = labelFor(w, d, w.side, 1025);
      const dim = Object.assign({}, d, { leader: pick.leader, bounds: pDimUnion([d.bounds, pick.leader ? {
        x0: Math.min(...pick.leader.map(p => p[0])), y0: Math.min(...pick.leader.map(p => p[1])), x1: Math.max(...pick.leader.map(p =>
        p[0])), y1: Math.max(...pick.leader.map(p => p[1])) } : null]) });
      const item = Object.assign({}, w, pick, { dim }); done.push(item);
    }
    if (!retry) { result = done.sort((a, b) => a.index - b.index); break; }
  }
  for (const c of result) { const d = c.dim; if (!d.leader) continue;
    d.leaderPath = pDimLeaderRoute(d.leader[0], d.leader[1], result.filter(o => o !== c).map(o => o.labelBounds).concat(obstacles)) || d.leader;
    const b = { x0: Math.min(...d.leaderPath.map(p => p[0])) - 1, y0: Math.min(...d.leaderPath.map(p => p[1])) - 1, x1: Math.max(
      ...d.leaderPath.map(p => p[0])) + 1, y1: Math.max(...d.leaderPath.map(p => p[1])) + 1 };
    d.bounds = pDimUnion([d.bounds, b]); c.bounds = pDimUnion([c.bounds, d.bounds]); }
  return { items: result, bounds: pDimUnion(result.map(c => c.bounds)) }; }
/* ---------- 平面牆尺寸線：純畫面配置結束 ---------- */

/* 畫布可用範圍：量測時上方沒有提示條；下方／右方的鍵盤及差尺寸的操作條都扣掉。 */
function pDimViewport() { const b = pvis(), measuring = ppad && ppad.mode === 'measure';
  if (measuring && (ppad.gap || ppad.warn) && bar.style.display === 'flex') b.y1 = Math.min(b.y1, bar.offsetTop - 8);
  return { x0: b.x0 + 8 + gutL(), y0: Math.max(b.y0 + 14, measuring ? 14 : 66), x1: b.x1 - 8 - gutR(), y1: b.y1 - (ppad ? 8 : pinB()) }; }
/* 同一份配置同時用於顯示和縮放。門窗保留原來的黃色三段；每面牆另有固定端點的尺寸線。 */
function pchips(v, options) { const sr = psel ? proom(psel.rid) : null; if (!sr || psel.k === 'section') return [];
  const s = v.s, X = x => v.ox + x * s, Y = y => v.oy + y * s, C = [], walls = [];
  const sop = psel.k === 'op' ? sr.ops.find(o => o.id === psel.oid) : null, sg = psg(sr);
  const wid = (t, sm) => ptw(t, 'c') + (sm ? ptw(sm, 's') + 4 : 0) + 14;  /* 左右 padding 5 + 2 的框 */
  for (let i = 0; i < nW(sr); i++) { const g = wGeo(sr, i, sg); if (!g.L || sop && sop.e === i) continue;
    const unknown = sr.measure && sr.measure.values[i] == null, auto = sr.measure && sr.measure.auto.includes(i), text = unknown ? '？' :
      fmt(g.L), sm = auto ? '算出來的' : '';
    const k = pskew(g);
    walls.push({ rid: sr.id, index: i, qc: 'w:' + i, A: [X(g.A[0]), Y(g.A[1])], B: [X(g.B[0]), Y(g.B[1])], normal: [g.ox, g.oy], thickness: g.t * s,
      a: prot(g), w: wid(text, sm || (k ? '斜 ' + k : '')) - 8, h: 22, unknown: !!unknown, warn: !!k, active: !!(ppad && ppad.mode ===
        'measure' && ppad.rid === sr.id && ppad.index === i),
      html: `${sm ? `<small>${sm}</small>` : k ? `<small>斜 ${k}</small>` : ''}${text}`, lab: `第 ${i + 1} 面牆 ${unknown ? '還沒填尺寸' : text + (
        auto ? '，算出來的，量一下對不對' : '')}，點一下${sr.measure ? '填尺寸' : '改長度'}` }); }
  /* 選到的門窗：牆上三段 [離角][寬][離角] */
  if (sop) { const g = wGeo(sr, sop.e, sg), L = pLen(sr, sop.e), a = sop.at, b = L - sop.at - sop.w, nm = sop.k === 'd' ? '門' : '窗';
    /* 三顆沿著牆排，彼此至少隔 6px（看字有多寬）；中間那顆不動，兩邊的往外推。推出牆的盡頭還不夠：那顆先不寫「離角」，再不夠中間那顆也不寫「門寬」 */
    const T = [fmt(a), fmt(sop.w), fmt(b)], S = ['離角', nm + '寬', '離角'], cw = sop.at + sop.w / 2;
    let w = [];
    const place = () => { w = T.map((t, k) => wid(t, S[k])); const ga = ((w[0] + w[1]) / 2 + 6) / s, gb = ((w[1] + w[2]) / 2 + 6) / s;
      return [Math.min(a / 2, cw - ga), Math.max(sop.at + sop.w + b / 2, cw + gb)]; }, outA = c => c + w[0] / 2 / s < 0, outB = c => c -
        w[2] / 2 / s > L;  /* 整顆都跑到牆的盡頭外面 */
    let [ca, cb] = place();
    if (outA(ca) || outB(cb)) { if (outA(ca)) S[0] = ''; if (outB(cb)) S[2] = ''; [ca, cb] = place(); if (outA(ca) || outB(cb)) {
      S[1] = ''; [ca, cb] = place(); } }
    /* 數字放在沒有門片的那一邊（往內開的門、窗：牆外面），手指點門片拖得動，不會點到數字 */
    const off = sop.k === 'd' && sop.out ? 23 : -(g.t * s + 23);
    const chip = (qc, d, t, sm, lab) => C.push({ qc, x: X(g.A[0] + g.ux * d) - g.ox * off, y: Y(g.A[1] + g.uy * d) - g.oy * off, a: prot(
      g), w: wid(t, sm), warn: false, html: (sm ? `<small>${sm}</small>` : '') + t, lab });
    chip('oa', ca, T[0], S[0], `${nm}離這頭的角 ${fmt(a)}，點一下改`); chip('ow', cw, T[1], S[1], `${nm}寬 ${fmt(sop.w)}，點一下改`);
      chip('ob', cb, T[2], S[2], `${nm}離那頭的角 ${fmt(b)}，點一下改`);
    /* 有記高度：寬度那顆再往外一格寫「H2100」「台 900」，點了改高度 */
    const hs = phgt(sop); if (hs) { const o2 = off > 0 ? off + 26 : off - 26; C.push({ qc: 'oh', x: X(g.A[0] + g.ux * cw) - g.ox * o2, y:
      Y(g.A[1] + g.uy * cw) - g.oy * o2, a: prot(g), w: wid(hs), warn: false, html: esc(hs), lab: `${nm}的高度 ${hs}，點一下改` }); } }
  pchipSpread(C);
  const bounds = options && Object.prototype.hasOwnProperty.call(options, 'bounds') ? options.bounds : pDimViewport();
  const rooms = plan.rooms.filter(r => r !== sr && r.closed).map(r => { const O = pOutline(r), points = [];
    for (let i = 0; i < O.S.length; i++) points.push([X(O.S[i][0]), Y(O.S[i][1])], [X(O.E[i][0]), Y(O.E[i][1])]);
    return { rid: r.id, points }; });
  const obstacles = C.map(c => pDimRect(c.x, c.y, c.w, 22, c.a));
  const floor = sr.closed ? sr.pts.map(q => [X(q[0]), Y(q[1])]) : null;
  return pDimLayout(walls, { bounds, rooms, obstacles, floor }).items.concat(C); }
/* 尺寸線與引線放在數字同一層，平移／縮放時一起走。只有透明的線段接手指，其餘空白仍交給畫布。 */
function pDimLines(C) { const f = n => Math.round(n * 100) / 100, path = S => S.map(([A, B]) => `M${f(A[0])} ${f(A[1])}L${f(B[0])} ${f(
  B[1])}`).join('');
  let out = ''; for (const c of C) { if (!c.dim) continue; const d = c.dim, color = c.active ? '#1f5fe0' : c.warn ? '#a35a00' : '#6a747e',
    dash = c.unknown ? ' stroke-dasharray="4 3"' : '';
    const leader = d.leader && (d.leaderPath || d.leader).map((p, i) => `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`).join('');
    out += `<g class="pl-wall-dim${c.active ? ' pl-measure-active' : ''}" data-rid="${c.rid}" data-wall-index="${c.index}" data-side="${
      c.side}" fill="none" stroke="${color}" stroke-width="1" pointer-events="none"><path class="pl-dim-baseline" d="${path([[d.A,
      d.B]])}"${dash}/><path class="pl-dim-ticks" d="${path(d.ticks)}"/>${d.leader ? `<path class="pl-dim-leader" d="${leader}"${
      dash}/>` : ''}<path class="pl-dim-hit" data-qc="${c.qc}" d="${path([[d.A,
      d.B]])}" stroke="transparent" stroke-width="14" pointer-events="stroke"/></g>`;
  } return out ? `<svg class="pl-dim-lines" style="pointer-events:none" aria-hidden="true">${out}</svg>` : ''; }
function pDimNumber(c, hot) { const f = n => Math.round(n * 100) / 100, b = c.hitBounds;
  return `<button type="button" class="pl-dim-num${c.warn ? ' pl-warn' : ''}${c.active ? ' pl-measure-active' : ''}${hot ||
    ''}" data-qc="${c.qc}" data-rid="${c.rid}" data-wall-index="${c.index}" data-layer="${c.layer}" aria-label="${c.lab}" style="left:${f(
    c.x)}px;top:${f(c.y)}px;width:${f(b.x1 - b.x0)}px;height:${f(b.y1 - b.y0)}px"><span class="pl-dim-value" style="width:${f(
    c.w)}px;transform:translate(-50%,-50%) rotate(${c.a}deg)">${c.html}</span></button>`; }
/* 短牆的兩條尺寸線可能靠很近：透明粗線相交時，以手指最近的細線選牆，不以 SVG 前後順序選。 */
function pDimPickLine(p, fallback) { let best = 7.01, qc = fallback;
  for (const c of pchips(pview)) { if (!c.dim) continue; const d = sdist([p.x, p.y], c.dim.A, c.dim.B)[0];
    if (d < best - 0.01 || Math.abs(d - best) <= 0.01 && c.qc === fallback) { best = d; qc = c.qc; }
  } return qc; }
/* 40px 的透明按鈕可以交疊，卻不能搶走別面看得到的數字。
   先用旋轉後的文字矩形判斷；只碰到透明範圍時，選離文字最近的那面。 */
function pDimPickNumber(p, fallback) { let best = Infinity, qc = fallback;
  for (const c of pchips(pview)) { if (!c.dim) continue; const b = c.hitBounds;
    if (p.x < b.x0 - 0.02 || p.x > b.x1 + 0.02 || p.y < b.y0 - 0.02 || p.y > b.y1 + 0.02) continue;
    const a = c.a * Math.PI / 180, dx = p.x - c.x, dy = p.y - c.y,
      x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a),
      d = Math.hypot(Math.max(0, Math.abs(x) - c.w / 2), Math.max(0, Math.abs(y) - c.h / 2));
    if (d < best - 0.01 || Math.abs(d - best) <= 0.01 && c.qc === fallback) { best = d; qc = c.qc; }
  } return qc; }
/* 尺寸線是固定 px 的間距，不能只量房間 mm 的外框。每次縮放都重排外側文字，整組放進鍵盤外。 */
function pDimFitView(r, v, bounds, maxScale, worldBox) { if (!r) return v || pview; const b = worldBox || pbox([r]), safe = bounds || pDimViewport();
  const z = { x0: safe.x0 + 0.5, y0: safe.y0 + 0.5, x1: safe.x1 - 0.5, y1: safe.y1 - 0.5 }, aw = Math.max(40, z.x1 - z.x0), ah = Math.max(
    40, z.y1 - z.y0);
  const first = Math.max(0.004, Math.min(maxScale || 0.5, aw / Math.max(1, b.x1 - b.x0), ah / Math.max(1, b.y1 - b.y0)));
  const boxAt = (t, limit) => pDimUnion([{ x0: t.ox + b.x0 * t.s, y0: t.oy + b.y0 * t.s, x1: t.ox + b.x1 * t.s, y1: t.oy + b.y1 * t.s },
    ...pchips(t, { bounds: limit }).map(c => c.bounds || pDimRect(c.x, c.y, c.w, 22, c.a))]);
  const center = (t, box) => ({ s: t.s, ox: t.ox + (z.x0 + z.x1 - box.x0 - box.x1) / 2, oy: t.oy + (z.y0 + z.y1 - box.y0 - box.y1) / 2 });
  let best = null;
  /* 外移的字不會跟著比例變小，分層也不是單調的；小步搜尋，避免跳過能保留清楚房型的比例。 */
  for (let s = first, k = 0; k < 90; k++) { const t = { s, ox: 0, oy: 0 }, box = boxAt(t, null), ratio = Math.min(aw / (box.x1 - box.x0),
    ah / (box.y1 - box.y0)), out = center(t, box);
    if (!best || ratio > best.ratio) best = { ratio, out };
    if (ratio >= 1 && pDimInBounds(boxAt(out, safe), z)) return out;
    if (s <= 0.004) break; s = Math.max(0.004, s * 0.96);
  }
  /* 極窄畫面外側放不下時，才讓配置器依實際邊界換到內側；重新驗證整組線、字及點擊區。 */
  for (let s = first, k = 0; k < 90; k++) { let t = { s, ox: (z.x0 + z.x1 - (b.x0 + b.x1) * s) / 2, oy: (z.y0 + z.y1 - (b.y0 + b.y1) * s) / 2 };
    for (let j = 0; j < 8; j++) { const box = boxAt(t, safe), ratio = Math.min(aw / (box.x1 - box.x0), ah / (box.y1 - box.y0));
      if (pDimInBounds(box, z)) return t; if (!best || ratio > best.ratio) best = { ratio, out: center(t, box) }; if (ratio < 1) break;
      const next = center(t, box); if (Math.abs(next.ox - t.ox) + Math.abs(next.oy - t.oy) < 0.05) break; t = next;
    }
    if (s <= 0.004) break; s = Math.max(0.004, s * 0.96);
  } return best ? best.out : v || pview; }
/* 黃色數字疊在一起（L 形房間凹進來的那個角，兩面短牆的數字靠得很近）：門窗的數字、長的牆的數字不動，
   短的那面牆的數字沿著自己的牆往遠離對方的那頭移；移到牆的盡頭還疊著，就改放到牆的另一邊 */
const pext = c => { const a = c.a * Math.PI / 180, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); return [cs * c.w / 2 + sn * 11,
  sn * c.w / 2 + cs * 11]; };
function pchipSpread(C) { const hit = (c, o) => { const [aw, ah] = pext(c), [bw, bh] = pext(o); return Math.abs(c.x - o.x) < aw + bw +
  2 && Math.abs(c.y - o.y) < ah + bh + 2; };
  const order = C.slice().sort((a, b) => (a.mv ? a.mv.L : 1e9) - (b.mv ? b.mv.L : 1e9)).reverse(), done = [];
  for (const c of order) { const o = done.find(o => hit(c, o)); if (o && c.mv) { const m = c.mv, x0 = c.x, y0 = c.y, dir = (o.x - x0) *
    m.ux + (o.y - y0) * m.uy > 0 ? -1 : 1, max = Math.max(0, m.L / 2);
      let ok = false;
      for (const [fx, fy] of [[0, 0], [m.fx, m.fy]]) { for (let k = 0; k <= max && !ok; k += 2) { c.x = x0 + fx + dir * k * m.ux;
        c.y = y0 + fy + dir * k * m.uy; ok = !done.some(o => hit(c, o)); } if (ok) break; }
      if (!ok) { c.x = x0; c.y = y0; } }
    done.push(c); }
  for (const c of C) delete c.mv; }
/* 黃色數字整顆都要在看得到的地方：離邊 8px、躲開最上面的提示（上面 66px）、躲開浮動工具盒。
   只管現在看得到一部分的數字和門窗的三段（放大看局部時，畫面外的牆不會把畫面拉遠）；先平移，不夠再拉遠 */
function pkeep(v) { if (!psel) return v; const z = pvis(), safe = pDimViewport(), L = safe.x0, R = safe.x1, T = safe.y0, B = safe.y1;
  const ext = c => c.bounds || pDimRect(c.x, c.y, c.w, 22, c.a); let need = null;
  for (let k = 0; k < 24; k++) { let C = pchips(v, { bounds: null }); if (!need) need = new Set(C.filter(c => { const b = ext(c);
    return /^o/.test(c.qc) || b.x1 > z.x0 && b.x0 < z.x1 && b.y1 > z.y0 && b.y0 < z.y1; }).map(c => c.qc));
    C = C.filter(c => need.has(c.qc)); if (!C.length) return v;
    const { x0, x1, y0, y1 } = pDimUnion(C.map(ext));
    if (x1 - x0 <= R - L && y1 - y0 <= B - T) { const dx = x0 < L ? L - x0 : x1 > R ? R - x1 : 0, dy = y0 < T ? T - y0 : y1 > B ? B - y1 : 0;
      return dx || dy ? { s: v.s, ox: v.ox + dx, oy: v.oy + dy } : v; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ns = Math.max(0.004, v.s * 0.85), f = ns / v.s; if (f >= 1) return v;
    v = { s: ns, ox: cx - (cx - v.ox) * f, oy: cy - (cy - v.oy) * f }; }
  return v; }
/* 選好東西之後：有黃色數字被切到，就把畫面移一下 */
function preveal(animate) { const t = pkeep(Object.assign({}, pview)); if (Math.abs(t.s - pview.s) > 1e-9 || Math.abs(t.ox - pview.ox) >
  0.5 || Math.abs(t.oy - pview.oy) > 0.5) pgo(t, animate !== false); }
/* 手指在動：pointermove 只記下狀態，排一次 requestAnimationFrame，一格畫面最多畫一次。
   平移、雙指縮放時不重畫：整張圖（#pcv 的 transform）和上面的字（一層 div）一起移、一起放大縮小，格線（<pattern>）跟著移；
   手指放開、或縮放差超過 15%（尺寸、房名一層一層收起來的級距）才整張重畫 */
let prq = 0, prqF = false, pvR = null, pWL = null, pPat = [], pN = 0, pBoot = 0;
function pask(full) { if (full) prqF = true; if (!prq) prq = requestAnimationFrame(pflush); }
function pflush() { prq = 0; const f = prqF; prqF = false; if (page !== 'plan') return; if (!f && pfastOK()) pfast(); else prender(); }
function pfastOK() { const R = pvR, k = R && pview.s / R.s; if (!R || !(k <= 1.15 && k >= 1 / 1.15) || W() !== R.w || VH() !== R.h ||
  !isFinite(pview.ox + pview.oy)) return false;
  const tx = pview.ox - k * R.ox, ty = pview.oy - k * R.oy;  /* 畫面四周多畫的那一圈快用完了（一次平移超過四成個畫面）：重畫 */
  return -tx / k >= -0.4 * R.w && (R.w - tx) / k <= 1.4 * R.w && -ty / k >= -0.4 * R.h && (R.h - ty) / k <= 1.4 * R.h; }
function pfast() { const R = pvR, v = pview, k = v.s / R.s, tx = v.ox - k * R.ox, ty = v.oy - k * R.oy, t = `translate(${tx} ${ty}) scale(${k})`;
  if (!planEl.classList.contains('pl-mv')) planEl.classList.add('pl-mv');
  pcv.style.transform = `translate(${tx}px,${ty}px) scale(${k})`; for (const q of pPat) q.setAttribute('patternTransform', t);
  if (pWL) pWL.style.transform = `translate(${tx}px,${ty}px) scale(${k})`; }
/* 選到的備註先試圓點四周，再往上下找空位，避開房名、面積、尺寸和其他備註。 */
function pntx(t, x, y, w, h, obstacles) {
  let e = 0; for (const c of t) e += /[\x20-\x7e]/.test(c) ? 9 : 14;
  const width = Math.min(220, w - 16, e + 22), height = 12 + 19 * Math.ceil(e / Math.max(1, width - 22));
  const left = clampN(x - width / 2, 8, w - 8 - width), top = 72, bottom = h - 40 - height;
  const free = ([l, u]) => l >= 8 && l + width <= w - 8 && u >= top && u <= bottom &&
    !obstacles.some(b => Math.abs(l + width / 2 - b.x) < width / 2 + b.hw + 3 && Math.abs(u + height / 2 - b.y) < height / 2 + b.hh + 3);
  const candidates = [[x + 23, y - height / 2], [x - 23 - width, y - height / 2]];
  for (let d = 23; d < h; d += 8) candidates.push([left, y + d], [left, y - d - height]);
  const [l, u] = candidates.find(free) || [left, Math.max(8, y < h / 2 ? bottom : top)];
  return `<div class="pl-ntx" style="left:${Math.round(l)}px;top:${Math.round(u)}px;transform:none;width:${width}px">${esc(t)}</div>`; }
function prender() { if (prq) { cancelAnimationFrame(prq); prq = 0; } prqF = false;
  if (pBoot) return;  /* 剛打開：等數字的字型好了才畫第一次（不然畫完字型一到又要重畫） */
  pN++; pQuick = !!PG && (PG.t === 'pinch' || PG.t === 'pan') && ppts.size > 0;
  const s = pview.s, ox = pview.ox, oy = pview.oy, X = x => ox + x * s, Y = y => oy + y * s, w = W(), h = VH();
  if (!(s > 0) || !isFinite(s + ox + oy)) { pview = pclamp({ s: clampN(Math.abs(s) || 0.1, 0.004, 1.5), ox: isFinite(ox) ? ox : 24, oy:
    isFinite(oy) ? oy : 80 }); return prender(); }
  const f1 = v => Math.round(v * 10) / 10, P = q => f1(X(q[0])) + ' ' + f1(Y(q[1])), poly = (Q, z) => 'M' + Q.map(P).join('L') + (z ? 'Z' : '');
  const sr = psel ? proom(psel.rid) : null, sop = sr && psel.k === 'op' ? sr.ops.find(o => o.id === psel.oid) : null;
  let sv = '', o = '', of = '';  /* o：跟著圖移的字（房名、數字、備註）；of：釘在畫面上的（合計、比例尺、空白卡片） */
  /* 格線：只在房間外面看得到（房間的地板蓋住它）。用 <pattern>：平移、縮放時跟著整張圖一起變 */
  const st = [100, 500, 1000, 5000].find(k => k * s >= 12) || 5000, mj = 1000 * s >= 12 ? 1000 : 5000;
  const gpat = (id, step, c) => { const T = f1(step * s * 1000) / 1000; return `<pattern id="${id}" patternUnits="userSpaceOnUse" x="${f1(
    ox)}" y="${f1(oy)}" width="${T}" height="${T}"><path d="M0.5 0V${T}M0 0.5H${T}" stroke="${
    c}" stroke-width="1" fill="none" shape-rendering="crispEdges"/></pattern>`; };
  const grid = `<defs>${st < mj ? gpat('pgm', st, '#e7eaed') : ''}${gpat('pgM', mj, '#d6dbe0')}</defs>${st < mj ?
    `<rect class="pl-grid" width="${w}" height="${h}" fill="url(#pgm)"/>` : ''}<rect class="pl-grid" width="${w}" height="${h}" fill="url(#pgM)"/>`;
  const RS = plan.rooms.map(r => ({ r, O: pOutline(r), A: pA(r) }));
  /* 離畫面很遠的房間不畫：四周各多畫半個畫面（平移、縮放時整張圖一起移，露出來的地方也有圖）；選到的那間一定畫 */
  const vx0 = (-w / 2 - ox) / s, vx1 = (1.5 * w - ox) / s, vy0 = (-h / 2 - oy) / s, vy1 = (1.5 * h - oy) / s, mg = 80 / s;
  const RV = RS.filter(q => { if (q.r === sr) return true; const b = pbb(q.O.S.concat(q.O.E, q.r.pts)); return b[2] + mg >= vx0 && b[0] -
    mg <= vx1 && b[3] + mg >= vy0 && b[1] - mg <= vy1; });
  for (const { r } of RV) if (r.closed) sv += `<path d="${poly(r.pts, 1)}" fill="${r === sr ? '#eef3fe' : '#fff'}"/>`;
  /* 牆：實心深灰；選中房間尚未量的牆先畫虛線，淡色帶仍交代牆厚。 */
  for (const { r, O } of RV) { O.G.forEach((g, i) => { const on = r === sr && psel.k === 'wall' && psel.i === i, c = on ? '#1f5fe0' : '#2f3439';
      if (r === sr && r.measure && r.measure.values[i] == null) sv += `${g.t ? `<path d="${poly([O.IA[i], O.IB[i], O.E[i], O.S[i]],
        1)}" fill="${c}" fill-opacity=".12"/>` : ''}<path class="pl-measure-wall" data-wall-index="${i}" d="${poly([g.A,
        g.B])}" stroke="${c}" stroke-width="${on ? 2.5 : 2}" stroke-dasharray="5 4" fill="none"/>`;
      else if (!g.t) sv += `<path class="pl-nowall" d="${poly([g.A, g.B])}" stroke="${on ? '#1f5fe0' : '#9aa1a8'}" stroke-width="${on ?
        2 : 1}" stroke-dasharray="4 3" fill="none"/>`;
      else if (g.t * s < 1.5) sv += `<path d="${poly([g.A, g.B])}" stroke="${c}" stroke-width="1.5" fill="none"/>`;
      else sv += `<path d="${poly([O.IA[i], O.IB[i], O.E[i], O.S[i]], 1)}" fill="${c}" stroke="${c}" stroke-width=".6" stroke-linejoin="round"/>`; });
    for (const tr of O.extra) sv += `<path d="${poly(tr, 1)}" fill="#2f3439" stroke="#2f3439" stroke-width=".6"/>`; }
  /* 門窗：畫在所有的牆後面，鄰居重疊的那道牆也一起挖開 */
  const segment = ([a, b]) => `M${a}L${b}`;
  for (const { op, cut, jambs, dashed, door: D, frame, glass } of pOpenings(RV, 0.5 / s, P)) {
    const on = op === sop, c = on ? '#1f5fe0' : '#2f3439';
    if (cut) sv += `<path d="M${cut.join('L')}Z" fill="#fff"/><path${dashed ? ' class="pl-jamb" stroke-dasharray="3 2"' : ''
      } d="${jambs.map(segment).join('')}" stroke="${c}" stroke-width="${dashed ? 1.5 : 1}"/>`;
    if (D) {
      const lc = on ? '#1f5fe0' : '#8f969d', arcs = D.arcs.map(a => {
        const R = f1(a.r * s);
        return `<path class="pl-arc" d="M${P(a.a)}A${R} ${R} 0 0 ${+pArcSweep(a.c, a.a, a.b)} ${P(a.b)}" stroke="${lc}" stroke-width="1" fill="none"/>`;
      }).join('');
      let ar = '';
      if (D.arrow) {
        const [A, B] = D.arrow.map(q => [X(q[0]), Y(q[1])]), xy = q => f1(q[0]) + ' ' + f1(q[1]);
        ar = `<path class="pl-arrow" d="M${xy(A)}L${xy(B)}M${pArrowHead(A, B, 7).map(xy).join('L')}" stroke="${lc}" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      sv += `<g class="pl-door" data-oid="${op.id}" data-dt="${op.dt || ''}">${arcs}${D.leaf.map(q => `<path class="pl-leaf" d="M${P(
        q[0])}L${P(q[1])}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`).join('')}${ar}</g>`;
    } else sv += `<g class="pl-win"><path d="${frame.map(segment).join('')}" stroke="${c}" stroke-width="1"/><path d="${
      segment(glass)}" stroke="${on ? '#1f5fe0' : '#4f8fc9'}" stroke-width="1.5"/></g>`;
  }
  /* 兩間疊到（不是整間在別間裡面）：疊到的地方、牆壓到別間地板的地方畫琥珀色斜線 */
  const ST = pstats(plan.rooms); if (povR !== plan.rooms) { povR = plan.rooms; povSeen = null; } if (!povSeen) povSeen = new Set(
    ST.warn.map(w => w.key));
  /* 斜線自己算（每一塊都是凸的）：x+y 每 9px 一條，各塊的線對得上 */
  if (ST.warn.length) { sv += '<g class="pl-ovl">'; let nL = 0;
    for (const w of ST.warn) for (const q of w.pieces.concat(w.band)) { const Q = q.map(p => [X(p[0]), Y(p[1])]), sm = Q.map(p => p[0] +
      p[1]); let d = '';
      for (let k = Math.ceil(Math.min(...sm) / 9) * 9; k <= Math.max(...sm) && nL < 4000; k += 9) { const hit = [];
        for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], fa = a[0] + a[1] - k, fb = b[0] + b[1] - k;
          if (fa * fb <= 0 && fa !== fb) { const t = fa / (fa - fb); hit.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
        if (hit.length >= 2) { hit.sort((m, n) => m[0] - n[0]); const A = hit[0], B = hit[hit.length - 1];
          d += `M${f1(A[0])} ${f1(A[1])}L${f1(B[0])} ${f1(B[1])}`; nL++; } }
      sv += `<path d="${poly(q, 1)}" fill="rgba(255,176,32,.3)"/>${d ? `<path d="${d}" stroke="#d98200" stroke-width="2.5" fill="none"/>` : ''}`; }
    sv += '</g>'; }
  /* 尺寸、房名：拉遠就一層一層收起來；選到的房間尺寸變成可以點的黃色數字 */
  const kx = pkx && sheet.style.display === 'flex' && pkx.el === sheet.firstElementChild ? pkx : null;
  const pair = kx && kx.el._ring;
  const lay = sr ? playout(sr, s) : null, LB = [], DM = [], CH = pair ? [] : pchips(pview), PWS = [];
  for (const { r, O } of RS) if (pisW(r)) O.G.forEach((g, i) => { if (g.L) PWS.push(...psegs([O.IA[i], O.IB[i], O.E[i], O.S[i]])); });
  /* 牆的尺寸要躲：隔間牆、隔間牆上的門 */
  const POB = []; for (const { r, O } of RV) if (pisW(r)) { O.G.forEach((g, i) => { if (g.L) for (const b of pquadBoxes([O.IA[i], O.IB[i],
    O.E[i], O.S[i]].map(q => [X(q[0]), Y(q[1])]), 2)) POB.push(Object.assign(b, { rid: r.id })); });
    for (const op of r.ops) { const g = O.G[op.e]; if (g && op.k === 'd') { const b = pdoorPts(g, op).map(q => [X(q[0]), Y(q[1])]);
      if (b.length) POB.push(Object.assign(pbb(b), { rid: r.id, door: 1 })); } } }
  for (const { r, O, A } of RV) { const b = pbox([Object.assign({}, r, { t: [0] })]), size = Math.min(b.x1 - b.x0, b.y1 - b.y0) * s, isSel = r === sr;
    const lvl = isSel || !r.closed ? 3 : size >= 120 ? 3 : size >= 60 ? 2 : size >= 28 ? 1 : 0;
    const xs = r.pts.map(q => q[0]), ys = r.pts.map(q => q[1]), iw = (Math.max(...xs) - Math.min(...xs)) * s, ih = (Math.max(...ys) -
      Math.min(...ys)) * s;
    /* 房名、坪數放得下才寫：先收掉左右兩面牆的尺寸，再收坪數，最後只剩房名（再不行就寫小字或不寫）。選到的房間：名字、坪數都寫 */
    let sideD = lvl === 3 && !isSel, tbD = sideD, LL = null;
    /* 操作剖面線時，這間的中央資訊暫時讓開切線；回選房間即恢復。牆、門窗與其他房間照常畫。 */
    if (!(isSel && (psel.k === 'section' || pair)) && r.closed && lvl && (r.name || lvl >= 2)) { const c = plabel(r), pending = r.measure && pMeasurePending(r),
      ar = pending ? '尺寸未填完' : pArea(Math.abs(A)), nmW = r.name ? ptw(r.name, 'b') : 0, arW = ptw(ar, 'span');
      let showA = lvl >= 2, sm = lvl === 1;
      const lh = () => (r.name ? 19 : 0) + (showA ? 16 : 0), need = () => Math.max(nmW, showA ? arW : 0);
      if (sideD) { if (need() > iw - 52) sideD = false;
        if (showA && arW > iw - 8) { showA = false; sideD = need() <= iw - 52; }
        if (lh() > ih - 52) { if (showA && r.name && 19 <= ih - 52) showA = false; else tbD = false; } }
      const side = isSel ? (lay.inV ? 36 : 4) : sideD ? 26 : 4, top = isSel ? (lay.inH ? 36 : 4) : tbD ? 26 : 4;
      if (showA && !isSel && (arW > iw - 2 * side || lh() > ih - 2 * top)) showA = false;
      let nm = !!r.name; if (nm && nmW > iw - 2 * side) { sm = true; if (!isSel && nmW * 12 / 15 > iw - 2 * side) nm = false; }
      LL = { c, ar, nmW, arW, showA, sm, nm, pending }; }
    /* 沒選到的房間：每面牆的尺寸（寫在牆裡面） */
    const dm0 = DM.length;
    if (!isSel) O.G.forEach((g, i) => { if (!g.L) return; const k = pskew(g), sd = Math.abs(g.uy) > Math.abs(g.ux);
      if (lvl === 3 && g.L * s >= 48 && (sd ? sideD : tbD)) { const t = r.measure && r.measure.values[i] == null ? '？' : `${r.measure &&
        r.measure.auto.includes(i) ? '算出來的 ' : k ? `斜 ${k} · ` : ''}${fmt(g.L)}`, a = prot(g), ra = a * Math.PI / 180, tw = ptw(t,
        'span') / 2 + 2, cs = Math.abs(Math.cos(ra)), sn = Math.abs(Math.sin(ra)), hw = cs * tw + sn * 8, hh = sn * tw + cs * 8;
        /* 壓到隔間牆或門：沿著牆挪 */
        const ob = POB.filter(b => b.rid !== r.id || b.door), Lp = g.L * s, at = f => [X(g.A[0] + (g.B[0] - g.A[0]) * f) - g.ox * 14, Y(
          g.A[1] + (g.B[1] - g.A[1]) * f) - g.oy * 14];
        const fr = !ob.length ? 0.5 : [0.5, 0.3, 0.7, 0.15, 0.85].filter(f => Math.abs(f - 0.5) * Lp + tw + 4 <= Lp / 2).find(f => {
          const [x, y] = at(f); return !ob.some(b => x - hw < b[2] && x + hw > b[0] && y - hh < b[3] && y + hh > b[1]);
          }), q = at(fr == null ? 0.5 : fr);
        const cx = f1(q[0]), cy = f1(q[1]);
        DM.push({ x: cx, y: cy, wx: (q[0] - ox) / s, wy: (q[1] - oy) / s, L: g.L, hw, hh, h: `<text class="pl-dim${k ? ' pl-bad' :
          ''}" x="${cx}" y="${cy}" transform="rotate(${a} ${cx} ${cy})">${t}</text>` }); } });
    if (LL) { let { c, showA, sm, nm } = LL; const { ar, nmW, arW, pending } = LL;
      /* L 形、凹字形：房名坪數放在最寬敞的地方，整塊不碰到牆（也盡量不蓋到尺寸、選到時的黃色數字）；放不下先收坪數，再寫小字 */
      /* 房間裡有隔間牆：房名坪數也躲開它 */
      /* 備註的圓點也躲開（28px 再留一點） */
      const bb = pbb(r.pts), nob = (plan.notes || []).filter(n => n.x > bb[0] && n.x < bb[2] && n.y > bb[1] && n.y < bb[3] && pin([n.x,
        n.y], r.pts)).map(n => ({ wx: n.x, wy: n.y, hw: 19, hh: 19 }));
      const pw = PWS.filter(q => Math.max(q[0], q[2]) > bb[0] && Math.min(q[0], q[2]) < bb[2] && Math.max(q[1], q[3]) > bb[1] && Math.min(
        q[1], q[3]) < bb[3]), onlyN = nob.length && !pw.length;
      const pob = pw.concat(nob.length ? pobsBoxes(nob, pview) : []), cvx = pconvex(r), ob0 = pob.length ? pob : null;
      if ((!cvx || ob0) && (nm || showA)) { const m = isSel ? 8 : 4, ob = (isSel ? pobsChips(CH, pview) : pobsBoxes(DM.slice(dm0),
        pview)).concat(pob);
        /* 有備註時，選到的房間下面多寫的那幾行（周長、外）也算進去，整塊躲開圓點 */
        const xw = nob.length && isSel && !pisW(r) ? ptw(pperimT(r), 'span') : 0;
        const bx = (a, k, x) => [Math.max(nm ? nmW * (k ? 12 / 15 : 1) : 0, a ? arW : 0, x ? xw : 0) + 2 * m, (nm ? k ? 15 : 19 : 0) + (
          a ? 16 : 0) + (x ? 17 * (a ? 2 : 1) : 0) + 2 * m];
        /* 只有備註要躲：先試整塊（含周長）、再試不含、再試小字，都要躲開黃色數字、尺寸和圓點；都放不下就用小字放在最空的地方（不為了躲圓點去壓黃色數字） */
        const tries = []; if (onlyN) { if (showA) { if (xw) tries.push([1, sm, ob, 1]); tries.push([1, sm, ob]);
          if (!sm) tries.push([1, 1, ob]); } if (nm) tries.push([0, sm, ob]); if (nm && !sm) tries.push([0, 1, ob]); }
        else if (ob0) { if (showA) tries.push([1, sm, ob], [1, sm, ob0]); if (nm) tries.push([0, sm, ob], [0, sm, ob0]);
          }  /* 有隔間牆：坪數優先（尺寸壓到就不寫那個尺寸） */
        else for (const o2 of [ob, ob0]) { if (showA) tries.push([1, sm, o2]); if (nm) tries.push([0, sm, o2]); }
        if (nm && !sm && !onlyN) tries.push([0, 1, ob0]);
        let got = null; for (const [a, k, o2, x2] of tries) { const [w2, h2] = bx(a, k, x2), q = plabelAt(r, w2, h2, s, o2); if (q.fit) {
          got = [a, k, q.c]; break; } }
        if (got) { showA = !!got[0]; sm = !!got[1]; c = got[2]; }
        else if (onlyN) { sm = sm || nm; c = plabelAt(r, ...bx(showA, sm), s, ob).c; }
        else if (isSel) { if (nm) showA = false; sm = sm || nm; c = plabelAt(r, ...bx(showA, sm), s, ob0).c; }
        else if (cvx) { /* 凸的房間放不下：照原本的位置寫 */ }
        else nm = showA = false; }
      /* 整間在這間裡面的（衣櫃）：寫「（含衣櫃 0.36）」；選到的房間多一行外面量的大小（含牆） */
      const inn = showA && ST.inside.get(r.id), xtra = [];
      if (inn) xtra.push(`（含${inn.map(q => `${q.name || '一間'} ${ST.ping(q).toFixed(2)}`).join('、')}）`);
      if (isSel && !pisW(r) && !pending) xtra.push(pperimT(r));  /* 周長（扣門）：踢腳板、線板照長度算 */
      if (isSel && showA && !pending) { const bb = pbb(O.S.concat(O.E, r.pts));
        xtra.push(`外 ${fmt(bb[2] - bb[0])} × ${fmt(bb[3] - bb[1])}`); }
      /* 多寫的那幾行會壓到黃色數字（小房間）：先拿掉「外」那一行，再拿掉「周長」，最後拿掉「含」 */
      const lbx = () => ({ x: X(c[0]), y: Y(c[1]), hw: Math.max(nm ? nmW * (sm ? 12 / 15 : 1) : 0, showA ? arW : 0, ...xtra.map(t => ptw(
        t, 'span'))) / 2 + 6, hh: ((nm ? sm ? 15 : 19 : 0) + (showA ? 16 : 0) + (nm && showA ? 1 : 0) + 17 * xtra.length) / 2 + 2 });
      const hitsChip = b => CH.some(ch => { const [aw, ah] = pext(ch); return Math.abs(ch.x - b.x) < aw + b.hw && Math.abs(ch.y - b.y) < ah +
        b.hh; });
      const lhit = b => hitsChip(b) || (plan.notes || []).some(n => Math.abs(X(n.x) - b.x) < 15 + b.hw && Math.abs(Y(n.y) - b.y) < 15 + b.hh);
      while (isSel && xtra.length && lhit(lbx())) { const k = xtra.length - 1;  /* 周長那一行太寬：先拆成兩行（周長／扣門），還是壓到才拿掉 */
        if (/^周長 .*（扣門/.test(xtra[k])) { const m = xtra[k].match(/^(周長 \S+ m)(（.*）)$/); xtra.splice(k, 1, m[1], m[2]); continue; } xtra.pop(); }
      /* 凹房或警告條讓位置不夠時，保留可點的尺寸，依序讓出狀態和房名。 */
      if (isSel && pending && hitsChip(lbx())) { showA = false; if (nm && hitsChip(lbx())) nm = false; }
      if (nm || showA) { o += `<div class="pl-lab${sm ? ' pl-sm' : ''}" style="left:${f1(X(c[0]))}px;top:${f1(Y(c[1]))}px">${nm ? `<b>${
        esc(r.name)}</b>` : ''}${showA ? `<span>${ar}</span>` : ''}${xtra.map(t => `<span class="pl-x">${esc(t)}</span>`).join('')}</div>`;
        /* 房名坪數佔的地方（L 形房間凹進來那兩面的尺寸會落在這裡面） */
        LB.push(lbx()); } } }
  /* 牆的尺寸壓到房名坪數（L 形、凹字形房間凹進來的那幾面）、或兩個尺寸疊在一起（凹進來的那個角）：那個尺寸就不寫（長的牆先寫） */
  const DW = []; for (const d of DM.slice().sort((a, b) => b.L - a.L)) if (!LB.some(b => Math.abs(b.x - d.x) < b.hw + d.hw && Math.abs(
    b.y - d.y) < b.hh + d.hh) && !DW.some(e => Math.abs(e.x - d.x) < e.hw + d.hw && Math.abs(e.y - d.y) < e.hh + d.hh)) DW.push(d);
  for (const d of DM) if (DW.includes(d)) sv += d.h;
  /* 沒選東西：整張圖外面量的總寬、總深（含牆），畫在牆的外面 */
  if (!sr && !ppad && !pstart && !pnotePick && !ptrace && !plan.rooms.some(r => r.measure && pMeasurePending(r))) { const ob = pouter(plan.rooms);
    if (ob && plan.rooms.some(r => r.closed)) { const x0 = f1(X(ob[0])), x1 = f1(X(ob[2])), y0 = f1(Y(ob[1])), y1 = f1(Y(ob[3])), ly = f1(
      y0 - 18), lx = f1(x0 - 18), tw = fmt(ob[2] - ob[0]), th = fmt(ob[3] - ob[1]);
      if (psel && psel.k === 'note') {
        DW.push({ x: (x0 + x1) / 2, y: ly - 9, hw: tw.length * 5, hh: 10 }, { x: lx - 9, y: (y0 + y1) / 2, hw: 10, hh: th.length * 5 });
      }
      let d = ''; if (x1 - x0 >= 40) d += `M${x0} ${f1(y0 - 6)}V${f1(ly - 6)}M${x1} ${f1(y0 - 6)}V${f1(ly - 6)}M${x0} ${ly}H${x1}M${f1(
        x0 - 4)} ${f1(ly + 4)}L${f1(x0 + 4)} ${f1(ly - 4)}M${f1(x1 - 4)} ${f1(ly + 4)}L${f1(x1 + 4)} ${f1(ly - 4)}`;
      if (y1 - y0 >= 40) d += `M${f1(x0 - 6)} ${y0}H${f1(lx - 6)}M${f1(x0 - 6)} ${y1}H${f1(lx - 6)}M${lx} ${y0}V${y1}M${f1(lx - 4)} ${f1(
        y0 + 4)}L${f1(lx + 4)} ${f1(y0 - 4)}M${f1(lx - 4)} ${f1(y1 + 4)}L${f1(lx + 4)} ${f1(y1 - 4)}`;
      if (d) sv += `<g class="pl-all"><path d="${d}" stroke="#6a7178" stroke-width="1" fill="none"/>${x1 - x0 >= 40 ?
        `<text class="pl-odim" data-k="w" x="${f1((x0 + x1) / 2)}" y="${f1(ly - 9)}">${tw}</text>` : ''}${y1 - y0 >= 40 ?
        `<text class="pl-odim" data-k="h" x="${f1(lx - 9)}" y="${f1((y0 + y1) / 2)}" transform="rotate(-90 ${f1(lx - 9)} ${f1((y0 + y1) /
        2)})">${th}</text>` : ''}</g>`; } }
  /* 備註：編號圓點（可以拖）；選到的那個旁邊寫字 */
  /* 選到的字最後畫（不被圓點蓋） */
  /* 圓點壓到房名：挪到旁邊，原位畫小點拉線（拖著的不挪） */
  let ntx = ''; const NB = [], lbHit = (x, y) => LB.some(l => Math.abs(l.x - x) < l.hw + 15 && Math.abs(l.y - y) < l.hh + 15);
  (plan.notes || []).forEach((n, k) => { const on = psel && psel.k === 'note' && psel.nid === n.id, x0 = X(n.x), y0 = Y(n.y); let mx = x0, my = y0;
    if (!(pnd && pnd.moved && pnd.n === n) && lbHit(x0, y0)) { const H = LB.filter(l => Math.abs(l.x - x0) < l.hw + 15 && Math.abs(l.y -
      y0) < l.hh + 15), u0 = Math.min(...H.map(l => l.x - l.hw)), u1 = Math.max(...H.map(l => l.x + l.hw)), v0 = Math.min(...H.map(l =>
      l.y - l.hh)), v1 = Math.max(...H.map(l => l.y + l.hh));
      const C = [[x0, v0 - 17], [x0, v1 + 17], [u0 - 17, y0], [u1 + 17, y0], [u0 - 15, v0 - 15], [u1 + 15, v0 - 15], [u0 - 15, v1 + 15],
        [u1 + 15, v1 + 15]].sort((a, b) => Math.hypot(a[0] - x0, a[1] - y0) - Math.hypot(b[0] - x0, b[1] - y0));
      const q = C.find(c => !lbHit(c[0], c[1]) && !NB.some(b => Math.hypot(b[0] - c[0], b[1] - c[1]) < 30)) || C.find(c => !lbHit(c[0],
        c[1])) || C[0]; mx = q[0]; my = q[1];
      sv += `<path class="pl-nlead" d="M${f1(x0)} ${f1(y0)}L${f1(mx)} ${f1(my)}" stroke="#b4470d" stroke-width="1.5"/><circle cx="${f1(
        x0)}" cy="${f1(y0)}" r="3" fill="#b4470d"/>`; }
    NB.push([mx, my]);
    o += `<button type="button" class="pl-note${on ? ' pl-on' : ''}" data-nid="${n.id}" aria-label="備註 ${k + 1}：${esc(
      n.text)}" style="left:${f1(mx)}px;top:${f1(my)}px">${k + 1}</button>`;
    if (on) ntx = [n.text, mx, my]; });
  if (ntx) o += pntx(...ntx, w, h, LB.concat(DW, NB.map(([x, y]) => ({ x, y, hw: 18, hh: 18 }))));
  /* 牆長寫在固定的尺寸線上，門窗仍用原本的黃色數字。線在文字下方，不搶房名或數字的點擊。 */
  const hot = pgap && pgap.redo && sr && sr.id === pgap.rid ? ' pl-hot' : '';
  if (CH.some(c => c.dim)) o = pDimLines(CH) + o;
  for (const c of CH) o += c.dim ? pDimNumber(c, hot) : `<button type="button" class="pl-num${c.warn ? ' pl-warn' : ''}${c.active ?
    ' pl-measure-active' : ''}${hot}" data-qc="${c.qc}" aria-label="${c.lab}" style="left:${f1(c.x)}px;top:${f1(
    c.y)}px;transform:translate(-50%,-50%) rotate(${c.a}deg)">${c.html}</button>`;
  /* 選到的房間：轉角把手；量門的那個角加黃圈 */
  const ringAt = q => `<circle cx="${f1(X(
    q[0]))}" cy="${f1(Y(q[1]))}" r="12" fill="none" stroke="#5a4a00" stroke-width="5"/><circle cx="${f1(X(q[0]))}" cy="${f1(Y(
    q[1]))}" r="12" fill="none" stroke="#ffd21f" stroke-width="3"/>`;
  if (sr && !(sr.measure && pMeasurePending(sr)) && !(ppad && ppad.mode === 'measure')) { const n = sr.pts.length, ref = psel.k ===
    'wall' && !kx ? (psel.ref ? (psel.i + 1) % n : psel.i) : -1;
    sr.pts.forEach((q, i) => { const big = PG && PG.t === 'corner' && PG.i === i, on = psel.k === 'corner' && psel.i === i;
      if (i === ref) sv += ringAt(q);
      sv += `<circle cx="${f1(X(q[0]))}" cy="${f1(Y(q[1]))}" r="${big ? 10 : 7}" fill="${on ? '#1f5fe0' :
        '#fff'}" stroke="#1f5fe0" stroke-width="2"/>`; }); }
  /* 鍵盤開著：量的那個角（不動的那頭）畫黃圈，會動的那頭畫往外的箭頭 */
  if (kx && kx.line) sv += `<path class="pl-kline" d="${poly(
    kx.line)}" stroke="#5a4a00" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${poly(
    kx.line)}" stroke="#ffd21f" stroke-width="3" stroke-dasharray="8 6" fill="none"/>`;
  if (kx && kx.ring) sv += `<g class="pl-kring">${ringAt(kx.ring)}</g>`;
  if (kx && kx.arrow) { const a = kx.arrow, x0 = X(a.p[0]) + a.u[0] * 14, y0 = Y(a.p[1]) + a.u[1] * 14, x1 = x0 + a.u[0] * 26, y1 = y0 +
    a.u[1] * 26, px = -a.u[1], py = a.u[0];
    const d = `M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}M${f1(x1 - a.u[0] * 9 + px * 7)} ${f1(y1 - a.u[1] * 9 + py * 7)}L${f1(x1)} ${f1(
      y1)}L${f1(x1 - a.u[0] * 9 - px * 7)} ${f1(y1 - a.u[1] * 9 - py * 7)}`;
    sv += `<g class="pl-karrow"><path d="${
      d}" stroke="#5a4a00" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${
      d}" stroke="#ffd21f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`; }
  /* 拖動時的對齊線、十字線 */
  if (PG && PG.cross) { const [x, y] = PG.cross; sv += `<path d="M0 ${f1(y)}H${w}M${f1(x)} 0V${h}" stroke="rgba(31,95,224,.5)" stroke-width="1"/>`; }
  if (PG && PG.guides) for (const q of PG.guides) sv += `<path d="M${f1(q[0])} ${f1(q[1])}L${f1(q[2])} ${f1(
    q[3])}" stroke="#1f5fe0" stroke-width="1" stroke-dasharray="4 4" opacity=".7"/>`;
  /* 筆：現在畫到哪裡 */
  const pen = ppad && ppen(); if (pen) { const x = f1(X(pen[0])), y = f1(Y(pen[1]));
    sv += '<g class="pl-pen" pointer-events="none">';
    /* 只顯示長度與方向，不加入房間或復原紀錄；上一面的同向與反向不畫。 */
    for (const ray of padPreview()) sv += `<path class="pl-wall-preview" data-dir="${ray.q}" d="${poly(
      ray.points)}" stroke="#1f5fe0" stroke-width="2" stroke-dasharray="6 5" opacity=".45" fill="none"/>`;
    /* 斜：直走的那一段先畫虛線 */
    if (ppad.sk && ppad.sk.L) { const d = PDIR[ppad.sk.q]; sv += `<path d="${poly([pen, [pen[0] + d[0] * ppad.sk.L, pen[1] + d[1] *
      ppad.sk.L]])}" stroke="#1f5fe0" stroke-width="2" stroke-dasharray="6 5" fill="none"/>`; }
    if (!padInfo().n) { const left = X(pen[0]) > pvis().x1 - 70;
      sv += `<text class="pl-pen-start" x="${f1(X(pen[0]) + (left ? -20 : 20))}" y="${f1(Y(pen[1]) - 20)}" text-anchor="${left ? 'end' :
        'start'}">起點</text>`; }
    sv += `<circle cx="${x}" cy="${y}" r="16" fill="rgba(31,95,224,.16)"/><circle cx="${x}" cy="${y}" r="8" fill="#fff"/><circle cx="${
      x}" cy="${y}" r="6" fill="#1f5fe0"/></g>`; }
  if (PG && PG.tip) o += `<div class="pl-tip" style="left:${f1(clampN(PG.tip.x, 70, w - 70))}px;top:${f1(PG.tip.y)}px">${PG.tip.text}</div>`;
  /* 合計：畫布左下角（提示在上面，蓋不到）。室內淨面積；陽台等另外寫；疊到的、還沒圍起來的寫在下面，點一下就選到那幾間 */
  if (!ppad && !ptrace && (ST.n >= 2 || ST.open.length || ST.pending.length || ST.xn || ST.warn.length)) { const sb = [];
    /* 數字和單位不拆開 */
    if (ST.n) sb.push(`<span><i>${ST.n} 間</i> · <i>室內淨面積合計 ${ST.P.toFixed(2)} 坪</i> · <i>${ST.M.toFixed(2)} m²</i>${ST.xn ? ` ＋ <i>${esc(
      ST.xlab)} ${ST.XP.toFixed(2)} 坪</i>` : ''}</span>`);
    if (ST.warn.length) { const ids = new Set(); for (const w of ST.warn) { ids.add(w.a.id); ids.add(w.b.id); }
      sb.push(`<button type="button" data-qa="sumov">（${ids.size} 間疊到了${ST.warn.some(w => w.area >= 1) ? '，重疊的沒算兩次' : ''}）</button>`); }
    if (ST.open.length) sb.push(`<button type="button" data-qa="sumopen">（${ST.open.length} 間還沒圍起來，沒算）</button>`);
    if (ST.pending.length) sb.push(`<button type="button" data-qa="sumpending">（${ST.pending.length} 間尺寸還沒填完，沒算）</button>`);
    of += `<div class="pl-sum" style="left:${8 + gutL()}px;max-width:${Math.max(120, w - 16 - gutL() - gutR())}px">${sb.join('')}</div>`; }
  /* 比例尺：左下角、合計上面；0.5／1／2／5 m 選一個 60～120px 的 */
  if (plan.rooms.length && !ppad) { const sc = pscale(s); of += `<div class="pl-scale" data-m="${sc.m}" style="left:${8 + gutL(
    )}px" aria-hidden="true"><i style="width:${f1(sc.px)}px"></i><span>${sc.m} m</span></div>`; }
  const tracePts = pOutlinePoints();
  if (tracePts.length) { const q0 = tracePts[0], qe = tracePts[tracePts.length - 1];
    sv += `<g class="pl-outline-draft" pointer-events="none"><path d="${poly(
      tracePts)}" stroke="#1f5fe0" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${f1(X(
      q0[0]))}" cy="${f1(Y(q0[1]))}" r="11" fill="#fff" stroke="#1f5fe0" stroke-width="2"/><circle cx="${f1(X(qe[0]))}" cy="${f1(Y(
      qe[1]))}" r="9" fill="#1f5fe0"/><text class="pl-pen-start" x="${f1(X(q0[0]) + 18)}" y="${f1(Y(q0[1]) - 18)}">起點</text></g>`; }
  if (ptrace || !ppad && plan.outlineDraft) of += `<div class="pl-trace-help"><b>${tracePts.length ? '從藍色線尾接著畫，回到起點就圍好' :
    '用手指把房間的形狀畫出來，不用準'}</b><span>雙指移動／縮放 · 畫完形狀再填尺寸</span></div>`;
  if (!plan.rooms.length && !ppad && !ptrace && !plan.outlineDraft) of += `<div class="pl-empty pl-shape" style="left:${f1(w /
    2)}px"><h3>先畫形狀，再填尺寸</h3><p>用手指把房間的形狀畫出來，不用準</p><div class="pl-empty-actions"><button type="button" class="pl-go" data-qa="draw">${ic(
    'pen')}畫房間輪廓</button><button type="button" data-qa="rect">${ic('rect')}長方形（寬 × 深）</button><button type="button" data-qa="numeric">${
    ic('dimW')}用數字畫</button></div></div>`;
  if (plan.sections) { const cuts = scDraw(pview); sv += cuts.svg; o += cuts.html; }
  const fa = pov.contains(document.activeElement) && document.activeElement; pgridEl.innerHTML = grid; pcv.innerHTML = sv;
    pov.innerHTML = '<div class="pl-w">' + o + '</div>' + of; if (fa) refocus(fa, pov);
  if (pcv.style.transform) { pcv.style.transform = ''; planEl.classList.remove('pl-mv'); }
  pvR = { s, ox, oy, w, h }; pWL = pov.firstChild; pPat = [...pgridEl.querySelectorAll('pattern')];
  if (page === 'plan') klistSync(plan.rooms.map(r => [r.id, pisW(r) ? '隔間牆' : `${r.name || '房間'} ${r.measure && pMeasurePending(r) ?
    '（尺寸還沒填完）' : r.closed ? proomPing(r) + ' 坪' : '（還沒圍起來）'}`]), psel && psel.k === 'room' ? psel.rid : null);
  /* 比例尺放在合計上面：合計多高用 ResizeObserver 量（排版完才通知，不會在這裡逼瀏覽器馬上排版）；沒有 ResizeObserver 的舊瀏覽器照舊直接量 */
  const scE = pov.querySelector('.pl-scale'); if (scE) { const sm = pov.querySelector('.pl-sum'); if (pSumRO) pSumRO.disconnect();
    if (!sm) scE.style.setProperty('--sb', '0px'); else if (pSumRO) { scE.style.setProperty('--sb', pSb + 'px'); pSumRO.observe(sm);
      } else scE.style.setProperty('--sb', (sm.offsetHeight + 6) + 'px'); }
}
let pSb = 0; const pSumRO = window.ResizeObserver ? new ResizeObserver(es => { for (const e of es) { if (!e.target.isConnected) continue;
  pSb = e.target.offsetHeight + 6; const sc = pov.querySelector('.pl-scale'); if (sc && sc.style.getPropertyValue('--sb') !== pSb +
  'px') sc.style.setProperty('--sb', pSb + 'px'); } }) : null;
/* 比例尺多長：0.5、1、2、5 m 裡面畫出來 60～120px 的那個；都不在範圍裡就找最接近的 */
function pscale(s) { const pick = M => M.map(m => ({ m, px: m * 1000 * s })), A = pick([0.5, 1, 2, 5]), ok = A.find(c => c.px >= 60 && c.px <= 120);
  if (ok) return ok; const B = A.concat(pick([0.1, 0.2, 10, 20, 50, 100])), f = c => Math.abs(Math.log(c.px / 85));
    return B.reduce((a, c) => f(c) < f(a) ? c : a); }
/* 整張圖外面（含牆）的範圍 [x0, y0, x1, y1]（mm）：每面牆外面那條線、轉角補的三角形都算 */
function pouter(rs) { let b = null; const add = q => { if (!b) b = [q[0], q[1], q[0], q[1]]; else { b[0] = Math.min(b[0], q[0]);
  b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[0]); b[3] = Math.max(b[3], q[1]); } };
  for (const r of rs) { if (!nW(r)) continue; const O = pOutline(r); for (const A of [O.S, O.E, O.IA, O.IB]) A.forEach(add);
    for (const t of O.extra) t.forEach(add); }
  return b; }
/* 周長（室內，m）、扣掉門的寬（拉門、門洞也扣） */
function pperim(r) { let L = 0, D = 0; const n = nW(r); for (let i = 0; i < n; i++) L += wGeo(r, i).L;
  for (const op of r.ops) if (op.k === 'd' && op.e < n) D += op.w; return [L / 1000, (L - D) / 1000]; }
const pperimT = r => { const [a, b] = pperim(r); return `周長 ${a.toFixed(2)} m（扣門 ${b.toFixed(2)} m）`; };

/* GZ-MOBILE:END plan-drawing */
