/* GZ-MOBILE:START plan-outline — 手指輪廓與逐面填尺寸 */
/* ---------- 手指輪廓：只處理 CSS px，不碰房間、復原或存檔 ---------- */
/* 每一筆固定使用按下時的視角。pts 是已畫好的折線；手指接近線尾即可接畫，不把點歪的位置算進輪廓。 */
function pTraceStart(pts, point, time) {
  const P = (pts || []).map(p => p.slice()), q = point.slice(); if (!P.length) P.push(q.slice());
  return { pts: P, prefix: P.length, origin: P[P.length - 1].slice(), raw0: q, raw: q.slice(), axis: null, tip: null, turn: null, time: time || 0 };
}
/* 偏離 28px 後還持續 55ms，或再往同側走 8px，才把轉折留下；一個偏掉又回來的採樣不生角。 */
function pTraceMove(s, point, time) { s.raw = point.slice();
  const q = [s.origin[0] + point[0] - s.raw0[0], s.origin[1] + point[1] - s.raw0[1]], a = s.pts[s.pts.length - 1], t = Number.isFinite(
    time) ? time : s.time;
  s.time = t;
  if (s.axis == null) {
    const dx = q[0] - a[0], dy = q[1] - a[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return s;
    s.axis = Math.abs(dx) >= Math.abs(dy) ? 0 : 1;
  }
  const ax = s.axis, cross = 1 - ax, off = q[cross] - a[cross];
  if (Math.abs(off) > 28 && s.tip && Math.abs(s.tip[ax] - a[ax]) >= 24) {
    if (!s.turn || s.turn.sign !== Math.sign(off)) s.turn = { sign: Math.sign(off), at: t, amount: Math.abs(off), corner: s.tip.slice() };
    else if (t - s.turn.at >= 55 || Math.abs(off) >= s.turn.amount + 8) {
      const c = s.turn.corner; s.pts.push(c); s.axis = cross; s.tip = c.slice(); s.tip[cross] = q[cross]; s.turn = null; return s;
    }
  } else s.turn = null;
  /* 候選轉角先留在原地，避免轉彎時小幅橫移把已畫的長邊拉歪。 */
  s.tip = s.turn ? s.turn.corner.slice() : a.slice(); if (!s.turn) s.tip[ax] = q[ax];
  return s;
}
/* 24px 只清理本筆新畫的段。舊段縮小到 24px 以下仍須原樣保留，不能因雙指縮放改掉房型。 */
function pTracePoints(state) { const k = Math.max(0, (state.prefix || 1) - 1), tail = pTraceSimplify(state.pts.slice(k).concat(state.tip ?
  [state.tip] : []), false, 24);
  return pTraceSimplify(state.pts.slice(0, k).concat(tail), false, 0); }
/* 合併同向直線與小於 24px 的短折角；開放折線起點固定。中間的小階梯併回前一條線，不留下斜邊。 */
function pTraceSimplify(points, closed, min) {
  const P = points.map(p => p.slice()), eps = 1e-6; min = min == null ? 24 : min;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (closed && P.length > 1 && dist(P[0], P[P.length - 1]) <= eps) P.pop();
  let again = true, loops = 0;
  while (again && ++loops < 600) {
    again = false;
    for (let i = 0; i + 1 < P.length; i++) if (dist(P[i], P[i + 1]) <= eps) { P.splice(i + 1, 1); again = true; break; }
    if (again) continue;
    const from = closed ? 0 : 1, to = closed ? P.length : P.length - 1;
    for (let i = from; i < to && P.length >= 3; i++) {
      const a = P[(i - 1 + P.length) % P.length], b = P[i], c = P[(i + 1) % P.length];
      const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1];
      if (Math.abs(ux * vy - uy * vx) <= eps && ux * vx + uy * vy > 0) { P.splice(i, 1); again = true; break; }
    }
    if (again) continue;
    const n = P.length, edges = closed ? n : n - 1;
    for (let i = 0; i < edges && n >= 2; i++) {
      const j = (i + 1) % n, a = P[i], b = P[j]; if (dist(a, b) >= min - eps) continue;
      const ax = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 0 : 1;
      if (!closed && i === n - 2) P.pop();
      else if (i === 0) { P.splice(1, 1); if (P.length > 1) P[1][ax] = P[0][ax]; }
      else if (closed && i >= n - 2) { P.splice(i); if (P.length > 1) P[P.length - 1][ax] = P[0][ax]; }
      else { P.splice(i, 2); if (P[i]) P[i][ax] = P[i - 1][ax]; }
      again = true; break;
    }
  }
  return P;
}
function pTraceValidate(P, closed, min) {
  const eps = 1e-5, n = P.length, edges = closed ? n : Math.max(0, n - 1); min = min == null ? 24 : min;
  if (n > 200) return '轉角太多，請分成較簡單的房間。';
  if (!P.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) return '輪廓座標不正確，請重畫這一段。';
  if (closed && n < 4) return '至少要有 4 面牆，請接著畫出房間的外框。';
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const on = (a, b, c) => Math.abs(cross(a, b, c)) < eps && c[0] >= Math.min(a[0], b[0]) - eps && c[0] <= Math.max(a[0], b[0]) + eps &&
    c[1] >= Math.min(a[1], b[1]) - eps && c[1] <= Math.max(a[1], b[1]) + eps;
  const hit = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0 || on(a, b, c) || on(a, b, d) ||
    on(c, d, a) || on(c, d, b);
  for (let i = 0; i < edges; i++) {
    const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.abs(dx) > eps && Math.abs(dy) > eps) return '輪廓需要水平或垂直的牆，請重畫這一段。';
    if (Math.hypot(dx, dy) < min - eps) return '這一段太短，請把房間形狀畫大一點。';
    for (let j = i + 1; j < edges; j++) {
      const c = P[j], d = P[(j + 1) % n], adj = j === i + 1 || closed && i === 0 && j === edges - 1;
      if (!adj && hit(a, b, c, d)) return '輪廓交叉了，請復原後重畫交叉的那一段。';
      if (adj) { const v = j === i + 1 ? b : a, u = j === i + 1 ? a : b, w = j === i + 1 ? d : c;
        if (Math.abs(cross(u, v, w)) < eps && (u[0] - v[0]) * (w[0] - v[0]) + (u[1] - v[1]) * (w[1] - v[1]) > eps) return '輪廓折回去重疊了，請復原後接著畫。'; }
    }
  }
  if (closed) { let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    if (Math.abs(area) < eps) return '還沒有圍出房間，請接著畫出外框。'; }
  return null;
}
/* end 是放開時的手指位置；near 只看 CSS px。force＝按「圍起來」，不受 40px 距離限制。
   preserve：已存的輪廓不可因新視角縮小而再用 24px 清理；只有本次放開的最後一角能吸回起點。 */
