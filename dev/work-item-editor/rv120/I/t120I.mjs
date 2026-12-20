// 120I 測試：拖曳複製後打 *N／/N 連排（互動在瀏覽器 br/v120I.cjs：真的滑鼠拖、按 Ctrl、打字）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/I/t120I.mjs
const H = await import(process.env.KIT_FILE + process.env.KIT_DIR + '/rv119/S/hS.mjs');
const { newItem, save, toasts } = H, ev = (s) => H.M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const sc = (n, f) => { try { f(); } catch (e) { F++; console.log('✗', n, '例外', e.message); } };
const setup = () => { newItem({ assemblySteps: [{ id: 's1', title: 'a' }], assemblyItems: [{ instanceId: 'a', stepId: 's1', cutReqId: 'c', name: '橫撐', w: 27, h: 33, length: 900, pos: [0, 16.5, 0], rot: [0, 0, 0] }], cutRequests: [{ id: 'c', rawId: 'r', name: '橫撐', targetLength: 900, qty: 1 }] }); save(); H.M.renderAll(false);
  ev("appState.viewMode = 'edit'; appState.editStep = 3; (() => { const it = getCurrentItem(), p = it.assemblyItems.find(x => x.instanceId === 'a'); pushUndoSnapshot('拖曳複製'); appState.selectedObjs = cloneMoved(it, [{ r: { kind: 'wood', id: 'a' }, d: p, pos: [0, 16.5, -418] }]); saveLibraryToStorage(); dcRemember(it, [{ kind: 'wood', id: 'a' }], [0, 0, -418]); })()"); };
const zs = () => ev("getCurrentItem().assemblyItems.filter(p => p.instanceId !== 'a').map(p => p.pos[2]).sort((a, b) => b - a)");
sc('*5', () => { setup(); ok(ev('dcLive()'), '剛複製完可以連排'); ev("dcGo('*5')"); const z = zs(); ok(z.length === 5 && z.every((v, i) => Math.abs(v + 418 * (i + 1)) < 0.06), '*5：共 5 支、間距 418（照拖的方向）', z);
  ok(ev("getCurrentItem().cutRequests.find(c => c.id === 'c').qty") >= 6, '加工件數量跟著加', ev("getCurrentItem().cutRequests.find(c => c.id === 'c').qty"));
  ev("dcGo('x3')"); ok(zs().length === 3, '再打 x3：重排成 3 支（不疊加）', zs()); ev("dcGo('/2')"); const z2 = zs(); ok(z2.length === 2 && Math.abs(z2[0] + 627) < 0.06 && Math.abs(z2[1] + 1254) < 0.06, '/2：3 份的總長分 2 等分', z2);
  ev('performUndo()'); ok(zs().length === 0, 'Ctrl+Z 一次回到複製前', zs()); });
sc('失效', () => { setup(); ev("appState.selectedObjs = [{ kind: 'wood', id: 'a' }]"); ok(!ev('dcLive()'), '選了別的就不能連排'); setup(); ev("pushUndoSnapshot('別的事')"); ok(!ev('dcLive()'), '複製完又做了別的就不能連排');
  setup(); toasts.length = 0; ev("dcGo('*0')"); ok(toasts.some(t => /1 到 50/.test(t)) && zs().length === 1, '*0：提醒份數範圍，不動', toasts); ev("dcGo('abc')"); ok(toasts.some(t => /看不懂/.test(t)), '亂打：說看不懂'); });
sc('數字不切步驟', () => { setup(); ev("dcRep.typed = '*'"); ok(ev('typingDist()') === true, '打連排份數時「1／2／3 切換步驟」不接手'); ev("dcRep.typed = ''"); });
sc('提示與快捷鍵表', () => { ok(/打 \*5 按 Enter 可連排成 5 支/.test(ev('dcHint()')), '複製完的提示有說 *5'); ok(ev("KEY_SHEET.some(g => (g[1] || []).some(r => r[0] === '*5、/5'))"), '快捷鍵表有 *5、/5'); });
console.log(`t120I pass ${P} fail ${F}`); process.exit(0);
