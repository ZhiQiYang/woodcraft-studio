'use strict';

// Exercise the shipped template dialogs, menus, storage, and toast click handler.
// The small DOM adapter only supplies markup, native inputs, and browser events;
// save decisions, scene replacement, and undo callbacks remain production code.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const plain = value => JSON.parse(JSON.stringify(value));
function shipped(name) {
  const match = new RegExp('^(?:function|const|let) ' + name + '\\b', 'm').exec(script);
  assert(match, 'shipped declaration ' + name);
  for (let end = script.indexOf('\n', match.index); end >= 0; end = script.indexOf('\n', end + 1)) {
    const source = script.slice(match.index, end); try { new vm.Script(source); return source; } catch (_) {}
  }
  throw Error('cannot extract ' + name);
}
function block(from, to) {
  const begin = script.indexOf(from), end = script.indexOf(to, begin);
  assert(begin >= 0 && end > begin); return script.slice(begin, end);
}
const decode = value => String(value).replace(/&(amp|lt|gt|quot);/g, (_, key) => ({ amp: '&', lt: '<', gt: '>', quot: '"' }[key]));
const section = extra => ({ H: 2800, RW: 3600, nextId: 3,
  items: [{ id: 1, k: 'cal', x: 100, y: 300, w: 600, h: 9, stud: false, fixed: false }],
  lines: [{ id: 2, pts: [[0, 100], [3600, 100]] }], ...extra });

