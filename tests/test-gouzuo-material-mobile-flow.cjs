'use strict';
const path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const file=process.argv[2]||path.resolve(__dirname,'../public/apps/gouzuo/index.html');
function make(names=[]){const f=fixture(file);for(const name of names)if(f.source.includes('function '+name+'('))f.run(f.actual(name));return f;}
function listener(source,marker){
 const start=source.indexOf(marker);assert(start>=0,marker);
 for(let end=source.indexOf(');',start);end>=0;end=source.indexOf(');',end+2)){
  const code=source.slice(start,end+2);try{new vm.Script(code);return code;}catch{}
 }
 throw Error('Unclosed listener: '+marker);
}

test('mobile material task: real layout reserves separate drawing and editing regions, including a phone keyboard',()=>{
 const f=make(['mobileTaskPanelHeight','layout']);
 f.run(`
 const M=GouzuoCameraMath,V={fitInterior:()=>({x:0,y:0,scale:1})};
 const sectionView={size:{width:390,height:560},camera:{x:0,y:0,scale:1},navigationMode:'detail'};
 let keyboardOpen=false,workspaceHeight=560;
 function classes(){const values=new Set();return {toggle(k,v){if(v)values.add(k);else values.delete(k);},contains(k){return k==='mobile-section-workspace'||values.has(k);},remove(k){values.delete(k);}};}
 document.documentElement={classList:classes(),style:{setProperty(){}}};
 const inspector={style:{},dataset:{},classList:classes(),hidden:false},canvasPane={style:{}},svg={setAttribute(){}};
 nodes.set('workspace',{dataset:{},getBoundingClientRect:()=>({width:390,height:workspaceHeight})});
 nodes.set('canvasCaption',{style:{},getBoundingClientRect:()=>({height:50})});nodes.set('collapsePanel',{});
 Object.assign(prefs,{collapsed:false,dock:'float'});window.innerHeight=844;window.visualViewport={height:844};
 function desktopSectionShell(){return false;}function syncDesktopShell(){}function syncMobileWorkspaceLayout(){}function mobilePlacementViewport(){return true;}function mobileAdjustTaskActive(){return true;}
 function focusedPanelControl(){return keyboardOpen;}function focusedPlacementSizeControl(){return false;}function syncReferenceLayout(){}
 function effectiveDock(){return 'float';}function compactSidePanelWidth(){return 0;}function syncCollapseControl(){}
 function floatingPanelGeometry(){return {left:6,top:200,width:378,height:300};}
 function cameraNavigationOptions(){return {};}function reframeViewAfterLayout(){}function keepPanelInputVisible(){}
 layout();
 assert.equal(inspector.dataset.dock,'bottom');assert.equal(inspector.classList.contains('floating'),false);
 assert.equal(parseFloat(canvasPane.style.top)+parseFloat(canvasPane.style.height),parseFloat(inspector.style.top));
 assert.equal(parseFloat(inspector.style.top)+parseFloat(inspector.style.height),workspaceHeight);
 assert(parseFloat(canvasPane.style.height)>=160,'editing must leave a usable drawing region');
 keyboardOpen=true;workspaceHeight=300;window.visualViewport.height=380;layout();
 assert.equal(parseFloat(canvasPane.style.top)+parseFloat(canvasPane.style.height),parseFloat(inspector.style.top));
 assert(parseFloat(canvasPane.style.height)>=84,'keyboard layout still leaves a visible drawing region');
 `);
 const css=f.source.slice(f.source.indexOf('  #inspector.mobile-task-mode {'),f.source.indexOf('  #inspector.mobile-task-mode .panel-header'));
 assert.doesNotMatch(css,/(?:^|[;{}\n])\s*(?:top|bottom|left|right|height|width)\s*:/,'CSS must not override the measured dock bounds');
});

