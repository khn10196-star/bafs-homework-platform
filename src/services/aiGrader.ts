import { AppLang, Assignment, GradingResult, QuestionFeedback } from '../types';
import { CompressedImage } from '../utils/imageUtils';

export type AIProvider = 'vertex_express' | 'openrouter' | 'ai_studio';
export type GradingMode = 'two_stage' | 'single_strict';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  gradingMode?: GradingMode;
}

export interface AIModelOption {
  id: string;
  labelZh: string;
  labelEn: string;
}

export const PENDING_REVIEW_GRADER = 'pending-review';

export const MODEL_OPTIONS: Record<AIProvider, AIModelOption[]> = {
  vertex_express: [
    {
      id: 'gemini-3.1-pro-preview',
      labelZh: 'Gemini 3.1 Pro（推薦・官方免費額度・深度推理）',
      labelEn: 'Gemini 3.1 Pro (Recommended • Official Free Tier • Deep Thinking)',
    },
    {
      id: 'gemini-4-carbon',
      labelZh: 'Gemini 4 Carbon（Google 最強旗艦・極低幻覺・免費限流較嚴）',
      labelEn: 'Gemini 4 Carbon (Google Flagship • Lowest Hallucination • Strict Rate Limit)',
    },
    {
      id: 'gemini-4-neon',
      labelZh: 'Gemini 4 Neon（近旗艦高精度・速度較快）',
      labelEn: 'Gemini 4 Neon (Near-Flagship Accuracy • Faster)',
    },
    {
      id: 'gemini-2.5-pro',
      labelZh: 'Gemini 2.5 Pro（穩定高精度・10 次/分鐘）',
      labelEn: 'Gemini 2.5 Pro (Stable Pro • 10 RPM)',
    },
    {
      id: 'gemini-3-flash-preview',
      labelZh: 'Gemini 3 Flash（快速輕量）',
      labelEn: 'Gemini 3 Flash (Fast & Light)',
    },
    {
      id: 'gemini-2.5-flash',
      labelZh: 'Gemini 2.5 Flash（固定 10 次/分鐘・最穩不易 429）',
      labelEn: 'Gemini 2.5 Flash (Fixed 10 RPM • Least Likely to 429)',
    },
    {
      id: 'gemini-2.5-flash-lite',
      labelZh: 'Gemini 2.5 Flash-Lite（固定 10 次/分鐘・最省額度）',
      labelEn: 'Gemini 2.5 Flash-Lite (Fixed 10 RPM • Lowest Quota Use)',
    },
  ],
  openrouter: [
    {
      id: 'qwen/qwen4-max',
      labelZh: 'Qwen 4 Max（香港直連推薦・繁中＋英文手寫旗艦・約 HK$0.04/份）',
      labelEn: 'Qwen 4 Max (HK Direct Recommended • Top Bilingual Handwriting Flagship • ~HK$0.04/paper)',
    },
    {
      id: 'x-ai/grok-4.7',
      labelZh: 'Grok 4.7（香港直連・實測 OCR 錯誤率僅 0.13%・約 HK$0.08/份）',
      labelEn: 'Grok 4.7 (HK Direct • 0.13% Measured OCR Error Rate • ~HK$0.08/paper)',
    },
    {
      id: 'z-ai/glm-5.4',
      labelZh: 'GLM 5.4（香港直連旗艦・中英會計推理強・約 HK$0.04/份）',
      labelEn: 'GLM 5.4 (HK Direct Flagship • Strong Bilingual Reasoning • ~HK$0.04/paper)',
    },
    {
      id: 'stepfun/step-5',
      labelZh: 'Step 5（香港直連・實測高準確 OCR・約 HK$0.03/份）',
      labelEn: 'Step 5 (HK Direct • High-Accuracy OCR • ~HK$0.03/paper)',
    },
    {
      id: 'deepseek/deepseek-v4.1-flash',
      labelZh: 'DeepSeek V4.1 Flash（香港直連・超抵 0.20% OCR 錯誤率・約 HK$0.005/份）',
      labelEn: 'DeepSeek V4.1 Flash (HK Direct • 0.20% CER Ultra-Low Cost • ~HK$0.005/paper)',
    },
    {
      id: 'mistralai/mistral-large-4-0',
      labelZh: 'Mistral Large 4（香港直連・歐洲旗艦・約 HK$0.02/份）',
      labelEn: 'Mistral Large 4 (HK Direct • European Flagship • ~HK$0.02/paper)',
    },
    {
      id: 'nvidia/nemotron-3.5-super-vl:free',
      labelZh: 'Nemotron 3.5 Super VL（免費・香港直連・免信用卡先試）',
      labelEn: 'Nemotron 3.5 Super VL (Free • HK Direct • Try Free First)',
    },
    {
      id: 'meta/muse-ember-1.1:free',
      labelZh: 'Meta Muse Ember 1.1（免費・香港直連視覺備用）',
      labelEn: 'Meta Muse Ember 1.1 (Free • HK Direct Vision Backup)',
    },
    {
      id: 'anthropic/claude-opus-5.5',
      labelZh: 'Claude Opus 5.5（需非香港 IP・香港會 403）',
      labelEn: 'Claude Opus 5.5 (Non-HK IP Only • 403 in HK)',
    },
    {
      id: 'anthropic/claude-sonnet-5.5',
      labelZh: 'Claude Sonnet 5.5（需非香港 IP・香港會 403）',
      labelEn: 'Claude Sonnet 5.5 (Non-HK IP Only • 403 in HK)',
    },
  ],
  ai_studio: [
    {
      id: 'gemini-3.1-pro-preview',
      labelZh: 'Gemini 3.1 Pro（深度推理）',
      labelEn: 'Gemini 3.1 Pro (Deep Thinking)',
    },
    {
      id: 'gemini-4-neon',
      labelZh: 'Gemini 4 Neon（近旗艦高精度）',
      labelEn: 'Gemini 4 Neon (Near-Flagship Accuracy)',
    },
    {
      id: 'gemini-2.5-pro',
      labelZh: 'Gemini 2.5 Pro（穩定高精度）',
      labelEn: 'Gemini 2.5 Pro (Stable Pro)',
    },
    {
      id: 'gemini-3-flash-preview',
      labelZh: 'Gemini 3 Flash（快速輕量）',
      labelEn: 'Gemini 3 Flash (Fast & Light)',
    },
  ],
};

