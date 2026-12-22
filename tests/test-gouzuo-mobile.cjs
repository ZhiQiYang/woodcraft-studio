'use strict';
// 構作手機介面（/apps/gouzuo/mobile/）與桌面版轉向規則的靜態檢查。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

const desktopDir = path.resolve(__dirname, '../public/apps/gouzuo');
const mobileDir = path.join(desktopDir, 'mobile');
const html = fs.readFileSync(path.join(mobileDir, 'index.html'), 'utf8');
const desktop = fs.readFileSync(path.join(desktopDir, 'index.html'), 'utf8');
const release = JSON.parse(fs.readFileSync(path.join(mobileDir, 'release.json'), 'utf8'));

test('手機介面的 release.json、版本常數與 meta 一致', () => {
  assert.match(release.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/);
  assert.ok(html.includes(`const APP_VERSION = '${release.version}', APP_UPDATED_AT = '${release.updatedAt}';`));
  assert.ok(html.includes(`<meta name="gouzuo-version" content="${release.version}">`));
  assert.ok(html.includes(`<meta name="gouzuo-updated-at" content="${release.updatedAt}">`));
  assert.ok(html.includes(`<title>構作 手機版 v${release.version}</title>`));
});

test('首頁清單同時標示完整版與手機介面版本', () => {
  const tools = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../tools.json'), 'utf8'));
  const entry = tools.find(t => t.id === 'gouzuo');
  const full = JSON.parse(fs.readFileSync(path.join(desktopDir, 'release.json'), 'utf8'));
  assert.equal(entry.url, '/apps/gouzuo/');
  assert.ok(entry.description.includes('v' + full.version));
  assert.ok(entry.description.endsWith('手機新介面 v' + release.version));
});

test('桌面版只在觸控小螢幕轉到手機介面，且可用 ?classic=1 留下', () => {
  const guard = desktop.match(/<script id="startup-guard">([\s\S]*?)<\/script>/)[1];
  const run = ({ coarse, w, h, search = '', stored = null }) => {
    const store = new Map(stored ? [['gz-classic', stored]] : []);
    const nav = [];
    const ctx = {
      location: { search, hash: '#a', replace: url => nav.push(url) },
      screen: { width: w, height: h },
      sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) },
      matchMedia: () => ({ matches: coarse }),
      document: { documentElement: { style: {} }, getElementById: () => ({}) },
      addEventListener() {}
    };
    ctx.window = ctx;
    vm.runInNewContext(guard, ctx);
    return { nav, store };
  };
  assert.deepEqual(run({ coarse: true, w: 390, h: 844 }).nav, ['./mobile/#a']);
  assert.deepEqual(run({ coarse: false, w: 1440, h: 900 }).nav, []);
  assert.deepEqual(run({ coarse: true, w: 820, h: 1180 }).nav, []);
  const stay = run({ coarse: true, w: 390, h: 844, search: '?classic=1' });
  assert.deepEqual(stay.nav, []);
  assert.equal(stay.store.get('gz-classic'), '1');
  assert.deepEqual(run({ coarse: true, w: 390, h: 844, stored: '1' }).nav, []);
});

test('手機介面選單可回完整版', () => {
  assert.ok(html.includes('href="../?classic=1"'));
  assert.doesNotMatch(html, /完整版[^\n]{0,60}(release-version|APP_VERSION|v\$\{)/, '「完整版」那顆鍵不寫手機版的版號');
});

test('常擺在一起的工具，圖示不一樣', () => {
  const icon = name => html.match(new RegExp(`['"(]*ic\\('(\\w+)'\\)\\}<span>${name}<`))?.[1] || html.match(new RegExp(`\\['(\\w+)', '${name}'`))?.[1];
  const names = ['更多', '用料', '冷氣包樑', '範本', '立面圖', '平面圖', '房間尺寸'].map(icon);
  assert.ok(names.every(Boolean), names.join());
  assert.equal(new Set(names).size, names.length, names.join());
  assert.match(html, /add\('menu', '全部工具'/); assert.ok(!names.includes('menu'));
});

test('手機介面是單檔應用：腳本可解析、不載入外部資源', () => {
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0], { filename: 'gouzuo-mobile.js' }));
  assert.doesNotMatch(html, /<(script|link|img)[^>]+(src|href)="https?:/);
});

test('底部固定工具列：復原、重做、三個視角鍵與工具盒', () => {
  const dock = html.match(/<nav id="dock"[\s\S]*?<\/nav>/);
  assert.ok(dock, '找不到底部工具列');
  for (const id of ['vUndo', 'vRedo', 'vMat', 'vHome', 'vAll', 'ball']) assert.ok(dock[0].includes(`id="${id}"`), id);
  assert.doesNotMatch(html, /add\('undo', '復原'/, '復原不再收在工具盒選單裡');
});

test('手機介面的設定鍵不與完整版共用', () => {
  for (const key of ['gz-orient', 'gz-ball-pos', 'gz-hint-bdir', 'gz-page', 'gz-plan', 'gz-plan-bak', 'gz-sec', 'gz-plan-prev', 'gz-plan-baks', 'gz-hint-line']) {
    assert.ok(html.includes(`'${key}'`));
    assert.ok(!desktop.includes(`'${key}'`));
  }
});
