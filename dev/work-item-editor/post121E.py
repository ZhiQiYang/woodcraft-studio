# 121E 主動貼圖／選圖。只有本輪第一次請求帶圖，對話與自動修正維持純文字輸入。
from pathlib import Path
import sys

p = Path(sys.argv[1])
s = p.read_text(encoding='utf-8')
here = Path(__file__).resolve().parent / 'mascot'


def R(old, new):
    global s
    if s.count(old) != 1:
        sys.exit(f'121E expected exactly one anchor: {old[:85]}')
    s = s.replace(old, new)


R('/* ── 121D end ── */', '/* ── 121D end ── */\n' + (here / 'photos.js').read_text(encoding='utf-8') + '\n/* ── 121E end ── */')
R('SCRIPT_SPEC + AI_RULES + AI_DESIGN_RULES,', 'SCRIPT_SPEC + AI_RULES + AI_DESIGN_RULES + AI_PHOTO_RULES,')
R('async function aiSend(ask, shown, followUp)', 'async function aiSend(ask, shown, followUp, photos = [])')
R("const mine = { who: 'me', text: shown || ask };", """const mine = { who: 'me', text: (shown || ask) + (photos.length ? '〔附圖 '+photos.length+' 張〕' : '') };""")
R('function aiClient(key)', 'function aiClient(key, withImages = false)')
R('maxRetries: 2', 'maxRetries: withImages ? 0 : 2')
R('const client = await aiClient(key);', 'const client = await aiClient(key, !!photos.length);')
R('await aiRun({ client, model: cfg.model,', 'await aiRun({ client, photos, model: cfg.model,')
R('aiUserText(o.item, o.ask, o.withCur,', r"""aiUserText(o.item, o.ask + (o.photos?.length ? '\n〔本則原附 '+o.photos.length+' 張圖，後續僅保留文字〕' : ''), o.withCur,""")
R('o.client.beta.messages.stream(aiParams(o.model, AI.msgs))',
  'o.client.beta.messages.stream(aiParams(o.model, aiPhotoMessages(AI.msgs, fixes ? [] : o.photos)))')
R("nw.disabled = AI.busy || !AI.log.length;", "nw.disabled = AI.busy || (!AI.log.length && !AIM_PHOTOS.length);")
R(r"mine.text += '\n（沒有送達；已放回輸入框）';", r"mine.text += photos.length ? '\n（這次未完成，重試請重新附圖）' : '\n（這次未完成）';")
R('if (ta && !ta.value.trim()) ta.value = ask;', 'if (ta && !ta.value.trim() && ask !== AI_IMAGE_ONLY) ta.value = ask;')
R('你的要求，以及這段對話先前的內容；每次都會用到你的 API 額度。', '你的要求與之前的文字對話。只傳本次手動附上的圖片，不自動附帶工項圖面。每次送出都會使用 API 額度。')
p.write_text(s, encoding='utf-8')
print('post121E ok')
