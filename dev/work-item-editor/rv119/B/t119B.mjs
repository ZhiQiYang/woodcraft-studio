// 119B 測試：第 1 部分照 h108 的抽法（頂層 `function 名字(`、本體縮排）測純函式；
// 第 2 部分用 rv117/int/h.mjs（整支模組在假 DOM 裡跑完，所有包裝層都生效）跑工具流程：開關、新增四種面、改數值、雷射、狀態條、手機小條、候選段查找
// 用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/B/t119B.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, nearV = (a, b, e = 1e-6) => a.length === b.length && a.every((v, i) => near(v, b[i], e));

/* ---------- 第 1 部分：純函式 ---------- */
const MODSRC = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8'), LN = MODSRC.replace(/\r/g, '').split('\n');
const fn = (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
const NAMES = ['dtRot', 'dtSolidOf', 'dtSolids', 'dtPlane', 'dtBasis', 'dtProj', 'mkL2W', 'mkW2L', 'mkOwner', 'dtAutoName', 'dtFromFace', 'dtFaceName', 'dtBoxSegs',
  'dtIsFlat', 'dtFieldOf', 'dtApplyVal', 'dtExtent', 'dtDefV', 'dtDefO', 'dtRect', 'dtLzGet', 'dtLzSet', 'dtLzPick', 'dtFaceOf', 'dtFinal', 'dtName', 'dtModeNow', 'dtSegDist', 'dtScrSeg', 'dtCands', 'dtRaySeg', 'dtFaceN'];
const env = { r10: v => Math.round(v * 10) / 10, isVec3: v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) };
const X = new Function(...Object.keys(env), NAMES.map(fn).join('\n') + `\nreturn { ${NAMES.join(', ')} };`)(...Object.values(env));
const sol = (k, o) => X.dtSolidOf(k, o);
const post = { instanceId: 'p1', name: '立柱 A', w: 27, h: 33, length: 2400, pos: [0, 1200, 0], rot: [0, 0, Math.PI / 2] };
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600, ox = 0) => { const T = 150, Xh = w / 2, Z = d / 2; return [bx('房間・地板', ox - Xh - T, -T, -Z - T, ox + Xh + T, 0, Z + T), bx('房間・後牆', ox - Xh - T, 0, -Z - T, ox + Xh + T, h, -Z), bx('房間・前牆', ox - Xh - T, 0, Z, ox + Xh + T, h, Z + T)].map(x => ({ ...x, room: 1 })); };

// dtFieldOf／dtIsFlat
ok(JSON.stringify(X.dtFieldOf({ ax: 'y', v: 1000 })) === '["離地高度",1000]' && X.dtFieldOf({ ax: 'x', v: 5 })[0] === 'X 位置' && X.dtFieldOf({ ax: 'z', v: 5 })[0] === 'Z 位置' && X.dtFieldOf({ ax: 'n', n: [1, 1, 0], v: 3, src: { k: 'wood', id: 'a', off: 12 } }).join() === '往外偏移,12', 'dtFieldOf 四種欄位名稱');
ok(X.dtIsFlat({ ax: 'y' }) && !X.dtIsFlat({ ax: 'x' }) && !X.dtIsFlat({ ax: 'z' }) && X.dtIsFlat({ ax: 'n', n: [0.1, 0.99, 0] }) && !X.dtIsFlat({ ax: 'n', n: [0.7, 0.7, 0] }), 'dtIsFlat：水平與接近水平的斜面');
// dtApplyVal
{ const d = { id: 'a', ax: 'y', v: 1000, laser: 1, o: [10, 1000, 20] }, n = X.dtApplyVal(d, 1234.56); ok(n.v === 1234.6 && nearV(n.o, [10, 1234.6, 20]) && n.id === 'a' && n.laser === 1 && d.v === 1000, 'dtApplyVal 水平：v 改、雷射點跟著投影、原物件不動', n); }
{ const N = [Math.SQRT1_2, Math.SQRT1_2, 0], d = { ax: 'n', n: N, v: 100, src: { k: 'wood', id: 'a', off: 10 } }, n = X.dtApplyVal(d, 30); ok(n.v === 120 && n.src.off === 30, 'dtApplyVal 斜面改偏移：平面沿法向平移相同距離', n); }
// dtDefV／dtDefO
{ const it = { assemblyItems: [{ ...post, pos: [1234, 1200, -567] }], extraLayers: [], site: room() }; ok(X.dtDefV(it, 'y') === 1000 && X.dtDefV(it, 'x') === 1230 && X.dtDefV(it, 'z') === -570, 'dtDefV：水平 1000、直立取結構中心取整到 10', [X.dtDefV(it, 'x'), X.dtDefV(it, 'z')]);
  const o = X.dtDefO(it, { ax: 'y', v: 900 }), o2 = X.dtDefO(it, { ax: 'x', v: 300 }); ok(nearV(o, [0, 900, 0]), 'dtDefO 水平：房間中心、高度＝面的高度', o); ok(nearV(o2, [300, 1000, 0]), 'dtDefO 直立：高度 1000、投影到面上', o2);
  const it2 = { assemblyItems: [{ ...post, pos: [400, 1200, 600] }], extraLayers: [], site: [] }; ok(nearV(X.dtDefO(it2, { ax: 'y', v: 50 }), [400, 50, 600]), '沒有房間就放在結構中心');
  ok(X.dtDefV({ assemblyItems: [], extraLayers: [], site: [] }, 'x') === 0 && nearV(X.dtDefO({ assemblyItems: [], extraLayers: [], site: [] }, { ax: 'z', v: 7 }), [0, 1000, 7]), '空工項的預設值'); }
