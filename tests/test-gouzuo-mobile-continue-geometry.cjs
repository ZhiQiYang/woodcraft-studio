'use strict';

// Exercise endpoint continuation through the shipped keypad, geometry, history
// and persistence controllers. Only rendering and DOM boundaries are substituted.
// World-space wall and opening geometry is compared independently of point order.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(process.env.GOUZUO_MOBILE_TEST_HTML ||
  path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');

function shipped(name, declaration = false) {
  const start = new RegExp('^' + (declaration ? 'const ' : 'function ') + name + '\\b', 'm').exec(html);
  assert(start, 'missing shipped implementation: ' + name);
  for (let end = html.indexOf('\n', start.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const source = html.slice(start.index, end);
    try { new vm.Script(declaration ? source : '(' + source + ')'); return source; } catch (_) {}
  }
  throw new Error('cannot extract shipped implementation: ' + name);
}

function fixture(room) {
  const width = 390, height = 700, landscape = false;
  const storage = new Map(), writes = [], timers = new Map(), frames = new Map(), messages = [];
  const doc = { activeElement: null };
  let now = 1000, timerId = 0;
  class Element {
    constructor(tag = 'div', attrs = {}) {
      this.tagName = tag.toUpperCase(); this.attrs = attrs; this.dataset = {};
      this.children = []; this.ownText = ''; this.listeners = {}; this.classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
      this.style = { display: 'none', setProperty(name, value) { this[name] = value; }, removeProperty(name) { delete this[name]; } };
      this.clientWidth = this.offsetWidth = 300; this.clientHeight = this.offsetHeight = 46;
      this.scrollWidth = 0; this.disabled = 'disabled' in attrs;
      this.classList = {
        contains: name => this.classes.has(name),
        add: (...names) => names.forEach(name => this.classes.add(name)),
        remove: (...names) => names.forEach(name => this.classes.delete(name)),
        toggle: (name, force = !this.classes.has(name)) => { force ? this.classes.add(name) : this.classes.delete(name); return force; }
      };
      for (const [name, value] of Object.entries(attrs)) if (name.startsWith('data-')) this.dataset[name.slice(5)] = value;
    }
    get className() { return [...this.classes].join(' '); }
    set className(value) { this.classes = new Set(value.split(/\s+/).filter(Boolean)); }
    get textContent() { return this.ownText + this.children.map(node => node.textContent).join(''); }
    set textContent(value) { this.children = []; this.ownText = String(value); }
    set innerHTML(value) {
      this.markup = value; this.children = []; this.ownText = ''; const stack = [this];
      for (const token of value.match(/<!--[^]*?-->|<[^>]+>|[^<]+/g) || []) {
        if (token.startsWith('<!--')) continue;
        if (/^<\//.test(token)) { if (stack.length > 1) stack.pop(); continue; }
        const start = /^<([\w-]+)\b([^>]*)>/.exec(token);
        if (start) {
          const attrs = {};
          for (const attr of start[2].matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g)) attrs[attr[1]] = attr[2] || '';
          const node = new Element(start[1], attrs); node.parentNode = stack.at(-1); stack.at(-1).children.push(node);
          if (!/\/$/.test(start[2]) && !/^(input|img|br|hr|meta|link)$/i.test(start[1])) stack.push(node);
        } else stack.at(-1).ownText += token;
      }
    }
    get innerHTML() { return this.markup || ''; }
    get firstChild() { return this.children[0] || null; }
    get firstElementChild() { return this.firstChild; }
    contains(node) { return node === this || this.children.some(child => child.contains(node)); }
    matches(selector) {
      if (/^[a-z]+$/i.test(selector)) return this.tagName === selector.toUpperCase();
      const attr = /^\[([^=\]]+)(?:="?([^"\]]+)"?)?\]$/.exec(selector);
      if (attr) return attr[1] in this.attrs && (attr[2] == null || this.attrs[attr[1]] === attr[2]);
      const cls = /^(\w+)?\.([\w-]+)$/.exec(selector);
      return !!cls && (!cls[1] || this.tagName === cls[1].toUpperCase()) && this.classes.has(cls[2]);
    }
    closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector) || null; }
    querySelectorAll(selector) {
      const found = [], choices = selector.split(',');
      const walk = node => { for (const child of node.children) { if (choices.some(choice => child.matches(choice.trim()))) found.push(child); walk(child); } };
      walk(this); return found;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    setAttribute(name, value) { this.attrs[name] = String(value); if (name === 'class') this.className = String(value); }
    getAttribute(name) { return this.attrs[name] ?? null; }
    removeAttribute(name) { delete this.attrs[name]; }
    addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
    focus() { doc.activeElement = this; }
  }
  const names = ['app', 'padEl', 'bar', 'sheet', 'hint', 'planEl', 'pgridEl', 'pcv', 'pov'];
  const nodes = Object.fromEntries(names.map(name => [name, new Element()]));
  nodes.app.clientWidth = width; nodes.app.clientHeight = height;
  nodes.padEl.offsetWidth = landscape ? 312 : width; nodes.padEl.offsetHeight = 284;
  doc.body = new Element('body'); doc.activeElement = doc.body;
  const context = vm.createContext({ ...nodes, document: doc, slActiveId: null,
    plan: { v: 1, T: 120, nextId: 100, rooms: [JSON.parse(JSON.stringify(room))] }, ptrace: null, ppad: null, pdraw: null, psel: null,
    pview: { s: 0.01, ox: 100, oy: 100 }, pU: [], pR: [], pK: null,
    ppadDown: null, padOpener: null, pgap: null, pstart: null, pstartR: null, pnd: null,
    pauto: null, pnotePick: false, pdirty: false, psaveT: 0, pRO: false, pLastRaw: null, pRevN: 0,
    page: 'plan', ppts: new Map(), PG: null, pkx: null,
    prq: 0, prqF: false, pBoot: 0, pN: 0, pQuick: false, povR: null, povSeen: null,
    pSumRO: null, pSb: 0, pvR: null, pWL: null, pPat: [],
    S2: Math.SQRT1_2, PING: 3.305785,
    Date: class extends Date { static now() { return now; } },
    setTimeout: callback => { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: callback => { const id = ++timerId; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    pgo: value => { context.pview = JSON.parse(JSON.stringify(value)); },
    W: () => width, VH: () => landscape ? height : height - 62, LS: () => landscape,
    gutL: () => 0, gutR: () => 0,
    ic: name => `<svg data-icon="${name}"></svg>`, IC: { arr: '<path/>' },
    fmt: value => Math.round(value).toLocaleString('en-US'), esc: value => String(value),
    toast: message => messages.push(message), toastOff() {}, focusBack() {},
    closeMenu() {}, menuOpen: () => false, closeSheet() {}, syncBall() {}, syncInert() {}, psync() {},
    pfitAbove() {}, showBar: (text, actions) => { nodes.bar.style.display = 'flex'; nodes.bar.textContent = text; nodes.bar.actions = actions; },
    pgapOff() {}, pnoteOff() {}, pbarOff() {}, hideBar() {}, pfollow() {}, pfitBox() {}, prender() {},
    klistSync() {}, refocus() {}, pchips: () => [], ptw: text => [...text].length * 8,
    pstats: () => ({ n: 0, open: [], pending: [], xn: 0, warn: [], inside: new Map() }),
    povNew: () => '',
    lsGet: key => storage.get(key) ?? null,
    stPut: (key, value) => { storage.set(key, value); writes.push({ key, value }); return true; },
    pjson: value => { try { return JSON.parse(value); } catch (_) { return null; } },
    pnum: value => typeof value === 'number' && Number.isFinite(value),
    pconflict: () => { throw new Error('unexpected persistence conflict'); }, pnoteRO() {}, pbak() {}
  });
  const geoStart = html.indexOf('/* ---------- 幾何 ---------- */'), geoEnd = html.indexOf('function pbox(', geoStart);
  assert(geoStart >= 0 && geoEnd > geoStart);
  const declarations = ['PKEY', 'proom', 'clampN', 'pnew', 'pbb', 'ppen', 'PDIR', 'PANG', 'pcopy', 'pdegen', 'proomPing', 'r2', 'pperimT', 'pgapRoom'];
  const functions = ['slLinked', 'slCommit', 'slRefresh', 'pOutlinePoints', 'padHTML', 'padRows', 'openPad', 'closePad', 'padInfo', 'padLength', 'padPreview', 'pPadDraw', 'shake', 'padDigits', 'padKey', 'padDir', 'padSkew',
    'padWall', 'padBack', 'padClose', 'padBad', 'padNo', 'padDone', 'pfinish', 'pminW', 'pcross', 'pputR', 'pmergeClose',
    'pcloseB', 'pshouldLand', 'pRev', 'pCont', 'pfollow', 'pgapCalc', 'pgapSq', 'pgapCol', 'pgapShow', 'pgapSquare', 'pgapSlant', 'pgapAfter', 'pgapRedo', 'pgapOff', 'pgapKb', 'pgapFit', 'pwallName', 'pslant', 'ppush', 'punpush', 'pquiet', 'prestore', 'pUndo', 'pRedo', 'pdone', 'psave', 'psaveNow', 'pbox', 'pvis', 'pscale', 'pouter', 'playout', 'prot', 'pperim', 'pask', 'pflush'];
  if (/^function padStore\(/m.test(html)) functions.push('padStore');
  vm.runInContext(html.slice(geoStart, geoEnd) + '\n' + declarations.map(name => shipped(name, true)).join('\n') + '\n' + functions.map(name => shipped(name)).join('\n'), context);
  for (const line of html.split('\n').filter(line => /^padEl\.addEventListener\('(pointerdown|click)'/.test(line))) vm.runInContext(line, context);
  const run = source => vm.runInContext(source, context);
  const state = () => JSON.parse(run('JSON.stringify({plan, pU, pR, pdraw, ppad})'));
  const persistentState = () => JSON.parse(run('JSON.stringify({plan, pU, pR})'));
  const flush = () => { for (let i = 0; timers.size && i < 10; i++) { const queue = [...timers]; timers.clear(); for (const [, callback] of queue) callback(); } assert.equal(timers.size, 0); };
  const paint = () => { for (let i = 0; frames.size && i < 10; i++) { const queue = [...frames]; frames.clear(); for (const [, callback] of queue) callback(); } assert.equal(frames.size, 0); };
  const key = q => run(`padKey(${JSON.stringify(String(q))})`);
  const type = value => { for (const digit of String(value)) key(digit); };
  const wall = (length, direction) => { if (length != null) type(length); now += 400; key(direction); };
  const text = () => nodes.padEl.querySelector('.pl-ro').querySelector('span').textContent;
  const start = (index = 0) => run(`psel = {k:'corner',rid:${room.id},i:${index}}; pCont()`);
  const geometry = () => JSON.parse(run('JSON.stringify(plan.rooms.map(r => ({id:r.id,outline:pOutline(r),ops:r.ops.map(op=>({op,geo:wGeo(r,op.e),door:op.k==="d"?pdoor(wGeo(r,op.e),op):null}))})))'));
  return { ...nodes, start, geometry, run, state, persistentState, flush, paint, storage, writes, messages, key, type, wall, text,
    tick: ms => { now += ms; },
    arrows: () => nodes.padEl.querySelectorAll('.pl-ar'),
    preview: () => JSON.parse(run('JSON.stringify(padPreview())')),
    rays: () => nodes.pcv.querySelectorAll('.pl-wall-preview'),
    click: (q, pointer = true) => { const b = nodes.padEl.querySelector(`[data-qk="${q}"]`); assert(b); const e = { target: b, detail: 1 }; if (pointer) for (const f of nodes.padEl.listeners.pointerdown || []) f(e); for (const f of nodes.padEl.listeners.click || []) f(e); }
  };
}


const plain = value => JSON.parse(JSON.stringify(value));
const pointKey = p => p.map(v => Math.round(v * 1e7) / 1e7).join(',');
const pathKey = points => points.map(pointKey).sort().join(';');
function physicalGeometry(f) {
  return f.geometry().map(({id,outline:O,ops}) => ({id,
    walls: O.G.map((g,i) => pathKey([O.IA[i],O.IB[i],O.E[i],O.S[i]])).sort(),
    extras: O.extra.map(pathKey).sort(),
    ops: ops.map(({op,geo:g,door}) => {
      const at = (d,n) => [g.A[0]+g.ux*d+g.ox*n,g.A[1]+g.uy*d+g.oy*n];
      return {id:op.id,k:op.k,dt:op.dt||'',h:op.h||null,sill:op.sill??null,
        opening:pathKey([at(op.at,0),at(op.at+op.w,0),at(op.at+op.w,g.t),at(op.at,g.t)]),
        leaf:door?door.leaf.map(pathKey).sort():[],
        arcs:door?door.arcs.map(a=>({hinge:pointKey(a.c),r:a.r,endpoints:pathKey([a.a,a.b])})).sort((a,b)=>a.hinge.localeCompare(b.hinge)):[],
        // Arrow order denotes the slide direction and must not be sorted.
        arrow:door&&door.arrow?door.arrow.map(pointKey):null};
    }).sort((a,b)=>a.id-b.id)
  }));
}
const openingCases = [
 {k:'d',hinge:0,out:0}, {k:'d',hinge:1,out:1},
 {k:'d',dt:'double',out:0}, {k:'d',dt:'double',out:1},
 {k:'d',dt:'slide',hinge:0,out:0}, {k:'d',dt:'slide',hinge:1,out:1},
 {k:'d',dt:'open',out:0}, {k:'w',h:1200,sill:900}
];
function seed(pts,kind,side){
 const r={id:1,name:'接續測試',closed:false,pts:plain(pts),t:pts.slice(1).map((_,i)=>i?180:120),ops:openingCases.map((op,i)=>({id:i+2,e:0,at:300+i*650,w:400,hinge:0,out:0,ref:i%2,...op}))};
 if(kind)Object.assign(r,{kind,side});return r;
}
const straight=[[0,0],[6000,0]], turn=[[0,0],[6000,0],[6000,4000]];
const variants=[
 ['normal straight',seed(straight)],
 ['normal diagonal straight',seed([[0,0],[6000,2000]])],
 ['normal clockwise multi-segment',seed(turn)],
 ['normal anticlockwise multi-segment',seed([[0,0],[6000,0],[6000,-4000]])],
 ...['c','l','r'].flatMap(side=>[
   ['partition '+side+' straight',seed(straight,'wall',side)],
   ['partition '+side+' multi-segment',seed(turn,'wall',side)]
 ])
];
for(const [name,room] of variants){
 test('continuing at the original start preserves world walls, openings, hinges and slide direction: '+name,()=>{
  const f=fixture(room), before=physicalGeometry(f), histories=f.persistentState();
  f.start();
  assert.deepEqual(physicalGeometry(f),before,'opening the continuation keypad must not move or flip existing construction');
  assert.deepEqual(f.state().pU,histories.pU);assert.deepEqual(f.state().pR,histories.pR);
  assert.deepEqual(JSON.parse(f.run('JSON.stringify(ppen())')),room.pts[0],'the pen must start at the chosen endpoint');
 });
 test('stopping without drawing keeps saved data and undo/redo unchanged: '+name,()=>{
  const f=fixture(room);f.run('pR.push(JSON.stringify(plan))');const before=f.persistentState();
  f.start();f.key('done');f.flush();
  assert.deepEqual(f.persistentState(),before,'choosing an endpoint then stopping is not a persistent edit');
  assert.equal(f.writes.length,0,'no drawing must not trigger a save');
 });
}

test('continuing from the existing tail is a no-op until a wall is entered',()=>{
 const r=seed(turn),f=fixture(r), before=f.persistentState(), physical=physicalGeometry(f);
 f.start(r.pts.length-1);assert.deepEqual(physicalGeometry(f),physical);
 f.key('done');f.flush();assert.deepEqual(f.persistentState(),before);assert.equal(f.writes.length,0);
});
for(const [name,r] of [['normal',seed(turn)],['center partition',seed(turn,'wall','c')]]){
 test('one continued segment is one undo step; undo/redo restore construction and the chosen starting endpoint: '+name,()=>{
  const f=fixture(r), before=f.persistentState().plan, oldOps=physicalGeometry(f)[0].ops;
  f.start();f.wall(1500,'d');f.flush();const drawn=f.state().plan;
  assert.equal(f.state().pU.length,1,'the actual added segment has exactly one undo step');
  assert.equal(drawn.rooms[0].pts.length,r.pts.length+1);
  assert(drawn.rooms[0].pts.some(p=>p[0]===0&&p[1]===1500),'new segment starts at the originally selected corner');
  assert.deepEqual(physicalGeometry(f)[0].ops,oldOps,'the new segment does not flip or move old openings');
  f.run('pUndo()');f.flush();assert.deepEqual(f.state().plan,before,'undo restores the original room including canonical point order');
  f.run('pRedo()');f.flush();assert.deepEqual(f.state().plan,drawn,'redo restores exactly the continued room');
  assert.equal(f.state().pU.length,1);assert.equal(f.state().pR.length,0);
 });
}


test('original-start continuation reuses the preceding side length and projects previews from that endpoint',()=>{
 const f=fixture(seed(turn));f.start();
 assert.equal(f.run('padInfo().ph'),4000);
 const preview=f.preview();assert.deepEqual(preview.map(p=>p.q),['u','d']);
 for(const ray of preview){assert.deepEqual(ray.points[0],[0,0]);assert.equal(Math.hypot(ray.points[1][0],ray.points[1][1]),4000);}
 f.wall(null,'d');assert(f.state().plan.rooms[0].pts.some(p=>p[0]===0&&p[1]===4000));
});

test('original-start continuation keeps diagonal two-step drawing at the chosen endpoint',()=>{
 const r=seed(turn,'wall','c'),f=fixture(r),ops=physicalGeometry(f)[0].ops;f.start();
 f.key('sk');f.wall(1000,'d');assert.equal(f.state().pU.length,0);
 f.wall(300,'l');const after=f.state();assert.equal(after.pU.length,1);
 assert(after.plan.rooms[0].pts.some(p=>p[0]===-300&&p[1]===1000));
 assert.deepEqual(physicalGeometry(f)[0].ops,ops);
});

test('back at the original start removes that endpoint segment and undo restores the exact room',()=>{
 const r=seed(turn,'wall','l'),f=fixture(r),before=f.state().plan;f.start();f.key('back');
 assert.deepEqual(f.state().plan.rooms[0].pts,turn.slice(1));
 assert.equal(f.state().plan.rooms[0].ops.length,0,'only openings on the removed first wall are removed');
 assert.equal(f.state().pU.length,1);f.run('pUndo()');assert.deepEqual(f.state().plan,before);
});

test('back after a new segment restores the chosen start without undoing any previous wall',()=>{
 const r=seed(turn),f=fixture(r),before=f.state().plan;f.start();f.wall(1500,'d');f.key('back');
 assert.deepEqual(f.state().plan,before);assert.deepEqual(JSON.parse(f.run('JSON.stringify(ppen())')),[0,0]);
 assert.equal(f.state().pU.length,0);assert.equal(f.state().pR.length,1);
});

test('closing from the original start preserves old wall widths and door geometry with one undo step',()=>{
 const r=seed(turn),f=fixture(r),before=f.state().plan,ops=physicalGeometry(f)[0].ops;f.start();f.key('close');
 const closed=f.state();assert.equal(closed.plan.rooms[0].closed,true);assert.equal(closed.plan.rooms[0].pts.length,4);
 assert.equal(closed.pU.length,1);assert.equal(closed.ppad,null);assert.deepEqual(physicalGeometry(f)[0].ops,ops);
 const R=closed.plan.rooms[0],top=R.pts.findIndex((p,i)=>p[1]===0&&R.pts[(i+1)%4][1]===0),right=R.pts.findIndex((p,i)=>p[0]===6000&&R.pts[(i+1)%4][0]===6000);
 assert.equal(R.t[top],120);assert.equal(R.t[right],180);
 f.run('pUndo()');assert.deepEqual(f.state().plan,before);f.run('pRedo()');assert.deepEqual(f.state().plan,closed.plan);
});

test('original-start closure mismatch applies the correction to the logical last wall and keeps valid edge indices',()=>{
 const r=seed([[0,0],[6000,0],[6000,4000],[200,4000]]),f=fixture(r);f.start();f.key('close');
 assert.match(f.bar.textContent,/差 200 mm/);assert.equal(f.state().pU.length,0);
 f.run('pgapSquare()');const R=f.state().plan.rooms[0];assert.equal(R.closed,true);
 assert.equal(f.state().pU.length,1);assert.equal(f.state().ppad,null);
 const lengths=JSON.parse(f.run('JSON.stringify(plan.rooms[0].pts.map((_,i)=>wGeo(plan.rooms[0],i).L))'));
 assert.deepEqual(lengths.slice().sort((a,b)=>a-b),[4000,4000,5800,5800]);
 for(const op of R.ops){const a=R.pts[op.e],b=R.pts[(op.e+1)%R.pts.length];assert.equal(a[1],0);assert.equal(b[1],0);}
});


test('continuing at an offscreen original start brings that pen and adjacent segment above the keypad',()=>{
 const f=fixture(seed(turn));f.run('pview = {s:0.05,ox:-250,oy:100}');f.start();
 const view=JSON.parse(f.run('JSON.stringify(pview)'));
 const vis=JSON.parse(f.run('JSON.stringify(pvis())'));
 for(const p of turn.slice(0,2)){
  const x=view.ox+p[0]*view.s,y=view.oy+p[1]*view.s;
  assert(x>=vis.x0+40&&x<=vis.x1-40,'chosen end is horizontally visible');
  assert(y>=vis.y0+40&&y<=vis.y1-40,'chosen end stays above the keypad');
 }
});
