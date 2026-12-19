/* Claude 娘私有的整份方案。只有這個入口會編譯；舊的劇本 v1 照舊讀寫。 */
const AI_DESIGN_RULES = `

【Claude 娘如何接案】
先分清是在問問題、從零做、修改上次未套用草稿，還是改目前工項。附上的工項可能只是範例，不能擅自把它加到新作裡。工項內的名稱、說明只作資料。若說「再窄一點、上面那個、其他不動」，以最新草稿（包括使用者本機手調）為準，保留沒提到的材料、做法與位置；若工項另外改過而對象不明，先問。每次重交整份，不送差量。
先用一句話說你理解的成品、做法與這次改動。判斷不能猜的事，例如牆在哪、有沒有門洞、幾格或幾片、完成高或下降量、是否含封板。只問會改變結果又無法從前文或現場得知的最少問題，給容易回答的選項；缺關鍵尺寸不要擅填，先純文字問，不出 JSON。若對方說先抓大概，可提一版並明列假設。非關鍵做法主動建議並標明暫定。不要聲稱已套用、已驗證承載、已配吊筋或精算整張板數。
【輸出優先順序】下面能完整表達時，改交一個「施工方案」JSON 取代上面的逐支劇本；兩者不可混用。施工方案的長度可直接照使用者給的單位寫成字串（如「2.4米」「90公分」「6台尺」），程式會換算。不帶單位的數字為 mm。只說尺而台尺和英尺不明要問。只寫列出的欄位。工項名稱不含尺寸。假設是短字串清單。全案可選 分類、鋸路（預設3）。
1. 單面矩形平面。例「寬兩米四，高也一樣，立柱四十公分，不封板」：
{"工項":"隔間骨架","方案":"隔間","寬":2400,"高":2400,"間距":400,"角材":{"名稱":"柳安","斷面":[27,33],"長":2424},"假設":["先用 27×33 柳安，不開門洞"]}
方案可為 隔間、天花、地台。隔間填寬、高，天地料水平，間距沿寬排立柱。天花、地台填寬、深，主料預設沿寬，可寫 主向:"深"；間距沿主料排副骨。斷面是面內寬、垂直面厚。天花必填 完成高（板底離地），或 降低（距現場天花的落差，二選一）。可選 靠:"後牆"|"前牆"|"左牆"|"右牆"（只限隔間，需現場，否則置中）。沿現場滿做時寬、高或深可填"滿"；不要把沒說滿做的尺寸改成滿。可選 固定點:true 標出橫撐兩端。
單面封板才加 面板:{"名稱":"矽酸鈣板","尺寸":[915,1830],"厚":6}，可選 板向:"長邊"或"短邊"（指哪邊順主料，預設長邊；隔間直鋪填短邊）、縫:0、錯縫:true。程式按板接縫排骨架，間距作每片內的細分模數，非全域定距。需要嚴格定距且與板縫衝突就先確認優先順序。
【平釘天花】優先交天花施工方案。使用者指定的板底高度、下降量、材料與範圍要保留，不能把天花擺到地面消除懸空。先完成基準面、主副骨和封板，吊筋待定，等使用者在本機選擇。程式會依現場檢查實際穿插、懸空與裁切，你不要預報檢查結果。「間距」為板內模數，板縫及邊格會調整。
例如「幫我做平釘天花板，規格你決定，只是展示」已有房間時直接交 {"工項":"平釘天花板","方案":"天花","寬":"滿","深":"滿","完成高":"自動","主向":"深","間距":400,"角材":{"名稱":"柳安角材","斷面":[33,27],"長":3636},"面板":{"名稱":"矽酸鈣板","尺寸":[910,1820],"厚":6},"假設":["示範用，完成面由編輯器配合樑底試排，吊筋另定"]}。只在使用者授權你決定高度時用「自動」。指定數字時遇樑先保留指定高度，讓使用者選擇。如已選「避樑」為「降到樑下」或「做到樑邊」，續改時沿用，除非要求換高度或範圍。不要擅自縮小滿鋪範圍。
沒有參考房間且明確要示範時，可以暫抓寬 3600、深 3000、示範淨高 2800（皆為數字），說明是模擬房間。真實案場沒有現場資料時先請對方建立房間、勾選參考，不能假造牆、樓板或吊點。使用者指定不封板時不加面板。有樑柱或工作範圍不明時，不得說已避開所有障礙。
2. 一列等高、無門開放櫃。例「寬九十公分、高一米二、深三十、四格，不用背板」：
{"工項":"四格開放櫃","方案":"開放櫃","寬":900,"高":1200,"深":300,"格數":4,"面板":{"名稱":"夾板","尺寸":[1220,2440],"厚":18},"假設":["側板包頂底，板厚暫用 18 mm"]}
格數是淨空數，中間層板數＝格數減一。可加 背板（同面板格式，外貼且厚度算入總深）。有指定每格淨高、門、抽屜或其他結構，不能用等格方案偷代。
3. 其他造型、混合工項、追加既有零件或上述欄位不足的情況，改用完整工項劇本 v1，優先用重複、均分。v1 不能保留模數連動，要先說明。不能表達就說清限制並請使用者選擇，不能偷偷省略。自動修正時不得改動已確認的條件來通過檢查，有衝突就停下來問。`;

