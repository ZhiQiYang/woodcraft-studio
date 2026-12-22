/* GZ-MOBILE:START page-lifecycle — 跨分頁更新與離開時保存 */
/* ---------- 別的分頁、離開頁面 ---------- */
function onStorage(e) { try { if (e.storageArea && e.storageArea !== localStorage) return; } catch (er) { return; }
  if (e.key === PKEY || e.key === null) pextSaved(); if (e.key === SKEY || e.key === null) sext();
  if (e.key === EL_KEY) elSync(); }
function flushAll() {
  /* 連動剖面由 psaveNow 一次提交。即使平面圖存不進去，獨立剖面仍可保存。 */
  try { psaveNow(); } catch (e) {}
  try { ssaveNow(undefined, true); } catch (e) {}
}

/* GZ-MOBILE:END page-lifecycle */