function pTraceClose(points, options) {
  const o = options || {}, min = o.preserve ? 0 : o.min == null ? 24 : o.min, near = o.near == null ? 40 : o.near, P = pTraceSimplify(
    points, false, min);
  if (!P.length) return { pts: P, closed: false, err: o.force ? '至少要有 4 面牆，請先畫出房間的外框。' : null };
  const first = P[0], end = o.end || P[P.length - 1], isNear = P.length >= 3 && Math.hypot(end[0] - first[0], end[1] - first[1]) <= near;
  if (!o.force && !isNear) return { pts: P, closed: false, err: pTraceValidate(P, false, min) };
  const candidates = [], last = P[P.length - 1];
  /* 回到起點附近：最後一個角對齊起點，最後一筆成為真正的第四面（不用補一面小短牆）。 */
  if (isNear && (!o.preserve || Array.isArray(o.end)) && P.length >= 4) {
    const C = P.slice(0, -1).map(p => p.slice()), prev = P[P.length - 2], ax = Math.abs(last[0] - prev[0]) >= Math.abs(last[1] - prev[1]) ? 0 : 1;
    C[C.length - 1][1 - ax] = first[1 - ax]; candidates.push(C);
  }
  if (Math.abs(last[0] - first[0]) < 1e-6 || Math.abs(last[1] - first[1]) < 1e-6) candidates.push(P);
  if (P.length >= 2) {
    const firstHorizontal = Math.abs(P[1][0] - first[0]) >= Math.abs(P[1][1] - first[1]);
    const A = [first[0], last[1]], B = [last[0], first[1]];
    for (const corner of firstHorizontal ? [A, B] : [B, A]) candidates.push(P.concat([corner]));
  }
  let err = null;
  for (const C of candidates) { const pts = pTraceSimplify(C, true, min), why = pTraceValidate(pts, true, min);
    if (!why) return { pts, closed: true, err: null }; if (!err || /交叉|重疊/.test(why)) err = why; }
  return { pts: P, closed: false, err: err || '至少要有 4 面牆，請接著畫出房間的外框。' };
}

/* ---------- 畫輪廓後填尺寸：純幾何 ---------- */
/* measure.values：null＝還沒量；正數＝已確定的室內淨長。auto 記錄由閉合條件算出的面。
   只有明確重填的那一面可改既有數字；其他量過的面是等式限制，算出的面可重新計算。 */
function pMeasureInit(r) { return { v: 1, values: r.pts.map(() => null), auto: [] }; }
function pMeasurePending(r) { if (!r || !r.measure) return false; const v = r.measure.values;
  return r.measure.review === true || !Array.isArray(v) || v.length !== r.pts.length || v.some(x => !(typeof x === 'number' &&
    Number.isFinite(x) && x >= 1)); }
function pMeasureEdges(r) { if (!r || !r.closed || !Array.isArray(r.pts) || r.pts.length < 4 || r.pts.length > 200) return null;
  if (!r.pts.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <=
    1e6))) return null;
  const E = []; for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.abs(dx) < 1e-7 && Math.abs(dy) >= 1 - 1e-7) E.push({ axis: 1, sign: Math.sign(dy), length: Math.abs(dy) });
    else if (Math.abs(dy) < 1e-7 && Math.abs(dx) >= 1 - 1e-7) E.push({ axis: 0, sign: Math.sign(dx), length: Math.abs(dx) }); else return null; }
  return E; }
/* 舊版可保留新欄位卻改過座標：不相符的數字退回待量。
   若改出斜牆，保留待核對狀態；不能因直角求解器不適用就把草圖當成已量完。 */
