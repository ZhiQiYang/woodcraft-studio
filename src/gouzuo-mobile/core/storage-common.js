/* GZ-MOBILE:START storage-common — 共用存檔狀態與提示 */
/* ======================= 存檔（兩頁共用） ======================= */
/* 寫不進去（空間滿了、瀏覽器不讓存）時，上面掛一個紅色「沒存到」，換頁鍵角上一顆紅點，直到下一次存成功。
   點紅色的字打開「存檔」抽屜。第一次存成功時跟瀏覽器要「持久保存」 */
const pjson = s => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } };
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const svFail = { p: '', s: '' }; let persistAsked = false;
const bootQ = [], bootMsg = t => bootQ.push(t);
function stPut(k, v, who) {
  try { localStorage.setItem(k, v); }
  catch (e) { if (who) { const q = e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 ||
    e.code === 1014), was = svFail.p || svFail.s;
      svFail[who] = q ? '空間滿了，沒存到' : '這個瀏覽器不讓存'; svBadge(); if (!was) toast(svFail[who] + '。點上面紅色的字看怎麼辦。', false, 5000); }
    return false; }
  if (who) { if (svFail[who]) { svFail[who] = ''; svBadge(); }
    if (!persistAsked) { persistAsked = true; try { const st = navigator.storage; if (st && st.persist) Promise.resolve(st.persist(
      )).catch(() => {}); } catch (e) {} }
    const o = who === 'p' ? 's' : 'p'; if (svFail[o]) setTimeout(o === 'p' ? () => { pdirty = true; psaveNow(); } : () => ssaveNow(), 0); }
  return true; }
function stReadOnly(key, raw) {
  const isPlan = key === PKEY;
  if (isPlan) { pRO = true; pLastRaw = raw; } else sRO = true;
  note(isPlan ? 'tab-p' : 'tab-s', null);
  note(isPlan ? 'ro' : 'sro', { text: (isPlan ? '這份' : '剖面的') + '存檔是比較新的版本做的，這裡不會蓋掉它', btns: [] });
}
/* 「用這份蓋過去」只授權覆蓋提示當時那一份。備份也可能要等使用者回覆，寫入時再核對一次。 */
function stCheckOverwrite(key, expected, cur = lsGet(key)) {
  const o = pjson(cur);
  if (pnum(o?.v) && o.v > 1) return stReadOnly(key, cur);
  if (o?.v !== 1) { toast('現在讀不到原本的存檔，沒有覆蓋。'); return; }
  if (cur !== expected) {
    (key === PKEY ? pconflict : sconflict)(cur);
    toast('另一個分頁又存了一次，請重新確認。'); return;
  }
  return o;
}
function svBadge() { const m = svFail.p || svFail.s; app.classList.toggle('sfail', !!m); note('fail', m ? { bad: m } : null); }
/* 一直留著的提醒：一條一條排在上面；提示（toast）往下讓 */
const notesEl = $('#notes'), NOTES = new Map();
function note(id, o) { if (o) NOTES.set(id, o); else if (!NOTES.delete(id)) return; drawNotes(); }
function drawNotes() { const acts = []; let h = '';
  const fail = NOTES.get('fail'); if (fail) h += `<button type="button" class="sv-bad" data-nb="${acts.push(openSaveSheet) - 1}">${esc(
    fail.bad)}</button>`;
  for (const [id, o] of NOTES) if (id !== 'fail') h += `<div class="nb" role="status" data-note="${id}"><span>${esc(o.text)}</span>` +
    o.btns.map(b => b[2] === 'a'
      ? `<a class="btn" href="${esc(b[1])}">${esc(b[0])}</a>` : `<button type="button" class="btn ${b[2] || ''}" data-nb="${acts.push(
        b[1]) - 1}">${esc(b[0])}</button>`).join('') + '</div>';
  notesEl.innerHTML = h; notesEl.style.display = h ? 'flex' : 'none';
  notesEl.onclick = e => { const b = e.target.closest('[data-nb]'); if (b) acts[+b.dataset.nb](); };
  app.style.setProperty('--nh', h ? notesEl.offsetHeight + 6 + 'px' : '0px'); }
addEventListener('resize', () => { if (NOTES.size) setTimeout(drawNotes, 80); });

/* GZ-MOBILE:END storage-common */
