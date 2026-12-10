'use strict';

// Exercise the shipped mobile commands. Rendering and drawer surfaces are
// boundaries; eligibility, command selection, width guards and overflow checks
// come from the actual single-file application.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function shipped(name) {
  const match = new RegExp('^function ' + name + '\\(', 'm').exec(html);
  assert(match, 'missing shipped function: ' + name);
  for (let end = html.indexOf('\n', match.index); end >= 0; end = html.indexOf('\n', end + 1)) {
    const candidate = html.slice(match.index, end);
    try { new vm.Script('(' + candidate + ')'); return candidate; } catch (_) {}
  }
  throw new Error('cannot extract shipped function: ' + name);
}

const room = changes => ({
  id: 11, name: '客廳', closed: true,
  pts: [[0, 0], [4000, 0], [4000, 3000], [0, 3000]],
  t: [120, 120, 120, 120], ops: [], ...changes
});
const section = changes => ({
  id: 1, label: 'A', rid: 11, axis: 'h', at: [1800, 1000], side: 1,
  roomBox: [0, 0, 4000, 3000],
  section: { H: 2800, RW: 4000, items: [], lines: [], nextId: 1 }, ...changes
});

function fixture(names, overrides = {}) {
  const context = vm.createContext({
    console, plan: { v: 1, T: 120, nextId: 12, rooms: [room()] },
    psel: null, ptrace: null, pstart: null, scPlacing: null, slActiveId: null,
    env: { room: true, RW: 4000 }, H: 2800, items: [], lines: [], nextId: 1,
    undoStack: [], redoStack: [], events: [],
    pisW: r => !!r && r.kind === 'wall',
    wGeo: () => ({ L: 4000, t: 120 }),
    esc: value => String(value), fmt: value => new Intl.NumberFormat('en-US').format(Math.round(value)),
    LS: () => false, ic: name => `<svg data-icon="${name}"></svg>`,
    sheetInset: () => ({}), fitAll: () => {}, hideBar: () => {},
    W: () => 390, VH: () => 638, clampN: (n, lo, hi) => Math.max(lo, Math.min(hi, n)),
    toast: message => context.events.push(message),
    openSheet: (title, body, onClose) => { context.drawer = { title, body, onClose }; },
    sheet: { style: {}, onclick: null },
    keypad: (...args) => { context.keypadArgs = args; },
    startRC: () => { context.rcStarted = true; },
    closeSheet: () => {}, render: () => {},
    pushUndo: () => { context.undoStack.push(JSON.stringify({ RW: context.env.RW, H: context.H, items: context.items, lines: context.lines })); },
    ...plain(overrides)
  });
  vm.runInContext(`
    const proom = id => plan.rooms.find(r => r.id === id);
    const slCurrent = () => (plan.sections || []).find(c => c.id === slActiveId) || null;
    const slLinked = slCurrent;
    const slGet = id => (plan.sections || []).find(c => c.id === id) || null;
    ${shipped('pMeasurePending')}
    ${names.includes('scDraw') ? html.slice(html.indexOf('/* ---------- 剖面線幾何 ---------- */'), html.indexOf('/* ---------- 剖面線幾何結束 ---------- */')) : ''}
    ${[...new Set(['scGet', 'scName', ...names])].map(shipped).join('\n')}
  `, context);
  return { context, run: source => vm.runInContext(source, context) };
}

test('section line entry accepts a complete closed room and keeps legacy rooms eligible', () => {
  const f = fixture(['scEligible']);
  for (const value of [room(), room({ measure: { v: 1, values: [4000, 3000, 4000, 3000], auto: [2, 3] } })]) {
    f.context.candidate = value;
    assert.equal(f.run('scEligible(candidate)'), true);
  }
});

test('selected eligible room offers a section line without changing existing room data', () => {
  const f = fixture(['scEligible', 'scSelected', 'pkeyList'], { psel: { k: 'room', rid: 11 } });
  const before = f.run('JSON.stringify(plan)');
  const keys = plain(f.run('pkeyList()'));
  assert(keys.some(k => k[2] === '剖面線' && !k[4]), 'the entry must be visible and usable in the room action bar');
  assert.equal(f.run('JSON.stringify(plan)'), before, 'opening actions must not change the plan or create a section');
});

test('empty plan retains the original draw, rectangle and fit actions', () => {
  const f = fixture(['scEligible', 'scSelected', 'pkeyList']);
  assert.deepEqual(plain(f.run('pkeyList().map(k => k[2])')), ['畫牆', '長方形', '看全部']);
  assert.equal(f.run('plan.sections'), undefined, 'users without section lines do not acquire a new document merely by opening actions');
});

