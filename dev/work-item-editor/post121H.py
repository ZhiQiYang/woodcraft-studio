# 121H 變身：Claude 娘 ⇄ GPT 娘（使用者 2026-12-26：「變身成 ChatGPT 的AI娘 然後 調用的對應到ChatGPT 送的點數」；方案是 Pro 或 Business）
#   - 對話面板多一顆「變身」。名字、圖、模型、金鑰一起換；兩邊的對話、費用、草稿各自保留，不互傳。
#   - GPT 娘用 GPT-6.2 Sol（單價和 Sonnet 5.5 相同），OpenAI Responses API，瀏覽器直接呼叫、用使用者自己的金鑰。
#     ChatGPT Pro／Business 每月送的 API 額度會先扣（要先領取；金鑰要在領取時選的組織建立）。
#   - Claude 娘的請求內容、金鑰存放位置、預設模型（Sonnet 5.5）都沒變。
#   - 程式在 mascot/gpt.js；圖還沒來，先用畫的圖示（有 mascot/gpt.json＋gpt-full.json 就自動改用）。
from pathlib import Path
import json
import sys

p = Path(sys.argv[1])
s = p.read_text(encoding='utf-8')
M = Path(__file__).resolve().parent / 'mascot'


def R(old, new, n=1):
    global s
    if s.count(old) != n:
        sys.exit(f'121H expected {n} anchor(s) ({s.count(old)}): {old[:85]}')
    s = s.replace(old, new)


# ---- 兩邊的資料 ----
R("'claude-sonnet-5-6': { label: 'Claude Sonnet 5.6', opt: 'Sonnet 5.6（試用）' } };",
  "'claude-sonnet-5-6': { label: 'Claude Sonnet 5.6', opt: 'Sonnet 5.6（試用）' }, 'gpt-6.2-sol': { who: 'gpt', label: 'GPT-6.2 Sol', opt: 'GPT-6.2 Sol' } };")
R("'claude-sonnet-5': [2, 10, 0.2, 2.5] };",
  "'claude-sonnet-5': [2, 10, 0.2, 2.5], 'gpt-6.2-sol': [2, 10, 0.1, 2.5] };\n"
  "/* 121H 兩個角色：各自的名字、公司、金鑰存放位置（claude 沿用舊的）、預設模型、說明文字。other＝對方公司的金鑰樣子，貼錯邊就不存 */\n"
  "const AI_GPT_URL = 'https://api.openai.com/v1/responses';\n"
  "const AI_WHO = {\n"
  "  claude: { name: 'Claude 娘', co: 'Anthropic', api: 'Claude', ls: AI_KEY_LS, model: AI_MODEL, cfg: 'model', bill: 'Claude Console', hint: 'sk-ant-…', looks: /^sk-ant-/, other: /^sk-(proj|svcacct|admin)-/, clear: 'key-clear', where: '金鑰在 platform.claude.com 的 API Keys 建立。' },\n"
  "  gpt: { name: 'GPT 娘', co: 'OpenAI', api: 'OpenAI', ls: 'work_item_editor_ai_key_gpt', model: 'gpt-6.2-sol', cfg: 'gptModel', bill: 'OpenAI Platform', hint: 'sk-proj-…', looks: /^sk-/, other: /^sk-ant-/, clear: 'key-clear-gpt', where: '金鑰在 platform.openai.com 的 API keys 建立。要用 ChatGPT Pro／Business 每月送的額度：先在 ChatGPT 的「設定 → 帳單」領取，再到領取時選的那個組織建立金鑰。' },\n"
  "};\n"
  "function aiWho() { return AI.who || (AI.who = aiCfgRaw().who === 'gpt' ? 'gpt' : 'claude'); }\n"
  "const aiW = () => AI_WHO[aiWho()], aiSideOf = (m) => AI_MODELS[m].who || 'claude';\n"
  "const aiModelOpts = (cfg) => Object.entries(AI_MODELS).filter(([k]) => aiSideOf(k) === cfg.who).map(([k, m]) => `<option value=\"${k}\"${k === cfg.model ? ' selected' : ''}>${m.opt}</option>`).join('');")
