/* GZ-MOBILE:START templates — 我的範本資料、範本抽屜與房間設定 */
/* ---------- 我的範本資料 ---------- */
/* 範本和畫布分開存；每次操作都讀最新的一份，抽屜重新打開即可看到別的分頁的變更。
   不在這裡碰畫布或復原紀錄，先把整份資料驗完，再一次寫入。 */
const MT_KEY = 'gz-tpls';
let mtSerial = 0;
const mtCopy = value => JSON.parse(JSON.stringify(value));
const mtNameKey = value => typeof value === 'string' ? value.trim().normalize('NFC') : '';
const mtFail = error => ({ ok: false, error });
const mtTime = previous => Math.max(Date.now(), Number.isSafeInteger(previous) ? previous + 1 : 0);
function mtSection(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Array.isArray(value.items) || !Array.isArray(value.lines)) return null;
  let section;
  try { section = mtCopy({ H: value.H, RW: value.RW, items: value.items, lines: value.lines, nextId: value.nextId,
    ...(Object.prototype.hasOwnProperty.call(value, 'depth') ? { depth: value.depth } : {}) }); } catch (_) { return null; }
  if (!Number.isSafeInteger(section.nextId) || section.nextId < 1) return null;
  const ids = new Set();
  for (const part of section.items.concat(section.lines)) {
    if (!part || typeof part !== 'object' || Array.isArray(part) || !Number.isSafeInteger(part.id) || part.id < 1 || ids.has(part.id) ||
      part.id >= section.nextId) return null;
    ids.add(part.id);
  }
  for (const part of section.items) {
    if (part.spec != null && !Object.prototype.hasOwnProperty.call(SPECS, part.spec) || part.edge != null && !['long', 'short'].includes(
      part.edge)) return null;
    if (['stud', 'fixed', 'rc'].some(key => Object.prototype.hasOwnProperty.call(part, key) && typeof part[key] !== 'boolean')) return null;
  }
  /* scheck 會修復／刪除不合法內容，範本不能因此少了材料；只用複本檢查，保留原資料。 */
  const checked = scheck(mtCopy(section), true);
  if (!checked || checked.newer || checked.bad || checked.st.items.length !== section.items.length || checked.st.lines.length !==
    section.lines.length) return null;
  return section;
}
function mtEntry(value, section) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.id !== 'string' || !value.id || value.id !==
    value.id.trim()) return null;
  const name = mtNameKey(value.name); section = section || mtSection(value.section);
  if (!name || !section || !Number.isSafeInteger(value.createdAt) || value.createdAt < 0 || !Number.isSafeInteger(value.updatedAt) ||
    value.updatedAt < value.createdAt) return null;
  return { id: value.id, name, createdAt: value.createdAt, updatedAt: value.updatedAt, section };
}
function mtNormalize(bundle) {
  if (!bundle || typeof bundle !== 'object' || Array.isArray(bundle) || bundle.v !== 1)
    return mtFail(bundle && typeof bundle.v === 'number' && bundle.v > 1 ? '我的範本是較新的版本建立的，請先更新工具；這裡不會蓋掉它。' : '我的範本資料格式不正確，沒有更動原本的範本。');
  const rev = bundle.rev == null ? 0 : bundle.rev;
  if (!Number.isSafeInteger(rev) || rev < 0 || !Array.isArray(bundle.entries)) return mtFail('我的範本資料格式不正確，沒有更動原本的範本。');
  const entries = [], ids = new Set(), names = new Set();
  for (const value of bundle.entries) {
    const entry = mtEntry(value);
    if (!entry || ids.has(entry.id) || names.has(entry.name)) return mtFail('我的範本裡有讀不出的資料或重複名稱，沒有更動原本的範本。');
    ids.add(entry.id); names.add(entry.name); entries.push(entry);
  }
  return { ok: true, store: { v: 1, rev, entries } };
}
function mtReadRaw() {
  let raw;
  try { raw = localStorage.getItem(MT_KEY); } catch (_) { return mtFail('讀不到我的範本，請確認瀏覽器允許儲存資料後再試。'); }
  if (raw == null) return { ok: true, raw: null, store: { v: 1, rev: 0, entries: [] } };
  let bundle;
  try { bundle = JSON.parse(raw); } catch (_) { return mtFail('我的範本資料讀不出來，沒有更動原本的範本。'); }
  const result = mtNormalize(bundle); return result.ok ? { ...result, raw } : result;
}
function mtRead() { const result = mtReadRaw(); return result.ok ? { ok: true, store: result.store } : result; }
function mtUniqueName(name, entries, excludeId) {
  const used = new Set(entries.filter(entry => entry.id !== excludeId).map(entry => entry.name));
  if (!used.has(name)) return name;
  let n = 2; while (used.has(`${name}（${n}）`)) n++;
  return `${name}（${n}）`;
}
function mtNextName(entries) {
  if (!Array.isArray(entries)) { const read = mtRead(); entries = read.ok ? read.store.entries : []; }
  const used = new Set(entries.map(entry => mtNameKey(entry.name))); let n = 1;
  while (used.has(`範本 ${n}`)) n++;
  return `範本 ${n}`;
}
function mtNewId(entries) {
  const used = new Set(entries.map(entry => entry.id)); let id;
  do {
    let random;
    try { random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : ''; } catch (_) { random = ''; }
    id = `mt-${Date.now().toString(36)}-${(++mtSerial).toString(36)}-${random || Math.random().toString(36).slice(2)}`;
  } while (used.has(id));
  return id;
}
function mtCommit(read, entries) {
  if (read.store.rev >= Number.MAX_SAFE_INTEGER) return mtFail('我的範本版本記錄已滿，沒有更動原本的範本。');
  const checked = entries.map(entry => mtEntry(entry, entry.section));
  if (checked.some(entry => !entry) || new Set(checked.map(entry => entry.id)).size !== checked.length ||
    new Set(checked.map(entry => entry.name)).size !== checked.length) return mtFail('我的範本裡有讀不出的資料或重複名稱，沒有更動原本的範本。');
  const store = { v: 1, rev: read.store.rev + 1, entries: checked };
  try {
    /* 使用者可能在另一個分頁操作；開始準備之後又變更時，不用舊清單覆蓋。 */
    if (localStorage.getItem(MT_KEY) !== read.raw) return mtFail('另一個分頁剛改過我的範本，請重新打開範本頁後再試。');
    localStorage.setItem(MT_KEY, JSON.stringify(store));
  } catch (error) {
    return mtFail(error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
      ? '儲存空間不足，我的範本沒有存成功；請先傳出備份或清出空間後再試。'
      : '我的範本沒有存成功，請確認瀏覽器允許儲存資料後再試。');
  }
  return { ok: true, store, changed: true };
}
function mtStale(entry, options) {
  return Object.prototype.hasOwnProperty.call(options, 'expectedUpdatedAt') && entry.updatedAt !== options.expectedUpdatedAt;
}
function mtSave(name, section, options = {}) {
  name = mtNameKey(name); if (!name) return mtFail('請先幫範本取個名稱。');
  const data = mtSection(section); if (!data) return mtFail('目前的剖面有讀不出的資料，沒有存成範本。');
  if (!data.items.length && !data.lines.length) return mtFail('先放材料或畫完成面線，就可以存成範本。');
  const read = mtReadRaw(); if (!read.ok) return read;
  const entries = read.store.entries, old = !options.keepBoth && options.overwriteId != null ? entries.find(entry => entry.id ===
    options.overwriteId) : null;
  if (!options.keepBoth && options.overwriteId != null && !old) return mtFail('這個範本已被刪除，請重新打開範本頁後再試。');
  if (old && mtStale(old, options)) return { ...mtFail('另一個分頁改過這個範本，請重新確認後再更新。'), conflict: mtCopy(old) };
  const sameName = entries.find(entry => entry.name === name && (!old || entry.id !== old.id));
  if (sameName && !options.keepBoth) return { ...mtFail('已經有同名的範本。'), conflict: mtCopy(sameName) };
  if (sameName) name = mtUniqueName(name, entries, old && old.id);
  const now = mtTime(old && old.updatedAt), entry = { id: old ? old.id : mtNewId(entries), name, createdAt: old ? old.createdAt : now,
    updatedAt: now, section: data };
  const result = mtCommit(read, old ? entries.map(value => value.id === old.id ? entry : value) : entries.concat(entry));
  return result.ok ? { ok: true, entry: mtCopy(entry), changed: true } : result;
}
function mtRename(id, name, options = {}) {
  name = mtNameKey(name); if (!name) return mtFail('請先幫範本取個名稱。');
  const read = mtReadRaw(); if (!read.ok) return read;
  const entries = read.store.entries, old = entries.find(entry => entry.id === id);
  if (!old) return mtFail('這個範本已被刪除，請重新打開範本頁後再試。');
  if (mtStale(old, options)) return { ...mtFail('另一個分頁改過這個範本，請重新確認後再改名。'), conflict: mtCopy(old) };
  const sameName = entries.find(entry => entry.id !== id && entry.name === name);
  if (sameName) return { ...mtFail('已經有同名的範本。'), conflict: mtCopy(sameName) };
  if (old.name === name) return { ok: true, entry: mtCopy(old), changed: false };
  const entry = { ...old, name, updatedAt: mtTime(old.updatedAt) }, result = mtCommit(read, entries.map(value => value.id === id ? entry : value));
  return result.ok ? { ok: true, entry: mtCopy(entry), changed: true } : result;
}
function mtDelete(id, options = {}) {
  const read = mtReadRaw(); if (!read.ok) return read;
  const entry = read.store.entries.find(value => value.id === id);
  if (!entry) return mtFail('這個範本已被刪除，請重新打開範本頁後再試。');
  if (mtStale(entry, options)) return { ...mtFail('另一個分頁改過這個範本，請重新確認後再刪除。'), conflict: mtCopy(entry) };
  const result = mtCommit(read, read.store.entries.filter(value => value.id !== id));
  return result.ok ? { ok: true, entry: mtCopy(entry), changed: true } : result;
}
function mtRestore(value) {
  const entry = mtEntry(value); if (!entry) return mtFail('復原的範本資料不完整，沒有更動原本的範本。');
  const read = mtReadRaw(); if (!read.ok) return read;
  const entries = read.store.entries, occupied = entries.find(other => other.id === entry.id);
  if (occupied && JSON.stringify(occupied) === JSON.stringify(entry)) return { ok: true, entry: mtCopy(occupied), changed: false };
  if (occupied) entry.id = mtNewId(entries);
  entry.name = mtUniqueName(entry.name, entries);
  const result = mtCommit(read, entries.concat(entry));
  return result.ok ? { ok: true, entry: mtCopy(entry), changed: true } : result;
}
function mtMerge(bundle, mode = 'ask') {
  if (!['ask', 'overwrite', 'copy'].includes(mode)) return mtFail('請選擇覆蓋同名範本或保留兩份。');
  const incoming = mtNormalize(bundle); if (!incoming.ok) return incoming;
  const read = mtReadRaw(); if (!read.ok) return read;
  const entries = read.store.entries, conflicts = [];
  for (const entry of incoming.store.entries) {
    const current = entries.find(value => value.name === entry.name);
    if (current) conflicts.push({ name: entry.name, incoming: mtCopy(entry), existing: mtCopy(current) });
  }
  if (mode === 'ask' && conflicts.length) return { ...mtFail('匯入的範本有同名，請選擇覆蓋或保留兩份。'), conflicts };
  const idMap = Object.create(null);
  if (!incoming.store.entries.length) return { ok: true, idMap, changed: false };
  const merged = entries.slice();
  for (const value of incoming.store.entries) {
    const entry = mtCopy(value), match = merged.findIndex(other => other.name === entry.name);
    if (match >= 0 && mode === 'overwrite') {
      const old = merged[match]; entry.id = old.id; entry.createdAt = old.createdAt; entry.updatedAt = mtTime(Math.max(old.updatedAt,
        entry.updatedAt)); merged[match] = entry;
    } else {
      entry.name = mtUniqueName(entry.name, merged);
      if (merged.some(other => other.id === entry.id)) entry.id = mtNewId(merged);
      merged.push(entry);
    }
    idMap[value.id] = entry.id;
  }
  const result = mtCommit(read, merged); return result.ok ? { ok: true, idMap, changed: true } : result;
}
/* ---------- 我的範本資料結束 ---------- */

