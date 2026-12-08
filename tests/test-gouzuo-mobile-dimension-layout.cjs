'use strict';
// Run the shipped section renderer, label planner/adapter and click/edit path.
// Font measurement and SVG painting are DOM seams; placement, camera fitting,
// field selection, material geometry and undo/redo remain production code.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
const plain = value => JSON.parse(JSON.stringify(value));
const run = (c, code) => vm.runInContext(code, c);

function section(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start);
  assert(start >= 0 && end > start, 'shipped section must exist: ' + from);
  return script.slice(start, end);
}
function shippedFunction(name, optional = false) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(script);
  if (!match && optional) return '';
  assert(match, 'shipped function must exist: ' + name);
  let end = script.indexOf('\n', match.index);
  while (end >= 0) {
    const candidate = script.slice(match.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; }
    catch (_) { end = script.indexOf('\n', end + 1); }
  }
  throw new Error('cannot extract shipped function: ' + name);
}
function declarations(selectors) {
  const out = {};
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!m[1].split(',').some(s => selectors.includes(s.replace(/\/\*[\s\S]*?\*\//g, '').trim()))) continue;
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':'); if (i > 0) out[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
  }
  return out;
}
const chipCSS = declarations(['.chip', '.chip[data-f]']);
const pseudoCSS = declarations(['.chip::after', '.chip[data-f]::after']);
const smallCSS = declarations(['.chip small']);
const px = value => parseFloat(value) || 0;
const border = px(chipCSS.border);
const expansion = {
  left: -px(pseudoCSS.left) - border, right: -px(pseudoCSS.right) - border,
  top: -px(pseudoCSS.top) - border, bottom: -px(pseudoCSS.bottom) - border
};
const decode = s => s.replace(/&(?:amp|lt|gt|quot);/g, c => ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"'}[c]));

// Recorded number-font metrics at 16 px: 1,830 = 60.015625 px including
// padding/border. The DOM rounds offsetWidth; CJK small text is approximately
// 12 px per glyph. Browser acceptance separately checks the real loaded fonts.
function measuredWidth(inner, isChip) {
  const small = [...inner.matchAll(/<small>([\s\S]*?)<\/small>/g)].map(m => decode(m[1].replace(/<[^>]*>/g, ''))).join('');
  const main = decode(inner.replace(/<small>[\s\S]*?<\/small>/g, '').replace(/<[^>]*>/g, ''));
  if (!isChip) return Math.ceil(Math.max(main.length * 13, small.length * 12) + 24);
  const numeric = [...main].reduce((n, ch) => n + (ch === ',' ? 4.328125 : /[0-9]/.test(ch) ? 10.421875 : ch.charCodeAt(0) > 255 ? 16 : 5), 0);
  const smallWidth = [...small].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 12.0078125 : 6), 0);
  const padding = chipCSS.padding.trim().split(/\s+/).map(px);
  return Math.round(Math.max(px(chipCSS['min-width']), numeric + smallWidth + (small ? px(smallCSS['margin-right']) : 0) + 2 * (padding[1] ?? padding[0]) + 2 * border));
}
function makeOverlay(width, events) {
  let markup = '', nodes = [];
  const callbacks = {};
  const matches = (node, selector) => selector === '.tag' ? node.classList.contains('tag')
    : selector === '.chip[data-f]' ? node.classList.contains('chip') && node.dataset.f !== undefined
    : /^\[data-([\w-]+)(?:="([^"]*)")?\]$/.test(selector) && (() => {
      const m = /^\[data-([\w-]+)(?:="([^"]*)")?\]$/.exec(selector);
      return node.dataset[m[1]] !== undefined && (m[2] === undefined || node.dataset[m[1]] === m[2]);
    })();
  return {
    callbacks,
    get nodes() { return nodes; }, get innerHTML() { return markup; },
    set innerHTML(value) {
      markup = value; nodes = [];
      for (const m of value.matchAll(/<(button|div)\b([^>]*)>([\s\S]*?)<\/\1>/g)) {
        const attrs = Object.fromEntries([...m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(a => [a[1], decode(a[2] || '')]));
        const classes = new Set((attrs.class || '').split(/\s+/));
        const styles = Object.fromEntries((attrs.style || '').split(';').filter(Boolean).map(s => s.split(':').map(v => v.trim())));
        const dataset = Object.fromEntries(Object.entries(attrs).filter(([k]) => k.startsWith('data-')).map(([k, v]) => [k.slice(5), v]));
        const node = {
          dataset, attributes: attrs, innerHTML: m[3], textContent: decode(m[3].replace(/<[^>]*>/g, '')),
          style: new Proxy(styles, {set(target, key, val) { events.push(['write', dataset.f, key]); target[key] = val; return true; }}),
          classList: { contains: c => classes.has(c), toggle(c, force) { events.push(['write', dataset.f, 'class']); if (force) classes.add(c); else classes.delete(c); } },
          get offsetWidth() { events.push(['read', dataset.f, 'width']); return measuredWidth(m[3], classes.has('chip')); },
          get offsetHeight() { events.push(['read', dataset.f, 'height']); return classes.has('chip') ? px(chipCSS.height) : classes.has('big') ? 50 : 26; },
          get offsetLeft() { return styles.left !== undefined ? px(styles.left) : width - px(styles.right) - this.offsetWidth; },
          get offsetTop() { return px(styles.top); },
          getAttribute: k => attrs[k], hasAttribute: k => k in attrs,
          closest: selector => matches(node, selector) ? node : null
        };
        nodes.push(node);
      }
    },
    querySelector: selector => nodes.find(n => matches(n, selector)) || null,
    querySelectorAll: selector => nodes.filter(n => matches(n, selector)),
    contains: () => false,
    addEventListener: (name, fn) => { callbacks[name] = fn; }
  };
}

