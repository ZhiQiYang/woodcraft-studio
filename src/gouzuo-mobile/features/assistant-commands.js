/* GZ-MOBILE:START assistant-commands — Claude 娘的手：每個操作一支工具，走 App 自己的函式 */
/* ---------- 助手的工具 ----------
   每支工具都用畫面上同一套函式和檢查，所以每一步都能復原，放不下的一樣放不下。
   做不到就 throw asNo('哪裡不行、為什麼、怎麼辦')，原文交回給 Claude，讓她改做法。
   asAt：這一步動到的地方（[頁, x, y]，mm），畫面上的圈圈畫在那裡。 */
const asNo = text => Object.assign(new Error(text), { as: true });
let asAt = null;
const AS_LOOK = { up: ['h', -1], down: ['h', 1], left: ['v', -1], right: ['v', 1] };
const asLookOf = c => Object.keys(AS_LOOK).find(k => AS_LOOK[k][0] === c.axis && AS_LOOK[k][1] === c.side);
const asR = v => Math.round(v);
/* 上一步的提示。App 的函式用提示說做不到，這裡讀出來交給 Claude */
const asToast = () => toastEl.style.display === 'none' ? '' : (toastEl.querySelector('span')?.textContent || '');
function asClean() { if (sheet.style.display === 'flex') closeSheet(true); closeMenu(true); if (ppad) padDone(); if (mode) mode = null; hideBar(); toastOff(); }
function asSec() { asClean(); switchPage('sec'); }
function asPlan() { asClean(); switchPage('plan'); }
function asElev() { asClean(); switchPage('elev'); if (el.clash || 'original' in el) throw asNo(`立面圖${el.issue || '有另一份存檔'}先請使用者在立面圖頁選要用哪一份。`); }

/* ---------- 現在圖上有什麼 ---------- */
const asName = it => it.ac ? '冷氣' : it.pipe ? '管線' : it.tile ? '磁磚' : it.rc ? 'RC' : it.stud ? '角材' : matOf(it.k).name;
function asTouch(it) { const near = items.filter(b => b !== it && (
  (b.x === it.x + it.w || b.x + b.w === it.x) && b.y < it.y + it.h && b.y + b.h > it.y || (b.y === it.y + it.h || b.y + b.h === it.y) && b.x < it.x + it.w && b.x + b.w > it.x));
  return near.length ? `，貼著 ${near.slice(0, 6).map(b => `#${b.id} ${asName(b)}`).join('、')}` : ''; }
const asSay1 = it => `#${it.id} ${asName(it)}：x ${it.x}～${it.x + it.w}、y ${it.y}～${it.y + it.h}（${where(it)}${asTouch(it)}）`;
function asSecState() { const c = slLinked(), ctx = sdContext();
  return { section: c ? c.label : '未連平面', width: env.RW, height: H, depth: Number.isFinite(ctx.depth) ? asR(ctx.depth) : null,
    items: items.slice(0, 300).map(it => ({ id: it.id, kind: asName(it), x: it.x, y: it.y, w: it.w, h: it.h, where: where(it), ...(it.fixed ? { locked: true } : {}),
      ...(it.ac ? { back: it.ac === 'l' ? 'left' : 'right', top_gap: acCT(it), front_gap: acCF(it) } : {}), ...(it.pipe && it.run ? { run: it.run } : {}),
      ...(it.depth ? { depth: it.depth } : {}) })), ...(items.length > 300 ? { more: `還有 ${items.length - 300} 件沒列` } : {}),
    lines: lines.map(l => ({ id: l.id, points: l.pts })) }; }
function asRoom(r) { return { id: r.id, name: r.name || '', ...(pisW(r) ? { kind: 'partition' } : r.closed ? { ping: proomPing(r) } : { closed: false }),
  walls: Array.from({ length: nW(r) }, (_, i) => ({ n: i + 1, from: r.pts[i], to: r.pts[(i + 1) % r.pts.length], length: pLen(r, i), thickness: r.t[i] })),
  openings: r.ops.map(o => ({ id: o.id, type: pnmOp(o), wall: o.e + 1, from_start: asR(o.at), width: o.w, ...(o.h ? { height: o.h } : {}), ...(o.sill != null ? { sill: o.sill } : {}) })) }; }
function asCut(c) { const r = proom(c.rid), g = r && !c.detached && scGeometry(r, c); if (!g) return { section: c.label, problem: '房間不見了或尺寸沒填完' };
  return { section: c.label, room: c.rid, look: asLookOf(c), at: asR(c.at[c.axis === 'v' ? 0 : 1]), left_end: g.left.map(asR), right_end: g.right.map(asR), width: asR(g.RW),
    height: c.section.H, depth: asR(g.depth), items: c.section.items.length }; }
function asPlanState() { return { wall_default: plan.T, rooms: plan.rooms.map(asRoom), notes: (plan.notes || []).map(n => ({ id: n.id, x: n.x, y: n.y, text: n.text })), sections: (plan.sections || []).map(asCut) }; }
function asElevState() { elEnsure(); const b = elBill(el.segs, el.o); return { settings: el.o, lines: el.segs.slice(0, 200).map((s, i) => [i + 1, ...s]), ...(el.segs.length > 200 ? { more: `還有 ${el.segs.length - 200} 條沒列` } : {}),
  cuts: b.cuts.map(q => `${elN(q.len)}×${q.n}`) }; }
function asState(what = 'all') { slCommit();
  const on = app.classList.contains('pg-elev') ? 'elevation' : page === 'plan' ? 'plan' : 'section', o = { page: on };
  if (what === 'all' || what === 'plan') o.plan = asPlanState();
  if (what === 'all' || what === 'section') o.section = asSecState();
  if (what === 'all' || what === 'elevation') o.elevation = asElevState();
  return JSON.stringify(o); }

/* ---------- 給 Claude 自己檢查的圖 ----------
   重新畫一張帶編號和刻度的，不是手機畫面：小螢幕上的 27 mm 只有幾個點，看不出有沒有對齊。 */
function asShotCv(x0, y0, x1, y1) { const S = 1300 / Math.max(x1 - x0, y1 - y0, 1), P = 70, cv = document.createElement('canvas'); cv.width = asR((x1 - x0) * S + 2 * P); cv.height = asR((y1 - y0) * S + 2 * P);
  const c = cv.getContext('2d'), X = x => P + (x - x0) * S, Y = y => cv.height - P - (y - y0) * S; c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
  c.font = '16px sans-serif'; c.textBaseline = 'middle';
  const span = Math.max(x1 - x0, y1 - y0), step = [50, 100, 200, 500, 1000, 2000, 5000].find(v => span / v <= 14) || 10000; c.strokeStyle = '#ececec'; c.fillStyle = '#777'; c.lineWidth = 1;
  for (let v = Math.ceil(x0 / step) * step; v <= x1; v += step) { c.beginPath(); c.moveTo(X(v), Y(y0)); c.lineTo(X(v), Y(y1)); c.stroke(); c.textAlign = 'center'; c.fillText(v, X(v), cv.height - P / 2); }
  for (let v = Math.ceil(y0 / step) * step; v <= y1; v += step) { c.beginPath(); c.moveTo(X(x0), Y(v)); c.lineTo(X(x1), Y(v)); c.stroke(); c.textAlign = 'right'; c.fillText(v, P - 8, Y(v)); }
  return { cv, c, X, Y, S }; }
function asShotSec(area) { const [x0, y0, x1, y1] = area || [0, 0, env.RW, H], { cv, c, X, Y, S } = asShotCv(x0, y0, x1, y1);
  c.beginPath(); c.rect(X(x0) - 3, Y(y1) - 3, (x1 - x0) * S + 60, (y1 - y0) * S + 6); c.clip();  /* 只看一塊時，外面的不畫到刻度上 */
  c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(X(0), Y(H), env.RW * S, H * S); c.lineWidth = 1.5;
  const fill = it => it.ac || it.pipe ? '#dcecf5' : it.tile ? '#a9d8d2' : it.rc ? '#c9c7c2' : it.stud ? '#e8c48c' : { cal: '#e9e9ef', ply: '#d9a860', core: '#c98f4a' }[it.k];
  for (const it of items) { c.fillStyle = fill(it); c.strokeStyle = '#333'; c.fillRect(X(it.x), Y(it.y + it.h), it.w * S, it.h * S); c.strokeRect(X(it.x), Y(it.y + it.h), it.w * S, it.h * S); }
  c.strokeStyle = LC; c.lineWidth = 3; for (const l of lines) { c.beginPath(); l.pts.forEach((p, i) => i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1]))); c.stroke(); }
  c.fillStyle = '#c0142b'; for (const it of items) { const flat = it.w > it.h * 3; c.textAlign = flat ? 'center' : 'left'; c.fillText('#' + it.id, flat ? X((Math.max(it.x, x0) + Math.min(it.x + it.w, x1)) / 2) : X(it.x + it.w) + 3, flat ? Y(it.y) + 12 : Y(it.y + it.h / 2)); }
  return cv; }
