/* GZ-MOBILE:START material-depth — 材料深度計算、編輯與用料 */
/* ---------- 材料深度與用料：純計算 ---------- */
/* 單位全部是 mm；資料不在這裡修改。沒存 item.depth 就是走滿。
   引用剖面線的純幾何：scGeometry。各材料只看自己的第一面牆，不能穿過凹口。 */
const SD_EPS = 1e-6;
const sdKey = n => n == null ? '?' : String(Math.round(n * 1e6) / 1e6);
function sdDefaultSize(it) {
  /* 角材依放向取斷面高度；面材無論直、橫放，都以厚度起算。 */
  const n = it && (it.stud ? it.h : Math.min(it.w, it.h));
  return pnum(n) && n > 0 ? n : 1;
}
function sdContextInfo(context) { const c = context || {};
  if (c.cut) { if (!c.room || !c.room.closed || c.room.kind === 'wall' || c.cut.detached) return { known: false, depth: null, error:
    '平面房間待處理，請先回平面圖確認剖面線。' };
    const g = scGeometry(c.room, c.cut); if (!g || !(g.depth > 0)) return { known: false, depth: null, error: '這條剖面線沒有可用深度，請先回平面圖調整。' };
    return { known: true, depth: g.depth, geometry: g }; }
  return pnum(c.depth) && c.depth >= 10 && c.depth <= 2e6 ? { known: true, depth: c.depth } : { known: false, depth: null }; }
/* 在一個不跨房間角點的沿線區間內，第一個碰到的牆不會換邊；回傳該牆的兩端。 */
function sdFirstWall(r, g, u) { const ai = g.axis === 'v' ? 1 : 0, ni = 1 - ai, at = g.a[ni]; let first = null, distance = Infinity;
  for (let i = 0; i < r.pts.length; i++) { const a = r.pts[i], b = r.pts[(i + 1) % r.pts.length], du = b[ai] - a[ai];
    if (Math.abs(du) <= SD_EPS) continue; const t = (u - a[ai]) / du; if (t < -SD_EPS || t > 1 + SD_EPS) continue;
    const d = g.side * (a[ni] + (b[ni] - a[ni]) * t - at);
    if (d > SD_EPS && d < distance) { distance = d; first = [a, b]; } }
  return first; }
function sdProfile(r, cut, it, geometry) { const g = geometry || scGeometry(r, cut);
  const fail = error => ({ min: null, max: null, varies: false, error });
  if (!g) return fail('剖面線沒有可用的室內範圍。');
  if (!it || !pnum(it.x) || !pnum(it.w) || !(it.w > 0)) return fail('材料位置或剖面尺寸無法計算。');
  if (it.x < -SD_EPS || it.x + it.w > g.RW + SD_EPS) return fail('材料超出剖面寬度，請先調整位置或裁切。');
  const ai = g.axis === 'v' ? 1 : 0, ni = 1 - ai, direction = Math.sign(g.right[ai] - g.left[ai]),
    p = g.left[ai] + direction * Math.max(0, it.x), q = g.left[ai] + direction * Math.min(g.RW, it.x + it.w), lo = Math.min(p, q), hi =
      Math.max(p, q);
  const cuts = [lo, hi]; for (const a of r.pts) if (a[ai] > lo && a[ai] < hi) cuts.push(a[ai]);
  cuts.sort((a, b) => a - b); const points = cuts.filter((x, i) => !i || x - cuts[i - 1] > SD_EPS); let min = Infinity, max = -Infinity;
  const sample = (a, b) => { const wall = sdFirstWall(r, g, (a + b) / 2); if (!wall) return false;
    const [P, Q] = wall, du = Q[ai] - P[ai];
    for (const u of [a, b]) { const d = g.side * (P[ni] + (Q[ni] - P[ni]) * (u - P[ai]) / du - g.a[ni]), v = Math.max(0, Math.min(g.depth,
      d)); min = Math.min(min, v); max = Math.max(max, v); }
    return true; };
  /* 用單側極限求各區間端點，不把貼側牆的材料誤算成深度 0，也不漏掉細小凹口。 */
  if (points.length < 2) { if (!sample(lo, hi)) return fail('這個位置找不到前方的牆，請確認房間輪廓。'); }
  else for (let i = 1; i < points.length; i++) if (!sample(points[i - 1], points[i])) return fail('這個位置找不到前方的牆，請確認房間輪廓。');
  if (!pnum(min) || !pnum(max)) return fail('這個位置沒有可用深度。');
  return { min, max, varies: max - min > SD_EPS }; }
