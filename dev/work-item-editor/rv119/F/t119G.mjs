// 119G：牆的 solid 沒帶 rc（例如「點一個面」用 dtSolidOf 建的）時，dtFaceName 從目前工項算房間中心，名稱跟其他地方一致
import fs from 'fs';
const M = fs.readFileSync(process.env.MOD || 'mod87.mjs', 'utf8').replace(/\r/g, '').split('\n');
const fn = (name) => { const i = M.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const o = [M[i]]; for (let k = i + 1; k < M.length; k++) { o.push(M[k]); if (M[k] === '}') break; } return o.join('\n'); };
const T = 150, W = 3600, D = 3000, H = 2600;
const site = [
  { id: 'L', name: '房間・左牆', room: 1, size: [T, H, D], pos: [-W / 2 - T / 2, H / 2, 0] },
  { id: 'R', name: '房間・右牆', room: 1, size: [T, H, D], pos: [W / 2 + T / 2, H / 2, 0] },
  { id: 'B', name: '房間・後牆', room: 1, size: [W + 2 * T, H, T], pos: [0, H / 2, -D / 2 - T / 2] },
  { id: 'F', name: '房間・前牆', room: 1, size: [W + 2 * T, H, T], pos: [0, H / 2, D / 2 + T / 2] },
];
const mk = (withItem) => new Function('ITEM', (withItem ? 'function getCurrentItem(){ return ITEM; }\n' : '') + fn('dtRot') + '\n' + fn('dtSolidOf') + '\n' + fn('dtFaceName') + '\nreturn { dtSolidOf, dtFaceName };')({ site });
let P = 0, F = 0; const ok = (c, m, d) => { if (c) P++; else { F++; console.log('✗', m, JSON.stringify(d)); } };
const A = mk(true), sL = A.dtSolidOf('site', site[0]), sR = A.dtSolidOf('site', site[1]), sF = A.dtSolidOf('site', site[3]);
ok(!sL.rc, 'dtSolidOf 不帶 rc（重現條件）', sL.rc);
ok(A.dtFaceName(sL, '+x') === '室內面' && A.dtFaceName(sL, '-x') === '外側面', '左牆沒 rc：照目前工項算出室內面', [A.dtFaceName(sL, '+x'), A.dtFaceName(sL, '-x')]);
ok(A.dtFaceName(sR, '-x') === '室內面' && A.dtFaceName(sF, '-z') === '室內面', '右牆、前牆');
ok(!sL.rc, '不改到傳進來的物件');
const B = mk(false), bL = B.dtSolidOf('site', site[0]);
ok(B.dtFaceName(bL, '+x') === '右面', '沒有 getCurrentItem（純函式環境）照舊', B.dtFaceName(bL, '+x'));
console.log(`t119G pass ${P} fail ${F}`);
