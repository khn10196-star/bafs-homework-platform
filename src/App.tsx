import React, { useState, useEffect, useCallback } from 'react';
import {
  GraduationCap,
  Camera,
  LayoutDashboard,
  Settings,
  Sparkles,
  Languages,
} from 'lucide-react';
import { AppLang, Assignment, Submission } from './types';
import {
  listAssignments,
  listSubmissions,
  getCloudSyncStatus,
  CloudSyncStatus,
} from './services/storageService';
import { getAIConfig, AIConfig } from './services/aiGrader';
import { getInitialLang, saveLang } from './utils/i18n';
import { StudentPortal } from './components/StudentPortal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const urlCode = new URLSearchParams(window.location.search).get('code') || '';
  const [lang, setLang] = useState<AppLang>(() => getInitialLang());
  const [mode, setMode] = useState<'student' | 'teacher'>('student');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(getCloudSyncStatus());
  const [aiConfig, setAiConfig] = useState<AIConfig>(() => getAIConfig());
  const [showSettings, setShowSettings] = useState(false);

  const loadData = useCallback(async () => {
    const [asg, subs] = await Promise.all([listAssignments(), listSubmissions()]);
    setAssignments(asg);
    setSubmissions(subs);
    setSyncStatus(getCloudSyncStatus());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang === 'en' ? 'en-HK' : 'zh-Hant-HK';
    document.title =
      lang === 'en'
        ? 'BAFS AI Homework Platform | CMACCK'
        : 'BAFS AI 功課批改平台 | CMACCK';
  }, [lang]);

  const syncLabel =
    lang === 'en'
      ? syncStatus === 'connected'
        ? 'Firebase Cloud Synced'
        : syncStatus === 'permission_denied'
        ? 'Firebase Locked (Local Cache)'
        : 'Local Demo Mode'
      : syncStatus === 'connected'
      ? 'Firebase 雲端已同步'
      : syncStatus === 'permission_denied'
      ? 'Firebase 權限待開啟（暫存本機）'
      : '示範預覽模式';

  const aiStatusLabel = aiConfig.apiKey
    ? lang === 'en'
      ? aiConfig.provider === 'vertex_express'
        ? `Express Mode Connected (${aiConfig.model})`
        : aiConfig.provider === 'openrouter'
        ? `OpenRouter Connected (${aiConfig.model})`
        : `AI Studio Connected (${aiConfig.model})`
      : aiConfig.provider === 'vertex_express'
      ? `Express Mode 已連線 (${aiConfig.model})`
      : aiConfig.provider === 'openrouter'
      ? `OpenRouter 已連線 (${aiConfig.model})`
      : `AI Studio 已連線 (${aiConfig.model})`
    : lang === 'en'
    ? 'No AI Key (Tap ⚙️ to Connect)'
    : '未設 AI 金鑰（按 ⚙️ 設定高精度 AI）';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 min-h-[64px] py-2 flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                {lang === 'en' ? 'BAFS AI Homework Platform' : 'BAFS AI 功課批改平台'}
              </h1>
              <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] text-slate-500 flex-wrap">
                <span
                  className={
                    syncStatus === 'permission_denied' ? 'text-amber-600 font-medium' : ''
                  }
                >
                  {syncLabel}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-indigo-600 font-medium">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  {aiStatusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center">
              <button
                type="button"
                onClick={() => setMode('student')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                  mode === 'student'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>{lang === 'en' ? 'Submit Homework' : '學生交功課'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('teacher')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                  mode === 'teacher'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{lang === 'en' ? 'Teacher Dashboard' : '老師後台與報告'}</span>
              </button>
            </div>

            {/* Global Language Switcher */}
            <div
              className="bg-slate-100 p-0.5 rounded-xl flex items-center border border-slate-200"
              role="group"
              aria-label={lang === 'en' ? 'Language Switcher' : '語言切換'}
            >
              <Languages className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1 hidden sm:inline shrink-0" />
              <button
                type="button"
                onClick={() => setLang('zh')}
                className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'zh'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                中文
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-1 rounded-lg text-xs font-bold transition ${
                  lang === 'en'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 shrink-0"
              title={lang === 'en' ? 'System & AI Settings' : '系統與 AI 引擎設定'}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-6">
        {mode === 'student' ? (
          <StudentPortal
            lang={lang}
            assignments={assignments}
            initialCode={urlCode}
            aiConfig={aiConfig}
            onOpenSettings={() => setShowSettings(true)}
            onSubmissionCreated={(sub) => {
              setSubmissions((prev) => [sub, ...prev]);
              setSyncStatus(getCloudSyncStatus());
            }}
          />
        ) : (
          <TeacherDashboard
            lang={lang}
            assignments={assignments}
            submissions={submissions}
            aiConfig={aiConfig}
            onOpenSettings={() => setShowSettings(true)}
            onRefresh={loadData}
          />
        )}
      </main>

      {showSettings && (
        <SettingsModal
          lang={lang}
          onClose={() => setShowSettings(false)}
          onSaved={() => setAiConfig(getAIConfig())}
        />
      )}
    </div>
  );
}
