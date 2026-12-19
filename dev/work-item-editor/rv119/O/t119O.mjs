// 119O 測試：選取工具滑過料的物件提示（#obj-tip）要跟點選一致
// 病因：tipTick 只用游標正中一條射線找料，點選（editTap）卻用 tolPick（±10px 容許範圍）而且跳過鎖住的前面步驟。
//       有房間的工項畫面要框整個房間，骨架角材在畫面上只有 4–6px 寬，游標稍微偏一點就沒有提示，但點下去照樣選得到。
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/O/t119O.mjs
// 修前對照：MOD=rv119/O/preO.mjs HTML=rv119/O/preO.html node rv119/O/t119O.mjs
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/L/hL.mjs');
const { M, A, newItem, save, room } = H, ev = (s) => M.ev(s), THREE = M.THREE;
const sc = (name, f) => { try { f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const wd = (id, name, length, pos, stepId = 's1') => ({ instanceId: id, stepId, cutReqId: null, name, w: 27, h: 33, length, pos, rot: [0, 0, 0], color: '#e09f3e' });
if (!globalThis.CSS) globalThis.CSS = { escape: (x) => String(x) };
ev('editRenderer.domElement = editRenderer.domElement');
const cam = ev('editCamera'), W = 800, Hh = 800;
const shot = (pos, at) => { cam.position.set(...pos); cam.lookAt(...at); cam.aspect = 1; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ev('editScene.updateMatrixWorld(true)'); };
const scr = (p) => { ev('editScene.updateMatrixWorld(true)'); const v = new THREE.Vector3(...p).project(cam); return { clientX: (v.x + 1) / 2 * W, clientY: (1 - v.y) / 2 * Hh }; };
const evt = (pt, x = {}) => ({ ...pt, pointerType: 'mouse', buttons: 0, button: 0, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, target: ev('editRenderer.domElement'), pointerId: 1, ...x });
/* 跑一次真的 tipTick，回傳提示的內容（'' ＝沒有提示） */
/* 場景重建後，真的畫面在下一格繪製時才更新 matrixWorld；滑過／點擊都發生在那之後 */
const frame = () => ev('editScene.updateMatrixWorld(true)');
const tip = (e) => { frame(); ev("objTip.innerHTML = ''"); globalThis.__tipE = e; ev('tipEvt = globalThis.__tipE; tipTick()'); return String(ev('objTip.innerHTML') || ''); };
/* 游標正中那一條射線打不打得到料（不含容許範圍） */
const exactHit = (e) => { const ray = new THREE.Raycaster(), p = new THREE.Vector2(e.clientX / W * 2 - 1, -(e.clientY / Hh) * 2 + 1); ray.setFromCamera(p, cam); return ray.intersectObjects(M.editContentGroup.children.filter(c => c.userData?.kind), true).length > 0; };
const tap = (e) => { frame(); A.selectedObjs = []; ev('editTap')(e); return A.selectedObjs.map(s => s.id).join(); };
const setup = (parts, steps = [{ id: 's1', title: '骨架' }]) => {
  const it = newItem({ site: [...room({ w: 4000, d: 3000 })], assemblySteps: steps }); it.assemblyItems.push(...parts);
  A.activeSubStepId = steps[steps.length - 1].id; A.assemblyTool = 'translate'; A.lockPreviousSteps = false; A.hiddenObjKeys = new Set(); A.selectedObjs = [];
  save(); M.renderAll(false); return it;
};

/* 1) 有房間、遠看的細角材：游標偏 7px（正中射線打不到），點下去選得到 → 滑過也要有提示 */
sc('遠看細料：偏一點也有提示', () => {
  setup([wd('b1', '主料 2424mm', 2400, [0, 2400, 0])]); shot([0, 2400, 6000], [0, 2400, 0]);
  const c = scr([0, 2400, 0]), up = scr([0, 2400 + 16.5, 13.5]), px = Math.abs(c.clientY - up.clientY) * 2;
  ok(px > 3 && px < 7, '前提：角材在畫面上只有幾 px 寬', px.toFixed(2));
  const on = evt(c), off = evt({ clientX: c.clientX, clientY: c.clientY + 7 }), far = evt({ clientX: c.clientX, clientY: c.clientY + 40 });
  ok(exactHit(on), '前提：正中射線打得到料'); ok(!exactHit(off), '前提：偏 7px 正中射線打不到料');
  ok(/主料 2424mm/.test(tip(on)), '游標正中在料上：有提示（原本就有）', tip(on));
  ok(tap(off) === 'b1', '前提：偏 7px 點下去選得到這支料', A.selectedObjs);
  A.selectedObjs = []; M.renderAll(false);
  const t = tip(off); ok(/主料 2424mm/.test(t) && /步驟 3-1/.test(t), '偏 7px 滑過：顯示這支料的提示（跟點選一致）', t);
  ok(tap(far) === '', '前提：偏 40px 點下去選不到'); A.selectedObjs = []; M.renderAll(false);
  ok(tip(far) === '', '偏 40px（點不到的地方）：沒有提示', tip(far));
});

/* 2) 鎖住前面步驟：前一步的料擋在前面，點選會穿過去選目前步驟的料 → 提示也顯示目前步驟的料 */
sc('鎖住的前一步料不擋提示', () => {
  setup([wd('old', '前一步的料', 2400, [0, 2400, 300], 's1'), wd('cur', '這一步的料', 2400, [0, 2400, 0], 's2')], [{ id: 's1', title: '骨架' }, { id: 's2', title: '補強' }]);
  shot([0, 2400, 6000], [0, 2400, 0]); const e = evt(scr([0, 2400, 0]));
  A.lockPreviousSteps = false; M.renderAll(false);
  ok(/前一步的料/.test(tip(e)), '沒鎖：提示前面那支（擋在前面）', tip(e));
  ok(tap(e) === 'old', '沒鎖：點選也是前面那支'); A.selectedObjs = []; M.renderAll(false);
  A.lockPreviousSteps = true; M.renderAll(false);
  ok(tap(e) === 'cur', '前提：鎖住後點選穿過前一步的料，選到這一步的料'); A.selectedObjs = []; M.renderAll(false);
  const t = tip(e); ok(/這一步的料/.test(t) && /步驟 3-2/.test(t), '鎖住後滑過：提示這一步的料（跟點選一致）', t);
  A.lockPreviousSteps = false;
});

/* 3) 隱藏的料不擋（隱藏的料本來就不畫進場景，回歸檢查） */
sc('隱藏的料不擋提示', () => {
  setup([wd('h1', '隱藏的料', 2400, [0, 2400, 300]), wd('v1', '看得到的料', 2400, [0, 2400, 0])]); shot([0, 2400, 6000], [0, 2400, 0]);
  A.hiddenObjKeys = new Set([ev("selKey('wood', 'h1')")]); M.renderAll(false);
  const e = evt(scr([0, 2400, 0])), t = tip(e); ok(/看得到的料/.test(t), '前面那支隱藏：提示後面看得到的料', t);
  A.hiddenObjKeys = new Set();
});

/* 4) 原本就不顯示提示的狀況照舊 */
sc('其他狀況照舊', () => {
  setup([wd('b1', '主料 2424mm', 2400, [0, 2400, 0])]); shot([0, 2400, 6000], [0, 2400, 0]);
  const c = scr([0, 2400, 0]);
  ok(tip(evt(c, { buttons: 1 })) === '', '按著滑鼠拖曳中：沒有提示');
  A.assemblyTool = 'fastener'; ok(tip(evt(c)) === '', '固定點工具：沒有提示'); A.assemblyTool = 'translate';
  A.editStep = 2; ok(tip(evt(c)) === '', '不在第 3 步：沒有提示'); A.editStep = 3;
});

/* 5) 靜態：tipTick 用 tolPick，挑的料跟 editTap 一樣（wood／layer／fastener、跳過鎖住的步驟） */
{
  const HT = fs.readFileSync(process.env.HTML || SP + 'build2/work-item-editor.html', 'utf8').replace(/\r\n/g, '\n');
  const body = (HT.match(/function tipTick\(\) \{[\s\S]*?\n\}/) || [''])[0];
  ok(/tolPick\(e, /.test(body), 'tipTick 用 tolPick（跟點選一樣有容許範圍）');
  ok(/appState\.lockPreviousSteps/.test(body), 'tipTick 跳過鎖住的前面步驟');
}
ok(!H.errs.length, '沒有未處理的例外', H.errs);
console.log(`t119O pass ${P} fail ${F}`);
process.exit(0);
