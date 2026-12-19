// 117A～D 整合測試：用「完整模組」（mod87.mjs 整支頂層跑完，所有附加包裝都生效）跑跨組情境
// 執行（任何資料夾）：node <KIT>/rv117/int/tInt.mjs
// 換模組：MOD=rv117/B/mod.mjs node .../tInt.mjs（路徑相對 scratchpad）
const H = await import(process.env.KIT_URL + 'rv117/int/h.mjs');
const { M, A, THREE, newItem, save, undo, cur, room, STK, ceil, wall, plain, rails, hgs, bones, allRefs, ttl, stepTitle, toasts, W, E, r1, isH, hist, errs } = H;
const SC = {}; let S = '';
const ok = (c, m, d = '') => { const s = (SC[S] ||= { pass: 0, fail: 0, det: [] }); if (c) s.pass++; else { s.fail++; const t = `✗ ${m}${d === '' ? '' : ' :: ' + (typeof d === 'string' ? d : JSON.stringify(d))}`; s.det.push(t); console.log(`[${S}] ${t}`); } };
const sc = (name, fn) => { S = name; try { fn(); } catch (e) { ok(false, '例外', (e && e.stack || String(e)).split('\n').slice(0, 4).join(' | ')); } };
const lastT = () => toasts[toasts.length - 1] || '';
const ids = it => new Set(it.assemblyItems.map(p => p.instanceId));
const sig = (it, L) => JSON.stringify(L.map(id => it.assemblyItems.find(p => p.instanceId === id)).map(p => p ? p.pos.map(r1).concat(p.length, (p.rot || []).map(v => Math.round(v * 1e4) / 1e4)) : null));
const hmap = it => M.grpHangMap(it, bones(it));
const cross = (it, Aset) => (it.modRules || []).filter(r => { const s = [r.first, r.last, ...(r.rails || []), ...(r.mids || [])]; return s.some(id => Aset.has(id)) && s.some(id => !Aset.has(id)); }).length;
const lift = (it, Aset, y0, z0) => { const Q = it.assemblyItems.filter(p => Aset.has(p.instanceId)), B = Q.map(p => E(it, p)), mn = k => Math.min(...B.map(b => b.min[k])), dy = y0 - mn(1), dz = z0 - mn(2); Q.forEach(p => { p.pos = [p.pos[0], p.pos[1] + dy, p.pos[2] + dz]; }); it.fasteners.forEach(f => { if (f.fg && Q.some(p => p.fg === f.fg)) f.pos = [f.pos[0], f.pos[1] + dy, f.pos[2] + dz]; }); };
const strip = it => { it.assemblyItems.forEach(p => { delete p.fg; delete p.two; }); it.fasteners.forEach(f => delete f.fg); (it.modRules || []).forEach(r => { delete r.fg; }); };
const mkCeil = (o = {}) => { newItem({ site: room({ w: o.w || 5000, d: o.d || 5000 }), stock: STK() }); save(); const c = ceil(2400, { L: 3000, W: 3000, ...(o.c || {}) }); M.frameBuild(c); save(); return cur(); };
const hangBtn = () => { const it = cur(); A.selectedObjs = rails(it).map(W); toasts.length = 0; M.hgrGo(); return lastT(); };