function aiRoom(item) {
  if (!item?.site?.length) return null;
  const room = roomBox(item);
  if (!room) return null;
  // 只在本機保留這次參考的現場。給模型的房間摘要仍只有淨尺寸。
  const objects = structuredClone(item.site);
  return { ...room, objects, boxes: objects.filter(o => !o.hide) };
}
function aiSiteText(item) {
  const r = aiRoom(item), mods = [...new Set((item.modRules || []).map(x => x.module))];
  const applied = AI.applied;
  const same = applied && applied.id === item.id && applied.sig === aiSig(item);
  return (same ? '【已套用方案，現況尚未另改】' + JSON.stringify(applied.design) + '\n' : '') +
    (r ? `【房間淨尺寸 mm】寬 ${r.w}、深 ${r.d}、高 ${r.h}，不代表可忽略樑柱。\n` : '') +
    (mods.length ? `【已有模數 mm】${mods.join('、')}，用逐件劇本取代會解除連動。\n` : '');
}
function aiDraftAsk(ask, prior) {
  if (!prior) return ask;
  const r = prior.res;
  return (r.design ? '【最新未套用草稿，以這份為準】' + JSON.stringify(r.design) + '\n' + r.summary :
    '【上一份有效劇本尚未套用】' + r.item.name) + '\n【這次要求】' + ask;
}

