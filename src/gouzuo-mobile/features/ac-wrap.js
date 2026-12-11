/* GZ-MOBILE:START ac-wrap — 冷氣包樑、封板與料單 */
/* ---------- 冷氣包樑 ----------
   木作只看兩件事：圖面上的完成面（凸出牆多少、離天花多低），和冷氣師傅畫在 RC 牆上的那個框。
   框直直投到完成面上就是洞口；洞口左右各一支立柱、上下各一支橫角材；洞口正上方那一格嵌木心板，給冷氣鎖。
   角材 33×27 看受力擺：正面那一片 33 朝前後（頂正面來的力）、正面看到 27；底面那一片 33 朝上下。
   同一片每一支同一個方向，兩面才齊平；這樣貼天花、貼牆的那兩支也剛好是 33 那一面貼 RC。
   轉角那支下角材是正面、底面共用的，只能選一邊：照慣例跟正面（33 朝前後），對底面來說它是扁的。
   冷氣規格、管徑、排水坡度是冷氣師傅的事，這裡不問。
   立柱的位置都有根據：先定冷氣那一格（洞口兩邊立柱＋木心板，它自己托得住板），再照板寬排接縫和板中間，
   冷氣那一格托得到的地方不補，只補沒蓋到的位置。
   座標：x 從這一段的左端往右，y 從天花往下，z 從牆往外。它自己一頁、自己存，不動剖面圖裡的東西。 */
const AW_KEY = 'gz-acwrap';
/* 預設那一組：樑 400×500 的常見樣子。框畫在牆上，樑底以上是樑不是牆，所以框緊接在樑底下面；包樑底只比樑底低一小段，洞的下緣剛好是下角材 */
const AW_DEF = { L: 2400, D: 700, Hd: 640, rw: 700, rh: 80, rl: 600, rt: 527, bw: 915, rs: 0, stock: 2400 };
const AW_F = {
  L: ['這一段多長', '這一段包樑多長？', [1800, 2400, 3000, 3600, 4500], 300, 20000],
  D: ['完成面凸出牆', '完成面凸出牆多少？', [300, 450, 600, 700, 800], 66, 3000],
  Hd: ['完成面離天花', '完成面的底，離天花多低？', [400, 500, 550, 600, 650], 100, 3000],
  rw: ['框寬', '冷氣師傅的框多寬？', [500, 600, 700, 800, 900], 30, 3000],
  rh: ['框高', '冷氣師傅的框多高？', [60, 80, 100, 150, 300], 20, 2000],
  rl: ['框左邊離左端', '框的左邊，離這一段的左端多少？', [27, 300, 600, 900, 1200], 0, 20000],
  rt: ['框上緣離天花', '框的上緣，離天花多少？', [300, 400, 450, 500, 550], 0, 3000],
  bw: ['板寬', '封板用的板，一片多寬？', [[915, '3×6 板 915'], [1220, '4×8 板 1,220']], 300, 1220],
  stock: ['角材一支長', '角材一支多長？', [1800, 2400, 3000, 3600], 900, 6000]
};
/* 存不進去時，抽屜、料單與立面圖帶入共用記憶體裡的草稿。 */
let awTop = 0, awDraft = null, awBase = null, awConflict = false;
function awLoad(reload = false) {
  if (awDraft && !reload) return { ...awDraft };
  const p = { ...AW_DEF }; let raw = null, s;
  try { raw = localStorage.getItem(AW_KEY); s = JSON.parse(raw); } catch {}
  /* 首次開啟可補舊檔缺的欄位。要取代草稿時，必須先完整讀到另一份。 */
  for (const k in AW_F) {
    const f = AW_F[k], v = s?.[k];
    if (Number.isFinite(v) && v >= f[3] && v <= f[4]) p[k] = Math.round(v);
    else if (reload) return null;
  }
  if (reload && s.rs !== 0 && s.rs !== 1) return null;
  p.rs = s?.rs === 1 ? 1 : 0;
  awBase = raw;
  if (reload) { awDraft = null; awConflict = false; }
  return p;
}
function awSave(p) {
  awDraft = { ...p };
  awConflict = false;
  try {
    if (localStorage.getItem(AW_KEY) !== awBase) { awConflict = true; return; }
    const raw = JSON.stringify(p);
    localStorage.setItem(AW_KEY, raw);
    awBase = raw;
    awDraft = null;
  } catch { /* 保留草稿，讓使用者重試。 */ }
}
/* 板一片寬 bw，從起點那一端一片一片封：每 bw 一條接縫，接縫後面要有角材；每片中間（bw 的一半）再一支，一片至少三支托著。
   已經有的結構算數：兩端的角材、洞口兩邊的立柱、木心板那一格——那裡托得到就不再補，只補沒蓋到的位置。
   u＝離起點那一端的距離；bay＝{ a: 洞口近起點那支立柱的近邊, b: 另一支立柱的近邊 }，底面沒有冷氣那一格就給 null。
   接縫：兩邊的板在原本的結構上各壓得到 8 以上就不補；壓不到就在旁邊貼一支（貼的位置又撞到別支，表示那裡本來就擠滿了，不補）。
   板中間：落在原本的角材上，或離原本的角材不到半片板寬，不補。
   回傳每個該有支撐的位置：{ c 中心, joint 是不是接縫, x 要補的角材近邊 }；in＝落在木心板那一格、on＝落在原本的角材上，都不用補 */
