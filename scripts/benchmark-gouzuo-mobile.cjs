#!/usr/bin/env node
'use strict';

/**
 * Gouzuo mobile before/after benchmark; Node built-ins and a Chromium executable.
 *
 * node scripts/benchmark-gouzuo-mobile.cjs --before HEAD --after worktree \
 *   --browser /absolute/path/to/chrome-headless-shell --samples 20 --output /tmp/gouzuo-benchmark.json
 *
 * This starts its own browser/profile and serves instrumented copies in memory.
 * It does not change the app, use an existing browser, add npm dependencies, or
 * write fixtures to the checkout. Only the explicitly requested JSON is saved.
 * Each sample is a fresh document, with five warmed redraws before a measured
 * batch (section: 5 redraws; plan: 25). A separate script around the app measures parsing,
 * compilation and synchronous startup, excluding network and font loading.
 * Redraw includes app rendering and forced style/layout; painting is separately
 * checked with screenshots after the DOM settles. CPU throttling is fixed at 4x.
 * Before fitting/warmup, the app's own relayout runs once outside timing so a
 * late resize cannot decide whether the hidden plan keypad has row styles.
 * A same-source control is interleaved with both versions on every run. Each
 * metric allows its measured control noise plus five percentage points.
 */

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn, spawnSync, execFileSync } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');

const ROOT = path.resolve(__dirname, '..');
const APP = 'public/apps/gouzuo/mobile/index.html';
const CPU_RATE = 4;
const WARM_REDRAWS = 5;
const WARM_LOADS = 5;
const VIEWPORTS = [[390, 700], [320, 700], [844, 390]];
const BASE_LIMIT_PERCENT = 5;
const REDRAW_ITERATIONS = { sec: 5, plan: 25 };
const LABELS = ['before', 'after', 'control'];
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

function sampleCount(value) {
  if (!Number.isInteger(value) || value < 20 || value % 2) throw Error('Sample count must be an even integer of at least 20');
  return value;
}

// Every block is symmetric in time; rotate the outer/middle/inner positions.
function sampleOrder(block) {
  if (!Number.isInteger(block) || block < 0) throw Error('Invalid sample block');
  const first = LABELS.map((_, i) => LABELS[(i + block) % LABELS.length]);
  return first.concat([...first].reverse());
}

function options(argv) {
  const args = { samples: 20 };
  const allowed = new Set(['before', 'after', 'browser', 'samples', 'output']);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--help') {
      process.stdout.write('Usage: node scripts/benchmark-gouzuo-mobile.cjs --before <git-ref> --after <git-ref|worktree> --browser <executable> [--samples 20] [--output <json>]\n');
      process.exit(0);
    }
    const key = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || !allowed.has(key) || !argv[i + 1]) throw Error('Unknown or incomplete option: ' + argv[i]);
    args[key] = argv[++i];
  }
  for (const key of ['before', 'after', 'browser']) if (!args[key]) throw Error('Missing --' + key);
  args.samples = sampleCount(Number(args.samples));
  args.browser = path.resolve(args.browser);
  fs.accessSync(args.browser, fs.constants.X_OK);
  if (args.output) args.output = path.resolve(args.output);
  return args;
}