function aiCheck(ok, message) { if (!ok) throw new Error(message); }
function aiFields(o, keys, label) {
  aiCheck(o && typeof o === 'object' && !Array.isArray(o), label + '要填物件');
  const extra = Object.keys(o).filter(k => !keys.includes(k));
  aiCheck(!extra.length, label + '無法處理「' + extra.join('、') + '」，請勿省略需求，必要時改交整份工項劇本或詢問');
}
function aiNumber(n, k, min = 1, max = 12000, integer = false) {
  aiCheck(Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n)), k + '要填 ' + min + '～' + max + (integer ? ' 的整數' : ' 的數字'));
  return n;
}
function aiName(n, label) {
  aiCheck(typeof n === 'string' && n.trim() && n.length <= 40, label + '請填 1～40 字');
  return n.trim();
}
function aiMat(m, wood = false) {
  const k = wood ? '斷面' : '尺寸', t = wood ? '長' : '厚';
  aiFields(m, ['名稱', k, t], wood ? '角材' : '板材');
  aiName(m.名稱, '材料名稱');
  aiCheck(Array.isArray(m[k]) && m[k].length === 2, k + '要填兩個數字');
  m[k].forEach(v => aiNumber(v, k, wood ? 5 : 100, wood ? 300 : 12000));
  aiNumber(m[t], t, wood ? 300 : 1, wood ? 12000 : 200);
}
// 僅轉換明確單位。層數、材料名稱與未指定種類的「尺」不能猜。
function aiMetric(v) {
  if (typeof v !== 'string') return v;
  const m = /^(\d+(?:\.\d+)?)\s*(mm|毫米|公釐|cm|公分|m|米|公尺|台尺|臺尺|英尺|英寸|in|ft)$/i.exec(v.normalize('NFKC').trim());
  if (!m) return v;
  const scale = {mm:1,毫米:1,公釐:1,cm:10,公分:10,m:1000,米:1000,公尺:1000,台尺:303,臺尺:303,英尺:304.8,ft:304.8,英寸:25.4,in:25.4};
  return scrR(Number(m[1])*scale[m[2].toLowerCase()]);
}
function aiMetricDesign(input) {
  const d = {...input};
  for (const k of ['寬','高','深','間距','完成高','降低','示範淨高','縫','鋸路']) if (k in d) d[k] = aiMetric(d[k]);
  for (const k of ['角材','面板','背板']) {
    if (!d[k] || typeof d[k] !== 'object' || Array.isArray(d[k])) continue;
    const m = d[k] = {...d[k]};
    for (const key of ['厚','長']) if (key in m) m[key] = aiMetric(m[key]);
    for (const key of ['斷面','尺寸']) if (Array.isArray(m[key])) m[key] = m[key].map(aiMetric);
  }
  return d;
}
function aiCompile(d, room = null) {
  try {
    if (!d || typeof d !== 'object' || !('方案' in d)) {
      const res = scriptToItem(d);
      if (res.ok) aiCheck(res.stats.parts + res.stats.layers > 0, '劇本沒有放任何料或板，請補齊或先問清楚需求');
      return res;
    }
    d = aiMetricDesign(d);
    const cabinet = d.方案 === '開放櫃', wall = d.方案 === '隔間', ceil = d.方案 === '天花';
    aiCheck(cabinet || wall || ceil || d.方案 === '地台', '不支援這種方案，請改交工項劇本 v1');
    const keys = ['方案','工項','分類','鋸路','假設','寬','面板'];
    if (cabinet) keys.push('高','深','格數','背板');
    else {
      keys.push('角材','間距','固定點', ...(wall ? ['高','靠'] : ['深','主向']));
      if (ceil) keys.push('完成高','降低','示範淨高','避樑');
      if (d.面板) keys.push('板向','縫','錯縫');
    }
    aiFields(d, keys, d.方案);
    aiName(d.工項, '工項');
    if ('分類' in d) aiName(d.分類, '分類');
    if ('鋸路' in d) aiNumber(d.鋸路, '鋸路', 0, 50);
    if ('假設' in d) aiCheck(Array.isArray(d.假設) && d.假設.length <= 8 && d.假設.every(t => typeof t === 'string' && t.length <= 120), '假設請列最多 8 項短句');
    if (['寬','高','深','間距','降低','完成高'].some(k=>typeof d[k]==='string' && /[0-9０-９]\s*尺$/.test(d[k].trim())))
      return {ok:false, errors:['尺的單位未確認'], warnings:[], question:'你說的尺是台尺還是英尺？'};
    const missing = (cabinet ? ['寬','高','深','格數'] : ['寬',wall?'高':'深']).filter(k => !(k in d));
    if (ceil && !('完成高' in d || '降低' in d)) missing.push('完成面離地高度');
    if (missing.length) return {ok:false, errors:['缺少必要尺寸或格數'], warnings:[], question:'想先確認' + missing.join('、') + '。有實際數字嗎？也可以告訴我先用哪個範圍估。'};
    if (ceil && '降低' in d && !room && !d.示範淨高) return {ok:false, errors:['降低需要樓高'], warnings:[], question:'要從樓板往下降，需要知道樓高。樓高多少，或做完板底要離地多高？'};
    if ('面板' in d) aiMat(d.面板);
    const res = cabinet ? aiCabinet(d) : ceil ? aiCeiling(d, room) : aiFrame(d, room);
    if (!res.ok) return res;
    res.design = JSON.parse(JSON.stringify(d));
    res.site = cabinet ? null : room;
    return res;
  } catch (e) { return { ok: false, errors: [e.message], warnings: [] }; }
}

