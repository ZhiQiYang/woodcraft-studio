'use strict';
// Claude 娘：工具格式、對話迴圈、金鑰。全部用假回覆，不連線。
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm');
const fs = require('node:fs'), path = require('node:path');
const { section, html } = require('./gouzuo-mobile-source.cjs');
const plain = v => JSON.parse(JSON.stringify(v));

function app(replies = []) {
  const store = new Map(), shown = [];
  const c = { console, setTimeout, Date, Math, JSON, Object, Number, URLSearchParams, Promise, location: { search: '?ai' }, LC: '#000', shown,
    localStorage: { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }, store,
    fmt: v => String(v), matOf: k => ({ name: k }), toast: t => shown.push(t), ic: () => '', toastEl: { style: { display: 'none' } } };
  vm.createContext(c);
  vm.runInContext(section('/* ---------- 助手的工具', '/* ---------- 助手的工具結束') + section('/* ---------- 助手的說明書', '/* ---------- 助手讀圖檔') + `
    const asMood = () => {}, asPaint = () => {}, asOpen = () => {}, asEnd = () => {}, asMark = () => {}, pquiet = () => {}, asSettings = () => shown.push('settings');
    asSig = () => 'same'; asKeep = () => ({ sig: 'same' }); asState = () => '{}'; AS.pace = 0;
    globalThis.api = { AS, AS_CMD, AS_TOOLS, AS_MANUAL, asValid, asRun, asParams, asSend, asGo, asStop, asKey, asKeySet, asErr, asCfg, ran: [] };
    for (const k in AS_CMD) AS_CMD[k].run = i => { api.ran.push([k, i]); if (i.id === 404) throw asNo('沒有 #404。'); if (api.onRun) api.onRun(); return 'ok ' + k; };`, c);
  const a = c.api; a.c = c; a.requests = [];
  a.AS.makeClient = () => ({ beta: { messages: { stream: q => { a.requests.push(plain(q)); const r = replies.shift(); return { on() {}, abort() {}, finalMessage: async () => { if (r instanceof Error) throw r; return r; } }; } } } });
  return a;
}
const use = (id, name, input) => ({ type: 'tool_use', id, name, input }), text = t => ({ type: 'text', text: t });

test('每支工具的格式完整，參數驗得出來，說明句不會出錯', () => {
  const a = app(); assert.ok(a.AS_TOOLS.length >= 20);
  for (const t of plain(a.AS_TOOLS)) {
    assert.match(t.name, /^[a-z_]+$/); assert.ok(t.description.length > 8, t.name); const s = t.input_schema;
    assert.equal(s.additionalProperties, false); for (const k of s.required) assert.ok(s.properties[k], t.name + ' ' + k);
    for (const k in s.properties) assert.doesNotMatch(k, /!/);
    const fill = p => p.enum ? p.enum[0] : { number: 5, integer: 5, string: 'A', boolean: true }[p.type] ?? [];
    const input = Object.fromEntries(s.required.map(k => [k, fill(s.properties[k])]));
    assert.equal(a.asValid(s, input), '', t.name); assert.ok(a.AS_CMD[t.name].say(input), t.name + ' 要說得出在做什麼');
  }
});

test('參數不對時不動圖，把原因交回去', async () => {
  const a = app();
  for (const [name, input, why] of [['place_material', { material: 'steel', x: 1, y: 1 }, /只能是/], ['place_material', { material: 'stud', x: '1', y: 1 }, /x 要是數字/], ['place_material', { material: 'stud', x: 1 }, /缺少 y/],
    ['repeat_item', { id: 1.5, direction: 'up' }, /整數/], ['undo', { all: true }, /沒有 all/], ['draw_room', { points: [[0, 'a']] }, /數字/], ['toString', {}, /沒有這支工具/], ['look', null, /物件/]]) {
    const r = await a.asRun(name, input); assert.equal(r.ok, false, name); assert.match(r.text, why);
  }
  assert.equal(a.ran.length, 0);
});