test('unmeasured rooms offer measurement rather than an unusable section entry', () => {
  const r = room({ measure: { v: 1, values: [4000, null, 4000, null], auto: [] } });
  const f = fixture(['scEligible', 'scSelected', 'pkeyList'], { plan: { rooms: [r] }, psel: { k: 'room', rid: 11 } });
  const labels = plain(f.run('pkeyList().map(k => k[2])'));
  assert(labels.includes('填尺寸'));
  assert(!labels.includes('剖面線'));
});

test('selected section exposes view, flip, depth and delete directly', () => {
  const f = fixture(['scEligible', 'scSelected', 'pkeyList'], {
    plan: { rooms: [room()], sections: [section()] }, psel: { k: 'section', rid: 11, sid: 1 }
  });
  const before = f.run('JSON.stringify(plan)');
  const keys = plain(f.run('pkeyList()'));
  for (const label of ['看剖面', '換邊看', '深度', '刪除']) assert(keys.some(k => k[2] === label && !k[4]), label);
  assert.equal(f.run('JSON.stringify(plan)'), before);
});

test('out-of-room material detection preserves the item and tolerates numerical boundary noise', () => {
  const f = fixture(['scOverflow']);
  const checks = [
    [{ x: 0, y: 0, w: 4000, h: 9 }, false],
    [{ x: 3999, y: 0, w: 1.005, h: 33 }, false],
    [{ x: 3900, y: 0, w: 200, h: 33 }, true],
    [{ x: -5, y: 0, w: 27, h: 33 }, true],
    [{ x: 10, y: -20, w: 27, h: 33 }, true],
    [{ x: 10, y: 2780, w: 27, h: 33 }, true]
  ];
  for (const [it, expected] of checks) {
    f.context.item = { id: 2, k: 'studV', stud: true, fixed: false, ...it };
    const before = JSON.stringify(f.context.item);
    assert.equal(f.run('scOverflow(item)'), expected, before);
    assert.equal(JSON.stringify(f.context.item), before, 'overflow reporting must not delete, clamp or resize materials');
  }
});

test('linked section width cannot be changed through the room command', () => {
  const f = fixture(['roomTry', 'setRoom'], { slActiveId: 1, plan: { rooms: [room()], sections: [section()] } });
  const before = f.run('JSON.stringify({env,H,items,lines,undoStack,redoStack})');
  const result = plain(f.run('roomTry("w", 3200)'));
  assert.match(result.err, /平面圖/);
  f.run('setRoom("w", 3200)');
  assert.equal(f.run('JSON.stringify({env,H,items,lines,undoStack,redoStack})'), before);
});

test('linked room drawer explains the width source while keeping height usable; site things live in their own drawer', () => {
  const f = fixture(['openRoom'], { slActiveId: 1, plan: { rooms: [room()], sections: [section()] } });
  f.run('openRoom()');
  assert.match(f.context.drawer.body, /寬度來自平面圖 A–A′/);
  assert.match(f.context.drawer.body, /data-r="h"/);
  assert.equal(f.context.drawer.title, '房間尺寸');
  assert.doesNotMatch(f.context.drawer.body, /data-rc|data-tile|data-ac|data-pipe/, '房間尺寸只管兩個尺寸');
  const click = field => f.context.sheet.onclick({ target: { closest: selector => selector === '[data-r]' ? { dataset: { r: field } } : null } });
  click('w');
  assert.equal(f.context.keypadArgs, undefined, 'linked width must not open an editable keypad');
  assert.match(f.context.events.at(-1), /寬度來自平面圖 A–A′/);
  click('h');
  assert.equal(f.context.keypadArgs[0], '地板到天花多高？');
});

test('現場的東西：樑柱、磁磚、冷氣、管線四張圖卡各自開始放，第五張開冷氣包樑那一頁，連到平面圖的剖面也一樣', () => {
  for (const overrides of [{}, { slActiveId: 1, plan: { rooms: [room()], sections: [section()] } }]) {
    const f = fixture(['openSite'], overrides); const started = [];
    Object.assign(f.context, { startRC: () => started.push('rc'), startTile: () => started.push('tile'), startAC: () => started.push('ac'), startPipe: () => started.push('pipe'), awOpen: () => started.push('wrap') });
    f.run('openSite()');
    assert.equal(f.context.drawer.title, '加現場的東西');
    for (const [key, name] of [['rc', '樑、柱'], ['tile', '磁磚'], ['ac', '冷氣'], ['pipe', '管線'], ['wrap', '冷氣包樑']]) {
      assert.match(f.context.drawer.body, new RegExp(`data-${key}>.*${name}</b>`), name);
      f.context.sheet.onclick({ target: { closest: selector => selector === `[data-${key}]` ? {} : null } });
    }
    assert.deepEqual(started, ['rc', 'tile', 'ac', 'pipe', 'wrap']);
    f.context.sheet.onclick({ target: { closest: () => null } });
    assert.equal(started.length, 5, '點在圖卡外面不開始任何東西');
  }
});