/* null / undefined / {mode:'full'} 表示走滿；UI 套用走滿時應刪掉欄位。
   自訂起訖只驗剖面深度，不偷偷裁短因為之後房間變小而越界的原設定。 */
function sdRepeatCount(value) { const q = (value.end - value.start - value.size) / value.spacing;
  if (!Number.isFinite(q)) return NaN;
  /* 只修正除法結果的浮點尾差；不能把固定 mm 寬限除以微小間距，憑空多算材料。 */
  const nearest = Math.round(q), tolerance = Math.min(1e-9, Number.EPSILON * 8 * Math.max(1, Math.abs(q)));
  return Math.max(0, (Math.abs(q - nearest) <= tolerance ? nearest : Math.floor(q)) + 1); }
function sdRangeError(value) { if (!value || typeof value !== 'object' || Array.isArray(value) || !['range', 'repeat'].includes(
  value.mode)) return '材料深度模式無法讀取，請重新設定。';
  if (!Number.isFinite(value.start) || value.start < 0 || value.start > 2e6) return '起點請輸入 0～2,000,000 mm 的數字。';
  if (!Number.isFinite(value.end) || value.end <= value.start || value.end > 2e6) return '終點必須大於起點，且不能超過 2,000,000 mm。';
  return ''; }
function sdRepeatError(value) {
  if (!Number.isFinite(value.spacing) || !(value.spacing > 0) || value.spacing > 2e6) return '間隔必須大於 0，且不能超過 2,000,000 mm。';
  if (!Number.isFinite(value.size) || !(value.size > 0) || value.size > 2e6) return '每支深度必須大於 0，且不能超過 2,000,000 mm。';
  return value.size > value.end - value.start ? '起訖範圍放不下一支材料，請加長範圍或縮小每支深度。' : ''; }
function sdValidate(value, context, info) { if (value == null || value && value.mode === 'full') return '';
  const why = sdRangeError(value); if (why) return why;
  const c = info || sdContextInfo(context); if (!c.known) return c.error || '請先設定剖面深度。';
  if (value.end > c.depth) return `終點超過剖面深度 ${Math.round(c.depth)} mm，請調整起訖。`;
  if (value.mode !== 'repeat') return '';
  return sdRepeatError(value) || (Number.isSafeInteger(sdRepeatCount(value)) ? '' : '間隔太小，支數超過可計算範圍。'); }
function sdResolve(it, context, c = sdContextInfo(context)) {
  const value = it && it.depth, mode = value == null || value && value.mode === 'full' ? 'full' : value.mode,
    base = { mode, start: 0, end: null, length: null, count: 1, known: c.known, varies: false, min: null, max: null };
  const fail = error => Object.assign({}, base, { error });
  if (!c.known) return c.error ? fail(c.error) : base;
  const why = sdValidate(value, context, c); if (why) return fail(why);
  if (mode === 'full') { const profile = context && context.cut ? sdProfile(context.room, context.cut, it, c.geometry) : {
    min: c.depth, max: c.depth, varies: false };
    if (profile.error) return fail(profile.error);
    return Object.assign(base, { end: profile.max, length: profile.max, min: profile.min, max: profile.max, varies: profile.varies }); }
  const start = value.start, end = value.end, length = mode === 'repeat' ? value.size : end - start,
    count = mode === 'repeat' ? sdRepeatCount(value) : 1;
  return Object.assign(base, { start, end, length, count, min: length, max: length }); }
/* groups：角材按材料＋排序後斷面（立放／平貼合併）；板材按材料＋厚度，尺寸不同的板片放在 variants。
   variants.length 是每件深度長度，width 是板片在剖面上的長邊（角材為 null）。
   未設定或錯誤的材料仍列 1 件，但不計入總長／面積；unknownCount / errorCount 可明示原因。 */
