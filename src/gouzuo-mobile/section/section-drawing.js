/* GZ-MOBILE:START section-drawing — 剖面材質、尺寸與重繪 */
const DEFS = `<defs>
<pattern id="conc" width="84" height="72" patternUnits="userSpaceOnUse"><rect width="84" height="72" fill="#b7b4ad"/><circle cx="61.3" cy="1.2" r="0.6" fill="#8f8b84" opacity="0.5"/><circle cx="5.5" cy="66.2" r="0.6" fill="#e6e3dc" opacity="0.75"/><circle cx="55.1" cy="42.0" r="0.6" fill="#8f8b84" opacity="0.6"/><circle cx="23.6" cy="32.7" r="0.5" fill="#6b6862" opacity="0.5"/><circle cx="77.9" cy="8.3" r="0.6" fill="#8f8b84" opacity="0.75"/><circle cx="82.7" cy="24.0" r="0.5" fill="#8f8b84" opacity="0.6"/><circle cx="74.3" cy="32.6" r="0.6" fill="#55524d" opacity="0.75"/><circle cx="29.3" cy="55.7" r="0.6" fill="#e6e3dc" opacity="0.6"/><circle cx="21.8" cy="57.1" r="0.6" fill="#55524d" opacity="0.5"/><circle cx="72.7" cy="17.9" r="0.8" fill="#6b6862" opacity="0.6"/><circle cx="78.9" cy="38.2" r="0.8" fill="#e6e3dc" opacity="0.6"/><circle cx="2.6" cy="20.3" r="0.5" fill="#e6e3dc" opacity="0.6"/><circle cx="63.5" cy="3.7" r="1.0" fill="#6b6862" opacity="0.5"/><circle cx="57.7" cy="12.6" r="0.6" fill="#8f8b84" opacity="0.75"/><circle cx="73.5" cy="61.6" r="0.8" fill="#55524d" opacity="0.6"/><circle cx="49.0" cy="27.6" r="0.8" fill="#8f8b84" opacity="0.6"/><circle cx="47.0" cy="5.8" r="0.5" fill="#8f8b84" opacity="0.5"/><circle cx="30.2" cy="27.2" r="0.5" fill="#8f8b84" opacity="0.5"/><circle cx="75.6" cy="53.6" r="1.0" fill="#8f8b84" opacity="0.6"/><circle cx="23.6" cy="67.1" r="0.6" fill="#6b6862" opacity="0.6"/><circle cx="15.7" cy="55.8" r="1.0" fill="#e6e3dc" opacity="0.5"/><circle cx="26.9" cy="70.4" r="1.0" fill="#55524d" opacity="0.75"/><circle cx="61.3" cy="38.5" r="0.8" fill="#e6e3dc" opacity="0.5"/><circle cx="11.8" cy="53.4" r="0.5" fill="#8f8b84" opacity="0.6"/><circle cx="77.8" cy="12.2" r="1.0" fill="#55524d" opacity="0.5"/><circle cx="44.5" cy="46.6" r="0.5" fill="#e6e3dc" opacity="0.5"/><circle cx="71.8" cy="63.9" r="0.5" fill="#55524d" opacity="0.5"/><circle cx="70.8" cy="2.0" r="0.6" fill="#8f8b84" opacity="0.75"/><circle cx="22.9" cy="67.0" r="1.0" fill="#55524d" opacity="0.75"/><circle cx="56.3" cy="68.8" r="0.5" fill="#e6e3dc" opacity="0.5"/><circle cx="54.4" cy="15.5" r="0.6" fill="#8f8b84" opacity="0.75"/><circle cx="77.1" cy="42.3" r="0.8" fill="#6b6862" opacity="0.6"/><circle cx="1.7" cy="52.9" r="0.6" fill="#8f8b84" opacity="0.75"/><circle cx="39.9" cy="34.5" r="0.5" fill="#8f8b84" opacity="0.5"/><circle cx="28.9" cy="52.4" r="1.0" fill="#8f8b84" opacity="0.75"/><circle cx="55.5" cy="21.1" r="0.8" fill="#8f8b84" opacity="0.6"/><circle cx="59.7" cy="10.6" r="0.6" fill="#e6e3dc" opacity="0.6"/><circle cx="8.0" cy="2.7" r="0.6" fill="#6b6862" opacity="0.5"/><circle cx="37.8" cy="42.4" r="0.6" fill="#55524d" opacity="0.6"/><circle cx="7.1" cy="53.3" r="0.6" fill="#8f8b84" opacity="0.6"/><circle cx="71.5" cy="7.0" r="0.8" fill="#e6e3dc" opacity="0.5"/><circle cx="32.7" cy="28.0" r="0.5" fill="#e6e3dc" opacity="0.75"/><circle cx="31.8" cy="65.6" r="0.6" fill="#e6e3dc" opacity="0.6"/><circle cx="65.5" cy="44.7" r="1.0" fill="#e6e3dc" opacity="0.6"/><circle cx="62.9" cy="6.4" r="1.0" fill="#8f8b84" opacity="0.5"/><circle cx="37.2" cy="66.0" r="1.0" fill="#e6e3dc" opacity="0.6"/><circle cx="75.2" cy="22.3" r="0.5" fill="#6b6862" opacity="0.5"/><circle cx="1.4" cy="28.6" r="0.6" fill="#e6e3dc" opacity="0.75"/><circle cx="42.4" cy="34.2" r="0.8" fill="#8f8b84" opacity="0.6"/><circle cx="51.3" cy="23.7" r="0.5" fill="#e6e3dc" opacity="0.75"/><circle cx="59.3" cy="38.1" r="0.5" fill="#6b6862" opacity="0.5"/><circle cx="48.6" cy="49.0" r="1.0" fill="#e6e3dc" opacity="0.5"/><circle cx="54.7" cy="13.5" r="0.5" fill="#55524d" opacity="0.75"/><circle cx="6.5" cy="63.9" r="0.5" fill="#6b6862" opacity="0.5"/><circle cx="17.5" cy="41.2" r="0.5" fill="#6b6862" opacity="0.5"/><circle cx="2.5" cy="53.0" r="1.0" fill="#e6e3dc" opacity="0.75"/><circle cx="54.0" cy="46.1" r="0.8" fill="#8f8b84" opacity="0.5"/><circle cx="3.6" cy="13.0" r="0.8" fill="#8f8b84" opacity="0.6"/><circle cx="45.5" cy="30.9" r="0.8" fill="#e6e3dc" opacity="0.75"/><circle cx="71.2" cy="52.1" r="1.0" fill="#55524d" opacity="0.6"/><polygon points="69.3,9.2 69.2,7.8 71.6,6.9 73.5,7.9 74.1,8.9 74.0,11.7 72.4,12.1 70.5,11.5" fill="#7b7872" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="44.1,56.7 45.5,54.8 48.5,55.6 50.4,57.6 50.1,60.2 47.9,61.5 45.5,61.9 43.5,59.1" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="33.7,22.0 33.5,23.5 31.6,23.6 30.3,22.9 30.1,21.4 31.3,20.5 32.9,20.9" fill="#d4d1ca" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="53.8,67.1 54.2,65.2 55.2,64.8 57.3,64.6 59.4,66.0 58.6,67.1 57.1,68.4 55.0,68.8" fill="#aea695" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="37.6,61.8 37.0,63.8 35.5,64.6 34.4,63.4 34.3,62.0 35.4,60.5 36.3,60.7" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="28.5,42.2 27.0,41.1 27.0,38.9 28.8,37.9 30.6,37.8 31.7,39.5 30.9,41.6" fill="#d4d1ca" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="60.1,36.8 57.0,38.5 55.3,39.0 53.1,35.8 52.8,32.8 55.5,30.9 58.7,31.9 60.3,34.6" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="70.6,50.7 67.3,48.9 66.2,47.4 68.1,43.5 70.4,42.7 72.3,42.0 74.3,44.5 72.9,48.5" fill="#96928a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="23.9,25.0 26.0,25.4 26.5,27.6 24.9,28.5 23.3,28.5 22.9,26.0" fill="#d4d1ca" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="40.9,47.8 42.0,48.4 42.4,49.9 40.4,51.6 38.3,50.8 36.4,49.9 36.8,48.2 38.0,47.4" fill="#aea695" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="65.8,64.1 66.7,61.4 71.1,60.0 73.0,61.0 73.9,63.5 72.3,67.7 68.3,68.9 66.1,67.9" fill="#aea695" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="73.9,35.4 73.5,30.7 77.3,29.8 80.2,31.7 80.3,35.1 77.0,36.7" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="80.8,54.4 81.1,56.7 79.0,57.7 77.0,56.6 77.4,54.1 79.5,53.5" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="9.3,55.4 7.3,55.7 5.9,55.2 6.8,53.0 9.2,52.7 10.6,53.5" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="56.2,10.6 55.7,12.8 54.3,13.7 52.7,12.4 52.7,11.0 54.1,9.8" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="12.5,21.9 15.2,24.3 17.0,28.2 16.0,29.5 11.1,28.5 8.7,27.2 7.5,23.5 10.3,22.2" fill="#a19d95" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="20.1,35.1 20.5,36.7 19.9,37.6 18.9,37.6 17.2,35.7 17.7,34.8 18.7,34.3" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="29.6,55.8 28.3,58.0 25.8,57.5 24.5,56.2 25.6,52.8 28.0,51.1 29.6,52.8" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="36.4,9.7 37.3,11.9 36.5,13.6 34.8,14.0 33.5,13.1 32.9,11.1 33.9,9.7" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="25.3,8.7 26.3,9.7 26.2,11.2 25.0,12.4 24.2,12.5 22.5,11.7 22.6,10.1 23.7,8.9" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="6.4,11.2 8.0,9.9 9.8,10.1 10.0,11.7 8.2,13.2 6.2,12.6" fill="#aea695" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="57.4,57.5 59.5,56.1 61.0,56.8 62.3,58.7 61.4,59.6 59.0,60.3 57.7,59.8" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="15.9,56.6 18.5,54.4 20.1,54.4 19.8,58.1 18.0,59.2 16.1,59.1" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="5.7,9.0 3.0,8.9 1.3,7.2 2.1,6.1 4.5,6.1 6.0,7.5" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="30.5,64.5 29.9,65.3 28.8,66.3 27.8,65.9 27.1,64.8 27.3,64.0 28.3,63.4 29.8,63.7" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="75.3,19.9 74.1,22.4 70.2,21.3 67.3,17.8 69.4,15.8 72.5,15.7" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="12.5,12.1 13.7,10.8 16.2,10.2 19.1,11.6 19.7,13.6 18.7,16.7 15.5,17.1 13.5,15.2" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="31.8,47.2 31.6,48.7 30.5,48.8 29.3,48.0 29.0,46.8 29.7,45.9 31.0,46.2" fill="#7b7872" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="47.7,18.9 47.0,23.6 43.7,25.7 42.3,24.8 42.4,20.2 45.1,18.1" fill="#aea695" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="5.8,33.4 4.0,33.3 2.5,32.0 3.6,30.5 5.1,29.9 6.6,30.4 6.9,32.1" fill="#c7c0b2" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="31.4,29.1 32.6,28.7 33.5,28.7 34.4,29.2 34.3,30.8 33.2,31.5 32.4,31.4 31.3,30.8" fill="#b8b4ac" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="22.1,49.5 20.6,50.3 18.7,49.5 19.1,47.7 21.2,47.0 22.4,47.8" fill="#9c958a" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="45.1,38.3 43.0,39.3 41.5,39.0 41.3,37.7 42.5,36.1 43.8,35.9 44.9,36.9" fill="#d4d1ca" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/><polygon points="54.7,53.6 54.6,52.7 55.6,51.8 56.7,51.5 57.6,52.4 57.7,53.4 57.1,54.4 55.9,54.7" fill="#8d8a83" stroke="#6f6c66" stroke-width=".5" stroke-opacity=".55" stroke-linejoin="round"/></pattern>
<pattern id="fiber" width="19" height="23" patternUnits="userSpaceOnUse"><path d="M4.1 21.2l0.2 1.8M1.5 5.4l-0.3 3.4M11.6 10.1l-0.0 2.4M3.5 18.3l-0.3 1.8M0.4 5.9l0.4 2.3M6.8 2.5l0.5 2.1M1.1 13.6l0.2 2.3M6.1 15.2l0.1 2.5M16.2 12.8l-0.4 1.9M17.0 10.8l0.4 1.9M10.4 16.0l-0.2 3.2M6.4 19.3l0.3 1.8M1.8 15.2l0.4 2.9M15.2 11.1l-0.3 2.0M9.5 11.2l0.4 1.7" fill="none" stroke="#8f938b" stroke-width=".5" stroke-linecap="round" opacity=".6"/><circle cx="4" cy="15" r=".55" fill="#fff"/><circle cx="13" cy="5" r=".45" fill="#a5a9a1"/></pattern>
<pattern id="fiberH" width="23" height="19" patternUnits="userSpaceOnUse"><path d="M15.4 9.1l2.0 -0.3M7.6 0.2l2.1 -0.1M18.4 6.8l3.2 -0.3M3.7 7.1l2.8 0.5M16.9 3.6l2.1 -0.5M7.5 13.8l1.9 -0.1M9.0 4.2l2.4 -0.1M6.4 10.6l1.8 -0.4M11.5 1.9l2.2 0.3M15.6 9.1l3.4 -0.4M3.1 0.3l2.3 0.1M7.7 13.4l3.3 -0.5M4.6 15.0l3.2 -0.5M16.7 17.4l3.4 0.1M21.3 3.2l2.4 -0.4" fill="none" stroke="#8f938b" stroke-width=".5" stroke-linecap="round" opacity=".6"/><circle cx="15" cy="4" r=".55" fill="#fff"/><circle cx="5" cy="13" r=".45" fill="#a5a9a1"/></pattern>
<pattern id="pore" width="13" height="11" patternUnits="userSpaceOnUse"><g fill="#7a4a22" opacity=".3"><circle cx="4.9" cy="6.3" r="0.35"/><circle cx="5.9" cy="7.6" r="0.55"/><circle cx="12.0" cy="2.5" r="0.35"/><circle cx="11.7" cy="9.9" r="0.45"/><circle cx="6.6" cy="9.4" r="0.45"/><circle cx="9.8" cy="1.6" r="0.55"/><circle cx="9.9" cy="4.2" r="0.45"/><circle cx="0.9" cy="10.0" r="0.35"/><circle cx="3.0" cy="5.6" r="0.45"/><circle cx="11.5" cy="3.9" r="0.55"/><circle cx="7.0" cy="3.6" r="0.45"/><circle cx="4.2" cy="8.5" r="0.55"/><circle cx="2.3" cy="7.4" r="0.45"/></g></pattern>
<linearGradient id="vol" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#3c280a" stop-opacity=".14"/></linearGradient>
<linearGradient id="fadeL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e3dfd7" stop-opacity=".7"/><stop offset=".5" stop-color="#e3dfd7" stop-opacity="0"/></linearGradient>
<linearGradient id="fadeR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#e3dfd7" stop-opacity=".7"/><stop offset=".5" stop-color="#e3dfd7" stop-opacity="0"/></linearGradient>
<linearGradient id="fadeT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3dfd7" stop-opacity=".7"/><stop offset=".5" stop-color="#e3dfd7" stop-opacity="0"/></linearGradient>
<linearGradient id="fadeB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e3dfd7" stop-opacity=".7"/><stop offset=".5" stop-color="#e3dfd7" stop-opacity="0"/></linearGradient>
<linearGradient id="shL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2622" stop-opacity=".2"/><stop offset="1" stop-color="#2a2622" stop-opacity="0"/></linearGradient>
<linearGradient id="shR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#2a2622" stop-opacity=".2"/><stop offset="1" stop-color="#2a2622" stop-opacity="0"/></linearGradient>
<linearGradient id="shT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2622" stop-opacity=".2"/><stop offset="1" stop-color="#2a2622" stop-opacity="0"/></linearGradient>
</defs>`;
/* 花紋（混凝土、纖維、木紋）只放一次：每一格重畫只換 <g> 裡面的圖形，不用每次重新解析這一大段 */
cv.innerHTML = DEFS + '<g></g>'; const cvG = cv.lastChild;
const CUT = '#33302b';
const rcFill = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#conc)"/>`;
/* 材料照實物的剖面畫。
   集層角材：薄單板一層一層膠合，層線順著長邊（27 那一邊疊 9 層）。
   夾板：奇數層、木紋一層直一層橫，所以深淺相間。
   木心板：兩面是薄皮，中間是一條一條拼起來的實木條。
   矽酸鈣板：灰白色、均質、帶細纖維。 */