test('legacy unlinked room keeps its editable width drawer', () => {
  const f = fixture(['openRoom']); f.run('openRoom()');
  assert.match(f.context.drawer.body, /左牆到右牆/);
  assert.doesNotMatch(f.context.drawer.body, /寬度來自平面圖/);
  f.context.sheet.onclick({ target: { closest: selector => selector === '[data-r]' ? { dataset: { r: 'w' } } : null } });
  assert.equal(f.context.keypadArgs[0], '左牆到右牆多寬？');
});

for (const [width, height] of [[390, 638], [320, 506], [778, 390]]) {
  test(`section offset/depth numbers stay distinct and connected at ${width}×${height}`, () => {
    const f = fixture(['scSelected', 'scDraw']);
    f.context.W = () => width; f.context.VH = () => height;
    const shapes = [room(), room({ pts: [[0, 0], [4000, 0], [4000, 1400], [1600, 1400], [1600, 3000], [0, 3000]] })];
    for (const r of shapes) for (const axis of ['h', 'v']) for (const side of [-1, 1]) for (const at of [[12, 12], [1000, 1000], [3988, 1200]]) for (const depth of [10, undefined]) {
      const c = section({ axis, side, at, ...(depth == null ? {} : { depth }) });
      f.context.plan = { rooms: [r], sections: [c] };
      f.context.psel = { k: 'section', rid: 11, sid: 1 };
      f.context.view = { s: Math.min((width - 64) / 4000, (height - 72) / 3000), ox: 32, oy: 36 };
      const before = f.run('JSON.stringify(plan)'), result = plain(f.run('scDraw(view)'));
      assert.equal(result.labels.length, 2);
      const [a, b] = result.labels.map(l => l.box);
      assert(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, 'the actual 40px click areas must not overlap');
      const g = plain(f.run('scGeometry(plan.rooms[0], plan.sections[0])'));
      const actualAnchors = [
        [(g.offsetFrom[0] + g.offsetTo[0]) / 2, (g.offsetFrom[1] + g.offsetTo[1]) / 2],
        [g.mid[0] + g.view[0] * g.depth / 2, g.mid[1] + g.view[1] * g.depth / 2]
      ];
      result.labels.forEach((l, i) => {
        const box = l.box;
        assert(box.x0 >= 7.99 && box.x1 <= width - 7.99 && box.y0 >= 7.99 && box.y1 <= height - 7.99);
        assert(box.x1 - box.x0 >= 40 - 1e-7 && box.y1 - box.y0 >= 40 - 1e-7);
        const expected = [actualAnchors[i][0] * f.context.view.s + 32, actualAnchors[i][1] * f.context.view.s + 36];
        expected.forEach((n, j) => assert(Math.abs(l.anchor[j] - n) < 1e-7, 'leader belongs to its original depth/offset measurement'));
        const outside = l.anchor[0] < box.x0 - 1e-7 || l.anchor[0] > box.x1 + 1e-7 || l.anchor[1] < box.y0 - 1e-7 || l.anchor[1] > box.y1 + 1e-7;
        if (outside) {
          const match = new RegExp('data-sc-leader="' + l.key + '" d="M([^ ]+) ([^L]+)L([^ ]+) ([^\"]+)"').exec(result.svg);
          assert(match, 'a moved number needs an explicit leader to its own measurement');
          assert(Math.abs(+match[1] - l.anchor[0]) < 1e-7 && Math.abs(+match[2] - l.anchor[1]) < 1e-7);
          assert(+match[3] >= box.x0 - 1e-7 && +match[3] <= box.x1 + 1e-7 && +match[4] >= box.y0 - 1e-7 && +match[4] <= box.y1 + 1e-7);
        }
        const button = new RegExp('data-qc="' + l.key + '"[^>]*style="([^"]+)"').exec(result.html);
        assert(button, 'each computed click box is rendered');
        const renderedWidth = /(?:^|;)width:([\d.]+)px/.exec(button[1]);
        assert(renderedWidth && Math.abs(+renderedWidth[1] - (box.x1 - box.x0)) < 1e-7);
        assert(button[1].includes('height:40px'));
      });
      assert.equal(f.run('JSON.stringify(plan)'), before, 'label layout must not alter the model or history');
    }
  });
}

