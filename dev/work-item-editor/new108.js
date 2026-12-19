/* ── 108. 固定點、備忘、尺寸線跟著料走；刪掉模數橫撐就解除連動；板材裁片合併算張數；房間讀回來；整組旋轉 ── */

/* 108a. 某個點在不在這支料（或這片板）身上，容許 2mm */
function ownBox(kind, d, pose) {
  const P = pose || d, h = kind === 'wood' ? [d.length / 2 + 2, d.h / 2 + 2, d.w / 2 + 2] : [d.w / 2 + 2, d.h / 2 + 2, d.d / 2 + 2], inv = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(P.rot || [0, 0, 0]))).invert(), v = new THREE.Vector3();
  return (p) => { v.set(p[0] - P.pos[0], p[1] - P.pos[1], p[2] - P.pos[2]).applyQuaternion(inv); return Math.abs(v.x) <= h[0] && Math.abs(v.y) <= h[1] && Math.abs(v.z) <= h[2]; };
}
/* 從舊的位置方向換到新的位置方向 */
function poseT(a, b) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(b.rot || [0, 0, 0]))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a.rot || [0, 0, 0]))).invert());
  const T = (p) => { const v = new THREE.Vector3(p[0] - a.pos[0], p[1] - a.pos[1], p[2] - a.pos[2]).applyQuaternion(q); return [r10(b.pos[0] + v.x), r10(b.pos[1] + v.y), r10(b.pos[2] + v.z)]; };
  T.dir = (n) => { const v = new THREE.Vector3(...n).applyQuaternion(q); return [v.x, v.y, v.z]; }; return T;
}
/* 動手之前記下每支料的位置，存檔時看哪些料動了，把釘在它身上的固定點、備忘、尺寸線端點一起帶過去。拖曳、方向鍵、輸入座標、旋轉、貼齊都走這裡 */
let ownCap = null;
const ownDims = (k, d) => k === 'wood' ? [d.length, d.h, d.w] : [d.w, d.h, d.d], ownSame = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.02);
function ownCatch(item) {
  if (!item || !(item.fasteners.length + (item.notes || []).length + (item.dims || []).length)) return null; const P = new Map(), rec = (k, id, d) => P.set(k + id, { pos: [...d.pos], rot: [...(d.rot || [0, 0, 0])], dm: ownDims(k, d) });
  item.assemblyItems.forEach(d => rec('wood', d.instanceId, d)); item.extraLayers.forEach(d => rec('layer', d.id, d));
  return { item, P, F: new Map(item.fasteners.map(f => [f.id, [...f.pos]])), N: new Map((item.notes || []).map(n => [n.id, Array.isArray(n.pos) ? [...n.pos] : null])), D: new Map((item.dims || []).map(d => [d.id, [[...d.a], [...d.b]]])) };
}
function ownFollow() {
  const c = ownCap; if (!c) return 0; if (typeof gzCopy !== 'undefined' && gzCopy?.on) return 0; ownCap = null; const item = getCurrentItem(); if (item !== c.item) return 0; let n = 0; const mv = [];
  const look = (k, id, d) => { const o = c.P.get(k + id); if (!o || !ownSame(o.dm, ownDims(k, d)) || (ownSame(o.pos, d.pos) && ownSame(o.rot, d.rot || [0, 0, 0]))) return; mv.push({ on: ownBox(k, d, o), T: poseT(o, d) }); };
  item.assemblyItems.forEach(d => look('wood', d.instanceId, d)); item.extraLayers.forEach(d => look('layer', d.id, d)); if (!mv.length) return 0;
  item.fasteners.forEach(f => { const o = c.F.get(f.id); if (!o || !ownSame(o, f.pos)) return; const m = mv.find(x => x.on(o)); if (!m) return; f.pos = m.T(o); if (Array.isArray(f.n)) f.n = m.T.dir(f.n); n++; });
  (item.notes || []).forEach(t => { const o = c.N.get(t.id); if (!o || !ownSame(o, t.pos)) return; const m = mv.find(x => x.on(o)); if (m) { t.pos = m.T(o); n++; } });
  (item.dims || []).forEach(d => { const o = c.D.get(d.id); if (!o) return; ['a', 'b'].forEach((k, i) => { if (!ownSame(o[i], d[k])) return; const m = mv.find(x => x.on(o[i])); if (m) { d[k] = m.T(o[i]); n++; } }); });
  return n;
}
{ const _p = pushUndoSnapshot; pushUndoSnapshot = function (l) { _p(l); try { ownCap = ownCatch(getCurrentItem()); } catch { ownCap = null; } };
  const _s = saveLibraryToStorage; saveLibraryToStorage = function () { let n = 0; try { n = ownFollow(); } catch (e) { console.error(e); } const r = _s(); if (n) queueMicrotask(() => { if (appState.viewMode === 'edit' && appState.editStep === 3 && !transformControls.dragging && !bodyDrag) buildEditScene(false); }); return r; };
  const _u = performUndo; performUndo = function () { ownCap = null; _u(); }; const _r = performRedo; performRedo = function () { ownCap = null; _r(); }; }

