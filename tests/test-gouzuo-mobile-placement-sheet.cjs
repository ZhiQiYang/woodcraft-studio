'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const { fixture } = require('./test-gouzuo-text-transfer.cjs');

test('reopening the material catalogue while choosing a position removes stale pins and retains the pending material', () => {
  const {actual} = fixture();
  const draft = {where:{editing:false}};
  const state = {
    mobilePlacementViewport: () => true,
    sectionEdit: {activeTab:'materials',placement:draft},
    prefs: {collapsed:true},
    generationActive:false, elevationActive:false, touchChooseAnother:null,
    cancelPanelDrag() {}, draw() {}, revealMaterialCatalog() {}, status() {},
    setTab() { state.prefs.collapsed=false;return true; },
    canvasPane: {querySelector: () => ({remove() { state.removed=true; }})}
  };
  vm.createContext(state);
  for (const name of ['openFullMobileMaterials','browsingTouchCatalog','renderFieldWhere']) {
    vm.runInContext(actual(name),state);
  }
  assert.equal(state.browsingTouchCatalog(),false);
  assert.equal(state.openFullMobileMaterials(),true);
  assert.equal(state.browsingTouchCatalog(),true);
  state.renderFieldWhere();
  assert.equal(state.removed,true);
  assert.equal(state.sectionEdit.placement,draft);
  state.sectionEdit.placement={where:{editing:false}};
  assert.equal(state.browsingTouchCatalog(),false,'a new card advances to choosing its position');
});