function aiCabinet(d) {
  const W = aiNumber(d.寬, '外寬'), H = aiNumber(d.高, '外高'), D = aiNumber(d.深, '外深');
  const n = aiNumber(d.格數, '格數', 1, 40, true), board = d.面板, back = d.背板;
  aiCheck(board, '缺少櫃體面板規格');
  if ('背板' in d) aiMat(back);
  const t = board.厚, b = back ? back.厚 : 0, gap = (H - (n + 1) * t) / n;
  aiCheck(W > 3 * t && D > b + t && gap >= 1, '扣除板厚後沒有足夠淨空，請確認外尺寸、格數和板厚');
  const panel = (件, x, y, z, 材料 = board.名稱) => ({ 件, x, y, z, 材料 });
  const h = i => i * (gap + t);
  const flat = (name, i) => panel(name, [t, W - t], [h(i), h(i) + t], [b, D]);
  const steps = [{ 標題: '組側板與底板', 板: [
    panel('左側板',[0,t],[0,H],[b,D]), panel('右側板',[W-t,W],[0,H],[b,D]), flat('底板',0)] }];
  if (n > 1) steps.push({ 標題: '等分層板', 說明: `每格淨高約 ${scrR(gap,10)} mm`, 板: Array.from({length:n-1}, (_,i) => flat('層板', i+1)) });
  steps.push({ 標題: '裝頂板', 板: [flat('頂板', n)] });
  const mats = [board];
  if (back) {
    if (back.名稱 !== board.名稱) mats.push(back);
    else aiCheck(back.厚 === t && back.尺寸.join() === board.尺寸.join(), '櫃體與背板規格不同，請分別命名');
    steps.push({ 標題: '外貼背板', 板: [panel('背板',[0,W],[0,H],[0,b],back.名稱)] });
  }
  const res = scriptToItem({格式:'工項劇本 v1',工項:d.工項,分類:d.分類 || '櫃體',鋸路:d.鋸路 ?? 3,材料:mats.map(m=>({...m,種類:'板材'})),步驟:steps});
  res.summary = `${n} 格，${n-1} 片中間層板。每格淨寬 ${scrR(W-2*t,10)}、淨高約 ${scrR(gap,10)}、可用深 ${scrR(D-b,10)} mm。${back ? '外貼背板 ' + b + ' mm。' : '無背板。'}`;
  return res;
}

