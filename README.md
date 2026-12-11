# BAFS AI 功課提交與即時批改平台（CMACCK）

為中學生與老師設計的 **手機／iPad 拍照交功課 + Gemini Vision AI 即時批改 + 全班報告** 網頁平台，專為 **HKDSE BAFS 基本會計題目** 及 **商業管理短答題** 優化。

## 核心功能
1. **學生端（免註冊快速模式）**：
   - 掃描老師投影的 QR Code 或輸入功課碼（如 `BAFS-4A-01`）
   - 選擇班別、輸入學號與姓名
   - 直接以手機／iPad 後置相機拍攝多頁功課（自動於裝置端壓縮加快上傳）
   - 提交後數秒內顯示 **AI 逐題批改結果**，清晰指出「哪裏做錯了」、辨識到的手寫內容與標準答案要點
2. **老師管理後台**：
   - 建立新功課、設定題型（基本會計／商業管理短答／綜合）與標準答案（Marking Scheme），自動產生功課碼與課室投影 QR Code
   - 檢視所有學生提交清單、並排查看功課原圖與 AI 批改記錄
   - 支援老師手動覆核、調整分數與補充老師評語
3. **全班表現報告**：
   - 自動統計提交率、平均分、及格率、最高／最低分
   - 逐題得分率進度條、常見錯處摘要、全班高頻失分 BAFS 概念與需跟進學生名單
   - 一鍵匯出 **Excel（`.xlsx`）** 三分頁報表及 **列印／另存 PDF**

## 本機開發與即時試用
```bash
npm install
npm run dev
```
> 未填寫 Firebase 設定前，系統會自動以 **本地示範模式** 啟動並預載 2 份 BAFS 範例功課與 4 份批改記錄；老師亦可點擊右上角「設定（齒輪）」輸入 Gemini API Key 立即測試真實手寫批改。

## 部署至 Firebase（正式公開給學生使用）
> **安全隔離提醒**：請於 Firebase Console 建立一個**全新的獨立專案**（例如 `cmacck-bafs-homework`），切勿覆蓋現有的 `bafs-classify-race` 或 `cmacck-live-quiz`。

1. 複製環境變數範本並填入新 Firebase 專案的 Web App 設定：
   ```bash
   cp .env.example .env
   ```
2. 登入並綁定新 Firebase 專案：
   ```bash
   firebase login
   firebase use --add
   ```
3. 安裝 Cloud Functions 依賴並於伺服器端安全設定 Gemini API Key（不會暴露於前端）：
   ```bash
   npm --prefix functions install
   firebase functions:secrets:set GEMINI_API_KEY
   ```
4. 建置並一鍵部署 Hosting、Firestore 規則、Storage 規則與香港區 Gemini 批改 Function：
   ```bash
   npm run build
   firebase deploy
   ```
