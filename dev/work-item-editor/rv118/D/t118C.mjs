// 118C 測試（node 能測的部分）：第 16 項加工件顯示名稱、cutFor 改名；其餘（F 鍵、WebGL 提示、面板、標題）靜態檢查程式碼
// 執行（在 scratchpad）：node rv118/D/t118C.mjs   （MOD 預設 mod87.mjs）
process.chdir(process.env.KIT_DIR);
import fs from 'fs';
process.env.SOFT ||= '1'; process.env.MOD ||= 'mod87.mjs';
const N = await import(process.env.KIT_URL + 'rv118/A/xhang_h.mjs');
const M = fs.readFileSync(process.env.MOD, 'utf8'), HTML = fs.readFileSync('build2/work-item-editor.html', 'utf8');
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const it = () => ({ id: 'I', name: 't', rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 1 }], cutRequests: [], assemblyItems: [], extraLayers: [], fasteners: [], assemblySteps: [{ id: 's1', title: 'a' }], stock: [], kerf: 0 });
const auto = (len, id = 'c' + len) => ({ id, rawId: 'r', name: '加工件', autoSpliceName: true, targetLength: len, qty: 1, color: '#fff' });

// cutFor：帶名稱的新料沿用 autoSpliceName 的同長度計畫 → 改名、清旗標
{ const x = it(); x.cutRequests.push(auto(406)); const { c, made } = N.api.cutFor(x, 'r', 406, { name: '橫撐' });
  ok(!made && c.name === '橫撐' && !c.autoSpliceName, 'cutFor：「加工件」計畫被「橫撐」沿用 → 改名橫撐、清掉 autoSpliceName', c); }
{ const x = it(); x.cutRequests.push(auto(406)); const old = { id: 'k', rawId: 'r', name: '主料', targetLength: 500, qty: 1 }; x.cutRequests.push(old); const { c } = N.api.cutFor(x, 'r', 406, old);
  ok(c.name === '加工件' && c.autoSpliceName, 'cutFor：拿裁切計畫當樣板（改長度）時不改名（和 854 之前一樣）', c); }
{ const x = it(); x.cutRequests.push(auto(406)); const { c } = N.api.cutFor(x, 'r', 406, null);
  ok(c.name === '加工件' && c.autoSpliceName, 'cutFor：沒帶名稱 → 不改名', c); }
{ const x = it(); const n = { ...auto(406), autoSpliceName: undefined, name: '立柱' }; delete n.autoSpliceName; x.cutRequests.push(n); const { c } = N.api.cutFor(x, 'r', 406, { name: '橫撐' });
  ok(c.name === '立柱', 'cutFor：使用者取過名字的計畫不改名', c); }
// repairRefs：找不到原料的訊息顯示「加工件 406mm」
{ const out = []; const cuts = [{ ...auto(406), rawId: 'gone' }, { ...auto(776, 'c2'), rawId: 'gone' }]; N.api.repairRefs([{ id: 'r', name: '角材', w: 27, h: 33, length: 2424 }], cuts, [], out);
  ok(out.some(m => m.includes('加工件「加工件 406mm」')) && out.some(m => m.includes('加工件「加工件 776mm」')), 'repairRefs：訊息顯示含長度的名字', out); }
// 靜態：c.name || 長度 的顯示名稱都改成 autoSpliceName 帶長度
const NM = "(c.autoSpliceName ? `加工件 ${c.targetLength}mm` : c.name)";
for (const [k, s] of [['刪除確認', "刪除「${" + NM], ['每種加工件各一步', "title: `裁${" + NM], ['備料調整訊息 cutName', "cutName = (c) => " + NM], ['原料不存在（兩處）', "加工件「${" + NM + " || c.targetLength + 'mm'}」對應的原料已不存在"], ['腳本匯出', "件: " + NM], ['腳本匯入', "const nm = c ? (" + NM]])
  ok(M.includes(s), `靜態：${k} 用含長度的名字`);
ok(!/c\.name \|\| c\.targetLength \+ 'mm'/.test(M), '靜態：沒有遺漏的 c.name || 長度+mm');
ok(M.includes("if (m.sp && (!c.name || c.autoSpliceName))"), '靜態：續接補強料沿用「加工件」計畫時改名');
// 1) F 鍵
ok(/\? focusSelectedObjects\(\) : buildEditScene\(true\);/.test(M) && !M.includes('buildEditScene(true, true)'), '靜態：F／聚焦按鈕沒選取時走 buildEditScene(true)（有講解視角就回講解視角）');
ok(M.includes('沒選取則回到這一步的講解視角，沒記過就顯示全部）(F)') && M.includes("['F', '聚焦選取物件（沒選取則回到講解視角，沒記過就顯示全部）']"), '靜態：按鈕提示與快捷鍵表說法一致');
// 3) WebGL 提示
ok(/glLost\.add\(canvas\); glNoteSync\(\); \} \}, 3000\)/.test(M) && /glLost\.delete\(canvas\); glNoteSync\(\);/.test(M) && (M.match(/watchGL\(/g) || []).length === 4, '靜態：三個 renderer 都經過 watchGL，3 秒提示、恢復後收起');
// 4) 面板
ok(HTML.includes('#right-inspector:not(.peek):not(.insp-flow):has(>.insp-scroll){') && HTML.includes('#right-inspector.insp-flow:has(>.insp-scroll)>.insp-actions{position:static}') && M.includes('sc.clientHeight < 220'), '靜態：可捲區 < 220px 改成跟著內容排');
// 5) 加吊筋 標題
ok((HTML.match(/insp-peek:has\(\[data-grp-all\],\[data-hgr-add\]\)/g) || []).length === 3, '靜態：有加吊筋按鈕時名稱自己佔一行');
console.log(`t118C pass ${P} fail ${F}`);
