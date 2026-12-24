/* GZ-MOBILE:START section-editing — 放料、完成面、重複與數字編輯 */
/* ---------- 放材料 ---------- */
/* 抽屜打開時，把正在處理的東西移到抽屜上方看得到的地方；回傳原本的畫面，取消時移回去 */
function liftAbove(xScr, yScr) { const back = Object.assign({}, view);
  if (LS()) { const vis = app.clientWidth - sheet.offsetWidth; if (xScr < vis - 64) return null; go({ s: view.s, ox: view.ox - (xScr -
    vis * 0.5), oy: view.oy }, true); return back; }
  const vis = app.clientHeight - sheet.offsetHeight; if (yScr < vis - 64) return null; go({ s: view.s, ox: view.ox, oy: view.oy - (yScr -
    vis * 0.5) }, true, sheet.style.display === 'flex'); return back; }
/* 抽屜、提示列佔掉的地方：直放在下面，橫放抽屜在右邊 */
const sheetInset = b => LS() ? { r: Math.max(18, sheet.offsetWidth + 18 - dock.offsetWidth) } : {
  b: Math.max(18, b - dock.offsetHeight) };  /* 抽屜蓋住工具列再往上（往左）的那一段 */
const barInset = () => ({ b: LS() ? 84 : 24 });  /* 直放：提示列蓋在工具列上，只多佔一點點 */
/* 板子要直放還是橫放：記住上一次的選擇 */
let boardDir = 'v';
const boardMat = m => m.stud || boardDir === 'v' ? m : Object.assign({}, m, { w: m.h, h: m.w, name: m.name + ' 橫放' });
/* 放材料：材料就排在剛才選單的地方（工具列裡，或工具盒那一欄），不用抽屜，畫布不被蓋住。
   第一個鍵切換板子直放／橫放，後面是材料 */
const panelThumb = () => ballPos && !LS() ? 24 : 17;  /* 直放的側邊那一欄高一點。要比 .tile i 矮 2px 以上，才不會凸出按鍵 */
function openMaterials() {
  const back = Object.assign({}, view), f = focusItem(), near = sel != null && !!f && f.id === sel;  /* near：選著一支才來放的 */
  /* 方向鍵：一顆，寫現在的方向，點一下換成另一個。data-dir 是點了會換成的方向 */
  const body = () => { const v = boardDir === 'v', t = v ? '直的' : '橫的';
    return `<button type="button" class="mdir" data-dir="${v ? 'h' : 'v'}" aria-label="方向：${t}，點一下換成${v ? '橫的' : '直的'}"><i style="${v ?
      'width:5px;height:14px' : 'width:12px;height:5px'}"></i><span><small>方向</small><b>${t}</b></span></button>` +
    MATS.map((m, i) => `<button class="tile" type="button" data-m="${i}" aria-label="${boardMat(m).name} ${m.size}"><i>${matMini(boardMat(
      m), i, panelThumb())}</i><b>${m.short}</b><em>${m.size}</em></button>`).join(''); };
  menu.innerHTML = body(); menu.classList.add('mats');
  menu.onclick = e => { const d = e.target.closest('[data-dir]'); if (d) { toastOff(); boardDir = d.dataset.dir; const sl = menu.scrollLeft, st =
    menu.scrollTop, kb = menu.contains(document.activeElement); menu.innerHTML = body(); menu.scrollLeft = sl; menu.scrollTop = st;
    if (kb) menu.querySelector('.mdir').focus({ preventScroll: true }); return; }
    const b = e.target.closest('[data-m]'); if (b) { closeMenu(true); startPins(boardMat(MATS[+b.dataset.m]), f, near); } };
  const kbd = document.activeElement === ball; showPanel(() => go(back, true)); if (kbd) menuFocus();
  /* 第一次打開：告訴他板子可以橫放 */
  try { if (!localStorage.getItem('gz-hint-bdir')) { localStorage.setItem('gz-hint-bdir', '1'); toast('板子要橫放：先點「方向」換成橫的，再點材料。', false,
    'stay'); }
    /* 已經放過、又回來開材料列：告訴他有更短的路（只講一次） */
    else if (againMat() && !localStorage.getItem('gz-hint-hold')) { localStorage.setItem('gz-hint-hold', '1');
      toast('要再放一支一樣的：在空白的地方按住不放就會出現，不用再開這裡。', false, 'stay'); } } catch (e) {}
  /* 已經放過材料：維持倍率，剛才那一支留在看得到的地方，才對得準下一支。還沒放過：整面牆從地板到天花都看得到 */
  if (!keepWork(f, {})) fitWork(true);
}
function candidates(mat, f, near) {
  /* 牆面在哪裡：有磁磚的高度是磁磚面（離 RC 一個磁磚厚），其餘是 RC 牆面 */
  const tk = (right, y, h) => items.reduce((m, t) => t.tile && (t.x > 0) === right && y < t.y + t.h && y + h > t.y ? Math.max(m, t.w) : m, 0);
  const c = [], studs = items.filter(i => i.stud && i.x === tk(false, i.y, i.h)).sort((a, b) => a.y - b.y);
  /* 建議、虛線預覽和點編號都用同一個尺寸。點下去還會再查一次，避免舊編號壓到新物件。 */
  const offer = (label, x, y, { w = mat.w, h = mat.h, near, left } = {}) => {
    if (sectionPlacementError(x, y, w, h) || c.some(q => q.x === x && q.y === y && q.box.w === w && q.box.h === h)) return;
    c.push({ label, x, y, near, left, px: x + w, py: y + h / 2, box: { k: mat.k, stud: mat.stud, x, y, w, h } });
  };
  /* 選著一支才來放：多半要放在它旁邊。貼著它的右邊、上面、左邊、下面先排出來（放得下、不疊到別的才給） */
  if (near && f) { const nb = (label, x, y, left) => offer(label, x, y, { near: true, left });
    nb('貼在選的那支右邊', f.x + f.w, f.y); nb('放在選的那支上面', f.x, f.y + f.h); nb('貼在選的那支左邊', f.x - mat.w, f.y, true); nb('貼在選的那支下面', f.x, f.y - mat.h); }
  if (!mat.stud && mat.w > mat.h) {  /* 橫放的板子：放在剛才那一支的上面或下面、貼地、貼天花；太長就裁到房間寬 */
    const face = studs.length ? Math.max(...studs.map(s => s.x + s.w)) : 0, th = mat.h;
    const add = (label, x, y) => { const w = Math.min(mat.w, maxX(0) - x); if (w < 50) return;
      offer(label + (w < mat.w ? `（裁成 ${fmt(w)}）` : ''), x, y, { w }); };
    if (f) { add('放在剛才那支上面', f.x, f.y + f.h); add('貼在剛才那支下面', f.x, f.y - th); }
    add('貼地', Math.max(face, tk(false, 0, th)), 0); add('貼天花', Math.max(face, tk(false, H - th, th)), H - th);
  } else if (mat.stud) {
    const xb = tk(false, 0, mat.h), xt = tk(false, H - mat.h, mat.h), xr = env.RW - mat.w - tk(true, 0, mat.h);
    offer(env.room ? '左下角' : '貼牆、貼地', xb, 0);
    const top = studs[studs.length - 1];
    if (top) offer('上一支往上 400', tk(false, top.y + 400, mat.h), top.y + 400);
    offer(env.room ? '左上角' : '貼牆、貼天花', xt, H - mat.h);
    if (env.room) offer('右下角', xr, 0, { left: true });
  } else {
    const face = studs.length ? Math.max(...studs.map(s => s.x + s.w)) : tk(false, 0, H);
    const col = items.filter(i => !i.stud && i.x === face).sort((a, b) => a.y - b.y), topB = col[col.length - 1];
    const y = topB ? topB.y + topB.h : 0, room = H - y;
    if (room >= 50) { const h = Math.min(mat.h, room);
      offer((topB ? '接在上面' : studs.length ? '貼在角材外面' : '貼左牆、貼地') + (h < mat.h ? `（裁成 ${fmt(h)}）` : ''), face, y, { h }); }
  }
  return c;
}
function startPins(mat, f, near) {
  const error = sectionCapacityError(); if (error) return toast(error);
  if (f === undefined) f = focusItem();
  sel = null; selL = null; mode = { t: 'pins', mat, cands: candidates(mat, f, near), near: !!near };
  showBar(`${mat.name}：點編號，或直接點要放的地方`, [['取消', cancelMode]]); clearTimeout(toastT); toastEl.style.display = 'none';  /* 上一個提示會蓋到上面的編號 */
  if (!keepWork(f, barInset())) fitWork(true, barInset());
}
function cancelMode() { mode = null; hideBar(); render(); }
/* 材料有一部分在畫面外，或小到看不清楚：要重新對準 */
function offFrame(it) { const X0 = sx(it.x), X1 = sx(it.x + it.w), Y0 = sy(it.y + it.h), Y1 = sy(it.y); return X0 < gutL() + 4 || X1 > W(
  ) - gutR() - 4 || Y0 < 44 || Y1 > VH() - 8 || Math.max(it.w, it.stud ? it.h : 0) * view.s < 34; }
