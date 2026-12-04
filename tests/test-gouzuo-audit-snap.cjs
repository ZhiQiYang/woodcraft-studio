'use strict';
// Exercise the shipped camera and placement functions. DOM seams only stand in
// for controls and rendering; coordinates and fit/reframe calculations are native.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname,'../public/apps/gouzuo/index.html'),'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const commandIndex = scripts.findIndex(match=>/id="gouzuo-command-core"/.test(match[1]));
const native = scripts.slice(2,commandIndex+1).map(match=>new vm.Script(match[2]));
const ui = scripts.find(match=>match[2].includes('/* Two-dimensional measurement picks.'))[2];
const controllerStart=ui.indexOf('/* SectionEditorController');
const controller=new vm.Script(ui.slice(controllerStart,ui.indexOf('\n',ui.indexOf('})(typeof window',controllerStart))));
function shippedFunction(name) {
  const found = new RegExp('^  (?:async )?function '+name+'\\(','m').exec(ui);
  assert(found,'shipped function exists: '+name);
  let end=ui.indexOf('\n',found.index);
  while(end>=0) {
    const candidate=ui.slice(found.index,end);
    try { new vm.Script('('+candidate+')'); return candidate; }
    catch { end=ui.indexOf('\n',end+1); }
  }
  throw Error('Cannot extract '+name);
}
function run(state,code) { return vm.runInContext(code,state); }
function install(state,names) { run(state,names.map(shippedFunction).join('\n')); }
function installListener(state,marker,after=0) {
  const start=ui.indexOf(marker,after);
  assert(start>=0,'missing event registration: '+marker);
  for(let end=ui.indexOf(');',start);end>=0;end=ui.indexOf(');',end+2)){
    const source=ui.slice(start,end+2);
    let registration;
    try { registration=new vm.Script(source); } catch { continue; }
    registration.runInContext(state);return;
  }
  throw Error('incomplete event registration: '+marker);
}
function fixture() {
  const state={console,assert,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,btoa,crypto:crypto.webcrypto};
  state.window=state;vm.createContext(state);
  for(const script of native)script.runInContext(state);
  controller.runInContext(state);
  run(state,`
    const C=WoodCore,R=WoodRender,V=WoodView,M=GouzuoCameraMath;
    let doc=C.makeDocument('free',{projectId:'audit-snap'});
    const sectionView={camera:{x:0,y:390,scale:1},size:{width:390,height:390},fitScale:.01,navigationMode:'detail',scope:'custom',referenceId:null,customView:null};
    const sectionEditor=new GouzuoSectionEditor.SectionEditorController(),sectionEdit=sectionEditor.state;
    const generationActive=false,elevationActive=false;
    let target={id:'wall',name:'左 RC 牆',x:-180,y:0,w:180,h:2800},lastStatus='';
    const nodes=new Map();
    function element(){const classes=new Set();return {textContent:'',value:'',title:'',elements:{},classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name);},contains:name=>classes.has(name)},setAttribute(name,value){this[name]=String(value);},getAttribute(name){return this[name];}};}
    function $(selector){if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);}
    const showNumber=String,status=message=>{lastStatus=message;};
    function placementTarget(){return target;}function placementTargetLabel(object){return object.name;}
    function refreshMaterialPlacement(){}function clearSnapState(){}
    const syncMaterialPlacementControls=()=>{},syncMobilePlacementBar=()=>{},syncViewControls=()=>{},canvasCursor=()=>{},draw=()=>{};
    const validateViewChange=()=>true,cancelRegionZoom=()=>{},cancelGesture=()=>{};
    const cameraNavigationOptions=()=>({navigation:sectionView.navigationMode,environmentDisplay:'boundary',editorTop:8});
    const visibleCanvasRegions=()=>[{left:0,right:sectionView.size.width,top:8,bottom:sectionView.size.height}];
    const constructionReferences=()=>[],floatingPanelRect=()=>null;
    function addMaterial(id,x,y,w,h,extras={}){doc=C.createMaterial(doc,{id,name:id,kind:'wood',x,y,w,h,anchorY:'free',bottom:0,top:0,...extras});return C.getObject(doc,id);}
  `);
  return state;
}
const cameraFunctions=['rememberMaterialFocusPoint','mobileMaterialFocusAnchor','mobileMaterialCloseCamera','focusMobileSelectionClose',
  'focusMobilePlacementCandidate','rememberConstructionView','clearPlacementCameraPointer','constrainView','rememberCustomCamera',
  'detailSafeRegions','hasCustomView','detailBoundsCamera','alignDetailToVisibleReferences','reframeViewAfterLayout'];
