// 121G 操作手冊：手冊裡「」框起來的字，畫面上都要真的有。假的 Claude 回覆，不連 API。
import { readFileSync } from 'node:fs';
const { M, newItem, save } = await import(process.env.KIT_URL + 'rv119/L/hL.mjs'); const ev = (s) => M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d)?.slice(0, 400)); } };
const G = ev('AI_GUIDE'), src = readFileSync(process.env.HTML, 'utf8');
// 原始碼去掉手冊、AI 規則、整行註解，剩下的才算「畫面上有」
let ui = src; for (const c of [G, ev('AI_RULES'), ev('AI_DESIGN_RULES'), ev('AI_PHOTO_RULES')]) { const n = c.replace(/\n/g, '\r\n'); ui = ui.split(ui.includes(n) ? n : c).join(''); }
ok(!ui.includes('【操作手冊】'), '比對前已把手冊拿掉');
ui = ui.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const own = new Set(['怎麼做、在哪裡、按哪個、為什麼沒反應', '這個我不確定', '幫我做、幫我改']);
const terms = [...new Set([...G.matchAll(/「([^」]+)」/g)].map(m => m[1]))].filter(t => !own.has(t));
ok(terms.length > 70, '手冊有寫到夠多按鈕', terms.length);
const rx = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), lab = (t) => new RegExp(`[>'"\`}]\\s*${rx(t)}|${rx(t)}\\s*<`).test(ui); // } ＝圖示後面直接接字
const miss = terms.filter(t => !lab(t)); ok(!miss.length, '每個按鈕名稱畫面上都有', miss);
// 快捷鍵：以程式裡的快捷鍵表為準
const KS = ev("KEY_SHEET.map(g => g[1].map(r => r.join('：')).join('\\n')).join('\\n')");
for (const [k, re] of [['Q', /^Q：/m], ['1、2、3', /^1 2 3：/m], ['（F）', /^F：聚焦/m], ['按 H', /^H：隱藏/m], ['（E）', /^W ／ E：移動／旋轉/m], ['（P）', /^P ／ N：固定點／備忘/m], ['（N）', /^P ／ N/m], ['（M）', /^M：尺寸/m], ['（O）', /^O：順序畫筆/m], ['（L）', /^L：.*雷射/m], ['（S）', /^S：單一舞台/m], ['（B）', /^B：工料總表/m], ['Ctrl+D', /^Ctrl D/m], ['Ctrl+A', /^Ctrl A/m], ['Ctrl+K', /^Ctrl K/m], ['Shift 100、Ctrl 1', /Shift 100mm、Ctrl 1mm/], ['*5', /\*5 按 Enter 連排成 5 支/], ['V 換直立', null]]) ok(G.includes(k) && (!re || re.test(KS)), `快捷鍵 ${k}`);

// 提示詞：只有一段、固定不變、有快取
const sys = ev('aiSystem()'); ok(sys.length === 1 && sys[0].cache_control.type === 'ephemeral', '系統提示詞一段、有快取'); ok(sys[0].text.endsWith(G), '手冊接在最後');
ok(sys[0].text.startsWith(ev('SCRIPT_SPEC')) && ['AI_RULES', 'AI_DESIGN_RULES', 'AI_PHOTO_RULES'].every(k => sys[0].text.includes(ev(k))), '原本的規則都還在');
ok(G.length < 5200, '手冊長度有上限', G.length); ok(!/\*\*|^#|```/m.test(G), '手冊本身不用 Markdown 標記');
ok(/手冊沒寫到的，直接說「這個我不確定」/.test(G) && /不可以自己猜按鈕名稱/.test(G) && /你按不到畫面上的按鈕/.test(G) && /不輸出劇本 JSON/.test(G), '不編按鈕、不說自己會按、教學不出草稿');

// 每則訊息帶裝置與畫面；不漏出工項內容；系統提示詞不跟著變
newItem({ name: '私人工項名' }); save(); const AI = ev('AI'), calls = [];
AI.makeClient = () => ({ beta: { messages: { stream(p) { calls.push(JSON.parse(JSON.stringify(p))); return { on() { return this; }, abort() {}, async finalMessage() { return { content: [{ type: 'text', text: '1. 先選料' }], stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 } }; } }; } } } });
AI.keyMem = 'offline'; const said = () => { const c = calls.at(-1).messages.filter(m => m.role === 'user').at(-1).content; return typeof c === 'string' ? c : c.map(x => x.text || '').join(''); };
ev("aiCfgSave({ withCur: false }); appState.viewMode = 'overview'"); await ev('aiSend')('怎麼複製？'); ok(/^【使用者的畫面】(電腦|手機|觸控螢幕).*，流程總覽\n/.test(said()), '總覽', said()); ok(!said().includes('私人工項名') && said().endsWith('【我的要求】\n怎麼複製？'), '不附工項時不帶工項名稱', said());
for (const [n, t] of [[1, '第 1 步原料準備'], [2, '第 2 步裁切加工'], [3, '第 3 步施工子步驟']]) { ev(`appState.viewMode = 'edit'; appState.editStep = ${n}`); ok(ev('aiScreen()').includes(`工項編輯・${t}`), t, ev('aiScreen()')); }
await ev('aiSend')('那手機呢？'); ok(new Set(calls.map(c => JSON.stringify(c.system))).size === 1, '同一段對話系統提示詞不變'); ok(JSON.stringify(calls[1].messages[0].content).replace(/,?"cache_control":\{[^}]*\}/g, '') === JSON.stringify(calls[0].messages[0].content).replace(/,?"cache_control":\{[^}]*\}/g, ''), '前一則訊息不改寫');
ok(ev('AI.last')?.kind !== 'ok' && !ev('AI.last?.result'), '只回文字：沒有草稿、不當成錯誤', ev('AI.last')); ok(ev('aimHelloHtml()').includes('怎麼把一支料用同樣間距複製五支？'), '開場有操作題的範例');
console.log(`t121G pass ${P} fail ${F}`); process.exit(F ? 1 : 0);