// dtRect：盒子 8 角投影都在範圍內，四角都在面上
{ const box = { min: [-1000, 0, -800], max: [2000, 2600, 900] }; for (const d of [{ ax: 'y', v: 1200 }, { ax: 'x', v: 300 }, { ax: 'z', v: -50 }, { ax: 'n', n: [0.3, 0.8, 0.52].map((v, i, a) => v / Math.hypot(...a)), v: 900 }]) { const pl = X.dtPlane(d), r = X.dtRect(pl, box, 0); let inside = true; for (let q = 0; q < 8; q++) { const p = [q & 1 ? box.max[0] : box.min[0], q & 2 ? box.max[1] : box.min[1], q & 4 ? box.max[2] : box.min[2]], v = p.map((x, i) => x - r.O[i]), u = v[0] * r.U[0] + v[1] * r.U[1] + v[2] * r.U[2], w = v[0] * r.V[0] + v[1] * r.V[1] + v[2] * r.V[2]; if (u < r.u0 - 1e-6 || u > r.u1 + 1e-6 || w < r.v0 - 1e-6 || w > r.v1 + 1e-6) inside = false; } ok(inside && r.C.every(c => near(c[0] * pl.n[0] + c[1] * pl.n[1] + c[2] * pl.n[2], pl.c, 1e-6)), 'dtRect 範圍蓋住盒子、四角在面上 ' + d.ax); } }
// dtLzGet／dtLzSet 往返，雷射點一定在面上；直立面「沿面座標」照 dtBasis 的 U
for (const d of [{ ax: 'y', v: 1200 }, { ax: 'x', v: 300 }, { ax: 'z', v: -50 }, { ax: 'n', n: [0.6, 0, 0.8], v: 250 }, { ax: 'n', n: [0.6, 0.3, 0.74].map((v, i, a) => v / Math.hypot(...a)), v: 90 }, { ax: 'n', n: [0.1, 0.95, 0.2].map((v, i, a) => v / Math.hypot(...a)), v: 1500 }]) {
  const pl = X.dtPlane(d), o0 = X.dtProj(pl, [100, 800, -200]), o = X.dtLzSet(d, o0, 345.6, 1234.5), g = X.dtLzGet(d, o);
  ok(near(o[0] * pl.n[0] + o[1] * pl.n[1] + o[2] * pl.n[2], pl.c, 1e-6) && near(g[0], 345.6, 0.051) && near(g[1], 1234.5, 0.051), 'dtLzSet→dtLzGet 往返＋在面上 ' + d.ax + JSON.stringify(d.n || ''), { o, g });
}
ok(nearV(X.dtLzGet({ ax: 'x', v: 300 }, [300, 1000, 777]), [777, 1000]) && nearV(X.dtLzGet({ ax: 'z', v: 0 }, [55, 1000, 0]), [55, 1000]), '直立面 X＝沿 Z、Z 面＝沿 X（dtBasis 的 U）');
// dtLzPick：水平保留點到的 X、Z；直立只取沿面座標，高度沿用
ok(nearV(X.dtLzPick({ ax: 'y', v: 1000 }, [0, 1000, 0], [123, 0, 456]), [123, 1000, 456]), 'dtLzPick 水平：保留 X、Z，高度用面的');
ok(nearV(X.dtLzPick({ ax: 'x', v: 300 }, [300, 1350, 0], [290, 20, -640]), [300, 1350, -640]), 'dtLzPick 直立：只取沿面座標，高度沿用原本的');
ok(nearV(X.dtLzPick({ ax: 'z', v: -50 }, null, [800, 2400, -50]), [800, 1000, -50]), 'dtLzPick 直立沒有舊點：高度預設 1000');
// dtFaceOf：斜放的料，法向量有誤差也找得到正確的面，點吸到面上
{ const s = sol('wood', { ...post, pos: [10, 20, 30], rot: [0.3, 0.5, -0.2] }); let good = true; for (const f of ['+x', '-x', '+y', '-y', '+z', '-z']) { const N = X.dtFaceN(s, f), Pn = X.mkL2W(s, [f === '+x' ? 1000 : f === '-x' ? -1000 : 100, f === '+y' ? 16.5 : f === '-y' ? -16.5 : 3, f === '+z' ? 13.5 : f === '-z' ? -13.5 : 2]), r = X.dtFaceOf(s, N.map(v => v + 0.01), Pn.map(v => v + 0.2)); const l = X.mkW2L(s, r.P), i = 'xyz'.indexOf(f[1]); if (r.f !== f || !nearV(r.N, N, 1e-9) || !near(Math.abs(l[i]), s.h[i], 1e-6)) good = false; } ok(good, 'dtFaceOf：六個面都對、點在面上'); }
{ const s = sol('wood', post), r = X.dtFaceOf(s, [0, 1, 0], [3, 2400.3, 2]), d = X.dtFromFace(r.P, r.N, 20, { k: 'wood', id: 'p1' }); ok(r.f === '+x' && near(r.P[1], 2400, 1e-6) && d.ax === 'y' && d.v === 2420 && d.src.off === 20 && X.dtFaceName(s, r.f) === '頂面', '點一個面：直立柱頂面＋20 → 水平面 2420（吸附成 y）', { r, d }); }
// dtFinal
{ const it = { assemblyItems: [], extraLayers: [], site: room() }, d = X.dtFinal({ ax: 'n', n: [3, 4, 0], v: 100.04, src: { k: 'site', id: 'w', off: 1.26 }, laser: 1, o: [1000, 1000, 5] }, it); ok(nearV(d.n, [0.6, 0.8, 0]) && d.v === 100 && d.src.off === 1.3 && d.laser === 1 && near(d.o[0] * 0.6 + d.o[1] * 0.8, 100, 0.1) && d.o.every(v => near(v * 10, Math.round(v * 10), 1e-9)), 'dtFinal：n 正規化、v 與偏移取 0.1、雷射點投影回面上', d);
  const e = X.dtFinal({ ax: 'y', v: 1000, laser: 1 }, it); ok(nearV(e.o, [0, 1000, 0]), 'dtFinal：切雷射沒有點就放房間中心', e); }
