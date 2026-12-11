#!/usr/bin/env node
// 依原有初始化順序組回單檔。無模組載入器，離線開檔仍可使用。
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const src = 'src/gouzuo-mobile';
const out = 'public/apps/gouzuo/mobile/index.html';
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
const source = file => read(src + '/' + file).replace(/\n$/, '');
const digest = text => createHash('sha256').update(text).digest('hex');
const stamp = /<!-- Generated from src\/gouzuo-mobile\/ by scripts\/build-gouzuo-mobile.mjs sha256:([a-f0-9]{64}) -->\n/;

export function renderMobile(release) {
  const files = JSON.parse(source('sections.json'));
  const actual = readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js')).map(f => f.replaceAll('\\', '/'));
  if (JSON.stringify([...files].sort()) !== JSON.stringify(actual.sort())) {
    throw Error('sections.json 與原始碼不符，每個 JS 檔應列出一次');
  }
  const index = [];
  const parts = files.map(file => {
    const code = source(file), id = basename(file, '.js');
    const start = code.match(/^\/\* GZ-MOBILE:START ([\w-]+) — (.+?) \*\/\n/);
    if (start?.[1] !== id || !code.endsWith(`/* GZ-MOBILE:END ${id} */`)) {
      throw Error(file + ' 的起訖標記須與檔名一致');
    }
    index.push(` * ${id}: ${start[2]}`);
    return code;
  });
  const values = {
    VERSION: release.version, UPDATED_AT: release.updatedAt,
    FONTS: source('fonts.css'), STYLES: source('styles.css'),
    INDEX: index.join('\n'), SCRIPT: parts.join('\n\n')
  };
  const body = source('index.template.html').replace(/@@(\w+)@@/g, (_, name) => {
    if (!Object.hasOwn(values, name) || !values[name]) throw Error('未定義的欄位 ' + name);
    return values[name];
  }) + '\n';
  const script = body.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  if (!script?.includes(values.SCRIPT)) throw Error('手機版單檔缺少完整程式碼');
  new Script(script, { filename: out });
  return body.replace('<head>\n', `<head>\n<!-- Generated from src/gouzuo-mobile/ by scripts/build-gouzuo-mobile.mjs sha256:${digest(body)} -->\n`);
}

export function buildMobile({ check = false, release = JSON.parse(read('public/apps/gouzuo/mobile/release.json')) } = {}) {
  const html = renderMobile(release);
  const current = existsSync(out) ? read(out) : '';
  if (current === html) return;
  // 避免舊的工作流程直接改了發布檔後，被下一次產生檔案時清掉。
  if (current && current.match(stamp)?.[1] !== digest(current.replace(stamp, ''))) {
    throw Error(out + ' 有直接編輯的內容，請先將改動移回 ' + src + ' 並還原發布檔');
  }
  if (check) throw Error('手機版發布檔尚未同步，請執行 node scripts/build-gouzuo-mobile.mjs');
  writeFileSync(out, html);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildMobile({ check: process.argv.includes('--check') });
}
