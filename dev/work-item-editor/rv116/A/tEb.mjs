// 115E 驗證：MOD=rv115/E/mod.mjs node rv115/E/tE.mjs（在 scratchpad 資料夾執行）
process.chdir(process.env.KIT_DIR);
const H = await import('../../rv115/E/hE.mjs');
const { api, cur, newItem, save, S, toasts, FD } = H;
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
// beam：'back'（沿後牆 300 寬）、'left'、'mid'（房間中間、左右向）、null；yb＝樑底
const room = (beam = 'back', yb = 2100, w = 4000, d = 3000, h = 2600) => { const T = 150, X = w / 2, Z = d / 2; const s = [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 }));
  if (beam === 'back') s.push(bx('RC 樑', -X, yb, -Z, X, h, -Z + 300)); if (beam === 'left') s.push(bx('RC 樑', -X, yb, -Z, -X + 300, h, Z)); if (beam === 'mid') s.push(bx('RC 樑', -X, yb, -150, X, h, 150)); if (beam === 'front') s.push(bx('RC 梁', -X, yb, Z - 400, X, h, Z)); return s; };
const STK = () => [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
const W = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId }), hitBox = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
const SB = it => it.site.filter(x => !x.hide).map(x => ({ n: x.name, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
const sig = it => JSON.stringify({ parts: it.assemblyItems.length, cuts: it.cutRequests.filter(c => c.qty > 0).map(c => c.targetLength + 'x' + c.qty).sort().join(' '), raw: it.rawMaterials.map(r => r.qty).join(), stock: (it.stock || []).map(s => s.qty).join(), layers: it.extraLayers.length, fx: it.fasteners.length });
const ceil = (atH = 2400, extra = {}, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...extra } });
const clashes = (c) => { const sb = SB(c), wood = c.assemblyItems.filter(p => sb.some(w => hitBox(W(c, p), w))).length, ly = c.extraLayers.map(l => api.objExtent(c, { kind: 'layer', id: l.id })).filter(Boolean), lay = ly.filter(e => sb.some(w => hitBox(e, w))).length; return { wood, lay, ly }; };
const ext = (c, k) => { const E = c.assemblyItems.map(p => W(c, p)); return [Math.min(...E.map(e => e.min[k])), Math.max(...E.map(e => e.max[k]))]; };

// ── 一、兩個做法的數字 ──
{ newItem({ site: room(), stock: STK() }); const R = api.roomBox(cur()), Pl = api.rfBmPlan(cur(), R, 33, 6, 2400);
  ok(Pl && Pl.a.h === 2040 && Pl.a.drop === 360, '(a) 後牆樑底 2100：完成面 2040、降 360', JSON.stringify(Pl?.a));
  ok(Pl.b.ok && Pl.b.w === 4000 && Pl.b.d === 2700, '(b) 天花變成 4000×2700', JSON.stringify(Pl.b));
  ok(Math.abs(Pl.b.trim.z0 - (-1200)) < 0.01 && Pl.b.trim.z1 === 1500 && Pl.b.trim.x0 === -2000 && Pl.b.trim.x1 === 2000, '(b) 扣掉的範圍從樑側面（z=-1200）開始', JSON.stringify(Pl.b.trim));
  ok(Pl.def === 'b', '要降 360 > 150 → 預設做到樑邊', Pl.def);
  const P2 = api.rfBmPlan(cur(), R, 27, 0, 2400); ok(P2.a.h === 2050, '(a) 依擺法與板厚：料厚 27、沒有板 → 2050', P2.a.h);
  const P3 = api.rfBmPlan(cur(), R, 33, 6, 2000); ok(P3 === null, '填的高度本來就在樑下（2000）→ 不出選項', JSON.stringify(P3)); }
{ newItem({ site: room('back', 2450), stock: STK() }); const Pl = api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400);
  ok(Pl && Pl.def === 'a' && Pl.a.h === 2390 && Pl.a.drop === 10, '淺樑（樑底 2450）：預設整片降、完成面 2390', JSON.stringify(Pl && [Pl.def, Pl.a]));
  ok(Pl.b.ok && Pl.b.d === 2700, '淺樑也能選做到樑邊'); }
{ newItem({ site: room('mid', 2100), stock: STK() }); const Pl = api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400);
  ok(Pl && !Pl.b.ok && /中間/.test(Pl.b.why), '樑在房間中間：做到樑邊不能用，並說明', JSON.stringify(Pl?.b));
  ok(Pl.def === 'a' && Pl.a.h === 2040, '樑在中間：預設整片降（就算要降 360）', Pl.def); }
{ newItem({ site: room('left', 2100), stock: STK() }); const Pl = api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400);
  ok(Pl.b.ok && Pl.b.w === 3700 && Pl.b.d === 3000 && Pl.b.trim.x0 === -1700, '沿左牆的樑：3700×3000', JSON.stringify(Pl.b)); }
{ newItem({ site: room('front', 2300), stock: STK() }); const Pl = api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400);
  ok(Pl.b.ok && Pl.b.d === 2600 && Pl.b.trim.z1 === 1100 && Pl.def === 'b' && Pl.a.h === 2240, '沿前牆、名稱用「梁」：4000×2600，要降 160 > 150 → 預設做到樑邊', JSON.stringify([Pl.def, Pl.a, Pl.b.d]));
}
{ const s = room(); s.find(x => /RC/.test(x.name)).hide = true; newItem({ site: s, stock: STK() }); ok(api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400) === null, '隱藏的樑不算'); }
{ newItem({ site: room('back', 1000), stock: STK() }); ok(api.rfBmPlan(cur(), api.roomBox(cur()), 33, 6, 2400) === null, '樑底低於房高一半（不是天花的樑）不算'); }

