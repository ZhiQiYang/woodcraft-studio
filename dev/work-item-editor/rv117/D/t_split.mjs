// 117D 回歸測試：拆步驟模式的標示（D116-split-mk0-NaN、D116-split-select-tint-lost）
// 照 buildEditScene 真正的先後順序：populateNodeObjects 選取標示 → syncEditOverlays→runStructureCheck 撞到／懸空標示 → 包裝裡的 splitTint；
// 之後清單滑過／滑開、按「記住講解視角」不重建重標。函式從模組抽出，並載入 117D 附加的包裝（重新指定 markMesh、splitTint）。
// 用法（scratchpad）：MOD=rv117/D/mod.mjs node rv117/D/t_split.mjs
import fs from 'fs'; import * as THREE from 'three';
const M = fs.readFileSync(process.env.MOD || 'rv117/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n');
const fn = (name) => { const LN = M.split('\n'), i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('找不到 ' + name); const L0 = LN[i].trimEnd(); if (L0.endsWith('}') && !L0.endsWith('{')) return LN[i]; const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { out.push(LN[k]); if (LN[k] === '}') break; } return out.join('\n'); };
const blk = (a, b) => { const i = M.indexOf(a), j = M.indexOf(b, i); return i < 0 || j < 0 ? '' : M.slice(i, j); };
const W117 = blk('/* ── 117D 拆步驟模式的標示', '/* ── 117D end ── */');
let pass = 0, fail = 0; const ok = (c, m, d = '') => { if (c) pass++; else { fail++; console.log('✗', m, d); } };
ok(!!W117, '模組裡要有 117D 包裝');
const SPLIT_COL = eval(M.match(/const SPLIT_COL = (\[[^\]]*\]);/)[1]);
const SELW = M.match(/isSelected\('wood', part\.instanceId\)\) markMesh\(m, '(#[0-9a-f]{6})', ([\d.]+)\);/).slice(1);
const SELL = M.match(/isSelected\('layer', layer\.id\)\) markMesh\(m, '(#[0-9a-f]{6})', ([\d.]+)\);/).slice(1);
const CL = M.match(/markMesh\(m, is\.type === 'clash' \? '(#[0-9a-f]{6})' : '(#[0-9a-f]{6})', ([\d.]+)\)/).slice(1);
const HOV = M.match(/markMesh\(mesh, '(#[0-9a-f]{6})', ([\d.]+), hoverSaved\)/).slice(1);
// 燈光、光照公式（同 rv116/D/t_hl.mjs、rv116/rv/ui_split_sel.mjs）
const num = (re) => M.match(re).slice(1).map(Number);
const [A] = num(/editScene\.add\(new THREE\.AmbientLight\(0xffffff, ([\d.]+)\)/), [Gh, H] = num(/new THREE\.HemisphereLight\(0xffffff, (0x[0-9a-f]+), ([\d.]+)\)\);\s*\nconst editDirLight/), [D] = num(/const editDirLight = new THREE\.DirectionalLight\(0xffffff, ([\d.]+)\)/), Lv = num(/editDirLight\.position\.set\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/);
const nL = Math.hypot(...Lv), dir = Lv.map(x => x / nL), G = new THREE.Color(Gh);
const srgb = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };
const shade = (mat, nrm = [0, 1, 0]) => { const t = 0.5 * nrm[1] + 0.5, g = [G.r, G.g, G.b], c = [mat.color.r, mat.color.g, mat.color.b], e = [mat.emissive.r, mat.emissive.g, mat.emissive.b];
  return c.map((x, i) => { const irr = A + H * (g[i] * (1 - t) + t) + D * Math.max(0, nrm.reduce((s, a, k) => s + a * dir[k], 0)); return srgb(x * (1 - mat.metalness) * irr / Math.PI + e[i] * mat.emissiveIntensity); }); };
const dE = (a, b) => Math.hypot(...a.map((v, i) => (v - b[i]) * 255));
const fin = (c) => [c.r, c.g, c.b].every(Number.isFinite);

