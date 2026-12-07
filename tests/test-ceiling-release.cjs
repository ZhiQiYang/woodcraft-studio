'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');

test('天花板鋪板頁面、機器可讀版本與發布紀錄一致，更新時間使用台灣時間', () => {
  const directory = path.join(__dirname, '../public/apps/ceiling-layout');
  const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
  const release = JSON.parse(fs.readFileSync(path.join(directory, 'release.json'), 'utf8'));
  assert.equal(release.app, 'ceiling-layout');
  assert.match(release.version, /^\d+\.\d+\.\d+$/);
  assert.match(release.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/);
  assert.ok(Number.isFinite(Date.parse(release.updatedAt)));
  assert.equal(html.match(/<meta name="ceiling-layout-version" content="([^"]+)"/)[1], release.version);
  assert.equal(html.match(/<meta name="ceiling-layout-updated-at" content="([^"]+)"/)[1], release.updatedAt);
  const footer = html.match(/<footer class="release">([\s\S]*?)<\/footer>/)[1];
  assert.ok(footer.includes('天花板鋪板 v' + release.version));
  assert.ok(footer.includes('更新 ' + release.updatedAt.slice(0, 19).replace('T', ' ') + '（台灣時間）'));
});