/* ---------- 範本 ---------- */
function mtCanSave() { return !!(items.length || lines.length); }
function mtSourceEntry(read) { if (!mtSourceId) return null; const r = read || mtRead(); return r.ok ? r.store.entries.find(t => t.id ===
  mtSourceId) || null : null; }
function mtCapture() { const depth = sdContext().depth;
  return mtCopy({ H, RW: env.RW, items, lines, nextId, ...(Number.isFinite(depth) && depth >= 10 ? { depth } : {}) }); }
/* 所有貼牆判斷都用範本原圖；先整張換算，再套用，不能移到一半才判斷下一件。 */
function mtAdapt(scene, RW, height) {
  const section = mtCopy(scene); if (!Number.isFinite(RW) || RW <= 0 || RW > 2e6 || !Number.isFinite(height) || height < 600 ||
    height > 20000) return mtFail('範本或房間尺寸讀不出來，沒有換掉目前的圖。');
  const before = section.items, dx = RW - section.RW, dy = height - section.H;
  const moved = before.map(it => { const right = it.x + it.w === section.RW || before.some(b => b !== it && b.stud && b.x + b.w ===
    section.RW && it.x + it.w === b.x),
      top = it.y + it.h === section.H || before.some(b => b !== it && b.stud && b.y + b.h === section.H && it.y + it.h === b.y);
    return { ...it, x: it.x + (right ? dx : 0), y: it.y + (top ? dy : 0) }; });
  if (changedCollision(before, moved)) return mtFail('範本貼牆的材料移到這間房間後會互相重疊。請先在未連平面的剖面調整範本，再打開。');
  section.items = moved; section.RW = RW; section.H = height; return { ok: true, section };
}
function mtApply(entry) {
  let section = entry && mtSection(entry.section);
  if (!section || typeof entry.id !== 'string' || !entry.id) return mtFail('範本資料讀不出來，沒有換掉目前的圖。');
  const linked = slLinked();
  if (linked) { const adapted = mtAdapt(section, env.RW, H); if (!adapted.ok) return adapted; section = adapted.section;
    delete section.depth; if (sdDepth != null) section.depth = sdDepth; }
  if (!linked && (section.RW < 600 || section.RW > 20000 || section.items.some(it => [it.x, it.y, it.w, it.h].some(v => Math.abs(v) >
    1e5)) || section.lines.some(l => l.pts.some(p => p.some(v => Math.abs(v) > 1e5))))) section.templateRoom = true;
  pushUndo(); section.templateId = entry.id; sapply(section); sel = null; selL = null; mode = null; hideBar(); closeSheet(true); fitItems(true);
  const overflow = linked && items.some(it => scOverflow(it));
  toast(`已打開「${entry.name}」。${overflow ? '超出房間的材料已保留，可從工具選單處理。' : linked ? '房間寬、高沿用目前剖面。' : '按復原可以回到原本的圖。'}`, true);
  return { ok: true };
}
/* 自己的範本用自己的房間尺寸、同一個比例；超界材料與完成面也納入範圍，不把它們硬塞回房間。 */
function mtThumb(scene) {
  let x0 = 0, x1 = scene.RW, y0 = 0, y1 = scene.H;
  for (const it of scene.items) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x + it.w); y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y + it.h); }
  for (const line of scene.lines) for (const p of line.pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]); }
  const scale = Math.min(156 / (x1 - x0), 104 / (y1 - y0)),
    X = v => 12 + (156 - (x1 - x0) * scale) / 2 + (v - x0) * scale, Y = v => 12 + (104 - (y1 - y0) * scale) / 2 + (y1 - v) * scale,
    left = X(0), top = Y(scene.H), right = X(scene.RW), bottom = Y(0), width = scene.RW * scale, height = scene.H * scale;
  let svg = `<path d="M${left - 4} ${bottom}V${top - 4}H${right + 4}V${bottom}H${right}V${top}H${left}V${
    bottom}Z" fill="#b7b4ad"/><rect data-mt-room x="${left}" y="${top}" width="${width}" height="${height}" fill="#fbfaf6"/><path d="M${
    left} ${bottom}V${top}H${right}V${bottom}" fill="none" stroke="#33302b" stroke-width="1.4"/><path d="M${left - 4} ${bottom}H${right +
    4}" stroke="#4d463e" stroke-dasharray="4 3"/>`;
  for (const it of scene.items) { const x = X(it.x), y = Y(it.y + it.h), w = it.w * scale, h = it.h * scale;
    if (it.ac || it.pipe) svg += `<rect data-mt-item="${it.id}" x="${x}" y="${y}" width="${Math.max(w, 2)}" height="${Math.max(h, 2)}" rx="${it.pipe ? Math.max(w, 2) / 2 : 1}" fill="#e3ecef" stroke="#4a6470" stroke-width=".8"/>`;
    else if (it.tile) { const tw = Math.max(w, 2); svg += `<rect data-mt-item="${it.id}" x="${it.x > 0 ? x + w - tw : x}" y="${y}" width="${tw}" height="${h}" fill="#7fbdb8" stroke="#23696b" stroke-width=".6"/>`; }
    else if (it.rc) { const L = it.x === 0, R = it.x + it.w === scene.RW, T = it.y + it.h === scene.H, B = it.y === 0;
      svg += `<rect x="${x - (L ? 4 : 0)}" y="${y - (T ? 4 : 0)}" width="${w + (L ? 4 : 0) + (R ? 4 : 0)}" height="${h + (T ? 4 :
        0)}" fill="#b7b4ad"/><rect data-mt-item="${it.id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="#b7b4ad"/><path d="${L ?
        '' : `M${x} ${y}V${y + h}`}${R ? '' : `M${x + w} ${y}V${y + h}`}${T ? '' : `M${x} ${y}H${x + w}`}${B ? '' : `M${x} ${y + h}H${x +
        w}`}" fill="none" stroke="#33302b" stroke-width="1.4"/>`;
    } else svg += `<rect data-mt-item="${it.id}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${it.stud ? '#e8ca99' :
      '#e9e9e2'}" stroke="${it.stud ? '#86562a' : '#8d9189'}" stroke-width="1.1"/>`; }
  for (const line of scene.lines) { svg += `<path data-mt-line="${line.id}" d="${line.pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0])} ${Y(
    p[1])}`).join('')}" fill="none" stroke="#6b3fa0" stroke-width="1.5"/>`;
    if (line.pts.length === 1) svg += `<circle cx="${X(line.pts[0][0])}" cy="${Y(line.pts[0][1])}" r="1.5" fill="#6b3fa0"/>`; }
  return `<svg viewBox="0 0 180 128" aria-hidden="true">${svg}</svg>`;
}
function mtNameDialog(title, initial, submit, cancel = openTemplates) {
  if (rot) { orientTmp = 'auto'; relayout(); }
  openSheet(title, `<label class="mt-name-label" for="mt-name">範本名稱</label><input id="mt-name" type="text" value="${esc(
    initial)}" placeholder="例如：客廳天花做法" autocomplete="off" enterkeyhint="done"><div class="row2"><button class="btn" type="button" data-mt-cancel>返回</button><button class="btn pri" type="button" data-mt-submit>儲存</button></div><p class="mt-info mt-error" id="mt-name-error" role="status" hidden></p>`);
  sheet.classList.add('mt-name');
  const input = $('#mt-name'), error = $('#mt-name-error'), run = () => { const name = input.value.trim().normalize('NFC'); if (!name) {
    error.textContent = '請先幫範本取個名稱。'; error.hidden = false; input.focus(); return; } submit(name); };
  sheet.onclick = e => { if (e.target.closest('[data-mt-submit]')) run(); else if (e.target.closest('[data-mt-cancel]')) cancel(); };
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); run(); } });
  input.focus(); input.setSelectionRange(0, input.value.length);
}
function mtSaved(result, text) { if (!result.ok) { toast(result.error); return false; }
  mtSourceId = result.entry.id; closeSheet(true); render(); toast(`${text}「${result.entry.name}」。`); return true; }