function fixture(storage = new Map()) {
  const effects = [], timers = new Map(), doc = { activeElement: null }; let timerId = 0;
  class Classes {
    constructor() { this.names = new Set(); }
    add(...values) { values.forEach(v => this.names.add(v)); }
    remove(...values) { values.forEach(v => this.names.delete(v)); }
    contains(value) { return this.names.has(value); }
    toggle(value, force = !this.contains(value)) { force ? this.add(value) : this.remove(value); return force; }
  }
  class Element {
    constructor(tag = 'div', attrs = {}) {
      this.tagName = tag.toUpperCase(); this.attrs = attrs; this.children = []; this.listeners = {}; this.dataset = {};
      this.classList = new Classes(); this.style = { display: 'none' }; this.disabled = 'disabled' in attrs; this.hidden = 'hidden' in attrs;
      this.className = attrs.class || ''; this.value = attrs.value || ''; this.ownText = ''; this.markup = '';
      for (const [name, value] of Object.entries(attrs)) if (name.startsWith('data-')) this.dataset[name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = value;
    }
    get className() { return [...this.classList.names].join(' '); }
    set className(value) { this.classList.names = new Set(value.split(/\s+/).filter(Boolean)); }
    set innerHTML(value) {
      this.markup = value; this.children = []; this.ownText = ''; const stack = [this];
      for (const token of value.match(/<[^>]+>|[^<]+/g) || []) {
        if (/^<\//.test(token)) { if (stack.length > 1) stack.pop(); continue; }
        const start = /^<([\w-]+)\b([^>]*)>/.exec(token);
        if (start) {
          const attrs = {};
          for (const a of start[2].matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) attrs[a[1]] = decode(a[2] || '');
          const node = new Element(start[1], attrs); stack.at(-1).appendChild(node);
          if (!/\/$/.test(start[2]) && !/^(input|img|br|hr|meta|link)$/i.test(start[1])) stack.push(node);
        } else stack.at(-1).ownText += decode(token);
      }
    }
    get innerHTML() { return this.markup; }
    get textContent() { return this.ownText + this.children.map(child => child.textContent).join(''); }
    set textContent(value) { this.children = []; this.ownText = String(value); }
    appendChild(node) { node.parentNode = this; this.children.push(node); return node; }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    matches(selector) {
      if (selector.startsWith('#')) return this.attrs.id === selector.slice(1);
      if (/^[a-z]+$/i.test(selector)) return this.tagName === selector.toUpperCase();
      const attr = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(selector);
      if (attr) return attr[1] in this.attrs && (attr[2] == null || this.attrs[attr[1]] === attr[2]);
      return selector.startsWith('.') && this.classList.contains(selector.slice(1));
    }
    closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector) || null; }
    querySelectorAll(selector) { const found = []; const walk = node => { for (const child of node.children) { if (child.matches(selector)) found.push(child); walk(child); } }; walk(this); return found; }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    setAttribute(name, value) { this.attrs[name] = String(value); }
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    focus() { doc.activeElement = this; }
    setSelectionRange(start, end) { this.selection = [start, end]; }
  }
  const nodes = Object.fromEntries(['app', 'sheet', 'menu', 'toastEl', 'hint', 'bar', 'ball', 'dock', 'scrim'].map(name => [name, new Element()]));
  doc.body = new Element('body'); doc.body.appendChild(nodes.app);
  for (const [name, node] of Object.entries(nodes)) if (name !== 'app') nodes.app.appendChild(node);
  doc.activeElement = nodes.ball;
  const control = { now: 1765000000000, writeError: null, uuid: 0 };
  class Clock extends Date { static now() { return control.now; } }
  const context = vm.createContext({ console, document: doc, ...nodes, effects, Date: Clock, seed: section(),
    crypto: { randomUUID: () => `ui-${++control.uuid}` },
    localStorage: { getItem: key => storage.get(key) ?? null, setItem(key, value) { if (control.writeError) throw control.writeError; storage.set(key, value); } },
    setTimeout(fn, ms) { const id = ++timerId; timers.set(id, { fn, ms }); return id; }, clearTimeout(id) { timers.delete(id); },
    $: selector => nodes.app.querySelector(selector),
    pnum: value => typeof value === 'number' && Number.isFinite(value), pinR: (value, cap) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= cap,
    matOf: key => ['cal', 'studV', 'studH', 'ply'].includes(key) ? { name: key } : null, SPECS: {},
    ic: name => `<i data-icon="${name}"></i>`, LS: () => false,
    closeMenu() { nodes.menu.style.display = 'none'; }, menuOpen: () => nodes.menu.style.display === 'flex',
    showPanel() { nodes.menu.style.display = 'flex'; }, menuFocus() {},
    syncBall() {}, syncViews() {}, syncInert() {}, autoMenu() {}, relayout() { effects.push('relayout'); }, focusBack() { nodes.ball.focus(); },
    hideBar() {}, render() { effects.push('render'); }, fitItems() { effects.push('fitItems'); }, fitAll() { effects.push('fitAll'); },
    openMaterials() {}, startLine() {}, openRoom() {}, openSite() {}, sdOpenBill() {}, awOpen() {}, elOpen() {}, openOrient() {}, secClear() {}, switchPage() {},
    slLinked: () => null, scOverflow: () => false, pUndo() { effects.push('planUndo'); },
  });
  const declarations = ['slState', 'esc', 'snapshot', 'pushUndo', 'restore', 'doUndo', 'doRedo', 'hit2', 'changedCollision', 'sdStoredSetting', 'scheck', 'sapply', 'sdContext',
    'mtCanSave', 'mtSourceEntry', 'mtCapture', 'mtAdapt', 'mtApply', 'mtThumb', 'mtNameDialog', 'mtSaved', 'mtSaveDialog', 'mtUpdateCurrent',
    'mtOpenEntry', 'mtRenameDialog', 'mtDeleteEntry', 'stud', 'TPLS', 'thumb', 'openTemplates', 'openSheet', 'closeSheet', 'openMenu', 'openGlobalTools',
    'toast', 'toastOff', 'toastAside', 'scEligible', 'pMeasurePending', 'sdRangeError', 'sdRepeatError',
    'mtTemplateCards', 'mtApplyBuiltin'];
  const toastClick = script.split('\n').find(line => line.startsWith("toastEl.addEventListener('click'"));
  assert(toastClick, 'production toast click delegate');
  vm.runInContext(`
    let H=seed.H,env={RW:seed.RW,room:true},items=seed.items,lines=seed.lines,nextId=seed.nextId;
    let sdDepth=null,mtSourceId=null,mtRoomBounds=false,sel=null,selL=null,mode=null,slActiveId=null,undoStack=[],redoStack=[];
    let page='sec',plan={rooms:[],sections:[]},rot=0,orientTmp=null,sheetClose=null,sheetOpener=null,kpKey=null;
    let toastT=0,toastUndo=null,ballPos=null; const APP_VERSION='2.7.0';
    ${block('/* ---------- 我的範本資料 ---------- */', '/* ---------- 我的範本資料結束 ---------- */')}
    ${declarations.map(shipped).join('\n')}
    ${toastClick}
  `, context);
  const run = code => vm.runInContext(code, context), get = code => plain(run(code));
  const call = (name, ...args) => { context.args = args; return run(`${name}(...args)`); };
  const clickNode = node => {
    assert(node, 'click target exists'); if (node.disabled) return false; node.focus();
    const event = { target: node };
    for (let current = node; current; current = current.parentNode) { current.onclick?.(event); for (const fn of current.listeners.click || []) fn(event); }
    return true;
  };
  const click = (selector, container = nodes.sheet) => clickNode(container.querySelector(selector));
  const button = (text, container = nodes.sheet) => container.querySelectorAll('button').find(node => node.textContent === text);
  const name = value => { const input = nodes.sheet.querySelector('#mt-name'); assert(input, 'native name input is shown'); input.value = value; return input; };
  const key = (input, extra = {}) => { const event = { key: 'Enter', isComposing: false, keyCode: 13, prevented: false, preventDefault() { this.prevented = true; }, ...extra }; for (const fn of input.listeners.keydown || []) fn(event); return event; };
  return { ...nodes, run, get, call, click, clickNode, button, name, key, storage, effects, timers, control, context, doc, store: () => JSON.parse(storage.get('gz-tpls')) };
}