function asShotElev(area) { elEnsure(); if (!el.segs.length) throw asNo('立面圖是空的，沒有東西可以看。');
  const b = elBox(el.segs), m = el.o.w, [x0, y0, x1, y1] = area || [b.x0 - m, b.y0 - m, b.x1 + m, b.y1 + m], { cv, c, X, Y, S } = asShotCv(x0, y0, x1, y1), hw = el.o.w / 2;
  c.strokeStyle = '#333'; c.lineWidth = 1.5;
  for (const q of elBill(el.segs, el.o).all) { const [a, d, w, h] = q.ax ? [q.c - hw, q.lo, 2 * hw, q.hi - q.lo] : [q.lo, q.c - hw, q.hi - q.lo, 2 * hw]; c.fillStyle = '#e8c48c'; c.fillRect(X(a), Y(d + h), w * S, h * S); c.strokeRect(X(a), Y(d + h), w * S, h * S); }
  c.fillStyle = '#c0142b'; c.textAlign = 'left'; el.segs.forEach((s, i) => c.fillText(i + 1, X((s[0] + s[2]) / 2) + 8, Y((s[1] + s[3]) / 2) - 10)); return cv; }
async function asShotPlan() { if (!plan.rooms.length) throw asNo('平面圖是空的，沒有東西可以看。');
  const src = (await pimgMake()).cv, k = Math.min(1, 1500 / Math.max(src.width, src.height)), cv = document.createElement('canvas'); cv.width = asR(src.width * k); cv.height = asR(src.height * k);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height); return cv; }

/* ---------- 共用的小步驟 ---------- */
const AS_MAT = { stud: '角材', calcium: 'cal', plywood: 'ply', blockboard: 'core' };
function asFind(id) { const it = items.find(q => q.id === id); if (!it) throw asNo(`這張剖面沒有 #${id}。用 look 看目前的編號。`); return it; }
function asRoomOf(id) { const r = proom(id); if (!r) throw asNo(`平面圖沒有編號 ${id} 的房間。用 look 看目前的編號。`); return r; }
function asCutOf(label) { const c = (plan.sections || []).find(q => q.label === String(label).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12) || q.label === label); if (!c) throw asNo(`沒有剖面 ${label}。現有：${(plan.sections || []).map(q => q.label).join('、') || '還沒有剖面'}。`); return c; }
function asWall(r, n) { if (!(Number.isInteger(n) && n >= 1 && n <= nW(r))) throw asNo(`這間只有 1～${nW(r)} 號牆。`); return n - 1; }
function asShow(it) { sel = it.id; selL = null; if (!keepWork(it, {})) render(); asAt = ['sec', it.x + it.w / 2, it.y + it.h / 2]; }
/* 板子：薄的那邊是厚度，長的那邊不超過一片原板。沒指定規格就挑裁得出來的那一種 */
function asBoard(k, w, h, sheet) { const len = Math.max(w, h), thk = Math.min(w, h), base = { k, w, h, stud: false };
  if (len === thk) throw asNo('板子的寬和高不能一樣：薄的那邊是板厚，另一邊是裁切長度。');
  const spec = sheet ? sheet === '4x8' ? '48' : '36' : len > 1830 || matOf(k).h >= 2440 ? '48' : '36', why = boardLenError(base, len, spec, 'long'); if (why) throw asNo(why);
  return { spec, edge: 'long' }; }
function asBounds(x, y, w, h) { if (x < 0 || y < 0 || x + w > maxX(0) || y + h > H) throw asNo(`x ${x}～${x + w}、y ${y}～${y + h} 超出房間（寬 ${env.RW}、高 ${H}）。`); }
function asRepeat(it, dir, i) { const hz = dir === 'left' || dir === 'right', sg = dir === 'left' || dir === 'down' ? -1 : 1, size = hz ? it.w : it.h, at = [];
  if (i.parts) { if (!i.span) throw asNo('平分要同時給 span（總距離）和 parts（幾格）。'); if (i.span / i.parts < size) throw asNo(`每格只有 ${asR(i.span / i.parts)}，比這件的寬 ${size} 還窄。`);
    for (let k = 1; k <= i.parts; k++) at.push(asR(i.span * k / i.parts)); }
  else { if (!(i.spacing >= size)) throw asNo(`間隔至少要 ${size}（這件自己的寬）。`); for (let k = 1; k <= (i.count || 500); k++) { const d = i.spacing * k; if (d > Math.max(env.RW, H)) break; at.push(d); } }
  return at.map(d => [it.x + (hz ? sg * d : 0), it.y + (hz ? 0 : sg * d)]); }
function asPlanDone(msg, at) { const ov = pdone(msg); if (at) asAt = ['plan', at[0], at[1]]; return msg + (ov ? `注意：${ov}。` : ''); }
const asMid = r => { const b = pbox([r]); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };
function asElevSay() { const s = asElevState(); return `立面圖現在 ${el.segs.length} 條線 [編號,x1,y1,x2,y2]：${JSON.stringify(s.lines)}；裁料 ${s.cuts.join('、') || '無'}`; }
/* 剖面線兩端和對面看得到哪些門窗：做剖面時最容易漏 */
function asCutSees(r, g) { const out = [], ai = g.axis === 'v' ? 1 : 0, lo = Math.min(g.a[ai], g.b[ai]), hi = Math.max(g.a[ai], g.b[ai]);
  for (const o of r.ops) { const w = wGeo(r, o.e), p = pWallAt(w), a = p(o.at, 0), b = p(o.at + o.w, 0), nm = `${pnmOp(o)}（${o.e + 1} 號牆，寬 ${o.w}${o.h ? '、高 ' + o.h : ''}${o.sill != null ? '、窗台 ' + o.sill : ''}）`;
    const on = q => sdist(q, a, b)[0] < 1; if (on(g.left)) out.push('切到左邊的' + nm); else if (on(g.right)) out.push('切到右邊的' + nm);
    else { const x = q => Math.hypot(g.left[ai] - q[ai]), n = 1 - ai, d = ((a[n] + b[n]) / 2 - g.a[n]) * g.side, s = [x(a), x(b)].sort((p1, p2) => p1 - p2);
      if (d > 0 && d <= g.depth + 1 && Math.abs(a[ai] - b[ai]) > 1 && Math.max(a[ai], b[ai]) > lo && Math.min(a[ai], b[ai]) < hi) out.push(`看得到對面的${nm}在 x ${asR(s[0])}～${asR(s[1])}`); } }
  return out.length ? '。' + out.join('；') : '。切線沒有碰到門窗'; }