export const DEFAULT_MODELS: Record<AIProvider, string[]> = {
  vertex_express: MODEL_OPTIONS.vertex_express.map((m) => m.id),
  openrouter: MODEL_OPTIONS.openrouter.map((m) => m.id),
  ai_studio: MODEL_OPTIONS.ai_studio.map((m) => m.id),
};

export function getProviderLabel(provider: AIProvider, lang: AppLang): string {
  if (lang === 'en') {
    if (provider === 'vertex_express') {
      return 'Google Cloud Express Mode (HK Direct, Free 90 Days, No Card)';
    }
    if (provider === 'openrouter') {
      return 'OpenRouter (HK Direct — Qwen 4 Max, Grok 4.7, GLM 5.4 & Free Vision)';
    }
    return 'Google AI Studio (Non-HK IP Required)';
  }
  if (provider === 'vertex_express') {
    return 'Google Cloud Express Mode（香港免 VPN・免信用卡免費 90 日）';
  }
  if (provider === 'openrouter') {
    return 'OpenRouter（香港直連・支援 Qwen 4 Max / Grok 4.7 / GLM 5.4 及免費視覺模型）';
  }
  return 'Google AI Studio（需非香港 IP）';
}

const AI_CONFIG_STORAGE_V2 = 'bafs_hw_ai_config_v2';
const LEGACY_GEMINI_KEY_STORAGE = 'bafs_hw_gemini_api_key';

function isValidProvider(val: unknown): val is AIProvider {
  return val === 'vertex_express' || val === 'openrouter' || val === 'ai_studio';
}

export function getAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE_V2);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AIConfig>;
      const provider: AIProvider = isValidProvider(parsed.provider)
        ? parsed.provider
        : 'vertex_express';
      const model =
        typeof parsed.model === 'string' && parsed.model.trim()
          ? parsed.model.trim()
          : DEFAULT_MODELS[provider][0];
      const gradingMode: GradingMode =
        parsed.gradingMode === 'single_strict' ? 'single_strict' : 'two_stage';
      return {
        provider,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
        model,
        gradingMode,
      };
    }
  } catch {
    // Ignore malformed stored JSON and fall back
  }

  const legacyKey = (localStorage.getItem(LEGACY_GEMINI_KEY_STORAGE) || '').trim();
  return {
    provider: 'vertex_express',
    apiKey: legacyKey,
    model: DEFAULT_MODELS.vertex_express[0],
    gradingMode: 'two_stage',
  };
}

export function saveAIConfig(config: AIConfig): void {
  const provider: AIProvider = isValidProvider(config.provider)
    ? config.provider
    : 'vertex_express';
  const trimmedKey = (config.apiKey || '').trim();
  const model = (config.model || '').trim() || DEFAULT_MODELS[provider][0];
  const gradingMode: GradingMode =
    config.gradingMode === 'single_strict' ? 'single_strict' : 'two_stage';

  localStorage.setItem(
    AI_CONFIG_STORAGE_V2,
    JSON.stringify({
      provider,
      apiKey: trimmedKey,
      model,
      gradingMode,
    })
  );

  if (!trimmedKey) {
    localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
  }
}

export function buildPendingReviewResult(
  assignment: Assignment,
  lang: AppLang = 'zh'
): GradingResult {
  const isEn = lang === 'en';
  return {
    totalScore: 0,
    maxScore: assignment.totalMarks,
    overallFeedback: isEn
      ? 'Homework photo uploaded safely! Because this device has no AI API key configured, no instant AI marking was run (we never fabricate scores). Your teacher will run high-precision AI marking from the Teacher Dashboard.'
      : '功課相片已安全上傳至雲端！由於此裝置未設定 AI API Key，系統不會自行模擬分數或假裝批改；老師稍後會於「老師後台」以高精度 AI 為你逐題批改及覆核。',
    strengths: [],
    weaknesses: [],
    questions: [],
    gradedBy: PENDING_REVIEW_GRADER,
    gradedAt: new Date().toISOString(),
  };
}

function parseJsonObjectSafe(rawText: string, lang: AppLang): Record<string, unknown> {
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error(
      lang === 'en'
        ? 'The AI response was not valid JSON. Please try again.'
        : 'AI 回傳格式並非有效 JSON，請重試一次。'
    );
  }
}

function extractErrorDetail(rawText: string): string {
  try {
    const obj = JSON.parse(rawText);
    if (typeof obj?.error?.message === 'string' && obj.error.message.trim()) {
      return obj.error.message.replace(/\s+/g, ' ').trim().slice(0, 180);
    }
    if (typeof obj?.message === 'string' && obj.message.trim()) {
      return obj.message.replace(/\s+/g, ' ').trim().slice(0, 180);
    }
  } catch {
    // Plain text fallback
  }
  return rawText.replace(/\s+/g, ' ').trim().slice(0, 180);
}

function computeRetryWaitSec(res: Response, attempt: number): number {
  const delays = [12, 25, 45];
  const retryAfter = res.headers.get('retry-after');
  if (retryAfter) {
    const parsed = Number(retryAfter);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.max(5, Math.min(60, Math.ceil(parsed)));
    }
  }
  return delays[Math.min(attempt, delays.length - 1)];
}

/**
 * STAGE 1: BLIND OCR TRANSCRIPTION PROMPT (ZERO MARKING SCHEME / ZERO ANSWERS!)
 * Seeing only the images prevents the vision model from leaking model answers onto blank paper.
 */
