/* ---------- 121H 🔒 變身：Claude 娘 ⇄ GPT 娘（OpenAI Responses API，瀏覽器直接呼叫） ----------
   兩邊各有自己的金鑰、模型、額度、對話，互不相通：變身時把這一邊整份收起來，變回來還在。
   對話不搬過去——搬過去等於把和一家公司的對話傳給另一家。
   目前是哪一邊記在這個分頁（AI.who）；localStorage 只決定下次開啟時是哪一邊，別的分頁變身不影響這裡。 */
const AI_SIDE = { claude: null, gpt: null }; /* 沒在用的那一邊收在這裡；正在用的那一邊就是 AI 本身（這裡是 null） */
const aiFresh = () => ({ msgs: [], log: [], last: null, applied: null, usd: 0, tok: 0, turn: null, photo: false, itemId: null, sentSig: '', keyMem: '' });
function aimMorph() {
  if (AI.busy) return; const from = aiWho(), to = from === 'gpt' ? 'claude' : 'gpt', f = aiFresh(), back = AI_SIDE[to] || f;
  AI_SIDE[from] = Object.fromEntries(Object.keys(f).map(k => [k, AI[k]])); AI_SIDE[to] = null;
  Object.assign(AI, back, { who: to, unread: '' }); AIM.react = ''; aiCfgSave({ who: to }); aimWhoPaint();
  AIM.root?.classList.remove('morph'); void AIM.root?.offsetWidth; AIM.root?.classList.add('morph'); setTimeout(() => AIM.root?.classList.remove('morph'), 600);
  showToast(`變身成 ${AI_WHO[to].name}，改用 ${AI_WHO[to].co} 的額度。${AI_SIDE[from].log.length ? '剛才的對話變回去還在' : ''}`);
}
/* 名字、圖、模型、金鑰欄、說明一起換 */
function aimWhoPaint() {
  const W = aiW(), cfg = aiCfg(), $ = (id) => document.getElementById(id), run = $('btn-ai-run'); if (run) run.textContent = `問 ${W.name}（AI）…`;
  if (!AIM.fab) return; const o = AI_WHO[aiWho() === 'gpt' ? 'claude' : 'gpt'].name, mb = $('aim-morph');
  AIM.pics = []; AIM.root.querySelectorAll('.aim-pic').forEach(b => { b.replaceChildren(); aimPics(b); }); AIM.shown = '';
  AIM.root.dataset.who = aiWho(); AIM.panel.setAttribute('aria-label', `${W.name} AI 對話`); AIM.panel.querySelector('.aim-nm b').textContent = W.name;
  mb.title = `變身成 ${o}`; mb.setAttribute('aria-label', mb.title); $('m-ai-ask').setAttribute('aria-label', `要跟 ${W.name} 說的話`); AIM.fab.title = `${W.name}：點一下對話，按住可以拖走`;
  $('m-ai-model').innerHTML = aiModelOpts(cfg); $('aim-model').textContent = AI_MODELS[cfg.model].label; $('m-ai-send-note').textContent = aiSendNote(cfg.withCur);
  $('m-ai-keybox').innerHTML = aiKeyHtml(); aiBindKey(); aimKeySync(); aimPhotoPaint(); aimNote(); delete $('m-ai-log').dataset.n; aimSync(); aiPaint(); aiPaintResult();
}

/* 請求內容。格式說明書放在最前面的 developer 訊息：放 instructions 的話 GPT-6.2 不會進快取，每一則都照全價算。
   store:false＝不留在 OpenAI 的對話紀錄功能裡；之前的回覆（含加密的思考內容）原樣送回。 */