function awGrid(L, bw, t, bay) {
  const fixed = [[0, t], [L - t, L]].concat(bay ? [[bay.a, bay.b + t]] : []), out = [], hit = x => fixed.find(q => x < q[1] && x + t > q[0]);
  for (let k = 1; k * bw / 2 < L; k++) { const c = k * bw / 2, joint = k % 2 === 0, inBay = !!bay && c > bay.a + t && c < bay.b; let x = Math.round(c - t / 2);
    const f = hit(x);
    if (joint) { if (f) {
      if (f[0] <= c - 8 && (f[1] >= c + 8 || f[1] === L)) { out.push(inBay ? { c, joint, in: true } : { c, joint, on: true }); continue; }
      x = c < (f[0] + f[1]) / 2 ? f[0] - t : f[1];
      if (x < 0 || x + t > L || hit(x)) { out.push({ c, joint, on: true }); continue; } } }
    else { if (inBay) { out.push({ c, joint, in: true }); continue; }
      if (f) continue;
      let lo = (k - 1) * bw / 2, hi = Math.min((k + 1) * bw / 2, L);
      if (bay) { const m = bay.b + t / 2, n = bay.a + t / 2; if (m > lo && m <= c) lo = m; if (n >= c && n < hi) hi = n; }
      if (hi - lo <= bw / 2) continue; }
    out.push({ c, joint, x }); }
  return out;
}
/* 幾支角材：比一支長的先切成整支＋剩下那段，再從長的開始往每一支裡塞 */
function awSticks(cuts, stock) {
  /* 整支沒有餘料可共用，只讓零頭進入配料計算。 */
  const parts = [], left = []; let whole = 0;
  for (const q of cuts) {
    let r = q.len;
    while (r >= stock) { whole += q.n; r -= stock; }
    if (r > 0) for (let i = 0; i < q.n; i++) parts.push(r);
  }
  parts.sort((m, n) => n - m);
  for (const len of parts) { const i = left.findIndex(r => r >= len); if (i < 0) left.push(stock - len); else left[i] -= len; }
  return whole + left.length;
}
function awPlan(p) {
  /* a＝33、b＝27。正面那一片：33 朝前後（頂正面來的力），正面看到 27；底面那一片：33 朝上下，從下面看到 27 */
  const a = 33, b = 27, c = 6, core = 17, { L, D, Hd, rw, rh, rl, rt, bw, rs, stock } = p, err = [], warn = [];
  const studLen = Hd - c - 2 * b, jl = D - c - a - b, railY = Hd - c - b, hb = rt + rh, gr = L - rl - rw, long = bw > 915 ? 2440 : 1830;
  const side = (g, name) => { if (g !== b && g < 2 * b) err.push(`框的${name}邊離${name}端 ${fmt(g)}，放不下立柱。要剛好 ${b}（端柱就當洞邊的立柱），或 ${2 * b} 以上。`); };
  if (jl < 0) err.push(`完成面凸出牆 ${fmt(D)} 太淺。貼牆一支、前面骨架一片、再加板厚，至少要 ${c + a + b}。`);
  if (studLen < 1) err.push(`完成面離天花 ${fmt(Hd)} 太少。上下各一支角材、再加板厚，至少要 ${c + 2 * b + 1}。`);
  if (gr < 0) err.push(`框超出這一段的右端 ${fmt(-gr)}。`); else { side(rl, '左'); side(gr, '右'); }
  if (rt <= 2 * b) err.push(`框的上緣離天花 ${fmt(rt)}，太近。上面要一支上角材、一支橫角材（共 ${2 * b}），中間還要留木心板。`);
  if (hb > railY) err.push(`框的下緣離天花 ${fmt(hb)}，比下角材（${fmt(railY)}）還低。`);
  else if (hb < railY && railY - hb < b) err.push(`框的下緣到下角材只剩 ${fmt(railY - hb)}，放不下一支橫角材。要剛好貼著下角材，或留 ${b} 以上。`);
  if (err.length) return { err, warn, p };
  /* 先定冷氣那一格：洞口兩邊的立柱＋木心板。再照板的接縫補立柱：從左封就直接算，從右封就整段左右翻過來算再翻回去 */
  const xl = rl - b, xr = rl + rw, low = hb < railY, flip = x => rs ? L - b - x : x, mid = v => rs ? L - v : v;
  const studs = [...new Set([0, xl, xr, L - b])].map(x => { const edge = x === xl || x === xr, end = x === 0 || x === L - b; return { x, why: edge && end ? '端，也是洞邊' : edge ? '洞邊' : '端', edge }; }), joints = [];
  for (const g of awGrid(L, bw, b, rs ? { a: gr - b, b: L - rl } : { a: xl, b: xr })) {
    if (g.joint) joints.push({ x: mid(g.c), on: g.in ? '木心板' : g.on ? '原本的立柱' : '補的立柱' });
    if (g.x != null) studs.push({ x: flip(g.x), why: g.joint ? '接縫' : '板中間', edge: false });   /* 冷氣那一格裡面（兩支洞邊立柱中間）一支都不補 */
  }
  studs.sort((m, n) => m.x - n.x); joints.sort((m, n) => m.x - n.x);
  /* 底面沒有冷氣那一格：兩端各一支，其他全部照板的接縫和板中間 */
  const joists = [{ x: 0, why: '端' }, { x: L - b, why: '端' }].concat(awGrid(L, bw, b, null).filter(g => g.x != null).map(
    g => ({ x: flip(g.x), why: g.joint ? '接縫' : '板中間' }))).sort((m, n) => m.x - n.x);
  const cutsAt = [0, ...joints.map(j => j.x), L], widths = cutsAt.slice(1).map((x, i) => x - cutsAt[i]);
  const coreH = rt - 2 * b;
  if (coreH < 100) warn.push(`木心板只有 ${fmt(coreH)} 高。`);
  if (Hd > long || D - c > long) warn.push(`${Hd > long ? '正面' : '底面'}比板的長邊（${fmt(long)}）還長，那個方向也要接，接縫後面自己補一支橫的。`);
  const cuts = [['上角材（貼天花）', L, 1], ['下角材', L, 1], ['貼牆角材', L, 1], ['立柱', studLen, studs.length], ['洞口橫角材', rw, low ? 2 : 1],
    jl > 0 && ['底面角材（牆到前面骨架）', jl, joists.length]].filter(Boolean).map(
    ([name, len, n]) => ({ name, len, n }));
  return { err, warn, p, a, b, c, core, studs, low, studLen, jl, railY, hb, xl, xr, coreH, cuts, joints, joists, widths, long,
    total: cuts.reduce((s, q) => s + q.len * q.n, 0), sticks: awSticks(cuts, stock),
    sheets: awSticks([{ len: Hd, n: widths.length }, { len: D - c, n: widths.length }], long) };
}
function awText(pl) {
  const { p, a, b, c, core } = pl, f = fmt, at = list => list.map(s => `${f(s.x)}（${s.why}）`).join('、'), ws = pl.widths.map(f).join('、');
  return ['■ 冷氣包樑', `這一段長 ${f(p.L)}；完成面凸出牆 ${f(p.D)}、離天花 ${f(p.Hd)}`,
    `冷氣師傅的框：寬 ${f(p.rw)} × 高 ${f(p.rh)}，左邊離左端 ${f(p.rl)}、上緣離天花 ${f(p.rt)}`, '',
    `■ 角材 ${a}×${b}`, ...pl.cuts.map(q => `・${q.name} ${f(q.len)} × ${q.n} 支${q.len > p.stock ? '（比一支長，要接）' : ''}`),
    `合計 ${(pl.total / 1000).toFixed(1)} m，約 ${pl.sticks} 支（一支 ${f(p.stock)}，沒算鋸路和損耗）`, '',
    '■ 角材怎麼擺', `・正面那一片：每一支都是 ${a} 朝前後（頂正面來的力），正面看到 ${b}。上角材就是 ${a} 那一面貼天花`,
    `・底面那一片：每一支都是 ${a} 朝上下，從下面看到 ${b}。貼牆那支就是 ${a} 那一面貼牆`,
    '・轉角那支下角材兩面共用，照慣例跟正面擺（對底面是扁的）', '',
    `■ 木心板 厚 ${core}`, `・${f(p.rw)} × ${f(pl.coreH)} × 1 片（洞口正上方，嵌在兩支立柱中間，正面跟立柱齊）`, '',
    `■ 矽酸鈣板 厚 ${c}（一片 ${f(p.bw)} × ${f(pl.long)}，從${p.rs ? '右' : '左'}邊開始封）`,
    `・正面 ${pl.widths.length} 片，由左到右寬 ${ws}，都裁成 ${f(p.Hd)} 高`,
    `・正面開洞 ${f(p.rw)} × ${f(p.rh)}（洞左邊離左端 ${f(p.rl)}、洞上緣離天花 ${f(p.rt)}）`,
    `・底面 ${pl.widths.length} 片，由左到右寬 ${ws}，都裁成 ${f(p.D - c)}`, `約 ${pl.sheets} 片`, '',
    '■ 立柱為什麼在那裡', '・先定冷氣那一格：洞口兩邊各一支立柱，中間木心板。這一格自己就托得住板',
    `・再看板：每 ${f(p.bw)} 一條接縫，後面要有角材；每片中間再一支，一片至少三支托著`, '・冷氣那一格（兩支洞邊立柱中間）裡面一支都不補；只補它外面沒托到的位置', '',
    '■ 位置（都從左端、從天花量）', `・立柱 ${pl.studs.length} 支，左邊離左端：${at(pl.studs)}`,
    pl.joints.length ? `・板的接縫離左端：${pl.joints.map(j => `${f(j.x)}（落在${j.on}）`).join('、')}` : '・一片板就封完，沒有接縫',
    `・洞上橫角材：底面離天花 ${f(p.rt)}`, pl.low ? `・洞下橫角材：頂面離天花 ${f(pl.hb)}` : '・洞的下緣就是下角材，不另外加橫角材',
    `・下角材頂面離天花 ${f(pl.railY)}；貼牆角材頂面離天花 ${f(p.Hd - c - a)}`,
    ...(pl.jl > 0 ? [`・底面角材 ${pl.joists.length} 支，左邊離左端：${at(pl.joists)}`] : [])].join('\n');
}
const awN = v => +(+v).toFixed(1);
const awR = (x, y, w, h, k) => `<rect x="${awN(x)}" y="${awN(y)}" width="${awN(w)}" height="${awN(h)}" class="${k}"/>`;
/* 正面看：整片骨架（每一支看到的都是 27 那一面），下面一排數字是每支立柱左邊離左端多少 */
function awFront(pl) {
  const { p, b, studs } = pl, { L, Hd, rw, rh, rl, rt } = p, U = Math.max(L / 330, Hd / 240), fs = awN(11 * U), last = [-1e9, -1e9];
  const T = (x, y, s, k) => `<text x="${awN(x)}" y="${awN(y)}" font-size="${fs}" class="${k}">${s}</text>`;
  let g = `<defs><pattern id="awh" width="${awN(6 * U)}" height="${awN(6 * U)}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${
    awN(6 * U)}" height="${awN(6 * U)}" fill="#d6ad72"/><rect width="${awN(1.3 * U)}" height="${awN(6 * U)}" fill="#7a5524"/></pattern></defs>` +
    `<path d="M${awN(-10 * U)} 0H${awN(L + 10 * U)}" class="rc"/>` + awR(0, 0, L, Hd, 'bd') + awR(0, 0, L, b, 'st') + awR(0, pl.railY, L, b, 'st');
  studs.forEach(s => { g += awR(s.x, b, b, pl.studLen, s.edge ? 'st ed' : 'st'); });
  g += awR(rl, rt - b, rw, b, 'st ed') + (pl.low ? awR(rl, pl.hb, rw, b, 'st ed') : '') + awR(rl, b, rw, pl.coreH, 'co') + awR(rl, rt, rw, rh, 'ho');
  /* 字放在洞口這一格裡最寬的那一段（接縫線把它切成幾段），不讓接縫線壓到字；每一段都放不下就不寫，圖下面有說明 */
  const room = need => { const xs = [rl, ...pl.joints.map(j => j.x).filter(x => x > rl && x < rl + rw), rl + rw]; let w = 0, c = 0;
    for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] > w) { w = xs[i] - xs[i - 1]; c = (xs[i] + xs[i - 1]) / 2; } return w / U >= need ? c : null; };
  const cx = room(44), hx = room(16);
  if (pl.coreH / U >= 15 && cx != null) g += T(cx, b + pl.coreH / 2 + 4 * U, '木心板', 'mid');
  if (rh / U >= 14 && hx != null) g += T(hx, rt + rh / 2 + 4 * U, '洞', 'mid hl');
  pl.joints.forEach(j => { g += `<path d="M${awN(j.x)} ${awN(-4 * U)}V${awN(Hd + 3 * U)}" class="jt"/>`; });
  studs.forEach(s => { const w = (fmt(s.x).length * 6.2 + 6) * U, r = s.x - last[0] >= w ? 0 : s.x - last[1] >= w ? 1 : -1; if (r < 0) return;
    last[r] = s.x; g += `<path d="M${s.x} ${Hd}v${awN((5 + r * 13) * U)}" class="dm"/>` + T(s.x, Hd + (15 + r * 13) * U, fmt(s.x), 'mid'); });
  return `<svg viewBox="${awN(-18 * U)} ${awN(-6 * U)} ${awN(L + 36 * U)} ${awN(Hd + 40 * U)}" role="img" aria-label="正面骨架圖">${g}</svg>`;
}
/* 側面看：牆在左、天花在上。正面那一片 33 深；底面那一片 33 高。立柱在後面，用淡的畫 */
function awSide(pl) {
  const { p, a, b, c, core } = pl, { D, Hd, rt } = p, U = Math.max(D / 170, Hd / 220), fs = awN(11 * U), z0 = D - c - a, y0 = Hd - c - a, u = n => awN(n * U);
  const T = (x, y, s, k) => `<text x="${awN(x)}" y="${awN(y)}" font-size="${fs}" class="${k}">${s}</text>`;
  let g = `<path d="M${u(-13)} ${u(-13)}H${awN(D + 20 * U)}V0H0V${awN(Hd + 20 * U)}H${u(-13)}Z" class="rcf"/>` + T(-6.5 * U, Hd / 2, '牆', 'mid') +
    T(D / 2, -3 * U, '天花', 'mid');
  g += awR(z0, b, a, pl.studLen, 'st bk') + awR(z0, 0, a, b, 'st') + awR(z0, pl.railY, a, b, 'st') + awR(z0, rt - b, a, b, 'st ed') +
    (pl.low ? awR(z0, pl.hb, a, b, 'st ed') : '') + awR(0, y0, b, a, 'st') + (pl.jl > 0 ? awR(b, y0, pl.jl, a, 'st') : '');
  g += awR(D - c - core, b, core, pl.coreH, 'co') + awR(D - c, 0, c, rt, 'ca') + awR(D - c, pl.hb, c, Hd - pl.hb, 'ca') + awR(0, Hd - c, D - c, c, 'ca');
  const dy = Hd + 10 * U, dx = D + 26 * U;
  g += `<path d="M0 ${awN(dy)}H${D}M0 ${awN(dy - 3 * U)}v${u(6)}M${D} ${awN(dy - 3 * U)}v${u(6)}M${awN(dx)} 0V${Hd}M${awN(dx - 3 * U)} 0h${u(6)}M${
    awN(dx - 3 * U)} ${Hd}h${u(6)}" class="dm"/>` + T(D / 2, dy + 13 * U, fmt(D), 'mid') + T(dx + 4 * U, Hd / 2 + 4 * U, fmt(Hd), '') +
    T(D + 4 * U, rt + p.rh / 2 + 4 * U, '洞', 'hl');
  return `<svg viewBox="${u(-15)} ${u(-15)} ${awN(D + 77 * U)} ${awN(Hd + 43 * U)}" style="max-width:${Math.round(D / U + 77)}px" role="img" aria-label="側面圖">${g}</svg>`;
}
function awCopy(txt) {
  const hand = () => { const t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', ''); t.style.cssText =
    'position:fixed;left:0;top:0;opacity:0'; sheet.appendChild(t); t.focus(); t.select(); t.setSelectionRange(0, txt.length); let ok = false;
    try { ok = document.execCommand('copy'); } catch (er) {} t.remove(); toast(ok ? '料單複製好了，可以貼到 LINE。' : '這裡不能直接複製。長按料單的字，選起來再拷貝。'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => toast('料單複製好了，可以貼到 LINE。'), hand);
  else hand();
}
function awOpen(reload = false) {
  const p = awLoad(reload === true);
  if (!p) return toast('讀不到完整的另一份資料，已保留這次的尺寸。');
  const pl = awPlan(p), ok = !pl.err.length;
  const key = k => `<button class="btn dim" type="button" data-aw="${k}"><small>${AW_F[k][0]}</small>${fmt(p[k])}</button>`;
  const box = (k, list) => list.length ? `<div class="aw-msg ${k}">${list.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '';
  const warning = !awDraft ? '' : `<div class="aw-msg bad" role="alert"><p>${awConflict ? '另一個分頁已存了新版。' : ''}這次沒存到，重新整理前請先複製料單或記下尺寸。</p>
    ${awConflict ? '<button type="button" class="btn wide" data-aw-reload>載入另一份</button>' :
      '<button type="button" class="btn wide" data-aw-retry>重試儲存</button>'}</div>`;
  openSheet('冷氣包樑', `${warning}<p class="site-note">照圖面的完成面，和冷氣師傅畫在牆上的框，排出骨架、木心板、洞口和料單。點數字就能改。</p>
    <h3>圖面上的完成面</h3><div class="aw-in c3">${key('L')}${key('D')}${key('Hd')}</div>
    <h3>冷氣師傅畫在牆上的框</h3><div class="aw-in">${key('rw')}${key('rh')}${key('rl')}${key('rt')}</div>
    <h3>封板、角材</h3><div class="aw-in c3">${key('bw')}<button class="btn dim" type="button" data-aw-from><small>從哪邊開始封</small>${p.rs ? '右邊' : '左邊'}</button>${key('stock')}</div>${box('bad', pl.err)}${ok ? `${box('warn', pl.warn)}
    <h3>正面看</h3><figure class="aw-fig">${awFront(pl)}<figcaption>深色＝洞口四邊的角材，斜線＝木心板，紅框＝洞，藍色虛線＝板的接縫。角材 33 朝前後，正面看到的是 27。下面的數字＝立柱左邊離左端。</figcaption></figure>
    <h3>側面看</h3><figure class="aw-fig side">${awSide(pl)}<figcaption>牆在左。正面那一片 33 朝前後，底面那一片 33 朝上下；貼天花、貼牆的兩支都是 33 貼 RC。木心板嵌在骨架裡，外面封矽酸鈣板。</figcaption></figure>
    <h3>料單</h3><div class="aw-bill">${awText(pl).split('\n').map(t => t[0] === '■' ? `<b>${esc(t.slice(2))}</b>` : esc(t)).join('\n')}</div>
    <button type="button" class="btn pri wide" data-aw-copy>複製料單</button>` : ''}`);
  sheet.className = 'full aw'; const sb = sheet.querySelector('.sb'); sb.scrollTop = awDraft ? 0 : awTop;
  const update = change => { awSave({ ...p, ...change }); awOpen(); };
  sheet.onclick = e => { const b = e.target.closest('[data-aw]');
    if (e.target.closest('[data-aw-retry]')) return update({});
    if (e.target.closest('[data-aw-reload]')) {
      if (confirm('放棄這次沒存到的尺寸，改用另一個分頁存的資料？')) awOpen(true);
      return;
    }
    if (b) { const k = b.dataset.aw, f = AW_F[k]; awTop = sb.scrollTop;
      keypad(f[1], p[k], f[2], v => update({ [k]: v }), awOpen, { check: v => v < f[3] ? `最少 ${fmt(f[3])}` : v > f[4] ? `最多 ${fmt(
        f[4])}` : '' }); }
    else if (e.target.closest('[data-aw-from]')) { awTop = sb.scrollTop; update({ rs: p.rs ? 0 : 1 }); }
    else if (ok && e.target.closest('[data-aw-copy]')) awCopy(awText(pl)); };
}
/* ---------- 冷氣包樑結束 ---------- */

/* GZ-MOBILE:END ac-wrap */