function nativePlacementFixture(){
  const state=fixture();install(state,[...cameraFunctions,'refreshMaterialPlacement','placementTarget','placementTargetLabel',
    'activePlacementFields','placementFieldsValid','snapPosition','snapDescription','reconcileSnapState','clearSnapState',
    'translateMaterialRoots','constrainPlacementCandidate','placementContactLabel','constrainMaterialDrag','boundaryLimitedSegment',
    'updateQuickPlacementGapFromPointer','placementCenterFromPointer','updateMaterialPointer']);
  run(state,`
    const rcSectionZ=0,presets=[],sectionInput={current:null},panelBody={querySelector:()=>null};
    const sides={left:'左側',right:'右側',top:'上側',bottom:'下側'};
    function placementPoint(event){const point={x:event.clientX,y:event.clientY};return {point,inside:point.x>=0&&point.x<=sectionView.size.width&&point.y>=0&&point.y<=sectionView.size.height};}
    function pendingBoard({x=100,y=200,w=6,h=1830,...patch}={}){
      const draft={name:'待放薄板',kind:'board',w,h,anchorY:'free',bottom:0,top:0,targetId:'',side:'right',gap:0,keepFollow:true,zStart:0,zLength:915,...patch};
      sectionEdit.placement={draft,index:-1,identityLocked:true,previewId:'pending',fieldValues:{},fieldErrors:{},visible:true,
        point:R.worldToScreen({x:x+w/2,y:y+h/2},sectionView.camera),client:null,touch:true,inheritAlong:false};
      refreshMaterialPlacement();assert.equal(sectionEdit.placement.valid,true,sectionEdit.placement.error);return sectionEdit.placement;
    }
    function touchWorld(world,type='pointerdown',pointerId=1){const point=R.worldToScreen(world,sectionView.camera);updateMaterialPointer({type,pointerId,pointerType:'touch',clientX:point.x,clientY:point.y,altKey:false});}
  `);return state;
}

test('an explicit reference gap survives later touch repositioning',()=>{
  const state=fixture();
  install(state,['setMobilePlacementGap','updateQuickPlacementGapFromPointer','resetMobilePlacementPositionCache']);
  run(state,`
    sectionEdit.placement={draft:{w:27,h:33,gap:0,side:'right'},fieldValues:{},fieldErrors:{},pointerAdjustsGap:true,client:{},point:{x:100,y:100},visible:true};
    const before=JSON.stringify(doc);
    assert.equal(setMobilePlacementGap('3'),true);
    assert.equal(sectionEdit.placement.pointerAdjustsGap,false);
    for(const point of [{x:100,y:100},{x:220,y:250},{x:10,y:360}]) {
      sectionEdit.placement.point=point;updateQuickPlacementGapFromPointer();
      assert.equal(sectionEdit.placement.draft.gap,3);
      assert.equal(sectionEdit.placement.fieldValues.gap,'3');
    }
    assert.equal(JSON.stringify(doc),before,'view/preview settings do not commit geometry');
  `);
});

test('an invalid gap cannot silently change the distance or drag policy',()=>{
  const state=fixture();install(state,['setMobilePlacementGap','resetMobilePlacementPositionCache']);
  run(state,`
    sectionEdit.placement={draft:{w:27,h:33,gap:5,side:'right'},fieldValues:{gap:'5'},fieldErrors:{},pointerAdjustsGap:true,valid:true};
    assert.equal(setMobilePlacementGap('-2'),false);
    assert.equal(sectionEdit.placement.draft.gap,5);
    assert.equal(sectionEdit.placement.pointerAdjustsGap,true);
    assert.equal(sectionEdit.placement.valid,false);
    assert.match(sectionEdit.placement.fieldErrors.gap,/不能小於/);
  `);
});

test('the full positioning form preserves an edited gap without locking an unchanged flush',()=>{
  const state=fixture();install(state,['updateQuickPlacementGapFromPointer']);
  run(state,`
    const editor=new GouzuoSectionEditor.SectionEditorController();
    const p={draft:{w:27,h:33,gap:0,targetId:'wall',side:'right',anchorY:'free'},fieldValues:{gap:'0'},fieldErrors:{},pointerAdjustsGap:true};
    editor.state.placement=p;sectionEdit.placement=p;
    editor.editPlacementField(doc,{name:'gap',value:'0'},{right:'右側'},String);
    assert.equal(p.pointerAdjustsGap,true,'automatic unchanged flush does not add a constraint');
    editor.editPlacementField(doc,{name:'gap',value:'3.25'},{right:'右側'},String);
    assert.equal(p.pointerAdjustsGap,false,'an edited exact gap owns that axis');
    for(const point of [{x:100,y:100},{x:220,y:250}]) {p.point=point;updateQuickPlacementGapFromPointer();assert.equal(p.draft.gap,3.25);}
    p.pointerAdjustsGap=true;
    assert.throws(()=>editor.editPlacementField(doc,{name:'gap',value:'invalid'},{right:'右側'},String));
    assert.equal(p.draft.gap,3.25);assert.equal(p.pointerAdjustsGap,true,'a rejected field cannot change the drag policy');
  `);
});

