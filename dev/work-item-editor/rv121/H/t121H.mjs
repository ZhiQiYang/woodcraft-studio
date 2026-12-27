// 121H 變身：Claude 娘 ⇄ GPT 娘。fetch 換成假的 SSE 回覆，不連 API、不花額度。
const { M, newItem, save } = await import(process.env.KIT_URL + 'rv119/L/hL.mjs'); const ev = (s) => M.ev(s);
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d)?.slice(0, 400)); } };
const AI = ev('AI'), url = 'data:image/png;base64,QUJD', SOL = 'gpt-6.2-sol', S5 = 'claude-sonnet-5-5', enc = new TextEncoder(), KEY = 'sk-proj-FAKE-1234', reqs = [], rs = [];
const usage = { input_tokens: 15000, input_tokens_details: { cached_tokens: 10000, cache_write_tokens: 4000 }, output_tokens: 2000, output_tokens_details: { reasoning_tokens: 500 }, total_tokens: 17000 };
const out = (t, n = 1) => [{ id: 'rs_' + n, type: 'reasoning', summary: [], encrypted_content: 'enc' + n }, { id: 'msg_' + n, type: 'message', role: 'assistant', status: 'completed', phase: 'final_answer', content: [{ type: 'output_text', text: t, annotations: [] }] }];
const sse = (evs, { eol = '\n', size = 7, hang = false, tail = true } = {}) => { const b = enc.encode(evs.map((e, i) => `event: ${e.type}${eol}data: ${JSON.stringify({ ...e, sequence_number: i })}`).join(eol + eol) + (tail ? eol + eol : '')); let i = 0;
  return (sg) => ({ ok: true, status: 200, body: new ReadableStream({ pull(c) { if (i < b.length) { c.enqueue(b.slice(i, i += size)); return; } if (!hang) return c.close(); return new Promise((_, no) => sg.addEventListener('abort', () => { const e = new DOMException('x', 'AbortError'); try { c.error(e); } catch {} no(e); })); } }) }); };
const deltas = (t) => t.match(/[\s\S]{1,3}/gu).map(d => ({ type: 'response.output_text.delta', delta: d })), good = (t, n, o) => sse([{ type: 'response.created', response: { status: 'in_progress', output: [] } }, ...deltas(t), { type: 'response.completed', response: { status: 'completed', output: out(t, n), usage } }], o);
const bad = (status, error) => () => ({ ok: false, status, body: null, json: async () => ({ error }) });
globalThis.fetch = async (u, o) => { reqs.push({ u, h: o.headers, m: o.method, cred: o.credentials, b: JSON.parse(o.body) }); const r = rs.shift(); if (r instanceof Error) throw r; return r(o.signal); };
const send = async (t, ph = [], ...r) => { rs.push(...(r.length ? r : [good('好的')])); return ev('aiSend')(t, '', false, ph); }, last = () => reqs.at(-1), lg = () => AI.log.at(-1).text;
newItem({ name: '測試工項' }); save();

/* 開頁：沒變過身就是 Claude 娘，舊設定、舊金鑰照用 */
localStorage.setItem('work_item_editor_ai_cfg', JSON.stringify({ model: 'claude-sonnet-5-6', withCur: false, fab: true })); localStorage.setItem('work_item_editor_ai_key', 'sk-ant-OLD');
ok(ev('aiWho()') === 'claude' && ev('aiCfg()').model === 'claude-sonnet-5-6' && ev('aiKeyGet()') === 'sk-ant-OLD', '舊設定與舊金鑰照用', ev('aiCfg()'));
const cs = ev('aiSystem()')[0].text; ok(cs.includes('你在介面上的名字是「Claude 娘」') && !cs.includes('GPT 娘'), 'Claude 娘的說明書名字沒變');
AI.msgs = [{ role: 'user', content: '和 Claude 說的' }, { role: 'assistant', content: [{ type: 'text', text: 'Claude 回的' }] }]; AI.log = [{ who: 'me', text: '和 Claude 說的' }]; AI.usd = 1; AI.tok = 5; AI.last = { kind: 'ok', draft: 1 };

