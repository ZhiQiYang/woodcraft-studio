# 119P：用一句話叫 AI 做工項（Claude API，從瀏覽器直接呼叫；金鑰由使用者自己貼）
# 🔒 2026-12-18 使用者：「先實作這個功能但是暫不開放，等之後我想用的時候可以直接檢查一遍再開放」
#   → AI_LIVE = false：正式站不出現入口；只有在本機（localhost / 127.0.0.1）網址加 ?ai 才出現，給開發測試用。
#   要開放時：重新檢查一遍（含真的呼叫 API 實測、教學章節），再把 AI_LIVE 改成 true。
# 沿用「工項劇本 v1」：說明書（SCRIPT_SPEC）＋目前工項＋檢查報告 → Claude；回覆的劇本走既有的 scrExtractJson → scriptToItem
# → 預覽 → scrApply（取代可 Ctrl+Z／建立新工項）。格式錯誤時自動把錯誤清單送回去請它修，最多 3 次。
# SDK：@anthropic-ai/sdk 1.22.0（jsdelivr +esm，按下送出時才下載；dangerouslyAllowBrowser）。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# 1) 對話框加寬（只在 AI 面板開著時）；手機底部抽屜不受影響
R("#modal-dialog{max-height:calc(100dvh - 24px);display:flex;flex-direction:column}",
  "#modal-dialog{max-height:calc(100dvh - 24px);display:flex;flex-direction:column}#modal-dialog.ai-wide:not(.as-sheet){max-width:min(720px,calc(100vw - 24px))}")

# 2) 關掉對話框（取消／×／Esc／套用後）時：AI 還在跑就停掉，不在背後繼續花額度
R("function closeModal() { modalBackdrop.classList.remove('open');",
  "function closeModal() { if (typeof aiOnClose === 'function') aiOnClose(); modalBackdrop.classList.remove('open');")