for (const axis of ['h', 'v']) test(`L-shaped ${axis} offset label keeps the entered wall reference after passing a notch`, () => {
  const f = fixture(['scSelected', 'scDraw']);
  const trans = p => axis === 'h' ? p.slice() : [p[1], p[0]];
  const r = room({ pts: [[0, 0], [5000, 0], [5000, 1000], [2000, 1000], [2000, 5000], [0, 5000]].map(trans) });
  f.context.plan = { rooms: [r] }; f.context.axis = axis; f.context.at = trans([1000, 2500]);
  const c = plain(f.run('scCreate(plan.rooms[0], at, axis, -1)'));
  f.context.current = c;
  const moved = plain(f.run('scMove(plan.rooms[0], current, 500)'));
  f.context.plan.sections = [section(moved)]; f.context.psel = { k: 'section', rid: 11, sid: 1 };
  f.context.view = { s: .05, ox: 40, oy: 80 };
  const result = plain(f.run('scDraw(view)')), offset = result.labels.find(l => l.key === 'scoffset:1');
  const expected = trans([1000, 2750]).map((n, i) => n * .05 + (i ? 80 : 40));
  assert.deepEqual(offset.anchor, expected, 'the label leader remains midway between the saved wall and saved cut anchor');
  assert.match(result.html, /離牆 4,500/);
  const wrongMidpoint = trans([1750, 2750]).map((n, i) => n * .05 + (i ? 80 : 40));
  assert.notDeepEqual(offset.anchor, wrongMidpoint, 'changing cut width must not drag the offset number toward the cut midpoint');
});

// Isolate the shipped room-information rendering layer. The wall/door rendering
// precedes this block in prender; dimension layout has its own rendered tests.
// The fixture supplies only layout and geometry boundaries, not label decisions.
function roomInformationLayer(selection) {
  const source = shipped('prender'), from = source.indexOf('  /* 尺寸、房名：'), to = source.indexOf('  /* 牆的尺寸壓到房名坪數', from);
  assert(from > source.indexOf('  /* 門窗：') && to > from);
  const rooms = [room(), room({ id: 12, name: '廚房', pts: [[4500, 0], [8500, 0], [8500, 3000], [4500, 3000]] })];
  const bb = points => [Math.min(...points.map(p => p[0])), Math.min(...points.map(p => p[1])), Math.max(...points.map(p => p[0])), Math.max(...points.map(p => p[1]))];
  const bounds = rs => { const b = bb(rs.flatMap(r => r.pts)); return { x0: b[0], y0: b[1], x1: b[2], y1: b[3] }; };
  const rv = rooms.map(r => ({ r, A: 12000000, O: { G: [], S: r.pts, E: r.pts } }));
  const c = vm.createContext({
    plan: { rooms }, RV: rv, RS: rv, sr: rooms[0], psel: { k: selection, rid: 11, sid: 1 },
    s: .1, pview: { s: .1, ox: 0, oy: 0 }, o: '', sv: '<walls-and-openings/>',
    ST: { inside: new Map(), ping: () => 3.63 },
    X: x => x * .1, Y: y => y * .1, f1: x => Math.round(x * 10) / 10,
    playout: () => ({ inV: false, inH: false }), pchips: () => [], pbox: bounds,
    pisW: r => r.kind === 'wall', pMeasurePending: () => false,
    pArea: () => '3.63 坪 · 12 m²', ptw: text => String(text).length * 7,
    plabel: r => { const b = bb(r.pts); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; },
    pbb: bb, pconvex: () => true, pperimT: () => '周長 14.00 m（扣門 14.00 m）',
    esc: value => String(value), fmt: value => String(value)
  });
  vm.runInContext(source.slice(from, to), c);
  return { html: c.o, drawing: c.sv, model: JSON.stringify(c.plan) };
}

test('section selection hides only its own central room information and selecting the room restores it', () => {
  const roomView = roomInformationLayer('room'), sectionView = roomInformationLayer('section'), restored = roomInformationLayer('room');
  assert.match(roomView.html, /客廳/);
  assert.match(roomView.html, /周長 14\.00 m/);
  assert.match(roomView.html, /外 4000 × 3000/);
  assert.doesNotMatch(sectionView.html, /客廳|周長|外 4000/);
  assert.match(sectionView.html, /廚房/);
  assert.match(sectionView.html, /3\.63 坪 · 12 m²/);
  const kitchen = value => value.match(/<div class="pl-lab[^>]*><b>廚房<\/b>[^]*?<\/div>/)[0];
  assert.equal(kitchen(sectionView.html), kitchen(roomView.html), 'other rooms keep their original labels');
  assert.equal(restored.html, roomView.html, 'returning to the room restores all central information');
  assert.equal(sectionView.drawing, roomView.drawing, 'the label layer does not remove previously drawn walls or openings');
  assert.equal(sectionView.model, roomView.model, 'hiding central information is visual only');
  assert.doesNotMatch(shipped('pexpDraw'), /psel\.k\s*===\s*['"]section['"]/, 'shared image output does not inherit the selected-section hiding rule');
});