// ───────── 1) 天花 → 加吊筋 → 停在「吊筋」選整組 Ctrl D／拖曳複製 ─────────
sc('1 停在吊筋整套複製', () => {
  let it = mkCeil({ w: 6000, d: 5000 }); const t = hangBtn(); it = cur();
  const hs = it.assemblySteps.find(s => s.title === '吊筋'), fb = it.assemblySteps.find(s => s.title === '封板');
  ok(/已加 \d+ 組吊筋/.test(t) && hs && fb && A.activeSubStepId === hs.id, '加吊筋後停在「吊筋」那一步', `${t} / ${ttl(it)}`);
  const nW0 = it.assemblyItems.length, nH0 = hgs(it).length, nL0 = it.extraLayers.length, nF0 = it.fasteners.length, nR0 = (it.modRules || []).length;
  const O = ids(it), OL = new Set(it.extraLayers.map(l => l.id)), OF = new Set(it.fasteners.map(f => f.id)), sigO = sig(it, [...O]), Hpos0 = JSON.stringify(hgs(it).map(p => p.pos)), RL0 = (it.modRules || []).map(r => (r.rails || []).length).join();
  // 「選這組」按鈕＝grpOfPart(選取的那支)；Ctrl D＝duplicateSelectedObjects
  A.selectedObjs = [W(rails(it)[0])]; const g = M.grpOfPart(it, A.selectedObjs[0]); A.selectedObjs = g;
  const gw = g.filter(r => r.kind === 'wood').length, gl = g.filter(r => r.kind === 'layer').length;
  ok(gw === nW0 && gl === nL0, '選整組＝全部料（含吊筋）＋全部面材', `wood ${gw}/${nW0} layer ${gl}/${nL0}`);
  const h0 = hist(); M.duplicateSelectedObjects(); it = cur(); const made = A.selectedObjs;
  ok(hist() === h0 + 1, 'Ctrl D 一個復原點', hist() - h0);
  const NWd = it.assemblyItems.filter(p => !O.has(p.instanceId)), NL = it.extraLayers.filter(l => !OL.has(l.id)), NF = it.fasteners.filter(f => !OF.has(f.id));
  ok(NWd.length === nW0 && NL.length === nL0 && NF.length === nF0, '複本件數＝原件（料、面材、固定點）', `wood ${NWd.length}/${nW0} layer ${NL.length}/${nL0} fx ${NF.length}/${nF0}`);
  // 逐件比對：複本 = 原件 +(60,0,60)，步驟要和原件相同
  const near = (a, b, d) => [0, 1, 2].every(k => Math.abs(a[k] - b[k] - d[k]) < 1);
  const OW = it.assemblyItems.filter(p => O.has(p.instanceId)), D = [60, 0, 60]; let unW = 0, badW = [];
  NWd.forEach(p => { const q = OW.find(q => q.name === p.name && Math.abs(q.length - p.length) < 0.1 && near(p.pos, q.pos, D)); if (!q) { unW++; return; } if (q.stepId !== p.stepId) badW.push(`${p.name}:${stepTitle(it, p.stepId)}≠${stepTitle(it, q.stepId)}`); });
  ok(!unW && !badW.length, 'Ctrl D：每支複本料的步驟＝原件的步驟（骨架 s1、吊筋在「吊筋」）', `對不到 ${unW}、步驟不同 ${badW.length}：${badW.slice(0, 4).join('，')}`);
  const OLs = it.extraLayers.filter(l => OL.has(l.id)); let unL = 0, badL = 0; NL.forEach(l => { const q = OLs.find(q => near(l.pos, q.pos, D)); if (!q) unL++; else if (q.stepId !== l.stepId) badL++; });
  ok(!unL && !badL && NL.every(l => l.stepId === fb.id), 'Ctrl D：複本面材都在「封板」', `對不到 ${unL}、步驟不同 ${badL}：${[...new Set(NL.map(l => stepTitle(it, l.stepId)))]}`);
  ok(NF.every(f => { const q = it.fasteners.find(q => OF.has(q.id) && near(f.pos, q.pos, D)); return q && q.stepId === f.stepId; }), 'Ctrl D：複本固定點步驟＝原件', [...new Set(NF.map(f => stepTitle(it, f.stepId)))].join());
  const nr = (it.modRules || []).slice(nR0); ok(nr.length === nR0, '規則跟著複製一份', `${nr.length}/${nR0}`);
  ok(nr.filter(r => r.sheet).every(r => r.sheet.stepId === fb.id), '複本規則 sheet.stepId＝「封板」', nr.filter(r => r.sheet).map(r => stepTitle(it, r.sheet.stepId)).join());
  const fO = new Set(OW.map(p => p.fg).filter(Boolean)), fN = new Set(NWd.map(p => p.fg).filter(Boolean));
  ok(fO.size && fN.size && [...fN].every(f => !fO.has(f)), '原件和複本的 fg 不同', `原 ${[...fO]} 複 ${[...fN]}`);
  ok(!JSON.stringify(it).includes('__st117B'), '沒有留下暫用標記 __st117B');
  // 存檔重排（applyModRules）兩次
  save(); save(); it = cur();
  ok(it.assemblyItems.length === 2 * nW0 && it.extraLayers.length === 2 * nL0, '存檔重排後料、面材都是兩倍', `${it.assemblyItems.length}/${2 * nW0}、${it.extraLayers.length}/${2 * nL0}`);
  ok(sig(it, [...O]) === sigO, '存檔重排後原件位置、長度、方向都沒變');
  ok(cross(it, O) === 0, '存檔重排後沒有規則同時管兩套', cross(it, O));
  ok((it.modRules || []).map(r => (r.rails || []).length).join() === RL0 + ',' + RL0, '每條規則的主料支數和複製前一樣（沒有接成同一條）', `${(it.modRules || []).map(r => (r.rails || []).length).join()} vs ${RL0}`);
  const HM = hmap(it), HO = hgs(it).filter(p => O.has(p.instanceId)), HN = hgs(it).filter(p => !O.has(p.instanceId));
  ok(HO.length === nH0 && HO.every(p => HM.has(p.instanceId) && O.has(HM.get(p.instanceId).bone)), '原件吊筋仍掛在原件主骨上', `${HO.filter(p => HM.has(p.instanceId) && O.has(HM.get(p.instanceId).bone)).length}/${nH0}`);
  ok(JSON.stringify(HO.map(p => p.pos)) === Hpos0, '原件吊筋位置沒被帶動');
  ok(HN.length === nH0 && HN.every(p => HM.has(p.instanceId) && !O.has(HM.get(p.instanceId).bone)), '複本吊筋掛在複本主骨上', `${HN.filter(p => HM.has(p.instanceId) && !O.has(HM.get(p.instanceId).bone)).length}/${HN.length}`);
  // 複本面材在存檔後仍對著自己的骨架（= 原件 +60）
  const cl = it.extraLayers.filter(l => !OL.has(l.id)); ok(cl.length === nL0 && cl.every(l => OLs.some(q => near(l.pos, q.pos, D))), '存檔重排後複本面材仍在自己骨架上（原件 +60）', cl.length);
  // 再按加吊筋（選複本主骨）：已經有吊筋
  A.selectedObjs = rails(it).filter(p => !O.has(p.instanceId)).map(W); toasts.length = 0; M.hgrGo(); ok(/已經有吊筋/.test(lastT()) && hgs(it = cur()).length === 2 * nH0, '對複本再按加吊筋：已經有吊筋、不多加', lastT());
  // 刪掉複本那一整組：原件還用著「吊筋」「封板」，步驟不能被拿掉
  const t1 = ttl(it); A.selectedObjs = M.grpOfPart(it, W(rails(it).find(p => !O.has(p.instanceId)))); const gN = A.selectedObjs.length; M.deleteSelectedObjects(); it = cur();
  ok(it.assemblyItems.length === nW0 && it.extraLayers.length === nL0 && ttl(it) === t1, '刪掉複本整組：原件和步驟都還在', `選 ${gN} 件；剩料 ${it.assemblyItems.length}/${nW0}、面材 ${it.extraLayers.length}/${nL0}、步驟 ${ttl(it)}`);
  ok(hmap(it).size === nH0 && sig(it, [...O]) === sigO, '刪掉複本後原件吊筋仍貼著、原件不動', hmap(it).size);
  undo(); undo(); it = cur(); ok(it.assemblyItems.length === nW0 && it.extraLayers.length === nL0 && (it.modRules || []).length === nR0, 'Ctrl Z 兩次（刪除、複製）回到複製前', `${it.assemblyItems.length}/${it.extraLayers.length}/${(it.modRules || []).length}`);
  M.performRedo(); it = cur(); ok(it.assemblyItems.length === 2 * nW0 && hgs(it).length === 2 * nH0 && hmap(it).size === 2 * nH0, 'Ctrl Y 重做複製：兩套、吊筋都貼著', `${it.assemblyItems.length} ${hmap(it).size}`);
});
sc('1c 選整組（含吊筋）方向鍵／整組平移', () => {
  let it = mkCeil(); hangBtn(); it = cur(); const nH = hgs(it).length, g = M.grpOfPart(it, W(rails(it)[0])); A.selectedObjs = g;
  ok(g.filter(x => x.kind === 'wood' && isH(it, M.getObjectData(it, x))).length === nH, '選整組含全部吊筋');
  const H0 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])); for (let i = 0; i < 2; i++) M.nudgeSelectedObjects(2, 10); save(); it = cur();
  const dz = [...new Set(hgs(it).map(p => r1(p.pos[2] - H0.get(p.instanceId)[2])))]; ok(dz.length === 1 && dz[0] === 20, '整組（含吊筋）方向鍵 2 下：吊筋只移 20（沒被帶兩次）', dz.join());
  const H1 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])); const r = M.grpMove(it, M.grpOfPart(it, W(rails(it)[0])), [150, 0, 0], '整組平移'); save(); it = cur();
  const dx = [...new Set(hgs(it).map(p => r1(p.pos[0] - H1.get(p.instanceId)[0])))]; ok(dx.length === 1 && dx[0] === 150 && hmap(it).size === nH, '整組平移 150＋存檔：吊筋只移 150、仍貼著', dx.join());
});
sc('2c 舊存檔天花（含吊筋、全拿掉 fg）複製＋原位取代', () => {
  let it = mkCeil({ w: 9000, d: 5000 }); hangBtn(); it = cur(); const nH = hgs(it).length, hfg = hgs(it).filter(p => p.fg).length; strip(it); save(); it = cur();
  const O = ids(it), nW0 = it.assemblyItems.length, nL0 = it.extraLayers.length, g = M.grpOfPart(it, W(rails(it)[0]));
  ok(g.filter(x => x.kind === 'wood').length === nW0, '舊存檔選整組含全部料（含吊筋）', `${g.filter(x => x.kind === 'wood').length}/${nW0}（加吊筋時吊筋帶 fg ${hfg}/${nH}）`);
  A.selectedObjs = g; M.pushUndoSnapshot('拖曳複製'); M.cloneMoved(it, g.map(r => ({ r, d: M.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + 3200, x.d.pos[1], x.d.pos[2]] }))); save(); save(); it = cur();
  const N = new Set([...ids(it)].filter(id => !O.has(id))), HM = hmap(it);
  ok(N.size === nW0 && cross(it, O) === 0, '複本料數＝原套、規則不跨套', `${N.size}/${nW0} cross ${cross(it, O)}`);
  ok(HM.size === 2 * nH && hgs(it).every(p => O.has(p.instanceId) === O.has((HM.get(p.instanceId) || {}).bone)), '兩套吊筋各貼自己的主骨', `${HM.size}/${2 * nH}`);
  const fO = new Set(it.assemblyItems.filter(p => O.has(p.instanceId) && !isH(it, p)).map(p => p.fg)), fN = new Set(it.assemblyItems.filter(p => N.has(p.instanceId) && !isH(it, p)).map(p => p.fg));
  ok(fO.size === 1 && fN.size === 1 && [...fO][0] && [...fO][0] !== [...fN][0], '原套補上 fg、複本另一個', `${[...fO]} / ${[...fN]}`);
  // 原位再產生天花 → 只問原套 → 取代：複本整套（含吊筋）留著
  A.activeSubStepId = 's1'; const o = ceil(2400, { L: 3000, W: 3000 }); M.frameBuild(o); it = cur();
  ok(o._ask && o._ask.w.every(id => O.has(id)) && o._ask.nh === nH / 2, '原位再產生：只算原套（含吊筋組數）', o._ask && `${o._ask.msg} | 刪 ${o._ask.w.length}，其中複本 ${o._ask.w.filter(id => !O.has(id)).length}`);
  if (!o._ask) return; M.frameBuild({ ...o, dup: 'replace', _del: o._ask, _ask: undefined }); save(); it = cur();
  ok(![...O].some(id => it.assemblyItems.some(p => p.instanceId === id)) && [...N].every(id => it.assemblyItems.some(p => p.instanceId === id)), '取代後原套 0、複本全在', `原套剩 ${[...O].filter(id => it.assemblyItems.some(p => p.instanceId === id)).length}、複本 ${[...N].filter(id => it.assemblyItems.some(p => p.instanceId === id)).length}/${N.size}`);
  ok(it.assemblySteps.some(s => s.title === '吊筋') && it.assemblySteps.some(s => s.title === '封板'), '複本還用著「吊筋」「封板」：步驟留著', ttl(it));
  ok(hmap(it).size === nH, '複本吊筋仍貼著', hmap(it).size);
});
sc('1b 停在封板拖曳複製到旁邊（不重疊）', () => {
  let it = mkCeil({ w: 9000, d: 5000 }); hangBtn(); it = cur(); const fb = it.assemblySteps.find(s => s.title === '封板'); A.activeSubStepId = fb.id;
  const O = ids(it), nW0 = it.assemblyItems.length, sigO = sig(it, [...O]); const g = M.grpOfPart(it, W(rails(it)[0])); A.selectedObjs = g;
  M.pushUndoSnapshot('拖曳複製'); const made = M.cloneMoved(it, g.map(r => ({ r, d: M.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + 3200, x.d.pos[1], x.d.pos[2]] }))); save(); save(); it = cur();
  const N = it.assemblyItems.filter(p => !O.has(p.instanceId)), sm = {}; N.forEach(p => { const k = (isH(it, p) ? '吊筋' : '角材') + '@' + stepTitle(it, p.stepId); sm[k] = (sm[k] || 0) + 1; });
  ok(N.length === nW0 && N.filter(p => !isH(it, p)).every(p => p.stepId === 's1') && N.filter(p => isH(it, p)).every(p => stepTitle(it, p.stepId) === '吊筋'), '拖曳複製：骨架 s1、吊筋「吊筋」', sm);
  ok(sig(it, [...O]) === sigO && cross(it, O) === 0, '拖曳複製＋存檔：原件不動、規則不跨套');
  const HM = hmap(it); ok(hgs(it).every(p => HM.has(p.instanceId) && (O.has(p.instanceId) === O.has(HM.get(p.instanceId).bone))), '兩套吊筋各掛自己的主骨', `${hgs(it).filter(p => HM.has(p.instanceId)).length}/${hgs(it).length}`);
});