function pMeasureNormalize(r) { if (!r || r.measure == null || !r.closed || !Array.isArray(r.pts) || r.pts.length < 3 || r.pts.length >
  200) return null;
  if (!r.pts.every(p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <=
    1e6))) return null;
  const E = pMeasureEdges(r), n = r.pts.length, m = r.measure, review = !E || m.review === true,
    v = m && m.v === 1 && Array.isArray(m.values) && (m.values.length === n || review) ? m.values : [];
  const values = r.pts.map((p, i) => { const q = r.pts[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return typeof v[i] === 'number' && Number.isFinite(v[i]) && v[i] >= 1 && Math.abs(v[i] - L) < 1e-5 ? v[i] : null; });
  const auto = m && Array.isArray(m.auto) ? [...new Set(m.auto.filter(i => Number.isInteger(i) && i >= 0 && i < n && values[i] != null))] : [];
  const sketch = m.v === 1 && Array.isArray(m.sketch) && m.sketch.length === n && m.sketch.every(v => Number.isFinite(v) && v > 0);
  return Object.assign({ v: 1, values, auto }, review ? { review: true } : {}, sketch ? { sketch: m.sketch.slice() } : {}); }
function pMeasureValid(P) { const n = P.length, eps = 1e-7; let area = 0;
  if (!P.every(p => p.every(v => Number.isFinite(v) && Math.abs(v) <= 1e6))) return '尺寸超出可畫的範圍';
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - a[1] * b[0];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1 - eps) return '有一面牆會消失'; }
  return Math.abs(area) < 2 - eps ? '房間沒有面積，請確認量的尺寸' : ''; }
/* 一個座標軸的等式先合併；未量的牆保留方向、長度為正。
   separate 只限制需要分開的兩面牆，不把草圖上所有角的先後順序當成已量尺寸。 */
function pMeasureAxis(r, E, values, axis, separate) { const n = E.length, parent = Array.from({ length: n }, (_, i) => i), offset = Array(n).fill(0);
  const find = i => { if (parent[i] !== i) { const p = parent[i]; parent[i] = find(p); offset[i] += offset[p]; } return parent[i]; };
  const join = (a, b, delta) => { const ra = find(a), rb = find(b), d = delta + offset[a] - offset[b];
    if (ra === rb) return Math.abs(d) < 1e-6; parent[rb] = ra; offset[rb] = d; return true; };
  for (let i = 0; i < n; i++) if (E[i].axis !== axis || values[i] != null) {
    if (!join(i, (i + 1) % n, E[i].axis === axis ? E[i].sign * values[i] : 0)) return null; }
  const roots = [], group = [], weight = [], target = [];
  for (let i = 0; i < n; i++) { const rt = find(i); let k = roots.indexOf(rt); if (k < 0) { k = roots.length; roots.push(rt);
    weight.push(0); target.push(0); }
    group.push(k); weight[k]++; target[k] += r.pts[i][axis] - offset[i]; }
  target.forEach((v, i) => { target[i] = v / weight[i]; });
  const C = [], limits = new Map(); let impossible = false;
  const add = (a, b, gap) => { const A = group[a], B = group[b], d = gap + offset[a] - offset[b];
    if (A === B) { if (d > 1e-6) impossible = true; return; } const key = A + ':' + B, old = limits.get(key);
      if (old == null || d > old) limits.set(key, d); };
  for (let i = 0; i < n; i++) if (E[i].axis === axis) E[i].sign > 0 ? add(i, (i + 1) % n, 1) : add((i + 1) % n, i, 1);
  /* 座標上限也放進限制式；不能只因最接近草圖的擺位越界，就把可行尺寸當成超界。 */
  for (let i = 1; i < n; i++) { add(0, i, -1e6 - r.pts[0][axis]); add(i, 0, r.pts[0][axis] - 1e6); }
  for (const c of separate || []) if (c.axis === axis) add(c.a, c.b, 0.001);
  if (impossible) return null; for (const [key, d] of limits) { const [a, b] = key.split(':').map(Number); C.push({ a, b, d }); }
  /* 差分限制若有正迴圈就是無解，不靠反覆夾數值掩蓋。 */
  const feasible = Array(roots.length).fill(0); let changed = false;
  for (let pass = 0; pass < roots.length; pass++) { changed = false; for (const c of C) if (feasible[c.b] < feasible[c.a] + c.d - 1e-7) {
    feasible[c.b] = feasible[c.a] + c.d; changed = true; } if (!changed) break; }
  if (changed) return null;
  let positions = target.slice(), settled = false;
  for (let pass = 0; pass < 400 + 10 * roots.length; pass++) { let worst = 0;
    for (const c of C) { const short = c.d - (positions[c.b] - positions[c.a]); if (short <= 1e-8) continue; worst = Math.max(worst, short);
      const total = weight[c.a] + weight[c.b]; positions[c.a] -= short * weight[c.b] / total; positions[c.b] += short * weight[c.a] / total; }
    if (worst < 1e-7) { settled = true; break; } }
  if (!settled) positions = feasible;
  const shift = r.pts[0][axis] - (positions[group[0]] + offset[0]);
  const P = group.map((g, i) => positions[g] + offset[i] + shift);
  /* 差分限制已保證範圍；只收回邊界上的浮點誤差，不能用截斷掩蓋真正超界。 */
  if (P.some(v => Math.abs(v) > 1e6 + 1e-6)) return null;
  return P.map(v => Math.max(-1e6, Math.min(1e6, v))); }
