# 構作手機版設計手冊

> 基準為手機版 **2.16.4**。從[原始碼功能索引](../src/gouzuo-mobile/README.md)找檔案、共用函式和測試。更改 `src/gouzuo-mobile/` 後執行 `node scripts/build-gouzuo-mobile.mjs`，再驗收產生的單檔。
> 這份文件把 2.0.0 到 2.16.2 這幾十輪迭代學到的設計規則整理出來，附上目前程式裡實際的寫法，讓之後做新功能時直接照著做，不用再繞一次同樣的路。
> 手機版還會繼續改。**改了這裡寫的規則或共用函式的用法，就順手更新這份文件**；文件和程式不一致時，以程式和測試為準。

讀法：
- 要做新功能：先看〔一〕的原則和〔十三〕的檢查清單，再看〔八〕新增一頁的骨架、〔四〕共用元件。
- 要改版面：看〔二〕〔三〕。
- 要改手勢、畫布：看〔五〕〔六〕。
- 要改存檔：看〔七〕。
- 出錯時：看〔十二〕踩過的坑。

程式片段都摘自出貨的程式，為了好讀有刪減；函式名稱是真的，可以直接在檔案裡搜尋。

---

## 一、核心原則

每一條都是被實際使用回報或檢查抓出來以後才定下來的，括號裡是學到的版本。

### 1. 照現場師傅的量法問，不照材料規格問

使用者是木作師傅。App 問的數字要是他在現場拿捲尺就量得到的東西。

| 原本問 | 改成問 | 為什麼 |
| --- | --- | --- |
| 磁磚多厚？ | 磁磚比牆面**凸出**多少？（2.12.1） | 師傅不知道磁磚規格，現場是拿角材靠著磁磚，量它跟 RC 牆之間的縫 |
| 冷氣多大？ | 冷氣師傅畫在 RC 牆上的**框**：寬、高、離左端、離天花（2.15.0） | 冷氣師傅會先在牆上畫框，木作照框做 |
| 立柱固定間距 | 照**板的接縫**排：每條接縫後面要有角材，每片中間再一支（2.15.1） | 固定間距沒有根據；釘板要有東西吃釘 |
| 每隔多少？（自己算 916÷3） | 直接打 **916 ÷ 3**（2.16.2） | 師傅的意思是「這段平分三格」，不該叫他先除 |

做法：
- 鍵盤標題寫成一句現場會講的話，例如「磁磚比牆面凸出多少？」，不寫「厚度(mm)」。
- 標題容易誤會時，在鍵盤上面加一行量法說明（`ext.top` 放 `<p class="sd-help kp-help">`，見〔四〕）。
- 預設值要是現場最常見的那個（冷氣包樑預設「框緊接在樑底下面」，2.15.0）。

### 2. 用詞：白話、現場詞、講原因、講下一步

- **不用術語**：「閉合」改成「圍起來」，「完成」改成「先停」（2.2.1）；「厚」改成「凸出」（2.12.1）。
- **錯誤訊息三段式**：哪裡不行 → 為什麼 → 怎麼辦。例如：
  - `這邊只到 2,400，放不下 3,000。換一邊，或把長度改小。`
  - `這裡放不下，會壓到別的材料。換個地方點。`
  - `單片4×8 板的長邊最多 2,440 mm；請改長度或切換原板規格／邊。`
- **做完的提示要講結果**，可以的話附下一步：`貼上去了：貼左牆、離地 0。點黃色長度可以裁切。`
- **復原要講清楚收回了什麼**：鍵盤復原拿掉的是整個輪廓時，不寫「已復原上一步」，寫「輪廓拿掉了。按「重做」可以拿回來。」（2.11.8）。
- 數字一律千分位（`fmt(n)` → `2,400`）。小數只在需要時出現，用 `elN` 這類寫法：`305.3`，整數不寫 `.0`。
- 中文全形標點、引號用「」。按鍵上的字一行最多四個字，長的用 `|` 分兩行（2.14.0）。

### 3. 畫布不能被蓋住

這是手機版最早、也最常回頭修的一條（2.0.1～2.0.4、2.12.4）。

- 工具列固定在底部（橫放時在右邊），畫布只用工具列以外的地方。`W()`、`VH()` 就是「扣掉工具列以後」的寬高。
- 選單、材料列都在**工具列裡**展開，暫時換掉工具列上的鍵，不從底部滑出蓋畫布（2.0.3、2.0.4）。
- 工具盒拿到畫面邊上時，選單在它那一欄展開，往空間多的那一邊長（2.0.3）。
- 抽屜（sheet）會蓋到畫布時，畫面要自己挪，讓正在改的東西露在抽屜上面：`fitWork(..., sheetInset(...))`、`liftAbove(x, y)`。
- 放下一個材料時，上一支要看得到（2.0.1）。
- 東西被擋住才挪畫面，沒擋到就不動（2.3.0 裁板後「留在畫面外或變得很小才重新對準」）。

### 4. 擋與不擋：資料錯了就擋，施工建議只提醒

- **擋**：會產生不合理資料的操作，例如材料互相重疊、超出房間、尺寸超過整片板（2.3.0、2.3.1）。被擋時**完全不改**，並說是哪一支擋到。
- **只提醒、照做**：施工上的建議，例如冷氣上方留空不夠、背後不是 17 以上的板（2.13.0）。圖上標紅字，提示講原因，動作照做。
- 排不出來的計算（冷氣包樑）：只講原因，不硬排（2.15.0）。
- 不要加使用者沒要的限制。例如使用者講過「冷氣那一格裡面不補立柱」，程式就不能在那裡加任何東西（2.15.2）。

### 5. 每個動作都能復原，一個動作算一步

- 復原、重做常駐在工具列（2.0.2），不收進選單。
- 一個手勢算一步：「按住放出來再接著拖」算同一步，復原一次就拿掉（2.12.3）。
- 拖到一半被系統中斷（`pointercancel`），或第二指落下變縮放：退回原位，也把那一步從復原紀錄拿掉（`gPush` / `gBack`）。
- **沒改就不記一步**：數字打得跟原本一樣、拖完回到原位，都不進復原（2.11.6、2.12.1）。
- 刪除、清空的提示都帶「復原」鍵：`toast('刪除了「…」。', true)`。

### 6. 手指只負責「大概」，準的數字用打的

- 拖、畫只需要放到大概的位置；吸附會幫忙對齊（見〔六〕）。
- 準確位置點黃色數字（尺寸 chip）或選取列上的鍵，用數字鍵盤打。
- 重複的東西不一支一支拖：等距排、平分、再放一支、按住空白再放一支（2.12.3）。
- 名稱照實際做的事寫。板子的「複製」（2.16.9）是一樣大的再一片：`copySpot` 找最近的空位（離別的材料 50，手指才點得到），放好就選著，下一步直接拖。「接一片」是接著原來那片往上（往旁邊）放整片新的，以前也叫「再放一支」，會被當成複製。
- 計算交給 App：照板寬排立柱、平分、算料單。

### 7. 存檔不能丟使用者的資料

