// 120F 測試（第二十三輪全路徑巡檢的中度問題）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/F/t120F.mjs
// 整支模組跑在 rv119/S/hS.mjs（假 DOM＋本機 three）；stMove／stClamp／stCommit 是真的程式（含所有包裝）。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/S/hS.mjs');
const { M, newItem, save, toasts } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const scs = []; const sc = (name, f) => scs.push([name, f]);
const near = (a, b, t = 0.6) => Math.abs(a - b) <= t;
let n = 0; const rail = (x0, x1, y, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, name: '橫料', w: 27, h: 33, length: x1 - x0, pos: [(x0 + x1) / 2, y, z], rot: [0, 0, 0], color: '#e09f3e' });
const zrail = (z0, z1, y, x = 0) => ({ instanceId: 'w' + (++n), stepId: 's1', name: 'Z 料', w: 27, h: 33, length: z1 - z0, pos: [x, y, (z0 + z1) / 2], rot: [0, Math.PI / 2, 0], color: '#e09f3e' });
const stud = (x, y0, len, z = 0, step = 's1') => ({ instanceId: 'w' + (++n), stepId: step, name: '直立料', w: 27, h: 33, length: len, pos: [x, y0 + len / 2, z], rot: [0, 0, Math.PI / 2], color: '#e09f3e' });
// 房間：淨 4000×3000×2600（x -2000～2000、z -1500～1500、y 0～2600），牆厚 150
function setupSt({ parts, site = [], layers = [], steps = [{ id: 's1', title: 'a' }], room = true }) {
  const it = newItem({ site: [...(room ? H.room({ w: 4000, d: 3000, h: 2600 }) : []), ...site], assemblySteps: steps, assemblyItems: parts, extraLayers: layers }); save(); M.renderAll(false);
  ev("globalThis.__cr0 ||= cpRay; cpRay = (e) => { if (e.ray) raycaster.ray.copy(e.ray); return { left: 0, top: 0, width: 800, height: 600 }; }; wAlt = false");
  return it;
}
function grab(id, pt, a, sgn) {
  ev('stStart()'); ev(`stPick({ clientX: 100, clientY: 100, pick: { root: { userData: { kind: 'wood', id: '${id}' } }, hit: { point: new THREE.Vector3(${pt}) } } })`);
  return ev(`(() => { const c = st && st.cands && st.cands.find(c => c.a === ${a} && c.sgn === ${sgn}); if (!c) return false; stUse(c); st.fix = true; return true; })()`);
}
const drag = (T, alt = false) => ev(`(() => { const p = st.p0, A = [0, 0, 0]; A[st.a] = st.sgn * ${T}; const o = new THREE.Vector3(p.x + A[0], p.y + A[1], p.z + A[2]), up = st.a === 1 ? new THREE.Vector3(0, 0, 3000) : new THREE.Vector3(0, 3000, 0); o.add(up); const r = new THREE.Ray(o, up.clone().negate().normalize()); st.fix = true; stMove({ ray: r, clientX: 300, clientY: 300, altKey: ${alt} }); return { delta: st.delta, snapTo: st.snapTo, snapD: st.snapD, woodCut: !!st.woodCut }; })()`);
const tipTxt = () => ev('stTip.innerHTML');
const endSt = () => ev('stEnd(); wAlt = false');
const enter = () => ev(`(() => { const L = (globalThis.__LS || []).filter(x => x.ty === 'keydown' && String(x.fn).includes("st.delta = stClamp(Math.round(v))")); if (L.length !== 1) return 'no-listener ' + L.length; L[0].fn({ key: 'Enter', preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, target: { tagName: 'CANVAS' } }); return 'ok'; })()`);
const part = (id) => ev(`getCurrentItem().assemblyItems.find(p => p.instanceId === '${id}')`);