/* 水平／垂直的兩面牆不相交，等於在 x 或 y 軸上其中一面完全在另一面之前。
   候選撞到非相鄰牆時才展開這四種分開方式；每個分支仍使用同一組已量等式。
   優先保留草圖原有關係，但無解時回頭試另一種，不把一次擺放失敗當成量錯。
   特別複雜的輪廓限次退出，明確回傳 limited，不能宣稱尺寸矛盾。 */
function pMeasureSolve(r, E, values, limit = 2048) { const n = E.length, stack = [[]], seen = new Set(); let range = false;
  while (stack.length) { if (seen.size >= limit) return { limited: true };
    const C = stack.pop(), key = C.map(c => `${c.axis}:${c.a}:${c.b}`).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
    const x = pMeasureAxis(r, E, values, 0, C), y = pMeasureAxis(r, E, values, 1, C); if (!x || !y) continue;
    const P = x.map((v, i) => [v, y[i]]); let hit = null;
    for (let i = 0; i < n && !hit; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue;
      const a = P[i], b = P[(i + 1) % n], c = P[j], d = P[(j + 1) % n];
      if ([0, 1].every(k => Math.max(a[k], b[k]) + 1e-7 >= Math.min(c[k], d[k]) && Math.max(c[k], d[k]) + 1e-7 >= Math.min(a[k], b[k]))) {
        hit = [i, j]; break; } }
    if (!hit) { const err = pMeasureValid(P); if (!err) return { pts: P }; range = range || err === '尺寸超出可畫的範圍'; continue; }
    const [i, j] = hit, choices = [];
    for (const axis of [0, 1]) { const ends = k => P[k][axis] <= P[(k + 1) % n][axis] ? [k, (k + 1) % n] : [(k + 1) % n, k], a = ends(i), b = ends(j);
      choices.push({ axis, a: a[1], b: b[0] }, { axis, a: b[1], b: a[0] }); }
    choices.sort((a, b) => (r.pts[a.b][a.axis] - r.pts[a.a][a.axis]) - (r.pts[b.b][b.axis] - r.pts[b.a][b.axis]));
    for (const c of choices) stack.push(C.concat([c])); }
  return { err: range ? '尺寸超出可畫的範圍' : '量的尺寸對不起來：無法保留每面牆的方向並避免交叉，請重打一面' }; }
function pMeasureMismatch(E, values, edge, entered, expected) { const e = E[edge], diff = entered - expected, g = [0, 0]; g[e.axis] = diff * e.sign;
  const sum = [0, 0]; for (let i = 0; i < E.length; i++) if (E[i].axis === e.axis && values[i] != null) sum[E[i].sign > 0 ? 0 : 1] += values[i];
  const number = v => Math.round(v * 1000) / 1000;
  return { edge, entered, expected: number(expected), diff: number(diff), g, d: number(Math.abs(diff)),
    text: '量的尺寸對不起來，差 ' + number(Math.abs(diff)) + ' mm：' + (e.axis ? '左右' : '上下') + '的牆加起來 ' + number(sum[0]) + ' / ' + number(sum[1]) + ' mm' }; }
/* 無副作用的候選：成功回傳完整 room，失敗保留原圖；auto 是這次算出的邊號。 */
function pMeasureTry(r, edge, length) { const E = pMeasureEdges(r), n = E && E.length;
  if (r && r.measure && r.measure.review) return { err: '這間形狀改過，請先核對房間尺寸' };
  if (!E || !Number.isInteger(edge) || edge < 0 || edge >= n) return { err: '這間不是可逐面填尺寸的直角輪廓' };
  if (!(typeof length === 'number' && Number.isFinite(length) && length >= 1 && length <= 1e6)) return { err: '請打 1 到 1,000,000 mm 的長度' };
  const meta = pMeasureNormalize(r) || pMeasureInit(r), values = meta.values.slice(), priorAuto = meta.auto.slice();
  if (priorAuto.includes(edge) && Math.abs(length - values[edge]) > 1e-6) {
    const expected = values[edge]; values[edge] = length; return { err: '量的尺寸對不起來', mismatch: pMeasureMismatch(E, values, edge, length, expected) }; }
  /* 核對算出的那一面：數字相同就變成已量；其餘算出的面仍保留標記。 */
  if (priorAuto.includes(edge)) { const room = JSON.parse(JSON.stringify(r)); room.measure = { ...meta, values, auto: priorAuto.filter(i =>
    i !== edge) }; return { room, auto: [] }; }
  for (const i of priorAuto) values[i] = null; values[edge] = length;
  for (const axis of [0, 1]) { const on = E.map((e, i) => e.axis === axis ? i : -1).filter(i => i >= 0);
    if (on.every(i => values[i] != null)) { const gap = on.reduce((v, i) => v + E[i].sign * values[i], 0);
      if (Math.abs(gap) > 1e-6) { const expected = values[edge] - gap / E[edge].sign;
        return { err: '量的尺寸對不起來', mismatch: pMeasureMismatch(E, values, edge, length, expected) }; } } }
  const unknown = values.map((v, i) => v == null ? i : -1).filter(i => i >= 0), auto = [];
  if (unknown.length <= 2) for (const axis of [0, 1]) { const missing = unknown.filter(i => E[i].axis === axis); if (missing.length !== 1) continue;
    const i = missing[0], sum = E.reduce((v, e, k) => e.axis === axis && k !== i && values[k] != null ? v + e.sign * values[k] : v, 0),
      calculated = -sum / E[i].sign;
    if (calculated < 1 || calculated > 1e6) return { err: '量的尺寸對不起來：剩下的牆沒有可用長度，請重打一面' };
    values[i] = Math.round(calculated * 1e6) / 1e6; auto.push(i); }
  /* 這個方向的第一個實測尺寸建立比例，避免一放大外邊就把未量的凹角擠成細縫。 */
  const target = { pts: r.pts.map(p => p.slice()) }, axis = E[edge].axis;
  if (!E.some((e, i) => i !== edge && e.axis === axis && meta.values[i] != null && !priorAuto.includes(i))) {
    const scale = length / E[edge].length, origin = r.pts[0][axis]; for (const p of target.pts) p[axis] = origin + (p[axis] - origin) * scale; }
  const solved = pMeasureSolve(target, E, values);
  if (solved.limited) return { err: '這次還沒算出可用的位置，尺寸沒有套用；可先停，再填另一面牆後重試', retry: true };
  if (solved.err) return { err: solved.err };
  const room = JSON.parse(JSON.stringify(r)); room.pts = solved.pts; room.measure = { ...meta, values, auto };
  return { room, auto }; }
