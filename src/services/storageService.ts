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

export type CloudSyncStatus = 'connected' | 'permission_denied' | 'local_only';

let cloudSyncStatus: CloudSyncStatus = isFirebaseConfigured ? 'connected' : 'local_only';

export function getCloudSyncStatus(): CloudSyncStatus {
  return cloudSyncStatus;
}

let app: FirebaseApp | null = null;
let rtdb: Database | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  rtdb = getDatabase(app);
}

const OWNERSHIP_TEST_ASSIGNMENT: Assignment = {
  id: 'asg-ownership-01',
  code: 'BAFS-BM-01',
  title: '企業擁有權類型短答練習',
  targetClass: '4A',
  totalStudents: 30,
  category: 'management',
  dueDate: '2026-12-18',
  totalMarks: 10,
  questionSummary:
    '共 3 題簡短應用題（滿分 10 分），涵蓋獨資企業、普通合夥、私人有限公司及公眾有限公司的比較。請於網上閱讀題目，在紙上寫下簡短答案（註明題號 Q1、Q2、Q3），再拍照上傳。',
  questions: [
    {
      questionNo: '第 1 題',
      marks: 3,
      scenario:
        '志明打算在屯門獨自開設一間小型單車維修店，但擔心日後生意虧損會連累自己名下的私人住宅和個人儲蓄。',
      requirement:
        '建議一種最切合志明需要的企業擁有權類型（1 分），並簡述一項主要原因（2 分）。',
    },
    {
      questionNo: '第 2 題',
      marks: 3,
      scenario:
        '美玲經營一間獨資花店，近日訂單大增，她既欠缺足夠資金添置冷藏設備，又分身不暇兼顧日常送貨與帳目管理，於是考慮邀請熟悉營運的朋友家豪成為普通合夥人。',
      requirement: '列舉並簡述美玲邀請家豪加入成為普通合夥人的一項好處（3 分）。',
    },
    {
      questionNo: '第 3 題',
      marks: 4,
      scenario:
        '雅晴與數名家人共同擁有一間本地連鎖麵包店，現以私人有限公司形式經營。為了籌集大量資金在全港增設十間分店，雅晴計劃將公司轉為公眾有限公司並申請上市。',
      requirement:
        '(a) 指出轉為公眾有限公司如何協助該麵包店達成擴充目標。（2 分）\n(b) 指出轉為公眾有限公司後，該麵包店需要面對的一項限制或代價。（2 分）',
    },
  ],
  markingScheme: `Q1（3分）：
- 建議類型：私人有限公司／有限公司（1分）
- 原因：股東享有有限債務責任（1分），即使公司虧損或清盤，志明只須以投入公司的資本為限承擔債務，不會連累其個人住宅及儲蓄（1分）。（如只寫「有限責任」未結合個人資產，原因給1分。）

Q2（3分）：
- 列舉並結合花店情景簡述一項合理好處（好處1分＋結合情景簡述2分；只列名稱未結合情景最多給1分），接受以下任何一項：
  1. 較多資金來源：家豪可注入額外資本，協助添置冷藏設備；
  2. 分擔管理工作／專長互補：家豪熟悉營運，可協助分擔送貨或帳目管理，減輕美玲工作負擔；
  3. 共同分擔風險／虧損：日後若有虧損可由兩位合夥人共同承擔。

Q3（4分）：
- (a)（2分）：公眾有限公司可向公眾公開發行股份／透過股市集資（1分），籌集大量資金以在全港增設十間分店（1分）。
- (b)（2分）：指出並簡述一項合理限制（概念1分＋簡述1分），接受以下任何一項：
  1. 失去財務資料保密性：必須定期向公眾公開披露財務報表；
  2. 家族控制權可能被稀釋／面臨敵意收購風險：股份可自由轉讓，外來投資者可購入大量股份；
  3. 成立及日常合規／監管成本較高：須遵守更嚴格的法規及上市要求。`,
  createdAt: '2026-12-14T11:00:00.000Z',
  isActive: true,
};

const SAMPLE_ASSIGNMENTS: Assignment[] = [
  OWNERSHIP_TEST_ASSIGNMENT,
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
Q2 (3分): 借：購貨 $12,000 (1.5分)；貸：應付貨款－大華貿易 $12,000 (1.5分)。如寫「應收貨款」扣1.5分。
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

function normalizeAssignment(a: Assignment): Assignment {
  return {
    ...a,
    questions: Array.isArray(a.questions) ? a.questions : undefined,
  };
}

function normalizeSubmission(s: Submission): Submission {
  return {
    ...s,
    images: Array.isArray(s.images) ? s.images : [],
    grading: {
      ...s.grading,
      strengths: Array.isArray(s.grading?.strengths) ? s.grading.strengths : [],
      weaknesses: Array.isArray(s.grading?.weaknesses) ? s.grading.weaknesses : [],
      questions: Array.isArray(s.grading?.questions) ? s.grading.questions : [],
    },
  };
}

function sortAssignments(list: Assignment[]): Assignment[] {
  return [...list].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

function ensureOwnershipAssignment(list: Assignment[]): { list: Assignment[]; changed: boolean } {
  const existing = list.find((a) => a.id === OWNERSHIP_TEST_ASSIGNMENT.id);
  if (existing && Array.isArray(existing.questions) && existing.questions.length > 0) {
    return { list, changed: false };
  }
  const rest = list.filter((a) => a.id !== OWNERSHIP_TEST_ASSIGNMENT.id);
  return { list: [OWNERSHIP_TEST_ASSIGNMENT, ...rest], changed: true };
}

function ensureSeededLocal(): void {
  if (!localStorage.getItem(ASSIGNMENTS_KEY)) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(SAMPLE_ASSIGNMENTS));
  }
  if (!localStorage.getItem(SUBMISSIONS_KEY)) {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify([]));
  }
}

