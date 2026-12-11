import { initializeApp, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  setDoc,
  doc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  Firestore,
} from 'firebase/firestore';
import { Assignment, Submission } from '../types';

const ASSIGNMENTS_KEY = 'bafs_hw_assignments_v1';
const SUBMISSIONS_KEY = 'bafs_hw_submissions_v1';

// Public Firebase Web App config for dedicated CMACCK BAFS Homework project (cmacck-bafs-homework)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDnlZL6jnhrEPbeWDpOy7RmBHwjQmqW0kY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'cmacck-bafs-homework.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'cmacck-bafs-homework',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'cmacck-bafs-homework.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '877760208481',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:877760208481:web:bab5f00c526aef75df1420',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
}

const SAMPLE_ASSIGNMENTS: Assignment[] = [
  {
    id: 'asg-acct-01',
    code: 'BAFS-4A-01',
    title: '基本會計練習一：複式記帳與日記簿分錄',
    targetClass: '4A',
    totalStudents: 28,
    category: 'accounting',
    dueDate: '2026-12-18',
    totalMarks: 10,
    questionSummary:
      '共 3 題日記簿分錄：Q1 東主投入資本 $80,000（3分）；Q2 向大華貿易賖購貨品 $12,000（3分）；Q3 以支票支付店舖租金 $6,500（4分）。',
    markingScheme: `Q1 (3分): 借：銀行存款 $80,000 (1.5分)；貸：資本 $80,000 (1.5分)
Q2 (3分): 借：購貨 $12,000 (1.5分)；貸：應付帳款－大華貿易 $12,000 (1.5分)。如寫「應收帳款」扣1.5分。
Q3 (4分): 借：租金 $6,500 (2分)；貸：銀行存款 $6,500 (2分)。如寫「現金」扣1分。`,
    createdAt: '2026-12-10T09:00:00.000Z',
    isActive: true,
  },
  {
    id: 'asg-mgmt-01',
    code: 'BAFS-5B-02',
    title: '商業管理短答練習：企業擁有權類型與管理職能',
    targetClass: '5B',
    totalStudents: 30,
    category: 'management',
    dueDate: '2026-12-20',
    totalMarks: 10,
    questionSummary:
      '共 2 題短答題：Q1 列出並解釋有限公司相對獨資企業的兩項優勢（4分）；Q2 結合咖啡店開業個案，說明「計劃」及「控制」職能如何協助經理提升表現（6分）。',
    markingScheme: `Q1 (4分): 每項優勢 2 分（概念 1 分＋解釋 1 分）：有限債務責任、獨立法人地位／延續性、較容易籌集資金。
Q2 (6分): 計劃（3分）：訂立明確目標（如首季營業額）及資源／人手分配；控制（3分）：量度實際表現、與標準比較並採取糾正行動。只列名稱不結合個案最多給一半分數。`,
    createdAt: '2026-12-10T10:30:00.000Z',
    isActive: true,
  },
];

const SAMPLE_SUBMISSIONS: Submission[] = [
  {
    id: 'sub-demo-1',
    assignmentId: 'asg-acct-01',
    assignmentCode: 'BAFS-4A-01',
    studentClass: '4A',
    studentNo: '01',
    studentName: '陳子朗',
    images: [],
    submittedAt: '2026-12-10T14:20:00.000Z',
    teacherReviewed: true,
    teacherComment: '表現出色，分錄格式規範！',
    grading: {
      totalScore: 10,
      maxScore: 10,
      overallFeedback: '全卷表現非常優秀！三題分錄的借貸方向、科目名稱及金額皆完全準確。',
      strengths: ['完全掌握資產、負債、資本及費用的借貸規則', '準確區分銀行存款與現金'],
      weaknesses: [],
      questions: [
        {
          questionNo: 'Q1',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized: '借：銀行存款 $80,000；貸：資本 $80,000',
          mistakeExplanation: '作答正確，步驟清晰。',
          correctAnswer: '借：銀行存款 $80,000；貸：資本 $80,000',
          bafsConceptTag: '東主資本分錄',
        },
        {
          questionNo: 'Q2',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized: '借：購貨 $12,000；貸：應付帳款－大華貿易 $12,000',
          mistakeExplanation: '作答正確，清楚標註供應商名稱。',
          correctAnswer: '借：購貨 $12,000；貸：應付帳款－大華貿易 $12,000',
          bafsConceptTag: '應付帳款 vs 應收帳款',
        },
        {
          questionNo: 'Q3',
          status: 'correct',
          score: 4,
          maxScore: 4,
          studentAnswerRecognized: '借：租金 $6,500；貸：銀行存款 $6,500',
          mistakeExplanation: '作答正確。',
          correctAnswer: '借：租金 $6,500；貸：銀行存款 $6,500',
          bafsConceptTag: '費用支出分錄',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: '2026-12-10T14:20:05.000Z',
    },
  },
];

function ensureSeededLocal(): void {
  if (!localStorage.getItem(ASSIGNMENTS_KEY)) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(SAMPLE_ASSIGNMENTS));
  }
  if (!localStorage.getItem(SUBMISSIONS_KEY)) {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(SAMPLE_SUBMISSIONS));
  }
}

