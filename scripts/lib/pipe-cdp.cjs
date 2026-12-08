'use strict';

/**
 * Minimal Chrome DevTools Protocol client over --remote-debugging-pipe.
 * Node built-ins only; shared by the browser checks in scripts/.
 * By default the browser can only reach 127.0.0.1. Pass { network: true }
 * to check a deployed URL.
 */
const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

class PipeCDP {
  constructor(executable, profile, { network = false } = {}) {
    this.id = 0; this.pending = new Map(); this.events = new Map(); this.buffer = ''; this.stderr = '';
    const decoder = new StringDecoder('utf8');
    this.child = spawn(executable, ['--headless=new', '--remote-debugging-pipe', '--no-sandbox',
      '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update',
      '--disable-sync', '--disable-default-apps', '--disable-extensions', '--no-first-run',
      '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      '--user-data-dir=' + profile, ...(network ? [] : ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']), 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
    this.child.stderr.on('data', b => { this.stderr = (this.stderr + b).slice(-6000); });
    const fail = error => { for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(error); } this.pending.clear(); };
    this.child.on('error', fail);
    this.child.on('exit', (code, signal) => fail(Error('Browser exited: ' + code + '/' + signal + '\n' + this.stderr)));
    this.child.stdio[4].on('data', b => {
      this.buffer += decoder.write(b);
      let end;
      while ((end = this.buffer.indexOf('\0')) >= 0) {
        const data = this.buffer.slice(0, end); this.buffer = this.buffer.slice(end + 1); if (!data) continue;
        const message = JSON.parse(data), pending = this.pending.get(message.id);
        if (pending) {
          clearTimeout(pending.timer); this.pending.delete(message.id);
          message.error ? pending.reject(Error(pending.method + ': ' + JSON.stringify(message.error))) : pending.resolve(message.result);
        } else for (const callback of this.events.get(message.method) || []) callback(message);
      }
    });
  }
  on(event, callback) { if (!this.events.has(event)) this.events.set(event, []); this.events.get(event).push(callback); }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(Error('CDP timeout: ' + method)); }, 45000);
      this.pending.set(id, { method, resolve, reject, timer });
      this.child.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
    });
  }
  async evaluate(expression, session) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, session);
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  async close() {
    try { await this.send('Browser.close'); } catch (_) {}
    if (this.child.exitCode === null && this.child.signalCode === null) await Promise.race([new Promise(resolve => this.child.once('exit', resolve)), pause(2000)]);
    if (this.child.exitCode === null && this.child.signalCode === null) this.child.kill('SIGKILL');
  }
}

module.exports = { PipeCDP, pause };
