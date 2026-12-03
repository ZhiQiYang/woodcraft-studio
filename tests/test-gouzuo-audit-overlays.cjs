'use strict';
// Render the shipped SVG implementation. These assertions inspect actual label
// rectangles, geometry, anchors and export output, without reproducing layout.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const html=fs.readFileSync(process.env.GOUZUO_TEST_HTML||path.join(__dirname,'../public/apps/gouzuo/index.html'),'utf8');
const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const last=scripts.findIndex(match=>match[1].includes('id="gouzuo-command-core"'));
const native=scripts.slice(2,last+1).map(match=>new vm.Script(match[2]));
function fixture(){
  const state={console,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,btoa};state.window=state;vm.createContext(state);
  for(const script of native)script.runInContext(state);
  const C=state.WoodCore,R=state.WoodRender;
  let doc=C.makeDocument('free',C.clone({projectId:'overlay-audit'}));
  const options={width:390,height:360,camera:{x:0,y:360,scale:1},editorTop:8,grid:false,dimensions:false,detail:false,labels:false,emptyHint:false};
  return {C,R,options,get doc(){return doc;},add(value){doc=C.createMaterial(doc,C.clone({kind:'wood',name:value.id,anchorY:'free',bottom:0,top:0,...value}));return C.getObject(doc,value.id);},note(value){doc=C.createNote(doc,C.clone(value));},dimension(value){doc=C.createDimension(doc,C.clone(value));},render(extra={}){return R.renderEditorLayers(doc,{...options,...extra});}};
}
function attribute(source,name){return source.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1]??null;}
function rectangle(source){const rect=source.match(/<rect\b([^>]*)>/);assert(rect,'label rectangle exists');return Object.fromEntries(['x','y','width','height'].map(name=>[({width:'w',height:'h'})[name]||name,Number(attribute(rect[1],name))]));}
function labels(svg){return [...svg.matchAll(/<g data-preview-label="([^"]+)"[^>]*>([\s\S]*?)<\/g>/g)].map(match=>({id:match[1],...rectangle(match[2])}));}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function projected(object,options){const p={x:options.camera.x+object.x*options.camera.scale,y:options.camera.y-(object.y+object.h)*options.camera.scale};return {...p,w:object.w*options.camera.scale,h:object.h*options.camera.scale};}
function clearLabels(svg,boxes,options){
  const actual=labels(svg);assert(actual.length,'the available blank space still carries useful labels');
  actual.forEach((label,index)=>{
    assert(label.x>=0&&label.y>=options.editorTop&&label.x+label.w<=options.width&&label.y+label.h<=options.height,label.id+' remains inside the editor');
    for(const box of boxes)assert(!overlap(label,box),label.id+' must not cover material geometry');
    for(const other of actual.slice(index+1))assert(!overlap(label,other),label.id+' must not cover '+other.id);
  });return actual;
}

test('full-frame materials suppress duplicate cut cards while retaining the cut geometry',()=>{
  for(const axis of ['x','y','z']){
    const f=fixture(),source=f.add({id:'full-frame',x:-30,y:-30,w:450,h:420});
    const output=f.render({operationPreview:{objects:[source],cut:{axis,first:180,gap:3,source},label:'裁切預覽'}}).overlay;
    assert(output.includes('data-preview-object="full-frame"'),'the actual preview stays visible');
    assert(!output.includes('data-preview-label="cut-origin"'));
    assert(!output.includes('data-preview-label="cut-depth"'));
    if(axis!=='z')assert(output.includes('stroke-dasharray="5 3"'),'the true cut line remains visible');
  }
});

test('a crowded measurement keeps its snapped edge and endpoints without a covering name card',()=>{
  const f=fixture(),source=f.add({id:'full-frame',x:-30,y:-30,w:450,h:420});
  const output=f.render({measurePreview:{axis:'x',a:{x:50,y:100},b:{x:200,y:100},value:150,edge:{objectId:source.id,edge:'bottom'},label:'已吸附：木心板下緣'}}).overlay;
  assert(!output.includes('data-preview-label="snap"'));
  assert(output.includes('data-snap-edge="full-frame:bottom"'),'snap target highlight is retained');
  assert(output.includes('<circle cx="200" cy="260"'),'the measured point is retained');
  assert(output.includes('左右 150 mm'),'the actual measurement remains available');
  assert(output.includes('<desc>已吸附：木心板下緣</desc>'),'full snap target remains in the SVG description');
});

test('crowded noncritical summaries retain descriptions without drawing over a full material',()=>{
  const f=fixture(),source=f.add({id:'full-frame',x:-30,y:-30,w:450,h:420});
  f.dimension({id:'offscreen',axis:'x',a:{value:1000},b:{value:1100},offset:100});
  const output=f.render({dimensions:true,operationPreview:{objects:[source],label:'預覽材料尺寸；確認後套用'}}).overlay;
  assert(!output.includes('data-preview-label="operation"'));
  assert(!output.includes('data-preview-label="dimension-summary"'));
  assert(output.includes('<desc data-editor-notice="operation">預覽材料尺寸；確認後套用</desc>'));
  assert(output.includes('1 筆標註位於視區外或過於密集'));
});

test('cut, snap and operation labels fit empty space beside boundary materials and reserve separate boxes',()=>{
  for(const axis of ['x','y']){
    const f=fixture(),source=f.add({id:'edge-material',x:100,y:0,w:190,h:90});
    const output=f.render({operationPreview:{objects:[source],cut:{axis,first:45,gap:3,source}},measurePreview:{axis:'x',b:{x:100,y:30},edge:{objectId:source.id,edge:'left'},label:'木心板左緣'}}).overlay;
    const actual=clearLabels(output,[projected(source,f.options)],f.options);
    assert(actual.some(label=>label.id==='cut-origin'));
    assert(actual.some(label=>label.id==='snap'));
  }
  const f=fixture(),source=f.add({id:'existing',x:10,y:0,w:30,h:20}),candidate={id:'preview-candidate',x:100,y:0,w:240,h:180};
  const output=f.render({operationPreview:{objects:[candidate],label:'調整尺寸預覽'}}).overlay;
  assert(clearLabels(output,[projected(source,f.options),projected(candidate,f.options)],f.options).some(label=>label.id==='operation'),'preview geometry also receives protection');
});

test('user notes move to readable blank space while preserving their world anchor and full text',()=>{
  const f=fixture(),source=f.add({id:'near-right-edge',x:220,y:30,w:170,h:200}),value={id:'note',x:375,y:110,text:'這是使用者寫下的接合說明'};
  f.note(value);const before=JSON.stringify(f.doc),output=f.render().base.svg;
  const match=output.match(/<g data-note-id="note" data-note-bounds="([^"]+)"[^>]*>([\s\S]*?)<\/g>/);assert(match);
  const [x,y,w,h]=match[1].split(',').map(Number),box={x,y,w,h};
  assert(!overlap(box,projected(source,f.options)),'note label finds blank space beside the board');
  assert(x>=0&&y>=8&&x+w<=390&&y+h<=360);
  assert(match[2].includes('<title>'+value.text+'</title>'));
  assert(match[2].includes('data-note-anchor="true" cx="375" cy="250"'),'leader still points to the authored location');
  assert.equal(JSON.stringify(f.doc),before,'editor label fitting must not edit the note or material');
});