/* ---------- 畫輪廓後填尺寸：純幾何結束 ---------- */

/* ---------- 先畫形狀，再填尺寸 ---------- */
/* 草稿只存點列；手勢與草稿重做留在執行期。整個輪廓圍好才加入主復原紀錄。 */
let ptrace = null;
function pOutlineDraftOK(o) { if (!o.outlineDraft) return; const P = o.outlineDraft.pts;
  if (!Array.isArray(P) || P.length < 2 || P.length > PLIM.pts || P.some(q => !Array.isArray(q) || q.length !== 2 || q.some(v => !pinR(v,
    PLIM.c))) || P.slice(1).some((q, i) => q[0] !== P[i][0] && q[1] !== P[i][1])) { delete o.outlineDraft; return; }
  o.outlineDraft = { pts: P.map(q => q.slice()) }; }
function pOutlinePoints() { if (PG && PG.t === 'trace') { const v = PG.v0; return pTracePoints(PG.stroke).map(q => [(q[0] - v.ox) / v.s, (
  q[1] - v.oy) / v.s]); }
  return plan.outlineDraft ? plan.outlineDraft.pts : []; }
function pOutlineStart() { if (ptrace) return; closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true); if (ppad) padDone();
  pquiet(); psel = null; pdraw = null; ptrace = { redo: [] }; app.classList.add('pl-trace'); hint.style.display = 'none'; toastOff();
    syncBall(); prender(); psync(); }
function pOutlineStop(quiet) { if (!ptrace) return; if (PG && (PG.t === 'trace' || PG.t === 'tracewait')) PG = null;
  ptrace = null; app.classList.remove('pl-trace'); if (!quiet) { prender(); psync(); syncBall(); if (plan.outlineDraft) toast(
    '輪廓留著了，按「畫牆」或從藍色線尾接著畫。', false); } }
function pOutlineSave(P) { if (P.length >= 2) plan.outlineDraft = { pts: P.map(q => q.map(rr)) }; else delete plan.outlineDraft;
  psave(); prender(); psync(); }
function pOutlineUndo() { if (!ptrace) return false; const P = pOutlinePoints().map(q => q.map(rr));
  if (PG && (PG.t === 'trace' || PG.t === 'tracewait')) { PG = null; ppts.clear(); }
  if (!P || P.length < 2) { prender(); psync(); toast('還沒有可以退的線段。', false); return true; } ptrace.redo.push(P.map(q => q.slice()));
    pOutlineSave(P.slice(0, -1)); return true; }
function pOutlineRedo() { if (!ptrace) return false; const P = ptrace.redo.pop(); if (P) pOutlineSave(P); else toast('沒有可以重做的線段。', false);
  return true; }
function pOutlineCommit(P) { const bad = pTraceValidate(P, true, 0.01); if (bad) { toast(bad, false); return false; }
  if (plan.rooms.length >= PLIM.rooms || P.length > PLIM.pts || P.some(q => q.some(v => !pinR(v, PLIM.c)))) {
    toast('輪廓太大或轉角太多，請少畫幾個角。', false); return false; }
  const room = { id: plan.nextId, name: '', closed: true, pts: P.map(q => q.map(rr)), t: P.map(() => plan.T), ops: [] };
  if (pdegen(room)) { toast('這個輪廓太小，請畫大一點。', false); return false; }
  room.measure = { ...pMeasureInit(room), sketch: room.pts.map((p, i) => wGeo(room, i).L) };
  delete plan.outlineDraft; ppush(); plan.nextId++; plan.rooms.push(room); pOutlineStop(true);
  pMeasureOpen(room, 0); psave(); psync(); return true; }
function pOutlineFinish(force, gesture, end) { const G = gesture || PG, v = G && G.t === 'trace' ? G.v0 : pview;
  const old = plan.outlineDraft?.pts || [], P = G && G.t === 'trace' ? pTracePoints(G.stroke) : old.map(q => [v.ox + q[0] * v.s, v.oy + q[1] * v.s]);
  if (P.length < 2) { prender(); psync(); if (force) toast('先用手指畫出房間的輪廓，至少要有四面牆。', false); return false; }
  const world = Q => Q.map(q => [rr((q[0] - v.ox) / v.s), rr((q[1] - v.oy) / v.s)]), draft = world(P);
  if (!force && gesture && draft.length === old.length && draft.every((q, i) => q[0] === old[i][0] && q[1] === old[i][1])) { prender(); return false; }
  const out = pTraceClose(P, { force: !!force, near: 40, min: 24, end, preserve: !!plan.outlineDraft });
  if (out.closed && !out.err) return pOutlineCommit(world(out.pts));
  if (ptrace) ptrace.redo = []; pOutlineSave(draft); if (out.err) toast(out.err, false); return false; }