R("sentSig: '', unread: '', photo: false, turn: null };", "sentSig: '', unread: '', photo: false, turn: null, who: '' };")

# ---- 金鑰、設定：跟著目前這一邊 ----
R("try { return localStorage.getItem(AI_KEY_LS) || ''; }", "try { return localStorage.getItem(aiW().ls) || ''; }")
R("if (k && remember) localStorage.setItem(AI_KEY_LS, k); else localStorage.removeItem(AI_KEY_LS);", "if (k && remember) localStorage.setItem(aiW().ls, k); else localStorage.removeItem(aiW().ls);")
R("return !!localStorage.getItem(AI_KEY_LS);", "return !!localStorage.getItem(aiW().ls);")
i, j = s.index("function aiCfg() {"), s.index("function aiSystem()")
assert 0 < j - i < 900
s = s[:i] + """function aiCfgRaw() { try { return JSON.parse(localStorage.getItem(AI_CFG_LS) || '{}') || {}; } catch { return {}; } }
function aiCfg() { const c = aiCfgRaw(), who = aiWho(), W = AI_WHO[who], m = c[W.cfg]; return { who, model: Object.hasOwn(AI_MODELS, m) && aiSideOf(m) === who ? m : W.model, withCur: c.withCur !== false, fab: c.fab !== false }; }
function aiCfgSave({ model, ...p }) { if (model !== undefined) p[aiW().cfg] = model; try { localStorage.setItem(AI_CFG_LS, JSON.stringify({ ...aiCfgRaw(), ...p })); } catch {} }
""" + s[j:]

# ---- 說明書：GPT 娘用同一份，只換名字 ----
R("[{ type: 'text', text: SCRIPT_SPEC + AI_RULES + AI_DESIGN_RULES + AI_PHOTO_RULES + AI_GUIDE, cache_control",
  "[{ type: 'text', text: (SCRIPT_SPEC + AI_RULES + AI_DESIGN_RULES + AI_PHOTO_RULES + AI_GUIDE).replaceAll('Claude 娘', aiW().name), cache_control")
R("「新對話」重新開始。草稿按「套用」前", "「新對話」重新開始；「變身」可以換成另一位助手（Claude、GPT 各用各的金鑰和額度，對話分開）。草稿按「套用」前")

# ---- 請求、錯誤 ----
R("function aiParams(model, msgs) {\n", "function aiParams(model, msgs) {\n  if (aiSideOf(model) === 'gpt') return aiGptParams(model, msgs);\n")
R("  if (AI.makeClient) return AI.makeClient(key);\n", "  if (AI.makeClient) return AI.makeClient(key);\n  if (aiWho() === 'gpt') return aiGptClient(key, withImages ? 0 : 2);\n")
R("function aiErrText(e) {\n", "function aiErrText(e) {\n  if (e && e.gpt) return aiGptErr(e.gpt);\n")

# ---- 面板文字 ----
R("（實際以 Claude Console 帳單為準）", "（實際以 ${aiW().bill} 帳單為準）")
R("API 金鑰（sk-ant-…）\"", "API 金鑰（${aiW().hint}）\"")
R("金鑰在 platform.claude.com 的 API Keys 建立。只存在這個瀏覽器，送出時直接傳給 Claude API；", "${aiW().where}只存在這個瀏覽器，送出時直接傳給 ${aiW().api} API；")
R("if (!/^sk-ant-/.test(k)) showToast('這看起來不像 Claude 的 API 金鑰（通常以 sk-ant- 開頭），還是先存起來', 'warning');",
  "const W = aiW(); if (W.other.test(k)) { showToast(`這是另一家的金鑰，沒有存。${W.name}要用 ${W.co} 的金鑰（${W.hint}）`, 'warning'); inp.select(); return; } if (!W.looks.test(k)) showToast(`這看起來不像 ${W.api} 的 API 金鑰（通常以 ${W.hint.slice(0, -1)} 開頭），還是先存起來`, 'warning');")
