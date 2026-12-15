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

const REMOVED_DEMO_IDS = new Set(['asg-acct-01', 'asg-mgmt-01']);

const TACCOUNT_ASSIGNMENT: Assignment = {
  id: 'asg-taccount-01',
  code: 'BAFS-AC-01',
  title: '複式記帳與 T 帳結平練習',
  titleEn: 'Double-Entry Bookkeeping & Balancing T-Accounts Practice',
  targetClass: '4A',
  totalStudents: 30,
  category: 'accounting',
  dueDate: '2026-12-18',
  totalMarks: 25,
  questionSummary:
    '共 5 宗交易，開立 5 個 T 帳並於月底結平（滿分 25 分）。每項分錄日期、帳名及數字全對得 2 分；錯日期或錯數字扣 1 分；錯帳名或開錯 T 帳／借貸方向得 0 分；每個 T 帳正確結平得 1 分。',
  questionSummaryEn:
    '5 transactions requiring 5 T-accounts balanced off at month end (Total: 25 marks). Each entry: 2 marks if date, account name, amount and Dr/Cr side are all correct; -1 mark for wrong date or wrong amount; 0 marks for wrong account name or wrong T-account/side; 1 mark per T-account correctly balanced off.',
  questions: [
    {
      questionNo: '第 1 題',
      questionNoEn: 'Question 1',
      marks: 25,
      scenario: `啟文文具店於 2026年11月 開業，期內發生以下交易：
2026年11月1日　東主存入 $50 000 至商業銀行戶口作為開業資本。
2026年11月6日　向恆通公司賖購貨品 $14 000。
2026年11月15日　現銷貨品 $22 000，即時收到支票並存入銀行。
2026年11月24日　以支票償還恆通公司部分欠款 $9 000。
2026年11月28日　以支票購貨 $6 000。`,
      scenarioEn: `K Lam Stationery commenced business in November 2026. The following transactions took place during the month:
Nov 1　The owner deposited $50 000 into the business bank account as capital.
Nov 6　Purchased goods on credit from Hang Tung Co. for $14 000.
Nov 15　Sold goods for $22 000 and received a cheque immediately.
Nov 24　Paid Hang Tung Co. $9 000 by cheque in partial settlement of the amount owed.
Nov 28　Purchased goods for $6 000 by cheque.`,
      requirement: `在紙上開立以下 5 個分類帳戶（T 帳）記錄上述交易，並於 2026年11月30日結平所有帳戶（須列明「結餘轉下」及 12月1日「承上結餘」）：
(1) 銀行存款帳　(2) 資本帳　(3) 購貨帳　(4) 恆通公司帳　(5) 銷貨帳`,
      requirementEn: `Prepare the following 5 ledger accounts (T-accounts) on paper to record the above transactions, and balance off all accounts as at Nov 30, 2026 (showing both 'Balance c/d' and Dec 1 'Balance b/d'):
(1) Cash at bank　(2) Capital　(3) Purchases　(4) Hang Tung Co.　(5) Sales`,
    },
  ],
  markingScheme: `【嚴格評分準則（滿分 25 分）】
一、分錄項目（共 10 項，每項滿分 2 分，合共 20 分）：
- 日期、對方帳名、數字、T 帳名稱及借貸方向（借/貸 或 Dr/Cr）全部正確：得 2 分。
- 若 T 帳、借貸方向及對方帳名正確，但「日期錯誤／漏寫」或「數字錯誤」：每犯一項扣 1 分（只錯其一得 1 分；兩者皆錯得 0 分）。
- 若「對方帳名寫錯」或「入錯 T 帳」或「借貸方向倒轉」：該項一律得 0 分。
- 術語接受範圍：中文接受「銀行存款／銀行存款帳」、「恆通公司／應付貨款－恆通公司」；英文接受「Cash at bank／Bank」、「Hang Tung Co.／Trade payables — Hang Tung Co.」（不接受單寫「銀行」或「Bank deposits」）。

二、月底結平（共 5 個 T 帳，每個結平 1 分，合共 5 分）：
- 須於 11月30日（Nov 30）正確寫出「結餘轉下」（Balance c/d）及正確結餘金額、雙邊合計相等，並於反方向寫出 12月1日（Dec 1）「承上結餘」（Balance b/d）方得 1 分。
- 若漏寫結平、金額算錯、方向錯誤，或只簡寫「轉下／承上」（違背 EDB 2025 規範），該結平得 0 分並需於評語指出。

三、標準答案（5 個 T 帳，試算平衡 Dr $77 000 = Cr $77 000）：
1. 銀行存款帳 / Cash at bank（9分）：
   - 借 / Dr：11月1日 (Nov 1) 資本 (Capital) $50 000 [2分]；11月15日 (Nov 15) 銷貨 (Sales) $22 000 [2分]；合計 $72 000；12月1日 (Dec 1) 承上結餘 (Balance b/d) $57 000
   - 貸 / Cr：11月24日 (Nov 24) 恆通公司 (Hang Tung Co.) $9 000 [2分]；11月28日 (Nov 28) 購貨 (Purchases) $6 000 [2分]；11月30日 (Nov 30) 結餘轉下 (Balance c/d) $57 000 [結平 1分]；合計 $72 000

2. 資本帳 / Capital（3分）：
   - 借 / Dr：11月30日 (Nov 30) 結餘轉下 (Balance c/d) $50 000 [結平 1分]；合計 $50 000
   - 貸 / Cr：11月1日 (Nov 1) 銀行存款 (Cash at bank) $50 000 [2分]；合計 $50 000；12月1日 (Dec 1) 承上結餘 (Balance b/d) $50 000

3. 購貨帳 / Purchases（5分）：
   - 借 / Dr：11月6日 (Nov 6) 恆通公司 (Hang Tung Co.) $14 000 [2分]；11月28日 (Nov 28) 銀行存款 (Cash at bank) $6 000 [2分]；合計 $20 000；12月1日 (Dec 1) 承上結餘 (Balance b/d) $20 000
   - 貸 / Cr：11月30日 (Nov 30) 結餘轉下 (Balance c/d) $20 000 [結平 1分]；合計 $20 000

4. 恆通公司帳 / Hang Tung Co.（5分）：
   - 借 / Dr：11月24日 (Nov 24) 銀行存款 (Cash at bank) $9 000 [2分]；11月30日 (Nov 30) 結餘轉下 (Balance c/d) $5 000 [結平 1分]；合計 $14 000
   - 貸 / Cr：11月6日 (Nov 6) 購貨 (Purchases) $14 000 [2分]；合計 $14 000；12月1日 (Dec 1) 承上結餘 (Balance b/d) $5 000

5. 銷貨帳 / Sales（3分）：
   - 借 / Dr：11月30日 (Nov 30) 結餘轉下 (Balance c/d) $22 000 [結平 1分]；合計 $22 000
   - 貸 / Cr：11月15日 (Nov 15) 銀行存款 (Cash at bank) $22 000 [2分]；合計 $22 000；12月1日 (Dec 1) 承上結餘 (Balance b/d) $22 000`,
  createdAt: '2026-12-15T02:30:00.000Z',
  isActive: true,
};

