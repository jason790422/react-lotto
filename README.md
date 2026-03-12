# 🎱 威力彩號碼分析

從台灣彩券官方 API 抓取近五年歷史開獎資料，統計每個號碼的出現頻率，並推薦一組最常出現的號碼組合。

![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-7-646cff?style=flat-square&logo=vite)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## ✨ 功能

- 自動計算從五年前到今天的批次區間（每 6 個月一批）
- 直接從瀏覽器呼叫台灣彩券官方 API，無後端
- 主號碼（1–38）與特別號（Power Ball 1–8）頻率長條圖
- 推薦出現頻率最高的 6 個主號碼 ＋ 1 個特別號
- 即時顯示每批次抓取進度

---

## 🚀 本地啟動
```bash
git clone https://github.com/你的帳號/tw-lotto.git
cd tw-lotto
npm install
npm run dev
```

開啟瀏覽器前往 `http://localhost:5173`

---

## 📦 Build
```bash
npm run build
```

產出會在 `dist/` 資料夾，可直接部署到任何靜態托管服務。

---

## 🌐 部署

| 平台 | 方式 |
|------|------|
| **Vercel** | 連接 GitHub repo，自動部署 |
| **Netlify** | 拖拉 `dist/` 資料夾上傳 |
| **GitHub Pages** | 推 `dist/` 到 `gh-pages` branch |

---

## 📡 資料來源

[台灣彩券官方](https://www.taiwanlottery.com/) — 威力彩開獎結果

---

## ⚠️ 免責聲明

此工具純屬娛樂參考。樂透為完全隨機事件，歷史頻率**不影響**未來開獎結果。請理性購彩，量力而為。未滿 18 歲請勿購買彩券。

---

## License

MIT