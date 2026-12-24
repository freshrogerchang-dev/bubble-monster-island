# 泡泡怪獸島

**[打開遊戲](https://freshrogerchang-dev.github.io/bubble-monster-island/)**（手機、平板、電腦都可以）｜[更新紀錄](CHANGELOG.md)

給 ASD 孩子玩的 2D 小遊戲。孩子看到的字都有注音，也都有圖和語音。練習四件事：

1. **環境覺察**：注意到聲音、變化，和別人在看什麼。
2. **表達情緒和需求**：用圖卡說「我很生氣，我要幫忙」，遊戲真的會照做。
3. **看懂別人的情緒**：先看對方的臉，再選合適的做法。
4. **生活情境**：小鎮有 10 個地方、53 個情境題，每題都有小短片。

這是練習工具，不是治療，不宣稱療效。紀錄只存在裝置，沒有帳號、伺服器、追蹤、麥克風或相機。

## 在手機或平板上玩

1. 用 Safari（iPhone、iPad）或 Chrome（Android）打開上面的網址。
2. 想要像 App 一樣使用：選「分享」或選單裡的「加入主畫面」。
3. 開過一次以後，沒有網路也能玩。

不想用公開網址時，在電腦執行 `npm install` 和 `npm run play`，手機連同一個 Wi-Fi，再打開 `Network` 那一行的網址。

## 孩子怎麼玩

- 戳泡泡，得到數字果凍。點果凍會數數；連點兩下拆開；拖到另一個上面就合併。
- 島上有動靜時，點那個地方。
- 點左邊的小鎮按鈕，選一個地方，看短片，再選「波波可以怎麼做」。選了不合適的做法，會看到別人的反應，然後再選一次。
- 看小動畫。看過的可以點小電視重看。
- 左上角的對話框是「我要說」，隨時可以按。

## 大人

- 右上角「⋯」長按 2 秒進入家長區。那裡可以關閉文字和注音，也可以看小鎮每一題的紀錄。
- 小鎮預設只出現符合現在季節的題目。家長區可以改成不分季節。
- 換成爸媽的聲音：把錄音放到 `src/assets/voice/<代號>.mp3`。代號在 `src/data/lines.ts`，例如 `cry.mp3`。
- 換成真實音效：把檔案放到 `src/assets/sfx/<名稱>.mp3`，例如 `bark.mp3`、`knock.mp3`、`rain.mp3`。

## 開發

| 指令 | 用途 |
|---|---|
| `npm run dev` | 開發 |
| `npm run typecheck`、`npm run lint`、`npm test`、`npm run build` | 基本檢查 |
| `npm run check:browser` | 用 Chrome 自動玩過全部流程（先執行 `npm run play`） |

`node tools/town.mjs` 會自動玩完小鎮 53 題。改了孩子會看到的句子以後，執行 `node tools/zhuyin.mjs` 重新產生注音，再執行 `node tools/voice.mjs missing` 看哪些句子還沒有錄音。

檢查用網址參數：`?event=cry` 指定第一件事，`?town=home.bedtime` 直接玩小鎮的一題，`?speed=6` 加速。

推到 `main` 後，GitHub Actions 會先檢查，通過才更新公開網址。

試玩紀錄請放在 `docs/private/`。這個資料夾不會上傳，請不要把孩子的個人資料寫進其他檔案。