const OWNERSHIP_TEST_ASSIGNMENT: Assignment = {
  id: 'asg-ownership-01',
  code: 'BAFS-BM-01',
  title: '企業擁有權類型短答練習',
  titleEn: 'Forms of Business Ownership Short Application Practice',
  targetClass: '4A',
  totalStudents: 30,
  category: 'management',
  dueDate: '2026-12-18',
  totalMarks: 10,
  questionSummary:
    '共 3 題簡短應用題（滿分 10 分），涵蓋獨資企業、普通合夥、私人有限公司及公眾有限公司的比較。請於網上閱讀題目，在紙上寫下簡短答案（註明題號 Q1、Q2、Q3），再拍照上傳。',
  questionSummaryEn:
    '3 short application questions (Total: 10 marks) covering sole proprietorship, general partnership, private limited company and public limited company. Read online, write brief answers on paper (labelled Q1, Q2, Q3), and upload a photo.',
  questions: [
    {
      questionNo: '第 1 題',
      questionNoEn: 'Question 1',
      marks: 3,
      scenario:
        '志明打算在屯門獨自開設一間小型單車維修店，但擔心日後生意虧損會連累自己名下的私人住宅和個人儲蓄。',
      scenarioEn:
        'C Ming plans to open a small bicycle repair shop on his own in Tuen Mun, but worries that future business losses could put his private flat and personal savings at risk.',
      requirement:
        '建議一種最切合志明需要的企業擁有權類型（1 分），並簡述一項主要原因（2 分）。',
      requirementEn:
        'Suggest the most suitable form of business ownership for C Ming (1 mark) and briefly state one major reason (2 marks).',
    },
    {
      questionNo: '第 2 題',
      questionNoEn: 'Question 2',
      marks: 3,
      scenario:
        '美玲經營一間獨資花店，近日訂單大增，她既欠缺足夠資金添置冷藏設備，又分身不暇兼顧日常送貨與帳目管理，於是考慮邀請熟悉營運的朋友家豪成為普通合夥人。',
      scenarioEn:
        'M Ling runs a flower shop as a sole proprietor. With surging orders recently, she lacks sufficient capital to buy refrigeration equipment and struggles to handle both daily deliveries and bookkeeping alone. She is considering inviting her friend K Ho, who is experienced in operations, to join as a general partner.',
      requirement: '列舉並簡述美玲邀請家豪加入成為普通合夥人的一項好處（3 分）。',
      requirementEn:
        'State and briefly explain one advantage for M Ling of inviting K Ho to join as a general partner (3 marks).',
    },
    {
      questionNo: '第 3 題',
      questionNoEn: 'Question 3',
      marks: 4,
      scenario:
        '雅晴與數名家人共同擁有一間本地連鎖麵包店，現以私人有限公司形式經營。為了籌集大量資金在全港增設十間分店，雅晴計劃將公司轉為公眾有限公司並申請上市。',
      scenarioEn:
        'C Ng and several family members own a local bakery chain currently operating as a private limited company. To raise substantial capital to open ten new branches across Hong Kong, C Ng plans to convert the company into a public limited company and apply for a stock exchange listing.',
      requirement:
        '(a) 指出轉為公眾有限公司如何協助該麵包店達成擴充目標。（2 分）\n(b) 指出轉為公眾有限公司後，該麵包店需要面對的一項限制或代價。（2 分）',
      requirementEn:
        '(a) State how converting into a public limited company helps the bakery achieve its expansion goal. (2 marks)\n(b) State one limitation or drawback the bakery will face after becoming a public limited company. (2 marks)',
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
  TACCOUNT_ASSIGNMENT,
  OWNERSHIP_TEST_ASSIGNMENT,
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

function syncBuiltInAssignments(list: Assignment[]): {
  list: Assignment[];
  changedIds: string[];
  removedIds: string[];
} {
  const removedIds: string[] = [];
  const filtered = list.filter((a) => {
    if (REMOVED_DEMO_IDS.has(a.id)) {
      removedIds.push(a.id);
      return false;
    }
    return true;
  });

  const changedIds: string[] = [];
  let result = [...filtered];

  // Ensure BAFS-AC-01 (T-accounts & balancing) exists with bilingual content
  const existingTAcc = result.find((a) => a.id === TACCOUNT_ASSIGNMENT.id);
  if (
    !existingTAcc ||
    !existingTAcc.titleEn ||
    !existingTAcc.questions?.[0]?.scenarioEn
  ) {
    result = [TACCOUNT_ASSIGNMENT, ...result.filter((a) => a.id !== TACCOUNT_ASSIGNMENT.id)];
    changedIds.push(TACCOUNT_ASSIGNMENT.id);
  }

  // Ensure BAFS-BM-01 (Business ownership) has bilingual content
  const existingOwn = result.find((a) => a.id === OWNERSHIP_TEST_ASSIGNMENT.id);
  if (
    !existingOwn ||
    !existingOwn.titleEn ||
    !existingOwn.questions?.[0]?.scenarioEn
  ) {
    result = [...result.filter((a) => a.id !== OWNERSHIP_TEST_ASSIGNMENT.id), OWNERSHIP_TEST_ASSIGNMENT];
    changedIds.push(OWNERSHIP_TEST_ASSIGNMENT.id);
  }

  return {
    list: sortAssignments(result),
    changedIds,
    removedIds,
  };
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
  const { list, changedIds, removedIds } = syncBuiltInAssignments(parsed);
  if (changedIds.length > 0 || removedIds.length > 0) {
    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list));
  }
  return list;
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
      const { list, changedIds, removedIds } = syncBuiltInAssignments(normalized);

      if (removedIds.length > 0 || changedIds.length > 0) {
        try {
          for (const remId of removedIds) {
            await remove(ref(rtdb, `assignments/${remId}`));
          }
          for (const chId of changedIds) {
            const target = list.find((a) => a.id === chId);
            if (target) {
              await set(ref(rtdb, `assignments/${chId}`), JSON.parse(JSON.stringify(target)));
            }
          }
        } catch (writeErr) {
          console.warn('RTDB syncBuiltInAssignments failed:', writeErr);
          updateStatusFromError(writeErr);
        }
      }

      return list;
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

export async function updateSubmissionGrading(
  submissionId: string,
  grading: Submission['grading']
): Promise<void> {
  const cleanGrading = JSON.parse(JSON.stringify(grading));
  if (rtdb) {
    try {
      await update(ref(rtdb, `submissions/${submissionId}`), {
        grading: cleanGrading,
        teacherReviewed: false,
        teacherOverrideScore: null,
      });
      cloudSyncStatus = 'connected';
      return;
    } catch (err) {
      console.warn('RTDB updateSubmissionGrading fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalSubmissions();
  const updated = list.map((s) =>
    s.id === submissionId
      ? {
          ...s,
          grading: cleanGrading,
          teacherReviewed: false,
          teacherOverrideScore: undefined,
        }
      : s
  );
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(updated));
}

export async function deleteSubmission(submissionId: string): Promise<void> {
  if (rtdb) {
    try {
      await remove(ref(rtdb, `submissions/${submissionId}`));
      cloudSyncStatus = 'connected';
    } catch (err) {
      console.warn('RTDB deleteSubmission fallback to local:', err);
      updateStatusFromError(err);
    }
  }
  const list = readLocalSubmissions().filter((s) => s.id !== submissionId);
  localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(list));
}

