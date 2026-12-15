import * as XLSX from 'xlsx';
import { AppLang, Assignment, ClassReportStats, Submission } from '../types';
import { formatStudentAlias, getAssignmentTitle } from './i18n';

export function isSubmissionPending(sub: Submission): boolean {
  return !sub.teacherReviewed && sub.grading?.gradedBy === 'pending-review';
}

export function isSubmissionDemo(sub: Submission): boolean {
  return !sub.teacherReviewed && sub.grading?.gradedBy === 'demo-simulator';
}

export function getEffectiveScore(sub: Submission): number {
  return typeof sub.teacherOverrideScore === 'number'
    ? sub.teacherOverrideScore
    : sub.grading.totalScore;
}

export function buildClassReportStats(
  assignment: Assignment,
  allSubmissions: Submission[],
  lang: AppLang = 'zh'
): ClassReportStats {
  const isEn = lang === 'en';
  const subs = allSubmissions.filter((s) => s.assignmentId === assignment.id);
  const submittedCount = subs.length;
  const missingCount = Math.max(0, assignment.totalStudents - submittedCount);
  const submissionRate =
    assignment.totalStudents > 0
      ? Math.min(100, Math.round((submittedCount / assignment.totalStudents) * 100))
      : 0;

  // Exclude pending-review (ungraded) uploads from class score averages so they don't skew mean to 0%
  const gradedSubs = subs.filter((s) => !isSubmissionPending(s));
  const scores = gradedSubs.map(getEffectiveScore);
  const averageScore =
    scores.length > 0
      ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1))
      : 0;
  const averagePercent =
    assignment.totalMarks > 0 ? Math.round((averageScore / assignment.totalMarks) * 100) : 0;
  const highestScore = scores.length > 0 ? Math.max(...scores) : 0;
  const lowestScore = scores.length > 0 ? Math.min(...scores) : 0;
  const passThreshold = assignment.totalMarks * 0.5;
  const passCount = scores.filter((sc) => sc >= passThreshold).length;
  const passRate = gradedSubs.length > 0 ? Math.round((passCount / gradedSubs.length) * 100) : 0;

  // Per-question accuracy & common mistakes
  const qMap = new Map<
    string,
    {
      attempts: number;
      totalScore: number;
      maxScore: number;
      mistakes: string[];
      conceptTag: string;
    }
  >();

  // Concept weakness aggregation
  const conceptMap = new Map<string, { errorCount: number; students: Set<string> }>();

  for (const sub of gradedSubs) {
    const label = `${sub.studentClass} ${formatStudentAlias(sub.studentName, lang)}`;
    for (const q of sub.grading.questions) {
      const entry = qMap.get(q.questionNo) || {
        attempts: 0,
        totalScore: 0,
        maxScore: q.maxScore,
        mistakes: [],
        conceptTag: q.bafsConceptTag || (isEn ? 'General Concept' : '一般概念'),
      };
      entry.attempts += 1;
      entry.totalScore += q.score;
      if (q.status !== 'correct' && q.mistakeExplanation) {
        entry.mistakes.push(q.mistakeExplanation);
        const tag = q.bafsConceptTag || q.questionNo;
        const cEntry = conceptMap.get(tag) || { errorCount: 0, students: new Set<string>() };
        cEntry.errorCount += 1;
        cEntry.students.add(label);
        conceptMap.set(tag, cEntry);
      }
      qMap.set(q.questionNo, entry);
    }
  }

  const questionStats = Array.from(qMap.entries()).map(([questionNo, v]) => {
    const avg = v.attempts > 0 ? Number((v.totalScore / v.attempts).toFixed(1)) : 0;
    const acc = v.maxScore > 0 ? Math.round((avg / v.maxScore) * 100) : 0;
    return {
      questionNo,
      attempts: v.attempts,
      avgScore: avg,
      maxScore: v.maxScore,
      accuracyPercent: acc,
      commonMistake:
        v.mistakes[0] ||
        (isEn
          ? 'Class accuracy is strong with no major common mistake.'
          : '全班答對率良好，暫無明顯共同錯處。'),
      conceptTag: v.conceptTag,
    };
  });

  const topWeakConcepts = Array.from(conceptMap.entries())
    .map(([concept, v]) => ({
      concept,
      errorCount: v.errorCount,
      affectedStudents: Array.from(v.students),
    }))
    .sort((a, b) => b.errorCount - a.errorCount);

  const studentsNeedingFollowUp = gradedSubs
    .filter((s) => getEffectiveScore(s) < assignment.totalMarks * 0.6)
    .sort((a, b) => getEffectiveScore(a) - getEffectiveScore(b));

  return {
    assignment,
    submittedCount,
    missingCount,
    submissionRate,
    averageScore,
    averagePercent,
    highestScore,
    lowestScore,
    passCount,
    passRate,
    questionStats,
    topWeakConcepts,
    studentsNeedingFollowUp,
  };
}

