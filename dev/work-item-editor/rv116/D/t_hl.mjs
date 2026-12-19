// 116D 回歸：C-light-highlight（改寫自 rv115/rv/ui_highlight.mjs）
// 用模組裡真正的 createBoxMesh／markMesh／markRestore 跑 three r186，拿標示後 material.color（linear）＋ emissive 算畫面顏色。
// 光照公式同 rv115/rv/ui_highlight.mjs（r160 物理光照、NoToneMapping、sRGB 輸出；漫射 = albedo·(1-metal)·照度/π，加 emissive 後截到 1），
// 燈光數值從模組的 editScene 讀。斷言：板材頂面三種標示（選取、清單滑過、撞到）對未標示的 sRGB 色差 ≥ 50。
// 用法（scratchpad 資料夾）：MOD=rv116/D/mod.mjs node rv116/D/t_hl.mjs
import fs from 'fs'; import * as THREE from 'three';
const M = fs.readFileSync(process.env.MOD || 'rv116/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n');
const fn = (name) => { const LN = M.split('\n'), i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('找不到 ' + name); const L0 = LN[i].trimEnd(); if (L0.endsWith('}') && !L0.endsWith('{')) return LN[i]; const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { out.push(LN[k]); if (LN[k] === '}') break; } return out.join('\n'); };
const { createBoxMesh, markMesh, markRestore } = new Function('THREE', 'sanitizeColor', [fn('createBoxMesh'), fn('markMesh'), fn('markRestore')].join('\n') + '\nreturn { createBoxMesh, markMesh, markRestore };')(THREE, (c, d) => c || d);
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };
// ── 燈光（editScene）
const num = (re) => { const m = M.match(re); if (!m) throw Error('找不到燈光 ' + re); return m.slice(1).map(Number); };
const [A] = num(/editScene\.add\(new THREE\.AmbientLight\(0xffffff, ([\d.]+)\)/), [Gh, H] = num(/new THREE\.HemisphereLight\(0xffffff, (0x[0-9a-f]+), ([\d.]+)\)\);\s*\nconst editDirLight/), [D] = num(/const editDirLight = new THREE\.DirectionalLight\(0xffffff, ([\d.]+)\)/), Lv = num(/editDirLight\.position\.set\(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/);
const nL = Math.hypot(...Lv), dir = Lv.map(x => x / nL), G = new THREE.Color(Gh); console.log(`燈光：環境 ${A}、半球 ${H}（地色 #${G.getHexString()}）、主光 ${D}`);
const srgb = v => { v = Math.max(0, Math.min(1, v)); return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055; };
const shade = (mat, nrm) => { const t = 0.5 * nrm[1] + 0.5, g = [G.r, G.g, G.b], c = [mat.color.r, mat.color.g, mat.color.b], e = [mat.emissive.r, mat.emissive.g, mat.emissive.b];
  return c.map((x, i) => { const irr = A + H * (g[i] * (1 - t) + t) + D * Math.max(0, nrm.reduce((s, a, k) => s + a * dir[k], 0)); return srgb(x * (1 - mat.metalness) * irr / Math.PI + e[i] * mat.emissiveIntensity); }); };
const dE = (a, b) => Math.hypot(...a.map((v, i) => (v - b[i]) * 255));
// ── 標示的實際參數從呼叫處讀
const arg = (re, tag) => { const m = M.match(re); ok(!!m, '呼叫處存在：' + tag); return m ? m.slice(1) : null; };
const SELW = arg(/isSelected\('wood', part\.instanceId\)\) markMesh\(m, '(#[0-9a-f]{6})', ([\d.]+)\);/, '角材選取'), SELL = arg(/isSelected\('layer', layer\.id\)\) markMesh\(m, '(#[0-9a-f]{6})', ([\d.]+)\);/, '面材選取');
const HOV = arg(/markMesh\(mesh, '(#[0-9a-f]{6})', ([\d.]+), hoverSaved\);/, '清單滑過'), CL = arg(/markMesh\(m, is\.type === 'clash' \? '(#[0-9a-f]{6})' : '#[0-9a-f]{6}', ([\d.]+)\);/, '檢查撞到');
ok(!/emissive\.set\('#e5590f'\)/.test(M) && !/emissive\.set\(is\.type === 'clash'/.test(M) && !/m\.material\.emissive = new THREE\.Color\('#2563eb'\)/.test(M), '舊的「只加發光」寫法都換掉了');
const FACES = { 頂面: [0, 1, 0], '底面(天花從下看)': [0, -1, 0], '側面+Z': [0, 0, 1] };
const board = (hex) => createBoxMesh(915, 9, 1830, hex, 0.9, 0x475569, null, true), wood = (hex) => createBoxMesh(2424, 36, 30, hex);
const MARKS = { 選取: null, 清單滑過: HOV, 撞到: CL };
const res = {};
for (const [mn, mc, mk] of [['矽酸鈣板', '#e2e8f0', board], ['新板材', '#e5e7eb', board], ['角材', '#e09f3e', wood]]) {
  for (const [hn, a0] of Object.entries(MARKS)) { const a = a0 || (mk === board ? SELL : SELW); if (!a) continue;
    const m0 = mk(mc), m1 = mk(mc); markMesh(m1, a[0], +a[1]);
    for (const [fnm, nr] of Object.entries(FACES)) { const d = dE(shade(m0.material, nr), shade(m1.material, nr)); res[`${mn}|${hn}|${fnm}`] = d; }
    const e = m1.children[0].material; ok(e.color.getHexString() === a[0].slice(1) && e.opacity === 1, `${mn} ${hn}：邊線換成標示色、不透明`, e.color.getHexString() + ' ' + e.opacity); } }
for (const [k, v] of Object.entries(res)) console.log(`  ${k.padEnd(22)} 色差 ${v.toFixed(0)}`);
for (const mn of ['矽酸鈣板', '新板材']) for (const hn of Object.keys(MARKS)) { ok(res[`${mn}|${hn}|頂面`] >= 50, `${mn} 頂面「${hn}」色差 ≥ 50`, res[`${mn}|${hn}|頂面`]?.toFixed(1)); ok(res[`${mn}|${hn}|底面(天花從下看)`] >= 50, `${mn} 底面「${hn}」色差 ≥ 50`, res[`${mn}|${hn}|底面(天花從下看)`]?.toFixed(1)); }
// 角材：比 115（頂面滑過 23、撞到 22）明顯，另外靠邊線換色
ok(res['角材|清單滑過|頂面'] > 23 && res['角材|撞到|頂面'] > 22 && res['角材|選取|頂面'] >= 50, '角材頂面三種標示都比 115 明顯', [res['角材|選取|頂面'], res['角材|清單滑過|頂面'], res['角材|撞到|頂面']].map(x => x.toFixed(0)).join('/'));
// 重複標示不會越混越深；先選取再被檢查標成撞到 = 從原色混到紅色
{ const a = board('#e2e8f0'), b = board('#e2e8f0'); markMesh(a, CL[0], +CL[1]); markMesh(b, CL[0], +CL[1]); markMesh(b, CL[0], +CL[1]); ok(a.material.color.equals(b.material.color), '同一個標示連做兩次，顏色一樣');
  const c = board('#e2e8f0'); markMesh(c, SELL[0], +SELL[1]); markMesh(c, CL[0], +CL[1]); ok(c.material.color.equals(a.material.color), '選取後再標撞到：從原色起算'); }
// 清單滑過：滑開還原（顏色、發光、邊線都回到原狀，包括原本是選取的料）
{ const m = board('#e2e8f0'); markMesh(m, SELL[0], +SELL[1]); const c0 = m.material.color.clone(), e0 = m.material.emissive.clone(), i0 = m.material.emissiveIntensity, l0 = m.children[0].material.color.clone(), o0 = m.children[0].material.opacity;
  const saved = []; markMesh(m, HOV[0], +HOV[1], saved); ok(!m.material.color.equals(c0) && m.children[0].material.color.getHexString() === HOV[0].slice(1), '滑過時變色');
  markRestore(saved); ok(m.material.color.equals(c0) && m.material.emissive.equals(e0) && m.material.emissiveIntensity === i0 && m.children[0].material.color.equals(l0) && m.children[0].material.opacity === o0, '滑開後選取的樣子完整還原'); }
{ const m = wood('#e09f3e'), c0 = m.material.color.clone(), saved = []; markMesh(m, HOV[0], +HOV[1], saved); markRestore(saved); ok(m.material.color.equals(c0) && m.material.emissive.getHex() === 0 && m.children[0].material.opacity === 0.38 && m.children[0].material.color.getHex() === 0, '未選取的角材滑開後回到原色、邊線 0.38'); }
// 固定點這種群組（球＋線）：每個有發光的材質都標，線換色
{ const g = new THREE.Group(), s = new THREE.Mesh(new THREE.SphereGeometry(10), new THREE.MeshStandardMaterial({ color: '#94a3b8' })); g.add(s); const saved = []; markMesh(g, HOV[0], +HOV[1], saved); ok(s.material.emissive.getHexString() === HOV[0].slice(1) && saved.length === 1, '群組裡的球也標'); markRestore(saved); ok(s.material.emissive.getHex() === 0, '群組還原'); }
ok((() => { try { markMesh(null, '#fff', 1); return true; } catch { return false; } })(), 'markMesh(null) 不會出錯');
console.log(`t_hl pass ${p} fail ${f}`); if (f) process.exitCode = 1;
