#!/usr/bin/env node
// 構作手機版升版：node scripts/bump-gouzuo-mobile.mjs 2.16.3
// 只改手機版的版號與時間（台灣時區）：mobile/release.json、mobile/index.html 的 title／meta／APP_VERSION、
// tools.json 的「手機新介面 vX」，再重新產生首頁。完整版（/apps/gouzuo/）的版號照 CLAUDE.md 第 3 節另外改。
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const next = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(next || '')) throw Error('用法：node scripts/bump-gouzuo-mobile.mjs <新版號，例如 2.16.3>');
const relPath = 'public/apps/gouzuo/mobile/release.json', appPath = 'public/apps/gouzuo/mobile/index.html';
const rel = JSON.parse(readFileSync(relPath, 'utf8')), old = rel.version, oldAt = rel.updatedAt;
if (old === next) throw Error(`已經是 ${next}`);
const p2 = n => String(n).padStart(2, '0'), t = new Date(Date.now() + 8 * 3600e3);
const now = `${t.getUTCFullYear()}-${p2(t.getUTCMonth() + 1)}-${p2(t.getUTCDate())}T${p2(t.getUTCHours())}:${p2(t.getUTCMinutes())}:${p2(t.getUTCSeconds())}+08:00`;

const swap = (text, pairs, file) => pairs.reduce((s, [a, b]) => {
  const n = s.split(a).length - 1; if (n !== 1) throw Error(`${file}：「${a}」出現 ${n} 次，應該剛好 1 次`); return s.replace(a, b);
}, text);

writeFileSync(relPath, swap(readFileSync(relPath, 'utf8'), [
  [`"version": "${old}"`, `"version": "${next}"`], [`"updatedAt": "${oldAt}"`, `"updatedAt": "${now}"`],
  [`"previousVersion": "${rel.previousVersion}"`, `"previousVersion": "${old}"`]], relPath));

const app = swap(readFileSync(appPath, 'utf8'), [
  [`<title>構作 手機版 v${old}</title>`, `<title>構作 手機版 v${next}</title>`],
  [`<meta name="gouzuo-version" content="${old}">`, `<meta name="gouzuo-version" content="${next}">`],
  [`<meta name="gouzuo-updated-at" content="${oldAt}">`, `<meta name="gouzuo-updated-at" content="${now}">`],
  [`const APP_VERSION = '${old}', APP_UPDATED_AT = '${oldAt}';`, `const APP_VERSION = '${next}', APP_UPDATED_AT = '${now}';`]], appPath);
if (app.includes(old)) throw Error(`${appPath} 裡還有舊版號 ${old}`);
writeFileSync(appPath, app);

writeFileSync('tools.json', swap(readFileSync('tools.json', 'utf8'), [[`手機新介面 v${old}`, `手機新介面 v${next}`]], 'tools.json'));
execFileSync(process.execPath, ['scripts/render-home.mjs'], { stdio: 'inherit' });
console.log(`${old} -> ${next}  ${now}`);