test('empty scenes disable save in the menu, all tools and library; RC-only and finish-only scenes can save', () => {
  const f = fixture(); f.run('items=[];lines=[];openMenu()');
  assert.equal(f.button('存成範本', f.menu).disabled, true);
  f.run('openGlobalTools()'); assert.equal(f.button('存成範本').disabled, true);
  f.run('openTemplates()'); assert.equal(f.button('存成範本').disabled, true);
  assert.equal(f.click('[data-mt-save]'), false); assert.equal(f.sheet.querySelector('#mt-name'), null);
  f.run('items=[{id:1,k:"rc",rc:true,stud:false,fixed:false,x:0,y:2300,w:400,h:500}];openTemplates()');
  assert.equal(f.button('存成範本').disabled, false); f.click('[data-mt-save]'); f.name('只有樑柱'); f.click('[data-mt-submit]');
  assert.equal(f.store().entries[0].section.items[0].rc, true);
  f.run('items=[];lines=[{id:2,pts:[[0,100],[3600,100]]}];openGlobalTools()');
  assert.equal(f.button('存成範本').disabled, false);
});

test('native name input supports Chinese IME without premature Enter submission and shows empty-name feedback', () => {
  const f = fixture(); f.run('mtSaveDialog()'); const input = f.name('客廳天花');
  assert.equal(input.attrs.type, 'text'); assert.equal(input.attrs.enterkeyhint, 'done'); assert.equal(f.doc.activeElement, input);
  assert.equal(f.key(input, { isComposing: true }).prevented, false); assert.equal(f.storage.has('gz-tpls'), false);
  assert.equal(f.key(input, { keyCode: 229 }).prevented, false); assert.equal(f.storage.has('gz-tpls'), false);
  input.value = '   '; assert.equal(f.key(input).prevented, true);
  const error = f.sheet.querySelector('#mt-name-error'); assert.equal(error.hidden, false); assert.match(error.textContent, /取個名稱/);
  input.value = '  中文範本 e\u0301  '; assert.equal(f.key(input).prevented, true);
  assert.equal(f.store().entries[0].name, '中文範本 é'); assert.equal(f.sheet.style.display, 'none');
});

test('template names stay escaped in input values, cards, duplicate prompts, and toast messages', () => {
  const f = fixture(), name = '\"><img src=x onerror="bad()">&木工';
  const saved = plain(f.call('mtSave', name, section()));
  f.run('openTemplates()'); assert.equal(f.sheet.querySelector('img'), null); assert.match(f.sheet.innerHTML, /&lt;img/);
  f.call('mtRenameDialog', saved.entry.id);
  assert.equal(f.sheet.querySelector('#mt-name').value, name); assert.equal(f.sheet.querySelector('img'), null);
  f.run('mtSaveDialog()'); f.name(name); f.click('[data-mt-submit]');
  assert.match(f.sheet.querySelector('#sheetT').textContent, /同名/); assert.equal(f.sheet.querySelector('img'), null);
  f.click('[data-mt-copy]'); assert.equal(f.toastEl.querySelector('img'), null); assert.match(f.toastEl.innerHTML, /&lt;img/);
  assert.equal(f.store().entries[1].name, name + '（2）');
});