// ───────── 2) 舊存檔（拿掉 fg）後牆骨架貼齊複製 ─────────
sc('2 舊存檔後牆貼齊複製', () => {
  newItem({ site: room({ w: 6000 }), stock: STK() }); save(); M.frameBuild(wall('back', 1800)); save(); let it = cur(); strip(it); save(); it = cur();
  const O = ids(it), n0 = it.assemblyItems.length, sO = sig(it, [...O]), nR0 = (it.modRules || []).length; ok(n0 === 7 && it.assemblyItems.every(p => !p.fg), '舊存檔後牆 7 支、沒有 fg', n0);
  const g = M.grpOfPart(it, W(it.assemblyItems[0])), B = it.assemblyItems.map(p => E(it, p)), dx = Math.max(...B.map(b => b.max[0])) - Math.min(...B.map(b => b.min[0]));
  ok(g.length === n0, '選整組 7 件', g.length);
  M.pushUndoSnapshot('複製'); const made = M.cloneMoved(it, g.map(r => ({ r, d: M.getObjectData(it, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + dx, x.d.pos[1], x.d.pos[2]] }))); save(); save(); it = cur();
  const N = it.assemblyItems.filter(p => !O.has(p.instanceId));
  ok(it.assemblyItems.length === 14, '存檔後料 14 支', it.assemblyItems.length);
  ok(sig(it, [...O]) === sO, '原套位置、長度不變');
  const shifted = JSON.stringify([...O].map(id => it.assemblyItems.find(p => p.instanceId === id)).map(p => [r1(p.pos[0] + dx), r1(p.pos[1]), r1(p.pos[2]), p.length]).sort()), got = JSON.stringify(N.map(p => [r1(p.pos[0]), r1(p.pos[1]), r1(p.pos[2]), p.length]).sort());
  ok(shifted === got, '複本位置＝原套 +dx（貼齊）', `dx=${r1(dx)}`);
  ok(cross(it, O) === 0, '沒有規則同時管兩套', cross(it, O)); ok((it.modRules || []).length === 2 * nR0, '規則複製一份', `${(it.modRules || []).length}/${2 * nR0}`);
  ok((it.modRules || []).every(r => (r.rails || []).length === 2), '主料沒有接成同一條', (it.modRules || []).map(r => (r.rails || []).length).join());
  const fO = new Set(it.assemblyItems.filter(p => O.has(p.instanceId)).map(p => p.fg)), fN = new Set(N.map(p => p.fg)); ok(fO.size === 1 && fN.size === 1 && ![...fO][0] === false && [...fO][0] !== [...fN][0], '原套補上 fg、複本另一個 fg', `${[...fO]} / ${[...fN]}`);
  // 再存一次、方向鍵移動複本 1 下、存檔，仍不串
  A.selectedObjs = N.map(W); M.nudgeSelectedObjects(0, 10); save(); it = cur(); ok(it.assemblyItems.length === 14 && sig(it, [...O]) === sO && cross(it, O) === 0, '移動複本 10mm 後存檔：原套不動、不串', it.assemblyItems.length);
});

