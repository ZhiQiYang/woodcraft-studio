'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const source=process.argv[2]||path.resolve(__dirname,fs.existsSync(path.join(__dirname,'index.html'))?'index.html':'../public/apps/gouzuo/index.html');
function make(){return fixture(source);}
function interactive(f){f.run(`
 window.innerWidth=1200;window.innerHeight=800;nodes.set('app',{inert:false});commandRecorder.suspended=0;
 draftController.pause=()=>{};draftController.resume=()=>{};
 function persistPrefs(){}function armDraftSave(){}function reportPresentationError(error){throw error;}
 function captureRuntime(){return {doc:C.clone(doc),committed:C.clone(committedDoc),history:C.clone(history),future:C.clone(future),view:commandViewSnapshot()};}
 function runtimeRollback(before){doc=C.clone(before.doc);committedDoc=C.clone(before.committed);history=C.clone(before.history);future=C.clone(before.future);}
 `);}
function exportsFixture(){
 const f=make();
 const names=['hasPendingDocumentEdit','finishPathCacheKey','readFinishPathCache','finishPathDraftPending','referencePendingDrafts','resumePendingReference','outputPendingItems','outputPendingNoticeMarkup','requestOutputReferenceChoice','markOutputBackup','saveJSON','saveCommittedJSON','saveHTML','saveCommittedHTML'];
 for(const name of names)if(f.source.includes('function '+name+'('))f.run(f.actual(name));
 f.run(`const downloads=[],backups=[];nodes.set('dialogBody',{querySelectorAll:()=>[]});function cancelGesture(){}function generationIOActive(){return false;}function showDownload(blob,name,message){downloads.push({blob,name,message});}draftController.markBackup=value=>backups.push(C.clone(value));`);
 return f;
}
function pendingPath(f){f.run(`sectionEdit.referencePathTool={projectId:doc.projectId,kind:'create',dirty:true,drawing:false,error:'',fieldError:'',lengthRaw:'',radiusRaw:'',pointRaw:null,draft:{id:'pending-outline',name:'待套用輪廓',points:[{id:'p1',x:0,y:1200},{id:'p2',x:100,y:1200}],closed:false,visible:true,locked:false}};`);}

test('agent IO: document edits invalidate cached JSON before reopening or copying',()=>{
 const f=make();f.run(`openTextTransferDialog();$('#textTransferReadJson').onclick();const old=$('#textTransferOutput').value;assert(old);assert.equal($('#textTransferOutput').dataset.projectId,doc.projectId);runGuiCommandSync('project.rename',{title:'updated project'},{});$('#textTransferDone').onclick();openTextTransferDialog();assert.equal($('#textTransferOutput').value,'');assert.equal($('#textTransferSelectOutput').disabled,true);assert($('#textTransferOutputInfo').textContent.includes('已更新'));assert.equal(doc.title,'updated project');`);
});
test('agent IO: SVG scope changes invalidate on copy, while JSON ignores view-only changes',()=>{
 const f=make();f.run(`openTextTransferDialog();$('#textTransferReadSvg').onclick();assert($('#textTransferOutput').value.startsWith('<svg'));currentOutputRecipe=()=>({view:'section',detail:false,environmentDisplay:'solid',date:null});let prevented=false;$('#textTransferOutput').oncopy({preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal($('#textTransferOutput').value,'');$('#textTransferReadJson').onclick();const json=$('#textTransferOutput').value;currentOutputRecipe=()=>({view:'generation',mode:'model',scope:'structure',selectedIds:[],yaw:20,pitch:30,sliceZ:0,direction:1});$('#textTransferSelectOutput').onclick();assert.equal($('#textTransferOutput').value,json);assert.equal($('#textTransferOutput').selectionEnd,json.length);`);
});
test('agent IO: failed new SVG read never leaves an earlier JSON artifact selectable',()=>{
 make().run(`openTextTransferDialog();$('#textTransferReadJson').onclick();assert($('#textTransferOutput').value);currentOutputRecipe=()=>({view:'generation',mode:'model',scope:'structure',selectedIds:[],yaw:20,pitch:30,sliceZ:0,direction:1});$('#textTransferReadSvg').onclick();assert.equal($('#textTransferOutput').value,'');assert.equal($('#textTransferSelectOutput').disabled,true);assert($('#textTransferError').textContent);assert($('#textTransferOutputInfo').textContent.includes('未產生成果'));`);
});
test('agent IO: unchanged cached artifacts remain selectable with original source revision',()=>{
 make().run(`openTextTransferDialog();$('#textTransferReadJson').onclick();const text=$('#textTransferOutput').value,revision=$('#textTransferOutput').dataset.documentRevision;$('#textTransferDone').onclick();openTextTransferDialog();assert.equal($('#textTransferOutput').value,text);assert.equal($('#textTransferOutput').dataset.documentRevision,revision);$('#textTransferSelectOutput').onclick();assert.equal($('#textTransferOutput').selectionEnd,text.length);`);
});
test('agent IO: Agent handoff checks revision and only prepares import confirmation',()=>{
 make().run(`const before=CMD.documentHash(doc),text=JSON.stringify(makeScript([makeCommand('project.rename',{title:'not applied yet'})]));assert.equal(openAgentScriptInTextTransfer(text,before),true);assert.equal($('#textTransferInput').value,text);assert.equal($('#textTransferApply').disabled,false);assert.equal(CMD.documentHash(doc),before);assert.equal(calls.length,0);assert.throws(()=>openAgentScriptInTextTransfer('{}','sha256:'+'0'.repeat(64)),error=>error.code==='COMMAND_REVISION_MISMATCH');assert.equal($('#textTransferInput').value,text);`);
});

