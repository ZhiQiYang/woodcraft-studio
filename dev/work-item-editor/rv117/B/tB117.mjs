// 117B 回歸測試：review2 grp 組 B116-R1～R6、hang 組 C116-10
// 執行（scratchpad 資料夾）：MOD=rv117/B/mod.mjs node rv117/B/tB117.mjs
// 對照組：MOD=rv117/base116.mjs 跑，R1～R6、C116-10 的斷言應該失敗
// 測試環境沿用 rv116/B/h/hB.mjs（含 116B 區段；117B 的修改都寫在 116B 區段裡）
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv117/B/mod.mjs';
const { api, cur, newItem, save, undo, S, toasts, THREE } = await import(process.env.KIT_URL + 'rv116/B/h/hB.mjs');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w = 4000, d = 3000, h = 2600, ox = 0, tag = '') => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板' + tag, ox - X - T, -T, -Z - T, ox + X + T, 0, Z + T), bx('房間・天花樓板' + tag, ox - X - T, h, -Z - T, ox + X + T, h + T, Z + T), bx('房間・後牆' + tag, ox - X - T, 0, -Z - T, ox + X + T, h, -Z), bx('房間・前牆' + tag, ox - X - T, 0, Z, ox + X + T, h, Z + T), bx('房間・左牆' + tag, ox - X - T, 0, -Z, ox - X, h, Z), bx('房間・右牆' + tag, ox + X, 0, -Z, ox + X + T, h, Z)].map(x => ({ ...x, room: 1 })); };
const STK = () => [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
const CEIL = (o = {}) => ({ L: 3000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH: 2400, ...(o.plane || {}) } });
const W = p => ({ kind: 'wood', id: p.instanceId }), E = (it, p) => api.objExtent(it, W(p)), r1 = v => Math.round(v * 10) / 10;
const hgs = it => it.assemblyItems.filter(p => api.hgrIs(it, p)), rails = it => it.assemblyItems.filter(p => /^主料/.test(p.name)), bones = it => it.assemblyItems.filter(p => !p.spOff && !api.hgrIs(it, p));
const HM = (it, B) => { try { return api.get('grpHangMap')(it, B); } catch { const m = new Map(); api.grpHangOn(it, B).forEach(id => m.set(id, {})); return m; } }, onN = it => HM(it, bones(it)).size, hist = () => (S.hist.I || { undo: [] }).undo.length;
const cutQ = it => it.cutRequests.filter(c => /吊筋/.test(c.name)).map(c => c.qty).reduce((a, b) => a + b, 0);
// 豎臂離最近主骨側面的距離（用料本身方向算）：0＝貼著
const gap = (it, leg) => { let best = 1e9; rails(it).forEach(b => { const u = api.spAxes(b.rot)[0], d = [0, 1, 2].map(k => leg.pos[k] - b.pos[k]), t = d[0] * u.x + d[1] * u.y + d[2] * u.z; if (Math.abs(t) > b.length / 2 + 1) return; const s = Math.hypot(d[0] - t * u.x, d[2] - t * u.z) - (Math.min(b.w, b.h) + Math.min(leg.w, leg.h)) / 2; if (Math.abs(s) < Math.abs(best)) best = s; }); return best; };
const mk = (o = {}) => { newItem({ site: room(o.w || 5000, o.d || 5000), stock: STK() }); S.appState.activeSubStepId = 's1'; save(); const it = cur(); api.frameBuild(CEIL(o.c)); save(); return it; };
const armTop = it => [...new Set(hgs(it).filter(p => /橫臂/.test(p.name)).map(p => r1(2600 - E(it, p).max[1])))];