const rnd = (a, b) => { let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; t = Math.imul(t ^ t >>> 13, 1274126177);
  return ((t ^ t >>> 16) >>> 0) / 4294967296; };
const TONE = { stud: ['#f1dcb4', '#e8ca99', '#edd3a6', '#e2c08c', '#f4e1be'], light: ['#e6c29a', '#dfb88c', '#ebcba6'], dark: ['#a5673d',
  '#b17447', '#995c35'], core: ['#f4e8cd', '#eddcb8', '#f7eed8', '#e6d2a6', '#f1e3c2', '#e9d8b0'] };
function matArt(cls, x, y, w, h, tmm, seed) {
  const vert = w <= h, S = vert ? w : h, Lg = vert ? h : w, r2 = v => Math.round(v * 100) / 100, pick = (a, i) => a[Math.floor(rnd(seed,
    i) * a.length) % a.length];
  const R = (a0, b0, a1, b1, f) => vert ? `<rect x="${r2(x + a0)}" y="${r2(y + b0)}" width="${r2(a1 - a0)}" height="${r2(b1 -
    b0)}" fill="${f}"/>` : `<rect x="${r2(x + b0)}" y="${r2(y + a0)}" width="${r2(b1 - b0)}" height="${r2(a1 - a0)}" fill="${f}"/>`;
  const Ln = a => vert ? `M${r2(x + a)} ${r2(y)}v${r2(h)}` : `M${r2(x)} ${r2(y + a)}h${r2(w)}`;
  const full = f => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const vol = S >= 8 ? full('url(#vol)') : '';
  const layers = (wts, fills, glue) => { const sum = wts.reduce((p, q) => p + q, 0); let a = 0, o = '', d = '';
    wts.forEach((q, i) => { const a1 = i === wts.length - 1 ? S : a + q / sum * S; o += R(a, 0, a1, Lg, fills[i]);
      if (i < wts.length - 1) d += Ln(a1); a = a1; });
    return o + `<path d="${d}" fill="none" stroke="${glue}" stroke-width="${r2(Math.max(0.55, Math.min(1.3, S / wts.length *
      0.17)))}" opacity=".85"/>`; };
  if (cls === 'cal') return full('#e6e6de') + (S >= 5 ? full(`url(#fiber${vert ? '' : 'H'})`) + `<path d="${Ln(S * 0.34)}${Ln(S *
    0.67)}" fill="none" stroke="#9a9e96" stroke-width=".5" opacity=".45"/>` : '') + vol;
  if (cls === 'stud') { const n = Math.max(3, Math.round(tmm / 3)); if (S / n < 1.7) return full('#e8ca99');
    const wts = [], fills = []; for (let i = 0; i < n; i++) { wts.push(0.85 + 0.3 * rnd(seed, i)); fills.push(pick(TONE.stud, i + 40)); }
    return full('#e8ca99') + layers(wts, fills, '#7a4a22') + (S >= 16 ? full('url(#pore)') : '') + vol; }
  if (cls === 'ply') { const n = tmm <= 10 ? 5 : tmm <= 15 ? 7 : 9; if (S / n < 1.2) return full('#cf9c6c');
    const wts = [], fills = []; for (let i = 0; i < n; i++) { wts.push(i === 0 || i === n - 1 ? 0.6 : 1);
      fills.push(pick(i % 2 ? TONE.dark : TONE.light, i)); }
    return full('#cf9c6c') + layers(wts, fills, '#5f3418') + vol; }
  /* 木心板 */
  const sc = S / tmm; if (S < 7) return full('#eddcb8') + `<path d="${Ln(S * 0.14)}${Ln(S * 0.86)}" fill="none" stroke="#86562a" stroke-width=".6"/>`;
  const f1 = Math.max(0.9, 0.7 * sc), f2 = Math.max(1.2, 1.6 * sc), c0 = f1 + f2, c1 = S - c0;
  let o = full('#eddcb8') + R(0, 0, f1, Lg, '#e6c29a') + R(f1, 0, c0, Lg, '#b57a4d') + R(c1, 0, S - f1, Lg, '#b57a4d') + R(S - f1, 0, S,
    Lg, '#e6c29a'), d = Ln(f1) + Ln(c0) + Ln(c1) + Ln(S - f1), g = '';
  if (sc * 30 >= 5) { const v0 = (vert ? -y : -x) - 30, v1 = (vert ? VH() - y : W() - x) + 30; let b = 0;
    for (let j = 0; b < Lg && j < 400; j++) { const len = (22 + 24 * rnd(seed, j)) * sc, b1 = Math.min(Lg, b + len);
      if (b1 > v0 && b < v1) { o += R(c0, b, c1, b1, pick(TONE.core, j + 9)); const cw = c1 - c0, bl = b1 - b;
        if (b1 < Lg) d += vert ? `M${r2(x + c0)} ${r2(y + b1)}h${r2(cw)}` : `M${r2(x + b1)} ${r2(y + c0)}v${r2(cw)}`;
        if (cw >= 9 && bl >= 12) for (let k = 0; k < 2; k++) { const t1 = 0.15 + 0.7 * rnd(seed + k, j + 77), t2 = t1 + (rnd(seed, j + k *
          5) - 0.5) * 0.9, q = (a, bb) => vert ? `${r2(x + a)} ${r2(y + Math.max(b, Math.min(b1, bb)))}` : `${r2(x + Math.max(b, Math.min(
          b1, bb)))} ${r2(y + a)}`;
          g += `M${q(c0, b + t1 * bl)}Q${q((c0 + c1) / 2, b + t2 * bl)} ${q(c1, b + (t1 + (rnd(seed, j + k) - 0.5) * 0.3) * bl)}`; } }
      b = b1; } }
  return o + (g ? `<path d="${g}" fill="none" stroke="#a07a45" stroke-width=".8" opacity=".4"/>` : '') + (S >= 16 ? `<rect x="${vert ? x +
    c0 : x}" y="${vert ? y : y + c0}" width="${vert ? c1 - c0 : w}" height="${vert ? h : c1 - c0}" fill="url(#pore)" opacity=".6"/>` :
    '') + `<path d="${d}" fill="none" stroke="#86562a" stroke-width="${r2(Math.max(0.55, Math.min(1, sc * 0.5)))}" opacity=".85"/>` + vol;
}
/* 工具列裡的材料小圖：尺寸寫在 style，不然會被選單圖示的 19px 蓋掉。高度固定，角材照比例，板子畫成直的或橫的一條（厚的板子粗一點） */
function matMini(m, i, hh) { let w, h;
  if (m.stud) { const k = hh / Math.max(m.w, m.h); w = Math.round(m.w * k); h = Math.round(m.h * k); }
  else { const t = Math.max(4, Math.round(Math.min(m.w, m.h) * 0.42)); if (m.w > m.h) { w = Math.round(hh * 1.5); h = t; } else { w = t; h = hh; } }
  return `<svg style="width:${w}px;height:${h}px" viewBox="0 0 ${w} ${h}" aria-hidden="true">${matArt(m.cls, 0, 0, w, h, Math.min(m.w, m.h), 3 +
    i)}<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${m.cls === 'cal' ? '#8d9189' :
    '#86562a'}" stroke-width="1"/></svg>`; }
