import { AppLang, Assignment, GradingResult, QuestionFeedback } from '../types';
import { CompressedImage } from '../utils/imageUtils';

export type AIProvider = 'vertex_express' | 'openrouter' | 'ai_studio';

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
}

export const DEFAULT_MODELS: Record<AIProvider, string[]> = {
  vertex_express: ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'],
  openrouter: [
    'google/gemini-2.5-flash',
    'google/gemini-2.5-flash-lite',
    'qwen/qwen2.5-vl-72b-instruct:free',
  ],
  ai_studio: ['gemini-2.5-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite'],
};

export function getProviderLabel(provider: AIProvider, lang: AppLang): string {
  if (lang === 'en') {
    if (provider === 'vertex_express') {
      return 'Google Cloud Express Mode (HK Direct, No VPN)';
    }
    if (provider === 'openrouter') {
      return 'OpenRouter (HK Direct Backup)';
    }
    return 'Google AI Studio (Non-HK IP Required)';
  }
  if (provider === 'vertex_express') {
    return 'Google Cloud Express Mode（香港免 VPN 推薦）';
  }
  if (provider === 'openrouter') {
    return 'OpenRouter（香港免 VPN 備用）';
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
      return {
        provider,
        apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '',
        model,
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
  };
}

export function saveAIConfig(config: AIConfig): void {
  const provider: AIProvider = isValidProvider(config.provider)
    ? config.provider
    : 'vertex_express';
  const trimmedKey = (config.apiKey || '').trim();
  const model = (config.model || '').trim() || DEFAULT_MODELS[provider][0];

  localStorage.setItem(
    AI_CONFIG_STORAGE_V2,
    JSON.stringify({
      provider,
      apiKey: trimmedKey,
      model,
    })
  );

  if (!trimmedKey) {
    localStorage.removeItem(LEGACY_GEMINI_KEY_STORAGE);
  }
}

function buildBafsGradingPrompt(assignment: Assignment, lang: AppLang): string {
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
- 請在回傳的 questions 陣列中，以「每個 T 帳作為一個獨立項目」（例如「1. 銀行存款帳 / Cash at bank」或英文模式下「1. Cash at bank」）逐帳詳細核對並計分。
- 每宗交易分錄項目（滿分 2 分）：
  * 日期、對方帳名、數字、T 帳名稱及借貸方向全部正確 → 2 分；
  * T 帳、借貸方向與對方帳名正確，但「日期錯誤／漏寫」或「數字錯誤」→ 每錯一項扣 1 分（錯其中一項得 1 分，兩者皆錯得 0 分）；
  * 若「對方帳名寫錯」、「入錯 T 帳」或「借貸方向倒轉」→ 該項 0 分。
- 每個 T 帳月底結平（滿分 1 分）：須寫對結餘日期（11月30日 / Nov 30）、正確文字「結餘轉下」（Balance c/d）與「承上結餘」（Balance b/d，12月1日 / Dec 1）、雙邊合計相等及正確金額方得 1 分；漏寫或只簡寫「轉下／承上」（或僅寫 "c/d" / "b/d"）得 0 分並需提醒。
- 請於每個 T 帳的 mistakeExplanation 內逐項列出各分錄及結平得分，讓同學一目了然！`
      : '';

  const outputLanguageInstruction =
    lang === 'en'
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

  return `你是一位資深的香港中學文憑試（HKDSE）企業、會計與財務概論（BAFS）科老師，請嚴格根據香港教育局（EDB 2025）標準繁體中文及英文術語批改學生剛拍照上傳的手寫功課。

【功課資料】
- 功課名稱：${assignment.title}${assignment.titleEn ? ` (${assignment.titleEn})` : ''}
- 類別：${categoryLabel}
- 總分：${assignment.totalMarks} 分
- 題目簡介：${assignment.questionSummary}
${questionsBlock}
【老師標準答案及評分準則（Marking Scheme）】
${assignment.markingScheme}

【批改指引】
1. 仔細辨識圖片中每一題的手寫作答內容（學生可能以繁體中文或英文作答，或簡稱如 Dr / Cr、Cash at bank / Bank）。
2. 逐題（或逐個 T 帳）與標準答案及評分準則核對，判斷狀態為 "correct"（全對）、"partial"（部分正確）或 "wrong"（錯誤／漏答）。
3. 若學生留空或字跡無法辨識，請明確指出該項目留空或未能辨識。
4. 若學生有錯或被扣分，清楚指出錯處及改正方法。
5. 為每題標記一個簡短的 BAFS 概念標籤（bafsConceptTag），方便系統彙整全班報告。
${accountingTAccountGuide}
${outputLanguageInstruction}

請嚴格只回傳以下 JSON 結構（不要加入任何 Markdown 標記）：
{
  "totalScore": 數字,
  "maxScore": ${assignment.totalMarks},
  "overallFeedback": "${lang === 'en' ? '2-3 sentences of overall feedback for the student' : '給學生的整體評語（2-3句，先肯定優點，再指出最需要改善的地方）'}",
  "strengths": ["${lang === 'en' ? 'Strength 1' : '做得好的地方1'}"],
  "weaknesses": ["${lang === 'en' ? 'Weakness 1' : '需改善的弱點1'}"],
  "questions": [
    {
      "questionNo": "${lang === 'en' ? 'e.g. 1. Cash at bank or Q1' : '項目／題號（如：1. 銀行存款帳 或 Q1）'}",
      "status": "correct | partial | wrong",
      "score": 數字,
      "maxScore": 數字,
      "studentAnswerRecognized": "...",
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
  const stripped = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      parsed = JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    } else {
      throw new Error(
        lang === 'en'
          ? 'The AI response was not valid JSON. Please try again.'
          : 'AI 回傳格式並非有效 JSON，請重試一次。'
      );
    }
  }

  const normalizeStatus = (val: unknown): QuestionFeedback['status'] => {
    if (val === 'correct' || val === 'partial' || val === 'wrong') return val;
    return 'partial';
  };

  const questions: QuestionFeedback[] = Array.isArray(parsed.questions)
    ? parsed.questions.map((item, idx) => {
        const q = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        return {
          questionNo: String(q.questionNo || `Q${idx + 1}`),
          status: normalizeStatus(q.status),
          score: Number(q.score) || 0,
          maxScore: Number(q.maxScore) || 0,
          studentAnswerRecognized: String(
            q.studentAnswerRecognized ||
              (lang === 'en' ? '(No answer recognised)' : '（未辨識到作答內容）')
          ),
          mistakeExplanation: String(q.mistakeExplanation || ''),
          correctAnswer: String(q.correctAnswer || ''),
          bafsConceptTag: String(
            q.bafsConceptTag || (lang === 'en' ? 'BAFS Core Concept' : 'BAFS 核心概念')
          ),
        };
      })
    : [];

  return {
    totalScore: Number(parsed.totalScore) || 0,
    maxScore: Number(parsed.maxScore) || assignment.totalMarks,
    overallFeedback: String(
      parsed.overallFeedback || (lang === 'en' ? 'Marking completed.' : '批改完成。')
    ),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
    questions,
  };
}

async function callGoogleEndpoint(
  provider: 'vertex_express' | 'ai_studio',
  apiKey: string,
  preferredModel: string,
  parts: Record<string, unknown>[],
  lang: AppLang
): Promise<{ rawText: string; usedModel: string }> {
  const candidates = Array.from(
    new Set([preferredModel, ...DEFAULT_MODELS[provider]].filter(Boolean))
  );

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

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (res.status === 404 && i < candidates.length - 1) {
      continue;
    }

    if (!res.ok) {
      const errText = await res.text();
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
            ? 'This API key failed Express Mode authentication. Please check that it was created under Express Mode with a personal Gmail not previously used on Google Cloud, or switch to OpenRouter.'
            : '此 API Key 無法在 Express Mode 驗證。請確認使用的是「未曾開通 Google Cloud 的個人 Gmail」所啟用的 Express Mode 金鑰（Google Cloud 控制台左上角須顯示 Express Mode），或改用 OpenRouter。'
        );
      }
      if (res.status === 429) {
        throw new Error(
          lang === 'en'
            ? 'Free-tier per-minute rate limit reached. Please wait about 30 seconds and try again.'
            : '免費額度暫達每分鐘上限，請稍等約 30 秒後再提交。'
        );
      }
      throw new Error(
        lang === 'en'
          ? `AI engine error (${res.status}): ${errText.slice(0, 180)}`
          : `AI 引擎呼叫失敗 (${res.status})：${errText.slice(0, 180)}`
      );
    }

    const data = await res.json();
    const partsOut = data?.candidates?.[0]?.content?.parts;
    const rawText = Array.isArray(partsOut)
      ? partsOut.map((p: { text?: string }) => p?.text || '').join('').trim()
      : '';

    if (!rawText) {
      throw new Error(
        lang === 'en'
          ? 'Gemini did not return a valid marking response. Please try again.'
          : 'Gemini 未能回傳有效批改結果，請重試。'
      );
    }

    return { rawText, usedModel: model };
  }

  throw new Error(
    lang === 'en'
      ? 'No available Gemini model found (404). Please try another model or OpenRouter in Settings.'
      : '找不到可用的 Gemini 模型（404），請在「⚙️ 設定」嘗試其他模型或改用 OpenRouter。'
  );
}