for(const runtime of ['document','output','interactive']){
 test(`agent IO: ${runtime} preserves missing-argument error and failing command ID, rolls back earlier commands`,async()=>{
  const f=make();interactive(f);
  f.run(`const before=CMD.documentHash(doc),sequence=commandExecutor.sequence();const good=makeCommand('project.rename',{title:'must roll back'}),bad=makeCommand('material.create',{id:'incomplete-material'}),script=makeScript([good,bad]);const direct=CMD.createDocumentRuntime({document:doc}).executeBatch([bad]);assert.equal(direct.ok,false);assert.equal(direct.error.code,'COMMAND_ARGS_INVALID');assert.equal(direct.error.details,undefined);`);
  const result=await f.run(`commandExecutor.execute(makeCommand('script.replay',{script,runtime:${JSON.stringify(runtime)},verifyHashes:true}))`);
  assert.equal(result.ok,false);assert.equal(result.error.code,'COMMAND_ARGS_INVALID');assert.match(result.error.message,/name/);
  f.ctx.receipt=result;f.run(`assert.equal(receipt.error.message,direct.error.message);assert.equal(receipt.error.details.commandId,bad.commandId);assert.equal(Object.hasOwn(receipt.error.details,'details'),false);assert.equal(CMD.documentHash(doc),before);assert.equal(CMD.documentHash(committedDoc),before);assert.equal(commandExecutor.sequence(),sequence);assert.throws(()=>CMD.cloneData({bad:undefined}),error=>error.code==='COMMAND_DATA_INVALID');`);
 });
 test(`agent IO: ${runtime} preserves native geometry error details for the failing member of an atomic batch`,async()=>{
  const f=make();interactive(f);
  f.run(`const before=CMD.documentHash(doc);const good=makeCommand('project.rename',{title:'must not survive'}),bad=makeCommand('referencePath.create',{id:'bad-radius',name:'radius',points:[{id:'a',x:0,y:500},{id:'b',x:100,y:500,radius:9999},{id:'c',x:100,y:600}],closed:false,visible:true,locked:false});const script=makeScript([good,bad],{batches:[[good.commandId,bad.commandId]]});const direct=CMD.createDocumentRuntime({document:doc}).executeBatch([good,bad]);assert.equal(direct.ok,false);assert.equal(direct.error.code,'REFERENCE_PATH_RADIUS_INVALID');assert(direct.error.details);`);
  const result=await f.run(`commandExecutor.execute(makeCommand('script.replay',{script,runtime:${JSON.stringify(runtime)},verifyHashes:true}))`);
  assert.equal(result.ok,false);assert.equal(result.error.code,'REFERENCE_PATH_RADIUS_INVALID');f.ctx.receipt=result;
  f.run(`assert.equal(receipt.error.details.commandId,bad.commandId);assert.deepEqual(receipt.error.details.details,direct.error.details);assert.equal(CMD.documentHash(doc),before);assert.equal(CMD.documentHash(committedDoc),before);`);
 });
 test(`agent IO: ${runtime} hash mismatch preserves the complete pre-replay project`,async()=>{
  const f=make();interactive(f);
  f.run(`const before=CMD.documentHash(doc);const script=makeScript([makeCommand('project.rename',{title:'wrong expected hash'})],{expectedHashes:{document:'sha256:'+'0'.repeat(64)}});`);
  const result=await f.run(`commandExecutor.execute(makeCommand('script.replay',{script,runtime:${JSON.stringify(runtime)},verifyHashes:true}))`);
  assert.equal(result.ok,false);assert.equal(result.error.code,'SCRIPT_HASH_MISMATCH');f.run(`assert.equal(CMD.documentHash(doc),before);assert.equal(CMD.documentHash(committedDoc),before);`);
 });
}

