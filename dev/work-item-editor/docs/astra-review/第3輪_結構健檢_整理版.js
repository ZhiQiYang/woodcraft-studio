const TOUCH_GROW = 1, CLASH_GROW = -1.5, FLOOR_TOL = 2, AXIS_EPS = 1e-6;
const _d = new THREE.Vector3(), _x = new THREE.Vector3();
function makeObb(pos, rot, hx, hy, hz) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])), ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; m.extractBasis(ax[0], ax[1], ax[2]); return { c: new THREE.Vector3(...pos), ax, h: [hx, hy, hz] }; }
const projR = (O, L, g) => (O.h[0] + g) * Math.abs(O.ax[0].dot(L)) + (O.h[1] + g) * Math.abs(O.ax[1].dot(L)) + (O.h[2] + g) * Math.abs(O.ax[2].dot(L));
const sep = (A, B, L, g) => Math.abs(_d.dot(L)) > projR(A, L, g) + projR(B, L, g);
function obbOverlap(A, B, grow) {
  _d.subVectors(B.c, A.c);
  for (let i = 0; i < 3; i++) if (sep(A, B, A.ax[i], grow) || sep(A, B, B.ax[i], grow)) return false;
  for (const a of A.ax) for (const b of B.ax) { _x.crossVectors(a, b); if (_x.lengthSq() > AXIS_EPS && sep(A, B, _x.normalize(), grow)) return false; }
  return true;
}
const WY = new THREE.Vector3(0,1,0), WX = new THREE.Vector3(1,0,0), WZ = new THREE.Vector3(0,0,1);
const box = (O) => { const x = projR(O, WX, TOUCH_GROW), y = projR(O, WY, TOUCH_GROW), z = projR(O, WZ, TOUCH_GROW); return [O.c.x - x, O.c.x + x, O.c.y - y, O.c.y + y, O.c.z - z, O.c.z + z]; };
const boxHit = (a, b) => a[0] <= b[1] && a[1] >= b[0] && a[2] <= b[3] && a[3] >= b[2] && a[4] <= b[5] && a[5] >= b[4];
function computeStructureIssues(item) {
  const order = new Map(item.assemblySteps.map((s, i) => [s.id, i])), objs = [];
  item.assemblyItems.forEach(p => { if (order.has(p.stepId)) objs.push({ ref: { kind: 'wood', id: p.instanceId }, name: p.name, step: order.get(p.stepId), obb: makeObb(p.pos, p.rot, p.length / 2, p.h / 2, p.w / 2) }); });
  item.extraLayers.forEach(l => { if (order.has(l.stepId)) objs.push({ ref: { kind: 'layer', id: l.id }, name: l.name, step: order.get(l.stepId), obb: makeObb(l.pos, l.rot, l.w / 2, l.h / 2, l.d / 2) }); });
  objs.forEach(o => { o.box = box(o.obb); });
  const issues = [], touch = objs.map(() => []), sites = (item.site || []).map(x => { const obb = makeObb(x.pos, [0, 0, 0], x.size[0] / 2, x.size[1] / 2, x.size[2] / 2); return { name: x.name, obb, box: box(obb) }; });
  const ok = objs.map(o => o.obb.c.y - projR(o.obb, WY, 0) <= FLOOR_TOL);
  objs.forEach((o, i) => sites.forEach(x => { if (!boxHit(o.box, x.box) || !obbOverlap(o.obb, x.obb, TOUCH_GROW)) return; ok[i] = true; if (obbOverlap(o.obb, x.obb, CLASH_GROW)) issues.push({ type: 'clash', step: o.step, refs: [o.ref], text: `${o.name} 穿入現場的「${x.name}」` }); }));
  for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
    const a = objs[i], b = objs[j]; if (!boxHit(a.box, b.box) || !obbOverlap(a.obb, b.obb, TOUCH_GROW)) continue; touch[i].push(j); touch[j].push(i);
    if (obbOverlap(a.obb, b.obb, CLASH_GROW)) issues.push({ type: 'clash', step: Math.max(a.step, b.step), refs: [a.ref, b.ref], text: `${a.name} 與 ${b.name} 互相穿插` });
  }
  const q = []; ok.forEach((v, i) => v && q.push(i));
  for (let h = 0; h < q.length; h++) { const i = q[h]; for (const j of touch[i]) if (!ok[j] && objs[i].step <= objs[j].step) { ok[j] = true; q.push(j); } }
  objs.forEach((o, i) => { if (!ok[i]) issues.push({ type: 'float', step: o.step, refs: [o.ref], text: `${o.name} 沒有接觸地面、${sites.length ? '現場結構、' : ''}或先前已裝的結構` }); });
  return issues.sort((a, b) => a.step - b.step);
}
