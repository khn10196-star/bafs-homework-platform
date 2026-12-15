import React from 'react';
import {
  Download,
  Printer,
  Users,
  Award,
  AlertCircle,
  TrendingUp,
  BarChart3,
} from 'lucide-react';
import { AppLang, Assignment, Submission } from '../types';
import {
  buildClassReportStats,
  exportClassReportToExcel,
  getEffectiveScore,
} from '../utils/reportUtils';
import { formatStudentAlias, getAssignmentTitle } from '../utils/i18n';

interface ClassReportViewProps {
  lang: AppLang;
  assignment: Assignment;
  submissions: Submission[];
  onSelectSubmission: (sub: Submission) => void;
}

export const ClassReportView: React.FC<ClassReportViewProps> = ({
  lang,
  assignment,
  submissions,
  onSelectSubmission,
}) => {
  const isEn = lang === 'en';
  const stats = buildClassReportStats(assignment, submissions, lang);

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
            {isEn ? 'Class Performance Analysis Report' : '全班表現分析報告'}
          </div>
          <h3 className="text-xl font-bold text-slate-900 mt-0.5">
            {getAssignmentTitle(assignment, lang)}
          </h3>
          <p className="text-sm text-slate-500 mt-0.5">
            {isEn
              ? `Class: ${assignment.targetClass} | Code: ${assignment.code} | Max Marks: ${assignment.totalMarks} | Due: ${assignment.dueDate}`
              : `班別：${assignment.targetClass} ｜ 功課碼：${assignment.code} ｜ 滿分：${assignment.totalMarks} 分 ｜ 截止：${assignment.dueDate}`}
          </p>
        </div>
        <div className="flex items-center gap-2.5 no-print shrink-0">
          <button
            type="button"
            onClick={() => exportClassReportToExcel(stats, submissions, lang)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            {isEn ? 'Export Excel (.xlsx)' : '匯出 Excel (.xlsx)'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition"
          >
            <Printer className="w-4 h-4" />
            {isEn ? 'Print / PDF' : '列印／PDF'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <Users className="w-4 h-4 text-indigo-500" />
            {isEn ? 'Submission Rate' : '全班提交率'}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {stats.submissionRate}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {isEn
              ? `Submitted ${stats.submittedCount} / Missing ${stats.missingCount}`
              : `已交 ${stats.submittedCount} 人 ／ 欠交 ${stats.missingCount} 人`}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            {isEn ? 'Class Average' : '全班平均分'}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">
            {stats.averageScore}
            <span className="text-sm font-medium text-slate-400"> / {assignment.totalMarks}</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {isEn ? `Mean Score ${stats.averagePercent}%` : `平均得分率 ${stats.averagePercent}%`}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <Award className="w-4 h-4 text-amber-500" />
            {isEn ? 'Pass Rate (≥50%)' : '及格率 (≥50%)'}
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2">{stats.passRate}%</div>
          <div className="text-xs text-slate-500 mt-1">
            {isEn
              ? `High ${stats.highestScore} / Low ${stats.lowestScore}`
              : `最高 ${stats.highestScore} 分 ／ 最低 ${stats.lowestScore} 分`}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            {isEn ? 'Students Needing Follow-Up' : '需重點跟進學生'}
          </div>
          <div className="text-2xl font-extrabold text-rose-600 mt-2">
            {isEn
              ? `${stats.studentsNeedingFollowUp.length}`
              : `${stats.studentsNeedingFollowUp.length} 人`}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {isEn ? 'Scored below 60% (extra support)' : '得分低於 60% 需課後輔導'}
          </div>
        </div>
      </div>

      {/* Per-Question Accuracy */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h4 className="font-bold text-slate-900 text-base flex items-center gap-2 mb-4">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          {isEn ? 'Item Accuracy & Common Class Mistakes' : '逐題得分率與全班常見錯處'}
        </h4>
        {stats.questionStats.length === 0 ? (
          <p className="text-sm text-slate-500">
            {isEn
              ? 'No student submissions yet for this assignment.'
              : '暫時未有學生提交這份功課。'}
          </p>
        ) : (
          <div className="space-y-4">
            {stats.questionStats.map((q) => {
              const barColor =
                q.accuracyPercent >= 75
                  ? 'bg-emerald-500'
                  : q.accuracyPercent >= 50
                  ? 'bg-amber-500'
                  : 'bg-rose-500';
              return (
                <div
                  key={q.questionNo}
                  className="border border-slate-100 rounded-xl p-3.5 bg-slate-50/70"
                >
                  <div className="flex items-center justify-between text-sm mb-1.5 gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{q.questionNo}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium">
                        {q.conceptTag}
                      </span>
                    </div>
                    <span className="font-bold text-slate-800">
                      {isEn
                        ? `Avg ${q.avgScore} / ${q.maxScore} marks (${q.accuracyPercent}%)`
                        : `平均 ${q.avgScore} / ${q.maxScore} 分（${q.accuracyPercent}%）`}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${Math.min(100, q.accuracyPercent)}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-600 mt-2">
                    <strong className="text-slate-800">
                      {isEn ? 'Common Mistake Summary: ' : '常見錯處摘要：'}
                    </strong>
                    {q.commonMistake}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Weak Concepts & Students Needing Follow-Up */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h4 className="font-bold text-slate-900 text-base mb-3">
            {isEn ? 'High-Frequency Weak BAFS Concepts' : '全班高頻失分 BAFS 概念'}
          </h4>
          {stats.topWeakConcepts.length === 0 ? (
            <p className="text-sm text-emerald-700">
              {isEn
                ? 'No high-frequency misconceptions detected. Great class performance!'
                : '暫無明顯高頻錯處，全班表現理想！'}
            </p>
          ) : (
            <div className="space-y-3">
              {stats.topWeakConcepts.map((item, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-rose-50/60 border border-rose-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-rose-950">{item.concept}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                      {isEn ? `${item.errorCount} errors` : `${item.errorCount} 人次出錯`}
                    </span>
                  </div>
                  <p className="text-xs text-rose-800 mt-1">
                    {isEn ? 'Students: ' : '涉及學生：'}
                    {item.affectedStudents.join(isEn ? ', ' : '、')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h4 className="font-bold text-slate-900 text-base mb-3">
            {isEn ? 'Students Recommended for Follow-Up (<60%)' : '建議跟進學生名單（<60%）'}
          </h4>
          {stats.studentsNeedingFollowUp.length === 0 ? (
            <p className="text-sm text-emerald-700">
              {isEn
                ? 'All submitted students scored 60% or above!'
                : '所有已交功課的學生均達 60% 或以上！'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.studentsNeedingFollowUp.map((sub) => (
                <div key={sub.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {sub.studentClass} {formatStudentAlias(sub.studentName, lang)}
                    </div>
                    <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {sub.grading.weaknesses.join(isEn ? '; ' : '；') ||
                        sub.grading.overallFeedback}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-extrabold text-rose-600">
                      {getEffectiveScore(sub)} / {sub.grading.maxScore}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectSubmission(sub)}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 font-semibold no-print"
                    >
                      {isEn ? 'Inspect' : '檢視批改'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
