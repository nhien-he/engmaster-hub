import type {
  ErrorSpottingItem,
  LessonKeyVocab,
  LessonMiniQuiz,
  SentenceBuilderItem,
  SvoRole,
  SvoToken,
} from '../data/grammarData';
import { callGeminiSmart } from './geminiClient';

export type PracticeDifficulty = 'beginner' | 'standard' | 'advanced';

export interface AiSvoResult {
  sentence: string;
  translation: string;
  tokens: SvoToken[];
  grammarTip: string;
}

export interface GeneratedSvoExample {
  id: string;
  sentence: string;
  translation: string;
  tokens: SvoToken[];
  keyVocab: LessonKeyVocab[];
  isAi: boolean;
}

type NullableAiSvoResult = AiSvoResult | null;
type NullableSvoExample = GeneratedSvoExample | null;
type NullableBuilderList = SentenceBuilderItem[] | null;
type NullableSpotList = ErrorSpottingItem[] | null;
type NullableQuizList = LessonMiniQuiz[] | null;

const VALID_ROLES = new Set<SvoRole>(['S', 'V', 'O', 'C', 'M']);

function normalizeRole(raw: string): SvoRole {
  const upper = (raw || '').trim().toUpperCase() as SvoRole;
  return VALID_ROLES.has(upper) ? upper : 'M';
}

function normalizePos(raw: string): string {
  const s = (raw || '').trim().toLowerCase();
  if (s.startsWith('n')) return 'noun';
  if (s.startsWith('v')) return 'verb';
  if (s.startsWith('adj') || s === 'a') return 'adj';
  if (s.startsWith('adv')) return 'adv';
  return 'phrase';
}

function cleanJsonBlock(rawText: string): string {
  return rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
}

function parseJsonSafe(rawText: string): unknown {
  const cleaned = cleanJsonBlock(rawText);
  try {
    return JSON.parse(cleaned);
  } catch {
    // Khử dấu phẩy thừa trước ] hoặc } nếu AI lỡ sinh ra
    const repaired = cleaned.replace(/,\s*([}\]])/g, '$1');
    try {
      return JSON.parse(repaired);
    } catch {
      return null;
    }
  }
}

function extractArray(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === 'object') {
    const firstArr = Object.values(parsed as Record<string, unknown>).find((v) =>
      Array.isArray(v)
    );
    if (Array.isArray(firstArr)) return firstArr;
  }
  return null;
}

function parseCorrectIndex(raw: unknown, options: string[]): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.min(options.length - 1, Math.max(0, Math.round(raw)));
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim().toUpperCase();
    const asNum = Number(trimmed);
    if (Number.isFinite(asNum)) {
      return Math.min(options.length - 1, Math.max(0, Math.round(asNum)));
    }
    const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
    if (trimmed in letterMap) return letterMap[trimmed];
    const matchIdx = options.findIndex((o) => o.trim().toLowerCase() === raw.trim().toLowerCase());
    if (matchIdx !== -1) return matchIdx;
  }
  return 0;
}

