'use strict';
const path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./test-gouzuo-text-transfer.cjs');
const file=process.argv[2]||path.resolve(__dirname,'../public/apps/gouzuo/index.html');

function clickBinding(source){
 const start=source.indexOf('  panelBody.addEventListener("click", (e) => {');assert(start>=0);
 for(let end=source.indexOf(');',start);end>=0;end=source.indexOf(');',end+2)){
  const code=source.slice(start,end+2);try{new vm.Script(code);return code;}catch{}
 }
 throw Error('Panel click binding is incomplete');
}
function make(){
 const f=fixture(file);f.run(f.actual('layersPanel'));
 f.run(`
 let dimensionsOn=false,geometryAllowed=true,inputBusy=false,closeAllowed=true;
 let mobile=true;const mobilePlacementViewport=()=>mobile;
 const routes=[],closures=[],panelBody={listeners:{},addEventListener(type,handler){this.listeners[type]=handler;}};
 function constructionObjects(){return [];}function environmentList(){return '';}function showNumber(value){return String(value);}function icon(name){return '<span>'+name+'</span>';}
 function clearError(){}function showError(message){throw Error(message);}function flushGeometryEdit(){return geometryAllowed;}
 function referenceInputBusy(){return inputBusy;}
 function beginReferencePathTool(options){routes.push({type:'path',...options});return true;}
 function beginReferenceTool(options){routes.push({type:'line',...options});return true;}
 function editNote(id){routes.push({type:'note',id});}
 function editDimensionLine(id){routes.push({type:'dimension',id});}
 function closeReferencePathTool(options){closures.push({type:'path',options});if(!closeAllowed)return false;sectionEdit.referencePathTool=null;return true;}
 function closeReferenceTool(options){closures.push({type:'line',options});if(!closeAllowed)return false;sectionEdit.referenceTool=null;return true;}
 doc=C.makeDocument('blank',C.clone({projectId:'layer-navigation'}));
 doc.referencePaths=[{id:'outline-hidden',name:'同名輪廓 <一>',points:[{id:'p1',x:0,y:0},{id:'p2',x:100,y:0},{id:'p3',x:100,y:50}],closed:false,visible:false,locked:true}];
 doc.referenceLines=[{id:'line-hidden',name:'板底基準',axis:'y',position:120,reference:null,offset:0,visible:false,locked:true}];
 doc.dimensions=[{id:'dimension-1',axis:'x',a:{value:0},b:{value:60},offset:30}];
 doc.notes=[{id:'note-1',text:'同名註記 <文字>',x:10,y:20},{id:'note-2',text:'同名註記 <文字>',x:80,y:90}];
 function click(dataset,annotation=false,disabled=false){const button={dataset,disabled,matches:()=>false,hasAttribute:name=>name==='data-layer-annotation'&&annotation};
  return panelBody.listeners.click({target:{closest:selector=>selector==='button'?button:null}});}
 `);
 f.run(clickBinding(f.source));return f;
}

test('layers: hidden and locked references, dimensions and same-name notes have identifiable edit entries',()=>{
 const f=make();f.run(`const html=layersPanel();
 for(const attribute of ['data-edit-reference-path="outline-hidden"','data-edit-reference-line="line-hidden"','data-edit-dimension-line="dimension-1"','data-edit-note="note-1"','data-edit-note="note-2"'])assert(html.includes(attribute),attribute);
 assert(html.includes('已隱藏 · 已固定'));assert(html.includes('畫布已隱藏'));
 assert(html.includes('1. 同名註記 &lt;文字&gt;'));assert(html.includes('2. 同名註記 &lt;文字&gt;'));
 assert(html.includes('X 10 · Y 20 mm'));assert(html.includes('X 80 · Y 90 mm'));
 assert(!html.includes('<文字>'));assert(html.includes('data-delete-dimension="dimension-1"'));
 `);
 assert.match(f.source,/\.layer-annotation-row > \.layer-select\s*\{[^}]*min-height:48px/);
 assert.match(f.source,/\.layer-annotation-row > \.icon-button\s*\{[^}]*min-height:44px/);
});

