
/* ── 107. 畫骨架：線可以複製、移動、等距排列；拖曳搬線、框選、Ctrl 切換複製 ── */
/*PURE*/
const skR3 = (n) => Math.round(n * 1000) / 1000;
const skMoveSeg = (s, d) => ({ a: [skR3(s.a[0] + d[0]), skR3(s.a[1] + d[1])], b: [skR3(s.b[0] + d[0]), skR3(s.b[1] + d[1])] });
const skSame = (s, t) => { const n = (p, q) => Math.abs(p[0] - q[0]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5; return (n(s.a, t.a) && n(s.b, t.b)) || (n(s.a, t.b) && n(s.b, t.a)); };
/* 往某個方向最遠可以排到哪裡：同方向的線優先，沒有就到牆的內側 */
function skReach(segs, sel, dir, rects) {
  const a = dir[0] ? 0 : 1, k = 1 - a, s = dir[a], S = [...sel].map(i => segs[i]), P = S.flatMap(x => [x.a, x.b]), from = s > 0 ? Math.max(...P.map(p => p[a])) : Math.min(...P.map(p => p[a])), lo = Math.min(...P.map(p => p[k])), hi = Math.max(...P.map(p => p[k]));
  /* 先找和選到的線連在一起的那個框；同一個框裡取最遠的對邊，不同框的取最近的，而且都不越過牆 */
  const on = (p, x) => { const vx = x.b[0] - x.a[0], vy = x.b[1] - x.a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((p[0] - x.a[0]) * vx + (p[1] - x.a[1]) * vy) / L2)); return Math.hypot(x.a[0] + vx * t - p[0], x.a[1] + vy * t - p[1]) < 1; }, meet = (x, y) => on(x.a, y) || on(x.b, y) || on(y.a, x) || on(y.b, x), grp = new Set(sel); for (let go = true; go;) { go = false; segs.forEach((x, i) => { if (!grp.has(i) && [...grp].some(j => meet(x, segs[j]))) { grp.add(i); go = true; } }); }
  let line = null, wall = null, near = null; segs.forEach((x, i) => { if (sel.has(i) || Math.abs(x.a[a] - x.b[a]) > 0.5 || Math.abs(x.a[k] - x.b[k]) < 1) return; const l = Math.min(x.a[k], x.b[k]), h = Math.max(x.a[k], x.b[k]); if (h <= lo + 1 || l >= hi - 1) return; const d = (x.a[a] - from) * s; if (d <= 1) return; if (grp.has(i)) { if (line === null || d > line) line = d; } else if (near === null || d < near) near = d; });
  rects.filter(r => !r.face).forEach(r => { const l = k ? r.y0 : r.x0, h = k ? r.y1 : r.x1; if (h <= lo + 1 || l >= hi - 1) return; const d = ((s > 0 ? (a ? r.y0 : r.x0) : (a ? r.y1 : r.x1)) - from) * s; if (d > 1 && (wall === null || d < wall)) wall = d; });
  const lim = wall === null ? Infinity : wall + 60; if (line === null || line > lim) line = near !== null && near <= lim ? near : null; return line !== null ? { d: line, line: true } : wall !== null ? { d: wall, line: false } : null;
}
/* 排列的位移清單 */
function skArrSteps(ar, reach) {
  if (ar.mode === 'fix') { const n = Math.max(0, Math.min(200, Math.round(ar.n))); return ar.gap >= 1 ? Array.from({ length: n }, (_, i) => (i + 1) * ar.gap) : []; }
  const D = ar.D, n = D > 0 && ar.max >= 1 ? Math.min(200, Math.ceil(D / ar.max - 1e-6)) : 0; if (n < 1) return []; const c0 = ar.c0 || 0, c1 = reach?.line && Math.abs(reach.d - D) < 1 ? ar.c1 || 0 : 0, S = D + c1 - c0, m = S > 0 ? Math.min(200, Math.ceil(S / ar.max - 1e-6)) : n; if (S > 0 && (c0 || c1)) { const o = Array.from({ length: m }, (_, i) => skR3(c0 + (i + 1) * S / m)); if (c1) o.pop(); else if (m) o[m - 1] = D; return o; } const out = Array.from({ length: n }, (_, i) => skR3((i + 1) * D / n)); if (reach?.line && Math.abs(reach.d - D) < 1) out.pop(); return out;
}
/*END*/
const SK_DIRS = { r: [1, 0], l: [-1, 0], u: [0, 1], d: [0, -1] };
function skStop() { if (!sk) return; sk.mv = sk.ar = sk.pd = sk.dg = null; skWin.querySelector('#sk-ar')?.remove(); }
function skPicked() { return [...sk.sel].filter(i => sk.segs[i]); }
/* 沒有選線就用剛畫好的那條（或那個矩形） */
function skReady(kind) {
  if (!skPicked().length && sk.undo.length) { let n = 0; try { n = sk.segs.length - JSON.parse(sk.undo[sk.undo.length - 1]).length; } catch {} if (n > 0 && sk.tool !== 'select') { const s = new Set(Array.from({ length: n }, (_, i) => sk.segs.length - 1 - i)); skTool('select'); sk.sel = s; } }
  if (sk.tool !== 'select') { const s = new Set(sk.sel); skTool('select'); sk.sel = s; } skStop(); if (skPicked().length) return true; sk.pd = kind; skDraw(); return false;
}
function skAct(k) { if (k === 'array') { if (skReady(k)) skArOpen(); return; } if (!skReady(k)) return; sk.mv = { copy: k === 'copy', base: null, d: null }; skDraw(); }
function skPut(list, label) { const add = []; list.forEach(s => { if (!sk.segs.some(t => skSame(s, t)) && !add.some(t => skSame(s, t))) add.push(s); }); if (!add.length) { showToast('那個位置已經有線了', 'warning'); return 0; } skPush(); sk.segs.push(...add); skSide(); if (label) showToast(`${label} ${add.length} 條`); return add.length; }
function skMvDone(d) {
  const mv = sk.mv; if (!mv || !d || Math.hypot(...d) < 1) return; const src = skPicked();
  if (mv.copy) { const n = skPut(src.map(i => skMoveSeg(sk.segs[i], d))); if (n) mv.last = { d: [...d], n: 1, lv: sk.undo.length }; if (mv.drag) sk.mv = null; }
  else { skPush(); src.forEach(i => { sk.segs[i] = skMoveSeg(sk.segs[i], d); }); sk.mv = null; skSide(); } skDraw();
}
/* 放好一條之後打 x5：同間距共排 5 條；/5：中間等分成 5 段 */
function skMvTyped() {
  const mv = sk.mv, t = sk.typed; sk.typed = ''; let m; if (mv.last && mv.last.lv === sk.undo.length && (m = /^[xX*](\d{1,3})$/.exec(t) || /^(\d{1,3})[xX*]$/.exec(t) || /^\/(\d{1,3})$/.exec(t))) { const div = t[0] === '/', n = Math.max(1, Math.min(200, +m[1])), d = mv.last.d, sel = new Set(sk.sel); sk.segs = JSON.parse(sk.undo.pop()); sk.sel = sel; const src = skPicked(); const L = []; for (let i = 1; i <= n; i++) src.forEach(j => L.push(skMoveSeg(sk.segs[j], d.map(v => v * (div ? i / n : i))))); skPut(L, '已複製'); sk.mv = null; return skDraw(); }
  const L = Number(t); if (!(L >= 1)) return skDraw(); const d = mv.d && Math.hypot(...mv.d) > 0.5 ? mv.d : [1, 0], n = Math.hypot(...d); if (!mv.base) mv.base = [0, 0]; skMvDone([d[0] / n * L, d[1] / n * L]);
}
/* 剛放好的那一組：改距離、改成連排幾條 */
function skMvRedo(dist, n) {
  const mv = sk.mv, l = mv?.last; if (!l || l.lv !== sk.undo.length) return; const L0 = Math.hypot(...l.d) || 1, d = l.d.map(v => skR3(v / L0 * Math.max(1, dist))); n = Math.max(1, Math.min(200, Math.round(n))); const sel = new Set(sk.sel); sk.segs = JSON.parse(sk.undo.pop()); sk.sel = sel; const src = skPicked(), L = [];
  for (let i = 1; i <= n; i++) src.forEach(j => L.push(skMoveSeg(sk.segs[j], d.map(v => v * i)))); const ok = skPut(L); mv.last = ok ? { d, n, lv: sk.undo.length } : null; skSide(); skDraw();
}
function skHit(mx, my, r) { let hit = -1, bd = r; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((mx - a[0]) * vx + (my - a[1]) * vy) / L2)), d = Math.hypot(a[0] + vx * t - mx, a[1] + vy * t - my); if (d < bd) { bd = d; hit = i; } }); return hit; }
function skMvSnap(mx, my, e) { const mv = sk.mv; sk._skip = !mv.copy && !!mv.base; const s = skSnap(mx, my, mv.base, e); sk._skip = false; if (!mv.base || s.kind === '端點' || s.kind === '線上') return s;
  const w = skWp(mx, my), g = e?.altKey ? 1 : 10, st = (k) => skR3(mv.base[k] + Math.round((w[k] - mv.base[k]) / g) * g); if (!s.gx && s.lock !== 'v') s.p[0] = st(0); if (!s.gy && s.lock !== 'h') s.p[1] = st(1); return s; }
