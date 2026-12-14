import { Assignment, GradingResult, QuestionFeedback } from '../types';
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

export const PROVIDER_LABELS: Record<AIProvider, string> = {
  vertex_express: 'Google Cloud Express Mode（香港免 VPN 推薦）',
  openrouter: 'OpenRouter（香港免 VPN 備用）',
  ai_studio: 'Google AI Studio（需非香港 IP）',
};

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
  const model =
    (config.model || '').trim() || DEFAULT_MODELS[provider][0];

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

function buildBafsGradingPrompt(assignment: Assignment): string {
  const categoryLabel =
    assignment.category === 'accounting'
      ? 'HKDSE BAFS 基本會計題目（注重借方/貸方方向、科目名稱準確性、金額計算、日期及結餘步驟）'
      : assignment.category === 'management'
      ? 'HKDSE BAFS 商業管理短答題（注重概念名詞準確、分點闡述、結合個案解釋）'
      : 'HKDSE BAFS 綜合練習（會計與商業管理兼備）';

  const questionsBlock =
    assignment.questions && assignment.questions.length > 0
      ? `\n【完整題目】\n${assignment.questions
          .map(
            (q) =>
              `${q.questionNo}（${q.marks} 分）\n情景：${q.scenario}\n作業要求：\n${q.requirement}`
          )
          .join('\n\n')}\n`
      : '';

  return `你是一位資深的香港中學文憑試（HKDSE）企業、會計與財務概論（BAFS）科老師，請嚴格根據香港教育局（EDB 2025）標準繁體中文術語（例如：銷貨、購貨、銷貨成本、應收貨款、應付貨款、損益表、財務狀況表、借、貸、獨資企業、普通合夥、有限合夥、私人有限公司、公眾有限公司、有限債務責任、無限債務責任、管理職能）批改學生剛拍照上傳的手寫功課。

【功課資料】
- 功課名稱：${assignment.title}
- 類別：${categoryLabel}
- 總分：${assignment.totalMarks} 分
- 題目簡介：${assignment.questionSummary}
${questionsBlock}
【老師標準答案及評分準則（Marking Scheme）】
${assignment.markingScheme}

【批改指引】
1. 仔細辨識圖片中每一題的手寫作答內容（包括會計分錄、T帳、算式或簡短文字作答）。
2. 逐題（及分題如 (a)、(b)）與標準答案核對，判斷每題為 "correct"（全對）、"partial"（部分正確）或 "wrong"（錯誤／漏答）。
3. 由於本功課設題簡短以便快速測驗，只要學生用簡潔的香港繁體中文寫出核心 BAFS 概念並合理結合題目情景，即應給予相應分數；若學生留空或字跡無法辨識，請明確指出該題留空或未能辨識。
4. 若學生有錯或漏寫得分重點，必須用親切、清晰的香港書面語直接指出「哪裏做錯了／漏了什麼」以及「如何改正」。
5. 為每題標記一個簡短的 BAFS 概念標籤（bafsConceptTag），方便系統彙整全班報告。
6. 私隱保護：評語中只須稱呼「同學」，即使相片中出現任何真實姓名亦毋須辨識或記錄於評語中。

請嚴格只回傳以下 JSON 結構（不要加入任何 Markdown 標記）：
{
  "totalScore": 數字,
  "maxScore": ${assignment.totalMarks},
  "overallFeedback": "給學生的整體評語（2-3句，先肯定優點，再指出最需要改善的地方）",
  "strengths": ["做得好的地方1", "做得好的地方2"],
  "weaknesses": ["需改善的弱點1", "需改善的弱點2"],
  "questions": [
    {
      "questionNo": "Q1",
      "status": "correct | partial | wrong",
      "score": 數字,
      "maxScore": 數字,
      "studentAnswerRecognized": "辨識到的學生作答重點",
      "mistakeExplanation": "如全對填「作答正確，步驟清晰。」；如有錯，清楚指出錯處",
      "correctAnswer": "標準答案要點",
      "bafsConceptTag": "例如：私人有限公司與有限債務責任 / 普通合夥的好處 / 公眾有限公司集資與限制"
    }
  ]
}`;
}

