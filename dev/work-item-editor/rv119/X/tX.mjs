// 119X 測試：Duet 第十六輪 7 項
// 用法（scratchpad 資料夾）：node rv119/X/tX.mjs（MOD 預設 mod87.mjs）；修改前：MOD=rv119/X/preX.mjs node rv119/X/tX.mjs（每一項至少一條失敗）
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d.slice(0, 400) : JSON.stringify(d)?.slice(0, 400)); } };
const _err = console.error; console.error = () => {};
const H = await import(process.env.KIT_FILE + SP + 'rv119/T/hT.mjs');
console.error = _err;
const { M, A, newItem, save, cur, toasts } = H, ev = (s) => M.ev(s);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const wd = (id, name, length, pos, rot = [0, 0, 0], stepId = 's1') => ({ instanceId: id, stepId, cutReqId: 'c1', name, w: 27, h: 33, length, pos, rot, color: '#e09f3e' });
const setup = (parts, x = {}) => { const it = newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }], ...x }); parts.forEach(p => it.assemblyItems.push(p)); save(); M.renderAll(false); M.historyMap.clear(); toasts.length = 0; return cur(); };
const pos = (id) => cur().assemblyItems.find(q => q.instanceId === id)?.pos;
const has = (re) => toasts.some(t => re.test(t));

/* ---------- 假 DOM：固定畫布 800×800，讓射線、把手可以算 ---------- */
ev('editRenderer.domElement = editRenderer.domElement');
const DOM = ev('editRenderer.domElement');
ev('editRenderer.domElement.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 })');
ev('if (transformControls.domElement) transformControls.domElement.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 800, right: 800, bottom: 800 })');
const LS = () => (globalThis.__LS || []);
const isCap = x => x.o === true || !!(x.o && x.o.capture);
const fireL = (L, ty, props) => { let stopped = false; const e = { type: ty, button: 0, buttons: 1, pointerType: 'mouse', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...props, target: DOM, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { stopped = true; }, stopImmediatePropagation() { stopped = true; } };
  for (const l of L) { if (stopped) break; try { l.fn(e); } catch (err) {} } return e; };
const fireWin = (ty, p) => { const L = LS().filter(x => x.n === 'window' && x.ty === ty); return fireL([...L.filter(isCap), ...L.filter(x => !isCap(x))], ty, p); };
/* pointerdown：window 捕獲 → editCanvasWrap 捕獲（直接拖料那兩個） */
const down = async (p) => { const W = LS().filter(x => x.ty === 'pointerdown'); fireL([...W.filter(x => x.n === 'window' && isCap(x)), ...W.filter(x => x.n !== 'window' && String(x.fn).includes('bodyDrag'))], 'pointerdown', p); await Promise.resolve(); await Promise.resolve(); };
const cam = () => ev(`(() => { editCamera.position.set(0, 3000, 2500); editCamera.lookAt(0, 1000, 100); if (editOrbit) editOrbit.target.set(0, 1000, 100); editCamera.updateMatrixWorld(true); editCamera.updateProjectionMatrix(); editContentGroup.updateMatrixWorld(true); transformControls.camera = editCamera; const hp = typeof transformControls.getHelper === 'function' ? transformControls.getHelper() : transformControls; hp.updateMatrixWorld(true); return 1; })()`);
const scr = (x, y, z) => JSON.parse(ev(`(() => { const v = new THREE.Vector3(${x}, ${y}, ${z}).project(editCamera); return JSON.stringify([(v.x + 1) / 2 * 800, (1 - v.y) / 2 * 800]); })()`));
const hover = (p) => ev(`(() => { transformControls.axis = null; transformControls.pointerHover(transformControls._getPointer({ clientX: ${p[0]}, clientY: ${p[1]}, button: 0 })); return transformControls.axis; })()`);
const bd = () => ev('JSON.stringify(bodyDrag ? { on: bodyDrag.on, ref: bodyDrag.ref, n: bodyDrag.group ? bodyDrag.group.length : 0 } : null)');
const reset = () => { ev('bodyDrag = null; editOrbit.enabled = true; transformControls.axis = null; transformControls.dragging = false; transformControls.enabled = true; if (typeof gzOffTC !== "undefined") gzOffTC = false;'); };