- 自動存，不用按存檔。
- 讀檔時一個一個檢查；壞掉的那一個拿掉並說「有 N 個東西壞掉，沒載入」，其他照常載入。
- 存檔是比較新的版本做的：這頁只讀，不蓋掉它。
- 兩個分頁同時開：這頁沒有未存的東西就直接換成新的那份；有的話跳出提示讓人選。
- 寫不進去（空間滿了）：上面掛紅字「沒存到」，直到下一次存成功。
- 清空、匯入之前留一份可以找回（2.2.0）。

詳細寫法在〔七〕。

### 8. 三種螢幕都要能用

每個功能都要在這三種螢幕上檢查（觸控檢查會自動跑）：

- **390 × 844**：一般 iPhone 直拿。
- **320 寬**：iPhone 開「放大顯示」，最容易擠爆。
- **844 × 390**：橫拿，高度很少。

另外還有：Safari 字放大到 150% 以上（`#app` 不到 300 寬，class `uN`）、橫放很矮（`lsU`、`lsN`）、iPad（`tab`）、電腦預覽（手機外框）。

### 9. 按鍵像實物、顏色有固定意思

- 按鍵有厚度（下緣陰影），按下去會往下沉（`:active` 改 `translateY(3px)` 和 `--key-down`）。
- 最小觸控範圍 44 × 44。畫面上看起來小的東西（尺寸數字）用 `::after` 把可點範圍向外擴。
- 顏色只用來表達固定的意思，見〔二〕。

### 10. 鍵盤、VoiceOver 也要能操作

- 抽屜打開時，後面的工具列和畫布設成 `inert`（Tab 走不到被蓋住的鍵），焦點移到抽屜標題；關掉時焦點還給打開它的鍵（`focusBack`）。
- 畫布上的東西用一排看不到的鍵（`#klist`）讓 Tab 走得到。
- 每個只有圖示的鍵都要有 `aria-label`；切換鍵用 `aria-pressed`；開抽屜的鍵用 `aria-haspopup="dialog"`。
- 電腦上：Ctrl+Z／Ctrl+Shift+Z（或 Ctrl+Y）、Escape 關抽屜或取消、Enter 確定。

---

## 二、視覺語言

### 顏色的意思（`:root` 變數）

```css
/* 方向：實物。材料畫得像剖開的真材料，按鍵有厚度、按得下去；
   黃色捲尺片只給尺寸，藍色只給選取，綠色是主要動作 */
:root{
  --ink:#2a2622; --ink2:#4d463e; --ink3:#6b645b; --paper:#e3dfd7; --tray:#ece8e0;
  --select:#1f5fe0; --select-deep:#133f99; --select-soft:#dfe9ff;   /* 藍：只用在「選到的」 */
  --measure-edge:#8a6a00;                                           /* 黃：只用在尺寸數字 */
  --danger:#b3261a;                                                 /* 紅：刪除、清空、錯誤 */
  --go:linear-gradient(180deg,#34735f,#235243); --go-edge:#12332a;  /* 綠：主要動作（確定、放材料） */
  --key:0 4px 0 var(--key-edge),0 8px 10px -6px rgba(42,38,34,.35);   /* 按鍵的厚度 */
  --key-down:0 1px 0 var(--key-edge),0 2px 4px -2px rgba(42,38,34,.3); /* 按下去 */
  --ui:system-ui,-apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;
  --num:"Rubik Num","Barlow Semi Condensed",system-ui,...;          /* 數字用的字型（內嵌，只含數字和符號） */
}
```

規則：
- **黃色**：只給可以點的尺寸數字（`.chip`）。不要拿黃色當強調色。
- **藍色**：只給選取狀態（選到的材料、選到的線、`aria-pressed="true"` 的選項）。
- **綠色**：一個畫面最多一個主要動作（確定、放材料）。
- **紅色**：刪除、清空，以及錯誤訊息。清空的確認鍵是紅的（2.2.1），而且剛出現的幾百毫秒不理（`showBar(..., { guard })`，防連按兩下）。
- 數字用 `font-family:var(--num)` 加 `font-variant-numeric:tabular-nums`，位數變了寬度不跳。

### 尺寸數字（黃色 chip）

照施工圖的寫法：寫在尺寸線上，順著尺寸線的方向（直的尺寸就直著寫）。只有一小塊淡黃底表示可以點。

```css
.chip{position:absolute;transform:translate(-50%,-50%);height:22px;padding:0 5px;border:2px solid var(--measure-edge);
  border-radius:3px;background:#ffe680;font-family:var(--num);font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.chip.v{transform:translate(-50%,-50%) rotate(-90deg)}       /* 直的尺寸直著寫 */
.chip[data-f]::after{top:-13px;right:-10px;bottom:-13px;left:-10px}  /* 看起來小，可點範圍擴到 44×44 */
.chip{touch-action:none}  /* 從數字上開始拖：交給畫布，不讓瀏覽器拿去捲動（2.0.6） */
```

### 按鍵

```css
.btn{border-radius:12px;background:#fff;box-shadow:var(--key)}
.btn:active{transform:translateY(3px);box-shadow:var(--key-down)}
#dock .grp button:disabled{opacity:.38;box-shadow:none;background:#f4f0e9}  /* 不能按：變淡、沒有厚度 */
```

---

## 三、版面骨架

### 結構

```
#app                       整個 App（touch-action:none，自己處理所有手勢）
├─ #cv                     剖面畫布（canvas）
├─ #ov                     畫布上的 HTML 層：尺寸數字、名牌（pointer-events 只開給子元素）
├─ #plan …                 平面圖頁
├─ #elv                    立面圖頁（第一次打開才建，class pg-elev 時顯示）
├─ #notes                  一直留著的提醒（沒存到、別的分頁改過…）
├─ #toast                  提示（會自己消失）
├─ #bar                    確認列（清空？…）
├─ #sheet                  抽屜（數字鍵盤、全部工具、設定…）
└─ #dock                   工具列：復原、重做｜看材料、看牆面、看全部｜換圖｜工具盒
   ├─ #menu                工具盒的選單（在工具列裡展開）
   └─ #ball                工具盒（可以拖出來放在畫面邊上）
```

### 版面狀態（`applyLayout()` 和各處設定的 class）

| class | 什麼時候 | 改了什麼 |
| --- | --- | --- |
| `ls` | 橫放 | 工具列移到右邊一條，抽屜變右側欄，鍵盤改成左右兩欄 |
| `lsT` / `lsU` / `lsN` | 橫放而且很矮 | 鍵之間的空隙變小、「看全部」收進選單 |
| `nar` | 375、360 寬 | 工具列間距少 1 |
| `uN` | `#app` 不到 300 寬（字放大） | 工具列只留圖示，看牆面、看全部、換圖收進工具盒選單 |
| `pgN` | 太窄太矮放不下換圖鍵 | 換圖鍵改放在選單裡 |
| `tab` | 觸控的 iPad | 用整個螢幕，不放手機外框 |
| `pg-plan` / `pg-elev` | 在平面圖／立面圖 | 換工具列內容、顯示該頁 |

寫法：用 class 切版面，不要在 JS 裡一個一個設 style。