test('near view follows the touched part after material translation, without editing geometry',()=>{
  const state=fixture();install(state,cameraFunctions);
  run(state,`
    let board=addMaterial('long-board',100,0,6,1830);
    const touched={x:103,y:1700};
    rememberMaterialFocusPoint(board,R.worldToScreen(touched,sectionView.camera));
    const before=JSON.stringify(doc);
    assert.deepEqual(mobileMaterialFocusAnchor(board),touched);
    assert.equal(focusMobileSelectionClose([board.id]),true);
    const visible=R.worldToScreen(touched,sectionView.camera);
    assert(visible.x>=0&&visible.x<=sectionView.size.width);
    assert(visible.y>=0&&visible.y<=sectionView.size.height,'far end of a floor-length board stays in view');
    assert(board.w*sectionView.camera.scale>=64,'thin dimension is readable');
    assert.equal(JSON.stringify(doc),before);
    const moved={...board,x:300,y:200};
    assert.deepEqual(mobileMaterialFocusAnchor(moved),{x:303,y:1900});
  `);
});

test('near view prefers a real material contact when no point was selected',()=>{
  const state=fixture();install(state,cameraFunctions);
  run(state,`
    const board=addMaterial('board',100,100,600,6);
    addMaterial('support',100,67,27,33);
    sectionEdit.lastMaterialFocusPoint={projectId:'another-project',id:board.id,x:1,y:1};
    const anchor=mobileMaterialFocusAnchor(board);
    assert.equal(anchor.y,100);
    assert(anchor.x>=100&&anchor.x<=127,'chosen point is on the physical support contact');
    const distant={...board,id:'free-board',x:2000,y:2000};
    const fallback=mobileMaterialFocusAnchor(distant);
    assert(fallback.x>=2000&&fallback.x<=2600&&fallback.y>=2000&&fallback.y<=2006);
  `);
});

test('near view replaces old custom bounds before a panel or orientation resize',()=>{
  const state=fixture();install(state,cameraFunctions);
  run(state,`
    const board=addMaterial('board',100,100,6,1830),point={x:103,y:1500};
    sectionView.customView={projectId:doc.projectId,navigation:'detail',bounds:{left:2000,right:2400,bottom:0,top:400}};
    rememberMaterialFocusPoint(board,R.worldToScreen(point,sectionView.camera));
    focusMobileSelectionClose([board.id]);
    assert(sectionView.customView.bounds.left<point.x&&sectionView.customView.bounds.right>point.x);
    const old={...sectionView.size};sectionView.size={width:680,height:260};
    reframeViewAfterLayout(old);
    const screen=R.worldToScreen(point,sectionView.camera);
    assert(screen.x>=0&&screen.x<=680&&screen.y>=0&&screen.y<=260,'the chosen point survives layout reflow');
  `);
});

test('preview close-up exposes a thin board and preserves its world-space placement',()=>{
  const state=fixture();install(state,cameraFunctions);
  run(state,`
    const material={id:'preview',name:'board',role:'material',kind:'board',x:100,y:200,w:6,h:1830,anchorY:'free'};
    sectionEdit.placement={material,draft:{...material},visible:true,point:R.worldToScreen({x:103,y:1115},sectionView.camera),client:null};
    const before=JSON.stringify(material);
    sectionView.customView={projectId:doc.projectId,navigation:'detail',bounds:{left:2000,right:2400,bottom:0,top:400}};
    focusMobilePlacementCandidate();
    assert(material.w*sectionView.camera.scale>=64);
    assert.equal(JSON.stringify(material),before);
    assert.deepEqual(R.screenToWorld(sectionEdit.placement.point,sectionView.camera),{x:103,y:1115});
    assert(sectionView.customView.bounds.left<106&&sectionView.customView.bounds.right>100);
  `);
});

test('native refresh preserves close-up geometry across free, anchored, followed, snapped and constrained previews',()=>{
  const scenarios=[
    {name:'free',fields:{x:100,y:200,w:6,h:1830}},
    {name:'floor',fields:{x:100,y:0,w:6,h:1830,anchorY:'floor'}},
    {name:'stretch',fields:{x:100,y:0,w:6,h:1200,anchorY:'stretch',bottom:50,top:50}},
    {name:'right-follow',support:true,fields:{x:100,y:80,w:6,h:600,targetId:'support',side:'right',gap:3.25}},
    {name:'top-follow',support:true,fields:{x:100,y:80,w:600,h:6,targetId:'support',side:'top',gap:3.25}},
    {name:'inherited-follow',support:true,inheritAlong:true,fields:{x:100,y:80,w:6,h:600,targetId:'support',side:'right'}},
    {name:'collision-corrected',support:true,fields:{x:80,y:120,w:50,h:90}},
    {name:'already-snapped',support:true,client:true,fields:{x:132,y:110,w:6,h:150}}
  ];
  for(const scenario of scenarios){
    const state=nativePlacementFixture();state.scenario=scenario;
    run(state,`
      if(scenario.support)addMaterial('support',100,100,27,33);
      const p=pendingBoard(scenario.fields);
      if(scenario.inheritAlong)p.inheritAlong=true;
      if(scenario.client)p.client={x:p.point.x,y:p.point.y};
      refreshMaterialPlacement();assert.equal(p.valid,true,p.error);
      const before=C.clone(p.material),documentBefore=JSON.stringify(doc);
      focusMobilePlacementCandidate();
      assert.equal(p.valid,true,scenario.name+': '+p.error);
      assert.deepEqual(p.material,before,scenario.name+': native refresh must preserve the actual resolved material');
      assert.equal(JSON.stringify(doc),documentBefore);
    `);
  }
});