// ── R1：任何角度轉完，吊筋都還算貼在主骨上 ──
for (const deg of [45, 30, 135, -60]) {
  const it = mk(); const r = api.hgrAdd(it, rails(it).map(W)); save(); ok(r.n === 20 && hgs(it).length === 40, `R1 ${deg}° 先加 20 組`, r.n);
  let g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.grpTurn(it, g, deg);
  ok(hgs(it).filter(p => /豎臂/.test(p.name)).every(l => Math.abs(gap(it, l)) < 0.3), `R1 ${deg}° 轉完豎臂還貼著主骨側面`);
  g = api.grpOfPart(it, W(rails(it)[0])); const hIn = g.filter(x => hgs(it).some(h => h.instanceId === x.id)).length; ok(g.length === 99 && hIn === 40, `R1 ${deg}° 轉完再選整組＝99 件（118E 末格 ≤10cm 少 4 支細分料）、含 40 支吊筋`, `${g.length}/${hIn}`);
  ok(onN(it) === 40, `R1 ${deg}° 40 支吊筋都算貼著`, onN(it));
  const r2 = api.hgrAdd(it, rails(it).map(W)); ok(r2.n === 0 && /已經有吊筋/.test(r2.msg) && !/脫開/.test(r2.msg), `R1 ${deg}° 再按加吊筋：已經有吊筋、不說脫開`, r2.msg);
  const H0 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])); S.appState.selectedObjs = g; api.grpMove(it, g, [300, 0, 0], '整組平移');
  ok(hgs(it).filter(p => Math.abs(p.pos[0] - H0.get(p.instanceId)[0] - 300) < 0.2).length === 40, `R1 ${deg}° 選整組平移 ΔX 300：40/40 支吊筋跟著`);
  ok(hgs(it).filter(p => /豎臂/.test(p.name)).every(l => Math.abs(gap(it, l)) < 0.3) && onN(it) === 40, `R1 ${deg}° 平移後吊筋還貼著`);
}
// 斜 45° 的骨架才加吊筋 → 馬上再按：已經有吊筋（不是脫開）
{ const it = mk(); let g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.grpTurn(it, g, 45); save();
  const r = api.hgrAdd(it, rails(it).map(W)); save(); ok(r.n > 0, 'R1 斜 45° 骨架加吊筋', r.n); const n = hgs(it).length;
  g = api.grpOfPart(it, W(rails(it)[0])); ok(g.filter(x => hgs(it).some(h => h.instanceId === x.id)).length === n, 'R1 斜 45°：選整組含全部吊筋', n);
  const r2 = api.hgrAdd(it, rails(it).map(W)); ok(r2.n === 0 && /已經有吊筋/.test(r2.msg) && !/脫開/.test(r2.msg), 'R1 斜 45°：再按加吊筋＝已經有吊筋', r2.msg); }
// 反例：插進主骨、離開主骨、底不齊，都不算貼著（45° 也一樣）
for (const deg of [0, 45]) { const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); if (deg) { const g = api.grpOfPart(it, W(rails(it)[0])); api.grpTurn(it, g, deg); }
  const M = HM(it, bones(it)), leg = hgs(it).find(p => /豎臂/.test(p.name)), b = it.assemblyItems.find(p => p.instanceId === (M.get(leg.instanceId) || {}).bone) || rails(it).find(q => Math.abs(gap(it, leg)) < 0.3 && (() => { const u = api.spAxes(q.rot)[0], d = [0, 1, 2].map(k => leg.pos[k] - q.pos[k]), t = d[0] * u.x + d[2] * u.z; return Math.abs(t) < q.length / 2; })()) || rails(it)[0], u = api.spAxes(b.rot)[0], n = [u.z, 0, -u.x], d = [leg.pos[0] - b.pos[0], leg.pos[2] - b.pos[2]], sg = Math.sign(d[0] * n[0] + d[1] * n[2]) || 1, p0 = [...leg.pos];
  const tryAt = (dx, dy) => { leg.pos = [p0[0] + n[0] * sg * dx, p0[1] + dy, p0[2] + n[2] * sg * dx]; const r = HM(it, bones(it)).has(leg.instanceId); leg.pos = [...p0]; return r; };
  ok(tryAt(0, 0) && tryAt(0.5, 0), `R1 ${deg}° 原位（差 0.5mm 內）算貼著`); ok(!tryAt(-8, 0), `R1 ${deg}° 插進主骨 8mm 不算`); ok(!tryAt(6, 0), `R1 ${deg}° 離開主骨 6mm 不算`); ok(!tryAt(0, 5), `R1 ${deg}° 下端比主骨底高 5mm 不算`); }