{ // 1a 多選：按在「非把手那支」的料上（把手看不見的點選範圍蓋過來）→ 直接拖整組，打 300 Enter 有效
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 200])]);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }]; M.buildEditScene(false); cam();
  const pa = scr(-60, 1016.5, 0);
  ok(ev('transformControls.object && transformControls.object.userData.id') === 'b', '把手在最後選的 b 上');
  const ax0 = hover(pa); ok(!!ax0, '前提：a 這一點在 b 把手看不見的點選範圍裡（重現 Duet 情境）', ax0);
  reset(); await down({ clientX: pa[0], clientY: pa[1] });
  const b0 = JSON.parse(bd() || 'null');
  ok(b0 && b0.ref && b0.ref.id === 'a', '按在 a 上 → 開始直接拖料（修改前讓給把手，bodyDrag＝null）', bd());
  ok(ev('transformControls.enabled') === false, '這次按下暫時關掉把手（避免把手同時拖）', ev('transformControls.enabled'));
  for (let i = 1; i <= 5; i++) fireWin('pointermove', { clientX: pa[0] + i * 20, clientY: pa[1] });
  const b1 = JSON.parse(bd() || 'null'); ok(b1 && b1.on && b1.n === 2, '拖起來是整組 2 支', bd());
  ['3', '0', '0'].forEach(k => fireWin('keydown', { key: k })); fireWin('keydown', { key: 'Enter' });
  ok(pos('a') && pos('a')[0] === 300 && pos('b')[0] === 300, '打 300 Enter：兩支都剛好往右 300', [pos('a'), pos('b')]);
  ok(pos('a')[2] === 0 && pos('b')[2] === 200 && pos('a')[1] === 1000, '其他軸不變', [pos('a'), pos('b')]);
  ok(has(/^已往右移 300mm/) && !has(/先往要移的方向拖一點/), '提示「已往右移 300mm」，沒有「先往要移的方向拖一點」', toasts);
  fireWin('pointerup', { buttons: 0 }); ok(ev('transformControls.enabled') === true, '放開後把手恢復', ev('transformControls.enabled'));
  M.performUndo(); ok(pos('a')[0] === 0 && pos('b')[0] === 0, 'Ctrl+Z 一次回原位', [pos('a'), pos('b')]);
}
{ // 1b 多選：按在帶把手那支（b）的料身上、不是看得到的把手 → 也是直接拖整組
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 450])]);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }]; M.buildEditScene(false); cam();
  const pb = scr(-250, 1016.5, 450); const ax = hover(pb); ok(!!ax, '前提：b 的左端在 b 把手的點選範圍裡', ax);
  reset(); await down({ clientX: pb[0], clientY: pb[1] });
  ok(JSON.parse(bd() || 'null')?.ref?.id === 'b', '按 b 料身 → 直接拖料（修改前給把手）', bd());
  for (let i = 1; i <= 4; i++) fireWin('pointermove', { clientX: pb[0], clientY: pb[1] + i * 25 });
  const g = JSON.parse(bd() || 'null'); ok(g && g.on && g.n === 2, '整組 2 支一起拖', bd());
  const dz = pos('a') ? ev("bodyDrag ? Math.round(bodyDrag.main.m.position.z - bodyDrag.main.p0.z) : 0") : 0; ok(Math.abs(dz) > 20, '往下拖 → 真的有動（前後方向）', dz);
  fireWin('pointerup', { buttons: 0 }); ok(Math.abs(pos('a')[2] - 0) > 20 && Math.abs(pos('b')[2] - 450) > 20 && Math.abs((pos('b')[2] - pos('a')[2]) - 450) < 0.2, '放開：兩支都移了、間距不變', [pos('a'), pos('b')]);
}
{ // 1c 多選：按在看得到的把手（X 箭頭頭）上 → 照舊給把手
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 450])]);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }]; M.buildEditScene(false); cam();
  const hp = JSON.parse(ev(`(() => { const g = transformControls._gizmo.gizmo.translate; let best = null; g.children.forEach(c => { if (c.name !== 'X' || !c.visible) return; const w = new THREE.Vector3(); c.getWorldPosition(w); if (!best || w.x > best[0]) best = [w.x, w.y, w.z]; }); return JSON.stringify([best]); })()`));
  const tip = hp.map(w => scr(...w)).find(Boolean);
  reset(); await down({ clientX: tip[0], clientY: tip[1] });
  ok(ev('bodyDrag') === null && ev('transformControls.enabled') === true && !!ev('transformControls.axis'), '按在 X 箭頭上 → 給把手（不直接拖料、把手沒關）', [bd(), ev('transformControls.axis')]);
  reset();
}
{ // 1d 單選：按在料上碰到把手範圍 → 照舊給把手（單選行為不變）
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0])]);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }]; M.buildEditScene(false); cam();
  const pa = scr(-60, 1016.5, 0); const ax = hover(pa); ok(!!ax, '前提：碰到把手範圍', ax);
  reset(); await down({ clientX: pa[0], clientY: pa[1] });
  ok(ev('bodyDrag') === null && ev('transformControls.enabled') === true, '單選：照舊給把手', bd());
  reset();
}
{ // 1e 多選、沒選的料 → 照舊（不在這次修改範圍）；滑鼠先滑過把手（axis 已有值）再按在選取的料上 → 也能直接拖
  setup([wd('a', '橫撐 A', 600, [0, 1000, 0]), wd('b', '橫撐 B', 600, [0, 1000, 200])]);
  A.selectedObjs = [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }]; M.buildEditScene(false); cam();
  const pa = scr(-60, 1016.5, 0); hover(pa); ok(!!ev('transformControls.axis'), '前提：hover 已經把 axis 設好');
  ev('bodyDrag = null; transformControls.dragging = false'); await down({ clientX: pa[0], clientY: pa[1] });
  ok(JSON.parse(bd() || 'null')?.ref?.id === 'a', 'hover 過把手再按料 → 直接拖料', bd());
  fireWin('pointerup', { buttons: 0 }); reset();
}

