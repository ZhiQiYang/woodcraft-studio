'use strict';
const path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const file=process.argv[2]||path.resolve(__dirname,'../public/apps/gouzuo/index.html');

function make(){
 const f=fixture(file);
 const marker=f.source.indexOf('root.GouzuoSectionEditor='),start=f.source.lastIndexOf('(function(root){',marker),end=f.source.indexOf(';',f.source.indexOf('})(typeof window',marker))+1;
 assert(marker>0&&start>0&&end>marker);f.run(f.source.slice(start,end));
 for(const name of ['materialAxisTitle','sectionSizeFields','sectionSizeFieldsMarkup','syncSectionSizeOrder','placementFieldValue','materialPlacementPanel','materialPlacementFieldsPanel','activePlacementFields','syncMaterialPlacementControls','rotateMaterialPlacementInternal'])f.run(f.actual(name));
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
 const sizes={children:Array.from(markup.matchAll(/<label data-placement-field="(w|h|zLength)"/g),match=>form.elements[match[1]].label),
  insertBefore(node,before){this.children.splice(this.children.indexOf(node),1);this.children.splice(before?this.children.indexOf(before):this.children.length,0,node);}};
 form.parts.set('[data-section-size-fields]',sizes);
 function expectLabels(expected){assert.deepEqual(sizes.children.map(el=>el.caption.textContent), Object.values(expected).includes('板長')?['板長','板寬','板厚']:['寬','高','前後深度']);for(const [name,title] of Object.entries(expected)){
  assert.equal(form.elements[name].label.caption.textContent,title,'visible '+name+' label');
  assert.equal(form.elements[name].getAttribute('aria-label'),title+'（mm）','accessible '+name+' label');
 }}
 `);
 return f;
}

test('placement labels: shortening a board to 60 mm then rotating updates visible and accessible axis names',()=>{
 make().run(`syncMaterialPlacementControls();expectLabels({w:'板厚',h:'板長',zLength:'板寬'});
 sectionEditor.editPlacementField(doc,{name:'h',value:'60'},sides,showNumber);syncMaterialPlacementControls();
 const input=form.elements.w,before=CMD.documentHash(doc),stock=JSON.stringify(sectionEdit.placement.draft.material.stock);
 rotateMaterialPlacementInternal();
 expectLabels({w:'板長',h:'板厚',zLength:'板寬'});
 assert.equal(form.elements.w.value,'60');assert.equal(form.elements.h.value,'17');assert.equal(form.elements.w,input);
 assert.equal(JSON.stringify(sectionEdit.placement.draft.material.stock),stock);assert.equal(CMD.documentHash(doc),before);`);
});

test('placement labels: long/short-side changes and a following rotation synchronize X, Y and depth Z together',()=>{
 make().run(`sectionEditor.editPlacementField(doc,{name:'h',value:'60'},sides,showNumber);rotateMaterialPlacementInternal();
 assert.equal(sectionEditor.setSectionDirection('width').changed,true);syncMaterialPlacementControls();
 expectLabels({w:'板寬',h:'板厚',zLength:'板長'});
 assert.equal(form.elements.w.value,'1220');assert.equal(form.elements.zLength.value,'60');
 rotateMaterialPlacementInternal();expectLabels({w:'板厚',h:'板寬',zLength:'板長'});
 assert.equal(sectionEditor.setSectionDirection('length').changed,true);syncMaterialPlacementControls();
 expectLabels({w:'板厚',h:'板長',zLength:'板寬'});
 assert.equal(form.elements.h.value,'60');assert.equal(form.elements.zLength.value,'1220');`);
});

test('placement labels: replacing material axes cannot leave role names from the previous board',()=>{
 make().run(`const p=sectionEdit.placement;p.draft={...p.draft,name:'另一塊板',material:{stock:{length:2440,width:1220,thickness:17},axes:{length:'x',width:'z',thickness:'y'}}};
 syncMaterialPlacementControls();expectLabels({w:'板長',h:'板厚',zLength:'板寬'});
 p.draft={...p.draft,name:'自訂材料',kind:'wood'};delete p.draft.material;syncMaterialPlacementControls();
 expectLabels({w:'寬',h:'高',zLength:'前後深度'});`);
});

test('placement labels: synchronization changes captions without replacing an active input or its invalid text',()=>{
 make().run(`sectionEditor.rotatePlacement();const control=form.elements.w;document.activeElement=control;control.value='尚未完成';
 sectionEdit.placement.fieldErrors.w='請輸入有效尺寸';const before=JSON.stringify(sectionEdit.placement);
 syncMaterialPlacementControls();expectLabels({w:'板長',h:'板厚',zLength:'板寬'});
 assert.equal(form.elements.w,control);assert.equal(document.activeElement,control);assert.equal(control.value,'尚未完成');
 assert.equal(control.getAttribute('aria-invalid'),'true');assert.equal(JSON.stringify(sectionEdit.placement),before);`);
});

test('cut sheet keeps its 1200 by 450 by 6 finished size in every section orientation',()=>{
 make().run(`const p=sectionEdit.placement;
 p.draft.name='矽酸鈣板 6 mm';p.draft.w=6;p.draft.h=1830;p.draft.zLength=915;
 p.draft.material.stock={length:1830,width:915,thickness:6};
 sectionEditor.editPlacementField(doc,{name:'h',value:'1200'},sides,showNumber);
 sectionEditor.editPlacementField(doc,{name:'zLength',value:'450'},sides,showNumber);
 for(const direction of ['length','width','length']){
   sectionEditor.setSectionDirection(direction);
   for(let turn=0;turn<2;turn++){
     sectionEditor.rotatePlacement();syncMaterialPlacementControls();
     const fields=sectionSizeFields(p.draft);
     assert.deepEqual(fields.map(f=>[f.title,p.draft[f.name]]),[['板長',1200],['板寬',450],['板厚',6]]);
     assert.deepEqual(sizes.children.map(label=>label.caption.textContent),['板長','板寬','板厚']);
     assert.equal(JSON.stringify(C.materialDimensions(sectionEditor.placementMaterialObject())),JSON.stringify({length:1200,width:450,thickness:6}));
   }
 }
 assert.deepEqual(p.draft.material.stock,{length:1830,width:915,thickness:6});`);
});