function place(mat, x, y, extra, msg, stay) {
  const aw = msg && items.some(i => i.ac || i.pipe) ? acMsgs() : null;
  const it = addSectionItem(mat, x, y, extra); if (!it) return null;
  stay === 'near' && it.w * view.s <= W(
    ) - gutL() - gutR() - 60 && it.h * view.s <= VH() - 120 ? keepWork(it, {}) : stay && stay !== 'near' ? render() : zoomTo(it,
    true);  /* near：就放在選的那支旁邊，畫面不用動（出了畫面才移） */
  if (msg && isBoard(it)) msg += '點黃色長度可以裁切。'; if (msg) toast(aw && acNote(aw) || msg, true);
  return it;
}
/* 從黃色數字上開始拖：數字只管「點一下」；手指一動就交給畫布——選著的材料就拖它，不然就平移。
   短的材料四周都是數字，手指很容易按在數字上，不能因此拖不動 */
let chipDown = null;
/* 數字上的手指交給畫布。已經有一隻手指在畫布上（或另一隻在數字上）＝兩指縮放，不是拖材料 */
function sHand(id, p) { try { cv.setPointerCapture(id); } catch (er) { return; } cancelAnimationFrame(anim); pts.set(id, p);
  if (pts.size === 2) sPinch(); }
ov.addEventListener('pointerdown', e => { if (!e.target.closest('.chip,.sec-empty button')) return; const p = pos(e);  /* 空白剖面卡片上的兩個鍵也一樣：手指一動就是拖畫布 */
  if (chipDown && chipDown.id !== e.pointerId) { const d = chipDown; chipDown = null; sHand(d.id, d.q); sHand(e.pointerId, p);
    lastUp = Date.now(); return; }
  if (pts.size) { sHand(e.pointerId, p); lastUp = Date.now(); return; }
  chipDown = { id: e.pointerId, p, q: p }; });
addEventListener('pointermove', e => { const d = chipDown; if (!d || e.pointerId !== d.id) return; const p = pos(e); d.q = p;
  if (Math.hypot(p.x - d.p.x, p.y - d.p.y) <= 8) return;
  chipDown = null; try { cv.setPointerCapture(e.pointerId); } catch (er) { return; }
  pts.set(e.pointerId, d.p); g = { t: 'tap', p0: d.p, v0: Object.assign({}, view), hit: items.find(i => i.id === sel) || hitTest(d.p), lp:
    null, hd: null, chip: true }; });
const chipEnd = e => { if (chipDown && e.pointerId === chipDown.id) chipDown = null; };
addEventListener('pointerup', chipEnd); addEventListener('pointercancel', chipEnd);
ov.addEventListener('click', e => {
  if (Date.now() - lastUp < 400) return;  /* 剛點完畫布才冒出來的數字，不算被點到 */
  const ea = e.target.closest('[data-ea]'); if (ea) { hint.style.display = 'none'; return ea.dataset.ea === 'tpl' ? openTemplates() :
    openMaterials(); }
  const p = e.target.closest('[data-pin]'), c = e.target.closest('[data-f]'), sg = e.target.closest('[data-seg]');
  if (e.target.closest('[data-zoom]')) { const z = items.find(i => i.id === sel); if (z) zoomTo(z, true); return; }
  if (sg && !mode) return editSeg(+sg.dataset.seg);
  if (p && mode && mode.t === 'pins') { const k = mode.cands[+p.dataset.pin], mat = mode.mat;
    if (!k) return;
    place(mat, k.x, k.y, { w: k.box.w, h: k.box.h }, '放好了：' +
      k.label.replace(/（.*）/, '') + '。', k.near ? 'near' : undefined); }
  else if (c) editField(c.dataset.f);
});
/* 各吃一半：兩片板子相接的地方，縫要落在角材中間。hz＝沿左右量，否則沿上下量，回傳的都是中心位置。
   貼牆、貼天花的那支角材整支都要吃到，不對它的中心 */
function studMids(it, hz) { return items.filter(b => b !== it && b.stud && (hz ? b.x > 0 && !(env.room && b.x + b.w >= env.RW) :
  b.y > 0 && b.y + b.h < H)).map(b => hz ? b.x + b.w / 2 : b.y + b.h / 2); }
/* 板縫：同一層的兩片板，端跟端相接，或只留一點伸縮縫（6 以內） */
function boardSeams(hz) { const at = hz ? 'x' : 'y', to = hz ? 'w' : 'h', up = hz ? 'y' : 'x', th = hz ? 'h' : 'w', out = [];
  const bs = items.filter(b => !b.stud && !b.rc && b[to] > b[th]);
  for (const a of bs) for (const b of bs) { const end = a[at] + a[to], gap = b[at] - end;
    if (a !== b && gap >= 0 && gap <= 6 && a[up] < b[up] + b[th] && b[up] < a[up] + a[th]) out.push(end + gap / 2); }
  return out; }
/* 這支角材的中心對到哪條板縫（四捨五入到整數，差半 mm 也算對到）；沒有就 null */
function seamOf(it) { if (!it || !it.stud) return null;
  for (const hz of [true, false]) { const c = hz ? it.x + it.w / 2 : it.y + it.h / 2, at = boardSeams(hz).find(v => Math.abs(v - c) <= 0.5);
    if (at != null) return { hz, at }; }
  return null; }