function pOutlineBegin(p, e) { if (!ptrace) pOutlineStart(); const v = Object.assign({}, pview), P = (plan.outlineDraft ?
  plan.outlineDraft.pts : []).map(q => [v.ox + q[0] * v.s, v.oy + q[1] * v.s]);
  if (P.length && Math.hypot(p.x - P[P.length - 1][0], p.y - P[P.length - 1][1]) > 40) { toast('從藍色線尾接著畫；要移動畫面請用雙指。', false); PG = {
    t: 'tracewait', p0: p, v0: v }; return; }
  PG = { t: 'trace', p0: p, v0: v, stroke: pTraceStart(P, [p.x, p.y], e.timeStamp || 0) }; pask(true); }
function pOutlineFit(animate) { const P = plan.outlineDraft && plan.outlineDraft.pts; if (!P || !P.length) return pfitBox(pbox(plan.rooms), animate);
  return pfitBox(pbox(plan.rooms.concat([{ pts: P, t: P.map(() => 0), closed: false, ops: [] }])), animate); }
/* 量測鍵盤共用畫牆鍵盤的可視區，沒有方向鍵。畫布上的牆與黃色數字都能直接選面。 */
function pMeasureHTML() { const key = (q, t, cls, lab) => `<button type="button" data-qk="${q}" class="${cls}"${lab ? ` aria-label="${
  lab}"` : ''}>${t}</button>`;
  return '<div class="pl-ro" tabindex="-1"><div><b id="padT"></b><span></span></div><output></output></div><div class="pl-measure-note">這面牆量起來多長？（室內淨尺寸 mm）</div>'
    + [7, 8, 9].map(n => key(n, n, 'pl-dg')).join('') + key('prev', '上一面', 'pl-tb')
    + [4, 5, 6].map(n => key(n, n, 'pl-dg')).join('') + key('next', '下一面', 'pl-cl')
    + [1, 2, 3].map(n => key(n, n, 'pl-dg')).join('') + key('undo', '復原', 'pl-tb')
    + key('bk', ic('back'), 'pl-bk', '刪一位') + key(0, '0', 'pl-dg') + key('done', '先停', 'pl-dn'); }
function pMeasureRoom() { return ppad && ppad.mode === 'measure' ? proom(ppad.rid) : null; }
function pMeasureSuspect(r, index, length) {
  if (length < 100) return true;
  const sketch = ppad.sketch;
  const scales = r.measure.values.map((value, i) => value != null && !r.measure.auto.includes(i) && sketch[i] > 0 ? value / sketch[i] : 0)
    .filter(scale => scale > 0).sort((a, b) => a - b);
  if (!scales.length || !(sketch[index] > 0)) return false;
  const mid = Math.floor(scales.length / 2), scale = scales.length % 2 ? scales[mid] : (scales[mid - 1] + scales[mid]) / 2;
  const expected = sketch[index] * scale;
  return length <= expected / 5 || length >= expected * 5;
}
/* 確認後重走原本的下一面／換面／先停；過期回呼不能套用到另一筆輸入或復原後的房間。 */
function pMeasureConfirmLength(retry) {
  const r = pMeasureRoom(), pad = ppad, warning = { index: pad.index, value: pad.v }; pad.warn = warning;
  const live = () => ppad === pad && pMeasureRoom() === r && pad.warn === warning &&
    pad.index === warning.index && pad.v === warning.value;
  const confirm = () => { if (!live()) return; pad.warn = null; pad.approved = warning.value; hideBar(); retry(); };
  const retype = () => { if (!live()) return; pad.warn = null; pad.approved = null; pad.v = ''; hideBar(); pMeasureDraw(); pMeasureFit(true); };
  const value = +warning.value;
  showBar(`這面${value < 100 ? '只有' : '是'} ${fmt(value)} mm，和畫的形狀差很多，確定嗎？`, [['確定', confirm, 'pri'], ['重打', retype]]);
  pMeasureDraw('請先確認尺寸，或重打', true); pMeasureFit(true);
}
function pMeasureOpen(r, index) { if (!r || !r.measure || !plan.rooms.includes(r)) return; if (ptrace) pOutlineStop(true);
  closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true); if (ppad) closePad(); pdraw = null; ppadDown = null;
  if (r.measure.review) return pMeasureReview(r);
  const missing = r.measure.values.findIndex(v => v == null); index = Number.isInteger(index) && index >= 0 && index < nW(r) ? index :
    Math.max(0, missing);
  ppad = { mode: 'measure', rid: r.id, index, v: '', gap: null, sketch: r.measure.sketch || (pMeasureEdges(r) || []).map(e => e.length) };
  psel = { k: 'wall', rid: r.id, i: index }; pauto = null;
  const ae = document.activeElement; padOpener = ae && ae !== document.body && app.contains(ae) && !padEl.contains(ae) ? ae : null;
  padEl.innerHTML = pMeasureHTML(); padEl.classList.add('pl-measure'); app.classList.add('pl-pad'); padRows();
    hint.style.display = 'none'; toastOff();
  pMeasureDraw(); syncBall(); syncInert(); psync(); pMeasureFit(false); padEl.querySelector('.pl-ro').focus({ preventScroll: true }); }
