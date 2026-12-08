'use strict';
// Exercise the shipped mobile section commands. Only rendering and the keypad
// are seams; geometry, anchors, collision decisions and undo/redo are real code.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const sourcePath = path.resolve(process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'));
const html = fs.readFileSync(sourcePath, 'utf8');
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];

function section(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start);
  assert(start >= 0 && end > start, 'shipped section must exist: ' + from);
  return script.slice(start, end);
}

function shippedFunction(name, optional = false) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(script);
  if (!match && optional) return '';
  assert(match, 'shipped function must exist: ' + name);
  let end = script.indexOf('\n', match.index);
  while (end >= 0) {
    const candidate = script.slice(match.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; }
    catch (_) { end = script.indexOf('\n', end + 1); }
  }
  throw new Error('cannot extract shipped function: ' + name);
}

const materials = section('const MATS = [', '/* ---------- 狀態');
const historyAndCollision = section('const snapshot = ', '/* ---------- 畫面');
const commands = ['slState', 'roomTry', 'segTry', 'rotate', 'setRoom', 'editSeg']
  .map(name => shippedFunction(name, name === 'roomTry' || name === 'segTry')).join('\n');
const run = (c, code) => vm.runInContext(code, c);
const plain = value => JSON.parse(JSON.stringify(value));
const stud = (id, x, y, w = 27, h = 33) => ({ id, k: 'studV', stud: true, x, y, w, h, fixed: false });
const panel = (id, x, y, w = 1830, h = 6) => ({ id, k: 'cal', stud: false, x, y, w, h, spec: '36', fixed: false });
const line = pts => ({ id: 11, pts });

function fixture(initial = {}) {
  const input = plain({ RW: 3600, H: 2800, items: [], lines: [], ...initial });
  const c = vm.createContext({ console, input, events: [] });
  c.keypad = (title, init, presets, onOK, onCancel, ext) => {
    c.dialog = { title, init, presets, onOK, onCancel, ext };
  };
  run(c, `
    const env = {room:true,RW:input.RW}; let H=input.H, slActiveId=null, sdDepth=null, mtSourceId=null, mtRoomBounds=false;
    let items=input.items, lines=input.lines, nextId=20;
    let sel=items[0]?.id ?? null, selL=lines[0]?.id ?? null, mode=null;
    let undoStack=[], redoStack=[];
    const NF=new Intl.NumberFormat('en-US'), fmt=n=>NF.format(Math.round(n));
    const sheet={style:{display:'none'}};
    const menuOpen=()=>false, closeMenu=()=>{}, closeSheet=()=>{}, hideBar=()=>{};
    const render=()=>events.push('render'), fitAll=()=>events.push('fit');
    const toast=(message, undo)=>events.push({message,undo});
    ${materials}
    ${historyAndCollision}
    ${commands}
  `);
  return c;
}

function capture(c, seedHistory = false) {
  if (seedHistory) run(c, 'undoStack=[snapshot()]; redoStack=[snapshot()];');
  return {
    state: run(c, 'JSON.stringify({RW:env.RW,H,items,lines,nextId,sel,selL,mode,undoStack,redoStack})'),
    items: run(c, 'items'), item: run(c, 'items[0]'), lines: run(c, 'lines'), line: run(c, 'lines[0]')
  };
}

function assertUnchanged(c, before) {
  assert.equal(capture(c).state, before.state, 'rejected/no-op edit must preserve geometry, selection and both histories');
  assert.equal(run(c, 'items'), before.items, 'do not replace the item list on rejection');
  assert.equal(run(c, 'items[0]'), before.item, 'do not replace the selected item on rejection');
  assert.equal(run(c, 'lines'), before.lines, 'do not replace the line list on rejection');
  assert.equal(run(c, 'lines[0]'), before.line, 'do not replace the selected line on rejection');
}

