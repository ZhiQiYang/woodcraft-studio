# 121A：懸浮角色「Claude 娘」＋不擋 3D 的 AI 對話面板（使用者 2026-12-19 決定 🔒，見 SSOT「懸浮角色 Claude 娘」）
#   - 角色圖 mascot/claude.json（10 個狀態、半身圓形 192px WebP；使用者提供原圖），嵌進單檔 HTML。
#     121C（使用者 2026-12-20「換成全身」🔒）：電腦按鈕改用全身 120px（mascot/claude-full.json，240px WebP）；手機按鈕與面板頭像維持半身。
#   - 沿用 119P 的送出／自動修正／預覽→套用流程，只把彈出視窗換成浮動面板；面板關掉後 AI 繼續做，做完角色會通知。
#   - 🔒 模型只用 Claude Sonnet 5.5（5.6 出來後測過再改 AI_MODEL）；不自動換備援模型。
#   - 面板不擋編輯，所以「取代目前工項」前會檢查：開著的是不是同一個工項、送出後有沒有又改過。
#   - 同一段對話裡工項沒改過就不重送整份劇本（省額度）。
#   - 入口仍不公開：AI_LIVE = false；網址加 ?ai 才出現（正式站也可以，讓使用者自己貼金鑰實測）。
# 樣式在 mascot/aim.css、程式在 mascot/aim.js（太長，分開放；這裡只負責接上）。
import sys, json, os, re
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mascot')
def rd(n): return open(os.path.join(HERE, n), encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:90]); sys.exit(1)
    s = s.replace(old, new)
def CUT(a, b, new):  # 把 a（含）到 b（不含）整段換掉；a 只能出現一次
    global s
    if s.count(a) != 1: print('anchor count', s.count(a), ':', a[:90]); sys.exit(1)
    i = s.index(a); j = s.find(b, i + len(a))
    if j < 0: print('end anchor missing:', b[:90]); sys.exit(1)
    s = s[:i] + new + s[j:]

# ---- 119P 既有部分的調整 ----
R("function closeModal() { if (typeof aiOnClose === 'function') aiOnClose(); modalBackdrop", "function closeModal() { modalBackdrop")
R("AI_LIVE = false 時正式站沒有入口；本機網址加 ?ai 才出現（開發測試用）。", "AI_LIVE = false 時沒有入口；網址加 ?ai 才出現（121A 起正式站也可以，給使用者自己貼金鑰實測）。")
R("try { return /^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('ai'); }", "try { return new URLSearchParams(location.search).has('ai'); }")
CUT("const AI_MODELS = {", "const AI_PRICE", "const AI_MODEL = 'claude-sonnet-5-5'; /* 🔒 121A 只用這個模型；Sonnet 5.6 出來後先測過，再改這裡和下面兩張表 */\nconst AI_MODELS = { 'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5', inp: 2, out: 10, cr: 0.1, cw: 2.5 } };\n")
R("model: AI_MODELS[c.model] ? c.model : 'claude-opus-5-5', withCur: c.withCur !== false }", "model: AI_MODEL, withCur: c.withCur !== false, fab: c.fab !== false }")
R("|| AI_PRICE[model] || AI_PRICE['claude-opus-5-5']", "|| AI_PRICE[model] || AI_PRICE[AI_MODEL]")
R("這時不要輸出 JSON。';", "這時不要輸出 JSON。使用者只是聊天、問問題、要你說明或檢查目前工項時，直接用繁體中文簡短回答，也不要輸出 JSON。說明文字用純文字，不要用 Markdown 標記（程式碼區塊只給劇本 JSON 用）。你在介面上的名字是「Claude 娘」，說話親切、精簡。';")
CUT("/* 請求內容：串流、adaptive thinking、effort high", "\n", "/* 請求內容：串流、adaptive thinking、effort medium；🔒 121A 不設備援模型（只用 Sonnet 5.5，拒答就直接告訴使用者） */")
R("output_config: { effort: 'high' }, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', cache_control", "output_config: { effort: 'medium' }, cache_control")
R("function aiUserText(item, ask, withCur, first, followUp) {", "function aiUserText(item, ask, withCur, first, followUp, same) {")
R("  const cur = withCur && item ? `【目前工項】", "  const cur = withCur && item && same ? '【目前工項】（和上次附給你的內容相同，沒有改動；如果你之後給過新劇本，使用者還沒套用）\\n\\n' : withCur && item ? `【目前工項】")
R("  AI.msgs.push({ role: 'user', content: aiUserText(o.item, o.ask, o.withCur, AI.msgs.length === 0, o.followUp) });",
  "  const sig = o.withCur && o.item && !o.followUp ? aiSig(o.item) : '', same = !!sig && AI.msgs.length > 0 && AI.sentSig === sig;\n"
  "  AI.msgs.push({ role: 'user', content: aiUserText(o.item, o.ask, o.withCur, AI.msgs.length === 0, o.followUp, same) });")
R("    AI.msgs.push({ role: 'assistant', content: aiEcho(msg.content) });", "    AI.msgs.push({ role: 'assistant', content: aiEcho(msg.content) }); if (sig) AI.sentSig = sig;")
R("async function aiRun(o) {", "const aiSig = (it) => { try { return scrStringify(itemToScript(it)); } catch { return ''; } };\nasync function aiRun(o) {")
R("keyMem: '', live: '', itemId: null, bc: null };", "keyMem: '', live: '', liveText: '', itemId: null, bc: null, sentSig: '', unread: '' };")
CUT("function aiOnClose() {", "function aiLogHtml()", "")
R("${me ? 'background:#e8f0fe;'", "${me ? 'background:var(--accent-soft);'")
R("  if (!AI.open) return; const lg = document.getElementById('m-ai-log');\n  if (lg) { const atB = lg.scrollHeight - lg.scrollTop - lg.clientHeight < 24,",
  "  aimSync(); if (!AI.open) return; const lg = document.getElementById('m-ai-log');\n  if (lg) { const bd = lg.closest('.aim-bd') || lg, atB = bd.scrollHeight - bd.scrollTop - bd.clientHeight < 40,")
