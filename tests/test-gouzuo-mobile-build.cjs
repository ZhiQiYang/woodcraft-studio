const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const output = 'public/apps/gouzuo/mobile/index.html';
const build = 'scripts/build-gouzuo-mobile.mjs';
function run(cwd, ...args) {
  const { status, stderr } = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
  assert.equal(status, 0, stderr);
}

test('手機版原始碼與發布單檔同步，完整腳本可解析', () => run(root, build, '--check'));

test('手機版可從零產生、升版，拒絕覆蓋手改的單檔或漏掉新增的 JS', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'gz-build-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const local = f => path.join(cwd, f);
  const read = f => fs.readFileSync(local(f), 'utf8');
  const bump = 'scripts/bump-gouzuo-mobile.mjs', release = 'public/apps/gouzuo/mobile/release.json';
  for (const f of [build, bump, 'scripts/render-home.mjs', 'tools.json', release, 'src/gouzuo-mobile']) {
    fs.cpSync(path.join(root, f), local(f), { recursive: true });
  }
  run(cwd, build);
  assert.equal(read(output), fs.readFileSync(path.join(root, output), 'utf8').replaceAll('\r\n', '\n'));
  const old = JSON.parse(read(release)).version;
  run(cwd, bump, '999.99.99');
  run(cwd, build, '--check');
  assert.equal(JSON.parse(read(release)).previousVersion, old);
  assert.ok(read(output).includes("const APP_VERSION = '999.99.99'"));
  assert.ok(read('public/index.html').includes('手機新介面 v999.99.99'));

  const fail = (pattern, ...args) => {
    const { status, stderr } = spawnSync(process.execPath, args, { cwd, encoding: 'utf8' });
    assert.notEqual(status, 0);
    assert.match(stderr, pattern);
  };
  fs.appendFileSync(local(output), '<!-- manual -->');
  fail(/直接編輯/, bump, '999.99.100');
  assert.equal(JSON.parse(read(release)).version, '999.99.99');
  assert.ok(read(output).endsWith('<!-- manual -->'));
  fs.writeFileSync(local('src/gouzuo-mobile/unlisted.js'), '');
  fail(/sections.json/, build);
});
