/* GZ-MOBILE:START section-state — 剖面狀態、歷史與碰撞 */
/* ---------- 狀態 ---------- */
let items = [], sel = null, nextId = 1, undoStack = [], redoStack = [];
let sdDepth = null;          // 未連平面的剖面深度；null 表示尚未設定，不寫入舊檔。
let mtSourceId = null;       // 這張剖面來自哪個我的範本；跟著各張剖面與復原紀錄，不放進範本內容。
let mtRoomBounds = false;    // 連動範本可能比舊剖面寬度界限窄／長；來源改名、刪除或換內建後，尺寸仍要讀得回來。
let lines = [], selL = null;  /* 完成面線：折線，點是 [離左牆, 離地] */
const LC = '#6b3fa0';
let lastUp = 0;
let mode = null;            // null | {t:'pins',mat,cands} | {t:'free',mat} | {t:'repeat',sp}
let view = { s: 0.22, ox: 80, oy: 700 }, anim = 0;
const dock = $('#dock');
/* 剖面也會存（gz-sec）：畫一次就排一次，停 400ms 才寫；內容跟上次寫的一樣就不寫 */
const SKEY = 'gz-sec';
const sCore = () => JSON.stringify(slActiveId != null && slLegacy ? slLegacy : slState());
let sLast = null, sRaw = null, sRev = 0, sT = 0, sRO = false;
/* 畫布的大小：整個畫面扣掉底部工具列（橫放時是右邊那一條） */
const W = () => app.clientWidth - (lsOn ? dock.offsetWidth : 0), VH = () => app.clientHeight - (lsOn ? 0 : dock.offsetHeight);
/* 手機橫放：高度不到 560、寬比高大 */
let lsOn = false, rot = 0;  /* 由 applyLayout() 決定：現在是不是橫式版面、整個介面有沒有被轉 90 度 */
const LS = () => lsOn;
const sx = x => view.ox + x * view.s, sy = y => view.oy - y * view.s;
const snapshot = () => JSON.stringify(slState());
const pushUndo = () => { if (slActiveId != null) return ppush(); undoStack.push(snapshot()); if (undoStack.length > 60) undoStack.shift(); redoStack = []; };
const restore = (u, msg) => { if (menuOpen()) closeMenu(true); if (sheet.style.display === 'flex') closeSheet(true);  /* 選單、抽屜是給復原以前的狀態用的：先默默收起來 */
  const before = new Map(items.map(it => [it.id, it]));
  const ch = u.RW !== env.RW || u.H !== H; items = u.items; lines = u.lines || []; nextId = Math.max(Number.isSafeInteger(u.nextId) ?
    u.nextId : 1, ...items.concat(lines).map(i => i.id + 1)); selL = null; env.RW = u.RW; H = u.H;
    sdDepth = Number.isFinite(u.depth) && u.depth >= 10 && u.depth <= 2e6 ? u.depth : null;
    mtSourceId = typeof u.templateId === 'string' && u.templateId ? u.templateId : null;
    mtRoomBounds = u.templateRoom === true; sel = null; mode = null; hideBar();
    /* 旋轉、裁板、移動、刪除後復原，原本的視角可能只剩薄板的一角。純設定變更則保持視角。 */
    const changed = items.filter(it => { const old = before.get(it.id);
      return !old || old.x !== it.x || old.y !== it.y || old.w !== it.w || old.h !== it.h; });
    if (ch) fitAll(true);
    else if (changed.length === 1) zoomTo(changed[0], true);
    else if (changed.length) fitItems(true);
    else render();
    toast(msg); };
const doUndo = () => { if (slActiveId != null) return pUndo(); if (!undoStack.length) return toast(
  '沒有可以復原的了。'); redoStack.push(snapshot()); restore(JSON.parse(undoStack.pop()), '已復原上一步。'); };
const doRedo = () => { if (slActiveId != null) return pRedo(); if (!redoStack.length) return toast(
  '沒有可以重做的了。'); undoStack.push(snapshot()); restore(JSON.parse(redoStack.pop()), '已重做。'); };
const mk = (mat, x, y, extra) => Object.assign({ id: nextId++, k: mat.k, stud: !!mat.stud, w: mat.w, h: mat.h, x, y, fixed: false },
  isBoard(mat) ? { edge: 'long' } : null, extra || {});
const maxX = w => env.room ? env.RW - w : 1e6;
function addSiteItem(x, y, w, h, props) {
  const it = addSectionItem({ k: 'rc', rc: true, w, h }, x, y, { rc: true, ...props });
  if (it) zoomTo(it, true);
  return it;
}
/* 磁磚＝泥作貼在牆上的那一層：資料上是貼牆的 RC 塊加 tile 記號（舊版讀到會當成一塊 RC），有自己的厚度。
   材料貼的是磁磚面，所以貼著磁磚、或貼著磁磚外面那支角材，也算貼牆（改房間寬度時跟著牆走）。 */