test('focus then touch keeps the grabbed end of a long board instead of jumping its centre to the finger',()=>{
  const state=nativePlacementFixture();
  run(state,`
    const p=pendingBoard(),documentBefore=JSON.stringify(doc),before=JSON.stringify(p.material);
    focusMobilePlacementCandidate();
    touchWorld({x:103,y:210});
    assert(p.touchGrip,'touch on the visible board begins a relative grab');
    assert.equal(JSON.stringify(p.material),before,'initial contact must not shift the board by half its length');
    touchWorld({x:104,y:211},'pointermove');
    assert.equal(p.material.x,101);assert.equal(p.material.y,201);
    const moved=JSON.stringify(p.material);refreshMaterialPlacement();
    touchWorld({x:104,y:211},'pointerup');refreshMaterialPlacement();
    assert.equal(JSON.stringify(p.material),moved,'render and release must not apply the grab offset twice');
    assert.equal(JSON.stringify(doc),documentBefore,'touch preview does not commit geometry');
  `);
});

test('a close-up touch keeps an exact followed gap while moving the free axis',()=>{
  const state=nativePlacementFixture();
  run(state,`
    addMaterial('support',100,100,27,33);
    const p=pendingBoard({x:130.25,y:100,targetId:'support',side:'right',gap:3.25});p.pointerAdjustsGap=false;
    focusMobilePlacementCandidate();touchWorld({x:133.25,y:190});
    assert.equal(p.material.x,130.25);assert.equal(p.material.y,100);
    touchWorld({x:133.75,y:192},'pointermove');
    assert.equal(p.material.x,130.25);assert.equal(p.material.y,102);
    assert.equal(p.draft.gap,3.25);assert.equal(p.material.follow.gap,3.25);
    assert.equal(p.valid,true,p.error);
  `);
});

test('close-up grabbing still uses native magnetic acquisition and release',()=>{
  const state=nativePlacementFixture();
  run(state,`
    addMaterial('support',107.25,200,27,33);
    const p=pendingBoard({x:100.85,y:200});focusMobilePlacementCandidate();
    touchWorld({x:103.85,y:210});
    assert.equal(p.material.x,101.25,'the material outer edge preserves the exact fractional face');
    assert(p.guides.some(guide=>guide.targetId==='support'&&guide.axis==='x'));
    touchWorld({x:104.05,y:210},'pointermove');assert.equal(p.material.x,101.25,'small motion retains the acquired edge');
    touchWorld({x:101.85,y:210},'pointermove');assert.equal(p.material.x,99,'moving away releases the snap and resumes integer-mm positioning');
    assert.equal(p.material.y,200);assert.equal(p.valid,true,p.error);
  `);
});

test('close-up grabbing retains native contact clipping instead of passing through a neighbor',()=>{
  const state=nativePlacementFixture();
  run(state,`
    addMaterial('neighbor',110,200,27,33);
    const p=pendingBoard();focusMobilePlacementCandidate();touchWorld({x:103,y:210});
    touchWorld({x:113,y:210},'pointermove');
    assert.equal(p.material.x,104,'6 mm board stops at the neighbor left edge at 110 mm');
    assert.equal(p.material.y,200);assert.equal(p.valid,true,p.error);assert.equal(p.constrained,true);
    const candidate=C.clone(doc);candidate.objects.push(C.clone(p.material));C.resolve(candidate);C.assertSolidTransition(doc,candidate);
    const before=JSON.stringify(p.material);touchWorld({x:113,y:210},'pointerup');
    assert.equal(JSON.stringify(p.material),before,'release does not slide a second time around the contact');
  `);
});

test('cancelled close-up gestures keep the current world preview and a new empty-area touch uses ordinary placement',()=>{
  const state=nativePlacementFixture();
  run(state,`
    const p=pendingBoard();focusMobilePlacementCandidate();touchWorld({x:103,y:210});
    touchWorld({x:104,y:211},'pointermove');const before=JSON.stringify(p.material);
    sectionEditor.cancelMaterialDrop();assert.equal(p.touchGrip,null);assert.equal(p.client,null);
    refreshMaterialPlacement();assert.equal(JSON.stringify(p.material),before,'cancelling clears the physical pointer while retaining the logical centre');
    const empty={x:10,y:10},world=R.screenToWorld(empty,sectionView.camera);
    updateMaterialPointer({type:'pointerdown',pointerId:2,pointerType:'touch',clientX:empty.x,clientY:empty.y,altKey:false});
    assert.equal(p.touchGrip,null,'an empty-area touch must not inherit a previous finger offset');
    assert.equal(p.material.x,Math.round(world.x-p.material.w/2));
    assert.equal(p.material.y,Math.round(world.y-p.material.h/2));
  `);
});

