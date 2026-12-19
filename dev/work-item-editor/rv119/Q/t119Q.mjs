// 119Q 測試：基準面面板不擋畫面（2026-12-19 實測回報：電腦擋到「圖面」按鈕；手機存好一個面後蓋住工具列和步驟條）
// 用法（scratchpad 資料夾）：MOD=mod87.mjs HTML=build2/work-item-editor.html node rv119/Q/t119Q.mjs
// 位置與畫面（實際量）在瀏覽器驗；這裡驗邏輯：何時收成小條、何時展開、HTML、CSS 與抽屜判斷。
import fs from 'fs';
const SP = process.env.KIT_DIR + '/';
let P = 0, F = 0; const ok = (c, m, d = '') => { if (c) P++; else { F++; console.log('✗', m, typeof d === 'string' ? d : JSON.stringify(d)); } };
const H = await import(process.env.KIT_FILE + SP + 'rv119/Q/hQ.mjs');
const { M, newItem, save } = H, ev = (s) => M.ev(s), DT = ev('DT');
const html = fs.readFileSync(SP + (process.env.HTML || 'build2/work-item-editor.html'), 'utf8');
const scs = []; const sc = (name, f) => scs.push([name, f]);
const wd = (id, name, length, pos) => ({ instanceId: id, stepId: 's1', cutReqId: null, name, w: 27, h: 33, length, pos, rot: [0, 0, 0], color: '#e09f3e' });
const setup = () => { const it = newItem({ site: [...H.room({ w: 4000, d: 3000 })], assemblySteps: [{ id: 's1', title: '骨架' }] }); it.assemblyItems.push(wd('p1', '立柱 A', 2400, [0, 1200, 0])); save(); M.renderAll(false); ev('dtStart()'); return it; };