// dtName／自動命名
{ const it = { assemblyItems: [post], extraLayers: [], site: [] }; ok(X.dtName(it, { ax: 'y', v: 1000 }) === '水平 1000' && X.dtName(it, { ax: 'x', v: 1200 }) === '前後向 X=1200' && X.dtName(it, { ax: 'z', v: -300 }) === '左右向 Z=-300' && X.dtName(it, { ax: 'y', v: 5, name: '一米線' }) === '一米線', 'dtName：自動命名與自訂名稱'); }
// dtModeNow：狀態條文字
{ const m = (o) => X.dtModeNow({ on: true, ...o }); ok(X.dtModeNow({ on: false }) === null, '工具沒開不接手狀態條');
  ok(m({ sub: 'idle' }).join('|') === 'rel|基準面／雷射|點線一下就彈墨線', '待命');
  ok(m({ sub: 'new', draft: { ax: 'y', v: 1 } }).join('|') === 'rel|新增水平面|打離地高度，Enter 確定', '輸入中（水平）');
  ok(m({ sub: 'new', draft: { ax: 'x', v: 1 } }).join('|') === 'rel|新增直立面|打 X 位置，Enter 確定' && m({ sub: 'new', draft: { ax: 'z', v: 1 } })[2] === '打 Z 位置，Enter 確定', '輸入中（直立面換成 X、Z 位置）');
  ok(m({ sub: 'face' }).join('|') === 'rel|基準面|點一個面（料、板、牆都可以）' && m({ sub: 'off' }).join('|') === 'rel|基準面|往外偏移幾 mm？Enter 確定（負數＝往裡面）' && m({ sub: 'laser' }).join('|') === 'rel|雷射|點一下放雷射的位置', '點表面、偏移、放雷射');
  ok(m({ sub: 'new', edit: 'a', draft: { ax: 'y', v: 1 } })[1] === '修改基準面', '修改中'); }