/* 變身 */
AI.busy = true; ev('aimMorph()'); ok(ev('aiWho()') === 'claude', '回覆中不能變身'); AI.busy = false;
ev('aimMorph()'); ok(ev('aiWho()') === 'gpt' && AI.msgs.length === 0 && AI.log.length === 0 && AI.usd === 0 && AI.tok === 0 && AI.last === null, '變身：對話從頭開始');
ok(ev('aiCfg()').model === SOL && ev('aiCfg()').withCur === false, '模型換成 GPT-6.2 Sol，其他設定不變', ev('aiCfg()')); ok(ev('aiKeyGet()') === '', 'GPT 娘拿不到 Claude 的金鑰');
const raw = () => JSON.parse(localStorage.getItem('work_item_editor_ai_cfg')); ok(raw().who === 'gpt' && raw().model === 'claude-sonnet-5-6', '記得是 GPT 娘，Claude 選的模型沒被蓋掉', raw());
const gs = ev('aiSystem()')[0].text; ok(gs.includes('你在介面上的名字是「GPT 娘」') && gs.includes('【GPT 娘如何接案】') && !gs.includes('Claude 娘') && gs.length < cs.length && gs === ev('aiSystem()')[0].text, 'GPT 娘的說明書只換名字、每次相同');
ok(/OpenAI/.test(ev('aiSendNote(true)')) && !/Anthropic/.test(ev('aiSendNote(true)')), '說明寫傳給 OpenAI');
await send('沒有金鑰'); ok(reqs.length === 0 && AI.log.length === 0, '沒有 GPT 的金鑰：不送出'); rs.length = 0;
ev('aiKeySet')(KEY, true); ok(localStorage.getItem('work_item_editor_ai_key_gpt') === KEY && localStorage.getItem('work_item_editor_ai_key') === 'sk-ant-OLD', '兩把金鑰分開存');
ok(/sk-proj…1234/.test(ev('aiKeyHtml()')) && /sk-proj-…/.test(ev('aiKeyHtml(true)')) && /先在 ChatGPT 的「設定 → 帳單」領取/.test(ev('aiKeyHtml(true)')) && !/anthropic|claude/i.test(ev('aiKeyHtml(true)')), '金鑰欄換成 OpenAI 的說明');
const W = ev('AI_WHO'); ok(W.gpt.other.test('sk-ant-api03-x') && !W.gpt.other.test(KEY) && W.claude.other.test(KEY) && !W.claude.other.test('sk-ant-x') && W.gpt.looks.test(KEY), '貼錯邊的金鑰認得出來');

/* 請求 */
await send('一', [], good('先選料，再按「放入組裝」。', 1)); let q = last();
ok(reqs.length === 1 && q.u === 'https://api.openai.com/v1/responses' && q.m === 'POST' && q.h.authorization === 'Bearer ' + KEY && q.cred === 'omit' && !JSON.stringify(q).includes('sk-ant'), '只送到 OpenAI、用 OpenAI 的金鑰', q.h);
ok(Object.keys(q.b).sort().join() === 'input,max_output_tokens,model,reasoning,store,stream' && q.b.model === SOL && q.b.store === false && q.b.stream === true && q.b.reasoning.effort === 'medium' && q.b.max_output_tokens === 64000, '請求內容', Object.keys(q.b));
ok(q.b.input.length === 2 && q.b.input[0].role === 'developer' && q.b.input[0].content[0].text === gs && q.b.input[0].content[0].prompt_cache_breakpoint.mode === 'explicit' && /【我的要求】\n一$/.test(q.b.input[1].content) && !JSON.stringify(q.b).includes('和 Claude 說的'), '說明書在最前面、可快取；不帶 Claude 的對話');
ok(lg() === '先選料，再按「放入組裝」。', '中文切在半個字也不亂碼', lg());
const usd = (1000 * 2 + 2000 * 10 + 10000 * 0.1 + 4000 * 2.5) / 1e6; ok(Math.abs(AI.usd - usd) < 1e-12 && AI.tok === 17000 && AI.turn.model === SOL, '費用：快取讀寫不重複算', [AI.usd, usd, AI.tok]);
await send('二', [], good('好', 2, { eol: '\r\n', size: 64 })); q = last(); ok(JSON.stringify(q.b.input.slice(2, 4)) === JSON.stringify(out('先選料，再按「放入組裝」。', 1)) && q.b.input.length === 5 && q.b.input[0].content[0].text === gs, '之前的回覆（含思考內容）原樣送回', q.b.input.slice(2)); ok(lg() === '好', 'CRLF 的串流也讀得到');
await send('三', [], good('尾巴', 3, { tail: false })); ok(lg() === '尾巴', '最後少一個空行也收得完');

