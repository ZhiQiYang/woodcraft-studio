/* 121D。預覽、套用都檢查「即將寫入的工項」。現場名稱、位置與圖檔只留在本機。 */
function aiPrivateReport(item) {
  const site = (item.site || []).map((o, i) => ({...o, name: '現場物件 ' + (i + 1)}));
  return scriptCheckReport({...item, site});
}

function aiInspect(it) {
  const failed = '無法完成幾何或裁切檢查，請先確認草稿。';
  try {
    const cuts = computeCuttingPlan(it).issues.map(String), issues = computeStructureIssues(it);
    const floats = issues.filter(o => o.type === 'float').length;
    return {floats, clashes: issues.length - floats, cuts: cuts.length,
      messages: [...cuts, ...issues.map(x => `步驟 ${x.step+1}「${it.assemblySteps[x.step]?.title || ''}」：${x.text}`)]};
  } catch { return {failed, messages:[failed]}; }
}

function aiTarget(res, mode, current) {
  const block = why => ({failed:why, messages:[why]});
  try {
    let item = structuredClone(res.item);
    if (mode === 'replace') {
      if (!current) return block('請先選擇要取代的工項。');
      if (res.demo && current.site?.length) return block('示範房請另建新工項，不能覆蓋現有的現場。');
      if (res.usesSite && JSON.stringify(current.site) !== JSON.stringify(res.site.objects))
        return block('參考現場已變更，請重新產生草稿，或沿用原現場另建工項。');
      item = scrCarryOver(current, item);
    }
    reconcileSupply(item, true);
    const valid = validateWorkItem(item);
    if (!valid.ok || valid.repairs?.length) return block(valid.reason || '草稿仍需修復，請先確認構件與步驟。');
    item = valid.item;
    const check = aiInspect(item);
    const blockers = res.blockers || [];
    return {...check, item, blockers, messages: [...blockers, ...check.messages]};
  } catch { return block('草稿未能完成檢查，已停止套用。'); }
}

function aiCheckText(c, res) {
  const label = c.failed || `穿插 ${c.clashes} 件　懸空 ${c.floats} 件　裁切問題 ${c.cuts} 件`;
  const contact = res.design?.方案 === '天花' && c.floats && !res.hangers
    ? '<p>有構件連不到現場或前一步。若是離牆的天花，可以先試排吊筋。</p>' : '';
  const err = c.messages.length ? `<strong>暫停套用</strong>　${esc(label)}${contact}
    ${(c.blockers || []).map(s=>'<p>'+esc(s)+'</p>').join('')}
    <details><summary>查看檢查明細（${c.messages.length}）</summary><ol style="padding-left:20px">${c.messages.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol></details>`
    : `<strong>幾何與裁切檢查通過</strong><div>${esc(label)}</div>`;
  return `<div style="margin:8px 0;font-size:13px;line-height:1.6;color:${c.messages.length?'#974605':'var(--text-primary)'}">${err}<div>僅檢查模型接觸與裁切，不驗證固定與承重。</div></div>`;
}

function aiCheckedPreview(r) {
  const res = r.res, cur = getCurrentItem();
  const mode = r.mode || (cur && cur.name === res.item.name && !res.demo ? 'replace' : 'new');
  const check = aiTarget(res,mode,cur);
  const preview = scrPreviewHtml(res,cur).replace('格式正確，可以套用','草稿與備料');
  return aiDesignPreview(res) + preview + aiCeilingControls(res) +
    `<section id="aim-audit" aria-live="polite">${aiCheckText(check,res)}</section>
    <button class="btn btn-primary btn-sm" id="m-ai-apply" ${check.messages.length?'disabled':''}>套用</button>
    ${res.design?.方案 === '天花' ? '' : '<button class="btn btn-sm" id="m-ai-fixiss" '+(check.messages.length && !check.failed?'':'hidden')+'>請 AI 修正（使用額度）</button>'}`;
}

function aiRefreshCheck() {
  const r = AI.last, ap = document.getElementById('m-ai-apply');
  if (!ap || r?.kind !== 'ok') return;
  const mode = document.getElementById('m-ai-mode')?.value || 'new';
  r.mode = mode;
  const c = aiTarget(r.res, mode, getCurrentItem());
  document.getElementById('aim-audit').innerHTML = aiCheckText(c,r.res);
  ap.disabled = !!c.messages.length || !!ap.dataset.dirty;
  const fix = document.getElementById('m-ai-fixiss');
  if (fix) fix.hidden = !!c.failed || !c.messages.length || !!ap.dataset.dirty;
}
function aiBindCheck() {
  const r = AI.last, sel = document.getElementById('m-ai-mode');
  if (r?.kind !== 'ok') return;
  if (sel) {
    if (r.mode || r.res.demo) sel.value = r.mode || 'new';
    sel.onchange = () => { r.sure = ''; aiRefreshCheck(); };
  }
  aiBindCeiling(r);
}