test('full-canvas user notes remain readable and export is independent of editor obstacles and previews',()=>{
  const f=fixture(),source=f.add({id:'full-frame',x:-30,y:-30,w:450,h:420}),value={id:'note',x:190,y:180,text:'保留原始施工註記與錨點'};f.note(value);
  const output=f.render({selectedNote:value.id}).base.svg;
  assert(output.includes('data-note-id="note"'),'a note must not be discarded just because geometry fills the view');
  assert(output.includes('<title>'+value.text+'</title>'));
  const exportOptions={...f.options,exportMode:true};
  const expected=f.R.renderScene(f.doc,exportOptions);
  const actual=f.R.renderScene(f.doc,{...exportOptions,editorObstacles:[{x:0,y:0,w:390,h:360}],operationPreview:{objects:[source],label:'不應匯出預覽'},measurePreview:{axis:'x',b:{x:100,y:10},label:'不應匯出吸附提示'},notePreview:{point:{x:100,y:100},text:'不應匯出暫存文字'}});
  assert.equal(actual,expected,'editor-only avoidance and suppressed messages cannot change export');
  assert(actual.includes(value.text));
  assert(f.R.exportSVG(f.doc,{detail:false,date:null,prefix:'audit-notes-'}).includes(value.text),'the full export also retains the authored annotation');
});
