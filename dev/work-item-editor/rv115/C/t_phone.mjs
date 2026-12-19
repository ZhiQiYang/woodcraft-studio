// 115C 手機-a／手機-b 靜態驗證：抽出區段 91 的工具列程式，用假的 DOM 跑「直式手機 ↔ 橫式／電腦」切換；再用 CSS 規則推算直式工具列寬度；最後驗證畫骨架視窗的材料選單
// 用法（在 scratchpad 資料夾）：MOD=rv115/C/mod.mjs HTML=rv115/C/t.html node rv115/C/t_phone.mjs
import fs from 'fs';
const M = fs.readFileSync(process.env.MOD || 'rv115/C/mod.mjs', 'utf8'), H = fs.readFileSync(process.env.HTML || 'rv115/C/t.html', 'utf8');
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };

/* ---------- 假 DOM（只做工具列用得到的部分） ---------- */
class CL { constructor(o) { this.o = o; this.s = new Set(); } add(...a) { a.forEach(x => this.s.add(x)); MO.fire(this.o); } remove(...a) { a.forEach(x => this.s.delete(x)); MO.fire(this.o); } contains(x) { return this.s.has(x); } toggle(x, on) { on = on === undefined ? !this.s.has(x) : !!on; on ? this.s.add(x) : this.s.delete(x); MO.fire(this.o); return on; } }
class N {
  constructor(tag, comment = false) { this.tag = tag; this.comment = comment; this.children = []; this.parent = null; this.dataset = {}; this.classList = new CL(this); this.attrs = {}; this.hidden = false; this.lbl = ''; this._text = ''; }
  set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); } get className() { return [...this.classList.s].join(' '); }
  set textContent(v) { this._text = v; } get textContent() { return this._text; }
  set innerHTML(v) { this._html = v; } get innerHTML() { return this._html || ''; }
  setAttribute(k, v) { this.attrs[k] = v; } getAttribute(k) { return this.attrs[k]; }
  insertAdjacentHTML(_, h) { const m = /class="pal-lb">([^<]*)</.exec(h); if (m) this.lbl = m[1]; }
  _rm() { if (this.parent) { const a = this.parent.children; a.splice(a.indexOf(this), 1); this.parent = null; } }
  append(...ns) { ns.forEach(n => { n._rm(); n.parent = this; this.children.push(n); }); }
  replaceChildren(...ns) { this.children.forEach(c => { c.parent = null; }); this.children = []; this.append(...ns); }
  before(n) { const P = this.parent; n._rm(); P.children.splice(P.children.indexOf(this), 0, n); n.parent = P; }
  after(n) { const P = this.parent; n._rm(); P.children.splice(P.children.indexOf(this) + 1, 0, n); n.parent = P; }
  *walk() { for (const c of this.children) { yield c; yield* c.walk(); } }
  match(sel) { if (this.comment) return false; let m; if ((m = /^\[data-([a-z-]+)="([^"]+)"\]$/.exec(sel))) { const k = m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase()); return this.dataset[k] === m[2]; } if ((m = /^\.([\w-]+)$/.exec(sel))) return this.classList.contains(m[1]); if ((m = /^\[data-([a-z-]+)\]$/.exec(sel))) { const k = m[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase()); return k in this.dataset; } return false; }
  querySelector(sel) { for (const n of this.walk()) if (n.match(sel)) return n; return null; }
  querySelectorAll(sel) { return [...this.walk()].filter(n => n.match(sel)); }
  closest(sel) { let n = this; while (n) { if (n.match?.(sel)) return n; n = n.parent; } return null; }
  addEventListener(t, fn) { (this.ev ||= {})[t] = fn; }
}
const MO = { list: [], fire(o) { this.list.forEach(x => { if (x.t === o || (x.sub && [...x.t.walk()].includes(o))) x.cb(); }); } };
class FakeMO { constructor(cb) { this.cb = cb; } observe(t, o) { MO.list.push({ t, cb: this.cb, sub: !!o.subtree }); } }
const body = new N('body'), document = { body, createElement: t => new N(t), createComment: () => new N('#c', true) };
const palette = new N('div'); palette.id = 'add-palette'; const btn = (k, v) => { const b = new N('button'); b.dataset[k] = v; return b; };
const grip = new N('div'); grip.className = 'bar-grip';
palette.append(grip, ...['select', 'free', 'sketch', 'wall', 'frame', 'sheetframe', 'site', 'copy', 'array', 'stretch', 'tile', 'guide', 'split'].map(k => btn('pal', k)), ...['rotate', 'paint', 'fastener', 'dim', 'note'].map(k => btn('ptool', k)), ...['between', 'attach'].map(k => btn('rel', k)));
palette.querySelector('[data-pal="free"]').querySelector = () => ({ innerHTML: '' });
const ctxMenu = new N('div'); let shown = null, closed = 0;
let showCtxMenu = (x, y, items, title) => { shown = { items, title }; ctxMenu.children = []; items.forEach(it => { const e = new N('div'); if (it === '-') e.className = 'ctx-sep'; else { e.className = 'ctx-item'; e.lbl = it.label; } ctxMenu.append(e); }); ctxMenu.classList.add('open'); };
const menuFrom = (b, e, items, title) => showCtxMenu(0, 0, items, title), closeCtxMenu = () => { closed++; ctxMenu.classList.remove('open'); };

/* ---------- 抽區段 91，在假 DOM 上執行 ---------- */
const LN = M.split('\n'), i0 = LN.findIndex(l => l.startsWith('/* ── 91.')), i1 = LN.findIndex((l, i) => i > i0 && l === '})();'); ok(i0 > 0 && i1 > i0, '找到區段 91');
const run = new Function('palette', 'palIc', 'menuFrom', 'ctxMenu', 'showCtxMenu', 'closeCtxMenu', 'document', 'MutationObserver', 'return (setShow) => {' + LN.slice(i0, i1 + 1).join('\n') + '\n setShow(showCtxMenu); }');
run(palette, s => s, menuFrom, ctxMenu, showCtxMenu, closeCtxMenu, document, FakeMO)(s => { showCtxMenu = s; });
// 區段 102 會在「選取」後面插入「多選」
{ const m = btn('pal', 'multi'); m.lbl = '多選'; palette.querySelector('[data-pal="select"]').after(m); }
const store = palette.children.find(c => c.tag === 'span' && c.hidden), row = () => palette.children.filter(c => !c.comment && c !== store && !c.classList.contains('bar-grip')).map(c => c.classList.contains('pal-h') ? '|' : c.lbl);
const desk = row(); console.log('電腦：', desk.join(' '));
ok(desk.join(' ') === '選取 多選 旋轉 | 放角材 畫骨架 貼牆放 中間補 自動骨架 現場 | 複製 陣列 拉伸 貼齊 | 固定點 尺寸 備忘 更多', '電腦版工具列順序不變', desk.join(' '));
body.classList.add('phone-ui');
const ph = row().filter(x => x !== '|'); console.log('直式手機：', ph.join(' '));
ok(ph.join(' ') === '選取 多選 放角材 貼牆放 自動骨架 複製 更多', '直式只常駐 7 顆（觸控）', ph.join(' ')); ok(palette.classList.contains('pal-slim'), '直式加上 pal-slim');
ok(['旋轉', '畫骨架', '中間補', '現場', '陣列', '拉伸', '貼齊', '固定點', '尺寸', '備忘'].every(t => store.children.some(c => c.lbl === t)), '收起來的工具都在 store（按鈕還在工具列裡）');
// 按「更多」
const more = palette.children.find(c => c.lbl === '更多'); palette.ev.click({ target: { closest: () => more }, detail: 1 });
ok(shown && shown.title === '更多工具', '更多：標題「更多工具」'); ok(ctxMenu.classList.contains('ctx-sheet'), '更多：底部表單樣式');
const heads = ctxMenu.children.filter(c => c.classList.contains('ctx-head')).map(c => c.textContent); ok(heads.join() === '放料,調整,標註', '分三組', heads.join());
const grp = []; ctxMenu.children.forEach(c => { if (c.classList.contains('ctx-head')) grp.push([c.textContent]); else grp.at(-1).push(c.lbl); }); console.log('更多表單：', grp.map(g => g[0] + '：' + g.slice(1).join('、')).join('　'));
ok(grp.flatMap(g => g.slice(1)).length === 14 && !ctxMenu.children.some(c => c.classList.contains('ctx-sep')), '14 個工具都在表單裡');
// 點表單裡的「旋轉」：觸發原本的按鈕
{ let hit = 0; const rot = store.children.find(c => c.lbl === '旋轉'); rot.click = () => hit++; shown.items.find(x => x.label === '旋轉').run(); ok(hit === 1, '表單點「旋轉」＝按原本的旋轉鍵'); }
// 收起來的工具正在用 →「更多」亮著
{ const rot = store.children.find(c => c.lbl === '旋轉'); rot.classList.add('toggled'); ok(more.classList.contains('toggled'), '旋轉用中，「更多」亮著'); rot.classList.remove('toggled'); ok(!more.classList.contains('toggled'), '不用了就熄'); }
// 別的選單打開時不是底部表單
showCtxMenu(0, 0, [{ label: 'x' }], ''); ok(!ctxMenu.classList.contains('ctx-sheet'), '其他選單照舊不是底部表單');
// 開著表單轉成橫式：表單關掉、工具搬回原位
palette.ev.click({ target: { closest: () => more }, detail: 1 }); const c0 = closed; body.classList.add('land-ui');
ok(closed === c0 + 1, '轉橫式時關掉底部表單'); ok(row().join(' ') === desk.join(' '), '橫式：搬回原位、順序和電腦版一樣', row().join(' ')); ok(!palette.classList.contains('pal-slim'), '橫式拿掉 pal-slim');
body.classList.remove('land-ui'); ok(row().filter(x => x !== '|').length === 7, '再轉回直式又精簡'); body.classList.remove('phone-ui'); ok(row().join(' ') === desk.join(' '), '離開手機：完全回原位');
palette.ev.click({ target: { closest: () => more }, detail: 1 }); ok(shown.items.length === 4 && shown.title === '' && !ctxMenu.classList.contains('ctx-sheet'), '電腦版「更多」照舊 4 項');

/* ---------- 用 CSS 推算直式工具列寬度 ---------- */
const css = [...H.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
const decl = (sel, prop) => { let v = null; rules.filter(r => r.sel.split(',').map(x => x.trim()).includes(sel)).forEach(r => { const m = new RegExp('(?:^|;)\\s*' + prop + '\\s*:\\s*([^;!]+)').exec(r.body); if (m) v = m[1].trim(); }); return v; };
const px = v => parseFloat(v), slimBtn = 'body.phone-ui #add-palette.pal-slim button', bar = 'body.phone-ui #add-palette.docked', slimBar = bar + '.pal-slim';
const minW = px(decl(slimBtn, 'min-width')), padX = px(decl(slimBtn, 'padding').split(/\s+/)[1]), gap = px(decl(bar, 'gap')), padL = px(decl(bar, 'padding').split(/\s+/)[1]), padR = px(decl(slimBar, 'padding-right')), fs11 = px(decl('.pal-lb', 'font-size'));
ok(minW === 44 && padX === 2 && gap === 2 && padL === 5 && padR === 5 && fs11 === 11, 'CSS 值讀得到', [minW, padX, gap, padL, padR, fs11].join());
ok(decl(slimBar, 'mask-image') === 'none' && /minmax\(min-content,\s*1fr\)/.test(decl(slimBar, 'grid-auto-columns')), '精簡列不淡出、平均分滿');
ok(decl('#add-palette.pal-slim .pal-h', 'display') === 'none', '精簡列不顯示分組線');
for (const [touch, labels] of [[true, ph], [false, ph.filter(x => x !== '多選')]]) {
  const ws = labels.map(t => Math.max(minW, t.length * fs11 + padX * 2)), tot = ws.reduce((a, b) => a + b, 0) + gap * (labels.length - 1) + padL + padR;
  for (const [vw, view] of [[390, 366], [375, 351], [360, 336]]) { ok(tot <= view, `${touch ? '觸控' : '非觸控'} ${labels.length} 顆在 ${vw} 寬手機（可視 ${view}px）放得下`, tot); }
  console.log(`${touch ? '觸控' : '非觸控'}：${labels.join('、')}　最小總寬 ${tot}px（390 寬手機可視 366px）`);
}
// 底部表單 CSS
ok(/left:6px!important/.test(rules.find(r => r.sel === '#ctx-menu.ctx-sheet')?.body || '') && decl('#ctx-menu.ctx-sheet', 'grid-template-columns') === 'repeat(3,minmax(0,1fr))', '底部表單：貼底、一列三顆');

/* ---------- 手機-b 畫骨架視窗的材料選單 ---------- */
const fnSrc = (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } out.push(l); } return out.join('\n'); };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const skMatHtml = new Function('esc', fnSrc('skMatHtml') + '\nreturn skMatHtml;')(esc);
const opts = h => [...h.matchAll(/<option value="([^"]+)" ?(selected)?[^>]*>([^<]*)<\/option>/g)].map(m => ({ v: m[1], sel: !!m[2], t: m[3] })), spec = h => /id="sk-raw-spec">([^<]*)</.exec(h)?.[1];
{ const it = { rawMaterials: [{ id: 'a', name: '防腐角材 (35×45×8尺)', w: 45, h: 35, length: 2424 }, { id: 'b', name: '柳安角材', w: 27, h: 33, length: 2424 }], stock: [{ id: 's', name: '木心板 18mm（4×8）', w: 1220, h: 18, d: 2440 }] };
  let h = skMatHtml(it, it.rawMaterials[0], null), o = opts(h);
  ok(o.map(x => x.t).join('|') === '防腐角材 (35×45×8尺)|柳安角材|木心板 18mm（4×8）', '選項只放名稱', o.map(x => x.t).join('|'));
  ok(o[0].sel && o[0].v === 'raw:a' && o[2].v === 'stk:s', '值和選取照舊（raw:／stk:）'); ok(spec(h) === '角材規格 45×35，一支長 2424 mm', '規格寫在下面一行', spec(h));
  h = skMatHtml(it, it.rawMaterials[0], it.stock[0]); ok(opts(h)[2].sel && spec(h) === '板材規格 1220×2440，厚 18 mm', '選板材：規格是板材的', spec(h));
  ok(/<select id="sk-raw" aria-describedby="sk-raw-spec">/.test(h), '選單和規格行連起來（讀屏）'); }
{ const it = { rawMaterials: [{ id: 'a', name: '角材', w: 27, h: 33, length: 2424 }, { id: 'b', name: '角材 ', w: 27, h: 45, length: 2424 }, { id: 'c', name: '角材', w: 27, h: 33, length: 2424 }, { id: 'd', name: '<b>', w: 1, h: 1, length: 1 }], stock: [] };
  const o = opts(skMatHtml(it, it.rawMaterials[1], null)); console.log('同名：', o.map(x => x.t).join('｜'));
  ok(o[1].t === '角材（27×45，一支長 2424）', '同名不同規格：附規格', o[1].t); ok(o[0].t === '角材（第 1 種，27×33，一支長 2424）' && o[2].t === '角材（第 3 種，27×33，一支長 2424）', '同名同規格：再附第幾種', o[0].t + ' / ' + o[2].t); ok(o[3].t === '&lt;b&gt;', '名稱有跳脫'); }
// skSide 改用 skMatHtml；舊的「名稱＋規格」選項文字不在了
ok(/<h4>套用的材料<\/h4>\$\{skMatHtml\(item, raw, stock\)\}/.test(M), 'skSide 改用 skMatHtml'); ok(!M.includes('${esc(r.name)}　${r.w}×${r.h}，長 ${r.length}'), '舊選項文字已移除');
ok(decl('#sk-win select', 'width') === '100%' && decl('#sk-win select', 'min-width') === '0' && decl('#sk-win select', 'text-overflow') === 'ellipsis', '#sk-win select：width:100%;min-width:0;text-overflow:ellipsis');
console.log(`t_phone pass ${p} fail ${f}`);
