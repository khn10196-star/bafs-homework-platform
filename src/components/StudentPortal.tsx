import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  ImagePlus,
  Send,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Trash2,
  Sparkles,
  BookOpen,
  RotateCcw,
  Loader2,
  FileText,
  Info,
  Shuffle,
  ShieldCheck,
} from 'lucide-react';
import { Assignment, Submission } from '../types';
import { compressHomeworkImage, CompressedImage } from '../utils/imageUtils';
import { gradeHomeworkWithAI } from '../services/aiGrader';
import {
  saveSubmission,
  uploadHomeworkImages,
  getCloudSyncStatus,
} from '../services/storageService';

interface StudentPortalProps {
  assignments: Assignment[];
  initialCode?: string;
  onSubmissionCreated: (submission: Submission) => void;
}

const CLASSES = [
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D',
];

const ANIMAL_ALIASES = [
  { emoji: '🐻', name: '熊熊' },
  { emoji: '🐶', name: '狗狗' },
  { emoji: '🦈', name: '鯊鯊' },
  { emoji: '🐱', name: '貓貓' },
  { emoji: '🐰', name: '兔兔' },
  { emoji: '🦊', name: '狐狐' },
  { emoji: '🐯', name: '虎虎' },
  { emoji: '🦁', name: '獅獅' },
  { emoji: '🦆', name: '鴨鴨' },
  { emoji: '🐸', name: '蛙蛙' },
  { emoji: '🐢', name: '龜龜' },
  { emoji: '🐳', name: '鯨鯨' },
  { emoji: '🐬', name: '豚豚' },
  { emoji: '🦌', name: '鹿鹿' },
  { emoji: '🐑', name: '羊羊' },
  { emoji: '🐺', name: '狼狼' },
  { emoji: '🐘', name: '象象' },
  { emoji: '🐝', name: '蜂蜂' },
  { emoji: '🦅', name: '鷹鷹' },
  { emoji: '🐲', name: '龍龍' },
] as const;

