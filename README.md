# 《在嗎？》已讀老闆生存遊戲

週五晚上 18:03，你剛下班，老闆傳來「在嗎？」。撐到 23:59，守住週末。

手機優先的網頁小遊戲，單一 HTML 檔，免登入、免後端。直接打開 `index.html` 就能玩。

版號顯示在開始畫面最下面，改 `build.js` 的 `VERSION` 後重新產生。

## 開發

需要 Node.js 22 以上；畫面測試另外需要 Windows 版 Chrome。

| 位置 | 內容 |
|---|---|
| `src/events.js` | 劇本：事件、選項、對方反應 |
| `src/engine.js` | 數值規則、結局、指標與稱號 |
| `src/ui.js`、`src/style.css` | 介面 |
| `assets/` | 貼圖與劇情圖片 |
| `tools/` | 打法模擬、因果稽核、自動實玩 |

```bash
node build.js            # 改完 src 後重新產生 index.html
bash tools/check.sh      # 模擬與因果稽核，並更新稀有度比例
```

畫面上的稀有度比例來自電腦模擬，不是真實玩家統計。
