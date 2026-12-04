'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/index.html'), 'utf8');
const implementation = html.match(/^  function planSectionLocators\([\s\S]*?^  }/m);
assert(implementation, 'shipped section locator layout');
const compute = vm.runInNewContext('('+implementation[0]+')');
const viewport = {width:393,height:480};
const part = (id,x,y,w=2.4,h=2.9) => ({id,x,y,w,h});
const plan = (items,settings={}) => structuredClone(compute({items,viewport,...settings}));
const intersects = (a,b) => a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
const box = m => ({left:m.x-38,right:m.x+38,top:m.y-22,bottom:m.y+22});

test('a distant stud has a touch target beside its real geometry; closeups and large panels need no marker', () => {
  for(const item of [part('stud',81,72),part('closer',81,72,26,28)]) {
    const result=plan([item]), [mark]=result.markers;
    assert.deepEqual(mark.ids,[item.id]);
    assert.equal(mark.anchorX,item.x+item.w/2);
    assert.equal(mark.anchorY,item.y+item.h/2);
    assert(!intersects(box(mark),{left:item.x,right:item.x+item.w,top:item.y,bottom:item.y+item.h}));
    assert.equal(result.fallback,false);
    assert.equal(result.unmarked,0);
  }
  assert.deepEqual(plan([part('stud',50,70,64,78),part('large',-100,-100,800,680)]).markers,[]);
  const thin=plan([part('board',100,-500,3,1400)]);
  assert.equal(thin.markers[0].anchorY,240);
  assert.equal(thin.markers[0].anchorX,101.5);
});

test('partial obstruction keeps the anchor on the exposed material and badges away from other geometry and controls', () => {
  const bar={left:0,top:0,right:390,bottom:110};
  const big=part('panel',180,150,150,170), board=part('board',170,40,6,240);
  const result=plan([board,big],{obstacles:[bar]});
  const [mark]=result.markers;
  assert.deepEqual(mark.ids,['board']);
  assert(mark.anchorY>=bar.bottom && mark.anchorY<board.y+board.h);
  assert(!intersects(box(mark),bar));
  assert(!intersects(box(mark),{left:big.x,right:big.x+big.w,top:big.y,bottom:big.y+big.h}));
});

test('nearby pieces share a real anchor and distant pieces retain separate, stable, nonintersecting targets', () => {
  const items=[part('a',2,4),part('b',4,6),part('c',315,361)],
    first=plan(items), repeated=plan(items);
  assert.deepEqual(first,repeated);
  assert.deepEqual(first.markers.map(m=>m.ids),[['a','b'],['c']]);
  assert(!intersects(box(first.markers[0]),box(first.markers[1])));
  for(const marker of first.markers) {
    const bounds=box(marker);
    assert(bounds.left>=0 && bounds.right<=viewport.width && bounds.top>=0 && bounds.bottom<=viewport.height);
  }
  const selection=plan(items,{selectedIds:['b']});
  assert.deepEqual(selection.markers[0].ids,['b','a']);
  assert.equal(selection.markers[0].anchorX,items[1].x+items[1].w/2);
});

test('a wall-corner stud borrows the next free lane beyond its dimension chips', () => {
  const stud=part('wall-stud',31,181), obstacles=[
    {left:38,right:88,top:89,bottom:272},
    {left:92,right:216,top:172,bottom:203}
  ];
  const result=plan([stud],{viewport:{width:393,height:664},obstacles});
  assert.equal(result.fallback,false);
  assert.equal(result.markers.length,1);
  const mark=result.markers[0];
  assert.equal(mark.anchorX,stud.x+stud.w/2);
  assert.equal(mark.anchorY,stud.y+stud.h/2);
  assert(mark.x-mark.anchorX>=90,'the adjacent lane is blocked');
  assert(Math.hypot(mark.x-mark.anchorX,mark.y-mark.anchorY)<=125,'the leader stays local');
  assert(obstacles.every(obstacle=>!intersects(box(mark),obstacle)));
});

test('the measured phone floor detail finds the narrow pocket above the selection controls', () => {
  const stud=part('floor-stud',31.44,429.04595,2.41695,2.95405);
  const obstacles=[
    [0,0,393,0], [68.44,289.6767,155.64,323.6767], [47.44,442,89.9,461],
    [39.44,375.04595,99.94,419.04595], [97.9,440,158.4,484], [166.4,438,218.4,482],
    [190.32,385.8462,293.84,413.8462], [68.5,434,324.5,486], [89,379,304,431],
    [8,5,236,45], [357,0,393,26]
  ].map(([left,top,right,bottom])=>({left,top,right,bottom}));
  const {markers,fallback}=plan([stud],{viewport:{width:393,height:492},obstacles,selectedIds:[stud.id]});
  assert.equal(fallback,false);
  assert.equal(markers.length,1);
  const mark=markers[0], bounds=box(mark);
  const padded={left:bounds.left-4,right:bounds.right+4,top:bounds.top-4,bottom:bounds.bottom+4};
  assert.deepEqual(mark.ids,[stud.id]);
  assert(Math.abs(mark.anchorX-(stud.x+stud.w/2))<1e-7);
  assert(Math.abs(mark.anchorY-(stud.y+stud.h/2))<1e-7);
  assert(Math.hypot(mark.x-mark.anchorX,mark.y-mark.anchorY)<=150);
  assert(obstacles.every(rect=>!intersects(padded,rect)));
});

test('outside, hidden behind a sheet and too little space for targets are distinct and leave a recovery path', () => {
  const empty=plan([]), outside=plan([part('outside',-40,20)]),
    covered=plan([part('occluded',50,70)],{obstacles:[{left:20,right:90,top:40,bottom:85}]}),
    squeezed=plan([part('inside',12,15)],{viewport:{width:65,height:70}}),
    readable=plan([part('inside',50,60,50,50),part('outside',-500,-500)]);
  assert.deepEqual([empty.outside,empty.fallback],[false,false]);
  assert.deepEqual([outside.outside,outside.fallback,outside.occluded],[true,true,0]);
  assert.deepEqual([covered.outside,covered.fallback,covered.occluded],[false,true,1]);
  assert.deepEqual([squeezed.outside,squeezed.fallback,squeezed.unmarked],[false,true,1]);
  assert.deepEqual([readable.outside,readable.fallback],[false,false]);
});

test('busy plans limit badge coverage while counting only real nearby pieces in each marker', () => {
  const items=Array.from({length:500},(_,i)=>part(String(i),60+(i%4)*210+i%3,60+(Math.floor(i/4)%4)*160));
  const result=plan(items,{viewport:{width:960,height:700}}), ids=result.markers.flatMap(m=>m.ids);
  assert.equal(result.markers.length,8);
  assert(result.unmarked>0);
  assert.equal(new Set(ids).size,ids.length);
  assert.equal(ids.length+result.unmarked,items.length);
  for(const mark of result.markers) for(const id of mark.ids) {
    const item=items[Number(id)];
    assert(Math.abs(item.x+item.w/2-mark.anchorX)<=52);
    assert(Math.abs(item.y+item.h/2-mark.anchorY)<=40);
  }
  const dense=Array.from({length:500},(_,i)=>part(String(i),12+(i%18)*20,12+Math.floor(i/18)*16));
  const full=plan(dense);
  assert.deepEqual([full.markers.length,full.fallback,full.unmarked,full.outside],[0,true,500,false]);
});
