'use strict';
const path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const file=process.argv[2]||path.resolve(__dirname,'../public/apps/gouzuo/index.html');

function make(){
 const f=fixture(file);
 for(const name of ['generationGestureHint','focusedGenerationControl','keepGenerationInputVisible','generationLayout']){
  if(f.source.includes('function '+name+'('))f.run(f.actual(name));
 }
 f.run(`
 const modelView={viewportSize:null},frames=[];
 let coarsePointer=true;
 window.innerWidth=390;window.innerHeight=844;window.visualViewport={height:844};
 const navigator={maxTouchPoints:1};window.matchMedia=()=>({matches:coarsePointer});
 function classes(){const values=new Set();return {toggle(key,on){if(on)values.add(key);else values.delete(key);},contains:key=>values.has(key),remove(...keys){for(const key of keys)values.delete(key);}};}
 function style(){return {values:{},setProperty(key,value){this.values[key]=value;}};}
 document.documentElement={style:style(),classList:classes()};
 const workspace={dataset:{},get clientWidth(){return window.innerWidth;},get clientHeight(){return window.visualViewport.height-100;}};
 const page={dataset:{},classList:classes(),style:style()};
 const control={matches:selector=>selector==='input,select,textarea',closest:()=>null,getBoundingClientRect:()=>({top:330,bottom:374,height:44})};
 const panel={contains:item=>item===control,scrollTop:0,getBoundingClientRect:()=>({top:180,bottom:320,height:140})};
 nodes.set('workspace',workspace);nodes.set('genPage',page);nodes.set('genPanelBody',panel);
 nodes.set('genCollapse',node('genCollapse'));nodes.set('genPanelToggle',node('genPanelToggle'));nodes.set('genDrawing',node('genDrawing'));
 Object.assign(generationState,{compactPanelInitialized:false,collapsed:false,dock:'right',mode:'model'});
 function compactSidePanelWidth(){return 0;}function syncCollapseControl(){}
 function requestAnimationFrame(fn){frames.push(fn);}
 function flushFrames(){while(frames.length)frames.shift()();}
 `);
 return f;
}

test('3D mobile: the first genuinely short viewport may start with its inspector collapsed',()=>{
 make().run(`window.visualViewport.height=390;generationLayout();flushFrames();
 assert.equal(generationState.collapsed,true);assert.equal(generationState.compactPanelInitialized,true);
 assert.equal(page.classList.contains('panel-collapsed'),true);assert.equal($('#genPanelToggle')['aria-expanded'],'false');
 assert.equal(document.documentElement.classList.contains('gen-input-focus-layout'),false);`);
});

test('3D mobile: opening a keyboard after normal layout keeps the active field open, and blur cannot collapse it',()=>{
 make().run(`generationLayout();flushFrames();assert.equal(generationState.collapsed,false);
 document.activeElement=control;window.visualViewport.height=380;generationLayout();flushFrames();
 assert.equal(generationState.collapsed,false,'keyboard height must not become an initial short-screen collapse');
 assert.equal($('#genPanelToggle')['aria-expanded'],'true');assert.equal(document.documentElement.classList.contains('gen-input-focus-layout'),true);
 assert(panel.scrollTop>0,'the focused field must still be scrolled into its input panel');
 document.activeElement=null;generationLayout();flushFrames();
 assert.equal(generationState.collapsed,false,'blur while the keyboard is closing must preserve the panel');
 assert.equal(document.documentElement.classList.contains('gen-input-focus-layout'),false);
 window.visualViewport.height=844;generationLayout();flushFrames();assert.equal(generationState.collapsed,false);`);
});

test('3D mobile: first layout with an already focused field preserves the field and never defers collapse until blur',()=>{
 make().run(`document.activeElement=control;window.visualViewport.height=380;generationLayout();flushFrames();
 assert.equal(generationState.collapsed,false);assert.equal(generationState.compactPanelInitialized,true);
 assert.equal(document.documentElement.classList.contains('gen-input-focus-layout'),true);
 document.activeElement=null;generationLayout();flushFrames();assert.equal(generationState.collapsed,false);`);
});

