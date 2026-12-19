/* ---------- 121A 🔒 懸浮角色 Claude 娘＋AI 對話面板（不擋 3D） ----------
   狀態圖：idle 待機、blink 眨眼、hover 滑鼠靠近、listen 面板開著、think 思考中、reply 回覆中、done 完成、error 出錯、drag 拖曳、rest 休息。
   位置記在 work_item_editor_aim_pos：記的是使用者放的位置；視窗縮小時先收進畫面，放大後會回到原位。 */
const AIM_CHAR = { id: 'claude', name: 'Claude 娘', frames: __FRAMES__,
  full: __FULL__ }; /* 121C：frames＝半身（手機按鈕、面板頭像）；full＝全身（電腦按鈕） */
const aimSize = (phone) => phone ? 64 : 120; /* 和 aim.css 的 .aim-fab 一致 */
const AIM_POS_LS = 'work_item_editor_aim_pos', AIM_REST = 60000;
const AIM = { root: null, fab: null, panel: null, pics: [], hover: false, drag: null, react: '', rt: 0, rest: false, restT: 0, want: null, pos: { x: 0, y: 0 }, skip: false, shown: '' };
const aimStill = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const aimTouch = () => matchMedia('(pointer:coarse)').matches;
function aimState() {
  if (AIM.drag && AIM.drag.on) return 'drag';
  if (AI.busy) return AI.liveText ? 'reply' : 'think';
  return AIM.react || AI.unread || (AI.open ? 'listen' : AIM.hover ? 'hover' : AIM.rest ? 'rest' : 'idle');
}
const AIM_SAY = { think: '思考中…', reply: '回覆中…', done: '好了，請看回覆', error: '這次沒有成功' };
function aimSync() {
  if (!AIM.fab) return; const st = aimState();
  if (AIM.shown !== st) {
    AIM.shown = st; AIM.fab.dataset.s = st;
    AIM.pics.forEach(m => Object.entries(m).forEach(([k, im]) => im.classList.toggle('on', k === st)));
    AIM.fab.querySelector('.aim-badge').innerHTML = st === 'done' ? '✓' : st === 'error' ? '!' : '<i></i><i></i><i></i>';
    const t = document.getElementById('aim-say'); if (t) t.textContent = AIM_SAY[st] || '要做什麼？跟我說';
    aimRest();
  }
  AIM.fab.setAttribute('aria-label', `${AIM_CHAR.name}（AI 助手）：${AI.open ? '關閉對話' : AI.busy ? '處理中，打開對話' : AI.unread === 'done' ? '已回覆，打開對話' : AI.unread === 'error' ? '沒有成功，打開對話' : '打開對話'}`);
  AIM.fab.setAttribute('aria-expanded', String(AI.open));
}
/* 只有待機時才倒數休息；狀態一變就重算 */
function aimRest() {
  clearTimeout(AIM.restT); if (AIM.shown !== 'rest') AIM.rest = false;
  if (AIM.shown === 'idle') AIM.restT = setTimeout(() => { AIM.rest = true; aimSync(); }, AIM_REST);
}
function aimReact(st, ms = 2400) {
  AIM.react = st; clearTimeout(AIM.rt); if (!AIM.fab) { AIM.react = ''; return; }
  AIM.rt = setTimeout(() => { AIM.react = ''; AIM.fab.classList.remove('hop'); aimSync(); }, ms);
  AIM.fab.classList.remove('hop'); void AIM.fab.offsetWidth; AIM.fab.classList.add('hop'); aimSync();
}
/* 可用範圍：手機鍵盤跳出時，用還看得到的那一塊 */
function aimView() { const v = window.visualViewport, z = v && v.scale < 1.05; return { w: innerWidth, h: z ? v.height : innerHeight, t: z ? v.offsetTop : 0, kb: !!z && innerHeight - v.height - v.offsetTop > 120 }; }
/* 預設位置：電腦放在右下角軸向圖示的上方（工項庫展開、收合都不蓋到）；手機（直放、橫放）放在軸向圖示上方 */
function aimHome(w, h, n, phone) { return phone ? { x: w - n - 14, y: h - n - 112 } : { x: w - n - 208, y: h - n - 196 }; }
function aimFit(p, w, h, n) { const m = 6; return { x: Math.max(m, Math.min(w - n - m, p.x)), y: Math.max(m, Math.min(h - n - m, p.y)) }; }
function aimPanelBox(v, pos, n, phone, land) {
  const g = 8; let w, h, x, y;
  if (land) { w = Math.min(400, v.w - 2 * g); h = v.h - 2 * g; x = v.w - w - g; y = g; }
  else if (phone) { w = v.w - 2 * g; h = v.kb ? v.h - 2 * g : Math.min(v.h - 2 * g, Math.max(360, Math.round(v.h * 0.72))); x = g; y = v.h - h - g; }
  else {
    w = Math.min(390, v.w - 2 * g); h = Math.min(580, v.h - 2 * g); x = pos.x - w - 12; if (x < g) x = pos.x + n + 12;
    x = Math.max(g, Math.min(v.w - w - g, x)); y = Math.max(g, Math.min(v.h - h - g, Math.max(110, pos.y + n - h))); /* 放得下就不蓋上方工具列 */
  }
  return { left: Math.round(x), top: Math.round(y + v.t), width: Math.round(w), height: Math.round(h) };
}
function aimPlace() {
  if (!AIM.fab) return; const ph = PHONE_MQ.matches, land = LAND_MQ.matches, n = aimSize(ph);
  if (!(AIM.drag && AIM.drag.on)) AIM.pos = aimFit(AIM.want || aimHome(innerWidth, innerHeight, n, ph), innerWidth, innerHeight, n);
  AIM.fab.style.transform = `translate(${AIM.pos.x}px,${AIM.pos.y}px)`;
  AIM.root.classList.toggle('full', ph && AI.open);
  if (AI.open) Object.entries(aimPanelBox(aimView(), AIM.pos, n, ph, land)).forEach(([k, v]) => { AIM.panel.style[k] = v + 'px'; });
}
function aimHelloHtml() {
  return `<div class="aim-mini" style="padding:2px;">我是 ${AIM_CHAR.name}。先說想做什麼，尺寸還沒定也可以。看完草稿可以接著說「間距改 30 公分，其他照舊」，按「套用」才會改動。</div>${['檢查這個工項，有沒有不合理的地方？', '做一面寬高各 240 公分的隔間，立柱每 40 公分，先不封板', '玄關放一個四格開放櫃，寬 90、高 120、深 30 公分，先不做背板'].map(t => `<button type="button" class="aim-chip" data-aim-fill>${esc(t)}</button>`).join('')}`;
}
/* 面板不擋編輯，使用者可能已經切到別的工項：提醒文字隨時更新 */
function aimNote() {
  const cur = getCurrentItem(), nt = document.getElementById('m-ai-note'), lb = document.getElementById('aim-cur');
  if (nt) { nt.textContent = aiItemNote(cur); nt.hidden = !nt.textContent; } if (lb) lb.textContent = cur ? `「${cur.name}」` : '';
}
function aimSet(on) { const b = document.getElementById('aim-set'); if (!b) return; b.hidden = !on; document.getElementById('aim-gear')?.setAttribute('aria-expanded', String(on)); }
function aimKeySync() { aimSet(!aiKeyGet()); }
/* 套用「取代」前確認還是同一個工項、送出後沒有又改過（改過要再按一次）；回傳提示文字，空字串＝可以套用 */
function aiApplyWarn(r, mode) {
  if (mode !== 'replace') return ''; const cur = getCurrentItem(); if (!cur || !r.forId) return '';
  if (cur.id !== r.forId) { r.sure = ''; const o = appState.library.find(x => x.id === r.forId); return o ? `目前開的是另一個工項。請先切回「${o.name}」再取代，或改選「建立新工項」` : '原本的工項已經不在了，請改選「建立新工項」'; }
  const now = aiSig(cur); if (now === r.forSig || r.sure === now) return '';
  r.sure = now; return '送出之後你又改過這個工項，取代會蓋掉那些修改（可 Ctrl＋Z 復原）。確定的話再按一次';
}
function aimOpen(on) {
  if (!AIM.fab) return; const was = AI.open; AI.open = !!on; AIM.panel.hidden = !on;
  if (on) {
    AI.unread = ''; AIM.react = ''; AIM.fab.hidden = false;
    const kb = document.getElementById('m-ai-keybox'); if (kb && !document.getElementById('m-ai-key')) { kb.innerHTML = aiKeyHtml(); aiBindKey(); }
    if (!was) aimKeySync(); aimNote(); aimPlace(); aiPaint(); aiPaintResult();
    const bd = AIM.panel.querySelector('.aim-bd'); if (bd) bd.scrollTop = AI.log.length ? bd.scrollHeight : 0;
    if (!aimTouch()) (aiKeyGet() ? document.getElementById('m-ai-ask') : document.getElementById('m-ai-key'))?.focus({ preventScroll: true });
  } else {
    const inside = AIM.panel.contains(document.activeElement); AIM.fab.hidden = !aiCfg().fab; aimPlace();
    if (inside) { if (AIM.fab.hidden) document.activeElement.blur(); else AIM.fab.focus({ preventScroll: true }); }
  }
  aimSync();
}
function aimSubmit() {
  if (AI.busy) return; const ta = document.getElementById('m-ai-ask'), ask = (ta?.value || '').trim();
  if (AIM_PHOTOS.some(p => !p.url)) { showToast('圖片還在處理，請稍候再送出', 'warning'); return; }
  if (!ask && !AIM_PHOTOS.length) { showToast('先寫下需求或附上圖片', 'warning'); ta?.focus(); return; }
  if (!aiKeyGet()) { showToast('請先貼上 API 金鑰', 'warning'); aimSet(true); document.getElementById('m-ai-key')?.focus(); return; }
  const photos = AIM_PHOTOS.map(p => p.url);
  aimPhotoClear();
  ta.value = ''; ta.style.height = ''; AI.sentAt = Date.now(); aimSet(false);
  const request = aiSend(ask || AI_IMAGE_ONLY, ask || '請看附圖', false, photos);
  aimNote();
  return request;
}
function aimPics(box) {
  const m = {}; for (const [k, v] of Object.entries(box.matches('.aim-full') ? AIM_CHAR.full : AIM_CHAR.frames)) { const im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = 'data:image/webp;base64,' + v; if (k === 'blink') im.className = 'bk'; box.append(im); m[k] = im; }
  AIM.pics.push(m);
}
function aimBlink() {
  setTimeout(() => {
    if (AIM.shown === 'idle' && !document.hidden && !aimStill()) { AIM.pics.forEach(m => m.blink.classList.add('on')); setTimeout(() => AIM.pics.forEach(m => m.blink.classList.remove('on')), 140); }
    aimBlink();
  }, 3200 + Math.random() * 3600);
}
function aimInit() {
  if (AIM.fab) return; const cfg = aiCfg(), root = document.createElement('div'); root.id = 'aim-root';
  root.innerHTML = `<section id="aim-panel" role="dialog" aria-label="${AIM_CHAR.name} AI 對話" hidden>
    <div class="aim-hd"><span class="aim-pic" aria-hidden="true"></span><div class="aim-nm"><b>${AIM_CHAR.name}</b><span id="aim-say" role="status"></span></div><button type="button" class="btn btn-sm btn-ghost" id="m-ai-new">新對話</button><button type="button" class="btn btn-sm btn-ghost" id="aim-gear" aria-expanded="false" aria-controls="aim-set">設定</button><button type="button" class="btn btn-sm btn-ghost" id="aim-x" aria-label="關閉對話">${ic('close')}</button></div>
    <div id="aim-set" hidden><div id="m-ai-keybox"></div><label><input type="checkbox" id="m-ai-cur"${cfg.withCur ? ' checked' : ''}><span>參考目前工項<span id="aim-cur"></span></span></label><label><input type="checkbox" id="aim-show"${cfg.fab ? ' checked' : ''}>顯示懸浮角色（關掉後可從「檔案」選單打開）</label><div class="aim-mini" id="m-ai-send-note" style="margin-top:8px;">${aiSendNote(cfg.withCur)}</div></div>
    <div class="aim-bd"><div id="m-ai-note" class="aim-mini" style="color:#8a5d00;margin-bottom:6px;" hidden></div><div id="m-ai-log"></div><div id="m-ai-result" style="margin-top:8px;"></div></div>
    <div class="aim-ft">
      <div id="aim-photos" hidden></div><div class="aim-mini" id="aim-photo-status" role="status" hidden></div>
      <div class="aim-row">
        <input id="aim-photo-file" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden>
        <button type="button" class="btn btn-sm" id="aim-photo-add" title="加入圖片，也可以直接貼上截圖" aria-label="選取圖片，每次最多三張">＋圖</button>
        <textarea id="m-ai-ask" rows="1" aria-label="要跟 ${AIM_CHAR.name} 說的話" placeholder="說說需求，或貼上圖片…"></textarea>
        <button type="button" class="btn btn-sm btn-primary" id="m-ai-send">送出</button>
      </div><div id="m-ai-foot" class="aim-mini" style="margin-top:6px;"></div><div class="aim-mini" style="font-size:11px;margin-top:4px;">使用 ${AI_MODELS[AI_MODEL].label}，非官方產品。AI 可能出錯，施工前請自行確認。</div></div></section>
    <button type="button" class="aim-fab" aria-haspopup="dialog" aria-controls="aim-panel" aria-expanded="false" title="${AIM_CHAR.name}：點一下對話，按住可以拖走"><span class="aim-bob"><span class="aim-pic aim-half"></span><span class="aim-pic aim-full"></span></span><span class="aim-badge" aria-hidden="true"></span></button>`;
  document.body.append(root); AIM.root = root; AIM.panel = root.querySelector('#aim-panel'); const fab = AIM.fab = root.querySelector('.aim-fab'); fab.hidden = !cfg.fab;
  root.querySelectorAll('.aim-pic').forEach(aimPics);
  try { const p = JSON.parse(localStorage.getItem(AIM_POS_LS) || 'null'); if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) AIM.want = { x: p.x, y: p.y }; } catch {}
  const $ = (id) => document.getElementById(id), ta = $('m-ai-ask');
  aimPhotoBind(ta);
  $('aim-x').onclick = () => aimOpen(false); $('aim-gear').onclick = () => aimSet($('aim-set').hidden);
  $('m-ai-cur').onchange = (e) => { aiCfgSave({ withCur: e.target.checked }); $('m-ai-send-note').textContent = aiSendNote(e.target.checked); };
  $('aim-show').onchange = (e) => aiCfgSave({ fab: e.target.checked });
  $('m-ai-new').onclick = () => { if (AI.busy) return; aimPhotoClear(); AI.msgs = []; AI.log = []; AI.last = null; AI.usd = 0; AI.tok = 0; AI.itemId = null; AI.sentSig = ''; aimNote(); aiPaint(); aiPaintResult(); ta.focus(); };
  $('m-ai-send').onclick = () => { if (!AI.busy) return aimSubmit(); if (Date.now() - (AI.sentAt || 0) >= 700) aiStop(); }; /* 剛送出 0.7 秒內再按不當成停止（連按兩下） */
  const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(130, ta.scrollHeight + 2) + 'px'; }; ta.addEventListener('input', grow);
  AIM.panel.addEventListener('click', (e) => { const c = e.target.closest('[data-aim-fill]'); if (!c) return; ta.value = c.textContent; grow(); ta.focus(); });
  AIM.panel.addEventListener('focusin', aimNote); AIM.panel.addEventListener('pointerenter', aimNote);
  /* 面板裡按鍵不可觸發編輯器快捷鍵（Delete、R、空白鍵…）；Ctrl＋K 照舊；注音選字中的 Enter／Esc 不算 */
  AIM.panel.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') return; e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape') { e.preventDefault(); aimOpen(false); }
    else if (e.key === 'Enter' && e.target === ta && !e.shiftKey && (e.ctrlKey || e.metaKey || !aimTouch())) { e.preventDefault(); aimSubmit(); }
  });
  fab.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); else if (e.key === 'Escape' && AI.open) { e.preventDefault(); e.stopPropagation(); aimOpen(false); } });
  fab.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; AIM.hover = true; aimSync(); });
  fab.addEventListener('pointerleave', () => { AIM.hover = false; aimSync(); });
  fab.addEventListener('pointerdown', (e) => {
    if (AIM.drag || e.button !== 0 || !e.isPrimary) return; AIM.skip = false; try { fab.setPointerCapture(e.pointerId); } catch {}
    AIM.drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: AIM.pos.x, y: AIM.pos.y, lx: e.clientX, on: false };
  });
  const move = (e) => { const d = AIM.drag; AIM.pos = aimFit({ x: d.x + e.clientX - d.sx, y: d.y + e.clientY - d.sy }, innerWidth, innerHeight, fab.offsetWidth || aimSize(PHONE_MQ.matches)); };
  fab.addEventListener('pointermove', (e) => {
    const d = AIM.drag; if (!d || d.id !== e.pointerId) return;
    if (!d.on && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.on = true; aimSync(); } if (!d.on) return;
    move(e); if (!aimStill()) fab.style.setProperty('--aim-t', Math.max(-14, Math.min(14, (e.clientX - d.lx) * 1.2)) + 'deg'); d.lx = e.clientX; aimPlace();
  });
  /* 系統中斷（pointercancel）不算點一下，也不記新位置 */
  const end = (e) => {
    const d = AIM.drag; if (!d || d.id !== e.pointerId) return; const up = e.type === 'pointerup';
    if (d.on && up) { move(e); AIM.want = { ...AIM.pos }; try { localStorage.setItem(AIM_POS_LS, JSON.stringify(AIM.want)); } catch {} }
    AIM.skip = d.on || !up; AIM.drag = null; fab.style.removeProperty('--aim-t'); aimPlace(); aimSync();
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => fab.addEventListener(t, end));
  fab.addEventListener('contextmenu', (e) => e.preventDefault());
  fab.addEventListener('click', (e) => { const sk = AIM.skip && e.detail; AIM.skip = false; if (!sk) aimOpen(!AI.open); });
  window.addEventListener('resize', aimPlace); window.visualViewport?.addEventListener('resize', aimPlace); window.visualViewport?.addEventListener('scroll', aimPlace);
  aimPlace(); aimSync(); aimBlink();
}