test('duplicate-save prompt can go back without writing, overwrite the selected version, or preserve both', () => {
  const f = fixture(), first = plain(f.call('mtSave', '客廳', section())).entry;
  f.run('H=3200;mtSaveDialog()'); f.name('客廳'); f.click('[data-mt-submit]');
  const before = f.storage.get('gz-tpls'); f.click('[data-mt-back]');
  assert.equal(f.sheet.querySelector('#mt-name').value, '客廳'); assert.equal(f.storage.get('gz-tpls'), before);
  f.click('[data-mt-submit]'); f.click('[data-mt-overwrite]');
  assert.equal(f.store().entries.length, 1); assert.equal(f.store().entries[0].id, first.id); assert.equal(f.store().entries[0].section.H, 3200);
  assert.equal(f.run('mtSourceId'), first.id); assert.equal(f.sheet.style.display, 'none');
  f.run('mtSaveDialog()'); f.name('客廳'); f.click('[data-mt-submit]'); f.click('[data-mt-copy]');
  assert.equal(f.store().entries.length, 2); assert.equal(f.store().entries[1].name, '客廳（2）');
  assert.equal(f.run('mtSourceId'), f.store().entries[1].id); assert.equal(f.run('undoStack.length'), 0);
});

test('a concurrent edit while a duplicate prompt is open requires a fresh overwrite choice', () => {
  const shared = new Map(), f = fixture(shared), other = fixture(shared), original = plain(f.call('mtSave', '客廳', section())).entry;
  f.run('mtSaveDialog()'); f.name('客廳'); f.click('[data-mt-submit]');
  other.call('mtSave', '客廳', section({ H: 3300 }), { overwriteId: original.id }); const newer = shared.get('gz-tpls');
  f.click('[data-mt-overwrite]');
  assert.equal(shared.get('gz-tpls'), newer); assert.match(f.sheet.querySelector('#sheetT').textContent, /同名/);
  f.click('[data-mt-overwrite]'); assert.equal(f.store().entries[0].section.H, 2800);
});

test('save associates the current scene with its template and update changes that exact source', () => {
  const f = fixture(); f.run('mtSaveDialog()'); f.name('目前來源'); f.click('[data-mt-submit]');
  const first = f.store().entries[0]; assert.equal(f.run('mtSourceId'), first.id);
  f.run('items[0].w=900;openTemplates()'); assert(f.button('更新這個範本'));
  f.click('[data-mt-update]');
  assert.equal(f.store().entries.length, 1); assert.equal(f.store().entries[0].id, first.id); assert.equal(f.store().entries[0].section.items[0].w, 900);
  assert.equal(f.run('undoStack.length'), 0); assert.match(f.toastEl.textContent, /已更新/);
  f.call('mtDelete', first.id); f.run('mtUpdateCurrent()'); assert.match(f.toastEl.textContent, /已被刪除/);
  f.run('openTemplates()'); assert.equal(f.button('更新這個範本'), undefined);
});

test('failed saves leave the name dialog and source intact and visibly report quota errors', () => {
  const f = fixture(); f.run('mtSourceId="old-source";mtSaveDialog()'); f.name('沒存成');
  f.control.writeError = Object.assign(Error('full'), { name: 'QuotaExceededError' }); f.click('[data-mt-submit]');
  assert.equal(f.sheet.style.display, 'flex'); assert.equal(f.sheet.querySelector('#mt-name').value, '沒存成');
  assert.equal(f.run('mtSourceId'), 'old-source'); assert.equal(f.storage.has('gz-tpls'), false); assert.match(f.toastEl.textContent, /空間不足/);
  assert.equal(f.toastEl.classList.contains('mt-notice'), true, 'name-dialog errors must be raised above the drawer');
  assert.equal(f.run('mtSaved({ok:false,error:"測試錯誤"},"已儲存")'), false); assert.equal(f.run('mtSourceId'), 'old-source');
});

test('card opening rereads current content and handles a template deleted by another tab without replacing the scene', () => {
  const shared = new Map(), f = fixture(shared), other = fixture(shared), saved = plain(f.call('mtSave', '最新', section())).entry;
  f.run('openTemplates()'); other.call('mtSave', '最新', section({ H: 3400 }), { overwriteId: saved.id });
  f.click('[data-mt-open="0"]'); assert.equal(f.run('H'), 3400); assert.equal(f.run('mtSourceId'), saved.id); assert.equal(f.run('undoStack.length'), 1);
  f.run('openTemplates()'); other.call('mtDelete', saved.id); const before = f.run('snapshot()');
  f.click('[data-mt-open="0"]');
  assert.equal(f.run('snapshot()'), before); assert.equal(f.run('undoStack.length'), 1);
  assert.match(f.toastEl.textContent, /另一個分頁刪除/); assert.equal(f.sheet.querySelector('[data-mt-open]'), null);
});