{ // 2 骨架重疊：碰到的是單獨放的料（不是骨架）→ 不寫「牆腳或轉角」
  const base = () => newItem({ site: H.room(), cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's0', title: '先放的' }, { id: 's1', title: '骨架' }] });
  const o = () => H.wall('back', 2000);
  base(); A.activeSubStepId = 's1'; save(); M.frameBuild(o()); const made = cur().assemblyItems.filter(p => !p.spOff); const tgt = made.find(p => /主料|橫撐/.test(p.name)) || made[0];
  const cp = { ...JSON.parse(JSON.stringify(tgt)), instanceId: 'loose', name: '散料 L', stepId: 's0' }; delete cp.at; delete cp.fg;
  // 2a 散料在別的步驟（119U 那句不會出現）
  { const it = base(); it.assemblyItems.push({ ...cp }); A.activeSubStepId = 's1'; save(); M.renderAll(false); toasts.length = 0; M.frameBuild(o()); await sleep(2700);
    ok(!has(/牆腳或轉角/), '別的步驟的散料：不寫「牆腳或轉角」', toasts);
    ok(has(/有 \d+ 支料和單獨放的「散料 L」重疊/), '寫「有 N 支料和單獨放的「散料 L」重疊」', toasts); }
  // 2b 同一步驟（119U 已點名同一支 → 只留一句）
  { const it = base(); it.assemblyItems.push({ ...cp, stepId: 's1' }); A.activeSubStepId = 's1'; save(); M.renderAll(false); toasts.length = 0; M.frameBuild(o()); await sleep(2700);
    ok(!has(/牆腳或轉角/), '同一步驟的散料：不寫「牆腳或轉角」', toasts);
    ok(has(/和「散料 L」重疊。不要的話按「復原」/) && !has(/單獨放的「散料 L」/), '119U 那句已點名 → 不重複', toasts); }
  // 2c 真的是另一面的骨架（牆腳）→ 照舊寫牆腳或轉角
  { const it = base(); A.activeSubStepId = 's0'; save(); M.frameBuild(H.wall('left', 3000)); A.activeSubStepId = 's1'; save(); toasts.length = 0; M.frameBuild(H.wall('back', 4000)); await sleep(2700);
    const t = toasts.join(' | '); if (process.env.SHOW2C) console.log('2c:', t); ok(!/單獨放的/.test(t), '另一面的骨架不當成單獨放的料', t); ok(/牆腳或轉角/.test(t), '轉角重疊照舊寫牆腳或轉角', t); }
}

