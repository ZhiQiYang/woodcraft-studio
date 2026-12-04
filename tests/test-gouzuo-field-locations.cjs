'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
const context = vm.createContext({structuredClone});
const coreScript = scripts.find(script => script.includes('root.WoodCore = api;'));
vm.runInContext(coreScript, context);
const ui = scripts.find(script => script.includes('function fieldLocationPlan('));
const start = ui.indexOf('  function fieldLocationPlan(');
const end = ui.indexOf('  let fieldWhereCache', start);
vm.runInContext('const C=WoodCore;\n' + ui.slice(start,end), context);
const {WoodCore:C, fieldLocationPlan:plan} = context;
const plain = value => JSON.parse(JSON.stringify(value));
const stud = {name:'角材',kind:'wood',w:27,h:33};
const sheet = {name:'矽酸鈣板',kind:'board',w:6,h:1830,zStart:0,zLength:915,material:{stock:{length:1830,width:915,thickness:6},axes:{length:'y',width:'z',thickness:'x'}}};
function template(type) { let serial=0;return C.makeDocument(type,{projectId:'p',allocate:()=> 'm'+(++serial)}); }
function resolved(document,draft=stud,reference=null,height=300) {
  return Object.fromEntries(plan(document,draft,reference,height,'candidate').map(option=>[option.key,option]));
}
test('guided positions agree with the real room and attach to its named RC wall',()=>{
  const room=template('wall-only'), wall=room.objects[0], options=resolved(room,stud,null,900);
  assert.deepEqual(Object.keys(options),['floor','raised','ceiling','manual']);
  for(const [key,y,anchor] of [['floor',0,'floor'],['raised',900,'floor'],['ceiling',2767,'ceiling']]) {
    const piece=options[key].materials[0];
    assert.ok(piece,options[key].reason); assert.equal(piece.x,wall.x+wall.w);
    assert.equal(piece.y,y);assert.equal(piece.anchorY,anchor);assert.equal(piece.follow.targetId,wall.id);
  }
  assert.equal(room.objects.length,1);
  const free=resolved(template('free'));
  assert.match(free.floor.reason,/沒有左 RC 牆/);assert.match(free.ceiling.reason,/沒有左 RC 牆/);assert.equal(free.manual.reason,'');
});
test('context, collision rejection, and a removed reference never silently move the work',()=>{
  let room=template('wall-only');
  const first=resolved(room).floor.materials[0];first.id='first';room=C.createMaterial(room,first);
  const next=resolved(room,stud,'first');
  assert.deepEqual(Object.keys(next),['above','beside','floor','manual']);
  assert.equal(next.floor.materials.length,0);assert.ok(next.floor.reason);
  assert.deepEqual(plain([next.above.materials[0].x,next.above.materials[0].y]),[0,33]);
  assert.deepEqual(plain([next.beside.materials[0].x,next.beside.materials[0].y]),[27,0]);
  assert.match(resolved(room,stud,'removed').above.reason,/已移除/);
});
test('when a former piece near the ceiling cannot support a new stud, the free wall corner stays reachable',()=>{
  const start=template('wall-only');
  const high=Object.assign(resolved(start).floor.materials[0],{id:'high', x:150, y:2757, anchorY:'free', follow:null});
  const top=C.createMaterial(start,high);
  const inferred=plan(top,stud,'high',300,'new',true);
  assert.deepEqual(plain(inferred.map(choice=>choice.key)),['floor','beside','above','manual']);
  assert.match(inferred[2].reason,/上方剩 10 mm，需要 33 mm/);
  assert.equal(inferred[2].materials.length,0);
  for(const [choice,x,y] of [[inferred[0],0,0],[inferred[1],177,2757]]) {
    const candidate=C.createMaterial(top,choice.materials[0]);
    assert.deepEqual(plain([C.getObject(candidate,'new').x,C.getObject(candidate,'new').y]),[x,y]);
    assert.equal(C.solidConflicts(candidate).length,0);
  }
  const selected=plan(top,stud,'high',300,'new',false);
  assert.deepEqual(plain(selected.map(choice=>choice.key)),['above','beside','floor','manual']);
  assert.match(selected[0].reason,/上方剩 10 mm/);
  const cornerOccupied=C.createMaterial(top,inferred[0].materials[0]);
  const blocked=plan(cornerOccupied,stud,'high',300,'new',true);
  assert.match(blocked.find(choice=>choice.key==='floor').reason,/重疊/);
  assert.equal(blocked.find(choice=>choice.key==='beside').reason,'');
});
test('full-height board siding respects cut sizes and stock, including the final partial sheet',()=>{
  let room=template('wall-only');const studBase=resolved(room).floor.materials[0];studBase.id='stud';room=C.createMaterial(room,studBase);
  const options=resolved(room,sheet,'stud');assert.equal(options.face.reason,'');
  assert.deepEqual(plain(options.face.materials.map(p=>[p.x,p.y,p.h,p.extrusion.length])),[[27,0,1830,915],[27,1830,970,915]]);
  const cut=resolved(room,{...sheet,h:1200,zLength:450},'stud').face;
  assert.deepEqual(plain(cut.materials.map(p=>[p.h,p.extrusion.length])),[[1200,450],[1200,450],[400,450]]);
  for(const p of cut.materials) {assert.equal(p.follow.targetId,'stud');room=C.createMaterial(room,p);}
  assert.equal(C.solidConflicts(room).length,0);
  assert.equal(resolved(room,sheet,'stud').face.materials.length,0);
});

