export type ToeicSkill = 'reading' | 'listening' | 'writing' | 'speaking';
export type ToeicMode = 'practice' | 'exam';

export interface ToeicKeyVocab {
  word: string;
  partOfSpeech: string;
  meaningVi: string;
}

/** ================= READING (100 câu | 75 phút | 495 điểm) ================= */
export interface ToeicPart5Item {
  id: string;
  category: string; // VD: "Từ loại (Word Forms)", "Chia thì", "Liên từ", "Từ vựng"
  question: string; // Câu có chỗ trống ____
  options: [string, string, string, string];
  correctIndex: number;
  translationVi: string;
  explanation: string; // Giải thích đáp án đúng + mẹo loại trừ đáp án nhiễu
  keyVocab?: ToeicKeyVocab[];
  isAi?: boolean;
}

export interface ToeicPart6Question {
  id: string;
  blankNumber: number; // 1, 2, 3, 4 (tương ứng [1], [2], [3], [4] trong đoạn)
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  isSentenceInsertion?: boolean; // Dạng chọn nguyên 1 câu điền vào mạch văn
}

export interface ToeicPart6Passage {
  id: string;
  docType: string; // Email, Memo, Notice, Article, Letter
  title: string;
  content: string; // Chứa [1], [2], [3], [4]
  translationVi: string;
  questions: ToeicPart6Question[];
  keyVocab?: ToeicKeyVocab[];
  isAi?: boolean;
}

export interface ToeicPart7Question {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  evidenceQuote?: string; // Câu dẫn chứng trong bài đọc
}

export interface ToeicPart7Document {
  label: string; // VD: "Email 1", "Notice", "Invoice"
  title: string;
  body: string;
}

export interface ToeicPart7Passage {
  id: string;
  passageType: 'single' | 'double' | 'triple';
  topic: string;
  documents: ToeicPart7Document[];
  translationVi: string;
  questions: ToeicPart7Question[];
  keyVocab?: ToeicKeyVocab[];
  isAi?: boolean;
}

/** ================= LISTENING (100 câu | ~45 phút | 495 điểm) ================= */
export interface ToeicPart2Item {
  id: string;
  promptAudioText: string; // Câu hỏi/phát ngôn đọc bằng TTS
  options: [string, string, string]; // A, B, C (ẩn chữ khi đang nghe)
  correctIndex: number;
  translationVi: string;
  explanation: string;
  isAi?: boolean;
}

export interface ToeicDialogueLine {
  speaker: 'Man' | 'Woman' | 'Speaker';
  text: string;
}

export interface ToeicPart34Set {
  id: string;
  part: 3 | 4;
  topic: string;
  transcript: ToeicDialogueLine[];
  translationVi: string;
  questions: {
    id: string;
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }[];
  isAi?: boolean;
}

/** ================= WRITING (8 câu | 60 phút | 200 điểm) ================= */
export type ToeicWritingTaskType = 'q1_5_sentence' | 'q6_7_email' | 'q8_essay';

export interface ToeicWritingPrompt {
  id: string;
  taskType: ToeicWritingTaskType;
  title: string;
  instruction: string;
  timeLimitSec: number; // Q1-5: 480s (cả 5 câu) hoặc 90s/câu; Q6-7: 600s; Q8: 1800s
  requiredWords?: [string, string]; // Cho Q1-5
  sceneDescription?: string; // Mô tả bối cảnh ảnh cho Q1-5
  sourceEmail?: string; // Cho Q6-7
  minWords?: number;
  isAi?: boolean;
}

export interface ToeicAiGradingResult {
  estimatedScore: number; // Thang 0–200 hoặc 0–5 tùy câu
  maxScore: number;
  strengths: string[];
  errors: { original: string; fix: string; reason: string }[];
  upgradedSample: string;
  overallComment: string;
}

/** ================= SPEAKING (11 câu | ~20 phút | 200 điểm) ================= */
export type ToeicSpeakingTaskType =
  | 'q1_2_read_aloud'
  | 'q3_4_describe_picture'
  | 'q5_7_respond_questions'
  | 'q8_10_info_table'
  | 'q11_opinion';

export interface ToeicSpeakingPrompt {
  id: string;
  taskType: ToeicSpeakingTaskType;
  title: string;
  prepSeconds: number;
  responseSeconds: number;
  promptText: string;
  referenceInfo?: string; // Bảng lịch trình cho Q8-10 hoặc mô tả cảnh cho Q3-4
  sampleAnswer?: string;
  isAi?: boolean;
}

/** ================= LƯU TRỮ LOCALSTORAGE ================= */
export interface ToeicSavedState {
  activeSkill: ToeicSkill;
  part5AiItems: ToeicPart5Item[];
  part6AiPassages: ToeicPart6Passage[];
  part7AiPassages: ToeicPart7Passage[];
  part2AiItems: ToeicPart2Item[];
  part34AiSets: ToeicPart34Set[];
  answers: Record<string, number>; // questionId -> optionIndex
  completedCount: number;
  correctCount: number;
}

export const TOEIC_STORAGE_KEY = 'engmaster_toeic_state_v1';

export const TOEIC_SKILL_BLUEPRINT: Record<
  ToeicSkill,
  {
    label: string;
    badge: string;
    totalTime: string;
    maxScore: number;
    parts: { code: string; name: string; count: string }[];
  }
> = {
  reading: {
    label: 'Reading',
    badge: 'L&R • 495đ',
    totalTime: '75 phút',
    maxScore: 495,
    parts: [
      { code: 'Part 5', name: 'Hoàn thành câu', count: '30 câu' },
      { code: 'Part 6', name: 'Hoàn thành đoạn văn', count: '16 câu (4 đoạn)' },
      { code: 'Part 7', name: 'Đọc hiểu đơn / kép / ba', count: '54 câu' },
    ],
  },
  listening: {
    label: 'Listening',
    badge: 'L&R • 495đ',
    totalTime: '~45 phút',
    maxScore: 495,
    parts: [
      { code: 'Part 1', name: 'Mô tả tranh', count: '6 câu' },
      { code: 'Part 2', name: 'Hỏi – Đáp', count: '25 câu' },
      { code: 'Part 3', name: 'Hội thoại ngắn', count: '39 câu (13 đoạn)' },
      { code: 'Part 4', name: 'Bài nói ngắn', count: '30 câu (10 bài)' },
    ],
  },
  writing: {
    label: 'Writing',
    badge: 'S&W • 200đ',
    totalTime: '60 phút',
    maxScore: 200,
    parts: [
      { code: 'Q1–5', name: 'Viết câu theo tranh & 2 từ gợi ý', count: '8 phút' },
      { code: 'Q6–7', name: 'Phản hồi Email công việc', count: '10 phút / câu' },
      { code: 'Q8', name: 'Bài luận quan điểm (~300 từ)', count: '30 phút' },
    ],
  },
  speaking: {
    label: 'Speaking',
    badge: 'S&W • 200đ',
    totalTime: '~20 phút',
    maxScore: 200,
    parts: [
      { code: 'Q1–2', name: 'Đọc to đoạn văn', count: '45s cb / 45s nói' },
      { code: 'Q3–4', name: 'Mô tả tranh', count: '45s cb / 30s nói' },
      { code: 'Q5–7', name: 'Trả lời câu hỏi nhanh', count: '3s cb / 15–30s nói' },
      { code: 'Q8–10', name: 'Trả lời theo bảng thông tin', count: '45s đọc / 15–30s nói' },
      { code: 'Q11', name: 'Trình bày quan điểm', count: '45s cb / 60s nói' },
    ],
  },
};
