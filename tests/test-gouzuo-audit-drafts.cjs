'use strict';
// Exercise the shipped tool transitions and persistence controllers. The DOM
// seam supplies controls only; geometry, draft collection and history are real.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');

const source = fs.readFileSync(process.env.GOUZUO_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const scripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const commandIndex = scripts.findIndex(match => /id="gouzuo-command-core"/.test(match[1]));
const ui = scripts.find(match => match[2].includes('/* DraftController —'))[2];
const pureControllers = ui.slice(ui.indexOf('/* DraftController —'), ui.indexOf('/* ShortcutController —'));

test('startup resumes the same tab, a fresh launch picks recent work and an embedded or broken file keeps priority',()=>{
  fixture().run(`
    let tick=1000;
    const tabStore=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)};};
    const left=tabStore(),right=tabStore();
    const start=(tab,seed=null,seedError=null)=>new GouzuoDrafts.DraftController({getStorage:()=>localStorage,getTabStorage:()=>tab,
      sessionId:'tab-'+(++tick),now:()=>++tick,legacyContext:()=>({seed,seedError})});
    const leftDoc=C.makeDocument('free',{projectId:'left-project'}),rightDoc=C.makeDocument('free',{projectId:'right-project'});
    leftDoc.title='左圖';rightDoc.title='右圖';
    const a=start(left), b=start(right); a.initialize(leftDoc); b.initialize(rightDoc);
    a.saveNow(leftDoc);b.saveNow(rightDoc);a.release();b.release();
    const reopened=start(left),resumed=reopened.initialize(doc,{resumeBlank:true});
    assert.equal(resumed.document.title,'左圖');assert.equal(reopened.currentId(leftDoc.projectId),resumed.id);
    assert.equal(start(right).initialize(doc,{resumeBlank:true}).document.title,'右圖');
    const fresh=start(tabStore());assert.equal(fresh.initialize(doc,{resumeBlank:true}).document.title,'右圖');
    assert.equal(start(tabStore(),leftDoc).initialize(leftDoc,{resumeBlank:true}),null);
    assert.equal(start(tabStore(),null,'bad embedded file').initialize(doc,{resumeBlank:true}),null);
    reopened.release();fresh.release();
    resumed.document.title='左圖改稿';reopened.saveNow(resumed.document);
    assert.notEqual(reopened.currentId(leftDoc.projectId),resumed.id);
    assert.equal(reopened.inspect(resumed.id).document.title,'左圖');
    assert.equal(start(left).initialize(doc,{resumeBlank:true}).document.title,'左圖改稿');
  `);
});

test('cleanup protects recent work at deletion time, startup skips damaged revisions and preserves original bytes',()=>{
  fixture().run(`
    let tick=100;
    const make=()=>new GouzuoDrafts.DraftController({getStorage:()=>localStorage,sessionId:'s'+(++tick),now:()=>++tick});
    const other=C.makeDocument('free',{projectId:'another'}), a=make(), b=make();
    a.initialize(doc);a.saveNow(doc);a.release();
    b.initialize(other);b.saveNow(other);b.release();
    const browser=make();browser.initialize(C.makeDocument('free',{projectId:'empty'}));
    const recent=browser.entries().find(entry=>entry.document.projectId===other.projectId);
    assert(browser.protection(browser.entries(),'empty').protectedIds.has(recent.id));
    assert.equal(browser.remove([recent],'empty').removed,0);
    const corrupt='gouzuo.section.v3.item.broken.invalid';localStorage.setItem(corrupt,'broken');
    const newPage=make();assert.equal(newPage.initialize(doc,{resumeBlank:true}).id,recent.id);
    assert.equal(newPage.unreadable().length,1);assert.equal(localStorage.getItem(corrupt),'broken');
    const stale=new GouzuoDrafts.DraftController({getStorage:()=>localStorage,getTabStorage:()=>({getItem:()=>JSON.stringify({projectId:'deleted-project',id:'missing'})})});
    assert.equal(stale.initialize(doc,{resumeBlank:true}),null);assert.match(stale.resumeIssue,/這個分頁/);
    for(const key of [...storage.keys()])if(key!==corrupt)storage.delete(key);
    const onlyDamaged=make();assert.equal(onlyDamaged.initialize(doc,{resumeBlank:true}),null);
    assert.match(onlyDamaged.resumeIssue,/無法讀取/);assert.equal(localStorage.getItem(corrupt),'broken');
  `);
});
function actual(name) {
  const start = new RegExp('^  (?:async )?function ' + name + '\\(', 'm').exec(ui);
  assert(start, 'shipped function must exist: ' + name);
  for (let end = ui.indexOf('\n', start.index); end >= 0; end = ui.indexOf('\n', end + 1)) {
    const candidate = ui.slice(start.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; } catch (_) {}
  }
  throw Error('Cannot extract shipped function ' + name);
}
function actualCommitAdapter() {
  const marker='    commit: (state, transaction) => {',start=ui.indexOf(marker)+marker.indexOf('(state');
  assert(start>=marker.indexOf('(state'),'native GUI commit adapter exists');
  for(let end=ui.indexOf('\n',start);end>=0;end=ui.indexOf('\n',end+1)){
    const candidate=ui.slice(start,end);try{new vm.Script('('+candidate+')');return candidate;}catch(_){}
  }
  throw Error('Cannot extract native GUI commit adapter');
}
function fixture({storageEntries=[],projectId='audit-drafts'}={}) {
  const ctx = { console, assert, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Blob, initialStorageEntries:storageEntries, initialProjectId:projectId };
  ctx.window = ctx;
  vm.createContext(ctx);
  const run = code => vm.runInContext(code, ctx);
  for (const script of scripts.slice(2, commandIndex + 1)) run(script[2]);
  run(pureControllers);
  run(`
    const C=WoodCore,CMD=GouzuoCommand,R=WoodRender,sides={};
    let doc=C.makeDocument('free',{projectId:initialProjectId}),committedDoc=C.clone(doc),history=[{label:'unrelated material edit',doc:C.clone(doc)}],future=[];
    const sectionEditor=new GouzuoSectionEditor.SectionEditorController(),sectionEdit=sectionEditor.state;
    const sectionView={camera:{x:0,y:500,scale:1},size:{width:390,height:500}};
    const generationState={draft:null,fieldEdits:new Map(),composingFields:new Set()},sectionInput={current:null};
    const storage=new Map(initialStorageEntries),localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value)),removeItem:key=>storage.delete(key),key:index=>[...storage.keys()][index]??null,get length(){return storage.size;}};
    const draftController=new GouzuoDrafts.DraftController({getStorage:()=>localStorage,sessionId:'audit-session',now:()=>100000,setTimer:()=>1,clearTimer:()=>{}});
    draftController.initialize(doc);
    let scriptReplayActive=false,generationActive=false,elevationActive=false,rcEdit=null,scopedCommandsReady=true,scopedControlInternal=false,guiCommandInFlight=false,serial=0;
    const messages=[],formalHistoryCalls=[],controls=[],outputs=[],nodes=new Map(),document={activeElement:null},prefs={collapsed:false};
    const shortcutController={hasComposition:false},dialog={open:false,dataset:{}};
    function node(){return {dataset:{},textContent:'',innerHTML:'',disabled:false,hidden:false,style:{},setAttribute(name,value){this[name]=String(value);},focus(){document.activeElement=this;},querySelector:()=>null,querySelectorAll:()=>[],classList:{remove(){},add(){},toggle(){}}};}
    const $=selector=>{if(!nodes.has(selector)){if(/Form$/.test(selector))return null;nodes.set(selector,node());}return nodes.get(selector);};
    const panelBody=node(),esc=R.escape,showNumber=String;
    function status(text,error=false){messages.push({text,error});}
    function updateHeader(){syncMeasurementHistoryButtons();}function syncModeTools(){}function renderPanel(){}function draw(){}function layout(){}function focusDrawing(){}function restoreSectionOperationFields(){}
    function flushGeometryEdit(){return true;}function flushMaterialPlacementForm(){return true;}function cancelRegionZoom(){}function cancelGesture(){}function finishMaterialPlacement(){}
    function setTab(tab){sectionEdit.activeTab=tab;return true;}function leaveElevation(){elevationActive=false;return true;}function generationLeave(){generationActive=false;return true;}
    function mobilePlacementViewport(){return true;}function allocateGuiEntityIds(){return ['audit-id-'+(++serial)];}function referenceInputBusy(){return false;}
    function referenceToolMarkup(){return '';}function finishPathFormMarkup(){return '';}function syncReferenceTool(){}function syncReferencePathTool(){}
    function finishPathUndoPending(){return false;}function requestHistoryNavigation(direction){formalHistoryCalls.push(direction);}
    function hasPendingDocumentEdit(){return false;}function geometryGestureActive(){return false;}function hasPendingGeometryEdit(){return false;}function hasPendingNoteDraft(){return false;}
    function openDialog(title,markup,options={}){
      dialog.open=true;dialog.dataset.surface=options.surface;dialog.title=title;
      for(const match of (markup+(options.actions||'')).matchAll(/<[^>]*\\bid="([^"]+)"[^>]*>/g)){const control=node();control.disabled=/\\bdisabled\\b/.test(match[0]);nodes.set('#'+match[1],control);}
      const choices=[...markup.matchAll(/data-output-reference-draft="(\\d+)"/g)].map(match=>{const control=node();control.dataset.outputReferenceDraft=match[1];return control;});
      $('#dialogBody').querySelectorAll=selector=>selector==='[data-output-reference-draft]'?choices:[];
    }
    function closeDialog(){dialog.open=false;}
    function output(){outputs.push(C.clone(committedDoc));}
    function pathDraft(id='pending-path',overrides={}){return {projectId:doc.projectId,kind:'create',dirty:true,drawing:true,error:'',fieldError:'',lengthRaw:'',radiusRaw:'',pointRaw:null,undoStates:[],redoStates:[],undone:[],draft:{id,name:'待完成輪廓',points:[{id:id+'-a',x:20,y:100},{id:id+'-b',x:150,y:100}],closed:false,visible:true,locked:false},...overrides};}
    function lineDraft(id='pending-line',overrides={}){return {projectId:doc.projectId,kind:'create',dirty:true,error:'',raw:'125',draft:{id,name:'待完成基準線',axis:'y',position:125,reference:null,offset:0,visible:true,locked:false},...overrides};}
  `);
  const names = ['measurementToolActive','measurementHistoryReason','syncMeasurementHistoryButtons','measurementUndoPending','resetMeasurementPick','undo','redo','setMode','setModeInternal','setMeasurementAxisInternal','captureSectionTask','resumeSectionTask','referencePendingDrafts','ensureReferenceRecoveryCheckpoint','saveReferenceDraftsForRecovery','resumePendingReference','outputPendingItems','outputPendingNoticeMarkup','requestOutputReferenceChoice','presentDraftResult','savePendingDraftsNow','flushPendingDraftSave','finishPathCacheKey','finishPathDraftPending','readFinishPathCache','writeFinishPathCache','finishPathDefinition','finishPathHistoryState','finishPathSnapshot','cacheFinishPath','clearFinishPathCache','finishPathReturnMessage','closeReferencePathTool','beginReferencePathTool','cacheReferenceTool','persistReferenceLineDrafts','closeReferenceTool','beginReferenceTool'];
  run(names.map(actual).join('\n'));
  const measureStart = ui.indexOf("        case 'tool.set':"), measureEnd = ui.indexOf("        case 'view.region.begin':", measureStart);
  assert(measureStart >= 0 && measureEnd > measureStart, 'native measure command adapter exists');
  run(`function scopedGuiControl(op,a){controls.push({op,a:C.clone(a)});let value;const context={command:{commandId:'audit-measure',meta:{source:'test'}}};switch(op){${ui.slice(measureStart,measureEnd)}default:throw Error(op);}updateHeader();return value||true;}`);
  const unloadStart = ui.indexOf('  window.addEventListener("beforeunload",'), unloadEnd = ui.indexOf('  document.addEventListener("visibilitychange",', unloadStart);
  assert(unloadStart >= 0 && unloadEnd > unloadStart, 'native beforeunload registration exists');
  run(`const listeners={};window.addEventListener=(name,fn)=>{listeners[name]=fn;};` + ui.slice(unloadStart, unloadEnd));
  return {run,ctx};
}

function recoveryFixture(options={}) {
  const f=fixture(options);
  f.run(`
    const DRAFT_LIMIT=GouzuoDrafts.DRAFT_LIMIT,recoveryNodes=new Map(),replacementCalls=[],transactions=[];
    const $$=selector=>recoveryNodes.get(selector)||[],originalOpenDialog=openDialog;
    openDialog=(title,markup,options={})=>{
      originalOpenDialog(title,markup,options);recoveryNodes.clear();
      for(const [attribute,property] of [['restore-draft','restoreDraft'],['delete-draft','deleteDraft'],['pending-draft','pendingDraft']]){
        const pattern=new RegExp('<[^>]*data-'+attribute+'="([^"]+)"[^>]*>','g'),buttons=[];
        for(const match of markup.matchAll(pattern)){const button=node();button.dataset[property]=match[1];button.disabled=/\\bdisabled\\b/.test(match[0]);buttons.push(button);}
        recoveryNodes.set('[data-'+attribute+']',buttons);
      }
    };
    function generationIOFlush(){return true;}function generationIOBodyCount(){return 0;}function icon(){return '';}function saveJSON(){}
    function clearNoteInputDraft(){sectionEditor.clearNoteInputDraft(doc);}function fit(){}
    function commandViewSnapshot(){return null;}function commandHistoryBusyReason(){return '';}
    function syncCommandActivity(){}function scheduleGuiIntentDrain(){}function scheduleDeferredGuiActionReplay(){}
    function refreshSpaceAfterEnvironmentEdit(){}function generationSyncFromDocument(){}function syncSolidConflictNotice(){}function reportPresentationError(error){throw error;}
    const sectionPanelSurface={invalidate(){}},generationPanelSurface={invalidate(){}},guiOperationNames={};
    let commandCommitDepth=0,guiCommandCommitOptions=null,activeGuiLabel='',executorAsyncLabel='',guiCommandSequence=0,seedError=null;
    const markReplacement=draftController.markReplacement.bind(draftController);
    draftController.markReplacement=(...args)=>{replacementCalls.push(args);return markReplacement(...args);};
  `);
  f.run(['openDraftRecovery','touchDraftSession','commit','publishCommittedDocument','finishCommittedPresentation','scheduleSave','armDraftSave','buildGuiCommands','guiIntentLabel','guiCommandError','runGuiCommandsSync','runGuiCommandSync','finishPathSelectedPoint','validateFinishPathDraft','applyReferencePathTool'].map(actual).join('\n'));
  f.run(`
    const nativeCommit=${actualCommitAdapter()};
    const commandExecutor=CMD.createExecutor({enableOrthogonalRC:true,snapshot:()=>({document:C.clone(doc),view:commandViewSnapshot()}),commit:(state,transaction)=>{transactions.push(C.clone(transaction));return nativeCommit(state,transaction);}});
  `);
  return f;
}

test('measurement first pick and chosen axis survive explicit pan, then explicit exit clears the session', () => {
  fixture().run(`
    setMode('measure');setMeasurementAxisInternal('y');scopedGuiControl('measure.pick',{reference:{value:25},world:{x:25,y:80}});
    const point=JSON.stringify(sectionEdit.measurePoints),revision=CMD.documentHash(doc),undoCount=history.length;
    setMode('measure');assert.equal(sectionEdit.measureAxis,'y');assert.equal(JSON.stringify(sectionEdit.measurePoints),point,'pressing the active measurement control again keeps the endpoint and axis');
    assert.equal(setMode('pan'),true);assert.equal(sectionEdit.mode,'pan');assert.equal(sectionEdit.measurePan,true);assert.equal(JSON.stringify(sectionEdit.measurePoints),point);
    setMode('pan');assert.equal(JSON.stringify(sectionEdit.measurePoints),point,'pressing the active pan control again does not discard the endpoint');
    assert.equal(setMode('measure'),true);assert.equal(sectionEdit.mode,'measure');assert.equal(sectionEdit.measureAxis,'y');assert.equal(JSON.stringify(sectionEdit.measurePoints),point);
    assert.equal(setMode('select'),true);assert.equal(sectionEdit.measurePoints.length,0);assert.equal(sectionEdit.measurePan,false);assert.equal(sectionEdit.measureUndone.length,0);
    assert.equal(CMD.documentHash(doc),revision);assert.equal(history.length,undoCount);
  `);
});

test('header undo and redo correct pending measurement endpoints without touching unrelated formal history', async () => {
  const f=fixture();
  f.run(`setMode('measure');scopedGuiControl('measure.pick',{reference:{value:10},world:{x:10,y:40}});const revision=CMD.documentHash(doc),first=C.clone(sectionEdit.measurePoints);assert.equal($('#undo').disabled,false);`);
  await f.run('undo()');
  f.run(`assert.equal(sectionEdit.measurePoints.length,0);assert.equal(formalHistoryCalls.length,0);assert.equal($('#redo').disabled,false);assert.equal($('#undo').disabled,true);`);
  await f.run('redo()');
  f.run(`assert.equal(sectionEdit.measurePoints[0].world.x,first[0].world.x);assert.equal(sectionEdit.measurePoints[0].world.y,first[0].world.y);assert.equal(formalHistoryCalls.length,0);assert.equal(CMD.documentHash(doc),revision);assert.equal(history.length,1);`);
});

test('zero-axis recovery can undo two picks and redo them while temporarily panning', () => {
  fixture().run(`
    setMode('measure');setMeasurementAxisInternal('x');
    scopedGuiControl('measure.pick',{reference:{value:10},world:{x:10,y:40}});
    const value=scopedGuiControl('measure.pick',{reference:{value:10},world:{x:10,y:140}});assert.equal(value.awaitingAxis,true);
    const first=C.clone(sectionEdit.measurePoints[0]),second=C.clone(sectionEdit.measurePending);
    assert.equal(measurementUndoPending(),true);assert.equal(sectionEdit.measurePending,null);assert.equal(sectionEdit.measurePoints.length,1);
    assert.equal(measurementUndoPending(),true);assert.equal(sectionEdit.measurePoints.length,0);
    setMode('pan');measurementUndoPending(true);assert.equal(sectionEdit.mode,'pan');assert.equal(sectionEdit.measurePan,true);assert.equal(sectionEdit.measurePoints[0].world.y,first.world.y);
    measurementUndoPending(true);assert.equal(sectionEdit.measurePending.world.y,second.world.y);assert.equal(sectionEdit.mode,'pan');assert.equal((doc.dimensions||[]).length,0);
    setMode('measure');assert.equal(sectionEdit.measurePending.world.y,140);
  `);
});

test('reselecting the first measurement point is reversible, and a replacement pick discards only its local redo', () => {
  fixture().run(`
    setMode('measure');scopedGuiControl('measure.pick',{reference:{value:10},world:{x:10,y:40}});
    assert.equal(resetMeasurementPick(),true);assert.equal(controls.at(-1).op,'measure.cancel');assert.equal(sectionEdit.measurePoints.length,0);assert.equal(sectionEdit.measureUndone.length,1);
    measurementUndoPending(true);assert.equal(sectionEdit.measurePoints[0].world.x,10);
    measurementUndoPending();scopedGuiControl('measure.pick',{reference:{value:70},world:{x:70,y:80}});
    assert.equal(sectionEdit.measureUndone.length,0);assert.equal(sectionEdit.measurePoints[0].world.x,70);assert.equal(measurementUndoPending(true),true);assert.equal(formalHistoryCalls.length,0);
  `);
});

test('active, parked and persisted reference drafts are deduplicated and restricted to the current project', () => {
  fixture().run(`
    const active=pathDraft();sectionEdit.referencePathTool=active;
    sectionEdit.referencePathDrafts={new:pathDraft(),foreign:pathDraft('foreign',{projectId:'other-project'}),deleted:pathDraft('deleted',{kind:'edit'})};
    localStorage.setItem(finishPathCacheKey(),JSON.stringify({key:'new',value:pathDraft()}));
    localStorage.setItem('gouzuo.reference-line-drafts.'+doc.projectId,JSON.stringify({new:lineDraft()}));
    const entries=referencePendingDrafts();assert.equal(entries.length,2);assert.equal(entries[0].tool,active);assert.equal(entries[0].active,true);assert.equal(entries[1].type,'line');
    doc.referencePaths=[C.clone(active.draft)];sectionEdit.referencePathTool=null;assert.equal(referencePendingDrafts().length,1,'a create already committed is not a pending duplicate');
  `);
});

test('returning from an unfinished path prompts before export; choosing committed-only leaves the parked draft intact', () => {
  fixture().run(`
    sectionEdit.referencePathTool=pathDraft();const geometry=JSON.stringify(sectionEdit.referencePathTool.draft),revision=CMD.documentHash(doc);
    closeReferencePathTool();assert.equal(sectionEdit.referencePathTool,null);assert.equal(referencePendingDrafts().length,1);
    assert.equal(requestOutputReferenceChoice('專案 JSON',output),false);assert.equal(outputs.length,0);assert.equal($('#outputApplyReference').disabled,true);
    $('#outputConfirmedOnly').onclick();assert.equal(outputs.length,1);assert.equal((outputs[0].referencePaths||[]).length,0);assert.equal(CMD.documentHash(doc),revision);
    assert.equal(JSON.stringify(referencePendingDrafts()[0].tool.draft),geometry);
    requestOutputReferenceChoice('專案 JSON',output);$('#outputDraftReturn').onclick();assert.equal(dialog.open,false);assert.equal(JSON.stringify(sectionEdit.referencePathTool.draft),geometry);assert.equal(outputs.length,1);
  `);
});

test('multiple parked draft choices resume the selected reference without applying another draft', () => {
  fixture().run(`
    sectionEdit.referencePathDrafts.new=pathDraft();sectionEdit.referenceDrafts.new=lineDraft();
    const revision=CMD.documentHash(doc);requestOutputReferenceChoice('工程圖',output);
    const choices=$('#dialogBody').querySelectorAll('[data-output-reference-draft]');assert.equal(choices.length,2);assert.equal($('#outputApplyReference').disabled,true);
    choices[1].onclick();assert.equal(sectionEdit.referenceTool.draft.id,'pending-line');assert.equal(sectionEdit.referencePathDrafts.new.draft.id,'pending-path');assert.equal(CMD.documentHash(doc),revision);assert.equal(outputs.length,0);
  `);
});

test('export approval is invalidated when draft points change even if the committed project is unchanged', () => {
  fixture().run(`
    sectionEdit.referencePathTool=pathDraft();const revision=CMD.documentHash(doc);requestOutputReferenceChoice('專案 JSON',output);
    assert.equal($('#outputApplyReference').disabled,false);sectionEdit.referencePathTool.draft.points[1].x=200;
    $('#outputApplyReference').onclick();assert.equal(outputs.length,0);assert.equal(CMD.documentHash(doc),revision);assert(messages.at(-1).text.includes('已變更'));assert.equal(dialog.open,true);
  `);
});

test('choosing a parked new path resumes that draft even when a different saved path was edited most recently', () => {
  fixture().run(`
    const creation=pathDraft('new-work'),editing=pathDraft('saved-work',{kind:'edit'});
    doc.referencePaths=[C.clone(editing.draft)];committedDoc=C.clone(doc);
    sectionEdit.referencePathDrafts={new:creation,'saved-work':editing};sectionEdit.referencePathLastDraftKey='saved-work';
    localStorage.setItem(finishPathCacheKey(),JSON.stringify({key:'saved-work',value:editing}));
    const selected=referencePendingDrafts().find(entry=>entry.tool.draft.id==='new-work');
    assert.equal(resumePendingReference(selected),true);assert.equal(sectionEdit.referencePathTool.draft.id,'new-work');assert.equal(sectionEdit.referencePathTool.kind,'create');
    assert.equal(sectionEdit.referencePathDrafts['saved-work'].dirty,true);
  `);
});

test('the real recovery dialog imports an unfinished-path project through the native command and commit, preserving its identity', () => {
  const before=fixture();
  before.run(`
    assert.equal(draftController.entries().length,0);sectionEdit.referencePathTool=pathDraft();closeReferencePathTool();
    const entries=draftController.entries();assert.equal(entries.length,1);assert.equal(entries[0].document.projectId,doc.projectId);assert.equal((entries[0].document.referencePaths||[]).length,0);draftController.release();
  `);
  const after=recoveryFixture({storageEntries:before.run('[...storage]'),projectId:'fresh-page'});
  after.run(`
    assert.equal(doc.projectId,'fresh-page');assert.equal(referencePendingDrafts().length,0,'a new page must not auto-load another project');
    openDraftRecovery();const sourceEntry=draftController.entries().find(entry=>entry.document.projectId==='audit-drafts'),button=$$('[data-restore-draft]').find(button=>button.dataset.restoreDraft===sourceEntry.id);
    assert(button&&!button.disabled);button.onclick();assert.equal($('#draftActionError').textContent,'');assert.equal(dialog.open,false);
    assert.equal(transactions.at(-1).commands[0].op,'project.import');assert.equal(doc.projectId,sourceEntry.document.projectId);assert.equal(committedDoc.projectId,sourceEntry.document.projectId);
    assert.deepEqual(replacementCalls.at(-1),[sourceEntry.document.projectId,sourceEntry.id]);assert.equal((doc.referencePaths||[]).length,0);
    beginReferencePathTool();assert.equal(sectionEdit.referencePathTool.draft.id,'pending-path');assert.equal(sectionEdit.referencePathTool.draft.points.length,2);
    flushPendingDraftSave();assert.notEqual(draftController.currentId(doc.projectId),sourceEntry.id,'the working branch forks while project identity stays stable');
    assert(draftController.entries().some(entry=>entry.id===sourceEntry.id),'the source browser backup remains available');
  `);
});

test('all parked path drafts survive a fresh session and actual browser-recovery selection without entering the formal document', () => {
  const before=recoveryFixture();
  before.run(`
    for(const id of ['outline-a','outline-b'])runGuiCommandSync('referencePath.create',pathDraft(id).draft,{label:'seed existing outline'});
    for(const [id,length] of [['outline-a',240],['outline-b',360]]){
      sectionEdit.referencePathTool=pathDraft(id,{kind:'edit',before:JSON.stringify(C.getReferencePath(doc,id))});sectionEdit.referencePathTool.draft.points[1].x=length;closeReferencePathTool();
    }
    sectionEdit.referencePathTool=pathDraft('new-outline');closeReferencePathTool();
    const saved=JSON.parse(localStorage.getItem(finishPathCacheKey()));assert.equal(saved.version,2);assert.equal(Object.keys(saved.drafts).length,3);assert.equal(saved.value.draft.id,'new-outline');
    assert.equal(referencePendingDrafts().length,3);assert.equal(doc.referencePaths.length,2);savePendingDraftsNow();draftController.release();
  `);
  const after=recoveryFixture({storageEntries:before.run('[...storage]'),projectId:'reloaded-page'});
  after.run(`
    openDraftRecovery();const button=$$('[data-restore-draft]').find(button=>!button.disabled);assert(button);button.onclick();
    assert.equal($('#draftActionError').textContent,'');assert.equal(doc.projectId,'audit-drafts');assert.equal(referencePendingDrafts().length,3);
    assert.equal(doc.referencePaths.length,2);assert.equal(C.getReferencePath(doc,'outline-a').points[1].x,150);assert.equal(C.getReferencePath(doc,'outline-b').points[1].x,150);
    for(const [id,length] of [['outline-a',240],['outline-b',360],['new-outline',150]]){
      const entry=referencePendingDrafts().find(entry=>entry.tool.draft.id===id);assert(entry);resumePendingReference(entry);assert.equal(sectionEdit.referencePathTool.draft.id,id);assert.equal(sectionEdit.referencePathTool.draft.points[1].x,length);closeReferencePathTool();
    }
    assert.equal(referencePendingDrafts().length,3);assert.equal(Object.keys(readFinishPathCache().drafts).length,3);
  `);
});

test('legacy single-path cache migrates into the collection and explicit apply or discard removes only its matching draft', () => {
  const f=recoveryFixture();
  f.run(`
    for(const id of ['legacy-outline','other-outline'])runGuiCommandSync('referencePath.create',pathDraft(id).draft,{label:'seed existing outline'});
    const legacy=pathDraft('legacy-outline',{kind:'edit',before:JSON.stringify(C.getReferencePath(doc,'legacy-outline'))});legacy.draft.points[1].x=210;
    localStorage.setItem(finishPathCacheKey(),JSON.stringify({key:'legacy-outline',value:legacy}));
    sectionEdit.referencePathTool=pathDraft('other-outline',{kind:'edit',before:JSON.stringify(C.getReferencePath(doc,'other-outline'))});sectionEdit.referencePathTool.draft.points[1].x=310;closeReferencePathTool();
    assert.equal(referencePendingDrafts().length,2);assert.equal(Object.keys(readFinishPathCache().drafts).length,2);
    beginReferencePathTool({id:'legacy-outline'});sectionEdit.referencePathTool.drawing=false;
    assert.equal(applyReferencePathTool(),true);assert.equal(C.getReferencePath(doc,'legacy-outline').points[1].x,210);
    closeReferencePathTool();assert.equal(referencePendingDrafts().length,1);assert.equal(Object.keys(readFinishPathCache().drafts).length,1,'returning from an applied tool must not resurrect its draft');
    beginReferencePathTool({id:'other-outline'});assert.equal(sectionEdit.referencePathTool.draft.points[1].x,310);closeReferencePathTool({cache:false});
    assert.equal(referencePendingDrafts().length,0);assert.equal(localStorage.getItem(finishPathCacheKey()),null);assert.equal(C.getReferencePath(doc,'other-outline').points[1].x,150);
  `);
});

test('a failed collection write keeps the previous stored draft and every in-memory draft available for retry', () => {
  fixture().run(`
    sectionEdit.referencePathTool=pathDraft('new-outline');closeReferencePathTool();
    const previous=localStorage.getItem(finishPathCacheKey()),setItem=localStorage.setItem;
    const other=pathDraft('existing-outline',{kind:'edit'});doc.referencePaths=[C.clone(other.draft)];committedDoc=C.clone(doc);other.draft.points[1].x=320;
    localStorage.setItem=(key,value)=>{if(key===finishPathCacheKey())throw Error('quota exhausted');return setItem(key,value);};
    sectionEdit.referencePathTool=other;cacheFinishPath();
    assert.equal(localStorage.getItem(finishPathCacheKey()),previous);assert.equal(referencePendingDrafts().length,2);assert(messages.some(message=>message.error&&message.text.includes('暫存無法寫入')));
    localStorage.setItem=setItem;cacheFinishPath();assert.equal(Object.keys(readFinishPathCache().drafts).length,2);assert.equal(referencePendingDrafts().length,2);
  `);
});

test('reference-line inputs survive a page session, while explicit discard removes their recovery entry', () => {
  fixture().run(`
    sectionEdit.referenceTool=lineDraft();cacheReferenceTool();assert.equal(draftController.entries().length,1);
    const saved=JSON.stringify(sectionEdit.referenceTool.draft);sectionEdit.referenceTool=null;sectionEdit.referenceDrafts={};
    beginReferenceTool();assert.equal(JSON.stringify(sectionEdit.referenceTool.draft),saved);assert.equal(referencePendingDrafts().length,1);
    closeReferenceTool({cache:false});assert.equal(referencePendingDrafts().length,0);assert.deepEqual(JSON.parse(localStorage.getItem('gouzuo.reference-line-drafts.'+doc.projectId)),{});
  `);
});

test('beforeunload warns for a parked reference draft even after a committed backup, but not an empty tool', () => {
  fixture().run(`
    draftController.markBackup(committedDoc);sectionEdit.referencePathTool=pathDraft();closeReferencePathTool();
    const event={prevented:false,preventDefault(){this.prevented=true;}};listeners.beforeunload(event);assert.equal(event.prevented,true);assert.equal(event.returnValue,'');
    clearFinishPathCache(sectionEdit.referencePathDrafts.new);sectionEdit.referencePathTool=pathDraft('empty',{dirty:false,draft:{id:'empty',name:'新輪廓',points:[],closed:false,visible:true,locked:false}});
    const empty={prevented:false,preventDefault(){this.prevented=true;}};listeners.beforeunload(empty);assert.equal(empty.prevented,false);
  `);
});
