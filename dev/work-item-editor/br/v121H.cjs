// 121H 瀏覽器測試：變身（Claude 娘 ⇄ GPT 娘）。api.openai.com 攔下來回假的 SSE，不連外。用法同 br/runbr.sh
const { boot } = require('./lib.cjs'); let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d).slice(0, 300)); } };
const usage = { input_tokens: 9000, input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 }, output_tokens: 1000 }, T = '先選料，再按「放入組裝」。';
const body = [{ type: 'response.output_text.delta', delta: T }, { type: 'response.completed', response: { status: 'completed', output: [{ id: 'rs', type: 'reasoning', encrypted_content: 'e', summary: [] }, { id: 'm', type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text: T, annotations: [] }] }], usage } }].map(e => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
async function go(N, vp, touch, brief) {
  const { b, page, ev } = await boot({ vp, touch, q: '?ai' }), w = (n) => page.waitForTimeout(n), txt = (s) => page.evaluate(s => document.querySelector(s)?.innerText, s), reqs = []; page.setDefaultTimeout(4000); let status = 200;
  await page.route('https://api.openai.com/**', r => { reqs.push({ u: r.request().url(), h: r.request().headers(), b: r.request().postDataJSON() }); return status === 200 ? r.fulfill({ status: 200, contentType: 'text/event-stream', headers: { 'access-control-allow-origin': '*' }, body }) : r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { code: 'credit_balance_exhausted', type: 'insufficient_quota', message: 'x' } }) }); });
  /* 標題列：每顆按鈕都點得到、名字沒被蓋住 */
  const head = () => page.evaluate(() => { const p = document.getElementById('aim-panel').getBoundingClientRect(), bs = [...document.querySelectorAll('.aim-hd .btn')], nm = document.querySelector('.aim-nm b'), g = document.createRange(); g.selectNodeContents(nm); const nr = g.getBoundingClientRect(), f = bs[0].getBoundingClientRect(); return { inside: bs.every(e => { const r = e.getBoundingClientRect(); return r.left >= p.left && r.right <= p.right && r.width >= 28 && (() => { const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t === e || e.contains(t); })(); }), gap: Math.round(f.left - nr.right), one: new Set(bs.map(e => Math.round(e.getBoundingClientRect().height))).size === 1 }; });
  const gear = async (on) => { if (await page.evaluate(() => document.getElementById('aim-set').hidden) === on) await page.click('#aim-gear'); await w(120); };
  const say = async (t) => { await page.fill('#m-ai-ask', t); await page.evaluate(() => document.getElementById('m-ai-send').click()); await w(700); };
  const shot = async (n) => { if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}-${N}-${n}.png` }); };
  try {
    await w(400); await ev('aimOpen(true)'); await w(300); let h = await head(); ok(h.inside && h.gap >= 0 && h.one, `${N} Claude 娘標題列放得下`, h); await gear(false);
    ok(await txt('.aim-nm b') === 'Claude 娘' && await page.getAttribute('#aim-morph', 'aria-label') === '變身成 GPT 娘', `${N} 一開始是 Claude 娘`); await shot('1');
    await page.click('#aim-morph'); await w(750); h = await head(); ok(h.inside && h.gap >= 0 && h.one, `${N} GPT 娘標題列放得下`, h);
    ok(await txt('.aim-nm b') === 'GPT 娘' && await txt('#aim-model') === 'GPT-6.2 Sol' && /我是 GPT 娘/.test(await txt('#m-ai-log')) && (await page.evaluate(() => document.getElementById('btn-ai-run').textContent)) === '問 GPT 娘（AI）…', `${N} 名字、模型、招呼、選單一起換`);
    ok(await page.evaluate(() => { const v = [...document.querySelectorAll('.aim-pic')].map(p => [p.querySelectorAll('img').length, p.querySelectorAll('img.on').length, [...p.querySelectorAll('img')].every(i => i.src.startsWith('data:image/') && i.complete && i.naturalWidth > 0)]); return v.length === 3 && v.every(x => x[0] === 10 && x[1] === 1 && x[2]); }), `${N} 圖換好、都載得出來`);
    ok(await page.evaluate(() => !document.getElementById('aim-root').classList.contains('morph')), `${N} 變身動畫結束就收掉`);
    ok(await page.evaluate(() => !document.getElementById('aim-set').hidden && /sk-proj/.test(document.getElementById('m-ai-key').placeholder) && /先在 ChatGPT 的「設定 → 帳單」領取/.test(document.getElementById('m-ai-keybox').textContent) && /傳給 OpenAI/.test(document.getElementById('m-ai-send-note').textContent)), `${N} 還沒有金鑰：直接打開金鑰欄`); await shot('2');
    if (brief) { await b.close(); return; }
    await page.evaluate(() => window.__T.splice(0)); await page.fill('#m-ai-key', 'sk-ant-api03-FAKE'); await page.evaluate(() => document.getElementById('m-ai-key-ok').click()); await w(150);
    ok((await page.evaluate(() => window.__T.splice(0))).some(t => /另一家的金鑰，沒有存/.test(t)) && await ev('aiKeyGet()') === '', `${N} 貼成 Claude 的金鑰：不存`);
    await page.fill('#m-ai-key', 'sk-proj-FAKE-9999'); await page.evaluate(() => document.getElementById('m-ai-key-ok').click()); await w(150); ok(await ev('aiKeyGet()') === 'sk-proj-FAKE-9999' && await page.evaluate(() => localStorage.getItem('work_item_editor_ai_key_gpt')) === null, `${N} 沒勾記住：不寫進瀏覽器`);
    ok((await page.evaluate(() => [...document.querySelectorAll('#m-ai-model option')].map(o => o.textContent))).join() === 'GPT-6.2 Sol', `${N} 模型選單只列這一邊的`);
    await say('怎麼放料？'); ok(reqs.length === 1 && reqs[0].h.authorization === 'Bearer sk-proj-FAKE-9999' && reqs[0].b.model === 'gpt-6.2-sol' && (await txt('#m-ai-log')).includes(T), `${N} 送出、收到回覆`, reqs.length);
    ok(/上一則：GPT-6\.2 Sol，.*US\$0\.028。.*實際以 OpenAI Platform 帳單為準/.test(await txt('#m-ai-foot')), `${N} 費用`, await txt('#m-ai-foot')); await shot('3');
    status = 429; await say('再問'); ok(/額度用完了，或還沒領取/.test(await txt('#m-ai-log')) && await page.inputValue('#m-ai-ask') === '再問', `${N} 額度用完：說怎麼領，問題還在輸入欄`); status = 200;
    await page.fill('#m-ai-ask', ''); await page.click('#aim-morph'); await w(700); ok(await txt('.aim-nm b') === 'Claude 娘' && /我是 Claude 娘/.test(await txt('#m-ai-log')) && await txt('#aim-model') === 'Claude Sonnet 5.5' && await txt('#m-ai-foot') === '' && await ev('aiKeyGet()') === '', `${N} 變回來：對話、費用、金鑰沒混`);
    await page.click('#aim-morph'); await w(700); ok((await txt('#m-ai-log')).includes(T) && await ev('aiKeyGet()') === 'sk-proj-FAKE-9999', `${N} 再變回去：對話和金鑰還在`);
    ok(await page.evaluate(() => { const m = document.getElementById('aim-morph'); return m.scrollWidth <= m.clientWidth + 1; }), `${N} 按鈕不切字`);
    await ev('AI.busy = true, aiPaint()'); ok(await page.evaluate(() => document.getElementById('aim-morph').disabled), `${N} 回覆中不能變身`); await ev('AI.busy = false, aiPaint()');
    await page.reload(); await page.waitForFunction(() => window.__booted); await w(500); await ev('aimOpen(true)'); await w(250); ok(await txt('.aim-nm b') === 'GPT 娘' && await page.getAttribute('#aim-morph', 'aria-label') === '變身成 Claude 娘' && await page.evaluate(() => /sk-proj/.test(document.getElementById('m-ai-key').placeholder)), `${N} 重開還是 GPT 娘；沒記住的金鑰要重貼`);
    await ev('aimOpen(false)'); await w(200); await shot('4');
  } catch (e) { ok(false, N + '：中斷', e.message); } await b.close();
}
(async () => { await go('電腦', { width: 1440, height: 900 }); await go('手機直', { width: 390, height: 844 }, true); await go('手機橫', { width: 844, height: 390 }, true); await go('小手機', { width: 360, height: 740 }, true, true); await go('最窄', { width: 320, height: 640 }, true, true);
  const { b, page } = await boot({}); ok(await page.evaluate(() => !document.getElementById('aim-root') && !document.getElementById('btn-ai-run')), '沒有 ?ai：看不到入口'); await b.close();
  console.log(`v121H pass ${P} fail ${F}`); })();
