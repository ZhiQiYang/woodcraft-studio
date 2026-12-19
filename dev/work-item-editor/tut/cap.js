// 擷取用：讓 3D 畫布保留畫面，並提供 __cap(name, focus[])
(() => {
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, a) { if (/webgl/.test(t)) a = Object.assign({}, a, { preserveDrawingBuffer: true }); return gc.call(this, t, a); };
  const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; };
  // '~文字' ＝ 找標籤／提示／文字含這段的可見元件（最小的那個）
  const STORED = { frame: ['frame', '用參數產生骨架'], sheetframe: ['frame', '依面材排骨架'], tile: ['more', '鋪滿板材'], guide: ['more', '參考線'], split: ['more', '拆步驟'], paint: ['more', '順序畫筆'] };
  const stored = f => { if (typeof f !== 'string' || f[0] === '~') return null; const e = document.querySelector(f); return e && e.closest('#pal-store') ? STORED[e.dataset.pal || e.dataset.ptool] : null; };
  window.__menuItem = t => [...document.querySelectorAll('#ctx-menu .ctx-item')].find(e => e.innerText.includes(t));
  window.__tab = async (k) => { document.getElementById('s3-tab-' + k).click(); await __wait(400); };
  window.__q = (f) => { if (typeof f !== 'string') return f; const sv = stored(f); if (sv) return document.querySelector('[data-pal-menu=' + sv[0] + ']'); if (f[0] !== '~') return [...document.querySelectorAll(f)].find(vis) || null; const t = f.slice(1); const c = [...document.querySelectorAll('button,a,select,input,textarea,label,[role=tab],[data-action],[data-pal],summary,h1,h2,h3,h4,strong,span,div')].filter(e => vis(e) && ((e.getAttribute('aria-label') || '').includes(t) || (e.title || '').includes(t) || ((e.innerText || '').includes(t) && (e.innerText || '').length < t.length + 30))); c.sort((a, b) => (a.getBoundingClientRect().width * a.getBoundingClientRect().height) - (b.getBoundingClientRect().width * b.getBoundingClientRect().height)); const btn = c.find(e => /^(BUTTON|A|SELECT|INPUT|TEXTAREA|LABEL)$/.test(e.tagName)); return btn || c[0] || null; };
  const rectOf = (f) => { if (Array.isArray(f)) { if (typeof f[0] === 'number') return { x: f[0], y: f[1], w: f[2], h: f[3] }; const rs = f.map(rectOf); if (rs.some(r => !r)) return null; const x0 = Math.min(...rs.map(r => r.x)), y0 = Math.min(...rs.map(r => r.y)); return { x: x0, y: y0, w: Math.max(...rs.map(r => r.x + r.w)) - x0, h: Math.max(...rs.map(r => r.y + r.h)) - y0 }; } const el = __q(f); if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
  window.__rect = rectOf; window.__wait = ms => new Promise(r => setTimeout(r, ms));
  window.__click = async (f, ms = 500) => { const el = __q(f); if (!el) throw new Error('not found: ' + f); el.click(); const sv = stored(f); if (sv) { await __wait(250); __menuItem(sv[1]).click(); } await __wait(ms); return true; };
  window.__set = (f, v) => { const el = __q(f); if (!el) throw new Error('nf ' + f); const d = Object.getOwnPropertyDescriptor(el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return el.value; };
  window.__item = async (name) => { const b = [...document.querySelectorAll('[data-action=select-item]')].find(e => e.innerText.includes(name)); if (!b) throw new Error('no item ' + name); b.click(); await __wait(700); };
  window.__step = async (n) => { if (![...document.querySelectorAll('.edit-step-btn')].some(vis)) { document.getElementById('mode-edit').click(); await __wait(700); } [...document.querySelectorAll('.edit-step-btn')][n - 1].click(); await __wait(800); };
  window.__cap = async (name, focus = []) => {
    if (location.host !== 'localhost:8765') throw new Error('wrong origin');
    document.activeElement?.matches?.('[data-pal-menu],[data-more]') && !document.getElementById('ctx-menu').classList.contains('open') && document.activeElement.blur(); 
    document.querySelectorAll('#flow-svg-layer g path').forEach(p => { const c = getComputedStyle(p); p.setAttribute('stroke', c.stroke); p.setAttribute('stroke-width', c.strokeWidth); p.setAttribute('fill', 'none'); p.setAttribute('stroke-dasharray', c.strokeDasharray); p.setAttribute('opacity', c.opacity); });
    document.querySelectorAll('select').forEach(e => [...e.options].forEach(o => o.toggleAttribute('selected', o.selected)));
    document.querySelectorAll('input[type=checkbox],input[type=radio]').forEach(e => { if (e.checked) e.setAttribute('checked', ''); else e.removeAttribute('checked'); });
    const sc = [...document.querySelectorAll('body *')].filter(e => e.scrollTop > 0 && e.firstElementChild).map(e => ({ e, st: e.scrollTop, k: e.firstElementChild, m: e.firstElementChild.style.marginTop }));
    sc.forEach(o => { const mt = parseFloat(getComputedStyle(o.k).marginTop) || 0; o.k.style.marginTop = (mt - o.st) + 'px'; o.e.scrollTop = 0; });
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const rects = focus.map(rectOf); if (rects.some(r => !r)) throw new Error('focus not found: ' + JSON.stringify(focus.filter((f, i) => !rects[i])));
    const cv = await htmlToImage.toCanvas(document.body, { width: innerWidth, height: innerHeight, pixelRatio: 1, backgroundColor: '#ffffff', filter: (n) => !(n.tagName === 'IMG' && !n.getAttribute('src')) });
    const a = await fetch('/__save/' + name + '.webp', { method: 'POST', body: cv.toDataURL('image/webp', 0.86) });
    await fetch('/__save/' + name + '.json', { method: 'POST', body: JSON.stringify({ name, vw: innerWidth, vh: innerHeight, focus: rects }) });
    sc.forEach(o => { o.k.style.marginTop = o.m; o.e.scrollTop = o.st; });
    return name + ' ' + (await a.text()) + ' ' + rects.map(r => [r.x, r.y, r.w, r.h].join(',')).join(' | ');
  };
  // 重播：依序執行 replay/run/<編號>.js，結果記到 replay/out/，出錯就停
  const AF = Object.getPrototypeOf(async function () {}).constructor;
  const run1 = async (id) => { if (location.host !== 'localhost:8765') throw new Error('wrong origin'); const src = await (await fetch('/__tut/replay/run/' + id + '.js', { cache: 'no-store' })).text(); let v, err = null; const t0 = performance.now(); try { v = await new AF(src)(); } catch (e) { err = String((e && e.message) || e); } let s; try { s = typeof v === 'string' ? v : JSON.stringify(v, null, 2); } catch { s = String(v); } await fetch('/__log/' + id, { method: 'POST', body: JSON.stringify({ id, err, v: s === undefined ? null : s, ms: Math.round(performance.now() - t0) }) }); return { id, err, len: String(s).length }; };
  window.__run = async (...ids) => { const o = []; for (const id of ids) { const r = await run1(id); if (r.err) throw new Error('STEP ' + id + ': ' + r.err.slice(0, 300)); o.push(id); await __wait(150); } return 'ok ' + o.join(' '); };
  window.__runx = async (id) => { const r = await run1(id); return r.err ? 'EXPECTED-ERR? ' + id + ': ' + r.err.slice(0, 200) : 'ok ' + id; };
  // 座標檢查：分頁的座標框會變，重播滑鼠動作前先確認游標真的落在預期的位置
  addEventListener('mousemove', e => { window.__mm = [e.clientX, e.clientY]; }, true);
  window.__probe = (x, y) => { const m = window.__mm || []; if (!(Math.abs(m[0] - x) <= 3 && Math.abs(m[1] - y) <= 3)) throw new Error('座標對不上：預期 ' + x + ',' + y + ' 實際 ' + m.join(',')); return 'probe ok ' + m.join(','); };
})();
