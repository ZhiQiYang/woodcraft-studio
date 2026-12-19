// 115B：整組位置／旋轉、選整組、方向鍵步距、拖曳打距離。從 scratchpad 執行：MOD=rv115/B/mod.mjs node rv115/B/tB.mjs
import { api, cur, newItem, save, undo, S, ok, done, THREE } from './hB.mjs';
const near = (a, b, t = 0.2) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
const W = (p) => ({ kind: 'wood', id: p.instanceId }), Lr = (l) => ({ kind: 'layer', id: l.id });
const put = (it, L, pos, rot = [0, 0, 0]) => { const r = api.partAdd(it, it.rawMaterials[0], L, pos, rot, {}); save(); return r.main[0]; };
const hist = () => (S.hist.I || { undo: [] }).undo.length;
const Qy = (deg) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), deg * Math.PI / 180);
const rotP = (p, c, deg) => { const v = new THREE.Vector3(p[0] - c[0], p[1], p[2] - c[1]).applyQuaternion(Qy(deg)); return [v.x + c[0], v.y, v.z + c[1]]; };
const ctr = (b) => [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
const STK = [{ id: 'st', name: '板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];

// 8c 方向鍵步距
ok(api.arrowStep({}) === 10, '方向鍵預設 10mm'); ok(api.arrowStep({ shiftKey: true }) === 100, 'Shift 100mm'); ok(api.arrowStep({ ctrlKey: true }) === 1, 'Ctrl 1mm'); ok(api.arrowStep({ ctrlKey: true, shiftKey: true }) === 1, 'Ctrl+Shift 還是 1mm'); ok(api.arrowStep({ metaKey: true }) === 1, 'Mac 的 Cmd 也是 1mm');

// 8b 拖曳中打距離：沿拖最多的那個軸
ok(near(api.bdTypedVec([30, 0, -5], 1, 600), [600, 0, 0]), '往右拖，打 600 → 往右 600');
ok(near(api.bdTypedVec([-3, 0, -40], 1, 600), [0, 0, -600]), '往後拖 → 往後 600');
ok(api.bdTypedVec([0.2, 0, 0.1], 1, 600) === null, '還沒拖出方向 → 不動');
ok(near(api.bdTypedVec([5, 50, 0], 2, 900), [0, 900, 0]), '側視圖往上拖 → 往上 900');
ok(api.bdTypedVec([100, 0, 0], 0, 300) === null, '鎖住的軸不算方向');
ok(api.bdDirName([0, 0, -600]) === '往後' && api.bdDirName([600, 0, 0]) === '往右' && api.bdDirName([0, -5, 0]) === '往下', '方向名稱');

// 8b 整組位置：底面離地 900，固定點、備忘跟著走，一個復原點
{ const it = newItem(); const a = put(it, 1000, [0, 16.5, 0]), b = put(it, 1000, [0, 16.5, 500]);
  it.fasteners.push({ id: 'f1', stepId: 's1', pos: [400, 33, 0], n: [0, 1, 0], label: '固定點' }); it.notes = [{ id: 'n1', pos: [-300, 33, 500], text: 'x' }]; save();
  const refs = [W(a), W(b)], b0 = api.grpBox(it, refs); ok(near(b0.min, [-500, 0, -13.5]) && near(b0.max, [500, 33, 513.5]), '外框', JSON.stringify(b0));
  const h0 = hist(), snap = JSON.stringify(it); S.appState.selectedObjs = refs;
  const r = api.grpMove(it, refs, [0, 900 - b0.min[1], 0], '整組移動'); ok(!!r && hist() === h0 + 1, '一個動作一個復原點', hist() - h0);
  ok(near(api.grpBox(it, refs).min, [-500, 900, -13.5]), '底面離地 900');
  ok(near(it.fasteners[0].pos, [400, 933, 0]), '固定點跟著上去', JSON.stringify(it.fasteners[0].pos)); ok(near(it.notes[0].pos, [-300, 933, 500]), '備忘跟著上去', JSON.stringify(it.notes[0].pos));
  ok(S.appState.selectedObjs.length === 2, '還是選著這兩支');
  api.grpMove(it, refs, [-120, 0, 35], '整組平移'); ok(near(a.pos, [-120, 916.5, 35]) && near(b.pos, [-120, 916.5, 535]), 'ΔX、ΔZ 平移', JSON.stringify([a.pos, b.pos])); ok(near(it.fasteners[0].pos, [280, 933, 35]), '平移時固定點也跟著');
  undo(); undo(); ok(JSON.stringify(cur()) === snap, '復原兩次回到原樣');
  ok(api.grpMove(it, refs, [0, 0, 0]) === null && hist() === h0, '沒有位移就不記復原點'); }

// 8b 整組旋轉：外框中心為軸，角材 rot、固定點的法線、沒選的固定點都跟著
{ const it = newItem(); const a = put(it, 1000, [0, 16.5, 0]), b = put(it, 1000, [0, 16.5, 500]);
  it.fasteners.push({ id: 'fs', stepId: 's1', pos: [0, 16.5, -13.5], n: [0, 0, -1], label: '固定點' }, { id: 'fu', stepId: 's1', pos: [480, 33, 0], n: [0, 1, 0], label: '固定點' }); save();
  const refs = [W(a), W(b), { kind: 'fastener', id: 'fs' }], b0 = api.grpBox(it, refs), c = ctr(b0), snap = JSON.stringify(it), h0 = hist(); S.appState.selectedObjs = refs;
  const A0 = [...a.pos], B0 = [...b.pos], U0 = [...it.fasteners[1].pos];
  api.grpTurn(it, refs, 90); ok(hist() === h0 + 1, '旋轉一個復原點');
  ok(near(a.pos, rotP(A0, c, 90)) && near(b.pos, rotP(B0, c, 90)), '繞中心轉 90°', JSON.stringify([a.pos, b.pos, c]));
  ok(near(a.rot, [0, Math.PI / 2, 0], 1e-9) && near(b.rot, [0, Math.PI / 2, 0], 1e-9), '角材方向 +90°', JSON.stringify(a.rot));
  const b1 = api.grpBox(it, refs); ok(near(ctr(b1), c, 0.2) && Math.abs((b1.max[0] - b1.min[0]) - (b0.max[2] - b0.min[2])) < 0.3, '外框中心不變、長寬對調', JSON.stringify(b1));
  const fs = it.fasteners.find(f => f.id === 'fs'), fu = it.fasteners.find(f => f.id === 'fu'); ok(near(fs.n, [-1, 0, 0], 1e-6), '選到的固定點法線跟著轉', JSON.stringify(fs.n)); ok(near(fu.pos, rotP(U0, c, 90)), '沒選的固定點跟著料轉', JSON.stringify([fu.pos, rotP(U0, c, 90)]));
  api.grpTurn(it, refs, 90); api.grpTurn(it, refs, 90); api.grpTurn(it, refs, 90); ok(near(a.pos, A0, 0.3) && near(b.pos, B0, 0.3) && near(a.rot, [0, 0, 0], 1e-6), '轉四次 90° 回到原位', JSON.stringify([a.pos, a.rot]));
  api.grpTurn(it, refs, 45); api.grpTurn(it, refs, -45); ok(near(a.pos, A0, 0.4) && near(a.rot, [0, 0, 0], 1e-6), '+45 再 −45 回原位', JSON.stringify([a.pos, a.rot]));
  for (let k = 0; k < 6; k++) undo(); ok(JSON.stringify(cur()) === snap, '每轉一次一個復原點，全部復原回原樣');
  ok(api.grpTurn(it, refs, 360) === null && api.grpTurn(it, refs, 0) === null, '0°／360° 不動'); }

// 立放的料（rot 不是 0）轉 90°：方向用前乘，不會亂掉
{ const it = newItem(); const a = put(it, 800, [0, 400, 0], [0, 0, Math.PI / 2]), b = put(it, 800, [300, 13.5, 0]); const refs = [W(a), W(b)];
  const e0 = api.objExtent(it, refs[0]), sz0 = [0, 1, 2].map(k => e0.max[k] - e0.min[k]); api.grpTurn(it, refs, 90); const e1 = api.objExtent(it, refs[0]), sz1 = [0, 1, 2].map(k => e1.max[k] - e1.min[k]);
  ok(near(sz1, [sz0[2], sz0[1], sz0[0]], 0.2), '直立的料轉完還是直立（高度不變）', JSON.stringify([sz0, sz1])); }

// 骨架：選整組（依自動排列規則＋續接的料），整組轉 90°，面材、補強料都對
for (const [tag, o] of [['參數骨架 2000×900 模數 450（有固定點）', { L: 2000, W: 900, mods: '450', ra: 'r', rb: 'r', fx: true }], ['依面材 3600×1830（主料續接＋補強料）', { L: 3600, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', sub: 0, ra: 'r', rb: 'r', fx: false }], ['依面材 接縫短料', { L: 3600, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'block', sub: 0, ra: 'r', rb: 'r', fx: false }]]) {
  const it = newItem({ stock: JSON.parse(JSON.stringify(STK)) }); save(); const solo = put(it, 600, [-3000, 13.5, -3000]);
  api.frameBuild({ ...o, plane: { tilt: 0, yaw: 0, spin: 0, roll: false } }); save();
  const nW = it.assemblyItems.length, nL = it.extraLayers.length, nF = it.fasteners.length, sp = it.assemblyItems.filter(p => p.spOff);
  const tail = it.assemblyItems.filter(p => p !== solo && /主料/.test(p.name)).pop(), g = api.grpOfPart(it, W(tail));
  ok(g.length === nW - 1 + nL, tag + '：選整組＝骨架全部的料和面材（不含旁邊那支）', `${g.length} vs ${nW - 1 + nL}`); ok(g[g.length - 1].id === tail.instanceId, tag + '：點到的那支排最後（移動箭頭在它身上）');
  ok(api.grpOfPart(it, W(solo)).length === 0, tag + '：不是骨架的料沒有「選整組」');
  if (sp.length) ok(api.grpOfPart(it, W(sp[0])).length === g.length, tag + '：點補強料也選得到整組');
  if (nL) ok(api.grpOfPart(it, Lr(it.extraLayers[0])).length === g.length, tag + '：點面材也選得到整組');
  const b0 = api.grpBox(it, g), c = ctr(b0), L0 = it.extraLayers.map(l => [...l.pos]), F0 = it.fasteners.map(f => [...f.pos]), P0 = new Map(it.assemblyItems.map(p => [p.instanceId, [...p.pos]])), snap = JSON.stringify(it), h0 = hist();
  S.appState.selectedObjs = g; const r = api.grpTurn(it, g, 90); ok(!!r && hist() === h0 + 1, tag + '：旋轉一個復原點');
  ok(it.assemblyItems.length === nW && it.extraLayers.length === nL && it.fasteners.length === nF, tag + '：料、面材、固定點數量不變', `${it.assemblyItems.length}/${nW} ${it.extraLayers.length}/${nL} ${it.fasteners.length}/${nF}`);
  const miss = (A, B) => A.filter(p => !B.some(q => near(p, q, 0.6))).length;
  ok(miss(L0.map(p => rotP(p, c, 90)), it.extraLayers.map(l => l.pos)) === 0, tag + '：面材跟著轉到對的位置', miss(L0.map(p => rotP(p, c, 90)), it.extraLayers.map(l => l.pos)));
  ok(miss(F0.map(p => rotP(p, c, 90)), it.fasteners.map(f => f.pos)) === 0, tag + '：固定點跟著轉');
  ok(miss([...P0.entries()].filter(([id]) => id !== solo.instanceId).map(([, p]) => rotP(p, c, 90)), it.assemblyItems.filter(p => p !== solo).map(p => p.pos)) === 0, tag + '：每支料都在轉完的位置');
  ok(near(solo.pos, P0.get(solo.instanceId)), tag + '：旁邊沒選的料沒動');
  ok(it.extraLayers.every(l => near(api.objExtent(it, Lr(l)).max.map((v, k) => v - api.objExtent(it, Lr(l)).min[k]).filter((_, k) => k !== 1).sort((x, y) => x - y), [l.w, l.d].sort((x, y) => x - y), 0.2)), tag + '：面材還是平放、尺寸對');
  const nowSp = it.assemblyItems.filter(p => p.spOff), rails = it.assemblyItems.filter(p => !p.spOff && /主料/.test(p.name)); ok(nowSp.every(q => rails.some(p => api.grpLine(p, q))), tag + '：補強料轉完還貼在主料旁邊', nowSp.length);
  ok(S.appState.selectedObjs.length === g.length && S.appState.selectedObjs.every(x => api.getObjectData(it, x)), tag + '：轉完還是選著整組（重做的面材換成新的）', S.appState.selectedObjs.length);
  const j1 = JSON.stringify(it.assemblyItems.map(p => p.pos).concat(it.extraLayers.map(l => l.pos))); save(); ok(JSON.stringify(it.assemblyItems.map(p => p.pos).concat(it.extraLayers.map(l => l.pos))) === j1, tag + '：再存一次不會又跑掉');
  const b1 = api.grpBox(it, S.appState.selectedObjs); api.grpMove(it, S.appState.selectedObjs, [0, 900 - b1.min[1], 0], '整組移動'); ok(Math.abs(api.grpBox(it, S.appState.selectedObjs).min[1] - 900) < 0.2, tag + '：整組底面離地 900', api.grpBox(it, S.appState.selectedObjs).min[1]);
  ok(it.extraLayers.length === nL && S.appState.selectedObjs.length === g.length, tag + '：移完面材數量、選取都對');
  undo(); undo(); ok(JSON.stringify(cur()) === snap, tag + '：復原回到原樣');
}
done();
