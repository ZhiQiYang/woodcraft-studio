/* GZ-MOBILE:START elevation — 立面圖：畫線套角材 */
/* ---------- 立面圖 ---------- */
/* 一張正面看的圖，自己一整頁。先畫線——線只管「哪一支頂到哪一支」——再照慣例把角材套到線上：
   最外圈的線是角材的外緣（畫的尺寸＝外圍尺寸），裡面的線是角材的中心；
   一條線頂到另一條線的中段：頂過去的那支被夾住；兩條線在轉角碰頭、或互相穿過：照「誰通長」決定。
   線只有橫的和直的。一條線存成 [x1, y1, x2, y2]，mm，x 往右、y 往上，x1≤x2、y1≤y2。
   上半是純計算（不碰畫面），下半是這一頁的畫布、手勢和抽屜。 */
const EL_KEY = 'gz-elev', EL_DEF = { w: 27, stock: 2400, edge: 'outer', joint: 'long' };
const EL_EDGE = { outer: ['最外圈的線＝角材外緣', '畫的尺寸就是外圍尺寸，角材往裡面長'], center: ['每條線都是角材中心', '線的兩邊各一半'],
  inner: ['最外圈的線＝角材內緣', '畫的尺寸是淨內尺寸，角材往外面長'] };
const EL_JOINT = { long: ['長的通長', '轉角、交叉的地方，短的那支被夾住'], h: ['橫的通長', '直的夾在上下兩支中間'], v: ['直的通長', '橫的夾在左右兩支中間'] };
const EL_GAP = [305, 366, 406, 458, 610];  /* 常用間距：915 板三等分、一尺二、1,220 板三等分、915 板對半、1,220 板對半 */
IC.elev = '<path d="M3.5 5h17v14h-17z"/><path d="M9 5v14M15 5v14M9 12h6"/>';
const elHas = (O, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(O, k);
const elR = v => Math.round(v * 2) / 2;
const elN = v => { v = Math.round(v * 10) / 10; const f = Math.floor(v), d = Math.round((v - f) * 10); return d ? `${fmt(f)}.${d}` : fmt(v); };
function elBox(segs) { let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of segs) { x0 = Math.min(x0, s[0]); x1 = Math.max(x1, s[2]); y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[3]); }
  return { x0, x1, y0, y1 }; }
