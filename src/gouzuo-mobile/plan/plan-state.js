/* GZ-MOBILE:START plan-state — 平面圖狀態、圖示與共用小函式 */
/* ======================= 平面圖 ======================= */
/* 第二頁：畫平面圖（室內淨尺寸）。資料、畫面、復原都跟剖面分開；
   跟剖面接起來的地方只有：switchPage、syncViews、relayout、工具盒點一下／放開、復原鍵、鍵盤。 */
let page = 'sec';
Object.assign(IC, {
  plan: '<path d="M3.5 4h17v16h-17z"/><path d="M11 4v6M3.5 13H8M11 14v6M14 13h6.5"/>',
  pen: '<path d="M3 21h7"/><path d="M15 4.5l4.5 4.5L9 19.5H4.5V15z"/>',
  check: '<path d="m5 12 4.5 4.5L20 6"/>',
  rect: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h5V5"/>',
  door: '<path d="M3 20h4M17 20h4"/><path d="M7 20V6"/><path d="M7 6a14 14 0 0 1 14 14"/>',
  win: '<path d="M3 8.5h18M3 15.5h18M3 12h18"/><path d="M3 8.5v7M21 8.5v7"/>',
  thick: '<path d="M3 6h18M3 18h18"/><path d="M12 8.5v7M9.5 11 12 8.5l2.5 2.5M9.5 13 12 15.5l2.5-2.5"/>',
  name: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
  hinge: '<path d="M12 3v18"/><path d="M9 7 4 12l5 5zM15 7l5 5-5 5z"/>',
  flip: '<path d="M3 15h18"/><path d="M7 15a7 7 0 0 1 7-7v7"/><path d="M17 4.5 19.5 7 17 9.5"/>',
  cont: '<path d="M4 19h8V9"/><path d="M12 9h8" stroke-dasharray="2 3"/><circle cx="12" cy="9" r="2"/>',
  arr: '<path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5H5z"/><path d="M8.5 3.5v5h7v-5M8.5 20.5v-6h7v6"/>',
  share: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M8 11H5v10h14V11h-3"/>',
  open: '<path d="M12 3.5V15M7.5 10.5 12 15l4.5-4.5"/><path d="M5 17v4h14v-4"/>',
  paste: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10.5h6M9 14.5h6"/>',
  uncorner: '<path d="M4 20V4h16"/><path d="m12 12 7 7m0-7-7 7"/>',
  twolen: '<path d="M4 19 12 5l8 14"/><circle cx="12" cy="5" r="2"/><path d="M6 13.5 3.5 12M18 13.5l2.5-1.5"/>',
  addpt: '<path d="M3 16h18"/><circle cx="12" cy="16" r="2.5"/><path d="M12 4v7M8.5 7.5h7"/>',
  diag: '<path d="M4 4h16v16H4z"/><path d="M4 20 20 4" stroke-dasharray="3 2.5"/>',
  part: '<path d="M4 3v18"/><path d="M4 9.5h15.5v5H4"/>',
  side: '<path d="M3 12h18"/><path d="M6 12V7h12v5" stroke-dasharray="2.5 2"/><path d="M6 12v5h12v-5"/>',
  sumx: '<path d="M17 5H6l6 7-6 7h11"/><path d="m15 9 6 6m0-6-6 6"/>',
  note: '<path d="M5 3.5h14v12l-5 5H5z"/><path d="M14 20.5v-5h5M8.5 8.5h7M8.5 12h4"/>',
  kind: '<path d="M3 20h4M17 20h4"/><path d="M7 20V8"/><path d="M7 8a12 12 0 0 1 10 12"/><path d="M13.5 4h7M13.5 7.5h7" stroke-dasharray="2 2"/>',
  hgt: '<path d="M7 3.5v17M4 6.5l3-3 3 3M4 17.5l3 3 3-3"/><path d="M13 4h6v16h-6z"/>',
  dsingle: '<path d="M2 20h5M17 20h5"/><path d="M7 20V7"/><path d="M7 7a13 13 0 0 1 13 13" stroke-dasharray="2.5 2"/>',
  dslide: '<path d="M2 14h20" opacity=".35"/><path d="M5 11h10M9 17h10"/><path d="M15 6.5h5M18 4.5l2 2-2 2"/>',
  ddouble: '<path d="M2 20h2M20 20h2"/><path d="M4 20v-8M20 20v-8"/><path d="M4 12a8 8 0 0 1 8 8M20 12a8 8 0 0 0-8 8" stroke-dasharray="2.5 2"/>',
  dopen: '<path d="M2 20h5M17 20h5"/><path d="M7 20v-4M17 20v-4" /><path d="M7 13V9M17 13V9M7 6V4M17 6V4"/>',
  text: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  dimW: '<path d="M3.5 3v18M20.5 3v18"/><path d="M7 12h10M9.8 8.8 6.6 12l3.2 3.2M14.2 8.8l3.2 3.2-3.2 3.2"/>'
});
const PKEY = 'gz-plan', PING = 3.305785, S2 = Math.SQRT1_2;
/* 矮的畫面（高度 ≤ 640）：鍵盤標題用短的，一行放得下 */
const kT = (long, short) => app.classList.contains('shortH') ? short : long;
const planEl = $('#plan'), pgridEl = $('#pgrid'), pcv = $('#pcv'), pov = $('#pov'), padEl = $('#ppad'), pkeys = $('#pkeys'), vPage = $('#vPage');
const pnew = () => ({ v: 1, T: 120, nextId: 1, rooms: [] });
let plan = pnew(), pview = { s: 0.1, ox: 24, oy: 80 }, psel = null, pdraw = null, ppad = null, pstart = null, pU = [], pR = [];
let pnotePick = false, pnd = null;
let pauto = null, pstartR = null, ppadDown = null, pseen = false, pw = 0, ph = 0, panim = 0, PG = null, pchip = null, ptap = 0, ptapP =
  null, pup = 0, psaveT = 0, pchipQ = null, pdirty = false, pwheelT = 0, pksig = '', pgap = null;
const ppts = new Map();
const proom = id => plan.rooms.find(r => r.id === id);
/* 抽屜打開時記住的房間還在不在（復原、重做之後是新的一份） */
const plive = r => !!r && plan.rooms.includes(r);
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const r10 = v => Math.round(v / 10) * 10;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* GZ-MOBILE:END plan-state */
