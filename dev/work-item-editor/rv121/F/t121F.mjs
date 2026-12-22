// 121F 模型切換（平常 Sonnet 5.5、可試 5.6）。假的 Claude 回覆，不連 API、不花額度。
const { M, newItem, save } = await import(process.env.KIT_URL + 'rv119/L/hL.mjs'); const ev = (s) => M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d)?.slice(0, 300)); } };
const S5 = 'claude-sonnet-5-5', S6 = 'claude-sonnet-5-6', AI = ev('AI'), url = 'data:image/png;base64,QUJD', calls = [], rs = [];
const reply = (text, u = {}) => ({ content: [{ type: 'thinking', thinking: '', signature: 's' + calls.length }, { type: 'text', text }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 2000, cache_read_input_tokens: 10000, cache_creation_input_tokens: 4000, ...u } });
AI.makeClient = () => ({ beta: { messages: { stream(p) { calls.push(JSON.parse(JSON.stringify(p))); const r = rs.shift(); return { on() { return this; }, abort() {}, async finalMessage() { if (r instanceof Error) throw r; return r; } }; } } } });
AI.keyMem = 'offline'; newItem({ name: '測試工項' }); save(); const send = (t, ph = [], ...r) => { rs.push(...(r.length ? r : [reply('好的')])); return ev('aiSend')(t, '', false, ph); }, last = () => calls.at(-1);

ok(ev('aiCfg().model') === S5, '沒選過＝5.5');
await send('一'); ok(last().model === S5, '預設送 5.5', last().model);
for (const bad of ['claude-opus-5-5', 'constructor', '', null]) { ev(`aiCfgSave({ model: ${JSON.stringify(bad)} })`); ok(ev('aiCfg().model') === S5, `不認得的設定（${bad}）→ 5.5`, ev('aiCfg()')); }
ev(`aiCfgSave({ model: '${S6}' })`); ev('aiCfgSave({ withCur: false })'); ok(ev('aiCfg().model') === S6 && ev('aiCfg().withCur') === false, '選 5.6 會記住，改別的設定不會跳回去');
await send('二'); const p = last(); ok(p.model === S6, '送出用 5.6'); ok(p.output_config.effort === 'medium' && p.thinking.type === 'adaptive' && Object.keys(p.thinking).length === 1, 'effort 寫明 medium、adaptive', p.thinking);
ok(!('fallbacks' in p) && !('betas' in p) && !('temperature' in p) && !('tool_choice' in p), '沒附圖：請求格式照舊、不設備援', Object.keys(p));
ok(p.messages.length === 3 && p.messages[1].content[0].type === 'thinking' && p.messages[1].content[0].signature, '換模型後之前的回覆原樣送回', p.messages[1]);

/* 費用：同價 */
const u = { input_tokens: 1000, output_tokens: 2000, cache_read_input_tokens: 10000, cache_creation_input_tokens: 4000 }, a = ev('aiCost')(S5, u), b = ev('aiCost')(S6, u);
ok(Math.abs(b.usd - (1000 * 2 + 2000 * 10 + 10000 * 0.1 + 4000 * 2.5) / 1e6) < 1e-12 && a.usd === b.usd && a.tok === b.tok, '5.6 價目和 5.5 相同', [a, b]);
ok(AI.turn.model === S6 && Math.abs(AI.turn.usd - b.usd) < 1e-12 && AI.turn.tok === 17000 && Math.abs(AI.usd - 2 * b.usd) < 1e-12, '上一則只算那一則，總數照加', [AI.turn, AI.usd]);
await send('三', [], reply('{"格式":"壞資料"}'), reply('改用文字說明')); ok(Math.abs(AI.turn.usd - 2 * b.usd) < 1e-12, '自動修正的費用算在同一則', AI.turn);
const t = AI.turn; await send('四', [], new Error('x')); ok(AI.turn === t, '沒有送達：不改上一則的紀錄');

/* 附過圖：那次請求照舊；之後（含自動修正）圖不重送，改請 API 略過接不上的思考內容 */
for (const m of [S5, S6]) {
  AI.msgs = []; AI.photo = false; ev(`aiCfgSave({ model: '${m}' })`); const n = calls.length;
  await send('看圖', [url], new Error('x')); ok(AI.photo === false, `${m} 附圖沒送達：不算附過圖`);
  await send('看圖', [url], reply('{"格式":"壞資料"}'), reply('是一面牆')); const [c1, c2] = calls.slice(n + 1);
  ok(c1.messages.at(-1).content[0].type === 'image' && !('betas' in c1) && !c1.thinking.block_binding, `${m} 帶圖那次：照舊`, c1.thinking);
  const good = (c) => c.thinking.type === 'adaptive' && c.thinking.block_binding?.prefix_mismatch_behavior === 'drop_block' && c.betas?.join() === 'thinking-binding-controls-2026-08-01' && !JSON.stringify(c.messages).includes('QUJD');
  ok(good(c2), `${m} 自動修正：不帶圖、略過接不上的思考`, [c2.thinking, c2.betas]); await send('再說一次'); ok(good(last()), `${m} 下一則：同上`, [last().thinking, last().betas]);
}
AI.SDK = { NotFoundError: class NotFoundError extends Error {} }; ok(/404.*設定.*換另一個模型/.test(ev('aiErrText')(new AI.SDK.NotFoundError('model: x'))), '金鑰不能用這個模型：說怎麼換回來'); AI.SDK = null;
ok(!/AI_MODELS\[AI_MODEL\]\.label/.test(ev('aimInit.toString()')), '面板下方的模型名稱跟著選的走');
console.log('t121F pass', P, 'fail', F); process.exit(0);