function snapPos(it, x, y, tolPx, grid) {
  const tol = tolPx / view.s; x = Math.max(0, Math.min(maxX(it.w), x)); y = Math.max(0, Math.min(H - it.h, y));
  const xs = [0], ys = [0, H - it.h]; if (env.room) xs.push(env.RW - it.w);
  for (const b of items) if (b !== it) { xs.push(b.x + b.w, b.x - it.w, b.x); ys.push(b.y + b.h, b.y - it.h, b.y);
    if (b.tile && b.lo > 0 && b.lo < b.h) ys.push(b.y + b.lo, b.y + b.lo - it.h); }
  for (const l of lines) for (let i = 0; i + 1 < l.pts.length; i++) { const a = l.pts[i], b = l.pts[i + 1];
    if (a[0] === b[0]) xs.push(a[0], a[0] - it.w); if (a[1] === b[1]) ys.push(a[1], a[1] - it.h); }
  let bx = x, by = y, dx = tol, dy = tol;
  /* 中心先比、再多給 6px：手機上角材只有幾 px 寬，不然永遠先吸到旁邊的邊。放大以後還是對得到邊 */
  const board = it.stud === false && !it.rc, easy = 6 / view.s;
  const cx = it.stud ? boardSeams(true).map(v => v - it.w / 2) : board && it.w > it.h ? studMids(it, true).flatMap(v => [v, v - it.w]) : [];
  const cy = it.stud ? boardSeams(false).map(v => v - it.h / 2) : board && it.h > it.w ? studMids(it, false).flatMap(v => [v, v - it.h]) : [];
  for (const v of cx) { const d = Math.abs(v - x), k = Math.max(0, d - easy); if (v >= 0 && v <= maxX(it.w) && d < tol && k < dx) { dx = k; bx = v; } }
  for (const v of cy) { const d = Math.abs(v - y), k = Math.max(0, d - easy); if (v >= 0 && v <= H - it.h && d < tol && k < dy) { dy = k; by = v; } }
  /* 中心常有半 mm：旁邊剛好有整數的邊（貼牆、接板）就用那個，不留 1 mm 的縫 */
  for (const v of xs) if (v >= 0 && v <= maxX(it.w) && (Math.abs(v - x) < dx || Math.abs(v - bx) === 0.5)) { dx = Math.min(dx, Math.abs(v - x)); bx = v; }
  for (const v of ys) if (v >= 0 && v <= H - it.h && (Math.abs(v - y) < dy || Math.abs(v - by) === 0.5)) { dy = Math.min(dy, Math.abs(v - y)); by = v; }
  if (grid && dx === tol) bx = Math.min(maxX(it.w), Math.round(bx / grid) * grid);
  if (grid && dy === tol) by = Math.min(H - it.h, Math.round(by / grid) * grid);
  return [Math.round(bx), Math.round(by)];
}

/* ---------- 完成面線 ---------- */
/* 點到的位置會自動對齊：前後一點的水平或垂直、牆、天花、地板、材料的邊 */
function snapPt(x, y, prev, next) {
  const r = snapPos({ w: 0, h: 0 }, x, y, 16, 10), tol = 18 / view.s;
  for (const q of [prev, next]) if (q) { if (Math.abs(x - q[0]) < tol) r[0] = q[0]; if (Math.abs(y - q[1]) < tol) r[1] = q[1]; }
  return r;
}
function lineBar() { const n = mode.pts.length, b = [];
  if (n) b.push(['退一點', () => { mode.pts.pop(); lineBar(); render(); }]);
  if (n > 1) b.push(['畫好了', finishLine, 'pri']);
  b.push(['取消', cancelMode]);
  showBar(n ? '點下一點' : '完成面線：點第一點', b); }
function startLine() { sel = null; selL = null; mode = { t: 'line', pts: [] }; lineBar(); render();
  if (LS() && sy(0) > VH() - 84 && sy(H) >= 0 && sx(0) >= 0 && sx(env.RW) <= W()) fitAll(true, barInset()); }  /* 橫放：提示列會蓋到地板，整個房間往上讓 */
function finishLine() { pushUndo(); const l = { id: nextId++, pts: mode.pts }; lines.push(l); mode = null; hideBar(); selL = l.id;
  render(); toast('完成面線畫好了。拖圓點可以移動，點數字可以改長度。', true); }
/* 先平移整段後面的點再檢查；不能把越界的點各自夾回，否則輸入長度和折線形狀都會變。 */
function segTry(l, i, v) {
  if (!Number.isFinite(v) || v <= 0) return { err: '長度要大於 0 mm。' };
  if (!l || !l.pts[i] || !l.pts[i + 1]) return { err: '這一段已不在圖上，請關閉後重選。' };
  const a = l.pts[i], b = l.pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!Number.isFinite(len) || !len) return { err: '這一段的兩點重合，請先拖開端點再改長度。' };
  if (v === Math.round(len)) return { pts: l.pts.map(q => q.slice()), same: true };
  const k = (v - len) / len, dx = (b[0] - a[0]) * k, dy = (b[1] - a[1]) * k;
  const pts = l.pts.map((q, j) => j > i ? [q[0] + dx, q[1] + dy] : q.slice());
  for (let j = i + 1; j < pts.length; j++) { const q = pts[j], eps = 1e-7;
    const edge = q[0] < -eps ? '左牆' : q[0] > env.RW + eps ? '右牆' : q[1] < -eps ? '地板' : q[1] > H + eps ? '天花' : '';
    if (edge) return { err: `改成 ${fmt(v)} mm 後，第 ${j + 1} 點會超出${edge}。請調整長度或先移動完成面。` }; }
  return { pts };
}
function editSeg(i) { const l = lines.find(l => l.id === selL); if (!l || !l.pts[i + 1]) return; const a = l.pts[i], b = l.pts[i + 1],
  len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  keypad('這一段多長？', len, [300, 600, 900, 1200, 2400], v => { if (!lines.includes(l)) return; const t = segTry(l, i, v);
    if (t.err) return toast(t.err); if (t.same) return toast('沒有改。');
    pushUndo(); l.pts = t.pts; render(); toast('改好了。後面的點一起移動。', true);
  }, null, { check: v => !lines.includes(l) ? '這條完成面已不在圖上，請關閉後重選。' : segTry(l, i, v).err || '' }); }
function segDist(p, a, b) { const vx = b[0] - a[0], vy = b[1] - a[1], L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((p.x -
  a[0]) * vx + (p.y - a[1]) * vy) / L)) : 0; return Math.hypot(p.x - a[0] - vx * t, p.y - a[1] - vy * t); }
function hitLine(p) { let best = null, bd = 20; for (const l of lines) for (let i = 0; i + 1 < l.pts.length; i++) {
  const d = segDist(p, [sx(l.pts[i][0]), sy(l.pts[i][1])], [sx(l.pts[i + 1][0]), sy(l.pts[i + 1][1])]); if (d < bd) { bd = d; best = l;
  } } return best; }
function hitLinePt(p) { const l = lines.find(l => l.id === selL); if (!l) return null; let bi = -1, bd = 26; l.pts.forEach((q, i) => {
  const d = Math.hypot(sx(q[0]) - p.x, sy(q[1]) - p.y); if (d < bd) { bd = d; bi = i; } }); return bi < 0 ? null : { l, i: bi }; }

/* ---------- 再放一支 ---------- */
/* 貼天花的角材往旁邊排，其餘往上排 */
const repDir = it => env.room && it.y + it.h === H && it.x !== 0 && it.x + it.w !== env.RW || env.room && it.y + it.h === H && it.w >=
  it.h ? (it.x + it.w / 2 > env.RW / 2 ? 'l' : 'r') : 'u';
function repeatGhosts() { const it = items.find(i => i.id === sel); if (!it || !mode) return []; const g = [], d = repDir(it);
  if (!(mode.sp >= (d === 'u' ? it.h : it.w))) return [];
  const q = (x, y) => { if (!sectionPlacementError(x, y, it.w, it.h)) g.push({ k: it.k, stud: it.stud, x, y, w: it.w, h: it.h }); };
  /* 平分：只排在那一段裡，盡頭那支也算；已經有東西的位置跳過。每一支各自四捨五入，誤差不累積 */
  if (mode.parts) { for (let k = 1; k <= mode.parts; k++) { const s = Math.round(mode.span * k / mode.parts);
    q(d === 'u' ? it.x : it.x + (d === 'r' ? s : -s), d === 'u' ? it.y + s : it.y); } return g; }
  if (d === 'u') for (let y = it.y + mode.sp; y + it.h <= H; y += mode.sp) q(it.x, y);
  else if (d === 'r') for (let x = it.x + mode.sp; x + it.w <= env.RW; x += mode.sp) q(x, it.y);
  else for (let x = it.x - mode.sp; x >= 0; x -= mode.sp) q(x, it.y);
  return g; }
