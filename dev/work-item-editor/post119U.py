# 119U：Claude Duet 第十四輪實測（2026-12-19）的介面修正。接在 post119T 之後套用；錨點不碰參考線、吸附、拖曳、FIELD_SEL、#st-tip／#wl-tip、「已加入」RC 字串。
#  2 改長度：一端頂到牆／樑／柱等現場物件，或端面接著別的料（約 1mm 內）→ 固定那一端，只動另一端；
#    現場物件優先於料（頂牆那端固定，另一端接著的續接料整串跟著移，補強料、上面的固定點一起移；那串的另一頭若頂到現場物件就不移）；
#    兩端都頂住或都沒頂住 → 照舊從中心縮。屬性面板長度欄（電腦「屬性」、手機「改尺寸」）、超過原料長自動續接的那條路都套用。提示說固定哪一端。
#  3 順序畫筆：同一個位置（6px 內、15 秒內）再點一次 → 換射線上的下一個物件；上一下誤改的那件放回原步驟。點別處從最上層開始
#  4 拆步驟：件數分開寫「9 件（8 支料、1 片板）＋10 個固定點」；只有料不寫「＋0 個固定點」；移入的提示同樣寫法
#  5 複製給 AI：檢查報告後面另附「現場環境（參考，不要寫進劇本）」：房間淨尺寸、現場物件（名稱、中心、尺寸）、基準面條數與名稱、墨線條數、模數連動規則摘要。劇本格式不變；什麼都沒有時整段不出現
#  6 圖面設定勾／取消「暫時不顯示這張底圖」→「已隱藏「plan」的底圖」／「已顯示「plan」的底圖」；其他改動 →「已更新圖面設定」
#  8 RC 柱按「左後角」等 →「RC 柱已靠到左後角」（「已加入 RC 柱」歸 post119T，不碰）
#  9 自動骨架產生後，和同一步驟已有的料體積重疊超過 1mm³ → 警告「和「○○」重疊，要移開嗎？可以按 Ctrl+Z 復原」，不阻擋（使用者選「仍要再加一套」時不提醒）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)

# ── 2 改長度 ──
R("  part.length = len; if (autoName) part.name = c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`;\n  saveLibraryToStorage(); renderAll(false); showToast(`已改為 ${len}mm，步驟 2 的裁切已同步`); return true;",
  "  const _ua = uAnc(item, part, len); part.length = len; part.pos = _ua.pos; _ua.go(); if (autoName) part.name = c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`;\n  saveLibraryToStorage(); renderAll(false); showToast(`已改為 ${len}mm${_ua.say ? `（${_ua.say}）` : ''}，步驟 2 的裁切已同步`); return true;")
R("function longRetarget(part, raw, len) {\n  const item = getCurrentItem(); pushUndoSnapshot(`改長度為 ${len}mm`); const old = ",
  "function longRetarget(part, raw, len) {\n  const item = getCurrentItem(); pushUndoSnapshot(`改長度為 ${len}mm`); const _ua = uAnc(item, part, len); const old = ")
R("const r = partAdd(item, raw, len, part.pos, part.rot, { stepId: part.stepId }), keep = r.main[0]",
  "_ua.go(); const r = partAdd(item, raw, len, _ua.pos, part.rot, { stepId: part.stepId }), keep = r.main[0]")
R("showToast(spSay(r, len)); return !!id;",
  "showToast(spSay(r, len) + (_ua.say ? `；${_ua.say}` : '')); return !!id;")

