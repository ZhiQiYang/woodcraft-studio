#!/usr/bin/env node
'use strict';

/**
 * 構作手機版：從手指操作到結果的瀏覽器檢查。
 *
 * node scripts/check-gouzuo-mobile-touch.cjs --browser /path/to/chromium
 *   [--url https://…/apps/gouzuo/mobile/]   省略時由本機提供 public/ 的現行檔案
 *   [--only cut-line,templates]              只跑指定情境
 *   [--screenshots /tmp/gouzuo-touch]        每個情境結束時存一張圖
 *
 * 只用 Node 內建模組。每個動作都是瀏覽器送出的觸控／滾輪／按鍵事件，
 * 落在實際畫出來的控制項上；讀取狀態用 App 既有的 __gz、__gzPlan 除錯介面與
 * DOM，不改 App 原始碼。每個情境開始前清空 localStorage 再放入自己的起始資料。
 * 這是模擬手機的 Chromium，不能取代實體 iPhone 驗收。
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const assert = require('node:assert/strict');
const { PipeCDP, pause } = require('./lib/pipe-cdp.cjs');

const ROOT = path.resolve(__dirname, '..');
const APP_PATH = '/apps/gouzuo/mobile/';
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

function options(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i].replace(/^--/, '');
    assert(['browser', 'url', 'only', 'screenshots'].includes(key) && argv[i + 1], 'Unknown/incomplete option: ' + argv[i]);
    args[key] = argv[++i];
  }
  assert(args.browser, 'Pass --browser /absolute/path/to/chromium');
  args.browser = path.resolve(args.browser);
  fs.accessSync(args.browser, fs.constants.X_OK);
  // Windows 啟動瀏覽器須走 CLAUDE.md 的帳號保護流程，這支工具不在那裡啟動。
  assert(process.platform !== 'win32', 'Use a Linux runner; Windows browser launches require the CLAUDE.md account guard.');
  if (args.screenshots) { args.screenshots = path.resolve(args.screenshots); fs.mkdirSync(args.screenshots, { recursive: true }); }
  return args;
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.md': 'text/markdown; charset=utf-8' };
function serve() {
  const root = path.join(ROOT, 'public');
  const server = http.createServer((request, response) => {
    let file = path.join(root, decodeURIComponent(request.url.split('?')[0]));
    if (!file.startsWith(root)) { response.writeHead(403); response.end(); return; }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/* 一支模擬手機：一個分頁、固定視窗大小、觸控輸入。 */
class Phone {
  constructor(browser, session, url, width, height) { Object.assign(this, { browser, session, url, width, height, errors: [] }); }
  static async open(browser, url, width, height) {
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
    const phone = new Phone(browser, sessionId, url, width, height); phone.targetId = targetId;
    browser.on('Runtime.exceptionThrown', message => { if (message.sessionId === sessionId) phone.errors.push(
      message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text); });
    for (const domain of ['Page', 'Runtime']) await phone.send(domain + '.enable');
    await phone.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height,
      screenOrientation: { type: width > height ? 'landscapePrimary' : 'portraitPrimary', angle: width > height ? 90 : 0 } });
    await phone.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await phone.send('Emulation.setUserAgentOverride', { userAgent: IPHONE_UA });
    return phone;
  }
  send(method, params = {}) { return this.browser.send(method, params, this.session); }
  close() { return this.browser.send('Target.closeTarget', { targetId: this.targetId }); }
  /* fn 在頁面裡執行；arg 必須能轉成 JSON。 */
  eval(fn, arg) { return this.browser.evaluate(typeof fn === 'function' ? `(${fn})(${JSON.stringify(arg)})` : fn, this.session); }
  async loaded() {
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      try { if (await this.eval('document.readyState === "complete" && typeof __gz === "object"')) return pause(500); }
      catch (error) { if (!/context|navigat|Cannot find/i.test(error.message)) throw error; }
      await pause(40);
    }
    throw Error('The app did not finish loading: ' + this.url);
  }
  async reload() { await pause(400); await this.send('Page.reload'); await pause(150); await this.loaded(); }
  /* 清空儲存、放入起始資料（值為物件時轉 JSON），再重新載入。 */
  async fresh(storage = {}) {
    await this.send('Page.navigate', { url: this.url }); await pause(150); await this.loaded();
    await this.eval(data => { localStorage.clear(); for (const key in data) localStorage.setItem(key,
      typeof data[key] === 'string' ? data[key] : JSON.stringify(data[key])); }, storage);
    await this.reload();
  }
  touch(type, x, y) { return this.send('Input.dispatchTouchEvent', { type,
    touchPoints: type === 'touchEnd' ? [] : [{ x, y, radiusX: 1, radiusY: 1, force: 1, id: 1 }] }); }
  async tapAt(x, y, wait = 600) { await this.touch('touchStart', x, y); await pause(30); await this.touch('touchEnd'); await pause(wait); }
  /* 沿著折線拖曳；each 在每個取樣後呼叫（拖曳途中檢查用）。 */
  async drag(points, { steps = 12, gap = 14, wait = 450, each } = {}) {
    await this.touch('touchStart', points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) for (let k = 1; k <= steps; k++) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i];
      await this.touch('touchMove', x0 + (x1 - x0) * k / steps, y0 + (y1 - y0) * k / steps); await pause(gap);
      if (each) await each();
    }
    await this.touch('touchEnd'); await pause(wait);
  }
  /* 符合條件、有顯示的第一個元素的中心（先捲進可見範圍）；text 為子字串或 RegExp。 */
  center(selector, text) {
    return this.eval(({ selector, source, flags, exact }) => {
      const match = source == null ? () => true : flags == null ? value => exact ? value === source : value.includes(source)
        : value => new RegExp(source, flags).test(value);
      const node = [...document.querySelectorAll(selector)].find(e => e.offsetParent && match((e.innerText || e.textContent || '').trim()));
      if (!node) return null; node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
      const r = node.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2];
    }, { selector, source: text instanceof RegExp ? text.source : text, flags: text instanceof RegExp ? text.flags : undefined });
  }
  async has(selector, text) { return !!(await this.center(selector, text)); }
  async tap(selector, text, wait = 600) {
    const point = await this.center(selector, text);
    assert(point, 'Nothing visible to tap: ' + selector + (text == null ? '' : ' with ' + text));
    await pause(120); await this.tapAt(point[0], point[1], wait);
  }
  async wheel(x, y, deltaY) { await this.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY }); await pause(60); }
  async escape() {
    for (const type of ['keyDown', 'keyUp']) await this.send('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await pause(500);
  }
  async typeInto(selector, value) {
    await this.eval(selector => { const input = [...document.querySelectorAll(selector)].find(e => e.offsetParent); input.focus(); input.select(); }, selector);
    await this.send('Input.insertText', { text: value }); await pause(200);
  }
  async screenshot(file) {
    const shot = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
  }
  /* 平面頁的尺寸鍵盤 */
  key(q) { return this.tap(`#app [data-qk="${q}"]`, undefined, 380); }
  async type(value) { for (const digit of String(value)) await this.key(digit); }
}

/* ---------- 起始資料 ---------- */
const stud = (id, x, y) => ({ id, k: 'studV', stud: true, w: 27, h: 33, x, y, fixed: false });
const board = (id, x, y, w) => ({ id, k: 'core', stud: false, w, h: 17, x, y, fixed: false });
const section = (items, nextId = 50) => ({ v: 1, rev: 2, savedAt: Date.now(), H: 2800, RW: 3600, items, lines: [], nextId });
/* 填好尺寸的 L 形房間（3600 × 3500，缺右下角）；withCut 時帶一條橫切的 A–A′，裡面有一支角材。 */
function lRoomPlan(withCut) {
  const x0 = 964.9, y0 = -704.7, pts = [[0, 0], [3600, 0], [3600, 2300], [2100, 2300], [2100, 3500], [0, 3500]].map(([x, y]) => [x0 + x, y0 + y]);
  const plan = { v: 1, T: 120, nextId: 2, rooms: [{ id: 1, name: '', closed: true, pts, t: pts.map(() => 120), ops: [],
    measure: { v: 1, values: [3600, 2300, 1500, 1200, 2100, 3500], auto: [4, 5] } }], sections: [], nextSectionId: 1, rev: 7, savedAt: Date.now() };
  if (withCut) { plan.nextSectionId = 2; plan.sections = [{ id: 1, label: 'A', rid: 1, roomName: '房間', axis: 'h', at: [x0 + 1800, y0 + 1150], side: 1,
    roomBox: [x0, y0, x0 + 3600, y0 + 3500], section: { H: 2800, RW: 3600, items: [{ ...stud(1, 0, 0) }], lines: [], nextId: 2 },
    resolvedDepth: 2350, maxDepth: 2350 }]; }
  return plan;
}
/* 手指畫的 L 形輪廓（畫面座標），最後回到起點附近自動圍起來。 */
const L_STROKE = [[90, 150], [290, 150], [290, 250], [190, 250], [190, 330], [90, 330], [92, 158]];

/* ---------- 頁面內的讀取函式（會被序列化送進頁面執行） ---------- */
const read = {
  section: () => {
    const v = __gz.view, menu = document.getElementById('menu'), dock = document.getElementById('dock'), toast = document.getElementById('toast');
    const shown = e => !!e && !!e.offsetParent, materials = __gz.items, overlaps = [];
    for (let i = 0; i < materials.length; i++) for (let j = i + 1; j < materials.length; j++) { const a = materials[i], b = materials[j];
      if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) overlaps.push([a.id, b.id]); }
    const handle = document.querySelector('#cv circle[r="15"]'), hb = handle && handle.getBoundingClientRect();
    return {
      view: [+v.s.toFixed(3), Math.round(v.ox), Math.round(v.oy)], wallX: Math.round(v.ox), width: innerWidth,
      items: materials.map(i => ({ id: i.id, k: i.k, x: i.x, y: i.y, w: i.w, h: i.h, rc: !!i.rc, tile: !!i.tile, lo: i.lo || null,
        ac: i.ac || null, pipe: !!i.pipe, ct: i.ct == null ? null : i.ct, cf: i.cf == null ? null : i.cf, run: i.run || null,
        cx: Math.round(v.ox + (i.x + i.w / 2) * v.s), cy: Math.round(v.oy - (i.y + i.h / 2) * v.s),
        left: Math.round(v.ox + i.x * v.s), right: Math.round(v.ox + (i.x + i.w) * v.s), top: Math.round(v.oy - (i.y + i.h) * v.s) })),
      overlaps, selected: __gz.sel || null, page: __gz.page, roomWidth: Math.round(__gz.env.RW),
      menuOpen: dock.classList.contains('mopen') || menu.classList.contains('col'), menuAuto: menu.dataset.auto || null,
      menu: [...menu.querySelectorAll('button')].filter(shown).map(e => e.classList.contains('l2') ? e.innerText.replace(/\s+/g, '') : e.innerText.trim().split('\n')[0]),
      /* 工具選單（不含材料列）裡字被裁掉、擠出格子，或一行超過四個字的格子 */
      menuCut: menu.classList.contains('mats') ? [] : [...menu.querySelectorAll('button')].filter(shown).filter(e => { const span = e.querySelector('span'); if (!span) return false;
        const b = e.getBoundingClientRect(), r = span.getBoundingClientRect();
        return r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5 || span.scrollWidth > e.clientWidth + 1 ||
          span.innerText.split('\n').some(line => [...line.trim()].length > 4); }).map(e => e.innerText.replace(/\s+/g, '')),
      scrim: getComputedStyle(document.getElementById('scrim')).display, sheet: getComputedStyle(document.getElementById('sheet')).display,
      undoShown: shown(document.getElementById('vUndo')), undoSteps: __gz.stk[0].length,
      toast: shown(toast) ? toast.innerText.replace(/\n/g, ' / ') : '',
      red: [...document.querySelectorAll('#cv text')].filter(e => e.getAttribute('fill') === '#b1251b').map(e => e.textContent),
      handle: hb ? [Math.round(hb.left + hb.width / 2), Math.round(hb.top + hb.height / 2)] : null,
      pins: __gz.mode && __gz.mode.cands ? __gz.mode.cands.map(c => ({ label: c.label, x: c.x, y: c.y,
        sx: Math.round(v.ox + c.x * v.s), sy: Math.round(v.oy - c.y * v.s) })) : null,
      header: (h => h && h.offsetParent ? h.innerText.replace(/\n/g, ' / ') : null)(document.querySelector('#app [data-sc-switch]'))
    };
  },
  plan: () => {
    const plan = __gzPlan.plan, room = plan.rooms[0], readout = document.querySelector('.pl-ro'), bar = document.getElementById('bar'),
      toast = document.getElementById('toast'), cut = (plan.sections || [])[0];
    return {
      page: __gz.page, rooms: plan.rooms.length, values: room && room.measure ? room.measure.values : null,
      keypad: readout && readout.offsetParent ? readout.innerText.replace(/\n/g, ' / ') : null,
      bar: getComputedStyle(bar).display === 'flex' ? bar.innerText.replace(/\n/g, ' / ') : '',
      toast: toast && toast.offsetParent ? toast.innerText.replace(/\n/g, ' / ') : '',
      cuts: (plan.sections || []).length,
      /* 畫面座標：房間上半部裡的一點、剖面線的定位點 */
      inside: room ? [0, 1].map(k => __gzPlan.view[k ? 'oy' : 'ox'] + (room.pts[0][k] + room.pts[2][k]) / 2 * __gzPlan.view.s) : null,
      cutAt: cut ? [0, 1].map(k => __gzPlan.view[k ? 'oy' : 'ox'] + cut.at[k] * __gzPlan.view.s) : null,
      cut: cut ? { axis: cut.axis, side: cut.side, width: Math.round(cut.section.RW), depth: Math.round(cut.resolvedDepth),
        maxDepth: Math.round(cut.maxDepth), items: cut.section.items.map(i => Math.round(i.x)) } : null
    };
  },
  /* 連續兩次取樣之間有沒有材料重疊（拖曳途中用） */
  overlap: () => { const m = __gz.items; for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { const a = m[i], b = m[j];
    if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) return true; } return false; }
};
const item = (state, id) => state.items.find(i => i.id === id);
const sameView = (a, b) => a[0] === b[0] && Math.abs(a[1] - b[1]) < 2 && Math.abs(a[2] - b[2]) < 2;