function buildBlindOcrPrompt(assignment: Assignment): string {
  if (assignment.category === 'accounting') {
    return `You are a strict forensic handwriting transcriber for student accounting worksheets. You do NOT have the marking scheme and you MUST NOT grade or guess anything.

【Task】
Examine the attached student photo(s) carefully. List EVERY T-account (ledger account) visibly drawn and written by hand on the paper.
For each T-account visible on the paper:
- Record its exact written heading/title.
- Transcribe EVERY Debit (left-side) line row-by-row verbatim: date, account name/particulars, figure.
- Transcribe EVERY Credit (right-side) line row-by-row verbatim: date, account name/particulars, figure.
- Transcribe any totals, Balance c/d (結餘轉下), and Balance b/d (承上結餘) exactly as written.

【STRICT ANTI-HALLUCINATION RULES】
1. Read ONLY what is physically written in the image(s). Copy spelling, numbers, abbreviations, and blank entries verbatim — do NOT "fix" student errors or fill in missing dates, missing account names, or missing digits.
2. If an image is blank, only has doodles/irrelevant text, or has fewer T-accounts than expected, list ONLY what is actually visible. If a T-account heading is drawn with empty rows, record verbatimText as "EMPTY / BLANK T-ACCOUNT". If NO T-accounts appear anywhere on the paper, return a single item with attempted: false and verbatimText: "NOT ATTEMPTED / BLANK".
3. Ignore any student real name if written.

Return ONLY valid JSON (no Markdown fences):
{
  "pageOverview": "Concise factual description of what handwriting is physically visible across the photo(s), including completely blank areas",
  "transcribedItems": [
    {
      "label": "Account title exactly as written on paper (or 'Whole Sheet')",
      "attempted": true,
      "verbatimText": "Exact Debit rows, Credit rows, totals, and balances copied verbatim, or 'NOT ATTEMPTED / BLANK'",
      "unclearNotes": "Note any crossed-out text, smudges, or illegible characters (or empty string)"
    }
  ]
}`;
  }

  const questionHeaders =
    assignment.questions && assignment.questions.length > 0
      ? assignment.questions
          .map((q, idx) => q.questionNoEn || q.questionNo || `Q${idx + 1}`)
          .join(', ')
      : 'Q1, Q2, ...';

  return `You are a strict forensic handwriting transcriber. You do NOT have the questions or model answers, and you MUST NOT grade, complete, or guess anything.

【Task】
Examine the attached student photo(s) carefully. Expected question labels on the sheet may include: ${questionHeaders}.
Check EVERY expected question and also list any numbered handwritten answers visibly written on the paper.
Copy the student's exact handwritten Chinese and/or English words, numbers, and symbols character-for-character.

【STRICT ANTI-HALLUCINATION RULES】
1. Transcribe ONLY what is physically visible on the paper. NEVER invent missing sentences, keywords, or answers.
2. If a question number is NOT answered anywhere in the photo(s), or only the question number is written with blank space after it, you MUST set "attempted": false and "verbatimText": "NOT ATTEMPTED / BLANK".
3. Preserve misspellings, incomplete phrases, or wrong terminology verbatim so Stage 2 can grade accurately.

Return ONLY valid JSON (no Markdown fences):
{
  "pageOverview": "Concise factual description of what handwriting and blank areas are physically visible across the photo(s)",
  "transcribedItems": [
    {
      "label": "e.g. Q1",
      "attempted": true,
      "verbatimText": "Exact handwritten text copied verbatim, or 'NOT ATTEMPTED / BLANK'",
      "unclearNotes": "Any illegible or crossed-out parts (or empty string)"
    }
  ]
}`;
}

function formatBlindOcrTranscript(rawText: string, lang: AppLang): string {
  try {
    const parsed = parseJsonObjectSafe(rawText, lang);
    const overview = typeof parsed.pageOverview === 'string' ? parsed.pageOverview.trim() : '';
    const items = Array.isArray(parsed.transcribedItems) ? parsed.transcribedItems : [];
    const lines: string[] = [];
    if (overview) {
      lines.push(lang === 'en' ? `Page Overview: ${overview}` : `頁面總覽：${overview}`);
    }
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const label = String(obj.label || 'Item');
      const attempted = Boolean(obj.attempted);
      const verbatim = String(obj.verbatimText || '').trim() || 'NOT ATTEMPTED / BLANK';
      const unclear = typeof obj.unclearNotes === 'string' ? obj.unclearNotes.trim() : '';
      const statusTag = attempted
        ? lang === 'en'
          ? '[Written]'
          : '[已手寫作答]'
        : lang === 'en'
        ? '[NOT ATTEMPTED / BLANK]'
        : '[未作答／留空]';
      lines.push(`- ${label} ${statusTag}: ${verbatim}${unclear ? ` (${unclear})` : ''}`);
    }
    if (lines.length > 0) {
      return lines.join('\n');
    }
  } catch {
    // Fallback cleanly to trimmed raw output
  }
  return rawText.trim();
}

function buildAssignmentContextBlock(assignment: Assignment): {
  categoryLabel: string;
  questionsBlock: string;
  accountingTAccountGuide: string;
} {
  const categoryLabel =
    assignment.category === 'accounting'
      ? 'HKDSE BAFS 基本會計／複式記帳與 T 帳結平題目（同時支援中文或英文手寫作答）'
      : assignment.category === 'management'
      ? 'HKDSE BAFS 商業管理短答題（同時支援中文或英文手寫作答，注重概念名詞準確與結合個案解釋）'
      : 'HKDSE BAFS 綜合練習（會計與商業管理兼備）';

  const questionsBlock =
    assignment.questions && assignment.questions.length > 0
      ? `\n【完整題目（中英對照）】\n${assignment.questions
          .map((q) => {
            const zhPart = `${q.questionNo}（${q.marks} 分）\n情景：${q.scenario}\n作業要求：\n${q.requirement}`;
            const enPart =
              q.scenarioEn || q.requirementEn
                ? `\n[English Version - ${q.questionNoEn || q.questionNo} (${q.marks} marks)]\n${
                    q.scenarioEn || ''
                  }\nRequired:\n${q.requirementEn || ''}`
                : '';
            return `${zhPart}${enPart}`;
          })
          .join('\n\n')}\n`
      : '';

  const accountingTAccountGuide =
    assignment.category === 'accounting'
      ? `
【T 帳逐項評分嚴格規則】
- 學生可用「中文」或「英文」手寫 T 帳（例如「銀行存款／資本／購貨／銷貨／恆通公司」或「Cash at bank / Capital / Purchases / Sales / Hang Tung Co.」），兩種語言同等計分！
- 你必須在回傳的 questions 陣列中列出評分準則要求的「每一個 T 帳」（例如全部 5 個所需 T 帳，即使其中某些 T 帳學生完全沒有畫／留空亦須列出，並評為 0 分及 "wrong"！）。
- 每宗交易分錄項目（滿分 2 分）：
  * 日期、對方帳名、數字、T 帳名稱及借貸方向全部正確 → 2 分；
  * T 帳、借貸方向與對方帳名正確，但「日期錯誤／漏寫」或「數字錯誤」→ 每錯一項扣 1 分（只錯其一得 1 分；兩者皆錯或漏答得 0 分）；
  * 若「對方帳名寫錯」、「入錯 T 帳」、「借貸方向倒轉」或「漏寫該筆分錄」→ 該項 0 分。
- 每個 T 帳月底結平（滿分 1 分）：須寫對結餘日期（11月30日 / Nov 30）、正確文字「結餘轉下」（Balance c/d）與「承上結餘」（Balance b/d，12月1日 / Dec 1）、雙邊合計相等及正確金額方得 1 分；漏寫或只簡寫「轉下／承上」（或僅寫 "c/d" / "b/d"）得 0 分並需提醒。
- 請於每個 T 帳的 mistakeExplanation 內逐項列明各筆分錄及結平的分數加總（例如：分錄A +2、分錄B 0、結平 0 = 2/9），確保加總與該項 score 完全一致！`
      : `
【問答題逐題核對規則】
- 必須列出此功課所有要求的題號（例如 Q1、Q2、Q3），不得略過學生沒有作答的題目！任何沒有作答或留空的題目／小題一律必須列為 0 分及 status: "wrong"。`;

  return { categoryLabel, questionsBlock, accountingTAccountGuide };
}

