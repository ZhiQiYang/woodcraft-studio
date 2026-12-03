'use strict';
// Exercise the shipped pointer dispatcher against an RC target while a task
// owns the canvas. A reference surface must not steal a measurement or crop.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const ui = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].find(m => m[1].includes('/* Two-dimensional measurement picks.'))[1];
const start = ui.indexOf('  svg.addEventListener("pointerdown", (e) => {');
const end = ui.indexOf('\n  });', start) + '\n  });'.length;
assert(start >= 0 && end > start, 'the real pointer handler is available');
const helper = ui.match(/  function canEditRcFromCanvas\(\) \{[\s\S]*?\n  \}/)?.[0] || '';

function fixture(changes = {}) {
  const state = vm.createContext({ assert, console });
  vm.runInContext(`
    const sectionEdit={mode:'select',selected:[],placement:null,referenceTool:null,referencePathTool:null,pendingNoteText:null,materialSampling:false,materialResize:null,multiSelect:false,subtool:null};
    const sectionInput={current:null,pointers:new Map(),track(_,event,point){this.pointers.set(event.pointerId,point);}};
    let generationActive=false,elevationActive=false,rcEdit=null,regionZoom=null;
    const sectionView={camera:{x:0,y:0,scale:1}},handlers={},svg={style:{},addEventListener:(name,fn)=>handlers[name]=fn};
    const flushGeometryEdit=()=>true,localPoint=()=>({x:12,y:80}),shortcutController={spaceFor:()=>false};
    const hitObjects=()=>[],hitEnvironment=()=>null,draw=()=>{},prepareNavigationRegion=()=>{};
    const beginMaterialResizeGesture=()=>false,beginFinishPathDrawingGesture=()=>false,beginFinishPathSelectionGesture=()=>false;
    const resolveMeasurePoint=point=>({world:{...point}}),rcScreenRect=()=>({}),regionRectangle=()=>({});
    function press(){const rc={dataset:{rcHost:'test-wall'}},event={button:0,pointerId:1,pointerType:'touch',target:{closest:selector=>selector==='[data-rc-host]'?rc:null},preventDefault(){}};handlers.pointerdown(event);return sectionInput.current;}
  `, state);
  vm.runInContext(helper + '\n' + ui.slice(start, end), state);
  state.changes = changes;
  vm.runInContext('Object.assign(sectionEdit, changes);', state);
  return state;
}

test('an RC surface stays a measurement reference while choosing an endpoint', () => {
  const state = fixture({mode:'measure'});
  vm.runInContext("assert.equal(press().type,'measure');assert.deepEqual(sectionEdit.measureHover.world,{x:12,y:80});", state);
});

test('a viewing rectangle can start on RC without opening the RC editor', () => {
  const state = fixture();
  vm.runInContext("regionZoom={start:null};assert.equal(press().type,'region');assert.deepEqual(regionZoom.hover,{x:12,y:80});", state);
});

test('placing a note and sampling a material retain ownership over RC taps', () => {
  for (const [changes, type] of [[{pendingNoteText:'施工註記'}, 'place-note'], [{materialSampling:true}, 'sample-material']]) {
    const state = fixture(changes);
    assert.equal(vm.runInContext('press().type', state), type);
  }
});

test('ordinary selection still opens RC editing and pan still navigates', () => {
  assert.equal(vm.runInContext('press().type', fixture()), 'edit-rc');
  assert.equal(vm.runInContext('press().type', fixture({mode:'pan'})), 'pan');
});

test('measurement and note placement suppress unrelated material handles without clearing selection', () => {
  const call = ui.slice(ui.indexOf('const sectionExtras = renderSectionLayers({'));
  const selection = call.match(/^\s*selected: (.*),$/m)?.[1];
  assert(selection, 'the actual renderer selection expression is available');
  for (const changes of [{mode:'measure'}, {mode:'pan'}, {pendingNoteText:'註記'}, {materialSampling:true}]) {
    const state = fixture({selected:['board'], ...changes});
    vm.runInContext('const inputOverview=false;', state);
    assert.equal(vm.runInContext('(' + selection + ').length', state), 0);
    assert.equal(vm.runInContext('sectionEdit.selected[0]', state), 'board');
  }
});

test('the mobile material toolbar yields to measurement, pan, notes and sampling without losing selection', () => {
  const method = ui.match(/  function syncMobileSelectionBar\(\) \{[\s\S]*?\n  \}/)?.[0];
  assert(method, 'the shipped mobile selection toolbar is available');
  for (const changes of [{}, {mode:'measure'}, {mode:'pan'}, {pendingNoteText:'註記'}, {materialSampling:true}]) {
    const state = fixture({selected:['board'], ...changes});
    vm.runInContext(`
      const mobileSelectionBar={hidden:false,dataset:{}},prefs={collapsed:true};
      const node={setAttribute(){},dataset:{}},$=()=>node;
      const document={querySelector:()=>({classList:{toggle(){}}})},window={innerWidth:390};
      const material={id:'board',name:'木心板',w:17,h:60,anchorY:'free'};
      const buildMobileSelectionBar=()=>{},mobilePlacementViewport=()=>true,mobileSelectionObjects=()=>[material],syncMobileSelectionFlow=()=>{};
      const selectedCommandReason=()=>'',showNumber=String,C={bounds:()=>({left:0,right:17,bottom:0,top:60})},R={worldToScreen:point=>point};
      sectionView.size={width:390,height:500};
    ` + method + '\nsyncMobileSelectionBar();', state);
    assert.equal(vm.runInContext('mobileSelectionBar.hidden', state), Object.keys(changes).length > 0);
    assert.equal(vm.runInContext('sectionEdit.selected[0]', state), 'board');
  }
});