function sdBill(items, context) {
  /* 只在這次產生料單時共用剖面幾何。每件材料仍依各自的位置算可用深度。 */
  const info = sdContextInfo(context);
  const SD_MM_PER_M = 1000;
  const SD_MM2_PER_M2 = 1e6;
  const SD_CAI_SIDE_MM = 303;
  const groups = [], lookup = new Map(), totals = { count: 0, lengthM: 0, areaM2: 0, areaCai: 0 },
  warnings = []; let unknownCount = 0, errorCount = 0;
  for (const it of items || []) { if (!it || it.rc || it.k === 'rc') continue;
    const stud = !!it.stud, w = it.w, h = it.h, kind = stud && (it.k === 'studV' || it.k === 'studH') ? 'studV' : it.k, sectionWidth = stud ?
      Math.min(w, h) : null, sectionHeight = stud ? Math.max(w, h) : null, thickness = stud ? null : Math.min(w, h), width = stud ? null : Math.max(
      w, h), key = [kind, stud ? 'timber' : 'board', ...(stud ? [sdKey(sectionWidth), sdKey(sectionHeight)] : [sdKey(thickness)])].join('|');
    let group = lookup.get(key); if (!group) { group = { key, k: kind, stud, type: stud ? 'timber' : 'board', w: sectionWidth, h: sectionHeight, thickness, count: 0,
      variants: [], lengthM: 0, areaM2: 0, areaCai: 0, unknownCount: 0, errorCount: 0 }; lookup.set(key, group); groups.push(group); }
    const resolved = sdResolve(it, context, info); if (!pnum(w) || !pnum(h) || !(w > 0) || !(h > 0)) resolved.error = '材料剖面尺寸無法計算。';
    const spec = stud ? null : specOf(it), edge = stud ? null : edgeOf(it);
    const known = resolved.known && !resolved.error, count = known ? resolved.count : 1, variantKey = [spec, edge, sdKey(width), known ? sdKey(resolved.length) : resolved.error ?
      'error:' + resolved.error : 'unknown'].join('|');
    let variant = group.variants.find(q => q.key === variantKey); if (!variant) { variant = { key: variantKey, width, length: known ? resolved.length : null, count: 0,
      spec, edge, itemIds: [], varies: false, min: known ? resolved.min : null, max: known ? resolved.max : null, known, lengthM: 0, areaM2: 0, areaCai: 0 };
      if (resolved.error) variant.error = resolved.error; group.variants.push(variant); }
    variant.count += count; variant.itemIds.push(it.id); variant.varies = variant.varies || resolved.varies; if (known) { variant.min = Math.min(variant.min, resolved.min);
      variant.max = Math.max(variant.max, resolved.max); }
    group.count += count; totals.count += count;
    if (resolved.error) { group.errorCount++; errorCount++; warnings.push({ itemId: it.id, type: 'error', text: resolved.error }); }
    else if (!resolved.known) { group.unknownCount++; unknownCount++; }
    else { const lengthM = stud ? resolved.length * count / SD_MM_PER_M : 0, areaMM2 = stud ? 0 : width * resolved.length * count, areaM2 = areaMM2 / SD_MM2_PER_M2,
      areaCai = areaMM2 / (SD_CAI_SIDE_MM * SD_CAI_SIDE_MM);
      variant.lengthM += lengthM; variant.areaM2 += areaM2; variant.areaCai += areaCai; group.lengthM += lengthM; group.areaM2 += areaM2; group.areaCai += areaCai;
      totals.lengthM += lengthM; totals.areaM2 += areaM2; totals.areaCai += areaCai;
      if (resolved.varies) warnings.push({ itemId: it.id, type: 'varies', text: '材料橫跨不同深度，按最長處計算。' }); }
  }
  return { groups, totals, unknownCount, errorCount, warnings }; }
/* ---------- 材料深度與用料：純計算結束 ---------- */

/* ---------- 材料深度操作 ---------- */
function sdContext() { const c = slLinked(); return c ? { room: c.detached ? null : proom(c.rid), cut: c, depth: c.detached ? null :
  c.resolvedDepth } : { room: null, cut: null, depth: sdDepth }; }
function sdTitle() { const c = slLinked(); return c ? `${scName(c)} · ${c.roomName || '房間'}` : '未連平面的剖面'; }
function sdFixed(n) { return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 3 }) : '—'; }
function sdFocus(it) { if (!it) return; const m = Math.max(40, Math.min(180, Math.max(it.w, it.h) * .12));
  /* 同一抽屜重新排版（如轉手機）時直接定位，不從舊畫幅開始補間。 */
  const relayout = sheet.firstElementChild?._sdid === it.id;
  sheet.classList.add('sd-focus');
  if (sheet.firstElementChild) sheet.firstElementChild._sdid = it.id;
  const inset = sheetInset(sheet.offsetHeight + 20);
  inset.t = Math.min(76, Math.max(0, VH() - (inset.b || 0) - 24));
  fit({ x0: it.x - m, x1: it.x + it.w + m, y0: it.y - m, y1: it.y + it.h + m }, inset, !relayout, true); }