// ── R2：拖曳／方向鍵／旋轉工具只動骨架，吊筋跟著走；不會再加一套 ──
for (const dz of [30, 400]) {
  const it = mk({ d: 6000 }); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; const r = api.hgrAdd(it, S.appState.selectedObjs); save(); ok(r.n === 20 && g.length === 59, `R2 拖 ${dz}：先選整組 59 件（118E 少 4 支）、加 20 組`, `${g.length}/${r.n}`);
  const H0 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])), q0 = cutQ(it), h0 = hist();
  // 和 bodyDragEnd 一樣：推復原點 → 改座標 → 存檔
  api.pushUndoSnapshot('拖曳移動'); S.appState.selectedObjs.forEach(ref => { const d = api.getObjectData(it, ref); d.pos = [d.pos[0], d.pos[1], d.pos[2] + dz]; }); toasts.length = 0; save();
  ok(hgs(it).every(p => Math.abs(p.pos[2] - H0.get(p.instanceId)[2] - dz) < 0.2 && Math.abs(p.pos[0] - H0.get(p.instanceId)[0]) < 0.2), `R2 拖 ${dz}：40 支吊筋跟著移 ${dz}`);
  ok(onN(it) === 40, `R2 拖 ${dz}：吊筋還貼著主骨`, onN(it)); ok(!toasts.some(t => /橫臂/.test(t)), `R2 拖 ${dz}：水平移動不警告`, toasts.join('/'));
  const r2 = api.hgrAdd(it, rails(it).map(W)); save(); ok(r2.n === 0 && /已經有吊筋/.test(r2.msg), `R2 拖 ${dz}：再按加吊筋＝已經有吊筋`, r2.msg); ok(hgs(it).length === 40 && cutQ(it) === q0, `R2 拖 ${dz}：吊筋仍 40 支、備料沒加倍`, `${hgs(it).length}/${cutQ(it)}`);
  ok(hist() === h0 + 1, `R2 拖 ${dz}：一個復原點`); undo(); const i2 = cur(); ok(hgs(i2).every(p => Math.abs(p.pos[2] - H0.get(p.instanceId)[2]) < 0.2), `R2 拖 ${dz}：Ctrl+Z 吊筋回原位`);
}
// 方向鍵（nudgeSelectedObjects 推一次復原點，放開後存檔）
{ const it = mk(); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.hgrAdd(it, g); save(); const H0 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]]));
  for (let i = 0; i < 3; i++) api.nudgeSelectedObjects(0, 10); save();
  ok(hgs(it).every(p => Math.abs(p.pos[0] - H0.get(p.instanceId)[0] - 30) < 0.2), 'R2 方向鍵右移 3 下（30mm）：吊筋跟著'); ok(onN(it) === 40, 'R2 方向鍵：吊筋還貼著'); }
// 旋轉工具（多選一起轉，存檔時才比對）：吊筋跟著轉、還貼著
{ const it = mk(); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.hgrAdd(it, g); save(); const n0 = hgs(it).length;
  api.pushUndoSnapshot('旋轉物件'); const Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6), c = [0, 0];
  g.forEach(ref => { const d = api.getObjectData(it, ref); if (!d) return; const v = new THREE.Vector3(d.pos[0] - c[0], d.pos[1], d.pos[2] - c[1]).applyQuaternion(Q); d.pos = [r1(v.x + c[0]), r1(v.y), r1(v.z + c[1])]; if (d.rot) { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...d.rot)).premultiply(Q), 'XYZ'); d.rot = [e.x, e.y, e.z]; } }); save();
  ok(onN(it) === n0, 'R2 旋轉工具轉 30°（只轉骨架）：吊筋跟著轉、全部還貼著', `${onN(it)}/${n0}`); ok(hgs(it).filter(p => /豎臂/.test(p.name)).every(l => Math.abs(gap(it, l)) < 0.3), 'R2 旋轉後豎臂貼主骨側面'); }