test('請求內容：預設模型、沒有備援模型，說明書和工具每次一樣，圖的資料不放進說明書', () => {
  const a = app(), q = plain(a.asParams(a.asCfg().model, [])), r = plain(a.asParams(a.asCfg().model, [{ role: 'user', content: 'x' }]));
  assert.equal(q.model, 'claude-sonnet-5-5'); assert.deepEqual(q.thinking, { type: 'adaptive', display: 'updates' }); assert.equal(q.output_config.effort, 'medium');
  for (const k of ['fallbacks', 'temperature', 'tool_choice']) assert.equal(k in q, false, k);
  assert.deepEqual([q.system, q.tools], [r.system, r.tools]); assert.doesNotMatch(a.AS_MANUAL, /圖上目前的資料】\n\{/);
});

test('一輪輪做：結果一次交回、做不到的標錯誤、對話只往後加', async () => {
  const a = app([
    { stop_reason: 'tool_use', content: [{ type: 'thinking', thinking: '先畫房間', signature: 's' }, use('1', 'place_material', { material: 'stud', x: 0, y: 0 }), use('2', 'edit_item', { id: 404 })], usage: { input_tokens: 1e6, output_tokens: 1e5 } },
    { stop_reason: 'tool_use', content: [use('3', 'look', {})] }, { stop_reason: 'end_turn', content: [text('做好了。')] }]);
  assert.equal(await a.asSend('放一支'), true); assert.equal(a.requests.length, 3);
  for (let i = 1; i < 3; i++) assert.deepEqual(a.requests[i].messages.slice(0, a.requests[i - 1].messages.length), a.requests[i - 1].messages);
  const back = a.requests[1].messages.at(-1); assert.equal(back.role, 'user'); assert.deepEqual(back.content.map(c => [c.tool_use_id, !!c.is_error]), [['1', false], ['2', true]]);
  assert.equal(a.requests[1].messages[1].content[0].signature, 's'); assert.equal(a.AS.steps, 1); assert.equal(a.AS.busy, false); assert.ok(Math.abs(a.AS.usd - 3) < 1e-9);
  assert.deepEqual(plain(a.AS.log.map(q => q.who)), ['me', 'note', 'step', 'step', 'step', 'ai']);
});

test('按停止：正在做的做完，後面的不做，每一步都有回報，之後可以接著做', async () => {
  const a = app([{ stop_reason: 'tool_use', content: [use('1', 'look', {}), use('2', 'undo', {}), use('3', 'undo', {})] }, { stop_reason: 'end_turn', content: [text('好')] }]);
  a.onRun = () => { a.AS.sentAt = 0; a.asStop(); }; await a.asSend('做'); assert.equal(a.ran.length, 1); assert.equal(a.AS.more, true); assert.equal(a.AS.log.at(-1).text, '停下來了。');
  const r = plain(a.AS.msgs.at(-1)); assert.deepEqual(r.content.map(c => [c.tool_use_id, !!c.is_error]), [['1', false], ['2', true], ['3', true]]);
  a.onRun = null; await a.asGo(); assert.equal(a.requests.length, 2); assert.deepEqual(a.requests[1].messages.at(-1), r);
});

test('沒寫完的回覆不執行、不留在對話裡；拒答後要開新對話；斷線可以接著做', async () => {
  for (const stop of ['max_tokens', 'schema_enforcement_failed']) { const a = app([{ stop_reason: stop, content: [use('1', 'undo', {})] }]); await a.asSend('做'); assert.equal(a.ran.length, 0); assert.equal(a.AS.msgs.length, 1); assert.equal(a.AS.more, true); }
  const no = app([{ stop_reason: 'refusal', content: [] }]); await no.asSend('做'); assert.equal(no.AS.dead, true); assert.equal(await no.asSend('再來'), false); assert.equal(no.requests.length, 1);
  const cut = app([new Error('斷線')]); await cut.asSend('做'); assert.equal(cut.AS.busy, false); assert.equal(cut.AS.more, true); assert.match(cut.AS.log.at(-1).text, /斷線/);
});

test('一直做不完會停下來問，不會無限花錢', async () => {
  const a = app(Array.from({ length: 60 }, (_, i) => ({ stop_reason: 'tool_use', content: [use('t' + i, 'look', {})] }))); await a.asSend('做'); assert.equal(a.requests.length, 40); assert.equal(a.AS.more, true); assert.match(a.AS.log.at(-1).text, /接著做/);
});

test('金鑰：沒勾就只留在記憶體，不進對話；沒有金鑰先開設定、不送出', async () => {
  const a = app(); a.asKeySet('sk-ant-test-123456', false); assert.equal(a.asKey(), 'sk-ant-test-123456'); assert.equal(a.c.store.size, 0);
  a.asKeySet('sk-ant-test-123456', true); assert.equal(a.c.store.get('work_item_editor_ai_key'), 'sk-ant-test-123456'); a.asKeySet('', false); assert.equal(a.c.store.size, 0);
  a.AS.makeClient = null; assert.equal(await a.asSend('做'), false); assert.deepEqual(plain(a.c.shown), ['settings']); assert.equal(a.AS.msgs.length, 0);
});

test('頭像另外放一檔，不塞進單檔；公開檔案裡沒有金鑰', () => {
  const file = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/assistant-claude.json'), 'utf8'), pics = JSON.parse(file);
  for (const k of ['idle', 'think', 'reply', 'done', 'error']) assert.match(pics[k], /^UklGR/); assert.ok(!html.includes(pics.idle.slice(0, 200)));
  assert.doesNotMatch(html, /sk-ant-[A-Za-z0-9]{8,}/);
});
