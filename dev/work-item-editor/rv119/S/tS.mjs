import fs from 'fs';
const T = process.env.KIT_DIR + '/tut';
const html = fs.readFileSync(process.argv[2] || T + '/_out/qs/index.html', 'utf8');
const GS = new Function(fs.readFileSync(T + '/search.js', 'utf8') + ';return GS')();
const idx = JSON.parse(html.match(/<script type="application\/json" id="search-data">([\s\S]*?)<\/script>/)[1]);
const L = GS.load(idx); let p = 0, f = 0;
const ok = (c, m) => { if (c) p++; else { f++; console.log('✗', m); } };
const top = (q, n = 3) => GS.search(L, q).slice(0, n).map(x => (x.r.e.n || x.r.e.u) + ' ' + x.r.e.t + (x.mi != null ? ' [m' + x.mi + ']' : ''));
const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
ok(idx.length > 130, 'index size ' + idx.length);
ok(idx.every(e => ids.has(e.u)), 'every target id exists: ' + idx.filter(e => !ids.has(e.u)).map(e => e.u).join(','));
ok(idx.filter(e => e.n).length === 118, 'steps indexed');
for (const q of ['量高度', '墨線', '復原', 'ctrl z', 'Ｃｔｒｌ　Ｚ', '匯出', '尺寸 標註', '快捷鍵', '雷射', '貼牆', '工料總表', '樑底', '撤銷', 'undo', '手機', '參考線']) {
  const r = top(q); console.log(q.padEnd(8), '→', r.join(' | ')); ok(r.length > 0, 'no result for ' + q);
}
ok(GS.search(L, 'zzzqqq').length === 0, 'nonsense empty');
ok(GS.search(L, '   ').length === 0, 'blank empty');
ok(top('尺寸標註', 1)[0]?.includes('尺寸標註'), 'title match ranks first: ' + top('尺寸標註', 1));
ok(GS.search(L, '墨線 收起').every(x => { const all = (x.r.t.n + x.r.f.map(z => z.p.n).join('')); return all.includes('收起') && (all.includes('墨線') || all.includes('雷射') || all.includes('基準面')); }), 'AND semantics');
const h = GS.hl(GS.prep('按 Ctrl＋Z 可以復原'), GS.terms('ctrlz'));
console.log(h); ok(h.includes('<mark>Ctrl＋Z</mark>'), 'highlight spans skipped chars');
ok(GS.hl(GS.prep('<b>&x'), GS.terms('b')) === '&lt;<mark>b</mark>&gt;&amp;x', 'escape ' + GS.hl(GS.prep('<b>&x'), GS.terms('b')));
const long = 'a'.repeat(100) + '目標' + 'b'.repeat(100); const hs = GS.hl(GS.prep(long), GS.terms('目標'), 64);
ok(hs.startsWith('…') && hs.endsWith('…') && hs.includes('<mark>目標</mark>'), 'snippet window ' + hs.length);
const mk = GS.search(L, '收起').find(x => x.mi != null); ok(!!mk, 'some mark-level hit carries mark index');
console.log('tS pass', p, 'fail', f);
const lz = (q) => GS.loose(L, q).slice(0, 3).map(x => (x.r.e.n || x.r.e.u) + ' ' + x.r.e.t);
for (const q of ['量樑底高度', '怎麼彈墨線', '刪掉一支料', '換方向']) { const r = GS.search(L, q).length ? top(q) : lz(q); console.log(q, '→', r.join(' | ')); ok(r.length > 0, 'loose ' + q); }
ok(!top('復原', 1)[0].startsWith('more'), 'notShown not first for 復原');
ok(!top('手機', 1)[0].startsWith('more'), 'notShown not first for 手機');
ok(GS.loose(L, 'zzzqqq').length === 0, 'loose nonsense empty');
console.log('tS pass', p, 'fail', f);
