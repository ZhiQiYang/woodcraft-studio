// 119C 測試：墨線（彈線、去重、刪除、畫法與跟著擁有者走、改尺寸 rebase、房間重建轉牆、孤兒清理、刪料條數、複製、刪步驟、合併步驟、undo）
// 第 1 部分照 h108 的抽法（頂層 `function 名字(`、本體縮排）測純函式；第 2 部分用 rv117/int/h.mjs（整支模組在假 DOM 裡跑完，所有包裝層都生效）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/C/t119C.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, nearV = (a, b, e = 1e-6) => a.length === b.length && a.every((v, i) => near(v, b[i], e));

/* ---------- 第 1 部分：純函式 ---------- */
const MODSRC = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8'), LN = MODSRC.replace(/\r/g, '').split('\n');
const fn = (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
const NAMES = ['mkVisSteps', 'mkStepOf', 'mkGeom', 'mkWhose', 'mkFixMsg'];
const X = new Function(NAMES.map(fn).join('\n') + `\nreturn { ${NAMES.join(', ')} };`)();
{ const it = { assemblySteps: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] };
  ok([...X.mkVisSteps(it, 'b', false)].join() === 'a,b' && [...X.mkVisSteps(it, 'a', true)].join() === 'a,b,c' && X.mkVisSteps(it, 'raw', false) === null, 'mkVisSteps：跟 visibleIds 一樣（到這一步為止；showAll 全部；不是步驟回傳 null）');
  const it2 = { ...it, assemblyItems: [{ instanceId: 'p', stepId: 'c' }, { instanceId: 'q', stepId: 'a' }], extraLayers: [] };
  ok(X.mkStepOf(it2, { k: 'wood', id: 'q' }, 'b') === 'b' && X.mkStepOf(it2, { k: 'wood', id: 'p' }, 'b') === 'c' && X.mkStepOf(it2, { k: 'site', id: 'w' }, 'b') === 'b' && X.mkStepOf(it2, { k: 'site', id: 'w' }, 'zz') === 'a', 'mkStepOf：目前這一步；擁有者在更後面就跟擁有者；找不到目前步驟用第一步'); }
{ const g = X.mkGeom({ f: '+z', a: [-600, 0, 13.1], b: [600, 0, 13.1] }, [600, 16.5, 13.5], 3, 0.15, 0.3);
  ok(nearV(g.a, [-600, 0, 13.5]) && nearV(g.b, [600, 0, 13.5]) && nearV(g.la, [-600, 0, 13.8]) && g.tri.length === 18, 'mkGeom：法向軸設到目前的面上、線墊高 0.3', g);
  const zs = g.tri.filter((v, i) => i % 3 === 2), ys = g.tri.filter((v, i) => i % 3 === 1); ok(zs.every(z => near(z, 13.65)) && Math.max(...ys) - Math.min(...ys) === 3, 'mkGeom：細帶貼在面上（墊高 0.15）、寬 3mm', { zs, ys });
  ok(X.mkGeom({ f: '-y', a: [1, 2, 3], b: [1, 9, 3] }, [5, 5, 5], 3, 0, 0) === null, 'mkGeom：法向軸設好後長度 0 → 不畫'); }
ok(X.mkWhose('wood') === '支料' && X.mkWhose('layer') === '片板' && X.mkWhose('site') === '個物件', 'mkWhose');
ok(X.mkFixMsg({ room: 3, roomGone: 1 }) === '房間重建，牆上的 3 條墨線已移到新牆；1 條不在新牆上，已移除（可復原）' && X.mkFixMsg({ room: 2, roomGone: 0 }) === '房間重建，牆上的 2 條墨線已移到新牆' && X.mkFixMsg({ cut: 2 }) === '料變短，有 2 條墨線已不在料上，已移除（可復原）' && X.mkFixMsg({ swept: 4 }) === '有 4 條墨線所在的物件已經不在了，一起移除（可復原）', 'mkFixMsg：toast 文字（M=0 省略後半句；119D：孤兒清理也要說）');

