# 小多邊形戰記（Polytopia 風格網頁小遊戲）

## 本機測試
ES Modules 不能直接雙擊 index.html，請在專案資料夾執行：

    python -m http.server 8000

再開 http://localhost:8000

## 上線 GitHub Pages
1. 建立 repository，把本資料夾所有檔案放到根目錄並 push
2. Settings → Pages → Source 選 `main` / `/ (root)` → Save
3. 遊戲網址：https://bruce934music-create.github.io/PolyTopia-Web/

## 架構
- `main.js` 主程式，串接模組
- `modules/state.js` 狀態規格　`mapgen.js` 地圖　`rules.js` 規則　`economy.js` 收入與造兵
- `turn.js` 回合與勝負　`ai.js` 電腦　`render.js` 繪圖　`input.js` 點擊　`ui.js` 側邊欄
- `save.js` 存檔（自動存到瀏覽器 localStorage、匯出／匯入 .json 檔）
- `data/units.json` 單位數值

玩家與 AI 都送出相同格式的 action：move / attack / build / harvest / expand / endTurn。

## 版本紀錄
- V304：電腦變聰明 — 會找路繞過山和水、模擬「移動 × 攻擊」所有組合挑最好的、
  優先搶沒人守的城市、不擋在自己城裡；花錢有規劃（危險先造兵、優先蓋礦坑）。
  對戰測試：新「困難」對舊「困難」39 勝 0 敗
- V303：城市收入改為（等級 + 1）星；佔領最後一座敵城立即獲勝；地圖保證每座城市都走得到；
  自動存檔與「繼續上次遊戲」；匯出／匯入存檔檔案

## 下一步
科技樹（tech.js）、戰爭迷霧、攻擊傷害預覽、新單位（盾兵、投石車）、3～4 人模式、地圖大小選擇、動畫與音效。
