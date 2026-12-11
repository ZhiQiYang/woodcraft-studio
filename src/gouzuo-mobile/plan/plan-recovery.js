/* GZ-MOBILE:START plan-recovery — 平面清空、備份還原與分頁同步 */
/* ---------- 平面圖：清空、找回、別的分頁 ---------- */
const pconflict = (raw = lsGet(PKEY)) => note('tab-p', { text: '另一個分頁改過這張圖', btns: [['載入那份', ptheirs], ['用這份蓋過去', () => pforce(raw)]] });
function pput(np, raw, undo) { const picked = slActiveId != null ? [sel, selL] : null;
  if (picked) slQuiet(); pquiet(); if (undo) ppush(); plan = np; pLastRaw = raw; pRevN = pnum(np.rev) ? np.rev : 0; pdirty = false;
  clearTimeout(psaveT);
  if (plan.sections) scSyncPlan(); if (picked) { sel = picked[0]; selL = picked[1]; } const linked = slRefresh();
  psel = null; pdraw = null; if (ppad) closePad(); note('tab-p', null); if (page === 'plan') { prender(); psync();
    } else if (linked) fitHome(false); }
const pclean = () => !pdirty && !ptrace && (slActiveId == null || !slPending() && !mode && !g && (
  page !== 'sec' || sheet.style.display !== 'flex' && bar.style.display !== 'flex')) && (page !== 'plan' || !ppad && !pstart && pdraw ==
  null && !PG && sheet.style.display !== 'flex' && bar.style.display !== 'flex');
function pextSaved() { if (pRO) return; const cur = lsGet(PKEY); if (cur == null || cur === pLastRaw) return;
  const c = pcheck(pjson(cur)); if (!c) return;
  if (c.newer) return stReadOnly(PKEY, cur);
  if (!pclean()) return pconflict(cur); pput(c.plan, cur, true); toast('另一個分頁改過，已更新'); }
function ptheirs() { note('tab-p', null); const cur = lsGet(PKEY), c = pcheck(pjson(cur)); if (!c) return;
  if (c.newer) return stReadOnly(PKEY, cur);
  pkeepThen('換', plan, null, k => { pput(c.plan, cur, true); toast('換成另一個分頁的那份了。' + (k ? '這裡原本的那張可以從「存檔」→「找回」拿回來。' : ''), false, 5000);
    }, pconflict); }
function pforce(expected) {
  const o = stCheckOverwrite(PKEY, expected); if (!o) return;
  note('tab-p', null);
  pkeepThen('蓋過去', o, null, k => {
    pdirty = true;
    if (!psaveNow(expected)) return;
    toast('用這份蓋過去了。' + (k ? '另一份可以從「存檔」→「找回」拿回來。' : ''), false, 5000);
  }, () => pconflict(expected));
}
const pping = p => { const S = pstats(p.rooms); return (S.P + S.XP).toFixed(2); };
/* 幾間：跟合計那一行一樣，只數圍好的房間（隔間牆不算一間）；只有沒圍起來的就說幾間沒圍起來 */
const pnRooms = p => { const S = pstats(p.rooms), a = []; if (S.n) a.push(`${S.n} 間`); if (S.open.length) a.push(`${S.open.length} 間沒圍起來`);
  if (S.pending.length) a.push(`${S.pending.length} 間尺寸未填完`); if (p.outlineDraft) a.push('輪廓草稿'); return a.join('、') || '0 間'; };
function pClear() { showBar(`清空平面圖？（${pnRooms(plan)}，${pping(plan)} 坪${(plan.notes || []).length ? `、備註 ${plan.notes.length} 則` :
  ''}）剖面材料與 RC 樑柱會保留。`, [['清空', () => { hideBar(); pkeepThen('清空', plan, null, k => { ppush(); plan.rooms = []; delete plan.notes;
  delete plan.outlineDraft; psel = null; pdraw = null; pdone(k ? '清空了 · 選單「存檔」→「找回」可以拿回來' : '清空了。'); }); }, 'dan'], ['取消', hideBar]]); }
/* 找回：清空或換掉之前的那張，或讀不出來時另外留的原文 */
function prestoreCopy(np, what, sec, templates) { const sc = sec && scheck(JSON.parse(JSON.stringify(sec))), sOk = sc && !sc.newer;
  const go = (next = np, section = sOk ? sc : null) => { if (page !== 'plan') switchPage('plan'); pquiet(); ppush(); plan = next;
    psel = null; pdraw = null; if (ppad) closePad(); slRefresh();
    if (section) { slLegacyApply(section.st, true); fitHome(false); }
    pfitAll(false); pdone(`找回來了：${what}（${pnRooms(next)}）` + (section ? '，剖面也找回來了' : '') + (templates !== undefined ? '，我的範本已合併' : '')); };
  if (templates !== undefined) return mtIOImport(templates, '找回', () => sOk && !sEmpty() ? sCore() : null, ids => {
    const v = mtIORemap(np, sOk ? sc : null, ids); go(v.plan, v.sec); });
  pkeepThen('找回', plan, sOk && !sEmpty() ? sCore() : null, () => go()); }

/* GZ-MOBILE:END plan-recovery */
