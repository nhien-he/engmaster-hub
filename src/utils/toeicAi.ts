import { callGeminiSmart } from './geminiClient';
import type {
  ToeicPart5Item,
  ToeicPart6Passage,
  ToeicPart7Passage,
} from '../data/toeicTypes';

function extractTextFromGeminiResult(res: unknown): string {
  if (typeof res === 'string') return res;
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (typeof obj.text === 'string' && obj.text.trim()) return obj.text;
    if (typeof obj.data === 'string' && obj.data.trim()) return obj.data;
    if (typeof obj.content === 'string' && obj.content.trim()) return obj.content;
    if (typeof obj.error === 'string' && obj.error.trim()) {
      throw new Error(obj.error);
    }
  }
  throw new Error('Không nhận được nội dung văn bản từ Gemini API.');
}

function extractJsonBlock(raw: string): string {
  const cleaned = raw.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) return fenceMatch[1].trim();
  const firstBracket = Math.min(
    ...['[', '{'].map((ch) => {
      const idx = cleaned.indexOf(ch);
      return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
    })
  );
  if (firstBracket !== Number.MAX_SAFE_INTEGER) {
    return cleaned.slice(firstBracket).trim();
  }
  return cleaned;
}

export async function generatePart5BatchWithAi(
  apiKey: string,
  focusTopic = 'Hỗn hợp chuẩn đề thi ETS (Từ loại, Chia thì, Liên từ, Giới từ, Từ vựng công sở)'
): Promise<ToeicPart5Item[]> {
  const prompt = `Bạn là chuyên gia ra đề TOEIC chuẩn ETS (mức 600–850+).
Hãy tạo đúng 5 câu hỏi TOEIC Part 5 (Incomplete Sentences) theo chủ điểm: "${focusTopic}".

Yêu cầu bắt buộc:
1. Câu hỏi tự nhiên, bối cảnh văn phòng/kinh doanh chuẩn ETS, có đúng 1 chỗ trống "____".
2. Đúng 4 đáp án A, B, C, D rõ ràng, có đáp án nhiễu thực tế.
3. Giải thích bằng tiếng Việt ngắn gọn, chỉ rõ vì sao chọn đáp án đúng và mẹo loại trừ đáp án sai.
4. Trả về DUY NHẤT một mảng JSON hợp lệ (không thêm chữ thừa ngoài JSON) theo cấu trúc:
[
  {
    "category": "Tên chuyên đề ngắn (VD: Từ loại, Chia thì, Liên từ, Từ vựng)",
    "question": "Câu tiếng Anh có ____",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctIndex": 0,
    "translationVi": "Dịch nghĩa tiếng Việt tự nhiên",
    "explanation": "Giải thích chi tiết + mẹo loại trừ",
    "keyVocab": [
      { "word": "từ vựng hay", "partOfSpeech": "n/v/adj/adv", "meaningVi": "nghĩa tiếng Việt" }
    ]
  }
]`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicPart5Item>[];

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('AI trả về định dạng Part 5 không hợp lệ.');
  }

  const stamp = Date.now();
  return parsed.slice(0, 5).map((item, idx) => ({
    id: `p5-ai-${stamp}-${idx}`,
    category: item.category || 'TOEIC Part 5',
    question: item.question || '',
    options:
      Array.isArray(item.options) && item.options.length === 4
        ? (item.options as [string, string, string, string])
        : ['Option A', 'Option B', 'Option C', 'Option D'],
    correctIndex:
      typeof item.correctIndex === 'number' && item.correctIndex >= 0 && item.correctIndex <= 3
        ? item.correctIndex
        : 0,
    translationVi: item.translationVi || '',
    explanation: item.explanation || '',
    keyVocab: Array.isArray(item.keyVocab) ? item.keyVocab : [],
    isAi: true,
  }));
}