# ── 3 順序畫筆換下一層 ──
R("""function paintStepAt(e) {
  const item = getCurrentItem(), pl = editContentGroup.children.filter(c => c.userData?.kind), hit = (e?.pointerType === 'touch' ? tolPick(e, pl, true) : raycaster.intersectObjects(pl, true))[0]; if (!hit) return true;
  let root = hit.object; while (root.parent && root.parent !== editContentGroup) root = root.parent;
  const d = getObjectData(item, { kind: root.userData.kind, id: root.userData.id }), sid = appState.activeSubStepId; if (!d) return true;
  const i = item.assemblySteps.findIndex(s => s.id === sid), name = root.userData.kind === 'fastener' ? (d.label || '固定點') : d.name;
  if (d.stepId === sid) { showToast(`「${name}」已經在步驟 3-${i + 1}`); return true; }
  pushUndoSnapshot('調整物件所屬步驟'); d.stepId = sid; saveLibraryToStorage(); renderAll(false); showToast(`「${name}」改到步驟 3-${i + 1}`);
  return true;
}""", """function paintStepAt(e) {
  const item = getCurrentItem(), pl = editContentGroup.children.filter(c => c.userData?.kind), hs = e?.pointerType === 'touch' ? tolPick(e, pl, true) : raycaster.intersectObjects(pl, true); if (!hs.length) { uPc = null; return true; }
  /* 119U：射線上的物件由近到遠；同一個位置再點一次換下一層（上一下改錯的那件放回原步驟） */
  const roots = []; hs.forEach(h => { let r = h.object; while (r.parent && r.parent !== editContentGroup) r = r.parent; if (r.userData?.kind && !roots.includes(r)) roots.push(r); }); if (!roots.length) return true;
  const sid = appState.activeSubStepId, kOf = r => r.userData.kind + '|' + r.userData.id, ks = roots.map(kOf), cx = Number(e?.clientX), cy = Number(e?.clientY);
  const again = !!uPc && uPc.item === item.id && uPc.sid === sid && Number.isFinite(cx) && Number.isFinite(cy) && Math.hypot(cx - uPc.x, cy - uPc.y) <= 6 && Date.now() - uPc.t < 15000 && ks.length > 1;
  const j = again ? ks.indexOf(uPc.key) : -1, k = again ? (j < 0 ? 0 : (j + 1) % ks.length) : 0, root = roots[k];
  const d = getObjectData(item, { kind: root.userData.kind, id: root.userData.id }); if (!d) return true;
  const i = item.assemblySteps.findIndex(s => s.id === sid), name = root.userData.kind === 'fastener' ? (d.label || '固定點') : d.name, no = id => item.assemblySteps.findIndex(s => s.id === id) + 1;
  let back = null; if (again && uPc.prev && uPc.prev.key !== kOf(root)) { const pd = getObjectData(item, uPc.prev.ref); if (pd && pd.stepId === sid && no(uPc.prev.old) > 0) back = { pd, old: uPc.prev.old, name: uPc.prev.name }; }
  const pre = again ? `${k === 0 ? '回到最上層' : '換到下一層'}：「${name}」` : `「${name}」`, bs = back ? `（「${back.name}」放回步驟 3-${no(back.old)}）` : '';
  uPc = { item: item.id, sid, x: cx, y: cy, t: Date.now(), key: kOf(root), prev: null };
  if (d.stepId === sid && !back) { showToast(`${pre}已經在步驟 3-${i + 1}`); return true; }
  pushUndoSnapshot('調整物件所屬步驟'); if (back) back.pd.stepId = back.old; const mv = d.stepId !== sid; if (mv) { uPc.prev = { ref: { kind: root.userData.kind, id: root.userData.id }, key: kOf(root), old: d.stepId, name }; d.stepId = sid; }
  saveLibraryToStorage(); renderAll(false); showToast(`${pre}${mv ? '改到' : '已經在'}步驟 3-${i + 1}${bs}`);
  return true;
}""")

# ── 4 拆步驟件數 ──
R("  const item = getCurrentItem(), all = splitAll(item), sel = appState.selectedObjs.length, steps = item.assemblySteps;",
  "  const item = getCurrentItem(), all = splitAll(item), sel = appState.selectedObjs.length, steps = item.assemblySteps, selS = uSelSay(item, appState.selectedObjs);")
R("`已選 <b>${sel}</b> 件。選一個步驟移入，或拆成新步驟（會插在原本那一步後面）。`",
  "`已選 <b>${selS}</b>。選一個步驟移入，或拆成新步驟（會插在原本那一步後面）。`")
R("${sel ? `＋ 把選取的 ${sel} 件拆成新步驟` : '先選料，再拆成新步驟'}</button>`;\n};",
  "${sel ? `＋ 把選取的 ${selS}拆成新步驟` : '先選料，再拆成新步驟'}</button>`;\n};")
R("function splitMove(sid, label) { const item = getCurrentItem(); let n = 0; appState.selectedObjs.forEach(r => { const d = getObjectData(item, r); if (d && d.stepId !== sid) { d.stepId = sid; n++; } }); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); splitRender(); showToast(n ? `已把 ${n} 件移到「${label}」` : '這些料本來就在這個步驟'); }",
  "function splitMove(sid, label) { const item = getCurrentItem(); let n = 0; const mvd = []; appState.selectedObjs.forEach(r => { const d = getObjectData(item, r); if (d && d.stepId !== sid) { d.stepId = sid; n++; mvd.push(r); } }); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); splitRender(); showToast(n ? `已把 ${uSelSay(item, mvd)} 移到「${label}」` : '這些料本來就在這個步驟'); }")

