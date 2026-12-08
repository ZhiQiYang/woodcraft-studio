'use strict';

// Execute the actual mobile library and section validators. Storage is the only
// adapter: no DOM, drawing history, or in-memory template cache is involved.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, '../public/apps/gouzuo/mobile/index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const begin = script.indexOf('/* ---------- 我的範本資料 ---------- */');
const end = script.indexOf('/* ---------- 我的範本資料結束 ---------- */', begin);
assert(begin > 0 && end > begin, 'mobile template library block exists');
const block = script.slice(begin, end);
function shipped(name) {
  const match = new RegExp('^function ' + name + '\\b', 'm').exec(script);
  assert(match, 'shipped function ' + name);
  for (let end = script.indexOf('\n', match.index); end >= 0; end = script.indexOf('\n', end + 1)) {
    const source = script.slice(match.index, end); try { new vm.Script(source); return source; } catch (_) {}
  }
  throw Error('cannot extract ' + name);
}
const plain = value => JSON.parse(JSON.stringify(value));
function section(extra = {}) {
  return {
    H: 2800, RW: 3600, nextId: 3,
    items: [{ id: 1, k: 'cal', x: 100, y: 90, w: 600, h: 9, stud: false, fixed: false, edge: 'long' }],
    lines: [{ id: 2, pts: [[0, 60], [3600, 60]], note: '完成面' }],
    ...extra,
  };
}
function entry(id, name, extra = {}) {
  return { id, name, createdAt: 100, updatedAt: 200, section: section(), ...extra };
}
const bundle = (...entries) => ({ v: 1, rev: 3, entries });
function fixture(storage = new Map()) {
  const writes = [], control = { now: 1000, readError: false, writeError: null, beforeRead: null, uuid: 0 };
  const context = vm.createContext({
    console, Date: { now: () => control.now }, crypto: { randomUUID: () => `uuid-${++control.uuid}` },
    localStorage: {
      getItem(key) {
        if (control.readError) throw Error('disabled');
        if (control.beforeRead) control.beforeRead(key);
        return storage.get(key) ?? null;
      },
      setItem(key, value) {
        if (control.writeError) throw control.writeError;
        storage.set(key, value); writes.push({ key, value });
      },
    },
    pnum: value => typeof value === 'number' && Number.isFinite(value),
    pinR: (value, cap) => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= cap,
    matOf: key => ['cal', 'studV', 'studH', 'ply'].includes(key) ? { key } : null,
    SPECS: { '48': { long: 2440, short: 1220 }, '36': { long: 1830, short: 915 } },
  });
  vm.runInContext(['sdRangeError', 'sdRepeatError', 'sdStoredSetting', 'scheck'].map(shipped).join('\n') + '\n' + block, context);
  const call = (name, ...args) => {
    context.inputArgs = args;
    return plain(vm.runInContext(`${name}(...inputArgs)`, context));
  };
  return { context, storage, writes, control, call, store: () => JSON.parse(storage.get('gz-tpls')) };
}

test('saving clones materials, finish lines, dimensions, and both depth settings without source references', () => {
  const f = fixture(), source = section({ depth: 4500, templateId: 'old-source', sourceTemplateId: 'old-source' });
  source.items[0].depth = { mode: 'repeat', start: 0, end: 4000, spacing: 600, size: 27 };
  const before = plain(source), saved = f.call('mtSave', '  我的中文範本  ', source);
  assert.equal(saved.ok, true); assert.equal(saved.changed, true); assert.equal(saved.entry.name, '我的中文範本');
  assert.equal(saved.entry.createdAt, 1000); assert.equal(saved.entry.updatedAt, 1000);
  assert.deepEqual(source, before, 'the validator must not mutate the live drawing');
  const expected = plain(source); delete expected.templateId; delete expected.sourceTemplateId;
  assert.deepEqual(saved.entry.section, expected); assert.deepEqual(f.store().entries[0].section, expected);
  source.items[0].w = 999; source.lines[0].pts[0][0] = 999; saved.entry.section.items[0].w = 999;
  assert.deepEqual(f.call('mtRead').store.entries[0].section, expected);
  assert.equal(f.store().v, 1); assert.equal(f.store().rev, 1); assert.equal(f.writes.length, 1);
});