export async function generatePart6PassageWithAi(
  apiKey: string,
  docType = 'Email'
): Promise<ToeicPart6Passage> {
  const prompt = `Bạn là chuyên gia ra đề TOEIC chuẩn ETS (mức 600–850+).
Hãy tạo 1 đoạn văn TOEIC Part 6 (Text Completion) dạng "${docType}" (Email / Memo / Notice / Article).

Yêu cầu bắt buộc:
1. Nội dung 120–160 từ tiếng Anh, có đúng 4 chỗ trống đánh dấu rõ là [1] ____, [2] ____, [3] ____, [4] ____.
2. Trong 4 câu hỏi, BẮT BUỘC có đúng 1 câu là dạng điền nguyên một câu vào mạch văn (đặt "isSentenceInsertion": true).
3. Trả về DUY NHẤT một object JSON hợp lệ (không thêm chữ thừa ngoài JSON) theo cấu trúc:
{
  "docType": "${docType}",
  "title": "Tiêu đề văn bản",
  "content": "Nội dung tiếng Anh có [1] ____, [2] ____, [3] ____, [4] ____",
  "translationVi": "Bản dịch tiếng Việt hoàn chỉnh của đoạn văn",
  "questions": [
    {
      "blankNumber": 1,
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Giải thích tiếng Việt + mẹo loại trừ",
      "isSentenceInsertion": false
    }
  ],
  "keyVocab": [
    { "word": "từ vựng hay", "partOfSpeech": "n/v/adj", "meaningVi": "nghĩa tiếng Việt" }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicPart6Passage>;

  if (!item.content || !Array.isArray(item.questions) || item.questions.length < 4) {
    throw new Error('AI trả về định dạng Part 6 chưa đủ 4 câu hỏi.');
  }

  const stamp = Date.now();
  return {
    id: `p6-ai-${stamp}`,
    docType: item.docType || docType,
    title: item.title || `TOEIC Part 6 — ${docType}`,
    content: item.content,
    translationVi: item.translationVi || '',
    questions: item.questions.slice(0, 4).map((q, idx) => ({
      id: `p6-ai-${stamp}-q${idx + 1}`,
      blankNumber: q.blankNumber || idx + 1,
      options:
        Array.isArray(q.options) && q.options.length === 4
          ? (q.options as [string, string, string, string])
          : ['A', 'B', 'C', 'D'],
      correctIndex:
        typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
          ? q.correctIndex
          : 0,
      explanation: q.explanation || '',
      isSentenceInsertion: Boolean(q.isSentenceInsertion),
    })),
    keyVocab: Array.isArray(item.keyVocab) ? item.keyVocab : [],
    isAi: true,
  };
}

export async function generatePart7PassageWithAi(
  apiKey: string,
  passageType: 'single' | 'double' = 'single',
  topic = 'Thông báo sự kiện / Email công việc / Đơn hàng'
): Promise<ToeicPart7Passage> {
  const isDouble = passageType === 'double';
  const prompt = `Bạn là chuyên gia ra đề TOEIC chuẩn ETS (mức 650–850+).
Hãy tạo 1 bài đọc hiểu TOEIC Part 7 dạng ${
    isDouble ? 'ĐOẠN KÉP (2 tài liệu liên kết nhau, ví dụ Email + Hóa đơn/Lịch trình)' : 'ĐOẠN ĐƠN (1 tài liệu như Email / Thông báo / Bài báo ngắn)'
  } theo chủ đề: "${topic}".

Yêu cầu bắt buộc:
1. Số lượng tài liệu trong mảng "documents": đúng ${isDouble ? '2' : '1'} tài liệu tiếng Anh tự nhiên, chuẩn phong cách ETS.
2. Số lượng câu hỏi trong mảng "questions": đúng ${isDouble ? '4' : '3'} câu hỏi đọc hiểu (bao gồm câu hỏi chi tiết, suy luận${
    isDouble ? ', và ít nhất 1 câu liên kết thông tin giữa 2 tài liệu' : ''
  }).
3. Mỗi câu hỏi BẮT BUỘC có "evidenceQuote": trích dẫn NGUYÊN VĂN 1 câu ngắn có thật trong "body" của tài liệu để app bôi vàng dẫn chứng.
4. Trả về DUY NHẤT một object JSON hợp lệ (không thêm chữ thừa ngoài JSON) theo cấu trúc:
{
  "passageType": "${passageType}",
  "topic": "Tên chủ đề ngắn",
  "documents": [
    { "label": "Document 1: Email", "title": "Tiêu đề", "body": "Nội dung đầy đủ tiếng Anh" }
  ],
  "translationVi": "Bản dịch tiếng Việt tóm tắt đầy đủ nội dung các tài liệu",
  "questions": [
    {
      "question": "Câu hỏi đọc hiểu tiếng Anh",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Giải thích chi tiết bằng tiếng Việt",
      "evidenceQuote": "Trích nguyên văn 1 câu từ body tài liệu"
    }
  ],
  "keyVocab": [
    { "word": "từ vựng hay", "partOfSpeech": "n/v/adj", "meaningVi": "nghĩa tiếng Việt" }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicPart7Passage>;

  if (
    !Array.isArray(item.documents) ||
    item.documents.length === 0 ||
    !Array.isArray(item.questions) ||
    item.questions.length === 0
  ) {
    throw new Error('AI trả về định dạng Part 7 không hợp lệ.');
  }

  const stamp = Date.now();
  return {
    id: `p7-ai-${stamp}`,
    passageType: item.passageType === 'double' || item.documents.length >= 2 ? 'double' : 'single',
    topic: item.topic || topic,
    documents: item.documents.map((doc, idx) => ({
      label: doc.label || `Document ${idx + 1}`,
      title: doc.title || `Tài liệu ${idx + 1}`,
      body: doc.body || '',
    })),
    translationVi: item.translationVi || '',
    questions: item.questions.map((q, idx) => ({
      id: `p7-ai-${stamp}-q${idx + 1}`,
      question: q.question || '',
      options:
        Array.isArray(q.options) && q.options.length === 4
          ? (q.options as [string, string, string, string])
          : ['A', 'B', 'C', 'D'],
      correctIndex:
        typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
          ? q.correctIndex
          : 0,
      explanation: q.explanation || '',
      evidenceQuote: q.evidenceQuote || '',
    })),
    keyVocab: Array.isArray(item.keyVocab) ? item.keyVocab : [],
    isAi: true,
  };
}