/* 每條線：ax 0＝橫、1＝直；pos＝它在另一個方向的位置；lo、hi＝兩端。給了設定就多算 c＝套上去的角材中心 */
function elInfo(segs, o) {
  const M = segs.map((s, i) => s[1] === s[3] ? { i, ax: 0, pos: s[1], lo: s[0], hi: s[2] } : { i, ax: 1, pos: s[0], lo: s[1], hi: s[3] });
  if (!M.length || !o) return M;
  const bb = elBox(segs), hw = o.w / 2, sg = o.edge === 'outer' ? 1 : o.edge === 'inner' ? -1 : 0;
  for (const m of M) { const lo = m.ax ? bb.x0 : bb.y0, hi = m.ax ? bb.x1 : bb.y1;
    m.c = m.pos + (!sg || hi - lo <= 1 ? 0 : Math.abs(m.pos - hi) < .5 ? -hw * sg : Math.abs(m.pos - lo) < .5 ? hw * sg : 0); }
  return M;
}
/* 線的這一端頂到哪一條（跟它垂直的）線：回傳第幾條，沒有就 -1 */
const elTouch = (M, m, e) => M.findIndex(x => x.ax !== m.ax && Math.abs(x.pos - e) < 1 && m.pos >= x.lo - 1 && m.pos <= x.hi + 1);
/* 線 → 角材。每一段 { i 第幾條線, ax, c 中心, lo, hi, len }；不到 10 的段留著（畫成紅的），料單不算 */
function elMembers(segs, o) {
  const M = elInfo(segs, o), hw = o.w / 2, out = [];
  const wins = (m, x) => o.joint === 'h' ? m.ax === 0 : o.joint === 'v' ? m.ax === 1 :
    Math.abs(m.hi - m.lo - (x.hi - x.lo)) < 1 ? m.ax === 1 : m.hi - m.lo > x.hi - x.lo;
  for (const m of M) { let lo = m.lo, hi = m.hi, eLo = null, eHi = null; const gaps = [];
    for (const x of M) { if (x.ax === m.ax || m.pos < x.lo - 1 || m.pos > x.hi + 1) continue;
      const mid = m.pos > x.lo + 1 && m.pos < x.hi - 1;  /* m 碰到的是 x 的中段，不是 x 的端點 */
      if (Math.abs(x.pos - m.lo) < 1) { if (!eLo || mid && !eLo.mid) eLo = { x, mid }; }
      else if (Math.abs(x.pos - m.hi) < 1) { if (!eHi || mid && !eHi.mid) eHi = { x, mid }; }
      else if (mid && x.pos > m.lo && x.pos < m.hi && !wins(m, x)) gaps.push([x.c - hw, x.c + hw]); }  /* 互相穿過，輸的那支在這裡斷開 */
    if (eLo) lo = !eLo.mid && wins(m, eLo.x) ? eLo.x.c - hw : eLo.x.c + hw;
    if (eHi) hi = !eHi.mid && wins(m, eHi.x) ? eHi.x.c + hw : eHi.x.c - hw;
    const cut = (a, b) => out.push({ i: m.i, ax: m.ax, c: m.c, lo: a, hi: b, len: Math.round((b - a) * 10) / 10 });
    gaps.sort((p, q) => p[0] - q[0]); let t = lo; for (const g of gaps) { cut(t, g[0]); t = g[1]; } cut(t, hi); }
  return out;
}
/* 料單：一樣長的算在一起，長的排前面；幾支料用冷氣包樑那一頁同一個算法 */
function elBill(segs, o) {
  const all = elMembers(segs, o), mem = all.filter(m => m.len >= 10), by = new Map();
  for (const m of mem) by.set(m.len, (by.get(m.len) || 0) + 1);
  const cuts = [...by].sort((p, q) => q[0] - p[0]).map(([len, n]) => ({ len, n }));
  return { all, mem, cuts, n: mem.length, bad: all.length - mem.length, total: cuts.reduce((t, q) => t + q.len * q.n, 0),
    sticks: mem.length ? awSticks(cuts, o.stock) : 0 };
}
function elText(segs, o) {
  const b = elBill(segs, o), bb = elBox(segs); if (!b.n) return '';
  return ['立面骨架料單', `■ 角材（正面看到 ${elN(o.w)}）`, ...b.cuts.map(q => `・${elN(q.len)} × ${q.n} 支${q.len > o.stock ?
    '（比一支長，要接）' : ''}`), `合計 ${(b.total / 1000).toFixed(1)} m，約 ${b.sticks} 支（一支 ${fmt(o.stock)}，沒算鋸路和損耗）`,
    '■ 這張圖怎麼算的', `・線的範圍 ${elN(bb.x1 - bb.x0)} × ${elN(bb.y1 - bb.y0)}（寬 × 高）`,
    `・${EL_EDGE[o.edge][0]}${o.edge === 'center' ? '' : '，裡面的線是角材中心'}`, `・轉角、交叉：${EL_JOINT[o.joint][0]}；頂到別支中段的那支被夾住`,
    b.bad ? `・有 ${b.bad} 段不到 10，沒有算進來` : ''].filter(Boolean).join('\n');
}
/* 加一條線：不是橫的直的、或太短，回傳 null。跟同一直線上疊到的線併成一條。新的那條排在最後 */
function elAdd(segs, s) {
  let [x1, y1, x2, y2] = s.map(elR); if (x1 > x2) [x1, x2] = [x2, x1]; if (y1 > y2) [y1, y2] = [y2, y1];
  const ax = y1 === y2 ? 0 : x1 === x2 ? 1 : -1; if (ax < 0 || x2 - x1 + y2 - y1 < 1) return null;
  const pos = ax ? x1 : y1; let lo = ax ? y1 : x1, hi = ax ? y2 : x2, rest = segs.slice(), again = true;
  while (again) { again = false; rest = rest.filter(t => { const tax = t[1] === t[3] ? 0 : 1, tp = tax ? t[0] : t[1], tl = tax ? t[1] : t[0],
    th = tax ? t[3] : t[2]; if (tax !== ax || Math.abs(tp - pos) >= .5 || Math.min(hi, th) - Math.max(lo, tl) <= 1) return true;
    lo = Math.min(lo, tl); hi = Math.max(hi, th); again = true; return false; }); }
  rest.push(ax ? [pos, lo, pos, hi] : [lo, pos, hi, pos]); return rest;
}
/* 選到的線旁邊：同方向、範圍有疊到的線裡，最近的兩條和距離（線到線） */
function elNear(segs, i) {
  const M = elInfo(segs), m = M[i]; let lo = null, hi = null;
  for (const x of M) { if (x.i === i || x.ax !== m.ax || Math.min(x.hi, m.hi) - Math.max(x.lo, m.lo) < 1) continue;
    if (x.pos < m.pos - .25 && (!lo || x.pos > lo.pos)) lo = x; if (x.pos > m.pos + .25 && (!hi || x.pos < hi.pos)) hi = x; }
  return { lo: lo && { j: lo.i, d: m.pos - lo.pos, x: lo }, hi: hi && { j: hi.i, d: hi.pos - m.pos, x: hi } };
}
/* 把一條線往旁邊移 d：頂在它上面的線跟著伸縮。不行就回傳原因（字串） */
function elMove(segs, i, d) {
  const M = elInfo(segs), m = M[i], out = segs.map(s => s.slice());
  const hold = S => { const N = elInfo(S), n = N[i]; return (elTouch(N, n, n.lo) >= 0) + (elTouch(N, n, n.hi) >= 0); };
  for (const x of M) { if (x.ax === m.ax || x.pos < m.lo - 1 || x.pos > m.hi + 1) continue; const s = out[x.i];
    if (Math.abs(x.lo - m.pos) < 1) s[x.ax ? 1 : 0] += d; else if (Math.abs(x.hi - m.pos) < 1) s[x.ax ? 3 : 2] += d; else continue;
    if (s[2] - s[0] + s[3] - s[1] < 1) return '移過去，頂著它的線就沒有長度了。'; }
  const s = out[i]; if (m.ax) { s[0] += d; s[2] += d; } else { s[1] += d; s[3] += d; }
  if (hold(out) < hold(segs)) return '移過去就離開它頂著的那條線了。';
  if (elInfo(out).some(x => x.i !== i && x.ax === m.ax && Math.abs(x.pos - m.pos - d) < .5 && Math.min(x.hi, m.hi) - Math.max(x.lo, m.lo) > 1))
    return '那裡已經有一條線。';
  return out;
}
/* 改線長：一端頂著別的線就動另一端；兩端都頂著，就是把右邊（上面）頂著的那條線移開 */
function elLen(segs, i, L) {
  const M = elInfo(segs), m = M[i], d = L - (m.hi - m.lo), a = elTouch(M, m, m.lo), b = elTouch(M, m, m.hi);
  if (!(L >= 1)) return '長度至少 1。';
  if (a >= 0 && b >= 0) return elMove(segs, b, d);
  const out = segs.map(s => s.slice()); if (b < 0) out[i][m.ax ? 3 : 2] += d; else out[i][m.ax ? 1 : 0] -= d; return out;
}
/* 等距排最多試 400 格；平分則包含指定的終點。兩者都要避開已經有角材的位置。 */
function elArray(segs, i, dir, spacing, o) {
  if (!(spacing >= 1)) return { segs: segs.slice(), n: 0 };
  return elRepeat(segs, i, dir, o, { spacing });
}
function elDivide(segs, i, dir, span, parts, o) {
  if (!(parts >= 2) || parts !== Math.round(parts)) return '最少分 2 格。';
  if (!(span / parts >= o.w)) return `每格只有 ${elN(span / parts)}，比角材的寬（${elN(o.w)}）還窄。`;
  return elRepeat(segs, i, dir, o, { span, parts });
}
function elRepeat(segs, i, dir, o, { spacing, span, parts }) {
  const lines = elInfo(segs, o), m = lines[i];
  // 只排在兩端支撐線的共同範圍。沒有支撐線時才用整張圖的外框。
  let lo = -Infinity, hi = Infinity;
  for (const end of [m.lo, m.hi]) {
    const support = lines[elTouch(lines, m, end)];
    if (!support) continue;
    lo = Math.max(lo, support.lo);
    hi = Math.min(hi, support.hi);
  }
  if (lo === -Infinity) {
    const box = elBox(segs);
    lo = m.ax ? box.x0 : box.y0;
    hi = m.ax ? box.x1 : box.y1;
  }
  const room = dir > 0 ? hi - m.pos : m.pos - lo;
  if (parts && span > room + .5) return `這邊只到 ${elN(room)}，放不下 ${elN(span)}。換一邊，或把長度改小。`;
  const centers = lines.filter(x => x.ax === m.ax && Math.min(x.hi, m.hi) - Math.max(x.lo, m.lo) > 1).map(x => x.c);
  const out = segs.slice();
  for (let k = 1; k <= (parts ?? 400); k++) {
    const offset = parts ? (k === parts ? span : span * k / parts) : spacing * k;
    const p = elR(m.pos + dir * offset);
    if (p >= hi - .5 || p <= lo + .5) {
      if (parts) continue;
      break;
    }
    if (centers.some(c => Math.abs(c - p) < o.w - .5)) continue;
    out.push(m.ax ? [p, m.lo, p, m.hi] : [m.lo, p, m.hi, p]);
    centers.push(p);
  }
  return { segs: out, n: out.length - segs.length };
}
/* 冷氣包樑那一頁排好的正面骨架 → 線。上下角材通長、立柱夾中間，所以用「橫的通長」 */
function elFromWrap(pl, p) {
  const H = p.Hd - pl.c, L = p.L, b = pl.b, segs = [[0, 0, L, 0], [0, H, L, H], [0, 0, 0, H], [L, 0, L, H]];
  for (const s of pl.studs) if (s.x > .5 && s.x < L - b - .5) segs.push([s.x + b / 2, 0, s.x + b / 2, H]);
  const xa = pl.xl <= .5 ? 0 : pl.xl + b / 2, xb = pl.xr >= L - b - .5 ? L : pl.xr + b / 2, y1 = H - p.rt + b / 2, y2 = H - pl.hb - b / 2;
  segs.push([xa, y1, xb, y1]); if (pl.low) segs.push([xa, y2, xb, y2]);
  return { segs, o: { w: b, stock: p.stock, edge: 'outer', joint: 'h' } };
}
/* 相交計算會逐對比線。整筆檢查、整筆存，不截短舊圖；4,096 可容納 20 m 跨距每隔 5 mm 一支。 */
const EL_MAX = 4096;
const elCoords = s => Array.isArray(s) && s.length === 4 && s.every(v => Number.isFinite(v) && Math.abs(v) <= 100000);
const elValidLine = s => elCoords(s) && (s[0] === s[2] && s[3] - s[1] >= 1 || s[1] === s[3] && s[2] - s[0] >= 1);
function elProblem(segs) {
  if (segs.length > EL_MAX) return `立面圖最多 ${fmt(EL_MAX)} 條線。`;
  return segs.every(elValidLine) ? '' : '線段無效或超出作圖範圍（±100,000 mm）。';
}
const EL_PREV = EL_KEY + '-prev', EL_CHANGED = '另一個分頁也改過立面圖。';
let elBase = null;
/* 存檔、備份和讀進來的檔案都過這一關。有 issue 時，segs 只是救得回來的部分。 */
function elCheck(d) {
  const st = { segs: [], o: { ...EL_DEF } }, bad = issue => ({ ...st, issue });
  if (!Array.isArray(d?.segs) || (d.v != null && d.v !== 1)) return bad('無法辨識立面圖，');
  if (d.segs.length > EL_MAX) return bad(elProblem(d.segs));
  const o = d.o || {};
  if (typeof o.w === 'number' && o.w >= 5 && o.w <= 300) st.o.w = o.w;
  if (typeof o.stock === 'number' && o.stock >= 900 && o.stock <= 6000) st.o.stock = o.stock;
  if (elHas(EL_EDGE, o.edge)) st.o.edge = o.edge; if (elHas(EL_JOINT, o.joint)) st.o.joint = o.joint;
  if (!d.segs.every(elValidLine)) {
    for (const s of d.segs) if (elCoords(s)) st.segs = elAdd(st.segs, s) || st.segs;
    return bad('部分線段異常，');
  }
  st.segs = d.segs;
  return Object.keys(st.o).every(k => o[k] == null || o[k] === st.o[k]) ? st : bad('設定異常，');
}
function elLoad(key = EL_KEY) {
  const st = { segs: [], o: { ...EL_DEF } }; let raw, d;
  const protect = issue => ({ ...st, original: raw, issue });
  try { raw = localStorage.getItem(key); } catch { return protect('無法讀取本機存檔。'); }
  if (key === EL_KEY) elBase = raw;
  if (raw === null) return st;
  try { d = JSON.parse(raw); } catch { return protect('存檔損壞，已保留原檔。'); }
  const c = elCheck(d);
  return c.issue ? { ...c, original: raw, issue: c.issue + '已保留原檔。' } : c;
}
const elJSON = ({ segs, o } = el) => JSON.stringify({ v: 1, segs, o });
function elWrite(state) {
  const raw = elJSON(state);
  localStorage.setItem(EL_KEY, raw);
  elBase = raw;
}
function elSave() {
  if ('original' in el) return;
  try {
    if (elClash()) return;
    elWrite(); delete el.issue;
  }
  catch { el.issue = '本機寫入失敗。'; }
}