function setup(splitMode) {
  const item = { assemblySteps: SPLIT_COL.map((_, i) => ({ id: 's' + i })), assemblyItems: [], extraLayers: [], fasteners: [] };
  const g = new THREE.Group(), appState = { splitMode, selectedObjs: [] };
  const isSelected = (k, id) => appState.selectedObjs.some(s => s.kind === k && s.id === id);
  const getObjectData = (it, r) => r.kind === 'wood' ? it.assemblyItems.find(p => p.instanceId === r.id) : r.kind === 'layer' ? it.extraLayers.find(l => l.id === r.id) : it.fasteners.find(f => f.id === r.id);
  const F = new Function('THREE', 'sanitizeColor', 'appState', 'getCurrentItem', 'getObjectData', 'editContentGroup', 'SPLIT_COL', 'isSelected',
    [fn('createBoxMesh'), fn('markMesh'), fn('markRestore'), fn('splitTint'), W117].join('\n') + '\nreturn { createBoxMesh, get markMesh() { return markMesh; }, markRestore, get splitTint() { return splitTint; } };')(THREE, (c, d) => c || d, appState, () => item, getObjectData, g, SPLIT_COL, isSelected);
  const R = {}; // R[i] = { wsel, wcl, wfl, wpl, lsel, lpl, fsel, fpl }
  SPLIT_COL.forEach((col, i) => {
    const sid = 's' + i, r = R[i] = {};
    const wood = (key) => { const id = key + i; item.assemblyItems.push({ instanceId: id, stepId: sid }); const m = F.createBoxMesh(2424, 36, 30, '#e09f3e'); m.userData = { kind: 'wood', id, stepId: sid }; g.add(m); return m; };
    const layer = (key) => { const id = key + i; item.extraLayers.push({ id, stepId: sid }); const m = F.createBoxMesh(910, 9, 1820, '#ece8df', 0.9, 0x475569, null, true); m.userData = { kind: 'layer', id, stepId: sid }; g.add(m); return m; };
    const fast = (key, sel) => { const id = key + i; item.fasteners.push({ id, stepId: sid }); const gg = new THREE.Group(); gg.add(new THREE.Mesh(new THREE.SphereGeometry(sel ? 13 : 10, 12, 12), new THREE.MeshStandardMaterial({ color: sel ? '#38bdf8' : '#f59e0b', emissive: sel ? '#0284c7' : '#000000', emissiveIntensity: sel ? 0.85 : 0.55 }))); gg.userData = { kind: 'fastener', id, stepId: sid }; g.add(gg); return gg; };
    r.wsel = wood('ws'); r.wcl = wood('wc'); r.wfl = wood('wf'); r.wpl = wood('wp'); r.lsel = layer('ls'); r.lpl = layer('lp'); r.fsel = fast('fs', true); r.fpl = fast('fp', false);
    appState.selectedObjs.push({ kind: 'wood', id: 'ws' + i }, { kind: 'layer', id: 'ls' + i }, { kind: 'fastener', id: 'fs' + i });
    // populateNodeObjects：已選取
    F.markMesh(r.wsel, SELW[0], +SELW[1]); F.markMesh(r.lsel, SELL[0], +SELL[1]);
    // syncEditOverlays → runStructureCheck：撞到、懸空
    F.markMesh(r.wcl, CL[0], +CL[2]); F.markMesh(r.wfl, CL[1], +CL[2]);
  });
  return { F, g, R, appState };
}
const mats = (o) => { const a = []; o.traverse(x => { if (x.material && !Array.isArray(x.material)) a.push(x.material); }); return a; };
const top = (o) => o.isMesh ? o.material : o.children[0].material;

