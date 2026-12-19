// 119A 測試用 harness：照 h108 的抽法（頂層 `function 名字(`、本體縮排）從 MOD 抽出基準面／墨線純函式與 validateWorkItem
// 另外從 rv119/A/mod118.mjs（rebuild118.sh 的產物＝854d863 底稿＋post118A–L，凍結一份）抽出舊版 validateWorkItem，給「舊檔往返逐字相同」比對用
import fs from 'fs';
import * as THREE from 'three';
const SP = process.env.KIT_DIR + '/';
const lines = (M) => M.replace(/\r/g, '').split('\n');
const fnOf = (LN) => (name) => { const i = LN.findIndex(l => l.startsWith('function ' + name + '(')); if (i < 0) throw Error('no ' + name); const out = [LN[i]]; for (let k = i + 1; k < LN.length; k++) { const l = LN[k]; if (l === '}') { out.push(l); break; } if (/^\s/.test(l)) out.push(l); else break; } return out.join('\n'); };
export const NAMES = ['dtClean', 'mkClean', 'dtRot', 'dtSolidOf', 'dtSolids', 'dtVisKeys', 'dtPlane', 'dtBasis', 'dtProj', 'dtBoxSegs', 'laserVis', 'dtLaser', 'dtFaceName', 'dtFromFace', 'dtAutoName', 'mkW2L', 'mkL2W', 'mkOwner', 'mkFromSeg', 'mkRebase', 'mkCatch', 'mkSweep', 'mkRoomRemap', 'mkFix', 'mkCopy', 'mkStepDel', 'mkStepMove'];
let uidN = 0; export const uidReset = () => { uidN = 0; };
const env = { THREE, r10: v => Math.round(v * 10) / 10, uid: p => `${p}_${++uidN}`, isFiniteNum: v => typeof v === 'number' && Number.isFinite(v), PALETTE: ['#e09f3e', '#5fa8d3', '#84a98c', '#e56b6f', '#9b5de5', '#f4a261'], sanitizeColor: (c, fb = '#d4a373') => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : fb };
const build = (M, names) => { const fn = fnOf(lines(M)), code = 'const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(isFiniteNum);\n' + names.map(fn).join('\n'), keys = Object.keys(env); return new Function(...keys, code + `\nreturn { ${names.map(k => `${k}`).join(', ')} };`)(...keys.map(k => env[k])); };
export const MOD = fs.readFileSync(process.env.MOD || SP + 'mod87.mjs', 'utf8');
export const N = build(MOD, [...NAMES, 'validateWorkItem', 'repairRefs', 'poseT']);
const baseMod = fs.readFileSync(SP + 'rv119/A/mod118.mjs', 'utf8');
export const OLD = build(baseMod, ['validateWorkItem', 'repairRefs']);
export { THREE };
let P = 0, F = 0; export const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
export const done = (tag) => console.log(`${tag} pass ${P} fail ${F}`);
