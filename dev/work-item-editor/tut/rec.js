// 逐步動畫錄製：__flow(id,title,chapter) → __do / __ty / __key / __f → __end
(() => {
  const S = 0.75; let flow = null;
  const prep = async () => {
    document.querySelectorAll('#flow-svg-layer g path').forEach(p => { const c = getComputedStyle(p); p.setAttribute('stroke', c.stroke); p.setAttribute('stroke-width', c.strokeWidth); p.setAttribute('fill', 'none'); p.setAttribute('stroke-dasharray', c.strokeDasharray); p.setAttribute('opacity', c.opacity); });
    document.querySelectorAll('select').forEach(e => [...e.options].forEach(o => o.toggleAttribute('selected', o.selected)));
    document.querySelectorAll('input[type=checkbox],input[type=radio]').forEach(e => { if (e.checked) e.setAttribute('checked', ''); else e.removeAttribute('checked'); });
    const sc = [...document.querySelectorAll('body *')].filter(e => e.scrollTop > 0 && e.firstElementChild).map(e => ({ e, st: e.scrollTop, k: e.firstElementChild, m: e.firstElementChild.style.marginTop }));
    sc.forEach(o => { const mt = parseFloat(getComputedStyle(o.k).marginTop) || 0; o.k.style.marginTop = (mt - o.st) + 'px'; o.e.scrollTop = 0; });
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return () => sc.forEach(o => { o.k.style.marginTop = o.m; o.e.scrollTop = o.st; });
  };
  const pt = (at) => { if (!at) return null; if (Array.isArray(at) && typeof at[0] === 'number') return { at: at.slice(0, 2), rect: null }; const r = __rect(at); if (!r) throw new Error('not found: ' + JSON.stringify(at)); return { at: [Math.round(r.x + r.w / 2), Math.round(r.y + r.h / 2)], rect: [r.x, r.y, r.w, r.h] }; };
  window.__flow = (id, title, chapter) => { if (location.host !== 'localhost:8765') throw new Error('wrong origin'); flow = { id, title, chapter, vw: innerWidth, vh: innerHeight, scale: S, frames: [] }; return 'flow ' + id + ' ' + innerWidth + 'x' + innerHeight; };
  // 擷取目前畫面成一格。meta: {cap, at, act:'click'|'type'|'key'|'drag'|'look', text, to, hold}
  window.__f = async (meta = {}) => {
    if (!flow) throw new Error('no flow'); if (location.host !== 'localhost:8765') throw new Error('wrong origin');
    const p = pt(meta.at), q = meta.to ? pt(meta.to) : null; const t0 = performance.now();
    document.activeElement?.matches?.('[data-pal-menu],[data-more]') && !document.getElementById('ctx-menu').classList.contains('open') && document.activeElement.blur(); const undo = await prep();
    const cv = await htmlToImage.toCanvas(document.body, { width: innerWidth, height: innerHeight, pixelRatio: S, backgroundColor: '#ffffff', filter: (n) => !(n.tagName === 'IMG' && !n.getAttribute('src')) });
    undo();
    const n = String(flow.frames.length + 1).padStart(2, '0'), img = flow.id + '-' + n;
    const a = await fetch('/__anim/' + img + '.webp', { method: 'POST', body: cv.toDataURL('image/webp', 0.82) });
    const fr = { img, cap: meta.cap || '', act: meta.act || (p ? 'click' : 'look') }; if (p) { fr.at = p.at; if (p.rect) fr.rect = p.rect; } if (q) fr.to = q.at; if (meta.text != null) fr.text = String(meta.text); if (meta.hold) fr.hold = meta.hold;
    flow.frames.push(fr);
    return img + ' ' + (await a.text()) + ' ' + Math.round(performance.now() - t0) + 'ms' + (p ? ' @' + p.at.join(',') : '');
  };
  window.__do = async (sel, cap, ms = 700) => { const el = __q(sel); if (!el) throw new Error('not found: ' + sel); const r = await __f({ cap, at: el, act: 'click' }); el.click(); await __wait(ms); return r; };
  window.__ty = async (sel, val, cap, ms = 350) => { const el = __q(sel); if (!el) throw new Error('not found: ' + sel); const r = await __f({ cap, at: el, act: 'type', text: val }); el.focus(); __set(el, val); await __wait(ms); return r; };
  window.__end = async (cap, hold) => { const r = await __f({ cap, act: 'look', hold: hold || 2600 }); const a = await fetch('/__anim/' + flow.id + '.flow.json', { method: 'POST', body: JSON.stringify(flow) }); return r + ' | saved ' + flow.frames.length + ' frames ' + (await a.text()); };
  window.__save = async () => { const a = await fetch('/__anim/' + flow.id + '.flow.json', { method: 'POST', body: JSON.stringify(flow) }); return flow.frames.length + ' frames ' + (await a.text()); };
  window.__pop = () => { const f = flow.frames.pop(); return 'removed ' + (f && f.img); };
  window.__load = async (id) => { flow = await (await fetch('/__tut/anim/' + id + '.flow.json', { cache: 'no-store' })).json(); return flow.id + ' ' + flow.frames.length; };
  window.__flowState = () => flow && { id: flow.id, n: flow.frames.length, last: flow.frames[flow.frames.length - 1] };
  // 錄製狀態放在 sessionStorage，換頁後可接續
  window.__keep = () => sessionStorage.setItem('__flow', JSON.stringify(flow)); window.__resume = () => { flow = JSON.parse(sessionStorage.getItem('__flow')); return flow && flow.id + ' ' + flow.frames.length; };
})();