/* 108b. 刪掉自動排列裡的料：那一組改成不再自動排，其他料留在原位（不然刪掉的會自己長回來） */
function ruleDrop(item, refs) {
  const R = item.modRules || []; if (!R.length) return 0; const w = new Set(refs.filter(r => r.kind === 'wood').map(r => r.id)), l = new Set(refs.filter(r => r.kind === 'layer').map(r => r.id)), key = (r) => r.first + '|' + r.last;
  const hit = new Set(R.filter(r => !w.has(r.first) && !w.has(r.last) && ((r.mids || []).some(i => w.has(i)) || (r.blockIds || []).some(i => w.has(i)) || (r.layerIds || []).some(i => l.has(i)))).map(key)); if (hit.size) item.modRules = R.filter(r => !hit.has(key(r))); return hit.size;
}
deleteSelectedObjects = function () {
  const sel = [...appState.selectedObjs]; if (!sel.length) return; const item = getCurrentItem(); pushUndoSnapshot(`移除 ${sel.length} 個物件`); const un = ruleDrop(item, sel), K = new Set(sel.map(r => r.kind + r.id)), gone = [], stay = [];
  item.assemblyItems.forEach(d => (K.has('wood' + d.instanceId) ? gone : stay).push(['wood', d])); item.extraLayers.forEach(d => (K.has('layer' + d.id) ? gone : stay).push(['layer', d]));
  const gb = gone.map(([k, d]) => ownBox(k, d)), lost = (p) => gb.some(b => b(p)) && !stay.some(([k, d]) => ownBox(k, d)(p)); let nf = 0;
  item.fasteners = item.fasteners.filter(f => { if (K.has('fastener' + f.id)) return false; if (!gb.length || !lost(f.pos)) return true; nf++; return false; }); if (Array.isArray(item.dims) && gb.length) item.dims = item.dims.filter(d => !lost(d.a) && !lost(d.b));
  item.assemblyItems = item.assemblyItems.filter(d => !K.has('wood' + d.instanceId)); item.extraLayers = item.extraLayers.filter(d => !K.has('layer' + d.id)); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false);
  const t = [nf && `連同上面的 ${nf} 個固定點`, un && '這一排改成不再自動排列，其他料留在原位'].filter(Boolean).join('；'); if (byTouch() || t) showToast(`已移除 ${sel.length} 件${t ? '；' + t : ''}`);
};
duplicateSelectedObjects = function () {
  if (!appState.selectedObjs.length) return; const item = getCurrentItem(), err = checkWoodStockForCopies(item, appState.selectedObjs, 1); if (err) return showToast(err, 'error'); pushUndoSnapshot('複製選取物件');
  const made = cloneMoved(item, appState.selectedObjs.map(r => ({ r, d: getObjectData(item, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + 60, x.d.pos[1], x.d.pos[2] + 60] }))); appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); showToast(`已複製 ${made.length} 件`);
};