/* ---------- 情境 ---------- */
const scenarios = {
  /* 選材料→工具箱自己打開→拖、復原、收起、在旁邊再放一支、刪除 */
  async 'material-menu'(phone, ok) {
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1670), { ...board(2, 0, 1653, 140) }], 3) });
    const state = () => phone.eval(read.section), selectStud = async () => { const s = item(await state(), 1); await phone.tapAt(s.left + 6, s.top + 8, 800); };
    await phone.tap('#ball', undefined, 350); await phone.tap('#menu button', '放材料', 600);
    const tiles = await phone.eval(() => [...document.querySelectorAll('#menu .tile')].map(t => { const a = t.getBoundingClientRect(), s = t.querySelector('svg').getBoundingClientRect(),
      m = t.parentNode.getBoundingClientRect(); return [t.innerText.split('\n')[0], s.top - a.top, a.top - m.top, m.bottom - a.bottom]; }));
    ok('材料小圖整個在按鍵裡，按鍵也沒有被工具列切到', tiles.length === 5 && tiles.every(t => t[1] >= 1 && t[2] >= 0 && t[3] >= 0), tiles);
    const row = () => phone.eval(() => [...document.querySelectorAll('#menu button')].map(b => b.offsetLeft + ',' + b.offsetWidth).join(' '));
    const upright = await row(); await phone.tap('#menu .mdir', undefined, 300);
    ok('方向換成橫的，後面的材料不會移位', await row() === upright, [upright, await row()]); await phone.tap('#menu .mdir', undefined, 300);
    await phone.tap('#ball', undefined, 500);
    await phone.tap('#vMat', undefined, 700);
    let s = await state(); ok('沒選東西時工具箱是收起的', !s.menuOpen, s.menu);
    await selectStud(); s = await state();
    ok('點材料：工具箱自己打開，沒有遮罩', s.selected === 1 && s.menuOpen && s.menuAuto === '1' && s.scrim === 'none', [s.selected, s.menuOpen, s.scrim]);
    ok('選單有 放材料、再放一支、轉向、刪除、鎖住不動', ['放材料', '再放一支', '轉向', '刪除', '鎖住不動'].every(x => s.menu.includes(x)), s.menu);
    ok('復原鍵留在畫面上', s.undoShown);
    await phone.tap('#ov .chip'); s = await state();
    ok('點黃色數字一下就開鍵盤，選單讓開', s.sheet === 'flex' && !s.menuOpen, [s.sheet, s.menuOpen]);
    await phone.escape(); s = await state();
    ok('關掉鍵盤：還選著，選單回來', s.selected === 1 && s.menuOpen && s.sheet === 'none', [s.selected, s.menuOpen, s.sheet]);
    const before = item(s, 1), x0 = before.left + 10, y0 = before.top + 12;
    await phone.drag([[x0, y0], [x0 + 64, y0 - 96]], { steps: 8, gap: 25, wait: 600 }); s = await state();
    ok('選單開著也能拖選到的材料', (item(s, 1).x !== before.x || item(s, 1).y !== before.y) && s.menuOpen && s.selected === 1, [before, item(s, 1)]);
    await phone.tap('#vUndo'); s = await state();
    ok('直接點復原：回到原位', item(s, 1).x === before.x && item(s, 1).y === before.y, item(s, 1));
    if (s.selected !== 1) { await selectStud(); s = await state(); }
    await phone.tap('#ball', undefined, 500); s = await state();
    ok('點工具箱一下就收起，材料還選著', !s.menuOpen && s.selected === 1, [s.menuOpen, s.selected]);
    await phone.tap('#ov .chip', undefined, 500); await phone.escape(); s = await state();
    ok('收起之後不會因為同一支材料又自己彈開', !s.menuOpen && s.selected === 1, [s.menuOpen, s.selected]);
    await phone.tap('#ball', undefined, 500); s = await state();
    ok('再點工具箱可以打開', s.menuOpen && s.menu.includes('再放一支'), s.menu);
    await phone.tap('#ball', undefined, 400);
    const blankX = await phone.eval(() => Math.min(innerWidth, document.querySelector('#dock').getBoundingClientRect().left || innerWidth) - 60);
    await phone.tapAt(blankX, 200); s = await state();
    ok('點空白：取消選取，選單收起', s.selected === null && !s.menuOpen, [s.selected, s.menuOpen]);
    await selectStud(); s = await state();
    ok('重新選：選單再打開', s.menuOpen && s.menuAuto === '1', [s.menuOpen, s.menuAuto]);
    const view = s.view;
    await phone.tap('#menu button', '放材料', 700); s = await state();
    ok('放材料：出現材料列，視角沒動', s.menu.some(x => x.includes('角材立放')) && sameView(s.view, view), [s.view, view]);
    await phone.tap('#menu button', '角材立放', 800); s = await state();
    ok('第一個位置是「貼在選的那支右邊」而且在畫面內', s.pins && s.pins[0].label === '貼在選的那支右邊' && s.pins[0].x === 27 && s.pins[0].y === 1670 &&
      s.pins[1].label === '放在選的那支上面' && s.pins[0].sx > 0 && s.pins[0].sx < phone.width && s.pins[0].sy > 40 && s.pins[0].sy < phone.height - 60, s.pins && s.pins.slice(0, 2));
    await phone.tap('#ov .pin', undefined, 900); s = await state();
    ok('放在旁邊：視角沒動，新的那支被選到、選單開著', !!item(s, 3) && item(s, 3).x === 27 && item(s, 3).y === 1670 && sameView(s.view, view) &&
      s.selected === 3 && s.menuOpen, [item(s, 3), s.view, s.selected]);
    await phone.tap('#menu button', '放材料'); await phone.tap('#menu button', '角材立放', 700); s = await state();
    const origin = item(s, 1), spot = await phone.eval(([x, y]) => { for (let dx = 120; dx < 400; dx += 20) for (const dy of [-50, -30, -80, 20]) {
      const e = document.elementFromPoint(x + dx, y + dy); if (e && !e.closest('.pin,#bar,#dock,#menu,#ball,#toast')) return [x + dx, y + dy]; } return null; }, [origin.left, origin.top]);
    assert(spot, 'No free spot on the canvas to tap');
    await phone.tapAt(spot[0], spot[1], 900); s = await state();
    ok('放材料時點空白處也能放，視角沒動', s.items.length === 4 && sameView(s.view, view), [s.items.length, s.view]);
    await phone.tap('#menu button', '刪除'); s = await state();
    ok('刪除：少一支，選單收起', s.items.length === 3 && !s.menuOpen && s.selected === null, [s.items.length, s.menuOpen, s.selected]);
  },

  /* 拖、拉長、打尺寸、轉向、點放：材料之間永遠不重疊 */
  async 'no-overlap'(phone, ok) {
    const state = () => phone.eval(read.section);
    const load = async items => { await phone.fresh({ 'gz-sec': section(items) }); await phone.tap('#vMat', undefined, 700); };
    const select = async id => { const target = item(await state(), id); await phone.tapAt(target.cx, target.cy, 750); return state(); };
    const menuTap = async text => { if (!(await phone.has('#menu button', text))) await phone.tap('#ball', undefined, 300); await phone.tap('#menu button', text); };

    await load([board(1, 0, 1300, 400), stud(2, 200, 1500)]);
    let s = await select(2), a = item(s, 2);
    await phone.drag([[a.cx, a.cy], [a.cx, item(s, 1).cy + 2]], { steps: 14 }); s = await state();
    ok('把角材往下拖到板上：停在板面上，不重疊', s.overlaps.length === 0 && item(s, 2).y === 1317, [item(s, 2), s.overlaps]);
    a = item(s, 2); await phone.drag([[a.cx, a.cy], [a.cx, a.cy + 90]], { steps: 14 }); s = await state();
    ok('繼續往下拖過板：跳到另一邊，仍不重疊', s.overlaps.length === 0 && (item(s, 2).y + 33 <= 1300 || item(s, 2).y >= 1317), [item(s, 2), s.overlaps]);

    await load([board(1, 0, 1300, 300), stud(2, 500, 1290)]);
    s = await select(1); if (!s.handle) s = await select(1);
    await phone.drag([s.handle, [item(s, 2).cx + 60, s.handle[1]]], { steps: 20 }); s = await state();
    ok('把板的一端拉過角材：停在角材面（500）', s.overlaps.length === 0 && item(s, 1).w === 500, [item(s, 1), s.toast]);
    const steps = s.undoSteps;
    await menuTap('裁長度'); for (const digit of '800') await phone.tap('#sheet button', new RegExp('^' + digit + '$'), 250);
    await phone.tap('#sheet button', /^(確定|好)$/, 700); s = await state();
    ok('打長度 800 會壓到角材：拒絕並說明，不留復原紀錄', item(s, 1).w === 500 && s.overlaps.length === 0 && /會壓到/.test(s.toast) && s.undoSteps === steps, [item(s, 1), s.toast]);

    await load([board(1, 0, 1300, 400), stud(2, 100, 1317), stud(3, 127, 1317)]);
    s = await select(2); const steps2 = s.undoSteps;
    await menuTap('轉向'); s = await state();
    ok('轉向會壓到隔壁：拒絕，尺寸不變，不留復原紀錄', item(s, 2).w === 27 && item(s, 2).h === 33 && s.overlaps.length === 0 && /會壓到/.test(s.toast) && s.undoSteps === steps2, [item(s, 2), s.toast]);

    await load([board(1, 0, 1300, 400), stud(2, 0, 1317)]);
    await phone.tap('#ball', undefined, 350); await phone.tap('#menu button', '放材料', 500); await phone.tap('#menu button', '角材立放', 700);
    s = await state(); await phone.tapAt(item(s, 1).cx + 30, item(s, 1).cy, 800); s = await state();
    ok('放角材時直接點在板上：落在旁邊，不會疊進去', s.items.length === 3 && s.overlaps.length === 0, [s.items.map(i => [i.id, i.x, i.y]), s.overlaps]);

    await load([board(1, 0, 1300, 600), stud(2, 0, 1317), stud(3, 300, 1500), stud(4, 700, 1300), board(5, 800, 1500, 300),
      { id: 6, k: 'ply', stud: false, w: 9, h: 500, x: 650, y: 1350, fixed: false }]);
    let seed = 7, bad = 0, moved = 0; const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 120; i++) {
      s = await state(); const id = 2 + Math.floor(random() * 5); let target = item(s, id);
      if (target.cx < 5 || target.cx > phone.width - 5 || target.cy < 60 || target.cy > phone.height - 70) continue;
      if (s.selected !== id) { await phone.tapAt(target.cx, target.cy, 330); s = await state(); if (s.selected !== id) continue; target = item(s, id); }
      const was = JSON.stringify([target.x, target.y, target.w, target.h]), to = [40 + random() * (phone.width - 80), 90 + random() * (phone.height - 200)];
      await phone.drag([[target.cx, target.cy], to], { steps: 8, gap: 8, wait: 120, each: async () => { if (await phone.eval(read.overlap)) bad++; } });
      s = await state(); target = item(s, id); if (JSON.stringify([target.x, target.y, target.w, target.h]) !== was) moved++; if (s.overlaps.length) bad++;
    }
    ok('隨機拖 120 次：材料有移動，途中和放手後都沒有重疊', bad === 0 && moved > 20 && s.overlaps.length === 0, { bad, moved, overlaps: s.overlaps });
  },

  /* 放大看板尾→把長板裁短→畫面自己重新取景，看得到整塊板和牆 */
  async 'cut-reframe'(phone, ok) {
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1270)], 2) });
    const state = async () => { const s = await phone.eval(read.section); return { ...s, last: s.items[s.items.length - 1] }; };
    await phone.tap('#ball', undefined, 350); await phone.tap('#menu button', '放材料', 500);
    if ((await phone.eval(() => document.querySelector('#menu button.mdir').innerText)).includes('直的')) await phone.tap('#menu button.mdir', undefined, 300);
    await phone.tap('#menu button', '木心板', 700); await phone.tap('#ov .pin', undefined, 900);
    let s = await state();
    ok('放一塊橫的長板：被選到，整塊在畫面內', s.last.w === 2440 && s.selected === s.last.id && s.last.left >= 0 && s.last.right <= s.width, [s.last.left, s.last.right]);
    assert(s.handle, 'The length handle of the selected board is not visible');
    for (let i = 0; i < 6; i++) await phone.wheel(s.handle[0], s.handle[1], -300);
    await pause(600); s = await state();
    ok('在板尾放大：牆已經在畫面外', s.wallX < 0 && !!s.handle, [s.wallX, s.handle]);
    const [hx, hy] = s.handle;
    await phone.drag([[hx, hy], [12, hy]], { steps: 30, gap: 16, wait: 900 }); s = await state();
    ok('裁短之後：不用動視角就看得到整塊板和牆', s.last.w < 2440 && s.last.left >= 0 && s.last.right <= s.width - 4 && s.wallX >= 0 && s.last.top > 44, [s.last.w, s.last.left, s.last.right, s.wallX]);
    ok('板在畫面上夠大可以操作', s.last.w * s.view[0] >= 34 || s.last.h * s.view[0] >= 8, s.last.w * s.view[0]);
    const view = s.view, length = s.last.w;
    await phone.drag([s.handle, [s.handle[0] - 40, s.handle[1]]], { steps: 8, gap: 16, wait: 700 }); s = await state();
    ok('整塊都看得到時微調：長度有變，視角不動', s.last.w < length && s.view[0] === view[0] && s.view[1] === view[1], [view, s.view, length, s.last.w]);
    await phone.tap('#vUndo', undefined, 500); await phone.tap('#vUndo'); s = await state();
    ok('復原兩次：回到 2440', s.last.w === 2440, s.last.w);
    await phone.eval(() => document.querySelector('#klist [data-k]:last-child')?.click()); await pause(500);
    if (!await phone.has('#menu button', '裁長度')) await phone.tap('#ball');
    await phone.tap('#menu button', '裁長度', 700);
    /* 手機橫放又有網址列時，高度只剩 320～340 */
    for (const height of phone.width < phone.height ? [phone.height] : [430, 390, 372, 370, 340, 320]) {
      await phone.send('Emulation.setDeviceMetricsOverride', { width: phone.width, height, deviceScaleFactor: 1, mobile: true }); await pause(700);
      const pad = await phone.eval(() => { const b = q => { const r = q.getBoundingClientRect(); return [r.top, r.bottom, r.height]; }, sheet = document.getElementById('sheet');
        return { window: b(sheet.querySelector('.readout')), keys: [...sheet.querySelectorAll('.keys .btn,.chips .btn')].map(b), spec: [...sheet.querySelectorAll('.spec .btn')].map(b), head: b(sheet.querySelector('.sh')),
          cut: b(sheet.querySelector('.readout .cut')) }; });
      ok(`${phone.width}x${height}：裁板的數字窗沒有被上下的鍵蓋住，數字鍵和「整片」鍵都在畫面裡、至少 40 高`, pad.keys.length === 18 && pad.keys.every(k => k[0] >= pad.window[1] && k[1] <= height && k[2] >= 40) &&
        pad.spec.length === 2 && pad.spec.every(k => k[0] >= pad.head[1] - 1 && k[1] <= pad.window[0] && k[2] >= 40) && pad.cut[0] >= pad.window[0] && pad.cut[1] <= pad.window[1], pad);
    }
  },

  /* 數字鍵盤打算式：裁板 2440 − 17 − 17；剖面「再放一支」自己打間隔、平分 */
  async 'keypad-calc'(phone, ok) {
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 0), { id: 2, k: 'core', stud: false, w: 17, h: 2440, x: 27, y: 0, fixed: false }], 3) });
    const where = `${phone.width}x${phone.height}`, key = async s => { for (const x of s) await phone.tap(/\d/.test(x) ? `#sheet [data-n="${x}"]` : `#sheet [data-op="${x}"]`, undefined, 90); await pause(250); };
    const pad = () => phone.eval(() => { const b = q => { const r = q.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, sheet = document.getElementById('sheet'), ro = sheet.querySelector('.readout');
      return { open: sheet.style.display !== 'none' && !!sheet.offsetParent, text: sheet.innerText, note: ro ? ro.innerText.replace(/\s+/g, ' ') : '', ro: ro && b(ro), keys: [...sheet.querySelectorAll('.keys .btn,.chips .btn')].map(b),
        answer: ro && ro.querySelector('.sum b') && b(ro.querySelector('.sum b')), W: innerWidth, H: innerHeight }; });
    const act = async (id, name) => { await phone.eval(k => document.querySelector(`#klist [data-k="${k}"]`)?.click() ?? [...document.querySelectorAll('#klist [data-k]')].find(e => e.dataset.k.endsWith(k))?.click(), String(id)); await pause(500);
      if (!await phone.has('#menu button', name)) await phone.tap('#ball'); await phone.tap('#menu button', name, 700); };
    const fits = p => p.keys.every(([l, t, r, b]) => l >= 0 && r <= p.W && b <= p.H && r - l >= 40 && b - t >= 40 && t >= p.ro[3]);
    await act(2, '裁長度'); const p0 = await pad(); await key('−17−17'); let p = await pad();
    ok(`${where}：裁板直接按 − 17 − 17，數字窗寫出算式和 2,406`, /2,440 − 17 − 17 ＝ 2,406 mm/.test(p.note) && /裁掉 34/.test(p.note), p.note);
    ok(`${where}：打算式時鍵不會跳動，都在畫面裡、至少 40×40，答案沒有超出數字窗`, fits(p) && JSON.stringify(p.keys) === JSON.stringify(p0.keys) && p.answer[1] >= p.ro[1] && p.answer[3] <= p.ro[3] && p.answer[2] <= p.ro[2], [p0.keys, p]);
    await key('−'); await phone.tap('#sheet [data-ok]', undefined, 400); p = await pad();
    ok(`${where}：算式沒打完按確定：不關，說後面還沒打數字`, p.open && /− 後面還沒打數字/.test(p.note), p.note);
    await phone.tap('#sheet [data-bk]', undefined, 150); await phone.tap('#sheet [data-ok]', undefined, 700); let s = await phone.eval(read.section);
    ok(`${where}：確定後板長 2,406`, item(s, 2).h === 2406, item(s, 2));
    await act(1, '再放一支'); await phone.tap('#sheet [data-own]', undefined, 500); await key('916÷3'); p = await pad();
    ok(`${where}：再放一支打 916 ÷ 3，寫出每格 305.3，鍵都按得到`, /916 ?÷ ?3/.test(p.note) && /每格 305\.3/.test(p.note) && fits(p), p);
    await phone.tap('#sheet [data-ok]', undefined, 500); p = await pad();
    ok(`${where}：回到再放一支，寫著平分和支數`, /916 平分 3 格，每格 305\.3/.test(p.text) && /再放 3 支/.test(p.text), p.text);
    await phone.tap('#sheet [data-all]', undefined, 700); s = await phone.eval(read.section);
    ok(`${where}：平分放好三支：305、611、916`, String(s.items.filter(i => i.k === 'studV').map(i => i.y)) === '0,305,611,916' && /平分 3 格/.test(s.toast), [s.items, s.toast]);
    await phone.tap('#vUndo', undefined, 600); s = await phone.eval(read.section);
    ok(`${where}：復原一次，三支一起拿掉`, s.items.filter(i => i.k === 'studV').length === 1, s.items);
    await act(1, '再放一支'); await phone.tap('#sheet [data-own]', undefined, 500); await key('305'); await phone.tap('#sheet [data-ok]', undefined, 500); await phone.tap('#sheet [data-one]', undefined, 700); s = await phone.eval(read.section);
    ok(`${where}：間隔自己打 305，只放一支`, String(s.items.filter(i => i.k === 'studV').map(i => i.y)) === '0,305', s.items);
  },

  /* 複製裁好的小片木心板（冷氣旁那種），再拖到另一支角材旁邊 */
  async 'copy-board'(phone, ok) {
    const core = { id: 1, k: 'core', stud: false, w: 17, h: 80, x: 60, y: 1500, fixed: false, spec: '48', edge: 'long' };
    await phone.fresh({ 'gz-sec': section([stud(2, 0, 1547), core, stud(3, 77, 1506), stud(4, 300, 1506), { id: 5, k: 'cal', stud: false, w: 240, h: 6, x: 87, y: 1494, fixed: false }], 6) });
    const where = `${phone.width}x${phone.height}`; await phone.eval(() => [...document.querySelectorAll('#klist [data-k]')].find(e => /木心板/.test(e.getAttribute('aria-label')))?.click()); await pause(700);
    let s = await phone.eval(read.section);
    if (!s.menuOpen) { await phone.tap('#ball', undefined, 500); s = await phone.eval(read.section); }
    ok(`${where}：選到板子，動作列有「複製」和「接一片」，字都完整`, s.selected === 1 && s.menu.includes('複製') && s.menu.includes('接一片') && !s.menu.includes('再放一支') && !s.menuCut.length, [s.selected, s.menu, s.menuCut]);
    const view = s.view; await phone.tap('#menu button', '複製', 800); s = await phone.eval(read.section); const made = s.items[s.items.length - 1], src = item(s, 1);
    ok(`${where}：複製出一片一樣大的，放在旁邊空位、已經選好`, s.items.length === 6 && made.k === 'core' && made.w === 17 && made.h === 80 && made.x === 154 && made.y === 1500 && s.selected === made.id, made);
    ok(`${where}：原來那片和複製的都看得到，畫面不亂跳，提示可以復原`, sameView(view, s.view) && src.left >= 0 && made.right <= s.width && /複製好了，長 80/.test(s.toast) && /復原/.test(s.toast), [view, s.view, src, made, s.toast]);
    const to = Math.round((327 - 154) * s.view[0]); await phone.drag([[made.cx, made.cy], [made.cx + to, made.cy]], { steps: 24, gap: 16, wait: 700 }); s = await phone.eval(read.section);
    ok(`${where}：手指直接拖，貼到右邊那支角材外面`, s.items.length === 6 && s.items[s.items.length - 1].x === 327 && s.items[s.items.length - 1].y === 1500 && !await phone.eval(read.overlap), s.items[s.items.length - 1]);
    await phone.tap('#vUndo', undefined, 500); await phone.tap('#vUndo', undefined, 600); s = await phone.eval(read.section);
    ok(`${where}：復原兩次，回到複製前`, s.items.length === 5 && item(s, 1).x === 60, s.items.length);
  },

  /* 角材拖到兩片矽酸鈣板的接縫：中心自己對到縫，兩邊各吃一半 */
  async 'center-snap'(phone, ok) {
    const cal = (id, x) => ({ id, k: 'cal', stud: false, w: 915, h: 6, x, y: 1200, fixed: false, spec: '36', edge: 'short' });
    await phone.fresh({ 'gz-sec': section([cal(1, 0), cal(2, 915), stud(3, 700, 1206)], 4) });
    const where = `${phone.width}x${phone.height}`;
    await phone.eval(() => [...document.querySelectorAll('#klist [data-k]')].find(e => /角材/.test(e.getAttribute('aria-label')))?.click()); await pause(700);
    let s = await phone.eval(read.section), it = item(s, 3);
    await phone.drag([[it.cx, it.cy], [it.cx + (208 * s.view[0]), it.cy]], { steps: 24, gap: 16, wait: 600 }); s = await phone.eval(read.section); it = item(s, 3);
    ok(`${where}：拖到差 6 mm 的地方放開，中心停在板縫（915）上，底還是貼著板`, it.x === 902 && it.y === 1206, it);
    ok(`${where}：提示寫中心對到板縫、各吃一半，可以復原`, /中心對到板縫，兩邊各吃一半/.test(s.toast) && /復原/.test(s.toast), s.toast);
    await phone.tap('#vUndo', undefined, 500); s = await phone.eval(read.section); ok(`${where}：復原一次回到原位`, item(s, 3).x === 700, item(s, 3));
  },

  /* 清空畫布要確認，而且可以復原、重做 */
  /* Claude 娘：用假回覆，不連線。看的是「一步一步做給人看、畫布沒被蓋住、停得下來、整次退得掉」。 */
  async assistant(phone, ok) {
    const where = `${phone.width}x${phone.height}`, base = phone.url;
    await phone.fresh(); ok(`${where}：平常的網址沒有助手`, await phone.eval(() => !document.getElementById('as-fab') && !window.__gzAssist));
    phone.url = base + (base.includes('?') ? '&' : '?') + 'ai'; await phone.fresh({ 'gz-sec': section([], 1) });
    await phone.eval(() => { const A = __gzAssist.AS, U = (id, name, input) => ({ type: 'tool_use', id, name, input }), room = { points: [[0, 0], [4200, 0], [4200, 3300], [0, 3300]], name: '主臥' };
      const R = window.__replies = [{ stop_reason: 'tool_use', content: [U('a', 'draw_room', room), U('b', 'opening', { room: 1, wall: 1, type: 'window', from_start: 1200, width: 1800, height: 1200, sill: 900 }), U('c', 'cut_section', { room: 1, look: 'left', at: 2100, height: 2700 })] },
        { stop_reason: 'tool_use', content: [U('d', 'go_to', { page: 'section', section: 'A' }), U('e', 'place_material', { material: 'stud', x: 150, y: 2667 }), U('f', 'place_material', { material: 'calcium', x: 150, y: 2661, width: 915, height: 6 }), U('g', 'place_material', { material: 'stud', x: 160, y: 2667 }), U('h', 'bill', { of: 'section' })] },
        { stop_reason: 'end_turn', content: [{ type: 'text', text: '剖面 A 畫好了。' }] },
        { stop_reason: 'tool_use', content: Array.from({ length: 9 }, (_, i) => U('s' + i, 'place_material', { material: 'stud', x: 300 + i * 100, y: 0 })) }];
      window.__sent = []; A.makeClient = () => ({ beta: { messages: { stream: q => { __sent.push(q.messages.length); const m = R.shift(); return { on() {}, abort() {}, finalMessage: () => new Promise(r => setTimeout(() => r({ ...m, usage: {} }), 250)) }; } } } }); });
    const look = () => phone.eval(() => { const box = e => e && e.offsetParent ? (r => [r.left, r.top, r.right, r.bottom].map(Math.round))(e.getBoundingClientRect()) : null, q = s => document.querySelector(s);
      return { busy: __gzAssist.AS.busy, strip: box(q('#as-strip')), panel: box(q('#as-panel')), fab: box(q('#as-fab')), dock: box(q('#dock')), say: q('#as-strip p').textContent, items: __gz.items.length, rooms: __gz.plan.rooms.length, cuts: (__gz.plan.sections || []).length, page: __gz.page,
        toast: q('#toast').offsetParent ? q('#toast').innerText : '', share: box(q('[data-sd-share]')), log: [...document.querySelectorAll('.as-log p')].map(e => e.className + ' ' + e.innerText), steps: __gzAssist.AS.steps }; });
    const until = async (test, ms = 15000) => { const end = Date.now() + ms; let s; do { s = await look(); if (test(s)) return s; await pause(60); } while (Date.now() < end); return s; };
    const ask = async t => { await phone.tap('#as-fab', undefined, 250); await phone.eval(v => { const a = document.querySelector('#as-panel textarea'); a.value = v; a.dispatchEvent(new Event('input')); }, t); await phone.tap('#as-panel form .pri', undefined, 120); };
    await ask('照圖做窗邊的剖面'); let s = await until(v => v.rooms === 1);
    ok(`${where}：做的時候對話收起來，只有一條蓋在工具列上，畫布沒有少`, s.busy && !s.panel && !s.fab && s.strip && (phone.width > phone.height ? s.strip[0] >= s.dock[0] - 12 : s.strip[1] >= s.dock[1] - 12), s);
    ok(`${where}：那一條寫著正在做什麼`, /主臥|窗/.test(s.say), s.say); ok(`${where}：一步一步來，房間好了剖面還沒切`, s.cuts === 0, s);
    await phone.tapAt(phone.width / 2, phone.height / 2, 80); s = await look(); ok(`${where}：做的時候點畫布，說要先按停止`, /先按「停止」/.test(s.toast), s.toast);
    s = await until(v => !v.busy); ok(`${where}：平面、剖面、材料都照順序做好，重疊的那支沒放`, s.rooms === 1 && s.cuts === 1 && s.items === 2 && s.page === 'sec' && s.steps === 5, s);
    ok(`${where}：打開的料單沒有被那一條蓋住`, s.share && (phone.width > phone.height ? s.share[2] <= s.strip[0] + 1 : true), [s.share, s.strip]);
    const covered = await phone.eval(() => { const b = document.querySelector('[data-sd-share]'); b.scrollIntoView(); const r = b.getBoundingClientRect(); return !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }); ok(`${where}：料單最下面的鍵按得到`, !covered);
    await phone.tap('#as-strip [data-as="open"]', undefined, 300); s = await look(); ok(`${where}：看得到每一步和回覆，沒做成的寫原因`, s.log.some(t => /bad/.test(t) && /會壓到/.test(t)) && /畫好了/.test(s.log.at(-1)), s.log);
    await phone.tap('#as-panel [data-as="undo"]', undefined, 500); s = await look(); ok(`${where}：一鍵把整次退掉`, s.rooms === 0 && s.cuts === 0 && s.items === 0 && !s.panel, s);
    await phone.eval(() => __gz.switchPage('sec')); await ask('放一排'); s = await until(v => v.items >= 2); await pause(700); await phone.tap('#as-strip [data-as="stop"]', undefined, 100); s = await until(v => !v.busy);
    ok(`${where}：按停止就停，沒有把剩下的做完`, s.items >= 2 && s.items < 9, s.items); await phone.tapAt(phone.width / 2, phone.height / 2, 200); s = await look(); ok(`${where}：做完以後一碰畫布，工具列就回來`, !s.strip && !!s.fab, s);
    ok(`${where}：對話只往後加`, await phone.eval(() => __sent.join() === '1,3,5,7'), await phone.eval(() => __sent)); phone.url = base;
  },
  async 'clear-canvas'(phone, ok) {
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1270), board(2, 0, 1303, 400)], 3) });
    const count = async () => (await phone.eval(read.section)).items.filter(i => !i.rc).length;
    await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', '清空畫布', 500);
    ok('點清空畫布先問，不會直接清', await count() === 2);
    await phone.tap('#bar button', '清空'); ok('確認後清空', await count() === 0);
    await phone.tap('#vUndo', undefined, 500); ok('復原：兩支都回來', await count() === 2);
    await phone.tap('#vRedo', undefined, 500); ok('重做：再清空', await count() === 0);
  },

  /* 手指畫輪廓→逐面填尺寸；差很多的尺寸要確認（重新整理後也要）；鍵盤復原 */
  async 'outline-dimensions'(phone, ok) {
    const state = () => phone.eval(read.plan);
    const draw = async () => { await phone.fresh(); await phone.eval(() => __gz.switchPage('plan')); await pause(600);
      await phone.tap('.pl-empty button', undefined, 500); await phone.drag([...L_STROKE], { gap: 12, wait: 800 }); };

    await draw(); let s = await state();
    ok('畫完自動圍起來，鍵盤停在第 1 面，尺寸都還沒填', s.rooms === 1 && /第 1 面／共 6 面/.test(s.keypad || '') && s.values.every(v => v == null), s);
    await phone.type(3600); await phone.key('next'); s = await state();
    ok('第 1 面填 3600，換到第 2 面', s.values[0] === 3600 && /第 2 面/.test(s.keypad || ''), s);
    await phone.type(300); await phone.key('next'); s = await state();
    ok('第 2 面畫的約 2300 卻填 300：先問，不直接套用', /和畫的形狀差很多.*確定嗎/.test(s.bar) && s.values[1] == null, s);
    await phone.tap('#bar button', '重打'); s = await state();
    ok('重打：沒有改到圖，還在第 2 面', s.bar === '' && s.values[1] == null && /第 2 面/.test(s.keypad || ''), s);
    await phone.key('done'); await pause(500); await phone.reload();
    s = await state(); await phone.tapAt(s.inside[0], s.inside[1], 800);
    s = await state(); ok('重新整理後點房間：鍵盤回到還沒填的那一面', /第 2 面/.test(s.keypad || '') && s.values[0] === 3600, s);
    await phone.type(300); await phone.key('next'); s = await state();
    ok('重新整理後填 300：一樣會問', /和畫的形狀差很多.*確定嗎/.test(s.bar) && s.values[1] == null, s);

    await draw(); await phone.type(3000); await phone.key('next');
    await phone.key('undo'); s = await state();
    ok('鍵盤復原：收回剛填的尺寸，輪廓還在，回到第 1 面', s.rooms === 1 && s.values.every(v => v == null) && /第 1 面/.test(s.keypad || '') && !/輪廓拿掉了/.test(s.toast), s);
    await phone.key('undo'); s = await state();
    ok('沒有尺寸可收回時再按：輪廓拿掉，並講明按重做可以拿回', s.rooms === 0 && s.keypad === null && /輪廓拿掉了.*重做/.test(s.toast), s);
    await phone.tap('#vRedo', undefined, 500); s = await state(); ok('工具列重做：輪廓回來', s.rooms === 1 && s.values.every(v => v == null), s);
    await phone.tap('#vRedo', undefined, 500); s = await state(); ok('再重做：3000 也回來', s.values && s.values[0] === 3000, s);
  },

  /* 畫房間→畫剖面線→看剖面→放材料→換邊、改切向、刪除、復原→重新整理後還在 */
  async 'cut-line'(phone, ok) {
    const plan = () => phone.eval(read.plan), sec = () => phone.eval(read.section);
    await phone.fresh(); await phone.eval(() => __gz.switchPage('plan')); await pause(600);
    await phone.tap('.pl-empty button', undefined, 500); await phone.drag([...L_STROKE], { gap: 12, wait: 800 });
    for (const value of [3600, 2300, 1500, 1200]) { await phone.type(value); await phone.key('next'); }
    await pause(900); let p = await plan();
    ok('填四面，其餘兩面算出來：房間完成', p.rooms === 1 && JSON.stringify(p.values) === '[3600,2300,1500,1200,2100,3500]' || p.values === null, p.values);
    await phone.tap('#app button', '剖面線'); p = await plan();
    ok('點剖面線：提示點房間裡要切的位置', /點房間裡要切的位置/.test(p.bar), p.bar);
    await phone.tapAt(p.inside[0], p.inside[1], 900); p = await plan();
    ok('點房間上半部：畫出橫切的 A–A′，寬 3600，深度到最遠的牆 2350', p.cuts === 1 && p.cut.axis === 'h' && p.cut.width === 3600 && p.cut.depth === 2350 && p.cut.maxDepth === 2350, p.cut);
    const first = p.cut;
    await phone.tap('#app button', '看剖面', 1200); let s = await sec();
    ok('看剖面：剖面頁的寬度來自平面', s.page === 'sec' && s.roomWidth === 3600 && /A–A/.test(s.header || ''), [s.page, s.roomWidth, s.header]);
    await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', '放材料'); await phone.tap('#menu button, #sheet button', '角材立放', 800);
    await phone.tap('#ov .pin', undefined, 900); s = await sec(); p = await plan();
    const placed = s.items.find(i => !i.rc), unlinked = JSON.parse(await phone.eval(() => localStorage.getItem('gz-sec') || '{"items":[]}'));
    ok('材料存進這條剖面線，沒有動到未連平面的那張', p.cut.items.length === 1 && !unlinked.items.some(i => !i.rc), p.cut);
    await phone.eval(() => document.activeElement && document.activeElement.blur());
    await phone.tap('#app button', '回平面圖', 800); p = await plan(); ok('回平面圖', p.page === 'plan');
    const editCut = async label => { await phone.tap('#pkeys [data-qa="pedit"]'); await phone.tap('#sheet [data-edit]', label); };
    await editCut('換邊看'); p = await plan();
    ok('換邊看：方向反過來，材料左右對調，深度改成另一邊最遠的牆 1150', p.cut.side === -first.side && p.cut.items[0] === Math.round(3600 - placed.x - placed.w) && p.cut.depth === 1150, p.cut);
    await editCut('改直切'); p = await plan();
    ok('改直切：寬度變成這個位置上下牆的距離 3500', p.cut.axis === 'v' && p.cut.width === 3500, p.cut);
    await editCut('改橫切'); await editCut('換邊看'); p = await plan();
    ok('改回橫切再換邊：回到原樣', p.cut.axis === 'h' && p.cut.width === 3600 && p.cut.depth === 2350 && p.cut.items[0] === Math.round(placed.x), p.cut);
    await phone.tap('#app button', '刪除', 500); p = await plan();
    if (p.bar && await phone.has('#bar button', '刪除')) await phone.tap('#bar button', '刪除');
    p = await plan(); ok('刪除：平面上沒有剖面線了', p.cuts === 0, p.toast);
    await phone.tap('#vUndo', undefined, 700); p = await plan();
    ok('復原：剖面線和裡面的材料一起回來', p.cuts === 1 && p.cut.items.length === 1 && p.cut.width === 3600, p.cut);
    await phone.reload(); p = await plan();
    ok('重新整理後還在', p.cuts === 1 && p.cut.items.length === 1 && p.cut.depth === 2350, p.cut);
  },

  /* 剖面線的兩個入口：平面工具箱（不用先選房間）、剖面頁的選單 */
  async 'cut-line-entries'(phone, ok) {
    const tenWalls = lRoomPlan(false), room = tenWalls.rooms[0];
    room.pts = [[0, 0], [1160, 0], [1160, 400], [1760, 400], [1760, 2400], [1160, 2400], [1160, 2800], [560, 2800], [560, 1800], [0, 1800]];
    room.t = room.pts.map(() => 120); delete room.measure;
    await phone.fresh({ 'gz-plan': tenWalls, 'gz-page': 'plan' });
    let p = await phone.eval(read.plan); ok('十面牆的房間載入，還沒有剖面線', p.rooms === 1 && p.cuts === 0, p);
    await phone.tap('#ball', undefined, 500);
    ok('平面工具箱裡有剖面線', await phone.has('#menu button', '剖面線'));
    await phone.tap('#menu button', '剖面線', 700); p = await phone.eval(read.plan);
    ok('不用先選房間：直接提示點房間裡要切的位置', /點房間裡要切的位置/.test(p.bar), p.bar);
    await phone.tapAt(p.inside[0], p.inside[1], 900); p = await phone.eval(read.plan);
    ok('點房間裡：剖面線畫好', p.cuts === 1 && /畫好了/.test(p.toast), [p.cuts, p.toast]);

    await phone.fresh({ 'gz-plan': lRoomPlan(false), 'gz-sec': section([stud(1, 0, 1270)], 2), 'gz-page': 'sec' });
    await phone.tap('#vMat', undefined, 500);
    const target = item(await phone.eval(read.section), 1); await phone.tapAt(target.left + 6, target.top + 8, 700);
    const s = await phone.eval(read.section);
    ok('剖面頁選著材料時，選單裡也有「從平面圖切剖面」', s.menu.some(x => x.includes('切剖面')), s.menu);
    await phone.tap('#menu button', '切剖面', 800); p = await phone.eval(read.plan);
    ok('點下去：跳到平面圖並提示點要切的位置', p.page === 'plan' && /點房間裡要切的位置/.test(p.bar), [p.page, p.bar]);
  },

  /* 重新整理後回到同一張剖面（連平面的、未連平面的都一樣） */
  async 'reopen-section'(phone, ok) {
    const loose = section([stud(1, 0, 1270), stud(2, 0, 300), { id: 3, k: 'core', stud: false, w: 17, h: 1220, x: 27, y: 200, fixed: false },
      { id: 4, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 3200, y: 2300, fixed: false }, { id: 5, k: 'studH', stud: true, w: 33, h: 27, x: 1200, y: 2773, fixed: false }], 6);
    await phone.fresh({ 'gz-plan': lRoomPlan(true), 'gz-sec': loose, 'gz-page': 'plan' });
    const state = async () => { const s = await phone.eval(read.section); return { page: s.page, header: s.header, materials: s.items.filter(i => !i.rc).length }; };
    const at = (await phone.eval(read.plan)).cutAt; await phone.tapAt(at[0], at[1], 700);
    await phone.tap('#app button', '看剖面', 900); let s = await state();
    ok('從平面打開連動的剖面 A–A′', s.page === 'sec' && /A–A/.test(s.header || ''), s);
    await phone.reload(); s = await state();
    ok('重新整理：還在 A–A′，裡面的材料也在', s.page === 'sec' && /A–A/.test(s.header || '') && s.materials === 1, s);
    await phone.tap('#app [data-sc-switch]'); await phone.tap('#sheet button', '未連', 800); s = await state();
    ok('切到未連平面的剖面', !/A–A/.test(s.header || '') && s.materials === 4, s);
    await phone.reload(); s = await state();
    ok('重新整理：留在未連平面的那張', s.page === 'sec' && !/A–A/.test(s.header || '') && s.materials === 4, s);
  },

  /* 我的範本：命名儲存→重新整理後有小圖→打開→改名→刪除→復原 */
  async templates(phone, ok) {
    const materials = [stud(1, 0, 1270), { id: 2, k: 'core', stud: false, w: 17, h: 1220, x: 27, y: 200, fixed: false }];
    await phone.fresh({ 'gz-sec': section(materials, 3) });
    const count = async () => (await phone.eval(read.section)).items.filter(i => !i.rc).length, store = () => phone.eval(() => localStorage.getItem('gz-tpls') || '');
    const library = async () => { await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', /^範本/, 700); };
    await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', '存成範本', 700);
    await phone.typeInto('#sheet input', '我的牆面'); await phone.tap('#sheet button', '儲存', 800);
    ok('命名儲存：範本存進這台手機', /我的牆面/.test(await store()));
    await phone.tap('#ball', undefined, 400); if (!(await phone.has('#menu button', '清空畫布'))) await phone.tap('#ball', undefined, 400);
    await phone.tap('#menu button', '清空畫布', 400); await phone.tap('#bar button', '清空', 700);
    ok('清空畫布', await count() === 0);
    await phone.reload(); await library();
    ok('重新整理後範本庫看得到「我的牆面」，而且有小圖', await phone.has('#sheet button', '我的牆面') && await phone.eval(() => document.querySelectorAll('#sheet svg').length > 0));
    await phone.tap('#sheet button', '我的牆面', 800); if (await phone.has('#sheet button', /^打開/)) await phone.tap('#sheet button', /^打開/, 800);
    const opened = (await phone.eval(read.section)).items.filter(i => !i.rc).map(i => [i.k, i.w, i.h, i.x, i.y]);
    ok('打開：兩支材料回到原來的位置', JSON.stringify(opened) === JSON.stringify(materials.map(i => [i.k, i.w, i.h, i.x, i.y])), opened);
    await phone.tap('#vUndo', undefined, 500); ok('打開範本可以復原', await count() === 0);
    await library(); await phone.tap('#sheet button', '改名');
    await phone.typeInto('#sheet input', '客廳隔間'); await phone.tap('#sheet button', /^(儲存|確定|改名)$/, 700);
    ok('改名', /客廳隔間/.test(await store()) && !/我的牆面/.test(await store()));
    await phone.tap('#sheet button', '刪除', 700);
    if (await phone.has('#bar button, #sheet button', /^刪除$/)) await phone.tap('#bar button, #sheet button', /^刪除$/);
    ok('刪除', !/客廳隔間/.test(await store()));
    await phone.tap('#toast button', '復原', 700); ok('從提示上的復原可以拿回來', /客廳隔間/.test(await store()));
  },

  /* 磁磚：從選單貼到牆上、改高度；角材在磁磚高度內貼磁磚面、以上貼 RC 牆面；不壓到東西；重新整理、清空後都還在 */
  async 'wall-tile'(phone, ok) {
    await phone.fresh();
    const state = () => phone.eval(read.section), tiles = s => s.items.filter(i => i.tile), studs = s => s.items.filter(i => !i.rc);
    const startTile = async () => { await phone.tap('#ball', undefined, 500); await phone.tap('#menu button', '樑柱磁磚', 700);
      await phone.tap('#sheet [data-tile]', undefined, 900); };
    const tapWall = async right => { const s = await state();
      await phone.tapAt(right ? s.wallX + s.roomWidth * s.view[0] - 12 : s.wallX + 12, s.view[2] - 700 * s.view[0], 900); };
    /* 離按鍵太近的空白，瀏覽器會把手指算給旁邊的按鍵：四周 26px 都要是空的 */
    const deselect = async () => { const spot = await phone.eval(() => { const D = [-26, 0, 26], key = '.chip,.tag,.pin,#bar,#dock,#menu,#ball,#toast';
      for (let x = innerWidth * 0.55; x > 60; x -= 20) for (let y = 170; y < innerHeight - 120; y += 20) {
        const e = document.elementFromPoint(x, y); if (e && (e.id === 'cv' || e.closest('#cv')) &&
          !D.some(dx => D.some(dy => document.elementFromPoint(x + dx, y + dy)?.closest(key)))) return [x, y]; } return null; });
      assert(spot, 'No free spot on the canvas to tap'); await phone.tapAt(spot[0], spot[1], 600); };
    const pin = async label => { const s = await state(), i = s.pins.findIndex(c => c.label === label); assert(i >= 0, 'No such position: ' + label);
      const at = await phone.eval(i => { const e = document.querySelectorAll('#ov .pin')[i]; e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i); await phone.tapAt(at[0], at[1], 900); };
    const placeStud = async label => { await deselect(); await phone.tap('#ball', undefined, 500); await phone.tap('#menu button', '放材料', 700);
      await phone.tap('#menu button', '角材立放', 900); await pin(label); };

    await startTile(); await tapWall(false); let s = await state(), t = tiles(s)[0];
    ok('點左牆：磁磚從地板貼到 1,200，而且選到它', tiles(s).length === 1 && t.x === 0 && t.y === 0 && t.h === 1200 && s.selected === t.id, s.items);
    const asked = await phone.eval(() => { const sheet = document.getElementById('sheet'), buttons = [...sheet.querySelectorAll('button')].map(b => b.getBoundingClientRect());
      return { text: sheet.innerText.replace(/\n/g, ' '), inside: buttons.every(r => r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1) }; });
    ok('加完馬上問凸出多少，並說明用角材怎麼量', s.sheet === 'flex' && /磁磚比牆面凸出多少/.test(asked.text) && /拿角材貼著磁磚往上靠/.test(asked.text), asked.text.slice(0, 80));
    ok('說明加上去之後，鍵盤每個鍵都還在畫面裡', asked.inside);
    for (const digit of '15') await phone.tap('#sheet button', new RegExp('^' + digit + '$'), 250);
    await phone.tap('#sheet button', /^確定$/, 800); s = await state();
    ok('填量到的 15：磁磚凸出 15', tiles(s)[0].w === 15 && tiles(s)[0].x === 0 && s.sheet === 'none', tiles(s));
    ok('磁磚的動作沒有轉向、再放一支；有刪除', s.menu.includes('刪除') && !s.menu.includes('轉向') && !s.menu.includes('再放一支'), s.menu);
    await phone.tap('#ov .chip[data-f="h"]'); for (const digit of '900') await phone.tap('#sheet button', new RegExp('^' + digit + '$'), 250);
    await phone.tap('#sheet button', /^確定$/, 800); s = await state();
    ok('點黃色的高度改成 900：還是從地板貼起', tiles(s)[0].h === 900 && tiles(s)[0].y === 0, tiles(s));
    await phone.tap('#ov .chip[data-f="lo"]');
    const low = await phone.eval(() => { const sheet = document.getElementById('sheet'), buttons = [...sheet.querySelectorAll('button')].map(b => b.getBoundingClientRect());
      return { text: sheet.innerText.replace(/\n/g, ' '), inside: buttons.every(r => r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1) }; });
    ok('點「最低」：問上緣最低的地方，說明天花要比它低，鍵盤都在畫面裡', /磁磚上緣最低的地方有多高/.test(low.text) && /天花完成面取得比它低/.test(low.text) && low.inside, [low.text.slice(0, 60), low.inside]);
    for (const digit of '860') await phone.tap('#sheet button', new RegExp('^' + digit + '$'), 250);
    await phone.tap('#sheet button', /^確定$/, 800); s = await state();
    const guide = await phone.eval(() => [...document.querySelectorAll('#cv text')].map(e => e.textContent).find(x => /磁磚最低/.test(x)) || '');
    ok('最低 860：磁磚仍佔到 900，圖上多一條「天花完成面要比這條低」的線', tiles(s)[0].h === 900 && tiles(s)[0].lo === 860 && /磁磚最低 860・天花完成面要比這條低/.test(guide), [tiles(s), guide]);
    await phone.tap('#ov .chip[data-f="x"]', undefined, 500); s = await state();
    ok('磁磚不能左右移，會講原因', /磁磚貼在牆上，不能左右移/.test(s.toast) && s.sheet === 'none' && tiles(s)[0].x === 0, [s.toast, s.sheet]);

    await placeStud('左下角'); s = await state();
    ok('左下角的角材貼在磁磚面（離牆 15），不壓到磁磚', studs(s).length === 1 && studs(s)[0].x === 15 && studs(s)[0].y === 0 && !s.overlaps.length, [studs(s), s.overlaps]);
    ok('提示講明貼的是磁磚', /左下角|磁磚/.test(s.toast), s.toast);
    await placeStud('左上角'); s = await state();
    ok('磁磚以上的角材貼在 RC 牆面（離牆 0）', studs(s).length === 2 && studs(s).some(i => i.x === 0 && i.y > 900) && !s.overlaps.length, [studs(s), s.overlaps]);

    await deselect(); await startTile(); await tapWall(false); s = await state();
    ok('同一面牆再加一次：選回原磁磚並說明', tiles(s).length === 1 && s.selected === tiles(s)[0].id && /已經有磁磚/.test(s.toast), [tiles(s).length, s.toast]);
    await phone.tap('#ov .chip[data-f="w"]');
    ok('直接點原磁磚的凸出量可以編輯', (await state()).sheet === 'flex');
    await phone.tap('#sheet button', /^確定$/, 800);
    await deselect(); await startTile(); await tapWall(true); await phone.tap('#sheet button', /^確定$/, 800); s = await state();
    ok('改點右牆：貼上去，靠著右牆', tiles(s).length === 2 && tiles(s).some(i => i.x + i.w === s.roomWidth && i.y === 0), tiles(s));

    const before = JSON.stringify(s.items.map(i => [i.id, i.tile, i.x, i.y, i.w, i.h, i.lo]));
    await phone.reload(); s = await state();
    ok('重新整理：磁磚（含最低點）和材料都在原位', JSON.stringify(s.items.map(i => [i.id, i.tile, i.x, i.y, i.w, i.h, i.lo])) === before && /"lo":860|,860\]/.test(before), s.items);
    await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', '清空畫布', 500);
    const bar = await phone.eval(() => document.getElementById('bar').innerText);
    ok('清空畫布會說磁磚保留', /RC 樑柱、磁磚會保留/.test(bar), bar);
    await phone.tap('#bar button', '清空'); s = await state();
    ok('清空後材料拿掉，兩面磁磚還在', studs(s).length === 0 && tiles(s).length === 2, s.items);
  },

  /* 在空白處按住不放：不開選單，直接再放一支上次的材料；手指不放可以接著拖；復原一次就拿掉 */
  async 'hold-again'(phone, ok) {
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1000)], 2) });
    const state = () => phone.eval(read.section), mats = s => s.items.filter(i => !i.rc);
    const hold = async (x, y, ms, to) => { await phone.touch('touchStart', x, y); await pause(ms);
      if (to) for (let k = 1; k <= 8; k++) { await phone.touch('touchMove', x + (to[0] - x) * k / 8, y + (to[1] - y) * k / 8); await pause(25); }
      await phone.touch('touchEnd'); await pause(700); };
    const X = Math.round(phone.width * 0.55), Y = Math.round(phone.height * 0.5);
    await hold(X, Y, 150); let s = await state();
    ok('點一下空白：不會放材料', mats(s).length === 1 && s.selected === null, [mats(s).length, s.selected]);
    await hold(X, Y, 200, [X + 30, Y + 24]); s = await state();
    ok('停一下就拖：是移動畫面，不會放材料', mats(s).length === 1, mats(s).length);
    await phone.tap('#vAll', undefined, 900);
    await hold(X, Y, 750); s = await state(); const first = mats(s)[1];
    ok('按住空白不放：直接再放一支角材', mats(s).length === 2 && !!first && first.k === 'studV' && first.w === 27 && first.h === 33 &&
      s.selected === first.id && !s.overlaps.length, [mats(s), s.selected, s.overlaps]);
    ok('就放在手指的地方', !!first && Math.abs(first.cx - X) < 40 && Math.abs(first.cy - Y) < 40, [first && [first.cx, first.cy], [X, Y]]);
    ok('提示寫再放一支、可以復原', /再放一支角材立放/.test(s.toast) && /復原/.test(s.toast), s.toast);
    ok('不開材料列、沒有遮罩', s.scrim === 'none' && !s.menu.includes('角材立放'), [s.scrim, s.menu]);
    const steps = s.undoSteps;
    await phone.tap('#vUndo', undefined, 600); s = await state();
    ok('復原：剛放的那一支拿掉', mats(s).length === 1, mats(s));
    await phone.tapAt(X, Y - 60, 500);
    await hold(X, Y, 750, [X + 48, Y - 44]); s = await state(); const dragged = mats(s)[1];
    ok('按住放出來，手指不放接著拖：材料跟著走', mats(s).length === 2 && !!dragged && (dragged.x !== first.x || dragged.y !== first.y) &&
      dragged.cx > first.cx && dragged.cy < first.cy && !s.overlaps.length, [first, dragged]);
    ok('放加拖只算一步', s.undoSteps === steps, [s.undoSteps, steps]);
    await phone.tap('#vUndo', undefined, 600); s = await state();
    ok('復原一次就整支拿掉', mats(s).length === 1, mats(s));
    const one = item(s, 1); await hold(one.cx, one.cy, 750); s = await state();
    ok('按住已經有的材料：是選它，不會再放', mats(s).length === 1 && s.selected === 1, [mats(s).length, s.selected]);
    await phone.tapAt(X, Y - 60, 500);
    s = await state(); await hold(s.wallX + 28, item(s, 1).cy + 90, 750); s = await state(); const onWall = mats(s)[1];  /* 離第一支遠一點，才不會按到它 */
    ok('按住牆邊：貼牆放', mats(s).length === 2 && !!onWall && onWall.x === 0 && !s.overlaps.length, [mats(s), s.toast]);

    await phone.fresh({ 'gz-sec': section([board(1, 0, 1653, 140)], 2) });
    await hold(X, Y, 750); s = await state(); const plank = mats(s)[1];
    ok('上次是橫放的木心板：再放一片橫的', mats(s).length === 2 && !!plank && plank.k === 'core' && plank.w > plank.h && !s.overlaps.length, mats(s));

    await phone.fresh({ 'gz-hint-bdir': '1' });
    await hold(X, Y, 750); s = await state();
    ok('還沒放過材料：按住會打開材料列', mats(s).length === 0 && s.menuOpen && s.menu.includes('角材立放'), [s.menuOpen, s.menu]);
    ok('並說明之後按住就能再放', /按住不放/.test(s.toast), s.toast);
    await phone.tap('#menu button', '角材立放', 700); s = await state();
    ok('材料列照常可以選', !!s.pins && s.pins.length > 0, s.pins);
  },

  /* 工具箱展開後：每一格的字都完整（一行最多四個字，長的分兩行）；樑柱、磁磚、冷氣、管線自己一格，點進去是四張圖卡；
     全部工具分組。工具盒在工具列裡、放在畫面邊上都要成立。 */
  async 'toolbox-labels'(phone, ok) {
    const state = () => phone.eval(read.section);
    const sheetInfo = () => phone.eval(() => { const sheet = document.getElementById('sheet'), body = sheet.querySelector('.sb');
      const keys = [...sheet.querySelectorAll('.sb button, .sb a')], box = body.getBoundingClientRect();
      return { title: sheet.querySelector('#sheetT').innerText, heads: [...sheet.querySelectorAll('h3')].map(h => h.innerText),
        keys: keys.map(k => k.innerText.replace(/\s+/g, ' ').trim()),
        clipped: keys.filter(k => k.scrollWidth > k.clientWidth + 1 || [...k.children].some(c => c.getBoundingClientRect().right > k.getBoundingClientRect().right + 0.5)).map(k => k.innerText),
        inside: keys.every(k => { const r = k.getBoundingClientRect(); return r.top >= box.top - 1 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1; }),
        small: keys.filter(k => k.getBoundingClientRect().height < 44).length }; });
    const siteKey = () => phone.eval(() => { const key = document.querySelector('#menu button.site'), area = document.querySelector('#menu .menu-actions');
      if (!key || !area) return null; const r = key.getBoundingClientRect(), a = area.getBoundingClientRect();
      return { html: key.querySelector('span').innerHTML, seen: r.left >= a.left - 1 && r.top >= a.top - 1 && r.left + r.width / 2 <= a.right && r.top + r.height / 2 <= a.bottom,
        index: [...area.querySelectorAll('button')].indexOf(key) }; });
    for (const [where, storage] of [['工具列', {}], ['畫面邊上', { 'gz-ball-pos': { side: 'r', y: 0.2 } }]]) {
      await phone.fresh({ 'gz-sec': section([stud(1, 0, 1670), board(2, 0, 1653, 140)], 3), ...storage });
      await phone.tap('#ball', undefined, 600); let s = await state(); const key = await siteKey();
      ok(`${where}：打開工具箱，每一格的字都完整`, s.menuOpen && s.menu.length >= 6 && !s.menuCut.length, [s.menu, s.menuCut]);
      ok(`${where}：「樑柱磁磚／冷氣管線」排在放材料後面，不用捲就看得到`, key && key.html === '樑柱磁磚<br>冷氣管線' && key.index === 2 && key.seen &&
        s.menu.slice(0, 3).join() === '全部工具,放材料,樑柱磁磚冷氣管線', [key, s.menu]);
      ok(`${where}：房間尺寸、完成面線各一格，舊的「房間、樑柱、磁磚」不見了`, s.menu.includes('房間尺寸') && s.menu.includes('完成面線') &&
        !s.menu.some(x => x.includes('、')), s.menu);
      await phone.tap('#menu button.site', undefined, 700); let sh = await sheetInfo();
      ok(`${where}：點進去是五張圖卡——樑柱、磁磚、冷氣、管線、冷氣包樑，都在畫面內`, sh.title === '加現場的東西' && sh.keys.length === 5 && sh.inside && !sh.clipped.length &&
        ['樑、柱', '磁磚', '冷氣', '管線', '冷氣包樑'].every((name, i) => sh.keys[i].startsWith(name)), sh);
      await phone.tap('#sheet [data-rc]', undefined, 800); s = await state(); const bar = await phone.eval(() => document.getElementById('bar').innerText);
      ok(`${where}：點「樑、柱」就開始加樑柱`, s.sheet === 'none' && /凸出來/.test(bar), bar);
      await phone.tap('#bar button', '取消', 500).catch(() => {});
      if (!(await state()).menuOpen) await phone.tap('#ball', undefined, 600);
      await phone.tap('#menu button', '房間尺寸', 700); sh = await sheetInfo();
      ok(`${where}：房間尺寸只有左右、上下兩個數字`, sh.title === '房間尺寸' && sh.keys.length === 2 && sh.inside, sh);
      await phone.tap('#sheet [data-x]', undefined, 500);
      if (!(await state()).menuOpen) await phone.tap('#ball', undefined, 600);
      await phone.tap('#menu button', '全部工具', 700); sh = await sheetInfo();
      ok(`${where}：全部工具分四組，名稱都完整、每格夠大`, sh.title === '全部工具' && sh.heads.join() === '放進圖裡,房間、圖面,範本、用料,畫面' && !sh.clipped.length && !sh.small &&
        ['放材料', '畫完成面線', '樑柱、磁磚 冷氣、管線', '房間尺寸', '範本', '用料', '冷氣包樑', '清空畫布'].every(name => sh.keys.includes(name)), sh);
      await phone.tap('#sheet button', '樑柱、磁磚', 700); sh = await sheetInfo();
      ok(`${where}：從全部工具也進得去同一頁`, sh.title === '加現場的東西' && sh.keys.length === 5, sh);
      await phone.tap('#sheet [data-x]', undefined, 500);
      /* 選到材料：動作列的字也都完整 */
      await phone.tap('#vMat', undefined, 600); const target = item(await state(), 1); await phone.tapAt(target.left + 6, target.top + 8, 800); s = await state();
      ok(`${where}：選到材料時，動作列每一格的字也完整`, s.selected === 1 && s.menuOpen && s.menu.includes('再放一支') && !s.menuCut.length, [s.menu, s.menuCut]);
    }
    /* 平面圖的工具選單：新牆厚分兩行 */
    await phone.fresh({ 'gz-page': 'plan', 'gz-ball-pos': { side: 'r', y: 0.2 } });
    await phone.tap('#ball', undefined, 600); const pm = await phone.eval(() => { const menu = document.getElementById('menu');
      return { keys: [...menu.querySelectorAll('button')].filter(e => e.offsetParent).map(e => e.innerText.replace(/\s+/g, '')),
        cut: [...menu.querySelectorAll('button')].filter(e => e.offsetParent && e.querySelector('span')).filter(e => { const b = e.getBoundingClientRect(), r = e.querySelector('span').getBoundingClientRect();
          return r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.bottom > b.bottom + 0.5 || e.querySelector('span').innerText.split('\n').some(line => [...line.trim()].length > 4); }).map(e => e.innerText) }; });
    ok('平面圖的工具選單：每一格的字也完整（新牆厚分兩行）', pm.keys.length >= 4 && pm.keys.some(x => /^新牆厚\d+$/.test(x)) && !pm.cut.length, pm);
  },

  /* 包樑裝壁掛冷氣：冷氣和管線從選單的「樑柱磁磚／冷氣管線」加。上方、前方留空被擋到，或管線遠端放不下，都只提醒（紅字加提示），動作照做 */
  async 'wall-ac'(phone, ok) {
    const board = (id, k, x, y, w, h) => ({ id, k, stud: false, w, h, x, y, fixed: false, edge: 'long' });
    await phone.fresh({ 'gz-hint-bdir': '1', 'gz-hint-hold': '1', 'gz-sec': section([{ id: 1, k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: 2300, fixed: false },
      stud(2, 400, 2767), stud(3, 400, 2520), stud(4, 400, 2300), board(5, 'core', 427, 2140, 17, 660), board(7, 'cal', 0, 2140, 427, 6), stud(9, 1500, 2500)], 20) });
    const state = () => phone.eval(read.section), acs = s => s.items.filter(i => i.ac), pipes = s => s.items.filter(i => i.pipe), mats = s => s.items.filter(i => !i.rc);
    const at = (s, x, y) => [s.wallX + x * s.view[0], s.view[2] - y * s.view[0]];
    /* 取消選取：點一個離每樣東西都超過 40px 的空白處（太近會選到旁邊那一件） */
    const deselect = async () => { if ((await state()).selected == null) return; const spot = await phone.eval(() => { const v = __gz.view;
      const far = (x, y) => __gz.items.every(i => Math.hypot(Math.max(v.ox + i.x * v.s - x, 0, x - v.ox - (i.x + i.w) * v.s), Math.max(v.oy - (i.y + i.h) * v.s - y, 0, y - v.oy + i.y * v.s)) > 40);
      for (let x = innerWidth * 0.8; x > 40; x -= 20) for (let y = innerHeight - 40; y > 70; y -= 20) {
      const e = document.elementFromPoint(x, y); if (far(x, y) && e && (e.id === 'cv' || e.closest('#cv')) && !e.closest('.chip,.tag,.pin,#bar,#dock,#menu,#ball,#toast')) return [x, y]; } return null; });
      assert(spot, 'No free spot on the canvas to tap'); await phone.tapAt(spot[0], spot[1], 600); };
    const add = async label => { await deselect(); await phone.tap('#ball', undefined, 500); await phone.tap('#menu button', '樑柱磁磚', 700); await phone.tap(`#sheet [data-${label}]`, undefined, 900); };
    const sheetInfo = () => phone.eval(() => { const sheet = document.getElementById('sheet'), buttons = [...sheet.querySelectorAll('button')].map(b => b.getBoundingClientRect());
      return { text: sheet.innerText.replace(/\n/g, ' '), inside: buttons.every(r => r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1) }; });
    const type = async digits => { for (const digit of digits) await phone.tap('#sheet button', new RegExp('^' + digit + '$'), 250); await phone.tap('#sheet button', /^確定$/, 900); };
    const preset = async label => { await phone.tap('#sheet button', label, 400); if ((await state()).sheet === 'flex') await phone.tap('#sheet button', /^確定$/, 400); await pause(600); };

    await add('ac'); let s = await state();
    const bar = await phone.eval(() => document.getElementById('bar').innerText);
    ok('選「冷氣」：請他點要掛的那一面', /點冷氣要掛的那一面/.test(bar), bar);
    let p = at(s, 444, 2500); await phone.tapAt(p[0] + 5, p[1], 1000); s = await state(); let a = acs(s)[0];
    ok('點加強板外面：冷氣掛在那一面（背面朝板子），而且選到它', acs(s).length === 1 && !!a && a.x === 444 && a.ac === 'l' && a.w === 230 && a.h === 300 && s.selected === a.id && !s.overlaps.length,
      [acs(s), s.overlaps, s.toast]);
    ok('預設上方留 100、前方留 300；加強板夠厚、後面有角材，沒有紅字', !!a && a.ct === 100 && a.cf === 300 && !s.red.length && /冷氣放上去了/.test(s.toast), [a, s.red, s.toast]);
    const chips = await phone.eval(() => [...document.querySelectorAll('#ov .chip')].map(c => c.dataset.f));
    ok('黃色數字有深、高、上方留、前方留', ['w', 'h', 'ct', 'cf'].every(f => chips.includes(f)), chips);
    ok('冷氣的動作沒有轉向、再放一支、深度；有刪除', s.menu.includes('刪除') && !s.menu.includes('轉向') && !s.menu.includes('再放一支') && !s.menu.includes('深度'), s.menu);

    await phone.tap('#ov .chip[data-f="yt"]'); await preset(/^27$/); s = await state(); a = acs(s)[0];
    ok('離天花改成 27：照改，圖上標紅字「上方剩 27」，提示講設定要留 100', a.y === 2800 - 300 - 27 && s.red.includes('上方剩 27') && /上方只剩 27，設定要留 100/.test(s.toast), [a, s.red, s.toast]);
    await phone.tap('#ov .chip[data-f="ct"]'); const top = await sheetInfo();
    ok('點「上方留」：問要留多少，說明照說明書或師傅講的，鍵盤都在畫面裡', /冷氣上方要留多少/.test(top.text) && /安裝說明書/.test(top.text) && top.inside, [top.text.slice(0, 70), top.inside]);
    await type('20'); s = await state();
    ok('上方留改成 20：紅字消失', acs(s)[0].ct === 20 && !s.red.length && s.sheet === 'none', [acs(s), s.red]);

    await deselect(); await phone.tap('#vAll', undefined, 900); s = await state(); let st = item(s, 9); await phone.tapAt(st.cx, st.cy, 800); s = await state(); st = item(s, 9);
    /* 最後一小段慢慢拖：橫放時這一拖很長，放手太快瀏覽器會當成甩動，把接下來那一下點擊吃掉 */
    const tx = at(s, 800, 2516)[0]; await phone.drag([[st.cx, st.cy], [tx + 14, st.cy], [tx, st.cy]], { steps: 10, gap: 25, wait: 900 }); s = await state(); st = item(s, 9);
    ok('把角材拖到出風口前面：照樣放得下，圖上標「前方剩」，提示講前方不夠', s.selected === 9 && st.x >= 674 && st.x < 974 && s.red.some(t => /^前方剩 [\d,]+$/.test(t)) &&
      /冷氣前方只剩/.test(s.toast) && !s.overlaps.length, [st, s.red, s.toast, s.overlaps]);
    await phone.tap('#vUndo', undefined, 600); s = await state();
    ok('復原：角材回去，紅字消失', item(s, 9).x === 1500 && !s.red.length, [item(s, 9), s.red]);

    await add('pipe'); s = await state(); p = at(s, 200, 2240); await phone.tapAt(p[0], p[1], 1200); s = await state(); const run = await sheetInfo();
    ok('加管線：放在包樑裡、不壓到東西，馬上問走管長度並說明怎麼算', pipes(s).length === 1 && pipes(s)[0].w === 65 && !s.overlaps.length && s.sheet === 'flex' &&
      /有多長/.test(run.text) && /每走 1,000 至少降 10/.test(run.text) && run.inside, [pipes(s), s.overlaps, run.text.slice(0, 70), run.inside]);
    await preset(/^3,000$/); s = await state();
    const far = await phone.eval(() => [...document.querySelectorAll('#cv text')].map(e => e.textContent).find(x => /遠端降/.test(x)) || '');
    ok('走 3,000：記下來，圖上畫出遠端降 30，放得下就沒有紅字', pipes(s)[0].run === 3000 && /要降 30/.test(s.toast) && far === '遠端降 30' && !s.red.length, [pipes(s), s.toast, far, s.red]);
    await phone.tap('#ov .chip[data-f="run"]'); await type('20000'); s = await state();
    ok('走 20,000 要降 200、包樑裡放不下：照記，標紅字並講壓到哪一片', pipes(s)[0].run === 20000 && s.red.includes('遠端放不下') && /要降 200，遠端會壓到/.test(s.toast), [pipes(s), s.red, s.toast]);

    const key = s => JSON.stringify(s.items.map(i => [i.id, i.ac, i.pipe, i.x, i.y, i.w, i.h, i.ct, i.cf, i.run])), before = key(s);
    await phone.reload(); s = await state();
    ok('重新整理：冷氣、管線和它們的數字都在，提醒也還在', key(s) === before && acs(s).length === 1 && pipes(s).length === 1 && s.red.includes('遠端放不下'), [s.items, s.red]);
    await phone.tap('#ball', undefined, 400); await phone.tap('#menu button', '清空畫布', 500);
    const clear = await phone.eval(() => document.getElementById('bar').innerText);
    ok('清空畫布會說冷氣管線保留，材料件數不含它們', /RC 樑柱、冷氣管線會保留/.test(clear) && /材料 6 個/.test(clear), clear);
    await phone.tap('#bar button', '清空'); s = await state();
    ok('清空後材料拿掉，冷氣和管線還在', mats(s).length === 0 && acs(s).length === 1 && pipes(s).length === 1, s.items);
  },

  /* 冷氣包樑：自己一頁。點數字用鍵盤改，改完馬上重排；立柱照板的接縫排，從哪邊開始封可以切；排不出來只講原因；數字留到下次；不動剖面圖。 */
  async 'ac-wrap'(phone, ok) {
    const page = () => phone.eval(() => { const sheet = document.getElementById('sheet'), body = sheet.querySelector('.sb'), keys = [...sheet.querySelectorAll('[data-aw]')],
        from = sheet.querySelector('[data-aw-from]'), all = from ? keys.concat(from) : keys;
      const figs = [...sheet.querySelectorAll('.aw-fig svg')].map(g => { const r = g.getBoundingClientRect(), b = body.getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), fits: r.left >= b.left - 1 && r.right <= b.right + 1, studs: g.querySelectorAll('rect.st').length, joints: g.querySelectorAll('path.jt').length,
          holes: g.querySelectorAll('rect.ho').length, core: g.querySelectorAll('rect.co').length }; });
      return { open: sheet.style.display === 'flex', title: (sheet.querySelector('#sheetT') || {}).innerText, cls: sheet.className,
        vals: Object.fromEntries(keys.map(k => [k.dataset.aw, k.lastChild.textContent])), from: from ? from.lastChild.textContent : '',
        small: all.filter(k => k.getBoundingClientRect().height < 44).length, cut: all.filter(k => k.scrollWidth > k.clientWidth + 1).length, wide: !!body && body.scrollWidth > body.clientWidth + 1, figs,
        bad: [...sheet.querySelectorAll('.aw-msg.bad p')].map(p => p.innerText), bill: (sheet.querySelector('.aw-bill') || {}).innerText || '',
        copy: !!sheet.querySelector('[data-aw-copy]'), saved: localStorage.getItem('gz-acwrap'), sec: localStorage.getItem('gz-sec') }; });
    const set = async (key, value) => { await phone.tap(`#sheet [data-aw="${key}"]`, undefined, 500);
      for (const digit of String(value)) await phone.tap('#sheet .keys button', new RegExp('^' + digit + '$'), 200);
      await phone.tap('#sheet [data-ok]', undefined, 600); };
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1670)], 2) });
    const sec = (await page()).sec;
    await phone.tap('#ball', undefined, 600); await phone.tap('#menu button.site', undefined, 700); await phone.tap('#sheet [data-wrap]', undefined, 700);
    let s = await page();
    ok('從「冷氣包樑」圖卡開出它自己那一頁，九個數字和「從哪邊開始封」都夠大、字沒被切', s.open && s.title === '冷氣包樑' && /\bfull\b/.test(s.cls) &&
      Object.keys(s.vals).length === 9 && s.vals.bw === '915' && s.from === '左邊' && !s.small && !s.cut && !s.wide, s);
    ok('一開就有正面圖、側面圖和料單，圖沒有超出頁面', s.figs.length === 2 && s.figs.every(f => f.fits && f.w > 100 && f.h > 60) && s.figs[0].studs === 11 &&
      s.figs[0].holes === 1 && s.figs[0].core === 1 && /立柱 580 × 8 支/.test(s.bill) && s.copy, [s.figs, s.bill.slice(0, 80)]);
    ok('立柱照板的接縫排：圖上兩條接縫，915 那條落在木心板、1,830 那條補一支立柱', s.figs[0].joints === 2 &&
      /板的接縫離左端：915（落在木心板）、1,830（落在補的立柱）/.test(s.bill) && /444（板中間）、573（洞邊）、1,300（洞邊）、1,359（板中間）、1,817（接縫）/.test(s.bill), s.bill.slice(-330));
    ok('只是打開，不寫儲存', s.saved === null, s.saved);
    await phone.tap('#sheet [data-aw-from]', undefined, 600); s = await page();
    ok('切成從右邊開始封：接縫和補的立柱換位置，冷氣那一格不動', s.title === '冷氣包樑' && s.from === '右邊' && JSON.parse(s.saved).rs === 1 && s.figs[0].joints === 2 &&
      /從右邊開始封/.test(s.bill) && /板的接縫離左端：570（落在補的立柱）、1,485（落在補的立柱）/.test(s.bill) && /573（洞邊）、1,300（洞邊）/.test(s.bill), [s.from, s.saved, s.bill.slice(-330)]);
    await set('rw', 800); s = await page();
    ok('點「框寬」打 800：回到這一頁，洞和木心板跟著變寬', s.title === '冷氣包樑' && s.vals.rw === '800' && /開洞 800 × 80/.test(s.bill) &&
      /・800 × 473 × 1 片/.test(s.bill) && JSON.parse(s.saved).rw === 800, [s.vals, s.saved]);
    await set('rt', 50); s = await page();
    ok('框離天花太近：講原因，不出圖、不出料單', s.title === '冷氣包樑' && s.bad.length === 1 && /太近/.test(s.bad[0]) && !s.figs.length && !s.bill && !s.copy, s);
    await phone.tap('#sheet [data-aw="rt"]', undefined, 500);
    for (const digit of '9999') await phone.tap('#sheet .keys button', new RegExp('^' + digit + '$'), 200);
    await phone.tap('#sheet [data-ok]', undefined, 500);
    const kp = await phone.eval(() => ({ title: document.querySelector('#sheetT').innerText, note: document.querySelector('#sheet .readout').innerText }));
    ok('打超出範圍的數字：鍵盤不關，寫出上限', /離天花/.test(kp.title) && /最多 3,000/.test(kp.note), kp);
    await phone.tap('#sheet [data-x]', undefined, 600); s = await page();
    ok('關掉鍵盤回到這一頁，數字沒變', s.title === '冷氣包樑' && s.vals.rt === '50', s.vals);
    await set('rt', 300); s = await page();
    ok('改回 300：圖和料單回來', !s.bad.length && s.figs.length === 2 && /洞上橫角材：底面離天花 300/.test(s.bill), [s.bad, s.bill.slice(-120)]);
    await phone.tap('#sheet [data-x]', undefined, 600); s = await page();
    ok('關掉這一頁，剖面圖原封不動', !s.open && s.sec === sec, s.sec);
    await phone.reload(); await phone.tap('#ball', undefined, 600); await phone.tap('#menu button', '全部工具', 700);
    await phone.tap('#sheet button', '冷氣包樑', 700); s = await page();
    ok('重開，從全部工具進來：上次的數字和從哪邊封都還在', s.title === '冷氣包樑' && s.vals.rw === '800' && s.vals.rt === '300' && s.from === '右邊' && s.figs.length === 2, [s.vals, s.from]);
  },

  /* 立面圖：自己一整頁。打數字畫外框、用手指拖一條線（自動拉直、頂到上下兩條線）、點數字改位置、等距排、料單、復原；存到下次；不動剖面圖。 */
  async 'elevation'(phone, ok) {
    const page = () => phone.eval(() => { const r = document.getElementById('elv'), e = window.__gzElev.st, sheet = document.getElementById('sheet'),
        keys = r ? [...r.querySelectorAll('.el-top .btn, .el-dock .btn, .el-empty.on .btn, .el-bar.on .btn, .el-say .btn')].filter(k => k.offsetParent) : [], w = r && r.querySelector('.el-cvw').getBoundingClientRect();
      const off = k => { const b = k.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1; };
      return { on: document.getElementById('app').classList.contains('pg-elev'), segs: e ? e.segs : null, sel: e ? e.sel : null, view: e ? e.v : null, draw: !!(e && e.draw),
        cv: w ? { x: w.x, y: w.y, w: w.width, h: w.height } : null, say: r ? r.querySelector('.el-say').innerText : '', empty: !!(r && r.querySelector('.el-empty.on')),
        bar: r ? [...r.querySelectorAll('.el-bar.on .btn')].map(k => k.innerText.replace(/\s+/g, ' ').trim()) : [], small: keys.filter(k => k.getBoundingClientRect().height < 40).length,
        out: keys.filter(off).length, cutText: keys.filter(k => k.scrollWidth > k.clientWidth + 1).length, wood: r ? r.querySelectorAll('#elcv rect.mb').length : 0,
        red: r ? r.querySelectorAll('#elcv rect.mb.bad').length : 0, lines: r ? r.querySelectorAll('#elcv path.ln').length : 0, billKey: r ? r.querySelector('[data-el="bill"]').innerText : '',
        undo: !!r && !r.querySelector('[data-el="undo"]').disabled, sheet: sheet.style.display === 'flex', title: (sheet.querySelector('#sheetT') || {}).innerText || '',
        note: (sheet.querySelector('.readout') || {}).innerText || '', bill: (sheet.querySelector('.aw-bill') || {}).innerText || '', copy: !!sheet.querySelector('[data-el-copy]'),
        saved: localStorage.getItem('gz-elev'), sec: localStorage.getItem('gz-sec') }; });
    const type = async value => { for (const digit of String(value)) await phone.tap('#sheet .keys button', new RegExp('^' + digit + '$'), 200);
      await phone.tap('#sheet [data-ok]', undefined, 600); };
    const at = (s, x, y) => [s.cv.x + s.view.ox + x * s.view.s, s.cv.y + s.view.oy - y * s.view.s];
    const xs = s => s.segs.filter(g => g[0] === g[2]).map(g => g[0]).sort((a, b) => a - b);
    await phone.fresh({ 'gz-sec': section([stud(1, 0, 1670)], 2) });
    const sec = (await page()).sec;
    await phone.tap('#ball', undefined, 600); await phone.tap('#menu button', '全部工具', 700); await phone.tap('#sheet button', '立面圖', 700);
    let s = await page();
    ok('從全部工具開出立面圖這一頁：還沒有線，說怎麼開始；鍵都夠大、在畫面裡、字沒被切', s.on && !s.sheet && s.empty && s.segs.length === 0 && !s.small && !s.out && !s.cutText &&
      s.cv.w > 200 && s.cv.h > 100, s);
    ok('只是打開，不寫儲存', s.saved === null, s.saved);
    await phone.tap('.el-empty .btn', '畫外框', 600); let k = await page();
    ok('「畫外框」開數字鍵盤問寬', k.sheet && /外框多寬/.test(k.title), k.title);
    await type(2400); k = await page(); ok('接著問高', k.sheet && /外框多高/.test(k.title), k.title);
    await type(600); s = await page();
    ok('外框 2,400 × 600：四條線套上四支角材，整個框在畫面裡，數字存下來了', !s.sheet && !s.empty && s.segs.length === 4 && s.lines === 4 && s.wood === 4 && !s.red &&
      /外框 2,400 × 600/.test(s.say) && s.billKey === '料單 4 支' && JSON.parse(s.saved).segs.length === 4 &&
      at(s, 0, 0)[0] > s.cv.x && at(s, 2400, 600)[0] < s.cv.x + s.cv.w && at(s, 0, 600)[1] > s.cv.y && at(s, 0, 0)[1] < s.cv.y + s.cv.h, s);
    await phone.tap('.el-dock .btn', '畫線', 500); s = await page();
    const a = at(s, 700, 600), b = at(s, 730, 0);
    let live = null;
    await phone.drag([[a[0], a[1] + 3], [a[0] + 4, a[1] + 30], [b[0], b[1] - 4]], { each: async () => { const t = await page(); if (/長 /.test(t.say)) live = t.say; } });
    s = await page();
    ok('畫一條就回到平移，手指由上拖到下，拖的時候寫出長度，兩端頂到上下兩條線', !s.draw && /單指可平移/.test(s.say) && s.segs.length === 5 && s.segs[4][0] === s.segs[4][2] &&
      s.segs[4][1] === 0 && s.segs[4][3] === 600 && Math.abs(s.segs[4][0] - 700) <= 100 && s.wood === 5 && live && /長 \d/.test(live), [s.segs, live]);
    ok('畫好就選著它，不用滑動就能按到離左右兩條線的距離、線長、等距排、刪除', !s.small && !s.out && !s.cutText && s.sel === 4 && s.bar.length === 5 && /^離左邊的線/.test(s.bar[0]) && /^離右邊的線/.test(s.bar[1]) &&
      s.bar[2] === '線長 600' && s.bar[3] === '等距排' && s.bar[4] === '刪除', s.bar);
    const pan = at(s, 1500, 300), beforePan = s;
    await phone.drag([pan, [pan[0] - 44, pan[1]]]); s = await page();
    ok('畫完接著拖空白處只平移，料單、圖和存檔不變', Math.abs(s.view.ox - beforePan.view.ox + 44) < 3 &&
      s.saved === beforePan.saved && s.segs.length === 5 && s.billKey === '料單 5 支', s);
    await phone.tap('.el-dock [data-el="fit"]', undefined, 300);
    await phone.tap('.el-bar .btn', '離左邊的線', 600); await type(444); s = await page();
    ok('點「離左邊的線」打 444：那條線移到 444', !s.sheet && s.segs[4][0] === 444 && s.segs[4][2] === 444 && s.bar[0] === '離左邊的線 444' && s.bar[1] === '離右邊的線 1,956', [s.segs[4], s.bar]);
    await phone.tap('.el-bar .btn', '離左邊的線', 600);
    for (const digit of '9999') await phone.tap('#sheet .keys button', new RegExp('^' + digit + '$'), 200);
    await phone.tap('#sheet [data-ok]', undefined, 500); k = await page();
    ok('打一個會跑出外框的數字：鍵盤不關，講原因', k.sheet && /離左邊的線多少/.test(k.title) && /離開它頂著的那條線/.test(k.note), [k.title, k.note]);
    await phone.tap('#sheet [data-x]', undefined, 600); s = await page();
    ok('關掉鍵盤：線沒動', !s.sheet && s.segs[4][0] === 444, s.segs[4]);
    await phone.tap('.el-bar .btn', '等距排', 600); k = await page();
    ok('「等距排」問間距，可以選往左往右', k.sheet && /每隔多少排一支/.test(k.title), k.title);
    await type(458); s = await page();
    ok('每隔 458 往右排到底：多四支立柱，每一支都夾在上下角材中間', s.segs.length === 9 && String(xs(s)) === '0,444,902,1360,1818,2276,2400' && s.wood === 9 && !s.red &&
      /多了 4 條/.test(s.say) && s.billKey === '料單 9 支', [xs(s), s.say]);
    await phone.tap('.el-top .btn', '料單', 700); k = await page();
    ok('料單：上下兩支 2,400、立柱七支 546，算出幾支料，可以複製', k.sheet && k.title === '立面骨架料單' && /・2,400 × 2 支/.test(k.bill) && /・546 × 7 支/.test(k.bill) &&
      /約 4 支/.test(k.bill) && k.copy, k.bill);
    await phone.tap('#sheet [data-x]', undefined, 600);
    await phone.tap('.el-dock [data-el="undo"]', undefined, 500); s = await page();
    ok('復原一步：等距排的四條不見，回到一支立柱', s.segs.length === 5 && s.segs[4][0] === 444 && /復原了：等距排/.test(s.say), [s.segs.length, s.say]);
    /* 平分：不用自己除。先打長度（沒打就用到下一條線的距離），按 ÷，再打幾格 */
    let pt = at(s, 444, 300); await phone.tapAt(pt[0] + 4, pt[1], 500);
    await phone.tap('.el-bar .btn', '等距排', 600); await phone.tap('#sheet [data-dv]', undefined, 300);
    await phone.tap('#sheet .keys button', /^4$/, 300); k = await page();
    ok('沒打長度直接按 ÷：先填到右邊那條線的距離 1,956，打 4 就寫出每格 489', k.sheet && /要平分就按 ÷/.test(k.title) && /1,956\s*÷\s*4/.test(k.note) && /每格 489/.test(k.note), k.note);
    await phone.tap('#sheet [data-ok]', undefined, 600); s = await page();
    ok('確定：444 到 2,400 平分四格，多三支立柱，不會排過頭', !s.sheet && String(xs(s)) === '0,444,933,1422,1911,2400' && /平分 4 格/.test(s.say) && /多了 3 條/.test(s.say) &&
      s.wood === 8 && !s.red, [xs(s), s.say]);
    await phone.tap('.el-dock [data-el="undo"]', undefined, 500); s = await page();
    pt = at(s, 0, 300); await phone.tapAt(pt[0] + 2, pt[1], 500);
    await phone.tap('.el-bar .btn', '等距排', 600);
    for (const key of ['4', '4', '4', '÷', '1']) await phone.tap(key === '÷' ? '#sheet [data-dv]' : '#sheet .keys button', key === '÷' ? undefined : new RegExp('^' + key + '$'), 200);
    await phone.tap('#sheet [data-ok]', undefined, 500); k = await page();
    ok('打 444 ÷ 1：鍵盤不關，說最少分 2 格', k.sheet && /最少分 2 格/.test(k.note), k.note);
    await phone.tap('#sheet [data-bk]', undefined, 200); await phone.tap('#sheet .keys button', /^2$/, 200); await phone.tap('#sheet [data-ok]', undefined, 600); s = await page();
    ok('改成 444 ÷ 2：從外框左邊那條線到 444 中間放一支 222', !s.sheet && String(xs(s)) === '0,222,444,2400' && s.segs.length === 6, [xs(s), s.say]);
    await phone.tap('.el-dock [data-el="undo"]', undefined, 500); s = await page();
    ok('復原：回到一支立柱', s.segs.length === 5 && s.segs[4][0] === 444, s.segs.length);
    await phone.tap('.el-top .btn', '返回', 600); s = await page();
    ok('按返回：回到構作，剖面圖原封不動', !s.on && s.sec === sec, s.sec);
    await phone.reload(); await phone.tap('#ball', undefined, 600); await phone.tap('#menu button', '全部工具', 700); await phone.tap('#sheet button', '立面圖', 700);
    s = await page();
    ok('重開：上次畫的線都還在，整個框在畫面裡', s.on && s.segs.length === 5 && s.segs[4][0] === 444 && s.wood === 5 && !s.draw && at(s, 0, 0)[0] > s.cv.x &&
      at(s, 2400, 0)[0] < s.cv.x + s.cv.w, s.segs);
    const v0 = s.view, m = at(s, 1500, 300);
    await phone.drag([[m[0], m[1]], [m[0] - 40, m[1] - 30]]); s = await page();
    ok('畫線關著，一隻手指拖＝移動畫面，不會多畫線', s.segs.length === 5 && Math.abs(s.view.ox - v0.ox + 40) < 3 && Math.abs(s.view.oy - v0.oy + 30) < 3 && s.view.s === v0.s, [v0, s.view]);
    const t = at(s, 444, 300); await phone.tapAt(t[0] + 4, t[1], 500); s = await page();
    ok('點一條線＝選它', s.sel === 4 && s.bar.length === 5, [s.sel, s.bar]);
    await phone.tap('.el-bar .btn', '刪除', 600); s = await page();
    ok('刪除：那支立柱不見，可以復原', s.segs.length === 4 && s.wood === 4 && s.sel === -1 && s.undo && JSON.parse(s.saved).segs.length === 4, s.segs);
    await phone.tap('.el-dock .btn', '設定', 700); k = await page();
    ok('設定：角材寬、一支長、線代表哪裡、誰通長', k.sheet && k.title === '立面圖設定', k.title);
    await phone.tap('#sheet .btn', '直的通長', 600); s = await page();
    ok('改成直的通長：圖馬上重算，設定存下來', JSON.parse(s.saved).o.joint === 'v' && s.wood === 4, s.saved);
    await phone.tap('#sheet [data-x]', undefined, 500); await phone.tap('.el-top .btn', '料單', 700); k = await page();
    ok('料單跟著變：左右兩支 600 通長，上下兩支 2,346 夾中間', /・2,346 × 2 支/.test(k.bill) && /・600 × 2 支/.test(k.bill), k.bill);
    await phone.tap('#sheet [data-x]', undefined, 500);
    const prior = (await page()).saved;
    await phone.tap('.el-dock [data-el="draw"]'); await phone.tap('[data-el="repeat"]');
    for (const x of [800, 1600]) {
      s = await page(); await phone.drag([at(s, x, 600), at(s, x, 0)]);
    }
    s = await page();
    ok('明確開啟連畫後，可以接著畫第二條，選線工具和停畫都在畫面內', s.draw && s.segs.length === 6 && /連畫中/.test(s.say) && !s.out && !s.cutText, s);
    await phone.tap('.el-dock .btn', '停畫'); await phone.tap('[data-el="undo"]'); await phone.tap('[data-el="undo"]');
    await phone.tap('[data-el="opts"]'); await phone.tap('[data-elo="wrap"]'); s = await page();
    ok('帶入骨架前要確認，原圖仍在', s.sheet && /帶入冷氣包樑/.test(s.title) && s.saved === prior, s.title);
    await phone.tap('#sheet [data-x]'); await phone.tap('[data-el="opts"]'); await phone.tap('[data-elo="clear"]');
    await phone.tap('[data-el-confirm]'); s = await page();
    ok('取消帶入後改為確認清空，畫布變空白', !s.sheet && s.empty && !s.segs.length, s);
    await phone.reload();
    if (!(await page()).on) {
      await phone.tap('#ball'); await phone.tap('#menu button', '全部工具'); await phone.tap('#sheet button', '立面圖');
    }
    await phone.tap('[data-el="opts"]'); await phone.tap('[data-elo="restore"]'); s = await page();
    ok('清空重整後，設定可找回上張圖與角材設定', !s.sheet && s.saved === prior && s.segs.length === 4 && s.wood === 4, s);
    /* 換圖：立面圖頂上的「換圖」、工具列的換圖鍵（窄的手機收在工具盒選單裡）都能在剖面、平面、立面之間換 */
    const where = () => phone.eval(() => ({ page: window.__gz.page, elev: document.getElementById('app').classList.contains('pg-elev'),
      title: (document.querySelector('#sheet #sheetT') || {}).innerText || '', open: document.getElementById('sheet').style.display === 'flex',
      picks: [...document.querySelectorAll('#sheet [data-pg]')].map(b => b.innerText.split('\n')[0]), key: document.getElementById('vPage').offsetParent ? document.getElementById('vPage').innerText.replace(/\s+/g, '') : '' }));
    await phone.tap('.el-top [data-el="page"]', undefined, 600); let w = await where();
    ok('立面圖頂上點「換圖」：三張圖選一張，現在這張有標出來', w.open && w.title === '要看哪一張圖？' && w.picks.join() === '剖面圖,平面圖,立面圖（現在這張）', w);
    await phone.tap('#sheet [data-pg="plan"]', undefined, 800); w = await where();
    ok('選平面圖：立面圖收起來，換到平面', !w.open && !w.elev && w.page === 'plan', w);
    if (w.key) { await phone.tap('#vPage', undefined, 600); w = await where();
      ok('工具列的換圖鍵寫「平面 換圖›」，點了一樣三張選一張', w.open && w.picks.join() === '剖面圖,平面圖（現在這張）,立面圖', w);
      await phone.tap('#sheet [data-pg="elev"]', undefined, 800); }
    else { await phone.tap('#ball', undefined, 600); await phone.tap('#menu [data-qa="elev"]', undefined, 800); }
    w = await where(); ok('從平面換到立面圖：上次畫的線還在', w.elev && !w.open && (await page()).segs.length === 4, w);
    await phone.tap('.el-top [data-el="page"]', undefined, 600); await phone.tap('#sheet [data-pg="sec"]', undefined, 800); w = await where();
    ok('再換回剖面圖：剖面圖原封不動', !w.elev && w.page === 'sec' && (await page()).sec === sec, w);

    const segs = [[0, 0, 20000, 0], [0, 6000, 20000, 6000], [0, 0, 0, 6000], [20000, 0, 20000, 6000]];
    for (let i = 1; i <= 663; i++) segs.push([i * 30, 0, i * 30, 6000]);
    const saved = JSON.stringify({ v: 1, segs, o: { w: 27, stock: 2400, edge: 'outer', joint: 'long' } });
    await phone.fresh({ 'gz-elev': saved });
    for (let i = 1; i <= 2; i++) {
      await phone.reload();
      await phone.tap('#ball', undefined, 600); await phone.tap('#menu button', '全部工具', 700); await phone.tap('#sheet button', '立面圖', 700);
      await phone.tap('.el-dock .btn', '看全部', 600);
      const big = await page(), { s: scale, ox, oy } = big.view;
      ok(`第 ${i} 次重開，667 條線、順序和原檔都完整`, big.lines === 667 && big.saved === saved &&
        JSON.stringify(big.segs) === JSON.stringify(segs), big.lines);
      ok('看全部保留四邊', ox > 0 && ox + 20000 * scale < big.cv.w && oy < big.cv.h && oy - 6000 * scale > 0, big.view);
    }
  },

  /* 立面圖的檔案和兩個分頁：貼上讀進來先問、換掉的找得回來；別的分頁改過就自動更新，兩邊都改才問留哪一份。 */
  async 'elevation-share'(phone, ok) {
    const drawing = (w, joint = 'long') => ({ v: 1, segs: [[0, 0, w, 0], [0, 600, w, 600], [0, 0, 0, 600], [w, 0, w, 600]], o: { w: 27, stock: 2400, edge: 'outer', joint } });
    const state = p => p.eval(() => { const say = document.querySelector('.el-say'), keys = [...say.querySelectorAll('.btn')].filter(k => k.offsetParent), box = say.getBoundingClientRect();
      return { width: __gzElev.st.segs[0]?.[2], joint: __gzElev.st.o.joint, say: say.querySelector('span').innerText, keys: keys.map(k => k.innerText), saved: JSON.parse(localStorage.getItem('gz-elev') || 'null'),
        prev: JSON.parse(localStorage.getItem('gz-elev-prev') || 'null'), tidy: keys.every(k => { const r = k.getBoundingClientRect(); return r.height >= 40 && r.left >= box.left && r.right <= box.right &&
          r.top >= box.top && r.bottom <= box.bottom && k.scrollWidth <= k.clientWidth + 1; }) }; });
    const show = async p => { await p.eval(() => { location.hash = '#elev'; }); await pause(700); };
    const opts = async (p, name) => { await p.tap('.el-dock .btn', '設定'); await p.tap('#sheet .btn', name); };
    await phone.fresh({ 'gz-elev': drawing(2400) }); await show(phone);
    await opts(phone, '貼上文字讀進來');
    await phone.eval(d => { document.getElementById('svtx').value = '立面圖：' + JSON.stringify(d); }, { app: 'gouzuo', kind: 'elev', v: 1, elev: drawing(3600, 'v') });
    await phone.tap('#sheet [data-imp]'); let s = await state(phone);
    ok('貼上檔案內容：先問，還沒換', s.saved.segs[0][2] === 2400 && /確定要讀進來/.test(await phone.eval(() => document.getElementById('sheetT').innerText)), s);
    await phone.tap('#sheet [data-el-confirm]'); s = await state(phone);
    ok('確定後線和「誰通長」都換好、存好，原來那張留著', s.width === 3600 && s.joint === 'v' && s.saved.segs[0][2] === 3600 && s.prev.segs[0][2] === 2400, s);
    await opts(phone, '找回上一張圖'); await phone.tap('#sheet [data-el-confirm]'); s = await state(phone);
    ok('找回上一張圖：回到 2,400', s.width === 2400 && s.joint === 'long', s);

    const other = await Phone.open(phone.browser, phone.url, phone.width, phone.height);
    try {
      await other.send('Page.navigate', { url: phone.url }); await pause(150); await other.loaded(); await show(other);
      const joint = async (p, k) => { await p.tap('.el-dock .btn', '設定'); await p.tap(`#sheet [data-elo="joint"][data-v="${k}"]`); await p.tap('#sheet [data-x]'); };
      const front = async p => { await p.send('Page.bringToFront'); await pause(300); };
      await front(other); await joint(other, 'h'); await front(phone); s = await state(phone);
      ok('另一個分頁改過：這裡沒有未存的改動，自動更新並說一聲', s.joint === 'h' && /另一個分頁改過，已更新/.test(s.say) && s.keys.length === 0, s);
      for (const [key, mine] of [['載入那份', false], ['用這份蓋過去', true]]) {
        await phone.tap('.el-dock .btn', '設定'); await front(other); await joint(other, 'v'); await front(phone);
        await phone.tap('#sheet [data-elo="joint"][data-v="long"]'); await phone.tap('#sheet [data-x]'); s = await state(phone);
        ok('兩邊都改過：不自己蓋，兩個選擇看得到、按得到', s.saved.o.joint === 'v' && s.joint === 'long' && /要留哪一份/.test(s.say) && s.keys.join() === '載入那份,用這份蓋過去' && s.tidy, s);
        await phone.tap('.el-say .btn', key); s = await state(phone);
        ok(`${key}：畫面和存檔一致，另一份留著可以找回`, s.joint === (mine ? 'long' : 'v') && s.saved.o.joint === s.joint && s.prev.o.joint === (mine ? 'v' : 'long') && !s.keys.length, s);
        if (!mine) await joint(phone, 'h');
      }
    } finally { await other.close(); }
  }
};

