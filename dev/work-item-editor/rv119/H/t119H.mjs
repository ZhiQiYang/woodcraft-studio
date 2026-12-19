// 119H 測試：墨線第二批（只彈一段：電腦拖曳／手機從起算端＋長度；選取工具點墨線開選單；右鍵料、面板列清除；步驟計數、是否為空、工料表、列印的「墨線 N 條」）
// 第 1 部分抽純函式直接測（照 h108 抽法）；第 2 部分用 rv117/int/h.mjs（整支模組在假 DOM 裡跑完，所有包裝層都生效）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs node rv119/H/t119H.mjs
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, nearV = (a, b, e = 1e-6) => a.length === b.length && a.every((v, i) => near(v, b[i], e));
const J = (o) => JSON.stringify(o);

/* ---------- 第 1 部分：純函式 ---------- */
const MODSRC = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8'), LN = MODSRC.replace(/\r/g, '').split('\n');
const fn = (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
const NAMES = ['mkStepN', 'mkPart', 'mkDragRange', 'mkPartFix', 'mkPartU', 'mkStartRev', 'mkSegLen'];
const X = new Function(NAMES.map(fn).join('\n') + `\nreturn { ${NAMES.join(', ')} };`)();
{ const seg = { s: { k: 'wood' }, f: '+z', a: [-600, 0, 13.5], b: [600, 0, 13.5], A: [-600, 900, -986.5], B: [600, 900, -986.5], dt: 'd1' }, p = X.mkPart(seg, 0.75, 0.25);
  ok(nearV(p.a, [-300, 0, 13.5]) && nearV(p.b, [300, 0, 13.5]) && nearV(p.A, [-300, 900, -986.5]) && nearV(p.B, [300, 900, -986.5]) && p.f === '+z' && p.dt === 'd1' && p.s === seg.s, 'mkPart：取 0.25–0.75 那一截（順序顛倒也行），局部與世界一起切，其他欄位保留', p);
  ok(J(seg.a) === '[-600,0,13.5]', 'mkPart 不改原本的段');
  const q = X.mkPart(seg, -1, 3); ok(nearV(q.a, seg.a) && nearV(q.b, seg.b), 'mkPart：超出 0–1 夾回整段'); }
ok(J(X.mkDragRange(1200, 298 / 1200, 813 / 1200)) === '[300,810]' && J(X.mkDragRange(1200, 813 / 1200, 298 / 1200)) === '[300,810]', 'mkDragRange：吸附到 10mm（不論拖的方向）');
ok(J(X.mkDragRange(1205, 0.001, 0.999)) === '[0,1205]' && J(X.mkDragRange(1205, 3 / 1205, 1201 / 1205)) === '[0,1205]', 'mkDragRange：離兩端 5mm 內貼到端點（段長不是 10 的倍數也拉得到底）');
ok(X.mkDragRange(1200, 0.5, 0.501) === null && X.mkDragRange(0, 0, 1) === null, 'mkDragRange：吸附後長度 0、段長 0 → null');
ok(J(X.mkDragRange(6, 0.1, 0.9)) === '[0,6]', 'mkDragRange：很短的段（薄板側面 6mm）拖過去＝整段');
ok(J(X.mkPartFix(4300, 1000.4, 500.6)) === '{"off":1000,"len":501}' && J(X.mkPartFix(4300, 4000, 999)) === '{"off":4000,"len":300}' && J(X.mkPartFix(4300, -50, 100)) === '{"off":0,"len":100}' && J(X.mkPartFix(4300, 99999, 10)) === '{"off":4300,"len":0}', 'mkPartFix：取整到 1mm、夾在 0–L、長度最多到另一端');
ok(J(X.mkPartFix(1205.5, 0, 99999)) === '{"off":0,"len":1205.5}', 'mkPartFix：長度拉到底＝剩下的全部（不會被取整切掉）');
ok(J(X.mkPartU(4000, 1000, 500, false)) === '[0.25,0.375]' && J(X.mkPartU(4000, 1000, 500, true)) === '[0.625,0.75]' && X.mkPartU(4000, 100, 0, false) === null && X.mkPartU(0, 0, 1, false) === null, 'mkPartU：從起算端算（rev＝從 b 端）；長度 0 → null');
ok(X.mkStartRev([-0.5, 0], [0.5, 0.1]) === false && X.mkStartRev([0.5, 0], [-0.5, 0.1]) === true && X.mkStartRev([0, -0.5], [0.05, 0.5]) === true && X.mkStartRev([0, 0.5], [0.05, -0.5]) === false, 'mkStartRev：偏橫從左端、偏直從下端（畫面 y 往下為正）');
{ const it = { assemblyItems: [{ instanceId: 'p', stepId: 'a' }], extraLayers: [{ id: 'l', stepId: 'a' }], site: [{ id: 'w' }], marks: [{ stepId: 'a', own: { k: 'wood', id: 'p' } }, { stepId: 'a', own: { k: 'layer', id: 'l' } }, { stepId: 'b', own: { k: 'site', id: 'w' } }, { stepId: 'a', own: { k: 'wood', id: 'gone' } }] };
  ok(X.mkStepN(it, 'a') === 2 && X.mkStepN(it, 'b') === 1 && X.mkStepN(it, new Set(['a', 'b'])) === 3 && X.mkStepN(it, 'c') === 0, 'mkStepN：一步／一組步驟的墨線條數，擁有者不在的不算');
  ok(X.mkStepN({ assemblyItems: [] }, 'a') === 0 && X.mkStepN(null, 'a') === 0, 'mkStepN：沒有 marks（舊資料）＝0'); }

/* ---------- 第 2 部分：整支模組（假 DOM） ---------- */
const H = await import(process.env.KIT_FILE + SP + 'rv117/int/h.mjs');
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s), DT = ev('DT');
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const lastLabel = () => { const h = M.getHistory(cur().id).undo; return h[h.length - 1]?.label; };
const undo = () => M.performUndo();
const wood = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const setup = () => {
  const it = newItem({ site: H.room({ w: 4000, d: 3000 }), assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] });
  it.assemblyItems.push(wood('p1', '立柱 A', 2400, [0, 1200, 0], [0, 0, Math.PI / 2]), wood('p2', '橫料 B', 1200, [0, 900, -1000]));
  save(); M.renderAll(false); ev('dtStart()'); ev("dtNew('y')"); ev('dtSetField(900)'); ev('dtCommit()'); return it;
};
const segOf = (id, f, dt) => DT.segs.find(g => g.s.id === id && (g.f === f || g.f2 === f) && (!dt || g.dt === dt));
const cam = ev('editCamera'), W = 800, Hh = 800;
ev('editRenderer.domElement = editRenderer.domElement'); const CV = ev('editRenderer.domElement');
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p, pt = 'mouse', x = {}) => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh, pointerType: pt, buttons: 0, button: 0, target: CV, ...x }; };
const own = (m) => ev('mkOwner')(cur(), m.own), w2 = (m) => { const s = own(m); return [ev('mkL2W')(s, m.a), ev('mkL2W')(s, m.b)]; };
const xs = (m) => [m.a[0], m.b[0]].sort((a, b) => a - b);
const orbit = () => ev('editOrbit.enabled');