// 螢幕投影與候選
{ const r = X.dtSegDist(5, 5, 0, 0, 10, 0); ok(near(r.d, 5) && near(r.t, 0.5), 'dtSegDist 中段'); const r2 = X.dtSegDist(-3, 4, 0, 0, 10, 0); ok(near(r2.d, 5) && r2.t === 0, 'dtSegDist 端點外'); }
{ const cam = new THREE.PerspectiveCamera(45, 1.5, 10, 35000); cam.position.set(1700, 1450, 2100); cam.lookAt(0, 800, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const W = 900, H = 600, scr = (p) => { const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const A = [100, 900, -200], B = [-400, 700, 300], s = X.dtScrSeg(A, B, cam.matrixWorldInverse.elements, cam.projectionMatrix.elements, W, H, cam.near, true);
  ok(nearV(s.slice(0, 2), scr(A), 1e-6) && nearV(s.slice(2), scr(B), 1e-6), 'dtScrSeg 跟 THREE 的 project 一致', { s, a: scr(A), b: scr(B) });
  const behind = [3400, 2100, 4200], s2 = X.dtScrSeg(A, behind, cam.matrixWorldInverse.elements, cam.projectionMatrix.elements, W, H, cam.near, true); ok(!!s2 && s2.every(Number.isFinite) && nearV(s2.slice(0, 2), scr(A), 1e-6), '線段一端在相機後面：先在近裁面切掉', s2);
  ok(X.dtScrSeg([3400, 2100, 4200], [3500, 2000, 4300], cam.matrixWorldInverse.elements, cam.projectionMatrix.elements, W, H, cam.near, true) === null, '整段在相機後面：不算'); }
{ const L = [{ id: 'a', pr: 1, scr: [0, 0, 100, 0] }, { id: 'b', pr: 1, scr: [0, 3, 100, 3] }, { id: 'm', pr: 0, scr: [0, 7, 100, 7] }, { id: 'far', pr: 0, scr: [0, 30, 100, 30] }];
  const c = X.dtCands(L, 50, 2, 8); ok(c.map(x => x.id).join() === 'm,b,a', 'dtCands：容許範圍內，墨線優先，再比距離', c.map(x => x.id)); ok(X.dtCands(L, 50, 2, 0.5).length === 0, 'dtCands：超出容許範圍不算'); }
ok(near(X.dtRaySeg([5, 0, 10], [0, 0, -1], [0, 0, 0], [10, 0, 0]), 0.5) && X.dtRaySeg([50, 0, 10], [0, 0, -1], [0, 0, 0], [10, 0, 0]) === 1 && near(X.dtRaySeg([2, 5, 10], [0, -0.4472, -0.8944], [0, 0, 0], [10, 0, 0]), 0.2, 1e-4), 'dtRaySeg：射線與線段最近點');

/* ---------- 第 2 部分：整支模組（假 DOM）跑工具流程 ---------- */
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const html = () => String(ev('datumPanel.innerHTML'));
const setup = () => { const it = newItem({ site: H.room({ w: 4000, d: 3000 }) }); it.assemblyItems.push({ instanceId: 'p1', stepId: 's1', cutReqId: null, name: '立柱 A', w: 27, h: 33, length: 2400, pos: [0, 1200, 0], rot: [0, 0, Math.PI / 2], color: '#e09f3e' }); save(); M.renderAll(false); return it; };
sc('開啟、新增水平面', () => {
  setup(); ev('dtStart()');
  ok(DT.on && ev("modeNow()").join('|') === 'rel|基準面／雷射|點線一下就彈墨線' && ev('datumPanel.style.display') === 'flex', '開啟：狀態條＋面板');
  ok(html().includes('還沒有基準面。先按上面的『水平』試試看。') && html().includes('點線一下＝彈墨線'), '空清單文字');
  ev("dtNew('y')"); ok(DT.sub === 'new' && DT.draft.v === 1000 && ev('modeNow()')[1] === '新增水平面' && ev('typingDist()') === true, '按「水平」：預設 1000、打數字時數字鍵不切步驟');
  ok(ev('dtG.children.length') >= 3 && html().includes('data-dt-draft value="1000"'), '預覽：面＋交線；面板最上方編輯列');
  ev('dtSetField(1200)'); ev('dtCommit()'); const d = cur().datums?.[0];
  ok(cur().datums?.length === 1 && d.ax === 'y' && d.v === 1200 && !d.name && lastLabel() === '新增基準面' && DT.sub === 'idle', 'Enter／確定：存檔、復原標籤「新增基準面」', cur().datums);
  ok(DT.cnt.get(d.id) === 5 && DT.segs.length === 20 && html().includes('照到 5 個') && html().includes('value="水平 1200"'), '照到幾個（立柱＋四面牆）、自動命名', [DT.cnt.get(d.id), DT.segs.length]);
  const v = M.validateWorkItem(JSON.parse(JSON.stringify(cur()))).item; ok(JSON.stringify(v.datums) === JSON.stringify(cur().datums), '存檔白名單保留基準面', [v.datums, cur().datums]);
});
sc('直立面、打數字、Esc', () => {
  ev("dtNew('x')"); ok(DT.draft.ax === 'x' && DT.draft.v === 0 && ev('modeNow()').join('|') === 'rel|新增直立面|打 X 位置，Enter 確定', '直立・前後向：預設結構中心');
  DT.t0 = ev('dtFieldVal()'); DT.typed = '5'; ev('dtTypedUse()'); DT.typed = '50'; ev('dtTypedUse()'); ok(DT.draft.v === 50, '打數字即時預覽');
  ev('dtEsc()'); ok(DT.typed === '' && DT.draft.v === 0 && DT.sub === 'new', 'Esc 一次：取消打的字');
  ev('dtEsc()'); ok(DT.sub === 'idle' && !DT.draft && DT.on, 'Esc 兩次：取消新增');
  ev('dtEsc()'); ok(!DT.on && ev('datumPanel.style.display') === 'none', 'Esc 三次：結束工具');
  ev('dtStart()'); ok(DT.on, '再開');
});
sc('雷射', () => {
  toasts.length = 0; const d = cur().datums[0]; ev('dtModeSet(getCurrentItem().datums[0], true)');
  ok(d.laser === 1 && JSON.stringify(d.o) === '[0,1200,0]' && lastLabel() === '切換雷射' && DT.sub === 'laser' && DT.lz === d.id && ev('modeNow()')[1] === '雷射', '切成雷射：預設房間中心、等著點位置', d);
  ok(toasts.some(t => t === '雷射點在『立柱 A』裡面，這個物件先不算') && DT.cnt.get(d.id) === 4, '雷射點在料裡面：那支料先不算、提示', toasts);
  ok(DT.segs.length > 0 && DT.segs.every(g => g.w === 1 && g.dt === d.id), '雷射段（世界座標）可以點');
  ev('dtLaserCommit([500, 0, 300])'); ok(JSON.stringify(cur().datums[0].o) === '[500,1200,300]' && lastLabel() === '移動雷射' && DT.sub === 'idle' && DT.cnt.get(d.id) === 5, '放雷射：高度用面的、立柱也照到了', cur().datums[0]);
  ok(html().includes('data-dt-o="' + d.id + '" data-i="0" value="500"') && html().includes('data-dt-o="' + d.id + '" data-i="1" value="300"'), '雷射位置兩個數字框（X、Z）');
  const tot = DT.segs.reduce((a, g) => a + Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1], g.b[2] - g.a[2]), 0); ok(tot > 13000 && tot < 14000, '只照到第一個碰到的表面：可見總長約＝房間內周長', tot);
});
sc('點一個面＋偏移', () => {
  ev('dtFaceStart()'); ok(DT.sub === 'face' && ev('modeNow()')[2] === '點一個面（料、板、牆都可以）', '等著點面');
  ev("(() => { const s = mkOwner(getCurrentItem(), { k: 'wood', id: 'p1' }), r = dtFaceOf(s, [0, 1, 0], [3, 2400.3, 2]); DT.face = { P: r.P, N: r.N, src: { k: 'wood', id: 'p1' }, name: s.name, fname: dtFaceName(s, r.f) }; DT.sub = 'off'; DT.off = 0; dtSetField(0); })()");
  ok(DT.draft.ax === 'y' && DT.draft.v === 2400 && ev('modeNow()')[2] === '往外偏移幾 mm？Enter 確定（負數＝往裡面）', '點到柱頂面：預覽貼著面');
  ev('dtSetField(20)'); ok(DT.draft.v === 2420, '偏移 20');
  ev('dtCommit()'); const d = cur().datums[1]; ok(d && d.name === '貼『立柱 A』頂面 +20' && d.ax === 'y' && d.v === 2420 && d.src.k === 'wood' && d.src.off === 20, '自動命名「貼『立柱 A』頂面 +20」', d);
});
sc('改數值、隱藏、刪除、上限', () => {
  const d = cur().datums[0]; ev('dtEditStart(getCurrentItem().datums[0])'); ok(DT.sub === 'new' && DT.edit === d.id && ev('modeNow()')[1] === '修改基準面', '修改（手機的點數值）');
  ev('dtSetField(1300)'); ev('dtCommit()'); ok(cur().datums.length === 2 && cur().datums[0].id === d.id && cur().datums[0].v === 1300 && JSON.stringify(cur().datums[0].o) === '[500,1300,300]' && lastLabel() === '修改基準面', '修改：同一個基準面、雷射點跟著投影', cur().datums[0]);
  ev("dtChanged('隱藏基準面', () => { getCurrentItem().datums[1].hide = 1; })"); ok(DT.segs.every(g => g.dt !== cur().datums[1].id) && DT.cnt.has(cur().datums[1].id), '隱藏的基準面不畫、不能點，但還是算照到幾個');
  const L = cur().datums; for (let i = 0; i < 48; i++) L.push({ id: 'dtx' + i, ax: 'y', v: i }); toasts.length = 0; ev("dtNew('y')"); ok(DT.sub === 'idle' && toasts.includes('基準面最多 50 個'), '到上限：提示、不新增'); L.splice(2);
});
sc('手機小條', () => {
  ev("dtNew('y')"); let v = ev('dtTb()'); ok(v && v.sig.startsWith('dt|new') && v.html.includes('data-tbv="dtv"') && v.html.includes('<span class="tb-u">mm</span>') && v.html.includes('data-tb="dtmode" data-n="1"') && v.html.includes('data-tb="dtok"') && v.vals.dtv === 1000, '小條：離地高度 ±、mm、［基準面｜雷射］、確定', v && v.html);
  ev("dtTbVal('dtv', 1500)"); ok(DT.draft.v === 1500 && ev("dtTbGet('dtv')") === 1500, '小條改數值');
  ev('dtDraftLaser(true)'); v = ev('dtTb()'); ok(v.html.includes('雷射位置：點畫布上要放的地方') && v.html.includes('data-tb="dtx"'), '切雷射：多一列放雷射');
  DT.tbx = true; v = ev('dtTb()'); ok(v.html.includes('data-tbv="dto0"') && v.html.includes('data-tbv="dto1"'), '展開數字微調');
  ev("dtTbVal('dto0', 700)"); ok(DT.draft.o[0] === 700 && DT.draft.o[1] === 1500, '小條改雷射位置');
  ev('dtFaceStart()'); v = ev('dtTb()'); ok(v.sig === 'dt|face' && v.html.includes('先點要對齊的表面'), '點一個面：小條先提示');
  ev('dtCancel()');
});
sc('候選段查找（螢幕投影＋遮擋）', () => {
  const cam = ev('editCamera'), W = 800, Hh = 800; // 假 DOM 的 getBoundingClientRect：寬高 800、左上 0
  const shot = (pos) => { cam.position.set(...pos); cam.lookAt(0, 1300, 0); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
  const scr = (p) => { const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: 'mouse' }; };
  const segP = DT.segs.find(g => g.s.id === 'p1' && g.f === '+z'), mid = segP.A.map((v, i) => (v + segP.B[i]) / 2);
  shot([0, 1300, 900]); let c = ev('dtPick')(scr(mid)); ok(c && c.k === 'seg' && c.s.id === 'p1' && c.seg.f === '+z' && Math.hypot(...c.P.map((v, i) => v - mid[i])) < 3, '房間裡看：點得到立柱的雷射線', c && { k: c.k, id: c.s.id, f: c.f });
  ok(c && c.seg && c.seg.s && Array.isArray(c.seg.a) && c.seg.w === 1, '回傳的 seg 可以直接給 mkFromSeg');
  shot([0, 1300, 3000]); c = ev('dtPick')(scr(mid)); ok(c && c.s.id === 'p1' && c.seg && c.seg.f === '+z', '在前牆外面看（119E）：牆是半透明外殼不擋，點得到房間裡立柱的雷射線', c && { id: c.s.id, f: c.f });
  shot([0, 1300, 900]); ev('getCurrentItem().marks = [{ id: "mk1", stepId: "s1", own: { k: "wood", id: "p1" }, f: "+z", a: [103, -16.5, 13.5], b: [103, 16.5, 13.5], dm: [2400, 33, 27] }]');
  const mw = [0, 1303, 13.5]; c = ev('dtPick')(scr(mw)); ok(c && c.k === 'mark' && c.mark.id === 'mk1', '墨線優先於交線', c && c.k);
  ev('dtHiShow')(c); ok(ev('dtHiG.children.length') === 2, '候選段高亮'); ev('dtHiShow(null)'); ok(ev('dtHiG.children.length') === 0, '清掉高亮');
  ev('delete getCurrentItem().marks');
  ok(ev('dtPick')({ clientX: 5, clientY: 5, pointerType: 'mouse' }) === null, '空白處：沒有候選');
});
sc('框架接線', () => {
  const it = ev('buildCmdkItems()').find(x => x.label === '基準面／雷射'); ok(it && it.g === '工具' && it.run === ev('dtStart') && it.kw.includes('一米線'), 'Ctrl K 項目');
  const g = ev('KEY_SHEET').find(x => x[0] === '基準面／雷射'); ok(g && g[1][0][0] === 'L' && g[1].some(r => r[0] === 'Tab') && g[1].some(r => r[0] === 'Delete'), '快捷鍵一覽');
  ev('dtStart()'); ev('toSelectTool()'); ok(!DT.on, '回到選取（Esc／空白鍵／點狀態條）＝結束');
  ev('dtStart()'); ev("dtNew('y')"); A.editStep = 1; M.buildEditScene(false); ok(!DT.on && ev('dtG.children.length') === 0, '離開步驟 3：結束、不顯示');
  A.viewMode = 'overview'; ev('dtStart()'); ok(DT.on && A.viewMode === 'edit' && A.editStep === 3, '從別的畫面用 Ctrl K 開：先切到組裝');
  ok(ev('dtG.children.length') > 0, '工具開著：沒隱藏的基準面在步驟 3 顯示'); ev('dtEnd()'); ok(ev('dtG.children.length') > 0, '工具關了：基準面和雷射線還是在步驟 3 顯示');
  ok(H.errs.length === 0, '沒有未處理的錯誤', H.errs);
});
console.log(`t119B pass ${P} fail ${F}`);
process.exit(0);
