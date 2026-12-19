# 121D 只接 Claude 娘的稿件審查。保留手動劇本、建房間、骨架與吊筋操作。
from pathlib import Path
import sys

p = Path(sys.argv[1])
s = p.read_text(encoding='utf-8')
here = Path(__file__).resolve().parent / 'mascot'


def R(old, new):
    global s
    if s.count(old) != 1:
        sys.exit(f'121D expected exactly one anchor: {old[:85]}')
    s = s.replace(old, new)


# 人工複製給其他 AI 仍用原始 v1 文件。對話系統提示詞只把 v1 當備用格式。
R('const SCRIPT_SPEC = `', 'const SCRIPT_MANUAL = `')
R('return `${SCRIPT_SPEC}', 'return `${SCRIPT_MANUAL}')
R('const AI_RULES = ', '''const SCRIPT_SPEC = SCRIPT_MANUAL
  .replace(/^.*?\\n/, '【備用格式】以下規則只在「施工方案」不足、需要逐件描述工項時適用。一般需求依後面的接案規則處理。\\n')
  .replace('天花板、壁掛這類工項，請用「在地面組裝」的姿勢描述。','安裝高度須符合使用者意圖，禁止挪到地面避開檢查。');
const AI_RULES = ''')
R('接著輸出整份劇本 JSON', '接著只輸出一份完整的施工方案或備用劇本 JSON')
R("function aiIssues(it) { try { return [...computeCuttingPlan(it).issues.map(String), ...computeStructureIssues(it).map(x => `步驟 ${x.step + 1}「${it.assemblySteps[x.step]?.title || ''}」：${x.text}`)]; } catch { return []; } }",
  "function aiIssues(it) { return aiInspect(it).messages; }")

# 一般建房間與明確指定的示範房用同一組六面尺寸。
start = s.index("  if (on('floor')) parts.push(", s.index('function buildRoom()'))
end = s.index("  if (!parts.length)", start)
parts = s[start:end]
R(parts, '  parts.push(...aiRoomParts(Wd, Dp, H, d, on));\n')
R('function buildRoom() {', 'function aiRoomParts(Wd, Dp, H, d, on) {\n  const parts = [];\n' + parts + '  return parts;\n}\nfunction buildRoom() {')

# 只有使用者明確在草稿按試排才執行，不動原工項、復原紀錄和目前步驟。
R('function hgrAdd(item, refs) {','function hgrAdd(item, refs, draft = false) {')
R("  pushUndoSnapshot('加吊筋');","  if (!draft) pushUndoSnapshot('加吊筋');")
R('if (ia < ih) { try { hgrBack', 'if (!draft && ia < ih) { try { hgrBack')
R('  saveLibraryToStorage();\n  const L = P.out.map(g => g.leg)', '  if (!draft) saveLibraryToStorage();\n  const L = P.out.map(g => g.leg)')
R('hgrAdd = function (item, refs) {\n  grpLoose', '''hgrAdd = function (item, refs, draft = false) {
  if (draft) {
    const loose = grpLoose, off = grpOff;
    try { return _ha(item, refs, true); }
    finally { grpLoose = loose; grpOff = off; }
  }
  grpLoose''')

# AI 預覽須在合併現場、同步供料後檢查。按下套用後再同步一次，直接提交同一份驗過的物件。
R('function scrApply(res, mode) {', 'function scrApply(res, mode, checked = null) {')
R('synced = scrFlushSync();\n  let it = res.item;', 'synced = checked ? checked.synced : scrFlushSync();\n  let it = checked ? checked.item : res.item;')
R("pushUndoSnapshot('套用 AI 劇本'); it = scrCarryOver(cur, it);", "pushUndoSnapshot('套用 AI 劇本'); if (!checked) it = scrCarryOver(cur, it);")
a = s.index("  if (r.kind === 'ok') { const iss = aiIssues(")
R(s[a:s.index("\n",a)], "  if (r.kind === 'ok') return aiCheckedPreview(r);")
a = s.index('  aiBindDraft();\n  const ap = ')
b = s.index('    const applied = getCurrentItem();',a)
R(s[a:b], '''  aiBindDraft();
  aiBindCheck();
  const ap = document.getElementById('m-ai-apply'); if (ap) ap.onclick = () => {
    const r = AI.last;
    if (!r || r.kind !== 'ok' || ap.disabled || AI.busy) return;
    const mode = document.getElementById('m-ai-mode')?.value || 'new';
    const synced = scrFlushSync(), w = aiApplyWarn(r, mode);
    if (w) { showToast(w, 'warning'); ap.textContent = r.sure ? '還是取代' : '套用'; return; }
    const checked = aiTarget(r.res, mode, getCurrentItem());
    if (checked.messages.length) { aiRefreshCheck(); return; }
    scrApply(r.res, mode, {...checked, synced});
    AI.log.push({ who: 'sys', text: mode === 'replace' ? '已套用：取代目前工項（可 Ctrl+Z 復原）' : '已套用：建立成新工項' });
    AI.last = null;
''')
R('const fx = document.getElementById(\'m-ai-fixiss\'); if (fx) fx.onclick = () => { const r = AI.last; if (!r || r.kind !== \'ok\') return; aiSend(',
  """const fx = document.getElementById('m-ai-fixiss'); if (fx) fx.onclick = () => {
    const r = AI.last; if (!r || r.kind !== 'ok' || fx.hidden || AI.busy) return;
    const c = aiTarget(r.res,document.getElementById('m-ai-mode')?.value || 'new',getCurrentItem());
    if (!c.item || !c.messages.length) return;
    aiSend(""")
R('${scriptCheckReport(r.res.item)}', '${aiPrivateReport(c.item)}')
R('${aiIssues(r.res.item).length}', '${c.messages.length}')
R('${scriptCheckReport(item)}\\n\\n${aiSiteText(item)}', '${aiPrivateReport(item)}\\n\\n${aiSiteText(item)}')
R('/* ── 121B end ── */', '/* ── 121B end ── */\n' + (here / 'finish.js').read_text(encoding='utf-8') + '\n/* ── 121D end ── */')
p.write_text(s, encoding='utf-8')
print('post121D ok')