export const StudentPortal: React.FC<StudentPortalProps> = ({
  assignments,
  initialCode = '',
  onSubmissionCreated,
}) => {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [displayLang, setDisplayLang] = useState<'bilingual' | 'zh' | 'en'>('bilingual');
  const [studentClass, setStudentClass] = useState('4A');
  const [studentAlias, setStudentAlias] = useState('');
  const [photos, setPhotos] = useState<CompressedImage[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [resultSubmission, setResultSubmission] = useState<Submission | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const hasAutoSelectedRef = useRef(Boolean(initialCode.trim()));

  // Auto-select the newest active assignment (BAFS-BM-01) when opening without ?code=
  useEffect(() => {
    if (!hasAutoSelectedRef.current && !codeInput.trim() && assignments.length > 0) {
      const firstActive = assignments.find((a) => a.isActive);
      if (firstActive) {
        hasAutoSelectedRef.current = true;
        setCodeInput(firstActive.code);
      }
    }
  }, [assignments, codeInput]);

  useEffect(() => {
    const trimmed = codeInput.trim().toUpperCase();
    if (!trimmed) {
      setSelectedAssignment(null);
      return;
    }
    const found = assignments.find((a) => a.code.toUpperCase() === trimmed && a.isActive);
    setSelectedAssignment(found || null);
    if (found) {
      setStudentClass(found.targetClass);
    }
  }, [codeInput, assignments]);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    setIsCompressing(true);
    try {
      const compressed: CompressedImage[] = [];
      for (const file of Array.from(files)) {
        if (photos.length + compressed.length >= 6) {
          setErrorMsg('每份功課最多可上傳 6 張相片。');
          break;
        }
        const img = await compressHomeworkImage(file);
        compressed.push(img);
      }
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '處理相片時發生錯誤');
    } finally {
      setIsCompressing(false);
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!selectedAssignment) {
      setErrorMsg('請先輸入有效的功課碼，或點選下方開放中的功課。');
      return;
    }
    if (!studentAlias) {
      setErrorMsg('請從下方 20 個小動物代號中選擇一個。');
      return;
    }
    if (photos.length === 0) {
      setErrorMsg('請先用手機／iPad 拍攝或上傳最少一張功課相片。');
      return;
    }

    setIsSubmitting(true);
    try {
      const submissionId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const grading = await gradeHomeworkWithAI(selectedAssignment, photos);
      const storedUrls = await uploadHomeworkImages(
        selectedAssignment.code,
        submissionId,
        photos.map((p) => p.dataUrl)
      );

      const submission: Submission = {
        id: submissionId,
        assignmentId: selectedAssignment.id,
        assignmentCode: selectedAssignment.code,
        studentClass,
        studentNo: '',
        studentName: studentAlias,
        images: storedUrls,
        submittedAt: new Date().toISOString(),
        grading,
      };

      await saveSubmission(submission);
      onSubmissionCreated(submission);
      setResultSubmission(submission);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI 批改失敗，請稍後重試。');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForNext = () => {
    setResultSubmission(null);
    setPhotos([]);
    setErrorMsg('');
  };

  if (resultSubmission) {
    const { grading } = resultSubmission;
    const pct = grading.maxScore > 0 ? Math.round((grading.totalScore / grading.maxScore) * 100) : 0;
    const badgeColor =
      pct >= 80
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : pct >= 50
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : 'bg-rose-50 border-rose-200 text-rose-800';
    const syncStatus = getCloudSyncStatus();

    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-10">
        {grading.gradedBy === 'demo-simulator' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              目前為模擬 AI 示範模式（未讀取相片內手寫字跡）。如需真實辨識手寫並即時核對答案，請點右上角「⚙️ 設定」填入免費 Google Cloud Express Mode Key（香港免 VPN）。
            </div>
          </div>
        )}

        {syncStatus === 'permission_denied' && (
          <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-700">
            提示：批改結果已顯示，但 Firebase 資料庫目前為鎖定模式，記錄僅暫存於本機。
          </div>
        )}

        <div className={`rounded-2xl border p-5 shadow-sm ${badgeColor}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-80">
                <Sparkles className="w-3.5 h-3.5" />
                {grading.gradedBy !== 'demo-simulator'
                  ? `AI 即時批改完成（${grading.gradedBy}）`
                  : '模擬 AI 批改結果（示範模式）'}
              </span>
              <h2 className="text-xl font-bold mt-1">
                {resultSubmission.studentClass} {resultSubmission.studentName}
              </h2>
              <p className="text-sm opacity-90 mt-0.5">{selectedAssignment?.title}</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-3xl font-extrabold">
                {grading.totalScore}
                <span className="text-base font-medium opacity-75"> / {grading.maxScore}</span>
              </div>
              <div className="text-xs font-semibold mt-0.5">得分率 {pct}%</div>
            </div>
          </div>

          <div className="mt-4 bg-white/80 rounded-xl p-3.5 text-sm text-slate-800 leading-relaxed">
            <strong className="block text-slate-900 mb-1">AI 整體評語：</strong>
            {grading.overallFeedback}
          </div>

          {(grading.strengths.length > 0 || grading.weaknesses.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-3 mt-3 text-xs">
              {grading.strengths.length > 0 && (
                <div className="bg-white/75 rounded-xl p-3 text-emerald-900">
                  <div className="font-bold mb-1">做得好的地方</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {grading.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {grading.weaknesses.length > 0 && (
                <div className="bg-white/75 rounded-xl p-3 text-rose-900">
                  <div className="font-bold mb-1">需要改正的重點</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {grading.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            逐題批改與錯處分析
          </h3>
          {grading.questions.map((q, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {q.status === 'correct' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  {q.status === 'partial' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                  {q.status === 'wrong' && <XCircle className="w-5 h-5 text-rose-600" />}
                  <span className="font-bold text-slate-900">{q.questionNo}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {q.bafsConceptTag}
                  </span>
                </div>
                <span className="text-sm font-bold text-slate-800">
                  {q.score} / {q.maxScore} 分
                </span>
              </div>

              <div className="text-xs bg-slate-50 rounded-lg p-2.5 text-slate-700">
                <span className="font-semibold text-slate-500">AI 辨識到的作答：</span>
                {q.studentAnswerRecognized}
              </div>

              <div
                className={`text-sm rounded-lg p-3 leading-relaxed ${
                  q.status === 'correct'
                    ? 'bg-emerald-50 text-emerald-900'
                    : q.status === 'partial'
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-rose-50 text-rose-900'
                }`}
              >
                <span className="font-bold">
                  {q.status === 'correct' ? '評語：' : '錯處及改正提示：'}
                </span>
                {q.mistakeExplanation}
              </div>

              {q.status !== 'correct' && (
                <div className="text-xs bg-indigo-50/70 border border-indigo-100 rounded-lg p-2.5 text-indigo-950">
                  <span className="font-bold">標準參考答案：</span>
                  {q.correctAnswer}
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={resetForNext}
          className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 shadow-sm transition"
        >
          <RotateCcw className="w-4 h-4" />
          重新拍照改正／提交另一份功課
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-5">
      {/* Assignment Selector + Online Questions Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">學生網上閱題及拍照交功課</h2>
          <p className="text-sm text-slate-500 mt-1">
            先於下方細閱題目（支援中英對照）並在紙上作答，再用手機／iPad 拍照上傳，AI 會即時核對並指出錯處。
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            1. 功課碼（可掃描老師 QR Code 自動填入）
          </label>
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="例如：BAFS-AC-01"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-base font-mono uppercase"
          />
          {assignments.filter((a) => a.isActive).length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="text-xs text-slate-400 self-center mr-1">開放中功課：</span>
              {assignments
                .filter((a) => a.isActive)
                .map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setCodeInput(a.code)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition ${
                      selectedAssignment?.id === a.id
                        ? 'bg-indigo-600 text-white border-indigo-600 font-semibold'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {a.code}｜{displayLang === 'en' && a.titleEn ? a.titleEn : a.title}
                  </button>
                ))}
            </div>
          )}
        </div>

        {selectedAssignment && (() => {
          const hasBilingual = Boolean(
            selectedAssignment.titleEn ||
              selectedAssignment.questions?.some((q) => q.scenarioEn || q.requirementEn)
          );
          const isAcct = selectedAssignment.category === 'accounting';
          const guideText = isAcct
            ? displayLang === 'en'
              ? '1. Read the question below → 2. Draw the 5 T-accounts on paper with dates, account names, amounts and balances → 3. Select your class & animal codename and upload a photo.'
              : displayLang === 'zh'
              ? '1. 細閱以下題目 → 2. 在白紙畫出 5 個 T 帳並寫上日期、帳名、金額及月底結平 → 3. 揀班別與小動物代號後拍照上傳。'
              : '1. 細閱以下題目（可切換中英對照／純中文／English）→ 2. 在白紙畫出 5 個 T 帳並以中文或英文作答及結平 → 3. 揀班別與小動物代號後拍照上傳。\n(You may answer in either Traditional Chinese or English on paper.)'
            : displayLang === 'en'
            ? '1. Read the questions below → 2. Write brief answers on paper (labelled Q1, Q2, Q3) → 3. Select your class & animal codename and upload a photo.'
            : displayLang === 'zh'
            ? '1. 細閱以下題目 → 2. 在白紙寫上題號（Q1、Q2、Q3）及簡短答案 → 3. 揀班別與小動物代號後拍照上傳。'
            : '1. 細閱以下題目 → 2. 在白紙寫上題號（Q1、Q2、Q3）及簡短答案（中英文皆可）→ 3. 揀班別與小動物代號後拍照上傳。';

          return (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                    <FileText className="w-3.5 h-3.5" />
                    {displayLang === 'en'
                      ? 'Read Questions Online (Write answers on paper, then upload photo)'
                      : '網上閱讀題目（請在紙上作答後拍照上傳）'}
                  </div>
                  {displayLang !== 'en' && (
                    <h3 className="text-lg font-bold text-slate-900 mt-1">
                      {selectedAssignment.title}
                    </h3>
                  )}
                  {displayLang !== 'zh' && selectedAssignment.titleEn && (
                    <h3
                      className={
                        displayLang === 'en'
                          ? 'text-lg font-bold text-slate-900 mt-1'
                          : 'text-sm font-semibold text-indigo-800 mt-0.5'
                      }
                    >
                      {selectedAssignment.titleEn}
                    </h3>
                  )}
                </div>

                <div className="flex flex-col sm:items-end gap-2 shrink-0">
                  <div className="text-xs font-medium text-indigo-800 bg-white px-3 py-1.5 rounded-lg border border-indigo-100">
                    {displayLang === 'en'
                      ? `Total: ${selectedAssignment.totalMarks} marks | Due: ${selectedAssignment.dueDate}`
                      : `滿分：${selectedAssignment.totalMarks} 分 ｜ 截止：${selectedAssignment.dueDate}`}
                  </div>

                  {hasBilingual && (
                    <div className="inline-flex bg-white p-0.5 rounded-lg border border-indigo-200 text-xs">
                      {(
                        [
                          { id: 'bilingual', label: '中英對照' },
                          { id: 'zh', label: '純中文' },
                          { id: 'en', label: 'English' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDisplayLang(opt.id)}
                          className={`px-2.5 py-1 rounded-md font-semibold transition ${
                            displayLang === opt.id
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-indigo-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-white/90 border border-indigo-100 px-3.5 py-2.5 text-xs sm:text-sm text-indigo-950 whitespace-pre-line leading-relaxed">
                {guideText}
              </div>

              {selectedAssignment.questions && selectedAssignment.questions.length > 0 ? (
                <div className="space-y-3">
                  {selectedAssignment.questions.map((q, idx) => {
                    const hasEn = Boolean(q.scenarioEn || q.requirementEn);
                    const showBilingual = displayLang === 'bilingual' && hasEn;
                    const showEnOnly = displayLang === 'en' && hasEn;

                    return (
                      <div
                        key={idx}
                        className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
                      >
                        <div className="flex items-center justify-between text-sm text-slate-600 mb-3 pb-1.5 border-b border-slate-100">
                          <span className="font-semibold text-slate-900">
                            {showBilingual
                              ? `${q.questionNo} / ${q.questionNoEn || q.questionNo}`
                              : showEnOnly
                              ? q.questionNoEn || q.questionNo
                              : q.questionNo}
                          </span>
                          <span>
                            {showBilingual
                              ? `（${q.marks} 分 / ${q.marks} marks）`
                              : showEnOnly
                              ? `(${q.marks} marks)`
                              : `（${q.marks} 分）`}
                          </span>
                        </div>

                        {showBilingual ? (
                          <div className="grid md:grid-cols-2 gap-4">
                            <div>
                              <p className="font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                                {q.scenario}
                              </p>
                              <p className="mt-3 font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                                作業要求：{'\n'}
                                {q.requirement}
                              </p>
                            </div>
                            <div className="pt-3 border-t border-slate-100 md:pt-0 md:border-t-0 md:border-l md:pl-4">
                              <p className="font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                                {q.scenarioEn}
                              </p>
                              <p className="mt-3 font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                                Required:{'\n'}
                                {q.requirementEn}
                              </p>
                            </div>
                          </div>
                        ) : showEnOnly ? (
                          <div>
                            <p className="font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                              {q.scenarioEn}
                            </p>
                            <p className="mt-3 font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                              Required:{'\n'}
                              {q.requirementEn}
                            </p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                              {q.scenario}
                            </p>
                            <p className="mt-3 font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                              作業要求：{'\n'}
                              {q.requirement}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-[15px] leading-relaxed text-slate-800 whitespace-pre-line font-normal">
                  {displayLang === 'en' && selectedAssignment.questionSummaryEn
                    ? selectedAssignment.questionSummaryEn
                    : selectedAssignment.questionSummary}
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Submission Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Step 2: Student Info (Anonymous Codename) */}
          <div className="space-y-4">
            <label className="block text-sm font-semibold text-slate-700">
              2. 學生資料（免填姓名及學號）
            </label>
            <div>
              <span className="block text-xs text-slate-500 mb-1">班別（4A–6D）</span>
              <select
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium"
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-medium text-slate-600">
                  選擇你的小動物代號（毋須填寫真實姓名及學號）
                  {studentAlias && (
                    <span className="ml-1.5 text-indigo-700 font-bold">
                      已選：{studentAlias}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const pick =
                      ANIMAL_ALIASES[Math.floor(Math.random() * ANIMAL_ALIASES.length)];
                    setStudentAlias(pick.name);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100 shrink-0 transition"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  隨機揀一個
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {ANIMAL_ALIASES.map((item) => {
                  const active = studentAlias === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setStudentAlias(item.name)}
                      className={`py-2 px-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                      }`}
                    >
                      <span>{item.emoji}</span>
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 3: Mobile / iPad Camera & Photo Upload */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              3. 拍攝或上傳手寫答案相片（支援多頁，最多 6 張）
            </label>
            <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                私隱提醒：為保護個人資料，請勿在功課紙上寫上真實姓名，只須寫上題號（Q1、Q2、Q3）及你的代號即可。
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/60 hover:bg-indigo-50 text-indigo-700 font-semibold text-sm transition"
              >
                <Camera className="w-6 h-6" />
                即時影相（手機／iPad）
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-sm transition"
              >
                <ImagePlus className="w-6 h-6" />
                從相簿選取相片
              </button>
            </div>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />

            {isCompressing && (
              <p className="text-xs text-indigo-600 mt-2 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                正在自動壓縮相片以加快上傳速度...
              </p>
            )}

            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {photos.map((p, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-[3/4] bg-slate-100"
                  >
                    <img
                      src={p.dataUrl}
                      alt={`功課第 ${idx + 1} 頁`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                      P.{idx + 1} ({p.sizeKB}KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white shadow"
                      title="移除相片"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isCompressing}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                AI 正在辨識手寫並核對答案...
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                提交功課並即時取得 AI 批改
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