test('3D navigation: touch and mouse canvas instructions match model and slice gestures',()=>{
 make().run(`generationLayout();
 assert($('#genDrawing')['aria-label'].includes('單指拖曳旋轉，雙指平移、縮放'));
 assert(!$('#genDrawing')['aria-label'].includes('Shift'));
 generationState.mode='slice';generationLayout();
 assert($('#genDrawing')['aria-label'].includes('單指拖曳平移，雙指平移、縮放'));
 assert(!$('#genDrawing')['aria-label'].includes('旋轉'));
 coarsePointer=false;navigator.maxTouchPoints=0;generationState.mode='model';generationLayout();
 assert($('#genDrawing')['aria-label'].includes('Shift 拖曳平移，滾輪縮放'));`);
});

test('3D short-phone layout: the inspector cannot overlay the canvas, draft actions or validation row',()=>{
 const {source}=fixture(file);
 const start=source.indexOf('/* CSS MODULE: 21-generation-short-phone.css */');
 const css=source.slice(start,source.indexOf('/* CSS MODULE: 22-command-recorder.css */',start));
 const inspector=css.match(/#genInspector,\s*#genPage\[data-dock=bottom\] #genInspector\s*\{([^}]+)\}/)?.[1]||'';
 assert.match(inspector,/position:\s*relative/);
 assert.match(inspector,/grid-row:\s*2/);
 assert.doesNotMatch(css,/position:\s*absolute|inset:\s*6px|bottom:\s*6px/,'a short screen must not turn the inspector into a higher overlay');
 assert.match(css,/#genPage \.gen-task-bar\s*\{[^}]*grid-row:\s*3/);
 assert.match(css,/#genPage #genError\s*\{[^}]*grid-row:\s*4/);
 assert.match(css,/#genPage\.panel-collapsed \.gen-task-bar\s*\{[^}]*grid-row:\s*2/);
 assert.match(css,/#genPage\.panel-collapsed #genError\s*\{[^}]*grid-row:\s*3/);
 assert.match(css,/\.gen-input-focus-layout #genPage \.gen-slice-bar\s*\{\s*display:\s*none/);
 assert.match(source,/<\/aside>\s*<div id="genTaskBar"[^]*?<\/div>\s*<div id="genError"/,'commit and error rows must stay outside the scrollable inspector');
});

function recoveryFixture(){
 const f=fixture(file);
 const marker=f.source.indexOf('root.GouzuoGenerationEditor='),start=f.source.lastIndexOf('(function(root){',marker),end=f.source.indexOf(';',f.source.indexOf('})(typeof window',marker))+1;
 assert(marker>0&&start>0&&end>marker);f.run(f.source.slice(start,end));
 for(const name of ['generationField','genWorkingBody','genDraftDocument','genTrackField','genUnresolvedFieldError','genRecoverableField','genRestoreInvalidField','genSyncErrorUI','genSetError','genAcceptedFieldValue','genRememberFieldStart','genInputPreview','genCancelField','genCancelFieldInternal','genSyncRangeFields','genMobileFullParametersButton'])f.run(f.actual(name));
 f.run(`
 const G=WoodGeneration;
 const generationController=new GouzuoGenerationEditor.GenerationController(doc.projectId);
 Object.assign(generationState,generationController.state);generationController.state=generationState;
 let scopedCommandsReady=true,scopedControlInternal=false,guiCommandInFlight=false;
 function genRefreshMaterialSummary(){}function generationSyncTask(){}function generationRenderPanel(){}
 function field(key,value){const el=node('genField-'+key);el.dataset.genField=key;el.value=value;el.isConnected=true;
  el.removeAttribute=function(key){delete this[key];};el.blur=function(){if(document.activeElement===this)document.activeElement=null;};nodes.set(el.id,el);return el;}
 function scopedGuiControl(op,args){
  assert.equal(op,'generation.field.cancel');calls.push({op,args});
  const input=[...nodes.values()].find(el=>el.dataset.genField===args.field);
  assert(input);genCancelFieldInternal(input);return true;
 }
 nodes.set('genError',node('genError'));nodes.set('genConfirm',node('genConfirm'));
 doc=C.makeDocument('blank',C.clone({projectId:'generation-field-recovery'}));
 doc.modeling={version:1,profiles:[{id:'profile-1',name:'角材',kind:'wood',shape:'rect',w:27,h:33}],bodies:[]};
 doc=C.validateDocument(doc);
 const body=G.makeBodyRule({profileId:'profile-1'},doc,{id:'body-1',stationIds:['station-1','station-2']},500);
 doc=C.validateDocument(G.applyBodyRules(doc,[body],[],'create'));committedDoc=C.clone(doc);generationState.selected=['body-1'];
 `);
 for(const type of ['pointerdown','click']){
  const binding=f.source.match(new RegExp("    \\$\\('#genError'\\)\\.addEventListener\\('"+type+"',[^\\n]+"));
  assert(binding,'the visible restore control must be wired');f.run(binding[0]);
 }
 f.run(`function tapRestore(){const event={target:{closest:selector=>selector==='[data-gen-restore-field]'?{}:null},preventDefault(){this.prevented=true;}};
  $('#genError').listeners.pointerdown(event);assert.equal(event.prevented,true,'prevent blur from replacing the button before the click');return $('#genError').listeners.click(event);}`);
 return f;
}

test('3D mobile field recovery: the visible action restores invalid automatic-apply input through its existing command',()=>{
 recoveryFixture().run(`const before=CMD.documentHash(doc),width=field('width','27'),height=field('height','33');document.activeElement=width;genRememberFieldStart(width);
 width.value='0';assert.equal(genInputPreview(width),false);assert($('#genError').innerHTML.includes('還原這個欄位'));
 document.activeElement=height;assert.equal($('#genConfirm').disabled,true);tapRestore();
 assert.equal(calls.at(-1).op,'generation.field.cancel');assert.equal(calls.at(-1).args.field,'width');
 assert.equal(width.value,'27');assert.equal(height.value,'33');assert.equal(generationState.fieldEdits.size,0);assert.equal(generationState.error,'');
 assert.equal($('#genError').hidden,true);assert.equal(generationState.draft,null);assert.equal(CMD.documentHash(doc),before);`);
});

test('3D mobile field recovery: restoring one scale field keeps the draft, other fields and formal document intact',()=>{
 recoveryFixture().run(`const before=CMD.documentHash(doc);assert.equal(generationController.ensureDraft(doc),true);
 const draft=generationState.draft,width=field('width','27'),height=field('height','33'),end=field('end','500');
 genRememberFieldStart(width);width.value='40';assert.equal(genInputPreview(width),true);
 height.value='45';assert.equal(genInputPreview(height),true);end.value='700';assert.equal(genInputPreview(end),true);
 width.value='-5';assert.equal(genInputPreview(width),false);tapRestore();
 assert.equal(generationState.draft,draft,'restoring a field must not cancel the preview');
 assert.equal(genAcceptedFieldValue(width),'27');assert.equal(genAcceptedFieldValue(height),'45');assert.equal(genAcceptedFieldValue(end),'700');
 assert.equal(generationState.error,'');assert.equal(CMD.documentHash(doc),before);assert.equal(calls.length,1);`);
});

test('3D mobile field recovery: it restores the displayed error one field at a time and preserves composing input',()=>{
 recoveryFixture().run(`assert.equal(generationController.ensureDraft(doc),true);const width=field('width','27'),height=field('height','33');
 genRememberFieldStart(width);genRememberFieldStart(height);width.value='-1';assert.equal(genInputPreview(width),false);
 height.value='-2';assert.equal(genInputPreview(height),false);assert.equal(genRecoverableField(),height);
 generationState.composingFields.add(height);tapRestore();assert.equal(calls.length,0);assert.equal(height.value,'-2');
 generationState.composingFields.delete(height);tapRestore();assert.equal(height.value,'33');assert.equal(width.value,'-1');
 assert.equal(generationState.fieldEdits.size,1);assert.equal(genRecoverableField(),width);assert($('#genError').innerHTML.includes('還原這個欄位'));
 tapRestore();assert.equal(width.value,'27');assert.equal(generationState.fieldEdits.size,0);assert.equal($('#genError').hidden,true);`);
});

test('3D mobile full-parameter entry: its visible label describes the active commit mode',()=>{
 recoveryFixture().run(`assert(genMobileFullParametersButton().includes('<small>修改自動套用</small>'));
 generationController.ensureDraft(doc);assert(genMobileFullParametersButton().includes('<small>預覽後套用</small>'));
 assert(!genMobileFullParametersButton().includes('自動套用'));`);
});