function mtSaveDialog() {
  if (!mtCanSave()) return toast('先放材料或畫完成面線，就可以存成範本。');
  const read = mtRead(); if (!read.ok) return toast(read.error);
  const section = mtCapture(), draw = name => mtNameDialog('存成範本', name, value => save(value));
  const save = (name, options = {}) => { const result = mtSave(name, section, options);
    if (result.ok) return mtSaved(result, '已儲存');
    if (!result.conflict) return toast(result.error);
    const conflict = result.conflict;
    openSheet('已經有同名的範本', `<p class="mt-info">「${esc(
      conflict.name)}」已存在。覆蓋會更新原本的範本；另存會保留兩份。</p><div class="row2"><button class="btn" type="button" data-mt-overwrite>覆蓋</button><button class="btn pri" type="button" data-mt-copy>另存</button></div><button class="btn" type="button" data-mt-back>返回改名稱</button>`);
    sheet.classList.add('mt-conflict');
    sheet.onclick = e => { if (e.target.closest('[data-mt-overwrite]')) save(name, { overwriteId: conflict.id, expectedUpdatedAt:
      conflict.updatedAt });
      else if (e.target.closest('[data-mt-copy]')) save(name, { keepBoth: true }); else if (e.target.closest('[data-mt-back]')) draw(name); }; };
  draw(mtNextName(read.store.entries));
}
function mtUpdateCurrent() {
  if (!mtCanSave()) return toast('先放材料或畫完成面線，就可以更新範本。');
  const read = mtRead(); if (!read.ok) return toast(read.error); const entry = mtSourceEntry(read);
  if (!entry) return toast('這個範本已被刪除，可以用「存成範本」另存。');
  mtSaved(mtSave(entry.name, mtCapture(), { overwriteId: entry.id, expectedUpdatedAt: entry.updatedAt }), '已更新');
}
function mtOpenEntry(id) { const read = mtRead(); if (!read.ok) return toast(read.error); const entry = read.store.entries.find(t => t.id === id);
  if (!entry) { openTemplates(); return toast('這個範本已被另一個分頁刪除。'); } const result = mtApply(entry); if (!result.ok) toast(result.error); }