const materials = section('const MATS = [', '/* ---------- 狀態');
const historyAndCollision = section('const snapshot = ', '/* ---------- 畫面');
const functions = ['slState', 'secLabelLayout', 'secPlaceLabels', 'fit', 'clampView', 'tidy', 'fitAll', 'zoomTo', 'render', 'lenHandles', 'editField', 'rotate', 'sdMarker']
  .map(name => shippedFunction(name, name.startsWith('sec'))).join('\n');
const click = section("ov.addEventListener('click', e => {", 'function snapPos');
const stud = (id, x, y, w = 27, h = 33) => ({ id, k:'studV', stud:true, x, y, w, h, fixed:false });
const panel = (id, x, y, w = 1830, h = 6) => ({ id, k:'cal', stud:false, x, y, w, h, spec:'36', fixed:false });

function fixture(initial = {}) {
  const input = plain({width:390,height:660,landscape:false,RW:3600,H:2800,items:[panel(1,0,33)],...initial});
  const events = [], ov = makeOverlay(input.width, events), leaders = {innerHTML:''};
  const cvG = {innerHTML:'', querySelector:s => s === '[data-sec-leaders]' ? leaders : null};
  const c = vm.createContext({input,ov,cvG,console,events,document:{activeElement:null}});
  c.keypad = (title, init, presets, onOK, onCancel, ext) => { c.dialog = {title,init,presets,onOK,onCancel,ext}; };
  run(c, `
    const env={room:true,RW:input.RW},plan={rooms:[]}; let H=input.H,items=input.items,lines=[],nextId=20;
    let sel=items[0]?.id??null,selL=null,mode=null,undoStack=[],redoStack=[],slActiveId=null;
    let view={s:.1,ox:28,oy:500},srq=0,sN=0,g=null,lastUp=0,sdDepth=null,mtSourceId=null,mtRoomBounds=false; const page='sec';
    const W=()=>input.width,VH=()=>input.height,LS=()=>input.landscape,gutL=()=>0,gutR=()=>0;
    const sx=x=>view.ox+x*view.s,sy=y=>view.oy-y*view.s;
    const EDGE=28,FLOOR=22,OUT_X=64,OUT_T=140,OUT_B=180,CUT='#333',LC='#609';
    const NF=new Intl.NumberFormat('en-US'),fmt=n=>NF.format(Math.round(n));
    const esc=s=>String(s).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
    const ssave=()=>{},syncViews=()=>{},klistSync=()=>{},autoMenu=()=>{},hideBar=()=>{},scHeader=()=>{};
    const rcFill=()=>'',itemSvg=()=>'',handleSvg=()=>'',dim=()=>'',liftAbove=()=>null;
    const sheet={style:{display:'none'}},menuOpen=()=>false,closeMenu=()=>{},closeSheet=()=>{};
    const toast=(message,undo)=>events.push(['toast',message,undo]);
    const go=t=>{clampView(t);tidy(t);view=t;render();};
    ${materials}\n${historyAndCollision}\n${functions}\n${click}
    if(typeof secLabelLayout==='function') {
      const realLayout=secLabelLayout;
      secLabelLayout=(...args)=>{globalThis.layoutInput=args;const result=realLayout(...args);globalThis.lastLayout=result;return result;};
    }
  `);
  c.overlay=ov; c.leaders=leaders;
  if (input.view) { c.initialView=input.view; run(c,'view=initialView;render()'); }
  else run(c,'zoomTo(items[0],false)');
  return c;
}