function aiNeed(question) {
  return {ok:false, errors:[question], warnings:[], question};
}
function aiCeiling(d, room) {
  const demo = '示範淨高' in d;
  if (demo) {
    if (room) return aiNeed('已有參考現場，請沿用房間資料。若想另做示範，請先關閉「參考目前工項」。');
    const w = aiNumber(d.寬, '示範房寬', 300), z = aiNumber(d.深, '示範房深', 300);
    const h = aiNumber(d.示範淨高, '示範房淨高', 300);
    const site = aiRoomParts(w,z,h,{cx:0,cz:0},()=>true).map(p=>({id:uid('site'),room:1,...p}));
    room = aiRoom({site});
  }
  if (!room?.objects?.length)
    return aiNeed('天花需要現場才能核對位置。請先建立房間並勾選「參考目前工項」，或告訴我是否只做一間示範房。');
  if (('完成高' in d) === ('降低' in d)) return aiNeed('請確認要以板底離地高度，還是從樓板往下的距離為準。');
  aiMat(d.角材,true);
  const t = d.角材.斷面[1], sh = d.面板?.厚 || 0;
  const auto = d.完成高 === '自動';
  const base = auto ? room.h - 200 : '降低' in d ? room.h - aiNumber(d.降低,'降低') : aiNumber(d.完成高,'完成高',1,30000);
  if (base <= 0 || base + t + sh > room.h)
    return aiNeed(`樓高 ${room.h} mm，角材和板合計 ${t+sh} mm，指定的高度放不下。要調整完成高還是材料？`);
  const size = (n,max,k) => n === '滿' ? max : aiNumber(n,k,100);
  const w = size(d.寬,room.w,'寬'), z = size(d.深,room.d,'深');
  if (w > room.w + 0.5 || z > room.d + 0.5) return aiNeed(`指定範圍超出房間 ${room.w} × ${room.d} mm，要改成滿鋪或另給尺寸？`);
  const full = Math.abs(w-room.w)<0.5 && Math.abs(z-room.d)<0.5;
  const plan = full ? rfBmPlan({site:room.objects},room,t,sh,base) : null;
  if (d.避樑 && !['降到樑下','做到樑邊'].includes(d.避樑)) return aiNeed('避樑方式請選「降到樑下」或「做到樑邊」。');
  const choice = d.避樑 || (auto && plan ? '降到樑下' : '');
  if (choice && !plan) return aiNeed('現場或範圍已改變，請先確認要滿鋪的尺寸與高度。');
  if (choice === '做到樑邊' && !plan.b.ok) return aiNeed('這道樑無法用一片矩形天花收邊，可以整片降到樑下嗎？');
  const adjusted = choice === '做到樑邊' ? plan.b : null;
  const level = choice === '降到樑下' ? plan.a.h : base;
  const design = {...d, 寬:adjusted?.w ?? w, 深:adjusted?.d ?? z, 完成高:level};
  delete design.降低;
  let area = room;
  if (adjusted) {
    const a = adjusted.trim;
    area = {...room, cx:(a.x0+a.x1)/2, cz:(a.z0+a.z1)/2};
  }
  const r = aiFrame(design,area);
  if (!r.ok) return r;
  r.item.site = structuredClone(room.objects);
  r.demo = demo;
  r.usesSite = !demo;
  r.level = level;
  r.baseLevel = base;
  r.beam = plan;
  r.choice = choice;
  r.blockers = [];
  if (demo) r.summary += ` 示範房 ${room.w} × ${room.d}，淨高 ${room.h} mm，非實測。`;
  if (choice) r.summary += choice === '做到樑邊' ? ' 做到樑邊，樑下範圍另處理，本稿未包樑。' : ` 已從 ${base} 降到 ${level} mm 避樑。`;
  const bounds = dataBounds(r.item);
  if (bounds.min.x < room.x0-0.5 || bounds.max.x > room.x1+0.5 || bounds.min.z < room.z0-0.5 || bounds.max.z > room.z1+0.5)
    r.blockers.push('天花超過房間範圍，請確認尺寸與板向。');
  // 不讓外框重疊代表確實穿插。核對每件料與每個現場物件的實際接觸交由 aiInspect。
  return r;
}