test('names normalize Unicode and whitespace, preserve Chinese and markup as data, and use unique default numbers', () => {
  const f = fixture();
  assert.equal(f.call('mtNextName'), '範本 1');
  f.call('mtSave', '範本 1', section()); f.call('mtSave', '範本 3', section());
  assert.equal(f.call('mtNextName'), '範本 2');
  const saved = f.call('mtSave', '  <b>木作 & 矽酸鈣板</b>\u0065\u0301  ', section());
  assert.equal(saved.entry.name, '<b>木作 & 矽酸鈣板</b>é');
  const conflict = f.call('mtSave', '<b>木作 & 矽酸鈣板</b>é', section());
  assert.equal(conflict.ok, false); assert.equal(conflict.conflict.id, saved.entry.id);
  assert.equal(f.call('mtSave', '\n  ', section()).ok, false);
  assert.equal(f.call('mtSave', 123, section()).ok, false);
});

test('duplicate names require a decision; overwrite preserves identity and creation time, copy allocates identity', () => {
  const f = fixture(), first = f.call('mtSave', '客廳', section()), raw = f.storage.get('gz-tpls');
  const duplicate = f.call('mtSave', '客廳', section({ H: 3200 }));
  assert.equal(duplicate.ok, false); assert.equal(duplicate.conflict.id, first.entry.id); assert.equal(f.storage.get('gz-tpls'), raw);
  const overwritten = f.call('mtSave', '客廳', section({ H: 3200 }), { overwriteId: first.entry.id, expectedUpdatedAt: first.entry.updatedAt });
  assert.equal(overwritten.ok, true); assert.equal(overwritten.entry.id, first.entry.id); assert.equal(overwritten.entry.createdAt, 1000);
  assert.equal(overwritten.entry.updatedAt, 1001, 'timestamps must advance even within one millisecond'); assert.equal(overwritten.entry.section.H, 3200);
  const second = f.call('mtSave', '客廳', section(), { keepBoth: true, overwriteId: first.entry.id });
  const third = f.call('mtSave', '客廳', section(), { keepBoth: true });
  assert.equal(second.entry.name, '客廳（2）'); assert.equal(third.entry.name, '客廳（3）');
  assert.notEqual(second.entry.id, first.entry.id); assert.equal(f.store().entries.length, 3);
});

test('overwrite targets its exact ID and cannot silently replace another existing name or recreate a deleted entry', () => {
  const f = fixture(), a = f.call('mtSave', 'A', section()).entry, b = f.call('mtSave', 'B', section()).entry;
  const raw = f.storage.get('gz-tpls');
  const clash = f.call('mtSave', 'B', section(), { overwriteId: a.id });
  assert.equal(clash.ok, false); assert.equal(clash.conflict.id, b.id); assert.equal(f.storage.get('gz-tpls'), raw);
  assert.equal(f.call('mtSave', 'C', section(), { overwriteId: 'removed' }).ok, false); assert.equal(f.storage.get('gz-tpls'), raw);
});

test('rename preserves the entire scene and creation time, rejects duplicate names, and is a no-op for the current name', () => {
  const f = fixture(), saved = f.call('mtSave', '天花', section()).entry;
  const renamed = f.call('mtRename', saved.id, '  天花板  ', { expectedUpdatedAt: saved.updatedAt });
  assert.equal(renamed.ok, true); assert.equal(renamed.entry.name, '天花板'); assert.equal(renamed.entry.createdAt, saved.createdAt);
  assert.equal(renamed.entry.updatedAt, 1001); assert.deepEqual(renamed.entry.section, saved.section);
  const writes = f.writes.length, unchanged = f.call('mtRename', saved.id, '天花板');
  assert.equal(unchanged.changed, false); assert.equal(f.writes.length, writes);
  const other = f.call('mtSave', '牆面', section()).entry, raw = f.storage.get('gz-tpls');
  assert.equal(f.call('mtRename', saved.id, '牆面').conflict.id, other.id); assert.equal(f.storage.get('gz-tpls'), raw);
});

