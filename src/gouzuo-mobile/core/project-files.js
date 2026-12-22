/* GZ-MOBILE:START project-files — 專案匯出入與範本合併 */
/* ---------- 存成檔案、從檔案讀進來 ---------- */
const isLine = / Line\//.test(navigator.userAgent);
const LINE_TXT = '圖只存在 LINE 裡（跟 Safari 分開）。要留久一點：存成檔案，或用 Safari 打開';
const two = n => String(n).padStart(2, '0');
const pfname = (d, x) => `構作-平面-${x || ''}${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(
  d.getMinutes())}.json`;
const pdate = t => { if (!t) return '更早'; const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(
  d.getMinutes())}`; };
/* App 裡面的瀏覽器（LINE、FB、IG、微信…）多半不能下載：直接給複製 */
const inApp = () => { const u = navigator.userAgent; return / Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(u) ||
  /iPhone|iPad|iPod/.test(u) && !/Safari\//.test(u); };
/* ---------- 我的範本：存檔合併 ---------- */
/* 檔案與備份只帶內容，不把本機分頁同步用的 rev 帶去另一支手機。讀不出來不能假裝是空的。 */
function mtIOCurrent() { const r = mtRead(); if (!r.ok) return r; return { ok: true, bundle: r.store.entries.length ? {
  v: 1, entries: r.store.entries } : null }; }
function mtIOPrepare(bundle) { const n = mtNormalize(bundle); if (!n.ok) return n; const r = mtReadRaw(); if (!r.ok) return r;
  const names = new Set(r.store.entries.map(e => e.name)); return { ok: true, bundle: { v: 1, entries: n.store.entries },
    stamp: r.raw, conflicts: n.store.entries.filter(e => names.has(e.name)) }; }
/* 問同名的時候完全不寫入；備份完成後才合併，合併成功才讓圖面記復原、換內容。 */
function mtIOImport(bundle, verb, backupSec, done, choice = 'ask', stamp = null) { const q = mtIOPrepare(bundle);
  if (!q.ok) return toast('我的範本讀不進來：' + q.error);
  if (q.conflicts.length && (choice === 'ask' || stamp !== q.stamp)) { const names = q.conflicts.slice(0, 3).map(e => `「${e.name}」`).join(
    '、'), more = q.conflicts.length > 3 ? `等 ${q.conflicts.length} 個` : '';
    return showBar(`${choice !== 'ask' && stamp !== q.stamp ? '另一個分頁剛改過我的範本，請再確認一次。' : ''}我的範本已有同名的 ${names}${more}。覆蓋會換成檔案裡的內容；保留兩份會另取名稱。`, [
      ['覆蓋', () => { hideBar(); mtIOImport(q.bundle, verb, backupSec, done, 'overwrite', q.stamp); }, 'dan'],
      ['保留兩份', () => { hideBar(); mtIOImport(q.bundle, verb, backupSec, done, 'copy', q.stamp); }, 'pri'], ['取消', hideBar]]); }
  pkeepThen(verb, plan, backupSec(), () => { const fresh = mtReadRaw(); if (!fresh.ok) return toast('我的範本讀不進來：' + fresh.error);
    /* 留備份的空間不足提示也會等人操作；那段時間另一個分頁改過，就重新檢查同名選擇。 */
    if (fresh.raw !== q.stamp) return mtIOImport(q.bundle, verb, backupSec, done);
    const r = mtMerge(q.bundle, q.conflicts.length ? choice : 'ask');
    if (!r.ok) { if (r.conflicts && r.conflicts.length) return mtIOImport(q.bundle, verb, backupSec, done);
      return toast('我的範本沒有讀進來，圖面也沒有更換：' + r.error); }
    done(r.idMap || {}); }); }
function mtIORemap(np, sc, ids) { const p = JSON.parse(JSON.stringify(np)), s = sc ? JSON.parse(JSON.stringify(sc)) : null;
  const remap = st => { if (!st || typeof st.templateId !== 'string') return; if (Object.prototype.hasOwnProperty.call(ids,
    st.templateId)) st.templateId = ids[st.templateId]; else delete st.templateId; };
  (p.sections || []).forEach(c => remap(c.section)); if (s) remap(s.st); return { plan: p, sec: s }; }
/* ---------- 我的範本：存檔合併結束 ---------- */
function pexport(txt, name, help) { if (txt == null) slCommit(); const d = new Date();
  if (txt == null) { const t = mtIOCurrent(); if (!t.ok) return toast('我的範本沒辦法一起存成檔案：' + t.error);
    const ev = elPack();
    txt = JSON.stringify({ app: 'gouzuo', kind: 'plan', v: 1, savedAt: d.getTime(), plan, sec: JSON.parse(sCore()), ...(t.bundle ? {
      templates: t.bundle } : {}), ...(ev ? { elev: ev } : {}) }); }
  name = name || pfname(d); let f = null; try { f = new File([txt], name, { type: 'application/json' }); } catch (e) {}
  try { if (f && navigator.share && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: name }).then(() => toast('傳出去了：' + name), e => { if (!e || e.name !== 'AbortError') ptext(txt, name, help); }); return; } } catch (e) {}
  if (!('download' in HTMLAnchorElement.prototype) || inApp()) return ptext(txt, name, help);
  try { const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), a = document.createElement('a'); a.href = u;
    a.download = name; a.style.display = 'none';
    app.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); toast('存好了：' + name + '（在「下載項目」裡）', false, 5000); }
  catch (e) { ptext(txt, name, help); } }
/* 最後的退路：整段字給人複製 */
function ptext(txt, name, help) {
  toastOff();
  openSheet('存成檔案', `<p class="sv-note" id="sv-status" role="status">${help || '這裡沒辦法直接存檔。按「複製」，貼到 LINE 傳給自己（或記事本）留著。要讀回來時，把這段整段複製，再按選單「存檔」→「貼上文字讀進來」。'}</p>
    <textarea id="svtx" readonly aria-label="檔案內容" aria-describedby="sv-status">${esc(
      txt)}</textarea><button class="btn pri wide" type="button" data-cp>複製</button>`); sheet.className = 'full';
  const t = $('#svtx'), note = $('#sv-status');
  sheet.onclick = async e => {
    if (!e.target.closest('[data-cp]')) return;
    let ok = false;
    try { await navigator.clipboard.writeText(txt); ok = true; } catch {}
    if (t !== $('#svtx') || sheet.style.display !== 'flex') return;
    if (!ok) {
      t.focus(); t.select(); t.setSelectionRange(0, txt.length);
      try { ok = document.execCommand('copy'); } catch {}
    }
    note.textContent = ok ? '複製好了，請貼到 LINE 或記事本留存。' : '已全選檔案內容，請長按文字選「拷貝」。';
    note.scrollIntoView({ block: 'nearest' });
  };
}
/* 我的範本會一起匯出，讀檔與貼上共用相同的 UTF-8 容量上限。 */
const PFILE_MAX = 32e6;
const fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.id = 'svfile';
  fileIn.accept = '.json,application/json,text/plain'; fileIn.tabIndex = -1; fileIn.setAttribute('aria-hidden', 'true');
fileIn.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;opacity:0'; app.appendChild(fileIn);
/* 平面、立面共用同一個選檔鍵，選檔前先說好交給誰讀 */
let fileTo = null;
const pickFile = read => { fileTo = read; fileIn.click(); };
fileIn.addEventListener('change', () => { const read = fileTo || pimport, f = fileIn.files && fileIn.files[0]; if (!f) return;
  if (f.size > PFILE_MAX) { fileIn.value = ''; return toast('這個檔案超過 32 MB，這裡讀不進來。'); }
  const rd = new FileReader(); rd.onload = () => { fileIn.value = ''; read(String(rd.result || '')); }; rd.onerror = () => {
    fileIn.value = ''; toast('這個檔案讀不出來。'); }; rd.readAsText(f); });
function pimport(txt, fail = toast, ready) { const o = pjson(txt); let p = o, sc = null, templates;
  if (o && (o.app === 'gouzuo' && o.kind === 'elev' || Array.isArray(o.segs))) return fail('這是立面圖的檔案，請到立面圖「設定」讀進來。');
  if (o && o.app === 'gouzuo') { if (o.kind !== 'plan') return fail('這個檔案不是平面圖。'); if (pnum(o.v) && o.v > 1) return fail('這個檔案是比較新的版本做的，這裡讀不進來。');
    p = o.plan;
    if (Object.prototype.hasOwnProperty.call(o, 'templates')) { const t = mtNormalize(o.templates);
      if (!t.ok) return fail('檔案裡的我的範本讀不出來：' + t.error); templates = { v: 1, entries: t.store.entries }; } }
  /* 本機復原會盡量救回資料。主動匯入則先檢查原始件數，避免 scheck 截短後才取代現有專案。 */
  const sec = o?.app === 'gouzuo' && o.sec;
  const tooMany = s => Array.isArray(s?.items) && s.items.length > SECTION_ITEM_LIMIT;
  if (tooMany(sec) || (Array.isArray(p?.sections) && p.sections.some(c => tooMany(c?.section))))
    return fail(`單一剖面超過 ${SECTION_ITEM_LIMIT} 件，整份檔案未匯入。請先拆分剖面。`);
  if (sec) { sc = scheck(sec); if (sc && sc.newer) sc = null; }
  const c = pcheck(p); if (!c) return fail('這個檔案讀不出來：不是構作的平面圖。'); if (c.newer) return fail('這個檔案是比較新的版本做的，這裡讀不進來。');
  const ef = o?.app === 'gouzuo' && o.elev ? elFromFile(o) : null, ev = ef && !ef.error ? ef : null;
  const evBad = ef && ef.error ? '立面圖沒有讀進來：' + ef.error : '', cur = ev && elPack(), evBusy = cur && elJSON(cur) !== elJSON(ev);
  if (ready) ready();
  const n = plan.rooms.length || plan.sections?.length || plan.notes?.length || plan.outlineDraft, both = sc && !sEmpty(), legacy = JSON.parse(sCore()), q = `讀進來會換掉現在這張（${
    both ? `平面 ${pnRooms(plan)}、未連平面的剖面 ${legacy.items.length + legacy.lines.length} 個東西` : pnRooms(plan)}${evBusy ? `、立面圖 ${cur.segs.length} 條線` : ''}）。現在這張會先留一份可以找回` + (templates ?
    '。我的範本會合併，復原圖面時保留' : '') + (c.bad ? `（檔案裡有 ${c.bad} 間壞掉，不會讀進來）` : '') + (c.badSections ? `（${c.badSections} 個剖面線資料無法讀取）` : ''), go = (s, e) => {
    hideBar(); papply(c.plan, s, templates, undefined, e, evBad); };
  if (both || evBusy) showBar(q, [[!evBusy ? '平面和剖面都換' : both ? '平面、剖面、立面都換' : '平面和立面都換', () => go(sc, ev), 'pri'],
    ['只換平面', () => go(both ? null : sc)], ['取消', hideBar]]);
  else if (n) showBar(q, [['讀進來', () => go(sc, ev), 'pri'], ['取消', hideBar]]);
  else go(sc, ev); }
/* 讀檔、貼上與找回共用同一筆歷史。提示的復原只接受這次操作，不得回退其他編輯。 */
function papply(np, sc, templates, what, elev, note = '') {
  const verb = what ? '找回' : '讀進來', backup = () => sc && !sEmpty() ? sCore() : null;
  const go = (next = np, section = sc) => {
    if (page !== 'plan') switchPage('plan'); pquiet();
    const project = { templates: templates !== undefined };
    ppush(undefined, project);
    plan = next; psel = null; pdraw = null; if (ppad) closePad(); slRefresh();
    if (section) {
      const before = sCore();
      slLegacyApply(section.st, true); project.pair = { before, after: sCore() };
      if (slActiveId != null) ssaveNow(undefined, true);
      fitHome(false, true);
    }
    pfitAll(false);
    /* 立面圖有自己的復原和「找回上一張圖」，不跟平面這一步綁在一起 */
    const why = elev ? elReceive(elev) : '', evMsg = why ? '。立面圖沒有換：' + why.replace(/。$/, '') : elev ? '，含立面圖' : note ? '。' + note.replace(/。$/, '') : '';
    const msg = (what ? `找回來了：${what}（${pnRooms(next)}）` : `讀進來了：${pnRooms(next)}`) +
      (section ? '，含獨立剖面' : '') + evMsg + (project.templates ? '。範本已合併，復原時保留' : '');
    pdone(msg, () => {
      if (page !== 'plan' || ptrace || pU[pU.length - 1]?.project !== project) return toast('畫面已變更，請回平面檢查後再復原。');
      pUndo();
    }, false, section ? '復原兩張' : '復原平面');
  };
  if (templates !== undefined) return mtIOImport(templates, verb, backup, ids => {
    const v = mtIORemap(np, sc, ids); go(v.plan, v.sec); });
  pkeepThen(verb, plan, backup(), () => go()); }
/* 貼上文字讀進來：LINE 裡面沒辦法存檔，「存成檔案」只能複製那一段；複製下來的那段貼在這裡讀回來 */
function ppaste(read = pimport, what = '平面圖') { const rd = navigator.clipboard && navigator.clipboard.readText;
  toastOff();
  openSheet('貼上文字讀進來', `<p class="sv-note" id="sv-status" role="status">貼上「存成檔案」複製的完整內容，再按「讀進來」。</p>
    <textarea id="svtx" class="sv-in" aria-label="貼上${what}的檔案內容" aria-describedby="sv-status" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea>
    <div class="sv-two">${rd ? '<button class="btn wide" type="button" data-pa>貼上</button>' :
      ''}<button class="btn pri wide" type="button" data-imp>讀進來</button></div>`); sheet.className = 'full';
  const t = $('#svtx'), note = $('#sv-status'), help = note.textContent;
  let request = 0;
  const status = error => {
    note.textContent = error || help;
    note.classList.toggle('sv-err', !!error);
    t.setAttribute('aria-invalid', String(!!error));
    if (error) note.scrollIntoView({ block: 'nearest' });
  };
  t.oninput = () => { request++; status(); };
  sheet.onclick = async e => {
    if (e.target.closest('[data-pa]')) {
      const id = ++request;
      let text;
      try { text = await navigator.clipboard.readText(); } catch {}
      if (id !== request || t !== $('#svtx') || sheet.style.display !== 'flex') return;
      if (!text?.trim()) { t.focus(); return status('未讀到剪貼簿文字，請長按文字框選「貼上」。'); }
      t.value = text; status(); return;
    }
    if (!e.target.closest('[data-imp]')) return; const v = t.value.trim();
    request++;
    if (!v) { t.focus(); return status('請先貼上檔案內容，再按「讀進來」。'); }
    if (new Blob([v]).size > PFILE_MAX) return status('這段文字超過 32 MB，這裡讀不進來。');
    /* 前後多貼了字：只取第一個 { 到最後一個 } */
    const a = v.indexOf('{'), b = v.lastIndexOf('}'), j = a >= 0 && b > a ? v.slice(a, b + 1) : '';
    if (!pjson(j)) return status('這段不完整，請從第一個 { 到最後一個 } 全部複製。');
    read(j, status, () => { status(); closeSheet(true); }); }; }
/* 「存檔」抽屜：存成檔案、從檔案讀進來、貼上文字讀進來、找回 */
function openSaveSheet() { const prev = pprev(), baks = pbaks(), R = [];
  const opt = (a, icon, b, s) => `<button class="btn opt" type="button" data-sv="${a}">${ic(icon)}<span><b>${b}</b><small>${
    s}</small></span></button>`;
  let h = `<p class="sv-note">${esc(isLine ? LINE_TXT : '圖只存在這支手機的這個瀏覽器裡。要留久一點：存成檔案')}</p>`;
  const fail = svFail.p || svFail.s; if (fail) h += `<p class="sv-note sv-err">${esc(fail)}。先「存成檔案」留一份。</p>`;
  h += opt('out', 'share', '存成檔案', '平面、剖面、立面圖和我的範本一起存，可以傳到 LINE 或存在手機裡') + opt('in', 'open', '從檔案讀進來', '讀之前會先問；現在這張會先留一份可以找回') + opt('paste',
    'paste', '貼上文字讀進來', '之前「存成檔案」複製下來、貼在 LINE 或記事本的那一段');
  let rows = '';
  if (prev) { const c = pcheck(pjson(JSON.stringify(prev.plan))), sc = prev.sec && scheck(pjson(JSON.stringify(prev.sec))), sn = sc &&
    sc.st ? sc.st.items.length + sc.st.lines.length : -1, tn = prev.templates && Array.isArray(prev.templates.entries) ?
    prev.templates.entries.length : 0;
    if (c && c.plan) { R.push({ plan: c.plan, what: '清空或換掉之前的那張', sec: sn >= 0 ? prev.sec : null, templates: prev.templates });
      rows += `<div class="sv-row"><span><b>清空或換掉之前的那張${sn >= 0 ? '（平面和剖面）' : ''}</b><small>${pdate(prev.savedAt)} · ${pnRooms(
        c.plan)} · ${pping(c.plan)} 坪${sn >= 0 ? ` · 剖面 ${sn} 個東西` : ''}${tn ? ` · 我的範本 ${tn} 個` :
        ''}</small></span><button class="btn" type="button" data-rs="${R.length - 1}">找回</button></div>`; } }
  baks.forEach((b, i) => { const o = pjson(b.raw), tot = o && Array.isArray(o.rooms) ? o.rooms.length : 0, c = pcheck(o), ok = c &&
    c.plan ? c.plan.rooms.length : 0;
    R.push({ plan: ok ? c.plan : null, what: '讀不出來的存檔' });
    rows += `<div class="sv-row"><span><b>讀不出來的存檔</b><small>${pdate(b.at)} · ${ok ? pnRooms(c.plan) : '0 間'} · ${ok ? pping(c.plan) :
      '0.00'} 坪${tot > ok ? `（另外 ${tot - ok} 間壞掉）` : ''}</small></span>`
      + `<button class="btn" type="button" data-rs="${R.length - 1}"${ok ? '' :
        ' disabled'}>找回</button><button class="btn" type="button" data-rx="${i}" aria-label="把原文存成檔案">原文</button></div>`; });
  if (rows) h += `<h3 class="sv-h">找回</h3>` + rows;
  openSheet('存檔', h);
  sheet.onclick = e => { const b = e.target.closest('[data-sv],[data-rs],[data-rx]'); if (!b || b.disabled) return; closeSheet(true);
    if (b.dataset.sv === 'out') pexport(); else if (b.dataset.sv === 'in') pickFile(pimport); else if (b.dataset.sv === 'paste') ppaste();
    else if (b.dataset.rs != null) { const r = R[+b.dataset.rs]; if (r && r.plan) prestoreCopy(r.plan, r.what, r.sec, r.templates); }
    else pexport(baks[+b.dataset.rx].raw, pfname(new Date(baks[+b.dataset.rx].at || Date.now()), '原文-')); }; }

/* GZ-MOBILE:END project-files */