```js
const W = () => app.clientWidth - (lsOn ? dock.offsetWidth : 0);   // 畫布可用的寬（扣掉右邊工具列）
const VH = () => app.clientHeight - (lsOn ? 0 : dock.offsetHeight); // 畫布可用的高（扣掉底部工具列）
const LS = () => lsOn;
```

### 安全區與 iOS

```css
#dock{padding:5px 8px calc(5px + env(safe-area-inset-bottom,0px))}  /* 底部的 Home 條 */
#toast{top:calc(12px + env(safe-area-inset-top,0px) + var(--nh,0px))} /* --nh：上面那排提醒的高度，吐司往下讓 */
```

```js
// iPhone Safari 不理會 user-scalable=no：擋掉頁面縮放，萬一已經被放大，手指放開時縮回去（2.0.7）
document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
if (window.visualViewport) addEventListener('touchend', () => { if (visualViewport.scale > 1.01) { /* 暫時加 minimum-scale=1 */ } });
```

```css
/* 整個 App 不讓瀏覽器縮放頁面；會捲動的地方另外開放 */
#app{touch-action:none}
#sheet .sb{touch-action:pan-y}
#menu{touch-action:pan-x}
```

### 固定畫面方向

使用者可以選「跟著手機轉／固定直的／固定橫的」。固定方向時，整個 `#app` 用 CSS 轉 90 度。所以**手指座標一律先經過 `loc()` 轉成介面座標**，不能直接用 `clientX/clientY`：

```js
function loc(cx, cy) { const a = app.getBoundingClientRect();
  return rot === 90 ? { x: cy - a.top, y: a.right - cx } : rot === -90 ? { x: a.bottom - cy, y: cx - a.left }
       : { x: cx - a.left, y: cy - a.top }; }
```

新頁面（例如立面圖的 `elPt`）也要走 `loc()`。

### 電腦預覽

```css
/* 用滑鼠的電腦：放在 390 寬的手機外框裡預覽 */
@media (min-width:520px) and (min-height:560px){#app:not(.tab){width:390px;height:min(100%,844px);border-radius:22px}}
```

---

## 四、共用元件與用法（最省成本的部分）

做新功能時**先用這些**，不要另外做一套。它們已經處理好焦點、inert、橫放、窄螢幕、復原這些細節。

### 1. 提示：`toast(text, withUndo, ms)`

```js
toast('轉好了。', true);                    // 帶「復原」鍵，留 5 秒
toast('這裡放不下，會壓到別的材料。換個地方點。'); // 一般提示：照字數，每字 120ms，3～8 秒
toast('板子要橫放：先點「橫的」，再點材料', false, 'stay'); // 說明：留著直到點 ✕
toast('範本刪掉了。', () => restoreTemplate());  // 傳函式：復原鍵做這件事，不走一般復原
toastOff();
```

- 手指點到別的地方，提示就收起來，不擋手指。
- 工具盒放在畫面邊上時，提示自己讓開（`toastAside`）。

### 2. 確認列：`showBar(text, buttons, opts)` / `hideBar()`

用在「要確認才做」或「正在做某件事（畫線中）」的時候，取代 `confirm()`。

```js
showBar('清空畫布？（材料 5 個）房間尺寸與 RC 樑柱會保留。', [
  ['清空', () => { hideBar(); pushUndo(); /* … */ toast('清空了。按「復原」可以拿回來。', true); }, 'dan'],
  ['取消', hideBar]
], { guard: 400 });   // guard：紅色的鍵剛出來 400ms 內不理（連按兩下的第二下不算）
```

### 3. 抽屜：`openSheet(title, html, onClose)` / `closeSheet(silent)`

```js
openSheet('立面圖設定', `<div class="opts">…</div>`, () => { /* 使用者自己關掉時（✕、Escape）才呼叫 */ });
sheet.onclick = e => { const b = e.target.closest('[data-o]'); if (!b) return; closeSheet(true); /* 做事 */ };
```

已經處理好：
- 關掉工具盒選單。
- 記下打開它的鍵，關掉時焦點還回去。
- 焦點移到標題，讓 VoiceOver 從這裡念。
- 後面的東西設 `inert`（`syncInert()`）。
- 橫放時先收起會被側欄蓋到的提示。

`closeSheet(true)` 是程式自己關（做完事），不呼叫 `onClose`。
`sheet.className` 每次打開都會清空，抽屜專用的 class 在打開後再加。

### 4. 數字鍵盤：`keypad(title, init, presets, onOK, onCancel, ext)`

所有要打數字的地方都用它，不要用 `<input type="number">`：iOS 鍵盤會把畫面推走，也沒有預設鍵。

```js
keypad('離左邊的線多少？', 444, [305, 366, 406, 458, 610], v => {
  const r = elMove(segs, i, v - 444); if (typeof r !== 'string') elCommit('移動一條線', r, i, `移好了：離左邊的線 ${fmt(v)}。`);
}, null, {
  check: v => { const r = elMove(segs, i, v - 444); return typeof r === 'string' ? r : ''; }  // 不行：回傳原因，鍵盤不關
});
```

`ext` 的選項：

| 選項 | 作用 |
| --- | --- |
| `check(v, pre, q)` | 按確定前檢查。回傳字串＝不行（寫在數字窗裡、抖一下、不關）；空字串或 null＝可以。`pre`：是不是點預設鍵；`q`：平分時是 `{ span, parts }` |
| `blank` | 什麼都沒打就按確定＝取消 |
| `note(v)` | 數字窗左邊的小字，例如 `['每格 305.3', 0]`，第二個值 1 是紅字 |
| `top` | 鍵盤上面多放的 HTML（方向切換、量法說明） |
| `click(e)` | 自己處理 `top` 裡的鍵；回傳 true 表示處理掉了 |
| `cls` | 加在抽屜上的 class（例如 `kt` 有說明列、`kdir` 有方向列） |
| `maxDigits` | 一個數字最多幾位，算出來的答案也照這個上限，預設 5 |
| `div` / `divBase()` | 「÷」改成平分：打 916 ÷ 3，`onOK(916/3, { span: 916, parts: 3 })`。前面有算式就先算完再平分。沒打長度先按運算鍵時，用 `divBase()` 填長度 |
| `live(v, q)` | 數字每次改變就呼叫，讓畫布跟著預覽（剖面「再放一支」的虛線） |
| `set(v, presets)` / `redraw()` | keypad 打開後由它填上，讓外面改數字或重畫 |

規則：
- **檢查和真的做用同一個函式**。`check` 跟 `onOK` 都呼叫 `elMove`，不要寫兩份規則（2.11.1 刪掉的重複驗證就是這樣來的）。
- 第一下按數字是重打，不是接在舊數字後面。第一下按 + − × ÷ 是接著現在的數字算：板長 2,400 直接按「− 17」就是 2,383。
- **打算式**（2.16.8）：數字鍵左邊一欄是 ÷ × − +，「確定」留在右下角不動。`kpCalc` 先乘除、後加減。數字窗上面一行是算式、下面是答案；`check`、`note`、`onOK` 拿到的都是算好的整數 mm，各頁不用自己處理。後面還沒打數字、比 0 小、除以 0、超過位數時不給確定，並寫出原因。
- 按了運算鍵再點預設鍵，是把那個數字接進算式；沒按就是換成那個數字。
- 平面圖「用數字畫」和逐面填尺寸是另一個鍵盤（`#ppad`，有方向鍵），還不能打算式。
- 預設鍵放現場最常用的值（間距 305／366／406／458／610，板長 1,220／2,440…）。
- 實體鍵盤：數字、`+` `-` `*` `/`、Backspace、Enter、Escape 都有作用。

