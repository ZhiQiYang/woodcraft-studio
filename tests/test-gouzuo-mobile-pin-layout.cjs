'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { shipped } = require('./gouzuo-mobile-source.cjs');

// Match the rendered #ov button, including its text, instead of testing only the 44px number.
function layout(pins, bounds) {
  const buttons = pins.map(p => ({
    style: {}, classList: { add() {} }, querySelector: () => ({textContent: '貼在選的那支右邊'}),
    get offsetWidth() { return Math.min(p.w, parseFloat(this.style.maxWidth) || Infinity); },
    offsetHeight: 44
  }));
  const cx = vm.createContext({ov: {querySelectorAll: () => buttons}, pins, bounds});
  vm.runInContext([shipped('secPinLayout'), shipped('secPlacePins'), 'secPlacePins(pins, bounds)'].join('\n'), cx);
  const boxes = buttons.map((button, i) => {
    const w = button.offsetWidth, x = parseFloat(button.style.left) - (pins[i].left ? w : 0);
    const y = parseFloat(button.style.top);
    return {x, y, right: x + w, top: y - 22, bottom: y + 22};
  });
  for (const a of boxes) {
    assert(a.x >= bounds.x0 && a.right <= bounds.x1 && a.top >= bounds.y0 && a.bottom <= bounds.y1);
    for (const b of boxes) if (a !== b) {
      assert(a.x >= b.right + 7 || b.x >= a.right + 7 || a.top >= b.bottom + 7 || b.top >= a.bottom + 7,
        'Every label and number should hit only its own candidate');
    }
  }
  return boxes;
}

test('placing a stud above the selected one stays separate from below, left and right across orientations', () => {
  for (const [width, height] of [[390,690],[390,844],[320,568],[778,390],[502,320]]) {
    const x = width / 2, y = height / 2, w = width < 540 ? 86 : 194;
    const boxes = layout([
      {x:x+90, y, w}, {x:x+38, y:y-53, w}, {x:x-90, y, w, left:true}, {x:x+38, y:y+53, w},
      {x:90, y:-900, w:198}, {x:90, y:-3000, w:138}, {x:3000, y:y+88, w:138, left:true}
    ], {x0:8,y0:width>height?40:64,x1:width-8,y1:height-86});
    assert(boxes[1].y < boxes[3].y, 'the top option is visually above the bottom option');
    assert(boxes[2].x < boxes[0].x);
  }
});

test('crowded boards, cropped names and a floating toolbox still leave every position tappable', () => {
  const pins = Array.from({length:8}, (_, i) => ({x:180,y:140,left:i%3===0,w:i%2?285:195}));
  for (const bounds of [{x0:80,y0:64,x1:312,y1:454},{x0:8,y0:72,x1:424,y1:230}]) layout(pins, bounds);
});

test('a frame timestamp earlier than the start of a zoom never produces negative SVG dimensions', () => {
  const cx = vm.createContext({
    anim: 0, view: {s:.06,ox:0,oy:0}, performance: {now: () => 100},
    requestAnimationFrame: fn => { cx.frame = fn; }, cancelAnimationFrame() {},
    matchMedia: () => ({matches:false}), render() {}
  });
  vm.runInContext(shipped('go') + '\ngo({s:2.4,ox:10,oy:30},true,true)', cx);
  cx.frame(86);
  assert.equal(cx.view.s, .06);
  assert.equal(cx.view.oy, 0);
  cx.frame(370);
  assert.equal(cx.view.s, 2.4);
});