/* ---------- 第 2 部分：整支模組（假 DOM） ---------- */
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const undo = () => M.performUndo();
const J = (o) => JSON.stringify(o);
const wood = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const setup = () => {
  const it = newItem({ site: H.room({ w: 4000, d: 3000 }), assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wood('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wood('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(900)'); ev('dtCommit()'); return it;
};
const segOf = (id, f, dt) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f) && (!dt || g.dt === dt));
const candOf = (g) => ({ k: 'seg', seg: { ...g }, s: g.s, f: g.f, A: g.A, B: g.B });
const cam = ev('editCamera'), W = 800, Hh = 800;
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p, pt = 'mouse') => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: pt, buttons: 0 }; };
const markGroups = (g) => g.children.filter(c => c.userData && c.userData.mark);
const lines = (g) => markGroups(g).flatMap(x => x.children.filter(c => c.isLine));
const ownerMesh = (g, id) => g.children.find(c => c.userData && c.userData.kind === 'wood' && c.userData.id === id);

sc('電腦：點交線直接彈墨線', () => {
  setup(); const d = cur().datums[0]; toasts.length = 0;
  shot([300, 1300, 500], [0, 900, -1000]);
  const g = segOf('p2', '+z'), mid = g.A.map((v, i) => (v + g.B[i]) / 2);
  ok(ev('dtIdleTap')(scr(mid)) === true, '點一下：有接手');
  const m = cur().marks?.[0];
  ok(cur().marks?.length === 1 && m.own.k === 'wood' && m.own.id === 'p2' && m.f === '+z' && J(m.dm) === '[1200,33,27]' && m.dt === d.id && m.stepId === 's1' && /^mk/.test(m.id), '寫入：擁有者、面、尺寸、哪個基準面、步驟', m);
  ok(m && near(m.a[2], 13.5) && near(m.b[2], 13.5) && near(m.a[1], 0) && near(m.b[1], 0) && near(Math.abs(m.a[0] - m.b[0]), 1200), '存的是局部座標：整段（長 1200）貼在 +z 面上', m);
  ok(lastLabel() === '彈墨線' && toasts.includes('已在『橫料 B』前面彈線，料移動時墨線會跟著走'), '復原標籤「彈墨線」、toast 文字', toasts);
  ok(!DT.hov && ev('dtHiG.children.length') === 0, '彈完清掉高亮');
  const v = M.validateWorkItem(JSON.parse(J(cur()))).item; ok(J(v.marks) === J(cur().marks), '存檔白名單逐字保留墨線', [v.marks, cur().marks]);
});
sc('同一條再彈：這條已經彈過了', () => {
  toasts.length = 0; const n = M.getHistory(cur().id).undo.length;
  ok(ev('mkSnap')(candOf(segOf('p2', '+z'))) === false && cur().marks.length === 1 && toasts.includes('這條已經彈過了') && M.getHistory(cur().id).undo.length === n, '去重：不新增、不存復原點、提示');
  const g = segOf('p2', '+z'), rev = { ...candOf(g), seg: { ...g, a: g.b, b: g.a } }; ok(ev('mkSnap')(rev) === false, '方向相反也算同一條');
});
sc('點墨線：小選單刪除（照 dimMenu）', () => {
  const g = segOf('p2', '+z'), mid = g.A.map((v, i) => (v + g.B[i]) / 2);
  ev('dtIdleTap')(scr(mid)); const it = ev('ctxItems');
  ok(cur().marks.length === 1 && it.length === 1 && it[0].label === '刪除這條墨線' && it[0].danger, '點到已彈的墨線（優先於交線）→ 開選單，只有一條時只列「刪除這條墨線」', it.map(x => x.label));
  it[0].run(); ok(cur().marks.length === 0 && lastLabel() === '刪除墨線', '刪除這條墨線：復原標籤「刪除墨線」');
  undo(); ok(cur().marks.length === 1, 'undo 回來');
  ev('mkSnap')(candOf(segOf('p2', '-z'))); ev('mkSnap')(candOf(segOf('p2', '+x'))); ok(cur().marks.length === 3, '同一支料再彈兩條');
  ev('dtIdleTap')(scr(mid)); const it2 = ev('ctxItems'); ok(it2.length === 2 && it2[1].label === '刪除這支料上全部墨線（3）', '選單第二項：刪除這支料上全部墨線（N）', it2.map(x => x.label));
  it2[1].run(); ok(cur().marks.length === 0, '全部刪掉'); undo(); ok(cur().marks.length === 3, 'undo 回來（3 條）');
});
sc('滑過＋Delete', () => {
  const g = segOf('p2', '+z'), mid = g.A.map((v, i) => (v + g.B[i]) / 2);
  ev('mkHover')(scr(mid)); ok(DT.hov && DT.hov.k === 'mark' && ev('dtHiG.children.length') > 0 && String(ev('objTip.innerHTML')).includes('墨線：橫料 B・前面'), '滑到墨線：亮起來、提示', ev('objTip.innerHTML'));
  const id = DT.hov.mark.id; ok(ev('mkHovDel()') === true && !cur().marks.some(m => m.id === id) && lastLabel() === '刪除墨線', 'Delete：刪掉滑鼠下那一條');
  undo();
  const w = segOf('房間・後牆', '+z'), wp = [1500, 900, -1500]; ev('mkHover')(scr(wp)); ok(DT.hov && DT.hov.k === 'seg' && DT.hov.s.id === '房間・後牆' && String(ev('objTip.innerHTML')).includes('點一下彈線：房間・後牆・室內面・長 4300mm'), '滑到交線：提示「點一下彈線：名稱・面・長」', ev('objTip.innerHTML'));
  ok(ev('mkHovDel()') === false, '滑在交線上按 Delete 不刪東西');
  ev('mkHover')({ ...scr(wp), buttons: 1 }); ok(!DT.hov, '按著滑鼠（轉視角）不提示');
});
sc('手機：先亮候選，小條確定', () => {
  const n0 = cur().marks.length, wp = [1500, 900, -1500];
  ev('dtIdleTap')(scr(wp, 'touch')); ok(DT.cand && DT.cand.k === 'seg' && DT.cand.c.s.id === '房間・後牆' && cur().marks.length === n0, '點線：先亮起候選，還沒寫入');
  let v = ev('dtTb()'); ok(v && v.html.includes('在『房間・後牆』室內面彈線（長 4300mm）') && v.html.includes('data-tb="dtsnap">彈線') && v.html.includes('data-tb="dtcx">取消'), '小條：在『…』…彈線（長…）［取消］［彈線］', v && v.html);
  ok(ev('mkTbAct("dtsnap")') === true && cur().marks.length === n0 + 1 && !DT.cand && lastLabel() === '彈墨線', '按「彈線」才寫入');
  const m = cur().marks[cur().marks.length - 1]; ok(m.own.k === 'site' && m.f === '+z' && near(m.a[2], 75) && near(Math.abs(m.b[0] - m.a[0]), 4300), '牆（現場物件）：局部＝世界−pos，貼在朝室內的 +z 面', m);
  ev('dtIdleTap')(scr(wp, 'touch')); ok(DT.cand && DT.cand.k === 'mark', '再點：點到墨線');
  v = ev('dtTb()'); ok(v.html.includes('『房間・後牆』室內面的墨線') && v.html.includes('data-tb="dtmd1">刪除這條') && v.html.includes('data-tb="dtcx">取消') && !v.html.includes('dtmdall'), '小條：『…』…的墨線［刪除這條］［取消］（只有一條不列全部）', v.html);
  ev('dtEsc()'); ok(!DT.cand && DT.on, 'Esc：先取消候選，工具還開著');
  ev('dtIdleTap')(scr(wp, 'touch')); ev('mkTbAct("dtcx")'); ok(!DT.cand && cur().marks.length === n0 + 1, '［取消］');
  ev('dtIdleTap')(scr(wp, 'touch')); ev('mkTbAct("dtmd1")'); ok(cur().marks.length === n0 && lastLabel() === '刪除墨線' && !DT.cand, '［刪除這條］');
  undo(); ev('dtIdleTap')({ clientX: 3, clientY: 3, pointerType: 'touch' }); ok(!DT.cand, '點空白處：清掉候選');
});
sc('畫法：編輯畫面、卡片、舞台；點不到；跟著擁有者走', () => {
  M.renderAll(false); const g = M.editContentGroup, mg = markGroups(g);
  ok(mg.length === 2 && lines(g).length === cur().marks.length, '每個擁有者一個 Group，每條墨線一條 Line', [mg.length, lines(g).length]);
  ok(mg.every(x => J(x.userData) === '{"mark":1}') && mg.every(x => x.children.every(c => c.frustumCulled === false)) && lines(g).every(l => l.material.color.getHex() === 0x111827), 'userData 只有 mark、不剔除、黑色');
  const rc = new THREE.Raycaster(new THREE.Vector3(0, 900, 0), new THREE.Vector3(0, 0, -1)); ok(rc.intersectObjects(mg, true).length === 0, 'raycast 關掉：點不到');
  const own = ownerMesh(g, 'p2'), grp = mg.find(x => x.children.some(c => c.userData.markId && cur().marks.find(m => m.id === c.userData.markId).own.id === 'p2'));
  own.position.set(300, 1200, -800); own.rotation.set(0, Math.PI / 2, 0); g.updateMatrixWorld(true);
  const ln = grp.children.find(c => c.isLine), pa = new THREE.Vector3().fromBufferAttribute(ln.geometry.attributes.position, 0), wa = pa.clone().applyMatrix4(ln.matrixWorld), mk = cur().marks.find(m => m.id === ln.userData.markId);
  const exp = ev('mkL2W')({ pos: [300, 1200, -800], rot: [0, Math.PI / 2, 0] }, pa.toArray());
  ok(nearV(wa.toArray(), exp, 1e-6) && near(Math.abs(pa.toArray()['xyz'.indexOf(mk.f[1])]), [600, 16.5, 13.5]['xyz'.indexOf(mk.f[1])] + 0.3, 1e-4), '擁有者移動、旋轉（拖曳中，還沒存檔）：墨線即時跟著（updateMatrixWorld）', { wa: wa.toArray(), exp });
  const bb = new THREE.Box3().setFromObject(grp); ok(bb.min.distanceTo(new THREE.Vector3(...exp)) < 700 && bb.max.y > 1150, 'Box3.setFromObject(墨線群組) 也用擁有者的姿態（updateWorldMatrix）', [bb.min, bb.max]);
  M.renderAll(false); const b0 = M.ev('computeGroupBounds')(M.editContentGroup); ok(markGroups(M.editContentGroup).length === 2, '（重建後墨線還在）'); ev('setAnno(false, true)'); const b1 = M.ev('computeGroupBounds')(M.editContentGroup); ev('setAnno(true, true)');
  ok(b0 && b1 && b0.box.min.distanceTo(b1.box.min) < 1e-6 && b0.box.max.distanceTo(b1.box.max) < 1e-6, 'computeGroupBounds 排除墨線（有沒有墨線包圍盒都一樣）');
  ev('setAnno(false, true)'); ok(markGroups(M.editContentGroup).length === 0, '標註關掉：不畫墨線'); ev('setAnno(true, true)'); ok(markGroups(M.editContentGroup).length === 2, '標註打開：又畫回來');
  toasts.length = 0; ev('setAnno(true)'); ok(toasts.includes('已顯示標註（固定點、備忘、尺寸、墨線）'), '標註開關 toast 加「墨線」', toasts);
  const card = new THREE.Group(); ev('populateNodeObjects')(card, cur(), 's1', { dimPrev: false }); ok(lines(card).length === cur().marks.length, '流程卡片／單一舞台（同一個 populateNodeObjects）也畫');
  const cardOwn = ownerMesh(card, 'p2'); cardOwn.position.y += 420; card.updateMatrixWorld(true); const cl = lines(card).find(l => cur().marks.find(m => m.id === l.userData.markId).own.id === 'p2'), wy = new THREE.Vector3().fromBufferAttribute(cl.geometry.attributes.position, 0).applyMatrix4(cl.matrixWorld).y;
  ok(near(wy, 900 + 420, 20), '卡片落下動畫：擁有者還在上面時墨線跟著', wy);
  ev('viewFx.cut = 0.5'); const cc = new THREE.Group(); ev('populateNodeObjects')(cc, cur(), 's1', {}); ev('viewFx.cut = 0'); ok(lines(cc).every(l => l.material.clippingPlanes && l.material.clippingPlanes.length === 1), '剖面：卡片上的墨線也切');
  ok(lines(new THREE.Group()).length === 0 && (() => { const r = new THREE.Group(); ev('populateNodeObjects')(r, cur(), 'raw', {}); return markGroups(r).length === 0; })(), '步驟 1（原料）不畫');
});
sc('步驟可見性、變淡', () => {
  const it = cur(); it.marks.forEach(m => { if (m.own.id === 'p2') m.stepId = 's2'; }); save(); M.renderAll(false);
  ok(lines(M.editContentGroup).every(l => it.marks.find(m => m.id === l.userData.markId).stepId === 's1'), '在 3-1：3-2 的墨線不畫');
  const g = segOf('p2', '+z'), mid = g.A.map((v, i) => (v + g.B[i]) / 2); const c = ev('dtPick')(scr(mid)); ok(c && c.k === 'seg', '在 3-1：3-2 的墨線點不到（點到的是交線）', c && c.k);
  A.activeSubStepId = 's2'; A.dimPreviousSteps = true; M.renderAll(false);
  const L = lines(M.editContentGroup), dim = L.filter(l => l.material.color.getHex() === 0x9a9ea8);
  ok(L.length === it.marks.length && dim.length && dim.every(l => it.marks.find(m => m.id === l.userData.markId).stepId === 's1' && near(l.material.opacity, 0.45)) && L.filter(l => l.material.color.getHex() === 0x111827).length === it.marks.filter(m => m.stepId === 's2').length, '在 3-2、前面步驟變淡：不是這一步的墨線灰色 0.45');
  A.dimPreviousSteps = false; A.activeSubStepId = 's1'; it.marks.forEach(m => { m.stepId = 's1'; }); save(); M.renderAll(false);
});
sc('改尺寸：mkRebase（哪一端沒動）、縮短刪除、undo', () => {
  ev("dtNew('x')"); ev('dtSetField(400)'); ev('dtCommit()'); const dx = cur().datums[1];
  const sx = segOf('p2', '+z', dx.id); ok(sx && ev('mkSnap')(candOf(sx)), 'X=400 的直立面在 +z 面彈一條（短的）');
  const it = cur(), p2 = it.assemblyItems.find(p => p.instanceId === 'p2'), mx = it.marks[it.marks.length - 1], mz = it.marks.find(m => m.own.id === 'p2' && m.f === '+z' && Math.abs(m.a[0] - m.b[0]) > 1000);
  ok(near(mx.a[0], 400) && near(mx.b[0], 400), '局部 x＝400');
  M.pushUndoSnapshot('拉長'); p2.length = 1600; p2.pos = [200, 900, -1000]; save();
  const a = it.marks.find(m => m.id === mx.id), z = it.marks.find(m => m.id === mz.id);
  ok(a && near(a.a[0], 200) && J(a.dm) === '[1600,33,27]' && near(a.a[2], 13.5), '負端固定拉長 400：墨線到負端的距離不變（世界 x 不動）、dm 更新', a);
  ok(z && near(Math.min(z.a[0], z.b[0]), -800) && near(Math.max(z.a[0], z.b[0]), 400), '整段長的那條也跟著平移（原本的長度不變）', z);
  undo(); ok(J(cur().marks.find(m => m.id === mx.id).a) === J(mx.a) && cur().assemblyItems.find(p => p.instanceId === 'p2').length === 1200, 'undo：料和墨線都回來');
  const it2 = cur(), q = it2.assemblyItems.find(p => p.instanceId === 'p2'); M.pushUndoSnapshot('改厚'); q.h = 60; save();
  const zz = it2.marks.filter(m => m.own.id === 'p2'), top = zz.find(m => m.f === '+x'); ok(zz.every(m => J(m.dm) === '[1200,60,27]') && (!top || zz.every(m => m.f !== '+y' || near(m.a[1], 30))), '改 h：墨線仍貼在面上、dm 更新', zz);
  undo();
  toasts.length = 0; const it3 = cur(), r = it3.assemblyItems.find(p => p.instanceId === 'p2'), n0 = it3.marks.length;
  M.pushUndoSnapshot('縮短'); r.length = 800; r.pos = [-200, 900, -1000]; save();
  ok(!it3.marks.some(m => m.id === mx.id) && it3.marks.length === n0 - 1 && toasts.some(t => t.includes('料變短，有 1 條墨線已不在料上，已移除（可復原）')), '縮短到墨線外面：刪除並計數、toast', toasts);
  const zl = it3.marks.find(m => m.id === mz.id); ok(zl && near(Math.min(zl.a[0], zl.b[0]), -400) && near(Math.max(zl.a[0], zl.b[0]), 400), '長的那條裁到料內');
  undo(); ok(cur().marks.some(m => m.id === mx.id) && cur().marks.length === n0, 'undo：被刪的墨線回來');
  const it4 = cur(), s = it4.assemblyItems.find(p => p.instanceId === 'p2'); s.length = 1000; save(); const nn = it4.marks.find(m => m.id === mx.id);
  ok(nn && near(nn.a[0], 400) && J(nn.dm) === '[1000,33,27]', '沒有快照（某條路徑沒存）：靠存檔時記的姿態判斷（兩端都動＝以中心為準）', nn);
  undo(); M.renderAll(false);
});
sc('房間重建：牆上的墨線轉到新牆；刪掉後牆再重建＝清掉', () => {
  toasts.length = 0; const it = cur(), wm = it.marks.find(m => m.own.k === 'site'), oldW = it.site.find(x => x.id === wm.own.id), wa = ev('mkL2W')(ev('dtSolidOf')('site', oldW), wm.a), wb = ev('mkL2W')(ev('dtSolidOf')('site', oldW), wm.b);
  ev('siteChanged')('建立房間', (x) => { x.site = x.site.filter(s => !s.room).concat(H.room({ w: 4000, d: 3400 }).map(s => ({ ...s, id: 'n1_' + s.id }))); });
  const nm = cur().marks.find(m => m.id === wm.id), nw = cur().site.find(x => x.name === '房間・後牆');
  ok(nm && nm.own.id === nw.id && nw.id.startsWith('n1_'), '墨線轉到新的「房間・後牆」', nm);
  const na = ev('mkL2W')(ev('dtSolidOf')('site', nw), nm.a), nb = ev('mkL2W')(ev('dtSolidOf')('site', nw), nm.b);
  ok(near(na[2], -1700) && near(nb[2], -1700) && near(na[1], wa[1]) && near(Math.min(na[0], nb[0]), Math.min(wa[0], wb[0])) && near(Math.max(na[0], nb[0]), Math.max(wa[0], wb[0])), '世界位置合理：高度、左右不變，貼到新牆的室內面（z=-1700）', { na, nb, wa, wb });
  ok(toasts.some(t => t.includes('房間重建，牆上的 1 條墨線已移到新牆')), 'toast', toasts);
  undo(); ok(cur().marks.find(m => m.id === wm.id).own.id === wm.own.id, 'undo 回到舊牆');
  toasts.length = 0; ev('siteChanged')('建立房間', (x) => { x.site = x.site.filter(s => !s.room).concat(H.room({ w: 3000, d: 3000 }).map(s => ({ ...s, id: 'n2_' + s.id }))); });
  const m3 = cur().marks.find(m => m.id === wm.id), w3 = cur().site.find(x => x.name === '房間・後牆'), a3 = ev('mkL2W')(ev('dtSolidOf')('site', w3), m3.a), b3 = ev('mkL2W')(ev('dtSolidOf')('site', w3), m3.b);
  ok(m3 && near(Math.min(a3[0], b3[0]), -1650) && near(Math.max(a3[0], b3[0]), 1650), '房間變窄：裁進新牆', [a3, b3]);
  undo();
  ev('siteChanged')('建立房間', (x) => { x.site = x.site.filter(s => !s.room).concat(H.room({ w: 4000, d: 3000 }).filter(s => s.name !== '房間・後牆').map(s => ({ ...s, id: 'n3_' + s.id }))); });
  ok(!cur().marks.some(m => m.own.k === 'site'), '新房間沒有後牆：牆上的墨線被清掉（孤兒）');
  undo(); ok(cur().marks.some(m => m.id === wm.id), 'undo 回來');
});
sc('刪料：連同墨線、toast 條數、undo', () => {
  toasts.length = 0; const n = cur().marks.filter(m => m.own.id === 'p2').length, tot = cur().marks.length;
  A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; M.deleteSelectedObjects();
  ok(!cur().marks.some(m => m.own.id === 'p2') && cur().marks.length === tot - n, '刪料：上面的墨線一起刪（mkSweep）');
  ok(toasts.some(t => t === `已移除 1 件，連同上面的 ${n} 條墨線`), 'toast 後面加「，連同上面的 N 條墨線」', toasts);
  undo(); ok(cur().marks.length === tot && cur().assemblyItems.some(p => p.instanceId === 'p2'), 'undo：料和墨線都回來');
  toasts.length = 0; A.selectedObjs = [{ kind: 'wood', id: 'p1' }]; M.deleteSelectedObjects(); ok(!toasts.some(t => t.includes('墨線')), '刪沒有墨線的料：toast 不提墨線', toasts); undo();
  const it = cur(); M.pushUndoSnapshot('孤兒'); it.marks.push({ id: 'mkOrphan', stepId: 's1', own: { k: 'layer', id: 'nope' }, f: '+y', a: [0, 1, 0], b: [10, 1, 0], dm: [100, 2, 100] }); save(); ok(!cur().marks.some(m => m.id === 'mkOrphan'), '孤兒清理：擁有者不存在的墨線存檔時清掉'); undo();
});
sc('複製：墨線跟著複製、換 id、指到複本', () => {
  const it = cur(), src = it.marks.filter(m => m.own.id === 'p2'), tot = it.marks.length;
  A.activeSubStepId = 's2'; A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; M.duplicateSelectedObjects();
  const cp = A.selectedObjs[0], cpd = cur().assemblyItems.find(p => p.instanceId === cp.id), cm = cur().marks.filter(m => m.own.id === cp.id);
  ok(cp && cp.id !== 'p2' && cm.length === src.length && cur().marks.length === tot + src.length, '複本有同樣條數的墨線', [cm.length, src.length]);
  ok(cm.every(m => !src.some(s => s.id === m.id) && m.stepId === cpd.stepId && src.some(s => J(s.a) === J(m.a) && s.f === m.f)), '換新 id、stepId＝複本所在的步驟、局部座標一樣', cm);
  undo(); ok(cur().marks.length === tot, 'undo'); A.activeSubStepId = 's1';
});
sc('刪步驟、合併步驟', () => {
  const it = cur(); M.pushUndoSnapshot('測'); it.marks.forEach(m => { if (m.own.k === 'site') m.stepId = 's2'; }); save();
  const nS = it.marks.filter(m => m.stepId === 's2').length, tot = it.marks.length; ok(nS > 0, '有墨線在 3-2');
  ev("subMergeDel109('s2', 's1')"); ok(cur().assemblySteps.length === 1 && cur().marks.length === tot && cur().marks.every(m => m.stepId === 's1'), '合併步驟：墨線搬到合併後的步驟，一條都沒少');
  undo(); ok(cur().marks.filter(m => m.stepId === 's2').length === nS, 'undo：回到 3-2');
  ev("subDelAll109('s2')"); ok(cur().marks.length === tot - nS && !cur().marks.some(m => m.stepId === 's2'), '刪步驟（連料一起刪）：那一步的墨線一起刪');
  undo(); ok(cur().marks.length === tot, 'undo 回來');
  const i2 = cur(); M.pushUndoSnapshot('刪子步驟'); i2.assemblySteps = i2.assemblySteps.filter(s => s.id !== 's2'); save(); ok(cur().marks.length === tot - nS, '其他刪步驟的路徑（例如 2755 的確認視窗）：存檔時步驟不見了的墨線一起刪'); undo();
  const v = M.validateWorkItem(JSON.parse(J(cur()))); ok(J(v.item.marks) === J(cur().marks) && !v.repairs?.length, '白名單往返：墨線逐字保留、沒有修補', v.repairs);
});
sc('上限、沒有未處理的錯誤', () => {
  const it = cur(), keep = it.marks.slice(); for (let i = it.marks.length; i < 3000; i++) it.marks.push({ ...keep[0], id: 'mkF' + i, a: [i % 500, 0, 13.5], b: [i % 500 + 1, 0, 13.5] });
  toasts.length = 0; ok(ev('mkSnap')(candOf(segOf('p2', '-y') || segOf('p1', '+z'))) === false && toasts.includes('墨線最多 3000 條'), '到上限：提示、不新增', toasts);
  it.marks = keep;
  ev('dtEnd()'); M.renderAll(false); ok(markGroups(M.editContentGroup).length > 0, '工具關掉：墨線照樣顯示');
  ok(H.errs.length === 0, '沒有未處理的錯誤', H.errs);
});
console.log(`t119C pass ${P} fail ${F}`);
process.exit(0);
