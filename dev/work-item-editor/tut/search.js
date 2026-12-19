// 教學頁搜尋：GS 是純函式（Node 測試可用），下面的 IIFE 才碰 DOM
var GS = (function(){
  var SKIP = /[\s+\-_]/;
  // 常見簡體字 → 教學用的繁體字（只收一對一、不會誤傷繁體的字）
  var SC = {};
  ('复復删刪线線层層钉釘档檔导導图圖视視转轉动動辑輯编編标標点點墙牆钙鈣设設单單数數长長宽寬间間选選隐隱显顯离離块塊轴軸侧側顶頂弹彈镭雷这這个個么麼样樣汇匯储儲载載开開关關键鍵盘盤缩縮为為与與对對齐齊贴貼组組装裝续續补補强強锯鋸头頭处處检檢结結构構骤驟页頁记記录錄画畫说說虚虛实實际際现現场場环環杆桿筑築迭疊叠疊')
    .replace(/(.)(.)/g, function(_, a, b){ SC[a] = b; return ''; });
  function lower(c){ var l = c.toLowerCase(); return l.length === c.length ? l : c; }
  // 全形英數轉半形、簡體轉繁體、轉小寫；略過空白、＋、-、_，同時記下每個字在原文的位置（代理對整組處理）
  function prep(s){
    s = String(s); var n = '', m = [];
    for (var i = 0; i < s.length; i++) {
      var k = s.charCodeAt(i), c = s.charAt(i);
      if (k >= 0xd800 && k <= 0xdbff && i + 1 < s.length) { n += s.substr(i, 2); m.push(i, i + 1); i++; continue; }
      if (k >= 0xff01 && k <= 0xff5e) c = String.fromCharCode(k - 0xfee0);
      else if (k === 0x3000) c = ' ';
      else if (SC[c]) c = SC[c];
      if (SKIP.test(c)) continue;
      n += lower(c); m.push(i);
    }
    return { s: s, n: n, m: m };
  }
  function key(s){ return prep(s).n; }
  var ALNUM = /[a-z0-9０-９Ａ-Ｚａ-ｚ]/i;
  // 單一個英數字（例如 R、L、F）要是獨立的字才算，不然 Ctrl、PDF 裡的字母都會命中
  function find(P, a, from){
    var i = P.n.indexOf(a, from || 0);
    if (a.length !== 1 || !/[a-z0-9]/.test(a)) return i;
    while (i >= 0) { var o = P.m[i], b = P.s.charAt(o - 1), f = P.s.charAt(o + 1); if (!(b && ALNUM.test(b)) && !(f && ALNUM.test(f))) return i; i = P.n.indexOf(a, i + 1); }
    return -1;
  }
  function has(P, a){ return find(P, a) >= 0; }
  // 同義詞：使用者常用的說法 → 教學裡的字（第一個是主要意思，排序加分給它）
  var SYN = {
    '量測': ['量', '尺寸'], '測量': ['量', '尺寸'], '量尺寸': ['尺寸', '量'], '距離': ['尺寸', '間距', '距離'], '間距': ['間距', '模數', '陣列'], '標尺寸': ['尺寸'], '丈量': ['尺寸', '量'],
    '高度': ['高度', '離地', '高'], '樑底': ['樑', '離地'], '梁': ['樑'], '梁底': ['樑', '離地'], '量高': ['量高度', '離地'], '離地高': ['離地', '量高度'],
    '墨線': ['墨線', '雷射', '基準面'], '雷射': ['雷射', '墨線', '基準面'], '彈線': ['墨線'], '放樣': ['墨線', '基準面', '參考線'], '水平線': ['一米線', '水平', '雷射', '參考線'], '水線': ['一米線', '墨線', '雷射'], '打線': ['雷射', '墨線'], '水平': ['水平', '一米線'], '鐳射': ['雷射'], '激光': ['雷射'],
    '撤銷': ['復原'], '還原': ['復原'], 'undo': ['復原', 'ctrlz'], 'redo': ['重做', 'ctrly'], '上一步': ['復原', '上一步'], '重做': ['重做', 'ctrly'], '打錯': ['復原', '做錯'], '弄錯': ['復原', '做錯'], '錯了': ['復原', '做錯'], '改回來': ['復原'], '回上一步': ['復原'], '退回': ['復原'],
    'ctrlz': ['ctrlz', '復原', '快捷鍵'], 'ctrly': ['ctrly', '重做', '快捷鍵'], 'ctrlk': ['ctrlk', '指令面板'], 'ctrld': ['ctrld', '複製'], 'ctrla': ['ctrla', '選取'], 'ctrlc': ['ctrlc', '複製'], 'ctrlv': ['ctrlv', '貼上'],
    '刪掉': ['刪掉', '刪除', '移除'], '移除': ['移除', '刪除'], '刪料': ['刪掉這支料', '移除', '刪除'], '刪一支': ['刪掉這支料', '移除', '刪除'], '移除料': ['從畫布移除', '刪除'], 'delete': ['del', '刪除', '移除'], 'del': ['del', '刪除', '移除'], 'backspace': ['backspace', '刪除'],
    '存檔': ['檔案', '存在這台', '匯出', '備份'], '保存': ['存在這台', '匯出', '儲存'], '儲存': ['儲存', '存在這台', '匯出'], '下載': ['匯出', '下載'], '備份': ['備份', '匯出'], '換電腦': ['換裝置', '匯出', '備份'], '換手機': ['換裝置', '匯出'], '換裝置': ['換裝置', '匯出'],
    '打開': ['開啟', '匯入', '打開'], '讀檔': ['匯入'], '開舊檔': ['匯入', '檔案'], '開檔': ['匯入', '檔案'], '舊檔': ['匯入'], '導出': ['匯出'], '導入': ['匯入'], '列印': ['列印', '印'], '輸出': ['輸出', '匯出', '列印'], '匯出': ['匯出', '檔案'],
    '分享': ['匯出', '給別人'], '給別人': ['匯出', '給別人'], '傳給': ['匯出'], '傳檔': ['匯出'], '給業主': ['匯出', '檢視模式'], '給師傅': ['匯出', '檢視模式'], '業主': ['檢視模式', '匯出'], '給客戶': ['匯出', '檢視模式'],
    '工料表': ['工料總表', '工料'], '料表': ['工料總表'], '料單': ['工料總表', '裁切清單'], '材料清單': ['工料總表', '原料清單'], '材料表': ['工料總表'], '買': ['工料總表', '備料'], '幾支': ['支數', '工料總表'], 'excel': ['csv', '試算表'], '試算表': ['csv', '試算表'], '報表': ['工料總表', '列印'],
    '快速鍵': ['快捷鍵'], '熱鍵': ['快捷鍵'], '按鍵': ['快捷鍵'], '手機': ['手機', '兩指'], '平板': ['平板', '手機', '兩指'], '觸控': ['兩指', '手機'],
    '木材': ['角材', '料'], '木頭': ['角材', '料'], '角料': ['角材'], '角才': ['角材'], '角木': ['角材'], '柳安': ['角材'], '板子': ['板材', '板'], '天花板': ['天花'], '天花': ['天花'],
    '石膏板': ['板材', '矽酸鈣板'], '夾版': ['夾板'], '矽酸鈣版': ['矽酸鈣板'], '矽酸鈣': ['矽酸鈣板'], '吊勁': ['吊筋'], '吊精': ['吊筋'],
    '平釘': ['天花', '平釘'], '平釘天花': ['天花'], '平頂': ['天花'], '釘天花': ['天花'], '天花高度': ['完成面', '天花'], '天花板高度': ['完成面'], '完成面高度': ['完成面'], '降板': ['降到樑下', '完成面'], '降天花': ['降到樑下', '完成面'],
    '轉向': ['旋轉', '方向'], '轉': ['旋轉'], '翻轉': ['翻面', '旋轉'], '翻過來': ['翻面'], '反過來': ['翻面', '旋轉'], '搬': ['移動'], '拷貝': ['複製'], '貼上': ['貼上', '複製'],
    '對齊': ['對齊', '貼齊', '參考線'], '貼齊': ['貼齊', '對齊'], '吸附': ['貼齊', '吸附'], '全選': ['ctrla', '全選', '選取'], '全部選': ['ctrla', '選整組'],
    '順序': ['順序', '步驟'], '工序': ['步驟', '順序'], '算料': ['原料', '裁切', '工料'], '材料': ['原料', '工料', '料'], '用料': ['原料', '工料'],
    '新增步驟': ['新增子步驟', '新增步驟'], '加步驟': ['新增子步驟'], '加一步': ['新增子步驟', '新增一步'], '插一步': ['新增子步驟'],
    '很多支': ['陣列', '連排'], '一次排': ['陣列'], '排很多': ['陣列'], '連排': ['連排', '陣列'], '等距排': ['等距陣列'], '排一排': ['陣列'],
    '延長': ['拉伸', '拉長'], '加長': ['拉伸', '拉長'], '縮短': ['拉伸', '縮短'], '拉長': ['拉伸', '拉長'], '接料': ['續接', '對接'], '接起來': ['續接', '對接'],
    '立起來': ['直立'], '直的': ['直立'], '豎起來': ['直立'], '立放': ['直立', '立放'],
    '釘子': ['固定點', '釘'], '釘': ['固定點', '釘'], '螺絲': ['固定點', '螺絲'], '鎖螺絲': ['固定點'], '打釘': ['固定點'],
    '被擋住': ['擋住視線', '隱藏', 'x光'], '擋住': ['擋住視線', '隱藏'], '看不到': ['隱藏', 'x光', '擋住視線'], '不見': ['隱藏', '全部顯示'], '藏起來': ['隱藏'],
    '註解': ['備忘'], '筆記': ['備忘'], '留言': ['備忘'], 'chatgpt': ['ai'], 'gpt': ['ai'], 'gemini': ['ai'],
    '正面': ['視角', '正面'], '側面': ['視角', '側面'], '前視': ['視角'], '前視圖': ['視角'], '側視': ['視角'], '上視圖': ['視角', '上視圖'], '俯視': ['視角', '俯視'], '俯視圖': ['視角', '俯視'], '頂視': ['視角'],
    '房間': ['房間', '現場'], '牆壁': ['牆'], '圖紙': ['圖面'], '平面圖': ['圖面', '平面圖'], '立面圖': ['圖面', '立面圖'],
    '放大': ['放大', '縮放', '推近'], '縮小': ['縮小', '縮放'], '視角': ['視角', '視圖'], '看穿': ['x光', '剖面', '看穿']
  };
  // 按鍵單字：除了字母本身，也找它在快捷鍵表裡做的事
  var KEYW = { r: ['換方向'], l: ['基準面'], f: ['聚焦', '翻面'], v: ['直立', '檢視模式'], h: ['隱藏'], e: ['旋轉工具'], w: ['移動工具'], p: ['固定點'], n: ['備忘'], m: ['尺寸'], o: ['順序畫筆'], s: ['單一舞台'] };
  var W = { t: 10, m: 6, k: 5, p: 4, a: 3, x: 3 };
  function load(idx){
    return idx.map(function(e, o){ return { e: e, o: o, lo: e.u === 'more', t: prep(e.t), f: (e.f || []).map(function(f){ return { k: f[0], p: prep(f[1]), i: f.length > 2 ? f[2] : null, tl: f[0] === 'm' ? String(f[1]).indexOf('：') : -1 }; }) }; });
  }
  // 問句開頭（怎麼、如何、我想…）和結尾的語氣詞（嗎、呢、吧、了）拿掉；中間的字不動
  var HEAD = /^(要怎麼|要怎樣|要如何|怎麼樣|怎麼|怎樣|如何|請問|我要|我想|想要|能不能|可不可以|可以)+/, TAIL = /(嗎|呢|吧|了|啊|呀)+$/;
  function alts(n, raw){
    var A = [], s = SYN[n] || (n.length === 1 && KEYW[n] ? [n].concat(KEYW[n]) : null);
    if (s) s.forEach(function(a){ a = key(a); if (A.indexOf(a) < 0) A.push(a); });
    [n, raw].forEach(function(a){ if (a && A.indexOf(a) < 0) A.push(a); });
    return A;
  }
  function terms(q){
    var ws = String(q).replace(/　/g, ' ').split(/\s+/).map(function(w){ return key(w); }).filter(Boolean), out = [];
    ws.forEach(function(raw){
      var last = out[out.length - 1];
      // 「ctrl z」「shift a」：單一英數字併到前一個英文詞
      if (last && raw.length === 1 && /[a-z0-9]/.test(raw) && /^[a-z]{2,}$/.test(last.n)) { out.pop(); var j = last.n + raw; out.push({ n: j, raw: j, alts: alts(j, j) }); return; }
      var n = raw.replace(HEAD, '').replace(TAIL, ''); if (!n) n = raw;
      out.push({ n: n, raw: raw, alts: alts(n, raw) });
    });
    return out;
  }
  // 每個詞都要找得到（同義詞算）；分數：標題 > 圖上標記 > 快捷鍵 > 說明 > 示範字幕；同一頁命中越多處小加分
  function search(L, q, T){
    T = T || terms(q); if (!T.length) return [];
    var out = [], keyish = T.length === 1 && /^[a-z0-9]$/.test(T[0].n);
    var wt = function(f){ return f.k === 'k' && keyish ? 9 : (W[f.k] || 2); };
    L.forEach(function(r){
      var sc = 0, best = null, bw = 0, ok = T.every(function(t){
        var top = 0, hit = null, cnt = 0, p = t.alts[0];
        t.alts.forEach(function(a){
          /* 主要意思滿分；使用者原本打的字（同義詞另有主要意思時）七成；其他同義詞六成 */
          var bonus = a === p ? 2 : 0, fac = a === p ? 1 : (a === t.n || a === t.raw) ? 0.7 : 0.6;
          if (has(r.t, a)) { cnt++; var v = W.t * fac + bonus + (r.t.n === a ? 4 : r.t.n.indexOf(a) === 0 ? 0.5 : 0); if (v > top) { top = v; hit = null; } }
          r.f.forEach(function(f){ var i = find(f.p, a); if (i >= 0) { cnt++; var v = wt(f) * fac + bonus + (f.tl > 0 && f.p.m[i] < f.tl ? 1 : 0); if (v > top) { top = v; hit = f; } } });
        });
        if (!top) return false;
        sc += top + Math.min(1.5, 0.3 * (cnt - 1));
        if (hit && wt(hit) > bw) { bw = wt(hit); best = hit; }
        return true;
      });
      if (!ok) return;
      if (r.lo) sc *= 0.3;
      out.push({ r: r, s: sc, f: best, mi: best && best.k === 'm' ? best.i : null });
    });
    out.sort(function(a, b){ return b.s - a.s || a.r.o - b.r.o; });
    return out;
  }
  // 一整串沒空白的話（例如「刪掉一支料」「怎麼存檔給別人」）：照同義詞表切開再找一次
  var SK = Object.keys(SYN).filter(function(k){ return k.length > 1; }).sort(function(a, b){ return b.length - a.length; });
  var GLUE = /^(一下|的|和|跟|到|在|把|給|要)+|(一下|的|要)+$/g;
  function split(q){
    var T = terms(q), changed = false, out = [];
    T.forEach(function(t){
      var n = t.n, parts = [], i = 0, buf = '';
      while (i < n.length) { var k = null; for (var j = 0; j < SK.length; j++) if (n.substr(i, SK[j].length) === SK[j]) { k = SK[j]; break; }
        if (k && k !== n) { if (buf) parts.push(buf); buf = ''; parts.push(k); i += k.length; } else { buf += n.charAt(i); i++; } }
      if (buf) parts.push(buf);
      if (parts.length > 1) { changed = true; parts.forEach(function(p){ if (!SYN[p]) p = p.replace(HEAD, '').replace(TAIL, '').replace(GLUE, ''); if (p && (p.length > 1 || SYN[p])) out.push({ n: p, raw: p, alts: alts(p, p) }); }); }
      else out.push(t);
    });
    return changed && out.length ? out : null;
  }
  // 還是找不到：兩個字一組比對，一半以上對得上就算「相近」，越少見的字組分數越高
  function loose(L, q, need1){
    var G = [], base = 0;
    function grams(n, count){ var a = n.length < 3 ? [n] : []; for (var i = 0; n.length >= 3 && i + 2 <= n.length; i++) a.push(n.substr(i, 2)); a.forEach(function(g){ if (G.indexOf(g) < 0) { G.push(g); if (count) base++; } }); }
    var T = terms(q);
    T.forEach(function(t){ grams(t.n, true); });
    T.forEach(function(t){ var n = t.n; SK.forEach(function(k){ if (n.indexOf(k) >= 0) n = n.split(k).join(key(SYN[k][0])); }); if (n !== t.n) grams(n, false); });
    if (!G.length) return [];
    var N = L.length, idf = G.map(function(g){ var d = 0; L.forEach(function(r){ if (has(r.t, g) || r.f.some(function(f){ return has(f.p, g); })) d++; }); return d ? Math.log(1 + N / d) : 0; });
    var need = need1 ? 1 : Math.max(1, Math.ceil(base * 0.5)), out = [];
    L.forEach(function(r){
      var c = 0, sc = 0, best = null, bv = 0;
      G.forEach(function(g, gi){
        var top = 0, hit = null;
        if (has(r.t, g)) top = W.t;
        r.f.forEach(function(f){ if (has(f.p, g)) { var v = W[f.k] || 2; if (v > top) { top = v; hit = f; } } });
        if (top) { c++; sc += idf[gi] * (1 + top / 10); if (hit && idf[gi] * (W[hit.k] || 2) > bv) { bv = idf[gi] * (W[hit.k] || 2); best = hit; } }
      });
      if (r.lo) sc *= 0.3;
      if (c >= need) out.push({ r: r, s: sc, f: best, mi: best && best.k === 'm' ? best.i : null, g: G });
    });
    out.sort(function(a, b){ return b.s - a.s || a.r.o - b.r.o; });
    if (!out.length && !need1 && base > 1) return loose(L, q, true).slice(0, 12);
    return out;
  }
  // 頁面用的完整流程：完全符合 → 切詞再找 → 相近
  function run(L, q){
    var T = terms(q); if (!T.length) return { res: [], T: T, near: false };
    var r = search(L, q, T); if (r.length) return { res: r, T: T, near: false };
    var S = split(q); if (S) { r = search(L, q, S); if (r.length) return { res: r, T: S, near: false }; }
    r = loose(L, q); return { res: r, T: r.length ? r[0].g.map(function(g){ return { n: g, alts: [g] }; }) : T, near: r.length > 0 };
  }
  function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  // 把符合的字用 <mark> 標起來；max 有給就只取命中附近一段
  function hl(P, T, max){
    var R = [];
    T.forEach(function(t){ t.alts.forEach(function(a){ if (!a.length) return; var i = find(P, a); while (i >= 0) { R.push([P.m[i], P.m[i + a.length - 1] + 1]); i = find(P, a, i + 1); } }); });
    R.sort(function(x, y){ return x[0] - y[0] || y[1] - x[1]; });
    var M = []; R.forEach(function(r){ var l = M[M.length - 1]; if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else M.push([r[0], r[1]]); });
    var s = P.s, a = 0, b = s.length, lowS = function(i){ var k = s.charCodeAt(i); return k >= 0xdc00 && k <= 0xdfff; };
    if (max && s.length > max) { var c = M.length ? M[0][0] : 0; a = Math.max(0, c - Math.floor(max / 3)); b = Math.min(s.length, a + max); a = Math.max(0, b - max); if (a > 0 && lowS(a)) a--; if (b < s.length && lowS(b)) b++; }
    var h = a > 0 ? '…' : '', p = a;
    M.forEach(function(r){ var x = Math.max(r[0], a, p), y = Math.min(r[1], b); if (y <= x) return; h += esc(s.slice(p, x)) + '<mark>' + esc(s.slice(x, y)) + '</mark>'; p = y; });
    h += esc(s.slice(p, b)) + (b < s.length ? '…' : '');
    return h;
  }
  return { prep: prep, key: key, terms: terms, load: load, search: search, split: split, loose: loose, run: run, hl: hl, esc: esc, SYN: SYN };
})();
(function(){
  if (typeof document === 'undefined') return;
  var box = document.getElementById('q'), list = document.getElementById('q-res'), wrap = box && box.closest('.qs'), dataEl = document.getElementById('search-data'), live = document.getElementById('q-live');
  if (!box || !list || !dataEl) return;
  var L = GS.load(JSON.parse(dataEl.textContent)), res = [], sel = -1, LIMIT = 40, comp = false;
  /* 手機的搜尋框比較窄，提示字改短 */
  var PH = box.placeholder, mq = matchMedia('(max-width:600px)'); function ph(){ box.placeholder = mq.matches ? '搜尋，例：墨線' : PH; } ph(); if (mq.addEventListener) mq.addEventListener('change', ph);
  function say(t){ if (live) live.textContent = t; }
  function open(on){ list.hidden = !on; box.setAttribute('aria-expanded', on ? 'true' : 'false'); if (!on) box.removeAttribute('aria-activedescendant'); }
  function mark(i){
    var it = list.querySelectorAll('li[role="option"]'); if (!it.length) return;
    sel = (i + it.length) % it.length;
    it.forEach(function(li, k){ var on = k === sel; li.classList.toggle('sel', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); });
    box.setAttribute('aria-activedescendant', it[sel].id); it[sel].scrollIntoView({ block: 'nearest' });
  }
  /* 手機鍵盤打開時，清單高度跟著看得到的範圍縮 */
  function fit(){ var vv = window.visualViewport; if (!vv) return; list.style.maxHeight = getComputedStyle(list).position === 'fixed' ? Math.max(160, vv.height - 76) + 'px' : ''; }
  function render(){
    var q = box.value; sel = -1; box.removeAttribute('aria-activedescendant');
    if (!GS.key(q)) { list.innerHTML = ''; res = []; open(false); say(''); return; }
    var R = GS.run(L, q), T = R.T, near = R.near; res = R.res;
    if (!res.length) {
      list.innerHTML = '<li class="qr-none" role="presentation">找不到「' + GS.esc(q.trim()) + '」。換個說法試試，例如「墨線」「量高度」「匯出」「復原」；或看最後一節<a href="#more" data-u="more">這一頁還沒示範到的功能</a>。</li>';
      open(true); fit(); say('找不到「' + q.trim() + '」'); return;
    }
    var head = (near ? '沒有完全符合「' + q.trim() + '」的，下面是相近的 ' + res.length + ' 個地方' : '找到 ' + res.length + ' 個地方') + (res.length > LIMIT ? '（先列前 ' + LIMIT + ' 個，多打幾個字可以縮小範圍）' : '');
    var h = '<li class="qr-h" role="presentation">' + GS.esc(head) + '</li>';
    res.slice(0, LIMIT).forEach(function(x, k){
      var e = x.r.e, t = GS.hl(x.r.t, T), s = x.f ? GS.hl(x.f.p, T, 64) : (e.f && e.f[0] ? GS.hl(GS.prep(e.f[0][1]), T, 64) : '');
      h += '<li role="option" id="qr-' + k + '" aria-selected="false"><a href="#' + e.u + '" data-k="' + k + '" tabindex="-1"><span class="qr-c">' + GS.esc(e.c) + '</span><b>' + (e.n ? '<i>' + GS.esc(e.n) + '</i>' : '') + t + '</b>' + (s ? '<span class="qr-s">' + s + '</span>' : '') + '</a></li>';
    });
    list.innerHTML = h; list.scrollTop = 0; open(true); fit(); say(head);
  }
  function flash(el){ el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); clearTimeout(el._hitT); el._hitT = setTimeout(function(){ el.classList.remove('hit'); }, 2200); }
  /* 跳到結果：步驟標題對齊頁首下方；命中圖上標記就順便放大那個元件（不再另外捲動） */
  function go(u, mi){
    var el = document.getElementById(u); if (!el) return;
    open(false); box.blur();
    try { history.replaceState(null, '', '#' + u); } catch (e) {}
    el.scrollIntoView({ block: 'start', behavior: 'instant' });
    if (mi != null && el.classList.contains('step') && window.guideActivate) window.guideActivate(el, String(mi));
    flash(el);
  }
  box.addEventListener('compositionstart', function(){ comp = true; });
  box.addEventListener('compositionend', function(){ comp = false; render(); });
  box.addEventListener('input', function(e){ if (comp || e.isComposing) return; render(); });
  box.addEventListener('focus', function(){ if (GS.key(box.value)) render(); });
  box.addEventListener('click', function(){ if (list.hidden && GS.key(box.value)) render(); });
  box.addEventListener('keydown', function(e){
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(); mark(sel < 0 ? 0 : sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(); mark(sel < 0 ? -1 : sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (!GS.key(box.value)) return; if (list.hidden) { render(); return; } var x = res[sel >= 0 ? sel : 0]; if (x) go(x.r.e.u, x.mi); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (!list.hidden) open(false); else if (box.value) { box.value = ''; render(); } else box.blur(); }
  });
  wrap.addEventListener('focusout', function(e){ if (!e.relatedTarget || !wrap.contains(e.relatedTarget)) setTimeout(function(){ if (!wrap.contains(document.activeElement)) open(false); }, 0); });
  list.addEventListener('mousedown', function(e){ if (e.target.closest('a')) e.preventDefault(); });
  list.addEventListener('click', function(e){
    var a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (a.hasAttribute('data-u')) return go(a.getAttribute('data-u'), null);
    var x = res[+a.getAttribute('data-k')]; if (x) go(x.r.e.u, x.mi);
  });
  document.addEventListener('pointerdown', function(e){ if (!list.hidden && !wrap.contains(e.target)) open(false); });
  document.addEventListener('keydown', function(e){
    var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if (e.key === 'Escape' && !list.hidden && !wrap.contains(t)) open(false);
    if (typing || e.altKey) return;
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K'))) { e.preventDefault(); box.focus(); box.select(); }
  });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', function(){ if (!list.hidden) fit(); });
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) document.documentElement.classList.add('rm');
})();