sc('1) CSS 與手機抽屜判斷', () => {
  ok(/#datum-panel\.dt-min\{gap:0/.test(html), '收起時的樣式');
  ok(/body\.phone-ui #datum-panel\.dt-min\{left:14px;right:14px;width:auto;top:auto;bottom:var\(--dt-b,66px\)/.test(html), '手機小條：放在畫布下緣、位置可調');
  ok(/body\.phone-ui:has\(#datum-panel\.dt-min\[style\*="flex"\]\) #mode-chip\{display:none!important\}/.test(html), '手機小條出現時，重複的模式標籤藏起來');
  ok(/checkPanel, dwgWin, datumPanel\.classList\.contains\('dt-min'\) \? null : datumPanel\];/.test(html), '收成小條時不算底部抽屜（畫布不縮、工具列和步驟條照常）');
  ok(html.indexOf('/* ── 119Q end ── */') > html.indexOf('/* ── 119M end ── */'), '包裝在 119M 之後（包到最外層的 dtPanel／dtPanelFit）');
});
sc('2) 手機：存好之後收成小條；新增、修改時自動展開；關掉再開是完整面板', () => {
  const mq = (v) => ev(`Object.defineProperty(PHONE_MQ, 'matches', { value: ${v}, configurable: true, writable: true }); PHONE_MQ.matches`);
  ok(mq(true) === true, '測試環境切成手機');
  const it = setup(); ok(DT.on && !DT.min, '剛打開：完整面板');
  ev("dtNew('y')"); ev('dtSetField(900)'); ok(!ev('dtMinNow()'), '新增中不收'); ev('dtCommit()');
  ok((it.datums || []).length === 1 && DT.min === true && ev('dtMinNow()'), '存好之後收成小條', { n: (it.datums || []).length, min: DT.min });
  const h = ev('dtPanelHtml(getCurrentItem())');
  ok(/class="left-head dt-peek"/.test(h) && /1 個・點線一下＝彈墨線/.test(h) && /data-dt="min"[^>]*>展開</.test(h) && /data-dt="close"/.test(h), '小條：名稱、個數、展開、關閉', h.slice(0, 200));
  ok(!/data-dt="new"/.test(h) && !/left-list/.test(h), '小條不放清單和新增按鈕');
  ev("dtNew('x')"); ok(!ev('dtMinNow()'), '收著時按新增：自動展開');
  const h2 = ev('dtPanelHtml(getCurrentItem())'); ok(/data-dt="new"/.test(h2) && !/data-dt="min"/.test(h2), '展開成完整面板；新增中不放「收起」', h2.slice(0, 300));
  ev('dtCancel()'); ok(ev('dtMinNow()'), '取消新增：回到原本收起的狀態');
  const d = it.datums[0]; ev(`dtEditStart(getCurrentItem().datums[0])`); ok(!ev('dtMinNow()'), '修改時展開'); ev('dtSetField(950)'); ev('dtCommit()');
  ok(near(it.datums[0], 950) && DT.min === true, '改好也收回小條', it.datums[0]);
  ev('dtEnd()'); ok(!DT.on && DT.min === false, '關掉：清掉收起狀態');
  ev('dtStart()'); ok(DT.on && !ev('dtMinNow()') && /data-dt="new"/.test(ev('dtPanelHtml(getCurrentItem())')), '再打開是完整面板');
  ev('dtEnd()');
});
function near(d, v) { return d && Math.abs(Number(d.v) - v) < 0.5; }
sc('3) 電腦：只有使用者按「收起」才收，存好不會自己收', () => {
  ev("Object.defineProperty(PHONE_MQ, 'matches', { value: false, configurable: true, writable: true })");
  const it = setup(); ev("dtNew('y')"); ev('dtSetField(800)'); ev('dtCommit()');
  ok(it.datums.length === 1 && !DT.min, '電腦存好：面板照樣打開', DT.min);
  DT.min = true; ok(/dt-peek/.test(ev('dtPanelHtml(getCurrentItem())')), '按收起後：一條');
  DT.min = false; ok(/>收起</.test(ev('dtPanelHtml(getCurrentItem())')), '再展開：完整面板＋收起鈕');
  ev('dtEnd()');
});
sc('5) 審查修正：新增／修改中不出現「收起」、點了也不改狀態；手機雷射位置確定後收回小條', () => {
  ev("Object.defineProperty(PHONE_MQ, 'matches', { value: false, configurable: true, writable: true })");
  const it = setup(); ev("dtNew('y')");
  const h = ev('dtPanelHtml(getCurrentItem())'); ok(!/data-dt="min"/.test(h) && /data-dt="close"/.test(h), '新增中：標題列只有 ×', h.slice(0, 260));
  const L = (globalThis.__LS || []).find(x => x.ty === 'click' && /data-dt="min"/.test(String(x.fn)));
  const fakeBtn = { closest: (q) => q === '[data-dt="min"]' ? {} : null };
  DT.min = false; L.fn({ target: fakeBtn }); ok(DT.min === false, '新增中按收起：狀態不變（不會之後偷偷收起）', DT.min);
  ev('dtCancel()'); ok(!ev('dtMinNow()'), '取消後仍是展開');
  L.fn({ target: fakeBtn }); ok(DT.min === true && ev('dtMinNow()'), '沒在新增時按收起：收起', DT.min);
  ev('dtEnd()');
  ev("Object.defineProperty(PHONE_MQ, 'matches', { value: true, configurable: true, writable: true })");
  const it2 = setup(); ev("dtNew('y')"); ev('dtSetField(1000)'); ev('dtCommit()'); ok(DT.min === true, '手機存好：小條');
  DT.min = false; const d = it2.datums[0]; ev(`dtModeSet(getCurrentItem().datums[0], true)`);
  ok(DT.sub === 'laser', '切到雷射：等著放雷射位置', DT.sub);
  if (DT.sub === 'laser') { const o = ev('dtDefO(getCurrentItem(), getCurrentItem().datums[0])'); ev(`dtLaserCommit(${JSON.stringify(o)})`); }
  ok(DT.sub === 'idle' && (DT.sub !== 'idle' || DT.min === true || !d.laser), '雷射位置確定後：手機收回小條', { sub: DT.sub, min: DT.min, laser: d.laser });
  ev('dtEnd()');
});
sc('6) 手機小條：底排放得下就放在檢視列和座標軸中間，放不下才往上抬', () => {
  ok(/if \(W\.width - L - Rt >= 240\) \{ P\.style\.left = Math\.round\(L\) \+ 'px'; P\.style\.right = Math\.round\(Rt\) \+ 'px'; P\.style\.setProperty\('--dt-b', '8px'\); return; \}/.test(html), '底排優先');
});
sc('4) 收起鈕的點擊監聽存在、不影響原本的面板按鈕', () => {
  const LS = globalThis.__LS || [];
  const L = LS.filter(x => x.ty === 'click' && /data-dt="min"/.test(String(x.fn)));
  ok(L.length === 1, '有一個收起／展開的點擊監聽', L.length);
  ok(/dt-peek/.test(String(L[0]?.fn)), '點小條本身也能展開');
});
for (const [name, f] of scs) { try { await f(); } catch (e) { ok(false, name + ' 例外', String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } }
console.log(`t119Q pass ${P} fail ${F}`);
process.exit(0);
