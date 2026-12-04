'use strict';
// Exercise the shipped pointer dispatcher against an RC target while a task
// owns the canvas. A reference surface must not steal a measurement or crop.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const ui = scripts.find(m => m[2].includes('/* Two-dimensional measurement picks.'))[2];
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
    const flushGeometryEdit=()=>true,localPoint=e=>({x:e.clientX??12,y:e.clientY??80}),shortcutController={spaceFor:()=>false};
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

function selectionAfterPlacement(pointerType = 'mouse', useLocators = false) {
  const state = fixture({ selected: ['placed'] });
  state.pointerType = pointerType;
  state.window = state;
  state.TextEncoder = TextEncoder;
  const coreIndex = scripts.findIndex(m => m[1].includes('id="gouzuo-command-core"'));
  assert(coreIndex >= 2);
  for (const script of scripts.slice(2, coreIndex + 1)) vm.runInContext(script[2], state);

  const pointerHandlers = ['Move', 'Up'].map(suffix => {
    const name = 'handleCanvasPointer' + suffix;
    const method = ui.match(new RegExp('^  (?:async )?function ' + name + '\\(e\\) \\{[\\s\\S]*?^  \\}', 'm'));
    const bind = ui.match(new RegExp('svg\\.addEventListener\\("pointer' + suffix.toLowerCase() + '", ' + name + '\\);'));
    assert(method && bind, 'the shipped ' + name + ' is bound');
    return method[0] + '\n' + bind[0];
  });
  const dragInput = ui.match(/^  function sameDragInput\([\s\S]*?^  \}/m);
  assert(dragInput, 'the shipped final-coordinate comparison is available');
  const boxCase = ui.match(/case 'selection\.box':[\s\S]*?break;\}/);
  assert(boxCase, 'the selection-box command is available');
  vm.runInContext(`
    const C=WoodCore, M=GouzuoCameraMath, R=WoodRender;
    let doc=C.makeDocument('free',{projectId:'placed-gestures'});
    for(const [id,x,y] of [['placed',160,40],['other',50,60]]) {
      doc=C.createMaterial(doc,{id,name:id,kind:'wood',x,y,w:10,h:10,anchorY:'free',bottom:0,top:0});
    }
    sectionView.camera={x:0,y:200,scale:2};
    const initialRevision=GouzuoCommand.documentHash(doc);
    const primary=()=>C.getObject(doc,sectionEdit.selected[0]), moveFinishPathGesture=()=>false;
    const updateMaterialPointer=()=>{}, markManualViewChange=()=>{}, canvasCursor=()=>{}, status=()=>{};
    const showError=message=>{throw Error(message);};
    const select=ids=>{sectionEdit.selected=ids;}, doSelect=select;
    function scopedGuiControl(op,a){switch(op){${boxCase[0]} default:throw Error('Unexpected command '+op);}}
    sectionInput.release=(_,id)=>sectionInput.pointers.delete(id);
    const target={closest:()=>null};
    function pointer(type,x,y,shiftKey=false){
      return handlers[type]({type,clientX:x,clientY:y,button:0,pointerId:1,pointerType,shiftKey,target,preventDefault(){}});
    }
    ${dragInput[0]}
    ${pointerHandlers.join('\n')}
  `, state);
  if (useLocators) {
    const start = ui.indexOf('  canvasPane.addEventListener("pointerdown", event => {');
    const end = ui.indexOf('\n  });', start) + '\n  });'.length;
    assert(start >= 0 && end > start);
    const pinch = ui.match(/^  function startPinch\(\) \{[\s\S]*?^  \}/m);
    assert(pinch);
    vm.runInContext(`
      const canvasPane = {addEventListener:(type,fn)=>{canvasPane[type]=fn;}};
      let activations=0, guarded=0, hitButton=true;
      const badge={isConnected:true, closest:s=>s==='[data-section-locator]'?badge:null, click(){activations++;}};
      const document={elementFromPoint:()=>hitButton?badge:null};
      const sectionLocatorsAvailable=()=>true,hasPendingDocumentEdit=()=>false,guardPlacementRelease=()=>{guarded++;};
      const endPaletteForPinch=()=>{},clearSnapState=()=>{},constrainView=()=>{};
      sectionInput.pair=()=>({center:{x:45,y:45},distance:35});
      sectionInput.cancel=()=>{sectionInput.pointers.clear();sectionInput.current=null;};
      function pressBadge(button=0,id=1){
        canvasPane.pointerdown({button,pointerType,pointerId:id,target:badge,clientX:80,clientY:45,preventDefault(){}});
      }
      ${pinch[0]}
      ${ui.slice(start,end)}
    `,state);
  }
  return source => vm.runInContext('(async()=>{' + source + '})()', state);
}