### 5. 工具盒選單與「全部工具」

選單項目的寫法（`openMenu`）：

```js
// add(圖示, 名稱, 要做的事, class, 不能按)
// 側邊那一欄一格只有 56 寬：名稱一行最多四個字，長的用「|」分成兩行（2.14.0）
add('plus', '放材料', openMaterials, 'pri');
add('plus', '樑柱磁磚|冷氣管線', openSite, 'site');
add('trash', '刪除', () => { … }, 'dan');
add('tpl', '存成範本', mtSaveDialog, '', !mtCanSave());
```

排列規則：
- 未選材料時，第一格是「全部工具」，第二格是「放材料」。
- 選到面材先顯示「裁長度、深度、複製」，角材先顯示「再放一支、深度」，RC 樑柱先顯示「放材料、轉向」。
- 「更多」固定在工具列末端，展開目前可用的同一組操作。保留原本的停用狀態和確認流程。
- 「清空畫布」放在可捲動內容最後，展開時單獨列在下方。

「全部工具」分四組，一排三格（2.14.0）。**新功能的入口加在這裡**：

```js
const groups = [
  ['放進圖裡', [['plus', '放材料', openMaterials, 'go'], ['line', '畫完成面線', startLine], …]],
  ['房間、圖面', [['room', '房間尺寸', openRoom], ['plan', '平面圖', () => switchPage('plan')], ['elev', '立面圖', elOpen], …]],
  ['範本、用料', [['tpl', '範本', openTemplates], …, ['bill', '用料', sdOpenBill], ['acw', '冷氣包樑', awOpen]]],
  ['畫面', [['wallH', '看牆面', …], ['fit', '看全部', …], [LS() ? 'phoneL' : 'phoneP', '畫面方向', openOrient]]]
];
```

加入口時要一起做：
- 圖示加到 `IC`：24 × 24 的 SVG path，線條風格。會擺在一起的工具不要共用圖示。
- 測試裡的替身函式（stub）也要補，否則 `tests/test-gouzuo-mobile-global-tools.cjs`、`tests/test-gouzuo-mobile-templates-ui.cjs` 會報「xxx is not defined」。
- 觸控檢查 `toolbox-labels` 會檢查每一格的字都看得完整。

### 6. 一直留著的提醒：`note(id, o)`

```js
note('tab-s', { text: '另一個分頁改過剖面圖', btns: [['載入那份', stheirs], ['用這份蓋過去', sforce]] });
note('tab-s', null);   // 拿掉
```

### 7. 其他小工具

```js
fmt(2400)            // '2,400'（共用一個 Intl.NumberFormat，不要每次 toLocaleString，很慢）
esc(s)               // 放進 innerHTML 的字一律先 esc
ic('undo')           // 圖示 SVG
swallowClick()       // 吃掉接下來 400ms 內的 click：版面剛變（選單打開、手指放開長出東西），同一下不能點到新出來的鍵
focusBack(el)        // 焦點還回去：那個鍵不在了就找同一個 data-f／data-qa…，再不然給工具盒、復原
syncInert()          // 抽屜／鍵盤／其他頁開著時，誰不能按
```

---

## 五、畫布與手勢

### 世界座標與畫面座標

圖上的東西一律用 **mm** 存，x 往右、y 往上（地板 y=0）。畫面用 `view = { s, ox, oy }`：

```js
const sx = x => view.ox + x * view.s;   // mm → 畫面 px
const sy = y => view.oy - y * view.s;   // y 往上，所以是減
const wx = (p.x - view.ox) / view.s, wy = (view.oy - p.y) / view.s;  // 手指 → mm
```

### 手勢的狀態機（剖面 `cv.addEventListener('pointerdown' …)`，立面 `elDown/elDrag/elUp`）

用 Pointer Events，自己記每一隻手指（`pts = new Map()`），不用 touch events。

```
pointerdown（一指）  → g = { t:'tap', p0, v0, hit, hd(把手), lp(線上的點) }，同時開始「按住」計時
pointerdown（二指）  → 拖到一半的退回原位，g = { t:'pinch' }
pointermove 超過門檻 → 按在把手上：'len'（拖長度）
                       按在線的點上：'lpt'
                       按在選著的材料上：'drag'
                       其他：'pan'（移動畫面）
pointerup            → 'tap' 才算點：選取、放材料、取消選取；連點兩下回到牆面
pointercancel        → 拖到一半的退回原位，復原紀錄也拿掉
```

門檻（都是實測調出來的）：

| 數值 | 用途 |
| --- | --- |
| 8 px | 移動超過才算拖（按在把手上是 4 px，比較靈敏） |
| 24 px | 貼著牆、天花的材料，先沿著它滑，拉開超過 24 px 才離開（2.0.6 從 48 改 24） |
| 26 px | 點選的容錯距離；選著的那支 −6、角材 −3，比較容易點到 |
| 480 ms | 空白處按住不放＝再放一支（2.12.3） |
| 320 ms | 連點兩下＝回到牆面 |
| 10 px | 工具盒拖超過才算拿出來 |

```js
// 拖動一開始就先推一步復原；中途被取消要退回，連那一步也拿掉
function gPush(gg) { gg.u = { r: redoStack, s: undoStack.length >= 60 ? undoStack[0] : null }; pushUndo(); }
function gBack(gg) { /* 位置還原 */ undoStack.pop(); if (gg.u.s) undoStack.unshift(gg.u.s); redoStack = gg.u.r; }
```

規則：
- 手指放開前不要改版面。選到材料自動打開選單要等手指離開（`if (!menuOpen() && pts.size) return;`），版面才不會在手指下面跳。
- 從尺寸數字上開始拖，要交給畫布當拖材料（2.0.6），點一下才是打數字。
- 兩指縮放時不帶動材料（2.2.0）。
- 「按住」要排除：點一下、拖畫面、兩指、按在材料／把手／線上、正在放別的東西（2.12.3）。

### 視角：`go()`、`clampView()`、`tidy()`

- `go(target, animate)`：260 ms 緩動（ease-out cubic）。使用者開「減少動態效果」時直接跳過去。
- `clampView`：不能把畫面拖到 RC 裡面；牆外、天花上、地板下最多露出一小段（`OUT_X = 64`、`OUT_T = 140`、`OUT_B = 180` px）（2.0.2）。
- `tidy`：手指放開時，快出畫面的牆、天花自動收回來。但房間只比畫面寬一點時，兩面牆不可能同時收好，這時只擋「一邊露出多餘混凝土、另一邊牆被切掉」，其餘留在手指放開的地方，不彈來彈去（2.12.4）。
- 工具盒放在畫面邊上時，**只有它真的跟房間重疊**才讓出那一側（2.12.4）。
- `fit(box, inset)`：照一個範圍算倍率；`inset` 留出抽屜、提示的位置。

