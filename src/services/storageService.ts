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
import { getStorage, ref, uploadString, getDownloadURL, FirebaseStorage } from 'firebase/storage';
import { Assignment, Submission } from '../types';

const ASSIGNMENTS_KEY = 'bafs_hw_assignments_v1';
const SUBMISSIONS_KEY = 'bafs_hw_submissions_v1';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  storage = getStorage(app);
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
  {
    id: 'sub-demo-2',
    assignmentId: 'asg-acct-01',
    assignmentCode: 'BAFS-4A-01',
    studentClass: '4A',
    studentNo: '05',
    studentName: '林嘉欣',
    images: [],
    submittedAt: '2026-12-10T15:05:00.000Z',
    grading: {
      totalScore: 7.5,
      maxScore: 10,
      overallFeedback: '基本概念不俗，但第 2 題誤將賖購寫成「應收帳款」，另外第 3 題支票付款應記「銀行存款」而非「現金」。',
      strengths: ['第 1 題東主資本分錄全對'],
      weaknesses: ['混淆應付帳款與應收帳款', '以支票付款時誤用現金科目'],
      questions: [
        {
          questionNo: 'Q1',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized: '借：銀行存款 $80,000；貸：資本 $80,000',
          mistakeExplanation: '作答正確。',
          correctAnswer: '借：銀行存款 $80,000；貸：資本 $80,000',
          bafsConceptTag: '東主資本分錄',
        },
        {
          questionNo: 'Q2',
          status: 'partial',
          score: 1.5,
          maxScore: 3,
          studentAnswerRecognized: '借：購貨 $12,000；貸：應收帳款 $12,000',
          mistakeExplanation: '賖購貨品屬於欠供應商款項（負債增加），貸方應為「應付帳款」，而非「應收帳款」。',
          correctAnswer: '借：購貨 $12,000；貸：應付帳款－大華貿易 $12,000',
          bafsConceptTag: '應付帳款 vs 應收帳款',
        },
        {
          questionNo: 'Q3',
          status: 'partial',
          score: 3,
          maxScore: 4,
          studentAnswerRecognized: '借：租金 $6,500；貸：現金 $6,500',
          mistakeExplanation: '題目指明「以支票支付」，因此貸方應記「銀行存款」，而非「現金」。',
          correctAnswer: '借：租金 $6,500；貸：銀行存款 $6,500',
          bafsConceptTag: '銀行存款 vs 現金',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: '2026-12-10T15:05:06.000Z',
    },
  },
  {
    id: 'sub-demo-3',
    assignmentId: 'asg-acct-01',
    assignmentCode: 'BAFS-4A-01',
    studentClass: '4A',
    studentNo: '12',
    studentName: '黃浩然',
    images: [],
    submittedAt: '2026-12-10T16:40:00.000Z',
    grading: {
      totalScore: 4,
      maxScore: 10,
      overallFeedback: '你需要重點複習借貸方向規則！第 1 及第 2 題均出現借貸方向掉轉的情況，建議重新溫習「資產與費用增加記借方；負債與資本增加記貸方」。',
      strengths: ['第 3 題租金支出完全正確'],
      weaknesses: ['複式記帳借貸方向掉轉', '混淆應付帳款與應收帳款'],
      questions: [
        {
          questionNo: 'Q1',
          status: 'wrong',
          score: 0,
          maxScore: 3,
          studentAnswerRecognized: '借：資本 $80,000；貸：銀行存款 $80,000',
          mistakeExplanation: '借貸方向完全掉轉！銀行存款（資產）增加應記借方，資本增加應記貸方。',
          correctAnswer: '借：銀行存款 $80,000；貸：資本 $80,000',
          bafsConceptTag: '複式記帳方向',
        },
        {
          questionNo: 'Q2',
          status: 'wrong',
          score: 0,
          maxScore: 3,
          studentAnswerRecognized: '借：應收帳款 $12,000；貸：購貨 $12,000',
          mistakeExplanation: '購貨屬於開支／貨品增加，應記借方；且賖購對象為供應商，應貸記「應付帳款」。',
          correctAnswer: '借：購貨 $12,000；貸：應付帳款－大華貿易 $12,000',
          bafsConceptTag: '應付帳款 vs 應收帳款',
        },
        {
          questionNo: 'Q3',
          status: 'correct',
          score: 4,
          maxScore: 4,
          studentAnswerRecognized: '借：租金 $6,500；貸：銀行存款 $6,500',
          mistakeExplanation: '作答正確！',
          correctAnswer: '借：租金 $6,500；貸：銀行存款 $6,500',
          bafsConceptTag: '費用支出分錄',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: '2026-12-10T16:40:04.000Z',
    },
  },
  {
    id: 'sub-demo-4',
    assignmentId: 'asg-mgmt-01',
    assignmentCode: 'BAFS-5B-02',
    studentClass: '5B',
    studentNo: '03',
    studentName: '張詠詩',
    images: [],
    submittedAt: '2026-12-10T17:12:00.000Z',
    grading: {
      totalScore: 8,
      maxScore: 10,
      overallFeedback: '商業管理概念準確，第 1 題完整取滿分；第 2 題「控制」部分若能補充比較實際營業額與預算目標的具體動作可取滿分。',
      strengths: ['準確運用有限債務責任與獨立法人地位', '有結合咖啡店個案作答'],
      weaknesses: ['「控制」職能欠缺糾正偏差步驟'],
      questions: [
        {
          questionNo: 'Q1',
          status: 'correct',
          score: 4,
          maxScore: 4,
          studentAnswerRecognized: '有限公司具有限債務責任及較易透過發行股份籌集資金。',
          mistakeExplanation: '作答正確，概念與解釋齊備。',
          correctAnswer: '有限債務責任（2分）、獨立法人地位／較易集資（2分）',
          bafsConceptTag: '企業擁有權類型',
        },
        {
          questionNo: 'Q2',
          status: 'partial',
          score: 4,
          maxScore: 6,
          studentAnswerRecognized: '計劃是訂立咖啡店開業目標及排更表；控制是監督員工表現。',
          mistakeExplanation: '「計劃」解釋清楚（3分）；「控制」只提監督（1分），欠缺「比較實際表現與標準並採取糾正行動」。',
          correctAnswer: '控制應包含量度實際銷售額、與目標比較及作出糾正措施。',
          bafsConceptTag: '管理職能（個案應用）',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: '2026-12-10T17:12:05.000Z',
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
    const q = query(collection(db, 'assignments'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Assignment);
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
    const q = query(collection(db, 'submissions'), orderBy('submittedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Submission);
  }
  ensureSeededLocal();
  const raw = localStorage.getItem(SUBMISSIONS_KEY);
  return raw ? (JSON.parse(raw) as Submission[]) : [];
}

export async function uploadHomeworkImages(
  assignmentCode: string,
  submissionId: string,
  dataUrls: string[]
): Promise<string[]> {
  if (storage) {
    const urls: string[] = [];
    for (let i = 0; i < dataUrls.length; i++) {
      const storageRef = ref(storage, `submissions/${assignmentCode}/${submissionId}_p${i + 1}.jpg`);
      await uploadString(storageRef, dataUrls[i], 'data_url');
      urls.push(await getDownloadURL(storageRef));
    }
    return urls;
  }
  // In local demo mode, store compressed data URLs directly (trim if huge)
  return dataUrls;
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
    // If localStorage quota is exceeded by large images, keep metadata + first thumbnail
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
