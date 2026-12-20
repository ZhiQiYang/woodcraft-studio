// 119S 測試：(1) 貼牆放料遇到貼著後牆的 RC 樑（2026-12-19 使用者 5eb9056 實測：預覽變成 4300 長、放到牆外、插進左右牆）
//            (2) 拉伸遇到旁邊的料要吸住、頂到為止（原本穿過去吸在後面的柱子上）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/S/t119S.mjs
// 整支模組跑在 rv119/S/hS.mjs（假 DOM＋本機 three）；射線用真的 three 對現場的點選方塊算，wlCalc／stMove 是真的程式（含所有包裝）。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/S/hS.mjs');
const { M, newItem, save, toasts } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const scs = []; const sc = (name, f) => scs.push([name, f]);
const near = (a, b, t = 0.6) => Math.abs(a - b) <= t;
// 使用者的房間：淨 4000×3000×2600，牆厚 150；「加入 RC 樑」沿後牆（siteFit back）→ [4000, 500, 300]、y=2350、貼著後牆內面 z=-1500
const BEAM = () => ({ id: 'beam', name: 'RC 樑', size: [4000, 500, 300], pos: [0, 2350, -1350], fit: 'back' });
const COL = () => ({ id: 'col', name: 'RC 柱', size: [400, 2600, 400], pos: [-1800, 1300, -1300], fit: 'bl' });
const setupWl = (extra = [BEAM()], o = {}) => { const it = newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), ...extra], ...o }); save(); M.renderAll(false); ev("wl = { h: null, flip: false, typed: '', c: null, rawId: 'r' }; wlLastH = null; wAlt = false"); return it; };
const ray = (o, t) => `(() => { const o = new THREE.Vector3(${o}), t = new THREE.Vector3(${t}); return new THREE.Ray(o, t.clone().sub(o).normalize()); })()`;
const calc = (o, t) => ev(`(() => { const c = wlCalc({ ray: ${ray(o, t)} }); return c && (c.bad ? { bad: c.bad } : { ...c, raw: undefined, boxes: wlBoxes(c) }); })()`);
const pick = (o, t) => ev(`(() => { raycaster.ray.copy(${ray(o, t)}); const h = wlPick(); return h && { id: h.object.userData.site, z: h.point.z, y: h.point.y, n: [h.face.normal.x, h.face.normal.y, h.face.normal.z] }; })()`);
const CAMS = [['0,1800,4000', '前面、牆外往裡看'], ['0,1800,0', '房間中間'], ['0,3500,2000', '高處往下看'], ['-1500,1200,1000', '左前方、低處'], ['1500,2000,-500', '右邊靠近後牆']];
const inBox = (b, w) => [0, 1, 2].every(k => b.max[k] > w.min[k] + 0.5 && b.min[k] < w.max[k] - 0.5);
const bxOf = (x) => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) });