```js
fitHome(true);                       // 地板到天花佔滿畫面的高，左牆貼左邊
fitAll(true);                        // 整個房間
zoomTo(it, true);                    // 拉近一支材料（連同最近的牆）
fitWork(true, sheetInset(290));      // 抽屜開著：整面牆放在抽屜旁邊
```

### 重畫

- 拖動、縮放時每一格（frame）只重畫一次（2.2.1）：剖面用 `sask()`，立面用 `elSoon()`，裡面都是 `requestAnimationFrame` 合併。
- 立面圖「看全部」用 `elFit` 計算線框和角材外緣共同佔的範圍。尺寸標註仍量線框。窄螢幕放大圖時，`elZoom` 允許縮回完整取景的倍率，即使它低於 0.02。測試時也要試 300 × 300 mm 外框、89 mm 角材、內緣定位。
- 畫布上的 HTML 數字每次重畫會換掉，所以焦點要靠 `data-f` 這類屬性找回同一個（`focusBack`）。

---

## 六、吸附與尺寸標示

### 吸附的順序（以立面圖畫線 `elSnap` 為例）

```
起點：靠近端點 → 端點；靠近線 → 線上；其他 → 格點（10 mm）
終點：先拉直（只有橫、直）
     → 碰到交叉的線就停在線上（「頂到線」）
     → 跟別的線的端點對齊（「跟別的線對齊」）
     → 格點
```

- 每種吸附都在狀態列寫出來（「頂到線」「跟別的線對齊」），使用者才知道為什麼停在那裡。
- 吸附範圍用**畫面 px** 算（例如 26 px），不要用 mm，否則縮放後手感會變。
- 剖面材料：靠近牆、別的材料的邊、完成面線、整片的長邊或短邊會吸過去，其他每 10 mm 一格（2.0.2）。
- **板縫對角材中心**（2.17.0）：兩片板相接的縫要落在角材中間，各吃一半。角材拖到縫附近、板子的端拖到角材附近，都先比中心，而且多給 6 px——手機上一支角材只有幾 px 寬，不多給就永遠先吸到旁邊的邊。放大以後照樣對得到邊。貼牆、貼天花的那支整支都要吃到，不對中心。拖的時候畫一條藍虛線，放開寫「中心對到板縫，兩邊各吃一半」。共用 `boardSeams`、`studMids`、`seamOf`。

### 尺寸數字的擺法

- 寫在尺寸線上、順著線的方向。
- 不互相疊住：放不下就換邊，再不行就不寫（2.2.1、2.15.3）。
- 字不被線壓到：放在被切開的那幾段裡最寬的一段中間，每一段都放不下就不寫，圖下面的說明照舊（2.15.3）。
- 畫面外的編號停在畫面邊上並加箭頭（2.0.1）。

---

## 七、資料、存檔、復原

### 存檔格式

平面與剖面的存檔包含格式版本和修訂號。其他工具各自維護自己的格式。

```json
{ "v": 1, "rev": 42, "savedAt": 1765450000000, "H": 2800, "RW": 3600, "items": [...], "lines": [...], "nextId": 17 }
```

localStorage 的鍵：
- 剖面：`gz-sec`
- 平面：`gz-plan`（備份 `gz-plan-bak`、`gz-plan-baks`、`gz-plan-prev`）
- 目前開的剖面：`gz-section`
- 立面：`gz-elev`
- 冷氣包樑：`gz-acwrap`
- 我的範本：`gz-tpls`
- 上次在哪一頁：`gz-page`
- 畫面方向：`gz-orient`
- 工具盒位置：`gz-ball-pos`
- 一次性提示：`gz-hint-*`

新功能用自己的鍵，**不要往別人的存檔裡加欄位**，除非那是同一份資料。

### 讀檔：一個一個檢查（`scheck`、`elLoad`）

```js
// features/elevation.js 中 elLoad 的讀檔防護節錄
const protect = issue => ({ ...st, original: raw, issue });
try { raw = localStorage.getItem(EL_KEY); } catch { return protect('無法讀取本機存檔。'); }
if (raw === null) return st;
try { d = JSON.parse(raw); } catch { return protect('存檔損壞，已保留原檔。'); }
if (!Array.isArray(d?.segs) || (d.v != null && d.v !== 1)) return protect('無法辨識立面圖，已保留原檔。');
if (d.segs.length > EL_MAX) return protect(elProblem(d.segs) + '已保留原檔。');
```

規則：
- 數字都要是有限數（`Number.isFinite`），位置有範圍，數量有上限。
- 壞掉的拿掉並計數，啟動後告訴使用者（`bootMsg('剖面的存檔有 3 個東西壞掉，沒載入。')`）。
- `v` 比自己新：**只讀**，掛提醒，不存（不能用舊程式蓋掉新資料）。
- 舊版存檔要能讀。新增欄位時，舊版讀到要能忽略。例如磁磚、冷氣在資料上是「RC 塊加記號」，舊版讀到會當成一塊 RC（2.12.0、2.13.0）。

### 寫檔：`stPut` 與分頁同步

```js
function stPut(k, v, who) {
  try { localStorage.setItem(k, v); }
  catch (e) { /* 空間滿了：掛紅字「沒存到」，直到下一次存成功 */ return false; }
  /* 第一次存成功時跟瀏覽器要「持久保存」：navigator.storage.persist() */
  return true;
}
```

- 剖面存檔延遲 400 ms 合併。離頁時用 `flushAll()`，先讓 `psaveNow()` 提交連動剖面，再由 `ssaveNow(undefined, true)` 處理獨立剖面。即使前者失敗，後者仍要嘗試。
- 使用者確認覆蓋後，`pforce` 與 `sforce` 會用先前看到的原文字串再次比對。遇到新改動要再問，遇到新版格式要保留原檔。寫入成功才更新修訂號與成功提示。
- 冷氣包樑寫入失敗時保留 `awDraft`，畫面和帶入立面的尺寸都讀這份。草稿只在記憶體，重整前應重試或記下尺寸。衝突時按「載入另一份」必須先完整讀到另一份資料才能丟棄草稿。
- 剖面上限為 `SECTION_ITEM_LIMIT`（2,000 件）。匯入前在 `pimport` 檢查原始件數，獨立及連動剖面超量都保留現有專案。本機舊檔復原仍由 `scheck` 盡量救回可讀資料。
- 存之前比對 localStorage 裡的字串跟自己上次讀到的（`sRaw`）。不一樣就表示別的分頁存過，跳出「載入那份／用這份蓋過去」。
- 監聽 `storage` 事件：別的分頁存了，這頁沒有未存的東西就直接換成那份。

### 立面圖存檔