function source(ref) {
  let commit = null;
  let html;
  if (ref === 'worktree') html = fs.readFileSync(path.join(ROOT, APP), 'utf8');
  else {
    commit = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', ref + '^{commit}'], { cwd: ROOT, encoding: 'utf8' }).trim();
    html = execFileSync('git', ['show', commit + ':' + APP], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  }
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  if (scripts.length !== 1 || !scripts[0][1].includes('window.__gzPlan')) throw Error('Expected one inline Gouzuo app script: ' + ref);
  const script = scripts[0][1];
  // Node's bundled parser is used in a child process so this script needs no
  // package install and does not enable internal modules for the browser driver.
  const count = spawnSync(process.execPath, ['--expose-internals', '-e', `
    const fs = require('node:fs');
    const acorn = require('internal/deps/acorn/acorn/dist/acorn');
    const root = acorn.parse(fs.readFileSync(0, 'utf8'), { ecmaVersion: 'latest' });
    const counts = { FunctionDeclaration: 0, FunctionExpression: 0, ArrowFunctionExpression: 0 };
    const stack = [root];
    while (stack.length) {
      const value = stack.pop();
      if (!value || typeof value !== 'object') continue;
      if (Object.hasOwn(counts, value.type)) counts[value.type]++;
      for (const child of Object.values(value)) {
        if (Array.isArray(child)) stack.push(...child);
        else if (child && typeof child === 'object') stack.push(child);
      }
    }
    process.stdout.write(JSON.stringify({ parser: 'Acorn ' + acorn.version, counts,
      total: Object.values(counts).reduce((a, b) => a + b, 0) }));
  `], { input: script, encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
  if (count.status !== 0) throw Error('Function metrics require a Node release exposing bundled Acorn: ' + count.stderr);
  const functions = JSON.parse(count.stdout);
  const lines = html.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  return {
    html, script, scriptTag: scripts[0][0],
    metadata: {
      ref, commit, sha256: sha256(html), version: /const APP_VERSION\s*=\s*'([^']+)'/.exec(script)?.[1] || null,
      bytes: Buffer.byteLength(html), lines: lines.length,
      linesOver200Characters: lines.filter(line => Array.from(line).length > 200).length,
      functions: functions.total, functionKinds: functions.counts, parser: functions.parser,
    },
  };
}

function fixtures() {
  const items = [];
  for (let row = 0; row < 10; row++) for (let col = 0; col < 20; col++) {
    const id = row * 20 + col + 1, kind = id % 5;
    const k = ['studV', 'studH', 'cal', 'ply', 'core'][kind];
    const stud = kind < 2;
    const item = {
      id, k, stud, x: 200 + col * 420, y: 200 + row * 480,
      w: stud ? kind ? 33 : 27 : 240,
      h: stud ? kind ? 27 : 33 : [0, 0, 6, 9, 17][kind], fixed: false,
    };
    if (!stud) Object.assign(item, { spec: '36', edge: 'long' });
    if (id % 9 === 0) item.depth = { mode: 'range', start: 100, end: 2500 };
    if (id % 17 === 0) item.depth = { mode: 'repeat', start: 0, end: 3600, spacing: 600, size: item.h };
    items.push(item);
  }
  const section = {
    v: 1, rev: 1, savedAt: 1700000000000, H: 6000, RW: 9000, items,
    lines: [{ id: 201, pts: [[150, 5500], [8700, 5500]] }, { id: 202, pts: [[100, 100], [100, 5600], [8500, 5600]] }],
    nextId: 203, depth: 3600,
  };
  const rooms = [];
  for (let i = 0; i < 10; i++) {
    const ox = i % 5 * 7200, oy = Math.floor(i / 5) * 5400;
    const pts = i % 2 ? [[0, 0], [6000, 0], [6000, 2500], [3500, 2500], [3500, 4000], [0, 4000]]
      : [[0, 0], [6000, 0], [6000, 4000], [0, 4000]];
    rooms.push({ id: i + 1, name: '房間 ' + (i + 1), closed: true,
      pts: pts.map(([x, y]) => [x + ox, y + oy]), t: pts.map(() => 120), ops: [] });
  }
  return { section, plan: { v: 1, rev: 1, savedAt: 1700000000000, T: 120, nextId: 11, rooms } };
}

// These helpers also run in the instrumented browser page. Keep them independent
// of Node and app internals so their observable behavior can be tested directly.
function measureRedrawBatch(redraw, iterations, now = () => performance.now()) {
  if (!Number.isInteger(iterations) || iterations < 2) throw Error('A redraw batch needs at least two iterations');
  const start = now();
  let layout;
  for (let i = 0; i < iterations; i++) layout = redraw();
  const totalMs = now() - start;
  if (!Number.isFinite(totalMs) || totalMs <= 0) throw Error('Invalid redraw batch timing');
  return { totalMs, iterations, averageMs: totalMs / iterations, layout };
}

function readSettledDOM(root, mode) {
  let ready = true, reason = 'DOM keeps changing';
  if (mode === 'plan') {
    const scale = root.querySelector('.pl-scale'), sum = root.querySelector('.pl-sum');
    if (!scale || !sum) { ready = false; reason = 'Plan fixture is missing .pl-scale or .pl-sum'; }
    else {
      const expected = (sum.offsetHeight + 6) + 'px', actual = scale.style.getPropertyValue('--sb').trim();
      ready = actual === expected;
      if (!ready) reason = 'Plan scale --sb has not settled: ' + actual + ', expected ' + expected;
    }
  }
  return { dom: root.outerHTML, ready, reason };
}

function waitForStableDOM(read, {
  timeoutMs = 5000, requestFrame = requestAnimationFrame, cancelFrame = cancelAnimationFrame,
  setTimer = setTimeout, clearTimer = clearTimeout,
} = {}) {
  return new Promise((resolve, reject) => {
    let frame = null, timer = null, finished = false, previous, stable = 0, frames = 0;
    let reason = 'No animation frame received';
    const finish = error => {
      if (finished) return;
      finished = true;
      if (frame !== null) cancelFrame(frame);
      if (timer !== null) clearTimer(timer);
      error ? reject(error) : resolve({ frames, stableFrames: stable });
    };
    const tick = () => {
      frame = null;
      if (finished) return;
      try {
        const current = read();
        if (!current || typeof current.dom !== 'string') throw Error('Invalid DOM snapshot');
        frames++;
        stable = current.ready && current.dom === previous ? stable + 1 : 0;
        previous = current.dom;
        reason = current.ready ? 'DOM keeps changing' : current.reason;
        if (stable >= 2) return finish();
        frame = requestFrame(tick);
      } catch (error) { finish(error); }
    };
    // One real timer covers the whole wait, including a suspended rAF stream.
    timer = setTimer(() => finish(Error('DOM did not settle within ' + timeoutMs + ' ms: ' + reason)), timeoutMs);
    frame = requestFrame(tick);
  });
}

// This string is injected INSIDE the app IIFE, only in the HTTP response. It
// neither changes window.__gz / window.__gzPlan nor modifies the saved sources.
const HOOK = `
const __gzMeasureRedrawBatch = ${measureRedrawBatch.toString()};
const __gzReadSettledDOM = ${readSettledDOM.toString()};
const __gzWaitForStableDOM = ${waitForStableDOM.toString()};
window.__gzBenchmark = {
  async prepare() {
    await this.settle();
    // First plan entry skips pRelayout(), but a late resize calls padRows()
    // even while #ppad is hidden. Use the app's real layout once so both event
    // orders converge; keep the entire resulting DOM in the signature.
    relayout();
    if (page === 'plan') pfitAll(false); else fitAll(false);
    await this.settle();
    for (let i = 0; i < ${WARM_REDRAWS}; i++) this.redraw();
    await this.settle();
  },
  redraw() {
    if (page === 'plan') prender(); else render();
    const rect = (page === 'plan' ? pov : ov).getBoundingClientRect();
    const height = document.body.offsetHeight;
    return [rect.width, rect.height, height];
  },
  redrawBatch() {
    return __gzMeasureRedrawBatch(() => this.redraw(), page === 'plan' ? ${REDRAW_ITERATIONS.plan} : ${REDRAW_ITERATIONS.sec});
  },
  settle() {
    return __gzWaitForStableDOM(() => {
      const snapshot = __gzReadSettledDOM(app, page);
      if (document.fonts.status !== 'loaded' || typeof pBoot !== 'undefined' && pBoot) {
        snapshot.ready = false; snapshot.reason = 'App boot or fonts have not finished';
      }
      return snapshot;
    });
  },
  signature(visual) {
    const api = object => Object.keys(object).sort().map(key => {
      const d = Object.getOwnPropertyDescriptor(object, key);
      return { key, get: !!d.get, set: !!d.set, enumerable: d.enumerable,
        configurable: d.configurable, type: d.get ? 'getter' : typeof d.value,
        arity: typeof d.value === 'function' ? d.value.length : null };
    });
    const normalized = value => String(value).split(APP_VERSION).join('__APP_VERSION__');
    const styleNames = ['display', 'position', 'visibility', 'opacity', 'color', 'backgroundColor',
      'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'textAlign',
      'padding', 'margin', 'border', 'borderRadius', 'boxShadow', 'transform', 'overflow',
      'fill', 'stroke', 'strokeWidth', 'pointerEvents'];
    const geometry = visual ? [app, ...app.querySelectorAll('*')].map(node => {
      const r = node.getBoundingClientRect(), style = getComputedStyle(node);
      return [node.tagName, [r.x, r.y, r.width, r.height], styleNames.map(name => style[name])];
    }) : null;
    return { page, counts: { items: items.length, lines: lines.length, rooms: plan.rooms.length },
      data: JSON.stringify({ H, RW: env.RW, items, lines, nextId, sdDepth, plan }),
      dom: normalized(app.outerHTML),
      svg: normalized([...app.querySelectorAll('svg')].map(node => node.outerHTML).join('\\n')),
      debug: JSON.stringify({ gz: api(window.__gz), plan: api(window.__gzPlan) }),
      geometry: geometry && JSON.stringify(geometry) };
  }
};
`;

function instrument(src, fixture, mode) {
  const end = src.script.lastIndexOf('})();');
  if (end < 0 || src.script.slice(end + 5).trim()) throw Error('Cannot locate the final app IIFE boundary');
  const injected = src.script.slice(0, end) + HOOK + src.script.slice(end);
  const preload = {
    'gz-sec': JSON.stringify(fixture.section), 'gz-plan': JSON.stringify(fixture.plan),
    'gz-page': mode, 'gz-orient': 'auto', 'gz-hint-line': '1',
  };
  const before = `<script>
    localStorage.clear();
    for (const [key, value] of Object.entries(${JSON.stringify(preload).replace(/</g, '\\u003c')})) localStorage.setItem(key, value);
    window.__gzBenchmarkRun = new URL(location.href).searchParams.get('run');
    window.__gzBenchmarkStart = performance.now();
  </script>`;
  const after = '<script>window.__gzBenchmarkLoadMs = performance.now() - window.__gzBenchmarkStart;</script>';
  return src.html.replace(src.scriptTag, () => before + '<script>' + injected + '</script>' + after);
}

class PipeCDP {
  constructor(executable, profile) {
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.stderr = '';
    this.buffer = '';
    this.decoder = new StringDecoder('utf8');
    this.child = spawn(executable, [
      '--headless=new', '--remote-debugging-pipe', '--no-sandbox', '--disable-dev-shm-usage',
      '--disable-background-networking', '--disable-component-update', '--disable-sync',
      '--disable-default-apps', '--disable-extensions', '--no-first-run', '--no-default-browser-check',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding',
      '--force-color-profile=srgb', '--user-data-dir=' + profile,
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', 'about:blank',
    ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
    this.child.stderr.on('data', chunk => { this.stderr = (this.stderr + chunk).slice(-12000); });
    this.child.on('error', error => this.fail(error));
    this.child.on('exit', (code, signal) => this.fail(Error('Browser exited: ' + code + '/' + signal + '\n' + this.stderr)));
    this.child.stdio[4].on('data', chunk => {
      this.buffer += this.decoder.write(chunk);
      let end;
      while ((end = this.buffer.indexOf('\0')) >= 0) {
        const data = this.buffer.slice(0, end);
        this.buffer = this.buffer.slice(end + 1);
        if (!data) continue;
        const message = JSON.parse(data);
        if (message.id) {
          const pending = this.pending.get(message.id);
          if (!pending) continue;
          clearTimeout(pending.timer);
          this.pending.delete(message.id);
          if (message.error) pending.reject(Error(pending.method + ': ' + JSON.stringify(message.error)));
          else pending.resolve(message.result);
        } else for (const listener of this.listeners.get(message.method) || []) listener(message);
      }
    });
  }

  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(listener);
  }

  fail(error) {
    for (const entry of this.pending.values()) { clearTimeout(entry.timer); entry.reject(error); }
    this.pending.clear();
  }

  send(method, params = {}, sessionId) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(id); reject(Error('CDP timed out: ' + method)); }, 60000);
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
    if (this.child.exitCode === null && this.child.signalCode === null) {
      await Promise.race([new Promise(resolve => this.child.once('exit', resolve)), pause(2000)]);
    }
    if (this.child.exitCode === null && this.child.signalCode === null) this.child.kill('SIGKILL');
  }
}

