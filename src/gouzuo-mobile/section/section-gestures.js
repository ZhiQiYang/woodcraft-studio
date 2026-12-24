/* GZ-MOBILE:START section-gestures — 剖面手勢與畫面方向 */
/* ---------- 畫布手勢 ---------- */
const pts = new Map(); let g = null, lastTap = 0;
const pos = e => loc(e.clientX, e.clientY);
function hitTest(p) { let best = null, bd2 = 26;
  for (const it of items) { const x0 = sx(it.x), x1 = sx(it.x + it.w), y0 = sy(it.y + it.h), y1 = sy(it.y);
    const dx = Math.max(x0 - p.x, 0, p.x - x1), dy = Math.max(y0 - p.y, 0, p.y - y1), d = Math.hypot(dx, dy) + (it.id === sel ? -6 : 0) +
      (it.stud ? -3 : 0);
    if (d < bd2) { bd2 = d; best = it; } } return best; }
/* 拖動一開始就推了一步復原：拖到一半取消（系統中斷觸控、從數字上拖到一半第二指放下來）要退回原位，那一步也拿掉，重做照舊 */
function gPush(gg) { gg.u = slActiveId != null ? { linked: true } : {
  r: redoStack, s: undoStack.length >= 60 ? undoStack[0] : null }; pushUndo(); }
function gBack(gg) { if (gg.t === 'drag') { gg.hit.x = gg.i0.x; gg.hit.y = gg.i0.y; } else if (gg.t === 'len') Object.assign(gg.hd.it,
  gg.i0); else if (gg.t === 'lpt' && gg.q0) gg.lp.l.pts[gg.lp.i] = gg.q0;
  if (gg.u) { if (gg.u.linked) { slCommit(); punpush(false); } else { undoStack.pop(); if (gg.u.s) undoStack.unshift(gg.u.s);
    redoStack = gg.u.r; } gg.u = null; } syncViews(); }
/* 手指點的地方放一支：點在牆或天花旁邊＝貼上去，不用先填數字；點別的地方＝放在那裡。
   放材料時直接點畫布、在空白處按住不放（stay＝'hold'，畫面不動）都走這裡。放不下回傳 null */
function dropAt(m, p, stay) { const wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s;
    let w = m.w, h = m.h, x = wx - w / 2, y = wy - h / 2, on = ''; const aw = items.some(i => i.ac || i.pipe) ? acMsgs() : null;
    const fL = m.stud ? 0 : Math.max(0, ...items.filter(i => i.stud && onL(i) && !items.some(b => b.stud && b.x + b.w === i.x)).map(i => i.x + i.w));
    const fR = m.stud ? env.RW : Math.min(env.RW, ...items.filter(i => i.stud && onR(i) && !items.some(b => b.stud && b.x === i.x + i.w)).map(i => i.x));
    const fT = m.stud ? H : Math.min(H, ...items.filter(i => i.stud && i.y + i.h === H).map(i => i.y));
    const dL = p.x - sx(fL), dR = env.room ? sx(fR) - p.x : 1e9, dT = env.room ? p.y - sy(fT) : 1e9;
    if (dL < 80 && dL <= dR) { on = 'L'; x = fL; }
    else if (dR < 80) { on = 'R'; x = fR - w; }
    else if (dT < 70) { on = 'T'; if (!m.stud && m.h > m.w) { w = Math.min(m.h, env.RW); h = m.w; x = wx - w / 2; } y = fT - h; }
    const r = snapPos({ w, h, stud: !!m.stud }, x, y, 26, 10); if (on === 'L' || on === 'R') r[0] = x; if (on === 'T') r[1] = y;
    if (env.room && w > env.RW) { w = env.RW; r[0] = 0; }
    const ex = {}; if (w !== m.w) ex.w = w; if (h !== m.h) ex.h = h; if (on !== 'T' && r[1] + h > H) ex.h = H - r[1];
      if (env.room && r[0] + w > env.RW) ex.w = env.RW - r[0];
    const po = pushOut({ w: ex.w || w, h: ex.h || h }, r[0], r[1]); if (!po) { toast('這裡放不下，會壓到別的材料。換個地方點。'); return null; }
    const byRC = items.find(b => b.rc && hit2(b, r[0], r[1], ex.w || w, ex.h || h));
    const it = place(m, po[0], po[1], ex, '', stay); if (!it) return null;
    if ((po[0] !== r[0] || po[1] !==
      r[1]) && byRC && !byRC.ac && !byRC.pipe) on = byRC.tile ? '磁磚' : 'RC';
    toast(aw && acNote(aw) || (stay === 'hold' ? `再放一支${m.name.replace(' ', '')}：${where(it)}。手指不放可以直接拖。` : (on ? `貼上去了：${where(it)}。拖它可以沿著${on === 'T' ? '天花' : on === 'RC' ? ' RC ' : on === '磁磚' ? '磁磚' : '牆'}移動。` : `放好了：${where(it)}。`) + (isBoard(
      it) ? '點黃色長度可以裁切。' : '')), true); return it; }
