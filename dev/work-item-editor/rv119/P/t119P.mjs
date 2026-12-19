// 119P 測試：用一句話叫 AI 做工項（假的 Claude 回覆，不花額度）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/P/t119P.mjs
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/L/hL.mjs');
const { M, A, newItem, save } = H, ev = (s) => M.ev(s);
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const sc = async (name, f) => { try { await f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };

/* 範例劇本（說明書裡那份）＝一定能套用；改壞一支料的斷面＝一定有錯 */
const spec = ev('SCRIPT_SPEC'), exTxt = spec.slice(spec.indexOf('範例：') + 3).trim();
const GOOD = JSON.parse(exTxt), BAD = JSON.parse(exTxt); BAD['步驟'][0]['放'][0].z = [0, 40];
const reply = (text, extra = {}) => ({ content: [{ type: 'thinking', thinking: '', signature: 'sig-' + Math.random().toString(36).slice(2) }, { type: 'text', text }], stop_reason: 'end_turn', usage: { input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 }, ...extra });
const jsonReply = (o, pre = '好的，已經做好。') => reply(`${pre}\n\`\`\`json\n${JSON.stringify(o, null, 1)}\n\`\`\`\n`);
/* 假 client：照順序吐出 replies；記下每次請求（深拷貝，才看得出後來有沒有被改） */
function fake(replies) {
  const calls = [], live = [];
  const client = { beta: { messages: { stream(params) {
    calls.push(JSON.parse(JSON.stringify(params))); live.push(params);
    const r = replies.shift(); let tf = null, aborted = false;
    return { on(e, f) { if (e === 'text') tf = f; return this; }, abort() { aborted = true; },
      async finalMessage() { if (r instanceof Error) throw r; if (typeof r === 'function') return r(); const t = r.content.filter(b => b.type === 'text').map(b => b.text).join(''); for (let i = 0; i < t.length; i += 40) tf && tf(t.slice(i, i + 40)); if (aborted) throw new Error('aborted'); return r; } };
  } } } };
  return { client, calls, live };
}
const run = (client, ask = '做一面隔間牆', x = {}) => { const st = []; return ev('aiRun')({ client, model: 'claude-opus-5-5', item: M.getCurrentItem(), withCur: true, ask, onText() {}, onStatus: (m) => st.push(m), ...x }).then(r => ({ ...r, st })); };
const reset = () => ev('AI.msgs = []; AI.usd = 0; AI.tok = 0; AI.stream = null; AI.open = false');

newItem({ name: '測試工項' }); save();

await sc('0) 暫不開放：正式站沒有入口', async () => {
  ok(/const AI_LIVE = false;/.test(html), 'AI_LIVE = false');
  ok(ev('aiEnabled()') === false, '測試環境（不是 localhost?ai）不開放');
  ok(/if \(!aiEnabled\(\)\) return; const pb = document\.getElementById\('btn-ai-paste'\)/.test(html), '入口只在 aiEnabled() 時才插入');
  ok(/function closeModal\(\) \{ if \(typeof aiOnClose === 'function'\) aiOnClose\(\);/.test(html), '關對話框會先停掉 AI');
  ok(html.includes("'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.22.0/+esm'"), 'SDK 鎖定版本');
  ok(/dangerouslyAllowBrowser: true/.test(html), '瀏覽器直連要明確開啟');
});

await sc('1) 請求內容', async () => {
  const p = ev("aiParams('claude-opus-5-5', [{ role: 'user', content: 'x' }])");
  ok(p.model === 'claude-opus-5-5' && p.max_tokens === 64000, '模型與 max_tokens', p);
  ok(p.thinking?.type === 'adaptive' && !('budget_tokens' in p.thinking), 'adaptive thinking，沒有 budget_tokens');
  ok(p.output_config?.effort === 'high', 'effort high');
  ok(p.fallbacks === 'default' && p.betas.includes('server-side-fallback-2026-07-01'), '拒答備援');
  ok(!('temperature' in p) && !('top_p' in p) && !('top_k' in p), '沒有取樣參數');
  ok(p.system[0].text.startsWith(spec) && p.system[0].cache_control?.type === 'ephemeral', 'system＝說明書（可快取）');
  ok(/繁體中文/.test(p.system[0].text) && /不要輸出 JSON/.test(p.system[0].text), '回覆方式規則');
  const u = ev("aiUserText(getCurrentItem(), '做一面牆', true, true)"), u2 = ev("aiUserText(getCurrentItem(), '做一面牆', false, true)"), u3 = ev("aiUserText(getCurrentItem(), '改間距', false, false)"), u4 = ev("aiUserText(getCurrentItem(), '請修正', true, false, true)");
  ok(/以你上一份劇本為基礎修改/.test(u3) && !/新的工項/.test(u3), '之後的回合不附工項時：沿用上一份', u3.slice(0, 60));
  ok(u4 === '【我的要求】\n請修正', '修正問題：只送要求本身', u4);
  ok(/【目前工項】\n```json\n\{/.test(u) && /【檢查報告】/.test(u) && /【我的要求】\n做一面牆$/.test(u), '帶目前工項＋檢查報告＋要求');
  ok(!/```json/.test(u2) && /這次不提供/.test(u2), '不參考目前工項時不帶劇本');
});

await sc('2) 一次就成功', async () => {
  reset(); const f = fake([jsonReply(GOOD)]); const r = await run(f.client);
  ok(r.kind === 'ok' && r.res.ok && r.res.item.assemblySteps.length === 3, '成功並解析出 3 步', r.kind);
  const ms = ev('AI.msgs'); ok(ms.length === 2 && ms[0].role === 'user' && ms[1].role === 'assistant', '對話＝使用者＋AI');
  ok(ms[1].content[0].type === 'thinking' && /^sig-/.test(ms[1].content[0].signature), 'AI 回覆整份保留（含 thinking 區塊）');
  ok(f.calls.length === 1 && f.calls[0].stream === undefined, '只呼叫一次（用 SDK 的 stream()）');
  ok(Math.abs(ev('AI.usd') - (1000 * 4 + 500 * 20 + 3000 * 0.2) / 1e6) < 1e-12, '費用估算', ev('AI.usd'));
  ok(ev('AI.tok') === 4500, 'token 累計', ev('AI.tok'));
});

await sc('3) 格式錯誤 → 自動修正', async () => {
  reset(); const f = fake([jsonReply(BAD), jsonReply(GOOD)]); const r = await run(f.client);
  ok(r.kind === 'ok', '第二次成功', r.kind); ok(f.calls.length === 2, '呼叫兩次', f.calls.length);
  const last = f.calls[1].messages; ok(last.length === 3 && last[2].role === 'user' && /套用時發現以下錯誤/.test(last[2].content) && /40/.test(last[2].content), '第二次請求帶錯誤清單', last.map(m => m.role));
  ok(f.calls[1].messages[0].content === f.calls[0].messages[0].content && JSON.stringify(f.calls[1].messages[1]) === JSON.stringify(ev('AI.msgs')[1]) && f.calls[1].messages[1].content[0].type === 'thinking', '前面的訊息不變（含 thinking）');
  ok(r.st.length === 1 && /自動請 AI 修正（第 1 次）/.test(r.st[0]), '狀態訊息', r.st);
  ok(ev('AI.msgs').length === 4, '對話 4 則');
});

await sc('4) 一直錯 → 修 3 次後放棄', async () => {
  reset(); const f = fake([jsonReply(BAD), jsonReply(BAD), jsonReply(BAD), jsonReply(BAD), jsonReply(GOOD)]); const r = await run(f.client);
  ok(r.kind === 'bad' && r.res.errors.length > 0, '回報 bad', r.kind); ok(f.calls.length === 4, '最多 1＋3 次', f.calls.length);
  const ms = ev('AI.msgs'); ok(ms.length === 8 && ms[ms.length - 1].role === 'assistant', '對話交替、最後是 AI', ms.map(m => m.role));
});

await sc('5) 沒有 JSON（AI 在問問題）', async () => {
  reset(); const f = fake([reply('請問牆的高度是多少？')]); const r = await run(f.client);
  ok(r.kind === 'talk' && /高度/.test(r.text), 'talk', r.kind); ok(ev('AI.msgs').length === 2, '問題也留在對話裡');
});

await sc('6) 拒答／錯誤／截斷：對話維持交替', async () => {
  reset(); let f = fake([jsonReply(GOOD)]); await run(f.client);
  const before = JSON.stringify(ev('AI.msgs'));
  f = fake([reply('', { stop_reason: 'refusal' })]); let r = await run(f.client); ok(r.kind === 'refusal', 'refusal', r.kind);
  ok(JSON.stringify(ev('AI.msgs')) === before, '拒答那一輪整個拿掉，前面不動');
  const e = new Error('boom'); f = fake([e]); r = await run(f.client); ok(r.kind === 'error' && r.err === e, 'error', r.kind);
  ok(JSON.stringify(ev('AI.msgs')) === before, '出錯時拿掉沒回覆的使用者訊息');
  f = fake([jsonReply(BAD), e]); r = await run(f.client); ok(r.kind === 'error', '修正途中出錯', r.kind);
  const ms = ev('AI.msgs'); ok(ms.length === 4 && ms[3].role === 'assistant' && JSON.stringify(ms.slice(0, 2)) === before, '修正訊息沒送成就拿掉', ms.map(m => m.role));
  f = fake([reply('```json\n{"格式":"工項劇本 v1",', { stop_reason: 'max_tokens' })]); r = await run(f.client); ok(r.kind === 'cut', 'max_tokens → cut', r.kind);
  ok(ev('AI.msgs').every((m, i) => m.role === (i % 2 ? 'assistant' : 'user')), '全程交替');
});

await sc('7) 對話只往後加（續問時前面的訊息一字不改）', async () => {
  reset(); const f = fake([jsonReply(GOOD), jsonReply(GOOD, '已把立柱改成 5 支。')]); await run(f.client); await run(f.client, '立柱改成 5 支');
  ok(f.calls.length === 2 && JSON.stringify(f.calls[1].messages.slice(0, 2)) === JSON.stringify(f.calls[0].messages.concat(ev('AI.msgs')[1]).slice(0, 2)), '第二次請求的前兩則＝第一次的請求＋回覆');
  ok(f.calls[1].messages[1].content[0].signature === ev('AI.msgs')[1].content[0].signature, 'thinking 區塊原封不動送回');
  ok(JSON.stringify(f.calls[0].system) === JSON.stringify(f.calls[1].system), 'system 每次相同（快取不會失效）');
});

await sc('8) 顯示文字：劇本 JSON 收成一行', async () => {
  const s1 = ev('aiShow')('好的。\n```json\n{"a":1}\n```\n完成'); ok(/^好的。\n〔劇本 JSON，\d+ 字〕\n完成$/.test(s1), '完整的程式碼區塊', s1);
  const s2 = ev('aiShow')('好的。\n```json\n{"格式":"工'); ok(/^好的。\n〔正在寫劇本 JSON…\d+ 字〕$/.test(s2), '寫到一半', s2);
  const s3 = ev('aiShow')('好的 {"格式":"x"}'); ok(/^好的 〔劇本 JSON，\d+ 字〕$/.test(s3), '沒有包程式碼區塊', s3);
  ok(ev('aiShow')('請問高度？') === '請問高度？', '純文字不動');
});

await sc('9) 錯誤訊息（用 SDK 的錯誤類別判斷）', async () => {
  class APIError extends Error { constructor(st, m) { super(m); this.status = st; } }
  class AuthenticationError extends APIError {} class RateLimitError extends APIError {} class BadRequestError extends APIError {} class APIConnectionError extends APIError {} class APIUserAbortError extends APIError {} class PermissionDeniedError extends APIError {}
  globalThis.__SDKF = { APIError, AuthenticationError, RateLimitError, BadRequestError, APIConnectionError, APIUserAbortError, PermissionDeniedError };
  ev('AI.SDK = globalThis.__SDKF');
  const t = (e) => ev('aiErrText')(e);
  ok(/金鑰不對/.test(t(new AuthenticationError(401, 'x'))), '401'); ok(/429/.test(t(new RateLimitError(429, 'x'))), '429');
  ok(/credit balance/.test(t(new BadRequestError(400, 'Your credit balance is too low'))), '400 額度');
  ok(/連不到/.test(t(new APIConnectionError(undefined, 'x'))), '連線'); ok(t(new APIUserAbortError(undefined, 'x')) === '已停止。', '停止');
  ok(/（529）/.test(t(new APIError(529, 'Overloaded'))), '其他 API 錯誤'); ok(/cdn\.jsdelivr\.net/.test(t(Object.assign(new Error('SDK_LOAD')))), 'SDK 下載失敗');
  ok(/發生錯誤/.test(t(new Error('zz'))), '一般錯誤');
  ev('AI.SDK = null');
});

await sc('10) 金鑰保存', async () => {
  const ls = globalThis.localStorage; ok(!!ls && typeof ls.setItem === 'function', '前提：有 localStorage');
  ev("aiKeySet('sk-ant-test-123456', true)"); ok(ls.getItem('work_item_editor_ai_key') === 'sk-ant-test-123456' && ev('aiKeyRemembered()'), '勾記住 → 存在本機');
  ev("AI.keyMem = ''"); ok(ev('aiKeyGet()') === 'sk-ant-test-123456', '重開後讀得到');
  ev("aiKeySet('sk-ant-only-mem-9999', false)"); ok(!ls.getItem('work_item_editor_ai_key') && ev('aiKeyGet()') === 'sk-ant-only-mem-9999', '不勾 → 只在記憶體，本機的也清掉');
  ok(ev("aiKeyMask('sk-ant-abcdefghijkl9999')") === 'sk-ant-…9999', '遮罩顯示');
  ev("aiKeySet('', false)"); ok(ev('aiKeyGet()') === '', '清除');
  const lib = ls.getItem(ev('STORAGE_KEY')) || ''; ok(!/sk-ant-/.test(lib), '金鑰不會進工項庫');
});

await sc('11) 關掉對話框會停止串流', async () => {
  reset(); let ab = 0; ev('AI.open = true; AI.busy = true; AI.cancel = false'); globalThis.__st = { abort() { ab++; } }; ev('AI.stream = globalThis.__st'); ev('aiOnClose()');
  ok(ab === 1 && ev('AI.open') === false && ev('AI.cancel') === true, 'abort 被呼叫、設取消旗標'); ev('aiOnClose()'); ok(ab === 1, '沒開著就不動'); ev('AI.stream = null; AI.busy = false; AI.cancel = false');
});

await sc('12) 檢查問題清單', async () => {
  const it = ev('scriptToItem')(GOOD).item; const n = ev('computeCuttingPlan')(it).issues.length + ev('computeStructureIssues')(it).length;
  ok(ev('aiIssues')(it).length === n, '問題數＝檢查報告的問題數', [ev('aiIssues')(it).length, n]);
});

ok(!H.errs.length, '沒有未處理的例外', H.errs);
await sc('13) 審查修正：拒答中途換模型後送回對話', async () => {
  const c = ev('aiEcho')([{ type: 'thinking', signature: 'a' }, { type: 'text', text: '前半' }, { type: 'fallback', from: { model: 'claude-opus-5-5' }, to: { model: 'claude-opus-5' } }, { type: 'thinking', signature: 'b' }, { type: 'text', text: '後半' }]);
  ok(JSON.stringify(c.map(b => b.type + (b.signature || ''))) === JSON.stringify(['text', 'fallback', 'thinkingb', 'text']), '邊界前的 thinking 拿掉、fallback 原位保留', c.map(b => b.type));
  const n = [{ type: 'thinking', signature: 'x' }, { type: 'text', text: 'y' }]; ok(ev('aiEcho')(n) === n, '沒有換模型：原封不動（同一個陣列）');
  reset(); const f = fake([reply('好\n```json\n' + JSON.stringify(GOOD) + '\n```', { content: [{ type: 'thinking', thinking: '', signature: 'a1' }, { type: 'text', text: '前' }, { type: 'fallback', from: { model: 'claude-opus-5-5' }, to: { model: 'claude-opus-5' } }, { type: 'thinking', thinking: '', signature: 'b1' }, { type: 'text', text: '好\n```json\n' + JSON.stringify(GOOD) + '\n```' }] })]);
  const r = await run(f.client); ok(r.kind === 'ok', '換模型後照樣解析', r.kind);
  ok(JSON.stringify(ev('AI.msgs')[1].content.map(b => b.type)) === JSON.stringify(['text', 'fallback', 'thinking', 'text']), '對話裡存的是整理過的內容');
});
await sc('14) 審查修正：費用照 usage.iterations 逐段算', async () => {
  const c = ev('aiCost')('claude-opus-5-5', { input_tokens: 100, output_tokens: 100, iterations: [{ type: 'message', model: 'claude-opus-5-5', input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }, { type: 'fallback_message', model: 'claude-opus-5', input_tokens: 1000, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }] });
  ok(Math.abs(c.usd - ((1000 * 4 + 200 * 20) + (1000 * 5 + 500 * 25)) / 1e6) < 1e-12 && c.tok === 2700, '兩段各照各的價目', c);
  const d = ev('aiCost')('claude-sonnet-5-5', { input_tokens: 1000, output_tokens: 100 }); ok(Math.abs(d.usd - (1000 * 2 + 100 * 10) / 1e6) < 1e-12, '沒有 iterations：用頂層用量', d);
});
await sc('15) 審查修正：402 與月用量上限', async () => {
  class APIError extends Error { constructor(st, m) { super(m); this.status = st; } }
  class PaymentRequiredError extends APIError {} class RateLimitError extends APIError {}
  ev('AI.SDK = ' + '({ APIError: globalThis.__E1, PaymentRequiredError: globalThis.__E2, RateLimitError: globalThis.__E3 })'.replace('globalThis.__E1', 'globalThis.__E1')); globalThis.__E1 = APIError; globalThis.__E2 = PaymentRequiredError; globalThis.__E3 = RateLimitError;
  ev('AI.SDK = { APIError: globalThis.__E1, PaymentRequiredError: globalThis.__E2, RateLimitError: globalThis.__E3 }');
  ok(/402/.test(ev('aiErrText')(new PaymentRequiredError(402, 'x'))), '402 額度不足');
  const sp = Object.assign(new RateLimitError(429, 'x'), { errorCode: 'enforced_spend_limit_reached' }); ok(/這個月的用量上限/.test(ev('aiErrText')(sp)), '429 月上限');
  ok(/太頻繁/.test(ev('aiErrText')(new RateLimitError(429, 'x'))), '一般 429');
  ok(ev('aiErrText')(new Error('CANCEL')) === '已停止。', '取消'); ev('AI.SDK = null');
});
await sc('16) 審查修正：送出前已取消（SDK 還在下載時按停止／關視窗）就不呼叫 API', async () => {
  reset(); const f = fake([jsonReply(GOOD)]); ev('AI.cancel = true'); const r = await run(f.client); ev('AI.cancel = false');
  ok(r.kind === 'error' && r.err.message === 'CANCEL' && f.calls.length === 0, '沒有送出請求', [r.kind, f.calls.length]); ok(ev('AI.msgs').length === 0, '對話沒有殘留');
  ev('AI.busy = true; AI.cancel = false'); globalThis.__ab = 0; globalThis.__st2 = { abort() { globalThis.__ab++; } }; ev('AI.stream = globalThis.__st2; aiStop()');
  ok(ev('AI.cancel') === true && globalThis.__ab === 1, '停止：設旗標＋中止串流'); ev('AI.busy = false; AI.cancel = false; AI.stream = null');
});
await sc('17) 審查修正：金鑰欄不是密碼欄、說明跟著勾選、頻道只在開放時建立', async () => {
  ok(/id="m-ai-key" type="text"/.test(html) && /-webkit-text-security:disc/.test(html) && /data-1p-ignore/.test(html) && !/id="m-ai-key" type="password"/.test(html), '金鑰欄不用 password');
  ok(/目前工項的劇本與檢查報告/.test(ev('aiSendNote(true)')) && /不附目前工項/.test(ev('aiSendNote(false)')), '說明跟著勾選');
  ok(ev('AI.bc') === null, '沒開放時不建立 BroadcastChannel');
  ok(/if \(!AI\.open\) return; const box = document\.getElementById\('m-ai-result'\)/.test(html), '對話框關著就不畫預覽');
});
console.log(`t119P pass ${P} fail ${F}`);
process.exit(0);