test('delete and restore recover exact section data without drawing history and restore is idempotent', () => {
  const f = fixture(), saved = f.call('mtSave', '完整', section({ depth: 3600 })).entry;
  const deleted = f.call('mtDelete', saved.id, { expectedUpdatedAt: saved.updatedAt });
  assert.equal(deleted.ok, true); assert.deepEqual(deleted.entry, saved); assert.equal(f.store().entries.length, 0);
  const restored = f.call('mtRestore', deleted.entry);
  assert.equal(restored.ok, true); assert.deepEqual(restored.entry, saved); assert.deepEqual(f.store().entries, [saved]);
  const writes = f.writes.length, again = f.call('mtRestore', deleted.entry);
  assert.equal(again.changed, false); assert.equal(f.writes.length, writes);
});

test('delete undo preserves concurrent additions, resolving both ID and name collisions without overwriting', () => {
  const f = fixture(), saved = f.call('mtSave', '角材', section()).entry;
  f.call('mtDelete', saved.id);
  const replacement = entry(saved.id, '角材', { section: section({ H: 3300 }), createdAt: 1100, updatedAt: 1100 });
  f.storage.set('gz-tpls', JSON.stringify(bundle(replacement)));
  const restored = f.call('mtRestore', saved);
  assert.equal(restored.ok, true); assert.notEqual(restored.entry.id, saved.id); assert.equal(restored.entry.name, '角材（2）');
  assert.deepEqual(restored.entry.section, saved.section); assert.deepEqual(f.store().entries[0], replacement);
  assert.equal(f.store().entries.length, 2);
});

test('two open tabs reread the latest library on every read, save, rename and delete', () => {
  const storage = new Map(), a = fixture(storage), b = fixture(storage);
  assert.equal(a.call('mtRead').store.entries.length, 0);
  const first = b.call('mtSave', '別頁新增', section()).entry;
  assert.deepEqual(a.call('mtRead').store.entries, [first]);
  const second = a.call('mtSave', '本頁新增', section()).entry;
  assert.equal(b.call('mtRead').store.entries.length, 2);
  assert.equal(b.call('mtRename', first.id, '別頁改名').ok, true);
  assert.equal(a.call('mtDelete', second.id).ok, true);
  assert.equal(b.call('mtRead').store.entries[0].name, '別頁改名');
  assert.equal(b.call('mtRead').store.entries.length, 1);
});

test('stale overwrite, rename and delete decisions cannot discard another tab’s newer edit', () => {
  const storage = new Map(), a = fixture(storage), b = fixture(storage), saved = a.call('mtSave', '原本', section()).entry;
  b.call('mtRename', saved.id, '新名稱'); const raw = storage.get('gz-tpls');
  const overwrite = a.call('mtSave', '原本', section(), { overwriteId: saved.id, expectedUpdatedAt: saved.updatedAt });
  const rename = a.call('mtRename', saved.id, '又改名', { expectedUpdatedAt: saved.updatedAt });
  const deletion = a.call('mtDelete', saved.id, { expectedUpdatedAt: saved.updatedAt });
  for (const result of [overwrite, rename, deletion]) { assert.equal(result.ok, false); assert.equal(result.conflict.name, '新名稱'); }
  assert.equal(storage.get('gz-tpls'), raw);
});

test('a final read catches a storage update between preparing and committing a change', () => {
  const f = fixture(), saved = f.call('mtSave', '原本', section()).entry;
  const concurrent = bundle(saved, entry('concurrent', '剛剛新增'));
  let reads = 0;
  f.control.beforeRead = () => { if (++reads === 2) f.storage.set('gz-tpls', JSON.stringify(concurrent)); };
  const result = f.call('mtRename', saved.id, '新名稱');
  assert.equal(result.ok, false); assert.match(result.error, /另一個分頁/); assert.deepEqual(f.store(), concurrent);
});