{ // 3 自動骨架避開原位置的料：成功提示說往哪移、為什麼
  const it = newItem({ site: H.room(), cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }] });
  it.assemblyItems.push(wd('mid', '中間的料', 600, [0, 16.5, 0])); save(); M.renderAll(false); toasts.length = 0;
  M.frameBuild(H.plain(1200, 900)); const t = toasts.join(' | ');
  ok(/房間正中央已經有「中間的料」，骨架往(右|左|前|後)移了 \d+mm/.test(t), '提示「房間正中央已經有「中間的料」，骨架往○移了 N mm」', t);
  const nb = cur().assemblyItems.filter(p => p.instanceId !== 'mid'); ok(nb.length > 0, '骨架有產生');
  // 原位置沒東西 → 不說
  newItem({ site: H.room(), cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }] }); save(); toasts.length = 0; M.frameBuild(H.plain(1200, 900));
  ok(!toasts.join('').includes('房間正中央已經有'), '原位置空著：不加這句', toasts);
  // 沒有房間、已有料 → 放在右邊
  const it2 = newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }], assemblySteps: [{ id: 's1', title: '骨架' }] }); it2.assemblyItems.push(wd('o', '舊料', 600, [0, 16.5, 0])); save(); toasts.length = 0; M.frameBuild(H.plain(1200, 900));
  ok(toasts.join('').includes('畫面上已經有料，骨架放在它們右邊（隔 300mm）'), '沒有房間：說放在既有料右邊', toasts);
}

{ // 4 拆步驟每列：料和板算件，固定點另算
  const it = setup([wd('a', 'A', 600, [0, 16.5, 0]), wd('b', 'B', 600, [0, 16.5, 100]), wd('c', 'C', 600, [0, 16.5, 200], [0, 0, 0], 's2')], { assemblySteps: [{ id: 's1', title: '一' }, { id: 's2', title: '二' }, { id: 's3', title: '三' }] });
  it.fasteners.push({ id: 'f1', stepId: 's2', pos: [0, 33, 200], label: '固定點' }, { id: 'f2', stepId: 's2', pos: [100, 33, 200], label: '固定點' }, { id: 'f3', stepId: 's3', pos: [0, 33, 0], label: '固定點' }); save();
  A.splitMode = true; A.viewMode = 'edit'; A.editStep = 3; A.selectedObjs = []; ev('splitRender()'); const h = String(ev('splitPanel.innerHTML'));
  const rows = [...h.matchAll(/<span class="sp-n"[^>]*>([^<]*)<\/span>/g)].map(m => m[1]);
  ok(rows[0] === '2 件', '只有料：「2 件」', rows); ok(rows[1] === '1 件＋2 點', '料＋固定點：「1 件＋2 點」', rows); ok(rows[2] === '1 點', '只有固定點：「1 點」', rows);
  ok(/title="1 支料＋2 個固定點"/.test(h), '滑過顯示完整寫法「1 支料＋2 個固定點」', h.slice(0, 300));
  A.splitMode = false;
}