// ───────── 3) 天花加吊筋 → 整組轉 45° → 再加吊筋 → 刪整組 → Ctrl Z ─────────
sc('3 轉45°再加吊筋刪整組復原', () => {
  let it = mkCeil(); hangBtn(); it = cur(); const nH = hgs(it).length, t0 = ttl(it);
  ok(nH > 0 && /吊筋→封板/.test(t0), '加吊筋', `${nH} ${t0}`);
  let g = M.grpOfPart(it, W(rails(it)[0])); A.selectedObjs = g; const h0 = hist(); const r = M.grpTurn(it, g, 45); it = cur();
  ok(r && hist() === h0 + 1, '整組旋轉 45°：一個復原點', hist() - h0);
  const HM = hmap(it); ok(HM.size === nH, '轉完吊筋全部仍貼主骨', `${HM.size}/${nH}`);
  const snapRot = JSON.stringify({ w: it.assemblyItems.map(p => [p.instanceId, p.pos.map(r1)]), l: it.extraLayers.length, s: ttl(it), r: (it.modRules || []).length, f: it.fasteners.length });
  const t = hangBtn(); it = cur(); ok(/已經有吊筋/.test(t) && !/脫開/.test(t) && hgs(it).length === nH, '再按加吊筋：提示已經有吊筋、不多加', t);
  g = M.grpOfPart(it, W(rails(it)[0])); A.selectedObjs = g; ok(g.filter(x => x.kind === 'wood' && isH(it, M.getObjectData(it, x))).length === nH, '選整組含全部吊筋', g.length);
  const h1 = hist(); toasts.length = 0; M.deleteSelectedObjects(); it = cur();
  ok(it.assemblyItems.length === 0 && it.extraLayers.length === 0, '刪整組：料、面材清空', `${it.assemblyItems.length}/${it.extraLayers.length}`);
  ok(!it.assemblySteps.some(s => /^(吊筋|封板)$/.test(s.title || '')), '「吊筋」「封板」步驟被移除', ttl(it));
  ok(it.assemblySteps.some(s => s.id === A.activeSubStepId), '目前步驟落在還存在的步驟', A.activeSubStepId);
  ok(hist() === h1 + 1, '刪除一個復原點', hist() - h1); ok(/吊筋」「封板」步驟也一起拿掉/.test(lastT()), '提示步驟一起拿掉', lastT());
  undo(); it = cur(); const snapU = JSON.stringify({ w: it.assemblyItems.map(p => [p.instanceId, p.pos.map(r1)]), l: it.extraLayers.length, s: ttl(it), r: (it.modRules || []).length, f: it.fasteners.length });
  ok(snapU === snapRot, 'Ctrl Z：料、面材、步驟、規則、固定點全回到轉完的樣子', `${ttl(it)} / 料 ${it.assemblyItems.length}`);
  ok(hmap(it).size === nH, 'Ctrl Z 後吊筋仍貼主骨', hmap(it).size);
  M.performRedo(); it = cur(); ok(it.assemblyItems.length === 0 && !it.assemblySteps.some(s => /^(吊筋|封板)$/.test(s.title || '')), 'Ctrl Y 重做刪除：步驟又拿掉', ttl(it)); undo(); it = cur();
  undo(); it = cur(); ok(hmap(it).size === nH && ttl(it) === t0, '再 Ctrl Z 回到沒轉之前（吊筋仍貼著）', `${hmap(it).size} ${ttl(it)}`);
});