function mtRenameDialog(id) { const read = mtRead(); if (!read.ok) return toast(read.error); const entry = read.store.entries.find(t => t.id === id);
  if (!entry) { openTemplates(); return toast('這個範本已被另一個分頁刪除。'); }
  mtNameDialog('範本改名', entry.name, name => { const result = mtRename(id, name, { expectedUpdatedAt: entry.updatedAt });
    if (!result.ok) return toast(result.error); openTemplates(); toast(`已改名為「${result.entry.name}」。`); });
}
function mtDeleteEntry(entry) { const result = mtDelete(entry.id, { expectedUpdatedAt: entry.updatedAt });
  if (!result.ok) { openTemplates(); return toast(result.error); } openTemplates();
  toast(`已刪除「${entry.name}」。`, () => { const restored = mtRestore(result.entry); if (sheet.classList.contains('mt-library')) openTemplates();
    toast(restored.ok ? `已復原「${restored.entry.name}」。` : restored.error); });
}
const stud = y => ({ k: 'studV', stud: true, w: 27, h: 33, x: 0, y, fixed: false });
const TPLS = [
  { name: '牆上一支角材', sub: '一支角材貼在左牆', items: () => [stud(300)] },
  { name: '有樑的房間', sub: '左上角一支 RC 樑，多一個內角', items: () => [{ k: 'rc', rc: true, stud: false, w: 400, h: 500, x: 0, y: H - 500, fixed: false }] },
  { name: '空的', sub: '只有牆、天花、地板', items: () => [] }
];
function thumb(list, room, scene) {
  if (scene) return mtThumb(scene);
  let s = '';
  if (room) { s = '<rect x="14" y="14" width="6" height="128" fill="#b7b4ad"/><rect x="140" y="14" width="6" height="128" fill="#b7b4ad"/><rect x="14" y="8" width="132" height="6" fill="#b7b4ad"/><rect x="20" y="14" width="120" height="128" fill="#fbfaf6"/><path d="M20 142V14h120v128" fill="none" stroke="#33302b" stroke-width="2"/><line x1="14" y1="142" x2="146" y2="142" stroke="#4d463e" stroke-dasharray="4 3"/>';
    /* RC 樑、柱和 RC 牆、天花是同一塊混凝土：貼著牆或天花的那幾邊不畫線、顏色連在一起，只畫露在房間裡的邊 */
    for (const i of list) { if (i.ac || i.pipe) { const w = Math.max(3, i.w / env.RW * 120), h = Math.max(3, i.h / H * 128); s += `<rect x="${20 + i.x / env.RW * 120}" y="${142 - (i.y + i.h) / H * 128}" width="${w}" height="${h}" rx="${i.pipe ? w / 2 : 1}" fill="#e3ecef" stroke="#4a6470" stroke-width=".8"/>`; continue; }
      if (i.tile) { const h = i.h / H * 128; s += `<rect x="${i.x > 0 ? 137 : 20}" y="${142 - (i.y + i.h) / H * 128}" width="3" height="${h}" fill="#7fbdb8" stroke="#23696b" stroke-width=".6"/>`; continue; }
      if (i.rc) { const x = 20 + i.x / env.RW * 120, y = 142 - (i.y + i.h) / H * 128, w = i.w / env.RW * 120, h =
      i.h / H * 128, e = 6,
        aL = i.x === 0, aR = i.x + i.w === env.RW, aT = i.y + i.h === H, aB = i.y === 0, X0 = x - (aL ? e : 0), Y0 = y - (aT ? e : 0),
          X1 = x + w + (aR ? e : 0), Y1 = y + h + (aB ? e : 0);
        let d = ''; if (!aL) d += `M${x} ${aT ? 14 : y}V${aB ? 142 : y + h}`; if (!aR) d += `M${x + w} ${aT ? 14 : y}V${aB ? 142 : y +
          h}`; if (!aT) d += `M${aL ? 20 : x} ${y}H${aR ? 140 : x + w}`; if (!aB) d += `M${aL ? 20 : x} ${y + h}H${aR ? 140 : x + w}`;
        s += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="#b7b4ad"/><path d="${
          d}" fill="none" stroke="#33302b" stroke-width="2" stroke-linecap="square"/>`; continue; }
      const w = Math.max(i.stud ? 7 : 3, i.w / env.RW * 120), h = Math.max(i.stud ? 7 : 3, i.h / H * 128), x = Math.min(140 - w, 20 +
        i.x / env.RW * 120 + (!i.stud && i.x > 0 && i.x < 100 ? 7 : 0)), y = Math.max(14, 142 - (i.y + i.h) / H * 128);
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${i.stud ? '#e8ca99' : '#e9e9e2'}" stroke="${i.stud ? '#86562a' :
        '#8d9189'}"/>`; }
    return `<svg viewBox="0 0 160 150" aria-hidden="true">${s}</svg>`; }
  s = '<rect x="37" y="8" width="5" height="134" fill="#b7b4ad"/><line x1="42" y1="8" x2="42" y2="142" stroke="#4d463e" stroke-width="2"/><line x1="37" y1="142" x2="152" y2="142" stroke="#4d463e" stroke-dasharray="4 3"/>';
  for (const i of list) { const y = 142 - (i.y + i.h) / H * 134, h = Math.max(i.stud ? 10 : 0, i.h / H * 134), x = 43 + (i.x ? 9 : 0);
    s += `<rect x="${x}" y="${i.stud ? y - (10 - i.h / H * 134) : y}" width="${i.stud ? 8 : 4}" height="${h}" fill="${i.stud ? '#e8ca99' :
      '#e9e9e2'}" stroke="${i.stud ? '#86562a' : '#8d9189'}"/>`; }
  return `<svg viewBox="0 0 160 150" aria-hidden="true">${s}</svg>`;
}
function mtTemplateCards(entries) {
  return entries.map((t, i) => `<div class="mt-card"><button class="mt-open" type="button" data-mt-open="${i}" aria-label="打開 ${esc(
    t.name)}">${thumb(t.section.items, true, t.section)}<span class="mt-copy"><b>${esc(t.name)}</b><small>更新 ${esc(new Date(
    t.updatedAt).toLocaleDateString('zh-TW'))}</small></span></button><div class="mt-actions"><button class="btn" type="button" data-mt-rename="${
    i}" aria-label="改名 ${esc(t.name)}">改名</button><button class="btn mt-delete" type="button" data-mt-delete="${i}" aria-label="刪除 ${esc(
    t.name)}">刪除</button></div></div>`).join('');
}
function mtApplyBuiltin(t) {
  pushUndo(); items = t.items().map(i => Object.assign(i, { id: nextId++ })); lines = []; selL = null; sel = null; mode = null;
    mtSourceId = null; closeSheet(true); fitItems(true);
    toast(items.some(i => !i.rc) ? `已打開「${t.name}」。點材料，可以拖也可以改數字。` : items.length ? `已打開「${t.name}」。點 RC 那一塊，可以改大小。` : '已打開空的房間。', true);
}
function openTemplates() {
  const read = mtRead(), entries = read.ok ? read.store.entries.slice().sort((a, b) => b.updatedAt - a.updatedAt) : [], source =
    mtSourceEntry(read), canSave = read.ok && mtCanSave();
  const cards = mtTemplateCards(entries);
  openSheet('範本', `<h3 class="mt-heading">我的範本</h3>${read.ok ? entries.length ? `<div class="mt-list">${cards}</div>` :
    '<p class="mt-info">把常用的剖面做法存起來，下次點小圖就能重新打開。</p>' : `<p class="mt-info mt-error" role="status">${esc(
    read.error)}</p>`}<div class="mt-save-actions"><button class="btn pri" type="button" data-mt-save${canSave ? '' :
    ' disabled'}>存成範本</button>${source ? `<button class="btn" type="button" data-mt-update${canSave ? '' : ' disabled'}>更新這個範本</button>` :
    ''}</div><h3 class="mt-heading">內建範本</h3><div class="tpls">${TPLS.map((t, i) => `<button class="tpl" type="button" data-t="${i}">${
    thumb(t.items(), true)}<b>${t.name}</b><em>${t.sub}</em></button>`).join('')}</div>`);
  sheet.classList.add('wide', 'mt-library');
  sheet.onclick = e => { const save = e.target.closest('[data-mt-save]'), update = e.target.closest('[data-mt-update]');
    if (save && !save.disabled) return mtSaveDialog(); if (update && !update.disabled) return mtUpdateCurrent();
    const own = e.target.closest('[data-mt-open]'), rename = e.target.closest('[data-mt-rename]'), remove = e.target.closest('[data-mt-delete]');
    if (own) return mtOpenEntry(entries[+own.dataset.mtOpen].id); if (rename) return mtRenameDialog(entries[+rename.dataset.mtRename].id);
      if (remove) return mtDeleteEntry(entries[+remove.dataset.mtDelete]);
    const b = e.target.closest('[data-t]'); if (!b) return; const t = TPLS[+b.dataset.t];
    mtApplyBuiltin(t); };
}
/* 房間尺寸：貼在右牆、天花上的材料會跟著牆和天花一起移動 */
function openRoom() {
  const linked = slLinked();
  openSheet('房間尺寸', `<div class="row2"><button class="btn dim" type="button" data-r="w"><small>${linked ? `寬度來自平面圖 ${scName(linked)}` :
    '左牆到右牆'}</small>${fmt(env.RW)}</button><button class="btn dim" type="button" data-r="h"><small>地板到天花</small>${fmt(H)}</button></div>`, () => { if (LS()) fitAll(true); });
  if (LS()) fitAll(true, sheetInset(0));  /* 橫放：房間留在側欄左邊看得到 */
  sheet.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const f = b.dataset.r;
    if (f === 'w' && linked) { toast(`寬度來自平面圖 ${scName(linked)}`); return; }
    keypad(f === 'w' ? '左牆到右牆多寬？' : '地板到天花多高？', f === 'w' ? env.RW : H, f === 'w' ? [2400, 3000, 3600, 4500, 6000] : [2400, 2600, 2800,
      3000, 3200], v => setRoom(f, v), () => { if (LS()) fitAll(true); }, { check: v => roomTry(f, v).err || '' }); };
}
/* 現場本來就有、不是木作的東西：樑柱、磁磚、冷氣、管線。四張圖卡，點了就去圖上放。
   第五張「冷氣包樑」是木作要做的：開它自己那一頁，不往圖上放東西。 */
