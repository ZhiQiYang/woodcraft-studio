// 119B 靜態檢查（照 t118I、t118K 的寫法：不開瀏覽器，直接讀 HTML 用字串／正規式驗）
// 用法（scratchpad 資料夾）：HTML=build2/work-item-editor.html node rv119/B/t119B_static.mjs
// 同一組檢查也對「修改前」的兩份 HTML 跑（rv119/B/pre118.html＝854d863＋post118A–L；pre119A.html＝再加 post119A），每一項在舊版上都要失敗
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
const rd = (p) => fs.readFileSync(/^[A-Za-z]:|^\//.test(p) ? p : SP + p, 'utf8').replace(/\r/g, '');
const NOW = rd(process.env.HTML || 'build2/work-item-editor.html'), OLD = [['pre118', rd('rv119/B/pre118.html')], ['pre119A', rd('rv119/B/pre119A.html')]];
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const lineOf = (H, needle) => H.split('\n').find(l => l.includes(needle)) || '';
const between = (H, a, b) => { const i = H.indexOf(a); if (i < 0) return ''; const j = H.indexOf(b, i + a.length); return j < 0 ? '' : H.slice(i, j); };
const css = (H) => H.slice(0, H.indexOf('<script type="importmap">'));
const CK = [
  ['工具列按鈕 data-pal="datum"（aria-label、data-tip）', H => /data-pal="datum" data-tip="基準面／雷射：打一個水平或直立的面，在料上彈墨線" aria-label="基準面／雷射"/.test(H)],
  ['MENUS.more 有「基準面／雷射」', H => lineOf(H, 'const MENUS = {').includes("['基準面／雷射', P('datum')")],
  ['PH_MORE「標註」組在「參考線」後面有「基準面」', H => /\['參考線', P\('guide'\)\], \['基準面', P\('datum'\)/.test(lineOf(H, 'const PH_MORE = ['))],
  ['第 101 段 list() 含 datumPanel', H => lineOf(H, "const list = () => [modalBackdrop.classList.contains('open')").includes('datumPanel')],
  ['第 101 段 all 含 datumPanel', H => lineOf(H, 'const all = [modalDialog, noteEditor, tbar').includes('datumPanel')],
  ['CSS 998 的 :has() 讓位清單含 #datum-panel', H => /:has\([^)]*#guide-panel\.as-sheet[^)]*#datum-panel\.as-sheet[^)]*\)/.test(css(H))],
  ['#datum-panel 樣式（照 guide-panel）', H => /#datum-panel\{position:absolute;[^}]*display:none;flex-direction:column/.test(css(H))],
  ['typingDist 的條件含 DT（dtTyping）', H => /function typingDist\(\) \{[\s\S]{0,200}dtTyping\(\)\);/.test(H) && /function dtTyping\(\) \{\n  return !!\(DT && DT\.on/.test(H)],
  ['5313（Esc 讓路）的 return 條件含 dtBusy()', H => H.includes('if (cp || st || ghost || relMode || bodyDrag?.on || palFlyOpen || dtBusy()) return;')],
  ['KEY_SHEET 新群組「基準面／雷射」有 L', H => /KEY_SHEET\.push\(\['基準面／雷射', \[\['L', /.test(H)],
  ['KEY_SHEET 推完重算 innerHTML', H => /KEY_SHEET\.push\(\['基準面／雷射'[^\n]*\n\s*keySheet\.innerHTML = /.test(H)],
  ['Ctrl K 有「基準面／雷射」項目（run: dtStart）', H => /label: '基準面／雷射', sub: '打水平線、垂直線，在料上彈墨線（L）', kw: '基準面 雷射 水平儀 墨線 墨斗 彈線[^']*', run: dtStart/.test(H)],
  ['L 鍵在主處理器、排在 skOn() 與視窗開著的讓路之後', H => { const b = between(H, "window.addEventListener('keydown', (e) => {\n  if (keySheet.classList.contains('open'))", '}, true);'), i = b.indexOf("else if (k === 'l') { stop(); dtToggle(); }"); return i > 0 && b.indexOf('ghost || skOn()') < i && b.indexOf("modalBackdrop.classList.contains('open') || cmdk.classList.contains('open')) return;") < i && b.indexOf('if (!s3) ') < i; }],
  ['按別的工具就結束（7388 清單含 dtEnd）', H => /if \(DT\.on && !\['datum', 'guide'\]\.includes\(b\.dataset\.pal\)\) dtEnd\(\);/.test(H) || /if \(DT\.on && b\.dataset\.pal !== 'datum' && \(b\.dataset\.pal !== 'guide' \|\| PHONE_MQ\.matches\)\) dtEnd\(\);/.test(H)],
  ['toSelectTool 包一層呼叫 dtEnd', H => H.includes('toSelectTool = function () { dtEnd(); return _ts(); };')],
  ['modeNow 包一層（dtModeNow）', H => H.includes('modeNow = function () { const r = dtModeNow(DT); return r || _mn(); };')],
  ['buildEditScene 包一層呼叫 dtSync', H => /buildEditScene = function \(\.\.\.a\) \{ const r = _b\(\.\.\.a\); try \{ dtSync\(\); \}/.test(H)],
  ['tbView／touchTap／tbVal／editTap 各包一層', H => ['tbView = function () { if (DT.on && byTouch()', 'touchTap = function (e) { if (DT.on &&', 'tbVal = function (k, v) { if (DT.on &&', 'editTap = function (e) { if (DT.on &&'].every(x => H.includes(x))],
  ['syncAnno 強制開標註的條件含 DT.on', H => /if \(s3 && !annoVisible && \(\['fastener', 'note', 'dim'\]\.includes\(appState\.assemblyTool\) \|\| \(typeof DT === 'object' && DT\.on\)\)\)/.test(H)],
  ['拖料（bodyDrag）在工具開著時讓路', H => H.includes("appState.assemblyTool !== 'translate' || relMode || ghost || (typeof DT === 'object' && DT.on) || transformControls.axis")],
  ['狀態與面板元素在第 91、101 段之前建立', H => { const a = H.indexOf("const datumPanel = document.createElement('div'); datumPanel.id = 'datum-panel';"), b = H.indexOf('/* ── 91. 工具列'), c = H.indexOf('/* ── 101. 直式手機'); return a > 0 && a < b && b < c && H.indexOf('var DT = {') > 0 && H.indexOf('var DT = {') < b; }],
  ['候選段查找 dtPick 是頂層函式（給下一段）', H => /\nfunction dtPick\(e, tol(, only)?\) \{\n/.test(H) && /\nfunction dtCands\(list, x, y, tol\) \{\n/.test(H) && /\nfunction dtScrSeg\(/.test(H) && /\nfunction dtRaySeg\(/.test(H)],
  ['面板文字（標題、副標、新增列、空清單、底部兩行）', H => ['<strong>基準面／雷射</strong><span class="row-sub">點線一下＝彈墨線</span>', '直立・前後向（X）', '直立・左右向（Z）', 'data-dt="face">點一個面<', '還沒有基準面。先按上面的『水平』試試看。', '已彈的墨線不會跟著基準面移動<br>刪除基準面，已彈的墨線會留著', "'全部隱藏' : '全部顯示'", "`照到 ${n} 個` : '沒碰到任何東西'"].every(x => H.includes(x))],
  ['狀態條文字（待命、點表面、偏移、放雷射）', H => ["['rel', '基準面／雷射', '點線一下就彈墨線']", "['rel', '基準面', '點一個面（料、板、牆都可以）']", "['rel', '基準面', '往外偏移幾 mm？Enter 確定（負數＝往裡面）']", "['rel', '雷射', '點一下放雷射的位置']"].every(x => H.includes(x))],
  ['復原標籤', H => ['新增基準面', '修改基準面', '刪除基準面', '隱藏基準面', '顯示基準面', '切換雷射', '移動雷射'].every(x => H.includes(`'${x}'`))],
  ['手機小條：±、［基準面｜雷射］、取消／確定', H => H.includes("mm(tbNum('dtv', fv[0]))") && H.includes('data-tb="dtmode" data-n="1"') && H.includes('data-tb="dtend">取消</button><button type="button" class="pri" data-tb="dtok">確定</button>') && H.includes('雷射位置：點畫布上要放的地方')],
  ['手機面板按鈕至少 44px', H => /body\.phone-ui #datum-panel \.btn,[^{]*\{min-height:44px;min-width:44px\}/.test(css(H))],
  ['上限提示', H => H.includes("'基準面最多 50 個'")],
];
CK.forEach(([m, f]) => ok(f(NOW), m));
OLD.forEach(([n, H]) => CK.forEach(([m, f]) => ok(!f(H), `${n} 上應該失敗：${m}`)));
// 模組語法：抽出 <script type="module"> 給 node --check（rebuild 也會跑，這裡再保險一次）
{ const m = /<script type="module">([\s\S]*?)<\/script>/.exec(NOW); const tmp = SP + 'rv119/B/_chk_mod.mjs'; fs.writeFileSync(tmp, m ? m[1] : ''); const { execFileSync } = await import('child_process'); let good = true; try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); } catch (e) { good = false; console.log(String(e.stderr || e).slice(0, 400)); } try { fs.unlinkSync(tmp); } catch {} ok(!!m && good, 'module 語法 node --check'); }
console.log(`t119B_static pass ${P} fail ${F}`);