{ // 5 複製給 AI：墨線寫在哪一面、位置
  const it = setup([wd('a', '橫撐 A', 600, [0, 1000, -1400])], { site: H.room(), datums: [{ id: 'd1', name: 'FL+1000', ax: 'y', v: 1000 }] });
  it.marks = [{ id: 'm1', stepId: 's1', own: { k: 'site', id: '房間・後牆' }, f: '+z', a: [-1000, -300, 75], b: [1000, -300, 75], dm: [4300, 2600, 150], dt: 'd1' },
    { id: 'm2', stepId: 's1', own: { k: 'wood', id: 'a' }, f: '+y', a: [-300, 16.5, 0], b: [300, 16.5, 0], dm: [600, 33, 27] }]; save();
  const t = String(ev('uEnvText(getCurrentItem())'));
  ok(/墨線 2 條（在哪個物件的哪一面/.test(t), '墨線標題', t.slice(t.indexOf('墨線'), t.indexOf('墨線') + 200));
  ok(/現場物件「房間・後牆」室內面：\[-1000, 1000, -1500\] → \[1000, 1000, -1500\]，長 2000 mm（基準面「FL\+1000」彈的）/.test(t), '牆上的墨線：物件、面、兩端座標、長度、基準面', t.slice(t.indexOf('墨線'), t.indexOf('墨線') + 400));
  ok(/料「橫撐 A」頂面：\[-300, 1016\.5, -1400\] → \[300, 1016\.5, -1400\]，長 600 mm/.test(t), '料上的墨線', t.slice(t.indexOf('墨線'), t.indexOf('墨線') + 400));
}

{ // 6 屬性面板 Z 轉 90：料插進地面 → 提醒（不自動抬高）
  setup([wd('a', '橫撐 A', 600, [0, 16.5, 0])], { site: H.room() }); A.selectedObjs = [{ kind: 'wood', id: 'a' }]; M.buildEditScene(false); toasts.length = 0;
  const can = ev("typeof uRotWatch === 'function'"); if (can) ev("uRotWatch({ id: 'insp-rz' })");
  ev("(() => { const d = getObjectData(getCurrentItem(), { kind: 'wood', id: 'a' }); pushUndoSnapshot('調整旋轉角度'); d.rot[2] = Math.PI / 2; saveLibraryToStorage(); buildEditScene(false); })()"); await sleep(20);
  ok(has(/旋轉後「橫撐 A」的下緣低於地面 283\.5 mm。要放回地面上，把 Y 改成 300，或按 Alt＋↑ 往上移。/), '提醒下緣低於地面 283.5 mm、Y 改成 300', toasts);
  ok(pos('a')[1] === 16.5, '不自動抬高', pos('a'));
  // ±90° 鈕、轉了沒入地 → 不提醒
  setup([wd('b', '橫撐 B', 600, [0, 400, 0])], { site: H.room() }); A.selectedObjs = [{ kind: 'wood', id: 'b' }]; toasts.length = 0;
  if (can) ev("uRotWatch({ dataset: { rot: '2,90' } })"); ev("(() => { const d = getObjectData(getCurrentItem(), { kind: 'wood', id: 'b' }); d.rot[2] = Math.PI / 2; saveLibraryToStorage(); })()"); await sleep(20);
  ok(!has(/低於地面/), '轉了還在地面上：不提醒', toasts);
  // 不是旋轉欄位 → 不看
  ok(!can || ev("uRotWatch({ id: 'insp-x' })") === null, '其他欄位不監看');
}

{ // 7 兩支貼牆的料一起移開：支數照實際離開牆的
  // a：沿後牆撐滿牆寬（兩端也貼著左右牆）；b：後牆上一支短料
  const it = setup([{ ...wd('a', '撐滿 A', 4000, [0, 1000, -1486.5]), cutReqId: 'c2' }, wd('b', '短料 B', 600, [0, 1500, -1486.5])], { site: H.room(), rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 6000, qty: 1 }], cutRequests: [{ id: 'c1', rawId: 'r', name: '角材', targetLength: 600, qty: 9 }, { id: 'c2', rawId: 'r', name: '長角材', targetLength: 4000, qty: 1 }] });
  ok(pos('a') && cur().assemblyItems[0].length === 4000, '前提：A 長 4000（撐滿牆寬）', cur().assemblyItems[0].length);
  const c0 = ev('siteClash(getCurrentItem())'); ok(c0.touch.size === 2, '前提：兩支都貼牆', [...c0.touch]);
  const r = M.grpMove(cur(), [{ kind: 'wood', id: 'a' }, { kind: 'wood', id: 'b' }], [0, 0, 300], 'x');
  ok(r && /2 件原本貼牆的料現在離開/.test(r.warn), '「2 件原本貼牆的料現在離開…」（修改前只算 1 件：A 兩端還碰到左右牆）', r && r.warn);
  ok(r && /離開「後牆」了/.test(r.warn), '寫出離開哪面牆「後牆」', r && r.warn);
  // 沿著牆滑（還貼著同一面牆）→ 不算
  setup([wd('b', '短料 B', 600, [0, 1500, -1486.5])], { site: H.room() });
  const r2 = M.grpMove(cur(), [{ kind: 'wood', id: 'b' }], [300, 0, 0], 'x'); ok(!r2 || !/離開/.test(r2.warn || ''), '沿著牆滑：不算離開', r2 && r2.warn);
}


