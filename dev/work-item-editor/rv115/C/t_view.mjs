// 115C #7 測試：現場外殼樑柱分色（兩個外殼的面不重疊、外形和原本一樣）、板材邊線、燈光
// 用法（在 scratchpad 資料夾）：MOD=rv115/C/mod.mjs node rv115/C/t_view.mjs
import fs from 'fs'; import * as THREE from 'three';
const NEW = fs.readFileSync(process.env.MOD || 'rv115/C/mod.mjs', 'utf8'), OLD = fs.readFileSync('rv115/base114.mjs', 'utf8');
const fn = (M, name) => { const LN = M.split('\n'), i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
const load = (M, name, extra = {}) => new Function('THREE', 'sanitizeColor', ...Object.keys(extra), fn(M, name) + `\nreturn ${name};`)(THREE, (c, fb) => c || fb, ...Object.values(extra));
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };
const b = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = (w, d, h, T = 150) => [b('房間・地板', -T, -T, -T, w + T, 0, d + T), b('房間・天花樓板', -T, h, -T, w + T, h + T, d + T), b('房間・後牆', -T, 0, -T, w + T, h, 0), b('房間・前牆', -T, 0, d, w + T, h, d + T), b('房間・左牆', -T, 0, 0, 0, h, d), b('房間・右牆', w, 0, 0, w + T, h, d)];
const oldShell = load(OLD, 'siteShell'), newShell = load(NEW, 'siteShell');
const tris = (geo) => { const a = geo.attributes.position.array, out = []; for (let i = 0; i < a.length; i += 9) out.push([0, 3, 6].map(k => [a[i + k], a[i + k + 1], a[i + k + 2]].map(v => Math.round(v * 10) / 10).join(',')).sort().join('|')); return out; };
const segs = (geo) => { const a = geo.attributes.position.array, out = []; for (let i = 0; i < a.length; i += 6) out.push([[a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]]].map(v => v.map(x => Math.round(x * 10) / 10).join(',')).sort().join('|')); return out; };
const parts = (m) => { const meshes = [m, ...m.children.filter(c => c.isMesh)], lines = m.children.filter(c => c.isLineSegments); return { meshes, lines }; };
const CASES = {
  '房間＋後牆樑＋角落柱': [...room(4000, 3000, 2600), b('RC 樑', 0, 2100, 0, 4000, 2600, 300), b('RC 柱', 0, 0, 2600, 400, 2600, 3000)],
  '只有房間': room(3600, 3000, 2600),
  '單獨一支柱（沒有牆）': [b('RC 柱', 0, 0, 0, 400, 2600, 400)],
  '樑插進牆裡（重疊）': [...room(3000, 2500, 2600), b('RC 梁', -150, 2000, 1000, 3150, 2600, 1300)],
  '樑和牆面齊平（同一面上換顏色）': [b('RC 牆', 0, 0, 0, 3000, 2600, 150), b('RC 樑', 3000, 2100, 0, 4000, 2600, 150)],
};
for (const [tag, L] of Object.entries(CASES)) {
  const o = oldShell(L), n = newShell(L), P = parts(n), wall = P.meshes.find(m => m.userData.shell === 1), beam = P.meshes.find(m => m.userData.shell === 2);
  const T0 = tris(o.geometry), Tw = tris(wall.geometry), Tb = beam ? tris(beam.geometry) : [], all = [...Tw, ...Tb];
  ok(all.length === T0.length, `${tag}：外殼三角形總數和原本一樣`, `${all.length} vs ${T0.length}`);
  ok(new Set(all).size === all.length, `${tag}：兩個外殼沒有重疊的面`, all.length - new Set(all).size);
  const s0 = new Set(T0); ok(all.every(t => s0.has(t)), `${tag}：每一張面都是原本外殼上的面（外形不變）`);
  const hasBeam = L.some(x => /樑|梁|柱/.test(x.name)), hasWall = L.some(x => !/樑|梁|柱/.test(x.name));
  ok(!!beam === hasBeam, `${tag}：有樑柱才多一個外殼`); ok((Tw.length > 0) === hasWall, `${tag}：牆外殼有沒有面`, Tw.length);
  ok(wall.material.opacity === 0.17 && wall.material.color.getHexString() === new THREE.Color('#8f949c').getHexString(), `${tag}：牆維持原色 0.17`);
  const wl = P.lines.find(l => l.userData.shell === 1); ok(wl && wl.material.opacity === 0.7 && wl.material.color.getHex() === new THREE.Color(0x6f737d).getHex(), `${tag}：牆邊線 0.7`);
  if (beam) { ok(beam.material.opacity === 0.3 && beam.material.color.getHexString() === new THREE.Color('#6b7280').getHexString() && beam.renderOrder === -2, `${tag}：樑柱 #6b7280、0.3`); const bl = P.lines.find(l => l.userData.shell === 2); ok(bl && bl.material.opacity === 0.8 && bl.material.color.getHex() === new THREE.Color(0x4b5563).getHex() && segs(bl.geometry).length > 0, `${tag}：樑柱有深色邊線 0.8`); }
  // 樑柱的面都落在某個樑柱方塊的表面上
  if (beam) { const BB = L.filter(x => /樑|梁|柱/.test(x.name)).map(x => ({ lo: x.pos.map((v, k) => v - x.size[k] / 2), hi: x.pos.map((v, k) => v + x.size[k] / 2) })); const a = beam.geometry.attributes.position.array; let bad = 0; for (let i = 0; i < a.length; i += 3) if (!BB.some(q => [0, 1, 2].every(k => a[i + k] >= q.lo[k] - 0.05 && a[i + k] <= q.hi[k] + 0.05))) bad++; ok(!bad, `${tag}：樑柱外殼的頂點都在樑柱方塊上`, bad); }
  // 原本的轉角折線全部保留（可能多出牆／樑柱交界線）
  const e0 = new Set(segs(o.children[0].geometry)), e1 = new Set(P.lines.flatMap(l => segs(l.geometry)));
  ok([...e0].every(x => e1.has(x)), `${tag}：原本的折線都還在`, [...e0].filter(x => !e1.has(x)).length);
  ok(P.meshes.every(m => { try { return m.raycast() === undefined; } catch { return false; } }) && P.lines.every(l => l.raycast() === undefined), `${tag}：外殼點不到（點選照舊用隱形方塊）`);
  if (tag.startsWith('樑和牆面齊平')) ok(e1.size > e0.size, `${tag}：同一面上牆和樑的交界多畫一條線`, `${e1.size} vs ${e0.size}`);
}
// createBoxMesh：板材邊線（116D：板材改由呼叫端傳 isBoard=true；舊模組忽略第 8 個參數、照邊線色判斷，兩邊都過）
{ const cb = load(NEW, 'createBoxMesh'), eo = (m) => m.children[0].material;
  const t6 = eo(cb(915, 6, 1830, '#e2e8f0', 0.9, 0x475569, null, true)); ok(t6.color.getHex() === 0x334155 && t6.opacity === 0.75, '6mm 板：深色邊線 0.75', t6.color.getHexString() + ' ' + t6.opacity);
  const t12 = eo(cb(915, 12, 1830, '#e2e8f0', 1, 0x475569, null, true)); ok(t12.opacity === 0.75, '12mm 板也算薄板');
  const t18 = eo(cb(1220, 18, 2440, '#c8a27a', 0.9, 0x475569, null, true)); ok(t18.color.getHex() === 0x334155 && t18.opacity === 0.55, '18mm 板：深色 0.55', t18.opacity);
  const dim = eo(cb(915, 6, 1830, '#aeb2bb', 0.28, 0x475569, null, true)); ok(dim.opacity === 0.24, '前面步驟淡化的板：邊線也淡', dim.opacity);
  const wd = eo(cb(2424, 33, 27, '#e09f3e')); ok(wd.color.getHex() === 0 && wd.opacity === 0.38, '角材邊線不變 0.38');
  const wdd = eo(cb(2424, 33, 27, '#e09f3e', 0.32)); ok(wdd.opacity === 0.16, '淡化角材邊線不變 0.16');
  const ov = eo(cb(915, 6, 1830, '#fff', 1, 0x475569, 0.5)); ok(ov.opacity === 0.5, 'edgeOpacity 參數可以指定'); }
