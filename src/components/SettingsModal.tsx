import React, { useState } from 'react';
import {
  X,
  KeyRound,
  Cloud,
  CheckCircle2,
  ShieldAlert,
  AlertTriangle,
  Eye,
  EyeOff,
  FlaskConical,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { AppLang } from '../types';
import {
  AIProvider,
  DEFAULT_MODELS,
  getProviderLabel,
  getAIConfig,
  saveAIConfig,
  testAIConnection,
} from '../services/aiGrader';
import { getCloudSyncStatus } from '../services/storageService';

interface SettingsModalProps {
  lang: AppLang;
  onClose: () => void;
  onSaved?: () => void;
}

const PROVIDERS: AIProvider[] = ['vertex_express', 'openrouter', 'ai_studio'];

export const SettingsModal: React.FC<SettingsModalProps> = ({ lang, onClose, onSaved }) => {
  const isEn = lang === 'en';
  const initial = getAIConfig();
  const [provider, setProvider] = useState<AIProvider>(initial.provider);
  const [model, setModel] = useState<string>(initial.model);
  const [apiKey, setApiKey] = useState<string>(initial.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saved, setSaved] = useState(false);

  const syncStatus = getCloudSyncStatus();

  const handleProviderChange = (nextProvider: AIProvider) => {
    setProvider(nextProvider);
    setModel(DEFAULT_MODELS[nextProvider][0]);
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testAIConnection({ provider, apiKey, model }, lang);
      if (res.ok && res.usedModel && res.usedModel !== model) {
        setModel(res.usedModel);
      }
      setTestResult({ ok: res.ok, message: res.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAIConfig({ provider, apiKey, model });
    onSaved?.();
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-900">
            {isEn ? 'Database & AI Engine Settings' : '平台連線與 AI 批改引擎設定'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Firebase Realtime Database Status */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 font-bold text-slate-800 flex-wrap">
            <Cloud className="w-4 h-4 text-indigo-600" />
            {isEn ? 'Database Status:' : '資料庫狀態：'}
            {syncStatus === 'connected' && (
              <span className="text-emerald-700">
                {isEn
                  ? 'Connected to Firebase Realtime Database (Cross-Device Sync)'
                  : '已連線至 Firebase Realtime Database（跨裝置同步中）'}
              </span>
            )}
            {syncStatus === 'permission_denied' && (
              <span className="text-amber-700 inline-flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                {isEn
                  ? 'Firebase Rules Locked (Local Cache Only)'
                  : 'Firebase 資料庫規則未開啟（暫存本機）'}
              </span>
            )}
            {syncStatus === 'local_only' && (
              <span className="text-amber-700">
                {isEn ? 'Local Demo Mode (LocalStorage)' : '本地示範模式（LocalStorage）'}
              </span>
            )}
          </div>

          {syncStatus === 'connected' && (
            <p className="text-xs text-slate-600 leading-relaxed">
              {isEn ? (
                <>
                  All assignments, uploaded photos, and AI marking logs sync automatically to{' '}
                  <code>cmacck-bafs-homework</code> on Firebase Realtime Database (Spark free tier).
                </>
              ) : (
                <>
                  所有功課、學生拍照原圖與 AI 批改記錄均會即時同步至{' '}
                  <code>cmacck-bafs-homework</code> 的 Firebase Realtime Database（Spark 免費方案）。
                </>
              )}
            </p>
          )}

          {syncStatus === 'permission_denied' && (
            <div className="space-y-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3 leading-relaxed">
              <p>
                {isEn ? (
                  <>
                    Firebase Realtime Database returned <code>Permission denied</code>. Open Firebase Console → <strong>Realtime Database</strong> → <strong>Rules</strong>, paste these test rules, and publish:
                  </>
                ) : (
                  <>
                    偵測到 Firebase Realtime Database 目前回傳 <code>Permission denied</code>（處於鎖定模式）。請於 Firebase Console → <strong>Realtime Database</strong> → <strong>規則</strong> 貼入以下測試規則並按「發佈」：
                  </>
                )}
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
              {isEn
                ? 'Firebase Realtime Database is not configured; sample data is saved locally in your browser.'
                : '目前未設定 Firebase Realtime Database 連線，系統以本機瀏覽器儲存示範資料。'}
            </p>
          )}
        </div>

        {/* AI Provider Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-800 mb-2 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-indigo-600" />
              {isEn
                ? '1. Select AI Grading Engine (First option recommended in HK)'
                : '1. 選擇 AI 批改引擎（香港地區推薦選首項）'}
            </label>
            <div className="grid gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProviderChange(p)}
                  className={`text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition flex items-center justify-between ${
                    provider === p
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-900 ring-1 ring-indigo-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                  }`}
                >
                  <span>{getProviderLabel(p, lang)}</span>
                  {provider === p && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Step-by-step guide */}
          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3.5 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            {provider === 'vertex_express' &&
              (isEn ? (
                <>
                  <div className="font-bold text-indigo-950">
                    How to get a free Google Cloud Express Mode Key (HK Direct, No Credit Card):
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Sign in with a <strong>personal Gmail not previously used on Google Cloud</strong> at{' '}
                      <a
                        href="https://console.cloud.google.com/vertex-ai"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        console.cloud.google.com/vertex-ai
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      (no billing card needed, 90-day free trial, works directly in Hong Kong).
                    </li>
                    <li>
                      Confirm <strong>Express Mode</strong> appears at the top-left, then click{' '}
                      <strong>API Keys</strong> → <strong>Create API Key</strong>.
                    </li>
                    <li>Paste the key below, click "Test Connection", then click "Save Settings".</li>
                  </ol>
                </>
              ) : (
                <>
                  <div className="font-bold text-indigo-950">
                    點樣免費拎 Google Cloud Express Mode Key（香港免 VPN、免信用卡）：
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      用<strong>未曾開通 Google Cloud 的個人 Gmail</strong> 打開{' '}
                      <a
                        href="https://console.cloud.google.com/vertex-ai"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        console.cloud.google.com/vertex-ai
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      （免信用卡、免費 90 日、香港直連免 VPN）。
                    </li>
                    <li>
                      確認畫面左上角顯示 <strong>Express Mode</strong>，點選左邊選單{' '}
                      <strong>API Keys</strong> → <strong>Create API Key</strong>。
                    </li>
                    <li>複製金鑰貼入下方，按「測試連線」確認通過後按「儲存設定」。</li>
                  </ol>
                </>
              ))}

            {provider === 'openrouter' &&
              (isEn ? (
                <>
                  <div className="font-bold text-indigo-950">
                    How to use OpenRouter (HK Direct Backup):
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Sign in at{' '}
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        openrouter.ai/keys
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      and click <strong>Create Key</strong> (works directly in Hong Kong).
                    </li>
                    <li>
                      Supports free vision models or pay-as-you-go{' '}
                      <code>google/gemini-2.5-flash</code> (under HK$0.01 per submission).
                    </li>
                    <li>Paste your <code>sk-or-v1-...</code> key, test connection, and save.</li>
                  </ol>
                </>
              ) : (
                <>
                  <div className="font-bold text-indigo-950">
                    點樣用 OpenRouter（香港免 VPN 備用，如個人 Gmail 曾開通 Google Cloud 適用）：
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      打開{' '}
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        openrouter.ai/keys
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      登入並按 <strong>Create Key</strong>（香港直連免 VPN）。
                    </li>
                    <li>
                      支援免費視覺模型或以極低成本使用 <code>google/gemini-2.5-flash</code>（每份功課少於 HK$0.01）。
                    </li>
                    <li>貼入 <code>sk-or-v1-...</code> 金鑰，按「測試連線」後儲存。</li>
                  </ol>
                </>
              ))}

            {provider === 'ai_studio' &&
              (isEn ? (
                <>
                  <div className="font-bold text-indigo-950">
                    Google AI Studio (Supported Regions / Non-HK IP Only):
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      Create a free key at{' '}
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        aistudio.google.com/apikey
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      (blocked directly from Hong Kong IPs; requires a supported region or VPN).
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <div className="font-bold text-indigo-950">
                    Google AI Studio（須於支援地區／非香港 IP 使用）：
                  </div>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>
                      打開{' '}
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-700 underline inline-flex items-center gap-0.5 font-semibold"
                      >
                        aistudio.google.com/apikey
                        <ExternalLink className="w-3 h-3" />
                      </a>{' '}
                      建立免費金鑰（注意：香港 IP 直連會被封鎖，須於支援地區／VPN 下使用）。
                    </li>
                  </ol>
                </>
              ))}
          </div>

          {/* Model selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isEn ? '2. Select Model' : '2. 選擇模型'}
            </label>
            <select
              value={model}
              onChange={(e) => {
                setModel(e.target.value);
                setTestResult(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono"
            >
              {Array.from(new Set([model, ...DEFAULT_MODELS[provider]])).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* API Key Input with Eye Toggle + Test Button */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isEn
                ? '3. Enter API Key (leave blank to use Demo AI Simulator)'
                : '3. 輸入 API Key（留空則使用內置模擬 AI 示範）'}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setTestResult(null);
                  }}
                  placeholder={
                    provider === 'openrouter'
                      ? 'sk-or-v1-...'
                      : isEn
                      ? 'Paste Express Mode API Key (e.g. AQ... or AIza...)'
                      : '貼上 Express Mode API Key（如 AQ... 或 AIza...）'
                  }
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                  title={
                    showKey
                      ? isEn
                        ? 'Hide key'
                        : '隱藏金鑰'
                      : isEn
                      ? 'Show key'
                      : '顯示金鑰'
                  }
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="button"
                disabled={testing || !apiKey.trim()}
                onClick={handleTest}
                className="px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 disabled:opacity-50 text-indigo-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 shrink-0"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FlaskConical className="w-4 h-4" />
                )}
                {isEn ? 'Test Connection' : '測試連線'}
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-2.5 rounded-xl p-3 text-xs leading-relaxed border ${
                  testResult.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-medium'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {testResult.ok ? '✅ ' : '❌ '}
                {testResult.message}
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-500 bg-amber-50 border border-amber-100 rounded-xl p-3">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              {isEn ? (
                <>
                  This key is stored only in this device&apos;s browser for testing. Before opening to an entire class publicly, protect the API key server-side via the included Firebase Cloud Function (<code>/api/grade</code>).
                </>
              ) : (
                <>
                  此金鑰僅儲存在目前這部裝置的瀏覽器內作測試之用。正式公開給全班學生使用時，可透過專案內的 Firebase Cloud Function（<code>/api/grade</code>）在伺服器端保護 API Key。
                </>
              )}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
            >
              {isEn ? 'Close' : '關閉'}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-1.5"
            >
              {saved && <CheckCircle2 className="w-4 h-4" />}
              {saved
                ? isEn
                  ? 'Saved'
                  : '已儲存'
                : isEn
                ? 'Save Settings'
                : '儲存設定'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