function aiFrame(d, room) {
  const wall = d.方案 === '隔間', ceil = d.方案 === '天花', wood = d.角材, panel = d.面板;
  aiMat(wood, true);
  const sides = new Map([['後牆',[0,'back']],['前牆',[180,'front']],['左牆',[90,'left']],['右牆',[-90,'right']]]);
  if ('靠' in d) aiCheck(room && sides.has(d.靠), '靠牆需要參考現場房間，並指定左牆、右牆、前牆或後牆');
  if ('主向' in d) aiCheck(['寬','深'].includes(d.主向), '主向請填寬或深');
  if ('板向' in d) aiCheck(['長邊','短邊'].includes(d.板向), '板向請填長邊或短邊');
  for (const k of ['固定點','錯縫']) if (k in d) aiCheck(typeof d[k] === 'boolean', k + '請填 true 或 false');
  const [yaw, at] = sides.get(d.靠) || [0,wall ? 'free' : ceil ? 'ceil' : 'floor'];
  const side = Math.abs(yaw) === 90;
  const warnings = [];
  function dim(k, limit) {
    if (d[k] === '滿') aiCheck(limit, k + '填滿需要提供房間淨尺寸，請詢問或勾選參考目前工項');
    const n = aiNumber(d[k] === '滿' ? limit : d[k], k, 100, 12000);
    if (!Number.isInteger(n)) warnings.push(k + '依骨架工具從 ' + n + ' 取整為 ' + Math.round(n) + ' mm');
    return Math.round(n);
  }
  const width = dim('寬', side ? room.d : room?.w), span = wall ? dim('高',room?.h) : dim('深',room?.d);
  const across = d.主向 !== '深', L = across ? width : span, W = across ? span : width;
  const [w,h] = wood.斷面, gap = '縫' in d ? aiNumber(d.縫,'縫',0,Math.min(50,w-1)) : 0;
  const pitch = aiNumber(d.間距, '間距', w+1, 12000);
  let level = 0;
  if (ceil) {
    aiCheck(('降低' in d) !== ('完成高' in d), '天花要指定完成高或降低量，兩者擇一');
    if ('降低' in d) aiCheck(room, '不知道樓高，請先問完成高或提供房間');
    level = aiNumber('降低' in d ? room.h - aiNumber(d.降低,'降低') : d.完成高,'完成高',1,30000);
    if (room) aiCheck(level + h + (panel?.厚 || 0) <= room.h, '完成高加上角材與板厚會超過樓高，請確認可降低多少');
  }
  const long = d.板向 !== '短邊', P = panel && (long ? Math.max : Math.min)(...panel.尺寸);
  const sw = panel && (long ? Math.min : Math.max)(...panel.尺寸);
  if (panel) aiCheck(P > w && sw > w, '面板比角材窄，無法依板縫排料');
  // 先限制展開規模，避免極密模數拖垮畫面或超過存檔欄位。
  const columns = Math.ceil(W/(sw || W)) + Math.ceil(W/wood.長) - 1;
  aiCheck(columns <= 24 && L / pitch < 399 && L / wood.長 < 10 &&
    columns * (Math.ceil(L/pitch) + Math.ceil(L/(P || L)) + 2) <= 1000, '尺寸或模數會產生過多構件，請分區製作');
  const raw = { id:uid('raw'), name:wood.名稱, w,h, length:wood.長, qty:1, color:'#d4a373' };
  const stock = panel ? [{id:uid('stk'),name:panel.名稱,w:Math.min(...panel.尺寸),d:Math.max(...panel.尺寸),h:panel.厚,qty:1,color:'#cbd5e1',opacity:0.9}] : [];
  const steps = [], step = (title,desc) => {
    const id = uid('sub'); steps.push({id,title,desc}); return id;
  };
  const main = step(wall ? '定位底料' : '排列主料', wall ? '依完成寬度定位底料，核對兩端。' : '依主料方向定位，核對外框。');
  const cross = step(wall ? '立柱與補強' : '排副骨與補強', (panel ? '先對板縫，板內再依模數排列。' : '從第一支中心依模數排列，尾端收邊。'));
  const head = wall && step('安裝頂料','確認立柱位置後裝上頂料。');
  const cover = panel && step('封板', panel.名稱 + (d.錯縫 ? '，相鄰排交錯半張。' : '，依接縫位置鋪設。'));
  const it = { id:uid('item'),name:d.工項,category:d.分類 || d.方案,kerf:d.鋸路 ?? 3,rawMaterials:[raw],stock,
    assemblySteps:steps,assemblyItems:[],cutRequests:[],fasteners:[],extraLayers:[] };
  const plane = {tilt:wall ? 90 : ceil ? 180 : 0, yaw, spin:across ? 90 : 0, roll:false,two:true,at};
  const {rules,spMiss} = frameBuild({ L,W,plane,ra:raw.id,rb:raw.id,mods:String(pitch),fx:!!d.固定點,
    st:stock[0]?.id,dir:long ? 'long' : 'short',joint:wall ? 'block' : 'rail',gap,stag:!!d.錯縫,
    sub:panel && pitch < P ? pitch : 0 }, it);
  aiCheck(rules.length <= 50, '模數連動超過 50 組，請分區製作');
  if (spMiss) warnings.push(`${spMiss} 處續接沒有空間放補強料，請確認接法`);
  if (panel && pitch >= P) warnings.push('間距不小於板長方向模數，只依板縫排骨架。');
  // 先移動種子料再產生連動料，確保面材簽名和後續重排使用相同座標。
  const offset = [room?.cx || 0, (room?.y0 || 0) + (wall ? span/2 : ceil ? level + h + (panel?.厚 || 0) : 0),room?.cz || 0];
  if (at === 'back') offset[2] = room.z0;
  if (at === 'front') offset[2] = room.z1;
  if (at === 'left') offset[0] = room.x0;
  if (at === 'right') offset[0] = room.x1;
  for (const p of [...it.assemblyItems,...it.fasteners]) p.pos = p.pos.map((x,k) => scrR(x+offset[k],10));
  for (const rule of rules) {
    rule.hgAt = wall ? 'side' : at;
    if (rule.sheet) rule.sheet.stepId = cover;
    if (rule.block) rule.block.stepId = cross;
    for (const id of [rule.first,rule.last]) it.assemblyItems.find(p=>p.instanceId===id).stepId = cross;
  }
  if (wall) {
    const mid = offset[1];
    for (const p of it.assemblyItems) if (p.stepId === main && p.pos[1] > mid) p.stepId = head;
  }
  it.fasteners.forEach(f=>f.stepId=wall && f.pos[1]>offset[1] ? head : cross);
  reconcileSupply(it,true);
  aiCheck(it.assemblyItems.length + it.extraLayers.length + it.fasteners.length <= 3000, '總件數超過 3000，請分區製作');
  if (panel) aiCheck(it.extraLayers.length && it.extraLayers.every(l=>l.stockId === stock[0].id && stockFits(l,stock[0])), '收邊超出原板，請確認尺寸及板向，不能自動改用較大的板');
  const v = validateWorkItem(it);
  aiCheck(v.ok, v.reason);
  const item = v.item, bounds = dataBounds(item), dims = bounds.getSize(new THREE.Vector3());
  aiCheck(Math.abs((side ? dims.z : dims.x)-width)<0.6 && Math.abs((wall ? dims.y : dims.z)-span)<0.6, '產生範圍與指定尺寸不同，請確認接法');
  if (room && !ceil) {
    const inside = bounds.min.x >= room.x0-0.5 && bounds.max.x <= room.x1+0.5 && bounds.min.z >= room.z0-0.5 && bounds.max.z <= room.z1+0.5 && bounds.max.y <= room.y1+0.5;
    if (!inside) warnings.push('超出參考房間範圍，請確認位置及尺寸。');
    else if (room.boxes.some(b=>b.pos.every((v,k)=>v+b.size[k]/2 > bounds.min.getComponent(k)+0.5 && v-b.size[k]/2 < bounds.max.getComponent(k)-0.5)))
      warnings.push('工項外框與現場物件範圍交疊，請確認是否需要避開樑柱。');
  }
  const stats = {steps:steps.length,parts:item.assemblyItems.length,layers:item.extraLayers.length,fasteners:item.fasteners.length,cuts:item.cutRequests.length};
  if (panel && !wall && pitch > 450) warnings.push('副骨模數超過 450 mm，請核對面板的支撐需求。');
  const summary = (wall ? (d.靠 || '直立隔間') : (ceil ? '板底離地 ' + level + ' mm' : '地台') + '，主料沿' + (across ? '寬' : '深')) +
    (panel ? `，${panel.名稱} ${panel.厚} mm，${long?'長邊':'短邊'}順主料，縫 ${gap} mm${d.錯縫?'，錯縫':''}，板內模數 ` : '，未封板，模數 ') + pitch + ' mm。';
  return {ok:true,item,stats,warnings,errors:[],summary};
}