/* 尺寸線：細線加兩端的斜撇，施工圖的畫法 */
const dim = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}M${x1 - 4} ${y1 + 4}l8 -8M${x2 - 4} ${y2 +
  4}l8 -8" fill="none" stroke="#2a2622" stroke-width="1.2" stroke-linecap="round"/>`;
/* 磁磚：畫成牆面外面多出來的一層，不是牆面那條線，表面也不是一個平面。
   一塊一塊分開畫：每塊正面的角是圓的，塊和塊之間是凹下去的填縫，每塊凸出的量差一點點（現場貼出來就是這樣）；後面是黏著層。
   凸出最多的那一塊剛好到填的數字：現場是拿角材靠上去量，角材碰到的就是最凸的地方。其餘只會往牆裡縮，不會超出去。
   磚縫每 300 一道，只是示意。拉遠時至少 4px 寬，才看得到它貼到多高；遠到分不出一塊一塊時才畫成一條。 */
function tileSvg(it, on) {
  const z = view.s, right = it.x > 0, S = Math.max(it.w * z, 4), h = Math.max(it.h * z, 4), yB = sy(it.y), yT = yB - h, d = right ? -1 : 1;
  const wall = right ? sx(it.x + it.w) : sx(it.x), X = v => r2(wall + d * v), c = on ? '#1f5fe0' : '#23696b', sw = on ? 2 : 1, step = 300 * z;
  /* 上緣有高有低（it.lo＝最低的地方）：最低以下一定有磁磚，畫實的；最低到最高之間有的地方有、有的地方沒有，畫淡的虛線。
     另外從最低點拉一條橫線過整個房間：天花完成面要比它低，才蓋得住磁磚和 RC 的交界。 */
  const lo = it.lo > 0 && it.lo < it.h ? it.lo : it.h, yL = lo < it.h ? yB - lo * z : yT, far = right ? sx(0) : sx(env.RW);
  const box = (v0, v1, y0, y1, fill, op) => y1 - y0 < 0.3 ? '' : `<rect x="${X(right ? v1 : v0)}" y="${r2(y0)}" width="${r2(v1 - v0)}" height="${r2(y1 - y0)}" fill="${
    fill}"${op ? ' opacity=".4"' : ''}/>`;
  const guide = lo < it.h ? `<path d="M${X(0)} ${r2(yL)}H${r2(far)}" fill="none" stroke="#23696b" stroke-width="1.3" stroke-dasharray="7 5" opacity=".75"/>` +
    `<text x="${X(S + 12)}" y="${r2(yL + 15)}" text-anchor="${right ? 'end' : 'start'}" font-size="12" font-weight="700" fill="#1c5759" stroke="#fbfaf6" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round">磁磚最低 ${
      fmt(lo)}・天花完成面要比這條低</text>` : '';
  const faint = t => t ? `<path d="${t}" fill="#a9d3d0" fill-opacity=".4" stroke="${c}" stroke-width="${sw}" stroke-dasharray="3 2.5" stroke-linejoin="round"/>` : '';
  if (step < 7) return box(0, S, yL, yB, '#a9d3d0') + box(0, S, yT, yL, '#a9d3d0', 1) + `<path d="M${X(0)} ${r2(yL)}H${X(S)}V${r2(yB)}" fill="none" stroke="${
    c}" stroke-width="${sw + .6}"/>` + (lo < it.h ? `<path d="M${X(0)} ${r2(yT)}H${X(S)}V${r2(yL)}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-dasharray="3 2.5"/>` : '') + guide;
  const body = Math.max(Math.min(S * 0.55, 10 * z), Math.min(S, 3)), lip = Math.min(body * 0.35, Math.max(1, 2 * z)), sink = Math.min(body * 0.3, Math.max(
    0.8, 1.5 * z)), gap = Math.max(1.2, Math.min(3 * z, 4)), n = Math.min(400, Math.ceil(it.h / 300 - 1e-9));
  const off = []; for (let k = 0; k < n; k++) off.push(rnd(it.id * 31 + 7, k)); const least = Math.min(...off);
  /* 拉近到看得出磚的厚度：磚體和正面那層釉分開畫（切開的磁磚就是淺色的坯體加一層釉） */
  const glaze = body >= 14 ? Math.max(2, Math.min(1.4 * z, body * 0.3)) : 0;
  let o = box(0, S - lip - sink, yL, yB, '#bdb8ac') + box(0, S - lip - sink, yT, yL, '#bdb8ac', 1) + (S - body > 0.5 ? box(0, S - body, yL, yB, '#ddd8ce') : ''), t = '',
    gl = '', tf = '';
  for (let k = 0; k < n; k++) { const b1 = yB - k * step - (k ? gap / 2 : 0), b0 = Math.max(yT, yB - (k + 1) * step + gap / 2);
    if (b1 - b0 < 1 || b0 > VH() + 4 || b1 < -4) continue;
    const f = S - (off[k] - least) * lip;
    /* 跨過最低點的那一塊分成兩段：下面實的、上面淡的 */
    for (const [y0, y1, solid] of b0 < yL && b1 > yL ? [[yL, b1, 1], [b0, yL, 0]] : [[b0, b1, b0 >= yL]]) { if (y1 - y0 < 1) continue;
      const r = Math.min(body * 0.4, Math.max(0.8, 1.6 * z), (y1 - y0) / 3);
      const shape = back => `M${X(back)} ${r2(y0)}H${X(f - r)}Q${X(f)} ${r2(y0)} ${X(f)} ${r2(y0 + r)}V${r2(y1 - r)}Q${X(f)} ${r2(y1)} ${X(f - r)} ${r2(y1)}H${X(back)}Z`;
      if (!solid) { tf += shape(f - body); continue; }
      t += shape(f - body); if (glaze) gl += shape(f - Math.max(glaze, r)); } }
  return o + faint(tf) + `<path d="${t}" fill="${glaze ? '#d6e6e2' : '#a9d3d0'}"/>` + (gl ? `<path d="${gl}" fill="#8cc7c2"/>` : '') +
    `<path d="${t}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linejoin="round"/>` + guide;
}
function itemSvg(it, ghost) {
  const mn = it.stud ? 8 : it.rc || ghost ? 3 : 4, w = Math.max(it.w * view.s, mn), h = Math.max(it.h * view.s, mn);
  /* 小比例下筆畫至少能辨識，貼右牆或天花的材料從接觸面往室內畫，不讓筆畫沒入 RC。 */
  const x = !it.rc && it.x + it.w === env.RW ? sx(env.RW) - w : sx(it.x);
  const y = !it.rc && it.y + it.h === H ? sy(H) : sy(it.y) - h;
  if (ghost) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#dfe9ff" stroke="#1f5fe0" stroke-width="2" stroke-dasharray="5 4"/>`;
  const on = it.id === sel;
  if (it.ac) return acSvg(it, on); if (it.pipe) return pipeSvg(it, on);
  if (it.tile) return tileSvg(it, on);
  if (it.rc) { const aL = it.x === 0, aR = it.x + it.w === env.RW, aT = it.y + it.h === H, aB = it.y === 0, e = 3, c = on ? '#1f5fe0' : CUT;
    const X0 = x - (aL ? e : 0), Y0 = y - (aT ? e : 0), X1 = x + w + (aR ? e : 0), Y1 = y + h + (aB ? e : 0);
    let o = rcFill(X0, Y0, X1 - X0, Y1 - Y0), d = '';
    /* 露在房間裡的邊連成一條折線（轉角尖角相接），兩端剛好接到牆、天花交界線的外緣（交界線寬 2.5，所以多 1.25），不戳進混凝土 */
    const C = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], open = [!aT, !aR, !aB, !aL], k = 1.25;  /* 邊 i：C[i] → C[i+1] */
    if (open.every(Boolean)) d = `M${C[0]}L${C[1]}L${C[2]}L${C[3]}Z`;
    else { const s0 = open.findIndex((v, i) => !v) ; for (let n = 1; n <= 4; n++) { const i = (s0 + n) % 4; if (!open[i] || open[(i + 3) %
      4]) continue;
        let j = i, P = [C[i].slice()]; while (open[j] && P.length < 5) { P.push(C[(j + 1) % 4].slice()); j = (j + 1) % 4; }
        const ext = (p, q) => { const dx = Math.sign(p[0] - q[0]), dy = Math.sign(p[1] - q[1]); p[0] += dx * k; p[1] += dy * k; };
        ext(P[0], P[1]); ext(P[P.length - 1], P[P.length - 2]); d += 'M' + P.map(q => q.join(' ')).join('L'); } }
    o += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${on ? 4 : 2.5}" stroke-linecap="butt" stroke-linejoin="miter"/>`;
    if (w > 40 && h > 26) o += `<rect x="${x + w / 2 - 17}" y="${y + h / 2 -
      10}" width="34" height="20" rx="5" fill="#fbfaf6" fill-opacity=".94" stroke="#2a2622" stroke-opacity=".16"/><text x="${x + w /
      2}" y="${y + h / 2 + 4.5}" text-anchor="middle" font-size="12" font-weight="700" letter-spacing=".6" fill="#2a2622">RC</text>`;
    return o; }
  const m = matOf(it.k);
  const st = m.cls === 'cal' ? (Math.min(w, h) <= 5 ? '#455853' : '#8d9189') : '#86562a';
  /* 直角、不加圓角：材料的外緣就是它真正的邊，靠牆、靠別的材料時才看得出對到哪裡。
     框線和選取的藍框都畫在邊界「裡面」，不會壓到牆或旁邊的材料，看起來不會像互相干涉。 */
  let o = w > 4 && h > 4 ? `<rect x="${x + 2.5}" y="${y + 3.5}" width="${w}" height="${h}" fill="#3c280a" opacity=".1"/><rect x="${x +
    1}" y="${y + 1.5}" width="${w}" height="${h}" fill="#3c280a" opacity=".14"/>` : '';
  o += matArt(m.cls, x, y, w, h, Math.min(it.w, it.h), it.id);
  const sw = on ? Math.min(3, w / 3, h / 3) : Math.min(1.1, w / 4, h / 4);
  o += `<rect x="${x + sw / 2}" y="${y + sw / 2}" width="${w - sw}" height="${h - sw}" fill="none" stroke="${on ? '#1f5fe0' :
    st}" stroke-width="${sw}"/>`;
  return o;
}
/* 手指在動的時候（每根手指各來一次 pointermove）只記下狀態，一格畫面最多畫一次 */
let srq = 0, sN = 0;
const sask = () => { if (!srq) srq = requestAnimationFrame(() => { srq = 0; render(); }); };
/* 剖面四個尺寸共用排位：先長寬厚度，再定位距離。量到的文字框與外擴觸控框一起避讓，
   候選位置來自邊界與障礙物邊緣；移動標籤不會更動尺寸線、材料或相機。 */