function openSite() {
  const art = { rc: '<path d="M2 2h48v7H22v13H9v16H2z" fill="#c9c3b6" stroke="#2a2622" stroke-width="2" stroke-linejoin="round"/>',
  tile: '<path d="M2 2h9v36H2z" fill="#c9c3b6" stroke="#2a2622" stroke-width="2" stroke-linejoin="round"/><path d="M11 12h6v26h-6z" fill="#7fbdb8" stroke="#23696b" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 20.5h6M11 29h6" stroke="#23696b" stroke-width="1.2"/><path d="M11 38h39" stroke="#2a2622" stroke-width="2" stroke-linecap="round"/>',
  ac: '<path d="M2 2h48v5H11v31H2z" fill="#c9c3b6" stroke="#2a2622" stroke-width="2" stroke-linejoin="round"/><rect x="11" y="13" width="20" height="20" rx="4" fill="#e3ecef" stroke="#4a6470" stroke-width="2"/><path d="M14 16v14" stroke="#7d929b" stroke-width="3"/><path d="M20 29h8M22 25h6" stroke="#4a6470" stroke-width="1.6" stroke-linecap="round"/><path d="M35 30l6 3M34 35l5 3" stroke="#1c7a6a" stroke-width="1.6" stroke-linecap="round"/>',
  pipe: '<circle cx="15" cy="15" r="11" fill="#f4f1ea" stroke="#5b5650" stroke-width="2"/><circle cx="11" cy="12" r="2.8" fill="#c98a4b" stroke="#86562a"/><circle cx="19" cy="12" r="2.2" fill="#c98a4b" stroke="#86562a"/><circle cx="15" cy="19.5" r="3.3" fill="#fff" stroke="#8d9189"/><circle cx="39" cy="24" r="10" fill="none" stroke="#5b5650" stroke-width="1.6" stroke-dasharray="3 3"/>',
  wrap: '<path d="M2 3h48" stroke="#2a2622" stroke-width="2.4" stroke-linecap="round"/><path d="M3 4h46v33H3z" fill="#f6f3ec" stroke="#6f5328" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 8h46M3 33h46M17 8v25M35 8v25M17 24h18M17 20h18" fill="none" stroke="#6f5328" stroke-width="1.6"/><path d="M18 9h16v10H18z" fill="#b98a55"/><path d="M18 20.8h16v2.4H18z" fill="#fff" stroke="#a7241c" stroke-width="1"/>' };
  const card = (k, name, note) => `<button class="btn" type="button" data-${k}><svg viewBox="0 0 52 40" aria-hidden="true">${art[k]}</svg><b>${
    ic('plus')}${name}</b><small>${note}</small></button>`;
  openSheet('加現場的東西', `<p class="site-note">不是木作的料：不算進用料，清空畫布也會留著。</p><div class="site-grid">${
    card('rc', '樑、柱', '牆或天花凸出來的 RC')}${card('tile', '磁磚', '泥作貼在牆上的那一段')}${card('ac', '冷氣', '壁掛式，掛在牆或包樑上')}${
    card('pipe', '管線', '冷氣的冷媒管、排水管')}${card('wrap', '冷氣包樑', '木作要做的：排骨架、木心板、洞口，出料單')}</div>`);
  sheet.onclick = e => { const go = [['[data-rc]', () => startRC()], ['[data-tile]', () => startTile()], ['[data-ac]', () => startAC()], ['[data-pipe]',
    () => startPipe()], ['[data-wrap]', () => awOpen()]].find(g => e.target.closest(g[0])); if (go) { closeSheet(true); go[1](); } };
}
/* 加 RC 塊：點角落＝多一個內角；點牆或天花中間＝多兩個內角 */
function startRC() { sel = null; selL = null; mode = { t: 'rc' }; showBar('點角落，或點牆、天花上凸出來的地方', [['取消', cancelMode]]); fitAll(true, barInset()); }
function placeRC(p) {
  const w = 400, h = 500, wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s, r10 = v => Math.round(v / 10) * 10;
  const dL = p.x - sx(0), dR = sx(env.RW) - p.x, dT = p.y - sy(H), dB = sy(0) - p.y, near = 70;
  let x = Math.max(0, Math.min(env.RW - w, r10(wx - w / 2))), y = Math.max(0, Math.min(H - h, r10(wy - h / 2))), ax = false, ay = false;
  if (dL < near) { x = 0; ax = true; } else if (dR < near) { x = env.RW - w; ax = true; }
  if (dT < near) { y = H - h; ay = true; } else if (dB < near) { y = 0; ay = true; }
  if (!ax && !ay) { const m = Math.min(dL, dR, dT, dB); if (m === dT) y = H - h; else if (m === dB) y = 0; else if (m === dL) x = 0;
    else x = env.RW - w; }  /* 一定貼在邊界上 */
  if (!addSiteItem(x, y, w, h)) return;
  toast('RC 加上去了。點黃色數字改大小，拖它可以移動。', true);
}
/* 加磁磚：點哪一面牆就貼哪一面，從地板貼到 1,200，先當它凸出 20，接著馬上問現場量到的段差。磁磚不能壓到已經放好的東西 */
function startTile() { sel = null; selL = null; mode = { t: 'tile' }; showBar('點要貼磁磚的那面牆', [['取消', cancelMode]]); fitAll(true, barInset()); }
function placeTile(p) {
  const right = sx(env.RW) - p.x < p.x - sx(0), w = 20, h = Math.min(1200, H), x = right ? env.RW - w : 0, side = right ? '右牆' : '左牆';
  const b = items.find(i => hit2(i, x, 0, w, h));
  if (b?.tile) {
    mode = null; sel = b.id; selL = null; hideBar(); zoomTo(b, true);
    return toast(`${side}已經有磁磚了，已選取。點黃色數字改凸出或高度。`);
  }
  if (b) return toast(`${side}下面貼著「${label(b)}」，磁磚會壓到它，沒有加。先把它移開，再加磁磚。`);
  const it = addSiteItem(x, 0, w, h, { tile: true }); if (!it) return;
  toast('磁磚加上去了。點黃色數字，改凸出多少和貼到多高。', true);
  /* 等畫面對準磁磚、這一下點擊也結束了再問（太早開，點擊落在鍵盤外緣會把它關掉）；這段時間他做了別的事就不問 */
  setTimeout(() => { if (sel === it.id && !mode && sheet.style.display !== 'flex') editField('w'); }, 420);
}
/* ---------- 冷氣、管線（壁掛式）----------
   資料上跟磁磚一樣是 RC 塊加記號（舊版讀到會當成一塊 RC），不進用料、清空畫布時留著。
   冷氣：ac＝'l'／'r'，背面朝哪一邊（背面貼著牆、樑或加強板）；ct＝上方要留、cf＝前方要留。
   管線：pipe＝true，冷媒管、排水管、電線綁成一束，當成一個圓；run＝從冷氣走到排水出口的長度，
   排水每走 100 降 1，遠端的位置跟著畫出來。
   各家說明書的數字不一樣，所以數字都由使用者填；這裡只提醒、不擋：畫面標紅字，動作照做。 */
