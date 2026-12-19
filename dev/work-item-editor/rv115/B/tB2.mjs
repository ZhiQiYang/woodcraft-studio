// 115B 介面接線：面板欄位、旋轉按鈕、拖曳中打距離（假 DOM）。從 scratchpad 執行：MOD=rv115/B/mod.mjs node rv115/B/tB2.mjs
import { api, cur, newItem, save, undo, S, ok, done, THREE, FD, toasts } from './hB.mjs';
const near = (a, b, t = 0.2) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= t);
const put = (it, L, pos, rot = [0, 0, 0]) => { const r = api.partAdd(it, it.rawMaterials[0], L, pos, rot, {}); save(); return r.main[0]; };
const W = (p) => ({ kind: 'wood', id: p.instanceId }), hist = () => (S.hist.I || { undo: [] }).undo.length;
const el = (id, v = '') => (FD[id] = { id, value: v, dataset: {} });
{ const it = newItem(); const a = put(it, 1000, [0, 16.5, 0]), b = put(it, 1000, [0, 16.5, 500]); const refs = [W(a), W(b)]; S.appState.selectedObjs = refs;
  const h = api.grpHtml(it); ok(['grp-y', 'grp-x', 'grp-z', 'grp-dx', 'grp-dy', 'grp-dz', 'grp-go', 'grp-deg', 'grp-deg-go', 'data-grp-rot="-90"', 'data-grp-rot="90"', '底面離地', '左緣 X', '後緣 Z'].every(k => h.includes(k)), '面板有整組位置、平移、旋轉');
  ok(/id="grp-y"[^>]*value="0"/.test(h) && /id="grp-x"[^>]*value="-500"/.test(h) && /id="grp-z"[^>]*value="-13.5"/.test(h), '欄位顯示外框的現值');
  ['grp-x', 'grp-y', 'grp-z', 'grp-dx', 'grp-dy', 'grp-dz', 'grp-go', 'grp-deg', 'grp-deg-go'].forEach(id => el(id)); el('r-90').dataset.grpRot = '-90'; el('r90').dataset.grpRot = '90'; FD['grp-deg'].value = '45';
  api.grpBind(it); const h0 = hist();
  FD['grp-y'].value = '900'; FD['grp-y'].onchange(); ok(Math.abs(api.grpBox(it, S.appState.selectedObjs).min[1] - 900) < 0.1 && hist() === h0 + 1, '改「底面離地」900：整組上去、一個復原點');
  FD['grp-x'].value = '0'; FD['grp-x'].onchange(); ok(Math.abs(api.grpBox(it, S.appState.selectedObjs).min[0]) < 0.1, '改「左緣 X」0');
  FD['grp-x'].value = 'abc'; const n0 = hist(); FD['grp-x'].onchange(); ok(hist() === n0 && toasts.some(t => /請填數字/.test(t)), '亂打字不動、會提醒');
  FD['grp-dx'].value = '100'; FD['grp-dz'].value = '2424/2'; const p0 = [...a.pos]; FD['grp-go'].onclick(); ok(near(a.pos, [p0[0] + 100, p0[1], p0[2] + 1212]), '平移欄位可打算式，按套用', JSON.stringify(a.pos));
  FD['grp-dx'].value = '0'; FD['grp-dz'].value = '0'; FD['grp-dy'].value = '-50'; const p1 = [...a.pos]; FD['grp-dy'].onkeydown({ key: 'Enter', preventDefault() {} }); ok(near(a.pos, [p1[0], p1[1] - 50, p1[2]]), '平移欄位按 Enter 也會套用');
  FD['grp-dy'].value = ''; toasts.length = 0; FD['grp-go'].onclick(); ok(toasts.some(t => /先在/.test(t)), '都沒填就按套用 → 提醒');
  const r0 = [...a.rot]; FD.r90.onclick(); ok(Math.abs(a.rot[1] - Math.PI / 2) < 1e-9, '+90° 按鈕', JSON.stringify(a.rot)); FD['r-90'].onclick(); ok(near(a.rot, r0, 1e-9), '−90° 轉回來');
  FD['grp-deg-go'].onclick(); ok(Math.abs(a.rot[1] - Math.PI / 4) < 1e-9, '角度欄 45° 按「轉」'); FD['grp-deg'].value = '-45'; FD['grp-deg'].onkeydown({ key: 'Enter', preventDefault() {} }); ok(near(a.rot, [0, 0, 0], 1e-9), '角度欄打 −45 按 Enter');
  FD['grp-deg'].value = '360'; toasts.length = 0; const n1 = hist(); FD['grp-deg-go'].onclick(); ok(hist() === n1 && toasts.length === 1, '360° 不動、會提醒');
}
// 拖曳中打距離
{ const it = newItem(); const a = put(it, 1000, [0, 16.5, 0]), b = put(it, 1000, [0, 16.5, 500]); const P = (d) => new THREE.Vector3(...d.pos);
  const mk = (bd) => { const g = [a, b].map(d => ({ r: W(d), d, m: { position: P(d).add(new THREE.Vector3(30, 0, -5)) }, p0: P(d), p00: P(d) })); return { on: true, lk: 1, typed: '', copy: false, group: g, main: g[0], ...bd }; };
  const bd = mk({ typed: '600' }); api.bd = bd; api.bdTypedTip(); ok(/輸入：600 mm · 往右/.test(api.get('dragTip').textContent), '拖曳時打數字，提示寫出方向', api.get('dragTip').textContent);
  const A0 = [...a.pos], B0 = [...b.pos]; toasts.length = 0; api.bdTypedGo(); ok(near(a.pos, [A0[0] + 600, A0[1], A0[2]]) && near(b.pos, [B0[0] + 600, B0[1], B0[2]]), '按 Enter：整組往右剛好 600', JSON.stringify([a.pos, b.pos])); ok(api.bd === null && toasts.some(t => /往右移 600mm/.test(t)), '放好了、有提示', toasts.join('|'));
  const bd2 = mk({ typed: '300' }); bd2.group.forEach(x => x.m.position.copy(x.p0)); api.bd = bd2; toasts.length = 0; const A1 = [...a.pos]; api.bdTypedGo(); ok(api.bd === bd2 && near(a.pos, A1) && toasts.some(t => /先往要移的方向拖一點/.test(t)), '還沒拖出方向就按 Enter：不動，提醒先拖一點');
  api.bd = null;
}
done();
