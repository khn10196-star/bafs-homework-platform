import React, { useState } from 'react';
import { X, KeyRound, Cloud, CheckCircle2, ShieldAlert } from 'lucide-react';
import { getSavedGeminiKey, saveGeminiKey } from '../services/aiGrader';
import { isFirebaseConfigured } from '../services/storageService';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const [apiKey, setApiKey] = useState(getSavedGeminiKey());
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiKey(apiKey);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-900">平台連線與 AI 設定</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Cloud className="w-4 h-4 text-indigo-600" />
            資料庫狀態：
            {isFirebaseConfigured ? (
              <span className="text-emerald-700">已接駁 Firebase Firestore & Storage</span>
            ) : (
              <span className="text-amber-700">本地示範模式（LocalStorage）</span>
            )}
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isFirebaseConfigured
              ? '所有學生相片與批改記錄會即時同步至 Firebase 雲端資料庫。'
              : '目前未設定 .env 中的 Firebase 專案金鑰，系統以本機瀏覽器儲存示範資料，讓老師可即時測試整個流程。正式上線時只需填入 Firebase 設定並部署即可。'}
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <label className="block text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-indigo-600" />
            Gemini Vision API Key（選填，本地測試真實 AI 批改用）
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy...（留空則使用示範模擬批改或已部署的雲端代理）"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
          <div className="flex items-start gap-2 text-xs text-slate-500 bg-amber-50 border border-amber-100 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              此金鑰僅儲存在老師這部裝置的瀏覽器內作測試之用。正式公開給全班學生使用時，請透過專案內已預備的 Firebase Cloud Function（<code>/api/grade</code>）在伺服器端保護 API Key。
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
            >
              關閉
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-1.5"
            >
              {saved && <CheckCircle2 className="w-4 h-4" />}
              {saved ? '已儲存' : '儲存設定'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