const AC_CT = 100, AC_CF = 300, AC_BACK = 17;
const acCT = it => it.ct >= 0 ? it.ct : AC_CT, acCF = it => it.cf >= 0 ? it.cf : AC_CF;
const pipeDrop = it => it.run > 0 ? Math.ceil(it.run / 100) : 0;
/* 線段落在長方形裡面的那一段（只碰到邊不算）：回傳那一段的兩端，沒有就 null */
function segClip(a, b, x0, y0, x1, y1) { let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
    if (p === 0) { if (q <= 0) return null; continue; }
    const r = q / p; if (p < 0) { if (r > t1) return null; if (r > t0) t0 = r; } else { if (r < t0) return null; if (r < t1) t1 = r; } }
  return t1 - t0 > 1e-9 ? [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]] : null; }
/* 貼在 X 這個面後面的東西（d＝1：東西在面的左邊）。冷氣和管線不算 */
const acBehind = (it, X, d, lo, hi) => items.filter(b => b !== it && !b.ac && !b.pipe && (d > 0 ? b.x + b.w === X : b.x === X) && b.y < hi && b.y + b.h > lo);
const acWall = (X, d) => d > 0 ? X === 0 : !!env.room && X === env.RW;
/* 冷氣的背面有沒有貼著東西 */
function acBack(it) { const d = it.ac === 'r' ? -1 : 1, X = d > 0 ? it.x : it.x + it.w; return acWall(X, d) || acBehind(it, X, d, it.y, it.y + it.h).length > 0; }
/* 拖完、改完位置：只有一邊貼著東西，背面就是那一邊。有改回傳 true */
function acSide(it) { const top = it.y + it.h, l = acWall(it.x, 1) || acBehind(it, it.x, 1, it.y, top).length > 0,
  r = acWall(it.x + it.w, -1) || acBehind(it, it.x + it.w, -1, it.y, top).length > 0, to = l === r ? it.ac : l ? 'l' : 'r';
  if (to === it.ac) return false; it.ac = to; return true; }
/* 一台冷氣或一束管線現在有哪些要提醒的：k＝哪一項、short＝畫面上的紅字、msg＝完整的一句 */
function acCheck(it) { const out = [], add = (k, short, msg) => { out.push({ k, short, msg }); };
  if (it.pipe) { const dp = pipeDrop(it); if (!dp) return out; const y0 = it.y - dp, head = `管線走 ${fmt(it.run)} 要降 ${fmt(dp)}，`;
    const b = items.find(q => q !== it && hit2(q, it.x, y0, it.w, it.h + dp));
    if (y0 < 0) add('drop', '遠端低過地板', head + '遠端會低過地板。走管長度填錯了，或管線要再放高。');
    else if (b) add('drop', '遠端放不下', head + `遠端會壓到「${label(b)}」。包樑裡的高度不夠，或管線要再放高。`);
    else if (lines.some(l => l.pts.some((q, i) => i && segClip(l.pts[i - 1], q, it.x, y0, it.x + it.w, it.y + it.h)))) add('drop', '遠端穿過完成面',
      head + '遠端會穿過完成面線。完成面要再低，或管線要再放高。');
    return out; }
  const d = it.ac === 'r' ? -1 : 1, top = it.y + it.h, face = d > 0 ? it.x + it.w : it.x, bx = d > 0 ? it.x : it.x + it.w, ct = acCT(it), cf = acCF(it);
  let lt = env.room ? H - top : 1e9, lf = d > 0 ? env.room ? env.RW - face : 1e9 : face;
  for (const b of items) if (b !== it) {
    if (b.x < it.x + it.w && b.x + b.w > it.x && b.y >= top) lt = Math.min(lt, b.y - top);
    if (b.y < top && b.y + b.h > it.y && (d > 0 ? b.x >= face : b.x + b.w <= face)) lf = Math.min(lf, d > 0 ? b.x - face : face - b.x - b.w); }
  for (const l of lines) for (let i = 1; i < l.pts.length; i++) {
    const a = ct > 0 && segClip(l.pts[i - 1], l.pts[i], it.x, top, it.x + it.w, top + ct);
    if (a) lt = Math.min(lt, Math.max(0, Math.floor(Math.min(a[0][1], a[1][1]) - top)));
    const f = cf > 0 && segClip(l.pts[i - 1], l.pts[i], d > 0 ? face : face - cf, it.y, d > 0 ? face + cf : face, top);
    if (f) lf = Math.min(lf, Math.max(0, Math.floor(d > 0 ? Math.min(f[0][0], f[1][0]) - face : face - Math.max(f[0][0], f[1][0])))); }
  if (lt < ct) add('top', `上方剩 ${fmt(lt)}`, `冷氣上方只剩 ${fmt(lt)}，設定要留 ${fmt(ct)}。把冷氣往下移，或改「上方留」的數字。`);
  if (lf < cf) add('front', `前方剩 ${fmt(lf)}`, `冷氣前方只剩 ${fmt(lf)}，設定要留 ${fmt(cf)}。出風口前面不要有東西擋，或改「前方留」的數字。`);
  /* 背面：貼 RC（牆、樑、磁磚）或角材可以鎖；板子要 17 以上的木心板、夾板。薄板或矽酸鈣板要看它後面那一層 */
  if (acWall(bx, d)) return out;
  const tb = acBehind(it, bx, d, it.y, top);
  if (!tb.length) { add('back', '背後是空的', '冷氣背後是空的，沒有東西可以鎖。把它貼到牆、樑，或加強板上。'); return out; }
  const far = b => d > 0 ? b.x : b.x + b.w, wood = b => (b.k === 'ply' || b.k === 'core') && b.w >= AC_BACK, span = (b, lo, hi) => [Math.max(b.y, lo), Math.min(
    b.y + b.h, hi)], segs = [], boards = []; let weak = null;
  for (const b of tb) { const q = span(b, it.y, top);
    if (b.rc || b.stud) segs.push(q);
    else if (wood(b)) { segs.push(q); boards.push(b); }
    else { weak = weak || b; if (acWall(far(b), d)) segs.push(q);
      else for (const c of acBehind(it, far(b), d, q[0], q[1])) if (c.rc || wood(c)) { segs.push(span(c, q[0], q[1])); if (!c.rc) boards.push(c); } } }
  segs.sort((p, q) => p[0] - q[0]); let cov = 0, at = it.y; for (const q of segs) if (q[1] > at) { cov += q[1] - Math.max(at, q[0]); at = q[1]; }
  if (cov < it.h - 0.5) { add('back', '背後要加強板', weak ? `冷氣背後是「${label(weak)}」，鎖不住。它後面要有 ${AC_BACK} 以上的木心板或夾板（6 分板）。` :
    `冷氣背後有一段沒有東西可以鎖（冷氣高 ${fmt(it.h)}，能鎖的只有 ${fmt(Math.floor(cov))}）。加強板要比冷氣高。`); return out; }
  /* 加強板自己也要有東西撐：後面是 RC，或冷氣這一段高度裡有角材 */
  if (boards.some(b => !acWall(far(b), d) && !acBehind(it, far(b), d, it.y, top).some(c => c.stud || c.rc))) add('stud', '後面要角材',
    '加強板後面在冷氣這一段沒有角材。加強板要鎖在角材上，才吃得住冷氣的重量。');
  return out; }