/* 舊版改出的斜牆沿用既有牆長編輯器；圖上計算值不當成新實測，明確核對後才計坪數。 */
function pMeasureReview(r) { if (!r || !r.measure || !r.measure.review || !plan.rooms.includes(r)) return;
  psel = { k: 'room', rid: r.id }; pauto = null; prender(); psync();
  const rows = r.pts.map((p, i) => `<button class="btn opt" type="button" data-measure-edit="${i}"><span><b>第 ${i + 1} 面 · ${fmt(wGeo(r,
    i).L)} mm</b><small>${r.measure.values[i] == null ? '待核對' : r.measure.auto.includes(i) ? '算出來的，待核對' :
    '原量測值仍相符'} · 點一下改長度</small></span></button>`).join('');
  openSheet('核對房間尺寸', `<p>這間房在其他版本改過形狀，已填的尺寸和形狀都保留。核對完成前不計坪數。</p><p><b>圖上計算長度（mm）</b><br>這些是目前圖形的長度；請逐面和現場量測核對，錯的可點該面修改。</p><div class="opts">${
    rows}<button class="btn pri" type="button" data-measure-confirm>已逐面核對，使用這張圖</button><button class="btn" type="button" data-measure-hold>保留待核對</button></div>`);
  sheet.onclick = e => { const edit = e.target.closest('[data-measure-edit]');
    if (edit) { if (!plive(r) || !r.measure || !r.measure.review) return; const i = +edit.dataset.measureEdit;
      if (!Number.isInteger(i) || i < 0 || i >= nW(r)) return;
      closeSheet(true); psel = { k: 'wall', rid: r.id, i }; return pChip('w:' + i, true); }
    if (e.target.closest('[data-measure-confirm]')) return pMeasureConfirmReview(r.id);
    if (e.target.closest('[data-measure-hold]')) closeSheet(); }; }
function pMeasureConfirmReview(rid) { const r = proom(rid); if (!r || !r.measure || !r.measure.review || !plive(r)) return;
  const bad = padBad(r); if (bad) return toast(`這張圖${bad}，請先修正牆長。`);
  ppush(); delete r.measure; closeSheet(true); psel = pauto = { k: 'room', rid: r.id };
  pdone(`尺寸已核對 · ${proomPing(r)} 坪。`); pfitBox(pbox([r]), true, 0.5); }
function pMeasureFit(animate) { const r = pMeasureRoom(); if (!r) return; app.classList.remove('pl-gapc'); padRows();
  if (ppad.gap && !LS() && bar.style.display === 'flex' && bar.offsetTop < 220) { app.classList.add('pl-gapc'); padRows(); }
  pgo(pDimFitView(r, pview, pDimViewport(), 0.5), animate !== false); }
function pMeasureDraw(msg, info) { const r = pMeasureRoom(); if (!r) return closePad(); const i = ppad.index, val = r.measure.values[i],
  auto = r.measure.auto.includes(i), ro = padEl.querySelector('.pl-ro'), sp = ro.querySelector('span');
  ro.querySelector('b').textContent = `第 ${i + 1} 面／共 ${nW(r)} 面`;
  sp.textContent = msg || (auto ? '算出來的，量一下對不對' : val == null ? '還沒填尺寸' : '已量過，可重打這一面'); sp.classList.toggle('pl-bad', !!msg && !info);
  ro.querySelector('output').innerHTML = ppad.v ? `${fmt(+ppad.v)}<small>mm</small>` : `<i>${val == null ? '？' : fmt(
    val)}</i><small>mm</small>`; padEl.querySelector('[data-qk="undo"]').disabled = !pU.length; pask(true); }
function pMeasureSelect(index) { const r = pMeasureRoom(); if (!r) return; index = (index + nW(r)) % nW(r);
  if (ppad.v && !pMeasureApply(false, () => pMeasureSelect(index))) return; if (!ppad) return;
  ppad.index = index; ppad.v = ''; ppad.gap = null; if (bar.style.display === 'flex') hideBar(); psel = {
    k: 'wall', rid: r.id, i: index }; pMeasureDraw(); pMeasureFit(true); }
/* 已完成的房間仍可使用原本的拖角、加角等編輯；幾何改過就回到一般房間，不留下失效的量測鎖。 */
function pMeasureAfterEdit(r) { if (!r.measure) return; const complete = Array.isArray(r.measure.values) && r.measure.values.every(v =>
  typeof v === 'number' && isFinite(v) && v > 0), m = pMeasureNormalize(r);
  if (!m || !r.measure.review && complete && (m.review || m.values.some(v => v == null))) delete r.measure; else r.measure = m; }
/* 量測也沿用改牆長的門窗保護。先在複本保留量起點，不能移動、刪小原房間的門窗後才報錯。 */
function pMeasureCandidate(r, i, length) { const result = pMeasureTry(r, i, length); if (result.err) return result;
  const c = result.room, err = r.ops.length && pOpeningsFit(r, c, i, 1e-5).err; if (err) return { err };
  return { ...result, changed: JSON.stringify(c.measure) !== JSON.stringify(r.measure) || c.pts.some((p, j) => p.some((v, k) => v !== r.pts[j][k])) || c.ops.some((o, j) => o.at !== r.ops[j].at) }; }
