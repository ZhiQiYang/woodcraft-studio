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

// Ask the JS parser when a top-level declaration is complete, including
// multi-line callbacks, nested templates and braces inside strings.
const cache = new Map();
function extract(kind, name, optional = false) {
  const key = kind + ' ' + name;
  if (cache.has(key)) return cache.get(key);
  const match = new RegExp('^' + key + '\\b', 'm').exec(script);
  if (!match && optional) return '';
  assert(match, 'missing mobile declaration: ' + key);
  for (let end = script.indexOf('\n', match.index); ; end = script.indexOf('\n', end + 1)) {
    const code = script.slice(match.index, end < 0 ? undefined : end);
    try {
      new vm.Script(kind === 'function' ? '(' + code + '\n)' : code);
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
module.exports = { html, script, section, namedSection, shipped, optionalFunction, constant, declaration };