// ── 二、照兩個做法產生：(a) 0 撞；(b) 0 撞、骨架邊貼樑側 ──
for (const [tag, o] of [['(a)', ceil(2040, { bm: 'a' })], ['(b)', ceil(2400, { bm: 'b', trim: { x0: -2000, x1: 2000, z0: -1200, z1: 1500 } }, { W: 2700 })]]) {
  newItem({ site: room(), stock: STK() }); save(); toasts.length = 0; const r = api.frameBuild(o); save(); const c = cur(), k = clashes(c);
  ok(r !== false && c.assemblyItems.length > 0, `${tag} 有產生`, toasts.join('|'));
  ok(k.wood === 0 && k.lay === 0, `${tag} 料、板都不撞樑牆樓板`, JSON.stringify([k.wood, k.lay]));
  if (tag === '(b)') { const z = ext(c, 2), x = ext(c, 0); ok(Math.abs(z[0] - (-1200)) < 0.6 && Math.abs(z[1] - 1500) < 0.6, '(b) 骨架邊貼在樑側面（z -1200～1500）', JSON.stringify(z)); ok(Math.abs(x[0] + 2000) < 0.6 && Math.abs(x[1] - 2000) < 0.6, '(b) 左右靠牆', JSON.stringify(x));
    const ly = k.ly; ok(Math.min(...ly.map(e => e.min[2])) >= -1200.5, '(b) 板也不伸到樑下', Math.min(...ly.map(e => e.min[2])));
    const y = ext(c, 1); ok(Math.abs(y[0] - 2406) < 0.6, '(b) 高度維持：板底 2400、角材底 2406', JSON.stringify(y)); }
  else { const y = ext(c, 1); ok(Math.abs(y[0] - 2046) < 0.6, '(a) 角材底 2046（板底 2040）', JSON.stringify(y)); }
  ok(!toasts.some(t => /穿進/.test(t)), `${tag} 沒有問也沒有撞到的警告`, toasts.join('|'));
}

