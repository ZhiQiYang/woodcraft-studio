/* GZ-MOBILE:START section-camera — 剖面視角與定位 */
/* ---------- 畫面 ---------- */
function fit(b, inset, animate, unclamped) {
  const ls = LS(), i = Object.assign({ t: ls ? 44 : 70, b: ls ? 56 : 100, l: EDGE, r: b.ax === 'r' || env.room && b.x1 >= env.RW ? EDGE :
    20 }, inset || {});
  if (slActiveId != null || (plan.sections || []).length) i.t = Math.max(i.t, 80);
  if (ls) { i.t = Math.min(i.t, 110); i.b = Math.min(i.b, 88); }  /* 橫放時高度少，上下不留那麼多 */
  if (i.minTop) i.t = Math.max(i.t, i.minTop);
  const at = (gl, gr) => { const l = Math.max(i.l, EDGE + gl), r = gr ? Math.max(i.r, EDGE + gr) : i.r;
    /* 自動取景可能需要比手勢縮放下限還小，否則寬房間兩側會同時被裁掉。 */
    const scale = Math.min(2.4, (W() - l - r) / (b.x1 - b.x0), (VH() - i.t - i.b) / (b.y1 - b.y0));
    const s = scale > 0 ? scale : unclamped ? 1e-6 : 0.06;
    const free = W() - l - r - (b.x1 - b.x0) * s;
    let ox = l - b.x0 * s + (b.ax === 'r' ? free : b.ax === 'c' ? free / 2 : 0);  /* 靠著看得到的那個邊界對齊 */
    /* 畫面夠寬（手機橫放）、整個房間的寬度本來就放得下：兩面牆都留在畫面裡，房間置中 */
    if (env.room && b.ax !== 'c' && env.RW * s <= W() - l - r) ox = l + (W() - l - r - env.RW * s) / 2;
    const oy = b.ay === 't' ? i.t + b.y1 * s : i.t + ((VH() - i.t - i.b) + (b.y1 - b.y0) * s) / 2 + b.y0 * s;
    return { s, ox, oy }; };
  /* 工具盒放在畫面邊上：先當它不在，排出來的這一段（地板到天花之間）跟它的高度有重疊，才把它那一側讓出來重排。
     它在地板下面或天花上面的空白處，沒有擋到東西，就不用為它把圖縮小 */
  const gl = gutL(), gr = gutR(); let t = at(0, 0);
  if (gl || gr) { const bt = parseFloat(ball.style.top) || 0;
    if (bt <= t.oy - Math.max(0, b.y0) * t.s + 8 && bt + BH >= t.oy - Math.min(H, b.y1) * t.s - 8) t = at(gl, gr); }
  if (i.focus) {
    /* 貼到最近的牆時，視角限制偶爾反而會把長板另一端推到畫面外。以看完整個物件為先。 */
    clampView(t); tidy(t);
    const { x, y, w, h } = i.focus, s = t.s;
    t.ox = Math.max(i.l - x * s, Math.min(t.ox, W() - i.r - (x + w) * s));
    t.oy = Math.max(i.t + (y + h) * s, Math.min(t.oy, VH() - i.b + y * s));
  }
  go(t, animate, unclamped || !!i.focus);
}
/* 畫面不會拖進 RC 裡面：牆、天花、地板外面最多只露出一小段混凝土（看那裡沒有意義）。
   房間比畫面小：整個房間留在畫面裡；房間比畫面大：只能看房間裡面，邊界外只多露一點。 */