function buildOutputLanguageInstruction(lang: AppLang): string {
  return lang === 'en'
    ? `
【OUTPUT LANGUAGE REQUIREMENT (STRICT)】
- The student may have handwritten their answers in EITHER English or Traditional Chinese — accept and mark both fairly according to the marking scheme above.
- HOWEVER, write ALL JSON feedback values (overallFeedback, strengths, weaknesses, questionNo, studentAnswerRecognized, mistakeExplanation, correctAnswer, bafsConceptTag) strictly in clear British/Hong Kong English using EDB August 2025 HKDSE BAFS terminology (e.g. Cash at bank, Capital, Purchases, Sales, Trade receivables, Trade payables, Balance c/d, Balance b/d, Dr, Cr, sole proprietorship, general partnership, private limited company, public limited company, limited liability, cheque, marks, analyse).
- Address the student simply as "student" or "you" (do not recognise or repeat any real name if accidentally written on paper).`
    : `
【輸出語言要求（嚴格執行）】
- 學生在紙上可能用繁體中文或英文手寫作答，請同樣按評分準則公平核對！
- 所有 JSON 回傳文字（overallFeedback、strengths、weaknesses、questionNo、studentAnswerRecognized、mistakeExplanation、correctAnswer、bafsConceptTag）請一律以親切、清晰的香港繁體中文書面語撰寫，並採用香港教育局（EDB 2025）標準術語。
- 評語中只須稱呼「同學」，即使相片中出現任何真實姓名亦毋須辨識或記錄於評語中。`;
}

/**
 * STAGE 2: STRICT VERIFICATION & MARKING PROMPT
 */
function buildBafsGradingPrompt(
  assignment: Assignment,
  lang: AppLang,
  blindOcrTranscript: string
): string {
  const { categoryLabel, questionsBlock, accountingTAccountGuide } =
    buildAssignmentContextBlock(assignment);
  const outputLanguageInstruction = buildOutputLanguageInstruction(lang);
  const notAttemptedText = lang === 'en' ? 'Not attempted (blank on paper)' : '未作答（紙上留空）';

  return `你是一位資深的香港中學文憑試（HKDSE）企業、會計與財務概論（BAFS）科閱卷主任。現在進行「步驟 2 嚴格核對與評分」。你面前同時有：
(A) 學生上傳的手寫功課相片原圖；及
(B) 步驟 1 在沒有任何標準答案下進行「盲測逐字 OCR」所抄錄的學生手寫原始內容。

【步驟 1 盲測手寫逐字謄寫記錄（供交叉核對防幻覺）】
${blindOcrTranscript || '(No transcription text)'}

【功課資料】
- 功課名稱：${assignment.title}${assignment.titleEn ? ` (${assignment.titleEn})` : ''}
- 類別：${categoryLabel}
- 總分：${assignment.totalMarks} 分
- 題目簡介：${assignment.questionSummary}
${questionsBlock}
【老師標準答案及評分準則（Marking Scheme）】
${assignment.markingScheme}

【鐵律級防幻覺評分規定（極重要・務必嚴守）】
1. 你必須「同時交叉比對」原圖相片及上述【步驟 1 盲測手寫逐字謄寫記錄】，先確認學生紙上究竟有沒有寫下該題或該 T 帳！
2. **未作答／留空一律嚴格給 0 分**：凡【步驟 1】顯示為 [NOT ATTEMPTED / BLANK]、EMPTY 或圖片中根本沒有寫出該題／該 T 帳／某筆分錄，你必須：
   - 將該題目／T 帳的 status 設為 "wrong"、score 嚴格設為 0；
   - 將 studentAnswerRecognized 嚴格填寫為 "${notAttemptedText}"；
   - 在 mistakeExplanation 明確指出「未有作答／該項目於紙上留空，故得 0 分」。
3. **嚴禁虛構學生答案**：絕對不可將【老師標準答案】或【題目文字】當成學生手寫的內容寫進 studentAnswerRecognized，亦不可「腦補」學生本來沒有寫出來的分錄、日期或論點。
4. 嚴格扣分不得鬆手：凡缺少日期、數字寫錯、帳名寫錯（如把支票寫成現金／Cash）、借貸方向錯、只簡寫「轉下／承上」或「c/d／b/d」、或短答題沒有結合個案解釋，均必須按評分準則嚴格扣分，並精確核對分數加總。
5. 為每題標記簡短 BAFS 概念標籤（bafsConceptTag），方便系統彙整全班報告。
${accountingTAccountGuide}
${outputLanguageInstruction}

請嚴格只回傳以下 JSON 結構（不要加入任何 Markdown 標記）：
{
  "totalScore": 數字（必須嚴格等於下方所有 questions[].score 之和）,
  "maxScore": ${assignment.totalMarks},
  "overallFeedback": "${lang === 'en' ? '2-3 sentences of honest overall feedback (mention any unattempted questions clearly)' : '給學生的整體評語（2-3句，必須誠實反映已作答及未作答題目表現）'}",
  "strengths": ["${lang === 'en' ? 'Genuine strength observed on paper (empty array [] if nothing correct)' : '相片中確實做得好的地方（如全卷未作答或全錯請留空陣列 []）'}"],
  "weaknesses": ["${lang === 'en' ? 'Specific mistake or unattempted question' : '具體失分錯處或漏答題目'}"],
  "questions": [
    {
      "questionNo": "${lang === 'en' ? 'e.g. 1. Cash at bank or Q1' : '項目／題號（如：1. 銀行存款帳 或 Q1）'}",
      "status": "correct | partial | wrong",
      "score": 數字,
      "maxScore": 數字,
      "studentAnswerRecognized": "${notAttemptedText} 或 逐字辨識到的學生作答內容",
      "mistakeExplanation": "...",
      "correctAnswer": "...",
      "bafsConceptTag": "..."
    }
  ]
}`;
}

/**
 * QUOTA-SAVER SINGLE-PASS STRICT PROMPT (1 API call; halves 429 risk while keeping OCR-first discipline)
 */