`gz-elev` 沿用 v1。每次編輯、復原和重做都立即存檔。離頁時不重寫，避免未編輯過的舊分頁蓋掉其他分頁的資料。
- **別的分頁**：`elSync` 在收到 `storage` 事件、回到前景、進到這一頁和每次動作前比對。這裡沒有未存的改動就換成新圖，並清掉舊的復原（舊復原會把剛換來的圖蓋回去）。抽屜開著或正在拖線時先不換。兩邊都改過時 `elClash` 記下對方那份，提示列出現「載入那份／用這份蓋過去」。`elSettle` 只處理提示當時的那一份，沒選的放進 `gz-elev-prev`。對方那份損壞或是較新版本時照原檔保護，不給一鍵覆蓋。
- **存成檔案**：設定裡「存成檔案」寫出 `{ app: 'gouzuo', kind: 'elev', v: 1, elev }`，「從檔案讀進來」「貼上文字讀進來」用 `elImport` 讀。也讀得到 2.16.5 以前匯出的 `{ v, segs, o }`，以及平面檔附的立面圖。讀進來整份檢查，壞一條線就不讀。
- **平面的「存成檔案」**：畫過立面圖就多一個選用欄位 `elev`，舊版會略過。讀檔時立面圖會被換掉就先問，可以只換平面。立面圖的復原和平面分開。

- `EL_MAX` 為 4,096 條，足以容納 20 m 每隔 5 mm 的單向排列。座標限制為 ±100,000 mm。超出範圍時整筆拒絕，保留原圖及復原紀錄。不要再用 `slice` 截短存檔。
- 讀檔異常時，`elLoad` 保留原文，`elSave` 暫停寫入。設定可把目前的圖及讀到的原檔存成檔案。只有使用者確認、原檔仍相同且寫入成功才解除保護。讀不到本機儲存時只能把目前的圖存成檔案。平面圖讀到立面圖的檔案時不動圖，提示到立面圖「設定」讀。
- 驗收時，畫 20,000 × 6,000 mm 外框。從左、右立柱各往內等距排 30 mm，應有 667 條線。連續重開兩次，確認畫面、料單與存檔。

### 復原

```js
// 一般寫法：改之前先推一份快照
const pushUndo = () => { undoStack.push(snapshot()); if (undoStack.length > 60) undoStack.shift(); redoStack = []; };

// 立面圖在驗證成功之後才清除重做紀錄。
function elCommit(label, segs, sel, msg, o) {
  const problem = elProblem(segs);
  if (problem) { el.msg = problem + '這次沒有變更。'; return elDraw(); }
  el.R = [];
  elApply(el.U, label, segs, o || el.o, sel, msg || '');
}
```

- 每一頁的復原各自獨立（剖面、平面、立面）。
- 復原的 label 會顯示：「復原了：等距排」。
- 計算函式回傳**新的陣列**，不改原本的，這樣復原只要存舊的那份。
- `elApply` 保留最多 80 步。請勿原地修改線段或設定物件。修改時清除 `el.bill`，只改視角時沿用。繪圖用 `bill.all`，料單用 `bill.mem`，才能保留過短角材的紅色標記。

---

## 八、新增一頁（以立面圖為例的骨架）

立面圖（2.16.0）是目前最乾淨的範例：計算和畫面分開，計算可以單獨測。

### 1. 在檔案裡的位置與標記

```js
/* GZ-MOBILE:START elevation — 立面圖：畫線套角材 */
/* ---------- 立面圖 ---------- */
// 純計算：不碰 DOM、不碰 localStorage 以外的全域狀態。測試會把這一段切出來單獨跑
const EL_KEY = 'gz-elev', EL_DEF = { w: 27, stock: 2400, edge: 'outer', joint: 'long' };
function elMembers(segs, o) { … }
function elArray(segs, i, dir, sp, o) { … return { segs: out, n }; }
function elDivide(segs, i, dir, span, parts, o) { … return '最少分 2 格。'; /* 或 */ return { segs: out, n }; }
/* ---------- 立面圖：畫面 ---------- */
let el = null;
function elDom() { … }  function elOpen() { … }  function elClose() { … }  function elDraw() { … }
/* ---------- 立面圖結束 ---------- */
/* GZ-MOBILE:END elevation */
```

- 在 `src/gouzuo-mobile/sections.json` 登記新檔，位置決定初始化順序。總覽由區塊起始註解自動產生。
- `GZ-MOBILE:START/END` 和 `/* ---------- xxx ---------- */` 是測試用來切程式的記號，**不要改名**。

### 2. 計算函式的慣例

- 輸入是普通資料（陣列、數字、設定物件），輸出是新的資料，不改輸入。
- 做不到時**回傳一句給使用者看的話（字串）**，做得到時回傳物件。畫面那邊用 `typeof r === 'string'` 判斷，鍵盤的 `check` 直接拿這句話顯示：

```js
function elDivide(segs, i, dir, span, parts, o) {
  …
  if (!(parts >= 2) || parts !== Math.round(parts)) return '最少分 2 格。';
  if (!(span / parts >= o.w)) return `每格只有 ${elN(span / parts)}，比角材的寬（${elN(o.w)}）還窄。`;
  return elRepeat(segs, i, dir, o, { span, parts });
}
```

- 精度要定下來，而且只在一個地方定（立面圖是 0.5 mm：`const elR = v => Math.round(v * 2) / 2;`）。
- 重複排列時，每一個位置都從起點各自算（`m.pos + dir * span * k / parts`），不要一個接一個累加，誤差才不會累積到最後一格。
- 浮點數比較留容差（`± .5`、`< 1`），不要用 `===`。

### 3. 畫面的慣例

```js
function elOpen() { switchPage('elev'); }
function elShow() {
  const r = elDom(); if (!el) el = { ...elLoad(), sel: -1, U: [], R: [], pts: new Map(), g: null };
  if (sheet.style.display === 'flex') closeSheet(true); closeMenu(true); toastOff();   // 先收好別的東西
  el.on = true; app.classList.add('pg-elev'); syncInert(); elDraw(true);
  r.querySelector('[data-el="back"]').focus({ preventScroll: true });                  // 焦點給「返回」
}
function elClose() { el.on = false; app.classList.remove('pg-elev'); syncInert(); ball.focus({ preventScroll: true }); }
```

- DOM 第一次打開才建（`elDom`），用 `data-el="xxx"` 加一個事件代理（`elDo(key)`），不要每個鍵各綁一個。
- 頁面的版面：頂端（返回、頁名、主要結果）／畫布／狀態列（`role="status"`）／選到東西時的動作列／底部工具列。橫放改成 grid，工具放右邊一欄。
- 空的時候顯示一張卡片，說怎麼開始，給一兩個最常用的起點（「畫外框」、「帶入冷氣包樑的正面骨架」）。
- 選到東西時，下面出現它的動作，鍵上直接寫目前的數字（「離左邊的線 444」「線長 600」），點了就開鍵盤。

### 4. 接線（每一項都要做，漏一項就會有地方不對）

