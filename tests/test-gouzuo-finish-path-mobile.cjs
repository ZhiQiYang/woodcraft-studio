'use strict';
// Run shipped geometry, renderer and editor functions. The small DOM seam
// supplies controls and pointer bookkeeping; it does not implement path edits.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const test = require('node:test');

const html = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const commandIndex = scripts.findIndex(match => /id="gouzuo-command-core"/.test(match[1]));
assert(commandIndex > 2, 'the shipped native command module must be present');
const nativeScripts = scripts.slice(2, commandIndex + 1).map((match, index) => new vm.Script(match[2], { filename: 'finish-native-' + index }));
const uiSource = scripts.find(match => match[2].includes('/* Two-dimensional measurement picks.'))[2];

function shippedFunction(name) {
  const found = new RegExp('^  function ' + name + '\\(', 'm').exec(uiSource);
  assert(found, 'shipped function must exist: ' + name);
  let end = uiSource.indexOf('\n', found.index);
  while (end >= 0) {
    const candidate = uiSource.slice(found.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; }
    catch (_) { end = uiSource.indexOf('\n', end + 1); }
  }
  throw Error('Cannot extract shipped function: ' + name);
}

function run(state, code) { return vm.runInContext(code, state); }

function fixture() {
  const state = { console, assert, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Blob, btoa, crypto: crypto.webcrypto };
  state.window = state;
  vm.createContext(state);
  for (const script of nativeScripts) script.runInContext(state);
  run(state, `
    const C=WoodCore,CMD=GouzuoCommand,R=WoodRender;
    let doc=C.makeDocument('free',{projectId:'finish-mobile'});
    const document={activeElement:null},nodes=new Map(),storage=new Map();
    const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key)};
    function element(){const classes=new Set();return {value:'',disabled:false,hidden:false,readOnly:false,textContent:'',innerHTML:'',dataset:{},style:{setProperty(){},removeProperty(){}},
      classList:{contains:name=>classes.has(name),add:name=>classes.add(name),remove:name=>classes.delete(name),toggle(name,on){if(on)classes.add(name);else classes.delete(name);}},
      setAttribute(name,value){this[name]=String(value);},getAttribute(name){return this[name];},querySelectorAll:()=>[],querySelector:()=>null,
      closest:()=>null,focus(){document.activeElement=this;},blur(){if(document.activeElement===this)document.activeElement=null;},select(){},scrollIntoView(){}};}
    const form=element();form.elements=Object.fromEntries(['pathName','segmentLength','pathPoint','pointX','pointY','cornerRadius'].map(name=>[name,Object.assign(element(),{name})]));
    nodes.set('#referencePathForm',form);
    const $=selector=>{if(!nodes.has(selector))nodes.set(selector,element());return nodes.get(selector);},$$=()=>[];
    let serial=0,applyCalls=0,lastStatus='',busy=false;
    const generationActive=false,elevationActive=false,prefs={collapsed:true},history=[],future=[];
    const draw=()=>{},layout=()=>{},updateHeader=()=>{},syncModeTools=()=>{},showNumber=String,esc=R.escape,icon=String;
    const status=text=>{lastStatus=String(text);},referenceInputBusy=()=>busy,referenceInputBusyQuiet=()=>busy;
    const mobilePlacementViewport=()=>true,allocateGuiEntityIds=()=>['mobile-point-'+(++serial)];
    const sectionView={camera:{x:0,y:400,scale:1},size:{width:390,height:400}},svg=element();
    let regionZoom=null;
    const sectionEdit={selected:[],snapOn:false,mode:'select',referenceTool:null,placement:null,selectionRect:null,
      referencePathTool:{projectId:doc.projectId,kind:'create',draft:{id:'mobile-path',name:'完成面輪廓',points:[],closed:false,visible:true,locked:false},drawing:true,ortho:false,activePoint:null,dirty:false,error:'',fieldError:'',lengthRaw:'',radiusRaw:'',pointRaw:null,direction:'right',drawAxis:null,undone:[],undoStates:[],redoStates:[],startConstraint:null,before:null}};
    const sectionInput={current:null,pointers:new Map(),wheelFocus:null,
      track(target,event,point){this.pointers.set(event.pointerId,point);},
      cancel(){this.current=null;this.pointers.clear();},
      pair(){const [a,b]=[...this.pointers.values()];return {center:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.hypot(a.x-b.x,a.y-b.y)};}};
    const placementPoint=event=>({inside:event.inside!==false}),shortcutController={spaceFor:()=>false};
    const cancelMaterialDrop=()=>{},clearSnapState=()=>{},endPaletteForPinch=()=>{},prepareNavigationRegion=()=>{},constrainView=()=>{};
    function applyReferencePathTool(){applyCalls++;return true;}
    function eventAt(x,y,extra={}){return {button:0,pointerId:1,pointerType:'touch',clientX:x,clientY:y,target:svg,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra};}
    function press(x,y,pointerType='touch'){const event=eventAt(x,y,{pointerType}),point={x,y},touch=pointerType==='touch';sectionInput.track(svg,event,point);const handled=beginFinishPathDrawingGesture(event,point,touch)||beginFinishPathSelectionGesture(event,point,touch);assert.equal(handled,true);return event;}
    function release(x,y,extra={}){const gesture=sectionInput.current,event=eventAt(x,y,{pointerType:gesture?.touch?'touch':'mouse',...extra});sectionInput.current=null;sectionInput.pointers.delete(event.pointerId);endFinishPathGesture(event,{x,y},gesture);return event;}
  `);
  const names = new Set([...uiSource.matchAll(/^  function ([A-Za-z0-9_]+)\(/gm)].map(match => match[1]).filter(name => /^finishPath/.test(name) || /FinishPath/.test(name)));
  for (const name of ['referencePendingDrafts', 'ensureReferenceRecoveryCheckpoint', 'validateFinishPathDraft', 'syncReferencePathTool', 'cacheFinishPath', 'finishModeButtons', 'cancelGesture', 'startPinch']) names.add(name);
  // The commit boundary is observable here; no substitute geometry is used.
  run(state, [...names].map(shippedFunction).join('\n'));
  if (!names.has('handleFinishPathDoubleClick')) {
    const legacy = uiSource.match(/svg\.addEventListener\('dblclick',event=>\{([^\n]+)\},true\);/);
    assert(legacy, 'the shipped double-click handler must be available');
    run(state, 'function handleFinishPathDoubleClick(event){' + legacy[1] + '}');
  }
  return state;
}

test('a touch press previews the first point without committing it before release', () => {
  run(fixture(), `
    const before=CMD.documentHash(doc);press(40,140);
    assert.equal(sectionEdit.referencePathTool.draft.points.length,0,'pointerdown must not create a point');
    assert(sectionEdit.referencePathTool.hover,'the pending point should still have a preview');
    assert.equal(CMD.documentHash(doc),before);
    release(40,140);assert.equal(sectionEdit.referencePathTool.draft.points.length,1);
    assert.equal(sectionEdit.referencePathTool.draft.points[0].x,40);assert.equal(sectionEdit.referencePathTool.draft.points[0].y,260);
  `);
});

test('one first-contact slide creates exactly one point at the final release position', () => {
  run(fixture(), `
    press(40,140);moveFinishPathGesture(eventAt(64,163),{x:64,y:163},true);release(70,170);
    const points=sectionEdit.referencePathTool.draft.points;
    assert.equal(points.length,1,'a finger slide must not produce both a start point and an endpoint');
    assert.equal(points[0].x,70);assert.equal(points[0].y,230);
    assert.equal((doc.referencePaths||[]).length,0,'preview editing must not save a formal path');
  `);
});

test('three separated taps create three connected points and no implicit saved path', () => {
  run(fixture(), `
    const locations=[[40,140],[140,140],[140,240]];
    for(const [index,[x,y]] of locations.entries()){press(x,y);release(x,y);assert.equal(sectionEdit.referencePathTool.draft.points.length,index+1);}
    const t=sectionEdit.referencePathTool,geometry=C.referencePathGeometry(doc,t.draft);
    assert.equal(geometry.filter(segment=>segment.type==='line').length,2);
    assert.equal(t.drawing,true);assert.equal(applyCalls,0);assert.equal((doc.referencePaths||[]).length,0);
    assert.equal(new Set(t.draft.points.map(point=>point.id)).size,3);
  `);
});

test('cancel, a second finger, and an outside release discard only the pending contact', () => {
  for (const cancellation of ['cancel', 'pinch', 'outside']) {
    run(fixture(), `
      press(40,140);release(40,140);const points=JSON.stringify(sectionEdit.referencePathTool.draft.points),documentHash=CMD.documentHash(doc);
      press(140,140);moveFinishPathGesture(eventAt(150,150),{x:150,y:150},true);
      ${cancellation === 'cancel' ? 'cancelGesture();' : cancellation === 'pinch' ? "sectionInput.pointers.set(2,{x:210,y:210});startPinch();assert.equal(sectionInput.current.type,'pinch');" : 'release(150,150,{inside:false});'}
      assert.equal(JSON.stringify(sectionEdit.referencePathTool.draft.points),points,'${cancellation}: committed draft points must be preserved');
      assert.equal(CMD.documentHash(doc),documentHash);
    `);
  }
});

test('undo and redo remain scoped to an open finish tool even when its local history is empty', () => {
  for (const drawing of [true, false]) {
    run(fixture(), `
      sectionEdit.referencePathTool.drawing=${drawing};const before=CMD.documentHash(doc);
      assert.equal(finishPathUndoPending(),true,'empty finish undo must consume the action');
      assert.equal(finishPathUndoPending(true),true,'empty finish redo must consume the action');
      assert.equal(CMD.documentHash(doc),before);
      sectionEdit.referencePathTool=null;assert.equal(finishPathUndoPending(),false,'normal project history is available after leaving the tool');
    `);
  }
});

test('mobile double taps never implicitly finish the path', () => {
  run(fixture(), `
    press(40,140);release(40,140);press(140,140);release(140,140);
    sectionEdit.referencePathTool.lastPointerType='touch';
    handleFinishPathDoubleClick(eventAt(140,140,{type:'dblclick',detail:2}));
    assert.equal(applyCalls,0,'completion must use the visible finish control on touch devices');
    assert.equal(sectionEdit.referencePathTool.drawing,true);
  `);
});

function shippedPathRenderOptions() {
  const start = uiSource.indexOf('const sectionExtras = renderSectionLayers({');
  const end = uiSource.indexOf('renderSectionAxis(editorTop, sectionExtras)', start);
  assert(start >= 0 && end > start, 'the real canvas render call must be available');
  const entries = [...uiSource.slice(start, end).matchAll(/^\s+(referencePath[A-Za-z]+):([^\n]+),$/gm)];
  assert(entries.some(match => match[1] === 'referencePathActivePoint'));
  return '{' + entries.map(match => match[1] + ':' + match[2]).join(',') + '}';
}

test('the shipped drawing options render the next segment all the way to the moving candidate', () => {
  run(fixture(), `
    press(40,140);release(40,140);press(140,140);release(140,140);
    const t=sectionEdit.referencePathTool,before=JSON.stringify(t.draft.points);
    t.hover={x:140,y:160,label:''};
    const options={width:390,height:400,camera:sectionView.camera,grid:false,dimensions:false,emptyHint:false,...${shippedPathRenderOptions()}};
    const output=R.renderEditorLayers(doc,options).overlay;
    const stroke=output.match(/data-reference-path-preview-stroke="true" d="([^"]+)"/);
    assert(stroke,'the candidate line must be painted');
    assert.match(stroke[1],/L\\s*140[ ,]+240(?:\\D|$)/,'the preview must reach the candidate, not stop at the previous selected point');
    assert.equal(JSON.stringify(t.draft.points),before,'hover geometry must not become a saved vertex');
  `);
});

test('local undo and redo preserve point identity, update the saved draft and invalidate a discarded future', () => {
  run(fixture(), `
    assert.equal(typeof finishPathHistory,'function','the editor must expose its local history operation');
    for(const [x,y] of [[40,140],[140,140],[140,240]]){press(x,y);release(x,y);}
    const t=sectionEdit.referencePathTool,full=JSON.stringify(t.draft.points),lastId=t.draft.points.at(-1).id;
    assert.equal(finishPathHistory(),true);assert.equal(t.draft.points.length,2);
    assert.equal(JSON.parse(localStorage.getItem(finishPathCacheKey())).value.draft.points.length,2,'undo must update the cached working draft');
    assert.equal(finishPathHistory(true),true);assert.equal(JSON.stringify(t.draft.points),full);
    assert.equal(t.draft.points.at(-1).id,lastId,'redo must restore identity used by dimensions and point controls');
    assert.equal(JSON.parse(localStorage.getItem(finishPathCacheKey())).value.draft.points.length,3);
    assert.equal(finishPathHistory(),true);press(230,240);release(230,240);
    const replacement=JSON.stringify(t.draft.points);assert.notEqual(t.draft.points.at(-1).id,lastId);
    assert.equal(finishPathHistory(true),false,'a new edit must discard the superseded redo branch');
    assert.equal(JSON.stringify(t.draft.points),replacement);assert.equal((doc.referencePaths||[]).length,0);
  `);
});

test('deleting a selected interior point can be undone and redone as one complete draft edit', () => {
  run(fixture(), `
    assert.equal(typeof finishPathHistory,'function');
    for(const [x,y] of [[40,140],[140,140],[140,240],[240,240]]){press(x,y);release(x,y);}
    const t=sectionEdit.referencePathTool;t.drawing=false;t.activePoint=t.draft.points[1].id;
    const before=JSON.stringify(t.draft.points),removed=t.activePoint,formal=CMD.documentHash(doc);
    finishPathAction('remove-point');assert.equal(t.draft.points.length,3);assert(!t.draft.points.some(point=>point.id===removed));
    assert.equal(C.referencePathGeometry(doc,t.draft).filter(segment=>segment.type==='line').length,2);
    const edited=JSON.stringify(t.draft.points);
    assert.equal(finishPathHistory(),true);assert.equal(JSON.stringify(t.draft.points),before);
    assert.equal(finishPathHistory(true),true);assert.equal(JSON.stringify(t.draft.points),edited);
    assert.equal(CMD.documentHash(doc),formal,'point edits stay in the working draft until explicitly saved');
  `);
});

test('a rejected point deletion preserves the valid draft instead of leaving overlapping neighbors', () => {
  run(fixture(), `
    const t=sectionEdit.referencePathTool;t.drawing=false;t.dirty=true;
    t.draft.points=[{id:'a',x:40,y:260},{id:'b',x:140,y:260},{id:'c',x:40,y:260},{id:'d',x:40,y:160}];t.activePoint='b';
    C.referencePathGeometry(doc,t.draft);const before=JSON.stringify(t.draft),pastBefore=JSON.stringify(t.undoStates),futureBefore=JSON.stringify(t.redoStates);
    finishPathAction('remove-point');
    assert.equal(JSON.stringify(t.draft),before,'failed deletion must not mutate the working geometry');
    assert.equal(JSON.stringify(t.undoStates),pastBefore);assert.equal(JSON.stringify(t.redoStates),futureBefore);
    assert(t.error||lastStatus,'the reason for a rejected deletion must remain available');
    C.referencePathGeometry(doc,t.draft);
  `);
});

test('compact finish editing keeps visible point numbers without covering the path with a large label', () => {
  run(fixture(), `
    press(40,140);release(40,140);press(140,140);release(140,140);
    const t=sectionEdit.referencePathTool;
    const output=R.renderEditorLayers(doc,{width:390,height:400,camera:sectionView.camera,grid:false,dimensions:false,emptyHint:false,
      referencePathPreview:t.draft,referencePathHover:{x:140,y:160},referencePathActivePoint:t.activePoint,referencePathDrawing:true,referencePathCompact:true}).overlay;
    assert(!output.includes('data-reference-path-live="true"'),'coordinate/length feedback must not cover the drawing while the footer is available');
    assert(output.includes('>1</text>'),'the first vertex must be visibly numbered');
    assert(output.includes('>2</text>'),'the second vertex must be visibly numbered');
  `);
});

test('saved-path editing also omits covering labels while the native export keeps the path name', () => {
  run(fixture(), `
    press(40,140);release(40,140);press(140,140);release(140,140);press(140,240);release(140,240);
    const t=sectionEdit.referencePathTool,runtime=CMD.createOutputRuntime({document:doc});
    const created=runtime.executeBatch([CMD.createCommand('referencePath.create',C.clone(t.draft),{commandId:'save-finish',source:'test'})]);
    assert.equal(created.ok,true,JSON.stringify(created));doc=runtime.snapshot().document;
    t.kind='edit';t.drawing=false;t.dirty=false;t.draft=C.clone(C.getReferencePath(doc,t.draft.id));t.before=JSON.stringify(t.draft);
    const output=R.renderEditorLayers(doc,{width:390,height:400,camera:sectionView.camera,grid:false,dimensions:false,emptyHint:false,
      selectedReferencePath:t.draft.id,referencePathActivePoint:t.activePoint,referencePathEditing:true,referencePathCompact:true}).overlay;
    assert(!output.includes('data-reference-path-label='),'saved paths must not regain the covering label during editing');
    assert(output.includes('>1</text>')&&output.includes('>3</text>'),'saved path vertices remain visibly identifiable');
    const exported=runtime.executeBatch([CMD.createCommand('export.svg',{recipe:{view:'section',detail:false,environmentDisplay:'boundary',date:null},range:'full'},{commandId:'export-finish',source:'test'})]);
    assert.equal(exported.ok,true,JSON.stringify(exported));
    assert(exported.results[0].value.pages[0].svg.includes(t.draft.name),'drawing-only simplification must not remove the path name from export');
  `);
});

test('the drawing dock keeps four actions visible and preserves point editing and redo in its settings', () => {
  run(fixture(), `
    const markup=finishPathFormMarkup(),details=markup.indexOf('<details');
    assert(details>0);const main=markup.slice(0,details);
    for(const action of ['back','ortho','finish','return'])assert(main.includes('data-path-action="'+action+'"'),action+' must be immediately reachable');
    assert.equal((main.match(/data-path-action=/g)||[]).length,4);
    for(const action of ['remove-point','redo','edit','new'])assert(markup.slice(details).includes('data-path-action="'+action+'"'),action+' remains available in settings');
  `);
});

test('the real second click on the last point still finishes a mouse path, without making touch completion implicit', () => {
  for (const pointerType of ['mouse', 'touch']) {
    run(fixture(), `
      for(const [x,y] of [[40,140],[140,140],[140,140]]){press(x,y,'${pointerType}');release(x,y,{pointerType:'${pointerType}'});}
      assert.equal(sectionEdit.referencePathTool.draft.points.length,2,'a second contact on the existing endpoint must not duplicate it');
      assert.equal(applyCalls,0,'pointer events alone must not save the path');
      handleFinishPathDoubleClick(eventAt(140,140,{pointerType:'${pointerType}',type:'dblclick',detail:2}));
      assert.equal(applyCalls,${pointerType === 'mouse' ? 1 : 0},'${pointerType}: the actual down/up sequence must preserve the intended completion behavior');
    `);
  }
});

test('the complete edit and continue workflow commits only on save, then rejects stale and locked updates', () => {
  const state=fixture();
  run(state, `
    const nativeRuntime=CMD.createDocumentRuntime({document:doc}),committed=[];let commandSerial=0;
    function runGuiCommandSync(op,args,meta={}){
      const result=nativeRuntime.executeBatch([CMD.createCommand(op,C.clone(args),{commandId:'finish-flow-'+(++commandSerial),source:'test'})]);
      if(!result.ok){const error=new Error(result.error?.message||'Native command failed');error.code=result.error?.code;throw error;}
      doc=nativeRuntime.snapshot().document;committed.push({op,args:C.clone(args)});return result.results[0].value;
    }
  `);
  run(state,shippedFunction('applyReferencePathTool'));
  run(state, `
    const original=CMD.documentHash(doc);
    for(const [x,y] of [[40,140],[140,140],[140,240]]){press(x,y);release(x,y);}
    const t=sectionEdit.referencePathTool,threePoints=JSON.stringify(t.draft.points);
    assert.equal(finishPathHistory(),true);assert.equal(t.draft.points.length,2);
    assert.equal(finishPathHistory(true),true);assert.equal(JSON.stringify(t.draft.points),threePoints);
    assert.equal(CMD.documentHash(doc),original);assert.equal(committed.length,0);
    assert.equal(applyReferencePathTool(),true);assert.equal(committed.length,1);
    assert.equal(C.getReferencePath(doc,t.draft.id).points.length,3);assert.equal(t.kind,'edit');assert.equal(t.drawing,false);
    assert.equal(t.dirty,false);assert.equal(t.undoStates.length,0);assert.equal(t.redoStates.length,0);
    const savedFirst=CMD.documentHash(doc),middleId=t.draft.points[1].id;

    press(140,140);release(140,140);assert.equal(t.activePoint,middleId);
    finishPathAction('remove-point');assert.equal(t.draft.points.length,2);assert.equal(CMD.documentHash(doc),savedFirst);
    assert.equal(finishPathHistory(),true);assert.equal(t.draft.points.length,3);assert.equal(t.draft.points[1].id,middleId);
    assert.equal(CMD.documentHash(doc),savedFirst);
    press(140,140);moveFinishPathGesture(eventAt(160,150),{x:160,y:150},true);release(165,155);
    assert.equal(t.draft.points[1].x,165);assert.equal(t.draft.points[1].y,245);
    assert.equal(CMD.documentHash(doc),savedFirst,'dragging and releasing must retain a draft until Save');
    assert.equal(committed.length,1);assert.equal(applyReferencePathTool(),true);assert.equal(committed.length,2);
    assert.equal(C.getReferencePath(doc,t.draft.id).points[1].x,165);assert.equal(t.undoStates.length,0);assert.equal(t.redoStates.length,0);

    const savedSecond=CMD.documentHash(doc);finishPathAction('append');assert.equal(t.drawing,true);
    press(240,240);release(240,240);assert.equal(t.draft.points.length,4);
    assert.equal(CMD.documentHash(doc),savedSecond);assert.equal(committed.length,2);
    assert.equal(applyReferencePathTool(),true);assert.equal(committed.length,3);assert.equal(C.getReferencePath(doc,t.draft.id).points.length,4);
    assert.equal(t.dirty,false);assert.equal(t.undoStates.length,0);assert.equal(t.redoStates.length,0);

    finishPathSelectPoint(middleId);form.elements.pointX.value='175';form.elements.pointY.value='245';
    assert.equal(readFinishPathInput(form.elements.pointX),true);assert.equal(t.dirty,true);
    runGuiCommandSync('referencePath.update',{id:t.draft.id,patch:{name:'已由其他操作更新'}});
    const latest=CMD.documentHash(doc),countBeforeConflict=committed.length;
    assert.equal(applyReferencePathTool(),false,'a stale working draft must not overwrite a newer formal path');
    assert.equal(CMD.documentHash(doc),latest);assert.equal(committed.length,countBeforeConflict);
    assert.match(lastStatus,/已變更|重新載入/);

    runGuiCommandSync('referencePath.update',{id:t.draft.id,patch:{locked:true}});
    t.draft=C.clone(C.getReferencePath(doc,t.draft.id));t.before=finishPathDefinition(t.draft);t.dirty=false;t.error='';t.fieldError='';t.pointRaw=null;t.radiusRaw='';
    const lockedDocument=CMD.documentHash(doc),lockedDraft=JSON.stringify(t.draft);t.activePoint=middleId;
    finishPathAction('remove-point');assert.equal(JSON.stringify(t.draft),lockedDraft,'a locked path must reject the visible edit action');
    assert.match(lastStatus,/固定/);
    t.draft.points[1].x+=5;t.dirty=true;t.error='';
    assert.equal(applyReferencePathTool(),false,'the native commit boundary must also reject edits to a locked source');
    assert.equal(CMD.documentHash(doc),lockedDocument);assert.match(lastStatus,/固定/);
  `);
});
test('free pointer coordinates use millimetres while exact guide, ortho and entered lengths retain fractions', () => {
  run(fixture(), `
    const t=sectionEdit.referencePathTool;
    const free=finishPathAcquire({x:120.39,y:139.36});
    assert.equal(free.x,120);assert.equal(free.y,261);
    t.draft.points.push({id:'p-first',x:4.5,y:6.75});t.ortho=true;
    assert.equal(finishPathAcquire({x:120.39,y:393.1}).y,6.75);
    t.lengthRaw='30.5';const specified=finishPathAcquire({x:120.39,y:393.1});
    assert.equal(specified.x,35);assert.equal(specified.y,6.75);
    t.draft.points=[];t.ortho=false;t.lengthRaw='';sectionEdit.snapOn=true;
    finishPathSnapGeometry=()=>({vertices:[],segments:[],infinite:[{axis:'x',value:120.125,label:'基準'}]});
    const guided=finishPathAcquire({x:120.39,y:139.36});
    assert.equal(guided.x,C.round(120.125));assert.equal(guided.y,261);
    const markup=finishPathFormMarkup(),advanced=markup.indexOf('id="finishPathAdvanced"');
    for(const control of ['id="finishPathPoints"','name="pointX"','name="pointY"','name="segmentLength"'])assert(markup.indexOf(control)<advanced);
    for(const control of ['name="cornerRadius"','id="finishPathAppend"','id="finishPathDelete"'])assert(markup.indexOf(control)>advanced);
  `);
});