function sdSectionDepth(done) {
  const c = slLinked(), r = c && proom(c.rid), g = c && !c.detached && r && scGeometry(r, c);
  if (c && !g) return toast('先回平面圖完成來源房間，才能調整這張剖面的深度。');
  const old = c ? g.depth : sdDepth, max = c ? Math.round(g.maxDepth) : 2e6, initial = old == null ? '' : Math.min(max, Math.round(old));
  const finish = () => { if (done) done(); }, reset = () => { closeSheet(true);
    if (c) { scChange(c.id, q => q.depth != null && delete q.depth); render(); } else sdSetDepth(null);
    finish(); };
  keypad(c ? `${scName(c)} 看多深？` : '這張剖面看多深？', initial, [1000, 1800, 2400, 3600].filter(v => v <= max), value => {
    if (old != null && value === initial) return finish();
    if (c) { scChange(c.id, q => q.depth !== value && (q.depth = value, true)); render(); } else sdSetDepth(value);
    finish();
  }, finish, { cls: 'sc-kp', maxDigits: 7, top: `<div class="sc-kp-info"><span>${c ? `來自平面圖 ${scName(c)}` : '未連平面的剖面，共用這個深度'}<br>10～${fmt(
    max)} mm</span>${c || old != null ? `<button type="button" class="btn" data-sd-reset>${c ? '回到最遠的牆' : '改為未設定'}</button>` : ''}</div>`,
    check: value => !Number.isFinite(value) || value < 10 || value > max ? `請輸入 10～${fmt(max)} mm` : '',
    click: e => { if (!e.target.closest('[data-sd-reset]')) return false; reset(); return true; } });
}
function sdOpenItem(id) {
  let it = items.find(q => q.id === id); if (!it || it.rc) return;
  const back = Object.assign({}, view), w0 = W(); let draft = it.depth ? JSON.parse(JSON.stringify(it.depth)) : { mode: 'full' };
  const finish = () => { const now = items.find(q => q.id === id); if (W() === w0) go(back, true); else if (now) zoomTo(now, true); };
  const draw = () => {
    it = items.find(q => q.id === id); if (!it || it.rc) { closeSheet(true); return; }
    const context = sdContext(), probe = Object.assign({}, it); if (draft.mode === 'full') delete probe.depth; else probe.depth = draft;
    const result = sdResolve(probe, context), unit = it.stud ? '支' : '片', known = Number.isFinite(context.depth) && context.depth >= 10;
    const summary = result.error ? result.error : !result.known ? '未設定深度，暫時只計數量。' : draft.mode === 'repeat' ? `共 ${fmt(result.count)} ${
      unit} · 每${unit}深 ${fmt(result.length)} mm` : `從 ${fmt(result.start)} 到 ${fmt(result.end)} mm · 長 ${fmt(result.length)} mm`;
    const field = (key, text) => `<button class="btn dim" type="button" data-sdf="${key}"><small>${text}</small>${fmt(
      draft[key])}<small>mm</small></button>`;
    openSheet('材料深度', `<div class="sd-inputs"><div class="sd-item-name">${esc(label(it))}
      <button type="button" class="btn sd-source" data-sd-source>${known ? `剖面深 ${fmt(context.depth)} mm · 修改` : '先設定這張剖面的深度'}</button></div>
      <div class="sd-modes">${[['full','走滿'],['range','自訂起訖'],['repeat',
      '每隔 N 一' + unit]].map(([key,text]) => `<button type="button" class="btn${draft.mode === key ? ' pri' : ''}" data-sdmode="${
      key}" aria-pressed="${draft.mode === key}">${text}</button>`).join('')}</div>
      <p class="sd-help">${draft.mode === 'full' ? context.cut ? '從剖面線到前方第一面牆，不超過剖面深度。' : '從 0 到這張剖面的深度。' : draft.mode === 'range' ?
        '從剖面線算起，輸入開始與結束的位置。' : `間距從起點量到下一個起點，只計完整${unit}數。`}</p>
      ${draft.mode === 'full' ? '' : `<div class="sd-fields">${field('start','從多少開始')}${field('end','到多少結束')}${draft.mode === 'repeat' ?
        field('spacing','每隔多少一' + unit) + field('size','每' + unit + '深度尺寸') : ''}</div>`}
      </div><div class="sd-summary${result.error ? ' sd-error' : ''}" role="status">${esc(summary)}${result.varies ? `<small>各處深 ${fmt(
        result.min)}～${fmt(result.max)} mm，取最長並在用料清單註明。</small>` : ''}</div>
      <div class="row2"><button type="button" class="btn" data-x>取消</button><button type="button" class="btn pri" data-sd-apply>套用</button></div>`, finish);
    sheet.classList.add('sd-item'); sdFocus(it);
    sheet.onclick = e => {
      const modeButton = e.target.closest('[data-sdmode]'), fieldButton = e.target.closest('[data-sdf]');
      if (modeButton) { const mode = modeButton.dataset.sdmode, current = sdContext(), end = Number.isFinite(current.depth) ? current.depth : 1000;
        draft = mode === 'full' ? { mode: 'full' } : Object.assign({ start: 0, end }, draft.mode === 'full' ? {} : draft, { mode });
        if (mode === 'repeat') {
          if (!Number.isFinite(draft.size)) draft.size = Math.min(sdDefaultSize(it), Math.max(1, draft.end - draft.start));
          if (!Number.isFinite(draft.spacing)) draft.spacing = Math.max(400, draft.size);
        }
        else { delete draft.spacing; delete draft.size; } draw(); return; }
      if (fieldButton) { const key = fieldButton.dataset.sdf, titles = { start: '從剖面線算起，從多少開始？', end: '從剖面線算起，到多少結束？', spacing:
        `沿深度每隔多少一${unit}？`, size: `每${unit}沿深度方向的尺寸？` };
        keypad(titles[key], draft[key], key === 'size' ? [sdDefaultSize(it), 27, 33, 60] : key === 'spacing' ? [300, 400, 450, 600] : [0,
          300, 1000, 2400], value => { draft[key] = value; draw(); }, draw,
          { cls: 'sc-kp', maxDigits: 7, check: value => !Number.isFinite(value) || value < (key === 'start' ? 0 : 1) || value > 2e6 ?
            `請輸入 ${key === 'start' ? 0 : 1}～2,000,000 mm` : '' }); sdFocus(it); return; }
      if (e.target.closest('[data-sd-source]')) { sdSectionDepth(draw); sdFocus(it); return; }
      if (e.target.closest('[data-sd-apply]')) { const now = items.find(q => q.id === id); if (!now || now.rc) return closeSheet(true);
        const value = draft.mode === 'full' ? null : draft, why = value ? sdValidate(value, sdContext()) : '';
        if (why) return toast(why); closeSheet(true); const changed = sdSetItemDepth(id, value); finish(); if (changed) toast('材料深度改好了。', true); }
    };
  }; draw();
}
function sdMarker(it) { if (it.rc || !it.depth || it.depth.mode === 'full') return '';
  const x = sx(it.x + it.w / 2), y = sy(it.y + it.h / 2); if (x < 8 || x > W() - 8 || y < 8 || y > VH() - 8) return '';
  return `<g class="sd-marker" data-depth-item="${it.id}" pointer-events="none"><title>${it.depth.mode === 'repeat' ? '每隔 N 一支' :
    '自訂深度'}</title><circle cx="${x}" cy="${y}" r="8" fill="#fff" stroke="#7654a3" stroke-width="1.5"/><text x="${x}" y="${y +
    3.5}" text-anchor="middle" fill="#62408e">深</text></g>`;
}
function sdGroupTitle(group) { return group.stud ? `角材 · 斷面 ${fmt(group.w)} × ${fmt(group.h)} mm` : `${matOf(group.k).name} · 厚 ${fmt(
  group.thickness)} mm`; }
