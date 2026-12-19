// 116D 回歸：C-board-edge-ghost（改寫自 rv115/rv/ui_ghost_edge.mjs）
// createBoxMesh 由呼叫端傳 isBoard；跟著游標的預覽角材（傳 0x475569、不傳 isBoard）維持角材邊線 0.38
// 用法（scratchpad 資料夾）：MOD=rv116/D/mod.mjs node rv116/D/t_ghost.mjs
import fs from 'fs'; import * as THREE from 'three';
const M = fs.readFileSync(process.env.MOD || 'rv116/D/mod.mjs', 'utf8').replace(/\r\n/g, '\n'), LN = M.split('\n'), i = LN.findIndex(l => l.startsWith('function createBoxMesh(')), out = [LN[i]];
for (let k = i + 1; k < LN.length; k++) { out.push(LN[k]); if (LN[k] === '}') break; }
const cb = new Function('THREE', 'sanitizeColor', out.join('\n') + '\nreturn createBoxMesh;')(THREE, (c, d) => c || d), eo = (m) => m.children[0].material;
let p = 0, f = 0; const ok = (c, m, d = '') => { if (c) p++; else { f++; console.log('✗', m, d); } };
// 預覽角材的呼叫處（行 6041、6367）沒有傳 isBoard
const calls = [...M.matchAll(/createBoxMesh\((?:fgLast\.len|len), raw\.h, raw\.w, sanitizeColor\(raw\.color, '#d4a373'\), [^)]*\)/g)].map(m => m[0]);
ok(calls.length === 2 && calls.every(c => c.endsWith(", 0.6, 0x475569)")), '兩個預覽角材呼叫處照舊傳 0x475569、沒有 isBoard', calls.join(' ／ '));
const g = eo(cb(2424, 36, 30, '#e09f3e', 0.6, 0x475569)); ok(g.color.getHex() === 0x475569 && g.opacity === 0.38, '預覽角材邊線 #475569、0.38（和 114 一樣）', g.color.getHexString() + ' ' + g.opacity);
const w = eo(cb(2424, 36, 30, '#e09f3e')); ok(w.color.getHex() === 0 && w.opacity === 0.38, '一般角材邊線 #000000、0.38');
const wd = eo(cb(2424, 36, 30, '#e09f3e', 0.32)); ok(wd.opacity === 0.16, '淡化角材 0.16');
// 板材要明確傳 isBoard
const t6 = eo(cb(915, 6, 1830, '#e2e8f0', 0.9, 0x475569, null, true)); ok(t6.color.getHex() === 0x334155 && t6.opacity === 0.75, '6mm 板深色邊線 0.75');
const t18 = eo(cb(1220, 18, 2440, '#c8a27a', 0.9, 0x475569, null, true)); ok(t18.opacity === 0.55, '18mm 板 0.55');
const dim = eo(cb(915, 6, 1830, '#aeb2bb', 0.28, 0x475569, null, true)); ok(dim.opacity === 0.24, '淡化的板 0.24');
// 呼叫端：板材三處都傳 isBoard，餘料依 r.type
ok(/baseOp, 0x475569, null, true\);/.test(M), '面材（layer）傳 isBoard=true');
ok(M.includes('createBoxMesh(L, st.h, Wd, st.color, st.opacity ?? 0.9, 0x475569, null, true)'), '步驟 1 板材備料傳 isBoard=true');
ok(M.includes("createBoxMesh(r.L, r.h, r.w, r.color, r.op, 0x475569, null, r.type === 'stock')"), '餘料：只有整片板算板材');
ok(!/edgeColor === 0x475569/.test(M), '不再用邊線顏色判斷板材');
console.log(`t_ghost pass ${p} fail ${f}`); if (f) process.exitCode = 1;