R("if (atB || !AI.live) lg.scrollTop = lg.scrollHeight; }", "if (atB || !AI.live) bd.scrollTop = bd.scrollHeight; }")
R("'<div style=\"color:var(--text-secondary);font-size:12px;padding:4px;\">還沒有對話。寫下你要做什麼，按「送出」。</div>'", "aimHelloHtml()")
CUT("  const ok = document.getElementById('modal-ok'); if (ok) { ok.textContent = AI.busy ?", "  const ft = document.getElementById('m-ai-foot')",
    "  const ok = document.getElementById('m-ai-send'); if (ok) { ok.textContent = AI.busy ? '停止' : '送出'; ok.className = `btn btn-sm ${AI.busy ? 'btn-danger' : 'btn-primary'}`; }\n"
    "  const nw = document.getElementById('m-ai-new'); if (nw) nw.disabled = AI.busy || !AI.log.length;\n")
R("redo(false); document.getElementById('m-ai-ask')?.focus(); };", "redo(false); aimKeySync(); document.getElementById('m-ai-ask')?.focus(); };")
R("AI.bc.postMessage('key-clear'); } catch {} redo(false); showToast(", "AI.bc.postMessage('key-clear'); } catch {} redo(false); aimKeySync(); showToast(")
R("if (!r || r.kind !== 'ok') return; const mode = document.getElementById('m-ai-mode')?.value || 'new'; AI.log.push(",
  "if (!r || r.kind !== 'ok') return; const mode = document.getElementById('m-ai-mode')?.value || 'new', w = aiApplyWarn(r, mode); if (w) { showToast(w, 'warning'); ap.textContent = r.sure ? '還是取代' : '套用'; return; } AI.log.push(")
R("AI.last = null; scrApply(r.res, mode); closeModal(); };", "AI.last = null; scrApply(r.res, mode); AI.itemId = getCurrentItem()?.id ?? AI.itemId; aimReact('done'); aimNote(); aiPaint(); aiPaintResult(); };")
R("if (!key) { showToast('請先貼上 API 金鑰', 'warning'); document.getElementById('m-ai-key')?.focus(); return; }\n  const cfg = aiCfg(), item = getCurrentItem();",
  "if (!key) { showToast('請先貼上 API 金鑰', 'warning'); aimKeySync(); document.getElementById('m-ai-key')?.focus(); return; }\n  const cfg = aiCfg(), item = getCurrentItem(), forId = item ? item.id : null, forSig = item ? aiSig(item) : '';")
R("AI.busy = true; AI.cancel = false; AI.last = null; AI.live = '';", "AI.busy = true; AI.cancel = false; AI.last = null; AI.live = ''; AI.unread = ''; AIM.react = '';")
R("if (r.kind === 'ok' || r.kind === 'bad') AI.last = r;",
  "if (r.kind === 'ok' || r.kind === 'bad') AI.last = { ...r, forId, forSig };\n"
  "  if (!(r.kind === 'error' && AI.cancel)) { const st = r.kind === 'ok' || r.kind === 'talk' ? 'done' : 'error'; if (!AI.open) AI.unread = st; aimReact(st); }")
R("const ta = AI.open && document.getElementById('m-ai-ask'); if (ta && !ta.value.trim()) ta.value = ask; }", "const ta = document.getElementById('m-ai-ask'); if (ta && !ta.value.trim()) ta.value = ask; }")
R("  if (!AI.open) return r;\n  if (r.kind === 'ok') document", "  if (!AI.open || !document.activeElement?.closest?.('#aim-panel')) return r; /* 使用者已經在操作 3D：不搶焦點 */\n  if (r.kind === 'ok') document")
R("return `Ctrl＋Enter 送出。送出時會傳給 Anthropic：", "return `送出時會傳給 Anthropic：")
CUT("function openAiRun() {", "(() => {\n  if (!aiEnabled()) return; const pb", "function openAiRun() { closeAllDropdowns(); aimOpen(true); }\n")
R("id=\"btn-ai-run\">用一句話叫 AI 做…</button>');\n  document.getElementById('btn-ai-run').onclick = openAiRun;", "id=\"btn-ai-run\">問 Claude 娘（AI）…</button>');\n  document.getElementById('btn-ai-run').onclick = openAiRun; setTimeout(aimInit, 0);")

# ---- 樣式與程式 ----
i = s.rindex('</style>', 0, s.index('<script type="module">'))
s = s[:i] + rd('aim.css') + s[i:]
js = rd('aim.js'); assert js.count('__FRAMES__') == 1 and js.count('__FULL__') == 1
pic = lambda n: json.dumps(json.loads(rd(n)), separators=(',\n', ':'))
# 接在 120 系列最後一段後面（120C、120D、之後的 120E… 都可以，不綁死是哪一段）
m = re.findall(r"/\* ── 120[A-Z] end ── \*/\n</script>", s)
if len(m) != 1: print('end marker count', len(m)); sys.exit(1)
R(m[0], m[0][:-len('</script>')] + js.replace('__FRAMES__', pic('claude.json')).replace('__FULL__', pic('claude-full.json')) + "/* ── 121A end ── */\n</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post121A ok')