function readLocalAssignments(): Assignment[] {
  ensureSeededLocal();
  const raw = localStorage.getItem(ASSIGNMENTS_KEY);
  const parsed = raw ? (JSON.parse(raw) as Assignment[]).map(normalizeAssignment) : [];
  const { list, changed } = ensureOwnershipAssignment(parsed);
  if (changed) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
  }
  return sortAssignments(list);
}

function readLocalSubmissions(): Submission[] {
  ensureSeededLocal();
  const raw = localStorage.getItem(SUBMISSIONS_KEY);
  const parsed = raw ? (JSON.parse(raw) as Submission[]).map(normalizeSubmission) : [];
  return parsed.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
}

function updateStatusFromError(err: unknown): void {
  const msg = String(err || '');
  if (/permission/i.test(msg)) {
    cloudSyncStatus = 'permission_denied';
  } else if (isFirebaseConfigured) {
    cloudSyncStatus = 'permission_denied';
  } else {
    cloudSyncStatus = 'local_only';
  }
}

export async function listAssignments(): Promise<Assignment[]> {
  if (rtdb) {
    try {
      const snap = await get(ref(rtdb, 'assignments'));
      cloudSyncStatus = 'connected';
      if (!snap.exists()) {
        const seedObj: Record<string, Assignment> = {};
        for (const asg of SAMPLE_ASSIGNMENTS) {
          seedObj[asg.id] = JSON.parse(JSON.stringify(asg));
        }
        await set(ref(rtdb, 'assignments'), seedObj);
        return sortAssignments(SAMPLE_ASSIGNMENTS);
      }
      const val = snap.val() as Record<string, Assignment>;
      const normalized = Object.values(val).map(normalizeAssignment);
      const { list, changed } = ensureOwnershipAssignment(normalized);
      if (changed) {
        try {
          await set(
            ref(rtdb, `assignments/${OWNERSHIP_TEST_ASSIGNMENT.id}`),
            JSON.parse(JSON.stringify(OWNERSHIP_TEST_ASSIGNMENT))
          );
        } catch (writeErr) {
          console.warn('RTDB upsert ownership assignment failed:', writeErr);
          updateStatusFromError(writeErr);
        }
      }
      return sortAssignments(list);
    } catch (err) {
      console.warn('RTDB listAssignments fallback to local:', err);
      updateStatusFromError(err);
    }
  } else {
    cloudSyncStatus = 'local_only';
  }
  return readLocalAssignments();
}

export async function saveAssignment(assignment: Assignment): Promise<void> {
  if (rtdb) {
    try {
      const clean = JSON.parse(JSON.stringify(assignment));
      await set(ref(rtdb, `assignments/${assignment.id}`), clean);
      cloudSyncStatus = 'connected';
      return;
    } catch (err) {
      console.warn('RTDB saveAssignment fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalAssignments();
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
    try {
      await remove(ref(rtdb, `assignments/${assignmentId}`));
      cloudSyncStatus = 'connected';
      return;
    } catch (err) {
      console.warn('RTDB deleteAssignment fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalAssignments().filter((a) => a.id !== assignmentId);
  localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
}

export async function listSubmissions(): Promise<Submission[]> {
  const localSubs = readLocalSubmissions();
  if (rtdb) {
    try {
      const snap = await get(ref(rtdb, 'submissions'));
      if (cloudSyncStatus !== 'permission_denied') {
        cloudSyncStatus = 'connected';
      }
      const rtdbSubs = snap.exists()
        ? Object.values(snap.val() as Record<string, Submission>).map(normalizeSubmission)
        : [];
      if (localSubs.length === 0) {
        return rtdbSubs.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
      }
      // Merge any local fallback submissions without duplicates
      const seen = new Set(rtdbSubs.map((s) => s.id));
      const merged = [...rtdbSubs, ...localSubs.filter((s) => !seen.has(s.id))];
      return merged.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
    } catch (err) {
      console.warn('RTDB listSubmissions fallback to local:', err);
      updateStatusFromError(err);
    }
  } else {
    cloudSyncStatus = 'local_only';
  }
  return localSubs;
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
    try {
      // Firebase RTDB does not accept undefined fields
      const clean = JSON.parse(JSON.stringify(submission));
      await set(ref(rtdb, `submissions/${submission.id}`), clean);
      cloudSyncStatus = 'connected';
      return;
    } catch (err) {
      console.warn('RTDB saveSubmission fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalSubmissions();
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
    try {
      const cleanPatch = JSON.parse(JSON.stringify(patch));
      await update(ref(rtdb, `submissions/${submissionId}`), cleanPatch);
      cloudSyncStatus = 'connected';
      return;
    } catch (err) {
      console.warn('RTDB updateSubmissionReview fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalSubmissions();
  const updated = list.map((s) => (s.id === submissionId ? { ...s, ...patch } : s));
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(updated));
}
