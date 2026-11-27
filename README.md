# 小多邊形戰記（Polytopia 風格網頁小遊戲）

## 本機測試
ES Modules 不能直接雙擊 index.html，請在專案資料夾執行：

    python -m http.server 8000

再開 http://localhost:8000

## 上線 GitHub Pages
1. 建立 repository，把本資料夾所有檔案放到根目錄並 push
2. Settings → Pages → Source 選 `main` / `/ (root)` → Save
3. 幾分鐘後網址：https://bruce934music-create.github.io/PolyTopia-Web/

## 架構
- `main.js` 主程式，串接模組
- `modules/state.js` 狀態規格　`mapgen.js` 地圖　`rules.js` 規則　`economy.js` 收入與造兵
- `turn.js` 回合與勝負　`ai.js` 電腦　`render.js` 繪圖　`input.js` 點擊　`ui.js` 側邊欄
- `data/units.json` 單位數值

玩家與 AI 都送出相同格式的 action：move / attack / build / endTurn。

## 下一步
科技樹（tech.js）、BFS 路徑、單位治療、更多部落與地形規則。