// ───────── 4) 天花＋吊櫃底板 → 改天花高度再產生 → 取代 ─────────
sc('4 改天花高度取代（吊櫃留著）', () => {
  newItem({ site: room(), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 4000, W: 3000 })); save(); let it = cur(); const Cc = ids(it);
  hangBtn(); it = cur(); const nH = hgs(it).length; ok(nH > 0 && ttl(it) === 's1→吊筋→封板', '天花加吊筋', `${nH} ${ttl(it)}`);
  A.activeSubStepId = 's1'; M.frameBuild(plain(1800, 600)); save(); it = cur(); const Cab = new Set([...ids(it)].filter(id => !Cc.has(id) && !hgs(it).some(h => h.instanceId === id))); lift(it, Cab, 1900, -1500); save(); it = cur();
  const sCab = sig(it, [...Cab]); ok(Cab.size === 7, '吊櫃底板 7 支', Cab.size);
  ok(M.hgrPick(it, [...Cab].map(id => ({ kind: 'wood', id }))).chains.length === 0, '吊櫃底板不出加吊筋');
  const o = ceil(2300, { L: 4000, W: 3000 }); const r0 = M.frameBuild(o); it = cur();
  ok(r0 === false && o._ask && /天花骨架/.test(o._ask.msg) && /完成面 2400/.test(o._ask.msg), '改高度再產生：問「已經有天花」', o._ask && o._ask.msg);
  ok(o._ask && /組吊筋/.test(o._ask.msg + o._ask.nh) && o._ask.nh === nH / 2, '提示含吊筋組數', o._ask && `${o._ask.nh} vs ${nH / 2}`);
  ok(o._ask && !o._ask.w.some(id => Cab.has(id)), '要刪的不含吊櫃');
  if (!o._ask) return; M.frameBuild({ ...o, dup: 'replace', _del: o._ask, _ask: undefined }); save(); it = cur();
  ok(!it.assemblyItems.some(p => Cc.has(p.instanceId)), '舊天花（含吊筋）全刪', it.assemblyItems.filter(p => Cc.has(p.instanceId)).length);
  ok([...Cab].every(id => it.assemblyItems.some(p => p.instanceId === id)) && sig(it, [...Cab]) === sCab, '吊櫃 7/7 留著、位置不變', [...Cab].filter(id => it.assemblyItems.some(p => p.instanceId === id)).length);
  ok(hgs(it).length === 0, '吊筋 0', hgs(it).length);
  ok(ttl(it) === 's1', '空的「吊筋」「封板」步驟拿掉，只剩 s1', ttl(it));
  const ly = it.extraLayers.map(l => M.objExtent(it, { kind: 'layer', id: l.id })); ok(ly.length && Math.abs(Math.min(...ly.map(e => e.min[1])) - 2300) < 1, '新天花完成面 2300', ly.length && r1(Math.min(...ly.map(e => e.min[1]))));
  ok(it.extraLayers.every(l => l.stepId === 's1') && it.assemblyItems.every(p => p.stepId === 's1'), '新骨架、面材都在 s1');
  ok(!(it.modRules || []).some(r => r.sheet && !it.assemblySteps.some(s => s.id === r.sheet.stepId)), '規則 sheet.stepId 沒指向已刪步驟');
  // 再加吊筋：只吊新天花
  const t = hangBtn(); it = cur(); ok(/已加/.test(t) && ttl(it) === 's1→吊筋→封板', '再加吊筋：s1→吊筋→封板', `${t} / ${ttl(it)}`);
  const HM = hmap(it); ok(hgs(it).length && hgs(it).every(p => HM.has(p.instanceId) && !Cab.has(HM.get(p.instanceId).bone)), '吊筋都掛在新天花主骨、沒掛吊櫃', hgs(it).length);
  ok([...Cab].every(id => it.assemblyItems.find(p => p.instanceId === id).stepId === 's1'), '吊櫃仍在 s1');
  const fb = it.assemblySteps.find(s => s.title === '封板'); ok(it.extraLayers.every(l => l.stepId === fb.id) && (it.modRules || []).filter(r => r.sheet).every(r => r.sheet.stepId === fb.id), '面材與 sheet.stepId 都移到「封板」');
});
sc('4b 停在吊筋時做吊櫃再取代', () => {
  newItem({ site: room(), stock: STK() }); save(); M.frameBuild(ceil(2400, { L: 4000, W: 3000 })); save(); let it = cur(); const Cc = ids(it);
  hangBtn(); it = cur(); const hsId = A.activeSubStepId; // 停在「吊筋」直接做吊櫃
  M.frameBuild(plain(1800, 600)); save(); it = cur(); const Cab = new Set([...ids(it)].filter(id => !Cc.has(id) && !hgs(it).some(h => h.instanceId === id))); lift(it, Cab, 1900, -1500); save(); it = cur();
  const cabStep = [...new Set([...Cab].map(id => stepTitle(it, it.assemblyItems.find(p => p.instanceId === id).stepId)))];
  const o = ceil(2300, { L: 4000, W: 3000 }); M.frameBuild(o); if (!o._ask) return ok(false, '沒問'); M.frameBuild({ ...o, dup: 'replace', _del: o._ask, _ask: undefined }); save(); it = cur();
  ok([...Cab].every(id => it.assemblyItems.some(p => p.instanceId === id)), '吊櫃留著');
  ok(it.assemblySteps.every(s => it.assemblyItems.some(p => p.stepId === s.id) || it.extraLayers.some(l => l.stepId === s.id)), '取代後沒有空步驟', `${ttl(it)}（吊櫃在 ${cabStep}）`);
  ok(it.assemblyItems.filter(p => !Cab.has(p.instanceId)).every(p => p.stepId === 's1'), '新天花放回原骨架那一步 s1', [...new Set(it.assemblyItems.filter(p => !Cab.has(p.instanceId)).map(p => stepTitle(it, p.stepId)))].join());
});