sc('1) 靜態：樑的判斷只在貼牆放料用；wall 定義不變；說法', () => {
  ok(html.includes("function wBeamSite(x) { const n = x?.name || ''; return !!x?.beam || (/樑|梁/.test(n) && !/牆|柱/.test(n)); }"), '樑＝有 beam 記號，或名稱有樑／梁（名稱有牆、柱的不算）');
  ok(html.includes("({ id: x.id, beam: wBeamSite(x), wall: x.size[1] > Math.min(x.size[0], x.size[2]), min:"), 'wNow 多帶 beam，wall 定義沒改（拖曳、放料、複製、wEncl/wInner/wStop/wPush 照舊）');
  ok(/function wlPick\(\) \{\r?\n  const A = wNow\(\), B = A\.filter\(b => !b\.beam\),/.test(html), '貼牆放料挑牆時不看樑（也不用樑判斷室內外）');
  ok(html.includes("tryY(b.min[1] - V, bm ? '和樑底同高' : '頂面貼天花')"), '吸附高度：樑寫「和樑底同高」，不寫成天花');
  const B = ev("wNow()"); const b = B.find(x => x.id === 'beam'); ok(!b, '（還沒建場景時 wNow 是空的或沒有樑）');
  setupWl(); const B2 = ev('wNow()'), bm = B2.find(x => x.id === 'beam'), bw = B2.find(x => x.id === '房間・後牆');
  ok(bm && bm.beam === true && bm.wall === true && bw && bw.beam === false && bw.wall === true, '樑：beam=true、wall 照舊 true（只有貼牆放料改看 beam）', { bm, bw });
  ok(ev("wBeamSite({ name: '' })") === false && ev("wBeamSite({ name: '房間・後牆' })") === false && ev("wBeamSite({ name: '大梁' })") === true, '沒名字的懸空方塊（例如門楣）不當樑；「梁」也算');
});

sc('2) 游標指在後牆有樑的那一段：貼後牆室內面、撐到左右牆、放在樑底下', () => {
  setupWl();
  for (const [cam, nm] of CAMS) for (const tx of cam === '1500,2000,-500' ? [0, 1200] : [-1500, 0, 1200]) for (const tgt of [`${tx},2300,-1200`, `${tx},2200,-1350`]) {
    const c = calc(cam, tgt); if (!c || c.bad) { ok(false, `${nm} → ${tgt}：要有預覽`, c); continue; }
    ok(c.na === 2 && c.ns === 1 && c.p0 === -1500, `${nm} → ${tgt}：貼在後牆的室內面（z=-1500，不是樑面 -1200、不是牆外 -1650）`, c);
    ok(c.lo === -2000 && c.len === 4000, `${nm} → ${tgt}：左右撐到兩邊的牆（-2000～2000，長 4000，不是 4300）`, { lo: c.lo, len: c.len });
    ok(c.yb === 2067 && c.snapN === '頂到樑底', `${nm} → ${tgt}：頂面貼樑底（2100-33=2067），提示「頂到樑底」`, { yb: c.yb, snapN: c.snapN });
    const site = ev('getCurrentItem().site').map(bxOf), hit = c.boxes.some(b => site.some(w => inBox({ min: b.pos.map((v, k) => v - b.size[k] / 2), max: b.pos.map((v, k) => v + b.size[k] / 2) }, w)));
    ok(!hit, `${nm} → ${tgt}：預覽的料不穿進樑、牆`, c.boxes);
  }
  // 斜著看：射線穿過樑後先碰到左牆（樑的端頭頂著左牆）→ 用左牆，放在樑底下、前後撐到前後牆
  const cl = calc('1500,2000,-500', '-1500,2300,-1200'); ok(cl && cl.na === 0 && cl.p0 === -2000 && cl.yb === 2067 && cl.snapN === '頂到樑底' && cl.len === 3000, '斜看樑的左端：後面那道牆是左牆 → 貼左牆、樑底下', cl && { na: cl.na, p0: cl.p0, yb: cl.yb, len: cl.len });
  const h = pick('0,1800,4000', '0,2300,-1200'); ok(h && h.id === '房間・後牆' && near(h.z, -1500) && h.n[2] === 1, 'wlPick：射線穿過樑，拿到後面那道牆（後牆的室內面）', h);
});

sc('2b) 使用者回報的那一條射線：從左外側高處看過左牆頂、指到樑的左端（改之前：後牆外側 -1650、長 4300、插進左右牆）', () => {
  setupWl(); for (const [o, t] of [['-3000,5000,2500', '-2100,2550,-1300'], ['-3000,5000,2500', '-2100,2550,-1200'], ['-6000,9000,9000', '-2100,2550,-1300']]) {
    const c = calc(o, t); ok(!c || c.bad || (c.p0 !== -1650 && c.len <= 4000), `${o} → ${t}：不會再放到後牆外側、不會 4300`, c && { p0: c.p0, len: c.len }); }
  setupWl([]); const c0 = calc('-3000,5000,2500', '-2100,2550,-1300'); ok(c0 === null, '（對照）同一條射線、沒有樑：本來就沒有預覽（游標在左牆頂上）', c0);
});
sc('3) 放上去：超過原料長自動分段，位置正確、不碰樑；高度鎖定在樑底下', () => {
  const it = setupWl(); const c0 = ev(`wlCalc({ ray: ${ray('0,1800,0', '300,2300,-1200')} })`);
  ok(c0 && !c0.bad && JSON.stringify(c0.pieces) === '[2424,1576]', '4000 > 原料 2424 → 分成 2424＋1576', c0?.pieces);
  ev(`wlCommit(wlCalc({ ray: ${ray('0,1800,0', '300,2300,-1200')} }))`); const ps = ev('getCurrentItem().assemblyItems');
  ok(ps.length === 2, '放了 2 支', ps.length);
  const ex = ps.map(p => ev(`objExtent(getCurrentItem(), { kind: 'wood', id: '${p.instanceId}' })`));
  ok(ex.every(b => near(b.min[2], -1500) && near(b.max[2], -1473) && near(b.max[1], 2100) && near(b.min[1], 2067)), '貼在後牆室內面 z -1500～-1473、頂面 2100（樑底）', ex.map(b => [b.min, b.max]));
  ok(near(Math.min(...ex.map(b => b.min[0])), -2000) && near(Math.max(...ex.map(b => b.max[0])), 2000), '兩端停在左右牆面（不插進牆）', ex.map(b => [b.min[0], b.max[0]]));
  const site = it.site.map(bxOf); ok(!ex.some(b => site.some(w => inBox(b, w))), '和樑、牆都沒有重疊');
  ok(ev('wl.h') === 2067 && ev('wlLastH') === 2067, '高度鎖定在 2067，接著點相鄰的牆沿用');
  ok(toasts.some(t => /已放 2 支貼牆角材（底面離地 2067mm）/.test(t)), '提示', toasts.slice(-2));
});

sc('4) 已鎖定高度／打的數字會撞到樑：說放不下的理由，不穿進樑', () => {
  setupWl(); ev('wl.h = 2300'); let c = calc('0,1800,0', '0,2300,-1200');
  ok(c && c.bad && /放不下：離地 2300 會撞到樑（樑底離地 2100 mm），高度要在 2067 以下/.test(c.bad), '鎖定 2300：放不下＋理由＋可以放的最高高度', c);
  ev('wl.h = 2067'); c = calc('0,1800,0', '0,2300,-1200'); ok(c && !c.bad && c.yb === 2067 && c.snapN === '頂到樑底', '鎖定 2067：剛好頂到樑底，可以放', c);
  ev('wl.h = 1500'); c = calc('0,1800,0', '0,2300,-1200'); ok(c && !c.bad && c.yb === 1500 && c.snapN === '' && c.p0 === -1500 && c.len === 4000, '鎖定 1500：樑下面很空，照鎖定高度放在後牆', c);
  ev("wl.h = 2400; wl.typed = '2400'"); c = calc('0,1800,0', '0,2300,-1200'); ok(c && c.bad && /離地 2400 會撞到樑/.test(c.bad), '打 2400（還沒 Enter）也一樣說放不下', c);
  ev("wl.typed = ''; wl.h = null");
  // 點下去：顯示理由、不放
  ev('globalThis.__w = wl'); toasts.length = 0; ev('wl.h = 2300'); const n0 = ev('getCurrentItem().assemblyItems.length');
  ev(`(() => { const c = wlCalc({ ray: ${ray('0,1800,0', '0,2300,-1200')} }); if (!c) showToast('請點在牆面上', 'warning'); else if (c.bad) showToast(c.bad, 'warning'); else wlCommit(c); })()`);
  ok(ev('getCurrentItem().assemblyItems.length') === n0 && toasts.some(t => /撞到樑/.test(t)), '點下去：不放，提示撞到樑', toasts);
  ev('wl.h = null');
});

sc('5) 游標在樑下面的牆：靠近樑底吸過去；遠的照游標；其他牆段原本行為', () => {
  setupWl();
  let c = calc('0,1800,0', '0,2080,-1500'); ok(c && c.yb === 2067 && c.snapN === '頂到樑底' && c.p0 === -1500 && c.len === 4000, '樑底下面一點（2080）→ 吸到樑底 2067', c && { yb: c.yb, snapN: c.snapN });
  c = calc('0,1800,0', '0,1500,-1500'); ok(c && c.yb === 1480 && c.snapN === '' && c.len === 4000, '後牆 1500 高：照游標（1480）、長 4000', c && { yb: c.yb, len: c.len });
  c = calc('0,1800,0', '-2000,1500,0'); ok(c && c.na === 0 && c.p0 === -2000 && c.ns === 1 && c.len === 3000 && c.lo === -1500, '左牆 1500 高：貼左牆、長 3000（前後牆之間）', c && { na: c.na, p0: c.p0, len: c.len, lo: c.lo });
  c = calc('0,1800,0', '-2000,2300,0'); ok(c && c.len === 2700 && c.lo === -1200 && c.yb === 2280, '左牆 2300 高：樑在旁邊 → 停在樑側面（避開樑），長 2700', c && { len: c.len, lo: c.lo, yb: c.yb });
  c = calc('0,1800,0', '2000,1500,500'); ok(c && c.na === 0 && c.p0 === 2000 && c.ns === -1 && c.len === 3000, '右牆照舊', c && { p0: c.p0, len: c.len });
  // 沒有樑的房間：和改之前一樣
  setupWl([]); c = calc('0,1800,0', '0,2300,-1500'); ok(c && c.yb === 2280 && c.snapN === '' && c.len === 4000 && c.p0 === -1500, '沒有樑：後牆 2300 高照游標放（2280）', c && { yb: c.yb, snapN: c.snapN });
  c = calc('0,1800,0', '0,2560,-1500'); ok(c && c.yb === 2567 && c.snapN === '頂面貼天花', '沒有樑：靠近天花照舊吸「頂面貼天花」', c && { yb: c.yb, snapN: c.snapN });
});

sc('6) 柱子：貼牆放料遇柱停下（回歸）；柱和樑一起', () => {
  setupWl([BEAM(), COL()]);
  let c = calc('0,1800,0', '0,1500,-1500'); ok(c && c.lo === -1600 && c.len === 3600 && c.p0 === -1500, '後牆 1500 高：左邊停在柱子（-1600），長 3600', c && { lo: c.lo, len: c.len });
  ok(c && JSON.stringify(c.pieces) === '[2424,1176]', '3600 → 2424＋1176', c?.pieces);
  c = calc('0,1800,0', '0,2300,-1200'); ok(c && c.lo === -1600 && c.len === 3600 && c.yb === 2067 && c.snapN === '頂到樑底', '樑那一段：樑底下、左邊停在柱子', c && { lo: c.lo, len: c.len, yb: c.yb });
  c = calc('0,1800,0', '-1600,1500,-1300'); ok(c && c.na === 0 && c.p0 === -1600 && c.ns === 1, '點柱子側面：照舊可以貼柱子放', c && { na: c.na, p0: c.p0 });
});

sc('7) 直立（V）：樑那一段從地板頂到樑底；其他地方頂到樓板', () => {
  setupWl(); ev('wl.vert = true');
  let c = calc('0,1800,0', '300,2300,-1200'); ok(c && c.vert && c.len === 2100 && c.yb === 0 && c.top === 2100 && c.upN === '樑' && c.dnN === '地板' && c.p0 === -1500, '游標點在樑上：貼後牆、地板頂到樑底 2100', c && { len: c.len, upN: c.upN, p0: c.p0 });
  c = calc('0,1800,0', '300,1500,-1500'); ok(c && c.vert && c.len === 2100 && c.upN === '樑', '樑下面的後牆：一樣頂到樑底（回歸）', c && { len: c.len, upN: c.upN });
  c = calc('0,1800,0', '-2000,1500,0'); ok(c && c.vert && c.len === 2600 && c.upN === '樓板', '左牆中間：頂到樓板 2600', c && { len: c.len, upN: c.upN });
  ev('wl.vert = false');
});

sc('8) 樑不能當牆：Alt、Tab、只有樑沒有牆、和牆垂直的樑', () => {
  setupWl(); ev('wAlt = true'); const h = pick('0,1800,0', '0,2300,-1200'); ok(h && h.id === 'beam' && near(h.z, -1200) && h.n[2] === 1 && ev('wl.beamHit') === true, '按住 Alt：直接貼游標指的樑側面（包樑）', h);
  const ca = ev(`(() => { wl.c = wlCalc({ ray: ${ray('0,1800,0', '0,2300,-1200')} }); wl.ev = { clientX: 300, clientY: 300 }; wlShow(wl.ev); return { c: wl.c && { p0: wl.c.p0, ns: wl.c.ns, na: wl.c.na, yb: wl.c.yb, len: wl.c.len, lo: wl.c.lo }, tip: wlTip.innerHTML }; })()`);
  ok(ca.c && ca.c.na === 2 && ca.c.ns === 1 && ca.c.p0 === -1200 && ca.c.yb >= 2100 && ca.c.yb <= 2567 && ca.c.len === 4000 && ca.c.lo === -2000, 'Alt＋樑：貼在樑面 z=-1200、高度在樑的範圍內、左右撐到牆 4000', ca.c);
  ok(/貼在樑的側面（按住 Alt）/.test(ca.tip), 'Alt＋樑：提示貼在樑的側面', ca.tip);
  ev('wAlt = false'); const cn = ev(`(() => { wl.c = wlCalc({ ray: ${ray('0,1800,0', '0,2300,-1200')} }); wlShow(wl.ev); return { p0: wl.c.p0, tip: wlTip.innerHTML, hit: wl.beamHit, near: wl.beamNear }; })()`);
  ok(cn.p0 === -1500 && !cn.hit && cn.near && /游標在樑上：料放在後面的牆。要貼樑的側面（包樑）請按住 Alt/.test(cn.tip), '沒按 Alt：放在後牆，提示可以按 Alt 貼樑', cn);
  const c3 = ev(`(() => { wl.c = wlCalc({ ray: ${ray('0,1800,0', '0,1500,-1500')} }); wlShow(wl.ev); return wlTip.innerHTML; })()`); ok(!/樑的側面|按住 Alt/.test(c3), '游標不在樑上：不多寫', c3); ev('wl.c = null; wl.ev = null');
  ev('wl.nth = 1'); const h2 = pick('0,1800,0', '0,2300,-1200'); ok(h2 && h2.id !== 'beam', 'Tab 換後面一面：清單裡沒有樑', h2); ev('wl.nth = 0');
  newItem({ site: [BEAM()] }); save(); M.renderAll(false); toasts.length = 0; ev('wl = null'); ev('wlStart()');
  ok(!ev('wl') && toasts.some(t => /這個工項還沒有牆/.test(t)), '只有樑：照舊提示先加牆', toasts); ev('wlEnd(); globalThis.__x = 0');
  // 和後牆垂直的樑（midz 那種）：從後牆一直到前牆
  const mz = { id: 'mz', name: 'RC 樑', size: [300, 500, 3000], pos: [0, 2350, 0] };
  setupWl([mz]); let c = calc('-500,1800,800', '-1000,2300,-1500');
  ok(c && c.p0 === -1500 && c.lo === -2000 && c.len === 1850 && c.yb === 2280, '後牆、樑的左邊 2300 高：停在樑側面（避開樑），長 1850', c && { lo: c.lo, len: c.len, yb: c.yb });
  c = calc('0,1800,800', '0,2300,-1200'); ok(c && c.p0 === -1500 && c.yb === 2067 && c.snapN === '頂到樑底', '游標正對樑：樑底下', c && { p0: c.p0, yb: c.yb, snapN: c.snapN });
});

sc('9) 提示：電腦、手機底部列都寫「頂到樑底」', () => {
  setupWl(); const c = ev(`(() => { wl.c = wlCalc({ ray: ${ray('0,1800,0', '0,2300,-1200')} }); wl.ev = { clientX: 300, clientY: 300 }; wlShow(wl.ev); return wlTip.innerHTML; })()`);
  ok(/底面離地 <b>2067 mm<\/b>（頂到樑底）/.test(c) && /長 <b>4000 mm<\/b>/.test(c), '游標旁提示：底面離地 2067（頂到樑底）、長 4000', c);
  ev('globalThis.__bt = byTouch; byTouch = () => true'); const v = ev('tbView()'); ev('byTouch = globalThis.__bt');
  ok(v && /長 4000 mm（2424 \+ 1576 對接）/.test(v.msg) && / · 頂到樑底/.test(v.msg) && v.vals.yb === 2067, '底部列：長 4000、頂到樑底、離地 2067', v);
  ev('wl.c = null; wl.ev = null');
});

// ── 問題 2：拉伸 ──
let n = 0; const rail = (x0, x1, y, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, name: '橫料', w: 27, h: 33, length: x1 - x0, pos: [(x0 + x1) / 2, y, z], rot: [0, 0, 0], color: '#e09f3e' });
const stud = (x, y0, len, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, name: '直立料', w: 27, h: 33, length: len, pos: [x, y0 + len / 2, z], rot: [0, 0, Math.PI / 2], color: '#e09f3e' });
// 房間同上；橫料 x -1000～0、y 1000；中間一支直立料 x 500～533（離橫料端 500）；後面一根柱子 x 1200～1600
const colAt = (x0, x1) => ({ id: 'col2', name: 'RC 柱', size: [x1 - x0, 2600, 400], pos: [(x0 + x1) / 2, 1300, 0] });
function setupSt({ parts, site = [colAt(1200, 1600)], layers = [], steps = [{ id: 's1', title: 'a' }] }) {
  const it = newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), ...site], assemblySteps: steps, assemblyItems: parts, extraLayers: layers }); save(); M.renderAll(false);
  ev("globalThis.__cr0 ||= cpRay; cpRay = (e) => { if (e.ray) raycaster.ray.copy(e.ray); return { left: 0, top: 0, width: 800, height: 600 }; }; byTouch = globalThis.__bt || byTouch");
  return it;
}
// 點料的一端開始拉：e.pick 直接給，選好方向（a, sgn），之後用射線把游標放在「沿軸 T mm」的地方
function grab(id, pt, a, sgn) {
  ev('stStart()'); ev(`stPick({ clientX: 100, clientY: 100, pick: { root: { userData: { kind: 'wood', id: '${id}' } }, hit: { point: new THREE.Vector3(${pt}) } } })`);
  const okc = ev(`(() => { const c = st && st.cands && st.cands.find(c => c.a === ${a} && c.sgn === ${sgn}); if (!c) return false; stUse(c); st.fix = true; return true; })()`); return okc;
}
const drag = (T, alt = false) => ev(`(() => { const p = st.p0, A = [0, 0, 0]; A[st.a] = st.sgn * ${T}; const o = new THREE.Vector3(p.x + A[0], p.y + A[1], p.z + A[2]), up = st.a === 1 ? new THREE.Vector3(0, 0, 3000) : new THREE.Vector3(0, 3000, 0); o.add(up); const r = new THREE.Ray(o, up.clone().negate().normalize()); st.fix = true; stMove({ ray: r, clientX: 300, clientY: 300, altKey: ${alt} }); return { delta: st.delta, snapTo: st.snapTo, snapD: st.snapD, note: st.note, woodCut: !!st.woodCut }; })()`);
const tipTxt = () => ev('stTip.innerHTML');
const endSt = () => ev('stEnd()');