test('a touch release retargeted from a material card to a position does not choose it',()=>{
  const handlers={}, picks=[], placement={where:{}};
  const bind=(type,listener)=>{handlers[type]=listener;};
  const state=vm.createContext({window:{addEventListener:bind},document:{addEventListener:bind},sectionEdit:{placement},chooseFieldLocation:i=>picks.push(i)});
  const start=ui.indexOf('  const whereControls='),end=ui.indexOf('  window.addEventListener("keydown"',start);
  assert(start>=0&&end>start);vm.runInContext(ui.slice(start,end),state);
  const card={closest:()=>null},option={dataset:{whereChoice:'1'},closest:()=>option};
  handlers.pointerdown({target:card});handlers.click({target:option,pointerType:'touch',detail:1});
  assert.deepEqual(picks,[]);
  handlers.pointerdown({target:option});handlers.click({target:option,pointerType:'touch',detail:1});
  handlers.click({target:option,pointerType:'',detail:0});
  assert.deepEqual(picks,[1,1]);
});

test('native click-only activation and a redrawn position button work without activating a different action or placement',()=>{
  const handlers={}, picks=[], sectionEdit={placement:{where:{}}};
  const bind=(type,fn)=>{handlers[type]=fn;};
  const state=vm.createContext({document:{addEventListener:bind},window:{addEventListener:bind},sectionEdit,chooseFieldLocation:i=>picks.push(i)});
  const start=ui.indexOf('  const whereControls='),end=ui.indexOf('  window.addEventListener("keydown"',start);
  vm.runInContext(ui.slice(start,end),state);
  function option(index) { const b={dataset:{whereChoice:String(index)},closest:()=>b};return b; }
  const down=target=>handlers.pointerdown({target});
  const click=target=>handlers.click({target,detail:1});
  click(option(0));
  down(option(1));click(option(1)); // Equivalent native button after a panel update.
  down(option(1));click(option(2));
  down(option(0));sectionEdit.placement={where:{}};click(option(0));
  down(option(2));click({...option(2),closest(){return this;},disabled:true});
  const elsewhere={closest:()=>null};
  down(elsewhere);click(elsewhere);click(option(3));
  assert.deepEqual(picks,[0,1,3]);
});