/* ---------- 立面圖：別的分頁 ---------- */
/* 存檔已經不是這一頁上次讀寫的那份：記下對方那份，讓使用者選。對方那份讀不懂（損壞、新版）就照原檔保護，不能一鍵蓋掉。 */
function elClash() {
  const raw = localStorage.getItem(EL_KEY);
  if (raw === null || raw === elBase) { delete el.clash; return false; }
  let c; try { c = elCheck(JSON.parse(raw)); } catch { c = { issue: '存檔損壞，' }; }
  if (c.issue) { delete el.clash; Object.assign(el, { original: raw, issue: c.issue + '已保留原檔。' }); }
  else Object.assign(el, { clash: raw, issue: EL_CHANGED });
  return true;
}
/* 換成另一份圖：舊的復原是接著舊圖的，留著會把剛換來的圖蓋回去 */
function elTake({ segs, o }, msg) {
  Object.assign(el, { segs, o, msg, U: [], R: [], sel: -1, draw: false, repeat: false, g: null, live: null, bill: null, v: null });
  el.pts.clear(); delete el.issue; delete el.clash; elDraw(true);
}
/* 別的分頁存了新的一份。這裡沒有未存的改動就直接換上；正在拖線或開著抽屜時先不動，等存檔時再比對。 */
function elSync() {
  if (!el || 'original' in el || el.issue || el.g || (el.on && sheet.style.display === 'flex')) return;
  let raw; try { raw = localStorage.getItem(EL_KEY); } catch { return; }
  if (raw === null || raw === elBase) return;
  const base = elBase, st = elLoad();
  if (st.issue) { elBase = base; return; }
  elTake(st, '另一個分頁改過，已更新。');
  return true;
}
/* 兩份都改過：沒選的那份放進「找回上一張圖」。只處理提示當時那一份，對方又存就重新問。 */
function elSettle(mine) {
  if (!el.clash) return;
  const seen = el.clash;
  try {
    if (elClash() && el.clash !== seen || 'original' in el) { toast('另一個分頁又存了一次，請再選一次。'); return elDraw(); }
    if (!el.clash) { elSave(); return elDraw(); }
    const theirs = elCheck(JSON.parse(seen)), before = localStorage.getItem(EL_PREV);
    localStorage.setItem(EL_PREV, elJSON(mine ? theirs : el));
    if (mine) {
      try { elWrite(); }
      catch (err) { if (before === null) localStorage.removeItem(EL_PREV); else localStorage.setItem(EL_PREV, before); throw err; }
      delete el.issue; delete el.clash;
      el.msg = '用這份蓋過去了。另一份可到「設定」找回。';
      return elDraw();
    }
    elBase = seen;
    elTake(theirs, '換成另一個分頁那份了。這裡原本的圖可到「設定」找回。');
  } catch { toast('空間不夠，兩份都沒動。請先到「設定」存成檔案。'); }
}

/* ---------- 立面圖：存成檔案、讀進來 ---------- */
const elFile = ({ segs, o } = el) => JSON.stringify({ app: 'gouzuo', kind: 'elev', v: 1, savedAt: Date.now(), elev: { v: 1, segs, o } });
/* 收得下：立面圖檔、平面「存成檔案」裡附的立面圖、2.16.5 以前匯出的原始資料。整份檢查，壞一條就不讀，免得少了料也不知道。 */
function elFromFile(d) {
  if (d && d.app === 'gouzuo') {
    if (pnum(d.v) && d.v > 1) return { error: '這個檔案是比較新的版本做的，這裡讀不進來。' };
    if (!d.elev) return { error: d.kind === 'plan' ? '這個檔案裡沒有立面圖。平面圖請到「存檔」讀進來。' : '這個檔案不是立面圖。' };
    d = d.elev;
  }
  if (!Array.isArray(d?.segs)) return { error: '這個檔案不是立面圖。' };
  const c = elCheck(d);
  if (c.issue) return { error: '檔案裡的立面圖讀不出來：' + c.issue.replace(/[，。]$/, '') + '。' };
  return c.segs.length ? c : { error: '檔案裡的立面圖是空的。' };
}
function elImport(txt, fail = toast, ready) {
  const st = elFromFile(pjson(txt));
  if (st.error) return fail(st.error);
  if (ready) ready();
  if (!el || !el.on) elOpen();
  if (elJSON(st) === elJSON()) return toast('檔案和現在這張立面圖一樣，沒有變更。');
  elReplace('讀進來', st.segs, `讀進來了：${fmt(st.segs.length)} 條線。`, st.o);
}
/* 平面的「存成檔案」把立面圖一起帶走。沒畫過就不放。 */
function elPack() { elEnsure(); elSync(); return el.segs.length ? { v: 1, segs: el.segs, o: el.o } : null; }