/* 108c. 板材用量：裁成小片的，拼得進同一張原板就算同一張（鋸路 3mm） */
const PACK_K = 3, shPackMemo = new Map();
function sheetPack(W, H, list) {
  const sheets = []; [...list].sort((a, b) => b[0] * b[1] - a[0] * a[1]).forEach(([a, b]) => {
    let best = null; sheets.forEach((s, si) => s.forEach((r, ri) => [[a, b], [b, a]].forEach(([w, h]) => { if (w > r[0] + 0.05 || h > r[1] + 0.05) return; const k = Math.min(r[0] - w, r[1] - h); if (!best || k < best.k) best = { k, si, ri, w, h }; })));
    if (!best) { sheets.push([[W, H]]); const t = a <= W + 0.05 && b <= H + 0.05; best = { si: sheets.length - 1, ri: 0, w: t ? a : b, h: t ? b : a }; }
    const s = sheets[best.si], [rw, rh] = s.splice(best.ri, 1)[0], lw = rw - best.w - PACK_K, lh = rh - best.h - PACK_K, cut = lw < lh ? [[lw, best.h], [rw, lh]] : [[lw, rh], [best.w, lh]]; cut.forEach(r => { if (r[0] > 10 && r[1] > 10) s.push(r); });
  }); return sheets.length;
}
function stockPieces(item, id) { return item.extraLayers.filter(l => l.stockId === id).length; }
stockUsed = function (item, id) {
  const L = item.extraLayers.filter(l => l.stockId === id), st = (item.stock || []).find(x => x.id === id); if (!st || L.length < 2) return L.length; const S = [st.w, st.h, st.d].sort((a, b) => a - b); let full = 0; const small = [];
  L.forEach(l => { const d = [l.w, l.h, l.d].sort((a, b) => a - b); if (Math.abs(d[0] - S[0]) > 0.05 || d[2] > S[2] + 0.05 || d[1] > S[1] + 0.05 || (d[1] > S[1] - 10 && d[2] > S[2] - 10)) full++; else small.push([d[1], d[2]]); }); if (small.length < 2) return full + small.length;
  const key = S.join() + '|' + small.map(x => x.join('x')).sort().join(); let n = shPackMemo.get(key); if (n === undefined) { n = sheetPack(S[1], S[2], small); if (shPackMemo.size > 60) shPackMemo.clear(); shPackMemo.set(key, n); } return full + n;
};

/* 108d. 已經建好的房間：尺寸、有哪幾面，直接從現場物件讀回來 */
const RM_NM = { floor: '房間・地板', ceil: '房間・天花樓板', back: '房間・後牆', front: '房間・前牆', left: '房間・左牆', right: '房間・右牆' };
function roomRead(item) {
  const L = (item.site || []).filter(x => x.room), g = (k) => L.find(x => x.name === RM_NM[k]), on = Object.keys(RM_NM).filter(g); if (!on.length) return null; const fl = g('floor') || g('ceil'), fb = g('back') || g('front'), lr = g('left') || g('right'), f = (a, s) => a.pos[s] - a.size[s] / 2, t = (a, s) => a.pos[s] + a.size[s] / 2;
  const x0 = g('left') ? t(g('left'), 0) : (fl || fb) ? f(fl || fb, 0) + SITE_T : null, x1 = g('right') ? f(g('right'), 0) : (fl || fb) ? t(fl || fb, 0) - SITE_T : null, z0 = g('back') ? t(g('back'), 2) : fl ? f(fl, 2) + SITE_T : lr ? f(lr, 2) : null, z1 = g('front') ? f(g('front'), 2) : fl ? t(fl, 2) - SITE_T : lr ? t(lr, 2) : null, wl = fb || lr, y0 = g('floor') ? t(g('floor'), 1) : wl ? f(wl, 1) : 0, y1 = g('ceil') ? f(g('ceil'), 1) : wl ? t(wl, 1) : y0 + 2600;
  return [x0, x1, z0, z1].some(v => v === null) || x1 - x0 < 100 || z1 - z0 < 100 ? null : { w: r10(x1 - x0), d: r10(z1 - z0), h: r10(y1 - y0), on, x0, z0, y0 };
}
/* 料和現場的關係：陷進去幾件、貼著牆幾件 */
function siteClash(item) {
  const B = (item.site || []).filter(x => !x.hide).map(x => ({ wall: x.size[1] > Math.min(x.size[0], x.size[2]), min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })), hit = new Set(), touch = new Set();
  [...item.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...item.extraLayers.map(l => ({ kind: 'layer', id: l.id }))].forEach(r => { const b = objExtent(item, r); if (!b) return; if (B.some(w => [0, 1, 2].every(k => b.max[k] > w.min[k] + 1.5 && b.min[k] < w.max[k] - 1.5))) hit.add(r.id); if (wTouch(B, b)) touch.add(r.id); }); return { hit, touch };
}
function clashSay(a, b) { const h = [...b.hit].filter(i => !a.hit.has(i)).length, t = [...a.touch].filter(i => !b.touch.has(i) && !b.hit.has(i)).length; return [h && `${h} 件料現在卡在牆或樓板裡`, t && `${t} 件原本貼牆的料現在離開牆了`].filter(Boolean).join('、'); }
/* 單獨加牆、樓板、地板時對齊現有的房間 */
function siteToRoom(item, type) {
  const R = roomBox(item); if (!R) return null; const T = SITE_T; if (type === 'slab' || type === 'floor') return { size: [r10(R.w + T * 2), T, r10(R.d + T * 2)], pos: [r10(R.cx), r10(type === 'slab' ? R.y1 + T / 2 : R.y0 - T / 2), r10(R.cz)] }; if (type !== 'wall') return null;
  const W = (item.site || []).filter(x => !x.hide && x.size[1] > Math.min(x.size[0], x.size[2]) && !/樑|梁|柱/.test(x.name || '')), at = (a, v, s) => W.some(x => Math.abs(x.pos[a] - s * x.size[a] / 2 - v) < 1.5), y = r10(R.y0 + R.h / 2);
  if (!at(2, R.z0, -1)) return { size: [r10(R.w + T * 2), r10(R.h), T], pos: [r10(R.cx), y, r10(R.z0 - T / 2)], at: '後面' }; if (!at(0, R.x0, -1)) return { size: [T, r10(R.h), r10(R.d)], pos: [r10(R.x0 - T / 2), y, r10(R.cz)], at: '左邊' };
  if (!at(0, R.x1, 1)) return { size: [T, r10(R.h), r10(R.d)], pos: [r10(R.x1 + T / 2), y, r10(R.cz)], at: '右邊' }; if (!at(2, R.z1, 1)) return { size: [r10(R.w + T * 2), r10(R.h), T], pos: [r10(R.cx), y, r10(R.z1 + T / 2)], at: '前面' };
  return { size: [r10(R.w), r10(R.h), T], pos: [r10(R.cx), y, r10(R.cz)], at: '中間當隔間' };
}