// ───────── 5) 拖曳／方向鍵／直接改主骨位置＋存檔 → 吊筋跟著 ─────────
sc('5 改主骨位置吊筋跟著', () => {
  let it = mkCeil({ d: 6000 }); const g = M.grpOfPart(it, W(rails(it)[0])); hangBtn(); it = cur(); const nH = hgs(it).length;
  // (a) 拖曳：只改骨架（不含吊筋）的座標 → 存檔
  const H0 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])); M.pushUndoSnapshot('拖曳移動'); g.forEach(ref => { const d = M.getObjectData(it, ref); if (d) d.pos = [d.pos[0], d.pos[1], d.pos[2] + 200]; }); save(); it = cur();
  ok(hgs(it).every(p => Math.abs(p.pos[2] - H0.get(p.instanceId)[2] - 200) < 0.2 && Math.abs(p.pos[0] - H0.get(p.instanceId)[0]) < 0.2), '(a) 拖曳骨架 ΔZ 200：吊筋全跟著', hgs(it).filter(p => Math.abs(p.pos[2] - H0.get(p.instanceId)[2] - 200) < 0.2).length + '/' + nH);
  ok(hmap(it).size === nH, '(a) 吊筋仍貼主骨', hmap(it).size);
  // (b) 方向鍵：選骨架（不含吊筋）右移 3 下
  const H1 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])); A.selectedObjs = g.filter(r => M.getObjectData(it, r)); for (let i = 0; i < 3; i++) M.nudgeSelectedObjects(0, 10); save(); it = cur();
  const dx = hgs(it).map(p => r1(p.pos[0] - H1.get(p.instanceId)[0])); ok(dx.every(v => Math.abs(v - 30) < 0.2), '(b) 方向鍵 3 下：吊筋跟著 30mm（不重複帶）', [...new Set(dx)].join());
  ok(hmap(it).size === nH, '(b) 吊筋仍貼主骨', hmap(it).size);
  // (c) 屬性面板直接改一支主骨的座標（順主骨方向 25mm）
  const rl = rails(it)[0], u = M.spAxes(rl.rot)[0], HM = hmap(it), mine = hgs(it).filter(p => HM.get(p.instanceId) && HM.get(p.instanceId).bone === rl.instanceId), others = hgs(it).filter(p => !mine.includes(p));
  const H2 = new Map(hgs(it).map(p => [p.instanceId, [...p.pos]])), R0 = [...rl.pos]; M.pushUndoSnapshot('修改位置'); rl.pos = [rl.pos[0] + u.x * 25, rl.pos[1] + u.y * 25, rl.pos[2] + u.z * 25]; save(); it = cur(); const rl2 = it.assemblyItems.find(p => p.instanceId === rl.instanceId), mv = [0, 1, 2].map(k => r1(rl2.pos[k] - R0[k]));
  ok(mine.length > 0 && mine.every(p => { const q = it.assemblyItems.find(x => x.instanceId === p.instanceId), o = H2.get(p.instanceId); return [0, 1, 2].every(k => Math.abs(q.pos[k] - o[k] - mv[k]) < 0.2); }), '(c) 直接改一支主骨位置：它的吊筋跟著同樣位移', `主骨實際位移 ${mv}，吊筋 ${mine.length} 支`);
  ok(others.every(p => { const q = it.assemblyItems.find(x => x.instanceId === p.instanceId), o = H2.get(p.instanceId); return [0, 1, 2].every(k => Math.abs(q.pos[k] - o[k]) < 0.2); }), '(c) 其他主骨的吊筋不動');
  ok(hmap(it).size === nH, '(c) 吊筋仍全部貼主骨', hmap(it).size);
  // (d) Ctrl Z 三次回到加吊筋後的位置
  undo(); undo(); undo(); it = cur(); ok(hgs(it).every(p => [0, 1, 2].every(k => Math.abs(p.pos[k] - H0.get(p.instanceId)[k]) < 0.2)), '(d) 三次 Ctrl Z 吊筋回原位');
  ok(toasts.every(t => !/橫臂離開|插進/.test(t)), '水平移動沒有橫臂警告', toasts.filter(t => /橫臂/.test(t)).join('/'));
});