export function exportClassReportToExcel(
  stats: ClassReportStats,
  submissions: Submission[],
  lang: AppLang = 'zh'
): void {
  const isEn = lang === 'en';
  const wb = XLSX.utils.book_new();
  const title = getAssignmentTitle(stats.assignment, lang);

  // Sheet 1: Summary
  const summaryRows = isEn
    ? [
        ['BAFS Class Performance Report'],
        ['Assignment Title', title],
        ['Assignment Code', stats.assignment.code],
        ['Target Class', stats.assignment.targetClass],
        ['Total Marks', stats.assignment.totalMarks],
        [
          'Submitted / Total',
          `${stats.submittedCount} / ${stats.assignment.totalStudents} (${stats.submissionRate}%)`,
        ],
        ['Class Average', `${stats.averageScore} (${stats.averagePercent}%)`],
        ['Highest / Lowest', `${stats.highestScore} / ${stats.lowestScore}`],
        ['Pass Rate (>=50%)', `${stats.passRate}% (${stats.passCount} students)`],
        [],
        ['Key Weak Concept', 'Error Count', 'Students Involved'],
        ...stats.topWeakConcepts.map((c) => [
          c.concept,
          c.errorCount,
          c.affectedStudents.join(', '),
        ]),
      ]
    : [
        ['BAFS 全班功課表現報告'],
        ['功課名稱', title],
        ['功課碼', stats.assignment.code],
        ['班別', stats.assignment.targetClass],
        ['滿分', stats.assignment.totalMarks],
        [
          '已交人數 / 總人數',
          `${stats.submittedCount} / ${stats.assignment.totalStudents} (${stats.submissionRate}%)`,
        ],
        ['全班平均分', `${stats.averageScore} (${stats.averagePercent}%)`],
        ['最高分 / 最低分', `${stats.highestScore} / ${stats.lowestScore}`],
        ['及格率 (>=50%)', `${stats.passRate}% (${stats.passCount}人)`],
        [],
        ['主要失分概念', '出錯人次', '需跟進學生'],
        ...stats.topWeakConcepts.map((c) => [
          c.concept,
          c.errorCount,
          c.affectedStudents.join('、'),
        ]),
      ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, isEn ? 'Class Summary' : '全班總覽');

  // Sheet 2: Student Records
  const filteredSubs = submissions
    .filter((s) => s.assignmentId === stats.assignment.id)
    .sort((a, b) => {
      const clsDiff = a.studentClass.localeCompare(b.studentClass);
      if (clsDiff !== 0) return clsDiff;
      return (a.submittedAt || '').localeCompare(b.submittedAt || '');
    });

  const studentRows = [
    isEn
      ? [
          'Class',
          'Codename',
          'Final Marks',
          'Max Marks',
          'AI Marks',
          'Grading Status',
          'Submitted At',
          'AI Overall Feedback',
          'Teacher Comment',
        ]
      : [
          '班別',
          '學生代號',
          '最終分數',
          '滿分',
          'AI原評分',
          '批改狀態',
          '提交時間',
          'AI整體評語',
          '老師評語',
        ],
    ...filteredSubs.map((s) => {
      const pending = isSubmissionPending(s);
      const demo = isSubmissionDemo(s);
      const statusText = pending
        ? isEn
          ? 'Pending AI Marking'
          : '待 AI 批改'
        : demo
        ? isEn
          ? 'Old Demo Simulator (Re-grade needed)'
          : '舊模擬示範（須重批）'
        : s.teacherReviewed
        ? isEn
          ? 'Reviewed'
          : '老師已覆核'
        : isEn
        ? `AI Marked (${s.grading.gradedBy})`
        : `AI 已批改 (${s.grading.gradedBy})`;

      return [
        s.studentClass,
        formatStudentAlias(s.studentName, lang),
        pending ? (isEn ? 'Pending' : '待批改') : getEffectiveScore(s),
        s.grading.maxScore,
        pending ? (isEn ? 'Pending' : '待批改') : s.grading.totalScore,
        statusText,
        new Date(s.submittedAt).toLocaleString(isEn ? 'en-HK' : 'zh-HK'),
        s.grading.overallFeedback,
        s.teacherComment || '',
      ];
    }),
  ];
  const wsStudents = XLSX.utils.aoa_to_sheet(studentRows);
  XLSX.utils.book_append_sheet(wb, wsStudents, isEn ? 'Student Records' : '學生批改記錄');

  // Sheet 3: Per-question analysis
  const qRows = [
    isEn
      ? [
          'Item / Question',
          'BAFS Concept Tag',
          'Attempts',
          'Average Marks',
          'Max Marks',
          'Accuracy (%)',
          'Common Mistake Summary',
        ]
      : ['題號', 'BAFS 概念標籤', '作答人數', '平均分', '滿分', '得分率(%)', '常見錯處摘要'],
    ...stats.questionStats.map((q) => [
      q.questionNo,
      q.conceptTag,
      q.attempts,
      q.avgScore,
      q.maxScore,
      q.accuracyPercent,
      q.commonMistake,
    ]),
  ];
  const wsQuestions = XLSX.utils.aoa_to_sheet(qRows);
  XLSX.utils.book_append_sheet(wb, wsQuestions, isEn ? 'Question Analysis' : '逐題分析');

  const safeCode = stats.assignment.code.replace(/[^A-Za-z0-9_-]/g, '_');
  XLSX.writeFile(wb, isEn ? `${safeCode}_Class_Report.xlsx` : `${safeCode}_全班表現報告.xlsx`);
}
