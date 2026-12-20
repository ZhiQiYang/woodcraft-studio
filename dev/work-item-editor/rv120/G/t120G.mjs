// 120G 測試（第二十三輪低度問題：文字、版面、小行為）。互動的部分在瀏覽器 br/v120G.cjs（真的 DOM、鍵盤）。
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/G/t120G.mjs
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/S/hS.mjs');
const { M, newItem, save, toasts } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const has = (s, m) => ok(html.includes(s), m, s.slice(0, 80));
const no = (s, m) => ok(!html.includes(s), m, s.slice(0, 80));
// 靜態：文字
has("兩個面互相平行、在同一個平面上，面和面的距離是 0，沒有建立尺寸", '低4 平行面距離 0 的說法');
has("!relMode.b ? '點第二個面' : '再點這兩支可繼續補'", '低7 中間補做完：狀態條和下方說法一致');
has("'正交・右側視圖'", '低8 右側視圖'); has("{ label: '右側視圖', run: () => setEditCameraView('side') }", '低8 右鍵選單也寫右側視圖');
has("showToast(`已加參考線：${name}`)", '低9 參考線名稱不重複引號');
no("cutName = (c) => (c.autoSpliceName ? `加工件 ${c.targetLength}mm` : c.name) || `${c.targetLength}mm 加工件`", '低10 備料調整訊息不用「1200mm 加工件」（腳本匯出格式不動）');
has("${/^加工件/.test(cutName(c)) ? '' : '加工件'}「${cutName(c)}」調整為", '低10 名字本來就是「加工件 …」時不重複');
has("選的料不在同一排（頭尾兩支是斜的）", '低12 斜向模數橫撐先提醒');
has("已把 ${uSelSay(item, mvd)}移到「${label}」", '低14「） 移到」少一個空格');
has("Z ${Math.round(-sn.p[1]) || 0}", '低15 平面圖讀數的 Z 和 3D 同號'); has("g.textAlign = 'center'; g.fillText(nm,", '低15 現場物件名字寫在中間');
{ const m = (ax) => ev(`dtModeNow({ on: true, sub: 'new', draft: { ax: '${ax}', v: 1 } })[2]`); ok(m('x') === '打 X 位置，Enter 確定' && m('z') === '打 Z 位置，Enter 確定' && m('y') === '打離地高度，Enter 確定', '低17 「打 X 位置」有空格，「打離地高度」不加', [m('x'), m('y')]); }
has("Math.atan(Math.tan(hv) * (cam.aspect || 1))", '低22a 直式手機照水平視角拉遠');
ok(/\/\* ── 120G end ── \*\/\r?\n/.test(html) && html.split('121A end').length === 2, '120G 結尾標記、121A 在');
// 行為：低 10 名字
{ newItem({ cutRequests: [{ id: 'c1', rawId: 'r', name: '', targetLength: 1200, qty: 1 }], assemblySteps: [{ id: 's1', title: 'a' }] }); save(); M.renderAll(false);
  toasts.length = 0; ev("(() => { const it = getCurrentItem(); for (let i = 0; i < 3; i++) it.assemblyItems.push({ instanceId: 'q' + i, stepId: 's1', cutReqId: 'c1', name: '', w: 27, h: 33, length: 1200, pos: [0, 16.5, i * 200], rot: [0, 0, 0], color: '#e09f3e' }); saveLibraryToStorage(); return 1; })()");
  const m = toasts.concat(ev('(typeof supMsgs !== "undefined" ? [] : [])')).join('｜'); ok(!/1200mm 加工件/.test(m), '低10 提示不會寫「1200mm 加工件」', m); }
// 行為：低 24 打數字時不留游標那時候的「不能再短」
{ const R = { instanceId: 'w1', stepId: 's1', name: '橫料', w: 27, h: 33, length: 1000, pos: [0, 1000, 0], rot: [0, 0, 0], color: '#e09f3e' };
  newItem({ assemblySteps: [{ id: 's1', title: 'a' }], assemblyItems: [R] }); save(); M.renderAll(false);
  ev("globalThis.__cr0 ||= cpRay; cpRay = (e) => { if (e.ray) raycaster.ray.copy(e.ray); return { left: 0, top: 0, width: 800, height: 600 }; }; wAlt = false");
  ev('stStart()'); ev(`stPick({ clientX: 100, clientY: 100, pick: { root: { userData: { kind: 'wood', id: 'w1' } }, hit: { point: new THREE.Vector3(495, 1000, 0) } } })`);
  ev('(() => { const c = st.cands.find(c => c.a === 0 && c.sgn === 1); stUse(c); st.fix = true; })()');
  ev('st.delta = stClamp(-5000); stTipShow()'); ok(/不能再短/.test(ev('stTip.innerHTML')), '游標縮到底：寫不能再短');
  ev("st.typed = '300'; stTipShow()"); const t = ev('stTip.innerHTML'); ok(!/不能再短/.test(t), '低24 打 300（拉長）：不再寫不能再短', t);
  ev("st.typed = '-5000'; stTipShow()"); ok(/不能再短/.test(ev('stTip.innerHTML')), '打 -5000：照樣寫不能再短');
  ok(ev('st.delta') === -990, '提示重算不改目前的長度', ev('st.delta')); ev('stEnd()'); ev('if (globalThis.__cr0) cpRay = globalThis.__cr0'); }
console.log(`t120G pass ${P} fail ${F}`);
process.exit(0);
