// 瀏覽器驗證共用工具（Playwright＋Chromium＋本機 three 0.160；線上版用 CDN 的 0.160，這裡攔下來改讀本機檔）
// 需要：require('playwright') 可用；T160 環境變數＝three@0.160.0 套件資料夾（例：npm i --prefix /tmp/t160 three@0.160.0 → /tmp/t160/node_modules/three）
// HTML 環境變數＝要測的單檔（預設 build2/work-item-editor.html）。會在模組尾端插入 window.__ev／window.__T（提示紀錄），只在記憶體，不改檔。
// 測試資料只建臨時工項（新工項＋程式放三支料），不碰使用者的圖面。
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const KIT = path.resolve(__dirname, '..'), T160 = process.env.T160 ? path.resolve(process.env.T160) + '/' : '';
const withDbg = (s) => { const i = s.indexOf('<script type="module">'), j = s.indexOf('</script>', i); return s.slice(0, j) + '\nwindow.__ev = (s) => eval(s); window.__T = []; { const _st = showToast; showToast = function (m, l) { window.__T.push(m); return _st.apply(this, arguments); }; }\n' + s.slice(j); };
exports.boot = async (o = {}) => {
  if (!T160) throw Error('請設 T160＝three@0.160.0 套件資料夾');
  const html = withDbg(fs.readFileSync(process.env.HTML || KIT + '/build2/work-item-editor.html', 'utf8'));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: o.vp || { width: 1920, height: 959 }, deviceScaleFactor: 1, hasTouch: !!o.touch });
  page.on('pageerror', e => console.log('PAGEERR', e.message));
  await page.route('**/*', r => { const u = r.request().url();
    if (u.startsWith('https://wie.test/')) return r.fulfill({ body: html, contentType: 'text/html; charset=utf-8' });
    const m = u.match(/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\/(.*)$/); if (m) return r.fulfill({ body: fs.readFileSync(T160 + m[1]), contentType: 'application/javascript' });
    return r.abort(); });
  await page.addInitScript({ path: KIT + '/tut/cap.js' });
  await page.goto('https://wie.test/apps/work-item-editor/' + (o.q || '')); await page.waitForFunction(() => window.__booted, null, { timeout: 30000 });
  const ev = (s) => page.evaluate(s => window.__ev(s), s); page.ev = ev; return { b, page, ev };
};
/* 新工項 → 工項編輯 → 第 3 步 → 現場環境建房間 → 放三支料（[-500,13.5,-800]、[200,13.5,0]、[0,13.5,900]） */
exports.room = async (o = {}) => {
  const r = await exports.boot(o); const { page, ev } = r;
  await page.evaluate(async () => { document.getElementById('btn-new-item').click(); await __wait(500); });
  await page.evaluate(async () => { await __click('~工項編輯'); await __wait(800); }).catch(() => {});
  await page.evaluate(async () => { (document.querySelector('#s3-step-3, [data-step="3"]') || __q('~施工子步驟') || __q('~3')).click(); await __wait(600); document.querySelector('[data-pal="site"]').click(); await __wait(600); document.querySelector('[data-site-act="room"]').click(); await __wait(800); });
  await ev(`(() => { const it = getCurrentItem(), raw = it.rawMaterials[0], st = appState.activeSubStepId; pushUndoSnapshot('放料'); [[-500,13.5,-800],[200,13.5,0],[0,13.5,900]].forEach(p => partAdd(it, raw, 2424, p, [0,0,0], { stepId: st })); saveLibraryToStorage(); buildEditScene(); renderAll(); return 1; })()`);
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  return r;
};
exports.toasts = async (page) => JSON.parse(await page.ev('JSON.stringify(window.__T.splice(0))'));