/* ===== 8、9（Muse 第十七輪）：沿用 tW 的假元素／版面工具 ===== */
const J = JSON.stringify;
const CL = `(() => { const S = new Set(); return { add: (...a) => a.forEach(x => S.add(x)), remove: (...a) => a.forEach(x => S.delete(x)), toggle: (x, f) => { const on = f === undefined ? !S.has(x) : !!f; if (on) S.add(x); else S.delete(x); return on; }, contains: (x) => S.has(x) }; })()`;
const stubEls = (o) => ev(`(() => { globalThis.__E = {}; ${Object.entries(o).map(([k, v]) => `globalThis.__E[${J(k)}] = ${v};`).join(' ')} if (!globalThis.__gidE) { globalThis.__gidE = document.getElementById; } document.getElementById = (id) => globalThis.__E[id] || globalThis.__gidE(id); return 1; })()`);
const unstubEls = () => ev(`(() => { if (globalThis.__gidE) { document.getElementById = globalThis.__gidE; globalThis.__gidE = null; } globalThis.__E = {}; return 1; })()`);
const badgeEls = (hud) => stubEls({ 'snap-badge': `{ classList: ${CL}, offsetLeft: 12, offsetTop: 80, offsetWidth: 210, offsetHeight: 26, title: '', style: {} }`, 'snap-badge-t': `{ textContent: '' }`, 'edit-dims-hud': `{ classList: ${CL}, getBoundingClientRect: () => (${J(hud)}) }` });
const snapMesh = (pos) => ev(`(() => { snapTol = () => 50; const m = new THREE.Mesh(new THREE.BoxGeometry(600, 33, 27)); m.position.set(${pos}); applyMagneticSnapping(m); return 1; })()`);
const bOn = () => ev("globalThis.__E['snap-badge'].classList.contains('active')"), hudHid = () => ev("globalThis.__E['edit-dims-hud'].classList.contains('gd-under-badge')");
{ // 8 拖曳中吸附：徽章一直亮著
  setup([wd('n', '旁邊的料', 600, [0, 1200, 400])], { site: H.room() });
  ev('wAlt = false; editCanvasWrap.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1000, bottom: 700, width: 1000, height: 700 })');
  badgeEls({ left: 12, top: 80, right: 262, bottom: 105, width: 250, height: 25 }); ev('typeof gdHudAt !== "undefined" && (gdHudAt = 0)');
  ev('bodyDrag = { on: true }'); snapMesh('20, 1200, 380');
  ok(bOn() === true && hudHid() === true, '拖曳中吸到：徽章亮、尺寸條讓開');
  await sleep(750); ok(bOn() === true, '滑鼠停在吸附位置 0.75 秒：徽章還亮著（修改前 0.5 秒就熄）', bOn());
  ok(hudHid() === true, '徽章亮著時尺寸條照樣讓開');
  snapMesh('1111, 1777, -777'); ok(bOn() === false, '拖到沒吸附的位置：這一格就熄（修改前還亮著倒數）', bOn());
  ok(hudHid() === false, '徽章熄了尺寸條馬上回來', hudHid());
  snapMesh('20, 1200, 380'); ok(bOn() === true, '再吸到又亮');
  ev('bodyDrag = null'); fireWin('pointerup', { buttons: 0 }); await sleep(120); ok(bOn() === true, '放開後先留著（0.5 秒內）', bOn());
  await sleep(600); ok(bOn() === false && hudHid() === false, '放開 0.5 秒後熄，尺寸條回來', [bOn(), hudHid()]);
  // 不是拖曳（方向鍵等）：照原本倒數
  ev('typeof gdHudAt !== "undefined" && (gdHudAt = 0)'); snapMesh('20, 1200, 380'); ok(bOn() === true, '不是拖曳時吸到也亮');
  await sleep(750); ok(bOn() === false, '不是拖曳：照原本 0.5 秒熄，不會一直亮', bOn());
  // 殘留：徽章沒亮、尺寸條卻還藏著 → 滑鼠一動就放回來
  ev("globalThis.__E['edit-dims-hud'].classList.add('gd-under-badge'); globalThis.__E['snap-badge'].classList.remove('active')");
  fireWin('pointermove', { buttons: 0 }); ok(hudHid() === false, '徽章熄著、尺寸條還藏著 → 滑鼠一動就放回來', hudHid());
  unstubEls(); ev('delete editCanvasWrap.getBoundingClientRect; bodyDrag = null');
}

