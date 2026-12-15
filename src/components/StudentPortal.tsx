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
  Shuffle,
  ShieldCheck,
  Settings,
  CloudUpload,
} from 'lucide-react';
import { AppLang, Assignment, Submission } from '../types';
import { compressHomeworkImage, CompressedImage } from '../utils/imageUtils';
import {
  AIConfig,
  PENDING_REVIEW_GRADER,
  gradeHomeworkWithAI,
} from '../services/aiGrader';
import {
  saveSubmission,
  uploadHomeworkImages,
  getCloudSyncStatus,
} from '../services/storageService';
import {
  ANIMAL_ALIASES,
  formatStudentAlias,
  getAssignmentTitle,
  getAssignmentSummary,
} from '../utils/i18n';

interface StudentPortalProps {
  lang: AppLang;
  assignments: Assignment[];
  initialCode?: string;
  aiConfig: AIConfig;
  onOpenSettings: () => void;
  onSubmissionCreated: (submission: Submission) => void;
}

const CLASSES = [
  '4A', '4B', '4C', '4D',
  '5A', '5B', '5C', '5D',
  '6A', '6B', '6C', '6D',
];

export const StudentPortal: React.FC<StudentPortalProps> = ({
  lang,
  assignments,
  initialCode = '',
  aiConfig,
  onOpenSettings,
  onSubmissionCreated,
}) => {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [studentClass, setStudentClass] = useState('4A');
  const [studentAlias, setStudentAlias] = useState('');
  const [photos, setPhotos] = useState<CompressedImage[]>([]);
  const [isCompressing, setIsCompressing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gradingProgress, setGradingProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [resultSubmission, setResultSubmission] = useState<Submission | null>(null);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const hasAutoSelectedRef = useRef(Boolean(initialCode.trim()));

  const isEn = lang === 'en';
  const hasAiKey = Boolean(aiConfig.apiKey.trim());

  // Auto-select the newest active assignment (BAFS-AC-01) when opening without ?code=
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
          setErrorMsg(
            isEn
              ? 'You can upload up to 6 photos per submission.'
              : '每份功課最多可上傳 6 張相片。'
          );
          break;
        }
        const img = await compressHomeworkImage(file, 1280, 0.78, isEn);
        compressed.push(img);
      }
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Error processing photo.'
          : '處理相片時發生錯誤'
      );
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
      setErrorMsg(
        isEn
          ? 'Please enter a valid assignment code or tap an active assignment below.'
          : '請先輸入有效的功課碼，或點選下方開放中的功課。'
      );
      return;
    }
    if (!studentAlias) {
      setErrorMsg(
        isEn
          ? 'Please choose one of the 20 animal codenames below.'
          : '請從下方 20 個小動物代號中選擇一個。'
      );
      return;
    }
    if (photos.length === 0) {
      setErrorMsg(
        isEn
          ? 'Please take or upload at least one photo of your homework using your phone or iPad.'
          : '請先用手機／iPad 拍攝或上傳最少一張功課相片。'
      );
      return;
    }

    setIsSubmitting(true);
    setGradingProgress(
      hasAiKey
        ? isEn
          ? 'Step 1/2: High-resolution blind handwriting transcription...'
          : '步驟 1/2：正在以高解像度盲測辨識手寫內容...'
        : isEn
        ? 'Uploading homework photo safely to Firebase...'
        : '正在安全上傳功課相片至 Firebase 雲端...'
    );

    try {
      const submissionId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const grading = await gradeHomeworkWithAI(selectedAssignment, photos, lang, (stage) => {
        setGradingProgress(stage);
      });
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
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isEn
          ? 'AI grading failed. Please try again shortly.'
          : 'AI 批改失敗，請稍後重試。'
      );
    } finally {
      setIsSubmitting(false);
      setGradingProgress('');
    }
  };

  const resetForNext = () => {
    setResultSubmission(null);
    setPhotos([]);
    setErrorMsg('');
    setGradingProgress('');
  };

  if (resultSubmission) {
    const { grading } = resultSubmission;
    const syncStatus = getCloudSyncStatus();

    // Clean Pending-Review screen when device had no API Key (never fake scores!)
    if (grading.gradedBy === PENDING_REVIEW_GRADER) {
      return (
        <div className="max-w-2xl mx-auto space-y-4 pb-10">
          {syncStatus === 'permission_denied' && (
            <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-700">
              {isEn
                ? 'Note: Firebase is currently locked, so this photo was saved locally only.'
                : '提示：Firebase 資料庫目前為鎖定模式，記錄僅暫存於本機。'}
            </div>
          )}

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <CloudUpload className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                  {isEn ? 'Uploaded • Pending Teacher AI Marking' : '已安全上傳 • 待老師後台 AI 批改'}
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  {isEn ? 'Homework Photo Uploaded!' : '功課相片已成功上傳！'}
                </h2>
                <p className="text-sm text-slate-700">
                  {resultSubmission.studentClass}{' '}
                  {formatStudentAlias(resultSubmission.studentName, lang)} ｜{' '}
                  {selectedAssignment ? getAssignmentTitle(selectedAssignment, lang) : ''}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-indigo-100 p-4 text-sm text-slate-700 leading-relaxed">
              {grading.overallFeedback}
            </div>

            {resultSubmission.images.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5">
                {resultSubmission.images.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={isEn ? `Uploaded page ${idx + 1}` : `已上傳第 ${idx + 1} 頁`}
                    className="rounded-xl border border-slate-200 aspect-[3/4] object-cover bg-white"
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex-1 py-2.5 px-4 rounded-xl border border-indigo-300 bg-white hover:bg-indigo-50 text-indigo-800 text-sm font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <Settings className="w-4 h-4" />
                {isEn ? 'Connect AI Engine (For Instant Marking)' : '設定高精度 AI 引擎（老師測試用）'}
              </button>
              <button
                type="button"
                onClick={resetForNext}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
              >
                <RotateCcw className="w-4 h-4" />
                {isEn ? 'Submit Another Homework' : '提交另一份功課'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    const pct = grading.maxScore > 0 ? Math.round((grading.totalScore / grading.maxScore) * 100) : 0;
    const badgeColor =
      pct >= 80
        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
        : pct >= 50
        ? 'bg-amber-50 border-amber-200 text-amber-800'
        : 'bg-rose-50 border-rose-200 text-rose-800';

    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-10">
        {syncStatus === 'permission_denied' && (
          <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-700">
            {isEn
              ? 'Note: Your grading result is shown below, but Firebase is currently locked so this record is cached locally only.'
              : '提示：批改結果已顯示，但 Firebase 資料庫目前為鎖定模式，記錄僅暫存於本機。'}
          </div>
        )}

        <div className={`rounded-2xl border p-5 shadow-sm ${badgeColor}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-80">
                <Sparkles className="w-3.5 h-3.5" />
                {isEn
                  ? `High-Precision AI Marking Complete (${grading.gradedBy})`
                  : `高精度雙重防幻覺 AI 批改完成（${grading.gradedBy}）`}
              </span>
              <h2 className="text-xl font-bold mt-1">
                {resultSubmission.studentClass}{' '}
                {formatStudentAlias(resultSubmission.studentName, lang)}
              </h2>
              <p className="text-sm opacity-90 mt-0.5">
                {selectedAssignment ? getAssignmentTitle(selectedAssignment, lang) : ''}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-3xl font-extrabold">
                {grading.totalScore}
                <span className="text-base font-medium opacity-75"> / {grading.maxScore}</span>
              </div>
              <div className="text-xs font-semibold mt-0.5">
                {isEn ? `Score: ${pct}%` : `得分率 ${pct}%`}
              </div>
            </div>
          </div>

          <div className="mt-4 bg-white/80 rounded-xl p-3.5 text-sm text-slate-800 leading-relaxed">
            <strong className="block text-slate-900 mb-1">
              {isEn ? 'Overall AI Feedback:' : 'AI 整體評語：'}
            </strong>
            {grading.overallFeedback}
          </div>

          {(grading.strengths.length > 0 || grading.weaknesses.length > 0) && (
            <div className="grid sm:grid-cols-2 gap-3 mt-3 text-xs">
              {grading.strengths.length > 0 && (
                <div className="bg-white/75 rounded-xl p-3 text-emerald-900">
                  <div className="font-bold mb-1">
                    {isEn ? 'Strengths' : '做得好的地方'}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {grading.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {grading.weaknesses.length > 0 && (
                <div className="bg-white/75 rounded-xl p-3 text-rose-900">
                  <div className="font-bold mb-1">
                    {isEn ? 'Areas for Improvement' : '需要改正的重點'}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {grading.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {grading.ocrTranscript && (
            <details className="mt-3 bg-white/80 rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
              <summary className="cursor-pointer font-bold text-slate-800 select-none">
                {isEn
                  ? '🔍 View Stage 1 Raw Handwriting Transcript (Blind OCR)'
                  : '🔍 查看 AI 步驟 1 盲測手寫辨識原文記錄'}
              </summary>
              <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-slate-700">
                {grading.ocrTranscript}
              </pre>
            </details>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            {isEn ? 'Item-by-Item Marking & Mistake Analysis' : '逐題批改與錯處分析'}
          </h3>
          {grading.questions.map((q, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {q.status === 'correct' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                  {q.status === 'partial' && <AlertTriangle className="w-5 h-5 text-amber-500" />}
                  {q.status === 'wrong' && <XCircle className="w-5 h-5 text-rose-600" />}
                  <span className="font-bold text-slate-900">{q.questionNo}</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {q.bafsConceptTag}
                  </span>
                </div>
                <span className="text-sm font-bold text-slate-800 shrink-0">
                  {q.score} / {q.maxScore} {isEn ? 'marks' : '分'}
                </span>
              </div>

              <div className="text-xs bg-slate-50 rounded-lg p-2.5 text-slate-700">
                <span className="font-semibold text-slate-500">
                  {isEn ? 'Recognised Answer: ' : 'AI 辨識到的作答：'}
                </span>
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
                  {q.status === 'correct'
                    ? isEn
                      ? 'Feedback: '
                      : '評語：'
                    : isEn
                    ? 'Mistakes & Corrections: '
                    : '錯處及改正提示：'}
                </span>
                {q.mistakeExplanation}
              </div>

              {q.status !== 'correct' && (
                <div className="text-xs bg-indigo-50/70 border border-indigo-100 rounded-lg p-2.5 text-indigo-950">
                  <span className="font-bold">
                    {isEn ? 'Suggested Model Answer: ' : '標準參考答案：'}
                  </span>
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
          {isEn
            ? 'Retake Photo / Submit Another Homework'
            : '重新拍照改正／提交另一份功課'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto pb-10 space-y-5">
      {/* Assignment Selector + Online Questions Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {isEn ? 'Read Questions & Submit Homework' : '學生網上閱題及拍照交功課'}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {isEn
              ? 'Read the questions below, write your answers on paper, then take a photo on your phone or iPad for AI marking.'
              : '先於下方細閱題目並在紙上作答，再用手機／iPad 拍照上傳即可提交給 AI 核對。'}
          </p>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            {isEn
              ? '1. Assignment Code (auto-filled via QR Code)'
              : '1. 功課碼（可掃描老師 QR Code 自動填入）'}
          </label>
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder={isEn ? 'e.g. BAFS-AC-01' : '例如：BAFS-AC-01'}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-base font-mono uppercase"
          />
          {assignments.filter((a) => a.isActive).length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className="text-xs text-slate-400 self-center mr-1">
                {isEn ? 'Active:' : '開放中功課：'}
              </span>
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
                    {a.code}｜{getAssignmentTitle(a, lang)}
                  </button>
                ))}
            </div>
          )}
        </div>

        {selectedAssignment && (() => {
          const isAcct = selectedAssignment.category === 'accounting';
          const guideText = isAcct
            ? isEn
              ? '1. Read the question below → 2. Draw the 5 T-accounts on paper with dates, account names, amounts and month-end balances → 3. Choose your class & animal codename and upload a photo.'
              : '1. 細閱以下題目 → 2. 在白紙畫出 5 個 T 帳並寫上日期、帳名、金額及月底結平 → 3. 揀班別與小動物代號後拍照上傳。'
            : isEn
            ? '1. Read the questions below → 2. Write brief answers on paper (labelled Q1, Q2, Q3) → 3. Choose your class & animal codename and upload a photo.'
            : '1. 細閱以下題目 → 2. 在白紙寫上題號（Q1、Q2、Q3）及簡短答案 → 3. 揀班別與小動物代號後拍照上傳。';

          return (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                    <FileText className="w-3.5 h-3.5" />
                    {isEn
                      ? 'Questions (Write answers on paper, then upload photo)'
                      : '網上閱讀題目（請在紙上作答後拍照上傳）'}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mt-1">
                    {getAssignmentTitle(selectedAssignment, lang)}
                  </h3>
                </div>

                <div className="text-xs font-medium text-indigo-800 bg-white px-3 py-1.5 rounded-lg border border-indigo-100 shrink-0 self-start">
                  {isEn
                    ? `Total: ${selectedAssignment.totalMarks} marks | Due: ${selectedAssignment.dueDate}`
                    : `滿分：${selectedAssignment.totalMarks} 分 ｜ 截止：${selectedAssignment.dueDate}`}
                </div>
              </div>

              <div className="rounded-xl bg-white/90 border border-indigo-100 px-3.5 py-2.5 text-xs sm:text-sm text-indigo-950 leading-relaxed">
                {guideText}
              </div>

              {selectedAssignment.questions && selectedAssignment.questions.length > 0 ? (
                <div className="space-y-3">
                  {selectedAssignment.questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between text-sm text-slate-600 mb-3 pb-1.5 border-b border-slate-100">
                        <span className="font-semibold text-slate-900">
                          {isEn ? q.questionNoEn || q.questionNo : q.questionNo}
                        </span>
                        <span>{isEn ? `(${q.marks} marks)` : `（${q.marks} 分）`}</span>
                      </div>

                      <p className="font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                        {isEn ? q.scenarioEn || q.scenario : q.scenario}
                      </p>
                      <p className="mt-3 font-normal text-[15px] leading-relaxed text-slate-800 whitespace-pre-line">
                        {isEn ? 'Required:' : '作業要求：'}
                        {'\n'}
                        {isEn ? q.requirementEn || q.requirement : q.requirement}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-4 text-[15px] leading-relaxed text-slate-800 whitespace-pre-line font-normal">
                  {getAssignmentSummary(selectedAssignment, lang)}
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
              {isEn
                ? '2. Student Details (No Name or Student Number Required)'
                : '2. 學生資料（免填姓名及學號）'}
            </label>
            <div>
              <span className="block text-xs text-slate-500 mb-1">
                {isEn ? 'Class (4A–6D)' : '班別（4A–6D）'}
              </span>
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
                  {isEn
                    ? 'Choose your animal codename (do not enter real name or student no.)'
                    : '選擇你的小動物代號（毋須填寫真實姓名及學號）'}
                  {studentAlias && (
                    <span className="ml-1.5 text-indigo-700 font-bold">
                      {isEn
                        ? `Selected: ${formatStudentAlias(studentAlias, lang)}`
                        : `已選：${studentAlias}`}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const pick =
                      ANIMAL_ALIASES[Math.floor(Math.random() * ANIMAL_ALIASES.length)];
                    setStudentAlias(pick.zh);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100 shrink-0 transition"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  {isEn ? 'Random' : '隨機揀一個'}
                </button>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {ANIMAL_ALIASES.map((item) => {
                  const active = studentAlias === item.zh;
                  return (
                    <button
                      key={item.zh}
                      type="button"
                      onClick={() => setStudentAlias(item.zh)}
                      className={`py-2 px-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40'
                      }`}
                    >
                      <span>{item.emoji}</span>
                      <span>{isEn ? item.en : item.zh}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Step 3: Mobile / iPad Camera & Photo Upload */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              {isEn
                ? '3. Take Photo or Upload Answer Sheet (up to 6 pages)'
                : '3. 拍攝或上傳手寫答案相片（支援多頁，最多 6 張）'}
            </label>
            <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isEn
                  ? 'Privacy notice: To protect your personal data, please do NOT write your real name on the paper. Only write the question numbers / T-account names and your codename.'
                  : '私隱提醒：為保護個人資料，請勿在功課紙上寫上真實姓名，只須寫上題號／T 帳名稱及你的代號即可。'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/60 hover:bg-indigo-50 text-indigo-700 font-semibold text-sm transition"
              >
                <Camera className="w-6 h-6" />
                {isEn ? 'Take Photo (Phone / iPad)' : '即時影相（手機／iPad）'}
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-1.5 py-4 px-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-sm transition"
              >
                <ImagePlus className="w-6 h-6" />
                {isEn ? 'Choose from Album' : '從相簿選取相片'}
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
                {isEn
                  ? 'Preparing dual-resolution photo (sharp AI OCR + fast cloud sync)...'
                  : '正在處理高清相片（兼顧高解像度 AI 辨識與快速同步）...'}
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
                      alt={isEn ? `Homework page ${idx + 1}` : `功課第 ${idx + 1} 頁`}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                      P.{idx + 1} ({p.sizeKB}KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white shadow"
                      title={isEn ? 'Remove photo' : '移除相片'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pre-Submit AI Engine Status Notice */}
          {!hasAiKey ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 leading-relaxed">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'No AI API key is saved on this device. Your photo will be uploaded safely to Firebase (zero fake scores) for the teacher to mark with high-precision AI from the Teacher Dashboard.'
                    : '此裝置尚未設定 AI 金鑰：提交後只會安全上傳相片至雲端（絕不亂派假分），交由老師於後台以高精度 AI 統一批改。'}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-semibold inline-flex items-center gap-1 shrink-0 self-start sm:self-center"
              >
                <Settings className="w-3.5 h-3.5" />
                {isEn ? 'AI Settings' : '設定 AI 引擎'}
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                {isEn
                  ? `Two-Stage Anti-Hallucination AI Active: ${aiConfig.model} (~15–45s)`
                  : `即時高精度雙重防幻覺批改：${aiConfig.model}（約需 15–45 秒，準確優先）`}
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isCompressing}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm transition px-4"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                <span className="text-sm sm:text-base">{gradingProgress}</span>
              </>
            ) : hasAiKey ? (
              <>
                <Send className="w-5 h-5 shrink-0" />
                {isEn
                  ? 'Submit Homework & Run High-Precision AI Marking'
                  : '提交功課並啟動高精度 AI 批改'}
              </>
            ) : (
              <>
                <CloudUpload className="w-5 h-5 shrink-0" />
                {isEn
                  ? 'Upload Homework Photo (For Teacher AI Marking)'
                  : '上傳功課相片（交由老師後台 AI 批改）'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
