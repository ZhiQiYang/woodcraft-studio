// 120B 測試：Muse 第十九輪（手機 540×1104 觸控：選取小卡蓋住參考線小條、放開提示看不出方向、拖曳被系統取消、側欄、按鈕列）
// 用法（工具箱資料夾，先 . ./env.sh）：node rv120/B/t120B.mjs（MOD 預設 mod87.mjs）
// 修改前：MOD=rv120/B/preB.mjs node rv120/B/t120B.mjs（每一項至少一條失敗）
// 整支模組跑在 rv119/T/hT.mjs（假 DOM＋本機 three 0.186，畫布 800×800）。版面、手指拖曳、側欄、按鈕列捲動另在瀏覽器驗過
// （three 0.160；540×1104／390×844／844×390 觸控、1920×959／900×700 滑鼠）：br/v120B-touch.cjs、br/v120B-mouse.cjs。
// 假 DOM 做不到的（「已選取…」提示不掛復原鈕、側欄、多選寫「整組調整」、按鈕列淡出與捲動）只在瀏覽器驗。
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('  ✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M, newItem, save } = H, ev = (s) => M.ev(s), J = JSON.stringify;
const has = (f) => ev(`typeof ${f}`) === 'function';
const scs = []; const sc = (name, f) => scs.push([name, f]);
const wd = (id, pos) => ({ instanceId: id, stepId: 's1', cutReqId: 'c1', name: '角材', w: 27, h: 33, length: 600, pos, rot: [0, 0, 0], color: '#e09f3e' });
const setup = () => { newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }], assemblyItems: [wd('a', [0, 13.5, 0]), wd('b', [300, 13.5, 0])] }); save(); M.renderAll(false); M.historyMap.clear(); };

sc('2 【中】放開提示寫出方向與軸（修改前只有「已移動 607 mm」）', () => {
  ok(has('mvSay'), '有 mvSay');
  if (!has('mvSay')) return;
  const s = (x, y, z) => ev(`mvSay({ x: ${x}, y: ${y}, z: ${z} })`);
  ok(s(0, 765.4, 0) === '已往上移 765 mm（ΔY +765）', '只往上', s(0, 765.4, 0));
  ok(s(0, -120, 0) === '已往下移 120 mm（ΔY -120）', '只往下', s(0, -120, 0));
  ok(s(-300, 0, 0.2) === '已往左移 300 mm（ΔX -300）', '只往左（0.2mm 不算）', s(-300, 0, 0.2));
  ok(s(0, 0, 800) === '已往前移 800 mm（ΔZ +800）', '只往前', s(0, 0, 800));
  ok(s(112, 1277, 0) === '已移動 ΔX +112　ΔY +1277 mm', '兩個方向（例如吸附貼牆也動到側向）都列出', s(112, 1277, 0));
});

sc('3 【中】拖把手時被系統手勢取消（pointercancel）→ 當成放開，不卡在拖曳中', () => {
  ok(has('gzCancelDrag'), '有 gzCancelDrag');
  if (!has('gzCancelDrag')) return;
  setup(); ev(`appState.editStep = 3; appState.selectedObjs = [{ kind: 'wood', id: 'a' }]; buildEditScene(false);`);
  ok(ev('!!transformControls.object'), '把手掛上了');
  ev(`window.__dc = []; transformControls.addEventListener('dragging-changed', (e) => window.__dc.push(e.value)); transformControls.dragging = true; editOrbit.enabled = false;`);
  const r = ev(`gzCancelDrag({ pointerType: 'touch', pointerId: 1, clientX: 400, clientY: 400 })`);
  ok(r === true, '拖曳中取消 → 有處理', r);
  ok(ev('transformControls.dragging') === false, '取消後不再是拖曳中', ev('transformControls.dragging'));
  const dc = JSON.parse(ev('JSON.stringify(window.__dc)')); ok(dc.filter(v => v === false).length === 1 && dc[dc.length - 1] === false, '送出一次「拖曳結束」（後續存檔、提示、orbit 恢復都接這個）', dc);
  ok(ev(`gzCancelDrag({ pointerType: 'touch' })`) === false, '沒在拖：不做事');
});

sc('1 【中】選取小卡蓋住參考線小條 → 小條抬到小卡上方；抬上去會蓋到移動把手就再往上／不抬', () => {
  ok(has('ipLift'), '有 ipLift');
  if (!has('ipLift')) return;
  ev(`window.__ipr = ipPeekRect; ipPeekRect = () => ({ left: 14, top: 700, right: 452, bottom: 750, width: 438, height: 50 });`); /* 選取小卡在畫布下緣 */
  const P0 = `(() => { const P = { style: { display: 'flex', v: {}, setProperty(k, x) { this.v[k] = x; }, getPropertyValue(k) { return this.v[k] || ''; } }, getBoundingClientRect: () => ({ left: 20, top: 690, right: 520, bottom: 734, width: 500, height: 44 }) }; window.__P = P; return P; })()`;
  const lift = (gz, H8 = 800) => ev(`(() => { const R = { left: 0, top: 0, width: 800, height: ${H8}, right: 800, bottom: ${H8} }; editCanvasWrap.getBoundingClientRect = () => R; window.__igr ||= ipGizmoRect; ipGizmoRect = () => (${J(gz)}); const ok = ipLift(${P0}, '--gd-b'); return JSON.stringify([ok, window.__P.style.v['--gd-b'] || null]); })()`);
  let r = JSON.parse(lift(null)); ok(r[0] === true && r[1] === '40px', '沒把手：抬到小卡上方 6px（底邊 734→694）', r);
  /* 120D 改規則：會蓋把手時不再抬到把手上方（會飄到畫面中央），改放畫布上方那排的下面（這裡假設那排底在 100px） */
  ev('if (typeof ipTopY === "function") { window.__itop ||= ipTopY; ipTopY = () => 100; }');
  r = JSON.parse(lift({ l: 200, r: 340, t: 600, b: 720 })); ok(r[0] === true && r[1] === '590px', '直式：抬上去會蓋把手 → 放畫布上方（底邊 144）', r);
  ev('window.__ild ||= ipLand; ipLand = () => true'); r = JSON.parse(lift({ l: 200, r: 340, t: 600, b: 720 })); ev('ipLand = window.__ild'); ok(r[0] === true && r[1] === '590px', '橫向：小卡上方會蓋把手 → 也放畫布上方（120E：不再和小卡重疊）', r);
  r = JSON.parse(lift({ l: 200, r: 340, t: 120, b: 690 })); ok(r[0] === true && r[1] === '590px', '上下都會蓋到把手：上方那格縮窄到把手右邊（346～786；120E）', r);
  ev('if (window.__itop) ipTopY = window.__itop');
  r = JSON.parse(lift({ l: 600, r: 740, t: 600, b: 720 })); ok(r[0] === true && r[1] === '40px', '把手在旁邊（不重疊）：照常抬', r);
  ev('ipPeekRect = window.__ipr; ipGizmoRect = window.__igr; editCanvasWrap.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 })');
});

for (const [name, f] of scs) { const f0 = F; try { f(); } catch (e) { F++; console.log('  ✗ 例外', e.message); } console.log((F === f0 ? '✓ ' : '✗ ') + name); }
console.log(`t120B pass ${P} fail ${F}`);
process.exit(0);