function startRepeat(it) {
  const copy = changes => ({ w: it.w, h: it.h, ...changes, ...(it.depth ? { depth: JSON.parse(JSON.stringify(it.depth)) } : {}) });
  if (!it.stud) { const m = matOf(it.k), spec = specOf(it), edge = edgeOf(it), limit = boardLimit(it);
    if (boardThk(it) >= limit) return toast(`目前板厚 ${fmt(boardThk(it))} mm 不適合這個原板邊。請先改板厚或原板規格。`);
    const horizontal = it.w > it.h, side = horizontal ? '旁邊' : '上面';
    const x = horizontal ? it.x + it.w : it.x, y = horizontal ? it.y : it.y + it.h;
    const room = horizontal ? maxX(0) - x : H - y;
    if (room < 50 || room <= boardThk(it)) return toast(side + '沒有位置了。');
    const length = Math.min(limit, room);
    return place(m, x, y, copy({ spec, edge, [horizontal ? 'w' : 'h']: length }),
      `接在${side}放好了` + (length < limit ? `，裁成 ${fmt(length)}。` : '。')); }
  /* 只沿用接續放置的間距；換材料、換圖或取消試選都不會帶入新設定。 */
  mode = { t: 'repeat', sp: 400, ...(startRepeat.last?.item === it ? startRepeat.last.gap : {}) };
  if (mode.parts && !repeatGhosts().length) mode = { t: 'repeat', sp: 400 };
  const SP = [300, 360, 400, 450, 600], one1 = v => Math.round(v * 10) / 10;
  const dn = { u: '往上', r: '往右', l: '往左' }[repDir(it)], end = repDir(it) === 'u' ? '放到頂' : '放到底';
  const draw = () => { const n = repeatGhosts().length, issue = n && sectionCapacityError(n);
    openSheet('再放一支角材', `<span class="lab">${dn}，每一支間隔多少</span><div class="chips">${SP.map(v =>
      `<button class="btn" type="button" data-sp="${v}" aria-pressed="${v === mode.sp && !mode.parts}">${v}</button>`).join('')}</div>
      <button class="btn wide" type="button" data-own aria-pressed="${!!mode.parts || !SP.includes(mode.sp)}">${mode.parts ? `${fmt(mode.span)} 平分 ${mode.parts} 格，每格 ${
      one1(mode.sp)}` : SP.includes(mode.sp) ? '自己打間隔，或平分（916 ÷ 3）' : `間隔 ${fmt(mode.sp)}`}</button>
      ${issue ? `<p class="sd-error" role="status">${issue}</p>` : ''}
      <div class="row2"><button class="btn" type="button" data-one${n && !sectionCapacityError() ? '' :
        ' disabled'}>只放 1 支</button><button class="btn pri" type="button" data-all${n && !issue ? '' : ' disabled'}>${mode.parts ? '平分' : end}，再放 ${
        n} 支</button></div>`, () => { mode = null; render(); });
    sheet.onclick = e => { if (!mode || !items.includes(it)) return;  /* 復原過了：這個抽屜已經不算數 */
      const s = e.target.closest('[data-sp]'); if (s) { mode = { t: 'repeat', sp: +s.dataset.sp }; draw(); render(); return; }
      if (e.target.closest('[data-own]')) return own();
      const one = e.target.closest('[data-one]'), all = e.target.closest('[data-all]'); if (!one && !all) return;
      const g = repeatGhosts(), use = one ? g.slice(0, 1) : g;
      if (!use.length || sectionCapacityError(use.length)) return draw();
      pushUndo(); let last = it; for (const q of use) {
        last = mk(matOf(it.k), q.x, q.y, copy({ fixed: it.fixed })); items.push(last); }
      const { sp, span, parts } = mode; mode = null; closeSheet(true);
      /* 平分時先放一支：剩下那段接著平分 */
      const far = Math.abs(last.x - it.x) + Math.abs(last.y - it.y), left = parts && parts - Math.round(far / sp);
      if (one) { startRepeat.last = { item: last, gap: left ? { sp: (span - far) / left, span: span - far, parts: left } : { sp: parts ? 400 : sp } }; sel = last.id; zoomTo(last, true); } else { sel = null; fitItems(true); }
      toast(`放好了 ${use.length} 支，${parts ? `${fmt(span)} 平分 ${parts} 格，每格 ${one1(sp)}` : `間隔 ${fmt(sp)}`}。`, true); }; };
  const look = () => { const b = (sheet.offsetHeight || 340) + 14; repDir(it) === 'u' ? fitWork(true, sheetInset(b)) : fitAll(true, sheetInset(b)); };
  /* 自己打間隔。打的時候畫布上的虛線跟著變；取消就回到原來的間隔 */
  const own = () => { const old = mode, up = repDir(it) === 'u', size = up ? it.h : it.w, mid = o => up ? o.y + o.h / 2 : o.x + o.w / 2, c = mid(it);
    const way = repDir(it) === 'l' ? -1 : 1, room = way < 0 ? c : (up ? H : env.RW) - c;  /* 從這支的中心到天花（牆） */
    const next = Math.min(...items.filter(o => o !== it && o.stud && (up ? o.x < it.x + it.w && o.x + o.w > it.x : o.y < it.y + it.h && o.y + o.h > it.y))
      .map(o => (mid(o) - c) * way).filter(d => d >= size));
    const set = (v, q) => { mode = q && q.parts >= 2 ? { t: 'repeat', sp: v, span: q.span, parts: q.parts } : { t: 'repeat', sp: v }; };
    const ext = { cls: 'kgap', div: true, blank: true, divBase: () => next < Infinity ? next : room - size / 2, live: (v, q) => { if (v || q) set(v, q); else mode = old; render(); },
      note: v => v < size ? null : [`${dn}，再放 ${repeatGhosts().length} 支`, 0],
      check: (v, p, q) => { set(v, q); return v < size ? `${q ? '每格只有' : '間隔'} ${one1(v)}，角材就要 ${size}。` : q && q.span > room ?
        `這邊只到 ${fmt(Math.floor(room))}，放不下 ${fmt(q.span)}。` : repeatGhosts().length ? '' : q ? '那些位置都放不下。' : '排不下，把間隔改小。'; } };
    keypad('間隔多少？平分按 ÷', '', [305, 366, 406, 458, 610], (v, q) => { if (!items.includes(it)) return; set(v, q); draw(); render(); look(); },
      () => { if (!items.includes(it)) return; mode = old; draw(); render(); look(); }, ext);
    if (old.parts) ext.set(`${old.span}÷${old.parts}`); look(); };
  draw(); look();
}
/* ---------- 複製板子 ---------- */
/* 找旁邊的空位：直的板子先找左右，橫的先找上下，挑最近的。盡量離別的材料 50，手指才點得到；真的太擠才靠近或貼著 */
function copySpot(it) {
  const along = (hz, dir, gap) => { const [p, n] = hz ? ['x', 'w'] : ['y', 'h'], size = it[n]; let at = dir > 0 ? it[p] + size + gap : it[p] - size - gap;
    for (let k = items.length; k >= 0; k--) { const x = hz ? at : it.x, y = hz ? it.y : at;
      if (at < 0 || at + size > (hz ? maxX(0) : H)) return null;
      const b = items.find(o => hz ? hit2(o, x - gap, y, it.w + 2 * gap, it.h) : hit2(o, x, y - gap, it.w, it.h + 2 * gap));
      if (!b) return sectionPlacementError(x, y, it.w, it.h) ? null : { x, y, far: Math.abs(at - it[p]) };
      at = dir > 0 ? Math.max(at + 1, b[p] + b[n] + gap) : Math.min(at - 1, b[p] - size - gap); }
    return null; };
  for (const hz of it.h >= it.w ? [true, false] : [false, true]) {
    const spots = [50, 20, 0].flatMap((gap, i) => [1, -1].map(dir => along(hz, dir, gap)).filter(Boolean).map(q => ({ ...q, cost: q.far + i * 100 })));
    if (spots.length) return spots.sort((a, b) => a.cost - b.cost)[0]; }
  return null; }