# ── 5 複製給 AI 附現場環境 ──
R("${scriptCheckReport(item)}\\n\\n【我的要求】", "${scriptCheckReport(item)}\\n\\n${uEnvText(item)}【我的要求】")
R("下面包含：給 AI 的格式說明、目前工項（劇本格式）、檢查報告。", "下面包含：給 AI 的格式說明、目前工項（劇本格式）、檢查報告${uEnvText(item) ? '、現場環境（參考）' : ''}。")

# ── 6 圖面隱藏／顯示的提示 ──
R("if (v === d.name && !np) return; pushUndoSnapshot('修改圖面設定'); d.name = v; if (np) d.pin = np; saveLibraryToStorage(); syncEditOverlays(); } });",
  "if (v === d.name && !np) return; const _uh = np && !!np.hide !== !!(d.pin && d.pin.hide) ? !!np.hide : null; pushUndoSnapshot('修改圖面設定'); d.name = v; if (np) d.pin = np; saveLibraryToStorage(); syncEditOverlays(); showToast(_uh === null ? '已更新圖面設定' : `已${_uh ? '隱藏' : '顯示'}「${v}」的底圖`); } });")

# ── 8 柱子對齊後的提示 ──
R("if (x && SF_BEAM.some(k => k[0] === w)) showToast(`樑長 ${Math.round(Math.max(x.size[0], x.size[2]))}mm，和牆面淨寬一樣`); });",
  "if (x && SF_BEAM.some(k => k[0] === w)) showToast(`樑長 ${Math.round(Math.max(x.size[0], x.size[2]))}mm，和牆面淨寬一樣`); else if (x && x.fit === w && SF_COL.some(k => k[0] === w)) showToast(`${String(x.name || '柱').trim()}已靠到${SF_COL.find(k => k[0] === w)[1]}`); });")

# ── 9 骨架和同一步驟的料重疊 ──
R("  if (say.length) setTimeout(() => showToast(say.join(''), 'warning'), 2600);",
  "  if (o.dup !== 'add') try { const _uo = uFbOver(item, made); if (_uo) say.push(_uo); } catch (err) { console.warn(err); }\n  if (say.length) setTimeout(() => showToast(say.join(''), 'warning'), 2600);")

