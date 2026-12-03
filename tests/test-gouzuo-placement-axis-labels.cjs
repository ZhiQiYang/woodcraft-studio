'use strict';
const path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const file=process.argv[2]||path.resolve(__dirname,'../public/apps/gouzuo/index.html');

function make(){
 const f=fixture(file);
 const marker=f.source.indexOf('root.GouzuoSectionEditor='),start=f.source.lastIndexOf('(function(root){',marker),end=f.source.indexOf(';',f.source.indexOf('})(typeof window',marker))+1;
 assert(marker>0&&start>0&&end>marker);f.run(f.source.slice(start,end));
 for(const name of ['materialAxisTitle','placementFieldValue','materialPlacementPanel','activePlacementFields','syncMaterialPlacementControls','rotateMaterialPlacementInternal'])f.run(f.actual(name));
 f.run(`
 const materialAxisNames={length:'長',width:'寬',thickness:'厚'},sides={right:'右側'},placementAnchors={free:'自由高度'};
 const sectionEditor=new GouzuoSectionEditor.SectionEditorController();Object.assign(sectionEdit,sectionEditor.state);sectionEditor.state=sectionEdit;
 const placementNumericFields=GouzuoSectionEditor.placementNumericFields;
 function placementTarget(){return null;}function environmentPlacementSide(){return null;}
 function boardDirectionControlsMarkup(){return '';}function placementSpecificationMarkup(){return '';}
 function placementTargetLabel(object){return object.name;}function options(){return '';}function icon(){return '';}
 function syncPlacementSizeBar(){}function syncMaterialPlacementFeedback(){}function refreshMaterialPlacement(){}
 function flushMaterialPlacementForm(){return true;}function showNumber(value){return String(value);}
 doc=C.makeDocument('blank',C.clone({projectId:'placement-axis-labels'}));
 const draft={name:'木心板 17 mm',kind:'board',w:17,h:2440,zLength:1220,zStart:0,anchorY:'free',targetId:'',side:'right',keepFollow:false,gap:0,bottom:0,top:0,
  material:{stock:{length:2440,width:1220,thickness:17},axes:{length:'y',width:'z',thickness:'x'}}};
 sectionEdit.placement={draft,fieldValues:Object.fromEntries(placementNumericFields.map(name=>[name,String(draft[name])])),fieldErrors:{},thicknessAxis:'w',valid:true};
 const markup=materialPlacementPanel(),form={elements:{},parts:new Map(),querySelector(selector){return this.parts.get(selector);}};
 function attribute(markup,name){const at=markup.indexOf(name+'="');return at<0?null:markup.slice(at+name.length+2).split('"')[0];}
 for(const name of placementNumericFields){
  const content=markup.split('<label data-placement-field="'+name+'"')[1].split('</label>')[0];
  const inner=content.slice(content.indexOf('>')+1),hasCaption=inner.startsWith('<span data-placement-field-label>');
  const caption={textContent:hasCaption?inner.slice(inner.indexOf('>')+1,inner.indexOf('</span>')):inner.slice(0,inner.indexOf('<input'))},error={textContent:''};
  const label={caption,hidden:false,querySelector:selector=>selector==='.field-error'?error:selector==='[data-placement-field-label]'&&hasCaption?caption:null};
  const inputMarkup=inner.slice(inner.indexOf('<input'),inner.indexOf('>',inner.indexOf('<input'))+1);
  const control=node(name);control.value=attribute(inputMarkup,'value');control.name=name;control.label=label;control.closest=()=>label;
  control.getAttribute=function(key){return this[key]??null;};control.removeAttribute=function(key){delete this[key];};
  const aria=attribute(inputMarkup,'aria-label');if(aria!==null)control.setAttribute('aria-label',aria);form.elements[name]=control;
 }
 for(const name of ['targetId','side','keepFollow'])form.elements[name]={value:'',checked:false};
 form.elements.anchorY={value:'free',options:[{value:'free'},{value:'stretch'}]};
 for(const selector of ['.placement-relation','[data-placement-side]','[data-action="placement-rotate"]'])form.parts.set(selector,{});
 form.parts.set('[data-placement-summary]',{querySelector:()=>({textContent:''})});nodes.set('placementForm',form);
 function expectLabels(expected){for(const [name,title] of Object.entries(expected)){
  assert.equal(form.elements[name].label.caption.textContent,title,'visible '+name+' label');
  assert.equal(form.elements[name].getAttribute('aria-label')||form.elements[name].label.caption.textContent,title,'accessible '+name+' label');
 }}
 `);
 return f;
}