// 燈光：三個場景
{ const L = [...NEW.matchAll(/new THREE\.(AmbientLight|HemisphereLight|DirectionalLight)\(([^)]*)\)/g)].map(m => m[1] + '(' + m[2] + ')');
  ok(L.filter(x => x === 'AmbientLight(0xffffff, 1.2)').length === 3, '三個場景環境光 1.2', L.join(' ')); ok(L.filter(x => x === 'HemisphereLight(0xffffff, 0xe9ebef, 1.7)').length === 3, '三個場景都有半球光'); ok(L.filter(x => x === 'DirectionalLight(0xffffff, 1.0)').length === 3, '三個場景主光 1.0'); ok(!/AmbientLight\(0xffffff, 0\.82\)/.test(NEW), '舊的 0.82 都換掉了');
  for (const k of ['editScene.add(new THREE.AmbientLight', 'nScene.add(new THREE.AmbientLight', 'stScene.add(new THREE.AmbientLight']) ok(NEW.includes(k), '燈光加在 ' + k.split('.')[0]); }
// r186 參考：4 分量頂點色（USE_COLOR_ALPHA）存在，但本修補用兩個外殼，不依賴這個功能
{ const src = fs.readFileSync('node_modules/three/build/three.module.js', 'utf8'); console.log('（參考）本機 three r186 有 vertexAlphas：', /vertexAlphas/.test(src)); }
console.log(`t_view pass ${p} fail ${f}`);
