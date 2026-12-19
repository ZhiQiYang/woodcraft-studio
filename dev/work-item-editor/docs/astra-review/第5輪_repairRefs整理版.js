function repairRefs(raws, cuts, parts, out) {
  const rawById = new Map(raws.map(r => [r.id, r]));
  const cutById = new Map(cuts.map(c => [c.id, c]));
  let firstPartByCut = null;
  function findFirstPart(cutId) { if (!firstPartByCut) { firstPartByCut = new Map(); for (const p of parts) { if (!firstPartByCut.has(p.cutReqId)) { firstPartByCut.set(p.cutReqId, p); } } } return firstPartByCut.get(cutId); }
  function getOrCreateRaw(w, h, len) { let r = raws.find(x => x.w === w && x.h === h && x.length >= len); if (!r) { r = { id: uid('raw'), name: `補建原料 ${w}×${h}`, w, h, length: Math.max(len, 2424), qty: 1, color: '#d4a373' }; raws.push(r); rawById.set(r.id, r); out.push(`已補建原料「${r.name}」（原本的原料資料不見了）`); } return r; }
  for (const c of cuts) { if (rawById.has(c.rawId)) continue; const p = findFirstPart(c.id); const r = getOrCreateRaw(p ? p.w : 45, p ? p.h : 35, c.targetLength); const name = c.name || c.targetLength + 'mm'; out.push(`已補建：加工件「${name}」找不到原料「${c.rawId}」，` + `改接到「${r.name}」`); c.rawId = r.id; }
  const made = new Map();
  for (const p of parts) { if (cutById.has(p.cutReqId)) continue; const name = String(p.name || '').replace(/\s*#\d+$/, '').slice(0, 40) || `${p.length}mm 加工件`; const key = `${p.w}|${p.h}|${p.length}|${name}`; let group = made.get(key);
    if (!group) { const same = cuts.find(c => c.name === name && Math.abs(c.targetLength - p.length) < 0.01 && rawById.get(c.rawId)?.w === p.w && rawById.get(c.rawId)?.h === p.h); let cut = same;
      if (!cut) { const raw = getOrCreateRaw(p.w, p.h, p.length); cut = { id: uid('cut'), rawId: raw.id, name, targetLength: p.length, qty: 0, color: sanitizeColor(p.color, '#e09f3e') }; cuts.push(cut); cutById.set(cut.id, cut); }
      group = { c: cut, n: 0, ids: new Set(), reuse: !!same }; made.set(key, group); }
    group.ids.add(p.cutReqId); p.cutReqId = group.c.id; group.n++; }
  if (!made.size) return;
  const usageByCut = new Map(); for (const p of parts) { usageByCut.set(p.cutReqId, (usageByCut.get(p.cutReqId) || 0) + 1); }
  for (const group of made.values()) { const used = usageByCut.get(group.c.id) || 0; if (group.c.qty < used) { group.c.qty = used; } const oldIds = [...group.ids].slice(0, 3).join('、'); const action = group.reuse ? '接回同名同長度的加工件' : '補建加工件'; out.push(`已補建：${group.n} 支角材「${group.c.name}」` + `${group.c.targetLength}mm 原本指向不存在的加工件` + `（${oldIds}），已${action}，沒有刪除`); }
}