/* 108e. 放直立的角材時，長度自動量到上面的樓板或料 */
function fgUp() { return fgLast.dir === 2 && !fgLast.rot; }
let fgBusy = false;
function fgUpLen() {
  if (fgBusy || !ghost?.fresh || !fgLast.up || !fgUp()) return; const m = ghost.mesh, raw = fgRaw(), b = wBox(relBox(m)), y0 = b.min[1], L = [...wNow(), ...editContentGroup.children.filter(c => c !== m && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer')).map(c => wBox(relBox(c)))];
  const tops = L.filter(o => o.max[0] > b.min[0] + 1 && o.min[0] < b.max[0] - 1 && o.max[2] > b.min[2] + 1 && o.min[2] < b.max[2] - 1 && o.min[1] > y0 + 20).map(o => o.min[1]); if (!tops.length) return; const len = r10(Math.min(...tops) - y0); if (len < 10 || len > 20000 || len === fgLast.len) return;
  fgBusy = true; try { fgLast.len = len; const n = createBoxMesh(len, raw.h, raw.w, sanitizeColor(raw.color, '#d4a373'), 0.6, 0x475569); n.userData = { fg: 1 }; n.rotation.copy(m.rotation); n.position.set(m.position.x, y0 + len / 2, m.position.z); m.parent?.remove(m); ghost.mesh = n; editContentGroup.add(n); n.updateMatrixWorld(true); fgBarDraw(); } finally { fgBusy = false; }
}
/* 右鍵取消放料時，不要再跳出右鍵選單 */
let fgRC = -1e9; document.addEventListener('contextmenu', (e) => { if (performance.now() - fgRC < 500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* 108f. 多選時用旋轉工具：整組一起轉 */
{ let g = null; const Q = new THREE.Quaternion(), V = new THREE.Vector3();
  transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object; g = null; if (!ev.value || !o || transformControls.mode !== 'rotate' || appState.selectedObjs.length < 2) return; const it = getCurrentItem(); g = { q: o.quaternion.clone().invert(), c: o.position.clone(), L: appState.selectedObjs.map(r => ({ m: relMeshOf(r), d: getObjectData(it, r) })).filter(x => x.m && x.d && x.m !== o).map(x => ({ ...x, p: x.m.position.clone(), q: x.m.quaternion.clone() })) }; });
  transformControls.addEventListener('objectChange', () => { const o = transformControls.object; if (!g || !o || !transformControls.dragging) return; Q.copy(o.quaternion).multiply(g.q); g.L.forEach(x => { V.copy(x.p).sub(g.c).applyQuaternion(Q).add(g.c); x.m.position.copy(V); x.m.quaternion.copy(Q).multiply(x.q); x.d.pos = [r10(V.x), r10(V.y), r10(V.z)]; if (x.d.rot) x.d.rot = [x.m.rotation.x, x.m.rotation.y, x.m.rotation.z]; }); }); }

/* 108g. 複製／移動的方向：左右、前後、上下都算 */
cpDirOf = function (v) { const a = [v.x, v.y, v.z], n = [0, 1, 2].filter(k => Math.abs(a[k]) > 0.01); return n.length > 1 ? null : n.length ? [n[0], Math.sign(a[n[0]])] : [0, 1]; };
cpSetLen = function (v) { const u = cp.u || new THREE.Vector3(1, 0, 0); cp.u = u; cp.vec.copy(u).multiplyScalar(Math.max(0, Math.min(30000, v))); const d = cpDirOf(u); cp.lock = d ? 'xyz'[d[0]] : null; cp.butt = !!d && Math.abs(cp.vec.length() - cpExt(d[0])) < 0.06; cpDraw(); tbSync(); };
cpTouchMove = function (e) { cpMove(e); if (!cp.butt) ['x', 'y', 'z'].forEach(k => { cp.vec[k] = Math.round(cp.vec[k] / 10) * 10; }); if (cp.vec.length() > 0.5) cp.u = cp.vec.clone().normalize(); cpDraw(); tbSync(); };

/* 108h. 畫骨架：高度／前後位置直接點現場的面；套用之後線稿留著，改完再套用可以換掉上次那一份 */
function skLvHtml(plan) {
  const R = roomBox(getCurrentItem()); if (!R) return ''; const b = (t, v, d) => `<button type="button" data-sklv="${v}|${d}">${t}</button>`;
  return `<div class="sk-lv">${plan ? b('地面', r10(R.y0), 'near') + b(`天花（樓板下 200）`, r10(R.y1 - 200), 'near') + b('貼樓板底', r10(R.y1), 'far') : b('貼後牆', r10(R.z0), 'near') + b('貼前牆', r10(R.z1), 'far')}</div>`;
}
skWin.addEventListener('click', (e) => { const b = e.target.closest('[data-sklv]'); if (!b || !skOn()) return; const [v, d] = b.dataset.sklv.split('|'); sk.opts.level = Number(v); sk.opts.depth = d; skSide(); skDraw(); });
const skSig = (d) => JSON.stringify([d.pos, (d.rot || []).map(v => Math.round(v * 1e4)), d.length ?? [d.w, d.h, d.d]]);
/* 上次套用、而且之後沒被改過的料 */
function skDoneLeft(item) { const D = sk?.done; if (!D) return { w: [], l: [], n: 0 }; const w = item.assemblyItems.filter(p => D.w[p.instanceId] && D.w[p.instanceId] === skSig(p)), l = item.extraLayers.filter(p => D.l[p.id] && D.l[p.id] === skSig(p)); return { w, l, n: w.length + l.length }; }
function skDoneHtml() {
  const D = sk.done; if (!D) return ''; const n = skDoneLeft(getCurrentItem()).n; if (!n) return ''; const b = (v, t) => `<label><input type="radio" name="skre" value="${v}" ${(D.re || 'rep') === v ? 'checked' : ''}>${t}</label>`;
  return `<div class="sk-done">這是上次套用的線。改好再按「套用到 3D」時：${b('rep', `換掉上次那 ${n} 件`)}${b('add', '上次的留著，再加一份')}<div style="margin-top:4px">要畫新的，按上面的「清空」。</div></div>`;
}
skWin.addEventListener('change', (e) => { if (e.target.name === 'skre' && sk?.done) { e.stopImmediatePropagation(); sk.done.re = e.target.value; } }, true);
function skDoneDrop(item) {
  const D = sk.done; if (!D || D.re === 'add') return ''; const g = skDoneLeft(item), all = Object.keys(D.w).length + Object.keys(D.l).length; if (!g.n) return ''; const W = new Set(g.w), L = new Set(g.l);
  item.assemblyItems = item.assemblyItems.filter(p => !W.has(p)); item.extraLayers = item.extraLayers.filter(p => !L.has(p)); const use = new Map(); g.w.forEach(p => use.set(p.cutReqId, (use.get(p.cutReqId) || 0) + 1)); use.forEach((n, id) => { const c = item.cutRequests.find(x => x.id === id); if (c) c.qty = Math.max(cutPlaced(item, id), c.qty - n); });
  return `；上次那 ${g.n} 件已換掉${all > g.n ? `，另外 ${all - g.n} 件你改過，留著沒動` : ''}`;
}
function skDoneSet(item, nA, nL) { const w = {}, l = {}; item.assemblyItems.slice(nA).forEach(p => { w[p.instanceId] = skSig(p); }); item.extraLayers.slice(nL).forEach(p => { l[p.id] = skSig(p); }); sk.done = { w, l }; }