/* ---------- 工具表 ----------
   d：給 Claude 看的說明；p：參數（! 開頭＝必填）；say：做的時候給人看的一句話；run：真的做。look＝只看不改 */
const asN = d => ({ type: 'number', description: d }), asI = d => ({ type: 'integer', description: d }), asS = d => ({ type: 'string', description: d }),
  asB = d => ({ type: 'boolean', description: d }), asE = (list, d) => ({ type: 'string', enum: list, description: d }),
  asP = d => ({ type: 'array', description: d, items: { type: 'array', items: { type: 'number' } } });
const AS_CMD = {
  look: { read: 1, d: '讀目前圖上的資料（JSON，單位 mm）。改過圖、或不確定編號時先看。', p: { what: asE(['all', 'plan', 'section', 'elevation'], '要看哪一張，預設 all') },
    say: () => '看一下圖上有什麼', run: i => asState(i.what) },
  picture: { read: 1, d: '拿一張目前圖面的圖片（帶編號、mm 刻度），用來對照使用者的圖或檢查成果。area 可以只看一塊。', p: { '!of': asE(['plan', 'section', 'elevation'], '哪一張'),
      area: { type: 'array', items: { type: 'number' }, description: '[x0,y0,x1,y1] mm，剖面和立面可用' } },
    say: () => '對照一下畫好的圖', run: async i => { const a = i.area; if (a && !(a.length === 4 && a[2] - a[0] >= 20 && a[3] - a[1] >= 20)) throw asNo('area 要 [x0,y0,x1,y1]，而且至少 20 × 20。');
      const cv = i.of === 'plan' ? await asShotPlan() : i.of === 'section' ? asShotSec(a) : asShotElev(a); return { text: '圖如附件。', image: cv.toDataURL('image/png').split(',')[1] }; } },
  go_to: { read: 1, d: '切換畫面。section 可以指定剖面代號（A、B…）或 "free"（沒連平面的那張剖面）。', p: { '!page': asE(['plan', 'section', 'elevation'], '哪一頁'), section: asS('剖面代號或 free') },
    say: i => i.page === 'plan' ? '翻到平面圖' : i.page === 'elevation' ? '翻到立面圖' : i.section && i.section !== 'free' ? `打開剖面 ${i.section}` : '翻到剖面圖',
    run: i => { if (i.page === 'elevation') { asElev(); return asElevSay(); } if (i.page === 'plan') { asPlan(); if (plan.rooms.length) pfitAll(true); return '在平面圖。'; }
      asClean(); if (i.section === 'free') { slSelect(null); switchPage('sec'); fitAll(true); scHeader(); } else if (i.section) scOpen(asCutOf(i.section).id); else switchPage('sec');
      return `在剖面 ${slLinked() ? slLinked().label : '（未連平面）'}，寬 ${env.RW}、高 ${H}，${items.length} 件。`; } },
  view: { read: 1, d: '調整畫面給使用者看：all 整張、items 所有材料、item 某一件（給 id）。做完時用它把成果框好。', p: { '!what': asE(['all', 'items', 'item'], '看哪裡'), id: asI('剖面物件編號') },
    say: () => '把畫面框好', run: i => { asClean(); if (app.classList.contains('pg-elev')) { elFit(el.segs.length ? elBox(el.segs) : null, el.cw, el.ch, true); elDraw(); }
      else if (page === 'plan') pfitAll(true); else if (i.what === 'item') { const it = asFind(i.id); sel = it.id; zoomTo(it, true); asAt = ['sec', it.x + it.w / 2, it.y + it.h / 2]; } else { sel = null; i.what === 'items' ? fitItems(true) : fitAll(true); } return '好了。'; } },
  draw_room: { d: '在平面圖畫一間房間，或一道隔間牆。points 是室內淨尺寸的轉角座標，x 往右、y 往下，依序繞一圈，不用重複第一點。', p: { '!points': asP('[[x,y],…] mm'), name: asS('房間名稱'),
      thickness: asN('牆厚，0～600，預設用圖上的'), kind: asE(['room', 'partition'], 'partition＝一條隔間牆（兩端不相連），預設 room') },
    say: i => i.kind === 'partition' ? '畫一道隔間牆' : `畫${i.name ? '「' + i.name + '」' : '一間房間'}的牆`, run: i => { asPlan(); const wall = i.kind === 'partition', P = i.points.map(p => p.map(rr)), T = i.thickness ?? plan.T;
      if (plan.rooms.length >= PLIM.rooms) throw asNo(`最多 ${PLIM.rooms} 間。`); if (P.some(p => p.length !== 2 || !p.every(v => Math.abs(v) <= 1e5)) || P.length < (wall ? 2 : 3) || P.length > PLIM.pts) throw asNo('轉角要 [x,y]，房間至少 3 個、隔間牆至少 2 個，座標在 ±100,000 內。');
      if (!(T >= 0 && T <= 600)) throw asNo('牆厚要 0～600。');
      const r = { id: plan.nextId, name: (i.name || '').slice(0, PLIM.name), pts: P, t: Array(P.length - (wall ? 1 : 0)).fill(T), closed: !wall, ops: [], ...(wall ? { kind: 'wall', side: 'c' } : {}) };
      for (let k = 0; k < nW(r); k++) if (pLen(r, k) < 1) throw asNo(`第 ${k + 1} 面牆沒有長度，兩個轉角重複了。`); if (pcross(r, -1)) throw asNo('牆會交叉。照順序繞一圈列出轉角。'); if (!wall && Math.abs(pA(r)) < 1e4) throw asNo('圍起來沒有面積。');
      ppush(); plan.nextId++; plan.rooms.push(r); if (!wall) pfinish(r); else { pdone('隔間牆畫好了。'); pfitAll(true); } asAt = ['plan', ...asMid(r)]; return `畫好了：${JSON.stringify(asRoom(r))}${/疊/.test(asToast()) ? '。注意：' + asToast() : ''}`; } },
  edit_room: { d: '改平面圖的房間，一次改一件事：改名、整間或某面牆的厚度、某面牆的長度、整間移動、刪除。改牆長時 keep 是不動的那一端。', p: { '!room': asI('房間編號'), name: asS('新名稱'), wall: asI('第幾面牆（1 起）'), thickness: asN('牆厚 0～600，沒給 wall 就是整間；0＝沒牆，那面的門窗會拿掉'),
      length: asN('那面牆的淨長'), keep: asE(['start', 'end'], '哪一端不動，預設 start'), move: { type: 'array', items: { type: 'number' }, description: '[dx,dy]' }, remove: asB('刪掉這間') },
    say: i => i.remove ? '刪掉一間房間' : i.length ? `牆長改成 ${fmt(i.length)}` : i.thickness != null ? `牆厚改成 ${fmt(i.thickness)}` : i.name != null ? `房間叫「${i.name}」` : '搬動房間',
    run: i => { asPlan(); const r = asRoomOf(i.room); if (i.remove) { const at = asMid(r); ppush(); plan.rooms = plan.rooms.filter(q => q !== r); psel = null; return asPlanDone('房間刪掉了。', at); }
      psel = { k: 'room', rid: r.id }; const at = asMid(r);
      if (i.length != null) { const w = asWall(r, i.wall), t = i.length >= 1 && i.length < 1e5 ? plenTry(r, w, i.length, i.keep === 'end' ? 'A' : 'B') : { err: '長度要 1～99,999' }; if (t.err) throw asNo(t.err + '，沒有改。');
        ppush(); r.pts = t.pts; r.ops = t.ops; return asPlanDone(`改好了${t.msg.length ? '，' + t.msg.join('，') : ''}。`, at) + JSON.stringify(asRoom(r).walls); }
      if (i.thickness != null) { if (!(i.thickness >= 0 && i.thickness <= 600)) throw asNo('牆厚要 0～600。'); const ws = i.wall ? [asWall(r, i.wall)] : r.t.map((_, k) => k); ppush(); ws.forEach(k => { r.t[k] = i.thickness; }); if (!i.thickness) pdropOps(r, ws); return asPlanDone('牆厚改好了。', at); }
      if (i.name != null) { ppush(); r.name = i.name.slice(0, PLIM.name); return asPlanDone('名稱改好了。', at); }
      if (i.move) { if (i.move.length !== 2 || i.move.some(v => Math.abs(v) > 1e5)) throw asNo('move 要 [dx,dy]。'); ppush(); r.pts = r.pts.map(p => [rr(p[0] + i.move[0]), rr(p[1] + i.move[1])]); return asPlanDone('搬好了。', asMid(r)); }
      throw asNo('沒有說要改什麼。'); } },
  opening: { d: '在平面圖的牆上加門窗，或改、刪現有的（給 id）。from_start 從那面牆的起點（from）量到門窗近的那一邊。', p: { '!room': asI('房間編號'), id: asI('改現有的才給'), wall: asI('第幾面牆（1 起）'), type: asE(['door', 'sliding', 'double', 'doorway', 'window'], '單開門、拉門、雙開門、門洞、窗'),
      from_start: asN('離牆起點多遠'), width: asN('寬，至少 300。門預設 900、窗 1200'), height: asN('高'), sill: asN('窗台離地'), hinge: asE(['start', 'end'], '門軸靠哪一端'), swing: asE(['in', 'out'], '往室內或往外開'), remove: asB('刪掉') },
    say: i => i.remove ? '拿掉一個門窗' : `${i.id ? '改' : '放'}${i.type === 'window' ? '窗' : i.type ? '門' : '門窗'}${i.width ? ' 寬 ' + fmt(i.width) : ''}`, run: i => { asPlan(); const r = asRoomOf(i.room), old = i.id != null && r.ops.find(o => o.id === i.id); if (i.id != null && !old) throw asNo('這間沒有這個編號的門窗。');
      if (i.remove) { if (!old) throw asNo('要刪哪一個？給 id。'); ppush(); r.ops = r.ops.filter(o => o !== old); psel = { k: 'room', rid: r.id }; return asPlanDone('拿掉了。'); }
      if (!old && (i.wall == null || i.from_start == null || !i.type)) throw asNo('加門窗要給 wall、type、from_start。'); if (!old && r.ops.length >= PLIM.ops) throw asNo('這間的門窗太多了。');
      const e = i.wall != null ? asWall(r, i.wall) : old.e, k = i.type ? i.type === 'window' ? 'w' : 'd' : old.k, w = asR(i.width ?? (old ? old.w : k === 'd' ? 900 : 1200)), at = rr(i.from_start ?? old.at), L = pLen(r, e);
      if (!(r.t[e] > 0)) throw asNo('這面設定成沒牆，不能放門窗。'); if (!(w >= 300)) throw asNo('門窗寬至少 300。'); if (at < 0 || at + w > L) throw asNo(`放不下：牆長 ${L}，從 ${at} 起寬 ${w} 會到 ${at + w}。`); const ov = poverlap(r, e, at, w, old || undefined); if (ov) throw asNo(povMsg(ov) + '。');
      if ([i.height, i.sill].some(v => v != null && !(v >= 0 && v <= PLIM.hgt))) throw asNo('高度要 0～10,000。');
      const o = { ...(old || { id: plan.nextId, hinge: 0, out: 0, ref: 0 }), e, k, at, w }; if (i.type && k === 'd') { const dt = { door: '', sliding: 'slide', double: 'double', doorway: 'open' }[i.type]; if (dt) o.dt = dt; else delete o.dt; } if (k === 'w') delete o.dt;
      if (i.hinge) o.hinge = i.hinge === 'end' ? 1 : 0; if (i.swing) o.out = i.swing === 'out' ? 1 : 0; if (i.height) o.h = asR(i.height); if (i.sill != null && k === 'w') o.sill = asR(i.sill);
      ppush(); if (old) Object.assign(old, o), o.dt || delete old.dt; else { plan.nextId++; r.ops.push(o); } psel = { k: 'op', rid: r.id, oid: o.id }; const g = pWallAt(wGeo(r, e))(at + w / 2, 0); return asPlanDone(`${pnmOp(o)}${old ? '改' : '放'}好了（編號 ${o.id}）。`, g); } },
  note: { d: '在平面圖放一則文字備註（最多 60 字），或刪掉（給 id 和 remove）。', p: { x: asN('mm'), y: asN('mm'), text: asS('內容'), id: asI('要刪的備註'), remove: asB('刪掉') }, say: i => i.remove ? '刪掉備註' : `寫備註「${(i.text || '').slice(0, 12)}」`,
    run: i => { asPlan(); const N = plan.notes || []; if (i.remove) { if (!N.some(n => n.id === i.id)) throw asNo('沒有這則備註。'); ppush(); plan.notes = N.filter(n => n.id !== i.id); psel = null; return asPlanDone('備註刪掉了。'); }
      const t = (i.text || '').trim().slice(0, PLIM.note); if (!t || !Number.isFinite(i.x) || !Number.isFinite(i.y)) throw asNo('備註要給 x、y、text。'); if (N.length >= PLIM.notes) throw asNo('備註太多了。'); ppush(); if (!Array.isArray(plan.notes)) plan.notes = [];
      const n = { id: plan.nextId++, x: rr(i.x), y: rr(i.y), text: t }; plan.notes.push(n); return asPlanDone('備註放好了。', [n.x, n.y]); } },
  cut_section: { d: '在平面圖的房間畫一條剖面線。look 是站在切線上往平面圖的哪個方向看（up＝圖面上方）。看上、下時切線是橫的，at 給 y；看左、右時切線是直的，at 給 x。畫完用 go_to 打開。', p: { '!room': asI('房間編號'), '!look': asE(['up', 'down', 'left', 'right'], '往哪邊看'), '!at': asN('切線位置'),
      along: asN('房間有凹角、切線斷成幾段時，指定經過哪一點（橫切給 x，直切給 y）'), depth: asN('看多深，預設看到最遠的牆'), height: asN('樓高，600～20,000，預設 2800') },
    say: i => `在 ${{ up: 'y', down: 'y', left: 'x', right: 'x' }[i.look]} ${fmt(i.at)} 切一刀，往${{ up: '上', down: '下', left: '左', right: '右' }[i.look]}看`, run: i => { asPlan(); const r = asRoomOf(i.room), [axis, side] = AS_LOOK[i.look], ht = i.height ?? 2800;
      if (!scEligible(r)) throw asNo('這間還沒圍好或尺寸沒填完，不能切剖面。'); if ((plan.sections || []).length >= 200) throw asNo('一份圖最多 200 張剖面。'); if (!(ht >= 600 && ht <= 20000)) throw asNo('樓高要 600～20,000。');
      const spans = scIntervals(r, axis, i.at), s = i.along != null ? spans.find(q => i.along >= q[0] && i.along <= q[1]) : [...spans].sort((a, b) => b[1] - b[0] - a[1] + a[0])[0], bx = scRoomBox(r);
      if (!s) throw asNo(`這個位置沒有切到房間裡面。房間範圍 x ${asR(bx[0])}～${asR(bx[2])}、y ${asR(bx[1])}～${asR(bx[3])}。`);
      const u = i.along ?? (s[0] + s[1]) / 2; let q = scCreate(r, axis === 'h' ? [u, i.at] : [i.at, u], axis, side); if (q && i.depth != null) q = scDepth(r, q, i.depth); if (!q) throw asNo('那個方向沒有足夠的室內深度（至少 10）。換個位置或看另一邊。');
      const g = scGeometry(r, q); ppush(); if (!plan.sections) plan.sections = []; const used = new Set(plan.sections.map(c => c.label)); let id = Math.max(plan.nextSectionId || 1, 1, ...plan.sections.map(c => c.id + 1)); while (used.has(slLabel(id))) id++; plan.nextSectionId = id + 1;
      const c = Object.assign({ id, label: slLabel(id), rid: r.id, roomName: r.name || '房間' }, q, { section: { H: asR(ht), RW: g.RW, items: [], lines: [], nextId: 1 }, resolvedDepth: g.depth, maxDepth: g.maxDepth }); plan.sections.push(c); psel = { k: 'section', rid: r.id, sid: id };
      asPlanDone(`${scName(c)} 畫好了。`, g.mid); scFit(c, true); return `剖面 ${c.label} 畫好了：${JSON.stringify(asCut(c))}${asCutSees(r, g)}。剖面裡 x 從 left_end 量起。`; } },
  edit_section: { d: '改剖面線，一次改一件事：移位置、看多深、換邊看、橫切直切互換、刪除。剖面裡的材料會留著（換邊看時左右對調）。', p: { '!section': asS('剖面代號'), at: asN('新位置'), depth: asN('看多深，0＝到最遠的牆'), flip: asB('換邊看'), rotate: asB('切向轉 90 度'), remove: asB('刪掉，連裡面的材料') },
    say: i => i.remove ? `刪掉剖面 ${i.section}` : `調整剖面 ${i.section}`, run: i => { asPlan(); const c = asCutOf(i.section), r = proom(c.rid), before = JSON.stringify(plan.sections);
      if (i.remove) scChange(c.id, () => { plan.sections = plan.sections.filter(q => q.id !== c.id); psel = null; return true; }, `${scName(c)} 刪掉了。`); else { if (!r || c.detached) throw asNo('這張剖面的房間不見了，不能調整。');
        if (i.at != null) scChange(c.id, q => scAssign(q, scMove(r, q, i.at)), '剖面線移好了。'); else if (i.depth != null) scChange(c.id, q => scAssign(q, scDepth(r, q, i.depth || scGeometry(r, q).maxDepth)), '深度改好了。'); else if (i.flip) scFlip(c); else if (i.rotate) scRotate(c); else throw asNo('沒有說要改什麼。'); scFit(c, true); }
      if (JSON.stringify(plan.sections) === before) throw asNo(asToast() || '沒有改變：可能已經是這樣，或位置超出房間。'); if (i.remove) return '刪掉了。'; const g = scGeometry(r, c); asAt = ['plan', ...g.mid]; return JSON.stringify(asCut(scGet(c.id))); } },
  set_room: { d: '改目前這張剖面的房間寬、高。連著平面圖的剖面，寬度由平面決定，只能改高。貼右牆、貼天花的東西會跟著走。', p: { width: asN('寬'), height: asN('高') }, say: i => `房間${i.width ? '寬 ' + fmt(i.width) : ''}${i.width && i.height ? '、' : ''}${i.height ? '高 ' + fmt(i.height) : ''}`,
    run: i => { asSec(); for (const [f, v] of [['w', i.width], ['h', i.height]]) if (v != null) { const t = roomTry(f, asR(v)); if (t.err) throw asNo(t.err); if (!t.same) setRoom(f, asR(v)); } return `房間寬 ${env.RW}、高 ${H}。`; } },
  place_material: { d: '在目前的剖面放一件材料。x、y 是左下角（x 從左牆、y 從地板量）。角材預設 27×33；板子要給 width 和 height，薄的那邊是板厚（矽酸鈣板 6、夾板 9、木心板 17）。不能重疊。', p: { '!material': asE(Object.keys(AS_MAT), '角材、矽酸鈣板、夾板、木心板'), '!x': asN('左'), '!y': asN('下'),
      width: asN('左右'), height: asN('上下'), sheet: asE(['4x8', '3x6'], '板子的原板規格，不給就自動挑') }, say: i => `放${i.material === 'stud' ? '角材' : matOf(AS_MAT[i.material]).name}，x ${fmt(i.x)}、離地 ${fmt(i.y)}`,
    run: i => { asSec(); const stud = i.material === 'stud', x = asR(i.x), y = asR(i.y); if (!stud && (i.width == null || i.height == null)) throw asNo('板子要給 width 和 height：薄的那邊是板厚，長的那邊是裁切長度。');
      const w = asR(i.width ?? 27), h = asR(i.height ?? (i.width === 33 ? 27 : 33)); if (!(w >= 1 && h >= 1)) throw asNo('寬、高至少 1。');
      const mat = matOf(stud ? h >= w ? 'studV' : 'studH' : AS_MAT[i.material]), extra = { w, h, ...(stud ? {} : asBoard(mat.k, w, h, i.sheet)) }; asBounds(x, y, w, h);
      const why = sectionCapacityError() || sectionPlacementError(x, y, w, h); if (why) throw asNo(why); const it = place(mat, x, y, extra, `${asName({ stud, k: mat.k })}放好了。`, 'near'); if (!it) throw asNo(asToast() || '沒有放成。'); asAt = ['sec', x + w / 2, y + h / 2]; return asSay1(it) + (stud && Math.max(w, h) > 150 ? '。注意：剖面料單把角材當斷面算，這支順著畫面走的長度不會算進料單' : ''); } },
  place_site: { d: '在目前的剖面放現場本來就有的東西：RC 樑或柱、牆面磁磚、壁掛冷氣、管線。', p: { '!kind': asE(['concrete', 'tile', 'ac', 'pipe'], '種類'), x: asN('左（磁磚不用給）'), y: asN('下（磁磚從地板起，不用給）'), width: asN('左右。磁磚＝凸出牆多少；管線＝直徑'), height: asN('上下。磁磚＝貼到多高'), side: asE(['left', 'right'], '磁磚在哪面牆；冷氣背面靠哪邊'),
      top_gap: asN('冷氣上方要留'), front_gap: asN('冷氣前方要留'), run: asN('管線要走多長，會算排水要降多少') }, say: i => `放${{ concrete: ' RC 樑柱', tile: '牆面磁磚', ac: '冷氣', pipe: '管線' }[i.kind]}`, run: i => { asSec(); const k = i.kind, D = { concrete: [400, 500], tile: [20, 1200], ac: [230, 300], pipe: [65, 65] }[k], w = asR(i.width ?? D[0]), h = k === 'pipe' ? w : asR(i.height ?? D[1]);
      const right = i.side === 'right', x = k === 'tile' ? right ? env.RW - w : 0 : asR(i.x ?? NaN), y = k === 'tile' ? 0 : asR(i.y ?? NaN); if (!Number.isFinite(x) || !Number.isFinite(y)) throw asNo('要給 x、y。'); if (k === 'ac' && !i.side) throw asNo('冷氣要說背面靠 left 還是 right。'); asBounds(x, y, w, h);
      const why = sectionPlacementError(x, y, w, h); if (why) throw asNo(why); const it = addSiteItem(x, y, w, h, { concrete: {}, tile: { tile: true }, ac: { ac: right ? 'r' : 'l', ct: i.top_gap ?? AC_CT, cf: i.front_gap ?? AC_CF }, pipe: { pipe: true, ...(i.run > 0 ? { run: asR(i.run) } : {}) } }[k]); if (!it) throw asNo(asToast() || '沒有放成。');
      asAt = ['sec', x + w / 2, y + h / 2]; const ck = it.ac || it.pipe ? acCheck(it) : []; return asSay1(it) + (ck.length ? '。注意：' + ck.map(q => q.msg).join('') : ''); } },
  edit_item: { d: '改剖面上的一件東西：移動（x、y）、改大小（板子的長邊就是裁切長度）、轉 90 度、鎖住位置、改冷氣要留的距離或管線長度。沒給的不動。', p: { '!id': asI('編號'), x: asN('左'), y: asN('下'), width: asN('左右'), height: asN('上下'), rotate: asB('轉 90 度（單獨用）'), locked: asB('鎖住位置'), top_gap: asN('冷氣上方'), front_gap: asN('冷氣前方'), run: asN('管線長') },
    say: i => i.rotate ? `把 #${i.id} 轉向` : i.width != null || i.height != null ? `改 #${i.id} 的大小` : i.x != null || i.y != null ? `移動 #${i.id}` : `調整 #${i.id}`, run: i => { asSec(); const it = asFind(i.id), was = JSON.stringify(it);
      if (i.rotate) { if (it.rc) throw asNo('只有材料可以轉向。'); rotate(it); if (JSON.stringify(it) === was) throw asNo(asToast() || '沒有轉。'); asShow(it); return asSay1(it); }
      const n = { w: asR(i.width ?? it.w), h: asR(i.height ?? it.h) }; if (it.tile && (i.x != null || i.y != null)) throw asNo('磁磚貼在牆上，不能移。要換牆就刪掉再放一次。'); if (it.pipe && i.width != null) n.h = n.w;
      n.x = it.tile ? it.x > 0 ? env.RW - n.w : 0 : i.x != null ? asR(i.x) : it.ac === 'r' ? it.x + it.w - n.w : it.x; n.y = i.y != null ? asR(i.y) : it.ac ? it.y + it.h - n.h : it.y; const moved = ['x', 'y', 'w', 'h'].some(k => n[k] !== it[k]);
      if (moved) { if (it.fixed && !i.locked && i.locked !== false) throw asNo(`#${it.id} 鎖住了。使用者同意才用 locked:false 解開。`); if (!(n.w >= 1 && n.h >= 1)) throw asNo('寬、高至少 1。'); asBounds(n.x, n.y, n.w, n.h); if (isBoard(it) && (n.w !== it.w || n.h !== it.h)) Object.assign(n, Math.max(n.w, n.h) <= boardLimit(it) && Math.min(n.w, n.h) < Math.max(n.w, n.h) ? {} : asBoard(it.k, n.w, n.h));
        const b = tryEdit(it, () => Object.assign(it, n)); if (b) throw asNo(clashMsg(b)); }
      const more = { ...(it.ac && i.top_gap >= 0 ? { ct: asR(i.top_gap) } : {}), ...(it.ac && i.front_gap >= 0 ? { cf: asR(i.front_gap) } : {}), ...(it.pipe && i.run >= 0 ? { run: asR(i.run) } : {}), ...(i.locked != null ? { fixed: i.locked } : {}) }; if (Object.keys(more).some(k => it[k] !== more[k])) { pushUndo(); Object.assign(it, more); }
      if (JSON.stringify(it) === was) throw asNo('沒有改變，已經是這樣了。'); asShow(it); const ck = it.ac || it.pipe ? acCheck(it) : []; return asSay1(it) + (ck.length ? '。注意：' + ck.map(q => q.msg).join('') : ''); } },
  repeat_item: { d: '照現有的一件，往一個方向等距排下去，或把一段距離平分。距離都是同一側到同一側（中心到中心）。已經有東西的位置會跳過。', p: { '!id': asI('照哪一件'), '!direction': asE(['up', 'down', 'left', 'right'], '往哪邊'), spacing: asN('間隔'), count: asI('最多幾件，不給就排到底'), span: asN('平分：總距離'), parts: asI('平分：幾格') },
    say: i => i.parts ? `${fmt(i.span || 0)} 平分 ${i.parts} 格` : `每 ${fmt(i.spacing || 0)} 排一支`, run: async i => { asSec(); const it = asFind(i.id); if (it.rc) throw asNo('只能重複材料。'); const at = asRepeat(it, i.direction, i).map(p => p.map(asR)), ok = at.filter(p => !sectionPlacementError(p[0], p[1], it.w, it.h)), why = sectionCapacityError(ok.length);
      if (!ok.length) throw asNo('那個方向沒有放得下的位置。'); if (why) throw asNo(why); pushUndo(); const { id, ...copy } = JSON.parse(JSON.stringify(it)), made = ok.map(p => ({ ...copy, id: nextId++, x: p[0], y: p[1], fixed: false }));
      for (const m of made) { items.push(m); asShow(m); if (made.length <= 12) await asWait(160); } fitItems(true); return `多了 ${made.length} 件：${made.map(m => `#${m.id}(${m.x},${m.y})`).join('、')}${at.length > ok.length ? `；${at.length - ok.length} 個位置放不下或有東西，跳過了` : ''}`; } },
  delete_items: { d: '刪掉剖面上的東西或完成面線。只刪使用者要刪的，或你自己這次放錯的。', p: { ids: { type: 'array', items: { type: 'integer' }, description: '物件編號' }, line_ids: { type: 'array', items: { type: 'integer' }, description: '完成面線編號' } }, say: () => '刪掉',
    run: i => { asSec(); const a = (i.ids || []).map(asFind), L = (i.line_ids || []).map(id => { const l = lines.find(q => q.id === id); if (!l) throw asNo(`沒有完成面線 #${id}。`); return l; }); if (!a.length && !L.length) throw asNo('沒有說要刪哪幾件。'); const f = a.find(it => it.fixed); if (f) throw asNo(`#${f.id} 鎖住了，先問使用者。`);
      if (a[0]) asAt = ['sec', a[0].x + a[0].w / 2, a[0].y + a[0].h / 2]; pushUndo(); items = items.filter(it => !a.includes(it)); lines = lines.filter(l => !L.includes(l)); sel = null; selL = null; render(); toast(`刪掉 ${a.length + L.length} 件。`, true); return `刪掉 ${a.length + L.length} 件。`; } },
  finish_line: { d: '在剖面畫一條完成面線（折線）。只是標示完成後的面，不算材料。', p: { '!points': asP('[[離左牆, 離地],…]') }, say: () => '畫完成面線', run: i => { asSec(); const P = i.points.map(p => p.map(asR)); if (P.length < 2 || P.length > 100 || P.some(p => p.length !== 2 || p[0] < 0 || p[1] < 0 || p[0] > env.RW || p[1] > H)) throw asNo(`至少兩點，而且都要在房間裡（寬 ${env.RW}、高 ${H}）。`);
      if (P.some((p, k) => k && p[0] === P[k - 1][0] && p[1] === P[k - 1][1])) throw asNo('有兩個連在一起的點重複了。'); pushUndo(); const l = { id: nextId++, pts: P }; lines.push(l); sel = null; selL = l.id; render(); toast('完成面線畫好了。', true); asAt = ['sec', ...P[1]]; return `完成面線 #${l.id} 畫好了。`; } },
  set_depth: { d: '設深度（垂直畫面的方向），料單才算得出長度和面積。不給 id 是整張剖面的深度；給 id 是那一件：full 走滿、range 從 start 到 end、repeat 沿深度方向每 spacing 一支、每支長 size。', p: { id: asI('材料編號'), depth: asN('整張剖面看多深'), mode: asE(['full', 'range', 'repeat'], '那一件怎麼走'), start: asN('起'), end: asN('終'), spacing: asN('間隔'), size: asN('每支沿深度的長') },
    say: i => i.id ? `設 #${i.id} 的深度` : `剖面深 ${fmt(i.depth || 0)}`, run: i => { asSec(); if (i.id == null) { const c = slLinked(); if (c) { const r = proom(c.rid), q = r && scDepth(r, c, i.depth); if (!q || !(i.depth >= 10)) throw asNo('深度要 10 以上，而且不超過房間。'); scChange(c.id, p => scAssign(p, q)); render(); } else if (!sdSetDepth(i.depth) && sdDepth !== i.depth) throw asNo('深度要 10～2,000,000。'); return `剖面深 ${asR(sdContext().depth)}。`; }
      const it = asFind(i.id), v = !i.mode || i.mode === 'full' ? null : i.mode === 'range' ? { mode: 'range', start: i.start, end: i.end } : { mode: 'repeat', start: i.start, end: i.end, spacing: i.spacing, size: i.size }, why = it.rc ? '現場的東西不用設深度。' : sdValidate(v, sdContext()); if (why) throw asNo(why); sdSetItemDepth(it.id, v); asShow(it); const s = sdResolve(it, sdContext()); return s.error || `#${it.id}：長 ${s.length == null ? '未知（先設剖面深度）' : asR(s.length)}，${s.count} 支。`; } },
  elevation_lines: { d: '在立面圖畫骨架線（只能水平或垂直），App 會把角材套上去、算每支裁多長。x 往右、y 往上。replace 會先清掉整張。', p: { '!lines': asP('[[x1,y1,x2,y2],…]'), replace: asB('換掉整張') }, say: i => `畫 ${i.lines.length} 條骨架線`, run: async i => { asElev(); if (!i.lines.length || i.lines.length > 400 || !i.lines.every(elCoords)) throw asNo('一次 1～400 條，每條 [x1,y1,x2,y2]，在 ±100,000 內。');
      let segs = i.replace ? [] : el.segs, bad = []; const slow = i.lines.length <= 24; for (const [k, s] of i.lines.entries()) { const n = elAdd(segs, s); if (!n) { bad.push(k + 1); continue; } segs = n; if (slow) { elCommit('助手畫線', segs, segs.length - 1); asAt = ['elev', (s[0] + s[2]) / 2, (s[1] + s[3]) / 2]; await asWait(160); } }
      if (bad.length === i.lines.length) throw asNo('這些線都不是水平或垂直的，或沒有長度。'); if (!slow) elCommit('助手畫線', segs, -1); elFit(elBox(el.segs), el.cw, el.ch, true); elDraw(); return (bad.length ? `第 ${bad.join('、')} 條不是水平垂直，沒畫。` : '') + asElevSay(); } },
  elevation_edit: { d: '改立面圖的一條線（編號看 look）：刪除、改長度、平移，或照它等距排、平分。改完編號會變。', p: { '!line': asI('第幾條'), '!action': asE(['delete', 'length', 'move', 'repeat'], '做什麼'), value: asN('length：新長度；move：直線往右／橫線往上為正'), direction: asE(['plus', 'minus'], 'repeat 的方向：plus 往右或往上'), spacing: asN('repeat：間隔（中心到中心）'), span: asN('repeat：平分的總距離'), parts: asI('repeat：平分幾格') },
    say: i => ({ delete: '拿掉一支', length: `長度改 ${fmt(i.value || 0)}`, move: '移動一支', repeat: i.parts ? `平分 ${i.parts} 格` : `每 ${fmt(i.spacing || 0)} 排一支` })[i.action], run: i => { asElev(); const k = i.line - 1, s = el.segs[k]; if (!s) throw asNo(`只有 1～${el.segs.length} 條。`); const d = i.direction === 'minus' ? -1 : 1; asAt = ['elev', (s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
      if (i.action !== 'delete' && i.action !== 'repeat' && !Number.isFinite(i.value)) throw asNo('要給 value。'); const out = i.action === 'delete' ? el.segs.filter((_, j) => j !== k) : i.action === 'length' ? elLen(el.segs, k, i.value) : i.action === 'move' ? elMove(el.segs, k, i.value) : i.parts ? elDivide(el.segs, k, d, i.span, i.parts, el.o) : elArray(el.segs, k, d, i.spacing, el.o);
      if (typeof out === 'string') throw asNo(out); const segs = out.segs || out; if (out.segs && !out.n) throw asNo('那個方向沒有放得下的位置，或間隔太小。'); const why = elProblem(segs); if (why) throw asNo(why); elCommit('助手改線', segs, -1); return asElevSay(); } },
  elevation_settings: { d: '立面圖的算法：角材正面寬、一支多長、線代表角材的外緣／中心／內緣、轉角誰通長。', p: { width: asN('正面看到的寬 5～300，預設 27'), stock: asN('一支長 900～6000，預設 2400'), edge: asE(['outer', 'center', 'inner'], '最外圈的線是角材的哪裡'), joint: asE(['long', 'h', 'v'], '長的／橫的／直的通長') }, say: () => '設定立面的角材', run: i => { asElev(); const o = { ...el.o, ...(i.width != null ? { w: i.width } : {}), ...(i.stock != null ? { stock: i.stock } : {}), ...(i.edge ? { edge: i.edge } : {}), ...(i.joint ? { joint: i.joint } : {}) };
      if (!(o.w >= 5 && o.w <= 300 && o.stock >= 900 && o.stock <= 6000)) throw asNo('角材寬 5～300、一支長 900～6000。'); elCommit('助手改設定', el.segs, -1, '', o); return asElevSay(); } },
  ac_wrap: { d: '冷氣包樑：填尺寸，App 算出立柱、角材、封板的料單和施工做法。沒給的沿用上次的數字。to_elevation 會把正面骨架畫到立面圖。', p: { L: asN('這一段多長'), D: asN('完成面凸出牆'), Hd: asN('完成面底離天花'), rw: asN('冷氣框寬'), rh: asN('框高'), rl: asN('框左邊離左端'), rt: asN('框上緣離天花'), bw: asN('板寬 915 或 1220'), stock: asN('角材一支長'), to_elevation: asB('正面骨架畫到立面圖（換掉現有的）') },
    say: i => i.to_elevation ? '把包樑正面畫到立面圖' : '算冷氣包樑', run: i => { asClean(); const { to_elevation: up, ...v } = i, p = { ...awLoad() }; for (const k in v) { const f = AW_F[k]; if (!f || !(v[k] >= f[3] && v[k] <= f[4])) throw asNo(`${f ? f[0] : k} 要 ${f ? f[3] + '～' + f[4] : '有效的數字'}。`); p[k] = asR(v[k]); }
      const pl = awPlan(p); if (pl.err.length) throw asNo(pl.err.join('')); awSave(p); if (up) { asElev(); const q = elFromWrap(pl, p); elCommit('包樑正面', q.segs, -1, '', q.o); elFit(elBox(q.segs), el.cw, el.ch, true); elDraw(); return asElevSay(); } if (app.classList.contains('pg-elev')) elClose(); awOpen(); return awText(pl) + (pl.warn.length ? '\n注意：' + pl.warn.join('') : ''); } },
  template: { d: '在目前的剖面打開一個範本，會換掉裡面的材料。內建：牆上一支角材、有樑的房間、空的；也可以是使用者自己存的名稱。', p: { '!name': asS('範本名稱') }, say: i => `打開範本「${i.name}」`, run: i => { asSec(); const t = TPLS.find(q => q.name === i.name), all = mtRead(), own = all.ok ? all.store.entries : []; if (t) mtApplyBuiltin(t); else { const e = own.find(q => q.name === i.name); if (!e) throw asNo(`沒有這個範本。有：${[...TPLS, ...own].map(q => q.name).join('、')}。`); const a = mtApply(e); if (!a.ok) throw asNo(a.error || asToast()); } return asState('section'); } },
  bill: { read: 1, d: '算料單並打開給使用者看：section 目前剖面的角材長度和板材面積、elevation 立面骨架裁料、plan 房間坪數。', p: { '!of': asE(['section', 'elevation', 'plan'], '哪一張') }, say: () => '算料單', run: i => { if (i.of === 'plan') { asPlan(); if (!plan.rooms.length) throw asNo('平面圖還沒有房間。'); return ptextLines().join('\n'); }
      if (i.of === 'elevation') { asElev(); const t = elText(el.segs, el.o); if (!t) throw asNo('立面圖還沒有骨架。'); elBillOpen(); return t; } asSec(); const c = sdContext(); sdOpenBill(); return sdBillText(sdBill(items, c), sdTitle()) + (Number.isFinite(c.depth) ? '' : '\n還沒設定剖面深度，長度和面積算不出來。'); } },
  undo: { d: '復原目前這一頁的上一步。只用來退掉你自己剛才做錯的。', p: {}, say: () => '退一步', run: () => { asClean(); if (app.classList.contains('pg-elev')) { if (!el.U.length) throw asNo('沒有可以復原的。'); elHist(el.U, el.R, '已復原'); return '退了一步。'; } const n = page === 'plan' || slActiveId != null ? pU : undoStack; if (!n.length) throw asNo('沒有可以復原的。'); if (page === 'plan') pUndo(); else doUndo(); return '退了一步。'; } },
  clear: { d: '清空一張圖。只有使用者明確要求清空或整張重畫時才用。剖面的樑柱、磁磚、冷氣管線會留著。', p: { '!of': asE(['plan', 'section', 'elevation'], '哪一張') }, say: i => `清空${{ plan: '平面圖', section: '剖面', elevation: '立面圖' }[i.of]}`, run: i => { if (i.of === 'elevation') { asElev(); if (el.segs.length) elCommit('助手清空', [], -1); } else if (i.of === 'plan') { asPlan(); ppush(); plan.rooms = []; delete plan.notes; delete plan.outlineDraft; psel = null; pdraw = null; pdone('清空了。'); }
      else { asSec(); pushUndo(); items = items.filter(q => q.rc); lines = []; sel = selL = null; render(); toast('清空了。', true); } return '清空了，可以復原。'; } }
};
const AS_TOOLS = Object.entries(AS_CMD).map(([name, c]) => { const props = {}, required = []; for (const k in c.p) { const n = k.replace('!', ''); props[n] = c.p[k]; if (n !== k) required.push(n); }
  return { name, description: c.d, input_schema: { type: 'object', properties: props, required, additionalProperties: false } }; });
/* 執行前自己照格式驗一次：參數不對就不動圖 */
function asValid(s, v, at = '') { const nm = at || '參數', bad = t => `${nm} ${t}`;
  if (s.type === 'object') { if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('要是物件'); for (const k of s.required || []) if (v[k] == null) return `缺少 ${k}`;
    for (const k in v) { if (!Object.hasOwn(s.properties, k)) return `沒有 ${k} 這個參數`; const e = asValid(s.properties[k], v[k], k); if (e) return e; } return ''; }
  if (s.type === 'array') { if (!Array.isArray(v)) return bad('要是陣列'); for (const q of v) { const e = asValid(s.items, q, nm); if (e) return e; } return ''; }
  if (s.type === 'number' || s.type === 'integer') return !Number.isFinite(v) ? bad('要是數字') : s.type === 'integer' && !Number.isInteger(v) ? bad('要是整數') : '';
  if (typeof v !== s.type) return bad(s.type === 'boolean' ? '要是 true 或 false' : '要是文字'); return s.enum && !s.enum.includes(v) ? bad(`只能是 ${s.enum.join('、')}`) : ''; }
/* 跑一支工具，回傳 { ok, text, image? }。不往外丟錯：做不到也是要告訴 Claude 的結果 */
async function asRun(name, input) { const c = Object.hasOwn(AS_CMD, name) && AS_CMD[name], t = AS_TOOLS.find(q => q.name === name); asAt = null; if (!c) return { ok: false, text: '沒有這支工具。' };
  const why = asValid(t.input_schema, input); if (why) return { ok: false, text: `參數不對：${why}。` };
  try { const r = await c.run(input); return { ok: true, ...(typeof r === 'string' ? { text: r } : r) }; } catch (e) { return { ok: false, text: e.as ? e.message : `這一步出錯了：${e.message}。用 look 看目前的狀態再決定。` }; } }
/* ---------- 助手的工具結束 ---------- */

/* GZ-MOBILE:END assistant-commands */
