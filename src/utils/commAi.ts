import { callGeminiSmart } from './geminiClient';
import type {
  CommLevel,
  RoleplayMessage,
  RoleplayScenario,
  RoleplaySuggestion,
  ShadowingPack,
  ShadowingPhrase,
  TopicVocabWord,
  VocabTopicPack,
} from '../data/commData';

function extractTextFromGeminiResult(res: unknown): string {
  if (typeof res === 'string') return res;
  if (res && typeof res === 'object') {
    const obj = res as Record<string, unknown>;
    if (obj.ok === false) {
      throw new Error(
        typeof obj.errorMessage === 'string' && obj.errorMessage.trim()
          ? obj.errorMessage
          : 'Không thể kết nối Gemini API.'
      );
    }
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

const LEVEL_RULES: Record<CommLevel, string> = {
  A0: 'Người học mới bắt đầu TỪ SỐ 0 (mất gốc). Chỉ dùng câu cực ngắn 4–8 từ, từ vựng siêu thông dụng, thân thiện, động viên mạnh.',
  A1: 'Trình độ Cơ bản A1. Dùng 1–2 câu ngắn rõ ràng, từ vựng đời sống hằng ngày, câu hỏi đóng hoặc gợi mở đơn giản.',
  A2: 'Trình độ Phản xạ A2. Dùng 2 câu tự nhiên, văn phong giao tiếp đời thực/công sở, khuyến khích người học trả lời kèm lý do ngắn.',
  B1: 'Trình độ Tự tin B1. Hội thoại tự nhiên ở môi trường học tập/làm việc, đặt câu hỏi đào sâu vừa phải.',
  B2: 'Trình độ Thành thạo B2. Giao tiếp công sở nâng cao, tranh luận & đàm phán khéo léo, dùng collocations tự nhiên và câu hỏi thử thách nhẹ.',
  C1: 'Trình độ Chuyên sâu C1. Ngôn ngữ tinh tế gần bản xứ (idioms, hedging, sắc thái ngoại giao), hỏi phản biện sắc sảo nhưng chuyên nghiệp.',
};

export interface RoleplayTurnResponse {
  aiReplyEn: string;
  aiReplyVi: string;
  gentleFeedback: string;
  upgradedSentence: string;
  nextSuggestions: RoleplaySuggestion[];
}

export async function generateNewVocabTopicWithAi(
  apiKey: string,
  topicName: string
): Promise<VocabTopicPack> {
  const prompt = `Bạn là giáo viên tiếng Anh cho người Việt mới bắt đầu.
Hãy tạo 1 chủ đề từ vựng thực tế tên "${topicName}" gồm ĐÚNG 8 từ vựng thông dụng, dễ nhớ nhất.

Trả về DUY NHẤT 1 object JSON hợp lệ:
{
  "title": "Tên chủ đề tiếng Việt kèm tiếng Anh ngắn trong ngoặc",
  "description": "Mô tả 1 câu ngắn gọn chủ đề này dùng khi nào",
  "words": [
    {
      "word": "từ tiếng Anh",
      "ipa": "/phiên âm IPA/",
      "partOfSpeech": "noun | verb | adjective | phrase",
      "meaningVi": "nghĩa tiếng Việt ngắn gọn",
      "exampleEn": "1 câu ví dụ tiếng Anh ngắn dễ hiểu",
      "exampleVi": "dịch câu ví dụ sang tiếng Việt"
    }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<VocabTopicPack>;

  if (!Array.isArray(parsed.words) || parsed.words.length === 0) {
    throw new Error('Không tạo được danh sách từ vựng hợp lệ.');
  }

  const stamp = Date.now();
  return {
    id: `vt-custom-${stamp}`,
    title: parsed.title || topicName,
    description: parsed.description || `Từ vựng thông dụng chủ đề ${topicName}.`,
    words: parsed.words.slice(0, 10).map((w, idx) => ({
      id: `vt-custom-${stamp}-w${idx + 1}`,
      word: w.word || '',
      ipa: w.ipa || '',
      partOfSpeech: w.partOfSpeech || 'noun',
      meaningVi: w.meaningVi || '',
      exampleEn: w.exampleEn || '',
      exampleVi: w.exampleVi || '',
    })),
    isCustom: true,
  };
}

export async function generateMoreTopicVocabWithAi(
  apiKey: string,
  topicTitle: string,
  existingWords: string[]
): Promise<TopicVocabWord[]> {
  const avoidList = existingWords.slice(-30).join(', ');
  const prompt = `Bạn là giáo viên tiếng Anh cho người Việt.
Hãy tạo thêm ĐÚNG 6 từ vựng mới, thiết thực thuộc chủ đề "${topicTitle}".
KHÔNG lặp lại các từ đã có sau: ${avoidList || '(chưa có)'}.

Trả về DUY NHẤT 1 mảng JSON hợp lệ gồm 6 phần tử:
[
  {
    "word": "từ tiếng Anh mới",
    "ipa": "/phiên âm IPA/",
    "partOfSpeech": "noun | verb | adjective | phrase",
    "meaningVi": "nghĩa tiếng Việt ngắn gọn",
    "exampleEn": "1 câu ví dụ tiếng Anh ngắn dễ hiểu",
    "exampleVi": "dịch câu ví dụ sang tiếng Việt"
  }
]`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<TopicVocabWord>[];

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Không tạo thêm được từ mới hợp lệ.');
  }

  const existingSet = new Set(existingWords.map((w) => w.trim().toLowerCase()));
  const stamp = Date.now();
  return parsed
    .filter((w) => w.word && !existingSet.has(w.word.trim().toLowerCase()))
    .slice(0, 8)
    .map((w, idx) => ({
      id: `vt-add-${stamp}-${idx + 1}`,
      word: w.word!.trim(),
      ipa: w.ipa || '',
      partOfSpeech: w.partOfSpeech || 'noun',
      meaningVi: w.meaningVi || '',
      exampleEn: w.exampleEn || '',
      exampleVi: w.exampleVi || '',
    }));
}

export async function generateMoreShadowingPhrasesWithAi(
  apiKey: string,
  level: CommLevel,
  packTitle: string,
  existingSentences: string[]
): Promise<ShadowingPhrase[]> {
  const avoidList = existingSentences.slice(-12).join(' | ');
  const prompt = `Bạn là giáo viên luyện nói tiếng Anh cho người Việt.
Hãy tạo thêm ĐÚNG 4 câu giao tiếp thực tế mới thuộc chủ đề "${packTitle}" ở trình độ ${level}.
Quy tắc trình độ: ${LEVEL_RULES[level]}
KHÔNG trùng ý hoặc trùng câu với các câu đã có: ${avoidList || '(chưa có)'}.

Trả về DUY NHẤT 1 mảng JSON hợp lệ gồm 4 phần tử:
[
  {
    "en": "Câu tiếng Anh tự nhiên đúng trình độ ${level}",
    "vi": "Dịch tiếng Việt tự nhiên",
    "ipaHint": "/phiên âm IPA/",
    "pronunciationTip": "Mẹo phát âm/ngắt nghỉ 1 câu dễ hiểu cho người Việt",
    "keyChunk": { "phrase": "cụm từ hay", "meaningVi": "nghĩa tiếng Việt" }
  }
]`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<ShadowingPhrase>[];

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Không tạo thêm được câu mới hợp lệ.');
  }

  const stamp = Date.now();
  return parsed.slice(0, 5).map((p, idx) => ({
    id: `sh-add-${stamp}-${idx + 1}`,
    en: p.en || '',
    vi: p.vi || '',
    ipaHint: p.ipaHint || '',
    pronunciationTip: p.pronunciationTip || '',
    keyChunk: p.keyChunk,
  }));
}

export async function sendRoleplayTurnWithAi(
  apiKey: string,
  scenario: RoleplayScenario,
  history: RoleplayMessage[],
  userText: string,
  level: CommLevel
): Promise<RoleplayTurnResponse> {
  const recentTurns = history
    .slice(-6)
    .map((m) => `${m.sender === 'ai' ? 'AI' : 'User'}: ${m.textEn}`)
    .join('\n');

  const prompt = `Bạn là giáo viên giao tiếp tiếng Anh cực kỳ kiên nhẫn và đang đóng vai: "${scenario.aiRole}" trong tình huống "${scenario.title}".
Trình độ người học: ${level} — ${LEVEL_RULES[level]}

Lịch sử hội thoại gần nhất:
${recentTurns}
User vừa nói/nhắn: "${userText}"

Nhiệm vụ của bạn:
1. Nếu User nói tiếng Anh chưa chuẩn hoặc có chêm tiếng Việt vì bí từ, vẫn hiểu ý, KHÔNG chê bai; chỉ khen nhẹ và hướng dẫn cách nói tự nhiên hơn đúng tầm ${level} trong "gentleFeedback" và "upgradedSentence".
2. Tiếp tục nhập vai đáp lại bằng tiếng Anh ("aiReplyEn") khớp đúng trình độ ${level} và kết thúc bằng 1 câu hỏi phù hợp để kéo dài mạch hội thoại.
3. Kèm bản dịch tiếng Việt tự nhiên ("aiReplyVi").
4. BẮT BUỘC tạo đúng 3 gợi ý câu trả lời tiếp theo ("nextSuggestions") phù hợp trình độ ${level} kèm dịch tiếng Việt.

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ thừa ngoài JSON):
{
  "aiReplyEn": "Câu phản hồi tiếng Anh của nhân vật",
  "aiReplyVi": "Dịch nghĩa tiếng Việt tự nhiên",
  "gentleFeedback": "Nhận xét ngắn gọn 1–2 câu bằng tiếng Việt (khen điểm tốt + 1 chỉnh sửa nhỏ/nâng cấp từ vựng nếu cần)",
  "upgradedSentence": "Cách nói tiếng Anh tự nhiên/đắt giá hơn cho câu User vừa nhập (để chuỗi rỗng nếu câu User đã rất chuẩn)",
  "nextSuggestions": [
    { "en": "Gợi ý đáp lại 1", "vi": "Nghĩa tiếng Việt 1" },
    { "en": "Gợi ý đáp lại 2", "vi": "Nghĩa tiếng Việt 2" },
    { "en": "Gợi ý đáp lại 3", "vi": "Nghĩa tiếng Việt 3" }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const parsed = JSON.parse(extractJsonBlock(rawText)) as Partial<RoleplayTurnResponse>;

  return {
    aiReplyEn: parsed.aiReplyEn || 'That sounds great! Could you tell me a little more?',
    aiReplyVi: parsed.aiReplyVi || 'Nghe tuyệt đấy! Bạn kể thêm một chút được không?',
    gentleFeedback: parsed.gentleFeedback || 'Bạn diễn đạt rõ ý rồi, cứ giữ đà này nhé!',
    upgradedSentence: parsed.upgradedSentence || '',
    nextSuggestions:
      Array.isArray(parsed.nextSuggestions) && parsed.nextSuggestions.length > 0
        ? parsed.nextSuggestions.slice(0, 3)
        : [
            { en: 'Yes, sure!', vi: 'Vâng, chắc chắn rồi!' },
            { en: 'Can you say that again slowly?', vi: 'Bạn nói chậm lại chút được không?' },
          ],
  };
}

export async function generateShadowingPackWithAi(
  apiKey: string,
  level: CommLevel,
  topic: string
): Promise<ShadowingPack> {
  const prompt = `Bạn là giáo viên luyện nói tiếng Anh cho người Việt.
Hãy tạo 1 bài tập giao tiếp gồm ĐÚNG 4 câu thực tế về chủ đề "${topic}" cho trình độ ${level}.
Quy tắc trình độ: ${LEVEL_RULES[level]}

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "title": "Tiêu đề ngắn tiếng Việt",
  "situation": "Mô tả 1 câu bối cảnh áp dụng",
  "phrases": [
    {
      "en": "Câu tiếng Anh tự nhiên đúng trình độ ${level}",
      "vi": "Dịch tiếng Việt tự nhiên",
      "ipaHint": "/phiên âm IPA/",
      "pronunciationTip": "Mẹo phát âm/nhấn trọng âm/ngắt nghỉ 1 câu dễ hiểu cho người Việt",
      "keyChunk": { "phrase": "cụm từ đắt giá", "meaningVi": "nghĩa tiếng Việt" }
    }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<ShadowingPack>;

  if (!Array.isArray(item.phrases) || item.phrases.length === 0) {
    throw new Error('Không tạo được danh sách câu giao tiếp hợp lệ.');
  }

  const stamp = Date.now();
  return {
    id: `sh-custom-${stamp}`,
    level,
    title: item.title || topic,
    situation: item.situation || `Luyện nói thực tế chủ đề ${topic}.`,
    phrases: item.phrases.slice(0, 5).map((p, idx) => ({
      id: `sh-custom-${stamp}-p${idx + 1}`,
      en: p.en || '',
      vi: p.vi || '',
      ipaHint: p.ipaHint || '',
      pronunciationTip: p.pronunciationTip || '',
      keyChunk: p.keyChunk,
    })),
    isAi: true,
  };
}

export async function generateRoleplayScenarioWithAi(
  apiKey: string,
  level: CommLevel,
  topic: string
): Promise<RoleplayScenario> {
  const prompt = `Bạn là giáo viên giao tiếp tiếng Anh.
Hãy tạo 1 tình huống nhập vai hội thoại cho trình độ ${level} về chủ đề: "${topic}".
Quy tắc trình độ: ${LEVEL_RULES[level]}

Trả về DUY NHẤT 1 object JSON hợp lệ (không thêm chữ ngoài JSON):
{
  "title": "Tên tình huống ngắn tiếng Việt",
  "aiRole": "Tên + Vai trò của người đối thoại (VD: Emma — Lễ tân khách sạn)",
  "userGoalVi": "Mục tiêu 1 câu rõ ràng người học cần làm trong hội thoại",
  "openingEn": "Câu mở lời tiếng Anh (khớp trình độ ${level})",
  "openingVi": "Dịch tiếng Việt của câu mở lời",
  "starterSuggestions": [
    { "en": "Gợi ý trả lời 1", "vi": "Nghĩa tiếng Việt 1" },
    { "en": "Gợi ý trả lời 2", "vi": "Nghĩa tiếng Việt 2" },
    { "en": "Gợi ý trả lời 3", "vi": "Nghĩa tiếng Việt 3" }
  ]
}`;

  const res = await callGeminiSmart(apiKey, prompt, { jsonMode: true });
  const rawText = extractTextFromGeminiResult(res);
  const item = JSON.parse(extractJsonBlock(rawText)) as Partial<RoleplayScenario>;

  return {
    id: `rp-custom-${Date.now()}`,
    level,
    title: item.title || topic,
    aiRole: item.aiRole || 'Bạn đồng hành',
    userGoalVi: item.userGoalVi || `Thực hành trò chuyện về ${topic}.`,
    openingEn: item.openingEn || 'Hi! How can I help you today?',
    openingVi: item.openingVi || 'Chào bạn! Hôm nay mình có thể giúp gì cho bạn?',
    starterSuggestions:
      Array.isArray(item.starterSuggestions) && item.starterSuggestions.length > 0
        ? item.starterSuggestions.slice(0, 3)
        : [{ en: 'Hi! Nice to meet you.', vi: 'Chào bạn! Rất vui được gặp bạn.' }],
    isAi: true,
  };
}