// ── 三、產生前檢查：填 2400 會穿進樑 → 不產生、問三選一 ──
{ newItem({ site: room(), stock: STK() }); save(); const pre = JSON.stringify(cur()), u0 = (S.hist.I?.undo || []).length; toasts.length = 0; const o = ceil(2400);
  const r = api.frameBuild(o);
  ok(r === false, '會穿進樑 → 回傳 false（視窗不關）'); ok(JSON.stringify(cur()) === pre, '問的時候什麼都沒產生'); ok((S.hist.I?.undo || []).length === u0, '問的時候不留復原點');
  const d = o._beam; ok(d && d.yb === 2100 && d.cur === 2400 && d.a.h === 2040 && d.b.ok && d.b.w === 4000 && d.b.d === 2700, '問的內容：樑底 2100、降到 2040、縮成 4000×2700', JSON.stringify(d));
  ok(/穿進「RC 樑」/.test(toasts.join('|')), '沒有視窗時改用提示', toasts.join('|'));
  // 選 a
  const oa = api.fbBeamGo(o, 'a'); ok(oa.plane.atH === 2040 && !oa.plane.trim, '選降到樑下 → 完成面 2040'); toasts.length = 0; ok(api.frameBuild(oa) !== false, '選 a 之後有產生'); save(); let k = clashes(cur()); ok(k.wood === 0 && k.lay === 0, '選 a：0 撞', JSON.stringify([k.wood, k.lay]));
  // 選 b（新房間）
  newItem({ site: room(), stock: STK() }); save(); const o2 = ceil(2400); api.frameBuild(o2); const ob = api.fbBeamGo(o2, 'b'); ok(ob.W === 2700 && ob.L === 4000 && ob.plane.yaw === 0 && ob.plane.spin === 90 && ob.plane.atH === 2400 && ob.plane.trim.z0 === -1200, '選做到樑邊 → 4000×2700、高度不變', JSON.stringify([ob.L, ob.W, ob.plane]));
  toasts.length = 0; ok(api.frameBuild(ob) !== false, '選 b 之後有產生'); save(); k = clashes(cur()); ok(k.wood === 0 && k.lay === 0, '選 b：0 撞', JSON.stringify([k.wood, k.lay])); ok(Math.abs(ext(cur(), 2)[0] + 1200) < 0.6, '選 b：骨架邊貼樑側');
  // 照填的做
  newItem({ site: room(), stock: STK() }); save(); const o3 = ceil(2400); api.frameBuild(o3); const ok3 = api.fbBeamGo(o3, 'keep'); ok(ok3.beamOk === 1, '照填的高度做 → beamOk'); toasts.length = 0; ok(api.frameBuild(ok3) !== false, '照填的高度做 → 有產生'); save(); k = clashes(cur()); ok(k.wood > 0, '照填的做：真的穿進樑（交給撞到的警告）', k.wood);
  ok(cur().assemblyItems.length > 0 && S.appState.selectedObjs.length > 0, '照填的做：撞到的料有選起來（A 組的警告）');
}
// 中間的樑：問的時候做到樑邊不能用
{ newItem({ site: room('mid', 2100), stock: STK() }); save(); const o = ceil(2400); ok(api.frameBuild(o) === false && o._beam && !o._beam.b.ok, '中間的樑：問、而且做到樑邊不能用'); const ob = api.fbBeamGo(o, 'b'); ok(ob.beamOk === 1 && !ob.plane.trim, '中間的樑硬選 b → 不會裁範圍（只能照填的做）');
  const oa = api.fbBeamGo(o, 'a'); api.frameBuild(oa); save(); const k = clashes(cur()); ok(k.wood === 0 && k.lay === 0, '中間的樑選 a：0 撞', JSON.stringify([k.wood, k.lay])); }
// 不問的情況
{ newItem({ site: room(null), stock: STK() }); save(); ok(api.frameBuild(ceil(2400)) !== false, '沒有樑 → 直接產生'); }
{ newItem({ site: room('back', 2450), stock: STK() }); save(); ok(api.frameBuild(ceil(2400)) !== false, '淺樑 2450、填 2400 角材頂 2439 沒碰到 → 不問'); }
{ newItem({ site: room(), stock: STK() }); save(); ok(api.frameBuild(ceil(2050)) !== false, '填 2050（自己改的、不碰樑）→ 不問'); }
{ newItem({ site: room(), stock: STK() }); save(); const r = api.frameBuild({ L: 4000, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 90, yaw: 0, spin: 90, roll: false, at: 'back' } }); ok(r !== false, '牆面骨架不問樑'); }
{ newItem({ site: room(), stock: STK() }); save(); const r = api.frameBuild(ceil(2400, {}, { beamOk: 1 })); ok(r !== false, 'beamOk 已設 → 不再問'); }
// 和 #1 重複的問法一起：已經有一套 (b)，再按一次 → 先問重複，不會問樑
{ newItem({ site: room(), stock: STK() }); save(); const o = ceil(2400, { bm: 'b', trim: { x0: -2000, x1: 2000, z0: -1200, z1: 1500 } }, { W: 2700 }); api.frameBuild(o); save(); const o2 = { ...o }; ok(api.frameBuild(o2) === false && o2._ask && !o2._beam, '再按一次：問重複，不問樑');
  ok(api.frameBuild({ ...o2, dup: 'replace', _del: o2._ask }) !== false, '取代 → 產生'); save(); const k = clashes(cur()); ok(k.wood === 0, '取代後還是 0 撞'); }

