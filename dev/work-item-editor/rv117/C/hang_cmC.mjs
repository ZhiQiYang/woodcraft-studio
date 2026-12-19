// 117C 回歸測試共用（rv116/rv/hang_cm.mjs 的副本）：MOD=mod87.mjs（最新成品），用含 116B 包裝的 hang_h 測試環境
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv117/C/mod.mjs';
const H = await import(process.env.KIT_URL + 'rv117/C/hang_hC.mjs');
export const { api, cur, newItem, save, S, toasts } = H;
export const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
export const room = (w = 4000, d = 3000, h = 2600, extra = [], ox = 0) => { const T = 150, X = w / 2, Z = d / 2; return [bx('房間・地板', ox - X - T, -T, -Z - T, ox + X + T, 0, Z + T), bx('房間・天花樓板', ox - X - T, h, -Z - T, ox + X + T, h + T, Z + T), bx('房間・後牆', ox - X - T, 0, -Z - T, ox + X + T, h, -Z), bx('房間・前牆', ox - X - T, 0, Z, ox + X + T, h, Z + T), bx('房間・左牆', ox - X - T, 0, -Z, ox - X, h, Z), bx('房間・右牆', ox + X, 0, -Z, ox + X + T, h, Z)].map(x => ({ ...x, room: 1 })).concat(extra); };
export const STK = (w = 915, d = 1830) => [{ id: 'st', name: '矽酸鈣板', w, h: 6, d, qty: 1, color: '#ffffff' }];
export const ceil = (atH = 2400, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 366.4, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...(o.plane || {}) } });
export const E = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId });
export const EL = (it, l) => api.objExtent(it, { kind: 'layer', id: l.id });
export const rails = it => it.assemblyItems.filter(p => /^主料/.test(p.name));
export const allRefs = it => it.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId }));
export const hist = () => S.hist.I || { undo: [], redo: [] };
export const r1 = v => Math.round(v * 10) / 10;
export const steps = it => it.assemblySteps.map((s, i) => { const n = it.assemblyItems.filter(p => p.stepId === s.id).length, l = it.extraLayers.filter(x => x.stepId === s.id).length; return `${i + 1}.${s.title || '(無題)'}[料${n} 板${l}]`; }).join(' ');
export const sheetSteps = it => (it.modRules || []).filter(r => r.sheet).map(r => { const i = it.assemblySteps.findIndex(s => s.id === r.sheet.stepId); return i < 0 ? `不存在(${r.sheet.stepId})` : `${i + 1}.${it.assemblySteps[i].title || ''}`; }).join(',');