const onL = it => it.x === 0 || items.some(b => b !== it && b.stud && b.x === 0 && it.x === b.x + b.w) ||
  items.some(t => t.tile && t !== it && t.x === 0 && it.y < t.y + t.h && it.y + it.h > t.y && (it.x === t.w || items.some(b => b !== it &&
    b.stud && b.x === t.w && b.y < t.y + t.h && b.y + b.h > t.y && it.x === b.x + b.w)));
const onR = it => env.room && (it.x + it.w === env.RW || items.some(b => b !== it && b.stud && b.x + b.w === env.RW && it.x + it.w === b.x) ||
  items.some(t => t.tile && t !== it && t.x > 0 && t.x + t.w === env.RW && it.y < t.y + t.h && it.y + it.h > t.y && (it.x + it.w === t.x ||
    items.some(b => b !== it && b.stud && b.x + b.w === t.x && b.y < t.y + t.h && b.y + b.h > t.y && it.x + it.w === b.x))));
const onT = it => env.room && (it.y + it.h === H || items.some(b => b !== it && b.stud && b.y + b.h === H && it.y + it.h === b.y));
/* RC 塊（樑、柱）：屬於環境邊界。貼在邊界上就讓房間輪廓多出內角 */
const hit2 = (a, x, y, w, h) => x < a.x + a.w && x + w > a.x && y < a.y + a.h && y + h > a.y;
/* 房間或範本整批移動：只檢查相對位置有改變的材料對，依原順序回傳第一對碰撞。 */
function changedCollision(before, after) {
  for (let a = 0; a < after.length; a++) for (let b = a + 1; b < after.length; b++) {
    const x = after[a], y = after[b], changed = x.x - y.x !== before[a].x - before[b].x || x.y - y.y !== before[a].y - before[b].y;
    if (changed && hit2(x, y.x, y.y, y.w, y.h)) return [x, y];
  }
  return null;
}
function rcTouch(it) { for (const b of items) if (b.rc && !b.ac && !b.pipe && b !== it) {
    if (it.y < b.y + b.h && it.y + it.h > b.y && (it.x === b.x + b.w || it.x + it.w === b.x)) return 'v';
    if (it.x < b.x + b.w && it.x + it.w > b.x && (it.y + it.h === b.y || it.y === b.y + b.h)) return 'h'; } return ''; }
/* 材料不能放進 RC 裡面，也不能壓到別的材料：推到最近、放得下的那一個面（貼著不算壓到）。四周都放不下：回傳 null */
function pushOut(it, x, y) { const w = it.w, h = it.h, free = (px, py) => !overlaps(it, px, py, w, h); if (free(x, y)) return [x, y];
  const c = []; for (const b of items) if (b !== it) c.push([b.x + b.w, y], [b.x - w, y], [x, b.y - h], [x, b.y + b.h]);
  const ok = c.filter(q => q[0] >= 0 && q[0] + w <= env.RW && q[1] >= 0 && q[1] + h <= H && free(q[0], q[1])).sort((m, n) => Math.hypot(
    m[0] - x, m[1] - y) - Math.hypot(n[0] - x, n[1] - y));
  return ok[0] || null; }
/* 改尺寸、改位置、轉向：改完會壓到別的材料（原本沒壓到的）就不改，回傳被壓到的那一支；沒事就記一步復原、照改，回傳 null */
function tryEdit(it, fn) { const keep = o => ({ x: o.x, y: o.y, w: o.w, h: o.h, spec: o.spec, edge: o.edge }), put = o => {
  Object.assign(it, o); if (o.spec === undefined) delete it.spec; if (o.edge === undefined) delete it.edge; }, old = keep(it); fn();
  const b = items.find(q => q !== it && hit2(q, it.x, it.y, it.w, it.h) && !hit2(q, old.x, old.y, old.w, old.h)), nw = keep(it); put(old);
    if (b) return b; pushUndo(); put(nw); return null; }
const clashMsg = b => `會壓到「${label(b)}」，沒有改。`;
function where(it) {
  const dr = env.RW - it.x - it.w, dt = H - it.y - it.h, right = env.room && dr < it.x, top = env.room && dt < it.y, L = env.room ? '左牆' : '牆';
  const tl = k => !it.tile && items.some(t => t.tile && it.y < t.y + t.h && it.y + it.h > t.y && (k ? it.x + it.w === t.x : it.x === t.x + t.w)) ? '磁磚' : '';
  const a = onR(it) ? '貼右牆' + tl(1) : onL(it) ? '貼' + L + tl(0) : right ? `離右牆 ${fmt(dr)}` : `離${L} ${fmt(it.x)}`;
  const b = onT(it) ? '貼天花' : top ? `離天花 ${fmt(dt)}` : it.y === 0 ? '貼地' : `離地 ${fmt(it.y)}`;
  return a + '、' + b;
}
const overlaps = (a, x, y, w, h) => items.some(b => b !== a && hit2(b, x, y, w, h));

/* GZ-MOBILE:END section-state */