test('layers: actual shared panel click binding opens the existing four editors without document mutation',()=>{
 make().run(`const before=JSON.stringify(doc);
 click({editReferencePath:'outline-hidden'});click({editReferenceLine:'line-hidden'});click({editDimensionLine:'dimension-1'},true);click({editNote:'note-2'},true);
 assert.deepEqual(routes,[{type:'path',id:'outline-hidden'},{type:'line',id:'line-hidden'},{type:'dimension',id:'dimension-1'},{type:'note',id:'note-2'}]);
 assert.equal(JSON.stringify(doc),before);assert.equal(calls.length,0);`);
});

test('layers: invalid geometry and active reference composition block navigation without losing work',()=>{
 make().run(`geometryAllowed=false;click({editReferencePath:'outline-hidden'});click({editDimensionLine:'dimension-1'},true);assert.equal(routes.length,0);
 geometryAllowed=true;inputBusy=true;sectionEdit.referencePathTool={dirty:true,draft:{points:[{x:10,y:20}]}};const draft=sectionEdit.referencePathTool;
 click({editNote:'note-1'},true);assert.equal(routes.length,0);assert.equal(closures.length,0);assert.equal(sectionEdit.referencePathTool,draft);`);
});

test('layers: switching from unfinished reference work uses the existing cache and restore close policy',()=>{
 make().run(`const draft={dirty:true,draft:{points:[{x:10,y:20}]}};sectionEdit.referencePathTool=draft;
 click({editDimensionLine:'dimension-1'},true);assert.deepEqual(closures[0],{type:'path',options:{cache:true,restore:true,quiet:true}});
 assert.equal(routes.at(-1).type,'dimension');assert.equal(draft.dirty,true);assert.equal(draft.draft.points.length,1);
 sectionEdit.referenceTool={dirty:true,raw:'invalid text'};click({editNote:'note-1'},true);
 assert.deepEqual(closures[1],{type:'line',options:{cache:true,restore:true,quiet:true}});assert.equal(routes.at(-1).type,'note');
 closeAllowed=false;sectionEdit.referencePathTool=draft;const before=routes.length;click({editNote:'note-1'},true);
 assert.equal(routes.length,before);assert.equal(sectionEdit.referencePathTool,draft);`);
});

test('layers: modal editing does not silently end a pending or parked material placement',()=>{
 make().run(`const placement={draft:{w:17,h:60}};sectionEdit.placement=placement;
 click({editDimensionLine:'dimension-1'},true);assert.equal(routes.length,0);assert.equal(sectionEdit.placement,placement);assert(messages.at(-1).text.includes('待放材料已保留'));
 sectionEdit.placement=null;sectionEdit.referencePathTool={dirty:true,parkedPlacement:placement};
 click({editNote:'note-1'},true);assert.equal(routes.length,0);assert.equal(closures.length,0);assert.equal(sectionEdit.referencePathTool.parkedPlacement,placement);`);
});

test('layers: material sampling leaves annotation navigation visibly unavailable and cannot dispatch it',()=>{
 make().run(`sectionEdit.materialSampling=true;const html=layersPanel();
 assert(html.includes('disabled title="請先完成或取消材料取樣"'));click({editReferencePath:'outline-hidden'});click({editNote:'note-1'},true);
 assert.equal(routes.length,0);assert.equal(sectionEdit.materialSampling,true);`);
});

test('single material rows locate the chosen part on mobile after the selection succeeds',()=>{
 make().run(`
 const m={id:'located-stud',name:'角材',kind:'wood',role:'material',x:27,y:0,w:27,h:33};
 doc=C.createMaterial(doc,m);
 const selected=[],focused=[];
 function select(ids){selected.push(...ids);return true;}
 function focusPlacedFieldMaterial(o){focused.push(o.id);}
 click({layer:m.id});
 assert.deepEqual(selected,[m.id]);assert.deepEqual(focused,[m.id]);
 mobile=false;click({layer:m.id});assert.deepEqual(selected,[m.id,m.id]);assert.deepEqual(focused,[m.id]);
 geometryAllowed=false;mobile=true;click({layer:m.id});assert.deepEqual(focused,[m.id]);`);
});