function buildSingleStrictPrompt(assignment: Assignment, lang: AppLang): string {
  const { categoryLabel, questionsBlock, accountingTAccountGuide } =
    buildAssignmentContextBlock(assignment);
  const outputLanguageInstruction = buildOutputLanguageInstruction(lang);
  const notAttemptedText = lang === 'en' ? 'Not attempted (blank on paper)' : '未作答（紙上留空）';

  return `你是一位資深的香港中學文憑試（HKDSE）BAFS 科閱卷主任。請在「單次嚴謹核對模式」下先完成物理手寫逐字抄寫（ocrTranscript），再嚴格按標準答案評分。

【功課資料】
- 功課名稱：${assignment.title}${assignment.titleEn ? ` (${assignment.titleEn})` : ''}
- 類別：${categoryLabel}
- 總分：${assignment.totalMarks} 分
- 題目簡介：${assignment.questionSummary}
${questionsBlock}
【老師標準答案及評分準則（Marking Scheme）】
${assignment.markingScheme}

【極重要・嚴禁腦補與幻覺鐵律】
1. 動手評分前，必須先在 JSON 第一個欄位 ocrTranscript 逐字記錄相片內「肉眼真實見到」的手寫內容（逐題／逐個 T 帳列出借貸兩邊日期、帳名、金額或空白狀況；若某題／T 帳完全空白或未出現，必須寫明 NOT ATTEMPTED / BLANK）。
2. 凡紙上沒有作答、空白或未見到的題目／T 帳／分錄，一律必須：
   - status 設為 "wrong"、score 嚴格設為 0；
   - studentAnswerRecognized 嚴格寫為 "${notAttemptedText}"；
   - mistakeExplanation 說明「未有作答／紙上留空，故得 0 分」。
3. 絕對不可將【老師標準答案】當成學生手寫答案寫進 studentAnswerRecognized，亦不可幫學生補上漏寫的日期、金額或論點。
4. totalScore 必須嚴格等於所有 questions[].score 之精確加總。
${accountingTAccountGuide}
${outputLanguageInstruction}

請嚴格只回傳以下 JSON 結構（不要加入任何 Markdown 標記）：
{
  "ocrTranscript": "先於此欄位逐項如實謄寫紙上可見手寫文字（未作答請寫 NOT ATTEMPTED / BLANK）",
  "totalScore": 數字,
  "maxScore": ${assignment.totalMarks},
  "overallFeedback": "${lang === 'en' ? '2-3 sentences of honest overall feedback (mention any unattempted questions clearly)' : '給學生的整體評語（2-3句，必須誠實反映已作答及未作答題目表現）'}",
  "strengths": ["${lang === 'en' ? 'Genuine strength observed on paper (empty array [] if nothing correct)' : '相片中確實做得好的地方（如全卷未作答或全錯請留空陣列 []）'}"],
  "weaknesses": ["${lang === 'en' ? 'Specific mistake or unattempted question' : '具體失分錯處或漏答題目'}"],
  "questions": [
    {
      "questionNo": "${lang === 'en' ? 'e.g. 1. Cash at bank or Q1' : '項目／題號（如：1. 銀行存款帳 或 Q1）'}",
      "status": "correct | partial | wrong",
      "score": 數字,
      "maxScore": 數字,
      "studentAnswerRecognized": "${notAttemptedText} 或 逐字辨識到的學生作答內容",
      "mistakeExplanation": "...",
      "correctAnswer": "...",
      "bafsConceptTag": "..."
    }
  ]
}`;
}

function parseGradingJson(
  rawText: string,
  assignment: Assignment,
  lang: AppLang
): Omit<GradingResult, 'gradedBy' | 'gradedAt'> {
  const parsed = parseJsonObjectSafe(rawText, lang);

  const questions: QuestionFeedback[] = Array.isArray(parsed.questions)
    ? parsed.questions.map((item, idx) => {
        const q = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const rawMax = Number(q.maxScore);
        const maxScore = Number.isFinite(rawMax) && rawMax > 0 ? rawMax : 0;
        const rawScore = Number(q.score);
        let score = Number.isFinite(rawScore) ? Math.max(0, rawScore) : 0;
        if (maxScore > 0) {
          score = Math.min(maxScore, score);
        }
        score = Math.round(score * 10) / 10;

        let status: QuestionFeedback['status'];
        if (score <= 0) {
          status = 'wrong';
        } else if (maxScore > 0 && score >= maxScore) {
          status = 'correct';
        } else if (
          q.status === 'correct' ||
          q.status === 'partial' ||
          q.status === 'wrong'
        ) {
          status = maxScore > 0 && score < maxScore && q.status === 'correct' ? 'partial' : q.status;
        } else {
          status = 'partial';
        }

        return {
          questionNo: String(q.questionNo || `Q${idx + 1}`),
          status,
          score,
          maxScore,
          studentAnswerRecognized: String(
            q.studentAnswerRecognized ||
              (lang === 'en' ? 'Not attempted (blank on paper)' : '未作答（紙上留空）')
          ),
          mistakeExplanation: String(q.mistakeExplanation || ''),
          correctAnswer: String(q.correctAnswer || ''),
          bafsConceptTag: String(
            q.bafsConceptTag || (lang === 'en' ? 'BAFS Core Concept' : 'BAFS 核心概念')
          ),
        };
      })
    : [];

  const maxScore = assignment.totalMarks > 0 ? assignment.totalMarks : Number(parsed.maxScore) || 0;
  const computedSum =
    questions.length > 0
      ? Number(
          Math.min(
            maxScore || Infinity,
            questions.reduce((acc, q) => acc + q.score, 0)
          ).toFixed(1)
        )
      : Math.max(0, Math.min(maxScore || Infinity, Number(parsed.totalScore) || 0));

  const inlineOcr =
    typeof parsed.ocrTranscript === 'string' && parsed.ocrTranscript.trim()
      ? parsed.ocrTranscript.trim()
      : undefined;

  return {
    totalScore: computedSum,
    maxScore,
    overallFeedback: String(
      parsed.overallFeedback || (lang === 'en' ? 'Marking completed.' : '批改完成。')
    ),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
    questions,
    ...(inlineOcr ? { ocrTranscript: inlineOcr } : {}),
  };
}

interface GoogleCallOptions {
  temperature?: number;
  deepThinking?: boolean;
  maxOutputTokens?: number;
  jsonMode?: boolean;
  maxRetries?: number;
  onRetryWait?: (msg: string) => void;
}

