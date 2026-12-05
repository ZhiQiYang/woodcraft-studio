import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const sections = [
  ['trial', '試用中'],
  ['active', '日常工具']
];

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function isLocalPath(value) {
  return typeof value === 'string' && /^\/(?!\/)/.test(value) && !/[\\\s]/.test(value);
}

function validateCatalog(tools) {
  const urls = new Set();
  for (const { name, description, url, stage, cover } of tools) {
    if (!name?.trim() || (description !== undefined && typeof description !== 'string')) throw new Error('請填寫工具名稱，說明可省略');
    if (!['active', 'trial', 'archived'].includes(stage)) throw new Error(`「${name}」的 stage 無效`);
    if (!isLocalPath(url) && !(typeof url === 'string' && url.startsWith('https://') && URL.canParse(url))) {
      throw new Error(`「${name}」需要站內路徑或完整 HTTPS 網址`);
    }
    if (urls.has(url)) throw new Error(`工具網址重複：${url}`);
    urls.add(url);
    if (cover !== undefined && !isLocalPath(cover)) throw new Error(`「${name}」的封面需要站內圖片路徑`);
  }
}

function renderCard(tool, id) {
  const title = escapeHtml(tool.name);
  const description = tool.description ? `\n                <p id="${id}-description">${escapeHtml(tool.description)}</p>` : '';
  const image = tool.cover ? `<img src="${escapeHtml(tool.cover)}" alt="" width="900" height="510">` : '';
  return `          <div class="tool-item">
            <a class="tool" href="${escapeHtml(tool.url)}" aria-labelledby="${id}-title"${description ? ` aria-describedby="${id}-description"` : ''}>
              ${image}<div class="tool-body">
                <div>
                  <h3 id="${id}-title">${title}</h3>${description}
                </div>
                <span class="arrow" aria-hidden="true"><svg class="gb-icon" viewBox="0 0 24 24"><path d="M7 17 17 7M7 7h10v10"/></svg></span>
              </div>
            </a>
            <button class="copy-link" type="button" data-url="${escapeHtml(tool.url)}" aria-label="複製「${title}」的連結"><svg class="gb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg><span>複製連結</span></button>
          </div>`;
}

export function renderHome(tools) {
  validateCatalog(tools);
  const groups = [];
  for (const [stage, label] of sections) {
    const entries = tools.filter(tool => tool.stage === stage);
    if (!entries.length) continue;
    const cards = entries.map((tool, i) => renderCard(tool, `${stage}-${i}`)).join('\n');
    groups.push(`      <section class="tool-group" aria-labelledby="${stage}-heading">
        <h2 id="${stage}-heading">${label}</h2>
        <nav class="tools" aria-labelledby="${stage}-heading">
${cards}
        </nav>
      </section>`);
  }
  return `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eef0ec">
  <meta name="description" content="正經工班的日常工具與試用中的應用。">
  <title>工作工具｜正經工班</title>
  <link rel="stylesheet" href="/styles.css">
</head>
<body>
  <div class="gb shell">
    <header class="masthead">
      <span class="gb-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
      <span>正經工班</span>
    </header>
    <main>
      <h1>工作工具</h1>
${groups.join('\n') || '      <p class="empty">目前沒有上架的工具。</p>'}
    </main>
  </div>
  <script>
    // 複製連結：把工具的完整網址放進剪貼簿，方便貼到 LINE 給別人；不支援的瀏覽器改用選取複製，再不行就顯示網址讓人長按複製
    document.addEventListener('click', async event => {
      const button = event.target.closest('.copy-link');
      if (!button) return;
      const url = new URL(button.dataset.url, location.href).href;
      const label = button.querySelector('span');
      let copied = false;
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        const field = document.createElement('textarea');
        field.value = url;
        field.setAttribute('readonly', '');
        field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        document.body.append(field);
        field.select();
        field.setSelectionRange(0, url.length);
        try { copied = document.execCommand('copy'); } catch {}
        field.remove();
      }
      if (!copied) {
        window.prompt('長按下面的網址複製：', url);
        return;
      }
      label.textContent = '已複製';
      button.classList.add('done');
      clearTimeout(button.resetTimer);
      button.resetTimer = setTimeout(() => {
        label.textContent = '複製連結';
        button.classList.remove('done');
      }, 1800);
    });
  </script>
</body>
</html>
`;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const tools = JSON.parse(readFileSync(new URL('tools.json', root), 'utf8'));
  writeFileSync(new URL('public/index.html', root), renderHome(tools));
}
