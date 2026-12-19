/* ── 89. 放入時的預設落點：用外框（含長度與旋轉）判斷，不疊在別的料上 ── */
/* 旋轉後的外框半長（世界座標 X、Y、Z 方向）。rot 是 Euler XYZ（和 3D 畫面用的一樣） */
function spotHalf(rot, hx, hy, hz) {
  const r = Array.isArray(rot) ? rot : [0, 0, 0], a = Math.cos(r[0] || 0), b = Math.sin(r[0] || 0), c = Math.cos(r[1] || 0), d = Math.sin(r[1] || 0), e = Math.cos(r[2] || 0), f = Math.sin(r[2] || 0);
  const m = [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]];
  return m.map(row => Math.abs(row[0]) * hx + Math.abs(row[1]) * hy + Math.abs(row[2]) * hz);
}
/* 垂直方向要穿入 3mm 以上才算擋到（和結構健檢的標準一致）：板材放入時剛好落在 27mm 高的骨架頂面上，那是原本就要的 */
/* boxes：既有物件的外框 [{ c:[x,y,z], h:[半長x,半長y,半長z], g?:水平要留的間隙 }]；half：新物件的半長；回傳離原點最近的空位 */
/* g 沒寫＝留 gap（料與構件）；現場的牆柱 g = -1：可以貼齊，穿入超過 1.5mm 才算擋到（和結構健檢一致） */
function spotFree(boxes, half, baseY, gap = 40) {
  const B = boxes.filter(o => Math.abs(o.c[1] - baseY) < o.h[1] + half[1] - 3), r1 = v => Math.round(v * 10) / 10, G = o => o.g ?? gap, off = (o, i) => o.h[i] + half[i] + Math.max(G(o), 0);
  const hit = (x, z) => B.find(o => Math.abs(o.c[0] - x) < o.h[0] + half[0] + G(o) - 0.5 && Math.abs(o.c[2] - z) < o.h[2] + half[2] + G(o) - 0.5);
  if (!hit(0, 0)) return [0, baseY, 0];
  /* 離原點最近的空位；一樣近時選左右位移小的（也就是往前後排，角材長向的垂直方向） */
  let best = null; const take = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z) || hit(x, z)) return; const d = Math.hypot(x, z); if (!best || d < best.d - 0.01 || (d < best.d + 0.01 && Math.abs(x) < Math.abs(best.x) - 0.01)) best = { x, z, d }; };
  /* 候選位置：剛好貼著某個擋住的東西外緣的 X、Z 組合。東西很多時只拿離原點最近的幾十個來產生候選（檢查仍然看全部） */
  const K = B.length > 400 ? 30 : 60, far = o => Math.hypot(Math.max(0, Math.abs(o.c[0]) - o.h[0]), Math.max(0, Math.abs(o.c[2]) - o.h[2]));
  const N = B.length > K ? B.map(o => [far(o), o]).sort((p, q) => p[0] - q[0]).slice(0, K).map(p => p[1]) : B, xs = [0], zs = [0];
  N.forEach(o => [1, -1].forEach(sg => { xs.push(r1(o.c[0] + sg * off(o, 0))); zs.push(r1(o.c[2] + sg * off(o, 2))); })); zs.forEach(z => xs.forEach(x => take(x, z)));
  /* 保底：沿一個方向一路推過擋住的東西。每推一次就越過一個、不會回頭，最多推 B.length 次，一定找得到 */
  [[2, 1], [2, -1], [0, 1], [0, -1]].forEach(([i, sg]) => { const p = [0, 0, 0]; for (let n = 0; n <= B.length; n++) { const o = hit(p[0], p[2]); if (!o) { take(p[0], p[2]); return; } p[i] = r1(o.c[i] + sg * off(o, i)); } });
  return best ? [best.x, baseY, best.z] : null; /* 找不到（只會發生在尺寸大到算不出數字時）回 null，由呼叫端決定 */
}
function findNonOverlappingPos(item, baseY, half) {
  const num = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), arr = v => (Array.isArray(v) ? v : []).filter(o => o && typeof o === 'object');
  const hv = Array.isArray(half) ? half.map(Number) : null, H = num(hv) && hv.every(v => v > 0) ? hv : [19, 19, 19];
  const parts = [
    ...arr(item?.assemblyItems).map(o => ({ c: o.pos, h: spotHalf(o.rot, o.length / 2, o.h / 2, o.w / 2) })),
    ...arr(item?.extraLayers).map(o => ({ c: o.pos, h: spotHalf(o.rot, o.w / 2, o.h / 2, o.d / 2) })),
  ].filter(b => num(b.c) && num(b.h));
  const site = arr(item?.site).map(o => ({ c: o.pos, h: Array.isArray(o.size) ? o.size.map(v => v / 2) : null, g: -1 })).filter(b => num(b.c) && num(b.h));
  /* a：只避開料與構件。b：連現場的牆柱也避開。b 沒有比 a 遠太多才用 b——料比房間還長、或原點被一大塊現場物件包住時，寧可落在原點附近（健檢會提醒穿入現場），也不要丟到房間外面 */
  const a = spotFree(parts, H, baseY) || [0, baseY, 0]; if (!site.length) return a;
  const b = spotFree(parts.concat(site), H, baseY);
  return b && Math.hypot(b[0], b[2]) <= Math.hypot(a[0], a[2]) + 600 ? b : a;
}

export { spotHalf, spotFree, findNonOverlappingPos };