function sdVariantText(v, group) {
  const count = group.stud ? `${fmt(v.count)} 支` : `設計面 ${fmt(v.count)} 面`;
  if (v.error) return `${count} · 請調整深度：${v.error}`;
  if (!v.known) return `${count} · 未設定深度`;
  return group.stud ? `${count} · 每支長 ${fmt(v.length)} mm · 總長 ${sdFixed(v.lengthM)} m` : `${count} · 每面 ${fmt(
    v.width)} × ${fmt(v.length)} mm · ${sdFixed(v.areaM2)} m²（${sdFixed(v.areaCai)} 才）`;
}
function sdStockNote(v) {
  const stock = SPECS[v.spec], across = stock[v.edge], depth = v.edge === 'long' ? stock.short : stock.long;
  const note = `原板 ${stock.name} · 剖面 ${fmt(across)} × 深 ${fmt(depth)} mm`;
  return v.width > across || v.length > depth ? note + '，超出單片尺寸，需拼板。' : note;
}
const sdAreaNote = '板材按設計面積計算，未含損耗，面數不代表採購片數。';
function sdBillText(bill, title) { const out = [`構作用料清單｜${title}`, '尺寸：mm；1 才＝30.3 × 30.3 cm'];
  for (const group of bill.groups) { out.push('', sdGroupTitle(group)); for (const v of group.variants) {
    out.push(sdVariantText(v, group)); if (!group.stud) out.push(sdStockNote(v));
    if (v.varies) out.push(`各處深 ${fmt(v.min)}～${fmt(v.max)} mm，取最長。`); } }
  if (bill.groups.some(g => !g.stud)) out.push(sdAreaNote);
  out.push('', `角材總長：${sdFixed(bill.totals.lengthM)} m`, `板材總面積：${sdFixed(bill.totals.areaM2)} m²（${sdFixed(bill.totals.areaCai)} 才）`);
  if (bill.unknownCount) out.push(`${bill.unknownCount} 件未設定深度，未計入總長／面積。`);
  if (bill.errorCount) out.push(`${bill.errorCount} 件深度待調整，未計入總長／面積。`);
  return out.join('\n'); }