const OUT_X = 64, OUT_T = 140, OUT_B = 180;  /* 牆外、天花上、地板下最多露出多少 px（天花上留給材料名牌和提示，地板下留給尺寸） */
function clampView(v) {
  const w = W(), vh = VH(), rw = env.RW * v.s, rh = H * v.s;
  const between = (x, a, b) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), x));
  if (env.room) v.ox = rw <= w - 2 * (EDGE + 8) ? between(v.ox, EDGE + 8, w - EDGE - 8 - rw) : between(v.ox, OUT_X, w - OUT_X - rw);
  else v.ox = Math.min(v.ox, OUT_X);  /* 沒有右牆：只管左牆那一邊 */
  v.oy = rh <= vh - EDGE - FLOOR - 16 ? between(v.oy, rh + EDGE + 8, vh - FLOOR - 8) : between(v.oy, vh - OUT_B, OUT_T + rh);
  return v;
}
function tidy(v) { const w = W(), Z = 70, rw = env.RW * v.s; let gl = gutL(), gr = gutR(), ch = false;
  /* 工具盒那一側多讓出它的寬度，只在它真的擋到房間的時候才讓：它在地板下面、天花上面的空白處，不讓；
     房間本來兩面牆都看得到、一讓就把另一面牆擠出畫面，也不讓（兩面牆都在比避開工具盒重要，工具盒可以自己拖開） */
  if (gl || gr) { const bt = parseFloat(ball.style.top) || 0;
    if (bt > v.oy + 8 || bt + BH < v.oy - H * v.s - 8 || env.room && rw <= w - 2 * EDGE && rw > w - 2 * EDGE - gl - gr) gl = gr = 0; }
  const eL = EDGE + gl, eR = EDGE + gr, L = v.ox, R = L + rw, T = v.oy - H * v.s;
  /* 房間只比畫面放得下的寬一點：兩面牆不可能同時收好，收一面就把另一面擠出去（放開手指畫面就彈走）。
     這種倍率只擋住「一面牆外露出多餘的混凝土、另一面牆卻被切掉」，在「左牆收好」到「右牆收好」之間留在手指放開的地方 */
  if (env.room && rw > w - eL - eR && rw < w + Z - Math.min(eL, eR)) { const o = Math.max(w - eR - rw, Math.min(eL, L));
    if (o !== L) { v.ox = o; ch = true; } }
  else if (L > -Z && L < eL) { v.ox += eL - L; ch = true; }
  else if (env.room && R < w + Z && R > w - eR) { v.ox -= R - (w - eR); ch = true; }
  if (env.room && T > -Z && T < EDGE) { v.oy += EDGE - T; ch = true; }
  return ch; }