function aiGptParams(model, msgs) {
  const input = [{ role: 'developer', content: [{ type: 'input_text', text: aiSystem()[0].text, prompt_cache_breakpoint: { mode: 'explicit' } }] }];
  for (const m of msgs) {
    if (m.role === 'user') input.push({ role: 'user', content: typeof m.content === 'string' ? m.content : m.content.map(b => b.type === 'image' ? { type: 'input_image', image_url: `data:${b.source.media_type};base64,${b.source.data}`, detail: 'high' } : { type: 'input_text', text: b.text }) });
    else if (typeof m.content === 'string') input.push({ role: 'assistant', content: m.content });
    else { const g = m.content.find(b => b.type === 'gpt'), t = aiText(m); if (g) input.push(...g.items); else if (t) input.push({ role: 'assistant', content: t }); }
  }
  return { model, input, reasoning: { effort: 'medium' }, max_output_tokens: 64000, store: false, stream: true };
}
const aiGptFail = (o) => { const e = new Error(o.msg || o.code || 'GPT'); e.gpt = o; return e; };
const AI_GPT_PAY = /credit_balance|spend_limit|usage_limit|insufficient_quota|billing/; /* 額度問題：重試沒有用 */
const aiGptWait = (ms, sg) => new Promise((ok, no) => { if (sg.aborted) return no(new Error('CANCEL')); const t = setTimeout(ok, ms); sg.addEventListener('abort', () => { clearTimeout(t); no(new Error('CANCEL')); }, { once: true }); });
async function aiGptPost(key, body, sg, tries) {
  for (let i = 0; ; i++) {
    let r = null, o;
    try { r = await fetch(AI_GPT_URL, { method: 'POST', signal: sg, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` }, body: JSON.stringify(body) }); }
    catch { if (sg.aborted) throw new Error('CANCEL'); o = { net: true }; }
    if (r && r.ok && r.body) return r.body;
    if (r) { let j = null; try { j = (await r.json())?.error; } catch {} o = { status: r.status, code: `${j?.code || ''} ${j?.type || ''}`.trim(), msg: j?.message || '' }; }
    const again = o.net || o.status === 408 || o.status === 409 || o.status >= 500 || (o.status === 429 && !AI_GPT_PAY.test(o.code));
    if (!again || i >= tries) throw aiGptFail(o);
    await aiGptWait(800 * 2 ** i * (1 + Math.random() / 2), sg);
  }
}
/* 讀 SSE，整理成和 Claude 元件相同的樣子（content、stop_reason、usage），aiRun 兩邊共用 */
async function aiGptRead(body, sg, onText) {
  const rd = body.getReader(), td = new TextDecoder(); let buf = '', end = null, no = false; const items = [];
  const one = (raw) => {
    const d = raw.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n'); if (!d || d === '[DONE]') return; let ev; try { ev = JSON.parse(d); } catch { return; }
    if (ev.type === 'response.output_text.delta') onText(ev.delta || '');
    else if (ev.type === 'response.refusal.delta' || ev.type === 'response.refusal.done') no = true;
    else if (ev.type === 'response.output_item.done' && ev.item) items.push(ev.item);
    else if (ev.type === 'response.completed' || ev.type === 'response.incomplete') end = ev.response || {};
    else if (ev.type === 'response.failed' || ev.type === 'error') { const x = ev.response?.error || ev.error || ev; throw aiGptFail({ code: x.code || '', msg: x.message || '' }); }
  };
  try {
    while (!end) {
      const { value, done } = await rd.read(); buf = (buf + (done ? td.decode() + '\n\n' : td.decode(value, { stream: true }))).replace(/\r\n/g, '\n');
      for (let i; !end && (i = buf.indexOf('\n\n')) >= 0;) { const raw = buf.slice(0, i); buf = buf.slice(i + 2); one(raw); }
      if (done) break;
    }
  } catch (e) { if (sg.aborted) throw new Error('CANCEL'); throw e.gpt ? e : aiGptFail({ cut: true }); } finally { try { rd.cancel().catch(() => {}); } catch {} }
  if (sg.aborted) throw new Error('CANCEL'); if (!end) throw aiGptFail({ cut: true });
  const out = Array.isArray(end.output) && end.output.length ? end.output : items, parts = out.filter(x => x?.type === 'message').flatMap(x => x.content || []);
  const cut = end.status === 'incomplete', why = end.incomplete_details?.reason; if (parts.some(c => c.type === 'refusal') || (cut && why === 'content_filter')) no = true;
  const u = end.usage || {}, d = u.input_tokens_details || {}, cr = d.cached_tokens || 0, cw = d.cache_write_tokens || 0;
  return { content: [{ type: 'text', text: parts.filter(c => c.type === 'output_text').map(c => c.text).join('') }, ...(cut ? [] : [{ type: 'gpt', items: out }])], /* 沒寫完的只留文字，不送回半截的項目 */
    stop_reason: no ? 'refusal' : cut ? 'max_tokens' : 'end_turn',
    usage: { input_tokens: Math.max(0, (u.input_tokens || 0) - cr - cw), output_tokens: u.output_tokens || 0, cache_read_input_tokens: cr, cache_creation_input_tokens: cw } }; /* OpenAI 的 input_tokens 含快取讀寫，要扣掉才不會重複算 */
}
function aiGptClient(key, tries) {
  return { beta: { messages: { stream(q) { const ac = new AbortController(); let cb = () => {};
    return { on(n, f) { if (n === 'text') cb = f; return this; }, abort() { ac.abort(); }, async finalMessage() { return aiGptRead(await aiGptPost(key, q, ac.signal, tries), ac.signal, (t) => cb(t)); } }; } } } };
}
function aiGptErr(o) {
  const c = o.code || '', m = String(o.msg || '').replace(/sk-[\w*.-]+/g, 'sk-…');
  if (o.net) return '連不到 OpenAI API：請確認網路，或公司網路／擋廣告外掛是否擋住 api.openai.com。';
  if (o.cut) return '連線中斷，回覆沒有收完。請再送一次。';
  if (/credit_balance|insufficient_quota/.test(c)) return 'API 額度用完了，或還沒領取（429）。ChatGPT Pro／Business 每月送的額度要先領：ChatGPT 的「設定 → 帳單」。領過的話，到 platform.openai.com 的 Billing → Credit grants 看剩多少，並確認金鑰是在領取時選的那個組織建立的。';
  if (AI_GPT_PAY.test(c)) return `已經達到 OpenAI 那邊設的用量上限（429）。可到 platform.openai.com 的 Limits 調整：${m}`;
  if (/unsupported_country/.test(c)) return 'OpenAI 說目前所在的國家或地區不能使用 API（403）。';
  if (/model_not_found/.test(c) || o.status === 404) return `這把金鑰目前不能用選的模型（404）。請到 platform.openai.com 確認專案的 Limits 有開放這個模型：${m}`;
  if (o.status === 401) return /permission|scope/i.test(m) ? `這把金鑰的權限不夠（401）：${m}` : '金鑰不對或已經失效（401）。請按「換金鑰」重新貼上。';
  if (o.status === 403) return `這把金鑰沒有權限（403）：${m}`;
  if (o.status === 429 || /rate_limit/.test(c)) return '請求太頻繁（429），請稍等一下再試。';
  if (o.status >= 500 || /server_error|overloaded/.test(c)) return `OpenAI 那邊忙線中${o.status ? `（${o.status}）` : ''}，請稍後再試。`;
  return `OpenAI API 回傳錯誤${o.status ? `（${o.status}）` : ''}：${m || c || '沒有說明'}`;
}

/* GPT 娘的圖：使用者還沒給 10 張圖，先用畫出來的簡單圖示（戴工地安全帽；不是 OpenAI 商標）。
   圖來了：做成 mascot/gpt.json、mascot/gpt-full.json（格式同 claude.json），post121H.py 會自動改用。 */
const aimGptSvg = (st) => {
  const L = (d, w = 4) => `<path d="${d}" fill="none" stroke="#2b3340" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, E = (x, y = 112, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r + 3}" fill="#2b3340"/><circle cx="${x + 3}" cy="${y - 4}" r="3" fill="#fff"/>`;
  const shut = L('M64 113q9 7 18 0M110 113q9 7 18 0'), joy = L('M63 115q10-12 20 0M109 115q10-12 20 0'), open = E(73) + E(119), up = E(76, 106) + E(122, 106), x = L('M65 106l15 12M80 106l-15 12M112 106l15 12M127 106l-15 12');
  const eyes = { blink: shut, rest: shut, hover: joy, done: joy, think: up, error: x, drag: E(73, 112, 10) + E(119, 112, 10) }[st] || open;
  const mouth = { done: '<path d="M84 131q12 16 24 0z" fill="#c4544a"/>', hover: '<path d="M86 131q10 12 20 0z" fill="#c4544a"/>', reply: '<ellipse cx="96" cy="135" rx="7" ry="6" fill="#c4544a"/>', drag: '<ellipse cx="96" cy="136" rx="6" ry="8" fill="#c4544a"/>', think: L('M90 135h11'), error: L('M86 138q10-9 20 0'), rest: L('M91 135h10', 3) }[st] || L('M87 132q9 8 18 0');
  const more = { rest: '<text x="140" y="58" font-size="26" font-weight="700" fill="#2f7f79" font-family="sans-serif">z</text>', error: '<path d="M143 92q9 13 0 17q-9-4 0-17z" fill="#6db7e8"/>' }[st] || '';
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><path d="M36 104q0-58 60-58t60 58v48q0 14-14 14h-12l4-40H58l4 40H50q-14 0-14-14z" fill="#37475a"/><path d="M56 186q4-28 40-28t40 28z" fill="#2f7f79"/><path d="M84 146h24v14q-12 10-24 0z" fill="#f3cdb4"/><path d="M52 104q0-30 44-30t44 30q0 48-44 48t-44-48z" fill="#fbdcc6"/><path d="M52 104q2-36 44-36t44 36q-16-4-22-18q-20 16-66 18z" fill="#37475a"/><ellipse cx="64" cy="128" rx="8" ry="5" fill="#f3a99a"/><ellipse cx="128" cy="128" rx="8" ry="5" fill="#f3a99a"/><path d="M44 74q0-50 52-50t52 50z" fill="#3fa79f"/><path d="M86 25q10-3 20 0v49H86z" fill="#58c0b7"/><rect x="34" y="70" width="124" height="11" rx="5.500" fill="#2f7f79"/>${eyes}${mouth}${more}</svg>`);
};
const AIM_GPT_ST = ['idle', 'blink', 'hover', 'listen', 'think', 'reply', 'done', 'error', 'drag', 'rest'], aimGptPics = Object.fromEntries(AIM_GPT_ST.map(k => [k, aimGptSvg(k)]));
const AIM_GPT = { id: 'gpt', name: 'GPT 娘', frames: __GPT_FRAMES__, full: __GPT_FULL__ };