const acMsgs = () => items.filter(i => i.ac || i.pipe).flatMap(i => acCheck(i).map(c => c.msg));
/* 這一步以後才多出來的提醒（before＝做之前的 acMsgs()）；沒有就回傳空字串 */
const acNote = before => acMsgs().find(m => !before.includes(m)) || '';
function acSvg(it, on) { const z = view.s, x = sx(it.x), w = Math.max(it.w * z, 6), h = Math.max(it.h * z, 6), y = sy(it.y) - h, d = it.ac === 'r' ? -1 : 1;
  const c = on ? '#1f5fe0' : '#4a6470', r = Math.min(7, w / 4, h / 4), fx = d > 0 ? x + w : x;
  let o = `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(r)}" fill="#e3ecef" stroke="${c}" stroke-width="${on ? 2.5 : 1.6}"/>`;
  /* 背面那條深色是鎖在牆上的背板；正面下緣兩道是出風口 */
  if (w > 14 && h > 18) o += `<path d="M${r2(d > 0 ? x + 3 : x + w - 3)} ${r2(y + r)}V${r2(y + h - r)}" fill="none" stroke="#7d929b" stroke-width="3"/><path d="M${
    r2(fx - d * w * 0.6)} ${r2(y + h - 5)}H${r2(fx - d * 5)}M${r2(fx - d * w * 0.5)} ${r2(y + h - 10)}H${r2(fx - d * 4)}" fill="none" stroke="${
    c}" stroke-width="1.3" stroke-linecap="round"/>`;
  if (w > 44 && h > 34) o += `<text x="${r2(x + w / 2 + d * 2)}" y="${r2(y + h / 2 + 2)}" text-anchor="middle" font-size="12" font-weight="700" fill="#33474f">冷氣</text>`;
  return o; }
function pipeSvg(it, on) { const z = view.s, r = Math.max(it.w * z / 2, 4), cx = sx(it.x + it.w / 2), cy = sy(it.y + it.h / 2), c = on ? '#1f5fe0' : '#5b5650';
  let o = `<circle cx="${r2(cx)}" cy="${r2(cy)}" r="${r2(r)}" fill="#f4f1ea" stroke="${c}" stroke-width="${on ? 2.5 : 1.6}"/>`;
  /* 拉近：看得出是一束——兩支銅管、一支排水管 */
  if (r >= 11) o += `<circle cx="${r2(cx - r * 0.36)}" cy="${r2(cy - r * 0.3)}" r="${r2(r * 0.24)}" fill="#c98a4b" stroke="#86562a" stroke-width="1"/><circle cx="${
    r2(cx + r * 0.36)}" cy="${r2(cy - r * 0.3)}" r="${r2(r * 0.18)}" fill="#c98a4b" stroke="#86562a" stroke-width="1"/><circle cx="${r2(cx)}" cy="${
    r2(cy + r * 0.38)}" r="${r2(r * 0.3)}" fill="#fff" stroke="#8d9189" stroke-width="1"/>`;
  return o; }
/* 留空範圍（虛線，被擋到變紅）、管線遠端（虛線圓）和紅字提醒：畫在所有材料上面 */
function acMarks() { let o = ''; const z = view.s, txt = (x, y, t, a, ok) => `<text x="${r2(x)}" y="${r2(y)}" text-anchor="${a}" font-size="12" font-weight="700" fill="${
  ok ? '#4d463e' : '#b1251b'}" stroke="#fbfaf6" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">${esc(t)}</text>`;
  for (const it of items) { if (!it.ac && !it.pipe) continue; const ck = acCheck(it), bad = k => ck.find(c => c.k === k);
    if (it.pipe) { const dp = pipeDrop(it); if (!dp) continue; const r = Math.max(it.w * z / 2, 4), cx = sx(it.x + it.w / 2), cy = sy(it.y + it.h / 2), gy = cy +
      dp * z, b = bad('drop');
      o += `<circle cx="${r2(cx)}" cy="${r2(gy)}" r="${r2(r)}" fill="${b ? '#b1251b' : '#f4f1ea'}" fill-opacity="${b ? 0.12 : 0.5}" stroke="${
        b ? '#b1251b' : '#5b5650'}" stroke-width="${b ? 2 : 1.4}" stroke-dasharray="4 3"/>` + (b || r >= 9 ? txt(cx + r + 6, gy + 4, b ? b.short : `遠端降 ${fmt(dp)}`, 'start', !b) : '');
      continue; }
    const d = it.ac === 'r' ? -1 : 1, x0 = sx(it.x), x1 = sx(it.x + it.w), yT = sy(it.y + it.h), yB = sy(it.y), fx = d > 0 ? x1 : x0, ct = acCT(it) * z, cf = acCF(it) * z;
    const zone = (x, y, w, h, b) => w < 1 || h < 1 ? '' : `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${b ? '#b1251b' : '#1c7a6a'}" fill-opacity="${
      b ? 0.1 : 0.05}" stroke="${b ? '#b1251b' : '#1c7a6a'}" stroke-width="${b ? 2 : 1.4}" stroke-dasharray="6 4"/>`;
    /* 範圍超出天花、牆的那一段不畫（紅色已經說明不夠） */
    const zt = env.room ? Math.max(yT - ct, sy(H)) : yT - ct, zf = d > 0 ? env.room ? Math.min(fx + cf, sx(env.RW)) : fx + cf : Math.max(fx - cf, sx(0));
    o += zone(x0, zt, x1 - x0, yT - zt, bad('top')) + zone(Math.min(fx, zf), yT, Math.abs(zf - fx), yB - yT, bad('front'));
    const a = d > 0 ? 'start' : 'end'; let t = bad('top'); if (t) o += txt(fx + d * 6, yT - 6, t.short, a); t = bad('front'); if (t) o += txt(fx + d * 6, yB - 7, t.short, a);
    if (it.id !== sel) { let n = 0; for (const k of ['back', 'stud']) { t = bad(k); if (t) o += txt(d > 0 ? x0 : x1, yB + 16 + 15 * n++, t.short, a); } } }
  return o; }
/* 加冷氣：點要掛的那一面。左右牆、每一樣東西的左右兩面都可以掛；挑離手指最近、放得下的那一面 */
function startAC() { sel = null; selL = null; mode = { t: 'ac' }; showBar('點冷氣要掛的那一面：牆、樑，或放好的板子', [['取消', cancelMode]]); fitAll(true, barInset()); }
function placeAC(p) { const w = 230, h = Math.min(300, H), wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s, r10 = v => Math.round(v / 10) * 10, tol = 30 / view.s;
  const faces = [[0, 1, 0, H]]; if (env.room) faces.push([env.RW, -1, 0, H]);
  for (const b of items) if (!b.ac && !b.pipe && wy >= b.y - tol && wy <= b.y + b.h + tol) faces.push([b.x + b.w, 1, b.y, b.y + b.h], [b.x, -1, b.y, b.y + b.h]);
  let best = null, near = false;
  for (const [X, d, lo, hi] of faces) { const off = (p.x - sx(X)) * d, dp = Math.abs(off); if (dp > 70) continue; near = true;
    const x = d > 0 ? X : X - w; if (x < 0 || env.room && x + w > env.RW) continue;
    /* 那一面夠高就整台留在面上；不夠高就以手指的高度為準 */
    const y0 = r10(wy - h / 2), y = Math.max(0, Math.min(H - h, hi - lo >= h ? Math.max(lo, Math.min(hi - h, y0)) : y0)), q = pushOut({ w, h }, x, y);
    if (!q || q[0] !== x) continue; const sc = dp + (off < -4 ? 40 : 0) + Math.abs(q[1] - y) * view.s; if (!best || sc < best.sc) best = { sc, x, y: q[1], d }; }
  if (!best) return toast(near ? `這裡放不下冷氣（深 ${fmt(w)}、高 ${fmt(h)}），會壓到別的東西。換個地方點。` : '要點在牆、樑，或放好的板子旁邊：冷氣要有一面可以掛。');
  const it = addSiteItem(best.x, best.y, w, h, { ac: best.d > 0 ? 'l' : 'r', ct: AC_CT, cf: AC_CF }); if (!it) return;
  const ck = acCheck(it); toast(ck.length ? '冷氣放上去了。' + ck[0].msg : '冷氣放上去了。點黃色數字，改大小和要留的距離；拖它可以移動。', true); }