AI = r'''
/* ===== 119P 用一句話叫 AI 做工項（Claude API，從瀏覽器直接呼叫） =====
   🔒 2026-12-18 先實作、暫不開放：AI_LIVE = false 時正式站沒有入口；本機網址加 ?ai 才出現（開發測試用）。
   要開放時先整個重新檢查一遍（含真的呼叫 API 實測、教學章節），再改成 true。 */
const AI_LIVE = false;
const AI_SDK = 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.22.0/+esm';
const AI_KEY_LS = 'work_item_editor_ai_key', AI_CFG_LS = 'work_item_editor_ai_cfg', AI_FIX_MAX = 3;
/* 每百萬 token 美元（輸入、輸出、快取讀、快取寫）——只用來顯示估算費用 */
const AI_MODELS = { 'claude-opus-5-5': { label: 'Claude Opus 5.5（預設）', inp: 4, out: 20, cr: 0.2, cw: 5 }, 'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5（較省、較快）', inp: 2, out: 10, cr: 0.1, cw: 2.5 } };
const AI_PRICE = { 'claude-opus-5-5': [4, 20, 0.2, 5], 'claude-sonnet-5-5': [2, 10, 0.1, 2.5], 'claude-opus-5': [5, 25, 0.5, 6.25], 'claude-opus-4-8': [5, 25, 0.5, 6.25], 'claude-sonnet-5': [2, 10, 0.2, 2.5] };
const AI_RULES = '\n\n【回覆方式】先用一兩句繁體中文說明你做了什麼，接著輸出整份劇本 JSON（放在 json 程式碼區塊裡，只放一份）。如果要求不清楚、或劇本格式做不到，不要硬做：用繁體中文說明原因並提出要確認的問題，這時不要輸出 JSON。';
const AI = { msgs: [], log: [], busy: false, cancel: false, stream: null, open: false, last: null, usd: 0, tok: 0, makeClient: null, SDK: null, keyMem: '', live: '', itemId: null, bc: null };
function aiEnabled() { if (AI_LIVE) return true; try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('ai'); } catch { return false; } }
function aiKeyGet() { if (AI.keyMem) return AI.keyMem; try { return localStorage.getItem(AI_KEY_LS) || ''; } catch { return ''; } }
function aiKeySet(k, remember) { AI.keyMem = k || ''; try { if (k && remember) localStorage.setItem(AI_KEY_LS, k); else localStorage.removeItem(AI_KEY_LS); } catch {} }
function aiKeyRemembered() { try { return !!localStorage.getItem(AI_KEY_LS); } catch { return false; } }
const aiKeyMask = (k) => k ? `${k.slice(0, 7)}…${k.slice(-4)}` : '';
function aiCfg() { let c = {}; try { c = JSON.parse(localStorage.getItem(AI_CFG_LS) || '{}') || {}; } catch {} return { model: AI_MODELS[c.model] ? c.model : 'claude-opus-5-5', withCur: c.withCur !== false }; }
function aiCfgSave(p) { try { localStorage.setItem(AI_CFG_LS, JSON.stringify({ ...aiCfg(), ...p })); } catch {} }
function aiSystem() { return [{ type: 'text', text: SCRIPT_SPEC + AI_RULES, cache_control: { type: 'ephemeral' } }]; }
function aiUserText(item, ask, withCur, first, followUp) {
  if (followUp) return `【我的要求】\n${ask}`;
  const cur = withCur && item ? `【目前工項】\n\`\`\`json\n${scrStringify(itemToScript(item))}\n\`\`\`\n\n${scriptCheckReport(item)}\n\n` : first ? '【目前工項】（這次不提供；請做一個新的工項）\n\n' : '【目前工項】（這次不附；請以你上一份劇本為基礎修改）\n\n';
  return `${cur}【我的要求】\n${ask}`;
}
/* 請求內容：串流、adaptive thinking、effort high；拒答時由伺服器自動改用備援模型（fallbacks: 'default'） */
function aiParams(model, msgs) {
  return { model, max_tokens: 64000, thinking: { type: 'adaptive' }, output_config: { effort: 'high' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', cache_control: { type: 'ephemeral' }, system: aiSystem(), messages: msgs };
}
/* 拒答改由備援模型接手時，usage.iterations 才是每一段的實際用量（各段照各自模型的價目算） */
function aiCost(model, u) {
  const n = (v) => Number.isFinite(v) ? v : 0, one = (x, md) => { const p = AI_PRICE[md] || AI_PRICE[model] || AI_PRICE['claude-opus-5-5']; return { tok: n(x?.input_tokens) + n(x?.output_tokens) + n(x?.cache_read_input_tokens) + n(x?.cache_creation_input_tokens), usd: (n(x?.input_tokens) * p[0] + n(x?.output_tokens) * p[1] + n(x?.cache_read_input_tokens) * p[2] + n(x?.cache_creation_input_tokens) * p[3]) / 1e6 }; };
  const its = Array.isArray(u?.iterations) ? u.iterations.filter(x => x && (x.type === 'message' || x.type === 'fallback_message')) : [];
  if (!its.length) return one(u, model);
  return its.reduce((a, x) => { const c = one(x, x.model || model); return { tok: a.tok + c.tok, usd: a.usd + c.usd }; }, { tok: 0, usd: 0 });
}
/* 送回對話時：拒答中途換模型後，最後一個 fallback 區塊之前只留文字（thinking 等要拿掉），fallback 區塊原位保留 */
function aiEcho(content) { const c = Array.isArray(content) ? content : []; const fb = c.map(b => b && b.type).lastIndexOf('fallback'); return fb < 0 ? c : c.filter((b, i) => i >= fb || (b && b.type === 'text')); }
const aiText = (msg) => (msg?.content || []).filter(b => b && b.type === 'text').map(b => b.text).join('');
/* 顯示用：把劇本 JSON（寫到一半的也算）收成一行，只留說明文字 */
function aiShow(t) {
  let out = String(t || '').replace(/```[a-zA-Z]*\s*\n?([\s\S]*?)```/g, (_, b) => `〔劇本 JSON，${b.length} 字〕`);
  const i = out.indexOf('```'); if (i >= 0) out = out.slice(0, i) + `〔正在寫劇本 JSON…${out.length - i} 字〕`;
  const j = out.indexOf('{"'); if (j >= 0 && !/〔/.test(out.slice(j))) out = out.slice(0, j) + `〔劇本 JSON，${out.length - j} 字〕`;
  return out.trim();
}
async function aiClient(key) {
  if (AI.makeClient) return AI.makeClient(key);
  if (!AI.SDK) { let mod; try { mod = await import(AI_SDK); } catch (e) { const er = new Error('SDK_LOAD'); er.cause = e; throw er; } AI.SDK = mod.default || mod.Anthropic; }
  return new AI.SDK({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 });
}
function aiErrText(e) {
  const S = AI.SDK, is = (n) => !!(S && typeof S[n] === 'function' && e instanceof S[n]);
  if (e && e.message === 'SDK_LOAD') return '下載 Claude 元件失敗：請確認網路正常；公司網路或擋廣告外掛可能擋住 cdn.jsdelivr.net。';
  if ((e && e.message === 'CANCEL') || is('APIUserAbortError')) return '已停止。';
  if (is('AuthenticationError')) return '金鑰不對或已經失效（401）。請按「換金鑰」重新貼上。';
  if (is('PermissionDeniedError')) return `這把金鑰沒有權限（403）：${e.message}`;
  if (is('PaymentRequiredError')) return '帳戶的 API 額度不足或付款有問題（402）。請到 platform.claude.com 的 Billing 查看額度（訂閱送的額度要先在 claude.ai 領取）。';
  if (is('RateLimitError')) return e.errorCode === 'enforced_spend_limit_reached' ? '已經達到這個月的用量上限（429），在上限調高或下個月恢復之前都會失敗。可到 platform.claude.com 的 Limits 調整。' : '請求太頻繁（429），請稍等一下再試。';
  if (is('BadRequestError')) return `請求被拒絕（400）：${e.message}`;
  if (is('APIConnectionError')) return '連不到 Claude API：請確認網路，或公司網路／擋廣告外掛是否擋住 api.anthropic.com。';
  if (is('APIError')) return `Claude API 回傳錯誤${e.status ? `（${e.status}）` : ''}：${e.message}`;
  return `發生錯誤：${(e && e.message) || e}`;
}
/* 一輪：送出 → 讀回覆 → 格式錯誤自動請它修（最多 AI_FIX_MAX 次）。
   o = { client, model, item, withCur, ask, onText(累積文字), onStatus(訊息) }
   回傳 { kind: 'ok'|'talk'|'bad'|'refusal'|'cut'|'error', res?, text?, err? }
   對話紀錄只往後加；沒有回覆完成的那則使用者訊息會拿掉，保持「使用者／AI」交替。 */
async function aiRun(o) {
  AI.msgs.push({ role: 'user', content: aiUserText(o.item, o.ask, o.withCur, AI.msgs.length === 0, o.followUp) });
  let fixes = 0;
  for (;;) {
    let msg;
    if (AI.cancel) { AI.msgs.pop(); return { kind: 'error', err: new Error('CANCEL') }; }
    try {
      const st = o.client.beta.messages.stream(aiParams(o.model, AI.msgs)); AI.stream = st; let acc = '';
      st.on('text', (d) => { acc += d; o.onText && o.onText(acc); });
      msg = await st.finalMessage();
    } catch (err) { if (AI.msgs.length && AI.msgs[AI.msgs.length - 1].role === 'user') AI.msgs.pop(); return { kind: 'error', err }; }
    finally { AI.stream = null; }
    const c = aiCost(o.model, msg.usage); AI.usd += c.usd; AI.tok += c.tok;
    const text = aiText(msg);
    if (msg.stop_reason === 'refusal') { AI.msgs.pop(); return { kind: 'refusal', text }; }
    AI.msgs.push({ role: 'assistant', content: aiEcho(msg.content) });
    if (msg.stop_reason === 'max_tokens') return { kind: 'cut', text };
    if (!/[{]/.test(text)) return { kind: 'talk', text };
    const j = scrExtractJson(text), res = j.ok ? scriptToItem(j.value) : { ok: false, errors: [j.reason], warnings: [] };
    if (res.ok) return { kind: 'ok', res, text };
    if (fixes >= AI_FIX_MAX) return { kind: 'bad', res, text };
    fixes++; o.onStatus && o.onStatus(`劇本有 ${res.errors.length} 個地方要修正，自動請 AI 修正（第 ${fixes} 次）…`);
    AI.msgs.push({ role: 'user', content: `套用時發現以下錯誤，請修正後整份重新輸出：\n${res.errors.map(e => `- ${e}`).join('\n')}` });
  }
}
function aiIssues(it) { try { return [...computeCuttingPlan(it).issues.map(String), ...computeStructureIssues(it).map(x => `步驟 ${x.step + 1}「${it.assemblySteps[x.step]?.title || ''}」：${x.text}`)]; } catch { return []; } }
function aiStop() { if (!AI.busy) return; AI.cancel = true; if (AI.stream) { try { AI.stream.abort(); } catch {} } }
function aiOnClose() { if (!AI.open) return; AI.open = false; aiStop(); clearInterval(AI.tick); modalDialog.classList.remove('ai-wide'); }
function aiLogHtml() {
  const row = (e) => { const me = e.who === 'me', sys = e.who === 'sys'; return `<div style="margin:6px 0;display:flex;${me ? 'justify-content:flex-end;' : ''}"><div style="max-width:88%;white-space:pre-wrap;overflow-wrap:anywhere;padding:7px 10px;border-radius:12px;line-height:1.55;${me ? 'background:#e8f0fe;' : sys ? 'background:transparent;color:var(--text-secondary);font-size:12px;padding:2px 4px;' : 'background:var(--bg-base);border:1px solid var(--border);'}">${esc(e.text)}</div></div>`; };
  return AI.log.map(row).join('') + (AI.live ? row({ who: 'ai', text: AI.live }).replace('<div style="max-width', '<div id="m-ai-live" style="max-width') : '');
}
function aiPaint() {
  if (!AI.open) return; const lg = document.getElementById('m-ai-log');
  if (lg) { const atB = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 24, lv = document.getElementById('m-ai-live');
    if (AI.live && lv && lg.dataset.n === String(AI.log.length)) lv.textContent = AI.live;
    else { lg.innerHTML = aiLogHtml() || '<div style="color:var(--text-secondary);font-size:12px;padding:4px;">還沒有對話。寫下你要做什麼，按「送出」。</div>'; lg.dataset.n = String(AI.log.length); }
    if (atB || !AI.live) lg.scrollTop = lg.scrollHeight; }
  const ok = document.getElementById('modal-ok'); if (ok) { ok.textContent = AI.busy ? '停止' : '送出'; ok.className = `btn ${AI.busy ? 'btn-danger' : 'btn-primary'}`; }
  const ta = document.getElementById('m-ai-ask'); if (ta) ta.disabled = AI.busy;
  const ft = document.getElementById('m-ai-foot'); if (ft) ft.textContent = AI.tok ? `這次對話共用了約 ${Math.round(AI.tok / 100) / 10}k token，估算約 US$${AI.usd.toFixed(AI.usd < 0.1 ? 3 : 2)}（實際以 Claude Console 帳單為準）` : '';
}
function aiKeyHtml(chg) {
  const k = aiKeyGet();
  if (k && !chg) return `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">API 金鑰：<code>${esc(aiKeyMask(k))}</code><span style="color:var(--text-secondary);font-size:12px;">${aiKeyRemembered() ? '（記在這台電腦）' : '（關掉分頁就忘記）'}</span><button class="btn btn-sm" id="m-ai-key-chg">換金鑰</button><button class="btn btn-sm" id="m-ai-key-del">清除金鑰</button></div>`;
  return `<div style="line-height:1.6;"><div style="display:flex;gap:8px;align-items:center;"><input class="input" id="m-ai-key" type="text" name="ai-k-${Date.now().toString(36)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-bwignore data-form-type="other" placeholder="貼上${k ? '新的 ' : ' '}API 金鑰（sk-ant-…）" style="flex:1;min-width:0;-webkit-text-security:disc;"><button class="btn btn-sm btn-primary" id="m-ai-key-ok">儲存</button>${k ? '<button class="btn btn-sm" id="m-ai-key-back">取消</button>' : ''}</div>
  <label style="display:flex;gap:6px;align-items:center;margin-top:4px;font-size:12px;"><input type="checkbox" id="m-ai-key-rem"${aiKeyRemembered() ? ' checked' : ''}>記在這台電腦（不勾＝關掉分頁就忘記）</label>
  <div style="font-size:12px;color:var(--text-secondary);">金鑰在 platform.claude.com 的 API Keys 建立。只存在這個瀏覽器，送出時直接傳給 Claude API；同一個網站的其他工具也讀得到，請只在自己的電腦記住金鑰。</div></div>`;
}
function aiBindKey(chg) {
  const box = document.getElementById('m-ai-keybox'); if (!box) return;
  const redo = (c) => { box.innerHTML = aiKeyHtml(c); aiBindKey(c); if (c) document.getElementById('m-ai-key')?.focus(); };
  const ok = document.getElementById('m-ai-key-ok'), inp = document.getElementById('m-ai-key');
  if (ok && inp) {
    const save = () => { const k = inp.value.trim(); if (!k) { showToast('請先貼上 API 金鑰', 'warning'); inp.focus(); return; } if (!/^sk-ant-/.test(k)) showToast('這看起來不像 Claude 的 API 金鑰（通常以 sk-ant- 開頭），還是先存起來', 'warning'); aiKeySet(k, !!document.getElementById('m-ai-key-rem')?.checked); redo(false); document.getElementById('m-ai-ask')?.focus(); };
    ok.onclick = save; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); save(); } });
  }
  const bc = document.getElementById('m-ai-key-chg'), del = document.getElementById('m-ai-key-del'), back = document.getElementById('m-ai-key-back');
  if (bc) bc.onclick = () => redo(true);
  if (back) back.onclick = () => redo(false);
  if (del) del.onclick = () => { aiKeySet('', false); try { AI.bc && AI.bc.postMessage('key-clear'); } catch {} redo(false); showToast('已清除這個瀏覽器裡的 API 金鑰（其他開著的編輯器分頁也一起清掉）'); };
}
function aiResultHtml(r) {
  if (!r) return '';
  if (r.kind === 'ok') { const iss = aiIssues(r.res.item); return scrPreviewHtml(r.res, getCurrentItem()) + `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><button class="btn btn-primary btn-sm" id="m-ai-apply">套用</button>${iss.length ? `<span style="color:#8a5d00;font-size:12px;">檢查發現 ${iss.length} 個問題（穿插、懸空或無法裁切）</span><button class="btn btn-sm" id="m-ai-fixiss">請 AI 修正這些問題</button>` : '<span style="color:var(--text-secondary);font-size:12px;">檢查沒有發現穿插、懸空或無法裁切的料</span>'}</div>`; }
  if (r.kind === 'bad') return scrErrorsHtml(r.res.errors, r.res.warnings).replace(/<button class="btn btn-sm" id="m-ai-copyerr"[^>]*>[^<]*<\/button>/, `<div style="margin-top:6px;font-size:12px;">已自動請 AI 修正 ${AI_FIX_MAX} 次還是有錯；可以補充說明後再送出，或按「新對話」重來。</div>`);
  return '';
}
function aiPaintResult() {
  if (!AI.open) return; const box = document.getElementById('m-ai-result'); if (!box) return; box.innerHTML = aiResultHtml(AI.last);
  const ap = document.getElementById('m-ai-apply'); if (ap) ap.onclick = () => { const r = AI.last; if (!r || r.kind !== 'ok') return; const mode = document.getElementById('m-ai-mode')?.value || 'new'; AI.log.push({ who: 'sys', text: mode === 'replace' ? '已套用：取代目前工項（可 Ctrl+Z 復原）' : '已套用：建立成新工項' }); AI.last = null; scrApply(r.res, mode); closeModal(); };
  const fx = document.getElementById('m-ai-fixiss'); if (fx) fx.onclick = () => { const r = AI.last; if (!r || r.kind !== 'ok') return; aiSend(`你剛剛的劇本我先試套用（還沒真的改動工項），檢查結果如下，請修正「問題」裡列出的每一項後整份重新輸出：\n\n${scriptCheckReport(r.res.item)}`, `請 AI 修正檢查發現的 ${aiIssues(r.res.item).length} 個問題`, true); };
}
async function aiSend(ask, shown, followUp) {
  if (AI.busy) return; const key = aiKeyGet(); if (!key) { showToast('請先貼上 API 金鑰', 'warning'); document.getElementById('m-ai-key')?.focus(); return; }
  const cfg = aiCfg(), item = getCurrentItem();
  AI.busy = true; AI.cancel = false; AI.last = null; AI.live = ''; const mine = { who: 'me', text: shown || ask }; AI.log.push(mine); aiPaintResult();
  if (!AI.msgs.length || (!followUp && cfg.withCur)) AI.itemId = item ? item.id : null;
  const t0 = Date.now(), liveNow = () => { const sec = Math.round((Date.now() - t0) / 1000); AI.live = `${AI.liveText ? `${AI.liveText}\n` : ''}（AI ${AI.liveText ? '回覆中' : '思考中'}…${sec} 秒）`; };
  const stat = (m) => { if (AI.liveText) AI.log.push({ who: 'ai', text: AI.liveText }); AI.liveText = ''; AI.log.push({ who: 'sys', text: m }); liveNow(); aiPaint(); };
  clearInterval(AI.tick); AI.tick = setInterval(() => { if (!AI.busy) return; liveNow(); aiPaint(); }, 1000);
  AI.liveText = ''; liveNow(); aiPaint();
  let r;
  try { const client = await aiClient(key); if (AI.cancel) throw new Error('CANCEL'); r = await aiRun({ client, model: cfg.model, item, withCur: followUp ? false : cfg.withCur, followUp: !!followUp, ask, onText: (acc) => { AI.liveText = aiShow(acc); liveNow(); aiPaint(); }, onStatus: stat }); }
  catch (err) { r = { kind: 'error', err }; }
  clearInterval(AI.tick); AI.busy = false; AI.live = ''; AI.liveText = '';
  const say = aiShow(r.text || '');
  if (r.kind === 'error') AI.log.push({ who: 'sys', text: aiErrText(r.err) });
  else if (r.kind === 'refusal') AI.log.push({ who: 'sys', text: 'AI 拒絕處理這個要求（安全規則）。請換個說法再試。' });
  else if (r.kind === 'cut') AI.log.push({ who: 'sys', text: '回覆太長被截斷了。請把要求拆小一點（例如一次做一面牆）再試。' });
  else if (say) AI.log.push({ who: 'ai', text: say });
  if (r.kind === 'ok' || r.kind === 'bad') AI.last = r;
  if ((r.kind === 'error' || r.kind === 'refusal') && !followUp) { mine.text += '\n（沒有送達；已放回輸入框）'; const ta = AI.open && document.getElementById('m-ai-ask'); if (ta && !ta.value.trim()) ta.value = ask; }
  aiPaint(); aiPaintResult();
  if (!AI.open) return r;
  if (r.kind === 'ok') document.getElementById('m-ai-apply')?.focus(); else document.getElementById('m-ai-ask')?.focus();
  return r;
}
function aiSendNote(withCur) { return `Ctrl＋Enter 送出。送出時會傳給 Anthropic：格式說明書、${withCur ? '目前工項的劇本與檢查報告、' : '（不附目前工項）'}你的要求，以及這段對話先前的內容；每次都會用到你的 API 額度。AI 回覆後先預覽，按「套用」才會改動。`; }
function aiItemNote(cur) { if (!AI.msgs.length || !AI.itemId || !cur || AI.itemId === cur.id) return ''; const o = appState.library.find(x => x.id === AI.itemId); return `這段對話是在${o ? `工項「${o.name}」` : '另一個工項'}開始的；要改目前這個工項，建議先按「新對話」。`; }
function openAiRun() {
  closeAllDropdowns(); const cfg = aiCfg(), cur = getCurrentItem();
  openModal({ title: '用一句話叫 AI 做工項', confirmText: '送出', confirmClass: 'btn-primary',
    bodyHtml: `<div id="m-ai-keybox" style="margin-bottom:8px;">${aiKeyHtml()}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:6px;font-size:13px;"><label style="display:flex;gap:6px;align-items:center;">模型<select class="input" id="m-ai-model" style="width:auto;">${Object.entries(AI_MODELS).map(([id, m]) => `<option value="${id}"${id === cfg.model ? ' selected' : ''}>${esc(m.label)}</option>`).join('')}</select></label>
    <label style="display:flex;gap:6px;align-items:center;"><input type="checkbox" id="m-ai-cur"${cfg.withCur ? ' checked' : ''}>參考目前工項${cur ? `「${esc(cur.name)}」` : ''}</label><button class="btn btn-sm" id="m-ai-new" style="margin-left:auto;">新對話</button></div>
    <div id="m-ai-note" style="font-size:12px;color:#8a5d00;margin-bottom:4px;">${aiItemNote(cur)}</div>
    <div id="m-ai-log" style="max-height:38vh;min-height:90px;overflow:auto;border:1px solid var(--border);border-radius:10px;padding:4px 8px;margin-bottom:8px;"></div>
    <div id="m-ai-result" style="margin-bottom:8px;"></div>
    <textarea id="m-ai-ask" style="${scrTA}min-height:84px;" placeholder="例：做一面寬 2400、高 2400 的隔間牆骨架，45×35 防腐角材，立柱間距 405，中間加兩道橫撐"></textarea>
    <div id="m-ai-send-note" style="font-size:12px;color:var(--text-secondary);margin-top:4px;line-height:1.5;">${aiSendNote(cfg.withCur)}</div>
    <div id="m-ai-foot" style="font-size:12px;color:var(--text-secondary);margin-top:6px;"></div>`,
    onConfirm: () => {
      const ok = document.getElementById('modal-ok');
      if (AI.busy) { if (Date.now() - (AI.sentAt || 0) < 700) return false; aiStop(); return false; }
      const ta = document.getElementById('m-ai-ask'), ask = (ta?.value || '').trim(); if (!ask) { showToast('先寫下你要 AI 做什麼', 'warning'); ta?.focus(); return false; }
      if (!aiKeyGet()) { showToast('請先貼上 API 金鑰', 'warning'); document.getElementById('m-ai-key')?.focus(); return false; }
      ta.value = ''; AI.sentAt = Date.now(); if (ok) { ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 700); } aiSend(ask); return false;
    } });
  AI.open = true; modalDialog.classList.add('ai-wide'); aiBindKey(); aiPaint(); aiPaintResult();
  const md = document.getElementById('m-ai-model'); if (md) md.onchange = () => aiCfgSave({ model: md.value });
  const wc = document.getElementById('m-ai-cur'); if (wc) wc.onchange = () => { aiCfgSave({ withCur: wc.checked }); const nt = document.getElementById('m-ai-send-note'); if (nt) nt.textContent = aiSendNote(wc.checked); };
  const nw = document.getElementById('m-ai-new'); if (nw) nw.onclick = () => { if (AI.busy) return; AI.msgs = []; AI.log = []; AI.last = null; AI.usd = 0; AI.tok = 0; AI.itemId = null; const nn = document.getElementById('m-ai-note'); if (nn) nn.textContent = ''; aiPaint(); aiPaintResult(); document.getElementById('m-ai-ask')?.focus(); };
  const ta = document.getElementById('m-ai-ask'); if (ta) ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); document.getElementById('modal-ok')?.click(); } });
  setTimeout(() => { (aiKeyGet() ? document.getElementById('m-ai-ask') : document.getElementById('m-ai-key'))?.focus(); }, 40);
}
(() => {
  if (!aiEnabled()) return; const pb = document.getElementById('btn-ai-paste'); if (!pb) return;
  try { AI.bc = new BroadcastChannel('work_item_editor_ai'); AI.bc.onmessage = (e) => { if (e.data !== 'key-clear') return; AI.keyMem = ''; const box = AI.open && document.getElementById('m-ai-keybox'); if (box && !document.getElementById('m-ai-key')) { box.innerHTML = aiKeyHtml(); aiBindKey(); } }; } catch {}
  pb.insertAdjacentHTML('afterend', '<button class="btn dropdown-item" id="btn-ai-run">用一句話叫 AI 做…</button>');
  document.getElementById('btn-ai-run').onclick = openAiRun;
})();
'''

R("document.getElementById('btn-ai-copy').onclick = openAiCopy; document.getElementById('btn-ai-paste').onclick = openAiPaste;\n})();\n",
  "document.getElementById('btn-ai-copy').onclick = openAiCopy; document.getElementById('btn-ai-paste').onclick = openAiPaste;\n})();\n" + AI)
open(p, 'w', encoding='utf-8').write(s)
print('post119P ok')