function buildGoogleThinkingConfig(
  model: string,
  deepThinking: boolean
): Record<string, unknown> | undefined {
  if (/^gemini-(4|3)/i.test(model)) {
    return { thinkingLevel: deepThinking ? 'HIGH' : 'LOW' };
  }
  if (/^gemini-2\.5-pro/i.test(model)) {
    return { thinkingBudget: deepThinking ? 8192 : 1024 };
  }
  if (/^gemini-2\.5-flash(?!-lite)/i.test(model)) {
    return { thinkingBudget: deepThinking ? 8192 : 0 };
  }
  return undefined;
}

async function callGoogleEndpoint(
  provider: 'vertex_express' | 'ai_studio',
  apiKey: string,
  preferredModel: string,
  parts: Record<string, unknown>[],
  lang: AppLang,
  options: GoogleCallOptions = {}
): Promise<{ rawText: string; usedModel: string }> {
  const candidates = Array.from(
    new Set([preferredModel, ...DEFAULT_MODELS[provider]].filter(Boolean))
  );
  const deepThinking = options.deepThinking ?? false;
  const maxRetries = options.maxRetries ?? 3;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const url =
      provider === 'vertex_express'
        ? `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`
        : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const generationConfig: Record<string, unknown> = {
      temperature: options.temperature ?? 0.1,
      maxOutputTokens: options.maxOutputTokens ?? 16384,
    };
    if (options.jsonMode !== false) {
      generationConfig.responseMimeType = 'application/json';
    }
    const thinkingConfig = buildGoogleThinkingConfig(model, deepThinking);
    if (thinkingConfig) {
      generationConfig.thinkingConfig = thinkingConfig;
    }

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig,
        }),
      });

      if ((res.status === 429 || res.status === 503) && attempt < maxRetries) {
        const waitSec = computeRetryWaitSec(res, attempt);
        options.onRetryWait?.(
          lang === 'en'
            ? `Rate limited (${res.status}) on ${model}. Waiting ${waitSec}s before auto-retry (${
                attempt + 1
              }/${maxRetries})...`
            : `遇上免費限流 (${res.status})，正在等候 ${waitSec} 秒後自動重試（第 ${
                attempt + 1
              }/${maxRetries} 次）...`
        );
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        continue;
      }

      if (res.status === 404 && i < candidates.length - 1) {
        break;
      }

      if (!res.ok) {
        const errText = await res.text();
        const detail = extractErrorDetail(errText);
        if (/location is not supported/i.test(errText)) {
          throw new Error(
            lang === 'en'
              ? 'AI Studio is not supported from a Hong Kong IP. Please switch to "Google Cloud Express Mode" or "OpenRouter" in Settings.'
              : '偵測到香港地區不支援 AI Studio 端點，請於「⚙️ 設定」改用「Google Cloud Express Mode（香港免 VPN）」或「OpenRouter」。'
          );
        }
        if (
          res.status === 401 ||
          /API keys are not supported|UNAUTHENTICATED|API_KEY_SERVICE_BLOCKED/i.test(errText)
        ) {
          throw new Error(
            lang === 'en'
              ? `This API key failed Express Mode authentication (${detail}). Please check that it was created under Express Mode with a personal Gmail not previously used on Google Cloud, or switch to OpenRouter.`
              : `此 API Key 無法在 Express Mode 驗證（${detail}）。請確認使用的是「未曾開通 Google Cloud 的個人 Gmail」所啟用的 Express Mode 金鑰（Google Cloud 左上角須顯示 Express Mode），或改用 OpenRouter。`
          );
        }
        if (res.status === 429) {
          throw new Error(
            lang === 'en'
              ? `Model "${model}" hit Express Mode rate limit (429). Try switching to "gemini-2.5-flash" (Fixed 10 RPM) + Quota-Saver mode, or use OpenRouter. (Detail: ${detail})`
              : `模型「${model}」暫達 Express Mode 免費限流 (429)。建議改選固定 10 RPM 的「gemini-2.5-flash」＋「省額度嚴謹單步」，或轉用 OpenRouter。（原因：${detail}）`
          );
        }
        if (res.status === 503) {
          throw new Error(
            lang === 'en'
              ? `Model "${model}" is temporarily overloaded (503). Please try again shortly. (Detail: ${detail})`
              : `模型「${model}」伺服器暫時繁忙 (503)，請稍候再試。（原因：${detail}）`
          );
        }
        throw new Error(
          lang === 'en'
            ? `AI engine error (${res.status}): ${detail}`
            : `AI 引擎呼叫失敗 (${res.status})：${detail}`
        );
      }

      const data = await res.json();
      const partsOut = data?.candidates?.[0]?.content?.parts;
      const answerParts = Array.isArray(partsOut)
        ? partsOut.filter(
            (p: { thought?: boolean; text?: string }) => !p?.thought && typeof p?.text === 'string'
          )
        : [];
      const rawText = (answerParts.length > 0 ? answerParts : Array.isArray(partsOut) ? partsOut : [])
        .map((p: { text?: string }) => p?.text || '')
        .join('')
        .trim();

      if (!rawText) {
        throw new Error(
          lang === 'en'
            ? 'Gemini did not return a valid marking response. Please try again.'
            : 'Gemini 未能回傳有效批改結果，請重試。'
        );
      }

      return { rawText, usedModel: model };
    }
  }

  throw new Error(
    lang === 'en'
      ? 'No available Gemini model found (404). Please try another model or OpenRouter in Settings.'
      : '找不到可用的 Gemini 模型（404），請在「⚙️ 設定」嘗試其他模型或改用 OpenRouter。'
  );
}

interface OpenRouterCallOptions {
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  maxRetries?: number;
  onRetryWait?: (msg: string) => void;
}