// ── (1) 拉伸遇到牆、樓板、樑、柱：頂到為止 ──
sc('1a 拉過牆的吸附範圍：停在牆面，不穿進去（報告：拉過頭 35mm 就穿過）', () => {
  const R = rail(-1000, 1000, 1000); setupSt({ parts: [R] }); ok(grab(R.instanceId, '995, 1000, 0', 0, 1), '點橫料右端往右拉');
  const w = ev('stWoodOf()'); ok(w && w.d === 1000 && w.site && w.name === '牆', '前面是右牆：還能拉 1000', w);
  let r = drag(600); ok(r.delta === 600 && !r.snapTo, '拉 600：照游標', r);
  r = drag(985); ok(r.delta === 1000 && r.snapTo === '牆', '拉 985：吸到牆（A2b 照舊）', r);
  r = drag(1035); ok(r.delta === 1000 && r.snapTo === '牆', '拉 1035（超過吸附 25mm）：停在牆面', r);
  r = drag(1800); ok(r.delta === 1000 && r.snapTo === '牆', '拉 1800：停在牆面', r);
  ok(/頂到牆<\/b>（按住 Alt 不吸）/.test(tipTxt()), '游標旁：頂到牆（按住 Alt 不吸）', tipTxt());
  r = drag(1800, true); ok(r.delta === 1800 && !r.snapTo, '按住 Alt：照游標穿過去（刻意的）', r);
  r = drag(-300); ok(r.delta === -300, '往內縮短：不擋', r);
  toasts.length = 0; drag(1800); ev('stCommit()'); const ps = ev('getCurrentItem().assemblyItems.map(p => ({ n: p.name, pos: p.pos, length: p.length, rot: p.rot }))'), end = Math.max(...ps.map(p => p.pos[0] + p.length / 2)), beg = Math.min(...ps.map(p => p.pos[0] - p.length / 2));
  ok(near(end, 2000) && near(beg, -1000), '完成：-1000～2000（超過原料自動續接＋補強料），右端剛好在牆面 x=2000、沒穿進牆', { end, beg, n: ps.length });
  ok(toasts.some(t => /已拉長 1000mm.*（前面有牆擋住，停在頂到的位置）/.test(t)), '提示：前面有牆擋住', toasts.slice(-2));
  endSt();
});
sc('1b 打數字超過牆：先提示會撞到牆，Enter 夾在牆面（報告：打 800 穿過後牆 593mm）', () => {
  const Z = zrail(-1465, 0, 1000); setupSt({ parts: [Z] }); ok(grab(Z.instanceId, '0, 1000, -1460', 2, -1), '點 Z 料後端往後拉');
  const w = ev('stWoodOf()'); ok(w && w.d === 35 && w.name === '牆', '後牆在 35mm 外', w);
  drag(10); ev("st.typed = '800'; stTipShow()"); ok(/會撞到牆：按 Enter 會停在頂到的位置（\+35 mm）/.test(tipTxt()), '打 800：提示會撞到牆、停在 +35', tipTxt());
  toasts.length = 0; ok(enter() === 'ok', '找到拉伸的 Enter 監聽器'); const p = part(Z.instanceId);
  ok(p.length === 1500 && near(p.pos[2] - p.length / 2, -1500), 'Enter：夾在牆面（長 1500，後端 z=-1500）', { L: p.length, back: p.pos[2] - p.length / 2 });
  ok(toasts.some(t => /前面有牆擋住，停在頂到的位置/.test(t)), '提示：前面有牆擋住', toasts.slice(-2));
  endSt();
  setupSt({ parts: [zrail(-1465, 0, 1000)] }); const id = ev('getCurrentItem().assemblyItems[0].instanceId'); grab(id, '0, 1000, -1460', 2, -1);
  ev('stSetDelta(800)'); ok(ev('st.delta') === 35 && ev('st.snapTo') === '牆', '底部列 +800：夾在 35、頂到牆'); endSt();
});
sc('1c 往上頂到樓板、往下頂到地板、樑、柱', () => {
  let S = stud(0, 0, 2400); setupSt({ parts: [S] }); ok(grab(S.instanceId, '0, 2395, 0', 1, 1), '直立料頂端往上拉');
  let r = drag(900); ok(r.delta === 200 && r.snapTo === '樓板', '往上拉 900：停在樓板底（+200）', r); endSt();
  S = stud(0, 0, 2400); setupSt({ parts: [S] }); ok(grab(S.instanceId, '0, 5, 0', 1, -1), '直立料底端往下拉');
  r = drag(300); ok(r.delta === 0, '底端已貼地板：往下拉不會穿進地板', r); r = drag(-200); ok(r.delta === -200, '往上縮短：可以', r); endSt();
  S = stud(0, 0, 1800, -1400); setupSt({ parts: [S], site: [{ id: 'beam', name: 'RC 樑', beam: 1, size: [4000, 500, 300], pos: [0, 2350, -1350] }] }); grab(S.instanceId, '0, 1795, -1400', 1, 1);
  r = drag(800); ok(r.delta === 300 && r.snapTo === '樑', '樑下的直立料往上拉 800：停在樑底', r); endSt();
  const R = rail(-1000, 0, 1000); setupSt({ parts: [R], site: [{ id: 'c', name: 'RC 柱', size: [400, 2600, 400], pos: [1400, 1300, 0] }] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  r = drag(1800); ok(r.delta === 1200 && r.snapTo === '柱', '往右拉過柱子：停在柱子', r); endSt();
});
sc('1d 不擋的情況：隱藏的現場物件、已經穿進去的牆、側向錯開、貼著地板平拉', () => {
  let R = rail(-1000, 1000, 1000); let it = setupSt({ parts: [R] }); ev("getCurrentItem().site.find(x => x.name === '房間・右牆').hide = true"); grab(R.instanceId, '995, 1000, 0', 0, 1);
  let r = drag(1800); ok(r.delta === 1800 && !r.snapTo, '右牆隱藏：不擋', r); endSt();
  R = rail(-1000, 2050, 1000); setupSt({ parts: [R] }); grab(R.instanceId, '2045, 1000, 0', 0, 1);
  r = drag(500); ok(r.delta === 500, '料已經插進右牆 50mm：那道牆不卡（不會被吸回去）', r); endSt();
  R = rail(-1000, 1000, 16.5); setupSt({ parts: [R] }); grab(R.instanceId, '995, 16.5, 0', 0, 1);
  ok(!ev('stWoodOf()') || ev('stWoodOf()').name === '牆', '貼著地板的料：地板不算前方障礙', ev('stWoodOf()'));
  r = drag(600); ok(r.delta === 600, '貼地平拉 600：照游標', r); endSt();
  R = rail(-1000, 1000, 1000, 0); setupSt({ parts: [R], room: false, site: [{ id: 'c', name: 'RC 柱', size: [400, 2600, 400], pos: [1400, 1300, 600] }] }); grab(R.instanceId, '995, 1000, 0', 0, 1);
  r = drag(800); ok(r.delta === 800, '柱子側向錯開：不擋', r); endSt();
});
sc('1e 料比牆近：先頂到料（119S 回歸）', () => {
  const R = rail(-1000, 0, 1000), S = stud(516.5, 0, 2400); setupSt({ parts: [R, S] }); grab(R.instanceId, '-5, 1000, 0', 0, 1);
  const r = drag(1900); ok(r.delta === 500 && r.snapTo === '旁邊的料', '中間有直立料：停在料', r);
  ev("st.typed = '1900'; stTipShow()"); ok(/會撞到旁邊的料/.test(tipTxt()), '打 1900：會撞到旁邊的料', tipTxt()); endSt();
});
// ── (2) 尺寸線端點不跟別的步驟的料走 ──
sc('2a 3-1 的尺寸線量在料的頂面；3-2 放板子貼在那個面上再移動 → 尺寸線不動', () => {
  const R = rail(-500, 500, 16.5, 0, 's1'), Lb = { id: 'L2', stepId: 's2', name: '夾板', w: 600, h: 12, d: 600, pos: [0, 39, 0], rot: [0, 0, 0], color: '#cccccc' };
  const it = newItem({ assemblySteps: [{ id: 's1', title: 'a' }, { id: 's2', title: 'b' }], assemblyItems: [R], extraLayers: [Lb],
    dims: [{ id: 'd1', stepId: 's1', a: [0, 33, 0], b: [0, 233, 0] }], notes: [{ id: 'n1', stepId: 's1', text: 'x', pos: [100, 33, 0] }],
    fasteners: [{ id: 'f1', stepId: 's1', type: 'screw', pos: [-100, 33, 0], n: [0, 1, 0] }] }); save(); M.renderAll(false);
  ev("appState.activeSubStepId = 's2'; pushUndoSnapshot('移動'); getCurrentItem().extraLayers[0].pos = [0, 39, -200]; saveLibraryToStorage()");
  let d = ev("getCurrentItem().dims[0]"), nt = ev("getCurrentItem().notes[0].pos"), f = ev("getCurrentItem().fasteners[0].pos");
  ok(JSON.stringify(d.a) === '[0,33,0]' && JSON.stringify(d.b) === '[0,233,0]', '後面步驟的板子移動：3-1 的尺寸線端點不動（原本跟著跑、200 變 17）', d);
  ok(JSON.stringify(nt) === '[100,33,0]' && JSON.stringify(f) === '[-100,33,0]', '備忘、固定點也不跟後面步驟的料', { nt, f });
  ev("appState.activeSubStepId = 's1'; pushUndoSnapshot('移動'); getCurrentItem().assemblyItems[0].pos = [0, 16.5, 300]; saveLibraryToStorage()");
  d = ev("getCurrentItem().dims[0]"); nt = ev("getCurrentItem().notes[0].pos"); f = ev("getCurrentItem().fasteners[0].pos");
  ok(JSON.stringify(d.a) === '[0,33,300]' && JSON.stringify(d.b) === '[0,233,0]', '同一步的料移動：端點照舊跟著走（回歸）', d);
  ok(JSON.stringify(nt) === '[100,33,300]' && JSON.stringify(f) === '[-100,33,300]', '備忘、固定點照舊跟著同一步的料', { nt, f });
});
sc('2b 早一步的料移動：後面步驟的尺寸線照舊跟著走', () => {
  const R = rail(-500, 500, 16.5, 0, 's1');
  newItem({ assemblySteps: [{ id: 's1', title: 'a' }, { id: 's2', title: 'b' }], assemblyItems: [R], dims: [{ id: 'd1', stepId: 's2', a: [0, 33, 0], b: [0, 233, 0] }] }); save(); M.renderAll(false);
  ev("appState.activeSubStepId = 's1'; pushUndoSnapshot('移動'); getCurrentItem().assemblyItems[0].pos = [0, 16.5, 300]; saveLibraryToStorage()");
  const d = ev("getCurrentItem().dims[0]"); ok(JSON.stringify(d.a) === '[0,33,300]', '3-2 量在 3-1 的料上：3-1 的料移動，端點跟著', d);
});
// ── (4) 選整組＋方向鍵：模數連動的橫撐一起動 ──
const snap = () => JSON.parse(ev("JSON.stringify({ w: getCurrentItem().assemblyItems.map(p => [p.instanceId, p.name, [...p.pos]]), l: getCurrentItem().extraLayers.map(l => [l.id, [...l.pos]]) })"));
function grpNudge(label, mk, axis, dv) {
  sc(label, () => {
    mk(); const it0 = snap(); ok(it0.w.length > 4, '產生了骨架', it0.w.length);
    const g = ev('grpOfPart(getCurrentItem(), { kind: "wood", id: getCurrentItem().modRules.find(r => (r.rails || []).length).rails[0] })'); ok(g.length >= it0.w.length - 1, '選整組選到整組', { g: g.length, all: it0.w.length });
    ev(`appState.selectedObjs = ${JSON.stringify(g)}`); toasts.length = 0; ev(`mrKeyTold = 0; nudgeSelectedObjects(${axis}, ${dv}); commitNudgeSession()`);
    const it1 = snap(), sel = new Set(g.map(r => r.id)), moved = it1.w.filter(([id, , p]) => { const o = it0.w.find(x => x[0] === id); return o && near(p[axis] - o[2][axis], dv) && [0, 1, 2].every(k => k === axis || near(p[k], o[2][k])); });
    ok(it1.w.length === it0.w.length, '件數不變', { before: it0.w.length, after: it1.w.length });
    ok(moved.length === it0.w.filter(x => sel.has(x[0])).length, `選取的料全部平移 ${dv}（含模數連動的橫撐）`, it1.w.filter(([id, n, p]) => sel.has(id) && !moved.some(m => m[0] === id)).map(x => x[1]));
    const key = (p) => p.map(v => Math.round(v * 10) / 10).join(','), want = new Set(it0.l.map(([, p]) => key(p.map((v, k) => k === axis ? v + dv : v)))), lm = it1.l.filter(([, p]) => want.has(key(p))); /* 面材會照規則重新產生（id 換新），用位置比 */
    ok(it1.l.length === it0.l.length && lm.length === it0.l.length, '面材一起平移', { n: it0.l.length, after: it1.l.length, moved: lm.length });
    ok(!toasts.some(t => /不能單獨移動|解除連動/.test(t)), '不再說模數連動不能動', toasts);
    // 只選一支橫撐（部分）：照舊鎖住
    const mid = ev('(() => { const r = getCurrentItem().modRules.find(r => (r.rails || []).length && (r.mids || []).length); return r && r.mids[0]; })()');
    if (mid) { const b = snap(); ev(`appState.selectedObjs = [{ kind: 'wood', id: '${mid}' }]`); toasts.length = 0; ev(`mrKeyTold = 0; nudgeSelectedObjects(${axis}, ${dv}); commitNudgeSession()`); const a = snap();
      ok(JSON.stringify(a.w.find(x => x[0] === mid)[2]) === JSON.stringify(b.w.find(x => x[0] === mid)[2]) && toasts.some(t => /解除連動/.test(t)), '只選一支連動橫撐：照舊不動、提示解除連動（回歸）', toasts); }
  });
}
grpNudge('4a 平放骨架（模數 450）選整組 Shift+→ 100', () => { newItem({ assemblySteps: [{ id: 's1', title: 'a' }] }); save(); M.renderAll(false); ev(`frameBuild(${JSON.stringify(H.plain(1800, 900))})`); }, 0, 100);
grpNudge('4b 房間天花依面材排 選整組 往後 10', () => { newItem({ site: H.room({ w: 4000, d: 3000, h: 2600 }), stock: H.STK() }); save(); M.renderAll(false); ev(`frameBuild(${JSON.stringify(H.ceil(2400))})`); }, 2, -10);
sc('1f 靜態：原始碼', () => {
  ok(html.includes('.concat(stSiteObs(item)); /* 120F'), '現場物件併進拉伸的障礙');
  ok(/\/\* ── 120F end ── \*\/\r?\n/.test(html) && html.split('121A end').length === 2, '120F 結尾標記、121A 在');
});

for (const [nm, f] of scs) { try { f(); } catch (e) { F++; console.log('✗ 例外', nm, e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); } }
ev('if (globalThis.__cr0) cpRay = globalThis.__cr0');
console.log(`t120F pass ${P} fail ${F}`);
process.exit(0);
