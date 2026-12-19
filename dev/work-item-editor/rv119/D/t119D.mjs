// 119D 測試：對抗審查 16 條的修正（每一項在修正前的版本 rv119/D/pre119D.mjs／pre119D.html 上都要失敗）
// 整支模組在假 DOM 裡跑（rv117/int/h.mjs），所有包裝層都生效；抓不到的事件處理器（keydown、dblclick、CSS）用靜態檢查讀 HTML
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/D/t119D.mjs
//   修正前：MOD=rv119/D/pre119D.mjs HTML=rv119/D/pre119D.html node rv119/D/t119D.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const HTML = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8').replace(/\r/g, '');
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const has = (n) => { try { return typeof ev(n) === 'function'; } catch { return false; } };
const J = (o) => JSON.stringify(o);
const wood = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const cam = ev('editCamera'), W = 800, Hh = 800;
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p, extra = {}) => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: 'mouse', buttons: 0, button: 0, ...extra }; };
const setup = (v = 900) => {
  const it = newItem({ site: H.room({ w: 4000, d: 3000 }), assemblySteps: [{ id: 's1', title: '骨架' }] });
  it.assemblyItems.push(wood('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev(`dtSetField(${v})`); ev('dtCommit()'); return it;
};
const segOf = (id, f) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f));
const mid = (g) => g.A.map((v, i) => (v + g.B[i]) / 2);
const len2 = (v) => Math.hypot(v.b[0] - v.a[0], v.b[1] - v.a[1], v.b[2] - v.a[2]);

