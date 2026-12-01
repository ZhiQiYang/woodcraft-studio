'use strict';
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGouzuoNative, renderAgentContract } = require('../scripts/export-gouzuo-agent-contract.cjs');
const app = path.resolve(__dirname, '../public/apps/gouzuo');
const source = path.join(app, 'index.html');

test('public Agent contract and release information match the executable application', () => {
  assert.equal(fs.readFileSync(path.join(app, 'agent-contract.json'), 'utf8'), renderAgentContract(source));
  const { GouzuoCommand: CMD } = loadGouzuoNative(source);
  const release = JSON.parse(fs.readFileSync(path.join(app, 'release.json'), 'utf8'));
  assert.equal(release.version, CMD.APP_VERSION);
  assert.equal(release.updatedAt, CMD.APP_UPDATED_AT);
  assert.match(release.updatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/);
  const html = fs.readFileSync(source, 'utf8');
  assert.ok(html.includes('class="release-version">v' + release.version));
  assert.ok(html.includes('datetime="' + release.updatedAt + '"'));
});

test('published Agent example executes native geometry and matches its promised document and geometry', () => {
  const { GouzuoCommand: CMD, WoodCore: C } = loadGouzuoNative(source);
  const script = CMD.validateAgentScript(JSON.parse(fs.readFileSync(path.join(app, 'agent-example.gouzuo-script.json'), 'utf8')));
  assert.equal(script.appVersion, CMD.APP_VERSION);
  const runtime = CMD.createOutputRuntime({ document: C.makeDocument('free', { projectId: 'public-example-test' }) });
  for (const command of script.commands) {
    const result = runtime.executeBatch([command]);
    assert.equal(result.ok, true, JSON.stringify(result.error));
  }
  const doc = runtime.snapshot().document;
  assert.equal(CMD.documentHash(doc), script.meta.expectedHashes.document);
  assert.equal(CMD.geometryHash(doc), script.meta.expectedHashes.geometry);
  assert.equal(doc.referenceLines.length, 2);
  assert.equal(doc.referencePaths.length, 1);
  assert.equal(doc.dimensions.length, 2);
  const arcs = C.referencePathGeometry(doc, doc.referencePaths[0].id).filter(segment => segment.type === 'arc');
  assert.equal(arcs.length, 2);
  for (const arc of arcs) assert.ok(Math.abs(Math.abs(arc.sweepAngle) - Math.PI / 2) < 1e-9);
  const json = runtime.executeBatch([CMD.createCommand('project.exportJson', {}, { commandId: 'round-trip-json' })]);
  assert.equal(json.ok, true);
  assert.equal(CMD.documentHash(JSON.parse(json.results[0].value.text)), CMD.documentHash(doc));
});

test('scripts from the common base and both merged releases remain accepted', () => {
  const { GouzuoCommand: CMD } = loadGouzuoNative(source);
  const sample = JSON.parse(fs.readFileSync(path.join(app, 'agent-example.gouzuo-script.json'), 'utf8'));
  for (const appVersion of ['1.17.21', '1.17.22', '1.17.23']) {
    assert.equal(CMD.normalizeScript({ ...sample, appVersion }).commands.length, sample.commands.length);
  }
});
