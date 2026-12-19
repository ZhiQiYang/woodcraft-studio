// 119I 測試：基準面／雷射第三批（laserVis 角度分桶、拖曳／移動雷射點即時重算、墨線粗線、每列選項：只在某一步、雷射範圍 fan、短記號 tick）
// 第 1 部分抽純函式直接測（照 h108 抽法）；laserVis 對照的是凍結的 119H 產物 rv119/I/pre119I.mjs（分桶前）
// 第 2 部分用 rv117/int/h.mjs（整支模組在假 DOM 裡跑完，所有包裝層都生效）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/I/t119I.mjs
import fs from 'fs';
import * as THREE from 'three';
import { NAMES as NAMES_A } from '../A/h119.mjs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, nearV = (a, b, e = 1e-6) => a.length === b.length && a.every((v, i) => near(v, b[i], e));
const J = (o) => JSON.stringify(o), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), total = (L) => L.reduce((s, v) => s + dist(v.a, v.b), 0);

/* ---------- 第 1 部分：純函式 ---------- */
const lines = (M) => M.replace(/\r/g, '').split('\n');
const fnOf = (LN) => (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
let uidN = 0;
const env = { THREE, r10: v => Math.round(v * 10) / 10, uid: p => `${p}_${++uidN}`, isFiniteNum: v => typeof v === 'number' && Number.isFinite(v), PALETTE: ['#e09f3e', '#5fa8d3', '#84a98c', '#e56b6f', '#9b5de5', '#f4a261'], sanitizeColor: (c, fb = '#d4a373') => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : fb };
const build = (src, names) => { const fn = fnOf(lines(src)), code = 'const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(isFiniteNum);\n' + names.map(fn).join('\n'), keys = Object.keys(env); return new Function(...keys, code + `\nreturn { ${names.join(', ')} };`)(...keys.map(k => env[k])); };
const MODSRC = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8'), PRESRC = fs.readFileSync(SP + 'rv119/I/pre119I.mjs', 'utf8');
const NEWN = ['dtFanClip', 'dtFanRays', 'dtFanHint', 'dtFaNorm', 'dtStepOk', 'dtSolidsMove', 'mkTicks', 'mkFatGeo', 'mkGeom', 'mkFatVS', 'mkFatFS'];
const X = build(MODSRC, [...NAMES_A, 'validateWorkItem', 'repairRefs', 'poseT', ...NEWN]), O = build(PRESRC, [...NAMES_A, 'validateWorkItem', 'repairRefs', 'poseT']);
const wood = (id, L, h, w, pos, rot = [0, 0, 0]) => ({ instanceId: id, name: id, length: L, h, w, pos, rot }), layer = (id, w, h, d, pos, rot = [0, 0, 0]) => ({ id, name: id, w, h, d, pos, rot }), site = (id, size, pos, room) => ({ id, name: id, size, pos, ...(room ? { room: 1 } : {}) });
const room = (W, D, H) => { const T = 150; return [site('房間・左牆', [T, H, D], [-W / 2 - T / 2, H / 2, 0], 1), site('房間・右牆', [T, H, D], [W / 2 + T / 2, H / 2, 0], 1), site('房間・後牆', [W + 2 * T, H, T], [0, H / 2, -D / 2 - T / 2], 1), site('房間・前牆', [W + 2 * T, H, T], [0, H / 2, D / 2 + T / 2], 1)]; };
let seed = 20261218; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * rnd();
const key = (v) => [v.k, v.id, v.f, ...v.a.map(x => x.toFixed(2)), ...v.b.map(x => x.toFixed(2))].join('|');

/* 1. 分桶版 laserVis 跟分桶前一模一樣（隨機場景：可見段數、每一段兩端、總長、照到幾個、被排除的物件） */
{
  let scenes = 0, segs = 0, worst = 0, bad = 0, msg = '';
  for (let gi = 0; gi < 80; gi++) {
    const nb = gi < 60 ? 30 : 250, kinds = ['wood', 'layer', 'site'], sol = [];
    for (let b = 0; b < nb; b++) {
      const k = kinds[Math.floor(rnd() * 3)], pos = [rr(-2500, 2500), rr(-300, 1800), rr(-2500, 2500)], dm = [rr(20, 1200), rr(15, 600), rr(15, 900)], rot = k === 'site' ? [0, 0, 0] : gi % 5 === 0 ? [0, 0, 0] : [rr(-3, 3), rr(-3, 3), rr(-3, 3)];
      sol.push(k === 'wood' ? X.dtSolidOf('wood', wood('w' + b, dm[0], dm[1], dm[2], pos, rot)) : k === 'layer' ? X.dtSolidOf('layer', layer('l' + b, dm[0], dm[1], dm[2], pos, rot)) : X.dtSolidOf('site', site('s' + b, dm, pos)));
    }
    if (gi % 3 === 0) sol.push(...room(6000, 6000, 2400).map(x => X.dtSolidOf('site', x)));
    const ty = gi % 4, d = ty === 0 ? { ax: 'y', v: rr(0, 1200) } : ty === 1 ? { ax: 'x', v: rr(-500, 500) } : ty === 2 ? { ax: 'z', v: rr(-500, 500) } : { ax: 'n', n: [rr(-1, 1), rr(-1, 1), rr(-1, 1)], v: rr(-300, 300) };
    const pl = X.dtPlane(d), o = [rr(-600, 600), rr(300, 1200), rr(-600, 600)], min = gi % 2 ? 0.5 : 0;
    const a = O.laserVis(pl, o, sol, null, { min }), b = X.laserVis(pl, o, sol, null, { min }), A = a.vis.map(key).sort(), B = b.vis.map(key).sort();
    scenes++; segs += a.vis.length;
    const same = a.vis.length === b.vis.length && a.n === b.n && J(a.inside) === J(b.inside) && near(total(a.vis), total(b.vis), 0.5);
    let md = 0; if (same) { const sa = [...a.vis].sort((p, q) => key(p) < key(q) ? -1 : 1), sb = [...b.vis].sort((p, q) => key(p) < key(q) ? -1 : 1); sa.forEach((v, i) => { const w = sb[i]; md = Math.max(md, v.id === w.id && v.f === w.f ? Math.max(dist(v.a, w.a), dist(v.b, w.b)) : Infinity); }); }
    worst = Math.max(worst, md); if (!same || md >= 0.5) { bad++; if (!msg) msg = J([gi, a.vis.length, b.vis.length, a.n, b.n, md]); }
    if (gi % 10 === 0) { const c1 = X.laserVis(pl, o, sol, null, { min, nb: 1 }), c7 = X.laserVis(pl, o, sol, null, { min, nb: 7 }), c4k = X.laserVis(pl, o, sol, null, { min, nb: 4096 }); ok(J(c1.vis.map(key).sort()) === J(B) && J(c7.vis.map(key).sort()) === J(B) && J(c4k.vis.map(key).sort()) === J(B), '1 桶數不同（1、7、4096）結果都一樣', gi); }
  }
  ok(bad === 0, `1 分桶版跟分桶前一致：${scenes} 個隨機場景、${segs} 段，每段兩端誤差 <0.5mm（最大 ${worst.toExponential(2)}mm）`, msg);
  console.log(`  對照：${scenes} 個場景、${segs} 段，每段兩端最大誤差 ${worst.toExponential(2)}mm`);
}
/* 2. 效能：1000 支料，laserVis <30ms（node，先暖身再取中位數） */
{
  const t = (f) => { const a = performance.now(); f(); return performance.now() - a; }, med = (L) => [...L].sort((a, b) => a - b)[Math.floor(L.length / 2)], pl = X.dtPlane({ ax: 'y', v: 1000 });
  const P1 = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 25; j++) P1.push(X.dtSolidOf('wood', wood('p' + i + '_' + j, 2400, 33, 27, [i * 150 - 3000 + (j % 2) * 40, 1200, j * 160 - 2000], [0, (i * 7 + j) * 0.1, Math.PI / 2])));
  const S1 = [...P1, ...room(8000, 6000, 2400).map(x => X.dtSolidOf('site', x))];
  const P2 = []; for (let i = 0; i < 1000; i++) P2.push(X.dtSolidOf('wood', wood('g' + i, 2400, 33, 27, [-9000 + (i % 40) * 450 + rr(0, 100), 1200, -9000 + Math.floor(i / 40) * 600 + rr(0, 100)], [rr(0, 0.6), rr(0, 3), Math.PI / 2 + rr(0, 0.4)])));
  const S2 = [...P2, ...room(20000, 20000, 2600).map(x => X.dtSolidOf('site', x))];
  for (const [nm, S, o] of [['密排 1000 支（跟 t119A 同一組）', S1, [15, 1000, 75]], ['大房間 1000 支斜放', S2, [13, 1000, 7]]]) {
    let r; for (let k = 0; k < 3; k++) { X.laserVis(pl, o, S); O.laserVis(pl, o, S); }
    const tn = med(Array.from({ length: 9 }, () => t(() => { r = X.laserVis(pl, o, S); }))), to = med(Array.from({ length: 9 }, () => t(() => O.laserVis(pl, o, S))));
    ok(tn < 30 && r.n > 20, `2 效能：${nm} laserVis <30ms`, `${tn.toFixed(2)}ms`);
    console.log(`  效能（${nm}）：分桶 ${tn.toFixed(2)}ms、分桶前 ${to.toFixed(2)}ms，照到 ${r.n} 個、${r.vis.length} 段`);
  }
}
/* 3. 雷射扇形 fan：只留朝向左右各 fan/2 度以內的線 */
{
  const S = room(4000, 3000, 2400).map(x => X.dtSolidOf('site', x)), pl = X.dtPlane({ ax: 'y', v: 1000 }), o = [0, 1000, 0], r = X.laserVis(pl, o, S);
  ok(near(total(r.vis), 14000, 0.5), '3（前提）360° 打一圈＝房間內周長 14000');
  ok(X.dtFanClip(pl, o, r, 360, 0) === r && X.dtFanClip(pl, o, r, 0, 0) === r, '3 360°（或沒設）：不裁，原物件');
  const f90 = X.dtFanClip(pl, o, r, 90, 0); ok(near(total(f90.vis), 3000 + 500 + 500, 0.5) && f90.n === 3, '3 90° 朝 0°（右）：右牆 3000＋前後牆各 500，照到 3 個', [total(f90.vis), f90.n]);
  ok(f90.vis.every(v => [v.a, v.b].every(p => p[0] >= Math.abs(p[2]) - 0.01)), '3 90°：留下的線都在 ±45° 以內');
  const f180 = X.dtFanClip(pl, o, r, 180, 90); ok(near(total(f180.vis), 4000 + 1500 + 1500, 0.5) && f180.vis.every(v => v.a[2] >= -0.01 && v.b[2] >= -0.01), '3 180° 朝 90°（前）：前牆 4000＋左右牆各 1500，都在前半邊', total(f180.vis));
  const f45 = X.dtFanClip(pl, o, r, 90, 45); ok(near(total(f45.vis), 1500 + 2000, 0.5), '3 90° 朝 45°：右牆前半 1500＋前牆右半 2000', total(f45.vis));
  const fw = X.dtFanClip(pl, o, r, 90, 405); ok(near(total(fw.vis), total(f45.vis), 1e-6), '3 朝向 405°＝45°');
  ok(f90.vis.every(v => v.s && v.id && v.f && v.w === 1), '3 裁過的段保留 s、id、f、w（mkFromSeg 可以直接用）');
  const dl = X.dtLaser({ ax: 'y', v: 1000, laser: 1, fan: 90 }, S, o), dl2 = X.dtLaser({ ax: 'y', v: 1000, laser: 1, fan: 90, fa: 45 }, S, o), dl3 = X.dtLaser({ ax: 'y', v: 1000, laser: 1 }, S, o);
  ok(near(total(dl.vis), 4000, 0.5) && near(total(dl2.vis), 3500, 0.5) && near(total(dl3.vis), 14000, 0.5), 'dtLaser：扇形設定進快取簽章，結果跟著變', [total(dl.vis), total(dl2.vis), total(dl3.vis)]);
  const R = X.dtFanRays(pl, o, 90, 0, 450); ok(R.length === 28 && nearV(R[0], [0, 1000, 0]) && nearV(R[1], [450 * Math.SQRT1_2, 1000, -450 * Math.SQRT1_2]) && nearV(R[3], [450 * Math.SQRT1_2, 1000, 450 * Math.SQRT1_2]), 'dtFanRays：兩條邊界線＋弧', R.slice(0, 4));
  ok(X.dtFanHint({ ax: 'y', v: 0 }) === '0°＝朝右、90°＝朝前、180°＝朝左、270°＝朝後' && X.dtFanHint({ ax: 'x', v: 0 }) === '0°＝朝前、90°＝朝上、180°＝朝後、270°＝朝下' && X.dtFanHint({ ax: 'z', v: 0 }) === '0°＝朝右、90°＝朝上、180°＝朝左、270°＝朝下', 'dtFanHint：朝向說明', [X.dtFanHint({ ax: 'y', v: 0 }), X.dtFanHint({ ax: 'x', v: 0 })]);
  ok(X.dtFaNorm(-45) === 315 && X.dtFaNorm(720) === 0 && X.dtFaNorm(359.97) === 0 && X.dtFaNorm(90.04) === 90, 'dtFaNorm：0–360、取到 0.1 度');
}
/* 4. 白名單：step、fan、fa、tick 只在非預設值時寫入；舊資料輸出不變 */
{
  const base = { id: 'd1', ax: 'y', v: 1000 };
  ok(J(X.dtClean([base])) === J([base]) && J(X.dtClean([base])) === J(O.dtClean([base])), '4 沒有選項：跟分桶前一樣，沒有新鍵');
  ok(J(X.dtClean([{ ...base, laser: 1, o: [0, 1000, 0], hide: 1, step: 's2', fan: 90, fa: -30, tick: 1 }])) === J([{ id: 'd1', ax: 'y', v: 1000, laser: 1, o: [0, 1000, 0], hide: 1, step: 's2', fan: 90, fa: 330, tick: 1 }]), '4 四個選項都留著（fa 換成 0–360）');
  const drop = X.dtClean([{ ...base, step: '', fan: 360, fa: 0, tick: 0 }, { ...base, id: 'd2', step: 3, fan: 45, fa: 720 }, { ...base, id: 'd3', step: 'x'.repeat(81), fan: '90', fa: NaN, tick: false }, { ...base, id: 'd4', fa: 359.97 }]);
  ok(drop.every(d => !('step' in d) && !('fan' in d) && !('fa' in d) && !('tick' in d)), '4 預設值、不合法的值都不寫（fan 只收 90、180）', drop);
  const rich = () => ({ id: 'I9', name: 't', rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 3 }], cutRequests: [{ id: 'c', rawId: 'r', name: '主骨', targetLength: 1200, qty: 1 }], assemblySteps: [{ id: 's1', title: '一' }, { id: 's2', title: '二' }], assemblyItems: [{ instanceId: 'i1', stepId: 's1', cutReqId: 'c', name: '主骨', w: 27, h: 33, length: 1200, pos: [0, 900, 0], rot: [0, 0, 0], color: '#e09f3e' }], fasteners: [], extraLayers: [], site: [], datums: [{ id: 'd1', ax: 'y', v: 900 }, { id: 'd2', ax: 'x', v: 0, laser: 1, o: [0, 1000, 0] }], marks: [{ id: 'mk1', stepId: 's1', own: { k: 'wood', id: 'i1' }, f: '+z', a: [-100, 0, 13.5], b: [100, 0, 13.5], dm: [1200, 33, 27], dt: 'd1' }] });
  const vn = X.validateWorkItem(rich()), vo = O.validateWorkItem(rich());
  ok(vn.ok !== false && vn.item && vn.item.datums.length === 2 && J(vn) === J(vo), '4 validateWorkItem：沒有新選項的工項，輸出跟分桶前逐字相同', vn);
  const r2 = rich(); Object.assign(r2.datums[1], { step: 's2', fan: 180, fa: 90, tick: 1 }); const v2 = X.validateWorkItem(r2).item.datums[1];
  ok(v2.step === 's2' && v2.fan === 180 && v2.fa === 90 && v2.tick === 1, '4 validateWorkItem：有選項的往返一次都留著', v2);
  ok(J(X.validateWorkItem(JSON.parse(J(X.validateWorkItem(r2).item))).item) === J(X.validateWorkItem(r2).item), '4 再往返一次不變');
}
/* 5. 只在某一步顯示、拖曳時換姿態 */
{
  const it = { assemblySteps: [{ id: 's1' }, { id: 's2' }] };
  ok(X.dtStepOk(it, { ax: 'y', v: 0 }, 's1') && X.dtStepOk(it, { step: 's2' }, 's2') && !X.dtStepOk(it, { step: 's2' }, 's1') && X.dtStepOk(it, { step: 'gone' }, 's1'), 'dtStepOk：沒設＝所有步驟；設了只在那一步；那一步被刪掉＝所有步驟');
  const a = X.dtSolidOf('wood', wood('a', 1000, 33, 27, [0, 900, 0])), b = X.dtSolidOf('wood', wood('b', 1000, 33, 27, [0, 900, 500])), w = X.dtSolidOf('site', site('w', [100, 100, 100], [0, 50, 0])), base = [a, b, w];
  ok(X.dtSolidsMove(base, new Map()) === base && X.dtSolidsMove(base, null) === base, 'dtSolidsMove：沒有拖動的就原樣');
  const mv = X.dtSolidsMove(base, new Map([['wood:a', { pos: [300, 900, 0], rot: [0, Math.PI / 2, 0] }], ['site:w', { pos: [9, 9, 9], rot: [0, 0, 0] }]]));
  ok(mv[1] === b && mv[2] === w && J(mv[0].pos) === '[300,900,0]' && nearV(mv[0].R, X.dtRot([0, Math.PI / 2, 0])) && J(a.pos) === '[0,900,0]' && mv[0].dm === a.dm, 'dtSolidsMove：只換被拖的料（R 重算、不改原本的物件），現場物件不動', mv[0]);
  const pl = X.dtPlane({ ax: 'y', v: 900 }), L0 = X.dtBoxSegs(pl, mv[0]).map(g => X.mkL2W(mv[0], g.a)); ok(L0.length && L0.every(p => near(p[1], 900, 1e-6) && Math.abs(p[0] - 300) <= 13.5 + 1e-6), 'dtSolidsMove：交線跟著新位置（轉 90° 後料沿 Z 放）', L0);
}
/* 6. 墨線粗線、短記號（幾何） */
{
  const G = X.mkFatGeo([[0, 0, 0], [10, 0, 0], [0, 5, 0], [0, 5, 9]]);
  ok(G.n === 2 && G.pos.length === 36 && G.oth.length === 36 && G.side.length === 12, 'mkFatGeo：每段 6 個頂點');
  ok(J([...G.side.slice(0, 6)]) === '[-1,1,-1,-1,-1,1]' && J([...G.pos.slice(0, 9)]) === '[0,0,0,0,0,0,10,0,0]' && J([...G.oth.slice(0, 9)]) === '[10,0,0,10,0,0,0,0,0]' && J([...G.pos.slice(18, 21)]) === '[0,5,0]' && J([...G.oth.slice(33, 36)]) === '[0,5,0]', 'mkFatGeo：position＝這一端、other＝另一端，另一端的 side 反號（兩邊推到同一側）');
  const vs = X.mkFatVS(), fs2 = X.mkFatFS(); ok(vs.includes('attribute vec3 other;') && vs.includes('attribute float side;') && vs.includes('#include <clipping_planes_vertex>') && vs.includes('vec4 mvPosition = a;') && fs2.includes('#include <clipping_planes_fragment>') && (vs.match(/\{/g) || []).length === (vs.match(/\}/g) || []).length, 'mkFatVS／FS：螢幕寬度、近裁面、剖面裁切都在');
  const m = { f: '+z', a: [-300, 0, 13.5], b: [300, 0, 13.5] }, h = [600, 16.5, 13.5], g = X.mkGeom(m, h, 3, 0.15, 0.3), T = X.mkTicks(m, g, h, 20);
  ok(T.length === 2 && T.every(([p, q]) => near(p[2], 13.5) && near(q[2], 13.5) && near(Math.abs(p[1] - q[1]), 33) && near(p[0], q[0])) && near(T[0][0][0], -300) && near(T[1][0][0], 300), 'mkTicks：兩頭各一條，跟墨線垂直、貼在面上，裁在面裡（面寬 33 → 長 33）', T);
  const m2 = { f: '+y', a: [-500, 16.5, -100], b: [500, 16.5, 100] }, h2 = [600, 16.5, 400], T2 = X.mkTicks(m2, X.mkGeom(m2, h2, 3, 0.15, 0.3), h2, 20), u = [1000, 0, 200];
  ok(T2.length === 2 && T2.every(([p, q]) => near(dist(p, q), 40, 1e-6) && near((q[0] - p[0]) * u[0] + (q[2] - p[2]) * u[2], 0, 1e-6) && near(p[1], 16.5)), 'mkTicks：斜的墨線，短記號長 40、垂直', T2);
  const m3 = { f: '+z', a: [-600, -16.5, 13.5], b: [600, -16.5, 13.5] }, T3 = X.mkTicks(m3, X.mkGeom(m3, h, 3, 0, 0), h, 20); ok(T3.length === 2 && T3.every(([p, q]) => near(Math.min(p[1], q[1]), -16.5) && near(Math.max(p[1], q[1]), 3.5)), 'mkTicks：墨線在面邊上，短記號只畫在面裡那一半', T3);
}