// ───────── 6) 拆步驟模式（splitTint）下選取主骨，材質無 NaN ─────────
sc('6 拆步驟選取無 NaN', () => {
  let it = mkCeil(); hangBtn(); it = cur(); const rl = rails(it)[0], hg = hgs(it)[0];
  A.splitMode = true; A.selectedObjs = [W(rl)]; M.buildEditScene(false);
  const G = M.editContentGroup, roots = G.children.filter(c => c.userData && c.userData.kind);
  ok(roots.length >= it.assemblyItems.length, '建圖有物件', `${roots.length}/${it.assemblyItems.length}`);
  const bad = [], fin = c => c && [c.r, c.g, c.b].every(Number.isFinite);
  const scan = tag => { roots.forEach(root => root.traverse(m => { if (!m.material) return; [].concat(m.material).forEach(t => { if (t.color && !fin(t.color)) bad.push(`${tag}:color ${root.userData.kind}`); if (t.emissive && !fin(t.emissive)) bad.push(`${tag}:emissive`); const k = t.userData && t.userData.mk0; if (k != null && !(k.isColor && fin(k))) bad.push(`${tag}:mk0=${typeof k}`); }); })); };
  scan('建圖'); ok(!bad.length, '拆步驟建圖：所有材質顏色有限、mk0 是 Color', bad.slice(0, 5).join());
  const rootOf = id => roots.find(r => r.userData.id === id), meshCol = root => { let c = null; root.traverse(m => { if (!c && m.isMesh && m.material && !Array.isArray(m.material) && m.material.color && m.material.emissive) c = m.material; }); return c; };
  const mr = meshCol(rootOf(rl.instanceId)), other = rails(it).find(p => p !== rl && p.stepId === rl.stepId), mo = other && meshCol(rootOf(other.instanceId));
  ok(mr && mr.userData.splitTinted !== undefined || (mr && rootOf(rl.instanceId)), '找到選取主骨的材質');
  console.log('  [6] 選取主骨色', mr && mr.color.getHexString(), '同步驟未選', mo && mo.color.getHexString(), 'mk0', mr && mr.userData.mk0 && mr.userData.mk0.getHexString(), 'emissive', mr && mr.emissive.getHexString());
  ok(mr && mo && Math.abs(mr.color.r - mo.color.r) + Math.abs(mr.color.g - mo.color.g) + Math.abs(mr.color.b - mo.color.b) > 0.1, '選取主骨顏色和同步驟未選取主骨看得出差異', mr && mo && `${mr.color.getHexString()} vs ${mo.color.getHexString()}`);
  const mh = meshCol(rootOf(hg.instanceId)); ok(mh && mo && mh.color.getHex() !== mo.color.getHex(), '吊筋（另一步）顏色和骨架步驟色不同', mh && mo && `${mh.color.getHexString()} vs ${mo.color.getHexString()}`);
  // 滑過（markMesh）、還原、再建圖
  const save1 = []; M.markMesh(rootOf(rl.instanceId), '#e5590f', 0.5, save1); bad.length = 0; scan('滑過'); ok(!bad.length, '滑過選取主骨後無 NaN', bad.slice(0, 5).join());
  M.ev('markRestore')(save1); M.markMesh(rootOf(other.instanceId), '#dc2626', 0.6); bad.length = 0; scan('重標'); ok(!bad.length, '重標撞到色後無 NaN', bad.slice(0, 5).join());
  A.selectedObjs = M.grpOfPart(it, W(rl)); M.buildEditScene(false); bad.length = 0; const roots2 = M.editContentGroup.children.filter(c => c.userData && c.userData.kind); roots2.forEach(root => root.traverse(m => { if (!m.material) return; [].concat(m.material).forEach(t => { if (t.color && !fin(t.color)) bad.push('color'); const k = t.userData && t.userData.mk0; if (k != null && !(k.isColor && fin(k))) bad.push('mk0'); }); }));
  ok(!bad.length, '選整組後重建圖仍無 NaN', bad.length);
  A.splitMode = false;
});