function secLabelLayout(labels, bounds, obstacles = []) {
  const gap = 4, hit = (a, b) => a.x0 < b.x1 + gap && a.x1 + gap > b.x0 && a.y0 < b.y1 + gap && a.y1 + gap > b.y0;
  const area = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const frame = (q, x, y, vertical) => { const hw = (vertical ? q.h : q.w) / 2, hh = (vertical ? q.w : q.h) / 2, ex = vertical ? 11 : 8,
    ey = vertical ? 8 : 11;
    return { box: { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh }, hit: { x0: x - hw - ex, y0: y - hh - ey, x1: x + hw + ex, y1: y +
      hh + ey } }; };
  const soft = obstacles.filter(q => q.soft), fixed = obstacles.filter(q => !q.soft);
  const arrange = flat => { let tries = 0;
    const next = (i, placed, used) => { if (i === labels.length) return placed; if (++tries > 256) return null;
      const q = labels[i], vertical = !flat && !!q.vertical, f = frame(q, 0, 0, vertical), hx = f.hit.x1, hy = f.hit.y1;
      const x0 = bounds.x0 + hx, x1 = bounds.x1 - hx, y0 = bounds.y0 + hy, y1 = bounds.y1 - hy; if (x0 > x1 || y0 > y1) return null;
      const cx = x => Math.max(x0, Math.min(x1, x)), cy = y => Math.max(y0, Math.min(y1, y));
      const xs = [cx(q.x), x0, x1], ys = [cy(q.y), y0, y1];
      for (const b of used.concat(soft)) { xs.push(cx(b.x0 - hx - gap), cx(b.x1 + hx + gap)); ys.push(cy(b.y0 - hy - gap), cy(b.y1 + hy + gap)); }
      const choices = [];
      for (const x of new Set(xs)) for (const y of new Set(ys)) { const r = frame(q, x, y, vertical); if (used.some(b => hit(r.hit, b))) continue;
        const damage = soft.reduce((n, b) => n + area(r.hit, b), 0), dx = x - cx(q.x), dy = y - cy(q.y);
        choices.push({ ...q, x, y, vertical, ...r, damage, cost: dx * dx * (q.axis === 'y' ? 3 : 1) + dy * dy * (q.axis === 'x' ? 3 : 1) }); }
      choices.sort((a, b) => a.damage - b.damage || a.cost - b.cost || a.y - b.y || a.x - b.x);
      for (const c of choices.slice(0, 16)) { const out = next(i + 1, placed.concat(c), used.concat(c.hit)); if (out) return out; }
      return null;
    }; return next(0, [], fixed);
  };
  return arrange(false) || arrange(true) || [];
}
/* 先一次讀完未旋轉尺寸，再寫回位置。offset 尺寸不受整個 app 橫放旋轉影響。 */
function secPlaceLabels(labels, bounds, obstacles) { if (!labels.length) return;
  const measured = labels.map(q => { const el = ov.querySelector(`[data-f="${q.f}"]`); if (!el) return null;
    const w = el.offsetWidth, h = el.offsetHeight, span = Math.hypot(q.bx - q.ax, q.by - q.ay);
    return { ...q, el, w, h, vertical: q.axis === 'y' && span >= w + 18 }; }).filter(Boolean);
  const blocks = obstacles.slice();
  const tag = ov.querySelector('.tag');
  if (tag) { const w = tag.offsetWidth, h = tag.offsetHeight, x = Math.max(bounds.x0, Math.min(bounds.x1 - w, tag.offsetLeft)),
    y = Math.max(bounds.y0, Math.min(bounds.y1 - h, tag.offsetTop));
    blocks.push({ x0: x - 4, y0: y - 4, x1: x + w + 4, y1: y + h + 4, soft: true });
    Object.assign(tag.style, { left: x + 'px', right: 'auto', top: y + 'px' }); }
  const placed = secLabelLayout(measured, bounds, blocks), leaders = [];
  for (const q of placed) { q.el.style.left = q.x + 'px'; q.el.style.top = q.y + 'px'; q.el.classList.toggle('v', q.vertical);
    const ax = Math.max(Math.min(q.ax, q.bx), Math.min(Math.max(q.ax, q.bx), q.x)), ay = Math.max(Math.min(q.ay, q.by), Math.min(Math.max(
      q.ay, q.by), q.y));
    const bx = Math.max(q.box.x0, Math.min(q.box.x1, ax)), by = Math.max(q.box.y0, Math.min(q.box.y1, ay));
    if (Math.hypot(ax - bx, ay - by) > 3) leaders.push(`<path d="M${ax} ${ay}L${bx} ${by}"/>`);
  }
  const g = cvG.querySelector('[data-sec-leaders]'); if (g) g.innerHTML = leaders.join('');
}
/* 依按鈕的實際寬度搜尋留有間距的空位。編號和文字共用同一個熱區，
   不可只避開圓點，也不可改變 data-pin 的候選索引。 */