test('material depth marker is rendered without moving or replacing existing dimension controls', () => {
  const base = panel(1, 400, 200, 915, 9), f = fixture({items:[base]});
  const controls = () => f.overlay.nodes.filter(n => n.dataset.f !== undefined).map(n => ({
    field: n.dataset.f, text: n.textContent, left: n.style.left, top: n.style.top
  }));
  const before = controls();
  assert(before.length >= 4, 'the original dimensions and positioning controls are present');
  assert.doesNotMatch(f.cvG.innerHTML, /data-depth-item/);
  run(f, 'items[0].depth={mode:"range",start:100,end:2400};render()');
  assert.match(f.cvG.innerHTML, /data-depth-item="1" pointer-events="none"/);
  assert.deepEqual(controls(), before, 'depth markers must not change the placement or meaning of dimension buttons');
  run(f, 'delete items[0].depth;render()');
  assert.doesNotMatch(f.cvG.innerHTML, /data-depth-item/);
  assert.deepEqual(controls(), before);
});

function rect(node, touch = false) {
  const vertical=node.classList.contains('v'), w=node.offsetWidth,h=node.offsetHeight,x=px(node.style.left),y=px(node.style.top);
  const hw=(vertical?h:w)/2,hh=(vertical?w:h)/2;
  return {x0:x-hw-(touch?(vertical?expansion.bottom:expansion.left):0),y0:y-hh-(touch?(vertical?expansion.left:expansion.top):0),
    x1:x+hw+(touch?(vertical?expansion.top:expansion.right):0),y1:y+hh+(touch?(vertical?expansion.right:expansion.bottom):0)};
}
const overlaps=(a,b)=>a.x0<b.x1-1e-7&&a.x1>b.x0+1e-7&&a.y0<b.y1-1e-7&&a.y1>b.y0+1e-7;
function assertInside(box,bounds,message) {
  for(const k of ['x0','y0','x1','y1']) assert(Number.isFinite(box[k]),message+' has finite '+k);
  assert(box.x0>=bounds.x0-1e-7&&box.y0>=bounds.y0-1e-7&&box.x1<=bounds.x1+1e-7&&box.y1<=bounds.y1+1e-7,message+' stays inside viewport: '+JSON.stringify(box));
}
function assertSceneLabels(c, expected) {
  const nodes=c.overlay.querySelectorAll('.chip[data-f]');
  assert.deepEqual(nodes.map(n=>n.dataset.f),expected,'dimensions precede positioning fields in stable reading/tab order');
  if(c.lastLayout) assert.deepEqual(plain(c.lastLayout.map(q=>q.f)),expected,'every rendered field must receive a placement');
  const bounds=c.layoutInput?.[1]||{x0:0,y0:0,x1:c.input.width,y1:c.input.height};
  for(let i=0;i<nodes.length;i++) {
    const visible=rect(nodes[i]),hit=rect(nodes[i],true),f=nodes[i].dataset.f;
    assertInside(hit,bounds,f+' touch box');
    assert(hit.x1-hit.x0>=44-1e-7&&hit.y1-hit.y0>=44-1e-7,f+' meets the minimum touch size');
    for(let j=0;j<i;j++) {
      assert(!overlaps(visible,rect(nodes[j])),f+' visible text overlaps '+nodes[j].dataset.f);
      assert(!overlaps(hit,rect(nodes[j],true)),f+' touch target overlaps '+nodes[j].dataset.f);
    }
    for(const handle of plain(run(c,'lenHandles(items[0])'))) {
      assert(!overlaps(hit,{x0:handle.x-28,y0:handle.y-28,x1:handle.x+28,y1:handle.y+28}),f+' touch target overlaps length handle');
    }
  }
  return nodes;
}
function plan(c,labels,bounds,obstacles=[]) {
  assert.equal(typeof c.secLabelLayout,'function','the shared measured-size label planner must exist');
  const before=JSON.stringify({labels,bounds,obstacles}),out=plain(c.secLabelLayout(labels,bounds,obstacles));
  assert.equal(JSON.stringify({labels,bounds,obstacles}),before,'layout must not mutate its inputs');
  assert.deepEqual(out.map(q=>q.f),labels.map(q=>q.f),'every field survives in the original order');
  for(let i=0;i<out.length;i++) {
    assertInside(out[i].hit,bounds,out[i].f);
    for(let j=0;j<i;j++) assert(!overlaps(out[i].hit,out[j].hit),'touch boxes must not intersect');
    for(const b of obstacles.filter(b=>!b.soft)) assert(!overlaps(out[i].hit,b),'touch boxes must avoid hard obstacles');
  }
  return out;
}