test('quota and generic write failures are explicit and leave the previously stored library untouched', () => {
  const f = fixture(), saved = f.call('mtSave', '保留', section()).entry, raw = f.storage.get('gz-tpls');
  f.control.writeError = Object.assign(Error('full'), { name: 'QuotaExceededError' });
  for (const [method, args] of [
    ['mtSave', ['新增', section()]], ['mtRename', [saved.id, '改名']], ['mtDelete', [saved.id]],
    ['mtRestore', [entry('other', '復原')]], ['mtMerge', [bundle(entry('imported', '匯入')), 'copy']],
  ]) { const result = f.call(method, ...args); assert.equal(result.ok, false); assert.match(result.error, /空間不足/); assert.equal(f.storage.get('gz-tpls'), raw); }
  f.control.writeError = Error('disabled'); assert.match(f.call('mtSave', '新增', section()).error, /沒有存成功/);
  assert.equal(f.storage.get('gz-tpls'), raw); assert.equal(f.writes.length, 1);
});

test('unreadable, corrupt and unsupported stores are read-only instead of being replaced with an empty library', () => {
  for (const raw of ['{bad', 'null', JSON.stringify({ v: 2, rev: 10, entries: [] }), JSON.stringify({ v: 1, entries: 'wrong' })]) {
    const f = fixture(); f.storage.set('gz-tpls', raw);
    assert.equal(f.call('mtRead').ok, false); assert.equal(f.call('mtSave', '不可覆蓋', section()).ok, false);
    assert.equal(f.call('mtMerge', bundle(entry('imported', '匯入')), 'copy').ok, false);
    assert.equal(f.storage.get('gz-tpls'), raw); assert.equal(f.writes.length, 0);
  }
  const f = fixture(); f.control.readError = true;
  assert.match(f.call('mtRead').error, /讀不到/); assert.equal(f.call('mtSave', '新增', section()).ok, false); assert.equal(f.writes.length, 0);
});

test('normalization rejects corrupt sections instead of silently dropping or repairing scene content', () => {
  const corrupt = [
    section({ H: 2 }), section({ RW: 0 }), section({ depth: 0 }), section({ items: null }), section({ lines: null }), section({ nextId: 1 }),
    section({ items: [{ id: 1, k: 'missing', x: 0, y: 0, w: 20, h: 20 }] }),
    section({ items: [{ ...section().items[0], spec: 'missing' }] }),
    section({ items: [{ ...section().items[0], edge: 'invalid' }] }),
    section({ items: [{ ...section().items[0], fixed: 'yes' }] }),
    section({ items: [{ ...section().items[0], depth: { mode: 'range', start: 0, end: -1 } }] }),
    section({ lines: [{ id: 1, pts: [[0, 0], [1, 0]] }] }),
    section({ lines: [{ id: 2, pts: [[0, 0], ['bad', 0]] }] }),
  ];
  const f = fixture();
  for (const badSection of corrupt) {
    const input = bundle(entry('bad', '壞資料', { section: badSection })), before = plain(input);
    assert.equal(f.call('mtNormalize', input).ok, false); assert.deepEqual(input, before);
    assert.equal(f.call('mtMerge', input, 'copy').ok, false);
  }
  assert.equal(f.writes.length, 0);
});

test('normalization validates library identities, dates, revision and name uniqueness', () => {
  const f = fixture(), invalid = [
    { ...bundle(), rev: -1 }, { ...bundle(), rev: 0.5 }, { ...bundle(), v: 0 },
    bundle(entry('', 'A')), bundle(entry('one', '')), bundle(entry('one', 'A', { createdAt: -1 })),
    bundle(entry('one', 'A', { updatedAt: 99 })), bundle(entry('one', 'A'), entry('one', 'B')),
    bundle(entry('one', 'é'), entry('two', ' e\u0301 ')),
  ];
  for (const value of invalid) assert.equal(f.call('mtNormalize', value).ok, false);
  const valid = f.call('mtNormalize', { v: 1, entries: [entry('__proto__', '<範本>')] });
  assert.equal(valid.ok, true); assert.equal(valid.store.rev, 0); assert.equal(valid.store.entries[0].id, '__proto__');
});