/* 再放一支：最後放上去的那一種材料（橫放的板子照樣橫放，長度回到整片）。還沒放過就沒有 */
function againMat() { const it = items.filter(i => !i.rc).sort((a, b) => b.id - a.id)[0], m = it && matOf(it.k);
  return !m ? null : m.stud || it.h >= it.w ? m : Object.assign({}, m, { w: m.h, h: m.w, name: m.name + ' 橫放' }); }
/* 在空白的地方按住不放（0.48 秒，手指沒有動）：不用開選單，直接在手指的地方再放一支上次的材料。
   放好以後手指還沒離開：再移動就是拖剛放的那一支（跟放材料算同一步，復原一次就回去）。
   還沒放過材料：打開材料列讓他選 */
const HOLD_MS = 480;
function holdArm(e, p) { if (mode || e.button > 0 || g.hd || g.lp || g.hit && !(g.hit.rc && !g.hit.ac && !g.hit.pipe && g.hit.id !== sel) || hitLine(p)) return;
  const gg = g; setTimeout(() => holdFire(gg), HOLD_MS); }
function holdFire(gg) { if (g !== gg || g.t !== 'tap' || pts.size !== 1 || mode || page !== 'sec' || sheet.style.display === 'flex' ||
  bar.style.display === 'flex') return;
  const p = [...pts.values()][0], m = againMat(); g.t = 'held';
  if (!m) { let first = false; try { first = !localStorage.getItem('gz-hint-bdir'); } catch (er) {}  /* 第一次開材料列有它自己的提示，不要蓋掉 */
    openMaterials(); if (!first) toast('先選一種材料。放過以後，在空白的地方按住不放，就會再放一支一樣的。'); return; }
  const it = dropAt(m, p, 'hold'); if (!it) return;
  try { navigator.vibrate && navigator.vibrate(12); } catch (er) {}
  g.hit = it; g.p0 = p; g.i0 = { x: it.x, y: it.y }; }
/* 開始拖一支材料：貼著牆或天花的先沿著它滑 */
function dragLock(gg, it, dx, dy) { const rt = it.rc ? '' : rcTouch(it); gg.lx = onL(it) || onR(it) || rt === 'v' || !!it.ac && acBack(it); gg.ly = onT(it) && !it.tile || rt === 'h' || it.rc && it.y === 0;
  if (gg.lx && gg.ly) { if (Math.abs(dx) > Math.abs(dy)) gg.lx = false; else gg.ly = false; } }
function sPinch() { const [a, b] = [...pts.values()]; if (g && g.chip && /^(drag|len|lpt)$/.test(g.t)) gBack(g);
  g = { t: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, c0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v0: Object.assign({
    }, view) }; sask(); }
cv.addEventListener('pointerdown', e => { if (chipDown && chipDown.id !== e.pointerId) { const d = chipDown; chipDown = null; sHand(d.id, d.q); }
  cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p); cancelAnimationFrame(anim); hint.style.display = 'none';
  if (pts.size === 1) { g = { t: 'tap', p0: p, v0: Object.assign({}, view), hit: hitTest(p), lp: mode ? null : hitLinePt(p), hd: mode ?
    null : hitHandle(p) }; holdArm(e, p); }
  else if (pts.size === 2) sPinch(); });
cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !g) return; const p = pos(e); pts.set(e.pointerId, p);
  if (g.t === 'pinch' && pts.size >= 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), c = {
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const s = Math.max(0.06, Math.min(3.2, g.v0.s * d / g.d0)), wx = (g.c0.x - g.v0.ox) / g.v0.s, wy = (g.v0.oy - g.c0.y) / g.v0.s;
    view = clampView({ s, ox: c.x - wx * s, oy: c.y + wy * s }); sask(); return; }
  const dx = p.x - g.p0.x, dy = p.y - g.p0.y;
  if (g.t === 'tap' && Math.hypot(dx, dy) > (g.hd ? 4 : 8)) { const it = g.hit;
    if (g.hd) { gPush(g); g.aw = items.some(i => i.ac || i.pipe) ? acMsgs() : null; g.t = 'len'; g.i0 = { x: g.hd.it.x, y: g.hd.it.y, w: g.hd.it.w, h: g.hd.it.h }; }
    else if (g.lp) { gPush(g); g.t = 'lpt'; g.q0 = g.lp.l.pts[g.lp.i].slice(); }
    else if (it && it.id === sel && !it.fixed && !mode) { gPush(g); g.t = 'drag'; g.i0 = { x: it.x, y: it.y }; g.aw = items.some(i => i.ac || i.pipe) ? acMsgs() : null; dragLock(g, it, dx, dy); }
    else g.t = 'pan'; }
  if (g.t === 'held' && g.i0 && Math.hypot(dx, dy) > 8) { g.t = 'drag'; dragLock(g, g.hit, dx, dy); }  /* 按住放出來的那一支：手指沒放開就接著拖 */
  if (g.t === 'lpt') { const l = g.lp.l, i = g.lp.i; l.pts[i] = snapPt((p.x - view.ox) / view.s, (view.oy - p.y) / view.s, l.pts[i - 1],
    l.pts[i + 1]); sask(); }
  if (g.t === 'len') { g.p = p; dragLen(g, g.hd.hz ? dx / view.s : -dy / view.s); sask(); }
  if (g.t === 'pan') { view = clampView({ s: g.v0.s, ox: g.v0.ox + dx, oy: g.v0.oy + dy }); sask(); }
  if (g.t === 'drag') { const it = g.hit, fx = it.tile || g.lx && Math.abs(dx) < 24, fy = g.ly && Math.abs(dy) < 24;  /* 貼著牆或天花時先沿著它滑，拉開超過 24px 才離開 */
    const r = snapPos(it, fx ? g.i0.x : g.i0.x + dx / view.s, fy ? g.i0.y : g.i0.y - dy / view.s, 14, 10); if (fx) r[0] = g.i0.x;
      if (fy) r[1] = g.i0.y; const q = it.tile ? overlaps(it, r[0], r[1], it.w, it.h) ? null : r : it.rc && !it.ac && !it.pipe ? r : pushOut(it, r[0], r[1]); if (q) { it.x = q[0]; it.y = q[1]; } sask(); } });
