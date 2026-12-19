import io,sys
# 119D（2026-12-18）基準面／雷射＋墨線 第 4 段：對抗審查 16 條的修正
#  1 雷射點貼在表面上（或在料內 0.5mm 以內）：先把計算用的點沿那一面往外推到 0.05mm，那個物件照樣擋光（🔒1A）
#  2 dtPick：第一個打到的是擁有者自己、但打到的不是這段所在的面＝料背面那段，換下一個候選
#  3 房間重建時拿掉的牆：牆上的墨線算「不在新牆上」，toast 會說
#  4 dtLaser 快取簽章加名稱
#  5 白名單補 dm：先用擁有者目前的尺寸（不會被當成改尺寸而平移）
#  6 面材／接縫短料重產（mrSheets／mrBlocks 換 id）：墨線照順序轉到新的那片；存檔後還有孤兒就再清一次並重存；孤兒、刪步驟都跳 toast
#  7 自動拿掉空的「吊筋」「封板」步驟時，步驟裡還有（擁有者還在的）墨線就不算空
#  8 AI 劇本「取代」：基準面、現場物件上的墨線帶過去；「會保留」清單列出來
#  9 右鍵、中鍵不當成點一下  10 Esc 已被別的處理器用掉就不再處理  11 setTool 切到別的工具＝結束基準面工具
# 12 「貼『…』… +20」改數值時名稱跟著改  13 刪除基準面 toast 附「復原」  14 手機：開基準面先收參考線、開參考線先結束基準面
# 15 電腦版面板最大高度讓開視角列  16 工具開著時雙擊不選料、不轉鏡頭
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
def R(a,b,n=1):
    global s
    c=s.count(a)
    if c!=n: print('post119D 錨點不符（要 %d 次，實際 %d 次）：%r'%(n,c,a[:160])); sys.exit(1)
    s=s.replace(a,b)

# 1) laserVis：雷射點貼在表面上（或在料內 0.5mm 以內）→ 計算用的點沿最近的那一面往外推到 0.05mm（只在面內移動，最多 1mm）
R("  const n = pl.n, B = dtBasis(n), U = B[0], V = B[1], O = dtProj(pl, o), minL = opt && Number.isFinite(opt.min) ? opt.min : 0.5, PI = Math.PI;\n",
  "  const n = pl.n, B = dtBasis(n), U = B[0], V = B[1], O = dtProj(pl, o), minL = opt && Number.isFinite(opt.min) ? opt.min : 0.5, PI = Math.PI;\n"
  "  /* 119D：雷射點剛好在表面上＝當作在外面（容許 -0.5mm），那個物件照樣擋光 */\n"
  "  for (let pass = 0; pass < 3; pass++) { let mv = false; for (const s of solids) { const R = s.R || dtRot(s.rot), h = s.h || s.dm.map(x => x / 2), d = [O[0] - s.pos[0], O[1] - s.pos[1], O[2] - s.pos[2]], lo = [0, 1, 2].map(i => d[0] * R[i] + d[1] * R[3 + i] + d[2] * R[6 + i]); if (lo.every((v, i) => Math.abs(v) < h[i] - 0.5) || !lo.every((v, i) => Math.abs(v) <= h[i] + 0.01)) continue; let bd = Infinity, bm = null; for (let i = 0; i < 3; i++) { const g = lo[i] < 0 ? -1 : 1, N = [R[i] * g, R[3 + i] * g, R[6 + i] * g], dn = N[0] * n[0] + N[1] * n[1] + N[2] * n[2], Np = [N[0] - dn * n[0], N[1] - dn * n[1], N[2] - dn * n[2]], q2 = Np[0] * Np[0] + Np[1] * Np[1] + Np[2] * Np[2]; if (q2 < 1e-4) continue; const t = (h[i] + 0.05 - Math.abs(lo[i])) / q2, dist = t * Math.sqrt(q2); if (dist < bd) { bd = dist; bm = Np.map(x => x * t); } } if (bm && bd <= 1) { for (let k = 0; k < 3; k++) O[k] += bm[k]; mv = true; } } if (!mv) break; }\n")
