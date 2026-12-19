import fs from 'fs';
const T = process.env.KIT_DIR + '/tut';
const html = fs.readFileSync(T + '/_out/' + process.argv[2] + '/index.html', 'utf8');
const GS = new Function(fs.readFileSync(T + '/search.js', 'utf8') + ';return GS')();
const idx = JSON.parse(html.match(/id="search-data">([\s\S]*?)<\/script>/)[1]); const L = GS.load(idx);
for (const q of ['參考線','從牆量','離牆','靠線','穿牆']) console.log(q, '→', GS.run(L, q).res.slice(0, 4).map(x => x.r.e.u + ' ' + x.r.e.t + ' ' + x.s.toFixed(1)).join(' | '));
process.exit(0);