export async function generateSvoExampleWithAi(
  lessonTitle: string,
  formula: string,
  difficulty: PracticeDifficulty,
  existingSentences: string[],
  apiKey: string
): Promise<NullableSvoExample> {
  const key = apiKey.trim();
  if (!key) return null;

  const difficultyGuide =
    difficulty === 'beginner'
      ? 'Mức RẤT DỄ cho người mới học hoặc trẻ em: câu ngắn 5–9 từ, từ vựng siêu gần gũi (cat, school, mom, friend, book, play, eat...), giải thích từng cụm thật dễ hiểu.'
      : difficulty === 'standard'
      ? 'Mức TIÊU CHUẨN giao tiếp đời sống và công sở hằng ngày, câu tự nhiên 8–14 từ.'
      : 'Mức NÂNG CAO có cụm bổ nghĩa hoặc mệnh đề dài 12–18 từ để luyện tách khung xương câu.';

  const avoidList = existingSentences.slice(-8).join('\n- ');

  const prompt = `Bạn là giáo viên ngữ pháp tiếng Anh cho người Việt.
Hãy tạo 1 câu ví dụ MỚI minh họa rõ cho bài học: "${lessonTitle}" (Công thức: ${formula}) và mổ xẻ nó thành 3 đến 5 cụm theo đúng 5 vai trò:
- "S": Chủ ngữ
- "V": Động từ chính chia thì
- "O": Tân ngữ
- "C": Bổ ngữ
- "M": Trạng ngữ / Cụm giới từ / Mệnh đề phụ

Đồng thời trích xuất đúng 2 đến 3 từ vựng hay CÓ MẶT TRỰC TIẾP trong câu bạn vừa tạo vào mảng "keyVocab" (dạng nguyên mẫu để lưu từ điển).

Yêu cầu độ khó: ${difficultyGuide}
${avoidList ? `KHÔNG trùng các câu sau:\n- ${avoidList}` : ''}

CHỈ trả về 1 object JSON hợp lệ theo cấu trúc:
{
  "sentence": "Câu tiếng Anh đầy đủ",
  "translation": "Dịch tự nhiên sang tiếng Việt",
  "tokens": [
    { "text": "cụm 1", "role": "S", "note": "giải thích ngắn gọn bằng tiếng Việt" }
  ],
  "keyVocab": [
    { "word": "từ nguyên mẫu có trong câu", "partOfSpeech": "noun | verb | adj | adv | phrase", "meaningVi": "nghĩa tiếng Việt ngắn gọn" }
  ]
}`;

  const res = await callGeminiSmart(key, prompt, {
    temperature: 0.55,
    jsonMode: true,
    timeoutMs: 24000,
  });
  if (!res.ok || !res.text) return null;

  const rawParsed = parseJsonSafe(res.text);
  const candidate = Array.isArray(rawParsed) ? rawParsed[0] : rawParsed;
  if (!candidate || typeof candidate !== 'object') return null;

  const parsed = candidate as Partial<GeneratedSvoExample>;
  if (!parsed.sentence || !Array.isArray(parsed.tokens) || parsed.tokens.length < 2) return null;

  const cleanKeyVocab: LessonKeyVocab[] = Array.isArray(parsed.keyVocab)
    ? parsed.keyVocab
        .filter((v) => v && typeof v.word === 'string' && v.word.trim().length > 0)
        .slice(0, 3)
        .map((v) => ({
          word: String(v.word).trim(),
          partOfSpeech: normalizePos(String(v.partOfSpeech || 'noun')),
          meaningVi: String(v.meaningVi || '').trim(),
        }))
    : [];

  return {
    id: `ai-svo-${Date.now()}`,
    sentence: String(parsed.sentence).trim(),
    translation: String(parsed.translation || '').trim(),
    tokens: parsed.tokens.map((t) => ({
      text: String(t.text || '').trim(),
      role: normalizeRole(String(t.role || 'M')),
      note: String(t.note || '').trim(),
    })),
    keyVocab: cleanKeyVocab,
    isAi: true,
  };
}

