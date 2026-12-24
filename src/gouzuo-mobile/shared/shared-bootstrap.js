/* GZ-MOBILE:START shared-bootstrap — 共用環境、圖示與材料定義 */
const $ = s => document.querySelector(s);
/* iPhone：擋掉頁面縮放手勢；萬一頁面已經被放大（例如在別的頁面放大後回來），手指放開時把它縮回原本大小 */
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
if (window.visualViewport) { const vpMeta = document.querySelector('meta[name="viewport"]'), vpBase = vpMeta.getAttribute('content');
  addEventListener('touchend', () => { if (visualViewport.scale > 1.01) { vpMeta.setAttribute('content', vpBase + ', minimum-scale=1');
    setTimeout(() => vpMeta.setAttribute('content', vpBase), 300); } }, { passive: true }); }
/* 開始的時候出錯也要把工具列露出來，不能永遠停在「載入中…」 */
addEventListener('error', () => document.getElementById('app').classList.add('ready'));
/* iOS 12 以前沒有 Pointer Events：畫布拖不動、也不能縮放。不要讓畫面看起來能用，直接說清楚 */
if (!window.PointerEvent) { const n = document.createElement('div'); n.id = 'oldios'; n.setAttribute('role', 'alert');
  n.innerHTML = '<p>這支手機的 iOS 太舊（要 iOS 13 以上），畫布不能動。請更新 iOS，或用電腦開完整版。</p>'; document.body.appendChild(n); }
const app = $('#app'), cv = $('#cv'), ov = $('#ov'), ball = $('#ball'), menu = $('#menu'), scrim = $('#scrim'),
      sheet = $('#sheet'), toastEl = $('#toast'), bar = $('#bar'), hint = $('#hint'), klist = $('#klist');