/* 附圖 */
const n0 = reqs.length; await send('看圖', [url], good('{"格式":"壞資料"}', 4), good('是一面牆', 5)); const [c1, c2] = reqs.slice(n0), pt = c1.b.input.at(-1).content;
ok(pt[0].type === 'input_image' && pt[0].image_url === url && pt[0].detail === 'high' && pt[1].type === 'input_text' && pt[1].text.includes('看圖'), '附圖格式', pt); ok(!JSON.stringify(c2.b).includes('QUJD') && /發現以下錯誤/.test(c2.b.input.at(-1).content) && lg() === '是一面牆', '自動修正照常、圖不重送'); ok(!JSON.stringify([AI.msgs, AI.log]).includes('QUJD'), '對話紀錄不留圖');

/* 拒答、截斷、失敗 */
const len = () => AI.msgs.length; let k = len();
await send('x', [], sse([{ type: 'response.refusal.delta', delta: 'no' }, { type: 'response.completed', response: { status: 'completed', output: [{ type: 'message', role: 'assistant', content: [{ type: 'refusal', refusal: 'no' }] }], usage } }])); ok(/拒絕處理/.test(lg()) && len() === k, '拒答：不留在對話裡', lg());
await send('x', [], sse([...deltas('寫一半'), { type: 'response.incomplete', response: { status: 'incomplete', incomplete_details: { reason: 'content_filter' }, output: out('寫一半'), usage } }])); ok(/拒絕處理/.test(lg()) && len() === k, '被內容規則擋下：算拒答');
await send('x', [], sse([...deltas('寫一半'), { type: 'response.incomplete', response: { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: out('寫一半'), usage } }])); ok(/太長被截斷/.test(lg()), '太長：說怎麼辦', lg());
await send('接著', [], good('好')); ok(last().b.input.at(-2).content === '寫一半' && !JSON.stringify(last().b.input.slice(-3)).includes('"reasoning"'), '沒寫完的只送回文字', last().b.input.at(-2)); k = len();
await send('x', [], sse([{ type: 'response.failed', response: { status: 'failed', error: { code: 'server_error', message: 'oops' }, output: [], usage: null } }])); ok(/忙線/.test(lg()) && len() === k, '中途失敗', lg());
await send('x', [], sse([{ type: 'error', code: 'rate_limit_exceeded', message: 'slow' }])); ok(/太頻繁/.test(lg()), '串流中的錯誤', lg());
await send('x', [], sse(deltas('斷線'))); ok(/連線中斷/.test(lg()) && len() === k, '沒收完就斷線：不當成完成', lg());
await send('x', [url], bad(401, { message: 'Incorrect API key provided: sk-proj-****1234', code: 'invalid_api_key', type: 'invalid_request_error' })); ok(/401.*換金鑰/.test(lg()), '401', lg());
let c = reqs.length; await send('x', [], bad(429, { message: 'x', code: 'credit_balance_exhausted', type: 'insufficient_quota' })); ok(/要先領/.test(lg()) && /Credit grants/.test(lg()) && reqs.length === c + 1, '額度用完：說怎麼領，不重試', lg());
await send('x', [], bad(429, { message: 'x', code: 'project_spend_limit_exceeded', type: 'insufficient_quota' })); ok(/用量上限|要先領/.test(lg()), '用量上限', lg());
c = reqs.length; await send('x', [url], new TypeError('Failed to fetch')); ok(/連不到 OpenAI/.test(lg()) && reqs.length === c + 1, '附圖時不自動重送', lg());
await send('x', [url], bad(404, { message: 'The model does not exist', code: 'model_not_found' })); ok(/404/.test(lg()), '404', lg()); await send('x', [url], bad(403, { message: 'x', code: 'unsupported_country_region_territory' })); ok(/國家或地區/.test(lg()), '地區', lg());
await send('x', [], bad(400, { message: 'bad sk-proj-abc_DEF.1', code: null, type: 'invalid_request_error' })); ok(/400/.test(lg()) && !/abc_DEF/.test(lg()), '錯誤訊息不露金鑰', lg());
c = reqs.length; await send('重試', [], bad(503, { code: 'server_is_overloaded' }), good('回來了')); ok(reqs.length === c + 2 && lg() === '回來了', '忙線自動再試', lg());
/* 停止 */
rs.push(sse(deltas('慢慢來'), { hang: true })); const run = ev('aiSend')('停', '', false, []); await new Promise(r => setTimeout(r, 60)); ok(AI.busy, '回覆中'); ev('aiStop()'); await run; ok(!AI.busy && lg() === '已停止。', '按停止', lg());
rs.push(bad(503, {})); const run2 = ev('aiSend')('停', '', false, []); await new Promise(r => setTimeout(r, 60)); c = reqs.length; ev('aiStop()'); await run2; ok(lg() === '已停止。' && reqs.length === c, '等待重試時也停得掉', lg()); rs.length = 0;

