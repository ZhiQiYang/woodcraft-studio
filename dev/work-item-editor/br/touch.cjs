// 手指操作（CDP Input.dispatchTouchEvent）：tl(page) → { drag, tap, pinch, tp }；axisPts(ev) → 移動把手各軸 { mid:[x,y], tip:[x,y], n }
exports.tl = async (page) => {
  const c = await page.context().newCDPSession(page);
  const tp = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) });
  const drag = async (x, y, dx, dy, n = 12, hold = 0) => { await tp('touchStart', [[x, y]]); if (hold) await page.waitForTimeout(hold); for (let i = 1; i <= n; i++) { await tp('touchMove', [[x + dx * i / n, y + dy * i / n]]); await page.waitForTimeout(25); } await tp('touchEnd', []); await page.waitForTimeout(400); };
  const tap = async (x, y) => { await tp('touchStart', [[x, y]]); await page.waitForTimeout(60); await tp('touchEnd', []); await page.waitForTimeout(400); };
  const pinch = async (x, y, d0, d1, n = 10) => { await tp('touchStart', [[x - d0, y], [x + d0, y]]); for (let i = 1; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; await tp('touchMove', [[x - d, y], [x + d, y]]); await page.waitForTimeout(25); } await tp('touchEnd', []); await page.waitForTimeout(400); };
  return { drag, tap, pinch, tp };
};
// 找把手各軸在螢幕上的點
exports.axisPts = (ev) => ev(`(() => { const tc = transformControls; if (!tc.object) return 'null'; const rc = editRenderer.domElement.getBoundingClientRect(), out = {};
  for (let y = rc.top; y < rc.bottom; y += 3) for (let x = rc.left; x < rc.right; x += 3) { const p = { x: ((x - rc.left) / rc.width) * 2 - 1, y: -((y - rc.top) / rc.height) * 2 + 1, button: 0 }; tc.axis = null; try { tc.pointerHover(p); } catch {} const a = tc.axis; if (a && !out[a]) out[a] = [x, y]; else if (a && out[a]) { out[a].push(x, y); } }
  tc.axis = null; const r = {}; for (const k in out) { const L = out[k]; let sx = 0, sy = 0, n = 0, far = null, fd = -1; const o = tc.object.position.clone().project(editCamera), ox = (o.x + 1) / 2 * rc.width + rc.left, oy = (1 - o.y) / 2 * rc.height + rc.top; for (let i = 0; i < L.length; i += 2) { sx += L[i]; sy += L[i + 1]; n++; const d = Math.hypot(L[i] - ox, L[i + 1] - oy); if (d > fd) { fd = d; far = [L[i], L[i + 1]]; } } r[k] = { mid: [Math.round(sx / n), Math.round(sy / n)], tip: far, n }; } return JSON.stringify(r); })()`).then(JSON.parse);
