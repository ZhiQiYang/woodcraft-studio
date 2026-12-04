'use strict';
const test = require('node:test');
const { fixture } = require('./test-gouzuo-text-transfer.cjs');

function recipe() {
  const f = fixture();
  const start = f.source.indexOf('  const presets = [');
  f.run(f.source.slice(start, f.source.indexOf('\n  ];', start) + 5));
  for (const name of ['fieldFitCount','wallRecipeLayout','wallRecipeCommands','probeWallRecipe','materialCreateCommandArgs']) {
    f.run(f.actual(name));
  }
  f.run(`
    const wall = doc.objects.find(o => o.environmentType === 'left-wall');
    const options = {wallId:wall.id, height:2800, studIndex:0, boardIndex:2, spacing:400};
    function plan(source, patch = {}) {
      const layout = wallRecipeLayout(source,{...options,...patch});
      const ids = Array.from({length:layout.studCount+layout.pieces.length},(_,i)=>'recipe-'+i);
      const entries = wallRecipeCommands(source,layout,ids);
      return {layout,entries,ids,commands:entries.map(e=>makeCommand(e.op,e.args))};
    }
    function apply(source, proposal) {
      const runtime = CMD.createDocumentRuntime({document:source});
      const result = runtime.executeBatch(proposal.commands,{label:'整面牆一次放'});
      assert.equal(result.ok,true,result.error?.message);
      return runtime;
    }
  `);
  return f;
}

test('wall recipe makes seven attached studs and two stock-size-aware panel pieces in one undo step', () => {
  recipe().run(`
    const before = CMD.documentHash(doc), p = plan(doc);
    probeWallRecipe(p.layout,p.entries);
    assert.equal(CMD.documentHash(doc),before);
    const runtime = apply(doc,p), result = runtime.snapshot();
    assert.equal(result.history.length,1);
    const items = result.document.objects.filter(o=>!C.isEnvironment(o));
    assert.deepEqual(items.filter(o=>o.kind==='wood').map(o=>o.y),[0,400,800,1200,1600,2000,2400]);
    assert(items.filter(o=>o.kind==='wood').every(o=>o.x===0 && o.follow.targetId===wall.id));
    const sheets = items.filter(o=>o.kind==='board');
    assert.deepEqual(sheets.map(o=>[o.x,o.y,o.w,o.h]),[[27,0,6,1830],[27,1830,6,970]]);
    assert(sheets.every(o=>o.follow.targetId===p.ids[0] && o.extrusion.length===915));
    assert(sheets.every(o=>C.materialOverstock(o.material,C.materialDimensions(o)).length===0));
    assert.equal(C.solidConflicts(result.document).length,0);
    assert.equal(runtime.executeBatch([makeCommand('history.undo',{})]).ok,true);
    assert.equal(CMD.documentHash(runtime.snapshot().document),before);
    assert.equal(runtime.executeBatch([makeCommand('history.redo',{})]).ok,true);
    assert.equal(CMD.documentHash(runtime.snapshot().document),CMD.documentHash(result.document));
  `);
});

test('right wall, known depth and changed height tile all dimensions and cut the final column and row', () => {
  recipe().run(`
    const two=C.configureEnvironment(doc,{scenario:'two-walls-ceiling'}), right=two.objects.find(o=>o.environmentType==='right-wall');
    const base=C.setExtrusion(two,[],{includeEnvironment:true,start:-85,length:1400});
    const p=plan(base,{wallId:right.id,studIndex:1,boardIndex:4,spacing:360,height:2700});
    assert.equal(p.commands[0].op,'environment.resize');
    const result=apply(base,p).snapshot(), material=result.document.objects.filter(o=>!C.isEnvironment(o));
    assert.equal(result.history.length,1);
    assert.equal(result.document.room.height,2700);
    const studs=material.filter(o=>o.kind==='wood'), panels=material.filter(o=>o.kind==='board');
    assert.equal(studs.length,8); assert.equal(studs[0].x,two.room.width-33);
    assert(studs.every(o=>o.follow.side==='left' && o.extrusion.start===-85 && o.extrusion.length===1400));
    assert.deepEqual(panels.map(o=>[o.y,o.h,o.extrusion.start,o.extrusion.length]),[[0,2440,-85,1220],[0,2440,1135,180],[2440,260,-85,1220],[2440,260,1135,180]]);
    assert(panels.every(o=>o.x===two.room.width-50 && o.follow.side==='left'));
    assert.equal(p.layout.pieces.filter(piece=>piece.cut).length,3);
    assert.equal(C.solidConflicts(result.document).length,0);
  `);
});

test('no wall, precision limits, no cover, too short a wall and a late panel collision leave original geometry intact', () => {
  recipe().run(`
    assert.throws(()=>plan(blankProject()),/RC 牆/);
    assert.throws(()=>plan(doc,{height:25}),/牆高不足/);
    assert.equal(fieldFitCount(.01,33.02,433.03,400),2);
    assert.equal(fieldFitCount(.01,33.02,433.02,400),1);
    const p=plan(doc,{boardIndex:-1}); assert.equal(p.layout.pieces.length,0);
    assert.equal(apply(doc,p).snapshot().document.objects.filter(o=>!C.isEnvironment(o)).length,7);
    const conflict=C.createMaterial(doc,{id:'late-collision',name:'現有板材',kind:'board',x:27,y:2500,w:6,h:100});
    const before=CMD.documentHash(conflict), blocked=plan(conflict);
    assert.throws(()=>probeWallRecipe(blocked.layout,blocked.entries));
    const runtime=CMD.createDocumentRuntime({document:conflict});
    const result=runtime.executeBatch(blocked.commands);
    assert.equal(result.ok,false);assert.equal(runtime.snapshot().history.length,0);
    assert.equal(CMD.documentHash(runtime.snapshot().document),before);
  `);
});
