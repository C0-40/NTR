## 2027-01-02 主線定稿

`node tests/story-handoff.cjs` 依原始 JSON 核對 21 項、1,197 段正文，驗證七篇新門檻、〈心意卡〉黑幕、翌晚解鎖、6 月 23 日結算順序及舊局八篇續讀。舊局的末篇獨立解鎖由 `hair-memory-gate.cjs` 等測試保留覆蓋。

## 小紅立繪表情 P1、P2、P3

執行 `node tests/portrait-expressions.cjs`，檢查 22 款表情、慢速載入時快速切換、直橫向對位、表情逾時、重新讀檔及圖集缺失時的預設圖。

P2 同時檢查客廳手動及自動換句、男主改名、晨間和晚安輪替、六項反應。另執行 `opening-sequence.cjs`、`living-room-dialogue.cjs`、`daily-lines.cjs` 和 `home-interaction-memories.cjs` 核對開場、互動完成、閱讀與存讀檔。

P3 的 `portrait-expressions.cjs` 檢查 24 組出門與返家、相遇與否不影響同一句的表情、七個返家階段及讀檔。搭配 `outing-text.cjs` 和 `five-transitions.cjs` 核對原文與過場。

## 橫向模式驗收 P8

執行 `node tests/landscape.cjs`，以 Chromium 檢查 960 × 540、1024 × 768、1280 × 800、1920 × 1080、2560 × 1440、2560 × 1080、1536 × 560、1366 × 768。客廳應等比置中，對話框不可溢出，外出行動回覆不能遮住時鐘或右側按鈕。閱讀中切換至 390 × 844 後再切回，核對段落及行動時間只結算一次。另測自動適應的寬、高和比例下限。

搭配 `living-room-dialogue.cjs`、`room-actions-feedback.cjs`、`outing-pause-return.cjs`、`outing-nap-qte.cjs`、`daily-lines.cjs` 和 `five-transitions.cjs` 檢查對白、行動和過場。

## 橫向手帳與換日過場 P7

執行 `node tests/landscape.cjs` 檢查四個手帳分頁、發現詳情、清晨空客廳、日結無獎勵及不安度不足時的排版。從日結進入窺探確認頁，在 960 × 540、390 × 844 和 1280 × 800 間切換，確認窺探與換日按鈕可用、開門後畫幅一致且只前進一天。搭配 `notebook.cjs`、`five-transitions.cjs`、`automatic-outing-scene.cjs`、`daily-lines.cjs` 及 `private-thoughts.cjs` 核對直向與既有劇情流程。

## 橫向標題、手機、討論區與結局 P6

執行 `node tests/landscape.cjs` 檢查標題按鈕、開場訊息、討論串與通話在直橫向切換時的接續，以及兩組結局選項、〈禮物〉手機訊息及四個結局的重看入口。搭配 `title-screen.cjs`、`opening-sequence.cjs`、`forum-ui.cjs`、`status-entry-call-wait.cjs` 和 `endings.cjs` 驗證手機版與原有流程。

## 橫向操作視窗 P5

執行 `node tests/landscape.cjs` 檢查設定與七個存檔位置、六項互動、八個指令、四張地點卡、骰面位置、投骰及外出操作。切換直橫向後應保留已輸入的方向和已選地點。執行 `node tests/outing-nap-qte.cjs` 檢查打瞌睡時橫向時鐘在左、直向時鐘在上，並核對時間結算及雨夜銜接。

## 橫向劇情播放 P4

執行 `node tests/landscape.cjs` 檢查橫向同居日記、回憶及 NSTORY 的閱讀區、跳過鍵、人物轉向、雨夜訊息與切換畫面時的閱讀位置。以 `cohab-water-scene.cjs`、`prologue-memories.cjs` 及 `nstory-integration.cjs` 核對手機、跳過、重看與讀檔銜接。

## 橫向畫面 P3

執行 `node tests/landscape.cjs`，檢查標題及客廳共用設定、全螢幕、重新載入、自動及手動切換、日曆置中、外出行動與窺探閱讀位置。另以 `title-screen.cjs`、`outing-pause-return.cjs`、`stage-four.cjs` 及 `private-thoughts.cjs` 核對既有流程。

## 過場與音訊 P1～P5

- `node tests/five-transitions.cjs`、`node tests/nstory-integration.cjs` 驗證出門、返家、短劇收尾、落瓣、讀檔與結算。
- `node tests/outing-choices.cjs` 比對兩種暗骰結果的三次碰撞時點和音量，並驗證手勢、重載、日結花束報告及固定日隱藏結果。
- `node tests/private-thoughts.cjs` 核對窺探提示、開門、剪影留白、氣泡和關閉流程。
- `node tests/stage-four.cjs` 核對第一至五階段 WebP 剪影、原色透明度及柔焦、減少動態效果、舊檔、讀檔及三句心聲在手機橫直向的顯示範圍。
- `node tests/game-audio.cjs` 驗證音樂切換、循環、靜音、音效和頁面重載。

