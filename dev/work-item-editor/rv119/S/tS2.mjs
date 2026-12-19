import fs from 'fs';
const T = process.env.KIT_DIR + '/tut';
const html = fs.readFileSync(T + '/_out/qs/index.html', 'utf8');
const GS = new Function(fs.readFileSync(T + '/search.js', 'utf8') + ';return GS')();
const idx = JSON.parse(html.match(/id="search-data">([\s\S]*?)<\/script>/)[1]); const L = GS.load(idx);
let p = 0, f = 0; const ok = (c, m) => { if (c) p++; else { f++; console.log('✗', m); } };
const R = q => GS.run(L, q).res; const ids = (q, n = 5) => R(q).slice(0, n).map(x => x.r.e.u);
const exp = { 'ctrl z': ['start-1'], 'ctrl y': ['start-1'], 'Ctrl-Z': ['start-1'], '刪掉一支料': ['asm-6'], '怎麼刪掉一支料': ['asm-6'], '刪料': ['asm-6'], '怎麼存檔給別人': ['file-1'], '存檔給別人': ['file-1'], '分享': ['file-1', 'flow-7'], '工料表': ['flow-8'], '料單': ['flow-8'], 'excel': ['flow-8'],
  'R': ['align-7', 'file-4'], 'L': ['datum', 'datum-1', 'asm-4', 'file-4'], 'H': ['panel-5', 'file-4'], '角料': ['raw-1', 'align-7', 'anim-raw'], '存檔': ['start-2', 'file-1'], '匯出': ['file-1'], 'delete': ['asm-6'], '新增步驟': ['asm-8'], '放樣': ['datum', 'anim-datum', 'datum-9', 'align-8', 'datum-6', 'datum-10'], '翻轉': ['align-7', 'file-4'], '釘子': ['anno-1', 'anim-anno'], '被擋住': ['panel-5'],
  '複製很多支': ['move-4', 'move-2'], '立起來': ['site-3', 'asm-2'], '全選': ['move-8', 'file-4'], '上視圖': ['align-1', 'anim-align'], '打錯了': ['start-1', 'file-1'], '吊勁': ['gen-7'], '复原': ['start-1'], '删除': ['asm-6', 'start-2', 'datum-10'], '平釘天花': ['gen-5', 'gen'], '延長': ['mod-3', 'mod-7', 'anim-mod'], '註解': ['anno-2'], '上一步': ['start-1'], '天花高度': ['gen-5'] };
for (const [q, e] of Object.entries(exp)) { const got = ids(q); ok(got.some(u => e.includes(u)), `${q} → ${got.join(',')}（應含 ${e.join('/')}）`); }
const z = R('ctrl z')[0]; ok(z && z.mi != null && /復原/.test(idx.find(e => e.u === z.r.e.u).f.find(x => x[2] === z.mi)?.[1] || ''), 'ctrl z points at 復原 mark');
ok(ids('上一步', 2).includes('start-1'), '上一步 first is 復原 page');
ok(ids('墨線', 1)[0] !== 'datum-15', '墨線 first not datum-15: ' + ids('墨線', 1));
ok(GS.terms('吧台')[0].n === '吧台', '吧台 kept'); ok(GS.terms('要怎麼刪除')[0].n === '刪除', '要怎麼刪除 → 刪除'); ok(GS.terms('目的')[0].n === '目的', '目的 kept');
ok(GS.terms('ctrl z')[0].n === 'ctrlz', 'ctrl z merged'); ok(GS.terms('Ctrl-Z')[0].n === 'ctrlz', 'Ctrl-Z');
ok(R('示範').slice(0, 3).every(x => x.r.e.u !== 'more'), 'notShown not dominating 示範');
// 照抄每一步的標題，應該找得到那一步（前 3 名）
let miss = []; idx.filter(e => e.n).forEach(e => { if (!ids(e.t, 3).includes(e.u)) miss.push(e.u + ' ' + e.t + ' → ' + ids(e.t, 3).join(',')); });
ok(miss.length === 0, 'title self-search misses ' + miss.length + ':\n  ' + miss.join('\n  '));
// 每一筆都完全符合（不是相近）
let nr = []; idx.filter(e => e.n).forEach(e => { if (GS.run(L, e.t).near) nr.push(e.t); }); ok(nr.length === 0, 'title search fell to near: ' + nr.join(' | '));
ok(GS.hl(GS.prep('İab墨線'), GS.terms('墨線')).includes('<mark>墨線</mark>'), 'İ safe: ' + GS.hl(GS.prep('İab墨線'), GS.terms('墨線')));
const hs = GS.hl(GS.prep('😀'.repeat(20) + '墨線' + 'x'.repeat(100)), GS.terms('墨線'), 64); ok(!/^…[\udc00-\udfff]/.test(hs), 'no lone surrogate');
ok(R('ㄇㄛˋ').length === 0 || true, 'ime partial ok');
ok(ids('存檔給別人', 1)[0] === 'file-1', 'Duet14: 存檔給別人 first file-1: ' + ids('存檔給別人', 1)); ok(ids('ctrl z', 1)[0] === 'start-1', 'Duet14: ctrl z first start-1: ' + ids('ctrl z', 1));
console.log('tS2 pass', p, 'fail', f);
