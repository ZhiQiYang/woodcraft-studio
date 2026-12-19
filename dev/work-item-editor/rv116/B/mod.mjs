
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

const svgWrap = (s) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
const ICONS = {
  book: svgWrap('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
  sidebar: svgWrap('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>'),
  grid: svgWrap('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>'),
  layout: svgWrap('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="3" x2="12" y2="21"/>'),
  edit: svgWrap('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/>'),
  undo: svgWrap('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>'),
  redo: svgWrap('<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/>'),
  file: svgWrap('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>'),
  reset: svgWrap('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  magnet: svgWrap('<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/>'),
  prev: svgWrap('<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>'),
  next: svgWrap('<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>'),
  bom: svgWrap('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/>'),
  help: svgWrap('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'),
  plus: svgWrap('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
  trash: svgWrap('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>'),
  copy: svgWrap('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  close: svgWrap('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  move: svgWrap('<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>'),
  rotate: svgWrap('<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>'),
  pin: svgWrap('<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>'),
  sliders: svgWrap('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>'),
  eye: svgWrap('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
  eyeOff: svgWrap('<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/>'),
  camera: svgWrap('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'),
  target: svgWrap('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>'),
  chevronLeft: svgWrap('<polyline points="15 18 9 12 15 6"/>'),
  chevronRight: svgWrap('<polyline points="9 18 15 12 9 6"/>'),
  chevronDown: svgWrap('<polyline points="6 9 12 15 18 9"/>'),
  chevronUp: svgWrap('<polyline points="18 15 12 9 6 15"/>'),
  arrowDown: svgWrap('<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>'),
  play: svgWrap('<polygon points="5 3 19 12 5 21 5 3"/>'),
  pause: svgWrap('<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'),
  check: svgWrap('<polyline points="20 6 9 17 4 12"/>'),
  fold: svgWrap('<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>'),
  unfold: svgWrap('<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>')
};
const ic = (k) => ICONS[k] || '';
document.querySelectorAll('[data-ic]').forEach(el => { el.outerHTML = ic(el.dataset.ic); });

const STORAGE_KEY = 'work_item_editor_library_v4', COMMON_LAYERS_KEY = 'work_item_common_layers_v4';
const DEFAULT_CATEGORIES = ['天花板/平釘', '隔間工程', '木作櫃體', '其他工法'];
const PALETTE = ['#e09f3e', '#5fa8d3', '#84a98c', '#e56b6f', '#9b5de5', '#f4a261'];
// J2: 精簡模式提高底色與標題對比度 (bgC 28%, hdrC 94%)
const PHASE_THEMES = [
  { solid: '#0f9f8f', border: 'rgba(15,159,143,.35)', bg: '#ddeae7', bgC: '#c6e2dd', hdr: 'rgba(15,159,143,.12)', hdrC: '#0f9f8f', text: '#0b6b61' },
  { solid: '#7c5cdb', border: 'rgba(124,92,219,.35)', bg: '#e8e3ef', bgC: '#dcd5ec', hdr: 'rgba(124,92,219,.12)', hdrC: '#7c5cdb', text: '#5236b0' },
  { solid: '#2f86d6', border: 'rgba(47,134,214,.35)', bg: '#e0e8ee', bgC: '#cdddeb', hdr: 'rgba(47,134,214,.12)', hdrC: '#2f86d6', text: '#1d5fa0' },
  { solid: '#d1940f', border: 'rgba(209,148,15,.4)', bg: '#f0e9d6', bgC: '#ecdcbb', hdr: 'rgba(209,148,15,.14)', hdrC: '#b77f06', text: '#8a5d00' },
  { solid: '#d9486a', border: 'rgba(217,72,106,.35)', bg: '#f1e2e6', bgC: '#efd1d5', hdr: 'rgba(217,72,106,.12)', hdrC: '#d9486a', text: '#a52a49' }
];
const CARD_W = 344, CARD_H = 354, GAP_X = 56, GAP_Y = 58, CARD_VP_W = 328, CARD_VP_H = 210;
const PHASE_PAD_X = 14, PHASE_PAD_TOP = 34, PHASE_PAD_BOT = 12, PHASE_PAD_DETACHED = 28;
const MIN_FIT_SCALE = 0.45, SEMANTIC_ZOOM_THRESHOLD = 0.45;
const phaseNodeKey = (p) => `phase:${p}`;
const uid = (p) => `${p}_${(typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 11)}`}`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const isFiniteNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every(isFiniteNum);
const sanitizeColor = (c, fb = '#d4a373') => (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : fb;
const radToDeg = (r) => Math.round(THREE.MathUtils.radToDeg(r) * 10) / 10;
const degToRad = (d) => THREE.MathUtils.degToRad(d);

let toastTimer = null;
var saveBad = false, saveFailAt = 0;
function showToast(msg, level = 'success') {
  if (level !== 'error' && Date.now() - saveFailAt < 1500) { msg += '（但沒有存進本機：空間已滿，請先匯出 JSON 備份）'; level = 'error'; }
  const el = document.getElementById('toast'); document.getElementById('toast-msg').textContent = msg;
  el.classList.remove('warning', 'error'); if (level === 'warning' || level === 'error') el.classList.add(level);
  el.classList.add('show'); if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), level === 'error' ? 5000 : level === 'warning' ? 3600 : 2300);
}
function parseAndClamp(rawVal, { min = -Infinity, max = Infinity, integer = false, fallback = 1, label = '數值' }) {
  const n = Number(rawVal);
  if (rawVal === '' || !Number.isFinite(n)) { showToast(`${label} 輸入無效，已修正為 ${fallback}`, 'warning'); return { value: fallback, corrected: true }; }
  let v = integer ? Math.round(n) : n, c = integer && v !== n;
  if (v < min) { v = min; c = true; } if (v > max) { v = max; c = true; }
  if (c) showToast(`${label} 超出範圍（${min}～${max === Infinity ? '不限' : max}），已修正為 ${v}`, 'warning');
  return { value: v, corrected: c };
}

// Modal & Dropdowns
const modalBackdrop = document.getElementById('modal-backdrop'), modalDialog = document.getElementById('modal-dialog');
let lastFocusedBeforeModal = null;
function closeModal() { modalBackdrop.classList.remove('open'); modalDialog.innerHTML = ''; lastFocusedBeforeModal?.focus?.(); lastFocusedBeforeModal = null; }
modalBackdrop.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
const getFocusableInModal = () => Array.from(modalDialog.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])'));
modalDialog.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return; const f = getFocusableInModal(); if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
function openModal({ title, bodyHtml, confirmText = '確認', confirmClass = 'btn-primary', onConfirm }) {
  lastFocusedBeforeModal = document.activeElement;
  modalDialog.innerHTML = `<div class="modal-header"><span id="modal-title-text">${esc(title)}</span><button class="btn btn-sm btn-ghost" id="modal-close-x" aria-label="關閉對話框">${ic('close')}</button></div><div class="modal-body">${bodyHtml}</div><div class="modal-footer"><button class="btn" id="modal-cancel">取消</button><button class="btn ${esc(confirmClass)}" id="modal-ok">${esc(confirmText)}</button></div>`;
  modalBackdrop.classList.add('open');
  document.getElementById('modal-close-x').onclick = closeModal; document.getElementById('modal-cancel').onclick = closeModal;
  document.getElementById('modal-ok').onclick = () => { if (onConfirm() !== false) closeModal(); };
  setTimeout(() => { const f = modalDialog.querySelector('input,textarea,select') || getFocusableInModal()[0]; f?.focus(); if (f && f.tagName === 'INPUT' && f.type === 'text' || f && f.tagName === 'INPUT' && !f.getAttribute('type')) f.select(); }, 20);
}
function openConfirmModal(title, message, onYes, confirmText = '確定執行', confirmClass = 'btn-danger') {
  openModal({ title, bodyHtml: `<p style="color:var(--text-secondary);line-height:1.6;">${esc(message)}</p>`, confirmText, confirmClass, onConfirm: () => { onYes(); return true; } });
}
function closeAllDropdowns() { document.querySelectorAll('.dropdown-menu.open').forEach(m => { m.classList.remove('open'); m.parentElement?.querySelector('[aria-expanded]')?.setAttribute('aria-expanded', 'false'); }); }
function toggleDropdown(id, btn) { const m = document.getElementById(id); if (!m) return; const w = m.classList.contains('open'); closeAllDropdowns(); if (!w) { m.classList.add('open'); btn?.setAttribute('aria-expanded', 'true'); } }
document.addEventListener('click', (e) => { if (!e.target.closest('.dropdown')) closeAllDropdowns(); });

// 驗證與三套預設範例
// 78-01) 引用修復：角材找不到加工件、加工件找不到原料時「補建」而不是刪除（訊息都以「已補建」開頭）
function repairRefs(raws, cuts, parts, out) {
  const rawById = new Map(raws.map(r => [r.id, r])), cutById = new Map(cuts.map(c => [c.id, c]));
  const mkRaw = (w, h, len) => { let r = raws.find(x => x.w === w && x.h === h && x.length >= len); if (!r) { r = { id: uid('raw'), name: `補建原料 ${w}×${h}`, w, h, length: Math.max(len, 2424), qty: 1, color: '#d4a373' }; raws.push(r); rawById.set(r.id, r); out.push(`已補建原料「${r.name}」（原本的原料資料不見了）`); } return r; };
  cuts.forEach(c => { if (rawById.has(c.rawId)) return; const p = parts.find(x => x.cutReqId === c.id), r = mkRaw(p ? p.w : 45, p ? p.h : 35, c.targetLength); out.push(`已補建：加工件「${c.name || c.targetLength + 'mm'}」找不到原料「${c.rawId}」，改接到「${r.name}」`); c.rawId = r.id; });
  const made = new Map();
  parts.forEach(p => { if (cutById.has(p.cutReqId)) return; const nm = String(p.name || '').replace(/\s*#\d+$/, '').slice(0, 40) || `${p.length}mm 加工件`, key = `${p.w}|${p.h}|${p.length}|${nm}`; let m = made.get(key);
    if (!m) { const same = cuts.find(c => c.name === nm && Math.abs(c.targetLength - p.length) < 0.01 && rawById.get(c.rawId)?.w === p.w && rawById.get(c.rawId)?.h === p.h);
      const c = same || (() => { const r = mkRaw(p.w, p.h, p.length), c0 = { id: uid('cut'), rawId: r.id, name: nm, targetLength: p.length, qty: 0, color: sanitizeColor(p.color, '#e09f3e') }; cuts.push(c0); cutById.set(c0.id, c0); return c0; })(); m = { c, n: 0, ids: new Set(), reuse: !!same }; made.set(key, m); }
    m.ids.add(p.cutReqId); p.cutReqId = m.c.id; m.n++; });
  made.forEach(m => { const used = parts.filter(x => x.cutReqId === m.c.id).length; if (m.c.qty < used) m.c.qty = used; out.push(`已補建：${m.n} 支角材「${m.c.name}」${m.c.targetLength}mm 原本指向不存在的加工件（${[...m.ids].slice(0, 3).join('、')}），已${m.reuse ? '接回同名同長度的加工件' : '補建加工件'}，沒有刪除`); });
}
function validateWorkItem(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: '工項資料必須為 JSON 物件' };
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : (typeof raw.workItemName === 'string' && raw.workItemName.trim() ? raw.workItemName.trim() : '');
  if (!name) return { ok: false, reason: '缺少有效的工項名稱 (name)' };
  const kerf = raw.kerf === undefined ? 3 : raw.kerf;
  if (!isFiniteNum(kerf) || kerf < 0 || kerf > 50) return { ok: false, reason: '鋸路損耗 (kerf) 須為 0～50 的有限數字' };
  for (const k of ['rawMaterials', 'cutRequests', 'assemblyItems', 'fasteners']) if (!Array.isArray(raw[k])) return { ok: false, reason: `${k} 必須為陣列` };
  if (raw.assemblySteps !== undefined && !Array.isArray(raw.assemblySteps)) return { ok: false, reason: 'assemblySteps 必須為陣列' };
  if (raw.extraLayers !== undefined && !Array.isArray(raw.extraLayers)) return { ok: false, reason: 'extraLayers 必須為陣列' };
  const rawMaterials = [], cutRequests = [], assemblySteps = [], assemblyItems = [], fasteners = [], extraLayers = [], nodePositions = {};
  for (let i = 0; i < raw.rawMaterials.length; i++) {
    const r = raw.rawMaterials[i];
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || typeof r.name !== 'string' || !isFiniteNum(r.w) || r.w <= 0 || !isFiniteNum(r.h) || r.h <= 0 || !isFiniteNum(r.length) || r.length <= 0 || !isFiniteNum(r.qty) || r.qty < 1) return { ok: false, reason: `rawMaterials[${i}] 無效` };
    rawMaterials.push({ id: r.id, name: r.name, w: r.w, h: r.h, length: r.length, qty: Math.round(r.qty), color: sanitizeColor(r.color, '#d4a373') });
  }
  for (let i = 0; i < raw.cutRequests.length; i++) {
    const c = raw.cutRequests[i];
    if (!c || typeof c !== 'object' || typeof c.id !== 'string' || typeof c.rawId !== 'string' || !isFiniteNum(c.targetLength) || c.targetLength <= 0 || !isFiniteNum(c.qty) || c.qty < 1) return { ok: false, reason: `cutRequests[${i}] 無效` };
    cutRequests.push({ id: c.id, rawId: c.rawId, name: typeof c.name === 'string' ? c.name : '', targetLength: c.targetLength, qty: Math.round(c.qty), color: sanitizeColor(c.color, PALETTE[i % PALETTE.length]), ...(typeof c.cutStepId === 'string' ? { cutStepId: c.cutStepId } : {}) });
  }
  const srcSteps = Array.isArray(raw.assemblySteps) && raw.assemblySteps.length ? raw.assemblySteps : [{ id: uid('sub'), title: '基礎骨架組裝', desc: '拖曳加工件定位組裝。', phase: '' }];
  for (let i = 0; i < srcSteps.length; i++) {
    const s = srcSteps[i]; if (!s || typeof s !== 'object' || typeof s.id !== 'string' || typeof s.title !== 'string') return { ok: false, reason: `assemblySteps[${i}] 無效` };
    assemblySteps.push({ id: s.id, title: s.title, desc: typeof s.desc === 'string' ? s.desc : '', phase: typeof s.phase === 'string' ? s.phase.trim() : '', ...(s.dwg && typeof s.dwg === 'object' && typeof s.dwg.id === 'string' && s.dwg.id.length <= 80 ? { dwg: { id: s.dwg.id, k: isFiniteNum(s.dwg.k) && s.dwg.k >= 1 && s.dwg.k <= 400 ? s.dwg.k : 1, x: isFiniteNum(s.dwg.x) ? Math.min(1, Math.max(0, s.dwg.x)) : 0.5, y: isFiniteNum(s.dwg.y) ? Math.min(1, Math.max(0, s.dwg.y)) : 0.5 } } : {}), ...(s.cam && isVec3(s.cam.p) && isVec3(s.cam.t) ? { cam: { p: [...s.cam.p], t: [...s.cam.t], ...(s.cam.o && Number(s.cam.h) > 0 ? { o: 1, z: Number(s.cam.z) > 0 ? Number(s.cam.z) : 1, h: Number(s.cam.h) } : {}) } } : {}) });
  }
  const fbSub = assemblySteps[0].id;
  for (let i = 0; i < raw.assemblyItems.length; i++) {
    const p = raw.assemblyItems[i];
    if (!p || typeof p !== 'object' || typeof p.instanceId !== 'string' || typeof p.cutReqId !== 'string' || !isFiniteNum(p.w) || p.w <= 0 || !isFiniteNum(p.h) || p.h <= 0 || !isFiniteNum(p.length) || p.length <= 0 || !isVec3(p.pos) || !isVec3(p.rot)) return { ok: false, reason: `assemblyItems[${i}] 無效` };
    assemblyItems.push({ instanceId: p.instanceId, stepId: typeof p.stepId === 'string' ? p.stepId : fbSub, cutReqId: p.cutReqId, name: typeof p.name === 'string' ? p.name : `加工件 ${p.length}mm`, w: p.w, h: p.h, length: p.length, pos: [...p.pos], rot: [...p.rot], color: sanitizeColor(p.color, '#e09f3e'), ...(typeof p.fg === 'string' && p.fg.length <= 60 ? { fg: p.fg } : {}), ...(p.two ? { two: 1 } : {}), ...(isVec3(p.spOff) ? { spOff: [...p.spOff] } : {}), ...(isVec3(p.spL) ? { spL: [...p.spL] } : {}) });
  }
  for (let i = 0; i < raw.fasteners.length; i++) {
    const f = raw.fasteners[i]; if (!f || typeof f !== 'object' || typeof f.id !== 'string' || !isVec3(f.pos)) return { ok: false, reason: `fasteners[${i}] 無效` };
    fasteners.push({ id: f.id, stepId: typeof f.stepId === 'string' ? f.stepId : fbSub, pos: [...f.pos], ...(isVec3(f.n) ? { n: [...f.n] } : {}), ...(typeof f.typeId === 'string' ? { typeId: f.typeId } : {}), ...(typeof f.memo === 'string' && f.memo.trim() ? { memo: f.memo.trim().slice(0, 120) } : {}), label: typeof f.label === 'string' ? f.label : '固定點', ...(typeof f.fg === 'string' && f.fg.length <= 60 ? { fg: f.fg } : {}) });
  }
  for (let i = 0; i < (Array.isArray(raw.extraLayers) ? raw.extraLayers : []).length; i++) {
    const l = raw.extraLayers[i], op = l?.opacity === undefined ? 0.9 : l.opacity;
    if (!l || typeof l !== 'object' || typeof l.id !== 'string' || !isFiniteNum(l.w) || l.w <= 0 || !isFiniteNum(l.h) || l.h <= 0 || !isFiniteNum(l.d) || l.d <= 0 || !isVec3(l.pos) || !isVec3(l.rot) || !isFiniteNum(op) || op <= 0 || op > 1) return { ok: false, reason: `extraLayers[${i}] 無效` };
    extraLayers.push({ id: l.id, stepId: typeof l.stepId === 'string' ? l.stepId : fbSub, name: typeof l.name === 'string' ? l.name : '自訂構件', w: l.w, h: l.h, d: l.d, pos: [...l.pos], rot: [...l.rot], color: sanitizeColor(l.color, '#a78bfa'), opacity: op, ...(typeof l.stockId === 'string' ? { stockId: l.stockId } : {}) });
  }
  if (raw.nodePositions !== undefined) {
    if (!raw.nodePositions || typeof raw.nodePositions !== 'object' || Array.isArray(raw.nodePositions)) return { ok: false, reason: 'nodePositions 必須為物件' };
    for (const [k, v] of Object.entries(raw.nodePositions)) { if (!v || typeof v !== 'object' || !isFiniteNum(v.x) || !isFiniteNum(v.y)) return { ok: false, reason: `nodePositions.${k} 無效` }; nodePositions[k] = { x: v.x, y: v.y }; }
  }
  const repairs = [];
  [[rawMaterials, 'id', '原料', 'raw'], [cutRequests, 'id', '加工件', 'cut'], [assemblySteps, 'id', '步驟', 'sub'], [assemblyItems, 'instanceId', '角材', 'inst'], [fasteners, 'id', '固定點', 'fx'], [extraLayers, 'id', '構件', 'layer']].forEach(([list, key, label, pre]) => { const seen = new Set(); list.forEach(x => { if (seen.has(x[key])) { repairs.push(`已補建新 ID：${label} ID「${x[key]}」重複`); x[key] = uid(pre); } seen.add(x[key]); }); });
  { const sids = new Set(assemblySteps.map(s => s.id)); let n = 0; [assemblyItems, fasteners, extraLayers].forEach(list => list.forEach(x => { if (!sids.has(x.stepId)) { x.stepId = fbSub; n++; } })); if (n) repairs.push(`已補建：${n} 個物件指向不存在的步驟，已放到第一個步驟`); }
  repairRefs(rawMaterials, cutRequests, assemblyItems, repairs);
  const exPh = new Set(assemblySteps.map(s => s.phase).filter(Boolean));
  const collapsedPhases = Array.isArray(raw.collapsedPhases) ? [...new Set(raw.collapsedPhases.filter(p => typeof p === 'string' && exPh.has(p.trim())).map(p => p.trim()))] : [];
  return { ok: true, repairs, item: { id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : uid('item'), name, category: typeof raw.category === 'string' && raw.category.trim() ? raw.category.trim().slice(0, 20) : '', kerf, rawMaterials, cutRequests, assemblySteps, assemblyItems, fasteners, extraLayers, ...(Array.isArray(raw.modRules) && raw.modRules.length ? { modRules: raw.modRules.filter(r => r && typeof r === 'object' && typeof r.id === 'string' && typeof r.first === 'string' && typeof r.last === 'string' && Number.isFinite(r.module) && r.module > 0).slice(0, 50).map(r => ({ id: r.id, ...(typeof r.fg === 'string' && r.fg.length <= 60 ? { fg: r.fg } : {}), first: r.first, last: r.last, mids: (Array.isArray(r.mids) ? r.mids : []).filter(x => typeof x === 'string').slice(0, 400), module: r.module, ...(Number.isFinite(r.within) && r.within > r.module ? { within: r.within } : {}), ...(r.grid && typeof r.grid === 'object' && Number.isFinite(r.grid.P) && r.grid.P > 0 ? { grid: { P: r.grid.P, gap: Math.max(0, Number(r.grid.gap) || 0), shift: Number(r.grid.shift) || 0, g0: Number(r.grid.g0) || 0 } } : {}), ...(r.sub ? { sub: true } : {}), ...(r.sheetOnly ? { sheetOnly: true } : {}), ...(r.blockOnly && r.block && typeof r.block === 'object' && typeof r.block.rawId === 'string' ? { blockOnly: true, block: { rawId: r.block.rawId, w: Number(r.block.w) || 30, h: Number(r.block.h) || 30, rot: (Array.isArray(r.block.rot) ? r.block.rot : [0, 0, 0]).slice(0, 3).map(v => Number(v) || 0), offs: (Array.isArray(r.block.offs) ? r.block.offs : []).filter(Array.isArray).slice(0, 40).map(o => o.slice(0, 3).map(v => Number(v) || 0)), stepId: typeof r.block.stepId === 'string' ? r.block.stepId : '' }, blockIds: (Array.isArray(r.blockIds) ? r.blockIds : []).filter(x => typeof x === 'string').slice(0, 2000) } : {}), ...(r.sheet && typeof r.sheet === 'object' && Number.isFinite(r.sheet.w) && Number.isFinite(r.sheet.h) ? { sheet: { stockId: typeof r.sheet.stockId === 'string' ? r.sheet.stockId : '', name: String(r.sheet.name || '面材').slice(0, 60), w: r.sheet.w, h: r.sheet.h, ...(Array.isArray(r.sheet.off) ? { off: r.sheet.off.slice(0, 3).map(v => Number(v) || 0) } : Number.isFinite(r.sheet.x) ? { x: r.sheet.x, y: Number(r.sheet.y) || 0 } : {}), rot: (Array.isArray(r.sheet.rot) ? r.sheet.rot : [0, 0, 0]).slice(0, 3).map(v => Number(v) || 0), color: sanitizeColor(r.sheet.color, '#e2e8f0'), opacity: Number.isFinite(r.sheet.opacity) ? r.sheet.opacity : 0.9, stepId: typeof r.sheet.stepId === 'string' ? r.sheet.stepId : '' }, layerIds: (Array.isArray(r.layerIds) ? r.layerIds : []).filter(x => typeof x === 'string').slice(0, 400), sig: typeof r.sig === 'string' ? r.sig.slice(0, 4000) : '' } : {}), ...(Array.isArray(r.rails) && r.rails.length ? { rails: r.rails.filter(x => typeof x === 'string').slice(0, 20), g0: Number(r.g0) || 0, g1: Number(r.g1) || 0 } : {}), fx: r.fx && typeof r.fx === 'object' ? Object.fromEntries(Object.entries(r.fx).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.filter(x => typeof x === 'string').slice(0, 40)])) : {} })) } : {}), notes: (Array.isArray(raw.notes) ? raw.notes : []).filter(n => n && typeof n === 'object' && typeof n.id === 'string' && typeof n.stepId === 'string' && isVec3(n.pos) && typeof n.text === 'string' && n.text.trim()).slice(0, 1000).map(n => ({ id: n.id, stepId: n.stepId, pos: [...n.pos], text: n.text.trim().slice(0, 120) })), dims: (Array.isArray(raw.dims) ? raw.dims : []).filter(d => d && typeof d === 'object' && typeof d.id === 'string' && typeof d.stepId === 'string' && isVec3(d.a) && isVec3(d.b)).slice(0, 1000).map(d => ({ id: d.id, stepId: d.stepId, a: [...d.a], b: [...d.b] })), site: (Array.isArray(raw.site) ? raw.site : []).filter(x => x && typeof x === 'object' && typeof x.id === 'string' && isVec3(x.pos) && isVec3(x.size) && x.size.every(v => v > 0)).slice(0, 300).map(x => ({ id: x.id, name: typeof x.name === 'string' ? x.name.slice(0, 40) : '現場物件', pos: [...x.pos], size: [...x.size], ...(x.room ? { room: 1 } : {}), ...(x.imp ? { imp: 1 } : {}), ...(x.hide ? { hide: 1 } : {}) })), ...(Array.isArray(raw.cutSteps) && raw.cutSteps.length > 1 ? { cutSteps: raw.cutSteps.filter(x => x && typeof x === 'object' && typeof x.id === 'string').slice(0, 40).map(x => ({ id: x.id, title: typeof x.title === 'string' ? x.title.slice(0, 40) : '', desc: typeof x.desc === 'string' ? x.desc.slice(0, 200) : '' })) } : {}), ...(Array.isArray(raw.guides) ? { guides: raw.guides.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && (x.axis === 'x' || x.axis === 'y' || x.axis === 'z') && isFiniteNum(x.v)).slice(0, 500).map(x => ({ id: x.id, axis: x.axis, v: x.v, ...(x.hide ? { hide: 1 } : {}) })) } : {}), ...(Array.isArray(raw.sticks) ? { sticks: raw.sticks.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && typeof x.rawId === 'string' && Array.isArray(x.segs)).slice(0, 3000).map(x => ({ id: x.id, rawId: x.rawId, segs: x.segs.filter(v => typeof v === 'string').slice(0, 300) })) } : {}), ...(Array.isArray(raw.stock) ? { stock: raw.stock.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && [x.w, x.h, x.d, x.qty].every(v => isFiniteNum(v) && v > 0)).slice(0, 500).map(x => ({ id: x.id, name: typeof x.name === 'string' ? x.name.slice(0, 40) : '構件', w: x.w, h: x.h, d: x.d, color: sanitizeColor(x.color, '#a78bfa'), opacity: isFiniteNum(x.opacity) && x.opacity > 0 && x.opacity <= 1 ? x.opacity : 0.9, qty: Math.round(x.qty), ...(x.auto ? { auto: 1 } : {}) })) } : {}), ...(Array.isArray(raw.fixTypes) ? { fixTypes: raw.fixTypes.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && typeof x.name === 'string' && x.name.trim()).slice(0, 100).map(x => ({ id: x.id, name: x.name.trim().slice(0, 30), color: sanitizeColor(x.color, '#ef4444') })) } : {}), ...(Array.isArray(raw.drawings) && raw.drawings.length ? { drawings: raw.drawings.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id && x.id.length <= 80 && typeof x.name === 'string' && isFiniteNum(x.w) && x.w >= 1 && x.w <= 40000 && isFiniteNum(x.h) && x.h >= 1 && x.h <= 40000).slice(0, 40).map(x => { const q = x.pin, ok = q && typeof q === 'object' && (q.pl === 'floor' || q.pl === 'wall') && [0, 1, 2, 3].includes(q.r) && isFiniteNum(q.W) && q.W >= 10 && q.W <= 2e6 && isFiniteNum(q.ax) && isFiniteNum(q.ay) && isVec3(q.p) && q.p.every(n => Math.abs(n) <= 1e6); return { id: x.id, name: x.name.trim().slice(0, 60) || '圖面', w: Math.round(x.w), h: Math.round(x.h), ...(ok ? { pin: { pl: q.pl, r: q.r, st: q.st === 'full' ? 'full' : 'line', W: q.W, ax: Math.min(1, Math.max(0, q.ax)), ay: Math.min(1, Math.max(0, q.ay)), p: [...q.p], ...(q.hide ? { hide: 1 } : {}) } } : {}) }; }) } : {}), nodePositions, manualLayout: typeof raw.manualLayout === 'boolean' ? raw.manualLayout : Object.keys(nodePositions).length > 0, layoutMode: (raw.layoutMode === 'auto' || raw.layoutMode === 'grid' || raw.layoutMode === 'row') ? raw.layoutMode : 'auto', collapsedPhases } };
}
const sanitizeCommonLayersList = (arr) => Array.isArray(arr) ? arr.filter(l => l && typeof l === 'object' && typeof l.id === 'string' && typeof l.name === 'string' && isFiniteNum(l.w) && l.w > 0 && isFiniteNum(l.h) && l.h > 0 && isFiniteNum(l.d) && l.d > 0).map(l => ({ id: l.id, name: l.name, w: l.w, h: l.h, d: l.d, color: sanitizeColor(l.color, '#a78bfa'), opacity: isFiniteNum(l.opacity) && l.opacity > 0 && l.opacity <= 1 ? l.opacity : 0.9 })) : [];
const createDefaultCommonLayers = () => [{ id: 'cl_board_915', name: '915×1830 矽酸鈣板 (6mm)', w: 915, h: 6, d: 1830, color: '#e2e8f0', opacity: 0.94 }, { id: 'cl_insul_840', name: '隔音岩棉塊 (840×410×24mm)', w: 840, h: 24, d: 410, color: '#ca8a04', opacity: 0.72 }];
function createDefaultPresets() {
  const zP = [-898.5, -449.25, 0, 449.25, 898.5], insZ = [-673.8, -224.6, 224.6, 673.8], stX = [-582.5, -194.2, 194.2, 582.5], ngX = [-388.3, 0, 388.3], rbX = [-437.5, -145.8, 145.8, 437.5];
  return [
    { id: 'item_ceiling_915', name: '915×1830 矽酸鈣板平釘骨架', category: '天花板/平釘', kerf: 3, layoutMode: 'auto', manualLayout: false, collapsedPhases: [],
      rawMaterials: [{ id: 'r1', name: '柳安角材 (8尺)', w: 33, h: 27, length: 2424, qty: 6, color: '#d4a373' }],
      cutRequests: [{ id: 'c1', rawId: 'r1', name: '長邊主料', targetLength: 1830, qty: 2, color: '#e09f3e' }, { id: 'c2', rawId: 'r1', name: '橫撐', targetLength: 849, qty: 5, color: '#5fa8d3' }],
      assemblySteps: [{ id: 's1_1', title: '立設兩側主料外框', desc: '先將 2 支 1830mm 加工件定位於 915mm 寬度兩側。', phase: '骨架' }, { id: 's1_2', title: '安裝橫撐並釘固接點', desc: '依 45cm 模距嵌入 5 支 849mm 橫撐，並於 10 處接點鎖固。', phase: '骨架' }, { id: 's1_3', title: '填入隔音岩棉構件', desc: '於骨架空隙內鋪設吸音隔熱岩棉構件。', phase: '填充封板' }, { id: 's1_4', title: '封設 915×1830 矽酸鈣板', desc: '覆蓋 6mm 矽酸鈣板構件完成表面封板。', phase: '填充封板' }],
      assemblyItems: [{ instanceId: 'i1_1', stepId: 's1_1', cutReqId: 'c1', name: '長邊主料 (左)', w: 33, h: 27, length: 1830, pos: [-441, 13.5, 0], rot: [0, Math.PI / 2, 0], color: '#e09f3e' }, { instanceId: 'i1_2', stepId: 's1_1', cutReqId: 'c1', name: '長邊主料 (右)', w: 33, h: 27, length: 1830, pos: [441, 13.5, 0], rot: [0, Math.PI / 2, 0], color: '#e09f3e' }, ...zP.map((z, i) => ({ instanceId: `i1_c${i}`, stepId: 's1_2', cutReqId: 'c2', name: `橫撐 #${i + 1}`, w: 33, h: 27, length: 849, pos: [0, 13.5, z], rot: [0, 0, 0], color: '#5fa8d3' }))],
      fasteners: zP.flatMap((z, i) => [{ id: `f1_l${i}`, stepId: 's1_2', pos: [-424.5, 27, z], label: '蚊釘固定' }, { id: `f1_r${i}`, stepId: 's1_2', pos: [424.5, 27, z], label: '蚊釘固定' }]),
      extraLayers: [...insZ.map((z, i) => ({ id: `l1_ins${i}`, stepId: 's1_3', name: `隔音岩棉 #${i + 1}`, w: 840, h: 24, d: 410, pos: [0, 13, z], rot: [0, 0, 0], color: '#ca8a04', opacity: 0.72 })), { id: 'l1_board', stepId: 's1_4', name: '915×1830 矽酸鈣板 (6mm)', w: 915, h: 6, d: 1830, pos: [0, 30, 0], rot: [0, 0, 0], color: '#e2e8f0', opacity: 0.94 }], nodePositions: {} },
    { id: 'item_partition_wall', name: '木作隔間牆立柱骨架 (1200×2400)', category: '隔間工程', kerf: 3, layoutMode: 'auto', manualLayout: false, collapsedPhases: [],
      rawMaterials: [{ id: 'r2', name: '防腐角材 (35×45×8尺)', w: 45, h: 35, length: 2424, qty: 6, color: '#c89b6e' }],
      cutRequests: [{ id: 'c2_1', rawId: 'r2', name: '垂直立柱', targetLength: 2330, qty: 4, color: '#e09f3e' }, { id: 'c2_2', rawId: 'r2', name: '天地槽料', targetLength: 1200, qty: 2, color: '#5fa8d3' }, { id: 'c2_3', rawId: 'r2', name: '中段橫撐', targetLength: 353, qty: 3, color: '#84a98c' }],
      assemblySteps: [{ id: 's2_1', title: '上下水平槽料放樣', desc: '固定天地槽加工件 (1200mm)，確立隔間牆寬度。', phase: '放樣槽料' }, { id: 's2_2', title: '立設垂直主立柱', desc: '依 40cm 間距立設 4 支 2330mm 立柱並斜釘固定。', phase: '立柱補強' }, { id: 's2_3', title: '中段防火橫撐補強', desc: '於 120cm 高處嵌入 3 支水平橫撐加強抗彎強度。', phase: '立柱補強' }],
      assemblyItems: [{ instanceId: 'i2_b', stepId: 's2_1', cutReqId: 'c2_2', name: '底槽 1200mm', w: 45, h: 35, length: 1200, pos: [0, 17.5, 0], rot: [0, 0, 0], color: '#5fa8d3' }, { instanceId: 'i2_t', stepId: 's2_1', cutReqId: 'c2_2', name: '頂槽 1200mm', w: 45, h: 35, length: 1200, pos: [0, 2382.5, 0], rot: [0, 0, 0], color: '#5fa8d3' }, ...stX.map((x, i) => ({ instanceId: `i2_s${i}`, stepId: 's2_2', cutReqId: 'c2_1', name: `垂直立柱 #${i + 1}`, w: 45, h: 35, length: 2330, pos: [x, 1200, 0], rot: [0, 0, Math.PI / 2], color: '#e09f3e' })), ...ngX.map((x, i) => ({ instanceId: `i2_n${i}`, stepId: 's2_3', cutReqId: 'c2_3', name: `中段橫撐 #${i + 1}`, w: 45, h: 35, length: 353, pos: [x, 1200, 0], rot: [0, 0, 0], color: '#84a98c' }))],
      fasteners: [...stX.flatMap((x, i) => [{ id: `f2_b${i}`, stepId: 's2_2', pos: [x, 35, 22], label: '底槽斜釘' }, { id: `f2_t${i}`, stepId: 's2_2', pos: [x, 2365, 22], label: '頂槽斜釘' }]), ...ngX.map((x, i) => ({ id: `f2_n${i}`, stepId: 's2_3', pos: [x - 165, 1200, 22], label: '橫撐釘固' }))], extraLayers: [], nodePositions: {} },
    { id: 'item_shelf_900', name: '懸浮木作層板骨架 (900×400)', category: '木作櫃體', kerf: 3, layoutMode: 'auto', manualLayout: false, collapsedPhases: [],
      rawMaterials: [{ id: 'r3', name: '松木角材 (25×40×8尺)', w: 25, h: 40, length: 2424, qty: 2, color: '#deb887' }],
      cutRequests: [{ id: 'c3_1', rawId: 'r3', name: '長邊框料', targetLength: 900, qty: 2, color: '#e09f3e' }, { id: 'c3_2', rawId: 'r3', name: '內撐肋條', targetLength: 350, qty: 4, color: '#5fa8d3' }],
      assemblySteps: [{ id: 's3_1', title: '組裝層板受力方框', desc: '組合前後長條與 4 支內撐肋條，鎖固所有交界處。', phase: '內部骨架' }, { id: 's3_2', title: '封覆 18mm 實木飾面板', desc: '於骨架頂面覆蓋 900×400mm 實木構件。', phase: '飾面封板' }],
      assemblyItems: [{ instanceId: 'i3_f', stepId: 's3_1', cutReqId: 'c3_1', name: '前緣料 900mm', w: 25, h: 40, length: 900, pos: [0, 20, 187.5], rot: [0, 0, 0], color: '#e09f3e' }, { instanceId: 'i3_b', stepId: 's3_1', cutReqId: 'c3_1', name: '靠牆料 900mm', w: 25, h: 40, length: 900, pos: [0, 20, -187.5], rot: [0, 0, 0], color: '#e09f3e' }, ...rbX.map((x, i) => ({ instanceId: `i3_r${i}`, stepId: 's3_1', cutReqId: 'c3_2', name: `內撐肋條 #${i + 1}`, w: 25, h: 40, length: 350, pos: [x, 20, 0], rot: [0, Math.PI / 2, 0], color: '#5fa8d3' }))],
      fasteners: rbX.flatMap((x, i) => [{ id: `f3_a${i}`, stepId: 's3_1', pos: [x, 40, 175], label: '螺絲鎖固' }, { id: `f3_b${i}`, stepId: 's3_1', pos: [x, 40, -175], label: '螺絲鎖固' }]),
      extraLayers: [{ id: 'l3_top', stepId: 's3_2', name: '實木飾面板 (900×400×18mm)', w: 900, h: 18, d: 400, pos: [0, 49, 0], rot: [0, 0, 0], color: '#b07d56', opacity: 0.95 }], nodePositions: {} }
  ];
}

// 狀態、Undo/Redo、儲存
const appState = {
  library: [], commonLayers: [], activeItemId: null, viewMode: 'overview', editStep: 1, activeSubStepId: null,
  selectedObjs: [], hiddenObjKeys: new Set(), assemblyTool: 'translate', magneticSnap: true, dimPreviousSteps: false, lockPreviousSteps: false,
  activeFlowCardKey: null, tourSpeedMs: 2100, tourIndex: -1, searchQuery: '', topZIndex: 10, userManualView: false,
  minimapUserOverride: null, minimapCustomPos: null,
  lastRawForm: { name: '柳安角材 (8尺)', w: 33, h: 27, length: 2424, qty: 6 }, lastCutForm: { name: '', targetLength: 849, qty: 2 }
};
const selKey = (k, id) => `${k}:${id}`, isSelected = (k, id) => appState.selectedObjs.some(s => s.kind === k && s.id === id);
const historyMap = new Map(), getHistory = (id) => { if (!historyMap.has(id)) historyMap.set(id, { undo: [], redo: [] }); return historyMap.get(id); };
function pushUndoSnapshot(label = '修改工項') { const item = getCurrentItem(); if (!item) return; libDirty.add(item.id); const h = getHistory(item.id), snap = JSON.stringify(item), top = h.undo[h.undo.length - 1]; if (top && top.data === snap) { top.label = label; if (h.redo.length) top.prevRedo = h.redo; } else { h.undo.push({ label, data: snap, prevRedo: h.redo }); if (h.undo.length > 50) h.undo.shift(); } h.redo = []; updateUndoButtons(); }
function dropNoopUndo(h, item) { const cur = JSON.stringify(item); while (h.undo.length && h.undo[h.undo.length - 1].data === cur) { const e = h.undo.pop(); if (!h.redo.length && e.prevRedo && e.prevRedo.length) h.redo = e.prevRedo; } }
function keepSelection() { const it = getCurrentItem(), at = it ? it.assemblySteps.findIndex(x => x.id === appState.activeSubStepId) : -1; appState.selectedObjs = it ? appState.selectedObjs.filter(r => { const d = getObjectData(it, r), i = d ? it.assemblySteps.findIndex(x => x.id === d.stepId) : -1; return !!d && (i < 0 || at < 0 || i <= at); }) : []; }
function performUndo() { const item = getCurrentItem(); if (!item) return; libDirty.add(item.id); const h = getHistory(item.id); dropNoopUndo(h, item); updateUndoButtons(); if (!h.undo.length) return showToast('沒有可以復原的動作', 'warning'); const e = h.undo.pop(); h.redo.push({ label: e.label, data: JSON.stringify(item) }); appState.library[appState.library.findIndex(x => x.id === item.id)] = JSON.parse(e.data); keepSelection(); saveLibraryToStorage(); updateUndoButtons(); showToast(`已復原：${e.label}`); renderAll(false); }
function performRedo() { const item = getCurrentItem(); if (!item) return; libDirty.add(item.id); const h = getHistory(item.id); if (!h.redo.length) dropNoopUndo(h, item); updateUndoButtons(); if (!h.redo.length) return; const e = h.redo.pop(); h.undo.push({ label: e.label, data: JSON.stringify(item) }); appState.library[appState.library.findIndex(x => x.id === item.id)] = JSON.parse(e.data); keepSelection(); saveLibraryToStorage(); updateUndoButtons(); showToast(`已重做：${e.label}`); renderAll(false); }
function updateUndoButtons() {
  const item = getCurrentItem(), h = item ? getHistory(item.id) : { undo: [], redo: [] }, u = document.getElementById('btn-undo'), r = document.getElementById('btn-redo');
  u.disabled = !h.undo.length; r.disabled = !h.redo.length;
  u.title = h.undo.length ? `復原：${h.undo[h.undo.length - 1].label} (Ctrl+Z)` : '復原 (Ctrl+Z)';
  r.title = h.redo.length ? `重做：${h.redo[h.redo.length - 1].label} (Ctrl+Y)` : '重做 (Ctrl+Y)';
}
function setSaveStatus(ok, txt) {
  const p = document.getElementById('save-status'), t = document.getElementById('save-status-text'); p.classList.toggle('error', !ok);
  if (ok) { const d = new Date(); t.textContent = txt || `已儲存 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; } else t.textContent = txt || '儲存失敗'; fieldStatusSync();
}
let skippedStorageCount = 0, backedUpStorage = false;
function loadLibraryFromStorage() {
  try { const _rs = localStorage.getItem(STORAGE_KEY); if (_rs) { let bad = false; try { const p = JSON.parse(_rs); bad = !Array.isArray(p) || p.some(x => !validateWorkItem(x).ok); } catch { bad = true; } if (bad) { localStorage.setItem(STORAGE_KEY + '_backup', _rs); backedUpStorage = true; } } } catch {}
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (Array.isArray(parsed)) { const v = []; for (const entry of parsed) { const res = validateWorkItem(entry); if (res.ok) v.push(res.item); else skippedStorageCount++; } if (v.length) { appState.library = v; return; } }
  } catch { skippedStorageCount = -1; }
  appState.library = createDefaultPresets();
}
function loadCommonLayers() { try { const v = sanitizeCommonLayersList(JSON.parse(localStorage.getItem(COMMON_LAYERS_KEY) || 'null')); if (v.length) { appState.commonLayers = v; return; } } catch {} appState.commonLayers = createDefaultCommonLayers(); }
const saveCommonLayers = () => { try { localStorage.setItem(COMMON_LAYERS_KEY, JSON.stringify(appState.commonLayers)); } catch { saveFailAt = Date.now(); showToast('「板材與構件」清單沒有存進本機：儲存空間已滿或權限受限', 'error'); } };
// 78-02) 逐筆合併：寫入前先讀本機最新內容。別的分頁改過、這邊沒改 → 採用別人的；兩邊都改 → 兩份都留；別的分頁刪了、這邊沒改 → 刪
var libBase = new Map(), memBase = new Map(), libDirty = new Set();
function libBaseReset() { libBase = new Map(); memBase = new Map(); let arr = null; try { arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {} if (Array.isArray(arr)) arr.forEach(x => { if (x && typeof x.id === 'string') libBase.set(x.id, JSON.stringify(x)); }); appState.library.forEach(i => memBase.set(i.id, JSON.stringify(i))); }
function conflictName(name, list) {
  const d = new Date(), p = (n) => String(n).padStart(2, '0'), base = name.replace(/（另一個分頁的版本[^（）]*）$/, ''), tag = `另一個分頁的版本 ${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  for (let k = 1; ; k++) { const tail = `（${tag}${k > 1 ? ` 第 ${k} 份` : ''}）`, nm = base.slice(0, 80 - tail.length) + tail; if (!list.some(i => i.name === nm)) return nm; }
}
function libMergeStored() {
  let arr; try { arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; } if (!Array.isArray(arr)) return null;
  const res = { adopted: [], added: [], removed: [], conflicts: [], ids: new Set() }, mem = appState.library, stIds = new Set();
  arr.forEach(x => {
    if (!x || typeof x.id !== 'string') return; stIds.add(x.id); const sj = JSON.stringify(x); if (sj === libBase.get(x.id)) return;
    const v = validateWorkItem(x); if (!v.ok) return; const k = mem.findIndex(i => i.id === x.id), vj = JSON.stringify(v.item); libBase.set(x.id, sj);
    if (k >= 0 && (() => { const mv = validateWorkItem(JSON.parse(JSON.stringify(mem[k]))); return mv.ok && JSON.stringify(mv.item) === vj; })()) { memBase.set(x.id, JSON.stringify(mem[k])); return; }
    if (k >= 0) { const mj = JSON.stringify(mem[k]); if (!libDirty.has(x.id)) { mem[k] = v.item; memBase.set(x.id, vj); historyMap.delete(x.id); res.adopted.push(v.item.name); res.ids.add(x.id); } else if (mj !== sj) { const cp = v.item; cp.id = uid('item'); cp.name = conflictName(cp.name, [...mem, ...arr.filter(Boolean)]); mem.splice(k + 1, 0, cp); res.conflicts.push(mem[k].name); } }
    else { mem.unshift(v.item); memBase.set(x.id, vj); res.added.push(v.item.name); }
  });
  for (let k = mem.length - 1; k >= 0; k--) { const i = mem[k]; if (!stIds.has(i.id) && libBase.has(i.id) && !libDirty.has(i.id)) { mem.splice(k, 1); historyMap.delete(i.id); libBase.delete(i.id); memBase.delete(i.id); res.removed.push(i.name); } }
  if (!mem.length) { mem.push(...createDefaultPresets()); }
  res.any = res.adopted.length + res.added.length + res.removed.length + res.conflicts.length > 0; return res;
}
function libMergeNotice(mg) {
  if (!mg || !mg.any) return; if (!appState.library.some(i => i.id === appState.activeItemId)) { appState.activeItemId = appState.library[0].id; appState.viewMode = 'overview'; }
  const n = mg.adopted.length + mg.added.length + mg.removed.length;
  showToast(mg.conflicts.length ? `「${mg.conflicts[0]}」兩個分頁同時改過；這裡的版本保留，另一個分頁的版本另存一份，名稱後面有註明和時間` : `另一個分頁修改了 ${n} 筆工項，這裡已同步成最新內容`, 'warning');
}
function saveLibraryToStorage() { supplyGuard(false); const mg = libMergeStored(); try { const parts = appState.library.map(i => JSON.stringify(i)); localStorage.setItem(STORAGE_KEY, '[' + parts.join(',') + ']'); libBase = new Map(appState.library.map((i, k) => [i.id, parts[k]])); memBase = new Map(libBase); libDirty.clear(); setSaveStatus(true); saveBad = false; if (mg && mg.any) setTimeout(() => { libMergeNotice(mg); renderAll(false); }, 0); return true; } catch { saveBad = true; saveFailAt = Date.now(); setSaveStatus(false, '儲存失敗'); showToast('儲存失敗：本機儲存空間已滿或權限受限，建議匯出 JSON 備份', 'error'); return false; } }
function getCurrentItem() {
  let item = appState.library.find(i => i.id === appState.activeItemId);
  if (!item && appState.library.length) { item = appState.library[0]; appState.activeItemId = item.id; }
  if (item) {
    if (!item.assemblySteps?.length) item.assemblySteps = [{ id: uid('sub'), title: '基礎骨架組裝', desc: '拖曳加工件定位組裝。', phase: '' }];
    item.extraLayers ||= []; item.nodePositions ||= {}; item.kerf ??= 3; item.layoutMode ||= 'auto'; item.collapsedPhases ||= [];
    if (typeof item.manualLayout !== 'boolean') item.manualLayout = Object.keys(item.nodePositions).length > 0;
    if (!item.assemblySteps.some(s => s.id === appState.activeSubStepId)) appState.activeSubStepId = item.assemblySteps[0].id;
  }
  return item;
}
function getObjectData(item, ref) { if (!ref) return null; return ref.kind === 'wood' ? item.assemblyItems.find(x => x.instanceId === ref.id) : ref.kind === 'layer' ? item.extraLayers.find(x => x.id === ref.id) : ref.kind === 'fastener' ? item.fasteners.find(x => x.id === ref.id) : null; }
function syncCategorySelect(catValue) { return syncCatV2(catValue); const sel = document.getElementById('header-work-category'), val = (catValue && String(catValue).trim()) ? String(catValue).trim() : '其他工法'; const opts = DEFAULT_CATEGORIES.includes(val) ? DEFAULT_CATEGORIES : [...DEFAULT_CATEGORIES, val]; sel.innerHTML = opts.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join(''); sel.value = val; }
function checkPhaseContiguity(steps) { const seen = new Set(); let prev = ''; for (const s of steps) { const p = (s.phase || '').trim(); if (p && p !== prev && seen.has(p)) return { ok: false, brokenPhase: p }; if (p) seen.add(p); prev = p; } return { ok: true, brokenPhase: '' }; }
function getExistingPhases(item) { const list = []; item.assemblySteps.forEach(s => { if (s.phase && !list.includes(s.phase)) list.push(s.phase); }); return list; }
function getPhaseTheme(item, phaseName) { return PHASE_THEMES[Math.max(0, getExistingPhases(item).indexOf(phaseName)) % PHASE_THEMES.length]; }
function pruneCollapsedPhases(item) { const v = new Set(item.assemblySteps.map(s => s.phase).filter(Boolean)); item.collapsedPhases = (item.collapsedPhases || []).filter(p => v.has(p)); }

// 裁切排版計算
function computeCuttingPlan(item) { return item && Array.isArray(item.sticks) ? stickPlan(item) : computeCuttingPlanAuto(item); }
// 78-05) 排料：先用「長的先放」，若支數高於理論下限，再用分支定界找更少支數的排法（有計算上限；結果快取）
const packMemo = new Map();
function packBest(pieces, L, kerf, ffd) {
  const W = pieces.map(p => p.length + kerf), C = L + kerf, lb = Math.max(1, Math.ceil(W.reduce((a, b) => a + b, 0) / C - 1e-9));
  if (!pieces.length || ffd <= lb) return { bins: null, optimal: true };
  const key = `${L}|${kerf}|${pieces.map(p => p.length).join(',')}`; let hit = packMemo.get(key);
  if (!hit) {
    const n = W.length, assign = new Array(n), free = [], suffix = new Array(n + 1).fill(0); for (let i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + W[i];
    let best = ffd, bestAssign = null, nodes = 0, exhausted = false;
    const dfs = (i) => {
      if (++nodes > 250000) { exhausted = true; return; }
      if (i === n) { best = free.length; bestAssign = assign.slice(); return; }
      const freeSum = free.reduce((a, b) => a + b, 0); if (free.length + Math.max(0, Math.ceil((suffix[i] - freeSum) / C - 1e-9)) >= best) return;
      const tried = new Set();
      for (let b = 0; b < free.length; b++) { if (free[b] + 1e-9 < W[i] || tried.has(free[b])) continue; tried.add(free[b]); free[b] -= W[i]; assign[i] = b; dfs(i + 1); free[b] += W[i]; if (exhausted || best <= lb) return; }
      if (free.length + 1 < best) { free.push(C - W[i]); assign[i] = free.length - 1; dfs(i + 1); free.pop(); }
    };
    dfs(0); hit = { assign: bestAssign, count: best, optimal: !exhausted || best <= lb }; if (packMemo.size > 300) packMemo.clear(); packMemo.set(key, hit);
  }
  if (!hit.assign) return { bins: null, optimal: hit.optimal };
  const bins = Array.from({ length: hit.count }, () => ({ segments: [], remaining: L }));
  pieces.forEach((p, i) => { const b = bins[hit.assign[i]]; b.remaining -= p.length + (b.segments.length ? kerf : 0); b.segments.push(p); });
  return { bins, optimal: hit.optimal };
}
function computeCuttingPlanAuto(item) {
  const kerf = Math.max(0, Number(item.kerf) || 0), results = [], issues = []; let optimal = true;
  for (const raw of item.rawMaterials) {
    const reqs = item.cutRequests.filter(c => c.rawId === raw.id), pieces = [];
    for (const r of reqs) {
      if (r.targetLength > raw.length) { issues.push(`「${r.name ? `${r.name} (${r.targetLength}mm)` : `${r.targetLength}mm 加工件`}」超過原料「${raw.name}」總長 ${raw.length}mm，無法裁切。`); continue; }
      for (let i = 0; i < r.qty; i++) pieces.push({ cutReqId: r.id, length: r.targetLength, color: sanitizeColor(r.color, '#e09f3e') });
    }
    pieces.sort((a, b) => b.length - a.length);
    let bins = [];
    for (const p of pieces) { let placed = false; for (const bin of bins) { const need = p.length + (bin.segments.length ? kerf : 0); if (bin.remaining >= need) { bin.segments.push(p); bin.remaining -= need; placed = true; break; } } if (!placed) bins.push({ segments: [p], remaining: raw.length - p.length }); }
    const bb = packBest(pieces, raw.length, kerf, bins.length); if (bb.bins) bins = bb.bins; optimal = optimal && bb.optimal;
    bins.forEach(b => { if (b.remaining > 0) b.remaining = Math.max(0, b.remaining - kerf); });
    const shortage = bins.length > raw.qty;
    if (shortage) issues.push(`原料「${raw.name}」不足：需要 ${bins.length} 支，目前僅 ${raw.qty} 支（差 ${bins.length - raw.qty} 支）。`);
    const totalUsedStock = bins.length, totalCutLen = pieces.reduce((a, p) => a + p.length, 0), totalStockLen = totalUsedStock * raw.length;
    results.push({ raw, bins, shortage, totalUsedStock, yieldRate: totalStockLen ? ((totalCutLen / totalStockLen) * 100).toFixed(1) : '0.0' });
  }
  const rawIds = new Set(item.rawMaterials.map(r => r.id));
  item.cutRequests.forEach(c => { if (!rawIds.has(c.rawId)) issues.push(`加工件「${c.name || c.targetLength + 'mm'}」對應的原料已不存在。`); });
  return { results, issues, hasShortage: issues.length > 0, optimal };
}

// 共用 3D 模型產生
function createBoxMesh(w, h, d, colorHex, opacity = 1, edgeColor = 0x000000, edgeOpacity = null) {
  const geo = new THREE.BoxGeometry(w, h, d), mat = new THREE.MeshStandardMaterial({ color: sanitizeColor(colorHex, '#d4a373'), roughness: 0.72, metalness: 0.05, transparent: opacity < 1, opacity, depthWrite: opacity > 0.85 });
  const board = edgeColor === 0x475569, eo = edgeOpacity ?? (board ? (opacity < 0.6 ? 0.24 : Math.min(w, h, d) <= 12 ? 0.75 : 0.55) : opacity < 0.6 ? 0.16 : 0.38);
  const m = new THREE.Mesh(geo, mat); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: board ? 0x334155 : edgeColor, transparent: true, opacity: eo }))); return m;
}
function disposeObjectTree(root) { root.traverse(c => { if (c.geometry) c.geometry.dispose(); if (c.material) { if (Array.isArray(c.material)) c.material.forEach(m => m.dispose()); else c.material.dispose(); } }); }
function disposeGroup(g) { while (g.children.length) { const o = g.children[0]; g.remove(o); disposeObjectTree(o); } }

function populateNodeObjects(targetGroup, item, renderStepKey, opts = {}) {
  targetGroup.userData.dataSize = null;
  const { interactiveSelect = false, animateStepIds = null, dimPrev = false, respectHidden = false, ghostPrev = false, curIds = null } = opts;
  const isCurStep = (id) => curIds ? curIds.has(id) : id === renderStepKey;
  disposeGroup(targetGroup);
  if (renderStepKey === 'raw') { let zOff = -260; item.rawMaterials.forEach(raw => { const cols = Math.min(raw.qty, 5); for (let i = 0; i < raw.qty; i++) { const m = createBoxMesh(raw.length, raw.h, raw.w, raw.color); m.position.set(0, raw.h / 2 + Math.floor(i / cols) * (raw.h + 4), zOff + (i % cols) * (raw.w + 20)); targetGroup.add(m); } zOff += cols * (raw.w + 22) + 120; }); addStockBoards(targetGroup, item, zOff); return; }
  if (renderStepKey === 'cut') { let zOff = -400; computeCuttingPlan(item).results.forEach(({ raw, bins }) => { bins.forEach(bin => { let xCur = -raw.length / 2; bin.segments.forEach(seg => { const m = createBoxMesh(seg.length, raw.h, raw.w, seg.color); m.position.set(xCur + seg.length / 2, raw.h / 2, zOff); targetGroup.add(m); xCur += seg.length + 28; }); if (bin.remaining > 1) { const w = createBoxMesh(bin.remaining, raw.h, raw.w, '#ef4444', 0.35); w.position.set(xCur + bin.remaining / 2, raw.h / 2, zOff); targetGroup.add(w); } zOff += raw.w + 68; }); for (let u = 0; u < Math.max(0, raw.qty - bins.length); u++) { const m = createBoxMesh(raw.length, raw.h, raw.w, '#64748b', 0.22); m.position.set(0, raw.h / 2, zOff); targetGroup.add(m); zOff += raw.w + 68; } }); return; }
  const subIdx = item.assemblySteps.findIndex(s => s.id === renderStepKey); if (subIdx < 0) return;
  const visibleIds = new Set(item.assemblySteps.slice(0, opts.showAll ? item.assemblySteps.length : subIdx + 1).map(s => s.id)); let dropCnt = 0; targetGroup.userData.dataSize = { item, ids: visibleIds };
  const shouldAnim = (sid) => animateStepIds && animateStepIds.has(sid);
  item.assemblyItems.forEach(part => {
    if (!visibleIds.has(part.stepId) || (respectHidden && appState.hiddenObjKeys.has(selKey('wood', part.instanceId)))) return;
    const isCur = isCurStep(part.stepId), m = createBoxMesh(part.length, part.h, part.w, ghostPrev && !isCur ? '#aeb2bb' : part.color, dimPrev && !isCur ? (ghostPrev ? 0.42 : 0.32) : 1);
    m.position.set(...part.pos); m.rotation.set(...part.rot); m.userData = { kind: 'wood', id: part.instanceId, stepId: part.stepId };
    if (interactiveSelect && isSelected('wood', part.instanceId)) { m.material.emissive = new THREE.Color('#2563eb'); m.material.emissiveIntensity = 0.45; }
    if (shouldAnim(part.stepId)) { m.userData.animTargetY = part.pos[1]; m.position.y = part.pos[1] + 420 + (dropCnt++) * 75; }
    targetGroup.add(m);
  });
  item.extraLayers.forEach(layer => {
    if (!visibleIds.has(layer.stepId) || (respectHidden && appState.hiddenObjKeys.has(selKey('layer', layer.id)))) return;
    const isCur = isCurStep(layer.stepId), baseOp = layer.opacity ?? 0.9, m = createBoxMesh(layer.w, layer.h, layer.d, ghostPrev && !isCur ? '#aeb2bb' : layer.color, dimPrev && !isCur ? Math.min(baseOp, 0.28) : baseOp, 0x475569);
    m.position.set(...layer.pos); m.rotation.set(...layer.rot); m.userData = { kind: 'layer', id: layer.id, stepId: layer.stepId };
    if (interactiveSelect && isSelected('layer', layer.id)) { m.material.emissive = new THREE.Color('#2563eb'); m.material.emissiveIntensity = 0.4; }
    if (shouldAnim(layer.stepId)) { m.userData.animTargetY = layer.pos[1]; m.position.y = layer.pos[1] + 480 + (dropCnt++) * 75; }
    targetGroup.add(m);
  });
  item.fasteners.forEach(f => {
    if (!annoOn() || !visibleIds.has(f.stepId) || (respectHidden && appState.hiddenObjKeys.has(selKey('fastener', f.id)))) return;
    const isCur = isCurStep(f.stepId), sel = interactiveSelect && isSelected('fastener', f.id), g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(sel ? 13 : 10, 12, 12), new THREE.MeshStandardMaterial({ color: sel ? '#38bdf8' : fixColor(item, f), emissive: sel ? '#0284c7' : fixEmissive(item, f), emissiveIntensity: sel ? 0.85 : 0.55, transparent: dimPrev && !isCur && !sel, opacity: dimPrev && !isCur && !sel ? 0.35 : 1 }));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3, 1, 28, 8), new THREE.MeshStandardMaterial({ color: '#e5e7eb', metalness: 0.8 }));
    shaft.position.y = -14; g.add(head, shaft); g.position.set(...f.pos); orientFastener(g, f.n); g.userData = { kind: 'fastener', id: f.id, stepId: f.stepId };
    if (shouldAnim(f.stepId)) { g.userData.animTargetY = f.pos[1]; g.position.y = f.pos[1] + 220; }
    targetGroup.add(g);
  });
  addNoteSprites(targetGroup, item, renderStepKey, visibleIds, dimPrev);
  addDimLines(targetGroup, item, renderStepKey, visibleIds, dimPrev);
  addSiteObjects(targetGroup, item, renderStepKey);
  addLeftovers(targetGroup, item, renderStepKey);
  addGuides(targetGroup, item);
  applyViewFx(targetGroup, item);
}
function computeGroupBounds(group) { group.updateMatrixWorld(true); let box = new THREE.Box3(); group.children.forEach(c => { if (!c.userData?.site && !c.userData?.guide) box.expandByObject(c); }); if (box.isEmpty()) box = new THREE.Box3().setFromObject(group); if (box.isEmpty()) return null; const center = new THREE.Vector3(), size = new THREE.Vector3(); box.getCenter(center); box.getSize(size); return { box, center, size }; }
function computeSmartCameraFocus(group) { const b = computeGroupBounds(group); if (!b) return { target: new THREE.Vector3(0, 0, 0), pos: new THREE.Vector3(1700, 1450, 2100) }; const d = Math.max(b.size.x, b.size.y, b.size.z, 900) * 1.45; return { target: b.center, pos: new THREE.Vector3(b.center.x + d * 0.72, b.center.y + d * 0.58, b.center.z + d * 0.85) }; }
// 78-04) 成品／階段尺寸只算角材與板材本身（不含固定點、註記、尺寸線等標註圖形，也不受爆炸視圖影響）
function dataBoundsIds(item, ids) { const sub = { assemblyItems: item.assemblyItems.filter(p => ids.has(p.stepId)), extraLayers: item.extraLayers.filter(l => ids.has(l.stepId)) }; return dataBounds(sub); }
function formatBoundsText(group, prefix = '總包絡尺寸') { const ds = group.userData?.dataSize, db = ds ? dataBoundsIds(ds.item, ds.ids) : null; if (db) { const z = new THREE.Vector3(); db.getSize(z); return `${prefix}：${Math.round(z.x)} × ${Math.round(z.z)} × ${Math.round(z.y)} mm (寬×深×高)`; } const b = computeGroupBounds(group); return b ? `${prefix}：${Math.round(b.size.x)} × ${Math.round(b.size.z)} × ${Math.round(b.size.y)} mm (寬×深×高)` : `${prefix}：—`; }

// 編輯模式 3D 引擎
const editCanvasWrap = document.getElementById('edit-canvas-wrap');
const editScene = new THREE.Scene(); editScene.background = new THREE.Color('#eceef1');
const editPerspCamera = new THREE.PerspectiveCamera(45, 1, 10, 35000); editPerspCamera.position.set(1700, 1450, 2100);
const editOrthoCamera = new THREE.OrthographicCamera(-1200, 1200, 1200, -1200, -25000, 35000);
let editCamera = editPerspCamera, editOrthoHalfH = 1200, orthoBaseDir = null;
const editRenderer = new THREE.WebGLRenderer({ antialias: true }); editRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
editCanvasWrap.appendChild(editRenderer.domElement);
editScene.add(new THREE.AmbientLight(0xffffff, 1.2), new THREE.HemisphereLight(0xffffff, 0xe9ebef, 1.7));
const editDirLight = new THREE.DirectionalLight(0xffffff, 1.0); editDirLight.position.set(1500, 3200, 1600); editScene.add(editDirLight);
editScene.add(new THREE.GridHelper(3600, 36, 0xb9bdc6, 0xdcdfe5));
const editOrbit = new OrbitControls(editCamera, editRenderer.domElement); editOrbit.enableDamping = true; editOrbit.dampingFactor = 0.08;
const editContentGroup = new THREE.Group(); editScene.add(editContentGroup);
const snapGuideGroup = new THREE.Group(); editScene.add(snapGuideGroup);
const clearSnapGuides = () => disposeGroup(snapGuideGroup);
const transformControls = new TransformControls(editCamera, editRenderer.domElement);

function updateEditCameraAspect() {
  const w = editCanvasWrap.clientWidth, h = editCanvasWrap.clientHeight; if (w <= 0 || h <= 0) return;
  const aspect = w / h; editPerspCamera.aspect = aspect; editPerspCamera.updateProjectionMatrix();
  editOrthoCamera.left = -editOrthoHalfH * aspect; editOrthoCamera.right = editOrthoHalfH * aspect; editOrthoCamera.top = editOrthoHalfH; editOrthoCamera.bottom = -editOrthoHalfH; editOrthoCamera.updateProjectionMatrix();
  editRenderer.setSize(w, h, false); editRenderer.domElement.style.width = '100%'; editRenderer.domElement.style.height = '100%';
}
function switchEditCamera(toOrtho, lbl) {
  const next = toOrtho ? editOrthoCamera : editPerspCamera;
  if (editCamera !== next) { editCamera = next; editOrbit.object = editCamera; transformControls.camera = editCamera; }
  document.getElementById('cam-mode-pill').textContent = lbl || (toOrtho ? '正交視角' : '透視視角');
}
editOrbit.addEventListener('change', () => {
  if (editCamera === editOrthoCamera && orthoBaseDir) {
    const curDir = editOrthoCamera.position.clone().sub(editOrbit.target).normalize();
    if (curDir.angleTo(orthoBaseDir) > 0.015) {
      const dist = (editOrthoHalfH / Math.max(0.05, editOrthoCamera.zoom)) / Math.tan(degToRad(editPerspCamera.fov / 2));
      editPerspCamera.position.copy(editOrbit.target).addScaledVector(curDir, dist);
      orthoBaseDir = null; switchEditCamera(false, '透視視角'); editOrbit.update();
    }
  }
});
function setEditCameraView(preset) {
  const b = preset === 'top' || preset === 'front' || preset === 'side' ? viewBounds() : computeGroupBounds(editContentGroup), c = b ? b.center : new THREE.Vector3(0, 0, 0), maxDim = b ? Math.max(b.size.x, b.size.y, b.size.z, 900) : 1400;
  if (preset === 'top' || preset === 'front' || preset === 'side') {
    editOrthoHalfH = maxDim * 0.78; editOrthoCamera.zoom = 1; orthoBaseDir = null;
    switchEditCamera(true, preset === 'top' ? '正交・上視圖' : preset === 'front' ? '正交・前視圖' : '正交・側視圖'); updateEditCameraAspect();
    if (preset === 'top') editOrthoCamera.position.set(c.x, c.y + 4000, c.z + 0.01);
    else if (preset === 'front') editOrthoCamera.position.set(c.x, c.y, c.z + 4000);
    else editOrthoCamera.position.set(c.x + 4000, c.y, c.z);
    editOrbit.target.copy(c); editOrbit.update(); orthoBaseDir = editOrthoCamera.position.clone().sub(c).normalize();
  } else { orthoBaseDir = null; switchEditCamera(false, '透視・等角視圖'); const d = maxDim * 1.55; editPerspCamera.position.set(c.x + d * 0.72, c.y + d * 0.58, c.z + d * 0.85); editOrbit.target.copy(c); editOrbit.update(); }
}
function focusSelectedObjects() {
  if (!appState.selectedObjs.length) return showToast('請先選取至少一個物件', 'warning');
  const box = new THREE.Box3(); appState.selectedObjs.forEach(ref => { const m = editContentGroup.children.find(c => c.userData?.kind === ref.kind && c.userData?.id === ref.id); if (m) box.expandByObject(m); });
  if (box.isEmpty()) return;
  const c = new THREE.Vector3(), s = new THREE.Vector3(); box.getCenter(c); box.getSize(s); const maxDim = Math.max(s.x, s.y, s.z, 350);
  if (editCamera === editOrthoCamera && orthoBaseDir) { editOrthoHalfH = maxDim * 0.85; editOrthoCamera.zoom = 1; updateEditCameraAspect(); editOrthoCamera.position.copy(c).addScaledVector(orthoBaseDir, 4000); }
  else { const d = maxDim * 1.8; editPerspCamera.position.set(c.x + d * 0.65, c.y + d * 0.55, c.z + d * 0.75); }
  editOrbit.target.copy(c); editOrbit.update();
}
function drawSnapPlaneGuide(axis, coord, c) {
  const s = 900, pts = axis === 'x' ? [coord, c.y - s, c.z, coord, c.y + s, c.z, coord, c.y, c.z - s, coord, c.y, c.z + s] : axis === 'y' ? [c.x - s, coord, c.z, c.x + s, coord, c.z, c.x, coord, c.z - s, c.x, coord, c.z + s] : [c.x - s, c.y, coord, c.x + s, c.y, coord, c.x, c.y - s, coord, c.x, c.y + s, coord];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  snapGuideGroup.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x12a36b, transparent: true, opacity: 0.95 })));
}
let snapBadgeTimer = null, dragAnchorStart = null, multiDragFollowers = [];
function applyMagneticSnapping(dragObj) {
  clearSnapGuides(); if (!appState.magneticSnap || transformControls.mode !== 'translate') return;
  dragObj.updateMatrixWorld(true);
  const dragBox = new THREE.Box3().setFromObject(dragObj), TH = snapTol(dragObj), PROX = 160;
  let bestDx = null, bestDy = null, bestDz = null, pX = null, pY = null, pZ = null;
  const tryA = (cd, nd, pl, cp) => (Math.abs(nd) <= TH && (cd === null || Math.abs(nd) < Math.abs(cd))) ? [nd, pl] : [cd, cp];
  [bestDy, pY] = tryA(bestDy, -dragBox.min.y, 0, pY);
  const selSet = new Set(appState.selectedObjs.map(s => selKey(s.kind, s.id)));
  const wB = wNow(), wS = [null, null, null], wC = [0, 1, 2].map(k => (dragBox.min.getComponent(k) + dragBox.max.getComponent(k)) / 2);
  wB.forEach(w => [0, 1, 2].forEach(a => { if (![0, 1, 2].every(k => k === a || (dragBox.max.getComponent(k) > w.min[k] + 1 && dragBox.min.getComponent(k) < w.max[k] - 1))) return;
    [[w.max[a] - dragBox.min.getComponent(a), 1, w.max[a]], [w.min[a] - dragBox.max.getComponent(a), -1, w.min[a]]].forEach(([d, sg, p]) => { if (Math.abs(d) > TH * (a === 1 ? 1 : 2.4) || (wS[a] && Math.abs(wS[a][0]) <= Math.abs(d)) || (!wAlt && !wInner(wB, w, a, sg, wC))) return; wS[a] = [d, p]; }); }));
  for (const other of editContentGroup.children) { if (other.userData?.site) continue;
    if (other === dragObj || (other.userData?.kind !== 'wood' && other.userData?.kind !== 'layer' && !other.userData?.site) || selSet.has(selKey(other.userData.kind, other.userData.id))) continue;
    const o = new THREE.Box3().setFromObject(other);
    if (dragBox.max.y + PROX >= o.min.y && dragBox.min.y - PROX <= o.max.y && dragBox.max.z + PROX >= o.min.z && dragBox.min.z - PROX <= o.max.z) [[o.max.x - dragBox.min.x, o.max.x], [o.min.x - dragBox.max.x, o.min.x], [o.min.x - dragBox.min.x, o.min.x], [o.max.x - dragBox.max.x, o.max.x]].forEach(([d, p]) => { [bestDx, pX] = tryA(bestDx, d, p, pX); });
    if (dragBox.max.x + PROX >= o.min.x && dragBox.min.x - PROX <= o.max.x && dragBox.max.z + PROX >= o.min.z && dragBox.min.z - PROX <= o.max.z) [[o.max.y - dragBox.min.y, o.max.y], [o.min.y - dragBox.max.y, o.min.y], [o.min.y - dragBox.min.y, o.min.y], [o.max.y - dragBox.max.y, o.max.y]].forEach(([d, p]) => { [bestDy, pY] = tryA(bestDy, d, p, pY); });
    if (dragBox.max.x + PROX >= o.min.x && dragBox.min.x - PROX <= o.max.x && dragBox.max.y + PROX >= o.min.y && dragBox.min.y - PROX <= o.max.y) [[o.max.z - dragBox.min.z, o.max.z], [o.min.z - dragBox.max.z, o.min.z], [o.min.z - dragBox.min.z, o.min.z], [o.max.z - dragBox.max.z, o.max.z]].forEach(([d, p]) => { [bestDz, pZ] = tryA(bestDz, d, p, pZ); });
  }
  farAlign(dragObj, dragBox, selSet, (d, p) => { [bestDx, pX] = tryA(bestDx, d, p, pX); }, (d, p) => { [bestDz, pZ] = tryA(bestDz, d, p, pZ); });
  guideSnapList().forEach(gd => { const a = gd.axis === 'x' ? 'x' : gd.axis === 'y' ? 'y' : 'z', c = (dragBox.min[a] + dragBox.max[a]) / 2; [gd.v - dragBox.min[a], gd.v - dragBox.max[a], gd.v - c].forEach(d => { if (a === 'x') [bestDx, pX] = tryA(bestDx, d, gd.v, pX); else if (a === 'y') [bestDy, pY] = tryA(bestDy, d, gd.v, pY); else [bestDz, pZ] = tryA(bestDz, d, gd.v, pZ); }); });
  const wBest = (a, d, p) => wS[a] && (d === null || Math.abs(wS[a][0]) / (a === 1 ? 1 : 2.4) <= Math.abs(d)) ? wS[a] : [d, p];
  [bestDx, pX] = wBest(0, bestDx, pX); [bestDy, pY] = wBest(1, bestDy, pY); [bestDz, pZ] = wBest(2, bestDz, pZ);
  let snapped = false;
  if (bestDx !== null) { dragObj.position.x += bestDx; snapped = true; } if (bestDy !== null) { dragObj.position.y += bestDy; snapped = true; } if (bestDz !== null) { dragObj.position.z += bestDz; snapped = true; }
  const badge = document.getElementById('snap-badge');
  if (snapped) { if (pX !== null) drawSnapPlaneGuide('x', pX, dragObj.position); if (pY !== null) drawSnapPlaneGuide('y', pY, dragObj.position); if (pZ !== null) drawSnapPlaneGuide('z', pZ, dragObj.position); badge.classList.add('active'); if (snapBadgeTimer) clearTimeout(snapBadgeTimer); snapBadgeTimer = setTimeout(() => badge.classList.remove('active'), 500); }
}
transformControls.addEventListener('dragging-changed', (e) => {
  editOrbit.enabled = !e.value;
  if (e.value) {
    pushUndoSnapshot(transformControls.mode === 'rotate' ? '旋轉物件' : '移動物件');
    const anchor = transformControls.object; dragAnchorStart = anchor ? anchor.position.clone() : null; multiDragFollowers = [];
    if (anchor && appState.selectedObjs.length > 1 && transformControls.mode === 'translate') {
      const item = getCurrentItem(); appState.selectedObjs.forEach(ref => { const m = editContentGroup.children.find(c => c.userData?.kind === ref.kind && c.userData?.id === ref.id); if (m && m !== anchor) multiDragFollowers.push({ mesh: m, data: getObjectData(item, ref), startPos: m.position.clone() }); });
    }
  } else { clearSnapGuides(); dragAnchorStart = null; multiDragFollowers = []; saveLibraryToStorage(); document.getElementById('edit-dims-hud').textContent = formatBoundsText(editContentGroup); }
});
transformControls.addEventListener('objectChange', () => {
  if (!appState.selectedObjs.length || !transformControls.object) return;
  const o = transformControls.object; if (transformControls.dragging) { applyMagneticSnapping(o); if (transformControls.mode === 'translate') wGizmo?.(o); }
  const item = getCurrentItem(), primary = appState.selectedObjs[appState.selectedObjs.length - 1], data = getObjectData(item, primary);
  if (!data) return;
  data.pos = [Math.round(o.position.x * 10) / 10, Math.round(o.position.y * 10) / 10, Math.round(o.position.z * 10) / 10];
  if (data.rot) data.rot = [o.rotation.x, o.rotation.y, o.rotation.z];
  if (dragAnchorStart && multiDragFollowers.length && transformControls.mode === 'translate') {
    const delta = o.position.clone().sub(dragAnchorStart);
    multiDragFollowers.forEach(f => { f.mesh.position.copy(f.startPos).add(delta); if (f.data) f.data.pos = [Math.round(f.mesh.position.x * 10) / 10, Math.round(f.mesh.position.y * 10) / 10, Math.round(f.mesh.position.z * 10) / 10]; });
  }
  syncInspectorInputs(data);
});
editScene.add(transformControls);
new ResizeObserver(updateEditCameraAspect).observe(editCanvasWrap);

const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(); let editDownXY = { x: 0, y: 0 };
editRenderer.domElement.addEventListener('pointerdown', (e) => { editDownXY = { x: e.clientX, y: e.clientY }; });
editRenderer.domElement.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch' || Math.hypot(e.clientX - editDownXY.x, e.clientY - editDownXY.y) > 5 || transformControls.dragging) return; editTap(e); });
function editTap(e) {
  if (appState.viewMode !== 'edit' || appState.editStep !== 3) return;
  if (handleNoteClick(e) || handleRelClick(e)) return;
  const item = getCurrentItem(), rect = editRenderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, editCamera);
  if (appState.assemblyTool === 'fastener') {
    const hits = [surfPick(e, true)].filter(Boolean); if (!hits.length && e.pointerType === 'touch') showToast('這附近沒有料，點近一點', 'warning'); if (hits.length) { pushUndoSnapshot('放置固定點'); const fp = fastenerPlace(hits[0]); item.fasteners.push({ id: uid('fix'), stepId: appState.activeSubStepId, pos: fp.pos, n: fp.n, label: '固定點', ...fixTypeProps(item) }); saveLibraryToStorage(); renderAll(false); if (e.pointerType === 'touch') showToast('已放固定點'); }
    return;
  }
  const pickables = editContentGroup.children.filter(c => { const k = c.userData?.kind; return (k === 'wood' || k === 'layer' || k === 'fastener') && !(appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId); });
  const hits = tolPick(e, pickables, true);
  if (hits.length) { let root = hits[0].object; while (root.parent && root.parent !== editContentGroup) root = root.parent; toggleObjectSelection({ kind: root.userData.kind, id: root.userData.id }, e.shiftKey); }
  else if (!e.shiftKey) { appState.selectedObjs = []; refreshStep3SelectionUI(); }
}
function toggleObjectSelection(ref, add) { if (add || multiOn) { const i = appState.selectedObjs.findIndex(s => s.kind === ref.kind && s.id === ref.id); if (i >= 0) appState.selectedObjs.splice(i, 1); else appState.selectedObjs.push(ref); } else appState.selectedObjs = [ref]; refreshStep3SelectionUI(); }
function refreshStep3SelectionUI() { buildEditScene(false); renderRightInspector(); updateObjectListHighlight(); }
function buildEditScene(reframe = false) {
  const item = getCurrentItem(); transformControls.detach(); clearSnapGuides();
  const nodeKey = appState.editStep === 1 ? 'raw' : appState.editStep === 2 ? cutKey() : appState.activeSubStepId;
  populateNodeObjects(editContentGroup, item, nodeKey, { interactiveSelect: appState.editStep === 3, dimPrev: appState.editStep === 3 && (appState.dimPreviousSteps || appState.assemblyTool === 'paint'), respectHidden: appState.editStep === 3, showAll: appState.editStep === 3 && (appState.assemblyTool === 'paint' || appState.splitMode) });
  if (reframe && !(appState.editStep === 3 && applyStepCamToEdit(item, appState.activeSubStepId))) { orthoBaseDir = null; switchEditCamera(false, '透視視角'); const f = computeSmartCameraFocus(editContentGroup); editPerspCamera.position.copy(f.pos); editOrbit.target.copy(f.target); editOrbit.update(); }
  if (appState.editStep === 3 && appState.selectedObjs.length && appState.assemblyTool !== 'fastener' && appState.assemblyTool !== 'note' && appState.assemblyTool !== 'paint' && appState.assemblyTool !== 'dim') {
    const primary = appState.selectedObjs[appState.selectedObjs.length - 1], m = editContentGroup.children.find(c => c.userData?.kind === primary.kind && c.userData?.id === primary.id);
    if (m) { transformControls.attach(m); transformControls.setMode(primary.kind === 'fastener' ? 'translate' : appState.assemblyTool); transformControls.setTranslationSnap(appState.magneticSnap ? null : 5); transformControls.setRotationSnap(degToRad(15)); }
  }
  const isFixMode = appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'fastener';
  editCanvasWrap.classList.toggle('fastener-cursor', isFixMode || (appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'note')); document.getElementById('note-banner')?.classList.toggle('visible', appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'note'); syncEditOverlays(); document.getElementById('fastener-banner').classList.toggle('visible', isFixMode);
  const guide = document.getElementById('empty-guide'), gTxt = document.getElementById('empty-guide-text');
  if (!editContentGroup.children.length) { guide.classList.add('visible'); gTxt.textContent = appState.editStep === 1 ? '目前尚無原料。請在左側輸入規格與支數後點擊「加入原料清單」。' : appState.editStep === 2 ? '目前尚無裁切計畫。請在左側選擇原料並設定加工件目標長度與支數。' : '這一步還沒有東西。按工具列的「放角材」放第一支料，或從左側欄的「板材與構件」放入板材。'; }
  else guide.classList.remove('visible');
  document.getElementById('edit-dims-hud').textContent = formatBoundsText(editContentGroup, appState.editStep === 1 ? '原料區尺寸' : appState.editStep === 2 ? '加工展開尺寸' : '目前階段總尺寸');
}

// =========================================================================
// 大畫布流程總覽 (J1–J3 獨立置頂階段標題層＋精簡模式高辨識；K1–K3 未相連分段低調標籤)
// =========================================================================
const bigWorkspace = document.getElementById('big-canvas-workspace'), bigViewport = document.getElementById('big-canvas-viewport');
const flowGroupsStage = document.getElementById('flow-groups-stage'), flowEdgesStage = document.getElementById('flow-edges-stage'), flowNodesStage = document.getElementById('flow-nodes-stage'), flowLabelsStage = document.getElementById('flow-labels-stage'), flowEdgesGroup = document.getElementById('flow-edges-group');
const minimapEl = document.getElementById('flow-minimap'), minimapBody = document.getElementById('minimap-body'), minimapCanvas = document.getElementById('minimap-canvas'), minimapCtx = minimapCanvas.getContext('2d');
const flowDpr = Math.min(window.devicePixelRatio || 1, 2);
const flowRenderer = new THREE.WebGLRenderer({ antialias: true }); flowRenderer.setPixelRatio(1);
let curFlowW = Math.round(CARD_VP_W * flowDpr), curFlowH = Math.round(CARD_VP_H * flowDpr); flowRenderer.setSize(curFlowW, curFlowH, false);
const viewTransform = { x: 40, y: 50, scale: 0.8 };
let targetTransform = null, flowNodes = [], tourTimer = null, wasCompactMode = false, minimapBounds = null;

function buildVisibleFlowNodeDefs(item) {
  const { results } = computeCuttingPlan(item);
  const totalRaw = item.rawMaterials.reduce((s, r) => s + r.qty, 0), totalCuts = item.cutRequests.reduce((s, c) => s + c.qty, 0);
  const yieldTxt = results[0] ? `${results[0].yieldRate}%` : '0%', rawSpec = item.rawMaterials[0] ? `${item.rawMaterials[0].h}×${item.rawMaterials[0].w}×${item.rawMaterials[0].length}mm` : '未定義';
  const collapsedSet = new Set(item.collapsedPhases || []);
  const defs = [
    { key: 'raw', renderStepKey: 'raw', pill: 'STEP 1', kind: 'raw', phase: '', title: '原料準備', editStep: 1, desc: '準備施工所需之原料規格與總支數。', stats: [`原料 ${totalRaw} 支`, rawSpec, ...(stockTotal(item) ? [`板材構件 ${stockTotal(item)} 件`] : [])] },
    { key: 'cut', renderStepKey: 'cut', pill: 'STEP 2', kind: 'cut', phase: '', title: '原料裁切加工', editStep: 2, desc: `依規格裁切原料（鋸路 ${item.kerf}mm），紅色為餘料。`, stats: [`加工件 ${totalCuts} 支`, `利用率 ${yieldTxt}`] }
  ];
  const steps = item.assemblySteps;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i], p = (s.phase || '').trim();
    if (p && collapsedSet.has(p)) {
      let j = i; while (j + 1 < steps.length && (steps[j + 1].phase || '').trim() === p) j++;
      const gs = steps.slice(i, j + 1), idSet = new Set(gs.map(x => x.id));
      const w = item.assemblyItems.filter(x => idSet.has(x.stepId)).length, l = item.extraLayers.filter(x => idSet.has(x.stepId)).length, f = item.fasteners.filter(x => idSet.has(x.stepId)).length;
      const chips = [`${gs.length} 步驟`]; if (w) chips.push(`+加工件 ${w}`); if (l) chips.push(`+構件 ${l}`); if (f) chips.push(`+固定點 ${f}`);
      defs.push({ key: phaseNodeKey(p), renderStepKey: gs[gs.length - 1].id, animateStepIds: idSet, pill: '階段摘要', kind: 'phaseSummary', phase: p, title: p, editStep: 3, subId: gs[0].id, stepCount: gs.length, desc: `包含 3-${i + 1}～3-${j + 1}（共 ${gs.length} 步）：${gs.map(x => x.title).join(' → ')}`, stats: chips });
      i = j;
    } else {
      const w = item.assemblyItems.filter(x => x.stepId === s.id).length, l = item.extraLayers.filter(x => x.stepId === s.id).length, f = item.fasteners.filter(x => x.stepId === s.id).length;
      const chips = []; if (w) chips.push(`+加工件 ${w}`); if (l) chips.push(`+構件 ${l}`); if (f) chips.push(`+固定點 ${f}`); if (!chips.length) chips.push('尚未放置物件');
      defs.push({ key: s.id, renderStepKey: s.id, animateStepIds: new Set([s.id]), pill: `STEP 3-${i + 1}`, kind: 'sub', phase: p, title: s.title, editStep: 3, subId: s.id, desc: s.desc || '自訂施工子步驟', stats: chips });
    }
  }
  return defs;
}

// H2 + H5 + K1 + K2: 計算多段式外框、連接帶，並以 BFS 判定未與第一段相連的分段 (isDetached)
function computeAllPhaseSegments(item, nodeList, posMap) {
  const segments = [], bridges = [];
  const allCards = nodeList.map(n => ({ key: n.key, kind: n.kind, phase: n.kind === 'sub' ? (n.phase || '') : '', pos: posMap[n.key] })).filter(c => c.pos);
  const phaseOrder = []; allCards.forEach(c => { if (c.phase && !phaseOrder.includes(c.phase)) phaseOrder.push(c.phase); });
  const rectOverlapsForeign = (rx1, ry1, rx2, ry2, phase) => allCards.some(c => c.phase !== phase && !(c.pos.x + CARD_W <= rx1 + 2 || c.pos.x >= rx2 - 2 || c.pos.y + CARD_H <= ry1 + 2 || c.pos.y >= ry2 - 2));

  for (const phase of phaseOrder) {
    const pCards = allCards.filter(c => c.phase === phase), theme = getPhaseTheme(item, phase), runs = [];
    for (const c of pCards) {
      let merged = false;
      for (const run of runs) {
        const sameRow = Math.abs(c.pos.y - run.baseY) <= CARD_H * 0.4;
        const gapX = Math.max(run.minX - (c.pos.x + CARD_W), c.pos.x - run.maxX);
        if (sameRow && gapX <= CARD_W * 0.55) {
          const nMinX = Math.min(run.minX, c.pos.x), nMaxX = Math.max(run.maxX, c.pos.x + CARD_W), nMinY = Math.min(run.minY, c.pos.y), nMaxY = Math.max(run.maxY, c.pos.y + CARD_H);
          if (!rectOverlapsForeign(nMinX - PHASE_PAD_X, nMinY - PHASE_PAD_BOT, nMaxX + PHASE_PAD_X, nMaxY + PHASE_PAD_BOT, phase)) {
            run.minX = nMinX; run.maxX = nMaxX; run.minY = nMinY; run.maxY = nMaxY; run.cards.push(c); merged = true; break;
          }
        }
      }
      if (!merged) runs.push({ baseY: c.pos.y, minX: c.pos.x, maxX: c.pos.x + CARD_W, minY: c.pos.y, maxY: c.pos.y + CARD_H, cards: [c] });
    }

    // 先偵測各分段間可建立的視覺連接帶，再用 BFS 判定哪些分段與第 0 段相連 (K2)
    const adj = runs.map(() => []), bridgePairs = [];
    for (let i = 0; i < runs.length; i++) {
      for (let j = i + 1; j < runs.length; j++) {
        const topR = runs[i].minY <= runs[j].minY ? runs[i] : runs[j], botR = runs[i].minY <= runs[j].minY ? runs[j] : runs[i];
        const ovL = Math.max(topR.minX - PHASE_PAD_X, botR.minX - PHASE_PAD_X), ovR = Math.min(topR.maxX + PHASE_PAD_X, botR.maxX + PHASE_PAD_X);
        const vGapRaw = botR.minY - topR.maxY;
        if (ovR - ovL >= 60 && vGapRaw >= -8 && vGapRaw <= GAP_Y + 46 && !rectOverlapsForeign(ovL, topR.maxY + 2, ovR, botR.minY - 2, phase)) {
          adj[i].push(j); adj[j].push(i); bridgePairs.push([i, j]);
        }
      }
    }
    const connectedToFirst = new Set([0]), q = [0];
    while (q.length) { const u = q.shift(); adj[u].forEach(v => { if (!connectedToFirst.has(v)) { connectedToFirst.add(v); q.push(v); } }); }

    const phaseSegs = runs.map((r, sIdx) => {
      const isFirst = sIdx === 0, isDetached = !isFirst && !connectedToFirst.has(sIdx);
      const pTop = isFirst ? PHASE_PAD_TOP : isDetached ? PHASE_PAD_DETACHED : PHASE_PAD_BOT;
      return { phase, theme, totalCount: pCards.length, isFirst, isDetached, x: r.minX - PHASE_PAD_X, y: r.minY - pTop, w: (r.maxX - r.minX) + PHASE_PAD_X * 2, h: (r.maxY - r.minY) + pTop + PHASE_PAD_BOT };
    });
    segments.push(...phaseSegs);

    bridgePairs.forEach(([i, j]) => {
      const a = phaseSegs[i], b = phaseSegs[j], topS = a.y <= b.y ? a : b, botS = a.y <= b.y ? b : a;
      const ovL = Math.max(topS.x, botS.x), ovR = Math.min(topS.x + topS.w, botS.x + botS.w), vGap = botS.y - (topS.y + topS.h);
      if (ovR - ovL >= 60 && vGap >= -4 && vGap <= GAP_Y + 40) bridges.push({ phase, theme, x: ovL, y: topS.y + topS.h - 34, w: (ovR - ovL), h: vGap + 68 });
    });
  }
  return { segments, bridges };
}

// 格位計算與實測評分（維持不變，確保天花板 1100×640 保持 3 欄×2 列、>70%）
function computePositionsForCols(defs, mode, cols) {
  const posMap = {};
  if (mode === 'row') { defs.forEach((d, idx) => { posMap[d.key] = { x: 60 + idx * (CARD_W + GAP_X), y: 60 }; }); return posMap; }
  defs.forEach((d, idx) => {
    const row = Math.floor(idx / cols), colInRow = idx % cols, col = (mode === 'auto' && row % 2 === 1) ? (cols - 1 - colInRow) : colInRow;
    posMap[d.key] = { x: 60 + col * (CARD_W + GAP_X), y: 60 + row * (CARD_H + GAP_Y) };
  });
  return posMap;
}
function measureLayoutBounds(item, defs, posMap) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  defs.forEach(d => { const p = posMap[d.key]; if (!p) return; minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + CARD_W); maxY = Math.max(maxY, p.y + CARD_H); });
  computeAllPhaseSegments(item, defs, posMap).segments.forEach(r => { minX = Math.min(minX, r.x); minY = Math.min(minY, r.y); maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); });
  return { minX, minY, maxX, maxY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}
function computeLayoutPositions(item, mode = item.layoutMode || 'auto') {
  const defs = buildVisibleFlowNodeDefs(item), n = defs.length;
  if (mode === 'row' || n <= 1) return computePositionsForCols(defs, mode, n);
  const vw = bigViewport.clientWidth || Math.max(760, window.innerWidth - 280), vh = bigViewport.clientHeight || Math.max(440, window.innerHeight - 120);
  const availW = Math.max(260, vw - 64), availH = Math.max(260, vh - 66);
  let bestPos = null, bestScore = -1;
  for (let c = 1; c <= n; c++) {
    const trialPos = computePositionsForCols(defs, mode, c), b = measureLayoutBounds(item, defs, trialPos);
    if (c > 1 && b.w * MIN_FIT_SCALE > availW) break;
    const scale = Math.min(1.0, availW / b.w, availH / b.h), score = scale * (1 - 0.015 * ((c * Math.ceil(n / c) - n) / n));
    if (score > bestScore) { bestScore = score; bestPos = trialPos; }
  }
  return bestPos || computePositionsForCols(defs, mode, 1);
}
function findFreeCardPosition(item, prevKey) {
  const existing = Object.values(item.nodePositions || {}), base = (prevKey && item.nodePositions[prevKey]) ? item.nodePositions[prevKey] : (existing[existing.length - 1] || { x: 60, y: 60 });
  const stepX = CARD_W + GAP_X, stepY = CARD_H + GAP_Y, collides = (x, y) => existing.some(p => Math.abs(p.x - x) < CARD_W + 20 && Math.abs(p.y - y) < CARD_H + 20);
  const cands = [[base.x + stepX, base.y], [base.x, base.y + stepY], [base.x - stepX, base.y], [base.x + stepX, base.y + stepY], [base.x - stepX, base.y + stepY]];
  for (let r = 2; r <= 10; r++) cands.push([base.x + stepX * r, base.y], [base.x, base.y + stepY * r]);
  for (const [cx, cy] of cands) if (!collides(cx, cy)) return { x: Math.round(cx), y: Math.round(cy) };
  return { x: Math.round(base.x + stepX), y: Math.round(base.y + stepY) };
}

// J1 + J2 + K1 + K2: 背景外框畫在 flowGroupsStage (z:0)，階段標題與未相連分段標籤畫在 flowLabelsStage (z:4)
function updatePhaseGroupBoxes() {
  const item = getCurrentItem(), { segments, bridges } = computeAllPhaseSegments(item, flowNodes, item.nodePositions);
  flowGroupsStage.innerHTML = ''; flowLabelsStage.innerHTML = '';
  const styleVars = (th) => `--ph-solid:${th.solid};--ph-border:${th.border};--ph-bg:${th.bg};--ph-bg-c:${th.bgC};--ph-hdr:${th.hdr};--ph-hdr-c:${th.hdrC};--ph-text:${th.text}`;
  bridges.forEach(br => {
    const d = document.createElement('div'); d.className = 'phase-seg-bridge';
    d.setAttribute('style', `left:${br.x}px;top:${br.y}px;width:${br.w}px;height:${br.h}px;${styleVars(br.theme)}`);
    flowGroupsStage.appendChild(d);
  });
  segments.forEach(seg => {
    const box = document.createElement('div'); box.className = 'phase-seg-box';
    box.setAttribute('style', `left:${seg.x}px;top:${seg.y}px;width:${seg.w}px;height:${seg.h}px;${styleVars(seg.theme)}`);
    flowGroupsStage.appendChild(box);
    if (seg.isFirst) {
      const hdr = document.createElement('div'); hdr.className = 'phase-group-hdr';
      hdr.setAttribute('style', `left:${seg.x}px;top:${seg.y}px;width:${seg.w}px;${styleVars(seg.theme)}`);
      hdr.innerHTML = `<div class="phase-group-title"><span class="phase-dot"></span><span class="ph-name-wrap" title="階段：${esc(seg.phase)}（${seg.totalCount} 步）"><span class="ph-prefix">階段：</span>${esc(seg.phase)}<span class="ph-cnt">（${seg.totalCount} 步）</span></span></div><div class="phase-group-actions"><button class="btn btn-sm btn-ghost" data-action="rename-phase" data-phase="${esc(seg.phase)}" aria-label="重新命名階段">${ic('edit')}</button><button class="btn btn-sm" data-action="toggle-phase" data-phase="${esc(seg.phase)}">${ic('fold')}折疊</button></div>`;
      flowLabelsStage.appendChild(hdr);
    } else if (seg.isDetached) {
      const tag = document.createElement('div'); tag.className = 'phase-detached-tag';
      tag.setAttribute('style', `left:${seg.x + 8}px;top:${seg.y + 3}px;max-width:${seg.w - 16}px;${styleVars(seg.theme)}`);
      tag.title = `階段：${seg.phase}`;
      tag.innerHTML = `<span class="phase-dot"></span><span>${esc(seg.phase)}</span>`;
      flowLabelsStage.appendChild(tag);
    }
  });
}

flowLabelsStage.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]'); if (!btn) return; e.stopPropagation();
  if (btn.dataset.action === 'toggle-phase') togglePhaseCollapse(btn.dataset.phase);
  else if (btn.dataset.action === 'rename-phase') openRenamePhaseModal(btn.dataset.phase);
});

function togglePhaseCollapse(phaseName) {
  const item = getCurrentItem(); if (!phaseName) return;
  const set = new Set(item.collapsedPhases || []), collapsing = !set.has(phaseName);
  pushUndoSnapshot(`${collapsing ? '折疊' : '展開'}階段「${phaseName}」`);
  if (collapsing) { set.add(phaseName); if (item.manualLayout) { const f = item.assemblySteps.find(s => s.phase === phaseName); if (f && item.nodePositions[f.id] && !item.nodePositions[phaseNodeKey(phaseName)]) item.nodePositions[phaseNodeKey(phaseName)] = { ...item.nodePositions[f.id] }; } }
  else set.delete(phaseName);
  item.collapsedPhases = [...set]; if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  saveLibraryToStorage(); buildBigCanvasFlowchart(!item.manualLayout && !appState.userManualView);
}
function openRenamePhaseModal(oldPhase) {
  openModal({
    title: `重新命名階段「${oldPhase}」`, confirmText: '儲存名稱',
    bodyHtml: `<div class="field"><label for="m-phase-rename">新階段名稱</label><input class="input" id="m-phase-rename" value="${esc(oldPhase)}" /></div>`,
    onConfirm: () => {
      const next = document.getElementById('m-phase-rename').value.trim(); if (!next) { showToast('階段名稱不可為空', 'error'); return false; } if (next === oldPhase) return true;
      const item = getCurrentItem(); if (!checkPhaseContiguity(item.assemblySteps.map(s => ({ ...s, phase: s.phase === oldPhase ? next : s.phase }))).ok) { showToast(`已有不相鄰的同名階段「${next}」，無法合併`, 'error'); return false; }
      pushUndoSnapshot(`重新命名階段「${oldPhase}」→「${next}」`);
      item.assemblySteps.forEach(s => { if (s.phase === oldPhase) s.phase = next; }); item.collapsedPhases = (item.collapsedPhases || []).map(p => p === oldPhase ? next : p);
      if (item.nodePositions[phaseNodeKey(oldPhase)]) { item.nodePositions[phaseNodeKey(next)] = item.nodePositions[phaseNodeKey(oldPhase)]; delete item.nodePositions[phaseNodeKey(oldPhase)]; }
      saveLibraryToStorage(); renderAll(false); showToast(`階段已更名為「${next}」`);
    }
  });
}

function applyMinimapPosition() {
  if (!appState.minimapCustomPos) return;
  const vw = bigViewport.clientWidth || 900, vh = bigViewport.clientHeight || 550, mw = minimapEl.offsetWidth || 200, mh = minimapEl.offsetHeight || 152;
  minimapEl.style.left = `${Math.max(8, Math.min(vw - mw - 8, appState.minimapCustomPos.left))}px`;
  minimapEl.style.top = `${Math.max(8, Math.min(vh - mh - 8, appState.minimapCustomPos.top))}px`;
  minimapEl.style.right = 'auto'; minimapEl.style.bottom = 'auto';
}
function syncMinimapCollapseState() {
  if (!flowNodes.length) return;
  const item = getCurrentItem(), vw = bigViewport.clientWidth || 900, vh = bigViewport.clientHeight || 550; let allIn = true;
  for (const n of flowNodes) { const p = item.nodePositions[n.key]; if (!p) continue; if (p.x * viewTransform.scale + viewTransform.x < -8 || p.y * viewTransform.scale + viewTransform.y < -8 || (p.x + CARD_W) * viewTransform.scale + viewTransform.x > vw + 8 || (p.y + CARD_H) * viewTransform.scale + viewTransform.y > vh + 8) { allIn = false; break; } }
  const col = appState.minimapUserOverride !== null ? (appState.minimapUserOverride === 'closed') : (allIn || document.body.classList.contains('phone-ui'));
  minimapEl.classList.toggle('collapsed', col);
  const btn = document.getElementById('btn-toggle-minimap'); if (btn) btn.innerHTML = col ? ic('chevronUp') : ic('chevronDown');
  applyMinimapPosition();
}

function applyStageTransform() {
  const t = `translate(${viewTransform.x}px,${viewTransform.y}px) scale(${viewTransform.scale})`;
  flowGroupsStage.style.transform = t; flowEdgesStage.style.transform = t; flowNodesStage.style.transform = t; flowLabelsStage.style.transform = t;
  bigViewport.style.backgroundPosition = `${viewTransform.x}px ${viewTransform.y}px`;
  const gs = Math.max(10, 24 * viewTransform.scale); bigViewport.style.backgroundSize = `${gs}px ${gs}px`;
  document.getElementById('zoom-label').textContent = `${Math.round(viewTransform.scale * 100)}%`;

  // J1 + J2: 精簡模式下反向補償階段字級與外框邊線粗細
  const isCompact = viewTransform.scale < SEMANTIC_ZOOM_THRESHOLD;
  if (isCompact) {
    const s = Math.max(0.18, viewTransform.scale);
    bigViewport.style.setProperty('--phase-compact-fs', `${Math.min(48, Math.max(30, Math.round(11.5 / s)))}px`);
    bigViewport.style.setProperty('--phase-compact-bw', `${Math.min(12, Math.max(4, Math.round(2.6 / s)))}px`);
  }
  if (isCompact !== wasCompactMode) { wasCompactMode = isCompact; bigViewport.classList.toggle('semantic-compact', isCompact); if (!isCompact) flowNodes.forEach(n => { n.needsRender = true; }); }
  syncMinimapCollapseState(); renderMinimap();
}
function zoomBigCanvasAt(factor, cx, cy, isManual = true) {
  if (isManual) appState.userManualView = true; targetTransform = null;
  const prev = viewTransform.scale, next = Math.min(1.8, Math.max(0.18, prev * factor));
  viewTransform.x = cx - (cx - viewTransform.x) * (next / prev); viewTransform.y = cy - (cy - viewTransform.y) * (next / prev);
  viewTransform.scale = next; applyStageTransform();
}

function renderMinimap() {
  if (appState.viewMode !== 'overview' || !flowNodes.length || minimapEl.classList.contains('collapsed')) return;
  const item = getCurrentItem(), mw = minimapCanvas.width, mh = minimapCanvas.height; minimapCtx.clearRect(0, 0, mw, mh);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const { segments, bridges } = computeAllPhaseSegments(item, flowNodes, item.nodePositions);
  segments.forEach(r => { minX = Math.min(minX, r.x); minY = Math.min(minY, r.y); maxX = Math.max(maxX, r.x + r.w); maxY = Math.max(maxY, r.y + r.h); });
  flowNodes.forEach(n => { const p = item.nodePositions[n.key]; if (!p) return; minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x + CARD_W); maxY = Math.max(maxY, p.y + CARD_H); });
  const vw = bigViewport.clientWidth || 900, vh = bigViewport.clientHeight || 550;
  const visL = -viewTransform.x / viewTransform.scale, visT = -viewTransform.y / viewTransform.scale, visW = vw / viewTransform.scale, visH = vh / viewTransform.scale;
  minX = Math.min(minX, visL) - 80; minY = Math.min(minY, visT) - 80; maxX = Math.max(maxX, visL + visW) + 80; maxY = Math.max(maxY, visT + visH) + 80;
  const worldW = Math.max(1, maxX - minX), worldH = Math.max(1, maxY - minY), pad = 8, sc = Math.min((mw - pad * 2) / worldW, (mh - pad * 2) / worldH);
  const ox = (mw - worldW * sc) / 2 - minX * sc, oy = (mh - worldH * sc) / 2 - minY * sc;
  minimapBounds = { scale: sc, ox, oy };
  bridges.forEach(br => { minimapCtx.fillStyle = br.theme.bgC; minimapCtx.fillRect(br.x * sc + ox, br.y * sc + oy, br.w * sc, br.h * sc); });
  segments.forEach(r => { minimapCtx.fillStyle = r.theme.bgC; minimapCtx.strokeStyle = r.theme.solid; minimapCtx.lineWidth = 1; minimapCtx.fillRect(r.x * sc + ox, r.y * sc + oy, r.w * sc, r.h * sc); minimapCtx.strokeRect(r.x * sc + ox, r.y * sc + oy, r.w * sc, r.h * sc); });
  const ordered = [...flowNodes].sort((a, b) => a.orderIdx - b.orderIdx);
  minimapCtx.strokeStyle = 'rgba(24,24,32,0.22)'; minimapCtx.lineWidth = 1; minimapCtx.beginPath();
  ordered.forEach((n, i) => { const p = item.nodePositions[n.key]; if (!p) return; const cx = (p.x + CARD_W / 2) * sc + ox, cy = (p.y + CARD_H / 2) * sc + oy; if (i === 0) minimapCtx.moveTo(cx, cy); else minimapCtx.lineTo(cx, cy); });
  minimapCtx.stroke();
  ordered.forEach(n => { const p = item.nodePositions[n.key]; if (!p) return; minimapCtx.fillStyle = n.el.classList.contains('highlight') ? '#e5590f' : n.kind === 'phaseSummary' ? '#0f9f8f' : n.kind === 'sub' ? '#a4a8b2' : '#6f737d'; minimapCtx.fillRect(p.x * sc + ox, p.y * sc + oy, Math.max(4, CARD_W * sc), Math.max(4, CARD_H * sc)); });
  minimapCtx.fillStyle = 'rgba(24,24,32,0.05)'; minimapCtx.strokeStyle = '#1c1d21'; minimapCtx.lineWidth = 1.4;
  minimapCtx.fillRect(visL * sc + ox, visT * sc + oy, visW * sc, visH * sc); minimapCtx.strokeRect(visL * sc + ox, visT * sc + oy, visW * sc, visH * sc);
}

function jumpFromMinimap(cx, cy) { if (!minimapBounds) return; const r = minimapCanvas.getBoundingClientRect(), wx = (cx - r.left - minimapBounds.ox) / minimapBounds.scale, wy = (cy - r.top - minimapBounds.oy) / minimapBounds.scale; appState.userManualView = true; targetTransform = null; stopTour(); viewTransform.x = bigViewport.clientWidth / 2 - wx * viewTransform.scale; viewTransform.y = bigViewport.clientHeight / 2 - wy * viewTransform.scale; applyStageTransform(); }
let minimapJumpDrag = false;
minimapBody.addEventListener('pointerdown', (e) => { e.stopPropagation(); minimapJumpDrag = true; jumpFromMinimap(e.clientX, e.clientY); });
window.addEventListener('pointermove', (e) => { if (minimapJumpDrag) jumpFromMinimap(e.clientX, e.clientY); });
window.addEventListener('pointerup', () => { minimapJumpDrag = false; });
document.getElementById('btn-toggle-minimap').addEventListener('click', (e) => { e.stopPropagation(); const nowCol = !minimapEl.classList.contains('collapsed'); appState.minimapUserOverride = nowCol ? 'closed' : 'open'; syncMinimapCollapseState(); renderMinimap(); if (!appState.userManualView && !nowCol) fitAllNodes(true); });
document.getElementById('minimap-hdr').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  if (minimapEl.classList.contains('collapsed')) { appState.minimapUserOverride = 'open'; syncMinimapCollapseState(); renderMinimap(); if (!appState.userManualView) fitAllNodes(true); return; }
  e.stopPropagation(); const vpR = bigViewport.getBoundingClientRect(), mR = minimapEl.getBoundingClientRect(), offX = e.clientX - mR.left, offY = e.clientY - mR.top;
  const onM = (ev) => { appState.minimapCustomPos = { left: Math.max(8, Math.min(vpR.width - mR.width - 8, ev.clientX - vpR.left - offX)), top: Math.max(8, Math.min(vpR.height - mR.height - 8, ev.clientY - vpR.top - offY)) }; applyMinimapPosition(); };
  const onU = () => { window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU); };
  window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU);
});

function updateActiveFlowCardVisuals() { flowNodes.forEach(n => { const a = n.key === appState.activeFlowCardKey; n.el.classList.toggle('vp-active', a); n.controls.enableZoom = a; const t = n.viewportEl.querySelector('.viewport-tag'); if (t) t.textContent = document.body.classList.contains('touch-ui') ? '單指轉動模型，兩指縮放流程圖' : a ? '3D 已啟用 (滾輪縮放模型)' : '點擊啟用滾輪縮放 (或按 Ctrl)'; }); }
function updateTourProgressUI() { const p = document.getElementById('tour-progress'), tot = flowNodes.length; p.textContent = (appState.tourIndex >= 0 && appState.tourIndex < tot) ? `第 ${appState.tourIndex + 1} / ${tot} 步` : `共 ${tot} 步`; }
function destroyFlowNodes() { flowNodes.forEach(n => { n.controls.dispose(); disposeObjectTree(n.scene); n.scene.clear(); }); flowNodes = []; flowGroupsStage.innerHTML = ''; flowLabelsStage.innerHTML = ''; flowNodesStage.innerHTML = ''; flowEdgesGroup.innerHTML = ''; }

function buildBigCanvasFlowchart(shouldFit = true) {
  destroyFlowNodes(); appState.activeFlowCardKey = null; appState.tourIndex = -1; bigViewport.classList.toggle('no-card-intro', !shouldFit);
  const item = getCurrentItem(); pruneCollapsedPhases(item);
  const nodeDefs = buildVisibleFlowNodeDefs(item);
  if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  else nodeDefs.forEach((d, idx) => { if (!item.nodePositions[d.key]) item.nodePositions[d.key] = findFreeCardPosition(item, idx > 0 ? nodeDefs[idx - 1].key : null); });

  const tempG = new THREE.Group(); leftSkip = true; populateNodeObjects(tempG, item, nodeDefs[nodeDefs.length - 1].renderStepKey); leftSkip = false;
  const smartCam = computeSmartCameraFocus(tempG); document.getElementById('big-dims-hud').textContent = formatBoundsText(tempG, '完工成品總尺寸'); disposeGroup(tempG);

  nodeDefs.forEach((def, index) => {
    const pos = item.nodePositions[def.key], card = document.createElement('div'), isSum = def.kind === 'phaseSummary';
    card.className = `flow-card ${isSum ? 'phase-summary' : ''}`; card.style.left = `${pos.x}px`; card.style.top = `${pos.y}px`; card.style.zIndex = String(10 + index);
    if (def.phase) { card.setAttribute('data-phase-border', '1'); card.style.setProperty('--card-ph-solid', getPhaseTheme(item, def.phase).solid); }
    const badgeCls = isSum ? 'phase' : def.kind === 'sub' ? 'sub' : '';
    card.innerHTML = `<div class="flow-card-header"><div class="flow-card-title"><span class="step-badge ${badgeCls}">${esc(def.pill)}</span><span title="${esc(def.title)}">${esc(def.title)}</span></div><div class="flow-card-actions">${isSum ? `<button class="btn btn-sm btn-expand-phase">${ic('unfold')}展開</button>` : ''}<button class="btn btn-sm btn-focus-node">聚焦</button><button class="btn btn-sm btn-edit-node">編輯</button></div></div><div class="node-3d-viewport" data-key="${esc(def.key)}"><canvas class="node-2d-canvas" width="${curFlowW}" height="${curFlowH}"></canvas><button class="viewport-overlay-btn btn-reset-cam">重設視角</button><div class="viewport-tag">點擊啟用滾輪縮放 (或按 Ctrl)</div></div><div class="flow-card-footer"><div class="flow-card-desc" title="${esc(def.desc)}">${esc(def.desc)}</div><div class="footer-stats">${def.stats.map(s => `<span class="stat-chip num ${String(s).includes('固定點') ? 'anno' : ''}">${esc(s)}</span>`).join('')}${noteChipHtml(item, def)}${leftChipHtml(item, def)}</div></div>`;
    flowNodesStage.appendChild(card);

    const headerEl = card.querySelector('.flow-card-header'), viewportEl = card.querySelector('.node-3d-viewport'), canvas2d = card.querySelector('.node-2d-canvas'), ctx2d = canvas2d.getContext('2d');
    const nScene = new THREE.Scene(); nScene.add(new THREE.AmbientLight(0xffffff, 1.2), new THREE.HemisphereLight(0xffffff, 0xe9ebef, 1.7));
    const dL = new THREE.DirectionalLight(0xffffff, 1.0); dL.position.set(1400, 2800, 1600); nScene.add(dL);
    nScene.add(new THREE.GridHelper(3200, 22, 0xb9bdc6, 0xdcdfe5));
    const contentGroup = new THREE.Group(); nScene.add(contentGroup); populateNodeObjects(contentGroup, item, def.renderStepKey, { dimPrev: !!appState.stepDiff && def.kind === 'sub', ghostPrev: !!appState.stepDiff && def.kind === 'sub' });
    const nCamera = new THREE.PerspectiveCamera(42, CARD_VP_W / CARD_VP_H, 10, 30000);
    const defaultFocus = stepCamFocus(item, def.kind === 'phaseSummary' ? def.renderStepKey : def.subId) || ((def.key === 'raw' || def.kind === 'cut' || leftFocusOwn(item, def)) ? computeSmartCameraFocus(contentGroup) : smartCam);
    nCamera.position.copy(defaultFocus.pos);
    const nControls = new OrbitControls(nCamera, viewportEl);
    nControls.enableDamping = true; nControls.dampingFactor = 0.08; nControls.enableZoom = false; nControls.target.copy(defaultFocus.target); nControls.update();

    const nodeObj = { key: def.key, renderStepKey: def.renderStepKey, animateStepIds: def.animateStepIds || null, orderIdx: index, zIndex: 10 + index, kind: def.kind, phase: def.phase, el: card, viewportEl, canvas2d, ctx2d, scene: nScene, camera: nCamera, controls: nControls, contentGroup, defaultPos: defaultFocus.pos.clone(), defaultTarget: defaultFocus.target.clone(), needsRender: true };
    flowNodes.push(nodeObj);
    nControls.addEventListener('change', () => { nodeObj.needsRender = true; });
    const bringToFront = () => { appState.topZIndex++; nodeObj.zIndex = appState.topZIndex; card.style.zIndex = String(nodeObj.zIndex); };

    card.querySelector('.btn-reset-cam').addEventListener('click', (e) => { e.stopPropagation(); nCamera.position.copy(nodeObj.defaultPos); nControls.target.copy(nodeObj.defaultTarget); nControls.update(); nodeObj.needsRender = true; });
    card.querySelector('.btn-expand-phase')?.addEventListener('click', (e) => { e.stopPropagation(); togglePhaseCollapse(def.phase); });
    viewportEl.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; bringToFront(); targetTransform = null; appState.activeFlowCardKey = def.key; updateActiveFlowCardVisuals(); e.stopPropagation(); });
    viewportEl.addEventListener('wheel', (e) => { const zm = e.ctrlKey || appState.activeFlowCardKey === def.key; nControls.enableZoom = zm; if (zm) e.preventDefault(); }, { capture: true, passive: false });
    headerEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.stopPropagation(); bringToFront(); targetTransform = null; appState.activeFlowCardKey = null; updateActiveFlowCardVisuals();
      const sx = e.clientX, sy = e.clientY, ox = item.nodePositions[def.key].x, oy = item.nodePositions[def.key].y, slop = e.pointerType === 'touch' ? 10 : 3; let moved = false;
      const onM = (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) <= slop) return; moved = true;
        item.nodePositions[def.key].x = Math.round(ox + (ev.clientX - sx) / viewTransform.scale);
        item.nodePositions[def.key].y = Math.round(oy + (ev.clientY - sy) / viewTransform.scale);
        snapCardPos(item.nodePositions[def.key], card);
        card.style.left = `${item.nodePositions[def.key].x}px`; card.style.top = `${item.nodePositions[def.key].y}px`;
        updatePhaseGroupBoxes(); updateFlowEdges(); syncMinimapCollapseState(); renderMinimap();
      };
      const off = () => { window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU); window.removeEventListener('pointercancel', back); clearCardGuides(); flowDragCancel = null; };
      const onU = () => { off(); if (moved) { cardUndo109(item, def.key, ox, oy); item.manualLayout = true; saveLibraryToStorage(); } };
      const back = () => { off(); if (!moved) return; item.nodePositions[def.key].x = ox; item.nodePositions[def.key].y = oy; card.style.left = `${ox}px`; card.style.top = `${oy}px`; updatePhaseGroupBoxes(); updateFlowEdges(); syncMinimapCollapseState(); renderMinimap(); };
      window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU); window.addEventListener('pointercancel', back); flowDragCancel = back;
    });
    card.querySelector('.btn-focus-node').addEventListener('click', () => { stopTour(); bringToFront(); appState.tourIndex = index; updateTourProgressUI(); focusNode(nodeObj, true); });
    card.querySelector('.btn-edit-node').addEventListener('click', () => { stopTour(); appState.viewMode = 'edit'; appState.editStep = def.editStep; cutAct = def.cutStepId || null; if (def.subId) appState.activeSubStepId = def.subId; appState.selectedObjs = []; renderAll(true); });
  });

  updatePhaseGroupBoxes(); updateFlowEdges(); updateTourProgressUI(); renderBomDrawer();
  if (shouldFit) { appState.userManualView = false; fitAllNodes(false); } else { syncMinimapCollapseState(); renderMinimap(); }
}

function updateFlowEdges() {
  const item = getCurrentItem(); flowEdgesGroup.innerHTML = '';
  const ordered = [...flowNodes].sort((a, b) => a.orderIdx - b.orderIdx);
  for (let i = 0; i < ordered.length - 1; i++) {
    const a = ordered[i], b = ordered[i + 1], pa = item.nodePositions[a.key], pb = item.nodePositions[b.key];
    if (!pa || !pb) continue;
    const dx = pb.x - pa.x, dy = pb.y - pa.y; let d;
    if (Math.abs(dy) < CARD_H * 0.65 && dx >= CARD_W * 0.5) { const x1 = pa.x + CARD_W, y1 = pa.y + CARD_H / 2, x2 = pb.x, y2 = pb.y + CARD_H / 2, cp = Math.max(24, (x2 - x1) * 0.45); d = `M ${x1} ${y1} C ${x1 + cp} ${y1}, ${x2 - cp} ${y2}, ${x2} ${y2}`; }
    else if (Math.abs(dy) < CARD_H * 0.65 && dx <= -CARD_W * 0.5) { const x1 = pa.x, y1 = pa.y + CARD_H / 2, x2 = pb.x + CARD_W, y2 = pb.y + CARD_H / 2, cp = Math.max(24, (x1 - x2) * 0.45); d = `M ${x1} ${y1} C ${x1 - cp} ${y1}, ${x2 + cp} ${y2}, ${x2} ${y2}`; }
    else if (dy >= CARD_H * 0.5) { const x1 = pa.x + CARD_W / 2, y1 = pa.y + CARD_H, x2 = pb.x + CARD_W / 2, y2 = pb.y, mY = (y1 + y2) / 2; d = `M ${x1} ${y1} C ${x1} ${mY}, ${x2} ${mY}, ${x2} ${y2}`; }
    else if (dy <= -CARD_H * 0.5) { const x1 = pa.x + CARD_W / 2, y1 = pa.y, x2 = pb.x + CARD_W / 2, y2 = pb.y + CARD_H, mY = (y1 + y2) / 2; d = `M ${x1} ${y1} C ${x1} ${mY}, ${x2} ${mY}, ${x2} ${y2}`; }
    else { const x1 = pa.x + CARD_W, y1 = pa.y + CARD_H / 2, x2 = pb.x, y2 = pb.y + CARD_H / 2, cp = Math.max(50, Math.abs(x2 - x1) * 0.45); d = `M ${x1} ${y1} C ${x1 + cp} ${y1}, ${x2 - cp} ${y2}, ${x2} ${y2}`; }
    const p1 = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p1.setAttribute('d', d); p1.setAttribute('class', 'flow-edge-bg'); p1.setAttribute('marker-end', 'url(#arrowhead)');
    const p2 = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p2.setAttribute('d', d); p2.setAttribute('class', 'flow-edge-anim');
    flowEdgesGroup.append(p1, p2);
  }
}

var flowDragCancel = null;
let isPanning = false, panStart = { x: 0, y: 0, origX: 0, origY: 0 };
bigViewport.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.flow-card') || e.target.closest('#flow-minimap') || e.target.closest('.phase-group-hdr') || e.target.closest('.hud-hint-wrap')) return;
  targetTransform = null; stopTour(); appState.activeFlowCardKey = null; updateActiveFlowCardVisuals();
  isPanning = true; bigViewport.classList.add('panning'); panStart = { x: e.clientX, y: e.clientY, origX: viewTransform.x, origY: viewTransform.y };
});
window.addEventListener('pointermove', (e) => { if (!isPanning) return; appState.userManualView = true; viewTransform.x = panStart.origX + (e.clientX - panStart.x); viewTransform.y = panStart.origY + (e.clientY - panStart.y); applyStageTransform(); });
window.addEventListener('pointerup', () => { if (isPanning) { isPanning = false; bigViewport.classList.remove('panning'); } });
bigViewport.addEventListener('wheel', (e) => {
  if (e.target.closest('#flow-minimap')) return;
  const vp = e.target.closest('.node-3d-viewport');
  if (vp && (e.ctrlKey || vp.dataset.key === appState.activeFlowCardKey)) return;
  e.preventDefault(); const r = bigViewport.getBoundingClientRect();
  zoomBigCanvasAt(e.deltaY < 0 ? 1.1 : 0.91, e.clientX - r.left, e.clientY - r.top, true);
}, { passive: false });

function fitAllNodes(smooth = true) {
  const item = getCurrentItem(); if (!flowNodes.length) return;
  const b = measureLayoutBounds(item, flowNodes, item.nodePositions), cw = bigViewport.clientWidth || 900, ch = bigViewport.clientHeight || 550;
  const padX = 32, padTop = 20, padBot = 46;
  const calcFit = (wArea, hArea) => {
    const raw = Math.min(1.0, wArea / b.w, hArea / b.h);
    if (raw >= MIN_FIT_SCALE) return { scale: raw, tx: padX + (wArea - b.w * raw) / 2 - b.minX * raw, ty: padTop + (hArea - b.h * raw) / 2 - b.minY * raw };
    const first = [...flowNodes].sort((a, b2) => a.orderIdx - b2.orderIdx)[0], p0 = item.nodePositions[first.key] || { x: b.minX, y: b.minY };
    return { scale: MIN_FIT_SCALE, tx: padX - Math.min(b.minX, p0.x) * MIN_FIT_SCALE, ty: padTop - Math.min(b.minY, p0.y) * MIN_FIT_SCALE };
  };
  let fit = calcFit(cw - padX * 2, ch - padTop - padBot);
  if (appState.minimapUserOverride === 'open' && !appState.minimapCustomPos && fit.scale > MIN_FIT_SCALE) {
    const mmL = cw - 216, mmT = ch - 204;
    if (flowNodes.some(n => { const p = item.nodePositions[n.key]; return p && (p.x + CARD_W) * fit.scale + fit.tx > mmL && (p.y + CARD_H) * fit.scale + fit.ty > mmT; })) {
      const fR = calcFit(Math.max(240, cw - padX - 220), ch - padTop - padBot), fB = calcFit(cw - padX * 2, Math.max(220, ch - padTop - 208));
      fit = fR.scale >= fB.scale ? fR : fB;
    }
  }
  flowNodes.forEach(n => n.el.classList.remove('highlight')); appState.tourIndex = -1; updateTourProgressUI();
  if (smooth) targetTransform = { x: fit.tx, y: fit.ty, scale: fit.scale };
  else { targetTransform = null; viewTransform.x = fit.tx; viewTransform.y = fit.ty; viewTransform.scale = fit.scale; applyStageTransform(); }
}

let bigResizeTimer = null;
new ResizeObserver(() => {
  if (appState.viewMode !== 'overview' || bigViewport.clientWidth < 120) return;
  if (bigResizeTimer) clearTimeout(bigResizeTimer);
  bigResizeTimer = setTimeout(() => {
    if (appState.viewMode !== 'overview' || !flowNodes.length) return;
    if (!appState.userManualView) {
      const item = getCurrentItem();
      if (!item.manualLayout && item.layoutMode !== 'row') {
        item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
        flowNodes.forEach(n => { const p = item.nodePositions[n.key]; if (p) { n.el.style.left = `${p.x}px`; n.el.style.top = `${p.y}px`; } });
        updatePhaseGroupBoxes(); updateFlowEdges();
      }
      fitAllNodes(false);
    } else { syncMinimapCollapseState(); renderMinimap(); }
  }, 90);
}).observe(bigViewport);

function focusNode(nodeObj, triggerAnim = false) {
  const item = getCurrentItem(); flowNodes.forEach(n => n.el.classList.toggle('highlight', n === nodeObj));
  const p = item.nodePositions[nodeObj.key], ph = document.body.classList.contains('phone-ui'), fa = bigViewport.classList.contains('fa-open'), ld = document.body.classList.contains('land-ui'), cw = bigViewport.clientWidth - (fa && ld ? 200 : 0), ch = bigViewport.clientHeight - (fa && !ld ? 78 : 0), scale = Math.min(1.3, (cw * (ph ? 0.94 : 0.62)) / CARD_W, (ch * (ph ? 0.96 : 0.72)) / CARD_H);
  targetTransform = { x: cw / 2 - (p.x + CARD_W / 2) * scale, y: ch / 2 - (p.y + CARD_H / 2) * scale, scale };
  if (triggerAnim && nodeObj.animateStepIds) { populateNodeObjects(nodeObj.contentGroup, item, nodeObj.renderStepKey, { animateStepIds: nodeObj.animateStepIds, dimPrev: !!appState.stepDiff, ghostPrev: !!appState.stepDiff, curIds: nodeObj.kind === 'phaseSummary' ? nodeObj.animateStepIds : null }); nodeObj.needsRender = true; }
}
function stopTour() { if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; } bigWorkspace.classList.remove('is-touring'); const b = document.getElementById('btn-play-tour'); if (b) b.innerHTML = `${ic('play')}<span>時序導覽</span>`; }
function toggleBigCanvasTour() {
  if (tourTimer) { stopTour(); return; }
  bigWorkspace.classList.add('is-touring'); document.getElementById('btn-play-tour').innerHTML = `${ic('pause')}<span>停止導覽</span>`;
  const ordered = [...flowNodes].sort((a, b) => a.orderIdx - b.orderIdx); let idx = 0;
  const next = () => { if (idx < ordered.length) { appState.tourIndex = idx; updateTourProgressUI(); focusNode(ordered[idx], true); idx++; tourTimer = setTimeout(next, appState.tourSpeedMs); } else { stopTour(); appState.userManualView = false; fitAllNodes(true); } };
  next();
}
function stepTourBy(delta) { stopTour(); const ordered = [...flowNodes].sort((a, b) => a.orderIdx - b.orderIdx); if (!ordered.length) return; appState.tourIndex = (appState.tourIndex + delta + ordered.length) % ordered.length; updateTourProgressUI(); focusNode(ordered[appState.tourIndex], true); }

function renderBigCanvasCards() {
  if (viewTransform.scale < SEMANTIC_ZOOM_THRESHOLD) return;
  const vpRect = bigViewport.getBoundingClientRect(); if (vpRect.width <= 0 || vpRect.height <= 0) return;
  const desiredScale = Math.min(3, Math.max(flowDpr, Math.round(flowDpr * viewTransform.scale * 4) / 4));
  const targetW = Math.round(CARD_VP_W * desiredScale), targetH = Math.round(CARD_VP_H * desiredScale);
  for (const node of flowNodes) {
    let hasAnim = false;
    node.contentGroup.children.forEach(o => { if (o.userData?.animTargetY !== undefined) { o.position.y += (o.userData.animTargetY - o.position.y) * 0.12; hasAnim = true; if (Math.abs(o.position.y - o.userData.animTargetY) < 0.5) { o.position.y = o.userData.animTargetY; delete o.userData.animTargetY; } } });
    if (hasAnim) node.needsRender = true;
    const r = node.el.getBoundingClientRect();
    if (r.right < vpRect.left || r.left > vpRect.right || r.bottom < vpRect.top || r.top > vpRect.bottom) continue;
    if (node.canvas2d.width !== targetW || node.canvas2d.height !== targetH) { node.canvas2d.width = targetW; node.canvas2d.height = targetH; node.needsRender = true; }
    node.controls.update(); if (!node.needsRender) continue;
    if (curFlowW !== targetW || curFlowH !== targetH) { flowRenderer.setSize(targetW, targetH, false); curFlowW = targetW; curFlowH = targetH; }
    flowRenderer.setClearColor(0xeceef1, 1); flowRenderer.render(node.scene, node.camera);
    node.ctx2d.clearRect(0, 0, targetW, targetH); node.ctx2d.drawImage(flowRenderer.domElement, 0, 0, targetW, targetH);
    node.needsRender = false;
  }
}

// BOM、列印、CSV
function buildCutBarsHtml(item) {
  return computeCuttingPlan(item).results.map(res => res.bins.map((bin, bIdx) => {
    const segs = bin.segments.map(s => { const p = (s.length / res.raw.length) * 100; return `<div class="cut-seg" style="width:${p}%;background:${sanitizeColor(s.color, '#e09f3e')};" title="${s.length}mm">${p > 18 ? s.length : ''}</div>`; }).join('');
    const wp = (bin.remaining / res.raw.length) * 100, waste = bin.remaining > 0 ? `<div class="cut-waste" style="width:${wp}%;" title="餘料 ${Math.round(bin.remaining)}mm">${wp > 18 ? '餘' + Math.round(bin.remaining) : ''}</div>` : '';
    return `<div class="cut-bar-row"><div class="cut-bar-label num"><span>${esc(res.raw.name)} #${bIdx + 1}</span><span>餘 ${Math.round(bin.remaining)}mm</span></div><div class="cut-bar-track">${segs}${waste}</div></div>`;
  }).join('') || `<div class="row-sub">尚未針對 ${esc(res.raw.name)} 下達裁切</div>`).join('');
}
function buildGroupedStepsBomHtml(item) {
  let html = '', curP = null;
  item.assemblySteps.forEach((s, i) => {
    const p = (s.phase || '').trim();
    if (p !== curP) { if (p) html += `<div class="obj-group-hdr" style="color:#5eead4;">階段：${esc(p)}</div>`; else if (curP !== null) html += `<div class="obj-group-hdr" style="color:var(--text-secondary);">未分組步驟</div>`; curP = p; }
    html += `<div class="row-card"><div class="row-info"><strong>3-${i + 1}. ${esc(s.title)}</strong><span class="row-sub">${esc(s.desc || '')}</span>${stepExtrasHtml(item, s)}</div></div>`;
  });
  return html;
}
function renderBomDrawer() {
  const item = getCurrentItem(), { results } = computeCuttingPlan(item);
  document.getElementById('bom-body').innerHTML = `
    <div class="card-box"><div class="card-title">1. 原料備料需求</div>${item.rawMaterials.map(r => `<div class="row-card"><div class="row-info"><strong>${esc(r.name)}</strong><span class="row-sub num">${r.h}×${r.w}×${r.length}mm</span></div><strong class="num">${r.qty} 支</strong></div>`).join('') || '<div class="row-sub">無原料</div>'}</div>
    <div class="card-box"><div class="card-title">2. 加工件裁切清單（各長度支數）</div>${item.cutRequests.map(c => { const raw = item.rawMaterials.find(r => r.id === c.rawId); return `<div class="row-card"><div class="row-info"><div style="display:flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;border-radius:2px;background:${sanitizeColor(c.color, '#e09f3e')};"></span><strong class="num">${cutTagHtml(item, c)}${esc(c.name || '加工件')} · ${c.targetLength}mm</strong></div><span class="row-sub">來源原料：${esc(raw ? raw.name : '未知')}</span></div><strong class="num">${c.qty} 支</strong></div>`; }).join('') || '<div class="row-sub">無加工件裁切</div>'}</div>
    <div class="card-box"><div class="card-title">3. 單支原料排版（鋸路 ${item.kerf}mm）</div><div class="cut-bar-wrap">${buildCutBarsHtml(item)}</div>${results.map(r => `<div class="row-sub num" style="display:flex;justify-content:space-between;"><span>${esc(r.raw.name)} 消耗 ${r.totalUsedStock}/${r.raw.qty} 支</span><strong style="color:${r.shortage ? '#d6342c' : '#157347'}">利用率 ${r.yieldRate}%</strong></div>`).join('')}</div>
    ${bomIssuesHtml(item)}<div class="card-box"><div class="card-title">4. 板材構件備料與固定點</div><div class="row-card"><span>固定點總計</span><strong class="num">${item.fasteners.length} 處</strong></div>${bomLayerRows(item).map(l => `<div class="row-card"><div class="row-info"><strong>${esc(l.name)}</strong><span class="row-sub num">${l.size}mm${l.note ? '　' + esc(l.note) : ''}</span></div><strong class="num">${l.qty} 件</strong></div>`).join('') || '<div class="row-sub">無構件</div>'}</div>
    <div class="card-box"><div class="card-title">5. 施工子步驟（依階段分組）</div><div class="item-list">${buildGroupedStepsBomHtml(item)}</div></div>`;
}
function printBomReport() {
  const item = getCurrentItem(), { results } = computeCuttingPlan(item); let sRows = '', curP = null;
  item.assemblySteps.forEach((s, i) => { const p = (s.phase || '').trim(); if (p !== curP) { if (p) sRows += `<tr class="phase-tr"><td colspan="3">階段：${esc(p)}</td></tr>`; curP = p; } sRows += `<tr><td>3-${i + 1}</td><td>${esc(s.title)}</td><td>${esc(descOf109(s))}${stepExtrasPrint(item, s)}</td></tr>`; });
  document.getElementById('print-bom-sheet').innerHTML = `<h1>${esc(item.name)} — 工項工料總表 (BOM)</h1><p>分類：${esc(item.category)} ｜ 鋸路損耗：${item.kerf} mm ｜ 固定點總計：${item.fasteners.length} 處</p><h2>一、原料備料清單</h2><table><thead><tr><th>原料名稱</th><th>斷面</th><th>長度(mm)</th><th>備料</th><th>消耗</th><th>利用率</th></tr></thead><tbody>${results.map(r => `<tr><td>${esc(r.raw.name)}</td><td>${r.raw.h}×${r.raw.w}mm</td><td>${r.raw.length}</td><td>${r.raw.qty}</td><td>${r.totalUsedStock}</td><td>${r.yieldRate}%</td></tr>`).join('')}</tbody></table><h2>二、加工件裁切清單</h2><table><thead><tr><th>名稱</th><th>來源原料</th><th>長度(mm)</th><th>支數</th></tr></thead><tbody>${item.cutRequests.map(c => { const r = item.rawMaterials.find(x => x.id === c.rawId); return `<tr><td>${cutTag(item, c) ? cutTag(item, c) + '　' : ''}${esc(c.name || '加工件')}</td><td>${esc(r ? r.name : '未知')}</td><td>${c.targetLength}</td><td>${c.qty}</td></tr>`; }).join('') || '<tr><td colspan="4">無</td></tr>'}</tbody></table>${bomIssuesPrint(item)}<h2>三、板材構件備料</h2><table><thead><tr><th>名稱</th><th>尺寸(mm)</th><th>備料</th><th>備註</th></tr></thead><tbody>${bomLayerRows(item).map(l => `<tr><td>${esc(l.name)}</td><td>${l.size}</td><td>${l.qty}</td><td>${esc(l.note)}</td></tr>`).join('') || '<tr><td colspan="4">無</td></tr>'}</tbody></table><h2>四、施工子步驟（依階段分組）</h2><table><thead><tr><th>步驟</th><th>名稱</th><th>說明</th></tr></thead><tbody>${sRows}</tbody></table>`;
  window.print();
}
function exportBomCsv() {
  const item = getCurrentItem(), { results } = computeCuttingPlan(item), csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['類別', '名稱', '規格 / 來源 / 階段', '長度或尺寸(mm)', '數量', '備註'], ...results.map(r => ['原料', r.raw.name, `${r.raw.h}x${r.raw.w}mm`, r.raw.length, r.raw.qty, `消耗 ${r.totalUsedStock} 支 / 利用率 ${r.yieldRate}%`]), ...item.cutRequests.map(c => { const r = item.rawMaterials.find(x => x.id === c.rawId); return ['加工件', c.name || '加工件', r ? r.name : '未知', c.targetLength, c.qty, `鋸路 ${item.kerf}mm${cutTag(item, c) ? '；裁切步驟 ' + cutTag(item, c) : ''}`]; }), ...bomLayerRows(item).map(l => ['構件', l.name, '板材構件備料', l.size.replace(/×/g, 'x'), l.qty, l.note]), ...computeCuttingPlan(item).issues.map(m => ['注意', '裁切問題', '', '', '', m]), ['固定點', '鎖固點總計', '', '', item.fasteners.length, ''], ...item.assemblySteps.map((s, i) => ['施工步驟', `3-${i + 1} ${s.title}`, s.phase ? `階段：${s.phase}` : '未分組', '', '', s.desc || ''])];
  const blob = new Blob(['\uFEFF' + rows.map(r => r.map(csvEsc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${item.name}_BOM.csv`; a.click(); URL.revokeObjectURL(a.href); showToast('已匯出工料總表 CSV');
}

// 工項庫、側邊欄、時間軸、屬性檢查器
function renderLibraryDrawer() {
  const q = appState.searchQuery.trim().toLowerCase(), filtered = appState.library.filter(i => !q || i.name.toLowerCase().includes(q) || (i.category || '').toLowerCase().includes(q));
  document.getElementById('lib-count').textContent = appState.library.length;
  const active = getCurrentItem();
  if (active) { const ne = document.getElementById('header-work-name'); if (document.activeElement !== ne) ne.value = active.name; syncCategorySelect(active.category); }
  document.getElementById('lib-list').innerHTML = filtered.map(item => {
    const isAct = item.id === appState.activeItemId, rq = item.rawMaterials.reduce((s, r) => s + r.qty, 0), st = 2 + (item.assemblySteps?.length || 0);
    return `<div class="lib-card ${isAct ? 'active' : ''}" tabindex="0" role="button" aria-pressed="${isAct}" data-action="select-item" data-id="${esc(item.id)}"><div class="lib-card-top"><div class="lib-card-name">${esc(item.name)}</div>${sampleTagHtml(item)}${item.category ? `<span class="cat-tag">${esc(item.category)}</span>` : ''}</div><div class="lib-card-meta num">原料 ${rq} 支 · ${st} 個步驟</div><div class="lib-card-actions"><button class="btn btn-sm" data-action="dup-item" data-id="${esc(item.id)}">複製</button><button class="btn btn-sm btn-danger" data-action="del-item" data-id="${esc(item.id)}">刪除</button></div></div>`;
  }).join('') || `<div class="row-sub" style="text-align:center;padding:16px;">無符合條件的工項</div>`;
}
document.getElementById('lib-list').addEventListener('click', (e) => { const el = e.target.closest('[data-action]'); if (!el) return; const { action, id } = el.dataset; if (action === 'dup-item') { e.stopPropagation(); duplicateWorkItem(id); } else if (action === 'del-item') { e.stopPropagation(); deleteWorkItem(id); } else if (action === 'select-item') selectWorkItem(id); });
document.getElementById('lib-list').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('lib-card')) { e.preventDefault(); selectWorkItem(e.target.dataset.id); } });

function updateStep2ComputedUI() {
  const item = getCurrentItem(), { results, issues } = computeCuttingPlan(item);
  const w = document.getElementById('step2-warning-slot'), b = document.getElementById('step2-bars-slot'), st = document.getElementById('step2-stats-slot');
  if (w) w.innerHTML = issues.length ? `<div class="alert-box">${issues.map(m => `<div>• ${esc(m)}</div>`).join('')}</div>` : '';
  if (b) b.innerHTML = buildCutBarsHtml(item);
  if (st) st.innerHTML = results.map(r => `<div class="row-card"><span class="row-sub num">${esc(r.raw.name)}：消耗 ${r.totalUsedStock}/${r.raw.qty} 支 (${r.yieldRate}%)</span><span class="pill ${r.shortage ? 'pill-warn' : 'pill-ok'}">${r.shortage ? '不足' : '充足'}</span></div>`).join('');
}
function buildObjectListHtml(item) {
  const activeIdx = item.assemblySteps.findIndex(s => s.id === appState.activeSubStepId); let html = '';
  item.assemblySteps.slice(0, Math.max(0, activeIdx) + 1).forEach((s, idx) => {
    const ws = item.assemblyItems.filter(p => p.stepId === s.id), ls = item.extraLayers.filter(l => l.stepId === s.id), fs = item.fasteners.filter(f => f.stepId === s.id);
    html += `<div class="obj-group-hdr">3-${idx + 1}. ${esc(s.title)}${s.phase ? ` [${esc(s.phase)}]` : ''}</div>`;
    if (!(ws.length + ls.length + fs.length)) { html += `<div class="row-sub" style="padding:3px 6px;">無物件</div>`; return; }
    const row = (kind, id, label, col) => { const hid = appState.hiddenObjKeys.has(selKey(kind, id)), sel = isSelected(kind, id); return `<div class="obj-row ${sel ? 'selected' : ''} ${hid ? 'is-hidden' : ''}" tabindex="0" role="button" data-action="pick-obj" data-kind="${kind}" data-id="${esc(id)}"><span style="width:9px;height:9px;border-radius:${kind === 'fastener' ? '50%' : '2px'};background:${sanitizeColor(col, '#94a3b8')};flex-shrink:0;"></span><span class="obj-row-name">${esc(label)}</span><button class="btn btn-sm btn-ghost" data-action="toggle-hide-obj" data-kind="${kind}" data-id="${esc(id)}" aria-label="${hid ? '顯示物件' : '隱藏物件'}">${hid ? ic('eyeOff') : ic('eye')}</button></div>`; };
    ws.forEach(p => { html += row('wood', p.instanceId, `${p.name} (${p.length}mm)${partRawTag(item, p) ? ` · ${partRawTag(item, p)}` : ''}`, p.color); }); ls.forEach(l => { html += row('layer', l.id, l.name, l.color); }); fs.forEach((f, fi) => { html += row('fastener', f.id, `${f.label || '固定點'} #${fi + 1}`, '#ef4444'); });
  });
  return html;
}
function updateObjectListHighlight() {
  document.querySelectorAll('#step3-obj-list .obj-row').forEach(r => {
    const hid = appState.hiddenObjKeys.has(selKey(r.dataset.kind, r.dataset.id));
    r.classList.toggle('selected', isSelected(r.dataset.kind, r.dataset.id)); r.classList.toggle('is-hidden', hid);
    const eb = r.querySelector('[data-action="toggle-hide-obj"]'); if (eb) { eb.innerHTML = hid ? ic('eyeOff') : ic('eye'); eb.setAttribute('aria-label', hid ? '顯示物件' : '隱藏物件'); }
  });
}

function renderSidebar() {
  const item = getCurrentItem(), sb = document.getElementById('sidebar'); sb.innerHTML = '';
  if (appState.editStep === 1) {
    const f = appState.lastRawForm;
    sb.innerHTML = `${supHtml(item)}<div class="card-box"><div class="card-title">新增原料</div><div class="field"><label for="inp-raw-name">原料名稱</label><input class="input" id="inp-raw-name" value="${esc(f.name)}" /></div><div class="form-grid-2"><div class="field"><label for="inp-raw-w">寬度 W (mm)</label><input class="input num" id="inp-raw-w" type="number" value="${f.w}" /></div><div class="field"><label for="inp-raw-h">厚度 H (mm)</label><input class="input num" id="inp-raw-h" type="number" value="${f.h}" /></div><div class="field"><label for="inp-raw-len">長度 (mm)</label><input class="input num" id="inp-raw-len" type="number" value="${f.length}" /></div><div class="field"><label for="inp-raw-qty">支數</label><input class="input num" id="inp-raw-qty" type="number" value="${f.qty}" min="1" /></div></div><button class="btn btn-primary" id="btn-add-raw">${ic('plus')}加入原料清單</button></div><div class="card-box"><div class="card-title">目前原料清單 (<span class="num">${item.rawMaterials.length}</span>)</div><div class="item-list">${item.rawMaterials.map(r => `<div class="row-card-col"><input class="input" value="${esc(r.name)}" data-action="edit-raw-name" data-id="${esc(r.id)}" aria-label="原料名稱" /><div class="form-grid-3"><div class="field"><label>寬 W</label><input class="input num" type="number" value="${r.w}" data-action="edit-raw-w" data-id="${esc(r.id)}" /></div><div class="field"><label>厚 H</label><input class="input num" type="number" value="${r.h}" data-action="edit-raw-h" data-id="${esc(r.id)}" /></div><div class="field"><label>長 L</label><input class="input num" type="number" value="${r.length}" data-action="edit-raw-len" data-id="${esc(r.id)}" /></div></div><div class="qty-bar"><div class="qty-stepper"><button class="btn btn-icon" data-action="adj-raw" data-id="${esc(r.id)}" data-delta="-1" aria-label="減少支數">－</button><input class="input num" type="number" min="1" value="${r.qty}" style="width:62px;text-align:center;" data-action="edit-raw-qty" data-id="${esc(r.id)}" aria-label="原料支數" /><button class="btn btn-icon" data-action="adj-raw" data-id="${esc(r.id)}" data-delta="1" aria-label="增加支數">＋</button></div><button class="btn btn-sm btn-danger" data-action="del-raw" data-id="${esc(r.id)}">${ic('trash')}刪除</button></div></div>`).join('') || '<div class="row-sub">尚未新增原料</div>'}</div></div>${stockCardHtml(item)}`;
  } else if (appState.editStep === 2) {
    const fc = appState.lastCutForm;
    sb.innerHTML = `${supHtml(item)}<div class="card-box"><div class="card-title"><span>新增裁切計畫</span><label style="font-size:12px;color:var(--text-secondary);display:flex;align-items:center;gap:4px;">鋸路(mm)<input class="input num" id="inp-kerf" type="number" min="0" max="50" value="${item.kerf}" style="width:58px;padding:3px 6px;" /></label></div><div class="field"><label for="sel-cut-raw">裁切來源（步驟 1 原料）</label><select class="input" id="sel-cut-raw">${item.rawMaterials.map(r => `<option value="${esc(r.id)}"${r.id === cutRawLast ? ' selected' : ''}>${esc(r.name)} (${r.length}mm, 庫存 ${r.qty} 支)</option>`).join('')}</select></div><div class="field"><label for="inp-cut-name">加工件名稱（選填，如：橫撐）</label><input class="input" id="inp-cut-name" value="${esc(fc.name)}" placeholder="例如：橫撐" /></div><div class="form-grid-2"><div class="field"><label for="inp-cut-len">目標長度 (mm)</label><input class="input num" id="inp-cut-len" type="number" value="${fc.targetLength}" /></div><div class="field"><label for="inp-cut-qty">需要支數</label><input class="input num" id="inp-cut-qty" type="number" value="${fc.qty}" min="1" /></div></div><button class="btn btn-primary" id="btn-add-cut">${ic('plus')}加入裁切計畫</button></div><div id="step2-warning-slot"></div><div class="card-box"><div class="card-title">加工件裁切明細（行內編輯即時生效）</div><div class="item-list">${item.cutRequests.map(c => `<div class="row-card-col"><div style="display:flex;align-items:center;gap:6px;"><span style="width:12px;height:28px;border-radius:3px;background:${sanitizeColor(c.color, '#e09f3e')};flex-shrink:0;"></span><input class="input" value="${esc(c.name || '')}" placeholder="加工件名稱" data-action="edit-cut-name" data-id="${esc(c.id)}" aria-label="加工件名稱" /></div><div class="qty-bar"><div style="display:flex;align-items:center;gap:5px;"><input class="input num" type="number" value="${c.targetLength}" style="width:80px;" data-action="edit-cut-len" data-id="${esc(c.id)}" aria-label="裁切長度" /><span class="row-sub">mm ×</span><input class="input num" type="number" min="1" value="${c.qty}" style="width:58px;" data-action="edit-cut-qty" data-id="${esc(c.id)}" aria-label="裁切支數" /></div><button class="btn btn-sm btn-danger" data-action="del-cut" data-id="${esc(c.id)}">${ic('trash')}刪除</button></div>${rawTag(item, c) ? `<span class="row-sub raw-tag">原料：${esc(rawTag(item, c))}</span>` : ''}</div>`).join('') || '<div class="row-sub">尚未新增加工件裁切</div>'}</div></div><div class="card-box"><div class="card-title">單支原料 2D 排版預覽</div><div class="cut-bar-wrap" id="step2-bars-slot"></div><div class="item-list" id="step2-stats-slot"></div></div>`;
    updateStep2ComputedUI();
  } else {
    sb.innerHTML = sidebarStep3Html(item);
  }
}

document.getElementById('sidebar').addEventListener('click', (e) => {
  const t = e.target.closest('button,[data-action]'); if (!t) return; const item = getCurrentItem();
  if (t.id === 'btn-add-raw') {
    const name = document.getElementById('inp-raw-name').value.trim() || '角材', w = parseAndClamp(document.getElementById('inp-raw-w').value, { min: 5, max: 2000, fallback: 33, label: '原料寬度' }).value, h = parseAndClamp(document.getElementById('inp-raw-h').value, { min: 5, max: 2000, fallback: 27, label: '原料厚度' }).value, length = parseAndClamp(document.getElementById('inp-raw-len').value, { min: 50, max: 12000, fallback: 2424, label: '原料長度' }).value, qty = parseAndClamp(document.getElementById('inp-raw-qty').value, { min: 1, max: 999, integer: true, fallback: 1, label: '原料支數' }).value;
    appState.lastRawForm = { name, w, h, length, qty }; pushUndoSnapshot(`新增原料「${name}」`); item.rawMaterials.push({ id: uid('raw'), name, w, h, length, qty, color: '#d4a373' }); saveLibraryToStorage(); renderAll(false); return;
  }
  if (t.id === 'btn-add-cut') {
    const rawId = document.getElementById('sel-cut-raw')?.value; if (!rawId) return showToast('請先在步驟 1 新增原料', 'error');
    const name = document.getElementById('inp-cut-name').value.trim(), targetLength = parseAndClamp(document.getElementById('inp-cut-len').value, { min: 10, max: 12000, fallback: 500, label: '裁切長度' }).value, qty = parseAndClamp(document.getElementById('inp-cut-qty').value, { min: 1, max: 999, integer: true, fallback: 1, label: '裁切支數' }).value;
    { const rw = item.rawMaterials.find(r => r.id === rawId); if (rw && targetLength > rw.length) return showToast(`目標長度 ${targetLength}mm 超過原料「${rw.name}」的長度 ${rw.length}mm，切不出來`, 'error'); }
    appState.lastCutForm = { name, targetLength, qty }; pushUndoSnapshot(`新增加工件裁切 ${targetLength}mm`); item.cutRequests.push({ id: uid('cut'), rawId, name, targetLength, qty, color: PALETTE[item.cutRequests.length % PALETTE.length] }); saveLibraryToStorage(); renderAll(false); return;
  }
  const { action, id } = t.dataset;
  if (action === 'adj-raw') adjustRawQty(id, Number(t.dataset.delta));
  else if (action === 'del-raw') delRaw(id); else if (action === 'del-cut') delCut(id);
  else if (action === 'edit-sub-meta') { const s = item.assemblySteps.find(x => x.id === appState.activeSubStepId); if (s) openSubStepModal(s); }
  else if (action === 'spawn-part') spawnPart(id); else if (action === 'open-custom-layer') openCustomLayerModal();
  else if (action === 'spawn-common-layer') { const cl = appState.commonLayers.find(x => x.id === id), sx = !cl && String(id).startsWith('stk:') ? (getCurrentItem().stock || []).find(x => 'stk:' + x.id === id) : null; if (cl) addLayerToCurrentSub({ ...cl }); else if (sx) addLayerToCurrentSub({ name: sx.name, w: sx.w, h: sx.h, d: sx.d, color: sx.color, opacity: sx.opacity }); }
  else if (action === 'clear-sub-fasteners') clearSubFasteners();
  else if (action === 'toggle-hide-obj') { e.stopPropagation(); const k = selKey(t.dataset.kind, id); if (appState.hiddenObjKeys.has(k)) appState.hiddenObjKeys.delete(k); else { appState.hiddenObjKeys.add(k); appState.selectedObjs = appState.selectedObjs.filter(s => selKey(s.kind, s.id) !== k); } buildEditScene(false); renderRightInspector(); updateObjectListHighlight(); if ((appState.hiddenObjKeys.size > 0) !== Boolean(document.querySelector('[data-action="unhide-all"]'))) renderSidebar(); }
  else if (action === 'unhide-all') { appState.hiddenObjKeys.clear(); renderAll(false); }
  else if (action === 'pick-obj') { const ref = { kind: t.dataset.kind, id }, wasHid = appState.hiddenObjKeys.delete(selKey(ref.kind, ref.id)); toggleObjectSelection(ref, e.shiftKey); if (wasHid && !appState.hiddenObjKeys.size) document.querySelector('[data-action="unhide-all"]')?.remove(); }
});
document.getElementById('sidebar').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('obj-row')) { e.preventDefault(); const ref = { kind: e.target.dataset.kind, id: e.target.dataset.id }; appState.hiddenObjKeys.delete(selKey(ref.kind, ref.id)); toggleObjectSelection(ref, e.shiftKey); } });
document.getElementById('sidebar').addEventListener('change', (e) => {
  const el = e.target, item = getCurrentItem(), id = el.dataset.id;
  if (el.id === 'inp-kerf') { const { value } = parseAndClamp(el.value, { min: 0, max: 50, fallback: 3, label: '鋸路損耗' }); el.value = value; pushUndoSnapshot('調整鋸路損耗'); item.kerf = value; saveLibraryToStorage(); buildEditScene(false); updateStep2ComputedUI(); return; }
  if (el.dataset.action?.startsWith('edit-raw-')) {
    const r = item.rawMaterials.find(x => x.id === id); if (!r) return;
    const syncDims = () => { const cIds = new Set(item.cutRequests.filter(c => c.rawId === r.id).map(c => c.id)); item.assemblyItems.forEach(p => { if (cIds.has(p.cutReqId)) { p.w = r.w; p.h = r.h; } }); };
    if (el.dataset.action === 'edit-raw-name') { const v = el.value.trim(); if (!v) { el.value = r.name; return showToast('原料名稱不可為空，已還原', 'warning'); } pushUndoSnapshot('修改原料名稱'); r.name = v; }
    else if (el.dataset.action === 'edit-raw-w') { const { value } = parseAndClamp(el.value, { min: 5, max: 2000, fallback: r.w, label: '原料寬度' }); el.value = value; pushUndoSnapshot('修改原料寬度'); r.w = value; syncDims(); }
    else if (el.dataset.action === 'edit-raw-h') { const { value } = parseAndClamp(el.value, { min: 5, max: 2000, fallback: r.h, label: '原料厚度' }); el.value = value; pushUndoSnapshot('修改原料厚度'); r.h = value; syncDims(); }
    else if (el.dataset.action === 'edit-raw-len') { const { value } = parseAndClamp(el.value, { min: Math.max(50, ...item.cutRequests.filter(c => c.rawId === r.id).map(c => c.targetLength)), max: 12000, fallback: r.length, label: '原料長度（不能短於已規劃的加工件）' }); el.value = value; pushUndoSnapshot('修改原料長度'); r.length = value; }
    else if (el.dataset.action === 'edit-raw-qty') { const { value } = parseAndClamp(el.value, { min: 1, max: 999, integer: true, fallback: r.qty, label: '原料支數' }); el.value = value; pushUndoSnapshot('修改原料支數'); r.qty = value; }
    saveLibraryToStorage(); buildEditScene(false); renderLibraryDrawer(); return;
  }
  if (el.dataset.action === 'edit-cut-name') { const c = item.cutRequests.find(x => x.id === id); if (!c) return; pushUndoSnapshot('修改加工件名稱'); c.name = el.value.trim(); saveLibraryToStorage(); }
  else if (el.dataset.action === 'edit-cut-len') { const c = item.cutRequests.find(x => x.id === id); if (!c) return; const { value } = parseAndClamp(el.value, { min: 10, max: (item.rawMaterials.find(r => r.id === c.rawId)?.length || 12000), fallback: c.targetLength, label: '裁切長度（不能超過原料長度）' }); el.value = value; pushUndoSnapshot('修改加工件長度'); c.targetLength = value; item.assemblyItems.filter(p => p.cutReqId === id).forEach(p => { p.length = value; }); saveLibraryToStorage(); buildEditScene(false); updateStep2ComputedUI(); }
  else if (el.dataset.action === 'edit-cut-qty') { const c = item.cutRequests.find(x => x.id === id); if (!c) return; const { value } = parseAndClamp(el.value, { min: 1, max: 999, integer: true, fallback: c.qty, label: '裁切支數' }); el.value = value; pushUndoSnapshot('修改加工件支數'); c.qty = value; saveLibraryToStorage(); buildEditScene(false); updateStep2ComputedUI(); }
});

function renderSubStepTimeline() {
  const bar = document.getElementById('substep-timeline');
  if (appState.viewMode !== 'edit' || appState.editStep !== 3) { bar.classList.remove('visible'); return; }
  bar.classList.add('visible'); const item = getCurrentItem();
  bar.innerHTML = `<div class="timeline-track">${item.assemblySteps.map((s, idx) => { const isAct = s.id === appState.activeSubStepId; return `<div class="sub-chip ${isAct ? 'active' : ''}" tabindex="0" role="button" aria-pressed="${isAct}" data-action="select-sub" data-id="${esc(s.id)}"><div class="sub-chip-body"><div class="sub-chip-top">${s.phase ? `<span class="phase-pill">${esc(s.phase)}</span>` : ''}<span class="sub-chip-title">3-${idx + 1}. ${esc(s.title)}</span></div><div class="sub-chip-meta num">${subChipMeta(item, s.id)}</div></div><div class="sub-chip-ops"><button class="btn btn-sm btn-ghost" data-action="sub-menu" data-id="${esc(s.id)}" aria-haspopup="menu" aria-label="步驟 3-${idx + 1} 的更多操作">${dotsIc}</button></div></div>${idx < item.assemblySteps.length - 1 ? `<span class="timeline-arrow">${ic('chevronRight')}</span>` : ''}`; }).join('')}</div><button class="btn sub-add" data-action="add-sub">${ic('plus')}新增步驟</button>`;
}
document.getElementById('substep-timeline').addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  const { action, id } = el.dataset;
  if (action === 'add-sub') openSubStepModal(null, false);
  else if (action === 'sub-menu') { e.stopPropagation(); const it = getCurrentItem(), sub = it.assemblySteps.find(s => s.id === id); if (sub) menuFrom(el, e, subMenuItems(it, sub), sub.title); }
  else if (action === 'select-sub') { appState.activeSubStepId = id; appState.selectedObjs = []; renderAll(false); }
});
document.getElementById('substep-timeline').addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('sub-chip')) { e.preventDefault(); appState.activeSubStepId = e.target.dataset.id; appState.selectedObjs = []; renderAll(false); }
});

function renderEditStepTools() {
  const el = document.getElementById('edit-step-tools'); if (appState.editStep !== 3) { el.innerHTML = ''; return; }
  el.innerHTML = `<button class="btn btn-sm ${appState.assemblyTool === 'translate' ? 'toggled' : ''}" data-tool="translate">${ic('move')}移動 (W)</button><button class="btn btn-sm ${appState.assemblyTool === 'rotate' ? 'toggled' : ''}" data-tool="rotate">${ic('rotate')}旋轉 (E)</button><button class="btn btn-sm ${appState.assemblyTool === 'fastener' ? 'toggled-warn' : ''}" data-tool="fastener">${ic('pin')}固定點</button><button class="btn btn-sm ${appState.assemblyTool === 'note' ? 'toggled' : ''}" data-tool="note" title="在模型上釘帶編號的施工備忘 (N)">${tIc('note')}備忘</button><button class="btn btn-sm ${appState.assemblyTool === 'paint' ? 'toggled' : ''}" data-tool="paint" title="顯示完整結構，點物件把它歸入目前選中的步驟 (O)">${tIc('order')}順序畫筆</button><button class="btn btn-sm ${appState.assemblyTool === 'dim' ? 'toggled' : ''}" data-tool="dim" title="依序點兩個面，拉出尺寸標線 (M)">${tIc('ruler')}尺寸</button><span class="divider-v"></span><div class="dropdown"><button class="btn btn-sm" id="btn-assist-menu" aria-haspopup="true" aria-expanded="false">${ic('sliders')}輔助${ic('chevronDown')}</button><div class="dropdown-menu" id="menu-assist"><button class="btn dropdown-item ${appState.magneticSnap ? 'toggled' : ''}" data-assist="snap">${appState.magneticSnap ? ic('check') : ''}磁吸對齊表面</button><button class="btn dropdown-item ${appState.dimPreviousSteps ? 'toggled' : ''}" data-assist="dim">${appState.dimPreviousSteps ? ic('check') : ''}淡化先前步驟</button><button class="btn dropdown-item ${appState.lockPreviousSteps ? 'toggled' : ''}" data-assist="lock">${appState.lockPreviousSteps ? ic('check') : ''}鎖定先前步驟</button></div></div>`;
}
document.getElementById('edit-step-tools').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'btn-assist-menu') { e.stopPropagation(); toggleDropdown('menu-assist', b); return; }
  if (b.dataset.tool) { appState.assemblyTool = b.dataset.tool; renderEditStepTools(); buildEditScene(false); return; }
  if (b.dataset.assist === 'snap') { appState.magneticSnap = !appState.magneticSnap; renderEditStepTools(); buildEditScene(false); showToast(`磁吸表面貼齊：${appState.magneticSnap ? '開啟' : '關閉 (5mm 格線)'}`); }
  else if (b.dataset.assist === 'dim') { appState.dimPreviousSteps = !appState.dimPreviousSteps; renderEditStepTools(); buildEditScene(false); }
  else if (b.dataset.assist === 'lock') { appState.lockPreviousSteps = !appState.lockPreviousSteps; renderEditStepTools(); }
});

function renderRightInspector() {
  const panel = document.getElementById('right-inspector');
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || !appState.selectedObjs.length) { panel.classList.remove('visible'); panel.innerHTML = ''; return; }
  const item = getCurrentItem();
  if (appState.selectedObjs.length > 1) {
    panel.classList.add('visible');
    panel.innerHTML = `<div class="card-title"><span>已多選 <span class="num">${appState.selectedObjs.length}</span> 個物件</span><button class="btn btn-sm btn-ghost" id="btn-close-insp" aria-label="取消選取">${ic('close')}</button></div><div class="row-sub">在畫布上拖曳，或按方向鍵（每次 10mm，Shift 100、Ctrl 1），整組一起移動。</div>${grpHtml(item)}<div class="field"><label for="insp-multi-step">批次移轉至子步驟</label><select class="input" id="insp-multi-step"><option value="">選擇目標子步驟...</option>${item.assemblySteps.map((s, i) => `<option value="${esc(s.id)}">3-${i + 1}. ${esc(s.title)}</option>`).join('')}</select></div><button class="btn btn-sm" id="btn-focus-sel">${ic('target')}聚焦選取物件</button><button class="btn btn-sm" id="btn-dup-sel">${ic('copy')}複製選取物件 (Ctrl+D)</button><button class="btn btn-sm" id="btn-array-copy">${ic('grid')}等距陣列複製...</button><button class="btn btn-sm btn-danger" id="btn-del-sel">${ic('trash')}移除全部選取物件</button>`;
    document.getElementById('btn-close-insp').onclick = () => { appState.selectedObjs = []; refreshStep3SelectionUI(); };
    document.getElementById('btn-focus-sel').onclick = focusSelectedObjects;
    document.getElementById('btn-dup-sel').onclick = duplicateSelectedObjects;
    document.getElementById('btn-array-copy').onclick = openArrayCopyModal;
    document.getElementById('btn-del-sel').onclick = deleteSelectedObjects;
    grpBind(item); document.getElementById('insp-multi-step').onchange = (e) => { if (!e.target.value) return; pushUndoSnapshot('批次變更所屬子步驟'); appState.selectedObjs.forEach(r => { const d = getObjectData(item, r); if (d) d.stepId = e.target.value; }); saveLibraryToStorage(); showToast('已批次移轉所屬子步驟'); renderAll(false); };
    return;
  }
  const ref = appState.selectedObjs[0], data = getObjectData(item, ref);
  if (!data) { appState.selectedObjs = []; panel.classList.remove('visible'); return; }
  panel.classList.add('visible');
  const isWood = ref.kind === 'wood', isLayer = ref.kind === 'layer', isFix = ref.kind === 'fastener', opVal = data.opacity ?? 0.9;
  panel.innerHTML = `<div class="card-title"><span>${isWood ? '加工件屬性' : isLayer ? '構件屬性' : '固定點屬性'}</span><button class="btn btn-sm btn-ghost" id="btn-close-insp" aria-label="關閉屬性檢查器">${ic('close')}</button></div><div class="field"><label for="insp-name">${isFix ? '固定點標記' : '名稱'}</label><input class="input" id="insp-name" value="${esc(isFix ? (data.label || '固定點') : data.name)}" /></div><div class="field"><label for="insp-step">所屬子步驟</label><select class="input" id="insp-step">${item.assemblySteps.map((s, i) => `<option value="${esc(s.id)}" ${s.id === data.stepId ? 'selected' : ''}>3-${i + 1}. ${esc(s.title)}</option>`).join('')}</select></div><div class="form-grid-3"><div class="field"><label for="insp-x">X (mm)</label><input class="input num" id="insp-x" type="number" step="5" value="${data.pos[0]}" /></div><div class="field"><label for="insp-y">Y (mm)</label><input class="input num" id="insp-y" type="number" step="5" value="${data.pos[1]}" /></div><div class="field"><label for="insp-z">Z (mm)</label><input class="input num" id="insp-z" type="number" step="5" value="${data.pos[2]}" /></div></div>${!isFix ? `<div class="form-grid-3"><div class="field"><label for="insp-rx">旋轉 X°</label><input class="input num" id="insp-rx" type="number" step="15" value="${radToDeg(data.rot[0])}" /></div><div class="field"><label for="insp-ry">旋轉 Y°</label><input class="input num" id="insp-ry" type="number" step="15" value="${radToDeg(data.rot[1])}" /></div><div class="field"><label for="insp-rz">旋轉 Z°</label><input class="input num" id="insp-rz" type="number" step="15" value="${radToDeg(data.rot[2])}" /></div></div><div class="field"><label>快速旋轉 ±90°</label><div class="form-grid-3"><button class="btn btn-sm" data-rot="0,-90">X -90°</button><button class="btn btn-sm" data-rot="1,-90">Y -90°</button><button class="btn btn-sm" data-rot="2,-90">Z -90°</button><button class="btn btn-sm" data-rot="0,90">X +90°</button><button class="btn btn-sm" data-rot="1,90">Y +90°</button><button class="btn btn-sm" data-rot="2,90">Z +90°</button></div></div>` : ''}${isLayer ? `<div class="form-grid-3"><div class="field"><label for="insp-lw">寬 W</label><input class="input num" id="insp-lw" type="number" min="1" value="${data.w}" /></div><div class="field"><label for="insp-lh">厚 H</label><input class="input num" id="insp-lh" type="number" min="1" value="${data.h}" /></div><div class="field"><label for="insp-ld">深 D</label><input class="input num" id="insp-ld" type="number" min="1" value="${data.d}" /></div></div><div class="form-grid-2"><div class="field"><label for="insp-color">材質顏色</label><input class="input" id="insp-color" type="color" value="${sanitizeColor(data.color, '#a78bfa')}" style="height:30px;padding:2px;" /></div><div class="field"><label for="insp-op">不透明度 (<span id="insp-op-val" class="num">${Math.round(opVal * 100)}%</span>)</label><input id="insp-op" type="range" min="0.15" max="1" step="0.05" value="${opVal}" /></div></div>` : ''}<div class="form-grid-2"><button class="btn btn-sm" id="btn-focus-sel">${ic('target')}聚焦物件</button>${!isFix ? `<button class="btn btn-sm" id="btn-drop-floor">${ic('arrowDown')}貼齊地面</button>` : '<span></span>'}</div><div class="form-grid-2"><button class="btn btn-sm" id="btn-dup-sel">${ic('copy')}複製 (Ctrl+D)</button><button class="btn btn-sm" id="btn-array-copy">${ic('grid')}等距陣列...</button></div><button class="btn btn-sm btn-danger" id="btn-del-sel">${ic('trash')}從畫布移除</button>`;

  document.getElementById('btn-close-insp').onclick = () => { appState.selectedObjs = []; refreshStep3SelectionUI(); };
  document.getElementById('btn-focus-sel').onclick = focusSelectedObjects;
  document.getElementById('btn-dup-sel').onclick = duplicateSelectedObjects;
  document.getElementById('btn-array-copy').onclick = openArrayCopyModal;
  document.getElementById('btn-del-sel').onclick = deleteSelectedObjects;
  document.getElementById('insp-name').onchange = (e) => { pushUndoSnapshot('修改物件名稱'); if (isFix) data.label = e.target.value.trim() || '固定點'; else data.name = e.target.value.trim() || data.name; saveLibraryToStorage(); const l = document.getElementById('step3-obj-list'); if (l) l.innerHTML = buildObjectListHtml(item); };
  document.getElementById('insp-step').onchange = (e) => { pushUndoSnapshot('變更物件所屬子步驟'); data.stepId = e.target.value; saveLibraryToStorage(); renderAll(false); };
  ['x', 'y', 'z'].forEach((a, i) => { document.getElementById(`insp-${a}`).onchange = (e) => { const { value } = parseAndClamp(e.target.value, { min: -20000, max: 20000, fallback: data.pos[i], label: `${a.toUpperCase()} 座標` }); e.target.value = value; pushUndoSnapshot('調整物件座標'); data.pos[i] = value; saveLibraryToStorage(); buildEditScene(false); }; });
  if (!isFix) {
    ['rx', 'ry', 'rz'].forEach((k, i) => { document.getElementById(`insp-${k}`).onchange = (e) => { const { value } = parseAndClamp(e.target.value, { min: -3600, max: 3600, fallback: radToDeg(data.rot[i]), label: '旋轉角度' }); e.target.value = value; pushUndoSnapshot('調整旋轉角度'); data.rot[i] = degToRad(value); saveLibraryToStorage(); buildEditScene(false); }; });
    panel.querySelectorAll('[data-rot]').forEach(b => { b.onclick = () => { const [i, d] = b.dataset.rot.split(',').map(Number); pushUndoSnapshot('旋轉物件 90°'); data.rot[i] = degToRad(radToDeg(data.rot[i]) + d); saveLibraryToStorage(); buildEditScene(false); syncInspectorInputs(data); }; });
    document.getElementById('btn-drop-floor').onclick = () => { const m = editContentGroup.children.find(c => c.userData?.kind === ref.kind && c.userData?.id === ref.id); if (!m) return; pushUndoSnapshot('貼齊地面'); data.pos[1] = Math.round((data.pos[1] - new THREE.Box3().setFromObject(m).min.y) * 10) / 10; saveLibraryToStorage(); buildEditScene(false); syncInspectorInputs(data); };
  }
  if (isLayer) {
    ['w', 'h', 'd'].forEach(dim => { document.getElementById(`insp-l${dim}`).onchange = (e) => { const { value } = parseAndClamp(e.target.value, { min: 1, max: 20000, fallback: data[dim], label: '構件尺寸' }); e.target.value = value; pushUndoSnapshot('修改構件尺寸'); data[dim] = value; saveLibraryToStorage(); buildEditScene(false); }; });
    let colU = false, opU = false;
    const ce = document.getElementById('insp-color'); ce.oninput = (e) => { if (!colU) { pushUndoSnapshot('調整構件顏色'); colU = true; } data.color = sanitizeColor(e.target.value, data.color); buildEditScene(false); }; ce.onchange = () => { colU = false; saveLibraryToStorage(); };
    const oe = document.getElementById('insp-op'); oe.oninput = (e) => { if (!opU) { pushUndoSnapshot('調整構件不透明度'); opU = true; } data.opacity = Number(e.target.value); const l = document.getElementById('insp-op-val'); if (l) l.textContent = `${Math.round(data.opacity * 100)}%`; buildEditScene(false); }; oe.onchange = () => { opU = false; saveLibraryToStorage(); };
  }
}
function syncInspectorInputs(data) {
  const ix = document.getElementById('insp-x'); if (ix) { ix.value = data.pos[0]; document.getElementById('insp-y').value = data.pos[1]; document.getElementById('insp-z').value = data.pos[2]; }
  const ir = document.getElementById('insp-rx'); if (ir && data.rot) { ir.value = radToDeg(data.rot[0]); document.getElementById('insp-ry').value = radToDeg(data.rot[1]); document.getElementById('insp-rz').value = radToDeg(data.rot[2]); }
}

// 複製、陣列、方向鍵微調、子步驟與階段 Modal
/* ── 89. 放入時的預設落點：用外框（含長度與旋轉）判斷，不疊在別的料上 ── */
/* 旋轉後的外框半長（世界座標 X、Y、Z 方向）。rot 是 Euler XYZ（和 3D 畫面用的一樣） */
function spotHalf(rot, hx, hy, hz) {
  const r = Array.isArray(rot) ? rot : [0, 0, 0], a = Math.cos(r[0] || 0), b = Math.sin(r[0] || 0), c = Math.cos(r[1] || 0), d = Math.sin(r[1] || 0), e = Math.cos(r[2] || 0), f = Math.sin(r[2] || 0);
  const m = [[c * e, -c * f, d], [a * f + b * e * d, a * e - b * f * d, -b * c], [b * f - a * e * d, b * e + a * f * d, a * c]];
  return m.map(row => Math.abs(row[0]) * hx + Math.abs(row[1]) * hy + Math.abs(row[2]) * hz);
}
/* 垂直方向要穿入 3mm 以上才算擋到（和結構健檢的標準一致）：板材放入時剛好落在 27mm 高的骨架頂面上，那是原本就要的 */
/* boxes：既有物件的外框 [{ c:[x,y,z], h:[半長x,半長y,半長z], g?:水平要留的間隙 }]；half：新物件的半長；回傳離原點最近的空位 */
/* g 沒寫＝留 gap（料與構件）；現場的牆柱 g = -1：可以貼齊，穿入超過 1.5mm 才算擋到（和結構健檢一致） */
function spotFree(boxes, half, baseY, gap = 40) {
  const B = boxes.filter(o => Math.abs(o.c[1] - baseY) < o.h[1] + half[1] - 3), r1 = v => Math.round(v * 10) / 10, G = o => o.g ?? gap, off = (o, i) => o.h[i] + half[i] + Math.max(G(o), 0);
  const hit = (x, z) => B.find(o => Math.abs(o.c[0] - x) < o.h[0] + half[0] + G(o) - 0.5 && Math.abs(o.c[2] - z) < o.h[2] + half[2] + G(o) - 0.5);
  if (!hit(0, 0)) return [0, baseY, 0];
  /* 離原點最近的空位；一樣近時選左右位移小的（也就是往前後排，角材長向的垂直方向） */
  let best = null; const take = (x, z) => { if (!Number.isFinite(x) || !Number.isFinite(z) || hit(x, z)) return; const d = Math.hypot(x, z); if (!best || d < best.d - 0.01 || (d < best.d + 0.01 && Math.abs(x) < Math.abs(best.x) - 0.01)) best = { x, z, d }; };
  /* 候選位置：剛好貼著某個擋住的東西外緣的 X、Z 組合。東西很多時只拿離原點最近的幾十個來產生候選（檢查仍然看全部） */
  const K = B.length > 400 ? 30 : 60, far = o => Math.hypot(Math.max(0, Math.abs(o.c[0]) - o.h[0]), Math.max(0, Math.abs(o.c[2]) - o.h[2]));
  const N = B.length > K ? B.map(o => [far(o), o]).sort((p, q) => p[0] - q[0]).slice(0, K).map(p => p[1]) : B, xs = [0], zs = [0];
  N.forEach(o => [1, -1].forEach(sg => { xs.push(r1(o.c[0] + sg * off(o, 0))); zs.push(r1(o.c[2] + sg * off(o, 2))); })); zs.forEach(z => xs.forEach(x => take(x, z)));
  /* 保底：沿一個方向一路推過擋住的東西。每推一次就越過一個、不會回頭，最多推 B.length 次，一定找得到 */
  [[2, 1], [2, -1], [0, 1], [0, -1]].forEach(([i, sg]) => { const p = [0, 0, 0]; for (let n = 0; n <= B.length; n++) { const o = hit(p[0], p[2]); if (!o) { take(p[0], p[2]); return; } p[i] = r1(o.c[i] + sg * off(o, i)); } });
  return best ? [best.x, baseY, best.z] : null; /* 找不到（只會發生在尺寸大到算不出數字時）回 null，由呼叫端決定 */
}
function findNonOverlappingPos(item, baseY, half) {
  const num = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite), arr = v => (Array.isArray(v) ? v : []).filter(o => o && typeof o === 'object');
  const hv = Array.isArray(half) ? half.map(Number) : null, H = num(hv) && hv.every(v => v > 0) ? hv : [19, 19, 19];
  const parts = [
    ...arr(item?.assemblyItems).map(o => ({ c: o.pos, h: spotHalf(o.rot, o.length / 2, o.h / 2, o.w / 2) })),
    ...arr(item?.extraLayers).map(o => ({ c: o.pos, h: spotHalf(o.rot, o.w / 2, o.h / 2, o.d / 2) })),
  ].filter(b => num(b.c) && num(b.h));
  const site = arr(item?.site).map(o => ({ c: o.pos, h: Array.isArray(o.size) ? o.size.map(v => v / 2) : null, g: -1 })).filter(b => num(b.c) && num(b.h));
  /* a：只避開料與構件。b：連現場的牆柱也避開。b 沒有比 a 遠太多才用 b——料比房間還長、或原點被一大塊現場物件包住時，寧可落在原點附近（健檢會提醒穿入現場），也不要丟到房間外面 */
  const a = spotFree(parts, H, baseY) || [0, baseY, 0]; if (!site.length) return a;
  const b = spotFree(parts.concat(site), H, baseY);
  return b && Math.hypot(b[0], b[2]) <= Math.hypot(a[0], a[2]) + 600 ? b : a;
}
function checkWoodStockForCopies(item, refs, mult) {
  return null; // 不夠時不再擋下：儲存時由 reconcileSupply 把需求同步回步驟 2 與步驟 1
  const needMap = new Map();
  refs.forEach(r => { if (r.kind === 'wood') { const d = getObjectData(item, r); if (d) needMap.set(d.cutReqId, (needMap.get(d.cutReqId) || 0) + mult); } });
  for (const [cid, need] of needMap) {
    const cut = item.cutRequests.find(c => c.id === cid); if (!cut) continue;
    const rem = cut.qty - item.assemblyItems.filter(p => p.cutReqId === cid).length;
    if (need > rem) return `「${cut.name ? `${cut.name} (${cut.targetLength}mm)` : `${cut.targetLength}mm 加工件`}」剩餘庫存僅 ${Math.max(0, rem)} 支，無法再複製 ${need} 支（請先至步驟 2 增加支數）`;
  }
  return null;
}
function duplicateSelectedObjects() {
  if (!appState.selectedObjs.length) return;
  const item = getCurrentItem(), err = checkWoodStockForCopies(item, appState.selectedObjs, 1);
  if (err) return showToast(err, 'error');
  pushUndoSnapshot('複製選取物件'); const nextSel = [];
  appState.selectedObjs.forEach(ref => {
    const src = getObjectData(item, ref); if (!src) return;
    const copy = JSON.parse(JSON.stringify(src));
    copy.pos = [Math.round((src.pos[0] + 60) * 10) / 10, src.pos[1], Math.round((src.pos[2] + 60) * 10) / 10]; copy.stepId = appState.activeSubStepId;
    if (ref.kind === 'wood') { copy.instanceId = uid('inst'); item.assemblyItems.push(copy); nextSel.push({ kind: 'wood', id: copy.instanceId }); }
    else if (ref.kind === 'layer') { copy.id = uid('layer'); item.extraLayers.push(copy); nextSel.push({ kind: 'layer', id: copy.id }); }
    else if (ref.kind === 'fastener') { copy.id = uid('fix'); item.fasteners.push(copy); nextSel.push({ kind: 'fastener', id: copy.id }); }
  });
  appState.selectedObjs = nextSel; saveLibraryToStorage(); showToast(`已複製 ${nextSel.length} 個物件`); renderAll(false);
}
function openArrayCopyModal() {
  if (!appState.selectedObjs.length) return;
  openModal({
    title: `等距陣列複製（已選 ${appState.selectedObjs.length} 件）`, confirmText: '建立陣列',
    bodyHtml: `<div class="form-grid-3"><div class="field"><label for="m-arr-axis">複製軸向</label><select class="input" id="m-arr-axis"><option value="0">X 軸（左右）</option><option value="1">Y 軸（上下）</option><option value="2" selected>Z 軸（前後）</option></select></div><div class="field"><label for="m-arr-cnt">新增複本數</label><input class="input num" id="m-arr-cnt" type="number" min="1" max="50" value="3" /></div><div class="field"><label for="m-arr-gap">間距 (mm)</label><input class="input num" id="m-arr-gap" type="number" value="450" /></div></div><div class="field" style="margin-top:10px;"><label for="m-arr-mode">間距算法</label><select class="input" id="m-arr-mode"><option value="cen" selected>中心到中心</option><option value="gap">淨距（料與料之間的空隙）</option></select></div><div class="row-sub">輸入負值就往反方向排。只複製一支就把複本數填 1。步驟 2 的裁切和步驟 1 的備料會自動補上。</div>`,
    onConfirm: () => {
      const axis = Number(document.getElementById('m-arr-axis').value), count = parseAndClamp(document.getElementById('m-arr-cnt').value, { min: 1, max: 50, integer: true, fallback: 1, label: '陣列複本數' }).value, gap = parseAndClamp(document.getElementById('m-arr-gap').value, { min: -10000, max: 10000, fallback: 300, label: '陣列間距' }).value;
      const item = getCurrentItem(), err = checkWoodStockForCopies(item, appState.selectedObjs, count), stepArr = arrStep(item, axis, gap);
      if (err) { showToast(err, 'error'); return false; }
      pushUndoSnapshot(`等距陣列複製 (${count} 組)`); const created = [];
      for (let i = 1; i <= count; i++) {
        appState.selectedObjs.forEach(ref => {
          const src = getObjectData(item, ref); if (!src) return;
          const copy = JSON.parse(JSON.stringify(src)); copy.pos[axis] = Math.round((src.pos[axis] + stepArr * i) * 10) / 10; copy.stepId = appState.activeSubStepId;
          if (ref.kind === 'wood') { copy.instanceId = uid('inst'); item.assemblyItems.push(copy); created.push({ kind: 'wood', id: copy.instanceId }); }
          else if (ref.kind === 'layer') { copy.id = uid('layer'); item.extraLayers.push(copy); created.push({ kind: 'layer', id: copy.id }); }
          else if (ref.kind === 'fastener') { copy.id = uid('fix'); item.fasteners.push(copy); created.push({ kind: 'fastener', id: copy.id }); }
        });
      }
      appState.selectedObjs = created; saveLibraryToStorage(); showToast(`已建立 ${created.length} 個陣列物件`); renderAll(false);
    }
  });
}
function deleteSelectedObjects() {
  if (!appState.selectedObjs.length) return;
  const item = getCurrentItem(); pushUndoSnapshot(`移除 ${appState.selectedObjs.length} 個物件`);
  const wD = new Set(appState.selectedObjs.filter(s => s.kind === 'wood').map(s => s.id)), lD = new Set(appState.selectedObjs.filter(s => s.kind === 'layer').map(s => s.id)), fD = new Set(appState.selectedObjs.filter(s => s.kind === 'fastener').map(s => s.id));
  item.assemblyItems = item.assemblyItems.filter(x => !wD.has(x.instanceId)); item.extraLayers = item.extraLayers.filter(x => !lD.has(x.id)); item.fasteners = item.fasteners.filter(x => !fD.has(x.id));
  const n = appState.selectedObjs.length; appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); if (byTouch()) showToast(`已移除 ${n} 件`);
}

let nudgeSessionActive = false, nudgeCommitTimer = null;
function commitNudgeSession() { if (nudgeCommitTimer) { clearTimeout(nudgeCommitTimer); nudgeCommitTimer = null; } if (nudgeSessionActive) { nudgeSessionActive = false; saveLibraryToStorage(); } }
function nudgeSelectedObjects(axis, delta) {
  if (!appState.selectedObjs.length) return;
  const item = getCurrentItem(); if (!nudgeSessionActive) { pushUndoSnapshot('方向鍵微調位置'); nudgeSessionActive = true; }
  appState.selectedObjs.forEach(ref => { const d = getObjectData(item, ref); if (d) d.pos[axis] = Math.round((d.pos[axis] + delta) * 10) / 10; });
  buildEditScene(false);
  if (appState.selectedObjs.length === 1) { const d = getObjectData(item, appState.selectedObjs[0]); if (d) syncInspectorInputs(d); }
  if (nudgeCommitTimer) clearTimeout(nudgeCommitTimer); nudgeCommitTimer = setTimeout(commitNudgeSession, 550);
}
window.addEventListener('keyup', (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') commitNudgeSession(); });

function openSubStepModal(existingSub = null, fromBigCanvas = false) {
  const item = getCurrentItem(), phases = getExistingPhases(item);
  openModal({
    title: existingSub ? '編輯施工子步驟' : '新增自訂施工子步驟', confirmText: existingSub ? '儲存修改' : '建立子步驟',
    bodyHtml: `<div class="field"><label for="m-sub-title">子步驟名稱</label><input class="input" id="m-sub-title" value="${esc(existingSub ? existingSub.title : `自訂工序 #${item.assemblySteps.length + 1}`)}" /></div><div class="field"><label for="m-sub-phase">所屬階段（選填，留空代表不分組）</label><input class="input" id="m-sub-phase" list="m-phase-list" value="${esc(existingSub ? (existingSub.phase || '') : '')}" placeholder="輸入新階段名稱或選取既有階段" /><datalist id="m-phase-list">${phases.map(p => `<option value="${esc(p)}"></option>`).join('')}</datalist>${phases.length ? `<div class="phase-quick-chips">${phases.map(p => `<button type="button" class="btn btn-sm" data-pick-phase="${esc(p)}">${esc(p)}</button>`).join('')}<button type="button" class="btn btn-sm btn-ghost" data-pick-phase="">清除階段</button></div>` : ''}</div><div class="field"><label for="m-sub-desc">工法說明</label><textarea class="input" id="m-sub-desc" rows="3">${esc(existingSub ? (existingSub.desc || '') : '')}</textarea></div>`,
    onConfirm: () => {
      const title = document.getElementById('m-sub-title').value.trim(), desc = document.getElementById('m-sub-desc').value.trim(), newPhase = document.getElementById('m-sub-phase').value.trim();
      if (!title) { showToast('請輸入子步驟名稱', 'error'); return false; }
      const commitStep = (moveAfterPhase = null) => {
        pushUndoSnapshot(existingSub ? `編輯子步驟「${title}」` : `新增子步驟「${title}」`);
        let targetSub = existingSub;
        if (existingSub) { existingSub.title = title; existingSub.desc = desc; existingSub.phase = newPhase; }
        else { targetSub = { id: uid('sub'), title, desc: desc || '自訂施工子步驟', phase: newPhase }; item.assemblySteps.push(targetSub); appState.activeSubStepId = targetSub.id; }
        if (moveAfterPhase) {
          const curIdx = item.assemblySteps.indexOf(targetSub); if (curIdx >= 0) item.assemblySteps.splice(curIdx, 1);
          let lastIdx = -1; item.assemblySteps.forEach((s, i) => { if (s.phase === moveAfterPhase) lastIdx = i; });
          item.assemblySteps.splice(lastIdx >= 0 ? lastIdx + 1 : item.assemblySteps.length, 0, targetSub);
        }
        pruneCollapsedPhases(item);
        if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
        else if (!existingSub) { const idx = item.assemblySteps.indexOf(targetSub); item.nodePositions[targetSub.id] = findFreeCardPosition(item, idx > 0 ? item.assemblySteps[idx - 1].id : cutLastKey(item)); }
        saveLibraryToStorage(); showToast(existingSub ? '已更新子步驟' : `已新增「${title}」`);
        renderAll(!item.manualLayout && !appState.userManualView);
        if (fromBigCanvas) { const nk = (newPhase && (item.collapsedPhases || []).includes(newPhase)) ? phaseNodeKey(newPhase) : targetSub.id; const added = flowNodes.find(n => n.key === nk); if (added) focusNode(added, false); }
      };
      const sim = item.assemblySteps.map(s => (s === existingSub ? { ...s, phase: newPhase } : { ...s }));
      if (!existingSub) sim.push({ id: '__new__', title, desc, phase: newPhase });
      const check = checkPhaseContiguity(sim);
      if (check.ok) { commitStep(null); return true; }
      const hasOtherSameNew = Boolean(newPhase && item.assemblySteps.some(s => s !== existingSub && s.phase === newPhase));
      if (hasOtherSameNew) {
        setTimeout(() => openConfirmModal('階段必須連續', `同一階段的子步驟必須相鄰。「${title}」與既有的「${newPhase}」階段目前不相鄰，是否將此步驟移至「${newPhase}」階段的末尾？`, () => commitStep(newPhase), '移至該階段末尾', 'btn-primary'), 30);
      } else {
        setTimeout(() => openConfirmModal('避免拆開既有階段', `變更「${title}」的階段會將「${check.brokenPhase}」階段拆成兩段。是否將「${title}」移至「${check.brokenPhase}」階段之後？`, () => commitStep(check.brokenPhase), '移至該階段之後', 'btn-primary'), 30);
      }
      return true;
    }
  });
  modalDialog.querySelectorAll('[data-pick-phase]').forEach(btn => { btn.onclick = () => { document.getElementById('m-sub-phase').value = btn.dataset.pickPhase; }; });
}

function openCustomLayerModal() {
  openModal({
    title: '新增構件', confirmText: '加入畫布',
    bodyHtml: `<div class="field"><label for="m-ly-name">構件名稱</label><input class="input" id="m-ly-name" value="自訂構件" /></div><div class="form-grid-3"><div class="field"><label for="m-ly-w">寬 W (mm)</label><input class="input num" id="m-ly-w" type="number" value="915" /></div><div class="field"><label for="m-ly-h">厚 H (mm)</label><input class="input num" id="m-ly-h" type="number" value="18" /></div><div class="field"><label for="m-ly-d">深 D (mm)</label><input class="input num" id="m-ly-d" type="number" value="600" /></div></div><div class="form-grid-2"><div class="field"><label for="m-ly-color">材質顏色</label><input class="input" id="m-ly-color" type="color" value="#a78bfa" style="height:32px;padding:2px;" /></div><div class="field"><label for="m-ly-op">不透明度 (0.2～1.0)</label><input class="input num" id="m-ly-op" type="number" step="0.1" min="0.2" max="1" value="0.9" /></div></div><label style="display:flex;align-items:center;gap:8px;cursor:var(--cur-hand);font-size:12px;color:var(--text-secondary);"><input type="checkbox" id="m-ly-save-preset" />同時儲存至左側欄「板材與構件」清單</label>`,
    onConfirm: () => {
      const spec = { name: document.getElementById('m-ly-name').value.trim() || '自訂構件', w: parseAndClamp(document.getElementById('m-ly-w').value, { min: 5, max: 20000, fallback: 500, label: '構件寬度' }).value, h: parseAndClamp(document.getElementById('m-ly-h').value, { min: 2, max: 5000, fallback: 18, label: '構件厚度' }).value, d: parseAndClamp(document.getElementById('m-ly-d').value, { min: 5, max: 20000, fallback: 500, label: '構件深度' }).value, color: sanitizeColor(document.getElementById('m-ly-color').value, '#a78bfa'), opacity: parseAndClamp(document.getElementById('m-ly-op').value, { min: 0.2, max: 1, fallback: 0.9, label: '不透明度' }).value };
      if (document.getElementById('m-ly-save-preset').checked) { appState.commonLayers.push({ id: uid('cl'), ...spec }); saveCommonLayers(); }
      addLayerToCurrentSub(spec);
    }
  });
}
function addLayerToCurrentSub(spec) {
  const item = getCurrentItem(); pushUndoSnapshot(`放入構件「${spec.name}」`);
  const id = uid('layer'), pos = spec.pos || findNonOverlappingPos(item, spec.h / 2 + 27, [spec.w / 2, spec.h / 2, spec.d / 2]);
  item.extraLayers.push({ id, stepId: appState.activeSubStepId, name: spec.name, w: spec.w, h: spec.h, d: spec.d, pos, rot: [0, 0, 0], color: sanitizeColor(spec.color, '#a78bfa'), opacity: spec.opacity ?? 0.9 });
  appState.selectedObjs = [{ kind: 'layer', id }]; appState.assemblyTool = 'translate'; saveLibraryToStorage(); renderAll(false); if (!spec.pos) startGhostFollow('layer', id);
}

// 總控與業務操作
function renderAll(reframe = false) {
  supplyGuard(true); queueMicrotask(ghostGuard); queueMicrotask(stageSync); queueMicrotask(syncLeft);
  renderLibraryDrawer(); updateUndoButtons(); rememberOpen(); setTimeout(fieldStatusSync, 0);
  const isOv = appState.viewMode === 'overview';
  document.getElementById('mode-overview').classList.toggle('active', isOv); document.getElementById('mode-overview').setAttribute('aria-selected', String(isOv));
  document.getElementById('mode-edit').classList.toggle('active', !isOv); document.getElementById('mode-edit').setAttribute('aria-selected', String(!isOv));
  document.getElementById('big-canvas-workspace').style.display = isOv ? 'flex' : 'none';
  document.getElementById('edit-workspace').style.display = isOv ? 'none' : 'flex';
  if (isOv) buildBigCanvasFlowchart(reframe);
  else {
    stopTour();
    document.querySelectorAll('.edit-step-btn').forEach(b => { const a = Number(b.dataset.editStep) === appState.editStep; b.classList.toggle('active', a); b.setAttribute('aria-selected', String(a)); });
    updateEditCameraAspect(); buildEditScene(reframe); renderSidebar(); renderEditStepTools(); renderSubStepTimeline(); renderRightInspector();
  }
}

function selectWorkItem(id) { stopTour(); appState.activeItemId = id; appState.selectedObjs = []; appState.hiddenObjKeys.clear(); appState.userManualView = false; appState.minimapUserOverride = null; appState.activeSubStepId = getCurrentItem().assemblySteps[0]?.id || null; renderAll(true); }
function duplicateWorkItem(id) { const s = appState.library.find(x => x.id === id); if (!s) return; const c = JSON.parse(JSON.stringify(s)); c.id = uid('item'); c.name = `${s.name} (副本)`; appState.library.unshift(c); appState.activeItemId = c.id; appState.userManualView = false; saveLibraryToStorage(); showToast('已複製工項'); renderAll(true); }
function deleteWorkItem(id) {
  if (appState.library.length <= 1) return showToast('工項庫至少需保留一個工項', 'warning');
  const t = appState.library.find(x => x.id === id);
  openConfirmModal('刪除工項', `確定要從工項庫刪除「${t?.name}」嗎？該工項包含 ${t?.rawMaterials.length || 0} 種原料、${t?.assemblySteps.length || 0} 個施工子步驟，刪除後無法復原。`, () => { appState.library = appState.library.filter(x => x.id !== id); if (appState.activeItemId === id) appState.activeItemId = appState.library[0].id; appState.userManualView = false; saveLibraryToStorage(); showToast('已刪除工項'); renderAll(true); });
}
function moveSubStep(subId, delta) {
  const item = getCurrentItem(), idx = item.assemblySteps.findIndex(s => s.id === subId), next = idx + delta;
  if (idx < 0 || next < 0 || next >= item.assemblySteps.length) return;
  const moved = item.assemblySteps[idx], neighbor = item.assemblySteps[next], sim = [...item.assemblySteps];
  const [tmp] = sim.splice(idx, 1); sim.splice(next, 0, tmp);
  const check = checkPhaseContiguity(sim);
  if (check.ok) {
    pushUndoSnapshot('調整子步驟順序'); const [m] = item.assemblySteps.splice(idx, 1); item.assemblySteps.splice(next, 0, m);
    if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
    else { const pA = item.nodePositions[moved.id] || { x: 60 + (idx + 2) * (CARD_W + GAP_X), y: 60 }, pB = item.nodePositions[neighbor.id] || { x: 60 + (next + 2) * (CARD_W + GAP_X), y: 60 }; item.nodePositions[moved.id] = { ...pB }; item.nodePositions[neighbor.id] = { ...pA }; }
    saveLibraryToStorage(); renderAll(false); return;
  }
  const broken = check.brokenPhase;
  if (moved.phase !== broken) {
    openConfirmModal('階段不可拆開', `移動「${moved.title}」會將「${broken}」階段拆成兩段。是否將「${moved.title}」直接跨過整個「${broken}」階段？`, () => {
      pushUndoSnapshot('跨階段調整子步驟順序'); const [m] = item.assemblySteps.splice(idx, 1);
      const inds = item.assemblySteps.map((s, i) => s.phase === broken ? i : -1).filter(i => i >= 0);
      item.assemblySteps.splice(delta > 0 ? inds[inds.length - 1] + 1 : inds[0], 0, m);
      if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
      saveLibraryToStorage(); renderAll(false);
    }, '跨過整個階段', 'btn-primary');
  } else {
    openConfirmModal('階段不可拆開', `移動「${moved.title}」會將「${broken}」階段拆成兩段。是否將「${moved.title}」改為不分組並移至「${broken}」階段之外？`, () => {
      pushUndoSnapshot('移出階段並調整順序'); const [m] = item.assemblySteps.splice(idx, 1); m.phase = '';
      const tp = neighbor.phase && neighbor.phase !== broken ? neighbor.phase : broken;
      const inds = item.assemblySteps.map((s, i) => s.phase === tp ? i : -1).filter(i => i >= 0);
      item.assemblySteps.splice(inds.length ? (delta > 0 ? inds[inds.length - 1] + 1 : inds[0]) : Math.max(0, Math.min(item.assemblySteps.length, next)), 0, m);
      pruneCollapsedPhases(item); if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
      saveLibraryToStorage(); renderAll(false);
    }, '改為不分組並移動', 'btn-primary');
  }
}
function deleteSubStep(subId) {
  const item = getCurrentItem(); if (item.assemblySteps.length <= 1) return showToast('至少需保留一個施工子步驟', 'warning');
  const t = item.assemblySteps.find(s => s.id === subId), wC = item.assemblyItems.filter(p => p.stepId === subId).length, lC = item.extraLayers.filter(l => l.stepId === subId).length, fC = item.fasteners.filter(f => f.stepId === subId).length, nC = (item.notes || []).filter(n => n.stepId === subId).length, dC = (item.dims || []).filter(d => d.stepId === subId).length;
  openConfirmModal('刪除施工子步驟', `刪除「${t?.title}」將連帶移除 ${wC} 個加工件、${lC} 個構件與 ${fC} 個固定點${nC || dC ? `，以及 ${nC} 則備忘、${dC} 條尺寸標線` : ''}，確定要刪除嗎？`, () => {
    pushUndoSnapshot(`刪除子步驟「${t?.title}」`);
    item.assemblySteps = item.assemblySteps.filter(s => s.id !== subId); item.assemblyItems = item.assemblyItems.filter(p => p.stepId !== subId); item.fasteners = item.fasteners.filter(f => f.stepId !== subId); item.extraLayers = item.extraLayers.filter(l => l.stepId !== subId); item.notes = (item.notes || []).filter(n => n.stepId !== subId); item.dims = (item.dims || []).filter(d => d.stepId !== subId); delete item.nodePositions[subId];
    pruneCollapsedPhases(item); if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
    if (appState.activeSubStepId === subId) appState.activeSubStepId = item.assemblySteps[0].id;
    appState.selectedObjs = []; saveLibraryToStorage(); showToast('已刪除子步驟'); renderAll(false);
  });
}
function adjustRawQty(id, delta) {
  const r = getCurrentItem().rawMaterials.find(x => x.id === id); if (!r) return;
  if (r.qty + delta < 1) return showToast('原料支數最少為 1 支', 'warning');
  pushUndoSnapshot('調整原料支數'); r.qty += delta;
  document.querySelectorAll('#sidebar [data-action="edit-raw-qty"]').forEach(inp => { if (inp.dataset.id === id) inp.value = r.qty; });
  saveLibraryToStorage(); buildEditScene(false); renderLibraryDrawer();
}
function delRaw(id) {
  const item = getCurrentItem(), r = item.rawMaterials.find(x => x.id === id); if (!r) return;
  const cuts = item.cutRequests.filter(c => c.rawId === id), cutIds = new Set(cuts.map(c => c.id)), partsCnt = item.assemblyItems.filter(p => cutIds.has(p.cutReqId)).length;
  openConfirmModal('刪除原料', `刪除原料「${r.name}」將連帶移除 ${cuts.length} 筆加工件裁切計畫與畫布上 ${partsCnt} 個已組裝加工件，確定要刪除嗎？`, () => { pushUndoSnapshot(`刪除原料「${r.name}」`); item.rawMaterials = item.rawMaterials.filter(x => x.id !== id); item.cutRequests = item.cutRequests.filter(c => c.rawId !== id); item.assemblyItems = item.assemblyItems.filter(p => !cutIds.has(p.cutReqId)); saveLibraryToStorage(); showToast('已刪除原料及關聯項目'); renderAll(false); });
}
function delCut(id) {
  const item = getCurrentItem(), c = item.cutRequests.find(x => x.id === id); if (!c) return;
  const partsCnt = item.assemblyItems.filter(p => p.cutReqId === id).length;
  openConfirmModal('刪除裁切計畫', `刪除「${c.name || c.targetLength + 'mm'}」裁切計畫將連帶移除畫布上 ${partsCnt} 個已組裝加工件，確定要刪除嗎？`, () => { pushUndoSnapshot(`刪除裁切計畫 ${c.targetLength}mm`); item.cutRequests = item.cutRequests.filter(x => x.id !== id); item.assemblyItems = item.assemblyItems.filter(p => p.cutReqId !== id); saveLibraryToStorage(); showToast('已刪除裁切計畫'); renderAll(false); });
}
function spawnPart(cutReqId) {
  const item = getCurrentItem(), cut = item.cutRequests.find(c => c.id === cutReqId), raw = item.rawMaterials.find(r => r.id === cut?.rawId); if (!cut || !raw) return;
  pushUndoSnapshot(`放入加工件 ${cut.targetLength}mm`); const instId = uid('inst'), pos = findNonOverlappingPos(item, raw.h / 2 + 60, [cut.targetLength / 2, raw.h / 2, raw.w / 2]);
  item.assemblyItems.push({ instanceId: instId, stepId: appState.activeSubStepId, cutReqId, name: cut.name ? `${cut.name} ${cut.targetLength}mm` : `加工件 ${cut.targetLength}mm`, w: raw.w, h: raw.h, length: cut.targetLength, pos, rot: [0, 0, 0], color: sanitizeColor(cut.color, '#e09f3e') });
  appState.selectedObjs = [{ kind: 'wood', id: instId }]; appState.assemblyTool = 'translate'; saveLibraryToStorage(); renderAll(false); startGhostFollow('wood', instId);
}
function clearSubFasteners() {
  const item = getCurrentItem(), cnt = item.fasteners.filter(f => f.stepId === appState.activeSubStepId).length;
  if (!cnt) return showToast('目前子步驟尚無固定點', 'warning');
  openConfirmModal('清空本步固定點', `確定要移除本子步驟中的全部 ${cnt} 個固定點嗎？`, () => { pushUndoSnapshot('清空本步固定點'); item.fasteners = item.fasteners.filter(f => f.stepId !== appState.activeSubStepId); appState.selectedObjs = appState.selectedObjs.filter(s => s.kind !== 'fastener'); saveLibraryToStorage(); showToast(`已清空 ${cnt} 個固定點`); renderAll(false); });
}

// 快捷鍵與全域事件
window.addEventListener('keydown', (e) => {
  if (modalBackdrop.classList.contains('open')) { if (e.key === 'Escape') { e.preventDefault(); closeModal(); } return; }
  if (e.key === 'Escape') {
    closeAllDropdowns(); document.querySelectorAll('.hud-hint-wrap.open').forEach(x => x.classList.remove('open'));
    if (appState.viewMode === 'edit' && appState.editStep === 3) {
      if (appState.assemblyTool === 'fastener') { appState.assemblyTool = 'translate'; renderEditStepTools(); buildEditScene(false); showToast('已退出固定點放置模式'); }
      else if (appState.selectedObjs.length) { appState.selectedObjs = []; refreshStep3SelectionUI(); }
    }
    return;
  }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); performUndo(); return; }
  if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) { e.preventDefault(); performRedo(); return; }
  if (appState.viewMode === 'edit' && appState.editStep === 3) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelectedObjects(); return; }
    if (e.key.toLowerCase() === 'w') { appState.assemblyTool = 'translate'; renderEditStepTools(); buildEditScene(false); return; }
    if (e.key.toLowerCase() === 'e') { appState.assemblyTool = 'rotate'; renderEditStepTools(); buildEditScene(false); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && appState.selectedObjs.length) { e.preventDefault(); deleteSelectedObjects(); return; }
    const step = arrowStep(e); if (/^Arrow/.test(e.key) && appState.selectedObjs.length) arrowTip();
    if (e.key === 'ArrowLeft') { e.preventDefault(); nudgeSelectedObjects(0, -step); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nudgeSelectedObjects(0, step); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); nudgeSelectedObjects(e.altKey ? 1 : 2, e.altKey ? step : -step); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); nudgeSelectedObjects(e.altKey ? 1 : 2, e.altKey ? -step : step); }
  }
});

document.getElementById('btn-edit-hint').onclick = (e) => { e.stopPropagation(); document.getElementById('edit-hint-wrap').classList.toggle('open'); };
document.getElementById('btn-big-hint').onclick = (e) => { e.stopPropagation(); document.getElementById('big-hint-wrap').classList.toggle('open'); };
document.addEventListener('click', (e) => { if (!e.target.closest('.hud-hint-wrap')) document.querySelectorAll('.hud-hint-wrap.open').forEach(x => x.classList.remove('open')); });

document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => { appState.viewMode = b.dataset.mode; appState.selectedObjs = []; appState.userManualView = false; renderAll(true); }));
document.querySelectorAll('.edit-step-btn').forEach(b => b.addEventListener('click', () => { camKeep(); appState.editStep = Number(b.dataset.editStep); appState.selectedObjs = []; renderAll(true); camBack(); }));
document.getElementById('header-work-name').addEventListener('change', (e) => { const val = e.target.value.trim(), item = getCurrentItem(); if (!val) { e.target.value = item.name; return showToast('工項名稱不可為空，已還原', 'warning'); } pushUndoSnapshot('修改工項名稱'); item.name = val; saveLibraryToStorage(); renderLibraryDrawer(); });
document.getElementById('header-work-category').addEventListener('change', (e) => { if (e.target.value === '__new') return; pushUndoSnapshot('變更工項分類'); getCurrentItem().category = e.target.value; saveLibraryToStorage(); renderLibraryDrawer(); });

document.getElementById('btn-undo').onclick = performUndo; document.getElementById('btn-redo').onclick = performRedo;
function setLibCollapsed(c) { document.getElementById('library-drawer').classList.toggle('collapsed', c); try { localStorage.setItem('work_item_lib_collapsed', c ? '1' : '0'); } catch {} setTimeout(() => window.dispatchEvent(new Event('resize')), 520); }
document.getElementById('btn-toggle-lib').onclick = () => setLibCollapsed(!document.getElementById('library-drawer').classList.contains('collapsed'));
document.getElementById('btn-lib-collapse').onclick = () => setLibCollapsed(true);
document.getElementById('lib-rail').onclick = () => setLibCollapsed(false);
document.getElementById('btn-toggle-sidebar').onclick = () => document.getElementById('sidebar').classList.toggle('collapsed');
document.getElementById('btn-file-menu').onclick = (e) => { e.stopPropagation(); toggleDropdown('menu-file', e.currentTarget); };
// 85) 使用教學：正式站走站內絕對路徑，本機單檔則開同資料夾的教學頁
function openTutorial() { const u = /\/apps\//.test(location.pathname) ? '/apps/work-item-editor-guide/' : 'work-item-editor-guide/index.html'; let w = null; try { w = window.open(u, '_blank'); } catch (e) {} if (w) { try { w.opener = null; } catch (e) {} } else location.href = u; } // 86) 分頁開不出來（被擋或 App 內建瀏覽器不支援）就改在原分頁開，工項有自動儲存
document.getElementById('btn-tutorial').onclick = openTutorial; document.getElementById('btn-tutorial-menu').onclick = openTutorial;
document.getElementById('btn-layout-menu').onclick = (e) => { e.stopPropagation(); toggleDropdown('menu-layout', e.currentTarget); };
document.getElementById('lib-search').oninput = (e) => { appState.searchQuery = e.target.value; renderLibraryDrawer(); };
document.getElementById('tour-speed').onchange = (e) => { appState.tourSpeedMs = Number(e.target.value) || 2100; };

document.getElementById('btn-new-item').onclick = () => {
  const n = { id: uid('item'), name: `新工項 #${appState.library.length + 1}`, category: '', kerf: 3, layoutMode: 'auto', manualLayout: false, collapsedPhases: [], rawMaterials: [{ id: uid('raw'), name: '柳安角材 (8尺)', w: 33, h: 27, length: 2424, qty: 1, fol: 1, color: '#d4a373' }], cutRequests: [], assemblySteps: [{ id: uid('sub'), title: '基礎骨架組裝', desc: '將裁切後的加工件定位組裝。', phase: '' }], assemblyItems: [], fasteners: [], extraLayers: [], nodePositions: {} };
  appState.library.unshift(n); appState.activeItemId = n.id; appState.activeSubStepId = n.assemblySteps[0].id; appState.viewMode = 'edit'; appState.editStep = 1; appState.userManualView = false;
  saveLibraryToStorage(); showToast('已建立新工項'); renderAll(true);
};
document.getElementById('btn-reset-presets').onclick = () => openConfirmModal('重置預設範例庫', `此動作會覆蓋目前工項庫中的 ${appState.library.length} 筆工項並恢復為系統預設的 3 套範例（含階段分組），確定嗎？`, () => {
  appState.library = createDefaultPresets(); appState.activeItemId = appState.library[0].id; appState.activeSubStepId = appState.library[0].assemblySteps[0].id; appState.userManualView = false; appState.minimapUserOverride = null; historyMap.clear();
  saveLibraryToStorage(); showToast('已重置預設工法範例庫'); renderAll(true);
});

function applyBigCanvasLayoutMode(mode) {
  closeAllDropdowns(); stopTour(); const item = getCurrentItem();
  item.layoutMode = mode; item.manualLayout = false; appState.userManualView = false;
  item.nodePositions = computeLayoutPositions(item, mode);
  flowNodes.forEach(n => { const p = item.nodePositions[n.key]; if (p) { n.el.style.left = `${p.x}px`; n.el.style.top = `${p.y}px`; } });
  updatePhaseGroupBoxes(); updateFlowEdges(); fitAllNodes(true); saveLibraryToStorage();
}
document.getElementById('btn-layout-auto').onclick = () => applyBigCanvasLayoutMode('auto');
document.getElementById('btn-layout-grid').onclick = () => applyBigCanvasLayoutMode('grid');
document.getElementById('btn-layout-row').onclick = () => applyBigCanvasLayoutMode('row');
document.getElementById('btn-fit-view').onclick = () => { closeAllDropdowns(); stopTour(); appState.userManualView = false; fitAllNodes(true); };
document.getElementById('btn-play-tour').onclick = toggleBigCanvasTour;
document.getElementById('btn-tour-prev').onclick = () => stepTourBy(-1);
document.getElementById('btn-tour-next').onclick = () => stepTourBy(1);
document.getElementById('btn-quick-add-sub').onclick = () => openSubStepModal(null, true);
document.getElementById('btn-zoom-in').onclick = () => zoomBigCanvasAt(1.15, bigViewport.clientWidth / 2, bigViewport.clientHeight / 2, true);
document.getElementById('btn-zoom-out').onclick = () => zoomBigCanvasAt(0.85, bigViewport.clientWidth / 2, bigViewport.clientHeight / 2, true);

const bomDrawer = document.getElementById('bom-drawer');
document.getElementById('btn-toggle-bom').onclick = (e) => { const o = bomDrawer.classList.toggle('visible'); e.currentTarget.classList.toggle('toggled', o); if (o) renderBomDrawer(); };
document.getElementById('btn-close-bom').onclick = () => { bomDrawer.classList.remove('visible'); document.getElementById('btn-toggle-bom').classList.remove('toggled'); };
document.getElementById('btn-print-bom').onclick = printBomReport;
document.getElementById('btn-export-csv').onclick = exportBomCsv;

document.getElementById('btn-export-json').onclick = () => { closeAllDropdowns(); const item = getCurrentItem(), blob = new Blob([JSON.stringify(item, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${item.name}.json`; a.click(); URL.revokeObjectURL(a.href); showToast('已匯出目前工項 JSON'); };
document.getElementById('btn-import-json').onclick = () => { closeAllDropdowns(); document.getElementById('file-import').click(); };
document.getElementById('file-import').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    let parsed; try { parsed = JSON.parse(r.result); } catch { return showToast('匯入失敗：不是合法的 JSON 檔案格式', 'error'); }
    const res = validateWorkItem(parsed); if (!res.ok) return showToast(`匯入被拒：${res.reason}`, 'error');
    const go = () => { const imp = res.item; imp.id = uid('item'); const pA = appState.activeItemId, pS = appState.activeSubStepId, pM = appState.viewMode;
    appState.library.unshift(imp); appState.activeItemId = imp.id; appState.activeSubStepId = imp.assemblySteps[0].id; appState.viewMode = 'overview'; appState.userManualView = false;
    try { renderAll(true); saveLibraryToStorage(); showToast(res.repairs.length ? `已匯入「${imp.name}」，並補建 ${res.repairs.length} 項缺漏的資料（沒有刪除任何料）` : `已成功匯入「${imp.name}」`, res.repairs.length ? 'warning' : 'success'); }
    catch (err) { appState.library.shift(); appState.activeItemId = pA; appState.activeSubStepId = pS; appState.viewMode = pM; renderAll(false); showToast(`匯入渲染失敗已中止：${err.message}`, 'error'); } };
    if (!res.repairs.length) return go();
    openModal({ title: '這個檔案有缺漏的資料', confirmText: '補建後匯入', bodyHtml: `<p style="margin:0 0 8px;line-height:1.6;">檔案裡有些引用對不上。匯入時會自動補建缺少的加工件或原料，<b>不會刪除任何料</b>；按「取消」則不匯入，工項庫保持原樣。</p><ul style="margin:0;padding-left:18px;line-height:1.6;">${res.repairs.slice(0, 10).map(t => `<li>${esc(t)}</li>`).join('')}${res.repairs.length > 10 ? `<li>…另有 ${res.repairs.length - 10} 項</li>` : ''}</ul>`, onConfirm: () => { go(); } });
  };
  r.readAsText(file); e.target.value = '';
};

document.getElementById('btn-export-library').onclick = () => {
  closeAllDropdowns();
  const backup = { type: 'work_item_library_backup', version: 4, exportedAt: new Date().toISOString(), items: appState.library, commonLayers: appState.commonLayers };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `工項庫備份_${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  showToast(`已匯出整個工項庫（共 ${appState.library.length} 筆）`);
};
document.getElementById('btn-import-library').onclick = () => { closeAllDropdowns(); document.getElementById('file-import-lib').click(); };
document.getElementById('file-import-lib').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    let parsed; try { parsed = JSON.parse(r.result); } catch { return showToast('匯入整庫失敗：不是合法的 JSON 檔案', 'error'); }
    const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.items) ? parsed.items : null);
    if (!arr || !arr.length) return showToast('匯入整庫被拒：檔案內找不到有效的工項陣列 (items)', 'error');
    const validated = [], badRows = [], repRows = [];
    for (let i = 0; i < arr.length; i++) { const res = validateWorkItem(arr[i]); if (!res.ok) badRows.push(`第 ${i + 1} 筆（${res.reason}）`); else { validated.push(res.item); if (res.repairs.length) repRows.push(`「${res.item.name}」：${res.repairs.join('；')}`); } }
    if (!validated.length) return showToast(`匯入整庫被拒：全部 ${arr.length} 筆都驗證失敗，例如${badRows[0]}`, 'error');
    openModal({
      title: `匯入工項庫備份（可匯入 ${validated.length} 筆${badRows.length ? `，略過 ${badRows.length} 筆格式不正確` : ''}）`, confirmText: '確認匯入',
      bodyHtml: `<div class="field"><label for="m-lib-mode">請選擇匯入方式</label><select class="input" id="m-lib-mode"><option value="merge">合併加入現有工項庫（保留目前 ${appState.library.length} 筆）</option><option value="replace">取代整個現有工項庫</option></select></div>${repRows.length ? `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff7e6;border:1px solid #f3d08a;line-height:1.6;font-size:12.5px;"><b>${repRows.length} 筆工項有缺漏的引用，匯入時會補建，不會刪除任何料：</b><ul style="margin:4px 0 0;padding-left:18px;">${repRows.slice(0, 8).map(t => `<li>${esc(t)}</li>`).join('')}${repRows.length > 8 ? '<li>…</li>' : ''}</ul></div>` : ''}`,
      onConfirm: () => {
        const mode = document.getElementById('m-lib-mode').value, prevLib = appState.library, prevId = appState.activeItemId; let dupFixed = 0;
        if (mode === 'merge') { validated.forEach(v => { v.id = uid('item'); }); appState.library = [...validated, ...appState.library]; }
        else { const seen = new Set(); validated.forEach(v => { if (seen.has(v.id)) { v.id = uid('item'); dupFixed++; } seen.add(v.id); }); appState.library = validated; historyMap.clear(); }
        if (Array.isArray(parsed.commonLayers)) { const vCl = sanitizeCommonLayersList(parsed.commonLayers); if (vCl.length) { if (mode === 'merge') { const have = new Set(appState.commonLayers.map(c => c.id)); appState.commonLayers = [...appState.commonLayers, ...vCl.filter(c => !have.has(c.id))]; } else appState.commonLayers = vCl; saveCommonLayers(); } }
        appState.activeItemId = appState.library[0].id; appState.activeSubStepId = appState.library[0].assemblySteps[0].id; appState.viewMode = 'overview'; appState.userManualView = false;
        try { renderAll(true); saveLibraryToStorage(); showToast(`已成功${mode === 'merge' ? '合併' : '還原'} ${validated.length} 筆工項${dupFixed ? `（已自動修正 ${dupFixed} 筆重複 ID）` : ''}${badRows.length ? `；略過 ${badRows.length} 筆格式不正確：${badRows.slice(0, 3).join('、')}${badRows.length > 3 ? '…' : ''}` : ''}`, badRows.length ? 'warning' : 'success'); }
        catch (err) { appState.library = prevLib; appState.activeItemId = prevId; renderAll(false); showToast(`整庫渲染失敗已回滾：${err.message}`, 'error'); }
      }
    });
  };
  r.readAsText(file); e.target.value = '';
};

// =========================================================================
// 介面 v5 互動層：拿起卡片的擺盪、畫布拋甩慣性、數字欄位拖曳刷值
// =========================================================================
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1) 拿起卡片：抓住標題拖曳時卡片會浮起，並像掛在指尖一樣隨速度擺盪，放開後晃兩下才停
let liftCard = null, liftReleasing = null, liftLastX = 0, liftVel = 0, liftTilt = 0, liftTiltV = 0, liftRaf = 0;
function liftTick() {
  const el = liftCard || liftReleasing; if (!el) { liftRaf = 0; return; }
  const target = liftCard ? Math.max(-6, Math.min(6, liftVel * 0.3)) : 0;
  liftTiltV += (target - liftTilt) * 0.16; liftTiltV *= 0.8; liftTilt += liftTiltV; liftVel *= 0.82;
  el.style.setProperty('--tilt', `${liftTilt.toFixed(2)}deg`);
  if (!liftCard && Math.abs(liftTilt) < 0.03 && Math.abs(liftTiltV) < 0.03) { el.style.removeProperty('--tilt'); liftReleasing = null; liftTilt = 0; liftTiltV = 0; liftRaf = 0; return; }
  liftRaf = requestAnimationFrame(liftTick);
}
flowNodesStage.addEventListener('pointerdown', (e) => {
  const h = e.target.closest('.flow-card-header'); if (!h || e.target.closest('button') || prefersReducedMotion) return;
  if (liftReleasing) liftReleasing.style.removeProperty('--tilt');
  liftReleasing = null; liftCard = h.closest('.flow-card'); liftCard.classList.add('is-lifted'); liftLastX = e.clientX; liftVel = 0;
  if (!liftRaf) liftRaf = requestAnimationFrame(liftTick);
}, true);
window.addEventListener('pointermove', (e) => { if (!liftCard) return; liftVel = liftVel * 0.55 + (e.clientX - liftLastX) * 0.45; liftLastX = e.clientX; });
window.addEventListener('pointerup', () => { if (!liftCard) return; liftCard.classList.remove('is-lifted'); liftReleasing = liftCard; liftCard = null; });

// 2) 畫布慣性：拖著畫布甩出去，會帶著速度滑行再慢慢停下
const panFling = { vx: 0, vy: 0, lx: 0, ly: 0, t: 0, active: false, raf: 0 };
function panFlingTick() {
  if (isPanning || targetTransform || Math.hypot(panFling.vx, panFling.vy) < 0.35) { panFling.raf = 0; return; }
  viewTransform.x += panFling.vx; viewTransform.y += panFling.vy; panFling.vx *= 0.92; panFling.vy *= 0.92;
  applyStageTransform(); panFling.raf = requestAnimationFrame(panFlingTick);
}
window.addEventListener('pointerdown', () => { panFling.vx = panFling.vy = 0; panFling.active = false; }, true);
bigViewport.addEventListener('wheel', () => { panFling.vx = panFling.vy = 0; }, { capture: true, passive: true });
window.addEventListener('pointermove', (e) => {
  if (!isPanning) return;
  if (!panFling.active) { panFling.active = true; panFling.vx = panFling.vy = 0; }
  else { panFling.vx = panFling.vx * 0.5 + (e.clientX - panFling.lx) * 0.5; panFling.vy = panFling.vy * 0.5 + (e.clientY - panFling.ly) * 0.5; }
  panFling.lx = e.clientX; panFling.ly = e.clientY; panFling.t = performance.now();
});
window.addEventListener('pointerup', () => {
  if (!panFling.active) return; panFling.active = false;
  if (prefersReducedMotion || performance.now() - panFling.t > 70 || Math.hypot(panFling.vx, panFling.vy) < 2) { panFling.vx = panFling.vy = 0; return; }
  if (!panFling.raf) panFling.raf = requestAnimationFrame(panFlingTick);
});

// 3) 拖曳刷值：在屬性面板的數字欄位標籤上左右拖曳即可改值（Shift ×10、Alt ×0.1），座標會即時反映在 3D 畫面
const inspectorEl = document.getElementById('right-inspector');
function tagScrubLabels() {
  inspectorEl.querySelectorAll('label[for]').forEach(lb => {
    const inp = document.getElementById(lb.htmlFor);
    if (inp && inp.type === 'number' && !lb.classList.contains('scrub')) { lb.classList.add('scrub'); lb.title = '左右拖曳可快速調整（Shift ×10，Alt ×0.1）'; }
  });
}
new MutationObserver(tagScrubLabels).observe(inspectorEl, { childList: true });
inspectorEl.addEventListener('pointerdown', (e) => {
  const lb = e.target.closest('label.scrub'); if (!lb || e.pointerType === 'touch') return;
  const inp = document.getElementById(lb.htmlFor); if (!inp) return;
  e.preventDefault();
  const start = parseFloat(inp.value) || 0, sx = e.clientX, step = parseFloat(inp.step) || 1;
  const axis = { 'insp-x': 0, 'insp-y': 1, 'insp-z': 2 }[inp.id], ref = appState.selectedObjs[0];
  const mesh = (axis !== undefined && ref) ? editContentGroup.children.find(c => c.userData?.kind === ref.kind && c.userData?.id === ref.id) : null;
  let moved = false;
  const onM = (ev) => {
    const dx = ev.clientX - sx; if (!moved && Math.abs(dx) < 3) return;
    if (!moved) { moved = true; document.body.classList.add('is-scrubbing'); lb.classList.add('scrubbing'); }
    const mult = ev.shiftKey ? 10 : ev.altKey ? 0.1 : 1;
    const v = Math.round((start + Math.round(dx / 6) * step * mult) * 10) / 10;
    inp.value = v; if (mesh) mesh.position.setComponent(axis, v);
  };
  const onU = () => {
    window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU);
    document.body.classList.remove('is-scrubbing'); lb.classList.remove('scrubbing');
    if (moved) inp.dispatchEvent(new Event('change', { bubbles: true })); else inp.focus();
  };
  window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU);
});

// 4) 時間軸：滑鼠滾輪直接橫向捲動（捲軸已隱藏，兩端以漸層提示還有內容）
document.getElementById('substep-timeline').addEventListener('wheel', (e) => {
  const tr = e.target.closest('.timeline-track'); if (!tr || tr.scrollWidth <= tr.clientWidth) return;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); tr.scrollLeft += e.deltaY; }
}, { passive: false });

// =========================================================================
// 介面 v5 巧思層：指令面板、算式輸入、清單與 3D 互相指認、雙擊與鍵盤
// =========================================================================

// 5) 指令面板（Ctrl+K）：一個輸入框找到任何工項、步驟或功能，不必記得它藏在哪個選單
const cmdk = document.createElement('div'); cmdk.id = 'cmdk';
cmdk.innerHTML = `<div class="cmdk-panel" role="dialog" aria-label="指令面板"><div class="cmdk-input-row">${ic('target')}<input id="cmdk-input" placeholder="搜尋工項、步驟或功能…" autocomplete="off" spellcheck="false" /><kbd>Esc</kbd></div><div class="cmdk-list" id="cmdk-list"></div><div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 選擇</span><span><kbd>Enter</kbd> 執行</span></div></div>`;
document.body.appendChild(cmdk);
const cmdkInput = document.getElementById('cmdk-input'), cmdkList = document.getElementById('cmdk-list');
let cmdkItems = [], cmdkFiltered = [], cmdkIdx = 0;
const clickId = (id) => () => document.getElementById(id)?.click();
function setAllPhasesCollapsed(collapse) {
  const item = getCurrentItem(), phases = getExistingPhases(item); if (!phases.length) return showToast('這個工項還沒有設定階段', 'warning');
  pushUndoSnapshot(collapse ? '折疊全部階段' : '展開全部階段'); item.collapsedPhases = collapse ? [...phases] : [];
  if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  saveLibraryToStorage(); appState.viewMode = 'overview'; renderAll(true);
}
function buildCmdkItems() {
  const item = getCurrentItem(), list = [];
  const goEdit = (step, subId) => () => { stopTour(); appState.viewMode = 'edit'; appState.editStep = step; if (subId) appState.activeSubStepId = subId; appState.selectedObjs = []; renderAll(true); };
  list.push({ g: '前往步驟', icon: 'edit', label: '1 原料準備', kw: 'raw yuanliao', run: goEdit(1) }, { g: '前往步驟', icon: 'edit', label: '2 裁切加工', kw: 'cut caiqie', run: goEdit(2) });
  item.assemblySteps.forEach((s, i) => list.push({ g: '前往步驟', icon: 'edit', label: `3-${i + 1} ${s.title}`, sub: s.phase ? `階段：${s.phase}` : '', kw: s.desc || '', run: goEdit(3, s.id) }));
  appState.library.forEach(w => { if (w.id !== item.id) list.push({ g: '切換工項', icon: 'file', label: w.name, sub: w.category || '', kw: '', run: () => selectWorkItem(w.id) }); });
  const isOv = appState.viewMode === 'overview';
  list.push(
    { g: '功能', icon: isOv ? 'edit' : 'grid', label: isOv ? '切換到工項編輯' : '切換到流程總覽', kw: 'mode', run: clickId(isOv ? 'mode-edit' : 'mode-overview') },
    { g: '功能', icon: 'plus', label: '新增子步驟', kw: 'add step', run: () => openSubStepModal(null, isOv) },
    { g: '功能', icon: 'plus', label: '新增工項', kw: 'new item', run: clickId('btn-new-item') },
    { g: '功能', icon: 'undo', label: '復原', sub: 'Ctrl+Z', kw: 'undo', run: performUndo },
    { g: '功能', icon: 'redo', label: '重做', sub: 'Ctrl+Y', kw: 'redo', run: performRedo },
    { g: '功能', icon: 'sidebar', label: '顯示或隱藏工項庫', kw: 'library sidebar', run: clickId('btn-toggle-lib') },
    { g: '功能', icon: 'file', label: '匯出目前工項 JSON', kw: 'export', run: clickId('btn-export-json') },
    { g: '功能', icon: 'bom', label: '匯出工料總表 CSV', kw: 'export bom', run: exportBomCsv },
    { g: '功能', icon: 'bom', label: '列印工料總表', kw: 'print bom', run: printBomReport },
    { g: '功能', icon: 'target', label: '鍵盤快捷鍵一覽', sub: '?', kw: 'shortcut help keyboard', run: () => toggleKeySheet(true) },
    { g: '功能', icon: 'book', label: '使用教學', sub: '另開分頁', kw: 'guide tutorial help manual 教學 說明', run: openTutorial }
  );
  if (isOv) list.push(
    { g: '流程總覽', icon: 'target', label: '適應全部畫面', sub: 'F', kw: 'fit zoom', run: () => { appState.userManualView = false; fitAllNodes(true); } },
    { g: '流程總覽', icon: 'play', label: '播放或停止時序導覽', sub: '空白鍵', kw: 'tour play', run: toggleBigCanvasTour },
    { g: '流程總覽', icon: 'layout', label: '自動排列卡片', kw: 'layout auto', run: clickId('btn-layout-auto') },
    { g: '流程總覽', icon: 'bom', label: '開啟或關閉工料總表', kw: 'bom', run: clickId('btn-toggle-bom') },
    { g: '流程總覽', icon: 'target', label: '純檢視模式', sub: 'V', kw: 'viewer share present', run: () => setViewer(true) },
    { g: '流程總覽', icon: 'target', label: 'X 光透視', sub: 'X', kw: 'xray', run: () => setFx({ xray: !viewFx.xray }) },
    { g: '功能', icon: 'target', label: '結構健檢（穿插與懸空）', kw: 'check collision float', run: () => { if (appState.viewMode !== 'edit' || appState.editStep !== 3) { appState.viewMode = 'edit'; appState.editStep = 3; renderAll(true); } if (!checkOn) toggleCheck(); } },
    { g: '流程總覽', icon: 'fold', label: '折疊全部階段', kw: 'collapse phase', run: () => setAllPhasesCollapsed(true) },
    { g: '流程總覽', icon: 'unfold', label: '展開全部階段', kw: 'expand phase', run: () => setAllPhasesCollapsed(false) }
  );
  return list;
}
function renderCmdk() {
  const q = cmdkInput.value.trim().toLowerCase();
  cmdkFiltered = cmdkItems.filter(c => !q || q.split(/\s+/).every(t => `${c.label} ${c.sub || ''} ${c.kw} ${c.g}`.toLowerCase().includes(t)));
  cmdkIdx = Math.max(0, Math.min(cmdkIdx, cmdkFiltered.length - 1));
  let html = '', lastG = null;
  cmdkFiltered.forEach((c, i) => {
    if (c.g !== lastG) { html += `<div class="cmdk-group">${esc(c.g)}</div>`; lastG = c.g; }
    html += `<div class="cmdk-item ${i === cmdkIdx ? 'active' : ''}" data-i="${i}">${ic(c.icon)}<span class="cmdk-label">${esc(c.label)}</span>${c.sub ? `<span class="cmdk-sub">${esc(c.sub)}</span>` : ''}</div>`;
  });
  cmdkList.innerHTML = html || `<div class="cmdk-empty">找不到「${esc(cmdkInput.value)}」</div>`;
  cmdkList.querySelector('.cmdk-item.active')?.scrollIntoView({ block: 'nearest' });
}
function openCmdk() { if (modalBackdrop.classList.contains('open') || isViewer()) return; closeAllDropdowns(); cmdkItems = buildCmdkItems(); cmdkInput.value = ''; cmdkIdx = 0; cmdk.classList.add('open'); renderCmdk(); cmdkInput.focus(); }
function closeCmdk() { cmdk.classList.remove('open'); cmdkInput.blur(); }
function runCmdk(i) { const c = cmdkFiltered[i]; if (!c) return; closeCmdk(); c.run(); }
cmdkInput.addEventListener('input', () => { cmdkIdx = 0; renderCmdk(); });
cmdk.addEventListener('pointerdown', (e) => { if (e.target === cmdk) closeCmdk(); });
cmdkList.addEventListener('click', (e) => { const it = e.target.closest('.cmdk-item'); if (it) runCmdk(Number(it.dataset.i)); });
cmdkList.addEventListener('pointermove', (e) => { const it = e.target.closest('.cmdk-item'); if (it && Number(it.dataset.i) !== cmdkIdx) { cmdkIdx = Number(it.dataset.i); cmdkList.querySelectorAll('.cmdk-item').forEach(x => x.classList.toggle('active', x === it)); } });
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); cmdk.classList.contains('open') ? closeCmdk() : openCmdk(); return; }
  if (!cmdk.classList.contains('open')) return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); closeCmdk(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); cmdkIdx = (cmdkIdx + 1) % Math.max(1, cmdkFiltered.length); renderCmdk(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); cmdkIdx = (cmdkIdx - 1 + cmdkFiltered.length) % Math.max(1, cmdkFiltered.length); renderCmdk(); }
  else if (e.key === 'Enter') { e.preventDefault(); runCmdk(cmdkIdx); }
}, true);
const cmdkTrigger = document.createElement('button'); cmdkTrigger.className = 'cmdk-trigger'; cmdkTrigger.type = 'button'; cmdkTrigger.setAttribute('aria-label', '開啟指令面板');
cmdkTrigger.innerHTML = `${ic('target')}<span>搜尋或執行…</span><kbd>Ctrl K</kbd>`; cmdkTrigger.onclick = openCmdk;
document.querySelector('.header-right').prepend(cmdkTrigger);

// 6) 數字欄位可直接打算式：例如長度欄輸入 2424/3 或 1830-33*2，離開欄位時自動算出結果
const isNumField = (el) => el && el.tagName === 'INPUT' && (el.type === 'number' || el.dataset.numField === '1');
document.addEventListener('focusin', (e) => {
  const el = e.target; if (!(el.tagName === 'INPUT' && el.type === 'number')) return;
  el.dataset.numField = '1'; el.type = 'text'; el.inputMode = 'decimal'; el.autocomplete = 'off';
  if (!el.title) el.title = '可直接輸入算式，例如 2424/3 或 1830-33*2';
  requestAnimationFrame(() => { if (document.activeElement === el) el.select(); });
});
function evalNumField(el) {
  const hv = halfNum(el.value).trim().replace(/^(-?\d{1,3}(?:,\d{3})+)(\.\d+)?$/, (m, a, b) => a.replace(/,/g, '') + (b || '')); if (hv !== el.value) el.value = hv; // 全形轉半形；1,200 這種千分位也認得
  const raw = el.value.trim().replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/^=/, '');
  if (!raw || /^-?\d*\.?\d+$/.test(raw) || !/^[\d\s.+\-*/()]+$/.test(raw)) return;
  try { const v = Function(`"use strict";return (${raw})`)(); if (Number.isFinite(v)) { const r = Math.round(v * 100) / 100; el.value = String(r); showToast(`${raw.replace(/\*/g, '×').replace(/\//g, '÷')} = ${r}`); } } catch {}
}
document.addEventListener('change', (e) => { if (e.target.dataset?.numField === '1') evalNumField(e.target); }, true);
document.addEventListener('focusout', (e) => { const el = e.target; if (el.dataset?.numField !== '1') return; if (el.value === '' || /^-?\d*\.?\d+$/.test(el.value.trim())) { el.type = 'number'; delete el.dataset.numField; } });
document.addEventListener('keydown', (e) => {
  const el = e.target; if (el.dataset?.numField !== '1') return;
  if (e.key === 'Enter') { el.blur(); return; }
  if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
  e.preventDefault(); evalNumField(el);
  const step = (parseFloat(el.getAttribute('step')) || 1) * (e.shiftKey ? 10 : 1), cur = parseFloat(el.value) || 0;
  el.value = String(Math.round((cur + (e.key === 'ArrowUp' ? step : -step)) * 100) / 100); fieldStepped = el; el.dispatchEvent(new Event('input', { bubbles: true }));
});

// 92) 欄位輸入的套用規則：離開欄位（或 Enter）才套用；Esc 還原成進欄位時的內容；還沒套用時狀態顯示「尚未套用」，關閉或重新整理前先套用
const FIELD_SEL = '#header-work-name,#inp-kerf,#sidebar [data-action^="edit-"],#sidebar [data-stock-k],#sidebar [data-cs-title],#sidebar [data-cs-desc],#right-inspector [id^="insp-"],#mr-mod,[data-site-id],[data-g-v],[data-sp-title]';
const isLiveField = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && !['color', 'range', 'checkbox', 'radio', 'file'].includes(el.type) && el.matches(FIELD_SEL);
const fieldStart = new WeakMap(); var fieldStepped = null, fieldSent = false, fieldAway = null, savePrev = null; // fieldSent：這次改的內容已經送出過 change；fieldAway：切到別的視窗時還停在裡面的欄位
const fieldDirty = (el) => isLiveField(el) && fieldStart.has(el) && el.value !== fieldStart.get(el);
function fieldStatusSync() {
  const p = document.getElementById('save-status'), t = document.getElementById('save-status-text'), on = fieldDirty(document.activeElement) && !p.classList.contains('error');
  if (on) { if (t.textContent !== '尚未套用') savePrev = t.textContent; t.textContent = '尚未套用'; p.title = '正在輸入的內容還沒套用；按 Enter 或點別的地方就會套用並儲存，按 Esc 取消'; }
  else if (p.classList.contains('pending')) { if (t.textContent === '尚未套用') t.textContent = savePrev || '已儲存'; p.title = '自動儲存狀態'; }
  p.classList.toggle('pending', on);
}
document.addEventListener('focusin', (e) => {
  const el = e.target, back = fieldAway === el; fieldAway = null; if (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') return;
  if (!back) { fieldStart.set(el, el.value); fieldSent = false; } setTimeout(fieldStatusSync, 0); // 切到別的視窗再回來不算重新進欄位，原始內容不能換掉
}, true);
document.addEventListener('input', () => { fieldSent = false; fieldStatusSync(); }, true);
window.addEventListener('change', (e) => { const el = e.target; fieldSent = true; if (fieldStepped === el) fieldStepped = null; setTimeout(() => { if (fieldStart.has(el)) fieldStart.set(el, el.value); fieldStatusSync(); }, 0); }, true);
// 程式寫進欄位的數字（方向鍵）、或切過視窗之後，瀏覽器不一定會在離開時發 change，這裡補上
function fieldFlush(el) { const need = !fieldSent && fieldStart.has(el) && el.value !== fieldStart.get(el) && (fieldStepped === el || isLiveField(el)); fieldStepped = null; if (need) el.dispatchEvent(new Event('change', { bubbles: true })); }
document.addEventListener('focusout', (e) => { const el = e.target; if (document.activeElement === el) { fieldAway = el; return; } fieldFlush(el); setTimeout(fieldStatusSync, 0); }, true);
window.addEventListener('keydown', (e) => {
  const el = e.target; if (e.key !== 'Escape' || e.isComposing || e.keyCode === 229 || !fieldDirty(el)) return;
  e.preventDefault(); e.stopImmediatePropagation(); fieldStepped = null; el.value = fieldStart.get(el); el.select?.(); fieldStatusSync();
}, true);
function fieldCommit() { const el = document.activeElement; if (!fieldDirty(el) || fieldSent) return; el.blur(); fieldFlush(el); }
window.addEventListener('beforeunload', fieldCommit, true); window.addEventListener('pagehide', fieldCommit, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && matchMedia('(pointer:coarse)').matches) fieldCommit(); }); // 手機切走後可能直接被系統關掉，等不到 pagehide

// 93) 記住上次開的工項與子步驟。重新整理看這個分頁自己的；重新開啟看最後一次用的
const LAST_OPEN = 'work_item_last_open'; var lastOpenStr = '', openReady = false; // 啟動途中也會更新畫面，還原完成前不要寫，免得蓋掉上次的紀錄
function rememberOpen() {
  if (!openReady) return;
  const str = JSON.stringify({ id: appState.activeItemId, sub: appState.activeSubStepId }); if (str === lastOpenStr) return; lastOpenStr = str;
  try { sessionStorage.setItem(LAST_OPEN, str); localStorage.setItem(LAST_OPEN, str); } catch {}
}
function restoreOpen() {
  openReady = true;
  for (const get of [() => sessionStorage, () => localStorage]) {
    try { const o = JSON.parse(get().getItem(LAST_OPEN) || 'null'), it = o && appState.library.find(i => i.id === o.id); if (!it) continue; appState.activeItemId = it.id; appState.activeSubStepId = (it.assemblySteps.find(s => s.id === o.sub) || it.assemblySteps[0])?.id || null; return true; } catch {}
  }
  return false;
}
window.addEventListener('focus', () => { lastOpenStr = ''; rememberOpen(); }); // 多分頁時以最後看的那個分頁為準

// 7) 清單與 3D 互相指認：滑過清單列，3D 裡對應的物件會亮起；滑過 3D 物件，游標旁顯示它的名稱並標出清單列
let hoverMesh = null, hoverSaved = [];
function clearHoverMesh() { hoverSaved.forEach(([m, col, int]) => { if (m.emissive) { m.emissive.copy(col); m.emissiveIntensity = int; } }); hoverSaved = []; hoverMesh = null; }
function setHoverMesh(mesh) {
  if (mesh === hoverMesh) return; clearHoverMesh(); if (!mesh) return; hoverMesh = mesh;
  mesh.traverse(o => { const m = o.material; if (m && m.emissive) { hoverSaved.push([m, m.emissive.clone(), m.emissiveIntensity]); m.emissive.set('#e5590f'); m.emissiveIntensity = 0.75; } });
}
const findEditMesh = (kind, id) => editContentGroup.children.find(c => c.userData?.kind === kind && c.userData?.id === id);
const sidebarEl = document.getElementById('sidebar');
sidebarEl.addEventListener('mouseover', (e) => { const row = e.target.closest('.obj-row'); if (row) setHoverMesh(findEditMesh(row.dataset.kind, row.dataset.id) || null); });
sidebarEl.addEventListener('mouseleave', () => setHoverMesh(null));
sidebarEl.addEventListener('mouseout', (e) => { if (e.target.closest('.obj-row') && !e.relatedTarget?.closest?.('.obj-row')) setHoverMesh(null); });
const objTip = document.createElement('div'); objTip.id = 'obj-tip'; editCanvasWrap.appendChild(objTip);
let tipRaf = 0, tipEvt = null, tipRow = null;
function clearTip() { objTip.classList.remove('show'); editCanvasWrap.classList.remove('over-obj'); if (tipRow) { tipRow.classList.remove('hover-linked'); tipRow = null; } }
function tipTick() {
  tipRaf = 0; const e = tipEvt; if (!e) return;
  if (transformControls.dragging) { placeTip(e); return; }
  if (ghost || boxSelState) return clearTip();
  if (relMode || bodyDrag?.on || cp || st || tl) return clearTip();
  if (appState.assemblyTool === 'dim' && appState.editStep === 3) return dimHover(e);
  if (appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'fastener' && !e.buttons) fastenerHover(e); else hideFastenerPreview();
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || e.buttons || appState.assemblyTool === 'fastener' || noteEditor.classList.contains('open')) return clearTip();
  const rect = editRenderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, editCamera);
  const nHit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.note), false)[0];
  if (nHit) { const n = (getCurrentItem().notes || []).find(x => x.id === nHit.object.userData.note); if (n) { if (tipRow) { tipRow.classList.remove('hover-linked'); tipRow = null; } objTip.innerHTML = `<strong>備忘 ${noteNumber(getCurrentItem(), n)}</strong><span class="tip-note">${esc(n.text)}</span>`; placeTip(e); return; } }
  const hits = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind), true);
  if (!hits.length) return clearTip();
  let root = hits[0].object; while (root.parent && root.parent !== editContentGroup) root = root.parent;
  const ref = { kind: root.userData.kind, id: root.userData.id }, d = getObjectData(getCurrentItem(), ref); if (!d) return clearTip();
  const stepIdx = getCurrentItem().assemblySteps.findIndex(s => s.id === d.stepId);
  const name = ref.kind === 'fastener' ? (d.label || '固定點') : d.name, dims = ref.kind === 'wood' ? `${d.length} × ${d.w} × ${d.h} mm` : ref.kind === 'layer' ? `${d.w} × ${d.d} × ${d.h} mm` : '';
  objTip.innerHTML = `<strong>${esc(name)}</strong><span>${dims ? `${dims} · ` : ''}${ref.kind === 'wood' && partRawTag(getCurrentItem(), d) ? `${esc(partRawTag(getCurrentItem(), d))} · ` : ''}步驟 3-${stepIdx + 1}</span>${ref.kind === 'fastener' && d.memo ? `<span class="tip-note">${esc(d.memo)}</span>` : ''}`;
  placeTip(e);
  const row = document.querySelector(`#step3-obj-list .obj-row[data-kind="${ref.kind}"][data-id="${CSS.escape(ref.id)}"]`);
  if (row !== tipRow) { tipRow?.classList.remove('hover-linked'); tipRow = row; row?.classList.add('hover-linked'); }
}
editRenderer.domElement.addEventListener('pointermove', (e) => { tipEvt = e; if (!tipRaf) tipRaf = requestAnimationFrame(tipTick); });
editRenderer.domElement.addEventListener('pointerleave', clearTip);
editRenderer.domElement.addEventListener('pointerdown', clearTip);

// 8) 雙擊卡片直接進入該步驟編輯；總覽模式的鍵盤操作（← → 逐步、空白鍵播放、F 適應畫面）
flowNodesStage.addEventListener('dblclick', (e) => {
  if (isViewer()) return;
  if (e.target.closest('button')) return;
  e.target.closest('.flow-card')?.querySelector('.btn-edit-node')?.click();
});
window.addEventListener('keydown', (e) => {
  if (appState.viewMode !== 'overview' || modalBackdrop.classList.contains('open') || cmdk.classList.contains('open') || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || t === 'BUTTON') return;
  if (e.key === 'ArrowRight') { e.preventDefault(); stepTourBy(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stepTourBy(-1); }
  else if (e.key.toLowerCase() === 'f') { appState.userManualView = false; fitAllNodes(true); }
  else if (e.key === 'Enter' && appState.tourIndex >= 0) { document.querySelector('.flow-card.highlight .btn-edit-node')?.click(); }
});

// 9) 拖曳時間軸重排子步驟：抓起步驟拖到新位置，其他步驟會讓位；階段跟著落點走（落在某階段中間就加入，離開原階段就移出）
const timelineEl = document.getElementById('substep-timeline');
let tlScroll = 0;
timelineEl.addEventListener('scroll', (e) => { if (e.target.classList?.contains('timeline-track')) tlScroll = e.target.scrollLeft; }, true);
new MutationObserver(() => {
  const tr = timelineEl.querySelector('.timeline-track'); if (!tr) return;
  tr.scrollLeft = tlScroll; timelineEl.querySelector('.sub-chip.active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }); tlScroll = tr.scrollLeft;
}).observe(timelineEl, { childList: true });
function planSubMove(steps, from, to) {
  const sim = steps.map(s => ({ ...s })), [m] = sim.splice(from, 1); sim.splice(to, 0, m);
  const L = sim[to - 1]?.phase || '', R = sim[to + 1]?.phase || '', orig = m.phase || ''; let ph = orig;
  if (L && L === R) ph = L;
  else if (orig && (L === orig || R === orig)) ph = orig;
  else if (orig && sim.some((s, i) => i !== to && s.phase === orig)) ph = '';
  m.phase = ph;
  return { sim, phase: ph, orig, ok: checkPhaseContiguity(sim).ok, hint: ph !== orig ? (ph ? `移入「${ph}」` : `移出「${orig}」`) : '' };
}
function commitSubMove(from, to) {
  const item = getCurrentItem(), plan = planSubMove(item.assemblySteps, from, to);
  if (!plan.ok) return showToast('這個位置會把某個階段拆開，已取消移動', 'warning');
  const oldIds = item.assemblySteps.map(s => s.id), movedId = oldIds[from];
  pushUndoSnapshot('拖曳調整子步驟順序');
  const [m] = item.assemblySteps.splice(from, 1); m.phase = plan.phase; item.assemblySteps.splice(to, 0, m);
  pruneCollapsedPhases(item);
  if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  else { const slots = oldIds.map(id => item.nodePositions[id]); item.assemblySteps.forEach((s, i) => { if (slots[i]) item.nodePositions[s.id] = { ...slots[i] }; }); }
  appState.activeSubStepId = movedId; appState.selectedObjs = [];
  saveLibraryToStorage(); renderAll(false);
  showToast(plan.hint ? `已移動步驟，並${plan.hint}階段` : '已移動步驟');
}
const tlTip = document.createElement('div'); tlTip.id = 'tl-tip'; document.body.append(tlTip);
function tlTipShow(chip) {
  const t = chip?.dataset.dropHint; tlTip.classList.toggle('on', !!t); if (!t) return;
  tlTip.classList.toggle('bad', chip.dataset.dropBad === '1'); if (tlTip.textContent !== t) tlTip.textContent = t;
  const r = chip.getBoundingClientRect(), h = tlTip.offsetWidth / 2 + 8, x = Math.max(h, Math.min(innerWidth - h, r.left + r.width / 2)); tlTip.style.left = x + 'px'; tlTip.style.top = (timelineEl.getBoundingClientRect().top - 6) + 'px';
}
timelineEl.addEventListener('pointerdown', (e) => {
  const chip = e.target.closest('.sub-chip'); if (!chip || e.target.closest('button') || e.button !== 0) return;
  const track = chip.closest('.timeline-track'), chips = [...track.querySelectorAll('.sub-chip')], from = chips.indexOf(chip); if (chips.length < 2) return;
  const sx = e.clientX, startScroll = track.scrollLeft, steps = getCurrentItem().assemblySteps;
  const centers = chips.map(c => c.offsetLeft + c.offsetWidth / 2);
  const spacing = chips[1].offsetLeft - (chips[0].offsetLeft + chips[0].offsetWidth), shift = chip.offsetWidth + spacing;
  let dragging = false, to = from, lastX = sx, raf = 0, hold = 0; const touch = e.pointerType === 'touch', sy = e.clientY;
  const update = () => {
    const dx = lastX - sx + (track.scrollLeft - startScroll);
    chip.style.transform = `translate(${dx}px,-8px) scale(1.04) rotate(${Math.max(-3, Math.min(3, (lastX - sx) * 0.01))}deg)`;
    const px = centers[from] + dx; let t = 0;
    chips.forEach((c, i) => { if (i !== from && centers[i] < px) t++; });
    if (t !== to) {
      to = t;
      chips.forEach((c, i) => { if (i === from) return; const oi = i < from ? i : i - 1; c.style.transform = (i < from && oi >= to) ? `translateX(${shift}px)` : (i > from && oi < to) ? `translateX(${-shift}px)` : ''; });
      const plan = to !== from ? planSubMove(steps, from, to) : null, hint = !plan ? '' : !plan.ok ? '放這裡會把階段拆開，不能放' : plan.hint ? `放開會${plan.hint}階段` : '';
      if (hint) chip.dataset.dropHint = hint; else delete chip.dataset.dropHint; chip.dataset.dropBad = plan && !plan.ok ? '1' : '';
    }
    tlTipShow(chip);
  };
  const tick = () => {
    raf = 0; if (!dragging) return;
    const r = track.getBoundingClientRect(), edge = 48;
    if (lastX > r.right - edge) track.scrollLeft += 10; else if (lastX < r.left + edge) track.scrollLeft -= 10;
    update(); raf = requestAnimationFrame(tick);
  };
  const onM = (ev) => {
    lastX = ev.clientX;
    if (!dragging && touch && !tlHold) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) onC(); return; }
    if (!dragging) { if (Math.abs(ev.clientX - sx) < 6) return; dragging = true; track.classList.add('reordering'); chip.classList.add('dragging'); to = -1; raf = requestAnimationFrame(tick); }
  };
  const onC = () => onU(true);
  const onU = (stop) => {
    tlTipShow(null); clearTimeout(hold); if (touch) { tlHold = false; chip.classList.remove('held'); window.removeEventListener('pointercancel', onC); }
    window.removeEventListener('pointermove', onM); window.removeEventListener('pointerup', onU); if (raf) cancelAnimationFrame(raf);
    if (!dragging) return;
    dragging = false; if (stop === true) to = from; else update(); tlTipShow(null);
    const swallow = (ce) => { ce.stopPropagation(); ce.preventDefault(); }; timelineEl.addEventListener('click', swallow, { capture: true, once: true }); setTimeout(() => timelineEl.removeEventListener('click', swallow, true), 60);
    tlScroll = track.scrollLeft;
    if (to !== from && to >= 0) commitSubMove(from, to);
    else { track.classList.remove('reordering'); chip.classList.remove('dragging'); delete chip.dataset.dropHint; chips.forEach(c => { c.style.transform = ''; }); }
  };
  window.addEventListener('pointermove', onM); window.addEventListener('pointerup', onU);
  if (touch) { window.addEventListener('pointercancel', onC); hold = setTimeout(() => { tlHold = true; chip.classList.add('held'); try { navigator.vibrate?.(15); } catch {} }, 380); }
});

function placeTip(e) { const wr = editCanvasWrap.getBoundingClientRect(); objTip.style.left = `${Math.max(8, Math.min(wr.width - 220, e.clientX - wr.left + 16))}px`; objTip.style.top = `${e.clientY - wr.top + 18}px`; objTip.classList.add('show'); editCanvasWrap.classList.toggle('over-obj', !transformControls.dragging); }

// 10) 按住空白鍵或滑鼠中鍵：在任何位置（包含卡片上）都能平移畫布；輕點空白鍵仍是播放導覽；雙擊空白處適應全部畫面
let spaceHeld = false, spaceDownAt = 0, spacePanned = false;
const releaseSpace = () => { spaceHeld = false; bigViewport.classList.remove('space-pan'); };
window.addEventListener('keydown', (e) => {
  if (e.key !== ' ' || appState.viewMode !== 'overview' || modalBackdrop.classList.contains('open') || cmdk.classList.contains('open')) return;
  const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || t === 'BUTTON') return;
  e.preventDefault(); if (e.repeat || spaceHeld) return;
  spaceHeld = true; spaceDownAt = performance.now(); spacePanned = false; bigViewport.classList.add('space-pan');
});
window.addEventListener('keyup', (e) => { if (e.key !== ' ' || !spaceHeld) return; releaseSpace(); if (!spacePanned && performance.now() - spaceDownAt < 350) toggleBigCanvasTour(); });
window.addEventListener('blur', releaseSpace);
bigViewport.addEventListener('pointerdown', (e) => {
  if (!(e.button === 1 || (spaceHeld && e.button === 0)) || e.target.closest('#flow-minimap')) return;
  e.preventDefault(); e.stopPropagation(); spacePanned = true; targetTransform = null; stopTour();
  isPanning = true; bigViewport.classList.add('panning'); panStart = { x: e.clientX, y: e.clientY, origX: viewTransform.x, origY: viewTransform.y };
}, true);
bigViewport.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); });
bigViewport.addEventListener('dblclick', (e) => {
  if (e.target.closest('.flow-card') || e.target.closest('#flow-minimap') || e.target.closest('.phase-group-hdr') || e.target.closest('.hud-hint-wrap') || e.target.closest('button')) return;
  appState.userManualView = false; fitAllNodes(true);
});

// 11) 本步新增高亮：每張步驟卡片把先前已完成的結構淡化成灰色，只有這一步新裝上的維持實色
const STEP_DIFF_KEY = 'work_item_step_diff_v5';
appState.stepDiff = localStorage.getItem(STEP_DIFF_KEY) === '1';
const btnStepDiff = document.createElement('button'); btnStepDiff.className = 'btn btn-sm'; btnStepDiff.id = 'btn-step-diff'; btnStepDiff.type = 'button';
btnStepDiff.title = '把先前步驟的結構淡化，只突顯每一步新增的部分 (D)';
function syncStepDiffBtn() { btnStepDiff.classList.toggle('toggled', !!appState.stepDiff); btnStepDiff.setAttribute('aria-pressed', String(!!appState.stepDiff)); btnStepDiff.innerHTML = `<span class="diff-dot"></span>本步高亮`; }
function toggleStepDiff() { appState.stepDiff = !appState.stepDiff; localStorage.setItem(STEP_DIFF_KEY, appState.stepDiff ? '1' : '0'); syncStepDiffBtn(); if (appState.viewMode === 'overview') buildBigCanvasFlowchart(false); showToast(appState.stepDiff ? '已開啟本步高亮：灰色是先前步驟，實色是這一步新增' : '已關閉本步高亮'); }
btnStepDiff.onclick = toggleStepDiff; syncStepDiffBtn();
{ const g = document.createElement('div'); g.className = 'sub-toolbar-group'; g.appendChild(btnStepDiff); document.getElementById('btn-quick-add-sub').closest('.sub-toolbar-group').after(g); }
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || modalBackdrop.classList.contains('open') || cmdk.classList.contains('open')) return;
  const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
  if (e.key.toLowerCase() === 'd' && appState.viewMode === 'overview') toggleStepDiff();
  else if (e.key.toLowerCase() === 'n' && appState.viewMode === 'edit' && appState.editStep === 3) setNoteTool(appState.assemblyTool !== 'note');
});

// 12) 施工備忘標記：在 3D 模型上釘帶編號的備忘（例如「此處預留 3mm 伸縮縫」），屬於某個步驟，卡片與編輯畫面都會顯示
const NOTE_GLYPHS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
const noteGlyph = (n) => NOTE_GLYPHS[n - 1] || `(${n})`;
function sortedNotes(item) { const order = new Map(item.assemblySteps.map((s, i) => [s.id, i])); return (item.notes || []).filter(n => order.has(n.stepId)).sort((a, b) => order.get(a.stepId) - order.get(b.stepId)); }
function noteNumber(item, note) { return sortedNotes(item).indexOf(note) + 1; }
const noteTexCache = new Map();
function noteTexture(num, dim) {
  const k = `${num}|${dim ? 1 : 0}`; if (noteTexCache.has(k)) return noteTexCache.get(k);
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = dim ? '#8b8f99' : '#1c1d21'; x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineJoin = 'round';
  x.beginPath(); x.moveTo(64, 152); x.lineTo(40, 104); x.arc(64, 62, 52, Math.PI * 0.72, Math.PI * 0.28, false); x.closePath(); x.stroke(); x.fill();
  x.fillStyle = '#ffffff'; x.font = `700 ${num > 9 ? 54 : 66}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(num), 64, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; noteTexCache.set(k, t); return t;
}
function addNoteSprites(targetGroup, item, renderStepKey, visibleIds, dimPrev) {
  if (!annoVisible) return;
  const list = sortedNotes(item); if (!list.length) return;
  const maxLen = Math.max(900, ...item.assemblyItems.map(p => p.length)), h = Math.max(110, Math.min(200, maxLen * 0.075));
  list.forEach((n, i) => {
    if (!visibleIds.has(n.stepId)) return;
    const dim = dimPrev && n.stepId !== renderStepKey;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTexture(i + 1, dim), depthTest: false, transparent: true, opacity: dim ? 0.55 : 1 }));
    sp.center.set(0.5, 0.04); sp.scale.set(h * 0.8, h, 1); sp.position.set(...n.pos); sp.renderOrder = 20; sp.userData = { note: n.id, stepId: n.stepId };
    targetGroup.add(sp);
  });
}
function noteChipHtml(item, def) {
  const ids = def.kind === 'sub' ? [def.subId] : def.kind === 'phaseSummary' ? item.assemblySteps.filter(s => s.phase === def.phase).map(s => s.id) : [];
  const list = sortedNotes(item).filter(n => ids.includes(n.stepId)); if (!list.length) return '';
  return `<span class="stat-chip note-chip" data-note-ids="${esc(list.map(n => n.id).join(','))}">備忘 ${list.map(n => noteGlyph(noteNumber(item, n))).join('')}</span>`;
}
const notePop = document.createElement('div'); notePop.id = 'note-pop'; document.body.appendChild(notePop);
flowNodesStage.addEventListener('mouseover', (e) => {
  const chip = e.target.closest('.note-chip'); if (!chip) return;
  const item = getCurrentItem(), ids = chip.dataset.noteIds.split(',');
  notePop.innerHTML = sortedNotes(item).filter(n => ids.includes(n.id)).map(n => `<div class="note-pop-row"><b>${noteGlyph(noteNumber(item, n))}</b><span>${esc(n.text)}</span></div>`).join('');
  const r = chip.getBoundingClientRect(); notePop.classList.add('show');
  notePop.style.left = `${Math.max(8, Math.min(window.innerWidth - notePop.offsetWidth - 8, r.left))}px`; notePop.style.top = `${Math.max(8, r.top - notePop.offsetHeight - 8)}px`;
});
flowNodesStage.addEventListener('mouseout', (e) => { if (e.target.closest('.note-chip')) notePop.classList.remove('show'); });
bigViewport.addEventListener('pointerdown', () => notePop.classList.remove('show'), true);

const noteBanner = document.createElement('div'); noteBanner.className = 'mode-banner'; noteBanner.id = 'note-banner';
noteBanner.innerHTML = `<span>備忘放置模式：點擊模型表面釘上備忘，按 Esc 退出</span>`; editCanvasWrap.appendChild(noteBanner);
const noteEditor = document.createElement('div'); noteEditor.id = 'note-editor';
noteEditor.innerHTML = `<div class="note-editor-title" id="note-editor-title"></div><textarea id="note-editor-text" rows="3" maxlength="120" placeholder="例如：此處預留 3mm 伸縮縫"></textarea><div class="note-editor-actions"><button class="btn btn-sm btn-danger-text" id="note-editor-del" type="button">刪除</button><span style="flex:1"></span><button class="btn btn-sm" id="note-editor-cancel" type="button">取消</button><button class="btn btn-sm btn-primary" id="note-editor-save" type="button">儲存</button></div>`;
editCanvasWrap.appendChild(noteEditor);
const noteText = document.getElementById('note-editor-text'); let noteDraft = null;
function setNoteTool(on) { closeNoteEditor(); appState.assemblyTool = on ? 'note' : 'translate'; if (on) appState.selectedObjs = []; renderEditStepTools(); refreshStep3SelectionUI(); }
function openNoteEditor(draft, e) {
  noteDraft = draft; const item = getCurrentItem(), existing = (item.notes || []).find(n => n.id === draft.id);
  document.getElementById('note-editor-title').textContent = existing ? `備忘 ${noteNumber(item, existing)}` : '新增備忘';
  document.getElementById('note-editor-del').style.display = existing ? '' : 'none';
  noteText.value = existing ? existing.text : ''; clearTip();
  const wr = editCanvasWrap.getBoundingClientRect();
  noteEditor.style.left = `${Math.max(10, Math.min(wr.width - 270, e.clientX - wr.left + 14))}px`; noteEditor.style.top = `${Math.max(10, Math.min(wr.height - 170, e.clientY - wr.top + 14))}px`;
  noteEditor.classList.add('open'); setTimeout(() => noteText.focus(), 30);
}
function closeNoteEditor() { noteEditor.classList.remove('open'); noteDraft = null; }
function saveNoteEditor() {
  if (!noteDraft) return; const text = noteText.value.trim(); if (!text) { showToast('請先輸入備忘內容', 'warning'); noteText.focus(); return; }
  const item = getCurrentItem(), existing = (item.notes || []).find(n => n.id === noteDraft.id);
  pushUndoSnapshot(existing ? '修改施工備忘' : '新增施工備忘');
  if (existing) existing.text = text; else { item.notes = item.notes || []; item.notes.push({ ...noteDraft, text }); }
  closeNoteEditor(); saveLibraryToStorage(); renderAll(false);
}
function deleteNoteEditor() { if (!noteDraft) return; const item = getCurrentItem(); pushUndoSnapshot('刪除施工備忘'); item.notes = (item.notes || []).filter(n => n.id !== noteDraft.id); closeNoteEditor(); saveLibraryToStorage(); renderAll(false); showToast('已刪除備忘'); }
document.getElementById('note-editor-save').onclick = saveNoteEditor; document.getElementById('note-editor-cancel').onclick = closeNoteEditor; document.getElementById('note-editor-del').onclick = deleteNoteEditor;
noteEditor.addEventListener('pointerdown', (e) => e.stopPropagation()); noteEditor.addEventListener('pointerup', (e) => e.stopPropagation()); noteEditor.addEventListener('wheel', (e) => e.stopPropagation());
noteText.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveNoteEditor(); } else if (e.key === 'Escape') { e.preventDefault(); closeNoteEditor(); } });
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || appState.viewMode !== 'edit' || appState.editStep !== 3) return;
  if (noteEditor.classList.contains('open')) { e.stopPropagation(); closeNoteEditor(); }
  else if (appState.assemblyTool === 'note') { e.stopPropagation(); setNoteTool(false); showToast('已退出備忘放置模式'); }
  else if (appState.assemblyTool === 'paint') { e.stopPropagation(); setTool('translate'); showToast('已退出順序畫筆'); }
  else if (appState.assemblyTool === 'dim') { e.stopPropagation(); setTool('translate'); showToast('已退出尺寸標註'); }
}, true);
// 由 3D 畫布的點擊處理呼叫：回傳 true 表示這次點擊已被備忘功能處理
function handleNoteClick(e) {
  if (ghost) { ghostClick(e); return true; }
  if (noteEditor.classList.contains('open')) { closeNoteEditor(); return true; }
  const item = getCurrentItem(), rect = editRenderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, editCamera);
  const nHit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.note), false)[0];
  if (nHit) { const n = (item.notes || []).find(x => x.id === nHit.object.userData.note); if (n) { openNoteEditor(n, e); return true; } }
  { const dh = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.dim), true)[0]; if (dh) { let g = dh.object; while (g.parent && g.parent !== editContentGroup) g = g.parent; dimMenu(g.userData.dim, e.clientX, e.clientY); return true; } }
  if (appState.assemblyTool === 'dim') return dimClickAt(e);
  if (appState.assemblyTool === 'paint') return paintStepAt(e);
  if (appState.assemblyTool !== 'note') return false;
  const hit = surfPick(e, false);
  if (hit) openNoteEditor({ id: uid('note'), stepId: appState.activeSubStepId, pos: [hit.point.x, hit.point.y, hit.point.z].map(v => Math.round(v * 10) / 10) }, e);
  else showToast('請點在模型表面上', 'warning');
  return true;
}

// 13) 拖曳移動或旋轉時，游標旁直接顯示位移與角度，不必轉頭看屬性面板
let tcStart = null;
transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object; if (ev.value && o) tcStart = { p: o.position.clone(), r: o.rotation.clone() }; else { tcStart = null; objTip.classList.remove('show'); } });
transformControls.addEventListener('change', () => {
  const o = transformControls.object; if (!tcStart || !o || !transformControls.dragging) return;
  const parts = [], d = o.position.clone().sub(tcStart.p), fmt = (v) => `${v > 0 ? '+' : ''}${Math.round(v)}`;
  [['X', d.x], ['Y', d.y], ['Z', d.z]].forEach(([a, v]) => { if (Math.abs(v) >= 0.5) parts.push(`Δ${a} ${fmt(v)} mm`); });
  [['X', 'x'], ['Y', 'y'], ['Z', 'z']].forEach(([a, k]) => { const v = (o.rotation[k] - tcStart.r[k]) * 180 / Math.PI; if (Math.abs(v) >= 0.5) parts.push(`${a} ${fmt(v)}°`); });
  if (!parts.length) return; if (tipRow) { tipRow.classList.remove('hover-linked'); tipRow = null; }
  objTip.innerHTML = `<strong class="tip-delta">${parts.join('　')}</strong>`; if (tipEvt) placeTip(tipEvt);
});

// 14) 手動拖曳卡片時的對齊輔助線：靠近其他卡片的邊線或標準間距時自動吸附，並畫出細線提示
let cardGuideBox = null;
function clearCardGuides() { cardGuideBox?.remove(); cardGuideBox = null; }
function snapCardPos(pos, card) {
  const th = 10 / viewTransform.scale, w = card.offsetWidth, h = card.offsetHeight; let bx = null, by = null;
  const others = [...flowNodesStage.querySelectorAll('.flow-card')].filter(c => c !== card).map(c => ({ x: parseFloat(c.style.left), y: parseFloat(c.style.top), w: c.offsetWidth, h: c.offsetHeight }));
  for (const o of others) {
    [[o.x, o.x, 0], [o.x + o.w - w, o.x + o.w, 0], [o.x + o.w + GAP_X, o.x + o.w + GAP_X / 2, 1], [o.x - GAP_X - w, o.x - GAP_X / 2, 1]].forEach(([v, line, gap]) => { const d = Math.abs(pos.x - v); if (d < th && (!bx || d < bx.d)) bx = { d, v, line, gap, o }; });
    [[o.y, o.y, 0], [o.y + o.h - h, o.y + o.h, 0], [o.y + o.h + GAP_Y, o.y + o.h + GAP_Y / 2, 1], [o.y - GAP_Y - h, o.y - GAP_Y / 2, 1]].forEach(([v, line, gap]) => { const d = Math.abs(pos.y - v); if (d < th && (!by || d < by.d)) by = { d, v, line, gap, o }; });
  }
  if (bx) pos.x = Math.round(bx.v); if (by) pos.y = Math.round(by.v);
  clearCardGuides(); if (!bx && !by) return;
  cardGuideBox = document.createElement('div'); cardGuideBox.className = 'card-guides'; const t = Math.max(1.5, 1.5 / viewTransform.scale), pad = 24;
  if (bx) { const y0 = Math.min(pos.y, bx.o.y) - pad, y1 = Math.max(pos.y + h, bx.o.y + bx.o.h) + pad, l = document.createElement('div'); l.className = `card-guide ${bx.gap ? 'gap' : ''}`; l.style.cssText = `left:${bx.line - t / 2}px;top:${y0}px;width:${t}px;height:${y1 - y0}px`; cardGuideBox.appendChild(l); }
  if (by) { const x0 = Math.min(pos.x, by.o.x) - pad, x1 = Math.max(pos.x + w, by.o.x + by.o.w) + pad, l = document.createElement('div'); l.className = `card-guide ${by.gap ? 'gap' : ''}`; l.style.cssText = `left:${x0}px;top:${by.line - t / 2}px;width:${x1 - x0}px;height:${t}px`; cardGuideBox.appendChild(l); }
  flowNodesStage.appendChild(cardGuideBox);
}

// 15) 3D 框選：按住 Shift 在畫布上拖出方框，一次選取框內的所有物件
const boxSelEl = document.createElement('div'); boxSelEl.id = 'box-select'; editCanvasWrap.appendChild(boxSelEl);
let boxSelState = null;
editCanvasWrap.addEventListener('pointerdown', (e) => {
  if (e.target !== editRenderer.domElement || !e.shiftKey || e.button !== 0 || ghost || appState.viewMode !== 'edit' || appState.editStep !== 3) return;
  if (appState.assemblyTool === 'fastener' || appState.assemblyTool === 'note' || appState.assemblyTool === 'paint' || appState.assemblyTool === 'dim' || transformControls.axis) return;
  editOrbit.enabled = false; boxSelState = { sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, active: false };
}, true);
window.addEventListener('pointermove', (e) => {
  const b = boxSelState; if (!b) return; b.x = e.clientX; b.y = e.clientY;
  if (!b.active && Math.hypot(b.x - b.sx, b.y - b.sy) > 6) b.active = true;
  if (!b.active) return; const wr = editCanvasWrap.getBoundingClientRect();
  boxSelEl.style.cssText = `display:block;left:${Math.min(b.sx, b.x) - wr.left}px;top:${Math.min(b.sy, b.y) - wr.top}px;width:${Math.abs(b.x - b.sx)}px;height:${Math.abs(b.y - b.sy)}px`;
});
window.addEventListener('pointerup', () => {
  const b = boxSelState; if (!b) return; boxSelState = null; editOrbit.enabled = true; boxSelEl.style.display = 'none'; if (!b.active) return;
  const rect = editRenderer.domElement.getBoundingClientRect(), x0 = Math.min(b.sx, b.x), x1 = Math.max(b.sx, b.x), y0 = Math.min(b.sy, b.y), y1 = Math.max(b.sy, b.y), v = new THREE.Vector3();
  const inside = (p) => { v.copy(p).project(editCamera); if (v.z > 1) return false; const sx = (v.x + 1) / 2 * rect.width + rect.left, sy = (1 - v.y) / 2 * rect.height + rect.top; return sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1; };
  editContentGroup.updateMatrixWorld(true); const picked = [];
  editContentGroup.children.forEach(c => {
    const k = c.userData?.kind; if (!k || (appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId)) return; let hit = false;
    if (c.geometry) {
      if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); const bb = c.geometry.boundingBox, pts = [bb.getCenter(new THREE.Vector3())];
      for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z));
      pts.forEach(p => p.applyMatrix4(c.matrixWorld)); hit = inside(pts[0]) || pts.filter(inside).length >= 5;
    } else hit = inside(c.getWorldPosition(new THREE.Vector3()));
    if (hit) picked.push({ kind: k, id: c.userData.id });
  });
  if (!picked.length) return showToast('框內沒有可選取的物件');
  const merged = [...appState.selectedObjs]; picked.forEach(p => { if (!merged.some(s => s.kind === p.kind && s.id === p.id)) merged.push(p); });
  appState.selectedObjs = merged; refreshStep3SelectionUI(); showToast(`已框選 ${picked.length} 個物件`);
});

// 16) 跟隨游標放料：按「放入」後，物件半透明地跟著游標貼在地面或既有構件表面上，點一下放下；R 旋轉 90°，Esc 放回預設位置
const ghostBanner = document.createElement('div'); ghostBanner.className = 'mode-banner'; ghostBanner.id = 'ghost-banner';
ghostBanner.innerHTML = `<span>移動滑鼠定位，點一下放下 ｜ 指到牆會貼牆 ｜ Shift＋點 連續放 ｜ R 旋轉 90° ｜ Esc 放回預設位置</span>`; editCanvasWrap.appendChild(ghostBanner);
let ghost = null, ghostEvt = null;
function startGhostFollow(kind, id) {
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || window.matchMedia('(hover: none)').matches) return;
  const mesh = findEditMesh(kind, id), data = getObjectData(getCurrentItem(), { kind, id }); if (!mesh || !data) return;
  transformControls.detach(); ghost = { mesh, data, orig: { pos: [...data.pos], rot: [...data.rot] } };
  mesh.traverse(o => { if (o.material && o.material.opacity !== undefined) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, 0.55); } });
  ghostBanner.classList.add('visible'); clearTip();
}
function endGhost(commit) {
  const g = ghost; if (!g) return; ghost = null; ghostBanner.classList.remove('visible');
  if (commit) { appState.selectedObjs = []; g.data.pos = [Math.round(g.mesh.position.x * 10) / 10, Math.round(g.mesh.position.y * 10) / 10, Math.round(g.mesh.position.z * 10) / 10]; g.data.rot = [g.mesh.rotation.x, g.mesh.rotation.y, g.mesh.rotation.z]; }
  else { g.data.pos = g.orig.pos; g.data.rot = g.orig.rot; }
  saveLibraryToStorage(); renderAll(false);
}
function ghostMove(e) {
  if (!ghost) return; if (ghost.mesh.parent !== editContentGroup && !fgKeep()) { ghost = null; ghostBanner.classList.remove('visible'); return; }
  if (e.buttons) return; ghostEvt = e;
  const rect = editRenderer.domElement.getBoundingClientRect(), m = ghost.mesh;
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const half = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const hit = raycaster.intersectObjects(editContentGroup.children.filter(c => (c.userData?.kind === 'wood' || c.userData?.kind === 'layer') && c !== m), false)[0]; let p = null;
  if (hit && hit.face) { const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); p = hit.point.clone().addScaledVector(n, Math.abs(n.x) * half.x + Math.abs(n.y) * half.y + Math.abs(n.z) * half.z); }
  else { const q = new THREE.Vector3(), B = wNow(), fl = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), q) && Math.abs(q.x) < 30000 && Math.abs(q.z) < 30000, fd = fl ? q.distanceTo(raycaster.ray.origin) : Infinity, in0 = fl && (wAlt || !B.some(b => b.wall) || wEncl(B, [q.x, Math.min(...B.filter(b => b.wall).map(b => b.min[1])) + 20, q.z]) >= 3);
    const w = wAlt ? null : siteHits().find(h => h.face && Math.abs(h.face.normal.y) < 0.5 && B.find(b => b.id === h.object.userData.site)?.wall); if (w && w.distance < fd && !(in0 && !wNear(B, q, w))) { const n = w.face.normal; p = w.point.clone().addScaledVector(n, Math.abs(n.x) * half.x + Math.abs(n.z) * half.z); p.y = m.userData?.kind === 'layer' && half.y * 4 < Math.min(half.x, half.z) ? half.y : Math.max(half.y, p.y); } else if (fl && (in0 || !B.some(b => b.wall && b.max[1] > 0) || !wClosed(B))) p = q.setY(half.y); }
  if (!p) return; m.position.set(Math.round(p.x), Math.round(p.y * 10) / 10, Math.round(p.z));
  if (appState.magneticSnap) { try { applyMagneticSnapping(m); } catch {} } if (!wAlt) { const v = wPush(wNow(), wMB(m)); m.position.add(new THREE.Vector3(...v)); } if (ghost.fresh) fgUpLen();
}
editRenderer.domElement.addEventListener('pointermove', ghostMove);
window.addEventListener('keydown', (e) => {
  if (!ghost || ghost.fresh) return; const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (ghost.drop) { ghost = null; ghostBanner.classList.remove('visible'); performUndo(); showToast('已取消，沒放的那一片拿掉了'); return; } endGhost(false); showToast('已放回預設位置'); }
  else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); ghost.mesh.rotation.y += Math.PI / 2; ghost.mesh.updateMatrixWorld(true); if (ghostEvt) ghostMove(ghostEvt); }
}, true);

// 17) 右鍵選單：在卡片、畫布、3D 物件、清單、時間軸、工項庫上按右鍵，就地列出當下能做的事
const ctxMenu = document.createElement('div'); ctxMenu.id = 'ctx-menu'; ctxMenu.setAttribute('role', 'menu'); document.body.appendChild(ctxMenu);
let ctxItems = [];
function closeCtxMenu() { ctxMenu.classList.remove('open'); }
function showCtxMenu(x, y, items, title) {
  ctxItems = items.filter(Boolean); if (!ctxItems.some(i => i !== '-')) return;
  ctxMenu.innerHTML = (title ? `<div class="ctx-title">${esc(title)}</div>` : '') + ctxItems.map((it, i) => it === '-' ? '<div class="ctx-sep"></div>' : `<button type="button" class="ctx-item ${it.danger ? 'danger' : ''}" role="menuitem" data-i="${i}" ${it.disabled ? 'disabled' : ''}><span class="ctx-check">${it.checked ? '✓' : ''}</span><span class="ctx-label">${esc(it.label)}</span>${it.kbd ? `<kbd>${esc(it.kbd)}</kbd>` : ''}</button>`).join('');
  ctxMenu.classList.remove('open'); ctxMenu.style.left = '0px'; ctxMenu.style.top = '0px'; void ctxMenu.offsetWidth;
  const w = ctxMenu.offsetWidth, h = ctxMenu.offsetHeight, fx = x + w + 8 > window.innerWidth, fy = y + h + 8 > window.innerHeight;
  ctxMenu.style.left = `${Math.max(8, fx ? x - w : x)}px`; ctxMenu.style.top = `${Math.max(8, fy ? y - h : y)}px`; ctxMenu.style.transformOrigin = `${fx ? 'right' : 'left'} ${fy ? 'bottom' : 'top'}`;
  ctxMenu.classList.add('open');
}
ctxMenu.addEventListener('click', (e) => { const b = e.target.closest('.ctx-item'); if (!b || b.disabled) return; const it = ctxItems[Number(b.dataset.i)]; closeCtxMenu(); it?.run(); });
ctxMenu.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('pointerdown', (e) => { if (!e.target.closest?.('#ctx-menu')) closeCtxMenu(); }, true);
window.addEventListener('wheel', () => closeCtxMenu(), { capture: true, passive: true }); window.addEventListener('blur', () => closeCtxMenu()); window.addEventListener('resize', () => closeCtxMenu());
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ctxMenu.classList.contains('open')) { e.preventDefault(); e.stopPropagation(); closeCtxMenu(); } }, true);

const clickIn = (root, sel) => () => root?.querySelector(sel)?.click();
const selectedHas = (ref) => appState.selectedObjs.some(s => s.kind === ref.kind && s.id === ref.id);
function ensureSelected(ref) { if (!selectedHas(ref)) { appState.selectedObjs = [ref]; refreshStep3SelectionUI(); } }
function hideSelectedObjects() { const refs = [...appState.selectedObjs]; if (!refs.length) return showToast('請先選取物件', 'warning'); refs.forEach(r => appState.hiddenObjKeys.add(selKey(r.kind, r.id))); appState.selectedObjs = []; renderAll(false); showToast(`已隱藏 ${refs.length} 個物件，可在左側欄「物件」頁點眼睛圖示恢復`); }
function showAllHidden() { appState.hiddenObjKeys.clear(); renderAll(false); showToast('已顯示全部物件'); }
function selectAllInStep() {
  const item = getCurrentItem(), sid = appState.activeSubStepId, vis = (k, id) => !appState.hiddenObjKeys.has(selKey(k, id));
  appState.selectedObjs = [...item.assemblyItems.filter(p => p.stepId === sid && vis('wood', p.instanceId)).map(p => ({ kind: 'wood', id: p.instanceId })), ...item.extraLayers.filter(l => l.stepId === sid && vis('layer', l.id)).map(l => ({ kind: 'layer', id: l.id })), ...item.fasteners.filter(f => f.stepId === sid && vis('fastener', f.id)).map(f => ({ kind: 'fastener', id: f.id }))];
  refreshStep3SelectionUI(); showToast(appState.selectedObjs.length ? `已選取這一步的 ${appState.selectedObjs.length} 個物件` : '這一步還沒有物件');
}
function objectMenuItems(point) {
  const n = appState.selectedObjs.length, onlyFix = appState.selectedObjs.every(s => s.kind === 'fastener');
  return [
    { label: '聚焦物件', kbd: 'F', run: focusSelectedObjects },
    { label: n > 1 ? `複製這 ${n} 個` : '複製', kbd: 'Ctrl D', run: duplicateSelectedObjects },
    document.getElementById('btn-array-copy') && !onlyFix ? { label: '等距陣列…', run: clickId('btn-array-copy') } : null,
    document.getElementById('btn-drop-floor') ? { label: '貼齊地面', run: clickId('btn-drop-floor') } : null,
    { label: '隱藏', kbd: 'H', run: hideSelectedObjects },
    point ? '-' : null,
    point ? { label: '在這裡釘備忘', run: () => openNoteEditor({ id: uid('note'), stepId: appState.activeSubStepId, pos: point.pos }, point.evt) } : null,
    point ? { label: '在這裡放固定點', run: () => { pushUndoSnapshot('放置固定點'); getCurrentItem().fasteners.push({ id: uid('fix'), stepId: appState.activeSubStepId, pos: point.pos, label: '固定點', ...fixTypeProps(getCurrentItem()) }); saveLibraryToStorage(); renderAll(false); } } : null,
    '-', { label: n > 1 ? `刪除這 ${n} 個` : '刪除', kbd: 'Del', danger: true, run: deleteSelectedObjects }
  ];
}
let rDown = { x: 0, y: 0 };
window.addEventListener('pointerdown', (e) => { if (e.button === 2) rDown = { x: e.clientX, y: e.clientY }; }, true);
document.addEventListener('contextmenu', (e) => {
  const t = e.target; if (t.closest('input, textarea, select, [contenteditable]') || modalBackdrop.classList.contains('open') || cmdk.classList.contains('open')) return;
  const x = e.clientX, y = e.clientY, item = getCurrentItem(); if (!item) return;
  if (isViewer()) { e.preventDefault(); return; }
  const card = t.closest('.flow-card'), hdr = t.closest('.phase-group-hdr'), chip = t.closest('.sub-chip'), row = t.closest('.obj-row'), lib = t.closest('.lib-card');
  if (card) {
    e.preventDefault();
    return showCtxMenu(x, y, [
      { label: '編輯這一步', kbd: '雙擊', run: clickIn(card, '.btn-edit-node') }, { label: '放大聚焦這張卡片', run: clickIn(card, '.btn-focus-node') }, { label: '重設 3D 視角', run: clickIn(card, '.btn-reset-cam') },
      card.querySelector('.btn-expand-phase') ? { label: '展開這個階段', run: clickIn(card, '.btn-expand-phase') } : null,
      ...cardMenu109(card)
    ], card.querySelector('.flow-card-title span:last-child')?.textContent);
  }
  if (hdr) { e.preventDefault(); return showCtxMenu(x, y, [{ label: '折疊這個階段', kbd: '雙擊', run: clickIn(hdr, '[data-action="toggle-phase"]') }, { label: '重新命名階段…', run: clickIn(hdr, '[data-action="rename-phase"]') }, '-', { label: '折疊全部階段', run: () => setAllPhasesCollapsed(true) }, { label: '展開全部階段', run: () => setAllPhasesCollapsed(false) }]); }
  if (t.closest('#big-canvas-viewport') && !t.closest('#flow-minimap') && !t.closest('button')) {
    e.preventDefault();
    return showCtxMenu(x, y, [
      { label: '適應全部畫面', kbd: 'F', run: () => { appState.userManualView = false; fitAllNodes(true); } }, { label: '自動排列卡片', run: clickId('btn-layout-auto') },
      { label: '本步高亮', kbd: 'D', checked: !!appState.stepDiff, run: toggleStepDiff }, { label: appState.tourIndex >= 0 && tourTimer ? '停止時序導覽' : '播放時序導覽', kbd: '空白鍵', run: toggleBigCanvasTour },
      '-', { label: '新增子步驟…', run: () => openSubStepModal(null, true) }, { label: '工料總表', kbd: 'B', run: clickId('btn-toggle-bom') }, { label: '鍵盤快捷鍵一覽', kbd: '?', run: () => toggleKeySheet(true) }
    ]);
  }
  if (t === editRenderer.domElement) {
    e.preventDefault(); if (Math.hypot(x - rDown.x, y - rDown.y) > 5 || appState.editStep !== 3 || ghost) return;
    const rect = t.getBoundingClientRect(); pointer.x = ((x - rect.left) / rect.width) * 2 - 1; pointer.y = -((y - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
    const nHit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.note), false)[0], note = nHit && (item.notes || []).find(n => n.id === nHit.object.userData.note);
    if (note) return showCtxMenu(x, y, [{ label: '編輯備忘…', run: () => openNoteEditor(note, e) }, '-', { label: '刪除備忘', danger: true, run: () => { noteDraft = note; deleteNoteEditor(); } }], `備忘 ${noteNumber(item, note)}`);
    const hit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind && !(appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId)), true)[0];
    if (hit) {
      let root = hit.object; while (root.parent && root.parent !== editContentGroup) root = root.parent; const ref = { kind: root.userData.kind, id: root.userData.id }; ensureSelected(ref);
      const d = getObjectData(item, ref), onSurface = ref.kind !== 'fastener';
      return showCtxMenu(x, y, objectMenuItems(onSurface ? { pos: [hit.point.x, hit.point.y, hit.point.z].map(v => Math.round(v * 10) / 10), evt: e } : null), appState.selectedObjs.length > 1 ? `已選取 ${appState.selectedObjs.length} 個物件` : (ref.kind === 'fastener' ? (d?.label || '固定點') : d?.name));
    }
    return showCtxMenu(x, y, [
      appState.selectedObjs.length ? { label: '取消選取', kbd: 'Esc', run: () => { appState.selectedObjs = []; refreshStep3SelectionUI(); } } : null,
      { label: '選取這一步的全部物件', kbd: 'Ctrl A', run: selectAllInStep }, { label: '顯示全部畫面', kbd: 'F', run: () => buildEditScene(true) },
      appState.hiddenObjKeys.size ? { label: `顯示 ${appState.hiddenObjKeys.size} 個隱藏物件`, run: showAllHidden } : null,
      '-', { label: '上視圖', run: () => setEditCameraView('top') }, { label: '前視圖', run: () => setEditCameraView('front') }, { label: '側視圖', run: () => setEditCameraView('side') }, { label: '透視視角', kbd: 'Home', run: () => setEditCameraView('iso') },
      '-', { label: '尺寸標註模式', kbd: 'M', checked: appState.assemblyTool === 'dim', run: () => setTool(appState.assemblyTool === 'dim' ? 'translate' : 'dim') }, { label: '結構健檢', checked: checkOn, run: toggleCheck }, { label: '固定點放置模式', kbd: 'P', checked: appState.assemblyTool === 'fastener', run: () => setTool(appState.assemblyTool === 'fastener' ? 'translate' : 'fastener') }, { label: '備忘放置模式', kbd: 'N', checked: appState.assemblyTool === 'note', run: () => setNoteTool(appState.assemblyTool !== 'note') }
    ]);
  }
  if (row && row.dataset.kind) { e.preventDefault(); ensureSelected({ kind: row.dataset.kind, id: row.dataset.id }); return showCtxMenu(x, y, objectMenuItems(null), row.textContent.trim().slice(0, 24)); }
  if (chip) {
    e.preventDefault(); const sub = item.assemblySteps.find(s => s.id === chip.dataset.id); if (!sub) return;
    return showCtxMenu(x, y, subMenuItems(item, sub), sub.title);
  }
  if (lib) { e.preventDefault(); return showCtxMenu(x, y, [{ label: '開啟並編輯', kbd: '雙擊', run: () => { selectWorkItem(lib.dataset.id); document.getElementById('mode-edit').click(); } }, { label: '建立副本', run: clickIn(lib, '[data-action="dup-item"]') }, '-', { label: '刪除工項', danger: true, run: clickIn(lib, '[data-action="del-item"]') }], lib.querySelector('.lib-card-name')?.textContent); }
});
function setTool(tool) { closeNoteEditor(); dimFirst = null; appState.assemblyTool = tool; renderEditStepTools(); buildEditScene(false); }

// 18) 更多雙擊互動
editRenderer.domElement.addEventListener('dblclick', (e) => {
  if (appState.viewMode !== 'edit' || ghost || appState.assemblyTool === 'fastener' || appState.assemblyTool === 'note') return;
  if (appState.editStep !== 3) return buildEditScene(true);
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const hit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind), true)[0];
  if (!hit) return buildEditScene(true);
  let root = hit.object; while (root.parent && root.parent !== editContentGroup) root = root.parent; ensureSelected({ kind: root.userData.kind, id: root.userData.id }); focusSelectedObjects();
});
timelineEl.addEventListener('dblclick', (e) => { const chip = e.target.closest('.sub-chip'); if (!chip || e.target.closest('button')) return; const sub = getCurrentItem().assemblySteps.find(s => s.id === chip.dataset.id); if (sub) openSubStepModal(sub, false); });
sidebarEl.addEventListener('dblclick', (e) => { const row = e.target.closest('.obj-row'); if (!row || !row.dataset.kind || e.target.closest('button')) return; ensureSelected({ kind: row.dataset.kind, id: row.dataset.id }); focusSelectedObjects(); });
document.getElementById('lib-list').addEventListener('dblclick', (e) => { const c = e.target.closest('.lib-card'); if (!c || e.target.closest('button')) return; if (getCurrentItem()?.id !== c.dataset.id) selectWorkItem(c.dataset.id); document.getElementById('mode-edit').click(); });
flowLabelsStage.addEventListener('dblclick', (e) => { const h = e.target.closest('.phase-group-hdr'); if (!h || e.target.closest('button')) return; e.stopPropagation(); h.querySelector('[data-action="toggle-phase"]')?.click(); });

// 19) 更多快捷鍵與一覽表（按 ? 開啟）
const KEY_SHEET = [
  ['任何地方', [['Ctrl K', '指令面板：找任何步驟或功能'], ['?', '開關這張快捷鍵一覽'], ['Q', '切換 流程總覽／工項編輯'], ['Ctrl Z ／ Ctrl Y', '復原／重做'], ['右鍵', '就地開啟選單']]],
  ['流程總覽', [['← →', '逐步檢視'], ['空白鍵', '輕點：播放導覽　按住：拖曳平移'], ['F ／ 0', '適應全部畫面'], ['+ ／ −', '放大／縮小'], ['D', '本步高亮'], ['X', 'X 光透視'], ['V', '純檢視模式（Esc 離開）'], ['S', '單一舞台：拉進度桿看組裝順序'], ['B', '工料總表'], ['Enter', '編輯目前這一步'], ['雙擊卡片', '進入該步驟編輯']]],
  ['工項編輯', [['1 2 3', '切換 原料／裁切／施工'], ['[ ／ ]', '上一個／下一個子步驟'], ['W ／ E', '移動／旋轉工具'], ['P ／ N', '固定點／備忘 放置模式'], ['O', '順序畫筆：點物件改所屬步驟'], ['M', '尺寸標註：點兩個面量間距'], ['F', '聚焦選取物件（沒選取則顯示全部）'], ['H', '隱藏選取物件'], ['Ctrl A', '選取這一步全部物件'], ['Ctrl D ／ Del', '複製／刪除'], ['方向鍵', '移動選取的料：每次 10mm（Shift 100mm、Ctrl 1mm，Alt＋上下＝升降）'], ['Shift 拖曳', '框選'], ['R ／ Esc', '放料時旋轉 90°／放回預設位置'], ['雙擊物件', '聚焦該物件']]]
];
const keySheet = document.createElement('div'); keySheet.id = 'key-sheet';
keySheet.innerHTML = `<div class="key-sheet-panel" role="dialog" aria-label="鍵盤快捷鍵"><div class="key-sheet-head"><span>鍵盤快捷鍵</span><kbd>Esc</kbd></div><div class="key-sheet-cols">${KEY_SHEET.map(([g, rows]) => `<div class="key-sheet-col"><div class="key-sheet-group">${g}</div>${rows.map(([k, d]) => `<div class="key-row"><span class="key-keys">${k.split(' ／ ').map(x => `<kbd>${esc(x)}</kbd>`).join('')}</span><span>${esc(d)}</span></div>`).join('')}</div>`).join('')}</div></div>`;
document.body.appendChild(keySheet);
function toggleKeySheet(on) { keySheet.classList.toggle('open', on ?? !keySheet.classList.contains('open')); }
keySheet.addEventListener('pointerdown', (e) => { if (e.target === keySheet) toggleKeySheet(false); });
window.addEventListener('keydown', (e) => {
  if (keySheet.classList.contains('open')) { if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); e.stopPropagation(); toggleKeySheet(false); } return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); showToast('所有變更都會自動儲存'); return; }
  if (modalBackdrop.classList.contains('open') || cmdk.classList.contains('open') || ghost) return;
  const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return; if (typingDist() && /^[0-9.\-*xX\/=+_]$/.test(e.key)) return; if (skOn()) return;
  if (isViewer()) { const kk = e.key.toLowerCase(); if (e.key === 'Escape') { stopV(e); setViewer(false); } else if (kk === 'q' || e.key === 'Enter' || ((e.ctrlKey || e.metaKey) && (kk === 'z' || kk === 'y'))) stopV(e); else if (kk === 'x') { stopV(e); setFx({ xray: !viewFx.xray }); } if (kk === 'q' || e.key === 'Enter' || e.key === 'Escape' || kk === 'x') return; }
  const k = e.key.toLowerCase(), isEdit = appState.viewMode === 'edit', s3 = isEdit && appState.editStep === 3, stop = () => { e.preventDefault(); e.stopPropagation(); };
  if ((e.ctrlKey || e.metaKey) && k === 'a' && s3) { stop(); selectAllInStep(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === '?') { stop(); toggleKeySheet(true); }
  else if (k === 'q') { stop(); document.getElementById(isEdit ? 'mode-overview' : 'mode-edit').click(); }
  else if (!isEdit) {
    if (e.key === '+' || e.key === '=') { stop(); document.getElementById('btn-zoom-in').click(); }
    else if (e.key === '-' || e.key === '_') { stop(); document.getElementById('btn-zoom-out').click(); }
    else if (e.key === '0' || e.key === 'Home') { stop(); appState.userManualView = false; fitAllNodes(true); }
    else if (k === 'b') { stop(); document.getElementById('btn-toggle-bom').click(); }
    else if (k === 'x') { stop(); setFx({ xray: !viewFx.xray }); }
    else if (k === 'v') { stop(); setViewer(true); }
  } else {
    if ((e.key === '1' || e.key === '2' || e.key === '3') && !typingDist()) { stop(); document.querySelector(`[data-edit-step="${e.key}"]`)?.click(); }
    else if (!s3) { if (k === 'f' || e.key === 'Home') { stop(); buildEditScene(true); } }
    else if (e.key === '[' || e.key === ']') { stop(); const steps = getCurrentItem().assemblySteps, i = steps.findIndex(x => x.id === appState.activeSubStepId), n = steps[i + (e.key === ']' ? 1 : -1)]; if (n) timelineEl.querySelector(`.sub-chip[data-id="${CSS.escape(n.id)}"]`)?.click(); }
    else if (k === 'f') { stop(); if (appState.selectedObjs.length) focusSelectedObjects(); else buildEditScene(true); }
    else if (k === 'h') { stop(); hideSelectedObjects(); }
    else if (k === 'p') { stop(); setTool(appState.assemblyTool === 'fastener' ? 'translate' : 'fastener'); }
    else if (k === 'o') { stop(); setTool(appState.assemblyTool === 'paint' ? 'translate' : 'paint'); }
    else if (k === 'm') { stop(); setTool(appState.assemblyTool === 'dim' ? 'translate' : 'dim'); }
    else if (e.key === 'Home') { stop(); setEditCameraView('iso'); }
  }
}, true);

// 20) 游標系統：依情境切換游標，讓「現在點下去會發生什麼」從游標就看得出來
const syncShiftCursor = (e) => editCanvasWrap.classList.toggle('shift-box', !!e.shiftKey && appState.viewMode === 'edit' && appState.editStep === 3);
window.addEventListener('keydown', syncShiftCursor); window.addEventListener('keyup', syncShiftCursor); window.addEventListener('blur', () => editCanvasWrap.classList.remove('shift-box', 'is-orbiting'));
editRenderer.domElement.addEventListener('pointerdown', () => editCanvasWrap.classList.add('is-orbiting')); window.addEventListener('pointerup', () => editCanvasWrap.classList.remove('is-orbiting'));

// =========================================================================
// 介面 v5 結構理解層：爆炸視圖、X 光、剖面、講解視角、順序畫筆、純檢視模式
// =========================================================================
const isViewer = () => document.body.classList.contains('viewer-mode');
const stopV = (e) => { e.preventDefault(); e.stopPropagation(); };

// 21) 爆炸視圖／X 光／剖面：只作用在流程總覽與檢視模式的卡片，不影響編輯畫面與資料
const viewFx = { explode: 0, xray: false, cut: 0, axis: 'x' };
function dataBounds(item) {
  const box = new THREE.Box3(), m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3();
  const add = (pos, rot, sx, sy, sz) => { m.makeRotationFromEuler(e.set(rot[0], rot[1], rot[2])); for (let i = 0; i < 8; i++) { v.set((i & 1 ? 0.5 : -0.5) * sx, (i & 2 ? 0.5 : -0.5) * sy, (i & 4 ? 0.5 : -0.5) * sz).applyMatrix4(m); box.expandByPoint(v.set(v.x + pos[0], v.y + pos[1], v.z + pos[2])); } };
  item.assemblyItems.forEach(p => add(p.pos, p.rot, p.length, p.h, p.w)); item.extraLayers.forEach(l => add(l.pos, l.rot, l.w, l.h, l.d));
  return box.isEmpty() ? null : box;
}
function explodePlan(item) {
  const box = dataBounds(item); if (!box) return null; const size = box.getSize(new THREE.Vector3());
  const min = Math.min(size.x, size.y, size.z), axis = size.y <= min * 1.25 ? 'y' : size.z <= size.x ? 'z' : 'x';
  const used = item.assemblySteps.filter(s => item.assemblyItems.some(p => p.stepId === s.id) || item.extraLayers.some(l => l.stepId === s.id) || item.fasteners.some(f => f.stepId === s.id)).map(s => s.id);
  let sign = 1;
  if (axis !== 'y' && used.length > 1) { const ai = axis === 'x' ? 0 : 2, cen = (sid) => { const ps = [...item.assemblyItems, ...item.extraLayers].filter(o => o.stepId === sid).map(o => o.pos[ai]); return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0; }; if (cen(used[used.length - 1]) < cen(used[0]) - 1) sign = -1; }
  return { axis, sign, used, spread: Math.max(size.x, size.y, size.z) * 0.62 };
}
function applyViewFx(group, item) {
  if (group === editContentGroup || (!viewFx.explode && !viewFx.xray && !viewFx.cut)) return;
  if (viewFx.cut > 0) { const pl = cutPlane(item); if (pl) group.traverse(o => { if (o.material && !o.isSprite) o.material.clippingPlanes = [pl]; }); }
  if (viewFx.xray) group.children.forEach(c => { if (c.userData?.kind === 'layer' && c.material) { c.material.transparent = true; c.material.opacity = Math.min(c.material.opacity, 0.14); c.material.depthWrite = false; } });
  if (!viewFx.explode) return; const plan = explodePlan(item); if (!plan || plan.used.length < 2) return;
  const lines = [];
  [...group.children].forEach(c => {
    const sid = c.userData?.stepId, idx = plan.used.indexOf(sid); if (idx <= 0) return;
    const d = plan.sign * (idx / (plan.used.length - 1)) * plan.spread * viewFx.explode, from = c.position.clone(); if (c.userData.animTargetY !== undefined) from.y = c.userData.animTargetY;
    c.position[plan.axis] += d; if (plan.axis === 'y' && c.userData.animTargetY !== undefined) c.userData.animTargetY += d;
    if (c.userData.kind && c.userData.kind !== 'fastener' && Math.abs(d) > 8) { const to = from.clone(); to[plan.axis] += d; lines.push(from, to); }
  });
  if (lines.length) { const ls = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineDashedMaterial({ color: 0x8b8f99, dashSize: 18, gapSize: 14, transparent: true, opacity: 0.7 })); ls.computeLineDistances(); group.add(ls); }
}
function cutPlane(item) {
  const box = dataBounds(item); if (!box) return null;
  const a = viewFx.axis, n = new THREE.Vector3(a === 'x' ? -1 : 0, a === 'y' ? -1 : 0, a === 'z' ? -1 : 0), pad = 2;
  return new THREE.Plane(n, (box.max[a] + pad) - Math.min(0.97, viewFx.cut) * (box.max[a] - box.min[a] + pad * 2));
}
flowRenderer.localClippingEnabled = true;
let fxRaf = 0;
function refreshFlowNodeContents() {
  fxRaf = 0; const item = getCurrentItem(); if (!item) return;
  flowNodes.forEach(n => { const diff = !!appState.stepDiff && n.kind === 'sub'; populateNodeObjects(n.contentGroup, item, n.renderStepKey, { dimPrev: diff, ghostPrev: diff }); n.needsRender = true; });
}
function setFx(patch) { Object.assign(viewFx, patch); syncFxPanel(); if (!fxRaf) fxRaf = requestAnimationFrame(refreshFlowNodeContents); }
const fxPanel = document.createElement('div'); fxPanel.id = 'fx-panel';
fxPanel.innerHTML = `<div class="fx-row"><label for="fx-explode">爆炸視圖</label><input type="range" id="fx-explode" min="0" max="100" value="0" /><span class="fx-val" id="fx-explode-val">0%</span></div><div class="fx-row"><label for="fx-cut">剖面</label><div class="fx-axis" id="fx-axis"><button type="button" data-axis="x">X</button><button type="button" data-axis="y">Y</button><button type="button" data-axis="z">Z</button></div><input type="range" id="fx-cut" min="0" max="100" value="0" /><span class="fx-val" id="fx-cut-val">關</span></div><div class="fx-row fx-btns"><button type="button" class="btn btn-sm" id="fx-xray">X 光透視</button><button type="button" class="btn btn-sm" id="fx-diff">本步高亮</button><button type="button" class="btn btn-sm" id="fx-left" title="在最後一步的完成品旁邊，顯示備了但沒用到的料">餘料</button><button type="button" class="btn btn-sm" id="fx-anno" title="固定點、備忘、尺寸標線是補充說明。關掉就只看純結構">標註</button><span style="flex:1"></span><button type="button" class="btn btn-sm btn-ghost" id="fx-reset">重設</button></div>`;
bigViewport.closest('.big-canvas-body').before(fxPanel);
const btnFx = document.createElement('button'); btnFx.className = 'btn btn-sm'; btnFx.id = 'btn-fx'; btnFx.type = 'button'; btnFx.title = '爆炸視圖、剖面、X 光：看穿被蓋住的結構'; btnFx.innerHTML = `<span class="fx-ico"></span>透視工具`;
btnStepDiff.after(btnFx); btnFx.onclick = () => { fxPanel.classList.toggle('open'); syncFxPanel(); refitAfterLayout(); };
function refitAfterLayout() { setTimeout(() => { if (appState.viewMode === 'overview' && !appState.userManualView) fitAllNodes(true); }, 40); }
const btnViewer = document.createElement('button'); btnViewer.className = 'btn btn-sm'; btnViewer.id = 'btn-viewer'; btnViewer.type = 'button'; btnViewer.title = '隱藏所有編輯工具，只留下流程與透視工具，適合給別人看 (V)'; btnViewer.textContent = '檢視模式'; btnFx.after(btnViewer); btnViewer.onclick = () => setViewer(true);
function syncFxPanel() {
  document.getElementById('fx-explode').value = Math.round(viewFx.explode * 100); document.getElementById('fx-explode-val').textContent = `${Math.round(viewFx.explode * 100)}%`;
  document.getElementById('fx-cut').value = Math.round(viewFx.cut * 100); document.getElementById('fx-cut-val').textContent = viewFx.cut > 0 ? `${Math.round(viewFx.cut * 100)}%` : '關';
  fxPanel.querySelectorAll('[data-axis]').forEach(b => b.classList.toggle('on', b.dataset.axis === viewFx.axis));
  document.getElementById('fx-xray').classList.toggle('toggled', viewFx.xray); document.getElementById('fx-diff').classList.toggle('toggled', !!appState.stepDiff); document.getElementById('fx-anno').classList.toggle('toggled', !!annoVisible);
  btnFx.classList.toggle('toggled', fxPanel.classList.contains('open') || viewFx.explode > 0 || viewFx.cut > 0 || viewFx.xray);
}
document.getElementById('fx-explode').addEventListener('input', (e) => setFx({ explode: Number(e.target.value) / 100 }));
document.getElementById('fx-cut').addEventListener('input', (e) => setFx({ cut: Number(e.target.value) / 100 }));
document.getElementById('fx-axis').addEventListener('click', (e) => { const b = e.target.closest('[data-axis]'); if (b) setFx({ axis: b.dataset.axis, cut: viewFx.cut || 0.5 }); });
document.getElementById('fx-xray').onclick = () => setFx({ xray: !viewFx.xray });
document.getElementById('fx-diff').onclick = () => { toggleStepDiff(); syncFxPanel(); };
document.getElementById('fx-reset').onclick = () => setFx({ explode: 0, cut: 0, xray: false });
['pointerdown', 'wheel', 'dblclick', 'contextmenu'].forEach(t => fxPanel.addEventListener(t, (e) => e.stopPropagation()));
syncFxPanel();

// 22) 每步講解視角：記住目前的鏡頭，之後卡片、導覽與進入這一步時都從這個角度看
function stepCamFocus(item, stepId) {
  const c = stepId && item.assemblySteps.find(s => s.id === stepId)?.cam; if (!c) return null;
  const pos = new THREE.Vector3(...c.p), target = new THREE.Vector3(...c.t);
  if (c.o) { const dir = pos.clone().sub(target).normalize(), dist = (c.h / Math.max(0.05, c.z || 1)) / Math.tan(degToRad(editPerspCamera.fov / 2)); pos.copy(target).addScaledVector(dir, dist); }
  return { pos, target, ortho: c.o ? c : null };
}
// 編輯畫面套用講解視角：存的是正交就還原成正交（含縮放），否則透視
function applyStepCamToEdit(item, stepId) {
  const f = stepCamFocus(item, stepId); if (!f) return false;
  if (f.ortho) { const c = f.ortho; orthoBaseDir = null; editOrthoHalfH = c.h; editOrthoCamera.zoom = c.z || 1; switchEditCamera(true, '正交・講解視角'); updateEditCameraAspect(); editOrthoCamera.position.set(...c.p); editOrbit.target.copy(f.target); editOrbit.update(); orthoBaseDir = editOrthoCamera.position.clone().sub(f.target).normalize(); }
  else { orthoBaseDir = null; switchEditCamera(false, '透視視角'); editPerspCamera.position.copy(f.pos); editOrbit.target.copy(f.target); editOrbit.update(); }
  return true;
}
const camMark = document.createElement('div'); camMark.id = 'cam-bookmark'; editCanvasWrap.appendChild(camMark);
const paintBanner = document.createElement('div'); paintBanner.className = 'mode-banner'; paintBanner.id = 'paint-banner'; editCanvasWrap.appendChild(paintBanner);
function currentSub() { return getCurrentItem()?.assemblySteps.find(s => s.id === appState.activeSubStepId); }
function saveStepCam() {
  const sub = currentSub(); if (!sub) return; pushUndoSnapshot('記住講解視角'); const r = (v) => [v.x, v.y, v.z].map(n => Math.round(n * 10) / 10);
  sub.cam = { p: r(editCamera.position), t: r(editOrbit.target) }; if (editCamera === editOrthoCamera) Object.assign(sub.cam, { o: 1, z: Math.round(editOrthoCamera.zoom * 1000) / 1000, h: Math.round(editOrthoHalfH) }); saveLibraryToStorage(); syncEditOverlays(); showToast('已記住：流程卡片與導覽都會從這個角度看這一步');
}
function clearStepCam() { const sub = currentSub(); if (!sub?.cam) return; pushUndoSnapshot('清除講解視角'); delete sub.cam; saveLibraryToStorage(); syncEditOverlays(); showToast('已清除，這一步改回自動視角'); }
function gotoStepCam() { applyStepCamToEdit(getCurrentItem(), appState.activeSubStepId); }
function syncEditOverlays() {
  const s3 = appState.viewMode === 'edit' && appState.editStep === 3, sub = s3 ? currentSub() : null, paint = s3 && appState.assemblyTool === 'paint';
  camMark.style.display = sub ? 'flex' : 'none';
  if (sub) camMark.innerHTML = sub.cam ? `<button type="button" data-cam="goto" title="回到這一步記住的講解視角">講解視角 ✓</button><button type="button" data-cam="save" title="用目前的鏡頭覆蓋">更新</button><button type="button" data-cam="clear" title="清除，改回自動視角">清除</button>` : `<button type="button" data-cam="save" title="流程卡片與導覽都會從這個角度看這一步">記住講解視角</button>`;
  editCanvasWrap.classList.toggle('paint-cursor', paint); paintBanner.classList.toggle('visible', paint);
  const dimOn = s3 && appState.assemblyTool === 'dim'; editCanvasWrap.classList.toggle('dim-cursor', dimOn); dimBanner.classList.toggle('visible', dimOn);
  checkPill.style.display = s3 ? 'flex' : 'none'; runStructureCheck();
  syncEditHint(); syncSite(s3); syncFixType(s3); syncAnno(s3); syncLeft(); syncRepack(); relSync(); syncGuide(s3); syncDwg(s3); syncPalette(s3); ghostGuard(); if (!s3 || appState.assemblyTool !== 'fastener') hideFastenerPreview();
  if (paint && sub) { const i = getCurrentItem().assemblySteps.indexOf(sub); paintBanner.innerHTML = `<span>順序畫筆：點物件，把它歸入「3-${i + 1} ${esc(sub.title)}」｜在下方時間軸切換要刷的步驟｜Esc 退出</span>`; }
}
camMark.addEventListener('click', (e) => { const b = e.target.closest('[data-cam]'); if (!b) return; ({ save: saveStepCam, clear: clearStepCam, goto: gotoStepCam })[b.dataset.cam](); });
['pointerdown', 'pointerup', 'dblclick'].forEach(t => camMark.addEventListener(t, (e) => e.stopPropagation()));

// 23) 順序畫筆：顯示完整結構，點物件就把它歸入目前選中的步驟
function paintStepAt(e) {
  const item = getCurrentItem(), pl = editContentGroup.children.filter(c => c.userData?.kind), hit = (e?.pointerType === 'touch' ? tolPick(e, pl, true) : raycaster.intersectObjects(pl, true))[0]; if (!hit) return true;
  let root = hit.object; while (root.parent && root.parent !== editContentGroup) root = root.parent;
  const d = getObjectData(item, { kind: root.userData.kind, id: root.userData.id }), sid = appState.activeSubStepId; if (!d) return true;
  const i = item.assemblySteps.findIndex(s => s.id === sid), name = root.userData.kind === 'fastener' ? (d.label || '固定點') : d.name;
  if (d.stepId === sid) { showToast(`「${name}」已經在步驟 3-${i + 1}`); return true; }
  pushUndoSnapshot('調整物件所屬步驟'); d.stepId = sid; saveLibraryToStorage(); renderAll(false); showToast(`「${name}」改到步驟 3-${i + 1}`);
  return true;
}

// 24) 純檢視模式：藏起所有編輯工具，只留流程、導覽與透視工具；Esc 或右上角按鈕離開。網址加上 #view 會直接以檢視模式開啟
const viewerBar = document.createElement('div'); viewerBar.id = 'viewer-bar';
viewerBar.innerHTML = `<span class="viewer-tag">檢視模式</span><button type="button" class="btn btn-sm btn-primary" id="btn-exit-viewer">進入編輯</button>`; document.body.appendChild(viewerBar);
function setViewer(on) {
  if (on && appState.viewMode !== 'overview') document.getElementById('mode-overview').click();
  document.body.classList.toggle('viewer-mode', on); closeCtxMenu(); closeAllDropdowns(); if (on) { fxPanel.classList.add('open'); stopTour(); } else fxPanel.classList.remove('open');
  document.querySelectorAll('header input').forEach(i => { i.readOnly = on; i.tabIndex = on ? -1 : 0; }); document.querySelectorAll('header select').forEach(i => { i.tabIndex = on ? -1 : 0; }); syncFxPanel(); if (history.replaceState) history.replaceState(null, '', on ? '#view' : location.pathname + location.search);
  setTimeout(() => { appState.userManualView = false; fitAllNodes(true); }, 60); if (on) showToast('檢視模式：只能瀏覽，不會改到內容。' + (document.body.classList.contains('phone-ui') ? '點右上角「進入編輯」離開' : '按 Esc 離開'));
}
document.getElementById('btn-exit-viewer').onclick = () => setViewer(false);
if (location.hash === '#view') window.addEventListener('load', () => setTimeout(() => setViewer(true), 300));

// 25) 點卡片上的備忘標籤：放大那張卡片，並把卡片鏡頭轉向第一個備忘的位置
flowNodesStage.addEventListener('click', (e) => {
  const chip = e.target.closest('.note-chip'); if (!chip) return; const item = getCurrentItem(), note = (item.notes || []).find(n => n.id === chip.dataset.noteIds.split(',')[0]);
  const node = flowNodes.find(n => n.el === chip.closest('.flow-card')); if (!note || !node) return; stopTour(); focusNode(node, false);
  const t = new THREE.Vector3(...note.pos), dir = node.defaultPos.clone().sub(node.defaultTarget), dist = Math.max(420, dir.length() * 0.42);
  node.camera.position.copy(t).addScaledVector(dir.normalize(), dist); node.controls.target.copy(t); node.controls.update(); node.needsRender = true;
});
window.addEventListener('hashchange', () => { if ((location.hash === '#view') !== isViewer()) setViewer(location.hash === '#view'); });

// 26) 3D 尺寸標線：依序點兩個面；兩面平行時量的是垂直間距（淨寬、間距、長度），否則量兩點直線距離
let dimFirst = null;
const dimBanner = document.createElement('div'); dimBanner.className = 'mode-banner'; dimBanner.id = 'dim-banner';
dimBanner.innerHTML = `<span>尺寸標註：依序點兩個面，平行的面會量垂直間距｜點標線上的數字可刪除｜Esc 退出</span>`; editCanvasWrap.appendChild(dimBanner);
const dimTexCache = new Map();
function dimTexture(text, dim) {
  const k = `${text}|${dim ? 1 : 0}`; if (dimTexCache.has(k)) return dimTexCache.get(k);
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 52px system-ui, sans-serif'; x.font = font; const w = Math.ceil(x.measureText(text).width) + 44; c.width = w; c.height = 80;
  x.font = font; x.fillStyle = dim ? 'rgba(255,255,255,.8)' : '#ffffff'; x.strokeStyle = dim ? '#9a9ea8' : '#1c1d21'; x.lineWidth = 5; x.beginPath(); x.roundRect(4, 4, w - 8, 72, 22); x.fill(); x.stroke();
  x.fillStyle = dim ? '#7d818c' : '#1c1d21'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 43);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { aspect: w / 80 }; dimTexCache.set(k, t); return t;
}
function dimLen(d) { return Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1], d.b[2] - d.a[2]); }
function addDimLines(targetGroup, item, renderStepKey, visibleIds, dimPrev) {
  if (!annoVisible) return;
  const list = (item.dims || []).filter(d => visibleIds.has(d.stepId)); if (!list.length) return;
  const maxLen = Math.max(900, ...item.assemblyItems.map(p => p.length)), h = Math.max(70, Math.min(130, maxLen * 0.05));
  list.forEach(d => {
    const dim = dimPrev && d.stepId !== renderStepKey, a = new THREE.Vector3(...d.a), b = new THREE.Vector3(...d.b), g = new THREE.Group(), col = dim ? 0x9a9ea8 : 0x1c1d21;
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineBasicMaterial({ color: col, depthTest: false, transparent: true })); line.renderOrder = 18; g.add(line);
    [a, b].forEach(p => { const dot = new THREE.Mesh(new THREE.SphereGeometry(h * 0.09, 10, 10), new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true })); dot.position.copy(p); dot.renderOrder = 18; g.add(dot); });
    const tex = dimTexture(String(Math.round(dimLen(d))), dim), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(h * 0.62 * tex.userData.aspect, h * 0.62, 1); sp.position.copy(a).add(b).multiplyScalar(0.5); sp.renderOrder = 21; g.add(sp);
    g.userData = { dim: d.id, stepId: d.stepId }; targetGroup.add(g);
  });
}
function surfaceHit(e) {
  const hit = surfPick(e, true); if (!hit || !hit.face) return null;
  return { p: hit.point.clone(), n: hit.face.normal.clone().transformDirection(hit.object.matrixWorld) };
}
function dimEnd(first, second) { return Math.abs(first.n.dot(second.n)) > 0.985 ? first.p.clone().addScaledVector(first.n, second.p.clone().sub(first.p).dot(first.n)) : second.p.clone(); }
function dimClickAt(e) {
  const h = surfaceHit(e); if (!h) { showToast('請點在模型表面上', 'warning'); return true; }
  if (!dimFirst) { dimFirst = h; const m = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 12), new THREE.MeshBasicMaterial({ color: 0xe5590f, depthTest: false })); m.position.copy(h.p); m.renderOrder = 22; editContentGroup.add(m); showToast('再點第二個面'); return true; }
  const b = dimEnd(dimFirst, h), a = dimFirst.p, len = a.distanceTo(b); dimFirst = null; clearTip();
  if (len < 1) { showToast('兩點太近，沒有建立尺寸', 'warning'); buildEditScene(false); return true; }
  const item = getCurrentItem(), r = (v) => [v.x, v.y, v.z].map(n => Math.round(n * 10) / 10); pushUndoSnapshot('新增尺寸標線'); item.dims = item.dims || [];
  item.dims.push({ id: uid('dim'), stepId: appState.activeSubStepId, a: r(a), b: r(b) }); saveLibraryToStorage(); renderAll(false); showToast(`已標註 ${Math.round(len)} mm`);
  return true;
}
function dimHover(e) {
  if (!dimFirst || e.buttons) return clearTip();
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const h = surfaceHit(); if (!h) return clearTip();
  objTip.innerHTML = `<strong class="tip-delta">${Math.round(dimFirst.p.distanceTo(dimEnd(dimFirst, h)))} mm</strong>`; placeTip(e); editCanvasWrap.classList.remove('over-obj');
}
function dimMenu(id, x, y) {
  const item = getCurrentItem(), d = (item.dims || []).find(k => k.id === id); if (!d) return;
  showCtxMenu(x, y, [{ label: '刪除這條尺寸標線', danger: true, run: () => { pushUndoSnapshot('刪除尺寸標線'); item.dims = item.dims.filter(k => k.id !== id); saveLibraryToStorage(); renderAll(false); } }], `尺寸 ${Math.round(dimLen(d))} mm`);
}

// 27) 結構健檢：找出互相穿插的料，以及沒有接觸地面或先前結構的懸空料（依步驟順序判斷）。結果是提醒，不是錯誤
let checkOn = false, checkIssues = [];
const checkPill = document.createElement('div'); checkPill.id = 'check-pill'; checkPill.innerHTML = `<button type="button" id="btn-check">結構健檢</button>`; editCanvasWrap.appendChild(checkPill);
const checkPanel = document.createElement('div'); checkPanel.id = 'check-panel'; editCanvasWrap.appendChild(checkPanel);
['pointerdown', 'pointerup', 'dblclick', 'wheel', 'contextmenu'].forEach(t => { checkPill.addEventListener(t, (e) => e.stopPropagation()); checkPanel.addEventListener(t, (e) => e.stopPropagation()); });
function toggleCheck() { checkOn = !checkOn; buildEditScene(false); if (checkOn) showToast(checkIssues.length ? `找到 ${checkIssues.length} 個需要留意的地方` : '幾何檢查未發現穿插或懸空（固定與承重沒有驗證）'); }
document.getElementById('btn-check').onclick = toggleCheck;
function makeObb(pos, rot, hx, hy, hz) { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])), ax = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; m.extractBasis(ax[0], ax[1], ax[2]); return { c: new THREE.Vector3(...pos), ax, h: [hx, hy, hz] }; }
// 分離軸判定：grow > 0 代表放大半徑（判斷是否「接觸」），grow < 0 代表縮小（判斷是否「真的穿插」）
function obbOverlap(A, B, grow) {
  const t = B.c.clone().sub(A.c), axes = [...A.ax, ...B.ax]; for (const a of A.ax) for (const b of B.ax) { const c = a.clone().cross(b); if (c.lengthSq() > 1e-6) axes.push(c.normalize()); }
  const rad = (O, L) => (O.h[0] + grow) * Math.abs(O.ax[0].dot(L)) + (O.h[1] + grow) * Math.abs(O.ax[1].dot(L)) + (O.h[2] + grow) * Math.abs(O.ax[2].dot(L));
  return axes.every(L => Math.abs(t.dot(L)) <= rad(A, L) + rad(B, L));
}
function computeStructureIssues(item) {
  const order = new Map(item.assemblySteps.map((s, i) => [s.id, i])), objs = [];
  item.assemblyItems.forEach(p => { if (order.has(p.stepId)) objs.push({ ref: { kind: 'wood', id: p.instanceId }, name: p.name, step: order.get(p.stepId), obb: makeObb(p.pos, p.rot, p.length / 2, p.h / 2, p.w / 2) }); });
  item.extraLayers.forEach(l => { if (order.has(l.stepId)) objs.push({ ref: { kind: 'layer', id: l.id }, name: l.name, step: order.get(l.stepId), obb: makeObb(l.pos, l.rot, l.w / 2, l.h / 2, l.d / 2) }); });
  objs.forEach(o => { o.rad = Math.hypot(...o.obb.h); }); // 離太遠的先跳過，物件多時才不會慢
  const issues = [], touch = objs.map(() => []), sites = (item.site || []).map(x => ({ name: x.name, obb: makeObb(x.pos, [0, 0, 0], x.size[0] / 2, x.size[1] / 2, x.size[2] / 2) }));
  objs.forEach(o => sites.forEach(x => { if (obbOverlap(o.obb, x.obb, -1.5)) issues.push({ type: 'clash', step: o.step, refs: [o.ref], text: `${o.name} 穿入現場的「${x.name}」` }); }));
  for (let i = 0; i < objs.length; i++) for (let j = i + 1; j < objs.length; j++) {
    if (objs[i].obb.c.distanceTo(objs[j].obb.c) > objs[i].rad + objs[j].rad + 4 || !obbOverlap(objs[i].obb, objs[j].obb, 1)) continue; touch[i].push(j); touch[j].push(i);
    if (obbOverlap(objs[i].obb, objs[j].obb, -1.5)) issues.push({ type: 'clash', step: Math.max(objs[i].step, objs[j].step), refs: [objs[i].ref, objs[j].ref], text: `${objs[i].name} 與 ${objs[j].name} 互相穿插` });
  }
  const grounded = (o) => sites.some(x => obbOverlap(o.obb, x.obb, 1)) || o.obb.c.y - o.obb.h.reduce((s, h, k) => s + h * Math.abs(o.obb.ax[k].y), 0) <= 2, ok = objs.map(grounded);
  for (let changed = true; changed;) { changed = false; objs.forEach((o, i) => { if (!ok[i] && touch[i].some(j => ok[j] && objs[j].step <= o.step)) { ok[i] = true; changed = true; } }); }
  objs.forEach((o, i) => { if (!ok[i]) issues.push({ type: 'float', step: o.step, refs: [o.ref], text: `${o.name} 沒有接觸地面、${sites.length ? '現場結構、' : ''}或先前已裝的結構` }); });
  return issues.sort((a, b) => a.step - b.step);
}
// 78-03) 說明檢查範圍：接觸容差、固定點沒有驗證
function checkScopeNote(item) {
  const fx = item.fasteners.map(f => new THREE.Vector3(...f.pos)), v = new THREE.Vector3();
  const noFix = item.assemblyItems.filter(p => { const inv = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)).transpose(), c = new THREE.Vector3(...p.pos), h = [p.length / 2 + 2, p.h / 2 + 2, p.w / 2 + 2]; return !fx.some(f => { v.copy(f).sub(c).applyMatrix4(inv); return Math.abs(v.x) <= h[0] && Math.abs(v.y) <= h[1] && Math.abs(v.z) <= h[2]; }); }).length;
  return `<div class="check-note">只檢查幾何：兩件相距 2mm 以內算接觸、互相穿入約 3mm 以上才提醒；貼著現場的牆、柱也算有支撐。<b>固定點、接合方式與承重都沒有驗證</b>${noFix ? `；目前有 ${noFix} 支角材上沒有任何固定點，請自行確認怎麼固定` : ''}。</div>`;
}
var checkBgT = 0, checkBg = { id: null, sig: '', floats: [] };
const checkSig = (item) => JSON.stringify([item.assemblySteps.map(s => s.id), item.assemblyItems.map(p => [p.stepId, p.pos, p.rot, p.length, p.w, p.h]), item.extraLayers.map(l => [l.stepId, l.pos, l.rot, l.w, l.h, l.d]), (item.site || []).map(x => [x.pos, x.size])]);
function checkBgSame() { const item = getCurrentItem(); return !!item && checkBg.id === item.id && checkBg.sig === checkSig(item); } // 料的位置沒變就不用重算（只是點選、換步驟、換視角）
function checkBgShow(n) { const btn = document.getElementById('btn-check'); btn.classList.toggle('warn', n > 0); btn.textContent = n ? `結構健檢 · ${n} 件懸空` : '結構健檢'; btn.title = n ? '其他步驟有料沒有接觸地面或先前已裝的結構，可能是這一步的修改造成的。點一下看是哪幾件' : ''; }
// 只算其他步驟的懸空：目前這一步的料就在眼前，而且剛放下還沒擺好時本來就是懸空的
function checkBackground() { const item = getCurrentItem(); if (checkOn || !item || appState.viewMode !== 'edit' || appState.editStep !== 3) return; const cur = item.assemblySteps.findIndex(s => s.id === appState.activeSubStepId); if (!checkBgSame()) checkBg = { id: item.id, sig: checkSig(item), floats: computeStructureIssues(item).filter(is => is.type === 'float').map(is => is.step) }; checkBgShow(checkBg.floats.filter(s => s !== cur).length); }
function runStructureCheck() {
  const s3 = appState.viewMode === 'edit' && appState.editStep === 3, btn = document.getElementById('btn-check');
  if (!checkOn || !s3) { checkPanel.classList.remove('open'); btn.classList.remove('on'); clearTimeout(checkBgT); if (!s3) checkBgShow(0); else if (checkBgSame()) checkBackground(); else { if (checkBg.id !== appState.activeItemId || !btn.classList.contains('warn')) checkBgShow(0); checkBgT = setTimeout(checkBackground, 300); } return; }
  clearTimeout(checkBgT); checkBgShow(0);
  const item = getCurrentItem(); checkIssues = computeStructureIssues(item); btn.classList.add('on'); btn.textContent = checkIssues.length ? `結構健檢 · ${checkIssues.length}` : '結構健檢 · 未見幾何異常';
  checkIssues.forEach(is => is.refs.forEach(r => { const m = findEditMesh(r.kind, r.id); if (m?.material?.emissive) { m.material.emissive.set(is.type === 'clash' ? '#d6342c' : '#e0a100'); m.material.emissiveIntensity = 0.75; } }));
  checkPanel.innerHTML = checkIssues.length ? `<div class="check-head">這些是提醒，請自行判斷是否刻意如此</div>` + checkIssues.map((is, i) => `<button type="button" class="check-row ${is.type}" data-i="${i}"><span class="check-dot"></span><span class="check-text">${esc(is.text)}</span><span class="check-step">3-${is.step + 1}</span></button>`).join('') : `<div class="check-head ok">幾何檢查未發現穿插或懸空的料</div>`; checkPanel.insertAdjacentHTML('beforeend', checkScopeNote(item));
  checkPanel.classList.add('open');
}
checkPanel.addEventListener('click', (e) => {
  const row = e.target.closest('.check-row'); if (!row) return; const is = checkIssues[Number(row.dataset.i)], item = getCurrentItem(); if (!is) return;
  appState.activeSubStepId = item.assemblySteps[is.step].id; appState.assemblyTool = 'translate'; appState.selectedObjs = is.refs.map(r => ({ ...r })); is.refs.forEach(r => appState.hiddenObjKeys.delete(selKey(r.kind, r.id)));
  renderAll(false); focusSelectedObjects();
});

// 28) 工具列專用圖示（備忘、順序、尺寸各有自己的圖示，不再共用）
function tIc(name) {
  const d = { note: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', order: '<path d="M11 6h9M11 12h9M11 18h9"/><path d="M4 5h1.5v3.5M4 11h2.5L4 14h2.5M4 16.5h2.5V20H4"/>', ruler: '<path d="M3 8.5h18v7H3z"/><path d="M7 8.5v2.5M11 8.5v3.5M15 8.5v2.5M19 8.5v0"/>' }[name] || '';
  return `<svg class="ic" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
// 編輯畫面左上的小工具排成一列
{ const row = document.createElement('div'); row.id = 'edit-pills'; editCanvasWrap.appendChild(row); row.append(camMark, checkPill); ['pointerdown', 'pointerup', 'dblclick'].forEach(t => row.addEventListener(t, (e) => e.stopPropagation())); }

// 29) 屬性面板：把底部的動作按鈕固定在面板下緣，內容再長也隨時按得到
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    const anchor = insp.querySelector('#btn-focus-sel, #btn-dup-sel, #btn-del-sel'); if (!anchor || anchor.closest('.insp-actions')) return;
    let first = anchor; while (first.parentElement && first.parentElement !== insp) first = first.parentElement; if (first.parentElement !== insp) return;
    const box = document.createElement('div'); box.className = 'insp-actions'; const tail = []; for (let n = first; n; n = n.nextElementSibling) tail.push(n);
    insp.appendChild(box); tail.forEach(n => box.appendChild(n));
  }).observe(insp, { childList: true });
}

// 30) 編輯畫面底部提示：依步驟與目前工具顯示真正用得到的操作
function syncEditHint() {
  const el = document.querySelector('#edit-hint-wrap .hud-hint-text'); if (!el) return;
  const T = { translate: '點選物件後拖曳箭頭移動 ｜ Shift+點擊多選、拖曳框選 ｜ 方向鍵移動 10mm（Shift 100、Ctrl 1，Alt+上下＝升降） ｜ 右鍵開啟選單 ｜ ? 快捷鍵一覽', rotate: '點選物件後拖曳圓環旋轉 ｜ Shift+點擊多選、拖曳框選 ｜ 右鍵開啟選單 ｜ ? 快捷鍵一覽',
    fastener: '固定點：游標移到表面會先預覽落點 ｜ 釘子自動垂直於該面 ｜ 靠近中線會吸附', note: '備忘：點物件表面留一則 ｜ 點既有編號可修改', dim: '尺寸：依序點兩個面 ｜ 兩面平行時量垂直間距 ｜ 點數字可刪除', paint: '順序畫筆：點物件改到目前這一步 ｜ 拖曳空白處仍可旋轉視角' };
  const txt = appState.editStep === 3 ? (T[appState.assemblyTool] || T.translate) : '左鍵拖曳旋轉 ｜ 滾輪縮放 ｜ 數字欄位可輸入算式（例 2424/2）｜ ? 快捷鍵一覽';
  if (el.textContent !== txt) el.textContent = txt;
}

// 31) 跟隨放料中途離開（切步驟、回總覽、換工具）時，收掉提示橫幅
function ghostGuard() { if (!ghost) return; if (ghost.mesh.parent !== editContentGroup && appState.viewMode === 'edit' && appState.editStep === 3) { const u = ghost.mesh.userData || {}, m = findEditMesh(u.kind, u.id); if (m) { m.rotation.copy(ghost.mesh.rotation); m.updateMatrixWorld(true); ghost.mesh = m; m.traverse(o => { if (o.material && o.material.opacity !== undefined) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, 0.55); } }); try { transformControls.detach(); } catch {} if (ghostEvt) ghostMove(ghostEvt); return; } } if (ghost.mesh.parent !== editContentGroup || appState.viewMode !== 'edit' || appState.editStep !== 3) { ghost = null; ghostBanner.classList.remove('visible'); } }
// 32) 工料表與列印：每一步帶出它的備忘與尺寸
function stepExtras(item, s) {
  const notes = sortedNotes(item).filter(n => n.stepId === s.id).map(n => ({ num: noteNumber(item, n), text: n.text || '' }));
  const dims = (item.dims || []).filter(d => d.stepId === s.id).map(d => Math.round(Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1], d.a[2] - d.b[2])));
  const types = item.fixTypes || [], fx = item.fasteners.filter(f => f.stepId === s.id), fixes = [];
  if (types.length && fx.length) { types.forEach(t => { const n = fx.filter(f => f.typeId === t.id).length; if (n) fixes.push(`${t.name} ${n} 處`); }); const none = fx.filter(f => !types.some(t => t.id === f.typeId)).length; if (none && fixes.length) fixes.push(`未指定 ${none} 處`); }
  const memos = fx.filter(f => f.memo).map(f => `${f.label && f.label !== '固定點' ? f.label + '：' : ''}${f.memo}`);
  return { notes, dims, fixes, memos };
}
function stepExtrasHtml(item, s) {
  const x = stepExtras(item, s); if (!x.notes.length && !x.dims.length && !x.fixes.length && !x.memos.length) return '';
  return `<div class="step-extras">${x.notes.map(n => `<div class="sx-note"><b>${n.num}</b><span>${esc(n.text)}</span></div>`).join('')}${x.dims.length ? `<div class="sx-dims">標註尺寸：${x.dims.map(v => `<span class="num">${v}</span>`).join('、')} mm</div>` : ''}${x.fixes.length ? `<div class="sx-dims">固定方式：${esc(x.fixes.join('、'))}</div>` : ''}${x.memos.map(m => `<div class="sx-dims">固定說明：${esc(m)}</div>`).join('')}</div>`;
}
function stepExtrasPrint(item, s) {
  const x = stepExtras(item, s);
  return x.notes.map(n => `<br><b>備忘 ${n.num}：</b>${esc(n.text)}`).join('') + (x.dims.length ? `<br><b>標註尺寸：</b>${x.dims.join('、')} mm` : '') + (x.fixes.length ? `<br><b>固定方式：</b>${esc(x.fixes.join('、'))}` : '') + x.memos.map(m => `<br><b>固定說明：</b>${esc(m)}`).join('');
}

// 33) 固定點：依表面朝向擺放、游標即時預覽、窄面靠近中線時吸附
function orientFastener(g, n) { if (!n) return; const v = new THREE.Vector3(n[0], n[1], n[2]); if (v.lengthSq() < 0.5) return; g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); }
function fastenerPlace(hit) {
  const obj = hit.object, p = hit.point.clone(), n = hit.face ? hit.face.normal.clone().transformDirection(obj.matrixWorld) : new THREE.Vector3(0, 1, 0);
  let snapped = false; const gp = obj.geometry?.parameters;
  if (hit.face && gp && gp.width) {
    const loc = obj.worldToLocal(p.clone()), fn = hit.face.normal, size = { x: gp.width, y: gp.height, z: gp.depth }, na = Math.abs(fn.x) > 0.9 ? 'x' : Math.abs(fn.y) > 0.9 ? 'y' : 'z';
    ['x', 'y', 'z'].forEach(a => { if (a !== na && size[a] <= 70 && Math.abs(loc[a]) <= 8 && loc[a] !== 0) { loc[a] = 0; snapped = true; } });
    if (snapped) p.copy(obj.localToWorld(loc));
  }
  const r1 = (v) => Math.round(v * 10) / 10, r3 = (v) => Math.round(v * 1000) / 1000;
  return { pos: [r1(p.x), r1(p.y), r1(p.z)], n: [r3(n.x), r3(n.y), r3(n.z)], snapped };
}
const fastenerPreview = new THREE.Group(); fastenerPreview.visible = false;
{ const head = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6, depthTest: false })), shaft = new THREE.Mesh(new THREE.CylinderGeometry(3, 1, 28, 8), new THREE.MeshBasicMaterial({ color: 0x1c1d21, transparent: true, opacity: 0.45, depthTest: false }));
  shaft.position.y = -14; head.renderOrder = 30; shaft.renderOrder = 30; fastenerPreview.add(head, shaft); editScene.add(fastenerPreview); }
function hideFastenerPreview() { fastenerPreview.visible = false; }
function fastenerHover(e) {
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const hit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind === 'wood' || c.userData?.kind === 'layer'), false)[0] || siteHits()[0]; if (!hit) return hideFastenerPreview();
  const fp = fastenerPlace(hit); fastenerPreview.position.set(...fp.pos); fastenerPreview.quaternion.identity(); orientFastener(fastenerPreview, fp.n);
  fastenerPreview.children[0].material.color.set(fp.snapped ? 0x0f9f8f : 0xef4444); fastenerPreview.visible = true;
}
editRenderer.domElement.addEventListener('pointerleave', hideFastenerPreview);

// 34) 多選：對齊與等距均分（依每支料實際佔的範圍計算，旋轉過的也算得對）
function objExtent(item, ref) {
  const d = getObjectData(item, ref); if (!d) return null; if (ref.kind === 'fastener') return { d, min: [...d.pos], max: [...d.pos] };
  const o = ref.kind === 'wood' ? makeObb(d.pos, d.rot, d.length / 2, d.h / 2, d.w / 2) : makeObb(d.pos, d.rot, d.w / 2, d.h / 2, d.d / 2);
  const ext = [0, 1, 2].map(a => o.h[0] * Math.abs(o.ax[0].getComponent(a)) + o.h[1] * Math.abs(o.ax[1].getComponent(a)) + o.h[2] * Math.abs(o.ax[2].getComponent(a)));
  return { d, min: d.pos.map((v, a) => v - ext[a]), max: d.pos.map((v, a) => v + ext[a]) };
}
function alignSelected(axis, mode) {
  const item = getCurrentItem(), xs = appState.selectedObjs.map(r => objExtent(item, r)).filter(Boolean); if (xs.length < 2) return;
  const lo = Math.min(...xs.map(x => x.min[axis])), hi = Math.max(...xs.map(x => x.max[axis])), r1 = (v) => Math.round(v * 10) / 10, name = 'XYZ'[axis];
  if (mode === 'dist') {
    if (xs.length < 3) return showToast('等距均分至少要選 3 個物件', 'warning');
    const cen = (x) => (x.min[axis] + x.max[axis]) / 2; xs.sort((a, b) => cen(a) - cen(b)); const c0 = cen(xs[0]), c1 = cen(xs[xs.length - 1]), step = (c1 - c0) / (xs.length - 1);
    pushUndoSnapshot(`${name} 軸等距均分`); xs.forEach((x, i) => { x.d.pos[axis] = r1(x.d.pos[axis] + (c0 + step * i) - cen(x)); });
    saveLibraryToStorage(); renderAll(false); return showToast(`已沿 ${name} 軸均分，中心間距 ${Math.round(step * 10) / 10} mm`);
  }
  pushUndoSnapshot(`${name} 軸對齊`);
  xs.forEach(x => { const cur = mode === 'min' ? x.min[axis] : mode === 'max' ? x.max[axis] : (x.min[axis] + x.max[axis]) / 2, to = mode === 'min' ? lo : mode === 'max' ? hi : (lo + hi) / 2; x.d.pos[axis] = r1(x.d.pos[axis] + to - cur); });
  saveLibraryToStorage(); renderAll(false); showToast(`已沿 ${name} 軸${mode === 'min' ? '靠齊最小側' : mode === 'max' ? '靠齊最大側' : '置中對齊'}`);
}
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    if (appState.selectedObjs.length < 2 || insp.querySelector('.align-box')) return; const field = insp.querySelector('#insp-multi-step')?.closest('.field'); if (!field) return;
    const box = document.createElement('div'); box.className = 'align-box field';
    box.innerHTML = `<label>對齊與均分</label>${[['X', '#e5484d'], ['Y', '#30a46c'], ['Z', '#3e63dd']].map(([n, c], a) => `<div class="align-row"><span class="align-axis" style="--ax:${c}">${n}</span><button class="btn btn-sm" data-align="${a},min" title="全部靠齊到 ${n} 最小的那一側">靠小</button><button class="btn btn-sm" data-align="${a},mid" title="沿 ${n} 軸置中對齊">置中</button><button class="btn btn-sm" data-align="${a},max" title="全部靠齊到 ${n} 最大的那一側">靠大</button><button class="btn btn-sm" data-align="${a},dist" title="頭尾不動，中間沿 ${n} 軸等距排開（至少 3 個）">均分</button></div>`).join('')}`;
    field.after(box);
  }).observe(insp, { childList: true });
  insp.addEventListener('click', (e) => { const b = e.target.closest('[data-align]'); if (!b) return; const [a, m] = b.dataset.align.split(','); alignSelected(Number(a), m); });
}

// 35) 單一舞台：一座大模型 + 進度桿，像拉影片一樣看組裝順序
const stage = document.createElement('div'); stage.id = 'stage';
stage.innerHTML = `<div id="stage-canvas"></div><div id="stage-caption"><div class="stage-cap-top"><span class="step-badge sub" id="stage-pill"></span><span id="stage-count" class="num"></span></div><strong id="stage-title"></strong><p id="stage-desc"></p><div id="stage-extras"></div></div><div id="stage-bar"><button class="btn btn-sm" id="stage-prev" title="上一步 (←)" aria-label="上一步">‹</button><button class="btn btn-sm btn-primary" id="stage-play" title="播放／暫停 (空白鍵)">播放</button><button class="btn btn-sm" id="stage-next" title="下一步 (→)" aria-label="下一步">›</button><div id="stage-track"><input type="range" id="stage-range" min="0" max="1" step="0.002" value="0" aria-label="組裝進度"><div id="stage-ticks"></div></div><button class="btn btn-sm" id="stage-left" title="在完成品旁邊顯示沒用到的料">餘料</button><button class="btn btn-sm" id="stage-fit" title="鏡頭回到整體">全景</button><button class="btn btn-sm" id="stage-close" title="回到流程卡片 (Esc)">回到卡片</button></div>`;
bigViewport.appendChild(stage); ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'click'].forEach(t => stage.addEventListener(t, (e) => e.stopPropagation()));
const stScene = new THREE.Scene(); stScene.background = new THREE.Color('#eceef1'); stScene.add(new THREE.AmbientLight(0xffffff, 1.2), new THREE.HemisphereLight(0xffffff, 0xe9ebef, 1.7));
{ const l = new THREE.DirectionalLight(0xffffff, 1.0); l.position.set(1500, 3200, 1600); stScene.add(l); stScene.add(new THREE.GridHelper(3600, 36, 0xb9bdc6, 0xdcdfe5)); }
const stCam = new THREE.PerspectiveCamera(45, 1, 10, 35000), stGroup = new THREE.Group(); stScene.add(stGroup);
let stRenderer = null, stOrbit = null, stOpen = false, stSteps = [], stT = 0, stIdx = -1, stCur = [], stPlaying = false, stLast = 0, stGlide = null, stSig = '';
const stEl = (id) => document.getElementById(id);
function stBuildSteps() { const item = getCurrentItem(); stSteps = [{ key: 'raw', pill: 'STEP 1', title: '原料準備', desc: '備齊這個工項要用的原料。' }, { key: 'cut', pill: 'STEP 2', title: '原料裁切加工', desc: '依裁切計畫把原料切成加工件。' }, ...item.assemblySteps.map((s, i) => ({ key: s.id, pill: `STEP 3-${i + 1}`, title: s.title, desc: s.desc || '', sub: s }))]; }
function stRenderTicks() {
  const N = stSteps.length, r = stEl('stage-range'); r.max = String(N);
  stEl('stage-ticks').innerHTML = stSteps.map((d, i) => `<button type="button" class="stage-tick" data-st="${i + 1}" style="left:calc(9px + (100% - 18px) * ${(i + 1) / N})" title="${esc(d.pill + '　' + d.title)}">${esc(d.pill.replace('STEP ', ''))}</button>`).join('');
}
function stApply(force) {
  const item = getCurrentItem(), N = stSteps.length; stT = Math.max(0, Math.min(N, stT)); const i = Math.max(0, Math.min(N - 1, Math.ceil(stT) - 1)), f = Math.max(0, Math.min(1, stT - i)), d = stSteps[i];
  if (force || i !== stIdx) {
    stIdx = i; const diff = !!appState.stepDiff && !!d.sub; populateNodeObjects(stGroup, item, d.key, { dimPrev: diff, ghostPrev: diff });
    stCur = d.sub ? stGroup.children.filter(c => c.userData?.kind && (c.userData.stepId || getObjectData(item, { kind: c.userData.kind, id: c.userData.id })?.stepId) === d.key) : []; stCur.forEach(c => { c.userData.sy = c.position.y; });
    stEl('stage-pill').textContent = d.pill; stEl('stage-count').textContent = `${i + 1} / ${N}`; stEl('stage-title').textContent = d.title; stEl('stage-desc').textContent = d.desc; stEl('stage-extras').innerHTML = d.sub ? stepExtrasHtml(item, d.sub) : '';
    stage.querySelectorAll('.stage-tick').forEach((b, k) => { b.classList.toggle('active', k === i); b.classList.toggle('done', k < i); });
    const cam = d.sub && stepCamFocus(item, d.key); if (cam && !force) stGlide = { pos: cam.pos, target: cam.target };
  }
  const n = stCur.length; stCur.forEach((c, j) => { const u = Math.max(0, Math.min(1, f * n - j)), e = 1 - Math.pow(1 - u, 3); c.visible = u > 0; c.position.y = c.userData.sy + (1 - e) * 360; });
  const r = stEl('stage-range'); if (document.activeElement !== r || stPlaying) r.value = String(stT); r.style.setProperty('--p', `${(stT / N) * 100}%`);
}
function stFit() { const item = getCurrentItem(), g = new THREE.Group(); populateNodeObjects(g, item, stSteps[stSteps.length - 1].key, {}); const f = computeSmartCameraFocus(g); disposeGroup(g); stGlide = { pos: f.pos, target: f.target }; }
function stSetPlaying(on) { stPlaying = on; stEl('stage-play').textContent = on ? '暫停' : '播放'; if (on && stT >= stSteps.length) stT = 0; stLast = performance.now(); }
function stResize() { const c = stEl('stage-canvas'), w = c.clientWidth, h = c.clientHeight; if (!w || !h || !stRenderer) return; stRenderer.setSize(w, h, false); stCam.aspect = w / h; stCam.updateProjectionMatrix(); }
function stTick(now) {
  if (!stOpen) return; requestAnimationFrame(stTick);
  const sig = `${viewFx.explode}|${viewFx.xray}|${viewFx.cut}|${viewFx.axis}|${appState.stepDiff}|${annoVisible}|${siteVisible}|${leftVisible}`; if (sig !== stSig) { stSig = sig; stApply(true); }
  if (stPlaying) { const dt = Math.min(0.1, (now - stLast) / 1000); stLast = now; stT += dt / Math.max(0.3, (appState.tourSpeedMs || 1800) / 1000); if (stT >= stSteps.length) { stT = stSteps.length; stSetPlaying(false); } stApply(false); }
  if (stGlide) { stCam.position.lerp(stGlide.pos, 0.1); stOrbit.target.lerp(stGlide.target, 0.1); if (stCam.position.distanceTo(stGlide.pos) < 2) stGlide = null; }
  stOrbit.update(); stRenderer.render(stScene, stCam);
}
function openStage() {
  if (stOpen) return; if (appState.viewMode !== 'overview') document.getElementById('mode-overview').click(); stopTour();
  if (!stRenderer) { stRenderer = new THREE.WebGLRenderer({ antialias: true }); stRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); stRenderer.localClippingEnabled = true; stEl('stage-canvas').appendChild(stRenderer.domElement); stOrbit = new OrbitControls(stCam, stRenderer.domElement); stOrbit.enableDamping = true; stOrbit.dampingFactor = 0.08; stOrbit.addEventListener('start', () => { stGlide = null; }); new ResizeObserver(stResize).observe(stEl('stage-canvas')); }
  stOpen = true; stage.classList.add('open'); document.body.classList.add('stage-open'); btnStage.classList.add('toggled'); stBuildSteps(); stRenderTicks(); stResize();
  const cur = flowNodes.findIndex(n => n.el.classList.contains('highlight')); stT = cur >= 0 ? Math.min(stSteps.length, cur + 1) : stSteps.length; stIdx = -1; stSig = '';
  stFit(); if (stGlide) { stCam.position.copy(stGlide.pos); stOrbit.target.copy(stGlide.target); stGlide = null; } stApply(true); stSetPlaying(false); requestAnimationFrame(stTick);
}
function closeStage() { if (!stOpen) return; stOpen = false; stPlaying = false; stage.classList.remove('open'); document.body.classList.remove('stage-open'); btnStage.classList.remove('toggled'); disposeGroup(stGroup); }
function toggleStage() { stOpen ? closeStage() : openStage(); }
function stageSync() { if (!stOpen) return; if (appState.viewMode !== 'overview') return closeStage(); stBuildSteps(); stRenderTicks(); stApply(true); }
function stStepBy(dir) { stSetPlaying(false); stT = dir > 0 ? Math.min(stSteps.length, Math.floor(stT + 1e-6) + 1) : Math.max(1, Math.ceil(stT - 1e-6) - 1); stApply(false); }
const btnStage = document.createElement('button'); btnStage.className = 'btn btn-sm'; btnStage.id = 'btn-stage'; btnStage.type = 'button'; btnStage.title = '一座大模型加一條進度桿，來回拉著看先放哪支、再放哪支 (S)'; btnStage.textContent = '單一舞台'; btnFx.after(btnStage); btnStage.onclick = toggleStage;
stEl('stage-range').addEventListener('input', (e) => { stSetPlaying(false); stT = Number(e.target.value); stApply(false); });
stEl('stage-ticks').addEventListener('click', (e) => { const b = e.target.closest('[data-st]'); if (!b) return; stSetPlaying(false); stT = Number(b.dataset.st); stApply(false); });
stEl('stage-prev').onclick = () => stStepBy(-1); stEl('stage-next').onclick = () => stStepBy(1); stEl('stage-play').onclick = () => stSetPlaying(!stPlaying); stEl('stage-fit').onclick = stFit; stEl('stage-close').onclick = closeStage;
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, typing = t && t.matches?.('input:not([type="range"]), textarea, select, [contenteditable="true"]'); if (typing || modalBackdrop.classList.contains('open') || modalBackdrop.classList.contains('visible')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (!stOpen) { if (k === 's' && appState.viewMode === 'overview' && !document.getElementById('cmdk')?.classList.contains('open')) { eat(); openStage(); } return; }
  if (k === 'Escape' || k === 's') { eat(); closeStage(); } else if (k === 'ArrowRight') { eat(); stStepBy(1); } else if (k === 'ArrowLeft') { eat(); stStepBy(-1); } else if (k === ' ') { eat(); stSetPlaying(!stPlaying); } else if (k === 'f' || k === '0') { eat(); stFit(); } else if (k === 'Enter') eat();
}, true);
window.addEventListener('keyup', (e) => { if (stOpen && e.key === ' ') e.stopImmediatePropagation(); }, true);

// 36) 現場環境：每個工項可選擇性加入 RC 樓板、牆、柱、樑或整個房間。不算料、不佔步驟，只當位置參考與支撐
let siteVisible = true, siteOpen = false, siteSig = '', roomIn = null;
function siteHits() { return wHits(raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.site), false)); }
function siteShell(list) {
  // 每個小格記「是哪一類」：1＝牆、樓板、地板，2＝名稱有「樑」「柱」的。實心和空心交界才產生面，面交給實心那一格的類別，所以兩個外殼的面不會重疊；牆和樓板接在一起的地方照舊不畫接縫
  const r1 = (v) => Math.round(v * 10) / 10, bx = list.map(x => ({ lo: [0, 1, 2].map(a => r1(x.pos[a] - x.size[a] / 2)), hi: [0, 1, 2].map(a => r1(x.pos[a] + x.size[a] / 2)), g: /樑|梁|柱/.test(String(x.name || '')) ? 2 : 1 }));
  const cs = [0, 1, 2].map(a => [...new Set(bx.flatMap(b => [b.lo[a], b.hi[a]]))].sort((p, q) => p - q)), n = cs.map(c => c.length - 1);
  const fill = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return 0; const c = [(cs[0][i] + cs[0][i + 1]) / 2, (cs[1][j] + cs[1][j + 1]) / 2, (cs[2][k] + cs[2][k + 1]) / 2]; let v = 0; for (const b of bx) if (c[0] > b.lo[0] && c[0] < b.hi[0] && c[1] > b.lo[1] && c[1] < b.hi[1] && c[2] > b.lo[2] && c[2] < b.hi[2]) { if (b.g === 1) return 1; v = 2; } return v; };
  const F = new Map(), f = (i, j, k) => { const key = i + ',' + j + ',' + k; if (!F.has(key)) F.set(key, fill(i, j, k)); return F.get(key); }, pos = [null, [], []], nor = [null, [], []], seg = [null, [], []];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3;
    for (let p = 0; p <= n[a]; p++) for (let q = 0; q < n[b]; q++) for (let r = 0; r < n[c]; r++) { const i0 = [0, 0, 0], i1 = [0, 0, 0]; i0[a] = p - 1; i1[a] = p; i0[b] = i1[b] = q; i0[c] = i1[c] = r; const A = f(...i0), B = f(...i1); if (!A === !B) continue; const g = A || B;
      const P = (u, v) => { const t = [0, 0, 0]; t[a] = cs[a][p]; t[b] = cs[b][q + u]; t[c] = cs[c][r + v]; return t; }, nv = [0, 0, 0]; nv[a] = A ? 1 : -1; [P(0, 0), P(1, 0), P(1, 1), P(0, 0), P(1, 1), P(0, 1)].forEach(t => { pos[g].push(...t); nor[g].push(...nv); }); }
    for (let q = 0; q <= n[b]; q++) for (let r = 0; r <= n[c]; r++) for (let p = 0; p < n[a]; p++) { const cell = (dq, dr) => { const t = [0, 0, 0]; t[a] = p; t[b] = q + dq; t[c] = r + dr; return f(...t); }, v = [cell(-1, -1), cell(-1, 0), cell(0, -1), cell(0, 0)], o = v.map(x => x ? 1 : 0), cnt = o[0] + o[1] + o[2] + o[3], sol = v.filter(x => x);
      // 轉角的折線照舊；平平的一面上，牆和樑柱交界的地方也畫一條線
      if (cnt === 1 || cnt === 3 || (cnt === 2 && (o[0] === o[3] || sol[0] !== sol[1]))) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[a] = cs[a][p]; s1[a] = cs[a][p + 1]; s0[b] = s1[b] = cs[b][q]; s0[c] = s1[c] = cs[c][r]; seg[v.includes(2) ? 2 : 1].push(...s0, ...s1); } } }
  const face = (g, color, opacity) => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos[g], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor[g], 3)); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, transparent: true, opacity, depthWrite: false, roughness: 1, side: THREE.DoubleSide })); m.renderOrder = -2; m.raycast = () => {}; m.userData.shell = g; return m; };
  const line = (g, color, opacity) => { const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(seg[g], 3)); const e = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color, transparent: true, opacity })); e.raycast = () => {}; e.userData.shell = g; return e; };
  const m = face(1, '#8f949c', 0.17); m.add(line(1, 0x6f737d, 0.7)); if (pos[2].length || seg[2].length) m.add(face(2, '#6b7280', 0.3), line(2, 0x4b5563, 0.8)); return m;
}
function addSiteObjects(targetGroup, item, renderStepKey) {
  if (!siteVisible || renderStepKey === 'raw' || String(renderStepKey).startsWith('cut')) return; const list = (item.site || []).filter(x => !x.hide); if (!list.length) return;
  // 每個物件留一個看不見的方塊給點選／對齊用；看得到的是全部合併成一體的外殼（接在一起的牆、樓板之間不畫接縫）
  const picks = list.map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(x.size[0], x.size[1], x.size[2]), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 })); m.position.set(...x.pos); m.renderOrder = -3; m.userData = { site: x.id }; targetGroup.add(m); return m; });
  const shell = siteShell(list); shell.position.set(-list[0].pos[0], -list[0].pos[1], -list[0].pos[2]); picks[0].add(shell);
}
function structBox(item) {
  const xs = [...item.assemblyItems.map(p => objExtent(item, { kind: 'wood', id: p.instanceId })), ...item.extraLayers.map(l => objExtent(item, { kind: 'layer', id: l.id }))].filter(Boolean);
  if (!xs.length) return { min: [-450, 0, -450], max: [450, 0, 450] };
  return { min: [0, 1, 2].map(a => Math.min(...xs.map(x => x.min[a]))), max: [0, 1, 2].map(a => Math.max(...xs.map(x => x.max[a]))) };
}
const SITE_T = 150, r100 = (v) => Math.ceil(v / 100) * 100;
function siteDefaults(item) { const b = structBox(item); return { b, cx: Math.round((b.min[0] + b.max[0]) / 2), cz: Math.round((b.min[2] + b.max[2]) / 2), sx: b.max[0] - b.min[0], sz: b.max[2] - b.min[2] }; }
function siteChanged(label, fn) { const item = getCurrentItem(); pushUndoSnapshot(label); if (!Array.isArray(item.site)) item.site = []; fn(item); saveLibraryToStorage(); siteSig = ''; renderAll(false); }
function addSiteObject(type) {
  const item = getCurrentItem(), d = siteDefaults(item), wide = Math.max(1800, r100(d.sx + 600)), deep = Math.max(1800, r100(d.sz + 600));
  const o = type === 'slab' ? { name: 'RC 樓板', size: [wide, SITE_T, deep], pos: [d.cx, 2600 + SITE_T / 2, d.cz] }
    : type === 'floor' ? { name: 'RC 地板', size: [wide, SITE_T, deep], pos: [d.cx, -SITE_T / 2, d.cz] }
    : type === 'wall' ? { name: 'RC 牆', size: [wide, 2600, SITE_T], pos: [d.cx, 1300, Math.round(d.b.min[2] - SITE_T / 2)] }
    : type === 'beam' ? { name: 'RC 樑', size: [wide, 500, 300], pos: [d.cx, 2600 - 250, d.cz] }
    : { name: 'RC 柱', size: [400, 2600, 400], pos: [Math.round(d.b.min[0] - 200), 1300, Math.round(d.b.min[2] - 200)] };
  if ((item.site || []).length >= 300) return showToast('現場物件已經有 300 個（上限），請先移除一些再加', 'warning');
  const nw = { id: uid('site'), ...o }, R0 = type === 'beam' || type === 'col' ? roomBox(item) : null, taken = new Set((item.site || []).map(x => x.fit)); if (R0) siteFit({ ...item, site: [...(item.site || []), nw] }, nw, (type === 'beam' ? SF_BEAM : SF_COL).map(k => k[0]).find(k => !taken.has(k)) || (type === 'beam' ? 'midx' : 'bl'), true);
  const al = siteToRoom(item, type); if (al) { nw.size = al.size; nw.pos = al.pos; }
  siteChanged(`加入${o.name}`, (it) => it.site.push(nw)); showToast(al ? `已加入${o.name}，照房間的尺寸放在${type === 'slab' ? '頂上' : type === 'floor' ? '地面' : al.at}` : nw.fit && type === 'beam' ? `已加入 RC 樑，長 ${Math.round(nw.size[0] > nw.size[2] ? nw.size[0] : nw.size[2])}mm，和牆面一樣長。要換到別面牆，點面板裡的「沿○牆」` : `已加入${o.name}，尺寸與位置可在面板裡調整`);
}
function buildRoom() {
  const g = (id) => Math.max(300, Number(document.getElementById(id).value) || 0), Wd = g('site-rw'), Dp = g('site-rd'), H = g('site-rh'), item = getCurrentItem(), d = siteDefaults(item), on = (k) => document.querySelector(`[data-room="${k}"]`).classList.contains('on'), parts = [], was = roomRead(item), c0 = siteClash(item); if (was) { d.cx = r10(was.x0 + Wd / 2); d.cz = r10(was.z0 + Dp / 2); } // 重建時左後牆角不動，已經放好的料才不會跑掉
  if (on('floor')) parts.push({ name: '房間・地板', size: [Wd + SITE_T * 2, SITE_T, Dp + SITE_T * 2], pos: [d.cx, -SITE_T / 2, d.cz] });
  if (on('ceil')) parts.push({ name: '房間・天花樓板', size: [Wd + SITE_T * 2, SITE_T, Dp + SITE_T * 2], pos: [d.cx, H + SITE_T / 2, d.cz] });
  if (on('back')) parts.push({ name: '房間・後牆', size: [Wd + SITE_T * 2, H, SITE_T], pos: [d.cx, H / 2, d.cz - Dp / 2 - SITE_T / 2] });
  if (on('front')) parts.push({ name: '房間・前牆', size: [Wd + SITE_T * 2, H, SITE_T], pos: [d.cx, H / 2, d.cz + Dp / 2 + SITE_T / 2] });
  if (on('left')) parts.push({ name: '房間・左牆', size: [SITE_T, H, Dp], pos: [d.cx - Wd / 2 - SITE_T / 2, H / 2, d.cz] });
  if (on('right')) parts.push({ name: '房間・右牆', size: [SITE_T, H, Dp], pos: [d.cx + Wd / 2 + SITE_T / 2, H / 2, d.cz] });
  if (!parts.length) return showToast('請至少勾選一個面', 'warning');
  if ((item.site || []).filter(x => !x.room).length + parts.length > 300) return showToast('現場物件會超過上限 300 個，請先移除一些再建立房間', 'warning');
  roomIn = { w: Wd, d: Dp, h: H, on: ['floor', 'ceil', 'back', 'front', 'left', 'right'].filter(on) };
  siteChanged('建立房間', (it) => { it.site = it.site.filter(x => !x.room).concat(parts.map(p => ({ id: uid('site'), room: 1, ...p }))); it.site.filter(x => x.fit).forEach(x => siteFit(it, x, x.fit, true)); }); try { siteFrame(); } catch {} const say = was ? clashSay(c0, siteClash(getCurrentItem())) : ''; showToast(`${was ? '房間已改成' : '已建立房間：'}淨寬 ${Wd} × 淨深 ${Dp} × 淨高 ${H} mm${was ? '，左後牆角不動' : ''}${say ? `。注意：${say}` : ''}`, say ? 'warning' : undefined);
}
// 87) 室內空間交換格式（interior-space，草案 version 0）：驗證、轉成現場方塊、以及把房間模擬器／構作平面圖／天花板鋪板的專案檔轉成這個格式。
// 這一段不碰畫面，只吃資料、吐資料。座標：x 向右、y 向下（=編輯器的 Z）、z 向上（=編輯器的 Y），mm。
const SP_EPS = 0.5, SP_T = 150, SP_SLAB = 150, SP_MAX = 300, SP_LIM = 100000;
const SP_OPEN = { door: { bottom: 0, height: 2100 }, opening: { bottom: 0, height: 2100 }, window: { bottom: 900, height: 1200 } };
const spNum = (v) => typeof v === 'number' && Number.isFinite(v), spPt = (p) => Array.isArray(p) && p.length === 2 && p.every(spNum);
const spCross = (a, b) => a[0] * b[1] - a[1] * b[0], spDot = (a, b) => a[0] * b[0] + a[1] * b[1], spSub = (a, b) => [a[0] - b[0], a[1] - b[1]], spLen = (a) => Math.hypot(a[0], a[1]);
const spOnSeg = (p, a, b) => { const d = spSub(b, a), L = spLen(d), q = spSub(p, a); return Math.abs(spCross(d, q)) <= 0.01 * L && spDot(d, q) >= -0.01 * L && spDot(d, q) <= L * L + 0.01 * L; };
function spTouch(p1, p2, p3, p4) { // 兩條線段相交、重疊或互相碰到
  const d1 = spCross(spSub(p4, p3), spSub(p1, p3)), d2 = spCross(spSub(p4, p3), spSub(p2, p3)), d3 = spCross(spSub(p2, p1), spSub(p3, p1)), d4 = spCross(spSub(p2, p1), spSub(p4, p1));
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
  return spOnSeg(p1, p3, p4) || spOnSeg(p2, p3, p4) || spOnSeg(p3, p1, p2) || spOnSeg(p4, p1, p2);
}
const spInPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
function spValidate(doc) {
  const E = [], ids = new Set();
  const id = (o, where) => { if (o.id == null) return; if (typeof o.id !== 'string' || !o.id || o.id.length > 128) E.push(`${where}的 id 必須是 1–128 字的文字`); else if (ids.has(o.id)) E.push(`${where}的 id「${o.id}」和別的重複`); else ids.add(o.id); };
  const nm = (o, where) => { if (o.name != null && typeof o.name !== 'string') E.push(`${where}的名稱（name）必須是文字`); };
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['內容不是一份室內空間資料'];
  if (doc.schema !== 'interior-space') E.push('schema 必須是 "interior-space"');
  if (doc.version !== 0) E.push(`這個版本（version ${JSON.stringify(doc.version)}）這裡讀不了，目前只認得 0`);
  if (doc.units !== 'mm') E.push('units 必須是 "mm"');
  if (doc.coordinateSystem !== 'x-right-y-down-z-up') E.push('coordinateSystem 必須是 "x-right-y-down-z-up"');
  const rooms = doc.rooms ?? [], solids = doc.solids ?? [];
  if (!Array.isArray(rooms)) { E.push('rooms 必須是陣列'); return E; }
  if (!Array.isArray(solids)) { E.push('solids 必須是陣列'); return E; }
  if (!rooms.length && !solids.length) E.push('裡面沒有房間，也沒有樑柱');
  if (rooms.length > 50) E.push('房間最多 50 個'); if (solids.length > 1000) E.push('樑柱等實體最多 1000 個');
  const lim = (v) => spNum(v) && Math.abs(v) <= SP_LIM;
  rooms.forEach((r, ri) => {
    const w = `第 ${ri + 1} 個房間`; if (!r || typeof r !== 'object') return E.push(`${w}不是物件`); id(r, w); nm(r, w);
    const o = r.outline; if (!Array.isArray(o) || o.length < 3 || o.length > 200 || !o.every(p => spPt(p) && p.every(lim))) return E.push(`${w}的輪廓（outline）必須是 3–200 個 [x,y] 點，座標不超過 ${SP_LIM}`);
    const n = o.length;
    if (r.height != null && !(spNum(r.height) && r.height >= 100 && r.height <= SP_LIM)) E.push(`${w}的淨高（height）必須在 100–${SP_LIM} 之間`);
    if (r.wallThickness != null && !(spNum(r.wallThickness) && r.wallThickness >= 0 && r.wallThickness <= 2000)) E.push(`${w}的牆厚（wallThickness）必須在 0–2000 之間`);
    let short = false; for (let i = 0; i < n; i++) if (spLen(spSub(o[(i + 1) % n], o[i])) < 1) { short = true; E.push(`${w}的輪廓 edge ${i} 長度不到 1 mm（轉角重複了？）`); }
    if (!short) { for (let i = 0; i < n; i++) { const a = spSub(o[i], o[(i - 1 + n) % n]), b = spSub(o[(i + 1) % n], o[i]); if (Math.abs(spCross(a, b)) <= 0.01 * Math.max(spLen(a), spLen(b)) && spDot(a, b) < 0) E.push(`${w}的輪廓在第 ${i} 個轉角原路折回`); }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (j === i + 1 || (i === 0 && j === n - 1)) continue; if (spTouch(o[i], o[(i + 1) % n], o[j], o[(j + 1) % n])) E.push(`${w}的輪廓 edge ${i} 和 edge ${j} 交叉、重疊或相碰`); } }
    if (r.walls != null && !Array.isArray(r.walls)) E.push(`${w}的 walls 必須是陣列`); if (r.openings != null && !Array.isArray(r.openings)) E.push(`${w}的 openings 必須是陣列`);
    const walls = Array.isArray(r.walls) ? r.walls : [], ops = Array.isArray(r.openings) ? r.openings : [], seen = new Set(), byEdge = {};
    if (ops.length > 200) E.push(`${w}的開口最多 200 個`);
    walls.forEach((x, k) => { const ww = `${w}的第 ${k + 1} 筆牆設定`; if (!x || !Number.isInteger(x.edge) || x.edge < 0 || x.edge >= n) return E.push(`${ww}：edge 必須是 0 到 ${n - 1} 的整數`); if (seen.has(x.edge)) E.push(`${ww}：edge ${x.edge} 重複設定`); seen.add(x.edge); nm(x, ww);
      if (x.thickness != null && !(spNum(x.thickness) && x.thickness >= 0 && x.thickness <= 2000)) E.push(`${ww}：厚度必須在 0–2000 之間`);
      if (x.height != null && !(spNum(x.height) && x.height > 0 && (r.height == null || x.height <= r.height + SP_EPS))) E.push(`${ww}：牆高必須是正數，而且不超過房間淨高`); });
    ops.forEach((x, k) => { const ww = `${w}的第 ${k + 1} 個開口`; if (!x || typeof x !== 'object') return E.push(`${ww}不是物件`); id(x, ww); nm(x, ww); if (!Number.isInteger(x.edge) || x.edge < 0 || x.edge >= n) return E.push(`${ww}：edge 必須是 0 到 ${n - 1} 的整數`);
      if (!['door', 'window', 'opening'].includes(x.type)) E.push(`${ww}：type 必須是 door、window 或 opening`);
      if (!spNum(x.offset) || !spNum(x.width) || x.offset < 0 || x.width <= 0) return E.push(`${ww}：offset 不可為負、width 必須大於 0`);
      if ((x.bottom != null && !(spNum(x.bottom) && x.bottom >= 0)) || (x.height != null && !(spNum(x.height) && x.height > 0))) return E.push(`${ww}：bottom 不可為負、height 必須大於 0`);
      const L = spLen(spSub(o[(x.edge + 1) % n], o[x.edge])), wl = walls.find(y => y && y.edge === x.edge) || {}, wh = wl.height ?? r.height;
      if (x.offset + x.width > L + SP_EPS) E.push(`${ww}：超出牆長（${x.offset} + ${x.width} > ${Math.round(L * 10) / 10}）`);
      if (wh != null && x.bottom != null && x.bottom >= wh - SP_EPS) E.push(`${ww}：下緣不低於牆高`);
      if (wh != null && x.bottom != null && x.height != null && x.bottom + x.height > wh + SP_EPS) E.push(`${ww}：頂端超出牆高`);
      (byEdge[x.edge] ||= []).push(x); });
    Object.values(byEdge).forEach(l => { l.sort((a, b) => a.offset - b.offset); for (let i = 1; i < l.length; i++) if (l[i].offset < l[i - 1].offset + l[i - 1].width - SP_EPS) E.push(`${w}：edge ${l[i].edge} 上的開口互相重疊`); });
  });
  solids.forEach((c, k) => { const w = `第 ${k + 1} 個實體`; if (!c || typeof c !== 'object') return E.push(`${w}不是物件`); id(c, w); nm(c, w);
    if (!spPt(c.center) || !c.center.every(lim)) E.push(`${w}：center 必須是 [x,y]`);
    if (!spPt(c.size) || c.size.some(v => v <= 0 || v > SP_LIM)) E.push(`${w}：size 必須是兩個正數`);
    if (c.rotation != null && !spNum(c.rotation)) E.push(`${w}：rotation 必須是數字（度）`);
    if (c.bottom != null && !lim(c.bottom)) E.push(`${w}：bottom 必須是數字`);
    if (c.height != null && !(spNum(c.height) && c.height > 0 && c.height <= SP_LIM)) E.push(`${w}：height 必須大於 0`);
    if (c.kind != null && typeof c.kind !== 'string') E.push(`${w}：kind 必須是文字`); });
  return E;
}
const SP_AX = [['x0', 'x1'], ['y0', 'y1'], ['z0', 'z1']];
const spB = (name, x0, x1, y0, y1, z0, z1) => ({ name, x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0, z1 });
function spCut(b, v) { // 盒子 b 挖掉 v，回傳剩下的盒子（最多 6 個）
  if (SP_AX.some(([a, c]) => v[c] <= b[a] + SP_EPS || v[a] >= b[c] - SP_EPS)) return [b];
  const out = []; let cur = { ...b };
  for (const [a, c] of SP_AX) { if (v[a] > cur[a] + SP_EPS) out.push({ ...cur, [c]: v[a] }); if (v[c] < cur[c] - SP_EPS) out.push({ ...cur, [a]: v[c] }); cur = { ...cur, [a]: Math.max(cur[a], v[a]), [c]: Math.min(cur[c], v[c]) }; }
  return out.filter(x => !SP_AX.some(([a, c]) => x[c] - x[a] <= SP_EPS));
}
function spRects(poly) { // 正交多邊形 → 長方形（依 x 切條，相鄰同區間合併）
  const xs = [...new Set(poly.map(p => Math.round(p[0] * 10) / 10))].sort((a, b) => a - b), n = poly.length, strips = [];
  for (let k = 0; k + 1 < xs.length; k++) { const xm = (xs[k] + xs[k + 1]) / 2, ys = [];
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if (Math.abs(a[1] - b[1]) < SP_EPS && Math.min(a[0], b[0]) < xm && xm < Math.max(a[0], b[0])) ys.push(a[1]); }
    ys.sort((a, b) => a - b); const iv = []; for (let i = 0; i + 1 < ys.length; i += 2) iv.push([ys[i], ys[i + 1]]); strips.push({ x0: xs[k], x1: xs[k + 1], iv }); }
  const out = []; let open = [];
  strips.forEach(s => { const next = []; s.iv.forEach(v => { const j = open.findIndex(o => Math.abs(o.y0 - v[0]) < SP_EPS && Math.abs(o.y1 - v[1]) < SP_EPS); if (j >= 0) { const o = open.splice(j, 1)[0]; o.x1 = s.x1; next.push(o); } else next.push({ x0: s.x0, x1: s.x1, y0: v[0], y1: v[1] }); }); out.push(...open); open = next; });
  out.push(...open); return out;
}
// opts.height：檔案沒寫淨高時使用者補的值；opts.rooms：只匯入這些索引的房間；opts.hidden：要設成隱藏的實體 id
// 回傳 { boxes:[{name,pos,size,hide?}]（編輯器座標）, skipped, notes, center:[X,Z], needHeight?, error? }
function spToBoxes(doc, opts = {}) {
  const skipped = [], notes = [], all = doc.rooms || [], hidden = new Set(opts.hidden || []), fin = () => [...new Set(skipped)];
  const rName = (r) => r.name || `房間${all.length > 1 ? ' ' + (all.indexOf(r) + 1) : ''}`;
  const area = (o) => { let A = 0; for (let i = 0; i < o.length; i++) A += spCross(o[i], o[(i + 1) % o.length]); return Math.abs(A) / 2; };
  // a 整間在 b 裡面：每個轉角都在 b 裡或 b 的邊上，而且 a 每一邊中點往自己室內退 1 mm 的點也在 b 裡（只看轉角會把卡在 b 凹口裡的房間誤認成在裡面）
  const within = (a, b) => { const o = a.outline, n = o.length; let A = 0; for (let i = 0; i < n; i++) A += spCross(o[i], o[(i + 1) % n]); const sg = Math.sign(A) || 1;
    return o.every(p => spInPoly(b.outline, p[0], p[1]) || b.outline.some((q, i) => spOnSeg(p, q, b.outline[(i + 1) % b.outline.length])))
      && o.every((p, i) => { const q = o[(i + 1) % n], d = spSub(q, p), L = spLen(d) || 1; return spInPoly(b.outline, (p[0] + q[0]) / 2 - d[1] / L * sg, (p[1] + q[1]) / 2 + d[0] / L * sg); }); };
  // 房間套房間：整間畫在另一間裡面的，牆和地板會全被外面那間的室內切掉，所以不帶，並講清楚
  const rooms = all.filter((_, i) => !opts.rooms || opts.rooms.includes(i)).filter((r, i, arr) => { const host = arr.find((q, j) => j !== i && within(r, q) && (area(q.outline) > area(r.outline) + 1 || j < i));
    if (host) skipped.push(`「${rName(r)}」整間畫在「${rName(host)}」的範圍裡面，沒有帶入（房間不能套房間，請把外面那間的輪廓改成繞過它）`); return !host; });
  if (!(opts.height > 0) && (rooms.some(r => r.height == null) || (!rooms.length && (doc.solids || []).some(c => c.height == null)))) return { boxes: [], skipped: fin(), notes, needHeight: true };
  // 沒寫高度、又不在任何房間裡的實體，用檔案裡最高的淨高（規格 4.2）
  const hOf = (r) => r.height ?? opts.height, hs = all.map(r => r.height ?? (opts.height > 0 ? opts.height : null)).filter(v => v != null), topAll = hs.length ? Math.max(...hs) : (opts.height > 0 ? opts.height : null);
  // 幾乎水平或垂直的邊（歪不到 0.5 mm 或 0.01°）先對齊成真正的水平垂直，後面才不會一邊當它是正的、一邊當它是斜的
  const snap = (o) => { const n = o.length, px = o.map((_, i) => i), py = px.slice(), f = (p, i) => { while (p[i] !== i) i = p[i] = p[p[i]]; return i; };
    o.forEach((a, i) => { const j = (i + 1) % n, b = o[j], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]), L = Math.hypot(dx, dy); if (dx < dy && (dx < SP_EPS || dx < L * 1.75e-4)) px[f(px, j)] = f(px, i); else if (dy < dx && (dy < SP_EPS || dy < L * 1.75e-4)) py[f(py, j)] = f(py, i); });
    return o.map((p, i) => [o[f(px, i)][0], o[f(py, i)][1]]); };
  let shell = []; const solidsOut = [], voids = [], inner = [];
  rooms.forEach((r) => {
    const o = snap(r.outline), n = o.length, rn = rName(r), H = hOf(r), foot = [];
    if (o.some((p, i) => spLen(spSub(o[(i + 1) % n], p)) < SP_EPS)) { skipped.push(`「${rn}」的輪廓有太短的邊，沒有帶入`); return; }
    let A = 0; for (let i = 0; i < n; i++) A += spCross(o[i], o[(i + 1) % n]); const s = Math.sign(A) || 1;
    const dir = o.map((p, i) => { const d = spSub(o[(i + 1) % n], p), L = spLen(d); return [d[0] / L, d[1] / L]; }), nor = dir.map(d => [d[1] * s, -d[0] * s]);
    const wOf = (i) => (r.walls || []).find(x => x.edge === i) || {}, T = dir.map((_, i) => (wOf(i).thickness ?? r.wallThickness ?? SP_T));
    if (r.wallThickness == null && dir.some((_, i) => wOf(i).thickness == null)) notes.push(`「${rn}」的檔案沒寫牆厚，用這裡的預設值 ${SP_T}`);
    const axial = dir.map(d => d[0] === 0 || d[1] === 0), ortho = axial.every(Boolean);
    const convex = (i) => spCross(dir[(i - 1 + n) % n], dir[i]) * s > 1e-6;
    const strip = (i, u0, u1, z0, z1, nm) => { const P = o[i], p0 = [P[0] + dir[i][0] * u0, P[1] + dir[i][1] * u0], p1 = [P[0] + dir[i][0] * u1 + nor[i][0] * T[i], P[1] + dir[i][1] * u1 + nor[i][1] * T[i]]; return spB(nm, p0[0], p1[0], p0[1], p1[1], z0, z1); };
    for (let i = 0; i < n; i++) { const w = wOf(i), nm = `${rn}・${w.name || '牆 ' + (i + 1)}`, L = spLen(spSub(o[(i + 1) % n], o[i])), h = w.height ?? H, ops = (r.openings || []).filter(x => x.edge === i);
      if (T[i] <= 0) { if (ops.length) notes.push(`「${nm}」這一邊沒有牆，上面的 ${ops.length} 個門窗不處理`); continue; }
      if (!axial[i]) { skipped.push(`「${nm}」是斜的牆（現場物件不能旋轉）`); continue; }
      const j1 = (i + 1) % n, ax = dir[i][0] === 0 ? 'x' : 'y', sg = Math.sign(ax === 'x' ? nor[i][0] : nor[i][1]), wb = Object.assign(strip(i, 0, L + (convex(j1) ? T[j1] : 0), 0, h, nm), { ax }); shell.push(wb); foot.push(wb); // 只在終點的凸角多伸一段，轉角不重疊
      ops.forEach((x) => { const d = SP_OPEN[x.type] || SP_OPEN.opening, b = Math.min(x.bottom ?? d.bottom, h), t = Math.min(b + (x.height ?? d.height), h), tag = x.name ? `「${x.name}」` : ({ door: '門', window: '窗', opening: '門洞' })[x.type] || '開口';
        if (x.bottom == null || x.height == null) notes.push(`「${nm}」上的${tag}沒有完整的高度資料，用預設值（下緣 ${b}、上緣 ${t}）`);
        if (t - b > SP_EPS) voids.push(Object.assign(strip(i, x.offset, x.offset + x.width, b, t, ''), { ax, sg })); });
    }
    if (!ortho) { skipped.push(`「${rn}」的輪廓有斜邊，地板和天花樓板沒有畫`); return; }
    spRects(o).forEach(q => inner.push(spB('', q.x0, q.x1, q.y0, q.y1, 0, H)));
    const Qs = []; for (let i = 0; i < n; i++) { const j = (i - 1 + n) % n, a = [o[i][0] + nor[j][0] * T[j], o[i][1] + nor[j][1] * T[j]], b = [o[i][0] + nor[i][0] * T[i], o[i][1] + nor[i][1] * T[i]];
      if (Math.abs(spCross(dir[j], dir[i])) < 1e-6) { Qs.push(a); if (spLen(spSub(a, b)) > SP_EPS) Qs.push(b); } else Qs.push(Math.abs(dir[j][0]) > 0.5 ? [b[0], a[1]] : [a[0], b[1]]); }
    // 凹口或縫比兩倍牆厚還窄時，往外推出來的輪廓會自己打結；這時改用「室內 + 每道牆的腳印」拼出地板，重疊的後面會去掉
    const m = Qs.length, knot = Qs.some((p, i) => spLen(spSub(Qs[(i + 1) % m], p)) < SP_EPS) || Qs.some((p, i) => Qs.some((q, j) => j > i + 1 && !(i === 0 && j === m - 1) && spTouch(p, Qs[(i + 1) % m], q, Qs[(j + 1) % m])));
    const rc = (knot ? [...spRects(o), ...foot] : spRects(Qs)).filter(q => q.x1 - q.x0 > SP_EPS && q.y1 - q.y0 > SP_EPS);
    rc.forEach((q) => shell.push(spB(`${rn}・地板`, q.x0, q.x1, q.y0, q.y1, -SP_SLAB, 0)));
    rc.forEach((q) => shell.push(spB(`${rn}・天花樓板`, q.x0, q.x1, q.y0, q.y1, H, H + SP_SLAB)));
  });
  // 門窗挖穿所有疊在那裡的牆（相鄰房間共用的牆只要其中一間有寫）；牆與樓板不可長進任何房間的室內；互相重疊的只留一份
  if (shell.length * (voids.length + inner.length + 1) > 2e6) return { boxes: [], skipped: fin(), notes, center: [0, 0], error: '這份檔案太複雜（牆和門窗太多），這裡處理不了' };
  { const ws = shell.filter(b => b.ax); // 門窗洞往外一路挖穿疊在後面的平行牆：相鄰房間的牆厚不同、或圖面差了幾 mm，洞裡都不該留一片牆
    voids.forEach((v) => { const [lo, hi, ul, uh] = v.ax === 'x' ? ['x0', 'x1', 'y0', 'y1'] : ['y0', 'y1', 'x0', 'x1'], st = v.sg > 0 ? v[hi] : v[lo]; let d = st, ch = true;
      while (ch && Math.abs(d - st) <= 2000) { ch = false; for (const w of ws) { if (w.ax !== v.ax || w[uh] <= v[ul] + SP_EPS || w[ul] >= v[uh] - SP_EPS || w.z1 <= v.z0 + SP_EPS || w.z0 >= v.z1 - SP_EPS) continue;
        if (v.sg > 0 ? (w[lo] <= d + SP_EPS && w[hi] > d + SP_EPS) : (w[hi] >= d - SP_EPS && w[lo] < d - SP_EPS)) { d = v.sg > 0 ? w[hi] : w[lo]; ch = true; } } }
      if (v.sg > 0) v[hi] = d; else v[lo] = d; }); }
  for (const v of voids) shell = shell.flatMap(b => b.ax ? spCut(b, v) : [b]);
  for (const v of inner) shell = shell.flatMap(b => spCut(b, v));
  if (shell.length > 2000) return { boxes: [], skipped: fin(), notes, center: [0, 0], error: `會轉出 ${shell.length} 個以上的現場物件，超過上限 ${SP_MAX} 個` };
  { const keep = []; for (const b of shell) { let ps = [b]; for (const k of keep) ps = ps.flatMap(p => spCut(p, k)); keep.push(...ps); } shell = keep; }
  const KN = { beam: '樑', column: '柱', partition: '隔間' };
  const off = all.filter(r => !rooms.includes(r)); // 沒勾選的房間：裡面的樑柱隔間也不帶
  (doc.solids || []).forEach((c, k) => { if (off.some(r => spInPoly(r.outline, c.center[0], c.center[1])) && !rooms.some(r => spInPoly(r.outline, c.center[0], c.center[1]))) return; const nm = c.name || `${KN[c.kind] || '現場物件'} ${k + 1}`, rot = (((c.rotation || 0) % 180) + 180) % 180, q = Math.abs(rot - 90) < 0.01;
    if (rot > 0.01 && rot < 179.99 && !q) return skipped.push(`「${nm}」轉了 ${Math.round(c.rotation * 10) / 10}°（現場物件不能旋轉）`);
    const sx = q ? c.size[1] : c.size[0], sy = q ? c.size[0] : c.size[1], b = c.bottom ?? 0, home = rooms.find(r => spInPoly(r.outline, c.center[0], c.center[1])), t = c.height != null ? b + c.height : (home ? hOf(home) : topAll);
    if (t == null || t - b <= SP_EPS) return skipped.push(`「${nm}」沒有高度資料，也沒有房間淨高可以推算`);
    const bx = spB(nm, c.center[0] - sx / 2, c.center[0] + sx / 2, c.center[1] - sy / 2, c.center[1] + sy / 2, b, t); if (c.id != null && hidden.has(c.id)) bx.hide = 1; solidsOut.push(bx); });
  const r1 = (v) => Math.round(v * 10) / 10, out = [...shell, ...solidsOut].filter(b => r1(b.x1 - b.x0) > 0 && r1(b.y1 - b.y0) > 0 && r1(b.z1 - b.z0) > 0), cnt = {}, seq = {};
  out.forEach(b => cnt[b.name] = (cnt[b.name] || 0) + 1);
  const ps = rooms.length ? rooms.flatMap(r => r.outline) : out.flatMap(b => [[b.x0, b.y0], [b.x1, b.y1]]), xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
  const center = ps.length ? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] : [0, 0];
  if (out.length > SP_MAX) return { boxes: [], skipped: fin(), notes, center, error: `會轉出 ${out.length} 個現場物件，超過上限 ${SP_MAX} 個` };
  return { boxes: out.map(b => { const sfx = cnt[b.name] > 1 ? `-${seq[b.name] = (seq[b.name] || 0) + 1}` : ''; return { name: b.name.slice(0, 40 - sfx.length) + sfx, pos: [r1((b.x0 + b.x1) / 2), r1((b.z0 + b.z1) / 2), r1((b.y0 + b.y1) / 2)], size: [r1(b.x1 - b.x0), r1(b.z1 - b.z0), r1(b.y1 - b.y0)], ...(b.hide ? { hide: 1 } : {}) }; }), skipped: fin(), notes, center };
}
const SP_HEAD = () => ({ schema: 'interior-space', version: 0, units: 'mm', coordinateSystem: 'x-right-y-down-z-up' });
// 房間模擬器專案（schemaVersion 1–3）→ 交換格式
function spFromRoomSpace(p) {
  const notes = [], hidden = [], P = p.room.points.map(q => [q.x, q.y]), n = P.length;
  // 同一直線上的中間轉角拿掉（它整間只有一個牆厚，不會少資料），門窗才能用「edge + 從起點量的距離」表示
  const keep = P.map((b, i) => { const a = P[(i - 1 + n) % n], c = P[(i + 1) % n], u = spSub(b, a), v = spSub(c, b); return !(Math.abs(spCross(u, v)) <= 0.01 * Math.max(spLen(u), spLen(v)) && spDot(u, v) > 0); });
  const K = P.filter((_, i) => keep[i]), m = K.length, openings = [];
  (p.markers || []).forEach((mk) => { const si = p.room.points.findIndex(q => q.id === mk.wallStartId), ei = p.room.points.findIndex(q => q.id === mk.wallEndId); if (si < 0 || ei < 0 || si === ei) return notes.push(`「${mk.name}」找不到它所在的牆，沒有帶入`);
    const a = P[si], t = spSub(P[ei], a), tl = spLen(t) || 1; let e = -1;
    for (let k = 0; k < m; k++) { const A = K[k], B = K[(k + 1) % m], d = spSub(B, A); if (spOnSeg(a, A, B) && spLen(spSub(B, a)) > SP_EPS && spDot(d, t) > 0.999 * spLen(d) * tl) { e = k; break; } }
    if (e < 0) return notes.push(`「${mk.name}」找不到它所在的牆，沒有帶入`);
    openings.push({ id: mk.id, edge: e, type: mk.type === 'window' ? 'window' : 'door', offset: spLen(spSub(a, K[e])) + mk.offset, width: mk.width, name: mk.name }); });
  const solids = (p.elements || []).map((e) => { if (e.visible === false) hidden.push(e.id); return { id: e.id, kind: e.type, name: e.name, center: [e.x, e.y], size: [e.width, e.depth], rotation: e.rotation || 0, bottom: e.z, height: e.height }; });
  if (hidden.length) notes.push(`有 ${hidden.length} 個構件在房間模擬器裡是隱藏的，帶進來後一樣設成隱藏`);
  return { doc: { ...SP_HEAD(), name: p.name, source: { app: 'room-space' }, rooms: [{ id: p.id, name: p.name, outline: K, height: p.room.height, wallThickness: p.room.wallThickness, ...(openings.length ? { openings } : {}) }], ...(solids.length ? { solids } : {}) }, notes, hidden };
}
// 構作手機版平面圖（plan 物件）→ 交換格式
function spFromGouzuo(plan) {
  const notes = [], rooms = [], solids = []; let ri = 0, wi = 0;
  const pending = (r) => { if (!r.measure) return false; const v = r.measure.values; return r.measure.review === true || !Array.isArray(v) || v.length !== r.pts.length || v.some(x => !(spNum(x) && x >= 1)); };
  const opH = (op) => { const d = op.k === 'w' ? SP_OPEN.window : SP_OPEN.door, known = op.k === 'w' ? (spNum(op.sill) && spNum(op.h)) : spNum(op.h); return { b: op.k === 'w' ? (spNum(op.sill) ? op.sill : d.bottom) : 0, h: spNum(op.h) ? op.h : d.height, known }; };
  (plan.rooms || []).forEach((r) => {
    const wall = r.kind === 'wall' && !r.closed, nm = (r.name || '').trim() || (wall ? `隔間牆 ${++wi}` : `房間 ${++ri}`);
    if (wall) { const sg = r.side === 'r' ? 1 : -1, mid = r.side !== 'l' && r.side !== 'r', ns = r.pts.length - 1; let guess = 0;
      const U = []; for (let i = 0; i < ns; i++) { const d = spSub(r.pts[i + 1], r.pts[i]), L = spLen(d) || 1; U.push({ L: spLen(d), u: [d[0] / L, d[1] / L] }); }
      for (let i = 0; i < ns; i++) { const t = r.t[i] || 0, { L, u } = U[i]; if (t <= 0 || L < 1) continue; const o = [sg * u[1], -sg * u[0]], st = mid ? -t / 2 : 0;
        const e0 = i > 0 && mid ? (r.t[i - 1] || 0) / 2 : 0, e1 = i < ns - 1 ? (mid ? (r.t[i + 1] || 0) / 2 : (spCross(u, U[i + 1].u) * sg > 1e-6 ? (r.t[i + 1] || 0) : 0)) : 0;
        const piece = (u0, u1, bottom, height) => { if (u1 - u0 <= SP_EPS) return; const c = (u0 + u1) / 2; solids.push({ kind: 'partition', name: nm, center: [r.pts[i][0] + u[0] * c + o[0] * (st + t / 2), r.pts[i][1] + u[1] * c + o[1] * (st + t / 2)], size: [u1 - u0, t], rotation: ((Math.atan2(u[1], u[0]) * 180 / Math.PI) % 360 + 360) % 360, ...(bottom ? { bottom } : {}), ...(height != null ? { height } : {}) }); };
        const ops = (r.ops || []).filter(op => op.e === i).sort((a, b) => a.at - b.at); let cur = -e0;
        ops.forEach((op) => { const a0 = Math.max(0, op.at), a1 = Math.min(L, op.at + op.w), q = opH(op); if (a1 - a0 <= SP_EPS || a0 < cur - SP_EPS) return; if (!q.known) guess++;
          piece(cur, a0); if (q.b > SP_EPS) piece(a0, a1, 0, q.b); piece(a0, a1, q.b + q.h); cur = a1; });
        piece(cur, L + e1); }
      if (guess) notes.push(`「${nm}」上有 ${guess} 個門窗沒有完整的高度資料，用預設值（門高 2100；窗台 900、窗高 1200）`);
      return; }
    if (!r.closed) return notes.push(`「${nm}」還沒有圍起來，沒有帶入`);
    if (pending(r)) return notes.push(`「${nm}」的尺寸還沒填完或還在核對，沒有帶入`);
    const n = r.pts.length, t0 = r.t[0], walls = []; r.t.forEach((t, i) => { if (t !== t0) walls.push({ edge: i, thickness: t }); });
    const openings = (r.ops || []).filter(op => op.e < n).map((op) => ({ id: `op-${op.id}`, edge: op.e, type: op.k === 'w' ? 'window' : op.dt === 'open' ? 'opening' : 'door', offset: op.at, width: op.w, ...(op.k === 'w' ? { ...(spNum(op.sill) ? { bottom: op.sill } : {}), ...(spNum(op.h) ? { height: op.h } : {}) } : (spNum(op.h) ? { bottom: 0, height: op.h } : {})) }));
    rooms.push({ id: `room-${r.id}`, name: nm, outline: r.pts.map(q => [q[0], q[1]]), wallThickness: t0, ...(walls.length ? { walls } : {}), ...(openings.length ? { openings } : {}) });
  });
  return { doc: { ...SP_HEAD(), name: '構作平面圖', source: { app: 'gouzuo' }, rooms, ...(solids.length ? { solids } : {}) }, notes, hidden: [] };
}
// 天花板鋪板專案（config.room）→ 交換格式；holes=true 才把不鋪區域當成到天花的柱帶入
function spFromCeiling(room, holes) {
  const outline = Array.isArray(room.points) ? room.points.map(q => [q.x, q.y]) : [[0, 0], [room.width, 0], [room.width, room.depth], [0, room.depth]];
  const solids = holes ? (room.holes || []).map((h, i) => ({ kind: 'other', name: `不鋪區域 ${i + 1}`, center: [h.x + h.width / 2, h.y + h.depth / 2], size: [h.width, h.depth] })) : [];
  return { doc: { ...SP_HEAD(), name: '天花板鋪板的房間', source: { app: 'ceiling-layout' }, rooms: [{ name: '房間', outline }], ...(solids.length ? { solids } : {}) }, notes: ['天花板鋪板的專案只有平面輪廓，沒有牆厚、門窗和高度'], hidden: [] };
}
// 讀一段文字：認出是哪種檔案。回傳 { error } 或 { kind, label, holes, make(opt) → { doc, notes, hidden } }
function spLoad(text) {
  let j; try { j = JSON.parse(text); } catch { return { error: '這段文字不是完整的 JSON，可能少貼了開頭或結尾' }; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return { error: '內容不是一份室內空間資料' };
  const wrap = (kind, label, fn, holes = 0) => ({ kind, label, holes, make: (opt = {}) => { try { return fn(opt); } catch (e) { return { failed: `${label}的檔案內容不完整，讀不出來` }; } } });
  if (j.schema === 'interior-space') return wrap('space', '室內空間交換格式', () => ({ doc: j, notes: [], hidden: [] }));
  if (j.app === 'ceiling-layout') { if (!j.config || j.config.room == null) return { error: '這份天花板鋪板專案是空白的，裡面沒有房間' }; const hs = Array.isArray(j.config.room.holes) ? j.config.room.holes.length : 0; return wrap('ceiling', '天花板鋪板', (opt) => spFromCeiling(j.config.room, !!opt.holes), hs); }
  if (j.app === 'gouzuo') { if (j.kind !== 'plan' || !j.plan || !Array.isArray(j.plan.rooms)) return { error: '這是構作的檔案，但裡面沒有平面圖' }; return wrap('gouzuo', '構作平面圖', () => spFromGouzuo(j.plan)); }
  if (j.v === 1 && Array.isArray(j.rooms) && j.rooms.every(r => r && Array.isArray(r.pts))) return wrap('gouzuo', '構作平面圖', () => spFromGouzuo(j));
  if ([1, 2, 3].includes(j.schemaVersion) && j.units === 'mm' && j.room && Array.isArray(j.room.points)) return wrap('room-space', '房間模擬器', () => spFromRoomSpace(j));
  if (Array.isArray(j.rawMaterials) || Array.isArray(j.assemblyItems)) return { error: '這是工項的檔案，不是室內空間。要匯入工項請用上方「檔案」選單' };
  return { error: '認不出這是哪一種檔案。可以匯入的有：室內空間交換格式、房間模擬器、構作平面圖、天花板鋪板的專案檔' };
}
// 87) 匯入室內空間：選檔或貼文字 → 預覽（會加入幾個、略過什麼、哪些是預設值）→ 取代上一次匯入的現場物件。自己加的現場物件不動。
let spSt = null;
function spOpenImport() {
  spSt = null;
  openModal({ title: '匯入室內空間', confirmText: '匯入', onConfirm: spApply, bodyHtml: `<div class="sp-wrap"><p class="sp-hint">把其他工具畫好的房間帶進來當現場環境。可以用房間模擬器、構作手機版平面圖、天花板鋪板匯出的專案檔，或「室內空間交換格式」的檔案。</p>
  <div class="sp-src"><button type="button" class="btn btn-sm" id="m-sp-pick">選擇檔案…</button><span class="sp-fn" id="m-sp-fn">或把檔案內容貼在下面</span></div>
  <textarea class="input" id="m-sp-text" rows="3" spellcheck="false" placeholder="貼上檔案內容（以 { 開頭的那一整段文字）" aria-label="檔案內容"></textarea><input type="file" id="m-sp-file" accept=".json,application/json,text/plain" style="display:none" tabindex="-1">
  <div id="m-sp-opts"></div><div id="m-sp-prev" aria-live="polite"></div></div>` });
  const ta = document.getElementById('m-sp-text'), fi = document.getElementById('m-sp-file'), fn = document.getElementById('m-sp-fn'), opts = document.getElementById('m-sp-opts'); let tm;
  document.getElementById('m-sp-pick').onclick = () => fi.click();
  fi.onchange = () => { const f = fi.files[0]; fi.value = ''; if (!f) return; if (f.size > 5e6) { fn.textContent = '這個檔案太大了（超過 5 MB），不像是房間的專案檔'; return; }
    const rd = new FileReader(); rd.onload = () => { ta.value = String(rd.result || ''); fn.textContent = f.name; spSource(); }; rd.onerror = () => { fn.textContent = '這個檔案讀不出來'; }; rd.readAsText(f); };
  ta.oninput = () => { fn.textContent = '或把檔案內容貼在下面'; clearTimeout(tm); tm = setTimeout(spSource, 250); };
  opts.addEventListener('input', spCalc); opts.addEventListener('change', spCalc);
  spSource();
}
function spSource() {
  const ta = document.getElementById('m-sp-text'), opts = document.getElementById('m-sp-opts'); if (!ta || !opts) return; const txt = ta.value.trim();
  if (!txt) { spSt = null; opts.innerHTML = ''; return spCalc(); }
  let ld; try { ld = txt.length > 5e6 ? { error: '貼上的內容太大了（超過 5 MB），不像是房間的專案檔' } : spLoad(txt); } catch { ld = { error: '這份檔案的內容有問題，讀不了' }; }
  spSt = { ld, txt, res: null }; if (ld.error) { opts.innerHTML = ''; return spCalc(); }
  let base; try { base = ld.make({ holes: false }); } catch { base = { failed: '這份檔案的內容有問題，讀不了' }; }
  const doc = base.doc, rooms = doc && Array.isArray(doc.rooms) ? doc.rooms.filter(r => r && typeof r === 'object') : [], needH = rooms.some(r => r.height == null) || (!rooms.length && !!doc && Array.isArray(doc.solids) && doc.solids.some(c => c && typeof c === 'object' && c.height == null));
  opts.innerHTML = `<div class="sp-kind">來源：<b>${esc(ld.label)}</b>${doc && typeof doc.name === 'string' && doc.name && ld.kind !== 'ceiling' && ld.kind !== 'gouzuo' ? `「${esc(doc.name.slice(0, 40))}」` : ''}</div>`
    + (rooms.length > 1 ? `<div class="field"><label>要帶入的房間</label><div class="sp-rooms">${rooms.map((r, i) => `<label class="sp-ck"><input type="checkbox" data-sp-room="${i}" checked> ${esc(String(r.name || '房間 ' + (i + 1)).slice(0, 40))}</label>`).join('')}</div></div>` : '')
    + (needH ? `<div class="field"><label for="m-sp-h">淨高：地板到樓板底（mm）<span class="sp-req">檔案裡沒有，請填</span></label><input class="input num" id="m-sp-h" type="number" min="100" max="100000" step="10" placeholder="例如 2600"></div>` : '')
    + (ld.holes ? `<label class="sp-ck"><input type="checkbox" id="m-sp-holes"> 把 ${ld.holes} 個不鋪區域當成到天花的柱一起帶入</label>` : '')
    + `<div class="field"><label for="m-sp-pos">放在哪裡</label><select class="input" id="m-sp-pos"><option value="c">房間中心對到目前結構的中心</option><option value="f">照檔案裡的座標</option></select></div>
    <div class="sp-xy"><label class="site-num" title="正數往右（X+），負數往左"><span>再往右移</span><input class="input num" id="m-sp-dx" type="number" step="10" value="0"></label><label class="site-num" title="正數往前（Z+），負數往後"><span>再往前移</span><input class="input num" id="m-sp-dz" type="number" step="10" value="0"></label></div>`;
  spCalc();
}
function spCalc() {
  const prev = document.getElementById('m-sp-prev'), okBtn = document.getElementById('modal-ok'); if (!prev || !okBtn) return;
  const set = (html, ok) => { prev.innerHTML = html; okBtn.disabled = !ok; }, msg = (cls, html) => `<div class="sp-msg ${cls}">${html}</div>`;
  const list = (t, a, cls) => a.length ? msg(cls, `<b>${t}</b><ul>${a.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}${a.length > 12 ? `<li>…還有 ${a.length - 12} 項</li>` : ''}</ul>`) : '';
  if (!spSt) return set('', false); spSt.res = null;
  const ld = spSt.ld; if (ld.error) return set(msg('err', esc(ld.error)), false);
  try {
  const m = ld.make({ holes: !!document.getElementById('m-sp-holes')?.checked }); if (m.failed) return set(msg('err', esc(m.failed)), false);
  const errs = spValidate(m.doc); if (errs.length) return set(list('這份檔案有問題，沒辦法匯入：', errs, 'err'), false);
  const cks = [...document.querySelectorAll('#m-sp-opts [data-sp-room]')], rooms = cks.length ? cks.filter(c => c.checked).map(c => Number(c.dataset.spRoom)) : null;
  if (rooms && !rooms.length && !(m.doc.solids || []).length) return set(msg('warn', '請至少勾選一個房間。'), false);
  const h = Number(document.getElementById('m-sp-h')?.value), res = spToBoxes(m.doc, { height: h >= 100 && h <= 100000 ? h : 0, rooms, hidden: m.hidden });
  const item = getCurrentItem(), mine = (item.site || []).filter(x => !x.imp).length, old = (item.site || []).length - mine, tips = list('提醒', [...m.notes, ...res.notes], 'note'), skip = list('略過（這裡畫不出來）', res.skipped, 'warn');
  if (res.needHeight) return set(msg('warn', document.getElementById('m-sp-h') ? '請先填淨高（100 到 100000 之間），才算得出牆和樓板。' : '請至少勾選一個房間（樑、柱、隔間的高度要靠房間的淨高決定）。') + list('提醒', m.notes, 'note'), false);
  if (res.error) return set(msg('err', esc(res.error) + (cks.length ? '。可以少勾幾個房間再試。' : '。')) + skip, false);
  const n = res.boxes.length; if (!n) return set(msg('warn', '這份檔案裡沒有可以帶入的東西。') + skip + tips, false);
  if (mine + n > 300) return set(msg('err', `會加入 ${n} 個現場物件，加上這個工項裡你自己加的 ${mine} 個，超過上限 300 個。${cks.length ? '請少勾幾個房間，或' : '請'}先移除一些現場物件。`), false);
  spSt.res = res;
  set(msg('ok', `會加入 <b>${n}</b> 個現場物件${old ? `，並取代上一次匯入的 ${old} 個` : ''}。${mine ? `你自己加的 ${mine} 個不會動。` : ''}匯入後可以復原。`) + skip + tips, true);
  } catch (e) { console.error(e); spSt.res = null; set(msg('err', '這份檔案的內容有問題，讀不了。'), false); }
}
function spApply() {
  const ta = document.getElementById('m-sp-text'); if (ta && ta.value.trim() !== (spSt ? spSt.txt : '')) { spSource(); return false; } // 剛貼上還沒算完就按匯入：先照畫面上的內容重算，讓使用者看過預覽再按一次
  spCalc(); const res = spSt && spSt.res; if (!res) return false;
  const item = getCurrentItem(), d = siteDefaults(item), ctr = document.getElementById('m-sp-pos').value === 'c', num = (id) => { const v = Number(document.getElementById(id).value); return Number.isFinite(v) ? Math.max(-100000, Math.min(100000, v)) : 0; };
  const ox = Math.round((ctr ? d.cx - res.center[0] : 0) + num('m-sp-dx')), oz = Math.round((ctr ? d.cz - res.center[1] : 0) + num('m-sp-dz'));
  siteChanged('匯入室內空間', (it) => { it.site = it.site.filter(x => !x.imp).concat(res.boxes.map(b => ({ id: uid('site'), name: b.name, pos: [b.pos[0] + ox, b.pos[1], b.pos[2] + oz], size: [...b.size], imp: 1, ...(b.hide ? { hide: 1 } : {}) }))); });
  try { siteFrame(); } catch {} showToast(`已匯入 ${res.boxes.length} 個現場物件${res.skipped.length ? `，略過 ${res.skipped.length} 項` : ''}`); spSt = null; return true;
}
const sitePill = document.createElement('div'); sitePill.id = 'site-pill'; sitePill.innerHTML = `<button type="button" id="btn-site" title="加入 RC 樓板、牆、柱或整個房間當作施工位置的參考。不算料、不佔步驟">現場環境</button>`; document.getElementById('edit-pills').appendChild(sitePill);
const sitePanel = document.createElement('div'); sitePanel.id = 'site-panel'; editCanvasWrap.appendChild(sitePanel);
['pointerdown', 'pointerup', 'dblclick', 'wheel', 'contextmenu', 'keydown'].forEach(t => sitePanel.addEventListener(t, (e) => e.stopPropagation()));
function renderSitePanel() {
  const item = getCurrentItem(), list = item.site || [], d = siteDefaults(item), ri = roomIn || roomRead(item) || { w: Math.max(3600, r100(d.sx + 1200)), d: Math.max(3000, r100(d.sz + 1200)), h: 2600, on: ['floor', 'ceil', 'back', 'left'] };
  const num = (id, k, v, t) => `<label class="site-num" title="${t}"><span>${k}</span><input class="input num" type="number" step="10" data-site-id="${esc(id)}" data-site-k="${k}" value="${Math.round(v * 10) / 10}"></label>`;
  sitePanel.innerHTML = `<div class="site-head"><div><strong>現場環境</strong><span>不算料、不佔步驟，只當施工位置的參考與支撐。沒需要就留空。</span></div><button type="button" class="btn btn-sm btn-ghost" data-site-act="close" aria-label="關閉">${ic('close')}</button></div>
  <div class="site-sec"><div class="site-sec-t">建立房間（淨尺寸 mm）</div><div class="site-room"><label class="site-num"><span>寬</span><input class="input num" id="site-rw" type="number" step="100" value="${ri.w}"></label><label class="site-num"><span>深</span><input class="input num" id="site-rd" type="number" step="100" value="${ri.d}"></label><label class="site-num"><span>高</span><input class="input num" id="site-rh" type="number" step="50" value="${ri.h}"></label></div>
  <div class="site-chips">${[['floor', '地板'], ['ceil', '天花樓板'], ['back', '後牆'], ['left', '左牆'], ['right', '右牆'], ['front', '前牆']].map(([k, n]) => `<button type="button" class="site-chip ${ri.on.includes(k) ? 'on' : ''}" data-room="${k}">${n}</button>`).join('')}</div><button type="button" class="btn btn-sm btn-primary" data-site-act="room">${list.some(x => x.room) ? '重建房間' : '建立房間'}</button></div>
  <div class="site-sec"><div class="site-sec-t">或單獨加入</div><div class="site-add">${[['slab', 'RC 樓板'], ['wall', 'RC 牆'], ['floor', 'RC 地板'], ['beam', 'RC 樑'], ['col', 'RC 柱']].map(([k, n]) => `<button type="button" class="btn btn-sm" data-site-add="${k}">＋ ${n}</button>`).join('')}</div></div>
  <div class="site-sec site-imp"><div class="site-sec-t">從其他工具帶入</div><button type="button" class="btn btn-sm" data-site-act="import" title="房間模擬器、構作平面圖、天花板鋪板畫好的房間，可以直接帶進來">匯入室內空間…</button></div>
  ${list.length ? `<div class="site-sec"><div class="site-sec-t">已加入 <span class="num">${list.length}</span> 個<button type="button" class="site-link" data-site-act="toggle">${siteVisible ? '全部暫時隱藏' : '全部顯示'}</button>${list.some(x => x.imp) ? '<button type="button" class="site-link" data-site-act="clear-imp">移除匯入的</button>' : ''}<button type="button" class="site-link danger" data-site-act="clear">全部移除</button></div><div class="site-list">${list.map(x => `<div class="site-row ${x.hide ? 'off' : ''}"><div class="site-row-top"><input class="input" data-site-id="${esc(x.id)}" data-site-k="name" value="${esc(x.name)}" aria-label="名稱">${x.imp ? '<span class="site-tag" title="從其他工具匯入的，重新匯入時會被換掉">匯入</span>' : ''}<button type="button" class="btn btn-sm btn-ghost" data-site-hide="${esc(x.id)}" title="${x.hide ? '顯示' : '隱藏（仍算作支撐）'}">${ic(x.hide ? 'eyeOff' : 'eye')}</button><button type="button" class="btn btn-sm btn-ghost" data-site-del="${esc(x.id)}" title="移除">${ic('trash')}</button></div>${siteFitHtml(item, x)}<div class="site-nums">${num(x.id, '寬', x.size[0], 'X 方向尺寸')}${num(x.id, '高', x.size[1], 'Y 方向尺寸（厚度或高度）')}${num(x.id, '深', x.size[2], 'Z 方向尺寸')}${num(x.id, 'X', x.pos[0], '中心 X')}${num(x.id, '底高', x.pos[1] - x.size[1] / 2, '底面離地高度')}${num(x.id, 'Z', x.pos[2], '中心 Z')}</div></div>`).join('')}</div></div>` : ''}`;
}
function syncSite(s3) {
  const item = getCurrentItem(), n = (item?.site || []).length, btn = document.getElementById('btn-site'); sitePill.style.display = s3 ? 'flex' : 'none'; btn.textContent = n ? `現場環境 · ${n}` : '現場環境'; btn.classList.toggle('on', siteOpen);
  if (!s3) siteOpen = false; sitePanel.classList.toggle('open', siteOpen && s3); editCanvasWrap.classList.toggle('site-open', siteOpen && s3);
  const sig = siteOpen ? `${item.id}|${(item.site || []).map(x => x.id + (x.hide ? 'h' : '') + (x.fit || '')).join(',')}|${siteVisible}` : ''; if (siteOpen && sig !== siteSig) { siteSig = sig; renderSitePanel(); }
}
document.getElementById('btn-site').onclick = () => { siteOpen = !siteOpen; siteSig = ''; if (siteOpen) roomIn = null; syncSite(appState.viewMode === 'edit' && appState.editStep === 3); };
sitePanel.addEventListener('click', (e) => {
  const t = e.target, q = (sel) => t.closest(sel); let b;
  if ((b = q('[data-room]'))) return b.classList.toggle('on');
  if ((b = q('[data-site-add]'))) return addSiteObject(b.dataset.siteAdd);
  if ((b = q('[data-site-del]'))) return siteChanged('移除現場物件', (it) => { it.site = it.site.filter(x => x.id !== b.dataset.siteDel); });
  if ((b = q('[data-site-hide]'))) return siteChanged('顯示／隱藏現場物件', (it) => { const x = it.site.find(y => y.id === b.dataset.siteHide); if (x) { if (x.hide) delete x.hide; else x.hide = 1; } });
  if ((b = q('[data-site-act]'))) { const a = b.dataset.siteAct;
    if (a === 'close') { siteOpen = false; syncSite(true); } else if (a === 'room') buildRoom(); else if (a === 'import') spOpenImport();
    else if (a === 'clear-imp') openConfirmModal('移除匯入的現場物件', '會移除從其他工具匯入的現場物件。你自己加的現場物件、工項的料與步驟都不受影響。', () => siteChanged('移除匯入的現場物件', (it) => { it.site = it.site.filter(x => !x.imp); })); else if (a === 'toggle') { siteVisible = !siteVisible; siteSig = ''; renderAll(false); }
    else if (a === 'clear') openConfirmModal('移除全部現場物件', '會移除這個工項的所有現場環境物件，回到自由空間。工項本身的料與步驟不受影響。', () => siteChanged('移除全部現場物件', (it) => { it.site = []; })); }
});
sitePanel.addEventListener('change', (e) => {
  const el = e.target.closest('[data-site-id]'); if (!el) return; const item = getCurrentItem(), x = (item.site || []).find(y => y.id === el.dataset.siteId), k = el.dataset.siteK; if (!x) return;
  pushUndoSnapshot('調整現場物件');
  if (k === 'name') x.name = el.value.trim().slice(0, 40) || '現場物件';
  else { const v = Number(el.value); if (!Number.isFinite(v)) return; const bottom = x.pos[1] - x.size[1] / 2; if (x.fit && k !== '高') delete x.fit;
    if (k === '寬') x.size[0] = Math.max(10, v); else if (k === '深') x.size[2] = Math.max(10, v); else if (k === '高') { x.size[1] = Math.max(10, v); x.pos[1] = bottom + x.size[1] / 2; }
    else if (k === 'X') x.pos[0] = v; else if (k === 'Z') x.pos[2] = v; else if (k === '底高') x.pos[1] = v + x.size[1] / 2; const fits = item.site.filter(y => y.fit && y !== x); if (fits.length) { fits.forEach(y => siteFit(item, y, y.fit, true)); siteSig = ''; queueMicrotask(() => syncSite(true)); } } // 牆改了，對齊牆的樑柱跟著更新
  saveLibraryToStorage(); buildEditScene(false); refreshFlowNodeContents();
});

// 37) 材料來源約束：後面步驟用到的東西一定來自前面步驟。需求往前傳——施工用了幾支，加工件就至少幾支；裁切要幾支原料，備料就至少幾支；板材構件也一律登記在步驟 1
var supplyBusy = false, supplyPending = null;
function stockFits(l, st) { const a = [l.w, l.h, l.d].sort((x, y) => x - y), b = [st.w, st.h, st.d].sort((x, y) => x - y); return a.every((v, i) => v <= b[i] + 0.01); }
function stockSame(x, l) { const base = (n) => String(n || '').replace(/\s*#\d+$/, ''); return x.w === l.w && x.h === l.h && x.d === l.d && (base(x.name) === base(l.name) || x.color === l.color); }
function stockUsed(item, id) { return item.extraLayers.filter(l => l.stockId === id).length; }
function stockTotal(item) { return (item.stock || []).reduce((n, x) => n + x.qty, 0); }
function reconcileSupply(item) {
  const msgs = []; if (!item || !Array.isArray(item.rawMaterials)) return msgs; if (!Array.isArray(item.stock)) item.stock = [];
  repairRefs(item.rawMaterials, item.cutRequests, item.assemblyItems, msgs); if (typeof applyModRules === 'function') applyModRules(item, msgs);
  const cutMap = new Map(item.cutRequests.map(c => [c.id, c])), rawMap = new Map(item.rawMaterials.map(r => [r.id, r])), cutName = (c) => c.name || `${c.targetLength}mm 加工件`;
  const n0 = item.assemblyItems.length; item.assemblyItems = item.assemblyItems.filter(p => cutMap.has(p.cutReqId)); if (item.assemblyItems.length < n0) msgs.push(`移除 ${n0 - item.assemblyItems.length} 支找不到加工來源的料`);
  const used = new Map(); item.assemblyItems.forEach(p => { used.set(p.cutReqId, (used.get(p.cutReqId) || 0) + 1); const c = cutMap.get(p.cutReqId), r = rawMap.get(c.rawId); p.length = c.targetLength; if (r) { p.w = r.w; p.h = r.h; } });
  item.cutRequests.forEach(c => { const u = used.get(c.id) || 0; if (u > c.qty) { supOwn(c); c.qty = u; msgs.push(`加工件「${cutName(c)}」調整為 ${u} 支（施工步驟已用 ${u} 支）`); } supFollow(c, u, 0); });
  item.cutRequests = item.cutRequests.filter(c => c.qty > 0);
  syncSticks(item);
  computeCuttingPlan(item).results.forEach(({ raw, bins }) => { if (bins.length > raw.qty) { supOwn(raw); raw.qty = bins.length; msgs.push(`原料「${raw.name}」備料調整為 ${bins.length} 支（裁切計畫需要 ${bins.length} 支）`); } const q0 = raw.qty; if (supFollow(raw, bins.length, 1)) msgs.push(`步驟 1 備料已跟著減少：「${raw.name}」${q0} → ${raw.qty} 支`); });
  item.extraLayers.forEach(l => {
    let st = item.stock.find(x => x.id === l.stockId); if (st && !stockFits(l, st)) st = null;
    if (!st) st = item.stock.find(x => stockSame(x, l));
    if (!st) { st = { id: uid('stk'), name: String(l.name || '構件').replace(/\s*#\d+$/, ''), w: l.w, h: l.h, d: l.d, color: l.color, opacity: l.opacity ?? 0.9, qty: 0, auto: 1 }; item.stock.push(st); msgs.push(`步驟 1 備料新增「${st.name}」`); }
    l.stockId = st.id;
  });
  item.stock = item.stock.filter(st => { const u = stockUsed(item, st.id); if (st.auto) { if (!u) return false; st.qty = u; return true; } if (u > st.qty) { supOwn(st); st.qty = u; msgs.push(`「${st.name}」備料調整為 ${u} 件（施工步驟已用 ${u} 件）`); } const q0 = st.qty; if (supFollow(st, u, 1)) msgs.push(`步驟 1 備料已跟著減少：「${st.name}」${q0} → ${st.qty} 件`); return true; });
  return msgs;
}
function supplyGuard(fromRender) {
  if (supplyBusy) return; migrate6mm(); const item = appState.library.find(i => i.id === appState.activeItemId) || appState.library[0]; if (!item) return;
  const fresh = !Array.isArray(item.stock) || !Array.isArray(item.sticks); supplyBusy = true; let msgs = []; try { msgs = reconcileSupply(item); if (fromRender && (msgs.length || fresh)) saveLibraryToStorage(); } finally { supplyBusy = false; }
  if (!msgs.length || (fresh && !msgs.some(m => m.startsWith('已補建')))) return;
  const first = !supplyPending; supplyPending = (supplyPending || []).concat(msgs); if (!first) return;
  setTimeout(() => { const all = supplyPending; supplyPending = null; if (!fromRender) renderAll(false); showToast(all.length === 1 ? all[0] : `${all[0]}（另有 ${all.length - 1} 項一起調整）`); }, 0);
}
function addStockBoards(targetGroup, item, zStart) {
  let z = zStart + 80; (item.stock || []).forEach(st => { if (!st.qty) return; const L = Math.max(st.w, st.d), Wd = Math.min(st.w, st.d), show = Math.min(st.qty, 24);
    for (let i = 0; i < show; i++) { const m = createBoxMesh(L, st.h, Wd, st.color, st.opacity ?? 0.9, 0x475569); m.position.set(0, st.h / 2 + i * (st.h + 3), z + Wd / 2); targetGroup.add(m); } z += Wd + 160; });
}
function stockHint(item, cl) { const st = (item.stock || []).find(x => stockSame(x, cl)); return `<span class="stock-hint">${st ? `備料 ${st.qty} 件 · 已用 ${stockUsed(item, st.id)}` : '尚未備料，放入時自動登記'}</span>`; }
function stockCardHtml(item) {
  const list = item.stock || [];
  return `<div class="card-box"><div class="card-title"><span>板材與構件備料 (<span class="num">${list.length}</span>)</span><button class="btn btn-sm" data-stock-act="add">${ic('plus')}新增</button></div><div class="row-sub" style="margin-bottom:8px;line-height:1.55;">步驟 3 放入的板材、填充材都從這裡來。施工時不夠會自動補到這裡。</div><div class="item-list">${list.map(st => { const u = stockUsed(item, st.id); return `<div class="row-card-col"><input class="input" value="${esc(st.name)}" data-stock-id="${esc(st.id)}" data-stock-k="name" aria-label="備料名稱" /><div class="form-grid-3"><div class="field"><label>寬 W</label><input class="input num" type="number" value="${st.w}" data-stock-id="${esc(st.id)}" data-stock-k="w" /></div><div class="field"><label>厚 H</label><input class="input num" type="number" value="${st.h}" data-stock-id="${esc(st.id)}" data-stock-k="h" /></div><div class="field"><label>深 D</label><input class="input num" type="number" value="${st.d}" data-stock-id="${esc(st.id)}" data-stock-k="d" /></div></div><div class="qty-bar"><div class="qty-stepper"><button class="btn btn-icon" data-stock-adj="-1" data-stock-id="${esc(st.id)}" aria-label="減少數量">－</button><input class="input num" type="number" min="${Math.max(1, u)}" value="${st.qty}" style="width:62px;text-align:center;" data-stock-id="${esc(st.id)}" data-stock-k="qty" aria-label="備料數量" /><button class="btn btn-icon" data-stock-adj="1" data-stock-id="${esc(st.id)}" aria-label="增加數量">＋</button></div><span class="row-sub num">已用 ${u} 件</span><button class="btn btn-sm btn-danger" data-stock-del="${esc(st.id)}">${ic('trash')}刪除</button></div></div>`; }).join('') || '<div class="row-sub">尚未備料。可在這裡新增，或直接到步驟 3 放入構件。</div>'}</div></div>`;
}
function stockEdit(id, label, fn) { const item = getCurrentItem(), st = (item.stock || []).find(x => x.id === id); if (!st) return; pushUndoSnapshot(label); const r = fn(st, item); delete st.auto; saveLibraryToStorage(); renderAll(false); if (typeof r === 'string') showToast(r, 'warning'); }
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('[data-stock-act],[data-stock-adj],[data-stock-del]'); if (!t || !t.closest('#sidebar')) return; const item = getCurrentItem();
  if (t.dataset.stockAct === 'add') { pushUndoSnapshot('新增板材備料'); if (!Array.isArray(item.stock)) item.stock = []; item.stock.push({ id: uid('stk'), name: '新板材', w: 1220, h: 6, d: 2440, color: '#e5e7eb', opacity: 0.9, qty: 1 }); saveLibraryToStorage(); renderAll(false); }
  else if (t.dataset.stockAdj) stockEdit(t.dataset.stockId, '調整備料數量', (st, it) => { const u = stockUsed(it, st.id), v = st.qty + Number(t.dataset.stockAdj); if (v < Math.max(1, u)) return u ? `施工步驟已用 ${u} 件，不能少於這個數量` : '備料最少 1 件'; st.qty = v; });
  else if (t.dataset.stockDel) { const st = (item.stock || []).find(x => x.id === t.dataset.stockDel); if (!st) return; const u = stockUsed(item, st.id), go = () => { pushUndoSnapshot(`刪除備料「${st.name}」`); item.extraLayers = item.extraLayers.filter(l => l.stockId !== st.id); item.stock = item.stock.filter(x => x.id !== st.id); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); };
    u ? openConfirmModal('刪除備料', `刪除「${st.name}」會連帶移除施工步驟中已放入的 ${u} 件，確定要刪除嗎？`, go) : go(); }
});
document.addEventListener('change', (e) => {
  const el = e.target.closest?.('[data-stock-k]'); if (!el || !el.closest('#sidebar')) return; const k = el.dataset.stockK;
  stockEdit(el.dataset.stockId, '修改備料', (st, it) => {
    if (k === 'name') { st.name = el.value.trim().slice(0, 40) || st.name; return; }
    const v = Number(el.value); if (!Number.isFinite(v) || v <= 0) return '請輸入大於 0 的數字';
    if (k === 'qty') { const u = stockUsed(it, st.id), q = Math.round(v); if (q < Math.max(1, u)) { st.qty = Math.max(1, u); return u ? `施工步驟已用 ${u} 件，不能少於這個數量` : '備料最少 1 件'; } st.qty = q; return; }
    const next = { ...st, [k]: v }, bad = it.extraLayers.filter(l => l.stockId === st.id && !stockFits(l, next)).length; if (bad) return `施工步驟有 ${bad} 件比這個尺寸大，請先調整它們再改備料尺寸`; st[k] = v;
  });
});

// 38) 固定點種類（選用）：不登記數量，只在需要時標明是釘子、螺絲還是別的
var fixTypeCur = '';
function fixTypeOf(item, f) { return (item.fixTypes || []).find(t => t.id === f.typeId) || null; }
function fixColor(item, f) { return fixTypeOf(item, f)?.color || '#ef4444'; }
function fixEmissive(item, f) { return fixTypeOf(item, f)?.color || '#991b1b'; }
function fixTypeProps(item) { const t = (item.fixTypes || []).find(x => x.id === fixTypeCur); return t ? { typeId: t.id, label: t.name } : {}; }
function fixTypeOptions(item, cur) { return `<option value="">不指定種類</option>${(item.fixTypes || []).map(t => `<option value="${esc(t.id)}" ${t.id === cur ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option value="__manage">管理種類…</option>`; }
const fixTypePill = document.createElement('div'); fixTypePill.id = 'fixtype-pill'; fixTypePill.innerHTML = `<span>種類</span><select aria-label="接下來放的固定點種類"></select>`; document.getElementById('edit-pills').appendChild(fixTypePill);
function syncFixType(s3) {
  const on = s3 && appState.assemblyTool === 'fastener'; fixTypePill.style.display = on ? 'flex' : 'none'; if (!on) return; const item = getCurrentItem();
  if (!(item.fixTypes || []).some(t => t.id === fixTypeCur)) fixTypeCur = ''; fixTypePill.querySelector('select').innerHTML = fixTypeOptions(item, fixTypeCur);
}
fixTypePill.querySelector('select').addEventListener('change', (e) => { if (e.target.value === '__manage') { e.target.value = fixTypeCur; return openFixTypeModal(); } fixTypeCur = e.target.value; });
function fixTypeRowHtml(t) { return `<div class="fixtype-row" data-ft-id="${esc(t.id || '')}"><input type="color" value="${esc(t.color || '#ef4444')}" aria-label="顏色"><input class="input" value="${esc(t.name || '')}" placeholder="例如：F30 氣釘" aria-label="種類名稱"><button type="button" class="btn btn-sm btn-ghost" data-ft-del aria-label="移除">${ic('trash')}</button></div>`; }
function openFixTypeModal() {
  const item = getCurrentItem(), PAL = ['#ef4444', '#3e63dd', '#30a46c', '#e0a100', '#8e4ec6', '#0f9f8f'];
  openModal({ title: '固定點種類', confirmText: '儲存',
    bodyHtml: `<div class="row-sub" style="line-height:1.6;margin-bottom:10px;">選用功能。只標明種類、用顏色區分，不需要登記數量。沒需要可以留空。</div><div id="fixtype-rows">${(item.fixTypes || []).map(fixTypeRowHtml).join('')}</div><div class="fixtype-quick">${['氣釘', '木螺絲', '鋼釘', '膨脹螺絲', '白膠'].map(n => `<button type="button" class="site-chip" data-ft-quick="${n}">＋ ${n}</button>`).join('')}<button type="button" class="site-chip" data-ft-quick="">＋ 自訂</button></div>`,
    onConfirm: () => {
      const rows = [...document.querySelectorAll('#fixtype-rows .fixtype-row')].map(r => ({ id: r.dataset.ftId || uid('fxt'), name: r.querySelector('.input').value.trim().slice(0, 30), color: r.querySelector('input[type="color"]').value })).filter(t => t.name);
      pushUndoSnapshot('修改固定點種類'); const prevTypes = item.fixTypes; item.fixTypes = rows;
      const oldNames = new Set((prevTypes || []).map(t => t.name)), autoLabel = (f) => !f.label || f.label === '固定點' || oldNames.has(f.label);
      item.fasteners.forEach(f => { if (!f.typeId) return; const t = rows.find(x => x.id === f.typeId); if (!t) { delete f.typeId; if (autoLabel(f)) f.label = '固定點'; } else if (autoLabel(f)) f.label = t.name; });
      saveLibraryToStorage(); renderAll(false);
    } });
  window.__ftPal = PAL;
}
document.addEventListener('click', (e) => {
  const q = e.target.closest?.('[data-ft-quick]'), d = e.target.closest?.('[data-ft-del]'), rows = document.getElementById('fixtype-rows'); if (!rows) return;
  if (d) d.closest('.fixtype-row').remove();
  else if (q) { const pal = window.__ftPal || ['#ef4444'], n = rows.children.length; rows.insertAdjacentHTML('beforeend', fixTypeRowHtml({ id: '', name: q.dataset.ftQuick, color: pal[n % pal.length] })); const inp = rows.lastElementChild.querySelector('.input'); if (!q.dataset.ftQuick) inp.focus(); }
});
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    if (appState.selectedObjs.length !== 1 || appState.selectedObjs[0].kind !== 'fastener' || insp.querySelector('#insp-fixtype')) return; const anchor = insp.querySelector('#insp-step')?.closest('.field'); if (!anchor) return;
    const item = getCurrentItem(), f = getObjectData(item, appState.selectedObjs[0]); if (!f) return;
    const box = document.createElement('div'); box.className = 'field'; box.innerHTML = `<label for="insp-fixtype">種類（選填）</label><select class="input" id="insp-fixtype">${fixTypeOptions(item, f.typeId || '')}</select>`; anchor.after(box);
    const mb = document.createElement('div'); mb.className = 'field'; mb.innerHTML = `<label for="insp-fixmemo">補充說明（選填）</label><input class="input" id="insp-fixmemo" maxlength="120" value="${esc(f.memo || '')}" placeholder="例如：斜釘 45 度、避開管線" />`; box.after(mb);
  }).observe(insp, { childList: true });
  insp.addEventListener('change', (e) => {
    if (e.target.id === 'insp-fixmemo') { const f0 = getObjectData(getCurrentItem(), appState.selectedObjs[0]); if (!f0) return; pushUndoSnapshot('修改固定點說明'); const v = e.target.value.trim().slice(0, 120); if (v) f0.memo = v; else delete f0.memo; saveLibraryToStorage(); refreshFlowNodeContents(); return; }
    if (e.target.id !== 'insp-fixtype') return; const item = getCurrentItem(), f = getObjectData(item, appState.selectedObjs[0]); if (!f) return;
    if (e.target.value === '__manage') { e.target.value = f.typeId || ''; return openFixTypeModal(); }
    pushUndoSnapshot('修改固定點種類'); const t = (item.fixTypes || []).find(x => x.id === e.target.value), auto = !f.label || f.label === '固定點' || (item.fixTypes || []).some(x => x.name === f.label); if (t) { f.typeId = t.id; if (auto) f.label = t.name; } else { delete f.typeId; if (auto) f.label = '固定點'; } saveLibraryToStorage(); renderAll(false);
  });
}

// 39) 標註層：固定點、備忘、尺寸標線都是「這個工項怎麼做」的補充說明，可以整層關掉只看結構
var annoVisible = localStorage.getItem('work_item_anno_v5') !== '0';
function annoOn() { return annoVisible; }
function setAnno(v, quiet) {
  annoVisible = !!v; try { localStorage.setItem('work_item_anno_v5', annoVisible ? '1' : '0'); } catch {} syncFxPanel(); refreshFlowNodeContents();
  if (appState.viewMode === 'edit') buildEditScene(false); if (!quiet) showToast(annoVisible ? '已顯示標註（固定點、備忘、尺寸）' : '已隱藏標註，只看結構');
}
const annoPill = document.createElement('div'); annoPill.id = 'anno-pill'; annoPill.innerHTML = `<button type="button" id="btn-anno" title="固定點、備忘、尺寸標線是補充說明，不影響結構。關掉就只看純結構"></button>`; document.getElementById('edit-pills').appendChild(annoPill);
document.getElementById('btn-anno').onclick = () => setAnno(!annoVisible);
document.getElementById('fx-anno').onclick = () => setAnno(!annoVisible);
function syncAnno(s3) {
  annoPill.style.display = s3 ? 'flex' : 'none'; const b = document.getElementById('btn-anno'); b.textContent = annoVisible ? '標註' : '標註已隱藏'; b.classList.toggle('on', !annoVisible);
  if (s3 && !annoVisible && ['fastener', 'note', 'dim'].includes(appState.assemblyTool)) { annoVisible = true; try { localStorage.setItem('work_item_anno_v5', '1'); } catch {} queueMicrotask(() => { buildEditScene(false); refreshFlowNodeContents(); syncFxPanel(); }); }
}
syncFxPanel();

// 40) 工項分類可自訂、可留空；內建範例標示出來並可一鍵移除
const SAMPLE_IDS = new Set(['item_ceiling_915', 'item_partition_wall', 'item_shelf_900']);
function isSampleItem(item) { return SAMPLE_IDS.has(item.id); }
function sampleTagHtml(item) { return isSampleItem(item) ? '<span class="cat-tag sample-tag" title="內建的示範工項，不是你建立的">範例</span>' : ''; }
function syncCatV2(catValue) {
  const sel = document.getElementById('header-work-category'), val = catValue ? String(catValue).trim() : '', cats = [];
  appState.library.forEach(i => { const c = (i.category || '').trim(); if (c && !cats.includes(c)) cats.push(c); }); if (val && !cats.includes(val)) cats.push(val);
  sel.innerHTML = `<option value="">未分類</option>${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}<option value="__new">＋ 新增分類…</option>`; sel.value = val; sel.title = '工項分類：只是標籤，方便在工項庫裡辨認與搜尋';
  const btn = document.getElementById('btn-clear-samples'); if (btn) btn.style.display = appState.library.some(isSampleItem) ? '' : 'none';
}
document.getElementById('header-work-category').addEventListener('change', (e) => {
  if (e.target.value !== '__new') return; e.stopImmediatePropagation(); const item = getCurrentItem(); e.target.value = (item.category || '').trim();
  openModal({ title: '新增分類', confirmText: '套用', bodyHtml: `<div class="field"><label for="m-cat-name">分類名稱</label><input class="input" id="m-cat-name" maxlength="20" placeholder="例如：系統櫃、地板工程" /></div><div class="row-sub" style="line-height:1.6;margin-top:8px;">分類只是標籤。沒有任何工項使用的分類會自動從選單消失。</div>`,
    onConfirm: () => { const v = document.getElementById('m-cat-name').value.trim().slice(0, 20); if (!v) return showToast('請輸入分類名稱', 'warning'); pushUndoSnapshot('變更工項分類'); item.category = v; saveLibraryToStorage(); renderLibraryDrawer(); } });
  setTimeout(() => document.getElementById('m-cat-name')?.focus(), 60);
});
document.getElementById('btn-clear-samples').onclick = () => {
  const n = appState.library.filter(isSampleItem).length; if (!n) return;
  openConfirmModal('移除全部範例', `會移除 ${n} 個內建範例工項，你自己建立的工項不受影響。這個動作無法復原；之後若按「重置預設範例庫」找回範例，會連同你自己的工項一起覆蓋，請先匯出備份。`, () => {
    appState.library = appState.library.filter(i => !isSampleItem(i));
    if (!appState.library.length) { document.getElementById('btn-new-item').click(); showToast('已移除範例，並為你建立一個空白工項'); return; }
    saveLibraryToStorage(); selectWorkItem(appState.library[0].id); showToast(`已移除 ${n} 個範例工項`);
  });
};

// 41) 餘料：備料可以多備，最後一步的完成品旁邊可以顯示「備了但沒用到」的料，並直接少備
var leftVisible = localStorage.getItem('work_item_left_v5') === '1', leftSkip = false;
function leftLastId(item) { return item.assemblySteps[item.assemblySteps.length - 1]?.id; }
function leftCalc(item) {
  const rows = [];
  computeCuttingPlan(item).results.forEach(({ raw, bins }) => {
    const whole = raw.qty - bins.length; if (whole > 0) rows.push({ type: 'raw', id: raw.id, name: raw.name, detail: `整支未動 · ${raw.length}mm`, n: whole, L: raw.length, h: raw.h, w: raw.w, color: raw.color, op: 1, can: true });
    const m = new Map(); bins.forEach(b => { const r = Math.round(b.remaining); if (r >= 1) m.set(r, (m.get(r) || 0) + 1); });
    [...m.entries()].sort((a, b) => b[0] - a[0]).forEach(([len, n]) => rows.push({ type: 'off', name: raw.name, detail: `裁切剩下的料頭 · ${len}mm`, n, L: len, h: raw.h, w: raw.w, color: raw.color, op: 0.5 }));
  });
  item.cutRequests.forEach(c => { const raw = item.rawMaterials.find(r => r.id === c.rawId); if (!raw) return; const n = c.qty - item.assemblyItems.filter(p => p.cutReqId === c.id).length; if (n > 0) rows.push({ type: 'cut', id: c.id, name: c.name || '加工件', detail: `裁好沒用到 · ${c.targetLength}mm`, n, L: c.targetLength, h: raw.h, w: raw.w, color: sanitizeColor(c.color, '#e09f3e'), op: 1, can: true }); });
  (item.stock || []).forEach(st => { const n = st.qty - stockUsed(item, st.id); if (n > 0) rows.push({ type: 'stock', id: st.id, name: st.name, detail: `整片未用 · ${st.w}×${st.d}×${st.h}mm`, n, L: Math.max(st.w, st.d), h: st.h, w: Math.min(st.w, st.d), color: st.color, op: st.opacity ?? 0.9, can: true }); });
  return rows;
}
function leftSummary(rows) { const c = (t) => rows.filter(r => r.type === t).reduce((n, r) => n + r.n, 0), out = []; if (c('raw')) out.push(`整支 ${c('raw')}`); if (c('off')) out.push(`料頭 ${c('off')}`); if (c('cut')) out.push(`加工件 ${c('cut')}`); if (c('stock')) out.push(`板材 ${c('stock')}`); return out.join(' · '); }
function addLeftovers(g, item, key) {
  if (!leftVisible || leftSkip || g === editContentGroup || key !== leftLastId(item)) return; const rows = leftCalc(item); if (!rows.length) return;
  g.updateMatrixWorld(true); const box = new THREE.Box3(); g.children.forEach(c => { if (!c.userData?.site && !c.isSprite) box.expandByObject(c); });
  const cx = box.isEmpty() ? 0 : (box.min.x + box.max.x) / 2; let z = (box.isEmpty() ? 0 : box.max.z) + 320;
  rows.forEach(r => { const show = Math.min(r.n, 30), flat = r.type === 'stock', cols = flat ? 1 : Math.min(show, 6);
    for (let i = 0; i < show; i++) { const m = createBoxMesh(r.L, r.h, r.w, r.color, r.op, 0x475569); m.userData.leftover = true; m.position.set(cx, r.h / 2 + Math.floor(i / cols) * (r.h + 4), z + r.w / 2 + (i % cols) * (r.w + 10)); g.add(m); }
    z += (flat ? r.w : cols * (r.w + 10)) + 140; });
}
function leftFocusOwn(item, def) { return leftVisible && def.renderStepKey === leftLastId(item) && leftCalc(item).length > 0; }
function leftChipHtml(item, def) {
  if (def.renderStepKey !== leftLastId(item)) return ''; const rows = leftCalc(item);
  return `<button type="button" class="stat-chip left-chip ${leftVisible ? 'on' : ''}" data-left-toggle title="在完成品旁邊顯示備了但沒用到的料">${leftVisible ? (rows.length ? `餘料：${esc(leftSummary(rows))}` : '沒有餘料') : '顯示餘料'}</button>`;
}
function setLeft(v) {
  leftVisible = !!v; try { localStorage.setItem('work_item_left_v5', leftVisible ? '1' : '0'); } catch {}
  renderAll(true); if (stOpen) { stApply(true); stFit(); }
}
const leftPanel = document.createElement('div'); leftPanel.id = 'left-panel'; bigViewport.appendChild(leftPanel);
function syncLeft() {
  document.getElementById('fx-left').classList.toggle('toggled', leftVisible); document.getElementById('stage-left').classList.toggle('toggled', leftVisible);
  const item = getCurrentItem(), show = leftVisible && appState.viewMode !== 'edit' && !!item; leftPanel.style.display = show ? 'flex' : 'none'; if (!show) return;
  const rows = leftCalc(item);
  leftPanel.innerHTML = `<div class="left-head"><strong>餘料</strong><span class="row-sub">${rows.length ? esc(leftSummary(rows)) : ''}</span><button type="button" class="left-x" data-left-toggle aria-label="隱藏餘料">×</button></div>` +
    (rows.length ? `<div class="left-list">${rows.map(r => `<div class="left-row"><span class="left-sw" style="background:${esc(r.color)};opacity:${r.type === 'off' ? 0.55 : 1}"></span><div class="left-txt"><strong>${esc(r.name)}</strong><span>${esc(r.detail)}</span></div><span class="left-n num">${r.n}</span>${r.can ? `<button type="button" class="btn btn-sm" data-left-dec="${r.type}" data-id="${esc(r.id)}" title="少備 1，步驟 1 的備料會同步">少備 1</button>` : '<span class="left-auto" title="料頭是裁切後自然剩下的，改備料或裁切數量後會跟著變">自動</span>'}</div>`).join('')}</div><div class="left-foot">擺在完成品旁邊的就是這些。按「少備 1」會直接改步驟 1、2 的數量。</div>${rows.some(r => r.type === 'off') ? `<button type="button" class="btn btn-sm" data-repack title="把所有加工件重新排進最少支數的原料，料頭會變少，多出來的整支可以再少備">重新排版省料</button>` : ''}`
      : `<div class="left-foot">沒有餘料，備的料剛好用完。</div>`);
}
document.addEventListener('click', (e) => {
  const tg = e.target.closest('[data-left-toggle], #fx-left, #stage-left'); if (tg) { e.preventDefault(); e.stopPropagation(); setLeft(!leftVisible); return; }
  const b = e.target.closest('[data-left-dec]'); if (!b) return; e.stopPropagation(); const item = getCurrentItem(), t = b.dataset.leftDec, id = b.dataset.id;
  const o = t === 'raw' ? item.rawMaterials.find(x => x.id === id) : t === 'cut' ? item.cutRequests.find(x => x.id === id) : (item.stock || []).find(x => x.id === id); if (!o || o.qty < 1) return;
  pushUndoSnapshot('少備餘料'); o.qty -= 1; if (t === 'stock') delete o.auto; saveLibraryToStorage(); renderAll(false); if (stOpen) stApply(true);
}, true);

// 42) 組裝時直接指定長度：不用先回步驟 2 算尺寸，取料或改長度後裁切計畫自動同步
function cutFor(item, rawId, len, like) {
  let c = item.cutRequests.find(x => x.rawId === rawId && x.targetLength === len && (!like || (x.name || '') === (like.name || ''))) || item.cutRequests.find(x => x.rawId === rawId && x.targetLength === len), made = false;
  if (!c) { c = { id: uid('cut'), rawId, name: like?.name || '', targetLength: len, qty: 0, color: PALETTE[item.cutRequests.length % PALETTE.length] }; item.cutRequests.push(c); made = true; }
  return { c, made };
}
function cutPlaced(item, id) { return item.assemblyItems.filter(p => p.cutReqId === id).length; }
function lenCheck(raw, v) {
  const len = Math.round(Number(v) * 10) / 10; if (!Number.isFinite(len) || len < 10) { showToast('請輸入 10mm 以上的長度', 'warning'); return 0; }
  if (len > 20000) { showToast('長度最多 20000mm', 'warning'); return 0; } return len;
}
function takeRowHtml(item) { return '';
  if (!item.rawMaterials.length) return ''; const one = item.rawMaterials.length === 1;
  return `<div class="take-row"><div class="take-line">${one ? '' : `<select class="input" id="take-raw" aria-label="從哪種原料裁">${item.rawMaterials.map(r => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select>`}<input class="input num" id="take-len" type="number" min="10" step="1" placeholder="需要的長度 mm" aria-label="需要的長度" /><button type="button" class="btn btn-sm btn-primary" id="btn-take-len">${ic('plus')}取一支</button></div><div class="row-sub" style="line-height:1.55;">直接輸入要用的長度就好，步驟 2 的裁切會自動補上，剩下的料頭也會跟著更新。</div></div>`;
}
function takeLength(v, rawId) {
  const item = getCurrentItem(), raw = item.rawMaterials.find(r => r.id === (rawId || document.getElementById('take-raw')?.value)) || item.rawMaterials[0]; if (!raw) return showToast('請先在步驟 1 新增原料', 'error');
  const len = lenCheck(raw, v ?? document.getElementById('take-len')?.value); if (!len) return; if (len > raw.length) return longTake(raw, len);
  pushUndoSnapshot(`取用 ${len}mm 角材`); const { c, made } = cutFor(item, raw.id, len), spare = c.qty - cutPlaced(item, c.id); if (spare <= 0) c.qty += 1;
  const instId = uid('inst'), pos = findNonOverlappingPos(item, raw.h / 2 + 60, [len / 2, raw.h / 2, raw.w / 2]);
  item.assemblyItems.push({ instanceId: instId, stepId: appState.activeSubStepId, cutReqId: c.id, name: c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`, w: raw.w, h: raw.h, length: len, pos, rot: [0, 0, 0], color: sanitizeColor(c.color, '#e09f3e') });
  appState.selectedObjs = [{ kind: 'wood', id: instId }]; appState.assemblyTool = 'translate'; saveLibraryToStorage(); renderAll(false); startGhostFollow('wood', instId);
  showToast(made ? `步驟 2 已新增裁切 ${len}mm × 1` : spare <= 0 ? `步驟 2 的 ${len}mm 已多裁 1 支` : `已取用步驟 2 現有的 ${len}mm`);
}
function retargetPart(part, v) {
  const item = getCurrentItem(), old = item.cutRequests.find(c => c.id === part.cutReqId), raw = item.rawMaterials.find(r => r.id === old?.rawId); if (!old || !raw) return false;
  const len = lenCheck(raw, v); if (!len) return false; if (len === part.length) return true; if (len > raw.length) return longRetarget(part, raw, len);
  pushUndoSnapshot(`改長度為 ${len}mm`); const autoName = part.name === (old.name ? `${old.name} ${old.targetLength}mm` : `加工件 ${old.targetLength}mm`);
  const solo = cutPlaced(item, old.id) === 1 && old.qty === 1; let c;
  if (solo && !item.cutRequests.some(x => x !== old && x.rawId === raw.id && x.targetLength === len)) { old.targetLength = len; c = old; }
  else { c = cutFor(item, raw.id, len, old).c; if (c.qty - cutPlaced(item, c.id) <= 0) c.qty += 1; part.cutReqId = c.id; old.qty -= 1; if (old.qty <= 0 && !cutPlaced(item, old.id)) item.cutRequests = item.cutRequests.filter(x => x !== old); part.color = sanitizeColor(c.color, '#e09f3e'); }
  part.length = len; if (autoName) part.name = c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`;
  saveLibraryToStorage(); renderAll(false); showToast(`已改為 ${len}mm，步驟 2 的裁切已同步`); return true;
}
document.addEventListener('click', (e) => { if (e.target.closest('#btn-take-len')) takeLength(); });
function takeLengthOk(v, rawId) { const n = getCurrentItem().assemblyItems.length; takeLength(v, rawId); return getCurrentItem().assemblyItems.length > n; }
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'take-len') { e.preventDefault(); takeLength(); } });
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    if (appState.selectedObjs.length !== 1 || appState.selectedObjs[0].kind !== 'wood' || insp.querySelector('#insp-len')) return; const anchor = insp.querySelector('#insp-step')?.closest('.field'); if (!anchor) return;
    const p = getObjectData(getCurrentItem(), appState.selectedObjs[0]); if (!p) return;
    const box = document.createElement('div'); box.className = 'field'; box.innerHTML = `<label for="insp-len">長度 (mm)</label><input class="input num" id="insp-len" type="number" min="10" step="1" value="${p.length}" title="改這裡，步驟 2 的裁切會自動同步" /><span class="row-sub" style="margin-top:3px;">改長度後，步驟 2 的裁切與料頭會自動更新</span>${partRawTag(getCurrentItem(), p) ? `<span class="row-sub raw-tag">原料：${esc(partRawTag(getCurrentItem(), p))}</span>` : ''}`; anchor.after(box);
  }).observe(insp, { childList: true });
  insp.addEventListener('change', (e) => { if (e.target.id !== 'insp-len') return; e.stopPropagation(); const p = getObjectData(getCurrentItem(), appState.selectedObjs[0]); if (!p) return; if (!retargetPart(p, e.target.value)) e.target.value = p.length; }, true);
}

// 43) 每支原料固定記住自己被裁成哪些加工件：新需求另開新料，舊料不動；想省料時才手動重新排版
function syncSticks(item) {
  const kerf = Math.max(0, Number(item.kerf) || 0), cutMap = new Map(item.cutRequests.map(c => [c.id, c])), rawMap = new Map(item.rawMaterials.map(r => [r.id, r]));
  if (!Array.isArray(item.sticks)) { item.sticks = []; computeCuttingPlanAuto(item).results.forEach(({ raw, bins }) => bins.forEach(b => item.sticks.push({ id: uid('bar'), rawId: raw.id, segs: b.segments.map(x => x.cutReqId) }))); }
  const count = new Map(), used = (st) => st.segs.reduce((a, id, i) => a + cutMap.get(id).targetLength + (i ? kerf : 0), 0);
  item.sticks = item.sticks.filter(st => rawMap.has(st.rawId));
  item.sticks.forEach(st => { const L = rawMap.get(st.rawId).length, ol = Array.isArray(st.len) && st.len.length === st.segs.length ? st.len : null, lost = (v) => { if (v > 0) st.was = [...(Array.isArray(st.was) ? st.was : []), v].slice(-20); return false; }; // 刪掉的長度記著，同長度的料再放回來就用原來這一段
    st.segs = st.segs.filter((id, ix) => { const c = cutMap.get(id); if (!c || c.rawId !== st.rawId || c.targetLength > L) return lost(ol?.[ix]); const n = count.get(id) || 0; if (n >= c.qty) return lost(c.targetLength); count.set(id, n + 1); return true; });
    while (st.segs.length > 1 && used(st) > L) { const id = st.segs.pop(); count.set(id, count.get(id) - 1); } });
  item.cutRequests.forEach(c => { const raw = rawMap.get(c.rawId); if (!raw || c.targetLength > raw.length) return; const fresh = [];
    for (let k = (count.get(c.id) || 0); k < c.qty; k++) { const bk = item.sticks.find(x => x.rawId === raw.id && Array.isArray(x.was) && x.was.includes(c.targetLength) && x.segs.length && used(x) + kerf + c.targetLength <= raw.length); if (bk) { bk.was.splice(bk.was.indexOf(c.targetLength), 1); if (!bk.was.length) delete bk.was; bk.segs.push(c.id); continue; } let st = fresh.find(x => used(x) + kerf + c.targetLength <= raw.length); if (!st) { st = { id: uid('bar'), rawId: raw.id, segs: [] }; fresh.push(st); item.sticks.push(st); } st.segs.push(c.id); } });
  item.sticks = item.sticks.filter(st => st.segs.length); item.sticks.forEach(st => { st.len = st.segs.map(id => cutMap.get(id).targetLength); });
}
function stickPlan(item) {
  const kerf = Math.max(0, Number(item.kerf) || 0), results = [], issues = [], cutMap = new Map(item.cutRequests.map(c => [c.id, c]));
  for (const raw of item.rawMaterials) {
    item.cutRequests.filter(c => c.rawId === raw.id && c.targetLength > raw.length).forEach(r => issues.push(`「${r.name ? `${r.name} (${r.targetLength}mm)` : `${r.targetLength}mm 加工件`}」超過原料「${raw.name}」總長 ${raw.length}mm，無法裁切。`));
    let cutLen = 0; const bins = item.sticks.filter(st => st.rawId === raw.id).map(st => {
      const segments = st.segs.map(id => cutMap.get(id)).filter(c => c && c.rawId === raw.id).map(c => ({ cutReqId: c.id, length: c.targetLength, color: sanitizeColor(c.color, '#e09f3e') }));
      let rem = raw.length - segments.reduce((a, x, i) => a + x.length + (i ? kerf : 0), 0); if (rem > 0) rem = Math.max(0, rem - kerf); segments.forEach(x => { cutLen += x.length; });
      return { segments, remaining: Math.max(0, rem), stickId: st.id }; }).filter(b => b.segments.length);
    const shortage = bins.length > raw.qty; if (shortage) issues.push(`原料「${raw.name}」不足：需要 ${bins.length} 支，目前僅 ${raw.qty} 支（差 ${bins.length - raw.qty} 支）。`);
    const total = bins.length * raw.length; results.push({ raw, bins, shortage, totalUsedStock: bins.length, yieldRate: total ? ((cutLen / total) * 100).toFixed(1) : '0.0' });
  }
  const rawIds = new Set(item.rawMaterials.map(r => r.id)); item.cutRequests.forEach(c => { if (!rawIds.has(c.rawId)) issues.push(`加工件「${c.name || c.targetLength + 'mm'}」對應的原料已不存在。`); });
  return { results, issues, hasShortage: issues.length > 0 };
}
function repackSticks() {
  const item = getCurrentItem(); if (!item) return; const plan = computeCuttingPlanAuto(item), before = (item.sticks || []).length, after = plan.results.reduce((n, r) => n + r.bins.length, 0);
  if (after >= before) return showToast(plan.optimal ? `目前用 ${before} 支原料，已經是最少支數` : '本次沒有找到更省的排法');
  pushUndoSnapshot('重新排版省料'); delete item.sticks; saveLibraryToStorage(); renderAll(false); if (stOpen) stApply(true);
  showToast(`已重新排版：用到的原料從 ${before} 支變成 ${after} 支，多出 ${before - after} 支整料可以少備`);
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-repack]')) { e.stopPropagation(); repackSticks(); } }, true);
const repackPill = document.createElement('div'); repackPill.id = 'repack-pill'; repackPill.innerHTML = `<button type="button" data-repack title="現在每筆新需求都另開新料、舊料不動。想省料時按這裡，把所有加工件重新排進最少支數的原料">重新排版省料</button>`; document.getElementById('edit-pills').appendChild(repackPill);
function syncRepack() { repackPill.style.display = appState.viewMode === 'edit' && appState.editStep === 2 ? 'flex' : 'none'; }

// 44) 矽酸鈣板預設厚度改為常用的 6mm：只更新仍和舊預設一模一樣的內建項目，使用者改過的不動
var mig6Done = false;
function migrate6mm() {
  if (mig6Done) return; mig6Done = true; try { if (localStorage.getItem('work_item_mig_6mm') === '1') return; } catch { return; }
  const OLD = '915×1830 矽酸鈣板 (9mm)', NEW = '915×1830 矽酸鈣板 (6mm)';
  const cl = (appState.commonLayers || []).find(x => x.id === 'cl_board_915' && x.h === 9 && x.name === OLD); if (cl) { cl.h = 6; cl.name = NEW; try { localStorage.setItem(COMMON_LAYERS_KEY, JSON.stringify(appState.commonLayers)); } catch {} }
  const it = appState.library.find(i => i.id === 'item_ceiling_915');
  if (it) {
    const l = it.extraLayers.find(x => x.id === 'l1_board' && x.h === 9 && x.name === OLD); if (l) { l.h = 6; l.name = NEW; l.pos[1] = Math.round((l.pos[1] - 1.5) * 10) / 10; }
    const st = (it.stock || []).find(x => x.name === OLD && x.h === 9); if (st && l) { st.h = 6; st.name = NEW; }
    const sp = it.assemblySteps.find(x => x.desc === '覆蓋 9mm 矽酸鈣板構件完成表面封板。'); if (sp && l) sp.desc = '覆蓋 6mm 矽酸鈣板構件完成表面封板。';
    if (l) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.library)); } catch {} }
  }
  try { localStorage.setItem('work_item_mig_6mm', '1'); } catch {}
}

// 45) 以「另一支料」為基準來擺：兩支之間補一支、貼齊、輸入間距、直接拖物件本身
var relMode = null;
const relBanner = document.createElement('div'); relBanner.className = 'mode-banner'; relBanner.id = 'rel-banner'; editCanvasWrap.appendChild(relBanner);
function relMeshOf(ref) { return editContentGroup.children.find(c => c.userData?.kind === ref.kind && c.userData.id === ref.id); }
function relBox(mesh) { mesh.updateMatrixWorld(true); return new THREE.Box3().setFromObject(mesh); }
function relSync() {
  const on = !!relMode && appState.viewMode === 'edit' && appState.editStep === 3; if (relMode && !on) relMode = null;
  relBanner.classList.toggle('visible', on); editCanvasWrap.classList.toggle('dim-cursor', on || (appState.assemblyTool === 'dim' && appState.editStep === 3 && appState.viewMode === 'edit'));
  if (on) relBanner.textContent = relMode.type === 'attach' ? '貼齊：點一下要靠上去的那個面 · Esc 取消' : !relMode.a ? '補一支：先點第一支料的面 · Esc 結束' : !relMode.b ? '補一支：再點另一支料的面，中間自動補滿 · Esc 結束' : '補一支：再點這兩支任一處可繼續補 · Esc 結束';
  document.querySelectorAll('[data-rel]').forEach(b => b.classList.toggle('toggled', on && relMode.type === b.dataset.rel)); queueMicrotask(modeSync);
  if (!on) { relHover.visible = false; relPicked.visible = false; } else if (relMode.type !== 'between' || !relMode.a || relMode.b) relPicked.visible = false;
}
function relStart(type) {
  if (relMode && relMode.type === type) { relMode = null; return relSync(); }
  if (type === 'attach') { const sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'); if (sel.length !== 1) return showToast('先選一支要移動的料，再按「貼齊」', 'warning'); relMode = { type, ref: sel[0] }; }
  else relMode = { type: 'between', a: null, b: null };
  if (appState.assemblyTool !== 'translate') setTool('translate'); relSync();
}
function relHit(e, withSite) {
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const list = editContentGroup.children.filter(c => c.userData?.kind === 'wood' || c.userData?.kind === 'layer' || (withSite && c.userData?.site)); const h = withSite ? wHits(tolPick(e, list, true)).find(x => !x.object.userData.site || x.object.parent === editContentGroup) : tolPick(e, list, true)[0]; if (!h) return null;
  let root = h.object; while (root.parent && root.parent !== editContentGroup) root = root.parent; return { hit: h, root };
}
function relSame(a, b) { return a && b && (a === b || (a.userData.kind && a.userData.kind === b.userData.kind && a.userData.id === b.userData.id) || (a.userData.site && a.userData.site === b.userData.site)); }
function relFind(m) { return m.userData.kind ? relMeshOf({ kind: m.userData.kind, id: m.userData.id }) : editContentGroup.children.find(c => c.userData?.site && c.userData.site === m.userData.site); }
function relAxis(h) { if (!h.hit.face) return -1; const n = h.hit.face.normal.clone().transformDirection(h.hit.object.matrixWorld), an = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]; return an.indexOf(Math.max(...an)); }
function betweenAdd(mA, mB, p, pref) {
  const item = getCurrentItem(), A = relBox(mA), B = relBox(mB), ax = ['x', 'y', 'z']; let k = -1, gap = 0, lo = 0;
  ax.forEach((n, i) => { const g1 = B.min[n] - A.max[n], g2 = A.min[n] - B.max[n], g = Math.max(g1, g2); if (g > gap) { gap = g; k = i; lo = g1 >= g2 ? A.max[n] : B.max[n]; } });
  (pref || []).some(i => { if (i < 0) return false; const n = ax[i], g1 = B.min[n] - A.max[n], g2 = A.min[n] - B.max[n], g = Math.max(g1, g2); if (g < 10) return false; k = i; gap = g; lo = g1 >= g2 ? A.max[n] : B.max[n]; return true; });
  if (k < 0 || gap < 10) { showToast('這兩個面之間沒有空隙，補不進去', 'warning'); return false; }
  const src = [mA, mB].map(m => m.userData.kind === 'wood' ? getObjectData(item, { kind: 'wood', id: m.userData.id }) : null).find(Boolean), srcCut = src && item.cutRequests.find(c => c.id === src.cutReqId);
  const raw = item.rawMaterials.find(r => r.id === srcCut?.rawId) || item.rawMaterials[0]; if (!raw) { showToast('請先在步驟 1 新增原料', 'error'); return false; }
  const len = Math.round(gap);
  const { half, rot } = btOrient(k, len, raw, A, B), pos = [0, 0, 0];
  pos[k] = lo + gap / 2;
  [0, 1, 2].filter(j => j !== k).forEach(j => { const n = ax[j], e = half[j], oMin = Math.max(A.min[n], B.min[n]), oMax = Math.min(A.max[n], B.max[n]);
    if (oMax - oMin < 2 * e - 0.5) { pos[j] = oMax > oMin ? (oMin + oMax) / 2 : (Math.min(A.max[n], B.max[n]) + Math.max(A.min[n], B.min[n])) / 2; return; }
    if (j === 1) { pos[j] = oMin + e; return; }
    let c = Math.round(p[n] / 5) * 5; if (c - e - oMin < 40) c = oMin + e; else if (oMax - (c + e) < 40) c = oMax - e; pos[j] = Math.max(oMin + e, Math.min(oMax - e, c)); });
  if (len > raw.length) { pushUndoSnapshot(`兩支之間補 ${len}mm`); const r = partAdd(item, raw, len, pos, rot); appState.selectedObjs = r.all.map(d => ({ kind: 'wood', id: d.instanceId })); saveLibraryToStorage(); renderAll(false); showToast(spSay(r, len)); return true; }
  pushUndoSnapshot(`兩支之間補一支 ${len}mm`); const { c, made } = cutFor(item, raw.id, len), spare = c.qty - cutPlaced(item, c.id); if (spare <= 0) c.qty += 1;
  const instId = uid('inst'); item.assemblyItems.push({ instanceId: instId, stepId: appState.activeSubStepId, cutReqId: c.id, name: c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`, w: raw.w, h: raw.h, length: len, pos: pos.map(v => Math.round(v * 10) / 10), rot, color: sanitizeColor(c.color, '#e09f3e') });
  appState.selectedObjs = [{ kind: 'wood', id: instId }]; saveLibraryToStorage(); renderAll(false);
  showToast(`已補上一支 ${len}mm` + (made ? '，步驟 2 已新增這個長度' : spare <= 0 ? '，步驟 2 已多裁 1 支' : '')); return true;
}
function attachTo(ref, h) {
  const item = getCurrentItem(), d = getObjectData(item, ref), m = relMeshOf(ref); if (!d || !m || !h.hit.face) return false; if (relSame(m, h.root)) { showToast('要點「另一支」料的面', 'warning'); return false; }
  const n = h.hit.face.normal.clone().transformDirection(h.hit.object.matrixWorld), ax = ['x', 'y', 'z'], an = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)], k = an.indexOf(Math.max(...an)), sgn = n.getComponent(k) >= 0 ? 1 : -1;
  const S = relBox(m), T = relBox(h.root), delta = [0, 0, 0], kn = ax[k]; delta[k] = sgn > 0 ? T.max[kn] - S.min[kn] : T.min[kn] - S.max[kn];
  [0, 1, 2].filter(j => j !== k).forEach(j => { const a = ax[j], sc = (S.min[a] + S.max[a]) / 2, base = h.hit.point[a] - sc; let best = base, bd = 61;
    [T.min[a] - S.min[a], T.max[a] - S.max[a], (T.min[a] + T.max[a]) / 2 - sc].forEach(c => { const dd = Math.abs(c - base); if (dd < bd) { bd = dd; best = c; } }); delta[j] = best; });
  pushUndoSnapshot('貼齊到另一支'); d.pos = d.pos.map((v, i) => Math.round((v + delta[i]) * 10) / 10); saveLibraryToStorage(); renderAll(false); showToast('已貼齊'); return true;
}
function handleRelClick(e) {
  if (!relMode) return false; const h = relHit(e, true); if (!h) { showToast(relMode.type === 'attach' ? '請點在另一支料的面上' : '請點在料上', 'warning'); return true; }
  if (relMode.type === 'attach') { if (attachTo(relMode.ref, h)) relMode = null; relSync(); return true; }
  const a = relMode.a && relFind(relMode.a), b = relMode.b && relFind(relMode.b);
  if (!a) relMode.a = h.root;
  else if (!b) { if (relSame(a, h.root)) showToast('第二下要點「另一支」料', 'warning'); else if (betweenAdd(a, h.root, relMode.p || h.hit.point, [relMode.k ?? -1, relAxis(h)])) relMode.b = h.root; else { relMode.a = null; } }
  else if (relSame(a, h.root) || relSame(b, h.root)) betweenAdd(a, b, h.hit.point, [relMode.k ?? -1]);
  else { relMode.a = h.root; relMode.b = null; }
  if (relMode.a && !relMode.b) { relMode.p = h.hit.point.clone(); relMode.k = relAxis(h); relFaceShow(relPicked, h); } relSync(); return true;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-rel]'); if (b) relStart(b.dataset.rel); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && relMode) { e.preventDefault(); e.stopPropagation(); relMode = null; relSync(); showToast('已結束'); } }, true);
// 間距：選兩支，直接輸入要的距離
function gapInfo() {
  const item = getCurrentItem(), sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'); if (sel.length !== 2 || appState.selectedObjs.length !== 2) return null;
  const a = objExtent(item, sel[0]), b = objExtent(item, sel[1]); if (!a || !b) return null; let k = 0, best = -Infinity;
  [0, 1, 2].forEach(i => { const g = Math.max(b.min[i] - a.max[i], a.min[i] - b.max[i]); if (g > best) { best = g; k = i; } });
  const side = (b.min[k] + b.max[k]) >= (a.min[k] + a.max[k]) ? 1 : -1, cen = Math.abs((b.min[k] + b.max[k]) / 2 - (a.min[k] + a.max[k]) / 2);
  return { a, b, k, side, gap: Math.round(best * 10) / 10, cen: Math.round(cen * 10) / 10 };
}
function gapApply() {
  const g = gapInfo(); if (!g) return; const mode = document.getElementById('gap-mode').value, v = Number(document.getElementById('gap-val').value); if (!Number.isFinite(v) || v < 0) return showToast('請輸入 0 以上的數字', 'warning');
  const cur = mode === 'cen' ? g.cen : g.gap, d = (v - cur) * g.side; if (Math.abs(d) < 0.05) return;
  pushUndoSnapshot(`設定間距 ${v}mm`); g.b.d.pos[g.k] = Math.round((g.b.d.pos[g.k] + d) * 10) / 10; saveLibraryToStorage(); renderAll(false); showToast(`已把後選的那支沿 ${'XYZ'[g.k]} 軸移到${mode === 'cen' ? '中心距' : '淨距'} ${v} mm`);
}
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    if (insp.querySelector('.gap-box')) return; const g = gapInfo(), field = insp.querySelector('#insp-multi-step')?.closest('.field'); if (!g || !field) return;
    const box = document.createElement('div'); box.className = 'gap-box field';
    box.innerHTML = `<label for="gap-val">兩支的間距（移動後選的那支）</label><div class="gap-line"><select class="input" id="gap-mode" aria-label="間距算法"><option value="gap">淨距</option><option value="cen">中心距</option></select><input class="input num" id="gap-val" type="number" min="0" step="1" value="${Math.max(0, g.gap)}" /><button type="button" class="btn btn-sm btn-primary" id="gap-go">套用</button></div><span class="row-sub">目前沿 ${'XYZ'[g.k]} 軸：淨距 ${g.gap} mm · 中心距 ${g.cen} mm</span>`; field.after(box);
  }).observe(insp, { childList: true });
  insp.addEventListener('click', (e) => { if (e.target.closest('#gap-go')) gapApply(); });
  insp.addEventListener('change', (e) => { if (e.target.id === 'gap-mode') { const g = gapInfo(); if (g) document.getElementById('gap-val').value = Math.max(0, e.target.value === 'cen' ? g.cen : g.gap); e.stopPropagation(); } }, true);
  insp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'gap-val') { e.preventDefault(); gapApply(); } });
}
// 直接拖物件本身：抓著料在水平面上滑動，會吸附並顯示和旁邊的距離；拖空白處才是轉視角
var bodyDrag = null;
const dragTip = document.createElement('div'); dragTip.id = 'drag-tip'; editCanvasWrap.appendChild(dragTip);
function dragGaps(mesh, skip) {
  const D = relBox(mesh), out = { x: null, z: null };
  editContentGroup.children.forEach(o => { if (skip.has(o) || !(o.userData?.kind === 'wood' || o.userData?.kind === 'layer' || o.userData?.site)) return; const B = relBox(o); if (B.max.y < D.min.y - 1 || B.min.y > D.max.y + 1) return;
    if (B.max.z > D.min.z && B.min.z < D.max.z) { const g = Math.max(B.min.x - D.max.x, D.min.x - B.max.x); if (g >= -0.5 && (out.x === null || g < out.x)) out.x = Math.max(0, g); }
    if (B.max.x > D.min.x && B.min.x < D.max.x) { const g = Math.max(B.min.z - D.max.z, D.min.z - B.max.z); if (g >= -0.5 && (out.z === null || g < out.z)) out.z = Math.max(0, g); } });
  return out;
}
editCanvasWrap.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.pointerType === 'touch' || e.shiftKey || e.ctrlKey || e.metaKey || e.target !== editRenderer.domElement) return;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || appState.assemblyTool !== 'translate' || relMode || ghost || transformControls.axis || transformControls.dragging) return;
  if (transformControls.object && typeof transformControls._getPointer === 'function') { try { transformControls.pointerHover(transformControls._getPointer(e)); } catch {} if (transformControls.axis) return; }
  const h = relHit(e, false); if (!h || (appState.lockPreviousSteps && h.root.userData.stepId !== appState.activeSubStepId)) return;
  const dir = editCamera.getWorldDirection(new THREE.Vector3()), lk = editCamera.isOrthographicCamera && Math.abs(dir.y) < 0.3 ? (Math.abs(dir.x) > Math.abs(dir.z) ? 0 : 2) : 1, nv = new THREE.Vector3().setComponent(lk, 1);
  const q = new THREE.Vector3(), plane = new THREE.Plane(nv, -h.hit.point.getComponent(lk)); if (!raycaster.ray.intersectPlane(plane, q)) return;
  bodyDrag = { ref: { kind: h.root.userData.kind, id: h.root.userData.id }, plane, lk, q0: q.clone(), x: e.clientX, y: e.clientY, on: false }; editOrbit.enabled = false;
}, true);
window.addEventListener('pointermove', (e) => {
  const bd = bodyDrag; if (!bd) return; if (!e.buttons) { bodyDragEnd(false); return; }
  if (!bd.on) { if (Math.hypot(e.clientX - bd.x, e.clientY - bd.y) < 6) return;
    if (!appState.selectedObjs.some(s => s.kind === bd.ref.kind && s.id === bd.ref.id)) { appState.selectedObjs = [bd.ref]; refreshStep3SelectionUI(); }
    const item = getCurrentItem(); bd.group = appState.selectedObjs.filter(r => r.kind !== 'fastener' || true).map(r => ({ r, d: getObjectData(item, r), m: relMeshOf(r) })).filter(x => x.d && x.m).map(x => ({ ...x, p0: x.m.position.clone(), p00: x.m.position.clone() }));
    bd.main = bd.group.find(x => x.r.kind === bd.ref.kind && x.r.id === bd.ref.id); if (!bd.main) return bodyDragEnd(false); bd.on = true; bd.B = wNow(); bd.boxes = bd.group.map(x => wMB(x.m)); bd.mb = bd.group.indexOf(bd.main); bd.pos = bd.main.p0.clone(); transformControls.detach(); clearTip(); editCanvasWrap.classList.add('body-dragging'); }
  bd.ev = e;
  const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera);
  const m = bd.main.m, off = bd.pos.clone().sub(bd.main.p0), now = wShift(bd.boxes, wArr(off)); let am;
  if (bd.lk === 1) am = wAim(bd.B, bd.plane, now[bd.mb], bd.boxes[bd.mb]); else { const q = new THREE.Vector3(); am = raycaster.ray.intersectPlane(bd.plane, q) && q.length() < 60000 ? { q } : null; } if (!am) return;
  const tg = (am.cen ? am.q.clone() : bd.main.p0.clone().add(am.q).sub(bd.q0)).round(); tg.setComponent(bd.lk, bd.main.p0.getComponent(bd.lk));
  const fr = am.back ? bd.main.p0 : bd.pos, fb = am.back ? bd.boxes : now, stop = () => { if (wAlt || !bd.B.length) return; const r = wStop(bd.B, fb, wArr(m.position.clone().sub(fr)), am.order); if (r.hit) m.position.set(fr.x + r.d[0], fr.y + r.d[1], fr.z + r.d[2]); };
  m.position.copy(tg); stop(); if (bd.lk !== 1) { const low = Math.min(...now.map(b => b.min[1])) + m.position.y - bd.pos.y, lim = Math.min(0, ...bd.boxes.map(b => b.min[1])); if (low < lim) m.position.y += lim - low; }
  if (appState.magneticSnap) { const k = m.position.getComponent(bd.lk); try { applyMagneticSnapping(m); } catch {} m.position.setComponent(bd.lk, k); stop(); }
  bd.pos = m.position.clone();
  const dv = m.position.clone().sub(bd.main.p0); bd.group.forEach(x => { if (x !== bd.main) x.m.position.copy(x.p0).add(dv); });
  const g = dragGaps(m, new Set(bd.group.map(x => x.m))), wr = editCanvasWrap.getBoundingClientRect(), parts = []; if (g.x !== null) parts.push(`左右距 ${Math.round(g.x)}`); if (g.z !== null) parts.push(`前後距 ${Math.round(g.z)}`);
  const tw = wTouch(bd.B, wShift(bd.boxes, wArr(dv))[bd.mb]);
  dragTip.textContent = (bd.copy ? '複製 · ' : '') + (tw ? (tw > 1 ? '已貼兩面牆 · ' : '已貼牆 · ') : '') + (bd.lk !== 1 ? `離地 ${Math.round(bd.boxes[bd.mb].min[1] + dv.y)} mm` : parts.length ? parts.join(' · ') + ' mm' : `移動 ${Math.round(dv.x)}, ${Math.round(dv.z)} mm`); dragTip.style.left = `${Math.min(wr.width - 190, e.clientX - wr.left + 16)}px`; dragTip.style.top = `${e.clientY - wr.top + 18}px`; dragTip.classList.add('show');
});
function bodyDragEnd(commit) {
  const bd = bodyDrag; if (!bd) return; bodyDrag = null; editOrbit.enabled = true; dragTip.classList.remove('show'); editCanvasWrap.classList.remove('body-dragging'); try { clearSnapGuides(); } catch {}
  if (!bd.on) return; const dv = bd.main.m.position.clone().sub(bd.main.p0);
  bdGhost([]); const rows = bd.group.map(x => { const v = x.m.position.clone().sub(x.p00); return { r: x.r, d: x.d, pos: [r10(x.d.pos[0] + v.x), r10(x.d.pos[1] + v.y), r10(x.d.pos[2] + v.z)], rot: bd.turn && x.d.rot ? [x.m.rotation.x, x.m.rotation.y, x.m.rotation.z] : null }; });
  if (commit && bd.copy) { if (dv.length() > 0.5 || bd.turn) { const it = getCurrentItem(); pushUndoSnapshot('拖曳複製'); appState.selectedObjs = cloneMoved(it, rows); saveLibraryToStorage(); showToast(`已複製 ${rows.length} 件，原本的留在原位`); } }
  else if (commit && (dv.length() > 0.5 || bd.turn)) { pushUndoSnapshot('拖曳移動'); rows.forEach(x => { x.d.pos = x.pos; if (x.rot) x.d.rot = x.rot; }); saveLibraryToStorage(); }
  renderAll(false);
}
window.addEventListener('pointerup', () => bodyDragEnd(true));
window.addEventListener('keydown', (e) => { const bd = bodyDrag; if (!bd?.on || e.key.toLowerCase() !== 'r' || e.ctrlKey || e.metaKey) return; e.preventDefault(); e.stopImmediatePropagation();
  const m = bd.main.m, L = bd.group, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), c = m.position.clone(), un = (B) => ({ min: [0, 1, 2].map(k => Math.min(...B.map(b => b.min[k]))), max: [0, 1, 2].map(k => Math.max(...B.map(b => b.max[k]))) });
  L.forEach(x => { if (x !== bd.main) x.m.position.sub(c).applyQuaternion(q).add(c); if (x.d.rot) x.m.quaternion.premultiply(q); }); bd.turn = true; const v = wAlt ? [0, 0, 0] : wPush(bd.B, un(L.map(x => wMB(x.m)))); L.forEach(x => x.m.position.add(new THREE.Vector3(...v)));
  bd.pos = m.position.clone(); const dv = bd.pos.clone().sub(bd.main.p0); L.forEach(x => { if (x !== bd.main) x.p0 = x.m.position.clone().sub(dv); }); bd.boxes = wShift(L.map(x => wMB(x.m)), wArr(dv.clone().negate())); window.dispatchEvent(new PointerEvent('pointermove', { clientX: bd.ev.clientX, clientY: bd.ev.clientY, buttons: 1, pointerType: 'mouse' })); }, true);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && bodyDrag?.on) { e.preventDefault(); e.stopPropagation(); bodyDragEnd(false); } }, true);

// 46) 參考線：在指定位置畫一條線，拖料靠近會吸附，也可以一鍵把選取的料對上去
var guideOpen = false;
function guideList(item) { if (!Array.isArray(item.guides)) item.guides = []; return item.guides; }
function addGuides(g, item) {
  if (g !== editContentGroup || appState.editStep !== 3) return;
  (item.guides || []).forEach(gd => { if (gd.hide) return; const L = 9000, pts = gd.axis === 'x' ? [new THREE.Vector3(gd.v, 1.5, -L), new THREE.Vector3(gd.v, 1.5, L)] : [new THREE.Vector3(-L, 1.5, gd.v), new THREE.Vector3(L, 1.5, gd.v)];
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9, depthTest: false })); ln.renderOrder = 5; ln.userData.guide = gd.id; g.add(ln); });
}
function guideSnapList() { const it = getCurrentItem(); return (it?.guides || []).filter(x => !x.hide); }
function guideChanged(label, fn) { pushUndoSnapshot(label); fn(); saveLibraryToStorage(); renderAll(false); }
const guidePill = document.createElement('div'); guidePill.id = 'guide-pill'; guidePill.innerHTML = `<button type="button" id="btn-guide" title="在指定位置畫參考線，把料對上去">參考線</button>`; document.getElementById('edit-pills').appendChild(guidePill);
const guidePanel = document.createElement('div'); guidePanel.id = 'guide-panel'; editCanvasWrap.appendChild(guidePanel);
document.getElementById('btn-guide').onclick = () => { guideOpen = !guideOpen; syncGuide(true); };
function syncGuide(s3) {
  guidePill.style.display = s3 ? 'flex' : 'none'; const show = s3 && guideOpen; guidePanel.style.display = show ? 'flex' : 'none'; const item = getCurrentItem(), n = (item?.guides || []).length;
  const b = document.getElementById('btn-guide'); b.textContent = n ? `參考線 ${n}` : '參考線'; b.classList.toggle('on', show); if (!show || !item) return;
  const sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'), one = sel.length === 1 ? objExtent(item, sel[0]) : null, r1 = (v) => Math.round(v * 10) / 10;
  guidePanel.innerHTML = `<div class="left-head"><strong>參考線</strong><span class="row-sub">拖料靠近會自動吸附</span><button type="button" class="left-x" data-g="close" aria-label="關閉">×</button></div>
    <div class="guide-add"><select class="input" id="guide-axis" aria-label="方向"><option value="x">X 紅軸位置（前後線）</option><option value="z">Z 藍軸位置（左右線）</option></select><input class="input num" id="guide-v" type="number" step="1" placeholder="位置 mm" aria-label="位置" /><button type="button" class="btn btn-sm btn-primary" data-g="add">新增</button></div>
    ${one ? `<div class="guide-from"><span class="row-sub">從選取的料畫線，往外偏移</span><input class="input num" id="guide-off" type="number" step="1" value="0" aria-label="偏移 mm" /><span class="row-sub">mm</span><div class="guide-edges"><button type="button" class="btn btn-sm" data-g="edge" data-axis="x" data-side="-1" title="X 較小的那一邊">左邊</button><button type="button" class="btn btn-sm" data-g="edge" data-axis="x" data-side="1" title="X 較大的那一邊">右邊</button><button type="button" class="btn btn-sm" data-g="edge" data-axis="z" data-side="-1" title="Z 較小的那一邊">後邊</button><button type="button" class="btn btn-sm" data-g="edge" data-axis="z" data-side="1" title="Z 較大的那一邊">前邊</button></div></div>` : `<div class="row-sub" style="line-height:1.5;">選一支料，可以直接從它的邊畫線（可加偏移距離）。</div>`}
    <div class="left-list">${guideList(item).map(gd => { const lo = gd.axis === 'x' ? '左' : '後', hi = gd.axis === 'x' ? '右' : '前'; return `<div class="guide-row ${gd.hide ? 'off' : ''}"><div class="guide-top"><span class="guide-ax">${gd.axis.toUpperCase()} =</span><input class="input num" data-g-v="${esc(gd.id)}" type="number" step="1" value="${r1(gd.v)}" aria-label="參考線位置" /><button type="button" class="btn btn-sm btn-ghost" data-g="hide" data-id="${esc(gd.id)}">${gd.hide ? '顯示' : '隱藏'}</button><button type="button" class="btn btn-sm btn-ghost" data-g="del" data-id="${esc(gd.id)}" aria-label="刪除參考線">×</button></div>${sel.length ? `<div class="guide-snap"><span class="row-sub">選取的料</span><button type="button" class="btn btn-sm" data-g="snap" data-id="${esc(gd.id)}" data-m="min">${lo}邊貼線</button><button type="button" class="btn btn-sm" data-g="snap" data-id="${esc(gd.id)}" data-m="mid">中心對線</button><button type="button" class="btn btn-sm" data-g="snap" data-id="${esc(gd.id)}" data-m="max">${hi}邊貼線</button></div>` : ''}</div>`; }).join('') || '<div class="row-sub">還沒有參考線。</div>'}</div>`;
}
guidePanel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]'); if (!b) return; const item = getCurrentItem(), act = b.dataset.g, list = guideList(item), gd = list.find(x => x.id === b.dataset.id);
  if (act === 'close') { guideOpen = false; return syncGuide(true); }
  if (act === 'add') { const v = Number(document.getElementById('guide-v').value); if (document.getElementById('guide-v').value === '' || !Number.isFinite(v)) return showToast('請輸入位置（mm）', 'warning'); const axis = document.getElementById('guide-axis').value; return guideChanged('新增參考線', () => list.push({ id: uid('gd'), axis, v })); }
  if (act === 'edge') { const sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'), x = sel.length === 1 && objExtent(item, sel[0]); if (!x) return; const ai = b.dataset.axis === 'x' ? 0 : 2, side = Number(b.dataset.side), off = Number(document.getElementById('guide-off').value) || 0; const v = Math.round(((side > 0 ? x.max[ai] : x.min[ai]) + side * off) * 10) / 10; return guideChanged('新增參考線', () => list.push({ id: uid('gd'), axis: b.dataset.axis, v })); }
  if (!gd) return;
  if (act === 'del') return guideChanged('刪除參考線', () => { item.guides = list.filter(x => x !== gd); });
  if (act === 'hide') return guideChanged(gd.hide ? '顯示參考線' : '隱藏參考線', () => { if (gd.hide) delete gd.hide; else gd.hide = 1; });
  if (act === 'snap') { const ai = gd.axis === 'x' ? 0 : 2, xs = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer').map(r => objExtent(item, r)).filter(Boolean); if (!xs.length) return; const m = b.dataset.m;
    return guideChanged('對齊參考線', () => xs.forEach(x => { const cur = m === 'min' ? x.min[ai] : m === 'max' ? x.max[ai] : (x.min[ai] + x.max[ai]) / 2; x.d.pos[ai] = Math.round((x.d.pos[ai] + gd.v - cur) * 10) / 10; })); }
});
guidePanel.addEventListener('change', (e) => { const id = e.target.dataset.gV; if (!id) return; const item = getCurrentItem(), gd = guideList(item).find(x => x.id === id), v = Number(e.target.value); if (!gd || !Number.isFinite(v)) return; guideChanged('移動參考線', () => { gd.v = v; }); });
guidePanel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'guide-v') { e.preventDefault(); guidePanel.querySelector('[data-g="add"]').click(); } e.stopPropagation(); });
['pointerdown', 'wheel', 'dblclick', 'contextmenu'].forEach(t => guidePanel.addEventListener(t, (e) => e.stopPropagation()));

document.addEventListener('click', (e) => { if (!e.target.closest('[data-array-go]')) return; if (!appState.selectedObjs.length) return showToast('先選要複製的料，再按「陣列複製」', 'warning'); const b = document.getElementById('btn-array-copy'); if (b) b.click(); });

function arrStep(item, axis, gap) {
  if (document.getElementById('m-arr-mode')?.value !== 'gap') return gap;
  const xs = appState.selectedObjs.map(r => objExtent(item, r)).filter(Boolean); if (!xs.length) return gap;
  const ext = Math.max(...xs.map(x => x.max[axis])) - Math.min(...xs.map(x => x.min[axis])); return gap >= 0 ? gap + ext : gap - ext;
}

// 47) 新增角材的圖示列：放一支（跟著游標，再點一下放下）、兩面之間補一支、貼齊、陣列複製
const palIc = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const palette = document.createElement('div'); palette.id = 'add-palette'; palette.setAttribute('role', 'toolbar'); palette.setAttribute('aria-label', '新增角材');
palette.innerHTML = `<button type="button" data-pal="free" data-tip="放一支角材：選長度後跟著游標，再點一下放下" aria-label="放一支角材">${palIc('<path d="M3 16.5 15.5 9l3 2L6 18.5z"/><path d="M15.5 9v2.5M19 16v5M16.5 18.5h5"/>')}</button><button type="button" data-rel="between" data-tip="兩面之間補一支：點一個面，再點另一個面，長度自動量" aria-label="兩面之間補一支">${palIc('<path d="M4 3.5v17M20 3.5v17"/><path d="M7 10h10v4H7z"/>')}</button><button type="button" data-rel="attach" data-tip="貼齊：先選一支料，再點另一支料的面，就靠上去" aria-label="貼齊">${palIc('<path d="M4.5 3.5v17"/><path d="M7.5 9.5h8v5h-8z"/><path d="M22 12h-4M19.5 10l-2 2 2 2"/>')}</button><button type="button" data-pal="copy" data-tip="複製：點一支料，複本跟著游標，再點一下放下。可直接打距離；放下後打 *3 就同間距連排 3 支" aria-label="複製">${palIc('<path d="M3 6h4v12H3z"/><path d="M10 6h4v12h-4zM17 6h4v12h-4z" stroke-dasharray="2.2 2"/>')}</button>`;
editCanvasWrap.appendChild(palette);
const palFly = document.createElement('div'); palFly.id = 'pal-fly'; editCanvasWrap.appendChild(palFly);
var palFlyOpen = false, palLastLen = '';
function palFlyRender() {
  queueMicrotask(modeSync); const item = getCurrentItem(); palFly.style.display = palFlyOpen && item ? 'flex' : 'none'; palette.querySelector('[data-pal="free"]').classList.toggle('toggled', palFlyOpen); if (!palFlyOpen || !item) return;
  const rawSel = palFly.querySelector('#pal-raw')?.value, raw = item.rawMaterials.find(r => r.id === rawSel) || item.rawMaterials[0];
  if (!raw) { palFly.innerHTML = `<div class="row-sub">請先在步驟 1 新增原料。</div>`; return; }
  const cuts = item.cutRequests.filter(c => c.rawId === raw.id);
  palFly.innerHTML = `<div class="left-head"><strong>放一支角材</strong><span class="row-sub"></span><button type="button" class="left-x" data-pf="close" aria-label="關閉">×</button></div>${item.rawMaterials.length > 1 ? `<select class="input" id="pal-raw" aria-label="原料">${item.rawMaterials.map(r => `<option value="${esc(r.id)}" ${r.id === raw.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>` : ''}
    <div class="pal-chips"><button type="button" class="pal-chip" data-pf="len" data-len="${raw.length}"><span class="left-sw" style="background:${sanitizeColor(raw.color, '#d4a373')}"></span>${raw.length}<small>整支不裁</small></button>${cuts.filter(c => c.targetLength !== raw.length).map(c => { const rem = c.qty - cutPlaced(item, c.id); return `<button type="button" class="pal-chip" data-pf="len" data-len="${c.targetLength}"><span class="left-sw" style="background:${sanitizeColor(c.color, '#e09f3e')}"></span>${c.targetLength}<small>${c.name ? esc(c.name) + ' · ' : ''}${rem > 0 ? `剩 ${rem}` : '再裁一支'}</small></button>`; }).join('')}</div>
    <div class="take-line"><input class="input num" id="pal-len" type="number" min="10" step="1" placeholder="不填＝整支 ${raw.length}mm" value="" aria-label="長度" /><button type="button" class="btn btn-sm btn-primary" data-pf="go">放置</button></div><div class="row-sub" style="line-height:1.5;">點長度，或輸入其他長度（不填就是整支）。<i class="kb-only">角材會跟著游標，點一下放下，R 轉 90°，Esc 取消。</i></div>`;
}
function palTake(v) { const rawId = palFly.querySelector('#pal-raw')?.value; if (String(v ?? '').trim() === '') { const it = getCurrentItem(), rw = it.rawMaterials.find(r => r.id === rawId) || it.rawMaterials[0]; if (rw) v = rw.length; } if (takeLengthOk(v, rawId)) { palFlyOpen = false; palFlyRender(); } }
palette.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="free"]')) { if (palFlyOpen) { palFlyOpen = false; palFlyRender(); } return; } if (relMode) { relMode = null; relSync(); } if (fgCan()) return ghost?.fresh ? endGhost(false) : fgStart(); palFlyOpen = !palFlyOpen; palFlyRender(); if (palFlyOpen && !PHONE_MQ.matches) setTimeout(() => palFly.querySelector('#pal-len')?.focus(), 40); }); // 手機不自動對焦，免得鍵盤跳出來蓋住畫布
palFly.addEventListener('click', (e) => { const b = e.target.closest('[data-pf]'); if (!b) return; if (b.dataset.pf === 'close') { palFlyOpen = false; palFlyRender(); } else if (b.dataset.pf === 'len') palTake(b.dataset.len); else if (b.dataset.pf === 'go') palTake(palFly.querySelector('#pal-len').value); });
palFly.addEventListener('change', (e) => { if (e.target.id === 'pal-raw') palFlyRender(); });
palFly.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'pal-len') { e.preventDefault(); palTake(e.target.value); } else if (e.key === 'Escape') { palFlyOpen = false; palFlyRender(); } e.stopPropagation(); });
['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu'].forEach(t => { palette.addEventListener(t, (e) => e.stopPropagation()); palFly.addEventListener(t, (e) => e.stopPropagation()); });
function syncPalette(s3) { palette.style.display = s3 ? 'grid' : 'none'; if (!s3 && palFlyOpen) palFlyOpen = false; palFlyRender(); modeSync(); }

// 48) 選面時的回饋：游標移到哪個面，那個面就亮起來；已選的第一個面保持標示
function relFaceMake(color, op) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthTest: false })); m.renderOrder = 6; m.visible = false; m.matrixAutoUpdate = false; editScene.add(m); return m; }
const relHover = relFaceMake(0xff7a1a, 0.6), relPicked = relFaceMake(0x2563eb, 0.6);
function relFaceShow(mesh, h) {
  const o = h && h.hit.object, pr = o?.geometry?.parameters, f = h?.hit.face; if (!pr || !f || pr.width === undefined) { mesh.visible = false; return; }
  const dims = [pr.width, pr.height, pr.depth], n = [f.normal.x, f.normal.y, f.normal.z], an = n.map(Math.abs), k = an.indexOf(Math.max(...an)), sgn = n[k] >= 0 ? 1 : -1, sc = dims.slice(), pos = [0, 0, 0]; sc[k] = 2; pos[k] = sgn * (dims[k] / 2 + 1);
  o.updateMatrixWorld(true); mesh.matrix.copy(o.matrixWorld).multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion(), new THREE.Vector3(...sc))); mesh.matrixWorldNeedsUpdate = true; mesh.visible = true;
}
editRenderer.domElement.addEventListener('pointermove', (e) => {
  if (!relMode || e.buttons) { if (relHover.visible) relHover.visible = false; return; }
  const h = relHit(e, true), self = h && relMode.type === 'attach' && relSame(relMeshOf(relMode.ref), h.root); relFaceShow(relHover, self ? null : h); clearTip();
});
editRenderer.domElement.addEventListener('pointerleave', () => { relHover.visible = false; });

// 49) 走過一遍後的修正：細長的料不好點 → 點擊有容許範圍；放料／拖料時會對齊其他料的端部
const TOL_TOUCH = [[0, 0], ...[5, 9, 13, 17, 22].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(i => [r * Math.cos(i * Math.PI / 4), r * Math.sin(i * Math.PI / 4)]))];
function tolPick(e, list, rec, max = 99) {
  const rect = editRenderer.domElement.getBoundingClientRect(), set = (dx, dy) => { pointer.x = ((e.clientX + dx - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY + dy - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera); };
  for (const [dx, dy] of e.pointerType === 'touch' ? TOL_TOUCH.filter(p => Math.hypot(p[0], p[1]) <= max) : [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, 7], [7, -7], [-7, -7]]) { set(dx, dy); const h = raycaster.intersectObjects(list, rec); if (h.length) return h; }
  set(0, 0); return [];
}
function farAlign(dragObj, dragBox, selSet, tx, tz) {
  for (const o of editContentGroup.children) { const k = o.userData?.kind; if (o === dragObj || (k !== 'wood' && k !== 'layer') || selSet.has(selKey(k, o.userData.id))) continue; const b = new THREE.Box3().setFromObject(o);
    tx(b.min.x - dragBox.min.x, b.min.x); tx(b.max.x - dragBox.max.x, b.max.x); tz(b.min.z - dragBox.min.z, b.min.z); tz(b.max.z - dragBox.max.z, b.max.z); }
}

// 50) 目前狀態一眼看得出來：圖示列最上面是「選取」，旁邊的標籤寫著現在點下去會做什麼
palette.insertAdjacentHTML('afterbegin', `<button type="button" data-pal="select" data-tip="選取／移動：點料選取，按住拖曳移動，拖空白處轉視角" aria-label="選取">${palIc('<path d="M5 3.5l13 8-5.6 1.3L15.6 19l-2.4 1.2-3.1-6.1L6 18z"/>')}</button><span class="pal-sep"></span>`);
const modeChip = document.createElement('div'); modeChip.id = 'mode-chip'; editCanvasWrap.appendChild(modeChip);
function modeNow() {
  if (typeof tl !== 'undefined' && tl) return tl.stage === 'pick' ? ['rel', '鋪滿', '把游標移到板材上，點靠近要當起點的那個角'] : ['rel', '鋪滿中', '拖兩個箭頭的圓球決定範圍，或在面板輸入尺寸。Enter 確定'];
  if (appState.splitMode) return ['rel', '拆步驟', '整個結構都顯示。選取要一起施作的料，再按「拆成新步驟」或移入既有步驟'];
  if (wl) return ['rel', '貼牆放料', '游標移到牆面上，點一下放一支貼牆的角材 · 打數字改離地高度，打了就套用'];
  if (st) return st.stage === 'pick' ? ['rel', '拉伸', '點料靠近要動的那一端，往外移＝拉長、往內移＝縮短'] : ['rel', '拉伸中', '綠＝變長、橘＝平移。打距離按 Enter，或點一下確定'];
  if (cp) return cp.stage === 'pick' ? ['rel', '複製', '點要複製的料（點的位置就是抓取點）'] : cp.stage === 'move' ? ['rel', cp.moveOnly ? '移動中' : '複製中', `點一下放下，或打距離按 Enter · 按 Ctrl 改成${cp.moveOnly ? '複製' : '只移動'}`] : ['rel', '已複製', '打 *3 連排 3 支 · 打數字改距離 · 再點一支料繼續複製'];
  if (ghost) return ['place', '放置中', '移動游標定位，點一下放下'];
  if (bodyDrag?.on) return ['select', bodyDrag.copy ? '複製中' : '移動中', `放開就定位 · 打數字按 Enter＝照拖的方向移這段距離 · 按一下 Ctrl ${bodyDrag.copy ? '改回移動' : '變成複製'} · R 轉 90° · 按住 Alt 可穿牆`];
  if (relMode) return relMode.type === 'attach' ? ['rel', '貼齊', '點另一支料的面'] : ['rel', '兩面間補一支', !relMode.a ? '點第一個面' : '點第二個面'];
  if (palFlyOpen) return ['place', '放一支角材', '選長度'];
  const t = appState.assemblyTool; if (t === 'fastener') return ['tool', '固定點', '點在料的表面放置']; if (t === 'note') return ['tool', '備忘', '點在料上留言']; if (t === 'dim') return ['tool', '尺寸', '點兩個點量距離']; if (t === 'paint') return ['tool', '順序畫筆', '依序點料排順序']; if (t === 'rotate') return ['select', '旋轉', '點料選取，拖圓環旋轉'];
  const ns = appState.selectedObjs.length; return ['select', '選取／移動', ns > 1 ? `已選 ${ns} 件 · 拖曳一起移動 · Ctrl+C 複製、Ctrl+V 貼上` : '點料選取 · Shift＋點＝多選 · Shift＋拖＝框選 · Ctrl+C／V 複製貼上'];
}
function modeSync() {
  const s3 = appState.viewMode === 'edit' && appState.editStep === 3; modeChip.style.display = s3 ? 'flex' : 'none'; if (!s3) return; const [kind, name, hint] = modeNow();
  modeChip.dataset.kind = kind; modeChip.innerHTML = `<strong>${name}</strong><span>${hint}</span>${kind === 'select' && name === '選取／移動' ? '' : '<kbd>Esc 或空白鍵回到選取</kbd>'}`;
  palette.querySelector('[data-pal="select"]').classList.toggle('toggled', kind === 'select' && appState.assemblyTool === 'translate'); palette.querySelectorAll('[data-ptool]').forEach(b => b.classList.toggle('toggled', !cp && !relMode && !ghost && appState.assemblyTool === b.dataset.ptool)); palette.querySelector('[data-pal="guide"]')?.classList.toggle('toggled', !!guideOpen); palette.querySelector('[data-pal="copy"]')?.classList.toggle('toggled', !!cp); palette.querySelector('[data-pal="stretch"]')?.classList.toggle('toggled', !!st); 
}
palette.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="select"]')) return; cpEnd(); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (appState.assemblyTool !== 'translate') setTool('translate'); modeSync(); }, true);
new MutationObserver(() => modeSync()).observe(ghostBanner, { attributes: true, attributeFilter: ['class'] });
window.addEventListener('pointerup', () => queueMicrotask(modeSync)); window.addEventListener('keyup', () => queueMicrotask(modeSync));

// 51) 吸附距離跟著畫面縮放：畫面上約 9 像素內就吸過去（縮得再小也對得準），最少 15mm
function snapTol(obj) {
  try { const p = new THREE.Vector3(); obj.getWorldPosition(p); const d = editCamera.position.distanceTo(p), h = editRenderer.domElement.clientHeight || 600;
    const perPx = editCamera.isPerspectiveCamera ? 2 * d * Math.tan(THREE.MathUtils.degToRad(editCamera.fov) / 2) / h : (editCamera.top - editCamera.bottom) / editCamera.zoom / h;
    return Math.min(400, Math.max(15, perPx * (byTouch() ? 14 : 9))); } catch { return 15; }
}

// 52) 陣列複製：視窗靠邊、不遮畫面，3D 上直接預覽會複製到哪裡（藍色半透明＋箭頭）
const arrPrev = new THREE.Group(); arrPrev.userData.preview = true; editScene.add(arrPrev);
function arrPrevClear() { while (arrPrev.children.length) { const c = arrPrev.children.pop(); c.geometry?.dispose?.(); c.material?.dispose?.(); } }
function arrPrevDraw() {
  arrPrevClear(); const ax = document.getElementById('m-arr-axis'); if (!ax) return;
  const item = getCurrentItem(), axis = Number(ax.value), count = Math.max(1, Math.min(50, Math.round(Number(document.getElementById('m-arr-cnt').value) || 1))), gap = Number(document.getElementById('m-arr-gap').value) || 0, step = arrStep(item, axis, gap);
  const dir = new THREE.Vector3(axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0), box = new THREE.Box3(), mat = () => new THREE.MeshBasicMaterial({ color: 0x2f7df6, transparent: true, opacity: 0.42, depthWrite: false });
  appState.selectedObjs.forEach(r => { const root = relMeshOf(r); if (!root) return; root.updateMatrixWorld(true); box.expandByObject(root);
    root.traverse(m => { if (!m.isMesh || !m.geometry) return; for (let i = 1; i <= count; i++) { const g = new THREE.Mesh(m.geometry.clone(), mat()); g.applyMatrix4(m.matrixWorld); g.position.addScaledVector(dir, step * i); arrPrev.add(g); } }); });
  if (!box.isEmpty() && Math.abs(step) > 0.5) { const c = box.getCenter(new THREE.Vector3()), len = Math.abs(step) * count; c.y = box.max.y + 30;
    const ar = new THREE.ArrowHelper(dir.clone().multiplyScalar(Math.sign(step)), c, len, AXC[axis], Math.min(160, len * 0.3), Math.min(90, len * 0.16)); ar.traverse(o => { if (o.material) { o.material.depthTest = false; } o.renderOrder = 999; }); arrPrev.add(ar); }
  if (arrPrev.children.length) { arrPrev.updateMatrixWorld(true); const pb = new THREE.Box3(); arrPrev.children.forEach(c => { if (c.isMesh) pb.expandByObject(c); }); pb.union(box);
    const out = () => { editCamera.updateMatrixWorld(true); const pts = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? pb.max.x : pb.min.x, i & 2 ? pb.max.y : pb.min.y, i & 4 ? pb.max.z : pb.min.z).project(editCamera)); return pts.some(v => Math.abs(v.x) > 0.8 || Math.abs(v.y) > 0.72 || v.z > 1); };
    if (out()) { const off = editCamera.position.clone().sub(editOrbit.target); editOrbit.target.copy(pb.getCenter(new THREE.Vector3())); editCamera.position.copy(editOrbit.target).add(off); for (let i = 0; i < 14 && out(); i++) { off.multiplyScalar(1.12); editCamera.position.copy(editOrbit.target).add(off); } editOrbit.update(); } }
  const note = document.getElementById('m-arr-note'); if (note) note.textContent = `畫面上藍色的就是會多出來的 ${count} 組，箭頭是排列方向。每組中心相距 ${Math.round(Math.abs(step))}mm。`; ax.style.boxShadow = `inset 4px 0 0 ${AXS[axis]}`;
}
function arrModalSetup() {
  const ax = document.getElementById('m-arr-axis'); if (!ax || ax.dataset.ready) return; ax.dataset.ready = '1'; modalBackdrop.classList.add('side-modal'); arrCam = { p: editCamera.position.clone(), t: editOrbit.target.clone() };
  const item = getCurrentItem(), xs = appState.selectedObjs.map(r => objExtent(item, r)).filter(Boolean);
  if (xs.length) { const e = [0, 1, 2].map(a => Math.max(...xs.map(x => x.max[a])) - Math.min(...xs.map(x => x.min[a]))), long = e[0] >= e[2] ? 0 : 2, side = long === 0 ? 2 : 0;
    const nm = a => a === 0 ? 'X 紅色軸' : 'Z 藍色軸'; ax.options[long].textContent = `沿著料長方向接下去（${nm(long)}）`; ax.options[side].textContent = `往旁邊並排（${nm(side)}）`; ax.options[1].textContent = '往上疊（Y 綠色軸）'; ax.value = String(side); }
  const sub = modalDialog.querySelector('.modal-body > .row-sub'); if (sub) { sub.insertAdjacentHTML('beforebegin', '<button type="button" class="btn btn-sm" id="m-arr-flip" style="margin-top:10px;">⇄ 換到另一邊排</button><div class="row-sub" id="m-arr-note" style="color:#2f7df6;font-weight:600;"></div>'); sub.textContent = '只複製一支就把複本數填 1。步驟 2 的裁切和步驟 1 的備料會自動補上。'; }
  document.getElementById('m-arr-flip')?.addEventListener('click', () => { const g = document.getElementById('m-arr-gap'); g.value = String(-(Number(g.value) || 0)); arrPrevDraw(); });
  modalDialog.addEventListener('input', arrPrevDraw); modalDialog.addEventListener('change', arrPrevDraw); arrPrevDraw();
}
new MutationObserver(() => { if (document.getElementById('m-arr-axis')) arrModalSetup(); else { modalBackdrop.classList.remove('side-modal'); arrPrevClear(); if (arrCam) { editCamera.position.copy(arrCam.p); editOrbit.target.copy(arrCam.t); editOrbit.update(); arrCam = null; } } }).observe(modalDialog, { childList: true });

// 53) 座標軸顏色：畫面角落有跟著視角轉的指示（X 紅、Y 綠、Z 藍），屬性欄的 X/Y/Z 也用同色
var AXC = [0xe5484d, 0x30a46c, 0x3b82f6], AXS = ['#e5484d', '#30a46c', '#3b82f6'];
const axisGz = document.createElement('div'); axisGz.id = 'axis-gizmo'; axisGz.innerHTML = '<svg viewBox="-50 -50 100 100" width="92" height="92" aria-label="座標軸方向"></svg><div class="ax-leg"><span style="color:#e5484d">X 左右</span><span style="color:#30a46c">Y 上下</span><span style="color:#3b82f6">Z 前後</span></div>'; editCanvasWrap.appendChild(axisGz);
var axisGzKey = '';
function axisGzTick() {
  requestAnimationFrame(axisGzTick); if (appState.viewMode !== 'edit') return; const q = editCamera.quaternion, key = [q.x, q.y, q.z, q.w].map(v => v.toFixed(3)).join(); if (key === axisGzKey) return; axisGzKey = key;
  const inv = q.clone().invert(), ax = [[1, 0, 0, 'X'], [0, 1, 0, 'Y'], [0, 0, 1, 'Z']].map(([x, y, z, n], i) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(inv); return { n, i, x: v.x * 30, y: -v.y * 30, d: v.z }; }).sort((a, b) => a.d - b.d);
  axisGz.querySelector('svg').innerHTML = ax.map(a => `<line x1="0" y1="0" x2="${a.x.toFixed(1)}" y2="${a.y.toFixed(1)}" stroke="${AXS[a.i]}" stroke-width="3.2" stroke-linecap="round"/><circle cx="${(a.x * 1.32).toFixed(1)}" cy="${(a.y * 1.32).toFixed(1)}" r="8" fill="${AXS[a.i]}"/><text x="${(a.x * 1.32).toFixed(1)}" y="${(a.y * 1.32 + 3.6).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${a.n}</text>`).join('');
}
requestAnimationFrame(axisGzTick);
function axisTint() { document.querySelectorAll('#right-inspector label, #guide-panel label').forEach(l => { if (l.dataset.ax) return; const m = /^(?:旋轉\s*)?([XYZ])\b/.exec(l.textContent.trim()); l.dataset.ax = m ? m[1] : '-'; if (m) { l.style.color = AXS['XYZ'.indexOf(m[1])]; l.style.fontWeight = '700'; } }); }
new MutationObserver(axisTint).observe(document.getElementById('right-inspector'), { childList: true, subtree: true }); axisTint();

var arrCam = null;
// 54) 複製（借鏡 SketchUp 的移動複製）：點料 → 複本跟著游標 → 虛線標出從哪到哪、在哪個顏色的軸上 → 點一下放下
//     移動中直接打數字＋Enter＝指定距離；放下後打 *3＝同間距連排 3 支、/3＝中間等分 3 支、打數字＝改距離
var cp = null;
const cpG = new THREE.Group(); editScene.add(cpG);
const cpTip = document.createElement('div'); cpTip.id = 'cp-tip'; editCanvasWrap.appendChild(cpTip);
function cpClearG() { while (cpG.children.length) { const c = cpG.children.pop(); c.traverse?.(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); } }
function cpEnd() { if (!cp) return; cp = null; cpClearG(); cpTip.classList.remove('show'); editCanvasWrap.classList.remove('cp-on'); modeSync(); }
function cpStart() {
  stEnd(); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (palFlyOpen) { palFlyOpen = false; palFlyRender(); } if (appState.assemblyTool !== 'translate') setTool('translate');
  cp = { stage: 'pick', typed: '' }; editCanvasWrap.classList.add('cp-on'); cpClearG(); modeSync();
}
function cpRay(e) { const rect = editRenderer.domElement.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera); return rect; }
function cpScreen(v, rect) { const p = v.clone().project(editCamera); return [(p.x + 1) / 2 * rect.width + rect.left, (1 - p.y) / 2 * rect.height + rect.top]; }
function cpPick(e) {
  const h = e.pick || relHit(e, false); if (!h) return false; const ref = { kind: h.root.userData.kind, id: h.root.userData.id };
  const refs = appState.selectedObjs.some(s => s.kind === ref.kind && s.id === ref.id) ? appState.selectedObjs.filter(s => s.kind === 'wood' || s.kind === 'layer') : [ref];
  try { transformControls.detach(); } catch {} document.activeElement?.blur?.();
  cp = { stage: 'move', typed: '', refs, p0: h.hit.point.clone(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -h.hit.point.y), vec: new THREE.Vector3(), lock: null, mx: e.clientX, my: e.clientY };
  cpDraw(); modeSync(); return true;
}
function cpDraw() {
  cpClearG(); if (!cp || cp.stage === 'pick') return; const n = cp.n || 1, div = cp.stage === 'done' && cp.div;
  if (cp.stage === 'move') { const mat = () => new THREE.MeshBasicMaterial({ color: cp.moveOnly ? 0xf08a24 : 0x2f7df6, transparent: true, opacity: 0.45, depthWrite: false });
    cp.refs.forEach(r => { const root = relMeshOf(r); if (!root) return; root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh || !m.geometry) return; for (let i = 1; i <= n; i++) { const g = new THREE.Mesh(m.geometry.clone(), mat()); g.applyMatrix4(m.matrixWorld); g.position.addScaledVector(cp.vec, i); cpG.add(g); } }); }); }
  const a = cp.p0, b = cp.p0.clone().addScaledVector(cp.vec, div ? 1 : n), col = cp.lock === 'x' ? AXC[0] : cp.lock === 'y' ? AXC[1] : cp.lock === 'z' ? AXC[2] : 0x555555;
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]), ln = new THREE.Line(geo, new THREE.LineDashedMaterial({ color: col, dashSize: 40, gapSize: 26, depthTest: false })); ln.computeLineDistances(); ln.renderOrder = 998; cpG.add(ln);
  const dot = r => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color: col, depthTest: false })); d.renderOrder = 999; return d; }, sz = snapTol(relMeshOf(cp.refs[0]) || cpG) / 9 * 4;
  const steps = div ? n : n; for (let i = 0; i <= steps; i++) { const d = dot(sz); d.position.copy(a).addScaledVector(cp.vec, div ? i / n : i); cpG.add(d); }
}
function cpTipShow() {
  if (!cp || cp.stage === 'pick') { cpTip.classList.remove('show'); return; } const wr = editCanvasWrap.getBoundingClientRect(), len = Math.round(cp.vec.length());
  const ax = cp.lock === 'x' ? '<b style="color:#ff8a8f">在紅色軸上（X）</b>' : cp.lock === 'z' ? '<b style="color:#8ab8ff">在藍色軸上（Z）</b>' : cp.lock === 'y' ? '<b style="color:#86d99b">在綠色軸上（上下）</b>' : '自由方向';
  cpTip.innerHTML = cp.typed ? `輸入：<b>${esc(cp.typed)}</b>　按 Enter 確認` : cp.stage === 'move' ? `${cp.moveOnly ? '移動' : '複製'} · ${ax} · ${len} mm${cp.butt ? ' · 剛好緊接在旁邊' : ''}` : `${ax} · 間距 ${cp.div ? Math.round(len / cp.n) : len} mm × ${cp.n} 支`;
  cpTip.style.left = `${Math.max(8, Math.min(wr.width - 230, cp.mx - wr.left + 18))}px`; cpTip.style.top = `${Math.max(8, cp.my - wr.top + 20)}px`; cpTip.classList.add('show');
}
function cpMove(e) {
  cp.mx = e.clientX; cp.my = e.clientY; const rect = cpRay(e), q = new THREE.Vector3(); if (!raycaster.ray.intersectPlane(cp.plane, q) || Math.abs(q.x) > 30000 || Math.abs(q.z) > 30000) return;
  const d = q.sub(cp.p0); d.y = 0; let lock = null;
  if (e.shiftKey && cp.lock) lock = cp.lock; else { const sx = cpScreen(cp.p0.clone().add(new THREE.Vector3(d.x, 0, 0)), rect), sz = cpScreen(cp.p0.clone().add(new THREE.Vector3(0, 0, d.z)), rect), dx = Math.hypot(sx[0] - e.clientX, sx[1] - e.clientY), dz = Math.hypot(sz[0] - e.clientY * 0 - e.clientX, sz[1] - e.clientY); if (Math.min(dx, dz) < (cp.touch ? 1e9 : 14)) lock = dx <= dz ? 'x' : 'z'; }
  if (lock === 'x') d.z = 0; if (lock === 'z') d.x = 0; d.x = Math.round(d.x); d.z = Math.round(d.z); cp.butt = false;
  if (lock) { const bx = new THREE.Box3(); cp.refs.forEach(r => { const m = relMeshOf(r); if (m) bx.expandByObject(m); }); const ext = bx.max[lock] - bx.min[lock], tol = snapTol(relMeshOf(cp.refs[0]) || cpG); if (Math.abs(Math.abs(d[lock]) - ext) <= tol) { d[lock] = Math.sign(d[lock]) * Math.round(ext * 10) / 10; cp.butt = true; } }
  cp.lock = lock; cp.vec.copy(d); cpDraw(); cpTipShow();
}
function cpCreate(vec, n, div) {
  const item = getCurrentItem(); pushUndoSnapshot(n > 1 ? `複製 ×${n}` : '複製'); const created = [];
  for (let i = 1; i <= n; i++) { const k = div ? i / n : i; cp.refs.forEach(ref => { const src = getObjectData(item, ref); if (!src) return; const c = JSON.parse(JSON.stringify(src)); c.pos = [Math.round((src.pos[0] + vec.x * k) * 10) / 10, src.pos[1], Math.round((src.pos[2] + vec.z * k) * 10) / 10]; c.stepId = appState.activeSubStepId;
    if (ref.kind === 'wood') { c.instanceId = uid('inst'); item.assemblyItems.push(c); created.push({ kind: 'wood', id: c.instanceId }); } else if (ref.kind === 'layer') { c.id = uid('layer'); item.extraLayers.push(c); created.push({ kind: 'layer', id: c.id }); } }); }
  appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); try { transformControls.detach(); } catch {} return created.length;
}
function cpCommit(vec, n, div) {
  if (vec.length() < 1) return showToast('還沒移動，請把複本拉開一點或輸入距離', 'warning');
  if (cp.moveOnly) { const item = getCurrentItem(); pushUndoSnapshot('移動'); cp.refs.forEach(ref => { const d = getObjectData(item, ref); if (d) d.pos = [Math.round((d.pos[0] + vec.x) * 10) / 10, Math.round((d.pos[1] + vec.y) * 10) / 10, Math.round((d.pos[2] + vec.z) * 10) / 10]; }); saveLibraryToStorage(); renderAll(false); showToast(`已移動 ${Math.round(vec.length())}mm`); return cpEnd(); }
  const k = cpCreate(vec, n, div); cp.stage = 'done'; cp.vec = vec.clone(); cp.n = n; cp.div = !!div; cp.typed = ''; cpDraw(); cpTipShow(); modeSync();
  showToast(n > 1 ? `已複製 ${k} 件（間距 ${Math.round(vec.length() / (div ? n : 1))}mm）` : `已複製，距離 ${Math.round(vec.length())}mm${byTouch() ? '' : '。打 *3 可連排 3 支'}`);
}
function cpEnter() {
  const t = cp.typed.trim(); cp.typed = ''; let m;
  if (cp.stage === 'move') { const L = Number(t); if (!t || !isFinite(L) || Math.abs(L) < 1) return cpTipShow(); const dir = cp.vec.length() > 0.5 ? cp.vec.clone().normalize() : new THREE.Vector3(cp.lock === 'z' ? 0 : 1, 0, cp.lock === 'z' ? 1 : 0); if (!cp.lock) cp.lock = Math.abs(dir.x) > 0.999 ? 'x' : Math.abs(dir.z) > 0.999 ? 'z' : null; return cpCommit(dir.multiplyScalar(L), 1, false); }
  if (!t) return cpTipShow(); const base = cp.div ? cp.vec.clone() : cp.vec.clone(), redo = (vec, n, div) => { performUndo(); cpCommit(vec, n, div); };
  if ((m = /^[*xX×](\d{1,2})$/.exec(t))) return redo(cp.div ? base.multiplyScalar(1 / cp.n) : base, Math.max(1, Math.min(50, +m[1])), false);
  if ((m = /^\/(\d{1,2})$/.exec(t))) return redo(cp.div ? base : base.multiplyScalar(cp.n), Math.max(1, Math.min(50, +m[1])), true);
  const L = Number(t); if (isFinite(L) && Math.abs(L) >= 1) { const unit = (cp.div ? base.multiplyScalar(1 / cp.n) : base).normalize().multiplyScalar(L); return redo(unit, cp.n, false); }
  showToast('看不懂這個輸入。可以打距離（例如 450）、*3 或 /3', 'warning'); cpTipShow();
}
document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="copy"]')) return; if (cp) cpEnd(); else cpStart(); });
var cpEat = false;
window.addEventListener('pointerdown', (e) => {
  cpEat = false; // 手指滑動後不會有 click，所以每次按下都重新計，免得下一次點擊被吃掉
  if (!cp && e.button === 0 && e.ctrlKey && !e.shiftKey && !e.altKey && e.target === editRenderer.domElement && appState.viewMode === 'edit' && appState.editStep === 3 && appState.assemblyTool === 'translate' && !relMode && !ghost && relHit(e, false)) { cpStart(); e.stopPropagation(); e.preventDefault(); cpEat = true; cpPick(e); return; }
  if (e.pointerType === 'touch') return; if (!cp || e.button !== 0 || e.target !== editRenderer.domElement) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return cpEnd();
  e.stopPropagation(); e.preventDefault(); cpEat = true;
  if (cp.stage === 'move') { cpMove(e); return cpCommit(cp.vec.clone(), 1, false); }
  if (!cpPick(e)) { if (cp.stage === 'done') cpEnd(); else showToast('請點在要複製的料上', 'warning'); }
}, true);
['pointerup', 'click', 'dblclick'].forEach(t => window.addEventListener(t, (e) => { if (cpEat && e.target === editRenderer.domElement) { e.stopPropagation(); e.preventDefault(); if (t === 'click') cpEat = false; } }, true));
window.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; if (cp && cp.stage === 'move' && !e.buttons) cpMove(e); else if (cp && cp.stage === 'done') { cp.mx = e.clientX; cp.my = e.clientY; } });
window.addEventListener('keydown', (e) => {
  if (!cp) return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; if ((e.ctrlKey && e.key !== 'Control') || e.metaKey || e.altKey) return;
  if (e.key === 'Control' && cp.stage === 'move' && !e.repeat) { cp.moveOnly = !cp.moveOnly; cpDraw(); cpTipShow(); return modeSync(); }
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return cpEnd(); }
  if (cp.stage === 'pick') return;
  if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); return cpEnter(); }
  if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); cp.typed = cp.typed.slice(0, -1); return cpTipShow(); }
  if (/^[0-9.\-*xX\/]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); if (cp.typed.length < 8) cp.typed += e.key; cpTipShow(); }
}, true);

// 55) 所有工具集中在同一個圖示工具列（兩欄、分組），上方不再另外放文字按鈕
(function () {
  const mk = (attr, tip, inner) => `<button type="button" ${attr} data-tip="${tip}" aria-label="${tip.split('：')[0]}">${palIc(inner)}</button>`, sep = '<span class="pal-sep"></span>';
  const keep = sel => palette.querySelector(sel).outerHTML;
  const sel = keep('[data-pal="select"]'), free = keep('[data-pal="free"]'), btw = keep('[data-rel="between"]'), att = keep('[data-rel="attach"]'), cpy = keep('[data-pal="copy"]');
  palette.innerHTML = sel
    + mk('data-ptool="rotate"', '旋轉 (E)：點料選取，拖圓環旋轉；屬性欄可一鍵轉 90°', '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>')
    + cpy
    + mk('data-pal="array"', '等距陣列：先選料，再用表單指定方向、間距、數量（3D 會預覽）', '<path d="M3 5h4v4H3zM10 5h4v4h-4zM17 5h4v4h-4zM3 15h4v4H3zM10 15h4v4h-4zM17 15h4v4h-4z"/>')
    + sep + free + btw + att
    + mk('data-pal="guide"', '參考線：畫一條線，拖料靠近會自動對齊', '<path d="M4 20 20 4" stroke-dasharray="3 2.6"/><path d="M4 4v4M2 6h4M18 18h4M20 16v4"/>')
    + sep
    + mk('data-ptool="fastener"', '固定點：點在料的表面，標出釘或鎖的位置（可不標）', '<path d="M12 3v11"/><path d="M8 3h8"/><path d="M9 14h6l-3 7z"/>')
    + mk('data-ptool="note"', '備忘 (N)：點在料上留一則施工備註', '<path d="M5 4h14v11H11l-4 4v-4H5z"/><path d="M8.5 8h7M8.5 11h4.5"/>')
    + mk('data-ptool="dim"', '尺寸 (M)：依序點兩個面，拉出尺寸標線', '<path d="M3 8v8M21 8v8M3 12h18"/><path d="M6 10l-3 2 3 2M18 10l3 2-3 2"/>')
    + mk('data-ptool="paint"', '順序畫筆 (O)：點料，把它歸到目前選中的步驟', '<path d="M4 20l4.5-1 10-10-3.5-3.5-10 10z"/><path d="M13.5 7l3.5 3.5"/>');
  palette.setAttribute('aria-label', '工具');
  palette.querySelector('[data-pal="select"]').dataset.tip = '選取／移動 (W)：點料選取，按住拖曳移動。Ctrl＋點料＝複製';
})();
palette.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ptool],[data-pal="guide"],[data-pal="array"]'); if (!b) return;
  if (b.dataset.pal === 'guide') { document.getElementById('btn-guide')?.click(); return queueMicrotask(modeSync); }
  if (b.dataset.pal === 'array') { if (!appState.selectedObjs.length) return showToast('先用選取工具點要複製的料，再按等距陣列', 'warning'); return document.getElementById('btn-array-copy')?.click(); }
  cpEnd(); stEnd(); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } setTool(b.dataset.ptool); modeSync();
});

// 56) Ctrl+C / Ctrl+V：複製選取的料（可多選），貼上時整組跟著游標，點一下放下（之後一樣可打 *n）
var cpClip = null, cpLast = null;
window.addEventListener('pointermove', (e) => { if (e.target === editRenderer.domElement) cpLast = { x: e.clientX, y: e.clientY }; }, true);
function cpPaste() {
  const item = getCurrentItem(), refs = (cpClip || []).filter(r => getObjectData(item, r) && relMeshOf(r)); if (!refs.length) return showToast(cpClip ? '剛才複製的料已經不在這一步了，請重新選取再按 Ctrl+C' : '還沒複製任何東西。先選料再按 Ctrl+C', 'warning');
  cpStart(); const bx = new THREE.Box3(); refs.forEach(r => bx.expandByObject(relMeshOf(r))); const c = bx.getCenter(new THREE.Vector3()); c.y = bx.min.y;
  try { transformControls.detach(); } catch {} const rect = editRenderer.domElement.getBoundingClientRect(), m = cpLast || { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  cp = { stage: 'move', typed: '', refs, p0: c, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -c.y), vec: new THREE.Vector3(), lock: null, mx: m.x, my: m.y };
  cpMove({ clientX: m.x, clientY: m.y, shiftKey: false }); modeSync();
}
window.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return; const k = e.key.toLowerCase(); if (k !== 'c' && k !== 'v') return;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || modalBackdrop.classList.contains('open')) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; if (String(window.getSelection?.() || '').trim()) return;
  if (k === 'c') { const refs = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'); if (!refs.length) return showToast('先選要複製的料（Shift＋點可多選），再按 Ctrl+C', 'warning'); e.preventDefault(); e.stopPropagation(); cpClip = refs.map(r => ({ kind: r.kind, id: r.id })); showToast(`已複製 ${refs.length} 件，按 Ctrl+V 貼上`); }
  else { e.preventDefault(); e.stopPropagation(); cpPaste(); }
}, true);

// 57) Esc 或空白鍵：離開目前的工具，回到選取
function toSelectTool() { cpEnd(); stEnd(); tlEnd(); wlEnd(); if (appState.splitMode) splitSet(false); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (palFlyOpen) { palFlyOpen = false; palFlyRender(); } if (appState.assemblyTool !== 'translate') setTool('translate'); modeSync(); }
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' && e.key !== ' ') return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || modalBackdrop.classList.contains('open')) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (e.key === ' ' && tg?.matches?.('button:focus-visible,[role=button]:focus-visible')) return;
  if (e.key === ' ') { e.preventDefault(); e.stopPropagation(); document.activeElement?.blur?.(); if (bodyDrag?.on) return; return toSelectTool(); }
  if (tl) { e.preventDefault(); e.stopPropagation(); return tlEnd(); }
  if (cp || st || ghost || relMode || bodyDrag?.on || palFlyOpen) return;
  if (appState.assemblyTool !== 'translate') { e.preventDefault(); e.stopPropagation(); toSelectTool(); }
}, true);

// 58) 拉伸（保持連接關係）：點一個面往外推拉。切面外側的料整支平移、橫跨切面且同方向的料變長、內側不動。
//     角材只改長度（斷面不變），上限是原料規格長度；板材只改長或寬（厚度不變），上限是備料板的尺寸。
var st = null;
const stG = new THREE.Group(); editScene.add(stG);
const stTip = document.createElement('div'); stTip.id = 'st-tip'; stTip.className = 'cp-tipbox'; editCanvasWrap.appendChild(stTip);
palette.querySelector('[data-pal="array"]').insertAdjacentHTML('afterend', `<button type="button" data-pal="stretch" data-tip="拉伸／縮短：點料靠近要動的那一端，往外拉變長、往內推變短。接在一起的料會跟著變或移動，連接關係不變。變長最多到材料規格尺寸" aria-label="拉伸">${palIc('<path d="M4 5v14M20 5v14"/><path d="M7.5 12h9M10 9.5 7.5 12l2.5 2.5M14 9.5l2.5 2.5-2.5 2.5"/>')}</button>`);
function stClearG() { while (stG.children.length) { const c = stG.children.pop(); c.geometry?.dispose?.(); c.material?.dispose?.(); } }
function stEnd() { if (!st) return; st = null; stClearG(); stTip.classList.remove('show'); relHover.visible = false; relPicked.visible = false; editCanvasWrap.classList.remove('cp-on'); modeSync(); }
function stStart() { cpEnd(); tlEnd(); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (palFlyOpen) { palFlyOpen = false; palFlyRender(); } if (appState.assemblyTool !== 'translate') setTool('translate'); try { transformControls.detach(); } catch {} st = { stage: 'pick', typed: '' }; editCanvasWrap.classList.add('cp-on'); modeSync(); }
function stObb(kind, d) { return kind === 'wood' ? makeObb(d.pos, d.rot, d.length / 2, d.h / 2, d.w / 2) : makeObb(d.pos, d.rot, d.w / 2, d.h / 2, d.d / 2); }
function stPlan(item, a, sgn, cut) {
  const plan = { rows: [], max: 0, min: -20000, capBy: '', minBy: '' }, cu = sgn * cut;
  const add = (kind, d, name) => {
    const o = stObb(kind, d), ext = [0, 1, 2].reduce((t, i) => t + o.h[i] * Math.abs(o.ax[i].getComponent(a)), 0), c = sgn * d.pos[a], lo = c - ext, hi = c + ext;
    if (lo >= cu - 0.05) return plan.rows.push({ kind, d, act: 'move' }); if (hi <= cu + 0.05) return;
    const k = [0, 1, 2].find(i => Math.abs(o.ax[i].getComponent(a)) > 0.995);
    if (kind === 'wood') {
      if (k === 0) { const cr = item.cutRequests.find(x => x.id === d.cutReqId), raw = item.rawMaterials.find(r => r.id === cr?.rawId), lim = raw ? raw.length : 20000;
        const cap = raw ? Math.max(0, 20000 - d.length) : Math.max(0, lim - d.length); plan.max = Math.max(plan.max, cap); if (-(d.length - 10) > plan.min) { plan.min = -(d.length - 10); plan.minBy = `「${d.name || '角材'}」不能再短`; }
        return plan.rows.push({ kind, d, act: 'grow', key: 'length', cap, lim, raw: raw || null }); }
      if (k === undefined && Math.abs(o.ax[0].getComponent(a)) > 0.05) plan.skew = (plan.skew || 0) + 1;
    } else {
      const key = ['w', 'h', 'd'][k], dims = [d.w, d.h, d.d], thin = Math.min(...dims);
      if (k !== undefined && d[key] > thin + 0.01) { const sk = (item.stock || []).find(x => x.id === d.stockId); let lim = 20000;
        if (sk) { lim = d[key]; [sk.w, sk.h, sk.d].filter(v => v > d[key]).sort((x, y) => y - x).some(v => stockFits({ ...d, [key]: v }, sk) ? (lim = v, true) : false); }
        const cap = Math.max(0, lim - d[key]); plan.max = Math.max(plan.max, cap); if (-(d[key] - 10) > plan.min) { plan.min = -(d[key] - 10); plan.minBy = `「${d.name || '板材'}」不能再短`; }
        return plan.rows.push({ kind, d, act: 'grow', key, cap, lim }); }
    }
    if (c >= cu) plan.rows.push({ kind, d, act: 'move' });
  };
  item.assemblyItems.forEach(d => add('wood', d)); item.extraLayers.forEach(d => add('layer', d));
  plan.fix = item.fasteners.filter(f => sgn * f.pos[a] >= cu); return plan;
}
function stPick(e) {
  const h = e.pick || relHit(e, false); if (!h) return false; const item = getCurrentItem(), ref = { kind: h.root.userData.kind, id: h.root.userData.id }, d = getObjectData(item, ref); if (!d) return false;
  const o = stObb(ref.kind, d), cands = [];
  for (let a = 0; a < 3; a++) for (const sgn of [1, -1]) { const ext = [0, 1, 2].reduce((t, i) => t + o.h[i] * Math.abs(o.ax[i].getComponent(a)), 0);
    const endFace = ref.kind === 'wood' ? Math.abs(o.ax[0].getComponent(a)) > 0.995 : ext * 2 > Math.min(d.w, d.h, d.d) + 0.01, cut = endFace ? d.pos[a] + sgn * (ext - 2) : d.pos[a] - sgn * (ext + 2), plan = stPlan(item, a, sgn, cut);
    if (endFace && ref.kind === 'wood' && Math.abs(h.hit.point.getComponent(a) - d.pos[a]) > ext * 0.2 && Math.sign(h.hit.point.getComponent(a) - d.pos[a]) !== sgn) continue;
    if (plan.rows.some(r => r.act === 'grow')) cands.push({ a, sgn, cut, plan }); }
  if (!cands.length) { showToast('這支料沒有接著可以跟著變長的料。請點直桿本身，或點接在直桿端部的橫桿', 'warning'); return true; }
  relHover.visible = false; st = { stage: 'drag', typed: '', d, cands, a: -1, p0: h.hit.point.clone(), delta: 0, mx: e.clientX, my: e.clientY, x0: e.clientX, y0: e.clientY, note: '' }; stDraw(); stTipShow(); modeSync(); return true;
}
function stClamp(v) { const p = st.plan; st.note = ''; if (v > p.max) { st.note = '所有會變長的料都到規格上限了'; v = p.max; } if (v < p.min) { st.note = p.minBy; v = p.min; } const hit = p.rows.filter(r => r.act === 'grow' && v > r.cap); if (hit.length && !st.note) st.note = `${hit.length} 件已到規格上限（${[...new Set(hit.map(r => r.lim))].join('、')}mm），那幾件不再變長`; const sp = p.rows.filter(r => r.act === 'grow' && r.raw && r.d.length + Math.min(v, r.cap) > r.lim + 0.5); st.spN = sp.length; st.spLim = sp.length ? [...new Set(sp.map(r => r.lim))].join('、') : ''; return v; }
function stDraw() {
  stClearG(); if (!st || st.stage !== 'drag' || st.a < 0) return; const { a, sgn, delta, plan } = st;
  plan.rows.forEach(r => { const d = r.d, dims = r.kind === 'wood' ? [d.length, d.h, d.w] : [d.w, d.h, d.d], pos = [...d.pos]; let col = 0xf08a24;
    if (r.act === 'grow') { const dl = Math.min(delta, r.cap); dims[r.kind === 'wood' ? 0 : ['w', 'h', 'd'].indexOf(r.key)] += dl; pos[a] += sgn * dl / 2; col = delta > r.cap ? 0xd64545 : r.raw && d.length + dl > r.lim + 0.5 ? 0x3b82f6 : 0x22a06b; } else pos[a] += sgn * delta;
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1, dims[0]), dims[1], dims[2]), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false })); m.position.set(...pos); m.rotation.set(...d.rot); stG.add(m); });
  const dir = new THREE.Vector3(); dir.setComponent(a, sgn); const b = st.p0.clone().addScaledVector(dir, delta), ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([st.p0, b]), new THREE.LineDashedMaterial({ color: AXC[a], dashSize: 40, gapSize: 26, depthTest: false })); ln.computeLineDistances(); ln.renderOrder = 998; stG.add(ln);
}
function stTipShow() {
  if (!st || st.stage !== 'drag') { stTip.classList.remove('show'); return; } const wr = editCanvasWrap.getBoundingClientRect();
  if (st.a < 0) { stTip.innerHTML = '往外移＝拉長，往內移＝縮短'; stTip.style.left = `${st.mx - wr.left + 18}px`; stTip.style.top = `${st.my - wr.top + 20}px`; return stTip.classList.add('show'); }
  const g = st.plan.rows.filter(r => r.act === 'grow' && (st.delta < 0 || r.cap > 0)).length, mv = st.plan.rows.filter(r => r.act === 'move').length, dl = Math.round(st.delta);
  const axn = ['紅色軸（X）', '綠色軸（Y）', '藍色軸（Z）'][st.a], grp = new Map(), tn = Number(st.typed[0] === '=' ? st.typed.slice(1) : st.typed), rf = st.ref, dv = !st.typed || !isFinite(tn) || st.typed === '-' ? st.delta : (st.typed[0] === '=' ? (rf ? tn - (rf.kind === 'wood' ? rf.d.length : rf.d[rf.key]) : st.delta) : tn); st.plan.rows.filter(r => r.act === 'grow').forEach(r => { const cur = r.kind === 'wood' ? r.d.length : r.d[r.key], nw = Math.round((cur + Math.min(dv, r.cap)) * 10) / 10, k = `${cur}|${nw}|${r.kind}`; grp.set(k, (grp.get(k) || 0) + 1); });
  const lens = [...grp].slice(0, 4).map(([k, n]) => { const [cur, nw, kind] = k.split('|'); return `<br>${kind === 'wood' ? '角材' : '板材'} ${cur} → <b>${nw} mm</b>${cur === nw ? '（已到上限）' : ''} × ${n}`; }).join('') + (grp.size > 4 ? `<br>…還有 ${grp.size - 4} 種長度` : '');
  stTip.innerHTML = (st.typed ? `輸入：<b>${esc(st.typed)}</b>　按 Enter 確認` : `<b>${dl >= 0 ? '拉長 +' : '縮短 '}${dl} mm</b> · 沿${axn}`) + lens + `<br><span style="color:#7be0b0">■</span> ${g} 件${dv < 0 ? '變短' : '變長'}　<span style="color:#ffb469">■</span> ${mv} 件平移` + (st.plan.skew ? `<br>有 ${st.plan.skew} 支斜的料不會跟著變` : '') + (st.typed ? '' : '<br><span style="opacity:.7">打 150＝拉長、-150＝縮短、=1200＝直接變成 1200mm</span>') + (st.spN ? `<br><b style="color:#9cc4ff">${st.spN} 支超過原料 ${st.spLim}mm，會自動續接（對接＋補強料）</b>` : '') + (st.note ? `<br><b style="color:#ff9c9c">${esc(st.note)}</b>` : '');
  stTip.style.left = `${Math.max(8, Math.min(wr.width - 250, st.mx - wr.left + 18))}px`; stTip.style.top = `${Math.max(8, st.my - wr.top + 20)}px`; stTip.classList.add('show');
}
function stMove(e) {
  st.mx = e.clientX; st.my = e.clientY; const rect = cpRay(e), mvx = e.clientX - st.x0, mvy = e.clientY - st.y0, dist = Math.hypot(mvx, mvy);
  if ((st.a < 0 || dist < 70) && !(st.fix && st.a >= 0)) { if (dist < 8) { st.a = -1; stDraw(); return stTipShow(); } const s0 = cpScreen(st.p0, rect); let best = null, bv = -2;
    st.cands.forEach(c => { const A = new THREE.Vector3(); A.setComponent(c.a, c.sgn * 200); const s1 = cpScreen(st.p0.clone().add(A), rect), vx = s1[0] - s0[0], vy = s1[1] - s0[1], L = Math.hypot(vx, vy); if (L < 2) return; let dot = (vx * mvx + vy * mvy) / (L * dist); if (!st.cands.some(o => o.a === c.a && o.sgn === -c.sgn)) dot = Math.abs(dot); if (dot > bv) { bv = dot; best = c; } });
    if (!best || bv < 0.5) { st.a = -1; stDraw(); return stTipShow(); } st.a = best.a; st.sgn = best.sgn; st.cut = best.cut; st.plan = best.plan; st.ref = best.plan.rows.find(r => r.act === 'grow' && r.d === st.d) || best.plan.rows.find(r => r.act === 'grow' && r.cap > 0) || best.plan.rows.find(r => r.act === 'grow'); cpRay(e); }
  const A = new THREE.Vector3(); A.setComponent(st.a, st.sgn); const dd = raycaster.ray.direction, w0 = st.p0.clone().sub(raycaster.ray.origin), b = A.dot(dd), den = 1 - b * b; if (den < 1e-4) return;
  st.delta = stClamp(Math.round((b * dd.dot(w0) - A.dot(w0)) / den)); stDraw(); stTipShow();
}
function stSetLen(item, part, len) {
  const old = item.cutRequests.find(c => c.id === part.cutReqId), raw = item.rawMaterials.find(r => r.id === old?.rawId); if (!old || !raw) { part.length = len; return; }
  const autoName = part.name === (old.name ? `${old.name} ${old.targetLength}mm` : `加工件 ${old.targetLength}mm`), solo = cutPlaced(item, old.id) === 1 && old.qty === 1; let c;
  if (solo && !item.cutRequests.some(x => x !== old && x.rawId === raw.id && x.targetLength === len)) { old.targetLength = len; c = old; }
  else { c = cutFor(item, raw.id, len, old).c; if (c.qty - cutPlaced(item, c.id) <= 0) c.qty += 1; part.cutReqId = c.id; old.qty -= 1; if (old.qty <= 0 && !cutPlaced(item, old.id)) item.cutRequests = item.cutRequests.filter(x => x !== old); part.color = sanitizeColor(c.color, '#e09f3e'); }
  part.length = len; if (autoName) part.name = c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`;
}
function stSplice(item, d, newLen, a, sgn, raw, joints) {
  const r1 = v => Math.round(v * 10) / 10, RL = raw.length, n = Math.ceil((newLen - 0.5) / RL), lens = Array(n - 1).fill(RL); let last = newLen - RL * (n - 1);
  if (last < Math.min(300, RL / 2)) { const two = RL + last; lens[n - 2] = Math.round(two / 2); last = r1(two - lens[n - 2]); } lens.push(r1(last));
  const E0 = d.pos[a] - sgn * d.length / 2, base = JSON.parse(JSON.stringify(d)); let t = 0;
  lens.forEach((L, k) => { let p = d; if (k === 0) { if (Math.abs(d.length - L) > 0.05) stSetLen(item, d, L); } else { p = JSON.parse(JSON.stringify(base)); p.instanceId = uid('inst'); const c = cutFor(item, raw.id, L, null).c; if (c.qty - cutPlaced(item, c.id) <= 0) c.qty += 1; p.cutReqId = c.id; p.length = L; p.name = c.name ? `${c.name} ${L}mm` : `加工件 ${L}mm`; p.color = sanitizeColor(c.color, '#e09f3e'); item.assemblyItems.push(p); }
    p.pos[a] = r1(E0 + sgn * (t + L / 2)); t += L; if (k < lens.length - 1) joints.push({ base, raw, at: E0 + sgn * t, lo: Math.min(E0, E0 + sgn * newLen), hi: Math.max(E0, E0 + sgn * newLen), a }); });
  return lens.length;
}
function stSpliceBars(item, joints) {
  let used = 0; joints.miss = 0; joints.forEach(j => { const raw = j.raw, b = j.base, total = j.hi - j.lo, pos = [...b.pos]; pos[j.a] = (j.lo + j.hi) / 2; const d = spAxes(b.rot)[0].getComponent(j.a) < 0 ? -1 : 1, on = item.assemblyItems.filter(p => !p.spOff && p.w === b.w && p.h === b.h && [0, 1, 2].every(k => k === j.a ? p.pos[k] > j.lo && p.pos[k] < j.hi : Math.abs(p.pos[k] - b.pos[k]) < 1)), raw2 = { ...raw, w: b.w, h: b.h }, t = d * (j.at - pos[j.a]) + total / 2;
    const P = spPlan(item, pos, b.rot, raw2, total, [t, total - t], { fixed: true, skip: new Set(on.map(p => p.instanceId)) }), bins = spBin(item, raw), whole = bins.find(x => x.L >= 400 && x.L <= Math.min(1000, total)), jj = t - total / 2; let st = whole && P.seat(jj, whole.L), us = st && Math.abs(st.b - st.a - whole.L) < 0.6 ? whole : null; if (!us) { st = P.seat(jj, Math.min(600, raw.length)); if (st) us = bins.find(x => Math.abs(x.L - (st.b - st.a)) < 0.6 || x.L >= st.b - st.a + (Number(item.kerf) || 0)); } if (!st) { joints.miss++; return; }
    const L = r10(st.b - st.a), off = P.off(st), p = JSON.parse(JSON.stringify(b)); p.instanceId = uid('inst'); delete p.spOff; p.pos = pos.map((v, k) => r10((k === j.a ? v + d * (st.a + st.b) / 2 : v) + off[k])); p.spOff = off;
    const name = us ? '續接補強料（餘料）' : '續接補強料', { c } = cutFor(item, raw.id, L, { name }); if (!c.name) c.name = name; const fresh = c.qty - cutPlaced(item, c.id) <= 0; if (fresh) c.qty += 1; p.cutReqId = c.id; p.length = L; p.name = `${c.name} ${L}mm`; p.color = sanitizeColor(c.color, '#e09f3e'); item.assemblyItems.push(p); if (us) { used++; if (fresh) item.sticks.find(x => x.id === us.id)?.segs.push(c.id); } });
  return used;
}
function stCommit() {
  if (st.a < 0) return showToast('先往要拉的方向移動游標', 'warning'); const { a, sgn, plan } = st, delta = Math.round(st.delta), note = st.note; if (Math.abs(delta) < 1) { showToast(note || '還沒拉動。移動游標或輸入距離', 'warning'); return; }
  const item = getCurrentItem(); pushUndoSnapshot(`拉伸 ${delta > 0 ? '+' : ''}${delta}mm`); const r1 = v => Math.round(v * 10) / 10, joints = []; let g = 0, mv = 0, spN = 0;
  plan.rows.forEach(r => { const d = r.d; if (r.act === 'grow') { const dl = Math.min(delta, r.cap); if (Math.abs(dl) < 0.5) return; g++; if (r.raw && d.length + dl > r.lim + 0.5) { spN++; stSplice(item, d, r1(d.length + dl), a, sgn, r.raw, joints); return; } d.pos[a] = r1(d.pos[a] + sgn * dl / 2); if (r.kind === 'wood') stSetLen(item, d, d.length + dl); else d[r.key] = r1(d[r.key] + dl); } else { mv++; d.pos[a] = r1(d.pos[a] + sgn * delta); } });
  plan.fix.forEach(f => { f.pos[a] = r1(f.pos[a] + sgn * delta); }); if (joints.length) { try { applyModRules(item, []); } catch {} } const scUsed = joints.length ? stSpliceBars(item, joints) : 0, spMiss = joints.miss || 0;
  stEnd(); saveLibraryToStorage(); renderAll(false); showToast(`已${delta > 0 ? '拉長' : '縮短'} ${Math.abs(delta)}mm：${g} 件${delta > 0 ? '變長' : '變短'}、${mv} 件平移${spN ? `；${spN} 支超過原料長度已自動續接（${joints.length} 處接點${scUsed ? `，${scUsed} 支補強料用餘料` : ''}${spMiss ? `，${spMiss} 處旁邊沒有空間，沒加補強料` : ''}）` : ''}${note ? `（${note}）` : ''}`);
}
document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="stretch"]')) return; if (st) stEnd(); else stStart(); });
window.addEventListener('pointerdown', (e) => {
  if (!st || e.button !== 0 || e.pointerType === 'touch' || e.target !== editRenderer.domElement) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return stEnd();
  e.stopPropagation(); e.preventDefault(); cpEat = true;
  if (st.stage === 'drag') { if (!st.typed) stMove(e); return stCommit(); }
  if (!stPick(e)) showToast('請點在料的面上', 'warning');
}, true);
window.addEventListener('pointermove', (e) => { if (!st || e.buttons || e.pointerType === 'touch') return; if (st.stage === 'drag') { if (!st.typed) stMove(e); else { st.mx = e.clientX; st.my = e.clientY; stTipShow(); } } else if (e.target === editRenderer.domElement) { relFaceShow(relHover, relHit(e, false)); clearTip(); } });
window.addEventListener('keydown', (e) => {
  if (!st) return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return stEnd(); } if (st.stage !== 'drag') return;
  if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (st.a < 0) { st.typed = ''; return showToast('先往要拉的方向移動游標，再輸入距離', 'warning'); } if (st.typed) { const abs = st.typed[0] === '=', n = Number(abs ? st.typed.slice(1) : st.typed), r = st.ref; st.typed = ''; if (!isFinite(n) || (abs && (!r || n < 10))) return stTipShow(); const v = abs ? n - (r.kind === 'wood' ? r.d.length : r.d[r.key]) : n; st.delta = stClamp(Math.round(v)); stDraw(); stTipShow(); } return stCommit(); }
  if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); st.typed = st.typed.slice(0, -1); return stTipShow(); }
  if (/^[0-9.\-=]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); if (st.typed.length < 7) st.typed += e.key; stTipShow(); }
}, true);

function typingDist() { return !!((cp && cp.stage !== 'pick') || (st && st.stage === 'drag') || (sk && sk.segs) || wl); }

// 88) 圖面瀏覽：把平面圖、立面圖（PDF 或圖片）放進畫布上的浮動視窗，邊看圖邊做。
//     圖檔存在這台裝置的 IndexedDB；工項只記圖面清單（item.drawings），每個子步驟記住自己看哪一張、看哪裡（sub.dwg）。
const DWG_MAX = 40, DWG_SIDE = 3600, DWG_PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/', DWG_UI = 'work_item_editor_dwgwin';
let dwgOpen = (() => { try { return !!JSON.parse(localStorage.getItem('work_item_editor_dwgwin') || '{}').open; } catch { return false; } })(), dwgCur = null, dwgView = { k: 1, x: 0.5, y: 0.5 }, dwgKey = '', dwgDbP = null, dwgPdfP = null, dwgSaveT = 0, dwgBusy = false, dwgRefill = null, dwgSig = '';
const dwgUrls = new Map(), dwgMiss = new Set();
// 貼進 3D 的底圖：放在自己的群組裡（不在 editContentGroup，所以點選、框選、算範圍都碰不到它）
const DWG_PIN_MAX = 6, dwgPinGroup = new THREE.Group(), dwgTex = new Map(); dwgPinGroup.name = 'dwg-pins'; editScene.add(dwgPinGroup);
let dwgPinSig = '', dwgPinTok = 0, dwgCal = null, dwgPinsOn = (() => { try { return JSON.parse(localStorage.getItem('work_item_editor_dwgwin') || '{}').pins !== false; } catch { return true; } })();
document.head.appendChild(Object.assign(document.createElement('style'), { textContent: `
#dwg-pill{display:none}
#dwg-pill button{border:none;background:rgba(255,255,255,.92);backdrop-filter:blur(10px);box-shadow:var(--sh-1);border-radius:99px;font:inherit;font-size:11.5px;font-weight:550;color:var(--text-secondary);padding:5px 11px;cursor:var(--cur-hand);white-space:nowrap;transition:background .15s,color .15s}
#dwg-pill button:hover,#dwg-pill button.on{background:var(--text);color:#fff}
#dwg-win{position:absolute;left:auto;right:14px;top:124px;width:380px;height:300px;min-width:260px;min-height:200px;z-index:10;display:none;flex-direction:column;background:rgba(255,255,255,.97);backdrop-filter:blur(18px);border-radius:14px;box-shadow:var(--sh-3);font-size:12px;color:var(--text);cursor:var(--cur-arrow);overflow:hidden}
#dwg-win .dw-head{display:flex;align-items:center;gap:5px;padding:7px 8px 7px 11px;cursor:var(--cur-move);touch-action:none;flex:none;border-bottom:1px solid rgba(24,24,32,.08)}
#dwg-win .dw-head strong{font-size:12.5px;margin-right:2px;white-space:nowrap}
#dwg-win .dw-head select{flex:1;min-width:0;height:28px;padding:2px 6px;font-size:12px}
#dwg-win .dw-ib{border:none;background:transparent;width:26px;height:28px;border-radius:7px;font-size:16px;line-height:1;color:var(--text-secondary);cursor:var(--cur-hand);flex:none;padding:0}
#dwg-win .dw-ib:hover:not(:disabled){background:var(--surface-2,#f1f2f4);color:var(--text)}
#dwg-win .dw-ib:disabled{opacity:.35;cursor:default}
#dwg-win .dw-head .btn{flex:none;white-space:nowrap}
#dwg-win .dw-body{position:relative;flex:1;min-height:0;overflow:hidden;background:#eef0f3;touch-action:none;cursor:grab}
#dwg-win .dw-body.pan{cursor:grabbing}
#dwg-win #dw-img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none;background:#fff;box-shadow:0 0 0 1px rgba(24,24,32,.1);display:none}
#dwg-win .dw-empty{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:16px 20px;text-align:center;line-height:1.65;color:var(--text-secondary);background:#f6f7f9;cursor:var(--cur-arrow)}
#dwg-win .dw-empty b{color:var(--text);font-size:13px}
#dwg-win .dw-empty small{font-size:11px;color:var(--text-tertiary,#8a9099)}
#dwg-win .dw-foot{display:flex;align-items:center;gap:4px;padding:5px 22px 5px 8px;flex:none;border-top:1px solid rgba(24,24,32,.08);position:relative;min-height:36px}
#dwg-win #dw-zoom{min-width:44px;text-align:center;font-variant-numeric:tabular-nums;color:var(--text-secondary)}
#dwg-win .dw-fit{border:none;background:var(--surface-2,#f1f2f4);border-radius:7px;height:26px;padding:0 9px;font:inherit;font-size:11.5px;color:var(--text);cursor:var(--cur-hand);flex:none}
#dwg-win .dw-note{flex:1;min-width:0;text-align:right;color:var(--text-tertiary,#8a9099);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#dwg-win .dw-rs{position:absolute;right:0;bottom:0;width:20px;height:20px;cursor:nwse-resize;touch-action:none;background:linear-gradient(135deg,transparent 0 55%,rgba(24,24,32,.28) 55% 62%,transparent 62% 72%,rgba(24,24,32,.28) 72% 79%,transparent 79%)}
.dwp-bar{display:flex;align-items:center;gap:8px;margin:8px 0}.dwp-bar span{color:var(--text-secondary);font-size:12px}
.dwp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;max-height:46vh;overflow:auto;padding:2px}
.dwp-pg{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:10px;border:1.5px solid rgba(24,24,32,.1);cursor:var(--cur-hand);font-size:11.5px;position:relative;background:#fff}
.dwp-pg:has(input:checked){border-color:var(--text);background:#f6f7f9}
.dwp-pg input{position:absolute;left:6px;top:6px}
.dwp-pg canvas{width:112px;height:80px;object-fit:contain;background:#f1f2f4;border-radius:4px}
.dw-set .btn-danger{margin-top:10px}.dw-set .field{margin-bottom:10px}.dw-set .field label{display:block;margin-bottom:4px}
#dwg-win .dw-cal{display:none;flex:none;align-items:center;gap:6px;padding:6px 8px 6px 11px;background:#22232b;color:#fff;font-size:11.5px;line-height:1.4;cursor:var(--cur-arrow)}
#dwg-win .dw-cal span{flex:1;min-width:0}
#dwg-win .dw-cal button{border:none;border-radius:7px;padding:4px 8px;font:inherit;font-size:11px;background:rgba(255,255,255,.18);color:#fff;cursor:var(--cur-hand);flex:none;white-space:nowrap}
#dwg-win .dw-cal button.go{background:#fff;color:#181820;font-weight:600}
#dwg-win .dw-mk{position:absolute;display:none;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;border:2px solid #e5484d;background:rgba(229,72,77,.16);box-shadow:0 0 0 1.5px #fff;pointer-events:none;z-index:2}
#dwg-win .dw-mk::before{content:'';position:absolute;left:50%;top:50%;width:2px;height:2px;margin:-1px;background:#e5484d;border-radius:50%}
#dwg-win .dw-mk::after{content:attr(data-n);position:absolute;left:17px;top:-9px;font:700 12px/1 system-ui,sans-serif;color:#e5484d;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 3px #fff}
#dwg-win .dw-body.cal{cursor:crosshair}
.dw-pin{margin-top:14px;padding-top:12px;border-top:1px solid rgba(24,24,32,.1)}.dw-pin>b{display:block;margin-bottom:8px;font-size:13px}
.dw-pin .dw-xyz{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.dw-pin .dw-xyz label{display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--text-secondary)}
.dw-pin .dw-ck{display:flex;align-items:center;gap:7px;margin:8px 0;font-size:12.5px;cursor:var(--cur-hand)}.dw-pin .dw-row{display:flex;gap:8px;flex-wrap:wrap}
@media (max-width:560px){#edit-pills{overflow-x:auto;scrollbar-width:none;touch-action:pan-x}#edit-pills::-webkit-scrollbar{display:none}#edit-pills>*{flex:0 0 auto}#dwg-win{left:8px!important;right:8px!important;top:auto!important;bottom:12px!important;width:auto!important;min-width:0!important;max-width:none!important;height:44%!important;z-index:21}#dwg-win .dw-head{cursor:var(--cur-arrow)}#dwg-win .dw-rs{display:none}#dwg-win .dw-head strong{display:none}#dwg-win.caling{height:64%!important}}
` }));

// ── 圖檔儲存（IndexedDB）──
function dwgDb() { return dwgDbP || (dwgDbP = new Promise((res, rej) => { let q; try { q = indexedDB.open('work_item_editor_drawings', 1); } catch (e) { return rej(e); } q.onupgradeneeded = () => q.result.createObjectStore('img'); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error || new Error('indexedDB')); q.onblocked = () => rej(new Error('blocked')); }).catch((e) => { dwgDbP = null; throw e; })); }
function dwgTx(mode, fn) { return dwgDb().then(db => new Promise((res, rej) => { let out, tx; try { tx = db.transaction('img', mode); const q = fn(tx.objectStore('img')); if (q) q.onsuccess = () => { out = q.result; }; } catch (e) { return rej(e); } tx.oncomplete = () => res(out); tx.onerror = tx.onabort = () => rej(tx.error || new Error('abort')); })); }
const dwgPut = (id, blob) => dwgTx('readwrite', st => st.put({ blob, t: Date.now() }, id));
const dwgGet = (id) => dwgTx('readonly', st => st.get(id));
const dwgUrlP = new Map();
function dwgUrl(id) { if (dwgUrls.has(id)) return Promise.resolve(dwgUrls.get(id)); let p = dwgUrlP.get(id); if (p) return p;
  p = (async () => { let rec = null; try { rec = await dwgGet(id); } catch {} if (!rec || !(rec.blob instanceof Blob)) { dwgMiss.add(id); return null; } if (dwgUrls.has(id)) return dwgUrls.get(id); const u = URL.createObjectURL(rec.blob); dwgUrls.set(id, u); dwgMiss.delete(id); return u; })().finally(() => dwgUrlP.delete(id)); dwgUrlP.set(id, p); return p; }
// 清掉沒有任何工項在用、而且放超過 7 天的圖檔（保守一點：儲存內容或備份裡還找得到編號的也不刪）
async function dwgSweep() { try { const used = new Set(); appState.library.forEach(i => (i.drawings || []).forEach(d => used.add(d.id))); let raw = ''; try { raw = (localStorage.getItem(STORAGE_KEY) || '') + (localStorage.getItem(STORAGE_KEY + '_backup') || ''); } catch { return; } const keys = await dwgTx('readonly', st => st.getAllKeys()); for (const k of keys || []) { if (used.has(k) || raw.includes('"' + k + '"')) continue; const rec = await dwgGet(k); if (rec && Date.now() - (rec.t || 0) > 6048e5) await dwgTx('readwrite', st => st.delete(k)); } } catch {} }
setTimeout(dwgSweep, 6000);

// ── 畫面 ──
const dwgPill = document.createElement('div'); dwgPill.id = 'dwg-pill';
dwgPill.innerHTML = `<button type="button" id="btn-dwg" title="把平面圖、立面圖放進來，邊看圖邊做。每個子步驟會記住自己看的是哪一張">圖面</button>`;
document.getElementById('edit-pills').appendChild(dwgPill);
const dwgWin = document.createElement('div'); dwgWin.id = 'dwg-win';
dwgWin.innerHTML = `<div class="dw-head" id="dw-head" title="拖曳可以移動這個視窗"><strong>圖面</strong>
<button type="button" class="dw-ib" data-dw="prev" title="上一張" aria-label="上一張">‹</button><select class="input" id="dw-sel" aria-label="目前看的圖面" title="切換圖面"></select><button type="button" class="dw-ib" data-dw="next" title="下一張" aria-label="下一張">›</button>
<button type="button" class="btn btn-sm" data-dw="add" title="加入圖面（PDF 或圖片）">加入</button><button type="button" class="dw-ib" data-dw="more" title="改名、貼進 3D 空間、移除" aria-label="圖面設定">⋯</button><button type="button" class="left-x" data-dw="close" aria-label="關閉">×</button></div>
<div class="dw-cal" id="dw-cal"><span id="dw-cal-t"></span><button type="button" class="go" data-dw="cal-ask" id="dw-cal-go">輸入距離</button><button type="button" data-dw="cal-x">取消</button></div><div class="dw-body" id="dw-body"><img id="dw-img" alt="" draggable="false"><i class="dw-mk" id="dw-mk0" data-n="①"></i><i class="dw-mk" id="dw-mk1" data-n="②"></i><div class="dw-empty" id="dw-empty"></div></div>
<div class="dw-foot"><button type="button" class="dw-ib" data-dw="out" title="縮小" aria-label="縮小">−</button><span id="dw-zoom" title="100% 是剛好看到整張"></span><button type="button" class="dw-ib" data-dw="in" title="放大" aria-label="放大">＋</button><button type="button" class="dw-fit" data-dw="fit" title="看整張（在圖上點兩下也可以）">全圖</button><button type="button" class="dw-fit" data-dw="pins" id="dw-pins" title="顯示或暫時隱藏貼在 3D 空間裡的底圖" style="display:none"></button><span class="dw-note" id="dw-note"></span><i class="dw-rs" id="dw-rs" title="拖曳調整大小"></i></div>
<input type="file" id="dw-file" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp" multiple style="display:none" tabindex="-1">`;
editCanvasWrap.appendChild(dwgWin);
const dwgEl = (id) => document.getElementById(id);
const dwgList = () => getCurrentItem()?.drawings || [];
const dwgNow = () => dwgList().find(d => d.id === dwgCur) || null;
const dwgSub = () => (appState.viewMode === 'edit' && appState.editStep === 3 ? currentSub() : null);
const dwgKeyOf = (item, sub) => item.id + '|' + (sub ? sub.id + '|' + JSON.stringify(sub.dwg || null) : '');
const dwgNarrow = () => window.matchMedia('(max-width:560px)').matches;

function dwgClamp() { const d = dwgNow(), b = dwgEl('dw-body'); const fit = d && b.clientWidth ? Math.min(b.clientWidth / d.w, b.clientHeight / d.h) : 1, kMax = Math.max(4, 2 / fit); dwgView.k = Math.min(kMax, Math.max(1, Number(dwgView.k) || 1)); dwgView.x = Math.min(1, Math.max(0, Number.isFinite(dwgView.x) ? dwgView.x : 0.5)); dwgView.y = Math.min(1, Math.max(0, Number.isFinite(dwgView.y) ? dwgView.y : 0.5)); if (dwgView.k <= 1.0001) { dwgView.k = 1; dwgView.x = 0.5; dwgView.y = 0.5; } return fit; }
function dwgLayout() { const d = dwgNow(), b = dwgEl('dw-body'), img = dwgEl('dw-img'); if (!d || !b.clientWidth || !b.clientHeight) return; const fit = dwgClamp(), s = fit * dwgView.k; img.style.width = d.w + 'px'; img.style.height = d.h + 'px'; img.style.transform = `translate(${(b.clientWidth / 2 - dwgView.x * d.w * s).toFixed(2)}px,${(b.clientHeight / 2 - dwgView.y * d.h * s).toFixed(2)}px) scale(${s.toFixed(5)})`; dwgEl('dw-zoom').textContent = Math.round(dwgView.k * 100) + '%'; dwgCalDraw(); }
function dwgNote() { const sub = dwgSub(), item = getCurrentItem(), el = dwgEl('dw-note'); if (!el) return; if (!sub || !item || !dwgNow()) { el.textContent = ''; return; } const i = item.assemblySteps.indexOf(sub); el.textContent = sub.dwg && sub.dwg.id === dwgCur ? `步驟 3-${i + 1} 會記住看這張` : ''; el.title = '每個子步驟會記住自己看的是哪一張圖、看的位置；切到那一步就自動換過去'; }
function dwgEmpty(html) { const e = dwgEl('dw-empty'), img = dwgEl('dw-img'); if (html) { e.innerHTML = html; e.style.display = 'flex'; img.style.display = 'none'; dwgCal = null; dwgCalDraw(); } else { e.style.display = 'none'; img.style.display = 'block'; } }
async function dwgShow() {
  const list = dwgList(), d = dwgNow(), sel = dwgEl('dw-sel'), sig = list.map(x => x.id + '\u0001' + x.name + (x.pin ? '\u0001p' : '')).join('\u0002');
  if (sig !== dwgSig) { dwgSig = sig; sel.innerHTML = list.length ? list.map((x, i) => `<option value="${esc(x.id)}">${i + 1}. ${esc(x.name)}${x.pin ? '（已貼 3D）' : ''}</option>`).join('') : '<option value="">（還沒有圖面）</option>'; }
  sel.value = d ? d.id : ''; sel.disabled = !list.length; const k = d ? list.indexOf(d) : -1;
  dwgWin.querySelector('[data-dw=prev]').disabled = k <= 0; dwgWin.querySelector('[data-dw=next]').disabled = k < 0 || k >= list.length - 1; dwgWin.querySelector('[data-dw=more]').disabled = !d;
  ['out', 'in', 'fit'].forEach(a => { dwgWin.querySelector(`[data-dw=${a}]`).disabled = !d; }); dwgNote();
  if (!d) { dwgEl('dw-zoom').textContent = ''; return dwgEmpty(`<b>還沒有圖面</b><span>放進平面圖、立面圖，就可以一邊看圖一邊做。<br>PDF 可以挑要用的頁，也可以用 JPG、PNG 圖片。</span><button type="button" class="btn btn-sm btn-primary" data-dw="add">加入圖面</button><small>圖面存在這台裝置的瀏覽器裡；要交給別人，用「檔案 → 匯出目前工項 JSON」選「連圖面一起」。</small>`); }
  const u = await dwgUrl(d.id); if (dwgCur !== d.id) return;
  if (!u) { dwgEl('dw-zoom').textContent = ''; ['out', 'in', 'fit'].forEach(a => { dwgWin.querySelector(`[data-dw=${a}]`).disabled = true; }); return dwgEmpty(`<b>這張圖的檔案不在這台裝置上</b><span>「${esc(d.name)}」只留下名稱。圖面存在各自裝置的瀏覽器裡；工項庫備份不含圖檔，要連圖一起帶走，請用「檔案 → 匯出目前工項 JSON」選「連圖面一起」。換裝置或清過瀏覽器資料、又沒有連圖匯出時，就要重新放一次。${d.pin ? '貼在 3D 的底圖也要補上圖檔才會出現。' : ''}</span><button type="button" class="btn btn-sm btn-primary" data-dw="refill">重新選檔</button>`); }
  const img = dwgEl('dw-img'); if (img.dataset.id !== d.id) { img.dataset.id = d.id; img.src = u; } dwgEmpty(''); dwgLayout();
  // 記的寬高和實際圖檔不一樣時（補過檔又復原、照片有轉向），以實際圖檔為準，才不會被拉扁
  try { await img.decode(); } catch {} if (dwgCur === d.id && img.dataset.id === d.id && img.naturalWidth && (img.naturalWidth !== d.w || img.naturalHeight !== d.h)) { d.w = img.naturalWidth; d.h = img.naturalHeight; dwgLayout(); }
}
function syncDwg(s3) {
  dwgPill.style.display = s3 ? 'flex' : 'none'; const item = getCurrentItem(), list = item?.drawings || [], show = !!(s3 && dwgOpen && item), b = dwgEl('btn-dwg');
  b.textContent = list.length ? `圖面 · ${list.length}` : '圖面'; b.classList.toggle('on', show); const was = dwgWin.style.display === 'flex'; dwgWin.style.display = show ? 'flex' : 'none'; dwgPinSync(s3);
  { const pb = dwgEl('dw-pins'); pb.style.display = list.some(x => x.pin) ? '' : 'none'; pb.textContent = dwgPinsOn ? '底圖：開' : '底圖：關'; } if (!item) return;
  const sub = s3 ? currentSub() : null, key = dwgKeyOf(item, sub);
  if (key !== dwgKey) { dwgKey = key; if (sub?.dwg && list.some(x => x.id === sub.dwg.id)) { dwgCur = sub.dwg.id; dwgView = { k: sub.dwg.k || 1, x: sub.dwg.x ?? 0.5, y: sub.dwg.y ?? 0.5 }; } }
  if (!list.some(x => x.id === dwgCur)) { dwgCur = list[0]?.id || null; dwgView = { k: 1, x: 0.5, y: 0.5 }; }
  if (dwgCal && (!show || dwgCal.id !== dwgCur)) dwgCal = null;
  if (show) { if (!was) dwgPlace(); dwgShow(); } dwgCalDraw();
}
// 這一步記住目前看的圖與位置（不進復原紀錄：只是「看哪裡」，不是改結構）
function dwgRemember() { const item = getCurrentItem(), sub = dwgSub(); if (!item || !sub || !dwgNow()) return; const r = (v) => Math.round(v * 1000) / 1000, nv = { id: dwgCur, k: r(dwgView.k), x: r(dwgView.x), y: r(dwgView.y) }, o = sub.dwg; if (o && o.id === nv.id && o.k === nv.k && o.x === nv.x && o.y === nv.y) return; sub.dwg = nv; dwgKey = dwgKeyOf(item, sub); libDirty.add(item.id); clearTimeout(dwgSaveT); dwgSaveT = setTimeout(() => saveLibraryToStorage(), 700); dwgNote(); }
function dwgGo(id) { if (!dwgList().some(d => d.id === id) || id === dwgCur) return; dwgCur = id; dwgCal = null; dwgView = { k: 1, x: 0.5, y: 0.5 }; dwgShow(); dwgRemember(); }
function dwgZoom(f, px, py) { const d = dwgNow(), b = dwgEl('dw-body'); if (!d) return; const bw = b.clientWidth, bh = b.clientHeight, fit = dwgClamp(), s0 = fit * dwgView.k; if (px == null) { px = bw / 2; py = bh / 2; } const ix = dwgView.x + (px - bw / 2) / (d.w * s0), iy = dwgView.y + (py - bh / 2) / (d.h * s0); dwgView.k *= f; dwgClamp(); const s1 = fit * dwgView.k; if (dwgView.k > 1) { dwgView.x = ix - (px - bw / 2) / (d.w * s1); dwgView.y = iy - (py - bh / 2) / (d.h * s1); } dwgLayout(); dwgRemember(); }

// 視窗位置與大小（記在這台裝置）
function dwgGeo() { try { const g = JSON.parse(localStorage.getItem(DWG_UI) || 'null'); return g && typeof g === 'object' ? g : {}; } catch { return {}; } }
function dwgGeoSave(p) { try { localStorage.setItem(DWG_UI, JSON.stringify(Object.assign(dwgGeo(), p))); } catch {} }
function dwgPlace() { if (dwgNarrow()) { ['left', 'top', 'width', 'height'].forEach(k => dwgWin.style.removeProperty(k)); return; } const g = dwgGeo(), p = editCanvasWrap, pw = p.clientWidth, ph = p.clientHeight; if (!pw || !ph) return; const w = Math.min(Math.max(260, g.w || 380), Math.max(260, pw - 16)), h = Math.min(Math.max(200, g.h || 300), Math.max(200, ph - 16)); const x = Math.min(Math.max(4, g.x == null ? pw - w - 14 : g.x), Math.max(4, pw - w - 4)), y = Math.min(Math.max(4, g.y == null ? 124 : g.y), Math.max(4, ph - h - 4)); Object.assign(dwgWin.style, { left: x + 'px', top: y + 'px', right: 'auto', width: w + 'px', height: h + 'px' }); }
function dwgDrag(e, resize) { if (dwgNarrow() || e.button > 0) return; e.preventDefault(); const r0 = dwgWin.getBoundingClientRect(), p0 = editCanvasWrap.getBoundingClientRect(), sx = e.clientX, sy = e.clientY, g0 = { x: r0.left - p0.left, y: r0.top - p0.top, w: r0.width, h: r0.height }; let g = g0;
  const mv = (ev) => { const dx = ev.clientX - sx, dy = ev.clientY - sy; g = resize ? { x: g0.x, y: g0.y, w: g0.w + dx, h: g0.h + dy } : { x: g0.x + dx, y: g0.y + dy, w: g0.w, h: g0.h }; dwgGeoSave({ x: Math.round(g.x), y: Math.round(g.y), w: Math.round(g.w), h: Math.round(g.h) }); dwgPlace(); if (resize) dwgLayout(); };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); const r = dwgWin.getBoundingClientRect(), p = editCanvasWrap.getBoundingClientRect(); dwgGeoSave({ x: Math.round(r.left - p.left), y: Math.round(r.top - p.top), w: Math.round(r.width), h: Math.round(r.height) }); dwgLayout(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); }
dwgEl('dw-head').addEventListener('pointerdown', (e) => { if (!e.target.closest('button,select,input')) dwgDrag(e, false); });
dwgEl('dw-rs').addEventListener('pointerdown', (e) => dwgDrag(e, true));
['pointerdown', 'wheel', 'dblclick', 'contextmenu'].forEach(t => dwgWin.addEventListener(t, (e) => e.stopPropagation()));
// 焦點在圖面視窗裡時，單鍵快捷鍵（Delete、R…）不要傳到後面的 3D 畫布；Ctrl 組合鍵與 Esc 照常
dwgWin.addEventListener('keydown', (e) => { if (!e.ctrlKey && !e.metaKey && e.key !== 'Escape') e.stopPropagation(); });
new ResizeObserver(() => { if (dwgWin.style.display === 'flex') dwgLayout(); }).observe(dwgEl('dw-body'));
// 畫布變寬變窄（側欄開合、視窗縮放）時，視窗要跟著留在畫布裡
new ResizeObserver(() => { if (dwgWin.style.display === 'flex') { dwgPlace(); dwgLayout(); } }).observe(editCanvasWrap);
window.addEventListener('resize', () => { if (dwgWin.style.display === 'flex') { dwgPlace(); dwgLayout(); } });

// 圖上的操作：拖曳平移、滾輪或兩指縮放、點兩下看整張／放大
(() => { const b = dwgEl('dw-body'), pts = new Map(); let pinch = 0, moved = false, tap = null;
  b.addEventListener('wheel', (e) => { if (!dwgNow() || dwgEl('dw-empty').style.display === 'flex') return; e.preventDefault(); const r = b.getBoundingClientRect(); const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1); dwgZoom(Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0022), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  b.addEventListener('pointerdown', (e) => { if (e.target.closest('button') || !dwgNow() || dwgEl('dw-empty').style.display === 'flex' || e.button > 0) return; try { b.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]); moved = false; tap = pts.size === 1 ? [e.clientX, e.clientY] : null; if (pts.size === 2) { const [a, c] = [...pts.values()]; pinch = Math.hypot(a[0] - c[0], a[1] - c[1]); } b.classList.add('pan'); });
  b.addEventListener('pointermove', (e) => { const p = pts.get(e.pointerId), d = dwgNow(); if (!p || !d) return; const fit = dwgClamp(), s = fit * dwgView.k;
    if (pts.size === 1) { const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (dwgView.k > 1 && (dx || dy)) { moved = true; dwgView.x -= dx / (d.w * s); dwgView.y -= dy / (d.h * s); dwgLayout(); } pts.set(e.pointerId, [e.clientX, e.clientY]); }
    else if (pts.size === 2) { pts.set(e.pointerId, [e.clientX, e.clientY]); const [a, c] = [...pts.values()], dist = Math.hypot(a[0] - c[0], a[1] - c[1]), r = b.getBoundingClientRect(); if (pinch > 0 && dist > 0) { const f = dist / pinch; pinch = dist; moved = true; dwgZoom(f, (a[0] + c[0]) / 2 - r.left, (a[1] + c[1]) / 2 - r.top); } } });
  const end = (e) => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (!pts.size) { b.classList.remove('pan'); if (moved) dwgRemember(); if (dwgCal && tap && e.type === 'pointerup' && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 6) dwgCalTap(e.clientX, e.clientY); tap = null; } };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
  b.addEventListener('dblclick', (e) => { if (dwgCal || e.target.closest('button') || !dwgNow() || dwgEl('dw-empty').style.display === 'flex') return; const r = b.getBoundingClientRect(); if (dwgView.k > 1.0001) { dwgView = { k: 1, x: 0.5, y: 0.5 }; dwgLayout(); dwgRemember(); } else dwgZoom(3, e.clientX - r.left, e.clientY - r.top); });
})();
dwgEl('btn-dwg').onclick = () => { dwgOpen = !dwgOpen; dwgGeoSave({ open: dwgOpen }); syncDwg(true); };
dwgEl('dw-sel').onchange = (e) => dwgGo(e.target.value);
dwgWin.addEventListener('click', (e) => { const b = e.target.closest('[data-dw]'); if (!b || b.disabled) return; const a = b.dataset.dw, list = dwgList(), k = list.findIndex(d => d.id === dwgCur);
  if (a === 'close') { dwgOpen = false; dwgGeoSave({ open: false }); syncDwg(true); }
  else if (a === 'prev' && k > 0) dwgGo(list[k - 1].id);
  else if (a === 'next' && k >= 0 && k < list.length - 1) dwgGo(list[k + 1].id);
  else if (a === 'in') dwgZoom(1.5); else if (a === 'out') dwgZoom(1 / 1.5);
  else if (a === 'fit') { dwgView = { k: 1, x: 0.5, y: 0.5 }; dwgLayout(); dwgRemember(); }
  else if (a === 'add') dwgPick(null); else if (a === 'refill') dwgPick(dwgCur); else if (a === 'more') dwgSettings();
  else if (a === 'pins') { dwgPinsOn = !dwgPinsOn; dwgGeoSave({ pins: dwgPinsOn }); syncDwg(true); showToast(dwgPinsOn ? '3D 底圖顯示出來了' : '3D 底圖暫時隱藏（圖面還在，隨時可以再打開）'); }
  else if (a === 'cal-x') { dwgCal = null; dwgCalDraw(); } else if (a === 'cal-ask') dwgCalAsk(); });

// ── 改名、移除 ──
// ── 3D 底圖的方向：R＝圖的右邊在 3D 的方向、D＝圖的下方、N＝朝向看圖的人（用來把圖墊高一點點，不和地面、牆面重疊閃爍）──
const DWG_FR = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], DWG_WR = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1]];
const dwgPinFrame = (pin) => (pin.pl === 'wall' ? { R: DWG_WR[pin.r], D: [0, -1, 0], N: DWG_WR[(pin.r + 3) % 4] } : { R: DWG_FR[pin.r], D: DWG_FR[(pin.r + 1) % 4], N: [0, 1, 0] });
function dwgPinMesh(d, tex) { const p = d.pin, W = p.W, H = W * d.h / d.w, f = dwgPinFrame(p), pos = [];
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let a = 0; a < 3; a++) pos.push(p.p[a] + f.R[a] * (u - p.ax) * W + f.D[a] * (v - p.ay) * H + f.N[a] * 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...(p.st === 'full' ? { opacity: 0.72 } : { blending: THREE.MultiplyBlending }) }));
  m.userData = { dwgPin: d.id }; m.renderOrder = 1; return m; }
function dwgPinClear() { [...dwgPinGroup.children].forEach(m => { dwgPinGroup.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
function dwgPinDrop(id) { const pr = dwgTex.get(id); if (pr) { dwgTexFree(pr); dwgTex.delete(id); } dwgPinSig = '\u0000'; }
// 資料怎麼記，3D 裡就怎麼畫：只在「施工子步驟」顯示（和現場環境一樣），圖檔不在這台裝置上的就不畫
function dwgPinSync(s3) { const item = getCurrentItem(), list = s3 && item && dwgPinsOn ? (item.drawings || []).filter(d => d.pin && !d.pin.hide) : [];
  const sig = list.map(d => `${d.id}|${JSON.stringify(d.pin)}|${d.w}x${d.h}`).join('\u0002'); if (sig === dwgPinSig) return; dwgPinSig = sig; const tok = ++dwgPinTok;
  dwgPinClear(); const keep = new Set(list.map(d => d.id)); for (const [id, pr] of dwgTex) if (!keep.has(id)) { dwgTexFree(pr); dwgTex.delete(id); }
  list.slice(0, DWG_PIN_MAX).forEach(async (d) => { let pr = dwgTex.get(d.id); if (!pr) { pr = dwgUrl(d.id).then(u => (u ? dwgTexLoad(u) : null)).catch(() => null); dwgTex.set(d.id, pr); }
    const t = await pr; if (!t) { if (dwgTex.get(d.id) === pr) dwgTex.delete(d.id); return; } if (tok === dwgPinTok) dwgPinGroup.add(dwgPinMesh(d, t)); }); }
// 貼圖載好才回傳（還沒載好就放進場景，「只留線條」會先黑一下）
const dwgTexLoad = (u) => new Promise((res) => { const t = new THREE.TextureLoader().load(u, () => res(t), undefined, () => { t.dispose(); res(null); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = editRenderer.capabilities.getMaxAnisotropy(); });
const dwgTexFree = (pr) => { Promise.resolve(pr).then(t => t && t.dispose()).catch(() => {}); };

// ── 對位：在圖上點兩點、輸入實際距離，定出比例；第 ① 點就是對到 3D 位置的那一點 ──
function dwgCalStart() { const d = dwgNow(); if (!d) return; if (dwgEl('dw-empty').style.display === 'flex') return showToast('這張圖的檔案不在這台裝置上，請先重新選檔', 'warning'); dwgCal = { id: d.id, pts: [] }; dwgCalDraw(); }
function dwgCalDraw() { const d = dwgNow(), b = dwgEl('dw-body'), on = !!(dwgCal && d && dwgCal.id === d.id && dwgEl('dw-empty').style.display !== 'flex'); dwgEl('dw-cal').style.display = on ? 'flex' : 'none'; b.classList.toggle('cal', on); dwgWin.classList.toggle('caling', on);
  const s = on ? dwgClamp() * dwgView.k : 0; [0, 1].forEach(i => { const mk = dwgEl('dw-mk' + i), q = on && dwgCal.pts[i]; if (!q) { mk.style.display = 'none'; return; } mk.style.display = 'block'; mk.style.left = (b.clientWidth / 2 + (q[0] - dwgView.x) * d.w * s).toFixed(1) + 'px'; mk.style.top = (b.clientHeight / 2 + (q[1] - dwgView.y) * d.h * s).toFixed(1) + 'px'; });
  if (!on) return; const n = dwgCal.pts.length; dwgEl('dw-cal-go').style.display = n === 2 ? '' : 'none';
  dwgEl('dw-cal-t').textContent = n === 0 ? '① 點圖上要對到 3D 位置的那一點（例如牆角）。可以先放大再點' : n === 1 ? '② 再點第二點：它和第 ① 點的實際距離你知道（離越遠越準）' : '兩點都點好了。再點一下圖面可以重點'; }
function dwgCalTap(cx, cy) { const d = dwgNow(), b = dwgEl('dw-body'); if (!dwgCal || !d || dwgCal.id !== d.id) return; const r = b.getBoundingClientRect(), s = dwgClamp() * dwgView.k, u = dwgView.x + (cx - r.left - r.width / 2) / (d.w * s), v = dwgView.y + (cy - r.top - r.height / 2) / (d.h * s);
  if (u < 0 || u > 1 || v < 0 || v > 1) return showToast('請點在圖面上', 'warning'); if (dwgCal.pts.length >= 2) dwgCal.pts = [];
  if (dwgCal.pts.length === 1 && Math.hypot((u - dwgCal.pts[0][0]) * d.w, (v - dwgCal.pts[0][1]) * d.h) * s < 40) return showToast('第二點要離第一點遠一點（太近的話比例會不準）', 'warning');
  dwgCal.pts.push([u, v]); dwgCalDraw(); if (dwgCal.pts.length === 2) { const [a, c] = dwgCal.pts; if (Math.hypot((c[0] - a[0]) * d.w, (c[1] - a[1]) * d.h) < Math.max(d.w, d.h) * 0.15) showToast('這兩點離得比較近，比例可能不夠準。建議放大後，點相距遠一點的兩點', 'warning'); dwgCalAsk(); } }
const dwgPinDir = { floor: ['不旋轉（圖的上方朝後）', '順時針轉 90°', '轉 180°', '逆時針轉 90°'], wall: ['從前面看的立面', '從右邊看的立面', '從後面看的立面', '從左邊看的立面'] };
const dwgPinOpt = (list, cur) => list.map((t, i) => `<option value="${i}"${i === cur ? ' selected' : ''}>${t}</option>`).join('');
const dwgPinFields = (p) => `<div class="field"><label for="m-pin-pl">貼在哪裡</label><select class="input" id="m-pin-pl"><option value="floor"${p.pl === 'wall' ? '' : ' selected'}>地面（平面圖）</option><option value="wall"${p.pl === 'wall' ? ' selected' : ''}>牆面（立面圖）</option></select></div><div class="field"><label for="m-pin-r">方向</label><select class="input" id="m-pin-r">${dwgPinOpt(dwgPinDir[p.pl === 'wall' ? 'wall' : 'floor'], p.r)}</select></div><div class="field"><label for="m-pin-st">顯示方式</label><select class="input" id="m-pin-st"><option value="line"${p.st === 'full' ? '' : ' selected'}>只留線條（白底變透明）</option><option value="full"${p.st === 'full' ? ' selected' : ''}>整張圖（半透明）</option></select></div>`;
function dwgPinWire() { const pl = dwgEl('m-pin-pl'); if (pl) pl.onchange = () => { dwgEl('m-pin-r').innerHTML = dwgPinOpt(dwgPinDir[pl.value === 'wall' ? 'wall' : 'floor'], 0); }; }
const dwgPinRead = () => ({ pl: dwgEl('m-pin-pl').value === 'wall' ? 'wall' : 'floor', r: Math.min(3, Math.max(0, Number(dwgEl('m-pin-r').value) | 0)), st: dwgEl('m-pin-st').value === 'full' ? 'full' : 'line' });
function dwgCalAsk() { const d = dwgNow(); if (!dwgCal || !d || dwgCal.id !== d.id || dwgCal.pts.length < 2) return; const [a, b] = dwgCal.pts, px = Math.hypot((b[0] - a[0]) * d.w, (b[1] - a[1]) * d.h), old = d.pin || { pl: 'floor', r: 0, st: 'line', p: [0, 0, 0] };
  openModal({ title: '貼進 3D 空間', confirmText: '貼上', bodyHtml: `<div class="dw-set"><div class="field"><label for="m-pin-dist">① 和 ② 兩點之間的實際距離（mm）</label><input class="input" id="m-pin-dist" type="number" min="1" step="1" inputmode="decimal" placeholder="例如 3600"></div>${dwgPinFields(old)}<p class="sp-hint">第 ① 點會放在 3D 的${d.pin ? `原本位置（X ${old.p[0]}、Y ${old.p[1]}、Z ${old.p[2]}）` : '原點（X 0、Y 0、Z 0）'}。貼好以後，在「⋯」裡可以調位置、換方向、暫時隱藏或取下。</p></div>`,
    onConfirm: () => { const dist = Number(dwgEl('m-pin-dist').value); if (!(dist > 0) || dist > 1e6) { showToast('請輸入兩點之間的實際距離（mm）', 'warning'); return false; }
      const W = dist / px * d.w; if (!(W >= 10 && W <= 2e6)) { showToast('算出來的圖面大小不合理，請確認距離，或把兩點點遠一點', 'warning'); return false; }
      const item = getCurrentItem(); if (!item || !(item.drawings || []).includes(d)) return; if (!d.pin && item.drawings.filter(x => x.pin).length >= DWG_PIN_MAX) { showToast(`一個工項最多貼 ${DWG_PIN_MAX} 張底圖，請先取下用不到的`, 'warning'); return false; }
      const r5 = (v) => Math.round(v * 1e5) / 1e5, again = !!d.pin; pushUndoSnapshot(again ? '底圖重新對位' : '貼上底圖'); d.pin = { ...dwgPinRead(), W: Math.round(W * 10) / 10, ax: r5(a[0]), ay: r5(a[1]), p: [...old.p] };
      dwgCal = null; dwgPinsOn = true; dwgGeoSave({ pins: true }); saveLibraryToStorage(); syncEditOverlays(); showToast(`已把「${d.name}」貼到${d.pin.pl === 'wall' ? '牆面' : '地面'}（整張約 ${Math.round(d.pin.W)} × ${Math.round(d.pin.W * d.h / d.w)} mm）`); } });
  dwgPinWire(); setTimeout(() => dwgEl('m-pin-dist')?.focus(), 60); }

// ── 圖面設定：改名、3D 底圖、移除 ──
function dwgSettings() { const d = dwgNow(); if (!d) return; const used = getCurrentItem().assemblySteps.filter(s => s.dwg && s.dwg.id === d.id).length, p = d.pin;
  const pinHtml = p ? `<div class="dw-pin"><b>3D 底圖</b>${dwgPinFields(p)}<div class="field"><label>第 ① 個對位點在 3D 的位置（mm）</label><div class="dw-xyz"><label>X 左右<input class="input" id="m-pin-x" type="number" step="1" value="${p.p[0]}"></label><label>Y 高度<input class="input" id="m-pin-y" type="number" step="1" value="${p.p[1]}"></label><label>Z 前後<input class="input" id="m-pin-z" type="number" step="1" value="${p.p[2]}"></label></div></div><p class="sp-hint">整張圖的實際大小約 ${Math.round(p.W)} × ${Math.round(p.W * d.h / d.w)} mm。</p><label class="dw-ck"><input type="checkbox" id="m-pin-hide"${p.hide ? ' checked' : ''}> 暫時不顯示這張底圖</label><div class="dw-row"><button type="button" class="btn btn-sm" id="m-pin-go">重新對位</button><button type="button" class="btn btn-sm" id="m-pin-off">取下底圖</button></div></div>`
    : `<div class="dw-pin"><b>貼進 3D 空間當底圖</b><p class="sp-hint">平面圖鋪在地面、立面圖貼在牆面，就能照著圖放料。做法：在圖上點兩個點、輸入它們的實際距離，定出比例。</p><button type="button" class="btn btn-sm" id="m-pin-go">開始對位</button></div>`;
  openModal({ title: '圖面設定', confirmText: '儲存', bodyHtml: `<div class="dw-set"><div class="field"><label for="m-dw-name">名稱</label><input class="input" id="m-dw-name" type="text" maxlength="60" value="${esc(d.name)}" placeholder="例如：平面圖、主臥立面"></div>${pinHtml}<div class="dw-pin"><button type="button" class="btn btn-sm btn-danger" id="m-dw-del" style="margin-top:0">移除這張圖</button><p class="sp-hint" style="margin-top:8px">移除後可以用復原（Ctrl Z）拿回來。${used ? `目前有 ${used} 個子步驟記住要看這張，移除後那幾步會改看清單裡的第一張。` : ''}${p ? '貼在 3D 的底圖也會一起拿掉。' : ''}</p></div></div>`,
    onConfirm: () => { const v = dwgEl('m-dw-name').value.trim().slice(0, 60); if (!v) { showToast('名稱不能空白', 'warning'); return false; } let np = null;
      if (d.pin) { const raw = ['x', 'y', 'z'].map(k => dwgEl('m-pin-' + k).value.trim()), xyz = raw.map(Number); if (raw.some(t => t === '') || !xyz.every(n => Number.isFinite(n) && Math.abs(n) <= 1e6)) { showToast('位置請輸入數字（mm）', 'warning'); return false; } np = { ...d.pin, ...dwgPinRead(), p: xyz.map(n => Math.round(n * 10) / 10) }; if (dwgEl('m-pin-hide').checked) np.hide = 1; else delete np.hide; if (JSON.stringify(np) === JSON.stringify(d.pin)) np = null; }
      if (v === d.name && !np) return; pushUndoSnapshot('修改圖面設定'); d.name = v; if (np) d.pin = np; saveLibraryToStorage(); syncEditOverlays(); } });
  dwgPinWire();
  dwgEl('m-pin-go').onclick = () => { closeModal(); dwgCalStart(); };
  if (dwgEl('m-pin-off')) dwgEl('m-pin-off').onclick = () => { pushUndoSnapshot('取下底圖'); delete d.pin; saveLibraryToStorage(); closeModal(); syncEditOverlays(); showToast(`已取下「${d.name}」的 3D 底圖（圖面還在清單裡）`); };
  dwgEl('m-dw-del').onclick = () => { const item = getCurrentItem(); pushUndoSnapshot('移除圖面'); dwgGet(d.id).then(rec => rec && rec.blob instanceof Blob && dwgPut(d.id, rec.blob)).catch(() => {}); item.drawings = item.drawings.filter(x => x.id !== d.id); item.assemblySteps.forEach(s => { if (s.dwg && s.dwg.id === d.id) delete s.dwg; }); if (!item.drawings.length) delete item.drawings; dwgCur = null; dwgKey = ''; saveLibraryToStorage(); closeModal(); syncEditOverlays(); showToast(`已移除圖面「${d.name}」`); }; }

// ── 加入：圖片直接放，PDF 先挑頁再轉成圖 ──
function dwgPick(refillId) { if (dwgBusy) return showToast('還在處理上一批圖面，請稍等', 'warning'); if (!refillId && dwgList().length >= DWG_MAX) return showToast(`一個工項最多放 ${DWG_MAX} 張圖面，請先移除用不到的`, 'warning'); dwgRefill = refillId || null; const fi = dwgEl('dw-file'); fi.multiple = !refillId; fi.click(); }
dwgEl('dw-file').onchange = async () => { const fi = dwgEl('dw-file'), files = [...fi.files], rf = dwgRefill; fi.value = ''; dwgRefill = null; if (!files.length || dwgBusy) return; dwgBusy = true; try { await dwgAddFiles(files, rf && dwgList().some(d => d.id === rf) ? rf : null); } catch (e) { console.error(e); showToast('圖面加入失敗，請再試一次', 'error'); } finally { dwgBusy = false; } };
const dwgBase = (n) => String(n || '圖面').replace(/\.[a-z0-9]{2,5}$/i, '').trim().slice(0, 48) || '圖面';
const dwgToBlob = (cv) => new Promise(res => cv.toBlob(b => (b ? res(b) : cv.toBlob(res, 'image/png')), 'image/webp', 0.9));
async function dwgAddFiles(files, refillId) { const out = [], home = (getCurrentItem() || {}).id;
  for (const f of files) { const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    if (f.size > 80e6) { showToast(`「${f.name}」太大了（超過 80 MB）`, 'warning'); continue; }
    if (pdf) { if (out.length) { await dwgCommit(out.splice(0), null, home); } await dwgAddPdf(f, refillId, home); if (refillId) return; continue; }
    const e = await dwgFromImage(f); if (e) out.push(e); if (refillId) break; }
  if (out.length) await dwgCommit(out, refillId, home); }
async function dwgFromImage(f) { let bmp; try { bmp = await createImageBitmap(f); } catch { showToast(`「${f.name}」不是看得懂的圖片（可以用 JPG、PNG、WebP 或 PDF）`, 'warning'); return null; }
  let w = bmp.width, h = bmp.height, blob = f; const big = Math.max(w, h) > DWG_SIDE * 1.25;
  if (big || f.size > 8e6 || f.type !== 'image/jpeg') { /* PNG、WebP 可能有透明底，一律畫到白底上：3D 底圖的「只留線條」是把白色當透明，透明底會變成一塊黑 */ const sc = big ? DWG_SIDE / Math.max(w, h) : 1, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc)); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, cv.width, cv.height); blob = await dwgToBlob(cv); w = cv.width; h = cv.height; }
  bmp.close?.(); return blob ? { blob, name: dwgBase(f.name), w, h } : null; }
async function dwgCommit(entries, refillId, home) { const item = getCurrentItem(); if (!item || !entries.length) return; if (home && item.id !== home) return showToast('處理圖面的時候換了工項，這次沒有加入。請回到原本的工項再加一次', 'warning');
  try {
    if (refillId) { const d = (item.drawings || []).find(x => x.id === refillId), e = entries[0]; if (!d) return; await dwgPut(d.id, e.blob); const old = dwgUrls.get(d.id); if (old) { URL.revokeObjectURL(old); dwgUrls.delete(d.id); } dwgMiss.delete(d.id); dwgPinDrop(d.id); pushUndoSnapshot('補上圖面'); d.w = e.w; d.h = e.h; dwgEl('dw-img').dataset.id = ''; dwgView = { k: 1, x: 0.5, y: 0.5 }; saveLibraryToStorage(); syncEditOverlays(); return showToast(`已補上「${d.name}」`); }
    const room = DWG_MAX - (item.drawings || []).length, use = entries.slice(0, Math.max(0, room)); if (!use.length) return showToast(`一個工項最多放 ${DWG_MAX} 張圖面`, 'warning');
    const names = new Set((item.drawings || []).map(d => d.name)), recs = [];
    for (const e of use) { const id = uid('dwg'); await dwgPut(id, e.blob); let nm = e.name, n = 2; while (names.has(nm)) nm = `${e.name} (${n++})`; names.add(nm); recs.push({ id, name: nm, w: e.w, h: e.h }); }
    pushUndoSnapshot('加入圖面'); item.drawings = [...(item.drawings || []), ...recs]; dwgCur = recs[0].id; dwgView = { k: 1, x: 0.5, y: 0.5 }; dwgOpen = true; dwgGeoSave({ open: true }); saveLibraryToStorage(); syncEditOverlays(); dwgRemember();
    showToast(use.length < entries.length ? `已加入 ${use.length} 張圖面；其餘 ${entries.length - use.length} 張超過上限（${DWG_MAX} 張）沒有加入` : `已加入 ${use.length} 張圖面`, use.length < entries.length ? 'warning' : 'success');
  } catch (e) { console.error(e); showToast('圖面存不進這台裝置（瀏覽器的儲存空間不夠，或這個瀏覽器不允許儲存）', 'error'); } }
function dwgPdfLib() { return dwgPdfP || (dwgPdfP = (async () => { const lib = await import(DWG_PDFJS + 'build/pdf.min.mjs'); try { const t = await (await fetch(DWG_PDFJS + 'build/pdf.worker.min.mjs')).text(); lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); } catch { lib.GlobalWorkerOptions.workerSrc = DWG_PDFJS + 'build/pdf.worker.min.mjs'; } return lib; })().catch((e) => { dwgPdfP = null; throw e; })); }
async function dwgPdfPage(doc, n, side, cv) { const pg = await doc.getPage(n), v1 = pg.getViewport({ scale: 1 }), sc = side <= 400 ? side / Math.max(v1.width, v1.height) : Math.min(4, side / Math.max(v1.width, v1.height)), vp = pg.getViewport({ scale: sc }); cv = cv || document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(vp.width)); cv.height = Math.max(1, Math.ceil(vp.height)); const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); await pg.render({ canvasContext: cx, viewport: vp }).promise; pg.cleanup?.(); return cv; }
async function dwgAddPdf(f, refillId, home) { showToast('正在讀 PDF…'); let lib, doc;
  try { lib = await dwgPdfLib(); } catch (e) { console.error(e); return showToast('讀 PDF 的元件載入不了（需要連網）。也可以先把那一頁存成圖片再加入', 'error'); }
  try { doc = await lib.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, cMapUrl: DWG_PDFJS + 'cmaps/', cMapPacked: true, standardFontDataUrl: DWG_PDFJS + 'standard_fonts/' }).promise; } catch (e) { return showToast(e && e.name === 'PasswordException' ? `「${f.name}」有密碼保護，打不開` : `「${f.name}」打不開，可能不是有效的 PDF`, 'error'); }
  const n = doc.numPages, base = dwgBase(f.name), room = refillId ? 1 : DWG_MAX - dwgList().length;
  const convert = async (pages, say) => { const out = []; for (let i = 0; i < pages.length; i++) { if (say && !say(i, pages.length)) return null; const cv = await dwgPdfPage(doc, pages[i], DWG_SIDE), blob = await dwgToBlob(cv); if (blob) out.push({ blob, name: n === 1 ? base : `${base.slice(0, 40)} 第${pages[i]}頁`, w: cv.width, h: cv.height }); cv.width = cv.height = 1; } return out; };
  if (n === 1) { try { const out = await convert([1]); if (out && out.length) await dwgCommit(out, refillId, home); else showToast(`「${f.name}」轉不出畫面`, 'error'); } catch (e) { console.error(e); showToast(`「${f.name}」轉不出畫面`, 'error'); } doc.destroy?.(); return; }
  await new Promise((done) => { let working = false, finished = false, tm = 0;
    const fin = () => { if (finished) return; finished = true; clearInterval(tm); try { doc.destroy?.(); } catch {} done(); };
    const pick = () => [...document.querySelectorAll('#m-dwp-grid input:checked')].map(c => Number(c.dataset.pg));
    const lock = (v) => document.querySelectorAll('#m-dwp-grid input,#m-dwp-all,#m-dwp-none').forEach(x => { x.disabled = v; });
    const cnt = () => { const m = dwgEl('m-dwp-n'), k = pick().length; if (m) m.textContent = k ? `已選 ${k} 頁` + (k > room ? `（只能再放 ${room} 張，超過的不會加入）` : '') : '還沒選'; const ok = dwgEl('modal-ok'); if (ok) ok.disabled = !k || working; };
    openModal({ title: refillId ? '挑一頁補上這張圖' : '挑要用的頁', confirmText: refillId ? '用這一頁' : '加入', bodyHtml: `<div class="dwp"><p class="sp-hint">「${esc(f.name.slice(0, 60))}」共 ${n} 頁。${refillId ? '點選要用的那一頁。' : `勾選要放進來的頁，每一頁會變成一張圖面（還可以再放 ${room} 張）。`}縮圖會一頁一頁慢慢出來，不用等，可以直接選。</p>${refillId ? '' : '<div class="dwp-bar"><button type="button" class="btn btn-sm" id="m-dwp-all">全選</button><button type="button" class="btn btn-sm" id="m-dwp-none">全不選</button><span id="m-dwp-n"></span></div>'}<div class="dwp-grid" id="m-dwp-grid">${Array.from({ length: n }, (_, i) => `<label class="dwp-pg"><input type="${refillId ? 'radio' : 'checkbox'}" name="m-dwp" data-pg="${i + 1}"><canvas width="8" height="8" data-th="${i + 1}"></canvas><span>第 ${i + 1} 頁</span></label>`).join('')}</div><div id="m-dwp-msg" class="sp-hint" aria-live="polite" style="margin-top:8px"></div></div>`,
      onConfirm: () => { const pages = pick().slice(0, room); if (!pages.length || working) return false; working = true; cnt(); lock(true);
        convert(pages, (i, t) => { const m = dwgEl('m-dwp-msg'); if (!m) return false; m.textContent = `正在轉第 ${i + 1}／${t} 張…（頁面大的話要等幾秒）`; return true; })
          .then(async (out) => { if (out) { if (grid.isConnected) closeModal(); if (out.length) await dwgCommit(out, refillId, home); else showToast('選的頁轉不出畫面', 'error'); } fin(); })
          .catch((e) => { console.error(e); showToast('這份 PDF 轉換失敗，請再試一次', 'error'); working = false; if (grid.isConnected) { const m = dwgEl('m-dwp-msg'); if (m) m.textContent = '轉換失敗，請再試一次'; lock(false); cnt(); } });
        return false; } });
    const grid = dwgEl('m-dwp-grid'); grid.addEventListener('change', cnt); const all = (v) => { grid.querySelectorAll('input').forEach(c => { c.checked = v; }); cnt(); };
    if (dwgEl('m-dwp-all')) { dwgEl('m-dwp-all').onclick = () => all(true); dwgEl('m-dwp-none').onclick = () => all(false); } cnt();
    // 縮圖一頁一頁畫；對話框關掉就停
    (async () => { for (let i = 1; i <= n && grid.isConnected && !finished && !working; i++) { const c = grid.querySelector(`canvas[data-th="${i}"]`); try { await dwgPdfPage(doc, i, 224, c); } catch {} } })();
    tm = setInterval(() => { if (!grid.isConnected && !working) fin(); }, 300);
  }); }
/* ── 59. 視角圖示列（常駐，不用開清單） ── */
const VW = { iso: ['等角', '等角視圖（透視）', null], top: ['上', '上視圖（正交）', [0, 1, 0]], front: ['前', '前視圖（正交）', [0, 0, 1]], side: ['右', '右側視圖（正交）', [1, 0, 0]], back: ['後', '後視圖（正交）', [0, 0, -1]], left: ['左', '左側視圖（正交）', [-1, 0, 0]] };
const vwFace = { top: '10,2 17,6 10,10 3,6', front: '3,6 10,10 10,18 3,14', side: '17,6 10,10 10,18 17,14', back: '10,2 17,6 17,14 10,10', left: '10,2 3,6 3,14 10,10' };
function vwIcon(k) {
  const hid = k === 'back' || k === 'left', f = vwFace[k];
  return `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">${f ? `<polygon points="${f}" fill="currentColor" fill-opacity="${hid ? .22 : .8}" stroke="none"/>` : '<polygon points="10,2 17,6 17,14 10,18 3,14 3,6" fill="currentColor" fill-opacity=".16" stroke="none"/>'}<polygon points="10,2 17,6 17,14 10,18 3,14 3,6"/><path d="M3 6l7 4 7-4M10 10v8"/>${hid ? '<path d="M10 2v8M10 10l' + (k === 'back' ? '7 4' : '-7 4') + '" stroke-dasharray="1.6 1.6"/>' : ''}</svg>`;
}
const viewBar = document.createElement('div'); viewBar.id = 'view-bar';
viewBar.innerHTML = Object.entries(VW).map(([k, v]) => `<button type="button" data-vw="${k}" title="${v[1]}" aria-label="${v[1]}">${vwIcon(k)}<span>${v[0]}</span></button>`).join('') + `<i></i><button type="button" data-vw="focus" title="聚焦選取物件（沒選取則顯示全部）(F)" aria-label="聚焦選取物件"><svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="10" cy="10" r="6.5"/><circle cx="10" cy="10" r="2.2" fill="currentColor" stroke="none"/></svg><span>聚焦</span></button>`;
editCanvasWrap.appendChild(viewBar);
function vwGo(k) {
  if (k === 'focus') return focusSelectedObjects();
  if (k === 'back' || k === 'left') {
    setEditCameraView(k === 'back' ? 'front' : 'side'); const c = editOrbit.target, d = VW[k][2];
    editOrthoCamera.position.set(c.x + d[0] * 4000, c.y, c.z + d[2] * 4000); editOrbit.update(); orthoBaseDir = editOrthoCamera.position.clone().sub(c).normalize();
    switchEditCamera(true, k === 'back' ? '正交・後視圖' : '正交・左側視圖');
  } else setEditCameraView(k);
  vwSync();
}
function vwSync() {
  const dir = editCamera.position.clone().sub(editOrbit.target).normalize(), ortho = editCamera === editOrthoCamera; let on = null;
  if (ortho) { for (const [k, v] of Object.entries(VW)) if (v[2] && dir.x * v[2][0] + dir.y * v[2][1] + dir.z * v[2][2] > 0.9995) on = k; }
  else if (dir.dot(new THREE.Vector3(0.72, 0.58, 0.85).normalize()) > 0.9995) on = 'iso';
  viewBar.querySelectorAll('[data-vw]').forEach(b => b.classList.toggle('toggled', b.dataset.vw === on));
}
viewBar.addEventListener('click', (e) => { const b = e.target.closest('[data-vw]'); if (b) { vwGo(b.dataset.vw); b.blur(); } });
viewBar.addEventListener('pointerdown', (e) => e.stopPropagation());
editOrbit.addEventListener('change', vwSync); setTimeout(vwSync, 400);

/* ── 60. 工具列可拖曳＋停靠（拖到畫面邊緣會吸附固定；雙擊把手回預設） ── */
const BAR_KEY = 'work_item_bar_pos_v2', BARS = {}, DOCKS = {};
const dockArea = document.createElement('div'); dockArea.id = 'dock-area'; editCanvasWrap.parentElement.insertBefore(dockArea, editCanvasWrap);
for (const side of ['top', 'left', 'right', 'bottom']) { const d = document.createElement('div'); d.className = 'dock'; d.dataset.dock = side; DOCKS[side] = d; }
dockArea.append(DOCKS.left, editCanvasWrap, DOCKS.right, DOCKS.bottom);
{ const tb = document.querySelector('#edit-workspace > .sub-toolbar'); tb.insertBefore(DOCKS.top, tb.children[1] || null); }
const barLoad = () => { try { return JSON.parse(localStorage.getItem(BAR_KEY) || '{}'); } catch { return {}; } };
const LAND_Q = '(pointer:coarse) and (orientation:landscape) and (max-height:520px) and (max-width:960px)', LAND_MQ = matchMedia(LAND_Q); // 手機橫放：沿用手機版的操作方式，只是面板改從右邊出來
const PHONE_MQ = matchMedia('(max-width:600px),' + LAND_Q); // 手機：工具列與視角列的位置固定，不用也不改電腦上存的位置
function barSaveAll() { const s = barLoad(); for (const [k, b] of Object.entries(BARS)) { if (PHONE_MQ.matches && k !== 'gizmo') continue; const side = b.el.parentElement?.dataset?.dock; if (side) s[k] = { dock: side, i: [...b.el.parentElement.children].indexOf(b.el) }; else if (b.el.style.left) s[k] = [parseFloat(b.el.style.left), parseFloat(b.el.style.top)]; else delete s[k]; } localStorage.setItem(BAR_KEY, JSON.stringify(s)); }
function barDraggable(el, key, opt = {}) {
  const grip = document.createElement('div'); grip.className = 'bar-grip'; grip.title = opt.dockable === false ? '拖曳移動（雙擊回到原位）' : '拖曳移動；拖到畫面邊緣會停靠固定（雙擊回到預設位置）'; grip.innerHTML = '<b></b>'; el.prepend(grip);
  const clearPos = () => ['left', 'top', 'right', 'bottom'].forEach(k => el.style.removeProperty(k));
  const place = (x, y) => { const p = editCanvasWrap, mx = Math.max(0, p.clientWidth - el.offsetWidth), my = Math.max(0, p.clientHeight - el.offsetHeight); if (p.clientWidth > 0 && p.clientHeight > 0) { x = Math.min(mx, Math.max(0, x)); y = Math.min(my, Math.max(0, y)); } for (const [k, v] of [['left', x + 'px'], ['top', y + 'px'], ['right', 'auto'], ['bottom', 'auto']]) el.style.setProperty(k, v, 'important'); el.classList.toggle('tip-left', x > p.clientWidth / 2); el._onPlace?.(); };
  const floatAt = (x, y) => { if (el.parentElement !== editCanvasWrap) editCanvasWrap.appendChild(el); el.classList.remove('docked', 'bar-h', 'bar-v'); if (x == null) { clearPos(); el.classList.remove('tip-left'); el._onPlace?.(); } else place(x, y); };
  const dockTo = (side, before) => { clearPos(); DOCKS[side].insertBefore(el, before && before.parentElement === DOCKS[side] ? before : null); el.classList.add('docked'); el.classList.toggle('bar-h', side === 'top' || side === 'bottom'); el.classList.toggle('bar-v', side === 'left' || side === 'right'); el.classList.toggle('tip-left', side === 'right'); el._onPlace?.(); };
  const reset = () => { if (opt.def) dockTo(opt.def); else floatAt(null); };
  const b = BARS[key] = { el, dockTo, floatAt, apply() { const s = barLoad()[key]; if (!s) reset(); else if (s.dock && DOCKS[s.dock] && opt.dockable !== false) dockTo(s.dock); else if (Array.isArray(s)) floatAt(s[0], s[1]); else reset(); } };
  const near = (e) => { if (opt.dockable === false) return null; const r = dockArea.getBoundingClientRect(), d = { left: e.clientX - r.left, right: r.right - e.clientX, top: e.clientY - r.top, bottom: r.bottom - e.clientY }; let best = null; for (const k of Object.keys(d)) { const sz = k === 'left' || k === 'right' ? DOCKS[k].offsetWidth : DOCKS[k].offsetHeight; if (d[k] > (k === 'top' ? -70 : -20) && d[k] < (k === 'top' ? 26 : Math.max(40, sz + 10)) && (!best || d[k] < d[best])) best = k; } return best; };
  let drag = null;
  const hot = (side) => { Object.values(DOCKS).forEach(d => d.classList.toggle('dock-hot', d.dataset.dock === side)); };
  const move = (e) => { if (!drag) return; if (!drag.moved) { if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return; drag.moved = true; if (el.classList.contains('docked')) { drag.ox = 12; drag.oy = 12; } el.classList.add('bar-dragging'); document.body.classList.add('bar-drag-on'); }
    const w = editCanvasWrap.getBoundingClientRect(); floatAt(e.clientX - w.left - drag.ox, e.clientY - w.top - drag.oy); drag.side = near(e); hot(drag.side); };
  const up = (e) => { window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); if (!drag) return; const d = drag; drag = null; el.classList.remove('bar-dragging'); document.body.classList.remove('bar-drag-on'); hot(null); if (!d.moved) return;
    if (d.side) { const horiz = d.side === 'top' || d.side === 'bottom', before = [...DOCKS[d.side].children].find(c => { if (c === el) return false; const r = c.getBoundingClientRect(); return horiz ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2; }); dockTo(d.side, before); }
    barSaveAll(); };
  grip.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); e.stopPropagation(); const r = el.getBoundingClientRect(); drag = { sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, moved: false, side: null }; window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); });
  grip.addEventListener('dblclick', (e) => { e.stopPropagation(); reset(); const s = barLoad(); delete s[key]; localStorage.setItem(BAR_KEY, JSON.stringify(s)); });
  el.addEventListener('pointerdown', (e) => { if (el.classList.contains('docked')) e.stopPropagation(); });
  window.addEventListener('resize', () => { if (!drag && el.parentElement === editCanvasWrap && el.style.left) place(parseFloat(el.style.left), parseFloat(el.style.top)); });
}
palette._onPlace = () => {
  const away = palette.classList.contains('docked') || !!palette.style.left; editCanvasWrap.classList.toggle('pal-away', away);
  const f = document.getElementById('pal-fly'); if (!f) return; ['left', 'top', 'right'].forEach(k => f.style.removeProperty(k)); if (!away || PHONE_MQ.matches) return;
  const r = palette.getBoundingClientRect(), w = editCanvasWrap.getBoundingClientRect(), FW = 290, side = palette.parentElement?.dataset?.dock;
  let x = side === 'top' || side === 'bottom' ? r.left - w.left : r.right - w.left + 8; if (x + FW > w.width) x = side ? w.width - FW - 8 : r.left - w.left - FW - 2;
  x = Math.max(8, Math.min(w.width - FW - 8, x)); const y = side === 'bottom' ? Math.max(8, w.height - 340) : Math.max(8, Math.min(w.height - 330, r.top - w.top));
  f.style.setProperty('left', x + 'px', 'important'); f.style.setProperty('top', y + 'px', 'important');
};
barDraggable(viewBar, 'view', { def: 'top' }); barDraggable(palette, 'palette', { def: 'left' }); axisGz.style.pointerEvents = 'auto'; barDraggable(axisGz, 'gizmo', { dockable: false });
function barApplyAll() { const s = barLoad(); Object.keys(BARS).sort((a, b) => (s[a]?.i ?? 0) - (s[b]?.i ?? 0)).forEach(k => BARS[k].apply()); if (PHONE_MQ.matches) { BARS.view.floatAt(null); BARS.palette.dockTo(LAND_MQ.matches ? 'left' : 'bottom'); } }
barApplyAll();
new ResizeObserver(() => palette._onPlace()).observe(editCanvasWrap);

/* ── 61. 拆步驟：先做出完成品，再把料分配到各個子步驟 ── */
const SPLIT_COL = ['#e5484d', '#3b82f6', '#30a46c', '#f59e0b', '#8b5cf6', '#0ea5a4', '#ec4899', '#84cc16', '#a16207', '#64748b'];
const splitPanel = document.createElement('div'); splitPanel.id = 'split-panel'; editCanvasWrap.appendChild(splitPanel);
['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'contextmenu', 'keydown'].forEach(t => splitPanel.addEventListener(t, (e) => e.stopPropagation()));
palette.querySelector('[data-pal="stretch"]').insertAdjacentHTML('afterend', `<button type="button" data-pal="split" data-tip="拆步驟：顯示整個完成品，選取要一起施作的料，拆成新的子步驟或移到既有步驟。料會依所屬步驟上色" aria-label="拆步驟">${palIc('<rect x="3" y="3.5" width="14" height="4" rx="1"/><rect x="3" y="12.5" width="6" height="4" rx="1"/><rect x="11" y="12.5" width="6" height="4" rx="1"/><path d="M10 7.5v2.5M6 12.5V10h8v2.5"/>')}</button>`);
function splitAll(item) { return [...item.assemblyItems.map(d => ({ kind: 'wood', id: d.instanceId, d })), ...item.extraLayers.map(d => ({ kind: 'layer', id: d.id, d })), ...item.fasteners.map(d => ({ kind: 'fastener', id: d.id, d }))]; }
function splitSet(on) { appState.splitMode = !!on; if (on) { cpEnd(); stEnd(); if (ghost) endGhost(false); if (appState.assemblyTool !== 'translate') setTool('translate'); } appState.selectedObjs = []; renderAll(false); splitRender(); modeSync(); }
function splitTint() {
  if (!appState.splitMode) return; const item = getCurrentItem(); if (!item) return;
  editContentGroup.children.forEach(root => { const k = root.userData?.kind; if (!k) return; const d = getObjectData(item, { kind: k, id: root.userData.id }); if (!d) return; const i = item.assemblySteps.findIndex(s => s.id === d.stepId), col = SPLIT_COL[(i < 0 ? 9 : i) % SPLIT_COL.length];
    root.traverse(m => { if (!m.isMesh || !m.material || m.userData.splitTinted) return; const one = (mt) => { const c = mt.clone(); if (c.color) c.color.set(col); if (c.map) c.map = null; c.needsUpdate = true; return c; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); m.userData.splitTinted = true; }); });
}
{ const _bes = buildEditScene; buildEditScene = function (...a) { const r = _bes(...a); try { splitTint(); } catch (err) { console.warn(err); } return r; }; }
function splitRender() {
  const on = !!appState.splitMode && appState.viewMode === 'edit' && appState.editStep === 3; splitPanel.style.display = on ? 'flex' : 'none'; palette.querySelector('[data-pal="split"]')?.classList.toggle('toggled', on); if (!on) return;
  if (splitPanel.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  const item = getCurrentItem(), all = splitAll(item), sel = appState.selectedObjs.length, esc2 = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  splitPanel.innerHTML = `<div class="sp-head"><b>拆步驟</b><button type="button" data-sp="close" aria-label="完成">完成</button></div><div class="sp-hint">${sel ? `已選 <b>${sel}</b> 件。選一個步驟移入，或拆成新步驟。` : '點料選取<i class="kb-only">（Shift＋點多選、Shift＋拖框選）</i><i class="touch-only">，可以連點多支，再點一次取消</i>。點步驟名稱左邊的色塊可選取該步驟全部的料。'}</div>` +
    item.assemblySteps.map((s, i) => { const n = all.filter(o => o.d.stepId === s.id).length, up = i > 0 && (item.assemblySteps[i - 1].phase || '') === (s.phase || ''), dn = i < item.assemblySteps.length - 1 && (item.assemblySteps[i + 1].phase || '') === (s.phase || '');
      return `<div class="sp-row" data-id="${s.id}"><button type="button" class="sp-sw" data-sp="pick" title="選取這個步驟全部的料" style="background:${SPLIT_COL[i % SPLIT_COL.length]}">${i + 1}</button><input type="text" value="${esc2(s.title)}" data-sp-title aria-label="步驟名稱"><span class="sp-n">${n} 件</span><button type="button" data-sp="up" title="往前移" ${up ? '' : 'disabled'}>↑</button><button type="button" data-sp="dn" title="往後移" ${dn ? '' : 'disabled'}>↓</button><button type="button" class="sp-in" data-sp="move" ${sel ? '' : 'disabled'} title="把選取的料移到這個步驟">移入</button></div>`; }).join('') +
    `<button type="button" class="sp-new" data-sp="new" ${sel ? '' : 'disabled'}>＋ 把選取的 ${sel || ''} 件拆成新步驟</button>`;
}
function splitMove(sid, label) { const item = getCurrentItem(); let n = 0; appState.selectedObjs.forEach(r => { const d = getObjectData(item, r); if (d && d.stepId !== sid) { d.stepId = sid; n++; } }); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); splitRender(); showToast(n ? `已把 ${n} 件移到「${label}」` : '這些料本來就在這個步驟'); }
splitPanel.addEventListener('click', (e) => {
  const b = e.target.closest('[data-sp]'); if (!b) return; const item = getCurrentItem(), row = b.closest('.sp-row'), sid = row?.dataset.id, i = item.assemblySteps.findIndex(s => s.id === sid), act = b.dataset.sp;
  if (act === 'close') return splitSet(false);
  if (act === 'pick') { appState.selectedObjs = splitAll(item).filter(o => o.d.stepId === sid).map(o => ({ kind: o.kind, id: o.id })); renderAll(false); splitRender(); return; }
  if (act === 'move') { if (!appState.selectedObjs.length) return; pushUndoSnapshot('拆步驟：移入步驟'); return splitMove(sid, item.assemblySteps[i].title); }
  if (act === 'up' || act === 'dn') { const j = act === 'up' ? i - 1 : i + 1; if (j < 0 || j >= item.assemblySteps.length) return; pushUndoSnapshot('調整子步驟順序'); [item.assemblySteps[i], item.assemblySteps[j]] = [item.assemblySteps[j], item.assemblySteps[i]]; saveLibraryToStorage(); renderAll(false); splitRender(); return; }
  if (act === 'new') { if (!appState.selectedObjs.length) return; pushUndoSnapshot('拆步驟：拆成新步驟'); const last = item.assemblySteps[item.assemblySteps.length - 1], ns = { id: uid('sub'), title: `步驟 ${item.assemblySteps.length + 1}`, desc: '', phase: last?.phase || '' }; item.assemblySteps.push(ns); splitMove(ns.id, ns.title); setTimeout(() => { const inp = splitPanel.querySelector(`.sp-row[data-id="${ns.id}"] input`); if (inp) { inp.focus(); inp.select(); } }, 60); }
});
splitPanel.addEventListener('change', (e) => { if (!e.target.matches('[data-sp-title]')) return; const item = getCurrentItem(), s = item.assemblySteps.find(x => x.id === e.target.closest('.sp-row').dataset.id), v = e.target.value.trim(); if (!s || !v) { e.target.value = s?.title || ''; return; } pushUndoSnapshot('改子步驟名稱'); s.title = v; saveLibraryToStorage(); renderAll(false); });
splitPanel.addEventListener('focusout', () => setTimeout(splitRender, 320));
splitPanel.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-sp-title]')) e.target.blur(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-pal="split"]')) splitSet(!appState.splitMode); else if (appState.splitMode && e.target.closest('[data-pal],[data-ptool]') && !e.target.closest('[data-pal="select"]')) splitSet(false); }, true);
window.addEventListener('pointerup', () => setTimeout(splitRender, 30)); window.addEventListener('keyup', () => setTimeout(splitRender, 30));
window.addEventListener('keydown', (e) => { if (!appState.splitMode || e.key !== 'Escape') return; const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return; if (appState.selectedObjs.length) return; e.preventDefault(); e.stopPropagation(); splitSet(false); }, true);

/* ── 62. 鋪滿：選板材的一個角當起點，拖兩個方向的箭頭決定範圍，自動鋪滿 ── */
var tl = null; const tlG = new THREE.Group(); editScene.add(tlG);
const TL_A = '#d946ef', TL_B = '#0891b2', TL_KEYS = ['w', 'h', 'd'];
const tlPanel = document.createElement('div'); tlPanel.id = 'tile-panel'; editCanvasWrap.appendChild(tlPanel);
['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'contextmenu'].forEach(t => tlPanel.addEventListener(t, (e) => e.stopPropagation()));
palette.querySelector('[data-pal="stretch"]').insertAdjacentHTML('beforebegin', `<button type="button" data-pal="tile" data-tip="鋪滿：點板材靠近起點的那個角，再拖兩個方向的箭頭決定範圍，板材會自動鋪滿（邊緣不足一片的會裁切）。可設定片與片的間距" aria-label="鋪滿">${palIc('<rect x="3.5" y="3.5" width="7" height="7" rx="1" fill="currentColor" fill-opacity=".85"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1" stroke-dasharray="2 2"/>')}</button>`);
function tlClear() { while (tlG.children.length) { const c = tlG.children.pop(); c.traverse?.(m => { m.geometry?.dispose?.(); m.material?.dispose?.(); }); } }
function tlEnd() { if (!tl) return; tl = null; tlClear(); tlPanel.style.display = 'none'; editCanvasWrap.classList.remove('cp-on'); palette.querySelector('[data-pal="tile"]')?.classList.remove('toggled'); modeSync(); }
function tlStart() { cpEnd(); stEnd(); if (appState.splitMode) splitSet(false); if (ghost) endGhost(false); if (relMode) { relMode = null; relSync(); } if (palFlyOpen) { palFlyOpen = false; palFlyRender(); } if (appState.assemblyTool !== 'translate') setTool('translate'); try { transformControls.detach(); } catch {} appState.selectedObjs = []; renderAll(false); tl = { stage: 'pick', hover: null }; editCanvasWrap.classList.add('cp-on'); palette.querySelector('[data-pal="tile"]')?.classList.add('toggled'); modeSync(); }
function tlFrame(d) { const dims = [d.w, d.h, d.d], ti = dims.indexOf(Math.min(...dims)), uv = [0, 1, 2].filter(i => i !== ti), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(d.rot[0], d.rot[1], d.rot[2])), ax = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)].map(v => v.applyQuaternion(q)); return { dims, ti, ui: uv[0], vi: uv[1], q, ax, c: new THREE.Vector3(...d.pos) }; }
function tlCorners(f) { const out = []; for (const su of [-1, 1]) for (const sv of [-1, 1]) out.push({ su, sv, p: f.c.clone().addScaledVector(f.ax[f.ui], su * f.dims[f.ui] / 2).addScaledVector(f.ax[f.vi], sv * f.dims[f.vi] / 2) }); return out; }
function tlHit(e) { const rect0 = cpRay(e); const hit = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind === 'layer'), true)[0]; if (!hit) { let nb = null; editContentGroup.children.forEach(root => { if (root.userData?.kind !== 'layer') return; const d = getObjectData(getCurrentItem(), { kind: 'layer', id: root.userData.id }); if (!d) return; const f = tlFrame(d), cs = tlCorners(f); cs.forEach(c => { const sp = cpScreen(c.p, rect0), dd = Math.hypot(sp[0] - e.clientX, sp[1] - e.clientY); if (dd < 30 && (!nb || dd < nb.dd)) nb = { d, f, cs, best: c, dd }; }); }); return nb; } let root = hit.object; while (root.parent && root.parent !== editContentGroup) root = root.parent; const d = getObjectData(getCurrentItem(), { kind: 'layer', id: root.userData.id }); if (!d) return null; const f = tlFrame(d), cs = tlCorners(f); let best = cs[0]; cs.forEach(c => { if (c.p.distanceTo(hit.point) < best.p.distanceTo(hit.point)) best = c; }); return { d, f, cs, best }; }
function tlPx(p) { const rect = editRenderer.domElement.getBoundingClientRect(), a = cpScreen(p, rect), b = cpScreen(p.clone().add(new THREE.Vector3().setFromMatrixColumn(editCamera.matrixWorld, 0)), rect); return 1 / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1])); }
function tlBall(p, col, r) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), new THREE.MeshBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: .95 })); m.position.copy(p); m.renderOrder = 999; return m; }
function tlTiles() { const t = tl, out = [], su = t.f.dims[t.f.ui], sv = t.f.dims[t.f.vi]; for (let i = 0; i < 60; i++) { const ou = i * (su + t.gap), lu = Math.min(su, t.LU - ou); if (lu < 1) break; for (let j = 0; j < 60; j++) { const ov = j * (sv + t.gap), lv = Math.min(sv, t.LV - ov); if (lv < 1) break; out.push({ i, j, ou, ov, lu, lv, cut: lu < su - 0.5 || lv < sv - 0.5 }); } } return out; }
function tlDraw() {
  tlClear(); if (!tl) return;
  if (tl.stage === 'pick') { const h = tl.hover; if (!h) return; h.cs.forEach(c => { const k = tlPx(c.p); tlG.add(tlBall(c.p, c === h.best ? '#f97316' : '#94a3b8', (c === h.best ? 9 : 5) * k)); }); return; }
  const t = tl, f = t.f, th = f.dims[f.ti];
  tlTiles().forEach(x => { if (x.i === 0 && x.j === 0) return; const sz = [0, 0, 0]; sz[f.ui] = x.lu; sz[f.vi] = x.lv; sz[f.ti] = th + 2; const m = new THREE.Mesh(new THREE.BoxGeometry(sz[0], sz[1], sz[2]), new THREE.MeshBasicMaterial({ color: x.cut ? '#f59e0b' : '#3b82f6', transparent: true, opacity: .42, depthWrite: false })); m.quaternion.copy(f.q); m.position.copy(t.o).addScaledVector(t.dU, x.ou + x.lu / 2).addScaledVector(t.dV, x.ov + x.lv / 2); tlG.add(m); const eg = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: x.cut ? '#b45309' : '#1d4ed8' })); eg.quaternion.copy(m.quaternion); eg.position.copy(m.position); tlG.add(eg); });
  for (const [dir, L, col, key] of [[t.dU, t.LU, TL_A, 'u'], [t.dV, t.LV, TL_B, 'v']]) { const tip = t.o.clone().addScaledVector(dir, L), k = tlPx(tip); const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([t.o, tip]), new THREE.LineBasicMaterial({ color: col, depthTest: false })); ln.renderOrder = 998; tlG.add(ln); const cone = new THREE.Mesh(new THREE.ConeGeometry(7 * k, 20 * k, 14), new THREE.MeshBasicMaterial({ color: col, depthTest: false })); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); cone.position.copy(tip).addScaledVector(dir, 18 * k); cone.renderOrder = 999; tlG.add(cone); tlG.add(tlBall(tip, col, (t.drag === key || t.hot === key ? 10 : 8) * k)); }
  tlG.add(tlBall(t.o, '#f97316', 6 * tlPx(t.o)));
  if (t.snap) { const u = t.snap.key === 'u', dir = u ? t.dU : t.dV, oth = u ? t.dV : t.dU, oL = u ? t.LV : t.LU, L = u ? t.LU : t.LV, a = t.o.clone().addScaledVector(dir, L).addScaledVector(oth, -oL * 0.15), b = t.o.clone().addScaledVector(dir, L).addScaledVector(oth, oL * 1.15), ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), new THREE.LineDashedMaterial({ color: '#16a34a', dashSize: 30, gapSize: 18, depthTest: false })); ln.computeLineDistances(); ln.renderOrder = 999; tlG.add(ln); tlG.add(tlBall(t.o.clone().addScaledVector(dir, L), '#16a34a', 11 * tlPx(t.o))); }
}
function tlPanelRender(keepFocus) {
  if (!tl || tl.stage !== 'range') { tlPanel.style.display = 'none'; return; } const t = tl, ts = tlTiles(), cut = ts.filter(x => x.cut).length, su = t.f.dims[t.f.ui], sv = t.f.dims[t.f.vi];
  const sum = `共 <b>${ts.length}</b> 片（含原本那片）：整片 ${ts.length - cut}、裁切 ${cut}` + (ts.length > 1 ? `<br>會新增 ${ts.length - 1} 片` : '<br>把箭頭拉出去，或輸入範圍') + (t.snap ? `<br><span style="color:#16a34a;font-weight:650">● 範圍 ${t.snap.key === 'u' ? 'A' : 'B'} 已吸附到「${t.snap.name}」的邊緣</span>` : '');
  if (keepFocus && tlPanel.querySelector('#tl-sum')) { tlPanel.querySelector('#tl-sum').innerHTML = sum; const a = tlPanel.querySelector('#tl-a'), b = tlPanel.querySelector('#tl-b'); if (document.activeElement !== a) a.value = Math.round(t.LU); if (document.activeElement !== b) b.value = Math.round(t.LV); return; }
  tlPanel.style.display = 'flex';
  tlPanel.innerHTML = `<div class="tp-head"><b>鋪滿</b><span>單片 ${su} × ${sv} mm</span></div><label><i style="background:${TL_A}"></i>範圍 A<input id="tl-a" type="number" min="${su}" step="1" value="${Math.round(t.LU)}"><em>mm</em></label><label><i style="background:${TL_B}"></i>範圍 B<input id="tl-b" type="number" min="${sv}" step="1" value="${Math.round(t.LV)}"><em>mm</em></label><label><i></i>片間距<input id="tl-gap" type="number" min="0" step="1" value="${t.gap}"><em>mm</em></label><label class="tp-chk"><input id="tl-snap" type="checkbox" ${t.snapOn !== false ? 'checked' : ''}>拖曳時吸附到其他料的邊緣<small>（按住 Alt 暫時不吸）</small></label><div id="tl-sum" class="tp-sum">${sum}</div><div class="tp-btn"><button type="button" data-tl="cancel">取消</button><button type="button" data-tl="ok" class="pri">確定鋪滿</button></div>`;
}
function tlBegin(h) { const f = h.f, c = h.best; tl = { stage: 'range', d: h.d, f, o: c.p.clone(), dU: f.ax[f.ui].clone().multiplyScalar(-c.su), dV: f.ax[f.vi].clone().multiplyScalar(-c.sv), LU: f.dims[f.ui], LV: f.dims[f.vi], gap: 0, drag: null, hot: null }; tlDraw(); tlPanelRender(); modeSync(); }
function tlNear(e) { if (!tl || tl.stage !== 'range') return null; const rect = editRenderer.domElement.getBoundingClientRect(); let best = null, bd = e.pointerType === 'touch' ? 34 : 22; for (const [dir, L, key] of [[tl.dU, tl.LU, 'u'], [tl.dV, tl.LV, 'v']]) { const tip = tl.o.clone().addScaledVector(dir, L), k = tlPx(tip); for (const off of [0, 18 * k]) { const s = cpScreen(tip.clone().addScaledVector(dir, off), rect), dd = Math.hypot(s[0] - e.clientX, s[1] - e.clientY); if (dd < bd) { bd = dd; best = key; } } } return best; }
function tlDragTo(e) { cpRay(e); const t = tl, dir = t.drag === 'u' ? t.dU : t.dV, ro = raycaster.ray.origin, rd = raycaster.ray.direction, w0 = t.o.clone().sub(ro), b = dir.dot(rd), dd = dir.dot(w0), ee = rd.dot(w0), den = 1 - b * b; if (Math.abs(den) < 1e-5) return; let L = (b * ee - dd) / den; const size = t.f.dims[t.drag === 'u' ? t.f.ui : t.f.vi], mod = size + t.gap, n = Math.max(1, Math.round((L + t.gap) / mod)), snapL = n * mod - t.gap, k = tlPx(t.o.clone().addScaledVector(dir, Math.max(L, size))); t.snap = null; let hit = null; if (t.snapOn !== false && !e.altKey) { tlEdges(dir).forEach(c => { if (c.t < size - 0.5) return; const dd = Math.abs(c.t - L); if (dd < 14 * k && (!hit || dd < hit.dd)) hit = { ...c, dd }; }); } if (hit) { L = Math.round(hit.t * 10) / 10; t.snap = { key: t.drag, name: hit.name }; } else { if (Math.abs(L - snapL) < 12 * k) L = snapL; L = Math.round(L); } L = Math.max(size, Math.min(60 * mod, L)); if (t.drag === 'u') t.LU = L; else t.LV = L; tlDraw(); tlPanelRender(true); }
function tlEdges(dir) { const item = getCurrentItem(), out = []; editContentGroup.children.forEach(root => { const k = root.userData?.kind; if (k !== 'wood' && k !== 'layer') return; const d = getObjectData(item, { kind: k, id: root.userData.id }); if (!d || d === tl.d) return; const o = stObb(k, d), c = o.c.clone().sub(tl.o).dot(dir), r = o.ax.reduce((a, ax, i) => a + Math.abs(ax.dot(dir)) * o.h[i], 0); out.push({ t: c - r, name: d.name }, { t: c + r, name: d.name }); }); return out; }
function tlCommit() {
  if (!tl || tl.stage !== 'range') return; const t = tl, f = t.f, ts = tlTiles().filter(x => !(x.i === 0 && x.j === 0)); if (!ts.length) return showToast('範圍還只有原本那一片，請把箭頭拉出去或輸入範圍', 'warning'); if (ts.length > 400) return showToast('一次最多鋪 400 片，請縮小範圍', 'warning');
  const item = getCurrentItem(), r1 = (n) => Math.round(n * 10) / 10; pushUndoSnapshot(`鋪滿 ${ts.length + 1} 片`);
  ts.forEach(x => { const c = JSON.parse(JSON.stringify(t.d)), p = t.o.clone().addScaledVector(t.dU, x.ou + x.lu / 2).addScaledVector(t.dV, x.ov + x.lv / 2), cen = t.o.clone().addScaledVector(t.dU, f.dims[f.ui] / 2).addScaledVector(t.dV, f.dims[f.vi] / 2), off = f.c.clone().sub(cen); p.add(off); c.id = uid('layer'); c[TL_KEYS[f.ui]] = r1(x.lu); c[TL_KEYS[f.vi]] = r1(x.lv); c.pos = [r1(p.x), r1(p.y), r1(p.z)]; c.stepId = appState.activeSubStepId; item.extraLayers.push(c); });
  const cut = ts.filter(x => x.cut).length; tlEnd(); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); showToast(`已鋪滿：新增 ${ts.length} 片（整片 ${ts.length - cut}、裁切 ${cut}）`);
}
tlPanel.addEventListener('input', (e) => { if (!tl) return; if (e.target.id === 'tl-snap') { tl.snapOn = e.target.checked; return; } tl.snap = null; const v = Number(e.target.value); if (!isFinite(v)) return; if (e.target.id === 'tl-gap') tl.gap = Math.max(0, v); else if (e.target.id === 'tl-a') tl.LU = Math.max(tl.f.dims[tl.f.ui], v); else if (e.target.id === 'tl-b') tl.LV = Math.max(tl.f.dims[tl.f.vi], v); tlDraw(); tlPanelRender(true); });
tlPanel.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); tlCommit(); } else if (e.key === 'Escape') { e.preventDefault(); tlEnd(); } });
tlPanel.addEventListener('click', (e) => { const b = e.target.closest('[data-tl]'); if (!b) return; if (b.dataset.tl === 'ok') tlCommit(); else tlEnd(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-pal="tile"]')) { if (tl) tlEnd(); else tlStart(); } else if (tl && e.target.closest('[data-pal],[data-ptool]')) tlEnd(); }, true);
window.addEventListener('pointerdown', (e) => {
  if (!tl || e.button !== 0 || e.target !== editRenderer.domElement) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return tlEnd();
  if (tl.stage === 'pick') { if (e.pointerType === 'touch') return; e.stopPropagation(); e.preventDefault(); cpEat = true; const h = tlHit(e); if (!h) return showToast('請點在板材上（靠近要當起點的那個角）', 'warning'); return tlBegin(h); }
  const k = tlNear(e); if (!k) return; e.stopPropagation(); e.preventDefault(); cpEat = true; tl.drag = k; editOrbit.enabled = false; tlDraw();
}, true);
window.addEventListener('pointermove', (e) => { if (!tl) return; if (tl.stage === 'pick') { if (e.buttons || e.target !== editRenderer.domElement) return; tl.hover = tlHit(e); tlDraw(); return; } if (tl.drag) { tlDragTo(e); return; } if (e.buttons) return; const k = e.target === editRenderer.domElement ? tlNear(e) : null; if (k !== tl.hot) { tl.hot = k; editRenderer.domElement.style.cursor = k ? 'var(--cur-move)' : ''; tlDraw(); } }, true);
window.addEventListener('pointercancel', () => { if (tl?.drag) { tl.drag = null; editOrbit.enabled = true; } }, true);
window.addEventListener('pointerup', () => { if (tl?.drag) { tl.drag = null; editOrbit.enabled = true; tlDraw(); tlPanelRender(true); } }, true);
editOrbit.addEventListener('change', () => { if (tl) tlDraw(); });
window.addEventListener('keydown', (e) => { if (!tl) return; const tg = e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return; if (e.key === 'Enter' && tl.stage === 'range') { e.preventDefault(); e.stopPropagation(); tlCommit(); } }, true);

/* ── 63. 畫線建骨架：在 2D 畫布畫拓樸線，依慣例把角材套到線上（設定可改） ── */
var sk = null;
const skWin = document.createElement('div'); skWin.id = 'sk-win'; document.body.appendChild(skWin);
palette.querySelector('[data-pal="free"]').insertAdjacentHTML('beforebegin', `<button type="button" data-pal="sketch" data-tip="畫線建骨架：開一張畫布畫出骨架的線，再一次把角材套到每條線上。對齊方式、誰通長誰夾中間都有慣例預設，可以改" aria-label="畫線建骨架">${palIc('<path d="M4 20V5h13"/><path d="M4 12h9M10.5 5v15" stroke-dasharray="2.2 2.2"/><path d="M15.5 16.5l4.2-4.2 2 2-4.2 4.2-2.6.6z" fill="currentColor" fill-opacity=".25"/>')}</button>`);
const SK_DEF = { plane: 'plan', rawId: '', stand: true, edge: 'outer', depth: 'near', level: 0, joint: 'long', cross: 'cut', mat: 'raw', stockId: '', bw: 0, splice: 'auto', sl: 600, scrap: true };
function skOpen() {
  toSelectTool(); const item = getCurrentItem(); if (!item?.rawMaterials?.length) return showToast('請先在步驟 1 加入角材原料', 'warning');
  const k0 = sk?.keep, keep = k0 && (!k0.item || k0.item === item.id) ? k0 : k0 ? { opts: k0.opts } : null; sk = { item: item.id, done: keep?.done || null, segs: keep?.segs || [], opts: { ...SK_DEF, ...(keep?.opts || {}) }, tool: 'line', chain: null, chain0: null, mouse: null, snap: null, sel: new Set(), typed: '', undo: [], view: keep?.view || null, pan: null, space: false };
  if (!item.rawMaterials.some(r => r.id === sk.opts.rawId)) sk.opts.rawId = item.rawMaterials[0].id; if (sk.opts.mat === 'stock' && !(item.stock || []).some(x => x.id === sk.opts.stockId)) sk.opts.mat = 'raw';
  skWin.innerHTML = `<div class="sk-head"><b>畫線建骨架</b><div class="sk-tools"><button type="button" data-skt="line" title="線段 (L)：點起點、再點終點，會連續畫下去；Esc 或右鍵結束">線段</button><button type="button" data-skt="rect" title="矩形 (R)：點兩個對角，或點第一角後打 915,1830 按 Enter">矩形</button><button type="button" data-skt="select" title="選取 (V)：點線選取、按住拖曳移動、空白處拖曳框選，Delete 刪除">選取</button><span class="sk-sep"></span><button type="button" data-ska="copy" title="複製 (C)：選線後點到新位置，可以連續放；放一條後打 x5 就排成 5 條">複製</button><button type="button" data-ska="array" title="等距排列 (A)：選一條線，自動等距排滿到對面，或指定間距和數量">等距排列</button><button type="button" data-ska="move" title="移動 (M)">移動</button><span class="sk-sep"></span><button type="button" data-ska="undo" title="復原 (Ctrl+Z)">復原</button><button type="button" data-ska="clear">清空</button><button type="button" data-ska="fit" title="顯示全部 (F)">顯示全部</button></div><span class="sk-hint" id="sk-hint"></span><button type="button" class="sk-x" data-ska="close" aria-label="關閉">✕</button></div><div class="sk-body"><div class="sk-cv-wrap"><canvas id="sk-cv"></canvas><div id="sk-status"></div></div><aside class="sk-side" id="sk-side"></aside></div>`;
  skWin.classList.add('open'); if (touchUI) { skWin.querySelector('.sk-head').insertAdjacentHTML('beforeend', '<div id="sk-touch"></div>'); skBarSig = ''; } skSide(); skResize(); if (!sk.view) skFit(); skToolSync(); skDraw();
}
function skClose(applied) { if (!sk) return; const k = { segs: sk.segs, opts: sk.opts, view: sk.view, item: sk.item, done: sk.done }; sk = k ? { keep: k } : null; skWin.classList.remove('open'); skWin.innerHTML = ''; }
function skOn() { return !!(sk && sk.segs && skWin.classList.contains('open')); }
function skRaw() { const item = getCurrentItem(); return item.rawMaterials.find(r => r.id === sk.opts.rawId) || item.rawMaterials[0]; }
function skStock() { return sk.opts.mat === 'stock' ? (getCurrentItem().stock || []).find(x => x.id === sk.opts.stockId) || null : null; }
function skDims() { const r = skRaw(), o = sk.opts, b = skStock(); if (b) { const d = [b.w, b.h, b.d].sort((x, y) => x - y), bw = Math.max(1, Math.min(o.bw > 0 ? o.bw : d[1], d[2])); return { W: d[0], D: bw, raw: r, stock: b, sd: d, fits: (L) => [d[0], L, bw].sort((x, y) => x - y).every((v, i) => v <= d[i] + 0.01) }; } const nar = Math.min(r.w, r.h), wid = Math.max(r.w, r.h), W = o.stand === false ? wid : nar; return { W, D: W === nar ? wid : nar, raw: r, stock: null, flat: W === r.w, nar, wid, fits: (L) => L <= r.length + 0.5 }; }
function skCv() { return skWin.querySelector('#sk-cv'); }
function skResize() { const c = skCv(); if (!c) return; const r = c.parentElement.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = Math.max(50, r.width * dpr); c.height = Math.max(50, r.height * dpr); c.style.width = r.width + 'px'; c.style.height = r.height + 'px'; sk.cw = r.width; sk.ch = r.height; sk.dpr = dpr; }
function skFit() { const pts = sk.segs.flatMap(s => [s.a, s.b]).concat(skSite().filter(r => !r.face).flatMap(r => [[r.x0, r.y0], [r.x1, r.y1]])); let x0 = -400, x1 = 2600, y0 = -400, y1 = 1900; if (pts.length) { x0 = Math.min(...pts.map(p => p[0])); x1 = Math.max(...pts.map(p => p[0])); y0 = Math.min(...pts.map(p => p[1])); y1 = Math.max(...pts.map(p => p[1])); const m = Math.max(300, (x1 - x0) * 0.2, (y1 - y0) * 0.2); x0 -= m; x1 += m; y0 -= m; y1 += m; } const s = Math.min(sk.cw / (x1 - x0), sk.ch / (y1 - y0)); sk.view = { s, ox: sk.cw / 2 - (x0 + x1) / 2 * s, oy: sk.ch / 2 + (y0 + y1) / 2 * s }; }
const skS = (p) => [sk.view.ox + p[0] * sk.view.s, sk.view.oy - p[1] * sk.view.s], skWp = (x, y) => [(x - sk.view.ox) / sk.view.s, (sk.view.oy - y) / sk.view.s];
function skPush() { sk.undo.push(JSON.stringify(sk.segs)); if (sk.undo.length > 80) sk.undo.shift(); }
function skUndo() { if (!sk.undo.length) return; sk.segs = JSON.parse(sk.undo.pop()); sk.sel.clear(); sk.chain = null; sk.chain0 = null; skSide(); skDraw(); }
function skAdd(a, b) { if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1) return false; sk.segs.push({ a: [Math.round(a[0] * 1000) / 1000, Math.round(a[1] * 1000) / 1000], b: [Math.round(b[0] * 1000) / 1000, Math.round(b[1] * 1000) / 1000] }); return true; }
function skSite() {
  const plan = sk.opts.plane === 'plan'; if (sk._site && sk._site.plan === plan) return sk._site.list;
  const list = (getCurrentItem().site || []).filter(x => !x.hide).map(x => { const hx = x.size[0] / 2, hy = x.size[1] / 2, hz = x.size[2] / 2; return plan ? { x0: x.pos[0] - hx, x1: x.pos[0] + hx, y0: -(x.pos[2] + hz), y1: -(x.pos[2] - hz), face: x.size[1] < Math.min(x.size[0], x.size[2]), name: x.name } : { x0: x.pos[0] - hx, x1: x.pos[0] + hx, y0: x.pos[1] - hy, y1: x.pos[1] + hy, face: x.size[2] < Math.min(x.size[0], x.size[1]), name: x.name }; });
  sk._site = { plan, list }; return list;
}
function skSiteSegs() { return skSite().flatMap(r => [{ a: [r.x0, r.y0], b: [r.x1, r.y0] }, { a: [r.x1, r.y0], b: [r.x1, r.y1] }, { a: [r.x1, r.y1], b: [r.x0, r.y1] }, { a: [r.x0, r.y1], b: [r.x0, r.y0] }]); }
function skSnap(mx, my, from, ev) {
  const p = skWp(mx, my), tc = ev?.pointerType === 'touch', tolE = (tc ? 22 : 12) / sk.view.s, tolS = (tc ? 13 : 8) / sk.view.s, SS = skSiteSegs(), all = (sk._skip ? sk.segs.filter((_, i) => !sk.sel.has(i)) : sk.segs).concat(SS), ends = [[0, 0], ...all.flatMap(s => [s.a, s.b])]; if (sk.chain0) ends.push(sk.chain0);
  let best = null; ends.forEach(e => { const d = Math.hypot(e[0] - p[0], e[1] - p[1]); if (d < tolE && (!best || d < best.d)) best = { e, d }; }); if (best) return { p: [...best.e], kind: '端點' };
  const q = [...p], set = [false, false]; let lock = null, gx = null, gy = null;
  if (from && !ev?.shiftKey) { const dx = p[0] - from[0], dy = p[1] - from[1], t = Math.tan(8 * Math.PI / 180); if (Math.abs(dy) <= Math.abs(dx) * t) { q[1] = from[1]; set[1] = true; lock = 'h'; } else if (Math.abs(dx) <= Math.abs(dy) * t) { q[0] = from[0]; set[0] = true; lock = 'v'; } }
  ends.forEach(e => { if (!set[0] && Math.abs(q[0] - e[0]) < tolS) { q[0] = e[0]; set[0] = true; gx = e; } if (!set[1] && Math.abs(q[1] - e[1]) < tolS) { q[1] = e[1]; set[1] = true; gy = e; } });
  if (!lock && !gx && !gy) { let on = null; all.forEach(s => { const vx = s.b[0] - s.a[0], vy = s.b[1] - s.a[1], L2 = vx * vx + vy * vy; if (L2 < 1) return; const t = Math.max(0, Math.min(1, ((p[0] - s.a[0]) * vx + (p[1] - s.a[1]) * vy) / L2)), c = [s.a[0] + vx * t, s.a[1] + vy * t], d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < tolS && (!on || d < on.d)) on = { c, d, s }; }); if (on) { const g = ev?.altKey ? 1 : 10, c = on.c, s = on.s; if (Math.abs(s.a[1] - s.b[1]) < 0.5) c[0] = Math.round(c[0] / g) * g; else if (Math.abs(s.a[0] - s.b[0]) < 0.5) c[1] = Math.round(c[1] / g) * g; return { p: c, kind: '線上' }; } }
  else if (lock) { let on = null; all.forEach(s => { const hz = Math.abs(s.a[1] - s.b[1]) < 0.5, vt = Math.abs(s.a[0] - s.b[0]) < 0.5; if (lock === 'h' && vt && !set[0] && Math.abs(s.a[0] - q[0]) < tolS && q[1] >= Math.min(s.a[1], s.b[1]) - 1 && q[1] <= Math.max(s.a[1], s.b[1]) + 1) on = [s.a[0], q[1]]; if (lock === 'v' && hz && !set[1] && Math.abs(s.a[1] - q[1]) < tolS && q[0] >= Math.min(s.a[0], s.b[0]) - 1 && q[0] <= Math.max(s.a[0], s.b[0]) + 1) on = [q[0], s.a[1]]; }); if (on) return { p: on, kind: '線上', lock }; }
  const g = ev?.altKey ? 1 : 10; if (!set[0]) q[0] = Math.round(q[0] / g) * g; if (!set[1]) q[1] = Math.round(q[1] / g) * g;
  return { p: q, lock, gx, gy, kind: lock ? (lock === 'h' ? '水平' : '垂直') : '' };
}
function skMembers() {
  const { W } = skDims(), hw = W / 2, o = sk.opts, S = sk.segs, pts = S.flatMap(s => [s.a, s.b]); if (!S.length) return [];
  const bx0 = Math.min(...pts.map(p => p[0])), bx1 = Math.max(...pts.map(p => p[0])), by0 = Math.min(...pts.map(p => p[1])), by1 = Math.max(...pts.map(p => p[1])), sgnE = o.edge === 'outer' ? 1 : o.edge === 'inner' ? -1 : 0;
  const M = S.map((s, i) => { const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1]; if (Math.abs(dy) < 0.5) { const y = s.a[1]; let off = 0; if (sgnE && by1 - by0 > 1) { if (Math.abs(y - by1) < 0.5) off = -hw * sgnE; else if (Math.abs(y - by0) < 0.5) off = hw * sgnE; } return { i, ax: 0, pos: y, off, lo: Math.min(s.a[0], s.b[0]), hi: Math.max(s.a[0], s.b[0]) }; } if (Math.abs(dx) < 0.5) { const x = s.a[0]; let off = 0; if (sgnE && bx1 - bx0 > 1) { if (Math.abs(x - bx1) < 0.5) off = -hw * sgnE; else if (Math.abs(x - bx0) < 0.5) off = hw * sgnE; } return { i, ax: 1, pos: x, off, lo: Math.min(s.a[1], s.b[1]), hi: Math.max(s.a[1], s.b[1]) }; } return { i, ax: -1, a: s.a, b: s.b }; });
  const out = []; M.forEach(m => {
    if (m.ax < 0) { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]); out.push({ i: m.i, cx: (m.a[0] + m.b[0]) / 2, cy: (m.a[1] + m.b[1]) / 2, ang: Math.atan2(m.b[1] - m.a[1], m.b[0] - m.a[0]), len: L, hw }); return; }
    let lo = m.lo, hi = m.hi; const len0 = m.hi - m.lo;
    for (const end of ['lo', 'hi']) { const e = m[end]; const x = M.find(n => n.ax === 1 - m.ax && Math.abs(n.pos - e) < 1 && m.pos >= n.lo - 1 && m.pos <= n.hi + 1); if (!x) continue; const xEnd = Math.abs(m.pos - x.lo) < 1 || Math.abs(m.pos - x.hi) < 1; let win = false; if (xEnd) { const xl = x.hi - x.lo; win = o.joint === 'h' ? m.ax === 0 : o.joint === 'v' ? m.ax === 1 : (Math.abs(len0 - xl) < 1 ? m.ax === 1 : len0 > xl); } const c = x.pos + x.off; if (end === 'lo') lo = win ? c - hw : c + hw; else hi = win ? c + hw : c - hw; }
    const L = hi - lo, mid = (lo + hi) / 2, cc = m.pos + m.off; const cr = o.cross === 'keep' ? [] : M.filter(n => n.ax === 1 - m.ax && n.pos > m.lo + 1 && n.pos < m.hi - 1 && m.pos > n.lo + 1 && m.pos < n.hi - 1 && (o.joint === 'h' ? m.ax === 1 : o.joint === 'v' ? m.ax === 0 : Math.abs(len0 - (n.hi - n.lo)) < 1 ? m.ax === 0 : len0 < n.hi - n.lo)).map(n => n.pos + n.off).sort((p, q) => p - q);
    if (cr.length) { const E = [lo, ...cr.flatMap(c => [c - hw, c + hw]), hi]; for (let k = 0; k < E.length; k += 2) { const l = E[k + 1] - E[k], md = (E[k] + E[k + 1]) / 2; if (l < 1) continue; out.push({ i: m.i, cut: cr.length, ...(m.ax === 0 ? { cx: md, cy: cc, ang: 0 } : { cx: cc, cy: md, ang: Math.PI / 2 }), len: l, hw }); } return; }
    out.push(m.ax === 0 ? { i: m.i, cx: mid, cy: cc, ang: 0, len: L, hw } : { i: m.i, cx: cc, cy: mid, ang: Math.PI / 2, len: L, hw });
  }); return out;
}
function skScrap(mainLens) {
  const item = getCurrentItem(), raw = skRaw(), c = JSON.parse(JSON.stringify({ rawMaterials: item.rawMaterials, cutRequests: item.cutRequests, kerf: item.kerf })), spare = new Map();
  mainLens.forEach(L => { let q = c.cutRequests.find(x => x.rawId === raw.id && x.targetLength === L); if (!q) { q = { id: 'tmp' + L, rawId: raw.id, name: '', targetLength: L, qty: 0 }; c.cutRequests.push(q); } if (!spare.has(q.id)) spare.set(q.id, q.qty - cutPlaced(item, q.id)); if (spare.get(q.id) > 0) spare.set(q.id, spare.get(q.id) - 1); else q.qty += 1; });
  const r = computeCuttingPlanAuto(c).results.find(x => x.raw.id === raw.id); return r ? r.bins.map(b => Math.floor(Number(b.remaining) || 0)).filter(v => v >= 400).sort((a, b) => a - b) : [];
}
function skPieces(mem) {
  const key = JSON.stringify([sk.segs, sk.opts]); if (sk._pc && sk._pc.key === key && sk._pc.n === mem.length) return sk._pc.val;
  const { raw, stock, D, flat } = skDims(), o = sk.opts, RL = raw.length, out = [], r1 = (n) => Math.round(n * 10) / 10, jobs = []; let miss = 0;
  const long = stock || o.splice === 'off' ? [] : mem.filter(m => m.len > RL + 0.5), item = getCurrentItem(), box = m => { const p = skPose(m, o, D, flat); return { ...p, s: [m.len, raw.h, raw.w], t: 'wood' }; }, all = long.length ? mem.filter(m => m.len >= 10).map(m => ({ m, b: box(m) })) : [], rep = new Set(Object.keys(sk.done?.w || {}).concat(Object.keys(sk.done?.l || {}))), base = long.length ? spThings(item, rep) : [], dir = long.length ? skFaceDir(o) : 1;
  const plans = new Map(), mk = (two) => { plans.clear(); let blocked = false; long.forEach(m => { const b = all.find(x => x.m === m).b, A = spAxes(b.rot), n = o.plane === 'plan' ? A.map(a => a.y) : A.map(a => a.z), k = Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2, face = { k, s: n[k] > 0 ? dir : -dir, two }, p = spPlan(item, b.pos, b.rot, raw, m.len, spLens(m.len, RL), { things: base.concat(all.filter(x => x.m !== m).map(x => x.b)), face, butt: o.splice === 'butt', fixed: o.splice === 'butt' }); plans.set(m, { p, b }); if (!two && o.splice !== 'butt' && p.at.some(j => { const s = p.seat(j, 600); return !s || s.k !== k; })) blocked = true; }); return blocked; };
  if (long.length && mk(o.splice === 'in') && o.splice === 'auto') mk(true); // 背面被樓板或牆頂住：整組一起改成夾在中間，不要有的在背面、有的在中間
  mem.forEach(m => { const q = plans.get(m); if (!q) { out.push({ ...m, dz: 0 }); return; } const ux = Math.cos(m.ang), uy = Math.sin(m.ang); let t = -m.len / 2; q.p.lens.forEach((L, k) => { out.push({ ...m, cx: m.cx + ux * (t + L / 2), cy: m.cy + uy * (t + L / 2), len: L, dz: 0 }); t += L; }); if (o.splice !== 'butt') q.p.at.forEach(j => jobs.push({ m, q, j, ix: out.length })); });
  if (jobs.length) { const scraps = o.scrap === false ? [] : skScrap(out.filter(x => x.len >= 10).map(x => r1(x.len))), def = Math.max(100, Math.min(o.sl || 600, RL));
    jobs.forEach(({ m, q, j }) => { const si = scraps.findIndex(v => v <= 1000 && v <= m.len); let st = si >= 0 ? q.p.seat(j, scraps[si]) : null, scrap = false; if (st && Math.abs(st.b - st.a - scraps[si]) < 0.6) { scraps.splice(si, 1); scrap = true; } else st = q.p.seat(j, def); if (!st) { miss++; return; }
      const off = q.p.off(st), plan = o.plane === 'plan', t = (st.a + st.b) / 2; out.push({ ...m, sp: true, scrap, off, side: st.k === q.p.face.k ? 'back' : 'in', cx: m.cx + Math.cos(m.ang) * t + off[0], cy: m.cy + Math.sin(m.ang) * t + (plan ? -off[2] : off[1]), len: r1(st.b - st.a), dz: (plan ? off[1] : off[2]) / D }); }); }
  out.miss = miss; sk._pc = { key, n: mem.length, val: out }; return out;
}
function skDraw() {
  if (!skOn()) return; const c = skCv(), g = c.getContext('2d'), v = sk.view; g.setTransform(sk.dpr, 0, 0, sk.dpr, 0, 0); g.clearRect(0, 0, sk.cw, sk.ch); g.fillStyle = '#f6f7f9'; g.fillRect(0, 0, sk.cw, sk.ch);
  const step = v.s * 100 >= 14 ? 100 : v.s * 500 >= 14 ? 500 : 1000, w0 = skWp(0, sk.ch), w1 = skWp(sk.cw, 0); g.lineWidth = 1;
  for (let x = Math.floor(w0[0] / step) * step; x <= w1[0]; x += step) { const sx = skS([x, 0])[0]; g.strokeStyle = x % (step * 5) === 0 ? '#d9dce1' : '#e9ebee'; g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, sk.ch); g.stroke(); }
  for (let y = Math.floor(w0[1] / step) * step; y <= w1[1]; y += step) { const sy = skS([0, y])[1]; g.strokeStyle = y % (step * 5) === 0 ? '#d9dce1' : '#e9ebee'; g.beginPath(); g.moveTo(0, sy); g.lineTo(sk.cw, sy); g.stroke(); }
  const o0 = skS([0, 0]), plan = sk.opts.plane === 'plan'; g.lineWidth = 1.5; g.strokeStyle = '#e5484d'; g.beginPath(); g.moveTo(o0[0], o0[1]); g.lineTo(o0[0] + 46, o0[1]); g.stroke(); g.strokeStyle = plan ? '#3b82f6' : '#30a46c'; g.beginPath(); g.moveTo(o0[0], o0[1]); g.lineTo(o0[0], o0[1] - 46); g.stroke(); g.font = '600 10.5px system-ui'; g.fillStyle = '#e5484d'; g.fillText('X 右', o0[0] + 50, o0[1] + 4); g.fillStyle = plan ? '#3b82f6' : '#30a46c'; g.fillText(plan ? 'Z 後' : 'Y 上', o0[0] - 12, o0[1] - 52); g.fillStyle = '#6b7280'; g.fillText('原點', o0[0] + 5, o0[1] + 14);
  skSite().forEach(r => { const a = skS([r.x0, r.y1]), b = skS([r.x1, r.y0]); if (!r.face) { g.fillStyle = 'rgba(120,126,136,.3)'; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); } g.strokeStyle = r.face ? 'rgba(120,126,136,.45)' : '#7b818b'; g.lineWidth = 1; g.setLineDash(r.face ? [5, 4] : []); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.setLineDash([]); if (!r.face && b[0] - a[0] > 60 && b[1] - a[1] > 9) { g.font = '10.5px system-ui'; g.fillStyle = '#5b616b'; g.fillText(r.name, a[0] + 5, a[1] + Math.min(13, b[1] - a[1] - 1)); } });
  const mem = skMembers(), isB = !!skStock(), pcs = skPieces(mem); pcs.forEach(m => { const p = skS([m.cx, m.cy]); g.save(); g.translate(p[0], p[1]); g.rotate(-m.ang); const bad = m.len < 10; g.fillStyle = bad ? 'rgba(229,72,77,.35)' : m.sp ? 'rgba(170,60,60,.6)' : isB ? 'rgba(180,140,95,.6)' : 'rgba(224,159,62,.5)'; g.strokeStyle = bad ? '#e5484d' : m.sp ? '#8f2d2d' : isB ? '#7c5a36' : '#b7791f'; g.lineWidth = 1; g.fillRect(-m.len / 2 * v.s, -m.hw * v.s, m.len * v.s, m.hw * 2 * v.s); g.strokeRect(-m.len / 2 * v.s, -m.hw * v.s, m.len * v.s, m.hw * 2 * v.s); g.restore(); });
  const LB = []; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b), sel = sk.sel.has(i); g.strokeStyle = sel ? '#2563eb' : '#1f2937'; g.lineWidth = sel ? 3 : 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.fillStyle = sel ? '#2563eb' : '#1f2937'; for (const p of [a, b]) { g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill(); }
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), m = mem.find(x => x.i === i), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1, nSeg = pcs.filter(x => x.i === i && !x.sp).length, txt = `${Math.round(L)}` + (nSeg > 1 ? m?.cut ? ` → 夾成 ${nSeg} 段` : ` → 續接 ${nSeg} 段` : m && Math.abs(m.len - L) > 0.5 ? ` → 料 ${Math.round(m.len * 10) / 10}` : ''); g.font = '600 11px system-ui'; const tw = g.measureText(txt).width, tx = mx + nx / nl * 16 - tw / 2, ty = my + ny / nl * 16 + 4; const rc = [tx - 3, ty - 11, tx + tw + 3, ty + 4]; if (!sel && LB.some(q => rc[0] < q[2] && rc[2] > q[0] && rc[1] < q[3] && rc[3] > q[1])) return; LB.push(rc); g.fillStyle = 'rgba(246,247,249,.9)'; g.fillRect(tx - 3, ty - 11, tw + 6, 15); g.fillStyle = sel ? '#2563eb' : '#374151'; g.fillText(txt, tx, ty); });
  const sn = sk.snap, st = skWin.querySelector('#sk-status'); let stat = '';
  if (sn && sk.tool !== 'select') { const p = skS(sn.p); g.setLineDash([4, 4]); g.strokeStyle = '#16a34a'; g.lineWidth = 1; if (sn.gx) { const e = skS(sn.gx); g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(p[0], p[1]); g.stroke(); } if (sn.gy) { const e = skS(sn.gy); g.beginPath(); g.moveTo(e[0], e[1]); g.lineTo(p[0], p[1]); g.stroke(); } g.setLineDash([]);
    if (sk.chain) { const a = skS(sk.chain); g.strokeStyle = sn.lock ? (sn.lock === 'h' ? '#e5484d' : (plan ? '#3b82f6' : '#30a46c')) : '#2563eb'; g.lineWidth = 2; if (sk.tool === 'rect') { g.setLineDash([6, 4]); g.strokeRect(Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])); g.setLineDash([]); stat = `矩形 ${Math.round(Math.abs(sn.p[0] - sk.chain[0]))} × ${Math.round(Math.abs(sn.p[1] - sk.chain[1]))} mm`; } else { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(p[0], p[1]); g.stroke(); stat = `長度 ${Math.round(Math.hypot(sn.p[0] - sk.chain[0], sn.p[1] - sk.chain[1]))} mm`; } }
    g.fillStyle = sn.kind === '端點' || sn.kind === '線上' ? '#16a34a' : '#2563eb'; g.beginPath(); g.arc(p[0], p[1], sn.kind === '端點' ? 6 : 4, 0, 7); g.fill(); if (sn.kind) stat += (stat ? ' · ' : '') + sn.kind; stat += `　(${Math.round(sn.p[0])}, ${Math.round(sn.p[1])})`; }
  stat = skGhostDraw(g, stat);
  if (sk.typed) stat = `輸入：${sk.typed}　按 Enter 確認` + (stat ? '　｜ ' + stat : '');
  if (st) st.textContent = stat;
  const hint = skWin.querySelector('#sk-hint'); if (hint) hint.textContent = sk.tool === 'line' ? (sk.chain ? '點下一個點，或打長度按 Enter。Esc／右鍵結束這條線 · Shift 不鎖水平垂直 · Alt 精細到 1mm' : '點一下開始畫線') : sk.tool === 'rect' ? (sk.chain ? '點對角，或打 寬,高（例如 915,1830）按 Enter' : '點矩形的第一個角') : skHintSel();
}
function skToolSync() { skWin.querySelectorAll('[data-skt]').forEach(b => b.classList.toggle('on', b.dataset.skt === sk.tool)); const c = skCv(); if (c) c.style.cursor = sk.tool === 'select' ? 'var(--cur-arrow)' : 'var(--cur-cross)'; }
function skTool(t) { sk.tool = t; sk.chain = null; sk.chain0 = null; sk.typed = ''; if (t !== 'select') sk.sel.clear(); skToolSync(); skDraw(); }
function skSide() {
  const side = skWin.querySelector('#sk-side'); if (!side) return; const item = getCurrentItem(), o = sk.opts, { W, D, raw, stock, sd, fits, nar, wid } = skDims(), unit = stock ? '片' : '支', stocks = item.stock || [], plan = o.plane === 'plan', mem0 = skMembers(), mem = skPieces(mem0), ok = mem.filter(m => m.len >= 10), bad = mem.length - ok.length, grp = new Map(), nSp = ok.filter(m => m.sp).length, nScrap = ok.filter(m => m.scrap).length, longN = mem0.filter(m => m.len > raw.length + 0.5).length; ok.forEach(m => { const L = Math.round(m.len * 10) / 10, k = (m.scrap ? 'r' : m.sp ? 's' : 'm') + L; grp.set(k, (grp.get(k) || 0) + 1); }); const over = ok.filter(m => !fits(m.len)).length, hasSite = skSite().length;
  const opt = (name, val, label, sub) => `<label class="sk-opt${String(o[name]) === val ? ' on' : ''}"><input type="radio" name="sk-${name}" value="${val}" ${String(o[name]) === val ? 'checked' : ''}><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span></label>`;
  side.innerHTML = `${skDoneHtml()}${hasSite ? `<p class="sk-note" style="margin:0">灰色是現場環境（牆、樓板）。畫線時會吸附到它們的邊，沿著牆內側畫一圈，角材就會貼著牆。</p>` : ''}<div class="sk-sec"><h4>畫的是哪個方向</h4>${opt('plane', 'plan', '平面（從上往下看）', '線躺在水平面上')}${opt('plane', 'elev', '立面（從正面看）', '線立在垂直面上')}</div>
  <div class="sk-sec"><h4>套用的材料</h4>${skMatHtml(item, raw, stock)}${stock ? `<p class="sk-note">線＝板的側邊：畫面上看到的是板厚 <b>${W}</b>，板子沿著線走、往${plan ? '上' : '前後'}立起來。</p><label class="sk-num">${plan ? '板的高度（往上）' : '板的深度（前後）'}<input id="sk-bw" type="number" step="1" min="1" max="${sd[2]}" value="${D}"><em>mm</em></label>` : `${opt('stand', 'true', `立放：${nar} 窄面貼面材（預設）`, `高 ${wid}，支撐面材時比較抗彎`)}${opt('stand', 'false', `平放：${wid} 寬面貼面材`, `高 ${nar}`)}${stocks.length ? '' : '<p class="sk-note">想套用木心板等板材，先到步驟 1 的板材備料加入，這裡就會出現。</p>'}`}</div>
  <div class="sk-sec"><h4>外圈的線代表${stock ? '板材' : '角材'}的…</h4>${opt('edge', 'outer', '外緣（預設）', `畫的尺寸＝外圍尺寸，${stock ? '板厚' : '角材'}往內長`)}${opt('edge', 'center', '中心線', '線的兩邊各佔一半')}${opt('edge', 'inner', '內緣', `畫的尺寸＝淨內尺寸，${stock ? '板厚' : '角材'}往外長`)}<p class="sk-note">不在外圈的線（中間的橫撐、立柱）一律當中心線。</p></div>
  <div class="sk-sec"><h4>轉角誰通長、誰夾在中間</h4>${opt('joint', 'long', '長的通長（預設）', '短的夾在長的中間')}${opt('joint', 'v', '直的通長', '畫面上左右兩支夾住上下的橫料')}${opt('joint', 'h', '橫的通長', '畫面上上下兩支夾住左右的直料')}<p class="sk-note">一條線頂到另一條線的中段時，一律是頂到的那條被夾住。</p>${mem0.some(m => m.cut) || o.cross === 'keep' ? `<h4 style="margin-top:8px">兩條線十字交叉的地方</h4>${opt('cross', 'cut', '一支通長，另一支切段夾住（預設）', '哪一支通長照上面的設定')}${opt('cross', 'keep', '兩支都通長', '交叉處會重疊，現場自己半嵌或上下疊')}` : ''}</div>
  ${stock ? '' : `<div class="sk-sec"><h4>比原料還長的線</h4>${opt('splice', 'auto', '自動續接，補強料放封板面的背面（預設）', `兩支端面對接，再加一支跨過接縫。封板面現在當作朝${plan ? (skFaceDir({ ...o, splice: 'auto' }) > 0 ? '上' : '下') : (skFaceDir({ ...o, splice: 'auto' }) > 0 ? '前' : '後')}；背面被樓板、牆或地面頂住時，改夾在中間`)}${opt('splice', 'near', plan ? '封板面朝上，補強料放下面' : '封板面朝前，補強料放後面')}${opt('splice', 'far', plan ? '封板面朝下，補強料放上面' : '封板面朝後，補強料放前面')}${opt('splice', 'in', '兩面都要封板，補強料夾在中間', '和其他角材同一個厚度，兩面都齊平')}${opt('splice', 'butt', '只對接，不加補強料', '直接固定在 RC 牆／樓板上的料用這個')}${opt('splice', 'off', '不處理', '只提醒超過原料長度')}${o.splice === 'off' || o.splice === 'butt' ? '' : `<label class="sk-chk"><input id="sk-scrap" type="checkbox" ${o.scrap === false ? '' : 'checked'}><span><b>優先用掉餘料</b><small>裁切剩下的料裡，挑 400mm 以上最短的那段整段拿來當補強料</small></span></label><label class="sk-num">${o.scrap === false ? '補強料長度' : '沒有合適餘料時的長度'}<input id="sk-sl" type="number" step="10" min="100" value="${o.sl}"><em>mm</em></label>${o.sl < 400 ? '<p class="sk-note" style="color:#c2410c;font-weight:600">慣例補強料要 400mm 以上，目前偏短。</p>' : ''}<p class="sk-note">${mem.some(m => m.side === 'in') ? '補強料夾在同一個厚度裡，兩面都齊平。' : '封板面所有角材齊平；補強料在背面，會凸出一個料厚。'}</p>`}</div>`}
  <div class="sk-sec"><h4>${plan ? '高度' : '前後位置'}</h4><div class="sk-row2">${opt('depth', 'near', plan ? '底面貼齊' : '背面貼齊')}${opt('depth', 'center', '中心貼齊')}${opt('depth', 'far', plan ? '頂面貼齊' : '正面貼齊')}</div><label class="sk-num">${plan ? '高度（離地）' : '位置（前後）'}<input id="sk-level" type="number" step="1" value="${o.level}"><em>mm</em></label>${skLvHtml(plan)}</div>
  <div class="sk-sum">${mem.length ? `<b>共 ${ok.length} ${unit}</b>　` + [...grp].sort((a, b) => a[0][0] === b[0][0] ? Number(b[0].slice(1)) - Number(a[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1).map(([k, n]) => `${k[0] === 'm' ? '' : '補強料 '}${k.slice(1)}mm × ${n}${k[0] === 'r' ? '（用餘料）' : ''}`).join('、') + (o.splice === 'butt' && longN && !stock ? `<br><span class="sk-ok">有 ${longN} 條線比原料長，已分段對接（不加補強料）</span>` : '') + (nSp ? `<br><span class="sk-ok">有 ${longN} 條線比原料長，已自動續接（${nSp} 處接點${nScrap ? `，其中 ${nScrap} 支補強料用餘料` : ''}）</span>` : '') + (mem.miss ? `<br><span class="warn">有 ${mem.miss} 處接縫旁邊沒有空間放補強料，只對接</span>` : '') + (bad ? `<br><span class="warn">有 ${bad} 條線太短（不到 10mm），不會產生材料</span>` : '') + (over ? `<br><span class="warn">${stock ? `有 ${over} 片超過一張板 ${sd[1]}×${sd[2]} 的大小` : `有 ${over} 支比原料 ${raw.length}mm 還長`}</span>` : '') : '還沒有線。先在左邊畫出骨架的線。'}</div>
  <div class="sk-btn"><button type="button" data-ska="close">先關閉</button><button type="button" class="pri" data-ska="apply" ${ok.length ? '' : 'disabled'}>套用到 3D（${ok.length} ${unit}）</button></div>`;
}
function skApply() {
  const item = getCurrentItem(), o = sk.opts, { W, D, raw, stock, flat } = skDims(), mem = skPieces(skMembers()).filter(m => m.len >= 10), plan = o.plane === 'plan'; if (!mem.length) return; const r1 = (n) => Math.round(n * 10) / 10;
  pushUndoSnapshot(`畫線建骨架 ${mem.length} ${stock ? '片' : '支'}`); const rep = skDoneDrop(item), nA = item.assemblyItems.length, nL = item.extraLayers.length; const dOff = o.depth === 'near' ? D / 2 : o.depth === 'far' ? -D / 2 : 0, N = plan ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  mem.forEach(m => { const c2 = Math.cos(m.ang), s2 = Math.sin(m.ang), X = (plan ? new THREE.Vector3(c2, 0, -s2) : new THREE.Vector3(c2, s2, 0)).normalize(); let Y, Z; if (flat || stock) { Y = N.clone(); Z = new THREE.Vector3().crossVectors(X, Y); } else { Y = new THREE.Vector3().crossVectors(N, X); Z = N.clone(); }
    const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ'), fix = (a) => { const q = Math.round(a / (Math.PI / 2)); return Math.abs(a - q * Math.PI / 2) < 1e-6 ? q * Math.PI / 2 : a; }, len = r1(m.len);
    const dz = (m.dz || 0) * D, pos = plan ? [r1(m.cx), r1(o.level + dOff + dz), r1(-m.cy)] : [r1(m.cx), r1(m.cy), r1(o.level + dOff + dz)], rot = [fix(e.x), fix(e.y), fix(e.z)]; if (stock) { item.extraLayers.push({ id: uid('layer'), stepId: appState.activeSubStepId, name: stock.name, w: len, h: r1(D), d: W, pos, rot, color: sanitizeColor(stock.color, '#c8a27a'), opacity: stock.opacity ?? 0.9, stockId: stock.id }); return; } const c = cutFor(item, raw.id, len, null).c; if (m.sp && !c.name) c.name = m.scrap ? '續接補強料（餘料）' : '續接補強料'; if (c.qty - cutPlaced(item, c.id) <= 0) c.qty += 1;
    item.assemblyItems.push({ instanceId: uid('inst'), stepId: appState.activeSubStepId, cutReqId: c.id, name: c.name ? `${c.name} ${len}mm` : `加工件 ${len}mm`, w: raw.w, h: raw.h, length: len, pos, rot, color: sanitizeColor(c.color, '#e09f3e'), ...(m.sp ? { spOff: m.off } : {}) }); });
  const n = mem.length; skDoneSet(item, nA, nL); skClose(true); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); try { focusSelectedObjects(); } catch {} showToast(stock ? `已建立 ${n} 片板材，步驟 1 的備料數量已同步${rep}` : `已建立 ${n} 支角材，步驟 1、2 的備料與裁切已同步${rep}`);
}
skWin.addEventListener('click', (e) => { if (!skOn()) return; const t = e.target.closest('[data-skt]'), a = e.target.closest('[data-ska]'); if (t) return skTool(t.dataset.skt); if (!a) return; const k = a.dataset.ska; if (k === 'close') skClose(false); else if (k === 'undo') skUndo(); else if (k === 'fit') { skFit(); skDraw(); } else if (k === 'clear') { if (sk.segs.length) { skPush(); sk.segs = []; sk.done = null; sk.sel.clear(); sk.chain = null; skSide(); skDraw(); } } else if (k === 'apply') skApply(); else if (k === 'copy' || k === 'move' || k === 'array') { sk.chain = sk.chain0 = null; skAct(k); } });
skWin.addEventListener('change', (e) => { if (!skOn()) return; const t = e.target; if (t.id === 'sk-raw') { const [kd, id] = [t.value.slice(0, 3), t.value.slice(4)]; if (kd === 'stk') { if (sk.opts.stockId !== id) sk.opts.bw = 0; sk.opts.mat = 'stock'; sk.opts.stockId = id; } else { sk.opts.mat = 'raw'; sk.opts.rawId = id; } } else if (t.id === 'sk-bw') sk.opts.bw = Math.max(1, Number(t.value) || 0); else if (t.id === 'sk-scrap') sk.opts.scrap = t.checked; else if (t.id === 'sk-sl') sk.opts.sl = Math.max(100, Number(t.value) || 600); else if (t.id === 'sk-level') { sk.opts.level = Number(t.value) || 0; return; } else if (t.name?.startsWith('sk-')) { const k = t.name.slice(3); sk.opts[k] = k === 'stand' ? t.value === 'true' : t.value; } skSide(); skDraw(); });
function skPoint(e) { const r = skCv().getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function skClickAt(p) {
  if (sk.tool === 'line') { if (!sk.chain) { sk.chain = [...p]; sk.chain0 = [...p]; } else { skPush(); if (!skAdd(sk.chain, p)) sk.undo.pop(); const closed = sk.chain0 && Math.hypot(p[0] - sk.chain0[0], p[1] - sk.chain0[1]) < 0.5; sk.chain = closed ? null : [...p]; if (closed) sk.chain0 = null; skSide(); } }
  else if (sk.tool === 'rect') { if (!sk.chain) sk.chain = [...p]; else { const a = sk.chain; if (Math.abs(p[0] - a[0]) >= 1 && Math.abs(p[1] - a[1]) >= 1) { skPush(); skAdd(a, [p[0], a[1]]); skAdd([p[0], a[1]], p); skAdd(p, [a[0], p[1]]); skAdd([a[0], p[1]], a); sk.chain = null; skSide(); } } }
  sk.typed = ''; skDraw();
}
skWin.addEventListener('pointerdown', (e) => { if (!skOn() || e.target !== skCv()) return; if (e.pointerType === 'touch') return skTouch(e); e.preventDefault(); const [mx, my] = skPoint(e);
  if (e.button === 1 || e.button === 2 || sk.space) { if (e.button === 2 && sk.chain && !sk.space) { sk.chain = null; sk.chain0 = null; sk.typed = ''; skDraw(); return; } sk.pan = { mx, my, ox: sk.view.ox, oy: sk.view.oy }; skCv().setPointerCapture(e.pointerId); return; }
  if (e.button !== 0) return;
  if (sk.tool === 'select') return skSelDown(e, mx, my);
  sk.snap = skSnap(mx, my, sk.tool === 'line' ? sk.chain : null, e); skClickAt(sk.snap.p); });
function skPickAt(mx, my, bd, add) { let hit = -1; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((mx - a[0]) * vx + (my - a[1]) * vy) / L2)), d = Math.hypot(a[0] + vx * t - mx, a[1] + vy * t - my); if (d < bd) { bd = d; hit = i; } }); if (!add) sk.sel.clear(); if (hit >= 0) { if (sk.sel.has(hit)) sk.sel.delete(hit); else sk.sel.add(hit); } skDraw(); }
skWin.addEventListener('pointermove', (e) => { if (!skOn()) return; if (e.pointerType === 'touch') return skTouch(e); if (sk.pan) { const [mx, my] = skPoint(e); sk.view.ox = sk.pan.ox + mx - sk.pan.mx; sk.view.oy = sk.pan.oy + my - sk.pan.my; skDraw(); return; } if (sk.tool === 'select' && (sk.dg || e.target === skCv())) return skSelMove(e); if (e.target !== skCv()) return; const [mx, my] = skPoint(e); sk.snap = skSnap(mx, my, sk.tool === 'line' ? sk.chain : null, e); skDraw(); });
skWin.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') return skOn() ? skTouch(e) : undefined; if (sk?.pan) sk.pan = null; if (sk?.dg) skSelUp(); });
skWin.addEventListener('pointercancel', (e) => { if (e.pointerType === 'touch' && skOn()) skTouch(e); });
skWin.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
skWin.addEventListener('dblclick', (e) => { if (skOn() && e.target === skCv() && sk.chain) { sk.chain = null; sk.chain0 = null; skDraw(); } });
skWin.addEventListener('wheel', (e) => { if (!skOn() || e.target !== skCv()) return; e.preventDefault(); const [mx, my] = skPoint(e), w = skWp(mx, my), k = Math.exp(-e.deltaY * 0.0012); sk.view.s = Math.max(0.02, Math.min(6, sk.view.s * k)); sk.view.ox = mx - w[0] * sk.view.s; sk.view.oy = my + w[1] * sk.view.s; skDraw(); }, { passive: false });
['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel'].forEach(t => skWin.addEventListener(t, (e) => e.stopPropagation()));
window.addEventListener('resize', () => { if (skOn()) { skResize(); skDraw(); } });
function skTypedGo() {
  const t = sk.typed; sk.typed = ''; if (!sk.chain) return skDraw();
  if (sk.tool === 'rect') { const m = t.split(/[,xX*]/).map(Number); if (m.length !== 2 || !(m[0] >= 1) || !(m[1] >= 1)) return skDraw(); const cur = sk.snap?.p || [sk.chain[0] + 1, sk.chain[1] + 1], sx = cur[0] < sk.chain[0] ? -1 : 1, sy = cur[1] < sk.chain[1] ? -1 : 1; return skClickAt([sk.chain[0] + sx * m[0], sk.chain[1] + sy * m[1]]); }
  const L = Number(t); if (!(L >= 1)) return skDraw(); const cur = sk.snap?.p || [sk.chain[0] + 1, sk.chain[1]]; let dx = cur[0] - sk.chain[0], dy = cur[1] - sk.chain[1]; const n = Math.hypot(dx, dy); if (n < 0.01) { dx = 1; dy = 0; } else { dx /= n; dy /= n; } skClickAt([sk.chain[0] + dx * L, sk.chain[1] + dy * L]);
}
window.addEventListener('keydown', (e) => {
  if (!skOn()) return; const tg = e.target.tagName, inField = tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA'; e.stopImmediatePropagation(); if (skKey(e, inField)) return; if (inField && e.target.type !== 'radio') { if (e.key === 'Escape') e.target.blur(); return; }
  const k = e.key.toLowerCase(), stop = () => e.preventDefault();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { stop(); return skUndo(); } if (e.ctrlKey || e.metaKey) return;
  if (e.key === ' ') { stop(); sk.space = true; skCv().style.cursor = 'var(--cur-move)'; return; }
  if (/^[0-9.]$/.test(e.key) || (sk.typed && /^[,xX*]$/.test(e.key))) { stop(); if (sk.chain && sk.typed.length < 12) sk.typed += e.key; return skDraw(); }
  if (e.key === 'Backspace') { stop(); if (sk.typed) { sk.typed = sk.typed.slice(0, -1); return skDraw(); } if (sk.sel.size) { skPush(); sk.segs = sk.segs.filter((_, i) => !sk.sel.has(i)); sk.sel.clear(); skSide(); skDraw(); } return; }
  if (e.key === 'Enter') { stop(); if (sk.typed) return skTypedGo(); if (sk.chain) { sk.chain = null; sk.chain0 = null; skDraw(); } return; }
  if (e.key === 'Escape') { stop(); if (sk.typed) { sk.typed = ''; return skDraw(); } if (sk.chain) { sk.chain = null; sk.chain0 = null; return skDraw(); } if (sk.sel.size) { sk.sel.clear(); return skDraw(); } if (sk.tool !== 'select') return skTool('select'); return skClose(false); }
  if (e.key === 'Delete') { stop(); if (sk.sel.size) { skPush(); sk.segs = sk.segs.filter((_, i) => !sk.sel.has(i)); sk.sel.clear(); skSide(); skDraw(); } return; }
  if (k === 'l') { stop(); skTool('line'); } else if (k === 'r') { stop(); skTool('rect'); } else if (k === 'v') { stop(); skTool('select'); } else if (k === 'f') { stop(); skFit(); skDraw(); }
}, true);
window.addEventListener('keyup', (e) => { if (skOn() && e.key === ' ') { sk.space = false; skToolSync(); e.stopPropagation(); } }, true);
document.addEventListener('click', (e) => { if (e.target.closest('[data-pal="sketch"]')) skOpen(); }, true);

/* ── 64. 續接補強料：選到就能換面（上↔下） ── */
const spBar = document.createElement('div'); spBar.id = 'sp-flip'; editCanvasWrap.appendChild(spBar); let spSig = '';
function spSel() { const item = getCurrentItem(); if (!item || appState.viewMode !== 'edit' || appState.editStep !== 3) return []; return (appState.selectedObjs || []).filter(o => o.kind === 'wood').map(o => item.assemblyItems.find(p => p.instanceId === o.id)).filter(p => p && Array.isArray(p.spOff)); }
function spSide(v) { const i = [0, 1, 2].reduce((b, k) => Math.abs(v[k]) > Math.abs(v[b]) ? k : b, 0), pos = v[i] > 0; return i === 1 ? (pos ? '上面' : '下面') : i === 2 ? (pos ? '前面' : '後面') : (pos ? '右面' : '左面'); }
function spSync() {
  const ps = spSel(), sig = ps.map(p => p.instanceId + spNow(p).join(',') + p.rot.join(',')).join('|'); if (sig === spSig) return; spSig = sig;
  if (!ps.length) { spBar.classList.remove('show'); spBar.innerHTML = ''; return; }
  const now = [...new Set(ps.map(p => spSide(spNow(p))))], to = [...new Set(ps.flatMap(p => spFaces(p).map(f => f.n)))].filter(n => now.length > 1 || n !== now[0]);
  spBar.innerHTML = `<span>補強料 ${ps.length} 支，在主料的<b>${now.join('、')}</b>。換到</span>${to.map(n => `<button type="button" data-sp-flip="${n}">${n}</button>`).join('')}`; spBar.classList.add('show');
}
function spFlip(n) { const ps = spSel(); if (!ps.length) return; pushUndoSnapshot('補強料換面'); ps.forEach(p => { const f = spFaces(p).find(x => x.n === n); if (!f) return; const o0 = spNow(p); p.pos = p.pos.map((v, i) => r10(v - o0[i] + f.v[i])); p.spOff = f.v; p.spL = spLoc(p.rot, f.v); }); saveLibraryToStorage(); renderAll(false); spSig = ''; spSync(); showToast(`已把 ${ps.length} 支補強料換到${n}`); }
spBar.addEventListener('pointerdown', (e) => e.stopPropagation()); spBar.addEventListener('click', (e) => { e.stopPropagation(); const f = e.target.closest('[data-sp-flip]'); if (f) spFlip(f.dataset.spFlip); });
setInterval(spSync, 200);

/* ── 65. 現場環境：在左側圖示工具列也放一顆入口，並在按鈕上加圖示 ── */
palette.querySelector('[data-pal="sketch"]').insertAdjacentHTML('beforebegin', `<button type="button" data-pal="site" data-tip="現場環境：幫這個工項加上 RC 牆、天花樓板、地板，或一次建立整個房間（可勾要哪幾面）。不算料、不佔步驟，只當位置參考" aria-label="現場環境">${palIc('<path d="M3.5 20.5v-11L12 4l8.5 5.5v11"/><path d="M3.5 20.5h17"/><path d="M9 20.5v-6h6v6"/>')}</button>`);
document.addEventListener('click', (e) => { if (e.target.closest('[data-pal="site"]')) { toSelectTool(); document.getElementById('btn-site')?.click(); } }, true);
setInterval(() => { const b = palette.querySelector('[data-pal="site"]'); if (b) b.classList.toggle('on', !!siteOpen); }, 250);

/* ── 66. 貼牆放料：指到牆面就預覽一支貼牆、撐滿牆寬的角材，點一下放上去 ── */
var wl = null, wlLastH = null; const wlG = new THREE.Group(); editScene.add(wlG);
const wlTip = document.createElement('div'); wlTip.id = 'wl-tip'; editCanvasWrap.appendChild(wlTip);
palette.querySelector('[data-pal="site"]').insertAdjacentHTML('afterend', `<button type="button" data-pal="wall" data-tip="貼牆放料：游標移到 RC 牆面上，會預覽一支貼牆、撐滿牆寬的角材；點一下放上去，再點相鄰的牆會沿用同一個高度。打數字改離地高度，打了就套用，點牆就放" aria-label="貼牆放料">${palIc('<path d="M4 3.5v17"/><path d="M4 7h2M4 11h2M4 15h2M4 19h2" opacity=".5"/><rect x="7" y="9.5" width="13.5" height="4" rx=".6" fill="currentColor" fill-opacity=".25"/>')}</button>`);
function siteFrame() {
  const list = (getCurrentItem()?.site || []).filter(x => !x.hide); if (!list.length) return; const box = new THREE.Box3(); list.forEach(x => box.expandByPoint(new THREE.Vector3(x.pos[0] - x.size[0] / 2, x.pos[1] - x.size[1] / 2, x.pos[2] - x.size[2] / 2)).expandByPoint(new THREE.Vector3(x.pos[0] + x.size[0] / 2, x.pos[1] + x.size[1] / 2, x.pos[2] + x.size[2] / 2)));
  const c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() / 2, has = (k) => list.some(x => (x.name || '').includes(k)), dir = new THREE.Vector3(has('右牆') && !has('左牆') ? -0.8 : 0.8, 0.5, has('前牆') && !has('後牆') ? -1 : 1).normalize(), cam = editCamera;
  if (cam.isPerspectiveCamera) { const d = r / Math.sin(THREE.MathUtils.degToRad(cam.fov) / 2) * 0.82; cam.position.copy(c).addScaledVector(dir, d); if (cam.far < d * 3) { cam.far = d * 4; cam.updateProjectionMatrix(); } }
  else { cam.position.copy(c).addScaledVector(dir, Math.max(4000, r * 3)); cam.zoom = Math.min((cam.right - cam.left) / (2.1 * r), (cam.top - cam.bottom) / (2.1 * r)); cam.updateProjectionMatrix(); }
  editOrbit.target.copy(c); editOrbit.update();
}
function wlClear() { while (wlG.children.length) { const c = wlG.children.pop(); c.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } }
function wlEnd() { if (!wl) return; wl = null; wlClear(); wlTip.classList.remove('show'); palette.querySelector('[data-pal="wall"]')?.classList.remove('toggled'); modeSync(); }
function wlStart() {
  const item = getCurrentItem(); if (!item?.rawMaterials?.length) return showToast('請先在步驟 1 加入角材原料', 'warning');
  if (!(item.site || []).some(x => !x.hide && x.size[1] > Math.min(x.size[0], x.size[2]))) { showToast('這個工項還沒有牆。先在「現場環境」加入 RC 牆或建立房間', 'warning'); if (!siteOpen) document.getElementById('btn-site')?.click(); return; }
  toSelectTool(); try { transformControls.detach(); } catch {} appState.selectedObjs = []; renderAll(false); wl = { h: wlLastH, flip: false, typed: '', c: null, rawId: item.rawMaterials[0].id }; if (!wSeen()) siteFrame(); palette.querySelector('[data-pal="wall"]')?.classList.add('toggled'); modeSync();
}
function wlCalc(e) {
  if (e.ray) raycaster.ray.copy(e.ray); else cpRay(e); const item = getCurrentItem(), h = wlPick(); if (!h) return null;
  const front = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind === 'wood' || c.userData?.kind === 'layer'), true)[0]; if (front && front.distance < h.distance - 1) return null;
  const sx = (item.site || []).find(x => x.id === h.object.userData.site); if (!sx) return null; const raw = item.rawMaterials.find(r => r.id === wl.rawId) || item.rawMaterials[0];
  const nar = Math.min(raw.w, raw.h), wid = Math.max(raw.w, raw.h), V = wl.flip ? nar : wid, T = wl.flip ? wid : nar, na = Math.abs(h.face.normal.x) > 0.5 ? 0 : 2, ns = Math.sign(h.face.normal.getComponent(na)) || 1, ta = na === 0 ? 2 : 0;
  const box = (x) => ({ min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) }), W = box(sx), p0 = ns > 0 ? W.max[na] : W.min[na];
  const obs = (item.site || []).filter(x => x !== sx && !x.hide).map(box).concat(item.assemblyItems.map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean));
  let yb, snapN = '';
  if (wl.h != null) yb = wl.h; else { yb = Math.round((h.point.y - V / 2) / 10) * 10; let best = 45; const tryY = (v, n) => { const d = Math.abs(v - (h.point.y - V / 2)); if (d < best) { best = d; yb = v; snapN = n; } };
    (item.site || []).filter(x => x !== sx && !x.hide).map(box).forEach(b => { tryY(b.min[1] - V, '頂面貼天花'); tryY(b.max[1], '放在它上面'); }); item.assemblyItems.forEach(p => { const b = objExtent(item, { kind: 'wood', id: p.instanceId }); if (b) tryY(Math.round(b.min[1] * 10) / 10, '和既有的料同高'); }); }
  yb = Math.max(W.min[1], Math.min(W.max[1] - V, yb));
  const nlo = Math.min(p0, p0 + ns * T), nhi = Math.max(p0, p0 + ns * T), tc = h.point.getComponent(ta); let lo = W.min[ta], hi = W.max[ta], blocked = false;
  obs.forEach(b => { if (!(b.max[na] > nlo + 0.5 && b.min[na] < nhi - 0.5 && b.max[1] > yb + 0.5 && b.min[1] < yb + V - 0.5)) return; if (b.max[ta] <= tc + 0.5) lo = Math.max(lo, b.max[ta]); else if (b.min[ta] >= tc - 0.5) hi = Math.min(hi, b.min[ta]); else blocked = true; });
  const r1 = (v) => Math.round(v * 10) / 10, len = r1(hi - lo); if (blocked || len < 10) return { bad: blocked ? '這個位置已經有料了' : '這裡放不下' };
  const RL = raw.length, pieces = []; if (len <= RL + 0.5) pieces.push(len); else { const n = Math.ceil((len - 0.5) / RL); for (let i = 0; i < n - 1; i++) pieces.push(RL); let last = r1(len - RL * (n - 1)); if (last < Math.min(300, RL / 2)) { const two = RL + last; pieces[n - 2] = Math.round(two / 2); last = r1(two - pieces[n - 2]); } pieces.push(last); }
  return { na, ns, ta, p0, yb: r1(yb), V, T, lo, len, pieces, raw, snapN };
}
function wlBoxes(c) { let t = c.lo; return c.pieces.map(L => { const pos = [0, 0, 0], size = [0, 0, 0]; pos[c.ta] = t + L / 2; pos[1] = c.yb + c.V / 2; pos[c.na] = c.p0 + c.ns * c.T / 2; size[c.ta] = L; size[1] = c.V; size[c.na] = c.T; t += L; return { pos, size, L }; }); }
function wlShow(e) {
  wlClear(); const c = wl.c, wr = editCanvasWrap.getBoundingClientRect(); if (!c) { wlTip.classList.remove('show'); return; }
  if (c.bad) wlTip.innerHTML = `<b style="color:#ff9c9c">${c.bad}</b>`; else {
    wlBoxes(c).forEach(b => { const geo = new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2]), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x22a06b, transparent: true, opacity: 0.6, depthWrite: false })); m.position.set(...b.pos); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x0f5f3d }))); m.renderOrder = 997; wlG.add(m); });
    wlTip.innerHTML = (wl.typed ? `離地 <b>${esc(wl.typed)}</b>（點牆就放；Enter 鎖定、Esc 取消）` + (Math.abs(c.yb - Number(wl.typed)) > 0.05 ? `<br><span style="color:#ffcf7a">這面牆放不到這個高度，會放在離地 ${c.yb} mm</span>` : '') : `底面離地 <b>${c.yb} mm</b>${wl.h != null ? '（已鎖定，按 H 解除）' : c.snapN ? `（${c.snapN}）` : ''}`) + `<br>長 <b>${c.len} mm</b>` + (c.pieces.length > 1 ? ` → ${c.pieces.join(' + ')} 對接<br><span style="color:#9cc4ff">固定在 RC 上，只對接、不加補強料</span>` : '') + `<br>貼牆出 ${c.T}、高 ${c.V}（R 換方向）<br><span style="opacity:.7">點一下放上去 · 打數字改離地高度，打了就套用${wl.many > 1 ? '<br>不是這面牆？按 Tab 換後面一面' : ''}</span>`; }
  wlTip.style.left = `${Math.max(8, Math.min(wr.width - 250, e.clientX - wr.left + 18))}px`; wlTip.style.top = `${Math.max(8, e.clientY - wr.top + 20)}px`; wlTip.classList.add('show');
}
function wlCommit(c) {
  const item = getCurrentItem(), raw = c.raw, r1 = (v) => Math.round(v * 10) / 10, fix = (a) => { const q = Math.round(a / (Math.PI / 2)); return Math.abs(a - q * Math.PI / 2) < 1e-6 ? q * Math.PI / 2 : a; };
  pushUndoSnapshot(`貼牆放料 ${c.pieces.length} 支`); const X = new THREE.Vector3(); X.setComponent(c.ta, 1); const up = new THREE.Vector3(0, 1, 0); let Y, Z; if (c.V === raw.h) { Y = up; Z = new THREE.Vector3().crossVectors(X, Y); } else { Z = up; Y = new THREE.Vector3().crossVectors(Z, X); }
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ'), rot = [fix(e.x), fix(e.y), fix(e.z)];
  wlBoxes(c).forEach(b => { const len = r1(b.L), q = cutFor(item, raw.id, len, null).c; if (q.qty - cutPlaced(item, q.id) <= 0) q.qty += 1; item.assemblyItems.push({ instanceId: uid('inst'), stepId: appState.activeSubStepId, cutReqId: q.id, name: q.name ? `${q.name} ${len}mm` : `加工件 ${len}mm`, w: raw.w, h: raw.h, length: len, pos: b.pos.map(r1), rot: [...rot], color: sanitizeColor(q.color, '#e09f3e') }); });
  wl.h = wlLastH = c.yb; wl.typed = ''; wl.c = null; wlClear(); saveLibraryToStorage(); renderAll(false); showToast(`已放 ${c.pieces.length} 支貼牆角材（底面離地 ${c.yb}mm）。高度已鎖定，直接點相鄰的牆繼續`);
}
document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="wall"]')) return; if (wl) wlEnd(); else wlStart(); }, true);
window.addEventListener('pointerdown', (e) => { if (!wl) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return wlEnd(); if (e.button === 0 && e.pointerType !== 'touch' && e.target === editRenderer.domElement) wl.down = [e.clientX, e.clientY]; }, true);
window.addEventListener('pointermove', (e) => { if (!wl || e.pointerType === 'touch') return; if (e.buttons || e.target !== editRenderer.domElement) { if (wl.c) { wl.c = null; wlClear(); wlTip.classList.remove('show'); } return; } wl.c = wlCalc(e); wl.ev = { clientX: e.clientX, clientY: e.clientY }; wlShow(e); });
window.addEventListener('pointerup', (e) => { if (!wl || !wl.down || e.button !== 0) return; const d = Math.hypot(e.clientX - wl.down[0], e.clientY - wl.down[1]); wl.down = null; if (d > 5 || e.target !== editRenderer.domElement) return; const c = wlCalc(e); if (!c) return showToast('請點在牆面上', 'warning'); if (c.bad) return showToast(c.bad, 'warning'); wlCommit(c); }, true);
window.addEventListener('keydown', (e) => {
  if (!wl) return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; if (e.ctrlKey || e.metaKey || e.altKey) return;
  const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }, re = () => { if (wl.ev) { wl.c = wlCalc(wl.ev); wlShow(wl.ev); } try { tbSync(); } catch {} }, use = () => { const v = Number(wl.typed); wl.h = wl.typed && isFinite(v) && v >= 0 ? v : wl.h0; };
  if (e.key === 'Escape') { stop(); if (wl.typed) { wl.h = wl.h0; wl.typed = ''; return re(); } return wlEnd(); }
  if (/^[0-9.]$/.test(e.key)) { stop(); if (wl.vert) return showToast('直立時不用打高度：長度會自動從地板量到樓板。按 V 換回水平才能打離地高度', 'warning'); if (!wl.typed) wl.h0 = wl.h; if (wl.typed.length < 7) wl.typed += e.key; use(); return re(); }
  if (e.key === 'Backspace' && wl.typed) { stop(); wl.typed = wl.typed.slice(0, -1); use(); return re(); }
  if (e.key === 'Enter' && wl.typed) { stop(); wlLastH = wl.h; wl.typed = ''; return re(); }
  if ((e.key || '').toLowerCase() === 'v' && wl.typed) { wlLastH = wl.h; wl.typed = ''; }
  if (e.key === 'Tab') { stop(); wl.nth = (wl.nth || 0) + 1; return re(); }
  if (e.key.toLowerCase() === 'h') { stop(); wl.h = wlLastH = null; wl.typed = ''; return re(); }
  if (e.key.toLowerCase() === 'r') { stop(); wl.flip = !wl.flip; return re(); }
}, true);

/* ── 67. 流程圖連線：起點圓點＋粗一點的線＋圓角開口箭頭，底下墊白邊，線上有緩慢流動的小點 ── */
{ const _ufe = updateFlowEdges, NS = 'http://www.w3.org/2000/svg', mk = (tag, cls, at) => { const el = document.createElementNS(NS, tag); el.setAttribute('class', cls); Object.entries(at).forEach(([k, v]) => el.setAttribute(k, v)); return el; };
  updateFlowEdges = function () { _ufe(); const add = [];
    flowEdgesGroup.querySelectorAll('.flow-edge-bg').forEach(p => { p.removeAttribute('marker-end'); const n = (p.getAttribute('d').match(/-?\d+(\.\d+)?/g) || []).map(Number); if (n.length < 8) return; const [x1, y1, , , c2x, c2y, x2, y2] = n;
      let tx = x2 - c2x, ty = y2 - c2y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl; const ang = Math.atan2(ty, tx) * 180 / Math.PI, ex = x2 - tx * 3, ey = y2 - ty * 3;
      p.before(mk('path', 'flow-edge-halo', { d: p.getAttribute('d') }));
      add.push(mk('circle', 'flow-edge-dot', { cx: x1, cy: y1, r: 5 }), mk('path', 'flow-edge-head-halo', { d: 'M -13 -8.5 L 0 0 L -13 8.5', transform: `translate(${ex} ${ey}) rotate(${ang})` }), mk('path', 'flow-edge-head', { d: 'M -13 -8.5 L 0 0 L -13 8.5', transform: `translate(${ex} ${ey}) rotate(${ang})` })); });
    flowEdgesGroup.append(...add); };
  try { updateFlowEdges(); } catch {} }

/* ── 68. 工具列提示：粗體工具名稱＋快捷鍵一行，下面才是說明（取代原本一整段的 ::after） ── */
{ const tip = document.createElement('div'); tip.id = 'pal-tip'; document.body.append(tip); let cur = null;
  const hide = () => { tip.classList.remove('show'); cur = null; };
  palette.addEventListener('mouseover', (e) => { const b = e.target.closest('button[data-tip]'); if (!b || b === cur) return; cur = b; const t = b.dataset.tip || '', i = t.indexOf('：'), head = i > 0 ? t.slice(0, i) : t, body = i > 0 ? t.slice(i + 1) : '', m = head.match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/);
    tip.innerHTML = `<div class="pt-h"><b>${esc(m ? m[1] : head)}</b>${m ? `<kbd>${esc(m[2])}</kbd>` : ''}</div>${body ? `<div class="pt-b">${esc(body)}</div>` : ''}`;
    const r = b.getBoundingClientRect(), pr = palette.getBoundingClientRect(); tip.style.left = (pr.right + 10) + 'px'; tip.classList.add('show'); tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, r.top + r.height / 2 - 18)) + 'px'; });
  palette.addEventListener('mouseleave', hide); palette.addEventListener('pointerdown', hide, true); }


/* ── 69. 裁切子步驟：STEP 2 可以拆成 2-1、2-2…，每個加工件指定在哪一步裁 ── */
var cutAct = null, cutNewTo = null;
function cutSteps(item) {
  if (!item) return [];
  const cs = Array.isArray(item.cutSteps) ? item.cutSteps.filter(s => s && typeof s.id === 'string') : [];
  if (cs.length < 2) { if (item.cutSteps) { if (cs[0] && item.nodePositions?.[cs[0].id]) { item.nodePositions.cut = item.nodePositions[cs[0].id]; delete item.nodePositions[cs[0].id]; } delete item.cutSteps; item.cutRequests.forEach(c => { delete c.cutStepId; }); } return []; }
  const ids = new Set(cs.map(s => s.id)), dflt = cutNewTo && ids.has(cutNewTo) ? cutNewTo : cs[cs.length - 1].id;
  item.cutRequests.forEach(c => { if (!ids.has(c.cutStepId)) c.cutStepId = dflt; });
  item.cutSteps = cs; return cs;
}
function cutKey() { const cs = cutSteps(getCurrentItem()); if (cutAct && !cs.some(s => s.id === cutAct)) cutAct = null; return cutAct ? 'cut:' + cutAct : 'cut'; }
function cutLastKey(item) { const cs = cutSteps(item); return cs.length ? cs[cs.length - 1].id : 'cut'; }
function cutTag(item, c) { const cs = cutSteps(item), i = cs.findIndex(s => s.id === c.cutStepId); return i < 0 ? '' : `2-${i + 1}`; }
function cutTagHtml(item, c) { const t = cutTag(item, c); return t ? `<span class="step-badge" style="margin-right:6px">${t}</span>` : ''; }
function cutStepLabel(c) { return `${c.name || '加工件'} ${c.targetLength}mm × ${c.qty}`; }
function cutPopulate(g, item, sid) {
  const cs = cutSteps(item), idx = cs.findIndex(s => s.id === sid); if (idx < 0) return false;
  disposeGroup(g); const ord = new Map(cs.map((s, i) => [s.id, i])), stepOf = new Map(item.cutRequests.map(c => [c.id, ord.has(c.cutStepId) ? ord.get(c.cutStepId) : cs.length - 1]));
  let zOff = -400;
  computeCuttingPlan(item).results.forEach(({ raw, bins }) => {
    bins.forEach(bin => { let x = -raw.length / 2, allDone = true; const st = bin.segments.map(seg => stepOf.has(seg.cutReqId) ? stepOf.get(seg.cutReqId) : 0);
      bin.segments.forEach((seg, i) => { const done = st[i] <= idx; if (!done) allDone = false; const m = createBoxMesh(seg.length, raw.h, raw.w, done ? seg.color : '#64748b', done ? (st[i] === idx ? 1 : 0.4) : 0.22); m.position.set(x + seg.length / 2, raw.h / 2, zOff); g.add(m);
        const nextDone = i + 1 < st.length ? st[i + 1] <= idx : allDone; x += seg.length + (done || nextDone ? 28 : 0); });
      if (bin.remaining > 1) { const w = createBoxMesh(bin.remaining, raw.h, raw.w, allDone ? '#ef4444' : '#64748b', allDone ? 0.35 : 0.22); w.position.set(x + bin.remaining / 2, raw.h / 2, zOff); g.add(w); }
      zOff += raw.w + 68; });
    for (let u = 0; u < Math.max(0, raw.qty - bins.length); u++) { const m = createBoxMesh(raw.length, raw.h, raw.w, '#64748b', 0.22); m.position.set(0, raw.h / 2, zOff); g.add(m); zOff += raw.w + 68; }
  });
  return true;
}
const _pno69 = populateNodeObjects;
populateNodeObjects = function (g, item, key, opts = {}) { if (typeof key === 'string' && key.startsWith('cut:')) { if (cutPopulate(g, item, key.slice(4))) return; return _pno69(g, item, 'cut', opts); } return _pno69(g, item, key, opts); };
const _bvd69 = buildVisibleFlowNodeDefs;
buildVisibleFlowNodeDefs = function (item) {
  const defs = _bvd69(item), cs = cutSteps(item); if (!cs.length) return defs; const i = defs.findIndex(d => d.key === 'cut'); if (i < 0) return defs;
  defs.splice(i, 1, ...cs.map((s, k) => { const rs = item.cutRequests.filter(c => c.cutStepId === s.id), n = rs.reduce((a, c) => a + c.qty, 0);
    return { key: s.id, renderStepKey: 'cut:' + s.id, pill: `STEP 2-${k + 1}`, kind: 'cut', phase: '', title: s.title || `裁切 ${k + 1}`, editStep: 2, cutStepId: s.id, desc: s.desc || (rs.length ? `這一步裁出：${rs.map(cutStepLabel).join('、')}。` : '這一步還沒有指定要裁的加工件。'), stats: rs.length ? [`加工件 ${n} 支`, `${rs.length} 種長度`] : ['尚未指定加工件'] }; }));
  return defs;
};
const _sbs69 = stBuildSteps;
stBuildSteps = function () { _sbs69(); const item = getCurrentItem(), cs = cutSteps(item), i = stSteps.findIndex(d => d.key === 'cut'); if (!cs.length || i < 0) return;
  stSteps.splice(i, 1, ...cs.map((s, k) => { const rs = item.cutRequests.filter(c => c.cutStepId === s.id); return { key: 'cut:' + s.id, pill: `STEP 2-${k + 1}`, title: s.title || `裁切 ${k + 1}`, desc: s.desc || (rs.length ? `這一步裁出：${rs.map(cutStepLabel).join('、')}。` : '這一步還沒有指定要裁的加工件。') }; })); };
const _bci69 = buildCmdkItems;
buildCmdkItems = function () { const list = _bci69(), item = getCurrentItem(), cs = cutSteps(item), i = list.findIndex(x => x.label === '2 裁切加工'); if (!cs.length || i < 0) return list;
  list.splice(i + 1, 0, ...cs.map((s, k) => ({ g: '前往步驟', icon: 'edit', label: `2-${k + 1} ${s.title || '裁切'}`, sub: '裁切子步驟', kw: 'cut caiqie ' + (s.desc || ''), run: () => { stopTour(); appState.viewMode = 'edit'; appState.editStep = 2; cutAct = s.id; appState.selectedObjs = []; renderAll(true); } }))); return list; };

function cutDo(label, fn, msg, relay) { const item = getCurrentItem(), sb = document.getElementById('sidebar'), y = sb.scrollTop; pushUndoSnapshot(label); fn(item); let re = false; if (relay && item.manualLayout) { item.manualLayout = false; item.nodePositions = {}; re = true; } const _m = msg; if (re && _m) msg = () => (typeof _m === 'function' ? _m() : _m) + '。卡片數量變了，流程總覽已重新自動排列'; cutSteps(item); saveLibraryToStorage(); renderAll(false); sb.scrollTop = y; if (msg) showToast(typeof msg === 'function' ? msg() : msg); }
function cutSplitAuto() { const item = getCurrentItem(); if (item.cutRequests.length < 2) return showToast('只有一種加工件，沒有東西可以拆。先在上面多加幾種加工件', 'warning'); if (item.cutRequests.length > 40) return showToast('加工件超過 40 種，一種一步會太多。請用「自己分」把相近的歸成幾步', 'warning');
  cutDo('裁切拆成子步驟', (it) => { const old = it.nodePositions?.cut; it.cutSteps = it.cutRequests.map(c => { const s = { id: uid('cs'), title: `裁${c.name || c.targetLength + 'mm 加工件'}`.slice(0, 40), desc: '' }; c.cutStepId = s.id; return s; }); if (old) { it.nodePositions[it.cutSteps[0].id] = old; delete it.nodePositions.cut; } cutAct = null; }, () => `已拆成 ${getCurrentItem().cutSteps.length} 個裁切子步驟，流程總覽會各有一張卡`, true); }
function cutSplitAdd() { const item = getCurrentItem(), cs = cutSteps(item);
  if (!cs.length) return cutDo('裁切拆成子步驟', (it) => { const old = it.nodePositions?.cut, a = { id: uid('cs'), title: '裁切（一）', desc: '' }, b = { id: uid('cs'), title: '裁切（二）', desc: '' }; it.cutSteps = [a, b]; it.cutRequests.forEach(c => { c.cutStepId = a.id; }); if (old) { it.nodePositions[a.id] = old; delete it.nodePositions.cut; } cutAct = null; }, '已拆成兩步，加工件先全部放在 2-1。到下面的明細，用「在哪一步裁」把要移的加工件改到 2-2', true);
  if (cs.length >= 40) return showToast('裁切子步驟最多 40 個', 'warning');
  cutDo('新增裁切子步驟', (it) => { it.cutSteps.push({ id: uid('cs'), title: `裁切（${it.cutSteps.length + 1}）`, desc: '' }); }, () => `已新增 2-${getCurrentItem().cutSteps.length}。到下面的明細，用「在哪一步裁」把加工件移過來`, true); }
function cutMerge() { cutDo('裁切合併回一個步驟', (it) => { const first = it.cutSteps?.[0]; it.cutSteps.forEach((s, i) => { if (i && it.nodePositions) delete it.nodePositions[s.id]; }); if (first && it.nodePositions?.[first.id]) { it.nodePositions.cut = it.nodePositions[first.id]; delete it.nodePositions[first.id]; } delete it.cutSteps; it.cutRequests.forEach(c => { delete c.cutStepId; }); cutAct = null; }, '已合併回一個裁切步驟（STEP 2）', true); }
function cutDel(id) { const item = getCurrentItem(), cs = cutSteps(item), i = cs.findIndex(s => s.id === id); if (i < 0) return; const to = cs[i > 0 ? i - 1 : 1], n = item.cutRequests.filter(c => c.cutStepId === id).length, two = cs.length === 2;
  cutDo('刪除裁切子步驟', (it) => { it.cutRequests.forEach(c => { if (c.cutStepId === id) c.cutStepId = to.id; }); if (it.nodePositions) { if (i === 0 && it.nodePositions[id]) it.nodePositions[to.id] = it.nodePositions[id]; delete it.nodePositions[id]; } it.cutSteps = it.cutSteps.filter(s => s.id !== id); if (cutAct === id) cutAct = null; if (two) cutAct = null; },
    two ? '只剩一步，已合併回一個裁切步驟（STEP 2）。加工件都還在' : n ? `已刪除這一步，裡面的 ${n} 種加工件併到「${to.title}」。加工件都還在` : '已刪除這個空的子步驟', true); }
function cutMoveStep(id, d) { const item = getCurrentItem(), cs = cutSteps(item), i = cs.findIndex(s => s.id === id), j = i + d; if (i < 0 || j < 0 || j >= cs.length) return; cutDo('調整裁切子步驟順序', (it) => { const a = it.cutSteps; [a[i], a[j]] = [a[j], a[i]]; if (it.nodePositions?.[a[i].id] && it.nodePositions?.[a[j].id]) { const p = it.nodePositions[a[i].id]; it.nodePositions[a[i].id] = it.nodePositions[a[j].id]; it.nodePositions[a[j].id] = p; } }); }
function cutSidebar() {
  const pill = document.getElementById('cut-view-pill'), on = appState.viewMode === 'edit' && appState.editStep === 2, item = getCurrentItem();
  if (!on || !item) { if (pill) pill.style.display = 'none'; return; }
  const cs = cutSteps(item); if (cutAct && !cs.some(s => s.id === cutAct)) cutAct = null;
  const slot = document.getElementById('step2-warning-slot'); if (!slot) return; document.getElementById('cs-card')?.remove();
  const card = document.createElement('div'); card.className = 'card-box'; card.id = 'cs-card';
  if (!cs.length) card.innerHTML = `<div class="card-title"><span>裁切子步驟</span></div><div class="row-sub">現在整個裁切算一個步驟（STEP 2）。想分幾次裁、分開講解時可以拆開，流程總覽會變成 2-1、2-2…各一張卡。</div><div class="cs-btns"><button class="btn btn-sm" type="button" data-cs="auto" title="每一種加工件自己一個子步驟，之後還能再調整">每種加工件各一步</button><button class="btn btn-sm" type="button" data-cs="add" title="先拆成兩步，再自己決定每個加工件放哪一步">${ic('plus')}自己分</button></div>`;
  else card.innerHTML = `<div class="card-title"><span>裁切子步驟（${cs.length} 步）</span><button class="btn btn-sm" type="button" data-cs="merge" title="不拆了，全部併回一個 STEP 2。加工件不會被刪">合併回一步</button></div><div class="item-list">${cs.map((s, i) => { const rs = item.cutRequests.filter(c => c.cutStepId === s.id), n = rs.reduce((a, c) => a + c.qty, 0), act = s.id === cutAct;
    return `<div class="cs-row ${act ? 'active' : ''}" data-cs-id="${esc(s.id)}" title="點這一列：3D 只顯示裁到這一步為止的樣子。再點一次看全部"><div class="cs-top"><span class="step-badge">2-${i + 1}</span><input class="input" data-cs-title="${esc(s.id)}" value="${esc(s.title || '')}" placeholder="子步驟名稱" aria-label="裁切子步驟名稱" /><button class="btn btn-sm btn-ghost" type="button" data-cs="up" data-id="${esc(s.id)}" ${i === 0 ? 'disabled' : ''} aria-label="往前移" title="往前移">${ic('chevronUp')}</button><button class="btn btn-sm btn-ghost" type="button" data-cs="down" data-id="${esc(s.id)}" ${i === cs.length - 1 ? 'disabled' : ''} aria-label="往後移" title="往後移">${ic('chevronDown')}</button><button class="btn btn-sm btn-ghost" type="button" data-cs="del" data-id="${esc(s.id)}" aria-label="刪除這個子步驟" title="刪除這個子步驟（加工件會併到相鄰的步驟，不會被刪）">${ic('close')}</button></div><div class="cs-meta num">${rs.length ? `${rs.map(c => esc(cutStepLabel(c))).join('、')}　共 ${n} 支` : '還沒有加工件。到下面的明細把加工件改到這一步'}</div>${act ? `<input class="input" data-cs-desc="${esc(s.id)}" value="${esc(s.desc || '')}" placeholder="這一步的說明（選填，會顯示在流程卡片上）" aria-label="裁切子步驟說明" />` : ''}</div>`; }).join('')}</div><div class="cs-btns"><button class="btn btn-sm" type="button" data-cs="add">${ic('plus')}新增裁切子步驟</button></div>`;
  slot.after(card);
  if (cs.length) document.querySelectorAll('#sidebar [data-action="edit-cut-name"]').forEach(inp => { const c = item.cutRequests.find(x => x.id === inp.dataset.id), row = inp.closest('.row-card-col'); if (!c || !row || row.querySelector('.cs-of')) return; const lab = document.createElement('label'); lab.className = 'cs-of'; lab.innerHTML = `<span>在哪一步裁</span><select class="input" data-cs-of="${esc(c.id)}" aria-label="在哪一步裁">${cs.map((s, i) => `<option value="${esc(s.id)}" ${s.id === c.cutStepId ? 'selected' : ''}>2-${i + 1} ${esc(s.title || '')}</option>`).join('')}</select>`; row.append(lab); });
  if (pill) { const i = cs.findIndex(s => s.id === cutAct); pill.style.display = i >= 0 ? 'flex' : 'none'; if (i >= 0) pill.innerHTML = `<span>3D 只顯示裁到 <b>2-${i + 1} ${esc(cs[i].title || '')}</b> 為止</span><button type="button" data-cs-all title="回到顯示全部裁完的樣子">看全部</button>`; }
}
{ const _rs = renderSidebar; renderSidebar = function () { _rs(); try { cutSidebar(); } catch (err) { console.error(err); } };
  const pill = document.createElement('div'); pill.id = 'cut-view-pill'; pill.style.display = 'none'; document.getElementById('edit-pills').appendChild(pill);
  const sb = document.getElementById('sidebar'), setAct = (id) => { const y = sb.scrollTop; cutAct = id; buildEditScene(false); renderSidebar(); sb.scrollTop = y; };
  pill.addEventListener('click', (e) => { if (e.target.closest('[data-cs-all]')) setAct(null); });
  sb.addEventListener('click', (e) => {
    if (e.target.closest('#btn-add-cut')) { cutNewTo = cutAct; setTimeout(() => { cutNewTo = null; if (cutSteps(getCurrentItem()).length) saveLibraryToStorage(); }, 0); return; }
    const b = e.target.closest('[data-cs]'); if (b) { e.stopPropagation(); const k = b.dataset.cs, id = b.dataset.id; if (k === 'auto') cutSplitAuto(); else if (k === 'add') cutSplitAdd(); else if (k === 'merge') cutMerge(); else if (k === 'del') cutDel(id); else if (k === 'up') cutMoveStep(id, -1); else if (k === 'down') cutMoveStep(id, 1); return; }
    const row = e.target.closest('.cs-row'); if (row && !e.target.closest('input,select,button')) { e.stopPropagation(); setAct(cutAct === row.dataset.csId ? null : row.dataset.csId); }
  }, true);
  sb.addEventListener('change', (e) => { const el = e.target, item = getCurrentItem();
    if (el.dataset.csTitle) { e.stopPropagation(); const v = el.value.trim().slice(0, 40); if (!v) { showToast('名稱不能空白', 'warning'); return renderSidebar(); } cutDo('修改裁切子步驟名稱', (it) => { const s = it.cutSteps.find(x => x.id === el.dataset.csTitle); if (s) s.title = v; }); }
    else if (el.dataset.csDesc) { e.stopPropagation(); cutDo('修改裁切子步驟說明', (it) => { const s = it.cutSteps.find(x => x.id === el.dataset.csDesc); if (s) s.desc = el.value.trim().slice(0, 200); }); }
    else if (el.dataset.csOf) { e.stopPropagation(); const cs = cutSteps(item), i = cs.findIndex(s => s.id === el.value); cutDo('改加工件的裁切步驟', (it) => { const c = it.cutRequests.find(x => x.id === el.dataset.csOf); if (c) c.cutStepId = el.value; }, i >= 0 ? `已改到 2-${i + 1} ${cs[i].title || ''}` : ''); }
  }, true);
  try { renderAll(false); } catch {} }

/* 72 Esc 關閉工料總表(沒有其他選單/對話框開著、也不在輸入框時) */
window.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  var b = document.getElementById('btn-close-bom');
  if (!b || !b.offsetParent) return;
  var r = b.getBoundingClientRect();
  if (r.width === 0 || r.left >= window.innerWidth) return;
  var a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
  var vis = function (el) { var q = el.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.contains(b); };
  if ([].some.call(document.querySelectorAll('[role="menu"],[aria-modal="true"],dialog[open]'), vis)) return;
  b.click();
});
/* 72b 步驟分頁加提示(窄視窗只剩數字時靠它辨認) */
document.querySelectorAll('.edit-step-btn').forEach(function (b) { if (!b.title) b.title = '步驟 ' + b.dataset.editStep + '：' + b.textContent.replace(/^\s*\d+\s*/, '').trim(); });

/* 73 步驟 3 的工具自動補的新加工件:跟著原本那種加工件留在同一個裁切子步驟(沒有參照時照舊歸到最後一步) */
const _cutFor73 = cutFor;
cutFor = function (item, rawId, len, like) {
  const r = _cutFor73(item, rawId, len, like);
  if (r && r.made && r.c && !r.c.cutStepId && like && like.cutStepId && Array.isArray(item.cutSteps) && item.cutSteps.some(s => s.id === like.cutStepId)) r.c.cutStepId = like.cutStepId;
  return r;
};

/* 74 Esc 也能關掉「現場環境」與「參考線」面板(沒有選取、沒有其他工具在進行時) */
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  if (appState.viewMode !== 'edit' || appState.editStep !== 3 || modalBackdrop.classList.contains('open')) return;
  const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
  if (appState.selectedObjs.length || appState.assemblyTool !== 'translate' || tl || cp || st || ghost || relMode || palFlyOpen || wl || bodyDrag?.on || appState.splitMode) return;
  if (siteOpen) { const b = sitePanel.querySelector('[data-site-act="close"]'); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); return; } }
  if (guideOpen) { e.preventDefault(); e.stopPropagation(); guideOpen = false; syncGuide(true); }
}, true);

/* 74 尺寸提示放不下時改短寫(完整文字放在滑鼠提示)。自己改字時先停監聽,避免無限迴圈 */
(function () {
  const hud = document.getElementById('edit-dims-hud'); if (!hud) return;
  const opt = { childList: true, characterData: true, subtree: true };
  const obs = new MutationObserver(() => fit());
  const put = (t) => { if (hud.textContent !== t) { obs.disconnect(); hud.textContent = t; obs.takeRecords(); obs.observe(hud, opt); } };
  function fit() {
    const cur = hud.textContent, full = (hud.dataset.short && cur === hud.dataset.short) ? hud.dataset.full : cur;
    hud.dataset.full = full; hud.title = full; put(full);
    let sh = '';
    if (hud.clientWidth && hud.scrollWidth > hud.clientWidth + 1) { sh = full.replace(/^[^：:]*[：:]\s*/, '').replace(/\s*[（(][^)）]*[)）]\s*$/, ''); if (sh === full) sh = ''; }
    hud.dataset.short = sh; if (sh) put(sh);
  }
  obs.observe(hud, opt); window.addEventListener('resize', fit); if (window.ResizeObserver && hud.parentElement) { let rt = 0; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(fit, 60); }).observe(hud.parentElement); } setTimeout(fit, 0);
})();

/* 74b 3D 畫面很窄時(工項庫開著的小螢幕)加上 narrow,讓提示列只留名稱與 Esc */
(function () { const w = document.getElementById('edit-canvas-wrap'); if (!w || !window.ResizeObserver) return;
  new ResizeObserver(() => { const n = w.clientWidth > 0 && w.clientWidth < 560; if (w.classList.contains('narrow') !== n) w.classList.toggle('narrow', n); }).observe(w); })();

// ===== 75. 功能審查：Enter 送出、記住裁切來源、同步提示講清楚、離開前警告 =====
var cutRawLast = '';
document.addEventListener('change', (e) => { if (e.target && e.target.id === 'sel-cut-raw') cutRawLast = e.target.value; }, true);
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#btn-add-cut')) { const s = document.getElementById('sel-cut-raw'); if (s) cutRawLast = s.value; } }, true);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
  const t = e.target; if (!(t instanceof HTMLInputElement) || ['checkbox', 'radio', 'button', 'file', 'range', 'color'].includes(t.type)) return;
  if (t.id === 'header-work-name') { e.preventDefault(); t.blur(); return; }
  const go = (btnId) => { e.preventDefault(); t.dispatchEvent(new Event('change', { bubbles: true })); setTimeout(() => document.getElementById(btnId)?.click(), 0); };
  if (/^inp-raw-(name|w|h|len|qty)$/.test(t.id)) return go('btn-add-raw');
  if (/^inp-cut-(name|len|qty)$/.test(t.id)) return go('btn-add-cut');
  if (modalBackdrop.classList.contains('open') && modalDialog.contains(t)) return go('modal-ok');
});
window.addEventListener('beforeunload', (e) => { if (saveBad) { e.preventDefault(); e.returnValue = ''; } });

function bomLayerRows(item) {
  const rows = [], stock = Array.isArray(item.stock) ? item.stock : [], ids = new Set(stock.map(s => s.id));
  stock.forEach(st => { const u = stockUsed(item, st.id); rows.push({ name: st.name, size: `${st.w}×${st.d}×${st.h}`, qty: Math.max(st.qty, u), note: u < st.qty ? `施工步驟已用 ${u} 件` : '' }); });
  const loose = new Map(); item.extraLayers.filter(l => !l.stockId || !ids.has(l.stockId)).forEach(l => { const k = `${l.name}|${l.w}×${l.d}×${l.h}`; const r = loose.get(k) || { name: l.name, size: `${l.w}×${l.d}×${l.h}`, qty: 0, note: '' }; r.qty++; loose.set(k, r); });
  return rows.concat([...loose.values()]);
}
function bomIssuesHtml(item) { const is = computeCuttingPlan(item).issues; return is.length ? `<div class="alert-box">${is.map(m => `<div>• ${esc(m)}</div>`).join('')}</div>` : ''; }
function bomIssuesPrint(item) { const is = computeCuttingPlan(item).issues; return is.length ? `<h2>注意：裁切問題</h2><ul>${is.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''; }

// ===== 76. 兩個分頁同時開：另一邊存檔後這邊自動同步，不再互相覆蓋 =====
var syncPending = null, ptrDown = false;
window.addEventListener('pointerdown', () => { ptrDown = true; }, true);
window.addEventListener('pointerup', () => { ptrDown = false; }, true);
window.addEventListener('pointercancel', () => { ptrDown = false; }, true);
function syncBusy() {
  if (ptrDown || modalBackdrop.classList.contains('open') || transformControls.dragging) return true;
  const a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'range') return true;
  try { if (tl || cp || st || ghost || wl) return true; } catch {}
  return false;
}
function trySyncFromOtherTab() {
  if (syncPending == null) return; if (syncBusy()) { setTimeout(trySyncFromOtherTab, 700); return; }
  syncPending = null; const act = appState.activeItemId, mg = libMergeStored(); if (!mg || !mg.any) return;
  if (mg.ids.has(act) || appState.activeItemId !== act) appState.selectedObjs = [];
  libMergeNotice(mg); updateUndoButtons(); renderAll(false);
}
window.addEventListener('storage', (e) => {
  if (e.key === COMMON_LAYERS_KEY) { fieldCommit(); loadCommonLayers(); renderAll(false); return; }
  if (e.key !== STORAGE_KEY || e.newValue == null) return;
  syncPending = e.newValue; trySyncFromOtherTab();
});


// ===== 77. 工項劇本 v1：讓 LLM 用文字讀寫工項（🔒 格式見 LLM指令格式-草案.md）=====
const SCR_ALIAS = {
  格式: ['format', '格式'], 工項: ['工项', 'name', 'workItem', 'item'], 分類: ['分类', 'category'], 鋸路: ['锯路', 'kerf'],
  材料: ['materials', 'material'], 步驟: ['步骤', 'steps'], 名稱: ['名称', 'name'], 種類: ['种类', 'type', 'kind'], 斷面: ['断面', 'section'],
  長: ['长', 'length', '長度', '长度'], 尺寸: ['size'], 厚: ['thickness', '厚度'], 標題: ['标题', 'title'], 階段: ['阶段', 'phase'],
  說明: ['说明', 'desc', 'description'], 放: ['parts', 'pieces', 'lumber', '角材', '角料'], 板: ['boards', 'panels', 'sheets', '板材'], 釘: ['钉', 'fasteners', 'nails', '固定點', '固定点', '釘子', '钉子'],
  件: ['part', 'piece'], 從: ['从', 'from'], 到: ['to'], 寬向: ['宽向', 'widthAxis'], 重複: ['重复', 'repeat'], 次數: ['次数', 'count'],
  間距: ['间距', 'step', 'spacing', 'offset'], 均分: ['distribute', 'spread'], 軸: ['轴', 'axis'], 範圍: ['范围', 'range'], 在: ['at', 'pos', 'position'],
  中心: ['center'], 旋轉度: ['旋转度', 'rotationDeg', 'rotationdeg'], 標記: ['标记', 'label', 'tag'], 備註: ['备注', 'memo', 'note'], 備用裁切: ['备用裁切', 'spareCuts', 'spares'], 支數: ['支数', 'qty', 'quantity'], x: ['X'], y: ['Y'], z: ['Z']
};
const scrKeyMap = (() => { const m = new Map(); Object.entries(SCR_ALIAS).forEach(([k, al]) => { m.set(k, k); al.forEach(a => { if (!m.has(a.toLowerCase())) m.set(a.toLowerCase(), k); }); }); return m; })();
// 「名稱」與「工項」都有 name 別名：頂層 name 視為工項名稱，其他層視為名稱／件
const SCR_BAD = { rotation: '「rotation」請改寫成「旋轉度」，單位是「度」，例如 [0, 0, 90]', 寬: '角材請寫「斷面」:[寬, 高]；板材請寫「尺寸」:[長, 寬] 和「厚」', 宽: '角材請寫「斷面」:[寬, 高]；板材請寫「尺寸」:[長, 寬] 和「厚」', 高: '角材請寫「斷面」:[寬, 高]', width: '角材請寫「斷面」:[寬, 高]；板材請寫「尺寸」:[長, 寬] 和「厚」', height: '角材請寫「斷面」:[寬, 高]' };
function scrNorm(o, path, warn, level = 0, errs = null) {
  if (Array.isArray(o)) return o.map((x, i) => scrNorm(x, path, warn, level + 1, errs));
  if (!o || typeof o !== 'object') return o;
  const out = {};
  for (const [k0, v] of Object.entries(o)) {
    const kl = String(k0).trim().toLowerCase(); let k = scrKeyMap.get(String(k0).trim()) || scrKeyMap.get(kl);
    if (kl === 'name') k = level === 0 ? '工項' : '名稱';
    if (!k && SCR_BAD[kl] && errs) { errs.push(`欄位「${k0}」不能用：${SCR_BAD[kl]}`); continue; }
    if (!k) { warn.push(`不認得的欄位「${k0}」，已略過`); continue; }
    out[k] = scrNorm(v, path, warn, level + 1, errs);
  }
  return out;
}
const scrNum = (v) => typeof v === 'number' && isFinite(v) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(Number(v)) ? Number(v) : NaN);
const scrRange = (v) => Array.isArray(v) && v.length === 2 && v.every(x => isFinite(scrNum(x))) ? [Math.min(scrNum(v[0]), scrNum(v[1])), Math.max(scrNum(v[0]), scrNum(v[1]))] : null;
const scrVec = (v) => Array.isArray(v) && v.length === 3 && v.every(x => isFinite(scrNum(x))) ? v.map(scrNum) : null;
const scrR = (v, d = 1000) => Math.round(v * d) / d;
const SCR_AX = { x: 0, y: 1, z: 2 }, SCR_AXN = ['x', 'y', 'z'];
const scrUnit = (i) => new THREE.Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0);
function scrRot(X, Y, Z) { if (X.clone().cross(Y).dot(Z) < 0) Z = Z.clone().negate(); const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); return [e.x, e.y, e.z].map(v => Math.abs(v) < 1e-9 ? 0 : scrR(v, 1e6)); }
// 從文字中找出 JSON（容許前後說明、```json 圍欄、尾逗號、// 註解）
function scrExtractJson(text) {
  const t = String(text || '').replace(/^\uFEFF/, '');
  const scan = (str) => { const out = [], st = []; let inStr = false, escp = false; for (let j = 0; j < str.length; j++) { const ch = str[j]; if (inStr) { if (escp) escp = false; else if (ch === '\\') escp = true; else if (ch === '"') inStr = false; continue; } if (ch === '"' && st.length) inStr = true; else if (ch === '{') st.push(j); else if (ch === '}' && st.length) { const i = st.pop(); out.push(str.slice(i, j + 1)); } } return out; };
  const tryParse = (c) => { for (const x of [c, c.replace(/\/\/[^\n"]*$/gm, '').replace(/,\s*([}\]])/g, '$1'), c.replace(/[“”＂]/g, '"').replace(/\/\/[^\n"]*$/gm, '').replace(/,\s*([}\]])/g, '$1')]) { try { const v = JSON.parse(x); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch {} } return null; };
  const score = (v) => [['工項', '工项', 'name'], ['材料', 'materials'], ['步驟', '步骤', 'steps']].filter(ks => ks.some(k => k in v)).length;
  const best = (cands) => { let pick = null, ps = 0, pl = 0; cands.forEach(c => { const v = tryParse(c); if (!v) return; const sc = score(v); if (sc > ps || (sc === ps && sc > 0 && c.length > pl)) { pick = v; ps = sc; pl = c.length; } }); return ps > 0 ? pick : null; };
  const fences = [...t.matchAll(/```[a-zA-Z]*\s*\n?([\s\S]*?)```/g)].map(m => m[1].trim()).filter(x => x.includes('{'));
  let pick = fences.length ? best(fences.flatMap(f => [f, ...scan(f)])) : null;
  const all = scan(t), a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a >= 0 && b > a) all.push(t.slice(a, b + 1));
  if (!pick) pick = best(all);
  if (!pick) { const bal = (i) => { let d = 0, q = false, e = false; for (let j = i; j < t.length; j++) { const ch = t[j]; if (q) { if (e) e = false; else if (ch === '\\') e = true; else if (ch === '"') q = false; continue; } if (ch === '"') q = true; else if (ch === '{') d++; else if (ch === '}' && --d === 0) return j; } return -1; };
    const more = []; let tries = 0; for (let i = t.indexOf('{'); i >= 0 && tries < 200; i = t.indexOf('{', i + 1), tries++) { const e = bal(i); if (e > i) { more.push(t.slice(i, e + 1)); i = e; } } pick = best(more); }
  if (!pick) { const any = all.map(tryParse).filter(Boolean); if (any.length) pick = any.sort((x, y) => JSON.stringify(y).length - JSON.stringify(x).length)[0]; }
  if (pick) return { ok: true, value: pick };
  const expr = /[\[,:]\s*-?\d+(?:\.\d+)?\s*[-+*/]\s*\d/.test(t);
  return { ok: false, reason: a >= 0 ? `找到的內容不是合法 JSON（${expr ? '看起來用了算式，例如 405+35，座標請直接算好寫成數字；其他' : ''}常見原因：少了逗號、引號用了中文「」、數字後面帶單位）` : '貼上的文字裡找不到 { … } 的 JSON 內容' };
}
// 重複／均分 → 位移清單。lo、hi 是這個物件在各軸的最小、最大值（點的話 lo = hi）
function scrOffsets(o, lo, hi, where, err) {
  let offs = [[0, 0, 0]];
  if (o.重複 !== undefined) {
    const r = o.重複 || {}, n = scrNum(r.次數), ax1 = SCR_AX[String(r.軸 || '').toLowerCase()], st = scrVec(r.間距) || (ax1 !== undefined && isFinite(scrNum(r.間距)) ? [0, 1, 2].map(i => i === ax1 ? scrNum(r.間距) : 0) : null);
    if (!Number.isInteger(n) || n < 1 || n > 200) err.push(`${where}：「重複」的次數要是 1～200 的整數`); else if (!st) err.push(`${where}：「重複」的間距要寫成 [dx, dy, dz]，例如 [0, 0, 450]`);
    else offs = offs.flatMap(b => Array.from({ length: n }, (_, k) => [b[0] + st[0] * k, b[1] + st[1] * k, b[2] + st[2] * k]));
  }
  if (o.均分 !== undefined) {
    const r = o.均分 || {}, a = SCR_AX[String(r.軸 || '').toLowerCase()], n = scrNum(r.次數), rg = scrRange(r.範圍);
    if (a === undefined) err.push(`${where}：「均分」的軸要寫 "x"、"y" 或 "z"`); else if (!Number.isInteger(n) || n < 1 || n > 200) err.push(`${where}：「均分」的次數要是 1～200 的整數`);
    else if (!rg) err.push(`${where}：「均分」的範圍要寫成 [起點, 終點]`);
    else { const D = rg[0] + rg[1] - lo[a] - hi[a]; offs = offs.flatMap(b => Array.from({ length: n }, (_, k) => { const v = [...b]; v[a] += n > 1 ? D * k / (n - 1) : 0; return v; })); }
  }
  if (offs.length > 500) { err.push(`${where}：重複後超過 500 個，請拆開寫`); return [[0, 0, 0]]; }
  return offs;
}
// 角材：佔據範圍 → 中心、旋轉、長度
function scrWoodBox(ext, raw, where, err) {
  const e = ext.map(r => r[1] - r[0]), near = (a, b) => Math.abs(a - b) <= 0.5, W = raw.w, H = raw.h;
  const cand = [0, 1, 2].filter(L => { const o = [0, 1, 2].filter(i => i !== L); return (near(e[o[0]], W) && near(e[o[1]], H)) || (near(e[o[0]], H) && near(e[o[1]], W)); });
  if (!cand.length) { const s = [0, 1, 2].sort((i, j) => e[i] - e[j]); err.push(`${where}：佔據範圍 ${SCR_AXN.map((n, i) => `${n} 長 ${scrR(e[i], 10)}`).join('、')}，其中沒有兩軸剛好等於「${raw.name}」的斷面 ${W}×${H}（最薄的兩軸是 ${SCR_AXN[s[0]]}=${scrR(e[s[0]], 10)}、${SCR_AXN[s[1]]}=${scrR(e[s[1]], 10)}）`); return null; }
  const L = cand.sort((i, j) => e[j] - e[i])[0], o = [0, 1, 2].filter(i => i !== L);
  let hA; if (near(W, H)) hA = o.includes(1) ? 1 : o[0]; else hA = near(e[o[0]], H) && near(e[o[1]], W) ? o[0] : o[1];
  const wA = o.find(i => i !== hA), len = scrR(e[L], 10);
  if (len > raw.length + 0.01) { err.push(`${where}：料長 ${len}mm 超過原料「${raw.name}」的長度 ${raw.length}mm`); return null; }
  return { pos: ext.map(r => scrR((r[0] + r[1]) / 2)), rot: scrRot(scrUnit(L), scrUnit(hA), scrUnit(wA)), length: len };
}
function scrWoodLine(a, b, hint, raw, where, err) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = scrR(d.length(), 10);
  if (len < 1) { err.push(`${where}：「從」和「到」是同一點`); return null; }
  if (len > raw.length + 0.01) { err.push(`${where}：料長 ${len}mm 超過原料「${raw.name}」的長度 ${raw.length}mm`); return null; }
  const X = d.normalize(); let hk = hint ? String(hint).toLowerCase() : (Math.abs(X.z) < 0.9 ? 'z' : 'x'); if (SCR_AX[hk] === undefined) { err.push(`${where}：「寬向」要寫 "x"、"y" 或 "z"`); return null; }
  const Hv = scrUnit(SCR_AX[hk]), Z = Hv.clone().sub(X.clone().multiplyScalar(Hv.dot(X)));
  if (Math.abs(Hv.dot(X)) > 0.98) { err.push(`${where}：「寬向」${hk} 跟料的方向幾乎平行，請改成另一軸（寬向是斷面第一個數字「寬」沿著哪一軸）`); return null; }
  Z.normalize(); const Y = Z.clone().cross(X);
  return { pos: [0, 1, 2].map(i => scrR((a[i] + b[i]) / 2)), rot: scrRot(X, Y, Z), length: len };
}
function scrBoardBox(ext, mat, where, err) {
  const e = ext.map(r => r[1] - r[0]), byThin = [0, 1, 2].sort((i, j) => e[i] - e[j]), T = byThin.find(i => Math.abs(e[i] - mat.厚) <= 0.5), o = [0, 1, 2].filter(i => i !== T);
  if (T === undefined) { err.push(`${where}：佔據範圍 ${SCR_AXN.map((n, i) => `${n} 長 ${scrR(e[i], 10)}`).join('、')}，沒有一軸等於「${mat.名稱}」的板厚 ${mat.厚}`); return null; }
  const a = [e[o[0]], e[o[1]]].sort((x, y) => x - y), s = [...mat.尺寸].sort((x, y) => x - y);
  if (a[0] > s[0] + 0.5 || a[1] > s[1] + 0.5) { err.push(`${where}：板面 ${scrR(e[o[0]], 10)}×${scrR(e[o[1]], 10)} 超過整張「${mat.名稱}」的 ${mat.尺寸[0]}×${mat.尺寸[1]}`); return null; }
  const cl = (v, other) => Math.min(v, v >= other ? s[1] : s[0]), w0 = scrR(e[o[0]], 10), d0 = scrR(e[o[1]], 10);
  return { pos: ext.map(r => scrR((r[0] + r[1]) / 2)), rot: scrRot(scrUnit(o[0]), scrUnit(T), scrUnit(o[1])), w: cl(w0, d0), h: mat.厚, d: cl(d0, w0) };
}
const scrRad = (deg) => deg.map(v => scrR(v * Math.PI / 180, 1e6));
// 劇本 → 工項。回傳 { ok, item, errors, warnings, stats }
function scriptToItem(input) {
  const err = [], warn = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, errors: ['最外層要是一個 { … } 物件'], warnings: [] };
  const s = scrNorm(input, '', warn, 0, err);
  if (s.格式 !== undefined && !/工項劇本|工项剧本|v1/i.test(String(s.格式))) warn.push(`格式寫的是「${s.格式}」，仍以工項劇本 v1 解讀`);
  const nm0 = typeof s.工項 === 'string' && s.工項.trim() ? s.工項 : s.名稱, name = typeof nm0 === 'string' && nm0.trim() ? nm0.trim().slice(0, 80) : '';
  if (!name) err.push('缺少「工項」（工項名稱）');
  const kerf = s.鋸路 === undefined ? 3 : scrNum(s.鋸路); if (!(kerf >= 0 && kerf <= 50)) err.push('「鋸路」要是 0～50 的數字（mm）');
  if (!Array.isArray(s.材料) || !s.材料.length) err.push('缺少「材料」清單');
  if (!Array.isArray(s.步驟) || !s.步驟.length) err.push('缺少「步驟」清單（至少一步）');
  if (err.length) return { ok: false, errors: err, warnings: warn };
  const raws = new Map(), boards = new Map(), rawList = [];
  s.材料.forEach((m, i) => {
    const where = `材料第 ${i + 1} 項${m && m.名稱 ? `「${m.名稱}」` : ''}`;
    if (!m || typeof m !== 'object') return err.push(`${where}：要是 { … } 物件`);
    const nm = typeof m.名稱 === 'string' ? m.名稱.trim() : ''; if (!nm) return err.push(`${where}：缺少「名稱」`);
    if (raws.has(nm) || boards.has(nm)) return err.push(`${where}：名稱重複，每種材料名稱要不同`);
    const ks = String(m.種類 || '').trim(), hasSec = m.斷面 !== undefined, hasBd = m.尺寸 !== undefined || m.厚 !== undefined;
    const kB = /板|board|sheet|panel|ply|mdf|osb/i.test(ks), kS = /角|lumber|stick|timber|stud|wood/i.test(ks);
    let kind = hasSec && !hasBd ? '角材' : hasBd && !hasSec ? '板材' : kB && !kS ? '板材' : kS && !kB ? '角材' : /^(角材|角料)$/.test(ks) ? '角材' : /^板材$/.test(ks) ? '板材' : '';
    if (ks && kind && ((kind === '角材' && kB && !kS) || (kind === '板材' && kS && !kB))) warn.push(`${where}：種類寫「${ks}」，但欄位是${kind}的寫法，已當作${kind}`);
    if (kind === '角材') {
      const sec = Array.isArray(m.斷面) && m.斷面.length === 2 ? m.斷面.map(scrNum) : null, len = scrNum(m.長);
      if (!sec || !sec.every(v => v > 0)) return err.push(`${where}：角材的「斷面」要寫 [寬, 高]，例如 [45, 35]`);
      if (!(len > 0 && len <= 12000)) return err.push(`${where}：角材的「長」要是整支原料長度（mm），例如 2424`);
      const r = { id: uid('raw'), name: nm.slice(0, 60), w: sec[0], h: sec[1], length: len, qty: 1, color: ['#d4a373', '#c89b6e', '#deb887', '#b5835a'][rawList.length % 4] }; raws.set(nm, r); rawList.push(r);
    } else if (kind === '板材') {
      const sz = Array.isArray(m.尺寸) && m.尺寸.length === 2 ? m.尺寸.map(scrNum) : null, th = scrNum(m.厚);
      if (!sz || !sz.every(v => v > 0)) return err.push(`${where}：板材的「尺寸」要寫 [長, 寬]，例如 [915, 1830]`);
      if (!(th > 0 && th <= 200)) return err.push(`${where}：板材的「厚」要是板厚（mm）`);
      boards.set(nm, { 名稱: nm.slice(0, 60), 尺寸: sz, 厚: th, id: uid('stk'), color: ['#e2e8f0', '#ca8a04', '#b07d56', '#94a3b8'][boards.size % 4], used: 0 });
    } else err.push(`${where}：「種類」要寫「角材」或「板材」`);
  });
  if (err.length) return { ok: false, errors: err, warnings: warn };
  const steps = [], parts = [], layers = [], fas = [], cutMap = new Map(), cuts = [];
  const cutFor = (raw, nm, len) => { const n40 = nm.slice(0, 40); let c = cuts.find(x => x.rawId === raw.id && x.name === n40 && Math.abs(x.targetLength - len) <= 0.15); if (!c) { c = { id: uid('cut'), rawId: raw.id, name: n40, targetLength: len, qty: 0, color: PALETTE[cuts.length % PALETTE.length] }; cuts.push(c); } return c; };
  s.步驟.forEach((st, si) => {
    const sw = `步驟 ${si + 1}${st && st.標題 ? `「${st.標題}」` : ''}`;
    if (!st || typeof st !== 'object') return err.push(`${sw}：要是 { … } 物件`);
    const step = { id: uid('sub'), title: (typeof st.標題 === 'string' && st.標題.trim() ? st.標題.trim() : `施工步驟 ${si + 1}`).slice(0, 60), desc: typeof st.說明 === 'string' ? st.說明.trim().slice(0, 300) : '', phase: typeof st.階段 === 'string' ? st.階段.trim().slice(0, 30) : '' };
    steps.push(step);
    ['放', '板', '釘'].forEach(k => { if (st[k] !== undefined && !Array.isArray(st[k])) err.push(`${sw}：「${k}」要是清單 [ … ]`); });
    (Array.isArray(st.放) ? st.放 : []).forEach((p, pi) => {
      const pw = `${sw} 放的第 ${pi + 1} 支${p && p.件 ? `「${p.件}」` : ''}`;
      if (!p || typeof p !== 'object') return err.push(`${pw}：要是 { … } 物件`);
      const nm = typeof p.件 === 'string' && p.件.trim() ? p.件.trim() : typeof p.名稱 === 'string' && p.名稱.trim() ? p.名稱.trim() : ''; if (!nm) return err.push(`${pw}：缺少「件」（加工件名稱）`);
      const raw = raws.get(String(p.材料 || '').trim()); if (!raw) return err.push(`${pw}：「材料」要寫材料清單裡的角材名稱（目前有：${[...raws.keys()].join('、') || '無'}）`);
      let base = null, lo, hi;
      if (p.x !== undefined || p.y !== undefined || p.z !== undefined) {
        const ext = ['x', 'y', 'z'].map(a => scrRange(p[a])); if (ext.some(v => !v)) return err.push(`${pw}：x、y、z 三軸都要寫成 [起點, 終點]`);
        base = { kind: 'box', ext }; lo = ext.map(r => r[0]); hi = ext.map(r => r[1]);
      } else if (p.從 !== undefined || p.到 !== undefined) {
        const a = scrVec(p.從), b = scrVec(p.到); if (!a || !b) return err.push(`${pw}：「從」「到」都要寫成 [x, y, z]`);
        base = { kind: 'line', a, b }; lo = a.map((v, i) => Math.min(v, b[i])); hi = a.map((v, i) => Math.max(v, b[i]));
      } else if (p.中心 !== undefined) {
        const c = scrVec(p.中心), r = p.旋轉度 === undefined ? [0, 0, 0] : scrVec(p.旋轉度), len = scrNum(p.長); if (!c || !r || !(len > 0)) return err.push(`${pw}：用「中心」寫法時要有 中心 [x,y,z]、長，可選 旋轉度 [x,y,z]`);
        if (len > raw.length + 0.01) return err.push(`${pw}：料長 ${len}mm 超過原料「${raw.name}」的長度 ${raw.length}mm`);
        base = { kind: 'center', c, r, len: scrR(len, 10) }; lo = c; hi = c;
      } else return err.push(`${pw}：要用 x/y/z 範圍（直料）或 從/到（斜料）寫位置`);
      const offs = scrOffsets(p, lo, hi, pw, err), n0 = err.length;
      offs.forEach((off, k) => {
        let g;
        if (base.kind === 'box') g = scrWoodBox(base.ext.map((r, i) => [r[0] + off[i], r[1] + off[i]]), raw, pw, err);
        else if (base.kind === 'line') g = scrWoodLine(base.a.map((v, i) => v + off[i]), base.b.map((v, i) => v + off[i]), p.寬向, raw, pw, err);
        else g = { pos: base.c.map((v, i) => scrR(v + off[i])), rot: scrRad(base.r), length: base.len };
        if (!g || err.length > n0 + 3) return;
        const c = cutFor(raw, nm, g.length); c.qty++; g.length = c.targetLength;
        const label = typeof p.標記 === 'string' && p.標記.trim() ? p.標記.trim() : nm;
        parts.push({ _base: label.slice(0, 54), _fixed: !!(typeof p.標記 === 'string' && p.標記.trim()), instanceId: uid('inst'), stepId: step.id, cutReqId: c.id, name: label.slice(0, 60), w: raw.w, h: raw.h, length: g.length, pos: g.pos, rot: g.rot, color: c.color });
      });
    });
    (Array.isArray(st.板) ? st.板 : []).forEach((p, pi) => {
      const pw = `${sw} 板的第 ${pi + 1} 片${p && p.件 ? `「${p.件}」` : ''}`;
      if (!p || typeof p !== 'object') return err.push(`${pw}：要是 { … } 物件`);
      const mat = boards.get(String(p.材料 || '').trim()); if (!mat) return err.push(`${pw}：「材料」要寫材料清單裡的板材名稱（目前有：${[...boards.keys()].join('、') || '無'}）`);
      const nm = (typeof p.件 === 'string' && p.件.trim() ? p.件.trim() : typeof p.名稱 === 'string' && p.名稱.trim() ? p.名稱.trim() : mat.名稱);
      let base, lo, hi;
      if (p.中心 !== undefined) { const c = scrVec(p.中心), r = p.旋轉度 === undefined ? [0, 0, 0] : scrVec(p.旋轉度), sz2 = Array.isArray(p.尺寸) && p.尺寸.length === 2 && p.尺寸.every(x => isFinite(scrNum(x))) ? [scrNum(p.尺寸[0]), mat.厚, scrNum(p.尺寸[1])] : null, sz = scrVec(p.尺寸) || sz2; if (!c || !r || !sz || !sz.every(v => v > 0)) return err.push(`${pw}：用「中心」寫法時要有 中心 [x,y,z]、尺寸 [寬,厚,深]，可選 旋轉度`); const tA = [1, 0, 2].find(i => Math.abs(sz[i] - mat.厚) <= 0.5); if (tA === undefined) return err.push(`${pw}：中心寫法的「尺寸」[寬, 厚, 深] 裡要有一個數等於「${mat.名稱}」的板厚 ${mat.厚}（目前是 ${sz.join('、')}）`);
        { const o2 = [0, 1, 2].filter(i => i !== tA), a2 = o2.map(i => sz[i]).sort((x, y) => x - y), s2 = [...mat.尺寸].sort((x, y) => x - y); if (a2[0] > s2[0] + 0.5 || a2[1] > s2[1] + 0.5) return err.push(`${pw}：板面 ${a2[0]}×${a2[1]} 超過整張「${mat.名稱}」的 ${mat.尺寸[0]}×${mat.尺寸[1]}`); }
        base = { kind: 'center', c, r, sz }; lo = c; hi = c; }
      else { const ext = ['x', 'y', 'z'].map(a => scrRange(p[a])); if (ext.some(v => !v)) return err.push(`${pw}：x、y、z 三軸都要寫成 [起點, 終點]`); base = { kind: 'box', ext }; lo = ext.map(r => r[0]); hi = ext.map(r => r[1]); }
      const offs = scrOffsets(p, lo, hi, pw, err), n0 = err.length;
      offs.forEach((off, k) => {
        const g = base.kind === 'box' ? scrBoardBox(base.ext.map((r, i) => [r[0] + off[i], r[1] + off[i]]), mat, pw, err) : { pos: base.c.map((v, i) => scrR(v + off[i])), rot: scrRad(base.r), w: base.sz[0], h: base.sz[1], d: base.sz[2] };
        if (!g || err.length > n0 + 3) return; mat.used++;
        layers.push({ _base: nm.slice(0, 54), _fixed: false, id: uid('layer'), stepId: step.id, name: nm.slice(0, 60), w: g.w, h: g.h, d: g.d, pos: g.pos, rot: g.rot, color: mat.color, opacity: 0.9, stockId: mat.id });
      });
    });
    (Array.isArray(st.釘) ? st.釘 : []).forEach((f, fi) => {
      const fw = `${sw} 釘的第 ${fi + 1} 個`;
      if (!f || typeof f !== 'object') return err.push(`${fw}：要是 { … } 物件`);
      const at = scrVec(f.在); if (!at) return err.push(`${fw}：「在」要寫成 [x, y, z]`);
      const offs = scrOffsets(f, at, at, fw, err), lb = (typeof f.名稱 === 'string' && f.名稱.trim() ? f.名稱.trim() : '固定點').slice(0, 30);
      offs.forEach(off => fas.push({ id: uid('fx'), stepId: step.id, pos: at.map((v, i) => scrR(v + off[i])), label: lb, ...(typeof f.備註 === 'string' && f.備註.trim() ? { memo: f.備註.trim().slice(0, 120) } : {}) }));
    });
  });
  if (s.備用裁切 !== undefined) (Array.isArray(s.備用裁切) ? s.備用裁切 : [null]).forEach((c, i) => {
    const w = `備用裁切第 ${i + 1} 項`; if (!c || typeof c !== 'object') return err.push(`${w}：要是 { 件, 材料, 長, 支數 }`);
    const raw = raws.get(String(c.材料 || '').trim()), len = scrNum(c.長), n = scrNum(c.支數), nm = typeof c.件 === 'string' && c.件.trim() ? c.件.trim() : '';
    if (!nm || !raw || !(len > 0) || !Number.isInteger(n) || n < 1) return err.push(`${w}：要寫 件、材料（角材名稱）、長、支數（正整數）`);
    if (len > raw.length) return err.push(`${w}：長 ${len}mm 超過原料長度 ${raw.length}mm`);
    cutFor(raw, nm, scrR(len, 10)).qty += n;
  });
  { const seen = new Set(); let prev = '', prevOrig = ''; for (const st of steps) { const ph0 = st.phase; if (ph0 && ph0 === prevOrig) st.phase = prev; else if (ph0 && seen.has(ph0)) { let i = 2, nn; do { nn = `${ph0}（${i++}）`; } while (seen.has(nn)); st.phase = nn; warn.push(`階段「${ph0}」出現在不相鄰的步驟，後面那段已改名為「${nn}」（同一階段的步驟要排在一起）`); } if (st.phase) seen.add(st.phase); prev = st.phase; prevOrig = ph0; } }
  if (parts.length + layers.length + fas.length > 3000) err.push(`料、板、固定點合計 ${parts.length + layers.length + fas.length} 個，超過 3000 個上限，請拆成幾個工項`);
  if (err.length) return { ok: false, errors: err.slice(0, 60).concat(err.length > 60 ? [`…另有 ${err.length - 60} 個錯誤`] : []), warnings: warn };
  if (fas.length && (parts.length + layers.length) * fas.length <= 3e6) {
    const boxes = [...parts.map(p => [p.pos, p.rot, [p.length, p.h, p.w]]), ...layers.map(l => [l.pos, l.rot, [l.w, l.h, l.d]])].map(([pos, rot, d]) => ({ P: new THREE.Vector3(...pos), inv: new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).transpose(), h: d.map(v => v / 2 + 1.5) }));
    const v = new THREE.Vector3(), off = fas.filter(f => !boxes.some(b => { v.set(...f.pos).sub(b.P).applyMatrix4(b.inv); return Math.abs(v.x) <= b.h[0] && Math.abs(v.y) <= b.h[1] && Math.abs(v.z) <= b.h[2]; }));
    if (off.length) { const sIdx = new Map(steps.map((x, i) => [x.id, i])); warn.push(`${off.length} 個固定點不在任何料或板上（例如步驟 ${sIdx.get(off[0].stepId) + 1} 的「${off[0].label}」[${off[0].pos.join(', ')}]），固定點要放在兩件的接合面上`); }
  }
  // 同名的料（沒有自訂標記）依出現順序自動編號 #1、#2…
  [parts, layers].forEach(list => { const cnt = new Map(), k = new Map(); list.forEach(x => { if (!x._fixed) cnt.set(x._base, (cnt.get(x._base) || 0) + 1); }); list.forEach(x => { if (!x._fixed && cnt.get(x._base) > 1) { const n = (k.get(x._base) || 0) + 1; k.set(x._base, n); x.name = `${x._base} #${n}`; } delete x._base; delete x._fixed; }); });
  raws.forEach(r => { if (!cuts.some(c => c.rawId === r.id)) warn.push(`材料「${r.name}」沒有任何料用到`); });
  boards.forEach(b => { if (!b.used) warn.push(`材料「${b.名稱}」沒有任何板用到`); });
  const item = { id: uid('item'), name, category: typeof s.分類 === 'string' ? s.分類.trim().slice(0, 20) : '', kerf, layoutMode: 'auto', manualLayout: false, collapsedPhases: [], rawMaterials: rawList, cutRequests: cuts, assemblySteps: steps, assemblyItems: parts, fasteners: fas, extraLayers: layers, nodePositions: {},
    stock: [...boards.values()].filter(b => b.used).map(b => { const sz = [...b.尺寸].sort((x, y) => x - y); return { id: b.id, name: b.名稱, w: sz[0], h: b.厚, d: sz[1], color: b.color, opacity: 0.9, qty: b.used }; }) };
  rawList.forEach(r => { r.qty = 9999; }); const plan = computeCuttingPlanAuto(item);
  rawList.forEach(r => { const res = plan.results.find(x => x.raw.id === r.id); r.qty = Math.max(1, res ? res.bins.length : 1); });
  const v = validateWorkItem(item); if (!v.ok) return { ok: false, errors: [`內部轉換失敗：${v.reason}`], warnings: warn };
  return { ok: true, item: v.item, errors: [], warnings: warn, stats: { steps: steps.length, parts: parts.length, layers: layers.length, fasteners: fas.length, cuts: cuts.length } };
}
// 工項 → 劇本
function itemToScript(item) {
  const uniq = (set, n) => { let k = n || '未命名', i = 2; while (set.has(k)) k = `${n} (${i++})`; set.add(k); return k; };
  const used = new Set(), rawName = new Map(), mats = [];
  item.rawMaterials.forEach(r => { const n = uniq(used, r.name); rawName.set(r.id, n); mats.push({ 名稱: n, 種類: '角材', 斷面: [r.w, r.h], 長: r.length }); });
  const bName = new Map(), bMat = (l) => {
    const st = (item.stock || []).find(x => x.id === l.stockId), dims = st ? [st.w, st.h, st.d] : [l.w, l.h, l.d], sorted = [...dims].sort((a, b) => a - b);
    const key = st ? `stk:${st.id}` : `lay:${String(l.name).replace(/\s*#\d+$/, '')}|${sorted.join('x')}`;
    if (!bName.has(key)) { const n = uniq(used, st ? st.name : String(l.name).replace(/\s*#\d+$/, '')); bName.set(key, n); mats.push({ 名稱: n, 種類: '板材', 尺寸: [sorted[1], sorted[2]], 厚: sorted[0] }); }
    return bName.get(key);
  };
  const toLocal = (rot) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(); m.extractBasis(X, Y, Z); return [X, Y, Z]; };
  const aligned = (v) => { const a = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)], i = a.indexOf(Math.max(...a)); return a[i] > 1 - 1e-7 ? i : -1; };
  const boxOf = (pos, rot, dims) => { const B = toLocal(rot), idx = B.map(aligned); if (idx.some(i => i < 0) || new Set(idx).size < 3) return null; const ext = [0, 0, 0]; idx.forEach((ax, k) => { ext[ax] = dims[k]; }); const o = {}; SCR_AXN.forEach((n, i) => { const lo = scrR(pos[i] - ext[i] / 2, 100); o[n] = [lo, scrR(lo + ext[i], 100)]; }); return o; };
  const deg = (rot) => rot.map(v => scrR(v * 180 / Math.PI, 1000));
  const cutOf = new Map(item.cutRequests.map(c => [c.id, c])), placed = new Map();
  const steps = item.assemblySteps.map(s => {
    const o = { 標題: s.title }; if (s.phase) o.階段 = s.phase; if (s.desc) o.說明 = s.desc;
    const ps = item.assemblyItems.filter(p => p.stepId === s.id).map(p => {
      const c = cutOf.get(p.cutReqId); placed.set(p.cutReqId, (placed.get(p.cutReqId) || 0) + 1);
      const nm = c ? (c.name || `${c.targetLength}mm 加工件`) : (p.name || '加工件'), q = { 件: nm, 材料: c ? rawName.get(c.rawId) : '' };
      const own = String(p.name || ''); if (own && own.replace(/\s*#\d+$/, '') !== nm) q.標記 = own;
      const bx = boxOf(p.pos, p.rot, [p.length, p.h, p.w]);
      if (bx) Object.assign(q, bx);
      else { const [X, , Z] = toLocal(p.rot), hz = aligned(Z), half = X.clone().multiplyScalar(p.length / 2), P = new THREE.Vector3(...p.pos);
        if (hz >= 0) { q.從 = P.clone().sub(half).toArray().map(v => scrR(v, 100)); q.到 = P.clone().add(half).toArray().map(v => scrR(v, 100)); q.寬向 = SCR_AXN[hz]; }
        else { q.中心 = p.pos.map(v => scrR(v, 100)); q.旋轉度 = deg(p.rot); q.長 = p.length; } }
      return q;
    });
    const bs = item.extraLayers.filter(l => l.stepId === s.id).map(l => {
      const q = { 件: String(l.name || '').replace(/\s*#\d+$/, '') || '板', 材料: bMat(l) }, bx = boxOf(l.pos, l.rot, [l.w, l.h, l.d]);
      if (bx) Object.assign(q, bx); else { q.中心 = l.pos.map(v => scrR(v, 100)); q.旋轉度 = deg(l.rot); q.尺寸 = [l.w, l.h, l.d]; }
      return q;
    });
    const fs = item.fasteners.filter(f => f.stepId === s.id).map(f => ({ 在: f.pos.map(v => scrR(v, 100)), 名稱: f.label || '固定點', ...(f.memo ? { 備註: f.memo } : {}) }));
    if (ps.length) o.放 = ps; if (bs.length) o.板 = bs; if (fs.length) o.釘 = fs; return o;
  });
  const spare = item.cutRequests.filter(c => c.qty > (placed.get(c.id) || 0)).map(c => ({ 件: c.name || `${c.targetLength}mm 加工件`, 材料: rawName.get(c.rawId), 長: c.targetLength, 支數: c.qty - (placed.get(c.id) || 0) }));
  return { 格式: '工項劇本 v1', 工項: item.name, ...(item.category ? { 分類: item.category } : {}), 鋸路: item.kerf, 材料: mats, 步驟: steps, ...(spare.length ? { 備用裁切: spare } : {}) };
}
// 檢查報告（給人看，也給 LLM 看）
function scriptCheckReport(item) {
  const L = ['【檢查報告】', '裁切與備料：'], plan = computeCuttingPlan(item);
  plan.results.forEach(({ raw, bins, yieldRate }) => {
    L.push(`- ${raw.name}（${raw.w}×${raw.h}，每支 ${raw.length}mm）：需要 ${bins.length} 支，備料 ${raw.qty} 支，利用率 ${yieldRate}%`);
    item.cutRequests.filter(c => c.rawId === raw.id).forEach(c => L.push(`  - ${c.name || '加工件'} ${c.targetLength}mm × ${c.qty} 支`));
  });
  (item.stock || []).forEach(st => L.push(`- 板材 ${st.name}：${stockPieces(item, st.id)} 片（原板 ${stockUsed(item, st.id)} 張）`));
  const iss = [...plan.issues, ...computeStructureIssues(item).map(x => `步驟 ${x.step + 1}「${item.assemblySteps[x.step]?.title || ''}」：${x.text}`)];
  L.push('問題（只檢查幾何與裁切，固定點與承重沒有驗證）：'); if (iss.length) iss.slice(0, 40).forEach(t => L.push(`- ${t}`)); else L.push('- 沒有發現穿插、懸空或無法裁切的料');
  if (iss.length > 40) L.push(`- …另有 ${iss.length - 40} 項`);
  return L.join('\n');
}
const SCRIPT_SPEC = `你要用「工項劇本 v1」格式描述一個木作工項（角材骨架＋板材＋固定點），我會把你的 JSON 貼進「3D 工項流程編輯器」。
規則：
1. 只輸出一個 JSON 物件（可以放在 json 程式碼區塊裡），不要用中文引號「」，數字不要帶單位，座標要直接算好寫成數字（不能寫 405+35 這類算式）。
2. 單位一律 mm。Y 軸朝上（地面 y = 0），X 向右，Z 向前。建議原點放在作品左下後角，座標都用正數。
3. 「材料」：角材寫 {"名稱","種類":"角材","斷面":[寬,高],"長":整支原料長}；板材寫 {"名稱","種類":"板材","尺寸":[長,寬],"厚":板厚}（尺寸順序不拘，擺放方向由 x/y/z 決定）。不用寫支數，系統依排料自動算。
4. 「步驟」依施工順序排列，每步寫 {"標題","階段","說明","放":[角材],"板":[板材],"釘":[固定點]}，步驟裡只有 放／板／釘 三種清單。相鄰且同一階段的步驟會被分成一組；同一階段的步驟要排在一起，而且每一步都要寫出階段名（省略＝不屬於任何階段，不會沿用上一步）。
5. 放角材用「佔據範圍」：{"件":"立柱","材料":"角材名稱","x":[起,終],"y":[起,終],"z":[起,終]}。其中兩軸的厚度必須剛好等於該材料的斷面（順序不拘），剩下那一軸就是料長（可以比斷面短，例如墊木）。料長不能超過原料長。
6. 斜料改用斷面中心線的兩端：{"件","材料","從":[x,y,z],"到":[x,y,z],"寬向":"z"}。例如牆厚 z:[0,45] 時斜撐的 z 要寫 22.5（中心），不是 0。寬向＝斷面第一個數字「寬」沿著哪一軸延伸；寬不在軸上時寫最接近的那一軸，系統會自動轉成跟料垂直（例：平放在地上的斜料要讓「高」朝上，寬向寫 x 或 z，不要寫 y）。料的兩端是方切，端點要往內縮一點，角才不會插進相鄰的料。
7. 放板材也用佔據範圍；其中一軸必須等於板厚，板面不能超過整張尺寸（可以比整張小，代表裁過）。
8. 固定點：{"在":[x,y,z],"名稱":"蚊釘"}，放在兩件相接的接合面上、被固定料的中心線位置。
9. 重複擺放（料、板、釘都可用）：
   "重複":{"次數":5,"間距":[0,0,450]} → 共 5 個，每個往 +z 再移 450。
   "均分":{"軸":"x","次數":4,"範圍":[0,1200]} → 範圍寫整排的外框（第一個的外緣到最後一個的外緣），原本寫的位置要貼著範圍的起點那一端；最後一個會貼著範圍終點，中間等距。例：立柱寫 x:[0,35] 會落在 [0,35] 到 [1165,1200]（範圍不要寫成 [0,1165]）；釘子寫在 x=17.5 會落在 17.5 到 1182.5，剛好是每支立柱中心。
10. 同名、同材料、同長度的料會自動合併成一筆裁切需求。要多裁備用料可加頂層 "備用裁切":[{"件","材料","長","支數"}]。
11. 料與料要剛好相接，不要穿插（容許 1.5mm），也不要懸空：每支料都要碰到地面，或碰到同一步或先前步驟已放的料。天花板、壁掛這類工項，請用「在地面組裝」的姿勢描述。
12. 修改時請整份重寫，保留沒有要改的部分。
13. 你從【目前工項】看到、但上面沒教的寫法照抄即可：「中心」[x,y,z]＋「旋轉度」[x,y,z]＋「長」（旋轉度單位是度，等同 three.js 的 Euler 'XYZ'；料的本地 X 是料長、Y 是斷面高、Z 是斷面寬；兩軸以上同時有角度容易算錯，新增斜料請改用 從／到）；板的「中心」＋「旋轉度」＋「尺寸」（三個數，其中一個是板厚，跟材料的 [長,寬] 不同）；「標記」是單支料的自訂名稱；固定點的「備註」。

範例：
{"格式":"工項劇本 v1","工項":"木作隔間牆立柱骨架 (1200×2400)","分類":"隔間工程","鋸路":3,
 "材料":[{"名稱":"防腐角材","種類":"角材","斷面":[45,35],"長":2424}],
 "步驟":[
  {"標題":"地槽放樣","階段":"放樣","說明":"固定地槽，確立隔間牆位置。","放":[
    {"件":"天地槽料","材料":"防腐角材","x":[0,1200],"y":[0,35],"z":[0,45]}]},
  {"標題":"立設垂直主立柱","階段":"立柱","說明":"4 支立柱平均分布並斜釘固定在地槽上。",
   "放":[{"件":"垂直立柱","材料":"防腐角材","x":[0,35],"y":[35,2365],"z":[0,45],"均分":{"軸":"x","次數":4,"範圍":[0,1200]}}],
   "釘":[{"在":[17.5,35,22.5],"名稱":"底槽斜釘","均分":{"軸":"x","次數":4,"範圍":[0,1200]}}]},
  {"標題":"封頂天槽","階段":"立柱","說明":"天槽蓋在立柱頂端。",
   "放":[{"件":"天地槽料","材料":"防腐角材","x":[0,1200],"y":[2365,2400],"z":[0,45]}],
   "釘":[{"在":[17.5,2365,22.5],"名稱":"頂槽釘","均分":{"軸":"x","次數":4,"範圍":[0,1200]}}]}]}`;
function scrCopyText(item) {
  return `${SCRIPT_SPEC}\n\n【目前工項】\n\`\`\`json\n${scrStringify(itemToScript(item))}\n\`\`\`\n\n${scriptCheckReport(item)}\n\n【我的要求】\n（請在這裡寫你要 AI 怎麼改，或要它做一個新的工項）`;
}
const scrTA = 'width:100%;min-height:230px;resize:vertical;font:12px/1.5 ui-monospace,Consolas,monospace;padding:10px;border:1px solid var(--border-strong);border-radius:10px;background:var(--bg-base);color:var(--text-primary);';
// 同步複製（在使用者按鍵當下執行最可靠）；失敗再試非同步 API
function scrCopyNow(text, ta) {
  let ok = false;
  if (ta) { ta.focus(); ta.select(); try { ok = document.execCommand('copy'); } catch {} }
  else { const t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;left:-9999px;top:0;'; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
  if (ok) return Promise.resolve(true);
  return navigator.clipboard && navigator.clipboard.writeText ? Promise.race([navigator.clipboard.writeText(text).then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 1500))]) : Promise.resolve(false);
}
function openAiCopy() {
  closeAllDropdowns(); const item = getCurrentItem(); if (!item) return;
  const text = scrCopyText(item);
  openModal({ title: '複製給 AI', confirmText: '複製', confirmClass: 'btn-primary',
    bodyHtml: `<p style="margin:0 0 8px;color:var(--text-secondary);line-height:1.6;">下面包含：給 AI 的格式說明、目前工項（劇本格式）、檢查報告。複製後貼到 ChatGPT 或 Claude，在最後一段寫你要改什麼。</p><textarea id="m-ai-copy" readonly style="${scrTA}">${esc(text)}</textarea>`,
    onConfirm: () => { const ta = document.getElementById('m-ai-copy'); scrCopyNow(text, ta).then(ok => { if (ok) { closeModal(); showToast('已複製，貼到 AI 對話框即可'); } else { ta.focus(); ta.select(); showToast('瀏覽器不讓自動複製；文字已全選，請按 Ctrl+C', 'warning'); } }); return false; } });
}
function scrPreviewHtml(res, cur) {
  const st = res.stats, it = res.item, li = (t) => `<li style="margin:2px 0;">${t}</li>`;
  const same = cur && it.name === cur.name, keep = cur ? scrKeepList(cur) : [];
  return `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#eef7f1;border:1px solid #b7dfc6;line-height:1.6;"><strong>格式正確，可以套用</strong><ul style="margin:6px 0 0;padding-left:18px;">${li(`工項「${esc(it.name)}」：${st.steps} 個步驟、${st.parts} 支料、${st.layers} 片板、${st.fasteners} 個固定點`)}${li(`裁切需求 ${st.cuts} 種；原料 ${it.rawMaterials.map(r => `${esc(r.name)} ${r.qty} 支`).join('、')}`)}${cur ? li(`目前工項「${esc(cur.name)}」：${cur.assemblySteps.length} 個步驟、${cur.assemblyItems.length} 支料、${cur.extraLayers.length} 片板`) : ''}</ul>
  ${res.warnings.length ? `<div style="margin-top:6px;color:#8a5d00;">提醒：${res.warnings.slice(0, 6).map(esc).join('；')}${res.warnings.length > 6 ? '…' : ''}</div>` : ''}
  <label style="display:flex;gap:8px;align-items:center;margin-top:8px;">套用方式<select class="input" id="m-ai-mode" style="width:auto;"><option value="replace"${same ? ' selected' : ''}>取代目前工項（可 Ctrl+Z 復原）</option><option value="new"${same ? '' : ' selected'}>建立成新工項</option></select></label>
  ${cur ? `<div style="margin-top:6px;color:var(--text-secondary);font-size:12px;">取代時${keep.length ? `會沿用目前工項的${keep.join('、')}；` : ''}排料與備料數量會依新內容重算（不會少於原本的備料）。</div>` : ''}</div>`;
}
function scrErrorsHtml(errs, warns) {
  return `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fdeeee;border:1px solid #f1b8b5;line-height:1.6;"><strong>有 ${errs.length} 個地方要修正</strong>（可以把這段複製回去給 AI 改）<ul style="margin:6px 0 0;padding-left:18px;">${errs.map(e => `<li>${esc(e)}</li>`).join('')}</ul>${warns.length ? `<div style="margin-top:6px;color:#8a5d00;">提醒：${warns.slice(0, 6).map(esc).join('；')}</div>` : ''}<button class="btn btn-sm" id="m-ai-copyerr" style="margin-top:8px;">複製錯誤清單給 AI</button></div>`;
}
let scrLastPaste = '';
function openAiPaste() {
  closeAllDropdowns(); let shownFor = null, last = null;
  openModal({ title: '貼上 AI 的結果', confirmText: '檢查', confirmClass: 'btn-primary',
    bodyHtml: `<p style="margin:0 0 8px;color:var(--text-secondary);line-height:1.6;">把 AI 回覆的整段貼進來（前後有說明文字也沒關係），按「檢查」會先預覽，再按「套用」才會改動。</p><textarea id="m-ai-paste" style="${scrTA}" placeholder='{"格式":"工項劇本 v1", ...}'></textarea><div id="m-ai-result"></div>`,
    onConfirm: () => {
      const ta = document.getElementById('m-ai-paste'), box = document.getElementById('m-ai-result'), ok = document.getElementById('modal-ok'), text = ta.value;
      if (shownFor !== null && shownFor === text && last && last.ok) return scrApply(last, document.getElementById('m-ai-mode')?.value || 'new');
      const j = scrExtractJson(text);
      last = j.ok ? scriptToItem(j.value) : { ok: false, errors: [j.reason], warnings: [] };
      if (!last.ok) { shownFor = null; box.innerHTML = scrErrorsHtml(last.errors, last.warnings); ok.textContent = '重新檢查'; const cb = document.getElementById('m-ai-copyerr'); if (cb) cb.onclick = () => { const t = `套用時發現以下錯誤，請修正後整份重新輸出：\n${last.errors.map(e => `- ${e}`).join('\n')}`; scrCopyNow(t).then(ok => showToast(ok ? '已複製錯誤清單，貼回給 AI 即可' : '複製失敗，請手動選取錯誤清單', ok ? 'success' : 'warning')); }; return false; }
      shownFor = text; box.innerHTML = scrPreviewHtml(last, getCurrentItem()); ok.textContent = '套用'; ok.disabled = true; setTimeout(() => { ok.disabled = false; }, 450); return false;
    } });
  setTimeout(() => { const ta = document.getElementById('m-ai-paste'); if (ta && scrLastPaste && !ta.value) ta.value = scrLastPaste; if (ta) ta.addEventListener('input', () => { scrLastPaste = ta.value; if (shownFor !== null && ta.value !== shownFor) { shownFor = null; document.getElementById('m-ai-result').innerHTML = ''; document.getElementById('modal-ok').textContent = '檢查'; } }); }, 30);
}
function scrKeepList(cur) {
  const k = [], n = (a) => Array.isArray(a) ? a.length : 0;
  if (n(cur.site)) k.push(`現場物件 ${n(cur.site)} 個`); if (n(cur.notes)) k.push(`註記 ${n(cur.notes)} 個`); if (n(cur.dims)) k.push(`尺寸標註 ${n(cur.dims)} 個`);
  if (n(cur.guides)) k.push(`參考線 ${n(cur.guides)} 條`); if (n(cur.drawings)) k.push(`圖面 ${n(cur.drawings)} 張`); if (cur.assemblySteps.some(s => s.cam)) k.push('步驟視角'); if (cur.fasteners.some(f => f.typeId || f.n)) k.push('固定點種類與朝向');
  if (cur.manualLayout) k.push('流程圖排版'); return k;
}
// 取代時：劇本表達不了的資料從目前工項帶過來（步驟先依標題、再依順序對應）
function scrCarryOver(cur, it) {
  const ns = it.assemblySteps, taken = new Set(), map = new Map(), cl = (o) => JSON.parse(JSON.stringify(o));
  cur.assemblySteps.forEach(s => { const t = ns.find(x => !taken.has(x.id) && x.title === s.title); if (t) { taken.add(t.id); map.set(s.id, t.id); } });
  { const freeNew = ns.filter(x => !taken.has(x.id)); cur.assemblySteps.forEach((s, i) => { if (map.has(s.id)) return; const t = freeNew.shift() || ns[Math.min(i, ns.length - 1)]; taken.add(t.id); map.set(s.id, t.id); }); }
  const ms = (id) => map.get(id) || ns[0].id;
  cur.assemblySteps.forEach(s => { const t = ns.find(x => x.id === ms(s.id)); if (s.cam && t && !t.cam) t.cam = cl(s.cam); if (s.dwg && t && !t.dwg) t.dwg = cl(s.dwg); });
  if (Array.isArray(cur.drawings) && cur.drawings.length) it.drawings = cl(cur.drawings);
  ['site', 'guides', 'fixTypes'].forEach(k => { if (Array.isArray(cur[k]) && cur[k].length) it[k] = cl(cur[k]); });
  ['notes', 'dims'].forEach(k => { if (Array.isArray(cur[k]) && cur[k].length) it[k] = cl(cur[k]).map(x => ({ ...x, stepId: ms(x.stepId) })); });
  const usedF = new Set(); it.fasteners.forEach(f => { const o = cur.fasteners.find(g => !usedF.has(g.id) && (g.typeId || g.n) && g.pos.every((v, i) => Math.abs(v - f.pos[i]) <= 0.2)); if (o) { usedF.add(o.id); if (o.typeId) f.typeId = o.typeId; if (o.n) f.n = [...o.n]; } });
  const bn = (n) => String(n || '').replace(/ \(\d+\)$/, ''), rawKey = (r) => `${bn(r.name)}|${r.w}|${r.h}|${r.length}`, oldRaw = new Map(cur.rawMaterials.map(r => [rawKey(r), r]));
  it.rawMaterials.forEach(r => { const o = oldRaw.get(rawKey(r)); if (o && o.qty > r.qty) r.qty = o.qty; });
  const cutKey = (item, c) => { const r = item.rawMaterials.find(x => x.id === c.rawId); return `${r ? rawKey(r) : ''}|${c.name}|${c.targetLength}`; }, oldCut = new Map(cur.cutRequests.map(c => [cutKey(cur, c), c]));
  it.cutRequests.forEach(c => { const o = oldCut.get(cutKey(it, c)); if (o) { c.color = o.color; if (o.cutStepId) c.cutStepId = o.cutStepId; it.assemblyItems.forEach(p => { if (p.cutReqId === c.id) p.color = o.color; }); } });
  if (Array.isArray(cur.cutSteps) && cur.cutSteps.length > 1) it.cutSteps = cl(cur.cutSteps);
  const stKey = (x) => `${bn(x.name)}|${[x.w, x.h, x.d].sort((a, b) => a - b).join('x')}`, oldSt = new Map((cur.stock || []).map(x => [stKey(x), x]));
  (it.stock || []).forEach(x => { const o = oldSt.get(stKey(x)); if (o) { if (o.qty > x.qty) x.qty = o.qty; x.color = o.color; it.extraLayers.forEach(l => { if (l.stockId === x.id) l.color = o.color; }); } });
  if (cur.manualLayout && cur.nodePositions) { const np = {}, oldIds = new Set(cur.assemblySteps.map(s => s.id)); Object.entries(cur.nodePositions).forEach(([k, v]) => { np[oldIds.has(k) ? ms(k) : k] = { ...v }; }); it.nodePositions = np; it.manualLayout = true; it.layoutMode = cur.layoutMode; }
  const ph = new Set(ns.map(s => s.phase).filter(Boolean)); it.collapsedPhases = (cur.collapsedPhases || []).filter(p => ph.has(p));
  const v = validateWorkItem(it); return v.ok ? v.item : it;
}
// 另一個分頁剛存過、這邊還沒同步（視窗開著時會延後）→ 套用前先吃進來，避免互相覆蓋
function scrFlushSync() {
  syncPending = null; const act = appState.activeItemId, mg = libMergeStored(); if (!mg || !mg.any) return false;
  if (mg.ids.has(act)) appState.selectedObjs = []; if (!appState.library.some(i => i.id === appState.activeItemId)) appState.activeItemId = appState.library[0].id; return true;
}
function scrApply(res, mode) {
  const curId = appState.activeItemId, synced = scrFlushSync();
  let it = res.item; const cur = appState.library.find(x => x.id === curId);
  if (mode === 'replace' && cur) {
    pushUndoSnapshot('套用 AI 劇本'); it = scrCarryOver(cur, it); it.id = cur.id; const idx = appState.library.findIndex(x => x.id === cur.id); appState.library[idx] = it;
    appState.activeSubStepId = it.assemblySteps[0].id; appState.selectedObjs = []; appState.hiddenObjKeys.clear(); renderAll(true);
  } else { appState.library.unshift(it); selectWorkItem(it.id); }
  saveLibraryToStorage(); scrLastPaste = '';
  const n = computeCuttingPlan(it).issues.length + computeStructureIssues(it).length;
  showToast(`已套用「${it.name}」：${res.stats.steps} 步、${res.stats.parts} 支料${n ? `；檢查發現 ${n} 個問題（檔案 → 複製給 AI 可帶回去改）` : '；檢查沒有發現問題'}${synced ? '（已先同步另一個分頁的修改）' : ''}`, n ? 'warning' : 'success');
  return true;
}
(() => {
  const menu = document.getElementById('menu-file'); if (!menu) return;
  menu.insertAdjacentHTML('beforeend', '<div class="dropdown-sep"></div><button class="btn dropdown-item" id="btn-ai-copy">複製給 AI</button><button class="btn dropdown-item" id="btn-ai-paste">貼上 AI 的結果</button>');
  document.getElementById('btn-ai-copy').onclick = openAiCopy; document.getElementById('btn-ai-paste').onclick = openAiPaste;
})();

function scrStringify(o) {
  const prim = (v) => v === null || typeof v !== 'object', flat = (v) => prim(v) || (Array.isArray(v) && v.every(prim));
  const inl = (v) => prim(v) ? JSON.stringify(v) : Array.isArray(v) ? `[${v.map(inl).join(', ')}]` : `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${inl(x)}`).join(', ')}}`;
  const ren = (v, ind) => {
    if (flat(v)) return inl(v);
    if (!Array.isArray(v) && Object.values(v).every(flat)) { const t = inl(v); if (t.length <= 200) return t; }
    const ni = ind + ' ';
    if (Array.isArray(v)) return `[\n${v.map(x => ni + ren(x, ni)).join(',\n')}\n${ind}]`;
    return `{\n${Object.entries(v).map(([k, x]) => `${ni}${JSON.stringify(k)}: ${ren(x, ni)}`).join(',\n')}\n${ind}}`;
  };
  return ren(o, '');
}

// 79) 模數橫撐：第一支不動、最後一支跟著尾端；中間依模數自動增減。照模數排會撞到最後一支時，改成緊貼在最後一支前面並排。
function mrExt(p, a) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rot[0], p.rot[1], p.rot[2])), v = [[1, 0, 0, p.length], [0, 1, 0, p.h], [0, 0, 1, p.w]]; return v.reduce((s, [x, y, z, len]) => s + Math.abs(new THREE.Vector3(x, y, z).applyQuaternion(q).getComponent(a)) * len, 0); }
function mrOwnFx(item, p) { const inv = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(p.rot[0], p.rot[1], p.rot[2])).transpose(), c = new THREE.Vector3(...p.pos), h = [p.length / 2 + 2, p.h / 2 + 2, p.w / 2 + 2], v = new THREE.Vector3(); return item.fasteners.filter(f => { v.set(...f.pos).sub(c).applyMatrix4(inv); return Math.abs(v.x) <= h[0] && Math.abs(v.y) <= h[1] && Math.abs(v.z) <= h[2]; }).map(f => f.id); }
function mrAxis(A, B) { const dv = [0, 1, 2].map(i => B.pos[i] - A.pos[i]); let a = 0; for (let i = 1; i < 3; i++) if (Math.abs(dv[i]) > Math.abs(dv[a])) a = i; return { a, D: Math.abs(dv[a]), s: dv[a] < 0 ? -1 : 1 }; }
function mrDir(A, B) { const v = new THREE.Vector3(B.pos[0] - A.pos[0], B.pos[1] - A.pos[1], B.pos[2] - A.pos[2]), D = v.length(); return { dir: D > 1e-6 ? v.divideScalar(D) : new THREE.Vector3(0, 0, 1), D }; }
function mrDot(p, dir) { return p.pos[0] * dir.x + p.pos[1] * dir.y + p.pos[2] * dir.z; }
function mrExtV(p, dir) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rot[0], p.rot[1], p.rot[2])), v = [[1, 0, 0, p.length], [0, 1, 0, p.h], [0, 0, 1, p.w]]; return v.reduce((s, [x, y, z, len]) => s + Math.abs(new THREE.Vector3(x, y, z).applyQuaternion(q).dot(dir)) * len, 0); }
function mrShift(o, dir, dl) { const r1 = v => Math.round(v * 10) / 10; o.pos = [r1(o.pos[0] + dir.x * dl), r1(o.pos[1] + dir.y * dl), r1(o.pos[2] + dir.z * dl)]; }
function mrChain(item, A, B, seeds, mine) {
  const { dir, D } = mrDir(A, B), iv = p => { const c = mrDot(p, dir), e = mrExtV(p, dir) / 2; return [c - e, c + e]; }, along = p => mrExtV(p, dir) >= p.length * 0.9 && p.length > Math.max(p.h, p.w) + 1, a0 = mrDot(A, dir);
  const same = (p, q) => { if (p.w !== q.w || p.h !== q.h) return false; const o = new THREE.Vector3(p.pos[0] - q.pos[0], p.pos[1] - q.pos[1], p.pos[2] - q.pos[2]); o.addScaledVector(dir, -o.dot(dir)); return o.length() < 1; };
  const cand = item.assemblyItems.filter(p => !(mine && mine.has(p.instanceId)) && p !== A && p !== B && along(p)); let rails = seeds ? [...seeds] : cand.filter(p => { const [l, h] = iv(p); return p.cutReqId !== A.cutReqId && l <= a0 + 1 && h >= a0 + D - 1; });
  if (seeds) for (let grew = true; grew;) { grew = false; for (const p of cand) { if (rails.includes(p)) continue; const [pl, ph] = iv(p); if (rails.some(q => { const [ql, qh] = iv(q); return same(p, q) && pl <= qh + 2 && ph >= ql - 2; })) { rails.push(p); grew = true; } } }
  return { rails, dir, e0: rails.length ? Math.min(...rails.map(p => iv(p)[0])) : 0, e1: rails.length ? Math.max(...rails.map(p => iv(p)[1])) : 0 };
}
function mrWant(D, t, M, P) { const out = []; if (!(M >= t + 1)) return out; if (P > M) { for (let b = 0; b < D - 2 && out.length < 400; b += P) { const e = Math.min(b + P, D); for (let j = 1; j < 400; j++) { const x = b + j * M; if (x >= e - 2) break; if (x <= e - t + 0.05) out.push(x); else { const y = e - t; if (y >= (out.length ? out[out.length - 1] : 0) + t - 0.05) out.push(y); break; } } } return out; } for (let k = 1; k * M < D - 2 && out.length < 400; k++) { const x = k * M; if (x <= D - t + 0.05) out.push(x); else if (D - t >= (out.length ? out[out.length - 1] : 0) + t - 0.05) out.push(D - t); } return out; }
function applyModRules(item, msgs) {
  if (!Array.isArray(item.modRules) || !item.modRules.length) return;
  const r1 = v => Math.round(v * 10) / 10; let byId = new Map(item.assemblyItems.map(p => [p.instanceId, p]));
  item.modRules = item.modRules.filter(r => byId.has(r.first) && byId.has(r.last) && r.first !== r.last);
  const occ = new Map();
  for (const r of item.modRules) {
    const A = byId.get(r.first), B = byId.get(r.last), fxById = new Map(item.fasteners.map(f => [f.id, f])); r.fx = r.fx && typeof r.fx === 'object' ? r.fx : {};
    const mine = new Set([r.first, r.last, ...(r.mids || [])]), seeds = (r.rails || []).map(id => byId.get(id)).filter(Boolean), fxMove = (p, dv) => (r.fx[p.instanceId] || []).forEach(fid => { const f = fxById.get(fid); if (f) f.pos = [0, 1, 2].map(k => r1(f.pos[k] + dv[k])); });
    if (seeds.length) { const ch = mrChain(item, A, B, seeds, mine); r.rails = ch.rails.map(p => p.instanceId); [[A, ch.e0 + (r.g0 || 0)], [B, ch.e1 - (r.g1 || 0)]].forEach(([p, to]) => { const dl = to - mrDot(p, ch.dir); if (Math.abs(dl) < 0.05) return; const old = [...p.pos]; mrShift(p, ch.dir, dl); fxMove(p, [0, 1, 2].map(k => p.pos[k] - old[k])); }); }
    const { dir, D } = mrDir(A, B), t = mrExtV(A, dir), ok = r.first + '|' + r.last, used = occ.get(ok) || [], aux = !!(r.sheetOnly || r.blockOnly), want = aux ? [] : (r.grid ? mrWantGrid(D, t, r) : mrWant(D, t, r.module, r.within)).filter(x => !used.some(u => Math.abs(u - x) < t - 0.05)); if (!aux) occ.set(ok, used.concat(want));
    r.mids = (r.mids || []).filter(id => byId.has(id) && id !== r.first && id !== r.last); r.mids.sort((x, y) => mrDot(byId.get(x), dir) - mrDot(byId.get(y), dir)); let added = 0, removed = 0;
    const cut = item.cutRequests.find(c => c.id === A.cutReqId), base = String(A.name || '橫撐').replace(/\s*(#\d+|\d+-[頭尾])$/, ''), at = x => [0, 1, 2].map(k => r1(A.pos[k] + dir.getComponent(k) * x));
    while (r.mids.length > want.length) { const id = r.mids.pop(), p = byId.get(id), dead = new Set(r.fx[id] || []); item.assemblyItems = item.assemblyItems.filter(x => x !== p); item.fasteners = item.fasteners.filter(f => !dead.has(f.id)); delete r.fx[id]; byId.delete(id); const c = item.cutRequests.find(x => x.id === p.cutReqId); if (c) c.qty = Math.max(cutPlaced(item, c.id), c.qty - 1); removed++; }
    want.forEach((x, i) => {
      const tp = at(x); let p = byId.get(r.mids[i]);
      if (!p) { p = JSON.parse(JSON.stringify(A)); p.instanceId = uid('inst'); p.pos = tp; p.name = `${base} #${item.assemblyItems.reduce((m, q) => { const g = q.cutReqId === A.cutReqId && /#(\d+)$/.exec(q.name || ''); return g ? Math.max(m, Number(g[1])) : m; }, 0) + 1}`; if (cut && cut.qty - cutPlaced(item, cut.id) <= 0) cut.qty += 1; item.assemblyItems.push(p); byId.set(p.instanceId, p); r.mids[i] = p.instanceId;
        const src = r.fx[A.instanceId] || (item.modRules.find(o => o.first === r.first && o.fx && o.fx[A.instanceId]) || { fx: {} }).fx[A.instanceId] || [];
        r.fx[p.instanceId] = src.map(fid => fxById.get(fid)).filter(Boolean).map(f => { const n = JSON.parse(JSON.stringify(f)); n.id = uid('fix'); n.pos = [0, 1, 2].map(k => r1(f.pos[k] + dir.getComponent(k) * x)); item.fasteners.push(n); return n.id; }); added++; return; }
      const dv = [0, 1, 2].map(k => tp[k] - p.pos[k]); if (Math.max(...dv.map(Math.abs)) < 0.05) return; p.pos = tp; fxMove(p, dv);
    });
    Object.keys(r.fx).forEach(k => { if (!byId.has(k)) delete r.fx[k]; }); if (r.sheet && r.grid && !r.sub) mrSheets(item, r, A, dir, D);
    if (added || removed) { const side = want.length && Math.abs(want[want.length - 1] - (D - t)) < 0.06; msgs.push(`模數橫撐（${r.grid ? (r.sub ? '每片面材內' : '面材接縫，') : ''}${r.within ? `每 ${r.within}mm 一格，格內` : ''}每 ${r.module}mm）：${added ? `新增 ${added} 支` : ''}${added && removed ? '、' : ''}${removed ? `移除 ${removed} 支` : ''}，現在共 ${want.length + 2} 支${side ? '；最後一格放不下整個模數，已貼著尾端那支並排' : ''}`); if (typeof appState !== 'undefined') appState.selectedObjs = appState.selectedObjs.filter(o => o.kind !== 'wood' || byId.has(o.id)); }
  }
  item.modRules.filter(r => r.blockOnly && r.block).forEach(r => mrBlocks(item, r, msgs));
}
// 84) 接縫補短料：橫撐維持通長，面材接縫下方在每兩支橫撐之間補一段（立面＝立柱通長、補短橫料）
function mrBlocks(item, r, msgs) {
  const r1 = v => Math.round(v * 10) / 10, byId = new Map(item.assemblyItems.map(p => [p.instanceId, p])), A = byId.get(r.first), B = byId.get(r.last); if (!A || !B) return;
  const { dir } = mrDir(A, B), t = mrExtV(A, dir), a0 = mrDot(A, dir), ids = new Set(); item.modRules.forEach(o => { if (o.first === r.first && o.last === r.last) [o.first, o.last, ...(o.mids || [])].forEach(i => ids.add(i)); });
  const cs = [...ids].map(i => byId.get(i)).filter(Boolean).map(p => mrDot(p, dir) - a0).sort((x, y) => x - y), b = r.block, want = [];
  (b.offs || []).forEach(off => { for (let i = 0; i + 1 < cs.length; i++) { const len = r1(cs[i + 1] - cs[i] - t); if (len < 20) continue; const m = (cs[i] + cs[i + 1]) / 2; want.push({ len, pos: [0, 1, 2].map(k => r1(A.pos[k] + off[k] + dir.getComponent(k) * m)) }); } });
  const cur = (r.blockIds || []).map(i => byId.get(i)); if (cur.length === want.length && cur.every((p, i) => p && Math.abs(p.length - want[i].len) < 0.06 && p.pos.every((v, k) => Math.abs(v - want[i].pos[k]) < 0.06))) return;
  const dead = new Set(r.blockIds || []), had = cur.filter(Boolean).length, cutIds = new Set(cur.filter(Boolean).map(p => p.cutReqId)); item.assemblyItems = item.assemblyItems.filter(p => !dead.has(p.instanceId));
  cutIds.forEach(cid => { const c = item.cutRequests.find(x => x.id === cid); if (c) c.qty = cutPlaced(item, cid); }); item.cutRequests = item.cutRequests.filter(c => !(cutIds.has(c.id) && c.qty <= 0));
  const stepId = item.assemblySteps.some(x => x.id === b.stepId) ? b.stepId : A.stepId;
  r.blockIds = want.map(w => { const c = cutFor(item, b.rawId, w.len, { name: '接縫短料' }).c; if (!c.name) c.name = '接縫短料'; c.qty = Math.max(c.qty, cutPlaced(item, c.id) + 1); const p = { instanceId: uid('inst'), stepId, cutReqId: c.id, name: `接縫短料 ${w.len}mm`, w: b.w, h: b.h, length: w.len, pos: w.pos, rot: [...b.rot], color: sanitizeColor(c.color, '#e09f3e') }; item.assemblyItems.push(p); return p.instanceId; });
  if (had !== want.length) msgs.push(`接縫短料：現在共 ${want.length} 段`); if (typeof appState !== 'undefined') appState.selectedObjs = appState.selectedObjs.filter(o => o.kind !== 'wood' || !dead.has(o.id));
}
function mrRuleOf(item, id) { return (item.modRules || []).find(r => r.first === id || r.last === id || (r.mids || []).includes(id)); }
function mrCreate() {
  const item = getCurrentItem(), parts = appState.selectedObjs.filter(o => o.kind === 'wood').map(o => getObjectData(item, o)).filter(Boolean);
  if (parts.length < 2) return showToast('先選同一排的橫撐（至少頭尾兩支），再設定模數', 'warning');
  if (parts.some(p => mrRuleOf(item, p.instanceId))) return showToast('選到的料裡已經有設定過模數的橫撐，請先解除再重設', 'warning');
  if (parts.some(p => p.cutReqId !== parts[0].cutReqId)) return showToast('請只選同一種橫撐（同一個加工件）', 'warning');
  let lo = parts[0], hi = parts[0], best = -1; parts.forEach(p => parts.forEach(q => { const d = Math.hypot(...[0, 1, 2].map(i => p.pos[i] - q.pos[i])); if (d > best) { best = d; lo = p; hi = q; } }));
  const dd = mrDir(lo, hi), D = dd.D, sorted = [...parts].sort((x, y) => mrDot(x, dd.dir) - mrDot(y, dd.dir)), gap = sorted.length > 2 ? Math.round(Math.abs(mrDot(sorted[1], dd.dir) - mrDot(sorted[0], dd.dir))) : 450, t = mrExtV(lo, dd.dir), axI = [dd.dir.x, dd.dir.y, dd.dir.z].findIndex(v => Math.abs(v) > 0.999), axN = axI < 0 ? '斜向' : ['X（左右）', 'Y（上下）', 'Z（前後）'][axI];
  openModal({ title: `設成模數橫撐（已選 ${parts.length} 支）`, confirmText: '建立連動',
    bodyHtml: `<p style="margin:0 0 10px;line-height:1.6;">沿 ${axN} 方向排列，頭尾相距 ${Math.round(D)}mm。之後用「拉伸」把主料拉長或縮短，中間的橫撐會照模數自動增減；最後一格放不下整個模數時，會貼著尾端那支並排。</p><div class="form-grid-3"><div class="field"><label for="m-mr-mod">模數 (mm)</label><input class="input num" id="m-mr-mod" type="number" min="${Math.ceil(t + 1)}" value="${gap}" /></div><div class="field"><label for="m-mr-first">固定不動的那一端</label><select class="input" id="m-mr-first"><option value="lo">${esc(sorted[0].name)}</option><option value="hi">${esc(sorted[sorted.length - 1].name)}</option></select></div></div><p class="row-sub" style="margin-top:8px;">另一端那支會當作「尾端橫撐」，永遠留在最後。橫撐上的固定點會跟著增減。</p>`,
    onConfirm: () => {
      const M = Number(document.getElementById('m-mr-mod').value); if (!isFinite(M) || M < t + 1) { showToast(`模數至少要 ${Math.ceil(t + 1)}mm（要比橫撐本身寬）`, 'error'); return false; }
      const flip = document.getElementById('m-mr-first').value === 'hi', ord = flip ? [...sorted].reverse() : sorted, first = ord[0], last = ord[ord.length - 1];
      pushUndoSnapshot('設定模數橫撐'); const rule = { id: uid('mr'), first: first.instanceId, last: last.instanceId, mids: ord.slice(1, -1).map(p => p.instanceId), module: M, fx: {} };
      const ch = mrChain(item, first, last, null, new Set(ord.map(p => p.instanceId))), rl = ch.rails; if (rl.length) { rule.rails = rl.map(p => p.instanceId); rule.g0 = Math.round((mrDot(first, ch.dir) - ch.e0) * 10) / 10; rule.g1 = Math.round((ch.e1 - mrDot(last, ch.dir)) * 10) / 10; }
      ord.forEach(p => { rule.fx[p.instanceId] = mrOwnFx(item, p); }); if (!Array.isArray(item.modRules)) item.modRules = []; item.modRules.push(rule);
      saveLibraryToStorage(); renderAll(false); if (!document.getElementById('toast-msg').textContent.includes('模數橫撐')) showToast(rl.length ? `已建立連動：每 ${M}mm 一支，頭尾兩支跟著 ${rl.length} 支主料的兩端` : `已建立連動：每 ${M}mm 一支（沒找到貫穿頭尾的主料，尾端那支要自己移）`);
    } });
}
{ const insp = document.getElementById('right-inspector');
  new MutationObserver(() => {
    if (insp.querySelector('#mr-box')) return; const item = getCurrentItem(); if (!item) return; const woods = appState.selectedObjs.filter(o => o.kind === 'wood'); if (!woods.length) return;
    const rule = woods.map(o => mrRuleOf(item, o.id)).find(Boolean), box = document.createElement('div'); box.id = 'mr-box'; box.className = 'field';
    if (rule) { const p = getObjectData(item, woods[0]), role = rule.first === p?.instanceId ? '起點（不動）' : rule.last === p?.instanceId ? '尾端（跟著主料）' : '中間（自動排）';
      box.innerHTML = `<label for="mr-mod">模數橫撐 · ${role}</label><div style="display:flex;gap:6px;align-items:center;"><input class="input num" id="mr-mod" type="number" min="10" value="${rule.module}" data-mr="${esc(rule.id)}" title="改模數後，中間的橫撐會立刻重排" style="flex:1;" /><span class="row-sub">mm</span><button class="btn btn-sm" id="mr-off" data-mr="${esc(rule.id)}" type="button">解除連動</button></div><button class="btn btn-sm" id="mr-add" data-mr="${esc(rule.id)}" type="button" style="width:100%;margin-top:6px;" title="同一組主料再加一組不同間距的橫撐，兩組都會跟著主料增減">＋ 再加一組模數…</button><span class="row-sub" style="margin-top:3px;">共 ${(rule.mids || []).length + 2} 支。用「拉伸」拉長主料時會自動增減。</span>`; }
    else if (woods.length >= 2 && woods.length === appState.selectedObjs.length) box.innerHTML = `<button class="btn btn-sm" id="mr-new" type="button" style="width:100%;" title="選同一排的橫撐，設成依模數自動增減">${ic('grid')}設成模數橫撐…</button>`;
    else return;
    const anchor = insp.querySelector('#insp-len')?.closest('.field') || insp.querySelector('#insp-step')?.closest('.field') || insp.querySelector('#btn-array-copy'); if (!anchor) return; if (anchor.id === 'btn-array-copy') anchor.after(box); else anchor.after(box);
  }).observe(insp, { childList: true, subtree: true });
  insp.addEventListener('click', (e) => { if (e.target.closest('#mr-new')) return mrCreate(); const ad = e.target.closest('#mr-add'); if (ad) return mrAddModule(ad.dataset.mr); const off = e.target.closest('#mr-off'); if (!off) return; const item = getCurrentItem(); pushUndoSnapshot('解除模數橫撐'); item.modRules = (item.modRules || []).filter(r => r.id !== off.dataset.mr); saveLibraryToStorage(); renderAll(false); showToast('已解除連動，橫撐留在原位，之後不會自動增減'); });
  insp.addEventListener('change', (e) => { if (e.target.id !== 'mr-mod') return; e.stopPropagation(); const item = getCurrentItem(), rule = (item.modRules || []).find(r => r.id === e.target.dataset.mr); if (!rule) return; const A = getObjectData(item, { kind: 'wood', id: rule.first }), B = getObjectData(item, { kind: 'wood', id: rule.last }), t = mrExtV(A, mrDir(A, B).dir), M = Number(e.target.value); if (!isFinite(M) || M < t + 1) { e.target.value = rule.module; return showToast(`模數至少要 ${Math.ceil(t + 1)}mm`, 'warning'); } pushUndoSnapshot(`模數改為 ${M}mm`); rule.module = M; if (rule.grid && !rule.sub) item.modRules.forEach(o => { if (o.grid && o.first === rule.first && o.last === rule.last) o.grid.P = M; }); saveLibraryToStorage(); renderAll(false); }, true);
}

// 80) 同一組主料再加一組模數；用參數直接產生骨架
function mrAddModule(ruleId) {
  const item = getCurrentItem(), base = (item.modRules || []).find(r => r.id === ruleId); if (!base) return; const A = getObjectData(item, { kind: 'wood', id: base.first }), B = getObjectData(item, { kind: 'wood', id: base.last }); if (!A || !B) return; const t = mrExtV(A, mrDir(A, B).dir);
  openModal({ title: '再加一組模數', confirmText: '加入',
    bodyHtml: `<p style="margin:0 0 10px;line-height:1.6;">和原本那組共用同樣的主料與頭尾兩支。兩組的位置剛好重疊或互相干涉時，只留先設的那一支，不會重複放。</p><div class="field"><label for="m-mr2">第二組模數 (mm)</label><input class="input num" id="m-mr2" type="number" min="${Math.ceil(t + 1)}" value="600" /></div><div class="field" style="margin-top:10px;"><label for="m-mr2w">從哪裡開始算</label><select class="input" id="m-mr2w"><option value="">從起點一路連續算</option>${[...new Set(item.modRules.filter(r => r.first === base.first && r.last === base.last && !r.within).map(r => r.module))].map(P => `<option value="${P}">每一格（${P}mm）都從格子起點重新算</option>`).join('')}</select></div>`,
    onConfirm: () => { const M = Number(document.getElementById('m-mr2').value); if (!isFinite(M) || M < t + 1) { showToast(`模數至少要 ${Math.ceil(t + 1)}mm`, 'error'); return false; } const P = Number(document.getElementById('m-mr2w').value) || 0; if (P && M >= P) { showToast(`格內模數要比一格 ${P}mm 小`, 'error'); return false; } if (item.modRules.some(r => r.first === base.first && r.last === base.last && r.module === M && (r.within || 0) === P)) { showToast(`已經有 ${M}mm 這一組了`, 'warning'); return false; }
      pushUndoSnapshot(`再加一組模數 ${M}mm`); item.modRules.push({ id: uid('mr'), first: base.first, last: base.last, mids: [], module: M, ...(P ? { within: P } : {}), fx: {}, ...(base.rails ? { rails: [...base.rails], g0: base.g0, g1: base.g1 } : {}) }); saveLibraryToStorage(); renderAll(false); } });
}
// 83) 產生器以「面」為對象：先在面上算好，再一次轉到實際方向。水平面、立面、斜面共用同一套
const PL_HTML = (px) => `<div class="form-grid-3" style="margin-top:10px;"><div class="field"><label for="${px}-pl">作用的面</label><select class="input" id="${px}-pl"><option value="0">水平面（天花板、地板）</option><option value="90">立面（牆）</option><option value="x">斜面（自己填角度）</option></select></div><div class="field"><label for="${px}-tilt">面的傾斜角 (度)</label><input class="input num" id="${px}-tilt" type="number" min="0" max="180" value="0" title="0 是水平，90 是直立" /></div><div class="field"><label for="${px}-yaw">水平轉向 (度)</label><input class="input num" id="${px}-yaw" type="number" min="-360" max="360" value="0" title="整個面繞垂直軸轉幾度" /></div></div><div class="form-grid-3" style="margin-top:10px;"><div class="field"><label for="${px}-spin">主料走向</label><select class="input" id="${px}-spin"><option value="90">左右向／橫向（立面：上下檻）</option><option value="0">前後向／順著坡度（立面：直立）</option></select></div><div class="field"><label for="${px}-roll">角材擺法</label><select class="input" id="${px}-roll"><option value="0">寬面貼面材</option><option value="1">窄面貼面材</option></select></div><div class="field"><label for="${px}-dt">基準面（封板面）</label><select class="input" id="${px}-dt" title="所有桿件在基準面齊平。總長超過一支料要加補強料時：只有一面是基準面，補強料放在另一面；兩面都是基準面，或背面靠著牆、地板，補強料夾在中間，兩面都齊平"><option value="">自動：貼牆、貼地時夾在中間，其他放背面</option><option value="1">一面，補強料放背面</option><option value="2">兩面，補強料夾在中間</option></select><small class="row-sub" id="${px}-dthint" hidden style="color:#b45309;font-weight:600;margin-top:4px;">隔間牆兩面都要封板，請選「兩面」</small></div></div><p class="row-sub" style="margin-top:6px;line-height:1.6;">水平面選「左右向」時，總長是左右的寬，總寬是前後的深。</p>`;
function plBind(px) { const s = document.getElementById(px + '-pl'), t = document.getElementById(px + '-tilt'); s.addEventListener('change', () => { if (s.value !== 'x') t.value = s.value; document.getElementById(px + '-spin').value = s.value === 'x' ? '0' : '90'; }); t.addEventListener('input', () => { s.value = t.value === '0' ? '0' : t.value === '90' ? '90' : 'x'; }); plSync(px); }
function plRead(px) { const n = id => Number(document.getElementById(px + id).value) || 0; return { tilt: n('-tilt'), yaw: n('-yaw'), spin: n('-spin'), roll: document.getElementById(px + '-roll').value === '1' }; }
function frameBuild(o) {
  const item = getCurrentItem(), ra = item.rawMaterials.find(r => r.id === o.ra), rb = item.rawMaterials.find(r => r.id === o.rb), st = o.st ? (item.stock || []).find(x => x.id === o.st) || frameNewStock(o.st) : null, bad = m => { showToast(m, 'error'); return false; }; if (!ra || !rb || (o.st && !st)) return bad('找不到選的原料或面材');
  const pl = o.plane || { tilt: 0, yaw: 0, spin: 0, roll: false }, roll = !!pl.roll, L = Math.round(o.L), W = Math.round(o.W), r1 = v => Math.round(v * 10) / 10, H = Math.PI / 2, rad = d => d * Math.PI / 180;
  const eA = roll ? ra.h : ra.w, nA = roll ? ra.w : ra.h, tB = roll ? rb.h : rb.w, nB = roll ? rb.w : rb.h, top = Math.max(nA, nB), gap = st ? o.gap : 0;
  if (!isFinite(pl.tilt) || pl.tilt < 0 || pl.tilt > 180) return bad('傾斜角請填 0 到 180 度'); if (!isFinite(L) || L < 2 * tB + 10) return bad(`總長太短，至少要 ${2 * tB + 10}mm`); if (!isFinite(W) || W < 2 * eA + 10) return bad('總寬太小，放不下兩支主料和橫撐');
  let P = 0, sw = W, mods = []; if (st) { const big = Math.max(st.w, st.d), small = Math.min(st.w, st.d); P = o.dir === 'long' ? big : small; sw = o.dir === 'long' ? small : big; if (!isFinite(gap) || gap < 0 || gap > 50) return bad('縫隙請填 0 到 50mm'); if (o.sub && (o.sub < tB + 1 || o.sub >= P)) return bad(`面材內的模數要介於 ${Math.ceil(tB + 1)} 和 ${P}mm 之間`); }
  else { mods = [...new Set(String(o.mods).split(/[,，、\s]+/).filter(Boolean).map(Number))]; if (!mods.length || mods.some(m => !isFinite(m) || m < tB + 1)) return bad(`模數要是數字，而且至少 ${Math.ceil(tB + 1)}mm（要比橫撐本身寬）`); if (mods.length > 4) return bad('模數最多填 4 組'); if (o.sub && (o.sub < tB + 1 || o.sub >= mods[0])) return bad(`格內模數要介於 ${Math.ceil(tB + 1)} 和 ${mods[0]}mm 之間（要比一格小）`); }
  const blockMode = !!st && o.joint === 'block', jx = []; if (st) for (let k = 1; k * (sw + gap) - gap / 2 + eA / 2 <= W - eA - 10 && k < 40; k++) jx.push(-W / 2 + k * (sw + gap) - gap / 2); const rs = railSplit([-W / 2 + eA / 2, ...(blockMode ? [] : jx), W / 2 - eA / 2], eA, rb.length, blockMode ? jx : []), xs = rs.xs, scols = jx.concat([0]).map((_, c) => ({ sx0: -W / 2 + c * (sw + gap), sx1: Math.min(W / 2, -W / 2 + c * (sw + gap) + sw) }));
  const cols = xs.slice(1).map((x1, c) => ({ x0: xs[c], x1, rl: r1(x1 - xs[c] - eA), si: Math.max(0, scols.findIndex(k => (xs[c] + x1) / 2 <= k.sx1 + gap)) })); cols.forEach(c => { const k = scols[c.si] || scols[0]; c.sx0 = k.sx0; c.sx1 = k.sx1; }); if (cols.some(c => c.rl < 10)) return bad('有一格太窄，放不下橫撐，請調整總寬');
  // 面的方向：先定主料走向，再傾斜，最後水平轉向。面上的座標：x＝橫跨主料、y＝面的法線、z＝順著主料
  const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rad(pl.yaw), 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(pl.tilt), 0, 0))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rad(pl.spin), 0)));
  const toW = p => { const v = new THREE.Vector3(p[0], p[1], p[2]).applyQuaternion(Q); return [v.x, v.y, v.z]; }, rotOf = (ey, rl) => { const q = Q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ey, 0))); if (rl) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(H, 0, 0))); const e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return [e.x, e.y, e.z]; };
  const fg = uid('fg'), nU0 = getHistory(item.id).undo.length; pushUndoSnapshot(st ? '依面材排骨架' : '用參數產生骨架'); const delN = o.dup === 'replace' && o._del ? (() => { const d = o._del, Wd = new Set(d.w), Ld = new Set(d.l), Fd = new Set(d.f), Rd = new Set(d.r), n = { w: item.assemblyItems.filter(q => Wd.has(q.instanceId)).length, l: item.extraLayers.filter(l => Ld.has(l.id)).length }; item.assemblyItems = item.assemblyItems.filter(q => !Wd.has(q.instanceId)); item.extraLayers = item.extraLayers.filter(l => !Ld.has(l.id)); item.fasteners = item.fasteners.filter(f => !Fd.has(f.id)); if (Array.isArray(item.modRules)) item.modRules = item.modRules.filter(r => !Rd.has(r.id)); appState.selectedObjs = appState.selectedObjs.filter(x => !Wd.has(x.id) && !Ld.has(x.id) && !Fd.has(x.id)); try { reconcileSupply(item); } catch {} return n; })() : null; if (st?._new) { delete st._new; if (!Array.isArray(item.stock)) item.stock = []; item.stock.push(st); } const sid = item.assemblySteps.some(x => x.id === appState.activeSubStepId) ? appState.activeSubStepId : item.assemblySteps[0].id, made = [], fxs = [];
  const mk = (raw, len, name, lp, ey) => { const c = cutFor(item, raw.id, len, { name }).c; if (!c.name) c.name = name; c.qty = Math.max(c.qty, cutPlaced(item, c.id) + 1); const p = { instanceId: uid('inst'), stepId: sid, cutReqId: c.id, name: `${name} ${len}mm`, w: raw.w, h: raw.h, length: len, pos: toW(lp), rot: rotOf(ey, roll), color: sanitizeColor(c.color, '#e09f3e'), fg }; item.assemblyItems.push(p); made.push(p); return p; };
  let spN = 0, spMiss = 0; const spTwo = pl.two ?? (pl.at ? ['back', 'front', 'left', 'right', 'floor'].includes(pl.at) : new THREE.Vector3(0, 1, 0).applyQuaternion(Q).y > 0.7), spAt = [], e = L / 2 - tB / 2, nUp = new THREE.Vector3(0, 1, 0).applyQuaternion(Q), midZ = c => { const sh = o.stag && c.si % 2 ? (P + gap) / 2 : 0, G = q => ({ P, gap, shift: q, g0: tB / 2 }), w = !st ? [...mods.flatMap(M => mrWant(2 * e, tB, M)), ...(o.sub ? mrWant(2 * e, tB, o.sub, mods[0]) : [])] : (blockMode ? (o.stag && scols.length > 1 ? [0, (P + gap) / 2] : [0]) : [sh]).flatMap(q => [...mrWantGrid(2 * e, tB, { grid: G(q), module: P }), ...(o.sub ? mrWantGrid(2 * e, tB, { grid: G(q), module: o.sub, sub: true }) : [])]); return [-e, e, ...w.map(x => x - e)]; };
  const things = L > ra.length ? cols.map(c => midZ(c).map(z => ({ t: 'wood', pos: toW([(c.x0 + c.x1) / 2, top - nB / 2, z]), rot: rotOf(0, false), s: [c.rl, nB, tB] }))) : [], rails = xs.map((x, i) => { if (L <= ra.length) return mk(ra, L, '主料', [x, top - nA / 2, 0], H); const rot = rotOf(H, roll), A = spAxes(rot), k = Math.abs(A[1].dot(nUp)) > Math.abs(A[2].dot(nUp)) ? 1 : 2, r = partAdd(item, ra, L, toW([x, top - nA / 2, 0]), rot, { name: '主料', stepId: sid, flip: i % 2 === 1, avoid: spAt[i - 1], things: [...(o._site || []), ...(things[i - 1] || []), ...(things[i] || []), ...xs.filter((_, k) => Math.abs(k - i) === 1).map(x2 => ({ t: 'wood', pos: toW([x2, top - nA / 2, 0]), rot: rotOf(H, roll), s: [L, ra.h, ra.w] })), ...(blockMode ? jx.map(x2 => ({ t: 'wood', pos: toW([x2, top - nA / 2, 0]), rot: rotOf(H, roll), s: [L, ra.h, ra.w] })) : [])], face: { k, s: A[k].dot(nUp) > 0 ? 1 : -1, two: spTwo } }); r.all.forEach(q => { q.fg = fg; }); made.push(...r.all); spAt.push(r.at); spN += r.sp.length; spMiss += r.miss; return r.main[0]; }), rules = []; if (!Array.isArray(item.modRules)) item.modRules = [];
  cols.forEach((c, ci) => { const xm = (c.x0 + c.x1) / 2, first = mk(rb, c.rl, '橫撐', [xm, top - nB / 2, -e], 0), last = mk(rb, c.rl, '橫撐', [xm, top - nB / 2, e], 0); first.name = `橫撐 ${ci + 1}-頭`; last.name = `橫撐 ${ci + 1}-尾`;
    const fxOf = z => (o.fx ? [xm - c.rl / 2, xm + c.rl / 2].map(x => { const f = { id: uid('fix'), stepId: sid, pos: toW([x, top, z]), label: '固定點', fg }; item.fasteners.push(f); fxs.push(f); return f.id; }) : []);
    const common = { first: first.instanceId, last: last.instanceId, rails: [rails[ci].instanceId, rails[ci + 1].instanceId], g0: tB / 2, g1: tB / 2 }, fx = { [first.instanceId]: fxOf(-e), [last.instanceId]: fxOf(e) };
    const shOf = (sc) => ({ stockId: st.id, name: st.name, w: sc.sx1 - sc.sx0, h: st.h, off: toW([(sc.sx0 + sc.sx1) / 2 - xm, st.h / 2 + nB / 2, 0]).map(r1), rot: rotOf(0, false), color: sanitizeColor(st.color, '#e2e8f0'), opacity: st.opacity ?? 0.9, stepId: sid });
    if (blockMode) { const g = sh => ({ P, gap, shift: sh, g0: tB / 2 }), half = (P + gap) / 2, shifts = o.stag && scols.length > 1 ? [0, half] : [0];
      shifts.forEach((sh, i) => { rules.push({ id: uid('mr'), ...common, mids: [], module: P, grid: g(sh), fx: i ? {} : fx }); if (o.sub) rules.push({ id: uid('mr'), ...common, mids: [], module: o.sub, sub: true, grid: g(sh), fx: {} }); });
      if (!ci) scols.forEach((sc, si) => rules.push({ id: uid('mr'), ...common, mids: [], module: P, sheetOnly: true, grid: g(o.stag && si % 2 ? half : 0), fx: {}, sheet: shOf(sc), layerIds: [], sig: '' }));
      const jc = jx.filter(x => x > c.x0 + eA / 2 + 1 && x < c.x1 - eA / 2 - 1); if (jc.length) rules.push({ id: uid('mr'), ...common, mids: [], module: P, blockOnly: true, fx: {}, block: { rawId: ra.id, w: ra.w, h: ra.h, rot: rotOf(H, roll), offs: jc.map(x => toW([x - xm, nB / 2 - nA / 2, 0]).map(r1)), stepId: sid }, blockIds: [] }); }
    else if (st) { const grid = { P, gap, shift: o.stag && c.si % 2 ? (P + gap) / 2 : 0, g0: tB / 2 };
      rules.push({ id: uid('mr'), ...common, mids: [], module: P, grid: { ...grid }, fx, ...(cols.findIndex(k => k.si === c.si) !== ci ? {} : { sheet: { stockId: st.id, name: st.name, w: c.sx1 - c.sx0, h: st.h, off: toW([(c.sx0 + c.sx1) / 2 - xm, st.h / 2 + nB / 2, 0]).map(r1), rot: rotOf(0, false), color: sanitizeColor(st.color, '#e2e8f0'), opacity: st.opacity ?? 0.9, stepId: sid }, layerIds: [], sig: '' }) });
      if (o.sub) rules.push({ id: uid('mr'), ...common, mids: [], module: o.sub, sub: true, grid: { ...grid }, fx: {} }); }
    else { mods.forEach((M, i) => rules.push({ id: uid('mr'), ...common, mids: [], module: M, fx: i ? {} : fx })); if (o.sub) rules.push({ id: uid('mr'), ...common, mids: [], module: o.sub, within: mods[0], fx: {} }); } });
  // 擺到現有東西旁邊、最低點落在地面
  const ext = (p, k) => mrExtV(p, new THREE.Vector3(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0)) / 2, old = item.assemblyItems.filter(p => !made.includes(p)), oldL = new Set(item.extraLayers.map(l => l.id));
  const dx = old.length ? Math.max(...old.map(p => p.pos[0] + ext(p, 0))) + 300 - Math.min(...made.map(p => p.pos[0] - ext(p, 0))) : 0, dy = -Math.min(...made.map(p => p.pos[1] - ext(p, 1)));
  const bxOf = p => ({ min: [0, 1, 2].map(k => p.pos[k] - ext(p, k)), max: [0, 1, 2].map(k => p.pos[k] + ext(p, k)) }), RB = roomBox(item), bs = made.map(bxOf), BB = { min: [0, 1, 2].map(k => Math.min(...bs.map(b => b.min[k]))), max: [0, 1, 2].map(k => Math.max(...bs.map(b => b.max[k]))) };
  const mv = o._mv ? [...o._mv] : RB ? framePlace(RB, pl, BB, old.map(bxOf).concat(item.extraLayers.map(l => objExtent(item, { kind: 'layer', id: l.id })).filter(Boolean)), st ? st.h : 0) : [dx, dy, 0]; // 有房間就照選的那一面放，不放到牆外
  if (!o._mv && st && pl.at !== 'ceil' && nUp.y < -0.7) mv[1] += st.h; let ceilDrop = o._mv ? o._ceilDrop || 0 : 0; if (!o._mv && RB && pl.at === 'ceil') { const tm = Math.max(...made.filter(p => !p.spOff).map(p => bxOf(p).max[1])) + mv[1], lim = RB.y0 + RB.h; if (tm > lim + 0.5) { ceilDrop = r1(tm - lim); mv[1] -= ceilDrop; } }
  made.concat(fxs).forEach(q => { q.pos = q.pos.map((v, k) => r1(v + mv[k])); });
  const back = () => { const h = getHistory(item.id), e = h.undo[h.undo.length - 1]; if (!e) return; const b = JSON.parse(e.data); Object.keys(item).forEach(k => delete item[k]); Object.assign(item, b); if (h.undo.length > nU0) { h.undo.pop(); h.redo = e.prevRedo || []; } updateUndoButtons(); };
  if (!o.dup) { const vol = b => [0, 1, 2].reduce((t, k) => t * Math.max(0, b.max[k] - b.min[k]), 1), nb = made.filter(p => !p.spOff).map(bxOf), dupOld = old.filter(q => { const b = bxOf(q), v = vol(b); return nb.some(a => [0, 1, 2].reduce((t, k) => t * Math.max(0, Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k])), 1) > 0.5 * Math.min(v, vol(a))); });
    if (dupOld.length) { const fgs = new Set(dupOld.map(q => q.fg).filter(Boolean)), U = { min: [0, 1, 2].map(k => Math.min(...nb.map(b => b.min[k])) - 100), max: [0, 1, 2].map(k => Math.max(...nb.map(b => b.max[k])) + 100) }, inU = b => [0, 1, 2].every(k => b.max[k] > U.min[k] && b.min[k] < U.max[k]), Wd = new Set(dupOld.map(q => q.instanceId)), Ld = new Set(), Fd = new Set();
      old.forEach(q => { if (q.fg && fgs.has(q.fg) && inU(bxOf(q))) Wd.add(q.instanceId); });
      const wb = old.filter(q => Wd.has(q.instanceId) && !q.spOff).map(bxOf); old.forEach(q => { if (!q.spOff || Wd.has(q.instanceId)) return; const o0 = spNow(q) || q.spOff, c = q.pos.map((v, k) => v - o0[k]); if (wb.some(b => [0, 1, 2].every(k => c[k] > b.min[k] - 2 && c[k] < b.max[k] + 2))) Wd.add(q.instanceId); });
      const Rr = (item.modRules || []).filter(r => [r.first, r.last, ...(r.rails || [])].some(id => Wd.has(id))); Rr.forEach(r => { [...(r.mids || []), ...(r.blockIds || [])].forEach(id => Wd.add(id)); (r.layerIds || []).forEach(id => Ld.add(id)); Object.values(r.fx || {}).forEach(a => (Array.isArray(a) ? a : []).forEach(id => Fd.add(id))); });
      item.fasteners.forEach(f => { if (f.fg && fgs.has(f.fg) && inU({ min: f.pos, max: f.pos })) Fd.add(f.id); });
      const nw = item.assemblyItems.filter(q => Wd.has(q.instanceId)).length, nl = item.extraLayers.filter(l => Ld.has(l.id)).length, d = { w: [...Wd], l: [...Ld], f: [...Fd], r: Rr.map(r => r.id), nw, nl, msg: `這個位置已經有一套骨架（${nw} 支料${nl ? `、${nl} 片板` : ''}）。再產生一次會疊成兩套，料、板材、步驟 1 備料都會變兩倍。` };
      back(); o._ask = d; if (typeof fgDupAsk === 'function') fgDupAsk(o, d); else showToast(d.msg, 'warning'); return false; } }
  if (typeof fbBeamAsk === 'function' && fbBeamAsk(o, made.filter(p => !p.spOff).map(bxOf), RB, back, top, st ? st.h : 0)) return false;
  const SB0 = (item.site || []).filter(x => !x.hide).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), clashN = made.filter(p => { const b = bxOf(p); return SB0.some(w => [0, 1, 2].every(k => Math.min(b.max[k], w.max[k]) - Math.max(b.min[k], w.min[k]) > 0.5)); }).length;
  if (!spTwo && !o._re && made.some(p => p.spOff)) { const SL = (item.site || []).filter(x => !x.hide).map(x => ({ x, min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), ovl = (b, w) => [0, 1, 2].every(k => Math.min(b.max[k], w.max[k]) - Math.max(b.min[k], w.min[k]) > 0.5), mb = made.filter(p => !p.spOff).map(bxOf), keep = SL.filter(w => !mb.some(b => ovl(b, w))), why = new Set();
    made.filter(p => p.spOff).forEach(p => { const b = bxOf(p); if (b.min[1] < -0.5) why.add('地面'); keep.forEach(w => { if (ovl(b, w)) why.add(String(w.x.name || '現場物件').replace(/^房間・/, '')); }); });
    if (why.size) { back(); const _site = keep.map(w => ({ t: 'rc', name: w.x.name, pos: w.x.pos.map((v, k) => v - mv[k]), rot: [0, 0, 0], s: [...w.x.size] })).concat([{ t: 'rc', name: '地面', ground: true, pos: [-mv[0], -500 - mv[1], -mv[2]], rot: [0, 0, 0], s: [400000, 1000, 400000] }]); return frameBuild({ ...o, _site, _why: [...why], _mv: [...mv], _ceilDrop: ceilDrop, _re: 1 }); } }
  if (spTwo) made.forEach(p => { p.two = 1; });
  rules.forEach(r => { r.fg = fg; }); item.modRules.push(...rules); const more = (spAt.length ? `；總長超過一支料，已自動續接（${spN} 支補強料，${spTwo ? '夾在同一個厚度裡，兩面都齊平' : (() => { const sp = made.filter(p => p.spOff), up = sp.filter(p => Math.abs(new THREE.Vector3(...p.spOff).normalize().dot(nUp)) > 0.7).length, inn = sp.length - up; const wy = (o._why || []).map(n => `「${n}」`).join('、') || '旁邊的東西'; return !inn ? '放在封板面的背面' : up ? `${up} 支放在封板面的背面；${inn} 支因為背面碰到${wy}，改夾在同一個厚度裡` : `因為背面碰到${wy}，都夾在同一個厚度裡`; })()}${spMiss ? `；有 ${spMiss} 處接縫旁邊沒有空間，只對接` : ''}${spAt.every((a, i) => !i || !a.some(x => spAt[i - 1].some(y => Math.abs(x - y) < 100))) ? '，接縫錯開' : ''}）` : '') + (rs.add ? `；寬度超過一支料，中間加了 ${rs.add} 支主料` : '');
  saveLibraryToStorage(); const oldIds = new Set(old.map(p => p.instanceId)), SN = (item.site || []).filter(x => !x.hide).map(x => ({ n: String(x.name || '現場物件').replace(/^房間・/, ''), beam: /樑|梁/.test(x.name || ''), min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })), hitOf = b => SN.filter(w => [0, 1, 2].every(k => Math.min(b.max[k], w.max[k]) - Math.max(b.min[k], w.min[k]) > 0.5)), clash = [];
  item.assemblyItems.forEach(p => { if (oldIds.has(p.instanceId)) return; const h = hitOf(bxOf(p)); if (h.length) clash.push({ kind: 'wood', id: p.instanceId, c: p.spOff ? '補強料' : (String(p.name || '料').split(/[\s#]/)[0] || '料'), h }); });
  item.extraLayers.forEach(l => { if (oldL.has(l.id)) return; const e = objExtent(item, { kind: 'layer', id: l.id }), h = e ? hitOf(e) : []; if (h.length) clash.push({ kind: 'layer', id: l.id, c: '板', h }); });
  if (clash.length) appState.selectedObjs = clash.map(x => ({ kind: x.kind, id: x.id })); renderAll(false); const say = []; if (ceilDrop) say.push(`天花完成面設太高，骨架會插進樓板，已往下移 ${ceilDrop}mm。`);
  if (clash.length) { const nW = clash.filter(x => x.kind === 'wood').length, nL = clash.length - nW, cs = [...new Set(clash.map(x => x.c))].sort((a, b) => ((['主料', '橫撐', '補強料'].indexOf(a) + 1) || (a === '板' ? 99 : 50)) - ((['主料', '橫撐', '補強料'].indexOf(b) + 1) || (b === '板' ? 99 : 50))), objs = [...new Set(clash.flatMap(x => x.h.map(w => w.n)))], bm = SN.filter(w => w.beam && clash.some(x => x.h.includes(w))).sort((a, b) => a.min[1] - b.min[1])[0], y0 = RB ? RB.y0 : 0, lim = bm && (pl.at === 'ceil' || nUp.y < -0.7) ? Math.floor(bm.min[1] - y0 - top - (st ? st.h : 0)) : null;
    say.push(`有 ${[nW ? `${nW} 支料` : '', nL ? `${nL} 片板` : ''].filter(Boolean).join('、')}穿進${objs.map(n => `「${n}」`).join('、')}：${cs.map(c => `${c} ${clash.filter(x => x.c === c).length}`).join('、')}（已選取，可以直接刪掉或移開）。${lim !== null ? `${bm.n}底 ${Math.round(bm.min[1] - y0)}，完成面要低於 ${lim} 才不會碰到樑。` : '請調整位置或尺寸。'}`); }
  const gapMax = pl.at === 'ceil' || pl.at === 'floor' || Math.abs(nUp.y) > 0.7 ? Math.max(0, ...cols.map(c => { const z = midZ(c).sort((a, b) => a - b); return Math.max(0, ...z.slice(1).map((v, i) => v - z[i] - tB)); })) : 0;
  if (gapMax > 450.05) say.push(`副骨淨距 ${Math.round(gapMax)}mm，超過 450mm，板中間沒有支撐會下垂。${st ? `建議「每片面材內再分」填 ${r1((P + gap) / Math.ceil((P + gap) / 366.4 - 1e-6))}。` : '建議把模數改小，或填「每一格內再分」。'}`);
  if (say.length) setTimeout(() => showToast(say.join(''), 'warning'), 2600);
  const twoTip = !spTwo && pl.two === undefined && !pl.at && Math.abs(nUp.y) < 0.3 && made.some(p => p.spOff && Math.abs(new THREE.Vector3(...p.spOff).normalize().dot(nUp)) > 0.7) ? '；如果兩面都要封板，按 Ctrl+Z 後把基準面改成「兩面」再產生' : '', dupSay = delN ? `；已取代舊的那套（刪掉 ${delN.w} 支料${delN.l ? `、${delN.l} 片板` : ''}）` : '';
  showToast((st ? `已依面材排好骨架：主料 ${rails.length} 支、${scols.length} 排面材，接縫都有角材支撐` : `已產生骨架：主料 ${rails.length} 支，橫撐依模數 ${mods.join('、')}mm 排好，已帶連動`) + more + twoTip + dupSay);
}
function fgOpen() {
  const item = getCurrentItem(); if (!item) return; if (!item.rawMaterials.length) return showToast('先到步驟 1 加一種角材原料，才能產生骨架', 'warning'); if (!item.assemblySteps.length) return showToast('先新增一個子步驟，產生的料要放進去', 'warning');
  const opts = item.rawMaterials.map(r => `<option value="${esc(r.id)}">${esc(r.name)}（${r.h}×${r.w}，長 ${r.length}）</option>`).join('');
  openModal({ title: '用參數產生骨架', confirmText: '產生',
    bodyHtml: `${roomFillHtml('m-fg')}<div class="form-grid-3"><div class="field"><label for="m-fg-l">總長 (mm)</label><input class="input num" id="m-fg-l" type="number" min="100" value="1830" /></div><div class="field"><label for="m-fg-w">總寬 (mm)</label><input class="input num" id="m-fg-w" type="number" min="60" value="915" /></div><div class="field"><label for="m-fg-m">模數 (mm)</label><input class="input" id="m-fg-m" value="450" title="可填多組，用逗號分開，例如 450,600" /></div></div><div class="form-grid-3" style="margin-top:10px;"><div class="field"><label for="m-fg-ra">主料原料</label><select class="input" id="m-fg-ra">${opts}</select></div><div class="field"><label for="m-fg-rb">橫撐原料</label><select class="input" id="m-fg-rb">${opts}</select></div><div class="field"><label for="m-fg-fx">接點固定點</label><select class="input" id="m-fg-fx"><option value="1">每個接點打一個</option><option value="0">不打</option></select></div></div><div class="field" style="margin-top:10px;"><label for="m-fg-sub">每一格內再分 (mm，可不填)</label><input class="input num" id="m-fg-sub" type="number" min="0" placeholder="例如模數填 1830、這裡填 360：每 1830 一格，格內每 360 一支" /></div>${PL_HTML('m-fg')}<p class="row-sub" style="margin-top:10px;line-height:1.6;">總長是順著主料的方向，總寬是橫跨主料的方向；立面時總寬就是牆高。模數可填多組（例如 450,600）。產生後帶著模數連動。</p>`,
    onConfirm: () => frameBuild({ L: Number(document.getElementById('m-fg-l').value), W: Number(document.getElementById('m-fg-w').value), mods: document.getElementById('m-fg-m').value, ra: document.getElementById('m-fg-ra').value, rb: document.getElementById('m-fg-rb').value, fx: document.getElementById('m-fg-fx').value === '1', sub: Number(document.getElementById('m-fg-sub').value) || 0, plane: plRead('m-fg') }) });
  plBind('m-fg');
}
function sfOpen() {
  const item = getCurrentItem(); if (!item) return; if (!item.rawMaterials.length) return showToast('先到步驟 1 加一種角材原料，才能產生骨架', 'warning'); if (!item.assemblySteps.length) return showToast('先新增一個子步驟，產生的料要放進去', 'warning');
  const stock = [...(item.stock || []).filter(x => x.w > 0 && x.d > 0 && x.h > 0), ...appState.commonLayers.filter(cl => cl.w > 0 && cl.d > 0 && cl.h > 0 && cl.h <= 30 && !(item.stock || []).some(x => stockSame(x, cl))).map(cl => ({ ...cl, id: 'cl:' + cl.id }))]; if (!stock.length) return showToast('先在步驟 1 的板材備料加一種面材（例如 915×1830 矽酸鈣板），再用面材排骨架', 'warning');
  const opts = item.rawMaterials.map(r => `<option value="${esc(r.id)}">${esc(r.name)}（${r.h}×${r.w}，長 ${r.length}）</option>`).join(''), sopts = [...stock].sort((p, q) => q.w * q.d - p.w * p.d).map(x => `<option value="${esc(x.id)}" data-big="${Math.max(x.w, x.d)}" data-small="${Math.min(x.w, x.d)}" data-h="${x.h}">${esc(x.name)}（${Math.min(x.w, x.d)}×${Math.max(x.w, x.d)}×${x.h}）</option>`).join('');
  openModal({ title: '依面材排骨架', confirmText: '產生',
    bodyHtml: `<p style="margin:0 0 10px;line-height:1.6;">先定邊界，面材鋪滿，再讓每片面材的四邊都落在角材上。水平面、立面、斜面都適用。</p>${roomFillHtml('m-sf')}<div class="form-grid-3"><div class="field"><label for="m-sf-l">邊界總長 (mm)</label><input class="input num" id="m-sf-l" type="number" min="100" value="2400" /></div><div class="field"><label for="m-sf-w">邊界總寬 (mm)</label><input class="input num" id="m-sf-w" type="number" min="60" value="1830" /></div><div class="field"><label for="m-sf-sub">每片面材內再分 (mm)</label><input class="input num" id="m-sf-sub" type="number" min="0" placeholder="可不填，例如 360" /></div></div><div class="form-grid-3" style="margin-top:10px;"><div class="field"><label for="m-sf-st">面材</label><select class="input" id="m-sf-st">${sopts}</select></div><div class="field"><label for="m-sf-dir">面材方向</label><select class="input" id="m-sf-dir"><option value="long">長邊順著主料（總長方向）</option><option value="cross">長邊橫跨主料</option></select></div><div class="field"><label for="m-sf-lay">相鄰兩排的接縫</label><select class="input" id="m-sf-lay"><option value="0">對齊</option><option value="1">錯開半片</option></select></div></div><div class="form-grid-3" style="margin-top:10px;"><div class="field"><label for="m-sf-gap">面材之間的縫隙 (mm)</label><input class="input num" id="m-sf-gap" type="number" min="0" step="0.5" value="2" title="要批土油漆的面材通常留縫。填 0 就是密接" /></div><div class="field"><label for="m-sf-ra">主料原料</label><select class="input" id="m-sf-ra">${opts}</select></div><div class="field"><label for="m-sf-rb">橫撐原料</label><select class="input" id="m-sf-rb">${opts}</select></div></div><div class="field" style="margin-top:10px;"><label for="m-sf-joint">寬度方向的接縫怎麼支撐</label><select class="input" id="m-sf-joint"><option value="rail">加一支通長主料，橫撐在兩側斷開</option><option value="block">橫撐通長，接縫下方補短料（立面：立柱通長、補短橫料）</option></select></div><div class="field" style="margin-top:10px;"><label for="m-sf-fx">接點固定點</label><select class="input" id="m-sf-fx"><option value="1">每個接點打一個</option><option value="0">不打</option></select></div>${PL_HTML('m-sf')}<p class="row-sub" style="margin-top:10px;line-height:1.6;">總長是順著主料的方向，總寬是橫跨主料的方向；立面時總寬就是牆高。寬度超過一片面材時，接縫的支撐方式可以在上面選。</p>`,
    onConfirm: () => frameBuild({ L: Number(document.getElementById('m-sf-l').value), W: Number(document.getElementById('m-sf-w').value), sub: Number(document.getElementById('m-sf-sub').value) || 0, gap: Number(document.getElementById('m-sf-gap').value), st: document.getElementById('m-sf-st').value, joint: document.getElementById('m-sf-joint').value, dir: document.getElementById('m-sf-dir').value, stag: document.getElementById('m-sf-lay').value === '1', ra: document.getElementById('m-sf-ra').value, rb: document.getElementById('m-sf-rb').value, fx: document.getElementById('m-sf-fx').value === '1', plane: plRead('m-sf') }) });
  plBind('m-sf');
}
{ const sb = document.querySelector('[data-pal="stretch"]'); if (sb) sb.insertAdjacentHTML('afterend', `<button type="button" data-pal="frame" data-tip="用參數產生骨架：填總長、總寬、模數，一次產生主料、橫撐和固定點，並帶著模數連動" aria-label="用參數產生骨架">${palIc('<path d="M5 4v16M19 4v16M5 6h14M5 12h14M5 18h14"/>')}</button>`);
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="frame"]')) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return showToast('請先到「施工子步驟」再產生骨架', 'warning'); fgOpen(); }); }

// 82) 依面材排骨架：橫撐落在每片面材的接縫上（從邊界起算），格內再照模數補；面材跟著鋪滿
function mrGridLines(D, t, g) { const out = []; for (let k = 0; k < 400; k++) { const x = -g.g0 + (g.shift || 0) + k * (g.P + (g.gap || 0)) - (g.gap || 0) / 2; if (x >= D - 2) break; if (x >= t - 0.05) out.push(x); } return out; }
function mrWantGrid(D, t, r) {
  const g = r.grid, out = [], lines = mrGridLines(D, t, g), last = () => (out.length ? out[out.length - 1] : 0); if (!(g.P > t)) return out;
  if (!r.sub) { for (const x of lines) { if (x <= D - t + 0.05) out.push(x); else { if (D - t >= last() + t - 0.05) out.push(D - t); break; } } return out; }
  const M = r.module, st = [-g.g0, ...lines.map(x => x + (g.gap || 0) / 2)]; if (!(M >= t + 1)) return out;
  st.forEach((b, i) => { const e = i + 1 < st.length ? lines[i] : D; for (let j = 1; j < 400 && out.length < 400; j++) { const x = b + j * M; if (x < t - 0.05) continue; if (x >= e - 2) break; if (x <= e - t + 0.05) out.push(x); else { if (e - t >= Math.max(last(), b) + t - 0.05) out.push(e - t); break; } } });
  return out;
}
function mrSheets(item, r, A, dir, D) {
  const g = r.grid, sh = r.sheet, gap = g.gap || 0, pitch = g.P + gap, r1 = v => Math.round(v * 10) / 10, Lf = D + g.g0 + (r.g1 || 0), st = [0]; for (let k = 0; k < 400; k++) { const u = (g.shift || 0) + k * pitch; if (u >= Lf - 1) break; if (u > gap + 1) st.push(u); }
  const pcs = st.map((u0, i) => [u0, Math.min(i + 1 < st.length ? st[i + 1] - gap : Lf, Lf)]).filter(([u0, u1]) => u1 - u0 >= 1), off = Array.isArray(sh.off) ? sh.off : Number.isFinite(sh.x) ? [sh.x - A.pos[0], (Number(sh.y) || 0) - A.pos[1], 0] : [0, 0, 0];
  const sig = pcs.map(q => q.map(r1).join('-')).join(',') + '@' + [0, 1, 2].map(k => r1(A.pos[k])).join('/'), have = new Set(item.extraLayers.map(l => l.id)); if (r.sig === sig && (r.layerIds || []).length === pcs.length && r.layerIds.every(id => have.has(id))) return;
  const dead = new Set(r.layerIds || []); item.extraLayers = item.extraLayers.filter(l => !dead.has(l.id)); const stepId = item.assemblySteps.some(x => x.id === sh.stepId) ? sh.stepId : A.stepId;
  r.layerIds = pcs.map(([u0, u1], i) => { const id = uid('layer'), m = (u0 + u1) / 2 - g.g0, pos = [0, 1, 2].map(k => r1(A.pos[k] + off[k] + dir.getComponent(k) * m)); item.extraLayers.push({ id, stepId, name: `${sh.name} #${i + 1}`, w: r1(sh.w), h: sh.h, d: r1(u1 - u0), pos, rot: Array.isArray(sh.rot) ? [...sh.rot] : [0, 0, 0], color: sh.color, opacity: sh.opacity, ...(sh.stockId ? { stockId: sh.stockId } : {}) }); return id; }); r.sig = sig;
}
{ const fb = document.querySelector('[data-pal="frame"]'); if (fb) fb.insertAdjacentHTML('afterend', `<button type="button" data-pal="sheetframe" data-tip="依面材排骨架：定邊界、選面材，面材鋪滿，每片面材的邊緣都落在角材上，還能在每片內再照模數補橫撐" aria-label="依面材排骨架">${palIc('<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>')}</button>`);
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-pal="sheetframe"]')) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return showToast('請先到「施工子步驟」再產生骨架', 'warning'); sfOpen(); }); }

function animate() {
  requestAnimationFrame(animate);
  if (appState.viewMode === 'overview') {
    if (targetTransform) {
      viewTransform.x += (targetTransform.x - viewTransform.x) * 0.12;
      viewTransform.y += (targetTransform.y - viewTransform.y) * 0.12;
      viewTransform.scale += (targetTransform.scale - viewTransform.scale) * 0.12;
      applyStageTransform();
      if (Math.abs(targetTransform.x - viewTransform.x) < 0.5 && Math.abs(targetTransform.y - viewTransform.y) < 0.5 && Math.abs(targetTransform.scale - viewTransform.scale) < 0.002) {
        viewTransform.x = targetTransform.x; viewTransform.y = targetTransform.y; viewTransform.scale = targetTransform.scale; applyStageTransform(); targetTransform = null;
      }
    }
    renderBigCanvasCards();
  } else { editOrbit.update(); editRenderer.render(editScene, editCamera); }
}

/* ── 90. 版面：左側欄分「放料／物件」兩頁，子步驟卡片的操作收進「⋯」 ── */
var s3Tab = 'put', s3DescOpen = false;
const dotsIc = '<svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="4.5" cy="10" r="1.6"/><circle cx="10" cy="10" r="1.6"/><circle cx="15.5" cy="10" r="1.6"/></svg>';
/* 從按鈕打開選單：鍵盤按的就把焦點移進去 */
var ctxBack = null;
function menuFrom(btn, e, items, title, side) { const r = btn.getBoundingClientRect(); if (side) showCtxMenu(r.right + 8, r.top, items, title); else showCtxMenu(r.left, r.bottom + 4, items, title); ctxBack = btn; if (e && e.detail === 0) ctxMenu.querySelector('.ctx-item:not(:disabled)')?.focus(); }
/* 選單用方向鍵移動；關掉時把焦點還給原本的按鈕 */
ctxMenu.addEventListener('keydown', (e) => { const l = [...ctxMenu.querySelectorAll('.ctx-item:not(:disabled)')], i = l.indexOf(document.activeElement), n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key]; if (n === undefined || !l.length) return; e.preventDefault(); e.stopPropagation(); l[(n + l.length) % l.length].focus(); });
{ const _close = closeCtxMenu; closeCtxMenu = function () { const inside = ctxMenu.contains(document.activeElement), b = ctxBack; _close(); ctxBack = null; if (inside) { if (b?.isConnected) b.focus(); else document.activeElement?.blur?.(); } }; }
function s3ObjCount(item) { const n = item.assemblySteps.findIndex(s => s.id === appState.activeSubStepId), ids = new Set(item.assemblySteps.slice(0, Math.max(0, n) + 1).map(s => s.id)); return [item.assemblyItems, item.extraLayers, item.fasteners].reduce((k, l) => k + l.filter(o => ids.has(o.stepId)).length, 0); }
function sidebarStep3Html(item) {
  const sub = item.assemblySteps.find(s => s.id === appState.activeSubStepId) || item.assemblySteps[0], no = item.assemblySteps.indexOf(sub) + 1, fx = item.fasteners.filter(f => f.stepId === sub.id).length, on = s3Tab === 'obj';
  const sw = (c, d) => `<span class="s3-sw" style="background:${sanitizeColor(c, d)}"></span>`;
  const cuts = item.cutRequests.map(c => { const r = item.rawMaterials.find(x => x.id === c.rawId), rem = c.qty - item.assemblyItems.filter(i => i.cutReqId === c.id).length, lbl = c.name ? `${c.name} · ${c.targetLength}mm` : `加工件 · ${c.targetLength}mm`;
    return `<div class="row-card"><div class="row-info"><div class="s3-nm">${sw(c.color, '#e09f3e')}<strong class="num">${esc(lbl)}</strong></div>${rawTag(item, c) ? `<span class="row-sub raw-tag">原料：${esc(rawTag(item, c))}</span>` : ''}<span class="row-sub num">${r ? `${r.h}×${r.w}mm · ` : ''}剩 ${rem}/${c.qty} 支</span></div><button class="btn btn-sm" ${rem <= 0 ? 'title="已用完。按下會多放一支，並同步補上步驟 2 的支數與步驟 1 的備料"' : ''} data-action="spawn-part" data-id="${esc(c.id)}">${rem <= 0 ? '補一支' : '放入'}</button></div>`; }).join('');
  const boards = [...appState.commonLayers, ...(item.stock || []).filter(x => x.w > 0 && x.h > 0 && x.d > 0 && !appState.commonLayers.some(cl => stockSame(x, cl))).map(x => ({ ...x, id: 'stk:' + x.id, _stk: 1 }))].map(cl => `<div class="row-card"><div class="row-info"><div class="s3-nm">${sw(cl.color, '#a78bfa')}<strong>${esc(cl.name)}</strong></div><span class="row-sub num">${cl.w}×${cl.d}×${cl.h}mm${stockHint(item, cl)}</span></div><div class="s3-ops"><button class="btn btn-sm" data-action="spawn-common-layer" data-id="${esc(cl.id)}">放入</button>${cl._stk ? '' : `<button class="btn btn-sm btn-ghost s3-dots" data-s3="layer-menu" data-id="${esc(cl.id)}" aria-haspopup="menu" aria-label="${esc(cl.name)}的更多操作">${dotsIc}</button>`}</div></div>`).join('');
  return `<div class="card-box s3-head"><div class="s3-ttl"><strong>3-${no} ${esc(sub.title)}</strong><button class="btn btn-sm btn-ghost" data-action="edit-sub-meta" aria-label="編輯步驟內容" title="編輯步驟內容">${ic('edit')}</button></div>${sub.phase ? `<span class="phase-pill s3-phase">階段：${esc(sub.phase)}</span>` : ''}<button type="button" class="s3-desc${s3DescOpen ? ' open' : ''}" data-s3="desc" aria-expanded="${s3DescOpen}" title="${s3DescOpen ? '收成一行' : '點一下看完整說明'}">${esc(sub.desc || '無工法說明')}</button></div>
<div class="s3-tabs" role="tablist" aria-label="左側欄"><button type="button" role="tab" id="s3-tab-put" data-s3="tab-put" aria-controls="s3-put" aria-selected="${!on}" tabindex="${on ? -1 : 0}">放料</button><button type="button" role="tab" id="s3-tab-obj" data-s3="tab-obj" aria-controls="s3-obj" aria-selected="${on}" tabindex="${on ? 0 : -1}">物件 <span class="num">${s3ObjCount(item)}</span>${appState.hiddenObjKeys.size ? '（有隱藏）' : ''}</button></div>
<div id="s3-put" role="tabpanel" aria-labelledby="s3-tab-put" ${on ? 'hidden' : ''}><button class="btn btn-primary s3-free" data-s3="free">${ic('plus')}放一支角材</button>
<div class="card-box"><div class="card-title">已裁好的料（與步驟 2 同步）</div><div class="item-list">${cuts || '<div class="row-sub">還沒有裁好的料。按上面的「放一支角材」，裁切計畫會自動補上</div>'}</div></div>
<div class="card-box"><div class="card-title"><span>板材與構件</span><button class="btn btn-sm" data-action="open-custom-layer">${ic('plus')}自訂</button></div><div class="item-list">${boards || '<div class="row-sub">還沒有板材或構件。按「自訂」新增一種</div>'}</div></div></div>
<div id="s3-obj" role="tabpanel" aria-labelledby="s3-tab-obj" ${on ? '' : 'hidden'}><div class="card-box"><div class="card-title"><span>到這一步為止的物件</span>${appState.hiddenObjKeys.size ? `<button class="btn btn-sm" data-action="unhide-all">全部顯示</button>` : ''}</div><div class="item-list" id="step3-obj-list">${buildObjectListHtml(item)}</div></div>
<div class="card-box"><div class="card-title"><span>本步固定點 (<span class="num">${fx}</span>)</span>${fx ? '<button class="btn btn-sm btn-danger" data-action="clear-sub-fasteners">清空本步</button>' : ''}</div><div class="row-sub">${fx ? '點畫面上的固定點可以選取、刪除。' : '用工具列的「固定點」，點在料的表面就能標出釘或鎖的位置。'}</div></div></div>`;
}
function s3SetTab(t, focus) {
  s3Tab = t; const sb = document.getElementById('sidebar'), on = t === 'obj'; if (!sb.querySelector('.s3-tabs')) return;
  for (const [k, v] of [['put', !on], ['obj', on]]) { const b = sb.querySelector('#s3-tab-' + k); b.setAttribute('aria-selected', String(v)); b.tabIndex = v ? 0 : -1; sb.querySelector('#s3-' + k).hidden = !v; if (v && focus) b.focus(); }
  sb.scrollTop = 0;
}
document.getElementById('sidebar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-s3]'); if (!b) return; const a = b.dataset.s3;
  if (a === 'tab-put' || a === 'tab-obj') s3SetTab(a.slice(4));
  else if (a === 'desc') { s3DescOpen = !s3DescOpen; b.classList.toggle('open', s3DescOpen); b.setAttribute('aria-expanded', String(s3DescOpen)); b.title = s3DescOpen ? '收成一行' : '點一下看完整說明'; }
  else if (a === 'free') { if (innerWidth <= 760 || PHONE_MQ.matches) document.getElementById('sidebar').classList.add('collapsed'); if (!palFlyOpen) palette.querySelector('[data-pal="free"]').click(); else palFly.querySelector('#pal-len')?.focus(); }
  else if (a === 'layer-menu') { const cl = appState.commonLayers.find(x => x.id === b.dataset.id); if (cl) menuFrom(b, e, [{ label: '從清單移除', danger: true, run: () => { appState.commonLayers = appState.commonLayers.filter(x => x.id !== cl.id); saveCommonLayers(); renderSidebar(); showToast(`已從清單移除「${cl.name}」，已經放進 3D 的不受影響`); } }], cl.name); }
});
document.getElementById('sidebar').addEventListener('keydown', (e) => { if (e.target.getAttribute?.('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation(); s3SetTab(s3Tab === 'put' ? 'obj' : 'put', true); } });
/* 子步驟卡片：只列不是 0 的數量；編輯、前後移、刪除都在「⋯」（和右鍵選單同一份） */
function subChipMeta(item, id) { const n = l => l.filter(o => o.stepId === id).length; return [['加工件', n(item.assemblyItems)], ['構件', n(item.extraLayers)], ['固定點', n(item.fasteners)]].filter(x => x[1]).map(x => x.join(' ')).join(' · ') || '還沒放料'; }
function subMenuItems(item, sub) {
  const i = item.assemblySteps.indexOf(sub), n = item.assemblySteps.length;
  return [{ label: '編輯步驟內容…', kbd: '雙擊', run: () => openSubStepModal(sub, false) }, n > 1 ? { label: '往前移', disabled: i === 0, run: () => moveSubStep(sub.id, -1) } : null, n > 1 ? { label: '往後移', disabled: i === n - 1, run: () => moveSubStep(sub.id, 1) } : null, '-', { label: n > 1 ? '刪除這個步驟' : '刪除（至少要留一步）', danger: true, disabled: n <= 1, run: () => deleteSubStep(sub.id) }];
}
/* ── 91. 工具列：圖示加文字，依「放料／調整／標註」分組，少用的收進「更多」 ── */
(function () {
  const q = s => palette.querySelector(s), grip = q('.bar-grip');
  const lb = (b, t) => { b.insertAdjacentHTML('beforeend', `<span class="pal-lb">${t}</span>`); return b; };
  const hd = t => { const s = document.createElement('span'); s.className = 'pal-h'; s.textContent = t; return s; };
  const mk = (k, t, tip, inner) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.palMenu = k; b.dataset.tip = tip; b.setAttribute('aria-label', tip.split('：')[0]); b.setAttribute('aria-haspopup', 'menu'); b.innerHTML = palIc(inner); return lb(b, t); };
  const P = k => q(`[data-pal="${k}"]`), T = k => q(`[data-ptool="${k}"]`), R = k => q(`[data-rel="${k}"]`);
  P('free').querySelector('svg').innerHTML = '<path d="M3 13.5h11v4.5H3z"/><path d="M3 13.5l3-3h11l-3 3M17 10.5V15l-3 3"/><path d="M19.5 3v6M16.5 6h6"/>';
  /* 收起來的工具：按鈕本身留在工具列裡（原本的點擊處理都認按鈕），只是不顯示，從選單去按它 */
  const store = document.createElement('span'); store.id = 'pal-store'; store.hidden = true;
  const MENUS = { frame: [['用參數產生骨架…', P('frame')], ['依面材排骨架…', P('sheetframe')]], more: [['鋪滿板材', P('tile')], ['參考線', P('guide')], ['拆步驟', P('split')], ['順序畫筆', T('paint'), 'O']] };
  const bFrame = mk('frame', '自動骨架', '自動骨架：用總長、總寬、模數產生，或依面材的大小排', '<path d="M4 4h16v16H4zM9.3 4v16M14.7 4v16"/>'), bMore = mk('more', '更多', '更多工具：鋪滿板材、參考線、拆步驟、順序畫筆', '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>');
  const seq = [lb(P('select'), '選取'), lb(T('rotate'), '旋轉'), hd('放料'), lb(P('free'), '放角材'), lb(P('sketch'), '畫骨架'), lb(P('wall'), '貼牆放'), lb(R('between'), '中間補'), bFrame, lb(P('site'), '現場'), hd('調整'), lb(P('copy'), '複製'), lb(P('array'), '陣列'), lb(P('stretch'), '拉伸'), lb(R('attach'), '貼齊'), hd('標註'), lb(T('fastener'), '固定點'), lb(T('dim'), '尺寸'), lb(T('note'), '備忘'), bMore];
  Object.values(MENUS).flat().forEach(m => store.append(m[1]));
  palette.replaceChildren(...[grip, ...seq, store].filter(Boolean));
  palette.addEventListener('click', (e) => { const b = e.target.closest('[data-pal-menu]'); if (!b) return; const k = b.dataset.palMenu, side = palette.parentElement?.dataset?.dock;
    const sheet = k === 'more' && phoneBar, items = (sheet ? PH_MORE : MENUS[k]).map(m => typeof m === 'string' ? m : ({ label: m[0], kbd: m[2], checked: m[1].classList.contains('toggled'), run: () => (m[1] === T('paint') && m[1].classList.contains('toggled') ? P('select') : m[1]).click() }));
    menuFrom(b, e, items, sheet ? '更多工具' : '', side !== 'top' && side !== 'bottom');
    if (sheet) { ctxMenu.classList.add('ctx-sheet'); ctxMenu.querySelectorAll('.ctx-sep').forEach((el, i) => { el.className = 'ctx-head'; el.textContent = PH_HEADS[i] || ''; }); } });
  /* 收起來的工具正在用時，「更多」也要亮著 */
  let phoneBar = false; const tip0 = bMore.dataset.tip, PH_HEADS = ['放料', '調整', '標註'];
  const PH_MORE = ['-', ['畫骨架', P('sketch')], ['中間補', R('between')], ['現場', P('site')], ['鋪滿板材', P('tile')], '-', ['旋轉', T('rotate')], ['陣列', P('array')], ['拉伸', P('stretch')], ['貼齊', R('attach')], ['拆步驟', P('split')], ['順序畫筆', T('paint'), 'O'], '-', ['固定點', T('fastener')], ['尺寸', T('dim')], ['備忘', T('note')], ['參考線', P('guide')]].filter(m => typeof m === 'string' || m[1]);
  const sync = () => bMore.classList.toggle('toggled', (phoneBar ? PH_MORE : MENUS.more).some(m => typeof m !== 'string' && m[1].classList.contains('toggled')));
  new MutationObserver(sync).observe(store, { attributes: true, attributeFilter: ['class'], subtree: true }); sync();
  /* 直式手機：少用的工具搬進 store（按鈕本身還在工具列裡，點擊處理照舊認得），原位置留一個記號，離開直式時搬回去 */
  { const _s = showCtxMenu; showCtxMenu = function (...a) { ctxMenu.classList.remove('ctx-sheet'); return _s(...a); }; }
  const SLIM = [T('rotate'), P('sketch'), R('between'), P('site'), P('array'), P('stretch'), R('attach'), T('fastener'), T('dim'), T('note')].filter(Boolean), marks = new Map(SLIM.map(el => { const c = document.createComment('pal'); el.before(c); return [el, c]; }));
  const slim = () => { const c = document.body.classList, on = c.contains('phone-ui') && !c.contains('land-ui'); if (on === phoneBar) return; phoneBar = on; palette.classList.toggle('pal-slim', on); SLIM.forEach(el => { if (on) store.append(el); else marks.get(el).after(el); }); bMore.dataset.tip = on ? '更多工具：畫骨架、中間補、旋轉、陣列、拉伸、固定點、尺寸、備忘…' : tip0; sync(); if (ctxMenu.classList.contains('ctx-sheet') && ctxMenu.classList.contains('open')) closeCtxMenu(); palette._onPlace?.(); };
  new MutationObserver(slim).observe(document.body, { attributes: true, attributeFilter: ['class'] }); slim();
  palette._onPlace?.();
})();
/* 改按別的工具就結束貼牆放料／鋪滿（原本貼牆放料只有再按一次或按 Esc 才會結束，其他工具看起來按了沒反應） */
document.addEventListener('click', (e) => { const b = e.target.closest?.('#add-palette [data-pal],#add-palette [data-rel],#add-palette [data-ptool]'); if (!b) return; if (wl && !['wall', 'guide'].includes(b.dataset.pal)) wlEnd(); if (tl && b.dataset.rel) tlEnd(); }, true);
/* ── 94. 同樣粗細的原料不只一種時，標出是哪一種（只有一種就不顯示，畫面照舊） ── */
function rawTag(item, c) {
  const i = c ? item.rawMaterials.findIndex(x => x.id === c.rawId) : -1, r = item.rawMaterials[i]; if (!r) return '';
  const twin = item.rawMaterials.filter(x => x.id !== r.id && x.w === r.w && x.h === r.h && item.cutRequests.some(k => k.rawId === x.id)); if (!twin.length) return '';
  return twin.some(x => x.name.trim() === r.name.trim()) ? `${r.name}（步驟 1 第 ${i + 1} 種）` : r.name;
}
const partRawTag = (item, p) => rawTag(item, item.cutRequests.find(c => c.id === p.cutReqId));
/* ── 95. 手機與矮畫面：側欄和屬性面板不互相蓋住；正在輸入的欄位留在看得到的地方 ── */
{ const sb = document.getElementById('sidebar'), hide = () => { if ((innerWidth <= 760 || PHONE_MQ.matches) && !multiOn) sb.classList.add('collapsed'); };
  sb.addEventListener('click', (e) => { const b = e.target.closest('[data-action]'); if (!b) return; const a = b.dataset.action; if (a === 'spawn-part' || a === 'spawn-common-layer' || (a === 'pick-obj' && !e.shiftKey)) hide(); });
  sb.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('obj-row') && !e.shiftKey) hide(); });
  const insp = document.getElementById('right-inspector'), vv = window.visualViewport;
  const field = () => { const a = document.activeElement; return a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && a.closest('#right-inspector,.as-sheet') ? a : null; };
  const keep = () => { const a = field(); if (a) requestAnimationFrame(() => a.scrollIntoView({ block: 'center' })); };
  /* 螢幕鍵盤只縮小可視範圍、不會觸發矮畫面的樣式，所以自己算鍵盤佔多高 */
  const kb = () => { const gap = vv && vv.scale < 1.05 ? innerHeight - vv.height - vv.offsetTop : 0, on = gap > 120 && !!field(), st = document.documentElement.style; if (on) { st.setProperty('--kb', Math.round(gap) + 'px'); st.setProperty('--vt', Math.round(vv.offsetTop) + 'px'); } if (document.body.classList.contains('kb-open') !== on) { document.body.classList.toggle('kb-open', on); if (on) keep(); } };
  vv?.addEventListener('resize', () => { kb(); if (document.body.classList.contains('kb-open')) keep(); }); vv?.addEventListener('scroll', kb); window.addEventListener('resize', () => { if (innerHeight <= 560 || matchMedia('(pointer:coarse)').matches) keep(); }); document.addEventListener('focusin', kb); document.addEventListener('focusout', () => setTimeout(kb, 0));
}

/* ── 99. 全形數字：注音全形打的「３０」「１２００＋３３」直接當半形用（限數字欄位，名稱不動） ── */
const halfNum = (s) => s.replace(/[０-９＋－＊／（）．，＝]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[−–—]/g, '-').replace(/。/g, '.').replace(/　/g, ' ');
const isHalfField = (el) => !!el && el.tagName === 'INPUT' && (el.dataset.numField === '1' || el.inputMode === 'decimal' || el.id === 'm-fg-m');
function halfFix(el) { const v = halfNum(el.value); if (v === el.value) return false; const a = el.selectionStart, b = el.selectionEnd; el.value = v; try { el.setSelectionRange(a, b); } catch {} fieldStepped = el; return true; } // 字數不變，游標留在原位；fieldStepped 讓離開欄位時一定會套用
window.addEventListener('input', (e) => { if (!e.isComposing && isHalfField(e.target)) halfFix(e.target); }, true); // 選字途中不能改內容，等選完（compositionend）
window.addEventListener('compositionend', (e) => { const el = e.target; if (isHalfField(el) && halfFix(el)) el.dispatchEvent(new Event('input', { bubbles: true })); }, true);

/* ── 100. 直式手機：寬度留給畫布。工具列橫放在畫布下面、左右滑；視角列浮在畫布左下角；工項庫蓋在畫布上而不是把它推窄 ── */
{ const sync = () => { const on = PHONE_MQ.matches, land = LAND_MQ.matches, c = document.body.classList; if (c.contains('phone-ui') === on && c.contains('land-ui') === land && sync.ran) return; sync.ran = true; c.toggle('phone-ui', on); c.toggle('land-ui', land); barApplyAll(); if (on) document.getElementById('library-drawer').classList.add('collapsed'); window.dispatchEvent(new Event('resize')); };
  sync(); PHONE_MQ.addEventListener('change', sync); LAND_MQ.addEventListener('change', sync);
  const lib = document.getElementById('library-drawer');
  document.getElementById('lib-list').addEventListener('click', (e) => { if ((innerWidth <= 760 || PHONE_MQ.matches) && e.target.closest('.lib-card') && !e.target.closest('button,input,select')) lib.classList.add('collapsed'); });
}

/* ── 102. 手指操作的容錯：放開才算點、滑動不算點；複製／拉伸／貼牆先預覽再確定；多選開關；復原按鈕；畫骨架兩指縮放；圖面校正放大鏡。滑鼠流程不變 ── */
var touchUI = false, multiOn = false, selCyc = null;
const CV = editRenderer.domElement, ptN = (n) => Math.round(n * 10) / 10;
{ let last = ''; const on = () => { if (touchUI) return; touchUI = true; document.body.classList.add('touch-ui'); modeSync(); };
  if (matchMedia('(pointer:coarse)').matches) on();
  window.addEventListener('pointerdown', (e) => { last = e.pointerType; if (last === 'touch') on(); }, true);
  var byTouch = () => touchUI && last !== 'mouse';
}
/* 點：手指放開、沒滑超過 10px、沒有第二根手指，才算一次點擊；在這之前畫面不會跟著轉 */
{ const ids = new Set(); let tap = null;
  window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; if (e.isPrimary) ids.clear(); ids.add(e.pointerId); if (ids.size > 1) { if (tap) tap.bad = true; return; } tap = e.target === CV && !(tl && tl.drag) ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), bad: false } : null; }, true);
  window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || !tap || tap.bad || e.pointerId !== tap.id) return; if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) <= (transformControls.dragging ? 4 : 10)) e.stopPropagation(); else tap.bad = true; }, true);
  window.addEventListener('contextmenu', () => { if (tap) tap.bad = true; }, true);
  const up = (e) => { if (e.pointerType !== 'touch') return; ids.delete(e.pointerId); const t = tap; if (!t || t.id !== e.pointerId) return; tap = null; if (t.bad || e.type === 'pointercancel' || performance.now() - t.t > 900) return;
    const ev = { clientX: t.x, clientY: t.y, pointerType: 'touch', shiftKey: multiOn || !!appState.splitMode, target: CV, buttons: 0, button: 0, preventDefault() {}, stopPropagation() {} }; setTimeout(() => touchTap(ev), 0); };
  window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
}
function touchTap(e) {
  if (appState.viewMode !== 'edit' || appState.editStep !== 3) return; editScene.updateMatrixWorld(true);
  if (cp) { if (cp.stage === 'move') return cpTouchMove(e); if (!cpPick(e)) return showToast('這附近沒有料。點在要複製的料上', 'warning'); cp.touch = true; return tbSync(); }
  if (st) { if (st.stage === 'drag') return stTouchMove(e, st.a < 0); /* 方向選好後，點畫面只改長短，不會跳到別的方向 */ if (!stPick(e)) return showToast('這附近沒有料。點在要拉長或縮短的料上', 'warning'); stAuto(); return tbSync(); }
  if (wl) { cpRay(e); const ev = { ...e, ray: raycaster.ray.clone() }, c = wlCalc(ev); if (!c) return showToast('請點在牆面上', 'warning'); if (c.bad) return showToast(c.bad, 'warning'); wl.ev = ev; wl.c = c; wlShow(ev); return tbSync(); }
  if (tl) { if (tl.stage !== 'pick') return; const h = tlHit(e); if (!h) return showToast('請點在板材上，靠近要當起點的那個角', 'warning'); return tlBegin(h); }
  if (ghost) ghostMove(e);
  selCyc = null; editTap(e);
  if (!multiOn && !appState.splitMode && appState.assemblyTool === 'translate' && !relMode && appState.selectedObjs.length === 1) { const c = nearObjs(e); if (c.length > 1) { selCyc = c; renderRightInspector(); } }
}
/* 手指附近（含被擋在後面）的料，近的排前面 */
function nearObjs(e) {
  editScene.updateMatrixWorld(true); // 剛選取時場景才重建，位置要先更新才點得到
  const rect = CV.getBoundingClientRect(), list = editContentGroup.children.filter(c => { const k = c.userData?.kind; return (k === 'wood' || k === 'layer' || k === 'fastener') && !(appState.lockPreviousSteps && c.userData.stepId !== appState.activeSubStepId); }), out = [], seen = new Set(), cur = appState.selectedObjs[0];
  const put = (k, id) => { const s = k + id; if (!seen.has(s)) { seen.add(s); out.push({ kind: k, id }); } }; if (cur) put(cur.kind, cur.id);
  for (const r of [0, 6, 12, 18]) for (let i = 0; i < (r ? 8 : 1); i++) { const a = i * Math.PI / 4, x = e.clientX + r * Math.cos(a), y = e.clientY + r * Math.sin(a); pointer.x = ((x - rect.left) / rect.width) * 2 - 1; pointer.y = -((y - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, editCamera); raycaster.intersectObjects(list, true).slice(0, r ? 1 : 12).forEach(h => { let o = h.object; while (o.parent && o.parent !== editContentGroup) o = o.parent; put(o.userData.kind, o.userData.id); }); }
  return out.slice(0, 8);
}
function selNext() { const c = appState.selectedObjs[0], L = selCyc || [], i = L.findIndex(x => x.kind === c?.kind && x.id === c?.id), it = getCurrentItem(); for (let k = 1; k <= L.length; k++) { const n = L[(i + k) % L.length]; if (getObjectData(it, n)) { appState.selectedObjs = [{ ...n }]; return refreshStep3SelectionUI(); } } }
const selCycOn = () => !!selCyc && appState.selectedObjs.length === 1 && selCyc.some(x => x.id === appState.selectedObjs[0].id);
/* 貼在料表面的工具（備忘、固定點、尺寸）：正中→10px 內的料→點到的牆→再放寬到 22px */
function surfPick(e, site) {
  const list = editContentGroup.children.filter(c => c.userData?.kind === 'wood' || c.userData?.kind === 'layer');
  if (e?.pointerType !== 'touch') return raycaster.intersectObjects(list, false)[0] || (site ? siteHits()[0] : undefined);
  let h = tolPick(e, list, false, 10)[0]; if (h) return h; if (site) { cpRay(e); h = siteHits()[0]; if (h) return h; } return tolPick(e, list, false)[0];
}
/* 多選開關 */
function multiSet(on) { multiOn = !!on; selCyc = null; palette.querySelector('[data-pal="multi"]')?.classList.toggle('toggled', multiOn); document.body.classList.toggle('multi-on', multiOn); }
palette.querySelector('[data-pal="select"]').insertAdjacentHTML('afterend', `<button type="button" data-pal="multi" data-tip="多選：打開後，點到的料會一直加選，再點一次取消" aria-label="多選">${palIc('<path d="M4 5h9v9H4z"/><path d="M11 17v3h9v-9h-3"/><path d="M6.3 9.4l1.7 1.7 3-3.3"/>')}<span class="pal-lb">多選</span></button>`);
document.addEventListener('click', (e) => { const b = e.target.closest?.('#add-palette [data-pal],#add-palette [data-ptool],#add-palette [data-rel]'); if (!b) return; if (b.dataset.pal === 'multi') { const on = !multiOn; if (on) toSelectTool(); multiSet(on); if (on) showToast('多選：逐一點要的料，再點一次取消', 'info'); } else if (multiOn && b.dataset.pal !== 'copy') multiSet(false); });

/* 提示訊息上的「復原」 */
{ const el = document.getElementById('toast'), b = document.createElement('button'); b.type = 'button'; b.id = 'toast-undo'; b.textContent = '復原'; b.hidden = true; el.append(b); let mark = null;
  const topOf = (h) => h.undo[h.undo.length - 1], _pu = pushUndoSnapshot, _st = showToast;
  pushUndoSnapshot = function (...a) { _pu(...a); const it = getCurrentItem(); if (it) mark = { t: performance.now(), id: it.id, n: topOf(getHistory(it.id)) }; };
  const live = () => !!mark && !!mark.n && getCurrentItem()?.id === mark.id && topOf(getHistory(mark.id)) === mark.n && JSON.stringify(getCurrentItem()) !== mark.n.data;
  showToast = function (m, l) { _st(m, l); const on = touchUI && (!l || l === 'success') && !!mark && performance.now() - mark.t < 1200 && live(); b.hidden = !on; if (on) { clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 6000); } };
  b.addEventListener('click', (e) => { e.stopPropagation(); const ok = live(); mark = null; b.hidden = true; el.classList.remove('show'); if (ok) performUndo(); });
  let from = null; transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object; if (!byTouch()) return; if (ev.value) { from = o ? { p: o.position.clone(), r: [o.rotation.x, o.rotation.y, o.rotation.z], m: transformControls.mode } : null; return; }
    if (!o || !from) return; const f = from, d = o.position.distanceTo(f.p), rot = [o.rotation.x, o.rotation.y, o.rotation.z].some((v, i) => Math.abs(v - f.r[i]) > 0.002); from = null; if (mark) mark.t = performance.now(); if (f.m === 'rotate' ? rot : d >= 0.5) showToast(f.m === 'rotate' ? '已旋轉' : `已移動 ${Math.round(d)} mm`); });
}

/* 底部調整列：複製、拉伸、貼牆 */
const tbar = document.createElement('div'); tbar.id = 'touch-bar'; editCanvasWrap.appendChild(tbar); const tgrip = document.createElement('div'); tgrip.id = 'touch-grip'; tgrip.innerHTML = '<i></i><b></b>'; editCanvasWrap.appendChild(tgrip);
['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'contextmenu', 'keydown'].forEach(t => tbar.addEventListener(t, (e) => e.stopPropagation()));
const TB_DIR = { '0,1': '右', '0,-1': '左', '1,1': '上', '1,-1': '下', '2,1': '前', '2,-1': '後' }, tbDir = (a, s) => TB_DIR[`${a},${s}`];
let cpDirOf = (v) => Math.abs(v.x) > 0.01 && Math.abs(v.z) > 0.01 ? null : Math.abs(v.x) >= Math.abs(v.z) ? [0, Math.sign(v.x) || 1] : [2, Math.sign(v.z) || 1];
function cpExt(a) { const bx = new THREE.Box3(); cp.refs.forEach(r => { const m = relMeshOf(r); if (m) bx.expandByObject(m); }); return bx.isEmpty() ? 100 : ptN(bx.max.getComponent(a) - bx.min.getComponent(a)); }
function cpTouchMove(e) { cpMove(e); if (!cp.butt) { cp.vec.x = Math.round(cp.vec.x / 10) * 10; cp.vec.z = Math.round(cp.vec.z / 10) * 10; } if (cp.vec.length() > 0.5) cp.u = cp.vec.clone().normalize(); cpDraw(); tbSync(); }
function cpSetLen(v) { const u = cp.u || new THREE.Vector3(1, 0, 0); cp.u = u; cp.vec.copy(u).multiplyScalar(Math.max(0, Math.min(30000, v))); const d = cpDirOf(u); cp.lock = d ? (d[0] === 0 ? 'x' : 'z') : null; cp.butt = !!d && Math.abs(cp.vec.length() - cpExt(d[0])) < 0.06; cpDraw(); tbSync(); }
function stUse(c) { st.a = c.a; st.sgn = c.sgn; st.cut = c.cut; st.plan = c.plan; const g = c.plan.rows.filter(r => r.act === 'grow'); st.ref = g.find(r => r.d === st.d) || g.find(r => r.cap > 0) || g[0]; }
/* 點在料的某一端：只有一個方向會讓這支料自己變長，就直接選好，不用再問 */
function stAuto() { if (st?.stage !== 'drag') return; const own = st.cands.filter(c => c.plan.rows.some(r => r.act === 'grow' && r.d === st.d)); if (own.length === 1) { stUse(own[0]); st.delta = 0; stDraw(); } }
function stTouchMove(e, tapped) {
  const rect = CV.getBoundingClientRect(), s0 = cpScreen(st.p0, rect), old = st.a >= 0 ? { a: st.a, sgn: st.sgn, cut: st.cut, plan: st.plan } : null, d0 = st.delta; st.x0 = s0[0]; st.y0 = s0[1]; if (tapped) { st.fix = false; st.a = -1; } else if (st.a >= 0) st.fix = true;
  stMove(e); const miss = st.a < 0; if (miss && old) { stUse(old); st.delta = d0; } else if (!miss) st.delta = stClamp(Math.round(st.delta / 10) * 10); st.fix = false; stDraw(); tbSync(); if (tapped && miss) showToast('往要拉的方向點，或直接按下面的方向', 'warning');
}
function stSetDelta(v) { if (st.a < 0) return; st.delta = stClamp(Math.round(v)); stDraw(); tbSync(); }
const stRefLen = () => st.ref ? (st.ref.kind === 'wood' ? st.ref.d.length : st.ref.d[st.ref.key]) : 0;
function wlRe() { if (wl?.ev && wl.c) { const c = wlCalc(wl.ev); if (c && !c.bad) { wl.c = c; wlShow(wl.ev); } else showToast(c?.bad || '這個高度放不下', 'warning'); } tbSync(); }
let tbSig = '';
const tbNum = (k, lab, steps = [10, 1]) => `<div class="tb-num"><span>${lab}</span>${steps.map(s => `<button type="button" data-tb="add" data-k="${k}" data-n="${-s}">−${s}</button>`).join('')}<input type="text" inputmode="decimal" data-tbv="${k}" aria-label="${lab}">${[...steps].reverse().map(s => `<button type="button" data-tb="add" data-k="${k}" data-n="${s}">＋${s}</button>`).join('')}</div>`;
const tbSeg = (list, cur, act) => `<div class="tb-seg">${list.map(([v, t, c]) => `<button type="button" data-tb="${act}" data-n="${v}" class="${String(v) === String(cur) ? 'on' : ''}" style="--tc:${c}"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>${t}</button>`).join('')}</div>`;
/* 方向按鈕上的箭頭跟著目前的視角轉，看畫面就知道按下去往哪邊 */
function tbArrows() { const p = tgripPos(); if (!p) return; const r = CV.getBoundingClientRect(), s0 = cpScreen(p, r); tbar.querySelectorAll('.tb-seg button').forEach(b => { const [a, g] = b.dataset.n.split(',').map(Number), q = p.clone(); q.setComponent(a, q.getComponent(a) + g * 100); const s1 = cpScreen(q, r); b.firstElementChild.style.transform = `rotate(${(Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) * 180 / Math.PI).toFixed(0)}deg)`; }); }
function tbView() {
  if (!byTouch() || appState.viewMode !== 'edit' || appState.editStep !== 3) return null;
  const foot = (t, x = '') => `<div class="tb-foot"><button type="button" data-tb="end">${wl ? '結束' : '取消'}</button>${x}<button type="button" class="pri" data-tb="ok">${t}</button></div>`, one = (b, t) => ({ sig: 'one' + b + t, html: `<div class="tb-one"><span><b>${b}</b>　${t}</span><button type="button" data-tb="end">${wl ? '結束' : '取消'}</button></div>` });
  if (cp) { if (cp.stage === 'pick') return one('複製', '點要複製的料'); if (cp.stage !== 'move') return null; const L = ptN(cp.vec.length()), d = cp.u && cpDirOf(cp.u), n = cp.n || 1;
    return { sig: `cp${d || ''}|${!!cp.moveOnly}`, ok: L >= 1, vals: { len: L, cnt: n }, msg: L < 1 ? '點要放的位置，或直接按方向' : `${cp.moveOnly ? '移動' : '複製'}：往${d ? tbDir(...d) : '斜向'} ${L} mm${cp.butt ? '（剛好緊接）' : ''}${n > 1 ? ` × ${n} 組` : ''}`,
      html: `<div class="tb-msg" data-tbm></div>${tbSeg([['0,-1', '左', AXS[0]], ['0,1', '右', AXS[0]], ['2,-1', '後', AXS[2]], ['2,1', '前', AXS[2]], ['1,1', '上', AXS[1]], ['1,-1', '下', AXS[1]]], d || '', 'dir')}${tbNum('len', '距離')}${cp.moveOnly ? '' : tbNum('cnt', '組數', [1])}${foot(cp.moveOnly ? '確定移動' : '確定複製', `<button type="button" data-tb="only">${cp.moveOnly ? '改成複製' : '改成移動'}</button>`)}` }; }
  if (st) { if (st.stage === 'pick') return one('拉伸／縮短', '點料靠近要動的那一端'); const on = st.a >= 0, dl = Math.round(st.delta), g = on ? st.plan.rows.filter(r => r.act === 'grow' && (st.delta < 0 || r.cap > 0)).length : 0, mv = on ? st.plan.rows.filter(r => r.act === 'move').length : 0;
    return { sig: `st${on ? st.a + ',' + st.sgn : ''}|${on && !!st.ref}`, ok: on && Math.abs(dl) >= 1, vals: { dl, abs: on ? ptN(stRefLen() + Math.min(st.delta, st.ref?.cap ?? st.delta)) : '' }, msg: !on ? '要動哪一端？按方向，或往那邊點' : !dl ? `${st.note ? st.note + '。' : ''}按 ± 或輸入數字，也可以拖畫面上的圓鈕` : `${dl > 0 ? '拉長' : '縮短'} ${Math.abs(dl)} mm：${g} 件${dl > 0 ? '變長' : '變短'}、${mv} 件平移${st.spN ? `；${st.spN} 支會自動續接` : ''}${st.note ? `（${st.note}）` : ''}`,
      html: `<div class="tb-msg" data-tbm></div>${tbSeg(st.cands.map(c => [`${c.a},${c.sgn}`, `${tbDir(c.a, c.sgn)}端`, AXS[c.a]]), on ? `${st.a},${st.sgn}` : '', 'end-dir')}${on ? tbNum('dl', '增減') + (st.ref ? tbNum('abs', '變成', [1]) : '') : ''}${foot('確定')}` }; }
  if (wl) { if (!wl.c || wl.c.bad) return one('貼牆放料', wl.h != null ? `點牆面，離地 ${wl.h} mm` : '點要放的牆面'); const c = wl.c; return { sig: 'wl', ok: true, vals: { yb: c.yb }, msg: `長 ${c.len} mm${c.pieces.length > 1 ? `（${c.pieces.join(' + ')} 對接）` : ''}，高 ${c.V}、貼牆出 ${c.T}${c.snapN ? ` · ${c.snapN}` : ''}`, html: `<div class="tb-msg" data-tbm></div>${tbNum('yb', '離地')}${foot('放上去', '<button type="button" data-tb="flip">換方向</button>')}` }; }
  return null;
}
function tbSync() {
  const v = tbView(); document.body.classList.toggle('tb-on', !!v); if (!v) { if (tbSig) { tbSig = ''; tbar.innerHTML = ''; tbar.classList.remove('open'); } return tgripSync(); }
  if (v.sig !== tbSig) { tbSig = v.sig; tbar.innerHTML = v.html; tbar.classList.add('open'); }
  const m = tbar.querySelector('[data-tbm]'), ok = tbar.querySelector('[data-tb="ok"]'); if (m && m.textContent !== v.msg) m.textContent = v.msg; if (ok) ok.disabled = !v.ok; tbar.querySelectorAll('[data-tbv]').forEach(i => { if (i !== document.activeElement) i.value = v.vals[i.dataset.tbv]; }); tgripSync();
}
function tbVal(k, v) { if (!isFinite(v)) return; if (k === 'len' && cp) cpSetLen(Math.abs(v)); else if (k === 'cnt' && cp) { cp.n = Math.max(1, Math.min(50, Math.round(v))); cpDraw(); tbSync(); } else if (k === 'dl' && st) stSetDelta(v); else if (k === 'abs' && st) { if (v >= 10) stSetDelta(v - stRefLen()); } else if (k === 'yb' && wl) { wl.h = wlLastH = Math.max(0, v); wlRe(); if (wl.c) wl.h = wlLastH = wl.c.yb; } }
const tbGet = (k) => k === 'len' ? cp.vec.length() : k === 'cnt' ? cp.n || 1 : k === 'dl' ? st.delta : k === 'abs' ? stRefLen() + st.delta : wl.c ? wl.c.yb : 0;
tbar.addEventListener('input', (e) => { const i = e.target.closest('[data-tbv]'); if (!i) return; const t = i.value.trim().replace(/[０-９．－]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)); if (t === '' || t === '-') return; tbVal(i.dataset.tbv, Number(t)); });
tbar.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur?.(); } });
tbar.addEventListener('focusin', (e) => { if (e.target.select) e.target.select(); }); tbar.addEventListener('focusout', () => setTimeout(tbSync, 0));
tbar.addEventListener('click', (e) => { const b = e.target.closest('[data-tb]'); if (!b || b.disabled) return; const a = b.dataset.tb, n = b.dataset.n; if (tbar.contains(document.activeElement) && document.activeElement.matches('input')) document.activeElement.blur();
  if (a === 'add') { const k = b.dataset.k, s = Number(n), v = tbGet(k); return tbVal(k, Math.abs(s) >= 10 ? (s > 0 ? Math.floor(v / 10 + 1e-6) : Math.ceil(v / 10 - 1e-6)) * 10 + s : v + s); }
  if (a === 'dir') { const [ax, sg] = n.split(',').map(Number), L = cp.vec.length(); cp.u = new THREE.Vector3(); cp.u.setComponent(ax, sg); return cpSetLen(L >= 1 && !cp.butt ? Math.round(L) : cpExt(ax)); }
  if (a === 'end-dir') { const c = st.cands.find(x => `${x.a},${x.sgn}` === n); if (c) { stUse(c); stSetDelta(st.delta || 0); } return; }
  if (a === 'only') { cp.moveOnly = !cp.moveOnly; if (cp.moveOnly) cp.n = 1; cpDraw(); return tbSync(); }
  if (a === 'flip') { wl.flip = !wl.flip; return wlRe(); }
  if (a === 'end') { if (cp) cpEnd(); else if (st) stEnd(); else wlEnd(); return tbSync(); }
  if (a === 'ok') { if (cp) { cpCommit(cp.vec.clone(), cp.moveOnly ? 1 : cp.n || 1, false); if (cp) cpEnd(); } else if (st) stCommit(); else if (wl?.c) { wlCommit(wl.c); wl.ev = null; } tbSync(); } });
/* 畫面上的圓鈕：拖它就移動預覽，手指不會蓋住位置 */
function tgripPos() { if (cp?.stage === 'move' && cp.touch) return cp.p0.clone().add(cp.vec); if (st?.stage === 'drag') { const p = st.p0.clone(); if (st.a >= 0) p.setComponent(st.a, p.getComponent(st.a) + st.sgn * st.delta); return p; } return null; }
let tgOff = null;
function tgripSync() { tbArrows(); const p = document.body.classList.contains('tb-on') ? tgripPos() : null; if (!p) { tgrip.style.display = 'none'; return; } const r = CV.getBoundingClientRect(), s = cpScreen(p, r), x = Math.max(26, Math.min(r.width - 26, s[0] - r.left)), y = Math.max(8, Math.min(r.height - 8, s[1] - r.top)); tgrip.classList.toggle('up', y > r.height - 74); tgrip.style.display = 'block'; tgrip.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
editOrbit.addEventListener('change', tgripSync); new ResizeObserver(() => setTimeout(tgripSync, 30)).observe(editCanvasWrap);
tgrip.addEventListener('pointerdown', (e) => { const p = tgripPos(); if (!p) return; e.preventDefault(); e.stopPropagation(); try { tgrip.setPointerCapture(e.pointerId); } catch {} const s = cpScreen(p, CV.getBoundingClientRect()); tgOff = [e.clientX - s[0], e.clientY - s[1], e.clientX, e.clientY, false]; });
tgrip.addEventListener('pointermove', (e) => { if (!tgOff) return; e.stopPropagation(); if (!tgOff[4] && Math.hypot(e.clientX - tgOff[2], e.clientY - tgOff[3]) < 5) return; tgOff[4] = true; const ev = { clientX: e.clientX - tgOff[0], clientY: e.clientY - tgOff[1], shiftKey: false, buttons: 0 }; if (cp?.stage === 'move') cpTouchMove(ev); else if (st?.stage === 'drag') stTouchMove(ev, false); });
['pointerup', 'pointercancel'].forEach(t => tgrip.addEventListener(t, () => { tgOff = null; }));
/* 先選好料再按「複製」「拉伸」＝直接對選好的料動作，不用再點一次 */
{ const preset = () => { const r = appState.selectedObjs.filter(s => s.kind === 'wood' || s.kind === 'layer'), root = r.length && relMeshOf(r[0]); if (!root) return null; const bx = new THREE.Box3(); r.forEach(x => { const m = relMeshOf(x); if (m) bx.expandByObject(m); }); return bx.isEmpty() ? null : { r: r.map(x => ({ ...x })), p: bx.getCenter(new THREE.Vector3()) }; };
  const evOf = (p) => { const root = relMeshOf(p.r[0]), c = CV.getBoundingClientRect(); return root ? { clientX: c.left + c.width / 2, clientY: c.top + c.height / 2, pick: { root, hit: { point: p.p } } } : null; };
  const _cs = cpStart, _ss = stStart, _ms = modeSync;
  cpStart = function () { const p = byTouch() && preset(); _cs(); const e = p && evOf(p); if (e) { if (!appState.selectedObjs.length) appState.selectedObjs = p.r; cpPick(e); cp.touch = true; } tbSync(); };
  stStart = function () { const p = byTouch() && preset(); _ss(); const e = p && p.r.length === 1 && evOf(p); if (e) { stPick(e); stAuto(); } tbSync(); };
  modeSync = function () { _ms(); tbSync(); };
}
/* 時間軸：手指滑動＝捲動，長按才拿起來排順序 */
var tlHold = false; timelineEl.addEventListener('touchmove', (e) => { if (tlHold) e.preventDefault(); }, { passive: false }); timelineEl.addEventListener('contextmenu', (e) => { if (byTouch()) { e.preventDefault(); e.stopPropagation(); } }, true);

/* 畫骨架：一指點、按著拖可以看著放（點在手指上方），兩指縮放移動 */
{ const pts = new Map(); let pend = null, pin = null;
  const local = (e) => { const r = skCv().getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, two = () => { const [a, b] = [...pts.values()]; return { d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
  const aim = (p) => pend.moved ? [p[0], p[1] - 52] : p, TE = { pointerType: 'touch' };
  var skTouch = function (e) {
    const t = e.type, p = local(e);
    if (t === 'pointerdown') { e.preventDefault(); if (e.isPrimary) pts.clear(); pts.set(e.pointerId, p); try { skCv().setPointerCapture(e.pointerId); } catch {} if (document.activeElement?.closest?.('#sk-touch')) document.activeElement.blur(); if (pts.size === 1) { pend = { p, moved: false, ox: sk.view.ox, oy: sk.view.oy }; pin = null; } else { pend = null; sk.snap = null; if (pts.size === 2) { const q = two(); pin = { ...q, v: { ...sk.view }, w: skWp(...q.m) }; } skDraw(); } return; }
    if (!pts.has(e.pointerId)) return;
    if (t === 'pointermove') { pts.set(e.pointerId, p);
      if (pin && pts.size === 2) { const q = two(); sk.view.s = Math.max(0.02, Math.min(6, pin.v.s * q.d / pin.d)); sk.view.ox = q.m[0] - pin.w[0] * sk.view.s; sk.view.oy = q.m[1] + pin.w[1] * sk.view.s; return skDraw(); }
      if (!pend) return; if (!pend.moved && Math.hypot(p[0] - pend.p[0], p[1] - pend.p[1]) <= 10) return; pend.moved = true;
      if (sk.tool === 'select') { sk.view.ox = pend.ox + p[0] - pend.p[0]; sk.view.oy = pend.oy + p[1] - pend.p[1]; } else sk.snap = skSnap(...aim(p), sk.tool === 'line' ? sk.chain : null, TE); return skDraw(); }
    pts.delete(e.pointerId); if (!pts.size) pin = null; const q = pend; if (!q) return; if (t === 'pointercancel') { pend = null; sk.snap = null; return skDraw(); }
    if (sk.tool === 'select') { if (!q.moved) skPickAt(q.p[0], q.p[1], 22, true); } else { sk.snap = skSnap(...aim(q.moved ? p : q.p), sk.tool === 'line' ? sk.chain : null, TE); const n = sk.segs.length, a = sk.chain && [...sk.chain], z = sk.snap.p; skClickAt(z); if (sk.segs.length > n) sk.last = { rect: sk.tool === 'rect', i: n, n: sk.segs.length, a, z: [...z] }; }
    pend = null; sk.snap = null; skDraw(); };
}
function skLastOk() { const l = sk.last; return l && l.n === sk.segs.length && (l.rect ? sk.tool === 'rect' && !sk.chain : sk.tool === 'line' && !!sk.chain) ? l : null; }
let skBarSig = '';
function skBar() {
  const el = skWin.querySelector('#sk-touch'); if (!el) return; const l = skLastOk(), num = (k, t) => `<label>${t}<input type="text" inputmode="decimal" data-skv="${k}"></label>`; let h = '', sig;
  if (sk.tool === 'select') { sig = 's' + sk.sel.size + (sk.mv ? sk.mv.copy ? sk.mv.last ? 'd' : 'c' : 'm' : ''); h = sk.sel.size ? sk.mv ? `${sk.mv.copy && sk.mv.last ? `<label>距離<input type="text" inputmode="decimal" data-skm="d"></label><label>條數<input type="text" inputmode="decimal" data-skm="n"></label>` : `<span>按住拖到新位置，放開就${sk.mv.copy ? '複製一條' : '放下'}</span>`}<button type="button" data-skb="mvx">結束</button>` : `<span>已選 ${sk.sel.size}</span><button type="button" data-ska="copy">複製</button><button type="button" data-ska="array">排列</button><button type="button" data-skb="none">取消</button><button type="button" class="del" data-skb="del">刪除</button>` : '<span>點線選取，可以連點多條。一指移動、兩指縮放</span>'; }
  else if (sk.tool === 'line') { sig = 'l' + (sk.chain ? l ? 2 : 1 : 0); h = !sk.chain ? '<span>點起點。按住拖可以看著放，兩指縮放</span>' : l ? `<button type="button" data-skb="-10">−10</button>${num('len', '長')}<button type="button" data-skb="10">＋10</button><button type="button" class="pri" data-skb="end">結束這條線</button>` : '<span>再點下一個點</span><button type="button" data-skb="end">取消這條線</button>'; }
  else { sig = 'r' + (sk.chain ? 1 : l ? 2 : 0); h = sk.chain ? '<span>再點對角</span><button type="button" data-skb="end">取消</button>' : l ? `${num('w', '寬')}${num('h', '高')}<em>mm</em>` : '<span>點矩形的第一個角，兩指縮放</span>'; }
  if (sig !== skBarSig || !el.firstChild) { skBarSig = sig; el.innerHTML = h; } const ml = sk.mv?.last; if (ml) el.querySelectorAll('[data-skm]').forEach(i => { if (i !== document.activeElement) i.value = i.dataset.skm === 'd' ? Math.round(Math.hypot(...ml.d) * 10) / 10 : ml.n; }); if (!l) return; const s = sk.segs[l.i], set = (k, v) => { const i = el.querySelector(`[data-skv="${k}"]`); if (i && i !== document.activeElement) i.value = Math.round(v * 10) / 10; };
  if (l.rect) { set('w', Math.abs(l.z[0] - l.a[0])); set('h', Math.abs(l.z[1] - l.a[1])); } else set('len', Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]));
}
function skLastSet(k, v) { const l = skLastOk(); if (!l || !(v >= 1) || v > 60000) return; if (!l.pushed) { skPush(); l.pushed = true; } const r3 = (n) => Math.round(n * 1000) / 1000;
  if (l.rect) { const i = k === 'w' ? 0 : 1; l.z[i] = r3(l.a[i] + (l.z[i] < l.a[i] ? -1 : 1) * v); const a = l.a, z = l.z; [[a, [z[0], a[1]]], [[z[0], a[1]], z], [z, [a[0], z[1]]], [[a[0], z[1]], a]].forEach((s, j) => { sk.segs[l.i + j] = { a: [...s[0]], b: [...s[1]] }; }); }
  else { const s = sk.segs[l.i], L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) || 1; s.b = [r3(s.a[0] + (s.b[0] - s.a[0]) / L * v), r3(s.a[1] + (s.b[1] - s.a[1]) / L * v)]; sk.chain = [...s.b]; }
  skSide(); skDraw(); }
skWin.addEventListener('input', (e) => { const i = e.target.closest?.('[data-skv]'); if (i && skOn()) skLastSet(i.dataset.skv, Number(i.value.trim())); });
skWin.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-skv]')) e.target.select(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches?.('[data-skv]')) e.target.blur(); }, true);
skWin.addEventListener('focusout', (e) => { if (e.target.matches?.('[data-skv]')) setTimeout(() => { if (skOn()) skBar(); }, 0); });
skWin.addEventListener('click', (e) => { const b = e.target.closest('[data-skb]'); if (!b || !skOn()) return; const k = b.dataset.skb;
  if (k === 'end') { sk.chain = null; sk.chain0 = null; } else if (k === 'mvx') skStop(); else if (k === 'none') { skStop(); sk.sel.clear(); } else if (k === 'del') { skPush(); sk.segs = sk.segs.filter((_, i) => !sk.sel.has(i)); sk.sel.clear(); skSide(); } else { const l = skLastOk(); if (l) { const s = sk.segs[l.i], v = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), d = Number(k); skLastSet('len', (d > 0 ? Math.floor(v / 10 + 1e-6) : Math.ceil(v / 10 - 1e-6)) * 10 + d); } }
  skDraw(); });
{ const _u = skUndo; skUndo = function () { sk.last = null; _u(); }; }
{ const _d = skDraw; skDraw = function () { _d(); if (skOn()) skBar(); }; }

/* 圖面校正：按住出現放大鏡，放開才定點；定好的點可以再拖著微調，兩指縮放移動 */
{ const b = dwgEl('dw-body'), lp = document.createElement('canvas'); lp.id = 'dw-loupe'; lp.width = lp.height = 264; document.body.append(lp); const pts = new Map(); let g = null, pin = null;
  const on = () => !!dwgCal && !!dwgNow() && dwgCal.id === dwgNow().id && dwgEl('dw-empty').style.display !== 'flex', sc = () => dwgClamp() * dwgView.k;
  const toUV = (x, y) => { const r = b.getBoundingClientRect(), d = dwgNow(), s = sc(); return [dwgView.x + (x - r.left - r.width / 2) / (d.w * s), dwgView.y + (y - r.top - r.height / 2) / (d.h * s)]; }, toXY = (q) => { const r = b.getBoundingClientRect(), d = dwgNow(), s = sc(); return [r.left + r.width / 2 + (q[0] - dwgView.x) * d.w * s, r.top + r.height / 2 + (q[1] - dwgView.y) * d.h * s]; };
  const loupe = (q) => { if (!q) { lp.style.display = 'none'; return; } const img = dwgEl('dw-img'), d = dwgNow(), c = lp.getContext('2d'), R = 132, z = sc() * 3 * 2, kx = img.naturalWidth / d.w, ky = img.naturalHeight / d.h, w = 264 / z; c.fillStyle = '#eef0f3'; c.fillRect(0, 0, 264, 264); try { c.drawImage(img, (q[0] * d.w - w / 2) * kx, (q[1] * d.h - w / 2) * ky, w * kx, w * ky, 0, 0, 264, 264); } catch {}
    c.strokeStyle = '#e5590f'; c.lineWidth = 2; c.beginPath(); c.moveTo(R, 60); c.lineTo(R, R - 8); c.moveTo(R, R + 8); c.lineTo(R, 204); c.moveTo(60, R); c.lineTo(R - 8, R); c.moveTo(R + 8, R); c.lineTo(204, R); c.stroke();
    const fx = g.x, fy = g.y; lp.style.display = 'block'; let top = fy - 190, left = fx - 69; if (top < 6) { top = Math.max(6, fy - 69); left = fx > innerWidth / 2 ? fx - 200 : fx + 62; } lp.style.left = Math.max(6, Math.min(innerWidth - 144, left)) + 'px'; lp.style.top = top + 'px'; };
  const clamp = (q) => [Math.max(0, Math.min(1, q[0])), Math.max(0, Math.min(1, q[1]))], dist = () => { const [a, c] = dwgCal.pts, d = dwgNow(); return Math.hypot((c[0] - a[0]) * d.w, (c[1] - a[1]) * d.h); }, back = (q) => { if (q.fresh) dwgCal.pts.length = q.i; else dwgCal.pts[q.i] = q.was; };
  b.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || !on() || e.target.closest('button')) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.isPrimary) pts.clear(); try { b.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size > 1) { if (g) { back(g); g = null; loupe(null); dwgCalDraw(); } const [p, q] = [...pts.values()]; pin = { d: Math.hypot(p[0] - q[0], p[1] - q[1]), m: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] }; return; }
    let i = -1, bd = 34; dwgCal.pts.forEach((q, k) => { const s = toXY(q), dd = Math.hypot(s[0] - e.clientX, s[1] - e.clientY); if (dd < bd) { bd = dd; i = k; } });
    if (i >= 0) { const s = toXY(dwgCal.pts[i]); g = { i, fresh: false, was: [...dwgCal.pts[i]], dx: s[0] - e.clientX, dy: s[1] - e.clientY, x: e.clientX, y: e.clientY }; }
    else if (dwgCal.pts.length < 2) { const q = toUV(e.clientX, e.clientY); if (q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1) return showToast('請點在圖面上', 'warning'); g = { i: dwgCal.pts.length, fresh: true, dx: 0, dy: 0, x: e.clientX, y: e.clientY }; dwgCal.pts.push(q); }
    else return showToast('拖 ① 或 ② 可以微調；要重來請按取消', 'warning');
    dwgCalDraw(); loupe(dwgCal.pts[g.i]); }, true);
  b.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || !pts.has(e.pointerId)) return; e.stopImmediatePropagation(); if (!on()) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pin && pts.size === 2) { const [p, q] = [...pts.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = b.getBoundingClientRect(), w = dwgNow(), s = sc(); if (dwgView.k > 1) { dwgView.x -= (m[0] - pin.m[0]) / (w.w * s); dwgView.y -= (m[1] - pin.m[1]) / (w.h * s); } if (pin.d > 0 && d > 0) dwgZoom(d / pin.d, m[0] - r.left, m[1] - r.top); pin = { d, m }; return; }
    if (!g) return; g.x = e.clientX; g.y = e.clientY; dwgCal.pts[g.i] = clamp(toUV(e.clientX + g.dx, e.clientY + g.dy)); dwgCalDraw(); loupe(dwgCal.pts[g.i]); }, true);
  const end = (e) => { if (e.pointerType !== 'touch' || !pts.delete(e.pointerId)) return; e.stopImmediatePropagation(); if (!pts.size) pin = null; const q = g; if (!q) return; g = null; loupe(null); if (!on()) return; if (e.type === 'pointercancel') back(q); else if (dwgCal.pts.length === 2 && dist() * sc() < 40) { back(q); showToast('兩點要離遠一點，太近的話比例會不準', 'warning'); } else if (dwgCal.pts.length === 2 && dist() < Math.max(dwgNow().w, dwgNow().h) * 0.15) showToast('這兩點離得比較近，比例可能不夠準', 'warning'); dwgCalDraw(); };
  b.addEventListener('pointerup', end, true); b.addEventListener('pointercancel', end, true);
  const _cd = dwgCalDraw; dwgCalDraw = function () { _cd(); if (!byTouch() || !on()) return; const n = dwgCal.pts.length; dwgEl('dw-cal-t').textContent = n === 0 ? '① 按住圖面，用放大鏡對準要對到 3D 位置的點（例如牆角），放開就定點' : n === 1 ? '② 再點第二點：你知道它和 ① 的實際距離（離越遠越準）' : '拖 ①② 可以微調，對準後按「輸入距離」'; };
}

/* ── 103. 總覽：手機上點一張卡片，底下出現「聚焦／編輯」大按鈕（卡片裡的小按鈕會跟著畫布縮小，手指點不到） ── */
var flowPick = null;
{ const bar = document.createElement('div'); bar.id = 'flow-act'; bigViewport.append(bar);
  const node = () => flowNodes.find(n => n.key === flowPick);
  const draw = () => { const n = document.body.classList.contains('phone-ui') ? node() : null; if (!n) flowPick = null; flowNodes.forEach(x => x.el.classList.toggle('fa-on', x === n)); bigViewport.classList.toggle('fa-open', !!n); if (!n) { bar.innerHTML = ''; return; }
    const t = n.el.querySelector('.flow-card-title span:last-child')?.textContent || '', b = n.el.querySelector('.step-badge')?.textContent || '';
    bar.innerHTML = `<span><small>${esc(b)}</small><b>${esc(t)}</b></span>${n.el.querySelector('.btn-expand-phase') ? '<button type="button" data-fa="expand-phase">展開</button>' : ''}<button type="button" data-fa="reset-cam">原視角</button><button type="button" data-fa="focus-node">聚焦</button>${isViewer() ? '' : '<button type="button" class="pri" data-fa="edit-node">編輯</button>'}`; };
  let st = null; const ids = new Set();
  bigViewport.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !document.body.classList.contains('touch-ui')) return; ids.add(e.pointerId); st = ids.size === 1 && !e.target.closest('button,#flow-act,.minimap-hdr,.minimap-body') ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), key: flowNodes.find(n => n.el.contains(e.target))?.key || null } : null; }, true);
  window.addEventListener('pointermove', (e) => { if (st && e.pointerId === st.id && Math.hypot(e.clientX - st.x, e.clientY - st.y) > 10) st = null; }, true);
  window.addEventListener('pointerup', (e) => { ids.delete(e.pointerId); const s = st; if (!s || e.pointerId !== s.id) return; st = null; if (performance.now() - s.t > 900 || !document.body.classList.contains('phone-ui')) return; flowPick = s.key; draw(); }, true);
  window.addEventListener('pointercancel', (e) => { ids.delete(e.pointerId); st = null; }, true);
  bar.addEventListener('pointerdown', (e) => e.stopPropagation()); bar.addEventListener('dblclick', (e) => e.stopPropagation());
  bar.addEventListener('click', (e) => { const b = e.target.closest('[data-fa]'), n = node(); if (!b || !n) return; n.el.querySelector('.btn-' + b.dataset.fa)?.click(); });
  const _b = buildBigCanvasFlowchart; buildBigCanvasFlowchart = function (...a) { const r = _b(...a); draw(); return r; };
  PHONE_MQ.addEventListener('change', () => { draw(); syncMinimapCollapseState(); });
}

/* ── 104. 總覽：兩指縮放並移動流程圖（卡片上、空白處都一樣）。第二指一按下，就取消第一指正在做的事；全部放開前不再轉模型、拖卡片 ── */
{ const pts = new Map(); let on = false, last = null;
  const mid = () => { const [a, b] = [...pts.values()]; return b ? { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) } : { x: a[0], y: a[1], d: 0 }; };
  bigViewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return; if (e.isPrimary) { pts.clear(); on = false; }
    if (e.target.closest('#flow-minimap,#flow-act')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size < 2) return;
    e.stopImmediatePropagation(); e.preventDefault(); if (pts.size === 2) last = mid(); if (on) return; on = true;
    flowDragCancel?.(); if (liftCard) { liftCard.classList.remove('is-lifted'); liftReleasing = liftCard; liftCard = null; }
    isPanning = false; bigViewport.classList.remove('panning'); panFling.vx = panFling.vy = 0; targetTransform = null; stopTour(); appState.activeFlowCardKey = null; updateActiveFlowCardVisuals();
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!on || !pts.has(e.pointerId)) return; e.stopImmediatePropagation(); pts.set(e.pointerId, [e.clientX, e.clientY]);
    const m = mid(), r = bigViewport.getBoundingClientRect(); appState.userManualView = true; viewTransform.x += m.x - last.x; viewTransform.y += m.y - last.y;
    zoomBigCanvasAt(last.d > 20 && m.d > 20 ? m.d / last.d : 1, m.x - r.left, m.y - r.top, true); last = m;
  }, true);
  const end = (e) => { if (!pts.delete(e.pointerId)) return; if (!pts.size) on = false; else if (on) last = mid(); };
  window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true);
  ['gesturestart', 'gesturechange'].forEach(t => bigViewport.addEventListener(t, (e) => e.preventDefault(), { passive: false })); // iPhone 的整頁縮放
}

/* ── 105. 認內牆：施工都在房間裡，牆一律以「室內那一面」為準（貼牆放、拖曳、放料、複製、點牆面的工具共用）。按住 Alt 才可以碰外側、穿過牆 ── */
/*PURE*/
const W_D = [[0, 1], [0, -1], [2, 1], [2, -1]];
/* 這個點被幾個方向的牆圍住（0–4）；在牆體裡面是 -1；高度不在牆的範圍內是 0 */
function wEncl(B, p) {
  const W = B.filter(b => b.wall); if (!W.length) return 0;
  if (B.some(b => [0, 1, 2].every(a => p[a] > b.min[a] + 0.5 && p[a] < b.max[a] - 0.5))) return -1;
  if (p[1] < Math.min(...W.map(b => b.min[1])) - 1 || p[1] > Math.max(...W.map(b => b.max[1])) + 1) return 0;
  return W_D.filter(([a, s]) => { const t = a === 0 ? 2 : 0; return W.some(b => p[t] > b.min[t] - 1 && p[t] < b.max[t] + 1 && (s > 0 ? b.min[a] >= p[a] - 1 : b.max[a] <= p[a] + 1)); }).length;
}
/* 方塊 w 在 a 軸 s 方向那一面，是不是朝室內的面（兩邊一樣就都算） */
function wInner(B, w, a, s, q) {
  const at = (v) => [0, 1, 2].map(k => k === a ? v : Math.min(w.max[k] - 1, Math.max(w.min[k] + 1, q[k])));
  const f = wEncl(B, at(s > 0 ? w.max[a] + 20 : w.min[a] - 20)), bp = at(s > 0 ? w.min[a] - 20 : w.max[a] + 20); let b = wEncl(B, bp); if (f < 0) return false;
  /* 背面剛好接著另一道牆（隔間牆的端點）：看那道牆兩旁是不是室內 */
  if (b < 0) { const ins = (r, no) => B.find(x => x !== no && [0, 1, 2].every(k => r[k] > x.min[k] + 0.5 && r[k] < x.max[k] - 0.5)), c = ins(bp); if (c) for (const t of [0, 1, 2]) if (t !== a) for (const v of [c.min[t] - 5, c.max[t] + 5]) { const r = [...bp]; r[t] = v; let e = wEncl(B, r); if (e < 0) { const d = ins(r, c); if (d) for (const v2 of [d.min[t] - 5, d.max[t] + 5]) { const r2 = [...r]; r2[t] = v2; e = Math.max(e, wEncl(B, r2)); } } b = Math.max(b, e); } }
  /* 牆的端面（厚度那一面）：前面要是圍起來的地方才算室內 */
  if (a !== 1 && w.wall && f < 2 && w.max[a] - w.min[a] > w.max[2 - a] - w.min[2 - a]) return false;
  return f >= b;
}
/* 要移動 d，碰到牆的內側就停在牆面上；從牆外往室內移動不擋 */
function wStop(B, boxes, d, order = [0, 2, 1]) {
  const off = [0, 0, 0]; let hit = false;
  for (const a of order) { let v = d[a]; if (!v) continue; const o = [0, 1, 2].filter(k => k !== a), s = Math.sign(v);
    for (const b of boxes) for (const w of B) {
      if (!o.every(k => b.max[k] + off[k] > w.min[k] + 1 && b.min[k] + off[k] < w.max[k] - 1)) continue;
      const gap = s > 0 ? w.min[a] - b.max[a] : b.min[a] - w.max[a]; if (gap < -1) { const cc = (b.min[a] + b.max[a]) / 2; if ((s > 0 ? cc < w.min[a] : cc > w.max[a]) && wInner(B, w, a, -s, [0, 1, 2].map(k => (b.min[k] + b.max[k]) / 2 + off[k]))) { v = 0; hit = true; } continue; } if (Math.abs(v) <= gap) continue;
      if (!wInner(B, w, a, -s, [0, 1, 2].map(k => (b.min[k] + b.max[k]) / 2 + off[k]))) continue; v = s * gap; hit = true; }
    off[a] = v; }
  return { d: off, hit };
}
/* 方塊有一部分在牆裡：沿最短的方向推回來，優先推向室內 */
function wPush(B, box) {
  const sh = [0, 0, 0];
  for (let i = 0; i < 4; i++) { let best = null; const lo = box.min.map((v, k) => v + sh[k]), hi = box.max.map((v, k) => v + sh[k]);
    for (const w of B) { if (![0, 1, 2].every(k => hi[k] > w.min[k] + 0.05 && lo[k] < w.max[k] - 0.05)) continue;
      for (const a of [0, 1, 2]) for (const s of [1, -1]) { const m = s > 0 ? w.max[a] - lo[a] : w.min[a] - hi[a], q = lo.map((v, k) => (v + hi[k]) / 2); if (!wInner(B, w, a, s, q)) continue; if (!best || Math.abs(m) < Math.abs(best.m)) best = { a, m }; } }
    if (!best) break; sh[best.a] += best.m; }
  return sh;
}
/* 平面上從 c 到 p 中間有沒有隔著牆（只看和料同高的部分） */
function wClear(B, c, p, y0, y1) {
  return !B.some(w => { if (w.max[1] <= y0 + 1 || w.min[1] >= y1 - 1) return false; let t0 = 0, t1 = 1;
    for (const a of [0, 2]) { const v = p[a] - c[a]; if (Math.abs(v) < 1e-6) { if (c[a] <= w.min[a] + 1 || c[a] >= w.max[a] - 1) return false; continue; } let u = (w.min[a] + 1 - c[a]) / v, z = (w.max[a] - 1 - c[a]) / v; if (u > z) [u, z] = [z, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, z); if (t0 >= t1) return false; }
    return true; });
}
/*END*/
const wArr = (v) => [v.x, v.y, v.z], wBox = (b) => ({ min: wArr(b.min), max: wArr(b.max) }), wMB = (m) => { const b = wBox(relBox(m)); if (m.userData?.kind !== 'fastener') return b; const c = b.min.map((v, k) => (v + b.max[k]) / 2); return { min: c, max: [...c] }; };
/* 目前看得到的現場環境方塊 */
function wNow() { const L = getCurrentItem()?.site || []; return editContentGroup.children.filter(c => c.userData?.site).map(m => L.find(x => x.id === m.userData.site)).filter(Boolean).map(x => ({ id: x.id, wall: x.size[1] > Math.min(x.size[0], x.size[2]), min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })); }
var wAlt = false;
['pointermove', 'pointerdown', 'pointerup', 'keydown', 'keyup'].forEach(t => window.addEventListener(t, (e) => { wAlt = e.altKey && e.pointerType !== 'touch'; if (e.key === 'Alt' && (bodyDrag?.on || ghost || cp || wl)) e.preventDefault(); }, true));
const wAx = (n) => Math.abs(n.x) > 0.5 ? 0 : Math.abs(n.y) > 0.5 ? 1 : 2;
function wFaceOk(B, h) { if (!h.face) return false; const w = B.find(b => b.id === h.object.userData.site); if (!w) return true; const a = wAx(h.face.normal); return wInner(B, w, a, Math.sign(h.face.normal.getComponent(a)) || 1, wArr(h.point)); }
/* 射線碰到的現場環境，去掉室外那一面 */
function wHits(hs) { if (wAlt || !hs.length) return hs; const B = wNow(); return hs.filter(h => !h.object.userData.site || wFaceOk(B, h)); }
function wRaw() { return raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.site), false); }
/* 貼牆放：從外面看進去，拿看得到的內牆；只碰得到近側牆時，改用它的內側 */
function wlPick() {
  const B = wNow(), raw = wRaw().filter(h => h.face && Math.abs(h.face.normal.y) < 0.5 && B.find(b => b.id === h.object.userData.site)?.wall); wl.many = 0; if (!raw.length) return null; if (wAlt) return raw[0];
  const ok = raw.filter(h => wFaceOk(B, h) && h.face.normal.dot(raycaster.ray.direction) < 0); wl.many = ok.length; if (ok.length) return ok[(wl.nth || 0) % ok.length];
  const h = raw[0], w = B.find(b => b.id === h.object.userData.site), a = wAx(h.face.normal), s = Math.sign(h.face.normal.getComponent(a)) || 1; if (!wInner(B, w, a, -s, wArr(h.point))) return null;
  const point = h.point.clone(); point.setComponent(a, s > 0 ? w.min[a] : w.max[a]); return { object: h.object, distance: h.distance, point, face: { normal: h.face.normal.clone().negate() } };
}
/* 現在的視角看得到內牆就不要動使用者的視角 */
function wSeen() { const B = wNow(), keep = pointer.clone(); let n = 0; for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) for (const y of [-0.5, 0, 0.5]) { pointer.set(x, y); raycaster.setFromCamera(pointer, editCamera); if (wRaw().some(h => h.face && Math.abs(h.face.normal.y) < 0.5 && h.face.normal.dot(raycaster.ray.direction) < -0.08 && wFaceOk(B, h))) n++; } pointer.copy(keep); return n >= 4; }
/* 游標對到的位置：滑過牆腳、游標在牆面上時，當作要貼那面牆；看得到地面時照舊 */
function wAim(B, plane, box, box0) {
  const q = new THREE.Vector3(), far = !raycaster.ray.intersectPlane(plane, q) || Math.abs(q.x) > 20000 || Math.abs(q.z) > 20000; if (wAlt || !B.length) return far ? null : { q };
  let back = false; const cen = b => [0, 1, 2].map(k => (b.min[k] + b.max[k]) / 2), c = cen(box), c0 = box0 && cen(box0), y0 = box.min[1], y1 = box.max[1], qd = far ? Infinity : q.distanceTo(raycaster.ray.origin);
  const h = wRaw().find(h => { if (!h.face || Math.abs(h.face.normal.y) > 0.5 || !wFaceOk(B, h)) return false; const w = B.find(b => b.id === h.object.userData.site); if (!w || w.max[1] <= y0 + 1 || w.min[1] >= y1 - 1) return false; const p = h.point.clone().addScaledVector(h.face.normal, 5); if (wClear(B, c, wArr(p), y0, y1)) { back = false; return true; } return back = !!c0 && wClear(B, c0, wArr(p), y0, y1); });
  if (!far && !(h && h.distance < qd) && wClear(B, c, wArr(q), y0, y1)) return { q };
  if (h && (far || h.distance < qd)) { const a = wAx(h.face.normal); return { q: h.point.clone().addScaledVector(h.face.normal, -6000), order: a === 0 ? [2, 0, 1] : [0, 2, 1], back }; }
  if (!far) return { q }; const d = raycaster.ray.direction; if (Math.hypot(d.x, d.z) < 0.05) return null; /* 游標在地平線以上：沿著看過去的方向走到第一面牆就停；前面沒有牆就不動 */
  const v = new THREE.Vector3(d.x, 0, d.z).normalize().multiplyScalar(15000), r = wStop(B, [box], wArr(v)); if (!r.hit) return null; const t = Math.max(0, Math.min(...[0, 2].filter(k => Math.abs(v.getComponent(k)) > 1).map(k => r.d[k] / v.getComponent(k)))); return { q: new THREE.Vector3(c[0], c[1], c[2]).addScaledVector(v, t), cen: true };
}
const wShift = (bx, v) => bx.map(b => ({ min: b.min.map((x, k) => x + v[k]), max: b.max.map((x, k) => x + v[k]) }));
function wTouch(B, b) { let n = 0; for (const w of B) if (w.wall) for (const a of [0, 2]) { const t = a === 0 ? 2 : 0; if (!(b.max[1] > w.min[1] + 1 && b.min[1] < w.max[1] - 1 && b.max[t] > w.min[t] + 1 && b.min[t] < w.max[t] - 1)) continue; if (Math.abs(b.min[a] - w.max[a]) < 0.6 || Math.abs(b.max[a] - w.min[a]) < 0.6) n++; } return n; }
/* 新放的料：預設位置在房間外或牆裡時，改放到室內、離畫面中心最近的空位 */
function wSpot(item, pos, half) {
  const B = (item.site || []).filter(x => !x.hide).map(x => ({ id: x.id, wall: x.size[1] > Math.min(x.size[0], x.size[2]), min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })); if (!siteVisible || !B.some(b => b.wall)) return pos;
  const hy = half[1], y = pos[1], bx = (x, z) => ({ min: [x - half[0], y - hy, z - half[2]], max: [x + half[0], y + hy, z + half[2]] }), over = (b, w) => [0, 1, 2].every(k => b.max[k] > w.min[k] + 0.5 && b.min[k] < w.max[k] - 0.5), en = (x, z) => wEncl(B, [x, Math.max(y, Math.min(...B.filter(b => b.wall).map(b => b.min[1])) + 20), z]);
  if (en(pos[0], pos[2]) >= 4 && !B.some(w => over(bx(pos[0], pos[2]), w))) return pos;
  const lo = [0, 2].map(a => Math.min(...B.map(b => b.min[a]))), hi = [0, 2].map(a => Math.max(...B.map(b => b.max[a]))), pts = []; const st = Math.max(150, Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 40); let top = 0;
  for (let x = lo[0]; x <= hi[0]; x += st) for (let z = lo[1]; z <= hi[1]; z += st) { const e = en(x, z); if (e > top) top = e; if (e >= 3) pts.push([x, z, e]); } if (top < 3) return pos; if (en(pos[0], pos[2]) >= top && !B.some(w => over(bx(pos[0], pos[2]), w))) return pos;
  const used = item.assemblyItems.map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean), t = editOrbit.target, g = pts.filter(p => p[2] === top).sort((p, q) => Math.hypot(p[0] - t.x, p[1] - t.z) - Math.hypot(q[0] - t.x, q[1] - t.z)), fit = g.filter(p => !B.some(w => over(bx(p[0], p[1]), w)));
  const p = fit.find(p => !used.some(u => over(bx(p[0], p[1]), u))) || fit[0] || g[0]; return p ? [Math.round(p[0]), y, Math.round(p[1])] : pos;
}
{ const _f = findNonOverlappingPos; findNonOverlappingPos = function (item, y, half, ...r) { const p = _f(item, y, half, ...r); try { return wSpot(item, p, half); } catch { return p; } }; }
/* 拉箭頭移動也一樣：碰到內牆就停 */
var wGizmo = null;
{ let g = null; transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object; if (!ev.value || !o || transformControls.mode !== 'translate') { g = null; return; } g = { p: o.position.clone(), B: wNow(), boxes: appState.selectedObjs.map(relMeshOf).filter(Boolean).map(m => wMB(m)) }; });
  wGizmo = (o) => { if (!g || wAlt || !g.B.length || !transformControls.dragging) return; const r = wStop(g.B, g.boxes, wArr(o.position.clone().sub(g.p))); if (r.hit) o.position.set(g.p.x + r.d[0], g.p.y + r.d[1], g.p.z + r.d[2]); }; }
/* 有沒有圍起來的房間 */
function wClosed(B) { return B.some(w => w.wall && [0, 2].some(a => [1, -1].some(s => wEncl(B, [0, 1, 2].map(k => k === a ? (s > 0 ? w.max[a] + 20 : w.min[a] - 20) : (w.min[k] + w.max[k]) / 2)) === 4))); }
/* 地面上的點和牆面上的點是不是隔著這面牆（是的話，使用者指的是牆） */
function wNear(B, q, h) { const n = h.face.normal, p = h.point.clone().addScaledVector(n, 5); return !wClear(B, [p.x, 0, p.z], [q.x, 0, q.z], 0, 40); }

/* ── 106. 施工順手：放角材先跟著游標再決定長度、移動途中按 Ctrl 變複製、比原料長自動續接、樑對齊牆面、備料跟著刪減 ── */
const r10 = (v) => Math.round(v * 10) / 10;

/* 106a. 一支料放進工項；比原料長就自動續接（端面對接＋跨過接縫的補強料）。補強料放哪一面看 111 */
function spLens(total, RL) {
  if (total <= RL + 0.5) return [r10(total)]; const n = Math.ceil((total - 0.5) / RL), lens = Array(n - 1).fill(RL); let last = total - RL * (n - 1);
  if (last < Math.min(300, RL / 2)) { const two = RL + last; lens[n - 2] = Math.round(two / 2); last = two - lens[n - 2]; } lens.push(r10(last)); return lens;
}
/* 左右對稱的切法反過來還是一樣，相鄰的主料接縫會排成一條線；改成錯開的切法 */
function spStag(lens, total, RL) {
  const rev = [...lens].reverse(); if (lens.length < 2 || rev.some((v, i) => Math.abs(v - lens[i]) > 100)) return rev;
  if (lens.length === 2) { const s = Math.min(600, RL - lens[1], lens[0] - 300); if (s >= 200) return [r10(lens[0] - s), r10(lens[1] + s)]; }
  const h = Math.round(RL / 2), out = [h]; let rest = total - h; while (rest > RL + 0.5) { out.push(RL); rest -= RL; } if (rest < 300) { const two = out.pop() + rest; out.push(Math.round(two / 2)); rest = two - Math.round(two / 2); } out.push(r10(rest)); return out;
}
function longTake(raw, len) {
  const item = getCurrentItem(); pushUndoSnapshot(`取用 ${len}mm 角材`); const p = findNonOverlappingPos(item, raw.h / 2 + 60, [len / 2, raw.h / 2, raw.w / 2]), r = partAdd(item, raw, len, p, [0, 0, 0]);
  appState.selectedObjs = r.all.map(d => ({ kind: 'wood', id: d.instanceId })); appState.assemblyTool = 'translate'; saveLibraryToStorage(); renderAll(false); showToast(spSay(r, len));
}
function longRetarget(part, raw, len) {
  const item = getCurrentItem(); pushUndoSnapshot(`改長度為 ${len}mm`); const old = item.cutRequests.find(c => c.id === part.cutReqId); ruleDrop(item, [{ kind: 'wood', id: part.instanceId }]); item.assemblyItems = item.assemblyItems.filter(x => x !== part); if (old) old.qty = Math.max(cutPlaced(item, old.id), old.qty - 1); const r = partAdd(item, raw, len, part.pos, part.rot, { stepId: part.stepId }), keep = r.main[0], id = keep.instanceId; keep.instanceId = part.instanceId;
  appState.selectedObjs = r.all.map(d => ({ kind: 'wood', id: d === keep ? part.instanceId : d.instanceId })); saveLibraryToStorage(); renderAll(false); showToast(spSay(r, len)); return !!id;
}

/* 使用者自己備的數字被用量追過之前，先記下來；之後刪料最多減回這個數 */
function supOwn(x) { if (x.qty > 0 && (x.fol === undefined || x.qty !== x.fol)) x.own = x.qty; }
/* 106b. 數量跟著用量走：施工刪掉的料，加工件、原料、板材跟著減；使用者自己多備的不動（數字被手動改成比用量多，就當作是多備） */
function supFollow(x, need, min) {
  if (x.fol !== undefined && x.qty !== x.fol && (x.qty > need || x.qty <= x.own)) { delete x.own; if (x.qty > need) delete x.fol; } // 使用者自己改過數字
  if (x.fol === undefined && x.qty > need) { if (need > 0) x.own = x.qty; return 0; } const v = Math.max(min, need, x.own || 0), d = x.qty - v; x.qty = v; if (x.fol !== v) x.fol = v; return Math.max(0, d);
}
function supExtra(item) {
  const placed = item.assemblyItems.length + item.extraLayers.length; if (!placed) return null; const used = new Map(); item.assemblyItems.forEach(p => used.set(p.cutReqId, (used.get(p.cutReqId) || 0) + 1));
  const cut = item.cutRequests.reduce((n, c) => n + Math.max(0, c.qty - (used.get(c.id) || 0)), 0), raw = computeCuttingPlan(item).results.reduce((n, r) => n + (r.bins.length ? Math.max(0, r.raw.qty - r.bins.length) : 0), 0), stock = (item.stock || []).reduce((n, s) => { const u = stockUsed(item, s.id); return n + (u ? Math.max(0, s.qty - u) : 0); }, 0); return cut + raw + stock ? { cut, raw, stock } : null;
}
function supHtml(item) {
  const x = supExtra(item); if (!x) return ''; const t = [x.raw && `原料 ${x.raw} 支`, x.stock && `板材 ${x.stock} 件`].filter(Boolean).join('、'), row = (m, k, b, tip) => `<div class="card-box sup-box"><div>${m}</div><button type="button" class="btn btn-sm" data-sup-fit="${k}" title="${tip}">${b}</button></div>`;
  return (t ? row(`比裁切和施工需要的多備了 <b>${t}</b>`, 'raw', '減到剛好', '原料減到步驟 2 需要的支數，板材減到步驟 3 用到的張數。可以復原') : '') + (x.cut ? row(`步驟 2 有 <b>${x.cut} 支</b>加工件還沒放進 3D`, 'cut', '不要了，移除', '還沒放進 3D 的加工件拿掉，原料跟著減。之後還要用的話請保留。可以復原') : '');
}
function supFit(k) {
  const item = getCurrentItem(), n0 = item.rawMaterials.reduce((n, r) => n + r.qty, 0); pushUndoSnapshot(k === 'cut' ? '移除沒放的加工件' : '備料減到剛好'); const used = new Map(); item.assemblyItems.forEach(p => used.set(p.cutReqId, (used.get(p.cutReqId) || 0) + 1));
  if (k === 'cut') item.cutRequests = item.cutRequests.filter(c => { const u = used.get(c.id) || 0; if (!u) return false; c.qty = u; c.fol = u; delete c.own; return true; }); syncSticks(item);
  computeCuttingPlan(item).results.forEach(({ raw, bins }) => { if (bins.length) { raw.qty = bins.length; raw.fol = raw.qty; delete raw.own; } }); (item.stock || []).forEach(s => { const u = stockUsed(item, s.id); if (k !== 'cut' && u && !s.auto) { s.qty = u; s.fol = u; delete s.own; } });
  saveLibraryToStorage(); renderAll(false); showToast(`已減到剛好：原料 ${n0} → ${item.rawMaterials.reduce((n, r) => n + r.qty, 0)} 支`);
}
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-sup-fit]'); if (b) supFit(b.dataset.supFit); });

/* 106c. 房間的淨空範圍；樑、柱照牆面放，長度直接等於牆面淨寬 */
function roomBox(item, skip) {
  const L = (item.site || []).filter(x => !x.hide && x.id !== skip && !/樑|梁|柱/.test(x.name || '')), B = L.map(x => ({ n: x.name || '', wall: x.size[1] > Math.min(x.size[0], x.size[2]) && x.size[1] >= 1200, min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })), W = B.filter(b => b.wall), F = B.filter(b => !b.wall); if (!W.length) return null;
  const lo = [0, 2].map(a => Math.min(...B.map(b => b.min[a]))), hi = [0, 2].map(a => Math.max(...B.map(b => b.max[a]))), y = Math.min(...W.map(b => b.min[1])) + 100, t = editOrbit.target; let best = null;
  const st = Math.max(100, Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 60); const cand = []; for (let x = lo[0] + st * 0.37 + 1.3; x < hi[0]; x += st) for (let z = lo[1] + st * 0.37 + 1.3; z < hi[1]; z += st) { if (W.some(w => [0, 2].some(a => { const k = 2 - a, p = [x, y, z]; return p[k] > w.min[k] - 5 && p[k] < w.max[k] + 5 && (Math.abs(p[a] - w.min[a]) < 5 || Math.abs(p[a] - w.max[a]) < 5); }))) continue; const e = wEncl(W, [x, y, z]), over = !F.length || F.some(f => x > f.min[0] && x < f.max[0] && z > f.min[2] && z < f.max[2]) ? 1 : 0, s = e * 10 + over * 5, d = Math.hypot(x - t.x, z - t.z); if (e >= 1) cand.push({ x, z, s, d }); } cand.sort((p, q) => q.s - p.s || p.d - q.d); for (best of cand.filter((_, i) => i < 40 || i % 25 === 0)) { const r = roomAtPt(best, y, W, F, B, lo, hi); if (r) return r; } return null;
}
function roomAtPt(best, y, W, F, B, lo, hi) {
  const c = [best.x, y, best.z], slab = F.find(f => c[0] > f.min[0] && c[0] < f.max[0] && c[2] > f.min[2] && c[2] < f.max[2]), side = (a, s) => { const k = a === 0 ? 2 : 0, v = W.filter(w => c[k] > w.min[k] - 1 && c[k] < w.max[k] + 1 && (s > 0 ? w.min[a] >= c[a] : w.max[a] <= c[a])).map(w => s > 0 ? w.min[a] : w.max[a]); if (v.length) return s > 0 ? Math.min(...v) : Math.max(...v); const inset = slab && /房間/.test(slab.n) ? SITE_T : 0; return s > 0 ? (slab ? slab.max[a] - inset : hi[a ? 1 : 0]) : (slab ? slab.min[a] + inset : lo[a ? 1 : 0]); };
  const x0 = side(0, -1), x1 = side(0, 1), z0 = side(2, -1), z1 = side(2, 1), over = F.filter(f => c[0] > f.min[0] && c[0] < f.max[0] && c[2] > f.min[2] && c[2] < f.max[2]), up = over.filter(f => f.min[1] > y).map(f => f.min[1]), dn = over.filter(f => f.max[1] < y).map(f => f.max[1]), y0 = dn.length ? Math.max(...dn) : Math.min(...W.map(b => b.min[1])), y1 = up.length ? Math.min(...up) : Math.max(...W.map(b => b.max[1]));
  return x1 - x0 < 100 || z1 - z0 < 100 ? null : { x0, x1, z0, z1, y0, y1, w: x1 - x0, d: z1 - z0, h: y1 - y0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}
const SF_BEAM = [['back', '沿後牆'], ['front', '沿前牆'], ['left', '沿左牆'], ['right', '沿右牆'], ['midx', '中間（左右向）'], ['midz', '中間（前後向）']], SF_COL = [['bl', '左後角'], ['br', '右後角'], ['fl', '左前角'], ['fr', '右前角']];
function siteFit(item, x, where, quiet) {
  const R = roomBox(item, x.id); if (!R) { if (!quiet) showToast('還沒有牆，先建立房間或加一面牆', 'warning'); return false; }
  if (SF_COL.some(c => c[0] === where)) { const [a, b] = [x.size[0], x.size[2]]; x.size = [a, r10(R.h), b]; x.pos = [r10(where[1] === 'l' ? R.x0 + a / 2 : R.x1 - a / 2), r10(R.y0 + R.h / 2), r10(where[0] === 'b' ? R.z0 + b / 2 : R.z1 - b / 2)]; }
  else { const T = Math.min(x.size[0], x.size[2]), H = x.size[1], y = r10(R.y1 - H / 2), lr = ['back', 'front', 'midx'].includes(where); x.size = lr ? [r10(R.w), H, T] : [T, H, r10(R.d)]; x.pos = lr ? [r10(R.cx), y, r10(where === 'back' ? R.z0 + T / 2 : where === 'front' ? R.z1 - T / 2 : R.cz)] : [r10(where === 'left' ? R.x0 + T / 2 : where === 'right' ? R.x1 - T / 2 : R.cx), y, r10(R.cz)]; }
  x.fit = where; return true;
}
function siteFitHtml(item, x) { const L = /樑|梁/.test(x.name || '') ? SF_BEAM : /柱/.test(x.name || '') ? SF_COL : null; return !L || !(item.site || []).some(w => w !== x && /牆/.test(w.name || '')) ? '' : `<div class="site-chips site-fit">${L.map(([k, n]) => `<button type="button" class="site-chip ${x.fit === k ? 'on' : ''}" data-site-fit="${esc(x.id)}|${k}">${n}</button>`).join('')}</div>`; }
sitePanel.addEventListener('click', (e) => { const b = e.target.closest('[data-site-fit]'); if (!b) return; const [id, w] = b.dataset.siteFit.split('|'); let x; siteChanged('樑柱對齊牆面', (it) => { x = it.site.find(s => s.id === id); if (x) siteFit(it, x, w); }); if (x && SF_BEAM.some(k => k[0] === w)) showToast(`樑長 ${Math.round(Math.max(x.size[0], x.size[2]))}mm，和牆面淨寬一樣`); });

/* 106d. 放角材：一按就有一支跟著游標，先看位置；長度隨時打數字改。Shift＋點＝連續放 */
var fgLast = null; const fgBar = document.createElement('div'); fgBar.id = 'fg-bar'; editCanvasWrap.appendChild(fgBar); ['pointerdown', 'pointerup', 'click', 'dblclick', 'wheel', 'contextmenu'].forEach(t => fgBar.addEventListener(t, (e) => e.stopPropagation()));
const FG_DIR = [[0, 0, 0], [0, Math.PI / 2, 0], [0, 0, Math.PI / 2]], FG_NM = ['左右', '前後', '直立'];
function fgCan() { return !byTouch() && !window.matchMedia('(hover: none)').matches; }
function fgRaw() { const it = getCurrentItem(); return it.rawMaterials.find(r => r.id === fgLast?.rawId) || it.rawMaterials[0]; }
function fgRot() { if (fgLast.rot) return [...fgLast.rot]; const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...FG_DIR[fgLast.dir])); if (fgLast.roll) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))); const e = new THREE.Euler().setFromQuaternion(q, 'XYZ'); return [e.x, e.y, e.z]; }
function fgMesh() {
  const raw = fgRaw(), old = ghost.mesh, m = createBoxMesh(fgLast.len, raw.h, raw.w, sanitizeColor(raw.color, '#d4a373'), 0.6, 0x475569); m.userData = { fg: 1 }; m.rotation.set(...fgRot()); if (old) { m.position.copy(old.position); old.parent?.remove(old); } ghost.mesh = m; editContentGroup.add(m); m.updateMatrixWorld(true); if (ghostEvt) ghostMove(ghostEvt);
}
function fgBarDraw() {
  const it = getCurrentItem(), raw = fgRaw(), L = [...new Set(it.cutRequests.filter(c => c.rawId === raw.id && !/補強料/.test(c.name || '')).map(c => c.targetLength).reverse())].filter(v => v !== raw.length).slice(0, 5);
  fgBar.innerHTML = `<div class="fg-a"><b>${ghost.typed ? `長度 ${esc(ghost.typed)}▏` : `長度 ${fgLast.len}`} mm</b><span>${fgLast.rot ? '同上一支方向' : FG_NM[fgLast.dir] + (fgLast.dir === 2 ? '' : '向')}</span>${fgUp() ? `<button type="button" data-fg-up class="${fgLast.up ? 'on' : ''}" title="長度自動量到上面的樓板或料">頂到上面</button>` : ''}${it.rawMaterials.length > 1 ? `<select id="fg-raw" aria-label="角材種類">${it.rawMaterials.map(r => `<option value="${esc(r.id)}"${r.id === raw.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>` : ''}${[raw.length, ...L].map(v => `<button type="button" data-fg-len="${v}" class="${v === fgLast.len ? 'on' : ''}">${v === raw.length ? `整支 ${v}` : v}</button>`).join('')}</div><div class="fg-b">點一下放下 · <b>Shift＋點</b> 連續放 · 直接打數字改長度 · <b>R</b> 換方向 · <b>F</b> 翻面 · <b>Esc</b> 取消</div>`;
}
function fgStart(o = {}) {
  const it = getCurrentItem(); if (!it?.rawMaterials.length) return showToast('請先在步驟 1 新增原料', 'error'); if (appState.viewMode !== 'edit' || appState.editStep !== 3) return;
  if (ghost) endGhost(false); toSelectTool(); if (fgLast && !it.rawMaterials.some(r => r.id === fgLast.rawId)) fgLast = null; const raw = it.rawMaterials.find(r => r.id === (o.rawId || fgLast?.rawId)) || it.rawMaterials[0]; fgLast = { dir: 0, roll: 0, len: raw.length, ...fgLast, rot: null, ...o, rawId: raw.id };
  appState.selectedObjs = []; refreshStep3SelectionUI(); try { transformControls.detach(); } catch {} const r = editRenderer.domElement.getBoundingClientRect(); if (!ghostEvt || o.at) ghostEvt = o.at || { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.6, buttons: 0 }; else if (!o.keep) ghostEvt = { clientX: r.left + r.width / 2, clientY: r.top + r.height * 0.6, buttons: 0 };
  ghost = { fresh: true, typed: '', mesh: null, data: null, item: it.id }; fgMesh(); fgBarDraw(); fgBar.classList.add('show'); modeSync();
}
function fgEnd() { const g = ghost; ghost = null; g?.mesh?.parent?.remove(g.mesh); fgBar.classList.remove('show'); try { clearSnapGuides(); } catch {} modeSync(); }
function fgPlace(again, e) {
  const m = ghost.mesh, it = getCurrentItem(), raw = fgRaw(), L = fgLast.len; if (!raw) return fgEnd(); if (!(L >= 10) || (ghost.typed && Math.round(Number(ghost.typed) * 10) / 10 !== L)) return showToast('長度要在 10～20000mm 之間', 'warning'); const pos = wArr(m.position), rot = [m.rotation.x, m.rotation.y, m.rotation.z]; fgEnd();
  pushUndoSnapshot(`放角材 ${L}mm`); const r = partAdd(it, raw, L, pos, rot); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); if (r.sp.length) showToast(spSay(r, L)); if (again) fgStart({ keep: true, rot: fgLast.rot, at: e ? { clientX: e.clientX, clientY: e.clientY, buttons: 0 } : null });
}
function fgKeep() { if (!ghost?.fresh || ghost.item !== getCurrentItem()?.id || !fgRaw() || appState.viewMode !== 'edit' || appState.editStep !== 3) return false; if (ghost.mesh.parent !== editContentGroup) editContentGroup.add(ghost.mesh); return true; }
{ const _e = endGhost; endGhost = function (commit) { if (ghost?.fresh) return commit ? fgPlace(false) : fgEnd(); _e(commit); };
  const _s = startGhostFollow; startGhostFollow = function (...a) { if (ghost?.fresh) fgEnd(); return _s(...a); }; const _r = relStart; relStart = function (t) { if (ghost) endGhost(false); return _r(t); };
  const _g = ghostGuard; ghostGuard = function () { if (ghost?.fresh) { if (!fgKeep()) fgEnd(); return; } _g(); }; }
/* 點下去放料；按著 Shift 就再來一支一樣的 */
function ghostClick(e) {
  const g = ghost, again = !!e.shiftKey; if (e.button) { if (g.fresh) { fgRC = performance.now(); fgEnd(); } return; } if (g.fresh) return fgPlace(again, e); const d = g.data, rot = [g.mesh.rotation.x, g.mesh.rotation.y, g.mesh.rotation.z], at = { clientX: e.clientX, clientY: e.clientY, buttons: 0 }; endGhost(true); if (!again) return;
  if (d.instanceId) { const c = getCurrentItem().cutRequests.find(x => x.id === d.cutReqId); return fgStart({ rawId: c?.rawId, len: d.length, rot, at }); }
  addLayerToCurrentSub({ name: String(d.name || '').replace(/\s*#\d+$/, ''), w: d.w, h: d.h, d: d.d, color: d.color, opacity: d.opacity }); if (ghost) { ghost.drop = true; ghost.mesh.rotation.set(...rot); ghost.mesh.updateMatrixWorld(true); ghostMove(at); }
}
window.addEventListener('keydown', (e) => {
  if (!ghost?.fresh) return; const t = e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return; if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (e.key === 'Escape') { eat(); if (ghost.typed) { ghost.typed = ''; return fgBarDraw(); } return fgEnd(); }
  if (/^[0-9.]$/.test(e.key) || e.key === 'Backspace') { eat(); if (!ghost.typed) ghost.len0 = fgLast.len; ghost.typed = e.key === 'Backspace' ? ghost.typed.slice(0, -1) : (ghost.typed + e.key).slice(0, 6); const v = Math.round(Number(ghost.typed) * 10) / 10; if (!ghost.typed && ghost.len0) { fgLast.len = ghost.len0; fgMesh(); } else if (v >= 10 && v <= 20000) { fgLast.len = v; fgLast.up = false; fgMesh(); } return fgBarDraw(); }
  if (e.key === 'Enter') { eat(); ghost.typed = ''; return fgBarDraw(); }
  if (k === 'r') { eat(); if (fgLast.rot) fgLast.rot = null; else fgLast.dir = (fgLast.dir + 1) % 3; fgMesh(); return fgBarDraw(); }
  if (k === 'f') { eat(); fgLast.rot = null; fgLast.roll = fgLast.roll ? 0 : 1; fgMesh(); return fgBarDraw(); }
}, true);
fgBar.addEventListener('click', (e) => { if (e.target.closest('[data-fg-up]') && ghost?.fresh) { ghost.typed = ''; fgLast.up = !fgLast.up; if (ghostEvt) ghostMove(ghostEvt); return fgBarDraw(); } const b = e.target.closest('[data-fg-len]'); if (!b || !ghost?.fresh) return; ghost.typed = ''; fgLast.up = false; fgLast.len = Number(b.dataset.fgLen); fgMesh(); fgBarDraw(); });
fgBar.addEventListener('change', (e) => { if (e.target.id !== 'fg-raw' || !ghost?.fresh) return; const old = fgRaw(); fgLast.rawId = e.target.value; if (fgLast.len === old.length) fgLast.len = fgRaw().length; e.target.blur(); fgMesh(); fgBarDraw(); });

/* 106e. 移動途中按一下 Ctrl：原本那支留在原位，變成複製到新位置；再按一下切回移動 */
const bdG = new THREE.Group(); editScene.add(bdG);
function bdGhost(list) { while (bdG.children.length) { const c = bdG.children.pop(); c.geometry?.dispose?.(); c.material?.dispose?.(); } list.forEach(({ m, p }) => m.traverse(o => { if (!o.isMesh || !o.geometry) return; m.updateMatrixWorld(true); const g = new THREE.Mesh(o.geometry.clone(), new THREE.MeshBasicMaterial({ color: 0x2f7df6, transparent: true, opacity: 0.4, depthWrite: false })); g.applyMatrix4(o.matrixWorld); g.position.add(p.clone().sub(m.position)); bdG.add(g); })); }
function cloneMoved(item, rows) { // rows：{ r, d, pos, rot }（d 已經被移過就另給原本的 p0、r0），原件不動，回傳新物件；釘在料上的固定點一起複製
  const F = [...item.fasteners], own = new Set(rows.filter(x => x.r.kind === 'fastener').map(x => x.r.id)), seen = new Set();
  rows.forEach(x => { if (x.r.kind === 'fastener') return; const a = { pos: x.p0 || x.d.pos, rot: x.r0 || x.d.rot }, on = ownBox(x.r.kind, x.d, a), T = poseT(a, { pos: x.pos, rot: x.rot || x.d.rot }); F.forEach(f => { if (own.has(f.id) || !on(f.pos)) return; const p = T(f.pos), k = f.id + p; if (seen.has(k)) return; seen.add(k); const c = JSON.parse(JSON.stringify(f)); c.id = uid('fix'); c.pos = p; if (Array.isArray(c.n)) c.n = T.dir(c.n); c.stepId = appState.activeSubStepId; item.fasteners.push(c); }); });
  return rows.map(({ r, d, pos, rot }) => { const c = JSON.parse(JSON.stringify(d)); c.pos = pos.map(r10); if (rot) c.rot = rot; c.stepId = appState.activeSubStepId; if (r.kind === 'wood') { c.instanceId = uid('inst'); item.assemblyItems.push(c); return { kind: 'wood', id: c.instanceId }; } c.id = uid(r.kind === 'layer' ? 'layer' : 'fix'); (r.kind === 'layer' ? item.extraLayers : item.fasteners).push(c); return { kind: r.kind, id: c.id }; });
}
let gzCopy = null; transformControls.addEventListener('dragging-changed', (ev) => {
  if (ev.value) { gzCopy = transformControls.mode === 'translate' && transformControls.object ? { on: false, rows: appState.selectedObjs.map(r => ({ r, d: getObjectData(getCurrentItem(), r), m: relMeshOf(r) })).filter(x => x.d && x.m).map(x => ({ ...x, p0: [...x.d.pos], mp: x.m.position.clone() })) } : null; return; }
  const g = gzCopy; gzCopy = null; bdGhost([]); if (!g?.on) return; const item = getCurrentItem(), rows = g.rows.map(x => ({ r: x.r, d: getObjectData(item, x.r), p0: x.p0 })).filter(x => x.d); if (!rows.some(x => Math.hypot(...x.d.pos.map((v, i) => v - x.p0[i])) > 0.5)) return;
  const made = cloneMoved(item, rows.map(x => ({ r: x.r, d: x.d, p0: x.p0, pos: [...x.d.pos] }))); rows.forEach(x => { x.d.pos = [...x.p0]; }); appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); showToast(`已複製 ${made.length} 件，原本的留在原位`);
});
window.addEventListener('keydown', (e) => {
  if (e.key !== 'Control' || e.repeat) return; const bd = bodyDrag;
  if (bd?.on) { bd.copy = !bd.copy; bdGhost(bd.copy ? bd.group.map(x => ({ m: x.m, p: x.p00 || x.p0 })) : []); window.dispatchEvent(new PointerEvent('pointermove', { clientX: bd.ev.clientX, clientY: bd.ev.clientY, buttons: 1, pointerType: 'mouse' })); return modeSync(); }
  if (gzCopy && transformControls.dragging) { gzCopy.on = !gzCopy.on; bdGhost(gzCopy.on ? gzCopy.rows.map(x => ({ m: x.m, p: x.mp })) : []); showToast(gzCopy.on ? '複製：原本那支留在原位' : '移動'); }
}, true);

/* 106f. 複製／移動工具：對到牆就貼牆；正面、側面看時也能上下複製；游標沿著垂直線走就鎖上下 */
{ const _p = cpPick; cpPick = function (e) { if (!_p(e)) return false; const d = editCamera.getWorldDirection(new THREE.Vector3()), lk = editCamera.isOrthographicCamera && Math.abs(d.y) < 0.3 ? (Math.abs(d.x) > Math.abs(d.z) ? 0 : 2) : 1; cp.lk = lk; cp.plane = new THREE.Plane(new THREE.Vector3().setComponent(lk, 1), -cp.p0.getComponent(lk)); return true; }; }
cpMove = function (e) {
  cp.mx = e.clientX; cp.my = e.clientY; const rect = cpRay(e), B = wNow(), ms = cp.refs.map(relMeshOf).filter(Boolean), bx = ms.map(m => wMB(m)); if (!bx.length) return; const un = { min: [0, 1, 2].map(k => Math.min(...bx.map(b => b.min[k]))), max: [0, 1, 2].map(k => Math.max(...bx.map(b => b.max[k]))) };
  const q0 = new THREE.Vector3(), am = cp.lk === 1 || cp.lk === undefined ? wAim(B, cp.plane, un) : raycaster.ray.intersectPlane(cp.plane, q0) ? { q: q0 } : null, d = am ? am.q.clone().sub(cp.p0) : new THREE.Vector3(), ax = ['x', 'y', 'z'], flat = cp.lk === undefined ? 1 : cp.lk; d.setComponent(flat, 0);
  /* 游標離哪條軸線最近就鎖哪條 */
  const sc = (v) => cpScreen(cp.p0.clone().add(v), rect), tol = cp.touch ? 1e9 : 14, cand = [0, 1, 2].filter(a => a !== flat).map(a => { const s = sc(new THREE.Vector3().setComponent(a, d.getComponent(a))); return { a, px: Math.hypot(s[0] - e.clientX, s[1] - e.clientY), v: d.getComponent(a) }; });
  if (flat === 1 && !cp.touch) { const o = raycaster.ray.origin, r = raycaster.ray.direction, w = new THREE.Vector3().subVectors(o, cp.p0), den = 1 - r.y * r.y; if (den > 0.02) { const v = (w.y - w.dot(r) * r.y) / den; if (Math.abs(v) < 20000) { const s = sc(new THREE.Vector3(0, v, 0)), px = Math.hypot(s[0] - e.clientX, s[1] - e.clientY), up = Math.abs(sc(new THREE.Vector3(0, 100, 0))[1] - sc(new THREE.Vector3())[1]); if (up > 1) cand.push({ a: 1, px: px + 2, v }); } } }
  cand.sort((p, q) => p.px - q.px); let lock = e.shiftKey && cp.lock ? ax.indexOf(cp.lock) : cand[0] && cand[0].px < tol ? cand[0].a : -1; if (lock < 0 && !am) return;
  if (lock >= 0) { const c = cand.find(x => x.a === lock); if (!c) return; d.set(0, 0, 0).setComponent(lock, c.v); }
  const fr = [false, false, false]; if (B.length && !wAlt) { const r = wStop(B, bx, wArr(d), lock < 0 ? am?.order : undefined); if (r.hit) [0, 1, 2].forEach(k => { if (Math.abs(r.d[k] - d.getComponent(k)) > 0.01) { fr[k] = true; d.setComponent(k, r.d[k]); } }); }
  if (un.min[1] + d.y < Math.min(0, un.min[1])) { d.y = Math.min(0, un.min[1]) - un.min[1]; fr[1] = true; }
  [0, 1, 2].forEach(k => d.setComponent(k, fr[k] ? r10(d.getComponent(k)) : Math.round(d.getComponent(k)))); cp.butt = false;
  if (lock >= 0) { const n = ax[lock], ext = un.max[lock] - un.min[lock]; if (Math.abs(Math.abs(d[n]) - ext) <= snapTol(ms[0]) && !fr[lock]) { d[n] = Math.sign(d[n]) * r10(ext); cp.butt = true; } }
  cp.lock = lock >= 0 ? ax[lock] : null; cp.vec.copy(d); cpDraw(); cpTipShow();
};
cpCreate = function (vec, n, div) {
  const item = getCurrentItem(); pushUndoSnapshot(n > 1 ? `複製 ×${n}` : '複製'); let k0 = 0; for (let i = 1; i <= n; i++) { const k = div ? i / n : i; k0 += cloneMoved(item, cp.refs.map(r => ({ r, d: getObjectData(item, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + vec.x * k, x.d.pos[1] + vec.y * k, x.d.pos[2] + vec.z * k] }))).length; }
  appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false); try { transformControls.detach(); } catch {} return k0;
};

/* 106g. 產生骨架的視窗：有房間時，選要做哪一面，尺寸、方向、位置一次帶入 */
function roomFillHtml(px) {
  const R = roomBox(getCurrentItem()); if (!R) return ''; const w = Math.round(R.w), d = Math.round(R.d), h = Math.round(R.h), b = (n, at, v) => `<button type="button" class="site-chip" data-rf="${px}|${at}|${v.join('|')}">${n}</button>`, flat = (t) => w >= d ? [w, d, t, 90, 0] : [d, w, t, 0, 0];
  return `<div class="rf-row"><span>做在房間的</span>${b(`天花板 ${w}×${d}`, 'ceil', flat(180))}${b(`地板 ${w}×${d}`, 'floor', flat(0))}${b(`後牆 ${w}×${h}`, 'back', [w, h, 90, 0, 90])}${b(`前牆 ${w}×${h}`, 'front', [w, h, 90, 180, 90])}${b(`左牆 ${d}×${h}`, 'left', [d, h, 90, 90, 90])}${b(`右牆 ${d}×${h}`, 'right', [d, h, 90, -90, 90])}<label class="rf-h" hidden>天花完成面離地 <input class="input num" id="${px}-ath" type="number" step="10" min="100" max="${h}" value="${Math.max(100, h - 200)}"> mm</label>${rfBeamSpan(px, R)}<input type="hidden" id="${px}-at" value=""></div>`;
}
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-rf]'); if (!b) return; const [px, at, L, W, tilt, yaw, spin] = b.dataset.rf.split('|'), set = (id, v) => { const x = document.getElementById(px + id); if (x) x.value = v; }; set('-l', L); set('-w', W); set('-tilt', tilt); set('-yaw', yaw); set('-spin', spin); set('-pl', tilt); set('-at', at); const R = b.parentElement; R.querySelectorAll('[data-rf]').forEach(x => x.classList.toggle('on', x === b)); R.querySelector('.rf-h').hidden = at !== 'ceil'; });
/* 自己改了方向，就不再指定放在哪一面 */
document.addEventListener('input', (e) => { const m = /^(m-(?:fg|sf))-(?:pl|tilt|yaw|spin)$/.exec(e.target.id || ''); if (!m) return; const h = document.getElementById(m[1] + '-at'); if (h) { h.value = ''; h.parentElement.querySelectorAll('[data-rf]').forEach(x => x.classList.remove('on')); h.parentElement.querySelector('.rf-h').hidden = true; } });
{ const _p = plRead; plRead = function (px) { const v = _p(px); const dt = document.getElementById(px + '-dt')?.value; if (dt) v.two = dt === '2'; const a = document.getElementById(px + '-at'); if (a?.value) { v.at = a.value; v.atH = Number(document.getElementById(px + '-ath')?.value) || 0; } return v; }; }
/* 產生出來的骨架放在房間的哪裡；回傳要平移多少 */
function framePlace(R, pl, B, old, sheet) {
  const mid = k => (B.min[k] + B.max[k]) / 2, at = pl.at, T = at === 'ceil' && pl.trim ? pl.trim : null, v = [(T ? (T.x0 + T.x1) / 2 : R.cx) - mid(0), R.y0 - B.min[1], (T ? (T.z0 + T.z1) / 2 : R.cz) - mid(2)];
  if (at === 'ceil') v[1] = R.y0 + Math.max(100, Math.min(R.h, pl.atH || R.h - 200)) + sheet - B.min[1];
  else if (at === 'back') v[2] = R.z0 - B.min[2]; else if (at === 'front') v[2] = R.z1 - B.max[2]; else if (at === 'left') v[0] = R.x0 - B.min[0]; else if (at === 'right') v[0] = R.x1 - B.max[0];
  else if (at !== 'floor') { const hit = (dx, dz) => old.some(o => [0, 1, 2].every(k => B.max[k] + v[k] + [dx, 0, dz][k] > o.min[k] + 1 && B.min[k] + v[k] + [dx, 0, dz][k] < o.max[k] - 1)), inn = (dx, dz) => B.min[0] + v[0] + dx >= R.x0 - 1 && B.max[0] + v[0] + dx <= R.x1 + 1 && B.min[2] + v[2] + dz >= R.z0 - 1 && B.max[2] + v[2] + dz <= R.z1 + 1;
    if (hit(0, 0)) { const L = []; for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) L.push([x * 200, z * 200]); L.sort((p, q) => Math.hypot(...p) - Math.hypot(...q)); const g = L.find(([x, z]) => inn(x, z) && !hit(x, z)); if (g) { v[0] += g[0]; v[2] += g[1]; } } }
  return v;
}
/* 橫撐比一支料還長時，在中間加主料分段；優先加在面材接縫下 */
function railSplit(xs, eA, max, seams) {
  const out = [xs[0]]; let add = 0;
  for (let i = 1; i < xs.length; i++) { const b = xs[i]; let cur = out[out.length - 1];
    while (b - cur - eA > max + 0.05) { const c = seams.filter(x => x > cur + eA + 10 && x <= cur + eA + max + 0.05 && b - x - eA >= 10).pop(); if (c !== undefined) { out.push(c); cur = c; add++; continue; } const n = Math.ceil((b - cur) / (max + eA) - 1e-6), s = (b - cur) / n; for (let k = 1; k < n; k++) { out.push(cur + s * k); add++; } break; }
    out.push(b); }
  return { xs: out, add };
}

/* ── 107. 畫骨架：線可以複製、移動、等距排列；拖曳搬線、框選、Ctrl 切換複製 ── */
/*PURE*/
const skR3 = (n) => Math.round(n * 1000) / 1000;
const skMoveSeg = (s, d) => ({ a: [skR3(s.a[0] + d[0]), skR3(s.a[1] + d[1])], b: [skR3(s.b[0] + d[0]), skR3(s.b[1] + d[1])] });
const skSame = (s, t) => { const n = (p, q) => Math.abs(p[0] - q[0]) < 0.5 && Math.abs(p[1] - q[1]) < 0.5; return (n(s.a, t.a) && n(s.b, t.b)) || (n(s.a, t.b) && n(s.b, t.a)); };
/* 往某個方向最遠可以排到哪裡：同方向的線優先，沒有就到牆的內側 */
function skReach(segs, sel, dir, rects) {
  const a = dir[0] ? 0 : 1, k = 1 - a, s = dir[a], S = [...sel].map(i => segs[i]), P = S.flatMap(x => [x.a, x.b]), from = s > 0 ? Math.max(...P.map(p => p[a])) : Math.min(...P.map(p => p[a])), lo = Math.min(...P.map(p => p[k])), hi = Math.max(...P.map(p => p[k]));
  /* 先找和選到的線連在一起的那個框；同一個框裡取最遠的對邊，不同框的取最近的，而且都不越過牆 */
  const on = (p, x) => { const vx = x.b[0] - x.a[0], vy = x.b[1] - x.a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((p[0] - x.a[0]) * vx + (p[1] - x.a[1]) * vy) / L2)); return Math.hypot(x.a[0] + vx * t - p[0], x.a[1] + vy * t - p[1]) < 1; }, meet = (x, y) => on(x.a, y) || on(x.b, y) || on(y.a, x) || on(y.b, x), grp = new Set(sel); for (let go = true; go;) { go = false; segs.forEach((x, i) => { if (!grp.has(i) && [...grp].some(j => meet(x, segs[j]))) { grp.add(i); go = true; } }); }
  let line = null, wall = null, near = null; segs.forEach((x, i) => { if (sel.has(i) || Math.abs(x.a[a] - x.b[a]) > 0.5 || Math.abs(x.a[k] - x.b[k]) < 1) return; const l = Math.min(x.a[k], x.b[k]), h = Math.max(x.a[k], x.b[k]); if (h <= lo + 1 || l >= hi - 1) return; const d = (x.a[a] - from) * s; if (d <= 1) return; if (grp.has(i)) { if (line === null || d > line) line = d; } else if (near === null || d < near) near = d; });
  rects.filter(r => !r.face).forEach(r => { const l = k ? r.y0 : r.x0, h = k ? r.y1 : r.x1; if (h <= lo + 1 || l >= hi - 1) return; const d = ((s > 0 ? (a ? r.y0 : r.x0) : (a ? r.y1 : r.x1)) - from) * s; if (d > 1 && (wall === null || d < wall)) wall = d; });
  const lim = wall === null ? Infinity : wall + 60; if (line === null || line > lim) line = near !== null && near <= lim ? near : null; return line !== null ? { d: line, line: true } : wall !== null ? { d: wall, line: false } : null;
}
/* 排列的位移清單 */
function skArrSteps(ar, reach) {
  if (ar.mode === 'fix') { const n = Math.max(0, Math.min(200, Math.round(ar.n))); return ar.gap >= 1 ? Array.from({ length: n }, (_, i) => (i + 1) * ar.gap) : []; }
  const D = ar.D, n = D > 0 && ar.max >= 1 ? Math.min(200, Math.ceil(D / ar.max - 1e-6)) : 0; if (n < 1) return []; const c0 = ar.c0 || 0, c1 = reach?.line && Math.abs(reach.d - D) < 1 ? ar.c1 || 0 : 0, S = D + c1 - c0, m = S > 0 ? Math.min(200, Math.ceil(S / ar.max - 1e-6)) : n; if (S > 0 && (c0 || c1)) { const o = Array.from({ length: m }, (_, i) => skR3(c0 + (i + 1) * S / m)); if (c1) o.pop(); else if (m) o[m - 1] = D; return o; } const out = Array.from({ length: n }, (_, i) => skR3((i + 1) * D / n)); if (reach?.line && Math.abs(reach.d - D) < 1) out.pop(); return out;
}
/*END*/
const SK_DIRS = { r: [1, 0], l: [-1, 0], u: [0, 1], d: [0, -1] };
function skStop() { if (!sk) return; sk.mv = sk.ar = sk.pd = sk.dg = null; skWin.querySelector('#sk-ar')?.remove(); }
function skPicked() { return [...sk.sel].filter(i => sk.segs[i]); }
/* 沒有選線就用剛畫好的那條（或那個矩形） */
function skReady(kind) {
  if (!skPicked().length && sk.undo.length) { let n = 0; try { n = sk.segs.length - JSON.parse(sk.undo[sk.undo.length - 1]).length; } catch {} if (n > 0 && sk.tool !== 'select') { const s = new Set(Array.from({ length: n }, (_, i) => sk.segs.length - 1 - i)); skTool('select'); sk.sel = s; } }
  if (sk.tool !== 'select') { const s = new Set(sk.sel); skTool('select'); sk.sel = s; } skStop(); if (skPicked().length) return true; sk.pd = kind; skDraw(); return false;
}
function skAct(k) { if (k === 'array') { if (skReady(k)) skArOpen(); return; } if (!skReady(k)) return; sk.mv = { copy: k === 'copy', base: null, d: null }; skDraw(); }
function skPut(list, label) { const add = []; list.forEach(s => { if (!sk.segs.some(t => skSame(s, t)) && !add.some(t => skSame(s, t))) add.push(s); }); if (!add.length) { showToast('那個位置已經有線了', 'warning'); return 0; } skPush(); sk.segs.push(...add); skSide(); if (label) showToast(`${label} ${add.length} 條`); return add.length; }
function skMvDone(d) {
  const mv = sk.mv; if (!mv || !d || Math.hypot(...d) < 1) return; const src = skPicked();
  if (mv.copy) { const n = skPut(src.map(i => skMoveSeg(sk.segs[i], d))); if (n) mv.last = { d: [...d], n: 1, lv: sk.undo.length }; if (mv.drag) sk.mv = null; }
  else { skPush(); src.forEach(i => { sk.segs[i] = skMoveSeg(sk.segs[i], d); }); sk.mv = null; skSide(); } skDraw();
}
/* 放好一條之後打 x5：同間距共排 5 條；/5：中間等分成 5 段 */
function skMvTyped() {
  const mv = sk.mv, t = sk.typed; sk.typed = ''; let m; if (mv.last && mv.last.lv === sk.undo.length && (m = /^[xX*](\d{1,3})$/.exec(t) || /^(\d{1,3})[xX*]$/.exec(t) || /^\/(\d{1,3})$/.exec(t))) { const div = t[0] === '/', n = Math.max(1, Math.min(200, +m[1])), d = mv.last.d, sel = new Set(sk.sel); sk.segs = JSON.parse(sk.undo.pop()); sk.sel = sel; const src = skPicked(); const L = []; for (let i = 1; i <= n; i++) src.forEach(j => L.push(skMoveSeg(sk.segs[j], d.map(v => v * (div ? i / n : i))))); skPut(L, '已複製'); sk.mv = null; return skDraw(); }
  const L = Number(t); if (!(L >= 1)) return skDraw(); const d = mv.d && Math.hypot(...mv.d) > 0.5 ? mv.d : [1, 0], n = Math.hypot(...d); if (!mv.base) mv.base = [0, 0]; skMvDone([d[0] / n * L, d[1] / n * L]);
}
/* 剛放好的那一組：改距離、改成連排幾條 */
function skMvRedo(dist, n) {
  const mv = sk.mv, l = mv?.last; if (!l || l.lv !== sk.undo.length) return; const L0 = Math.hypot(...l.d) || 1, d = l.d.map(v => skR3(v / L0 * Math.max(1, dist))); n = Math.max(1, Math.min(200, Math.round(n))); const sel = new Set(sk.sel); sk.segs = JSON.parse(sk.undo.pop()); sk.sel = sel; const src = skPicked(), L = [];
  for (let i = 1; i <= n; i++) src.forEach(j => L.push(skMoveSeg(sk.segs[j], d.map(v => v * i)))); const ok = skPut(L); mv.last = ok ? { d, n, lv: sk.undo.length } : null; skSide(); skDraw();
}
function skHit(mx, my, r) { let hit = -1, bd = r; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b), vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((mx - a[0]) * vx + (my - a[1]) * vy) / L2)), d = Math.hypot(a[0] + vx * t - mx, a[1] + vy * t - my); if (d < bd) { bd = d; hit = i; } }); return hit; }
function skMvSnap(mx, my, e) { const mv = sk.mv; sk._skip = !mv.copy && !!mv.base; const s = skSnap(mx, my, mv.base, e); sk._skip = false; if (!mv.base || s.kind === '端點' || s.kind === '線上') return s;
  const w = skWp(mx, my), g = e?.altKey ? 1 : 10, st = (k) => skR3(mv.base[k] + Math.round((w[k] - mv.base[k]) / g) * g); if (!s.gx && s.lock !== 'v') s.p[0] = st(0); if (!s.gy && s.lock !== 'h') s.p[1] = st(1); return s; }
/* 選取工具的滑鼠操作：點選、Shift 加選、按住線拖曳＝移動（Ctrl＝複製）、空白處拖曳＝框選 */
function skSelDown(e, mx, my) {
  if (sk.ar) { const h = skHit(mx, my, 8); if (h < 0) return; if (e.shiftKey) { if (sk.sel.has(h)) sk.sel.delete(h); else sk.sel.add(h); } else sk.sel = new Set([h]); return skPicked().length ? skArOpen() : (skStop(), skDraw()); }
  if (sk.mv && !sk.mv.drag) { const s = skMvSnap(mx, my, e); if (!sk.mv.base) { sk.mv.base = [...s.p]; sk.mv.d = [0, 0]; return skDraw(); } return skMvDone([s.p[0] - sk.mv.base[0], s.p[1] - sk.mv.base[1]]); }
  const h = skHit(mx, my, 8);
  if (sk.pd) { if (h < 0) return showToast('請點在一條線上', 'warning'); const k = sk.pd; sk.sel = new Set([h]); sk.pd = null; if (k === 'array') return skArOpen(); sk.mv = { copy: k === 'copy', base: [...skSnap(mx, my, null, e).p], d: [0, 0] }; return skDraw(); }
  try { skCv().setPointerCapture(e.pointerId); } catch {}
  if (h < 0) { if (!e.shiftKey) sk.sel.clear(); sk.dg = { box: [mx, my, mx, my], add: e.shiftKey }; return skDraw(); }
  if (e.shiftKey) { if (sk.sel.has(h)) sk.sel.delete(h); else sk.sel.add(h); return skDraw(); } if (!sk.sel.has(h)) sk.sel = new Set([h]); else if (sk.sel.size > 1) sk.dg0 = h; sk.dg = { x: mx, y: my, base: [...skSnap(mx, my, null, e).p], copy: e.ctrlKey }; skDraw();
}
function skSelMove(e) {
  const [mx, my] = skPoint(e), g = sk.dg; if (g && !e.buttons) { sk.dg = null; if (sk.mv?.drag) sk.mv = null; return skDraw(); }
  if (g?.box) { g.box[2] = mx; g.box[3] = my; return skDraw(); } if (g && !sk.mv && Math.hypot(mx - g.x, my - g.y) > 5) sk.mv = { copy: g.copy, base: g.base, d: [0, 0], drag: true };
  const mv = sk.mv; if (!mv) { const c = skCv(); if (c) c.style.cursor = skHit(mx, my, 8) >= 0 ? 'var(--cur-move, move)' : 'var(--cur-arrow)'; return; } sk.snap = skMvSnap(mx, my, e); if (mv.base) mv.d = [sk.snap.p[0] - mv.base[0], sk.snap.p[1] - mv.base[1]]; skDraw();
}
function skSelUp() {
  const g = sk.dg; if (!g) return; sk.dg = null; if (sk.mv?.drag) { const d = sk.mv.d; if (d && Math.hypot(...d) >= 1) skMvDone(d); sk.mv = null; return skDraw(); }
  if (g.box) { const [x0, y0, x1, y1] = g.box; if (Math.hypot(x1 - x0, y1 - y0) > 5) { const L = Math.min(x0, x1), R = Math.max(x0, x1), T = Math.min(y0, y1), B = Math.max(y0, y1), cross = x1 < x0, inn = (p) => p[0] >= L && p[0] <= R && p[1] >= T && p[1] <= B; sk.segs.forEach((s, i) => { const a = skS(s.a), b = skS(s.b); let ok = inn(a) && inn(b); if (!ok && cross) for (let k = 0; k <= 40 && !ok; k++) ok = inn([a[0] + (b[0] - a[0]) * k / 40, a[1] + (b[1] - a[1]) * k / 40]); if (ok) sk.sel.add(i); }); } }
  skDraw();
}
/* 等距排列的小面板 */
/* 外圈的料往內或往外長時，料的中心不在線上；等分要用中心去算 */
function skArOff(R, dir) {
  const v = SK_DIRS[dir], a = v[0] ? 0 : 1, s = v[a], hw = skDims().W / 2, e = sk.opts.edge === 'outer' ? -1 : sk.opts.edge === 'inner' ? 1 : 0, P = sk.segs.flatMap(x => [x.a, x.b]).map(p => p[a]), lo = Math.min(...P), hi = Math.max(...P), off = (p) => !e || hi - lo < 1 ? 0 : Math.abs(p - hi) < 0.5 ? hw * e : Math.abs(p - lo) < 0.5 ? -hw * e : 0;
  const S = skPicked().map(i => sk.segs[i]).filter(x => Math.abs(x.a[a] - x.b[a]) < 0.5); if (!S.length) return { c0: 0, c1: 0 }; const from = s > 0 ? Math.max(...S.map(x => x.a[a])) : Math.min(...S.map(x => x.a[a])), r = R[dir]; return { c0: off(from) * s, c1: r?.line ? off(from + s * r.d) * s : 0 };
}
function skArOpen() {
  const src = skPicked(); if (!src.length) return; const keep = sk.arKeep || {}, R = {}; Object.entries(SK_DIRS).forEach(([k, v]) => { R[k] = skReach(sk.segs, sk.sel, v, skSite()); }); const S = src.map(i => sk.segs[i]), hz = S.filter(s => Math.abs(s.a[1] - s.b[1]) < 0.5).length * 2 > S.length, two = hz ? ['u', 'd'] : ['r', 'l'], best = [...two].sort((p, q) => (R[q]?.d || 0) - (R[p]?.d || 0))[0];
  sk.mv = null; sk.ar = { dir: best, mode: keep.mode || (R[best] ? 'fit' : 'fix'), gap: keep.gap || 455, n: keep.n || 3, max: keep.max || 455, D: Math.round((R[best]?.d || 1820) * 10) / 10, R, ...skArOff(R, best) }; skArDraw(); skDraw();
}
function skArDraw() {
  let el = skWin.querySelector('#sk-ar'); if (!el) { el = document.createElement('div'); el.id = 'sk-ar'; skWin.querySelector('.sk-cv-wrap').appendChild(el); } const a = sk.ar, r = a.R[a.dir], num = (k, t, v) => `<label>${t}<input type="text" inputmode="decimal" data-skar="${k}" value="${v}"><em>${k === 'n' ? '條' : 'mm'}</em></label>`;
  el.innerHTML = `<div class="ar-h"><b>等距排列 ${skPicked().length} 條線</b><button type="button" data-skq="x" aria-label="取消">✕</button></div><div class="ar-d"><span>往</span>${[['l', '← 左'], ['r', '右 →'], ['u', '↑ 上'], ['d', '↓ 下']].map(([k, n]) => `<button type="button" data-skq="d${k}" class="${a.dir === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="ar-d"><button type="button" data-skq="mfit" class="${a.mode === 'fit' ? 'on' : ''}">平均排滿</button><button type="button" data-skq="mfix" class="${a.mode === 'fix' ? 'on' : ''}">固定間距</button></div>${a.mode === 'fit' ? num('D', r ? (r.line ? '到對面那條線' : '到牆面') : '排到多遠', a.D) + num('max', '間距不超過', a.max) : num('gap', '間距（中心到中心）', a.gap) + num('n', '再加', a.n)}<div class="ar-s" id="sk-ar-s"></div><div class="ar-b">${a.mode === 'fix' && r ? '<button type="button" data-skq="full">排到底</button>' : ''}<button type="button" class="pri" data-skq="ok">加上去</button></div>`; skArSum();
}
function skArSum() { const s = skWin.querySelector('#sk-ar-s'); if (!s) return; const st = skArrSteps(sk.ar, sk.ar.R[sk.ar.dir]), n = skPicked().length; s.textContent = st.length ? `加 ${st.length * n} 條，料中心間距 ${Math.round((st.length > 1 ? st[1] - st[0] : st[0] - (sk.ar.mode === 'fit' ? sk.ar.c0 || 0 : 0)) * 10) / 10} mm` : '照這個數字不需要再加線'; }
function skArList() { const a = sk.ar, v = SK_DIRS[a.dir], src = skPicked().map(i => sk.segs[i]); return skArrSteps(a, a.R[a.dir]).flatMap(t => src.map(s => skMoveSeg(s, [v[0] * t, v[1] * t]))); }
function skArOk() { const L = skArList(); if (!L.length) return showToast('照這個數字不需要再加線', 'warning'); const a = sk.ar; if (!skPut(L, '已排列，加了')) return; sk.arKeep = { mode: a.mode, gap: a.gap, n: a.n, max: a.max }; skStop(); skDraw(); }
skWin.addEventListener('input', (e) => { const k = e.target.dataset?.skar; if (!k || !sk?.ar) return; const v = Number(e.target.value.trim()); if (isFinite(v)) { sk.ar[k] = Math.max(0, v); skArSum(); skDraw(); } });
skWin.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-skar]')) e.target.select(); });
skWin.addEventListener('click', (e) => { const b = e.target.closest('[data-skq]'); if (!b || !sk?.ar) return; const k = b.dataset.skq, a = sk.ar; if (k === 'x') { skStop(); return skDraw(); } if (k === 'ok') return skArOk(); if (k === 'full') a.n = Math.max(1, Math.floor((a.R[a.dir].d - 1) / Math.max(1, a.gap))); else if (k[0] === 'd') { a.dir = k[1]; const r = a.R[a.dir]; a.D = r ? Math.round(r.d * 10) / 10 : 0; Object.assign(a, skArOff(a.R, a.dir)); } else a.mode = k.slice(1); skArDraw(); skDraw(); });
/* 預覽 */
function skGhostDraw(g, stat) {
  const L = sk.ar ? skArList() : sk.mv?.d && Math.hypot(...sk.mv.d) >= 1 ? skPicked().map(i => skMoveSeg(sk.segs[i], sk.mv.d)) : []; if (L.length) { g.save(); g.strokeStyle = '#2563eb'; g.lineWidth = 2; g.setLineDash([7, 5]); L.forEach(s => { const a = skS(s.a), b = skS(s.b); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }); g.restore(); }
  const mv = sk.mv; if (mv) { if (sk.snap) { const p = skS(sk.snap.p); if (mv.base) { const a = skS(mv.base); g.save(); g.setLineDash([3, 4]); g.strokeStyle = '#16a34a'; g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.lineTo(...p); g.stroke(); g.restore(); } g.fillStyle = '#16a34a'; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); } stat = !mv.base ? `${mv.copy ? '複製' : '移動'}：點一下當作抓的位置` : `${mv.copy ? '複製' : '移動'} ${Math.round(Math.hypot(...(mv.d || [0, 0])))} mm`; }
  if (sk.dg?.box) { const b = sk.dg.box; g.save(); g.setLineDash(b[2] < b[0] ? [5, 4] : []); g.strokeStyle = '#2563eb'; g.fillStyle = 'rgba(37,99,235,.08)'; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.restore(); } return stat;
}
function skHintSel() {
  const mv = sk.mv; if (sk.pd) return `點要${{ copy: '複製', move: '移動', array: '排列' }[sk.pd]}的線`; if (sk.ar) return '藍色虛線是排列後的樣子。Enter 加上去 · Esc 取消'; if (mv) return mv.last && mv.copy ? '再點一下繼續放 · 打 x5 排成 5 條等距 · /5 平均分 5 段 · Esc 結束' : `${mv.base ? '點一下放下，或打距離按 Enter' : '點一個位置當抓點'} · Ctrl 切換複製／移動 · Esc 取消`;
  return sk.sel.size ? `已選 ${sk.sel.size} 條：按住拖曳移動（Ctrl 複製） · C 複製 · A 等距排列 · Delete 刪除` : '點線選取（Shift 多選），空白處拖曳可以框選';
}
function skKey(e, inField) {
  const k = e.key.toLowerCase(), stop = () => { e.preventDefault(); return true; }; const tg = e.target; if (e.key === 'Enter' && tg.matches?.('[data-skv],[data-skm]')) { stop(); tg.blur(); return true; } const other = inField && tg.type !== 'radio' && !tg.dataset?.skar; if (sk.ar && e.key === 'Enter' && !other) { stop(); skArOk(); return true; } if (sk.ar && e.key === 'Escape' && !other) { stop(); skStop(); skDraw(); return true; } if (inField && e.target.type !== 'radio') return false;
  if (e.key === 'Control' && sk.mv && !e.repeat) { sk.mv.copy = !sk.mv.copy; skDraw(); return true; }
  if ((e.ctrlKey || e.metaKey) && k === 'a') { stop(); skStop(); if (sk.tool !== 'select') skTool('select'); sk.sel = new Set(sk.segs.map((_, i) => i)); skDraw(); return true; }
  if ((e.ctrlKey || e.metaKey) && (k === 'c' || k === 'v' || k === 'd')) { stop(); skAct('copy'); return true; } if (e.ctrlKey || e.metaKey) return false;
  if (sk.mv) { if (/^[0-9.xX*\/]$/.test(e.key)) { stop(); if (sk.typed.length < 8) sk.typed += e.key; skDraw(); return true; } if (e.key === 'Backspace' || e.key === 'Delete') { stop(); sk.typed = sk.typed.slice(0, -1); skDraw(); return true; } if (e.key === 'Enter') { stop(); if (sk.typed) skMvTyped(); else if (sk.mv.last) { skStop(); skDraw(); } return true; } if (e.key === 'Escape') { stop(); if (sk.typed) sk.typed = ''; else skStop(); skDraw(); return true; } }
  if (sk.pd && e.key === 'Escape') { stop(); skStop(); skDraw(); return true; }
  if (k === 'c' || k === 'm' || k === 'a') { stop(); sk.chain = sk.chain0 = null; skAct(k === 'c' ? 'copy' : k === 'm' ? 'move' : 'array'); return true; } return false;
}
{ const _t = skTool; skTool = function (t) { skStop(); _t(t); }; const _u = skUndo; skUndo = function () { skStop(); _u(); };
  const _p = skPickAt; skPickAt = function (mx, my, bd, add) { if (sk.ar) return; _p(mx, my, bd, add); if (sk.pd && skPicked().length) { const k = sk.pd; sk.pd = null; skAct(k); } };
  /* 手機：選好線後按「複製」，手指按住拖就跟著走，放開就放下 */
  const _h = skTouch, fake = (type, p) => ({ type, pointerId: p.id, isPrimary: true, pointerType: 'touch', clientX: p.x, clientY: p.y, preventDefault() {} }); let one = null, pin = false;
  skTouch = function (e) {
    if (pin) { _h(e); if ((e.type === 'pointerup' || e.type === 'pointercancel') && (e.isPrimary || !one)) { one = null; pin = false; } return; }
    if (sk.tool !== 'select' || !sk.mv) { one = null; return _h(e); } const mv = sk.mv, TE = { pointerType: 'touch' };
    /* 第二指放下：不放線，改成兩指縮放 */
    if (e.type === 'pointerdown' && !e.isPrimary) { mv.t = false; mv.base = mv.d = null; sk.snap = null; if (one) _h(fake('pointerdown', one)); pin = true; return _h(e); } if (!e.isPrimary) return;
    const [x, y] = skPoint(e);
    if (e.type === 'pointerdown') { e.preventDefault(); try { skCv().setPointerCapture(e.pointerId); } catch {} one = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (document.activeElement?.closest?.('#sk-touch')) document.activeElement.blur();
      /* 抓離手指最近的端點，放的時候那個端點會吸附 */
      let b = null; skPicked().forEach(i => [sk.segs[i].a, sk.segs[i].b].forEach(p => { const s = skS(p), d = Math.hypot(s[0] - x, s[1] - y); if (!b || d < b.d) b = { d, p, s }; })); if (!b) return; mv.base = [...b.p]; mv.o = [b.s[0] - x, b.s[1] - y]; mv.d = [0, 0]; mv.t = true; return; }
    if (!mv.t) return; if (e.type === 'pointermove') { one = { id: e.pointerId, x: e.clientX, y: e.clientY }; const s = skMvSnap(x + mv.o[0], y + mv.o[1], TE); sk.snap = s; mv.d = [s.p[0] - mv.base[0], s.p[1] - mv.base[1]]; return skDraw(); }
    mv.t = false; one = null; sk.snap = null; if (e.type === 'pointercancel') { mv.d = mv.base = null; return skDraw(); } const d = mv.d; mv.base = null; if (d && Math.hypot(...d) >= 10) { skMvDone(d); if (sk.mv) sk.mv.d = null; } else { mv.d = null; } skDraw(); }; }
/* 手機：放好之後在上面那一列改距離、改條數 */
skWin.addEventListener('change', (e) => { const k = e.target.dataset?.skm; if (!k || !sk?.mv?.last) return; const v = Number(e.target.value.trim()), l = sk.mv.last; if (!(v >= 1)) return skDraw(); skMvRedo(k === 'd' ? v : Math.hypot(...l.d), k === 'n' ? v : l.n); });
skWin.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-skm]')) e.target.select(); });
/* ── 108. 固定點、備忘、尺寸線跟著料走；刪掉模數橫撐就解除連動；板材裁片合併算張數；房間讀回來；整組旋轉 ── */

/* 108a. 某個點在不在這支料（或這片板）身上，容許 2mm */
function ownBox(kind, d, pose) {
  const P = pose || d, h = kind === 'wood' ? [d.length / 2 + 2, d.h / 2 + 2, d.w / 2 + 2] : [d.w / 2 + 2, d.h / 2 + 2, d.d / 2 + 2], inv = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(P.rot || [0, 0, 0]))).invert(), v = new THREE.Vector3();
  return (p) => { v.set(p[0] - P.pos[0], p[1] - P.pos[1], p[2] - P.pos[2]).applyQuaternion(inv); return Math.abs(v.x) <= h[0] && Math.abs(v.y) <= h[1] && Math.abs(v.z) <= h[2]; };
}
/* 從舊的位置方向換到新的位置方向 */
function poseT(a, b) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(b.rot || [0, 0, 0]))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(a.rot || [0, 0, 0]))).invert());
  const T = (p) => { const v = new THREE.Vector3(p[0] - a.pos[0], p[1] - a.pos[1], p[2] - a.pos[2]).applyQuaternion(q); return [r10(b.pos[0] + v.x), r10(b.pos[1] + v.y), r10(b.pos[2] + v.z)]; };
  T.dir = (n) => { const v = new THREE.Vector3(...n).applyQuaternion(q); return [v.x, v.y, v.z]; }; return T;
}
/* 動手之前記下每支料的位置，存檔時看哪些料動了，把釘在它身上的固定點、備忘、尺寸線端點一起帶過去。拖曳、方向鍵、輸入座標、旋轉、貼齊都走這裡 */
let ownCap = null;
const ownDims = (k, d) => k === 'wood' ? [d.length, d.h, d.w] : [d.w, d.h, d.d], ownSame = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 0.02);
function ownCatch(item) {
  if (!item || !(item.fasteners.length + (item.notes || []).length + (item.dims || []).length)) return null; const P = new Map(), rec = (k, id, d) => P.set(k + id, { pos: [...d.pos], rot: [...(d.rot || [0, 0, 0])], dm: ownDims(k, d) });
  item.assemblyItems.forEach(d => rec('wood', d.instanceId, d)); item.extraLayers.forEach(d => rec('layer', d.id, d));
  return { item, P, F: new Map(item.fasteners.map(f => [f.id, [...f.pos]])), N: new Map((item.notes || []).map(n => [n.id, Array.isArray(n.pos) ? [...n.pos] : null])), D: new Map((item.dims || []).map(d => [d.id, [[...d.a], [...d.b]]])) };
}
function ownFollow() {
  const c = ownCap; if (!c) return 0; if (typeof gzCopy !== 'undefined' && gzCopy?.on) return 0; ownCap = null; const item = getCurrentItem(); if (item !== c.item) return 0; let n = 0; const mv = [];
  const look = (k, id, d) => { const o = c.P.get(k + id); if (!o || !ownSame(o.dm, ownDims(k, d)) || (ownSame(o.pos, d.pos) && ownSame(o.rot, d.rot || [0, 0, 0]))) return; mv.push({ on: ownBox(k, d, o), T: poseT(o, d) }); };
  item.assemblyItems.forEach(d => look('wood', d.instanceId, d)); item.extraLayers.forEach(d => look('layer', d.id, d)); if (!mv.length) return 0;
  item.fasteners.forEach(f => { const o = c.F.get(f.id); if (!o || !ownSame(o, f.pos)) return; const m = mv.find(x => x.on(o)); if (!m) return; f.pos = m.T(o); if (Array.isArray(f.n)) f.n = m.T.dir(f.n); n++; });
  (item.notes || []).forEach(t => { const o = c.N.get(t.id); if (!o || !ownSame(o, t.pos)) return; const m = mv.find(x => x.on(o)); if (m) { t.pos = m.T(o); n++; } });
  (item.dims || []).forEach(d => { const o = c.D.get(d.id); if (!o) return; ['a', 'b'].forEach((k, i) => { if (!ownSame(o[i], d[k])) return; const m = mv.find(x => x.on(o[i])); if (m) { d[k] = m.T(o[i]); n++; } }); });
  return n;
}
{ const _p = pushUndoSnapshot; pushUndoSnapshot = function (l) { _p(l); try { ownCap = ownCatch(getCurrentItem()); } catch { ownCap = null; } };
  const _s = saveLibraryToStorage; saveLibraryToStorage = function () { let n = 0; try { n = ownFollow(); } catch (e) { console.error(e); } const r = _s(); if (n) queueMicrotask(() => { if (appState.viewMode === 'edit' && appState.editStep === 3 && !transformControls.dragging && !bodyDrag) buildEditScene(false); }); return r; };
  const _u = performUndo; performUndo = function () { ownCap = null; _u(); }; const _r = performRedo; performRedo = function () { ownCap = null; _r(); }; }

/* 108b. 刪掉自動排列裡的料：那一組改成不再自動排，其他料留在原位（不然刪掉的會自己長回來） */
function ruleDrop(item, refs) {
  const R = item.modRules || []; if (!R.length) return 0; const w = new Set(refs.filter(r => r.kind === 'wood').map(r => r.id)), l = new Set(refs.filter(r => r.kind === 'layer').map(r => r.id)), key = (r) => r.first + '|' + r.last;
  const hit = new Set(R.filter(r => !w.has(r.first) && !w.has(r.last) && ((r.mids || []).some(i => w.has(i)) || (r.blockIds || []).some(i => w.has(i)) || (r.layerIds || []).some(i => l.has(i)))).map(key)); if (hit.size) item.modRules = R.filter(r => !hit.has(key(r))); return hit.size;
}
deleteSelectedObjects = function () {
  const sel = [...appState.selectedObjs]; if (!sel.length) return; const item = getCurrentItem(); pushUndoSnapshot(`移除 ${sel.length} 個物件`); const un = ruleDrop(item, sel), K = new Set(sel.map(r => r.kind + r.id)), gone = [], stay = [];
  item.assemblyItems.forEach(d => (K.has('wood' + d.instanceId) ? gone : stay).push(['wood', d])); item.extraLayers.forEach(d => (K.has('layer' + d.id) ? gone : stay).push(['layer', d]));
  const gb = gone.map(([k, d]) => ownBox(k, d)), lost = (p) => gb.some(b => b(p)) && !stay.some(([k, d]) => ownBox(k, d)(p)); let nf = 0;
  item.fasteners = item.fasteners.filter(f => { if (K.has('fastener' + f.id)) return false; if (!gb.length || !lost(f.pos)) return true; nf++; return false; }); if (Array.isArray(item.dims) && gb.length) item.dims = item.dims.filter(d => !lost(d.a) && !lost(d.b));
  item.assemblyItems = item.assemblyItems.filter(d => !K.has('wood' + d.instanceId)); item.extraLayers = item.extraLayers.filter(d => !K.has('layer' + d.id)); appState.selectedObjs = []; saveLibraryToStorage(); renderAll(false);
  const t = [nf && `連同上面的 ${nf} 個固定點`, un && '這一排改成不再自動排列，其他料留在原位'].filter(Boolean).join('；'); if (byTouch() || t) showToast(`已移除 ${sel.length} 件${t ? '；' + t : ''}`);
};
duplicateSelectedObjects = function () {
  if (!appState.selectedObjs.length) return; const item = getCurrentItem(), err = checkWoodStockForCopies(item, appState.selectedObjs, 1); if (err) return showToast(err, 'error'); pushUndoSnapshot('複製選取物件');
  const made = cloneMoved(item, appState.selectedObjs.map(r => ({ r, d: getObjectData(item, r) })).filter(x => x.d).map(x => ({ ...x, pos: [x.d.pos[0] + 60, x.d.pos[1], x.d.pos[2] + 60] }))); appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); showToast(`已複製 ${made.length} 件`);
};

/* 108c. 板材用量：裁成小片的，拼得進同一張原板就算同一張（鋸路 3mm） */
const PACK_K = 3, shPackMemo = new Map();
function sheetPack(W, H, list) {
  const sheets = []; [...list].sort((a, b) => b[0] * b[1] - a[0] * a[1]).forEach(([a, b]) => {
    let best = null; sheets.forEach((s, si) => s.forEach((r, ri) => [[a, b], [b, a]].forEach(([w, h]) => { if (w > r[0] + 0.05 || h > r[1] + 0.05) return; const k = Math.min(r[0] - w, r[1] - h); if (!best || k < best.k) best = { k, si, ri, w, h }; })));
    if (!best) { sheets.push([[W, H]]); const t = a <= W + 0.05 && b <= H + 0.05; best = { si: sheets.length - 1, ri: 0, w: t ? a : b, h: t ? b : a }; }
    const s = sheets[best.si], [rw, rh] = s.splice(best.ri, 1)[0], lw = rw - best.w - PACK_K, lh = rh - best.h - PACK_K, cut = lw < lh ? [[lw, best.h], [rw, lh]] : [[lw, rh], [best.w, lh]]; cut.forEach(r => { if (r[0] > 10 && r[1] > 10) s.push(r); });
  }); return sheets.length;
}
function stockPieces(item, id) { return item.extraLayers.filter(l => l.stockId === id).length; }
stockUsed = function (item, id) {
  const L = item.extraLayers.filter(l => l.stockId === id), st = (item.stock || []).find(x => x.id === id); if (!st || L.length < 2) return L.length; const S = [st.w, st.h, st.d].sort((a, b) => a - b); let full = 0; const small = [];
  L.forEach(l => { const d = [l.w, l.h, l.d].sort((a, b) => a - b); if (Math.abs(d[0] - S[0]) > 0.05 || d[2] > S[2] + 0.05 || d[1] > S[1] + 0.05 || (d[1] > S[1] - 10 && d[2] > S[2] - 10)) full++; else small.push([d[1], d[2]]); }); if (small.length < 2) return full + small.length;
  const key = S.join() + '|' + small.map(x => x.join('x')).sort().join(); let n = shPackMemo.get(key); if (n === undefined) { n = sheetPack(S[1], S[2], small); if (shPackMemo.size > 60) shPackMemo.clear(); shPackMemo.set(key, n); } return full + n;
};

/* 108d. 已經建好的房間：尺寸、有哪幾面，直接從現場物件讀回來 */
const RM_NM = { floor: '房間・地板', ceil: '房間・天花樓板', back: '房間・後牆', front: '房間・前牆', left: '房間・左牆', right: '房間・右牆' };
function roomRead(item) {
  const L = (item.site || []).filter(x => x.room), g = (k) => L.find(x => x.name === RM_NM[k]), on = Object.keys(RM_NM).filter(g); if (!on.length) return null; const fl = g('floor') || g('ceil'), fb = g('back') || g('front'), lr = g('left') || g('right'), f = (a, s) => a.pos[s] - a.size[s] / 2, t = (a, s) => a.pos[s] + a.size[s] / 2;
  const x0 = g('left') ? t(g('left'), 0) : (fl || fb) ? f(fl || fb, 0) + SITE_T : null, x1 = g('right') ? f(g('right'), 0) : (fl || fb) ? t(fl || fb, 0) - SITE_T : null, z0 = g('back') ? t(g('back'), 2) : fl ? f(fl, 2) + SITE_T : lr ? f(lr, 2) : null, z1 = g('front') ? f(g('front'), 2) : fl ? t(fl, 2) - SITE_T : lr ? t(lr, 2) : null, wl = fb || lr, y0 = g('floor') ? t(g('floor'), 1) : wl ? f(wl, 1) : 0, y1 = g('ceil') ? f(g('ceil'), 1) : wl ? t(wl, 1) : y0 + 2600;
  return [x0, x1, z0, z1].some(v => v === null) || x1 - x0 < 100 || z1 - z0 < 100 ? null : { w: r10(x1 - x0), d: r10(z1 - z0), h: r10(y1 - y0), on, x0, z0, y0 };
}
/* 料和現場的關係：陷進去幾件、貼著牆幾件 */
function siteClash(item) {
  const B = (item.site || []).filter(x => !x.hide).map(x => ({ wall: x.size[1] > Math.min(x.size[0], x.size[2]), min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) })), hit = new Set(), touch = new Set();
  [...item.assemblyItems.map(p => ({ kind: 'wood', id: p.instanceId })), ...item.extraLayers.map(l => ({ kind: 'layer', id: l.id }))].forEach(r => { const b = objExtent(item, r); if (!b) return; if (B.some(w => [0, 1, 2].every(k => b.max[k] > w.min[k] + 1.5 && b.min[k] < w.max[k] - 1.5))) hit.add(r.id); if (wTouch(B, b)) touch.add(r.id); }); return { hit, touch };
}
function clashSay(a, b) { const h = [...b.hit].filter(i => !a.hit.has(i)).length, t = [...a.touch].filter(i => !b.touch.has(i) && !b.hit.has(i)).length; return [h && `${h} 件料現在卡在牆或樓板裡`, t && `${t} 件原本貼牆的料現在離開牆了`].filter(Boolean).join('、'); }
/* 單獨加牆、樓板、地板時對齊現有的房間 */
function siteToRoom(item, type) {
  const R = roomBox(item); if (!R) return null; const T = SITE_T; if (type === 'slab' || type === 'floor') return { size: [r10(R.w + T * 2), T, r10(R.d + T * 2)], pos: [r10(R.cx), r10(type === 'slab' ? R.y1 + T / 2 : R.y0 - T / 2), r10(R.cz)] }; if (type !== 'wall') return null;
  const W = (item.site || []).filter(x => !x.hide && x.size[1] > Math.min(x.size[0], x.size[2]) && !/樑|梁|柱/.test(x.name || '')), at = (a, v, s) => W.some(x => Math.abs(x.pos[a] - s * x.size[a] / 2 - v) < 1.5), y = r10(R.y0 + R.h / 2);
  if (!at(2, R.z0, -1)) return { size: [r10(R.w + T * 2), r10(R.h), T], pos: [r10(R.cx), y, r10(R.z0 - T / 2)], at: '後面' }; if (!at(0, R.x0, -1)) return { size: [T, r10(R.h), r10(R.d)], pos: [r10(R.x0 - T / 2), y, r10(R.cz)], at: '左邊' };
  if (!at(0, R.x1, 1)) return { size: [T, r10(R.h), r10(R.d)], pos: [r10(R.x1 + T / 2), y, r10(R.cz)], at: '右邊' }; if (!at(2, R.z1, 1)) return { size: [r10(R.w + T * 2), r10(R.h), T], pos: [r10(R.cx), y, r10(R.z1 + T / 2)], at: '前面' };
  return { size: [r10(R.w), r10(R.h), T], pos: [r10(R.cx), y, r10(R.cz)], at: '中間當隔間' };
}

/* 108e. 放直立的角材時，長度自動量到上面的樓板或料 */
function fgUp() { return fgLast.dir === 2 && !fgLast.rot; }
let fgBusy = false;
function fgUpLen() {
  if (fgBusy || !ghost?.fresh || !fgLast.up || !fgUp()) return; const m = ghost.mesh, raw = fgRaw(), b = wMB(m), y0 = b.min[1], L = [...wNow(), ...editContentGroup.children.filter(c => c !== m && (c.userData?.kind === 'wood' || c.userData?.kind === 'layer')).map(c => wBox(relBox(c)))];
  const tops = L.filter(o => o.max[0] > b.min[0] + 1 && o.min[0] < b.max[0] - 1 && o.max[2] > b.min[2] + 1 && o.min[2] < b.max[2] - 1 && o.min[1] > y0 + 20).map(o => o.min[1]); if (!tops.length) return; const len = r10(Math.min(...tops) - y0); if (len < 10 || len > 20000 || len === fgLast.len) return;
  fgBusy = true; try { fgLast.len = len; const n = createBoxMesh(len, raw.h, raw.w, sanitizeColor(raw.color, '#d4a373'), 0.6, 0x475569); n.userData = { fg: 1 }; n.rotation.copy(m.rotation); n.position.set(m.position.x, y0 + len / 2, m.position.z); m.parent?.remove(m); ghost.mesh = n; editContentGroup.add(n); n.updateMatrixWorld(true); fgBarDraw(); } finally { fgBusy = false; }
}
/* 右鍵取消放料時，不要再跳出右鍵選單 */
let fgRC = -1e9; document.addEventListener('contextmenu', (e) => { if (performance.now() - fgRC < 500) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

/* 108f. 多選時用旋轉工具：整組一起轉 */
{ let g = null; const Q = new THREE.Quaternion(), V = new THREE.Vector3();
  transformControls.addEventListener('dragging-changed', (ev) => { const o = transformControls.object; g = null; if (!ev.value || !o || transformControls.mode !== 'rotate' || appState.selectedObjs.length < 2) return; const it = getCurrentItem(); g = { q: o.quaternion.clone().invert(), c: o.position.clone(), L: appState.selectedObjs.map(r => ({ m: relMeshOf(r), d: getObjectData(it, r) })).filter(x => x.m && x.d && x.m !== o).map(x => ({ ...x, p: x.m.position.clone(), q: x.m.quaternion.clone() })) }; });
  transformControls.addEventListener('objectChange', () => { const o = transformControls.object; if (!g || !o || !transformControls.dragging) return; Q.copy(o.quaternion).multiply(g.q); g.L.forEach(x => { V.copy(x.p).sub(g.c).applyQuaternion(Q).add(g.c); x.m.position.copy(V); x.m.quaternion.copy(Q).multiply(x.q); x.d.pos = [r10(V.x), r10(V.y), r10(V.z)]; if (x.d.rot) x.d.rot = [x.m.rotation.x, x.m.rotation.y, x.m.rotation.z]; }); }); }

/* 108g. 複製／移動的方向：左右、前後、上下都算 */
cpDirOf = function (v) { const a = [v.x, v.y, v.z], n = [0, 1, 2].filter(k => Math.abs(a[k]) > 0.01); return n.length > 1 ? null : n.length ? [n[0], Math.sign(a[n[0]])] : [0, 1]; };
cpSetLen = function (v) { const u = cp.u || new THREE.Vector3(1, 0, 0); cp.u = u; cp.vec.copy(u).multiplyScalar(Math.max(0, Math.min(30000, v))); const d = cpDirOf(u); cp.lock = d ? 'xyz'[d[0]] : null; cp.butt = !!d && Math.abs(cp.vec.length() - cpExt(d[0])) < 0.06; cpDraw(); tbSync(); };
cpTouchMove = function (e) { cpMove(e); if (!cp.butt) ['x', 'y', 'z'].forEach(k => { cp.vec[k] = Math.round(cp.vec[k] / 10) * 10; }); if (cp.vec.length() > 0.5) cp.u = cp.vec.clone().normalize(); cpDraw(); tbSync(); };

/* 108h. 畫骨架：高度／前後位置直接點現場的面；套用之後線稿留著，改完再套用可以換掉上次那一份 */
function skLvHtml(plan) {
  const R = roomBox(getCurrentItem()); if (!R) return ''; const b = (t, v, d) => `<button type="button" data-sklv="${v}|${d}">${t}</button>`;
  return `<div class="sk-lv">${plan ? b('地面', r10(R.y0), 'near') + b(`天花（樓板下 200）`, r10(R.y1 - 200), 'near') + b('貼樓板底', r10(R.y1), 'far') : b('貼後牆', r10(R.z0), 'near') + b('貼前牆', r10(R.z1), 'far')}</div>`;
}
skWin.addEventListener('click', (e) => { const b = e.target.closest('[data-sklv]'); if (!b || !skOn()) return; const [v, d] = b.dataset.sklv.split('|'); sk.opts.level = Number(v); sk.opts.depth = d; skSide(); skDraw(); });
const skSig = (d) => JSON.stringify([d.pos, (d.rot || []).map(v => Math.round(v * 1e4)), d.length ?? [d.w, d.h, d.d]]);
/* 上次套用、而且之後沒被改過的料 */
function skDoneLeft(item) { const D = sk?.done; if (!D) return { w: [], l: [], n: 0 }; const w = item.assemblyItems.filter(p => D.w[p.instanceId] && D.w[p.instanceId] === skSig(p)), l = item.extraLayers.filter(p => D.l[p.id] && D.l[p.id] === skSig(p)); return { w, l, n: w.length + l.length }; }
function skDoneHtml() {
  const D = sk.done; if (!D) return ''; const n = skDoneLeft(getCurrentItem()).n; if (!n) return ''; const b = (v, t) => `<label><input type="radio" name="skre" value="${v}" ${(D.re || 'rep') === v ? 'checked' : ''}>${t}</label>`;
  return `<div class="sk-done">這是上次套用的線。改好再按「套用到 3D」時：${b('rep', `換掉上次那 ${n} 件`)}${b('add', '上次的留著，再加一份')}<div style="margin-top:4px">要畫新的，按上面的「清空」。</div></div>`;
}
skWin.addEventListener('change', (e) => { if (e.target.name === 'skre' && sk?.done) { e.stopImmediatePropagation(); sk.done.re = e.target.value; } }, true);
function skDoneDrop(item) {
  const D = sk.done; if (!D || D.re === 'add') return ''; const g = skDoneLeft(item), all = Object.keys(D.w).length + Object.keys(D.l).length; if (!g.n) return ''; const W = new Set(g.w), L = new Set(g.l);
  item.assemblyItems = item.assemblyItems.filter(p => !W.has(p)); item.extraLayers = item.extraLayers.filter(p => !L.has(p)); const use = new Map(); g.w.forEach(p => use.set(p.cutReqId, (use.get(p.cutReqId) || 0) + 1)); use.forEach((n, id) => { const c = item.cutRequests.find(x => x.id === id); if (c) c.qty = Math.max(cutPlaced(item, id), c.qty - n); });
  return `；上次那 ${g.n} 件已換掉${all > g.n ? `，另外 ${all - g.n} 件你改過，留著沒動` : ''}`;
}
function skDoneSet(item, nA, nL) { const w = {}, l = {}; item.assemblyItems.slice(nA).forEach(p => { w[p.instanceId] = skSig(p); }); item.extraLayers.slice(nL).forEach(p => { l[p.id] = skSig(p); }); sk.done = { w, l }; }

/* ── 101. 直式手機：會一邊看畫布一邊操作的面板一律從底部升起，畫布縮到面板上方，兩者不重疊。選到料時先只顯示一小條，要改數字再展開 ── */
var inspOpen = false;
{ const insp = document.getElementById('right-inspector'), root = document.documentElement, col = document.querySelector('.edit-viewport-col');
  const seen = (e) => !!e && getComputedStyle(e).display !== 'none';
  const list = () => [modalBackdrop.classList.contains('open') && modalBackdrop.classList.contains('side-modal') ? modalDialog : null, noteEditor, tbar, splitPanel, tlPanel, palFly, inspOpen ? insp : null, guidePanel, sitePanel, checkPanel, dwgWin];
  const all = [modalDialog, noteEditor, tbar, splitPanel, tlPanel, palFly, insp, guidePanel, sitePanel, checkPanel, dwgWin]; let cur = null, curH = -1;
  const sync = () => {
    const on = PHONE_MQ.matches && appState.viewMode === 'edit', act = on ? list().find(seen) || null : null;
    all.forEach(e => { const s = e === act, w = !!act && !s && e !== modalDialog; if (e.classList.contains('as-sheet') !== s) e.classList.toggle('as-sheet', s); if (e.classList.contains('sheet-wait') !== w) e.classList.toggle('sheet-wait', w); });
    if (document.body.classList.contains('sheet-on') !== !!act) document.body.classList.toggle('sheet-on', !!act);
    const h = act ? act.offsetHeight : 0; if (act === cur && h === curH) return; const opened = act !== cur; cur = act; curH = h;
    root.style.setProperty('--sheet-h', h + 'px'); updateEditCameraAspect(); if (opened && act) act.scrollTop = 0; if (act === modalDialog && document.getElementById('m-arr-axis')) arrPrevDraw(); // 畫布變小後，預覽要重新取景
  };
  const mo = new MutationObserver(sync); [...all, modalBackdrop].forEach(e => mo.observe(e, { attributes: true, attributeFilter: ['class', 'style'] })); mo.observe(modalDialog, { childList: true }); mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  const ro = new ResizeObserver(sync); all.forEach(e => ro.observe(e)); PHONE_MQ.addEventListener('change', sync);
  const _ri = renderRightInspector; renderRightInspector = function () {
    _ri(); const vis = insp.classList.contains('visible'); if (!vis) inspOpen = false; insp.classList.toggle('peek', vis && !inspOpen); if (!vis) { sync(); return; }
    const item = getCurrentItem(), n = appState.selectedObjs.length, d = n === 1 ? getObjectData(item, appState.selectedObjs[0]) : null, name = n > 1 ? `已選 ${n} 個物件` : d ? (d.name || d.label || '固定點') : '', len = d && appState.selectedObjs[0].kind === 'wood' && !name.includes(String(d.length)) ? `${d.length}mm` : '';
    insp.insertAdjacentHTML('afterbegin', `<div class="insp-peek"><button type="button" class="ip-main" data-ip="more" aria-expanded="${inspOpen}"><b>${esc(name)}</b>${len ? `<span class="num">${len}</span>` : ''}<em>${inspOpen ? '收起' : document.body.classList.contains('phone-ui') ? '改尺寸' : '屬性'}</em></button>${selCycOn() && !inspOpen ? '<button type="button" class="ip-cyc" data-ip="cyc" aria-label="換選附近另一支">換一支</button>' : ''}<button type="button" data-ip="del" aria-label="從畫布移除">${ic('trash')}</button><button type="button" data-ip="close" aria-label="取消選取">${ic('close')}</button></div>`); sync();
  };
  insp.addEventListener('click', (e) => { const b = e.target.closest('[data-ip]'); if (!b) return; if (b.dataset.ip === 'cyc') selNext(); else if (b.dataset.ip === 'more') { inspOpen = !inspOpen; renderRightInspector(); } else if (b.dataset.ip === 'del') deleteSelectedObjects(); else { multiSet(false); document.getElementById('btn-close-insp')?.click(); } });
  /* 手指在畫布上拖的時候，浮在畫布上的按鈕先淡掉 */
  let st = null; const end = () => { st = null; document.body.classList.remove('cv-touch'); };
  editCanvasWrap.addEventListener('pointerdown', (e) => { if (PHONE_MQ.matches && e.target.tagName === 'CANVAS') st = [e.clientX, e.clientY]; }, true);
  window.addEventListener('pointermove', (e) => { if (st && Math.hypot(e.clientX - st[0], e.clientY - st[1]) > 6) document.body.classList.add('cv-touch'); }, true);
  window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true); sync();
}
/* 手機沒有 Esc、R 鍵也沒有滑鼠：提示裡的鍵盤說明收起來，改成點左下的工具標籤（✕）退出 */
{ const re = /移動滑鼠定位，|\s*[｜，·]\s*(?:按 )?(?:Esc|R) ?[^｜，·<]*/g;
  const trim = (el) => [el, ...el.querySelectorAll('span')].forEach(s => { if (s.children.length || !re.test(s.textContent)) return; re.lastIndex = 0; const t = s.textContent; s.textContent = ''; let i = 0; t.replace(re, (m, at) => { s.append(t.slice(i, at)); const k = document.createElement('i'); k.className = 'kb-only'; k.textContent = m; s.append(k); i = at + m.length; return m; }); s.append(t.slice(i)); });
  document.querySelectorAll('.mode-banner').forEach(b => { trim(b); new MutationObserver(() => { re.lastIndex = 0; trim(b); }).observe(b, { childList: true }); });
  modeChip.addEventListener('click', () => { if (PHONE_MQ.matches) palette.querySelector('[data-pal="select"]')?.click(); });
}
loadLibraryFromStorage(); loadCommonLayers(); libBaseReset();
if (!restoreOpen()) { appState.activeItemId = appState.library[0].id; appState.activeSubStepId = appState.library[0].assemblySteps[0].id; }
{ const lc = localStorage.getItem('work_item_lib_collapsed'); if (lc === '1' || window.innerWidth <= 760 || (lc === null && window.innerWidth < 1200)) document.getElementById('library-drawer').classList.add('collapsed'); }
if (window.innerWidth < 760 || PHONE_MQ.matches) document.getElementById('sidebar').classList.add('collapsed');
renderAll(true); animate(); { const a = document.querySelector('#lib-list .lib-card.active'), l = a && a.closest('#lib-list'); if (a && l) l.scrollTop = Math.max(0, a.offsetTop - l.offsetTop - 60); }
if (skippedStorageCount > 0) showToast(`載入本機資料時跳過 ${skippedStorageCount} 筆格式損毀的工項${backedUpStorage ? '（原始資料已另存備份）' : ''}`, 'warning');
else if (skippedStorageCount === -1) showToast('本機儲存資料損毀，已恢復預設範例庫', 'error');
window.__booted = true; document.getElementById('boot-fail')?.remove(); // 走到這裡代表啟動成功；網路慢時先跳出來的提示也收掉

/* ── 111. 續接補強料（共接的角材）放哪一面：
   所有桿件齊平的那一面＝基準面（封板面）。預設只有一面是基準面，補強料一律疊在另一面；
   兩面都是基準面、或背面被樓板／牆／地面頂住時，補強料才夾在同一個厚度裡，兩面都齊平 ── */
function spAxes(rot) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])); return [new THREE.Vector3(1, 0, 0).applyQuaternion(q), new THREE.Vector3(0, 1, 0).applyQuaternion(q), new THREE.Vector3(0, 0, 1).applyQuaternion(q)]; }
/* 把周圍的東西換算成「以這支料為準」的方框：0＝長向、1＝高、2＝寬 */
function spNear(pos, rot, hb, list) {
  const A = spAxes(rot), out = [];
  list.forEach(o => { const B = spAxes(o.rot || [0, 0, 0]), d = new THREE.Vector3(o.pos[0] - pos[0], o.pos[1] - pos[1], o.pos[2] - pos[2]), c = A.map(a => d.dot(a)), e = A.map(a => B.reduce((t, b, j) => t + Math.abs(b.dot(a)) * o.s[j] / 2, 0)); if ([0, 1, 2].some(k => Math.abs(c[k]) - e[k] > hb[k] + (k ? 1400 : 60))) return;
    const ti = o.s.indexOf(Math.min(...o.s)); out.push({ t: o.t, two: o.two, off: o.off ? A.map(a => a.x * o.off[0] + a.y * o.off[1] + a.z * o.off[2]) : null, long: [0, 1, 2].reduce((b, k) => Math.abs(A[k].dot(B[0])) > Math.abs(A[b].dot(B[0])) ? k : b, 0), thin: [0, 1, 2].reduce((b, k) => Math.abs(A[k].dot(B[ti])) > Math.abs(A[b].dot(B[ti])) ? k : b, 0), min: c.map((v, k) => v - e[k]), max: c.map((v, k) => v + e[k]) }); });
  return out;
}
function spThings(item, skip) {
  const L = item.assemblyItems.filter(p => !skip?.has(p.instanceId)).map(p => ({ t: p.spOff ? 'sp' : 'wood', two: p.two, off: spNow(p), pos: p.pos, rot: p.rot, s: [p.length, p.h, p.w] }));
  item.extraLayers.forEach(l => skip?.has(l.id) || L.push({ t: 'sheet', pos: l.pos, rot: l.rot, s: [l.w, l.h, l.d] })); (item.site || []).forEach(x => L.push({ t: 'rc', pos: x.pos, rot: [0, 0, 0], s: x.size })); L.push({ t: 'rc', ground: true, pos: [0, -500, 0], rot: [0, 0, 0], s: [400000, 1000, 400000] }); return L;
}
/* 看出基準面：貼著板的那面 → 沒貼樓板牆面的那面 → 大家都齊平的那面 → 跟旁邊已有的補強料同一側 → 預設（高處朝下、低處朝上、立面朝室內） */
function spFace(item, pos, rot, hb, N) {
  const A = spAxes(rot), sheet = { 1: [0, 0], 2: [0, 0] }, rc = { 1: [0, 0], 2: [0, 0] }, vote = { 1: 0, 2: 0 }, flush = { 1: [0, 0], 2: [0, 0] }, sp = { 1: 0, 2: 0 }, tw = { 1: 0, 2: 0 }, sd = { 1: 0, 2: 0 };
  N.forEach(n => { const ov = k => n.max[k] > -hb[k] + 1 && n.min[k] < hb[k] - 1, near = k => n.max[k] > -hb[k] - 4 && n.min[k] < hb[k] + 4;
    if (n.t === 'sheet' || n.t === 'rc') { for (const k of [1, 2]) { if (!ov(0) || !ov(3 - k) || (n.t === 'sheet' && n.thin !== k)) continue; [n.min[k] - hb[k], -hb[k] - n.max[k]].forEach((g, i) => { if (g > -3 && g < 12) (n.t === 'sheet' ? sheet : rc)[k][i] = 1; }); } return; }
    if (n.t === 'sp') { if (near(0) && n.off) for (const k of [1, 2]) { if (Math.abs(n.off[k]) > 5 && n.max[3 - k] > -1300 && n.min[3 - k] < 1300) sp[k] += Math.sign(n.off[k]); if (Math.abs(n.off[3 - k]) > 5 && Math.abs(n.off[k]) < 1 && near(k) && n.max[3 - k] > -1300 && n.min[3 - k] < 1300) sd[k]++; } return; }
    for (const k of [1, 2]) { const j = 3 - k, f = [Math.abs(n.max[k] - hb[k]) < 1.5, Math.abs(n.min[k] + hb[k]) < 1.5]; if (!f[0] && !f[1]) continue;
      if (n.long === j && near(0) && near(1) && near(2)) { vote[k] += 10; if (n.two && Math.abs(n.max[k] - n.min[k] - 2 * hb[k]) < 1.5) tw[k]++; f.forEach((v, i) => { if (v) flush[k][i]++; }); } else if (n.long === 0 && ov(0) && !ov(j)) { vote[k] += 1; f.forEach((v, i) => { if (v) flush[k][i] += 0.1; }); } } });
  if (tw[1] || tw[2]) return { k: tw[1] >= tw[2] ? 1 : 2, s: 1, two: true };
  const up = Math.abs(A[1].y) >= Math.abs(A[2].y) ? 1 : 2, wn = spWallN(item, pos), def = Math.abs(A[0].y) < 0.7 ? up : Math.abs(A[1].dot(wn)) >= Math.abs(A[2].dot(wn)) ? 1 : 2, has = k => sheet[k][0] + sheet[k][1] > 0, rcn = k => rc[k][0] + rc[k][1] > 0;
  const k = has(1) !== has(2) ? (has(1) ? 1 : 2) : Math.abs(vote[1] - vote[2]) > 0.5 ? (vote[1] > vote[2] ? 1 : 2) : rcn(1) !== rcn(2) ? (rcn(1) ? 1 : 2) : def, n = A[k];
  if (sheet[k][0] && sheet[k][1]) return { k, s: 1, two: true }; if (sd[k] && !sp[k]) return { k, s: 1, two: true }; if (sheet[k][0] || sheet[k][1]) return { k, s: sheet[k][0] ? 1 : -1 };
  if (rc[k][0] !== rc[k][1]) return { k, s: rc[k][0] ? -1 : 1 }; if (Math.abs(flush[k][0] - flush[k][1]) > 0.05) return { k, s: flush[k][0] > flush[k][1] ? 1 : -1 }; if (sp[k]) return { k, s: sp[k] > 0 ? -1 : 1 };
  return { k, s: spFaceDef(item, n, pos) };
}
/* 立料靠哪面牆：最近那面牆的法線；沒有房間就當作面向前後 */
function spWallN(item, pos) { const R = roomBox(item); if (!R) return new THREE.Vector3(0, 0, 1); const d = [[pos[0] - R.x0, 1, 0], [R.x1 - pos[0], 1, 0], [pos[2] - R.z0, 0, 1], [R.z1 - pos[2], 0, 1]].sort((p, q) => p[0] - q[0])[0]; return new THREE.Vector3(d[1], 0, d[2]); }
/* 看不出來時的預設：高處的面朝下（天花板），低處朝上（地板、平台），立面朝室內 */
function spFaceDef(item, n, pos) {
  if (Math.abs(n.y) > 0.5) { const R = roomBox(item), hi = R ? pos[1] > (R.y0 + R.y1) / 2 : pos[1] >= 1500; return (n.y > 0) === hi ? -1 : 1; }
  const R = roomBox(item), w = spWallN(item, pos), v = R ? (w.x ? [R.cx - pos[0], 0, 0] : [0, 0, R.cz - pos[2]]) : [0, 0, 1], d = n.x * v[0] + n.z * v[2]; return d < 0 ? -1 : 1;
}
/* 接縫 j 的旁邊，哪一面、哪一段放得下補強料 */
function spSeat(N, hb, F, j, S, min) {
  const k = F.k, o = 3 - k, hit = (n, b) => n.max[1] > b.min[1] + 1 && n.min[1] < b.max[1] - 1 && n.max[2] > b.min[2] + 1 && n.min[2] < b.max[2] - 1, strip = (a, s) => { const b = { min: [0, -hb[1], -hb[2]], max: [0, hb[1], hb[2]] }; b.min[a] = s > 0 ? hb[a] : -3 * hb[a]; b.max[a] = s > 0 ? 3 * hb[a] : -hb[a]; return b; };
  const span = (a, s) => { const b = strip(a, s); let lo = -hb[0], hi = hb[0], in0 = false; N.forEach(n => { if (!hit(n, b)) return; if (n.min[0] < j - 0.5 && n.max[0] > j + 0.5) in0 = true; else if (n.max[0] <= j + 0.5) lo = Math.max(lo, n.max[0]); else hi = Math.min(hi, n.min[0]); }); if (in0) return null; const p = Math.max(lo, j - S / 2), q = Math.min(hi, j + S / 2); return Math.min(j - p, q - j) < min ? null : { a: r10(p), b: r10(q), k: a, s }; };
  if (!F.two) { const r = span(k, -F.s); if (r) return r; }
  const inn = s => N.filter(n => n.t === 'wood' && n.long !== 0 && (s > 0 ? n.min[o] >= hb[o] - 3 && n.min[o] < hb[o] + 8 : n.max[o] <= -hb[o] + 3 && n.max[o] > -hb[o] - 8) && n.max[0] > -hb[0] - 3 && n.min[0] < hb[0] + 3).length, c = [inn(1), inn(-1)], L = [1, -1].filter((s, i) => c[i] || !c[1 - i]).map(s => span(o, s)).filter(Boolean); return L.sort((p, q) => (q.b - q.a) - (p.b - p.a))[0] || null;
}
/* 算好每段切多長、接縫在哪、補強料放哪；接縫旁邊放不下時，把接縫挪到放得下的地方 */
function spPlan(item, pos, rot, raw, total, lens, o = {}) {
  const hb = [total / 2, raw.h / 2, raw.w / 2], N = spNear(pos, rot, hb, o.things || spThings(item, o.skip)), F = o.face || spFace(item, pos, rot, hb, N), RL = raw.length, seatAt = (t, S, m) => spSeat(N, hb, F, t - total / 2, S, m), clear = t => !(o.avoid || []).some(v => Math.abs(v + total / 2 - t) < 100);
  if (o.two !== undefined) F.two = !!o.two;
  const fit = (L) => { const js = [], out = []; let t = 0, p = 0; L.slice(0, -1).forEach(v => js.push(t += v)); let miss = 0;
    js.forEach((d, i) => { const left = js.length - i, lm = Math.min(300, total / L.length / 2), lo = Math.max(p + lm, total - RL * left), hi = Math.min(p + RL, total - left * lm), v0 = Math.min(hi, Math.max(lo, d)); let v = null; if (o.fixed) v = d; else for (const ok of [t => clear(t) && seatAt(t, 600, 200), t => clear(t) && seatAt(t, 600, 150), t => seatAt(t, 600, 150), t => seatAt(t, 600, 100)]) { for (let k = 0; k <= 90 && v === null; k++) for (const x of k ? [v0 - k * 10, v0 + k * 10] : [v0]) if (x >= lo - 0.05 && x <= hi + 0.05 && ok(x)) { v = x; break; } if (v !== null) break; } if (v === null) { v = v0; miss++; } out.push(v); p = v; });
    return { js: out, miss }; };
  let L = lens, r = fit(L); if (r.miss && !o.fixed && !o.butt) { const L2 = Array(lens.length + 1).fill(total / (lens.length + 1)), r2 = fit(L2); if (!r2.miss) { L = L2; r = r2; } }
  const cut = []; let q = 0; r.js.forEach(v => { const c = r10(v - q); cut.push(c); q += c; }); cut.push(r10(total - q)); r.js = cut.slice(0, -1).map((c, i) => cut.slice(0, i + 1).reduce((a, b) => a + b, 0));
  return { push: st => { const b = { t: 'sp', long: 0, min: [st.a, -hb[1], -hb[2]], max: [st.b, hb[1], hb[2]] }; b.min[st.k] = st.s > 0 ? hb[st.k] : -3 * hb[st.k]; b.max[st.k] = st.s > 0 ? 3 * hb[st.k] : -hb[st.k]; N.push(b); }, lens: cut, at: r.js.map(v => v - total / 2), face: F, seat: (j, S) => seatAt(j + total / 2, S, 150) || seatAt(j + total / 2, S, 100), off: (s) => { const a = spAxes(rot)[s.k].multiplyScalar((s.k === 1 ? raw.h : raw.w) * s.s); return [r10(a.x), r10(a.y), r10(a.z)]; } };
}
/* 原料還有剩、而且剩得夠長的那幾支 */
function spBin(item, raw) { syncSticks(item); const r = stickPlan(item).results.find(x => x.raw.id === raw.id); return r ? r.bins.map(b => ({ L: Math.floor(Number(b.remaining) || 0), id: b.stickId })).filter(b => b.L >= 100).sort((p, q) => p.L - q.L) : []; }
function partAdd(item, raw, total, pos, rot, o = {}) {
  let lens = spLens(total, raw.length); if (o.flip) lens = spStag(lens, total, raw.length); const sid = o.stepId || appState.activeSubStepId, kerf = Math.max(0, Number(item.kerf) || 0), u = spAxes(rot)[0], main = [], sp = [], at = []; let fresh = false, miss = 0, seats = [];
  const P = lens.length > 1 ? spPlan(item, pos, rot, raw, total, lens, o) : null; if (P) lens = P.lens;
  const put = (L, p, name, ex) => { const { c } = cutFor(item, raw.id, L, name ? { name } : null); if (name && !c.name) c.name = name; fresh = c.qty - cutPlaced(item, c.id) <= 0; if (fresh) c.qty += 1; const d = { instanceId: uid('inst'), stepId: sid, cutReqId: c.id, name: (name || c.name) ? `${name || c.name} ${L}mm` : `加工件 ${L}mm`, w: raw.w, h: raw.h, length: L, pos: p.map(r10), rot: [...rot], color: sanitizeColor(c.color, '#e09f3e'), ...ex }; item.assemblyItems.push(d); return d; };
  const on = (t) => [pos[0] + u.x * t, pos[1] + u.y * t, pos[2] + u.z * t]; let t = -total / 2; lens.forEach((L, k) => { main.push(put(L, on(t + L / 2), o.name)); t += L; if (k < lens.length - 1) at.push(t); });
  if (P && !o.butt) at.forEach(j => {
    const bins = spBin(item, raw), whole = bins.find(b => b.L >= 400 && b.L <= Math.min(1000, total)); let st = whole && P.seat(j, whole.L), us = st && Math.abs(st.b - st.a - whole.L) < 0.6 ? whole : null; if (!us) { st = P.seat(j, Math.min(600, raw.length)); if (st) us = bins.find(b => Math.abs(b.L - (st.b - st.a)) < 0.6 || b.L >= st.b - st.a + kerf); } if (!st) { miss++; return; }
    const p = on((st.a + st.b) / 2), off = P.off(st); seats.push(st); P.push(st); sp.push(put(r10(st.b - st.a), p.map((v, k) => v + off[k]), us ? '續接補強料（餘料）' : '續接補強料', { spOff: off })); if (us && fresh) item.sticks.find(x => x.id === us.id)?.segs.push(sp[sp.length - 1].cutReqId); });
  return { main, sp, at, miss, inside: seats.some(s => s.k !== P.face.k), all: main.concat(sp) };
}
function spSay(r, L) { return `${L}mm 比一支料長，已自動續接：${r.main.length} 段對接` + (r.sp.length ? `、${r.sp.length} 支補強料，${r.inside ? '夾在同一個厚度裡，兩面都齊平' : `貼在${[...new Set(r.sp.map(p => spSide(p.spOff)))].join('、')}（封板面的背面）`}` : '') + (r.miss ? `；有 ${r.miss} 處接縫旁邊沒有空間，沒加補強料` : ''); }
/* 拉伸自動續接的補強料：同一套規則 */

/* 畫骨架：一支料在 3D 裡的位置與方向（套用時和算補強料時用同一個算法） */
function skPose(m, o, D, flat) {
  const plan = o.plane === 'plan', N = plan ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1), c = Math.cos(m.ang), s = Math.sin(m.ang), X = (plan ? new THREE.Vector3(c, 0, -s) : new THREE.Vector3(c, s, 0)).normalize(), dz = (m.dz || 0) * D + (o.depth === 'near' ? D / 2 : o.depth === 'far' ? -D / 2 : 0) + Number(o.level || 0); let Y, Z; if (flat) { Y = N.clone(); Z = new THREE.Vector3().crossVectors(X, Y); } else { Y = new THREE.Vector3().crossVectors(N, X); Z = N.clone(); }
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ'); return { pos: plan ? [m.cx, dz, -m.cy] : [m.cx, m.cy, dz], rot: [e.x, e.y, e.z] };
}
/* 畫的那一面，封板面朝哪邊：+1＝朝上（立面朝前）、-1＝朝下（朝後） */
function skFaceDir(o) { if (o.splice === 'far') return -1; if (o.splice === 'near') return 1; const plan = o.plane === 'plan', item = getCurrentItem(), n = plan ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); let c = [0, 0, 0]; if (sk?.segs?.length) { const P = sk.segs.flatMap(s => [s.a, s.b]), m = k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2; c = plan ? [m(0), 0, -m(1)] : [m(0), m(1), 0]; } c[plan ? 1 : 2] = Number(o.level) || 0; return spFaceDef(item, n, c); }

/* 選到補強料時的小條：四個面都能換 */
function spFaces(p) { const A = spAxes(p.rot), L = []; for (const [k, t] of [[1, p.h], [2, p.w]]) for (const s of [1, -1]) { const v = [A[k].x, A[k].y, A[k].z].map(x => r10(x * t * s)); L.push({ v, n: spSide(v) }); } return L; }

/* ── 109. 把完成的結構整理成施工流程給別人看 ── */
var OLD_DESC109 = '自訂施工子步驟';
/* 舊資料裡的預設說明當作沒有說明（不改資料，只是顯示時略過） */
function descOf109(s) { const d = String((s && s.desc) || '').trim(); return d === OLD_DESC109 ? '' : d; }
/* 這一步要裝的料：角材依名稱＋長度分組，板材依名稱＋尺寸分組 */
function stepMats109(item, sid) {
  const m = new Map(), add = (k) => m.set(k, (m.get(k) || 0) + 1), cuts = new Map((item.cutRequests || []).map(c => [c.id, c]));
  const r1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
  /* 名稱先用加工件的名稱（同一種料才會併在一起，不會被「(左)」「(右)」拆開），沒有才用料本身的名稱 */
  const clean = (v) => String(v || '').replace(/\s*#\d+$/, '').replace(/\s*\d+(\.\d+)?\s*mm$/i, '').trim();
  (item.assemblyItems || []).forEach(p => { if (p.stepId !== sid) return; const c = cuts.get(p.cutReqId), L = r1(p.length);
    const nm = clean(c && c.name) || clean(p.name) || '角材';
    add(nm.includes(`${L}mm`) ? nm : `${nm} ${L}mm`); });
  (item.extraLayers || []).forEach(l => { if (l.stepId !== sid) return; const nm = String(l.name || '').trim() || '板材', a = r1(l.w), b = r1(l.d), sz = `${a}×${b}`;
    add(nm.includes(sz) || nm.includes(`${b}×${a}`) ? nm : `${nm} ${sz}`); });
  return [...m].map(([k, n]) => `${k} ×${n}`);
}
function stepCounts109(item, sid) {
  const n = (a) => (a || []).filter(x => x.stepId === sid).length;
  return { w: n(item.assemblyItems), l: n(item.extraLayers), f: n(item.fasteners), nt: n(item.notes), d: n(item.dims) };
}

/* C1 刪除子步驟：有料時可以把料併到相鄰的步驟 */
function subMergeDel109(fromId, toId) {
  const item = getCurrentItem(), t = item.assemblySteps.find(s => s.id === fromId), to = item.assemblySteps.find(s => s.id === toId); if (!t || !to) return;
  pushUndoSnapshot(`刪除子步驟「${t.title}」，料併到「${to.title}」`);
  const mv = (o) => { if (o && o.stepId === fromId) o.stepId = toId; };
  [item.assemblyItems, item.extraLayers, item.fasteners, item.notes, item.dims].forEach(a => (a || []).forEach(mv));
  (item.modRules || []).forEach(r => { if (r && r.sheet) mv(r.sheet); if (r && r.block) mv(r.block); });
  item.assemblySteps = item.assemblySteps.filter(s => s.id !== fromId); if (item.nodePositions) delete item.nodePositions[fromId];
  pruneCollapsedPhases(item); if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  if (appState.activeSubStepId === fromId) appState.activeSubStepId = toId;
  appState.selectedObjs = []; saveLibraryToStorage(); showToast(`已刪除「${t.title}」，裡面的料都併到「${to.title}」`); renderAll(false);
}
var _dss109 = deleteSubStep;
deleteSubStep = function (subId) {
  const item = getCurrentItem(); if (!item || item.assemblySteps.length <= 1) return _dss109(subId);
  const idx = item.assemblySteps.findIndex(s => s.id === subId), t = item.assemblySteps[idx]; if (!t) return;
  const c = stepCounts109(item, subId); if (!(c.w + c.l + c.f + c.nt + c.d)) return _dss109(subId);
  const up = idx > 0, to = item.assemblySteps[up ? idx - 1 : idx + 1], toNo = up ? idx : idx + 2;
  const what = [c.w ? `${c.w} 支角材` : '', c.l ? `${c.l} 片板材` : '', c.f ? `${c.f} 個固定點` : '', c.nt ? `${c.nt} 則備忘` : '', c.d ? `${c.d} 條尺寸` : ''].filter(Boolean).join('、');
  openModal({ title: '刪除施工子步驟', confirmText: up ? '刪步驟，料併到上一步' : '刪步驟，料併到下一步', confirmClass: 'btn-primary',
    bodyHtml: `<p style="margin:0 0 8px;line-height:1.6;">「${esc(t.title)}」裡有 ${esc(what)}。</p><p style="margin:0;line-height:1.6;color:var(--text-secondary);">可以只刪這個步驟，把料併到${up ? '上一步' : '下一步'}「3-${toNo} ${esc(to.title)}」；或連料一起刪。都可以用 Ctrl+Z 復原。</p>`,
    onConfirm: () => { subMergeDel109(subId, to.id); } });
  const ok = document.getElementById('modal-ok'), b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-del-soft'; b.id = 'modal-del-all'; b.textContent = '連料一起刪';
  b.onclick = () => { closeModal(); subDelAll109(subId); }; ok?.before(b);
};
function subDelAll109(subId) {
  const item = getCurrentItem(), t = item.assemblySteps.find(s => s.id === subId); if (!t || item.assemblySteps.length <= 1) return;
  pushUndoSnapshot(`刪除子步驟「${t.title}」`);
  item.assemblySteps = item.assemblySteps.filter(s => s.id !== subId); item.assemblyItems = item.assemblyItems.filter(p => p.stepId !== subId); item.fasteners = item.fasteners.filter(f => f.stepId !== subId); item.extraLayers = item.extraLayers.filter(l => l.stepId !== subId); item.notes = (item.notes || []).filter(n => n.stepId !== subId); item.dims = (item.dims || []).filter(d => d.stepId !== subId); if (item.nodePositions) delete item.nodePositions[subId];
  pruneCollapsedPhases(item); if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  if (appState.activeSubStepId === subId) appState.activeSubStepId = item.assemblySteps[0].id;
  appState.selectedObjs = []; saveLibraryToStorage(); showToast('已刪除子步驟和裡面的料'); renderAll(false);
}

/* C3 工料總表：每個施工步驟列出要裝的料 */
var _sxp109 = stepExtrasPrint;
stepExtrasPrint = function (item, s) { const m = stepMats109(item, s.id); return (m.length ? `<br><b>這一步要裝的料：</b>${esc(m.join('、'))}` : '') + _sxp109(item, s); };
exportBomCsv = function () {
  const item = getCurrentItem(), plan = computeCuttingPlan(item), results = plan.results, csvEsc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const stepNote = (s) => { const d = descOf109(s), m = stepMats109(item, s.id); return [d, m.length ? `要裝的料：${m.join('、')}` : ''].filter(Boolean).join('；'); };
  const rows = [['類別', '名稱', '規格 / 來源 / 階段', '長度或尺寸(mm)', '數量', '備註'], ...results.map(r => ['原料', r.raw.name, `${r.raw.h}x${r.raw.w}mm`, r.raw.length, r.raw.qty, `消耗 ${r.totalUsedStock} 支 / 利用率 ${r.yieldRate}%`]), ...item.cutRequests.map(c => { const r = item.rawMaterials.find(x => x.id === c.rawId); return ['加工件', c.name || '加工件', r ? r.name : '未知', c.targetLength, c.qty, `鋸路 ${item.kerf}mm${cutTag(item, c) ? '；裁切步驟 ' + cutTag(item, c) : ''}`]; }), ...bomLayerRows(item).map(l => ['構件', l.name, '板材構件備料', l.size.replace(/×/g, 'x'), l.qty, l.note]), ...plan.issues.map(m => ['注意', '裁切問題', '', '', '', m]), ['固定點', '鎖固點總計', '', '', item.fasteners.length, ''], ...item.assemblySteps.map((s, i) => ['施工步驟', `3-${i + 1} ${s.title}`, s.phase ? `階段：${s.phase}` : '未分組', '', '', stepNote(s)])];
  const blob = new Blob(['﻿' + rows.map(r => r.map(csvEsc).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${item.name}_BOM.csv`; a.click(); URL.revokeObjectURL(a.href); showToast('已匯出工料總表 CSV');
};
document.getElementById('btn-export-csv').onclick = () => exportBomCsv();

/* C4 新增子步驟：插在指定那一步（或目前選中的步驟）後面，階段預設跟那一步一樣 */
openSubStepModal = function (existingSub = null, fromBigCanvas = false, afterId = null) {
  const item = getCurrentItem(), phases = getExistingPhases(item), steps = item.assemblySteps;
  const after = existingSub ? null : (steps.find(s => s.id === afterId) || steps.find(s => s.id === appState.activeSubStepId) || steps[steps.length - 1] || null);
  const insAt = after ? steps.indexOf(after) + 1 : steps.length, defPhase = existingSub ? (existingSub.phase || '') : ((after && after.phase) || '');
  openModal({
    title: existingSub ? '編輯施工子步驟' : '新增施工子步驟', confirmText: existingSub ? '儲存修改' : '建立子步驟',
    bodyHtml: `${after ? `<p class="row-sub" style="margin:0 0 10px;line-height:1.6;">會插在「3-${insAt} ${esc(after.title)}」後面，成為 3-${insAt + 1}。</p>` : ''}<div class="field"><label for="m-sub-title">子步驟名稱</label><input class="input" id="m-sub-title" value="${esc(existingSub ? existingSub.title : `自訂工序 #${steps.length + 1}`)}" /></div><div class="field"><label for="m-sub-phase">所屬階段（選填，留空代表不分組）</label><input class="input" id="m-sub-phase" list="m-phase-list" value="${esc(defPhase)}" placeholder="輸入新階段名稱或選取既有階段" /><datalist id="m-phase-list">${phases.map(p => `<option value="${esc(p)}"></option>`).join('')}</datalist>${phases.length ? `<div class="phase-quick-chips">${phases.map(p => `<button type="button" class="btn btn-sm" data-pick-phase="${esc(p)}">${esc(p)}</button>`).join('')}<button type="button" class="btn btn-sm btn-ghost" data-pick-phase="">清除階段</button></div>` : ''}</div><div class="field"><label for="m-sub-desc">工法說明</label><textarea class="input" id="m-sub-desc" rows="3" placeholder="選填。沒寫的話，卡片上會顯示這一步要裝的料">${esc(existingSub ? descOf109(existingSub) : '')}</textarea></div>`,
    onConfirm: () => {
      const title = document.getElementById('m-sub-title').value.trim(), desc = document.getElementById('m-sub-desc').value.trim(), newPhase = document.getElementById('m-sub-phase').value.trim();
      if (!title) { showToast('請輸入子步驟名稱', 'error'); return false; }
      const commitStep = (moveAfterPhase = null) => {
        pushUndoSnapshot(existingSub ? `編輯子步驟「${title}」` : `新增子步驟「${title}」`);
        let targetSub = existingSub;
        if (existingSub) { existingSub.title = title; if (desc !== descOf109(existingSub)) existingSub.desc = desc; existingSub.phase = newPhase; }
        else { targetSub = { id: uid('sub'), title, desc, phase: newPhase }; item.assemblySteps.splice(Math.min(insAt, item.assemblySteps.length), 0, targetSub); appState.activeSubStepId = targetSub.id; }
        if (moveAfterPhase) {
          const curIdx = item.assemblySteps.indexOf(targetSub); if (curIdx >= 0) item.assemblySteps.splice(curIdx, 1);
          let lastIdx = -1; item.assemblySteps.forEach((s, i) => { if (s.phase === moveAfterPhase) lastIdx = i; });
          item.assemblySteps.splice(lastIdx >= 0 ? lastIdx + 1 : item.assemblySteps.length, 0, targetSub);
        }
        pruneCollapsedPhases(item);
        if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
        else if (!existingSub) { const idx = item.assemblySteps.indexOf(targetSub); item.nodePositions[targetSub.id] = findFreeCardPosition(item, idx > 0 ? item.assemblySteps[idx - 1].id : cutLastKey(item)); }
        saveLibraryToStorage(); showToast(existingSub ? '已更新子步驟' : `已新增「${title}」（3-${item.assemblySteps.indexOf(targetSub) + 1}）`);
        renderAll(!item.manualLayout && !appState.userManualView);
        if (fromBigCanvas) { const nk = (newPhase && (item.collapsedPhases || []).includes(newPhase)) ? phaseNodeKey(newPhase) : targetSub.id; const added = flowNodes.find(n => n.key === nk); if (added) focusNode(added, false); }
      };
      const sim = item.assemblySteps.map(s => (s === existingSub ? { ...s, phase: newPhase } : { ...s }));
      if (!existingSub) sim.splice(Math.min(insAt, sim.length), 0, { id: '__new__', title, desc, phase: newPhase });
      const check = checkPhaseContiguity(sim);
      if (check.ok) { commitStep(null); return true; }
      const hasOtherSameNew = Boolean(newPhase && item.assemblySteps.some(s => s !== existingSub && s.phase === newPhase));
      if (hasOtherSameNew) setTimeout(() => openConfirmModal('階段必須連續', `同一階段的子步驟必須相鄰。「${title}」與既有的「${newPhase}」階段放在這裡不相鄰，是否改放到「${newPhase}」階段的末尾？`, () => commitStep(newPhase), '移至該階段末尾', 'btn-primary'), 30);
      else setTimeout(() => openConfirmModal('避免拆開既有階段', `「${title}」放在這裡會把「${check.brokenPhase}」階段拆成兩段。是否改放到「${check.brokenPhase}」階段之後？`, () => commitStep(check.brokenPhase), '移至該階段之後', 'btn-primary'), 30);
      return true;
    }
  });
  modalDialog.querySelectorAll('[data-pick-phase]').forEach(btn => { btn.onclick = () => { document.getElementById('m-sub-phase').value = btn.dataset.pickPhase; }; });
};
function subRename109(id) {
  const s0 = getCurrentItem()?.assemblySteps.find(s => s.id === id); if (!s0) return;
  openModal({ title: '步驟改名', confirmText: '改名', confirmClass: 'btn-primary', bodyHtml: `<div class="field"><label for="m-sub-rn">步驟名稱</label><input class="input" id="m-sub-rn" maxlength="60" value="${esc(s0.title)}" /></div>`,
    onConfirm: () => { const v = document.getElementById('m-sub-rn').value.trim(), s = getCurrentItem()?.assemblySteps.find(x => x.id === id); if (!v) { showToast('名稱不能空白', 'warning'); return false; } if (!s || v === s.title) return true;
      pushUndoSnapshot('改子步驟名稱'); s.title = v; saveLibraryToStorage(); renderAll(false); showToast(`已改名為「${v}」`); return true; } });
}
subMenuItems = function (item, sub, big = false) {
  const i = item.assemblySteps.indexOf(sub), n = item.assemblySteps.length;
  return [{ label: '在這之後新增一步…', run: () => openSubStepModal(null, big, sub.id) }, { label: '改名…', run: () => subRename109(sub.id) }, { label: '編輯步驟內容…', kbd: big ? '' : '雙擊', run: () => openSubStepModal(sub, false) }, '-',
    n > 1 ? { label: '往前移', disabled: i === 0, run: () => moveSubStep(sub.id, -1) } : null, n > 1 ? { label: '往後移', disabled: i === n - 1, run: () => moveSubStep(sub.id, 1) } : null, '-',
    { label: n > 1 ? '刪除這個步驟' : '刪除（至少要留一步）', danger: true, disabled: n <= 1, run: () => deleteSubStep(sub.id) }];
};
/* 總覽卡片右鍵：施工步驟的卡片多了新增、改名、前後移、刪除 */
function cardMenu109(card) {
  const key = card.querySelector('.node-3d-viewport')?.dataset.key, item = getCurrentItem(), sub = item && item.assemblySteps.find(s => s.id === key);
  if (!sub) return ['-', { label: '新增子步驟…', run: () => openSubStepModal(null, true) }];
  return ['-', ...subMenuItems(item, sub, true)];
}

/* C5 拆步驟面板：新步驟插在原本那一步後面；↑↓ 可以跨階段 */
function spMove109(i, j) {
  const item = getCurrentItem(); if (j < 0 || j >= item.assemblySteps.length) return;
  const plan = planSubMove(item.assemblySteps, i, j); if (!plan.ok) return showToast('這樣會把某個階段拆開，沒有移動', 'warning');
  const oldIds = item.assemblySteps.map(s => s.id), sel = appState.selectedObjs.slice();
  pushUndoSnapshot('調整子步驟順序');
  const [m] = item.assemblySteps.splice(i, 1); m.phase = plan.phase; item.assemblySteps.splice(j, 0, m); pruneCollapsedPhases(item);
  if (!item.manualLayout) item.nodePositions = computeLayoutPositions(item, item.layoutMode || 'auto');
  else { const slots = oldIds.map(id => item.nodePositions[id]); item.assemblySteps.forEach((s, k) => { if (slots[k]) item.nodePositions[s.id] = { ...slots[k] }; }); }
  appState.selectedObjs = sel; saveLibraryToStorage(); renderAll(false); splitRender();
  if (plan.hint) showToast(`已移動「${m.title}」，並${plan.hint}階段`);
}
function spNew109() {
  const item = getCurrentItem(), sel = appState.selectedObjs; if (!sel.length) return;
  let k = -1; sel.forEach(r => { const d = getObjectData(item, r), i = d ? item.assemblySteps.findIndex(s => s.id === d.stepId) : -1; if (i > k) k = i; });
  if (k < 0) k = item.assemblySteps.length - 1; const base = item.assemblySteps[k];
  pushUndoSnapshot('拆步驟：拆成新步驟');
  const ns = { id: uid('sub'), title: `步驟 ${item.assemblySteps.length + 1}`, desc: '', phase: (base && base.phase) || '' };
  item.assemblySteps.splice(k + 1, 0, ns);
  if (item.manualLayout && base) item.nodePositions[ns.id] = findFreeCardPosition(item, base.id);
  splitMove(ns.id, ns.title);
  setTimeout(() => { const inp = splitPanel.querySelector(`.sp-row[data-id="${ns.id}"] input`); if (inp) { inp.focus(); inp.select(); } }, 60);
}
window.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('[data-sp]') : null; if (!b || !splitPanel.contains(b)) return;
  const act = b.dataset.sp; if (act !== 'new' && act !== 'up' && act !== 'dn') return;
  e.stopPropagation(); e.preventDefault(); if (b.disabled) return;
  if (act === 'new') return spNew109();
  const item = getCurrentItem(), i = item.assemblySteps.findIndex(s => s.id === b.closest('.sp-row')?.dataset.id); if (i < 0) return;
  spMove109(i, act === 'up' ? i - 1 : i + 1);
}, true);
splitRender = function () {
  const on = !!appState.splitMode && appState.viewMode === 'edit' && appState.editStep === 3; splitPanel.style.display = on ? 'flex' : 'none'; palette.querySelector('[data-pal="split"]')?.classList.toggle('toggled', on); if (!on) return;
  if (splitPanel.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  const item = getCurrentItem(), all = splitAll(item), sel = appState.selectedObjs.length, steps = item.assemblySteps;
  splitPanel.innerHTML = `<div class="sp-head"><b>拆步驟</b><button type="button" data-sp="close" aria-label="完成">完成</button></div><div class="sp-hint">${sel ? `已選 <b>${sel}</b> 件。選一個步驟移入，或拆成新步驟（會插在原本那一步後面）。` : '點料選取<i class="kb-only">（Shift＋點多選、Shift＋拖框選）</i><i class="touch-only">，可以連點多支，再點一次取消</i>。點步驟名稱左邊的色塊可選取該步驟全部的料。'}</div>` +
    steps.map((s, i) => { const n = all.filter(o => o.d.stepId === s.id).length, up = i > 0 && planSubMove(steps, i, i - 1).ok, dn = i < steps.length - 1 && planSubMove(steps, i, i + 1).ok;
      return `<div class="sp-row" data-id="${esc(s.id)}"><button type="button" class="sp-sw" data-sp="pick" title="選取這個步驟全部的料" style="background:${SPLIT_COL[i % SPLIT_COL.length]}">${i + 1}</button><input type="text" value="${esc(s.title)}" data-sp-title aria-label="步驟名稱"><span class="sp-n">${n} 件</span><button type="button" data-sp="up" title="往前移" ${up ? '' : 'disabled'}>↑</button><button type="button" data-sp="dn" title="往後移" ${dn ? '' : 'disabled'}>↓</button><button type="button" class="sp-in" data-sp="move" ${sel ? '' : 'disabled'} title="把選取的料移到這個步驟">移入</button></div>`; }).join('') +
    `<button type="button" class="sp-new" data-sp="new" ${sel ? '' : 'disabled'}>＋ 把選取的 ${sel || ''} 件拆成新步驟</button>`;
};

/* C6 範例：改過的範例不移除；重置可以只補回缺少的 */
function sampleSig109(it) {
  const r = (v) => Math.round((Number(v) || 0) * 10) / 10, q = (v) => Math.round((Number(v) || 0) * 1000) / 1000, P = (a) => (Array.isArray(a) ? a.map(r) : []), Q = (a) => (Array.isArray(a) ? a.map(q) : []);
  return JSON.stringify([it.name, it.category || '', it.kerf, (it.rawMaterials || []).map(x => [x.id, x.name, r(x.w), r(x.h), r(x.length)]), (it.cutRequests || []).map(c => [c.id, c.rawId, c.name || '', r(c.targetLength)]),
    (it.assemblySteps || []).map(s => [s.id, s.title, descOf109(s), s.phase || '']), (it.assemblyItems || []).map(p => [p.instanceId, p.stepId, p.cutReqId, r(p.length), P(p.pos), Q(p.rot)]),
    (it.extraLayers || []).map(l => [l.id, l.stepId, l.name, r(l.w), r(l.h), r(l.d), P(l.pos), Q(l.rot)]), (it.fasteners || []).map(f => [f.id, f.stepId, P(f.pos)]),
    (it.notes || []).map(n => [n.id, n.stepId, n.text]), (it.cutRequests || []).map(c => c.cutStepId || ''), (it.assemblySteps || []).map(s => (s.cam ? 1 : 0)),
    (it.fasteners || []).map(f => [f.typeId || '', f.n || 0]), (it.extraLayers || []).map(l => l.color || ''),
    /* 出廠範例沒有這些；有了就是使用者加的 */
    ['dims', 'drawings', 'site', 'guides', 'modRules', 'cutSteps', 'fixTypes'].map(k => (Array.isArray(it[k]) && it[k].length ? JSON.stringify(it[k]) : ''))]);
}
function factorySigs109() { const m = new Map(); createDefaultPresets().forEach(p => { const v = validateWorkItem(JSON.parse(JSON.stringify(p))); m.set(p.id, sampleSig109(v.ok ? v.item : p)); }); return m; }
function sampleEdited109(item, sigs) { const f = sigs.get(item.id); return !f || f !== sampleSig109(item); }
document.getElementById('btn-clear-samples').onclick = () => {
  const sigs = factorySigs109(), all = appState.library.filter(isSampleItem); if (!all.length) return;
  const del = all.filter(i => !sampleEdited109(i, sigs)), keep = all.filter(i => sampleEdited109(i, sigs));
  if (!del.length) return showToast(`範例都被你改過了（${keep.map(i => `「${i.name}」`).join('')}），沒有移除。不要的話請在工項庫逐一刪除`, 'warning');
  openConfirmModal('移除全部範例', `會移除 ${del.length} 個沒動過的內建範例工項。${keep.length ? `你改過的 ${keep.map(i => `「${i.name}」`).join('')}會留著。` : ''}你自己建立的工項不受影響。之後可以用「重置預設範例庫」→「只補回缺少的範例」找回來。`, () => {
    const ids = new Set(del.map(i => i.id)); appState.library = appState.library.filter(i => !ids.has(i.id));
    if (!appState.library.length) { document.getElementById('btn-new-item').click(); showToast('已移除範例，並為你建立一個空白工項'); return; }
    saveLibraryToStorage(); if (ids.has(appState.activeItemId)) selectWorkItem(appState.library[0].id); else renderAll(false);
    showToast(`已移除 ${del.length} 個範例工項${keep.length ? `，改過的 ${keep.length} 個留著` : ''}`);
  }, '移除沒動過的範例');
};
document.getElementById('btn-reset-presets').onclick = () => {
  closeAllDropdowns(); const have = new Set(appState.library.map(i => i.id)), miss = createDefaultPresets().filter(p => !have.has(p.id));
  openModal({ title: '重置預設範例庫', confirmText: '執行', confirmClass: 'btn-primary',
    bodyHtml: `<div class="ex109-opts"><label class="ex109-opt"><input type="radio" name="m-rs-mode" value="fill" checked><span><b>只補回缺少的範例</b><small>${miss.length ? `會補回 ${miss.map(p => `「${esc(p.name)}」`).join('')}。你的工項和改過的範例都不動` : '範例都還在，不用補'}</small></span></label><label class="ex109-opt danger"><input type="radio" name="m-rs-mode" value="all"><span><b>整庫重置</b><small>目前 ${appState.library.length} 筆工項全部換成系統預設的 3 套範例，你自己的工項會不見。建議先匯出備份</small></span></label></div>`,
    onConfirm: () => {
      const mode = document.querySelector('input[name="m-rs-mode"]:checked')?.value || 'fill';
      if (mode === 'fill') { if (!miss.length) { showToast('範例都還在，沒有要補的'); return true; } appState.library = [...miss, ...appState.library.filter(i => !miss.some(p => p.id === i.id))]; saveLibraryToStorage(); renderAll(false); showToast(`已補回 ${miss.length} 個範例`); return true; }
      setTimeout(() => openConfirmModal('整庫重置', `確定把 ${appState.library.length} 筆工項全部換成預設範例嗎？這個動作不能復原。`, () => {
        appState.library = createDefaultPresets(); appState.activeItemId = appState.library[0].id; appState.activeSubStepId = appState.library[0].assemblySteps[0].id; appState.userManualView = false; appState.minimapUserOverride = null; historyMap.clear();
        saveLibraryToStorage(); showToast('已重置預設工法範例庫'); renderAll(true); }, '整庫重置'), 30);
      return true;
    } });
};

/* C7 裁切分步增減時保留手動排版：新卡片由畫面補位置，不再整個重排 */
cutDo = function (label, fn, msg) { const item = getCurrentItem(), sb = document.getElementById('sidebar'), y = sb.scrollTop; pushUndoSnapshot(label); fn(item); cutSteps(item); saveLibraryToStorage(); renderAll(false); sb.scrollTop = y; if (msg) showToast(typeof msg === 'function' ? msg() : msg); };

/* C8 總覽：拖卡片、套用排列方式都能 Ctrl+Z */
function cardUndo109(item, key, ox, oy) {
  const p = item.nodePositions && item.nodePositions[key]; if (!p || getCurrentItem() !== item) return; if (p.x === ox && p.y === oy) return;
  const cx = p.x, cy = p.y; p.x = ox; p.y = oy; pushUndoSnapshot('移動流程卡片'); p.x = cx; p.y = cy;
}
var _abl109 = applyBigCanvasLayoutMode;
applyBigCanvasLayoutMode = function (mode) { if (getCurrentItem()) pushUndoSnapshot('套用排列方式'); return _abl109(mode); };

/* C9 播放導覽從目前那一步接著播 */
toggleBigCanvasTour = function () {
  if (tourTimer) { stopTour(); return; }
  const ordered = [...flowNodes].sort((a, b) => a.orderIdx - b.orderIdx); if (!ordered.length) return;
  let idx = appState.tourIndex; if (!(idx >= 0)) idx = ordered.findIndex(n => n.key === appState.activeFlowCardKey); if (!(idx >= 0 && idx < ordered.length - 1)) idx = 0;
  bigWorkspace.classList.add('is-touring'); document.getElementById('btn-play-tour').innerHTML = `${ic('pause')}<span>停止導覽</span>`;
  const next = () => { if (idx < ordered.length) { appState.tourIndex = idx; updateTourProgressUI(); focusNode(ordered[idx], true); idx++; tourTimer = setTimeout(next, appState.tourSpeedMs); } else { stopTour(); appState.userManualView = false; fitAllNodes(true); } };
  next();
};
document.getElementById('btn-play-tour').onclick = () => toggleBigCanvasTour();

/* C10 STEP 1／2 卡片：多種原料逐種列出，利用率用全部原料加權；C13 沒說明就顯示這一步的料 */
function yieldAll109(results) { let a = 0, b = 0; results.forEach(r => { const L = r.totalUsedStock * r.raw.length; a += (Number(r.yieldRate) || 0) * L; b += L; }); return b ? (a / b).toFixed(1) : '0.0'; }
var _bvd109 = buildVisibleFlowNodeDefs;
buildVisibleFlowNodeDefs = function (item) {
  const defs = _bvd109(item);
  try {
    const raws = item.rawMaterials || [], spec = (r) => `${r.h}×${r.w}×${r.length}mm`, more = (n) => (n > 2 ? [`等 ${n} 種`] : []);
    const raw = defs.find(d => d.key === 'raw');
    if (raw && raws.length > 1) { const total = raws.reduce((s, r) => s + r.qty, 0), keep = raw.stats.filter(t => /^板材構件/.test(String(t)));
      raw.stats = [`原料 ${total} 支`, ...raws.slice(0, 2).map(r => `${spec(r)} ×${r.qty}`), ...more(raws.length), ...keep]; }
    const cut = defs.find(d => d.key === 'cut');
    if (cut) { const res = computeCuttingPlan(item).results, used = res.filter(r => r.totalUsedStock > 0), totalCuts = item.cutRequests.reduce((s, c) => s + c.qty, 0);
      cut.stats = used.length > 1 ? [`加工件 ${totalCuts} 支`, `合計利用率 ${yieldAll109(res)}%`, ...used.slice(0, 2).map(r => `${spec(r.raw)} ${r.yieldRate}%`), ...more(used.length)] : [`加工件 ${totalCuts} 支`, `利用率 ${yieldAll109(res)}%`]; }
    defs.forEach(d => { if (d.kind !== 'sub') return; const s = item.assemblySteps.find(x => x.id === d.subId); if (!s) return; const ds = descOf109(s); if (ds) { d.desc = ds; return; }
      const m = stepMats109(item, s.id); d.desc = m.length ? `這一步要裝：${m.join('、')}` : '這一步還沒有放料，也還沒有說明。'; });
  } catch (err) { console.warn(err); }
  return defs;
};

var _stb109 = stBuildSteps;
stBuildSteps = function () { _stb109(); const item = getCurrentItem(); if (!item) return; stSteps.forEach(d => { if (!d.sub) return; const ds = descOf109(d.sub); if (ds) { d.desc = ds; return; } const m = stepMats109(item, d.sub.id); d.desc = m.length ? `這一步要裝：${m.join('、')}` : ''; }); };

/* C12 快捷鍵一覽補齊 */
(function () {
  const ed = KEY_SHEET.find(g => g[0] === '工項編輯'); if (ed) { const i = ed[1].findIndex(r => r[0] === 'R ／ Esc'); if (i >= 0) ed[1][i] = ['R ／ Esc', '拿加工件放料時：旋轉 90°／放回預設位置']; ed[1].push(['Esc ／ 空白鍵', '離開目前的工具，回到選取'], ['Ctrl C ／ Ctrl V', '複製／貼上選取的料（貼上時跟著游標，點一下放下）']); }
  KEY_SHEET.push(['放角材・移動・畫骨架', [['數字', '放角材時：直接打長度'], ['R', '放角材時：換方向'], ['F', '放角材時：翻面'], ['Shift＋點', '放角材時：連續放'], ['Esc', '放角材時：取消'], ['Ctrl', '拖著料移動時按住：變成複製'], ['數字＋Enter', '拖著料移動時：照拖的方向移這個距離'], ['C', '畫骨架：複製線'], ['M', '畫骨架：移動線'], ['A', '畫骨架：等距排列']]]);
  keySheet.innerHTML = `<div class="key-sheet-panel" role="dialog" aria-label="鍵盤快捷鍵"><div class="key-sheet-head"><span>鍵盤快捷鍵</span><kbd>Esc</kbd></div><div class="key-sheet-cols">${KEY_SHEET.map(([g, rows]) => `<div class="key-sheet-col"><div class="key-sheet-group">${g}</div>${rows.map(([k, d]) => `<div class="key-row"><span class="key-keys">${k.split(' ／ ').map(x => `<kbd>${esc(x)}</kbd>`).join('')}</span><span>${esc(d)}</span></div>`).join('')}</div>`).join('')}</div></div>`;
})();

/* C2 匯出單一工項時可以連圖面一起帶走 */
var DWG_SIG109 = { 'image/jpeg': (u) => u[0] === 0xFF && u[1] === 0xD8 && u[2] === 0xFF, 'image/png': (u) => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].every((v, i) => u[i] === v), 'image/webp': (u) => String.fromCharCode(u[0], u[1], u[2], u[3]) === 'RIFF' && String.fromCharCode(u[8], u[9], u[10], u[11]) === 'WEBP' };
var DWG_ONE109 = 20e6, DWG_ALL109 = 150e6, IMPORT_MAX109 = 220e6;
function b64of109(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function dwgSniff109(u) { if (!u || u.length < 12) return ''; for (const [t, f] of Object.entries(DWG_SIG109)) if (f(u)) return t; return ''; }
/* 檔案裡的圖面：只收 JPG／PNG／WebP，內容開頭要真的是那種圖，大小有上限 */
function dwgDecode109(str) {
  if (typeof str !== 'string' || str.length > DWG_ONE109 * 1.4) return null;
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(str); if (!m) return null;
  let bin; try { bin = atob(m[2]); } catch { return null; } if (bin.length > DWG_ONE109) return null;
  const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const t = dwgSniff109(u); if (!t || t !== m[1]) return null; return { bytes: u, type: t };
}
/* 打包時就照匯入的上限來：單張太大、或加起來超過上限的就不帶（不然匯出的檔案別人匯不進去） */
async function dwgPack109(item) { const files = {}, miss = [], big = []; let bytes = 0;
  for (const d of item.drawings || []) { let rec = null; try { rec = await dwgGet(d.id); } catch {} const b = rec && rec.blob; if (!(b instanceof Blob)) { miss.push(d.name); continue; }
    if (b.size > DWG_ONE109 || bytes + b.size > DWG_ALL109) { big.push(d.name); continue; }
    const t = DWG_SIG109[b.type] ? b.type : ''; const buf = await b.arrayBuffer(), u = new Uint8Array(buf), real = dwgSniff109(u); if (!real || (t && t !== real)) { miss.push(d.name); continue; }
    files[d.id] = `data:${real};base64,${b64of109(buf)}`; bytes += u.length; }
  return { files, bytes, miss, big }; }
function mb109(n) { return n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`; }
function dlItem109(item, files) { const out = files && Object.keys(files).length ? { ...item, drawingFiles: files } : item, blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${item.name}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return blob.size; }
async function exportItem109() {
  closeAllDropdowns(); const item = getCurrentItem(); if (!item) return;
  if (!(item.drawings || []).length) { dlItem109(item, null); return showToast('已匯出目前工項 JSON'); }
  let p; try { p = await dwgPack109(item); } catch (e) { console.error(e); p = { files: {}, bytes: 0, miss: (item.drawings || []).map(d => d.name), big: [] }; }
  const n = Object.keys(p.files).length, base = new Blob([JSON.stringify(item, null, 2)]).size;
  if (!n) { dlItem109(item, null); return showToast(p.big.length ? '已匯出目前工項 JSON。圖面檔案太大，沒有一起帶' : '已匯出目前工項 JSON。圖面的檔案不在這台裝置上，所以沒有一起帶', 'warning'); }
  openModal({ title: '匯出目前工項', confirmText: '匯出', confirmClass: 'btn-primary',
    bodyHtml: `<div class="ex109-opts"><label class="ex109-opt"><input type="radio" name="m-ex-dw" value="with" checked><span><b>連圖面一起</b><small>${n} 張圖面，檔案大約 ${mb109(base + p.bytes * 1.34)}。對方匯入後就看得到圖</small></span></label><label class="ex109-opt"><input type="radio" name="m-ex-dw" value="no"><span><b>不含圖面</b><small>檔案大約 ${mb109(base)}。對方只看得到圖面的名稱</small></span></label></div>${p.miss.length ? `<p class="row-sub" style="margin:8px 0 0;line-height:1.6;">有 ${p.miss.length} 張圖面的檔案不在這台裝置上，不會帶到：${esc(p.miss.slice(0, 5).join('、'))}${p.miss.length > 5 ? '…' : ''}</p>` : ''}${p.big.length ? `<p class="row-sub" style="margin:8px 0 0;line-height:1.6;">有 ${p.big.length} 張圖面太大（單張超過 ${mb109(DWG_ONE109)}，或加起來超過 ${mb109(DWG_ALL109)}），不會帶到：${esc(p.big.slice(0, 5).join('、'))}${p.big.length > 5 ? '…' : ''}</p>` : ''}`,
    onConfirm: () => { const w = document.querySelector('input[name="m-ex-dw"]:checked')?.value !== 'no', sz = dlItem109(item, w ? p.files : null); showToast(w ? `已匯出目前工項，含 ${n} 張圖面（${mb109(sz)}）` : '已匯出目前工項 JSON（不含圖面）'); return true; } });
}
document.getElementById('btn-export-json').onclick = () => { exportItem109(); };
/* 匯入時把檔案裡的圖面寫回這台裝置。圖面一律換新編號，不會蓋掉別的工項的圖 */
async function dwgUnpack109(imp, files) {
  const out = { ok: 0, bad: 0, fail: 0 }; if (!files || typeof files !== 'object' || Array.isArray(files) || !(imp.drawings || []).length) return out;
  let total = 0; const map = new Map();
  for (const d of imp.drawings) { if (!Object.prototype.hasOwnProperty.call(files, d.id)) continue; const r = dwgDecode109(files[d.id]); if (!r || total + r.bytes.length > DWG_ALL109) { out.bad++; continue; }
    const blob = new Blob([r.bytes], { type: r.type });
    if (typeof createImageBitmap === 'function') { try { const bm = await createImageBitmap(blob); bm.close?.(); } catch { out.bad++; continue; } }
    const nid = uid('dwg'); try { await dwgPut(nid, blob); } catch (e) { console.error(e); out.fail++; continue; } total += r.bytes.length; map.set(d.id, nid); out.ok++; }
  imp.drawings.forEach(d => { if (map.has(d.id)) d.id = map.get(d.id); }); (imp.assemblySteps || []).forEach(s => { if (s.dwg && map.has(s.dwg.id)) s.dwg.id = map.get(s.dwg.id); });
  return out;
}
document.getElementById('file-import').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return; e.target.value = '';
  if (file.size > IMPORT_MAX109) return showToast(`匯入被拒：檔案太大（超過 ${mb109(IMPORT_MAX109)}）`, 'error');
  const r = new FileReader();
  r.onload = async () => {
    let parsed; try { parsed = JSON.parse(r.result); } catch { return showToast('匯入失敗：不是合法的 JSON 檔案格式', 'error'); }
    const res = validateWorkItem(parsed); if (!res.ok) return showToast(`匯入被拒：${res.reason}`, 'error');
    const files = parsed && typeof parsed === 'object' ? parsed.drawingFiles : null;
    const go = async () => { const imp = res.item; imp.id = uid('item'); let dw = { ok: 0, bad: 0, fail: 0 }; try { dw = await dwgUnpack109(imp, files); } catch (err) { console.error(err); }
      const pA = appState.activeItemId, pS = appState.activeSubStepId, pM = appState.viewMode;
      appState.library.unshift(imp); appState.activeItemId = imp.id; appState.activeSubStepId = imp.assemblySteps[0].id; appState.viewMode = 'overview'; appState.userManualView = false;
      const dwTxt = dw.ok ? `，含 ${dw.ok} 張圖面` : '', dwWarn = dw.bad || dw.fail ? `；有 ${dw.bad + dw.fail} 張圖面${dw.fail ? '存不進這台裝置' : '格式不對'}，沒有帶進來` : '';
      try { renderAll(true); saveLibraryToStorage(); showToast((res.repairs.length ? `已匯入「${imp.name}」${dwTxt}，並補建 ${res.repairs.length} 項缺漏的資料（沒有刪除任何料）` : `已成功匯入「${imp.name}」${dwTxt}`) + dwWarn, res.repairs.length || dwWarn ? 'warning' : 'success'); }
      catch (err) { appState.library.shift(); appState.activeItemId = pA; appState.activeSubStepId = pS; appState.viewMode = pM; renderAll(false); showToast(`匯入渲染失敗已中止：${err.message}`, 'error'); } };
    if (!res.repairs.length) return go();
    openModal({ title: '這個檔案有缺漏的資料', confirmText: '補建後匯入', bodyHtml: `<p style="margin:0 0 8px;line-height:1.6;">檔案裡有些引用對不上。匯入時會自動補建缺少的加工件或原料，<b>不會刪除任何料</b>；按「取消」則不匯入，工項庫保持原樣。</p><ul style="margin:0;padding-left:18px;line-height:1.6;">${res.repairs.slice(0, 10).map(t => `<li>${esc(t)}</li>`).join('')}${res.repairs.length > 10 ? `<li>…另有 ${res.repairs.length - 10} 項</li>` : ''}</ul>`, onConfirm: () => { go(); } });
  };
  r.readAsText(file);
};
/* 檢視模式：提醒網址只在這台裝置有效 */
(function () { const t = viewerBar.querySelector('.viewer-tag'); if (t && !viewerBar.querySelector('.viewer-note')) t.insertAdjacentHTML('afterend', '<span class="viewer-note">這個網址只在這台裝置看得到，要給別人請用「檔案」裡的匯出</span>'); btnViewer.title = '隱藏所有編輯工具，只留下流程與透視工具 (V)。網址只在這台裝置看得到，要給別人請用匯出'; })();

/* C14 合併匯入備份：一模一樣的略過，同名不同內容的改名 */
function itemSig109(it) { let o = it; try { const v = validateWorkItem(JSON.parse(JSON.stringify(it))); if (v.ok) o = v.item; } catch {} const { id, ...rest } = o; return JSON.stringify(rest); }
function mergePlan109(lib, incoming) {
  const sigs = new Set(lib.map(itemSig109)), names = new Set(lib.map(i => i.name)), add = []; let same = 0, renamed = 0;
  incoming.forEach(v => { const sg = itemSig109(v); if (sigs.has(sg)) { same++; return; } sigs.add(sg);
    if (names.has(v.name)) { let nm = `${v.name}（匯入）`, k = 2; while (names.has(nm)) nm = `${v.name}（匯入${k++}）`; v.name = nm; renamed++; }
    names.add(v.name); add.push(v); });
  return { add, same, renamed };
}
document.getElementById('file-import-lib').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return; e.target.value = '';
  if (file.size > IMPORT_MAX109) return showToast(`匯入整庫被拒：檔案太大（超過 ${mb109(IMPORT_MAX109)}）`, 'error');
  const r = new FileReader();
  r.onload = () => {
    let parsed; try { parsed = JSON.parse(r.result); } catch { return showToast('匯入整庫失敗：不是合法的 JSON 檔案', 'error'); }
    const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.items) ? parsed.items : null);
    if (!arr || !arr.length) return showToast('匯入整庫被拒：檔案內找不到有效的工項陣列 (items)', 'error');
    const validated = [], badRows = [], repRows = [];
    for (let i = 0; i < arr.length; i++) { const res = validateWorkItem(arr[i]); if (!res.ok) badRows.push(`第 ${i + 1} 筆（${res.reason}）`); else { validated.push(res.item); if (res.repairs.length) repRows.push(`「${res.item.name}」：${res.repairs.join('；')}`); } }
    if (!validated.length) return showToast(`匯入整庫被拒：全部 ${arr.length} 筆都驗證失敗，例如${badRows[0]}`, 'error');
    openModal({
      title: `匯入工項庫備份（可匯入 ${validated.length} 筆${badRows.length ? `，略過 ${badRows.length} 筆格式不正確` : ''}）`, confirmText: '確認匯入',
      bodyHtml: `<div class="field"><label for="m-lib-mode">請選擇匯入方式</label><select class="input" id="m-lib-mode"><option value="merge">合併加入現有工項庫（保留目前 ${appState.library.length} 筆；一模一樣的會略過）</option><option value="replace">取代整個現有工項庫</option></select></div>${repRows.length ? `<div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:#fff7e6;border:1px solid #f3d08a;line-height:1.6;font-size:12.5px;"><b>${repRows.length} 筆工項有缺漏的引用，匯入時會補建，不會刪除任何料：</b><ul style="margin:4px 0 0;padding-left:18px;">${repRows.slice(0, 8).map(t => `<li>${esc(t)}</li>`).join('')}${repRows.length > 8 ? '<li>…</li>' : ''}</ul></div>` : ''}`,
      onConfirm: () => {
        const mode = document.getElementById('m-lib-mode').value, prevLib = appState.library, prevId = appState.activeItemId; let dupFixed = 0, same = 0, renamed = 0, added = validated.length;
        if (mode === 'merge') { const pl = mergePlan109(appState.library, validated); same = pl.same; renamed = pl.renamed; added = pl.add.length; pl.add.forEach(v => { v.id = uid('item'); }); appState.library = [...pl.add, ...appState.library]; }
        else { const seen = new Set(); validated.forEach(v => { if (seen.has(v.id)) { v.id = uid('item'); dupFixed++; } seen.add(v.id); }); appState.library = validated; historyMap.clear(); }
        if (Array.isArray(parsed.commonLayers)) { const vCl = sanitizeCommonLayersList(parsed.commonLayers); if (vCl.length) { if (mode === 'merge') { const have = new Set(appState.commonLayers.map(c => c.id)); appState.commonLayers = [...appState.commonLayers, ...vCl.filter(c => !have.has(c.id))]; } else appState.commonLayers = vCl; saveCommonLayers(); } }
        if (mode === 'merge' && !added) { saveLibraryToStorage(); renderAll(false); showToast(`這份備份的 ${same} 筆工項和你現有的一模一樣，沒有重複加入`); return; }
        appState.activeItemId = appState.library[0].id; appState.activeSubStepId = appState.library[0].assemblySteps[0].id; appState.viewMode = 'overview'; appState.userManualView = false;
        const extra = mode === 'merge' ? `${same ? `；${same} 筆和現有的一模一樣，已略過` : ''}${renamed ? `；${renamed} 筆同名但內容不同，名稱後面加了「（匯入）」` : ''}` : '';
        try { renderAll(true); saveLibraryToStorage(); showToast(`已成功${mode === 'merge' ? '合併' : '還原'} ${added} 筆工項${extra}${dupFixed ? `（已自動修正 ${dupFixed} 筆重複 ID）` : ''}${badRows.length ? `；略過 ${badRows.length} 筆格式不正確：${badRows.slice(0, 3).join('、')}${badRows.length > 3 ? '…' : ''}` : ''}`, badRows.length ? 'warning' : 'success'); }
        catch (err) { appState.library = prevLib; appState.activeItemId = prevId; renderAll(false); showToast(`整庫渲染失敗已回滾：${err.message}`, 'error'); }
      }
    });
  };
  r.readAsText(file);
};

/* ── 110. 操作順手：拉伸只動接著的料、拉到牆會吸住、補一支斷面跟鄰料一樣、底面離地、工具可以連續用、陣列平均排滿、高度參考線、直立貼牆 ── */
const p110r = (v) => Math.round(v * 10) / 10;
/* 料的外框（世界座標，含旋轉） */
function p110Box(kind, d) {
  if (kind === 'fastener') return { min: [...d.pos], max: [...d.pos] };
  const o = stObb(kind, d), e = [0, 1, 2].map(a => [0, 1, 2].reduce((t, i) => t + o.h[i] * Math.abs(o.ax[i].getComponent(a)), 0));
  return { min: d.pos.map((v, a) => v - e[a]), max: d.pos.map((v, a) => v + e[a]) };
}
/* 目前步驟之後的步驟（畫面上看不到） */
function p110Later(item) { const i = (item.assemblySteps || []).findIndex(s => s.id === appState.activeSubStepId); return new Set(i < 0 ? [] : item.assemblySteps.slice(i + 1).map(s => s.id)); }
/* 現場物件叫什麼（提示用） */
function p110SiteName(x, a, sgn) {
  const n = x.name || ''; if (/樑|梁/.test(n)) return '樑'; if (/柱/.test(n)) return '柱'; if (/地板|地坪/.test(n)) return '地板'; if (/樓板|天花|頂板/.test(n)) return '樓板'; if (/牆/.test(n)) return '牆';
  if (x.size[1] > Math.min(x.size[0], x.size[2])) return '牆'; return a === 1 && sgn < 0 ? '地板' : '樓板';
}
/* 一支料太長時怎麼分段對接（和貼牆放料一樣的分法） */
function p110Pieces(len, RL) {
  const pieces = []; if (len <= RL + 0.5) return [len]; const n = Math.ceil((len - 0.5) / RL); for (let i = 0; i < n - 1; i++) pieces.push(RL); let last = p110r(len - RL * (n - 1));
  if (last < Math.min(300, RL / 2)) { const two = RL + last; pieces[n - 2] = Math.round(two / 2); last = p110r(two - pieces[n - 2]); } pieces.push(last); return pieces;
}

/* ── A2 拉伸：只動和點到的料接在一起的料（外框相距 3mm 內算接著，一路找下去），板材、固定點跟著 ── */
var stLink = null;
function stLinked(item, seed) {
  const all = item.assemblyItems.map(d => ({ kind: 'wood', d })).concat((item.extraLayers || []).map(d => ({ kind: 'layer', d }))).map(x => ({ ...x, b: p110Box(x.kind, x.d) }));
  const near = (p, q) => [0, 1, 2].every(a => p.min[a] <= q.max[a] + 3 && q.min[a] <= p.max[a] + 3), s = all.find(x => x.d === seed); if (!s) return null;
  const seen = new Set([s]), todo = [s]; while (todo.length) { const x = todo.pop(); for (const y of all) if (!seen.has(y) && near(x.b, y.b)) { seen.add(y); todo.push(y); } }
  return { set: new Set([...seen].map(x => x.d)), boxes: [...seen].map(x => x.b) };
}
function stPlanLinked(plan0, item, a, sgn, cut, L) {
  if (!L) return plan0(item, a, sgn, cut);
  const fx = (item.fasteners || []).filter(f => L.boxes.some(b => [0, 1, 2].every(k => f.pos[k] >= b.min[k] - 3 && f.pos[k] <= b.max[k] + 3)));
  const p = plan0({ ...item, assemblyItems: item.assemblyItems.filter(d => L.set.has(d)), extraLayers: (item.extraLayers || []).filter(d => L.set.has(d)), fasteners: fx }, a, sgn, cut), later = p110Later(item);
  p.later = p.rows.filter(r => later.has(r.d.stepId)).length + p.fix.filter(f => later.has(f.stepId)).length; return p;
}
{ const _pick = stPick, _plan = stPlan;
  stPick = function (e) {
    const h = e.pick || relHit(e, false); stLink = null;
    if (h) { const item = getCurrentItem(), d = getObjectData(item, { kind: h.root.userData.kind, id: h.root.userData.id }); if (d) stLink = stLinked(item, d); try { e.pick = h; } catch {} }
    return _pick(e);
  };
  stPlan = function (item, a, sgn, cut) { return stPlanLinked(_plan, item, a, sgn, cut, stLink); };
}

/* ── A2b 拉伸時端面靠近現場的牆、樓板、樑、地板 25mm 內就吸住（按住 Alt 不吸） ── */
function stSnapSite(item, rows, a, sgn, delta) {
  const site = (item?.site || []).filter(x => !x.hide && Array.isArray(x.size)); if (!site.length || !rows.length) return null;
  const bx = rows.map(r => p110Box(r.kind, r.d)), out = (b) => sgn > 0 ? b.max[a] : -b.min[a], far = Math.max(...bx.map(out)), front = bx.filter(b => Math.abs(out(b) - far) < 1);
  const lat = [0, 1, 2].filter(k => k !== a), lo = lat.map(k => Math.min(...front.map(b => b.min[k]))), hi = lat.map(k => Math.max(...front.map(b => b.max[k]))); let best = null;
  site.forEach(x => { const mn = x.pos.map((v, k) => v - x.size[k] / 2), mx = x.pos.map((v, k) => v + x.size[k] / 2);
    if (!lat.every((k, i) => mx[k] > lo[i] + 0.5 && mn[k] < hi[i] - 0.5)) return; const f = sgn > 0 ? mn[a] : -mx[a]; if (f < far - 30) return;
    const d = f - far, g = Math.abs(delta - d); if (g <= 25 && (!best || g < best.g)) best = { d: p110r(d), g, n: p110SiteName(x, a, sgn) }; });
  return best && { d: best.d, n: best.n };
}
{ const _mv = stMove;
  stMove = function (e) {
    _mv(e); if (!st || st.stage !== 'drag') return; st.snapTo = ''; st.snapD = null; if (st.a < 0 || e.altKey || !st.plan) return;
    const s = stSnapSite(getCurrentItem(), st.plan.rows, st.a, st.sgn, st.delta); if (!s) return; const d0 = st.delta, v = stClamp(s.d);
    if (Math.abs(v - s.d) > 0.5) { st.delta = stClamp(d0); return; } /* 吸過去會超過上限：維持原本的長度，不偷偷改 */
    st.delta = v; st.snapTo = s.n; st.snapD = s.d; stDraw(); stTipShow();
  };
  const _tm = stTouchMove; stTouchMove = function (e, tapped) { _tm(e, tapped); if (st?.stage === 'drag' && st.a >= 0 && st.snapTo && st.snapD != null && Math.abs(st.delta - st.snapD) <= 10) { st.delta = stClamp(st.snapD); stDraw(); tbSync(); } };
  /* 打數字或按 ± 改了長度，就不再寫「頂到…」 */
  const snapOn = () => !!st.snapTo && st.snapD != null && !st.typed && Math.abs(st.delta - st.snapD) < 0.6;
  const _tip = stTipShow; stTipShow = function () { _tip(); if (!st || st.stage !== 'drag' || st.a < 0) return; let x = ''; if (snapOn()) x += `<br><b style="color:#7be0b0">頂到${st.snapTo}</b>（按住 Alt 不吸）`; if (st.plan?.later) x += `<br>含後面步驟 ${st.plan.later} 件（目前看不到，也會一起動）`; if (x) stTip.innerHTML += x; };
  const _tv = tbView; tbView = function () { const v = _tv(); if (v && st && st.stage === 'drag' && st.a >= 0 && v.msg) { if (snapOn()) v.msg += `，頂到${st.snapTo}`; if (st.plan?.later) v.msg += `（含後面步驟 ${st.plan.later} 件）`; } return v; };
}
/* ── A8 拉伸做完不退出，回到點料；Esc 才結束 ── */
{ const _sc = stCommit;
  stCommit = function () {
    const later = st?.plan?.later || 0, _t = showToast; let done = false;
    showToast = function (m, l) { if (!l || l === 'success') { done = true; if (later) m += `（含後面步驟 ${later} 件）`; m += '。可以接著點下一支，Esc 結束'; } return _t(m, l); };
    try { _sc(); } finally { showToast = _t; }
    if (done && !st && appState.viewMode === 'edit' && appState.editStep === 3) { st = { stage: 'pick', typed: '' }; editCanvasWrap.classList.add('cp-on'); modeSync(); }
  };
}

/* ── A3 兩支之間補一支：斷面方向跟兩支鄰料一樣 ── */
/* A、B：兩支鄰料的外框（Box3）。回傳 half（各軸半長）與 rot */
function btOrient(k, len, raw, A, B) {
  const def = { half: k === 0 ? [len / 2, raw.h / 2, raw.w / 2] : k === 2 ? [raw.w / 2, raw.h / 2, len / 2] : [raw.h / 2, len / 2, raw.w / 2], rot: k === 0 ? [0, 0, 0] : k === 2 ? [0, Math.PI / 2, 0] : [0, 0, Math.PI / 2] };
  if (Math.abs(raw.w - raw.h) < 0.5) return def; const N = ['x', 'y', 'z'], lat = [0, 1, 2].filter(j => j !== k), near = (v, t) => Math.abs(v - t) <= 1;
  const fit = (bx) => { if (!bx) return null; const s = lat.map(j => bx.max[N[j]] - bx.min[N[j]]), p = (near(s[0], raw.w) ? 1 : 0) + (near(s[1], raw.h) ? 1 : 0), q = (near(s[0], raw.h) ? 1 : 0) + (near(s[1], raw.w) ? 1 : 0);
    return p > q ? { w: lat[0], h: lat[1] } : q > p ? { h: lat[0], w: lat[1] } : null; };
  const f = fit(A) || fit(B); if (!f) return def;
  const X = new THREE.Vector3(), Y = new THREE.Vector3(); X.setComponent(k, 1); Y.setComponent(f.h, 1); const Z = new THREE.Vector3().crossVectors(X, Y), e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ');
  const q = (v) => { const n = Math.round(v / (Math.PI / 2)); return Math.abs(v - n * Math.PI / 2) < 1e-6 ? n * Math.PI / 2 : v; }, half = [0, 0, 0]; half[k] = len / 2; half[f.h] = raw.h / 2; half[f.w] = raw.w / 2;
  return { half, rot: [q(e.x), q(e.y), q(e.z)] };
}

/* ── A7 屬性面板：加「底面離地」，X／Y／Z 註明是中心 ── */
function p110HalfY(d) { if (!d?.pos) return null; if (d.length != null) return spotHalf(d.rot, d.length / 2, d.h / 2, d.w / 2)[1]; if (d.d != null) return spotHalf(d.rot, d.w / 2, d.h / 2, d.d / 2)[1]; return null; }
function p110Yb() {
  const z = document.getElementById('insp-z'); if (!z || document.getElementById('insp-yb') || appState.selectedObjs.length !== 1) return;
  const item = getCurrentItem(), d = item && getObjectData(item, appState.selectedObjs[0]), hy = p110HalfY(d); if (hy == null) return; const grid = z.closest('.form-grid-3'); if (!grid) return;
  ['x', 'y', 'z'].forEach(a => { const l = document.querySelector(`label[for="insp-${a}"]`); if (l && !/中心/.test(l.textContent)) l.textContent = `${a.toUpperCase()} 中心 (mm)`; });
  grid.insertAdjacentHTML('afterend', `<div class="field" id="insp-yb-f"><label for="insp-yb">底面離地 (mm)</label><input class="input num" id="insp-yb" type="number" step="5" value="${p110r(d.pos[1] - hy)}" /></div>`);
  document.getElementById('insp-yb').onchange = (e) => { const it = getCurrentItem(), ref = appState.selectedObjs[0], dd = ref && getObjectData(it, ref), h = p110HalfY(dd); if (!dd || h == null) return; const v = Number(String(e.target.value).trim().replace(/[０-９．－]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)));
    if (String(e.target.value).trim() === '' || !Number.isFinite(v)) { e.target.value = p110r(dd.pos[1] - h); return; } const ny = p110r(Math.max(-20000, Math.min(20000, v)) + h); if (Math.abs(ny - dd.pos[1]) < 0.05) return;
    pushUndoSnapshot('調整底面離地'); dd.pos[1] = ny; saveLibraryToStorage(); renderAll(false); syncInspectorInputs(dd); };
}
new MutationObserver(p110Yb).observe(inspectorEl, { childList: true, subtree: true });
{ const _si = syncInspectorInputs; syncInspectorInputs = function (data) { _si(data); const i = document.getElementById('insp-yb'), h = p110HalfY(data); if (i && h != null && i !== document.activeElement) i.value = p110r(data.pos[1] - h); }; }
inspectorEl.addEventListener('change', (e) => { if (!/^insp-(y|rx|ry|rz)$/.test(e.target?.id || '')) return; setTimeout(() => { const it = getCurrentItem(), r = appState.selectedObjs[0], d = it && r && getObjectData(it, r); if (d) syncInspectorInputs(d); }, 0); });

/* ── A8 貼齊不用先選料：第一下點要移動的料、第二下點目標面，做完回到第一下 ── */
{ const _rm = relMeshOf; relMeshOf = function (ref) { return ref ? _rm(ref) : undefined; }; }
{ const _rs = relStart;
  relStart = function (type) {
    if (type === 'attach' && !(relMode && relMode.type === 'attach')) { const sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'); if (sel.length !== 1) { relMode = { type: 'attach', ref: null }; if (appState.assemblyTool !== 'translate') setTool('translate'); return relSync(); } }
    return _rs(type);
  };
}
{ const _hc = handleRelClick;
  handleRelClick = function (e) {
    if (!relMode || relMode.type !== 'attach') return _hc(e); const h = relHit(e, true);
    if (!relMode.ref) { const k = h?.root.userData.kind; if (k !== 'wood' && k !== 'layer') { showToast('先點要移動的料', 'warning'); return true; } relMode.ref = { kind: k, id: h.root.userData.id }; appState.selectedObjs = [{ ...relMode.ref }]; refreshStep3SelectionUI(); relSync(); return true; }
    if (!h) { showToast('請點在另一支料的面上', 'warning'); return true; }
    if (relSame(relMeshOf(relMode.ref), h.root)) { relMode.ref = null; appState.selectedObjs = []; refreshStep3SelectionUI(); relSync(); showToast('已取消這支，重新點要移動的料'); return true; }
    if (attachTo(relMode.ref, h)) relMode.ref = null; relSync(); return true;
  };
}
{ const _rsy = relSync; relSync = function () { _rsy(); if (relMode?.type === 'attach' && relBanner.classList.contains('visible')) relBanner.textContent = relMode.ref ? '貼齊：點要靠上去的那個面。做完可以接著點下一支 · Esc 結束' : '貼齊：先點要移動的料 · Esc 結束'; }; }

/* ── A8 陣列沒選料：先點要排列的料，點到就開排列視窗 ── */
var arPick = false;
/* 點料途中改用別的工具：陣列的點料就自動取消，免得點一下同時開出排列視窗 */
function arPickLive() { if (arPick && (st || wl || cp || relMode || ghost || (typeof tl !== 'undefined' && tl) || appState.splitMode)) { arPick = false; palette.querySelector('[data-pal="array"]')?.classList.remove('toggled'); } return arPick; }
function arPickSet(on) { arPick = !!on; palette.querySelector('[data-pal="array"]')?.classList.toggle('toggled', arPick); modeSync(); }
function arPickAt(e) {
  const h = relHit(e, false); if (!h) return showToast('請點在要排列的料上', 'warning'); const k = h.root.userData.kind; if (k !== 'wood' && k !== 'layer') return showToast('請點在要排列的料上', 'warning');
  appState.selectedObjs = [{ kind: k, id: h.root.userData.id }]; arPickSet(false); refreshStep3SelectionUI(); openArrayCopyModal();
}
palette.addEventListener('click', (e) => { const b = e.target.closest?.('[data-pal="array"]'); if (!b) return; if (appState.selectedObjs.length) { if (arPick) arPickSet(false); return; } e.stopPropagation(); if (arPick) return arPickSet(false); toSelectTool(); arPickSet(true); }, true);
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-array-go]') || appState.selectedObjs.length) return; e.stopPropagation(); toSelectTool(); arPickSet(true); }, true);
window.addEventListener('pointerdown', (e) => { if (!arPickLive() || e.button !== 0 || e.pointerType === 'touch' || e.target !== editRenderer.domElement) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return arPickSet(false); e.stopPropagation(); e.preventDefault(); cpEat = true; arPickAt(e); }, true);
window.addEventListener('keydown', (e) => { if (!arPick || e.key !== 'Escape') return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT')) return; e.preventDefault(); e.stopPropagation(); arPickSet(false); }, true);
{ const _ts = toSelectTool; toSelectTool = function () { arPick = false; palette.querySelector('[data-pal="array"]')?.classList.remove('toggled'); return _ts(); }; }
{ const _tt = touchTap; touchTap = function (e) { if (arPickLive() && appState.viewMode === 'edit' && appState.editStep === 3) { editScene.updateMatrixWorld(true); return arPickAt(e); } return _tt(e); }; }
{ const _tv = tbView; tbView = function () { if (arPickLive() && byTouch() && appState.viewMode === 'edit' && appState.editStep === 3) return { sig: 'arpick', html: '<div class="tb-one"><span><b>陣列</b>　點要排列的料</span><button type="button" data-tb="arx">取消</button></div>' }; return _tv(); }; }
tbar.addEventListener('click', (e) => { if (e.target.closest('[data-tb="arx"]')) { arPickSet(false); tbSync(); } });

/* 提示列的文字 */
{ const _mn = modeNow;
  modeNow = function () {
    if (arPickLive()) return ['rel', '陣列', '點要排列的料，點到就開排列視窗'];
    const r = _mn(); if (!Array.isArray(r)) return r;
    if (relMode?.type === 'attach' && r[1] === '貼齊') return ['rel', '貼齊', relMode.ref ? '點要靠上去的面 · 做完接著點下一支' : '先點要移動的料'];
    if (st && r[1] === '拉伸') return ['rel', '拉伸', '點料靠近要動的那一端，往外拉長、往內縮短 · 拉完可以接著點下一支'];
    if (st && r[1] === '拉伸中') return ['rel', '拉伸中', '綠＝變長、橘＝平移。打距離按 Enter，或點一下確定 · 靠近牆、樓板會吸住，按住 Alt 不吸'];
    if (wl && r[1] === '貼牆放料') return wl.vert ? ['rel', '貼牆直立', '點牆面放一支從地板頂到樓板的直料 · 左右會吸附旁邊的料 · 按 V 換回水平'] : ['rel', '貼牆放料', r[2] + ' · 按 V 換直立'];
    return r;
  };
  const _ms = modeSync; modeSync = function () { _ms(); if (wl && modeChip.style.display !== 'none' && !modeChip.querySelector('[data-wlv]')) modeChip.insertAdjacentHTML('beforeend', `<button type="button" data-wlv>${wl.vert ? '換水平' : '換直立'}</button>`); };
}
palette.querySelector('[data-rel="attach"]')?.setAttribute('data-tip', '貼齊：點要移動的料，再點要靠上去的面。可以一直接著做，Esc 結束');
palette.querySelector('[data-pal="array"]')?.setAttribute('data-tip', '等距陣列：點要排列的料（或先選好），可以平均排滿到對面，或用固定間距（3D 會預覽）');
palette.querySelector('[data-pal="stretch"]')?.setAttribute('data-tip', '拉伸／縮短：點料靠近要動的那一端，往外拉變長、往內推變短。只動和它接在一起的料。靠近牆、樓板會吸住。拉完可以接著拉下一支，Esc 結束');
palette.querySelector('[data-pal="wall"]')?.setAttribute('data-tip', '貼牆放料：游標移到牆面上預覽一支貼牆的角材，點一下放上去。打數字改離地高度，打了就套用。按 V 換直立（從地板頂到樓板，不用打高度）');

/* ── A9 陣列視窗：平均排滿（到最近的料或牆面）＋固定間距，方向用選的 ── */
const AR_DIRN = [['往右', '往左'], ['往上', '往下'], ['往前', '往後']], arState = { reach: null };
function arSel() { const it = getCurrentItem(); return it ? appState.selectedObjs.filter(r => getObjectData(it, r)) : []; }
function arBox110(item, refs) {
  const xs = refs.map(r => objExtent(item, r)).filter(Boolean); if (!xs.length) return null;
  return { min: [0, 1, 2].map(a => Math.min(...xs.map(x => x.min[a]))), max: [0, 1, 2].map(a => Math.max(...xs.map(x => x.max[a]))) };
}
/* 沿 axis、往 sg 那邊，最近的料（中心）或牆面內側。回傳 { D：選到的料中心要走多遠, line：對面是料（最後一支不要疊上去）, n：對面叫什麼 } */
function arReach(item, refs, axis, sg) {
  const B = arBox110(item, refs); if (!B) return null; const lat = [0, 1, 2].filter(k => k !== axis), c = (B.min[axis] + B.max[axis]) / 2, half = (B.max[axis] - B.min[axis]) / 2, edge = sg > 0 ? B.max[axis] : B.min[axis];
  const mine = new Set(refs.map(r => r.kind + ':' + r.id)), later = p110Later(item), over = (b) => lat.every(k => b.max[k] > B.min[k] + 0.5 && b.min[k] < B.max[k] - 0.5), nearF = (b) => sg > 0 ? b.min[axis] : b.max[axis], ahead = (b) => sg * (nearF(b) - edge) >= -0.5;
  let best = null; const take = (gap, D, line, n) => { if (D < 1) return; if (!best || gap < best.gap - 0.01) best = { gap, D: p110r(D), line, n, axis, sg }; };
  item.assemblyItems.map(d => ({ kind: 'wood', id: d.instanceId, d })).concat((item.extraLayers || []).map(d => ({ kind: 'layer', id: d.id, d }))).forEach(r => {
    if (mine.has(r.kind + ':' + r.id) || later.has(r.d.stepId)) return; const x = objExtent(item, r); if (!x || !over(x) || !ahead(x)) return; take(sg * (nearF(x) - edge), sg * ((x.min[axis] + x.max[axis]) / 2 - c), true, '料'); });
  (item.site || []).filter(x => !x.hide && Array.isArray(x.size)).forEach(x => { const b = { min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }; if (!over(b) || !ahead(b)) return; take(sg * (nearF(b) - edge), sg * (nearF(b) - c) - half, false, p110SiteName(x, axis, sg)); });
  return best;
}
/* 平均排滿：範圍 D、間距不超過 max → 每一組要移動的距離（正數） */
function arFill(D, max, reach) { return skArrSteps({ mode: 'fill', D: D > 0 ? D : 0, max: max >= 1 ? max : 0 }, reach && reach.line ? { line: true, d: reach.D } : null); }
const arEl = (id) => document.getElementById(id), arNum = (id) => Number(String(arEl(id)?.value ?? '').trim());
function arOffsets() {
  const ax = arEl('m-arr-axis'); if (!ax) return []; const item = getCurrentItem(), axis = Number(ax.value), sg = Number(arEl('m-arr-dir')?.value) < 0 ? -1 : 1;
  if (arEl('m-arr-how')?.value === 'fill') { const r = arState.reach; return arFill(arNum('m-arr-reach'), arNum('m-arr-max'), r && r.axis === axis && r.sg === sg ? r : null).slice(0, 200).map(v => sg * v); }
  const n = Math.max(1, Math.min(50, Math.round(arNum('m-arr-cnt')) || 1)), g = Math.abs(arNum('m-arr-gap')) || 0, step = Math.abs(arrStep(item, axis, g)); return step < 0.5 ? [] : Array.from({ length: n }, (_, i) => p110r(sg * step * (i + 1)));
}
function arDirOpts() { const ax = arEl('m-arr-axis'), d = arEl('m-arr-dir'); if (!ax || !d) return; const v = d.value || '1', [p, m] = AR_DIRN[Number(ax.value)] || AR_DIRN[0]; d.innerHTML = `<option value="1">${p}</option><option value="-1">${m}</option>`; d.value = v; }
function arReachNow(fill) { const ax = arEl('m-arr-axis'); if (!ax) return; arState.reach = arReach(getCurrentItem(), arSel(), Number(ax.value), Number(arEl('m-arr-dir').value) < 0 ? -1 : 1); if (fill !== false) { const i = arEl('m-arr-reach'); if (i) i.value = arState.reach ? arState.reach.D : ''; } }
function arShowHow() { const f = arEl('m-arr-how')?.value === 'fill'; if (arEl('m-arr-fill')) arEl('m-arr-fill').style.display = f ? '' : 'none'; if (arEl('m-arr-fixbox')) arEl('m-arr-fixbox').style.display = f ? 'none' : ''; }
function arOnInput(e) { if (!arEl('m-arr-how')) return; const id = e.target?.id; if (id === 'm-arr-axis') arDirOpts(); if (id === 'm-arr-axis' || id === 'm-arr-dir') arReachNow(); if (id === 'm-arr-how') arShowHow(); arrPrevDraw(); }
openArrayCopyModal = function () {
  if (!appState.selectedObjs.length) { toSelectTool(); return arPickSet(true); } arState.reach = null; const n = appState.selectedObjs.length;
  openModal({
    title: `等距陣列（已選 ${n} 件）`, confirmText: '排上去',
    bodyHtml: `<div class="form-grid-3"><div class="field"><label for="m-arr-how">排法</label><select class="input" id="m-arr-how"><option value="fill">平均排滿</option><option value="fix">固定間距</option></select></div><div class="field"><label for="m-arr-axis">方向</label><select class="input" id="m-arr-axis"><option value="0">X 軸（左右）</option><option value="1">Y 軸（上下）</option><option value="2" selected>Z 軸（前後）</option></select></div><div class="field"><label for="m-arr-dir">往哪邊</label><select class="input" id="m-arr-dir"><option value="1">往前</option><option value="-1">往後</option></select></div></div>`
      + `<div class="form-grid-3" id="m-arr-fill"><div class="field"><label for="m-arr-reach">範圍 (mm)</label><input class="input num" id="m-arr-reach" type="number" min="0" step="1" /></div><div class="field"><label for="m-arr-max">間距不超過 (mm)</label><input class="input num" id="m-arr-max" type="number" min="1" step="1" value="455" /></div><div class="field"><label>會加</label><div class="row-sub" id="m-arr-res" style="font-weight:600;color:var(--text);padding-top:6px;"></div></div></div>`
      + `<div id="m-arr-fixbox" style="display:none;"><div class="form-grid-3"><div class="field"><label for="m-arr-cnt">加幾組</label><input class="input num" id="m-arr-cnt" type="number" min="1" max="50" value="3" /></div><div class="field"><label for="m-arr-gap">間距 (mm)</label><input class="input num" id="m-arr-gap" type="number" min="0" value="450" /></div><div class="field"><label for="m-arr-mode">間距算法</label><select class="input" id="m-arr-mode"><option value="cen" selected>中心到中心</option><option value="gap">料與料之間的空隙</option></select></div></div></div>`
      + `<div class="row-sub" id="m-arr-note" style="color:#2f7df6;font-weight:600;margin-top:8px;"></div><div class="row-sub">範圍會自動找這個方向最近的料或牆面，可以自己改。步驟 2 的裁切和步驟 1 的備料會自動補上。</div>`,
    onConfirm: () => {
      const item = getCurrentItem(), axis = Number(arEl('m-arr-axis').value), offs = arOffsets(), refs = arSel();
      if (!refs.length) { showToast('選的料已經不在了', 'warning'); return; } if (!offs.length) { showToast(arEl('m-arr-how')?.value === 'fill' ? '沒有要加的。把範圍改大，或把間距改小' : '間距要大於 0', 'warning'); return false; }
      pushUndoSnapshot(`陣列 ${offs.length} 組`); const made = [];
      offs.forEach(o => { made.push(...cloneMoved(item, refs.map(r => ({ r, d: getObjectData(item, r) })).filter(x => x.d).map(x => { const p = [...x.d.pos]; p[axis] += o; return { r: x.r, d: x.d, pos: p }; }))); });
      appState.selectedObjs = made; saveLibraryToStorage(); renderAll(false); showToast(`已排好 ${offs.length} 組，共 ${made.length} 件`);
    }
  });
};
{ const _ams = arrModalSetup;
  arrModalSetup = function () {
    const ax = arEl('m-arr-axis'); if (!ax || ax.dataset.ready) return; if (!arEl('m-arr-how')) return _ams(); ax.dataset.ready = '1'; modalBackdrop.classList.add('side-modal'); arrCam = { p: editCamera.position.clone(), t: editOrbit.target.clone() };
    const item = getCurrentItem(), refs = arSel(), B = arBox110(item, refs); let side = 2, long = 0;
    if (B) { const e = [0, 1, 2].map(a => B.max[a] - B.min[a]); long = e[0] >= e[2] ? 0 : 2; side = long === 0 ? 2 : 0; const nm = a => a === 0 ? 'X 紅色軸' : 'Z 藍色軸'; ax.options[long].textContent = `沿著料長方向（${nm(long)}）`; ax.options[side].textContent = `往旁邊並排（${nm(side)}）`; ax.options[1].textContent = '往上疊（Y 綠色軸）'; }
    let pick = null; for (const a of [side, long]) { const cs = [1, -1].map(sg => arReach(item, refs, a, sg)).filter(r => r && r.D >= 200 && r.D <= 15000); if (cs.length) { pick = cs.sort((p, q) => q.D - p.D)[0]; break; } }
    ax.value = String(pick ? pick.axis : side); arDirOpts(); arEl('m-arr-dir').value = String(pick ? pick.sg : 1); arEl('m-arr-how').value = pick ? 'fill' : 'fix'; arReachNow(); arShowHow();
    modalDialog.addEventListener('input', arOnInput); modalDialog.addEventListener('change', arOnInput); arrPrevDraw();
  };
}
{ const _apd = arrPrevDraw;
  arrPrevDraw = function () {
    if (!arEl('m-arr-how')) return _apd(); arrPrevClear(); const ax = arEl('m-arr-axis'); if (!ax) return;
    const axis = Number(ax.value), offs = arOffsets(), fill = arEl('m-arr-how').value === 'fill', dir = new THREE.Vector3(), box = new THREE.Box3(), mat = () => new THREE.MeshBasicMaterial({ color: 0x2f7df6, transparent: true, opacity: 0.42, depthWrite: false }); dir.setComponent(axis, 1);
    arSel().forEach(r => { const root = relMeshOf(r); if (!root) return; root.updateMatrixWorld(true); box.expandByObject(root); root.traverse(m => { if (!m.isMesh || !m.geometry) return; offs.forEach(o => { const g = new THREE.Mesh(m.geometry.clone(), mat()); g.applyMatrix4(m.matrixWorld); g.position.addScaledVector(dir, o); arrPrev.add(g); }); }); });
    const last = offs.length ? offs[offs.length - 1] : 0;
    if (!box.isEmpty() && Math.abs(last) > 0.5) { const c = box.getCenter(new THREE.Vector3()), len = Math.abs(last); c.y = box.max.y + 30; const ar = new THREE.ArrowHelper(dir.clone().multiplyScalar(Math.sign(last)), c, len, AXC[axis], Math.min(160, len * 0.3), Math.min(90, len * 0.16)); ar.traverse(o => { if (o.material) o.material.depthTest = false; o.renderOrder = 999; }); arrPrev.add(ar); }
    if (arrPrev.children.length) { arrPrev.updateMatrixWorld(true); const pb = new THREE.Box3(); arrPrev.children.forEach(c => { if (c.isMesh) pb.expandByObject(c); }); pb.union(box);
      const out = () => { editCamera.updateMatrixWorld(true); const pts = [0, 1, 2, 3, 4, 5, 6, 7].map(i => new THREE.Vector3(i & 1 ? pb.max.x : pb.min.x, i & 2 ? pb.max.y : pb.min.y, i & 4 ? pb.max.z : pb.min.z).project(editCamera)); return pts.some(v => Math.abs(v.x) > 0.8 || Math.abs(v.y) > 0.72 || v.z > 1); };
      if (out()) { const off = editCamera.position.clone().sub(editOrbit.target); editOrbit.target.copy(pb.getCenter(new THREE.Vector3())); editCamera.position.copy(editOrbit.target).add(off); for (let i = 0; i < 14 && out(); i++) { off.multiplyScalar(1.12); editCamera.position.copy(editOrbit.target).add(off); } editOrbit.update(); } }
    const D = arNum('m-arr-reach'), mx = arNum('m-arr-max'), nn = D > 0 && mx >= 1 ? Math.ceil(D / mx - 1e-6) : 0, r = arState.reach, res = arEl('m-arr-res'), note = arEl('m-arr-note');
    if (res) res.textContent = fill ? (offs.length ? `${offs.length} 組，實際間距 ${p110r(D / nn)} mm` : '—') : '';
    if (note) note.textContent = fill ? (r ? `範圍是到最近的${r.n}（${r.line ? '中心到中心' : '牆面內側'} ${r.D} mm）。${offs.length ? `藍色是會加的 ${offs.length} 組。` : ''}` : '這個方向找不到對面的料或牆，請自己填範圍。') : (offs.length ? `藍色是會加的 ${offs.length} 組，每組相距 ${p110r(Math.abs(offs[0]))} mm。` : '間距要大於 0。');
    ax.style.boxShadow = `inset 4px 0 0 ${AXS[axis]}`;
  };
}

/* ── A10 參考線：加「高度」線（Y），畫成該高度的方框＋十字；拖料、放料上下會吸附 ── */
function p110Span(item) {
  try { const R = roomBox(item); if (R) return [R.x0, R.x1, R.z0, R.z1]; } catch {}
  const bs = (item.site || []).filter(x => !x.hide && Array.isArray(x.size)).map(x => ({ min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) })).concat(item.assemblyItems.map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean));
  if (!bs.length) return [-3000, 3000, -3000, 3000]; const lo = (k) => Math.min(...bs.map(b => b.min[k])) - 300, hi = (k) => Math.max(...bs.map(b => b.max[k])) + 300; return [lo(0), hi(0), lo(2), hi(2)];
}
addGuides = function (g, item) {
  if (g !== editContentGroup || appState.editStep !== 3) return; let R = null;
  const put = (pts, gd, seg) => { const geo = new THREE.BufferGeometry().setFromPoints(pts), m = new THREE.LineBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9, depthTest: false }), ln = seg ? new THREE.LineSegments(geo, m) : new THREE.Line(geo, m); ln.renderOrder = 5; ln.userData.guide = gd.id; g.add(ln); };
  (item.guides || []).forEach(gd => { if (gd.hide) return; const L = 9000;
    if (gd.axis === 'y') { if (!R) R = p110Span(item); const [x0, x1, z0, z1] = R, y = gd.v, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, V = (x, z) => new THREE.Vector3(x, y, z); put([V(x0, z0), V(x1, z0), V(x1, z0), V(x1, z1), V(x1, z1), V(x0, z1), V(x0, z1), V(x0, z0), V(x0, cz), V(x1, cz), V(cx, z0), V(cx, z1)], gd, true); return; }
    put(gd.axis === 'x' ? [new THREE.Vector3(gd.v, 1.5, -L), new THREE.Vector3(gd.v, 1.5, L)] : [new THREE.Vector3(-L, 1.5, gd.v), new THREE.Vector3(L, 1.5, gd.v)], gd); });
};
{ const _sg = syncGuide;
  syncGuide = function (s3) {
    _sg(s3); if (guidePanel.style.display === 'none') return; const item = getCurrentItem(); if (!item) return;
    const sel = document.getElementById('guide-axis'); if (sel && !sel.querySelector('option[value="y"]')) sel.insertAdjacentHTML('beforeend', '<option value="y">Y 綠軸高度（水平線）</option>');
    const ed = guidePanel.querySelector('.guide-edges'); if (ed && !ed.querySelector('[data-axis="y"]')) ed.insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-sm" data-g="edge" data-axis="y" data-side="1" title="料的頂面高度，偏移往上">上緣</button><button type="button" class="btn btn-sm" data-g="edge" data-axis="y" data-side="-1" title="料的底面高度，偏移往下">下緣</button>');
    guideList(item).forEach(gd => { if (gd.axis !== 'y') return; const inp = [...guidePanel.querySelectorAll('[data-g-v]')].find(i => i.dataset.gV === gd.id), row = inp?.closest('.guide-row'); if (!row) return; const t = row.querySelector('.guide-ax'); if (t) t.textContent = '高度 =';
      row.querySelectorAll('[data-g="snap"]').forEach(b => { b.textContent = b.dataset.m === 'min' ? '底面貼線' : b.dataset.m === 'max' ? '頂面貼線' : '中心對線'; }); });
  };
}
guidePanel.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-g]'); if (!b) return; const act = b.dataset.g, item = getCurrentItem(); if (!item) return;
  if (act === 'edge' && b.dataset.axis === 'y') { e.stopPropagation(); const sel = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer'), x = sel.length === 1 && objExtent(item, sel[0]); if (!x) return; const side = Number(b.dataset.side), off = Number(document.getElementById('guide-off')?.value) || 0, v = p110r((side > 0 ? x.max[1] : x.min[1]) + side * off); return guideChanged('新增高度參考線', () => guideList(item).push({ id: uid('gd'), axis: 'y', v })); }
  if (act === 'snap') { const gd = guideList(item).find(x => x.id === b.dataset.id); if (gd?.axis !== 'y') return; e.stopPropagation(); const xs = appState.selectedObjs.filter(r => r.kind === 'wood' || r.kind === 'layer').map(r => objExtent(item, r)).filter(Boolean); if (!xs.length) return; const m = b.dataset.m;
    return guideChanged('對齊高度參考線', () => xs.forEach(x => { const cur = m === 'min' ? x.min[1] : m === 'max' ? x.max[1] : (x.min[1] + x.max[1]) / 2; x.d.pos[1] = p110r(x.d.pos[1] + gd.v - cur); })); }
}, true);

/* ── A11 貼牆放料：按 V 換「直立」，長度從地板頂到樓板（中間有東西就停在那裡），左右跟著游標並吸附旁邊的料 ── */
function wlVertCore(item, sx, pt, na, ns, raw, flip) {
  const nar = Math.min(raw.w, raw.h), wid = Math.max(raw.w, raw.h), T = flip ? wid : nar, Wd = flip ? nar : wid, ta = na === 0 ? 2 : 0;
  const box = (x) => ({ x, min: [0, 1, 2].map(a => x.pos[a] - x.size[a] / 2), max: [0, 1, 2].map(a => x.pos[a] + x.size[a] / 2) }), W = box(sx), p0 = ns > 0 ? W.max[na] : W.min[na], nlo = Math.min(p0, p0 + ns * T), nhi = Math.max(p0, p0 + ns * T);
  const sites = (item.site || []).filter(x => x !== sx && !x.hide && Array.isArray(x.size)).map(box), parts = item.assemblyItems.map(p => objExtent(item, { kind: 'wood', id: p.instanceId })).filter(Boolean);
  const inN = (b, pad = 0) => b.max[na] > nlo + 0.5 - pad && b.min[na] < nhi - 0.5 + pad, cy = pt[1], c0 = pt[ta];
  let lo = W.min[ta], hi = W.max[ta]; sites.forEach(b => { if (!inN(b) || !(b.max[1] > cy && b.min[1] < cy)) return; if (b.max[ta] <= c0 + 0.5) lo = Math.max(lo, b.max[ta]); else if (b.min[ta] >= c0 - 0.5) hi = Math.min(hi, b.min[ta]); });
  if (hi - lo < Wd - 0.5) return { bad: '這裡太窄，放不下' };
  let tc = c0, snapN = '', best = 45; const tryT = (v, n) => { const d = Math.abs(v - c0); if (d < best) { best = d; tc = v; snapN = n; } };
  tryT(lo + Wd / 2, '靠到牆角'); tryT(hi - Wd / 2, '靠到牆角');
  parts.forEach(b => { if (!inN(b, 300)) return; tryT(b.max[ta] + Wd / 2, '貼著旁邊的料'); tryT(b.min[ta] - Wd / 2, '貼著旁邊的料'); tryT(b.min[ta] + Wd / 2, '和旁邊的料切齊'); tryT(b.max[ta] - Wd / 2, '和旁邊的料切齊'); });
  tc = Math.max(lo + Wd / 2, Math.min(hi - Wd / 2, tc)); const tlo = tc - Wd / 2, thi = tc + Wd / 2; let y0 = W.min[1], y1 = W.max[1], blocked = false, upN = '樓板', dnN = '地板';
  sites.map(b => ({ b, n: p110SiteName(b.x, 1, 0) })).concat(parts.map(b => ({ b, n: '料' }))).forEach(({ b, n }) => { if (!inN(b) || !(b.max[ta] > tlo + 0.5 && b.min[ta] < thi - 0.5)) return;
    if (b.max[1] <= cy + 0.5) { if (b.max[1] > y0) { y0 = b.max[1]; dnN = n === '樓板' ? '地板' : n; } } else if (b.min[1] >= cy - 0.5) { if (b.min[1] < y1) { y1 = b.min[1]; upN = n === '地板' ? '樓板' : n; } } else blocked = true; });
  const len = p110r(y1 - y0); if (blocked || len < 10) return { bad: blocked ? '這個位置已經有料了' : '這裡放不下' };
  return { vert: true, na, ns, ta, p0, yb: p110r(y0), V: len, T, Wd, tc: p110r(tc), lo: y0, len, pieces: p110Pieces(len, raw.length), raw, snapN, top: p110r(y1), upN, dnN };
}
/* 直立料的轉向：長度朝上，厚度 T 朝牆面法線方向 */
function wlVertRot(na, T, raw) { const X = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(); N.setComponent(na, 1); let Y, Z; if (Math.abs(T - raw.h) < 0.01) { Y = N; Z = new THREE.Vector3().crossVectors(X, Y); } else { Z = N; Y = new THREE.Vector3().crossVectors(Z, X); } const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ'); return [e.x, e.y, e.z]; }
function wlCalcV(e) {
  if (e.ray) raycaster.ray.copy(e.ray); else cpRay(e); const item = getCurrentItem(), h = wlPick(); if (!h) return null;
  const front = raycaster.intersectObjects(editContentGroup.children.filter(c => c.userData?.kind === 'wood' || c.userData?.kind === 'layer'), true)[0]; if (front && front.distance < h.distance - 1) return null;
  const sx = (item.site || []).find(x => x.id === h.object.userData.site); if (!sx) return null; const raw = item.rawMaterials.find(r => r.id === wl.rawId) || item.rawMaterials[0], na = Math.abs(h.face.normal.x) > 0.5 ? 0 : 2;
  return wlVertCore(item, sx, [h.point.x, h.point.y, h.point.z], na, Math.sign(h.face.normal.getComponent(na)) || 1, raw, wl.flip);
}
{ const _c = wlCalc; wlCalc = function (e) { return wl?.vert ? wlCalcV(e) : _c(e); }; }
{ const _b = wlBoxes; wlBoxes = function (c) { if (!c.vert) return _b(c); let t = c.yb; return c.pieces.map(L => { const pos = [0, 0, 0], size = [0, 0, 0]; pos[1] = t + L / 2; pos[c.ta] = c.tc; pos[c.na] = c.p0 + c.ns * c.T / 2; size[1] = L; size[c.ta] = c.Wd; size[c.na] = c.T; t += L; return { pos, size, L }; }); }; }
{ const _s = wlShow;
  wlShow = function (e) {
    _s(e); const c = wl?.c; if (!c || c.bad) return;
    if (!c.vert) { wlTip.innerHTML += '<br><span style="opacity:.7">按 V 換直立</span>'; return; }
    wlTip.innerHTML = `<b>直立</b>　長 <b>${c.len} mm</b>（${c.dnN}頂到${c.upN}）` + (c.pieces.length > 1 ? `<br>→ ${c.pieces.join(' + ')} 對接` : '') + `<br>貼牆出 ${c.T}、寬 ${c.Wd}（R 換方向）${c.snapN ? `<br><span style="color:#7be0b0">${c.snapN}</span>` : ''}<br><span style="opacity:.7">點一下放上去 · 按 V 換回水平</span>`;
  };
}
{ const _w = wlCommit;
  wlCommit = function (c) {
    if (!c.vert) return _w(c); const item = getCurrentItem(), raw = c.raw, fix = (a) => { const q = Math.round(a / (Math.PI / 2)); return Math.abs(a - q * Math.PI / 2) < 1e-6 ? q * Math.PI / 2 : a; };
    pushUndoSnapshot(`貼牆直立 ${c.pieces.length} 支`); const rot = wlVertRot(c.na, c.T, raw).map(fix);
    wlBoxes(c).forEach(b => { const len = p110r(b.L), q = cutFor(item, raw.id, len, null).c; if (q.qty - cutPlaced(item, q.id) <= 0) q.qty += 1; item.assemblyItems.push({ instanceId: uid('inst'), stepId: appState.activeSubStepId, cutReqId: q.id, name: q.name ? `${q.name} ${len}mm` : `加工件 ${len}mm`, w: raw.w, h: raw.h, length: len, pos: b.pos.map(p110r), rot: [...rot], color: sanitizeColor(q.color, '#e09f3e') }); });
    wl.typed = ''; wl.c = null; wlClear(); saveLibraryToStorage(); renderAll(false); showToast(`已放 ${c.pieces.length} 支直立角材（長 ${c.len}mm${c.pieces.length > 1 ? '，對接' : ''}）。繼續點牆面可以再放`);
  };
}
function wlVert(on) { if (!wl) return; wl.vert = on ?? !wl.vert; if (wl.ev) { wl.c = wlCalc(wl.ev); wlShow(wl.ev); } modeSync(); tbSync(); showToast(wl.vert ? '直立：從地板頂到樓板' : '水平：貼牆橫放'); }
window.addEventListener('keydown', (e) => { if (!wl || e.ctrlKey || e.metaKey || e.altKey || (e.key || '').toLowerCase() !== 'v') return; const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; e.preventDefault(); e.stopImmediatePropagation(); wlVert(); }, true);
document.addEventListener('click', (e) => { if (e.target.closest?.('[data-wlv]')) { e.stopPropagation(); wlVert(); } });
{ const _tv = tbView;
  tbView = function () {
    const v = _tv(); if (!v || !wl || cp || st || arPick) return v; const b = `<button type="button" data-tb="vert">${wl.vert ? '換水平' : '換直立'}</button>`; v.sig += wl.vert ? '|v' : '|h';
    if (wl.vert) { const c = wl.c; if (!c || c.bad) return { ...v, html: `<div class="tb-one"><span><b>貼牆直立</b>　點要放的牆面</span>${b}<button type="button" data-tb="end">結束</button></div>` };
      return { sig: v.sig, ok: true, vals: {}, msg: `直立 長 ${c.len} mm${c.pieces.length > 1 ? `（${c.pieces.join(' + ')} 對接）` : ''}，貼牆出 ${c.T}${c.snapN ? ` · ${c.snapN}` : ''}`, html: `<div class="tb-msg" data-tbm></div><div class="tb-foot"><button type="button" data-tb="end">結束</button>${b}<button type="button" data-tb="flip">換方向</button><button type="button" class="pri" data-tb="ok">放上去</button></div>` }; }
    v.html = v.html.replace('<button type="button" data-tb="end">', b + '<button type="button" data-tb="end">'); return v;
  };
}
tbar.addEventListener('click', (e) => { if (e.target.closest('[data-tb="vert"]') && wl) wlVert(); });
try { if (appState.viewMode === 'edit' && appState.editStep === 3) renderAll(false); } catch {}

/* ── 112. 畫面實測的修正 ── */
function frameNewStock(id) { if (!String(id).startsWith('cl:')) return null; const cl = appState.commonLayers.find(x => 'cl:' + x.id === id); return cl ? { id: uid('stk'), name: String(cl.name || '面材').replace(/\s*#\d+$/, ''), w: cl.w, h: cl.h, d: cl.d, color: cl.color, opacity: cl.opacity ?? 0.9, qty: 0, _new: true } : null; }
function viewBounds() { const b = computeGroupBounds(editContentGroup); if (!siteVisible || appState.viewMode !== 'edit' || appState.editStep !== 3) return b; const box = new THREE.Box3(); editContentGroup.children.filter(c => c.userData?.site && c.visible).forEach(c => box.expandByObject(c)); if (box.isEmpty()) return b; if (b) box.union(b.box); const center = new THREE.Vector3(), size = new THREE.Vector3(); box.getCenter(center); box.getSize(size); return { box, center, size }; }
/* 切到別的步驟或總覽：複製、拉伸、貼牆放這些工具一起收掉，不留預覽 */
{ const _g = ghostGuard; ghostGuard = function () { _g(); if (appState.viewMode === 'edit' && appState.editStep === 3) return; try { cpEnd(); } catch {} try { stEnd(); } catch {} try { wlEnd(); } catch {} }; }
/* 復原、重做後，現場環境面板的數字跟著換 */
{ const u = performUndo, r = performRedo, re = () => { siteSig = ''; roomIn = null; try { syncSite(appState.viewMode === 'edit' && appState.editStep === 3); } catch {} };
  performUndo = function (...a) { const v = u.apply(this, a); re(); return v; }; performRedo = function (...a) { const v = r.apply(this, a); re(); return v; }; document.getElementById('btn-undo').onclick = () => performUndo(); document.getElementById('btn-redo').onclick = () => performRedo(); }

/* ── 113. 審查修正 ── */
function spLoc(rot, v) { const A = spAxes(rot); return A.map(a => r10(a.x * v[0] + a.y * v[1] + a.z * v[2])); }
function spNow(p) { if (!p.spOff) return null; if (!isVec3(p.spL)) return p.spOff; const A = spAxes(p.rot); return [0, 1, 2].map(i => r10(A[0].getComponent(i) * p.spL[0] + A[1].getComponent(i) * p.spL[1] + A[2].getComponent(i) * p.spL[2])); }
/* 存檔前替還沒記方向的補強料記下來（剛放好時方向一定和主料一致） */
{ const _sv = saveLibraryToStorage; saveLibraryToStorage = function (...a) { try { (getCurrentItem()?.assemblyItems || []).forEach(p => { if (p.spOff && !isVec3(p.spL)) p.spL = spLoc(p.rot, p.spOff); }); } catch {} return _sv.apply(this, a); }; }
/* N11：步驟 3 的視角記住；回來時還原（只在同一個工項、同一種相機時） */
var camSaved = {};
function camKeep() { try { if (appState.viewMode === 'edit' && appState.editStep === 3) camSaved[appState.activeItemId] = { cam: editCamera, p: editCamera.position.clone(), t: editOrbit.target.clone(), z: editCamera.zoom }; } catch {} }
function camBack() { try { const c = camSaved[appState.activeItemId]; if (!c || appState.viewMode !== 'edit' || appState.editStep !== 3 || c.cam !== editCamera) return; editCamera.position.copy(c.p); editOrbit.target.copy(c.t); editCamera.zoom = c.z; editCamera.updateProjectionMatrix(); editOrbit.update(); } catch {} }
{ const _mb = document.querySelectorAll('.mode-btn'); _mb.forEach(b => b.addEventListener('click', camKeep, true)); _mb.forEach(b => b.addEventListener('click', () => setTimeout(camBack, 0))); }
/* N8：新加的樑、柱捲到看得到的地方 */
{ const _as = addSiteObject; addSiteObject = function (...a) { const n0 = (getCurrentItem()?.site || []).length, r = _as.apply(this, a); const L = getCurrentItem()?.site || []; if (L.length > n0) { const id = L[L.length - 1].id; setTimeout(() => document.querySelector(`[data-site-id="${CSS.escape(id)}"][data-site-k="name"]`)?.closest('.site-row')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 120); } return r; }; }
/* merge F1：任何貼齊／對齊工具開始前，先收掉跟著游標的料 */
{ const _rs = relStart; relStart = function (...a) { if (ghost?.fresh) fgEnd(); else if (ghost) endGhost(false); return _rs.apply(this, a); }; }

/* ── 115A. 產生骨架：重複、樑底、天花副骨、兩面 ── */
/* 房間裡最低的樑（名稱有樑／梁、在房間範圍內、樑底高於房高一半）；回傳離地高度 */
function rfBeam(item, R) { const B = (item?.site || []).filter(x => !x.hide && /樑|梁/.test(x.name || '') && x.pos[0] + x.size[0] / 2 > R.x0 + 1 && x.pos[0] - x.size[0] / 2 < R.x1 - 1 && x.pos[2] + x.size[2] / 2 > R.z0 + 1 && x.pos[2] - x.size[2] / 2 < R.z1 - 1).map(x => ({ n: String(x.name), y: x.pos[1] - x.size[1] / 2 - R.y0 })).filter(b => b.y > R.h / 2 && b.y < R.h + 1).sort((a, b) => a.y - b.y); return B[0] || null; }
function rfBeamSpan(px, R) { const b = rfBeam(getCurrentItem(), R); return `<span class="rf-beam" id="${px}-beam"${b ? ` data-yb="${Math.round(b.y)}" data-nm="${esc(b.n)}"` : ''} hidden style="flex-basis:100%;color:#b45309;font-weight:600;"></span>`; }
/* 視窗裡的提示跟著欄位更新：立面沒貼牆→提示選兩面；天花有樑→樑底提示；依面材排天花→每片內再分自動帶入 */
function plSync(px) {
  const g = id => document.getElementById(px + id); if (!g('-tilt')) return; const at = g('-at')?.value || '', tilt = Number(g('-tilt').value) || 0, c = Math.cos(tilt * Math.PI / 180);
  const hint = g('-dthint'); if (hint) hint.hidden = !(Math.abs(c) < 0.3 && !at && g('-dt')?.value !== '2');
  const bs = g('-beam'); if (bs) { const yb = Number(bs.dataset.yb) || 0; if (at === 'ceil' && yb > 0) { const it = getCurrentItem(), raw = id => it?.rawMaterials.find(r => r.id === g(id)?.value), ra = raw('-ra'), rb = raw('-rb'), roll = g('-roll')?.value === '1', t = Math.max(ra ? (roll ? ra.w : ra.h) : 0, rb ? (roll ? rb.w : rb.h) : 0), sh = Number(g('-st')?.selectedOptions?.[0]?.dataset.h) || 0, lim = Math.floor(yb - t - sh), cur = Number(g('-ath')?.value) || 0; bs.textContent = `${bs.dataset.nm || '樑'}底 ${yb}，完成面要低於 ${lim} 才不會碰到樑` + (cur > lim ? `（現在填 ${cur} 會穿進樑）` : ''); bs.hidden = false; } else bs.hidden = true; }
  if (px === 'm-sf') { const sub = g('-sub'); if (sub && !sub.dataset.user) { const op = g('-st')?.selectedOptions?.[0], P = Number(g('-dir')?.value === 'cross' ? op?.dataset.small : op?.dataset.big) || 0, gap = Math.max(0, Number(g('-gap')?.value) || 0); if ((at === 'ceil' || c < -0.7) && P > 0) { const n = Math.ceil((P + gap) / 366.4 - 1e-6); sub.value = String(Math.round((P + gap) / n * 10) / 10); sub.dataset.auto = '1'; } else if (sub.dataset.auto) { sub.value = ''; delete sub.dataset.auto; } } }
}
{ const go = (e) => { const t = e.target; if (!t || !t.closest) return; if (e.type === 'input' && t.id === 'm-sf-sub') { t.dataset.user = '1'; delete t.dataset.auto; return; } const rf = t.closest('[data-rf]'), m = /^(m-(?:fg|sf))-/.exec(t.id || '') || (rf && /^(m-(?:fg|sf))\|/.exec(rf.dataset.rf || '')); if (m) setTimeout(() => plSync(m[1]), 0); };
  ['input', 'change', 'click'].forEach(k => document.addEventListener(k, go)); }
/* #1：同一個位置已經有骨架時，在目前的視窗裡問 */
function fgDupAsk(o, d) {
  const body = document.querySelector('#modal-dialog .modal-body'); if (!body) return showToast(d.msg, 'warning');
  body.querySelector('.fg-dup')?.remove(); const n = `${d.nw} 支料${d.nl ? `、${d.nl} 片板` : ''}`, box = document.createElement('div'); box.className = 'fg-dup'; box.setAttribute('role', 'alert'); box.style.cssText = 'background:#fff7e0;border:1px solid #f0b429;color:#5c3d00;border-radius:8px;padding:10px 12px;margin:0 0 12px;line-height:1.6;';
  box.innerHTML = `<b>${esc(d.msg)}</b><div style="margin-top:4px;">選「取代」會刪掉舊的 ${n}，換成這次的；按一次 Ctrl+Z 就能整個復原。</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;"><button type="button" class="btn btn-sm btn-primary" data-dup="replace">取代舊的那套</button><button type="button" class="btn btn-sm" data-dup="add">仍要再加一套</button></div>`;
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-dup]'); if (!b) return; const k = b.dataset.dup; if (frameBuild({ ...o, dup: k, _del: k === 'replace' ? d : undefined, _ask: undefined }) !== false) closeModal(); });
  const off = () => box.remove(); body.addEventListener('input', off, { once: true }); body.addEventListener('change', off, { once: true }); body.prepend(box); body.scrollTop = 0; box.querySelector('[data-dup]')?.focus();
}

/* ── 115B. 多選：整組位置、整組旋轉、選整組骨架；方向鍵步距；拖曳移動中打距離 ── */
function arrowStep(e) { return e.ctrlKey || e.metaKey ? 1 : e.shiftKey ? 100 : 10; }
var arrowTipDone = false, arrowTipAt = 0;
function arrowTip() { if (arrowTipDone) return; arrowTipDone = true; arrowTipAt = performance.now() + 6000; try { modeSync(); } catch {} setTimeout(() => { try { modeSync(); } catch {} }, 6100); }
{ const _mn = modeNow; modeNow = function () { const r = _mn(); if (Array.isArray(r) && r[0] === 'select' && !bodyDrag?.on && performance.now() < arrowTipAt) return ['select', '方向鍵移動', '每按一下 10mm · Shift＋方向鍵 100mm · Ctrl＋方向鍵 1mm · Alt＋上下＝升降']; return r; }; }
/* 拖曳中打的距離：沿目前拖的方向（取拖最多的那個軸） */
function bdTypedVec(dv, lk, dist) {
  const a = [dv[0], dv[1], dv[2]]; a[lk] = 0; let k = -1; [0, 1, 2].forEach(i => { if (Math.abs(a[i]) > 0.5 && (k < 0 || Math.abs(a[i]) > Math.abs(a[k]))) k = i; });
  if (k < 0 || !Number.isFinite(dist)) return null; const v = [0, 0, 0]; v[k] = Math.sign(a[k]) * dist; return v;
}
function bdDirName(v) { const k = v.findIndex(x => Math.abs(x) > 1e-9); return k < 0 ? '' : [['往右', '往左'], ['往上', '往下'], ['往前', '往後']][k][v[k] > 0 ? 0 : 1]; }
function bdDv(bd) { const v = bd.main.m.position.clone().sub(bd.main.p0); return [v.x, v.y, v.z]; }
function bdTypedTip() {
  const bd = bodyDrag; if (!bd?.on || !bd.typed) return; const v = bdTypedVec(bdDv(bd), bd.lk, Number(bd.typed) || 0);
  dragTip.textContent = `輸入：${bd.typed} mm${v ? ' · ' + bdDirName(v) : ' · 先往要移的方向拖一點'}　按 Enter 確定`; dragTip.classList.add('show');
}
function bdTypedGo() {
  const bd = bodyDrag; if (!bd?.on) return; const n = Number(bd.typed); bd.typed = '';
  if (!(n > 0) || n > 30000) { showToast('距離請打大於 0 的數字', 'warning'); return; }
  const v = bdTypedVec(bdDv(bd), bd.lk, n); if (!v) { showToast('先往要移的方向拖一點，再打距離', 'warning'); return; }
  const it = getCurrentItem(), c0 = grpClash(it), cur = bd.main.m.position.clone().sub(bd.main.p0), d = new THREE.Vector3(v[0], v[1], v[2]).sub(cur), copy = !!bd.copy;
  bd.group.forEach(x => x.m.position.add(d)); bodyDragEnd(true); if (copy) return;
  let w = ''; try { if (c0) w = clashSay(c0, siteClash(getCurrentItem())); } catch {} if (w) showToast(`已${bdDirName(v)}移 ${n}mm；${w}`, 'warning'); else showToast(`已${bdDirName(v)}移 ${n}mm`);
}
window.addEventListener('keydown', (e) => {
  const bd = bodyDrag; if (!bd?.on || e.ctrlKey || e.metaKey || e.altKey) return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if (/^[0-9.]$/.test(e.key)) { eat(); bd.typed = bd.typed || ''; if (bd.typed.length < 7) bd.typed += e.key; return bdTypedTip(); }
  if (e.key === 'Backspace') { eat(); if (bd.typed) { bd.typed = bd.typed.slice(0, -1); bdTypedTip(); } return; }
  if (e.key === 'Enter') { eat(); if (bd.typed) bdTypedGo(); }
}, true);
window.addEventListener('pointermove', () => { if (bodyDrag?.on && bodyDrag.typed) bdTypedTip(); });
/* 打了距離沒按 Enter 就放開滑鼠：照打的距離放，不丟掉 */
window.addEventListener('pointerup', () => { if (bodyDrag?.on && bodyDrag.typed) bdTypedGo(); }, true);

/* 整組：外框、移動、旋轉（一個動作一個復原點；固定點、備忘、尺寸線跟著料走） */
function grpBox(item, refs) {
  const B = refs.map(r => objExtent(item, r)).filter(Boolean); if (!B.length) return null;
  return { min: [0, 1, 2].map(k => r10(Math.min(...B.map(b => b.min[k])))), max: [0, 1, 2].map(k => r10(Math.max(...B.map(b => b.max[k])))) };
}
function grpClash(item) { try { return siteClash(item); } catch { return null; } }
function grpPre(item) { return (item.modRules || []).map(r => ({ r, l: [...(r.layerIds || [])], b: [...(r.blockIds || [])] })); }
/* 存檔時自動排列會重做面材、接縫短料（換了編號），選取跟著換成新的 */
function grpKeep(item, refs, pre) {
  const out = refs.filter(x => getObjectData(item, x)), seen = new Set(out.map(x => x.kind + '|' + x.id)), add = (kind, id) => { if (!seen.has(kind + '|' + id) && getObjectData(item, { kind, id })) { seen.add(kind + '|' + id); out.push({ kind, id }); } };
  refs.filter(x => !getObjectData(item, x)).forEach(x => pre.forEach(o => { if (x.kind === 'layer' && o.l.includes(x.id)) (o.r.layerIds || []).forEach(id => add('layer', id)); if (x.kind === 'wood' && o.b.includes(x.id)) (o.r.blockIds || []).forEach(id => add('wood', id)); }));
  return out;
}
function grpDone(item, refs, pre, c0) {
  saveLibraryToStorage(); const sel = grpKeep(item, refs, pre); appState.selectedObjs = sel; let warn = ''; try { if (c0) warn = clashSay(c0, siteClash(item)); } catch {}
  const b = grpBox(item, sel); if (b && b.min[1] < -0.5) warn = (warn ? warn + '；' : '') + `整組最低點在地面下 ${r10(-b.min[1])}mm`; return { sel, warn };
}
function grpMove(item, refs, dv, label) {
  const v = [0, 1, 2].map(k => Number(dv[k]) || 0); if (!refs.length || v.every(x => Math.abs(x) < 0.05)) return null;
  try { commitNudgeSession(); } catch {} const c0 = grpClash(item), pre = grpPre(item); pushUndoSnapshot(label || '整組移動');
  refs.forEach(r => { const d = getObjectData(item, r); if (d) d.pos = d.pos.map((x, k) => r10(x + v[k])); });
  return grpDone(item, refs, pre, c0);
}
function grpRotSnap(a) { const k = Math.round(a / (Math.PI / 2)); return Math.abs(a - k * Math.PI / 2) < 1e-6 ? k * Math.PI / 2 + 0 : a; }
/* 繞垂直軸轉，軸心＝整組外框中心。角材、板材的 rot 前乘同一個旋轉（同 108f）；固定點轉它的法線；補強料的偏移、面材與接縫短料的規則也一起轉 */
function grpTurn(item, refs, deg) {
  const a = Number(deg); if (!refs.length || !Number.isFinite(a) || Math.abs(a % 360) < 0.01) return null; const b = grpBox(item, refs); if (!b) return null;
  try { commitNudgeSession(); } catch {} const c0 = grpClash(item), pre = grpPre(item); pushUndoSnapshot(`整組旋轉 ${r10(a)}°`);
  const Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a * Math.PI / 180), cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2, V = new THREE.Vector3(), W = new Set();
  const turn = (v) => V.set(v[0], v[1], v[2]).applyQuaternion(Q), tv = (v) => { turn(v); return [r10(V.x), r10(V.y), r10(V.z)]; }, rotOf = (r) => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])).premultiply(Q), 'XYZ'); return [e.x, e.y, e.z].map(grpRotSnap); };
  refs.forEach(r => { const d = getObjectData(item, r); if (!d) return; turn([d.pos[0] - cx, d.pos[1], d.pos[2] - cz]); d.pos = [r10(V.x + cx), r10(V.y), r10(V.z + cz)];
    if (r.kind === 'fastener') { if (isVec3(d.n)) { turn(d.n); d.n = [V.x, V.y, V.z].map(x => Math.round(x * 1e6) / 1e6 + 0); } return; }
    if (Array.isArray(d.rot)) d.rot = rotOf(d.rot); if (r.kind === 'wood') { W.add(d.instanceId); if (isVec3(d.spOff)) d.spOff = tv(d.spOff); } });
  (item.modRules || []).forEach(r => { if (!W.has(r.first) || !W.has(r.last)) return; if (r.sheet) { if (isVec3(r.sheet.off)) r.sheet.off = tv(r.sheet.off); if (Array.isArray(r.sheet.rot)) r.sheet.rot = rotOf(r.sheet.rot); r.sig = ''; } if (r.block) { r.block.offs = (r.block.offs || []).map(tv); if (Array.isArray(r.block.rot)) r.block.rot = rotOf(r.block.rot); } });
  return grpDone(item, refs, pre, c0);
}
/* 同一條線上接起來的料（續接的主料），或貼在這支料上的續接補強料 */
function grpLine(p, q) {
  if (p.fg && q.fg && p.fg !== q.fg) return false; if (p.spOff && q.spOff) return false; if (p.spOff) [p, q] = [q, p]; const u = spAxes(p.rot)[0], v = spAxes(q.rot)[0]; if (Math.abs(Math.abs(u.dot(v)) - 1) > 1e-4) return false;
  const o = q.spOff ? (spNow(q) || q.spOff) : [0, 0, 0], d = new THREE.Vector3(q.pos[0] - o[0] - p.pos[0], q.pos[1] - o[1] - p.pos[1], q.pos[2] - o[2] - p.pos[2]), t = d.dot(u); if (d.addScaledVector(u, -t).length() > 1) return false;
  return q.spOff ? Math.abs(t) <= (p.length + q.length) / 2 + 1 : p.w === q.w && p.h === q.h && Math.abs(Math.abs(t) - (p.length + q.length) / 2) < 2;
}
/* 點到的料是不是產生出來的骨架：依自動排列規則（頭尾橫撐、主料、中間橫撐、接縫短料、面材）連成一組，再加上續接的料；畫骨架剛套用的那一份也算一組 */
function grpOfPart(item, ref) {
  if (!item || !ref) return []; const par = new Map(), fd = (x) => { while (par.get(x) !== x) x = par.get(x); return x; }, uni = (a, b) => { [a, b].forEach(x => { if (!par.has(x)) par.set(x, x); }); const ra = fd(a), rb = fd(b); if (ra !== rb) par.set(ra, rb); };
  (item.modRules || []).forEach(r => { const ks = [r.first, r.last, ...(r.rails || []), ...(r.mids || []), ...(r.blockIds || [])].filter(Boolean).map(i => 'wood|' + i).concat((r.layerIds || []).map(i => 'layer|' + i)); ks.forEach(k => uni(ks[0], k)); });
  const P = new Map(item.assemblyItems.map(p => [p.instanceId, p])), G = new Map(), key = ref.kind + '|' + ref.id, toRefs = (S) => { const L = [...S].map(k => { const i = k.indexOf('|'); return { kind: k.slice(0, i), id: k.slice(i + 1) }; }).filter(r => getObjectData(item, r)); const i = L.findIndex(r => r.kind + '|' + r.id === key); if (i >= 0) L.push(L.splice(i, 1)[0]); return L; };
  par.forEach((_, k) => { const r = fd(k); if (!G.has(r)) G.set(r, new Set()); G.get(r).add(k); });
  for (const S of G.values()) { const mem = [...S].filter(k => k.startsWith('wood|')).map(k => P.get(k.slice(5))).filter(Boolean); let more = true;
    while (more) { more = false; item.assemblyItems.forEach(q => { const k = 'wood|' + q.instanceId; if (S.has(k) || !mem.some(p => grpLine(p, q))) return; S.add(k); mem.push(q); more = true; }); }
    if (S.has(key)) { const L = toRefs(S); return L.length > 1 ? L : []; } }
  try { const K = typeof sk !== 'undefined' && sk ? (sk.done ? sk : sk.keep) : null, D = K && K.done, sg = typeof skSig === 'function' ? skSig : null, okW = (id) => { const p = P.get(id); return !!p && (!sg || D.w[id] === sg(p)); }, okL = (id) => { const l = (item.extraLayers || []).find(x => x.id === id); return !!l && (!sg || D.l[id] === sg(l)); };
    if (D && D.w && D.l && (!K.item || K.item === item.id) && (ref.kind === 'wood' ? D.w[ref.id] && okW(ref.id) : ref.kind === 'layer' && D.l[ref.id] && okL(ref.id))) { const L = toRefs(new Set([...Object.keys(D.w).filter(okW).map(i => 'wood|' + i), ...Object.keys(D.l).filter(okL).map(i => 'layer|' + i)])); return L.length > 1 ? L : []; } } catch {}
  return [];
}
/* 多選面板：整組位置（外框的絕對位置）、整組平移、整組旋轉 */
function grpHtml(item) {
  const b = grpBox(item, appState.selectedObjs); if (!b) return ''; const f = (id, t, v, tip) => `<div class="field"><label for="${id}" title="${tip}">${t}</label><input class="input num" id="${id}" type="number" step="10" value="${v}" /></div>`;
  return `<div class="grp-blk"><div class="grp-t">整組位置（外框，mm）</div><div class="form-grid-3">${f('grp-y', '底面離地', b.min[1], '整組最低的地方離地面多高')}${f('grp-x', '左緣 X', b.min[0], '整組最左邊的位置')}${f('grp-z', '後緣 Z', b.min[2], '整組最後面（靠後牆那邊）的位置')}</div>`
    + `<div class="grp-t">整組平移（mm）</div><div class="form-grid-3">${f('grp-dx', '左右 ΔX', 0, '正數往右、負數往左')}${f('grp-dy', '上下 ΔY', 0, '正數往上、負數往下')}${f('grp-dz', '前後 ΔZ', 0, '正數往前、負數往後')}</div><button class="btn btn-sm" id="grp-go">套用平移</button>`
    + `<div class="grp-t">整組旋轉（水平轉，以整組中心為軸）</div><div class="grp-rot"><button class="btn btn-sm" data-grp-rot="-90" title="從上面看，順時針轉 90°">↻ −90°</button><input class="input num" id="grp-deg" type="number" step="15" value="45" aria-label="旋轉角度（正數＝從上面看逆時針）" title="正數＝從上面看逆時針" /><button class="btn btn-sm" id="grp-deg-go">轉</button><button class="btn btn-sm" data-grp-rot="90" title="從上面看，逆時針轉 90°">↺ +90°</button></div>`
    + `<div class="row-sub">改完數字按 Enter。固定點、備忘會跟著料走；每次可以用 Ctrl+Z 復原。</div></div>`;
}
function grpBind(item) {
  const $ = (id) => document.getElementById(id), num = (id) => { const el = $(id); if (!el) return NaN; try { evalNumField(el); } catch {} return el.value.trim() === '' ? NaN : Number(el.value); }, go = (r) => { if (!r) return; renderAll(false); if (r.warn) showToast(r.warn, 'warning'); };
  [['grp-x', 0], ['grp-y', 1], ['grp-z', 2]].forEach(([id, k]) => { const el = $(id); if (el) el.onchange = () => { const b = grpBox(item, appState.selectedObjs), v = Number(el.value); if (!b) return; if (el.value === '' || !Number.isFinite(v)) { el.value = b.min[k]; return showToast('請填數字', 'warning'); } const dv = [0, 0, 0]; dv[k] = v - b.min[k]; go(grpMove(item, appState.selectedObjs, dv, '整組移動')); }; });
  const goD = () => { const dv = ['grp-dx', 'grp-dy', 'grp-dz'].map(id => num(id) || 0); if (dv.every(v => !v)) return showToast('先在 左右／上下／前後 填要移的距離', 'warning'); go(grpMove(item, appState.selectedObjs, dv, '整組平移')); };
  if ($('grp-go')) $('grp-go').onclick = goD; ['grp-dx', 'grp-dy', 'grp-dz'].forEach(id => { const el = $(id); if (el) el.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); goD(); } }; });
  document.querySelectorAll('[data-grp-rot]').forEach(b => { b.onclick = () => go(grpTurn(item, appState.selectedObjs, Number(b.dataset.grpRot))); });
  const goR = () => { const v = num('grp-deg'); if (!Number.isFinite(v) || !v || Math.abs(v % 360) < 0.01) return showToast('角度請填數字，例如 45', 'warning'); go(grpTurn(item, appState.selectedObjs, v)); };
  if ($('grp-deg-go')) $('grp-deg-go').onclick = goR; const de = $('grp-deg'); if (de) de.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); goR(); } };
}
/* 點到一支產生的骨架料：小條多一顆「選整組」 */
function grpPeek() {
  const bar = document.querySelector('#right-inspector .insp-peek'); if (!bar || appState.selectedObjs.length !== 1 || bar.querySelector('[data-grp-all]')) return; const g = grpOfPart(getCurrentItem(), appState.selectedObjs[0]); if (g.length < 2) return;
  const at = bar.querySelector('[data-ip="del"]'), h = `<button type="button" class="ip-grp" data-grp-all="1" title="把這組骨架的 ${g.length} 件一起選起來，可以整組移動、旋轉">選整組</button>`; if (at) at.insertAdjacentHTML('beforebegin', h); else bar.insertAdjacentHTML('beforeend', h);
}
{ const _ri = renderRightInspector; renderRightInspector = function () { _ri(); try { grpPeek(); } catch (e) { console.error(e); } }; }
document.getElementById('right-inspector').addEventListener('click', (e) => { if (!e.target.closest('[data-grp-all]')) return; const g = grpOfPart(getCurrentItem(), appState.selectedObjs[0]); if (g.length < 2) return; appState.selectedObjs = g; inspOpen = true; refreshStep3SelectionUI(); showToast(`已選這組骨架 ${g.length} 件，可以在面板改整組位置或旋轉`); });
document.head.insertAdjacentHTML('beforeend', '<style id="s115b">.grp-blk{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--border);padding-top:8px;margin-top:2px}.grp-t{font-size:12px;font-weight:650;color:var(--text-secondary)}.grp-blk .form-grid-3 .field{min-width:0}.grp-rot{display:grid;grid-template-columns:auto minmax(48px,1fr) auto auto;gap:4px;align-items:center}.insp-peek .ip-grp{width:auto!important;padding:0 10px!important;font-size:12.5px!important;font-weight:650!important;white-space:nowrap;background:var(--accent-soft)!important;color:var(--accent-ink)!important}</style>');

/* ── 115C. 畫骨架視窗的材料選單：選項只放名稱，同名的才在後面附規格；選到的規格寫在選單下面一行（手機字大，選單收起來時不會把規格切掉） ── */
function skMatHtml(item, raw, stock) {
  const raws = item.rawMaterials || [], stocks = item.stock || [], nm = x => String(x.name ?? '').trim();
  const rSpec = r => `${r.w}×${r.h}，一支長 ${r.length}`, sSpec = x => { const d = [x.w, x.h, x.d].map(Number).sort((a, b) => a - b); return `${d[1]}×${d[2]}，厚 ${d[0]}`; };
  const lab = (L, x, i, spec) => { const tw = L.filter(y => y !== x && nm(y) === nm(x)); if (!tw.length) return esc(x.name); const sp = spec(x); return `${esc(nm(x))}（${tw.some(y => spec(y) === sp) ? `第 ${i + 1} 種，` : ''}${sp}）`; };
  const cur = stock ? stocks.find(x => x.id === stock.id) || stock : raw, spec = !cur ? '' : stock ? `板材規格 ${sSpec(cur)} mm` : `角材規格 ${rSpec(cur)} mm`;
  return `<select id="sk-raw" aria-describedby="sk-raw-spec"><optgroup label="角材">${raws.map((r, i) => `<option value="raw:${r.id}" ${!stock && raw && r.id === raw.id ? 'selected' : ''}>${lab(raws, r, i, rSpec)}</option>`).join('')}</optgroup>${stocks.length ? `<optgroup label="板材（木心板等，立起來當結構）">${stocks.map((x, i) => `<option value="stk:${x.id}" ${stock && x.id === stock.id ? 'selected' : ''}>${lab(stocks, x, i, sSpec)}</option>`).join('')}</optgroup>` : ''}</select><p class="sk-note sk-spec" id="sk-raw-spec">${spec}</p>`;
}

/* ── 115E. 天花遇 RC 樑：整片降到樑下／做到樑邊（樑另外包） ── */
/* 房間裡的樑：名稱有樑／梁、沒隱藏、和房間平面重疊、樑底高於房高一半。side＝沿哪面牆（在中間是 ''）；y＝樑底離地 */
function rfBeams(item, R) {
  return (item?.site || []).filter(x => !x.hide && /樑|梁/.test(x.name || '')).map(x => { const b = { n: String(x.name || '樑'), x0: Math.max(R.x0, x.pos[0] - x.size[0] / 2), x1: Math.min(R.x1, x.pos[0] + x.size[0] / 2), z0: Math.max(R.z0, x.pos[2] - x.size[2] / 2), z1: Math.min(R.z1, x.pos[2] + x.size[2] / 2), y: x.pos[1] - x.size[1] / 2 - R.y0 }; const lr = b.x1 - b.x0 >= b.z1 - b.z0; b.side = lr ? (b.z0 <= R.z0 + 5 ? 'back' : b.z1 >= R.z1 - 5 ? 'front' : '') : (b.x0 <= R.x0 + 5 ? 'left' : b.x1 >= R.x1 - 5 ? 'right' : ''); return b; })
    .filter(b => b.x1 - b.x0 > 1 && b.z1 - b.z0 > 1 && b.y > R.h / 2 && b.y < R.h + 1).sort((a, b) => a.y - b.y);
}
/* 兩個做法的數字。t＝角材厚（看選的原料與擺法）、sh＝板厚、base＝原本的完成面；樑不會碰到時回傳 null */
function rfBmPlan(item, R, t, sh, base) {
  const B = rfBeams(item, R), GAP = 20, f10 = v => Math.floor(v / 10) * 10; if (!B.length) return null;
  const hit = B.filter(b => b.y < base + sh + t + GAP - 0.01); if (!hit.length) return null;
  const ah = Math.max(100, Math.min(base, f10(B[0].y - sh - t - GAP))), a = { h: ah, drop: Math.round(base - ah) };
  const T = { x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1 }, mid = hit.filter(b => !b.side);
  hit.forEach(b => { if (b.side === 'back') T.z0 = Math.max(T.z0, b.z1); else if (b.side === 'front') T.z1 = Math.min(T.z1, b.z0); else if (b.side === 'left') T.x0 = Math.max(T.x0, b.x1); else if (b.side === 'right') T.x1 = Math.min(T.x1, b.x0); });
  Object.keys(T).forEach(k => { T[k] = Math.round(T[k] * 10) / 10; }); const w = Math.round(T.x1 - T.x0), d = Math.round(T.z1 - T.z0), big = w >= 300 && d >= 300;
  const b = { ok: !mid.length && big, why: mid.length ? `「${mid[0].n}」在房間中間，做到樑邊會把天花切成兩塊` : big ? '' : '扣掉樑之後天花太小', trim: T, w, d, n: hit.filter(x => x.side).map(x => x.n) };
  return { yb: Math.round(B[0].y), nm: B[0].n, base, a, b, def: b.ok && a.drop > 150 ? 'b' : 'a' };
}
/* 天花 w×d 換成視窗的 總長、總寬、水平轉向、主料走向（和「做在房間的天花板」按鈕同一套） */
function rfBmFlat(w, d) { return w >= d ? [w, d, 90, 0] : [d, w, 0, 0]; }
/* 產生前：天花的主料、橫撐會穿進樑 → 還原，問三選一。回傳 true＝已經問了，這次不產生 */
function fbBeamAsk(o, nb, RB, back, top, sh) {
  const pl = o.plane || {}; if (pl.at !== 'ceil' || o.beamOk || o._re || o._mv || !RB) return false; const item = getCurrentItem();
  const SB = (item.site || []).filter(x => !x.hide && /樑|梁/.test(x.name || '')).map(x => ({ n: String(x.name || '樑'), min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
  const hit = SB.filter(w => nb.some(b => [0, 1, 2].every(k => Math.min(b.max[k], w.max[k]) - Math.max(b.min[k], w.min[k]) > 0.5))).sort((a, b) => a.min[1] - b.min[1]); if (!hit.length) return false;
  const lo = hit[0], yb = Math.round(lo.min[1] - RB.y0), cur = Math.round(pl.atH || RB.h - 200), P = rfBmPlan(item, RB, top, sh, cur);
  back(); const d = { yb, nm: lo.n, cur, a: P ? P.a : null, b: P ? P.b : null, msg: `天花的角材會穿進「${lo.n}」：樑底離地 ${yb}，現在填的完成面是 ${cur}。` };
  o._beam = d; fbBeamBox(o, d); return true;
}
/* 問完之後的選擇 → 這次產生要用的參數。k：a＝降到樑下、b＝做到樑邊、keep＝照填的高度做 */
function fbBeamGo(o, k) {
  const d = o._beam || {}, pl = o.plane || {}, n = { ...o, _beam: undefined };
  if (k === 'a' && d.a) return { ...n, plane: { ...pl, atH: d.a.h, trim: undefined, bm: 'a' } };
  if (k === 'b' && d.b?.ok) { const f = rfBmFlat(d.b.w, d.b.d); return { ...n, L: f[0], W: f[1], plane: { ...pl, tilt: 180, yaw: f[2], spin: f[3], atH: d.cur, trim: { ...d.b.trim }, bm: 'b' } }; }
  return { ...n, beamOk: 1 };
}
function fbBeamBox(o, d) {
  const body = document.querySelector?.('#modal-dialog .modal-body'); if (!body) return showToast(d.msg + (d.a ? `降到 ${d.a.h} 就不會碰到。` : ''), 'warning');
  body.querySelector('.fg-bm')?.remove(); body.querySelector('.fg-dup')?.remove(); const box = document.createElement('div'); box.className = 'fg-bm'; box.setAttribute('role', 'alert'); box.style.cssText = 'background:#fff7e0;border:1px solid #f0b429;color:#5c3d00;border-radius:8px;padding:10px 12px;margin:0 0 12px;line-height:1.6;';
  const bt = (k, t, on, pri) => `<button type="button" class="btn btn-sm${pri ? ' btn-primary' : ''}" data-bm="${k}"${on ? '' : ' disabled'}>${esc(t)}</button>`, def = d.a && d.b?.ok && d.a.drop > 150 ? 'b' : 'a';
  box.innerHTML = `<b>${esc(d.msg)}</b><div style="margin-top:4px;">選一種做法：</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">${d.a ? bt('a', `降到樑下：完成面 ${d.a.h}`, true, def === 'a') : ''}${d.b ? bt('b', d.b.ok ? `做到樑邊：天花縮成 ${d.b.w}×${d.b.d}` : '做到樑邊（不能用）', d.b.ok, def === 'b') : ''}${bt('keep', `照填的高度做（${d.cur}）`, true, false)}</div>`
    + `<div style="margin-top:6px;font-size:.92em;">${d.b?.ok ? '「做到樑邊」：天花只做到樑的側面，<b>樑要另外包</b>（這裡不會產生包樑的骨架）。' : d.b ? esc(d.b.why) + '，只能降到樑下。' : ''}「照填的高度做」：穿進樑的料會被選起來，要自己刪掉或移開。</div>`;
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-bm]'); if (!b || b.disabled) return; const k = b.dataset.bm, px = ['m-sf', 'm-fg'].find(q => document.getElementById(q + '-at')); box.remove(); if (px && k !== 'keep') rfBmPick(px, k, d); if (frameBuild(fbBeamGo(o, k)) !== false) closeModal(); });
  const off = () => box.remove(); body.addEventListener('input', off, { once: true }); body.addEventListener('change', off, { once: true }); body.prepend(box); body.scrollTop = 0; box.querySelector('[data-bm]:not([disabled])')?.focus();
}
/* 視窗：按「天花板」之後的兩個選項 */
const rfBmR = {};
function rfBmHtml(px) {
  return `<div class="rf-bm" id="${px}-bm" hidden style="flex-basis:100%;margin-top:4px;padding:8px 10px;border:1px solid #f0b429;border-radius:8px;background:#fff7e0;color:#5c3d00;line-height:1.6;font-size:13px;"><b id="${px}-bm-h"></b>`
    + `<label style="display:flex;gap:6px;align-items:flex-start;margin-top:4px;cursor:pointer;"><input type="radio" name="${px}-bm" id="${px}-bm-a" value="a" style="margin-top:4px;"><span id="${px}-bm-at"></span></label>`
    + `<label style="display:flex;gap:6px;align-items:flex-start;margin-top:2px;cursor:pointer;"><input type="radio" name="${px}-bm" id="${px}-bm-b" value="b" style="margin-top:4px;"><span id="${px}-bm-bt"></span></label>`
    + `<div id="${px}-bm-note" style="margin-top:4px;font-size:12px;opacity:.9;"></div><input type="hidden" id="${px}-trim" value=""></div>`;
}
{ const _rf = roomFillHtml; roomFillHtml = function (px) { const s = _rf(px); if (!s) return s; rfBmR[px] = roomBox(getCurrentItem()); const a = `<input type="hidden" id="${px}-at"`; return s.includes(a) ? s.replace(a, rfBmHtml(px) + a) : s; }; }
/* 欄位跟著選項更新；回傳選的是哪一個（a／b／''） */
function rfBmSync(px) {
  const g = id => document.getElementById(px + id), box = g('-bm'); if (!box) return ''; const at = g('-at')?.value || '', R = rfBmR[px], tr = g('-trim'), set = (id, v) => { const x = g(id); if (x) x.value = String(v); };
  const full = () => { if (box.dataset.trimmed === '1' && R) { const f = rfBmFlat(Math.round(R.w), Math.round(R.d)); set('-l', f[0]); set('-w', f[1]); set('-yaw', f[2]); set('-spin', f[3]); } box.dataset.trimmed = ''; if (tr) tr.value = ''; };
  const off = () => { box.dataset.trimmed = ''; if (tr) tr.value = ''; box.hidden = true; box.dataset.on = ''; return ''; }; // 收起來時不動使用者的欄位
  if (at !== 'ceil' || !R) return off();
  const it = getCurrentItem(), raw = id => it?.rawMaterials.find(r => r.id === g(id)?.value), ra = raw('-ra'), rb = raw('-rb'), roll = g('-roll')?.value === '1', t = Math.max(ra ? (roll ? ra.w : ra.h) : 0, rb ? (roll ? rb.w : rb.h) : 0), sh = Number(g('-st')?.selectedOptions?.[0]?.dataset.h) || 0;
  const ah = g('-ath'), def = Math.max(100, Math.round(R.h) - 200), base = ah?.dataset.user ? Number(ah.value) || def : def, P = rfBmPlan(it, R, t, sh, base); if (!P) { full(); return off(); }
  const A = g('-bm-a'), B = g('-bm-b'), fresh = box.dataset.on !== '1' || box.dataset.fresh === '1'; box.hidden = false; box.dataset.on = '1'; delete box.dataset.fresh;
  g('-bm-h').textContent = `天花會碰到「${P.nm}」（樑底離地 ${P.yb}），選一種做法：`;
  g('-bm-at').textContent = `整片降到樑下：完成面 ${P.a.h}（降 ${P.a.drop}mm）` + (P.def === 'a' ? '　← 建議' : '');
  B.disabled = !P.b.ok; g('-bm-bt').textContent = P.b.ok ? `做到樑邊，樑另外包：天花變成 ${P.b.w}×${P.b.d}（高度 ${base}）` + (P.def === 'b' ? '　← 建議' : '') : `做到樑邊：不能用——${P.b.why}`;
  if (fresh) { A.checked = P.def === 'a'; B.checked = P.def === 'b'; } if (B.checked && !P.b.ok) B.checked = false;
  const k = A.checked ? 'a' : B.checked ? 'b' : '';
  if (k === 'b') { if (ah && !ah.dataset.user) ah.value = String(def); const f = rfBmFlat(P.b.w, P.b.d); set('-l', f[0]); set('-w', f[1]); set('-tilt', 180); set('-pl', 180); set('-yaw', f[2]); set('-spin', f[3]); if (tr) tr.value = JSON.stringify(P.b.trim); box.dataset.trimmed = '1'; }
  else { full(); if (k === 'a' && ah) { ah.value = String(P.a.h); delete ah.dataset.user; } }
  g('-bm-note').textContent = k === 'b' ? `骨架邊靠在${P.b.n.map(n => `「${n}」`).join('、')}的側面。樑要另外包，這裡不會產生包樑的骨架。` : k === 'a' ? `樑底下留 20mm，角材不會碰到樑；整片天花都在 ${P.a.h}。` : '你改了高度：按「產生」時如果會碰到樑，會再問一次。';
  return k;
}
/* 問的框裡選了 a／b：把視窗的選項也切過去 */
function rfBmPick(px, k, d) { const g = id => document.getElementById(px + id), A = g('-bm-a'), B = g('-bm-b'), ah = g('-ath'); if (!A || !B) return; A.checked = k === 'a'; B.checked = k === 'b'; if (ah) { if (k === 'a') delete ah.dataset.user; else if (d?.cur) { ah.value = String(d.cur); if (d.cur !== Math.max(100, Math.round((rfBmR[px]?.h || 0)) - 200)) ah.dataset.user = '1'; } } rfBmSync(px); }
/* 使用者自己動了欄位：改高度→不再是「降到樑下」；改總長總寬→不再是「做到樑邊」；選 a→高度改回自動；再按一次天花板→重新挑建議 */
function rfBmInput(e) {
  const t = e.target, id = t?.id || '', m = /^(m-(?:fg|sf))-(ath|l|w|bm-a|bm-b)$/.exec(id); if (!m) { const rf = t?.closest?.('[data-rf]'); if (rf && e.type === 'click') { const [px, at] = (rf.dataset.rf || '').split('|'), box = document.getElementById(px + '-bm'); if (box && at === 'ceil') box.dataset.fresh = '1'; } return; }
  const px = m[1], k = m[2], g = q => document.getElementById(px + q), A = g('-bm-a'), B = g('-bm-b'), box = g('-bm'); if (!box || box.hidden) return;
  if (k === 'ath' && e.type === 'input') { t.dataset.user = '1'; if (A?.checked) A.checked = false; }
  else if ((k === 'l' || k === 'w') && e.type === 'input') { if (B?.checked) { B.checked = false; box.dataset.trimmed = ''; const tr = g('-trim'); if (tr) tr.value = ''; } }
  else if (k === 'bm-a' && e.type === 'change' && A?.checked) delete g('-ath')?.dataset.user;
}
['input', 'change', 'click'].forEach(k => document.addEventListener(k, rfBmInput));
{ const _ps = plSync; plSync = function (px) { const k = rfBmSync(px); _ps(px); const bs = document.getElementById(px + '-beam'); if (k === 'b' && bs && !bs.hidden) bs.textContent = `${bs.dataset.nm || '樑'}底 ${bs.dataset.yb}；天花做到樑邊、不在樑下面，不會碰到樑`; }; }
{ const _p = plRead; plRead = function (px) { const v = _p(px); if (v.at === 'ceil') { const A = document.getElementById(px + '-bm-a'), B = document.getElementById(px + '-bm-b'), t = document.getElementById(px + '-trim')?.value; if (A?.checked) v.bm = 'a'; if (B?.checked && t) { try { v.trim = JSON.parse(t); v.bm = 'b'; } catch {} } } return v; }; }

/* ── 115F. 天花吊筋：選好主骨，按「加吊筋」（不自動產生）。位置照副骨格子算，T 字兩支角材，豎臂長度現場逐支量 ── */
/* 這支料是不是吊筋：看加工件名稱（存檔、匯入都不會掉） */
function hgrIs(item, p) { const c = (item.cutRequests || []).find(x => x.id === p.cutReqId); return /^吊筋/.test(String((c && c.name) || p.name || '')); }
/* 每支料的外框與方向，一次算好 */
function hgrBoxes(item) {
  const M = new Map(); (item.assemblyItems || []).forEach(p => { const e = objExtent(item, { kind: 'wood', id: p.instanceId }); if (e) M.set(p.instanceId, { p, min: e.min, max: e.max, A: spAxes(p.rot) }); }); return M;
}
/* 主骨用的原料：先看加工件，沒有就找同斷面的原料 */
function hgrRaw(item, p) {
  const c = (item.cutRequests || []).find(x => x.id === p.cutReqId), R = item.rawMaterials || []; return (c && R.find(r => r.id === c.rawId)) || R.find(r => (r.w === p.w && r.h === p.h) || (r.w === p.h && r.h === p.w)) || null;
}
/* 水平、斷面立正的料，連同同一條線上續接的料，算成一支主骨。座標：t＝順主骨、x＝橫跨主骨（水平）、y＝高度 */
function hgrChain(item, p, BX) {
  const a = BX.get(p.instanceId); if (!a) return null; const A = a.A, L = Math.hypot(A[0].x, A[0].z); if (Math.abs(A[0].y) > 0.01 || L < 0.99) return null;
  const vk = Math.abs(A[1].y) > 0.99 ? 1 : Math.abs(A[2].y) > 0.99 ? 2 : 0; if (!vk) return null;
  let u = [A[0].x / L, 0, A[0].z / L]; if (Math.abs(u[0]) >= Math.abs(u[2]) ? u[0] < 0 : u[2] < 0) u = u.map(v => -v + 0);
  const n = [u[2], 0, -u[0]], T = q => q[0] * u[0] + q[2] * u[2], X = q => q[0] * n[0] + q[2] * n[2], xc = X(p.pos), yc = p.pos[1];
  const line = [...BX.values()].filter(b => { const q = b.p, B = b.A; if (q.spOff || hgrIs(item, q)) return false; if (q === p) return true; return q.w === p.w && q.h === p.h && Math.abs(Math.abs(B[0].x * u[0] + B[0].z * u[2]) - 1) < 1e-4 && Math.abs(B[0].y) < 0.01 && Math.abs(B[vk].y) > 0.99 && Math.abs(X(q.pos) - xc) < 1 && Math.abs(q.pos[1] - yc) < 1; })
    .map(b => ({ q: b.p, b, t0: T(b.p.pos) - b.p.length / 2, t1: T(b.p.pos) + b.p.length / 2 })).sort((x, y) => x.t0 - y.t0);
  let i = line.findIndex(x => x.q === p), j = i; while (i > 0 && Math.abs(line[i].t0 - line[i - 1].t1) <= 2) i--; while (j < line.length - 1 && Math.abs(line[j + 1].t0 - line[j].t1) <= 2) j++;
  const seg = line.slice(i, j + 1), box = { min: [0, 1, 2].map(k => Math.min(...seg.map(x => x.b.min[k]))), max: [0, 1, 2].map(k => Math.max(...seg.map(x => x.b.max[k]))) };
  return { p, pieces: seg.map(x => x.q), ids: seg.map(x => x.q.instanceId), u, n, T, X, xc, hw: (vk === 1 ? p.w : p.h) / 2, yb: a.min[1], yt: a.max[1], t0: seg[0].t0, t1: seg[seg.length - 1].t1, joints: seg.slice(1).map((x, k) => (x.t0 + seg[k].t1) / 2), box };
}
/* 釘在這支主骨側面的副骨（橫撐）：垂直於主骨、端面貼著主骨側面。回傳順主骨的位置 t 與在哪一側 s */
function hgrSubs(item, ch, BX) {
  const ids = new Set(ch.ids), out = [];
  BX.forEach(b => { const q = b.p, B = b.A; if (ids.has(q.instanceId) || q.spOff || hgrIs(item, q) || Math.abs(B[0].y) > 0.01 || Math.abs(B[0].x * ch.u[0] + B[0].z * ch.u[2]) > 0.01) return;
    if (Math.min(b.max[1], ch.yt) - Math.max(b.min[1], ch.yb) < (ch.yt - ch.yb) / 2) return; const t = ch.T(q.pos); if (t < ch.t0 - 1 || t > ch.t1 + 1) return;
    const xq = ch.X(q.pos), h = q.length / 2; [xq - h, xq + h].forEach(e => [1, -1].forEach(s => { if (Math.abs(e - (ch.xc + s * ch.hw)) < 2) out.push({ t, s }); })); });
  return out;
}
/* 側面貼著牆（壁邊材）：用鋼釘釘牆，不吊 */
function hgrWall(item, ch) {
  return (item.site || []).some(x => { if (x.hide || /樑|梁|柱/.test(x.name || '') || !(x.size[1] >= 1200 && x.size[1] > Math.min(x.size[0], x.size[2]))) return false; const mn = x.pos.map((v, k) => v - x.size[k] / 2), mx = x.pos.map((v, k) => v + x.size[k] / 2); if (mx[1] < ch.yb + 1 || mn[1] > ch.yt - 1) return false;
    const cs = [[mn[0], mn[2]], [mn[0], mx[2]], [mx[0], mn[2]], [mx[0], mx[2]]].map(([a, c]) => [a * ch.u[0] + c * ch.u[2], a * ch.n[0] + c * ch.n[2]]), t0 = Math.min(...cs.map(v => v[0])), t1 = Math.max(...cs.map(v => v[0])), x0 = Math.min(...cs.map(v => v[1])), x1 = Math.max(...cs.map(v => v[1]));
    return Math.min(t1, ch.t1) - Math.max(t0, ch.t0) > 100 && (Math.abs(x0 - (ch.xc + ch.hw)) < 1.5 || Math.abs(x1 - (ch.xc - ch.hw)) < 1.5); });
}
/* 主骨座標的一塊範圍（t、x）換成世界座標的外框（y 先放無限） */
function hgrFp(ch, ta, tb, xa, xb) {
  const P = [[ta, xa], [ta, xb], [tb, xa], [tb, xb]].map(([t, x]) => [ch.u[0] * t + ch.n[0] * x, ch.u[2] * t + ch.n[2] * x]); return { min: [Math.min(...P.map(v => v[0])), -Infinity, Math.min(...P.map(v => v[1]))], max: [Math.max(...P.map(v => v[0])), Infinity, Math.max(...P.map(v => v[1]))] };
}
/* 這塊範圍正上方的樓板或樑：ys＝最低的底；hit＝從主骨頂以下就擋住的東西（主骨穿進樑） */
function hgrUp(item, F, yt) {
  const L = (item.site || []).filter(x => !x.hide).map(x => ({ n: String(x.name || '現場物件').replace(/^房間・/, ''), beam: /樑|梁/.test(x.name || ''), min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }))
    .filter(w => Math.min(F.max[0], w.max[0]) - Math.max(F.min[0], w.min[0]) > 0.5 && Math.min(F.max[2], w.max[2]) - Math.max(F.min[2], w.min[2]) > 0.5 && w.max[1] > yt + 0.5);
  const hit = L.find(w => w.min[1] < yt - 0.5) || null, top = L.filter(w => w !== hit).sort((a, b) => a.min[1] - b.min[1])[0]; return { hit, ys: top ? top.min[1] : null, w: top || null };
}
/* 從選取找出要吊的主骨。選整組（多選）時：有自動排列規則就只取規則裡的主料，沒有就取側面有副骨釘著的料；貼牆的不吊 */
function hgrPick(item, refs, BX) {
  BX = BX || hgrBoxes(item); const R = item.modRules || [], rr = new Set(R.flatMap(r => r.rails || [])), rs = new Set(R.flatMap(r => [r.first, r.last, ...(r.mids || [])])), seen = new Set();
  const sel = (refs || []).filter(r => r && r.kind === 'wood').map(r => BX.get(r.id)?.p).filter(p => p && !p.spOff && !hgrIs(item, p)); let chains = [];
  sel.forEach(p => { if (seen.has(p.instanceId) || rs.has(p.instanceId)) return; const ch = hgrChain(item, p, BX); if (!ch) return; ch.ids.forEach(i => seen.add(i)); ch.rule = ch.ids.some(i => rr.has(i)); chains.push(ch); });
  if (sel.length > 1) { if (chains.some(c => c.rule)) chains = chains.filter(c => c.rule); else { const w = chains.filter(c => hgrSubs(item, c, BX).length); if (w.length) chains = w; } }
  const wall = chains.filter(c => hgrWall(item, c)).length; chains = chains.filter(c => !hgrWall(item, c));
  chains = chains.filter(c => { c.raw = hgrRaw(item, c.p); if (!c.raw) return false; const tm = (c.t0 + c.t1) / 2, F = hgrFp(c, tm - 50, tm + 50, c.xc - c.hw, c.xc + c.hw), up = hgrUp(item, F, c.yt); if (up.ys === null || up.ys - c.yb > c.raw.length || up.ys - c.yt < Math.min(c.raw.w, c.raw.h) - 0.05) return false;
    const col = { min: [F.min[0], c.yt + 0.5, F.min[2]], max: [F.max[0], up.ys - 0.5, F.max[2]] }, ids = new Set(c.ids); return ![...BX.values()].some(b => !ids.has(b.p.instanceId) && !b.p.spOff && !hgrIs(item, b.p) && [0, 1, 2].every(k => Math.min(col.max[k], b.max[k]) - Math.max(col.min[k], b.min[k]) > 0.5)); });
  return { chains, wall };
}
/* 吊筋位置（順主骨的 t）：照副骨格子中點，從起鋪端第 2 格開始每 2 格一支；相鄰支撐點超過 2 格就補；接頭前後 1 格內一定有一支。沒有副骨就平均分、間距 900 以內 */
function hgrSpots(ch, subs) {
  const MAX = 900, r1 = v => Math.round(v * 10) / 10, nP = subs.filter(x => x.s === 1).length, sd = nP >= subs.length - nP ? 1 : -1, cs = [...new Set(subs.filter(x => x.s === sd).map(x => r1(x.t)))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1);
  const out = [], fill = (lo, hi, cand) => { const S = () => [lo, ...out, hi].sort((a, b) => a - b); let s = S(); for (let i = 0; i + 1 < s.length; i++) { if (s[i + 1] - s[i] <= cand.lim) continue; const m = cand.at(s[i], s[i + 1]); if (m !== null) { out.push(m); s = S(); i = -1; } } };
  let cell = null;
  if (cs.length >= 3) {
    const d = cs.slice(1).map((v, i) => v - cs[i]); cell = [...d].sort((a, b) => a - b)[Math.floor(d.length / 2)];
    const rev = Math.abs(d[d.length - 1] - cell) < Math.abs(d[0] - cell) - 0.5, C = rev ? [...cs].reverse() : cs, mid = C.slice(1).map((v, i) => (v + C[i]) / 2), k = Math.max(1, Math.floor((MAX + 0.5) / cell));
    for (let i = k - 1; i < mid.length; i += k) out.push(mid[i]);
    fill(cs[0], cs[cs.length - 1], { lim: k * cell + 1, at: (a, b) => { const m = mid.filter(x => x > a + 1 && x < b - 1).sort((x, y) => x - y); return m.length ? m[Math.floor(m.length / 2)] : null; } });
    ch.joints.forEach(j => { if (out.some(h => Math.abs(h - j) <= cell + 0.5)) return; const m = mid.reduce((a, x) => Math.abs(x - j) < Math.abs(a - j) ? x : a, mid[0]); if (!out.includes(m)) out.push(m); });
    fill(cs[0], cs[cs.length - 1], { lim: MAX + 1, at: (a, b) => a + (b - a) / Math.ceil((b - a) / MAX) });
  } else {
    const a = ch.t0, b = ch.t1, n = Math.max(1, Math.ceil((b - a) / MAX - 1e-6) - 1); for (let i = 1; i <= n; i++) out.push(a + (b - a) * i / (n + 1));
    ch.joints.forEach(j => { if (!out.some(h => Math.abs(h - j) <= MAX / 2)) out.push(j + (j < (a + b) / 2 ? 100 : -100)); });
  }
  return { ts: [...new Set(out.map(r1))].sort((a, b) => a - b), cell };
}
/* 一組 T 字吊筋的位置與長度。先試主骨 +x 那一側，被擋就換另一側；樓板不平或有樑時，橫臂往旁邊挪到和豎臂同一個高度 */
function hgrOne(item, ch, t, BX, extra) {
  const raw = ch.raw, aT = Math.min(raw.w, raw.h), aW = Math.max(raw.w, raw.h), HA = 450, ids = new Set(ch.ids), r1 = v => Math.round(v * 10) / 10, ov = (F, b) => [0, 1, 2].every(k => Math.min(F.max[k], b.max[k]) - Math.max(F.min[k], b.min[k]) > 0.5);
  const SL = (item.site || []).filter(x => !x.hide).map(x => ({ n: String(x.name || '現場物件').replace(/^房間・/, ''), min: x.pos.map((v, k) => v - x.size[k] / 2), max: x.pos.map((v, k) => v + x.size[k] / 2) }));
  const W = (tt, x, y) => [ch.u[0] * tt + ch.n[0] * x, y, ch.u[2] * tt + ch.n[2] * x], tB = Math.min(Math.max(t, ch.t0 + aW / 2), ch.t1 - aW / 2), cA = v => ch.t1 - ch.t0 <= HA ? (ch.t0 + ch.t1) / 2 : Math.min(Math.max(v, ch.t0 + HA / 2), ch.t1 - HA / 2);
  let why = '';
  for (const s of [1, -1]) {
    const xs = ch.xc + s * ch.hw, bx = [xs, xs + s * aT].sort((a, b) => a - b), ax = [xs - s * aW, xs].sort((a, b) => a - b), uB = hgrUp(item, hgrFp(ch, tB - aW / 2, tB + aW / 2, bx[0], bx[1]), ch.yt);
    if (uB.hit) { why = `主骨穿進「${uB.hit.n}」`; continue; } if (uB.ys === null) { why = '上方沒有樓板'; continue; }
    let ta = null, ys = uB.ys, wy = uB.w;
    const dm = HA / 2 - aW / 2, ds = [0]; for (let d = 25; d < dm; d += 25) ds.push(d, -d); ds.push(dm, -dm);
    for (const d of ds) { const c = cA(tB + d); if (Math.abs(c - tB) > dm + 0.01) continue; const u = hgrUp(item, hgrFp(ch, c - HA / 2, c + HA / 2, ax[0], ax[1]), ch.yt); if (!u.hit && u.ys !== null && Math.abs(u.ys - ys) < 0.5) { ta = c; break; } }
    if (ta === null) { ta = cA(tB); const u = hgrUp(item, hgrFp(ch, ta - HA / 2, ta + HA / 2, ax[0], ax[1]), ch.yt); if (u.hit) { why = `橫臂碰到「${u.hit.n}」`; continue; } if (u.ys !== null && u.ys < ys) { ys = u.ys; wy = u.w; } }
    if (ys - ch.yt < aT - 0.05) { why = `主骨離${wy && wy.beam ? '樑底' : '樓板'}不到 ${aT}mm，橫臂放不下`; continue; }
    const leg = r1(ys - ch.yb); if (leg < 30) { why = '豎臂不到 30mm'; continue; } if (leg > raw.length) { why = `豎臂 ${leg}mm 比一支料長`; continue; }
    const FA = hgrFp(ch, ta - HA / 2, ta + HA / 2, ax[0], ax[1]), FB = hgrFp(ch, tB - aW / 2, tB + aW / 2, bx[0], bx[1]); FA.min[1] = ys - aT; FA.max[1] = ys; FB.min[1] = ch.yb; FB.max[1] = ys;
    const hw = [...BX.values()].find(b => !ids.has(b.p.instanceId) && (ov(FA, b) || ov(FB, b))) || (extra || []).find(b => ov(FA, b) || ov(FB, b)); if (hw) { why = hw.p ? `旁邊有「${String(hw.p.name || '料').split(' ')[0]}」擋住` : '和另一組吊筋擋到'; continue; }
    const hs = SL.find(w => ov(FA, w) || ov(FB, w)); if (hs) { why = `碰到「${hs.n}」`; continue; }
    const up = new THREE.Vector3(0, 1, 0), U = new THREE.Vector3(ch.u[0], 0, ch.u[2]), N = new THREE.Vector3(ch.n[0] * s, 0, ch.n[2] * s), eul = (X, Y, Z) => { const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ'); return [e.x, e.y, e.z].map(v => Math.abs(v) < 1e-9 ? 0 : v); };
    const armRot = raw.h >= raw.w ? eul(U, up.clone().cross(U), up) : eul(U, up, U.clone().cross(up)), legRot = raw.w <= raw.h ? eul(up, N.clone().cross(up), N) : eul(up, N, up.clone().cross(N));
    return { t: r1(tB - ch.t0), ys, leg, beam: !!(wy && wy.beam), s, arm: { len: HA, pos: W(ta, (ax[0] + ax[1]) / 2, ys - aT / 2), rot: armRot }, legP: { len: leg, pos: W(tB, (bx[0] + bx[1]) / 2, ch.yb + leg / 2), rot: legRot }, boxes: [FA, FB] };
  }
  return { why, t: r1(t - ch.t0) };
}
/* 這套骨架有幾排副骨（兩支主骨之間一格算一排）：看自動排列規則把哪些主料連在一起（續接的主料各段都在同一條規則裡） */
function hgrRows(item, ids) {
  const R = (item.modRules || []).filter(r => Array.isArray(r.rails) && r.rails.length >= 2), seen = new Set(ids), pairs = new Set(); let more = true;
  while (more) { more = false; R.forEach(r => { if (!r.rails.some(i => seen.has(i))) return; const k = [...new Set(r.rails)].sort().join('|'); if (!pairs.has(k)) { pairs.add(k); more = true; } r.rails.forEach(i => seen.add(i)); }); }
  return pairs.size;
}
/* 算好要加哪些吊筋（不改資料） */
function hgrPlan(item, refs) {
  const BX = hgrBoxes(item), pk = hgrPick(item, refs, BX), out = [], skip = [], extra = []; let has = 0; const hg = [...BX.values()].filter(b => hgrIs(item, b.p));
  pk.chains.forEach(ch => { if (hg.some(b => [0, 1, 2].every(k => b.min[k] < ch.box.max[k] + 1 && b.max[k] > ch.box.min[k] - 1))) { has++; return; }
    const sp = hgrSpots(ch, hgrSubs(item, ch, BX)); ch.cell = sp.cell; sp.ts.forEach(t => { const g = hgrOne(item, ch, t, BX, extra); if (g.why) skip.push(g.why); else { g.ch = ch; out.push(g); extra.push(...g.boxes); } }); });
  return { out, skip, has, wall: pk.wall, chains: pk.chains };
}
/* 按下「加吊筋」：一次一個復原點。加工件另開（名稱「吊筋橫臂」「吊筋豎臂（現場逐支量）」），手動多備的數量保留 */
function hgrAdd(item, refs) {
  const P = hgrPlan(item, refs), n = P.out.length, cnt = {}; P.skip.forEach(w => { cnt[w] = (cnt[w] || 0) + 1; });
  const tail = [P.has ? `${P.has} 支主骨已經有吊筋，沒有再加（要重排請先刪掉舊的吊筋）` : '', P.wall ? `貼牆的 ${P.wall} 支是壁邊材，用鋼釘釘牆，不吊` : '', ...Object.entries(cnt).map(([w, k]) => `${k} 處沒加：${w}`)].filter(Boolean);
  if (!n) return { n: 0, msg: !P.chains.length && !P.has ? '先點天花的主骨（水平、上方有樓板或樑；貼牆的壁邊材不用吊），再按「加吊筋」' + (tail.length ? '。' + tail.join('；') : '') : tail.join('；') || '這幾支主骨沒有地方加吊筋' };
  pushUndoSnapshot('加吊筋');
  const S = item.assemblySteps, used = [...new Set(P.out.map(g => g.ch))]; let hs = S.find(x => String(x.title || '').trim() === '吊筋');
  if (!hs) { const idx = Math.max(0, ...used.map(c => S.findIndex(x => x.id === c.p.stepId))), rows = hgrRows(item, used.flatMap(c => c.ids));
    hs = { id: uid('sub'), title: '吊筋', desc: (rows >= 4 ? `副骨有 ${rows} 排（4 排以上）：每固定好一支主骨就先吊這支，把主骨托到水線再打豎臂的釘。` : '整個骨架做完再吊：把主骨托到水線，再打豎臂的釘。') + '每兩格副骨一支、落在格子中間，第一支離牆 1.5 格；接頭旁一定要有一支。橫臂貼樓板，45mm 鋼釘 6 支；豎臂貼主骨側面、下端齊主骨底，F50 釘橫臂 6 支、釘主骨 6 支。豎臂每支現場量，裁得比量到的短 1mm。', phase: S[idx]?.phase || '' };
    S.splice(idx + 1, 0, hs); }
  const put = (raw, len, name, pos, rot) => { let c = item.cutRequests.find(x => x.rawId === raw.id && x.targetLength === len && x.name === name); if (!c) { c = { id: uid('cut'), rawId: raw.id, name, targetLength: len, qty: 0, color: PALETTE[item.cutRequests.length % PALETTE.length] }; item.cutRequests.push(c); }
    c.qty = Math.max(Number(c.qty) || 0, cutPlaced(item, c.id)) + 1; const d = { instanceId: uid('inst'), stepId: hs.id, cutReqId: c.id, name: `${name.replace(/（.*$/, '')} ${len}mm`, w: raw.w, h: raw.h, length: len, pos: pos.map(v => Math.round(v * 10) / 10), rot: [...rot], color: sanitizeColor(c.color, '#e09f3e') }; item.assemblyItems.push(d); return d; };
  const made = []; P.out.forEach(g => { made.push(put(g.ch.raw, g.arm.len, '吊筋橫臂', g.arm.pos, g.arm.rot), put(g.ch.raw, g.legP.len, '吊筋豎臂（現場逐支量）', g.legP.pos, g.legP.rot)); });
  const ia = S.findIndex(x => x.id === appState.activeSubStepId), ih = S.indexOf(hs); if (ia < ih) { try { hgrBack[hs.id] = appState.activeSubStepId; } catch {} appState.activeSubStepId = hs.id; }
  saveLibraryToStorage();
  const L = P.out.map(g => g.leg), f = {}; L.forEach(v => { f[v] = (f[v] || 0) + 1; }); const rep = Number(Object.keys(f).sort((a, b) => f[b] - f[a] || b - a)[0]), sh = P.out.filter(g => g.leg < rep - 0.5), mn = sh.length ? Math.min(...sh.map(g => g.leg)) : 0;
  const msg = `已加 ${n} 組吊筋（橫臂 450、豎臂現場逐支量，代表長度 ${rep}）` + (sh.length ? `，${sh.some(g => g.beam) ? '樑下' : ''} ${sh.length} 支較短（最短 ${mn}）`.replace('， ', '，') : '') + `，放在子步驟「${hs.title}」` + (tail.length ? '；' + tail.join('；') : '');
  return { n, msg, step: hs.id, made, plan: P };
}
/* 介面：右上小條、右鍵選單、「自動骨架」選單、Ctrl K */
function hgrGo() {
  const item = getCurrentItem(); if (!item) return; if (appState.viewMode !== 'edit' || appState.editStep !== 3) return showToast('到「3 施工」點天花的主骨，再按「加吊筋」', 'warning');
  try { commitNudgeSession(); } catch {} const r = hgrAdd(item, appState.selectedObjs); if (!r.n) return showToast(r.msg, 'warning'); renderAll(false); showToast(r.msg);
}
function hgrPeek() {
  const bar = document.querySelector('#right-inspector .insp-peek'); if (!bar || bar.querySelector('[data-hgr-add]') || appState.viewMode !== 'edit' || appState.editStep !== 3 || !appState.selectedObjs.some(r => r.kind === 'wood')) return;
  const pk = hgrPick(getCurrentItem(), appState.selectedObjs); if (!pk.chains.length) return; const n = pk.chains.length;
  const at = bar.querySelector('[data-ip="del"]'), h = `<button type="button" class="ip-grp ip-hgr" data-hgr-add="1" title="在${n > 1 ? `這 ${n} 支` : '這支'}主骨加 T 字吊筋：每兩格副骨一支、接頭旁一支；豎臂長度現場逐支量">加吊筋</button>`; if (at) at.insertAdjacentHTML('beforebegin', h); else bar.insertAdjacentHTML('beforeend', h);
}
/* 加吊筋時切到了新的「吊筋」子步驟：復原後回到原本那一步（不然會跳回第一步） */
var hgrBack = {};
{ const _pu = performUndo; performUndo = function (...a) { const a0 = appState.activeSubStepId, v = _pu.apply(this, a), it = getCurrentItem(), b = hgrBack[a0]; if (it && b && appState.activeSubStepId !== a0 && it.assemblySteps.some(x => x.id === b)) { appState.activeSubStepId = b; renderAll(false); } return v; }; }
{ const _ri = renderRightInspector; renderRightInspector = function () { _ri(); try { hgrPeek(); } catch (e) { console.error(e); } }; }
document.getElementById('right-inspector').addEventListener('click', (e) => { if (e.target.closest('[data-hgr-add]')) hgrGo(); });
{ const _mf = menuFrom; menuFrom = function (btn, e, items, ...a) { if (btn && btn.dataset && btn.dataset.palMenu === 'frame') items = [...items, '-', { label: '加吊筋（先選天花主骨）', run: hgrGo }]; return _mf(btn, e, items, ...a); }; }
{ const _om = objectMenuItems; objectMenuItems = function (pt) { const L = _om(pt); try { if (appState.editStep === 3 && hgrPick(getCurrentItem(), appState.selectedObjs).chains.length) { const i = L.findIndex(x => x && x.label === '隱藏'); L.splice(i >= 0 ? i + 1 : L.length, 0, { label: '加吊筋', run: hgrGo }); } } catch (e) { console.error(e); } return L; }; }
{ const _bc = buildCmdkItems; buildCmdkItems = function () { const L = _bc(); L.push({ g: '功能', icon: 'plus', label: '加吊筋（天花主骨）', sub: '先選主骨', kw: 'hanger diaojin 吊筋 天花 主骨', run: hgrGo }); return L; }; }
{ const b = document.querySelector('[data-pal-menu="frame"]'); if (b && b.dataset.tip && !b.dataset.tip.includes('吊筋')) b.dataset.tip += '；天花點好主骨後，可以加吊筋'; }

/* ── 116B. 整組：不跨套合併、吊筋跟著整組走、畫骨架那一份、舊格式面材 ── */
/* 吊筋貼在哪些主骨上：先找豎臂（側面貼主骨、下端齊主骨底、沒有插進主骨），再找貼著這些豎臂的橫臂 */
function grpHangOn(item, bones, BX) {
  const out = new Set(); if (typeof hgrIs !== 'function' || typeof hgrBoxes !== 'function' || !bones || !bones.length) return out; const H = (item.assemblyItems || []).filter(p => hgrIs(item, p)); if (!H.length) return out; BX = BX || hgrBoxes(item);
  const ov = (a, b, k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]), tch = (a, b) => [0, 1, 2].every(k => ov(a, b, k) > -1), bb = bones.map(p => BX.get(p.instanceId)).filter(Boolean), legs = [];
  H.forEach(p => { const b = BX.get(p.instanceId); if (b && bb.some(c => tch(b, c) && ov(b, c, 1) > 0.5 && Math.abs(b.min[1] - c.min[1]) <= 1 && !(ov(b, c, 0) > 0.5 && ov(b, c, 2) > 0.5))) { out.add(p.instanceId); legs.push(b); } });
  H.forEach(p => { const b = BX.get(p.instanceId); if (b && !out.has(p.instanceId) && legs.some(c => tch(b, c))) out.add(p.instanceId); });
  return out;
}
/* 選到的料加上釘在這些料上的吊筋（點到的那支留在最後，移動箭頭才會在它身上） */
function grpWithHang(item, refs) {
  if (typeof hgrIs !== 'function' || !refs || !refs.length) return refs; const P = new Map(item.assemblyItems.map(p => [p.instanceId, p])), W = refs.filter(r => r.kind === 'wood').map(r => P.get(r.id)).filter(p => p && !p.spOff && !hgrIs(item, p));
  const have = new Set(refs.map(r => r.kind + '|' + r.id)), add = [...grpHangOn(item, W)].filter(id => !have.has('wood|' + id)).map(id => ({ kind: 'wood', id })); return add.length ? [...refs.slice(0, -1), ...add, refs[refs.length - 1]] : refs;
}
/* B-4：舊存檔的面材位置是世界座標 sheet.x／y；整組移動或旋轉前先換成相對頭那支料的 off（換算和 mrSheets 一樣，面材位置不變） */
function grpLegacy(item, refs) {
  const W = new Set((refs || []).filter(r => r.kind === 'wood').map(r => r.id)), P = new Map(item.assemblyItems.map(p => [p.instanceId, p])); let n = 0;
  (item.modRules || []).forEach(r => { const sh = r.sheet, A = P.get(r.first); if (!sh || !A || !W.has(r.first) || !W.has(r.last) || Array.isArray(sh.off) || !Number.isFinite(sh.x)) return; sh.off = [sh.x - A.pos[0], (Number(sh.y) || 0) - A.pos[1], 0]; delete sh.x; delete sh.y; r.sig = ''; n++; });
  return n;
}
function grpRails(item) { return new Map((item.modRules || []).map(r => [r.id, (r.rails || []).length])); }
/* B-1：整組移動、旋轉後，規則的主料變多＝和旁邊的骨架接成同一條主料（舊資料沒有分套標記時才會發生） */
function grpWarnJoin(item, n0, r) {
  if (!r) return r; if ((item.modRules || []).some(x => n0.has(x.id) && (x.rails || []).length > n0.get(x.id))) r.warn = (r.warn ? r.warn + '；' : '') + '兩套骨架頭尾貼在一起，主料被當成同一條，橫撐和面材已經重排。請按 Ctrl+Z，兩套之間留 3mm 以上再放'; return r;
}
/* B-1：主料續接只併同一套（fg 相同）或手動加的料（沒有 fg）；別套的料不併 */
if (typeof mrChain === 'function') { const _mc = mrChain; mrChain = function (item, A, B, seeds, mine) {
  const fg = (A && A.fg) || (B && B.fg); if (!fg) return _mc(item, A, B, seeds, mine);
  const ex = new Set(mine || []); item.assemblyItems.forEach(p => { if (p.fg && p.fg !== fg) ex.add(p.instanceId); }); let sd = seeds; if (seeds) { const k = seeds.filter(p => !(p.fg && p.fg !== fg)); if (k.length) sd = k; }
  return _mc(item, A, B, sd, ex); }; }
/* B-2／F-1：選整組時，掛在這組主骨上的吊筋一起選進來 */
if (typeof grpOfPart === 'function') { const _go = grpOfPart; grpOfPart = function (item, ref) {
  const L = _go(item, ref); if (!item || L.length < 2 || typeof hgrIs !== 'function' || !item.assemblyItems.some(p => hgrIs(item, p))) return L;
  const P = new Map(item.assemblyItems.map(p => [p.instanceId, p])), W = L.filter(r => r.kind === 'wood').map(r => P.get(r.id)).filter(p => p && !p.spOff && !hgrIs(item, p)), ids = new Set(W.map(p => p.instanceId));
  const rr = new Set((item.modRules || []).filter(r => ids.has(r.first)).flatMap(r => r.rails || []).filter(i => ids.has(i))), bones = rr.size ? W.filter(p => rr.has(p.instanceId)) : W;
  if (rr.size) for (let more = true; more;) { more = false; W.forEach(q => { if (!bones.includes(q) && bones.some(p => grpLine(p, q))) { bones.push(q); more = true; } }); }
  const have = new Set(L.map(r => r.kind + '|' + r.id)), add = [...grpHangOn(item, bones)].filter(id => !have.has('wood|' + id)).map(id => ({ kind: 'wood', id }));
  return add.length ? [...L.slice(0, -1), ...add, L[L.length - 1]] : L; }; }
/* 整組移動／旋轉：先換舊格式面材，釘在選到的主骨上的吊筋一起動，主料接到別套時警告 */
if (typeof grpMove === 'function') { const _gm = grpMove; grpMove = function (item, refs, dv, label) { if (!item || !refs || !refs.length) return _gm(item, refs, dv, label); grpLegacy(item, refs); const n0 = grpRails(item); return grpWarnJoin(item, n0, _gm(item, grpWithHang(item, refs), dv, label)); }; }
if (typeof grpTurn === 'function') { const _gt = grpTurn; grpTurn = function (item, refs, deg) { if (!item || !refs || !refs.length) return _gt(item, refs, deg); grpLegacy(item, refs); const n0 = grpRails(item); return grpWarnJoin(item, n0, _gt(item, grpWithHang(item, refs), deg)); }; }
/* F-1：加吊筋時，主骨旁有已經和主骨脫開的舊吊筋（整組移動時沒帶到、或被拖開）→ 這支主骨先不加，提示先刪掉 */
var grpLoose = 0;
if (typeof hgrPlan === 'function') { const _hp = hgrPlan; hgrPlan = function (item, refs) {
  const P = _hp(item, refs); grpLoose = 0; if (!P || !Array.isArray(P.chains) || !P.chains.length) return P; const H = item.assemblyItems.filter(p => hgrIs(item, p)); if (!H.length) return P;
  const BX = hgrBoxes(item), on = grpHangOn(item, item.assemblyItems.filter(p => !p.spOff && !hgrIs(item, p)), BX), lo = H.filter(p => !on.has(p.instanceId)).map(p => BX.get(p.instanceId)).filter(Boolean); if (!lo.length) return P;
  const inBox = (b, ch) => b && [0, 1, 2].every(k => b.min[k] < ch.box.max[k] + 1 && b.max[k] > ch.box.min[k] - 1), bad = new Set(), near = new Set();
  P.chains.forEach(ch => { const e = (ch.raw ? Math.max(ch.raw.w, ch.raw.h) : 45) + 1, L = lo.filter(b => b.max[1] > ch.yb - 0.5 && [0, 2].every(k => b.min[k] <= ch.box.max[k] + e && b.max[k] >= ch.box.min[k] - e)); if (!L.length) return; bad.add(ch); L.forEach(b => near.add(b));
    if (H.some(p => inBox(BX.get(p.instanceId), ch)) && !H.some(p => on.has(p.instanceId) && inBox(BX.get(p.instanceId), ch))) P.has = Math.max(0, (P.has || 0) - 1); });
  if (!bad.size) return P;
  P.out = P.out.filter(g => !bad.has(g.ch)); P.skip = P.skip.filter(w => !/^旁邊有「吊筋/.test(w)); const nv = [...near].filter(b => Math.abs(b.A[0].y) > 0.9).length; P.loose = Math.max(nv, near.size - nv); grpLoose = P.loose; return P; }; }
if (typeof hgrAdd === 'function') { const _ha = hgrAdd; hgrAdd = function (item, refs) {
  grpLoose = 0; const r = _ha(item, refs), n = grpLoose; grpLoose = 0; if (!n || !r) return r; const t = `${n} 組舊吊筋已和主骨脫開，請先刪掉再加`;
  if (!r.n) r.msg = !r.msg || r.msg === '這幾支主骨沒有地方加吊筋' ? t : t + '；' + r.msg; else r.msg += '；' + t; return r; }; }
/* ── 116B end ── */