function aiCeilingControls(r) {
  if (r.design?.方案 !== '天花') return '';
  const p = r.beam, button = (k,label,on=false,off=false) =>
    `<button type="button" class="btn btn-sm" data-ceil-act="${k}" aria-pressed="${on}" ${off?'disabled':''}>${esc(label)}</button>`;
  const ref = r.demo ? '示範房會隨草稿建立。' : `已參考 ${r.item.site.length} 個現場物件。另建工項會一併複製這些物件，不含圖面。`;
  const beam = !p ? '' : `<div style="margin:8px 0">樑底離地 ${p.yb} mm。選擇後在本機重排，不扣額度。</div>
    <div style="display:flex;flex-wrap:wrap;gap:5px">
    ${button('below','整片降到樑下 · '+p.a.h+' mm',r.choice==='降到樑下')}
    ${button('edge','做到樑邊 · '+r.baseLevel+' mm',r.choice==='做到樑邊',!p.b.ok)}
    </div><div>${p.b.ok?'做到樑邊會縮小範圍，樑另外包。':esc(p.b.why)}</div>`;
  const hang = r.hangers ? '已試排 '+r.hangers+' 組吊筋，尺寸與固定方式仍待確認。' :
    '吊筋待定。先核對基準面與骨架，後續可選主骨加吊筋。';
  return `<div style="font-size:13px;line-height:1.6;margin-top:8px">${ref}${beam}<div>${hang}</div>
    ${button('hang',r.hangers?'取消試排吊筋':'試排吊筋（本機）',!!r.hangers)}
    <div id="aim-ceil-msg" role="status"></div></div>`;
}

function aiTryHangers(r) {
  const it = r.item;
  const initial = aiInspect(it);
  if (initial.clashes || initial.failed || r.blockers.length) return '請先處理現場穿插或檢查異常，再試排吊筋。';
  const refs = it.assemblyItems.filter(p=>p.stepId === it.assemblySteps[0].id).map(p=>({kind:'wood',id:p.instanceId}));
  const added = hgrAdd(it,refs,true);
  if (!added.n) return added.msg;
  // 一般平釘先排主副骨，再做吊筋，最後才封板。
  const at = it.assemblySteps.findIndex(s=>s.id === added.step);
  if (initial.floats && at >= 0) {
    // 離牆的骨架沒有側向接觸。先裝橫臂，豎臂與主骨同一步，不能靠未來步驟消掉懸空。
    const [arms] = it.assemblySteps.splice(at,1);
    const rails = it.assemblySteps[0];
    arms.title = '定位吊筋橫臂';
    arms.desc = '先核對樓板與樑下位置。';
    rails.title = '吊筋豎臂與主料';
    rails.desc = '確認基準高度，逐支核對吊筋長度與主料位置。';
    for (const p of added.made) if (p.name.startsWith('吊筋豎臂')) p.stepId = rails.id;
    it.assemblySteps.unshift(arms);
  } else if (at >= 0 && it.assemblySteps[at+1]?.title === '排副骨與補強') {
    const [step] = it.assemblySteps.splice(at,1);
    it.assemblySteps.splice(at+1,0,step);
  }
  reconcileSupply(it,true);
  r.hangers = added.n;
  r.stats.steps = it.assemblySteps.length;
  r.stats.parts = it.assemblyItems.length;
  r.stats.cuts = it.cutRequests.length;
  if (added.plan.skip.length) r.blockers.push(`有 ${added.plan.skip.length} 處無法配置吊筋，請檢查現場位置。`);
  return '';
}

function aiBindCeiling(prior) {
  if (prior.res.design?.方案 !== '天花') return;
  const box = document.getElementById('m-ai-result');
  for (const btn of box.querySelectorAll('[data-ceil-act]')) btn.onclick = () => {
    if (AI.busy || AI.last !== prior) return;
    const msg = document.getElementById('aim-ceil-msg');
    if (document.getElementById('m-ai-apply')?.dataset.dirty) { msg.textContent = '數字已改，請先重算。'; return; }
    const action = btn.dataset.ceilAct, d = {...prior.res.design};
    if (action === 'below') d.避樑 = '降到樑下';
    if (action === 'edge') d.避樑 = '做到樑邊';
    const r = aiCompile(d,prior.res.site);
    if (!r.ok) { msg.textContent = r.errors.join('、'); return; }
    if (action === 'hang' ? !prior.res.hangers : prior.res.hangers) {
      const why = aiTryHangers(r);
      if (why) { msg.textContent = why; return; }
    }
    r.local = true;
    AI.last = {...prior,res:r,sure:'',mode:document.getElementById('m-ai-mode')?.value || 'new'};
    aiPaintResult();
  };
}
