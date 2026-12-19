// 87) 室內空間交換格式（interior-space，草案 version 0）：驗證、轉成現場方塊、以及把房間模擬器／構作平面圖／天花板鋪板的專案檔轉成這個格式。
// 這一段不碰畫面，只吃資料、吐資料。座標：x 向右、y 向下（=編輯器的 Z）、z 向上（=編輯器的 Y），mm。
const SP_EPS = 0.5, SP_T = 150, SP_SLAB = 150, SP_MAX = 300, SP_LIM = 100000;
const SP_OPEN = { door: { bottom: 0, height: 2100 }, opening: { bottom: 0, height: 2100 }, window: { bottom: 900, height: 1200 } };
const spNum = (v) => typeof v === 'number' && Number.isFinite(v), spPt = (p) => Array.isArray(p) && p.length === 2 && p.every(spNum);
const spCross = (a, b) => a[0] * b[1] - a[1] * b[0], spDot = (a, b) => a[0] * b[0] + a[1] * b[1], spSub = (a, b) => [a[0] - b[0], a[1] - b[1]], spLen = (a) => Math.hypot(a[0], a[1]);
const spOnSeg = (p, a, b) => { const d = spSub(b, a), L = spLen(d), q = spSub(p, a); return Math.abs(spCross(d, q)) <= 0.01 * L && spDot(d, q) >= -0.01 * L && spDot(d, q) <= L * L + 0.01 * L; };
function spTouch(p1, p2, p3, p4) { // 兩條線段相交、重疊或互相碰到
  const d1 = spCross(spSub(p4, p3), spSub(p1, p3)), d2 = spCross(spSub(p4, p3), spSub(p2, p3)), d3 = spCross(spSub(p2, p1), spSub(p3, p1)), d4 = spCross(spSub(p2, p1), spSub(p4, p1));
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return spOnSeg(p1, p3, p4) || spOnSeg(p2, p3, p4) || spOnSeg(p3, p1, p2) || spOnSeg(p4, p1, p2);
}
const spInPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function spValidate(doc) {
  const E = [], ids = new Set();
  const id = (o, where) => { if (o.id == null) return; if (typeof o.id !== 'string' || !o.id || o.id.length > 128) E.push(`${where}的 id 必須是 1–128 字的文字`); else if (ids.has(o.id)) E.push(`${where}的 id「${o.id}」和別的重複`); else ids.add(o.id); };
  const nm = (o, where) => { if (o.name != null && typeof o.name !== 'string') E.push(`${where}的名稱（name）必須是文字`); };
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['內容不是一份室內空間資料'];
  if (doc.schema !== 'interior-space') E.push('schema 必須是 "interior-space"');
  if (doc.version !== 0) E.push(`這個版本（version ${JSON.stringify(doc.version)}）這裡讀不了，目前只認得 0`);
  if (doc.units !== 'mm') E.push('units 必須是 "mm"');
  if (doc.coordinateSystem !== 'x-right-y-down-z-up') E.push('coordinateSystem 必須是 "x-right-y-down-z-up"');
  const rooms = doc.rooms ?? [], solids = doc.solids ?? [];
  if (!Array.isArray(rooms)) { E.push('rooms 必須是陣列'); return E; }
  if (!Array.isArray(solids)) { E.push('solids 必須是陣列'); return E; }
  if (!rooms.length && !solids.length) E.push('裡面沒有房間，也沒有樑柱');
  if (rooms.length > 50) E.push('房間最多 50 個'); if (solids.length > 1000) E.push('樑柱等實體最多 1000 個');
  const lim = (v) => spNum(v) && Math.abs(v) <= SP_LIM;
  rooms.forEach((r, ri) => {
    const w = `第 ${ri + 1} 個房間`; if (!r || typeof r !== 'object') return E.push(`${w}不是物件`); id(r, w); nm(r, w);
    const o = r.outline; if (!Array.isArray(o) || o.length < 3 || o.length > 200 || !o.every(p => spPt(p) && p.every(lim))) return E.push(`${w}的輪廓（outline）必須是 3–200 個 [x,y] 點，座標不超過 ${SP_LIM}`);
    const n = o.length;
    if (r.height != null && !(spNum(r.height) && r.height >= 100 && r.height <= SP_LIM)) E.push(`${w}的淨高（height）必須在 100–${SP_LIM} 之間`);
    if (r.wallThickness != null && !(spNum(r.wallThickness) && r.wallThickness >= 0 && r.wallThickness <= 2000)) E.push(`${w}的牆厚（wallThickness）必須在 0–2000 之間`);
    let short = false; for (let i = 0; i < n; i++) if (spLen(spSub(o[(i + 1) % n], o[i])) < 1) { short = true; E.push(`${w}的輪廓 edge ${i} 長度不到 1 mm（轉角重複了？）`); }
    if (!short) { for (let i = 0; i < n; i++) { const a = spSub(o[i], o[(i - 1 + n) % n]), b = spSub(o[(i + 1) % n], o[i]); if (Math.abs(spCross(a, b)) <= 0.01 * Math.max(spLen(a), spLen(b)) && spDot(a, b) < 0) E.push(`${w}的輪廓在第 ${i} 個轉角原路折回`); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (j === i + 1 || (i === 0 && j === n - 1)) continue; if (spTouch(o[i], o[(i + 1) % n], o[j], o[(j + 1) % n])) E.push(`${w}的輪廓 edge ${i} 和 edge ${j} 交叉、重疊或相碰`); } }
    if (r.walls != null && !Array.isArray(r.walls)) E.push(`${w}的 walls 必須是陣列`); if (r.openings != null && !Array.isArray(r.openings)) E.push(`${w}的 openings 必須是陣列`);
    const walls = Array.isArray(r.walls) ? r.walls : [], ops = Array.isArray(r.openings) ? r.openings : [], seen = new Set(), byEdge = {};
    if (ops.length > 200) E.push(`${w}的開口最多 200 個`);
    walls.forEach((x, k) => { const ww = `${w}的第 ${k + 1} 筆牆設定`; if (!x || !Number.isInteger(x.edge) || x.edge < 0 || x.edge >= n) return E.push(`${ww}：edge 必須是 0 到 ${n - 1} 的整數`); if (seen.has(x.edge)) E.push(`${ww}：edge ${x.edge} 重複設定`); seen.add(x.edge); nm(x, ww);
      if (x.thickness != null && !(spNum(x.thickness) && x.thickness >= 0 && x.thickness <= 2000)) E.push(`${ww}：厚度必須在 0–2000 之間`);
      if (x.height != null && !(spNum(x.height) && x.height > 0 && (r.height == null || x.height <= r.height + SP_EPS))) E.push(`${ww}：牆高必須是正數，而且不超過房間淨高`); });
    ops.forEach((x, k) => { const ww = `${w}的第 ${k + 1} 個開口`; if (!x || typeof x !== 'object') return E.push(`${ww}不是物件`); id(x, ww); nm(x, ww); if (!Number.isInteger(x.edge) || x.edge < 0 || x.edge >= n) return E.push(`${ww}：edge 必須是 0 到 ${n - 1} 的整數`);
      if (!['door', 'window', 'opening'].includes(x.type)) E.push(`${ww}：type 必須是 door、window 或 opening`);
      if (!spNum(x.offset) || !spNum(x.width) || x.offset < 0 || x.width <= 0) return E.push(`${ww}：offset 不可為負、width 必須大於 0`);
      if ((x.bottom != null && !(spNum(x.bottom) && x.bottom >= 0)) || (x.height != null && !(spNum(x.height) && x.height > 0))) return E.push(`${ww}：bottom 不可為負、height 必須大於 0`);
      const L = spLen(spSub(o[(x.edge + 1) % n], o[x.edge])), wl = walls.find(y => y && y.edge === x.edge) || {}, wh = wl.height ?? r.height;
      if (x.offset + x.width > L + SP_EPS) E.push(`${ww}：超出牆長（${x.offset} + ${x.width} > ${Math.round(L * 10) / 10}）`);
      if (wh != null && x.bottom != null && x.bottom >= wh - SP_EPS) E.push(`${ww}：下緣不低於牆高`);
      if (wh != null && x.bottom != null && x.height != null && x.bottom + x.height > wh + SP_EPS) E.push(`${ww}：頂端超出牆高`);
      (byEdge[x.edge] ||= []).push(x); });
    Object.values(byEdge).forEach(l => { l.sort((a, b) => a.offset - b.offset); for (let i = 1; i < l.length; i++) if (l[i].offset < l[i - 1].offset + l[i - 1].width - SP_EPS) E.push(`${w}：edge ${l[i].edge} 上的開口互相重疊`); });
  });
  solids.forEach((c, k) => { const w = `第 ${k + 1} 個實體`; if (!c || typeof c !== 'object') return E.push(`${w}不是物件`); id(c, w); nm(c, w);
    if (!spPt(c.center) || !c.center.every(lim)) E.push(`${w}：center 必須是 [x,y]`);
    if (!spPt(c.size) || c.size.some(v => v <= 0 || v > SP_LIM)) E.push(`${w}：size 必須是兩個正數`);
    if (c.rotation != null && !spNum(c.rotation)) E.push(`${w}：rotation 必須是數字（度）`);
    if (c.bottom != null && !lim(c.bottom)) E.push(`${w}：bottom 必須是數字`);
    if (c.height != null && !(spNum(c.height) && c.height > 0 && c.height <= SP_LIM)) E.push(`${w}：height 必須大於 0`);
    if (c.kind != null && typeof c.kind !== 'string') E.push(`${w}：kind 必須是文字`); });
  return E;
}
const SP_AX = [['x0', 'x1'], ['y0', 'y1'], ['z0', 'z1']];
const spB = (name, x0, x1, y0, y1, z0, z1) => ({ name, x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0, z1 });
function spCut(b, v) { // 盒子 b 挖掉 v，回傳剩下的盒子（最多 6 個）
  if (SP_AX.some(([a, c]) => v[c] <= b[a] + SP_EPS || v[a] >= b[c] - SP_EPS)) return [b];
  const out = []; let cur = { ...b };
  for (const [a, c] of SP_AX) { if (v[a] > cur[a] + SP_EPS) out.push({ ...cur, [c]: v[a] }); if (v[c] < cur[c] - SP_EPS) out.push({ ...cur, [a]: v[c] }); cur = { ...cur, [a]: Math.max(cur[a], v[a]), [c]: Math.min(cur[c], v[c]) }; }
  return out.filter(x => !SP_AX.some(([a, c]) => x[c] - x[a] <= SP_EPS));
}
function spRects(poly) { // 正交多邊形 → 長方形（依 x 切條，相鄰同區間合併）
  const xs = [...new Set(poly.map(p => Math.round(p[0] * 10) / 10))].sort((a, b) => a - b), n = poly.length, strips = [];
  for (let k = 0; k + 1 < xs.length; k++) { const xm = (xs[k] + xs[k + 1]) / 2, ys = [];
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if (Math.abs(a[1] - b[1]) < SP_EPS && Math.min(a[0], b[0]) < xm && xm < Math.max(a[0], b[0])) ys.push(a[1]); }
    ys.sort((a, b) => a - b); const iv = []; for (let i = 0; i + 1 < ys.length; i += 2) iv.push([ys[i], ys[i + 1]]); strips.push({ x0: xs[k], x1: xs[k + 1], iv }); }
  const out = []; let open = [];
  strips.forEach(s => { const next = []; s.iv.forEach(v => { const j = open.findIndex(o => Math.abs(o.y0 - v[0]) < SP_EPS && Math.abs(o.y1 - v[1]) < SP_EPS); if (j >= 0) { const o = open.splice(j, 1)[0]; o.x1 = s.x1; next.push(o); } else next.push({ x0: s.x0, x1: s.x1, y0: v[0], y1: v[1] }); }); out.push(...open); open = next; });
  out.push(...open); return out;
}
// opts.height：檔案沒寫淨高時使用者補的值；opts.rooms：只匯入這些索引的房間；opts.hidden：要設成隱藏的實體 id
// 回傳 { boxes:[{name,pos,size,hide?}]（編輯器座標）, skipped, notes, center:[X,Z], needHeight?, error? }
function spToBoxes(doc, opts = {}) {
  const skipped = [], notes = [], all = doc.rooms || [], hidden = new Set(opts.hidden || []), fin = () => [...new Set(skipped)];
  const rName = (r) => r.name || `房間${all.length > 1 ? ' ' + (all.indexOf(r) + 1) : ''}`;
  const area = (o) => { let A = 0; for (let i = 0; i < o.length; i++) A += spCross(o[i], o[(i + 1) % o.length]); return Math.abs(A) / 2; };
  // a 整間在 b 裡面：每個轉角都在 b 裡或 b 的邊上，而且 a 每一邊中點往自己室內退 1 mm 的點也在 b 裡（只看轉角會把卡在 b 凹口裡的房間誤認成在裡面）
  const within = (a, b) => { const o = a.outline, n = o.length; let A = 0; for (let i = 0; i < n; i++) A += spCross(o[i], o[(i + 1) % n]); const sg = Math.sign(A) || 1;
    return o.every(p => spInPoly(b.outline, p[0], p[1]) || b.outline.some((q, i) => spOnSeg(p, q, b.outline[(i + 1) % b.outline.length])))
      && o.every((p, i) => { const q = o[(i + 1) % n], d = spSub(q, p), L = spLen(d) || 1; return spInPoly(b.outline, (p[0] + q[0]) / 2 - d[1] / L * sg, (p[1] + q[1]) / 2 + d[0] / L * sg); }); };
  // 房間套房間：整間畫在另一間裡面的，牆和地板會全被外面那間的室內切掉，所以不帶，並講清楚
  const rooms = all.filter((_, i) => !opts.rooms || opts.rooms.includes(i)).filter((r, i, arr) => { const host = arr.find((q, j) => j !== i && within(r, q) && (area(q.outline) > area(r.outline) + 1 || j < i));
    if (host) skipped.push(`「${rName(r)}」整間畫在「${rName(host)}」的範圍裡面，沒有帶入（房間不能套房間，請把外面那間的輪廓改成繞過它）`); return !host; });
  if (!(opts.height > 0) && (rooms.some(r => r.height == null) || (!rooms.length && (doc.solids || []).some(c => c.height == null)))) return { boxes: [], skipped: fin(), notes, needHeight: true };
  // 沒寫高度、又不在任何房間裡的實體，用檔案裡最高的淨高（規格 4.2）
  const hOf = (r) => r.height ?? opts.height, hs = all.map(r => r.height ?? (opts.height > 0 ? opts.height : null)).filter(v => v != null), topAll = hs.length ? Math.max(...hs) : (opts.height > 0 ? opts.height : null);
  // 幾乎水平或垂直的邊（歪不到 0.5 mm 或 0.01°）先對齊成真正的水平垂直，後面才不會一邊當它是正的、一邊當它是斜的
  const snap = (o) => { const n = o.length, px = o.map((_, i) => i), py = px.slice(), f = (p, i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
    o.forEach((a, i) => { const j = (i + 1) % n, b = o[j], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]), L = Math.hypot(dx, dy); if (dx < dy && (dx < SP_EPS || dx < L * 1.75e-4)) px[f(px, j)] = f(px, i); else if (dy < dx && (dy < SP_EPS || dy < L * 1.75e-4)) py[f(py, j)] = f(py, i); });
    return o.map((p, i) => [o[f(px, i)][0], o[f(py, i)][1]]); };
  let shell = []; const solidsOut = [], voids = [], inner = [];
  rooms.forEach((r) => {
    const o = snap(r.outline), n = o.length, rn = rName(r), H = hOf(r), foot = [];
    if (o.some((p, i) => spLen(spSub(o[(i + 1) % n], p)) < SP_EPS)) { skipped.push(`「${rn}」的輪廓有太短的邊，沒有帶入`); return; }
    let A = 0; for (let i = 0; i < n; i++) A += spCross(o[i], o[(i + 1) % n]); const s = Math.sign(A) || 1;
    const dir = o.map((p, i) => { const d = spSub(o[(i + 1) % n], p), L = spLen(d); return [d[0] / L, d[1] / L]; }), nor = dir.map(d => [d[1] * s, -d[0] * s]);
    const wOf = (i) => (r.walls || []).find(x => x.edge === i) || {}, T = dir.map((_, i) => (wOf(i).thickness ?? r.wallThickness ?? SP_T));
    if (r.wallThickness == null && dir.some((_, i) => wOf(i).thickness == null)) notes.push(`「${rn}」的檔案沒寫牆厚，用這裡的預設值 ${SP_T}`);
    const axial = dir.map(d => d[0] === 0 || d[1] === 0), ortho = axial.every(Boolean);
    const convex = (i) => spCross(dir[(i - 1 + n) % n], dir[i]) * s > 1e-6;
    const strip = (i, u0, u1, z0, z1, nm) => { const P = o[i], p0 = [P[0] + dir[i][0] * u0, P[1] + dir[i][1] * u0], p1 = [P[0] + dir[i][0] * u1 + nor[i][0] * T[i], P[1] + dir[i][1] * u1 + nor[i][1] * T[i]]; return spB(nm, p0[0], p1[0], p0[1], p1[1], z0, z1); };
    for (let i = 0; i < n; i++) { const w = wOf(i), nm = `${rn}・${w.name || '牆 ' + (i + 1)}`, L = spLen(spSub(o[(i + 1) % n], o[i])), h = w.height ?? H, ops = (r.openings || []).filter(x => x.edge === i);
      if (T[i] <= 0) { if (ops.length) notes.push(`「${nm}」這一邊沒有牆，上面的 ${ops.length} 個門窗不處理`); continue; }
      if (!axial[i]) { skipped.push(`「${nm}」是斜的牆（現場物件不能旋轉）`); continue; }
      const j1 = (i + 1) % n, ax = dir[i][0] === 0 ? 'x' : 'y', sg = Math.sign(ax === 'x' ? nor[i][0] : nor[i][1]), wb = Object.assign(strip(i, 0, L + (convex(j1) ? T[j1] : 0), 0, h, nm), { ax }); shell.push(wb); foot.push(wb); // 只在終點的凸角多伸一段，轉角不重疊
      ops.forEach((x) => { const d = SP_OPEN[x.type] || SP_OPEN.opening, b = Math.min(x.bottom ?? d.bottom, h), t = Math.min(b + (x.height ?? d.height), h), tag = x.name ? `「${x.name}」` : ({ door: '門', window: '窗', opening: '門洞' })[x.type] || '開口';
        if (x.bottom == null || x.height == null) notes.push(`「${nm}」上的${tag}沒有完整的高度資料，用預設值（下緣 ${b}、上緣 ${t}）`);
        if (t - b > SP_EPS) voids.push(Object.assign(strip(i, x.offset, x.offset + x.width, b, t, ''), { ax, sg })); });
    }
    if (!ortho) { skipped.push(`「${rn}」的輪廓有斜邊，地板和天花樓板沒有畫`); return; }
    spRects(o).forEach(q => inner.push(spB('', q.x0, q.x1, q.y0, q.y1, 0, H)));
    const Qs = []; for (let i = 0; i < n; i++) { const j = (i - 1 + n) % n, a = [o[i][0] + nor[j][0] * T[j], o[i][1] + nor[j][1] * T[j]], b = [o[i][0] + nor[i][0] * T[i], o[i][1] + nor[i][1] * T[i]];
      if (Math.abs(spCross(dir[j], dir[i])) < 1e-6) { Qs.push(a); if (spLen(spSub(a, b)) > SP_EPS) Qs.push(b); } else Qs.push(Math.abs(dir[j][0]) > 0.5 ? [b[0], a[1]] : [a[0], b[1]]); }
    // 凹口或縫比兩倍牆厚還窄時，往外推出來的輪廓會自己打結；這時改用「室內 + 每道牆的腳印」拼出地板，重疊的後面會去掉
    const m = Qs.length, knot = Qs.some((p, i) => spLen(spSub(Qs[(i + 1) % m], p)) < SP_EPS) || Qs.some((p, i) => Qs.some((q, j) => j > i + 1 && !(i === 0 && j === m - 1) && spTouch(p, Qs[(i + 1) % m], q, Qs[(j + 1) % m])));
    const rc = (knot ? [...spRects(o), ...foot] : spRects(Qs)).filter(q => q.x1 - q.x0 > SP_EPS && q.y1 - q.y0 > SP_EPS);
    rc.forEach((q) => shell.push(spB(`${rn}・地板`, q.x0, q.x1, q.y0, q.y1, -SP_SLAB, 0)));
    rc.forEach((q) => shell.push(spB(`${rn}・天花樓板`, q.x0, q.x1, q.y0, q.y1, H, H + SP_SLAB)));
  });
  // 門窗挖穿所有疊在那裡的牆（相鄰房間共用的牆只要其中一間有寫）；牆與樓板不可長進任何房間的室內；互相重疊的只留一份
  if (shell.length * (voids.length + inner.length + 1) > 2e6) return { boxes: [], skipped: fin(), notes, center: [0, 0], error: '這份檔案太複雜（牆和門窗太多），這裡處理不了' };
  { const ws = shell.filter(b => b.ax); // 門窗洞往外一路挖穿疊在後面的平行牆：相鄰房間的牆厚不同、或圖面差了幾 mm，洞裡都不該留一片牆
    voids.forEach((v) => { const [lo, hi, ul, uh] = v.ax === 'x' ? ['x0', 'x1', 'y0', 'y1'] : ['y0', 'y1', 'x0', 'x1'], st = v.sg > 0 ? v[hi] : v[lo]; let d = st, ch = true;
      while (ch && Math.abs(d - st) <= 2000) { ch = false; for (const w of ws) { if (w.ax !== v.ax || w[uh] <= v[ul] + SP_EPS || w[ul] >= v[uh] - SP_EPS || w.z1 <= v.z0 + SP_EPS || w.z0 >= v.z1 - SP_EPS) continue;
        if (v.sg > 0 ? (w[lo] <= d + SP_EPS && w[hi] > d + SP_EPS) : (w[hi] >= d - SP_EPS && w[lo] < d - SP_EPS)) { d = v.sg > 0 ? w[hi] : w[lo]; ch = true; } } }
      if (v.sg > 0) v[hi] = d; else v[lo] = d; }); }
  for (const v of voids) shell = shell.flatMap(b => b.ax ? spCut(b, v) : [b]);
  for (const v of inner) shell = shell.flatMap(b => spCut(b, v));
  if (shell.length > 2000) return { boxes: [], skipped: fin(), notes, center: [0, 0], error: `會轉出 ${shell.length} 個以上的現場物件，超過上限 ${SP_MAX} 個` };
  { const keep = []; for (const b of shell) { let ps = [b]; for (const k of keep) ps = ps.flatMap(p => spCut(p, k)); keep.push(...ps); } shell = keep; }
  const KN = { beam: '樑', column: '柱', partition: '隔間' };
  const off = all.filter(r => !rooms.includes(r)); // 沒勾選的房間：裡面的樑柱隔間也不帶
  (doc.solids || []).forEach((c, k) => { if (off.some(r => spInPoly(r.outline, c.center[0], c.center[1])) && !rooms.some(r => spInPoly(r.outline, c.center[0], c.center[1]))) return; const nm = c.name || `${KN[c.kind] || '現場物件'} ${k + 1}`, rot = (((c.rotation || 0) % 180) + 180) % 180, q = Math.abs(rot - 90) < 0.01;
    if (rot > 0.01 && rot < 179.99 && !q) return skipped.push(`「${nm}」轉了 ${Math.round(c.rotation * 10) / 10}°（現場物件不能旋轉）`);
    const sx = q ? c.size[1] : c.size[0], sy = q ? c.size[0] : c.size[1], b = c.bottom ?? 0, home = rooms.find(r => spInPoly(r.outline, c.center[0], c.center[1])), t = c.height != null ? b + c.height : (home ? hOf(home) : topAll);
    if (t == null || t - b <= SP_EPS) return skipped.push(`「${nm}」沒有高度資料，也沒有房間淨高可以推算`);
    const bx = spB(nm, c.center[0] - sx / 2, c.center[0] + sx / 2, c.center[1] - sy / 2, c.center[1] + sy / 2, b, t); if (c.id != null && hidden.has(c.id)) bx.hide = 1; solidsOut.push(bx); });
  const r1 = (v) => Math.round(v * 10) / 10, out = [...shell, ...solidsOut].filter(b => r1(b.x1 - b.x0) > 0 && r1(b.y1 - b.y0) > 0 && r1(b.z1 - b.z0) > 0), cnt = {}, seq = {};
  out.forEach(b => cnt[b.name] = (cnt[b.name] || 0) + 1);
  const ps = rooms.length ? rooms.flatMap(r => r.outline) : out.flatMap(b => [[b.x0, b.y0], [b.x1, b.y1]]), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const center = ps.length ? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] : [0, 0];
  if (out.length > SP_MAX) return { boxes: [], skipped: fin(), notes, center, error: `會轉出 ${out.length} 個現場物件，超過上限 ${SP_MAX} 個` };
  return { boxes: out.map(b => { const sfx = cnt[b.name] > 1 ? `-${seq[b.name] = (seq[b.name] || 0) + 1}` : ''; return { name: b.name.slice(0, 40 - sfx.length) + sfx, pos: [r1((b.x0 + b.x1) / 2), r1((b.z0 + b.z1) / 2), r1((b.y0 + b.y1) / 2)], size: [r1(b.x1 - b.x0), r1(b.z1 - b.z0), r1(b.y1 - b.y0)], ...(b.hide ? { hide: 1 } : {}) }; }), skipped: fin(), notes, center };
}
const SP_HEAD = () => ({ schema: 'interior-space', version: 0, units: 'mm', coordinateSystem: 'x-right-y-down-z-up' });
// 房間模擬器專案（schemaVersion 1–3）→ 交換格式
function spFromRoomSpace(p) {
  const notes = [], hidden = [], P = p.room.points.map(q => [q.x, q.y]), n = P.length;
  // 同一直線上的中間轉角拿掉（它整間只有一個牆厚，不會少資料），門窗才能用「edge + 從起點量的距離」表示
  const keep = P.map((b, i) => { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n], u = spSub(b, a), v = spSub(c, b); return !(Math.abs(spCross(u, v)) <= 0.01 * Math.max(spLen(u), spLen(v)) && spDot(u, v) > 0); });
  const K = P.filter((_, i) => keep[i]), m = K.length, openings = [];
  (p.markers || []).forEach((mk) => { const si = p.room.points.findIndex(q => q.id === mk.wallStartId), ei = p.room.points.findIndex(q => q.id === mk.wallEndId); if (si < 0 || ei < 0 || si === ei) return notes.push(`「${mk.name}」找不到它所在的牆，沒有帶入`);
    const a = P[si], t = spSub(P[ei], a), tl = spLen(t) || 1; let e = -1;
    for (let k = 0; k < m; k++) { const A = K[k], B = K[(k + 1) % m], d = spSub(B, A); if (spOnSeg(a, A, B) && spLen(spSub(B, a)) > SP_EPS && spDot(d, t) > 0.999 * spLen(d) * tl) { e = k; break; } }
    if (e < 0) return notes.push(`「${mk.name}」找不到它所在的牆，沒有帶入`);
    openings.push({ id: mk.id, edge: e, type: mk.type === 'window' ? 'window' : 'door', offset: spLen(spSub(a, K[e])) + mk.offset, width: mk.width, name: mk.name }); });
  const solids = (p.elements || []).map((e) => { if (e.visible === false) hidden.push(e.id); return { id: e.id, kind: e.type, name: e.name, center: [e.x, e.y], size: [e.width, e.depth], rotation: e.rotation || 0, bottom: e.z, height: e.height }; });
  if (hidden.length) notes.push(`有 ${hidden.length} 個構件在房間模擬器裡是隱藏的，帶進來後一樣設成隱藏`);
  return { doc: { ...SP_HEAD(), name: p.name, source: { app: 'room-space' }, rooms: [{ id: p.id, name: p.name, outline: K, height: p.room.height, wallThickness: p.room.wallThickness, ...(openings.length ? { openings } : {}) }], ...(solids.length ? { solids } : {}) }, notes, hidden };
}
// 構作手機版平面圖（plan 物件）→ 交換格式
function spFromGouzuo(plan) {
  const notes = [], rooms = [], solids = []; let ri = 0, wi = 0;
  const pending = (r) => { if (!r.measure) return false; const v = r.measure.values; return r.measure.review === true || !Array.isArray(v) || v.length !== r.pts.length || v.some(x => !(spNum(x) && x >= 1)); };
  const opH = (op) => { const d = op.k === 'w' ? SP_OPEN.window : SP_OPEN.door, known = op.k === 'w' ? (spNum(op.sill) && spNum(op.h)) : spNum(op.h); return { b: op.k === 'w' ? (spNum(op.sill) ? op.sill : d.bottom) : 0, h: spNum(op.h) ? op.h : d.height, known }; };
  (plan.rooms || []).forEach((r) => {
    const wall = r.kind === 'wall' && !r.closed, nm = (r.name || '').trim() || (wall ? `隔間牆 ${++wi}` : `房間 ${++ri}`);
    if (wall) { const sg = r.side === 'r' ? 1 : -1, mid = r.side !== 'l' && r.side !== 'r', ns = r.pts.length - 1; let guess = 0;
      const U = []; for (let i = 0; i < ns; i++) { const d = spSub(r.pts[i + 1], r.pts[i]), L = spLen(d) || 1; U.push({ L: spLen(d), u: [d[0] / L, d[1] / L] }); }
      for (let i = 0; i < ns; i++) { const t = r.t[i] || 0, { L, u } = U[i]; if (t <= 0 || L < 1) continue; const o = [sg * u[1], -sg * u[0]], st = mid ? -t / 2 : 0;
        const e0 = i > 0 && mid ? (r.t[i - 1] || 0) / 2 : 0, e1 = i < ns - 1 ? (mid ? (r.t[i + 1] || 0) / 2 : (spCross(u, U[i + 1].u) * sg > 1e-6 ? (r.t[i + 1] || 0) : 0)) : 0;
        const piece = (u0, u1, bottom, height) => { if (u1 - u0 <= SP_EPS) return; const c = (u0 + u1) / 2; solids.push({ kind: 'partition', name: nm, center: [r.pts[i][0] + u[0] * c + o[0] * (st + t / 2), r.pts[i][1] + u[1] * c + o[1] * (st + t / 2)], size: [u1 - u0, t], rotation: ((Math.atan2(u[1], u[0]) * 180 / Math.PI) % 360 + 360) % 360, ...(bottom ? { bottom } : {}), ...(height != null ? { height } : {}) }); };
        const ops = (r.ops || []).filter(op => op.e === i).sort((a, b) => a.at - b.at); let cur = -e0;
        ops.forEach((op) => { const a0 = Math.max(0, op.at), a1 = Math.min(L, op.at + op.w), q = opH(op); if (a1 - a0 <= SP_EPS || a0 < cur - SP_EPS) return; if (!q.known) guess++;
          piece(cur, a0); if (q.b > SP_EPS) piece(a0, a1, 0, q.b); piece(a0, a1, q.b + q.h); cur = a1; });
        piece(cur, L + e1); }
      if (guess) notes.push(`「${nm}」上有 ${guess} 個門窗沒有完整的高度資料，用預設值（門高 2100；窗台 900、窗高 1200）`);
      return; }
    if (!r.closed) return notes.push(`「${nm}」還沒有圍起來，沒有帶入`);
    if (pending(r)) return notes.push(`「${nm}」的尺寸還沒填完或還在核對，沒有帶入`);
    const n = r.pts.length, t0 = r.t[0], walls = []; r.t.forEach((t, i) => { if (t !== t0) walls.push({ edge: i, thickness: t }); });
    const openings = (r.ops || []).filter(op => op.e < n).map((op) => ({ id: `op-${op.id}`, edge: op.e, type: op.k === 'w' ? 'window' : op.dt === 'open' ? 'opening' : 'door', offset: op.at, width: op.w, ...(op.k === 'w' ? { ...(spNum(op.sill) ? { bottom: op.sill } : {}), ...(spNum(op.h) ? { height: op.h } : {}) } : (spNum(op.h) ? { bottom: 0, height: op.h } : {})) }));
    rooms.push({ id: `room-${r.id}`, name: nm, outline: r.pts.map(q => [q[0], q[1]]), wallThickness: t0, ...(walls.length ? { walls } : {}), ...(openings.length ? { openings } : {}) });
  });
  return { doc: { ...SP_HEAD(), name: '構作平面圖', source: { app: 'gouzuo' }, rooms, ...(solids.length ? { solids } : {}) }, notes, hidden: [] };
}
// 天花板鋪板專案（config.room）→ 交換格式；holes=true 才把不鋪區域當成到天花的柱帶入
function spFromCeiling(room, holes) {
  const outline = Array.isArray(room.points) ? room.points.map(q => [q.x, q.y]) : [[0, 0], [room.width, 0], [room.width, room.depth], [0, room.depth]];
  const solids = holes ? (room.holes || []).map((h, i) => ({ kind: 'other', name: `不鋪區域 ${i + 1}`, center: [h.x + h.width / 2, h.y + h.depth / 2], size: [h.width, h.depth] })) : [];
  return { doc: { ...SP_HEAD(), name: '天花板鋪板的房間', source: { app: 'ceiling-layout' }, rooms: [{ name: '房間', outline }], ...(solids.length ? { solids } : {}) }, notes: ['天花板鋪板的專案只有平面輪廓，沒有牆厚、門窗和高度'], hidden: [] };
}
// 讀一段文字：認出是哪種檔案。回傳 { error } 或 { kind, label, holes, make(opt) → { doc, notes, hidden } }
function spLoad(text) {
  let j; try { j = JSON.parse(text); } catch { return { error: '這段文字不是完整的 JSON，可能少貼了開頭或結尾' }; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { error: '內容不是一份室內空間資料' };
  const wrap = (kind, label, fn, holes = 0) => ({ kind, label, holes, make: (opt = {}) => { try { return fn(opt); } catch (e) { return { failed: `${label}的檔案內容不完整，讀不出來` }; } } });
  if (j.schema === 'interior-space') return wrap('space', '室內空間交換格式', () => ({ doc: j, notes: [], hidden: [] }));
  if (j.app === 'ceiling-layout') { if (!j.config || j.config.room == null) return { error: '這份天花板鋪板專案是空白的，裡面沒有房間' }; const hs = Array.isArray(j.config.room.holes) ? j.config.room.holes.length : 0; return wrap('ceiling', '天花板鋪板', (opt) => spFromCeiling(j.config.room, !!opt.holes), hs); }
  if (j.app === 'gouzuo') { if (j.kind !== 'plan' || !j.plan || !Array.isArray(j.plan.rooms)) return { error: '這是構作的檔案，但裡面沒有平面圖' }; return wrap('gouzuo', '構作平面圖', () => spFromGouzuo(j.plan)); }
  if (j.v === 1 && Array.isArray(j.rooms) && j.rooms.every(r => r && Array.isArray(r.pts))) return wrap('gouzuo', '構作平面圖', () => spFromGouzuo(j));
  if ([1, 2, 3].includes(j.schemaVersion) && j.units === 'mm' && j.room && Array.isArray(j.room.points)) return wrap('room-space', '房間模擬器', () => spFromRoomSpace(j));
  if (Array.isArray(j.rawMaterials) || Array.isArray(j.assemblyItems)) return { error: '這是工項的檔案，不是室內空間。要匯入工項請用上方「檔案」選單' };
  return { error: '認不出這是哪一種檔案。可以匯入的有：室內空間交換格式、房間模擬器、構作平面圖、天花板鋪板的專案檔' };
}

export { spValidate, spToBoxes, spFromRoomSpace, spFromGouzuo, spFromCeiling, spLoad, SP_OPEN };