test('the persistent phone snap control reflects the same state as desktop',()=>{
  const state=fixture();install(state,['syncSnapTool']);
  run(state,`
    for(const enabled of [true,false,true]) {
      sectionEdit.snapOn=enabled;syncSnapTool();
      assert.equal($('#snap').getAttribute('aria-pressed'),String(enabled));
      assert.equal($('#mobileSnap').getAttribute('aria-pressed'),String(enabled));
      assert.equal($('#mobileSnap').textContent,enabled?'吸附開':'吸附關');
      assert.match($('#mobileSnap').getAttribute('aria-label'),enabled?/開啟，點按關閉/:/關閉，點按開啟/);
    }
  `);
  assert.match(ui,/\$\("#mobileSnap"\)\.onclick = toggleSnap;/,'both controls invoke the existing snap command');
  const caption=html.slice(html.indexOf('<div class="canvas-caption" id="canvasCaption">'),html.indexOf('<div id="mobilePlacementBar"'));
  assert.match(caption,/<div class="canvas-caption-main">[\s\S]*id="viewModeOpen"[\s\S]*<\/div>\s*<button id="mobileSnap"/);
});

// Run the shipped pointer handlers and placement controller against the same
// document command runtime that supplies material.create and undo/redo.
function placementWorkflowFixture(pointerType) {
  const state = nativePlacementFixture();
  state.pointerType = pointerType;
  state.performance = performance;
  install(state, ['beginMaterialPlacement','finishMaterialPlacement','cancelMaterialDrop','placementSizeAxis',
    'initialPlacementPoint','flushMaterialPlacementForm','updateMaterialPlacementFieldInternal',
    'placementResolvedSnapDecision','materialCreateCommandArgs','projectUsedIds','allocateGuiEntityIds',
    'fieldMaterialContact','fieldPlacementResult','fieldMaterialCamera','focusPlacedFieldMaterial','commitMaterialPlacement','handleCanvasPointerUp','guardPlacementRelease']);
  run(state, `
    const CMD=GouzuoCommand, store=CMD.createDocumentRuntime({document:doc}), prefs={};
    const placementNumericFields=GouzuoSectionEditor.placementNumericFields;
    const svg={focus(){},style:{},getBoundingClientRect:()=>({left:0,top:0}),addEventListener(type,fn){this[type]=fn;}};
    const shortcutController={spaceFor:()=>false}, rcEdit=null, regionZoom=null;
    const hitObjects=()=>[],hitEnvironment=()=>null;
    const beginMaterialResizeGesture=()=>false,beginFinishPathDrawingGesture=()=>false;
    const flushGeometryEdit=()=>true,flushPlacementSizeInput=()=>true,layout=()=>{},renderPanel=()=>{},syncModeTools=()=>{};
    function mobilePlacementViewport(){return pointerType==='touch';}
    function showError(message){throw Error(message);}
    function select(ids){sectionEdit.selected=[...ids];}
    function localPoint(event){return {x:event.clientX,y:event.clientY};}
    let commandSerial=0;
    function runGuiCommandSync(op,args) {
      const command=CMD.createCommand(op,args,{commandId:'placement-test-'+(++commandSerial)});
      const result=store.executeBatch([command]);
      assert.equal(result.ok,true,JSON.stringify(result.error));doc=store.snapshot().document;return result;
    }
    sectionInput.pointers=new Map();
    sectionInput.track=(_,event,point)=>sectionInput.pointers.set(event.pointerId,point);
    sectionInput.release=(_,id)=>sectionInput.pointers.delete(id);
    function event(type,x,y){return {type,button:0,clientX:x,clientY:y,pointerId:7,pointerType,
      target:{closest:()=>null},preventDefault(){}};}
    async function drop(x,y,releaseX=x,releaseY=y){
      svg.pointerdown(event('pointerdown',x,y));await handleCanvasPointerUp(event('pointerup',releaseX,releaseY));
    }
    function editHeight(value){return updateMaterialPlacementFieldInternal({name:'h',value,dataset:{}});}
    const materials=()=>doc.objects.filter(object=>!C.isEnvironment(object));
    const revision=()=>CMD.documentHash(doc);
    const originalRevision=revision(), originalCamera={...sectionView.camera};
    sectionEdit.snapOn=false;
    presets.push({name:'角材 27 × 33',kind:'wood',w:27,h:33});
    nodes.set('#placementForm',null);
  `);
  installListener(state,'  svg.addEventListener("pointerdown", (e) => {');
  return state;
}

