# 120J：第二十四輪（修正驗收）報告的 3 項中度、4 項低度問題。
# 中 1 「取代舊的那套」沒刪掉舊天花在柱邊挖出來的那一小塊板（衍生板 colOf）：舊規則一刪，衍生板變成一般的板留下來，和新的板重疊。
#      → 問取代時，要刪的料／板的衍生料／板（colOf 指到要刪的）一起刪；完成提示的件數只算原本那幾支、那幾片。
# 中 2 柱子移到骨架中間，續接補強料（spOff）沒避開：120H 只截主料、橫撐、接縫短料。
#      → 同一套骨架（fg 一樣）的續接補強料也截到柱面；整支都在柱子裡（截完不到 3 cm）的先收起來（item.colHid），柱子移走再放回去。
# 中 3 手機「放一支角材 → 放置」把料放進房間牆角、一半在牆裡：預設房間只有後牆、左牆，wSpot 找「被牆圍住」的空位時，
#      剛好在牆面上的點兩邊都算到牆，被當成圍住，又沒有不撞牆的位置，就拿了撞牆的那個點。
#      → 牆面附近（2mm 內）的點不算；找不到不撞牆的位置就不改原本的位置。
# 低 4 手機建房間後，關掉現場面板畫布變高，鏡頭沒重新對準，變回牆角近景 → 對準房間後鏡頭沒被動過，畫布大小一變就重新對準。
# 低 5 畫骨架（平面）的 Z 箭頭朝上寫「Z 後」，讀數卻是往下（往前）變大 → 箭頭改朝下、寫「Z 前」，和數字變大的方向一致。
# 低 6 依面材排骨架做地板，「每片面材內再分」預設空白（天花有自動填 366.4 一類的數字）→ 水平的面（地板、平台）也自動填。
# 另（120H 的漏洞，這輪查到）：存檔讀回（重新整理頁面、匯入）時 validateWorkItem 只留認得的欄位，避柱的記號（規則 col、料 col／colOf、
#      板 col／colOf、固定點 col）全被丟掉：讀回後柱子再移動就不會更新，挖出來的小塊變成一般的板。→ 讀檔時把這些記號（檢查過格式）留下來。
# 低 7 加工件表單提示「再按一次「加入裁切」」，按鈕叫「加入裁切計畫」→ 改成按鈕上的字。
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read().replace('\r\n', '\n')
def R(old, new):
    global s
    n = s.count(old)
    if n != 1:
        print('anchor count', n, ':', old[:80]); sys.exit(1)
    s = s.replace(old, new)
JS = []

# 中 1：完成提示的件數只算原本的料／板（衍生料、衍生板是同一支、同一片挖出來的）
R("""n = { w: gone.filter(q => !Hd.has(q.instanceId)).length, l: item.extraLayers.filter(l => Ld.has(l.id)).length, h: d.nh || 0 }""",
  """n = { w: gone.filter(q => !Hd.has(q.instanceId) && !q.colOf).length, l: item.extraLayers.filter(l => Ld.has(l.id) && !l.colOf).length, h: d.nh || 0 }""")
JS.append(r"""/* 120J 中 1：取代舊的那套時，舊那套避柱挖出來的衍生料、衍生板一起刪 */
function colDelKids(item, d) {
  if (!item || !d || !Array.isArray(d.w) || !Array.isArray(d.l)) return d; const W = new Set(d.w), L = new Set(d.l);
  item.assemblyItems.forEach(q => { if (q.colOf && W.has(q.colOf) && !W.has(q.instanceId)) { W.add(q.instanceId); d.w.push(q.instanceId); } });
  item.extraLayers.forEach(l => { if (l.colOf && L.has(l.colOf) && !L.has(l.id)) { L.add(l.id); d.l.push(l.id); } }); return d;
}
{ const _fd = fgDupAsk; fgDupAsk = function (o, d) { try { colDelKids(getCurrentItem(), d); } catch (e) { console.warn(e); } return _fd.apply(this, arguments); }; }""")

# 中 2：同一套骨架的續接補強料也避柱
R("""R = (item.modRules || []).filter(r => r && r.col), mw = new Set(R.flatMap(colMem)), ml = new Set(R.flatMap(r => r.layerIds || []));""",
  """R = (item.modRules || []).filter(r => r && r.col), mw = new Set([...R.flatMap(colMem), ...(typeof colSpl === 'function' ? colSpl(item, R) : [])]), ml = new Set(R.flatMap(r => r.layerIds || []));
  if (Array.isArray(item.colHid)) { item.assemblyItems.push(...item.colHid.filter(q => q && mw.has(q.instanceId))); delete item.colHid; } /* 120J 收起來的續接補強料先放回去 */""")
R("""const ids = new Set(R.flatMap(colMem)); [...ids].map(id => byId.get(id)).filter(p => p && !p.spOff).forEach(p => colTrim(item, p, C, S));""",
  """const ids = new Set(R.flatMap(colMem)); [...ids].map(id => byId.get(id)).filter(p => p && !p.spOff).forEach(p => colTrim(item, p, C, S)); if (typeof colSplTrim === 'function') colSplTrim(item, R, C, S);""")
