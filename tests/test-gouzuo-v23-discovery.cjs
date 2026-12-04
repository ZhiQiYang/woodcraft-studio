'use strict';
// Exercise the shipped native modules and selected shipped UI functions.
// DOM seams below only supply fields, selection state and rendering callbacks;
// all geometry, collision, measurement and draft mutations use the application.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const test = require('node:test');

const sourcePath = path.resolve(process.env.GOUZUO_TEST_HTML || process.argv[2] || path.join(__dirname, '../public/apps/gouzuo/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const commandIndex = scripts.findIndex(match => /id="gouzuo-command-core"/.test(match[1]));
assert(commandIndex > 2, 'native command module must be present');
const nativeScripts = scripts.slice(2, commandIndex + 1).map((match, index) => new vm.Script(match[2], { filename: 'shipped-native-' + index }));
const uiSource = scripts.find(match => match[2].includes('/* Two-dimensional measurement picks.'))[2];
const nativeInteraction = new vm.Script(uiSource.slice(uiSource.indexOf('/* Two-dimensional measurement picks.'), uiSource.indexOf('/* SectionEditorController')));

function context() {
  const state = { console, assert, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Blob, btoa, crypto: crypto.webcrypto };
  state.window = state;
  vm.createContext(state);
  for (const script of nativeScripts) script.runInContext(state);
  nativeInteraction.runInContext(state);
  vm.runInContext('const C=WoodCore,CMD=GouzuoCommand,R=WoodRender,G=WoodGeneration;', state);
  return state;
}

function shippedFunction(name) {
  const marker = new RegExp('^  function ' + name + '\\(', 'm');
  const found = marker.exec(uiSource);
  assert(found, 'shipped function must exist: ' + name);
  const start = found.index + 2;
  let end = uiSource.indexOf('\n', start);
  while (end >= 0) {
    const candidate = uiSource.slice(start, end);
    try {
      new vm.Script('(' + candidate + ')');
      return candidate;
    } catch (_) {
      end = uiSource.indexOf('\n', end + 1);
    }
  }
  throw new Error('cannot extract shipped function: ' + name);
}

function install(state, names) {
  vm.runInContext(names.map(shippedFunction).join('\n'), state);
}

function run(state, code) {
  return vm.runInContext(code, state);
}

const boardFixture = `
  const boardMaterial={stock:{length:1830,width:915,thickness:6},axes:{length:'x',width:'z',thickness:'y'}};
  const boardDraft={name:'矽酸鈣板',kind:'board',w:1830,h:6,zLength:915,zStart:0,material:boardMaterial};
  const endpoint=(x,y)=>({world:{x,y},reference:null,snapped:false});
  const material=(id,x,y,w=27,h=33,kind='wood')=>({id,name:kind==='board'?'矽酸鈣板':'角材',kind,x,y,w,h,anchorY:'free',bottom:0,top:0});
`;

test('all shipped executable scripts parse', () => {
  for (const match of scripts) if (!/application\/json/.test(match[1])) new vm.Script(match[2]);
});

test('auto measurement uses the larger orthogonal distance, with horizontal ties', () => {
  run(context(), `
    const d=C.makeDocument('free',{projectId:'measure-auto'});
    const pick=(x,y)=>({world:{x,y},references:{x:{value:x},y:{value:y}}});
    let result=GouzuoMeasurement.project(d,pick(0,0),pick(300,400),'auto');
    assert.equal(result.axis,'y');assert.equal(result.value,400);
    result=GouzuoMeasurement.project(d,pick(0,0),pick(300,300),'auto');
    assert.equal(result.axis,'x');assert.equal(result.value,300);
    const horizontal=GouzuoMeasurement.normalize(d,pick(50,1200),'x');
    const vertical=GouzuoMeasurement.onAxis(d,horizontal,'y');
    assert.equal(vertical.ref.value,1200);assert.equal(vertical.world.x,50);
  `);
});

test('a zero-axis measurement retains both picks and compiles only after choosing the useful axis', () => {
  const state = context();
  const from = uiSource.indexOf("        case 'measure.pick':{");
  const to = uiSource.indexOf("        case 'view.region.begin':", from);
  assert(from >= 0 && to > from);
  run(state, `
    let doc=C.makeDocument('free',{projectId:'measure-pending'});
    const sectionEdit={mode:'measure',measureAxis:'x',measurePoints:[],measurePending:null,measureHover:null};
    const sectionView={camera:{x:0,y:0,scale:1}};const elevationActive=false;
    const renderPanel=()=>{},draw=()=>{},focusDrawing=()=>{},status=()=>{},showNumber=String;
    function measurePick(a){let value;const context={command:{commandId:'pick-contract',meta:{source:'test'}}};switch('measure.pick'){
      ${uiSource.slice(from, to)}
    }return value;}
  `);
  install(state, ['setMeasurementAxisInternal']);
  run(state, `
    const a={reference:{value:0},references:{x:{value:0},y:{value:0}},world:{x:0,y:0}};
    const b={reference:{value:0},references:{x:{value:0},y:{value:600}},world:{x:0,y:600},resultId:'d-pending',offset:40};
    assert.equal(measurePick(a).pointCount,1);
    assert.throws(()=>measurePick({...a,resultId:'d-zero',offset:40}),error=>error.code==='DIMENSION_ZERO');
    assert.equal(sectionEdit.measurePoints.length,1);
    const pending=measurePick(b);assert.equal(pending.awaitingAxis,true);assert.equal(pending.suggestedAxis,'y');assert.equal(pending.distance,600);
    assert.equal(sectionEdit.measurePending.world.y,600);assert.equal(doc.dimensions.length,0);
    assert.equal(setMeasurementAxisInternal('y'),true);
    const result=measurePick(b);assert.equal(result.compiledCommand.op,'dimension.create');
    assert.equal(result.compiledCommand.args.axis,'y');assert.equal(result.distance,600);assert.equal(doc.dimensions.length,0);
    const runtime=CMD.createDocumentRuntime({document:doc});
    const committed=runtime.executeBatch([result.compiledCommand]);assert.equal(committed.ok,true,JSON.stringify(committed));
    assert.equal(runtime.snapshot().document.dimensions.length,1);
  `);
});

test('destination drag crosses an intervening member but cannot occupy its final solid', () => {
  const state=context();
  install(state,['translateMaterialRoots','boundaryLimitedSegment','constrainMaterialDrag']);
  run(state, boardFixture + `
    let d=C.makeDocument('free',{projectId:'drag-destination'});
    d=C.createMaterial(d,material('moving',0,100));d=C.createMaterial(d,material('obstacle',100,100));
    const across=constrainMaterialDrag(d,d,'moving',200,100);
    assert.equal(across.blocked,false);assert.equal(C.getObject(across.doc,'moving').x,200);
    C.assertSolidTransition(d,across.doc);
    const occupied=constrainMaterialDrag(d,d,'moving',110,100);
    assert.equal(occupied.blocked,true);assert(C.getObject(occupied.doc,'moving').x<=73.01);
    C.assertSolidTransition(d,occupied.doc);assert.equal(C.getObject(d,'moving').x,0);
    const locked=C.clone(d);C.getObject(locked,'moving').locked=true;
    assert.throws(()=>constrainMaterialDrag(locked,locked,'moving',200,100));
  `);
});

test('endpoint resize preserves its fixed edge, stock, thickness and depth', () => {
  run(context(), boardFixture + `
    let d=C.makeDocument('free',{projectId:'resize-fixed'});
    d=C.createMaterial(d,{...material('board',0,1000,600,6,'board'),material:boardMaterial,extrusion:{start:30,length:915}});
    const result=GouzuoMaterialResize.plan(d,'board','left','500');
    assert.equal(result.material.x,100);assert.equal(result.material.w,500);assert.equal(result.material.x+result.material.w,600);
    assert.equal(result.material.h,6);assert.equal(result.material.material.stock.length,1830);
    assert.equal(result.material.extrusion.start,30);assert.equal(result.material.extrusion.length,915);
    assert.equal(C.getObject(d,'board').w,600);
    assert.throws(()=>GouzuoMaterialResize.plan(d,'board','right','1830.001'),/超過原板上限/);
    assert.throws(()=>GouzuoMaterialResize.plan(d,'board','right','0'),/大於 0/);
    d=C.createMaterial(d,material('obstacle',800,1000));
    assert.throws(()=>GouzuoMaterialResize.plan(d,'board','right','900'),error=>error.code==='SOLID_COLLISION');
    assert.equal(C.getObject(d,'board').w,600);
  `);
});

test('gap fitting keeps current stock limits and can choose the opposite valid side', () => {
  run(context(), boardFixture + `
    let d=C.makeDocument('free',{projectId:'fit-gap'});
    const original=JSON.stringify(boardDraft);
    const forward=GouzuoPlacementFit.plan(d,boardDraft,endpoint(100,1200),endpoint(700,1200),'fit-forward');
    const reverse=GouzuoPlacementFit.plan(d,boardDraft,endpoint(700,1200),endpoint(100,1200),'fit-reverse');
    assert.equal(forward.material.x,100);assert.equal(reverse.material.x,100);assert.equal(forward.length,600);
    assert.equal(forward.thickness,6);assert.equal(forward.material.extrusion.length,915);assert.equal(forward.material.material.stock.length,1830);
    assert.equal(JSON.stringify(boardDraft),original);
    assert.throws(()=>GouzuoPlacementFit.plan(d,boardDraft,endpoint(0,1200),endpoint(2000,1200),'long'),/超過/);
    assert.throws(()=>GouzuoPlacementFit.plan(d,{...boardDraft,w:500},endpoint(0,1200),endpoint(600,1200),'cut-again'),/可用長 500/);
    assert.throws(()=>GouzuoPlacementFit.plan(d,boardDraft,endpoint(100,1200),endpoint(100,1200),'zero'),/同一位置/);
    d=C.createMaterial(d,material('obstacle',200,1000));
    const fitted=GouzuoPlacementFit.plan(d,boardDraft,endpoint(100,1000),endpoint(700,1000),'fit-side');
    assert.equal(fitted.side,'negative');assert.equal(fitted.material.y,994);
    assert.throws(()=>GouzuoPlacementFit.plan(d,boardDraft,endpoint(100,1000),endpoint(700,1000),'fit-blocked','positive'),error=>error.code==='SOLID_COLLISION');
  `);
});

test('material appearances remain distinct and finish paint is rendered above materials without taking hits', () => {
  run(context(), boardFixture + `
    const keys=['矽酸鈣板','木心板','夾板','自訂板'].map(name=>GouzuoAppearance.resolve({kind:'board',name}));
    assert.deepEqual(keys.map(x=>x.key),['silicate','blockboard','plywood','board']);
    assert.equal(new Set(keys.map(x=>x.fill)).size,4);
    let d=C.makeDocument('free',{projectId:'appearance-output'});
    d=C.createMaterial(d,{...material('shown-board',0,1000,600,6,'board'),material:boardMaterial,extrusion:{start:0,length:915}});
    const runtime=CMD.createOutputRuntime({document:d});
    let sequence=0;
    const apply=(op,args)=>{const r=runtime.executeBatch([CMD.createCommand(op,args,{commandId:'appearance-'+(++sequence),source:'test'})]);assert.equal(r.ok,true,JSON.stringify(r));return r.results[0].value;};
    apply('referenceLine.create',{id:'finish-line',name:'完成面',axis:'y',position:1000,visible:true});
    const output=apply('export.svg',{recipe:{view:'section',detail:false,environmentDisplay:'boundary',date:null},range:'full'}).pages[0].svg;
    assert(output.includes('stroke="'+GouzuoAppearance.finish.normal+'"'));
    const paint=output.indexOf('data-finish-reference-paint="true"');
    assert(paint>output.indexOf('data-object-id="shown-board"'));
    assert(output.slice(paint,paint+90).includes('pointer-events="none"'));
  `);
});

function finishContext() {
  const state=context();
  run(state, `
    let doc=C.makeDocument('free',{projectId:'precise-start'});
    const document={activeElement:null},nodes=new Map(),localStorage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
    const element=()=>({value:'',disabled:false,hidden:false,readOnly:false,textContent:'',innerHTML:'',dataset:{},
      setAttribute(name,value){this[name]=String(value);},querySelectorAll:()=>[],focus(){document.activeElement=this;},select(){}});
    const form=element();form.elements=Object.fromEntries(['pathName','segmentLength','pathPoint','pointX','pointY','cornerRadius'].map(name=>[name,Object.assign(element(),{name})]));
    nodes.set('#referencePathForm',form);
    const $=selector=>{if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);};
    let busy=false,lastStatus='',serial=0;
    const generationActive=false,elevationActive=false,draw=()=>{},showNumber=String,referenceInputBusy=()=>busy;
    const sectionInput={current:null};
    const allocateGuiEntityIds=()=>['point-'+(++serial)],status=text=>{lastStatus=text;};
    const sectionEdit={referencePathTool:{projectId:doc.projectId,kind:'create',draft:{id:'path',name:'完成面',points:[],closed:false,visible:true,locked:false},drawing:true,ortho:true,activePoint:null,dirty:false,error:'',fieldError:'',lengthRaw:'',radiusRaw:'',pointRaw:null,direction:'right',drawAxis:null,undone:[],startConstraint:null}};
  `);
  install(state, ['referencePendingDrafts','ensureReferenceRecoveryCheckpoint','finishPathHistoryState','finishPathDefinition','finishPathRecord','finishPathHistory','syncFinishPathHistoryButtons','finishPathNewPoint','finishPathSelectedPoint','finishPathRadiusLimit','validateFinishPathDraft','syncReferencePathTool','finishPathCacheKey','finishPathDraftPending','readFinishPathCache','writeFinishPathCache','clearFinishPathCache','finishPathSnapshot','cacheFinishPath','finishPathRefresh','finishPathPendingLengthValid','finishPathAddPoint','finishPathCreateStart','finishPathBack','finishPathMovePoint','readFinishPathInput','finishPathDirectionVector','finishPathAddLength','finishPathSetRadius']);
  return state;
}

test('an exact initial point uses the existing draft, segment, undo and redo operations', () => {
  run(finishContext(), `
    const before=CMD.documentHash(doc);syncReferencePathTool();
    assert.equal(form.elements.pointX.disabled,false);assert.equal(form.elements.pointY.disabled,false);
    assert.equal($('#finishPathCreateStart').hidden,false);
    form.elements.pointX.value='0';form.elements.pointY.value='1200';
    assert.equal(finishPathCreateStart(),true);
    assert.equal(sectionEdit.referencePathTool.draft.points[0].x,0);assert.equal(sectionEdit.referencePathTool.draft.points[0].y,1200);
    assert.equal($('#finishPathCreateStart').hidden,true);assert.equal(form.elements.segmentLength.disabled,false);
    assert.equal(document.activeElement,form.elements.segmentLength);
    form.elements.segmentLength.value='1500';assert.equal(finishPathAddLength(),true);
    sectionEdit.referencePathTool.direction='up';form.elements.segmentLength.value='600';assert.equal(finishPathAddLength(),true);
    assert.equal(sectionEdit.referencePathTool.draft.points[2].x,1500);assert.equal(sectionEdit.referencePathTool.draft.points[2].y,1800);
    sectionEdit.referencePathTool.activePoint=sectionEdit.referencePathTool.draft.points[1].id;
    assert.equal(finishPathSetRadius('150'),true);assert.equal(C.referencePathGeometry(doc,sectionEdit.referencePathTool.draft).filter(p=>p.type==='arc').length,1);
    const count=sectionEdit.referencePathTool.draft.points.length;assert.equal(finishPathBack(),true);assert.equal(sectionEdit.referencePathTool.draft.points.length,count-1);
    assert.equal(finishPathBack(true),true);assert.equal(sectionEdit.referencePathTool.draft.points.length,count);
    assert.equal(CMD.documentHash(doc),before,'creating draft points must not commit the project');
  `);
});

test('exact start rejects blank, invalid and out-of-range input without inventing a point', () => {
  run(finishContext(), `
    syncReferencePathTool();form.elements.pointX.value='';form.elements.pointY.value='1200';
    assert.equal(finishPathCreateStart(),false);assert.equal(sectionEdit.referencePathTool.draft.points.length,0);
    form.elements.pointX.value='Infinity';assert.equal(finishPathCreateStart(),false);
    form.elements.pointX.value=String(C.LIMITS.coordinate+1);assert.equal(finishPathCreateStart(),false);
    assert.equal(sectionEdit.referencePathTool.draft.points.length,0);
    form.elements.pointX.value='-50';form.elements.pointY.value='1200';assert.equal(finishPathCreateStart(),true);
    assert.equal(sectionEdit.referencePathTool.draft.points[0].x,-50);
  `);
});

test('exact starting on a guide respects the fixed guide coordinate and composition guard', () => {
  run(finishContext(), `
    const runtime=CMD.createDocumentRuntime({document:doc});
    const result=runtime.executeBatch([CMD.createCommand('referenceLine.create',{id:'guide',name:'水平基準',axis:'y',position:1200,visible:true},{commandId:'start-guide',source:'test'})]);
    assert.equal(result.ok,true,JSON.stringify(result));doc=runtime.snapshot().document;
    sectionEdit.referencePathTool.startConstraint={lineId:'guide'};syncReferencePathTool();
    assert.equal(form.elements.pointY.readOnly,true);assert.equal(form.elements.pointY.value,'1200');
    form.elements.pointX.value='500';busy=true;assert.equal(finishPathCreateStart(),false);busy=false;
    form.elements.pointY.value='1300';assert.equal(finishPathCreateStart(),false);assert.equal(sectionEdit.referencePathTool.draft.points.length,0);
    syncReferencePathTool();assert.equal(form.elements.pointY.value,'1200');assert.equal(finishPathCreateStart(),true);
    assert.equal(sectionEdit.referencePathTool.draft.points[0].x,500);assert.equal(sectionEdit.referencePathTool.draft.points[0].y,1200);
  `);
});

test('same-name material buttons have unique IDs and expose selection state without changing visible names', () => {
  const state=context();
  run(state, boardFixture + `
    let doc=C.makeDocument('free',{projectId:'selection-labels'});
    doc=C.createMaterial(doc,material('wood-one',0,100));doc=C.createMaterial(doc,material('wood-two',100,100));
    const sectionEdit={selected:['wood-two'],multiSelect:false,materialSampling:false};
    const mobilePlacementViewport=()=>false;
    const materialDepth=o=>o.extrusion||null,materialSizeText=o=>o.w+' × '+o.h+' mm',showNumber=String;
    const constructionObjects=()=>doc.objects.filter(o=>!C.isEnvironment(o)),generationSourceLabel=()=>'',environmentList=()=>'',icon=()=>'',anchors={};
    const esc=s=>R.escape(s);
  `);
  install(state,['materialSelectionLabel','layersPanel','generationSelectionLabel']);
  run(state, `
    const one=C.getObject(doc,'wood-one'),two=C.getObject(doc,'wood-two');
    assert.notEqual(materialSelectionLabel(one),materialSelectionLabel(two));
    assert(materialSelectionLabel(one).includes('ID wood-one'));assert(materialSelectionLabel(two).includes('位置 X 100'));
    const markup=layersPanel();
    const first=markup.match(/<button[^>]*data-layer="wood-one"[^>]*>/)[0];
    const second=markup.match(/<button[^>]*data-layer="wood-two"[^>]*>/)[0];
    assert(first.includes('aria-pressed="false"'));assert(second.includes('aria-pressed="true"'));
    assert(first.includes('ID wood-one'));assert(second.includes('ID wood-two'));
    assert.notEqual(generationSelectionLabel({id:'body-one',name:'同名構件'},1),generationSelectionLabel({id:'body-two',name:'同名構件'},2));
  `);
});