test('touch board selection opens its working dimensions before placement and closes them after one piece',async()=>{
  const state=placementWorkflowFixture('touch');
  await run(state,`(async()=>{
    presets.push({name:'矽酸鈣板 6 mm',kind:'board',w:6,h:1830,extrusion:{start:0,length:915},
      material:{stock:{length:1830,width:915,thickness:6},axes:{length:'y',width:'z',thickness:'x'}}});
    assert.equal(beginMaterialPlacement(1),true);
    assert.equal(prefs.collapsed,false,'cutting dimensions open when the board is tapped');
    editHeight('1200');updateMaterialPlacementFieldInternal({name:'zLength',value:'450',dataset:{}});
    assert.equal(materials().length,0,'sizing is a draft');
    await drop(140,180);
    assert.deepEqual(C.materialDimensions(materials()[0]),{length:1200,width:450,thickness:6});
    const board=materials()[0], top=R.worldToScreen({x:board.x,y:board.y+board.h},sectionView.camera);
    assert(top.y>=0 && top.y+board.h*sectionView.camera.scale<sectionView.size.height-108,'both ends of a long board stay above the floating tools');
    assert(board.h*sectionView.camera.scale>=48);
    assert.equal(prefs.collapsed,true,'the drawing is available after a single placement');
    assert.deepEqual(sectionEdit.selected,[materials()[0].id]);
  })()`);
});

for (const pointerType of ['mouse','touch']) {
  test(pointerType+' single drop frames a finger-sized stud, keeps it selected and undoes in one step', async () => {
    const state = placementWorkflowFixture(pointerType);
    await run(state, `(async () => {
      assert.equal(beginMaterialPlacement(0),true);
      await drop(90,120,100,130);
      assert.equal(materials().length,1);
      const placed=materials()[0],center=R.screenToWorld({x:100,y:130},originalCamera);
      assert.equal(placed.x,Math.round(center.x-placed.w/2));
      assert.equal(placed.y,Math.round(center.y-placed.h/2));
      assert.deepEqual(sectionEdit.selected,[placed.id]);
      assert.equal(sectionEdit.placement,null);assert.equal(sectionEdit.mode,'select');
      assert.equal(sectionView.scope,'custom');
      assert(placed.w*sectionView.camera.scale>=48 && placed.h*sectionView.camera.scale>=48);
      const p=R.worldToScreen({x:placed.x,y:placed.y+placed.h},sectionView.camera);
      assert(p.x>0 && p.y>0 && p.x+placed.w*sectionView.camera.scale<390 && p.y+placed.h*sectionView.camera.scale<390);
      assert.equal(lastStatus,'放好了：'+placed.name+'。');
      await handleCanvasPointerUp(event('pointerup',100,130));
      assert.equal(store.snapshot().history.length,1);
      runGuiCommandSync('history.undo',{steps:1});assert.equal(revision(),originalRevision);
      runGuiCommandSync('history.redo',{steps:1});assert.equal(materials()[0].id,placed.id);
    })()`);
  });
}

test('coordinates provided explicitly stay precise across preview and confirmation', () => {
  const state=placementWorkflowFixture('touch');
  install(state,['setPlacementWorldCenter']);
  run(state,`
    assert.equal(beginMaterialPlacement(0),true);
    assert.equal(setPlacementWorldCenter(90.75,120.38),true);
    assert.equal(sectionEdit.placement.material.x,77.25);
    assert.equal(sectionEdit.placement.material.y,103.88);
    assert.equal(commitMaterialPlacement(null),true);
    assert.equal(materials()[0].x,77.25);
    assert.equal(materials()[0].y,103.88);
  `);
});

test('an unsnapped drag rounds a moving axis on release and preserves the untouched typed coordinate',async () => {
  const state=placementWorkflowFixture('mouse');
  install(state,['handleCanvasPointerMove','sameDragInput']);
  run(state,'const runGuiCommand=(op,args)=>runGuiCommandSync(op,args),moveFinishPathGesture=()=>false;');
  await run(state,`(async () => {
    runGuiCommandSync('material.create',{id:'precise',name:'角材',kind:'wood',x:124.38,y:85.25,w:27,h:33,anchorY:'free',bottom:0,top:0});
    const start={x:140,y:200};
    sectionInput.current={type:'move',id:'precise',start,before:C.clone(doc),original:C.clone(materials()[0]),moved:false,touch:false};
    sectionInput.pointers.set(7,start);
    nodes.set('#geometryForm',null);
    await handleCanvasPointerUp(event('pointerup',168.36,200));
    assert.equal(materials()[0].x,153);assert.equal(materials()[0].y,85.25);
    runGuiCommandSync('history.undo',{steps:1});assert.equal(materials()[0].x,124.38);
  })()`);
});