/* ---------- 立面圖：畫面 ---------- */
let el = null, elRaf = 0;
function elDom() {
  let r = document.getElementById('elv'); if (r) return r;
  r = document.createElement('div'); r.id = 'elv'; r.setAttribute('role', 'region'); r.setAttribute('aria-label', '立面圖');
  r.innerHTML = `<div class="el-top"><button type="button" class="btn" data-el="back" aria-label="關掉立面圖，回到構作">‹ 返回</button><button type="button" class="btn el-pg" data-el="page" aria-haspopup="dialog" aria-label="現在是立面圖，點一下選要看剖面、平面還是立面"><b>立面圖</b><small>換圖›</small></button><button type="button" class="btn" data-el="bill"></button></div>
    <div class="el-cvw"><svg id="elcv" aria-label="立面圖畫布"></svg><div class="el-empty"><p>先畫外框，再按「畫線」，從上面那條線拖到下面那條線，就多一支立柱。線畫好，角材自動套上去、算出每一支裁多長。</p><button type="button" class="btn pri" data-el="rect">畫外框</button><button type="button" class="btn" data-el="wrap">帶入冷氣包樑的正面骨架</button></div></div>
    <div class="el-say"><span role="status"></span><button type="button" class="btn" data-el="repeat" aria-pressed="false">連畫</button><button type="button" class="btn" data-el="theirs">載入那份</button><button type="button" class="btn" data-el="mine">用這份蓋過去</button></div><div class="el-bar" role="group" aria-label="選到的線"></div>
    <div class="el-dock" role="group" aria-label="立面圖工具"><button type="button" class="btn ico" data-el="undo" aria-label="復原上一步">${ic('undo')}</button><button type="button" class="btn ico" data-el="redo" aria-label="重做">${ic('redo')}</button><button type="button" class="btn" data-el="draw" aria-pressed="false">畫線</button><button type="button" class="btn" data-el="rect">畫框</button><button type="button" class="btn" data-el="fit">看全部</button><button type="button" class="btn" data-el="opts">設定</button></div>`;
  app.insertBefore(r, sheet);
  r.addEventListener('click', e => { const b = e.target.closest('[data-el]'); if (b && !b.disabled) elDo(b.dataset.el, b); });
  const c = r.querySelector('#elcv'); c.addEventListener('pointerdown', elDown); c.addEventListener('pointermove', elDrag);
  c.addEventListener('pointerup', elUp); c.addEventListener('pointercancel', elUp);
  c.addEventListener('wheel', e => { e.preventDefault(); if (el && el.on) elZoom(el.v, Math.exp(-e.deltaY * .0015), elPt(e)); }, { passive: false });
  return r;
}
function elOpen() { switchPage('elev'); }
function elEnsure() { if (!el) el = { ...elLoad(), sel: -1, draw: false, v: null, U: [], R: [], pts: new Map(), g: null, live: null, msg: '' }; }
function elShow() {
  const r = elDom(); elEnsure();
  if (sheet.style.display === 'flex') closeSheet(true); closeMenu(true); hint.style.display = 'none'; toastOff();
  el.on = true; el.g = el.live = null; el.pts.clear(); app.classList.add('pg-elev'); syncInert(); elSync(); elDraw(true);
  r.querySelector('[data-el="back"]').focus({ preventScroll: true });
}
function elClose() { if (!el || !el.on) return;
  if (sheet.style.display === 'flex') closeSheet(true);
  el.on = el.draw = el.repeat = false; el.g = el.live = null; el.pts.clear(); app.classList.remove('pg-elev');
  syncInert(); ball.focus({ preventScroll: true }); }
