# 121B：Claude 娘的整份施工方案。共用 frameBuild 的排料與模數演算法。
# 草稿不寫入復原、選取、存檔，原本手動操作走原路。
from pathlib import Path
import sys

p = Path(sys.argv[1])
s = p.read_text(encoding='utf-8')
here = Path(__file__).resolve().parent / 'mascot'

def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        sys.exit(f'anchor count {n}: {old[:100]}')
    s = s.replace(old, new)

R('function frameBuild(o) {\n  const item = getCurrentItem(), ra =',
  'function frameBuild(o, draft = null) {\n  const item = draft || getCurrentItem(), ra =')
R("bad = m => { showToast(m, 'error'); return false; }; if (!ra || !rb",
  "bad = m => { if (draft) throw new Error(m); showToast(m, 'error'); return false; }; if (!ra || !rb")
R("nU0 = getHistory(item.id).undo.length, H0 = getHistory(item.id), u0 =",
  "H0 = draft ? { undo: [], redo: [] } : getHistory(item.id), nU0 = H0.undo.length, u0 =")
R("pushUndoSnapshot(st ? '依面材排骨架' : '用參數產生骨架');", "if (!draft) pushUndoSnapshot(st ? '依面材排骨架' : '用參數產生骨架');")
a = 'const sid = item.assemblySteps.some(x => x.id === appState.activeSubStepId) ? appState.activeSubStepId : item.assemblySteps[0].id, made = [], fxs = [];'
R(a, a.replace('sid = ', 'sid = draft ? draft.assemblySteps[0].id : '))
# 規則收尾抽成共用函式，草稿在互動式擺放、碰撞對話與儲存前返回。
a = "  if (pl.two === true) made.forEach(p => { p.two = 1; });"
b = "item.modRules.push(...rules);"
shared = s[s.index(a):s.index(b, s.index(a)) + len(b)]
R(shared, "  finishFrame();")
anchor = "  // 擺到現有東西旁邊、最低點落在地面"
R(anchor, "  function finishFrame() {\n" + shared + "\n  }\n"
  """  if (draft) {
    finishFrame();
    // 種子位置及板偏移各自進位會讓邊界多 0.1 mm，先算板中心再扣進位後的種子。
    const across = toW([1, 0, 0]).findIndex(x => Math.abs(x) > 0.99);
    rules.filter(r => r.sheet).forEach((r, i) => {
      const sc = scols[i], a = made.find(p => p.instanceId === r.first);
      r.sheet.off[across] = r1(toW([(sc.sx0 + sc.sx1) / 2, 0, 0])[across] - r1(a.pos[across]));
    });
    return { rules, spMiss };
  }
""" + anchor)
R('frameBuild = function (o, ...a) {\n  const it0', 'frameBuild = function (o, ...a) {\n  if (a[0]) return _fb117c.call(this, o, ...a);\n  const it0')
# 供料同步原本會清理畫面上的選取。預覽中的 instanceId 屬於另一個工項。
R('function reconcileSupply(item) {', 'function reconcileSupply(item, detached = false) {')
R("if (typeof applyModRules === 'function') applyModRules(item, msgs);", "if (typeof applyModRules === 'function') applyModRules(item, msgs, detached);")
R('function applyModRules(item, msgs) {','function applyModRules(item, msgs, detached = false) {')
R('function mrBlocks(item, r, msgs) {','function mrBlocks(item, r, msgs, detached = false) {')
R('forEach(r => mrBlocks(item, r, msgs));','forEach(r => mrBlocks(item, r, msgs, detached));')
for suffix in ('byId.has(o.id)', '!dead.has(o.id)'):
    a = "if (typeof appState !== 'undefined') appState.selectedObjs = appState.selectedObjs.filter(o => o.kind !== 'wood' || " + suffix
    R(a, a.replace('if (typeof', 'if (!detached && typeof'))

# 私有輸入，檔案選單的劇本 v1、公共匯入及存檔格式不變。
R('text: SCRIPT_SPEC + AI_RULES,', 'text: SCRIPT_SPEC + AI_RULES + AI_DESIGN_RULES,')
R('const j = scrExtractJson(text), res = j.ok ? scriptToItem(j.value)', 'const j = scrExtractJson(text), res = j.ok ? aiCompile(j.value, site)')
R("  const sig = o.withCur && o.item && !o.followUp", "  const site = o.followUp ? o.site : o.withCur ? aiRoom(o.item) : null;\n  const sig = o.withCur && o.item && !o.followUp")
R('return scrStringify(itemToScript(it)); } catch', 'return JSON.stringify([itemToScript(it), it.site, it.modRules, it.marks, it.datums]); } catch')
a = r'${scriptCheckReport(item)}\n\n' + chr(96) + ' : first'
R(a, a.replace(chr(96), '${aiSiteText(item)}' + chr(96)))
R("    if (res.ok) return { kind: 'ok', res, text };",
  """    if (res.question) {
      AI.msgs.push({role:'user',content:'編輯器缺少必要資料，先向我確認。'}, {role:'assistant',content:res.question});
      return {kind:'talk',text:res.question};
    }
    if (res.ok) return { kind: 'ok', res, text };""")
R("AI.last = null; scrApply(r.res, mode); AI.itemId =",
  """AI.last = null; scrApply(r.res, mode);
    const applied = getCurrentItem();
    AI.sentSig = '';
    AI.applied = r.res.design && applied ? { id:applied.id, sig:aiSig(applied), design:r.res.design } : null;
    AI.itemId =""")
R("AI.msgs = []; AI.log = []; AI.last = null;", "AI.msgs = []; AI.log = []; AI.last = null; AI.applied = null;")
R('目前工項的劇本與檢查報告、', '目前工項的劇本與檢查報告、房間淨尺寸與模數摘要（不含圖檔）、')
R("AI.busy = true; AI.cancel = false; AI.last = null;", "const prior = AI.last?.kind === 'ok' ? AI.last : null;\n  AI.busy = true; AI.cancel = false; AI.last = null;")
R('followUp: !!followUp, ask, onText:', 'followUp: !!followUp, site: prior?.res?.site, ask: aiDraftAsk(ask, prior), onText:')
R("if (r.kind === 'ok' || r.kind === 'bad') AI.last = { ...r, forId, forSig };",
  """if (r.kind === 'ok' || r.kind === 'bad') AI.last = { ...r, forId, forSig };
  if (prior && r.kind !== 'ok') {
    if (r.kind === 'bad') AI.log.push({ who: 'sys', text: r.res.errors.slice(0, 3).join('；') });
    AI.log.push({ who: 'sys', text: '這次沒有產生新草稿。下方保留的是上一版，還沒套用。' });
    AI.last = prior;
  }""")
R("return scrPreviewHtml(r.res, getCurrentItem()) +", "return aiDesignPreview(r.res) + scrPreviewHtml(r.res, getCurrentItem()) +")
R("const ap = document.getElementById('m-ai-apply'); if (ap)", "aiBindDraft();\n  const ap = document.getElementById('m-ai-apply'); if (ap)")
R("  if (r.kind === 'ok') document.getElementById('m-ai-apply')?.focus();",
  "  if (r.kind === 'ok') document.getElementById('m-ai-result')?.scrollIntoView?.({ block: 'start' });")
R('/* ── 121A end ── */', '/* ── 121A end ── */\n' + (here / 'design.js').read_text(encoding='utf-8') + '\n/* ── 121B end ── */')
p.write_text(s, encoding='utf-8')
print('post121B ok')