async function callOpenRouterEndpoint(
  apiKey: string,
  model: string,
  prompt: string,
  images: CompressedImage[],
  lang: AppLang,
  options: OpenRouterCallOptions = {}
): Promise<{ rawText: string; usedModel: string }> {
  const content: Record<string, unknown>[] = [{ type: 'text', text: prompt }];
  for (const img of images) {
    content.push({
      type: 'image_url',
      image_url: { url: img.aiDataUrl || img.dataUrl },
    });
  }

  const shouldUseJsonFormat =
    options.jsonMode !== false &&
    /^(openai|google)\//i.test(model) &&
    !model.endsWith(':free');
  const maxRetries = options.maxRetries ?? 3;

  const postRequest = async (useJsonFormat: boolean): Promise<Response> => {
    const body: Record<string, unknown> = {
      model,
      temperature: options.temperature ?? 0.1,
      max_tokens: options.maxTokens ?? 16384,
      messages: [{ role: 'user', content }],
    };
    if (useJsonFormat) {
      body.response_format = { type: 'json_object' };
    }
    return fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'CMACCK BAFS Homework Platform',
      },
      body: JSON.stringify(body),
    });
  };

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let res = await postRequest(shouldUseJsonFormat);
    if (!res.ok && res.status === 400 && shouldUseJsonFormat) {
      const firstErr = await res.text();
      if (/response_format/i.test(firstErr)) {
        res = await postRequest(false);
      } else {
        const detail = extractErrorDetail(firstErr);
        throw new Error(
          lang === 'en'
            ? `OpenRouter error (400): ${detail}`
            : `OpenRouter 呼叫失敗 (400)：${detail}`
        );
      }
    }

    if ((res.status === 429 || res.status === 503) && attempt < maxRetries) {
      const waitSec = computeRetryWaitSec(res, attempt);
      options.onRetryWait?.(
        lang === 'en'
          ? `OpenRouter rate limited (${res.status}). Waiting ${waitSec}s before auto-retry (${
              attempt + 1
            }/${maxRetries})...`
          : `OpenRouter 遇上限流 (${res.status})，正在等候 ${waitSec} 秒後自動重試（第 ${
              attempt + 1
            }/${maxRetries} 次）...`
      );
      await new Promise((r) => setTimeout(r, waitSec * 1000));
      continue;
    }

    if (!res.ok) {
      const errText = await res.text();
      const detail = extractErrorDetail(errText);
      if (res.status === 401) {
        throw new Error(
          lang === 'en'
            ? `Invalid or disabled OpenRouter API key (${detail}). Please check your key.`
            : `OpenRouter API Key 無效或已停用（${detail}），請重新檢查金鑰。`
        );
      }
      if (res.status === 402) {
        throw new Error(
          lang === 'en'
            ? `OpenRouter account credit is insufficient for this paid model (${detail}). Please top up credits or switch to a free model.`
            : `OpenRouter 帳戶餘額不足以呼叫此付費模型（${detail}），請增值或暫時切換免費模型。`
        );
      }
      if (res.status === 403) {
        if (/not available in your region|restricted/i.test(errText)) {
          throw new Error(
            lang === 'en'
              ? `Model "${model}" is geo-blocked in Hong Kong by its upstream provider (403). Please pick one of the HK-Direct models at the top of the OpenRouter list (e.g. Qwen 4 Max, Grok 4.7, GLM 5.4, DeepSeek V4.1 Flash, or free Nemotron 3.5 Super VL).`
              : `模型「${model}」受上游供應商地區限制，香港 IP 無法使用 (403)。請改選 OpenRouter 清單最頂部的「香港直連」模型（如 Qwen 4 Max、Grok 4.7、GLM 5.4、DeepSeek V4.1 Flash，或免費 Nemotron 3.5 Super VL）。`
          );
        }
        throw new Error(
          lang === 'en'
            ? `OpenRouter access denied (403): ${detail}. Check your key credit limit or privacy settings.`
            : `OpenRouter 存取被拒 (403)：${detail}。請檢查金鑰消費上限或隱私設定。`
        );
      }
      if (res.status === 429) {
        throw new Error(
          lang === 'en'
            ? `OpenRouter rate limit reached (429). Please wait 30 seconds or switch models. (Detail: ${detail})`
            : `OpenRouter 暫達請求上限 (429)，請稍等約 30 秒或切換其他模型。（原因：${detail}）`
        );
      }
      throw new Error(
        lang === 'en'
          ? `OpenRouter error (${res.status}): ${detail}`
          : `OpenRouter 呼叫失敗 (${res.status})：${detail}`
      );
    }

    const data = await res.json();
    const msgContent = data?.choices?.[0]?.message?.content;
    const rawText =
      typeof msgContent === 'string'
        ? msgContent.trim()
        : Array.isArray(msgContent)
        ? msgContent.map((c: { text?: string }) => c?.text || '').join('').trim()
        : '';

    if (!rawText) {
      throw new Error(
        lang === 'en'
          ? 'OpenRouter did not return a valid marking response. Please try again.'
          : 'OpenRouter 未能回傳有效批改結果，請重試。'
      );
    }

    return { rawText, usedModel: model };
  }

  throw new Error(
    lang === 'en'
      ? 'OpenRouter rate limit persisted after retries.'
      : 'OpenRouter 重試多次後仍達上限，請稍後再試。'
  );
}

export async function testAIConnection(
  config: AIConfig,
  lang: AppLang = 'zh'
): Promise<{ ok: boolean; message: string; usedModel?: string }> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      message: lang === 'en' ? 'Please enter an API key first.' : '請先輸入 API Key 再測試連線。',
    };
  }

  const testPrompt = 'Reply with valid JSON only: {"ok":true}';
  try {
    if (config.provider === 'openrouter') {
      const { usedModel } = await callOpenRouterEndpoint(
        apiKey,
        config.model || DEFAULT_MODELS.openrouter[0],
        testPrompt,
        [],
        lang,
        { temperature: 0, maxTokens: 1024, maxRetries: 0 }
      );
      return {
        ok: true,
        usedModel,
        message:
          lang === 'en'
            ? `Connected! Verified working model: ${usedModel}`
            : `連線成功！已驗證可用模型：${usedModel}`,
      };
    }

    const { usedModel } = await callGoogleEndpoint(
      config.provider,
      apiKey,
      config.model || DEFAULT_MODELS[config.provider][0],
      [{ text: testPrompt }],
      lang,
      { temperature: 0, deepThinking: false, maxOutputTokens: 1024, maxRetries: 0 }
    );
    return {
      ok: true,
      usedModel,
      message:
        lang === 'en'
          ? `Connected! Verified working model: ${usedModel}`
          : `連線成功！已驗證可用模型：${usedModel}`,
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Connection test failed. Please check your API key or network.'
          : '連線測試失敗，請檢查 API Key 或網路。',
    };
  }
}

function buildGoogleImageParts(prompt: string, images: CompressedImage[]): Record<string, unknown>[] {
  const parts: Record<string, unknown>[] = [{ text: prompt }];
  for (const img of images) {
    const base64 = img.aiBase64 || img.base64;
    if (base64) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType || 'image/jpeg',
          data: base64,
        },
      });
    }
  }
  return parts;
}