const elMargin = px => Math.min(64, px / 3);
function elFit(b, w, h, force) {
  const resized = w !== el.cw || h !== el.ch;
  if (!force && !resized && el.fitBill === el.bill) return;
  el.cw = w; el.ch = h; el.fitBill = el.bill;
  /* 線是角材的內緣或中心時，畫面要多留角材伸出去的部分。標尺寸仍量原來的線。 */
  let { x0, x1, y0, y1 } = b || { x0: 0, x1: 2400, y0: 0, y1: 1200 };
  const hw = el.o.w / 2;
  for (const { ax, c, lo, hi } of el.bill.all) {
    if (hi <= lo) continue;
    x0 = Math.min(x0, ax ? c - hw : lo); x1 = Math.max(x1, ax ? c + hw : hi);
    y0 = Math.min(y0, ax ? lo : c - hw); y1 = Math.max(y1, ax ? hi : c + hw);
  }
  const scale = (px, mm) => (px - 2 * elMargin(px)) / Math.max(mm, 300);
  const s = el.fitScale = Math.min(5, scale(w, x1 - x0), scale(h, y1 - y0));
  if (force || !el.v || (resized && el.v.fit && !el.g))
    el.v = { s, ox: w / 2 - (x0 + x1) / 2 * s, oy: h / 2 + (y0 + y1) / 2 * s, fit: true };
}
function elZoom(v, factor, from, to = from) {
  /* 大圖看全部時可能小於平常的縮放下限，第一下縮放不能突然跳回 .02。 */
  const s = Math.max(Math.min(.02, el.fitScale, v.s), Math.min(5, v.s * factor)), k = s / v.s;
  if (from === to && s === v.s) return;
  el.v = { s, ox: to.x - (from.x - v.ox) * k, oy: to.y - (from.y - v.oy) * k }; elSoon();
}
const elSoon = () => { if (!elRaf) elRaf = requestAnimationFrame(() => { elRaf = 0; elDraw(); }); };
/* 編輯傳回新的線或設定，歷史只需保留舊參照。平移和縮放沿用同一份料單。 */
function elApply(stack, label, segs, o, sel, msg, saved = false) {
  stack.push({ label, segs: el.segs, o: el.o });
  if (stack.length > 80) stack.shift();
  Object.assign(el, { segs, o, sel, msg, live: null, bill: null });
  if (saved) delete el.issue; else elSave();
  elDraw();
}
function elCommit(label, segs, sel, msg, o) {
  const problem = elProblem(segs);
  if (problem) { el.msg = problem + '這次沒有變更。'; return elDraw(); }
  el.R = [];
  elApply(el.U, label, segs, o || el.o, sel, msg || '');
}
function elHist(from, to, word) {
  const u = from.pop();
  if (u) elApply(to, u.label, u.segs, u.o, -1, `${word}：${u.label}`);
}
function elDraw(fit) {
  if (!el || !el.on) return;
  const r = elDom(), { o, segs } = el, hw = o.w / 2, bill = el.bill ||= elBill(segs, o), M = elInfo(segs, o);
  if (el.sel >= segs.length) el.sel = -1;
  /* 下面兩條先換好，畫布的高度才是對的 */
  const bar = r.querySelector('.el-bar'), m = el.sel >= 0 ? M[el.sel] : null, near = m && elNear(segs, el.sel);
  const key = (k, small, big, more) => `<button type="button" class="btn${big == null ? ' one' : ''}${more || ''}" data-el="${k}">${
    big == null ? small : `<small>${small}</small>${big}`}</button>`;
  bar.className = 'el-bar' + (m ? ' on' : '');
  bar.innerHTML = m ? `${near.lo ? key('gap', m.ax ? '離左邊的線' : '離下面的線', elN(near.lo.d), '" data-side="lo') : ''}${near.hi ? key('gap',
    m.ax ? '離右邊的線' : '離上面的線', elN(near.hi.d), '" data-side="hi') : ''}${key('len', '線長', elN(m.hi - m.lo))}${key('arr', '等距排')}${
    key('del', '刪除', null, ' dan')}` : '';
  const mine = m ? bill.mem.filter(q => q.i === el.sel).map(q => elN(q.len)) : [], bb = segs.length ? elBox(segs) : null;
  /* 現場是勾著最左邊（最下面）量角材的邊，不是量中心：選到的那支多寫這個數字 */
  const face = m ? m.c - hw - (m.ax ? bb.x0 : bb.y0) : 0;
  const repeat = r.querySelector('[data-el="repeat"]');
  const clash = !!el.clash; r.querySelector('.el-say').classList.toggle('clash', clash);
  for (const k of ['theirs', 'mine']) r.querySelector(`[data-el="${k}"]`).hidden = !clash;
  repeat.hidden = !el.draw || clash; repeat.setAttribute('aria-pressed', String(!!el.repeat));
  r.querySelector('.el-say span').textContent = clash ? EL_CHANGED + '這裡的改動還沒存，要留哪一份？' :
    el.issue ? el.issue + '目前未儲存，請到「設定」存成檔案。' :
    el.live ? `長 ${elN(Math.abs(el.live.b[0] - el.live.a[0]) + Math.abs(el.live.b[1] - el.live.a[1]))}${
    el.live.kind ? '，' + el.live.kind : ''}` : el.msg || (el.draw ? el.repeat ? '連畫中。按「停畫」回到單指平移。' : '拖出一條線，畫完回到單指平移。' :
    m ? `選到${m.ax ? '直' : '橫'}的線。${mine.length ? `角材裁 ${mine.join('、')}` : '太短，套不上角材'}${face > .05 ? `；角材${m.ax ? '左邊離最左邊' : '下緣離最下面'} ${elN(face)}` : ''}。點數字改位置。` :
    segs.length ? `要裁 ${bill.n} 支，約用 ${bill.sticks} 支料。線的範圍 ${elN(bb.x1 - bb.x0)} × ${elN(bb.y1 - bb.y0)}。點一條線可以改它。` : '還沒有線。');
  r.querySelector('.el-empty').className = 'el-empty' + (segs.length || el.draw ? '' : ' on');
  const bl = r.querySelector('[data-el="bill"]'); bl.textContent = bill.n ? `料單 ${bill.n} 支` : '料單'; bl.disabled = !bill.n;
  r.querySelector('[data-el="undo"]').disabled = !el.U.length; r.querySelector('[data-el="redo"]').disabled = !el.R.length;
  const draw = r.querySelector('.el-dock [data-el="draw"]');
  draw.setAttribute('aria-pressed', String(el.draw)); draw.textContent = el.draw ? '停畫' : '畫線';
  const w = r.querySelector('.el-cvw'), c = r.querySelector('#elcv');
  elFit(bb, w.clientWidth || 320, w.clientHeight || 320, fit);
  c.setAttribute('viewBox', `0 0 ${el.cw} ${el.ch}`);
  c.innerHTML = elSvg(bill, M, near);
}
function elSvg(bill, M, near) {
  const v = el.v, o = el.o, hw = o.w / 2, n1 = t => Math.round(t * 10) / 10, X = x => n1(v.ox + x * v.s), Y = y => n1(v.oy - y * v.s);
  let g = '';
  const step = [10, 50, 100, 500, 1000, 5000].find(t => t * v.s >= 18) || 10000;
  for (let x = Math.ceil(-v.ox / v.s / step) * step; X(x) <= el.cw; x += step) g += `<path class="gr${x % (step * 5) ? '' : ' b'}" d="M${X(x)} 0V${el.ch}"/>`;
  for (let y = Math.ceil((v.oy - el.ch) / v.s / step) * step; Y(y) >= 0; y += step) g += `<path class="gr${y % (step * 5) ? '' : ' b'}" d="M0 ${Y(y)}H${el.cw}"/>`;
  g += `<text class="gl" x="8" y="18">一格 ${fmt(step)}</text>`;
  for (const q of bill.all) { if (q.hi - q.lo <= 0) continue; const bad = q.len < 10 ? ' bad' : '';
    g += q.ax ? `<rect class="mb${bad}" x="${X(q.c - hw)}" y="${Y(q.hi)}" width="${n1(o.w * v.s)}" height="${n1((q.hi - q.lo) * v.s)}"/>` :
      `<rect class="mb${bad}" x="${X(q.lo)}" y="${Y(q.c + hw)}" width="${n1((q.hi - q.lo) * v.s)}" height="${n1(o.w * v.s)}"/>`; }
  el.segs.forEach((s, i) => { g += `<path class="ln${i === el.sel ? ' sel' : ''}" d="M${X(s[0])} ${Y(s[1])}L${X(s[2])} ${Y(s[3])}"/>`; });
  /* 字：先放的佔位置，後面的疊到就不寫（整體尺寸 → 選到的線旁邊的距離 → 每一支的長度） */
  const used = [], put = (x, y, t, rot, cls) => { const w = t.length * 8 + 6, bx = rot ? [x - 13, y - w / 2, x + 4, y + w / 2] : [x - w / 2, y - 13, x + w / 2, y + 4];
    if (used.some(u => bx[0] < u[2] && bx[2] > u[0] && bx[1] < u[3] && bx[3] > u[1])) return; used.push(bx);
    g += `<text${cls ? ` class="${cls}"` : ''}${rot ? ` transform="rotate(-90 ${x} ${y})"` : ''} x="${x}" y="${y}">${t}</text>`; };
  const bb = el.segs.length ? elBox(el.segs) : null;
  if (bb) { const offset = px => Math.max(5, elMargin(px) - 22), y = Y(bb.y0) + offset(el.ch), x = X(bb.x0) - offset(el.cw);
    if (bb.x1 - bb.x0 > 1) { g += `<path class="dm" d="M${X(bb.x0)} ${y - 5}v10M${X(bb.x1)} ${y - 5}v10M${X(bb.x0)} ${y}H${X(bb.x1)}"/>`;
      put(X((bb.x0 + bb.x1) / 2), y + 17, elN(bb.x1 - bb.x0)); }
    if (bb.y1 - bb.y0 > 1) { g += `<path class="dm" d="M${x - 5} ${Y(bb.y0)}h10M${x - 5} ${Y(bb.y1)}h10M${x} ${Y(bb.y0)}V${Y(bb.y1)}"/>`;
      put(x - 7, Y((bb.y0 + bb.y1) / 2), elN(bb.y1 - bb.y0), 1); } }
  if (near) { const m = M[el.sel]; for (const k of ['lo', 'hi']) { const q = near[k]; if (!q) continue;
    const l0 = Math.max(m.lo, q.x.lo), a = l0 + (Math.min(m.hi, q.x.hi) - l0) * .72;
    if (m.ax) { g += `<path class="dms" d="M${X(q.x.pos)} ${Y(a)}H${X(m.pos)}"/>`; put(X((q.x.pos + m.pos) / 2), Y(a) - 6, elN(q.d), 0, 'ts'); }
    else { g += `<path class="dms" d="M${X(a)} ${Y(q.x.pos)}V${Y(m.pos)}"/>`; put(X(a) - 6, Y((q.x.pos + m.pos) / 2), elN(q.d), 1, 'ts'); } } }
  for (const q of bill.mem) { if (q.len * v.s < 44) continue; const mid = (q.lo + q.hi) / 2, t = elN(q.len);
    if (q.ax) put(q.c <= (bb.x0 + bb.x1) / 2 ? n1(X(q.c - hw) - 5) : n1(X(q.c + hw) + 15), Y(mid), t, 1);
    else put(X(mid), q.c >= (bb.y0 + bb.y1) / 2 ? n1(Y(q.c + hw) - 5) : n1(Y(q.c - hw) + 15), t); }
  if (el.live) { const a = el.live.a, b = el.live.b; g += `<path class="lv" d="M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}"/><circle class="sn" cx="${
    X(a[0])}" cy="${Y(a[1])}" r="5"/><circle class="sn" cx="${X(b[0])}" cy="${Y(b[1])}" r="${el.live.kind ? 8 : 5}"/>`;
    const L = elN(Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1])), hz = a[1] === b[1];  /* 長度寫在線旁邊，不被手指蓋住 */
    g += hz ? `<text class="ts" x="${X((a[0] + b[0]) / 2)}" y="${Y(a[1]) - 26}">${L}</text>` : `<text class="ts" x="${X(a[0]) + (X(a[0]) > 70 ? -34 : 34)}" y="${Y((a[1] + b[1]) / 2)}">${L}</text>`; }
  return g;
}
/* 手指 → 畫布裡的位置（介面被轉 90 度時 loc 會對調兩個軸）→ 圖上的 mm */
function elPt(e) { const p = loc(e.clientX, e.clientY), w = elDom().querySelector('.el-cvw'); return { x: p.x - w.offsetLeft, y: p.y - w.offsetTop }; }
const elW = p => [(p.x - el.v.ox) / el.v.s, (el.v.oy - p.y) / el.v.s];
function elHit(p) { const v = el.v; let best = -1, bd = 22;
  el.segs.forEach((s, i) => { const ax = v.ox + s[0] * v.s, ay = v.oy - s[1] * v.s, bx = v.ox + s[2] * v.s, by = v.oy - s[3] * v.s, dx = bx - ax,
    dy = by - ay, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1))),
    d = Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t); if (d < bd) { bd = d; best = i; } });
  return best; }