function signature(raw) {
  if (raw.counts.items !== 200 || raw.counts.lines !== 2 || raw.counts.rooms !== 10) {
    throw Error('The app did not load the complete benchmark fixture: ' + JSON.stringify(raw.counts));
  }
  return {
    page: raw.page, counts: raw.counts,
    data: sha256(raw.data), dom: sha256(raw.dom), svg: sha256(raw.svg), debug: sha256(raw.debug),
    ...(raw.geometry ? { geometry: sha256(raw.geometry) } : {}),
  };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b), middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function timing(before, after, control, field, expectedSamples = before.length) {
  sampleCount(expectedSamples);
  const groups = { before, after, control };
  const medians = {};
  for (const [label, rows] of Object.entries(groups)) {
    if (!Array.isArray(rows) || rows.length !== expectedSamples) throw Error(label + ' has incomplete ' + field + ' samples');
    const values = rows.map(row => row && row[field]);
    if (values.some(value => !Number.isFinite(value) || value <= 0)) throw Error(label + ' has invalid ' + field + ' timing');
    medians[label] = median(values);
  }
  const ma = medians.before, mb = medians.after, mc = medians.control;
  const ratio = mb / ma, controlRatio = mc / ma;
  if (!Number.isFinite(ratio) || !Number.isFinite(controlRatio)) throw Error('Invalid timing ratio for ' + field);
  const controlChangePercent = (controlRatio - 1) * 100, noisePercent = Math.abs(controlChangePercent);
  const limitPercent = noisePercent + BASE_LIMIT_PERCENT, limitRatio = 1 + limitPercent / 100;
  return { beforeMedianMs: ma, afterMedianMs: mb, controlMedianMs: mc,
    samplesPerLabel: expectedSamples, ratio, changePercent: (ratio - 1) * 100,
    controlRatio, controlChangePercent, noisePercent, baseLimitPercent: BASE_LIMIT_PERCENT,
    limitPercent, limitRatio, pass: ratio <= limitRatio };
}

