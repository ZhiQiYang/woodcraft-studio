# 構作開發與正式發布手冊

從最新 `main` 開分支 → 本機修改及驗收 → 開 PR → 合併到 `main` → 等 Cloudflare 建置 → 從 LINE 第三格所用的正式首頁點進構作驗收。以下指令使用 PowerShell，除特別說明外均從 repo 根目錄執行。

## 1. 專案與修改範圍

GitHub 公開儲存庫為 **`ZhiQiYang/woodcraft-studio`**，主分支為 **`main`**。Cloudflare Worker 為 **`line-work-tools`**。LINE 第三格連到[工作工具首頁](https://line-work-tools.b10102230.workers.dev/)，使用者從首頁開啟[構作](https://line-work-tools.b10102230.workers.dev/apps/gouzuo/)。這台電腦另有打卡與照明工作臺的 checkout，開始前請用 `git remote get-url origin` 核對。

| 公開路徑 | repo 內來源 | 改構作時的範圍 |
| --- | --- | --- |
| `/apps/gouzuo/mobile/` | [手機版原始碼與功能索引](src/gouzuo-mobile/README.md) | 目前主要開發版本。修改 `src/gouzuo-mobile/`，由腳本產生 `public/apps/gouzuo/mobile/index.html`。 |
| `/apps/gouzuo/` | `public/apps/gouzuo/index.html` | 完整版獨立維護。做手機版時保留此檔與同層的版本、Agent 附檔。 |
| `/` | `tools.json`、`scripts/render-home.mjs` → `public/index.html` | 升版時只改清單中 `id: gouzuo` 的描述，再產生首頁。 |
| `/woodcraft/` | `public/woodcraft/index.html` | 獨立的木工設計工具。 |
| `/room-space/` | `public/room-space/index.html` | 獨立的房間模擬器。 |
| `/apps/mingjian-ceiling/` | `public/apps/mingjian-ceiling/index.html` | 獨立的名間茶舍木作天花板。 |
| `/apps/work-item-editor/`、`/apps/work-item-editor-guide/` | [`dev/work-item-editor/`](dev/work-item-editor/README.md)（修補腳本、回歸測試、教學源檔、SSOT） | 3D 工項流程編輯器與使用教學。開工前先讀該資料夾的 README；產物用 `publish-app.mjs` 上架。 |

手機版（`/apps/gouzuo/mobile/`）的設計規則、共用元件用法、新增一頁的骨架與踩過的坑整理在 [`docs/gouzuo-mobile-design.md`](docs/gouzuo-mobile-design.md)，做手機版功能前先讀；升版用 `node scripts/bump-gouzuo-mobile.mjs <版號>`。構作測試在 `tests/test-gouzuo-*.cjs`。一般構作任務不修改其他三個 App、共用樣式 `public/styles.css`、字型／圖片、LINE 素材 `line/`、正式路由及 `wrangler.jsonc`。修改草稿、專案格式或 `window.WoodSection` 命令時，保留舊檔讀取、既有腳本和復原紀錄的相容性。

### 手機版開發與發布

從 [功能索引](src/gouzuo-mobile/README.md) 找對應檔案和測試。每次改原始碼，預覽或測試前都要重建。發布用的單檔也要提交，Cloudflare 直接使用庫內的 `public/`。

```powershell
node scripts/build-gouzuo-mobile.mjs
node scripts/build-gouzuo-mobile.mjs --check
node --test tests/test-gouzuo-mobile-build.cjs tests/test-gouzuo-mobile-navigation.cjs
```

要發布時先查看 `public/apps/gouzuo/mobile/release.json`，依[手機版發布規則](docs/gouzuo-mobile-design.md#十一發布)選未使用的下一版。執行 `node scripts/bump-gouzuo-mobile.mjs 2.16.5`（版號為範例），會一併重建手機單檔和首頁。完成後跑第 2 節的完整檢查。提交改過的來源、測試、`public/apps/gouzuo/mobile/{index.html,release.json}`、`tools.json` 與 `public/index.html`。下方針對完整版的換版、Agent 契約產生及驗收指令只在修改完整版時使用。合併、等待建置與比對正式站的流程共用，手機版要另外核對 `/apps/gouzuo/mobile/` 和該目錄的 `release.json`。

## 2. 安裝、啟動與檢查

需要 Node.js **22 以上**及其附帶的 npm、Git、GitHub CLI。驗證環境為 Node **24.15.0**、npm **11.12.1**、Git **2.54.0**、gh **2.96.0**。Wrangler 與正式建置固定使用 **4.153.0**。庫內沒有 `package.json` 或 lockfile，網站本身沒有 npm 安裝步驟；首次使用 `npx` 會下載指定 CLI。

```powershell
git clone --config core.autocrlf=false https://github.com/ZhiQiYang/woodcraft-studio.git
Set-Location woodcraft-studio
git remote get-url origin
node --version
gh auth status
npx --yes wrangler@4.153.0 --version
git status --short --branch
git fetch origin main
git switch -c codex/gouzuo-material-focus origin/main
npx --yes wrangler@4.153.0 dev --port 8787
```

首次 GitHub 登入用 `gh auth login`。分支名採 `codex/gouzuo-<變更主題>`。若已有其他工作，保留原工作樹，用 `git -c core.autocrlf=false worktree add -b codex/gouzuo-material-focus ../woodcraft-material-focus origin/main` 取代上方的 switch，再切到新目錄。Windows 使用 LF checkout，因為契約測試會逐字比對產物。

預覽從 `http://localhost:8787/` 點構作，也可直達 `http://localhost:8787/apps/gouzuo/`。`public/` 即可發布，沒有編譯或打包步驟。需要檢查 Worker 發布包時，執行 `npx --yes wrangler@4.153.0 deploy --dry-run --outdir dist`。本庫沒有 ESLint、型別檢查或 `npm run lint`。合併前在另一個終端機執行：

```powershell
node scripts/export-gouzuo-agent-contract.cjs --check
node --test tests/test-gouzuo-locator-activation.cjs  # 開發時可先跑相關測試
node --test                                         # 合併前跑整庫
git diff --check                                    # 空白與衝突標記檢查
```

手機版另有兩支瀏覽器檢查，只用 Node 內建模組，需指定 Linux 上的 Chromium 執行檔（Windows 依下方瀏覽器規則，不在本機啟動）。改到手機版的操作或版面時，合併前跑一次；加 `--url <正式網址>` 可在部署後對正式站再跑一次。

```bash
node scripts/check-gouzuo-mobile-touch.cjs --browser /path/to/chrome     # 從手指操作到結果：放材料、不重疊、裁切取景、畫輪廓填尺寸、剖面線、範本、牆面磁磚、按住再放一支、工具箱每一格的名稱、壁掛冷氣與管線、冷氣包樑、立面圖畫線套角材；390／320／844 三種寬度
node scripts/check-gouzuo-measure-layout.cjs --browser /path/to/chrome   # 填尺寸鍵盤在四種螢幕上的版面
```

`node --test` 使用 Node 內建測試器。`tests/test-gouzuo-dimension-output.cjs` 有一項尺寸文字點陣圖測試，乾淨環境缺少 `sharp` 會列為 skipped。用 Node 24 跑齊這項檢查的方法如下，套件裝在庫外。

```powershell
$qaDir = Join-Path $env:LOCALAPPDATA 'woodcraft-qa'
npm install --prefix "$qaDir" --no-save --package-lock=false sharp@0.35.2
$env:NODE_PATH = Join-Path $qaDir 'node_modules'
node --test
```

**手動驗收依變更選情境。**

- 手機直向約 390 × 844：從工作工具首頁進入構作，放一支角材並選「貼牆、貼地」。確認放完看得到材料與尺寸。按「看全部」，點「角材 01」可拉近；從標記開始拖曳可平移，雙指可縮放，材料件數仍為一支。相鄰兩支可選到指定件。牽涉鍵盤、遮擋或 LINE 行為時，用手機 LINE 再測並區分實機與模擬結果。
- 桌面：用滑鼠平移與滾輪縮放，用 Tab、Enter 選取標記，Escape 關閉。只調視角時，圖面和復原紀錄保持原狀。
- 修改放料或儲存時：測量、改尺寸、等距放到頂、整面牆封板及一次復原整批。用測試草稿重開、匯出再匯入，保留使用者現有資料。

**本機 Windows 瀏覽器規則。** 可用已開啟的瀏覽器驗收。程式啟動 Chrome／Edge 前、啟動後及關閉後都查下列計數；任一次非零就停止啟動並告知使用者。包含 headless 在內，每次都用準備好的同一個 `--user-data-dir`。測試程式也須在 spawn 前由同一模組匯入並呼叫 `prepareBrowserProfile(dir)`。

```powershell
([ADSI]"WinNT://./$env:USERNAME,user").BadPasswordAttempts
$profileDir = Join-Path $env:LOCALAPPDATA 'CodexTestProfiles\woodcraft-qa'
node "$env:USERPROFILE/.claude/hooks/browser-guard/prep-profile.mjs" "$profileDir"
# 僅在計數為 0 且準備成功後，以 --user-data-dir="$profileDir" 啟動
```

## 3. 更新構作版號與提交

使用者會收到新的行為、介面或相容性修正時，給正式發布一個新版本。修正通常增加末碼，如 `1.17.33 → 1.17.34`。只改開發文件或重新部署完全相同的內容，沿用原應用版本與時間。從最新 `main` 讀當前版號，避免與其他 PR 撞號。

**手機版**依第 1 節「手機版開發與發布」執行升版腳本，跳過以下三步。**完整版**才使用以下三步。

1. 在 `public/apps/gouzuo/release.json` 將原版本填到 `previousVersion`，寫入新 `version` 與 `updatedAt`。時間採台灣時區、含秒與偏移，例如 `2026-12-04T18:17:33+08:00`。
2. 在同目錄的 `index.html` 同步 `APP_VERSION`、`APP_UPDATED_AT`、命令 `MANIFEST.sourceAppVersion`、`gouzuo-version` / `gouzuo-updated-at` meta、title、啟動畫面、頁首 `#brandHelp` 及說明頁。核對 ISO 時間、含秒提示與只顯示時分的文字。專案資料格式版本與歷史相容測試有各自的用途，請勿全庫取代數字。
3. 更新 `public/apps/gouzuo/agent-example.gouzuo-script.json` 的 `appVersion`、同目錄 `agent-guide.md` 的發布說明，以及根目錄 `tools.json` 的構作描述。由原生命令產生 `agent-contract.json`，由清單產生 `public/index.html`。

```powershell
Get-Content public/apps/gouzuo/release.json
[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTimeOffset]::UtcNow,'Taipei Standard Time').ToString('yyyy-MM-ddTHH:mm:sszzz')
# 找出舊值；以下範例換成當前版號與時間
rg -n --max-columns 160 --max-columns-preview '1\.17\.34|2026-12-04T18:17:33|18:17' public/apps/gouzuo tools.json
# 完成上述來源檔的編輯後
node scripts/export-gouzuo-agent-contract.cjs
node scripts/render-home.mjs
node scripts/export-gouzuo-agent-contract.cjs --check
node --test
```

提交訊息寫應用、版本與改動，例如 `構作 1.17.34 在截面圖標出小材料並支援直接定位`。以下為程式發布範例，請替換成實際主題與版號。文件任務暫存 `git add -- CLAUDE.md`，可用訊息 `docs: 補上構作發布交接`。

```powershell
git status --short --branch
# 以下兩種暫存範圍請依本次改版擇一，先確認目錄裡沒有他人的變更
git add -- src/gouzuo-mobile public/apps/gouzuo/mobile tools.json public/index.html  # 手機版
# git add -- public/apps/gouzuo tools.json public/index.html                        # 完整版
# 另以 git add -- tests/實際檔名 暫存本次回歸測試
git diff --cached --check
git diff --cached --stat
git diff --cached
git commit -m '構作：改善截面圖的材料定位'
$branch = git branch --show-current
git push -u origin $branch
$bodyFile = Join-Path $env:TEMP ('woodcraft-pr-' + [guid]::NewGuid() + '.md')
# 以下是材料定位 PR 的寫法，將兩段換成本次實際改動與實測結果
$body = @'
截面全景中的小角材會顯示可點選的標記，點選後拉近到材料的位置。

已跑 node --test。手機尺寸驗收涵蓋放一支角材、回全景、點標記再放大，以及拖曳後件數維持一支。
'@
[IO.File]::WriteAllText($bodyFile, $body)
gh pr create --base main --head $branch --title '構作：改善截面圖的材料定位' --body-file "$bodyFile"
```

一般開發開 PR 再合併。合併前執行 `git fetch origin main`、`git log --oneline HEAD..origin/main`。若有並行更新，執行 `git merge origin/main`，整合首頁與可能重複的版號、重跑測試、`git push`。合併時鎖定驗證過的 PR 提交。

```powershell
$pr = gh pr view $branch --json number,baseRefName,headRefOid,mergeable | ConvertFrom-Json
if ($pr.baseRefName -ne 'main' -or $pr.headRefOid -ne (git rev-parse HEAD)) { throw 'PR 與已驗證的提交不符' }
gh pr diff $pr.number --name-only
gh pr merge $pr.number --merge --match-head-commit $pr.headRefOid
if ($LASTEXITCODE -ne 0) { throw '請檢查 PR 合併狀態' }
$mergeSha = gh pr view $pr.number --json mergeCommit --jq '.mergeCommit.oid'
```

## 4. 自動部署、憑證與手動重發

**平常由 Cloudflare Workers Builds 監看 GitHub 的 `main`。** 推送或合併後由 Cloudflare 在 repo 根目錄執行 `node --test`，通過後執行 `npx --yes wrangler@4.153.0 deploy`。在 Cloudflare Dashboard → **Workers & Pages → line-work-tools → Settings → Build** 查看 Git 連線、分支、指令與授權。庫內目前沒有 GitHub Actions workflow。根目錄 `wrangler.jsonc` 指定 Worker `line-work-tools`、`workers_dev`、`assets.directory: ./public` 和尾斜線策略。[Cloudflare 建置設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

| 用途 | 憑證名稱、用途與存放位置 |
| --- | --- |
| 開分支、PR、合併 | 本機 `gh auth login` 由 GitHub CLI／作業系統保存登入。無人值守可由執行環境的秘密儲存提供 `GH_TOKEN`，需對目標庫有相應寫入及 PR 權限。 |
| GitHub 觸發 Cloudflare | Cloudflare 的 GitHub App 連線用來讀取庫；Build API token 由該 Worker 的 Cloudflare 建置設定管理，用來部署。此路徑無須設定 GitHub Actions 部署密鑰。 |
| 手動部署／回滾 | 個人終端機可用 `npx --yes wrangler@4.153.0 login`、`npx --yes wrangler@4.153.0 whoami` 核對帳號。無人值守時由本機或 CI 秘密儲存注入 `CLOUDFLARE_API_TOKEN`（指定帳戶的 Worker 部署權限）與 `CLOUDFLARE_ACCOUNT_ID`（選擇帳戶）。 |

**已合併的版本需要手動重發時**，先確認對應提交已通過測試且沒有更新的發布正在進行。從 repo 根目錄將最新 `origin/main` 的正式檔案匯出至新資料夾，再從其中執行 Wrangler，避免把本機未提交內容送上正式站。正常自動部署成功即可直接做第 5 節驗收。

```powershell
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw '無法確認 main' }
$mergeSha = git rev-parse origin/main
$stage = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ('woodcraft-release-' + [guid]::NewGuid()))
$tar = Join-Path $stage.FullName 'release.tar'
git -c core.autocrlf=false archive --format=tar --output=$tar $mergeSha public wrangler.jsonc
if ($LASTEXITCODE -ne 0) { throw '匯出失敗' }
tar -xf $tar -C $stage.FullName
if ($LASTEXITCODE -ne 0) { throw '解壓失敗' }
Push-Location $stage.FullName
try {
    npx --yes wrangler@4.153.0 deploy --config wrangler.jsonc
    if ($LASTEXITCODE -ne 0) { throw 'Wrangler 部署失敗' }
} finally { Pop-Location }
```

記下 Wrangler 的 **Current Version ID**。重發同一版時可能顯示 `No updated asset files to upload`，仍可產生新的 Worker 部署。手動結果看 Cloudflare Deployments，舊 Git 提交的 check 則記錄該提交的自動建置。

## 5. 從正式網址驗收

1. **等發布成功。** PR #5–#7 從合併到 Cloudflare 回報成功約 71–112 秒，排隊時間可能不同。用**合併進 main 的 SHA** 查 `Workers Builds: line-work-tools`。剛合併時可能還沒有紀錄，稍候重查至 `completed / success`；失敗時開 `details_url` 看建置紀錄。手動重發則在部署清單核對剛印出的 Version ID、`created_on` 與 `versions[].percentage`（全量應為 100）。

```powershell
gh api "repos/ZhiQiYang/woodcraft-studio/commits/$mergeSha/check-runs" --jq '.check_runs[] | [.name,.status,.conclusion,.details_url] | @tsv'
npx --yes wrangler@4.153.0 deployments list --config wrangler.jsonc --json
```

2. **比對位元組。** 在 repo 根目錄執行。就算 HTTP 200，舊頁面仍可能存在。此指令把原網址的三份回應與目標 Git 提交逐一比對；無需 Cloudflare 密鑰。若 `main` 隨後有其他部署，先確認現行的提交，再解讀差異。

```powershell
git fetch origin main
$env:WOODCRAFT_VERIFY_SHA = $mergeSha
@'
import { execFileSync } from 'node:child_process';
const base = 'https://line-work-tools.b10102230.workers.dev/';
const sha = process.env.WOODCRAFT_VERIFY_SHA;
if (!/^[a-f0-9]{40}$/.test(sha ?? '')) throw Error('請先取得本次合併 SHA');
for (const [route, file] of [
  ['', 'public/index.html'],
  ['apps/gouzuo/', 'public/apps/gouzuo/index.html'],
  ['apps/gouzuo/release.json', 'public/apps/gouzuo/release.json']
]) {
  const expected = execFileSync('git', ['show', sha + ':' + file], {maxBuffer: 32 * 1024 * 1024});
  const res = await fetch(new URL(route, base), {cache: 'no-store'});
  const body = Buffer.from(await res.arrayBuffer());
  if (!res.ok || !body.equals(expected)) throw Error(file + ' 公開內容不符，HTTP ' + res.status);
  console.log(file, res.status, file.endsWith('release.json') ? JSON.parse(body).version : '一致');
}
'@ | node --input-type=module -
if ($LASTEXITCODE -ne 0) { throw '正式站驗證未通過' }
```

3. **走使用者的入口。** 從[正式首頁](https://line-work-tools.b10102230.workers.dev/)點構作，重走本次改動。桌面可看品牌版本或說明；手機精簡頁首可能省略版號。[公開 release.json](https://line-work-tools.b10102230.workers.dev/apps/gouzuo/release.json) 內的 `version` 和 `updatedAt` 記錄應用版本與標記時間，同版重發的確切時間則查 Cloudflare Deployments。LINE 若保留舊分頁，從第三格重新開啟後再核對。

## 6. 發布失敗與回滾

- **建置失敗**：查該提交的 Cloudflare check 及目前流量。若仍在服務上一個正常版本，修復失敗原因再走 PR。遇到找不到靜態檔目錄，從根目錄核對 `wrangler.jsonc` 和 `public/`，並查看是測試還是 deploy 階段失敗。
- **只須還原構作的變更**：從最新 `origin/main` 建修復分支。下例適用於本庫常用的雙親 merge commit；普通提交用 `git revert <sha>`。檢查變更清單，若有別的 App 一併提交，改成僅修回構作相關內容。修復分支需通過相同測試與正式站驗收。

```powershell
git fetch origin main
git switch -c codex/gouzuo-revert origin/main
$badMerge = Read-Host '要還原的合併提交 SHA'
git show --stat --oneline $badMerge
git revert -m 1 $badMerge
node --test
# 接續第 3 節推分支、開 PR、合併，再執行第 5 節
```

- **需立即切回已知良好的正式版本**：先查看 Cloudflare 部署紀錄並確認其他 App 的影響。從舊部署的 `versions[].version_id` 選取 **Worker Version ID**；部署 ID、Git SHA 和應用版號各有不同用途。以下指令從 repo 根目錄執行，會切換整個 `line-work-tools`。完成後核對流量與公開入口，並透過修復 PR 讓 `main` 也回到期望狀態，避免下次自動建置將故障帶回。[Cloudflare 回滾說明](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

```powershell
npx --yes wrangler@4.153.0 deployments list --config wrangler.jsonc --json
$goodVersion = Read-Host '已驗證的 Cloudflare Worker Version ID'
npx --yes wrangler@4.153.0 rollback $goodVersion --config wrangler.jsonc --message '恢復已驗證版本'
npx --yes wrangler@4.153.0 deployments list --config wrangler.jsonc --json
```

## 7. 並行修改與不可提交的資料

- 截至 2026-12-05，可見 PR #1–#7 的作者與合併者都是 `ZhiQiYang`。從同一帳號操作的 Claude、其他 AI 或使用者，無法僅靠 GitHub 署名區分。可用 `gh pr list --state open`、`git fetch origin main` 和 `git log --oneline -10 origin/main` 查最新活動。遇到分支落後時整合新提交，保留他人改動，不對 `main` 強推。
- **通用上架器會直接寫入 `main`。** `scripts/publish-app.mjs` 會複製最新主分支、替換目標工具目錄、測試並推送。拿單一 HTML 更新構作會遺失同目錄的 `release.json` 和 Agent 附檔。構作改版走本手冊的 PR 流程；匯入新 HTML 也要保留庫內後續修過的手勢、草稿和材料定位。
- `.gitignore` 已排除 `.env`、`.env.*`、`.dev.vars`、`.dev.vars.*`、`.wrangler/`、`node_modules/`、`dist/`、`test-results/` 及 `playwright-report/`。API 金鑰、登入憑證、瀏覽器設定檔、個人草稿、客戶圖面、交付 ZIP 與含真實帳號資料的截圖請留在庫外。提交前用 `git status --short`、`git diff --cached --name-only`、`git diff --cached` 檢查。PR、提交訊息與文件只寫憑證名稱和用途。