function scene(c) { return plain(run(c, '({RW:env.RW,H,items,lines})')); }
function submit(c, value) {
  assert(c.dialog, 'the real edit command must open its keypad');
  const error = c.dialog.ext?.check?.(value);
  if (error) return { accepted: false, error };
  c.dialog.onOK(value);
  return { accepted: true };
}
function assertOneUndo(c, before, after) {
  assert.equal(run(c, 'undoStack.length'), 1);
  assert.equal(run(c, 'redoStack.length'), 0);
  run(c, 'doUndo()'); assert.deepEqual(scene(c), before);
  assert.equal(run(c, 'undoStack.length'), 0);
  assert.equal(run(c, 'redoStack.length'), 1);
  run(c, 'doRedo()'); assert.deepEqual(scene(c), after);
}
function near(actual, expected, message) { assert(Math.abs(actual - expected) < 1e-7, message + ': ' + actual + ' versus ' + expected); }

test('F01: rotating a 3000 mm panel in a 2800 mm room is rejected without changing its state or history', () => {
  const c=fixture({items:[panel(1,420,570,3000,6)]}), before=capture(c,true);
  run(c,'rotate(items[0])'); assertUnchanged(c,before);
});

test('F01: a tall panel cannot rotate through the room side walls', () => {
  const c=fixture({H:5000,items:[panel(1,420,100,6,4200)]}), before=capture(c,true);
  run(c,'rotate(items[0])'); assertUnchanged(c,before);
});

test('F01: a legal rotation retains right/top anchors and is one undoable edit', () => {
  const c=fixture({items:[panel(1,2685,2794,915,6)]}), before=scene(c);
  run(c,'rotate(items[0])');
  const after=scene(c);
  assert.deepEqual(after.items[0],panel(1,3594,1885,6,915));
  assertOneUndo(c,before,after);
});

test('F01: a legal-size rotation still rejects a new material collision', () => {
  const c=fixture({items:[panel(1,200,100,100,10),stud(2,200,140,10,20)]}), before=capture(c,true);
  run(c,'rotate(items[0])'); assertUnchanged(c,before);
});

test('F02: reducing room width cannot silently cut an existing full panel', () => {
  const c=fixture({items:[panel(1,0,33)],lines:[line([[100,100],[500,100]])]}), before=capture(c,true);
  c.setRoom('w',600); assertUnchanged(c,before);
});

test('F02: reducing room width cannot clamp separate materials into the same position', () => {
  const c=fixture({items:[stud(1,1000,300),stud(2,2000,300)]}), before=capture(c,true);
  c.setRoom('w',600); assertUnchanged(c,before);
});

test('F02: room changes cannot clamp completion-line endpoints', () => {
  for (const [field,value,pts] of [
    ['w',3000,[[820,600],[3600,600]]],
    ['h',2400,[[100,2200],[100,2800]]]
  ]) {
    const c=fixture({lines:[line(pts)]}), before=capture(c,true);
    c.setRoom(field,value); assertUnchanged(c,before);
  }
});

test('F02: valid width changes move the right-wall assembly without cutting or moving free material/lines', () => {
  const c=fixture({items:[stud(1,3573,400),panel(2,3556,100,17,500),stud(3,1000,500)],lines:[line([[100,100],[2000,1500]])]});
  const before=scene(c), untouched=capture(c);
  if (c.roomTry) {
    const proposal=plain(c.roomTry('w',3200));
    assert.equal(proposal.W,3200); assert.equal(proposal.H,2800); assert.equal(proposal.err,undefined);
    assertUnchanged(c,untouched);
  }
  c.setRoom('w',3200);
  const after=scene(c);
  assert.deepEqual(after.items,[stud(1,3173,400),panel(2,3156,100,17,500),stud(3,1000,500)]);
  assert.deepEqual(after.lines,before.lines);
  assertOneUndo(c,before,after);
});