# 2) dtPick：擁有者自己擋住（打到的不是這段所在的面）也算被擋
R("if (h && h.distance < dist - 1) { const u = h.object.userData || {}, hk = u.site ? 'site' : u.kind, hid = u.site || u.id; if (!(hk === c.s.k && hid === c.s.id)) continue; }",
  "if (h && h.distance < dist - 1) { const u = h.object.userData || {}, hk = u.site ? 'site' : u.kind, hid = u.site || u.id; if (!(hk === c.s.k && hid === c.s.id)) continue; const hn = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null, fs = [c.f, c.k === 'seg' && c.seg ? c.seg.f2 : null].filter(Boolean); if (!hn || !fs.some(f => { const q = dtFaceN(c.s, f); return q[0] * hn.x + q[1] * hn.y + q[2] * hn.z > 0.9; })) continue; }")
# 3) 房間重建拿掉的牆：算 roomGone（toast 會說「M 條不在新牆上，已移除」）
R("if (!nw) return out.push(m);", "if (!nw) { if (o && o.room && (item.site || []).some(x => x.room)) { r.gone++; return; } return out.push(m); }")
# 4) dtLaser 快取簽章加名稱
R("solids.map(s => [s.k, s.id, s.pos, s.rot, s.dm])", "solids.map(s => [s.k, s.id, s.pos, s.rot, s.dm, s.name])")
# 5) 白名單補 dm：先用擁有者目前的尺寸
R("function mkClean(list) {", "function mkClean(list, src) {")
R("const dm = isVec3(m.dm) && m.dm.every(x => x > 0) ? [...m.dm] : [0, 1, 2].map(i => Math.max(0.1, 2 * Math.max(Math.abs(m.a[i]), Math.abs(m.b[i]))));",
  "const dm = isVec3(m.dm) && m.dm.every(x => x > 0) ? [...m.dm] : (src && typeof src === 'object' ? (() => { const o = m.own, L = o.k === 'wood' ? src.assemblyItems : o.k === 'layer' ? src.extraLayers : src.site, d = Array.isArray(L) ? L.find(x => x && (o.k === 'wood' ? x.instanceId : x.id) === o.id) : null, v = !d ? null : o.k === 'wood' ? [d.length, d.h, d.w] : o.k === 'layer' ? [d.w, d.h, d.d] : d.size; return Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && Number.isFinite(x) && x > 0) ? [...v] : null; })() : null) || [0, 1, 2].map(i => Math.max(0.1, 2 * Math.max(Math.abs(m.a[i]), Math.abs(m.b[i]))));")
R("const datums = dtClean(raw.datums), marks = mkClean(raw.marks);", "const datums = dtClean(raw.datums), marks = mkClean(raw.marks, raw);")
# 6) toast：刪步驟、擁有者不見了也要說
R("  if (r.cut) L.push(`料變短，有 ${r.cut} 條墨線已不在料上，已移除（可復原）`);\n  return L.join('；');",
  "  if (r.cut) L.push(`料變短，有 ${r.cut} 條墨線已不在料上，已移除（可復原）`);\n  if (r.step) L.push(`刪掉的步驟裡有 ${r.step} 條墨線，一起移除（可復原）`);\n  if (r.swept) L.push(`有 ${r.swept} 條墨線所在的物件已經不在了，一起移除（可復原）`);\n  return L.join('；');")
#    存檔後（原本的存檔裡可能重產面材、清掉找不到加工來源的料）還有孤兒 → 清掉、重存一次、算進 toast
R("const v = _s.apply(this, a); mkRecap(); if (r) mkFixToast(r); return v; };",
  "const v = _s.apply(this, a); try { const it2 = getCurrentItem(), n2 = it2 ? mkSweep(it2) : 0; if (n2) { r = r || { room: 0, roomGone: 0, cut: 0, swept: 0, step: 0 }; r.swept += n2; _s.apply(this, a); } } catch (e) { console.error(e); } mkRecap(); if (r) mkFixToast(r); return v; };")
# 7) 自動拿掉空的「吊筋」「封板」步驟：步驟裡還有（擁有者還在的）墨線就不算空（跟備忘、尺寸一樣）
R("(item.dims || []).some(x => x && x.stepId === id) || (item.modRules || []).some(r => r && ((r.sheet && r.sheet.stepId === id)",
  "(item.dims || []).some(x => x && x.stepId === id) || (item.marks || []).some(x => x && x.stepId === id && mkOwner(item, x.own)) || (item.modRules || []).some(r => r && ((r.sheet && r.sheet.stepId === id)")
R("(item.dims || []).some(x => x && x.stepId === id); if ((hs.has(appState.activeSubStepId)",
  "(item.dims || []).some(x => x && x.stepId === id) || (item.marks || []).some(x => x && x.stepId === id && mkOwner(item, x.own)); if ((hs.has(appState.activeSubStepId)")