// ───────── 7) 架高地板不出現加吊筋 ─────────
sc('7 架高地板不出加吊筋', () => {
  for (const withSt of [false, true]) {
    const tag = withSt ? '面材地板' : '模數地板';
    newItem({ site: room(), stock: STK() }); save();
    const o = { L: 4000, W: 3000, ...(withSt ? { st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false } : { mods: '450' }), sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 0, yaw: 90, spin: 0, roll: false, at: 'floor' } };
    M.frameBuild(o); save(); let it = cur(); ok(it.assemblyItems.length > 0, `${tag} 產生`, it.assemblyItems.length);
    const g = M.grpOfPart(it, W(rails(it)[0] || it.assemblyItems[0])); A.selectedObjs = g; M.grpMove(it, g, [0, 800, 0], '整組平移'); save(); it = cur();
    const pk = M.hgrPick(it, allRefs(it)); ok(pk.chains.length === 0, `${tag} 架高 800：hgrPick 0 條`, pk.chains.length);
    A.selectedObjs = rails(it).map(W); let menu = []; try { menu = M.objectMenuItems(null).filter(Boolean).map(x => x.label); } catch (e) { menu = ['例外 ' + e.message]; }
    ok(!menu.includes('加吊筋'), `${tag} 架高：右鍵選單沒有「加吊筋」`, menu.join(','));
    toasts.length = 0; M.hgrGo(); it = cur(); ok(hgs(it).length === 0 && !/已加/.test(lastT()), `${tag} 架高：硬按加吊筋也不加`, lastT());
    ok(!it.assemblySteps.some(s => /吊筋|封板/.test(s.title || '')), `${tag} 架高：沒開吊筋／封板步驟`, ttl(it));
    // 舊存檔（拿掉 at、hgAt）照樣不吊
    it.modRules.forEach(r => { delete r.at; delete r.hgAt; }); it.assemblyItems.forEach(p => delete p.at); ok(M.hgrPick(it, allRefs(it)).chains.length === 0, `${tag} 架高舊存檔（沒記面）：仍不吊`);
  }
  // 對照：天花的右鍵選單有「加吊筋」（確認上面的檢查有效）
  let it = mkCeil(); A.selectedObjs = rails(it).map(W); let menu = []; try { menu = M.objectMenuItems(null).filter(Boolean).map(x => x.label); } catch (e) { menu = ['例外 ' + e.message]; }
  ok(menu.includes('加吊筋'), '對照：天花主骨的右鍵選單有「加吊筋」', menu.join(','));
});

// ───────── 8)（附加）117A at＝free × 117C hgAt：用參數產生、朝下封板、搬到樓板下的天花骨架 ─────────
sc('8 參數產生的天花（at=free）可加吊筋', () => {
  newItem({ site: room(), stock: STK() }); save();
  M.frameBuild({ L: 3000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, plane: { tilt: 180, yaw: 90, spin: 0, roll: false } }); save();
  let it = cur(); const B = it.assemblyItems.map(p => E(it, p)), dy = 2600 - Math.max(...B.map(b => b.max[1])), cx = (Math.max(...B.map(b => b.max[0])) + Math.min(...B.map(b => b.min[0]))) / 2, cz = (Math.max(...B.map(b => b.max[2])) + Math.min(...B.map(b => b.min[2]))) / 2;
  M.grpMove(it, M.grpOfPart(it, W(rails(it)[0])), [-cx, dy, -cz], '整組平移'); save(); it = cur();
  const tags = [...new Set(it.modRules.map(r => `at=${r.at}/hgAt=${r.hgAt}`))].join();
  ok(M.hgrPick(it, allRefs(it)).chains.length > 0, '朝下封板、頂貼樓板的參數骨架：hgrPick 有主骨可吊', `0 條；規則 ${tags}（r.at || r.hgAt 取到 free）`);
});

await new Promise(r => setTimeout(r, 300));
let P = 0, F = 0; for (const [k, v] of Object.entries(SC)) { P += v.pass; F += v.fail; console.log(`${v.fail ? 'FAIL' : 'ok  '} ${k}: pass ${v.pass} fail ${v.fail}`); }
console.log(`tInt pass ${P} fail ${F}`); if (errs.length) console.log('unhandled', errs.slice(0, 5));
console.log('__JSON__' + JSON.stringify(SC));
process.exit(0);
