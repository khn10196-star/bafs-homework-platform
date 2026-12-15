import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import {
  Plus,
  QrCode,
  ClipboardList,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  X,
  Save,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import { AppLang, Assignment, SubjectCategory, Submission } from '../types';
import {
  saveAssignment,
  deleteAssignment,
  updateSubmissionReview,
} from '../services/storageService';
import { getEffectiveScore } from '../utils/reportUtils';
import {
  formatStudentAlias,
  getAssignmentSummary,
  getAssignmentTitle,
  getCategoryLabel,
} from '../utils/i18n';
import { ClassReportView } from './ClassReportView';

interface TeacherDashboardProps {
  lang: AppLang;
  assignments: Assignment[];
  submissions: Submission[];
  onRefresh: () => Promise<void>;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  lang,
  assignments,
  submissions,
  onRefresh,
}) => {
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<'records' | 'report' | 'assignments'>('records');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    assignments[0]?.id || ''
  );
  const [inspectingSub, setInspectingSub] = useState<Submission | null>(null);
  const [overrideScore, setOverrideScore] = useState<string>('');
  const [teacherComment, setTeacherComment] = useState<string>('');
  const [savingReview, setSavingReview] = useState(false);

  // QR Code modal state
  const [qrAssignment, setQrAssignment] = useState<Assignment | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Create Assignment form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newClass, setNewClass] = useState('4A');
  const [newTotalStudents, setNewTotalStudents] = useState(30);
  const [newCategory, setNewCategory] = useState<SubjectCategory>('accounting');
  const [newTotalMarks, setNewTotalMarks] = useState(10);
  const [newDueDate, setNewDueDate] = useState('2026-12-22');
  const [newSummary, setNewSummary] = useState('');
  const [newMarkingScheme, setNewMarkingScheme] = useState('');

  useEffect(() => {
    if (!selectedAssignmentId && assignments.length > 0) {
      setSelectedAssignmentId(assignments[0].id);
    }
  }, [assignments, selectedAssignmentId]);

  useEffect(() => {
    if (!qrAssignment) return;
    const url = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(
      qrAssignment.code
    )}&lang=${lang}`;
    QRCode.toDataURL(url, { width: 320, margin: 2 }).then(setQrDataUrl).catch(console.error);
  }, [qrAssignment, lang]);

  const currentAssignment =
    assignments.find((a) => a.id === selectedAssignmentId) || assignments[0] || null;

  const filteredSubmissions = currentAssignment
    ? submissions.filter((s) => s.assignmentId === currentAssignment.id)
    : submissions;

  const openInspector = (sub: Submission) => {
    setInspectingSub(sub);
    setOverrideScore(
      typeof sub.teacherOverrideScore === 'number'
        ? String(sub.teacherOverrideScore)
        : String(sub.grading.totalScore)
    );
    setTeacherComment(sub.teacherComment || '');
  };

  const handleSaveReview = async () => {
    if (!inspectingSub) return;
    setSavingReview(true);
    try {
      const parsedScore = Number(overrideScore);
      await updateSubmissionReview(inspectingSub.id, {
        teacherReviewed: true,
        teacherOverrideScore: Number.isFinite(parsedScore)
          ? parsedScore
          : inspectingSub.grading.totalScore,
        teacherComment: teacherComment.trim(),
      });
      await onRefresh();
      setInspectingSub(null);
    } finally {
      setSavingReview(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newMarkingScheme.trim()) return;
    const seq = String(assignments.length + 1).padStart(2, '0');
    const code = `BAFS-${newClass.toUpperCase()}-${seq}`;
    const assignment: Assignment = {
      id: `asg-${Date.now()}`,
      code,
      title: newTitle.trim(),
      targetClass: newClass.trim().toUpperCase(),
      totalStudents: Number(newTotalStudents) || 30,
      category: newCategory,
      dueDate: newDueDate,
      totalMarks: Number(newTotalMarks) || 10,
      questionSummary:
        newSummary.trim() ||
        (isEn
          ? 'Please follow the worksheet question order and upload a clear photo.'
          : '請按工作紙題號順序作答並清晰拍照上傳。'),
      markingScheme: newMarkingScheme.trim(),
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    await saveAssignment(assignment);
    await onRefresh();
    setSelectedAssignmentId(assignment.id);
    setShowCreateForm(false);
    setNewTitle('');
    setNewSummary('');
    setNewMarkingScheme('');
    setQrAssignment(assignment);
  };

  const handleDeleteAssignment = async (id: string) => {
    if (
      !window.confirm(
        isEn ? 'Are you sure you want to delete this assignment?' : '確定要刪除此功課項目？'
      )
    ) {
      return;
    }
    await deleteAssignment(id);
    await onRefresh();
  };

  const copyShareUrl = (code: string) => {
    const url = `${window.location.origin}${window.location.pathname}?code=${encodeURIComponent(
      code
    )}&lang=${lang}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Top Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'records'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            {isEn
              ? `AI Grading Logs (${filteredSubmissions.length})`
              : `AI 批改記錄 (${filteredSubmissions.length})`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'report'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            {isEn ? 'Class Report' : '全班報告'}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assignments')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition ${
              activeTab === 'assignments'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <QrCode className="w-4 h-4" />
            {isEn
              ? `Assignments & Keys (${assignments.length})`
              : `功課及標準答案管理 (${assignments.length})`}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {assignments.length > 0 && activeTab !== 'assignments' && (
            <select
              value={selectedAssignmentId}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-medium max-w-xs"
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  [{a.code}] {getAssignmentTitle(a, lang)}
                </option>
              ))}
            </select>
          )}
          {currentAssignment && activeTab !== 'assignments' && (
            <button
              type="button"
              onClick={() => setQrAssignment(currentAssignment)}
              className="px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-sm font-semibold flex items-center gap-1.5 shrink-0"
            >
              <QrCode className="w-4 h-4" />
              {isEn ? 'Project QR' : '投影 QR'}
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: AI GRADING RECORDS */}
      {activeTab === 'records' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">
                {currentAssignment
                  ? getAssignmentTitle(currentAssignment, lang)
                  : isEn
                  ? 'All Grading Logs'
                  : '所有批改記錄'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEn
                  ? 'Click any submission to inspect original photos, itemised AI marking, and teacher overrides.'
                  : '點選任何學生即可檢視功課原圖、AI 逐題錯處記錄，以及進行老師手動覆核。'}
              </p>
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="p-10 text-center text-slate-500 text-sm">
              {isEn
                ? 'No submissions yet for this assignment. Tap "Project QR" so students can submit photos, or switch to "Submit Homework" to test.'
                : '此功課暫時未有學生提交記錄。可按右上角「投影 QR」讓學生即時拍照交功課，或切換到「學生交功課」分頁試交一份。'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">{isEn ? 'Class / Codename' : '班別／代號'}</th>
                    <th className="px-4 py-3">{isEn ? 'Marks' : '得分'}</th>
                    <th className="px-4 py-3">
                      {isEn ? 'AI Key Mistake Summary' : 'AI 主要錯處摘要'}
                    </th>
                    <th className="px-4 py-3">{isEn ? 'Status' : '狀態'}</th>
                    <th className="px-4 py-3">{isEn ? 'Submitted At' : '提交時間'}</th>
                    <th className="px-4 py-3 text-right">{isEn ? 'Action' : '操作'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubmissions.map((sub) => {
                    const finalScore = getEffectiveScore(sub);
                    const pct = Math.round((finalScore / sub.grading.maxScore) * 100);
                    return (
                      <tr key={sub.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {sub.studentClass} {formatStudentAlias(sub.studentName, lang)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              pct >= 80
                                ? 'bg-emerald-100 text-emerald-800'
                                : pct >= 50
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {finalScore} / {sub.grading.maxScore} ({pct}%)
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-md">
                          {sub.grading.weaknesses.length > 0 ? (
                            <span className="text-rose-700 font-medium">
                              {sub.grading.weaknesses.join(isEn ? '; ' : '；')}
                            </span>
                          ) : (
                            <span className="text-emerald-700">
                              {isEn ? 'All items correct' : '全部題目正確'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {sub.teacherReviewed ? (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold">
                              {isEn ? 'Reviewed' : '老師已覆核'}
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              {isEn ? 'AI Marked' : 'AI 已批改'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(sub.submittedAt).toLocaleString(isEn ? 'en-HK' : 'zh-HK', {
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openInspector(sub)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {isEn ? 'View / Review' : '詳情／覆核'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FULL CLASS REPORT */}
      {activeTab === 'report' && currentAssignment && (
        <ClassReportView
          lang={lang}
          assignment={currentAssignment}
          submissions={submissions}
          onSelectSubmission={openInspector}
        />
      )}

      {/* TAB 3: ASSIGNMENTS MANAGEMENT */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-slate-900">
              {isEn ? 'Assignments & Marking Schemes' : '已建立的功課與標準答案'}
            </h3>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              {isEn ? 'New Assignment' : '建立新功課'}
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateAssignment}
              className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-4"
            >
              <h4 className="font-bold text-indigo-950">
                {isEn
                  ? 'Create BAFS Assignment & AI Marking Scheme'
                  : '新增 BAFS 功課及 AI 評分準則'}
              </h4>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isEn ? 'Assignment Title *' : '功課名稱 *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Trial Balance & Correction of Errors Practice'
                        : '例如：基本會計練習二：試算表與更正錯誤'
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isEn ? 'Class' : '班別'}
                    </label>
                    <input
                      type="text"
                      value={newClass}
                      onChange={(e) => setNewClass(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isEn ? 'Students' : '人數'}
                    </label>
                    <input
                      type="number"
                      value={newTotalStudents}
                      onChange={(e) => setNewTotalStudents(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {isEn ? 'Max Marks' : '滿分'}
                    </label>
                    <input
                      type="number"
                      value={newTotalMarks}
                      onChange={(e) => setNewTotalMarks(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isEn
                      ? 'Category (guides AI marking focus)'
                      : '功課類別（決定 AI 批改側重點）'}
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as SubjectCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="accounting">
                      {isEn
                        ? 'BAFS Accounting (Journal / T-Accounts / Statements)'
                        : 'BAFS 基本會計題目（分錄／T帳／計算）'}
                    </option>
                    <option value="management">
                      {isEn
                        ? 'BAFS Business Management (Concepts & Case Application)'
                        : 'BAFS 商業管理短答題（概念＋個案應用）'}
                    </option>
                    <option value="mixed">
                      {isEn ? 'BAFS Mixed Practice' : 'BAFS 綜合練習（會計＋管理）'}
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isEn ? 'Due Date' : '截止日期'}
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isEn
                    ? 'Question Content (shown to students online)'
                    : '題目內容（顯示給學生於網上閱讀，可分題換行）'}
                </label>
                <textarea
                  rows={4}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g.\nQ1 (3 marks): State one advantage...\nRequired: Briefly explain with reference to the case.'
                      : '例如：\nQ1（3分）：志明打算獨自開設店舖...\n作業要求：建議一種最切合的企業擁有權類型。'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isEn
                    ? 'Marking Scheme * — AI checks student photos strictly against this'
                    : '標準答案與評分準則（Marking Scheme）* — AI 會嚴格按此核對學生功課'}
                </label>
                <textarea
                  required
                  rows={5}
                  value={newMarkingScheme}
                  onChange={(e) => setNewMarkingScheme(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Q1 (4 marks): Dr Cash at bank $50 000 (2); Cr Sales $50 000 (2)'
                      : 'Q1 (4分): 借：銀行存款 $50 000 (2分)；貸：銷貨 $50 000 (2分)'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold"
                >
                  {isEn ? 'Cancel' : '取消'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  {isEn ? 'Save & Generate QR Code' : '儲存並產生 QR Code'}
                </button>
              </div>
            </form>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {assignments.map((a) => {
              const count = submissions.filter((s) => s.assignmentId === a.id).length;
              return (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          {a.code}
                        </span>
                        {a.questions && a.questions.length > 0 && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                            {isEn
                              ? `${a.questions.length} online question(s)`
                              : `含 ${a.questions.length} 題線上題目`}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        {getCategoryLabel(a.category, lang)}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 mt-2">
                      {getAssignmentTitle(a, lang)}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {getAssignmentSummary(a, lang)}
                    </p>
                    <div className="mt-3 text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{isEn ? `Class: ${a.targetClass}` : `班別：${a.targetClass}`}</span>
                      <span>
                        {isEn
                          ? `Submitted: ${count} / ${a.totalStudents}`
                          : `已交：${count} / ${a.totalStudents}`}
                      </span>
                      <span>
                        {isEn ? `Max: ${a.totalMarks} marks` : `滿分：${a.totalMarks} 分`}
                      </span>
                      <span>{isEn ? `Due: ${a.dueDate}` : `截止：${a.dueDate}`}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setQrAssignment(a)}
                      className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 flex items-center gap-1"
                    >
                      <QrCode className="w-4 h-4" />
                      {isEn ? 'Show QR Code' : '顯示 QR Code'}
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAssignmentId(a.id);
                          setActiveTab('report');
                        }}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-900"
                      >
                        {isEn ? 'View Report' : '查看報告'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAssignment(a.id)}
                        className="text-xs text-rose-500 hover:text-rose-700 p-1"
                        title={isEn ? 'Delete assignment' : '刪除功課'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: SUBMISSION DETAIL & TEACHER OVERRIDE */}
      {inspectingSub && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between z-10">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  {inspectingSub.studentClass} {formatStudentAlias(inspectingSub.studentName, lang)}{' '}
                  — {isEn ? 'AI Marking Details' : 'AI 批改詳情'}
                </h3>
                <p className="text-xs text-slate-500">
                  {isEn ? 'Code: ' : '功課碼：'}
                  {inspectingSub.assignmentCode} ｜ {isEn ? 'Submitted: ' : '提交時間：'}
                  {new Date(inspectingSub.submittedAt).toLocaleString(isEn ? 'en-HK' : 'zh-HK')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingSub(null)}
                className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 grid lg:grid-cols-5 gap-5">
              {/* Left: Submitted Homework Photos */}
              <div className="lg:col-span-2 space-y-3">
                <h4 className="font-bold text-sm text-slate-800">
                  {isEn ? 'Uploaded Homework Photos' : '學生上傳功課原圖'}
                </h4>
                {inspectingSub.images.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    {isEn
                      ? '(No photos attached to this sample record; student photo uploads appear here.)'
                      : '（示範記錄未附圖片；由學生端拍照上傳的功課會在此顯示高清原圖）'}
                  </div>
                ) : (
                  inspectingSub.images.map((src, i) => (
                    <a
                      key={i}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 hover:ring-2 hover:ring-indigo-400 transition"
                    >
                      <img
                        src={src}
                        alt={isEn ? `Homework photo ${i + 1}` : `功課相片 ${i + 1}`}
                        className="w-full object-contain"
                      />
                    </a>
                  ))
                )}

                {/* Teacher Override Box */}
                <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-sm text-indigo-950">
                    {isEn ? 'Teacher Review & Override' : '老師覆核與微調'}
                  </h4>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isEn
                        ? `Final Marks (Max ${inspectingSub.grading.maxScore})`
                        : `最終分數（滿分 ${inspectingSub.grading.maxScore}）`}
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={inspectingSub.grading.maxScore}
                      value={overrideScore}
                      onChange={(e) => setOverrideScore(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {isEn ? 'Teacher Comment' : '老師補充評語'}
                    </label>
                    <textarea
                      rows={3}
                      value={teacherComment}
                      onChange={(e) => setTeacherComment(e.target.value)}
                      placeholder={
                        isEn ? 'Enter teacher feedback (optional)' : '輸入老師回饋（選填）'
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingReview}
                    onClick={handleSaveReview}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Save className="w-4 h-4" />
                    {savingReview
                      ? isEn
                        ? 'Saving...'
                        : '儲存中...'
                      : isEn
                      ? 'Save Review'
                      : '儲存覆核結果'}
                  </button>
                </div>
              </div>

              {/* Right: AI Question-by-Question Breakdown */}
              <div className="lg:col-span-3 space-y-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                  <div className="font-bold text-slate-900 mb-1">
                    {isEn
                      ? `AI Original Score: ${inspectingSub.grading.totalScore} / ${inspectingSub.grading.maxScore} marks`
                      : `AI 原評分：${inspectingSub.grading.totalScore} / ${inspectingSub.grading.maxScore} 分`}
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {inspectingSub.grading.overallFeedback}
                  </p>
                </div>

                {inspectingSub.grading.questions.map((q, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        {q.status === 'correct' && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        {q.status === 'partial' && (
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                        )}
                        {q.status === 'wrong' && <XCircle className="w-4 h-4 text-rose-600" />}
                        <span className="font-bold text-sm text-slate-900">{q.questionNo}</span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {q.bafsConceptTag}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-slate-800 shrink-0">
                        {q.score} / {q.maxScore} {isEn ? 'marks' : '分'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2">
                      <strong>{isEn ? 'Recognised: ' : '辨識作答：'}</strong>
                      {q.studentAnswerRecognized}
                    </div>
                    <div
                      className={`text-xs rounded-lg p-2.5 ${
                        q.status === 'correct'
                          ? 'bg-emerald-50 text-emerald-900'
                          : 'bg-rose-50 text-rose-900'
                      }`}
                    >
                      <strong>{isEn ? 'AI Analysis: ' : 'AI 分析：'}</strong>
                      {q.mistakeExplanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: QR CODE FOR CLASSROOM PROJECTION */}
      {qrAssignment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-xl">
            <div className="flex justify-between items-start">
              <div className="text-left">
                <div className="text-xs font-semibold text-indigo-600">
                  {isEn
                    ? `Scan QR to Submit (${lang.toUpperCase()} UI)`
                    : '學生掃碼即交功課（中文介面）'}
                </div>
                <h3 className="font-bold text-lg text-slate-900">
                  {getAssignmentTitle(qrAssignment, lang)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrAssignment(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {qrDataUrl && (
              <div className="flex justify-center">
                <img
                  src={qrDataUrl}
                  alt="Homework QR Code"
                  className="w-60 h-60 rounded-xl border border-slate-200 p-2 bg-white"
                />
              </div>
            )}

            <div className="bg-slate-50 rounded-xl p-3">
              <div className="text-xs text-slate-500">
                {isEn ? 'Assignment Code' : '功課碼'}
              </div>
              <div className="text-2xl font-mono font-extrabold text-indigo-700 tracking-wider">
                {qrAssignment.code}
              </div>
            </div>

            <button
              type="button"
              onClick={() => copyShareUrl(qrAssignment.code)}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink
                ? isEn
                  ? 'Submission Link Copied'
                  : '已複製交功課連結'
                : isEn
                ? 'Copy Submission Link'
                : '複製交功課連結'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