/* 情境 × 視窗大小：直向手機全跑；窄螢幕（iPhone 放大顯示）與橫向跑隨機拖曳以外的全部。 */
const RUNS = [[390, 700], [320, 568], [844, 390]].flatMap(([width, height]) => Object.keys(scenarios)
  .filter(name => width === 390 || name !== 'no-overlap').map(name => [name, width, height]));

async function main() {
  const args = options(process.argv.slice(2)), only = args.only && args.only.split(',');
  for (const name of only || []) assert(scenarios[name], 'Unknown scenario: ' + name + '. Available: ' + Object.keys(scenarios).join(', '));
  const server = args.url ? null : await serve();
  const url = args.url || 'http://127.0.0.1:' + server.address().port + APP_PATH;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gouzuo-touch-qa-'));
  const results = []; let browser;
  try {
    browser = new PipeCDP(args.browser, profile, { network: !!args.url });
    for (const [name, width, height] of RUNS.filter(run => !only || only.includes(run[0]))) {
      const label = `${name} ${width}x${height}`, checks = [], phone = await Phone.open(browser, url, width, height);
      process.stderr.write('\n' + label + '\n');
      const ok = (text, pass, detail) => { checks.push({ text, pass: !!pass });
        process.stderr.write((pass ? '  ok    ' : '  FAIL  ') + text + (pass || detail === undefined ? '' : '  ' + JSON.stringify(detail)) + '\n'); };
      try { await scenarios[name](phone, ok); } catch (error) { ok('情境中斷：' + error.message.split('\n')[0], false); }
      if (phone.errors.length) ok('頁面沒有丟出錯誤', false, phone.errors);
      if (args.screenshots) await phone.screenshot(path.join(args.screenshots, label.replace(' ', '-') + '.png')).catch(() => {});
      await phone.close().catch(() => {});
      results.push({ label, checks, failed: checks.filter(check => !check.pass).length });
    }
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
  const total = results.reduce((sum, run) => sum + run.checks.length, 0), failed = results.reduce((sum, run) => sum + run.failed, 0);
  process.stderr.write(`\n${url}\n${results.length} runs, ${total} checks, ${failed} failed\n`);
  for (const run of results.filter(run => run.failed)) process.stderr.write('  FAILED  ' + run.label + '\n');
  if (failed || !results.length) process.exitCode = 1;
}
main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
