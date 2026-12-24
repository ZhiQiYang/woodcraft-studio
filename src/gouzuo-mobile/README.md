# 構作手機版開發索引

正式入口為 [構作手機版](https://line-work-tools.b10102230.workers.dev/apps/gouzuo/mobile/)。使用者說「構作手機版」時從這個資料夾改，完整版 `public/apps/gouzuo/index.html` 另行維護。設計規則見[設計手冊](../../docs/gouzuo-mobile-design.md)，合併與部署見[發布手冊](../../CLAUDE.md)。

## 找出要改的程式

下表的路徑相對於本目錄。測試欄填的是 `tests/test-gouzuo-mobile-名稱.cjs` 的名稱。先以使用者看到的字或函式名稱定位，再讀相鄰的行為測試。例如從儲存庫根目錄執行 `git grep -n '載入另一份' -- src/gouzuo-mobile tests`。

| 需求 | 程式與入口 | 優先跑的測試 |
| --- | --- | --- |
| 角材、板材、RC、重複放置 | `shared/shared-bootstrap.js`、`section/section-state.js`、`section/section-editing.js`。搜尋 `sectionPlacementError`、`sectionCapacityError`、`addSectionItem` | placement-guard、placement-sheet、board-stock |
| 放完看不到、縮放、長按、拖曳 | `section/section-camera.js`、`section/section-gestures.js`、`section/section-drawing.js` | view-tidy、hold-again、section-ui |
| 房間輪廓、牆長、填尺寸鍵盤 | `plan/plan-outline.js`、`plan/plan-keypad.js`、`plan/plan-drawing.js`。共用 `padDigits` | outline-flow、measure-guard、wall-dim-flow |
| 房間幾何與牆上設備 | `plan/plan-geometry.js`、`plan/plan-actions.js` | wall-resize、wall-ac、wall-tile |
| 剖面切線與連動 | `section/section-cuts.js`、`features/linked-sections.js` | section-geometry、section-persistence |
| 材料深度與用量 | `features/material-depth.js` 的 `sdResolve`、`sdBill` | material-depth、material-depth-persistence |
| 冷氣包樑與立面排料 | `features/ac-wrap.js`、`features/elevation.js` | ac-wrap、elevation |
| 換圖、工具盒、抽屜 | `core/page-switch.js`、`core/startup-debug.js`、`shared/shared-controls.js` | navigation、global-tools、ball-layer |
| 存檔、跨分頁、離頁 | `plan/plan-history.js`、`plan/plan-recovery.js`、`section/section-storage.js`、`core/page-lifecycle.js` | section-persistence、material-depth-persistence |
| 助手 Claude 娘（`?ai`） | `features/assistant-commands.js` 的 `AS_CMD`、`features/assistant.js` | assistant |
| 檔案匯入匯出與我的範本 | `core/project-files.js`、`features/templates.js` | templates-io、templates-store、templates-scene |
| 版面、單檔產生、版本 | `styles.css`、`index.template.html`、根目錄的 `scripts/build-gouzuo-mobile.mjs` | build、dimension-layout |

## 改完怎麼驗證

從儲存庫根目錄執行，使用 Node 22 以上。開發時不用升版。這組指令以放料為例。

```powershell
node scripts/build-gouzuo-mobile.mjs
node scripts/build-gouzuo-mobile.mjs --check
node --test tests/test-gouzuo-mobile-placement-guard.cjs tests/test-gouzuo-mobile-placement-sheet.cjs
npx --yes wrangler@4.153.0 dev --port 8787
```

預覽 `http://localhost:8787/apps/gouzuo/mobile/`。每次改來源後重建並重整。測試從產生的 HTML 讀程式，忘記重建會測到舊版。

1. 先寫能重現問題的測試。共用讀取工具在 `tests/gouzuo-mobile-source.cjs`，畫輪廓的操作環境在 `tests/gouzuo-mobile-outline-fixture.cjs`。
2. 確認 320×568、390×844 直向和 844×390 橫向能看見數字與放下的材料，拖曳視角不會再放一件。測放置、復原、重做、換圖和重整。改存檔時另驗證寫入失敗與另一分頁先存的情況。
3. 發布時依目前 `public/apps/gouzuo/mobile/release.json` 選新版，執行 `node scripts/bump-gouzuo-mobile.mjs <新版號>`。依發布手冊跑完整測試、檢查產物、提交來源和產物。從 LINE 第三格原首頁進入手機版，核對版本和本次改動。

## 保留單檔的方式

- [sections.json](sections.json) 是唯一的 JS 拼接順序。32 個區塊共用原本的函式作用域。命名和初始化順序仍會彼此影響。新檔須登記一次，檔首和檔尾沿用相同檔名的 `GZ-MOBILE:START` 和 `GZ-MOBILE:END` 註記。不要直接加 `import`、`export` 或外部網路依賴。
- `index.template.html` 放頁面骨架，`fonts.css` 保留內嵌字型。建置會帶入樣式、版本、區塊總覽和程式，產生一份可直接開啟的 HTML。部署不需要載入這些來源檔。
- 若建置報告有人直接改了發布檔，先用 `git diff -- public/apps/gouzuo/mobile/index.html` 比對並另存改動。將有效改動搬回來源，確認沒有未保留的內容後，再還原發布檔並重建。合併分支同樣先整合來源與版號，再產生單檔。請勿手改校驗碼。