const up = e => { if (!pts.has(e.pointerId)) return; const p = pts.get(e.pointerId); pts.delete(e.pointerId); const was = g;
  if (pts.size === 0) g = null; else if (was && was.t === 'pinch') { g = { t: 'pan', p0: [...pts.values()][0], v0: Object.assign({
  }, view) }; return; }
  if (!was) return;
  if (e.type === 'pointercancel') { if (/^(drag|len|lpt)$/.test(was.t)) { gBack(was); render(); } return; }  /* 系統把觸控收走：拖到一半的退回原位（跟平面一樣） */
  lastUp = Date.now();
  if (was.t === 'pan' || was.t === 'pinch') { const t = Object.assign({}, view); if (tidy(t)) go(t, true); }  /* 手指放開：快出畫面的牆、天花自動收回來 */
  if (was.t === 'drag') { lastUp = 0; if (was.hit.ac && acSide(was.hit)) render(); toast(was.aw && acNote(was.aw) || where(was.hit) + (seamOf(was.hit) ? '，中心對到板縫，兩邊各吃一半。' : '。'), true); return; }
  if (was.t === 'len') { lastUp = 0; const it = was.hd.it;
    if (was.lenError || ['x', 'y', 'w', 'h'].every(k => it[k] === was.i0[k])) { gBack(was); render(); toast(was.lenError || '沒有改。'); return; }
    it.spec = specOf(it); it.edge = was.stockEdge || edgeOf(it); offFrame(it) ? zoomTo(it, true) : render(
      );  /* 裁短以後板子留在畫面外：重新對準它（連同最近的牆） */  /* 數字本來就在，拖完馬上點它要有反應 */ toast(was.aw && acNote(was.aw) || `長度 ${fmt(was.len)}，${cutNote(it.spec, was.len, '、',
      it.edge)[0]}。點黃色數字可以打準確尺寸。`, true); return; }
  if (was.t === 'tap' && was.hd) return;  /* 只點一下把手：不動 */
  if (was.t === 'lpt') { const q = was.lp.l.pts[was.lp.i]; toast(`這一點：離左牆 ${fmt(q[0])}、離地 ${fmt(q[1])}。`, true); return; }
  if (was.t === 'tap' && mode && mode.t === 'rc') return placeRC(p);
  if (was.t === 'tap' && mode && mode.t === 'tile') return placeTile(p);
  if (was.t === 'tap' && mode && mode.t === 'ac') return placeAC(p);
  if (was.t === 'tap' && mode && mode.t === 'pipe') return placePipe(p);
  if (was.t === 'tap' && mode && mode.t === 'line') { const prev = mode.pts[mode.pts.length - 1], r = snapPt((p.x - view.ox) / view.s, (
    view.oy - p.y) / view.s, prev);
    if (!prev || r[0] !== prev[0] || r[1] !== prev[1]) { mode.pts.push(r); lineBar(); render(); } return; }
  if (was.t !== 'tap') return;
  if (mode && (mode.t === 'free' || mode.t === 'pins')) return dropAt(mode.mat, p, mode.near ? 'near' : undefined);
  if (mode) return;
  const now = Date.now();
  const lh = hitLine(p), ln = lh && (!was.hit || sel === was.hit.id) ? lh : null;  /* 線和材料疊在一起：第一下選材料，再點一下換選線 */
  if (ln) { selL = ln.id; sel = null; render(); }
  else if (was.hit) { sel = was.hit.id; selL = null; const it = was.hit; if (Math.max(it.w, it.stud ? it.h : 0) * view.s < 34) zoomTo(it,
    true); else if (!revealHandles(it)) render(); }
  else { if (sel != null || selL != null) { sel = null; selL = null; render(); } else if (now - lastTap < 320) fitHome(true); lastTap = now; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerup', () => autoMenu()); cv.addEventListener('pointercancel', () => autoMenu());
cv.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e), k = Math.exp(-e.deltaY * 0.0015), s = Math.max(0.06, Math.min(
  3.2, view.s * k)), wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s; view = clampView({ s, ox: p.x - wx * s, oy: p.y + wy *
  s }); render(); clearTimeout(wheelT); wheelT = setTimeout(() => { const t = Object.assign({}, view); if (tidy(t)) go(t, true); }, 350);
  }, { passive: false });
let wheelT = 0;
/* ---------- 畫面方向 ---------- */
/* 三種：跟著手機轉（auto）、固定直的（p）、固定橫的（l）。
   固定的方向和手機現在的方向不一樣時，把整個介面轉 90 度——手機鎖著直向也能用橫式，躺著用也不會自己翻過去。 */
