/* GZ-MOBILE:START plan-notes — 平面備註操作 */
/* ---------- 備註：點一個地方放一個編號，可以拖、改字、刪除 ---------- */
const PNOTE = ['此牆有水管', '冷氣孔', '地板高低差', '保留原門框', '插座'];
function pNoteStart() { if (pstart) return; psel = null; pnotePick = true; prender(); psync();
  showBar('點要放備註的地方', [['取消', pnoteOff]]); }
function pnoteOff() { if (!pnotePick) return; pnotePick = false; if (bar.style.display === 'flex') hideBar(); prender(); psync(); }
function pNotePlace(p) { swallowClick(); const m = [rr((p.x - pview.ox) / pview.s), rr((p.y - pview.oy) / pview.s)]; pnoteOff();
  pNoteSheet('備註', '', t => { ppush(); if (!Array.isArray(plan.notes)) plan.notes = []; const n = { id: plan.nextId++, x: m[0], y: m[1],
    text: t }; plan.notes.push(n);
    psel = { k: 'note', nid: n.id }; pdone(`備註 ${plan.notes.length} 放好了。`); }); }
/* 打字的抽屜：中文輸入法選字時按 Enter 不會送出（只有「好」才送出），最多 60 個字。
   畫面被轉 90 度時（跟名稱一樣）：字先只能點下面的字加進去；按「打字」才暫時讓畫面跟著手機轉、打開鍵盤 */
function pNoteSheet(title, init, done) { const kb = !rot;
  openSheet(title, `<textarea id="pnote" maxlength="${PLIM.note}" rows="2" placeholder="${kb ? '打字，或點下面的字' :
    '點下面的字，或按「打字」'}" aria-label="備註的字"${kb ? '' : ' readonly'}>${esc(init)}</textarea>
    <div class="pl-names">${PNOTE.map(t => `<button class="btn" type="button" data-np="${t}">${t}</button>`).join('')}</div>
    <div class="row2"${kb ? '' : ' style="grid-template-columns:repeat(3,minmax(0,1fr))"'}><button class="btn" type="button" data-x>取消</button>${
      kb ? '' : '<button class="btn" type="button" data-qt>打字</button>'}<button class="btn pri" type="button" data-qa="noteok">確定</button></div>`);
  const ta = $('#pnote');
  sheet.onclick = e => { const b = e.target.closest('[data-np]');
    if (e.target.closest('[data-qt]')) { const v = ta.value; orientTmp = 'auto'; relayout(); const q = e.target.closest('[data-qt]');
      q.parentNode.style.gridTemplateColumns = ''; q.remove(); ta.readOnly = false; ta.placeholder = '打字，或點下面的字'; ta.value = v; ta.focus(); return; }
    if (b) { const v = ta.value.trim(); ta.value = (v ? v + '、' : '') + b.dataset.np; ta.value = ta.value.slice(0, PLIM.note); return; }
    if (!e.target.closest('[data-qa="noteok"]')) return; const t = ta.value.replace(/\s+/g, ' ').trim().slice(0, PLIM.note);
    if (!t) { ta.classList.remove('kp-shake'); void ta.offsetWidth; ta.classList.add('kp-shake'); return toast('還沒有字。'); }
    closeSheet(true); done(t); }; }
const pnoteOf = () => psel && psel.k === 'note' && (plan.notes || []).find(n => n.id === psel.nid);
function pNoteEdit() { const n = pnoteOf(); if (!n) return; pNoteSheet('改備註', n.text, t => { if (!(plan.notes || []).includes(n)) return;
  if (t === n.text) return toast('沒有改。'); ppush(); n.text = t; pdone('備註改好了。'); }); }
function pNoteDel() { const n = pnoteOf(); if (!n) return; ppush(); plan.notes = plan.notes.filter(x => x !== n);
  if (!plan.notes.length) delete plan.notes; psel = pauto = null; pdone('刪除了「備註」。'); }
/* 拖備註：按住超過 8px 就是拖（一步，可以復原）；沒動就是選它 */
/* 畫牆、選起點、放備註、放剖面線、或已經有手指在畫布上時，備註不攔手指：整個交給畫布。 */
pov.addEventListener('pointerdown', e => { const b = e.target.closest('[data-nid]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  if (pnd || sheet.style.display === 'flex') return;
  if (ppts.size || ppad || pstart || pnotePick || scPlacing != null) return pcvDown(e); const n = (plan.notes || []).find(x => x.id === +b.dataset.nid); if (!n) return;
  pnd = { id: e.pointerId, n, p0: loc(e.clientX, e.clientY), q0: [n.x, n.y], moved: false }; });
addEventListener('pointermove', e => { if (!pnd || e.pointerId !== pnd.id) return; const p = loc(e.clientX, e.clientY), dx = p.x -
  pnd.p0.x, dy = p.y - pnd.p0.y;
  if (!pnd.moved) { if (Math.hypot(dx, dy) <= 8) return; pnd.moved = true; ppush(); psel = { k: 'note', nid: pnd.n.id }; psync(); }
  pnd.n.x = rr(r10(pnd.q0[0] + dx / pview.s)); pnd.n.y = rr(r10(pnd.q0[1] + dy / pview.s)); pask(true); });
function pndCancel() { const d = pnd; pnd = null; if (d && d.moved) { d.n.x = d.q0[0]; d.n.y = d.q0[1]; punpush(true); prender(); psync(); } }
const pndUp = e => { if (!pnd || e.pointerId !== pnd.id) return; if (e.type === 'pointercancel') return pndCancel(); const d = pnd;
  pnd = null; pup = Date.now();
  if (d.moved) { if (d.n.x === d.q0[0] && d.n.y === d.q0[1]) { punpush(); prender(); return; } return pdone('備註移好了。'); }
  psel = { k: 'note', nid: d.n.id }; pauto = null; prender(); psync(); };
addEventListener('pointerup', pndUp); addEventListener('pointercancel', pndUp);

/* GZ-MOBILE:END plan-notes */
