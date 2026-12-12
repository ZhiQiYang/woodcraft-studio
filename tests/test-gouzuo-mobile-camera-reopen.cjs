'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { section, shipped } = require('./gouzuo-mobile-source.cjs');

const camera = section('/* GZ-MOBILE:START section-camera', '/* GZ-MOBILE:END section-camera');
const startup = section("if (isLine && lsGet('gz-hint-line')", "if (startLink === 'sec')");
function open(items, { w = 320, h = 492, rw = 3600, line = false } = {}) {
  const c = vm.createContext({
    items, w, h, env: { room: true, RW: rw }, H: 2800, slActiveId: null, plan: {}, sel: null,
    view: {}, anim: 0, frames: 0, isLine: line, sp0: 'sec', EDGE: 28, FLOOR: 22,
    notesEl: { offsetHeight: 0, offsetTop: 8, contains: t => t === 'notice' },
    lsGet: () => null, stPut() {}, setBall() {}, relayout() {}, LINE_TXT: 'LINE',
    cancelAnimationFrame() {}, matchMedia: () => ({ matches: true }),
    matOf: () => ({ cls: 'cal' }), matArt: () => ''
  });
  const run = code => vm.runInContext(code, c);
  run(`
    const W=()=>w,VH=()=>h,LS=()=>h<w,gutL=()=>0,gutR=()=>0;
    const sx=x=>view.ox+x*view.s, sy=y=>view.oy-y*view.s;
    function render(){ frames++; }
    let tap, notice;
    const app={addEventListener:(_,fn)=>tap=fn, removeEventListener:()=>tap=null};
    function note(id,o){notice=o;notesEl.offsetHeight=o?108:0;}
    ${camera}
    ${shipped('itemSvg')}
    ${startup}
  `);
  const visible = () => {
    for (const it of items) {
      const { ox, oy, s } = c.view;
      assert(ox + it.x * s >= 0 && ox + (it.x + it.w) * s <= c.w, 'both horizontal edges in view');
      const top = c.notesEl.offsetHeight ? c.notesEl.offsetTop + c.notesEl.offsetHeight : 0;
      assert(oy - (it.y + it.h) * s >= top && oy - it.y * s <= c.h, 'vertically clear of the LINE reminder and controls');
    }
  };
  return { run, c, visible };
}

test('重開剖面和換方向都對準右牆角材，主動看牆面仍可回到左牆', () => {
  const f = open([{ id: 1, x: 3573, y: 0, w: 27, h: 33, stud: true }]);
  f.visible();
  assert(f.c.view.s * 27 >= 24);
  assert.equal(f.c.frames, 1, '一開始只取景繪製一次');
  f.run('w=744;h=350;if(atHome()) fitHome(false,homeV.restored)');
  f.visible();
  f.run('w=320;h=492;fitHome(true)');
  assert(f.run('sx(0)') > 0);
  assert.equal(f.c.frames, 3);
});

test('剖面只有 RC、冷氣、管線或兩側物件也全部入鏡', () => {
  const pipe = { id: 1, rc: true, pipe: true, x: 3100, y: 2400, w: 70, h: 70 };
  const ac = { id: 2, rc: true, ac: 'r', x: 3300, y: 2110, w: 300, h: 320 };
  const beam = { id: 3, rc: true, x: 3200, y: 2300, w: 400, h: 500 };
  for (const items of [[pipe], [ac], [beam], [pipe, ac], [{ ...beam, x: 0 }, ac]]) open(items).visible();
  open([{ ...beam, x: 0 }, { ...ac, x: 19700 }], { rw: 20000 }).visible();
  assert.equal(open([]).c.frames, 1, '空白圖不循環取景');
});

test('LINE 初次開啟先留提醒高度，操作畫布時收起，不移動手指下的樑', () => {
  const f = open([{ id: 1, rc: true, x: 0, y: 2300, w: 400, h: 500 }], { line: true });
  f.visible();
  f.run("tap({target:'notice'})");
  assert(f.run('notice'));
  f.run("tap({target:'canvas'})");
  assert.equal(f.run('notice'), null);
  assert.equal(f.c.frames, 1);
  f.run('fitItems(true)');
  f.visible();
});

test('遠看右牆和天花薄板時，最小繪製寬度保持在室內，不更改原始毫米數', () => {
  const board = { id: 1, x: 3594, y: 970, w: 6, h: 1830, k: 'cal' };
  const f = open([board]);
  f.visible();
  const mark = f.run('itemSvg(items[0])');
  const num = key => Number(mark.match(new RegExp(key + '="([.0-9-]+)"'))[1]);
  assert(Math.abs(num('x') + num('width') + num('stroke-width') / 2 - f.run('sx(3600)')) < 0.001);
  assert.equal(board.w, 6);
});

test('窄螢幕直橫向都不把長板末端推到牆外或 LINE 提醒下方', () => {
  for (const [w, h] of [[320, 492], [480, 320], [768, 350]]) {
    for (const line of [false, true]) {
      open([{ id: 1, x: 885, y: 2794, w: 1830, h: 6 }], { w, h, line }).visible();
      open([{ id: 1, x: 3594, y: 0, w: 6, h: 1830 }], { w, h, line }).visible();
    }
  }
});
