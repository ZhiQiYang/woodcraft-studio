// 116D 回歸：C-shell-relbox-preexisting（改寫自 rv115/rv/ui_attach_box.mjs）
// relBox 對現場物件只算自己的方塊（第一個現場物件底下掛著整個房間的外殼）；角材、板材照舊含子物件
// 用法（scratchpad 資料夾）：MOD=rv116/D/mod.mjs node rv116/D/t_relbox.mjs
import fs from 'fs'; import * as THREE from 'three';
const M = fs.readFileSync(process.env.MOD || 'rv116/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n');
const fn = (name) => { const LN = M.split('\n'), i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; if (LN[i].trimEnd().endsWith('}') && !LN[i].trimEnd().endsWith('{')) return LN[i]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } out.push(l); } return out.join('\n'); };
const src = [fn('siteShell'), fn('addSiteObjects'), fn('relBox'), fn('createBoxMesh')].join('\n');
const { addSiteObjects, relBox, createBoxMesh } = new Function('THREE', 'siteVisible', 'sanitizeColor', src + '\nreturn { addSiteObjects, relBox, createBoxMesh };')(THREE, true, (c, d) => c || d);
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const T = 150, w = 3600, dp = 3000, H = 2600, b = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
const room = () => [b('房間・地板', -T, -T, -T, w + T, 0, dp + T), b('房間・天花樓板', -T, H, -T, w + T, H + T, dp + T), b('房間・後牆', -T, 0, -T, w + T, H, 0), b('房間・前牆', -T, 0, dp, w + T, H, dp + T), b('房間・左牆', -T, 0, 0, 0, H, dp), b('房間・右牆', w, 0, 0, w + T, H, dp)];
const check = (tag, site) => {
  const g = new THREE.Group(); addSiteObjects(g, { site }, 'x'); g.updateMatrixWorld(true); const picks = g.children.filter(c => c.userData?.site);
  ok(picks[0].children.length >= 1, `${tag}：外殼確實掛在第一個現場物件底下（測試前提）`);
  picks.forEach(pk => { const B = relBox(pk), x = site.find(s => s.id === pk.userData.site);
    ok([0, 1, 2].every(k => near(B.min.getComponent(k), x.pos[k] - x.size[k] / 2) && near(B.max.getComponent(k), x.pos[k] + x.size[k] / 2)), `${tag}：${x.name} 的 relBox 只算自己`, `${B.min.toArray()} ~ ${B.max.toArray()}`); });
  return { g, picks };
};
// 只有房間：第一個是地板 → 貼齊地板頂面，底面離地 1000 的料要往下 1000
{ const { picks } = check('只有房間', room()); const Tb = relBox(picks[0]); ok(near(Tb.max.y - 1000, -1000), '貼齊到地板頂面：delta.y = -1000，料的底面到 y=0', Tb.max.y - 1000); }
// 先加 RC 樑再建房間：第一個是樑
{ const site = [b('RC 樑', 0, 2100, 0, 3600, 2600, 300), ...room()]; const { picks } = check('先有樑', site); const Tb = relBox(picks[0]); ok(near(Tb.min.y, 2100), '樑底 relBox.min.y = 2100（貼齊樑底用）', Tb.min.y); }
// 現場物件被移到群組裡、有旋轉：matrixWorld 要算進去
{ const site = room(), { g, picks } = check('平移', site); g.position.set(100, 50, 0); g.updateMatrixWorld(true); const B = relBox(picks[1]); ok(near(B.min.y, H + 50) && near(B.min.x, -T + 100), '群組平移後 relBox 跟著移', B.min.toArray()); }
// 一般角材（不是現場物件）：照舊用 setFromObject，結果等於自己的方塊
{ const m = createBoxMesh(2400, 36, 30, '#e09f3e'); m.position.set(0, 1018, 0); const B = relBox(m); ok(near(B.min.y, 1000) && near(B.max.y, 1036) && near(B.max.x, 1200), '角材 relBox 不變', B.min.toArray() + ' ' + B.max.toArray()); }
// 物件群組（沒有 geometry、帶 site 以外的 userData）：照舊含子物件
{ const gp = new THREE.Group(); const a = createBoxMesh(100, 100, 100, '#fff'); a.position.set(500, 0, 0); gp.add(a); const B = relBox(gp); ok(near(B.max.x, 550), '群組照舊算子物件', B.max.x); }
console.log(`t_relbox pass ${p} fail ${f}`); if (f) process.exitCode = 1;
