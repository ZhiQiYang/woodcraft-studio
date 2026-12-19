// 119C 靜態檢查（照 t119B_static 的寫法：不開瀏覽器，直接讀 HTML 用字串／正規式驗）
// 用法（scratchpad 資料夾）：HTML=build2/work-item-editor.html node rv119/C/t119C_static.mjs
// 同一組檢查也對「修改前」的 HTML 跑（rv119/C/pre119B.html＝854d863＋post118A–L＋post119A＋post119B），每一項在舊版上都要失敗
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
const rd = (p) => fs.readFileSync(/^[A-Za-z]:|^\//.test(p) ? p : SP + p, 'utf8').replace(/\r/g, '');
const NOW = rd(process.env.HTML || 'build2/work-item-editor.html'), OLD = [['pre119B', rd('rv119/C/pre119B.html')]];
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, d); } };
const lastIdx = (H, s) => H.lastIndexOf(s);
/* 包裝層要在最外面：同名的「X = function」最後一個是 119C 的（在 119C 區段裡） */
const outer = (H, name, mark) => { const a = H.indexOf('/* ── 119C. 墨線'), i = lastIdx(H, name + ' = function'); return a > 0 && i > a && H.slice(i, i + 800).includes(mark); };
const CK = [
  ['populateNodeObjects 最外層呼叫 mkDraw（在 _pno69 之後）', H => outer(H, 'populateNodeObjects', 'mkDraw(g, item, key, opts)') && H.indexOf('const _pno69 = populateNodeObjects;') < lastIdx(H, 'populateNodeObjects = function')],
  ['墨線 Group：userData.mark、覆寫 updateMatrixWorld 跟著擁有者', H => H.includes("grp.userData = { mark: 1 };") && H.includes('grp.updateMatrixWorld = function () { this.matrixWorld.copy(ob.matrixWorld);') && H.includes('grp.updateWorldMatrix = function')],
  ['墨線子物件 raycast 關掉、frustumCulled=false；用 THREE.Line 不用 LineSegments', H => H.includes('grp.traverse(x => { x.raycast = () => {}; x.frustumCulled = false; });') && /const ln = new THREE\.Line\(/.test(H)],
  ['墨線顏色 #111827、變淡 #9a9ea8／0.45、細帶 polygonOffset(−4,−4)', H => H.includes('const col = dim ? 0x9a9ea8 : 0x111827, op = dim ? 0.45 : 1') && H.includes('polygonOffsetFactor: -4, polygonOffsetUnits: -4')],
  ['computeGroupBounds 排除 userData.mark', H => H.includes('if (!c.userData?.site && !c.userData?.guide && !c.userData?.mark) box.expandByObject(c);')],
  ['pushUndoSnapshot 最外層記姿態（mkCatch）', H => outer(H, 'pushUndoSnapshot', 'mkRecap()') && /function mkRecap\(\) \{ try \{ const it = getCurrentItem\(\); MK\.cap = mkCatch\(it\);/.test(H)],
  ['saveLibraryToStorage 最外層：先 mkSaveFix 再原本的存檔', H => outer(H, 'saveLibraryToStorage', 'r = mkSaveFix(); } catch (e) { console.error(e); } const v = _s.apply(this, a);')],
  ['mkSaveFix 順序：合併搬 stepId → 步驟不見了刪 → mkFix（mkRoomRemap→mkRebase→mkSweep）', H => /if \(MK\.merge\) mkStepMove\([\s\S]{0,300}mkStepDel\(it, lost\)[\s\S]{0,120}mkFix\(it,/.test(H)],
  ['performUndo／performRedo 清掉記下的姿態', H => H.includes('performUndo = function (...a) { MK.cap = null;') && H.includes('performRedo = function (...a) { MK.cap = null;')],
  ['刪料 toast 加「，連同上面的 N 條墨線」（deleteSelectedObjects 最外層）', H => outer(H, 'deleteSelectedObjects', 'MK.quiet') && H.includes('`${last[0]}，連同上面的 ${n} 條墨線`')],
  ['cloneMoved 最外層帶墨線（mkCopy）', H => outer(H, 'cloneMoved', 'mkCopy(item, P)')],
  ['合併步驟 subMergeDel109 包一層（MK.merge）', H => outer(H, 'subMergeDel109', 'MK.merge = { from: fromId, to: toId }')],
  ['標註開關 toast 含「墨線」', H => H.includes("'已顯示標註（固定點、備忘、尺寸、墨線）'")],
  ['dtIdleTap 接上彈線（mkIdleTap）', H => H.includes('function dtIdleTap(e) {\n  return mkIdleTap(e);\n}')],
  ['dtPick 的墨線只認可見步驟（mkVisSteps）', H => H.includes("const mvis = mkVisSteps(item, appState.activeSubStepId,") && H.includes('const s = mvis && mvis.has(m.stepId) ? DT.sMap.get(')],
  ['滑過提示接在 tipTick（typeof 防呆）', H => H.includes("if (typeof DT === 'object' && DT.on && typeof mkHover === 'function') return mkHover(e);")],
  ['Delete 刪滑鼠下的墨線（工具自己的 keydown）', H => H.includes("if (e.key === 'Delete' && DT.sub === 'idle' && DT.hov && DT.hov.k === 'mark') { stop(); return mkHovDel(); }")],
  ['Esc 先取消手機候選', H => H.includes("function dtEsc() { if (DT.sub === 'idle' && DT.cand) return mkCandSet(null);")],
  ['手機有候選時管理面板讓給小條', H => H.includes("!(byTouch() && (DT.sub !== 'idle' || DT.cand))")],
  ['手機小條：［取消］［彈線］、［刪除這條］［刪除這支料的全部］［取消］', H => H.includes('data-tb="dtcx">取消</button><button type="button" class="pri" data-tb="dtsnap">彈線</button>') && H.includes('data-tb="dtmd1">刪除這條</button>') && H.includes('`<button type="button" data-tb="dtmdall">刪除這${mkWhose(m.own.k)}的全部</button>`')],
  ['點墨線小選單（照 dimMenu）文字', H => H.includes("label: '刪除這條墨線', danger: true") && H.includes('`刪除這${mkWhose(m.own.k)}上全部墨線（${all.length}）`')],
  ['toast 文字（彈線、去重、上限、料變短、房間重建）', H => ['`已在『${s.name || \'物件\'}』${fn}彈線，料移動時墨線會跟著走`', "'這條已經彈過了'", "'墨線最多 3000 條'", '料變短，有 ${r.cut} 條墨線已不在料上，已移除（可復原）', '房間重建，牆上的 ${r.room} 條墨線已移到新牆'].every(x => H.includes(x))],
  ['復原標籤：彈墨線、刪除墨線', H => H.includes("pushUndoSnapshot('彈墨線')") && H.includes("pushUndoSnapshot('刪除墨線')")],
  ['純函式是頂層 function（h108 可抽）', H => ['mkVisSteps(item, key, showAll)', 'mkStepOf(item, own, act)', 'mkGeom(m, h, wid, lift, liftL)', 'mkFixMsg(r)', 'mkDraw(g, item, key, opts)', 'mkSnap(c)', 'mkDel(ids)', 'mkIdleTap(e)'].every(x => H.includes('\nfunction ' + x + ' {\n'))],
];
CK.forEach(([m, f]) => ok(f(NOW), m));
OLD.forEach(([tag, H]) => CK.forEach(([m, f]) => ok(!f(H), `［${tag} 應該失敗］` + m)));
ok(!/\/\/[^\n]*\n?/.test((NOW.split('/* ── 119C. 墨線')[1] || '').split('/* ── 119C end ── */')[0].replace(/https?:\/\//g, '').replace(/'[^'\n]*'|`[^`\n]*`/g, '')), '119C 區段沒有 // 註解');
console.log(`t119C_static pass ${P} fail ${F}`);
