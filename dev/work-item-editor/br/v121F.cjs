// 121F 瀏覽器測試：?ai 的模型選單（假回覆，不連 API）。用法同 br/runbr.sh
const { boot } = require('./lib.cjs'); let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d).slice(0, 260)); } };
const FAKE = `(() => { AI.keyMem = 'offline'; window.__C = []; AI.makeClient = () => ({ beta: { messages: { stream(p) { window.__C.push(p.model); return { on() { return this; }, abort() {}, async finalMessage() { return { content: [{ type: 'text', text: '好的' }], stop_reason: 'end_turn', usage: { input_tokens: 9000, output_tokens: 1000 } }; } }; } } } }); })()`;
async function go(N, vp, touch) {
  const { b, page, ev } = await boot({ vp, touch, q: '?ai' }), w = (n) => page.waitForTimeout(n), txt = (s) => page.evaluate(s => document.querySelector(s)?.textContent, s); page.setDefaultTimeout(4000);
  const seen = (s) => page.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 60 && r.left >= 0 && r.right <= innerWidth && (t === e || e.contains(t)); }, s);
  try {
    await w(400); await ev(FAKE); await ev('aimOpen(true)'); await w(300); if (await page.evaluate(() => document.getElementById('aim-set').hidden)) await page.click('#aim-gear'); await w(200);
    ok(await page.inputValue('#m-ai-model') === 'claude-sonnet-5-5' && await txt('#aim-model') === 'Claude Sonnet 5.5', `${N} 打開時是 5.5`);
    await page.locator('#m-ai-model').scrollIntoViewIfNeeded(); ok(await seen('#m-ai-model'), `${N} 選單看得到、沒超出畫面`);
    ok((await page.evaluate(() => [...document.querySelectorAll('#m-ai-model option')].map(o => o.textContent))).join('|') === 'Sonnet 5.5（平常用）|Sonnet 5.6（試用）', `${N} 兩個選項`);
    ok(await page.evaluate(() => { const e = document.getElementById('m-ai-model'), c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e); c.font = s.font; return c.measureText('Sonnet 5.5（平常用）').width <= e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + 1; }), `${N} 選單不切字`);
    const say = async (t) => { await page.fill('#m-ai-ask', t); await page.evaluate(() => document.getElementById('m-ai-send').click()); await w(900); };
    await say('一'); ok(/上一則：Claude Sonnet 5\.5，\d+ 秒，約 10k token、US\$0\.028。這次對話共用了約 10k token/.test(await txt('#m-ai-foot')), `${N} 顯示上一則的模型、秒數、費用`, await txt('#m-ai-foot'));
    if (await page.evaluate(() => document.getElementById('aim-set').hidden)) await page.click('#aim-gear'); await page.selectOption('#m-ai-model', 'claude-sonnet-5-6'); await w(150);
    ok(await txt('#aim-model') === 'Claude Sonnet 5.6' && (await page.evaluate(() => window.__T.splice(0))).some(t => /改用 Claude Sonnet 5\.6。要比較兩個模型，請先按「新對話」/.test(t)), `${N} 換 5.6：下方跟著改、提醒開新對話`);
    await say('二'); ok(/上一則：Claude Sonnet 5\.6，.*US\$0\.028。這次對話共用了約 20k/.test(await txt('#m-ai-foot')), `${N} 換了之後的費用`, await txt('#m-ai-foot')); ok(await page.evaluate(() => window.__C.join()) === 'claude-sonnet-5-5,claude-sonnet-5-6', `${N} 真的換了模型`);
    await page.evaluate(() => document.getElementById('m-ai-new').click()); await w(150); ok(await txt('#m-ai-foot') === '', `${N} 新對話：費用歸零`); if (process.env.SHOT) { await page.evaluate(() => { document.getElementById('aim-set').hidden = false; }); await page.screenshot({ path: `${process.env.SHOT}-${N}.png` }); }
    await page.reload(); await page.waitForFunction(() => window.__booted); await w(500); await ev('aimOpen(true)'); await w(200); ok(await page.inputValue('#m-ai-model') === 'claude-sonnet-5-6' && await txt('#aim-model') === 'Claude Sonnet 5.6', `${N} 重開還記得`);
  } catch (e) { ok(false, N + '：中斷', e.message); } await b.close();
}
(async () => { await go('電腦', { width: 1440, height: 900 }); await go('手機直', { width: 390, height: 844 }, true); await go('手機橫', { width: 844, height: 390 }, true);
  const { b, page } = await boot({}); ok(await page.evaluate(() => !document.getElementById('aim-root') && !document.getElementById('btn-ai-run')), '沒有 ?ai：看不到入口'); await b.close();
  console.log(`v121F pass ${P} fail ${F}`); })();
