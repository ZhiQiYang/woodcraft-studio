#!/usr/bin/env node
'use strict';

/**
 * Focused mobile measurement-keypad browser regression check. Node built-ins
 * and an explicitly supplied Chromium executable; no app build or dependency.
 *
 * node scripts/check-gouzuo-measure-layout.cjs --browser /path/to/chromium \
 *   --output /tmp/gouzuo-measure-layout.json --screenshots /tmp/gouzuo-measure-shots
 *
 * Serves an instrumented in-memory copy, in its own temporary browser profile.
 * Only fixture setup/observations use the hook. All keypad and confirmation
 * interactions are browser-dispatched taps on the actual rendered controls.
 * Production sources, localStorage and public debug interfaces are untouched.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');
const ROOT = path.resolve(__dirname, '..');
const VIEWPORTS = [[390, 700], [320, 700], [320, 568], [844, 390]];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function options(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i].replace(/^--/, '');
    assert(['browser', 'output', 'screenshots'].includes(key) && argv[i + 1], 'Unknown/incomplete option: ' + argv[i]);
    args[key] = path.resolve(argv[++i]);
  }
  assert(args.browser, 'Pass --browser /absolute/path/to/chromium');
  fs.accessSync(args.browser, fs.constants.X_OK);
  // The repository requires an account-specific browser guard on Windows.
  // Do not launch there without that guarded runner.
  assert(process.platform !== 'win32', 'Use a Linux runner; Windows browser launches require the CLAUDE.md account guard.');
  if (args.screenshots) fs.mkdirSync(args.screenshots, { recursive: true });
  return args;
}

const HOOK = `
window.__measureLayoutQA = {
  async ready() {
    await document.fonts.ready;
    while (pBoot) await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  },
  async start() {
    await this.ready();
    pOutlineStart();
    pOutlineCommit([[0,0],[3000,0],[3000,1000],[1000,1000],[1000,3000],[0,3000]]);
    await this.ready();
  },
  state() {
    return { page, values: plan.rooms[0]?.measure?.values, undo: pU.length, redo: pR.length,
      selected: psel, keypad: ppad && { mode: ppad.mode, index: ppad.index, value: ppad.v },
      warning: bar.style.display === 'flex' ? bar.textContent : null };
  },
  layout() {
    const box = node => {
      const r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    };
    const shown = node => !!node && getComputedStyle(node).display !== 'none' && node.getBoundingClientRect().height > 0;
    const button = node => ({ text: node.textContent, key: node.dataset.qk || node.dataset.b,
      disabled: node.disabled, box: box(node), scrollWidth: node.scrollWidth, clientWidth: node.clientWidth });
    return {
      width: innerWidth, height: innerHeight, landscape: LS(), pad: box(padEl),
      buttons: [...padEl.querySelectorAll('button')].filter(shown).map(button),
      bar: shown(bar) ? { box: box(bar), buttons: [...bar.querySelectorAll('button')].map(button) } : null,
      dimensions: [...pov.querySelectorAll('.pl-dim-num')].filter(shown).map(node => ({
        wall: node.dataset.qc, text: node.textContent, box: box(node.querySelector('.pl-dim-value') || node)
      })), safe: pDimViewport(), scrollWidth: document.documentElement.scrollWidth
    };
  }
};
`;

function instrument() {
  const html = fs.readFileSync(path.join(ROOT, 'public/apps/gouzuo/mobile/index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, 'Expected the single app script');
  const source = scripts[0][1], end = source.lastIndexOf('})();');
  assert(end > 0 && !source.slice(end + 5).trim(), 'Cannot locate app IIFE end');
  const preload = '<script>localStorage.clear();localStorage.setItem("gz-page","plan");localStorage.setItem("gz-orient","auto");localStorage.setItem("gz-hint-line","1");</script>';
  return html.replace(scripts[0][0], preload + '<script>' + source.slice(0, end) + HOOK + source.slice(end) + '</script>');
}

class PipeCDP {
  constructor(executable, profile) {
    this.id = 0; this.pending = new Map(); this.events = new Map(); this.buffer = ''; this.stderr = '';
    const decoder = new StringDecoder('utf8');
    this.child = spawn(executable, ['--headless=new', '--remote-debugging-pipe', '--no-sandbox',
      '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update',
      '--disable-sync', '--disable-default-apps', '--disable-extensions', '--no-first-run',
      '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      '--user-data-dir=' + profile, '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank'],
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

const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.x, b.x) > 0.5 &&
  Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 0.5;
function checkLayout(layout, warning = false) {
  const inside = (b, outer) => b.x >= outer.x - 0.5 && b.y >= outer.y - 0.5 && b.right <= outer.right + 0.5 && b.bottom <= outer.bottom + 0.5;
  const screen = { x: 0, y: 0, right: layout.width, bottom: layout.height };
  assert.equal(layout.buttons.length, 15, 'All ten digits and five control keys must remain visible');
  for (const key of ['prev', 'next', 'undo', 'done', 'bk', ...'0123456789']) {
    const button = layout.buttons.find(b => b.key === key); assert(button, 'Missing key ' + key);
    assert(inside(button.box, screen) && inside(button.box, layout.pad), 'Key clipped: ' + key);
    assert(button.box.height >= 38 && button.box.width >= 40, 'Key too small: ' + key);
    assert(button.scrollWidth <= button.clientWidth, 'Key text overflow: ' + key);
  }
  for (let i = 0; i < layout.buttons.length; i++) for (let j = i + 1; j < layout.buttons.length; j++) {
    assert(!overlaps(layout.buttons[i].box, layout.buttons[j].box), 'Key overlap: ' + layout.buttons[i].key + '/' + layout.buttons[j].key);
  }
  assert(layout.scrollWidth <= layout.width, 'Document horizontal overflow');
  if (warning) {
    assert(layout.bar, 'Warning bar must be visible');
    assert(inside(layout.bar.box, screen), 'Warning bar is clipped');
    assert(!overlaps(layout.bar.box, layout.pad), 'Warning bar overlaps keypad');
    assert.deepEqual(layout.bar.buttons.map(b => b.text), ['確定', '重打']);
    for (const button of layout.bar.buttons) assert(inside(button.box, screen), 'Warning action is clipped');
  }
  assert.equal(layout.dimensions.length, 6, 'All six walls must have dimension labels');
  for (const dimension of layout.dimensions) {
    assert(inside(dimension.box, screen), 'Dimension clipped by screen: ' + dimension.wall);
    assert(!overlaps(dimension.box, layout.pad), 'Dimension hidden behind keypad: ' + dimension.wall);
    if (layout.bar) assert(!overlaps(dimension.box, layout.bar.box), 'Dimension hidden behind confirmation: ' + dimension.wall);
  }
  for (let i = 0; i < layout.dimensions.length; i++) for (let j = i + 1; j < layout.dimensions.length; j++) {
    assert(!overlaps(layout.dimensions[i].box, layout.dimensions[j].box), 'Dimension numbers overlap');
  }
}

async function main() {
  const args = options(process.argv.slice(2)), html = instrument();
  const report = { createdAt: new Date().toISOString(), viewports: VIEWPORTS, checks: [], failures: [] };
  const server = http.createServer((request, response) => {
    if (!request.url.startsWith('/measure')) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); response.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gouzuo-measure-qa-'));
  let browser;
  try {
    browser = new PipeCDP(args.browser, profile);
    report.browser = await browser.send('Browser.getVersion');
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId: session } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
    const errors = [];
    browser.on('Runtime.exceptionThrown', message => { if (message.sessionId === session) errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text); });
    await browser.send('Page.enable', {}, session); await browser.send('Runtime.enable', {}, session);
    await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 }, session);
    await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, session);
    const evaluate = expression => browser.evaluate(expression, session);
    const state = () => evaluate('window.__measureLayoutQA.state()');
    const ready = () => evaluate('window.__measureLayoutQA.ready()');
    async function tap(selector) {
      const point = await evaluate(`(() => { const node = document.querySelector(${JSON.stringify(selector)}); if (!node) throw Error('Missing tap target');
        const r = node.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      await browser.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...point, radiusX: 1, radiusY: 1, force: 1, id: 1 }] }, session);
      await browser.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }, session);
      await ready();
    }
    const key = q => tap('#ppad [data-qk="' + q + '"]');
    async function type(value) { for (const digit of String(value)) await key(digit); }
    async function capture(viewport, stage, warning = false) {
      const layout = await evaluate('window.__measureLayoutQA.layout()');
      report.checks.push({ viewport, stage, state: await state(), layout });
      if (args.screenshots) {
        const shot = await browser.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, session);
        fs.writeFileSync(path.join(args.screenshots, viewport.join('x') + '-' + stage + '.png'), Buffer.from(shot.data, 'base64'));
      }
      checkLayout(layout, warning);
    }
    for (const viewport of VIEWPORTS) {
      const [width, height] = viewport; errors.length = 0;
      process.stderr.write('Checking measurement keypad ' + viewport.join('x') + '\n');
      try {
        await browser.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true,
          screenWidth: width, screenHeight: height, screenOrientation: { type: width > height ? 'landscapePrimary' : 'portraitPrimary', angle: width > height ? 90 : 0 } }, session);
        await browser.send('Page.navigate', { url: origin + '/measure?viewport=' + viewport.join('x') + '#plan' }, session);
        const deadline = Date.now() + 30000;
        while (Date.now() < deadline) {
          try { if (await evaluate('document.readyState === "complete" && !!window.__measureLayoutQA')) break; } catch (error) { if (!/context|navigat/i.test(error.message)) throw error; }
          await pause(30);
        }
        await evaluate('window.__measureLayoutQA.start()');
        await capture(viewport, 'initial');
        assert.equal(await evaluate('document.querySelector("#ppad [data-qk=undo]").disabled'), true);
        await type(3000); await key('next');
        assert.equal((await state()).values[0], 3000); assert.equal((await state()).keypad.index, 1);
        assert.equal(await evaluate('document.querySelector("#ppad [data-qk=undo]").disabled'), false);
        await key('prev'); assert.equal((await state()).keypad.index, 0);
        await key('next'); assert.equal((await state()).keypad.index, 1);
        await tap('#pov .pl-dim-num[data-qc="w:4"]'); assert.equal((await state()).keypad.index, 4);
        await tap('#pov .pl-dim-num[data-qc="w:1"]'); assert.equal((await state()).keypad.index, 1);
        assert.equal((await state()).undo, 2, 'Navigation must not add history');
        await capture(viewport, 'entered');
        await type(30); await key('next');
        assert.match((await state()).warning, /這面只有 30 mm/);
        await capture(viewport, 'warning', true);
        await tap('#bar [data-b="1"]');
        assert.equal((await state()).keypad.value, ''); assert.equal((await state()).undo, 2);
        await type(200); await key('next'); await tap('#bar [data-b="0"]');
        assert.equal((await state()).values[1], 200); assert.equal((await state()).keypad.index, 2);
        assert.equal((await state()).undo, 3);
        await capture(viewport, 'confirmed');
        await key('undo'); assert.equal((await state()).keypad.index, 1); assert.equal((await state()).values[1], null);
        await capture(viewport, 'undo');
        await key('undo'); assert.equal((await state()).keypad.index, 0); assert.equal((await state()).undo, 1);
        assert.equal((await state()).redo, 2); assert.equal(await evaluate('document.querySelector("#ppad [data-qk=undo]").disabled'), true);
        await key('done'); assert.equal((await state()).keypad, null);
        assert.deepEqual(errors, [], 'Browser runtime errors');
      } catch (error) { report.failures.push({ viewport, error: error.stack }); }
    }
  } catch (error) { report.failures.push({ error: error.stack }); }
  finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve)); fs.rmSync(profile, { recursive: true, force: true });
  }
  report.pass = report.failures.length === 0;
  report.finishedAt = new Date().toISOString();
  const output = JSON.stringify(report, null, 2) + '\n';
  if (args.output) fs.writeFileSync(args.output, output); else process.stdout.write(output);
  process.stderr.write(JSON.stringify({ pass: report.pass, stages: report.checks.length, failures: report.failures,
    ...(args.output ? { output: args.output } : {}) }, null, 2) + '\n');
  if (!report.pass) process.exitCode = 1;
}
main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