test('F06: CSS and planner agree on the true border-aware 44 px minimum touch target',()=>{
  assert.deepEqual(expansion,{left:8,right:8,top:11,bottom:11});
  const w=px(chipCSS['min-width']),h=px(chipCSS.height);
  assert(w+expansion.left+expansion.right>=44);assert(h+expansion.top+expansion.bottom>=44);
  const c=fixture(),out=plan(c,[{f:'h',x:100,y:100,w,h,vertical:false,axis:'y'}],{x0:0,y0:0,x1:200,y1:200});
  assert.equal(out[0].hit.x1-out[0].hit.x0,w+16);assert.equal(out[0].hit.y1-out[0].hit.y0,h+22);
});

test('F06: crowded measured text and touch boxes are separated at all four viewport corners',()=>{
  const c=fixture();
  for(const [width,height] of [[320,568],[390,660],[780,280]]) for(const x of [10,width-10]) for(const y of [10,height-10]) {
    const labels=[['w',60.015625,false,'x'],['h',28,true,'y'],['x',72,true,'x'],['y',62.859375,true,'y']].map(([f,w,vertical,axis])=>({f,x,y,w,h:22,vertical,axis}));
    const bounds={x0:4,y0:4,x1:width-4,y1:height-4};
    const out=plan(c,labels,bounds,[{x0:width/2-28,y0:height/2-28,x1:width/2+28,y1:height/2+28}]);
    assert.deepEqual(plain(c.secLabelLayout(labels,bounds,[{x0:width/2-28,y0:height/2-28,x1:width/2+28,y1:height/2+28}])),out,'same measured scene has deterministic placement');
  }
});

test('F06: long vertical labels can become horizontal while hard controls remain unobstructed',()=>{
  const c=fixture();
  const out=plan(c,[{f:'yt',x:100,y:40,w:150,h:22,vertical:true,axis:'y'}],{x0:0,y0:0,x1:220,y1:90});
  assert.equal(out[0].vertical,false);assert.equal(out[0].box.x1-out[0].box.x0,150);
  const soft={x0:0,y0:0,x1:220,y1:90,soft:true};
  assert.equal(plan(c,[{f:'x',x:110,y:45,w:90,h:22,vertical:false,axis:'x'}],soft,[soft]).length,1,'a material/name obstacle must not make an otherwise placeable field disappear');
});