sc('10) 拉伸：中間有直立料 → 頂到為止，不穿過去、不吸到後面的柱子', () => {
  const R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] });
  ok(grab(R.instanceId, '-5, 1000, 0', 0, 1), '點橫料右端，往右拉');
  const w = ev('stWoodOf()'); ok(w && w.d === 500 && w.name === '直立料', '算出前面的料：還能拉 500', w);
  let r = drag(300); ok(r.delta === 300 && !r.snapTo, '拉 300：照游標', r);
  r = drag(480); ok(r.delta === 500 && r.snapTo === '旁邊的料' && r.snapD === 500, '拉 480（25mm 內）：吸到 500、頂到旁邊的料', r);
  r = drag(900); ok(r.delta === 500 && r.snapTo === '旁邊的料', '拉過頭 900：停在 500（不穿過去）', r);
  r = drag(1700); ok(r.delta === 500 && r.snapTo === '旁邊的料', '拉到柱子那邊 1700：還是停在 500，不會吸到柱子', r);
  ok(/頂到旁邊的料<\/b>（按住 Alt 不吸）/.test(tipTxt()), '游標旁提示：頂到旁邊的料（按住 Alt 不吸）', tipTxt());
  ev('globalThis.__bt = byTouch; byTouch = () => true'); const v = ev('tbView()'); ev('byTouch = globalThis.__bt');
  ok(v && /^拉長 500 mm：1 件變長、0 件平移，頂到旁邊的料$/.test(v.msg), '底部列：拉長 500 mm…，頂到旁邊的料', v && v.msg);
  toasts.length = 0; drag(900); ev('stCommit()'); const it = ev('getCurrentItem()'), rr = it.assemblyItems.find(p => p.instanceId === R.instanceId), ss = it.assemblyItems.find(p => p.instanceId === S.instanceId);
  ok(rr.length === 1500 && near(rr.pos[0] + rr.length / 2, 500) && near(ss.pos[0], 516.5), '完成：橫料 1500 長、右端 500，剛好碰到直立料（沒有重疊）', { L: rr.length, end: rr.pos[0] + rr.length / 2 });
  ok(toasts.some(t => /^已拉長 500mm：1 件變長、0 件平移（前面有料擋住，停在頂到的位置）/.test(t)), '拉過頭再點：提示停在頂到的位置', toasts);
});

