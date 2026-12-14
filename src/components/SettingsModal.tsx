import React, { useState } from 'react';
import { X, KeyRound, Cloud, CheckCircle2, ShieldAlert, AlertTriangle } from 'lucide-react';
import { getSavedGeminiKey, saveGeminiKey } from '../services/aiGrader';
import { getCloudSyncStatus } from '../services/storageService';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const [apiKey, setApiKey] = useState(getSavedGeminiKey());
  const [saved, setSaved] = useState(false);
  const syncStatus = getCloudSyncStatus();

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
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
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
            {syncStatus === 'connected' && (
              <span className="text-emerald-700">
                已連線至 Firebase Realtime Database（跨裝置同步中）
              </span>
            )}
            {syncStatus === 'permission_denied' && (
              <span className="text-amber-700 inline-flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                Firebase 資料庫規則未開啟（暫存本機）
              </span>
            )}
            {syncStatus === 'local_only' && (
              <span className="text-amber-700">本地示範模式（LocalStorage）</span>
            )}
          </div>

          {syncStatus === 'connected' && (
            <p className="text-xs text-slate-600 leading-relaxed">
              所有功課、學生拍照原圖與 AI 批改記錄均會即時同步至{' '}
              <code>cmacck-bafs-homework</code> 的 Firebase Realtime Database（Spark 免費方案）。
            </p>
          )}

          {syncStatus === 'permission_denied' && (
            <div className="space-y-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
              <p>
                偵測到 Firebase Realtime Database 目前回傳 <code>Permission denied</code>（處於鎖定模式）。如要手機交功課後立即跨裝置同步到老師電腦，請於 Firebase Console → <strong>Realtime Database</strong> → <strong>規則</strong> 貼入以下測試規則並按「發佈」：
              </p>
              <pre className="bg-slate-900 text-emerald-300 p-2.5 rounded-lg overflow-x-auto font-mono text-[11px]">
{`{
  "rules": {
    ".read": true,
    ".write": true
  }
}`}
              </pre>
            </div>
          )}

          {syncStatus === 'local_only' && (
            <p className="text-xs text-slate-600 leading-relaxed">
              目前未設定 Firebase Realtime Database 連線，系統以本機瀏覽器儲存示範資料，讓老師可即時測試整個流程。
            </p>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <label className="block text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <KeyRound className="w-4 h-4 text-indigo-600" />
            Gemini Vision API Key（實測真實手寫相片批改用）
          </label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy...（留空則使用示範模擬批改）"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
          <div className="flex items-start gap-2 text-xs text-slate-500 bg-amber-50 border border-amber-100 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              此金鑰僅儲存在目前這部裝置的瀏覽器內作測試之用。正式公開給全班學生使用時，請透過專案內已預備的 Firebase Cloud Function（<code>/api/grade</code>）在伺服器端保護 API Key。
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