test('mobile placement: close-up is visible in the primary actions and does not place or change the material',()=>{
 const f=make(['buildMobilePlacementBar']);
 f.run(`const mobilePlacementBar={dataset:{},innerHTML:'',listeners:{},addEventListener(type,fn){this.listeners[type]=fn;}};
 function boardDirectionControlsMarkup(){return '';}
 function focusMobilePlacementCandidate(){calls.push({op:'focus-preview'});}function syncMobilePlacementBar(){}
 buildMobilePlacementBar();
 assert(mobilePlacementBar.innerHTML.includes('id="mobilePlacementNear"'));
 assert(mobilePlacementBar.innerHTML.indexOf('id="mobilePlacementNear"')<mobilePlacementBar.innerHTML.indexOf('id="mobilePlacementSizeOptions"'));
 sectionEdit.placement={draft:{w:17,h:60},visible:true};const before=JSON.stringify(sectionEdit.placement),beforeDocument=CMD.documentHash(doc);
 `);
 f.run(listener(f.source,'  mobilePlacementBar.addEventListener("click", event => {'));
 f.run(`mobilePlacementBar.listeners.click({target:{closest:selector=>selector==='#mobilePlacementNear'?{}:null}});
 assert.equal(calls.length,1);assert.equal(calls[0].op,'focus-preview');assert.equal(JSON.stringify(sectionEdit.placement),before);assert.equal(CMD.documentHash(doc),beforeDocument);`);
});

function resizeFixture(){
 const f=make(['materialResizeHandles','beginMaterialResizeGesture']);
 f.run(`
 const sectionView={size:{width:390,height:400},camera:{x:0,y:300,scale:.1}};
 const object={id:'small-board',x:100,y:100,w:17,h:60},info={axis:'y',field:'h',edges:['bottom','top']};
 sectionEdit.mode='select';sectionEdit.materialResize=null;
 function materialResizeEligible(){return {object,info};}function mobilePlacementViewport(){return true;}
 function visibleCanvasRegions(){return [{left:0,right:390,top:0,bottom:400}];}
 function beginMaterialResize(){throw Error('A tiny material must remain available for moving, not accidentally resizing');}
 `);return f;
}
test('mobile board: overlapping resize targets do not steal touches from a tiny selected material',()=>{
 const f=resizeFixture();f.run(`assert.equal(materialResizeHandles().length,0);let prevented=false;
 const claimed=beginMaterialResizeGesture({shiftKey:false,target:{closest:()=>null},preventDefault(){prevented=true;}},{x:10,y:287},true);
 assert.equal(claimed,false);assert.equal(prevented,false);assert.equal(sectionInput.current,undefined);`);
});
test('mobile board: both resize ends become available after zoom, and clamped endpoints cannot overlap',()=>{
 const f=resizeFixture();f.run(`sectionView.camera.scale=2;const visible=materialResizeHandles();assert.equal(visible.length,2);
 assert(Math.hypot(visible[0].point.x-visible[1].point.x,visible[0].point.y-visible[1].point.y)>=48);
 sectionView.camera.y=-1000;assert.equal(materialResizeHandles().length,0);`);
});
test('mobile board: an explicit numeric resize retains its single active end even on a tiny board',()=>{
 const f=resizeFixture();f.run(`sectionEdit.materialResize={edge:'top',material:{...object}};const handles=materialResizeHandles();
 assert.equal(handles.length,1);assert.equal(handles[0].edge,'top');assert.equal(handles[0].fixed,false);`);
});