/* 厚度、裁好的長度、方向、板規格和深度都照原來那片；鎖住不跟著複製，因為下一步就是拖到位置 */
function copyBoard(it) { if (!items.includes(it)) return;
  const at = copySpot(it); if (!at) return toast('旁邊沒有空位可以放複製的板子。先把旁邊的材料移開一點。');
  const aw = items.some(i => i.ac || i.pipe) ? acMsgs() : null;
  const q = place(matOf(it.k), at.x, at.y, { w: it.w, h: it.h, spec: specOf(it), edge: edgeOf(it), ...(it.depth ? { depth: JSON.parse(JSON.stringify(it.depth)) } : {}) }, '', 'near');
  if (q) toast(aw && acNote(aw) || `複製好了，長 ${fmt(boardLen(it))}。直接拖到要放的位置。`, true); }
function rotate(it) { if (!items.includes(it)) return;
  if (it.w > H || env.room && it.h > env.RW) return toast(`轉向後需要寬 ${fmt(it.h)}、高 ${fmt(it.w)} mm；房間只有寬 ${fmt(env.RW)}、高 ${fmt(H)} mm，沒有轉。`);
  const cb = tryEdit(it, () => { const w = it.h, h = it.w, t = onT(it) && it.y + it.h === H, r = env.room && it.x + it.w === env.RW;
    if (t || it.y + h > H) it.y = H - h; if (r || it.x + w > maxX(0)) it.x = Math.max(0, maxX(w)); it.w = w; it.h = h; });
  if (cb) return toast(`轉過去會壓到「${label(cb)}」，沒有轉。`);
  zoomTo(it, true); toast('轉好了。', true); }