function sdShareBill() { const context = sdContext(), t = sdBillText(sdBill(items, context), sdTitle() + (Number.isFinite(context.depth) ?
  ` · 深 ${fmt(context.depth)}` : ' · 未設定深度'));
  try { if (navigator.share) { navigator.share({ text: t }).then(() => toast('傳出去了。'), e => {
    if (!e || e.name !== 'AbortError') pcopyText(t, '用料清單'); }); return; } } catch (e) {}
  pcopyText(t, '用料清單'); }
function sdOpenBill() {
  const context = sdContext(), bill = sdBill(items, context), known = Number.isFinite(context.depth), title = sdTitle();
  openSheet('用料清單', `<div class="sd-bill-head"><strong>${esc(title)}</strong><span>${known ? `剖面深 ${fmt(context.depth)} mm` :
    '未設定深度'}</span></div><button type="button" class="btn wide" data-sd-source>${known ? '修改剖面深度' : '設定深度，計算長度與面積'}</button>
    ${bill.groups.length ? bill.groups.map(group => `<section class="sd-group"><h3>${esc(sdGroupTitle(group))}</h3>${group.variants.map(
      v => `<p${v.error ? ' class="sd-error"' : ''}>${esc(sdVariantText(v, group))}${group.stud ? '' : `<small>${esc(sdStockNote(v))}</small>`}${v.varies ? `<small>各處深 ${fmt(v.min)}～${fmt(
      v.max)} mm，取最長。</small>` : ''}</p>`).join('')}</section>`).join('') : '<p class="sd-help">還沒有材料。RC、牆與樑柱不列入用料。</p>'}
    <div class="sd-summary"><b>角材總長 ${sdFixed(bill.totals.lengthM)} m</b><b>板材 ${sdFixed(bill.totals.areaM2)} m² · ${sdFixed(
      bill.totals.areaCai)} 才</b><small>1 才＝30.3 × 30.3 cm${bill.groups.some(g => !g.stud) ? `<br>${sdAreaNote}` : ''}${bill.unknownCount ? `<br>${bill.unknownCount} 件未設定深度，未計入總長／面積。` : ''}${
      bill.errorCount ? `<br>${bill.errorCount} 件深度待調整，未計入總長／面積。` : ''}</small></div>
    <button type="button" class="btn pri wide" data-sd-share${bill.groups.length ? '' : ' disabled'}>傳出去（文字）</button>`);
  sheet.classList.add('sd-bill'); sheet.onclick = e => { if (e.target.closest('[data-sd-source]')) sdSectionDepth(sdOpenBill);
    else if (e.target.closest('[data-sd-share]')) sdShareBill(); };
}
/* ---------- 材料深度操作結束 ---------- */

/* GZ-MOBILE:END material-depth */