let H = 2800; const EDGE = 28, FLOOR = 22;
/* 工具盒拿出來放在畫面左邊或右邊時，那一邊自動對齊的時候多讓出它的寬度，貼牆的材料才不會被它蓋住 */
const gutL = () => ballPos && ballPos.side === 'l' ? BW + 16 : 0, gutR = () => ballPos && ballPos.side === 'r' ? BW + 16 : 0;
const env = { room: true, RW: 3600 };  /* 只有一種環境：左牆、右牆、RC 天花、地板。只做一面牆時，另一面牆只是不入鏡 */  /* 牆只畫成邊界：固定寬度的 RC 斜線邊加標示，不畫厚度；永遠看得到 */
/* 千分位：同一個格式器一直用（每次 toLocaleString 都要重新建一個，很慢） */
const NF = new Intl.NumberFormat('en-US'), fmt = n => NF.format(Math.round(n));
const IC = {
  wallH: '<path d="M3 3.5h18M3 20.5h18"/><path d="M12 7v10M8.8 9.8 12 6.6l3.2 3.2M8.8 14.2l3.2 3.2 3.2-3.2"/>',
  phoneP: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
  phoneL: '<rect x="2.5" y="7" width="19" height="10" rx="2.2"/><path d="M18.5 11v2"/>',
  phoneA: '<rect x="3" y="8.5" width="8" height="13" rx="1.8"/><path d="M13 4.5a7 7 0 0 1 7 7"/><path d="M17.5 9.5l2.5 2.3 2.2-2.6"/><path d="M14 16h7a1.5 1.5 0 0 1 1.5 1.5V20a1.5 1.5 0 0 1-1.5 1.5h-7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M18 6 6 18M6 6l12 12"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>',
  bill: '<path d="M6 3.5h12v17l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6-2 1.6z"/><path d="M9 8h6M9 12h6"/>',
  acw: '<path d="M3 20V4h18v16"/><rect x="6.5" y="7.5" width="11" height="5.5" rx="1"/><path d="M9 16.5v2.5M12 16.5v2.5M15 16.5v2.5"/>',
  desk: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', tpl:
    '<rect x="3" y="3" width="7" height="18" rx="1"/><rect x="14" y="3" width="7" height="8" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  cut: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  swap: '<path d="M4 8h15M15 4l4 4-4 4"/><path d="M20 16H5M9 12l-4 4 4 4"/>',
  extend: '<rect x="8" y="13" width="8" height="8" rx="1.5"/><path d="M8 9.5V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5v5" stroke-dasharray="2.6 2.4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  rot: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
  pin: '<path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  room: '<path d="M4 21V5h16v16"/><path d="M2 21h20"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
  line: '<path d="M4 20V9h9V4h7" stroke-dasharray="4 3"/>',
  back: '<path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zM17 9l-5 6M12 9l5 6"/>'
};
/* 手指在螢幕上的位置 → 介面裡的位置。介面被轉 90 度（固定方向）時，兩個軸要對調 */
function loc(cx, cy) { const a = app.getBoundingClientRect();
  return rot === 90 ? { x: cy - a.top, y: a.right - cx } : rot === -90 ? { x: a.bottom - cy, y: cx - a.left } : { x: cx - a.left, y: cy - a.top }; }
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const MATS = [
  { k: 'studV', cls: 'stud', name: '角材 立放', short: '角材立放', size: '27 × 33', w: 27, h: 33, pw: 36, ph: 44, stud: true },
  { k: 'studH', cls: 'stud', name: '角材 平貼', short: '角材平貼', size: '33 × 27', w: 33, h: 27, pw: 44, ph: 36, stud: true },
  { k: 'cal', cls: 'cal', name: '矽酸鈣板', short: '矽酸鈣板', size: '厚 6', w: 6, h: 1830, pw: 6, ph: 52 },
  { k: 'ply', cls: 'ply', name: '夾板', short: '夾板', size: '厚 9', w: 9, h: 1830, pw: 9, ph: 52 },
  { k: 'core', cls: 'core', name: '木心板', short: '木心板', size: '厚 17', w: 17, h: 2440, pw: 16, ph: 52 }
];
const matOf = k => MATS.find(m => m.k === k);
/* 剖面含現場物件。讀檔、單件與整批排列用同一上限，驗證成功才記復原和取編號。 */
const SECTION_ITEM_LIMIT = 2000;
function sectionCapacityError(n = 1) {
  const left = SECTION_ITEM_LIMIT - items.length;
  if (n <= left) return '';
  return `剖面最多 ${fmt(SECTION_ITEM_LIMIT)} 件。` + (left > 0 ? `還能放 ${fmt(left)} 件，請改間距或只放 1 支。` : '請先刪掉不需要的物件。');
}
function sectionPlacementError(x, y, w, h) {
  if (!(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= maxX(0) && y + h <= H))
    return '這裡超出房間範圍，請換個位置或改尺寸。';
  const b = items.find(it => hit2(it, x, y, w, h));
  return b ? `這裡會壓到「${label(b)}」，請換個位置。` : '';
}
function addSectionItem(mat, x, y, extra) {
  const error = sectionCapacityError() || sectionPlacementError(x, y, extra?.w ?? mat.w, extra?.h ?? mat.h);
  if (error) { toast(error); return null; }
  pushUndo();
  const it = mk(mat, x, y, extra);
  items.push(it); sel = it.id; mode = null; hideBar();
  return it;
}
/* 整片板的規格：4×8＝1,220 × 2,440，3×6＝915 × 1,830。剖面上看到的是其中一邊（長邊或短邊），可以再裁短 */
const SPECS = { '48': { name: '4×8 板', long: 2440, short: 1220 }, '36': { name: '3×6 板', long: 1830, short: 915 } };
const isBoard = it => it && !it.stud && !it.rc;
const boardLen = it => Math.max(it.w, it.h), boardThk = it => Math.min(it.w, it.h);
const specOf = it => it.spec || (matOf(it.k).h >= 2440 ? '48' : '36');
/* 舊圖沒有記原板邊：剛好是短邊才沿用短邊，其餘保留長邊可裁的範圍；讀檔時不改幾何。 */
const edgeOf = it => it.edge === 'long' || it.edge === 'short' ? it.edge : boardLen(it) === SPECS[specOf(it)].short ? 'short' : 'long';
const boardLimit = (it, spec = specOf(it), edge = edgeOf(it)) => SPECS[spec][edge];
function boardLenError(it, v, spec = specOf(it), edge = edgeOf(it)) {
  if (!Number.isFinite(v) || v < 1) return '裁切長度請輸入至少 1 mm 的數字。';
  const S = SPECS[spec], limit = boardLimit(it, spec, edge);
  if (v > limit) return `單片${S.name}的${edge === 'long' ? '長邊' : '短邊'}最多 ${fmt(limit)} mm；請改長度或切換原板規格／邊。`;
  if (v <= boardThk(it)) return `裁切長度必須大於板厚 ${fmt(boardThk(it))} mm；請輸入至少 ${fmt(Math.floor(boardThk(it)) + 1)} mm。`;
  const hz = it.w > it.h, max = hz ? (env.room ? env.RW : 1e5) : H;
  return v > max ? `房間${hz ? '寬' : '高'}只有 ${fmt(max)} mm，放不下 ${fmt(v)} mm。請先裁短或加大房間。` : null;
}
/* 厚度入口不能把短軸改成新長軸，繞過單片裁切的尺寸驗證。 */
function boardFieldError(it, f, v) {
  if (!isBoard(it) || !['w', 'h'].includes(f)) return null;
  if (!Number.isFinite(v) || v < 1) return '板厚請輸入至少 1 mm 的數字。';
  if (v > boardLimit(it)) return boardLenError(it, v);
  if (v >= boardLen(it)) return `板厚必須小於目前長度 ${fmt(boardLen(it))} mm。要改長度請點「裁長度」。`;
  const max = f === 'w' ? (env.room ? env.RW : 1e5) : H;
  return v > max ? `房間${f === 'w' ? '寬' : '高'}只有 ${fmt(max)} mm，放不下 ${fmt(v)} mm。` : null;
}
/* 改板子在剖面上的長度：橫放改寬、直放改高；貼著右牆或天花的那一端不動 */
function setBoardLen(it, v) {
  if (it.w > it.h) { const r = env.room && it.x + it.w === env.RW; it.w = v; it.x = r ? env.RW - it.w : Math.max(0, Math.min(maxX(it.w), it.x)); }
  else { const t = env.room && it.y + it.h === H; it.h = v; it.y = t ? H - it.h : Math.max(0, Math.min(H - it.h, it.y)); }
  return true;
}
const label = it => it.ac ? `冷氣 深 ${fmt(it.w)} × 高 ${fmt(it.h)}` : it.pipe ? `管線 ø${fmt(it.w)}` : it.tile ? `磁磚 凸出 ${fmt(it.w)} × 高 ${it.lo > 0 && it.lo < it.h ? fmt(it.lo) + '～' : ''}${fmt(it.h)}` : it.rc ? `RC ${fmt(it.w)} × ${fmt(it.h)}` : it.stud ? `角材 ${it.w} × ${it.h}` : `${matOf(it.k).name} 厚 ${Math.min(it.w, it.h)}`;

/* GZ-MOBILE:END shared-bootstrap */