function parseGradingJson(
  rawText: string,
  assignment: Assignment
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
      throw new Error('AI 回傳格式並非有效 JSON，請重試一次。');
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
          studentAnswerRecognized: String(q.studentAnswerRecognized || '（未辨識到作答內容）'),
          mistakeExplanation: String(q.mistakeExplanation || ''),
          correctAnswer: String(q.correctAnswer || ''),
          bafsConceptTag: String(q.bafsConceptTag || 'BAFS 核心概念'),
        };
      })
    : [];

  return {
    totalScore: Number(parsed.totalScore) || 0,
    maxScore: Number(parsed.maxScore) || assignment.totalMarks,
    overallFeedback: String(parsed.overallFeedback || '批改完成。'),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String) : [],
    weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.map(String) : [],
    questions,
  };
}

async function callGoogleEndpoint(
  provider: 'vertex_express' | 'ai_studio',
  apiKey: string,
  preferredModel: string,
  parts: Record<string, unknown>[]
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
          '偵測到香港地區不支援 AI Studio 端點，請於「⚙️ 設定」改用「Google Cloud Express Mode（香港免 VPN）」或「OpenRouter」。'
        );
      }
      if (
        res.status === 401 ||
        /API keys are not supported|UNAUTHENTICATED|API_KEY_SERVICE_BLOCKED/i.test(errText)
      ) {
        throw new Error(
          '此 API Key 無法在 Express Mode 驗證。請確認使用的是「未曾開通 Google Cloud 的個人 Gmail」所啟用的 Express Mode 金鑰（Google Cloud 控制台左上角須顯示 Express Mode），或改用 OpenRouter。'
        );
      }
      if (res.status === 429) {
        throw new Error('免費額度暫達每分鐘上限，請稍等約 30 秒後再提交。');
      }
      throw new Error(`AI 引擎呼叫失敗 (${res.status})：${errText.slice(0, 180)}`);
    }

    const data = await res.json();
    const partsOut = data?.candidates?.[0]?.content?.parts;
    const rawText = Array.isArray(partsOut)
      ? partsOut.map((p: { text?: string }) => p?.text || '').join('').trim()
      : '';

    if (!rawText) {
      throw new Error('Gemini 未能回傳有效批改結果，請重試。');
    }

    return { rawText, usedModel: model };
  }

  throw new Error('找不到可用的 Gemini 模型（404），請在「⚙️ 設定」嘗試其他模型或改用 OpenRouter。');
}

async function callOpenRouterEndpoint(
  apiKey: string,
  model: string,
  prompt: string,
  images: CompressedImage[]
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
      throw new Error('OpenRouter API Key 無效或已停用，請重新檢查金鑰。');
    }
    if (res.status === 429) {
      throw new Error('OpenRouter 免費額度暫達每分鐘上限，請稍等約 30 秒後再提交。');
    }
    throw new Error(`OpenRouter 呼叫失敗 (${res.status})：${errText.slice(0, 180)}`);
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
    throw new Error('OpenRouter 未能回傳有效批改結果，請重試。');
  }

  return { rawText, usedModel: model };
}

export async function testAIConnection(
  config: AIConfig
): Promise<{ ok: boolean; message: string; usedModel?: string }> {
  const apiKey = (config.apiKey || '').trim();
  if (!apiKey) {
    return { ok: false, message: '請先輸入 API Key 再測試連線。' };
  }

  const testPrompt = '請只回傳 JSON：{"ok":true}';
  try {
    if (config.provider === 'openrouter') {
      const { usedModel } = await callOpenRouterEndpoint(
        apiKey,
        config.model || DEFAULT_MODELS.openrouter[0],
        testPrompt,
        []
      );
      return {
        ok: true,
        usedModel,
        message: `連線成功！已驗證可用模型：${usedModel}`,
      };
    }

    const { usedModel } = await callGoogleEndpoint(
      config.provider,
      apiKey,
      config.model || DEFAULT_MODELS[config.provider][0],
      [{ text: testPrompt }]
    );
    return {
      ok: true,
      usedModel,
      message: `連線成功！已驗證可用模型：${usedModel}`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : '連線測試失敗，請檢查 API Key 或網路。',
    };
  }
}

