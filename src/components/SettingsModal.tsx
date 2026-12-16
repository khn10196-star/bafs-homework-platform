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
  Sparkles,
} from 'lucide-react';
import { AppLang } from '../types';
import {
  AIProvider,
  GradingMode,
  DEFAULT_MODELS,
  MODEL_OPTIONS,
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
  const [gradingMode, setGradingMode] = useState<GradingMode>(initial.gradingMode || 'two_stage');
  const [customModelMode, setCustomModelMode] = useState<boolean>(
    () => !MODEL_OPTIONS[initial.provider].some((m) => m.id === initial.model)
  );
  const [apiKey, setApiKey] = useState<string>(initial.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saved, setSaved] = useState(false);

  const syncStatus = getCloudSyncStatus();

  const handleProviderChange = (nextProvider: AIProvider) => {
    setProvider(nextProvider);
    setModel(DEFAULT_MODELS[nextProvider][0]);
    setCustomModelMode(false);
    setTestResult(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testAIConnection({ provider, apiKey, model, gradingMode }, lang);
      if (res.ok && res.usedModel && res.usedModel !== model) {
        setModel(res.usedModel);
        setCustomModelMode(!MODEL_OPTIONS[provider].some((m) => m.id === res.usedModel));
      }
      setTestResult({ ok: res.ok, message: res.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAIConfig({
      provider,
      apiKey,
      model: model.trim() || DEFAULT_MODELS[provider][0],
      gradingMode,
    });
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
            {isEn ? 'Database & High-Precision AI Settings' : '平台連線與高精度 AI 批改引擎設定'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Two-Stage Anti-Hallucination Banner */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 p-3.5 text-xs text-indigo-950 space-y-1.5 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 text-indigo-900">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
            {isEn
              ? 'Two-Stage Anti-Hallucination Pipeline (Accuracy-First, ~15–45s)'
              : '兩階段防幻覺批改流程（準確度優先，約需 15–45 秒）'}
          </div>
          <p>
            {isEn
              ? 'Stage 1 runs blind 2048px handwriting OCR without seeing model answers (marking blank/missing parts strictly as blank). Stage 2 applies deep reasoning against the Marking Scheme and verifies arithmetic. Students do NOT need API keys on their phones — you can batch-mark all uploaded photos right from the Teacher Dashboard!'
              : '步驟 1 在完全隱藏標準答案下進行 2048px 盲測逐字抄寫（無作答強制標記為空白）；步驟 2 再啟動深度推理核對評分準則與自動驗算總分。學生手機毋須輸入金鑰亦可直接拍照交功課，老師只需在自己電腦／iPad 填妥金鑰，即可於「老師後台」一鍵批量批改全班相片！'}
          </p>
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
                ? '1. Select AI Grading Engine (HK Direct Options First)'
                : '1. 選擇 AI 批改引擎（首兩項均支援香港免 VPN 直連）'}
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
                    Free Frontier Tier: Google Cloud Express Mode (HK Direct, No Credit Card, 90 Days)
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
                      </a>
                      .
                    </li>
                    <li>
                      Confirm <strong>Express Mode</strong> appears at top-left, then click{' '}
                      <strong>API Keys</strong> → <strong>Create API Key</strong>.
                    </li>
                    <li>
                      Select <code>gemini-3.1-pro-preview</code> (recommended stable Pro) or{' '}
                      <code>gemini-4-carbon</code> / <code>gemini-4-neon</code> below, test, and save.
                    </li>
                  </ol>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5">
                    Tip on <code>429</code> limits: Free Express Mode shares capacity during peak hours. Try selecting <code>gemini-2.5-flash</code> (Fixed 10 RPM) + Quota-Saver mode, or switch to OpenRouter (50 free/day vision models or US$5 credit for zero-429 flagship OCR).
                  </p>
                </>
              ) : (
                <>
                  <div className="font-bold text-indigo-950">
                    免費高階方案：Google Cloud Express Mode（香港免 VPN、免信用卡免費 90 日）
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
                      </a>
                      。
                    </li>
                    <li>
                      確認畫面左上角顯示 <strong>Express Mode</strong>，點選左邊選單{' '}
                      <strong>API Keys</strong> → <strong>Create API Key</strong>。
                    </li>
                    <li>
                      下方可選官方免費高階模型 <code>gemini-3.1-pro-preview</code>（推薦）或旗艦{' '}
                      <code>gemini-4-carbon</code>／<code>gemini-4-neon</code>，按「測試連線」確認後儲存。
                    </li>
                  </ol>
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-1.5">
                    如遇 <code>429</code> 限流提示：Express Mode 免費額度於繁忙時段較易飽和，可先改選固定 10 次/分鐘的 <code>gemini-2.5-flash</code> 並開啟「省額度嚴謹單步」，或轉用 OpenRouter（可先用每日 50 次免費視覺模型，或增值 US$5 徹底告別 429）。
                  </p>
                </>
              ))}

            {provider === 'openrouter' &&
              (isEn ? (
                <>
                  <div className="font-bold text-indigo-950">
                    OpenRouter HK Direct Guide (No VPN, Optional US$5 Cap)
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
                      and click <strong>Create Key</strong> (you can set a credit limit like US$5). Copy the key immediately when shown.
                    </li>
                    <li>
                      <strong>Important for Hong Kong:</strong> Anthropic (Claude), OpenAI (GPT), and Google Gemini endpoints return <code>403</code> on HK IPs. Pick an <strong>HK Direct</strong> model from the top of the list instead:
                      <ul className="list-disc pl-4 mt-1 space-y-0.5">
                        <li>
                          <strong>Free Trial (no card):</strong> <code>nvidia/nemotron-3.5-super-vl:free</code> or <code>meta/muse-ember-1.1:free</code>
                        </li>
                        <li>
                          <strong>Highest Accuracy Paid (~HK$0.03–0.08/paper, US$5 lasts 500–1,000+ papers):</strong> <code>qwen/qwen4-max</code>, <code>x-ai/grok-4.7</code>, <code>z-ai/glm-5.4</code>, or <code>deepseek/deepseek-v4.1-flash</code>
                        </li>
                      </ul>
                    </li>
                    <li>Paste your <code>sk-or-v1-...</code> key, click "Test Connection", and save.</li>
                  </ol>
                </>
              ) : (
                <>
                  <div className="font-bold text-indigo-950">
                    OpenRouter 香港免 VPN 實戰設定（可設 US$5 上限）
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
                      登入並按 <strong>Create Key</strong>（建議在 Credit limit 填 <code>5</code> 防超支），建好後立即複製整條金鑰。
                    </li>
                    <li>
                      <strong>香港地區必讀：</strong>Claude、GPT 及 Google Gemini 會被上游鎖區回傳 <code>403</code>。請選用清單頂部的<strong>「香港直連」</strong>模型：
                      <ul className="list-disc pl-4 mt-1 space-y-0.5">
                        <li>
                          <strong>免增值免費試用：</strong>揀 <code>nvidia/nemotron-3.5-super-vl:free</code> 或 <code>meta/muse-ember-1.1:free</code>
                        </li>
                        <li>
                          <strong>高精度旗艦（約 HK$0.03–0.08/份，US$5 夠改 500–1,000+ 份）：</strong>推薦 <code>qwen/qwen4-max</code>、<code>x-ai/grok-4.7</code>、<code>z-ai/glm-5.4</code> 或超抵 <code>deepseek/deepseek-v4.1-flash</code>
                        </li>
                      </ul>
                    </li>
                    <li>貼入 <code>sk-or-v1-...</code> 金鑰，按「測試連線」確認通過後儲存。</li>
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
                      Create a key at{' '}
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
                      建立金鑰（注意：香港 IP 直連會被封鎖，須於支援地區／VPN 下使用）。
                    </li>
                  </ol>
                </>
              ))}
          </div>

          {/* Model selector + Custom Model ID Option */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-slate-700">
                {isEn ? '2. Select Vision Reasoning Model' : '2. 選擇視覺推理模型'}
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = !customModelMode;
                  setCustomModelMode(next);
                  if (!next && !MODEL_OPTIONS[provider].some((m) => m.id === model)) {
                    setModel(DEFAULT_MODELS[provider][0]);
                  }
                  setTestResult(null);
                }}
                className="text-[11px] font-semibold text-indigo-700 hover:underline"
              >
                {customModelMode
                  ? isEn
                    ? 'Switch to Recommended List'
                    : '返回推薦模型清單'
                  : isEn
                  ? 'Custom Model ID (Optional)'
                  : '自訂模型 ID（選填）'}
              </button>
            </div>

            {customModelMode ? (
              <input
                type="text"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setTestResult(null);
                }}
                placeholder={
                  provider === 'openrouter'
                    ? 'e.g. qwen/qwen4-max'
                    : 'e.g. gemini-3.1-pro-preview'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-mono"
              />
            ) : (
              <select
                value={
                  MODEL_OPTIONS[provider].some((m) => m.id === model)
                    ? model
                    : DEFAULT_MODELS[provider][0]
                }
                onChange={(e) => {
                  setModel(e.target.value);
                  setTestResult(null);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
              >
                {MODEL_OPTIONS[provider].map((m) => (
                  <option key={m.id} value={m.id}>
                    {isEn ? m.labelEn : m.labelZh} — [{m.id}]
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Grading Mode Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {isEn ? '2b. Grading Mode (Accuracy vs Rate-Limit Quota)' : '2b. 批改模式（準確度 vs 限流額度平衡）'}
            </label>
            <div className="grid sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setGradingMode('two_stage');
                  setTestResult(null);
                }}
                className={`text-left px-3 py-2 rounded-xl border text-xs transition ${
                  gradingMode === 'two_stage'
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-950 ring-1 ring-indigo-500 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                }`}
              >
                <div>
                  {isEn ? 'Two-Stage Anti-Hallucination' : '極致兩階段防幻覺'}
                </div>
                <div className="text-[11px] font-normal opacity-80 mt-0.5">
                  {isEn ? 'Most accurate • 2 API calls' : '最準・每份 2 次呼叫'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGradingMode('single_strict');
                  setTestResult(null);
                }}
                className={`text-left px-3 py-2 rounded-xl border text-xs transition ${
                  gradingMode === 'single_strict'
                    ? 'bg-indigo-50 border-indigo-500 text-indigo-950 ring-1 ring-indigo-500 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                }`}
              >
                <div>
                  {isEn ? 'Quota-Saver Strict Single-Pass' : '省額度嚴謹單步'}
                </div>
                <div className="text-[11px] font-normal opacity-80 mt-0.5">
                  {isEn ? 'Half 429 risk • 1 API call' : '減半 429・每份 1 次呼叫'}
                </div>
              </button>
            </div>
          </div>

          {/* API Key Input with Eye Toggle + Test Button */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isEn
                ? '3. Enter API Key (Leave blank to upload photos for teacher-side AI marking)'
                : '3. 輸入 API Key（留空則學生僅可上傳相片，由老師後台批改）'}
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
                  Your API key is stored only in this browser. Students never need your key to upload photos — you can keep your key on your own computer/iPad and click Batch AI Mark in the Teacher Dashboard.
                </>
              ) : (
                <>
                  此金鑰只儲存於目前裝置的瀏覽器內。學生手機上載功課毋須輸入老師的金鑰，老師只需在自己電腦或 iPad 儲存金鑰，即可於「老師後台」一鍵批量批改，安全又省心。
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