/* 加管線：點哪裡放哪裡（會壓到東西就推到旁邊），接著馬上問走管長度 */
function startPipe() { sel = null; selL = null; mode = { t: 'pipe' }; showBar('點管線要走的地方（包樑裡面空的地方）', [['取消', cancelMode]]); fitAll(true, barInset()); }
function placePipe(p) { const w = 65, wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s;
  /* 不吸附：拉遠時一吸就貼到底板上，遠端一定放不下。放在手指的地方，壓到東西才推到旁邊；之後可以拖 */
  const q = pushOut({ w, h: w }, Math.round(Math.max(0, Math.min(maxX(w), wx - w / 2))), Math.round(Math.max(0, Math.min(H - w, wy - w / 2))));
  if (!q) return toast('這裡放不下管線，會壓到別的東西。換個地方點。');
  const it = addSiteItem(q[0], q[1], w, w, { pipe: true }); if (!it) return;
  toast('管線放上去了。接著填管子要走多長，會算出遠端要降多少。', true);
  setTimeout(() => { if (sel === it.id && !mode && sheet.style.display !== 'flex') editField('run'); }, 420); }
/* 改冷氣、管線自己的數字。冷氣改深度：背面不動；改高度：上緣不動（上方留的距離不變）。管線改粗細：中心不動 */
function acEdit(it, f) { const w0 = W(); let back = null;
  const done = msg => { zoomTo(it, true); const ck = acCheck(it); toast(ck.length ? ck[0].msg : msg, true); }, cancel = () => { if (W() !== w0) zoomTo(it, true);
    else if (back) go(back, true); }, help = t => `<p class="sd-help kp-help">${t}</p>`;
  if (f === 'ct' || f === 'cf') { const top = f === 'ct', cur = top ? acCT(it) : acCF(it);
    keypad(top ? '冷氣上方要留多少？' : '冷氣前方要留多少？', cur, top ? [50, 80, 100, 150, 200] : [150, 300, 500, 1000, 1500], v => { if (!items.includes(it)) return;
      if (v === cur) return toast('沒有改。'); pushUndo(); it[f] = v; done('改好了。'); }, cancel, { check: v => !(v >= 0 && v <= 3000) ? '請輸入 0～3,000 mm。' : '', cls: 'kt',
      top: help(top ? '冷氣從上面吸風，上面要留空。每一台不一樣：照安裝說明書，或冷氣師傅講的填。常見是 100 上下。' : '出風口前面不能有東西擋。說明書有寫就照說明書；300 只是先放的數字。') }); }
  else if (f === 'run') { const cur = it.run > 0 ? it.run : 0;
    keypad('管子從冷氣走到排水的地方有多長？', cur, [1000, 2000, 3000, 5000, 8000], v => { if (!items.includes(it)) return; if (v === cur) return toast('沒有改。');
      pushUndo(); if (v > 0) it.run = v; else delete it.run; done(v > 0 ? `走 ${fmt(v)} 要降 ${fmt(pipeDrop(it))}。虛線的圓是遠端的位置，要放得進包樑裡。` : '不算遠端了。'); },
      cancel, { check: v => !(v >= 0 && v <= 50000) ? '請輸入 0～50,000 mm。' : '', cls: 'kt',
        top: help('排水管要一路往下：每走 1,000 至少降 10。這裡用最少的算；師傅拉得更斜，遠端會更低。填管子實際走的長度。') }); }
  else if (it.pipe) { const cur = it.w;
    keypad('管線這一束有多粗？', cur, [50, 65, 75, 100, 125], v => { if (!items.includes(it)) return; if (v === cur) return toast('沒有改。');
      const cb = tryEdit(it, () => { const c = Math.round((it.w - v) / 2); it.w = it.h = v; it.x = Math.max(0, Math.min(maxX(v), it.x + c)); it.y = Math.max(0, Math.min(
        H - v, it.y + c)); const q = pushOut(it, it.x, it.y); if (q) { it.x = q[0]; it.y = q[1]; } }); if (cb) { zoomTo(it, true); return toast(clashMsg(cb)); } done('改好了。'); }, cancel, {
      check: v => !(v >= 20 && v <= 300) ? '請輸入 20～300 mm。' : '', cls: 'kt', top: help('兩支冷媒管、一支排水管加電線，包保溫綁在一起大約 65，跟牆上洗的洞一樣大。問冷氣師傅最準。') }); }
  else { const cur = it[f], deep = f === 'w';
    keypad(deep ? '冷氣多深？' : '冷氣多高？', cur, deep ? [200, 230, 250, 280, 300] : [270, 290, 300, 320, 350], v => { if (!items.includes(it)) return;
      if (v === cur) return toast('沒有改。');
      const cb = tryEdit(it, () => { if (deep) { if (it.ac === 'r') it.x += it.w - v; it.w = v; it.x = Math.max(0, Math.min(maxX(v), it.x)); }
        else { it.y = Math.max(0, it.y + it.h - v); it.h = v; } }); if (cb) { zoomTo(it, true); return toast(clashMsg(cb)); } done('改好了。'); }, cancel, {
      check: v => !(v >= 50 && v <= (deep ? 1000 : Math.min(1500, H))) ? `請輸入 50～${fmt(deep ? 1000 : Math.min(1500, H))} mm。` : '', cls: deep ? 'kt' : '',
      top: deep ? help('從掛的那一面凸出來多少。看型錄上室內機的「深」。') : '' }); }
  back = liftAbove(sx(it.x + it.w / 2), sy(it.y + it.h / 2)); }
/* 改房間只移動原本貼右牆／天花的材料；先驗整張圖，不裁料、不移動完成面。 */
function roomTry(f, v) {
  if (f === 'w' && slActiveId != null) return { err: `寬度來自平面圖 ${scName(slLinked())}` };
  if (!['w', 'h'].includes(f) || !Number.isFinite(v) || v < 600 || v > 20000) return { err: '房間尺寸請輸入 600～20,000 mm。' };
  const W = f === 'w' ? v : env.RW, h = f === 'h' ? v : H, d = v - (f === 'w' ? env.RW : H);
  if (!d) return { W, H: h, items: items.map(it => Object.assign({}, it)), same: true };
  const next = items.map(it => { const q = Object.assign({}, it); if (f === 'w' ? onR(it) : onT(it) && !(it.tile && it.y === 0)) q[f === 'w' ? 'x' : 'y'] += d; return q; });
  /* 冷氣跟著它掛的那一面走：背面貼著的板子、樑跟著右牆或天花移動時，冷氣一起移 */
  const ax = f === 'w' ? 'x' : 'y'; items.forEach((it, i) => { if (!it.ac || next[i][ax] !== it[ax]) return; const X = it.ac === 'r' ? it.x + it.w : it.x;
    if (items.some((b, j) => next[j][ax] !== b[ax] && !b.ac && !b.pipe && (it.ac === 'r' ? b.x === X : b.x + b.w === X) && b.y < it.y + it.h && b.y + b.h > it.y)) next[i][ax] += d; });
  for (const it of next) {
    if (it.w > W || it.h > h) return { err: `房間寬 ${fmt(W)}、高 ${fmt(h)} mm 放不下「${label(it)}」（寬 ${fmt(it.w)}、高 ${fmt(it.h)} mm）。請先裁切材料或加大房間。` };
    if (it.x < 0 || it.y < 0 || it.x + it.w > W || it.y + it.h > h) return { err: `「${label(it)}」會超出新房間。請先移動材料或加大房間。` }; }
  const collision = changedCollision(items, next);
  if (collision) return { err: `改房間後，「${label(collision[0])}」會壓到「${label(collision[1])}」。請先移動材料。` };
  const eps = 1e-7;  /* 斜線算到邊界時保留浮點精度，與 segTry 的邊界容差一致。 */
  if (lines.some(l => l.pts.some(q => q[0] < -eps || q[0] > W + eps || q[1] < -eps || q[1] > h + eps))) return { err: '完成面線會超出新房間。請先移動完成面或加大房間。' };
  return { W, H: h, items: next };
}
function setRoom(f, v) {
  const t = roomTry(f, v); if (t.err) { toast(t.err); return false; } if (t.same) { toast('沒有改。'); return false; }
  pushUndo(); env.RW = t.W; H = t.H; items.forEach((it, i) => Object.assign(it, t.items[i]));
  sel = null; selL = null; mode = null; fitAll(true); toast(`房間改成寬 ${fmt(env.RW)}、高 ${fmt(H)}。`, true); return true;
}

/* GZ-MOBILE:END templates */
