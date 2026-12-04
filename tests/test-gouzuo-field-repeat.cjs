'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname,'../public/apps/gouzuo/index.html'),'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const last = scripts.findIndex(s => /id="gouzuo-command-core"/.test(s[1]));
const app = scripts.find(s => s[2].includes('/* Two-dimensional measurement picks.'))[2];
function shipped(name) {
  const start = app.indexOf('  function '+name+'(');
  assert.notEqual(start,-1,'missing '+name);
  for(let end=app.indexOf('\n',start); end>=0; end=app.indexOf('\n',end+1)) {
    const source=app.slice(start,end);
    try {new vm.Script('('+source+')');return source;} catch {}
  }
  assert.fail('incomplete '+name);
}
function fixture() {
  const context = {assert,crypto:crypto.webcrypto,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,btoa};
  context.window=context;vm.createContext(context);
  for(const s of scripts.slice(2,last+1)) vm.runInContext(s[2],context);
  const run=source=>vm.runInContext(source,context);
  for(const name of ['fieldFitCount','fieldRepeatPlan','fieldRepeatTrial','fieldRepeatCamera','renderFieldRepeatGhosts','applyFieldRepeat','closeFieldRepeat']) run(shipped(name));
  run(`
    const C=WoodCore,M=GouzuoCameraMath,R=WoodRender;
    let doc=C.makeDocument('wall-ceiling',{projectId:'repeat-test'});
    const wall=doc.objects.find(o=>o.environmentType==='left-wall');
    doc=C.createMaterial(doc,{id:'s',name:'立放角材',kind:'wood',x:0,y:0,w:27,h:33,anchorY:'free',bottom:0,top:0,follow:{targetId:wall.id,side:'right',gap:0,offset:0}});
    const base=doc, source=C.getObject(base,'s'),prefs={},history=[];
    const allocateGuiEntityIds=(prefix,count)=>Array.from({length:count},(_,i)=>prefix+(i+1));
    const sectionEdit={selected:['s']}, sectionView={camera:{x:32,y:234,scale:3},size:{width:390,height:560}};
    const before={...sectionView.camera}, svg={getBoundingClientRect:()=>({left:0,right:390,top:60,bottom:620,width:390,height:560})};
    const sheet={close(){},getBoundingClientRect:()=>({left:0,right:390,top:416,bottom:664,width:390,height:248})};
    const $=()=>sheet,showNumber=String,status=()=>{},draw=()=>{},persistPrefs=()=>{},select=ids=>sectionEdit.selected=ids;
    function runGuiCommandsSync(commands){
      let next=doc;
      for(const {op,args} of commands) {
        const {id,...follow}=args;
        next=op==='material.array'?C.arrayObject(next,id,args.axis,args.count,args.spacing,args.newIds):C.updateMaterialFollow(next,id,follow);
      }
      history.push(doc);doc=next;
    }
    let fieldRepeat;
    function start(direction='up',spacing=400) {
      const s=fieldRepeat={source,document:doc,direction,spacing,camera:{...sectionView.camera},size:{...sectionView.size}};
      s.plan=fieldRepeatPlan(source,doc.room,direction,spacing);
      s.one=fieldRepeatTrial(s,2);s.all=fieldRepeatTrial(s,s.plan.count);
      return s;
    }
  `);return run;
}
test('400 mm upward previews six copies, 367 mm left, then commits in one undo step',()=>{
  fixture()(`
    start();assert.equal(fieldRepeat.plan.count,7);assert.equal(fieldRepeat.plan.remainder,367);assert.equal(fieldRepeat.all.error,undefined);
    sectionView.camera=fieldRepeatCamera();let drawing='';renderFieldRepeatGhosts({insertAdjacentHTML:(_,s)=>drawing+=s});
    assert.equal((drawing.match(/data-field-repeat-copy=/g)||[]).length,6);assert.match(drawing,/頂端剩 367/);
    for(const y of [0,2800]){const p=R.worldToScreen({x:0,y},sectionView.camera);assert.ok(p.y>=0 && p.y<=416-60);}
    assert.equal(doc,base);applyFieldRepeat(true);
    assert.equal(doc.objects.filter(o=>!C.isEnvironment(o)).length,7);assert.equal(history.length,1);
    assert.equal(C.getObject(doc,'m6').y,2400);assert.equal(C.getObject(doc,'m6').follow.offset,2400);
    assert.equal(prefs.fieldRepeatSpacing,400);doc=history.pop();assert.equal(doc,base);
  `);
});
test('one right copy, a touching outer layer and cancellation use distinct geometry',()=>{
  const run=fixture();run(`
    start('right',360);sectionView.camera=fieldRepeatCamera();closeFieldRepeat();
    assert.equal(doc,base);assert.equal(history.length,0);assert.deepEqual(sectionView.camera,before);
    start('right',360);applyFieldRepeat(false);assert.equal(C.getObject(doc,'m1').x,360);
    doc=history.pop();sectionEdit.selected=['s'];start('outside');applyFieldRepeat(false);
    const layer=C.getObject(doc,'m1');assert.equal(layer.x,27);assert.equal(layer.y,0);
    assert.equal(layer.follow.targetId,'s');assert.equal(layer.follow.gap,0);
    assert.equal(history.length,1);
  `);
});
test('collision and excessive copy counts never publish a partial array',()=>{
  fixture()(`
    doc=C.createMaterial(doc,{id:'block',name:'既有角材',kind:'wood',x:0,y:800,w:27,h:33,anchorY:'free',bottom:0,top:0});
    const blocked=doc;start();assert.ok(fieldRepeat.all.error);assert.equal(fieldRepeat.one.error,undefined);
    applyFieldRepeat(true);assert.equal(doc,blocked);assert.equal(history.length,0);
    start('up',1);assert.ok(fieldRepeat.all.error);assert.ok(fieldRepeat.one.error);
    closeFieldRepeat();assert.equal(history.length,0);
  `);
});
test('touch release activates a toolbar button once after pan, and skips drags and multitouch',()=>{
  const events={}, globalEvents={};
  let clicks=0,over=true;
  const button={closest:()=>button,contains:el=>el===button,click:()=>clicks++};
  const document={addEventListener:(type,fn)=>globalEvents[type]=fn,elementFromPoint:()=>over?button:null};
  const bar={addEventListener:(type,fn)=>events[type]=fn};
  vm.runInNewContext(shipped('bindSelectionToolbarTaps')+';bindSelectionToolbarTaps(bar);',{document,bar});
  function touch(type,x=30,y=40) {
    const point={identifier:3,clientX:x,clientY:y};
    const e={target:button,touches:type==='touchend'?[]:[point],changedTouches:[point],cancelable:true,preventDefault(){this.prevented=true;}};
    events[type](e);return e;
  }
  touch('touchstart');assert.ok(touch('touchend').prevented);assert.equal(clicks,1);
  touch('touchstart');touch('touchmove',70);touch('touchend');assert.equal(clicks,1);
  touch('touchstart');globalEvents.touchstart({touches:[{},{}]});touch('touchend');assert.equal(clicks,1);
  touch('touchstart');over=false;touch('touchend');assert.equal(clicks,1);
  touch('touchstart');touch('touchcancel');over=true;touch('touchend');assert.equal(clicks,1);
});