/* ---------- 數字鍵盤 ---------- */
/* 算式「2440−17×2」：先乘除、後加減。open＝最後是運算鍵，後面還沒打數字（先不算它）；ops＝有沒有用到運算鍵 */
function kpCalc(v) {
  const T = v.split(/([+−×÷])/), open = T.length > 1 && T[T.length - 1] === '' ? T[T.length - 2] : '', ops = T.length > 1;
  if (open) T.splice(-2);
  let sum = 0, sign = 1, cur = +T[0] || 0;
  for (let i = 1; i < T.length; i += 2) { const n = +T[i + 1];
    if (T[i] === '×') cur *= n; else if (T[i] === '÷') cur /= n;
    else { sum += sign * cur; sign = T[i] === '−' ? -1 : 1; cur = n; } }
  return { n: sum + sign * cur, open, ops };
}
function keypad(title, init, presets, onOK, onCancel, ext) {
  let v = String(init === '' || init == null ? '' : Math.round(init)), fresh = true;  /* 第一下按數字＝重打；第一下按 + − × ÷＝接著現在的數字算 */
  /* ext.blank：空的按確定＝取消。ext.check(v, 點的是不是預設鍵, 平分)：不行就回傳原因，寫在數字窗裡、抽屜不關。
     ext.div：「÷」改成平分，打 916 ÷ 3＝916 平分 3 格；確定時 onOK(916 / 3, { span: 916, parts: 3 })。前面打的算式先算完再平分。
     ext.divBase()：還沒打數字就按運算鍵時先填的長度。ext.live(v, 平分)：每次數字變了就呼叫，給畫布預覽用。
     其他地方都交出整數 mm */
  let bad = '', pre = false; const dv = !!(ext && ext.div), max = ext && ext.maxDigits || 5, mm = n => Math.round(n + 1e-9);
  const split = () => { const k = dv ? v.indexOf('÷') : -1; return k < 0 ? null : { span: +v.slice(0, k) || 0, parts: v.slice(k + 1) === '' ? 0 : +v.slice(k + 1) }; };
  const d1 = x => { x = Math.round(x * 10) / 10; const f = Math.floor(x), d = Math.round((x - f) * 10); return d ? `${fmt(f)}.${d}` : fmt(x); };
  const calcErr = c => !Number.isFinite(c.n) ? '不能除以 0。' : c.n < 0 ? '算出來比 0 小。' : mm(c.n) >= 10 ** max ? '算出來太大了。' : '';
  const draw = () => { const q = split(), c = kpCalc(v), err = !q && c.ops ? calcErr(c) : '', n = err ? 0 : mm(c.n);
    if (ext && ext.live) ext.live(q ? q.parts >= 2 ? q.span / q.parts : 0 : n, q);
    const note = bad ? [bad, 1] : q ? q.parts >= 2 && q.span ? [`每格 ${d1(q.span / q.parts)}`, 0] : null : err ? [err, 1] :
      ext && ext.note ? ext.note(n) : null, ro = sheet.querySelector('.readout'), calc = !q && c.ops;
    ro.classList[calc ? 'add' : 'remove']('calc');
    ro.innerHTML = `${note ? `<span class="cut${note[1] ? ' over' : ''}">${note[0]}</span>` : ''}${q ?
      `${fmt(q.span)}<small>÷</small>${v.endsWith('÷') ? '<span style="opacity:.6">幾格</span>' : q.parts}` : calc ?
      `<span class="sum"><span class="ex"><span>${v.replace(/\d+/g, x => fmt(+x)).replace(/[+−×÷]/g, ' $& ')}${
      !c.open && !err ? ` ＝${n === c.n ? '' : ' ' + d1(c.n)}` : ''}</span></span><b>${err ? '—' : fmt(n)}</b>` : v === '' ?
      '<span style="opacity:.6">0</span>' : fmt(+v)}${q && v.endsWith('÷') ? '' : '<small>' + (q ? '格' : 'mm') + '</small>'}${calc ? '</span>' : ''}`; };
  const chip = p => { const [val, txt] = Array.isArray(p) ? p : [p, fmt(p)]; return `<button class="btn" type="button" data-p="${val}">${
    txt}</button>`; }, two = presets.some(Array.isArray);
  const op = (x, name) => `<button class="btn op" type="button" data-op="${x}"${x === '÷' ? ' data-dv' : ''} aria-label="${name}">${x}</button>`;
  const num = n => `<button class="btn" type="button" data-n="${n}">${n}</button>`;
  openSheet(title, `${ext && ext.top ? ext.top : ''}<div class="readout"></div><div class="chips${two ? ' two' : ''}">${presets.map(
    chip).join('')}</div>
    <div class="keys">${op('÷', dv ? '平分：打長度，按這個，再打分幾格' : '除')}${[7, 8, 9].map(num).join('')}${op('×', '乘')}${[4, 5, 6].map(num).join('')}${
      op('−', '減')}${[1, 2, 3].map(num).join('')}${op('+', '加')}<button class="btn" type="button" data-bk aria-label="刪一位">${ic(
      'back')}</button>${num(0)}<button class="btn pri" type="button" data-ok>確定</button></div>`, onCancel);
  sheet.classList.add('kp'); if (ext && ext.cls) sheet.classList.add(...ext.cls.split(' ')); draw();
  /* 打數字的時候上面的吐司收起來，不蓋住正在改的東西（被抬上來的東西放在 y≥72）。
     只有直拿、吐司帶「復原」、而且吐司和抽屜之間還留得下一條（≥64px，平面圖會把改的那面牆抬到吐司下面）時才留著，讓「復原」照樣能按 */
  if (toastEl.style.display === 'flex' && (lsOn || !toastEl.querySelector('[data-undo]') || app.clientHeight - sheet.offsetHeight - (
    toastEl.offsetTop + toastEl.offsetHeight) < 64)) toastOff();
  /* 實體鍵盤：數字、+ - * /、Backspace、Enter＝確定、Escape＝取消（焦點在抽屜裡的某個鍵上時，Enter、空白鍵照常按那個鍵） */
  kpKey = e => { if (e.isComposing || e.keyCode === 229 || /^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) return false;
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    const k = e.key, q = s => { const b = sheet.querySelector(s); if (b) b.click(); return true; };
    if (/^\d$/.test(k)) { e.preventDefault(); return q(`[data-n="${k}"]`); }
    const o = { '+': '+', '-': '−', '*': '×', x: '×', '/': '÷' }[k]; if (o) { e.preventDefault(); return q(`[data-op="${o}"]`); }
    if (k === 'Backspace') { e.preventDefault(); return q('[data-bk]'); }
    if (k === 'Enter') { const a = document.activeElement; if (a && a.tagName === 'BUTTON' && sheet.contains(a)) return false;
      e.preventDefault(); return q('[data-ok]'); }
    if (k === 'Escape') { e.preventDefault(); closeSheet(); return true; }
    return false; };
  if (ext) { ext.set = (nv, keep) => { if (nv != null) { v = String(nv); fresh = true; } if (keep) sheet.querySelector(
    '.chips').innerHTML = keep.map(chip).join(''); draw(); }; ext.redraw = () => { bad = ''; draw(); }; }
  /* 運算鍵：連按兩個以後面那個為準。平分的「÷」先把前面算完；算式太長也先算完，數字窗才放得下 */
  const press = x => { fresh = pre = false;
    if (split()) { if (x === '÷') v = v.slice(0, v.indexOf('÷') + 1); else bad = '平分後面不能再算。先把長度算好，再按 ÷。'; return; }
    if (v === '' && ext && ext.divBase) { const b = ext.divBase(); if (b) v = String(Math.round(b)); }
    if (dv && x === '÷' && !(+v > 0) && !kpCalc(v).ops) { bad = '先打要平分的長度，再按 ÷。'; return; }
    if (v === '') { bad = `先打數字，再按 ${x}。`; return; }
    if (kpCalc(v).open) v = v.slice(0, -1);
    if (dv && x === '÷' || v.length > 24) { const c = kpCalc(v), err = calcErr(c); if (err) { bad = err; return; }
      if (dv && x === '÷' && !mm(c.n)) { bad = '先打要平分的長度，再按 ÷。'; return; } v = String(mm(c.n)); }
    v += x; };
  sheet.onclick = e => { const n = e.target.closest('[data-n]'), p = e.target.closest('[data-p]'), o = e.target.closest('[data-op]');
    if (ext && ext.click && ext.click(e)) return;
    if (n || p || o || e.target.closest('[data-bk]')) bad = '';
    if (n) { if (fresh) v = ''; fresh = false; pre = false;
      const k = Math.max(...['+', '−', '×', '÷'].map(x => v.lastIndexOf(x))) + 1, last = v.slice(k);  /* 正在打的這個數字；平分的格數最多兩位 */
      if (last.length < (split() ? 2 : max)) v = v.slice(0, k) + String(+(last + n.dataset.n));
      draw(); } else if (p) { if (!split() && kpCalc(v).open) { v += p.dataset.p; pre = false; } else { v = p.dataset.p; fresh = true; pre = true; } draw(); }
    else if (o) { press(o.dataset.op); draw(); }
    else if (e.target.closest('[data-bk]')) { fresh = false; pre = false; v = v.slice(0, -1); draw(); }
    else if (e.target.closest('[data-ok]')) {
      if (ext && ext.blank && v === '') return closeSheet();
      const q = split(), shake = why => { bad = why; draw(); const ro = sheet.querySelector('.readout'); ro.classList.remove('kp-shake');
        void ro.offsetWidth; ro.classList.add('kp-shake'); };
      if (q && !(q.parts >= 2)) return shake(q.parts ? '最少分 2 格。' : '÷ 後面打要分幾格。');
      const c = kpCalc(v); if (!q && c.open) return shake(`${c.open} 後面還沒打數字。`);
      const err = !q && c.ops && calcErr(c); if (err) return shake(err);
      const val = q ? q.span / q.parts : mm(c.n), why = ext && ext.check ? ext.check(val, pre, q) : null;
      if (why) return shake(why);
      closeSheet(true); onOK(val, q); } };
}
function editField(f) {
  const it = items.find(i => i.id === sel); if (!it) return;
  if (isBoard(it) && (f === 'w' || f === 'h') && it[f] === boardLen(it) && boardLen(it) > boardThk(it)) return cutBoard(it);
  if ((it.ac || it.pipe) && ['w', 'h', 'ct', 'cf', 'run'].includes(f)) return acEdit(it, f);
  if (it.tile && (f === 'x' || f === 'xr')) return toast('磁磚貼在牆上，不能左右移。要換一面牆：刪掉，再加一次。');
  /* 磁磚上緣最低的地方：只是記下來畫參考線，不動磁磚佔的範圍（材料還是以最高的地方為準，不會壓進去） */
  if (it.tile && f === 'lo') return keypad('磁磚上緣最低的地方有多高？', it.lo > 0 && it.lo < it.h ? it.lo : it.h, [...new Set([it.h - 30, it.h - 20, it.h - 10, it.h].filter(v => v > 0))], v => {
    if (!items.includes(it)) return; const cur = it.lo > 0 && it.lo < it.h ? it.lo : it.h; if (v === cur) return toast('沒有改。');
    pushUndo(); if (v < it.h) it.lo = v; else delete it.lo; zoomTo(it, true);
    toast(v < it.h ? `記下來了：最低 ${fmt(v)}、最高 ${fmt(it.h)}。天花完成面要比 ${fmt(v)} 低。` : '改成上緣一樣高。', true); }, null, {
      check: v => !(v >= 1) ? '請輸入至少 1 mm 的數字。' : v > it.h ? `最低不能比最高（${fmt(it.h)}）還高。要先改「最高」。` : '', cls: 'kt',
      top: '<p class="sd-help kp-help">泥作貼的上緣常常不是水平的。量最低的那個地方填在這裡；天花完成面取得比它低，才蓋得住磁磚和 RC 的交界。</p>' });
  const cfg = { y: ['離地多高？', [0, 300, 600, 900, 1200]], yt: ['離天花多遠？', [0, 27, 33, 100, 300]], x: [env.room ? '離左邊牆多遠？' : '離牆多遠？', [0, 27,
    33, 60, 100]], xr: ['離右邊牆多遠？', [0, 27, 33, 60, 100]],
    w: [it.tile ? '磁磚比牆面凸出多少？' : it.stud || it.rc ? '寬多少？' : it.w > it.h ? '板多長？' : '厚多少？', it.tile ? [10, 15, 20, 25, 30] : it.rc ? [300, 400, 500, 600, 800] : it.stud ? [27, 33, 36, 45, 60] :
      it.w > it.h ? [915, 1220, 1830, 2440, 3600] : [6, 9, 12, 17, 18]],
    h: [it.tile ? it.y === 0 ? '磁磚最高貼到多高？' : '磁磚這一段最高多高？' : it.stud || it.rc ? '高多少？' : it.w > it.h ? '厚多少？' : '板多長？', it.tile ? [...new Set([900, 1200, 1800, 2100, H])] : it.rc ? [300, 400, 500, 600, 800] : it.stud ? [27, 33, 36, 45, 60] :
      it.w > it.h ? [6, 9, 12, 17, 18] : [915, 1220, 1830, 2440, 2800]] }[f];
  const cur = f === 'yt' ? H - it.y - it.h : f === 'xr' ? env.RW - it.x - it.w : it[f];
  const min = f === 'w' || f === 'h' ? 1 : 0;
  const max = f === 'w' ? (it.tile ? 100 : env.room ? env.RW : 1e5) : f === 'h' ? H :
    f === 'x' || f === 'xr' ? maxX(it.w) : H - it.h;
  const range = `${min}～${fmt(Math.floor(max))} mm`;
  const check = v => boardFieldError(it, f, v) || (v >= min && v <= max ? '' :
    `${it.tile && f === 'w' ? '凸出' : ''}請輸入 ${range}。`);
  let back = null;
  keypad(cfg[0], cur, cfg[1], v => { if (!items.includes(it)) return;
    if (isBoard(it) && ['w', 'h'].includes(f) && v === it[f]) return toast('沒有改。');
    if (it.tile && f === 'w' && v === it.w) return toast('凸出照舊。點黃色的「最高」「最低」，改磁磚貼到多高。');
    const aw = items.some(i => i.ac || i.pipe) ? acMsgs() : null;
    const cb = tryEdit(it, () => {
      if (f === 'yt') it.y = H - it.h - v;
      else if (f === 'xr') it.x = env.RW - it.w - v;
      else if (f === 'w') { const r = env.room && it.x + it.w === env.RW; it.w = v;
        it.x = r ? env.RW - v : Math.min(maxX(v), it.x); }
      else if (f === 'h') { const t = env.room && it.y + it.h === H && !(it.tile && it.y === 0); it.h = v;
        it.y = t ? H - v : Math.min(H - v, it.y); }
      else it[f] = v;
    }); if (cb) { zoomTo(it, true); return toast(clashMsg(cb)); }
    if (it.tile && !(it.lo > 0 && it.lo < it.h)) delete it.lo;  /* 最高改到最低以下：當成一樣高 */
    if (it.ac) acSide(it);
    zoomTo(it, true); toast(aw && acNote(aw) || (it.tile && f === 'w' ? '改好了。點黃色的「最高」「最低」，改磁磚貼到多高。' : '改好了。'), true); }, () => { if (W() !== w0) zoomTo(it, true); else if (back) go(back, true); }, {
      check, note: it.stud || !min ? v => [range, v < min || v > max] : null, maxDigits: Math.max(5, String(Math.floor(max)).length),
      /* 做木作的人不知道磁磚規格：現場是拿角材靠著磁磚、量它和牆之間的縫。照這個量法問，不問磁磚厚度 */
      top: it.tile && f === 'w' ? '<p class="sd-help kp-help">不用知道磁磚多厚。拿角材貼著磁磚往上靠，量角材和 RC 牆中間的縫，填那個數字。</p>' : '', cls: it.tile && f === 'w' ? 'kt' : 'material-kp' });
  const w0 = W(); back = liftAbove(sx(it.x + it.w / 2), sy(it.y + it.h / 2));
}