ev('globalThis.__gdPlace = gdPlace; gdPlace = function () {}');
const layout = (o) => ev(`(() => { gdPlace = globalThis.__gdPlace; const Z = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, R = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h }), o = ${J(o)};
  globalThis.__st = {}; guidePanel.style.setProperty = (k, v) => { globalThis.__st[k] = v; }; guidePanel.style.removeProperty = (k) => { delete globalThis.__st[k]; }; guidePanel.contains = () => false;
  editCanvasWrap.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editRenderer.domElement.getBoundingClientRect = () => R(0, 0, o.W[0], o.W[1]); editCanvasWrap.querySelector = () => null;
  guidePanel.getBoundingClientRect = () => gdMinNow() ? R(o.G[0], o.G[1], 300, 40) : R(o.G[0], o.G[1], 318, o.G[2]);
  const z = document.createElement('div'); z.getBoundingClientRect = () => Z; const ids = { 'add-palette': o.pal, 'axis-gizmo': o.gz, 'right-inspector': o.insp }; globalThis.__gid = document.getElementById; document.getElementById = (id) => { if (!ids[id]) return z; const e = document.createElement('div'); e.getBoundingClientRect = () => R(...ids[id]); return e; };
  [datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) e.getBoundingClientRect = () => Z; });
  return 1; })()`);
