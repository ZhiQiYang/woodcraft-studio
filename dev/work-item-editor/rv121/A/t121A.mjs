// 121A 測試：懸浮角色 Claude 娘＋AI 對話面板（假的 Claude 回覆，不花額度；畫面操作另外在瀏覽器實測）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv121/A/t121A.mjs
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/L/hL.mjs');
const { M, newItem, save } = H, ev = (s) => M.ev(s);
const src = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8');
const sc = async (name, f) => { try { await f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const spec = ev('SCRIPT_SPEC'), GOOD = JSON.parse(spec.slice(spec.indexOf('範例：') + 3).trim());
const reply = (text, x = {}) => ({ content: [{ type: 'text', text }], stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, ...x });
const fake = (rs) => { const calls = []; return { calls, client: { beta: { messages: { stream(p) { calls.push(JSON.parse(JSON.stringify(p))); const r = rs.shift(); return { on() { return this; }, abort() {}, async finalMessage() { if (r instanceof Error) throw r; return r; } }; } } } } }; };
const run = (client, x = {}) => ev('aiRun')({ client, model: 'claude-sonnet-5-5', item: M.getCurrentItem(), withCur: true, ask: '問題', onText() {}, onStatus() {}, ...x });
const reset = () => ev("AI.msgs = []; AI.sentSig = ''; AI.busy = false; AI.cancel = false; AI.open = false; AI.unread = ''; AI.liveText = ''");
const lastU = (f) => f.calls.at(-1).messages.at(-1).content;

newItem({ name: '測試工項' }); save();

await sc('1) 平常用 Sonnet 5.5（121F 起可手動試 5.6）', async () => {
  ok(ev('AI_MODEL') === 'claude-sonnet-5-5' && Object.keys(ev('AI_MODELS')).filter(k => ev('aiSideOf')(k) === 'claude').join() === 'claude-sonnet-5-5,claude-sonnet-5-6', 'Claude 娘只有 5.5 和試用的 5.6');
  ev("aiCfgSave({ model: 'claude-opus-5-5' })"); ok(ev('aiCfg().model') === 'claude-sonnet-5-5', '以前存的 Opus 設定不再生效', ev('aiCfg()'));
  const p = ev("aiParams(AI_MODEL, [{ role: 'user', content: 'x' }])"); ok(!('fallbacks' in p) && !('betas' in p), '不自動換別的模型'); ok(p.output_config.effort === 'medium', 'effort medium');
  ok(/也不要輸出 JSON/.test(p.system[0].text) && /不要用 Markdown/.test(p.system[0].text), '聊天時用純文字回答');
});

await sc('2) 入口', async () => {
  const old = globalThis.location; ok(ev('aiEnabled()') === false, '沒有 ?ai → 不開放');
  globalThis.location = { ...old, hostname: 'example.test', search: '?ai' }; ok(ev('aiEnabled()') === true, '任何網域加 ?ai → 開放（使用者實測用）');
  globalThis.location = old; ok(/const AI_LIVE = false;/.test(src), 'AI_LIVE 仍是 false');
  ok(/if \(!aiEnabled\(\)\) return;[\s\S]{0,900}setTimeout\(aimInit, 0\)/.test(src), '沒開放時不建立懸浮角色');
});

await sc('3) 工項沒改過就不重送劇本', async () => {
  reset(); const f = fake([reply('一'), reply('二'), reply('三'), new Error('x'), reply('五')]);
  await run(f.client); ok(/```json/.test(lastU(f)), '第一次附整份劇本');
  await run(f.client); ok(!/```json/.test(lastU(f)) && /和上次附給你的內容相同/.test(lastU(f)), '第二次只說沒有改動', lastU(f));
  const it = M.getCurrentItem(), nm = it.name; it.name = '改名了';
  await run(f.client); ok(/```json/.test(lastU(f)) && /改名了/.test(lastU(f)), '改過就重送');
  it.name = '又改'; await run(f.client); await run(f.client); ok(/```json/.test(lastU(f)), '沒送成功的那次不算，下次照樣附上'); it.name = nm;
  reset(); const g = fake([reply('一'), reply('二')]); await run(g.client, { withCur: false }); await run(g.client); ok(/```json/.test(lastU(g)), '上次沒附（沒勾參考）→ 這次要附');
});

await sc('4) 取代前的檢查', async () => {
  const w = ev('aiApplyWarn'), cur = M.getCurrentItem(), sig = ev('aiSig')(cur);
  ok(w({ forId: cur.id, forSig: sig }, 'replace') === '', '同一個工項、沒改過 → 直接取代');
  ok(w({ forId: 'zz', forSig: sig }, 'new') === '', '建立新工項不受限');
  const r = { forId: cur.id, forSig: sig }, nm = cur.name; cur.name = '送出後改的';
  ok(/又改過/.test(w(r, 'replace')), '改過 → 先提醒'); ok(w(r, 'replace') === '', '再按一次 → 取代');
  cur.name = '又再改'; ok(/又改過/.test(w(r, 'replace')), '提醒後又改 → 再提醒一次'); cur.name = nm;
  ok(/已經不在了/.test(w({ forId: 'gone', forSig: sig }, 'replace')), '原本的工項被刪掉');
  const other = { id: 'other-1', name: '別的工項' }; M.appState.library.push(other); ok(/切回「別的工項」/.test(w({ forId: 'other-1', forSig: sig }, 'replace')), '開著別的工項 → 擋下'); M.appState.library.splice(M.appState.library.indexOf(other), 1);
});

await sc('5) 角色狀態優先順序', async () => {
  reset(); ev("AIM.react = ''; AIM.hover = false; AIM.rest = false; AIM.drag = null"); const s = () => ev('aimState()');
  ok(s() === 'idle', '待機'); ev('AIM.rest = true'); ok(s() === 'rest', '休息'); ev('AIM.hover = true'); ok(s() === 'hover', '滑鼠靠近'); ev('AI.open = true'); ok(s() === 'listen', '面板開著');
  ev("AI.unread = 'done'"); ok(s() === 'done', '有新回覆沒看'); ev('AI.busy = true'); ok(s() === 'think', '思考中'); ev("AI.liveText = 'x'"); ok(s() === 'reply', '回覆中');
  ev('AIM.drag = { on: false }'); ok(s() === 'reply', '按下還沒拖：不變'); ev('AIM.drag = { on: true }'); ok(s() === 'drag', '拖曳最優先');
  reset(); ev("AIM.drag = null; AIM.hover = false; AIM.rest = false");
  const fr = Object.keys(ev('AIM_CHAR.frames')).sort().join(); ok(fr === 'blink,done,drag,error,hover,idle,listen,reply,rest,think', '10 張圖都在', fr);
  ok(Object.values(ev('AIM_CHAR.frames')).every(v => Buffer.from(v, 'base64').subarray(8, 12).toString() === 'WEBP'), '都是 WebP');
});

await sc('6) 位置與面板都留在畫面內', async () => {
  const home = ev('aimHome'), fit = ev('aimFit'), box = ev('aimPanelBox');
  for (const [w, h, ph, land] of [[1280, 800, false, false], [1920, 1080, false, false], [700, 500, false, false], [390, 844, true, false], [320, 568, true, false], [844, 390, true, true], [667, 375, true, true]]) {
    const n = ev('aimSize')(ph), inS = (x, y, W, H2) => x >= 0 && y >= 0 && x + W <= w && y + H2 <= h;
    for (const p of [home(w, h, n, ph), { x: -500, y: -500 }, { x: 9999, y: 9999 }, { x: 10, y: h / 2 }]) {
      const q = fit(p, w, h, n); ok(inS(q.x, q.y, n, n), `角色 ${w}×${h}`, q);
      const b = box({ w, h, t: 0, kb: false }, q, n, ph, land); ok(inS(b.left, b.top, b.width, b.height), `面板 ${w}×${h}`, b);
      if (!ph && w >= 1280) ok(b.left >= q.x + n || b.left + b.width <= q.x, `面板不蓋住角色 ${w}×${h}`, [q, b]);
    }
  }
  const kb = box({ w: 390, h: 480, t: 60, kb: true }, { x: 0, y: 0 }, 64, true, false); ok(kb.top >= 60 && kb.top + kb.height <= 540, '鍵盤跳出時面板在看得到的範圍', kb);
});

ok(!H.errs.length, '沒有未處理的例外', H.errs);
console.log(`t121A pass ${P} fail ${F}`);
process.exit(0);