sc('電腦：按住拖曳只彈一段', () => {
  setup(); shot([300, 1300, 500], [0, 900, -1000]); toasts.length = 0;
  const g = segOf('p2', '+z'); ok(g && near(Math.abs(g.a[0] - g.b[0]), 1200), '（前提）水平面 900 在橫料 B 前面切出整段 1200');
  const P0 = [-302, 900, -986.5], P1 = [213, 900, -986.5];
  ok(ev('mkDragDown')(scr(P0)) === true && DT.drag && orbit() === false, '在交線上按下：開始拖曳，先停用轉視角');
  ev('mkDragMove')(scr([-298, 900, -986.5], 'mouse', { buttons: 1 })); ok(!cur().marks?.length && ev('dtHiG.children.length') > 0, '移動 5px 以內：還是整段亮著，不建立');
  ev('mkDragMove')(scr(P1, 'mouse', { buttons: 1 })); const tip = String(ev('objTip.innerHTML'));
  ok(tip.includes('只彈這一段：長 510mm') && ev('dtHiG.children.length') > 0 && !cur().marks?.length, '拖曳中：亮起拖過的那一段、提示長度（吸附 10mm），放開前不建立', tip);
  ok(ev('mkDragUp')(scr(P1)) === true && !DT.drag && orbit() === true, '放開：結束拖曳、轉視角恢復');
  const m = cur().marks?.[0];
  ok(cur().marks?.length === 1 && m.own.id === 'p2' && m.f === '+z' && J(xs(m)) === '[-300,210]' && near(m.a[2], 13.5) && near(m.a[1], 0) && J(m.dm) === '[1200,33,27]' && m.dt === cur().datums[0].id, '只彈拖過的那一段：局部 x −300～210（端點吸附 10mm），貼在 +z 面、記得是哪個基準面', m);
  ok(lastLabel() === '彈墨線' && toasts.includes('已在『橫料 B』前面彈線，料移動時墨線會跟著走'), '復原標籤「彈墨線」、toast 跟整段一樣', toasts);
  undo(); ok(!cur().marks?.length, 'undo：拿掉'); M.renderAll(false);
  ev('mkDragDown')(scr(P0)); ev('mkDragMove')(scr(P1, 'mouse', { buttons: 1 })); ev('mkDragUp')(scr(P1)); ok(cur().marks.length === 1, '再拖一次（redo 用）');
  ev('mkDragDown')(scr([453, 900, -986.5])); ev('mkDragMove')(scr([520, 900, -986.5], 'mouse', { buttons: 1 })); ev('mkDragUp')(scr([520, 900, -986.5])); ok(cur().marks.length === 2 && J(xs(cur().marks[1])) === '[450,520]', '從交線另一處再拖一段：又多一條（不論段的方向，吸附結果一樣）', cur().marks[1]);
  toasts.length = 0; ev('mkSnap')({ ...ev('dtPick')(scr([600, 900, -986.5]), 30), seg: ev('mkPart')(segOf('p2', '+z'), ...(segOf('p2', '+z').a[0] < 0 ? [1050 / 1200, 1120 / 1200] : [80 / 1200, 150 / 1200])) }); ok(cur().marks.length === 2 && toasts.includes('這條已經彈過了'), '同一小段再彈：這條已經彈過了', toasts);
  undo(); ok(cur().marks.length === 1, 'undo（拿掉第二段）'); M.renderAll(false);
  ok(ev('mkDragDown')(scr([0, 900, -986.5])) === false && !DT.drag && orbit() === true, '在已彈的墨線上按下：不拖曳（點一下開選單，照舊）');
  const n0 = cur().marks.length; ok(ev('mkDragDown')(scr([450, 900, -986.5])) === true, '在交線（沒彈的部分）按下');
  ok(ev('mkDragUp')(scr([451, 900, -986.5])) === false && cur().marks.length === n0 && orbit() === true, '放開時移動 <5px：不在這裡建立，交給原本的點一下（整段）');
  ok(ev('mkDragDown')(scr([450, 900, -986.5], 'touch')) === false && ev('mkDragDown')(scr([450, 900, -986.5], 'mouse', { button: 2 })) === false && ev('mkDragDown')(scr([450, 900, -986.5], 'mouse', { shiftKey: true })) === false, '手指、右鍵、Shift 不會開始拖曳');
  ok(ev('mkDragDown')(scr([3000, 3000, 3000])) === false, '按在空白處：不拖曳（轉視角照舊）');
  ev('mkDragDown')(scr([450, 900, -986.5])); ev('mkDragMove')(scr([500, 900, -986.5], 'mouse', { buttons: 0 })); ok(!DT.drag && orbit() === true, '移動時已沒按著（在視窗外放開）：結束拖曳');
  ev('dtEnd()'); ok(ev('mkDragDown')(scr([450, 900, -986.5])) === false, '工具關著：不拖曳'); ev('dtStart()'); M.renderAll(false);
});
sc('雷射線也能只彈一段（世界段先切再轉局部）', () => {
  const it = cur(), s = ev('dtSolidOf')('site', it.site.find(x => x.name === '房間・後牆')), seg = { s, f: '+z', a: [-2000, 1000, -1500], b: [2000, 1000, -1500], w: 1, dt: 'dX' };
  const m = ev('mkFromSeg')(ev('mkPart')(seg, 0.25, 0.5), []); ok(m.own.id === s.id && J(m.a) === J([-1000, 1000 - s.pos[1], 75]) && J(m.b) === J([0, 1000 - s.pos[1], 75]), '雷射段 0.25–0.5：局部座標正確', m);
});
sc('手機：只彈一段（從起算端［±］到［長度］mm）', () => {
  shot([0, 1200, 1400], [0, 900, -1500]); toasts.length = 0; const n0 = cur().marks.length, wp = [1500, 900, -1500];
  ev('dtIdleTap')(scr(wp, 'touch')); ok(DT.cand && DT.cand.k === 'seg' && DT.cand.c.s.name === '房間・後牆', '點線：候選');
  let v = ev('dtTb()'); ok(v.html.includes('data-tb="dtpart">只彈一段') && v.html.includes('data-tb="dtsnap">彈線') && v.html.includes('data-tb="dtcx">取消'), '候選小條多一顆「只彈一段」，原本的［取消］［彈線］還在', v.html);
  ok(ev('mkPartAct')('dtpart') === true && DT.cand.part && DT.cand.part.off === 0 && near(DT.cand.part.len, 4300) && DT.cand.part.rev === (DT.cand.c.A[0] > DT.cand.c.B[0]), '按「只彈一段」：預設從起算端 0、長度＝全長；起算端＝畫面左邊那端', DT.cand.part);
  v = ev('dtTb()'); ok(v.html.includes('從起算端') && v.html.includes('長度') && v.html.includes('data-k="dtpo"') && v.html.includes('data-k="dtpl"') && v.html.includes('tb-u">mm') && v.html.includes('data-tb="dtprev">換另一端起算') && v.html.includes('data-tb="dtpall">改回整段') && v.html.includes('data-tb="dtpok">彈這一段') && v.vals.dtpo === 0 && v.vals.dtpl === 4300, '小條：從起算端［±］、長度［±］mm、換另一端起算、改回整段、［取消］［彈這一段］', v);
  ok(v.msg.includes('只彈一段：『房間・後牆』室內面，全長 4300mm，從亮點那一端起算'), '說明文字', v.msg);
  ok(ev('dtHiG.children.length') >= 2, '亮起那一段，起算端有亮點');
  ev('dtTbVal')('dtpo', 1000); ev('dtTbVal')('dtpl', 500); ok(DT.cand.part.off === 1000 && DT.cand.part.len === 500 && ev('dtTbGet')('dtpo') === 1000 && ev('dtTbGet')('dtpl') === 500, '打數字：從起算端 1000、長度 500');
  { const g = ev('dtTbGet')('dtpl'); ev('dtTbVal')('dtpl', Math.floor(g / 10 + 1e-6) * 10 + 10); ok(DT.cand.part.len === 510, '［＋10］', DT.cand.part.len); ev('dtTbVal')('dtpl', 500); }
  ev('dtTbVal')('dtpl', 99999); ok(DT.cand.part.len === 3300, '長度超過：夾到另一端（4300−1000）', DT.cand.part.len); ev('dtTbVal')('dtpl', 500);
  ok(cur().marks.length === n0, '確定前不建立');
  ok(ev('mkPartAct')('dtpok') === true && cur().marks.length === n0 + 1 && !DT.cand && lastLabel() === '彈墨線', '按「彈這一段」才建立、可復原');
  const m = cur().marks[cur().marks.length - 1], W2 = w2(m), wx = [W2[0][0], W2[1][0]].sort((a, b) => a - b);
  ok(J(wx) === '[-1150,-650]' && near(W2[0][1], 900) && near(W2[0][2], -1500), '從左端（x=−2150）起算 1000 到 1500：世界 x −1150～−650', W2);
  ev('dtIdleTap')(scr([1500, 900, -1500], 'touch')); ev('mkPartAct')('dtpart'); ev('mkPartAct')('dtprev'); ev('dtTbVal')('dtpo', 1000); ev('dtTbVal')('dtpl', 500); ev('mkPartAct')('dtpok');
  const m2 = cur().marks[cur().marks.length - 1], V2 = w2(m2); ok(cur().marks.length === n0 + 2 && J([V2[0][0], V2[1][0]].sort((a, b) => a - b)) === '[650,1150]', '換另一端起算：從右端算', V2);
  ev('dtIdleTap')(scr([1800, 900, -1500], 'touch')); ev('mkPartAct')('dtpart'); ev('mkPartAct')('dtpall'); ok(DT.cand && !DT.cand.part && ev('dtTb()').html.includes('data-tb="dtpart"'), '改回整段：回到原本的候選小條');
  ev('mkPartAct')('dtpart'); ev('dtTbVal')('dtpl', 0); toasts.length = 0; ev('mkPartAct')('dtpok'); ok(cur().marks.length === n0 + 2 && toasts.includes('長度太短，請加長一點') && DT.cand, '長度 0：提示，不建立');
  ev('mkPartAct')('dtcx'); ev('mkTbAct')('dtcx'); ok(!DT.cand, '［取消］');
  undo(); undo(); ok(cur().marks.length === n0, 'undo 兩次回到原狀');
});
sc('選取工具下點墨線：開同一個小選單', () => {
  shot([300, 1300, 500], [0, 900, -1000]); M.renderAll(false);
  ev('dtEnd()'); A.assemblyTool = 'translate'; A.selectedObjs = []; M.renderAll(false); ev('ctxItems = []');
  const mk = cur().marks.find(m => m.own.id === 'p2'), mid = [(-300 + 210) / 2, 900, -986.5];
  ev('editTap')(scr(mid)); const it = ev('ctxItems');
  ok(it.length === 1 && it[0].label === '刪除這條墨線' && !A.selectedObjs.length, '工具關著、選取工具：點墨線開小選單（不選料）', it.map(x => x.label));
  it[0].run(); ok(!cur().marks.some(m => m.id === mk.id) && lastLabel() === '刪除墨線', '刪除這條墨線（可復原）'); undo(); ok(cur().marks.some(m => m.id === mk.id), 'undo');
  M.renderAll(false); ev('ctxItems = []'); ev('editTap')(scr([500, 900, -986.5])); ok(ev('ctxItems').length === 0 && A.selectedObjs.length === 1 && A.selectedObjs[0].id === 'p2', '點沒彈過的交線：不彈線、不開選單，照舊選料', A.selectedObjs);
  A.selectedObjs = []; M.renderAll(false); ev('setAnno(false, true)'); ev('ctxItems = []'); ev('editTap')(scr(mid)); ok(ev('ctxItems').length === 0, '標註關掉（墨線看不到）：點不到'); ev('setAnno(true, true)');
  A.selectedObjs = []; M.renderAll(false); A.assemblyTool = 'fastener'; ev('ctxItems = []'); const nf = cur().fasteners.length; ev('editTap')(scr(mid)); ok(ev('ctxItems').length === 0 && cur().fasteners.length === nf + 1, '放固定點模式：照舊放固定點'); undo(); A.assemblyTool = 'translate';
  M.renderAll(false); ev('ctxItems = []'); ev('editTap')(scr(mid, 'mouse', { shiftKey: true })); ok(ev('ctxItems').length === 0, 'Shift 點（加選）：不開選單');
  A.selectedObjs = []; M.renderAll(false);
});
sc('右鍵料：清除這支料的墨線（N）', () => {
  const seg = segOf('p2', '-z'); ev('mkSnap')({ k: 'seg', seg: { ...seg }, s: seg.s, f: seg.f, A: seg.A, B: seg.B });
  const n = cur().marks.filter(m => m.own.id === 'p2').length; ok(n === 2, '（前提）橫料 B 上有 2 條');
  A.selectedObjs = [{ kind: 'wood', id: 'p2' }]; const L = M.objectMenuItems(null).filter(x => x && x !== '-'), item = L.find(x => /墨線/.test(x.label));
  ok(item && item.label === '清除這支料的墨線（2）' && item.danger, '多一項「清除這支料的墨線（N）」', L.map(x => x.label));
  const L2 = M.objectMenuItems(null), di = L2.findIndex(x => x && x.label === '刪除'), ci = L2.findIndex(x => x && /墨線/.test(x.label)); ok(ci >= 0 && ci < di, '排在「刪除」上面', L2.map(x => x && x.label));
  toasts.length = 0; item.run(); ok(!cur().marks.some(m => m.own.id === 'p2') && toasts.includes('已清除 2 條墨線') && lastLabel() === '清除墨線', '清除：toast「已清除 N 條墨線」、可復原', toasts);
  undo(); ok(cur().marks.filter(m => m.own.id === 'p2').length === 2, 'undo 回來');
  A.selectedObjs = [{ kind: 'wood', id: 'p1' }]; ok(!M.objectMenuItems(null).some(x => x && /墨線/.test(x.label)), 'N=0（這支料沒有墨線）：不顯示');
  A.selectedObjs = [{ kind: 'wood', id: 'p1' }, { kind: 'wood', id: 'p2' }]; ok(M.objectMenuItems(null).some(x => x && x.label === '清除這 2 件的墨線（2）'), '選兩件：清除這 2 件的墨線（N）');
  A.selectedObjs = [];
});
sc('面板每一列：清除這個面彈的墨線（N 條）', () => {
  ev('dtStart()'); ev("dtNew('x')"); ev('dtSetField(400)'); ev('dtCommit()'); const [d0, d1] = cur().datums;
  const n0 = cur().marks.filter(m => m.dt === d0.id).length, html = ev('dtPanelHtml')(cur());
  ok(n0 >= 2 && html.includes(`data-dt="clrmk" data-id="${d0.id}">清除這個面彈的墨線（${n0} 條）</button>`), '有彈過墨線的面：列上有「清除這個面彈的墨線（N 條）」', html.slice(0, 200));
  ok(!html.includes(`data-dt="clrmk" data-id="${d1.id}"`) && (html.match(/data-dt="clrmk"/g) || []).length === 1, '還沒彈過的面（N=0）：不顯示');
  cur().marks[0].dt = 'dtGone'; const keep = cur().marks[0].id;
  toasts.length = 0; ok(ev('mkClearDt')(d0.id) === n0 - 1 && !cur().marks.some(m => m.dt === d0.id) && cur().marks.some(m => m.id === keep) && toasts.includes(`已清除 ${n0 - 1} 條墨線`) && lastLabel() === '清除墨線', '清除：只刪這個面彈的，別的面的留著、toast、可復原', toasts);
  ok(!ev('dtPanelHtml')(cur()).includes('data-dt="clrmk"'), '清完：按鈕消失');
  undo(); ok(cur().marks.filter(m => m.dt === d0.id).length === n0 - 1, 'undo 回來'); cur().marks[0].dt = d0.id; save();
});
sc('步驟計數、是否為空、工料表、列印', () => {
  { const g = segOf('p2', '-y') || segOf('p1', '+z'); ev('mkSnap')({ k: 'seg', seg: { ...g }, s: g.s, f: g.f, A: g.A, B: g.B }); }
  const it = cur(), s2 = it.assemblySteps[1]; it.marks.slice(0, 2).forEach(m => { m.stepId = 's2'; }); save(); M.renderAll(false);
  const n2 = it.marks.filter(m => m.stepId === 's2').length, n1 = it.marks.length - n2; ok(n2 === 2 && n1 > 0, '（前提）3-2 只有墨線、沒有料');
  ok(ev('stepCounts109')(it, 's2').mk === 2 && ev('stepCounts109')(it, 's1').mk === n1, 'stepCounts109：多 mk（刪步驟時「裡有…墨線 N 條」、只有墨線也不算空步驟）');
  const x = ev('stepExtras')(it, s2), h = ev('stepExtrasHtml')(it, s2), pr = ev('stepExtrasPrint')(it, s2);
  ok(x.mk === 2 && h.includes('<div class="sx-dims">墨線 2 條</div>') && pr.includes('<br><b>墨線</b> 2 條'), '工料表（時序導覽同一個）、列印：墨線 N 條', [h, pr]);
  const defs = ev('buildVisibleFlowNodeDefs')(it), d2 = defs.find(d => d.key === 's2'), d1 = defs.find(d => d.key === 's1');
  ok(d2 && d2.stats.includes('+墨線 2 條') && !d2.stats.includes('尚未放置物件') && d1.stats.includes(`+墨線 ${n1} 條`), '流程卡片：「+墨線 N 條」，只有墨線的步驟不再寫「尚未放置物件」', [d1.stats, d2.stats]);
  ok(ev('subChipMeta')(it, 's2') === '墨線 2 條' && ev('subChipMeta')(it, 's1').endsWith(` · 墨線 ${n1} 條`), '步驟條：「墨線 N 條」（只有墨線不寫「還沒放料」）', [ev('subChipMeta')(it, 's1'), ev('subChipMeta')(it, 's2')]);
  it.assemblySteps.forEach(s => { s.phase = '骨架階段'; }); it.collapsedPhases = ['骨架階段']; const ps = ev('buildVisibleFlowNodeDefs')(it).find(d => d.kind === 'phaseSummary'); ok(ps && ps.stats.includes(`+墨線 ${it.marks.length} 條`), '階段摘要卡片：整個階段的墨線條數', ps && ps.stats);
  it.assemblySteps.forEach(s => { delete s.phase; }); delete it.collapsedPhases;
  ok(MODSRC.includes("mk ? `墨線 ${mk} 條` : ''].filter(Boolean).join('；')"), '工料總表 CSV：施工步驟備註欄也帶「墨線 N 條」');
});
sc('舊資料（沒有 marks）：輸出不變', () => {
  const it = newItem({ assemblySteps: [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }] }); it.assemblyItems.push(wood('q1', '料', 1000, [0, 500, 0])); save(); M.renderAll(false);
  const snap = () => J([ev('buildVisibleFlowNodeDefs')(it).map(d => ({ ...d, animateStepIds: d.animateStepIds ? [...d.animateStepIds] : null })), it.assemblySteps.map(s => [ev('stepExtrasHtml')(it, s), ev('stepExtrasPrint')(it, s), ev('subChipMeta')(it, s.id), J(ev('stepCounts109')(it, s.id))])]);
  const a = snap(); ok(!a.includes('墨線') && a.includes('尚未放置物件') && a.includes('還沒放料') && ev('stepExtrasHtml')(it, it.assemblySteps[1]) === '' && ev('stepExtrasPrint')(it, it.assemblySteps[1]) === '', '沒有 marks：不出現「墨線」，空步驟照舊', a.slice(0, 300));
  it.marks = []; ok(snap() === a, 'marks 是空陣列：跟沒有這個鍵一樣'); delete it.marks;
  A.selectedObjs = [{ kind: 'wood', id: 'q1' }]; ok(!M.objectMenuItems(null).some(x => x && /墨線/.test(x.label)), '右鍵選單：沒有墨線項目'); A.selectedObjs = [];
  ok(!ev('dtPanelHtml')(it).includes('clrmk'), '面板：沒有清除按鈕');
  const v = M.validateWorkItem(JSON.parse(J(it))).item; ok(!('marks' in v) && !('datums' in v), '存檔白名單：不會多出鍵');
  ok(H.errs.length === 0, '沒有未處理的錯誤', H.errs);
});
console.log(`t119H pass ${P} fail ${F}`);
process.exit(0);