function go(t, animate, free) {
  cancelAnimationFrame(anim);
  if (!free) { clampView(t); tidy(t); }  /* free：數字鍵盤開著，正在改的材料可以推到地板限制外面，整支露在抽屜上面 */
  if (animate === false || matchMedia('(prefers-reduced-motion: reduce)').matches) { view = t; render(); return; }
  const f = Object.assign({}, view), t0 = performance.now();
  const step = now => { const p = Math.max(0, Math.min(1, (now - t0) / 260)), e = 1 - Math.pow(1 - p, 3);
    view = { s: f.s + (t.s - f.s) * e, ox: f.ox + (t.ox - f.ox) * e, oy: f.oy + (t.oy - f.oy) * e }; render();
      if (p < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}
function fitAll(animate, inset) { fit({ x0: 0, x1: env.RW, y0: -120, y1: H + 120, ax: 'c' }, inset, animate); }
/* 起始畫面：地板到天花剛好佔滿畫面的高，左牆貼著畫面左邊；右牆放不下就先在畫面外（手機橫放時整個房間放得下，就置中）。
   比「看整個房間」大很多，材料看得清楚，天花、左牆、地板三個邊界都在。 */
let homeV = null, sHome = false;  /* sHome：一打開是平面頁，剖面還沒畫過；第一次換過去才放好、畫出來 */
function fitHome(animate, restored = false) {
  /* 開檔按現場已有的物件取景。使用者主動按「看牆面」則保留整面左牆的基準視角。 */
  if (restored && items.length) {
    fitItems(animate);
    if (!animate) homeV = { ...view, restored: true };
    return;
  }
  const ls = LS(), t = slActiveId != null || (plan.sections || []).length ? 76 : ls ? 40 : 36, b = ls ? 36 : 40;
  const s = Math.max(0.06, Math.min(2.4, (VH() - t - b) / H)), gl = gutL(), gr = gutR(), fits = env.RW * s <= W() - 2 * EDGE - gl - gr;
  const v = { s, ox: fits ? gl + (W() - gl - gr - env.RW * s) / 2 : EDGE + gl, oy: t + H * s }; go(v, animate); homeV = Object.assign({}, v); }
const atHome = () => !!homeV && Math.abs(view.s - homeV.s) < 1e-6 && Math.abs(view.ox - homeV.ox) < 0.5 && Math.abs(view.oy - homeV.oy) < 0.5;
/* 橫向只帶到離材料比較近的那一面牆；兩面牆都要才用整個房間 */
function nearWall(x0, x1, pad, min) {
  if (x0 <= env.RW - x1) { const b = { x0: 0, x1: Math.min(env.RW, Math.max(x1 + pad, min)), ax: 'l' }; return b; }
  return { x0: Math.max(0, Math.min(x0 - pad, env.RW - min)), x1: env.RW, ax: 'r' };
}
const spanX = () => [Math.min(...items.map(i => i.x)), Math.max(...items.map(i => i.x + i.w))];
/* 開檔和套範本時，只有樑、磁磚、冷氣或管線也要入鏡。空白圖才回到左牆。 */
function fitItems(animate, inset) {
  if (!items.length) return inset ? fitAll(animate, inset) : fitHome(animate);
  const top = notesEl.offsetHeight ? notesEl.offsetTop + notesEl.offsetHeight + 12 : 0;
  if (items.length === 1 && !inset) return zoomTo(items[0], animate, top);
  const [x0, x1] = spanX(), y0 = Math.min(...items.map(i => i.y)), y1 = Math.max(...items.map(i => i.y + i.h));
  inset = { ...inset, minTop: top, focus: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  const pad = Math.max(260, (y1 - y0) * 0.25), b = nearWall(x0, x1, pad, 420);
  if (b.x0 === 0 && b.x1 === env.RW) return fitAll(animate, inset);
  fit(Object.assign(b, { y0: Math.max(-90, y0 - pad), y1: Math.min(H + 120, y1 + pad) }), inset, animate);
}
/* 「看材料」：拉近到已經放的材料。只有一支就直接拉近到那一支；很多支就框住全部（連同最近的牆） */
function fitMats() { const ms = items.filter(i => !i.rc); if (!ms.length) return toast('還沒有放材料。'); sel = null; selL = null;
  if (ms.length === 1) return zoomTo(ms[0], true);
  fitItems(true);
  const sp = Math.max(Math.max(...ms.map(i => i.x + i.w)) - Math.min(...ms.map(i => i.x)), Math.max(...ms.map(i => i.y + i.h)) - Math.min(
    ...ms.map(i => i.y)));
  if (sp > 1200) toast('材料排得比較開。點其中一支，可以再拉近看它。'); }
/* 要放東西時：正在做的那一面牆，從地板到天花 */
function fitWork(animate, inset) {
  if (!items.some(i => !i.rc)) return fitAll(animate, inset);
  const [x0, x1] = spanX(), b = nearWall(x0, x1, 300, 700);
  if (b.x0 === 0 && b.x1 === env.RW) return fitAll(animate, inset);
  fit(Object.assign(b, { y0: -120, y1: H + 120 }), inset, animate);
}
/* 放材料時要配合的那一支：選著的材料，沒選就用最後放的那一支 */
function focusItem() { const ms = items.filter(i => !i.rc); return ms.find(i => i.id === sel) || ms.sort((a, b) => b.id - a.id)[0] || null; }
/* 接著放材料：不要退到整面牆。維持現在的倍率（太小才放大到看得清楚），
   要配合的那一支被抽屜或提示列蓋住、或在畫面外，才把它移到看得到的地方。沒放過材料就回傳 false。 */
function keepWork(f, inset) {
  if (!f) return false;
  const ls = LS(), top = ls ? 40 : 56, bot = VH() - (inset.b || (ls ? 64 : 24)), right = W() - (inset.r || 0) - gutR(), left = gutL();
  const big = Math.max(f.w, f.h), visH = Math.max(120, bot - top);
  let s = view.s; if (big * s < 22) s = Math.max(s, Math.min(2.4, visH / (big + 600), (right - 40) / (f.w + 400)));
  const v = { s, ox: view.ox, oy: view.oy };
  if (s !== view.s) { const cx = sx(f.x + f.w / 2), cy = sy(f.y + f.h / 2); v.ox = cx - (f.x + f.w / 2) * s; v.oy = cy + (f.y + f.h / 2) * s; }
  const X0 = v.ox + f.x * s, X1 = v.ox + (f.x + f.w) * s, Y0 = v.oy - (f.y + f.h) * s, Y1 = v.oy - f.y * s, m = 40;
  if (X1 - X0 > right - left - 48) { if (X0 < left || X0 > right / 2) v.ox += EDGE + left - X0; }  /* 比畫面寬的長板：左端留在畫面裡就好 */
  else if (X0 < left || X1 > right) v.ox += (left + right) / 2 - (X0 + X1) / 2;  /* 左右只要在畫面裡就好；貼牆的材料本來就靠邊 */
  if (Y0 < top + m || Y1 > bot - m) v.oy += (top + bot) / 2 - (Y0 + Y1) / 2;
  if (v.s !== view.s || Math.abs(v.ox - view.ox) > 0.5 || Math.abs(v.oy - view.oy) > 0.5) go(v, true); else render();
  return true;
}
/* 放大看一個材料：連同離它最近的那一個邊界一起入鏡，其他邊界可以出鏡 */
function zoomTo(it, animate, minTop = 0) {
  /* 橫放時高度少：上下少帶一點，材料才夠大；左右有的是地方 */
  const ls = LS(), small = Math.max(it.w, it.h) < 100, padX = small ? 84 : Math.max(ls ? 260 : 180, it.stud ? it.w * 4 : 0), padY = ls ? (it.stud ? 64 : 56) : it.stud ? 170 : 120, ins =
    ls ? { t: 50, b: 40 } : { t: 80, b: 70 };
  const dl = it.x, dr = env.room ? env.RW - it.x - it.w : 1e9, dt = env.room ? H - it.y - it.h : 1e9;
  if (ls && dt > 0 && dt < it.y) { ins.t = 104; ins.b = 40; }  /* 橫放、量「離天花」的材料：往下放一點，上面才寫得下離天花的數字 */
  const b = { x0: it.x - padX, x1: it.x + it.w + padX, y0: it.y <= (ls ? 120 : 500) ? (ls ? -40 : -70) : it.y - padY, y1: it.y + it.h +
    padY, ax: 'c' };
  if (!env.room || dl <= Math.min(dr, dt)) { b.x0 = 0; b.ax = 'l'; }
  else if (dr <= dt) { b.x1 = env.RW; b.ax = 'r'; }
  else { b.y1 = H; b.ay = 't'; ins.t = ls ? 92 : 124; }
  ins.minTop = minTop; ins.focus = it;
  b.x0 = Math.max(0, b.x0); if (env.room) b.x1 = Math.min(env.RW, b.x1);
  if (b.x0 === 0) b.ax = 'l'; else if (env.room && b.x1 === env.RW) b.ax = 'r';
  if (b.ay !== 't') b.y1 = Math.min(H + (env.room ? 0 : 60), b.y1);
  /* 離每一個邊界都很遠（房間中間的小材料）：硬要把邊界收進來，材料就小到看不清楚。
     這時先顧材料看得清楚，邊界改由畫面邊緣的「RC 牆在左邊」那種標示來交代。 */
  const est = Math.min(2.4, (W() - 48) / (b.x1 - b.x0), (VH() - ins.t - ins.b) / (b.y1 - b.y0));
  if (Math.max(it.w, it.stud ? it.h : 0) * est < 30 && Math.max(it.w, it.h) < 400) return fit({ x0: it.x - padX, x1: it.x + it.w + padX,
    y0: it.y - padY, y1: it.y + it.h + padY, ax: 'c' }, Object.assign({ l: 20, r: 20 }, ins), animate);
  fit(b, ins, animate);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* GZ-MOBILE:END section-camera */
