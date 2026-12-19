// 116A 對抗審查共用：載入 rv116/B/h/hB.mjs（含 116B 包裝、grp*、hgr*）＋ mod87.mjs
process.chdir(process.env.KIT_DIR);
process.env.MOD ||= 'rv117/A/mod.mjs';
const H = await import(process.env.KIT_URL + 'rv117/A/hA117.mjs');
export const { api, cur, newItem, save, undo, S, toasts, THREE } = H;
export const bx = (name, x0, y0, z0, x1, y1, z1) => ({ id: name, name, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], size: [x1 - x0, y1 - y0, z1 - z0] });
// 房間（可平移 ox、oz）
export const room = ({ w = 4000, d = 3000, h = 2600, ox = 0, oz = 0, beams = [] } = {}) => { const T = 150, X = w / 2, Z = d / 2;
  const s = [bx('房間・地板', -X - T, -T, -Z - T, X + T, 0, Z + T), bx('房間・天花樓板', -X - T, h, -Z - T, X + T, h + T, Z + T), bx('房間・後牆', -X - T, 0, -Z - T, X + T, h, -Z), bx('房間・前牆', -X - T, 0, Z, X + T, h, Z + T), bx('房間・左牆', -X - T, 0, -Z, -X, h, Z), bx('房間・右牆', X, 0, -Z, X + T, h, Z)].map(x => ({ ...x, room: 1 }));
  beams.forEach((b, i) => { const yb = b.yb ?? 2100, wd = b.wd ?? 300, nm = 'RC 樑' + (i ? i + 1 : ''); if (b.side === 'back') s.push(bx(nm, b.from ?? -X, yb, -Z, b.to ?? X, h, -Z + wd)); });
  s.forEach(x => { x.pos = [x.pos[0] + ox, x.pos[1], x.pos[2] + oz]; }); return s; };
export const STK = (w = 915, d = 1830, h = 6) => [{ id: 'st', name: '矽酸鈣板', w, h, d, qty: 1, color: '#ffffff' }];
export const W = (it, p) => api.objExtent(it, { kind: 'wood', id: p.instanceId });
export const L = (it, l) => api.objExtent(it, { kind: 'layer', id: l.id });
export const hit = (a, b, e = 0.5) => [0, 1, 2].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > e);
export const SB = it => it.site.filter(x => !x.hide).map(x => ({ n: x.name, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
export const inSite = (it, P) => P.map(p => ({ p, w: SB(it).find(w => hit(W(it, p), w)) })).filter(x => x.w);
export const ceil = (atH = 2400, extra = {}, o = {}) => ({ L: 4000, W: 3000, st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false, sub: 0, ra: 'r', rb: 'r', fx: true, ...o, plane: { tilt: 180, yaw: 90, spin: 0, roll: false, at: 'ceil', atH, ...extra } });
export const wall = (at, Lx, two, o = {}) => ({ L: Lx, W: 2400, mods: '450', ra: 'r', rb: 'r', fx: false, sub: 0, ...o, plane: { tilt: 90, yaw: { back: 0, front: 180, left: 90, right: -90 }[at], spin: 90, roll: false, at, ...(two === undefined ? {} : { two }) } });
export const floor = (st, two, o = {}) => ({ L: 4000, W: 3000, ...(st ? { st: 'st', gap: 2, dir: 'long', joint: 'rail', stag: false } : { mods: '450' }), sub: 0, ra: 'r', rb: 'r', fx: false, ...o, plane: { tilt: 0, yaw: 0, spin: 90, roll: false, at: 'floor', ...(two === undefined ? {} : { two }) } });
export const ids = it => new Set(it.assemblyItems.map(p => p.instanceId));
export const grp = (it, p) => api.grpOfPart(it, { kind: 'wood', id: p.instanceId });
export const box = (B) => ({ min: [0, 1, 2].map(k => Math.min(...B.map(b => b.min[k]))), max: [0, 1, 2].map(k => Math.max(...B.map(b => b.max[k]))) });
export const r1 = v => Math.round(v * 10) / 10;
export const sig = (it, W0) => JSON.stringify(W0.map(id => it.assemblyItems.find(p => p.instanceId === id)).map(p => p ? p.pos.map(r1).concat(p.length) : null));
