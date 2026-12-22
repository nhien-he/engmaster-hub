import { callGeminiSmart } from './geminiClient';
import type {
  ToeicAiGradingResult,
  ToeicSpeakingPrompt,
  ToeicSpeakingTaskType,
  ToeicWritingPrompt,
  ToeicWritingTaskType,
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

function getWritingMaxScore(taskType: ToeicWritingTaskType): number {
  if (taskType === 'q1_5_sentence') return 3;
  if (taskType === 'q6_7_email') return 4;
  return 5;
}

function getSpeakingMaxScore(taskType: ToeicSpeakingTaskType): number {
  return taskType === 'q11_opinion' ? 5 : 3;
}

export async function gradeWritingWithAi(
  apiKey: string,
  promptItem: ToeicWritingPrompt,
  userResponse: string
): Promise<ToeicAiGradingResult> {
  const maxScore = getWritingMaxScore(promptItem.taskType);

  const rubricNote =
    promptItem.taskType === 'q1_5_sentence'
      ? `Thang điểm chuẩn ETS cho Q1–5 là 0–3:
- 3đ: Đúng ngữ pháp, dùng chính xác cả 2 từ gợi ý [${promptItem.requiredWords?.join(', ')}] và khớp bối cảnh tranh.
- 2đ: Có 1 lỗi nhỏ nhưng vẫn hiểu ý và dùng đủ 2 từ.
- 1đ: Lỗi ngữ pháp lớn hoặc thiếu 1 trong 2 từ gợi ý.
- 0đ: Lạc đề hoặc không thành câu.`
      : promptItem.taskType === 'q6_7_email'
      ? `Thang điểm chuẩn ETS cho Q6–7 là 0–4:
- Đánh giá mức độ hoàn thành đủ các yêu cầu trong đề, văn phong email công sở lịch sự, tính mạch lạc và độ chính xác ngữ pháp/từ vựng.`
      : `Thang điểm chuẩn ETS cho Q8 (Opinion Essay) là 0–5:
- Đánh giá lập trường rõ ràng, triển khai lý do + ví dụ thuyết phục, bố cục Mở–Thân–Kết, đa dạng cấu trúc câu và độ dài mục tiêu ~300 từ.`;

  const prompt = `Bạn là Giám khảo chấm thi TOEIC Writing chuẩn ETS.
Hãy chấm bài viết sau đây bằng tiếng Việt một cách công tâm, sát thực tế và dễ hiểu.

[ĐỀ BÀI]: ${promptItem.title}
[YÊU CẦU]: ${promptItem.instruction}
${promptItem.sceneDescription ? `[BỐI CẢNH TRANH]: ${promptItem.sceneDescription}` : ''}
${promptItem.requiredWords ? `[2 TỪ BẮT BUỘC]: ${promptItem.requiredWords.join(' / ')}` : ''}
${promptItem.sourceEmail ? `[EMAIL GỐC]:\n${promptItem.sourceEmail}` : ''}

[TIÊU CHÍ CHẤM]:
${rubricNote}

[BÀI LÀM CỦA THÍ SINH]:
"""
${userResponse}
"""

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "estimatedScore": 3,
  "maxScore": ${maxScore},
  "strengths": ["Điểm làm tốt 1", "Điểm làm tốt 2"],
  "errors": [
    {
      "original": "Đoạn sai trong bài thí sinh",
      "fix": "Cách sửa chuẩn tự nhiên",
      "reason": "Giải thích ngắn gọn bằng tiếng Việt"
    }
  ],
  "upgradedSample": "Bản viết lại nâng cấp đạt điểm tuyệt đối (${maxScore}/${maxScore}) bằng tiếng Anh",
  "overallComment": "Nhận xét tổng quan + 1 lời khuyên cụ thể để tăng điểm lần sau"
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicAiGradingResult>;

  return {
    estimatedScore:
      typeof parsed.estimatedScore === 'number'
        ? Math.min(maxScore, Math.max(0, parsed.estimatedScore))
        : 0,
    maxScore,
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    errors: Array.isArray(parsed.errors) ? parsed.errors : [],
    upgradedSample: parsed.upgradedSample || '',
    overallComment: parsed.overallComment || 'Đã hoàn tất chấm điểm theo tiêu chí ETS.',
  };
}

export async function generateWritingPromptWithAi(
  apiKey: string,
  taskType: ToeicWritingTaskType
): Promise<ToeicWritingPrompt> {
  const timeLimitSec =
    taskType === 'q1_5_sentence' ? 96 : taskType === 'q6_7_email' ? 600 : 1800;

  const taskDesc =
    taskType === 'q1_5_sentence'
      ? 'TOEIC Writing Q1–5 (viết 1 câu mô tả tranh kèm 2 từ gợi ý bắt buộc, có mô tả cảnh rõ ràng bằng tiếng Việt để người học hình dung).'
      : taskType === 'q6_7_email'
      ? 'TOEIC Writing Q6–7 (phản hồi 1 email công việc tiếng Anh, kèm đề bài tiếng Việt nêu rõ 3 yêu cầu cụ thể cần trả lời).'
      : 'TOEIC Writing Q8 (bài luận nêu quan điểm khoảng 300 từ về chủ đề công việc/xã hội chuẩn ETS).';

  const prompt = `Bạn là chuyên gia ra đề TOEIC Writing chuẩn ETS.
Hãy tạo 1 đề mới cho dạng: ${taskDesc}

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "title": "Tiêu đề ngắn tiếng Việt",
  "instruction": "Hướng dẫn yêu cầu làm bài rõ ràng",
  "requiredWords": ${taskType === 'q1_5_sentence' ? '["word1", "word2"]' : 'null'},
  "sceneDescription": ${taskType === 'q1_5_sentence' ? '"Mô tả chi tiết bối cảnh bức tranh bằng tiếng Việt"' : 'null'},
  "sourceEmail": ${taskType === 'q6_7_email' ? '"Nội dung email gốc bằng tiếng Anh (From/To/Subject/Body)"' : 'null'},
  "minWords": ${taskType === 'q6_7_email' ? 70 : taskType === 'q8_essay' ? 280 : 'null'}
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicWritingPrompt>;

  return {
    id: `w-ai-${Date.now()}`,
    taskType,
    title: item.title || 'Đề TOEIC Writing (AI)',
    instruction: item.instruction || '',
    timeLimitSec,
    requiredWords:
      taskType === 'q1_5_sentence' &&
      Array.isArray(item.requiredWords) &&
      item.requiredWords.length >= 2
        ? [String(item.requiredWords[0]), String(item.requiredWords[1])]
        : undefined,
    sceneDescription: item.sceneDescription || undefined,
    sourceEmail: item.sourceEmail || undefined,
    minWords: typeof item.minWords === 'number' ? item.minWords : undefined,
    isAi: true,
  };
}

export async function gradeSpeakingWithAi(
  apiKey: string,
  promptItem: ToeicSpeakingPrompt,
  spokenTranscript: string
): Promise<ToeicAiGradingResult> {
  const maxScore = getSpeakingMaxScore(promptItem.taskType);

  const prompt = `Bạn là Giám khảo chấm thi TOEIC Speaking chuẩn ETS.
Hãy chấm bản ghi lời nói (transcript) của thí sinh dưới đây.
Lưu ý: Vì đây là văn bản chuyển từ giọng nói (Speech-to-Text), hãy tập trung đánh giá độ đúng trọng tâm ETS, bố cục trả lời, ngữ pháp, từ vựng, độ tự nhiên và độ đầy đủ thông tin (không bắt bẻ lỗi viết hoa hay dấu câu nhỏ do nhận diện giọng nói).

[DẠNG BÀI]: ${promptItem.title} (Thang điểm ETS: 0–${maxScore})
[ĐỀ BÀI]: ${promptItem.promptText}
${promptItem.referenceInfo ? `[THÔNG TIN / BẢNG BIỂU THAM CHIẾU]:\n${promptItem.referenceInfo}` : ''}

[LỜI NÓI CỦA THÍ SINH]:
"""
${spokenTranscript}
"""

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "estimatedScore": 2,
  "maxScore": ${maxScore},
  "strengths": ["Điểm làm tốt 1", "Điểm làm tốt 2"],
  "errors": [
    {
      "original": "Cụm từ/câu diễn đạt chưa chuẩn hoặc thiếu ý",
      "fix": "Cách nói tự nhiên hơn",
      "reason": "Giải thích ngắn gọn bằng tiếng Việt"
    }
  ],
  "upgradedSample": "Bài nói mẫu hoàn chỉnh, tự nhiên đạt ${maxScore}/${maxScore} (phù hợp độ dài ${promptItem.responseSeconds} giây)",
  "overallComment": "Nhận xét tổng quan + mẹo luyện nói để cải thiện điểm"
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicAiGradingResult>;

  return {
    estimatedScore:
      typeof parsed.estimatedScore === 'number'
        ? Math.min(maxScore, Math.max(0, parsed.estimatedScore))
        : 0,
    maxScore,
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    errors: Array.isArray(parsed.errors) ? parsed.errors : [],
    upgradedSample: parsed.upgradedSample || '',
    overallComment: parsed.overallComment || 'Đã hoàn tất chấm điểm bài nói.',
  };
}

export async function generateSpeakingPromptWithAi(
  apiKey: string,
  taskType: ToeicSpeakingTaskType
): Promise<ToeicSpeakingPrompt> {
  const timingMap: Record<ToeicSpeakingTaskType, { prep: number; resp: number; desc: string }> = {
    q1_2_read_aloud: {
      prep: 45,
      resp: 45,
      desc: 'Q1–2 Đọc to đoạn thông báo ngắn bằng tiếng Anh (~65–80 từ, có số/danh từ riêng/liệt kê để luyện ngữ điệu).',
    },
    q3_4_describe_picture: {
      prep: 45,
      resp: 30,
      desc: 'Q3–4 Mô tả tranh (referenceInfo mô tả chi tiết bối cảnh tranh bằng tiếng Việt gồm tiền cảnh, trung tâm, hậu cảnh).',
    },
    q5_7_respond_questions: {
      prep: 3,
      resp: 30,
      desc: 'Q5–7 Trả lời câu hỏi nhanh tiếng Anh về thói quen sinh hoạt/công việc/mua sắm (dạng câu 7 cần nêu lý do ngắn).',
    },
    q8_10_info_table: {
      prep: 45,
      resp: 30,
      desc: 'Q8–10 Trả lời theo bảng lịch trình (referenceInfo là bảng lịch sự kiện tiếng Anh có 1 mục bị hủy hoặc đổi phòng; promptText là câu hỏi của người gọi).',
    },
    q11_opinion: {
      prep: 45,
      resp: 60,
      desc: 'Q11 Trình bày quan điểm 60 giây bằng tiếng Anh về một vấn đề công việc hoặc giáo dục chuẩn ETS.',
    },
  };

  const cfg = timingMap[taskType];

  const prompt = `Bạn là chuyên gia ra đề TOEIC Speaking chuẩn ETS.
Hãy tạo 1 đề mới cho dạng: ${cfg.desc}

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "title": "Tiêu đề ngắn tiếng Việt",
  "promptText": "Đề bài / Đoạn văn cần đọc / Câu hỏi tiếng Anh",
  "referenceInfo": ${
    taskType === 'q3_4_describe_picture' || taskType === 'q8_10_info_table'
      ? '"Nội dung mô tả tranh hoặc bảng lịch trình"'
      : 'null'
  },
  "sampleAnswer": "Bài trả lời mẫu đạt điểm cao bằng tiếng Anh (hoặc hướng dẫn ngắt nghỉ nếu là Q1–2)"
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ToeicSpeakingPrompt>;

  return {
    id: `s-ai-${Date.now()}`,
    taskType,
    title: item.title || 'Đề TOEIC Speaking (AI)',
    prepSeconds: cfg.prep,
    responseSeconds: cfg.resp,
    promptText: item.promptText || '',
    referenceInfo: item.referenceInfo || undefined,
    sampleAnswer: item.sampleAnswer || undefined,
    isAi: true,
  };
}