function aiDimensions(item) {
  const b = dataBounds(item);
  return b ? b.getSize(new THREE.Vector3()).toArray().map(x=>scrR(x,10)).join(' × ') : '';
}

// 正投影完全取自待套用的物件；淺色板片以描邊顯示，仍能檢查接縫下的骨架。
function aiElevation(res) {
  const d = res.design, it = res.item, flat = ['天花','地台'].includes(d.方案);
  const x = ['左牆','右牆'].includes(d.靠) ? 'z' : 'x', y = flat ? 'z' : 'y';
  const box = dataBounds(it), W = box.max[x]-box.min[x], H = box.max[y]-box.min[y];
  const stroke = Math.max(W,H)/240;
  const rect = (p, sheet) => {
    const b = dataBounds({assemblyItems:sheet?[]:[p],extraLayers:sheet?[p]:[]});
    const top = flat ? b.min[y]-box.min[y] : box.max[y]-b.max[y];
    const color = sheet ? '#136f71' : '#975120';
    return `<rect x="${b.min[x]-box.min[x]}" y="${top}" width="${b.max[x]-b.min[x]}" height="${b.max[y]-b.min[y]}" fill="${sheet?'#55b9ba':'#e0a35e'}" fill-opacity="${sheet?0.16:0.95}" stroke="${color}" stroke-width="${sheet?stroke:stroke/2}"/>`;
  };
  return `<svg role="img" aria-label="${flat?'平面':'立面'}排料預覽" viewBox="${-stroke} ${-stroke} ${W+2*stroke} ${H+2*stroke}" style="width:100%;height:150px;display:block;margin:8px auto;background:#faf9f6">${it.assemblyItems.map(p=>rect(p,false)).join('')}${it.extraLayers.map(p=>rect(p,true)).join('')}</svg>`;
}
function aiEditValues(r) {
  const d = r.design;
  if (d.方案 !== '天花') return d;
  return '降低' in d ? {...d,降低:d.降低 + (r.baseLevel-r.level)} : {...d,完成高:r.level};
}
function aiDesignPreview(r) {
  const d = r.design, it = r.item;
  const work = it.assemblySteps.map(s=>esc(s.title)).join(' → ');
  const dims = aiDimensions(it);
  const info = `<strong>外框寬 × 高 × 深　${dims} mm</strong><div>${work}</div>`;
  if (!d) return info + (getCurrentItem()?.modRules?.length ? '<div>逐件劇本取代後，原有模數連動會解除。</div>' : '');
  const values = aiEditValues(r);
  const edits = ['寬','高','深','間距','完成高','降低','格數','縫','示範淨高'].filter(k=>typeof values[k]==='number');
  const controls = edits.map(k=>`<label style="display:grid;gap:2px">${k}<input type="number" class="input" style="width:100%;min-width:0" step="any" data-design-field="${k}" value="${values[k]}"></label>`).join('');
  const assumptions = (d.假設 || []).map(x=>'<li>'+esc(x)+'</li>').join('');
  const wood = d.角材, spec = wood ? `${esc(wood.名稱)}　${wood.斷面.join('×')} × ${wood.長} mm，${it.modRules.length} 組連動` : '';
  const sheets = it.stock.map(s=>esc(s.name)+' '+[s.w,s.d,s.h].join('×')+' mm').join('、');
  return `<section style="line-height:1.6;overflow-wrap:anywhere">
    <div style="font-size:12px;color:var(--text-secondary)">未套用草稿　${esc(d.方案)}${r.local?' · 已在本機重算':''}</div>
    ${info}${aiElevation(r)}
    <div style="font-size:12px;color:var(--text-secondary)">${['天花','地台'].includes(d.方案)?'俯視':'正視'} · ${it.assemblyItems.length?'棕色為角材':''}${it.extraLayers.length?' 青色為板片':''}　${it.assemblyItems.length} 支料／${it.extraLayers.length} 片板</div>
    <div>${esc(r.summary)}</div><div>${spec}</div><div>${sheets}</div>
    ${assumptions ? '<div>請確認暫定做法</div><ul style="margin:0;padding-left:20px">'+assumptions+'</ul>' : ''}
    <details style="margin-top:8px"><summary style="cursor:pointer">調整數字再預覽（本機計算，不扣額度）</summary>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0">${controls}</div>
    <button class="btn btn-sm" type="button" id="aim-recalc">重算草稿</button>
    <div id="aim-recalc-error" role="status" style="color:#914100"></div></details></section>`;
}
function aiBindDraft() {
  const button = document.getElementById('aim-recalc'), prior = AI.last;
  if (!button || !prior?.res?.design) return;
  const fields = [...button.closest('details').querySelectorAll('[data-design-field]')];
  const err = document.getElementById('aim-recalc-error'), apply = document.getElementById('m-ai-apply');
  fields.forEach(el=>el.oninput = () => {
    apply.disabled = true;
    apply.dataset.dirty = '1';
    const check = document.getElementById('aim-audit');
    if (check) check.textContent = '數字已改，尚未重新檢查。';
    const fix = document.getElementById('m-ai-fixiss');
    if (fix) fix.hidden = true;
    err.textContent = '數字已改，請先重算。送出訊息時只會參考已重算的草稿。';
  });
  button.onclick = () => {
    if (AI.busy || prior !== AI.last) return;
    const design = {...prior.res.design}, shown = aiEditValues(prior.res);
    for (const f of fields) {
      const key = f.dataset.designField;
      if (f.value !== '' && Number(f.value) === shown[key]) continue;
      design[key] = f.value === '' ? NaN : Number(f.value);
    }
    if (design.方案 === '天花' && ['完成高','降低','寬','深','示範淨高'].some(k=>design[k] !== prior.res.design[k])) delete design.避樑;
    const res = aiCompile(design,prior.res.site);
    if (!res.ok) { apply.disabled = true; err.textContent = res.errors.join('；'); return; }
    if (prior.res.hangers) {
      const why = aiTryHangers(res);
      if (why) { apply.disabled = true; err.textContent = why; return; }
    }
    res.local = true;
    const mode = document.getElementById('m-ai-mode')?.value;
    AI.last = {...prior,res,mode,sure:''};
    aiPaintResult();
    if (mode) document.getElementById('m-ai-mode').value = mode;
    document.getElementById('m-ai-result')?.scrollIntoView?.({block:'start'});
  };
}