function secPinLayout(pins, bounds) {
  if (!pins.length) return [];
  const gap = 8, height = Math.max(...pins.map(p => p.h)), step = height + gap;
  const rows = Math.floor((bounds.y1 - bounds.y0 + gap) / step), used = [], slots = [];
  if (!rows) return null;
  const y0 = (bounds.y0 + bounds.y1 - (rows - 1) * step) / 2;
  for (const p of pins) {
    const x0 = bounds.x0, x1 = bounds.x1 - p.w;
    if (x1 < x0) return null;
    const tx = Math.max(x0, Math.min(x1, p.x - (p.left ? p.w : 0)));
    const ty = Math.max(bounds.y0, Math.min(bounds.y1, p.y));
    let best;
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * step, row = used[r] || [];
      for (const x of [tx, x0, x1, ...row.flatMap(q => [q.x - gap - p.w, q.x + q.w + gap])]) {
        if (x < x0 || x > x1 || row.some(q => x < q.x + q.w + gap && x + p.w + gap > q.x)) continue;
        const cost = (x - tx) ** 2 + (y - ty) ** 2;
        if (!best || cost < best.cost) best = { x, y, r, cost, w: p.w };
      }
    }
    if (!best) return null;
    if (!used[best.r]) used[best.r] = [];
    used[best.r].push(best);
    slots.push({ x: best.x + (p.left ? p.w : 0), y: best.y });
  }
  return slots;
}
function secPlacePins(pins, bounds) {
  const els = [...ov.querySelectorAll('[data-pin]')];
  const measure = () => pins.map((p, i) => ({ ...p, w: els[i].offsetWidth, h: els[i].offsetHeight }));
  let slots = secPinLayout(measure(), bounds);
  if (!slots) {
    /* 小螢幕橫放或短視窗：先縮短相對位置說明，再以等寬格確保最密集時也各自可按。 */
    const cols = Math.ceil(pins.length / Math.max(1, Math.floor((bounds.y1 - bounds.y0 + 8) / 52)));
    const step = (bounds.x1 - bounds.x0 + 8) / cols;
    els.forEach(el => {
      el.classList.add('compact');
      el.style.maxWidth = Math.floor(step - 8) + 'px';
      const span = el.querySelector('span');
      span.textContent = span.textContent.replace(/(?:貼在|放在)(?:選的那支|剛才那支)/, '').replace('上一支往上 ', '往上 ');
    });
    const measured = measure();
    slots = secPinLayout(measured, bounds);
    if (!slots) {
      slots = [];
      measured.map((p, i) => ({ ...p, i })).sort((a, b) => a.y - b.y || a.x - b.x).forEach((p, n) => {
        const x = bounds.x0 + (n % cols) * step + (step - 8 - p.w) / 2;
        slots[p.i] = { x: x + (p.left ? p.w : 0), y: bounds.y0 + 22 + Math.floor(n / cols) * 52 };
      });
    }
  }
  slots.forEach((q, i) => Object.assign(els[i].style, { left: q.x + 'px', top: q.y + 'px' }));
}
function render() { if (srq) { cancelAnimationFrame(srq); srq = 0; } sN++; ssave();
  syncViews();  /* 有沒有材料、工具盒在不在：決定兩顆看畫面的鍵 */
  const w = W(), vh = VH(), L = sx(0), R = sx(env.RW), T = sy(H), B = sy(0), secDims = [], secBlocks = [];
  let s = `<rect width="${w}" height="${vh}" fill="#e3dfd7"/>`;
  /* 房間裡面：比外面亮的紙面，加淡格線（細格 100 或 500，粗格 500 或 1000） */
  const ix0 = Math.max(L, 0), ix1 = Math.min(R, w), iy0 = Math.max(T, 0), iy1 = Math.min(B, vh);
  if (ix1 > ix0 && iy1 > iy0) { s += `<rect x="${ix0}" y="${iy0}" width="${ix1 - ix0}" height="${iy1 - iy0}" fill="#fbfaf6"/>`;
    const minor = 100 * view.s >= 14 ? 100 : 500 * view.s >= 14 ? 500 : 1000, major = minor === 100 ? 500 : minor === 500 ? 1000 : 5000;
      let d1 = '', d2 = '';
    for (let x = Math.max(minor, Math.ceil((ix0 - view.ox) / view.s / minor) * minor); x < env.RW && sx(x) < ix1; x += minor) {
      const X = Math.round(sx(x)) + 0.5, q = `M${X} ${iy0}V${iy1}`; x % major ? d1 += q : d2 += q; }
    for (let y = Math.max(minor, Math.ceil((view.oy - iy1) / view.s / minor) * minor); y < H && sy(y) > iy0; y += minor) {
      const Y = Math.round(sy(y)) + 0.5, q = `M${ix0} ${Y}H${ix1}`; y % major ? d1 += q : d2 += q; }
    s += `<path d="${d1}" fill="none" stroke="#2a2622" stroke-opacity=".05"/><path d="${d2}" fill="none" stroke="#2a2622" stroke-opacity=".11"/>`; }
  /* 環境邊界：每一個都畫成固定寬度的混凝土邊加名稱，往外淡出，不畫厚度。
     畫面上至少要有一個 RC 邊界；都不在畫面裡時，只把最近的那一個釘在畫面邊緣（鋸齒線＝真正的位置還在更外面）。 */
  const yIn = Math.min(B, vh) - Math.max(T, 0) > 60, xIn = Math.min(R, w) - Math.max(L, 0) > 60;
  const NEAR = 5, rc = [{ id: 'L', vis: L >= NEAR && L <= w - 20 && yIn, d: NEAR - L }, { id: 'R', vis: R <= w - NEAR && R >= 20 && yIn,
    d: R - (w - NEAR) }, { id: 'T', vis: T >= NEAR && T <= vh - 20 && xIn, d: NEAR - T }];
  let sTop = '';  /* 鋸齒邊（真正的邊界在畫面外）最後才畫、蓋在材料上面：它只是畫面邊緣的提示，材料不會看起來像插進牆裡 */
  const pin = rc.some(q => q.vis) ? null : rc.filter(q => q.d > 0).sort((p, q) => p.d - q.d)[0];
  const pid = pin ? pin.id : '';
  const pill = (cx, cy, t, rot) => { const tw = [...t].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 12.6 : 7), 0) + 16;
    secBlocks.push(rot ? { x0: cx - 12, y0: cy - tw / 2 - 2, x1: cx + 12, y1: cy + tw / 2 + 2, soft: true } : {
      x0: cx - tw / 2 - 2, y0: cy - 12, x1: cx + tw / 2 + 2, y1: cy + 12, soft: true });
    return `<g${rot ? ` transform="rotate(-90 ${cx} ${cy})"` : ''}><rect x="${cx - tw / 2}" y="${cy - 10}" width="${
      tw}" height="20" rx="5" fill="#fbfaf6" fill-opacity=".94" stroke="#2a2622" stroke-opacity=".16"/><text x="${cx}" y="${cy +
      4.5}" text-anchor="middle" font-size="12" font-weight="700" letter-spacing=".6" fill="#2a2622">${t}</text></g>`; };
  const zig = (x0, y0, x1, y1) => { let d = `M${x0} ${y0}`; const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 14)), vx = (
    x1 - x0) / n, vy = (y1 - y0) / n, k = 3 / Math.hypot(vx, vy);
    for (let j = 1; j <= n; j++) { const o = j === n ? 0 : (j % 2 ? 1 : -1); d += `L${x0 + vx * j - vy * k * o} ${y0 + vy * j + vx * k *
      o}`; } return `<path d="${d}" fill="none" stroke="${CUT}" stroke-width="2"/>`; };
  const topY = T - EDGE, a = Math.max(topY, 0), bb = Math.min(B + FLOOR, vh);
  /* 邊界真的在畫面外：不畫任何混凝土或鋸齒線（那會像是牆就在這裡、材料插在牆裡），
     只在畫面邊緣放一張小名牌加箭頭，說明牆在哪個方向；名牌會避開材料。 */
  const clear = (x0, y0, x1, y1) => !items.some(i => sx(i.x) < x1 && sx(i.x + i.w) > x0 && sy(i.y + i.h) < y1 && sy(i.y) > y0);
  const tw0 = t => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 12.6 : 7), 0) + 16;
  const pinV = (dir, name) => { const y0 = Math.max(T, 0) + 50, y1 = Math.min(B, vh) - 50, hl = tw0(name) / 2 + 6, cx = dir < 0 ? 20 : w -
    20; if (y1 < y0) return ''; let cy = (y0 + y1) / 2;
    for (let k = 0; k < 16; k++) { const c = (y0 + y1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 56; if (c >= y0 && c <= y1 && clear(
      cx - 20, c - hl, cx + 20, c + hl)) { cy = c; break; } }
    return `<path d="M${dir < 0 ? 2 : w - 2} ${cy}l${-dir * 7} -6v12z" fill="${CUT}"/>` + pill(cx, cy, name, true); };
  const pinT = (x0, x1, name) => { const hl = tw0(name) / 2 + 6, a0 = x0 + 50, a1 = x1 - 50; if (a1 < a0) return ''; let cx = (a0 + a1) / 2;
    for (let k = 0; k < 12; k++) { const c = (a0 + a1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 64; if (c >= a0 && c <= a1 && clear(c -
      hl, 0, c + hl, 36)) { cx = c; break; } }
    return `<path d="M${cx} 2l-6 7h12z" fill="${CUT}"/>` + pill(cx, 20, name); };
  const vwall = (xf, dir, pinned, name) => { const x0 = dir < 0 ? xf - EDGE : xf, cy = Math.max(a + 48, Math.min(bb - 48, (a + bb) / 2));
    let o = rcFill(x0, topY, EDGE, B + FLOOR - topY) + `<rect x="${x0}" y="${topY}" width="${EDGE}" height="${B + FLOOR -
      topY}" fill="url(#fade${dir < 0 ? 'L' : 'R'})"/>`;
    if (!pinned) o += `<rect x="${dir < 0 ? xf : xf - 9}" y="${T}" width="9" height="${B - T}" fill="url(#sh${dir < 0 ? 'L' : 'R'})"/>`;
    o += pinned ? zig(xf, Math.max(T, 0), xf, Math.min(B, vh)) : `<line x1="${xf}" y1="${T}" x2="${xf}" y2="${B}" stroke="${
      CUT}" stroke-width="2.5"/>`;
    /* 牆上有磁磚：磁磚那一段掛「磁磚」名牌，「RC 牆」名牌移到沒貼磁磚、最長的那一段 */
    const ts = items.filter(i => i.tile && (i.x > 0) === (dir > 0)).map(i => [Math.max(sy(i.y + i.h), a), Math.min(sy(i.y), bb)]).filter(
      q => q[1] > q[0]).sort((p, q) => p[0] - q[0]);
    if (!ts.length) { if (bb - a > 90) o += pill(x0 + EDGE / 2, cy, name, true); return o; }
    let free = [a, a], at = a; for (const q of ts.concat([[bb, bb]])) { if (q[0] - at > free[1] - free[0]) free = [at, q[0]]; at = Math.max(at, q[1]); }
    if (free[1] - free[0] > 90) o += pill(x0 + EDGE / 2, Math.max(free[0] + 48, Math.min(free[1] - 48, (free[0] + free[1]) / 2)), name, true);
    for (const q of ts) if (q[1] - q[0] > 60) o += pill(x0 + EDGE / 2, (q[0] + q[1]) / 2, '磁磚', true);
    return o; };
  /* 地板 */
  const fx0 = Math.max(L, 0), fx1 = Math.min(R, w);
  if (fx1 > fx0) { s += rcFill(fx0, B, fx1 - fx0, FLOOR) + `<rect x="${fx0}" y="${B}" width="${fx1 - fx0}" height="${
    FLOOR}" fill="url(#fadeB)"/><line x1="${fx0}" y1="${B}" x2="${fx1}" y2="${B}" stroke="${CUT}" stroke-width="2.5"/>`;
    if (fx1 - fx0 > 90) { let px = Math.max(fx0 + 34, Math.min(fx1 - 34, (fx0 + fx1) / 2)); const py = B + FLOOR / 2 + 1;
      s += pill(px, py, '地板'); } }
  /* 天花 */
  { const ty = T, cx0 = Math.max(L, 0), cx1 = Math.min(R, w);
    if (pid === 'T') sTop += pinT(cx0, cx1, 'RC 天花');
    else if (cx1 > cx0) { let c = rcFill(cx0, ty - EDGE, cx1 - cx0, EDGE) + `<rect x="${cx0}" y="${ty - EDGE}" width="${cx1 -
      cx0}" height="${EDGE}" fill="url(#fadeT)"/>`;
      if (pid !== 'T') c += `<rect x="${cx0}" y="${ty}" width="${cx1 - cx0}" height="9" fill="url(#shT)"/>`;
      c += pid === 'T' ? zig(cx0, ty, cx1, ty) : `<line x1="${cx0}" y1="${ty}" x2="${cx1}" y2="${ty}" stroke="${CUT}" stroke-width="2.5"/>`;
      if (cx1 - cx0 > 120) c += pill(Math.max(cx0 + 60, Math.min(cx1 - 60, (cx0 + cx1) / 2)), ty - EDGE / 2, pid === 'T' ? 'RC 天花在上面' :
        'RC 天花'); if (pid === 'T') sTop += c; else s += c; } }
  /* 牆 */
  if (pid === 'L') sTop += pinV(-1, 'RC 牆'); else if (L > -2 && L < w + EDGE) s += vwall(L, -1, false, 'RC 牆');
  if (pid === 'R') sTop += pinV(1, 'RC 牆'); else if (R < w + 2 && R > -EDGE) s += vwall(R, 1, false, 'RC 牆');
  for (const it of items) if (it.id !== sel && it.rc) s += itemSvg(it);
  for (const it of items) if (it.id !== sel && !it.rc) s += itemSvg(it);
  const eq = items.some(i => i.ac || i.pipe);  /* 冷氣的留空範圍、管線遠端和提醒：畫在材料上面 */
  if (eq) s += acMarks();
  if (mode && mode.t === 'pins') for (const c of mode.cands) if (c.box) s += itemSvg(c.box, true);
  if (mode && mode.t === 'repeat') for (const g of repeatGhosts()) s += itemSvg(g, true);
  const it = items.find(i => i.id === sel);
  const bounds = { x0: 8 + gutL(), y0: slActiveId != null || (plan.sections || []).length ? 72 : LS() ? 40 : 64,
    x1: w - 8 - gutR(), y1: vh - 12 };
  const resizing = g && g.t === 'len' && g.p;
  /* 拖角材時中心對到板縫：藍色虛線穿過縫，手指蓋住也看得到兩頭 */
  const seam = g && g.t === 'drag' && seamOf(it);
  if (seam) { const c = seam.hz ? sx(seam.at) : sy(seam.at), m = seam.hz ? sy(it.y + it.h / 2) : sx(it.x + it.w / 2);
    s += `<path data-seam d="${seam.hz ? `M${c} ${m - 90}V${m + 90}` : `M${m - 90} ${c}H${m + 90}`}" fill="none" stroke="#1f5fe0" stroke-width="2" stroke-dasharray="7 5"/>`; }
  let o = '';
  /* 完成面線：紫色虛線。選到或正在畫的時候才出現圓點和每一段的長度 */
  const drawLine = (pw, on, live) => { if (!pw.length) return; const P = pw.map(q => [sx(q[0]), sy(q[1])]), str = P.map(q => q.join(',')).join(' ');
    if (P.length > 1) s += `<polyline points="${str}" fill="none" stroke="#fff" stroke-width="${on ? 9 :
      7}" opacity=".8"/><polyline points="${str}" fill="none" stroke="${LC}" stroke-width="${on ? 4 : 3}" stroke-dasharray="10 6"/>`;
    if (!on) { if (P.length > 1) s += `<text x="${P[0][0] + 8}" y="${P[0][1] - 8}" font-size="13" font-weight="700" fill="${
      LC}" stroke="#fff" stroke-width="4" paint-order="stroke">完成面</text>`; return; }
    P.forEach((q, i) => { const last = live && i === P.length - 1; s += `<circle cx="${q[0]}" cy="${q[1]}" r="${last ? 9 : 7}" fill="${
      last ? LC : '#fff'}" stroke="${last ? '#fff' : LC}" stroke-width="3"/>`; });
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 46) continue;
      let nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; if (ny > 0.01 || Math.abs(ny) <= 0.01 && nx < 0) { nx = -nx; ny = -ny; }
      const len = Math.hypot(pw[i + 1][0] - pw[i][0], pw[i + 1][1] - pw[i][1]);
      o += `<button class="chip${Math.abs(nx) > 0.7 ? ' v' : ''}" data-seg="${i}" aria-label="長 ${fmt(len)}，點一下改" style="left:${(a[0] +
        b[0]) / 2}px;top:${(a[1] + b[1]) / 2}px${live ? ';pointer-events:none' : ''}">${fmt(len)}</button>`; } };
  /* 尺寸片念出來的名字：「寬 27，點一下改」「離地 900，點一下改」 */
  const chipLab = (f, small, t) => `${small || (f === 'w' ? '寬' : f === 'h' ? '高' : '')} ${t}，點一下改`;
  for (const l of lines) drawLine(l.pts, l.id === selL && !mode, false);
  if (mode && mode.t === 'line') drawLine(mode.pts, true, true);
  if (it && !mode) {
    const x0 = sx(it.x), x1 = sx(it.x + it.w), yT = sy(it.y + it.h), yB = sy(it.y), cx = (x0 + x1) / 2;
    const dr = env.RW - it.x - it.w, dt = H - it.y - it.h, right = env.room && dr < it.x, top = env.room && dt < it.y;
    const ly = (yT + yB) / 2, hs = lenHandles(it), lx = Math.max(58, Math.min(cx, w - 60));
    secBlocks.push({ x0: x0 - 6, y0: Math.min(yT, yB - 3) - 6, x1: Math.max(x1, x0 + 3) + 6, y1: yB + 6, soft: true });
    for (const h of hs) secBlocks.push({ x0: h.x - 28, y0: h.y - 28, x1: h.x + 28, y1: h.y + 28 });
    /* 先保留尺寸線和偏好位置，四個標籤都產生後才以實際字寬一起排位。0 距離也有欄位；方向由語義決定。 */
    const dimLab = (f, small, val, ax, ay, bx, by, px, py) => { const axis = ['w', 'x', 'xr', 'cf'].includes(f) ? 'x' : 'y', t = fmt(val);
      if (val > 0) s += dim(ax, ay, bx, by);
      const mid = (a, b, lo, hi) => (Math.max(Math.min(a, b), lo) + Math.min(Math.max(a, b), hi)) / 2;
      const x = px == null ? axis === 'x' ? mid(ax, bx, 8, w - 8) : ax : px, y = py == null ? axis === 'y' ? mid(ay, by, 64, vh - 12) : ay : py;
      secDims.push({ f, axis, ax, ay, bx, by, x, y });
      o += `<button class="chip" data-f="${f}" aria-label="${chipLab(f, small, t)}" style="left:${x}px;top:${y}px"><small>${
        small}</small>${t}</button>`; };
    /* 拉遠時保留位置欄位與可拉近的名牌，寬高等拉近再顯示。 */
    const tiny = Math.max(x1 - x0, yB - yT) < 26;
    const flip = env.room && T > 0 && yT - T < 70;  /* 緊靠天花：標示改放在材料下面，不蓋住天花 */
    if (tiny) {
      const cy = (yT + yB) / 2, ty = cy - T > 150 || !top ? cy - 62 : cy + 34, toR = cx < w - 190;
      s += itemSvg(it) + `<circle cx="${cx}" cy="${
        cy}" r="19" fill="#1f5fe0" fill-opacity=".12" stroke="#fff" stroke-width="5"/><circle cx="${cx}" cy="${
        cy}" r="19" fill="none" stroke="#1f5fe0" stroke-width="2.5"/><path d="M${cx + (toR ? 13 : -13)} ${cy + (ty < cy ? -14 : 14)}L${
        cx + (toR ? 30 : -30)} ${ty + (ty < cy ? 26 : 2)}" stroke="#1f5fe0" stroke-width="2.5" stroke-linecap="round"/>`;
      o += `<button class="tag big" data-zoom style="max-width:${bounds.x1 - bounds.x0}px;${toR ? `left:${cx + 22}px` : `right:${w - cx + 22}px`};top:${ty}px">${esc(label(
        it))}<small>${esc(where(it))}・點這裡拉近</small></button>`;
    } else {
    const dn = ly < (Math.max(T, 0) + Math.min(B, vh)) / 2, flat = it.w * view.s > 150, below = flip || flat && dn || !!it.ac;
    const hA = hs.some(h => h.end === 'a'), hB = hs.some(h => h.end === 'b'), vb = isBoard(it) && it.h > it.w;
    /* 直放的板子：上下端有拖拉把手，厚度的數字要讓開把手（太近手指會點到數字） */
    const wy = below ? yB + (flat ? 36 : vb && hA ? 62 : 18) : Math.max(64, yT - (flat ? 36 : vb && hB ? 62 : 18)), wd = below ? 1 : -1;
    s += itemSvg(it); sTop += hs.map(handleSvg).join('');
    /* 寬：水平的尺寸線；高：垂直的尺寸線、數字直寫。兩條都從材料的邊拉界線出來 */
    if (below || wy < yT - 8) s += `<path d="M${x0} ${below ? yB + 7 : yT - 7}V${wy + wd * 4}M${x1} ${below ? yB + 7 : yT - 7}V${wy + wd *
      4}" stroke="#2a2622" stroke-width="1" opacity=".7"/>`;
    dimLab('w', it.ac ? '深' : it.pipe ? '管徑' : it.tile ? '凸出' : isBoard(it) ? vb ? '厚' : '長' : '寬', it.w, x0, wy, x1, wy);
    let hxl = right ? x0 - 18 : x1 + 18; if (hxl > w - 24) hxl = x0 - 18; if (hxl < 24) hxl = w - 40;
    /* 橫放的板子：左右端有拖拉把手，厚度的數字放到把手外面 */
    if (isBoard(it) && it.w > it.h) { if (hxl >= x1 && hB) hxl = x1 + 62 <= w - 24 ? x1 + 62 : !hA ? x0 - 18 : x1 + 62;
      else if (hxl <= x0 && hA) hxl = x0 - 62 >= 24 ? x0 - 62 : !hB ? x1 + 18 : x0 - 62; }
    if (it.ac) hxl = it.ac === 'r' ? x0 - 18 : x1 + 18;  /* 冷氣的「高」放在正面那一側（背面是板子和角材） */
    const hd = hxl >= x1 ? 1 : hxl <= x0 ? -1 : 0;
    if (hd && !it.pipe) s += `<path d="M${hd > 0 ? x1 + 7 : x0 - 7} ${yT}H${hxl + hd * 4}M${hd > 0 ? x1 + 7 : x0 - 7} ${yB}H${hxl + hd *
      4}" stroke="#2a2622" stroke-width="1" opacity=".7"/>`;
    const thin = yB - yT < 50;
    if (!it.pipe) dimLab('h', it.tile ? '最高' : isBoard(it) ? vb ? '長' : '厚' : '高', it.h, hxl, yT, hxl, yB, hxl, thin ? dn ? yB + 32 : yT - 32 : null);
    /* 磁磚上緣最低的地方：另一條尺寸線，排在「最高」外側 */
    if (it.tile) { const lv = it.lo > 0 && it.lo < it.h ? it.lo : it.h, lx2 = hxl + (hxl >= x1 ? 50 : -50), yl = sy(it.y + lv); dimLab('lo', '最低', lv, lx2, yl, lx2, yB, lx2, null); }
    /* 冷氣：上方留、前方留各一條尺寸線；管線：走管長度（遠端降多少由它算） */
    if (it.ac) { const d = it.ac === 'r' ? -1 : 1, fx = d > 0 ? x1 : x0, kx = fx - d * Math.min(20, (x1 - x0) / 4); dimLab('ct', '上方留', acCT(it), kx, yT - acCT(it) * view.s, kx, yT);
      dimLab('cf', '前方留', acCF(it), d > 0 ? fx : fx - acCF(it) * view.s, wy, d > 0 ? fx + acCF(it) * view.s : fx, wy); }
    if (it.pipe) { const px = Math.min(w - 40, x1 + 44), rv = fmt(it.run > 0 ? it.run : 0); secDims.push({ f: 'run', axis: 'y', ax: px, ay: ly, bx: px, by: ly, x: px, y: ly });
      o += `<button class="chip" data-f="run" aria-label="${chipLab('run', '走管', rv)}" style="left:${px}px;top:${ly}px"><small>走管</small>${rv}</button>`; }
    const tl = items.some(t => t.tile && it.y < t.y + t.h && it.y + it.h > t.y && (it.x === t.x + t.w || it.x + it.w === t.x));
    const att = (it.ac ? acCheck(it).filter(c => c.k === 'back' || c.k === 'stud').map(c => '・' + c.short).join('') : '') + (it.fixed ? '・已鎖住' : it.rc ? '' : rcTouch(it) ? tl ? '・貼磁磚' : '・貼 RC' : onT(it) ? '・貼天花' : onL(it) || onR(it) ? '・貼牆' : '');
    if (!resizing) o += `<div class="tag" style="max-width:${bounds.x1 - bounds.x0}px;${below ? `left:${Math.max(8, Math.min(w - 210, cx - 60))}px` : right ? `right:${Math.max(8, w - cx +
      30)}px` : `left:${Math.min(w - 200, Math.max(34, cx) + 34)}px`};top:${below ? yB + (flat ? 78 : 60) : Math.max(44, yT - (flat ? 96 :
      78))}px">${esc(label(it))}${att}</div>`;
    }
    /* 真正離 RC 的距離：貼在角材外側也要顯示 33，不能用 onT/onL 的接觸判定略掉。 */
    if (right) dimLab('xr', dr === 0 ? '貼右牆' : '離右牆', dr, x1, ly, R, ly);
    else dimLab('x', it.x === 0 ? env.room ? '貼左牆' : '貼牆' : env.room ? '離左牆' : '離牆', it.x, L, ly, x0, ly);
    if (top) dimLab('yt', dt === 0 ? '貼天花' : '離天花', dt, lx, yT, lx, T);
    else dimLab('y', it.y === 0 ? '貼地' : '離地', it.y, lx, yB, lx, B);
  }
  const pins = [];
  if (mode && mode.t === 'pins') {
    if (bar.offsetHeight) bounds.y1 = Math.min(bounds.y1, bar.offsetTop - 8);
    mode.cands.forEach((c, i) => {
      const x0 = sx(c.x), x1 = sx(c.px), y = sy(c.py);
      const x = c.left ? x0 - 14 : x1 > bounds.x1 && x0 < bounds.x1 ? x0 + 40 : x1 + 14;
      const off = y < 0 ? '↑ ' : y > bounds.y1 ? '↓ ' : x0 > w ? '→ ' : x1 < 0 ? '← ' : '';
      /* 直放時，四個相對位置以方位命名，讓中間的材料和虛線仍看得見。 */
      const compact = c.near && bounds.x1 - bounds.x0 < 540;
      const label = compact ? c.label.replace(/^(?:貼在|放在)選的那支/, '') : c.label;
      pins.push({ x, y, left: c.left });
      o += `<button class="pin${c.left ? ' lft' : ''}${compact ? ' compact' : ''}" data-pin="${i}" aria-label="${i + 1} ${off}${esc(
        c.label)}"><b>${i + 1}</b><span>${off}${esc(label)}</span></button>`; }); }
  if (resizing) { const n = cutNote(specOf(g.hd.it), g.len, ' ・ ', g.stockEdge || edgeOf(g.hd.it));
    o += `<div class="lentip" style="max-width:${bounds.x1 - bounds.x0}px"><b>${fmt(
      g.len)}</b><span>${n[0]}</span></div>`; }
  /* 剖面空白：一張卡告訴他從哪裡開始（跟平面那張一樣） */
  const fa = ov.contains(document.activeElement) && document.activeElement;
  for (const it of items) sTop += sdMarker(it);
  if (slActiveId != null) for (const it of items.filter(it => scOverflow(it))) sTop += `<rect x="${sx(it.x) - 3}" y="${sy(it.y + it.h) -
    3}" width="${it.w * view.s + 6}" height="${it.h * view.s +
    6}" fill="none" stroke="#b1251b" stroke-width="2" stroke-dasharray="5 3"/><text class="sc-over" x="${clampN(sx(it.x), 8, W() -
    75)}" y="${clampN(sy(it.y + it.h) - 9, 68, VH() - 18)}">超出房間</text>`;
  cvG.innerHTML = s + '<g data-sec-leaders fill="none" stroke="#2a2622" stroke-width="1" opacity=".65" pointer-events="none"></g>' + sTop;
  ov.innerHTML = o;
  if (pins.length) secPlacePins(pins, bounds);
  if (resizing) {
    const tip = ov.querySelector('.lentip');
    const half = tip.offsetWidth / 2, height = tip.offsetHeight;
    const top = Math.max(bounds.y0, toastEl.offsetTop + toastEl.offsetHeight + 8);
    const x = Math.max(bounds.x0 + half, Math.min(bounds.x1 - half, g.p.x));
    const y = Math.min(bounds.y1, Math.max(top + height, g.p.y - 44));
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    secBlocks.push({ x0: x - half, y0: y - height, x1: x + half, y1: y, soft: true });
  }
  secPlaceLabels(secDims, bounds, secBlocks);
  if (fa) refocus(fa, ov);  /* 每一格都重畫：鍵盤的焦點留在同一個數字上 */
  if (page === 'sec') klistSync(items.map(i => [i.id, `${i.ac ? '冷氣' : i.pipe ? '管線' : i.tile ? '磁磚' : i.rc ? 'RC' : i.stud ? '角材' : matOf(i.k).name} ${i.ac ? '深' : i.pipe ? '管徑' : i.tile ? '凸出' : '寬'} ${i.w}，${where(i)}`]), sel);
  scHeader(); autoMenu();
}

/* 重畫以後把焦點放回「同一個」鍵（同一個 data-f／data-qc／data-qa…） */
function refocus(el, root) { const a = ['data-f', 'data-qc', 'data-qa', 'data-seg', 'data-ea', 'data-pin', 'data-zoom'].find(k =>
  el.hasAttribute(k)); if (!a) return;
  const n = root.querySelector(`[${a}="${CSS.escape(el.getAttribute(a))}"]`); if (n) n.focus({ preventScroll: true }); }
/* GZ-MOBILE:END section-drawing */