## 中期製作驚喜及暫停提問

- `node tests/surprise.cjs` 檢查 6 月 9～23 日、提前換章、每日一次、五次完成、分段花費、18:00 減免與 19:30 仍收一朵、材料不足、四地返家結算、手帳、連點、舊檔零進度、18:00 停表、提前返家及手機觸控。
- `node tests/save-slots.cjs` 檢查各存檔的名字、匯出、匯入、日結心聲與重置進度，並驗證讀檔後當日不可重做。
- `node tests/deadline-return.cjs` 與 `node tests/endings.cjs` 核對兩項目標任一失敗優先進入〈離別〉、期限彩蛋與雨夜。
- `node tests/home-b1.cjs` 與 `node tests/five-transitions.cjs` 核對客廳日／月置中、兩個提問入口隱藏及問答紀錄保留。
- `node tests/game-audio.cjs` 核對製作時的紙張聲、逾時時鐘與 19:30 起的震動聲。

## 外出地點、花束及暗骰

執行 `node tests/outing-choices.cjs`、`node tests/outing-pause-return.cjs`，核對手機上滑、重載、額外互動、四地技能、跨日花束、五級兌現和雨夜前凍結。另執行 `node tests/calendar-progression.cjs` 核對四白兩黑起步、第五趟全黑及兩個期限日仍可擲出白面、舊檔額外名額與固定日兌現。睡前自動外出另見日結測試。

執行 `node tests/deadline-return.cjs` 核對兩個期限日的七句彩蛋、原有結局優先、讀檔續播、起疑、已結算獎勵、斷聯及雨夜接續。

# v2 日結回歸測試

`node tests/notebook.cjs` 核對同居手帳四頁、手機寬度、未解鎖內容保密、第 20 天期限、舊檔缺少日期及提早出門時重看。

`node tests/outing-pause-return.cjs` 同時核對外出留言牌的 D4 配色。`node tests/endings.cjs` 另驗證兩個決策畫面的選項配色一致，以及四種結局舊檔載入後的路線樣式。

`node tests/home-b1.cjs` 驗證 [D1 霧感奶茶首頁](../docs/home-design.md) 五種視窗尺寸、五個延伸介面、35 字對白、資訊對齊、提問入口、完成狀態、數字動態及場景切換。

`node tests/cohab-water-scene.cjs` 驗證同居日記提示卡、四種螢幕尺寸、入場防連點、跳過、新局七篇正文、讀檔與同居名額。
`node tests/prologue-memories.cjs` 核對事故開場及六篇回憶的 13 個定稿區塊、黑幕與通知銜接、單一「打開」入口、六篇剪影短劇、跳過、重播、讀檔及梳髮接續。
`node tests/title-screen.cjs` 驗證手機與桌面的標題頁、命名及返回、長名字排版、角色稱呼與演出識別、語言和設定、開始確認、最新及指定存檔、舊自動存檔與返回標題。

本測試使用 Playwright 與 Chromium，沒有錄影、截圖或實錄功能。只在本機 HTTP 伺服器運行，不存取正式遊戲或玩家存檔。

`node tests/game-audio.cjs` 驗證客廳、外出、同居、回憶及 NSTORY 配樂切換、回望降音量、劇情曲的循環點、解鎖與重看、日結及換日分別播放、音樂壓低與重載。

先提供可用的 `playwright` Node 模組與 Chromium，再執行：

```sh
node tests/calendar-progression.cjs
node tests/v2-sleep-rules.cjs
```

可用 `NODE_PATH` 指向既有 Playwright 安裝；`NTR_CHROMIUM_PATH` 指向瀏覽器。如未指定，優先使用 `/usr/bin/chromium`，否則使用 Playwright 已安裝的瀏覽器。

`NTR_TEST_ARTIFACT_DIR` 可指定 JSON 結果目錄，預設為系統暫存目錄。輸出包括測試結果及四種種子／互動安排的三十日觀察，不會輸出任何影片。

涵蓋十一階段單次相遇及零分推進、第五階段負差額、舊檔分數換算、前期連續推進及固定日期、電話接通及未接後重撥均不加親密度、互動 +6、睡覺不加分、舊存檔梳髮接續、〈戰隊英雄的早晨〉與坦白雙條件跳日、兩天斷聯、6 月 8 日正反例、可選互動、手動與自動外出去重、重載、舊檔計分遷移、共同生活解鎖閱讀、跨夜與暫行結局四。劇本資料與 `c98097c` 比較，確保沒有附帶重寫已批准內容。

