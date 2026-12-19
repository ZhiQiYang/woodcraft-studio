// 119M 測試：第二、三批瀏覽器重驗後的修正
//  1 手機「只彈一段」起算端亮點永遠畫在最上面（照 three.js 的繪製順序模擬：半透明的板子在不透明物件之後畫，
//    depthTest 關掉時 WebGL 也不寫深度，所以亮點必須排在所有板子之後）；電腦版拖曳亮起的那段一起檢查
//  2 gizmo 拖曳中按 Ctrl 切複製／移動：立刻排一次雷射即時重算
//  3 面板改完一欄按 Tab：照畫面順序到下一欄，重繪後保留捲動位置
//  4 面板最大高度：440px 高的畫布至少 240px；不蓋檢視列、狀態條
// 用 rv119/M/hM.mjs（= rv119/L/hL.mjs，輸出檔改到 rv119/M/）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/M/t119M.mjs
// 修前對照：MOD=rv119/M/preM.mjs HTML=rv119/M/preM.html node rv119/M/t119M.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const H = await import(process.env.KIT_FILE + SP + 'rv119/M/hM.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const LS = globalThis.__LS || [];
const has = (n) => ev(`typeof ${n}`) !== 'undefined';
const scs = [];
const sc = (name, f) => scs.push([name, f]);
const wd = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const cam = ev('editCamera'), W = 800, Hh = 800;
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const segOf = (id, f) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f));
const RQ = []; const rafOn = () => { RQ.length = 0; globalThis.requestAnimationFrame = (cb) => { RQ.push(cb); return RQ.length; }; }, rafOff = () => { globalThis.requestAnimationFrame = () => 0; }, rafRun = () => { const L = RQ.splice(0); L.forEach(f => { try { f(performance.now()); } catch (e) { ok(false, 'rAF 回呼例外', String(e)); } }); return L.length; };
const runMs = (ms) => { const pn = performance.now; let fake = 0; performance.now = () => (fake += ms); try { return rafRun(); } finally { performance.now = pn; } };
const setup = (laser, n2 = false) => {
  const it = newItem({ site: [...H.room({ w: 4000, d: 3000 })], assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wd('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wd('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()');
  if (n2) { ev("dtNew('y')"); ev('dtSetField(915)'); ev('dtCommit()'); }
  ev("dtNew('y')"); ev('dtSetField(900)'); if (laser) ev('dtDraftLaser(true)'); ev('dtCommit()'); return it;
};
const lis = (n, ty, re, cap) => LS.filter(x => x.n === n && x.ty === ty && (!re || re.test(String(x.fn))) && (cap === undefined || !!(x.o === true || (x.o && x.o.capture)) === cap));

/* ================= 1) 起算端亮點畫在最上面 ================= */
/* 照 three.js（r160～r186）WebGLRenderer 的順序：不透明清單（groupOrder→renderOrder→material.id→z）畫完，再畫透明清單（groupOrder→renderOrder→z 由遠到近） */
const drawOrder = () => {
  const scene = ev('editScene'); scene.updateMatrixWorld(true);
  const PS = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), v = new THREE.Vector3(), op = [], tr = [];
  const walk = (o, go) => { if (!o.visible) return; if (o.isGroup) go = o.renderOrder; if ((o.isMesh || o.isLine || o.isPoints || o.isSprite) && o.material) { v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(PS); const r = { o, go, ro: o.renderOrder, mid: o.material.id, z: v.z, id: o.id }; (o.material.transparent ? tr : op).push(r); } o.children.forEach(c => walk(c, go)); };
  walk(scene, 0);
  op.sort((a, b) => a.go - b.go || a.ro - b.ro || a.mid - b.mid || a.z - b.z || a.id - b.id);
  tr.sort((a, b) => a.go - b.go || a.ro - b.ro || b.z - a.z || a.id - b.id);
  return [...op, ...tr].map(r => r.o);
};
const lay = (id, x) => ({ id, stepId: 's1', name: '915×1830 矽酸鈣板 (6mm) #1', w: 915, h: 1830, d: 6, pos: [x, 915, 3], rot: [0, 0, 0], color: '#ffffff', opacity: 0.9 });
const under = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
sc('只彈一段：起算端亮點畫在所有板子之後（板縫那一端也看得到）', () => {
  const it = newItem({ site: [...H.room({ w: 4000, d: 3000 })], assemblySteps: [{ id: 's1', title: '骨架' }] });
  it.extraLayers.push(lay('b1', -457.5), lay('b2', 457.5)); save(); M.renderAll(false);
  ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(1300)'); ev('dtCommit()'); shot([-300, 1600, 2600], [-300, 1300, 0]);
  const g = segOf('b1', '+z'); ok(!!g, '（前提）板 #1 前面有一段'); if (!g) return;
  const c = { k: 'seg', seg: { ...g, f: '+z' }, s: g.s, f: '+z', A: g.A, B: g.B };
  ok(near(g.A[0], 0, 0.01) || near(g.B[0], 0, 0.01), '（前提）這段的一端在板縫 x=0', [g.A, g.B]);
  const lays = []; M.editContentGroup.traverse(o => { if (o.isMesh && o.userData && o.userData.kind === 'layer') lays.push(o); });
  ok(lays.length === 2 && lays.every(m => m.material.transparent), '（前提）兩片板子都是半透明（在不透明物件之後才畫）', lays.map(m => m.material.transparent));
  for (const rev of [false, true]) {
    const S = rev ? g.B : g.A;
    DT.cand = { k: 'seg', c, part: { off: 0, len: 300, rev } }; ev('mkPartShow')(DT.cand);
    const dot = ev('dtHiG.children').find(x => x.geometry && x.geometry.type === 'SphereGeometry');
    ok(!!dot, `rev=${rev}：有亮點`); if (!dot) continue;
    ok(near(dot.position.x, S[0], 0.01) && near(dot.position.z, S[2], 0.01), `rev=${rev}：亮點在起算端（${S[0]}）`, dot.position.toArray());
    ok(dot.material.depthTest === false && dot.material.depthWrite === false, `rev=${rev}：亮點不做深度測試、不寫深度`, { dt: dot.material.depthTest, dw: dot.material.depthWrite });
    const L = drawOrder(), di = L.indexOf(dot), last = Math.max(...lays.map(m => L.indexOf(m)));
    ok(di > last, `rev=${rev}：亮點排在兩片板子之後畫（亮點 #${di}，最後一片板子 #${last}）`, { di, last, dotTransparent: dot.material.transparent, ro: dot.renderOrder });
    const after = L.slice(di + 1).filter(o => under(o, M.editContentGroup) || under(o, ev('dtG')));
    ok(after.length === 0, `rev=${rev}：料、板子、基準面／雷射線都不會畫在亮點上面`, after.map(o => [o.type, o.userData && o.userData.kind, o.renderOrder]));
    const px = dot.geometry.parameters.radius * dot.scale.x / ev('tlPx')(dot.position.clone());
    ok(near(px, 8, 0.5) || dot.geometry.parameters.radius * dot.scale.x === 12, `rev=${rev}：大小維持畫面上約 8px（${px.toFixed(2)}px）`, px);
  }
  /* 電腦版：拖曳時亮起的那段（dtHiShow）也畫在板子之後 */
  ev('dtHiShow')({ s: g.s, f: '+z', A: g.A, B: [g.A[0] - 300, g.A[1], g.A[2]] });
  const L = drawOrder(), band = ev('dtHiG.children').filter(x => x.material), bi = Math.min(...band.map(x => L.indexOf(x))), last = Math.max(...lays.map(m => L.indexOf(m)));
  ok(band.length > 0 && bi > last && band.every(x => x.material.depthTest === false && x.material.depthWrite === false), '拖曳亮起的那段：畫在板子之後、不測不寫深度', { bi, last, b: band.map(x => [x.type, x.material.transparent, x.material.depthWrite, x.renderOrder]) });
  const after = L.slice(bi + 1).filter(o => !band.includes(o) && (under(o, M.editContentGroup) || under(o, ev('dtG'))));
  ok(after.length === 0, '拖曳亮起的那段：雷射線、料都不會畫在它上面', after.map(o => [o.type, o.renderOrder]));
  DT.cand = null; ev('dtHiShow(null)'); ev('dtEnd()');
});

/* ================= 2) gizmo 拖曳中按 Ctrl：立刻重算雷射 ================= */
sc('gizmo 拖曳中按 Ctrl：不等滑鼠移動，馬上重算（複製＝原本那支照樣擋光）', () => {
  setup(true); shot([300, 1300, 500], [0, 900, -1000]); ev('dtEnd()');
  A.viewMode = 'edit'; A.editStep = 3; A.assemblyTool = 'translate'; A.activeSubStepId = 's1'; A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; M.buildEditScene(false);
  const tc = ev('transformControls'); ok(tc.object && tc.object.userData.id === 'p2', '（前提）gizmo 掛在 p2'); if (!tc.object) return;
  const kd = lis('window', 'keydown', /gzCopy/, true); ok(kd.length === 1, '（前提）找得到 gizmo 切複製的 Ctrl 監聽', kd.length);
  const key = () => kd.forEach(x => x.fn({ key: 'Control', repeat: false, target: { tagName: 'BODY' }, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} }));
  const copies = () => DT.solids.filter(s => /~copy$/.test(String(s.id))).length;
  rafOn(); toasts.length = 0;
  try {
    tc.dragging = true; tc.dispatchEvent({ type: 'dragging-changed', value: true }); ok(!!ev('gzCopy'), '（前提）開始 gizmo 拖曳');
    tc.object.position.x += 150; tc.dispatchEvent({ type: 'objectChange' }); runMs(5);
    ok(copies() === 0 && DT.solids.some(s => s.id === 'p2' && near(s.pos[0], 150, 0.01)), '（前提）移動中：雷射用的是拖過去的位置', DT.solids.filter(s => s.id === 'p2').map(s => s.pos));
    key(); ok(ev('gzCopy').on === true, '按 Ctrl：切成複製');
    const n1 = RQ.length; runMs(5);
    ok(n1 > 0 && copies() === 1, '按 Ctrl 之後不用動滑鼠：已排一次重算，原本那支留在原位照樣擋光', { n1, copies: copies() });
    key(); const n2 = RQ.length; runMs(5);
    ok(ev('gzCopy').on === false && n2 > 0 && copies() === 0, '再按 Ctrl 切回移動：也馬上重算', { n2, copies: copies() });
  } finally {
    const g = ev('gzCopy'); if (g) g.on = false; tc.dragging = false; tc.dispatchEvent({ type: 'dragging-changed', value: false }); runMs(5); rafOff();
  }
  ok(cur().assemblyItems.length === 2, '（收尾）沒有多複製出料', cur().assemblyItems.length);
});

/* ================= 3) 面板 Tab ================= */
/* 最小的假 DOM：解析面板 innerHTML 裡的 input/button/select/textarea，模擬 focus／blur（blur 時值變了就觸發 change） */
const doc = ev('document'), PNL = ev('datumPanel');
const attrs = (s) => { const o = {}; for (const m of s.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) o[m[1]] = m[2] === undefined ? '' : m[2].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); return o; };
const cam2 = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
let ELS = [], pHtml = '';
const fire = (ty, t) => { const e = { type: ty, target: t, preventDefault() {}, stopPropagation() {} }; LS.filter(x => x.n === 'document.createElement()' && x.ty === ty && panelFn(x.fn)).forEach(x => x.fn(e)); };
const panelFn = (f) => f === (has('dtPanelTab') ? ev('dtPanelTab') : null) || /t\.dataset\.dtO|t\.matches\('\[data-dt-draft\]'\)|t\.matches\?\.\('\[data-dt-draft\],\[data-dt-do\]'\)|dtStep != null/.test(String(f));
const mkEl = (tag, a) => {
  const el = { tagName: tag.toUpperCase(), dataset: {}, type: a.type || (tag === 'button' ? 'button' : 'text'), value: a.value || '', disabled: 'disabled' in a, tabIndex: 'tabindex' in a ? Number(a.tabindex) : 0, attrs: a,
    getClientRects() { return ELS.includes(el) ? [1] : []; },
    focus() { if (ELS.includes(el)) doc.activeElement = el; }, select() { el.selected = true; },
    blur() { if (doc.activeElement !== el) return; if (el.value !== el._v0) { el._v0 = el.value; fire('change', el); } if (doc.activeElement === el) doc.activeElement = null; },
    matches(sel) { return sel.split(',').some(p => mt(el, p.trim())); }, closest() { return null; } };
  for (const [k, v] of Object.entries(a)) if (k.startsWith('data-')) el.dataset[cam2(k.slice(5))] = v;
  el._v0 = el.value; return el;
};
const mt = (el, p) => { const m = /^([a-z]*)((?:\[[^\]]+\])*)$/.exec(p); if (!m) return false; if (m[1] && el.tagName !== m[1].toUpperCase()) return false; for (const q of m[2].matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) { if (!(q[1] in el.attrs)) return false; if (q[2] !== undefined && el.attrs[q[1]] !== q[2]) return false; } return true; };
Object.defineProperty(PNL, 'innerHTML', { configurable: true, get() { return pHtml; }, set(h) { pHtml = h; ELS = [...String(h).matchAll(/<(input|button|select|textarea)\b([^>]*)>/g)].map(m => mkEl(m[1], attrs(m[2]))); PNL.scrollTop = 0; } });
PNL.querySelectorAll = (sel) => ELS.filter(el => el.matches(sel)); PNL.querySelector = (sel) => ELS.find(el => el.matches(sel)) || null; PNL.contains = (el) => ELS.includes(el);
PNL.scrollTop = 0;
/* 按 Tab：先跑面板的 keydown 監聽；沒人 preventDefault 就照瀏覽器預設（下一欄在 change 之前就決定好，change 重繪把它拆掉的話焦點就丟了） */
const tab = (t, shift = false) => {
  const e = { key: 'Tab', target: t, shiftKey: shift, ctrlKey: false, metaKey: false, altKey: false, isComposing: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
  LS.filter(x => x.n === 'document.createElement()' && x.ty === 'keydown' && panelFn(x.fn)).forEach(x => x.fn(e));
  if (e.defaultPrevented) return;
  const L = ELS.filter(el => !el.disabled && el.tabIndex >= 0), i = L.indexOf(t), nx = L[i + (shift ? -1 : 1)];
  t.blur(); if (nx && ELS.includes(nx)) nx.focus(); else doc.activeElement = ELS.find(el => el.dataset.dtName) || null;
};
const tick = () => new Promise(r => setTimeout(r, 5));
const elOf = (pred) => ELS.find(pred);
sc('雷射位置 X 改完按 Tab：到 Z 欄、捲動位置不變', async () => {
  const it = setup(true, true); const d = it.datums.find(x => x.laser), d0 = it.datums.find(x => !x.laser);
  ok(!!d && !!d0, '（前提）兩個基準面，第二個是雷射'); if (!d) return;
  DT.psig = ''; ev('dtPanel()'); PNL.scrollTop = 300;
  const X = elOf(el => el.dataset.dtO === d.id && el.dataset.i === '0'), Z = elOf(el => el.dataset.dtO === d.id && el.dataset.i === '1');
  ok(!!X && !!Z, '（前提）面板上有雷射位置 X、Z 兩欄'); if (!X) return;
  X.focus(); X.value = '-1757.5'; tab(X); await tick();
  const a = doc.activeElement;
  ok(a && a.dataset && a.dataset.dtO === d.id && a.dataset.i === '1', 'Tab 之後焦點在同一個雷射的 Z 欄', a && a.dataset);
  ok(!(a && a.dataset && a.dataset.dtName), '焦點沒有跑到名稱欄', a && a.dataset);
  ok(near(ev('dtLzGet')(d, d.o)[0], -1757.5, 0.05), 'X 欄的值有存進去（change 照常觸發）', d.o);
  ok(PNL.scrollTop === 300, '面板重繪後捲動位置不變', PNL.scrollTop);
  ok(a && a.selected === true, 'Z 欄的內容被選取（直接打字就取代）');
  /* Z 改完 Shift+Tab：回到 X */
  a.value = '-1234.5'; tab(a, true); await tick(); const b = doc.activeElement;
  ok(b && b.dataset && b.dataset.dtO === d.id && b.dataset.i === '0' && near(ev('dtLzGet')(d, d.o)[1], -1234.5, 0.05), 'Z 改完 Shift+Tab：存進去、回到 X 欄', { ds: b && b.dataset, o: d.o });
  /* 沒改值按 Tab：X → Z → 點畫面放 */
  tab(b); await tick(); const c = doc.activeElement; tab(c); await tick(); const c2 = doc.activeElement;
  ok(c && c.dataset.i === '1' && c2 && c2.dataset.dt === 'lz' && c2.dataset.id === d.id, '沒改值：X → Z → 「點畫面放」照畫面順序', [c && c.dataset, c2 && c2.dataset]);
  /* 第一個基準面的數值欄改完按 Tab：到它後面的「基準面／雷射」切換，不會跳回頂端 */
  PNL.scrollTop = 120; const V = elOf(el => el.dataset.dtV === d0.id); V.focus(); V.value = '930'; tab(V); await tick(); const e2 = doc.activeElement;
  ok(e2 && e2.dataset.dt === 'mode' && e2.dataset.id === d0.id && e2.dataset.n === '0' && PNL.scrollTop === 120, '數值欄改完 Tab：到同一列的下一個按鈕、捲動不變', { ds: e2 && e2.dataset, st: PNL.scrollTop });
  ok(near(ev('dtFieldOf')(d0)[1], 930, 0.05), '數值有存進去', ev('dtFieldOf')(d0));
  /* 最後一欄按 Tab：交給瀏覽器（離開面板），不攔 */
  const Lst = ELS.filter(el => !el.disabled); const last = Lst[Lst.length - 1]; const e3 = { key: 'Tab', target: last, shiftKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
  if (has('dtPanelTab')) ev('dtPanelTab')(e3); ok(e3.defaultPrevented === false, '最後一欄按 Tab：不攔，交給瀏覽器');
  doc.activeElement = null; ev('dtEnd()');
});

/* ================= 4) 面板最大高度 ================= */
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const cssMax = (h) => { const m = /#datum-panel\{position:absolute;[^}]*?max-height:([^;]+);/.exec(html); if (!m) return NaN; const x = m[1].replace(/100%/g, String(h)).replace(/px/g, '').replace(/calc/g, '').replace(/\bmin\(/g, 'Math.min(').replace(/\bmax\(/g, 'Math.max('); try { return Function('return ' + x)(); } catch { return NaN; } };
const WRAP = ev('editCanvasWrap'), VB = ev('viewBar'), GZ = ev('axisGz');
const rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h, x: l, y: t });
const geo = (Wc, Hc, o = {}) => {
  WRAP.getBoundingClientRect = () => rect(0, 0, Wc, Hc); WRAP.clientHeight = Hc; WRAP.clientWidth = Wc;
  PNL.getBoundingClientRect = () => rect(Wc - 332, 56, 318, 200);
  GZ.parentElement = WRAP; GZ.getBoundingClientRect = () => rect(Wc - 14 - 108, Hc - 52 - 123, 108, 123);
  if (o.vb) { VB.parentElement = WRAP; VB.getBoundingClientRect = () => rect(o.vb[0], o.vb[1], o.vb[2], 50); } else VB.parentElement = null;
};
const effMax = (Hc) => { const s = PNL.style.maxHeight; const v = parseFloat(s); return Number.isFinite(v) && /px$/.test(String(s)) ? v : cssMax(Hc); };
const showPanel = () => { DT.psig = ''; ev('dtPanel()'); };
sc('面板最大高度：960×660 視窗（畫布 440px）至少 240px，不蓋檢視列與狀態條', () => {
  setup(true, true); PNL.style.maxHeight = '';
  /* 檢視列停靠在上方工具列（預設），座標軸小方塊在右下 */
  geo(640, 440); showPanel(); let mh = effMax(440);
  ok(mh >= 240, `畫布 440px：面板至少 240px（目前 ${mh}px）`, mh);
  ok(56 + mh <= 440 - 54, `畫布 440px：面板底下留給狀態條（底 ${56 + mh}，畫布 440）`, mh);
  /* 畫布夠高：讓開座標軸小方塊 */
  geo(1100, 900); showPanel(); mh = effMax(900);
  ok(mh >= 240 && 56 + mh <= 900 - 52 - 123, `畫布 900px：面板停在座標軸小方塊上面（${mh}px）`, mh);
  /* 檢視列浮在面板正下方（119D 的情況）：一律讓開 */
  geo(640, 440, { vb: [640 - 14 - 300, 440 - 246, 300] }); showPanel(); mh = effMax(440);
  ok(56 + mh <= 440 - 246, `檢視列浮在右下（上緣 194px）：面板不蓋到它（底 ${56 + mh}）`, mh);
  geo(1100, 900, { vb: [1100 - 14 - 300, 900 - 246, 300] }); showPanel(); mh = effMax(900);
  ok(56 + mh <= 900 - 246 && mh >= 240, `畫布 900、檢視列在右下：面板停在檢視列上面（${mh}px）`, mh);
  /* 檢視列浮在左邊、跟面板不重疊：不用讓 */
  geo(640, 440, { vb: [20, 440 - 246, 250] }); showPanel(); mh = effMax(440);
  ok(mh >= 240, `檢視列在左邊：面板照樣至少 240px（${mh}px）`, mh);
  /* CSS 後備維持 119D 的規則（JS 沒跑時不蓋到浮在預設位置的檢視列）；JS 有設行內高度 */
  geo(640, 440); showPanel();
  ok(/px$/.test(String(PNL.style.maxHeight || '')) && cssMax(440) === 120, `CSS 後備維持 calc(100% - 320px)，實際高度由 JS 的行內樣式決定（${PNL.style.maxHeight}）`, [PNL.style.maxHeight, cssMax(440)]);
  /* 手機（底部升起）：不設行內高度 */
  const PM = ev('PHONE_MQ'), m0 = PM.matches; PM.matches = true;
  try { geo(375, 600); showPanel(); ok(!/px$/.test(String(PNL.style.maxHeight || '')), '手機：不設行內高度（照手機版的 CSS）', PNL.style.maxHeight); } finally { PM.matches = m0; }
  VB.parentElement = null; ev('dtEnd()');
});

for (const [name, f] of scs) { try { await f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } }
console.log(`t119M pass ${P} fail ${F}`);
process.exit(0);