/**
 * High-precision anti-hallucination AI homework grading engine:
 * - Two-stage mode (default): Blind OCR transcription (zero marking scheme) -> 5s free-tier cooldown -> Deep verification
 * - Single strict mode (Quota-Saver): 1 call combining strict OCR-first JSON field + marking rules (halves 429 risk)
 * - Automatic 429/503 exponential backoff retry with live progress callbacks
 * - No API Key: NEVER generates fake marks; returns pending-review state
 */
export async function gradeHomeworkWithAI(
  assignment: Assignment,
  images: CompressedImage[],
  lang: AppLang = 'zh',
  onProgress?: (stageText: string) => void
): Promise<GradingResult> {
  const config = getAIConfig();
  const proxyUrl = import.meta.env.VITE_GEMINI_PROXY_URL || '/api/grade';

  if (config.apiKey) {
    const mode: GradingMode = config.gradingMode || 'two_stage';

    if (mode === 'single_strict') {
      onProgress?.(
        lang === 'en'
          ? 'Quota-Saver Strict Marking: Reading handwriting & verifying rubric (1 call)...'
          : '省額度嚴謹批改：正在高精度辨識手寫並核對評分準則（單次呼叫）...'
      );
      const singlePrompt = buildSingleStrictPrompt(assignment, lang);

      if (config.provider === 'openrouter') {
        const res = await callOpenRouterEndpoint(
          config.apiKey,
          config.model,
          singlePrompt,
          images,
          lang,
          { temperature: 0.1, maxTokens: 16384, maxRetries: 3, onRetryWait: onProgress }
        );
        const parsed = parseGradingJson(res.rawText, assignment, lang);
        return {
          ...parsed,
          gradedBy: `openrouter:${res.usedModel}`,
          gradedAt: new Date().toISOString(),
        };
      }

      const parts = buildGoogleImageParts(singlePrompt, images);
      const res = await callGoogleEndpoint(
        config.provider,
        config.apiKey,
        config.model,
        parts,
        lang,
        { temperature: 0.1, deepThinking: true, maxOutputTokens: 16384, maxRetries: 3, onRetryWait: onProgress }
      );
      const parsed = parseGradingJson(res.rawText, assignment, lang);
      const prefix = config.provider === 'vertex_express' ? 'vertex-express' : 'ai-studio';
      return {
        ...parsed,
        gradedBy: `${prefix}:${res.usedModel}`,
        gradedAt: new Date().toISOString(),
      };
    }

    // Default: Two-Stage Anti-Hallucination Pipeline
    const blindPrompt = buildBlindOcrPrompt(assignment);

    onProgress?.(
      lang === 'en'
        ? 'Step 1/2: High-resolution blind handwriting transcription (anti-hallucination)...'
        : '步驟 1/2：正在以高解像度盲測逐字辨識手寫內容（防幻覺核查）...'
    );

    let rawOcrText = '';
    let activeModel = config.model;

    if (config.provider === 'openrouter') {
      const stage1 = await callOpenRouterEndpoint(
        config.apiKey,
        activeModel,
        blindPrompt,
        images,
        lang,
        { temperature: 0, maxTokens: 8192, maxRetries: 3, onRetryWait: onProgress }
      );
      rawOcrText = stage1.rawText;
      activeModel = stage1.usedModel;
    } else {
      const stage1Parts = buildGoogleImageParts(blindPrompt, images);
      const stage1 = await callGoogleEndpoint(
        config.provider,
        config.apiKey,
        activeModel,
        stage1Parts,
        lang,
        { temperature: 0, deepThinking: false, maxOutputTokens: 8192, maxRetries: 3, onRetryWait: onProgress }
      );
      rawOcrText = stage1.rawText;
      activeModel = stage1.usedModel;
    }

    const ocrTranscript = formatBlindOcrTranscript(rawOcrText, lang);

    const isFreeTier = config.provider === 'vertex_express' || activeModel.endsWith(':free');
    if (isFreeTier) {
      onProgress?.(
        lang === 'en'
          ? 'Step 1/2 complete! Cooling down 5s to avoid free rate limit before Step 2 verification...'
          : '步驟 1 辨識完成！稍待 5 秒避開免費限流，再啟動步驟 2 深度核對...'
      );
      await new Promise((r) => setTimeout(r, 5000));
    }

    onProgress?.(
      lang === 'en'
        ? 'Step 2/2: Deep-reasoning verification against Marking Scheme (15–45s)...'
        : '步驟 2/2：AI 深度推理核對評分準則與驗算分數（約需 15–45 秒）...'
    );

    const gradingPrompt = buildBafsGradingPrompt(assignment, lang, ocrTranscript);

    if (config.provider === 'openrouter') {
      const stage2 = await callOpenRouterEndpoint(
        config.apiKey,
        activeModel,
        gradingPrompt,
        images,
        lang,
        { temperature: 0.1, maxTokens: 16384, maxRetries: 3, onRetryWait: onProgress }
      );
      const parsed = parseGradingJson(stage2.rawText, assignment, lang);
      return {
        ...parsed,
        ocrTranscript,
        gradedBy: `openrouter:${stage2.usedModel}`,
        gradedAt: new Date().toISOString(),
      };
    }

    const stage2Parts = buildGoogleImageParts(gradingPrompt, images);
    const stage2 = await callGoogleEndpoint(
      config.provider,
      config.apiKey,
      activeModel,
      stage2Parts,
      lang,
      { temperature: 0.1, deepThinking: true, maxOutputTokens: 16384, maxRetries: 3, onRetryWait: onProgress }
    );
    const parsed = parseGradingJson(stage2.rawText, assignment, lang);
    const prefix = config.provider === 'vertex_express' ? 'vertex-express' : 'ai-studio';
    return {
      ...parsed,
      ocrTranscript,
      gradedBy: `${prefix}:${stage2.usedModel}`,
      gradedAt: new Date().toISOString(),
    };
  }

  // Optional server-side proxy if configured in a Firebase Hosting setup
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    try {
      const gradingPrompt = buildBafsGradingPrompt(assignment, lang, '');
      const proxyRes = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: gradingPrompt,
          images: images.map((i) => ({
            mimeType: i.mimeType,
            base64: i.aiBase64 || i.base64,
          })),
        }),
      });
      if (proxyRes.ok) {
        const parsed = await proxyRes.json();
        return {
          ...parsed,
          gradedBy: 'vertex-express:proxy',
          gradedAt: new Date().toISOString(),
        };
      }
    } catch {
      // Proxy not deployed; fall through cleanly to pending-review
    }
  }

  // No API key configured -> NEVER fabricate marks or student answers
  return buildPendingReviewResult(assignment, lang);
}