R("AI.bc.postMessage('key-clear');", "AI.bc.postMessage(aiW().clear);")
R("showToast('已清除這個瀏覽器裡的 API 金鑰（其他開著的編輯器分頁也一起清掉）');", "showToast(`已清除這個瀏覽器裡 ${aiW().api} 的 API 金鑰（其他開著的編輯器分頁也一起清掉）`);")
R("if (e.data !== 'key-clear') return; AI.keyMem = ''; const box",
  "const w = Object.keys(AI_WHO).find(k => AI_WHO[k].clear === e.data); if (!w) return; if (w !== aiWho()) { if (AI_SIDE[w]) AI_SIDE[w].keyMem = ''; return; } AI.keyMem = ''; const box")
R("return `送出時會傳給 Anthropic：", "return `送出時會傳給 ${aiW().co}：")
R("id=\"btn-ai-run\">問 Claude 娘（AI）…</button>');", "id=\"btn-ai-run\">問 ' + aiW().name + '（AI）…</button>');")
R("' 張圖傳給 Claude，會使用額度。", "' 張圖傳給 '+aiW().api+'，會使用額度。")
R("  const nw = document.getElementById('m-ai-new'); if (nw)", "  const mb = document.getElementById('aim-morph'); if (mb) mb.disabled = AI.busy;\n  const nw = document.getElementById('m-ai-new'); if (nw)")

# ---- 角色 ----
i = s.index("function aimInit() {")
h, t = s[:i], s[i:]
n = t.count("AIM_CHAR.name")
assert n == 4, n
s = h.replace("${AIM_CHAR.name}", "${aiW().name}") + t.replace("${AIM_CHAR.name}", "${aiW().name}")
assert s.count("AIM_CHAR.name") == 0
R("Object.entries(box.matches('.aim-full') ? AIM_CHAR.full : AIM_CHAR.frames)", "Object.entries((aiWho() === 'gpt' ? AIM_GPT : AIM_CHAR)[box.matches('.aim-full') ? 'full' : 'frames'])")
R("im.src = 'data:image/webp;base64,' + v;", "im.src = v.startsWith('data:') ? v : 'data:image/webp;base64,' + v;")
R("${Object.entries(AI_MODELS).map(([k, m]) => `<option value=\"${k}\"${k === cfg.model ? ' selected' : ''}>${m.opt}</option>`).join('')}</select>", "${aiModelOpts(cfg)}</select>")
R("<button type=\"button\" class=\"btn btn-sm btn-ghost\" id=\"m-ai-new\">", "<button type=\"button\" class=\"btn btn-sm btn-ghost\" id=\"aim-morph\">變身</button><button type=\"button\" class=\"btn btn-sm btn-ghost\" id=\"m-ai-new\">")
R("  $('aim-show').onchange =", "  $('aim-morph').onclick = aimMorph; root.dataset.who = aiWho(); $('aim-morph').title = `變身成 ${AI_WHO[aiWho() === 'gpt' ? 'claude' : 'gpt'].name}`; $('aim-morph').setAttribute('aria-label', $('aim-morph').title);\n  $('aim-show').onchange =")
R("@keyframes aim-bob{", "@media (max-width:350px){.aim-hd .aim-pic{display:none}}\n#aim-root.morph .aim-pic{animation:aim-morph .5s ease-out}\n@keyframes aim-morph{0%{transform:scale(.2) rotate(-200deg);filter:brightness(2.2)}70%{transform:scale(1.12) rotate(8deg)}100%{transform:none}}\n@keyframes aim-bob{")

gj = (M / 'gpt.js').read_text(encoding='utf-8')
fr, fu = M / 'gpt.json', M / 'gpt-full.json'
gj = gj.replace('__GPT_FRAMES__', json.dumps(json.loads(fr.read_text('utf-8')), separators=(',', ':')) if fr.exists() else 'aimGptPics')
gj = gj.replace('__GPT_FULL__', json.dumps(json.loads(fu.read_text('utf-8')), separators=(',', ':')) if fu.exists() else 'aimGptPics')
R("/* ── 121G end ── */", "/* ── 121G end ── */\n" + gj + "/* ── 121H end ── */")
p.write_text(s, encoding='utf-8')
print('post121H ok')