/* 選取工具的滑鼠操作：點選、Shift 加選、按住線拖曳＝移動（Ctrl＝複製）、空白處拖曳＝框選 */
function skSelDown(e, mx, my) {
  if (sk.ar) { const h = skHit(mx, my, 8); if (h < 0) return; if (e.shiftKey) { if (sk.sel.has(h)) sk.sel.delete(h); else sk.sel.add(h); } else sk.sel = new Set([h]); return skPicked().length ? skArOpen() : (skStop(), skDraw()); }
  if (sk.mv && !sk.mv.drag) { const s = skMvSnap(mx, my, e); if (!sk.mv.base) { sk.mv.base = [...s.p]; sk.mv.d = [0, 0]; return skDraw(); } return skMvDone([s.p[0] - sk.mv.base[0], s.p[1] - sk.mv.base[1]]); }
  const h = skHit(mx, my, 8);
  if (sk.pd) { if (h < 0) return showToast('請點在一條線上', 'warning'); const k = sk.pd; sk.sel = new Set([h]); sk.pd = null; if (k === 'array') return skArOpen(); sk.mv = { copy: k === 'copy', base: [...skSnap(mx, my, null, e).p], d: [0, 0] }; return skDraw(); }
  try { skCv().setPointerCapture(e.pointerId); } catch {}
  if (h < 0) { if (!e.shiftKey) sk.sel.clear(); sk.dg = { box: [mx, my, mx, my], add: e.shiftKey }; return skDraw(); }
  if (e.shiftKey) { if (sk.sel.has(h)) sk.sel.delete(h); else sk.sel.add(h); return skDraw(); } if (!sk.sel.has(h)) sk.sel = new Set([h]); else if (sk.sel.size > 1) sk.dg0 = h; sk.dg = { x: mx, y: my, base: [...skSnap(mx, my, null, e).p], copy: e.ctrlKey }; skDraw();
}
function skSelMove(e) {
  const [mx, my] = skPoint(e), g = sk.dg; if (g && !e.buttons) { sk.dg = null; if (sk.mv?.drag) sk.mv = null; return skDraw(); }
  if (g?.box) { g.box[2] = mx; g.box[3] = my; return skDraw(); } if (g && !sk.mv && Math.hypot(mx - g.x, my - g.y) > 5) sk.mv = { copy: g.copy, base: g.base, d: [0, 0], drag: true };
  const mv = sk.mv; if (!mv) { const c = skCv(); if (c) c.style.cursor = skHit(mx, my, 8) >= 0 ? 'var(--cur-move, move)' : 'var(--cur-arrow)'; return; } sk.snap = skMvSnap(mx, my, e); if (mv.base) mv.d = [sk.snap.p[0] - mv.base[0], sk.snap.p[1] - mv.base[1]]; skDraw();
}
function skSelUp() {
  const g = sk.dg; if (!g) return; sk.dg = null; if (sk.mv?.drag) { const d = sk.mv.d; if (d && Math.hypot(...d) >= 1) skMvDone(d); sk.mv = null; return skDraw(); }
  if (g.box) { const [x0, y0, x1, y1] = g.box; if (Math.hypot(x1 - x0, y1 - y0) > 5) { const L = Math.min(x0, x1), R = Math.max(x0, x1), T = Math.min(y0, y1), B = Math.max(y0, y1), cross = x1 < x0, inn = (p) => p[0] >= L && p[0] <= R && p[1] >= T && p[1] <= B; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b); let ok = inn(a) && inn(b); if (!ok && cross) for (let k = 0; k <= 40 && !ok; k++) ok = inn([a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40]); if (ok) sk.sel.add(i); }); } }
  skDraw();
}
/* 等距排列的小面板 */
/* 外圈的料往內或往外長時，料的中心不在線上；等分要用中心去算 */
function skArOff(R, dir) {
  const v = SK_DIRS[dir], a = v[0] ? 0 : 1, s = v[a], hw = skDims().W / 2, e = sk.opts.edge === 'outer' ? -1 : sk.opts.edge === 'inner' ? 1 : 0, P = sk.segs.flatMap(x => [x.a, x.b]).map(p => p[a]), lo = Math.min(...P), hi = Math.max(...P), off = (p) => !e || hi - lo < 1 ? 0 : Math.abs(p - hi) < 0.5 ? hw * e : Math.abs(p - lo) < 0.5 ? -hw * e : 0;
  const S = skPicked().map(i => sk.segs[i]).filter(x => Math.abs(x.a[a] - x.b[a]) < 0.5); if (!S.length) return { c0: 0, c1: 0 }; const from = s > 0 ? Math.max(...S.map(x => x.a[a])) : Math.min(...S.map(x => x.a[a])), r = R[dir]; return { c0: off(from) * s, c1: r?.line ? off(from + s * r.d) * s : 0 };
}
function skArOpen() {
  const src = skPicked(); if (!src.length) return; const keep = sk.arKeep || {}, R = {}; Object.entries(SK_DIRS).forEach(([k, v]) => { R[k] = skReach(sk.segs, sk.sel, v, skSite()); }); const S = src.map(i => sk.segs[i]), hz = S.filter(s => Math.abs(s.a[1] - s.b[1]) < 0.5).length * 2 > S.length, two = hz ? ['u', 'd'] : ['r', 'l'], best = [...two].sort((p, q) => (R[q]?.d || 0) - (R[p]?.d || 0))[0];
  sk.mv = null; sk.ar = { dir: best, mode: keep.mode || (R[best] ? 'fit' : 'fix'), gap: keep.gap || 455, n: keep.n || 3, max: keep.max || 455, D: Math.round((R[best]?.d || 1820) * 10) / 10, R, ...skArOff(R, best) }; skArDraw(); skDraw();
}
function skArDraw() {
  let el = skWin.querySelector('#sk-ar'); if (!el) { el = document.createElement('div'); el.id = 'sk-ar'; skWin.querySelector('.sk-cv-wrap').appendChild(el); } const a = sk.ar, r = a.R[a.dir], num = (k, t, v) => `<label>${t}<input type="text" inputmode="decimal" data-skar="${k}" value="${v}"><em>${k === 'n' ? '條' : 'mm'}</em></label>`;
  el.innerHTML = `<div class="ar-h"><b>等距排列 ${skPicked().length} 條線</b><button type="button" data-skq="x" aria-label="取消">✕</button></div><div class="ar-d"><span>往</span>${[['l', '← 左'], ['r', '右 →'], ['u', '↑ 上'], ['d', '↓ 下']].map(([k, n]) => `<button type="button" data-skq="d${k}" class="${a.dir === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="ar-d"><button type="button" data-skq="mfit" class="${a.mode === 'fit' ? 'on' : ''}">平均排滿</button><button type="button" data-skq="mfix" class="${a.mode === 'fix' ? 'on' : ''}">固定間距</button></div>${a.mode === 'fit' ? num('D', r ? (r.line ? '到對面那條線' : '到牆面') : '排到多遠', a.D) + num('max', '間距不超過', a.max) : num('gap', '間距（中心到中心）', a.gap) + num('n', '再加', a.n)}<div class="ar-s" id="sk-ar-s"></div><div class="ar-b">${a.mode === 'fix' && r ? '<button type="button" data-skq="full">排到底</button>' : ''}<button type="button" class="pri" data-skq="ok">加上去</button></div>`; skArSum();
}
function skArSum() { const s = skWin.querySelector('#sk-ar-s'); if (!s) return; const st = skArrSteps(sk.ar, sk.ar.R[sk.ar.dir]), n = skPicked().length; s.textContent = st.length ? `加 ${st.length * n} 條，料中心間距 ${Math.round((st.length > 1 ? st[1] - st[0] : st[0] - (sk.ar.mode === 'fit' ? sk.ar.c0 || 0 : 0)) * 10) / 10} mm` : '照這個數字不需要再加線'; }
function skArList() { const a = sk.ar, v = SK_DIRS[a.dir], src = skPicked().map(i => sk.segs[i]); return skArrSteps(a, a.R[a.dir]).flatMap(t => src.map(s => skMoveSeg(s, [v[0] * t, v[1] * t]))); }
function skArOk() { const L = skArList(); if (!L.length) return showToast('照這個數字不需要再加線', 'warning'); const a = sk.ar; if (!skPut(L, '已排列，加了')) return; sk.arKeep = { mode: a.mode, gap: a.gap, n: a.n, max: a.max }; skStop(); skDraw(); }
skWin.addEventListener('input', (e) => { const k = e.target.dataset?.skar; if (!k || !sk?.ar) return; const v = Number(e.target.value.trim()); if (isFinite(v)) { sk.ar[k] = Math.max(0, v); skArSum(); skDraw(); } });
skWin.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-skar]')) e.target.select(); });
skWin.addEventListener('click', (e) => { const b = e.target.closest('[data-skq]'); if (!b || !sk?.ar) return; const k = b.dataset.skq, a = sk.ar; if (k === 'x') { skStop(); return skDraw(); } if (k === 'ok') return skArOk(); if (k === 'full') a.n = Math.max(1, Math.floor((a.R[a.dir].d - 1) / Math.max(1, a.gap))); else if (k[0] === 'd') { a.dir = k[1]; const r = a.R[a.dir]; if (r) a.D = Math.round(r.d * 10) / 10; Object.assign(a, skArOff(a.R, a.dir)); } else a.mode = k.slice(1); skArDraw(); skDraw(); });
/* 預覽 */
function skGhostDraw(g, stat) {
  const L = sk.ar ? skArList() : sk.mv?.d && Math.hypot(...sk.mv.d) >= 1 ? skPicked().map(i => skMoveSeg(sk.segs[i], sk.mv.d)) : []; if (L.length) { g.save(); g.strokeStyle = '#2563eb'; g.lineWidth = 2; g.setLineDash([7, 5]); L.forEach(s => { const a = skS(s.a), b = skS(s.b); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }); g.restore(); }
  const mv = sk.mv; if (mv) { if (sk.snap) { const p = skS(sk.snap.p); if (mv.base) { const a = skS(mv.base); g.save(); g.setLineDash([3, 4]); g.strokeStyle = '#16a34a'; g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.lineTo(...p); g.stroke(); g.restore(); } g.fillStyle = '#16a34a'; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); } stat = !mv.base ? `${mv.copy ? '複製' : '移動'}：點一下當作抓的位置` : `${mv.copy ? '複製' : '移動'} ${Math.round(Math.hypot(...(mv.d || [0, 0])))} mm`; }
  if (sk.dg?.box) { const b = sk.dg.box; g.save(); g.setLineDash(b[2] < b[0] ? [5, 4] : []); g.strokeStyle = '#2563eb'; g.fillStyle = 'rgba(37,99,235,.08)'; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.restore(); } return stat;
}
function skHintSel() {
  const mv = sk.mv; if (sk.pd) return `點要${{ copy: '複製', move: '移動', array: '排列' }[sk.pd]}的線`; if (sk.ar) return '藍色虛線是排列後的樣子。Enter 加上去 · Esc 取消'; if (mv) return mv.last && mv.copy ? '再點一下繼續放 · 打 x5 排成 5 條等距 · /5 平均分 5 段 · Esc 結束' : `${mv.base ? '點一下放下，或打距離按 Enter' : '點一個位置當抓點'} · Ctrl 切換複製／移動 · Esc 取消`;
  return sk.sel.size ? `已選 ${sk.sel.size} 條：按住拖曳移動（Ctrl 複製） · C 複製 · A 等距排列 · Delete 刪除` : '點線選取（Shift 多選），空白處拖曳可以框選';
}
function skKey(e, inField) {
  const k = e.key.toLowerCase(), stop = () => { e.preventDefault(); return true; }; const tg = e.target; if (e.key === 'Enter' && tg.matches?.('[data-skv],[data-skm]')) { stop(); tg.blur(); return true; } const other = inField && tg.type !== 'radio' && !tg.dataset?.skar; if (sk.ar && e.key === 'Enter' && !other) { stop(); skArOk(); return true; } if (sk.ar && e.key === 'Escape' && !other) { stop(); skStop(); skDraw(); return true; } if (inField && e.target.type !== 'radio') return false;
  if (e.key === 'Control' && sk.mv && !e.repeat) { sk.mv.copy = !sk.mv.copy; skDraw(); return true; }
  if ((e.ctrlKey || e.metaKey) && k === 'a') { stop(); skStop(); if (sk.tool !== 'select') skTool('select'); sk.sel = new Set(sk.segs.map((_, i) => i)); skDraw(); return true; }
  if ((e.ctrlKey || e.metaKey) && (k === 'c' || k === 'v' || k === 'd')) { stop(); skAct('copy'); return true; } if (e.ctrlKey || e.metaKey) return false;
  if (sk.mv) { if (/^[0-9.xX*\/]$/.test(e.key)) { stop(); if (sk.typed.length < 8) sk.typed += e.key; skDraw(); return true; } if (e.key === 'Backspace' || e.key === 'Delete') { stop(); sk.typed = sk.typed.slice(0, -1); skDraw(); return true; } if (e.key === 'Enter') { stop(); if (sk.typed) skMvTyped(); else if (sk.mv.last) { skStop(); skDraw(); } return true; } if (e.key === 'Escape') { stop(); if (sk.typed) sk.typed = ''; else skStop(); skDraw(); return true; } }
  if (sk.pd && e.key === 'Escape') { stop(); skStop(); skDraw(); return true; }
  if (k === 'c' || k === 'm' || k === 'a') { stop(); sk.chain = sk.chain0 = null; skAct(k === 'c' ? 'copy' : k === 'm' ? 'move' : 'array'); return true; } return false;
}
{ const _t = skTool; skTool = function (t) { skStop(); _t(t); }; const _u = skUndo; skUndo = function () { skStop(); _u(); };
  const _p = skPickAt; skPickAt = function (mx, my, bd, add) { if (sk.ar) return; _p(mx, my, bd, add); if (sk.pd && skPicked().length) { const k = sk.pd; sk.pd = null; skAct(k); } };
  /* 手機：選好線後按「複製」，手指按住拖就跟著走，放開就放下 */
  const _h = skTouch, fake = (type, p) => ({ type, pointerId: p.id, isPrimary: true, pointerType: 'touch', clientX: p.x, clientY: p.y, preventDefault() {} }); let one = null, pin = false;
  skTouch = function (e) {
    if (pin) { _h(e); if ((e.type === 'pointerup' || e.type === 'pointercancel') && (e.isPrimary || !one)) { one = null; pin = false; } return; }
    if (sk.tool !== 'select' || !sk.mv) { one = null; return _h(e); } const mv = sk.mv, TE = { pointerType: 'touch' };
    /* 第二指放下：不放線，改成兩指縮放 */
    if (e.type === 'pointerdown' && !e.isPrimary) { mv.t = false; mv.base = mv.d = null; sk.snap = null; if (one) _h(fake('pointerdown', one)); pin = true; return _h(e); } if (!e.isPrimary) return;
    const [x, y] = skPoint(e);
    if (e.type === 'pointerdown') { e.preventDefault(); try { skCv().setPointerCapture(e.pointerId); } catch {} one = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (document.activeElement?.closest?.('#sk-touch')) document.activeElement.blur();
      /* 抓離手指最近的端點，放的時候那個端點會吸附 */
      let b = null; skPicked().forEach(i => [sk.segs[i].a, sk.segs[i].b].forEach(p => { const s = skS(p), d = Math.hypot(s[0] - x, s[1] - y); if (!b || d < b.d) b = { d, p, s }; })); if (!b) return; mv.base = [...b.p]; mv.o = [b.s[0] - x, b.s[1] - y]; mv.d = [0, 0]; mv.t = true; return; }
    if (!mv.t) return; if (e.type === 'pointermove') { one = { id: e.pointerId, x: e.clientX, y: e.clientY }; const s = skMvSnap(x + mv.o[0], y + mv.o[1], TE); sk.snap = s; mv.d = [s.p[0] - mv.base[0], s.p[1] - mv.base[1]]; return skDraw(); }
    mv.t = false; one = null; sk.snap = null; if (e.type === 'pointercancel') { mv.d = mv.base = null; return skDraw(); } const d = mv.d; mv.base = null; if (d && Math.hypot(...d) >= 10) { skMvDone(d); if (sk.mv) sk.mv.d = null; } else { mv.d = null; } skDraw(); }; }
/* 手機：放好之後在上面那一列改距離、改條數 */
skWin.addEventListener('change', (e) => { const k = e.target.dataset?.skm; if (!k || !sk?.mv?.last) return; const v = Number(e.target.value.trim()), l = sk.mv.last; if (!(v >= 1)) return skDraw(); skMvRedo(k === 'd' ? v : Math.hypot(...l.d), k === 'n' ? v : l.n); });
skWin.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-skm]')) e.target.select(); });