function splitFixture(){
 const f=make(['mobileSplitParts','mobileSelectionObjects','mobileFlowItem','syncMobileSelectionFlow','openMobileSelectionTool','materialAxisLength','transientToolReason','selectedCommandReason']);
 f.run(`
 const host={children:[],replaceChildren(){this.children=[];}},panelBody={listeners:{},addEventListener(type,fn){this.listeners[type]=fn;}};
 const sectionEditor={materialAxisLength:(object,axis)=>axis==='x'?object.w:axis==='y'?object.h:object.extrusion?.length};
 nodes.set('mobileSelectionFlow',host);let mobileSelectionOverflowItems=[];
 function mobileFlowButton(host,action,label,options={}){host.children.push({action,label,...options});}
 function mobileSupportPair(){return null;}function showNumber(n){return String(n);}function mobilePlacementViewport(){return true;}
 function clearError(){}function showError(message){throw Error(message);}function primary(){return C.getObject(doc,sectionEdit.selected[0]);}
 function allocateGuiEntityIds(){return ['second-piece'];}function select(ids){sectionEdit.selected=[...ids];}
 doc=C.makeDocument('blank',C.clone({projectId:'split-audit'}));committedDoc=C.clone(doc);
 runGuiCommandSync('material.create',{id:'first-piece',name:'木心板',kind:'board',x:100,y:100,w:17,h:100,anchorY:'free',bottom:0,top:0,follow:null,locked:false,extrusion:{start:0,length:100},material:{stock:{length:2440,width:1220,thickness:17},axes:{length:'y',width:'z',thickness:'x'}}},{});
 sectionEdit.selected=['first-piece'];sectionEdit.subtool='split';sectionEdit.mode='select';
 `);
 f.run(listener(f.source,'  panelBody.addEventListener("submit", (e) => {\n    e.preventDefault();\n    const form = e.target,'));
 return f;
}
test('mobile cutting: an actual split offers first/second piece choices and leads directly back to single-piece rotation',()=>{
 const f=splitFixture();f.run(`
 panelBody.listeners.submit({preventDefault(){},target:{id:'splitForm',elements:{axis:{value:'y'},first:{value:'60'},gap:{value:'3'}}}});
 assert.equal(C.getObject(doc,'first-piece').h,60);assert.equal(C.getObject(doc,'second-piece').h,37);
 assert.equal(sectionEdit.selected.length,2);assert(messages.at(-1).text.includes('選第一片或第二片'));
 syncMobileSelectionFlow(mobileSelectionObjects());assert.deepEqual(host.children.slice(0,2).map(item=>item.label),['選第一片','選第二片']);
 assert(selectedCommandReason(true,true));assert.equal(openMobileSelectionTool('split-part-1'),true);
 assert.deepEqual(sectionEdit.selected,['second-piece']);assert.equal(selectedCommandReason(true,true),'');
 assert(messages.at(-1).text.includes('旋轉 90°'));
 `);
});
test('mobile cutting: old split choices cannot select a different project or unrelated selection',()=>{
 const f=splitFixture();f.run(`
 sectionEdit.recentSplit={projectId:doc.projectId,ids:['a','b']};const pieces=[{id:'a'},{id:'b'}];
 assert.equal(mobileSplitParts(pieces).length,2);assert.equal(mobileSplitParts([{id:'a'},{id:'c'}]).length,0);
 doc.projectId='different-project';assert.equal(mobileSplitParts(pieces).length,0);
 `);
});

test('mobile rotation: an actual successful command explains detached constraints, preserving material specification',async()=>{
 const f=make(['handleAction','materialRotationMessage']);f.run(`
 function primary(){return C.getObject(doc,sectionEdit.selected[0]);}function mobilePlacementViewport(){return true;}function showNumber(n){return String(n);}
 const wall=doc.objects.find(o=>o.environmentType==='left-wall');
 runGuiCommandSync('material.create',{id:'rotating-board',name:'木心板',kind:'board',x:20,y:100,w:17,h:60,anchorY:'floor',bottom:100,top:0,follow:{targetId:wall.id,side:'right',gap:20,offset:100},locked:false,extrusion:{start:0,length:100},material:{stock:{length:2440,width:1220,thickness:17},axes:{length:'y',width:'z',thickness:'x'}}},{});
 sectionEdit.selected=['rotating-board'];const stockBefore=JSON.stringify(C.getObject(doc,'rotating-board').material.stock);
 `);await f.run(`handleAction('rotate')`);f.run(`
 const rotated=C.getObject(doc,'rotating-board');assert.equal(rotated.w,60);assert.equal(rotated.h,17);
 assert.equal(rotated.x,20);assert.equal(rotated.y,100);assert.equal(rotated.follow,null);assert.equal(rotated.anchorY,'free');
 assert.equal(JSON.stringify(rotated.material.stock),stockBefore);assert.equal(rotated.extrusion.length,100);
 assert(messages.some(message=>message.text.includes('施工跟隨與垂直定位已解除')));
 `);
});
test('mobile rotation: failed commands never emit a successful rotation message',async()=>{
 const f=make(['handleAction','materialRotationMessage']);f.run(`
 function primary(){return {id:'missing',w:17,h:60,anchorY:'free',follow:null};}function mobilePlacementViewport(){return true;}
 runGuiCommand=async()=>null;
 `);await f.run(`handleAction('rotate')`);f.run(`assert.equal(messages.length,0);`);
});