test('deleting ordinary selection uses one reversible command and mobile selection cannot delete a locked member', () => {
  const state=placementWorkflowFixture('touch');install(state,['deleteSelection','deleteMobileSelection']);
  run(state,`
    beginMaterialPlacement(0);commitMaterialPlacement(null);
    const item=materials()[0],ids=[item.id];const before=revision();
    assert.equal(deleteMobileSelection(),true);assert.equal(materials().length,0);
    assert.match(lastStatus,/已刪除 1 件材料/);
    runGuiCommandSync('history.undo',{steps:1});assert.equal(revision(),before);
    runGuiCommandSync('material.setLocked',{ids,locked:true});
    select(ids);const locked=revision();assert.equal(deleteSelection(),false);
    assert.equal(deleteMobileSelection(),false);assert.equal(revision(),locked);assert.equal(materials()[0].locked,true);
  `);
});

test('invalid size and an off-canvas release keep the draft editable with no history entry',async () => {
  const state=placementWorkflowFixture('touch');
  await run(state,`(async () => {
    beginMaterialPlacement(0);
    assert.equal(editHeight('-5'),false);await drop(80,90);
    assert.equal(revision(),originalRevision);assert.equal(sectionEdit.mode,'place');
    assert.equal(sectionEdit.placement.fieldValues.h,'-5');
    assert(sectionEdit.placement.fieldErrors.h);
    assert.equal(editHeight('60'),true);await drop(80,90,-20,90);
    assert.equal(revision(),originalRevision);assert.equal(store.snapshot().history.length,0);
    assert.equal(sectionEdit.placement.draft.h,60);
    await drop(80,90);assert.equal(materials().length,1);assert.equal(materials()[0].h,60);
    assert.equal(store.snapshot().history.length,1);assert.equal(sectionEdit.placement,null);
  })()`);
});

function installRepeatControl(state) {
  install(state,['togglePlacementRepeat','syncMobileMaterialShelf']);
  run(state,`
    const mobileMaterialShelf={hidden:true,addEventListener(type,handler){this[type]=handler;}};
    const seedError=null,footer=element(),document={querySelector:()=>footer};
    // The shelf is already built. Keep its real visibility and button state updates.
    const buildMobileMaterialShelf=()=>{},requestAnimationFrame=()=>{},revealActiveShelfMaterial=()=>{};
    const strip=$('#mobileMaterialStrip');
    strip.dataset={signature:JSON.stringify(presets.map(p=>[p.name,p.kind,p.w,p.h]))};strip.querySelectorAll=()=>[];
    const repeatButton=$('#placementRepeat');
    function clickRepeat(){
      syncMobileMaterialShelf();assert.equal(repeatButton.hidden,false);
      mobileMaterialShelf.click({target:{closest:selector=>selector==='#placementRepeat'?repeatButton:null}});
      syncMobileMaterialShelf();
    }
  `);
  installListener(state,'  mobileMaterialShelf.addEventListener("click", event => {');
}

function installCatalogueClicks(state) {
  install(state,['runPlacementBegin','placementBeginEntry','chooseFieldLocation','fieldWhereChoices','fieldLocationPlan','sameDragInput','handleCanvasPointerMove']);
  run(state,`
    const captured={};
    const primary=()=>sectionEditor.primary(doc),constructionObjects=materials;
    let fieldWhereCache=null,touchChooseAnother=null;
    const fit=()=>{},syncTouchStudio=()=>{},focusDrawing=()=>svg.focus(),prepareNavigationRegion=()=>{},moveFinishPathGesture=()=>false;
    window.addEventListener=(type,handler)=>{captured[type]=handler;};
    panelBody.addEventListener=(type,handler)=>{panelBody[type]=handler;};
    const runDocumentCommand=runGuiCommandSync;
    runGuiCommandSync=(op,args)=>op==='placement.begin'
      ? beginMaterialPlacement(args.presetIndex,args.fromDrag)
      : runDocumentCommand(op,args);
    const card={dataset:{preset:'0'},matches:()=>false,hasAttribute:()=>false};
    function catalogueClick(detail,pointerType='') {
      let consumed=false;
      const click={detail,pointerType,target:{closest:selector=>selector==='button'?card:null},
        preventDefault(){},stopImmediatePropagation(){consumed=true;}};
      captured.click(click);if(!consumed)panelBody.click(click);
      return consumed;
    }
  `);
  const after=ui.indexOf('  function guardPlacementRelease(');
  installListener(state,'  window.addEventListener("pointerdown",',after);
  installListener(state,'  window.addEventListener("click",',after);
  installListener(state,'  panelBody.addEventListener("click", (e) => {');
}