function pMeasureShowMismatch(problem) { const r = pMeasureRoom(); if (!r) return; ppad.gap = problem; const id = r.id, i = ppad.index,
  entered = +ppad.v, expected = problem.expected;
  const square = () => { const R = pMeasureRoom(); if (!R || R.id !== id || ppad.index !== i) return;
    if (R.measure.values[i] == null) { const result = pMeasureCandidate(R, i, expected); if (result.err) return shake(result.err);
      if (!result.room.measure.auto.includes(i)) result.room.measure.auto.push(i); result.room.measure.auto.sort((a, b) => a - b);
      ppush(); Object.assign(R, result.room); psave(); }
    ppad.gap = null; ppad.v = ''; hideBar(); psync();
    pMeasureDraw(`這面依已量尺寸為 ${fmt(expected)} mm`, true); pMeasureFit(true); toast(`拉成方正：這面保留 ${fmt(expected)} mm（輸入 ${fmt(entered)}，差 ${
      fmt(Math.abs(entered - expected))} mm）。`, false); };
  const redo = () => { if (!pMeasureRoom()) return; ppad.gap = null; ppad.v = ''; hideBar(); pMeasureDraw('點要重打的那面牆，或直接重打', true);
    pMeasureFit(true); };
  showBar(`量的尺寸對不起來：這面打 ${fmt(entered)}，應為 ${fmt(expected)}，差 ${fmt(Math.abs(entered - expected))} mm。`, [['拉成方正', square, 'pri'], ['重打一面', redo]]);
  pMeasureDraw('量的尺寸對不起來，先選上方操作', true); pMeasureFit(true); }
function pMeasureApply(finish, retry) { const r = pMeasureRoom(); if (!r) return false; const i = ppad.index, v = ppad.v;
  if (!v) { if (r.measure.values[i] == null) { shake('先打這面牆的長度'); return false; } return true; }
  if (!(+v >= 10 && +v <= 99999)) { shake('尺寸需為 10～99,999 mm'); return false; }
  const approved = ppad.approved === v; ppad.approved = null;
  if (!approved && pMeasureSuspect(r, i, +v)) { pMeasureConfirmLength(retry); return false; }
  const result = pMeasureCandidate(r, i, +v); if (result.err) { if (result.mismatch) pMeasureShowMismatch(result.mismatch);
    else shake(result.err); return false; }
  if (result.changed) { ppush({ rid: r.id, index: i }); Object.assign(r, result.room); psave(); }
  ppad.v = ''; ppad.gap = null; if (bar.style.display === 'flex') hideBar(); psync();
  if (finish && !pMeasurePending(r)) { const auto = r.measure.auto.map(j => j + 1), ov = povNew(); pMeasureDone();
    toast(`圍好了 · ${proomPing(r)} 坪${auto.length ? `。第 ${auto.join('、')} 面是算出來的，量一下對不對。` : ''}${ov ? `。${ov}。` : ''}`, true); return true; }
  return true;  /* 成功後由換面或結束量測的呼叫端取景一次。 */
}
/* 還沒填尺寸就按鍵盤的復原，收回的是輪廓本身：照樣讓人一鍵重畫，但講明拿掉了什麼、怎麼拿回來。 */
function pMeasureKey(q) { const r = pMeasureRoom(); if (!r) return; if (q === 'done') return pMeasureDone(true);
  if (q === 'undo') { pUndo(); if (!proom(r.id)) toast('輪廓拿掉了。按「重做」可以拿回來。'); return; }
  const v = padDigits(ppad.v, q);
  if (ppad.warn && v != null) { ppad.warn = null; ppad.approved = null; hideBar(); pMeasureFit(true); }
  if (ppad.gap) { if (q === 'next') return shake('先選「拉成方正」或「重打一面」'); ppad.gap = null; if (bar.style.display === 'flex') hideBar();
    pMeasureFit(true); }
  if (v != null) ppad.v = v;
  else if (q === 'prev') return pMeasureSelect(ppad.index - 1);
  else if (q === 'next') { const old = ppad.index; if (!pMeasureApply(true, () => pMeasureKey('next')) || !ppad) return; const R = pMeasureRoom(), n = nW(R);
    let next = (old + 1) % n;
    for (let k = 1; k <= n; k++) { const j = (old + k) % n; if (R.measure.values[j] == null) { next = j; break; } } return pMeasureSelect(next); }
  pMeasureDraw(); }
function pMeasureDone(saveInput) { const r = pMeasureRoom(); if (!r) return closePad(); const discarded = !!(saveInput && ppad.v &&
  (ppad.gap || !pMeasureApply(false, () => pMeasureDone(true)))); if (ppad && ppad.warn) return;
  closePad(); psel = pauto = { k: 'room', rid: r.id }; prender(); psync(); pfitBox(pbox([r]), true, 0.5);
  if (discarded) toast('這次輸入未套用，形狀和已填尺寸都留著了。點牆上的數字可以接著填。', false);
  else if (pMeasurePending(r)) toast('形狀和已填尺寸留著了；點這間房間可以接著填，填完才算坪數。', false); }

/* GZ-MOBILE:END plan-outline */
