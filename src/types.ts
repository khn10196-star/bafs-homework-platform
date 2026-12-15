export type AppLang = 'zh' | 'en';

export type SubjectCategory = 'accounting' | 'management' | 'mixed';

export interface AssignmentQuestion {
  questionNo: string;
  questionNoEn?: string;
  marks: number;
  scenario: string;
  scenarioEn?: string;
  requirement: string;
  requirementEn?: string;
}

export interface Assignment {
  id: string;
  code: string; // e.g. BAFS-AC-01
  title: string;
  titleEn?: string;
  targetClass: string; // e.g. 5B, 4A
  totalStudents: number;
  category: SubjectCategory;
  dueDate: string;
  totalMarks: number;
  questionSummary: string;
  questionSummaryEn?: string;
  questions?: AssignmentQuestion[];
  markingScheme: string;
  createdAt: string;
  isActive: boolean;
}

export interface QuestionFeedback {
  questionNo: string; // e.g. Q1(a), Q2
  status: 'correct' | 'partial' | 'wrong';
  score: number;
  maxScore: number;
  studentAnswerRecognized: string;
  mistakeExplanation: string;
  correctAnswer: string;
  bafsConceptTag: string; // e.g. 複式記帳方向, 試算表平衡, 管理職能-計劃
}

export interface GradingResult {
  totalScore: number;
  maxScore: number;
  overallFeedback: string;
  strengths: string[];
  weaknesses: string[];
  questions: QuestionFeedback[];
  ocrTranscript?: string;
  gradedBy: string;
  gradedAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  assignmentCode: string;
  studentClass: string;
  studentNo?: string; // Optional legacy field; no longer collected for privacy
  studentName: string; // Stores student animal codename (e.g. 熊熊) — never real name
  images: string[]; // Storage URLs or compressed base64 data URLs
  submittedAt: string;
  grading: GradingResult;
  teacherReviewed?: boolean;
  teacherOverrideScore?: number;
  teacherComment?: string;
}

export interface ClassReportStats {
  assignment: Assignment;
  submittedCount: number;
  missingCount: number;
  submissionRate: number;
  averageScore: number;
  averagePercent: number;
  highestScore: number;
  lowestScore: number;
  passCount: number;
  passRate: number;
  questionStats: {
    questionNo: string;
    attempts: number;
    avgScore: number;
    maxScore: number;
    accuracyPercent: number;
    commonMistake: string;
    conceptTag: string;
  }[];
  topWeakConcepts: {
    concept: string;
    errorCount: number;
    affectedStudents: string[];
  }[];
  studentsNeedingFollowUp: Submission[];
}