test('F02: valid height changes move the ceiling assembly with all material dimensions preserved', () => {
  const c=fixture({items:[stud(1,1200,2767),panel(2,0,2761,1500,6),stud(3,1000,500)],lines:[line([[100,100],[2000,1500]])]});
  const before=scene(c);
  c.setRoom('h',2600);
  const after=scene(c);
  assert.deepEqual(after.items,[stud(1,1200,2567),panel(2,0,2561,1500,6),stud(3,1000,500)]);
  assert.deepEqual(after.lines,before.lines);
  assertOneUndo(c,before,after);
});

test('F02: moving a wall-attached item cannot introduce overlap with a free item or RC block', () => {
  for (const items of [
    [stud(1,2970,300),stud(2,3573,300)],
    [panel(1,2700,500,150,6),{id:2,k:'rc',rc:true,stud:false,x:3200,y:400,w:400,h:500,fixed:false}]
  ]) {
    const c=fixture({items}), before=capture(c,true);
    c.setRoom('w',3000); assertUnchanged(c,before);
  }
});

test('F02: a ceiling change cannot move attached material through a free one', () => {
  const c=fixture({items:[stud(1,1200,2560),stud(2,1200,2767)]}), before=capture(c,true);
  c.setRoom('h',2600); assertUnchanged(c,before);
});

test('F02: an unrelated legal resize remains possible for an unchanged pre-existing overlap', () => {
  const items=[stud(1,1000,1000),stud(2,1010,1000)], c=fixture({items});
  c.setRoom('w',4000);
  assert.equal(scene(c).RW,4000); assert.deepEqual(scene(c).items,items);
  assert.equal(run(c,'undoStack.length'),1);
});

test('F02: invalid room dimensions and axes are refused instead of clamped or accepted', () => {
  for (const [field,value] of [['w',599],['h',20001],['w',0],['h',-1],['w',NaN],['h',Infinity],['other',3000]]) {
    const c=fixture({items:[stud(1,0,0)]}), before=capture(c,true);
    c.setRoom(field,value); assertUnchanged(c,before);
  }
});

test('F02: unchanged room dimensions do not clear redo or add an undo', () => {
  for (const [field,value] of [['w',3600],['h',2800]]) {
    const c=fixture({items:[stud(1,0,0)]}), before=capture(c,true);
    c.setRoom(field,value); assertUnchanged(c,before);
  }
});

test('F03: the keypad rejects 5000 mm beyond the wall and keeps the same edit available for correction', () => {
  const c=fixture({lines:[line([[820,1000],[2410,1000]])]}), before=capture(c,true);
  c.editSeg(0); const dialog=c.dialog;
  assert.equal(submit(c,5000).accepted,false);
  assertUnchanged(c,before); assert.equal(c.dialog,dialog);
  assert.equal(submit(c,2000).accepted,true);
  assert.deepEqual(scene(c).lines[0].pts,[[820,1000],[2820,1000]]);
  assert.equal(run(c,'undoStack.length'),2);
});

test('F03: growing or shortening a segment checks every following point, not only its own endpoint', () => {
  for (const [pts,value] of [
    [[[100,100],[600,100],[3500,600]],900],
    [[[1000,1000],[1500,1000],[100,1200]],100],
    [[[1000,1000],[1000,1500],[1200,100]],100]
  ]) {
    const c=fixture({lines:[line(pts)]}), before=capture(c,true);
    c.editSeg(0); assert.equal(submit(c,value).accepted,false); assertUnchanged(c,before);
  }
});

test('F03: the confirmation callback also rejects invalid edits instead of relying only on keypad validation', () => {
  const c=fixture({lines:[line([[820,1000],[2410,1000]])]}), before=capture(c,true);
  c.editSeg(0); c.dialog.onOK(5000); assertUnchanged(c,before);
});