let orient = 'auto', orientTmp = null;  /* orientTmp：打字的時候暫時跟著手機（鍵盤是照手機的方向跳出來的），收起抽屜就換回來 */
try { const o = localStorage.getItem('gz-orient'); if (o === 'p' || o === 'l') orient = o; } catch (e) {}
function applyLayout() {
  /* 觸控的平板（iPad）：跟手機一樣用整個螢幕，橫拿用橫放的版面。只有用滑鼠的電腦才放在手機外框裡預覽 */
  const vw = innerWidth, vh = innerHeight, tab = Math.min(vw, vh) >= 560 && matchMedia('(pointer:coarse)').matches, phone = Math.min(vw,
    vh) < 560 || tab, natural = vw > vh && vw >= 560 ? 'l' : 'p';
  app.classList.toggle('tab', tab);
  const o = orientTmp || orient, want = o === 'auto' ? (phone ? natural : 'p') : o, st = app.style;
  for (const k of ['position', 'left', 'top', 'width', 'height', 'transform', 'transformOrigin', 'borderRadius']) st[k] = '';
  rot = 0;
  if (!phone) { if (want === 'l') { st.width = Math.min(844, vw - 40) + 'px'; st.height = Math.min(390, vh - 40) + 'px'; } }  /* 電腦上預覽：外框換成橫的手機 */
  else if (want !== natural && (want === 'l' ? vh > vw : vw > vh)) {
    const ang = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle :
      typeof window.orientation === 'number' ? (window.orientation + 360) % 360 : 90;
    rot = want === 'l' ? 90 : ang === 270 ? 90 : -90;
    st.position = 'fixed'; st.width = vh + 'px'; st.height = vw + 'px'; st.transformOrigin = '0 0'; st.borderRadius = '0';
    st.left = rot === 90 ? vw + 'px' : '0'; st.top = rot === 90 ? '0' : vh + 'px'; st.transform = `rotate(${rot}deg)`;
  }
  lsOn = want === 'l' && app.clientWidth > app.clientHeight; app.classList.toggle('ls', lsOn);
  for (const el of [cv, ov]) { el.style.width = W() + 'px'; el.style.height = VH() + 'px'; }
  railFit(); planEl.style.width = W() + 'px'; planEl.style.height = VH() + 'px';
}
function openOrient() {
  const opt = [['auto', 'phoneA', '跟著手機轉', '手機轉橫，畫面就跟著轉橫'], ['p', 'phoneP', '固定直的', '手機怎麼轉，畫面都是直的'], ['l', 'phoneL', '固定橫的', '手機怎麼轉，畫面都是橫的']];
  openSheet('畫面方向', `<div class="opts">${opt.map(o => `<button class="btn opt" type="button" data-o="${o[0]}" aria-pressed="${orient ===
    o[0]}">${ic(o[1])}<span><b>${o[2]}</b><small>${o[3]}</small></span></button>`).join('')}</div>`);
  sheet.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; orient = b.dataset.o; try {
    localStorage.setItem('gz-orient', orient); } catch (er) {}
    closeSheet(true); relayout();
    toast(orient === 'auto' ? '畫面會跟著手機轉。' : orient === 'l' ? (rot ? '固定成橫的了。把手機橫著拿。' : '固定成橫的了。') : rot ? '固定成直的了。把手機直著拿。' : '固定成直的了。'); };
}
/* 轉手機、視窗變大小、換方向：換版面，原本看整個房間就重新放好，否則重新對準正在看的東西 */
let lw = 0, lh = 0;
function relayout() { applyLayout(); if (page === 'plan') return pRelayout(); const w = W(), h = VH(); if (w === lw && h === lh) return;
  const home = atHome(), whole = view.ox >= 0 && view.ox + env.RW * view.s <= lw && view.oy - H * view.s >= 0 && view.oy <= lh;
  const cx = (lw / 2 - view.ox) / view.s, cy = (view.oy - lh / 2) / view.s, first = !lw;
  lw = w; lh = h; placeBall(false); if (first) return;
  if (menuOpen()) closeMenu();
  const it = items.find(i => i.id === sel), open = sheet.style.display === 'flex';
  if (open && sheet.firstElementChild && sheet.firstElementChild._sdid != null) sdFocus(items.find(i => i.id === sheet.firstElementChild._sdid));
  else if (open && sheet.classList.contains('compact')) fitWork(false, sheetInset(sheet.offsetHeight + 34));       /* 材料列開著：整面牆重新放到它旁邊 */
  else if (it && !mode) { zoomTo(it, false); if (open) liftAbove(sx(it.x + it.w / 2), sy(it.y + it.h / 2)); }  /* 選著一個材料：重新對準它，不被抽屜蓋住 */
  else if (home && !mode && !open) fitHome(false, homeV.restored);
  else if (whole && !mode && !open) fitAll(false);
  else go({ s: view.s, ox: w / 2 - cx * view.s, oy: h / 2 + cy * view.s }, false); }
addEventListener('orientationchange', () => setTimeout(relayout, 60));
addEventListener('resize', relayout);
addEventListener('keydown', e => { if (kpKey && sheet.style.display === 'flex' && kpKey(e)) return; if (app.classList.contains('pg-elev')) return elKey(e);
  if (page === 'plan') { pKey(e);
  return; } if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && e.key !== 'Escape') return;  /* 在打字的框裡：復原、重做是框裡的字 */ if (
  e.key === 'Escape') { if (sheet.style.display === 'flex') closeSheet(); else if (menuOpen()) dismissMenu(); else if (mode) cancelMode();
  } const k = e.key.toLowerCase(); if ((e.ctrlKey || e.metaKey) && (k === 'y' || k === 'z' && e.shiftKey)) { e.preventDefault(); doRedo();
  } else if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); doUndo(); } });

/* 換圖鍵（兩頁共用的工具列鍵）：上面是現在這頁，下面「換圖 ›」；點了選剖面、平面、立面 */
function pageKey() { const p = page === 'plan'; vPage.innerHTML = `<b>${p ? '平面' : '剖面'}</b><small>換圖›</small>`;
  vPage.setAttribute('aria-label', `現在是${p ? '平面' : '剖面'}圖，點一下選要看剖面、平面還是立面`); vPage.setAttribute('aria-haspopup', 'dialog'); }
/* GZ-MOBILE:END section-gestures */