test('placement labels: shortening a board to 60 mm then rotating updates visible and accessible axis names',()=>{
 make().run(`syncMaterialPlacementControls();expectLabels({w:'厚 · 水平 X（mm）',h:'長 · 垂直 Y（mm）',zLength:'寬 · 深度 Z（mm）'});
 sectionEditor.editPlacementField(doc,{name:'h',value:'60'},sides,showNumber);syncMaterialPlacementControls();
 const input=form.elements.w,before=CMD.documentHash(doc),stock=JSON.stringify(sectionEdit.placement.draft.material.stock);
 rotateMaterialPlacementInternal();
 expectLabels({w:'長 · 水平 X（mm）',h:'厚 · 垂直 Y（mm）',zLength:'寬 · 深度 Z（mm）'});
 assert.equal(form.elements.w.value,'60');assert.equal(form.elements.h.value,'17');assert.equal(form.elements.w,input);
 assert.equal(JSON.stringify(sectionEdit.placement.draft.material.stock),stock);assert.equal(CMD.documentHash(doc),before);`);
});

test('placement labels: long/short-side changes and a following rotation synchronize X, Y and depth Z together',()=>{
 make().run(`sectionEditor.editPlacementField(doc,{name:'h',value:'60'},sides,showNumber);rotateMaterialPlacementInternal();
 assert.equal(sectionEditor.setSectionDirection('width').changed,true);syncMaterialPlacementControls();
 expectLabels({w:'寬 · 水平 X（mm）',h:'厚 · 垂直 Y（mm）',zLength:'長 · 深度 Z（mm）'});
 assert.equal(form.elements.w.value,'1220');assert.equal(form.elements.zLength.value,'60');
 rotateMaterialPlacementInternal();expectLabels({w:'厚 · 水平 X（mm）',h:'寬 · 垂直 Y（mm）',zLength:'長 · 深度 Z（mm）'});
 assert.equal(sectionEditor.setSectionDirection('length').changed,true);syncMaterialPlacementControls();
 expectLabels({w:'厚 · 水平 X（mm）',h:'長 · 垂直 Y（mm）',zLength:'寬 · 深度 Z（mm）'});
 assert.equal(form.elements.h.value,'60');assert.equal(form.elements.zLength.value,'1220');`);
});

test('placement labels: replacing material axes cannot leave role names from the previous board',()=>{
 make().run(`const p=sectionEdit.placement;p.draft={...p.draft,name:'另一塊板',material:{stock:{length:2440,width:1220,thickness:17},axes:{length:'x',width:'z',thickness:'y'}}};
 syncMaterialPlacementControls();expectLabels({w:'長 · 水平 X（mm）',h:'厚 · 垂直 Y（mm）',zLength:'寬 · 深度 Z（mm）'});
 p.draft={...p.draft,name:'自訂材料',kind:'wood'};delete p.draft.material;syncMaterialPlacementControls();
 expectLabels({w:'水平 X（mm）',h:'垂直 Y（mm）',zLength:'深度 Z（mm）'});`);
});

test('placement labels: synchronization changes captions without replacing an active input or its invalid text',()=>{
 make().run(`sectionEditor.rotatePlacement();const control=form.elements.w;document.activeElement=control;control.value='尚未完成';
 sectionEdit.placement.fieldErrors.w='請輸入有效尺寸';const before=JSON.stringify(sectionEdit.placement);
 syncMaterialPlacementControls();expectLabels({w:'長 · 水平 X（mm）',h:'厚 · 垂直 Y（mm）',zLength:'寬 · 深度 Z（mm）'});
 assert.equal(form.elements.w,control);assert.equal(document.activeElement,control);assert.equal(control.value,'尚未完成');
 assert.equal(control.getAttribute('aria-invalid'),'true');assert.equal(JSON.stringify(sectionEdit.placement),before);`);
});