sc('11) Alt 不吸也不擋；縮短不擋；已經重疊、一起動、後面步驟的料不算', () => {
  let R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  let r = drag(900, true); ok(r.delta === 900 && !r.snapTo, '按住 Alt 拉 900：照游標，穿過去', r);
  r = drag(485, true); ok(r.delta === 485 && !r.snapTo, '按住 Alt 靠近：不吸', r);
  r = drag(-300); ok(r.delta === -300 && !r.snapTo, '往內縮短：不擋', r); endSt();
  // 已經重疊：橫料穿過一支直立料（x -300），只看前面那支
  R = rail(-1000, 0, 1000); const O = stud(-300, 0, 2400); S = stud(516.5, 0, 2400); setupSt({ parts: [R, O, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(900); ok(r.delta === 500, '已經重疊的那支不卡；前面那支照樣擋', r); endSt();
  R = rail(-1000, 0, 1000); const O2 = stud(-300, 0, 2400); setupSt({ parts: [R, O2] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(900); ok(r.delta === 900 && !r.snapTo, '只有重疊的那支：不擋', r); endSt();
  // 一起動的料：橫料右端接著一支直立料（接著＝一起平移），前面再一支
  R = rail(-1000, 0, 1000); const J = stud(16.5, 0, 2400), S2 = stud(816.5, 0, 2400); setupSt({ parts: [R, J, S2] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  const mv = ev("st.plan.rows.filter(r => r.act === 'move').map(r => r.d.instanceId)"); ok(mv.includes(J.instanceId), '接著的直立料會一起平移', mv);
  r = drag(1200); ok(r.delta === 767 && r.snapTo === '旁邊的料', '一起平移的那支不算障礙；它的前面碰到下一支：停在 767（800-33）', r); endSt();
  // 後面步驟（畫面上看不到）的料不擋
  R = rail(-1000, 0, 1000); const L8 = stud(516.5, 0, 2400, 0, 's2'); setupSt({ parts: [R, L8], steps: [{ id: 's1', title: 'a' }, { id: 's2', title: 'b' }] }); ev("appState.activeSubStepId = getCurrentItem().assemblySteps[0].id"); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(900); ok(r.delta === 900, '後面步驟的料：不擋', r); endSt();
  // 側向沒有重疊（直立料在橫料後面 z=100）：不擋
  R = rail(-1000, 0, 1000); const B9 = stud(516.5, 0, 2400, 100); setupSt({ parts: [R, B9] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(900); ok(r.delta === 900, '側向錯開的料：不擋', r); endSt();
});

sc('12) 板材也算障礙；打數字、底部列輸入超過 → 夾在頂到的位置並說明', () => {
  let R = rail(-1000, 0, 1000); const Lb = { id: 'L1', stepId: 's1', name: '夾板', w: 12, h: 1200, d: 600, pos: [306, 600, 0], rot: [0, 0, 0], color: '#cccccc' };
  setupSt({ parts: [R], layers: [Lb] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  let r = drag(900); ok(r.delta === 300 && r.snapTo === '旁邊的料', '立著的夾板（x 300～312）擋住：停在 300', r); endSt();
  R = rail(-1000, 0, 1000); const S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1); drag(100);
  ev("st.typed = '700'; stTipShow()"); ok(/會撞到旁邊的料：按 Enter 會停在頂到的位置（\+500 mm）/.test(tipTxt()), '打 700：提示會撞到、Enter 停在 +500', tipTxt());
  ev("st.typed = '=1800'; stTipShow()"); ok(/會撞到旁邊的料/.test(tipTxt()), '打 =1800（變成 1800 長，要 +800）：一樣提示', tipTxt());
  ev("st.typed = '300'; stTipShow()"); ok(!/會撞到旁邊的料/.test(tipTxt()), '打 300：不提示', tipTxt());
  // Enter：真正的 keydown 監聽器
  ev("st.typed = '700'"); toasts.length = 0;
  const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (st.a < 0)"));
  ok(L.length === 1, '找到拉伸的 Enter 監聽器', L.length);
  L[0].fn({ key: 'Enter', target: { tagName: 'CANVAS' }, preventDefault() {}, stopPropagation() {}, ctrlKey: false, metaKey: false, altKey: false });
  const rr = ev('getCurrentItem()').assemblyItems.find(p => p.instanceId === R.instanceId);
  ok(rr.length === 1500 && toasts.some(t => /^已拉長 500mm.*（前面有料擋住，停在頂到的位置）/.test(t)), '按 Enter：夾在 500（長 1500），提示說明', { L: rr.length, t: toasts });
  R = rail(-1000, 0, 1000); const S3 = stud(516.5, 0, 2400); setupSt({ parts: [R, S3] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  ev('stSetDelta(800)'); ok(ev('st.delta') === 500 && ev('st.snapTo') === '旁邊的料', '底部列 +800：夾在 500');
  ev('globalThis.__bt = byTouch; byTouch = () => true'); let v = ev('tbView()');
  ok(v && /，頂到旁邊的料$/.test(v.msg) && v.vals.dl === 500, '底部列訊息：頂到旁邊的料、增減 500', v && v.msg);
  ev('stSetDelta(490)'); v = ev('tbView()'); ok(ev('st.delta') === 490 && !/頂到/.test(v.msg), '底部列 -10 → 490：不寫頂到', v.msg);
  ev('stSetDelta(-200)'); ok(ev('st.delta') === -200, '底部列縮短：不擋');
  ev('byTouch = globalThis.__bt'); endSt();
});

sc('13) 手機拖曳（stTouchMove）：取 10 的倍數也不會超過頂到的位置', () => {
  const R = rail(-1000, 0, 1000), S = stud(520, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1); // 直立料 x 503.5～536.5 → 能拉 503
  ok(ev('stWoodOf().d') === 503, '503.5 取整數 503（完成時長度四捨五入，不可以多出來）', ev('stWoodOf()'));
  const r = ev(`(() => { const p = st.p0, o = new THREE.Vector3(p.x + 560, p.y + 3000, p.z), rr = new THREE.Ray(o, new THREE.Vector3(0, -1, 0)); stTouchMove({ ray: rr, clientX: 300, clientY: 300 }, false); return { delta: st.delta, snapTo: st.snapTo }; })()`);
  ok(r.delta === 503 && r.snapTo === '旁邊的料', '手機拖過頭：停在 503（不是取整到 510）', r);
  endSt();
});

sc('14) 回歸：拉伸吸牆／柱／樑（沒有料擋的時候）', () => {
  let R = rail(-1000, 0, 1000); setupSt({ parts: [R] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  let r = drag(1185); ok(r.delta === 1200 && r.snapTo === '柱', '橫料往右拉 1185：吸到柱子 1200', r);
  r = drag(1150); ok(r.delta === 1150 && !r.snapTo, '差 50：不吸', r);
  r = drag(1190, true); ok(r.delta === 1190 && !r.snapTo, 'Alt：不吸', r); endSt();
  R = rail(-1000, 0, 1000, 1000); setupSt({ parts: [R] }); grab(R.instanceId, '-5, 1000, 1000', 0, 1);
  r = drag(1990); ok(r.delta === 2000 && r.snapTo === '牆', '另一支（z=1000）往右拉 1990：吸到右牆', r); endSt();
  const S = stud(0, 0, 1800, -1400); setupSt({ parts: [S], site: [BEAM()] }); ok(grab(S.instanceId, '0, 1795, -1400', 1, 1), '點直立料頂端往上拉');
  r = drag(290); ok(r.delta === 300 && r.snapTo === '樑', '往上拉 290：吸到樑底 2100（頂到樑）', r);
  ok(/頂到樑<\/b>/.test(tipTxt()), '提示頂到樑', tipTxt()); endSt();
  // 牆比料近：吸牆，不會被料蓋掉
  R = rail(-1000, 0, 1000); const S2 = stud(1416.5, 0, 2400); setupSt({ parts: [R, S2], site: [colAt(1200, 1300)] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(1190); ok(r.delta === 1200 && r.snapTo === '柱', '柱子在料前面：吸柱子', r);
  r = drag(1800); ok(r.delta === 1200 && r.snapTo === '柱', '拉過柱子（Alt 以外）：120F 起柱子也擋，停在柱子（原本穿過去停在後面那支料）', r);
  r = drag(1800, true); ok(r.delta === 1800 && !r.snapTo, '按住 Alt：照舊穿過去', r); endSt();
});

// ── 對抗審查後補 ──
sc('15) 樑的記號：＋ RC 樑、匯入的樑記 beam；改名、英文名稱照樣認得；名稱有「牆」的不當樑', () => {
  setupWl([]); ev("addSiteObject('beam')"); const nb = ev('getCurrentItem().site').find(x => x.name === 'RC 樑');
  ok(nb && nb.beam === 1, '＋ RC 樑：記 beam:1', nb);
  const vb = ev("validateWorkItem(JSON.parse(JSON.stringify(getCurrentItem())))"); ok(vb && vb.item && vb.item.site.find(x => x.name === 'RC 樑')?.beam === 1, '讀檔驗證保留 beam', vb && vb.item && vb.item.site.map(x => [x.name, x.beam]));
  const bx = ev(`(() => { const r = spToBoxes({ rooms: [], solids: [{ id: 's1', kind: 'beam', name: 'B1', center: [0, 0], size: [4000, 300], bottom: 2100, height: 500 }, { id: 's2', kind: 'column', name: 'C1', center: [1000, 1000], size: [400, 400], bottom: 0, height: 2600 }] }, {}); return r.boxes; })()`);
  ok(bx && bx.find(b => b.name === 'B1')?.beam === 1 && !bx.find(b => b.name === 'C1')?.beam, '匯入：kind beam 的（名稱 B1）記 beam，柱不記', bx);
  for (const nm of ['B1', 'Beam', 'RC beam']) {
    setupWl([{ ...BEAM(), name: nm, beam: 1 }]); const c = calc('0,1800,0', '0,2300,-1200');
    ok(c && c.p0 === -1500 && c.len === 4000 && c.yb === 2067 && c.snapN === '頂到樑底', `樑叫「${nm}」（有記號）：貼後牆室內面、樑底下`, c && { p0: c.p0, len: c.len, yb: c.yb });
    const u = calc('-3000,5000,2500', '-2100,2550,-1300'); ok(!u || u.bad || (u.p0 !== -1650 && u.len <= 4000), `樑叫「${nm}」：使用者那條射線不會再放到後牆外側、4300`, u && { p0: u.p0, len: u.len });
  }
  const P = { id: 'pw', name: '樑下隔間牆', size: [100, 2600, 1500], pos: [500, 1300, 750] };
  setupWl([P]); let c = calc('-1500,1500,800', '450,1200,800'); ok(c && c.na === 0 && c.p0 === 450 && c.len === 1500 && c.lo === 0, '「樑下隔間牆」：照樣是牆，貼它的側面（不會穿過去跑到右牆）', c && { p0: c.p0, len: c.len, lo: c.lo });
  ok(ev("wBeamSite({ name: '梁下牆' })") === false && ev("wBeamSite({ name: '樑柱' })") === false && ev("wBeamSite({ name: 'X', beam: 1 })") === true, '名稱有牆、柱不算樑；有記號就是樑');
});
sc('16) 直立：樑下已經放了頂料，再點樑那一段 → 從地板頂到那支料', () => {
  setupWl(); ev(`(() => { const c = wlCalc({ ray: ${ray('0,1800,0', '300,2300,-1200')} }); wlCommit(c); })()`); ev('editScene.updateMatrixWorld(true); wl.h = null; wl.vert = true');
  let c = calc('1500,1500,1000', '300,2300,-1200'); ok(c && c.vert && c.yb === 0 && c.len === 2067 && c.upN === '料' && c.p0 === -1500, '點樑那一段：0→2067（頂到樑下的料）', c && (c.bad ? c : { yb: c.yb, len: c.len, upN: c.upN, p0: c.p0 }));
  c = calc('1500,1500,1000', '300,1500,-1500'); ok(c && c.vert && c.len === 2067 && c.upN === '料', '點下面的牆：一樣 0→2067', c && { len: c.len, upN: c.upN });
  ev('wl.vert = false'); c = calc('1500,1500,1000', '300,2300,-1200'); ok(c && c.bad === '這個位置已經有料了', '（回歸）水平再點同一處：已經有料了', c);
});
sc('17) 拉伸：前面 10mm 有料、牆 → 往內縮短一點點不會被吸成拉長', () => {
  let R = rail(-1000, 0, 1000), S = stud(26.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  ok(ev('stWoodOf().d') === 10, '前面的料：還能拉 10');
  let r = drag(-10); ok(r.delta === -10 && !r.snapTo, '往內 -10：照游標縮短', r);
  r = drag(-14); ok(r.delta === -14 && !r.snapTo, '往內 -14：照游標', r);
  r = drag(0); ok(r.delta === 0 && !r.snapTo, '還沒動：不吸', r);
  r = drag(5); ok(r.delta === 10 && r.snapTo === '旁邊的料', '往外 5：吸到 10', r);
  drag(-10); toasts.length = 0; ev('stCommit()'); ok(ev('getCurrentItem()').assemblyItems.find(p => p.instanceId === R.instanceId).length === 990 && toasts.some(t => /^已縮短 10mm/.test(t)), '完成：縮短成 990', toasts); endSt();
  R = rail(-1000, 1990, 1000); setupSt({ parts: [R], site: [] }); grab(R.instanceId, '1985, 1000, 0', 0, 1);
  r = drag(-10); ok(r.delta === -10 && !r.snapTo, '右牆在前面 10mm：往內 -10 不會被吸到牆', r);
  r = drag(0); ok(r.delta === 0 && !r.snapTo, '右牆：還沒動不吸', r);
  r = drag(4); ok(r.delta === 10 && r.snapTo === '牆', '右牆：往外 4 照舊吸到牆', r); endSt();
});
sc('18) 拉伸：輸入超過頂到的位置被夾住時，續接、上限的說法用夾住後的長度算', () => {
  const R = { ...rail(-2000, 0, 1000), cutReqId: 'c1' }, S = stud(316.5, 0, 2400);
  newItem({ site: H.room({ w: 4000, d: 3000, h: 2600 }), assemblySteps: [{ id: 's1', title: 'a' }], assemblyItems: [R, S], cutRequests: [{ id: 'c1', rawId: 'r', targetLength: 2000, qty: 1, name: '' }] }); save(); M.renderAll(false);
  ev("globalThis.__cr0 ||= cpRay; cpRay = (e) => { if (e.ray) raycaster.ray.copy(e.ray); return { left: 0, top: 0, width: 800, height: 600 }; }");
  grab(R.instanceId, '-5, 1000, 0', 0, 1); ok(ev('stWoodOf().d') === 300, '前面 300 有料');
  ev('stSetDelta(900)'); const v = ev('({ delta: st.delta, spN: st.spN, note: st.note })'); ok(v.delta === 300 && v.spN === 0 && v.note === '', '底部列 +900：夾在 300（2300 < 原料 2424），不寫會自動續接', v);
  ev('stTipShow()'); ok(!/自動續接/.test(tipTxt()), '游標旁也不寫會自動續接', tipTxt());
  ev('globalThis.__bt = byTouch; byTouch = () => true'); const m = ev('tbView()'); ev('byTouch = globalThis.__bt'); ok(m && !/續接/.test(m.msg) && /頂到旁邊的料$/.test(m.msg), '底部列訊息：沒有續接、頂到旁邊的料', m && m.msg);
  endSt();
});
sc('19) 拉伸：按住 Alt 拖過頭、放開 Alt 再打數字按 Enter → 照樣擋', () => {
  const R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  let r = drag(900, true); ok(r.delta === 900, 'Alt 拖到 900：不擋', r);
  const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (st.a < 0)")).pop();
  const k = (key) => L.fn({ key, target: null, preventDefault() {}, stopPropagation() {}, ctrlKey: false, metaKey: false, altKey: false });
  '900'.split('').forEach(k); ok(/會撞到旁邊的料：按 Enter 會停在頂到的位置（\+500 mm）/.test(tipTxt()), '打 900：提示會撞到', tipTxt());
  toasts.length = 0; k('Enter'); const it = ev('getCurrentItem()'); ok(it.assemblyItems.find(p => p.instanceId === R.instanceId).length === 1500 && toasts.some(t => /前面有料擋住/.test(t)), 'Enter：夾在 500（1500 長）', toasts);
  endSt();
  // 只放開 Alt（keyup）、沒打字：游標旁的「會撞到」判斷看即時的 Alt
  const R2 = rail(-1000, 0, 1000), S2 = stud(516.5, 0, 2400); setupSt({ parts: [R2, S2] }); grab(R2.instanceId, '-5, 1000, 0', 0, 1); drag(900, true);
  ev('wAlt = false'); ok(ev('stSetDelta(900), st.delta') === 500, '放開 Alt 後用底部列 +900：夾在 500'); endSt(); ev('wAlt = false');
});
sc('20) 拉伸：斜放的料照實際方塊算（不用外框）', () => {
  const brace = (o) => ({ instanceId: 'br' + (++n), stepId: 's1', name: '斜撐', w: 27, h: 33, length: 2000, pos: [450, 450, 0], rot: [0, 0, Math.PI / 4], color: '#e09f3e', ...o });
  let R = rail(-1000, 500, 1100); const B = brace(); setupSt({ parts: [R, B], site: [] }); grab(R.instanceId, '495, 1100, 0', 0, 1);
  ok(!ev('st.plan.rows').some(r => r.d.instanceId === B.instanceId), '斜撐中心在拉的位置後面：不會一起動，是障礙');
  const w = ev('stWoodOf()'); ok(w && w.d >= 540 && w.d <= 580 && w.name === '斜撐', '橫料（外框和斜撐重疊）：照實際方塊，還能拉 ≈560 就碰到斜撐', w);
  let r = drag(900); ok(w && r.delta === w.d && r.snapTo === '旁邊的料', '拉 900：停在碰到斜撐的位置，不穿過去', r); endSt();
  const Rz = { instanceId: 'rz', stepId: 's1', name: 'Z 料', w: 27, h: 33, length: 900, pos: [300, 1100, -550], rot: [0, Math.PI / 2, 0], color: '#e09f3e' };
  const B2 = { instanceId: 'br2', stepId: 's1', name: '斜撐', w: 27, h: 33, length: 1400, pos: [700, 700, 0], rot: [0, 0, Math.PI / 4], color: '#e09f3e' };
  setupSt({ parts: [Rz, B2], site: [] }); ok(grab('rz', '300, 1100, -105', 2, 1), '沿 Z 拉的料');
  { const w = ev('stWoodOf()'); ok(w === null || (w.site && w.name !== '斜撐'), '斜撐的外框擋在前面，但實際碰不到：不算障礙（120F 起只剩房間的牆）', w); }
  r = drag(500); ok(r.delta === 500 && !r.snapTo, '拉 500：照游標', r); endSt();
  // 軸向的料：分離軸算出來和原本一樣（剛好接著＝0、錯開 0.4mm 不算重疊）
  R = rail(-1000, 0, 1000); const T0 = stud(16.5, 0, 2400); setupSt({ parts: [R, T0, stud(816.5, 0, 2400)] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  ok(ev("st.plan.rows.some(r => r.act === 'move')"), '（接著的直立料一起平移）'); endSt();
});

// ── 第二輪（瀏覽器真滑鼠實測後補）──
// 用編輯器自己的相機（setEditCameraView 的正交前視、透視等角），three 的 raycaster.setFromCamera 算出游標那條射線
const camRay = (view, tgt) => ev(`(() => { setEditCameraView('${view}'); editCamera.updateMatrixWorld(true); editCamera.updateProjectionMatrix(); const p = new THREE.Vector3(${tgt}).project(editCamera); raycaster.setFromCamera(new THREE.Vector2(p.x, p.y), editCamera); return { o: raycaster.ray.origin.toArray().join(','), d: raycaster.ray.direction.toArray().join(','), ortho: !!editCamera.isOrthographicCamera }; })()`);
const rayOD = (r) => `new THREE.Ray(new THREE.Vector3(${r.o}), new THREE.Vector3(${r.d}))`;
const calcR = (r) => ev(`(() => { const c = wlCalc({ ray: ${rayOD(r)} }); return c && (c.bad ? { bad: c.bad } : { ...c, raw: undefined, boxes: wlBoxes(c) }); })()`);
// 牆的外表面：後／前牆 z=±1650、左／右牆 x=±2150
const outer = (c) => !!c && !c.bad && ((c.na === 2 && Math.abs(c.p0) === 1650) || (c.na === 0 && Math.abs(c.p0) === 2150));
const cS = (c) => c && (c.bad ? { bad: c.bad } : { na: c.na, ns: c.ns, p0: c.p0, lo: c.lo, len: c.len, yb: c.yb });
sc('21) 第二輪：正交前視圖按住 Alt 指後牆樑帶 → 貼樑正面（z -1200～-1173），絕不能放到前牆外側（實測 4300、z 1650～1677）', () => {
  setupWl(); ev('wAlt = true');
  for (const x of [-1500, 0, 1200]) for (const y of [2150, 2300, 2550]) {
    const r = camRay('front', `${x},${y},-1200`); ok(r.ortho && r.d.split(',').map(Number)[2] < -0.9999, `（相機是正交前視，射線往 -z）`, r);
    const c = calcR(r); ok(c && !c.bad && !outer(c), `Alt 前視 → (${x},${y})：不是任何牆的外表面`, cS(c));
    ok(c && c.na === 2 && c.ns === 1 && c.p0 === -1200 && c.lo === -2000 && c.len === 4000 && c.yb >= 2100 && c.yb <= 2567, `Alt 前視 → (${x},${y})：貼樑正面 z=-1200、左右 -2000～2000（長 4000）、高度在樑的範圍`, cS(c));
    ok(ev('wl.beamHit') === true, `Alt 前視 → (${x},${y})：提示「貼在樑的側面」的旗標`);
  }
  // 點下去：放上去的料在樑正面 z -1200～-1173、長 4000
  const r = camRay('front', '300,2350,-1200'); toasts.length = 0;
  ev(`(() => { const c = wlCalc({ ray: ${rayOD(r)} }); if (c && !c.bad) wlCommit(c); })()`); const ps = ev('getCurrentItem().assemblyItems');
  const ex = ps.map(p => ev(`objExtent(getCurrentItem(), { kind: 'wood', id: '${p.instanceId}' })`));
  ok(ps.length === 2 && ex.every(b => near(b.min[2], -1200) && near(b.max[2], -1173)) && near(Math.min(...ex.map(b => b.min[0])), -2000) && near(Math.max(...ex.map(b => b.max[0])), 2000), 'Alt＋點：2 支貼樑正面 z -1200～-1173、x -2000～2000', ex.map(b => [b.min, b.max]));
  ok(!toasts.some(t => /2350|1650/.test(t)) && toasts.some(t => /已放 2 支貼牆角材/.test(t)), 'Alt＋點：提示不是「底面離地 2350」那種牆外的料', toasts);
  // Alt 前視、指樑下面的後牆：後牆室內面
  setupWl(); ev('wAlt = true');
  for (const [x, y] of [[0, 1500], [-1800, 800], [1500, 2000]]) { const c = calcR(camRay('front', `${x},${y},-1500`)); ok(c && !c.bad && c.na === 2 && c.ns === 1 && c.p0 === -1500 && !outer(c), `Alt 前視 → 後牆 (${x},${y})：後牆室內面 z=-1500`, cS(c)); }
  ev('wAlt = false');
});
sc('22) 第二輪：沒按 Alt 的正交前視圖：放在後牆，游標在樑上要提示「按住 Alt 包樑」（beamNear 看第一個看得到的面）', () => {
  setupWl(); ev('wAlt = false'); const r = camRay('front', '0,2300,-1200');
  const cn = ev(`(() => { wl.c = wlCalc({ ray: ${rayOD(r)} }); wl.ev = { clientX: 300, clientY: 300 }; wlShow(wl.ev); return { c: wl.c && { na: wl.c.na, p0: wl.c.p0, len: wl.c.len, yb: wl.c.yb }, tip: wlTip.innerHTML, near: wl.beamNear, hit: wl.beamHit }; })()`);
  ok(cn.c && cn.c.na === 2 && cn.c.p0 === -1500 && cn.c.len === 4000 && cn.c.yb === 2067, '前視、沒按 Alt：放在後牆室內面、樑底下', cn.c);
  ok(cn.near === true && cn.hit === false && /游標在樑上：料放在後面的牆。要貼樑的側面（包樑）請按住 Alt/.test(cn.tip), '前視、游標在樑上：提示可以按 Alt 包樑（第一個面是前牆外表面也一樣）', cn);
  const r2 = camRay('front', '0,1500,-1500'); const c2 = ev(`(() => { wl.c = wlCalc({ ray: ${rayOD(r2)} }); wlShow(wl.ev); return { near: wl.beamNear, tip: wlTip.innerHTML }; })()`);
  ok(c2.near === false && !/按住 Alt/.test(c2.tip), '前視、游標在樑下面的牆：不提示', c2); ev('wl.c = null; wl.ev = null');
});
sc('23) 第二輪：等角視圖 Alt＋樑正面（回歸，實測本來就對）；Alt 指一般牆（沒有樑）→ 室內面', () => {
  setupWl(); ev('wAlt = true');
  let c = calcR(camRay('iso', '0,2350,-1200')); ok(c && c.na === 2 && c.p0 === -1200 && c.len === 4000 && !outer(c), '等角 Alt → 樑正面 z=-1200、長 4000', cS(c));
  c = calcR(camRay('iso', '-500,1200,-1500')); ok(c && c.na === 2 && c.p0 === -1500 && c.len === 4000 && !outer(c), '等角 Alt → 樑下面的後牆：室內面', cS(c));
  setupWl([]); ev('wAlt = true');
  for (const [view, tgt, na, p0] of [['front', '0,1500,-1500', 2, -1500], ['front', '800,2300,-1500', 2, -1500], ['front', '-1900,600,-1500', 2, -1500], ['iso', '0,1500,-1500', 2, -1500], ['iso', '-2000,1500,0', 0, -2000]]) {
    c = calcR(camRay(view, tgt)); ok(c && !c.bad && c.na === na && c.p0 === p0 && !outer(c), `沒有樑、Alt、${view} → ${tgt}：室內面（${na === 2 ? 'z' : 'x'}=${p0}）`, cS(c)); }
  ev('wAlt = false');
});
sc('24) 第二輪：左外側高處視角按住 Alt：不會放到牆外、不會 4300', () => {
  for (const extra of [[BEAM()], []]) { setupWl(extra); ev('wAlt = true');
    for (const [o, t] of [['-3000,5000,2500', '-2100,2550,-1300'], ['-3000,5000,2500', '-2100,2550,-1200'], ['-6000,9000,9000', '-2100,2550,-1300'], ['-6000,4000,0', '-2000,1500,0'], ['-6000,6000,1000', '-1000,1500,-1500'], ['-6000,6000,1000', '2000,1500,0']]) {
      const c = calc(o, t); ok(!c || c.bad || (!outer(c) && c.len <= 4000), `${extra.length ? '有樑' : '沒有樑'}、Alt、${o} → ${t}：不是外表面、不超過 4000`, cS(c)); }
    // 越過左牆頂看進來：指後牆、右牆 → 那面牆的室內面
    let c = calc('-6000,6000,1000', '-1000,1500,-1500'); ok(c && c.na === 2 && c.p0 === -1500, `${extra.length ? '有樑' : '沒有樑'}、Alt、左外側高處 → 後牆：室內面`, cS(c));
    c = calc('-6000,6000,1000', '2000,1500,0'); ok(c && c.na === 0 && c.p0 === 2000 && c.ns === -1, `${extra.length ? '有樑' : '沒有樑'}、Alt、左外側高處 → 右牆：室內面`, cS(c));
  }
  // 有樑、從左外側高處斜看到樑：埋在左牆裡的樑端面不能當成可以貼的面
  setupWl(); ev('wAlt = true'); const h = pick('-6000,6000,1000', '-1500,2350,-1200'); ok(!h || !(h.id === 'beam' && Math.abs(h.n[0]) > 0.5), 'Alt：樑埋在牆裡的端面不算', h);
  ev('wAlt = false');
});
sc('25) 第二輪：拉伸打 700 超過擋料（前方 500）→ 第二行寫 1000 → 1500，續接、件數照夾住後的', () => {
  let R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1); drag(100);
  ev("st.typed = '700'; stTipShow()"); let t = tipTxt();
  ok(/角材 1000 → <b>1500 mm<\/b>/.test(t) && !/1700/.test(t), '打 700：第二行「角材 1000 → 1500 mm」（不是 1700）', t);
  ok(/會撞到旁邊的料：按 Enter 會停在頂到的位置（\+500 mm）/.test(t), '打 700：黃字照舊', t);
  ev("st.typed = '=1800'; stTipShow()"); t = tipTxt(); ok(/角材 1000 → <b>1500 mm<\/b>/.test(t), '打 =1800：第二行也是 1500', t);
  ev("st.typed = '300'; stTipShow()"); t = tipTxt(); ok(/角材 1000 → <b>1300 mm<\/b>/.test(t), '打 300（沒超過）：1300 照打的', t);
  ev("st.typed = '-200'; stTipShow()"); t = tipTxt(); ok(/角材 1000 → <b>800 mm<\/b>/.test(t) && /1 件變短/.test(t), '打 -200：800、1 件變短', t);
  ev("st.typed = ''"); endSt();
  // 續接：橫料 2000（原料 2424），前方 600 有料 → 夾住後 2600 > 2424 會續接；打 300 → 2300 不續接
  R = { ...rail(-2000, 0, 1000), cutReqId: 'c1' }; S = stud(616.5, 0, 2400);
  newItem({ site: H.room({ w: 4000, d: 3000, h: 2600 }), assemblySteps: [{ id: 's1', title: 'a' }], assemblyItems: [R, S], cutRequests: [{ id: 'c1', rawId: 'r', targetLength: 2000, qty: 1, name: '' }] }); save(); M.renderAll(false);
  ev("globalThis.__cr0 ||= cpRay; cpRay = (e) => { if (e.ray) raycaster.ray.copy(e.ray); return { left: 0, top: 0, width: 800, height: 600 }; }");
  grab(R.instanceId, '-5, 1000, 0', 0, 1); ok(ev('stWoodOf().d') === 600, '（前面 600 有料）'); drag(900); ok(ev('st.delta') === 600, '（拖過頭停在 600）');
  ev("st.typed = '300'; stTipShow()"); t = tipTxt(); ok(/角材 2000 → <b>2300 mm<\/b>/.test(t) && !/自動續接/.test(t), '拖到 600 後打 300：2300、不寫會自動續接（照打的數字，不是照拖的位置）', t);
  ev("st.typed = '900'; stTipShow()"); t = tipTxt(); ok(/角材 2000 → <b>2600 mm<\/b>/.test(t) && /1 支超過原料 2424mm，會自動續接/.test(t), '打 900（夾在 600）：2600、會自動續接', t);
  ev("st.typed = ''"); endSt();
});
sc('26) 第二輪：貼牆放料中按 H 只解鎖高度，不會再跳「請先選取物件」；一般選取時 H 照舊隱藏', () => {
  const LS = globalThis.__LS || [], G = LS.filter(x => x.n === 'window' && x.ty === 'keydown' && String(x.fn).includes('hideSelectedObjects()')), Wk = LS.filter(x => x.n === 'window' && x.ty === 'keydown' && String(x.fn).includes('wl.h = wlLastH = null'));
  ok(G.length === 1 && Wk.length === 1, '找到全域快捷鍵、貼牆放料的按鍵監聽器', [G.length, Wk.length]);
  // 照瀏覽器的順序跑：window 捕獲階段的監聽器依註冊順序；同一個 window 上的其他監聽器只有 stopImmediatePropagation 擋得住（stopPropagation 只擋往下傳到別的節點）
  const fire = (key) => { let imm = false; const e = { key, target: { tagName: 'CANVAS' }, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() { imm = true; } };
    for (const L of LS.filter(x => x.n === 'window' && x.ty === 'keydown' && (x.o === true || x.o?.capture))) { if (imm) break; try { L.fn(e); } catch {} } return imm; };
  setupWl(); ev('appState.selectedObjs = []; wl.h = 2067; wlLastH = 2067'); toasts.length = 0;
  fire('h'); ok(ev('wl.h') === null && ev('wlLastH') === null, '貼牆放料中按 H：解鎖高度', ev('wl'));
  ok(!toasts.some(t => /請先選取物件/.test(t)), '貼牆放料中按 H：不跳「請先選取物件」', toasts);
  // 貼牆放料中、有選取：只解鎖，不會把選取的東西隱藏
  ev("wl.h = 2067; appState.selectedObjs = [{ kind: 'site', id: 'beam' }]"); toasts.length = 0; fire('h');
  ok(ev('wl.h') === null && !toasts.some(t => /已隱藏/.test(t)), '貼牆放料中、有選取：按 H 只解鎖、不隱藏', toasts);
  ev('wlEnd()'); ok(!ev('wl'), '（結束貼牆放料）');
  // 一般選取狀態：H 照舊
  ev("appState.selectedObjs = []"); toasts.length = 0; fire('h'); ok(toasts.some(t => /請先選取物件/.test(t)), '一般狀態、沒選取：照舊提示請先選取物件', toasts);
  const it = newItem({ assemblyItems: [rail(-500, 500, 1000)] }); save(); M.renderAll(false); const id = it.assemblyItems[0].instanceId;
  ev(`appState.selectedObjs = [{ kind: 'wood', id: '${id}' }]`); toasts.length = 0; fire('h');
  ok(toasts.some(t => /已隱藏 1 個物件/.test(t)) && ev(`appState.hiddenObjKeys.has(selKey('wood', '${id}'))`), '一般狀態、有選取：H 照舊隱藏', toasts);
  ev(`appState.hiddenObjKeys.delete(selKey('wood', '${id}'))`);
});
sc('27) 第二輪補測：拉伸 2-A（前方 500 有料，後面沒有柱子）游標拉到越過右牆吸附範圍 → 仍停在 500，不吸右牆', () => {
  const R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S], site: [] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  for (const T of [1450, 1500, 1550, 1690, 1700, 1980, 1990, 2000, 2010, 2100, 2500]) { const r = drag(T); ok(r.delta === 500 && r.snapTo === '旁邊的料', `拉到 +${T}：停在 500、頂到旁邊的料（不吸右牆）`, r); }
  ok(/頂到旁邊的料<\/b>/.test(tipTxt()) && !/頂到牆/.test(tipTxt()), '提示是頂到旁邊的料，不是牆', tipTxt());
  toasts.length = 0; drag(1700); ev('stCommit()'); const rr = ev('getCurrentItem()').assemblyItems.find(p => p.instanceId === R.instanceId);
  ok(rr.length === 1500, '完成：1500 長（不是 3000）', rr.length);
});

// ── 第三輪（對抗審查後補）──
sc('28) 第三輪：開放房間（少前牆／天花、只有後牆）樑在房間中間，按住 Alt 指樑正面 → 包樑（樑自己不算圍住自己的牆）', () => {
  const RM = () => H.room({ w: 4000, d: 3000, h: 2600 });
  const rooms = [
    ['少前牆、天花，樑在中間', () => RM().filter(x => !/前牆|天花/.test(x.name)).concat([{ ...BEAM(), pos: [0, 2350, 0], fit: undefined }]), 4000],
    ['只有後牆、地板，2000 長的樑在中間', () => RM().filter(x => /地板|後牆/.test(x.name)).concat([{ ...BEAM(), size: [2000, 500, 300], pos: [0, 2350, 0], fit: undefined }]), 2000],
    ['封閉房間，樑在中間（回歸）', () => [...RM(), { ...BEAM(), pos: [0, 2350, 0], fit: undefined }], 4000]];
  for (const [nm, mk, L] of rooms) {
    newItem({ site: mk() }); save(); M.renderAll(false); ev("wl = { h: null, flip: false, typed: '', c: null, rawId: 'r' }; wlLastH = null; wAlt = false");
    /* 上視圖看不到直立的樑面（射線垂直於面），不測；另外加一條從房間裡前方低處斜看的射線 */
    for (const view of ['front', 'iso', 'low']) {
      const r = view === 'low' ? { o: '800,1200,1400', d: (() => { const v = [0 - 800, 2350 - 1200, 150 - 1400], L = Math.hypot(...v); return v.map(x => x / L).join(','); })() } : camRay(view, '0,2350,150'); ev('wAlt = true'); const c = calcR(r), hit = ev('wl.beamHit');
      ok(c && !c.bad && c.na === 2 && c.ns === 1 && c.p0 === 150 && c.len <= L && hit === true, `${nm}、${view}、Alt → 貼樑正面 z=150（包樑）`, { c: cS(c), hit });
      ev('wAlt = false'); const c2 = calcR(r), nr = ev('wl.beamNear');
      /* low 那條射線往上斜，穿過樑後面碰到的是天花（不是牆）→ 沒按 Alt 可以沒有預覽，但仍要知道游標在樑上 */
      ok(nr === true && (view === 'low' && !c2 || c2 && !c2.bad && c2.p0 === -1500), `${nm}、${view}、沒按 Alt → 放後牆室內面，並提示可以按 Alt 包樑`, { c: cS(c2), near: nr });
    }
  }
  ev('wAlt = false');
});
sc('29) 第三輪：拉伸打負數縮短超過下限 → 游標旁的長度和按 Enter 的結果一致（夾在不能再短）', () => {
  const enter = () => ev(`(() => { const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("st.delta = stClamp(Math.round(v))")); L[0].fn({ key: 'Enter', preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, target: { tagName: 'CANVAS' } }); })()`);
  for (const [typed, want] of [['-1500', 10], ['-995', 10], ['=3', null], ['-985', 15], ['300.6', 1301]]) {
    const R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1); drag(-100);
    ev(`st.typed = '${typed}'; stTipShow()`); const t = tipTxt(); enter(); const len = ev(`getCurrentItem().assemblyItems.find(p => p.instanceId === '${R.instanceId}').length`);
    if (want == null) { ok(true, ''); endSt(); continue; } /* =3（< 10）按 Enter 不做事，不比 */
    const m = /角材 1000 → <b>([-\d.]+) mm<\/b>/.exec(t);
    ok(m && Number(m[1]) === want && len === want, `打 ${typed}：提示 ${m && m[1]}、按 Enter 後 ${len}，都要是 ${want}`, t);
    if (want < 1000) ok(/1 件變短/.test(t), `打 ${typed}：1 件變短`, t);
    endSt();
  }
});

for (const [n, f] of scs) { try { f(); } catch (e) { F++; console.log('✗ 例外', n, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); } }
ev('if (globalThis.__cr0) cpRay = globalThis.__cr0');
console.log(`t119S pass ${P} fail ${F}`);
process.exit(0);