/* 變回去 */
const gl = AI.log.length; ev('aimMorph()'); ok(ev('aiWho()') === 'claude' && AI.msgs.length === 2 && AI.log[0].text === '和 Claude 說的' && AI.usd === 1 && AI.last?.draft === 1 && ev('aiCfg()').model === 'claude-sonnet-5-6' && ev('aiKeyGet()') === 'sk-ant-OLD', '變回來：對話、草稿、費用、模型、金鑰都在');
ok('messages' in ev('aiParams')(S5, [{ role: 'user', content: 'x' }]) && !('input' in ev('aiParams')(S5, [])), 'Claude 的請求格式照舊');
ev('aimMorph()'); ok(AI.log.length === gl && ev('aiKeyGet()') === KEY, 'GPT 的對話也還在');
/* 每個分頁各自記：別的分頁改了設定，這裡不會跟著換人 */
localStorage.setItem('work_item_editor_ai_cfg', JSON.stringify({ who: 'claude' })); ok(ev('aiWho()') === 'gpt' && ev('aiCfg()').model === SOL, '別的分頁變身，這個分頁不跟著變');
ev('aiCfgSave')({ model: 'claude-sonnet-5-5' }); ok(ev('aiCfg()').model === SOL, '不會拿 Claude 的模型去問 OpenAI');
/* 圖 */
const fr = ev('AIM_GPT.frames'), fu = ev('AIM_GPT.full'), names = Object.keys(ev('AIM_CHAR.frames')).sort().join(); ok(Object.keys(fr).sort().join() === names && Object.keys(fu).sort().join() === names && new Set(Object.values(fr)).size === 6 && [fr, fu].every(o => Object.values(o).every(v => Buffer.from(v, 'base64').subarray(8, 12).toString() === 'WEBP')) && fr.done !== fr.error && fr.think !== fr.done, '10 個狀態都有圖（6 張，缺的借用）', Object.keys(fr));
ok(JSON.stringify(ev('AI_PRICE')[SOL]) === '[2,10,0.1,2.5]', '單價（2026-12-26 官方頁）');
console.log('t121H pass', P, 'fail', F); process.exit(0);