// 拖曳複製：原本的吊筋不動
{ const it = mk(); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.hgrAdd(it, g); save(); const H0 = JSON.stringify(hgs(it).map(p => p.pos));
  api.pushUndoSnapshot('拖曳複製'); api.cloneMoved(it, g.map(r => ({ r, d: api.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0], x.d.pos[1], x.d.pos[2] + 100] }))); save();
  ok(JSON.stringify(hgs(it).map(p => p.pos)) === H0, 'R2 拖曳複製骨架：原本的吊筋留在原位'); }
// 保險：吊筋自己被拖走（不是跟著主骨），加吊筋時整片天花都不加，不會多一套
for (const dz of [30, 400]) { const it = mk({ d: 6000 }); api.hgrAdd(it, rails(it).map(W)); save(); const q0 = cutQ(it);
  api.pushUndoSnapshot('拖曳移動'); hgs(it).forEach(p => { p.pos = [p.pos[0], p.pos[1], p.pos[2] + dz]; }); save();
  const r = api.hgrAdd(it, rails(it).map(W)); save(); ok(r.n === 0 && /20 組舊吊筋已和主骨脫開，請先刪掉再加/.test(r.msg), `R2 吊筋被拖開 ${dz}：提示先刪掉`, r.msg); ok(hgs(it).length === 40 && cutQ(it) === q0, `R2 吊筋被拖開 ${dz}：沒有再加一套`, hgs(it).length); }

// ── R3：整組上下移動 → 橫臂離開／插進樓板要警告；已經有吊筋的判斷也看橫臂 ──
for (const dy of [-100, 100]) { const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g;
  const m = api.grpMove(it, g, [0, dy, 0], '整組平移'), w = dy < 0 ? '離開樓板 100mm' : '插進樓板 100mm';
  ok(m && new RegExp('20 組吊筋的橫臂' + w + '，豎臂長度不對了').test(m.warn || ''), `R3 整組 ΔY ${dy}：警告橫臂${w}`, m && m.warn); ok(armTop(it).join() === String(-dy), `R3 整組 ΔY ${dy}：橫臂頂離樓板 ${-dy}`, armTop(it).join());
  const r = api.hgrAdd(it, rails(it).map(W)); ok(r.n === 0 && new RegExp(w).test(r.msg) && !/已經有吊筋/.test(r.msg) && !/脫開/.test(r.msg), `R3 ΔY ${dy} 後按加吊筋：說橫臂${w}、不說已經有吊筋`, r.msg);
  it.assemblyItems = it.assemblyItems.filter(p => !api.hgrIs(it, p)); save(); const r2 = api.hgrAdd(it, rails(it).map(W)); save(); ok(r2.n === 20 && armTop(it).join() === '0', `R3 ΔY ${dy}：刪掉舊吊筋重加 20 組，橫臂貼樓板`, `${r2.n}/${armTop(it)}`); }
{ const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); const g = api.grpOfPart(it, W(rails(it)[0])); const m = api.grpMove(it, g, [200, 0, -150], '整組平移'); ok(m && !/橫臂/.test(m.warn || ''), 'R3 水平移動不警告橫臂', m && m.warn);
  const r = api.hgrAdd(it, rails(it).map(W)); ok(/已經有吊筋/.test(r.msg), 'R3 水平移動後仍算已經有吊筋', r.msg); }