三十日觀察中，達100不代表已完成未定案的方案C／後期排程；`finalReady=false` 是待決規則的證據，不能冒稱已完成 v2 全部驗收。

另外驗證自動行程回顧位於日結畫面之前、使用使用者原文、留宿不誤報回家、手動外出不顯示、未讀／已確認提示的存檔接續，以及舊出門前通知狀態的相容。

## 自動行程回顧演出

```sh
node tests/automatic-outing-scene.cjs
```

檢查普通自動回家視窗省略、必要原稿保留、返家原句與淡入／輕觸、鍵盤／焦點、手動回家不變、新舊存檔接續、跨夜、四種手機尺寸及減少動態效果。只有功能與DOM驗證，不截圖或錄影。

## 第五階段與〈戰隊英雄的早晨〉

```sh
node tests/stage5-zero.cjs
```

驗證第四階段完成後，S07 排隊、提示及播放期間均為安全日。完成或跳過後恢復相遇，手動及自動行程均可觸發第五階段。檢查既有第五階段存檔及舊局八篇的雨夜條件。

## 室內互動與回憶獎勵

`node tests/home-interaction-memories.cjs` 驗證六項互動的門檻與首次反應、回憶 ID、親密度單獨達標時不解鎖回憶、獨立次數、跨日與跳過門檻。包含 3～8 個方向指令、方向鍵／WASD／觸控、320px 寬度、輸錯及防連發、QTE 中途與完成動畫讀檔、取消、跳過的全項開放條件與 100 親密度例外，以及舊檔相容、同日梳髮接播、欲求度去重及強叔第 10 階段前置。只做瀏覽器操作與文字斷言。

## 最後回憶與梳髮獨立解鎖

```sh
node tests/hair-memory-gate.cjs
```

驗證同居解鎖即完成、舊局 100 點獨立解鎖梳髮、同日特例、回憶確認及舊檔保留；另以實際最有利行程及合併等價狀態的相遇／未遇分支模擬，核對 6 月 8 日期限、第九階段後凍結及 6 月 24 日雨夜。另以 `node tests/endings.cjs` 驗證 6 月 23 日七篇與八篇的分流、〈離別〉首句、讀檔及〈禮物〉銜接。

## 首兩篇討論串

```sh
node tests/forum-first-post.cjs
```

驗證〈我的人生是否完蛋了？〉五段原文與署名、第1天從外出客廳開啟、匿名討論區列表說明及讀檔保留已讀狀態，以及強叔階段帖的翌日發佈條件。另驗證〈又輸到血本無歸了〉五段原文與署名、標題、既有親密度／日期解鎖條件及讀檔。既有劇本比對排除已批准替換的 `CHAT-T0`、`CHAT-T1`，由本測試逐字驗證這兩篇。


## 匿名論壇版面與互動

```sh
node tests/forum-ui.cjs
```

檢查按發布由新至舊排列與讀後排序穩定、主帖／回覆分層、回覆跳轉、穩定的瀏覽數、存讀檔、主帖愛心與閱讀位置、返回列表定位、鍵盤操作及四種手機直橫向尺寸。另驗證外出客廳的按鈕順序、論壇首次進入耗時、離開後只顯示實際增加的不安度，以及同趟重開不重複加值。

## 小紅想法入口與外出時間

進入含舊地點的五個行程，檢查 14:00 起點、返家先起疑、F3 單扇家門、剪影、想法原地翻面、30／50 不安度門檻及睡後讀檔，以 `node tests/private-thoughts.cjs` 驗證。告白後八句輪替、直接閱讀及想法原文由 `endings.cjs` 核對。

## 逾時演出

`node tests/five-transitions.cjs` 另驗證早、中、後期晚歸時鐘與光影、門鎖及腳步聲次序、入場延時、讀檔與單次結算。

`node tests/overdue-scene.cjs` 檢查出門時階段、準時返家、雨夜後首次與重複逾時、打瞌睡跨時只計至 18:00、逾時致電可用、後續行動可返家、閱讀與演出讀檔，以及減少動態效果。

## 外出打瞌睡 QTE

`node tests/outing-nap-qte.cjs` 驗證桌面及手機的判定條寬度、金區居中、左右綠區、分期返家機率、30／60／90 分鐘推進、提早自行外出與遲到門檻、旁白獨立計次、光影變化及多門檻合併加值、單輪判定、防連按、閒置不推進、讀檔及普通返家和雨夜銜接。另驗證中央牌顯示實際推進時間，以及一般網址的「跳過 QTE（測試）」捷徑。

## 外出執拾房屋

`node tests/outing-cleaning.cjs` 驗證三處位置、九件定稿正文、分階段開放、同一地點的發現順序、每趟一次與整局不重複。另驗證手機直橫畫面中三張卡位於時鐘與操作按鈕之間、輕觸外圍取消、三段搜尋、九張 SVG 及結果置中、直接重看、舊檔、整理或閱讀中倒數歸零，以及告白後日談適用範圍。