# 8) AI 劇本「取代」：基準面、現場物件上的墨線帶過去
R("  ['site', 'guides', 'fixTypes'].forEach(k => { if (Array.isArray(cur[k]) && cur[k].length) it[k] = cl(cur[k]); });\n",
  "  ['site', 'guides', 'fixTypes'].forEach(k => { if (Array.isArray(cur[k]) && cur[k].length) it[k] = cl(cur[k]); });\n"
  "  if (Array.isArray(cur.datums) && cur.datums.length) it.datums = cl(cur.datums); { const sm = (cur.marks || []).filter(m => m && m.own && m.own.k === 'site' && (cur.site || []).some(x => x.id === m.own.id)); if (sm.length) it.marks = cl(sm).map(m => ({ ...m, stepId: ms(m.stepId) })); }\n")
R("  if (n(cur.guides)) k.push(`參考線 ${n(cur.guides)} 條`);",
  "  if (n(cur.guides)) k.push(`參考線 ${n(cur.guides)} 條`); if (n(cur.datums)) k.push(`基準面 ${n(cur.datums)} 個`); { const sm = (cur.marks || []).filter(m => m && m.own && m.own.k === 'site').length; if (sm) k.push(`現場物件上的墨線 ${sm} 條`); }")
# 9) 右鍵、中鍵放開不當成點一下
R("{ const _et = editTap; editTap = function (e) { if (DT.on && appState.viewMode === 'edit' && appState.editStep === 3) return dtTap(e); return _et(e); }; }",
  "{ const _et = editTap; editTap = function (e) { if (DT.on && appState.viewMode === 'edit' && appState.editStep === 3) return e && e.button > 0 ? undefined : dtTap(e); return _et(e); }; }")
# 10) Esc（或其他鍵）已經被前面的處理器用掉（關右鍵選單、快捷鍵一覽、參考線面板）就不再處理
R("  if (!DT.on || appState.viewMode !== 'edit' || appState.editStep !== 3) return;\n  const tg = e.target; if (tg && (tg.tagName === 'INPUT'",
  "  if (!DT.on || e.defaultPrevented || appState.viewMode !== 'edit' || appState.editStep !== 3) return;\n  const tg = e.target; if (tg && (tg.tagName === 'INPUT'")
# 12) 「貼『…』… +20」：改數值時偏移與名稱跟著改（使用者自己改過的名稱不動）
R("  else o.v = r10(val);\n  if (Array.isArray(d.o)) o.o = dtProj(dtPlane(o), d.o).map(r10);",
  "  else { o.v = r10(val); const fm = d.src && typeof d.name === 'string' ? /(頂面|底面|前面|後面|左面|右面) [+-]?\\d+(?:\\.\\d+)?$/.exec(d.name) : null; if (fm) o.src = { ...d.src, off: r10((Number(d.src.off) || 0) + (val - d.v) * (['頂面', '右面', '前面'].includes(fm[1]) ? 1 : -1)) }; }\n"
  "  if (o.src && typeof d.name === 'string') { const nm = /^(貼『[^』]*』(?:頂面|底面|前面|後面|左面|右面)) [+-]?\\d+(?:\\.\\d+)?$/.exec(d.name); if (nm) { const f = Number(o.src.off) || 0; o.name = `${nm[1]} ${f >= 0 ? '+' : ''}${f}`.slice(0, 30); } }\n"
  "  if (Array.isArray(d.o)) o.o = dtProj(dtPlane(o), d.o).map(r10);")
R("  const { id, name, hide, ...rest } = d; dtReset(); DT.sub = 'new'; DT.edit = id;", "  const { id, hide, ...rest } = d; dtReset(); DT.sub = 'new'; DT.edit = id;")
R("if (old) { ['ax', 'v', 'n', 'src', 'laser', 'o'].forEach(k => { delete old[k]; }); Object.assign(old, d); }",
  "if (old) { ['ax', 'v', 'n', 'src', 'laser', 'o'].forEach(k => { delete old[k]; }); Object.assign(old, d); if (old.name && typeof dr.name === 'string' && dr.name && dr.name !== old.name) old.name = dr.name; }")
# 13) 刪除基準面：toast 附「復原」（電腦版也有）
R("  if (act === 'del') { if (DT.lz === d.id || DT.edit === d.id) dtReset(); dtChanged('刪除基準面', () => { item.datums = L.filter(x => x !== d); }); return showToast('已刪除基準面，彈好的墨線會留著'); }",
  "  if (act === 'del') return dtDel(d);")
