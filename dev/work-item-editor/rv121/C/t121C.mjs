// 121C 測試：電腦版懸浮角色改全身 120px，手機維持半身 64px（畫面另外在瀏覽器實測）
// 用法：. ./env.sh; MOD=mod87.mjs HTML=build2/work-item-editor.html node rv121/C/t121C.mjs
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/L/hL.mjs'), ev = (s) => H.M.ev(s), get = (s) => { try { return ev(s); } catch { return null; } };
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const half = get('AIM_CHAR.frames') || {}, full = get('AIM_CHAR.full') || {}, size = get('aimSize') || (() => 0);
/* WebP（VP8X）畫布寬高 */
const dim = (b64) => { const b = Buffer.from(b64, 'base64'); return b.subarray(8, 16).toString() === 'WEBPVP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : null; };
ok(Object.keys(full).length === 10 && Object.keys(full).sort().join() === Object.keys(half).sort().join(), '全身圖和半身圖的狀態一樣齊', Object.keys(full));
ok(Object.values(full).length === 10 && Object.values(full).every(v => String(dim(v)) === '240,240'), '全身圖都是 240×240（120px 的兩倍）', Object.values(full).map(dim));
ok(Object.entries(full).every(([k, v]) => v !== half[k]) && Object.keys(full).length > 0, '全身圖不是半身圖');
ok(size(false) === 120 && size(true) === 64, '電腦 120、手機 64', [size(false), size(true)]);
ok(/\.aim-fab\{position:fixed;left:0;top:0;width:120px;height:120px/.test(html) && /body\.phone-ui \.aim-fab,body\.land-ui \.aim-fab\{width:64px;height:64px/.test(html), '樣式尺寸和程式一致');
ok(/class="aim-pic aim-half"><\/span><span class="aim-pic aim-full">/.test(html), '按鈕裡兩種圖都有');
ok(/body:not\(\.phone-ui,\.land-ui\) \.aim-half,body:is\(\.phone-ui,\.land-ui\) \.aim-full\{display:none\}/.test(html), '電腦只顯示全身、手機只顯示半身');
{ /* 實測 1280×800：軸向圖示上緣約 609，工項庫展開時在 x 860～990、收合時在 1088～1220 */
  const h = get('aimHome')?.(1280, 800, size(false), false) || { x: 0, y: 0 }, hit = (l, r) => h.x < r && h.x + size(false) > l && h.y + size(false) > 609;
  ok(h.x > 0 && !hit(860, 990) && !hit(1088, 1220), '電腦預設位置不蓋到軸向圖示', h);
  const b = get('aimPanelBox')?.({ w: 1280, h: 800, t: 0, kb: false }, h, size(false), false, false); ok(b && b.top >= 110 && b.top + b.height <= 792, '面板不蓋上方工具列', b);
}
ok(!H.errs.length, '沒有未處理的例外', H.errs);
console.log(`t121C pass ${P} fail ${F}`);
process.exit(0);