JS.append(r"""/* 120J 中 2：續接補強料（同一套骨架 fg）也截到柱面；整支在柱子裡的收進 item.colHid，下次重排先放回去 */
function colSpl(item, R) { const fg = new Set(R.map(r => r.fg).filter(Boolean)); if (!fg.size) return []; return [...item.assemblyItems, ...(Array.isArray(item.colHid) ? item.colHid : [])].filter(p => p && p.spOff && fg.has(p.fg)).map(p => p.instanceId); }
function colSplTrim(item, R, C, S) {
  const ids = new Set(colSpl(item, R)); if (!ids.size) return;
  item.assemblyItems.filter(p => ids.has(p.instanceId)).forEach(p => { if (colTrim(item, p, C, S) || !colAx(p.rot)) return; const b = colBoxW(p); if (!C.some(c => [0, 1, 2].every(k => colOv(b, c, k)))) return;
    const i = item.assemblyItems.indexOf(p); if (i < 0) return; item.assemblyItems.splice(i, 1); (item.colHid = item.colHid || []).push(p); S.cuts.add(p.cutReqId);
    appState.selectedObjs = (appState.selectedObjs || []).filter(x => x.id !== p.instanceId); });
}
{ const _cs = colSig; colSig = function (item) { return _cs.apply(this, arguments) + '|' + (Array.isArray(item.colHid) ? item.colHid.map(p => p.instanceId).join() : ''); }; }""")

# 另：讀檔時留下避柱的記號
JS.append(r"""/* 120J：validateWorkItem 只留認得的欄位 → 避柱的記號、收起來的續接補強料也要留（格式檢查過） */
function colKeep(raw, item) {
  if (!raw || !item) return; const S = v => typeof v === 'string' && v.length <= 120, N = Number.isFinite, V3 = v => Array.isArray(v) && v.length === 3 && v.every(N), by = (L, k) => new Map((Array.isArray(L) ? L : []).filter(x => x && typeof x === 'object' && S(x[k])).map(x => [x[k], x]));
  const rR = by(raw.modRules, 'id'); (item.modRules || []).forEach(r => { const o = rR.get(r.id); if (o && o.col === 1) r.col = 1; });
  const rW = by(raw.assemblyItems, 'instanceId'); item.assemblyItems.forEach(p => { const o = rW.get(p.instanceId); if (!o) return; if (S(o.colOf)) p.colOf = o.colOf; const c = o.col;
    if (c && typeof c === 'object' && N(c.len) && c.len > 0) p.col = { len: c.len, o: V3(c.o) ? [...c.o] : [0, 0, 0], fo: V3(c.fo) ? [...c.fo] : [0, 0, 0], fx: (Array.isArray(c.fx) ? c.fx : []).filter(S).slice(0, 40), cut: S(c.cut) ? c.cut : p.cutReqId, ...(S(c.raw) ? { raw: c.raw } : {}), cname: typeof c.cname === 'string' ? c.cname.slice(0, 60) : '', ...(typeof c.name === 'string' ? { name: c.name.slice(0, 80) } : {}), ...(N(c.tl) ? { tl: c.tl } : {}) }; });
  const rL = by(raw.extraLayers, 'id'); item.extraLayers.forEach(l => { const o = rL.get(l.id); if (!o) return; if (S(o.colOf)) l.colOf = o.colOf; const c = o.col; if (c && typeof c === 'object' && N(c.w) && N(c.d) && c.w > 0 && c.d > 0) l.col = { w: c.w, d: c.d, o: V3(c.o) ? [...c.o] : [0, 0, 0], ...(N(c.tw) ? { tw: c.tw } : {}), ...(N(c.td) ? { td: c.td } : {}) }; });
  const rF = by(raw.fasteners, 'id'); (item.fasteners || []).forEach(f => { const o = rF.get(f.id); if (o && o.col && V3(o.col.o)) f.col = { o: [...o.col.o] }; });
  if (Array.isArray(raw.colHid) && raw.colHid.length) { const ids = new Set(item.assemblyItems.map(p => p.instanceId)), steps = new Set((item.assemblySteps || []).map(s => s.id));
    const L = raw.colHid.filter(p => p && typeof p === 'object' && S(p.instanceId) && !ids.has(p.instanceId) && V3(p.pos) && V3(p.rot) && [p.length, p.w, p.h].every(v => N(v) && v > 0) && V3(p.spOff)).slice(0, 200).map(p => ({ instanceId: p.instanceId, stepId: steps.has(p.stepId) ? p.stepId : (item.assemblySteps[0] || {}).id, cutReqId: S(p.cutReqId) ? p.cutReqId : '', name: typeof p.name === 'string' ? p.name.slice(0, 80) : '續接補強料', w: p.w, h: p.h, length: p.length, pos: [...p.pos], rot: [...p.rot], color: sanitizeColor(p.color, '#e09f3e'), spOff: [...p.spOff], ...(S(p.fg) ? { fg: p.fg } : {}), ...(S(p.at) ? { at: p.at } : {}), ...(N(p.spL) ? { spL: p.spL } : {}) }));
    if (L.length) item.colHid = L; }
}
{ const _vw = validateWorkItem; validateWorkItem = function (raw) { const r = _vw.apply(this, arguments); try { if (r && r.ok) colKeep(raw, r.item); } catch (e) { console.warn(e); } return r; }; }""")

