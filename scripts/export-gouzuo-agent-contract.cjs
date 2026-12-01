'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function loadGouzuoNative(sourcePath) {
  const html = fs.readFileSync(sourcePath, 'utf8');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const end = scripts.findIndex(match => /id="gouzuo-command-core"/.test(match[1]));
  if (end < 2) throw new Error('找不到構作的原生命令模組。');
  const state = { console, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, Blob, btoa, crypto: crypto.webcrypto };
  state.window = state;
  vm.createContext(state);
  for (let i = 2; i <= end; i++) vm.runInContext(scripts[i][2], state, { filename: 'gouzuo-native-' + i });
  return state;
}

function renderAgentContract(sourcePath) {
  const state = loadGouzuoNative(sourcePath);
  return JSON.stringify(state.GouzuoCommand.agentContract(), null, 2) + '\n';
}

if (require.main === module) {
  const app = path.resolve(__dirname, '../public/apps/gouzuo');
  const generated = renderAgentContract(path.join(app, 'index.html'));
  const destination = path.join(app, 'agent-contract.json');
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(destination, 'utf8') !== generated) throw new Error('Agent 契約與實際應用不同步；請重新產生。');
    console.log('Agent 契約與原生命令一致。');
  } else {
    fs.writeFileSync(destination, generated);
    console.log('已由原生命令產生 agent-contract.json。');
  }
}

module.exports = { loadGouzuoNative, renderAgentContract };