test('linked narrow widths, out-of-room materials, custom depths and finish-only templates remain lossless', () => {
  const f = fixture(), narrow = section({ RW: 100, depth: 3000 });
  narrow.items[0].depth = { mode: 'range', start: 500, end: 5000 };
  narrow.items[0].x = 10000;
  const saved = f.call('mtSave', '超出房間仍保留', narrow);
  assert.equal(saved.ok, true); assert.deepEqual(saved.entry.section, narrow);
  assert.equal(f.call('mtSave', '只有完成面', section({ items: [] })).ok, true);
  assert.equal(f.call('mtSave', '空的', section({ items: [], lines: [] })).ok, false);
});

test('merge preflight reports all name conflicts and never writes before the decision', () => {
  const f = fixture(); f.call('mtSave', 'A', section()); f.call('mtSave', 'B', section());
  const raw = f.storage.get('gz-tpls'), writes = f.writes.length;
  const result = f.call('mtMerge', bundle(entry('a-in', 'A'), entry('b-in', 'B'), entry('c-in', 'C')));
  assert.equal(result.ok, false); assert.deepEqual(result.conflicts.map(c => c.name), ['A', 'B']);
  assert.equal(result.conflicts[0].incoming.id, 'a-in'); assert.equal(result.conflicts[0].existing.name, 'A');
  assert.equal(f.storage.get('gz-tpls'), raw); assert.equal(f.writes.length, writes);
});

test('overwrite merge updates matching destination IDs atomically and retains unrelated entries', () => {
  const f = fixture(), a = f.call('mtSave', 'A', section()).entry, untouched = f.call('mtSave', '保留', section()).entry;
  const source = bundle(entry('incoming-a', 'A', { section: section({ H: 3100, depth: 4000 }) }), entry('incoming-b', 'B'));
  const before = plain(source), writes = f.writes.length, result = f.call('mtMerge', source, 'overwrite');
  assert.equal(result.ok, true); assert.equal(result.idMap['incoming-a'], a.id); assert.equal(result.idMap['incoming-b'], 'incoming-b');
  assert.equal(f.writes.length, writes + 1); assert.equal(f.store().entries.length, 3);
  assert.deepEqual(f.store().entries.find(e => e.id === untouched.id), untouched);
  const overwritten = f.store().entries.find(e => e.id === a.id);
  assert.equal(overwritten.createdAt, a.createdAt); assert.equal(overwritten.updatedAt, 1001); assert.equal(overwritten.section.H, 3100);
  assert.deepEqual(source, before);
});

test('copy merge suffixes names, repairs colliding IDs and returns the mapping for imported drawing origins', () => {
  const f = fixture(), saved = f.call('mtSave', 'A', section()).entry;
  const source = bundle(entry(saved.id, 'A'), entry('__proto__', 'B'));
  const result = f.call('mtMerge', source, 'copy');
  assert.equal(result.ok, true); assert.notEqual(result.idMap[saved.id], saved.id); assert.equal(result.idMap.__proto__, '__proto__');
  assert.deepEqual(f.store().entries[0], saved); assert.equal(f.store().entries[1].name, 'A（2）');
  assert.equal(f.store().entries[2].name, 'B');
  assert.equal(new Set(f.store().entries.map(e => e.id)).size, 3);
});

test('merge rereads concurrent additions, preserves imported dates and makes empty merges a no-op', () => {
  const storage = new Map(), a = fixture(storage), b = fixture(storage);
  const imported = bundle(entry('incoming', '原有'));
  assert.equal(a.call('mtRead').store.entries.length, 0);
  const concurrent = b.call('mtSave', '其他頁', section()).entry;
  const result = a.call('mtMerge', imported);
  assert.equal(result.ok, true); assert.equal(result.idMap.incoming, 'incoming');
  assert.deepEqual(a.store().entries, [concurrent, imported.entries[0]]);
  const raw = storage.get('gz-tpls'), writes = a.writes.length;
  const empty = a.call('mtMerge', bundle()); assert.equal(empty.ok, true); assert.equal(empty.changed, false);
  assert.deepEqual(empty.idMap, {}); assert.equal(storage.get('gz-tpls'), raw); assert.equal(a.writes.length, writes);
});