# 中 3：新放的料不要被送進牆角
R("""for (let x = lo[0]; x <= hi[0]; x += st) for (let z = lo[1]; z <= hi[1]; z += st) { const e = en(x, z);""",
  """for (let x = lo[0]; x <= hi[0]; x += st) for (let z = lo[1]; z <= hi[1]; z += st) { const e = B.some(b => b.wall && x > b.min[0] - 2 && x < b.max[0] + 2 && z > b.min[2] - 2 && z < b.max[2] + 2) ? 0 : en(x, z); /* 120J 牆面上的點不算被圍住 */""")
R("""const p = fit.find(p => !used.some(u => over(bx(p[0], p[1]), u))) || fit[0] || g[0];""",
  """const p = fit.find(p => !used.some(u => over(bx(p[0], p[1]), u))) || fit[0]; /* 120J 沒有不撞牆的位置就不改 */""")

# 低 4：對準房間後畫布大小改變（手機關掉現場面板）→ 鏡頭沒動過就重新對準
JS.append(r"""/* 120J 低 4：建房間對準整間房之後，畫布變大變小（手機關掉現場面板）鏡頭沒被動過就重新對準 */
let sfLast = null; const sfSig = () => [...editCamera.position.toArray(), ...editOrbit.target.toArray(), editCamera.zoom || 1].map(v => Math.round(v)).join();
/* 直式（畫布比較高）時，整間房（含牆、樓板的外框）一定要都在畫面裡：有角跑出去就往後拉 */
function sfFitAll() {
  const cam = editCamera, list = (getCurrentItem()?.site || []).filter(x => !x.hide); if (!cam.isPerspectiveCamera || !list.length || !((cam.aspect || 1) < 1)) return; const P = [];
  list.forEach(x => { for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) P.push(new THREE.Vector3(x.pos[0] + sx * x.size[0] / 2, x.pos[1] + sy * x.size[1] / 2, x.pos[2] + sz * x.size[2] / 2)); });
  const t = editOrbit.target.clone(); for (let i = 0; i < 8; i++) { cam.updateMatrixWorld(true); const m = Math.max(...P.map(p => { const q = p.clone().project(cam); return q.z > 1 ? 9 : Math.max(Math.abs(q.x), Math.abs(q.y)); })); if (m <= 0.96) break; const d = cam.position.clone().sub(t); cam.position.copy(t).addScaledVector(d, Math.min(1.6, m / 0.92)); }
  if (cam.far < cam.position.distanceTo(t) * 3) { cam.far = cam.position.distanceTo(t) * 4; cam.updateProjectionMatrix(); } editOrbit.update();
}
{ const _sf = siteFrame; siteFrame = function () { const r = _sf.apply(this, arguments); try { sfFitAll(); sfLast = sfSig(); } catch (e) { console.warn(e); } return r; }; }
try { let w0 = 0, h0 = 0; new ResizeObserver(() => { const el = editRenderer.domElement, w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const ch = Math.abs(h - h0) > 20 || Math.abs(w - w0) > 20; w0 = w; h0 = h; if (!ch || !sfLast || !editCamera.isPerspectiveCamera) return;
  requestAnimationFrame(() => { if (!sfLast || sfLast !== sfSig()) { sfLast = null; return; } editCamera.aspect = w / h; editCamera.updateProjectionMatrix(); siteFrame(); }); }).observe(editRenderer.domElement); } catch (e) { console.warn(e); }""")

# 低 5：平面圖的 Z 箭頭朝下（往前），和讀數變大的方向一致
R("""g.lineTo(o0[0], o0[1] - 46); g.stroke(); g.font""", """g.lineTo(o0[0], o0[1] + (plan ? 46 : -46)); g.stroke(); g.font""")
R("""g.fillText(plan ? 'Z 後' : 'Y 上', o0[0] - 12, o0[1] - 52)""", """g.fillText(plan ? 'Z 前' : 'Y 上', o0[0] - 12, o0[1] + (plan ? 60 : -52))""")

# 低 6：水平的面（地板、平台）也自動填「每片面材內再分」
R("""const n = (at === 'ceil' || c < -0.7) && P > 0""", """const n = (at === 'ceil' || at === 'floor' || Math.abs(c) > 0.7) && P > 0""")

# 低 7：提示寫按鈕上的字
R("""'加入裁切')) return;""", """'加入裁切計畫')) return;""")

s = s.replace('/* ── 120I end ── */\n', '/* ── 120I end ── */\n' + '\n'.join(JS) + '\n/* ── 120J end ── */\n', 1)
if '/* ── 120J end ── */' not in s: print('no 120I end'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s)
print('post120J ok')
