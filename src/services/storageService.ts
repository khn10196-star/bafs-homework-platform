import { initializeApp, FirebaseApp } from 'firebase/app';
import { getDatabase, ref, get, set, update, remove, Database } from 'firebase/database';
import { Assignment, Submission } from '../types';

const ASSIGNMENTS_KEY = 'bafs_hw_assignments_v1';
const SUBMISSIONS_KEY = 'bafs_hw_submissions_v1';

// Public Firebase Web App config for dedicated CMACCK BAFS Homework project (cmacck-bafs-homework)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDnlZL6jnhrEPbeWDpOy7RmBHwjQmqW0kY',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'cmacck-bafs-homework.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://cmacck-bafs-homework-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'cmacck-bafs-homework',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'cmacck-bafs-homework.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '877760208481',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID || '1:877760208481:web:bab5f00c526aef75df1420',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.databaseURL
);

let app: FirebaseApp | null = null;
let rtdb: Database | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  rtdb = getDatabase(app);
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

function ensureSeededLocal(): void {
  if (!localStorage.getItem(ASSIGNMENTS_KEY)) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(SAMPLE_ASSIGNMENTS));
  }
  if (!localStorage.getItem(SUBMISSIONS_KEY)) {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([]));
  }
}

export async function listAssignments(): Promise<Assignment[]> {
  if (rtdb) {
    try {
      const snap = await get(ref(rtdb, 'assignments'));
      if (!snap.exists()) {
        // Auto-seed 2 BAFS sample assignments on brand-new Realtime Database
        const seedObj: Record<string, Assignment> = {};
        for (const asg of SAMPLE_ASSIGNMENTS) {
          seedObj[asg.id] = asg;
        }
        await set(ref(rtdb, 'assignments'), seedObj);
        return SAMPLE_ASSIGNMENTS;
      }
      const val = snap.val() as Record<string, Assignment>;
      return Object.values(val).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    } catch (err) {
      console.warn('RTDB listAssignments fallback to local:', err);
    }
  }
  ensureSeededLocal();
  const raw = localStorage.getItem(ASSIGNMENTS_KEY);
  return raw ? (JSON.parse(raw) as Assignment[]) : [];
}

export async function saveAssignment(assignment: Assignment): Promise<void> {
  if (rtdb) {
    await set(ref(rtdb, `assignments/${assignment.id}`), assignment);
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
  if (rtdb) {
    await remove(ref(rtdb, `assignments/${assignmentId}`));
    return;
  }
  const list = (await listAssignments()).filter((a) => a.id !== assignmentId);
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
}

export async function listSubmissions(): Promise<Submission[]> {
  if (rtdb) {
    try {
      const snap = await get(ref(rtdb, 'submissions'));
      if (!snap.exists()) return [];
      const val = snap.val() as Record<string, Submission>;
      return Object.values(val)
        .map((s) => ({
          ...s,
          images: Array.isArray(s.images) ? s.images : [],
          grading: {
            ...s.grading,
            strengths: Array.isArray(s.grading?.strengths) ? s.grading.strengths : [],
            weaknesses: Array.isArray(s.grading?.weaknesses) ? s.grading.weaknesses : [],
            questions: Array.isArray(s.grading?.questions) ? s.grading.questions : [],
          },
        }))
        .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
    } catch (err) {
      console.warn('RTDB listSubmissions fallback to local:', err);
    }
  }
  ensureSeededLocal();
  const raw = localStorage.getItem(SUBMISSIONS_KEY);
  return raw ? (JSON.parse(raw) as Submission[]) : [];
}

/**
 * Spark-free-tier friendly image packaging for Realtime Database:
 * Keeps compressed JPEG data URLs safely sized for fast multi-device sync.
 */
export async function uploadHomeworkImages(
  _assignmentCode: string,
  _submissionId: string,
  dataUrls: string[]
): Promise<string[]> {
  return dataUrls.slice(0, 6);
}

export async function saveSubmission(submission: Submission): Promise<void> {
  if (rtdb) {
    // Firebase RTDB does not accept undefined fields
    const clean = JSON.parse(JSON.stringify(submission));
    await set(ref(rtdb, `submissions/${submission.id}`), clean);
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
  if (rtdb) {
    const cleanPatch = JSON.parse(JSON.stringify(patch));
    await update(ref(rtdb, `submissions/${submissionId}`), cleanPatch);
    return;
  }
  const list = await listSubmissions();
  const updated = list.map((s) => (s.id === submissionId ? { ...s, ...patch } : s));
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(updated));
}