/* 1. 雷射點貼在牆面上：牆照樣擋光，牆後的東西照不到（🔒1A，規格九「雷射點剛好在表面上：當作在外面，容許 −0.5mm」） */
sc('1 雷射點在表面上', () => {
  const sol = ev('dtSolidOf'), bx = (id, x0, y0, z0, x1, y1, z1) => sol('site', { id, name: id, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
  const T = 150, Wd = 2000, D = 1500, Ht = 2600;
  const S = [bx('地板', -Wd - T, -T, -D - T, Wd + T, 0, D + T), bx('後牆', -Wd - T, 0, -D - T, Wd + T, Ht, -D), bx('前牆', -Wd - T, 0, D, Wd + T, Ht, D + T), bx('左牆', -Wd - T, 0, -D, -Wd, Ht, D), bx('右牆', Wd, 0, -D, Wd + T, Ht, D), bx('牆後的管道', -300, 0, -2400, 300, 2600, -2000), bx('左牆外的櫃子', -3000, 0, -500, -2500, 2600, 500)];
  const d = { ax: 'y', v: 1000 }, pl = ev('dtPlane')(d), lit = (O) => { const r = ev('laserVis')(pl, O, S), by = {}; r.vis.forEach(v => { by[v.id] = (by[v.id] || 0) + len2(v); }); return { by, r }; };
  const F = ev('dtFaceOf')(S[1], [0, 0, 1], [700, 400, -1500.2]), o = ev('dtLzPick')(d, null, F.P).map(v => Math.round(v * 10) / 10);
  ok(J(o) === '[700,1000,-1500]', '1 點後牆放雷射：雷射點正好落在牆面上（重現條件）', o);
  for (const [O, tag] of [[o, '正好在牆面上'], [[700, 1000, -1500.05], '在牆內 0.05mm'], [[700, 1000, -1500.4], '在牆內 0.4mm']]) {
    const { by, r } = lit(O);
    ok(!by['牆後的管道'] && Math.abs((by['後牆'] || 0) - 4000) < 1 && Math.abs(by['左牆'] - 3000) < 1 && Math.abs(by['右牆'] - 3000) < 1 && Math.abs(by['前牆'] - 4000) < 1 && !r.inside.length, `1 ${tag}：後牆擋住、牆後的管道照不到、左右牆 3000（不會照到牆裡面的端面）`, by);
  }
  { const { by, r } = lit([700, 1000, -1500.6]); ok(r.inside.includes('後牆') && !by['後牆'], '1 在牆內 0.6mm：照舊排除那面牆並回報', [r.inside, by]); }
  { const { by } = lit([700, 1000, -1400]); ok(!by['牆後的管道'] && Math.abs(by['後牆'] - 4000) < 1 && Math.abs(by['左牆'] - 3000) < 1, '1 雷射點在室內：結果不變', by); }
  { const { by } = lit([-2000, 1000, -1500]); ok(!by['牆後的管道'] && !by['左牆外的櫃子'] && Math.abs(by['前牆'] - 4000) < 1 && Math.abs(by['右牆'] - 3000) < 1, '1 雷射點在後牆和左牆的牆角：兩面牆都擋光', by); }
  { const dv = { ax: 'x', v: 0 }, F2 = ev('dtFaceOf')(S[1], [0, 0, 1], [0, 400, -1500.2]), o2 = ev('dtLzPick')(dv, [0, 1000, 0], F2.P).map(v => Math.round(v * 10) / 10), r = ev('laserVis')(ev('dtPlane')(dv), o2, S), ids = new Set(r.vis.map(v => v.id));
    ok(!ids.has('牆後的管道'), '1 直立面點後牆放雷射：牆後的管道照不到', [o2, [...ids]]); }
});
/* 2. dtPick：料背面那段（被料本身擋住）點不到 */
sc('2 料背面被自己擋住', () => {
  const it = newItem({ site: H.room({ w: 4000, d: 3000 }) });
  it.assemblyItems.push(wood('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(1200)'); ev('dtCommit()');
  shot([0, 1500, 600], [0, 1200, 0]);
  const back = segOf('p1', '-z'), front = segOf('p1', '+z'), c = ev('dtPick')(scr(mid(back)));
  ok(!c || !(c.k === 'seg' && c.s.id === 'p1' && c.f === '-z'), '2 背面那段（-z）點不到', c && { k: c.k, id: c.s.id, f: c.f });
  const c2 = ev('dtPick')(scr(mid(front)));
  ok(c2 && c2.k === 'seg' && c2.s.id === 'p1' && c2.f === '+z', '2 正面那段（+z）照樣點得到', c2 && { k: c2.k, id: c2.s.id, f: c2.f });
  ev('dtEnd()');
});
/* 3. 房間重建拿掉一面牆：那面牆上的墨線被刪要說 */
sc('3 房間重建拿掉的牆', () => {
  const T = 150, room = (Wd, D, Ht, on, tag) => { const cx = Wd / 2, cz = D / 2, L = []; if (on.includes('back')) L.push({ id: 'b' + tag, room: 1, name: '房間・後牆', size: [Wd + 2 * T, Ht, T], pos: [cx, Ht / 2, -T / 2] }); if (on.includes('left')) L.push({ id: 'l' + tag, room: 1, name: '房間・左牆', size: [T, Ht, D], pos: [-T / 2, Ht / 2, cz] }); return L; };
  const base = () => ({ assemblyItems: [], extraLayers: [], assemblySteps: [{ id: 's1' }], site: room(3000, 2500, 2600, ['back', 'left'], '0'), marks: [
    { id: 'm1', stepId: 's1', own: { k: 'site', id: 'b0' }, f: '+z', a: [-1650, -300, 75], b: [1650, -300, 75], dm: [3300, 2600, 150] },
    { id: 'm2', stepId: 's1', own: { k: 'site', id: 'l0' }, f: '+x', a: [75, -300, -1250], b: [75, -300, 1250], dm: [150, 2600, 2500] }] });
  const it = base(), cat = ev('mkCatch')(it); it.site = room(3000, 2500, 2600, ['left'], '1'); const r = ev('mkFix')(it, cat), msg = ev('mkFixMsg')(r);
  ok(it.marks.map(m => m.id).join() === 'm2' && r.room === 1 && r.roomGone === 1, '3 拿掉後牆：那條算「不在新牆上」', r);
  ok(msg === '房間重建，牆上的 1 條墨線已移到新牆；1 條不在新牆上，已移除（可復原）', '3 toast 說出被刪的條數', msg);
  const it2 = base(), cat2 = ev('mkCatch')(it2); it2.site = []; const r2 = ev('mkFix')(it2, cat2), msg2 = ev('mkFixMsg')(r2);
  ok(it2.marks.length === 0 && /2 條墨線所在的物件已經不在了/.test(msg2), '3 整個房間刪掉（沒有新牆）：toast 也會說', [r2, msg2]);
});
/* 4. dtLaser 快取：改名後顯示新名字 */
sc('4 快取簽章含名稱', () => {
  const sol = ev('dtSolidOf'), mk = (name) => [sol('wood', { instanceId: 'p1', name, length: 2400, h: 33, w: 27, pos: [0, 1200, -800], rot: [0, 0, Math.PI / 2] }), sol('wood', { instanceId: 'p2', name: name + '-2', length: 1200, h: 33, w: 27, pos: [300, 1000, 0], rot: [0, 0, 0] })];
  const d = { ax: 'y', v: 1000, laser: 1 }, r1 = ev('dtLaser')(d, mk('立柱 A'), [0, 1000, 300]), r2 = ev('dtLaser')(d, mk('立柱 B'), [0, 1000, 300]);
  ok(r2.vis.length && r2.vis.every(v => /^立柱 B/.test(v.s.name)), '4 改名後雷射段帶的是新名字', [...new Set(r2.vis.map(v => v.s.name))]);
  const r3 = ev('dtLaser')(d, mk('改名'), [300, 1000, 0]), r4 = ev('dtLaser')(d, mk('改名 2'), [300, 1000, 0]);
  ok(r3.inside[0] === '改名-2' && r4.inside[0] === '改名 2-2', '4 「雷射點在『…』裡面」也用新名字', [r3.inside, r4.inside]);
});
/* 5. 匯入缺 dm 的墨線：用擁有者目前的尺寸，第一次存檔不會平移 */
sc('5 缺 dm 的墨線', () => {
  const raw = { id: 'I5', name: 't', rawMaterials: [{ id: 'r', name: '角材', w: 33, h: 27, length: 2424, qty: 1 }], cutRequests: [{ id: 'c', rawId: 'r', name: '角材', targetLength: 2400, qty: 1 }], assemblySteps: [{ id: 's1', title: '' }], assemblyItems: [{ instanceId: 'p1', stepId: 's1', cutReqId: 'c', name: '角材', w: 33, h: 27, length: 2400, pos: [0, 13.5, 0], rot: [0, 0, 0], color: '#e09f3e' }], extraLayers: [], fasteners: [], site: [],
    marks: [{ id: 'mk1', stepId: 's1', own: { k: 'wood', id: 'p1' }, f: '+z', a: [300, -13.5, 16.5], b: [300, 13.5, 16.5] }, { id: 'mk2', stepId: 's1', own: { k: 'wood', id: 'gone' }, f: '+z', a: [300, -13.5, 16.5], b: [300, 13.5, 16.5] }] };
  const v = M.validateWorkItem(raw).item, m1 = v.marks.find(m => m.id === 'mk1'), m2 = v.marks.find(m => m.id === 'mk2');
  ok(J(m1.dm) === '[2400,27,33]', '5 dm 用擁有者目前的尺寸', m1.dm);
  ok(J(m2.dm) === '[600,27,33]', '5 擁有者找不到：照舊用 a、b 範圍×2', m2.dm);
  const s = ev('mkOwner')(v, m1.own), x0 = ev('mkL2W')(s, m1.a)[0]; ev('mkFix')(v, null); const n1 = v.marks.find(m => m.id === 'mk1');
  ok(n1 && Math.abs(ev('mkL2W')(s, n1.a)[0] - x0) < 0.01, '5 第一次存檔（mkFix）墨線不會被平移', [x0, n1 && ev('mkL2W')(s, n1.a)[0]]);
});
/* 6. 面材重產（整組移動、方向鍵）：面材上的墨線跟著新的那片走；孤兒被清要說 */
sc('6 面材重產', () => {
  const { room, STK, ceil, rails, W: Wr, undo } = H;
  const mkCeil = () => { newItem({ site: room({ w: 5000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save(); return cur(); };
  const markOn = (l) => ({ id: 'mkT' + l.id, stepId: l.stepId, own: { k: 'layer', id: l.id }, f: '-y', a: [-l.w / 2 + 10, -l.h / 2, 0], b: [l.w / 2 - 10, -l.h / 2, 0], dm: [l.w, l.h, l.d] });
  const world = (it) => it.marks.map(m => { const s = ev('mkOwner')(it, m.own); return s ? ev('mkL2W')(s, m.a) : null; });
  let it = mkCeil(); M.pushUndoSnapshot('彈墨線'); it.marks = it.extraLayers.map(markOn); save(); it = cur(); const n0 = it.marks.length, w0 = world(it);
  ok(n0 >= 4, '6 前置：每片面材一條墨線', n0);
  A.selectedObjs = M.grpOfPart(it, Wr(rails(it)[0])); toasts.length = 0; M.grpMove(it, A.selectedObjs, [100, 0, 0], '整組移動'); save(); it = cur();
  const own = it.marks.filter(m => it.extraLayers.some(l => l.id === m.own.id)).length, w1 = world(it);
  ok(it.marks.length === n0 && own === n0, '6 整組移動後：墨線都還在，擁有者是新的那片', [it.marks.length, own, n0]);
  ok(w1.every((p, i) => p && Math.abs(p[0] - w0[i][0] - 100) < 0.6 && Math.abs(p[1] - w0[i][1]) < 0.6 && Math.abs(p[2] - w0[i][2]) < 0.6), '6 墨線跟著面材往右移 100', w1.map((p, i) => p && p[0] - w0[i][0]));
  save(); it = cur(); ok(it.marks.length === n0, '6 再存一次：墨線還在', it.marks.length);
  it = mkCeil(); M.pushUndoSnapshot('彈墨線'); it.marks = it.extraLayers.map(markOn); save(); it = cur();
  A.selectedObjs = M.grpOfPart(it, Wr(rails(it)[0])); M.nudgeSelectedObjects(0, 10); ev('commitNudgeSession()'); it = cur();
  ok(it.marks.length === n0 && it.marks.every(m => it.extraLayers.some(l => l.id === m.own.id)), '6 方向鍵整組移動：墨線的擁有者都還在', it.marks.length);
  M.pushUndoSnapshot('改名'); it.name += 'x'; save(); it = cur(); ok(it.marks.length === n0, '6 之後做無關的事再存：墨線還在', it.marks.length);
  /* 擁有者被別的路徑拿掉（不是刪料）：存檔清掉孤兒時要跳 toast */
  it = setup(); M.pushUndoSnapshot('x'); it.marks = [{ id: 'mkZ', stepId: 's1', own: { k: 'wood', id: 'p2' }, f: '+z', a: [-600, 0, 13.5], b: [600, 0, 13.5], dm: [1200, 33, 27] }]; save(); it = cur(); toasts.length = 0;
  M.pushUndoSnapshot('y'); it.assemblyItems = []; save(); it = cur();
  ok((it.marks || []).length === 0 && toasts.some(t => /1 條墨線所在的物件已經不在了/.test(t)), '6 孤兒被清掉時有 toast', toasts);
  ev('dtEnd()');
});
/* 7. 在「吊筋」步驟對主料彈的墨線：刪光吊筋不會把它刪掉 */
sc('7 吊筋步驟自動拿掉', () => {
  const { room, STK, ceil, rails, hgs, W: Wr, ttl } = H;
  newItem({ site: room({ w: 6000, d: 5000 }), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 3000, W: 3000 })); save();
  let it = cur(); A.selectedObjs = rails(it).map(Wr); toasts.length = 0; M.hgrGo(); it = cur();
  const hs = it.assemblySteps.find(s => s.title === '吊筋'), r = rails(it)[0], own = { k: 'wood', id: r.instanceId }, st = ev('mkStepOf')(it, own, A.activeSubStepId);
  ok(hs && st === hs.id, '7 前置：在吊筋步驟對主料彈線，stepId＝吊筋步驟', [ttl(it), st]);
  M.pushUndoSnapshot('彈墨線'); it.marks = [{ id: 'mkR', stepId: st, own, f: '-y', a: [-r.length / 2 + 5, -r.h / 2, 0], b: [r.length / 2 - 5, -r.h / 2, 0], dm: [r.length, r.h, r.w] }]; save(); it = cur();
  A.selectedObjs = hgs(it).map(Wr); toasts.length = 0; M.deleteSelectedObjects(); it = cur();
  ok(it.assemblyItems.some(p => p.instanceId === r.instanceId) && (it.marks || []).length === 1 && it.assemblySteps.some(s => s.id === it.marks[0].stepId), '7 刪光吊筋後：主料上的墨線還在，步驟也還在', [ttl(it), (it.marks || []).length]);
  ok(!toasts.some(t => /連同上面的 1 條墨線/.test(t)), '7 toast 不會說「連同上面的 1 條墨線」', toasts);
});
/* 8. AI 劇本「取代」：基準面、牆上的墨線帶過去 */
sc('8 劇本取代', () => {
  let it = newItem({ site: H.room({ w: 4000, d: 3000 }) }); save();
  const wall = it.site.find(x => x.name === '房間・後牆');
  M.pushUndoSnapshot('x'); it.datums = [{ id: 'dt1', name: '水平 1000', ax: 'y', v: 1000 }];
  it.marks = [{ id: 'mk1', stepId: 's1', own: { k: 'site', id: wall.id }, f: '+z', a: [-1000, -300, wall.size[2] / 2], b: [1000, -300, wall.size[2] / 2], dm: [...wall.size] }]; save(); it = cur();
  const kl = ev('scrKeepList')(it);
  ok(kl.includes('基準面 1 個') && kl.includes('現場物件上的墨線 1 條'), '8 「會保留」清單列出基準面、現場物件上的墨線', kl);
  const fresh = JSON.parse(J(it)); delete fresh.datums; delete fresh.marks; delete fresh.site; fresh.id = 'NEW'; fresh.assemblySteps = [{ id: 'n1', title: '' }];
  const out = ev('scrCarryOver')(it, M.validateWorkItem(fresh).item) || {};
  ok((out.datums || []).length === 1 && (out.marks || []).length === 1 && out.marks[0].own.id === wall.id && out.marks[0].stepId === 'n1', '8 取代後：基準面、牆上的墨線帶過去，步驟對到新的', [out.datums, out.marks]);
});
/* 9. 右鍵、中鍵放開不當成點一下 */
sc('9 右鍵', () => {
  setup(); shot([300, 1300, 500], [0, 900, -1000]);
  const g = segOf('p2', '+z'), p = mid(g); toasts.length = 0;
  ev('editTap')(scr(p, { button: 2 })); ev('editTap')(scr(p, { button: 1 }));
  ok((cur().marks || []).length === 0, '9 右鍵、中鍵：不會彈墨線', cur().marks);
  const d = cur().datums[0]; ev('dtModeSet')(d, true); const o0 = J(cur().datums[0].o);
  ev('editTap')(scr([1000, 900, -1500], { button: 2 }));
  ok(J(cur().datums[0].o) === o0 && DT.sub === 'laser', '9 放雷射時按右鍵：雷射點不動', [o0, cur().datums[0].o, DT.sub]);
  ev('dtCancel()'); ev('editTap')(scr(p)); ok((cur().marks || []).length === 1, '9 左鍵照樣彈線', (cur().marks || []).length);
  ev('dtEnd()');
});
/* 10. Esc 已被前面的處理器（關右鍵選單、快捷鍵一覽、參考線面板）用掉，工具不再處理（假 DOM 收不到 keydown，讀程式） */
{ const i = HTML.indexOf("  if (!DT.on"), seg = i < 0 ? '' : HTML.slice(i, i + 200);
  ok(/if \(!DT\.on \|\| e\.defaultPrevented \|\|/.test(HTML) && HTML.indexOf('e.defaultPrevented ||') < HTML.indexOf("if (e.key === 'Escape') { stop(); return dtEsc(); }"), '10 基準面的 keydown 先看 e.defaultPrevented', seg); }
/* 11. 鍵盤／右鍵選單切到別的工具（setTool）＝結束基準面工具 */
sc('11 setTool', () => {
  setup(); ev("setTool('fastener')");
  ok(DT.on === false && A.assemblyTool === 'fastener', '11 setTool(固定點)：基準面工具結束', [DT.on, A.assemblyTool]);
  ok(J(ev('modeNow()')).indexOf('基準面') < 0, '11 狀態條不再是基準面', ev('modeNow()'));
  ev("setTool('translate')"); ev('dtStart()'); ev("setTool('translate')"); ok(DT.on === true, '11 切回選取（translate）不會結束', DT.on); ev('dtEnd()');
});
/* 12. 「貼『…』… +20」：改數值時名稱跟著改 */
sc('12 名稱跟著改', () => {
  setup(); const s = ev('mkOwner')(cur(), { k: 'wood', id: 'p2' });
  ev('dtFaceStart()'); DT.face = { P: [0, 916.5, -1000], N: [0, 1, 0], src: { k: 'wood', id: 'p2' }, name: s.name, fname: '頂面' }; DT.sub = 'off'; ev('dtSetField(20)'); ev('dtCommit()');
  let d = cur().datums.find(x => x.src); ok(d && d.name === '貼『橫料 B』頂面 +20' && d.v === 936.5, '12 前置：建立時的名稱', d);
  ev('dtChanged')('修改基準面', () => Object.assign(d, ev('dtApplyVal')(d, 1000))); d = cur().datums.find(x => x.src);
  ok(d.v === 1000 && d.name === '貼『橫料 B』頂面 +83.5' && d.src.off === 83.5, '12 列上改離地高度：名稱改成實際的偏移', d);
  ev('dtEditStart')(d); ev('dtSetField(926.5)'); ev('dtCommit()'); d = cur().datums.find(x => x.src);
  ok(d.v === 926.5 && d.name === '貼『橫料 B』頂面 +10', '12 手機「修改」流程確定後：名稱也跟著改', d);
  const n = { id: 'dn', name: '貼『斜撐』頂面 +5', ax: 'n', n: [0, 0.6, 0.8], v: 100, src: { k: 'wood', id: 'p2', off: 5 } }, n2 = ev('dtApplyVal')(n, -12);
  ok(n2.name === '貼『斜撐』頂面 -12' && n2.src.off === -12, '12 斜面改「往外偏移」：名稱跟著改', n2);
  const u = ev('dtApplyVal')({ ...n, name: '我的牆線' }, 30); ok(u.name === '我的牆線', '12 自己改過的名稱不動', u.name);
  ev('dtEnd()');
});
/* 13. 刪除基準面：toast 附「復原」（電腦版也有） */
sc('13 刪除基準面附復原', () => {
  setup(); let n = 0; const keep = ev('mkUndoBtn'); ev('mkUndoBtn = function () { globalThis.__ub119D = (globalThis.__ub119D || 0) + 1; }'); globalThis.__ub119D = 0; toasts.length = 0;
  ok(has('dtDel'), '13 有 dtDel（面板 × 走這裡）');
  if (has('dtDel')) { ev('dtDel')(cur().datums[0]); n = globalThis.__ub119D; }
  globalThis.__keepUB = keep; ev('mkUndoBtn = globalThis.__keepUB');
  ok(n === 1 && toasts.includes('已刪除基準面，彈好的墨線會留著') && !(cur().datums || []).length, '13 刪除後 toast 亮出「復原」鈕', [n, toasts]);
  ok(/if \(act === 'del'\) return dtDel\(d\);/.test(HTML), '13 面板 × 呼叫 dtDel');
  ev('dtEnd()');
});
/* 14. 手機：開基準面先收參考線；按參考線先結束基準面 */
sc('14 手機只開一個面板', () => {
  setup(); ev('dtEnd()'); const mq = ev('PHONE_MQ'), m0 = mq.matches; mq.matches = true; ev('guideOpen = true');
  ev('dtStart()'); const g = ev('guideOpen'); mq.matches = m0;
  ok(DT.on === true && g === false, '14 手機開基準面：參考線面板先收起來', [DT.on, g]);
  ok(/if \(DT\.on && b\.dataset\.pal !== 'datum' && \(b\.dataset\.pal !== 'guide' \|\| PHONE_MQ\.matches\)\) dtEnd\(\);/.test(HTML), '14 手機按參考線＝先結束基準面（電腦版兩個可以並存）');
  ev('dtEnd()');
});
/* 15. 電腦版面板最大高度：底邊不蓋到視角列（#view-bar bottom:196px、高 50px） */
{ const m = /#datum-panel\{[^}]*top:(\d+)px;[^}]*max-height:calc\(100% - (\d+)px\)/.exec(HTML), vb = /#view-bar\{[^}]*bottom:(\d+)px/.exec(HTML);
  const bottomGap = m ? Number(m[2]) - Number(m[1]) : 0, vbTop = vb ? Number(vb[1]) + 50 : 999;
  ok(m && vb && bottomGap >= vbTop + 8, '15 面板撐到最高時，底邊離畫布底 ≥ 視角列上緣＋8px', { bottomGap, vbTop }); }
/* 16. 工具開著時雙擊不選料、不轉鏡頭（假 DOM 收不到 dblclick，讀程式） */
{ const i = HTML.indexOf("editRenderer.domElement.addEventListener('dblclick'"), seg = i < 0 ? '' : HTML.slice(i, i + 400);
  ok(/assemblyTool === 'note' \|\| \(typeof DT === 'object' && DT\.on\)\) return;/.test(seg), '16 畫布 dblclick：基準面工具開著就讓路', seg.slice(0, 200)); }

ok(H.errs.length === 0, '沒有未處理的錯誤', H.errs);
console.log(`t119D pass ${P} fail ${F}`);
process.exit(0);