/* 板子在剖面上多長：先選整片規格、剖面上是長邊還是短邊，再打要裁成多少 */
function cutBoard(it) {
  let spec = specOf(it), edge = edgeOf(it), draft = boardLen(it); const m = matOf(it.k);
  const edges = () => { const S = SPECS[spec]; return [[S.long, `<small>長邊${edge === 'long' ? ' ✓' : ''}</small>${fmt(S.long)}`],
    [S.short, `<small>短邊${edge === 'short' ? ' ✓' : ''}</small>${fmt(S.short)}`]]; };
  const specRow = () => `<div class="spec" role="group" aria-label="整片規格"><span>整片</span>${Object.keys(SPECS).map(k =>
    `<button class="btn" type="button" data-spec="${k}" aria-pressed="${k === spec}">${SPECS[k].name}</button>`).join('')}</div>`;
  const ext = { top: specRow(), cls: 'material-kp kspec',
    note: n => { draft = n; return cutNote(spec, n, '<br>', edge); },
    check: n => { draft = n; return boardLenError(it, n, spec, edge); },
    click: e => { const b = e.target.closest('[data-spec]'), p = e.target.closest('[data-p]');
      if (p) { const next = +p.dataset.p === SPECS[spec].short ? 'short' : 'long';
        /* 換邊保留裁長；再點已選取的邊，才明確恢復成整邊。 */
        const keep = next !== edge && draft !== SPECS[spec][edge]; edge = next;
        ext.set(keep ? draft : +p.dataset.p, edges()); ext.redraw(); return true; }
      if (!b) return false; const full = draft === SPECS[spec][edge]; spec = b.dataset.spec;
      sheet.querySelector('.spec').outerHTML = specRow();
      /* 只有完整原板邊才隨規格換長度；已輸入的裁切值保留，過長時讓使用者修正。 */
      ext.set(full ? SPECS[spec][edge] : null, edges()); ext.redraw(); return true; } };
  let back = null; const w0 = W();
  keypad(`${m.name}：單片要裁多長？`, boardLen(it), edges(), v => { if (!items.includes(it)) return;
    if (v === boardLen(it) && spec === specOf(it) && edge === edgeOf(it)) return toast('沒有改。');
    const cb = tryEdit(it, () => { it.spec = spec; it.edge = edge; setBoardLen(it, v); }); zoomTo(it, true); if (cb) return toast(clashMsg(cb));
    toast(v === SPECS[spec][edge] ? `改成整片的${edge === 'long' ? '長邊' : '短邊'} ${fmt(v)}。` : `裁成 ${fmt(v)}。`, true); },
    () => { if (W() !== w0) zoomTo(it, true); else if (back) go(back, true); }, ext);
  back = liftAbove(sx(it.x + it.w / 2), sy(it.y + it.h / 2));
}
/* 一件代表一片原板的剖面；裁短後仍記住選用的原板邊。 */
function cutNote(spec, n, br, edge = 'long') { const S = SPECS[spec], f = S[edge], name = edge === 'long' ? '長邊' : '短邊';
  if (n > f) return [`超過單片${name}上限 ${fmt(f)} mm${br}請改長度或切換原板規格／邊`, true];
  return n === f ? [`單片${S.name}的${name} ${fmt(f)}`] : [`${S.name}${name} ${fmt(f)}${br}裁掉 ${fmt(f - n)}`]; }
