// 120K 測試：真的「存檔 → 重新開頁」（第二個程序帶著第一個程序存的 localStorage 把整個模組重新跑一次），避柱骨架不變、照樣會更新
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv120/K/t120K.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const PH = process.env.PH, H = await import(process.env.KIT_FILE + process.env.KIT_DIR + '/rv119/S/hS.mjs'), ev = (s) => H.M.ev(s);
const ST = `(() => { const it = getCurrentItem(); return { col: [it.modRules.filter(r => r.col).length, it.assemblyItems.filter(p => p.col || p.colOf).length, it.extraLayers.filter(l => l.col || l.colOf).length, it.fasteners.filter(f => f.col).length, (it.colHid || []).length], iss: computeStructureIssues(it).filter(x => /柱|穿插|穿入/.test(x.text || '')).length, n: [it.assemblyItems.length, it.extraLayers.length], sig: JSON.stringify([it.assemblyItems.map(p => [p.instanceId, p.length, p.pos]), it.extraLayers.map(l => [l.id, l.w, l.d, l.pos]), it.fasteners.map(f => [f.id, f.pos]), it.cutRequests.map(c => [c.id, c.qty]), it.stock.map(s => [s.id, s.qty])]) }; })()`;
const C = (x, z, s = 400) => ({ id: 'col', name: 'RC 柱', size: [s, 2600, s], pos: [x, 1300, z] });
const mv = (c) => ev(`(() => { const it = getCurrentItem(); it.site = it.site.filter(x => x.id !== 'col'); ${c ? `it.site.push(${JSON.stringify(c)});` : ''} saveLibraryToStorage(); renderAll(false); })()`);
if (PH === '1') {
  const K = process.env.CASE; H.newItem({ site: [...H.room({ w: 4000, d: 3000, h: 2600 }), ...(K === 'none' ? [] : [C(-1800, -1300)])], stock: H.STK() }); H.save(); H.M.renderAll(false);
  ev(`frameBuild(${JSON.stringify(H.ceil(2400))})`); if (K === 'big') { const p = ev(`getCurrentItem().assemblyItems.find(p => p.spOff && !p.col).pos`); mv(C(p[0], p[2], 1000)); }
  H.save(); fs.writeFileSync(process.env.OUT, JSON.stringify({ st: ev(ST), ls: globalThis.localStorage._d })); process.exit(0);
}
if (PH === '2') { const a = ev(ST); mv(C(-300, 584)); const b = ev(ST); mv(null); const c = ev(ST); fs.writeFileSync(process.env.OUT, JSON.stringify({ a, b, c })); process.exit(0); }
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d).slice(0, 300)); } };
const D = fs.mkdtempSync(path.join(os.tmpdir(), 't120K-')), me = fileURLToPath(import.meta.url), run = (e) => { const out = path.join(D, 'o.json'); fs.rmSync(out, { force: true }); spawnSync(process.execPath, [me], { env: { ...process.env, ...e, OUT: out } }); return fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null; };
for (const K of ['none', 'corner', 'big']) {
  const x = run({ PH: '1', CASE: K }); ok(!!x, `${K}：做得出來`); if (!x) continue; if (K === 'corner') ok(x.st.col.slice(0, 4).every(v => v > 0), '有避柱記號', x.st.col); if (K === 'big') ok(x.st.col[4] > 0, '有收起來的補強料', x.st.col);
  const f = path.join(D, 'ls.json'); fs.writeFileSync(f, JSON.stringify(x.ls)); const y = run({ PH: '2', LS_FILE: f }); ok(!!y, `${K}：重新開頁成功`); if (!y) continue;
  ok(y.a.sig === x.st.sig, `${K}：重新開頁後料、板、固定點、數量都不變`, [x.st.n, y.a.n]); ok(JSON.stringify(y.a.col) === JSON.stringify(x.st.col), `${K}：避柱記號都在`, [x.st.col, y.a.col]); ok(!y.a.iss, `${K}：健檢沒有穿插`, y.a.iss);
  ok(!y.b.iss, `${K}：重新開頁後移動柱子照樣避開`, y.b.iss); ok(y.c.col.slice(1).every(v => !v) && !y.c.iss, `${K}：拿掉柱子後恢復完整`, y.c.col);
}
fs.rmSync(D, { recursive: true, force: true }); console.log(`t120K pass ${P} fail ${F}`); process.exit(0);