const unlayout = () => ev(`(() => { document.getElementById = globalThis.__gid; [guidePanel, editCanvasWrap, datumPanel, sitePanel, axisGz, viewBar, typeof checkPanel === 'object' ? checkPanel : null, typeof dwgWin === 'object' ? dwgWin : null, typeof palFly === 'object' ? palFly : null, typeof splitPanel === 'object' ? splitPanel : null, typeof tlPanel === 'object' ? tlPanel : null, typeof noteEditor === 'object' ? noteEditor : null].forEach(e => { if (e) delete e.getBoundingClientRect; }); delete editCanvasWrap.querySelector; delete guidePanel.contains; delete guidePanel.style.setProperty; delete guidePanel.style.removeProperty; if (GP.on) gdPickOff(true); gdUi.auto = false; gdUi.keep = false; gdUi.min = false; if (typeof gdUi.newId !== 'undefined') gdUi.newId = ''; guideOpen = false; syncGuide(true); gdPlace = function () {}; return 1; })()`);
const pbox = (G) => { const st = ev('globalThis.__st'), mini = ev('gdMinNow()'), x = parseFloat(st.left ?? G[0]), y = parseFloat(st.top ?? G[1]), w = mini ? 300 : 318, h = mini ? 40 : Math.min(parseFloat(st['max-height'] ?? G[2]), G[2]); return { l: x, t: y, r: x + w, b: y + h, mini }; };
const inBox = (q, b, m = 0) => q[0] > b.l - m && q[0] < b.r + m && q[1] > b.t - m && q[1] < b.b + m;
{ // 9a 近看：剛建的線投影超過一半畫面 → 改避地面那條邊（修改前整個不避、面板蓋在線上）
  setup([], { site: H.room({ w: 3600, d: 3000, h: 2600 }) }); A.selectedObjs = [];
  ev('editCamera.up.set(0, 1, 0); editCamera.position.set(300, 1700, 1600); editCamera.lookAt(-1200, 700, -300); editCamera.updateProjectionMatrix(); editCamera.updateMatrixWorld(true)');
  const Wd = [800, 800];
  const edge = JSON.parse(ev(`(() => { const out = []; for (let i = 0; i <= 30; i++) { const q = new THREE.Vector3(-1200, 0, -1500 + 100 * i).project(editCamera); if (q.z < 1) { const x = (q.x + 1) / 2 * 800, y = (1 - q.y) / 2 * 800; if (x >= 0 && x <= 800 && y >= 0 && y <= 800) out.push([x, y]); } } return JSON.stringify(out); })()`));
  ok(edge.length >= 5, '前提：地面那條邊在畫面裡', edge.length);
  const mid = edge[Math.floor(edge.length / 2)], G = [Math.round(Math.min(800 - 330, Math.max(110, mid[0] - 150))), Math.round(Math.min(800 - 310, Math.max(10, mid[1] - 150))), 300];
  layout({ W: Wd, G, pal: [14, 120, 82, 400] }); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; gdUi.keep = false; syncGuide(true)'); ev('gdUi.natH = 300; gdUi.natW = 318');
  ok(edge.some(q => inBox(q, { l: G[0], t: G[1], r: G[0] + 318, b: G[1] + 300 })), '前提：面板原位蓋在地面那條邊上', { G, mid });
  ev("gdAdd('x', -1200)");
  ok(ev('gdLineRect(editCanvasWrap.getBoundingClientRect(), gdUi.newId)') === null, '前提：119W 的框＝null（投影太大）');
  const b = pbox(G);
  ok(!edge.some(q => inBox(q, b, -2)), '面板（或小條）讓開地面那條邊（修改前原地蓋住）', { b, mid });
  ok(ev('typeof gdLineRectsBig') !== 'function' || ev('gdLineRectsBig(editCanvasWrap.getBoundingClientRect(), gdUi.newId).length') >= 3, '改避的框：邊切成小段');
  unlayout();
}
{ // 9b 電腦版畫布很矮（469px）：完整面板要捲動才放得下 → 收成小條；一般高度照舊
  setup([], { site: H.room() }); A.selectedObjs = [];
  const G = [120, 20, 460];
  layout({ W: [1000, 469], G, pal: [14, 120, 82, 300], insp: [700, 0, 300, 469] }); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; gdUi.keep = false; syncGuide(true)'); ev('gdUi.natH = 460; gdUi.natW = 318'); ev('globalThis.__gdPlace()');
  const b = pbox(G); ok(b.mini === true && ev('gdUi.auto') === true, '矮畫布：收成小條（修改前硬塞、要捲動）', [b, ev('globalThis.__st')]);
  ev('globalThis.__gdPlace()'); ok(ev('gdUi.auto') === true && ev('gdMinNow()') === true, '再擺一次還是小條（不會展開又收起來回跳）');
  unlayout();
  layout({ W: [1000, 700], G, pal: [14, 120, 82, 300], insp: [700, 0, 300, 700] }); ev('guideOpen = true; gdUi.min = false; gdUi.auto = false; gdUi.keep = false; syncGuide(true)'); ev('gdUi.natH = 460; gdUi.natW = 318'); ev('globalThis.__gdPlace()');
  ok(pbox(G).mini === false, '一般高度（700px）放得下：照舊完整面板', pbox(G));
  unlayout();
}

/* 9b 手動展開後建線：取消保留，讓開不了就自動收起 */
{ const r = ev('(() => { gdUi.keep = true; try { gdAfterAdd("__nope"); } catch {} return gdUi.keep === false; })()'); ok(r === true, '9b 建線後取消手動展開保留', String(r)); }

console.log(`tX pass ${P} fail ${F}`);
process.exit(0);