// 只拖骨架往下 50：吊筋跟著，跳出警告
{ const it = mk(); const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; api.hgrAdd(it, g); save(); toasts.length = 0;
  api.pushUndoSnapshot('拖曳移動'); g.forEach(ref => { const d = api.getObjectData(it, ref); d.pos = [d.pos[0], d.pos[1] - 50, d.pos[2]]; }); save();
  ok(onN(it) === 40 && armTop(it).join() === '50', 'R3 只拖骨架往下 50：吊筋跟著下來', armTop(it).join()); ok(toasts.some(t => /20 組吊筋的橫臂離開樓板 50mm/.test(t)), 'R3 拖曳上下移：跳出橫臂離開樓板的警告', toasts.join(' / ')); }

// ── R4／C116-10：複製放在原件那一步 ──
{ newItem({ site: room(4000, 3000).concat(room(4000, 3000, 2600, 4300, '2')), stock: STK() }); S.appState.activeSubStepId = 's1'; save(); const it = cur(); api.frameBuild(CEIL({ L: 4000, W: 3000 })); save();
  const g = api.hgrAdd(it, it.assemblyItems.map(W)); save(); const St = it.assemblySteps, ti = id => (St.find(s => s.id === id) || {}).title || id, hs = St.find(s => s.title === '吊筋').id, fb = St.find(s => s.title === '封板').id;
  ok(S.appState.activeSubStepId === hs, 'C116-10 加完吊筋停在「吊筋」那一步');
  const before = new Set([...it.assemblyItems.map(p => p.instanceId), ...it.extraLayers.map(l => l.id), ...it.fasteners.map(f => f.id)]), sum = L => { const m = {}; L.forEach(([k, s]) => { m[k + '@' + ti(s)] = (m[k + '@' + ti(s)] || 0) + 1; }); return m; };
  const orig = sum([...it.assemblyItems.map(p => [api.hgrIs(it, p) ? '吊筋' : '角材', p.stepId]), ...it.extraLayers.map(l => ['面材', l.stepId]), ...it.fasteners.map(f => ['固定點', f.stepId])]), r0 = (it.modRules || []).length;
  const rows = [...it.assemblyItems.map(d => ({ r: W(d), d })), ...it.extraLayers.map(d => ({ r: { kind: 'layer', id: d.id }, d }))].map(x => ({ ...x, pos: [x.d.pos[0] + 4300, x.d.pos[1], x.d.pos[2]] }));
  api.pushUndoSnapshot('複製'); api.cloneMoved(it, rows); save();
  const cp = sum([...it.assemblyItems.filter(p => !before.has(p.instanceId)).map(p => [api.hgrIs(it, p) ? '吊筋' : '角材', p.stepId]), ...it.extraLayers.filter(l => !before.has(l.id)).map(l => ['面材', l.stepId]), ...it.fasteners.filter(f => !before.has(f.id)).map(f => ['固定點', f.stepId])]);
  ok(JSON.stringify(cp) === JSON.stringify(orig), 'C116-10 停在「吊筋」整套複製：複本的骨架、吊筋、面材、固定點各在原件那一步', JSON.stringify(cp) + ' vs ' + JSON.stringify(orig));
  const nr = (it.modRules || []).slice(r0).filter(r => r.sheet); ok(nr.length && nr.every(r => r.sheet.stepId === fb), 'C116-10 複本規則的 sheet.stepId＝「封板」', nr.map(r => ti(r.sheet.stepId)).join());
  ok(!JSON.stringify(it).includes('__st117B'), 'R4 複製後資料裡沒有留下暫用的標記');
  // 只複製一支主骨（Ctrl D）：原件在 s1 → 複本也在 s1（目前停在「吊筋」）
  const p = rails(it)[0]; S.appState.selectedObjs = [W(p)]; const n0 = it.assemblyItems.length; api.duplicateSelectedObjects(); const nw = it.assemblyItems.slice(n0);
  ok(nw.length === 1 && nw[0].stepId === p.stepId && p.stepId === 's1', 'R4 Ctrl D 一支主骨：複本放在原件那一步（s1），不是目前的「吊筋」', nw.map(x => ti(x.stepId)).join()); }
{ const it = mk({ w: 9000 }); api.hgrAdd(it, rails(it).map(W)); save(); const St = it.assemblySteps, ti = id => (St.find(s => s.id === id) || {}).title || id;
  for (const at of ['吊筋', 's1', '封板']) { S.appState.activeSubStepId = at === 's1' ? 's1' : St.find(s => s.title === at).id; const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g;
    const made = api.cloneMoved(it, g.map(r => ({ r, d: api.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + 3200, x.d.pos[1], x.d.pos[2]] }))); save(); const ms = new Set(made.map(r => r.id));
    const bad = made.filter(r => { const d = api.getObjectData(it, r), src = g.find(x => x.kind === r.kind && api.getObjectData(it, x)); return !d; }).length;
    const cw = it.assemblyItems.filter(p => ms.has(p.instanceId)), cl = it.extraLayers.filter(l => ms.has(l.id));
    ok(!bad && cw.filter(p => api.hgrIs(it, p)).every(p => ti(p.stepId) === '吊筋') && cw.filter(p => !api.hgrIs(it, p)).every(p => p.stepId === 's1') && cl.length && cl.every(l => ti(l.stepId) === '封板'), `R4 停在「${at}」選整組複製：角材 s1、吊筋「吊筋」、面材「封板」`, JSON.stringify(cw.concat(cl).map(x => ti(x.stepId)).reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})));
    // 刪掉複本，下一輪用同一個原件
    S.appState.selectedObjs = api.grpOfPart(it, made.find(r => r.kind === 'wood' && /^主料/.test(api.getObjectData(it, r).name))); api.deleteSelectedObjects(); } }

