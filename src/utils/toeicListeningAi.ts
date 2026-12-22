import { callGeminiSmart } from './geminiClient';
import type { ToeicPart2Item, ToeicPart34Set } from '../data/toeicTypes';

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

export async function generatePart2BatchWithAi(
  apiKey: string,
  focusTopic = 'Hỗn hợp chuẩn ETS (Wh-question, Yes/No, Câu trả lời gián tiếp, Bẫy đồng âm)'
): Promise<ToeicPart2Item[]> {
  const prompt = `Bạn là chuyên gia ra đề TOEIC Listening chuẩn ETS (mức 600–850+).
Hãy tạo đúng 5 câu hỏi TOEIC Part 2 (Question–Response) theo trọng tâm: "${focusTopic}".

Yêu cầu bắt buộc:
1. Mỗi câu có 1 câu hỏi/phát ngôn ngắn tự nhiên ("promptAudioText") và đúng 3 đáp án ngắn A, B, C ("options").
2. Có ít nhất 2 câu chứa bẫy từ đồng âm hoặc câu trả lời gián tiếp chuẩn ETS.
3. "translationVi" dịch đủ câu hỏi + A/B/C; "explanation" giải thích ngắn gọn lý do chọn và chỉ rõ bẫy của các đáp án nhiễu.
4. Trả về DUY NHẤT mảng JSON hợp lệ (không thêm chữ thừa ngoài JSON):
[
  {
    "promptAudioText": "Câu hỏi tiếng Anh ngắn",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C"],
    "correctIndex": 0,
    "translationVi": "Hỏi: ...\\n(A) ...\\n(B) ...\\n(C) ...",
    "explanation": "Giải thích tiếng Việt + mẹo tránh bẫy"
  }
]`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicPart2Item>[];

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('AI trả về định dạng Part 2 không hợp lệ.');
  }

  const stamp = Date.now();
  return parsed.slice(0, 5).map((item, idx) => ({
    id: `p2-ai-${stamp}-${idx}`,
    promptAudioText: item.promptAudioText || '',
    options:
      Array.isArray(item.options) && item.options.length === 3
        ? (item.options as [string, string, string])
        : ['Option A', 'Option B', 'Option C'],
    correctIndex:
      typeof item.correctIndex === 'number' && item.correctIndex >= 0 && item.correctIndex <= 2
        ? item.correctIndex
        : 0,
    translationVi: item.translationVi || '',
    explanation: item.explanation || '',
    isAi: true,
  }));
}

export async function generatePart34SetWithAi(
  apiKey: string,
  part: 3 | 4,
  topic = 'Văn phòng, Đặt lịch, Giao hàng hoặc Thông báo sự kiện'
): Promise<ToeicPart34Set> {
  const isPart3 = part === 3;
  const prompt = `Bạn là chuyên gia ra đề TOEIC Listening chuẩn ETS (mức 650–850+).
Hãy tạo 1 bài nghe TOEIC ${
    isPart3
      ? 'Part 3 (Hội thoại ngắn 2 người: Man và Woman, 5–6 lượt thoại luân phiên)'
      : 'Part 4 (Bài nói ngắn 1 người: Speaker — thông báo/tin nhắn thoại/hướng dẫn, 4–5 câu)'
  } theo chủ đề: "${topic}".

Yêu cầu bắt buộc:
1. "transcript" là mảng các câu thoại tiếng Anh tự nhiên. Với Part 3 chỉ dùng speaker "Man" hoặc "Woman"; với Part 4 chỉ dùng "Speaker".
2. "questions" gồm ĐÚNG 3 câu hỏi trắc nghiệm 4 đáp án A, B, C, D (có paraphrase chuẩn ETS).
3. Trả về DUY NHẤT một object JSON hợp lệ (không thêm chữ thừa ngoài JSON):
{
  "part": ${part},
  "topic": "Tên chủ đề ngắn tiếng Anh",
  "transcript": [
    { "speaker": "${isPart3 ? 'Woman' : 'Speaker'}", "text": "Lời thoại tiếng Anh" }
  ],
  "translationVi": "Bản dịch tiếng Việt đầy đủ của bài nghe",
  "questions": [
    {
      "question": "Câu hỏi tiếng Anh",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "Giải thích tiếng Việt chỉ rõ câu thoại chứa đáp án"
    }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicPart34Set>;

  if (
    !Array.isArray(item.transcript) ||
    item.transcript.length === 0 ||
    !Array.isArray(item.questions) ||
    item.questions.length < 3
  ) {
    throw new Error(`AI trả về định dạng Part ${part} chưa hợp lệ.`);
  }

  const stamp = Date.now();
  return {
    id: `p${part}-ai-${stamp}`,
    part,
    topic: item.topic || `TOEIC Part ${part} — ${topic}`,
    transcript: item.transcript.map((line) => ({
      speaker:
        part === 4
          ? 'Speaker'
          : line.speaker === 'Man' || line.speaker === 'Woman'
          ? line.speaker
          : 'Man',
      text: line.text || '',
    })),
    translationVi: item.translationVi || '',
    questions: item.questions.slice(0, 3).map((q, idx) => ({
      id: `p${part}-ai-${stamp}-q${idx + 1}`,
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
    })),
    isAi: true,
  };
}