test('agent IO: replay result distinguishes provided, missing and disabled expected checks',()=>{
 make().run(`const plain=makeScript([]),result={commands:0};const missing=replayVerificationSummary(plain,result);assert.equal(missing.expectedDocument,'not-provided');assert(replayCompletionMessage(plain,result).includes('未提供預期成果'));const partial=makeScript([],{expectedHashes:{document:'sha256:'+'0'.repeat(64)},expectedArtifacts:[]});const checked=replayVerificationSummary(partial,result);assert.equal(checked.expectedDocument,'passed');assert.equal(checked.expectedGeometry,'not-provided');assert.equal(checked.expectedArtifacts,'passed');assert.equal(replayVerificationSummary(partial,result,false).expectedDocument,'not-run');assert(replayCompletionMessage(partial,{commands:0,presentationError:{code:'test'}}).includes('畫面尚待恢復'));`);
});
test('agent IO: file and text replay use the same honest completion message without expected hashes',async()=>{
 const a=make();a.run(`const text=JSON.stringify(makeScript([makeCommand('project.rename',{title:'success'})]));prepareUI(text);$('#textTransferApply').onclick();`);await a.run(`$('#textTransferConfirm').onclick()`);const textMessage=a.run(`messages.at(-1).text`);
 const b=make(),start=b.source.indexOf("  let scriptImportRuntime='interactive';"),end=b.source.indexOf('  $("#importFile").addEventListener',start);
 assert(start>0&&end>start);b.run(`nodes.set('scriptImportFile',node('scriptImportFile'));function guiCommandError(result){return new CMD.CommandError(result.error.code,result.error.message,result.error.details);}`);b.run(b.source.slice(start,end));
 b.run(`scriptImportRuntime='output';const text=JSON.stringify(makeScript([makeCommand('project.rename',{title:'success'})]));`);
 await b.run(`$('#scriptImportFile').listeners.change({target:{value:'file.json',files:[{size:text.length,text:async()=>text}]}})`);
 const fileMessage=b.run(`messages.at(-1).text`);assert.equal(fileMessage,textMessage);assert.match(fileMessage,/未提供預期成果/);assert.doesNotMatch(fileMessage,/文件與幾何雜湊驗證通過/);
});

test('agent IO: completed, pending and empty reference tools have distinct return messages',()=>{
 const f=make();f.run(f.actual('finishPathReturnMessage'));f.run(f.actual('closeReferencePathTool'));
 f.run(`function referenceInputBusy(){return false;}function cacheFinishPath(){}function clearFinishPathCache(){}function cancelGesture(){}function resumeSectionTask(){return null;}function syncModeTools(){}function restoreSectionOperationFields(){}function layout(){}function returnTool(tool,options){sectionEdit.referencePathTool={projectId:doc.projectId,previousMode:'select',...tool};closeReferencePathTool(options);return messages.at(-1).text;}assert(returnTool({kind:'edit',dirty:false,drawing:false,draft:{points:[{},{}]}}).includes('已保存'));assert(!messages.at(-1).text.includes('未完成'));assert(returnTool({kind:'create',dirty:true,draft:{points:[{},{}]}}).includes('尚未加入專案'));assert(returnTool({kind:'create',dirty:false,draft:{points:[]}}).includes('尚未新增'));assert(returnTool({kind:'edit',dirty:true,draft:{points:[{},{}]}},{cache:false}).includes('已放棄本次修改'));`);
});

