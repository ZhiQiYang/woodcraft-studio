// 119S 複本（同 rv119/R/hR.mjs，只把輸出改到 rv119/S/_full_mod.mjs，免得和 R 撞名）
// 整合測試環境：照 rv117/smoke.mjs 的方式（假 DOM＋本機 three）把「整支模組」頂層跑完，
// 所有附加包裝（116B／117A／117B／117C／117D）都生效；在 src 尾端附加 globalThis.__M 取內部函式。
// 用法：import { M, A, newItem, save, undo, toasts, cur, ... } from './h.mjs'（環境變數 MOD 指定模組，預設 mod87.mjs）
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
const T = process.env.KIT_URL + 'node_modules/three/';
let src = fs.readFileSync(SP + (process.env.MOD || 'mod87.mjs'), 'utf8')
  .replace("from 'three';", `from '${T}build/three.module.js';`)
  .replace("from 'three/addons/controls/OrbitControls.js';", `from '${T}examples/jsm/controls/OrbitControls.js';`)
  .replace("from 'three/addons/controls/TransformControls.js';", `from '${T}examples/jsm/controls/TransformControls.js';`);
src = src.replace(/from 'three\/addons\/([^']+)'/g, (_, p) => `from '${T}examples/jsm/${p}'`);
src = src.replace(/new THREE\.WebGLRenderer\(/g, 'new __FakeR(');
// 尾端附加：抓 toast（包一層，原本的照跑）、匯出內部函式（用 getter＋eval，拿到的是所有包裝套完後的「目前」綁定）
const NAMES = ['appState', 'getHistory', 'historyMap', 'getCurrentItem', 'saveLibraryToStorage', 'pushUndoSnapshot', 'performUndo', 'performRedo', 'frameBuild', 'hgrAdd', 'hgrGo', 'hgrPick', 'hgrPlan', 'hgrIs', 'hgrBoxes', 'grpOfPart', 'grpMove', 'grpTurn', 'grpHangMap', 'grpHangOn', 'cloneMoved', 'duplicateSelectedObjects', 'deleteSelectedObjects', 'nudgeSelectedObjects', 'getObjectData', 'objExtent', 'spAxes', 'applyModRules', 'reconcileSupply', 'buildEditScene', 'renderAll', 'splitTint', 'markMesh', 'isSelected', 'editContentGroup', 'mrChain', 'fbBeamGo', 'THREE', 'validateWorkItem', 'objectMenuItems', 'grpLine'];
src += `\n;{ const _t117int = showToast; showToast = function (m, l) { (globalThis.__toasts ||= []).push(String(m)); return _t117int(m, l); }; }\n` +
  `globalThis.__M = { ev: (s) => eval(s), ${NAMES.map(n => `get ${n}() { return ${n}; }`).join(', ')} };\n`;
const mk = (name) => {
  const f = function () { return mk(name + '()'); };
  return new Proxy(f, {
    get(t, k) {
      if (k === Symbol.iterator) return function* () {};
      if (k === Symbol.toPrimitive) return (h) => h === 'number' ? 0 : '';
      if (k === 'then') return undefined;
      if (k === 'length') return 0;
      if (k === 'style') return t.__st ||= new Proxy({}, { get(o, q) { if (q in o) return o[q]; if (/^(setProperty|removeProperty|getPropertyValue)$/.test(q)) return () => ''; return ''; }, set(o, q, v) { o[q] = v; return true; } });
      if (k === 'dataset') return t.__ds ||= {};
      if (k === 'classList') return { add() {}, remove() {}, toggle() {}, contains() { return false; }, replace() {} };
      if (k in t && k !== 'name') return t[k];
      if (k === 'addEventListener') return (ty, fn, o) => { (globalThis.__LS ||= []).push({ n: name, ty, fn, o }); };
      if (k === 'value' || k === 'textContent' || k === 'innerHTML') return '';
      if (k === 'checked' || k === 'hidden') return false;
      if (/^(clientWidth|clientHeight|offsetWidth|offsetHeight|innerWidth|innerHeight|width|height|devicePixelRatio)$/.test(k)) return 800;
      return mk(name + '.' + String(k));
    },
    set(t, k, v) { t[k] = v; return true; },
    apply() { return mk(name + '()'); },
    construct() { return mk('new ' + name); },
  });
};
globalThis.__FakeR = function () { return mk('renderer'); };
globalThis.document = mk('document'); globalThis.window = globalThis;
Object.assign(globalThis, {
  localStorage: { _d: process.env.LS_FILE ? JSON.parse((await import('node:fs')).readFileSync(process.env.LS_FILE, 'utf8')) : {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; }, key() { return null; }, length: 0 },
  sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  indexedDB: mk('indexedDB'), matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
  requestAnimationFrame: () => 0, cancelAnimationFrame() {}, ResizeObserver: class { observe() {} disconnect() {} }, MutationObserver: class { observe() {} disconnect() {} },
  IntersectionObserver: class { observe() {} disconnect() {} }, innerWidth: 1400, innerHeight: 900, devicePixelRatio: 1,
  addEventListener(ty, fn, o) { (globalThis.__LS ||= []).push({ n: 'window', ty, fn, o }); }, removeEventListener() {}, dispatchEvent() { return true; }, Event: class { constructor(t) { this.type = t; } }, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o?.detail; } }, KeyboardEvent: class {}, PointerEvent: class {}, MouseEvent: class {}, getComputedStyle: () => mk('cs'), HTMLElement: class {}, Element: class {}, Node: class {},
  location: { href: 'http://localhost:8765/', search: '', hash: '', host: 'localhost:8765', origin: 'http://localhost:8765', pathname: '/' },
  history: { replaceState() {}, pushState() {} }, alert() {}, confirm: () => false, prompt: () => null, Image: class {}, FileReader: class {}, Blob: class {}, URL: Object.assign(function () { return mk('url'); }, { createObjectURL: () => 'blob:', revokeObjectURL() {} }),
  fetch: async () => ({ ok: false, json: async () => ({}), text: async () => '' }), BroadcastChannel: class { postMessage() {} close() {} addEventListener() {} }, visualViewport: mk('vv'),
});
try { Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node', maxTouchPoints: 0, clipboard: mk('clip'), storage: mk('st') }, configurable: true }); } catch {}
export const errs = [];
process.on('unhandledRejection', e => errs.push('rej: ' + (e?.stack || e).toString().split('\n').slice(0, 3).join(' | ')));
const out = SP + 'rv119/S/_full_mod.' + process.pid + '.mjs'; process.on('exit', () => { try { fs.unlinkSync(out); } catch {} }); fs.writeFileSync(out, src);
const _log = console.log, _dir = console.dir; console.log = console.dir = () => {}; // 模組頂層會印 TransformControls 物件，靜音
try { await import(process.env.KIT_FILE + out + '?' + Math.random()); } finally { console.log = _log; console.dir = _dir; }
export const M = globalThis.__M; if (!M) throw Error('__M 沒有掛上：模組頂層沒跑完');
export const A = M.appState, THREE = M.THREE;
export const toasts = (globalThis.__toasts ||= []);
export const cur = () => M.getCurrentItem();
export const save = () => M.saveLibraryToStorage();
export const undo = () => M.performUndo();
let N = 0;
export function newItem(x = {}) {
  localStorage._d = {}; // 清掉上一個情境的存檔，免得 libMergeStored 當成另一個分頁新增的工項併回來
  const it = { id: 'INT' + (++N), name: '整合測試' + N, rawMaterials: [{ id: 'r', name: '角材', w: 27, h: 33, length: 2424, qty: 1 }], cutRequests: [], assemblyItems: [], extraLayers: [], fasteners: [], notes: [], dims: [], site: [], assemblySteps: [{ id: 's1', title: '' }], stock: [], kerf: 0, ...x };
  A.library.length = 0; A.library.push(it); A.activeItemId = it.id; A.viewMode = 'edit'; A.editStep = 3; A.activeSubStepId = it.assemblySteps[0].id; A.selectedObjs = []; A.splitMode = false;
  M.historyMap.clear(); toasts.length = 0; return it;
}
// 房間（和 tB117／dup_common 同樣做法）
export const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
export const room = ({ w = 4000, d = 3000, h = 2600, ox = 0, tag = '' } = {}) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板' + tag, ox - X - T, -T, -Z - T, ox + X + T, 0, Z + T), bx('房間・天花樓板' + tag, ox - X - T, h, -Z - T, ox + X + T, h + T, Z + T), bx('房間・後牆' + tag, ox - X - T, 0, -Z - T, ox + X + T, h, -Z), bx('房間・前牆' + tag, ox - X - T, 0, Z, ox + X + T, h, Z + T), bx('房間・左牆' + tag, ox - X - T, 0, -Z, ox - X, h, Z), bx('房間・右牆' + tag, ox + X, 0, -Z, ox + X + T, h, Z)].map(x => ({ ...x, room: 1 })); };
export const STK = () => [{ id: 'st', name: '矽酸鈣板', w: 915, h: 6, d: 1830, qty: 1, color: '#ffffff' }];
export const ceil = (atH = 2400, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...(o.plane || {}) } });
export const wall = (at, Lx, o = {}) => ({ L: Lx, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, ...o, plane: { tilt: 90, yaw: { back: 0, front: 180, left: 90, right: -90 }[at], spin: 90, roll: false, at } });
export const plain = (Lx, Wx, mods = '450') => ({ L: Lx, W: Wx, mods, ra: 'r', rb: 'r', fx: false, sub: 0, plane: { tilt: 0, yaw: 0, spin: 90, roll: false } });
export const W = p => ({ kind: 'wood', id: p.instanceId });
export const E = (it, p) => M.objExtent(it, W(p));
export const r1 = v => Math.round(v * 10) / 10;
export const isH = (it, p) => M.hgrIs(it, p);
export const hgs = it => it.assemblyItems.filter(p => M.hgrIs(it, p));
export const rails = it => it.assemblyItems.filter(p => /^主料/.test(p.name));
export const bones = it => it.assemblyItems.filter(p => !p.spOff && !M.hgrIs(it, p));
export const allRefs = it => it.assemblyItems.map(W);
export const ttl = it => it.assemblySteps.map(s => s.title || s.id).join('→');
export const stepTitle = (it, id) => (it.assemblySteps.find(s => s.id === id) || {}).title || id;
export const hist = () => (M.getHistory(cur().id) || { undo: [] }).undo.length;