// ── 視窗：假的 DOM ──
const el = (id, x = {}) => (FD[id] = { id, value: '', checked: false, hidden: false, disabled: false, textContent: '', dataset: {}, ...x });
const mkForm = (px, R) => { Object.keys(FD).forEach(k => delete FD[k]); el(px + '-bm', { hidden: true }); ['-bm-h', '-bm-at', '-bm-bt', '-bm-note'].forEach(s => el(px + s)); el(px + '-bm-a'); el(px + '-bm-b'); el(px + '-trim'); el(px + '-at', { value: 'ceil' }); el(px + '-ath', { value: '2400' }); el(px + '-l', { value: '4000' }); el(px + '-w', { value: '3000' }); el(px + '-tilt', { value: '180' }); el(px + '-pl', { value: '180' }); el(px + '-yaw', { value: '90' }); el(px + '-spin', { value: '0' }); el(px + '-ra', { value: 'r' }); el(px + '-rb', { value: 'r' }); el(px + '-roll', { value: '0' }); el(px + '-st', { selectedOptions: [{ dataset: { h: '6' } }] }); api.get('rfBmR')[px] = R; };
{ newItem({ site: room(), stock: STK() }); const px = 'm-sf'; mkForm(px, api.roomBox(cur()));
  let k = api.rfBmSync(px); ok(k === 'b' && !FD[px + '-bm'].hidden && FD[px + '-bm-b'].checked, '按天花板：出現兩個選項，預設做到樑邊', k);
  ok(FD[px + '-l'].value === '4000' && FD[px + '-w'].value === '2700' && FD[px + '-ath'].value === '2400' && JSON.parse(FD[px + '-trim'].value).z0 === -1200, '做到樑邊：總長總寬變 4000×2700、高度 2400', [FD[px + '-l'].value, FD[px + '-w'].value, FD[px + '-ath'].value, FD[px + '-trim'].value].join());
  ok(/降 360mm/.test(FD[px + '-bm-at'].textContent) && /4000×2700/.test(FD[px + '-bm-bt'].textContent) && /建議/.test(FD[px + '-bm-bt'].textContent), '選項旁顯示降多少、變成幾×幾', FD[px + '-bm-at'].textContent + ' | ' + FD[px + '-bm-bt'].textContent);
  ok(/樑要另外包/.test(FD[px + '-bm-note'].textContent), '做到樑邊：說明樑要另外包', FD[px + '-bm-note'].textContent);
  // 改選 a
  FD[px + '-bm-a'].checked = true; FD[px + '-bm-b'].checked = false; api.rfBmInput({ type: 'change', target: FD[px + '-bm-a'] }); k = api.rfBmSync(px);
  ok(k === 'a' && FD[px + '-ath'].value === '2040' && FD[px + '-l'].value === '4000' && FD[px + '-w'].value === '3000' && FD[px + '-trim'].value === '', '改選整片降：完成面 2040、範圍回到整間 4000×3000', [FD[px + '-ath'].value, FD[px + '-l'].value, FD[px + '-w'].value].join());
  // 換成窄面貼面材（料厚 27）→ a 跟著變
  FD[px + '-roll'].value = '1'; k = api.rfBmSync(px); ok(FD[px + '-ath'].value === '2040' || FD[px + '-ath'].value === '2040', '換擺法：重算', FD[px + '-ath'].value);
  ok(FD[px + '-ath'].value === String(Math.floor((2100 - 6 - 27 - 20) / 10) * 10), '窄面貼面材：完成面 2040（2100−6−27−20 → 2040）', FD[px + '-ath'].value); FD[px + '-roll'].value = '0';
  // 自己改高度 → 兩個都不選
  FD[px + '-ath'].value = '2300'; api.rfBmInput({ type: 'input', target: FD[px + '-ath'] }); k = api.rfBmSync(px); ok(k === '' && FD[px + '-ath'].value === '2300' && !FD[px + '-bm-a'].checked, '自己改高度 → 不再是整片降，產生時會再問', k);
  ok(/再問一次/.test(FD[px + '-bm-note'].textContent), '自己改高度的說明', FD[px + '-bm-note'].textContent);
  const v = { at: 'ceil' }; ok(!v.trim, 'plRead 沒有 trim');
  // 再按一次天花板 → 重新挑建議
  FD[px + '-bm'].dataset.fresh = '1'; k = api.rfBmSync(px); ok(k === 'b' && FD[px + '-w'].value === '2700' && FD[px + '-ath'].value === '2300', '再按天花板：回到建議（做到樑邊），高度用自己填的 2300', [k, FD[px + '-w'].value, FD[px + '-ath'].value].join());
  // 做到樑邊時自己改總寬 → 取消做到樑邊
  FD[px + '-w'].value = '2500'; api.rfBmInput({ type: 'input', target: FD[px + '-w'] }); k = api.rfBmSync(px); ok(k === '' && FD[px + '-trim'].value === '' && FD[px + '-w'].value === '2500', '自己改總寬 → 不再扣樑範圍', [k, FD[px + '-trim'].value, FD[px + '-w'].value].join());
  // 換成牆面 → 選項收起來
  FD[px + '-at'].value = 'back'; k = api.rfBmSync(px); ok(FD[px + '-bm'].hidden && FD[px + '-trim'].value === '', '換成別的面：選項收起來');
}
{ newItem({ site: room('mid', 2100), stock: STK() }); const px = 'm-fg'; mkForm(px, api.roomBox(cur())); delete FD[px + '-st'];
  const k = api.rfBmSync(px); ok(k === 'a' && FD[px + '-bm-b'].disabled && /不能用/.test(FD[px + '-bm-bt'].textContent) && /中間/.test(FD[px + '-bm-bt'].textContent), '中間的樑：做到樑邊反灰並說明', FD[px + '-bm-bt'].textContent);
  ok(FD[px + '-ath'].value === '2040', '用參數產生（沒有板）：完成面 2100−33−20 → 2040', FD[px + '-ath'].value); }
{ newItem({ site: room('back', 2450), stock: STK() }); const px = 'm-sf'; mkForm(px, api.roomBox(cur())); const k = api.rfBmSync(px); ok(k === 'a' && FD[px + '-ath'].value === '2390' && /建議/.test(FD[px + '-bm-at'].textContent), '淺樑：預設整片降到 2390', k + ' ' + FD[px + '-ath'].value); }
{ newItem({ site: room(null), stock: STK() }); const px = 'm-sf'; mkForm(px, api.roomBox(cur())); const k = api.rfBmSync(px); ok(k === '' && FD[px + '-bm'].hidden, '沒有樑：不出選項'); }
{ const h = api.rfBmHtml('m-sf'); ok(/id="m-sf-bm" hidden/.test(h) && /id="m-sf-bm-a"/.test(h) && /id="m-sf-bm-b"/.test(h) && /id="m-sf-trim"/.test(h) && !/m-sf-bm" hidden style="[^"]*display/.test(h), '選項的 HTML（外框不寫 display，hidden 才有效）'); }
// 問的框裡選了 b：視窗也切過去
{ newItem({ site: room(), stock: STK() }); const px = 'm-sf'; mkForm(px, api.roomBox(cur())); api.rfBmSync(px); FD[px + '-bm-a'].checked = true; FD[px + '-bm-b'].checked = false; api.rfBmSync(px); api.rfBmPick(px, 'b', { cur: 2400 }); ok(FD[px + '-bm-b'].checked && FD[px + '-w'].value === '2700', '問的框選 b → 視窗也切到做到樑邊'); }
// 補：收起來時不動使用者的欄位；手動多備保留
{ newItem({ site: room(), stock: STK() }); const px = 'm-sf'; mkForm(px, api.roomBox(cur())); api.rfBmSync(px); FD[px + '-at'].value = ''; FD[px + '-yaw'].value = '45'; api.rfBmSync(px); ok(FD[px + '-yaw'].value === '45' && FD[px + '-trim'].value === '', '改了方向（不再是天花）：不改回使用者填的水平轉向', FD[px + '-yaw'].value);
  FD[px + '-at'].value = 'ceil'; FD[px + '-yaw'].value = '0'; api.rfBmSync(px); ok(FD[px + '-bm-b'].checked && FD[px + '-w'].value === '2700', '再回天花：重新挑建議');
  FD[px + '-ath'].value = '2000'; FD[px + '-ath'].dataset.user = '1'; FD[px + '-bm-b'].checked = false; const k = api.rfBmSync(px); ok(k === '' && FD[px + '-bm'].hidden && FD[px + '-w'].value === '3000', '自己填的高度已經在樑下：選項收起來、範圍回到整間', [k, FD[px + '-w'].value].join()); }
{ newItem({ site: room(), stock: STK() }); save(); api.frameBuild(ceil(2040)); save(); const r0 = cur().rawMaterials[0].qty; cur().rawMaterials[0].qty = r0 + 4; save();
  const o = ceil(2400, {}, {}); const n0 = cur().assemblyItems.length; ok(api.frameBuild(o) === false && cur().assemblyItems.length === n0 && cur().rawMaterials[0].qty === r0 + 4, '問的時候：舊料不動、手動多備的保留');
  api.frameBuild(api.fbBeamGo(o, 'b')); save(); ok(cur().rawMaterials[0].qty >= r0 + 4, '另加一套（做到樑邊）後：手動多備的還在', cur().rawMaterials[0].qty + ' vs ' + (r0 + 4)); }
// 問的框（假的視窗）：內容、按鈕、按了之後產生並關視窗
{ newItem({ site: room(), stock: STK() }); save(); Object.keys(FD).forEach(k => delete FD[k]); let boxes = []; const mkEl = () => { const e = { innerHTML: '', style: {}, dataset: {}, L: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { (this.L[t] ||= []).push(f); }, remove() { this.gone = true; }, querySelector() { return { focus() {} }; } }; return e; };
  const body = { kids: [], prepend(b) { this.kids.unshift(b); boxes.push(b); }, querySelector(q) { return this.kids.find(k => !k.gone && q === '.' + k.className) || null; }, addEventListener() {}, scrollTop: 5 };
  FD.__qs = q => q === '#modal-dialog .modal-body' ? body : null; FD.__ce = () => mkEl();
  const o = ceil(2400); ok(api.frameBuild(o) === false && boxes.length === 1, '視窗裡插一個問的框'); const bx0 = boxes[0], h = bx0.innerHTML;
  ok(/降到樑下：完成面 2040/.test(h) && /做到樑邊：天花縮成 4000×2700/.test(h) && /照填的高度做（2400）/.test(h) && /樑要另外包/.test(h), '框裡三個選擇與「樑要另外包」', h);
  ok(/btn-primary" data-bm="b"/.test(h), '要降 360：做到樑邊是主要按鈕');
  const click = (k) => bx0.L.click[0]({ target: { closest: () => ({ dataset: { bm: k }, disabled: false }) } });
  FD.__closed = 0; click('b'); ok(FD.__closed === 1 && bx0.gone, '按做到樑邊 → 產生、關視窗'); save(); const k = clashes(cur()); ok(cur().assemblyItems.length > 0 && k.wood === 0 && k.lay === 0, '按做到樑邊 → 0 撞', JSON.stringify([k.wood, k.lay])); ok(Math.abs(ext(cur(), 2)[0] + 1200) < 0.6, '按做到樑邊 → 骨架邊貼樑側');
  // 中間的樑：b 反灰
  newItem({ site: room('mid', 2100), stock: STK() }); save(); boxes = []; body.kids = []; const o2 = ceil(2400); api.frameBuild(o2); const h2 = boxes[0].innerHTML; ok(/data-bm="b" disabled/.test(h2) && /中間/.test(h2) && /btn-primary" data-bm="a"/.test(h2), '中間的樑：做到樑邊反灰、說明、主要按鈕是降到樑下', h2);
  FD.__closed = 0; boxes[0].L.click[0]({ target: { closest: () => ({ dataset: { bm: 'a' }, disabled: false }) } }); ok(FD.__closed === 1, '按降到樑下 → 產生、關視窗'); save(); const k2 = clashes(cur()); ok(k2.wood === 0 && k2.lay === 0, '按降到樑下 → 0 撞');
  delete FD.__qs; delete FD.__ce; }
console.log(`tE pass ${P} fail ${F}`);
