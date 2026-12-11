'use strict';
// Read the same inline script the mobile app ships. Fixtures run the selected
// declarations in their own vm contexts and share only the source strings.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const file = process.env.GOUZUO_MOBILE_TEST_HTML || path.join(__dirname, '../public/apps/gouzuo/mobile/index.html');
const html = fs.readFileSync(file, 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
assert(script, 'missing mobile script in ' + file);

function section(from, to) {
  const start = script.indexOf(from), end = script.indexOf(to, start);
  assert(start >= 0 && end > start, 'missing mobile section: ' + from + ' ... ' + to);
  return script.slice(start, end);
}

function namedSection(name) {
  return section('/* ---------- ' + name + ' ---------- */', '/* ---------- ' + name + '結束 ---------- */');
}

// 保留起訖標記，讓外部提供的純計算片段與出貨區段接受一樣的檢查。
function calculation(name, file) {
  const start = '/* ---------- ' + name + ' ---------- */', end = '/* ---------- ' + name + '結束 ---------- */';
  const source = file ? fs.readFileSync(file, 'utf8') : section(start, end) + end;
  assert(source.startsWith(start) && source.includes(end), 'missing calculation: ' + name);
  return source;
}

// Ask the JS parser when a top-level declaration is complete, including
// multi-line callbacks, nested templates and braces inside strings.
const cache = new Map();
function extract(kind, name, optional = false) {
  const key = kind + ' ' + name;
  if (cache.has(key)) return cache.get(key);
  const match = new RegExp('^' + key + '\\b', 'm').exec(script);
  if (!match && optional) return '';
  assert(match, 'missing mobile declaration: ' + key);
  return complete(key, match.index, kind === 'function');
}

function statementAt(prefix) {
  if (cache.has(prefix)) return cache.get(prefix);
  const start = script.indexOf(prefix);
  assert(start >= 0, 'missing mobile statement: ' + prefix);
  return complete(prefix, start, false);
}

function complete(key, start, expression) {
  for (let end = script.indexOf('\n', start); ; end = script.indexOf('\n', end + 1)) {
    const code = script.slice(start, end < 0 ? undefined : end);
    try {
      new vm.Script(expression ? '(' + code + '\n)' : code);
      cache.set(key, code);
      return code;
    } catch (error) {
      if (!(error instanceof SyntaxError) || end < 0) throw error;
    }
  }
}

const shipped = name => extract('function', name);
const optionalFunction = name => extract('function', name, true);
const constant = name => extract('const', name);
const declaration = name => extract('(?:function|const|let)', name);
// Wall editing tests stub room statistics. Integration tests include the real totals.
function planGeometry(withStats = false) {
  return section('/* GZ-MOBILE:START plan-geometry', withStats ? '/* GZ-MOBILE:END plan-geometry' : '/* ---------- 房間之間：重疊、合計 ---------- */');
}

const padEvents = () => ["padEl.addEventListener('pointerdown',", "padEl.addEventListener('click',"].map(statementAt).join('\n');
module.exports = { html, script, section, namedSection, calculation, shipped, optionalFunction, constant, declaration, statementAt, planGeometry, padEvents };