test('keyboard activation on a desktop catalogue card starts a single placement without a pointerdown',async () => {
  const state=placementWorkflowFixture('mouse');
  installCatalogueClicks(state);
  await run(state,`(async () => {
    assert.equal(catalogueClick(0),false);assert.equal(sectionEdit.mode,'place');
    assert.equal(revision(),originalRevision);assert.ok(sectionEdit.placement.where);
    await drop(90,110);assert.equal(materials().length,0,'only an explicit choice can place');
    chooseFieldLocation(fieldWhereChoices().findIndex(option=>option.key==='manual'));
    await drop(90,110);
    assert.equal(materials().length,1);assert.equal(sectionEdit.mode,'select');
  })()`);
});

test('a compatibility click following a touch drop cannot reactivate a catalogue card',async () => {
  const state=placementWorkflowFixture('touch');
  installCatalogueClicks(state);
  await run(state,`(async () => {
    beginMaterialPlacement(0);await drop(80,100);
    assert.equal(catalogueClick(1,'touch'),true);
    assert.equal(sectionEdit.placement,null);assert.equal(materials().length,1);
    captured.pointerdown(event('pointerdown',10,10));assert.equal(catalogueClick(1,'touch'),false);
    assert.equal(sectionEdit.mode,'place');assert.equal(materials().length,1);
  })()`);
});

test('the touch placement bar distinguishes a successful repeat drop from a rejected size',async () => {
  const state=placementWorkflowFixture('touch');
  installRepeatControl(state);
  run(state,`
    const mobilePlacementBar={dataset:{}},buildMobilePlacementBar=()=>{},mobilePlacementPresetDefinitions=()=>[];
    const palette=$('#mobilePlacementPresets');palette.dataset={signature:'[]'};palette.querySelectorAll=()=>[];
    const updateBar=${shippedFunction('syncMobilePlacementBar')};
  `);
  await run(state,`(async () => {
    beginMaterialPlacement(0);clickRepeat();await drop(90,90);updateBar();
    assert.equal(mobilePlacementBar.hidden,false);
    assert.match($('#mobilePlacementState').textContent,/另[一個]*位置|下一[件個點]/);
    assert.doesNotMatch($('#mobilePlacementState').textContent,/修正/);
    assert.equal($('#mobilePlacementDrop').disabled,true);
    assert.equal(editHeight('-3'),false);updateBar();
    assert.equal($('#mobilePlacementState').textContent,sectionEdit.placement.fieldErrors.h);
  })()`);
});

for (const pointerType of ['mouse','touch']) {
  test(pointerType+' repeat control places at distinct locations, stops on request and preserves one undo per piece',async () => {
    const state=placementWorkflowFixture(pointerType);
    installRepeatControl(state);
    await run(state,`(async () => {
      beginMaterialPlacement(0);syncMobileMaterialShelf();
      assert.equal(repeatButton.getAttribute('aria-pressed'),'false');
      clickRepeat();assert.equal(repeatButton.getAttribute('aria-pressed'),'true');
      assert.equal(revision(),originalRevision);
      await drop(65,90);
      assert.equal(materials().length,1);const firstRevision=revision(),firstId=materials()[0].id;
      assert.deepEqual(sectionView.camera,originalCamera,'repeat drops keep the current working view');
      await drop(65,90);assert.equal(revision(),firstRevision);
      assert.equal(store.snapshot().history.length,1);
      await drop(180,90);
      assert.equal(materials().length,2);assert.equal(sectionEdit.mode,'place');
      const secondRevision=revision();
      clickRepeat();assert.equal(repeatButton.getAttribute('aria-pressed'),'false');
      assert.equal(revision(),secondRevision);
      await drop(300,90);assert.equal(materials().length,3);
      assert.equal(sectionEdit.mode,'select');assert.equal(sectionEdit.placement,null);
      assert.equal(store.snapshot().history.length,3);
      runGuiCommandSync('history.undo',{steps:1});assert.equal(revision(),secondRevision);
      runGuiCommandSync('history.undo',{steps:1});assert.equal(revision(),firstRevision);
      assert.equal(materials()[0].id,firstId);
      runGuiCommandSync('history.undo',{steps:1});assert.equal(revision(),originalRevision);
    })()`);
  });
}

test('rotating a mobile placement keeps the stud legible beside the selection tools', async()=>{
  const state=placementWorkflowFixture('touch');
  await run(state,`(async()=>{
    assert.equal(beginMaterialPlacement(0),true);
    await drop(90,120,100,130);
    const placed=materials()[0], old=sectionView.size;
    sectionView.size={width:844,height:218};
    $('#gbTouchDock').getBoundingClientRect=()=>({left:294,right:550,width:256});
    $('#mobileSelectionBar').getBoundingClientRect=()=>({left:314,right:530,width:216});
    reframeViewAfterLayout(old);
    const bounds=R.worldToScreen({x:placed.x,y:placed.y+placed.h},sectionView.camera);
    const w=placed.w*sectionView.camera.scale,h=placed.h*sectionView.camera.scale;
    assert(w>=48 && h>=48);
    assert(bounds.x+w<294 || bounds.x>550,'the part is beside the central toolbar');
    assert(bounds.y>=0 && bounds.y+h<=218);
  })()`);
});