export async function generateLessonQuizWithAi(
  lessonTitle: string,
  formula: string,
  difficulty: PracticeDifficulty,
  existingQuestions: string[],
  apiKey: string
): Promise<NullableQuizList> {
  const key = apiKey.trim();
  if (!key) return null;

  const difficultyGuide =
    difficulty === 'beginner'
      ? 'Mức RẤT DỄ dành cho người mới bắt đầu hoặc học sinh tiểu học/trẻ em: câu thật ngắn gọn (6-10 từ), từ vựng cực kỳ quen thuộc (school, cat, dog, mom, friend, book, play, eat...), giải thích tiếng Việt thật nhẹ nhàng, dễ hiểu.'
      : difficulty === 'standard'
      ? 'Mức TIÊU CHUẨN cho giao tiếp và đời sống hằng ngày: câu rõ nghĩa, thực tế, giải thích tiếng Việt súc tích.'
      : 'Mức NÂNG CAO có cài bẫy ngữ pháp tinh tế (câu dài, đảo ngữ, cụm giới từ đánh lừa): giải thích rõ vì sao chọn đáp án đúng và loại đáp án sai.';

  const avoidList = existingQuestions.slice(-10).join('\n- ');

  const prompt = `Bạn là giáo viên tiếng Anh tận tâm. Hãy tạo đúng 5 câu trắc nghiệm điền vào chỗ trống (____) để luyện tập CHUYÊN SÂU cho bài học: "${lessonTitle}".
Công thức trọng tâm: ${formula}
Yêu cầu độ khó: ${difficultyGuide}

${avoidList ? `KHÔNG trùng lặp với các câu đã có sau:\n- ${avoidList}` : ''}

CHỈ trả về mảng JSON hợp lệ gồm 5 phần tử theo đúng cấu trúc:
[
  {
    "question": "Câu tiếng Anh có 1 chỗ trống ____",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctIndex": 0,
    "explanation": "Giải thích ngắn gọn bằng tiếng Việt"
  }
]
Lưu ý: "options" luôn có đúng 4 lựa chọn, "correctIndex" là số nguyên từ 0 đến 3.`;

  const res = await callGeminiSmart(key, prompt, {
    temperature: 0.55,
    jsonMode: true,
    timeoutMs: 26000,
  });
  if (!res.ok || !res.text) return null;

  const arr = extractArray(parseJsonSafe(res.text));
  if (!arr || arr.length === 0) return null;

  const cleaned: LessonMiniQuiz[] = [];
  arr.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const q = rawItem as Record<string, unknown>;
    const question = typeof q.question === 'string' ? q.question.trim() : '';
    const rawOpts = Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean) : [];
    if (!question || rawOpts.length < 2) return;

    const options = rawOpts.slice(0, 4);
    const correctIndex = parseCorrectIndex(q.correctIndex ?? q.answer, options);
    cleaned.push({
      id: `ai-mq-${Date.now()}-${idx}`,
      question,
      options,
      correctIndex,
      explanation: String(q.explanation || '').trim(),
    });
  });

  return cleaned.length > 0 ? cleaned : null;
}

export async function analyzeSentenceSvoWithAi(
  sentence: string,
  apiKey: string
): Promise<NullableAiSvoResult> {
  const cleanSentence = sentence.trim();
  const key = apiKey.trim();
  if (!cleanSentence || !key) return null;

  const prompt = `Bạn là giáo viên ngữ pháp tiếng Anh cho người Việt.
Hãy mổ xẻ cấu trúc câu sau thành các cụm từ theo đúng 5 vai trò:
- "S": Chủ ngữ (Subject)
- "V": Động từ chính chia thì (Main Verb)
- "O": Tân ngữ (Object)
- "C": Bổ ngữ (Complement)
- "M": Trạng ngữ, cụm giới từ, mệnh đề phụ hoặc rút gọn bổ nghĩa (Modifier)

CHỈ trả về 1 object JSON hợp lệ theo đúng cấu trúc:
{
  "sentence": "câu gốc",
  "translation": "dịch tự nhiên sang tiếng Việt",
  "tokens": [
    { "text": "cụm từ 1", "role": "S", "note": "giải thích ngắn gọn bằng tiếng Việt" }
  ],
  "grammarTip": "1 mẹo ngữ pháp cần chú ý trong câu này"
}

Câu cần phân tích:
"${cleanSentence}"`;

  const res = await callGeminiSmart(key, prompt, {
    temperature: 0.2,
    jsonMode: true,
    timeoutMs: 24000,
  });
  if (!res.ok || !res.text) return null;

  const rawParsed = parseJsonSafe(res.text);
  const candidate = Array.isArray(rawParsed) ? rawParsed[0] : rawParsed;
  if (!candidate || typeof candidate !== 'object') return null;

  const parsed = candidate as Partial<AiSvoResult>;
  if (!Array.isArray(parsed.tokens) || parsed.tokens.length === 0) return null;

  return {
    sentence: parsed.sentence || cleanSentence,
    translation: parsed.translation || '',
    tokens: parsed.tokens.map((t) => ({
      text: String(t.text || '').trim(),
      role: normalizeRole(String(t.role || 'M')),
      note: String(t.note || '').trim(),
    })),
    grammarTip: parsed.grammarTip || '',
  };
}