// ── 拆步驟模式 ──
{
  const { F, g, R } = setup(true);
  F.splitTint();
  let nan = 0, mkBad = 0, worstW = 1e9, worstL = 1e9, worstF = 1e9, kept = 0, plainOk = 0, hovRes = 0, remarkOk = 0, edgeOk = 0;
  for (const o of g.children) for (const t of mats(o)) { if (!fin(t.color)) nan++; if (t.emissive && !t.userData.mk0?.isColor) mkBad++; }
  ok(nan === 0, 'splitTint 後顏色不可有 NaN', nan); ok(mkBad === 0, 'splitTint 後每個會發光的材質 mk0 都要是 Color（步驟色）', mkBad);
  SPLIT_COL.forEach((col, i) => {
    const r = R[i], sc = new THREE.Color(col);
    // 選取在步驟色上明顯（頂面色差 ≥50）：角材、面材、固定點
    const dw = dE(shade(top(r.wsel)), shade(top(r.wpl))), dl = dE(shade(top(r.lsel)), shade(top(r.lpl))), df = dE(shade(top(r.fsel)), shade(top(r.fpl)));
    worstW = Math.min(worstW, dw); worstL = Math.min(worstL, dl); worstF = Math.min(worstF, df);
    // 未標示的料就是步驟色；mk0 = 步驟色
    if (top(r.wpl).color.equals(sc) && top(r.lpl).color.equals(sc) && top(r.wsel).userData.mk0?.equals?.(sc)) plainOk++;
    // 撞到／懸空標示保留（從步驟色混 0.45）
    const want = (h) => sc.clone().lerp(new THREE.Color(h), +0.45);
    if (top(r.wcl).color.getHex() === want(CL[0]).getHex() && top(r.wfl).color.getHex() === want(CL[1]).getHex()) kept++;
    // 選取的邊線仍是選取色、不透明
    const ed = r.wsel.children[0].material; if (ed.color.getHex() === new THREE.Color(SELW[0]).getHex() && ed.opacity === 1) edgeOk++;
    // 清單滑過再滑開：不 NaN、完全還原（顏色、發光、透明度、邊線）
    for (const o of Object.values(r)) {
      const snap = mats(o).map(t => [t.color.getHex(), t.emissive?.getHex(), t.emissiveIntensity, t.opacity]); const sv = [];
      F.markMesh(o, HOV[0], +HOV[1], sv); if (!mats(o).every(t => fin(t.color))) nan++;
      F.markRestore(sv); if (JSON.stringify(mats(o).map(t => [t.color.getHex(), t.emissive?.getHex(), t.emissiveIntensity, t.opacity])) === JSON.stringify(snap)) hovRes++;
      else console.log('  殘留', o.userData.id, JSON.stringify(snap), JSON.stringify(mats(o).map(t => [t.color.getHex(), t.emissive?.getHex(), t.emissiveIntensity, t.opacity])));
    }
    // 記住講解視角（不重建）→ runStructureCheck 重標兩次：不 NaN、不越混越深
    F.markMesh(r.wcl, CL[0], +CL[2]); const h1 = top(r.wcl).color.getHex(); F.markMesh(r.wcl, CL[0], +CL[2]);
    if (fin(top(r.wcl).color) && h1 === top(r.wcl).color.getHex() && h1 === want(CL[0]).getHex()) remarkOk++;
  });
  const n = SPLIT_COL.length;
  console.log(`拆步驟 選取 vs 未選 頂面最小色差：角材 ${worstW.toFixed(0)}、面材 ${worstL.toFixed(0)}、固定點 ${worstF.toFixed(0)}`);
  ok(nan === 0, '滑過時顏色不可有 NaN', nan);
  ok(worstW >= 50, '拆步驟 角材選取頂面色差 ≥50', worstW.toFixed(0)); ok(worstL >= 50, '拆步驟 面材選取頂面色差 ≥50', worstL.toFixed(0)); ok(worstF >= 50, '拆步驟 固定點選取頂面色差 ≥50', worstF.toFixed(0));
  ok(plainOk === n, '未標示的料＝步驟色，mk0＝步驟色', `${plainOk}/${n}`); ok(kept === n, '撞到／懸空標示在 splitTint 後保留', `${kept}/${n}`);
  ok(edgeOk === n, '選取邊線保留選取色', `${edgeOk}/${n}`); ok(hovRes === n * 8, '滑過再滑開完全還原', `${hovRes}/${n * 8}`); ok(remarkOk === n, '不重建重標撞到：正確、不越混越深', `${remarkOk}/${n}`);
  // splitTint 對已上色的料不重複處理
  const before = g.children.map(o => mats(o).map(t => t.uuid).join()); F.splitTint(); ok(JSON.stringify(before) === JSON.stringify(g.children.map(o => mats(o).map(t => t.uuid).join())), '已上色的料不再複製材質');
}
// ── 一般模式：包裝不改任何東西 ──
{
  const { F, g, R } = setup(false);
  const snap = () => JSON.stringify(g.children.map(o => mats(o).map(t => [t.uuid, t.color.getHex(), t.userData.mk0?.isColor ? t.userData.mk0.getHex() : t.userData.mk0])));
  const s0 = snap(); F.splitTint(); ok(s0 === snap(), '一般模式 splitTint 不動材質');
  const d = dE(shade(top(R[1].wsel)), shade(top(R[1].wpl))); ok(d >= 50, '一般模式角材選取色差仍 ≥50', d.toFixed(0));
}
// ── 防呆：別的路徑把 mk0 複製成數字時，markMesh 修回 Color，不出 NaN ──
{
  const { F } = setup(false);
  const m = F.createBoxMesh(100, 30, 30, '#e09f3e'); F.markMesh(m, '#2563eb', 0.45); const base = m.material.userData.mk0.getHex();
  m.material = m.material.clone(); ok(typeof m.material.userData.mk0 === 'number', '（前提）three 複製材質後 mk0 變數字');
  const sv = []; F.markMesh(m, '#e5590f', 0.75, sv); ok(fin(m.material.color), '數字 mk0：滑過不 NaN'); ok(m.material.userData.mk0?.isColor && m.material.userData.mk0.getHex() === base, '數字 mk0 修回原本的原色');
  F.markRestore(sv); ok(fin(m.material.color), '數字 mk0：還原不 NaN');
  m.material.userData.mk0 = 'x'; F.markMesh(m, '#d6342c', 0.75); ok(fin(m.material.color), '不合法 mk0：丟掉改從目前顏色起算，不 NaN');
}
console.log(`t_split pass ${pass} fail ${fail}`); process.exitCode = fail ? 1 : 0;
