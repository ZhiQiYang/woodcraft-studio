function dropNoopUndo(h, item) { const cur = JSON.stringify(item); while (h.undo.length && h.undo[h.undo.length - 1].data === cur) { const e = h.undo.pop(); if (!h.redo.length && e.prevRedo?.length) { h.redo = e.prevRedo; } } return cur; }
function performHistoryAction(isUndo) {
  const item = getCurrentItem(); if (!item) return;
  const h = getHistory(item.id); let currentJson;
  if (isUndo || !h.redo.length) { currentJson = dropNoopUndo(h, item); }
  const source = isUndo ? h.undo : h.redo; const target = isUndo ? h.redo : h.undo;
  if (!source.length) { updateUndoButtons(); if (isUndo) { return showToast('沒有可以復原的動作', 'warning'); } return; }
  const index = appState.library.findIndex(x => x.id === item.id); if (index < 0) return;
  const entry = source[source.length - 1]; const restored = JSON.parse(entry.data); currentJson ??= JSON.stringify(item);
  source.pop(); target.push({ label: entry.label, data: currentJson }); libDirty.add(item.id);
  appState.library[index] = restored; keepSelection(); saveLibraryToStorage(); updateUndoButtons();
  showToast(`${isUndo ? '已復原' : '已重做'}：${entry.label}`); renderAll(false);
}
function performUndo() { return performHistoryAction(true); }
function performRedo() { return performHistoryAction(false); }