test('F06: the original panel-length and 33 mm floor-gap labels no longer share text or touch area',()=>{
  for(const width of [320,390]) for(const length of [1830,3000]) {
    const c=fixture({width,items:[panel(1,0,33,length,6)]});
    const lengthLabel=c.overlay.querySelector('[data-f="w"]'),floorLabel=c.overlay.querySelector('[data-f="y"]');
    assert(lengthLabel&&floorLabel,'the two original fields remain available');
    assert(!overlaps(rect(lengthLabel),rect(floorLabel)),'panel length and floor-gap text must not overlap');
    assert(!overlaps(rect(lengthLabel,true),rect(floorLabel,true)),'their expanded touch areas must not overlap');
  }
});

test('F06: 1830 and 3000 mm horizontal panels retain four distinct readable/touchable labels',()=>{
  for(const [width,height,landscape] of [[320,568,false],[390,660,false],[780,280,true]]) for(const length of [1830,3000]) for(const y of [0,33,2794]) {
    const c=fixture({width,height,landscape,items:[panel(1,0,y,length,6)]});
    assertSceneLabels(c,['w','h','x',y>1400?'yt':'y']);
  }
});

test('F06: 27 by 33 studs at every room corner keep dimensions and zero-distance labels separate',()=>{
  for(const [width,height,landscape] of [[320,568,false],[390,660,false],[780,280,true]]) for(const x of [0,3573]) for(const y of [0,2767]) {
    const c=fixture({width,height,landscape,items:[stud(1,x,y)]});
    assertSceneLabels(c,['w','h',x?'xr':'x',y?'yt':'y']);
  }
});

test('F06: vertical and newly rotated panels keep text and targets clear of their length handles',()=>{
  for(const [width,height,landscape] of [[320,568,false],[390,660,false],[780,280,true]]) for(const x of [0,3594]) for(const y of [0,970]) {
    const c=fixture({width,height,landscape,items:[panel(1,x,y,6,1830)]});
    assertSceneLabels(c,['w','h',x?'xr':'x',y?'yt':'y']);
  }
  const c=fixture({items:[panel(1,500,400,915,6)]});
  run(c,'rotate(items[0]);zoomTo(items[0],false)');
  assert.deepEqual(plain(run(c,'[items[0].w,items[0].h]')),[6,915]);
  assertSceneLabels(c,['w','h','x','y']);
});

test('F06: the adapter measures before writing and displaced labels get finite SVG leaders',()=>{
  const c=fixture({items:[panel(1,0,33,3000,6)]});
  assert.equal(typeof c.secPlaceLabels,'function','the production DOM adapter must exist');
  const before=run(c,'JSON.stringify({items,view,undoStack,redoStack})');
  c.events.length=0;run(c,'render()');
  assert.equal(run(c,'JSON.stringify({items,view,undoStack,redoStack})'),before,'label placement leaves material geometry, camera and edit history unchanged');
  const lastRead=c.events.map((e,i)=>e[0]==='read'?i:-1).reduce((a,b)=>Math.max(a,b),-1);
  const firstWrite=c.events.findIndex(e=>e[0]==='write');
  assert(lastRead>=0&&firstWrite>lastRead,'all offset measurements precede the first layout write');
  assert.match(c.leaders.innerHTML,/<path\b/,'labels moved away from dimensions are connected back to them');
  assert(!/NaN|Infinity|undefined/.test(c.leaders.innerHTML));
  const nodes=assertSceneLabels(c,['w','h','x','y']);
  for(const q of c.lastLayout) assert.deepEqual(rect(nodes.find(n=>n.dataset.f===q.f),true),plain(q.hit),'planner bounds match the rendered CSS orientation');
});

test('F06: number-font loading schedules fresh section measurements even with no plan-text cache',()=>{
  let listener;const calls=[];
  const c=vm.createContext({document:{fonts:{addEventListener:(event,fn)=>{assert.equal(event,'loadingdone');listener=fn;}}},calls});
  run(c,`const page='sec',ptwC=new Map(),sask=()=>calls.push('section');${section("try { document.fonts.addEventListener('loadingdone'", '/* 沿著牆寫的字的角度')}`);
  assert.equal(typeof listener,'function');
  listener({fontfaces:[{family:'Rubik Num'}]});assert.deepEqual(calls,['section']);
  listener({fontfaces:[{family:'Barlow Semi Condensed'}]});assert.deepEqual(calls,['section','section']);
  listener({fontfaces:[{family:'Unrelated font'}]});assert.equal(calls.length,2);
});

