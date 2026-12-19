import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { chapters, keys, notShown, anims } from './manifest.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.argv[2]; if (!out) throw new Error('need out dir');
const SH = path.join(here, 'shots'); const W = 1280, H = 800;
fs.mkdirSync(path.join(out, 'shots'), { recursive: true });
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const focusOf = n => JSON.parse(fs.readFileSync(path.join(SH, n + '.json'), 'utf8')).focus;
const used = new Set(); const resolved = [];
const pct = (v, t) => (v / t * 100).toFixed(3).replace(/\.?0+$/, '') + '%';
let body = '', toc = ''; const idx = [];
// 逐步動畫：anim/<id>.flow.json（rec.js 錄的）＋ anim/<id>-NN.webp
const AN = path.join(here, 'anim'); const flowData = {}; const animFiles = []; let animFrames = 0;
const flowsOf = {}; (anims || []).forEach(id => { const f = JSON.parse(fs.readFileSync(path.join(AN, id + '.flow.json'), 'utf8')); if (!f.frames.length) throw new Error('empty flow ' + id); (flowsOf[f.chapter] = flowsOf[f.chapter] || []).push(f); });
const CUR = '<svg viewBox="0 0 24 24"><path d="M4 2.5l15 9.2-6.3 1.5 3.9 7-2.7 1.5-3.9-7L5.2 19z" fill="#1f1d1a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
const animHtml = (f, chLabel) => {
  idx.push({ u: 'anim-' + f.id, c: chLabel + '・操作示範', n: '', t: f.title, f: [...new Set(f.frames.map(x => x.cap))].map(c => ['a', c]) });
  flowData[f.id] = { title: f.title, frames: f.frames.map(x => { if (x.at && (x.at[0] < 0 || x.at[0] > W || x.at[1] < 0 || x.at[1] > H)) throw new Error('cursor off-screen ' + x.img); if (!x.cap) throw new Error('no caption ' + x.img); animFiles.push(x.img); const o = { i: x.img, c: x.cap, a: x.act }; if (x.at) o.at = x.at; if (x.rect) o.r = x.rect; if (x.text != null) o.t = x.text; if (x.hold) o.h = x.hold; return o; }) };
  animFrames += f.frames.length;
  return `<div class="anim" id="anim-${f.id}" data-flow="${f.id}" tabindex="-1"><div class="anim-head"><span class="anim-tag">操作示範</span><strong>${esc(f.title)}</strong><em>${f.frames.length} 個實際畫面</em></div>
<div class="anim-stage" style="aspect-ratio:${W}/${H}"><img class="on" src="anim/${f.frames[0].img}.webp" width="960" height="600" loading="lazy" decoding="async" alt="${esc(f.title)}：第 1 個畫面（編輯器實際畫面）"><img alt=""><div class="anim-ring"></div><div class="anim-rip"></div><div class="anim-cur">${CUR}</div><div class="anim-typ"></div><button type="button" class="anim-big" aria-label="播放操作示範：${esc(f.title)}"><span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>播放操作示範</span></button></div>
<div class="anim-cap" aria-live="polite"><b></b><span></span></div>
<div class="anim-ctl"><button type="button" class="pv" aria-label="上一格"></button><button type="button" class="pp" aria-label="播放"></button><button type="button" class="nx" aria-label="下一格"></button><div class="anim-bar" aria-hidden="true"></div></div></div>`;
};
chapters.forEach((ch, ci) => {
  toc += `<a href="#${ch.id}" data-ch="${ch.id}"><i>${ci + 1}</i><span>${esc(ch.title)}</span></a>`;
  const chLabel = `第 ${ci + 1} 章　${ch.title}`;
  idx.push({ u: ch.id, c: `第 ${ci + 1} 章`, n: '', t: ch.title, f: [['p', ch.intro]] });
  body += `<section class="chapter" id="${ch.id}"><header class="ch-head"><div class="ch-no">第 ${ci + 1} 章</div><h2>${esc(ch.title)}</h2><p>${esc(ch.intro)}</p></header>${(flowsOf[ch.id] || []).map(f => animHtml(f, chLabel)).join('')}`;
  ch.steps.forEach((st, si) => {
    used.add(st.img); const fo = focusOf(st.img);
    const marks = st.marks.map(([ref, t, d]) => {
      let r = Array.isArray(ref) ? { x: ref[0], y: ref[1], w: ref[2], h: ref[3] } : fo[ref];
      if (!r || r.w <= 0 || r.h <= 0) throw new Error(`bad focus ${st.img} ${JSON.stringify(ref)}`);
      const pad = Array.isArray(ref) ? 0 : 3; let x = Math.max(1, r.x - pad), y = Math.max(1, r.y - pad), x2 = Math.min(W - 1, r.x + r.w + pad), y2 = Math.min(H - 1, r.y + r.h + pad);
      if (x2 - x < 8 || y2 - y < 8) throw new Error(`offscreen focus ${st.img} ${JSON.stringify(ref)}`);
      return { x, y, w: x2 - x, h: y2 - y, t, d };
    });
    resolved.push({ img: st.img, id: `${ch.id}-${si + 1}`, marks });
    idx.push({ u: `${ch.id}-${si + 1}`, c: chLabel, n: `${ci + 1}-${si + 1}`, t: st.title, f: [['p', st.text], ...marks.map((m, i) => ['m', `${m.t}：${m.d}`, i]), ...(st.extra === 'keys' ? keys.flatMap(([g, rows]) => rows.map(([k, d]) => ['k', `${k.split('　').join(' ')}　${d}（${g}）`])) : [])] });
    const mk = marks.map((m, i) => { const cls = ['mk']; if (m.w > W * 0.4 && m.h > H * 0.4) cls.push('in'); else if (m.y < 16) cls.push('lo'); if (m.x < 14) cls.push('ri');
      return `<button type="button" class="${cls.join(' ')}" data-i="${i}" data-r="${[m.x, m.y, m.w, m.h].map(v => Math.round(v)).join(',')}" style="left:${pct(m.x, W)};top:${pct(m.y, H)};width:${pct(m.w, W)};height:${pct(m.h, H)}" aria-label="${i + 1}. ${esc(m.t)}"><b>${i + 1}</b></button>`; }).join('');
    const notes = marks.map((m, i) => `<li data-i="${i}" tabindex="0" role="button"><b>${i + 1}</b><div><strong>${esc(m.t)}</strong><span>${esc(m.d)}</span></div></li>`).join('');
    let extra = '';
    if (st.extra === 'keys') extra = `<div class="keys">${keys.map(([g, rows]) => `<div class="kcol"><h4>${esc(g)}</h4><dl>${rows.map(([k, d]) => `<div><dt>${k.split('　').map(x => `<kbd>${esc(x)}</kbd>`).join('')}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>`).join('')}</div>`;
    body += `<article class="step" id="${ch.id}-${si + 1}"><h3><span class="sn">${ci + 1}-${si + 1}</span>${esc(st.title)}</h3><p class="lead">${esc(st.text)}</p>
<div class="fig"><div class="shot" style="aspect-ratio:${W}/${H}"><div class="shot-in"><img src="shots/${st.img}.webp" width="${W}" height="${H}" loading="lazy" decoding="async" alt="${esc(st.title)}：編輯器實際畫面">${mk}</div><button type="button" class="reset" hidden>顯示全圖</button></div>
<ol class="notes">${notes}</ol></div>${extra}</article>`;
  });
  body += `</section>`;
});
for (const n of used) fs.copyFileSync(path.join(SH, n + '.webp'), path.join(out, 'shots', n + '.webp'));
if (animFiles.length) { fs.mkdirSync(path.join(out, 'anim'), { recursive: true }); for (const n of animFiles) fs.copyFileSync(path.join(AN, n + '.webp'), path.join(out, 'anim', n + '.webp')); }
const animNote = animFrames ? `<li>部分章節開頭有<strong>操作示範</strong>：按播放會把一段實際操作的畫面連續播出來，游標和橘框標出每一步點哪裡、打什麼字。可以暫停，也可以一格一格看。</li>` : '';
fs.writeFileSync(path.join(here, 'resolved.json'), JSON.stringify(resolved));
const total = chapters.reduce((a, c) => a + c.steps.length, 0);
notShown.forEach(x => idx.push({ u: 'more', c: '這一頁還沒示範到的功能（沒有畫面）', n: '', t: x, f: [] }));
const css = fs.readFileSync(path.join(here, 'guide.css'), 'utf8') + fs.readFileSync(path.join(here, 'anim.css'), 'utf8') + fs.readFileSync(path.join(here, 'search.css'), 'utf8'); const js = fs.readFileSync(path.join(here, 'guide.js'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'anim.js'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'search.js'), 'utf8');
const html = `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>3D 工項流程編輯器 使用教學</title>
<meta name="description" content="3D 工項流程編輯器的完整使用教學：每一步都是實際操作的畫面，並標出要操作的元件。">
<style>${css}</style></head><body>
<header class="top"><div class="brand"><span class="dot"></span><span class="bn">3D 工項流程編輯器</span><em>使用教學</em></div><div class="qs" role="search"><input type="search" id="q" placeholder="搜尋功能，例如：量高度、墨線、復原" autocomplete="off" spellcheck="false" enterkeyhint="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="q-res" aria-label="搜尋教學"><kbd class="qk" aria-hidden="true">/</kbd><ul class="qr" id="q-res" role="listbox" aria-label="搜尋結果" hidden></ul><div class="sr-only" id="q-live" role="status" aria-live="polite"></div></div><a class="open" id="open-editor" href="../work-item-editor/">開啟編輯器</a></header>
<div class="layout"><nav class="toc" aria-label="章節"><div class="toc-in">${toc}</div></nav>
<main><section class="hero"><h1>3D 工項流程編輯器 使用教學</h1>
<p>從新增工項、備料、裁切，到在 3D 裡組裝、講解與輸出工料表，共 ${chapters.length} 章 ${total} 個畫面。<strong>每一張圖都是在編輯器裡實際操作後擷取的畫面</strong>，不是示意圖。</p>
<div class="how"><div class="how-demo"><span class="ring"><b>1</b></span></div><div><h2>這一頁怎麼看</h2><ul><li>圖上的<strong>橘色編號框</strong>是這一步要看或要操作的元件，編號對應圖片下方的說明。</li><li>想找某個功能，用頁首的<strong>搜尋框</strong>：打功能名稱或想做的事，例如「量高度」「墨線」「復原」，點結果就跳到那一步，並放大到相關的元件。電腦上按 <kbd>/</kbd> 也能直接開始打字。</li><li><strong>點說明或點編號框</strong>，畫面會放大到那個元件並把其他地方壓暗；再點一次或按「顯示全圖」恢復。</li>${animNote}<li>大部分示範用同一個工項「教學示範：平台骨架」從零做起，你可以開著編輯器跟著做。</li></ul></div></div></section>
${body}
<section class="chapter tail" id="more"><header class="ch-head"><h2>這一頁還沒示範到的功能</h2><p>下面這些功能在編輯器裡有，但這一頁沒有放實際操作後的結果畫面：</p></header><ul class="plain">${notShown.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="stamp">畫面擷取日期：2026-12-17。編輯器日後改版時，按鈕位置可能略有不同。</p></section>
</main></div>
<script type="application/json" id="search-data">${JSON.stringify(idx).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="anim-data">${JSON.stringify(flowData).replace(/</g, '\\u003c')}</script>
<script>${js}</script></body></html>`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('chapters', chapters.length, 'steps', total, 'shots', used.size, 'anims', Object.keys(flowData).length, 'frames', animFrames, 'html', html.length);