/* ---------- 第 2 部分：整支模組（假 DOM） ---------- */
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const undo = () => M.performUndo();
const wd = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const segOf = (id, f, dt) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f) && (!dt || g.dt === dt));
const cam = ev('editCamera'), W = 800, Hh = 800;
ev('editRenderer.domElement = editRenderer.domElement'); const CV = ev('editRenderer.domElement');
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p, pt = 'mouse', x = {}) => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: pt, buttons: 0, button: 0, target: CV, ...x }; };
const meshOf = (g, id) => g.children.find(c => c.userData && c.userData.kind === 'wood' && c.userData.id === id);
const fatOf = (g) => g.children.filter(c => c.userData && c.userData.mark).flatMap(x => x.children.filter(c => c.userData && c.userData.fat));
const RQ = []; const rafOn = () => { RQ.length = 0; globalThis.requestAnimationFrame = (cb) => { RQ.push(cb); return RQ.length; }; }, rafOff = () => { globalThis.requestAnimationFrame = () => 0; }, rafRun = () => { const L = RQ.splice(0); L.forEach(f => { try { f(performance.now()); } catch (e) { ok(false, 'rAF 回呼例外', String(e)); } }); return L.length; };
const setup = (laser) => {
  const it = newItem({ site: H.room({ w: 4000, d: 3000 }), assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wd('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wd('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(900)'); if (laser) ev('dtDraftLaser(true)'); ev('dtCommit()'); return it;
};
const visLen = (id, f) => DT.segs.filter(g => (!id || g.s.id === id) && (!f || g.f === f)).reduce((s, g) => s + dist(g.A, g.B), 0);

sc('墨線粗線（螢幕寬 2.5px）', () => {
  setup(false); shot([300, 1300, 500], [0, 900, -1000]);
  const g = segOf('p2', '+z'); ev('mkSnap')({ k: 'seg', seg: { ...g }, s: g.s, f: g.f, A: g.A, B: g.B }); M.renderAll(false);
  const F1 = fatOf(M.editContentGroup); ok(F1.length === 1, '每條（同一支料同一種顏色）墨線多一個粗線 Mesh', F1.length);
  const f = F1[0], mt = f.material;
  ok(mt.type === 'ShaderMaterial' && mt.uniforms.lw.value === 2.5 && mt.transparent && mt.depthWrite === false && mt.polygonOffset && mt.polygonOffsetFactor === -4 && mt.clipping === true, '粗線：ShaderMaterial、寬 2.5px、不寫深度、polygonOffset(−4)、可以被剖面切', { lw: mt.uniforms.lw.value });
  ok(f.geometry.attributes.position.count === 6 && f.geometry.attributes.other.count === 6 && f.geometry.attributes.side.count === 6, '粗線：一條墨線 6 個頂點');
  const ln = f.parent.children.find(c => c.isLine), pa = new THREE.Vector3().fromBufferAttribute(ln.geometry.attributes.position, 0), pf = new THREE.Vector3().fromBufferAttribute(f.geometry.attributes.position, 0), pf2 = new THREE.Vector3().fromBufferAttribute(f.geometry.attributes.position, 2);
  ok(ln && (pa.distanceTo(pf) < 1e-6 || pa.distanceTo(pf2) < 1e-6), '粗線跟原本的 1px 線同一條（墊高 0.3mm）；1px 線、3mm 細帶都還在', [pa, pf]);
  ok(f.parent.children.some(c => c.isMesh && !c.userData.fat && c.material.type === 'MeshBasicMaterial'), '3mm 細帶（貼面）還在');
  const hits = []; f.raycast(new THREE.Raycaster(), hits); ok(hits.length === 0 && f.frustumCulled === false, '粗線點不到、不會被視錐剔除');
  const fake = { getViewport: (v) => v.set(0, 0, 640, 480) }; mt.uniformsNeedUpdate = false; f.onBeforeRender(fake); ok(mt.uniforms.res.value.x === 640 && mt.uniforms.res.value.y === 480 && mt.uniformsNeedUpdate === true, '畫之前取畫布大小（換算 2.5px）', mt.uniforms.res.value);
  const own = meshOf(M.editContentGroup, 'p2'); own.position.x += 250; M.editContentGroup.updateMatrixWorld(true); const w0 = pf.clone().applyMatrix4(f.matrixWorld), w1 = pf.clone().applyMatrix4(own.matrixWorld); ok(w0.distanceTo(w1) < 1e-6 && near(w0.x, pf.x + own.position.x, 1e-6), '粗線跟著料走（料移 250，粗線的世界位置＝料的 matrixWorld）', [w0, w1]); own.position.x -= 250;
  const box0 = ev('computeGroupBounds')(M.editContentGroup); const it = cur(), mk = it.marks; it.marks = []; M.renderAll(false); const box1 = ev('computeGroupBounds')(M.editContentGroup); it.marks = mk; M.renderAll(false);
  ok(J(box0) === J(box1), '包圍盒不受墨線影響', [box0, box1]);
  ok(!M.editContentGroup.children.some(c => c.userData && c.userData.kind === 'wood' && c.children.some(x => x.userData && x.userData.fat)), '粗線不放進料裡（陣列預覽、bdGhost 複製料時不會帶到）');
  const card = new THREE.Group(); ev('populateNodeObjects')(card, it, 's1', {}); ok(fatOf(card).length === 1, '流程卡片也有粗線');
  ev('viewFx.cut = 0.5'); const card2 = new THREE.Group(); ev('populateNodeObjects')(card2, it, 's1', {}); const fc = fatOf(card2)[0]; ok(fc && fc.material.clippingPlanes && fc.material.clippingPlanes.length === 1, '卡片剖面：粗線一起被切', fc && fc.material.clippingPlanes); ev('viewFx.cut = 0');
  it.marks[0].stepId = 's1'; A.activeSubStepId = 's2'; it.marks.push({ ...it.marks[0], id: 'mkS2', stepId: 's2', a: [-100, 0, 13.5], b: [100, 0, 13.5] }); save(); const card3 = new THREE.Group(); ev('populateNodeObjects')(card3, it, 's2', { dimPrev: true }); const F3 = fatOf(card3);
  ok(F3.length === 2 && F3.some(x => near(x.material.uniforms.opacity.value, 0.45)) && F3.some(x => x.material.uniforms.opacity.value === 1), '對比前一步（dimPrev）：不是這一步的粗線變淡', F3.map(x => x.material.uniforms.opacity.value));
  it.marks.pop(); A.activeSubStepId = 's1'; save(); M.renderAll(false);
});
sc('短記號 tick（每列選項）', () => {
  const it = cur(), d0 = it.datums[0], n0 = it.marks.length; ok(n0 === 1 && it.marks[0].dt === d0.id, '（前提）一條從這個面彈的墨線');
  ok(ev('dtOptAct')('tick', d0.id, '1') === true && d0.tick === 1 && lastLabel() === '修改基準面', '開短記號：存檔、可復原');
  const f = fatOf(M.editContentGroup)[0]; ok(f && f.geometry.attributes.position.count === 18, '粗線多兩段短記號（6→18 個頂點）', f && f.geometry.attributes.position.count);
  const band = f.parent.children.find(c => c.isMesh && !c.userData.fat); ok(band.geometry.attributes.position.count === 18, '3mm 細帶也多兩段');
  ok(ev('dtOptAct')('tick', d0.id, '1') === false, '已經開了再按：不動');
  undo(); M.renderAll(false); ok(!cur().datums[0].tick && fatOf(M.editContentGroup)[0].geometry.attributes.position.count === 6, 'undo：短記號拿掉');
  cur().marks[0].dt = 'other'; ev('dtOptAct')('tick', d0.id, '1'); ok(fatOf(M.editContentGroup)[0].geometry.attributes.position.count === 6, '別的面彈的墨線不加短記號'); cur().marks[0].dt = d0.id; ev('dtOptAct')('tick', d0.id, '0'); ok(!cur().datums[0].tick, '關掉');
});
sc('面板「⋯」選項：只在某一步、雷射範圍、朝向', () => {
  const it = cur(), d0 = it.datums[0];
  let html = ev('dtPanelHtml')(it); ok(html.includes(`data-dt="opt" data-id="${d0.id}"`) && html.includes('>⋯</button>') && !html.includes('dt-opt"'), '每列有「⋯」，沒展開時不顯示選項');
  ev('dtOptAct')('opt', d0.id); html = ev('dtPanelHtml')(it); ok(DT.opt === d0.id && html.includes('class="dt-opt"') && html.includes('顯示在') && html.includes('<option value="">所有步驟</option>') && html.includes('只在 3-2 補強') && html.includes('兩頭短記號') && !html.includes('data-dt="fan"'), '展開：顯示在哪一步、兩頭短記號（基準面模式沒有雷射範圍）', html.slice(html.indexOf('dt-opt'), html.indexOf('dt-opt') + 400));
  ok(segOf('p2', '+z', d0.id), '（前提）步驟 3-1 看得到這個面');
  ok(ev('dtOptAct')('step', d0.id, 's2') === true && d0.step === 's2' && lastLabel() === '修改基準面', '設成只在 3-2：存檔、可復原');
  ok(!DT.segs.some(g => g.dt === d0.id) && ev('dtPanelHtml')(it).includes('只在 3-2 顯示（這一步看不到）'), '在 3-1：不畫、點不到，列上寫「只在 3-2 顯示（這一步看不到）」');
  A.activeSubStepId = 's2'; M.renderAll(false); ok(DT.segs.some(g => g.dt === d0.id) && ev('dtPanelHtml')(it).includes('只在 3-2 顯示</div>'), '切到 3-2：畫出來');
  ok(ev('dtOptAct')('step', d0.id, 'nope') === false && d0.step === 's2', '不存在的步驟：不接受');
  ev("subMergeDel109('s2', 's1')"); ok(cur().assemblySteps.length === 1 && cur().datums[0].step === 's1', '3-2 合併到 3-1：「只在 3-2」跟著搬到 3-1（跟墨線一樣）', cur().datums[0]);
  undo(); M.renderAll(false); ok(cur().assemblySteps.length === 2 && cur().datums[0].step === 's2', 'undo：步驟和設定都回來');
  ev('dtOptAct')('step', cur().datums[0].id, ''); ok(!('step' in cur().datums[0]), '改回所有步驟：鍵拿掉'); A.activeSubStepId = 's1'; M.renderAll(false);
  const d1 = cur().datums[0]; ev('dtModeSet')(d1, true); ev('dtCancel()'); html = ev('dtPanelHtml')(cur()); ok(d1.laser && html.includes('雷射範圍') && html.includes('data-dt="fan"') && html.includes('data-v="360" class="on">360°') && !html.includes('朝向'), '雷射模式：雷射範圍［90°］［180°］［360°］，預設 360');
  const tot0 = visLen(null); ok(ev('dtOptAct')('fan', d1.id, '90') === true && d1.fan === 90 && lastLabel() === '修改基準面', '選 90°');
  html = ev('dtPanelHtml')(cur()); ok(html.includes('朝向') && html.includes(`data-dt-fa="${d1.id}"`) && html.includes('0°＝朝右、90°＝朝前、180°＝朝左、270°＝朝後'), '有扇形時多「朝向」和說明');
  const tot1 = visLen(null); ok(tot1 > 0 && tot1 < tot0 && DT.segs.every(g => { const o = d1.o; return [g.A, g.B].every(p => p[0] - o[0] >= Math.abs(p[2] - o[2]) - 0.5); }), '90° 朝右：只剩那個範圍內的雷射線（可以點的段也一樣）', [tot0, tot1]);
  ok(ev('dtG.children').some(c => c.isLineSegments && c.material.depthTest === false && c.geometry.attributes.position.count === 28), '雷射儀旁畫出扇形範圍');
  ev('dtOptAct')('fa', d1.id, '-90'); ok(d1.fa === 270 && DT.segs.every(g => [g.A, g.B].every(p => d1.o[2] - p[2] >= Math.abs(p[0] - d1.o[0]) - 0.5)), '朝向 −90＝270°（朝後）', d1.fa);
  ok(ev('dtOptAct')('fa', d1.id, 'abc') === false && d1.fa === 270, '朝向打錯：不改');
  ev('dtOptAct')('fan', d1.id, '360'); ok(!('fan' in d1) && near(visLen(null), tot0, 0.5), '改回 360：鍵拿掉、整圈都回來');
  ev('dtOptAct')('fa', d1.id, '0'); ok(!('fa' in d1), '朝向 0：鍵拿掉');
  const v = M.validateWorkItem(JSON.parse(J(cur()))).item; ok(v.datums.every(d => !('fan' in d) && !('fa' in d) && !('step' in d) && !('tick' in d)), '都改回預設：存檔沒有新鍵');
  ev('dtOptAct')('opt', d1.id); ok(DT.opt === null && !ev('dtPanelHtml')(cur()).includes('class="dt-opt"'), '再按「⋯」收起來');
});
sc('拖曳料：rAF 節流即時重算（TransformControls）', () => {
  const it = setup(true); shot([300, 1300, 500], [0, 900, -1000]); const d = it.datums[0]; ok(d.laser && DT.segs.length > 0, '（前提）雷射模式');
  ev('dtEnd()'); M.renderAll(false); const tc = ev('transformControls'), m2 = meshOf(M.editContentGroup, 'p2'), seg0 = segOf('p2', '+z'), x0 = Math.min(seg0.A[0], seg0.B[0]), backK = () => J(DT.segs.filter(g => g.s.name === '房間・後牆').map(g => [g.A, g.B].map(p => p.map(Math.round)))), backS0 = backK();
  A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; tc.attach(m2); rafOn();
  tc.dispatchEvent({ type: 'dragging-changed', value: true }); tc.dragging = true;
  m2.position.x += 400; tc.dispatchEvent({ type: 'objectChange' }); tc.dispatchEvent({ type: 'objectChange' }); m2.position.x += 100; tc.dispatchEvent({ type: 'objectChange' });
  ok(RQ.length === 1 && near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0, 1e-6), '拖曳中：同一格只排一次重算，排到下一格才算');
  ok(rafRun() === 1 && near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0 + 500, 1e-3) && DT.ldrag === true, '下一格：雷射線跟著料移到新位置（+500）', [x0, segOf('p2', '+z')?.A]);
  ok(backK() !== backS0, '後牆上被擋住的位置也跟著變（料平移，影子長度不變、位置變）', [backS0, backK()]);
  const sol = ev('dtSolidsMove')(ev('DT.solids0'), new Map([['wood:p2', { pos: [m2.position.x, m2.position.y, m2.position.z], rot: [0, 0, 0] }]])), ref = ev('laserVis')(ev('dtPlane')(d), d.o, sol);
  ok(near(ref.vis.filter(v => v.id === 'p2').reduce((s, v) => s + dist(v.a, v.b), 0), visLen('p2'), 1e-3), '即時結果＝用新位置重算的結果');
  ok(typeof DT.lms === 'number' && DT.lms >= 0, `記下這次重算花的時間（${DT.lms.toFixed(2)}ms）`);
  tc.dragging = false; tc.dispatchEvent({ type: 'dragging-changed', value: false }); rafRun();
  ok(DT.ldrag === false && DT.lslow === false && near(cur().assemblyItems.find(p => p.instanceId === 'p2').pos[0], 500, 0.05) && near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0 + 500, 0.05), '放開：照資料再算一次（料存在新位置）');
  undo(); M.renderAll(false); tc.detach(); A.selectedObjs = []; ok(near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), x0, 1e-6), 'undo：回原位');
  /* 直接拖料（bodyDrag 只動 mesh、資料放開才改）：dtLiveDrag 用 mesh 的位置 */
  const m2b = meshOf(M.editContentGroup, 'p2'); m2b.position.z += 300; ev('dtLiveRun')(ev('dtLiveDrag')); ok(near(segOf('p2', '+z').A[2], -986.5 + 300, 1e-3) && cur().assemblyItems.find(p => p.instanceId === 'p2').pos[2] === -1000, '直接拖料：用畫面上的位置即時算，資料還沒改', segOf('p2', '+z').A);
  M.renderAll(false); ok(near(segOf('p2', '+z').A[2], -986.5, 1e-6), '放開沒移動（重建）：回到資料的位置');
  rafOff();
});
sc('拖曳太慢（單次 >150ms，119L 改的門檻）：降級成放開後再算', () => {
  rafOn(); const pn = performance.now; let fake = 0;
  ok(ev('dtDragLive()') === true && RQ.length === 1, '開始拖：排一次');
  performance.now = () => (fake += 200); try { rafRun(); } finally { performance.now = pn; }
  ok(DT.lslow === true && near(DT.lms, 200, 1e-9), '這次算了 200ms（>150ms）→ 降級', DT.lms);
  ok(ev('dtDragLive()') === false && RQ.length === 0, '降級後拖曳中不再即時算');
  const m2 = meshOf(M.editContentGroup, 'p2'); m2.position.x += 200; ok(near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), -600, 1e-6), '線停在原處');
  cur().assemblyItems.find(p => p.instanceId === 'p2').pos[0] = 200; ev('dtDragDone()'); ok(DT.lslow === false && DT.ldrag === false && near(Math.min(segOf('p2', '+z').A[0], segOf('p2', '+z').B[0]), -400, 1e-6), '放開：照資料重算一次、解除降級');
  cur().assemblyItems.find(p => p.instanceId === 'p2').pos[0] = 0; M.renderAll(false);
  ev("appState.editStep = 2"); ok(ev('dtDragLive()') === false, '不在步驟 3：不算'); ev("appState.editStep = 3"); M.renderAll(false);
  cur().datums[0].hide = 1; ok(ev('dtDragLive()') === false, '基準面都隱藏：不算'); delete cur().datums[0].hide; M.renderAll(false);
  rafOff();
});
sc('移動雷射點：滑鼠停在表面上就預覽，點下去才存', () => {
  const it = cur(), d = it.datums[0], o0 = J(d.o); shot([0, 3200, 2600], [0, 0, 0]);
  ev('dtStart()'); ev(`dtReset(); DT.sub = 'laser'; DT.lz = '${d.id}'`); rafOn();
  const P = [1200, 0, 700]; ev('dtLiveReq')(() => ev('dtLzHover')(scr(P))); ev('dtLiveReq')(() => ev('dtLzHover')(scr(P))); ok(RQ.length === 1, '滑鼠移動：rAF 節流，一格只算一次');
  rafRun(); ok(DT.hlo && near(DT.hlo[0], 1200, 1) && near(DT.hlo[1], 900, 1e-6) && near(DT.hlo[2], 700, 1) && J(d.o) === o0, '預覽：雷射點跟著滑鼠（高度用面的），還沒存', DT.hlo);
  const segs = DT.segs.length; ok(segs > 0 && ev('dtG.children').some(c => c.children && c.children.some(x => x.geometry && x.geometry.type === 'CylinderGeometry') && near(c.position.x, DT.hlo[0], 1e-6)), '雷射儀圖示和雷射線都畫在預覽的位置');
  ev('dtTap')(scr(P)); ok(!DT.hlo && DT.sub === 'idle' && near(d.o[0], 1200, 1) && near(d.o[2], 700, 1) && lastLabel() === '移動雷射', '點一下：存到那個位置、預覽清掉', d.o);
  undo(); M.renderAll(false); ok(J(cur().datums[0].o) === o0, 'undo');
  ev("dtNew('y')"); ev('dtDraftLaser(true)'); const dro = J(DT.draft.o); ev('dtLzHover')(scr([-1000, 0, -500])); ok(DT.hlo && near(DT.hlo[0], -1000, 1) && J(DT.draft.o) === dro, '新增時（雷射）：一樣先預覽，草稿還沒改');
  ev('dtCancel()'); ok(!DT.hlo, '取消：預覽清掉');
  ok(ev('dtLzHover')(scr(P)) === false, '待命時滑過：不預覽');
  rafOff(); ev('dtEnd()');
});
sc('舊資料：沒有新選項，畫面與存檔不變', () => {
  const it = newItem({ assemblySteps: [{ id: 's1', title: '骨架' }] }); it.assemblyItems.push(wd('q1', '料', 1000, [0, 500, 0])); it.datums = [{ id: 'dA', ax: 'y', v: 500 }]; save(); M.renderAll(false);
  const html = ev('dtPanelHtml')(it); ok(!html.includes('dt-opt') && !html.includes('dt-stepnote') && html.includes('data-dt="opt"'), '面板：只多「⋯」，沒展開');
  const v = M.validateWorkItem(JSON.parse(J(it))).item; ok(J(v.datums) === '[{"id":"dA","ax":"y","v":500}]', '存檔：基準面沒有新鍵', v.datums);
  ok(H.errs.length === 0, '沒有未處理的錯誤', H.errs);
});
console.log(`t119I pass ${P} fail ${F}`);
process.exit(0);