test('F06: material dimension prefixes stay understandable after short labels change orientation',()=>{
  for(const [item,wt,ht] of [[panel(1,0,33),'長1,830','厚6'],[panel(1,0,0,6,1830),'厚6','長1,830'],[stud(1,0,0),'寬27','高33']]) {
    const c=fixture({items:[item]});
    assert.equal(c.overlay.querySelector('[data-f="w"]').textContent,wt);
    assert.equal(c.overlay.querySelector('[data-f="h"]').textContent,ht);
    if(item.h===6) assert.equal(c.overlay.querySelector('[data-f="h"]').classList.contains('v'),false,'a short thickness label remains horizontal');
  }
});

test('F07: tiny selected material keeps both positioning controls even when width/height require zooming',()=>{
  for(const [x,y,fields] of [[0,0,['x','y']],[3573,2767,['xr','yt']]]) {
    const c=fixture({items:[stud(1,x,y)],view:{s:.08,ox:40,oy:450}});
    assertSceneLabels(c,fields);
    assert(c.overlay.querySelector('[data-zoom]'),'tiny material retains a zoom control');
  }
});

test('F07: wall/floor/ceiling controls show zero explicitly and preserve their semantic axes',()=>{
  for(const [x,y,xf,yf,xt,yt] of [[0,0,'x','y','貼左牆','貼地'],[3573,0,'xr','y','貼右牆','貼地'],[0,2767,'x','yt','貼左牆','貼天花'],[3573,2767,'xr','yt','貼右牆','貼天花']]) {
    const c=fixture({items:[stud(1,x,y)]});
    for(const [f,text] of [[xf,xt],[yf,yt]]) {
      const n=c.overlay.querySelector(`[data-f="${f}"]`);assert(n,'zero-distance field '+f+' is rendered');
      assert.equal(n.textContent,text+'0');assert.match(n.getAttribute('aria-label'),new RegExp(text+' 0'));
      const q=c.lastLayout?.find(q=>q.f===f);assert(q,'the field participates in shared placement');
      assert.equal(q.axis,['x','xr'].includes(f)?'x':'y','zero-length dimensions retain their field axis');
    }
  }
});

test('F07: zero-distance label clicks open the correct keypad and each move is one reversible edit',()=>{
  for(const [x,y,field,expected] of [[0,0,'x',50],[3573,0,'xr',3523],[0,0,'y',50],[0,2767,'yt',2717]]) {
    const c=fixture({items:[stud(1,x,y)]}),before=plain(run(c,'items'));
    const target=c.overlay.querySelector(`[data-f="${field}"]`);assert(target,'zero-distance label is clickable');
    c.overlay.callbacks.click({target});
    assert(c.dialog,'real overlay click reaches editField');assert.equal(c.dialog.init,0);assert(c.dialog.presets.includes(0));
    c.dialog.onOK(50);
    const after=plain(run(c,'items'));assert.equal(after[0][field.startsWith('x')?'x':'y'],expected);
    assert.deepEqual([after[0].w,after[0].h],[27,33]);assert.equal(run(c,'undoStack.length'),1);
    run(c,'doUndo()');assert.deepEqual(plain(run(c,'items')),before);
    run(c,'doRedo()');assert.deepEqual(plain(run(c,'items')),after);
  }
});

test('F07: a real 33 mm ceiling gap remains editable when the panel touches ceiling-mounted studwork',()=>{
  const c=fixture({items:[panel(1,0,2761,1830,6),stud(2,100,2767)]});
  assert.equal(run(c,'onT(items[0])'),true,'the fixture uses the existing assembly anchor');
  const target=c.overlay.querySelector('[data-f="yt"]');assert(target,'anchoring must not hide the nonzero room distance');
  assert.equal(target.textContent,'離天花33');c.overlay.callbacks.click({target});assert.equal(c.dialog.init,33);
  c.dialog.onOK(80);assert.equal(run(c,'items[0].y'),2714);assert.deepEqual(plain(run(c,'[items[0].w,items[0].h]')),[1830,6]);
});
