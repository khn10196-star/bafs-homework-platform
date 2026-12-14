import React, { useState, useEffect, useCallback } from 'react';
import { GraduationCap, Camera, LayoutDashboard, Settings, Sparkles } from 'lucide-react';
import { Assignment, Submission } from './types';
import {
  listAssignments,
  listSubmissions,
  getCloudSyncStatus,
  CloudSyncStatus,
} from './services/storageService';
import { getAIConfig, AIConfig } from './services/aiGrader';
import { StudentPortal } from './components/StudentPortal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const urlCode = new URLSearchParams(window.location.search).get('code') || '';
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

  const syncLabel =
    syncStatus === 'connected'
      ? 'Firebase 雲端已同步'
      : syncStatus === 'permission_denied'
      ? 'Firebase 權限待開啟（暫存本機）'
      : '示範預覽模式';

  const aiStatusLabel = aiConfig.apiKey
    ? aiConfig.provider === 'vertex_express'
      ? `Express Mode 已連線 (${aiConfig.model})`
      : aiConfig.provider === 'openrouter'
      ? `OpenRouter 已連線 (${aiConfig.model})`
      : `AI Studio 已連線 (${aiConfig.model})`
    : '內置模擬 AI（按設定接駁免費 Express Mode）';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                BAFS AI 功課批改平台
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                <span
                  className={
                    syncStatus === 'permission_denied' ? 'text-amber-600 font-medium' : ''
                  }
                >
                  {syncLabel}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-indigo-600 font-medium">
                  <Sparkles className="w-3 h-3" />
                  {aiStatusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center">
              <button
                type="button"
                onClick={() => setMode('student')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                  mode === 'student'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="w-4 h-4" />
                學生交功課
              </button>
              <button
                type="button"
                onClick={() => setMode('teacher')}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition ${
                  mode === 'teacher'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                老師後台與報告
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600"
              title="系統與 AI 引擎設定"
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
            assignments={assignments}
            initialCode={urlCode}
            onSubmissionCreated={(sub) => {
              setSubmissions((prev) => [sub, ...prev]);
              setSyncStatus(getCloudSyncStatus());
            }}
          />
        ) : (
          <TeacherDashboard
            assignments={assignments}
            submissions={submissions}
            onRefresh={loadData}
          />
        )}
      </main>

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onSaved={() => setAiConfig(getAIConfig())}
        />
      )}
    </div>
  );
}
