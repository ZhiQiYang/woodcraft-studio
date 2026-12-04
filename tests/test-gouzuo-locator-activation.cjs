'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {fixture} = require('./test-gouzuo-text-transfer.cjs');

const source = fixture();
const actual = ['canEditRcFromCanvas','sectionLocatorsAvailable','handleSectionLocator'].map(source.actual).join('\n');

function setup() {
  const material = id => Object.freeze({id,name:'角材',x:0,y:id==='a'?0:400});
  const a=material('a'), b=material('b'), other=material('other'), rc={id:'wall',role:'environment'};
  const rows={}, dialog={open:false,dataset:{},addEventListener(){}}, selected=[], focused=[];
  const state={
    scopedCommandsReady:true, generationActive:false, elevationActive:false, rcEdit:null, regionZoom:null,
    sectionEdit:{mode:'select',selected:[],pickCandidates:[]}, document:{querySelector:()=>dialog.open},
    mobilePlacementViewport:()=>true, guiGestureActive:()=>false, hasPendingDocumentEdit:()=>false,
    doc:{objects:[rc,a,other,b]}, C:{getObject:(doc,id)=>doc.objects.find(o=>o.id===id),isEnvironment:o=>o.role==='environment'},
    select:ids=>{selected.push(...ids);return true;},focusPlacedFieldMaterial:o=>focused.push(o.id),focusDrawing(){},status(){},
    constructionObjects:()=>state.doc.objects.filter(o=>!state.C.isEnvironment(o)), esc:String, showNumber:String,
    dialog, $:()=>rows, openDialog:(_,html,config)=>{dialog.open=true;dialog.html=html;dialog.dataset.surface=config.surface;},
    closeDialog:()=>{dialog.open=false;}
  };
  vm.runInNewContext(actual,state);
  return {state,dialog,selected,focused,choose:id=>rows.onclick({target:{closest:()=>({dataset:{locateId:id}})}})};
}

test('a single section locator focuses the surviving construction item, and idle-state guards preserve active work',()=>{
  const {state,focused}=setup();
  assert.equal(state.handleSectionLocator(['gone','wall','a','a']),true);
  assert.deepEqual(focused,['a']);
  assert.equal(state.handleSectionLocator(['gone','wall']),false);
  state.sectionEdit.placement={draft:true};assert.equal(state.handleSectionLocator(['a']),false);
  state.sectionEdit.placement=null;state.sectionEdit.multiSelect=true;assert.equal(state.handleSectionLocator(['a']),false);
  state.sectionEdit.multiSelect=false;state.hasPendingDocumentEdit=()=>true;assert.equal(state.handleSectionLocator(['a']),false);
  state.hasPendingDocumentEdit=()=>false;state.guiGestureActive=()=>true;assert.equal(state.handleSectionLocator(['a']),false);
  assert.deepEqual(focused,['a']);
});

test('an overlapping locator offers only its members, distinguished by project number and elevation',()=>{
  const {state,dialog,choose,selected,focused}=setup();
  state.handleSectionLocator(['b','a']);
  assert.equal(dialog.open,true);assert.deepEqual(selected,[]);
  assert.match(dialog.html,/01<\/span><strong>角材/);assert.match(dialog.html,/03<\/span><strong>角材/);
  assert.match(dialog.html,/離地 400 mm/);assert.doesNotMatch(dialog.html,/data-locate-id="(?:other|wall)"/);
  choose('b');assert.deepEqual(selected,['b']);assert.deepEqual(focused,['b']);assert.equal(dialog.open,false);
});

test('a superseded or injected section-locator choice cannot select a different project or an unlisted piece',()=>{
  for(const action of ['replace','unlisted','placement']) {
    const {state,choose,selected}=setup();state.handleSectionLocator(['a','b']);
    if(action==='replace')state.doc={objects:[...state.doc.objects]};
    if(action==='placement')state.sectionEdit.placement={draft:true};
    choose(action==='unlisted'?'other':'b');assert.deepEqual(selected,[]);
  }
});