test('agent IO: JSON export offers a pure committed version and preserves dirty reference draft',async()=>{
 const f=exportsFixture();pendingPath(f);
 f.run(`const before=CMD.documentHash(doc),draftBefore=JSON.stringify(sectionEdit.referencePathTool);saveJSON();assert.equal(dialog.dataset.surface,'output-reference-choice');assert.equal(downloads.length,0);assert.equal(counts.apply,0);$('#outputConfirmedOnly').onclick();assert.equal(downloads.length,1);assert.equal(CMD.documentHash(doc),before);assert.equal(JSON.stringify(sectionEdit.referencePathTool),draftBefore);assert.equal(counts.flush,0);assert.equal(counts.apply,0);assert(downloads[0].message.includes('完成面輪廓'));`);
 const text=await f.run(`downloads[0].blob.text()`);assert.equal((JSON.parse(text).referencePaths||[]).length,0);
});
test('agent IO: explicit apply-and-export submits one real reference command then exports that revision',async()=>{
 const f=exportsFixture();pendingPath(f);
 f.run(f.actual('applyReferencePathTool'));f.run(f.actual('validateFinishPathDraft'));f.run(f.actual('finishPathDefinition'));
 f.run(`function referenceInputBusy(){return false;}function finishPathSelectedPoint(){return null;}function clearFinishPathCache(){}syncReferencePathTool=()=>{};nodes.set('referencePathForm',{elements:{cornerRadius:{disabled:true}}});saveJSON();assert.equal($('#outputApplyReference').disabled,false);$('#outputApplyReference').onclick();assert.equal(downloads.length,1);assert.equal(calls.filter(c=>c.op==='referencePath.create').length,1);assert.equal(doc.referencePaths.length,1);assert.equal(sectionEdit.referencePathTool.dirty,false);assert.equal(counts.flush,0);`);
 const text=await f.run(`downloads[0].blob.text()`);assert.equal(JSON.parse(text).referencePaths.length,1);
});
test('agent IO: placement ghost causes no confirmation loop and is not committed by export',async()=>{
 const f=exportsFixture();f.run(`sectionEdit.placement={draft:{name:'next ghost'}};const before=CMD.documentHash(doc);saveJSON();assert.equal(downloads.length,1);assert.equal(dialog.open,false);assert.equal(counts.apply,0);assert.equal(counts.flush,0);assert.equal(CMD.documentHash(doc),before);assert.equal(sectionEdit.placement.draft.name,'next ghost');assert(downloads[0].message.includes('待放材料'));`);
});
test('agent IO: v23 resize, fit and pending dimension drafts are described and excluded',async()=>{
 const f=exportsFixture();f.run(`sectionEdit.materialResize={id:'preview-only'};sectionEdit.measurePending={x:10,y:10};sectionEdit.placement={fit:{plan:{}}};generationState.draft={kind:'create'};const before=CMD.documentHash(doc);saveJSON();assert.equal(downloads.length,1);assert.equal(CMD.documentHash(doc),before);assert.equal(counts.apply,0);assert.equal(counts.flush,0);for(const label of ['裁長','裁放','尺寸標註','生成預覽'])assert(downloads[0].message.includes(label));assert(sectionEdit.materialResize&&sectionEdit.measurePending&&sectionEdit.placement.fit&&generationState.draft);`);
 const text=await f.run(`downloads[0].blob.text()`);assert.equal(JSON.parse(text).dimensions.length,0);
});
test('agent IO: unsupported RC HTML is rejected before reference application or field flush',()=>{
 const f=exportsFixture();pendingPath(f);f.run(`doc.rcModel={};committedDoc.rcModel={};saveHTML();assert.equal(counts.apply,0);assert.equal(counts.flush,0);assert.equal(downloads.length,0);assert.equal(dialog.open,false);assert(messages.at(-1).text.includes('尚未支援'));assert.equal(sectionEdit.referencePathTool.dirty,true);`);
});
test('agent IO: browser print source is the committed document and does not flush fields',()=>{
 const f=exportsFixture();f.run(f.actual('currentDrawingPrintMarkup'));
 f.run(`let detailOn=false,radialAngleError='';prefs.environmentDisplay='boundary';const title=committedDoc.title;doc.title='transient-preview-title';const markup=currentDrawingPrintMarkup();assert(markup.includes(title));assert(!markup.includes('transient-preview-title'));assert.equal(counts.flush,0);`);
});
test('agent IO: reference prompt refuses applying a draft changed after confirmation was prepared',()=>{
 const f=exportsFixture();pendingPath(f);f.run(`saveJSON();runGuiCommandSync('project.rename',{title:'changed while choosing'},{});$('#outputApplyReference').onclick();assert.equal(counts.apply,0);assert.equal(downloads.length,0);assert(messages.at(-1).text.includes('已變更'));`);
});
test('agent IO: typed first-point coordinates remain a zero-point draft and cannot be auto-applied by export',async()=>{
 const f=exportsFixture();f.run(f.actual('finishPathReturnMessage'));pendingPath(f);
 f.run(`sectionEdit.referencePathTool.draft.points=[];sectionEdit.referencePathTool.pointRaw={x:'120',y:'250'};const before=CMD.documentHash(doc),draft=JSON.stringify(sectionEdit.referencePathTool);assert(finishPathReturnMessage(sectionEdit.referencePathTool,true).includes('起點輸入已保留'));assert(finishPathReturnMessage(sectionEdit.referencePathTool,false).includes('已放棄起點輸入'));saveJSON();assert.equal($('#outputApplyReference').disabled,true);$('#outputApplyReference').onclick();assert.equal(downloads.length,0);$('#outputConfirmedOnly').onclick();assert.equal(downloads.length,1);assert.equal(counts.apply,0);assert.equal(CMD.documentHash(doc),before);assert.equal(JSON.stringify(sectionEdit.referencePathTool),draft);assert(downloads[0].message.includes('完成面起點輸入'));`);
 const text=await f.run(`downloads[0].blob.text()`);assert.equal((JSON.parse(text).referencePaths||[]).length,0);
});