JS = r"""
/* ── 119U：第十四輪實測的介面修正（改長度固定頂住的一端、順序畫筆換下一層、拆步驟件數、複製給 AI 附現場、圖面隱藏提示、柱對齊提示、骨架重疊提醒） ── */
/* 2 改長度：哪一端頂住（現場物件或端面接著別的料，1mm 內）就固定那一端 */
function uObbOf(kind, d) { return kind === 'wood' ? makeObb(d.pos, d.rot, d.length / 2, d.h / 2, d.w / 2) : makeObb(d.pos, d.rot, d.w / 2, d.h / 2, d.d / 2); }
function uInObb(O, p, t) { const v = p.clone().sub(O.c); return [0, 1, 2].every(i => Math.abs(v.dot(O.ax[i])) <= O.h[i] + t); }
/* 端面中心往外 1mm 的那一點落在誰裡面：現場物件（看得到的）、其他料、板 */
function uEndHit(item, part, s, skip) {
  const o = uObbOf('wood', part), u = o.ax[0], pr = o.c.clone().addScaledVector(u, s * (part.length / 2 + 1));
  const site = (item.site || []).find(x => x && !x.hide && Array.isArray(x.pos) && Array.isArray(x.size) && [0, 1, 2].every(k => Math.abs(pr.getComponent(k) - x.pos[k]) <= x.size[k] / 2 + 0.05)) || null;
  const parts = item.assemblyItems.filter(q => q !== part && !(skip && skip.has(q)) && uInObb(uObbOf('wood', q), pr, 0.05)), lays = item.extraLayers.filter(l => uInObb(uObbOf('layer', l), pr, 0.05));
  return { s, u, site, parts, lays };
}
function uEndName(v) { const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)], k = a.indexOf(Math.max(...a)); return k === 0 ? (v.x < 0 ? '左端' : '右端') : k === 1 ? (v.y < 0 ? '下端' : '上端') : (v.z < 0 ? '後端' : '前端'); }
function uTouchSay(h) {
  if (h.site) { const n = String(h.site.name || ''); return /牆/.test(n) ? '頂牆' : /樑|梁/.test(n) ? '頂樑' : /柱/.test(n) ? '頂柱' : /地板|地面/.test(n) ? '貼地' : /天花|樓板/.test(n) ? '頂天花' : `頂「${n.replace(/^房間・/, '') || '現場物件'}」`; }
  const q = h.parts[0] || h.lays[0]; return `接著「${(q && q.name) || '料'}」`;
}
/* 會動的那一端接著的續接料（同一條中心線、端面相接），一路接下去；那一串另一頭頂到現場物件就不跟（回傳 null） */
function uChain(item, part, M) {
  const dir = M.u.clone().multiplyScalar(M.s), out = [], seen = new Set([part]); let h = M;
  for (let g = 0; g < 60; g++) {
    const q = h.parts.find(x => { if (seen.has(x) || x.spOff) return false; const a = uObbOf('wood', x).ax[0]; if (Math.abs(a.dot(dir)) < 0.999) return false; const v = new THREE.Vector3(x.pos[0] - part.pos[0], x.pos[1] - part.pos[1], x.pos[2] - part.pos[2]); v.addScaledVector(dir, -v.dot(dir)); return v.length() < 1; });
    if (!q) break; seen.add(q); out.push(q); const a = uObbOf('wood', q).ax[0]; h = uEndHit(item, q, a.dot(dir) > 0 ? 1 : -1, seen); if (h.site) return null;
  }
  return out;
}
function uAnc(item, part, len) {
  const L = Number(part.length), none = { pos: [...part.pos], say: '', go() {} }; if (!(Math.abs(L - len) > 0.01)) return none;
  try {
    const H = [-1, 1].map(s => uEndHit(item, part, s)), hs = H.map(h => !!h.site), hp = H.map(h => !!(h.site || h.parts.length || h.lays.length));
    const fi = hs[0] !== hs[1] ? (hs[0] ? 0 : 1) : !hs[0] && hp[0] !== hp[1] ? (hp[0] ? 0 : 1) : -1; if (fi < 0) return none;
    const F = H[fi], M = H[1 - fi], u = F.u, s = F.s, r10x = v => Math.round(v * 10) / 10, pos = part.pos.map((v, k) => r10x(v + u.getComponent(k) * s * (L - len) / 2)), dv = [0, 1, 2].map(k => u.getComponent(k) * s * (L - len));
    const ch = M.parts.length ? uChain(item, part, M) : [], fol = ch || [], PO = uObbOf('wood', part);
    const plates = fol.length ? item.assemblyItems.filter(q => q.spOff && !fol.includes(q) && q !== part && fol.some(f => obbOverlap(uObbOf('wood', q), uObbOf('wood', f), 1))) : [], all = fol.concat(plates);
    const fx = all.length ? item.fasteners.filter(f => Array.isArray(f.pos) && !uInObb(PO, new THREE.Vector3(...f.pos), 0.5) && all.some(q => uInObb(uObbOf('wood', q), new THREE.Vector3(...f.pos), 1.5))) : [];
    const say = `${uEndName(u.clone().multiplyScalar(s))}${uTouchSay(F)}不動` + (fol.length ? `，另一端接著的 ${fol.length} 支續接料${plates.length ? `和 ${plates.length} 支補強料` : ''}跟著移 ${Math.abs(r10x(L - len))}mm` : '');
    return { pos, say, go() { all.forEach(q => { q.pos = q.pos.map((v, k) => r10x(v + dv[k])); }); fx.forEach(f => { f.pos = f.pos.map((v, k) => r10x(v + dv[k])); }); } };
  } catch (err) { console.warn(err); return none; }
}
/* 3 順序畫筆：上一次點的位置、選到第幾層 */
var uPc = null;
/* 4 拆步驟：料、板、固定點分開數 */
function uSelSay(item, refs) {
  const n = { wood: 0, layer: 0, fastener: 0, other: 0 }; (refs || []).forEach(r => { if (!r) return; if (r.kind in n) n[r.kind]++; else n.other++; });
  const pc = n.wood + n.layer + n.other, ps = [n.wood && `${n.wood} 支料`, n.layer && `${n.layer} 片板`, n.other && `${n.other} 個其他物件`].filter(Boolean), head = !pc ? '' : ps.length > 1 ? `${pc} 件（${ps.join('、')}）` : ps[0];
  return head ? head + (n.fastener ? `＋${n.fastener} 個固定點` : '') : `${n.fastener} 個固定點`;
}
/* 5 複製給 AI：現場環境（參考），劇本格式不變 */
function uEnvText(item) {
  try {
    const r1 = v => Math.round(Number(v) * 10) / 10, S = (item.site || []).filter(x => x && Array.isArray(x.pos) && Array.isArray(x.size)), D = Array.isArray(item.datums) ? item.datums : [], MK = Array.isArray(item.marks) ? item.marks : [], MR = (Array.isArray(item.modRules) ? item.modRules : []).filter(r => r && r.first && r.last);
    if (!S.length && !D.length && !MK.length && !MR.length) return '';
    const L = ['【現場環境（參考，不要寫進劇本）】', '這段只是讓你知道牆、樑、柱在哪；劇本格式沒有這些欄位，不要寫進 JSON。貼回來取代工項時，現場物件和基準面會自動沿用。座標和劇本相同：mm，Y 朝上（地面 y=0），X 向右，Z 向前。'];
    let R = null; try { R = S.length ? roomBox(item) : null; } catch (err) { R = null; }
    if (R) L.push(`房間淨尺寸：寬 ${r1(R.w)} × 深 ${r1(R.d)} × 高 ${r1(R.h)} mm（x ${r1(R.x0)}～${r1(R.x1)}，z ${r1(R.z0)}～${r1(R.z1)}，地面 y=${r1(R.y0)}）`);
    if (S.length) { L.push(`現場物件 ${S.length} 個（中心 [x, y, z]、尺寸 [x, y, z]，mm）：`); S.slice(0, 80).forEach(x => L.push(`- ${String(x.name || '現場物件')}：中心 [${x.pos.map(r1).join(', ')}]，尺寸 [${x.size.map(r1).join(', ')}]${x.hide ? '（目前隱藏）' : ''}`)); if (S.length > 80) L.push(`- 另外 ${S.length - 80} 個省略`); }
    if (D.length) L.push(`基準面 ${D.length} 個：${D.map(d => { let n = ''; try { n = dtName(item, d); } catch (err) { n = ''; } return `「${n || '基準面'}」`; }).join('、')}`);
    if (MK.length) L.push(`墨線 ${MK.length} 條`);
    if (MR.length) { const P = new Map(item.assemblyItems.map(p => [p.instanceId, p])), nm = id => (P.get(id) || {}).name || '料'; L.push(`模數連動規則 ${MR.length} 組（主料變長變短時，中間橫撐依模數自動增減；劇本沒有對應欄位，取代工項後要重新設定）：`);
      MR.slice(0, 40).forEach(r => L.push(`- 頭「${nm(r.first)}」、尾「${nm(r.last)}」：${r.sheetOnly ? '依面材排板' : r.blockOnly ? '面材接縫補料' : `每 ${r1(r.module)}mm 一支${r.sub ? '（格內再分）' : ''}${r.grid && Number.isFinite(Number(r.grid.P)) ? `（面材一格 ${r1(r.grid.P)}mm）` : ''}，中間現有 ${(r.mids || []).length} 支`}；跟著 ${(r.rails || []).length} 支主料`)); if (MR.length > 40) L.push(`- 另外 ${MR.length - 40} 組省略`); }
    return L.join('\n') + '\n\n';
  } catch (err) { console.warn(err); return ''; }
}
/* 9 骨架產生後：新料和同一步驟已有的料重疊（體積超過 1mm³） */
function uFbOver(item, made) {
  const M = new Set(made), nw = made.filter(p => item.assemblyItems.includes(p)); if (!nw.length) return '';
  const old = item.assemblyItems.filter(q => !M.has(q)), hit = [];
  nw.forEach(p => { const a = objExtent(item, { kind: 'wood', id: p.instanceId }); if (!a) return; const A = uObbOf('wood', p);
    old.forEach(q => { if (q.stepId !== p.stepId || hit.includes(q)) return; const b = objExtent(item, { kind: 'wood', id: q.instanceId }); if (!b) return; const v = [0, 1, 2].reduce((t, k) => t * Math.max(0, Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k])), 1); if (v > 1 && obbOverlap(A, uObbOf('wood', q), -0.05)) hit.push(q); }); });
  return hit.length ? `和「${hit[0].name || '料'}」${hit.length > 1 ? `等 ${hit.length} 支料` : ''}重疊，要移開嗎？可以按 Ctrl+Z 復原。` : '';
}
/* ── 119U end ── */
"""
R("/* ── 119T end ── */\n</script>", "/* ── 119T end ── */\n" + JS + "</script>")
open(p, 'w', encoding='utf-8').write(s)
print('post119U ok')