| 地方 | 要做的事 |
| --- | --- |
| 全部工具 `openGlobalTools` | 加入口 `['elev', '立面圖', elOpen]` |
| 換圖鍵 `pagePick` | 加選項。由 `core/page-switch.js` 的 `switchPage` 統一切換，保留底圖記憶，測試 `#plan`、`#sec`、`#elev` 和無錨點網址 |
| 窄螢幕選單 `PAGE_ITEM` | 加 `data-qa`，用 `global-tools` 和 `navigation` 測試驗證 |
| `syncInert` | 這頁開著時工具列、其他畫布 `inert` |
| `keydown` | `if (app.classList.contains('pg-elev')) return elKey(e);` |
| 深連結 | `hashchange` 和啟動時認得 `#elev` |
| CSS | `#app.pg-elev …`；吐司的 z-index 要在這頁之上 |
| 除錯介面 | `window.__gzElev = { get st() { return el; }, open: elOpen, … }`，觸控檢查會用 |
| 測試替身 | 有切出 `openGlobalTools` 的測試要補 `elOpen() {}` |
| CLAUDE.md | 觸控檢查的說明加上新情境 |

### 5. 跟別的頁共用資料

只在需要時帶進來，不要雙向綁定。例如立面圖的「帶入冷氣包樑的正面骨架」是 `elFromWrap(awPlan(p), p)`：把冷氣包樑算好的結果轉成線，之後各改各的。

---

## 九、計算型功能（冷氣包樑、立面圖）的做法

1. **先定使用者只要輸入什麼**。冷氣包樑只問兩件事：完成面（多長、凸出多少、離天花多低）和冷氣師傅的框（2.15.0）。
2. **照施工順序排**。先定一定要有的（冷氣那一格：洞口兩邊立柱加木心板），再照板寬排接縫，已經托得到的地方不補（2.15.1）。
3. **每支料寫出為什麼在那裡**：料單寫「接縫」「每片中間」「洞口左邊」。
4. **照受力方向擺**：同一片骨架的角材同一個方向，大面朝受力方向；貼 RC 的那一面是 33（2.15.0）。
5. **加一條自我檢查**：每一支角材、木心板都要貼到板，不能縮進去也不能凸出來（2.15.0 的測試）。
6. **料單可以複製**（`awCopy`），格式是現場傳 LINE 看得懂的純文字。
7. **兩種畫法互相對得上**：立面圖帶入冷氣包樑，裁出來的料要跟冷氣包樑頁的料單一樣，測試裡跑 8 種情況比對。

---

### 助手 Claude 娘（網址加 `?ai` 才出現）

使用者給圖面和一句話，她在 App 裡一步一步畫給他看。兩個檔：`features/assistant-commands.js` 是她的手（工具表 `AS_CMD`），`features/assistant.js` 是說明書、對話迴圈和畫面。

- **走同一套函式。** 工具只呼叫畫面上本來就有的檢查和函式（`sectionPlacementError`、`plenTry`、`scCreate`、`elAdd`…），不另寫一套規則。所以放不下的一樣放不下，每一步都能復原。
- **做不到就 `throw asNo('哪裡不行、為什麼、怎麼辦')`。** 原文交回給 Claude，她照原因改做法；同一句也寫在對話裡給人看。
- **每支工具要有 `say`**：做的時候給人看的一句話。會動到圖的要設 `asAt`，圈圈才知道畫在哪。
- **畫布不能被蓋住。** 做事時對話收掉，只剩一條剛好蓋在工具列上（`#as-strip`），直放在下、橫放在右。畫布不收手指，點了就說「先按停止」。
- **整次退掉。** 送出前留底，「復原這次做的」一次退回；他後來自己改過就不整份退，免得蓋掉他改的。
- **說明書和工具表要一個字都不變**，才吃得到快取；圖上目前的資料放在每次的訊息裡。對話只往後加，不回頭改。
- 🔒 用使用者自己的金鑰和額度；預設 Sonnet 5.5，5.6 手動選；不設備援模型，拒答就直接說；面板下面固定寫「非官方產品…請自行確認尺寸」。
- **開發和測試只用假回覆**（`__gzAssist.AS.makeClient`），不連線。要真的呼叫 API 先問使用者，那會花他的錢。
- 新功能做好時，順手加一支工具，並更新 `AS_MANUAL` 裡的操作入口，不然她會教錯。

## 十、測試與驗收

### 1. 單元測試：把出貨的程式切出來跑

測試前先重建。從 `tests/gouzuo-mobile-source.cjs` 取 `shipped`、`constant`、`planGeometry` 等共用工具。輪廓操作用 `tests/gouzuo-mobile-outline-fixture.cjs`，避免從別支測試的標題或行號擷取程式。

不另外寫一份「測試用」的程式，直接讀出貨的 HTML，用區段記號切出來，在 `vm` 裡執行：

```js
const vm = require('node:vm');
const { section } = require('./gouzuo-mobile-source.cjs');
const calc = section('/* GZ-MOBILE:START elevation', '/* GZ-MOBILE:END elevation');
const store = new Map();
const c = vm.createContext({ console, IC: {}, window: {}, addEventListener() {} });
c.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
vm.runInContext(`const NF = new Intl.NumberFormat('en-US'), fmt = n => NF.format(Math.round(n));
  ${calc}
  globalThis.api = { elMembers, elArray, elDivide, elLoad };`, c);
```

- 測試名稱用中文寫情境：`test('平分（打 916 ÷ 3）：在那段裡平分，不會排過頭；盡頭沒有線就補一條', …)`。
- 有些測試是逐行抓程式的（例如 `PAGE_ITEM`、選單的 click 處理），那幾行改成多行會讓 30 幾項測試一起壞（「Unexpected end of input」）。
- 切出來的程式用到別段的函式時，測試裡要給替身（stub）。新增全域入口時記得補。

### 2. 觸控檢查：從手指操作驗到結果

`scripts/check-gouzuo-mobile-touch.cjs` 用真的瀏覽器送觸控事件，點在畫出來的鍵上，在 390／320／844 三種寬度各跑一次。新功能加一個情境：

```js
async 'elevation'(phone, ok) {
  const page = () => phone.eval(() => { const e = window.__gzElev.st; return { segs: e.segs, sel: e.sel, say: …, note: … }; });
  await phone.tap('#ball', undefined, 600);                         // 點選擇器，可以加文字條件
  await phone.tap('#menu button', '全部工具', 700);
  await phone.tap('#sheet button', '立面圖', 700);
  let s = await page();
  ok('從全部工具開出立面圖這一頁：鍵都夠大、在畫面裡、字沒被切', s.on && !s.small && !s.out && !s.cutText, s);
  await phone.drag([[x0, y0], [x1, y1]]);                           // 手指拖
  await phone.tapAt(x, y, 500);                                     // 點座標
  await phone.reload();                                             // 重開：檢查存檔
}
```

- 座標從除錯介面的 `view` 算，不要寫死 px。
- 每個情境都檢查：鍵夠大（≥ 40 px）、在畫面裡、字沒被切。
- 跑一個情境：`--only elevation`；對正式站：`--url https://…/apps/gouzuo/mobile/`。整套約 15 分鐘。

### 3. 模擬抓不到的，要說清楚