function signatureDifferences(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

function differenceExcerpt(before, after) {
  if (typeof before !== 'string' || typeof after !== 'string') return null;
  let offset = 0;
  while (offset < Math.min(before.length, after.length) && before[offset] === after[offset]) offset++;
  return { offset, beforeLength: before.length, afterLength: after.length,
    before: before.slice(Math.max(0, offset - 60), offset + 180),
    after: after.slice(Math.max(0, offset - 60), offset + 180) };
}

async function main() {
  const args = options(process.argv.slice(2));
  const versions = { before: source(args.before), after: source(args.after) };
  versions.control = versions.before; // The control is the exact same source, not another ref lookup.
  const fixture = fixtures();
  const responses = new Map();
  for (const [label, src] of Object.entries(versions)) for (const mode of ['sec', 'plan']) {
    responses.set('/' + label + '/' + mode + '/index.html', instrument(src, fixture, mode));
  }
  const report = {
    schema: 2, createdAt: new Date().toISOString(),
    methodology: {
      samplesPerPageAndVersion: args.samples, viewport: VIEWPORTS[0], validationViewports: VIEWPORTS,
      cpuThrottlingRate: CPU_RATE, warmupLoadsPerPageAndVersion: WARM_LOADS,
      warmupRedrawsPerLoad: WARM_REDRAWS, redrawIterationsPerSample: REDRAW_ITERATIONS,
      order: 'B A C C A B; A C B B C A; C B A A B C (B=before, A=after, C=control); repeat',
      control: 'The before source object is reused exactly. Every block interleaves all three labels.',
      load: 'Separate scripts bracket parse/compile/synchronous app initialization; network and fonts excluded. Fresh document, warm browser process.',
      redraw: 'Time the whole fixed batch, forcing style/layout after every render()/prender(), then divide by iterations. DOM settling and painting checks are outside the timed batch.',
      fonts: 'Wait for loaded fonts, completed plan boot and stable DOM before fitting and measurement.',
      layout: 'After initial boot/font/DOM settling, call the app\'s relayout() once before fitting and warmup, outside load/redraw timing. This initializes hidden plan keypad rows through the same path as resize; later same-size resize/orientation events are idempotent. No fixture CSS is hard-coded or stripped.',
      signatures: 'Complete app.outerHTML must stay unchanged across two consecutive frame intervals. Plan scale --sb must equal .pl-sum height + 6. One 5-second timer bounds each wait, even without animation frames. No nodes are excluded. Data/DOM/SVG/debug checked on every sample; geometry/screenshots checked at all three viewports. Only APP_VERSION text normalized.',
      lineCounting: 'Unicode code points per line; terminal empty line excluded.',
      baseLimitPercent: BASE_LIMIT_PERCENT,
      performanceRule: 'Candidate percent change <= abs(controlMedian / beforeMedian - 1) * 100 + 5 percentage points, independently per page/metric. Signature failures are unconditional.',
    },
    environment: { node: process.version, platform: process.platform, arch: process.arch,
      os: os.type() + ' ' + os.release(), cpuModel: os.cpus()[0]?.model, logicalCpus: os.cpus().length,
      browserExecutable: args.browser },
    fixtures: { sha256: sha256(JSON.stringify(fixture)), sectionMaterials: 200, sectionLines: 2,
      planRooms: 10, roomShapes: { rectangle: 5, L: 5 }, data: fixture },
    sources: Object.fromEntries(Object.entries(versions).map(([key, src]) => [key, src.metadata])),
    samples: { sec: { before: [], after: [], control: [] }, plan: { before: [], after: [], control: [] } },
    validations: [], signatureMismatches: [], failures: [],
  };
  const server = http.createServer((request, response) => {
    const html = responses.get(new URL(request.url, 'http://127.0.0.1').pathname);
    if (!html) { response.writeHead(404); response.end(); return; }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gouzuo-benchmark-'));
  let browser;
  try {
    browser = new PipeCDP(args.browser, profile);
    report.environment.browser = await browser.send('Browser.getVersion');
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
    const session = sessionId;
    const errors = [];
    browser.on('Runtime.exceptionThrown', message => {
      if (message.sessionId === session) errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    });
    browser.on('Fetch.requestPaused', message => {
      const { requestId, request } = message.params;
      const allowed = request.url.startsWith(origin + '/');
      if (!allowed) errors.push('Unexpected network request: ' + request.url);
      browser.send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest', allowed ? { requestId }
        : { requestId, errorReason: 'BlockedByClient' }, message.sessionId).catch(error => errors.push(error.message));
    });
    await browser.send('Page.enable', {}, session);
    await browser.send('Runtime.enable', {}, session);
    await browser.send('Network.enable', {}, session);
    await browser.send('Network.setCacheDisabled', { cacheDisabled: true }, session);
    await browser.send('Fetch.enable', { patterns: [{ urlPattern: 'http*' }] }, session);
    await browser.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE }, session);
    await browser.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 }, session);
    await browser.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, session);
    let serial = 0;

    async function load(label, mode, viewport, visual = false) {
      errors.length = 0;
      const [width, height] = viewport;
      await browser.send('Emulation.setDeviceMetricsOverride', {
        width, height, deviceScaleFactor: 1, mobile: true, screenWidth: width, screenHeight: height,
        screenOrientation: { type: width > height ? 'landscapePrimary' : 'portraitPrimary', angle: width > height ? 90 : 0 },
      }, session);
      const run = String(++serial);
      const navigation = await browser.send('Page.navigate', {
        url: origin + '/' + label + '/' + mode + '/index.html?run=' + run + '#' + mode,
      }, session);
      if (navigation.errorText) throw Error('Navigation failed: ' + navigation.errorText);
      const deadline = Date.now() + 45000;
      let ready = false;
      while (Date.now() < deadline) {
        try {
          ready = await browser.evaluate('window.__gzBenchmarkRun === ' + JSON.stringify(run)
            + ' && document.readyState === "complete" && !!window.__gzBenchmark && Number.isFinite(window.__gzBenchmarkLoadMs)', session);
        } catch (error) {
          if (!/context|Cannot find|navigat/i.test(error.message)) throw error;
        }
        if (ready) break;
        await pause(30);
      }
      if (!ready) throw Error('App did not finish booting: ' + errors.join('\n'));
      await browser.evaluate('window.__gzBenchmark.prepare()', session);
      const measured = await browser.evaluate(`(async () => {
        const draw = window.__gzBenchmark.redrawBatch();
        await window.__gzBenchmark.settle();
        return { loadMs: window.__gzBenchmarkLoadMs, redrawMs: draw.averageMs,
          redrawTotalMs: draw.totalMs, redrawIterations: draw.iterations, layout: draw.layout,
          signature: window.__gzBenchmark.signature(${visual}) };
      })()`, session);
      if (errors.length) throw Error('Browser error: ' + errors.join('\n'));
      if (![measured.loadMs, measured.redrawMs, measured.redrawTotalMs].every(value => Number.isFinite(value) && value > 0)) {
        throw Error('Invalid measured timing');
      }
      const fingerprint = signature(measured.signature);
      if (fingerprint.page !== mode) throw Error('Wrong page loaded: ' + fingerprint.page);
      if (visual) {
        const shot = await browser.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, session);
        fingerprint.screenshot = sha256(Buffer.from(shot.data, 'base64'));
      }
      return { sample: run, loadMs: measured.loadMs, redrawMs: measured.redrawMs,
        redrawTotalMs: measured.redrawTotalMs, redrawIterations: measured.redrawIterations,
        layout: measured.layout, signature: fingerprint, rawSignature: measured.signature };
    }

    for (const mode of ['sec', 'plan']) {
      process.stderr.write('Warming ' + mode + ': ' + WARM_LOADS + ' loads per label (including same-source control)\n');
      for (let i = 0; i < WARM_LOADS; i++) {
        const order = sampleOrder(i).slice(0, LABELS.length);
        for (const label of order) await load(label, mode, VIEWPORTS[0]);
      }
      let reference;
      for (let block = 0; block < args.samples / 2; block++) {
        for (const label of sampleOrder(block)) {
          const { rawSignature, ...row } = await load(label, mode, VIEWPORTS[0]);
          if (!reference) reference = { row, rawSignature };
          const changes = signatureDifferences(reference.row.signature, row.signature);
          if (changes.length) {
            report.failures.push(mode + ': ' + label + ' sample ' + row.sample + ' ' + changes.join('/') + ' signature differs');
            // A short first-difference excerpt identifies timing-dependent nodes
            // without storing the complete DOM for every sample in the report.
            report.signatureMismatches.push({ page: mode, label, sample: row.sample,
              referenceSample: reference.row.sample, differences: changes,
              excerpts: Object.fromEntries(changes.map(key => [key, differenceExcerpt(reference.rawSignature[key], rawSignature[key])])) });
          }
          report.samples[mode][label].push(row);
        }
        process.stderr.write('Measured ' + mode + ': ' + (block + 1) * 2 + '/' + args.samples + ' per label\n');
      }
    }

    for (const viewport of VIEWPORTS) for (const mode of ['sec', 'plan']) {
      process.stderr.write('Validating ' + mode + ' ' + viewport.join('x') + '\n');
      const before = await load('before', mode, viewport, true);
      const after = await load('after', mode, viewport, true);
      const changes = signatureDifferences(before.signature, after.signature);
      report.validations.push({ viewport, page: mode, before: before.signature, after: after.signature,
        differences: changes, pass: changes.length === 0 });
      if (changes.length) report.failures.push(mode + ' ' + viewport.join('x') + ': ' + changes.join(', ') + ' differs');
    }
    report.performance = {};
    for (const mode of ['sec', 'plan']) {
      report.performance[mode] = {};
      for (const field of ['loadMs', 'redrawMs']) {
        const result = timing(report.samples[mode].before, report.samples[mode].after, report.samples[mode].control, field, args.samples);
        report.performance[mode][field] = result;
        if (!result.pass) report.failures.push(mode + ' ' + field + ': ' + result.changePercent.toFixed(2)
          + '% exceeds control noise ' + result.noisePercent.toFixed(2) + '% + 5 percentage points (' + result.limitPercent.toFixed(2) + '%)');
      }
    }
  } catch (error) {
    report.error = error.stack;
    report.failures.push(error.message);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
  report.pass = report.failures.length === 0;
  report.finishedAt = new Date().toISOString();
  const output = JSON.stringify(report, null, 2) + '\n';
  if (args.output) fs.writeFileSync(args.output, output);
  else process.stdout.write(output);
  process.stderr.write(JSON.stringify({ pass: report.pass, performance: report.performance, failures: report.failures,
    ...(args.output ? { output: args.output } : {}) }, null, 2) + '\n');
  if (!report.pass) process.exitCode = 1;
}

module.exports = { options, sampleCount, sampleOrder, timing, measureRedrawBatch, readSettledDOM,
  waitForStableDOM, signature, signatureDifferences, differenceExcerpt, HOOK, instrument, source, fixtures, PipeCDP };
if (require.main === module) main().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