/* 選著的板子：長度方向沒有貼著牆、天花、地板的那一端，有一個可以拖的把手 */
function lenHandles(it) {
  if (!isBoard(it) || it.fixed || mode) return [];
  const r = [];
  if (it.w > it.h) { const cy = sy(it.y + it.h / 2);
    if (!onL(it)) r.push({ end: 'a', hz: true, x: sx(it.x) - 18, y: cy });
    if (!onR(it)) r.push({ end: 'b', hz: true, x: sx(it.x + it.w) + 18, y: cy }); }
  else { const cx = sx(it.x + it.w / 2);
    if (it.y > 0) r.push({ end: 'a', hz: false, x: cx, y: sy(it.y) + 18 });
    if (!onT(it)) r.push({ end: 'b', hz: false, x: cx, y: sy(it.y + it.h) - 18 }); }
  return r;
}
const handleSvg = h => { const { x, y } = h, a = h.hz ? `M${x - 7} ${y}h14M${x - 3.5} ${y - 4}l-3.5 4 3.5 4M${x + 3.5} ${y -
  4}l3.5 4-3.5 4` : `M${x} ${y - 7}v14M${x - 4} ${y - 3.5}l4-3.5 4 3.5M${x - 4} ${y + 3.5}l4 3.5 4-3.5`;
  const t = h.hz ? `M${x + (h.end === 'a' ? 15 : -15)} ${y}H${x + (h.end === 'a' ? 18 : -18)}` : `M${x} ${y + (h.end === 'a' ? -15 :
    15)}V${y + (h.end === 'a' ? -18 : 18)}`;
  return `<path d="${t}" stroke="#1f5fe0" stroke-width="3"/><circle cx="${x}" cy="${
    y}" r="15" fill="#fff" stroke="#1f5fe0" stroke-width="3"/><path d="${
    a}" fill="none" stroke="#1f5fe0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`; };
/* 選到板子時，可以拖的那一端在畫面外：畫面移一點，讓把手按得到（倍率不變） */
function revealHandles(it) { const hs = lenHandles(it); if (!hs.length) return false;
  const ls = LS(), x0 = 34, x1 = W() - 34, y0 = ls ? 50 : 70, y1 = VH() - (ls ? 90 : 50); let dx = 0, dy = 0;
  for (const h of hs) { if (h.x > x1) dx = Math.min(dx, x1 - h.x); if (h.x < x0) dx = Math.max(dx, x0 - h.x);
    if (h.y > y1) dy = Math.min(dy, y1 - h.y); if (h.y < y0) dy = Math.max(dy, y0 - h.y); }
  if (!dx && !dy) return false;
  /* 牆快出畫面時會自動收回來（tidy）：要移就移到牆確實出畫面，不然又被拉回去 */
  const L = view.ox + dx, R = view.ox + dx + env.RW * view.s, T = view.oy + dy - H * view.s;
  if (dx < 0 && L > -72 && L < EDGE) dx = -72 - view.ox; if (dx > 0 && env.room && R < W() + 72 && R > W() - EDGE) dx = W() + 72 -
    env.RW * view.s - view.ox;
  if (dy > 0 && env.room && T > -72 && T < EDGE) dy = -72 + H * view.s - view.oy;
  go({ s: view.s, ox: view.ox + dx, oy: view.oy + dy }, true); return true; }
function hitHandle(p) { const it = items.find(i => i.id === sel); if (!it) return null;
  for (const h of lenHandles(it)) if (Math.hypot(h.x - p.x, h.y - p.y) < 28) return Object.assign({ it }, h); return null; }
/* 拖把手：那一端跟著手指走，另一端不動。d＝手指沿長度方向移動的毫米（往右、往上為正）。
   靠近牆、別的材料的邊、完成面線、整片長邊或短邊會吸過去；其他時候每 10mm 一格 */
function dragLen(gg, d) {
  const it = gg.hd.it, i0 = gg.i0, hz = gg.hd.hz, a = gg.hd.end === 'a', len0 = hz ? i0.w : i0.h, tol = 14 / view.s;
  if (!gg.stockEdge) gg.stockEdge = edgeOf(it); const limit = boardLimit(it, specOf(it), gg.stockEdge);
  if (len0 > limit) { gg.len = len0; gg.lenError = `這片原有長度 ${fmt(len0)} mm 超過原板上限 ${fmt(limit)} mm，已保留原圖。請點「裁長度」選規格並輸入尺寸。`; return; }
  const fixedE = hz ? (a ? i0.x + i0.w : i0.x) : (a ? i0.y + i0.h : i0.y), sign = a ? -1 : 1, max = hz ? (env.room ? env.RW : 1e5) : H;
  const allowed = Math.min(limit, sign > 0 ? max - fixedE : fixedE), min = Math.min(Math.max(20, Math.floor(boardThk(it)) + 1), allowed);
  if (len0 > allowed) { gg.len = len0; gg.lenError = '這片原本已超出房間，已保留原圖。請先移動材料，或點「裁長度」輸入尺寸。'; return; }
  const raw = fixedE + sign * Math.max(min, Math.min(allowed, len0 + (a ? -d : d))), S = SPECS[specOf(it)], cand = [0, max, fixedE +
    sign * S.long, fixedE + sign * S.short];
  for (const b of items) if (b !== it) cand.push(...(hz ? [b.x, b.x + b.w] : [b.y, b.y + b.h]));
  for (const l of lines) for (const q of l.pts) cand.push(hz ? q[0] : q[1]);
  let best = null, bd = tol;
  for (const c of studMids(it, hz)) { const q = Math.abs(c - raw), k = Math.max(0, q - 6 / view.s);  /* 角材中心：下一片也吃得到一半 */
    if (sign * (c - fixedE) >= min && sign * (c - fixedE) <= allowed && q < tol && k < bd) { bd = k; best = c; } }
  for (const c of cand) if (sign * (c - fixedE) >= min && sign * (c - fixedE) <= allowed && (Math.abs(c - raw) <
    bd || best != null && Math.abs(c - best) === 0.5)) { bd = Math.min(bd, Math.abs(c - raw)); best = c; }
  const e = best != null ? best : fixedE + sign * Math.max(min, Math.min(allowed, Math.round(sign * (raw - fixedE) / 10) * 10));
  /* 不能伸進別的材料：那一端停在它的面上 */
  let lim = e; for (const b of items) { if (b === it || hit2(b, i0.x, i0.y, i0.w, i0.h)) continue; const cross = hz ? b.y < i0.y + i0.h &&
    b.y + b.h > i0.y : b.x < i0.x + i0.w && b.x + b.w > i0.x; if (!cross) continue;
    const near = hz ? b.x : b.y, far = hz ? b.x + b.w : b.y + b.h; if (sign > 0 && near >= fixedE && near < lim) lim = near;
      if (sign < 0 && far <= fixedE && far > lim) lim = far; }
  const len2 = Math.max(1, Math.min(allowed, Math.round(sign * (lim - fixedE))));
  if (hz) { it.w = len2; it.x = a ? fixedE - len2 : fixedE; } else { it.h = len2; it.y = a ? fixedE - len2 : fixedE; }
  gg.len = len2;
}

/* 換原板邊只改可用上限，整片才跟著換長度。 */
function swapEdge(it) { if (!items.includes(it)) return; const spec = specOf(it), edge = edgeOf(it) === 'long' ? 'short' : 'long', to =
  boardLen(it) === boardLimit(it) ? SPECS[spec][edge] : boardLen(it), why = boardLenError(it, to, spec, edge);
  if (why) return toast(why);
  const cb = tryEdit(it, () => { it.spec = spec; it.edge = edge; setBoardLen(it, to); }); zoomTo(it, true); if (cb) return toast(clashMsg(
    cb)); toast(`換成${edge === 'long' ? '長邊' : '短邊'}，${to === SPECS[spec][edge] ? '整邊' : '保留裁長'} ${fmt(to)} mm。`, true); }

/* GZ-MOBILE:END section-editing */
