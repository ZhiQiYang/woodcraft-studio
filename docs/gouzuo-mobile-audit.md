# 構作手機版結構、測試與功能覆蓋盤點

- 盤點日期：2026-12-08（台北）；基準為 `main` 的 [`737e7c7`](https://github.com/ZhiQiYang/woodcraft-studio/commit/737e7c779e84e940b953923bd80bee24a011f50d)，手機版 **2.7.6**，HTML **6,466 行**。只新增本報告，放草稿 PR；不改程式、測試、腳本，不升版、合併或部署。
- 比較起點為 [`8088c84`／2.3.1](https://github.com/ZhiQiYang/woodcraft-studio/commit/8088c84)。之後 HTML 淨增 2,933 行，其中包含排版整理；不能把增加行數全當多餘結構。下表將既有寫法與後加限制分開。
- 來源：[固定版本手機原碼](https://github.com/ZhiQiYang/woodcraft-studio/blob/737e7c779e84e940b953923bd80bee24a011f50d/public/apps/gouzuo/mobile/index.html)、[測試目錄](https://github.com/ZhiQiYang/woodcraft-studio/tree/737e7c779e84e940b953923bd80bee24a011f50d/tests)、[README](../README.md)、[CLAUDE.md](../CLAUDE.md) 及本次可見使用者需求。位置以函式名定位；名冊以檔名、完整測試名定位。
- 條件來源：**用**＝可見需求明確要求；**實**＝實作自行選擇的條件／方式。目前未取得所有歷史原始對話；來源不明處標「待證」，不把 README 或 PR 的實作說明當成使用者曾要求的證據。
- 本輪是靜態閱讀、歷史比對及名冊清點；未執行 `node --test`、契約檢查、benchmark 或瀏覽器驗收，未建立任何檢查工具或腳本。覆蓋判斷來自測試內容，不代表本輪實測通過。

## 執行結果（2026-12-09 補記，手機版 2.11.9）

以下各節是 2.7.6 當時的盤點原文，未改動；這一節記錄之後實際做了什麼。

| 項目 | 結果 | 版本 |
| --- | --- | --- |
| S01 草圖比例直接保存 | 已做（同時修掉重新整理後異常尺寸不再確認的問題） | 2.8.0 |
| S02 鍵盤復原沿用一般復原 | 已做 | 2.9.0 |
| S03 工具箱點一下收起、S22 自動選單的切剖面入口 | 已做 | 2.10.0 |
| S05、S06、S17（保存流程重複同步）＋重新整理回到原剖面 | 已做 | 2.11.0 |
| S07 鍵盤尺寸重複驗證 | 已做 | 2.11.1 |
| S08、S16 範本重驗與重複序列化 | 已做 | 2.11.2 |
| S09 深度格式檢查共用 | 已做 | 2.11.3 |
| S10、S11、S17 其餘 | 已做 | 2.11.4 |
| S12、S13 牆長與量測的門窗保護共用 | 已做 | 2.11.5 |
| S14、S15 由操作結果判斷是否變更 | 已做 | 2.11.6 |
| S24 畫牆筆畫就地更新 | 已做 | 2.11.7 |
| S04、S18、S19、S20、S21、S23、S25 | **保留不做**：都會改變使用者看得到的行為或接受範圍（舊檔核對流程、更新這個範本、同名三選一、深度標記、數量與範圍上限、內建範本小圖），需要先做產品取捨 | — |

- **行數**：手機 `index.html` 6,466 → 6,396 行（其間另加了 2.11.8 的提示與 2.11.9 的窄螢幕修正）。
- **列為刪除的 29 項測試**：刪了 13 項。其餘 16 項保留，因為它們對應的功能就是上面保留不做的那幾項（舊檔核對模式 12 項、範本來源 2 項、深度標記 1 項、剖面另存深度 1 項），功能還在出貨，測試就留著。
- **列為改寫的 536 項**：沒有動。
- **第三節的完整操作缺口**：新增 `scripts/check-gouzuo-mobile-touch.cjs`，以瀏覽器觸控事件從操作驗到結果，涵蓋放材料與貼近放置、不重疊、裁切後重新取景、清空、畫輪廓填尺寸與異常尺寸確認（含重新整理後）、剖面線建立與編輯、重開剖面、範本，並在 390／320／844 三種寬度執行。仍未涵蓋：多分頁同時開啟、實體 iPhone。
- **盤點之外發現並修正**：320 寬選著材料時底部動作列點不到（2.11.9，由上述檢查抓到）；`scripts/check-gouzuo-measure-layout.cjs` 自 2.9.0 起因過期斷言而失敗（已更正）。

## 一、程式裡的多餘結構

- 減行指現有格式的**實體行淨減**，含直接替代的必要程式；刪內聯條件可能只少字數而少 0 行。這是估算，未實作驗證；同一段不重複加總。

| 編號・位置（函式） | 為滿足的條件／來源 | 最直接的替代 | 約少幾行／使用者行為 |
| --- | --- | --- | --- |
| S01 `pMeasureSketch`、`pMeasureInit/Open` | 用：異常尺寸確認；實：不存原草圖比例，回翻 `pU` 反推 | 畫好輪廓時保存原邊長／比例，隨量測資料保存；舊檔才採回退值 | 5–9；一般連續量測相同；重整或原快照淘汰後恢復比例提醒。 |
| S02 `pMeasureUndoTarget` | 用：尺寸鍵盤復原；實／待證：只能退最上層「純填尺寸」，容許門窗位置／連動寬度變化卻排除其他編輯，故整圖比對並重演剖面連動 | 記錄操作種類、房間與牆索引，直接辨認；若取消這項特殊政策，可直接沿用既有復原 | 15–22；保留政策則不變，直接沿用全域復原則可退範圍會變。 |
| S03 `toggleMenu`、`withMenuClear`、`autoMenu`、`dismissMenu`、`showPanel` | 用：選材自動展開、清空可找到；實／待證：自動列不得有清空，手動列另帶固定末端，新增 `manual`，第一次點只換模式 | 同一選單開／關；已開時一次收起，保留 `amOff` 防立刻重開及清空的必要佈局 | 5–15；選材後一次可收起，不再要按兩次。 |
| S04 `boardLen/boardThk`、`boardLenError/boardFieldError`、`startRepeat/dragLen` | 實：舊有 `max/min(w,h)` 推軸；2.3.2 再加「長度必須大於板厚」來防推錯軸，原需求待證 | 建立材料時存長度軸，轉向時更新；舊檔只推一次，移除為推軸而設的限制 | 後加部分 0–3；短厚材料的接受範圍會變；存軸成本可能抵銷減量。 |
| S05 `pcheck`、`pkeepPrev/Then`、`psave/Now`、`ppush/pUndo/pRedo/pdone`、`sput/pput/prestoreCopy/papply/pexport/flushAll` | 實／待證：把同檔必定宣告的 `slPlanOK/mtIOCurrent/slCommit/scSyncPlan/slRefresh/slLegacyApply` 當成可能不存在 | 直接呼叫；刪 `typeof ... === 'function'` 與替代支線 | 2–4；正常完整 App 不變。不能斷言當初就是為測試才加。 |
| S06 `sCore/snapshot/pushUndo/restore/doUndo/doRedo/slState/sapply` | 實／待證：反覆檢查自家 `sdDepth/mtSourceId/mtRoomBounds/slActiveId` 是否宣告 | 啟動讀資料前均已初始化，直接讀取；保留外部欄位的型別檢查 | 1–3；不變；這些 `typeof` 也不能防未初始化 `let` 的錯誤。 |
| S07 `cutBoard/editField/setBoardLen`；舊 `editSeg/segTry` | 用：不接受無效尺寸；實／待證：鍵盤 `check`、確認回呼、setter 再驗一次，測試還直接跳過鍵盤呼叫回呼 | 一個真正變更資料的入口驗證；鍵盤顯示其結果，保留碰撞檢查 | 後加 2–3；正常操作不變。`editSeg` 重驗在 2.3.1 已有，不計後新增減量。 |
| S08 `mtSection/mtEntry/mtNormalize/mtCommit`、`mtApply→mtAdapt` | 用：保存／匯入不丟資料；實：已驗過的所有舊範本提交時又整庫驗，套用已驗場景又驗一次 | 外部讀入完整驗一次；提交仍驗新生成的 ID、日期、名稱，套用沿用已驗場景 | 1–3；不變；不能直接刪提交驗證，`mtTime` 仍可能生成不合法日期值。 |
| S09 `sdValidate`、`sdStoredSetting` | 用：深度合法、舊檔可讀；實：兩份模式、數值、起訖、間距檢查 | 共用現有格式檢查，再驗目前房間深度及支數可安全表示為整數；保留房間變小後的原設定 | 4–7；有效資料不變，錯誤文字可能合併。 |
| S10 `mtCopy/slCopy`、`sdFinite/pnum`、`scLetter/slLabel` | 實：各功能各寫一次 JSON 複製、有限數字判斷、A/B…標號 | 各沿用一份既有函式；標號保留無效值的回退 | 3–4；不變，不另建抽象層。 |
| S11 `scFlip` | 用：換邊前確認可用；實：同一 `scGeometry(r,q)` 算兩次 | 此次運算結果存區域變數重用 | 0–1；不變，主要減運算而非行數。 |
| S12 `pMeasureSolve`、`pMeasureValid` | 用：輪廓不可交叉；實：Solve 排除所有非鄰邊包圍盒相交後，唯一接續呼叫的 Valid 又掃一次相同配對 | 交叉檢查留在 Solve；Valid 留範圍、短邊、面積 | 4–5；不變。不是把所有幾何有效性檢查都刪掉。 |
| S13 `pMeasureCandidate`、`plenTry` | 用：改尺寸不可縮掉／重疊門窗；實：兩份保存門窗起點、恢復、找受影響牆、檢查重疊與訊息 | 共用這段既有保護，保留各自求解、回傳及 `0`／`1e-5` 容差 | 1–4；不變；共用函式和兩個呼叫仍占行數，不能全算刪除。 |
| S14 `scChange`、`pGestureEnd` 的 section 分支 | 用：沒變不增復原；實：序列化整份 plan 才知道一條剖面是否變動 | 動作回傳是否有變、手勢只比對本條切線受影響欄位 | 0–3；不變；保留真正的復原快照，不把序列化存檔也刪掉。 |
| S15 `pMeasureApply`、`pOutlineFinish` | 用：相同輸入不增歷史；實：整房間／整點列 stringify 比對 | 候選產生時回報變更；輪廓用本筆是否增加／移動角點判斷 | 0–2；不變；「算出來的」改成「已量」即使座標相同仍算變更。 |
| S16 `mtIOPrepare/mtIOImport`、`mtRestore` | 用：等待確認時不能覆蓋他分頁；實：整庫重新 stringify 當 stamp；復原另以整筆比對是否已恢復 | 匯入沿用 `mtReadRaw` 的 raw 字串；保留 mtRestore 相等判斷，另一頁可能已匯回同一筆，不能再造副本 | 0–1；正常 UI 不變。不能只比 `rev`，不同內容仍可能同 rev。 |
| S17 `slState/slPending/slCommit/slRefresh`、`pdone→psave` | 用：連動保存、拖曳取消、跨分頁不覆寫；實：重算同一場景並整份 stringify，pdone 及 psave 各跑一次 commit／sync／refresh | 比較結果在當次呼叫重用；pdone 先沿用 psave 再畫，保留外部換資料時只 refresh | 約 2；不變。畫面複本有草稿隔離用途，不能直接改成共用物件就宣稱可刪。 |
| S18 `pMeasureNormalize/Review/ConfirmReview/AfterEdit` | 用：保留舊檔形狀與尺寸；實／待證：舊版斜牆另加 `review` 模式、專用抽屜、排除坪數、必須手動核對且另記復原 | 沿用既有牆長編輯與未完成尺寸狀態，不再設另一套強制核對流程 | 25–40；會改舊圖的核對操作與計坪時機，不能當無行為差異的重構。 |
| S19 `mtSourceEntry/mtSaved/mtUpdateCurrent/mtIORemap` 及場景來源欄位 | 用：範本存／開／改名／刪／匯出入；實／待證：另有「更新這個範本」，需來源 ID、歷史、匯入 ID 映射 | 以命名儲存／同名覆蓋完成；移除來源追蹤，舊來源欄位讀取可忽略 | 20–35；更新來源快捷入口消失；不可順便刪掉保護窄房範本的 `templateRoom`。 |
| S20 `mtSaveDialog/mtSave/mtMerge/mtIOImport/mtUniqueName` | 實／待證：同名要返回、覆蓋、保留兩份，另有自動補名、重開選擇、匯入複製分支 | 命名儲存、同名一次覆蓋確認；要兩份先改名，匯入統一同名決策 | 15–25；選項與自動命名會變；和 S19 有約 5–10 行重疊，總估計扣除。 |
| S21 `sdMarker`、`render` | 實／待證：自訂深度的材料再疊一個「深」圓標；需求有深度設定，未見此標記要求 | 只從現有深度入口／用料清單辨識 | 約 7；圖上少一個標記，深度資料及用量計算不變。 |
| S22 `openMenu`、`scPlace` | 用：未連平面且有房間便能切剖面；實：只在 manual 顯示入口、重疊房間一律取最小面積 | 入口依需求兩條件顯示；房間命中沿用既有選取順序 | 0–1；自動工具列也可見；重疊房間的命中順序會變。 |
| S23 `scStart/slPlanOK`、`sdContextInfo/sdSetDepth`、`sdOpenItem/sdSectionDepth/keypad/ppaste`、fileIn 的 change 回呼 | 實／待證：200 張、10～2,000,000 mm、新增深度七位與既有五位鍵盤分流與 32 MB 等另定政策 | 數值判斷依同一可計算範圍；數量／檔案上限先作產品取捨，取消時讀寫限制須一起改 | 0–3；接受範圍會變；不能只刪建立上限、卻讓讀檔仍丟第 201 張。 |
| S24 `pTraceMove` | 實／待證：每個手勢取樣都深複製舊暫態，測試要求 frozen input；實際呼叫後舊 stroke 立即被覆蓋 | 僅更新當前手勢暫態；保留已畫角點與可動尾端必要的複製 | 約 1；不變；不能把 Start、候選角與預覽尾端複製整批移除。 |
| S25 `thumb`、`mtThumb` | 用：範本小圖及 RC 連體；實：新舊小圖各自寫房間、RC、材料 SVG | 內建房間也沿用現有 mtThumb | 整檔 14–16，但刪的是 2.3.1 已有分支，後新增部分只約 0–1；內建預覽比例、線寬及細材料大小會變。 |

- **同類舊碼另記、不歸咎後新增：** `pbarAsk` 的整房間過期確認、一般房間 `pGestureEnd`、`pimgMake/pshareImg` 的整圖快取、`pstats/ptris/plabel/klistSync` 等 stringify 快取在 2.3.1 已有；可在各自變更點失效快取，但這會增加維護點，本報告不宣稱必然省行。`sCore/snapshot` 供保存／復原的 JSON 序列化本身不是「整份比對」問題。
- **例外處理界線：** S01／S02 對當次自行 stringify 產生的 pU 再以 try/catch 防 JSON.parse 失敗，可隨反推移除，減量已含入。外部 JSON、localStorage、剪貼簿、瀏覽器能力探測，以及 mtSection 對未知深層資料複製失敗的 catch 有實際來源，不建議刪。
- **不誤算的相似檢查：** `pMeasureEdges` 驗原直角輪廓、`pMeasureNormalize` 還接受非直角舊圖、`pMeasureValid` 驗求解後候選；用途不同。`sdSetItemDepth` stringify 只比五個深度設定欄位，屬局部比對，改逐欄比較淨減約 0 行。

## 二、測試盤點

- 分類順序固定為 **5 工具 → 4 重複 → 3 自加條件 → 2 鎖寫法 → 1 行為**；每個測試只算一次。迴圈產生的 `test()` 按實際參數展開；同一 `test()` 內跑多組資料仍只算一項。
- 第 2 類包含靠註解標記抽碼的 fixture、原碼／CSS 字串與內部呼叫斷言；只擷取函式後驗輸出，不因使用函式名就一律列第 2 類。第 3 類的需求來源限制同前述「實／待證」。
- **第 2 類不等於沒有行為斷言**：許多案例會驗資料結果，但同時綁住抽碼標記或寫法，應保留結果斷言並改寫；第 1 類也不等於整頁操作測試。
- 共 **28 檔、637 項、8,832 行**。檔名尾名 `X` 代表 `tests/test-gouzuo-mobile-X.cjs`；`本檔` 代表 `tests/test-gouzuo-mobile.cjs`。

| 檔名尾名 | 行數 | 1 行為 | 2 鎖寫法 | 3 自加條件 | 4 重複 | 5 工具 | 合計 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `本檔` | 81 | 2 | 5 | 0 | 0 | 0 | 7 |
| `benchmark` | 329 | 0 | 0 | 0 | 0 | 13 | 13 |
| `board-stock` | 309 | 0 | 21 | 5 | 0 | 0 | 26 |
| `clear` | 289 | 11 | 0 | 0 | 0 | 0 | 11 |
| `continue-geometry` | 287 | 0 | 30 | 0 | 0 | 0 | 30 |
| `dimension-layout` | 342 | 0 | 15 | 0 | 0 | 0 | 15 |
| `global-tools` | 461 | 13 | 16 | 1 | 0 | 0 | 30 |
| `material-depth` | 234 | 0 | 36 | 2 | 0 | 0 | 38 |
| `material-depth-persistence` | 283 | 0 | 19 | 1 | 0 | 0 | 20 |
| `material-depth-ui` | 358 | 0 | 25 | 2 | 0 | 0 | 27 |
| `measure-guard` | 408 | 0 | 26 | 4 | 0 | 0 | 30 |
| `outline-dimensions` | 338 | 0 | 21 | 5 | 0 | 0 | 26 |
| `outline-flow` | 862 | 0 | 37 | 9 | 0 | 0 | 46 |
| `outline-stroke` | 245 | 24 | 0 | 2 | 0 | 0 | 26 |
| `placement-sheet` | 31 | 0 | 1 | 0 | 0 | 0 | 1 |
| `section-edits` | 296 | 0 | 23 | 1 | 0 | 0 | 24 |
| `section-entry` | 300 | 0 | 12 | 3 | 0 | 0 | 15 |
| `section-geometry` | 180 | 0 | 23 | 2 | 0 | 0 | 25 |
| `section-persistence` | 277 | 0 | 22 | 1 | 0 | 0 | 23 |
| `section-ui` | 269 | 9 | 6 | 0 | 1 | 0 | 16 |
| `templates-io` | 285 | 0 | 16 | 5 | 0 | 0 | 21 |
| `templates-scene` | 405 | 0 | 13 | 1 | 3 | 0 | 17 |
| `templates-store` | 283 | 0 | 15 | 4 | 0 | 0 | 19 |
| `templates-ui` | 272 | 0 | 11 | 2 | 0 | 0 | 13 |
| `wall-dim-flow` | 601 | 0 | 46 | 0 | 0 | 0 | 46 |
| `wall-dim-layout` | 218 | 0 | 44 | 0 | 0 | 0 | 44 |
| `wall-guidance` | 397 | 0 | 18 | 0 | 0 | 0 | 18 |
| `wall-resize` | 192 | 0 | 10 | 0 | 0 | 0 | 10 |
| **合計** | **8,832** | **59** | **511** | **50** | **4** | **13** | **637** |

- 下列逐項名冊完整列出 **565 項**第 2／3／4 類；同列數個名稱各自採相同建議。`placement-sheet` 的唯一案例由 `test-gouzuo-text-transfer.cjs` 讀取**完整版**，不是此手機 HTML；該檔匯入有 `require.main === module` 保護，沒有額外重複註冊其測試。

### 第 2、3、4 類逐項名冊

| 檔案・類別・建議 | 完整測試名稱／自加條件 |
| --- | --- |
| continue-geometry · 2 · 改寫成行為測試 | `continuing at the original start preserves world walls, openings, hinges and slide direction: normal straight`<br>`stopping without drawing keeps saved data and undo/redo unchanged: normal straight`<br>`continuing at the original start preserves world walls, openings, hinges and slide direction: normal diagonal straight`<br>`stopping without drawing keeps saved data and undo/redo unchanged: normal diagonal straight` |
| continue-geometry · 2 · 改寫成行為測試 | `continuing at the original start preserves world walls, openings, hinges and slide direction: normal clockwise multi-segment`<br>`stopping without drawing keeps saved data and undo/redo unchanged: normal clockwise multi-segment`<br>`continuing at the original start preserves world walls, openings, hinges and slide direction: normal anticlockwise multi-segment`<br>`stopping without drawing keeps saved data and undo/redo unchanged: normal anticlockwise multi-segment` |
| continue-geometry · 2 · 改寫成行為測試 | `continuing at the original start preserves world walls, openings, hinges and slide direction: partition c straight`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition c straight`<br>`continuing at the original start preserves world walls, openings, hinges and slide direction: partition c multi-segment`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition c multi-segment` |
| continue-geometry · 2 · 改寫成行為測試 | `continuing at the original start preserves world walls, openings, hinges and slide direction: partition l straight`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition l straight`<br>`continuing at the original start preserves world walls, openings, hinges and slide direction: partition l multi-segment`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition l multi-segment` |
| continue-geometry · 2 · 改寫成行為測試 | `continuing at the original start preserves world walls, openings, hinges and slide direction: partition r straight`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition r straight`<br>`continuing at the original start preserves world walls, openings, hinges and slide direction: partition r multi-segment`<br>`stopping without drawing keeps saved data and undo/redo unchanged: partition r multi-segment` |
| continue-geometry · 2 · 改寫成行為測試 | `continuing from the existing tail is a no-op until a wall is entered`<br>`one continued segment is one undo step; undo/redo restore construction and the chosen starting endpoint: normal`<br>`one continued segment is one undo step; undo/redo restore construction and the chosen starting endpoint: center partition`<br>`original-start continuation reuses the preceding side length and projects previews from that endpoint` |
| continue-geometry · 2 · 改寫成行為測試 | `original-start continuation keeps diagonal two-step drawing at the chosen endpoint`<br>`back at the original start removes that endpoint segment and undo restores the exact room`<br>`back after a new segment restores the chosen start without undoing any previous wall`<br>`closing from the original start preserves old wall widths and door geometry with one undo step` |
| continue-geometry · 2 · 改寫成行為測試 | `original-start closure mismatch applies the correction to the logical last wall and keeps valid edge indices`<br>`continuing at an offscreen original start brings that pen and adjacent segment above the keypad` |
| measure-guard · 2 · 改寫成行為測試 | `measurement undo reuses consecutive history steps, selects each reverted wall and refits it`<br>`keypad undo and the existing redo share exactly the same history`<br>`undoing a correction restores its previous measured value without making it unknown`<br>`re-entering an unchanged value adds no history and undo still finds the last real dimension` |
| measure-guard · 2 · 改寫成行為測試 | `undo restores the calculated marker when confirming an automatic dimension changed no geometry`<br>`loading measured dimensions does not manufacture undo history`<br>`measurement undo restores a linked section after its width and anchor followed the room`<br>`a first dimension under 100 mm waits for confirmation and retype changes nothing` |
| measure-guard · 2 · 改寫成行為測試 | `the first dimension 100 mm has no sketch-scale warning`<br>`the first dimension 30000 mm has no sketch-scale warning`<br>`the 200 mm ratio boundary waits for confirmation`<br>`the 5000 mm ratio boundary waits for confirmation` |
| measure-guard · 2 · 改寫成行為測試 | `a 201 mm dimension inside the ratio limits applies immediately`<br>`a 4999 mm dimension inside the ratio limits applies immediately`<br>`scaled sketch comparison uses measured reference lengths for 400 mm`<br>`scaled sketch comparison uses measured reference lengths for 10000 mm` |
| measure-guard · 2 · 改寫成行為測試 | `sketch scaling and measurement undo stay with the selected room despite matching edge directions elsewhere`<br>`a measured wall can be corrected below 100 mm only after explicit confirmation`<br>`confirmation preserves the pending prev navigation intent`<br>`confirmation preserves the pending select navigation intent` |
| measure-guard · 2 · 改寫成行為測試 | `confirmation preserves the pending done navigation intent`<br>`retype while stopping stays on the original wall with the keypad open`<br>`confirmed suspicious input still uses the existing dimension-mismatch workflow`<br>`stop after a confirmed suspicious mismatch exits without asking again or changing history` |
| measure-guard · 2 · 改寫成行為測試 | `confirming an entry twice cannot duplicate its transaction or navigation`<br>`undo cancels a pending warning so its stale confirm action cannot reapply the entry` |
| outline-dimensions · 2 · 改寫成行為測試 | `legacy rooms without dimension metadata stay legacy, while a new outline starts entirely unmeasured`<br>`a rectangle uses its first horizontal and vertical measurements and derives the final two walls`<br>`opposite walls can be filled first; two same-axis unknowns do not dead-end and the last one derives`<br>`L-shaped measurements keep every previous exact length and preserve the unmeasured notch visibly` |
| outline-dimensions · 2 · 改寫成行為測試 | `a shallow U shape remains simple and recognisable while dimensions are entered`<br>`measuring a calculated wall differently reports the signed gap without changing prior dimensions`<br>`confirming a calculated length removes only that calculated label`<br>`explicitly correcting one measured wall recomputes derived walls and preserves all other measured values` |
| outline-dimensions · 2 · 改寫成行為測試 | `a fully measured opposite wall prevents silent correction and returns the mismatch instead`<br>`incompatible opposite input is reported even when the other axis still has two unknowns`<br>`dimensions that would reverse or erase a remaining L-shaped wall are rejected unchanged`<br>`both winding directions and different starting corners preserve entered dimensions` |
| outline-dimensions · 2 · 改寫成行為測試 | `nonsequential wall selections finish L and U shapes without changing earlier measurements`<br>`metadata sanitation rejects malformed values and invalid calculated-edge indexes without altering geometry`<br>`a file edited by an older version retains geometry and downgrades stale dimensions to unknown`<br>`partial dimensions survive JSON round-trip in the v1 plan without inventing measurements` |
| outline-dimensions · 2 · 改寫成行為測試 | `invalid numeric input and nonorthogonal outlines cannot enter the solver`<br>`measuring a short recess before a longer wall accepts feasible dimensions without imposing sketch coordinate order`<br>`valid short-recess measurements work in either winding, rotated axes, different starting corners and fill orders`<br>`feasible ten-wall measurements retain their exact values when approximate recess heights change order` |
| outline-dimensions · 2 · 改寫成行為測試 | `valid measurements near either coordinate boundary move unknown corners inside the allowed range` |
| outline-flow · 2 · 改寫成行為測試 | `outline strokes autosave and undo corners without entering the room undo history`<br>`stopping and reloading an unfinished outline preserves its tail and local corner undo`<br>`a completed outline is exactly one undo step and redo restores the unmeasured polygon`<br>`invalid or crossing contours retain the draft and add no room or undo step` |
| outline-flow · 2 · 改寫成行為測試 | `the close-outline command adds right-angle connectors then opens measurement`<br>`measurement uses only digit and navigation keys, keeping unknown walls out of totals`<br>`typing alone changes no geometry or history, next commits a wall and updates the selected edge`<br>`sequential rectangle measurements preserve entered lengths and calculate the final two walls` |
| outline-flow · 2 · 改寫成行為測試 | `direct wall selection commits the current entry and preserves all previous measured walls`<br>`stop saves the current valid entry and reloading resumes at the next unmeasured wall`<br>`measurement undo and redo restore exact constraints and invalidate the area cache`<br>`a conflicting measured value on a calculated wall enters mismatch without mutating the room` |
| outline-flow · 2 · 改寫成行為測試 | `legacy plans load without measurement flags and still contribute their original area`<br>`malformed draft data is discarded without losing valid legacy rooms`<br>`one finger draws on an empty canvas and pointer cancellation creates no draft or history`<br>`a second finger switches an in-flight stroke to pan/zoom without adding a wall` |
| outline-flow · 2 · 改寫成行為測試 | `tapping a saved unfinished room reopens the measurement keypad`<br>`a complete finger stroke closes automatically and adds exactly one unmeasured room`<br>`physical Enter advances measurement and Escape saves before closing the numeric-only keypad`<br>`a tap on a different wall selects it while the measurement keypad is already open` |
| outline-flow · 2 · 改寫成行為測試 | `completing dimensions invalidates area cache even when no vertex coordinates change`<br>`accepting the right-angle value fills an as-yet-unmeasured but already constrained wall`<br>`remeasuring a completed room rejects a shrink that would overlap existing doors`<br>`continuing after zooming out preserves existing short screen-space corners` |
| outline-flow · 2 · 改寫成行為測試 | `explicit closing after zooming out keeps the saved contour corners`<br>`a tap on the outline tail after undo neither auto-closes nor discards redo`<br>`undo during a live stroke removes one segment and releasing the finger cannot restore it`<br>`ordinary edits keep valid measured metadata and drop it when the geometry no longer matches` |
| outline-flow · 2 · 改寫成行為測試 | `a low mismatch bar in narrow portrait collapses the keypad until the wall is re-entered`<br>`accepting the calculated mismatch restores all measurement keys without a no-op undo`<br>`landscape keeps the measurement keys visible and rotation releases portrait collapse`<br>`undo closes a collapsed measurement pad without changing legacy numeric pad sizing` |
| outline-flow · 2 · 改寫成行為測試 | `a short recess can be measured first and followed by a longer wall through the real keypad controller`<br>`stop discards only an invalid current measurement while retaining saved geometry and undo steps`<br>`stop exits a measurement mismatch without accepting the conflicting value or adding history`<br>`section placement on a legacy room numbered zero blocks drawing and quiet reset cancels only the transient prompt` |
| outline-flow · 2 · 改寫成行為測試 | `undo and redo cancel pending section placement without retaining an obsolete room reference` |
| wall-dim-flow · 2 · 改寫成行為測試 | `wall dimensions fit 390x700 empty with ten walls and three sub-300mm segments`<br>`wall dimensions fit 390x700 mixed with ten walls and three sub-300mm segments`<br>`wall dimensions fit 390x700 auto with ten walls and three sub-300mm segments`<br>`wall dimensions fit 320x568 empty with ten walls and three sub-300mm segments` |
| wall-dim-flow · 2 · 改寫成行為測試 | `wall dimensions fit 320x568 mixed with ten walls and three sub-300mm segments`<br>`wall dimensions fit 320x568 auto with ten walls and three sub-300mm segments`<br>`wall dimensions fit 844x390 empty with ten walls and three sub-300mm segments`<br>`wall dimensions fit 844x390 mixed with ten walls and three sub-300mm segments` |
| wall-dim-flow · 2 · 改寫成行為測試 | `wall dimensions fit 844x390 auto with ten walls and three sub-300mm segments`<br>`rendered dimension lines and numbers select the same correct measurement wall`<br>`unknown, filled and calculated dimensions retain separate visual states`<br>`a synthetic click after a redraw does not select a dimension without its pointerdown` |
| wall-dim-flow · 2 · 改寫成行為測試 | `unselected rooms keep simplified labels and have no interactive dimension overlay`<br>`selected openings retain the existing three-part yellow labels and height`<br>`a near-orthogonal wall keeps its skew amount and the diagonal overlay survives`<br>`screen fitting does not affect shared image dimension output` |
| wall-dim-flow · 2 · 改寫成行為測試 | `closing the keypad keeps all selected room dimensions inside the ordinary plan view`<br>`revealing a selected room includes dimension ticks, leaders and touch areas`<br>`mismatch fitting stays above the action bar and rotation keeps dimensions outside the side keypad`<br>`physical taps on all dimension midpoints and numbers select their own wall at 390x700 empty` |
| wall-dim-flow · 2 · 改寫成行為測試 | `physical taps on all dimension midpoints and numbers select their own wall at 390x700 mixed`<br>`physical taps on all dimension midpoints and numbers select their own wall at 320x568 auto`<br>`F1 every visible number point selects its own wall at 390x700 empty`<br>`F1 every visible number point selects its own wall at 390x700 mixed` |
| wall-dim-flow · 2 · 改寫成行為測試 | `F1 every visible number point selects its own wall at 390x700 auto`<br>`F1 every visible number point selects its own wall at 320x568 empty`<br>`F1 every visible number point selects its own wall at 320x568 mixed`<br>`F1 every visible number point selects its own wall at 320x568 auto` |
| wall-dim-flow · 2 · 改寫成行為測試 | `F1 every visible number point selects its own wall at 844x390 empty`<br>`F1 every visible number point selects its own wall at 844x390 mixed`<br>`F1 every visible number point selects its own wall at 844x390 auto`<br>`F4 rendered short-wall leaders avoid every other number at 390x700 empty` |
| wall-dim-flow · 2 · 改寫成行為測試 | `F4 rendered short-wall leaders avoid every other number at 390x700 mixed`<br>`F4 rendered short-wall leaders avoid every other number at 390x700 auto`<br>`F4 rendered short-wall leaders avoid every other number at 320x568 empty`<br>`F4 rendered short-wall leaders avoid every other number at 320x568 mixed` |
| wall-dim-flow · 2 · 改寫成行為測試 | `F4 rendered short-wall leaders avoid every other number at 320x568 auto`<br>`F4 rendered short-wall leaders avoid every other number at 844x390 empty`<br>`F4 rendered short-wall leaders avoid every other number at 844x390 mixed`<br>`F4 rendered short-wall leaders avoid every other number at 844x390 auto` |
| wall-dim-flow · 2 · 改寫成行為測試 | `F4 legacy skew review keeps short-wall leaders clear after a modest manual zoom`<br>`dimension targets keep drag-to-pan and two-finger pinch delegation without changing history`<br>`measured Rubik glyph widths keep the ten-wall room readable at 390x700`<br>`measured Rubik glyph widths keep the ten-wall room readable at 320x568` |
| wall-dim-flow · 2 · 改寫成行為測試 | `measured Rubik glyph widths keep the ten-wall room readable at 844x390`<br>`numeric font loading remeasures and refits the active measurement room without changing saved state` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall notch, 390 x 700, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 390 x 700, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 390 x 700, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 320 x 568, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall notch, 320 x 568, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 320 x 568, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 844 x 390, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall notch, 844 x 390, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall notch, 844 x 390, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 390 x 700, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 390 x 700, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 390 x 700, known: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall stairs, 320 x 568, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 320 x 568, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 320 x 568, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 844 x 390, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall stairs, 844 x 390, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall stairs, 844 x 390, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 390 x 700, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 390 x 700, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall shortTop, 390 x 700, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 320 x 568, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 320 x 568, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 320 x 568, known: numbers and lines stay attached, readable and inside the keyboard-free canvas` |
| wall-dim-layout · 2 · 改寫成行為測試 | `ten-wall shortTop, 844 x 390, unknown: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 844 x 390, mixed: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`ten-wall shortTop, 844 x 390, known: numbers and lines stay attached, readable and inside the keyboard-free canvas`<br>`clockwise and counter-clockwise outlines both place dimension baselines outside` |
| wall-dim-layout · 2 · 改寫成行為測試 | `a narrow concave notch moves its outside labels beyond the actual room floor, not into another part of the same room`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 390 x 700 unknown`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 390 x 700 mixed`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 390 x 700 known` |
| wall-dim-layout · 2 · 改寫成行為測試 | `F4 neighbouring short-wall leader routes stay clear of numbers at 320 x 568 unknown`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 320 x 568 mixed`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 320 x 568 known`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 844 x 390 unknown` |
| wall-dim-layout · 2 · 改寫成行為測試 | `F4 neighbouring short-wall leader routes stay clear of numbers at 844 x 390 mixed`<br>`F4 neighbouring short-wall leader routes stay clear of numbers at 844 x 390 known`<br>`only an adjacent room or a viewport edge allows a dimension to switch inside`<br>`door/window text obstacles push a wall label out along its own normal, never to the other side` |
| wall-dim-layout · 2 · 改寫成行為測試 | `diagonal labels keep readable wall rotation and their skew/measurement metadata`<br>`layout is deterministic and cannot mutate room, view, saved measurements or undo inputs`<br>`pan and autofit translation cannot reorder equal short walls or change their dimension layers`<br>`no walls has no geometry and no misleading infinite autofit bounds` |
| wall-guidance · 2 · 改寫成行為測試 | `wall keypad keeps the established key order and all eight direction buttons operable`<br>`wall keypad retains previous-previous length reuse and the 350 ms duplicate guard`<br>`wall keypad still closes a rectangle in one step and undo/redo retain their step counts`<br>`back and stop retain existing draft and history behavior` |
| wall-guidance · 2 · 改寫成行為測試 | `skew remains a two-input operation that creates exactly one undo step`<br>`partition mode keeps centered-wall geometry and finishes without closing a room`<br>`first-wall guidance labels the pen and clearly states the two input steps`<br>`all empty direction buttons stay clickable, show the existing shake and create no history` |
| wall-guidance · 2 · 改寫成行為測試 | `direction appearance follows typed length, backspace and inherited length without disabling keys`<br>`preview rays begin at the pen, have the entered length and leave persistent state untouched`<br>`preview omits both parallel directions but explicit same-direction extension still works`<br>`a diagonal previous wall leaves all four orthogonal preview choices` |
| wall-guidance · 2 · 改寫成行為測試 | `typing and deleting repaint preview geometry on the next frame; closing clears every pen overlay`<br>`skew guidance preserves the base ray, requires a fresh offset and removes previews on cancellation`<br>`skew does not inherit an older wall length even when ordinary mode can reuse it`<br>`preview-only edits preserve an existing redo branch and do not write the plan` |
| wall-guidance · 2 · 改寫成行為測試 | `partition guidance keeps centerline instructions and the same preview availability`<br>`the empty card leads with drawing the outline and retains rectangle and numeric alternatives` |
| wall-resize · 2 · 改寫成行為測試 | `F04: moving end A cannot shrink two 900 mm doors into a 200 mm overlap`<br>`F04: moving end B cannot shrink two 900 mm doors into a 200 mm overlap`<br>`F04: changing an empty wall also validates doors and windows on the opposite wall`<br>`F04: lengthening a diagonal wall validates openings on the adjacent wall it shortens` |
| wall-resize · 2 · 改寫成行為測試 | `F04: a legal 2400 mm wall preserves both openings and their reference corners`<br>`F04: a legal 2500 mm wall preserves both openings and their reference corners`<br>`F04: a single door referenced from end 0 may move back to fit without shrinking`<br>`F04: a single door referenced from end 1 may move back to fit without shrinking` |
| wall-resize · 2 · 改寫成行為測試 | `F04: an unchanged legacy overlap on another wall does not block a legal wall edit`<br>`F04: shortening a wall cannot delete a small opening accepted by the shipped file reader` |
| measure-guard · 3 · 刪除 | `measurement undo is disabled before an entered dimension and cannot remove the outline`<br>鍵盤復原只退手填尺寸，禁止退回建房；實作自加，原需求來源待證。 |
| measure-guard · 3 · 刪除 | `measurement undo does not skip or remove an unrelated top history step`<br>只准撤回能從頂端快照反推為純量測的紀錄；實作自加，原需求來源待證。 |
| measure-guard · 3 · 刪除 | `section material, height or axis changes cannot be undone as only a wall measurement`<br>以比對剖面資料判斷鍵盤復原是否可用；實作自加，原需求來源待證。 |
| measure-guard · 3 · 刪除 | `door offsets following a measured wall are reversible but door identity and width changes are not`<br>門位可隨量測退回，門身分或寬度不同則禁用鍵盤復原；實作自加，原需求來源待證。 |
| outline-dimensions · 3 · 改寫成行為測試 | `an interrupted geometry search reports an unresolved placement instead of claiming the dimensions are wrong`<br>自行增加搜尋次數上限及limited分支，測試替換solver只驗此分支；改驗實際輪廓輸入與結果，原需求來源待證。 |
| outline-dimensions · 3 · 刪除 | `an older edit that makes an unfinished room nonorthogonal retains matching measurements and requires review`<br>非直角舊檔另進review模式；實作自加，原需求來源待證。 |
| outline-dimensions · 3 · 刪除 | `explicit review state stays pending even when all lengths match or the room becomes orthogonal again`<br>數值已相符仍須顯式核對才能取消review；實作自加，原需求來源待證。 |
| outline-dimensions · 3 · 刪除 | `an older deleted corner retains unfinished measurements on a valid triangular room`<br>舊檔刪角後強制附加review；實作自加，原需求來源待證。 |
| outline-dimensions · 3 · 刪除 | `a room awaiting explicit review cannot enter the orthogonal measurement solver`<br>review旗標禁止進原填尺寸流程；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `an old nonorthogonal partial plan stays outside area totals and retains review metadata through storage`<br>新增review狀態須存檔並排除坪數；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `opening an old nonorthogonal partial room shows a review sheet rather than the orthogonal measurement keypad`<br>舊檔強制轉到新增核對面板；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `a review room can use the existing wall editor while remaining unverified and excluded from totals`<br>牆長可改但review未確認前一律不計坪數；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `ordinary edits cannot silently clear review even when every previous measurement was populated`<br>量測齊全仍不得自動清除review；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `an unfinished measurement becomes pending review after a normal nonorthogonal edit`<br>一般非直角編輯另進review模式；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `a triangular unfinished old plan remains reviewable and does not contribute area`<br>三角舊檔須走review且排除坪數；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `explicit review confirmation changes only verification state and adds exactly one reversible step`<br>新增核對確認操作自身占一筆復原；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `review confirmation is harmless after its room was removed or already confirmed`<br>防備新增review確認的過期回呼；實作自加，原需求來源待證。 |
| outline-flow · 3 · 刪除 | `review confirmation cannot accept a self-intersecting room or bypass the geometry gate`<br>新增review確認另走幾何有效性入口；實作自加，原需求來源待證。 |
| outline-stroke · 3 · 刪除 | `all recognition helpers preserve frozen input and previous transient states`<br>所有辨識helper必須immutable處理凍結物件；實作自加，未直接驗取消或復原結果，原需求來源待證。 |
| outline-stroke · 3 · 刪除 | `pixel thresholds do not depend on world scale or camera origin`<br>自定CSS像素契約；測試只自行算座標與逆轉換，沒執行App相機路徑，原需求來源待證。 |

| 檔案・類別・建議 | 完整測試名稱／自加條件 |
|---|---|
| `test-gouzuo-mobile.cjs`・2・改寫成行為測試 | `手機介面的 release.json、版本常數與 meta 一致`<br>`手機介面選單可回完整版`<br>`手機介面是單檔應用：腳本可解析、不載入外部資源`<br>`底部固定工具列：復原、重做、三個視角鍵與工具盒` |
| `test-gouzuo-mobile.cjs`・2・改寫成行為測試 | `手機介面的設定鍵不與完整版共用` |
| `board-stock`・2・改寫成行為測試 | `F08: the real keypad retains an over-stock entry and rejects it without history or geometry changes`<br>`F08: each selected stock edge enforces its own limit after cropping`<br>`F08: a stock length that cannot fit the room is rejected rather than silently shortened`<br>`F08: ordinary thickness edits preserve stock selection and undo while unchanged thickness preserves redo` |
| `board-stock`・2・改寫成行為測試 | `F08: changing spec preserves a cropped draft value and never changes the board before confirmation`<br>`F08: confirming an unchanged cut preserves redo and does not add inferred metadata to old boards`<br>`F08: switching to smaller short-edge stock preserves an invalid draft for correction`<br>`F08: selecting a full stock edge then changing spec intentionally follows that edge, with one undo` |
| `board-stock`・2・改寫成行為測試 | `F08: a cropped explicit long edge stays long and swapEdge chooses the opposite original edge`<br>`F08: a rejected edge swap preserves spec, chosen edge, geometry and redo`<br>`F08: rotation preserves stock selection and cut length, including undo and redo`<br>`F08: both drag endpoints and orientations stop at the selected raw edge, including the 915 mm non-grid limit` |
| `board-stock`・2・改寫成行為測試 | `F08: drag snapping cannot cross stock limits and still respects room/material boundaries`<br>`F08: cancelling a drag restores geometry, optional stock metadata and both histories`<br>`F08: blocked legacy overlength drags keep the old drawing and discard their provisional undo`<br>`F08: a drag already at the stock limit is a no-op that preserves redo` |
| `board-stock`・2・改寫成行為測試 | `F08: repeating a board preserves selected stock edge and custom thickness in both orientations`<br>`F08: new clipped boards remember long-edge stock rather than guessing from a 915 mm cut`<br>`F08: old drafts retain overlength geometry, and an explicit valid recut is undoable`<br>`F08: old exact short edges remain short while ambiguous old crops retain the long-edge allowance` |
| `board-stock`・2・改寫成行為測試 | `F08: section serialization and draft loading retain optional stock metadata and legacy geometry` |
| `board-stock`・3・刪除 | `F08: confirmation callback and low-level setter cannot bypass stock or finite-value validation`；自加／未見原始需求佐證：繞過已驗證的鍵盤直接呼叫回呼與 setter，要求各層重複擋同一輸入；保留真正鍵盤輸入的拒絕案例。 |
| `board-stock`・3・改寫成行為測試 | `F08: the thickness keypad cannot bypass stock limits or turn thickness into the length axis`；自加／未見原始需求佐證：用長短軸大小辨識板長，因而禁止板厚達到板長；改驗指定厚度、方向與原板限制的使用者結果。 |
| `board-stock`・3・改寫成行為測試 | `F08: cuts at or below the thickness keep the original axis and the input open`；自加／未見原始需求佐證：為維持 max/min 推軸而禁止裁到板厚以下；改驗短裁後的指定方向與幾何。 |
| `board-stock`・3・改寫成行為測試 | `F08: dragging a custom thick board shorter cannot flip the existing length axis`；自加／未見原始需求佐證：拖曳長度必須大於板厚；改驗縮短後仍維持建立時的方向。 |
| `board-stock`・3・改寫成行為測試 | `F08: repeating cannot create a piece whose length is no longer greater than its thickness`；自加／未見原始需求佐證：再放一片也要求長度大於板厚；改驗可放空間、方向與不重疊。 |
| `dimension-layout`・2・改寫成行為測試 | `material depth marker is rendered without moving or replacing existing dimension controls`<br>`F06: CSS and planner agree on the true border-aware 44 px minimum touch target`<br>`F06: crowded measured text and touch boxes are separated at all four viewport corners`<br>`F06: long vertical labels can become horizontal while hard controls remain unobstructed` |
| `dimension-layout`・2・改寫成行為測試 | `F06: the original panel-length and 33 mm floor-gap labels no longer share text or touch area`<br>`F06: 1830 and 3000 mm horizontal panels retain four distinct readable/touchable labels`<br>`F06: 27 by 33 studs at every room corner keep dimensions and zero-distance labels separate`<br>`F06: vertical and newly rotated panels keep text and targets clear of their length handles` |
| `dimension-layout`・2・改寫成行為測試 | `F06: the adapter measures before writing and displaced labels get finite SVG leaders`<br>`F06: number-font loading schedules fresh section measurements even with no plan-text cache`<br>`F06: material dimension prefixes stay understandable after short labels change orientation`<br>`F07: tiny selected material keeps both positioning controls even when width/height require zooming` |
| `dimension-layout`・2・改寫成行為測試 | `F07: wall/floor/ceiling controls show zero explicitly and preserve their semantic axes`<br>`F07: zero-distance label clicks open the correct keypad and each move is one reversible edit`<br>`F07: a real 33 mm ceiling gap remains editable when the panel touches ceiling-mounted studwork` |
| `global-tools`・2・改寫成行為測試 | `F09: closing all tools restores callbacks for the same selected board`<br>`F08/F09: a shortened long stock edge keeps the correct switch action after closing global tools`<br>`F08/F09: a shortened short stock edge keeps the correct switch action after closing global tools`<br>`F09: material placement retains its selected neighbor and leaves the automatic action menu` |
| `global-tools`・2・改寫成行為測試 | `F09: view actions retain the selected object and work in landscape`<br>`manual tools expose one clear action outside the scrollable actions for every section selection`<br>`manual clear is available for every plan selection, including notes without rooms`<br>`the material picker and its direction rebuild do not inherit the manual clear footer` |
| `global-tools`・2・改寫成行為測試 | `narrow-screen page switching stays in the scrollable actions beside the fixed clear region`<br>`material depth: board selection keeps takeoff reachable in both tool menus`<br>`material depth: stud selection keeps takeoff reachable in both tool menus`<br>`material depth: rc selection keeps takeoff reachable in both tool menus` |
| `global-tools`・2・改寫成行為測試 | `material depth: line selection keeps takeoff reachable in both tool menus`<br>`material depth: empty selection keeps takeoff reachable in both tool menus`<br>`material depth: opening and cancelling the board drawer restores the same automatic actions`<br>`material depth: opening and cancelling the stud drawer restores the same automatic actions` |
| `global-tools`・3・改寫成行為測試 | `automatic material actions become manual tools in one toolbox tap and stay closed when dismissed`；自加／未見原始需求佐證：自動工具列先切到 manual，再按一次才收起，而且清空不得出現在自動列；改驗選取後自動展開、一次收起、換材料可再展開。 |
| `placement-sheet`・2・改寫成行為測試 | `reopening the material catalogue while choosing a position removes stale pins and retains the pending material`；目前 fixture 讀的是完整版 `public/apps/gouzuo/index.html`，不能當作手機版覆蓋；改驗手機版實際放置入口與結果。被 require 的 `test-gouzuo-text-transfer.cjs` 有 `require.main===module` 保護，不會重複註冊其測試。 |
| `section-edits`・2・改寫成行為測試 | `F01: rotating a 3000 mm panel in a 2800 mm room is rejected without changing its state or history`<br>`F01: a tall panel cannot rotate through the room side walls`<br>`F01: a legal rotation retains right/top anchors and is one undoable edit`<br>`F01: a legal-size rotation still rejects a new material collision` |
| `section-edits`・2・改寫成行為測試 | `F02: reducing room width cannot silently cut an existing full panel`<br>`F02: reducing room width cannot clamp separate materials into the same position`<br>`F02: room changes cannot clamp completion-line endpoints`<br>`F02: valid width changes move the right-wall assembly without cutting or moving free material/lines` |
| `section-edits`・2・改寫成行為測試 | `F02: valid height changes move the ceiling assembly with all material dimensions preserved`<br>`F02: moving a wall-attached item cannot introduce overlap with a free item or RC block`<br>`F02: a ceiling change cannot move attached material through a free one`<br>`F02: an unrelated legal resize remains possible for an unchanged pre-existing overlap` |
| `section-edits`・2・改寫成行為測試 | `F02: invalid room dimensions and axes are refused instead of clamped or accepted`<br>`F02: unchanged room dimensions do not clear redo or add an undo`<br>`F03: the keypad rejects 5000 mm beyond the wall and keeps the same edit available for correction`<br>`F03: growing or shortening a segment checks every following point, not only its own endpoint` |
| `section-edits`・2・改寫成行為測試 | `F03: valid horizontal and vertical changes translate the whole tail and create one undo`<br>`F03: diagonal resizing preserves its direction, exact target length and downstream geometry`<br>`F03: a segment may end exactly on the room boundary without clipping its tail`<br>`F02/F03: floating-point residue from a valid diagonal endpoint does not block a later room resize` |
| `section-edits`・2・改寫成行為測試 | `F03: zero, negative and nonfinite lengths cannot damage the line or either history`<br>`F03: a zero-length source segment stays finite and unchanged`<br>`F03: confirming the displayed unchanged length preserves geometry and redo, including diagonal rounding` |
| `section-edits`・3・刪除 | `F03: the confirmation callback also rejects invalid edits instead of relying only on keypad validation`；自加／未見原始需求佐證：直接繞過鍵盤驗證呼叫 onOK，要求重做 segTry；保留真正數字輸入、越界提示與不改資料案例。 |
| `section-entry`・2・改寫成行為測試 | `unselected plan toolbox exposes section next to partition without modifying the plan`<br>`an unavailable section entry stays visible and explains what must be completed when tapped`<br>`unavailable-room guidance takes precedence over detached-section capacity`<br>`global placement enters the existing prompt and creates the section in the room actually tapped` |
| `section-entry`・2・改寫成行為測試 | `outside taps leave generic placement active and a later valid tap creates exactly one section`<br>`room picking respects the actual concave interior and excludes unfinished rooms`<br>`global placement keeps the current vertical cut direction and converts the viewport tap`<br>`cancel and Escape abandon generic placement without creating fields or history` |
| `section-entry`・2・改寫成行為測試 | `selected-room entry remains fixed to that room and keeps the existing actions`<br>`unlinked section toolbox switches page and starts the same flow without touching its drawing`<br>`a note inside a room forwards the placement touch to the canvas without moving the note`<br>`the placement visibility state follows prompt cancel, Escape, success and returning from another page` |
| `section-entry`・3・改寫成行為測試 | `nested room taps choose the smaller usable room regardless of array or winding order`；自加：重疊房間必須選最小面積；這次需求只指定點哪間就在哪間建立，未指定疊房優先序；刪最小面積斷言，改驗明確點選房間結果。 |
| `section-entry`・3・改寫成行為測試 | `section bridge is limited to manual tools for an unlinked drawing with usable rooms`；自加：入口只在 manual 選單；需求只要求未連平面且有可用房間。刪 manual 限制斷言，保留未連結及可用房間條件的行為驗證。 |
| `section-entry`・3・改寫成行為測試 | `section capacity protection still applies to both global and selected-room entry`；自加／未見原始需求佐證：最多 200 張剖面；改驗兩入口建立、取消、復原結果，不鎖自訂數量上限。 |
| `section-geometry`・2・改寫成行為測試 | `rectangle h: inner-wall intersections, RW, and farthest default depth`<br>`rectangle v: inner-wall intersections, RW, and farthest default depth`<br>`L-shaped room h: default depth uses farthest wall within the entire cut span`<br>`L-shaped room v: default depth uses farthest wall within the entire cut span` |
| `section-geometry`・2・改寫成行為測試 | `L-shaped lower leg cuts only the local room span, and flipping reaches the opposite farthest wall`<br>`flip h: section-left and section-right swap, and plan mapping follows the viewer`<br>`flip v: section-left and section-right swap, and plan mapping follows the viewer`<br>`looking down means the plan right endpoint is the section left wall; looking right means plan top is left` |
| `section-geometry`・2・改寫成行為測試 | `a concave U does not draw the section across empty space between separate line intervals`<br>`a line exactly level with the L notch stops where it touches the notch wall`<br>`farthest depth clips diagonal walls to the cut width, instead of using whole-room bounds`<br>`line movement changes only its perpendicular coordinate while within the same room span` |
| `section-geometry`・2・改寫成行為測試 | `moving a cut past a concave notch attaches to the nearest valid interval without crossing empty space`<br>`position dimension references the nearest wall behind the viewer at the saved anchor`<br>`L-shaped h offset keeps its reference wall when crossing the concave corner`<br>`L-shaped v offset keeps its reference wall when crossing the concave corner` |
| `section-geometry`・2・改寫成行為測試 | `room resize updates RW and default depth; proportional anchor stays within the edited room`<br>`room translation moves the section and its position dimension without changing width or depth`<br>`room shrink caps custom depth while preserving material and unknown section fields`<br>`an older section descriptor without roomBox can be reconciled without losing the line` |
| `section-geometry`・2・改寫成行為測試 | `create, drag, depth change and reconciliation are pure and do not append history or persisted drawing data`<br>`clockwise and anticlockwise room outlines produce identical cuts, depth and viewer mapping`<br>`outside taps, boundary taps, partitions, open rooms and invalid coordinates cannot create section lines` |
| `section-geometry`・3・改寫成行為測試 | `custom depth clamps to 10 mm and the current farthest wall, and reset removes the override`；自加／未見原始需求佐證：深度最少 10 mm；改驗使用者輸入、自訂／恢復預設與房間界限結果，刪自加下限斷言。 |
| `section-geometry`・3・改寫成行為測試 | `near-wall creation or dragging maintains at least 10 mm depth, and impossible thin rooms are rejected`；自加／未見原始需求佐證：靠牆要自移至至少 10 mm，薄房直接拒絕；改驗點位與移動後剖面結果，不保護未要求的偏移或拒絕。 |
| `section-ui`・2・改寫成行為測試 | `section offset/depth numbers stay distinct and connected at 390×638`<br>`section offset/depth numbers stay distinct and connected at 320×506`<br>`section offset/depth numbers stay distinct and connected at 778×390`<br>`L-shaped h offset label keeps the entered wall reference after passing a notch` |
| `section-ui`・2・改寫成行為測試 | `L-shaped v offset label keeps the entered wall reference after passing a notch`<br>`section selection hides only its own central room information and selecting the room restores it` |
| `section-ui`・4・刪除 | `section line entry refuses unfinished, unmeasured and partition rooms`；重複 `section-entry` 的 `an unavailable section entry stays visible and explains what must be completed when tapped`：未圍好、未填完、隔間、待確認房間均已由可見停用入口及點擊提示驗證；刪直接呼叫資格 helper 的重複案例。 |

| `material-depth`・2・改寫成行為測試 | `rectangle h side 1: full depth follows the current viewing direction`<br>`rectangle h side -1: full depth follows the current viewing direction`<br>`rectangle v side 1: full depth follows the current viewing direction`<br>`rectangle v side -1: full depth follows the current viewing direction` |
| `material-depth`・2・改寫成行為測試 | `L shape gives different full lengths to materials at different section positions`<br>`a wide material across an L notch takes the longest first-wall length and explicitly reports variation`<br>`vertical L cuts map section-left to plan-top and use each position first wall`<br>`flipping a horizontal L cut looks toward the upper wall instead of reusing the former extrusion` |
| `material-depth`・2・改寫成行為測試 | `U shape v side 1: first wall stops before the void and does not reach the far leg`<br>`U shape v side -1: first wall stops before the void and does not reach the far leg`<br>`U shape h side 1: first wall stops before the void and does not reach the far leg`<br>`section depth caps every local first-wall result and removes irrelevant variation beyond the ending plane` |
| `material-depth`・2・改寫成行為測試 | `sloping walls use exact linear extremes rather than sample-only estimates`<br>`a narrow recess inside a wide piece is detected even when ordinary fixed sample points would miss it`<br>`materials flush to either section side have real depth, while overflow stays explicit and excluded from quantities`<br>`custom range preserves explicit start and end, using only their difference as material length` |
| `material-depth`・2・改寫成行為測試 | `custom range is validated against the chosen section depth without silently becoming a full-wall setting`<br>`later reduction of section depth reports an invalid old range and retains its original values`<br>`repeat range ending at 1000, size 100, every 300: 4 whole pieces fit`<br>`repeat range ending at 999, size 100, every 300: 3 whole pieces fit` |
| `material-depth`・2・改寫成行為測試 | `repeat range ending at 1000, size 1000, every 300: 1 whole pieces fit`<br>`repeat range ending at 999.9999999, size 100, every 300: 3 whole pieces fit`<br>`repeat range ending at 999.9999, size 100, every 300: 3 whole pieces fit`<br>`repeat range ending at 0.3, size 0.1, every 0.1: 3 whole pieces fit` |
| `material-depth`・2・改寫成行為測試 | `repeat start offset moves the first piece and count is based on the whole available interval`<br>`microscopic spacing cannot amplify a fixed millimetre tolerance into extra pieces`<br>`repeat settings reject invalid intervals, nonpositive sizes and impossible whole pieces without mutating input`<br>`default piece depth comes from the other current cross-section dimension` |
| `material-depth`・2・改寫成行為測試 | `same timber rotated flat or upright merges into one cross-section group with correct length variants`<br>`boards group by material and thickness while retaining individual piece dimensions`<br>`board area uses square metres and exactly 303 by 303 mm per cai`<br>`mixed known quantities total framing length and board area independently` |
| `material-depth`・2・改寫成行為測試 | `legacy unset depth preserves sections and counts, reports unknown lengths and excludes RC`<br>`entering a legacy section depth activates the same default full calculation`<br>`missing linked rooms produce a visible error instead of fabricating depth from an unrelated legacy value`<br>`all calculations accept frozen drawing data and leave defaults and explicit settings unchanged` |
| `material-depth`・3・改寫成行為測試 | `calculation input bounds match stored settings, including sub-micrometre oversize rejection`；實作自加／目前可見原需求未見，來源待證：自訂 2,000,000 mm 上限；改驗有效設定、用料結果及輸入拒絕，刪固定上限斷言。 |
| `material-depth`・3・改寫成行為測試 | `legacy depth outside the stored 10 to 2000000 mm range is not used for quantities`；實作自加／目前可見原需求未見，來源待證：深度固定限 10～2,000,000 mm；改驗使用者深度與計量結果，刪自訂界線斷言。 |
| `material-depth-ui`・2・改寫成行為測試 | `material depth drawer and its child keypad keep edits private until apply`<br>`applying custom depth records one undo and restores the original cross-section on undo/redo`<br>`invalid depth range stays open without committing and can be corrected in place`<br>`repeat drawer uses the other cross-section size and shows the computed full-piece count` |
| `material-depth-ui`・2・改寫成行為測試 | `returning to full depth removes the optional field and a second apply is a history no-op`<br>`unknown legacy depth is explicit and source setup returns to the uncommitted material draft`<br>`unchanged section depth input preserves automatic far-wall behavior even with fractional limits`<br>`unchanged plan depth input preserves automatic far-wall behavior even with fractional limits` |
| `material-depth-ui`・2・改寫成行為測試 | `material remains visible outside depth drawer and child keypad at 390×700`<br>`material remains visible outside depth drawer and child keypad at 320×700`<br>`material remains visible outside depth drawer and child keypad at 700×390`<br>`real camera clamp keeps corner timber visible as depth drawer changes height at 390×700` |
| `material-depth-ui`・2・改寫成行為測試 | `real camera clamp keeps corner timber visible as depth drawer changes height at 320×700`<br>`real camera clamp keeps corner timber visible as depth drawer changes height at 844×390`<br>`ordinary camera movement still clamps to room bounds after closing material depth`<br>`real camera fits a full-length board beside the repeat-depth drawer at 390×700` |
| `material-depth-ui`・2・改寫成行為測試 | `real camera fits a full-length board beside the repeat-depth drawer at 320×700`<br>`real camera fits a full-length board beside the repeat-depth drawer at 844×390`<br>`repeating a horizontal board preserves depth in independent new objects and one undo step`<br>`repeating a vertical board preserves depth in independent new objects and one undo step` |
| `material-depth-ui`・2・改寫成行為測試 | `repeating a stud preserves depth in independent new objects and one undo step`<br>`takeoff drawer is read-only, describes unknown depth and provides source setup`<br>`takeoff text carries actual board dimensions, timber totals, area conversion and varying-depth note`<br>`takeoff share success, cancellation and failure preserve the same generated text` |
| `material-depth-ui`・2・改寫成行為測試 | `clipboard fallback identifies takeoff without changing the legacy room-text subject` |
| `material-depth-ui`・3・改寫成行為測試 | `only new depth keypads accept seven digits; ordinary size keys retain the five-digit cap`；實作自加／目前可見原需求未見，來源待證：深度鍵盤七位、其他五位的分流；改驗可輸入、修正、套用尺寸，刪字數策略斷言。 |
| `material-depth-ui`・3・刪除 | `non-default depth markers are visible, non-interactive and absent from full/RC materials`；實作自加／目前可見原需求未見，來源待證：額外的「深」標記與互動限制；刪除該可選標記時一併刪測試，RC 不可改深度另有資料測試。 |
| `material-depth-persistence`・2・改寫成行為測試 | `legacy scenes remain depth-free in snapshots, linked state and serialized storage`<br>`manual depth is a single reversible change and removing it restores optional-field absence`<br>`manual-depth no-ops and invalid values preserve geometry, selection and redo`<br>`range setting is cloned, selected and independently undoable without changing cross-section geometry` |
| `material-depth-persistence`・2・改寫成行為測試 | `same item depth, full defaults and invalid edits do not consume redo or change selection`<br>`RC and missing materials reject depth edits without mutating the scene`<br>`the saved schema preserves valid finite ranges and repetition settings beyond current depth`<br>`malformed material depth is removed with a warning while the material itself remains intact` |
| `material-depth-persistence`・2・改寫成行為測試 | `invalid manual depth is dropped while old and valid scenes retain their original field shape`<br>`switching linked drawings retains legacy manual depth and saves item settings through plan history`<br>`replacing a shallow-copied item setting cannot change the original material`<br>`section clear preserves manual depth and restores material settings through undo and redo` |
| `material-depth-persistence`・2・改寫成行為測試 | `legacy tab synchronization updates manual depth while an active linked drawing stays untouched`<br>`remote plan sync preserves linked settings and leaves the legacy manual depth independent`<br>`real export/import roundtrip retains manual depth, material ranges and linked repetition settings`<br>`cancelled material drag retains depth settings and does not add a history step` |
| `material-depth-persistence`・2・改寫成行為測試 | `loading a foreign linked plan closes a real material draft before it can overwrite matching item IDs`<br>`foreign linked replacement silently closes a source-depth child keypad without reopening the old parent`<br>`linked undo and redo silently close child keyboards instead of reviving stale depth drafts` |
| `material-depth-persistence`・3・刪除 | `optional per-scene depth survives state snapshots without replacing linked cut depth`；實作自加／目前可見原需求未見，來源待證：連動剖面另外保留不參與計算的 section.depth；改成僅保留有效深度來源時刪此約束。 |
| `section-persistence`・2・改寫成行為測試 | `legacy gz-sec loads without adding linked fields or changing its geometry`<br>`linked edits save to plan while gz-sec and exported legacy remain unchanged`<br>`linked material edits and line edits share chronological undo and redo`<br>`switching between linked drawings cannot mix scenes or overwrite legacy undo history` |
| `section-persistence`・2・改寫成行為測試 | `cancelled linked material drag restores geometry and the previous redo stack`<br>`deleting a linked cut is reversible with all materials and dimensions intact`<br>`clearing the plan preserves linked drawings and its backup contains their materials`<br>`plan sync treats active linked edits, gestures and drawers as conflicts` |
| `section-persistence`・2・改寫成行為測試 | `loading a remote plan refreshes the active drawing without committing stale runtime back`<br>`legacy tab sync while linked updates only the unlinked drawing`<br>`importing linked drawings and legacy together retains the previous complete backup`<br>`linked validation preserves out-of-room materials and accepts narrow cuts while legacy bounds remain` |
| `section-persistence`・2・改寫成行為測試 | `linked save loading preserves positive cuts shorter than 10 mm without changing legacy validation`<br>`pagehide flush commits pending linked data to plan without replacing legacy storage`<br>`real create, move and depth commands each create one reversible transaction`<br>`setting the current section depth again keeps both history stacks and selection unchanged` |
| `section-persistence`・2・改寫成行為測試 | `resetting an already automatic depth is a no-op and preserves redo`<br>`real flip command mirrors all materials and finish lines and undo restores their coordinates`<br>`real delete command requires confirmation for a populated drawing and undo restores it`<br>`real clear flow detaches linked drawings, preserves their contents and restores links on undo` |
| `section-persistence`・2・改寫成行為測試 | `real export/import roundtrip carries every linked drawing and the independent legacy scene`<br>`cancelled section drag refreshes active RW before flush and reverses any intermediate save` |
| `section-persistence`・3・改寫成行為測試 | `central save reconciles room edits even without pdone, retaining overflow materials`；實作自加／目前可見原需求未見，來源待證：內部程式直接改房間、跳過 pdone 仍須由 psave 補救；改驗實際改房間尺寸後連動寬度及超界材料。 |
| `templates-io`・2・改寫成行為測試 | `project export carries complete versioned templates, material depth and finish lines without local revision`<br>`export without a template library keeps the old optional-field shape and explicit raw export stays byte-for-byte`<br>`unique template import backs up the previous library and both drawings before committing one merge`<br>`cancel at replacement or same-name choice changes neither library, drawings nor undo history` |
| `templates-io`・2・改寫成行為測試 | `old exports with no templates preserve the current library and still restore complete depth data`<br>`invalid or newer template bundles fail before replacement, backup or library writes`<br>`library quota failure leaves drawings, selection and histories intact after a complete backup`<br>`backup failure can cancel without mutations or continue without losing keep-both choice` |
| `templates-io`・2・改寫成行為測試 | `a concurrent same-name edit while waiting is shown again before any overwrite`<br>`a concurrent addition during backup is rechecked instead of using stale merge consent`<br>`template-only data is backed up even when both drawings are empty`<br>`restoring a backup merges its templates and leaves newer unrelated templates available` |
| `templates-io`・2・改寫成行為測試 | `an old backup without templates restores normally without touching the library`<br>`the save drawer exposes backup template count and its restore action includes the library`<br>`unreadable local template data blocks a partial export and a template-bearing import without discarding it`<br>`exported template libraries above the previous 4 MB cap can return through file and paste entrypoints` |
| `templates-io`・3・改寫成行為測試 | `overwrite same-name import preserves local identity and creation date while remapping all source references`；實作自加／目前可見原需求未見，來源待證：同名覆蓋須維持本機 ID 並重映射來源；改驗匯入場景及範本內容，移除來源關聯約束。 |
| `templates-io`・3・改寫成行為測試 | `keep-both import preserves the original and updates source references when imported IDs collide`；實作自加／目前可見原需求未見，來源待證：保留兩份時自動改 ID 及來源；保留資料不遺失驗證，移除來源更新的內部約束。 |
| `templates-io`・3・改寫成行為測試 | `unknown imported source references are detached instead of accidentally updating an unrelated local template`；實作自加／目前可見原需求未見，來源待證：未知來源 ID 必須脫鉤以保護更新來源捷徑；改驗舊檔與目前範本資料均正確。 |
| `templates-io`・3・改寫成行為測試 | `only-plan import still merges templates but retains the independent legacy drawing and its history`；實作自加／目前可見原需求未見，來源待證：選「只換平面」仍合併範本庫；改驗使用者選定匯入範圍的資料結果。 |
| `templates-io`・3・改寫成行為測試 | `file and paste reject more than 32 MB before parsing; Chinese text uses its UTF-8 byte size`；實作自加／目前可見原需求未見，來源待證：檔案／貼上固定 32 MB 上限；保留讀取失敗保全原圖與中文檔案匯入，刪自訂容量值斷言。 |
| `templates-scene`・2・改寫成行為測試 | `capture saves live materials, finish lines and depth independently of the source template`<br>`opening an unlinked template replaces the whole scene with one reversible history step`<br>`next material IDs remain unique after template open, undo and redo`<br>`linked-size adaptation moves direct and stud-adjacent right/top anchors using original coordinates` |
| `templates-scene`・2・改寫成行為測試 | `opening a linked template retains current width, height and section depth, and retains overflow`<br>`a new overlap caused by linked-size adaptation rejects before mutating scene or history`<br>`legacy section files without template fields still read without inventing an association`<br>`a template captured from a narrow linked section remains intact when opened and reloaded independently` |
| `templates-scene`・2・改寫成行為測試 | `the three built-in template scenes and their original two-argument previews stay unchanged`<br>`opening each built-in template still clears lines, keeps dimensions/depth and has one undo step`<br>`narrow standalone dimensions survive builtin source clearing, reload and undo/redo`<br>`saved-template previews use their own room aspect ratio and correctly locate materials and finish lines` |
| `templates-scene`・2・改寫成行為測試 | `saved-template preview bounds include overflow materials and finish lines instead of clamping them into the room` |
| `templates-scene`・3・刪除 | `source association follows linked/unlinked switching, scene serialization and history`；實作自加／目前可見原需求未見，來源待證：為「更新這個範本」追蹤來源 ID；移除來源捷徑時刪除此內部關聯約束。 |
| `templates-scene`・4・刪除 | `save availability includes RC-only and finish-lines-only scenes and excludes only an empty scene`；重複 `templates-ui` 的 `empty scenes disable save in the menu, all tools and library; RC-only and finish-only scenes can save`：空、RC、完成面三種可存判斷已覆蓋，後者還走按鈕到保存。 |
| `templates-scene`・4・刪除 | `template drawer refreshes external additions/deletions and safely displays Chinese or HTML-like names`；重複 `templates-ui` 的 `opening the template library again sees cross-tab additions and deletions above all three built-ins`、`template names stay escaped in input values, cards, duplicate prompts, and toast messages`、`empty scenes disable save in the menu, all tools and library; RC-only and finish-only scenes can save`：新增／刪除更新、轉義及空圖停用均已覆蓋。 |
| `templates-scene`・4・刪除 | `clicking an already-open template card reads fresh data and handles another tab deleting it`；重複 `templates-ui` 的 `card opening rereads current content and handles a template deleted by another tab without replacing the scene`：卡片讀最新資料、已刪卡片不換畫面及提示相同。 |
| `templates-store`・2・改寫成行為測試 | `saving clones materials, finish lines, dimensions, and both depth settings without source references`<br>`overwrite targets its exact ID and cannot silently replace another existing name or recreate a deleted entry`<br>`rename preserves the entire scene and creation time, rejects duplicate names, and is a no-op for the current name`<br>`delete undo preserves concurrent additions, resolving both ID and name collisions without overwriting` |
| `templates-store`・2・改寫成行為測試 | `two open tabs reread the latest library on every read, save, rename and delete`<br>`stale overwrite, rename and delete decisions cannot discard another tab’s newer edit`<br>`a final read catches a storage update between preparing and committing a change`<br>`quota and generic write failures are explicit and leave the previously stored library untouched` |
| `templates-store`・2・改寫成行為測試 | `unreadable, corrupt and unsupported stores are read-only instead of being replaced with an empty library`<br>`normalization rejects corrupt sections instead of silently dropping or repairing scene content`<br>`normalization validates library identities, dates, revision and name uniqueness`<br>`linked narrow widths, out-of-room materials, custom depths and finish-only templates remain lossless` |
| `templates-store`・2・改寫成行為測試 | `overwrite merge updates matching destination IDs atomically and retains unrelated entries`<br>`merge rereads concurrent additions, preserves imported dates and makes empty merges a no-op` |
| `templates-store`・3・改寫成行為測試 | `names normalize Unicode and whitespace, preserve Chinese and markup as data, and use unique default numbers`；實作自加／目前可見原需求未見，來源待證：名稱 NFC 正規化、預設名補缺號；保留中文名稱保存與安全顯示驗證，刪補號政策斷言。 |
| `templates-store`・3・改寫成行為測試 | `duplicate names require a decision; overwrite preserves identity and creation time, copy allocates identity`；實作自加／目前可見原需求未見，來源待證：同名三分支、自動括號續號、同毫秒時間戳也要加一；改驗命名與覆蓋後實際資料。 |
| `templates-store`・2・改寫成行為測試 | `delete and restore recover exact section data without drawing history and restore is idempotent`；保留避免重複範本的結果，改驗「另一分頁先匯回同筆，本頁再按刪除復原」；此為可達 UI 路徑，不列自加條件。 |
| `templates-store`・3・改寫成行為測試 | `merge preflight reports all name conflicts and never writes before the decision`；實作自加／目前可見原需求未見，來源待證：同名匯入預檢、一次列完衝突的決策結構；改驗匯入確認前後的資料與取消結果。 |
| `templates-store`・3・改寫成行為測試 | `copy merge suffixes names, repairs colliding IDs and returns the mapping for imported drawing origins`；實作自加／目前可見原需求未見，來源待證：自動續號及為更新來源建立 ID 對照；保留匯入資料完整、不覆蓋他項的行為驗證。 |
| `templates-ui`・2・改寫成行為測試 | `empty scenes disable save in the menu, all tools and library; RC-only and finish-only scenes can save`<br>`native name input supports Chinese IME without premature Enter submission and shows empty-name feedback`<br>`template names stay escaped in input values, cards, duplicate prompts, and toast messages`<br>`a concurrent edit while a duplicate prompt is open requires a fresh overwrite choice` |
| `templates-ui`・2・改寫成行為測試 | `failed saves leave the name dialog and source intact and visibly report quota errors`<br>`card opening rereads current content and handles a template deleted by another tab without replacing the scene`<br>`rename keeps entered names on conflict and prevents an old dialog from replacing another tab’s rename`<br>`delete toast restores only the library and never pops section or plan drawing history` |
| `templates-ui`・2・改寫成行為測試 | `a later drawing toast replaces a prior template undo callback and uses existing drawing undo`<br>`an old delete button cannot delete a template changed in another tab`<br>`opening the template library again sees cross-tab additions and deletions above all three built-ins` |
| `templates-ui`・3・改寫成行為測試 | `duplicate-save prompt can go back without writing, overwrite the selected version, or preserve both`；實作自加／目前可見原需求未見，來源待證：同名的返回、覆蓋、保留兩份三選項；簡化後驗命名、覆蓋、取消的實際結果。 |
| `templates-ui`・3・刪除 | `save associates the current scene with its template and update changes that exact source`；實作自加／目前可見原需求未見，來源待證：額外的「更新這個範本」選項及來源狀態；改由命名儲存時不再需要此測試。 |

## 三、功能覆蓋與重新整理缺口

- **有（模擬）**＝有實際事件／按鈕回呼到資料或畫面結果；仍是假 DOM／儲存環境。**部分＝完整操作缺口**：只驗命令、幾何、局部流程或把後段換成替身。**無＝操作到結果缺口**。637 項中沒有載入完整手機 HTML 的真瀏覽器互動／重整測試。
- 下列名稱均可在對應測試檔直接搜尋；測試屬第 2 類仍可能有局部行為覆蓋，兩項判斷不混為一談。

| 頁面・功能 | 操作→結果 | 現有測試名稱／缺口 |
| --- | --- | --- |
| 剖面：放材料與釘選位置 | 無 | `F09: material placement retains its selected neighbor and leaves the automatic action menu` 的 `startPins` 是替身；未驗點釘選後新增材料座標。`placement-sheet` 測到完整版。 |
| 剖面：選材自動展開 | 部分 | `automatic material actions become manual tools in one toolbox tap and stay closed when dismissed` 直接設 sel 再呼叫 autoMenu；缺畫布點選→展開。 |
| 剖面：就近放置 | 無 | 同上放材料案例只保留相鄰材料資訊；缺選位置→實際新增在最近空位。 |
| 剖面：不重疊—整件拖曳／改數字／裁長度 | 部分 | `F08: drag snapping cannot cross stock limits and still respects room/material boundaries` 驗長度拖把；缺整件 pointer 拖曳、位置數字、裁切三種完整碰撞流程。 |
| 剖面：不重疊—轉向／換邊 | 部分 | `F01: a legal-size rotation still rejects a new material collision`、`F08: a rejected edge swap preserves spec, chosen edge, geometry and redo` 驗真命令；缺點工具動作→結果。 |
| 剖面：裁切後視角回正 | 無 | board-stock 的裁切測試把 zoomTo／fitAll 換成替身；沒驗實際 view 或畫面。 |
| 剖面：清空、復原／重做 | 有（確認按鈕模擬） | `mobile section clear, undo and redo retain RC and room data and persist the resulting drawing` 有確認→資料／歷史／保存；工具箱完整起點與全頁重整尚未串接。 |
| 剖面：完成面線 | 部分 | `F09: starting a finish line from the list enters the existing draw mode without changing materials or history` 只到畫線模式；`F03: valid horizontal and vertical changes translate the whole tail and create one undo` 驗既有線修改。缺手指新畫→完成保存。 |
| 剖面：房間尺寸與樑柱 | 部分 | `F02: valid width changes move the right-wall assembly without cutting or moving free material/lines` 驗 setRoom；`linked room drawer explains the width source while keeping height and RC controls usable` 的 startRC 是替身。缺建立樑柱流程。 |
| 剖面：材料深度—走滿 | 有（抽屜模擬） | `returning to full depth removes the optional field and a second apply is a history no-op`；從已開抽屜到資料，缺畫布選材入口及重整串接。 |
| 剖面：材料深度—自訂起訖 | 有（抽屜模擬） | `applying custom depth records one undo and restores the original cross-section on undo/redo`；同樣未包含完整啟動／真版面。 |
| 剖面：材料深度—每隔 N 一支 | 有（抽屜模擬） | `repeat drawer uses the other cross-section size and shows the computed full-piece count`、`material depth drawer and its child keypad keep edits private until apply`；缺整頁入口與保存後重開。 |
| 剖面：用料清單 | 部分 | `takeoff drawer is read-only, describes unknown depth and provides source setup`、`takeoff text carries actual board dimensions, timber totals, area conversion and varying-depth note`；直接開抽屜／產文字，未由工具入口串到結果。 |
| 剖面：用料分享 | 部分 | `takeoff share success, cancellation and failure preserve the same generated text`；navigator.share／剪貼簿為替身，沒有系統分享結果。 |
| 剖面：範本—存 | 有（對話框模擬） | `native name input supports Chinese IME without premature Enter submission and shows empty-name feedback`、`empty scenes disable save in the menu, all tools and library; RC-only and finish-only scenes can save`；沒有真瀏覽器儲存後重整。 |
| 剖面：範本—開 | 有（卡片模擬） | `card opening rereads current content and handles a template deleted by another tab without replacing the scene`；卡片到場景有驗。 |
| 剖面：範本—改名／刪 | 有（對話框／按鈕模擬） | `rename keeps entered names on conflict and prevents an old dialog from replacing another tab’s rename`、`delete toast restores only the library and never pops section or plan drawing history`；改名起點直接開對話框，未測真 storage 事件。 |
| 剖面：範本—匯出入 | 部分 | `project export carries complete versioned templates, material depth and finish lines without local revision`、`exported template libraries above the previous 4 MB cap can return through file and paste entrypoints`；FileReader／下載為替身，缺真檔下載→重開匯入。 |
| 平面：手指畫輪廓 | 有（pointer 模擬） | `a complete finger stroke closes automatically and adds exactly one unmeasured room`、`one finger draws on an empty canvas and pointer cancellation creates no draft or history`；真事件處理器到房間資料，非實機手勢／CSS。 |
| 平面：逐面填尺寸 | 部分 | `sequential rectangle measurements preserve entered lengths and calculate the final two walls`；主要直接 padKey，未從觸控鍵盤完整走完再重整。 |
| 平面：上一面／下一面／復原 | 部分 | `confirmation preserves the pending prev navigation intent`、`measurement undo reuses consecutive history steps, selects each reverted wall and refits it`、`physical Enter advances measurement and Escape saves before closing the numeric-only keypad`；上下牆／復原多直接控制器，尚非完整手機按鍵流程。 |
| 平面：異常尺寸確認 | 部分＋重整缺口 | `a first dimension under 100 mm waits for confirmation and retype changes nothing`、`scaled sketch comparison uses measured reference lengths for 400 mm`；測同次流程，沒測重整後比例提醒。 |
| 平面：尺寸對不起來 | 部分 | `a conflicting measured value on a calculated wall enters mismatch without mutating the room`、`accepting the calculated mismatch restores all measurement keys without a no-op undo`；有候選／確認回呼，缺全頁操作。 |
| 平面：尺寸線標示 | 有（繪圖／點擊模擬） | `rendered dimension lines and numbers select the same correct measurement wall`；名稱含 physical taps 的其他案例仍用自製 elementAt，不能證明瀏覽器真命中。 |
| 平面：長方形入口 | 無 | 手繪長方形或直接給矩形 fixture 不等於點「長方形」→輸入寬深→建立。 |
| 平面：用數字畫 | 有（鍵盤／pointer 模擬） | `wall keypad keeps the established key order and all eight direction buttons operable`、`wall keypad still closes a rectangle in one step and undo/redo retain their step counts`；真版面與檔案重開未涵蓋。 |
| 平面：門窗 | 部分 | `remeasuring a completed room rejects a shrink that would overlap existing doors`；有改牆後保護，缺新增門窗、類型／開向、保存的操作鏈。 |
| 平面：隔間牆 | 部分 | `partition mode keeps centered-wall geometry and finishes without closing a room`；直接開隔間 keypad 後操作，未從工具入口走到保存。 |
| 平面：分享圖 | 無（只有輸出片段） | `screen fitting does not affect shared image dimension output` 用假 Canvas 驗標字；沒按分享→成圖→系統分享／下載。 |
| 平面：存檔匯出入 | 部分 | `real export/import roundtrip carries every linked drawing and the independent legacy scene`、`unique template import backs up the previous library and both drawings before committing one merge`；缺實際下載、全頁重開、再讀檔。 |
| 連動：選房間建立剖面線 | 部分 | `selected-room entry remains fixed to that room and keeps the existing actions`；真選單回呼，點位置多直接 scPlace，保存／歷史多替身。 |
| 連動：不選房間建立剖面線 | 部分 | `global placement enters the existing prompt and creates the section in the room actually tapped`、`outside taps leave generic placement active and a later valid tap creates exactly one section`；一般畫布 pointer→保存欠缺。`a note inside a room forwards the placement touch to the canvas without moving the note` 有備註事件轉接。 |
| 連動：橫切／直切 | 部分 | `looking down means the plan right endpoint is the section left wall; looking right means plan top is left` 及 section-geometry 展開案例驗幾何；未點切向動作再檢視剖面／保存。 |
| 連動：換邊看 | 部分 | `real flip command mirrors all materials and finish lines and undo restores their coordinates`；直接 scFlip→資料／復原，非工具點擊。 |
| 連動：深度 | 部分 | `real create, move and depth commands each create one reversible transaction`；真鍵盤另有 `unchanged plan depth input preserves automatic far-wall behavior even with fractional limits`，只驗沒變值。 |
| 連動：看剖面 | 部分 | `selected section exposes view, flip, depth and delete directly` 只驗入口字樣；`switching between linked drawings cannot mix scenes or overwrite legacy undo history` 驗 slSelect 資料。缺點「看剖面」完整流程。 |
| 連動：回平面圖 | 無 | 未見實際 scBack 或 data-sc-back 操作測試；一般 switchPage／放置取消測試不等於返回來源房間並定位。 |
| 連動：房間改尺寸後剖面寬度 | 部分 | `room resize updates RW and default depth; proportional anchor stays within the edited room` 驗幾何；`measurement undo restores a linked section after its width and anchor followed the room` 已走量測／復原→連動寬度及錨點。缺完整操作入口→剖面顯示及重整。 |
| 連動：超出房間 | 部分 | `out-of-room material detection preserves the item and tolerates numerical boundary noise`；有判斷／保存，缺工具清單→選超界材料→處理。 |
| 連動：刪除與復原 | 部分 | `real delete command requires confirmation for a populated drawing and undo restores it`；真確認回呼到資料，缺切線選取入口和重整。 |
| 共通：重整後資料還在 | 部分 | `stopping and reloading an unfinished outline preserves its tail and local corner undo`、`stop saves the current valid entry and reloading resumes at the next unmeasured wall`；Map＋新 fixture，非整份 HTML 重新啟動。 |
| 共通：多分頁同步 | 部分 | `two open tabs reread the latest library on every read, save, rename and delete`、`loading a remote plan refreshes the active drawing without committing stale runtime back`；兩 VM 共用 Map／直接同步函式，未走瀏覽器 storage 事件。 |
| 共通：390×700、320 寬、844×390 | 無整頁；局部有 | `real camera clamp keeps corner timber visible as depth drawer changes height at 390×700`、`real camera clamp keeps corner timber visible as depth drawer changes height at 320×700`、`real camera clamp keeps corner timber visible as depth drawer changes height at 844×390`；抽屜高度寫死。尺寸線的 320 案是 320×568；benchmark 靜態畫面不等於所有互動不重疊。 |
| 共通：復原／重做 | 部分 | `measurement undo and redo restore exact constraints and invalidate the area cache`、`linked material edits and line edits share chronological undo and redo`；多項真資料斷言，未涵蓋全部操作交錯、全頁初始化與重整後歷史。 |

### 同次使用與重新整理的差別

| 項目・位置 | 同次使用／重整後 | 判定與現有覆蓋缺口 |
| --- | --- | --- |
| 原草圖比例：`pMeasureSketch/Open/Suspect` | 原 L 形前兩邊 3000／1000，第一邊填 6000；同次填第二邊 400，預期 2000，命中 1/5 警告。重整 pU 清空，拿現況 6000／1000 當原稿，預期變 1000，400 不警告 | **功能落差，靜態可推導**；不是本輪執行重現。少於 100 mm 仍警告，10000 在此例重整後也仍警告；不能說所有異常確認都失效。原快照被 80 筆歷史淘汰後重新開鍵盤也有同類風險。 |
| 目前連動剖面：`slActiveId/slSelect`、啟動 | 只在記憶體記住選哪張；重整回未連平面那張，plan.sections 仍保存 | 目前檢視未恢復，**不是材料遺失**；是否要恢復選取的原需求待證，缺完整重整→回該剖面測試。 |
| 歷史：`undoStack/redoStack/pU/pR`、`toastUndo` | 一般圖面復原／重做及範本刪除復原回呼不持久保存，重整後不能延續；輪廓只保存草稿點列，重開可由點列逐段退回；ptrace.redo 不保存 | 不能把全域歷史等同已保存草稿；是否要求跨重整復原待證，目前沒有整頁歷史恢復測試。 |
| 暫態：`amOff/scPlacing/ppad.warn` | 手動收起記憶、未完成剖面放置、正在確認的訊息重整後重置 | 尚不能據此判成資料故障；需區分應保留資料與允許取消的草稿。材料深度、`templateId/templateRoom` 本身有保存，不列必然遺失。 |

## 四、總結

### 建議移除或簡化的程式項目（由低到高風險）

| 風險順序 | 項目 | 主要影響／取捨 |
| --- | --- | --- |
| 低 | S05、S06 自家存在檢查；S10 重複小函式；S11 重複幾何計算 | 不改操作；減字數／計算較多，實體行減量有限。 |
| 低～中 | S07～S09 重驗；S12 重掃交叉；S13 門窗保護重複 | 保留外部資料、生成資料與碰撞的有效性保護，避免刪錯邊界。 |
| 中 | S14～S17 JSON 比對及重複同步 | 只改判斷／呼叫位置，仍須保持 no-op、復原及跨分頁結果。 |
| 中 | S01 原草圖比例直接保存；S24 當前手勢更新 | 前者涉及舊資料回退且修重整落差；後者須保留角點／尾端隔離。 |
| 中 | S03 單一工具箱開關；S22 剖面入口／命中順序 | 一次收起、入口更常可見；重疊房間取哪間會變。 |
| 中（產品取捨） | S21 深度圓標；S25 小圖繪法 | 少標記、預覽比例與細材料大小改變；RC 連體仍保留。 |
| 中～高 | S04 長度軸；S23 額外硬上限 | 影響資料欄位、可接受輸入與舊檔；不能只刪拒絕條件。 |
| 高（操作流程） | S18 舊圖 review 模式 | 改核對入口、坪數計算時機及相關歷史。 |
| 高（功能／相容性） | S19 範本來源更新；S20 同名三選項 | 移除選項與來源映射；保留命名、覆蓋、匯入資料及其他分頁保護。 |
| 高（歷史） | S02 復原動作資訊直接記錄 | 牽涉歷史格式與鍵盤復原範圍；需先決定是否保留「純填尺寸」政策。 |

### 建議刪除或改寫的測試數量

| 類別 | 保留現有 | 刪除 | 改寫成行為測試 |
| --- | ---: | ---: | ---: |
| 1 行為 | 59 | 0 | 0 |
| 2 鎖寫法 | 0 | 0 | 511 |
| 3 自加條件／原需求待證 | 0 | 25 | 25 |
| 4 重複 | 0 | 4 | 0 |
| 5 工具本身 | 13 | 0 | 0 |
| **合計** | **72** | **29** | **536** |

### 功能覆蓋缺口

| 缺口群組 | 尚缺的操作到結果證據 |
| --- | --- |
| 剖面建立與編輯 | 放材料／釘選／就近放置；畫布選材自動展開；新完成面線、建立 RC；五種不重疊操作目前分散在 helper／命令，沒有完整入口鏈。 |
| 視角與版面 | 裁切後真視角回正；390×700、320 寬、844×390 的整頁工具箱、抽屜、鍵盤互動不重疊；固定 fixture 高度無法代替 CSS。 |
| 平面入口與交付 | 長方形、新增門窗、隔間工具入口、分享成圖／系統分享、實際檔案下載後重新匯入；數字與量測按鍵尚未全頁串接。 |
| 連動 | 建立兩入口的普通畫布觸控到保存；橫直、換邊、深度的工具入口；看剖面、回平面定位；實際改房間尺寸到寬度／超界處理及刪除復原。 |
| 重整 | 原草圖比例提醒；完整 HTML 重新啟動後再使用深度／範本／連動；目前剖面檢視、全域歷史的保存政策未驗明。 |
| 多分頁與操作交錯 | 真 storage 事件、兩個實際分頁同時編輯／刪除／匯入；全部操作交錯的復原／重做；用料分享目前只有替身回應。 |

- **行數總估計：** 採用表列取捨並扣除來源欄位、manual 與同名流程的重疊後，`index.html` 約可淨減 **115–215 行**（6,466 → 約 6,251–6,351）；其中約 14–16 行刪的是既有小圖分支，不能全歸為 2.3.1 後多加的內容。信心中低，沒有把改排版壓行算成簡化。
- **測試減量：** 29 項可定位的直接刪除約 **350–370 行**；536 項改寫仍需留下結果驗證，可能加長。全部建議的粗估淨減為 **0–400 行，低信心**；若也補足上表完整操作缺口，可能不減反增，不能把 565 項待處置測試的原文全算成刪除。
- 本報告的建議、缺口與估算均尚未實作；草稿 PR 僅含本文件。