/* 吸附。起點：端點 → 線上 → 格線。終點（from＝起點）：先拉直成橫或直，再吸到它碰到的線 → 跟別的端點對齊 → 格線 */
function elSnap(p, from) {
  const v = el.v, w = elW(p), tE = 18 / v.s, tL = 14 / v.s, g = [10, 50, 100, 500].find(t => t * v.s >= 7) || 1000, G = t => Math.round(t / g) * g,
    M = elInfo(el.segs), ends = el.segs.flatMap(s => [[s[0], s[1]], [s[2], s[3]]]);
  if (!from) { let e = null; for (const q of ends) { const d = Math.hypot(q[0] - w[0], q[1] - w[1]); if (d < tE && (!e || d < e.d)) e = { q, d }; }
    if (e) return { p: e.q.slice(), kind: '吸到端點' };
    let on = null; for (const m of M) { const al = m.ax ? w[1] : w[0], d = Math.abs((m.ax ? w[0] : w[1]) - m.pos);
      if (d < tL && al > m.lo - tL && al < m.hi + tL && (!on || d < on.d)) on = { m, d, al }; }
    if (on) { const t = Math.max(on.m.lo, Math.min(on.m.hi, G(on.al))); return { p: on.m.ax ? [on.m.pos, t] : [t, on.m.pos], kind: '吸到線上' }; }
    return { p: [G(w[0]), G(w[1])], kind: '' }; }
  const ax = Math.abs(w[0] - from[0]) >= Math.abs(w[1] - from[1]) ? 0 : 1, fix = from[ax ? 0 : 1]; let t = ax ? w[1] : w[0], kind = '', hit = null;
  for (const m of M) if (m.ax !== ax && fix >= m.lo - 1 && fix <= m.hi + 1) { const d = Math.abs(m.pos - t); if (d < tE && (!hit || d < hit.d)) hit = { d, t: m.pos }; }
  if (hit) { t = hit.t; kind = '頂到線'; }
  else { let al = null; for (const q of ends) { const d = Math.abs(q[ax ? 1 : 0] - t); if (d < tL && (!al || d < al.d)) al = { d, t: q[ax ? 1 : 0] }; }
    if (al) { t = al.t; kind = '跟別的線對齊'; } else t = G(t); }
  return { p: ax ? [fix, t] : [t, fix], kind };
}
function elDown(e) {
  if (!el || !el.on || sheet.style.display === 'flex' || (!el.pts.size && elSync())) return; const p = elPt(e); el.pts.set(e.pointerId, p);
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {}
  if (el.pts.size === 1) { el.g = { k: el.draw ? 'draw' : 'pan', p0: p, v0: { ...el.v }, moved: false }; if (el.draw) el.g.a = elSnap(p).p; }
  else if (el.pts.size === 2) { const [a, b] = [...el.pts.values()]; el.live = null;
    el.g = { k: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: { ...el.v } }; elSoon(); }
}
function elDrag(e) {
  if (!el || !el.pts.has(e.pointerId) || !el.g) return; const p = elPt(e), g = el.g; el.pts.set(e.pointerId, p);
  if (g.k === 'none') return;
  if (g.k === 'pinch') { if (el.pts.size < 2) return; const [a, b] = [...el.pts.values()];
    return elZoom(g.v0, (Math.hypot(a.x - b.x, a.y - b.y) || 1) / g.d0, g.m0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
  if (!g.moved && Math.hypot(p.x - g.p0.x, p.y - g.p0.y) < 8) return; g.moved = true; el.msg = '';
  if (g.k === 'pan') el.v = { s: g.v0.s, ox: g.v0.ox + p.x - g.p0.x, oy: g.v0.oy + p.y - g.p0.y };
  else { const sn = elSnap(p, g.a); el.live = { a: g.a, b: sn.p, kind: sn.kind }; }
  elSoon();
}
function elUp(e) {
  if (!el || !el.pts.has(e.pointerId)) return; const p = el.pts.get(e.pointerId), g = el.g; el.pts.delete(e.pointerId); if (!g) return;
  if (g.k === 'pinch' || g.k === 'none') { el.g = el.pts.size ? { k: 'none' } : null; return; }  /* 兩指放開一隻：剩下那隻不做事 */
  el.g = null; const lv = el.live; el.live = null;
  if (e.type === 'pointercancel') return elDraw();
  if (!g.moved) { el.sel = elHit(p); el.msg = ''; return elDraw(); }
  if (g.k !== 'draw' || !lv) return elDraw();
  const L = Math.abs(lv.b[0] - lv.a[0]) + Math.abs(lv.b[1] - lv.a[1]), segs = L >= 10 && L * el.v.s >= 16 ? elAdd(el.segs, [...lv.a, ...lv.b]) : null;
  if (!el.repeat) el.draw = false;
  if (!segs) { el.msg = '太短了，沒有畫。' + (el.draw ? '連畫中。' : '單指可平移。'); return elDraw(); }
  elCommit('畫線', segs, segs.length - 1, `畫了一條${lv.a[1] === lv.b[1] ? '橫' : '直'}線。${el.draw ? '連畫中，按「停畫」結束。' : '單指可平移，點數字改位置。'}`);
}
const elRange = (lo, hi) => v => v < lo ? `最少 ${fmt(lo)}` : v > hi ? `最多 ${fmt(hi)}` : '';
function elDo(k, b) {
  const segs = el.segs, i = el.sel, m = i >= 0 ? elInfo(segs)[i] : null; el.msg = '';
  if (k === 'back') return switchPage(page);
  if (k === 'theirs' || k === 'mine') return elSettle(k === 'mine');
  if (elSync()) return;  /* 抽屜開著時錯過的更新：先換成新圖，讓人看過再動手 */
  if (k === 'page') return pagePick();
  if (k === 'undo') return elHist(el.U, el.R, '復原了');
  if (k === 'redo') return elHist(el.R, el.U, '重做了');
  if (k === 'draw') { el.draw = !el.draw; el.repeat = false; el.g = el.live = null; el.pts.clear(); return elDraw(); }
  if (k === 'repeat' && el.draw) { el.repeat = !el.repeat; return elDraw(); }
  if (k === 'fit') return elDraw(true);
  if (k === 'bill') return elBillOpen();
  if (k === 'opts') return elOpts();
  if (k === 'wrap') return elWrap();
  if (k === 'rect') {
    return keypad('外框多寬？', 2400, [900, 1200, 1800, 2400, 3600], w => keypad('外框多高？', 600, [300, 600, 900, 1200, 2400], h => {
      elReplace('畫外框', [[0, 0, w, 0], [0, h, w, h], [0, 0, 0, h], [w, 0, w, h]], `外框 ${fmt(w)} × ${fmt(h)} 畫好了。按「畫線」加立柱、橫料。`);
    }, null, { check: elRange(50, 20000) }), null, { check: elRange(50, 20000) }); }
  if (!m) return elDraw();
  if (k === 'del') return elCommit('刪掉一條線', segs.filter((s, j) => j !== i), -1, '刪掉了。可以復原。');
  if (k === 'gap') { const lo = b.dataset.side === 'lo', near = elNear(segs, i)[lo ? 'lo' : 'hi']; if (!near) return elDraw();
    const name = m.ax ? (lo ? '左邊' : '右邊') : (lo ? '下面' : '上面'), run = v => elMove(segs, i, lo ? v - near.d : near.d - v);
    return keypad(`離${name}的線多少？`, near.d, EL_GAP, v => { const r = run(v); if (typeof r !== 'string') elCommit('移動一條線', r, i,
      `移好了：離${name}的線 ${fmt(v)}。`); }, null, { check: v => { const r = run(v); return typeof r === 'string' ? r : ''; } }); }
  if (k === 'len') return keypad('這條線多長？', m.hi - m.lo, [600, 900, 1200, 1800, 2400], v => { const r = elLen(segs, i, v);
    if (typeof r !== 'string') elCommit('改線長', r, i, `線長改成 ${fmt(v)}。`); }, null, { check: v => { const r = elLen(segs, i, v);
      return typeof r === 'string' ? r : ''; } });
  if (k === 'arr') { let dir = elArray(segs, i, 1, EL_GAP[0], el.o).n ? 1 : -1; const nm = m.ax ? ['往左排', '往右排'] : ['往下排', '往上排'];
    const top = () => `<div class="el-dir">${[-1, 1].map((d, j) => `<button type="button" class="btn" data-eldir="${d}" aria-pressed="${d === dir}">${
      nm[j]}</button>`).join('')}</div>`;
    const ext = { blank: true, top: top(), click: e => { const t = e.target.closest('[data-eldir]'); if (!t) return false; dir = +t.dataset.eldir;
      sheet.querySelector('.el-dir').outerHTML = top(); ext.redraw(); return true; },
      cls: 'kdir', div: true, divBase: () => { const q = elNear(segs, i)[dir < 0 ? 'lo' : 'hi']; return q ? q.d : 0; },
      check: (v, p, q) => { if (q) { const r = elDivide(segs, i, dir, q.span, q.parts, el.o);
        return typeof r === 'string' ? r : r.n ? '' : '那些位置都已經有角材了。'; }
        return v < el.o.w ? `間距至少 ${elN(el.o.w)}（角材的寬）。` : elArray(segs, i, dir, v, el.o).n ? '' : '這個方向排不下。換一邊，或把間距改小。'; } };
    return keypad('每隔多少排一支？要平分就按 ÷', '', EL_GAP, (v, q) => { if (q) { const r = elDivide(segs, i, dir, q.span, q.parts, el.o);
        return elCommit('平分', r.segs, i, `${nm[dir < 0 ? 0 : 1]}，${fmt(q.span)} 平分 ${q.parts} 格，每格 ${elN(v)}，多了 ${r.n} 條。`); }
      const r = elArray(segs, i, dir, v, el.o);
      elCommit('等距排', r.segs, i, `${nm[dir < 0 ? 0 : 1]}，每隔 ${fmt(v)}，多了 ${r.n} 條。`); }, null, ext); }
}
function elBillOpen() {
  const txt = elText(el.segs, el.o); if (!txt) return;
  openSheet('立面骨架料單', `<div class="aw-bill">${txt.split('\n').map(t => t[0] === '■' ? `<b>${esc(t.slice(2))}</b>` : esc(t)).join('\n')
    }</div><button type="button" class="btn pri wide" data-el-copy>複製料單</button>`);
  sheet.classList.add('aw'); sheet.onclick = e => { if (e.target.closest('[data-el-copy]')) awCopy(txt); };
}
/* 整張圖換掉前先留一份，重開仍能找回。空白圖開始作畫不會洗掉上一份。 */
function elReplace(label, segs, msg, o = el.o) {
  const problem = elProblem(segs);
  if (problem) { el.msg = problem + '這次沒有變更。'; return elDraw(); }
  if (el.clash) return elDraw();
  const apply = saved => {
    el.draw = el.repeat = false; el.g = null; el.pts.clear(); el.v = null; el.R = [];
    elApply(el.U, label, segs, o, -1, msg, saved);
  };
  if (!el.segs.length) return apply(false);
  openSheet(`確定要${label}嗎？`, `<p>將取代目前的 ${fmt(el.segs.length)} 條線。「設定」可找回這張圖，只保留最近一份。</p>
    <p role="alert" hidden></p><button class="btn wide" type="button" data-x>取消，保留這張圖</button>
    <button class="btn dan wide" type="button" data-el-confirm>${label}</button>`);
  sheet.classList.add('aw');
  sheet.onclick = e => {
    if (!e.target.closest('[data-el-confirm]')) return;
    const warn = text => { const a = sheet.querySelector('[role="alert"]'); a.hidden = false; a.textContent = text; a.scrollIntoView({ block: 'nearest' }); };
    const why = elSwap(segs, o); if (why) return warn(why);
    closeSheet(true); apply(true);
  };
}
/* 先留備份再寫新圖，兩步都成功才算數。回傳空字串＝寫好了，否則是原因。 */
function elSwap(segs, o) {
  if ('original' in el) return '原檔受到保護，請先到設定處理存檔。';
  try {
    if (elClash()) { elDraw(); return EL_CHANGED + '請先回立面圖選要留哪一份。'; }
    const previous = localStorage.getItem(EL_PREV);
    if (el.segs.length) localStorage.setItem(EL_PREV, elJSON());
    try { elWrite({ segs, o }); }
    catch (err) {
      if (previous === null) localStorage.removeItem(EL_PREV); else localStorage.setItem(EL_PREV, previous);
      throw err;
    }
  } catch { return '本機儲存失敗，這張圖未變更。請檢查儲存空間。'; }
  return '';
}
/* 平面讀檔時附帶的立面圖：讀檔前已經問過，直接換，不再問一次 */
function elReceive({ segs, o }) {
  elEnsure(); elSync();
  if (elJSON({ segs, o }) === elJSON()) return '';
  const why = elSwap(segs, o); if (why) return why;
  el.v = null; el.R = []; elApply(el.U, '讀進來', segs, o, -1, `讀進來了：${fmt(segs.length)} 條線。`, true);
  return '';
}
function elOpts() {
  const o = el.o, num = (k, name, val) => `<button class="btn dim" type="button" data-elo="${k}"><small>${name}</small>${val}</button>`;
  const pick = (k, T) => `<div class="opts">${Object.keys(T).map(n => `<button class="btn opt" type="button" data-elo="${k}" data-v="${n}" aria-pressed="${
    o[k] === n}"><span><b>${T[n][0]}</b><small>${T[n][1]}</small></span></button>`).join('')}</div>`;
  const file = `<button class="btn wide" type="button" data-elo="export"${el.segs.length ? '' : ' disabled'}>存成檔案</button>`;
  const recovery = el.issue ? `<p>${esc(el.issue)}目前的圖未儲存。</p>
    ${el.clash ? '<button class="btn wide" type="button" data-elo="theirs">載入那份</button><button class="btn wide" type="button" data-elo="mine">用這份蓋過去</button>' : ''}${file}
    ${el.original != null ? '<button class="btn wide" type="button" data-elo="original">原檔存成檔案</button><button class="btn dan wide" type="button" data-elo="replace">以目前的圖取代原檔</button>' : ''}` : '';
  const prev = elLoad(EL_PREV);
  const restore = !prev.issue && prev.segs.length ? `<button class="btn wide" type="button" data-elo="restore">找回上一張圖（${fmt(prev.segs.length)} 條線）</button>` : '';
  openSheet('立面圖設定', `${recovery}${restore}<h3>角材</h3><div class="aw-in">${num('w', '正面看到的寬', elN(o.w))}${num('stock', '角材一支長', fmt(o.stock))}</div>
    <h3>線代表角材的哪裡</h3>${pick('edge', EL_EDGE)}<h3>轉角、交叉，誰通長</h3>${pick('joint', EL_JOINT)}
    <h3>整張圖</h3>${el.issue ? '' : file}<button type="button" class="btn wide" data-elo="open">從檔案讀進來</button><button type="button" class="btn wide" data-elo="paste">貼上文字讀進來</button><button type="button" class="btn wide" data-elo="wrap">帶入冷氣包樑的正面骨架</button><button type="button" class="btn dan wide" data-elo="clear"${
    el.segs.length ? '' : ' disabled'}>清空這張圖</button>`);
  sheet.classList.add('aw');
  sheet.onclick = e => { const b = e.target.closest('[data-elo]'); if (!b || b.disabled) return; const k = b.dataset.elo;
    if (k === 'export' || k === 'original') return pexport(k === 'original' ? el.original : elFile(),
      k === 'original' ? '構作-立面圖原檔.json' : pfname(new Date()).replace('平面', '立面'),
      '按「複製」，貼到 LINE 傳給自己（或記事本）留著。要讀回來時，把這段整段複製，再到立面圖「設定」→「貼上文字讀進來」。');
    if (k === 'open') { closeSheet(true); return pickFile(elImport); }
    if (k === 'paste') return ppaste(elImport, '立面圖');
    if (k === 'theirs' || k === 'mine') { closeSheet(true); return elSettle(k === 'mine'); }
    if (k === 'replace' && el.original != null) {
      if (!confirm('確定取代原檔？未讀出的資料將無法復原，建議先把原檔存成檔案。')) return;
      try {
        if (localStorage.getItem(EL_KEY) !== el.original) return toast('原檔已變更，請先把目前的圖存成檔案，再重新整理。');
        elWrite();
      } catch { return toast('寫入失敗，原檔仍保留。'); }
      delete el.original; el.issue = ''; closeSheet(true); return elDraw();
    }
    if (k === 'wrap') { closeSheet(true); return elWrap(); }
    if (k === 'clear') { closeSheet(true); return elReplace('清空', [], '清空了。可按復原，或到「設定」找回上一張圖。'); }
    if (k === 'restore') { closeSheet(true); return elReplace('找回上一張圖', prev.segs, '已找回上一張圖和角材設定。', prev.o); }
    if (k === 'w') return keypad('角材正面看到多寬？', o.w, [18, 27, 33, 38, 89], v => { elCommit('改角材寬', el.segs, el.sel, '', { ...o, w: v }); elOpts(); },
      elOpts, { check: elRange(5, 300) });
    if (k === 'stock') return keypad('角材一支多長？', o.stock, [1800, 2400, 3000, 3600], v => { elCommit('改角材一支長', el.segs, el.sel, '',
      { ...o, stock: v }); elOpts(); }, elOpts, { check: elRange(900, 6000) });
    if (o[k] !== b.dataset.v) { elCommit(k === 'edge' ? '改線代表的位置' : '改誰通長', el.segs, el.sel, '', { ...o, [k]: b.dataset.v }); elOpts(); } };
}
function elWrap() {
  const p = awLoad(), pl = awPlan(p);
  if (pl.err.length) { el.msg = '冷氣包樑那一頁現在排不出骨架，先去那裡把數字改好。'; return elDraw(); }
  const w = elFromWrap(pl, p); elReplace('帶入冷氣包樑', w.segs, '帶進來了：冷氣包樑那一頁現在的正面骨架。只有骨架的線，洞口和木心板不在這張圖上。', w.o);
}
function elKey(e) {
  if (!el || !el.on) return; const k = e.key.toLowerCase(), open = sheet.style.display === 'flex';
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (k === 'escape') { if (open) closeSheet(); else if (el.draw) elDo('draw'); else if (el.sel >= 0) { el.sel = -1; elDraw(); } else switchPage(page); return; }
  if (open) return;
  if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'z' && e.shiftKey)) { e.preventDefault(); elDo('redo'); }
  else if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); elDo('undo'); }
  else if ((k === 'delete' || k === 'backspace') && el.sel >= 0) { e.preventDefault(); elDo('del'); }
}
addEventListener('resize', () => { if (el && el.on) elDraw(); });
addEventListener('orientationchange', () => setTimeout(() => { if (el && el.on) elDraw(); }, 90));
/* 所有編輯當下已存檔。離開時不可把舊分頁或只讀到一部分的圖寫回去。 */
window.__gzElev = { get st() { return el; }, open: elOpen, members: () => elMembers(el.segs, el.o), bill: () => elBill(el.segs, el.o) };
/* ---------- 立面圖結束 ---------- */

/* GZ-MOBILE:END elevation */