export async function listAssignments(): Promise<Assignment[]> {
  if (db) {
    try {
      const q = query(collection(db, 'assignments'), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      if (snap.empty) {
        // Auto-seed 2 BAFS sample assignments on brand-new Firestore DB
        for (const asg of SAMPLE_ASSIGNMENTS) {
          await setDoc(doc(db, 'assignments', asg.id), asg);
        }
        return SAMPLE_ASSIGNMENTS;
      }
      return snap.docs.map((d) => d.data() as Assignment);
    } catch (err) {
      console.warn('Firestore listAssignments fallback to local:', err);
    }
  }
  ensureSeededLocal();
  const raw = localStorage.getItem(ASSIGNMENTS_KEY);
  return raw ? (JSON.parse(raw) as Assignment[]) : [];
}

export async function saveAssignment(assignment: Assignment): Promise<void> {
  if (db) {
    await setDoc(doc(db, 'assignments', assignment.id), assignment);
    return;
  }
  ensureSeededLocal();
  const list = await listAssignments();
  const idx = list.findIndex((a) => a.id === assignment.id);
  if (idx >= 0) {
    list[idx] = assignment;
  } else {
    list.unshift(assignment);
  }
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  if (db) {
    await deleteDoc(doc(db, 'assignments', assignmentId));
    return;
  }
  const list = (await listAssignments()).filter((a) => a.id !== assignmentId);
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
}

export async function listSubmissions(): Promise<Submission[]> {
  if (db) {
    try {
      const q = query(collection(db, 'submissions'), orderBy('submittedAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Submission);
    } catch (err) {
      console.warn('Firestore listSubmissions fallback to local:', err);
    }
  }
  ensureSeededLocal();
  const raw = localStorage.getItem(SUBMISSIONS_KEY);
  return raw ? (JSON.parse(raw) as Submission[]) : [];
}

/**
 * Spark-free-tier friendly image packaging:
 * Stores compressed JPEG data URLs directly inside Firestore document
 * (ensuring total payload stays safely under Firestore's 1 MiB document cap).
 */
export async function uploadHomeworkImages(
  _assignmentCode: string,
  _submissionId: string,
  dataUrls: string[]
): Promise<string[]> {
  const MAX_TOTAL_CHARS = 780_000; // ~780KB safe margin under 1 MiB Firestore limit
  const kept: string[] = [];
  let total = 0;
  for (const url of dataUrls) {
    if (total + url.length <= MAX_TOTAL_CHARS) {
      kept.push(url);
      total += url.length;
    } else {
      break;
    }
  }
  return kept;
}

export async function saveSubmission(submission: Submission): Promise<void> {
  if (db) {
    await setDoc(doc(db, 'submissions', submission.id), submission);
    return;
  }
  ensureSeededLocal();
  const list = await listSubmissions();
  list.unshift(submission);
  try {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list));
  } catch {
    const compact = list.map((s, idx) => (idx > 5 ? { ...s, images: [] } : s));
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(compact));
  }
}

export async function updateSubmissionReview(
  submissionId: string,
  patch: { teacherReviewed: boolean; teacherOverrideScore?: number; teacherComment?: string }
): Promise<void> {
  if (db) {
    await updateDoc(doc(db, 'submissions', submissionId), patch);
    return;
  }
  const list = await listSubmissions();
  const updated = list.map((s) => (s.id === submissionId ? { ...s, ...patch } : s));
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(updated));
}