- iPhone Safari 拖工具盒的陰影殘影（2.12.4）在 Chromium 重現不出來。
- 頁面被雙指放大（2.0.7）、LINE 內建瀏覽器的行為、實體鍵盤彈出遮擋。

這些要請使用者在手機上確認，回報時講明「模擬過，沒有實機試」。

### 4. 截圖檢查

改到版面時，用 Playwright 在三種螢幕截圖親眼看一次。數字測試過了，版面還是可能壞：2.16.2 的橫放鍵盤，多了 ÷ 鍵以後預設鍵蓋住數字窗，就是截圖才發現的。

---

## 十一、發布

完整步驟在 [CLAUDE.md](../CLAUDE.md)。手機版升版用：

```bash
node scripts/bump-gouzuo-mobile.mjs 2.16.5  # 例，依目前版號調整
node scripts/build-gouzuo-mobile.mjs --check
```

它會改這些地方，並重新產生首頁：
- `public/apps/gouzuo/mobile/release.json`
- 從 `src/gouzuo-mobile/` 重建整份手機版 `index.html`，含 title、meta、`APP_VERSION`、`APP_UPDATED_AT`
- `tools.json` 的「手機新介面 vX」

版號規則：
- 新功能加中間碼（2.15.x → 2.16.0）。
- 修正、小改加末碼。
- 只改文件、測試不升版。

合併前跑：
- `node --test`
- 契約檢查 `node scripts/export-gouzuo-agent-contract.cjs --check`
- `git diff --check`
- 觸控檢查
- 鍵盤版面檢查

合併後等 Cloudflare 建置成功，比對正式站內容跟合併的提交一樣，再對正式站跑一次相關的觸控情境。

---

## 十二、踩過的坑

| 症狀 | 原因 | 做法 | 版本 |
| --- | --- | --- | --- |
| 雙指一捏整頁放大，天花跑出去拉不回來 | iOS Safari 不理會 `user-scalable=no` | `#app{touch-action:none}`、擋 `gesturestart`、放開時縮回 1 倍 | 2.0.7 |
| 短材料拖不動 | 手指按在尺寸數字上，數字只認點一下 | 數字 `touch-action:none`，一拖就交給畫布 | 2.0.6 |
| 點工具盒，選單一開又被同一下關掉或點到裡面的鍵 | 版面在同一次點擊中間變了 | 用 `pointerdown` 處理，接著的 click 用 `swallowClick()` 吃掉 | 2.0.3 |
| 320 寬選著材料時，下面的動作點不到 | 左邊復原重做、右邊清空，中間只剩 76 px，「全部工具」又釘在最左 | 窄於 360 時不釘住，跟著捲 | 2.11.9 |
| 平移後一放開畫面被推走 | 工具盒浮在邊上時，整條直欄都當成被擋住；房間只比畫面寬一點時兩條規則互推 | 只有真的重疊才讓；這種倍率只擋明顯錯的情況 | 2.12.4 |
| 拖工具盒留下一條一條殘影（只有 iPhone） | 陰影掛在裡面的圖上，Safari 只重畫盒子那一塊 | 工具盒自己一層（`will-change:transform`），陰影掛在這一層 | 2.12.4 |
| 工具箱的字被裁成「間、樑柱、磁」 | 側欄一格只有 56 寬 | 一行最多四個字，用 `|` 分兩行 | 2.14.0 |
| 字被接縫線壓到 | 固定放在洞口中間 | 放在被切開的段落裡最寬的一段，放不下就不寫 | 2.15.3 |
| 新入口讓 23 項測試失敗「elOpen is not defined」 | 測試切出的程式呼叫了新函式 | 測試裡補替身 | 2.16.0 |
| 改成多行讓 32 項測試失敗「Unexpected end of input」 | 測試逐行讀那幾行 | 保持單行 | 2.16.0 |
| 加了新鍵的 class 沒有效果 | `.el-top .btn` 比 `.el-pg` 優先 | 寫成 `.el-top .btn.el-pg` | 2.16.1 |
| 橫放時鍵盤的預設鍵蓋住數字窗 | 第 6 個預設鍵讓左欄太高 | 橫放時預設鍵改兩欄（`kdir`） | 2.16.2 |
| 裁板的數字窗在很矮的橫放被數字鍵蓋住 | 多一排「整片」，橫放的格線卻只寫兩列 | `kspec` 寫成三列，高 370 以下再收緊間距 | 2.16.6 |
| 材料小圖凸出按鍵上緣 | 小圖加兩行字比按鍵高，又被 `#menu button svg` 撐成 19px | 直放按鍵 48 高；`matMini` 的尺寸寫在 `style`，比 `.tile i` 矮至少 2px | 2.16.7 |
| 「完整版」那顆鍵寫著手機版的版號 | 版號和更新日期借放在那一格 | 改由 `verLine()` 寫在「全部工具」和平面圖「更多」的最下面 | 2.16.7 |
| 打算式時數字鍵往上跳 5px | 單位「mm」沿用大字的行高，把數字窗撐高，換成算式就縮回去 | `.readout small` 自己寫行高；檢查比對打算式前後每顆鍵的位置 | 2.16.8 |
| 使用者以為立柱要一支一支拖 | 示範時先拖了一條，沒講清楚有等距排 | 說明時先講最省事的做法；計算交給 App | 2.16.x |

---

## 十三、新功能檢查清單

**動手前**
- [ ] 使用者會輸入什麼？是他在現場量得到的嗎？預設值是現場最常見的嗎？
- [ ] 重複的動作有沒有一次做完的方法（排列、平分、再放一支）？
- [ ] 哪些情況要擋（資料不合理），哪些只提醒（施工建議）？
- [ ] 使用者講過的規則有沒有被違反（例如冷氣那一格不加東西）？

**做的時候**
- [ ] 計算寫成純函式，做不到回傳一句話，做得到回傳新資料。
- [ ] 鍵盤 `check` 和真的做用同一個函式。
- [ ] 一個動作一步復原；沒改不記一步；提示帶復原鍵。
- [ ] 用共用的 `toast`、`showBar`、`openSheet`、`keypad`，不自己做彈窗。
- [ ] 新的存檔鍵；讀檔一個一個檢查；舊版讀得到。
- [ ] 全部工具有入口；測試替身補上；單行的地方保持單行。
- [ ] `syncInert`、`keydown`、深連結、除錯介面都接好。
- [ ] 手指座標走 `loc()`；吸附用畫面 px 算。
- [ ] 按鍵 ≥ 44（工具列 ≥ 40）；字一行最多四個字；顏色照固定的意思用。

**做完**
- [ ] 單元測試（中文情境名）。
- [ ] 觸控檢查加情境，390／320／844 都過。
- [ ] 三種螢幕截圖親眼看過，特別是橫放。
- [ ] `node --test`、契約檢查、`git diff --check`、整套觸控檢查、鍵盤版面檢查。
- [ ] 升版、PR、合併、正式站比對、對正式站跑一次情境。
- [ ] 跟使用者說明怎麼用（步驟），以及哪些只在模擬器試過。
- [ ] 這次學到新規則或改了共用函式：更新這份文件。