## 小賴字體

`node tests/rounded-font.cjs` 阻擋所有外部字型服務，驗證原先混字的句子使用同一個本地小賴字體、常用檔優先載入、其他漢字按需載入完整檔，以及標題、對白、按鈕與日結共用字型。

`nstory-integration.cjs` 核對五篇 NSTORY，驗證雨夜首播及重看使用同一正文、舊檔續讀、翌晨 17 段返家對話及末段起疑。

## 回憶提示與正文分階段

`node tests/memory-notice.cjs` 驗證提示不顯示正文、只按繼續才開啟、翻面時隱藏正文、提示及正文讀檔接續、多篇解鎖順序、重看單次關閉，以及最後回憶的確認、梳髮事件前置及直接接播。另驗證手機橫直向及減少動態效果。

心聲氣泡隱藏標題但保留無障礙名稱。`node tests/nstory-integration.cjs` 驗證整句顯示、氣泡寬度、頭像定位、輕觸換句及讀檔接續。

回憶提示另驗證 照片、標題、篇名及底部按鈕的排列，確認畫面在手機直橫方向完整顯示，並確保提示上的篇名不會提前滿足最後回憶前置。

## 四條正式結局（2026-11-27）

`node tests/endings.cjs` 驗證最新結局正文、補齊的最終主帖與真相專屬後記、四個既有結局ID、共同前導門檻、否認與告白分開觸發、三天後日談、翌日離別、跳月與重載、手機氣泡、心聲順序及角色知情邊界。只做DOM／功能測試，不錄影。

先前測試的最終帖與結局資料比對由本測試接手；它也完整比對前十二篇帖及其餘主線／回憶／同居／返家資料，避免更新結局時附帶改稿。`v2-sleep-rules.cjs` 的失敗分支預期已由Day20暫行結局改為正式Day21告別，日結+2與主動互動+5的檢查不變。

2026-11-27 第三夜補充：`endings.cjs` 另驗證新增正文逐字一致、只在告白第三夜睡覺後觸發、無選項／角色確認、播放中逐段讀檔、完成後不重播、不進第四天，以及其餘三分支與三天日常資料不變。

## 連續開場（2026-11-28）

`node tests/opening-sequence.cjs` 驗證原文保留、黑底通知、訊息逐段與字數計時、防連點誤關、章節／旁述／入場／首句接續、演出操作鎖定、逐字補全文、各階段讀檔、重玩跳過及舊檔遷移，並檢查手機橫直向與減少動態效果。無截圖或錄影功能。其他劇本資料與 `22c1d7c` 完整比對。

## 五組過場（2026-11-28）

`node tests/five-transitions.cjs` 檢查離場／返場、日結換日、同居及回憶的自動過場流程與讀檔防重複。正文及數值陣列與 `97a55f8` 逐字比對，涵蓋日結一次發放、最後回憶有效確認、同居首句及提示不重播、手機橫直向與減少動態效果，不錄影。既有同居測試等候新增進場動畫完成，未放寬文本／門檻斷言。

最新回饋已移除過場加快入口；`five-transitions.cjs` 改驗證自動完成，另檢查不透明日結、日曆色帶圓角／多餘裝飾、返家對話框的隱藏及恢復，以及同居暗場中段切回客廳且不換日。

## 狀態頁進場與全屏電話

`node tests/room-actions-feedback.cjs` 包含 17:55 撥號跨時段、獨立致電、20%／40% 未接邊界、六組輪替、讀檔接續與防重開及不安度單次結算。

`node tests/status-entry-call-wait.cjs` 驗證白天時間條、舊狀態頁讀檔返回客廳、首次撥號等待、接通／未接聽、姓名與原文分行、逐字排版、禁止重看、手機版面與主線推進。

`node tests/room-actions-feedback.cjs` 驗證整框輕觸與鍵盤閱讀、定稿分段、輪替及同趟重看、實際不安度加值、讀檔接續與到達返家時刻後只返家一次。

出門前隱藏對話框與同居1.5秒退場另由 `five-transitions.cjs` 驗證：待離場讀檔仍隱藏、700毫秒仍在暗場前段、遮幕下切回客廳、約1.5秒完成，且日期／數值保持一致。

### 早晚對白與惡夢

`node tests/daily-lines.cjs` 直接測試輕觸、逐字播放、途中重載、日結、雨夜、惡夢後 2.7 秒清醒過場、窺探條件及 30 句問候及 4 句惡夢對白各自循環。其他需跨日的既有測試透過 `open-with-greetings.cjs` 自動點擊早晚及惡夢對白，保留原本的流程斷言。
