// 119N：#obj-tip 長提示不超出底框（靜態檢查）
import fs from 'fs';
const H = fs.readFileSync(process.env.HTML || 'build2/work-item-editor.html', 'utf8');
let P = 0, F = 0; const ok = (c, m) => { if (c) P++; else { F++; console.log('✗', m); } };
const css = (H.match(/#obj-tip\{[^}]*\}/) || [''])[0];
ok(/max-width:min\(360px,calc\(100% - 16px\)\)/.test(css), '底框最寬 360px（不超過畫布）');
ok(/white-space:normal/.test(css) && !/white-space:nowrap/.test(css), '超過寬度時換行，不溢出');
ok(/function placeTip\(e\)[^\n]*objTip\.offsetWidth/.test(H), 'placeTip 依實際寬度夾在畫布內');
ok(/Math\.max\(220,/.test((H.match(/function placeTip\(e\)[^\n]*/) || [''])[0]), '短提示位置跟以前一樣（至少保留 220）');
console.log(`t119N pass ${P} fail ${F}`);