function buildDemoGradingResult(assignment: Assignment): GradingResult {
  const now = new Date().toISOString();

  if (assignment.id === 'asg-ownership-01') {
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

  if (assignment.category === 'management') {
    return {
      totalScore: Math.max(0, assignment.totalMarks - 3),
      maxScore: assignment.totalMarks,
      overallFeedback:
        '你已掌握大部分商業管理核心概念，分點作答清晰。惟第 2 題只列出管理職能名稱，未有結合題目個案作出解釋，扣去 3 分，建議日後短答題緊記「概念＋個案應用」的答題結構。',
      strengths: ['正確指出有限公司的有限債務責任特點', '字跡整齊，能以分點形式作答'],
      weaknesses: ['第 2 題欠缺結合題目個案的具體說明'],
      questions: [
        {
          questionNo: 'Q1',
          status: 'correct',
          score: 4,
          maxScore: 4,
          studentAnswerRecognized: '有限公司享有有限債務責任，股東只需以投資額為限承擔債務，並具獨立法人地位。',
          mistakeExplanation: '作答正確，成功準確運用「有限債務責任」及「獨立法人地位」兩個得分關鍵詞。',
          correctAnswer: '1. 有限債務責任（2分） 2. 獨立法人地位／延續性（2分）',
          bafsConceptTag: '企業擁有權類型',
        },
        {
          questionNo: 'Q2',
          status: 'partial',
          score: Math.max(1, assignment.totalMarks - 7),
          maxScore: Math.max(4, assignment.totalMarks - 4),
          studentAnswerRecognized: '管理職能包括計劃、組織、領導和控制。店舖經理要訂立目標和分配工作。',
          mistakeExplanation: '你正確寫出四項管理職能名稱，但題目要求結合「咖啡店新分店開業」個案說明「計劃」與「控制」的實際做法，你的答案未有提及具體業績指標或檢討偏差步驟。',
          correctAnswer: '計劃：訂立新分店首季營業額目標及排班預算；控制：定期比較實際銷售與目標，如不達標即調整促銷策略。',
          bafsConceptTag: '管理職能（個案應用）',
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
      '整體會計分錄概念良好，大部分借貸方向及金額均準確！唯一失分處在第 2 題賖購貨品時誤用了「應收貨款」，請記緊賖購貨品應貸記「應付貨款」（或供應商名稱）。',
    strengths: ['第 1 題東主投入資本的借貸方向及金額完全正確', '第 3 題銀行存款與租金支出的記帳清晰'],
    weaknesses: ['混淆「應收貨款」與「應付貨款」的科目名稱'],
    questions: [
      {
        questionNo: 'Q1',
        status: 'correct',
        score: 3,
        maxScore: 3,
        studentAnswerRecognized: '借：銀行存款 $80,000；貸：資本 $80,000',
        mistakeExplanation: '作答完全正確！資產（銀行存款）增加記借方，資本增加記貸方。',
        correctAnswer: '借：銀行存款 $80,000；貸：資本 $80,000',
        bafsConceptTag: '東主資本分錄',
      },
      {
        questionNo: 'Q2',
        status: 'wrong',
        score: 1,
        maxScore: 3,
        studentAnswerRecognized: '借：購貨 $12,000；貸：應收貨款 $12,000',
        mistakeExplanation: '借方「購貨 $12,000」正確（得 1 分），但貸方寫錯科目！向供應商賖購貨品會產生負債，應貸記「應付貨款（或供應商名稱）」，而非「應收貨款」。',
        correctAnswer: '借：購貨 $12,000；貸：應付貨款 $12,000',
        bafsConceptTag: '應付貨款 vs 應收貨款',
      },
      {
        questionNo: 'Q3',
        status: 'correct',
        score: Math.max(2, assignment.totalMarks - 6),
        maxScore: Math.max(2, assignment.totalMarks - 6),
        studentAnswerRecognized: '借：租金 $6,500；貸：銀行存款 $6,500',
        mistakeExplanation: '作答正確，費用增加記借方，銀行存款減少記貸方。',
        correctAnswer: '借：租金 $6,500；貸：銀行存款 $6,500',
        bafsConceptTag: '費用支出分錄',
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
  images: CompressedImage[]
): Promise<GradingResult> {
  const prompt = buildBafsGradingPrompt(assignment);
  const config = getAIConfig();
  const proxyUrl = import.meta.env.VITE_GEMINI_PROXY_URL || '/api/grade';

  // Mode A: User-configured AI Provider
  if (config.apiKey) {
    if (config.provider === 'openrouter') {
      const { rawText, usedModel } = await callOpenRouterEndpoint(
        config.apiKey,
        config.model,
        prompt,
        images
      );
      const parsed = parseGradingJson(rawText, assignment);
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
      parts
    );
    const parsed = parseGradingJson(rawText, assignment);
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
  return buildDemoGradingResult(assignment);
}