test('F03: valid horizontal and vertical changes translate the whole tail and create one undo', () => {
  for (const [pts,value,expected] of [
    [[[100,200],[600,200],[600,500],[800,700]],900,[[100,200],[1000,200],[1000,500],[1200,700]]],
    [[[300,200],[300,700],[650,900]],800,[[300,200],[300,1000],[650,1200]]]
  ]) {
    const c=fixture({lines:[line(pts)]}), before=scene(c), untouched=capture(c);
    c.editSeg(0);
    if (c.dialog.ext?.check) { assert.equal(c.dialog.ext.check(value),''); assertUnchanged(c,untouched); }
    assert.equal(submit(c,value).accepted,true);
    const after=scene(c); assert.deepEqual(after.lines[0].pts,expected);
    assertOneUndo(c,before,after);
  }
});

test('F03: diagonal resizing preserves its direction, exact target length and downstream geometry', () => {
  const pts=[[100,100],[400,500],[500,600],[650,600]], c=fixture({lines:[line(pts)]}), before=scene(c);
  c.editSeg(0); assert.equal(submit(c,1001).accepted,true);
  const after=scene(c), q=after.lines[0].pts;
  near(Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),1001,'requested segment length');
  near((q[1][0]-q[0][0])/(q[1][1]-q[0][1]),3/4,'segment direction');
  for (let i=2;i<q.length;i++) for(let axis=0;axis<2;axis++) near(q[i][axis]-q[i-1][axis],pts[i][axis]-pts[i-1][axis],'tail vector');
  assert.deepEqual(q[0],pts[0]); assertOneUndo(c,before,after);
});

test('F03: a segment may end exactly on the room boundary without clipping its tail', () => {
  const c=fixture({lines:[line([[100,100],[400,500],[500,600]])]});
  c.editSeg(0); assert.equal(submit(c,3250).accepted,true);
  const q=scene(c).lines[0].pts;
  near(q[1][0],2050,'diagonal x'); near(q[1][1],2700,'diagonal y'); near(q[2][1],2800,'tail on ceiling');
});

test('F02/F03: floating-point residue from a valid diagonal endpoint does not block a later room resize', () => {
  const c=fixture({lines:[line([[300,400],[267,356]])]}), original=scene(c);
  c.editSeg(0); assert.equal(submit(c,500).accepted,true);
  const afterLine=scene(c), endpoint=afterLine.lines[0].pts[1];
  near(endpoint[0],0,'endpoint on left wall'); near(endpoint[1],0,'endpoint on floor');
  c.setRoom('w',4000);
  const afterRoom=scene(c);
  assert.equal(afterRoom.RW,4000);
  assert.deepEqual(afterRoom.lines,afterLine.lines,'room resizing must preserve the actual diagonal coordinates');
  assert.equal(run(c,'undoStack.length'),2);
  run(c,'doUndo()'); assert.deepEqual(scene(c),afterLine);
  run(c,'doUndo()'); assert.deepEqual(scene(c),original);
  run(c,'doRedo(); doRedo()'); assert.deepEqual(scene(c),afterRoom);
});

test('F03: zero, negative and nonfinite lengths cannot damage the line or either history', () => {
  for (const value of [0,-10,NaN,Infinity]) {
    const c=fixture({lines:[line([[100,100],[400,500]])]}), before=capture(c,true);
    c.editSeg(0); assert.equal(submit(c,value).accepted,false); assertUnchanged(c,before);
  }
});

test('F03: a zero-length source segment stays finite and unchanged', () => {
  const c=fixture({lines:[line([[100,100],[100,100],[500,100]])]}), before=capture(c,true);
  c.editSeg(0);
  if (c.dialog) assert.equal(submit(c,300).accepted,false);
  assertUnchanged(c,before);
  assert.equal(run(c,'lines.every(l=>l.pts.every(q=>q.every(Number.isFinite)))'),true);
});

test('F03: confirming the displayed unchanged length preserves geometry and redo, including diagonal rounding', () => {
  for (const pts of [[[100,100],[1100,100]],[[100,100],[102,103],[200,200]]]) {
    const c=fixture({lines:[line(pts)]}), before=capture(c,true);
    c.editSeg(0); submit(c,Math.round(c.dialog.init)); assertUnchanged(c,before);
  }
});