// ── R5：整組移動、旋轉的復原逐字回到舊格式；沒有真的動就不改資料 ──
{ const STK2 = [{ id: 'st', name: '板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
  const mkL = () => { const it = newItem({ stock: JSON.parse(JSON.stringify(STK2)) }); S.appState.activeSubStepId = 's1'; save(); api.frameBuild({ L: 3600, W: 1830, st: 'st', gap: 2, dir: 'long', joint: 'rail', sub: 0, ra: 'r', rb: 'r', fx: false, plane: { tilt: 0, yaw: 0, spin: 0, roll: false } }); save();
    const byId = new Map(it.assemblyItems.map(p => [p.instanceId, p])); it.modRules.forEach(r => { if (!r.sheet) return; const A = byId.get(r.first); r.sheet.x = A.pos[0] + r.sheet.off[0]; r.sheet.y = A.pos[1] + r.sheet.off[1]; delete r.sheet.off; }); save(); S.hist = {}; return cur(); };
  const snap = it => JSON.stringify({ r: it.modRules, l: it.extraLayers.map(l => [l.id, l.pos]), w: it.assemblyItems.map(p => [p.instanceId, p.pos, p.rot]) });
  for (const [tag, fn] of [['平移 ΔX 500', (it, g) => api.grpMove(it, g, [500, 0, 0], '整組平移')], ['往上 30', (it, g) => api.grpMove(it, g, [0, 30, 0], '整組平移')], ['轉 90°', (it, g) => api.grpTurn(it, g, 90)], ['轉 45°', (it, g) => api.grpTurn(it, g, 45)]]) {
    let it = mkL(); const s0 = snap(it), h0 = hist(), g = api.grpOfPart(it, W(it.assemblyItems.find(p => /主料/.test(p.name)))); S.appState.selectedObjs = g; const r = fn(it, g);
    ok(r && hist() === h0 + 1, `R5 舊格式面材 ${tag}：一個復原點`, hist() - h0); undo(); it = cur(); ok(snap(it) === s0, `R5 舊格式面材 ${tag}：Ctrl+Z 逐字回到原樣（sheet.x／y、面材編號）`); }
  for (const [tag, fn] of [['位移 0', (it, g) => api.grpMove(it, g, [0, 0, 0], '整組移動')], ['位移 0.01', (it, g) => api.grpMove(it, g, [0.01, 0, 0], '整組移動')], ['旋轉 0°', (it, g) => api.grpTurn(it, g, 0)], ['旋轉 360°', (it, g) => api.grpTurn(it, g, 360)]]) {
    const it = mkL(), s0 = snap(it), h0 = hist(), g = api.grpOfPart(it, W(it.assemblyItems.find(p => /主料/.test(p.name)))); const r = fn(it, g);
    ok(r === null && hist() === h0 && snap(it) === s0, `R5 ${tag}：回傳 null、沒有復原點、資料完全沒改`, `${r}/${hist() - h0}`); }
  // 含吊筋的整組：一次 Ctrl+Z 全回
  { const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); const s0 = snap(it), h0 = hist(), g = api.grpOfPart(it, W(rails(it)[0])); api.grpTurn(it, g, 45); api.grpMove(it, api.grpOfPart(it, W(rails(it)[0])), [0, -40, 0]); ok(hist() === h0 + 2, 'R5 轉 45°＋下移：兩個復原點'); undo(); undo(); ok(snap(cur()) === s0, 'R5 兩次 Ctrl+Z 回到原樣（含吊筋）'); } }

// ── R6：刪掉整組（含吊筋）→ 空的「吊筋」「封板」步驟一起拿掉，Ctrl+Z 回來 ──
{ const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); const t0 = it.assemblySteps.map(s => s.title || s.id).join('→'); ok(t0 === 's1→吊筋→封板', 'R6 加吊筋後步驟 s1→吊筋→封板', t0);
  const g = api.grpOfPart(it, W(rails(it)[0])); S.appState.selectedObjs = g; const h0 = hist(); api.deleteSelectedObjects(); const i2 = cur();
  ok(i2.assemblyItems.length === 0 && i2.extraLayers.length === 0, 'R6 整組刪光'); ok(i2.assemblySteps.map(s => s.title || s.id).join('→') === 's1', 'R6 空的「吊筋」「封板」一起拿掉', i2.assemblySteps.map(s => s.title || s.id).join('→'));
  ok(S.appState.activeSubStepId === 's1', 'R6 目前步驟退回 s1', S.appState.activeSubStepId); ok(hist() === h0 + 1, 'R6 一個復原點');
  undo(); const i3 = cur(); ok(i3.assemblySteps.map(s => s.title || s.id).join('→') === t0 && hgs(i3).length === 40 && i3.extraLayers.length === 8, 'R6 Ctrl+Z 步驟、吊筋、面材都回來', i3.assemblySteps.map(s => s.title || s.id).join('→')); }
{ const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); S.appState.selectedObjs = hgs(it).map(W); api.deleteSelectedObjects(); ok(it.assemblySteps.map(s => s.title || s.id).join('→') === 's1→封板' && it.extraLayers.length === 8, 'R6 只刪吊筋：「吊筋」拿掉、「封板」和面材留著', it.assemblySteps.map(s => s.title || s.id).join('→')); }
{ const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); S.appState.selectedObjs = [W(hgs(it)[0]), W(hgs(it)[1])]; api.deleteSelectedObjects(); ok(it.assemblySteps.length === 3, 'R6 只刪一組吊筋：「吊筋」還有料，不拿掉'); }
{ const it = mk(); api.hgrAdd(it, rails(it).map(W)); save(); S.appState.selectedObjs = it.extraLayers.map(l => ({ kind: 'layer', id: l.id })); api.deleteSelectedObjects(); ok(it.assemblySteps.length === 3, 'R6 只刪面材（沒有吊筋）：步驟不動', it.assemblySteps.map(s => s.title || s.id).join('→')); }

console.log(`tB117 pass ${P} fail ${F}`);