for (const type of ['touch','mouse']) {
  test(type+' on a locator can pan or tap, without moving geometry or clearing selection', async () => {
    await selectionAfterPlacement(type,true)(`
      pressBadge(); await pointer('pointerup',81,45);
      assert.equal(activations,1);assert.equal(guarded,1);
      pressBadge(); await pointer('pointerup',132,86);
      assert.equal(activations,1);assert.equal(guarded,2);
      assert.deepEqual(sectionView.camera,{x:52,y:241,scale:2});
      pressBadge(); hitButton=false; await pointer('pointerup',80,45);
      assert.equal(activations,1,'releasing outside the original button cancels');
      hitButton=true; pressBadge(1); await pointer('pointerup',80,45);
      assert.equal(activations,1,'middle button only navigates');
      assert.deepEqual([...sectionEdit.selected],['placed']);
      assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
    `);
  });
}
test('a second finger over the locator transfers to the same pinch gesture as the canvas',async()=>{
  await selectionAfterPlacement('touch',true)(`
    pressBadge();pressBadge(0,2);assert.equal(sectionInput.current.type,'pinch');
    await pointer('pointerup',80,45);assert.equal(activations,0);
    assert.equal(sectionInput.pointers.size,0);assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
  `);
});

for (const pointerType of ['mouse', 'touch']) {
  test(pointerType + ' drag on blank canvas after placement pans and retains selection', async () => {
    await selectionAfterPlacement(pointerType)(`
      pointer('pointerdown',80,45); pointer('pointermove',130,95); await pointer('pointerup',130,95);
      assert.deepEqual(sectionView.camera,{x:50,y:250,scale:2});
      assert.deepEqual([...sectionEdit.selected],['placed']);
      assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
    `);
  });

  test(pointerType + ' pan uses the release coordinates when no move event was delivered', async () => {
    await selectionAfterPlacement(pointerType)(`
      pointer('pointerdown',80,45); await pointer('pointerup',130,95);
      assert.deepEqual(sectionView.camera,{x:50,y:250,scale:2});
      assert.deepEqual([...sectionEdit.selected],['placed']);
      assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
    `);
  });

  test(pointerType + ' tap on blank canvas after placement clears selection and keeps the view', async () => {
    await selectionAfterPlacement(pointerType)(`
      pointer('pointerdown',80,45); pointer('pointermove',81,46); await pointer('pointerup',81,46);
      assert.deepEqual(sectionView.camera,{x:0,y:200,scale:2});
      assert.deepEqual([...sectionEdit.selected],[]);
      assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
    `);
  });
}

test('Shift-drag on blank canvas adds materials inside the rectangle to the existing selection', async () => {
  await selectionAfterPlacement()(`
    pointer('pointerdown',80,45,true); pointer('pointermove',130,95,true); await pointer('pointerup',130,95,true);
    assert.deepEqual(sectionView.camera,{x:0,y:200,scale:2});
    assert.deepEqual([...sectionEdit.selected],['placed','other']);
    assert.equal(GouzuoCommand.documentHash(doc),initialRevision);
  `);
});

test('measurement and note placement suppress unrelated material handles without clearing selection', () => {
  const call = ui.slice(ui.indexOf('const sectionExtras = renderSectionLayers({'));
  const selection = call.match(/^\s*selected: (.*),$/m)?.[1];
  assert(selection, 'the actual renderer selection expression is available');
  for (const {repeatPreview=false, ...changes} of [{mode:'measure'}, {mode:'pan'}, {pendingNoteText:'註記'}, {materialSampling:true}, {repeatPreview:true}]) {
    const state = fixture({selected:['board'], ...changes});
    state.repeatPreview = repeatPreview;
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