# 14) 手機：開基準面先收參考線；按參考線先結束基準面（同時只開一個面板）
R("  toSelectTool(); try { transformControls.detach(); } catch {} appState.selectedObjs = [];\n  DT.on = true;",
  "  toSelectTool(); try { transformControls.detach(); } catch {} appState.selectedObjs = [];\n  if (PHONE_MQ.matches && guideOpen) { guideOpen = false; syncGuide(true); }\n  DT.on = true;")
R("if (DT.on && !['datum', 'guide'].includes(b.dataset.pal)) dtEnd(); }, true);",
  "if (DT.on && b.dataset.pal !== 'datum' && (b.dataset.pal !== 'guide' || PHONE_MQ.matches)) dtEnd(); }, true);")
# 15) 電腦版面板最大高度：底邊停在離畫布底 264px，讓開視角列（離底 196–246px）
R("#datum-panel{position:absolute;right:14px;top:56px;z-index:9;width:318px;max-height:calc(100% - 270px);",
  "#datum-panel{position:absolute;right:14px;top:56px;z-index:9;width:318px;max-height:calc(100% - 320px);")
# 16) 工具開著時雙擊不選料、不轉鏡頭
R("if (appState.viewMode !== 'edit' || ghost || appState.assemblyTool === 'fastener' || appState.assemblyTool === 'note') return;",
  "if (appState.viewMode !== 'edit' || ghost || appState.assemblyTool === 'fastener' || appState.assemblyTool === 'note' || (typeof DT === 'object' && DT.on)) return;")
JS = r'''
/* ── 119D. 對抗審查修正（包裝層都在最外面） ── */
/* 面材（mrSheets）、接縫短料（mrBlocks）重產會換新 id：舊的第 i 片上的墨線轉到新的第 i 片（局部座標不變，跟著那片走） */
function mkReown(item, k, oldIds, newIds) {
  const M = item && item.marks; if (!Array.isArray(M) || !M.length || !Array.isArray(oldIds) || !Array.isArray(newIds)) return 0;
  const have = new Set(k === 'wood' ? (item.assemblyItems || []).map(p => p.instanceId) : (item.extraLayers || []).map(l => l.id)), map = new Map();
  oldIds.forEach((id, i) => { const nw = newIds[i]; if (id && nw && id !== nw && !have.has(id) && have.has(nw)) map.set(id, nw); });
  if (!map.size) return 0;
  let n = 0;
  M.forEach(m => { if (m.own && m.own.k === k && map.has(m.own.id)) { m.own = { k, id: map.get(m.own.id) }; n++; } });
  return n;
}
{ const _msh = mrSheets; mrSheets = function (item, r, ...a) { const old = r && Array.isArray(r.layerIds) ? [...r.layerIds] : []; const v = _msh.call(this, item, r, ...a); try { mkReown(item, 'layer', old, r && r.layerIds); } catch (e) { console.warn(e); } return v; }; }
{ const _mbk = mrBlocks; mrBlocks = function (item, r, ...a) { const old = r && Array.isArray(r.blockIds) ? [...r.blockIds] : []; const v = _mbk.call(this, item, r, ...a); try { mkReown(item, 'wood', old, r && r.blockIds); } catch (e) { console.warn(e); } return v; }; }
/* 刪除基準面：不跳確認，toast 附「復原」 */
function dtDel(d) {
  const item = getCurrentItem(); if (!item || !d) return;
  if (DT.lz === d.id || DT.edit === d.id) dtReset();
  dtChanged('刪除基準面', () => { item.datums = (item.datums || []).filter(x => x !== d); });
  showToast('已刪除基準面，彈好的墨線會留著'); mkUndoBtn();
}
/* 用鍵盤或右鍵選單切到別的工具（固定點、尺寸、順序畫筆…）＝結束基準面工具 */
{ const _stl = setTool; setTool = function (tool, ...a) { if (tool !== 'translate' && typeof DT === 'object' && DT.on) dtEnd(); return _stl.call(this, tool, ...a); }; }
/* 手機：按畫面上的「參考線」也一樣先結束基準面 */
document.getElementById('btn-guide')?.addEventListener('click', () => { if (DT.on && PHONE_MQ.matches && !guideOpen) dtEnd(); }, true);
/* ── 119D end ── */
'''
R("/* ── 119C end ── */\n", "/* ── 119C end ── */\n" + JS.lstrip('\n'))
if crlf: s=s.replace('\n','\r\n')
io.open(p,'w',encoding='utf-8',newline='').write(s); print('post119D ok')