async function callOpenRouterEndpoint(
  apiKey: string,
  model: string,
  prompt: string,
  images: CompressedImage[],
  lang: AppLang
): Promise<{ rawText: string; usedModel: string }> {
  const content: Record<string, unknown>[] = [{ type: 'text', text: prompt }];
  for (const img of images) {
    content.push({
      type: 'image_url',
      image_url: { url: img.dataUrl },
    });
  }

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'CMACCK BAFS Homework Platform',
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 401) {
      throw new Error(
        lang === 'en'
          ? 'Invalid or disabled OpenRouter API key. Please check your key.'
          : 'OpenRouter API Key 無效或已停用，請重新檢查金鑰。'
      );
    }
    if (res.status === 429) {
      throw new Error(
        lang === 'en'
          ? 'OpenRouter per-minute rate limit reached. Please wait 30 seconds and try again.'
          : 'OpenRouter 免費額度暫達每分鐘上限，請稍等約 30 秒後再提交。'
      );
    }
    throw new Error(
      lang === 'en'
        ? `OpenRouter error (${res.status}): ${errText.slice(0, 180)}`
        : `OpenRouter 呼叫失敗 (${res.status})：${errText.slice(0, 180)}`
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

  const testPrompt = '請只回傳 JSON：{"ok":true}';
  try {
    if (config.provider === 'openrouter') {
      const { usedModel } = await callOpenRouterEndpoint(
        apiKey,
        config.model || DEFAULT_MODELS.openrouter[0],
        testPrompt,
        [],
        lang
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
      lang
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

function buildDemoGradingResult(assignment: Assignment, lang: AppLang): GradingResult {
  const now = new Date().toISOString();
  const isEn = lang === 'en';

  if (assignment.id === 'asg-taccount-01') {
    if (isEn) {
      return {
        totalScore: 20,
        maxScore: assignment.totalMarks,
        overallFeedback:
          'You have a good grasp of double-entry sides across the 5 T-accounts! Deductions were made for missing the date on Nov 24 and incomplete balancing in Cash at bank (-2 marks), a figure error in Purchases (-1 mark), and writing "Cash" instead of "Cash at bank" in Hang Tung Co. (-2 marks).',
        strengths: [
          'Capital and Sales accounts are completely accurate in dates, account names, figures and balancing (full marks)',
          'Most entries follow proper Dr/Cr placement',
        ],
        weaknesses: [
          'Cash at bank missed one date and omitted the full Balance c/d & Dec 1 Balance b/d wording',
          'Cheque payment to a supplier must be posted as "Cash at bank", not "Cash"',
        ],
        questions: [
          {
            questionNo: '1. Cash at bank',
            status: 'partial',
            score: 7,
            maxScore: 9,
            studentAnswerRecognized:
              'Dr: Nov 1 Capital $50 000, Nov 15 Sales $22 000; Cr: Hang Tung Co. $9 000 (missing date), Nov 28 Purchases $6 000; Nov 30 c/d $57 000 (missing Dec 1 Balance b/d)',
            mistakeExplanation:
              'Nov 1 Capital (2/2); Nov 15 Sales (2/2); Nov 24 Hang Tung Co. missing date (-1 mark -> 1/2); Nov 28 Purchases (2/2); Balancing wrote "c/d" only and omitted Dec 1 "Balance b/d" (0/1). Total: 7/9 marks.',
            correctAnswer:
              'Dr: Nov 1 Capital $50 000, Nov 15 Sales $22 000 (Total $72 000), Dec 1 Balance b/d $57 000; Cr: Nov 24 Hang Tung Co. $9 000, Nov 28 Purchases $6 000, Nov 30 Balance c/d $57 000 (Total $72 000).',
            bafsConceptTag: 'Cash at bank Posting & Balancing',
          },
          {
            questionNo: '2. Capital',
            status: 'correct',
            score: 3,
            maxScore: 3,
            studentAnswerRecognized:
              'Cr: Nov 1 Cash at bank $50 000; Dr: Nov 30 Balance c/d $50 000; Cr: Dec 1 Balance b/d $50 000',
            mistakeExplanation:
              'Nov 1 Cash at bank $50 000 (2/2); Month-end balancing with Balance c/d and Dec 1 Balance b/d (1/1). Full marks!',
            correctAnswer:
              'Dr: Nov 30 Balance c/d $50 000; Cr: Nov 1 Cash at bank $50 000, Dec 1 Balance b/d $50 000.',
            bafsConceptTag: 'Capital Posting & Balancing',
          },
          {
            questionNo: '3. Purchases',
            status: 'partial',
            score: 4,
            maxScore: 5,
            studentAnswerRecognized:
              'Dr: Nov 6 Hang Tung Co. $14 000, Nov 28 Cash at bank $60 000 (extra zero); Cr: Nov 30 Balance c/d; Dr: Dec 1 Balance b/d',
            mistakeExplanation:
              'Nov 6 Hang Tung Co. (2/2); Nov 28 Cash at bank figure written as $60 000 instead of $6 000 (-1 mark -> 1/2); Balancing steps correct (1/1). Total: 4/5 marks.',
            correctAnswer:
              'Dr: Nov 6 Hang Tung Co. $14 000, Nov 28 Cash at bank $6 000 (Total $20 000), Dec 1 Balance b/d $20 000; Cr: Nov 30 Balance c/d $20 000.',
            bafsConceptTag: 'Purchases Posting & Balancing',
          },
          {
            questionNo: '4. Hang Tung Co.',
            status: 'partial',
            score: 3,
            maxScore: 5,
            studentAnswerRecognized:
              'Dr: Nov 24 Cash $9 000 (wrong account name), Nov 30 Balance c/d $5 000; Cr: Nov 6 Purchases $14 000, Dec 1 Balance b/d $5 000',
            mistakeExplanation:
              'Cr Nov 6 Purchases $14 000 (2/2); Dr Nov 24 wrote "Cash" for a cheque payment — wrong opposite account name (0/2), should be "Cash at bank"; Balancing correct (1/1). Total: 3/5 marks.',
            correctAnswer:
              'Dr: Nov 24 Cash at bank $9 000, Nov 30 Balance c/d $5 000 (Total $14 000); Cr: Nov 6 Purchases $14 000, Dec 1 Balance b/d $5 000.',
            bafsConceptTag: 'Trade Payables Posting & Balancing',
          },
          {
            questionNo: '5. Sales',
            status: 'correct',
            score: 3,
            maxScore: 3,
            studentAnswerRecognized:
              'Cr: Nov 15 Cash at bank $22 000; Dr: Nov 30 Balance c/d $22 000; Cr: Dec 1 Balance b/d $22 000',
            mistakeExplanation:
              'Nov 15 Cash at bank $22 000 (2/2); Month-end balancing complete (1/1). Full marks!',
            correctAnswer:
              'Dr: Nov 30 Balance c/d $22 000; Cr: Nov 15 Cash at bank $22 000, Dec 1 Balance b/d $22 000.',
            bafsConceptTag: 'Sales Posting & Balancing',
          },
        ],
        gradedBy: 'demo-simulator',
        gradedAt: now,
      };
    }

    return {
      totalScore: 20,
      maxScore: assignment.totalMarks,
      overallFeedback:
        '同學已掌握大部分複式記帳方向，5 個 T 帳結構清楚！本次主要扣分在於：銀行存款帳漏寫 11月24日日期（-1 分）及結平寫法不完整（-1 分）、購貨帳 11月28日金額寫錯（-1 分），以及恆通公司帳誤將支票寫成「現金」（錯帳名 0 分，-2 分）。',
      strengths: [
        '資本帳及銷貨帳入帳方向、日期、金額及月底結平全部正確（均取滿分）',
        '大部分分錄均能寫出完整日期及對應帳名',
      ],
      weaknesses: [
        '銀行存款帳漏寫部分日期，結平時須完整寫出「結餘轉下」及下月1日「承上結餘」',
        '以支票還款給供應商時應寫「銀行存款」，切勿誤寫「現金」',
      ],
      questions: [
        {
          questionNo: '1. 銀行存款帳',
          status: 'partial',
          score: 7,
          maxScore: 9,
          studentAnswerRecognized:
            '借：11月1日 資本 $50 000、11月15日 銷貨 $22 000；貸：恆通公司 $9 000（漏寫日期）、11月28日 購貨 $6 000；11月30日 轉下 $57 000（漏寫12月1日承上結餘）',
          mistakeExplanation:
            '11月1日資本（2/2）；11月15日銷貨（2/2）；11月24日恆通公司漏寫日期扣 1 分（1/2）；11月28日購貨（2/2）；月底結平只寫「轉下」且漏寫 12月1日「承上結餘」（0/1）。合計 7/9 分。',
          correctAnswer:
            '借：11月1日 資本 $50 000、11月15日 銷貨 $22 000（合計 $72 000），12月1日 承上結餘 $57 000；貸：11月24日 恆通公司 $9 000、11月28日 購貨 $6 000、11月30日 結餘轉下 $57 000（合計 $72 000）。',
          bafsConceptTag: '銀行存款帳入帳與結平',
        },
        {
          questionNo: '2. 資本帳',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized:
            '貸：11月1日 銀行存款 $50 000；借：11月30日 結餘轉下 $50 000；貸：12月1日 承上結餘 $50 000',
          mistakeExplanation:
            '11月1日銀行存款 $50 000（2/2）；月底結平「結餘轉下／承上結餘」（1/1）。作答完全正確！',
          correctAnswer:
            '借：11月30日 結餘轉下 $50 000；貸：11月1日 銀行存款 $50 000，12月1日 承上結餘 $50 000。',
          bafsConceptTag: '資本帳入帳與結平',
        },
        {
          questionNo: '3. 購貨帳',
          status: 'partial',
          score: 4,
          maxScore: 5,
          studentAnswerRecognized:
            '借：11月6日 恆通公司 $14 000、11月28日 銀行存款 $60 000（數字多了一個零）；貸：11月30日 結餘轉下；12月1日 承上結餘',
          mistakeExplanation:
            '11月6日恆通公司（2/2）；11月28日銀行存款金額誤寫為 $60 000（應為 $6 000），錯數字扣 1 分（1/2）；月底結平步驟正確（1/1）。合計 4/5 分。',
          correctAnswer:
            '借：11月6日 恆通公司 $14 000、11月28日 銀行存款 $6 000（合計 $20 000），12月1日 承上結餘 $20 000；貸：11月30日 結餘轉下 $20 000。',
          bafsConceptTag: '購貨帳入帳與結平',
        },
        {
          questionNo: '4. 恆通公司帳',
          status: 'partial',
          score: 3,
          maxScore: 5,
          studentAnswerRecognized:
            '借：11月24日 現金 $9 000（錯帳名）、11月30日 結餘轉下 $5 000；貸：11月6日 購貨 $14 000、12月1日 承上結餘 $5 000',
          mistakeExplanation:
            '貸方 11月6日購貨 $14 000（2/2）；借方 11月24日題目指明「以支票償還」，寫成「現金」屬於錯帳名得 0 分（0/2），應為「銀行存款」；月底結平正確（1/1）。合計 3/5 分。',
          correctAnswer:
            '借：11月24日 銀行存款 $9 000、11月30日 結餘轉下 $5 000（合計 $14 000）；貸：11月6日 購貨 $14 000，12月1日 承上結餘 $5 000。',
          bafsConceptTag: '應付貨款帳戶入帳與結平',
        },
        {
          questionNo: '5. 銷貨帳',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized:
            '貸：11月15日 銀行存款 $22 000；借：11月30日 結餘轉下 $22 000；貸：12月1日 承上結餘 $22 000',
          mistakeExplanation:
            '11月15日銀行存款 $22 000（2/2）；月底結平「結餘轉下／承上結餘」（1/1）。作答完全正確！',
          correctAnswer:
            '借：11月30日 結餘轉下 $22 000；貸：11月15日 銀行存款 $22 000，12月1日 承上結餘 $22 000。',
          bafsConceptTag: '銷貨帳入帳與結平',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: now,
    };
  }

  if (assignment.id === 'asg-ownership-01') {
    if (isEn) {
      return {
        totalScore: 8,
        maxScore: assignment.totalMarks,
        overallFeedback:
          'You clearly understand limited liability of a private limited company and public share issue for expansion! Deductions were made in Q2 (did not link to the flower shop scenario) and Q3(b) (explanation of the limitation was too brief).',
        strengths: [
          'Q1 accurately recommended a private limited company and explained protection of private flat and personal savings',
          'Q3(a) clearly explained raising substantial capital from the public via stock exchange listing',
        ],
        weaknesses: [
          'Q2 lacked application to buying refrigeration equipment or sharing deliveries and bookkeeping',
          'Q3(b) only stated "high cost" without explaining disclosure of financial statements or regulatory compliance',
        ],
        questions: [
          {
            questionNo: 'Q1',
            status: 'correct',
            score: 3,
            maxScore: 3,
            studentAnswerRecognized:
              'Private limited company. Shareholders enjoy limited liability, so his personal flat and savings will not be used to pay business debts.',
            mistakeExplanation:
              'Correct! Accurately stated "private limited company" and "limited liability" with clear application to C Ming’s personal assets.',
            correctAnswer:
              'Private limited company (1 mark). Owners enjoy limited liability, meaning liability is limited to capital invested and will not put his private flat or personal savings at risk (2 marks).',
            bafsConceptTag: 'Private Limited Company & Limited Liability',
          },
          {
            questionNo: 'Q2',
            status: 'partial',
            score: 2,
            maxScore: 3,
            studentAnswerRecognized:
              'An advantage is having more capital and another person to help run the business.',
            mistakeExplanation:
              'Right direction (2/3 marks), but be sure to link directly to the flower shop case: e.g. K Ho can inject capital to buy refrigeration equipment or share daily deliveries and bookkeeping.',
            correctAnswer:
              'More sources of capital (K Ho can contribute capital for refrigeration equipment), division of labour (sharing deliveries and bookkeeping), or sharing risks and losses (3 marks).',
            bafsConceptTag: 'Advantages of General Partnership',
          },
          {
            questionNo: 'Q3 (a)-(b)',
            status: 'partial',
            score: 3,
            maxScore: 4,
            studentAnswerRecognized:
              '(a) Can issue shares to the public on the stock market to fund ten new branches. (b) Higher set-up cost.',
            mistakeExplanation:
              '(a) Full marks (2/2). (b) Saying only "higher set-up cost" is too brief (1/2) — add "must disclose financial statements publicly (loss of confidentiality)" or "higher compliance/regulatory costs".',
            correctAnswer:
              '(a) Can issue shares to the public / raise capital via the stock exchange to open ten branches (2 marks). (b) Loss of financial privacy (must publish accounts) / dilution of family control or risk of hostile takeover / higher formation and compliance costs (2 marks).',
            bafsConceptTag: 'Public Limited Company Capital & Limitations',
          },
        ],
        gradedBy: 'demo-simulator',
        gradedAt: now,
      };
    }

    return {
      totalScore: 8,
      maxScore: assignment.totalMarks,
      overallFeedback:
        '你已掌握私人有限公司「有限債務責任」及公眾有限公司上市集資的核心概念！惟第 2 題只列出「更多資金」而未有結合花店添置冷藏設備的情景，以及第 3(b) 題未有解釋公眾有限公司的限制，合共扣去 2 分。',
      strengths: [
        '第 1 題準確建議私人有限公司並清楚解釋有限債務責任如何保障志明的個人住宅及儲蓄',
        '第 3(a) 題清楚指出可透過公開發行股份籌集擴充十間分店所需資金',
      ],
      weaknesses: [
        '第 2 題未有結合花店需要添置冷藏設備／分擔送貨與帳目管理作簡短說明',
        '第 3(b) 題只寫「成本高」而未說明合規或公開財務報表等限制',
      ],
      questions: [
        {
          questionNo: 'Q1',
          status: 'correct',
          score: 3,
          maxScore: 3,
          studentAnswerRecognized:
            '私人有限公司。因為股東享有有限債務責任，萬一虧損只須承擔已投入的資本，不會連累私人住宅及儲蓄。',
          mistakeExplanation:
            '作答正確！準確指出「私人有限公司」及「有限債務責任」，並能結合個人住宅與儲蓄作說明。',
          correctAnswer:
            '私人有限公司（1 分）。股東享有有限債務責任，只須以投入公司的資本為限承擔債務，不會連累其個人住宅及儲蓄（2 分）。',
          bafsConceptTag: '私人有限公司與有限債務責任',
        },
        {
          questionNo: 'Q2',
          status: 'partial',
          score: 2,
          maxScore: 3,
          studentAnswerRecognized: '好處是可以增加資金，以及多一個人幫忙做生意。',
          mistakeExplanation:
            '方向正確（得 2 分），但屬於「簡短應用題」時，建議補上一句結合情景：例如家豪可注入資本添置花店冷藏設備，或分擔日常送貨及帳目管理工作。',
          correctAnswer:
            '較多資金來源（家豪可注入額外資本添置冷藏設備），或分擔管理工作（協助送貨及帳目管理），或共同分擔風險／虧損（3 分）。',
          bafsConceptTag: '普通合夥的好處',
        },
        {
          questionNo: 'Q3 (a)-(b)',
          status: 'partial',
          score: 3,
          maxScore: 4,
          studentAnswerRecognized:
            '(a) 可在股市公開賣股籌集資金開十間分店。(b) 成立成本較高。',
          mistakeExplanation:
            '(a) 完全正確（2 分）。(b) 只寫「成立成本較高」較籠統（得 1 分），建議補充「須遵守較嚴格法規／合規成本高」或「須公開財務報表，失去資料保密性」，即可取滿分。',
          correctAnswer:
            '(a) 可向公眾公開發行股份／透過股市集資以開辦十間分店（2 分）。(b) 須公開披露財務報表（失去保密性）／家族控制權可能被稀釋或面臨敵意收購／成立及合規成本較高（2 分）。',
          bafsConceptTag: '公眾有限公司集資與限制',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: now,
    };
  }

  if (isEn) {
    return {
      totalScore: Math.max(0, assignment.totalMarks - 2),
      maxScore: assignment.totalMarks,
      overallFeedback:
        'Good attempt! Most BAFS concepts and steps are clear, with one minor area needing more detailed explanation.',
      strengths: ['Clear structure and neat presentation'],
      weaknesses: ['Remember to apply concepts directly to the case details'],
      questions: [
        {
          questionNo: 'Q1',
          status: 'partial',
          score: Math.max(0, assignment.totalMarks - 2),
          maxScore: assignment.totalMarks,
          studentAnswerRecognized: '(Demo recognised response)',
          mistakeExplanation: 'Add case-specific explanation to earn full marks.',
          correctAnswer: 'Refer to the teacher marking scheme.',
          bafsConceptTag: 'BAFS Application',
        },
      ],
      gradedBy: 'demo-simulator',
      gradedAt: now,
    };
  }

  return {
    totalScore: Math.max(0, assignment.totalMarks - 2),
    maxScore: assignment.totalMarks,
    overallFeedback:
      '整體概念良好，大部分得分要點均準確！請留意日後結合題目情景補充說明以取得滿分。',
    strengths: ['作答條理分明，能運用核心 BAFS 詞彙'],
    weaknesses: ['部分小題可再結合題目情景補充細節'],
    questions: [
      {
        questionNo: 'Q1',
        status: 'partial',
        score: Math.max(0, assignment.totalMarks - 2),
        maxScore: assignment.totalMarks,
        studentAnswerRecognized: '（示範辨識內容）',
        mistakeExplanation: '方向正確，建議補上結合題目資料的簡短說明。',
        correctAnswer: '請參閱老師標準答案與評分準則。',
        bafsConceptTag: 'BAFS 概念應用',
      },
    ],
    gradedBy: 'demo-simulator',
    gradedAt: now,
  };
}

/**
 * Grades student homework photos using:
 * 1. Configured AI Provider (Google Cloud Express Mode for HK, OpenRouter, or AI Studio)
 * 2. Optional Firebase Cloud Function proxy (/api/grade) if deployed
 * 3. Built-in BAFS Demo Simulator fallback so teachers can preview the full UX immediately
 */
export async function gradeHomeworkWithAI(
  assignment: Assignment,
  images: CompressedImage[],
  lang: AppLang = 'zh'
): Promise<GradingResult> {
  const prompt = buildBafsGradingPrompt(assignment, lang);
  const config = getAIConfig();
  const proxyUrl = import.meta.env.VITE_GEMINI_PROXY_URL || '/api/grade';

  // Mode A: User-configured AI Provider
  if (config.apiKey) {
    if (config.provider === 'openrouter') {
      const { rawText, usedModel } = await callOpenRouterEndpoint(
        config.apiKey,
        config.model,
        prompt,
        images,
        lang
      );
      const parsed = parseGradingJson(rawText, assignment, lang);
      return {
        ...parsed,
        gradedBy: `openrouter:${usedModel}`,
        gradedAt: new Date().toISOString(),
      };
    }

    const parts: Record<string, unknown>[] = [{ text: prompt }];
    for (const img of images) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64,
        },
      });
    }

    const { rawText, usedModel } = await callGoogleEndpoint(
      config.provider,
      config.apiKey,
      config.model,
      parts,
      lang
    );
    const parsed = parseGradingJson(rawText, assignment, lang);
    const prefix = config.provider === 'vertex_express' ? 'vertex-express' : 'ai-studio';
    return {
      ...parsed,
      gradedBy: `${prefix}:${usedModel}`,
      gradedAt: new Date().toISOString(),
    };
  }

  // Mode B: Try Firebase Cloud Function Proxy if running on Firebase Hosting
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    try {
      const proxyRes = await fetch(proxyUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          images: images.map((i) => ({ mimeType: i.mimeType, base64: i.base64 })),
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
      // Fall through to demo mode if proxy is not yet deployed
    }
  }

  // Mode C: Built-in BAFS Demo Simulator (allows instant end-to-end UX testing)
  await new Promise((r) => setTimeout(r, 1200));
  return buildDemoGradingResult(assignment, lang);
}