test('rename keeps entered names on conflict and prevents an old dialog from replacing another tab’s rename', () => {
  const shared = new Map(), f = fixture(shared), other = fixture(shared);
  const a = plain(f.call('mtSave', 'A', section())).entry; f.call('mtSave', 'B', section());
  f.call('mtRenameDialog', a.id); f.name('B'); f.click('[data-mt-submit]');
  assert.equal(f.sheet.querySelector('#mt-name').value, 'B'); assert.match(f.toastEl.textContent, /同名/);
  f.name('中文新名'); f.click('[data-mt-submit]'); assert.match(f.sheet.textContent, /中文新名/); assert.match(f.toastEl.textContent, /已改名/);
  f.call('mtRenameDialog', a.id); other.call('mtRename', a.id, '另一頁名稱');
  f.name('舊頁名稱'); f.click('[data-mt-submit]'); assert.match(f.toastEl.textContent, /另一個分頁/);
  assert.equal(f.store().entries.find(e => e.id === a.id).name, '另一頁名稱');
});

test('delete toast restores only the library and never pops section or plan drawing history', () => {
  const f = fixture(), saved = plain(f.call('mtSave', '可以復原', section())).entry;
  f.run('pushUndo();items[0].w=800;openTemplates()'); const scene = f.run('snapshot()'), undo = f.get('undoStack');
  f.click('[data-mt-delete="0"]'); assert.equal(f.store().entries.length, 0); assert(f.toastEl.querySelector('[data-undo]'));
  assert.equal(f.toastEl.classList.contains('mt-notice'), true, 'library undo remains above the drawer');
  f.click('[data-undo]', f.toastEl);
  assert.deepEqual(f.store().entries, [saved]); assert.equal(f.run('snapshot()'), scene); assert.deepEqual(f.get('undoStack'), undo);
  assert.match(f.sheet.textContent, /可以復原/); assert.match(f.toastEl.textContent, /已復原/); assert.equal(f.run('toastUndo'), null);
  f.call('mtDeleteEntry', saved); f.run('page="plan"'); f.click('[data-undo]', f.toastEl);
  assert.equal(f.effects.includes('planUndo'), false); assert.equal(f.store().entries.length, 1);
});

test('a later drawing toast replaces a prior template undo callback and uses existing drawing undo', () => {
  const f = fixture(), saved = plain(f.call('mtSave', '已刪', section())).entry;
  f.call('mtDeleteEntry', saved); assert.equal(f.run('typeof toastUndo'), 'function');
  f.run('closeSheet(true);pushUndo();items[0].w=900;toast("改過材料",true)'); assert.equal(f.run('toastUndo'), null);
  assert.equal(f.toastEl.classList.contains('mt-notice'), false, 'ordinary canvas notices retain their existing layer');
  f.click('[data-undo]', f.toastEl);
  assert.equal(f.run('items[0].w'), 600); assert.equal(f.run('undoStack.length'), 0); assert.equal(f.store().entries.length, 0);
  f.run('toast("一般訊息");toastOff()'); assert.equal(f.toastEl.style.display, 'none'); assert.equal(f.run('toastUndo'), null);
});

test('an old delete button cannot delete a template changed in another tab', () => {
  const shared = new Map(), f = fixture(shared), other = fixture(shared), saved = plain(f.call('mtSave', '原名稱', section())).entry;
  f.run('openTemplates()'); other.call('mtRename', saved.id, '另一頁已改名'); const latest = shared.get('gz-tpls');
  f.click('[data-mt-delete="0"]');
  assert.equal(shared.get('gz-tpls'), latest); assert.match(f.sheet.textContent, /另一頁已改名/);
  assert.match(f.toastEl.textContent, /另一個分頁/); assert.equal(f.toastEl.querySelector('[data-undo]'), null);
});

test('opening the template library again sees cross-tab additions and deletions above all three built-ins', () => {
  const shared = new Map(), f = fixture(shared), other = fixture(shared);
  f.run('openTemplates()'); assert.match(f.sheet.textContent, /常用的剖面/); assert.equal(f.sheet.querySelectorAll('[data-t]').length, 3);
  const added = plain(other.call('mtSave', '另一頁新增', section())).entry;
  f.run('closeSheet(true);openTemplates()'); assert.match(f.sheet.textContent, /另一頁新增/);
  assert(f.sheet.innerHTML.indexOf('我的範本') < f.sheet.innerHTML.indexOf('另一頁新增'));
  assert(f.sheet.innerHTML.indexOf('另一頁新增') < f.sheet.innerHTML.indexOf('內建範本'));
  other.call('mtDelete', added.id); f.run('closeSheet(true);openTemplates()');
  assert.equal(f.sheet.querySelectorAll('[data-mt-open]').length, 0); assert.equal(f.sheet.querySelectorAll('[data-t]').length, 3);
});