export async function generateBuilderItemsWithAi(
  topic: string,
  apiKey: string
): Promise<NullableBuilderList> {
  const key = apiKey.trim();
  if (!key) return null;

  const prompt = `Tạo 3 bài tập ghép câu tiếng Anh thực tế, dễ hiểu về chủ điểm "${topic}".
CHỈ trả về mảng JSON hợp lệ gồm 3 phần tử theo cấu trúc:
[
  {
    "category": "${topic}",
    "promptVi": "Câu tiếng Việt gợi ý",
    "correctTokens": ["Cụm 1", "Cụm 2", "Cụm 3", "Cụm 4."],
    "explanation": "Giải thích ngắn gọn cấu trúc S-V-O bằng tiếng Việt"
  }
]
Lưu ý: Mỗi câu chia đúng 4 hoặc 5 cụm từ tự nhiên, cụm cuối có dấu chấm.`;

  const res = await callGeminiSmart(key, prompt, {
    temperature: 0.45,
    jsonMode: true,
    timeoutMs: 24000,
  });
  if (!res.ok || !res.text) return null;

  const arr = extractArray(parseJsonSafe(res.text));
  if (!arr || arr.length === 0) return null;

  const cleaned: SentenceBuilderItem[] = [];
  arr.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = rawItem as Partial<SentenceBuilderItem>;
    if (!Array.isArray(item.correctTokens) || item.correctTokens.length < 3) return;
    cleaned.push({
      id: `ai-sb-${Date.now()}-${idx}`,
      category: String(item.category || topic),
      promptVi: String(item.promptVi || '').trim(),
      correctTokens: item.correctTokens.map((t) => String(t).trim()).filter(Boolean),
      explanation: String(item.explanation || '').trim(),
    });
  });

  return cleaned.length > 0 ? cleaned : null;
}

export async function generateErrorSpottingWithAi(
  topic: string,
  apiKey: string
): Promise<NullableSpotList> {
  const key = apiKey.trim();
  if (!key) return null;

  const prompt = `Tạo 3 câu bài tập tìm và sửa lỗi sai ngữ pháp tiếng Anh về chủ điểm "${topic}".
CHỈ trả về mảng JSON hợp lệ gồm 3 phần tử theo cấu trúc:
[
  {
    "category": "${topic}",
    "segments": [
      { "id": "a", "text": "cụm 1" },
      { "id": "b", "text": "cụm 2" },
      { "id": "c", "text": "cụm 3" },
      { "id": "d", "text": "cụm 4." }
    ],
    "errorSegmentId": "c",
    "correction": "cách sửa đúng cho cụm sai",
    "correctionChoices": ["cách sửa đúng", "phương án nhiễu 1", "phương án nhiễu 2"],
    "explanation": "Giải thích ngắn gọn bằng tiếng Việt"
  }
]
Lưu ý: Chỉ có ĐÚNG 1 cụm bị sai ngữ pháp rõ ràng, và "correction" phải nằm trong mảng "correctionChoices".`;

  const res = await callGeminiSmart(key, prompt, {
    temperature: 0.45,
    jsonMode: true,
    timeoutMs: 24000,
  });
  if (!res.ok || !res.text) return null;

  const arr = extractArray(parseJsonSafe(res.text));
  if (!arr || arr.length === 0) return null;

  const cleaned: ErrorSpottingItem[] = [];
  arr.forEach((rawItem, idx) => {
    if (!rawItem || typeof rawItem !== 'object') return;
    const item = rawItem as Partial<ErrorSpottingItem>;
    if (!Array.isArray(item.segments) || item.segments.length < 3 || !item.correction) return;

    const correction = String(item.correction).trim();
    const choices = Array.isArray(item.correctionChoices)
      ? item.correctionChoices.map((c) => String(c).trim()).filter(Boolean)
      : [];
    const uniqueChoices = choices.includes(correction)
      ? choices
      : [correction, ...choices].slice(0, 3);

    cleaned.push({
      id: `ai-es-${Date.now()}-${idx}`,
      category: String(item.category || topic),
      segments: item.segments.map((s, sIdx) => ({
        id: String(s.id || String.fromCharCode(97 + sIdx)),
        text: String(s.text || '').trim(),
      })),
      errorSegmentId: String(item.errorSegmentId || 'c'),
      correction,
      correctionChoices: uniqueChoices,
      explanation: String(item.explanation || '').trim(),
    });
  });

  return cleaned.length > 0 ? cleaned : null;
}
