# 121F Claude 娘的模型可以切換（使用者：「準備 5.6 試用版」）。平常仍用 Sonnet 5.5，「設定」裡可改 Sonnet 5.6（試用）。
#   - 價格同 5.5（2026-12-22 查官方價目表）；effort 照舊寫明 medium；不設備援模型（🔒 121A）。
#   - 附過圖的對話，後續回合不重送圖片（🔒 121E）＝改了舊訊息；5.6 預設會回 400，所以改請 API 略過接不上的思考內容。
from pathlib import Path
import sys

p = Path(sys.argv[1])
s = p.read_text(encoding='utf-8')


def R(old, new):
    global s
    if s.count(old) != 1:
        sys.exit(f'121F expected exactly one anchor ({s.count(old)}): {old[:85]}')
    s = s.replace(old, new)


# 模型表與設定
R("/* 🔒 121A 只用這個模型；Sonnet 5.6 出來後先測過，再改這裡和下面兩張表 */", "/* 平常用的模型。121F：5.6 只在「設定」裡手動選；試過沒問題、使用者同意後再改這裡 */")
R("const AI_MODELS = { 'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5', inp: 2, out: 10, cr: 0.1, cw: 2.5 } };",
  "const AI_MODELS = { 'claude-sonnet-5-5': { label: 'Claude Sonnet 5.5', opt: 'Sonnet 5.5（平常用）' }, 'claude-sonnet-5-6': { label: 'Claude Sonnet 5.6', opt: 'Sonnet 5.6（試用）' } };")
R("'claude-sonnet-5-5': [2, 10, 0.1, 2.5],", "'claude-sonnet-5-5': [2, 10, 0.1, 2.5], 'claude-sonnet-5-6': [2, 10, 0.1, 2.5],")
R("return { model: AI_MODEL, withCur:", "return { model: Object.hasOwn(AI_MODELS, c.model) ? c.model : AI_MODEL, withCur:")

# 請求：附過圖的對話
R("🔒 121A 不設備援模型（只用 Sonnet 5.5，拒答就直接告訴使用者） */",
  "🔒 121A 不設備援模型（拒答就直接告訴使用者）。\n"
  "   121F：AI.photo＝這段對話附過圖。之後的請求不再帶圖（🔒 121E），前文和當時不同，那時的思考內容就接不上；不說明的話 Sonnet 5.6 會回 400，所以請 API 略過接不上的部分 */")
R("  return { model, max_tokens: 64000, thinking: { type: 'adaptive' }, output_config: { effort: 'medium' }, cache_control: { type: 'ephemeral' }, system: aiSystem(), messages: msgs };",
  "  const q = { model, max_tokens: 64000, thinking: { type: 'adaptive' }, output_config: { effort: 'medium' }, cache_control: { type: 'ephemeral' }, system: aiSystem(), messages: msgs };\n"
  "  if (AI.photo) { q.thinking.block_binding = { prefix_mismatch_behavior: 'drop_block' }; q.betas = ['thinking-binding-controls-2026-08-01']; }\n"
  "  return q;")
R("    AI.msgs.push({ role: 'assistant', content: aiEcho(msg.content) }); if (sig) AI.sentSig = sig;",
  "    AI.msgs.push({ role: 'assistant', content: aiEcho(msg.content) }); if (sig) AI.sentSig = sig; if (o.photos?.length) AI.photo = true;")
R("AI.usd = 0; AI.tok = 0; AI.itemId = null; AI.sentSig = '';", "AI.usd = 0; AI.tok = 0; AI.turn = null; AI.photo = false; AI.itemId = null; AI.sentSig = '';")
R("sentSig: '', unread: '' };", "sentSig: '', unread: '', photo: false, turn: null };")
R("  if (is('RateLimitError')) return", "  if (is('NotFoundError')) return `這把金鑰目前不能用選的模型（404），請到「設定」換另一個模型再試：${e.message}`;\n  if (is('RateLimitError')) return")

# 每一則用了哪個模型、多久、多少錢（比較兩個模型用；含自動修正的次數）
R("  const t0 = Date.now(), liveNow = () =>", "  const t0 = Date.now(), used = [AI.usd, AI.tok], liveNow = () =>")
R("  clearInterval(AI.tick); AI.busy = false; AI.live = ''; AI.liveText = '';\n",
  "  clearInterval(AI.tick); AI.busy = false; AI.live = ''; AI.liveText = '';\n"
  "  if (AI.tok > used[1]) AI.turn = { model: cfg.model, sec: Math.round((Date.now() - t0) / 1000), usd: AI.usd - used[0], tok: AI.tok - used[1] };\n")
R("  const ft = document.getElementById('m-ai-foot'); if (ft) ft.textContent = AI.tok ? `這次",
  "  const ft = document.getElementById('m-ai-foot'), tn = AI.turn; if (ft) ft.textContent = AI.tok ? `${tn ? `上一則：${AI_MODELS[tn.model].label}，${tn.sec} 秒，約 ${Math.round(tn.tok / 100) / 10}k token、US$${tn.usd.toFixed(3)}。` : ''}這次")

# 設定裡的選單、下方說明
R("<div id=\"m-ai-keybox\"></div><label><input type=\"checkbox\" id=\"m-ai-cur\"",
  "<div id=\"m-ai-keybox\"></div><label>模型<select class=\"input\" id=\"m-ai-model\" style=\"width:auto;flex:1;min-width:0;\">${Object.entries(AI_MODELS).map(([k, m]) => `<option value=\"${k}\"${k === cfg.model ? ' selected' : ''}>${m.opt}</option>`).join('')}</select></label><label><input type=\"checkbox\" id=\"m-ai-cur\"")
R("使用 ${AI_MODELS[AI_MODEL].label}，非官方產品。", "使用 <span id=\"aim-model\">${AI_MODELS[cfg.model].label}</span>，非官方產品。")
R("  $('aim-show').onchange =",
  "  $('m-ai-model').onchange = (e) => { aiCfgSave({ model: e.target.value }); const m = AI_MODELS[aiCfg().model].label; $('aim-model').textContent = m; showToast(AI.busy ? `下一則開始用 ${m}` : AI.msgs.length ? `改用 ${m}。要比較兩個模型，請先按「新對話」` : `改用 ${m}`); };\n"
  "  $('aim-show').onchange =")
R("/* ── 121E end ── */", "/* ── 121E end ── */\n/* ── 121F end ── */")
p.write_text(s, encoding='utf-8')
print('post121F ok')
