export type SvoRole = 'S' | 'V' | 'O' | 'M' | 'C';
export type GrammarStageId = 1 | 2 | 3 | 4 | 5;

export interface SvoToken {
  text: string;
  role: SvoRole;
  note: string;
}

export interface LessonKeyVocab {
  word: string;
  partOfSpeech: string;
  meaningVi: string;
}

export interface LessonMiniQuiz {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonFormulaDetails {
  affirmative: string;
  negative: string;
  question: string;
}

export interface LessonMemoryTrick {
  title: string;
  rule: string;
  example: string;
}

export interface GrammarStageMeta {
  id: GrammarStageId;
  title: string;
  subtitle: string;
}

export interface GrammarLesson {
  id: string;
  stage: GrammarStageId;
  title: string;
  level: 'Nền tảng' | 'Trung cấp' | 'Nâng cao';
  summary: string;
  formula: string;
  formulaDetails?: LessonFormulaDetails;
  memoryTrick?: LessonMemoryTrick;
  signalWords?: string[];
  usageTip: string;
  keyVocab: LessonKeyVocab[];
  svoBreakdown: {
    sentence: string;
    translation: string;
    tokens: SvoToken[];
  };
  miniQuiz: LessonMiniQuiz[];
}

export interface SentenceBuilderItem {
  id: string;
  category: string;
  promptVi: string;
  correctTokens: string[];
  explanation: string;
}

export interface ErrorSpottingItem {
  id: string;
  category: string;
  segments: { id: string; text: string }[];
  errorSegmentId: string;
  correction: string;
  correctionChoices: string[];
  explanation: string;
}

export const GRAMMAR_STAGES: GrammarStageMeta[] = [
  { id: 1, title: 'Chặng 1: Khung câu & 4 thì Hiện tại', subtitle: 'S-V-O + Đơn, Tiếp diễn, Hoàn thành, HTHT Tiếp diễn' },
  { id: 2, title: 'Chặng 2: 4 thì Quá khứ', subtitle: 'Kể chuyện đã qua mạch lạc, không nhầm đuôi -ed' },
  { id: 3, title: 'Chặng 3: 4 thì Tương lai', subtitle: 'Dự định, kế hoạch và mốc thời gian tương lai' },
  { id: 4, title: 'Chặng 4: Từ loại, Mạo từ & Hòa hợp', subtitle: 'Mẹo Uể Oải chọn a/an, danh–tính–trạng & chia V' },
  { id: 5, title: 'Chặng 5: Động từ nâng cao & Câu phức', subtitle: 'Bị động, V-ing/To-V, quan hệ, điều kiện & so sánh' },
];

export const SVO_ROLE_META: Record<
  SvoRole,
  { label: string; shortLabel: string; badgeClass: string; chipClass: string }
> = {
  S: {
    label: 'S (Chủ ngữ)',
    shortLabel: 'S',
    badgeClass:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300 border-sky-300 dark:border-sky-700',
    chipClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/50',
  },
  V: {
    label: 'V (Động từ chính)',
    shortLabel: 'V',
    badgeClass:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-300 dark:border-rose-700',
    chipClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/50',
  },
  O: {
    label: 'O (Tân ngữ)',
    shortLabel: 'O',
    badgeClass:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700',
    chipClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/50',
  },
  C: {
    label: 'C (Bổ ngữ)',
    shortLabel: 'C',
    badgeClass:
      'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300 border-violet-300 dark:border-violet-700',
    chipClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/50',
  },
  M: {
    label: 'M (Trạng ngữ / Phụ)',
    shortLabel: 'M',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-700',
    chipClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/50',
  },
};

export const GRAMMAR_LESSONS: GrammarLesson[] = [
  // ==================== CHẶNG 1: KHUNG CÂU & 4 THÌ HIỆN TẠI ====================
  {
    id: 'g-1',
    stage: 1,
    title: '1. Cấu trúc câu đơn chuẩn S - V - O - M',
    level: 'Nền tảng',
    summary:
      'Hãy tưởng tượng một câu tiếng Anh như đoàn tàu 4 toa: Ai (S) → Làm gì (V) → Tác động lên ai/cái gì (O) → Ở đâu / Khi nào (M). Xếp đúng thứ tự này là bạn đã nói viết chuẩn gốc.',
    formula: 'S (Chủ ngữ) + V (Động từ) + O (Tân ngữ) + M (Nơi chốn → Thời gian)',
    memoryTrick: {
      title: 'Đoàn tàu 4 toa: AI – LÀM GÌ – CÁI GÌ – Ở ĐÂU / KHI NÀO',
      rule: 'Động từ (V) và Tân ngữ (O) luôn dính liền nhau, không chen thời gian vào giữa. Nơi chốn luôn đứng TRƯỚC thời gian.',
      example: 'My cat (Ai) + eats (Làm gì) + fish (Cái gì) + in the kitchen (Ở đâu) + every morning (Khi nào).',
    },
    usageTip:
      'Người Việt hay nói "Tôi mỗi ngày học tiếng Anh", nhưng sang tiếng Anh phải đẩy "every day" xuống cuối: "I study English every day."',
    keyVocab: [
      { word: 'comic book', partOfSpeech: 'noun', meaningVi: 'truyện tranh' },
      { word: 'evening', partOfSpeech: 'noun', meaningVi: 'buổi tối' },
    ],
    svoBreakdown: {
      sentence: 'My sister reads a comic book in her room every evening.',
      translation: 'Em gái tôi đọc một cuốn truyện tranh trong phòng vào mỗi buổi tối.',
      tokens: [
        { text: 'My sister', role: 'S', note: 'Chủ ngữ (Ai?)' },
        { text: 'reads', role: 'V', note: 'Động từ chính (Làm gì?)' },
        { text: 'a comic book', role: 'O', note: 'Tân ngữ (Cái gì?)' },
        { text: 'in her room', role: 'M', note: 'Nơi chốn (Ở đâu?)' },
        { text: 'every evening.', role: 'M', note: 'Thời gian (Khi nào? — đứng sau nơi chốn)' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-1-1',
        question: 'Trật tự câu nào sau đây đúng chuẩn tiếng Anh?',
        options: [
          'She every day drinks milk.',
          'She drinks milk every day.',
          'Drinks she milk every day.',
          'She milk drinks every day.',
        ],
        correctIndex: 1,
        explanation: 'Xếp đúng đoàn tàu: She (S) + drinks (V) + milk (O) + every day (M).',
      },
      {
        id: 'mq-1-2',
        question: 'Trong câu "The boy in the red hat plays football at school", đâu là Chủ ngữ gốc (S)?',
        options: ['The boy', 'the red hat', 'football', 'at school'],
        correctIndex: 0,
        explanation: '"in the red hat" chỉ là cụm bổ sung miêu tả thêm; chủ ngữ gốc thực hiện hành động là "The boy".',
      },
    ],
  },
  {
    id: 'g-t1',
    stage: 1,
    title: '2. Thì Hiện tại đơn (Present Simple)',
    level: 'Nền tảng',
    summary:
      'Dùng cho thói quen lặp đi lặp lại hằng ngày, sở thích, lịch trình cố định (tàu xe, giờ học) và sự thật hiển nhiên (Mặt trời mọc hướng Đông).',
    formula: 'S + V(nguyên / s / es)   |   S + am/is/are',
    formulaDetails: {
      affirmative: 'I/You/We/They + V   |   He/She/It + V(s/es)   (To be: am / is / are)',
      negative: 'S + do / does + not + V(nguyên)   |   S + am/is/are + not',
      question: 'Do / Does + S + V(nguyên)?   |   Am / Is / Are + S ...?',
    },
    memoryTrick: {
      title: 'Thần chú "ÔNG SÁU CHẠY XE SH ZỎM" (o, s, ch, x, sh, z)',
      rule: 'Với He / She / It (1 người/1 vật), động từ tận cùng là O, S, CH, X, SH, Z thì thêm -ES; tận cùng phụ âm + Y thì đổi Y → IES; còn lại thêm -S. Đã có "does/doesn\'t" thì trả động từ về nguyên mẫu!',
      example: 'go → goes (Ông) | wash → washes (SH) | watch → watches (Chạy) | study → studies.',
    },
    signalWords: [
      'always (luôn luôn), usually (thường xuyên), often, sometimes, rarely, never',
      'every day / week / month, once a week, twice a day, on Mondays',
    ],
    usageTip:
      'Lỗi trẻ em hay gặp nhất: viết "He doesn\'t likes" (bị dư chữ s). Hãy nhớ trợ động từ "doesn\'t" đã ăn mất đuôi s rồi nên chỉ viết "He doesn\'t like".',
    keyVocab: [
      { word: 'brush', partOfSpeech: 'verb', meaningVi: 'chải, đánh (răng)' },
      { word: 'teeth', partOfSpeech: 'noun', meaningVi: 'hàm răng (số nhiều của tooth)' },
    ],
    svoBreakdown: {
      sentence: 'Tom brushes his teeth every morning before school.',
      translation: 'Tom đánh răng vào mỗi buổi sáng trước khi đi học.',
      tokens: [
        { text: 'Tom', role: 'S', note: 'Chủ ngữ số ít (như He)' },
        { text: 'brushes', role: 'V', note: 'brush tận cùng SH ("SH") → thêm -es thành brushes' },
        { text: 'his teeth', role: 'O', note: 'Tân ngữ trực tiếp' },
        { text: 'every morning before school.', role: 'M', note: 'Dấu hiệu thói quen Hiện tại đơn' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t1-1',
        question: 'My sister ____ cartoons every Sunday morning.',
        options: ['watch', 'watchs', 'watches', 'watching'],
        correctIndex: 2,
        explanation: '"My sister" là số ít (She), "watch" tận cùng là CH (Chạy trong Ông Sáu Chạy Xe SH Zỏm) → thêm -es thành "watches".',
      },
      {
        id: 'mq-t1-2',
        question: 'He ____ like spicy food.',
        options: ["don't", "doesn't", "isn't", "doesn't likes"],
        correctIndex: 1,
        explanation: 'Chủ ngữ He đi với trợ động từ phủ định "doesn\'t" + động từ nguyên mẫu "like".',
      },
    ],
  },
  {
    id: 'g-t2',
    stage: 1,
    title: '3. Thì Hiện tại tiếp diễn (Present Continuous)',
    level: 'Nền tảng',
    summary:
      'Dùng cho hành động ĐANG xảy ra ngay tại khoảnh khắc nói (ngay lúc này) hoặc một kế hoạch chắc chắn đã chốt trong tương lai gần.',
    formula: 'S + am / is / are + V-ing',
    formulaDetails: {
      affirmative: 'I + am + V-ing   |   He/She/It + is + V-ing   |   You/We/They + are + V-ing',
      negative: 'S + am / is / are + not + V-ing',
      question: 'Am / Is / Are + S + V-ing?',
    },
    memoryTrick: {
      title: 'Thần chú "ĐANG = BE + ING" & mẹo "UỂ OẢI" gấp đôi chữ cuối',
      rule: 'Động từ ngắn 1 âm tiết tận cùng bằng 1 nguyên âm "UỂ OẢI" (u, e, o, a, i) + 1 phụ âm thì GẤP ĐÔI phụ âm cuối rồi mới thêm -ing. Tận cùng là "e" câm thì bỏ "e" thêm -ing.',
      example: 'run → running (u + n) | swim → swimming (i + m) | make → making (bỏ e).',
    },
    signalWords: [
      'now, right now, at the moment, at present, currently',
      'Câu cảm thán đầu câu: Look! (Nhìn kìa!), Listen! (Nghe kìa!), Be quiet! (Trật tự nào!)',
    ],
    usageTip:
      'Một số động từ chỉ cảm giác/suy nghĩ (know, love, like, want, need, understand) bình thường KHÔNG chia -ing (nói "I know", không nói "I am knowing").',
    keyVocab: [
      { word: 'puppy', partOfSpeech: 'noun', meaningVi: 'chú cún con' },
      { word: 'yard', partOfSpeech: 'noun', meaningVi: 'cái sân' },
    ],
    svoBreakdown: {
      sentence: 'Look! The little puppy is running across the yard right now.',
      translation: 'Nhìn kìa! Chú cún con đang chạy băng qua sân ngay lúc này.',
      tokens: [
        { text: 'Look!', role: 'M', note: 'Từ cảm thán báo hiệu việc đang diễn ra' },
        { text: 'The little puppy', role: 'S', note: 'Chủ ngữ số ít → dùng "is"' },
        { text: 'is running', role: 'V', note: 'run có u+n (Uể Oải) → gấp đôi n thành running' },
        { text: 'across the yard right now.', role: 'M', note: 'Nơi chốn và dấu hiệu thời gian "right now"' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t2-1',
        question: 'Be quiet! The baby ____ in the bedroom.',
        options: ['sleeps', 'is sleeping', 'slept', 'sleeping'],
        correctIndex: 1,
        explanation: 'Có câu mệnh lệnh "Be quiet!" (Trật tự nào!) → em bé ĐANG ngủ ngay lúc này → dùng "is sleeping".',
      },
      {
        id: 'mq-t2-2',
        question: 'Cách thêm -ing nào sau đây viết ĐÚNG chính tả?',
        options: ['swiming', 'runing', 'swimming', 'makeing'],
        correctIndex: 2,
        explanation: '"swim" kết thúc bằng nguyên âm i (Uể Oải) + phụ âm m → gấp đôi chữ m thành "swimming".',
      },
    ],
  },
  {
    id: 'g-t3',
    stage: 1,
    title: '4. Thì Hiện tại hoàn thành (Present Perfect)',
    level: 'Nền tảng',
    summary:
      'Chiếc cầu nối giữa quá khứ và hiện tại: diễn tả việc bắt đầu trong quá khứ và vẫn kéo dài đến nay, kinh nghiệm từng trải qua, hoặc việc vừa xong mà còn kết quả ở hiện tại.',
    formula: 'S + have / has + V3 / V-ed',
    formulaDetails: {
      affirmative: 'I/You/We/They + have + V3/ed   |   He/She/It + has + V3/ed',
      negative: "S + haven't / hasn't + V3/ed",
      question: 'Have / Has + S + V3/ed?',
    },
    memoryTrick: {
      title: 'Cặp bài trùng SINCE (Mốc) vs FOR (Khoảng)',
      rule: 'Nhìn chữ S trong SINCE để nhớ START (điểm bắt đầu: 2020, Monday, I was 10). Còn FOR đi với khoảng thời gian đếm được (3 days, 2 hours, 5 years).',
      example: 'since 2022 (từ mốc 2022)  ≠  for 4 years (trong khoảng 4 năm).',
    },
    signalWords: [
      'since + mốc thời gian, for + khoảng thời gian',
      'already (rồi), just (vừa mới), yet (chưa — cuối câu phủ định/hỏi), ever, never, recently, so far',
    ],
    usageTip:
      'Cứ thấy mốc thời gian đã chấm dứt hoàn toàn (yesterday, last week, in 2019) thì TUYỆT ĐỐI không dùng Hiện tại hoàn thành mà dùng Quá khứ đơn.',
    keyVocab: [
      { word: 'live', partOfSpeech: 'verb', meaningVi: 'sống, sinh sống' },
      { word: 'since', partOfSpeech: 'phrase', meaningVi: 'kể từ (mốc thời gian)' },
    ],
    svoBreakdown: {
      sentence: 'She has lived in Da Lat since 2021.',
      translation: 'Cô ấy đã sống ở Đà Lạt từ năm 2021 đến nay.',
      tokens: [
        { text: 'She', role: 'S', note: 'Chủ ngữ số ít → dùng "has"' },
        { text: 'has lived', role: 'V', note: 'Hiện tại hoàn thành (has + V-ed)' },
        { text: 'in Da Lat', role: 'M', note: 'Nơi chốn' },
        { text: 'since 2021.', role: 'M', note: 'since + mốc bắt đầu (Start)' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t3-1',
        question: 'I have studied English ____ three years.',
        options: ['since', 'for', 'ago', 'in'],
        correctIndex: 1,
        explanation: '"three years" là khoảng thời gian (đếm được 3 năm) → dùng "for".',
      },
      {
        id: 'mq-t3-2',
        question: 'Have you finished your homework ____?',
        options: ['already', 'just', 'yet', 'since'],
        correctIndex: 2,
        explanation: 'Trong câu hỏi và câu phủ định, đứng ở cuối câu mang nghĩa "chưa" là "yet".',
      },
    ],
  },
  {
    id: 'g-t4',
    stage: 1,
    title: '5. Thì Hiện tại hoàn thành tiếp diễn (Present Perfect Continuous)',
    level: 'Trung cấp',
    summary:
      'Giống Hiện tại hoàn thành nhưng NHẤN MẠNH vào sự liên tục không ngừng nghỉ của hành động từ quá khứ tới tận bây giờ (và có thể vẫn đang làm tiếp).',
    formula: 'S + have / has + been + V-ing',
    formulaDetails: {
      affirmative: 'S + have / has + been + V-ing',
      negative: "S + haven't / hasn't + been + V-ing",
      question: 'Have / Has + S + been + V-ing?',
    },
    memoryTrick: {
      title: 'Công thức "Cộng 2 thì" = Làm miết chưa nghỉ tay',
      rule: 'Ghép Hoàn thành (have/has + been) + Tiếp diễn (V-ing) → nhấn mạnh KẾT QUẢ thì dùng HTHT (đọc được 3 cuốn sách), nhấn mạnh THỜI GIAN LIÊN TỤC thì dùng HTHTTD (đọc suốt 2 tiếng rồi).',
      example: 'I have read 3 books (kết quả)  ≠  I have been reading all morning (liên tục cả sáng).',
    },
    signalWords: [
      'all morning / all day / all week (cả buổi sáng / cả ngày)',
      'for hours, since early morning, How long...?',
    ],
    usageTip:
      'Rất hay dùng để giải thích lý do của một dấu hiệu thấy ngay trước mắt: "Your eyes are red! Have you been crying?" (Mắt đỏ kìa, nãy giờ khóc phải không?).',
    keyVocab: [
      { word: 'heavily', partOfSpeech: 'adv', meaningVi: 'nặng hạt, tầm tã' },
      { word: 'afternoon', partOfSpeech: 'noun', meaningVi: 'buổi chiều' },
    ],
    svoBreakdown: {
      sentence: 'It has been raining heavily all afternoon.',
      translation: 'Trời đã mưa tầm tã liên tục suốt cả buổi chiều.',
      tokens: [
        { text: 'It', role: 'S', note: 'Chủ ngữ giả chỉ thời tiết → dùng "has"' },
        { text: 'has been raining', role: 'V', note: 'has + been + V-ing (nhấn mạnh mưa không ngớt)' },
        { text: 'heavily', role: 'M', note: 'Trạng từ chỉ mức độ' },
        { text: 'all afternoon.', role: 'M', note: 'Dấu hiệu "suốt cả buổi chiều"' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t4-1',
        question: 'My hands are dirty because I ____ in the garden all morning.',
        options: ['work', 'am working', 'have been working', 'worked'],
        correctIndex: 2,
        explanation: 'Có "all morning" + dấu hiệu hiện tại "hands are dirty" → hành động làm liên tục suốt sáng → "have been working".',
      },
      {
        id: 'mq-t4-2',
        question: 'How long ____ you ____ for the bus?',
        options: ['have / been waiting', 'are / waiting', 'did / wait', 'do / wait'],
        correctIndex: 0,
        explanation: 'Hỏi về khoảng thời gian chờ đợi liên tục tính tới hiện tại ("How long") → "have you been waiting".',
      },
    ],
  },

  // ==================== CHẶNG 2: 4 THÌ QUÁ KHỨ ====================
  {
    id: 'g-t5',
    stage: 2,
    title: '6. Thì Quá khứ đơn (Past Simple)',
    level: 'Nền tảng',
    summary:
      'Dùng để kể lại một việc ĐÃ XẢY RA và CHẤM DỨT HẲN trong quá khứ (không còn dính dáng gì tới hiện tại nữa), có mốc thời gian rõ ràng.',
    formula: 'S + V2 / V-ed   |   S + was / were',
    formulaDetails: {
      affirmative: 'S + V2 / V-ed   |   I/He/She/It + was  •  You/We/They + were',
      negative: "S + didn't + V(nguyên)   |   S + wasn't / weren't",
      question: 'Did + S + V(nguyên)?   |   Was / Were + S ...?',
    },
    memoryTrick: {
      title: 'Thần chú đọc đuôi -ED & "Có DID là trả về V nguyên"',
      rule: 'Đọc /id/: đuôi T, D ("Tiền Đô": wanted, needed). Đọc /t/: "Khi Sang Sông Phải Chờ Thu Phí" (k, s, sh, p, ch, th, f: worked, washed, watched). Còn lại đọc /d/ (played, loved). Đặc biệt: câu đã có DID/DIDN\'T thì bỏ -ed/V2 đi!',
      example: 'Did you go? (đúng) — KHÔNG viết "Did you went?"',
    },
    signalWords: [
      'yesterday (hôm qua), last night / week / month / year',
      '... ago (2 days ago, 5 minutes ago), in + năm quá khứ (in 2020)',
    ],
    usageTip:
      'Hãy học dần các động từ bất quy tắc (V2) hay gặp nhất như: go → went, eat → ate, see → saw, buy → bought, do → did, have → had.',
    keyVocab: [
      { word: 'visit', partOfSpeech: 'verb', meaningVi: 'thăm, ghé thăm' },
      { word: 'grandparents', partOfSpeech: 'noun', meaningVi: 'ông bà' },
    ],
    svoBreakdown: {
      sentence: 'We visited our grandparents last weekend.',
      translation: 'Chúng tôi đã đến thăm ông bà vào cuối tuần trước.',
      tokens: [
        { text: 'We', role: 'S', note: 'Chủ ngữ' },
        { text: 'visited', role: 'V', note: 'visit + ed (tận cùng t → đọc là /ˈvɪz.ɪ.tɪd/)' },
        { text: 'our grandparents', role: 'O', note: 'Tân ngữ trực tiếp' },
        { text: 'last weekend.', role: 'M', note: 'Mốc quá khứ đã chấm dứt' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t5-1',
        question: 'My family ____ to the beach two weeks ago.',
        options: ['go', 'goes', 'went', 'have gone'],
        correctIndex: 2,
        explanation: 'Có "two weeks ago" (cách đây 2 tuần) → chia Quá khứ đơn, V2 của "go" là "went".',
      },
      {
        id: 'mq-t5-2',
        question: '____ you ____ the new movie last night?',
        options: ['Did / watched', 'Did / watch', 'Were / watch', 'Do / watched'],
        correctIndex: 1,
        explanation: 'Câu hỏi Quá khứ đơn với động từ thường: Did + S + V nguyên mẫu → "Did you watch".',
      },
    ],
  },
  {
    id: 'g-t6',
    stage: 2,
    title: '7. Thì Quá khứ tiếp diễn (Past Continuous)',
    level: 'Nền tảng',
    summary:
      'Diễn tả hành động ĐANG diễn ra tại một giờ cụ thể trong quá khứ, hoặc đang làm dở dang thì có hành động khác bất ngờ xen vào.',
    formula: 'S + was / were + V-ing',
    formulaDetails: {
      affirmative: 'I/He/She/It + was + V-ing   |   You/We/They + were + V-ing',
      negative: "S + wasn't / weren't + V-ing",
      question: 'Was / Were + S + V-ing?',
    },
    memoryTrick: {
      title: 'Quy tắc "ĐANG LÀM THÌ BỊ CẮT NGANG"',
      rule: 'Hành động DÀI đang diễn ra chia was/were + V-ing; hành động NGẮN xen vào chia Quá khứ đơn (V2/ed). Nếu 2 hành động chạy SONG SONG cùng lúc (dùng While) thì CẢ HAI chia was/were + V-ing.',
      example: 'I was sleeping (dài) when the phone rang (cắt ngang).',
    },
    signalWords: [
      'at + giờ + quá khứ (at 8 PM yesterday, at this time last week)',
      'when (khi — thường đi với QKĐ), while (trong khi — thường đi với QKTD)',
    ],
    usageTip:
      'Nhớ nhanh: "I" (tôi) ở quá khứ đi với **was** (I was reading), không đi với were nhé!',
    keyVocab: [
      { word: 'knock', partOfSpeech: 'verb', meaningVi: 'gõ (cửa)' },
      { word: 'dinner', partOfSpeech: 'noun', meaningVi: 'bữa tối' },
    ],
    svoBreakdown: {
      sentence: 'I was cooking dinner when my friend knocked on the door.',
      translation: 'Tôi đang nấu bữa tối thì bạn tôi gõ cửa.',
      tokens: [
        { text: 'I', role: 'S', note: 'Chủ ngữ (đi với was)' },
        { text: 'was cooking', role: 'V', note: 'Hành động dài đang diễn ra (QKTD)' },
        { text: 'dinner', role: 'O', note: 'Tân ngữ' },
        { text: 'when my friend knocked on the door.', role: 'M', note: 'Hành động ngắn xen vào chia Quá khứ đơn' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t6-1',
        question: 'At 9 PM yesterday, the children ____ their homework.',
        options: ['did', 'were doing', 'are doing', 'was doing'],
        correctIndex: 1,
        explanation: 'Có giờ cụ thể trong quá khứ ("At 9 PM yesterday") + chủ ngữ số nhiều "the children" → "were doing".',
      },
      {
        id: 'mq-t6-2',
        question: 'While mom was cooking, dad ____ the floor.',
        options: ['cleaned', 'cleans', 'was cleaning', 'is cleaning'],
        correctIndex: 2,
        explanation: 'Hai hành động diễn ra song song cùng lúc trong quá khứ (While) → cả hai cùng chia Quá khứ tiếp diễn ("was cleaning").',
      },
    ],
  },
  {
    id: 'g-t7',
    stage: 2,
    title: '8. Thì Quá khứ hoàn thành (Past Perfect)',
    level: 'Trung cấp',
    summary:
      'Dùng khi có 2 sự việc cùng xảy ra trong quá khứ: sự việc nào XẢY RA TRƯỚC thì chia Quá khứ hoàn thành (had + V3), sự việc xảy ra sau chia Quá khứ đơn.',
    formula: 'S + had + V3 / V-ed',
    formulaDetails: {
      affirmative: 'Mọi chủ ngữ + had + V3 / V-ed',
      negative: "Mọi chủ ngữ + hadn't + V3 / V-ed",
      question: 'Had + S + V3 / V-ed?',
    },
    memoryTrick: {
      title: 'Thần chú "TRƯỚC HAD – SAU V2" (Quá khứ của Quá khứ)',
      rule: 'Thật sướng là MỌI chủ ngữ đều dùng chung 1 chữ HAD! Nhớ cặp đôi: BEFORE + V2, had V3 (Trước khi B tới, A đã xong)  |  AFTER + had V3, V2 (Sau khi A xong, B mới làm).',
      example: 'The train had left (xảy ra trước) before we arrived (xảy ra sau).',
    },
    signalWords: [
      'before (trước khi), after (sau khi), by the time (vào lúc)',
      'by + mốc quá khứ (by 2018, by yesterday evening)',
    ],
    usageTip:
      'Chỉ cần nhớ một câu chuyện vui: "Khi tôi tới ga (arrived — sau), tàu ĐÃ chạy mất rồi (had left — trước)."',
    keyVocab: [
      { word: 'arrive', partOfSpeech: 'verb', meaningVi: 'đến nơi' },
      { word: 'station', partOfSpeech: 'noun', meaningVi: 'nhà ga, trạm xe' },
    ],
    svoBreakdown: {
      sentence: 'The train had left before we arrived at the station.',
      translation: 'Chuyến tàu đã rời đi trước khi chúng tôi đến nhà ga.',
      tokens: [
        { text: 'The train', role: 'S', note: 'Chủ ngữ' },
        { text: 'had left', role: 'V', note: 'Việc xảy ra TRƯỚC → had + V3 (leave → left)' },
        { text: 'before we arrived at the station.', role: 'M', note: 'Việc xảy ra SAU → Quá khứ đơn (arrived)' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t7-1',
        question: 'Before she moved to Hue, she ____ in Da Nang for five years.',
        options: ['lived', 'has lived', 'had lived', 'lives'],
        correctIndex: 2,
        explanation: 'Việc sống ở Đà Nẵng xảy ra TRƯỚC việc chuyển đến Huế ("Before she moved") → dùng "had lived".',
      },
      {
        id: 'mq-t7-2',
        question: 'After they ____ dinner, they went for a walk.',
        options: ['had finished', 'finish', 'have finished', 'were finishing'],
        correctIndex: 0,
        explanation: 'Sau "After" là hành động hoàn tất trước trong quá khứ → "had finished".',
      },
    ],
  },
  {
    id: 'g-t8',
    stage: 2,
    title: '9. Thì Quá khứ hoàn thành tiếp diễn (Past Perfect Continuous)',
    level: 'Nâng cao',
    summary:
      'Nhấn mạnh một hành động đã diễn ra LIÊN TỤC trong bao lâu trước khi một sự việc khác trong quá khứ xảy ra (hoặc là nguyên nhân của một trạng thái trong quá khứ).',
    formula: 'S + had + been + V-ing',
    formulaDetails: {
      affirmative: 'Mọi chủ ngữ + had + been + V-ing',
      negative: "Mọi chủ ngữ + hadn't + been + V-ing",
      question: 'Had + S + been + V-ing?',
    },
    memoryTrick: {
      title: 'Dấu hiệu kép: KHOẢNG THỜI GIAN (for...) + MỐC QUÁ KHỨ',
      rule: 'Thấy có "for + khoảng thời gian" (for 2 hours) kéo dài liên tục TRƯỚC 1 hành động quá khứ (before the bus came) → chọn ngay "had been V-ing".',
      example: 'He was tired because he had been running for an hour.',
    },
    signalWords: [
      'for + khoảng thời gian + before / until / when + Quá khứ đơn',
      'all day / all morning + trước 1 mốc quá khứ',
    ],
    usageTip:
      'Đây là phiên bản lùi về quá khứ của Hiện tại hoàn thành tiếp diễn (đổi have/has thành had là xong!).',
    keyVocab: [
      { word: 'finally', partOfSpeech: 'adv', meaningVi: 'cuối cùng thì' },
      { word: 'wait', partOfSpeech: 'verb', meaningVi: 'chờ đợi' },
    ],
    svoBreakdown: {
      sentence: 'We had been waiting for an hour before the bus finally arrived.',
      translation: 'Chúng tôi đã đứng chờ suốt một tiếng đồng hồ trước khi xe buýt cuối cùng cũng tới.',
      tokens: [
        { text: 'We', role: 'S', note: 'Chủ ngữ' },
        { text: 'had been waiting', role: 'V', note: 'Hành động chờ liên tục trước mốc quá khứ' },
        { text: 'for an hour', role: 'M', note: 'Khoảng thời gian kéo dài' },
        { text: 'before the bus finally arrived.', role: 'M', note: 'Mốc quá khứ chấm dứt việc chờ' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t8-1',
        question: 'Her eyes were red because she ____ onions for twenty minutes.',
        options: ['cut', 'was cutting', 'had been cutting', 'has been cutting'],
        correctIndex: 2,
        explanation: 'Nguyên nhân liên tục ("for twenty minutes") dẫn đến kết quả trong quá khứ ("were red") → "had been cutting".',
      },
      {
        id: 'mq-t8-2',
        question: 'They ____ for three hours before they reached the mountain top.',
        options: ['had been hiking', 'have been hiking', 'are hiking', 'hike'],
        correctIndex: 0,
        explanation: 'Hành động leo núi kéo dài liên tục ("for three hours") trước mốc quá khứ ("reached") → "had been hiking".',
      },
    ],
  },

  // ==================== CHẶNG 3: 4 THÌ TƯƠNG LAI ====================
  {
    id: 'g-t9',
    stage: 3,
    title: '10. Thì Tương lai đơn & Tương lai gần (Will vs Be going to)',
    level: 'Nền tảng',
    summary:
      'Dùng để nói về những việc sẽ xảy ra trong tương lai. Điểm quan trọng nhất là phân biệt khi nào dùng "will" và khi nào dùng "be going to".',
    formula: 'S + will + V(nguyên)   |   S + am/is/are + going to + V(nguyên)',
    formulaDetails: {
      affirmative: 'S + will + V(nguyên)   |   S + am/is/are + going to + V(nguyên)',
      negative: "S + won't + V(nguyên)   |   S + am/is/are + not + going to + V",
      question: 'Will + S + V(nguyên)?   |   Am/Is/Are + S + going to + V?',
    },
    memoryTrick: {
      title: 'Phân biệt WILL vs BE GOING TO trong 3 giây',
      rule: 'WILL = Quyết định BỘT PHÁT ngay lúc nói, lời hứa, dự đoán cảm tính (I think...). BE GOING TO = Đã LÊN KẾ HOẠCH sẵn từ trước, hoặc thấy DẤU HIỆU RÕ RÀNG trước mắt (mây đen → sắp mưa!).',
      example: 'Bột phát: "The phone is ringing. I will answer it!"  |  Có dấu hiệu: "Look at the dark clouds! It is going to rain!"',
    },
    signalWords: [
      'tomorrow, next week / month / year, soon, in the future',
      'I think, I promise, I hope, maybe, probably (thường đi với will)',
    ],
    usageTip:
      'Bẫy phối hợp thì cực hay gặp: Sau các từ nối thời gian (when, before, after, as soon as, until) KHÔNG dùng "will" mà chia Hiện tại đơn! (vd: "I will call you when I arrive", KHÔNG viết "when I will arrive").',
    keyVocab: [
      { word: 'as soon as', partOfSpeech: 'phrase', meaningVi: 'ngay khi' },
      { word: 'meeting', partOfSpeech: 'noun', meaningVi: 'cuộc họp' },
    ],
    svoBreakdown: {
      sentence: 'I will call you as soon as the meeting ends.',
      translation: 'Tôi sẽ gọi cho bạn ngay khi cuộc họp kết thúc.',
      tokens: [
        { text: 'I', role: 'S', note: 'Chủ ngữ' },
        { text: 'will call', role: 'V', note: 'Tương lai đơn (will + V nguyên mẫu)' },
        { text: 'you', role: 'O', note: 'Tân ngữ trực tiếp' },
        { text: 'as soon as the meeting ends.', role: 'M', note: 'Sau "as soon as" chia Hiện tại đơn, KHÔNG dùng will!' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t9-1',
        question: 'Look at those black clouds! It ____ rain soon.',
        options: ['will', 'is going to', 'rains', 'rained'],
        correctIndex: 1,
        explanation: 'Có dấu hiệu rõ ràng trước mắt ("Look at those black clouds!") → dùng Tương lai gần "is going to".',
      },
      {
        id: 'mq-t9-2',
        question: 'I will send you a message as soon as I ____ home.',
        options: ['will get', 'got', 'get', 'getting'],
        correctIndex: 2,
        explanation: 'Sau từ nối thời gian "as soon as" không dùng "will", phải chia Hiện tại đơn ("get").',
      },
    ],
  },
  {
    id: 'g-t10',
    stage: 3,
    title: '11. Thì Tương lai tiếp diễn (Future Continuous)',
    level: 'Trung cấp',
    summary:
      'Diễn tả một hành động SẼ ĐANG diễn ra tại một thời điểm cụ thể trong tương lai (như ta đang tua nhanh máy quay đến đúng giờ đó ngày mai).',
    formula: 'S + will + be + V-ing',
    formulaDetails: {
      affirmative: 'Mọi chủ ngữ + will + be + V-ing',
      negative: "Mọi chủ ngữ + won't + be + V-ing",
      question: 'Will + S + be + V-ing?',
    },
    memoryTrick: {
      title: 'Công thức nhận diện: GIỜ CỤ THỂ + TƯƠNG LAI',
      rule: 'Cứ thấy "at + giờ + tomorrow" (at 8 PM tomorrow) hoặc "at this time next week" (giờ này tuần sau) → chắc chắn chọn "will be + V-ing".',
      example: 'At 8 PM tonight, I will be watching my favorite cartoon.',
    },
    signalWords: [
      'at + giờ + tomorrow / tonight (at 10 AM tomorrow)',
      'at this time tomorrow / next week / next month',
    ],
    usageTip:
      'So sánh bộ 3 tiếp diễn cực dễ nhớ: Hiện tại (`am/is/are + V-ing`), Quá khứ (`was/were + V-ing`), Tương lai (`will be + V-ing`).',
    keyVocab: [
      { word: 'fly', partOfSpeech: 'verb', meaningVi: 'bay' },
      { word: 'tomorrow', partOfSpeech: 'adv', meaningVi: 'ngày mai' },
    ],
    svoBreakdown: {
      sentence: 'At this time tomorrow, we will be flying to Nha Trang.',
      translation: 'Vào giờ này ngày mai, chúng tôi sẽ đang bay tới Nha Trang.',
      tokens: [
        { text: 'At this time tomorrow,', role: 'M', note: 'Thời điểm cụ thể ở tương lai' },
        { text: 'we', role: 'S', note: 'Chủ ngữ' },
        { text: 'will be flying', role: 'V', note: 'Tương lai tiếp diễn (will + be + V-ing)' },
        { text: 'to Nha Trang.', role: 'M', note: 'Cụm giới từ chỉ điểm đến' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t10-1',
        question: "Don't call me at 8 PM tonight. I ____ dinner with my family.",
        options: ['will have', 'will be having', 'have', 'had'],
        correctIndex: 1,
        explanation: 'Có giờ cụ thể ở tương lai ("at 8 PM tonight") → lúc đó sẽ đang ăn tối → "will be having".',
      },
      {
        id: 'mq-t10-2',
        question: 'At this time next Monday, she ____ her final exam.',
        options: ['takes', 'took', 'will be taking', 'has taken'],
        correctIndex: 2,
        explanation: 'Dấu hiệu kinh điển "At this time next Monday" → dùng Tương lai tiếp diễn ("will be taking").',
      },
    ],
  },
  {
    id: 'g-t11',
    stage: 3,
    title: '12. Thì Tương lai hoàn thành (Future Perfect)',
    level: 'Trung cấp',
    summary:
      'Diễn tả một hành động SẼ HOÀN TẤT XONG XUI trước một mốc thời gian hoặc trước một sự việc khác trong tương lai.',
    formula: 'S + will + have + V3 / V-ed',
    formulaDetails: {
      affirmative: 'Mọi chủ ngữ + will + have + V3 / V-ed',
      negative: "Mọi chủ ngữ + won't + have + V3 / V-ed",
      question: 'Will + S + have + V3 / V-ed?',
    },
    memoryTrick: {
      title: 'Thần chú chữ "BY + MỐC TƯƠNG LAI" = Tới lúc đó là XONG RỒI',
      rule: 'Hễ gặp "by tomorrow", "by next Friday", "by 2030" hoặc "by the time + S + V(HTĐ)" → não bật ngay đèn xanh chọn "will have + V3/ed"!',
      example: 'By 9 PM tonight, I will have finished all my homework.',
    },
    signalWords: [
      'by + mốc tương lai (by next week, by the end of this month, by 2030)',
      'by the time + Mệnh đề Hiện tại đơn',
    ],
    usageTip:
      'Lưu ý: sau "will" luôn dùng **have** nguyên mẫu cho mọi chủ ngữ (kể cả He/She/It → "She will have finished", KHÔNG viết "will has").',
    keyVocab: [
      { word: 'complete', partOfSpeech: 'verb', meaningVi: 'hoàn thành, làm trọn vẹn' },
      { word: 'project', partOfSpeech: 'noun', meaningVi: 'dự án, đồ án' },
    ],
    svoBreakdown: {
      sentence: 'By next Friday, the students will have completed the science project.',
      translation: 'Tính đến thứ Sáu tuần sau, các học sinh sẽ đã hoàn thành dự án khoa học.',
      tokens: [
        { text: 'By next Friday,', role: 'M', note: 'Dấu hiệu "By + mốc tương lai"' },
        { text: 'the students', role: 'S', note: 'Chủ ngữ' },
        { text: 'will have completed', role: 'V', note: 'Tương lai hoàn thành (will + have + V-ed)' },
        { text: 'the science project.', role: 'O', note: 'Tân ngữ trực tiếp' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t11-1',
        question: 'By the end of this year, I ____ 1,000 new English words.',
        options: ['learn', 'will learn', 'will have learned', 'learned'],
        correctIndex: 2,
        explanation: 'Có "By the end of this year" (tính đến cuối năm nay sẽ xong) → dùng Tương lai hoàn thành ("will have learned").',
      },
      {
        id: 'mq-t11-2',
        question: 'By the time you arrive, she ____ the cake.',
        options: ['will have baked', 'will has baked', 'bakes', 'baked'],
        correctIndex: 0,
        explanation: 'Cấu trúc chuẩn: By the time + HTĐ, S + will have + V3 (luôn dùng "have", không dùng "has").',
      },
    ],
  },
  {
    id: 'g-t12',
    stage: 3,
    title: '13. Thì Tương lai hoàn thành tiếp diễn (Future Perfect Continuous)',
    level: 'Nâng cao',
    summary:
      'Nhấn mạnh một hành động sẽ kéo dài LIÊN TỤC được bao lâu tính đến một thời điểm cụ thể trong tương lai.',
    formula: 'S + will + have + been + V-ing',
    formulaDetails: {
      affirmative: 'Mọi chủ ngữ + will + have + been + V-ing',
      negative: "Mọi chủ ngữ + won't + have + been + V-ing",
      question: 'Will + S + have + been + V-ing?',
    },
    memoryTrick: {
      title: 'Cặp dấu hiệu kép "BY ... + FOR ..."',
      rule: 'Vừa có mốc tương lai (By next month) VỪA có khoảng thời gian liên tục (for 5 years) → ghép đủ 4 mảnh: will + have + been + V-ing.',
      example: 'By July, I will have been learning guitar for two years.',
    },
    signalWords: [
      'by + mốc tương lai ... + for + khoảng thời gian',
      'by the time + HTĐ ... + for + khoảng thời gian',
    ],
    usageTip:
      'Vậy là bạn đã nắm trọn đủ 12 thì! Mẹo hệ thống hóa: 3 mốc thời gian (Hiện tại – Quá khứ – Tương lai) × 4 trạng thái (Đơn – Tiếp diễn – Hoàn thành – Hoàn thành tiếp diễn) = 12 thì.',
    keyVocab: [
      { word: 'teach', partOfSpeech: 'verb', meaningVi: 'giảng dạy, dạy học' },
      { word: 'next month', partOfSpeech: 'phrase', meaningVi: 'tháng sau' },
    ],
    svoBreakdown: {
      sentence: 'By next month, Mr. Nam will have been teaching here for ten years.',
      translation: 'Tính đến tháng sau, thầy Nam sẽ đã giảng dạy ở đây liên tục được mười năm.',
      tokens: [
        { text: 'By next month,', role: 'M', note: 'Mốc tương lai ("By...")' },
        { text: 'Mr. Nam', role: 'S', note: 'Chủ ngữ' },
        { text: 'will have been teaching', role: 'V', note: 'Tương lai hoàn thành tiếp diễn' },
        { text: 'here for ten years.', role: 'M', note: 'Nơi chốn + khoảng thời gian ("for ten years")' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-t12-1',
        question: 'By 6 PM, we ____ for five hours without a break.',
        options: ['will drive', 'will be driving', 'will have been driving', 'have been driving'],
        correctIndex: 2,
        explanation: 'Có cặp dấu hiệu kép "By 6 PM" (mốc tương lai) + "for five hours" (khoảng thời gian liên tục) → "will have been driving".',
      },
      {
        id: 'mq-t12-2',
        question: 'By next September, Lan ____ English at this center for three years.',
        options: ['will have been studying', 'studies', 'studied', 'has studied'],
        correctIndex: 0,
        explanation: 'Có "By next September" + "for three years" → dùng Tương lai hoàn thành tiếp diễn ("will have been studying").',
      },
    ],
  },

  // ==================== CHẶNG 4: TỪ LOẠI, MẠO TỪ & HÒA HỢP ====================
  {
    id: 'g-4',
    stage: 4,
    title: '14. Danh từ, Mạo từ (a/an/the) & Không đếm được',
    level: 'Trung cấp',
    summary:
      'Danh từ đứng làm Chủ ngữ (S), Tân ngữ (O) hoặc sau mạo từ (a/an/the), tính từ sở hữu (my/his/our) và giới từ. Cần phân biệt kỹ cách dùng a/an/the và danh từ không đếm được.',
    formula: 'a / an / the / sở hữu + (Trạng từ) + (Tính từ) + DANH TỪ CHÍNH',
    memoryTrick: {
      title: 'Thần chú "UỂ OẢI" (u, e, o, a, i) chọn A hay AN',
      rule: 'Dùng AN trước từ bắt đầu bằng ÂM nguyên âm UỂ OẢI (an apple, an orange, an hour — chữ h bị câm!). Dùng A trước âm phụ âm (a cat, a university — chữ u đọc là /juː/ nên dùng A!).',
      example: 'an umbrella (âm /ʌ/) • an hour (h câm)  ≠  a university (âm /juː/) • a house.',
    },
    signalWords: [
      'Không đếm được (KHÔNG thêm s, KHÔNG dùng a/an): information, advice, feedback, equipment, luggage, water',
      'Đuôi danh từ hay bị nhầm là tính từ: -al (approval, proposal), -tive (representative)',
    ],
    usageTip:
      'Dùng "the" khi cả người nói lẫn người nghe đều biết rõ đang nói tới vật cụ thể nào, hoặc vật duy nhất (the sun, the moon, the earth).',
    keyVocab: [
      { word: 'approval', partOfSpeech: 'noun', meaningVi: 'sự phê duyệt, chấp thuận' },
      { word: 'budget', partOfSpeech: 'noun', meaningVi: 'ngân sách' },
    ],
    svoBreakdown: {
      sentence: 'Our regional director gave his final approval to the budget.',
      translation: 'Giám đốc khu vực của chúng tôi đã phê duyệt cuối cùng cho ngân sách.',
      tokens: [
        { text: 'Our regional director', role: 'S', note: 'Chủ ngữ (Sở hữu + Adj + N)' },
        { text: 'gave', role: 'V', note: 'Động từ chính' },
        { text: 'his final approval', role: 'O', note: 'Tân ngữ (approval là Danh từ)' },
        { text: 'to the budget.', role: 'M', note: 'Cụm giới từ bổ nghĩa' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-4-1',
        question: 'My brother waited for ____ hour to buy a ticket.',
        options: ['a', 'an', 'many', 'few'],
        correctIndex: 1,
        explanation: 'Chữ "h" trong "hour" bị câm, đọc bắt đầu bằng âm nguyên âm /aʊ/ (Uể Oải) → dùng "an hour".',
      },
      {
        id: 'mq-4-2',
        question: 'Could you give me some ____ on how to improve my presentation?',
        options: ['advices', 'an advice', 'advice', 'advise'],
        correctIndex: 2,
        explanation: '"Advice" là danh từ không đếm được (không thêm s, không dùng an); còn "advise" là động từ.',
      },
    ],
  },
  {
    id: 'g-5',
    stage: 4,
    title: '15. Tính từ, Trạng từ & Động từ nối (Linking Verbs)',
    level: 'Trung cấp',
    summary:
      'Tính từ bổ nghĩa cho Danh từ; Trạng từ (-ly) bổ nghĩa cho Động từ thường, Tính từ hoặc cả câu. Riêng nhóm động từ nối (be, become, remain, seem, look, feel) và cấu trúc (make/keep/find + O + Adj) đi trực tiếp với TÍNH TỪ.',
    formula: 'Adv + Adj + N   |   V thường + Adv   |   Linking Verb + Adj (C)   |   make/keep + O + Adj',
    memoryTrick: {
      title: 'Nhóm "Giác quan & Trạng thái" luôn ôm TÍNH TỪ',
      rule: 'Hễ thấy feel, look, sound, taste, smell, remain, become, seem hoặc "make + O + ___" → chọn ngay TÍNH TỪ, đừng vội chọn đuôi -ly!',
      example: 'I feel happy (đúng) — KHÔNG nói "I feel happily". Music makes me relaxed.',
    },
    signalWords: ['Linking verbs: be, become, remain, seem, appear, feel, look, sound, taste, smell'],
    usageTip:
      'Coi chừng vài từ có đuôi -ly nhưng lại là TÍNH TỪ: friendly (thân thiện), lovely (đáng yêu), costly (đắt đỏ), daily (hằng ngày).',
    keyVocab: [
      { word: 'remarkably', partOfSpeech: 'adv', meaningVi: 'một cách đáng kể, nổi bật' },
      { word: 'workflow', partOfSpeech: 'noun', meaningVi: 'quy trình làm việc' },
    ],
    svoBreakdown: {
      sentence: 'The new software makes our daily workflow remarkably efficient.',
      translation: 'Phần mềm mới giúp quy trình làm việc hằng ngày của chúng tôi hiệu suất hơn hẳn.',
      tokens: [
        { text: 'The new software', role: 'S', note: 'Chủ ngữ số ít' },
        { text: 'makes', role: 'V', note: 'Động từ cấu trúc make + O + Adj' },
        { text: 'our daily workflow', role: 'O', note: 'Tân ngữ' },
        { text: 'remarkably efficient.', role: 'C', note: 'Bổ ngữ tân ngữ (Adv bổ nghĩa cho Adj)' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-5-1',
        question: 'Despite the sudden delay, the passengers remained ____.',
        options: ['calmly', 'calm', 'calmness', 'calming'],
        correctIndex: 1,
        explanation: '"Remain" là động từ nối → theo sau là Tính từ ("calm"), không dùng trạng từ ("calmly").',
      },
      {
        id: 'mq-5-2',
        question: 'She explained the complex rules very ____.',
        options: ['clear', 'clarity', 'clearly', 'cleared'],
        correctIndex: 2,
        explanation: '"Explained" là động từ thường → cần Trạng từ "clearly" để bổ nghĩa cho cách thức giải thích.',
      },
    ],
  },
  {
    id: 'g-6',
    stage: 4,
    title: '16. Hòa hợp Chủ ngữ – Động từ (Subject–Verb Agreement)',
    level: 'Trung cấp',
    summary:
      'Động từ phải chia số ít hoặc số nhiều khớp với Chủ ngữ gốc, KHÔNG chia theo danh từ đứng gần nó trong cụm giới từ.',
    formula: 'N1 + giới từ + N2 → V chia theo N1   |   Each/Every/Everyone + V số ít',
    memoryTrick: {
      title: 'Chiêu "Lấy tay che cụm giới từ" & cặp The/A number of',
      rule: 'Gặp N1 + of/with/in + N2, che phần sau giới từ đi để nhìn thẳng vào N1! Nhớ thêm: "THE number of" = CON SỐ (số ít → is), "A number of" = NHIỀU (số nhiều → are).',
      example: 'The box [of apples] IS heavy.  |  The number of students IS 30.',
    },
    signalWords: ['Luôn chia số ít: Each, Every, Everyone, Someone, Nothing, The number of, V-ing làm chủ ngữ'],
    usageTip:
      'Cụm "Everyone / Everybody" nghe nghĩa tiếng Việt là "mọi người" (tưởng số nhiều) nhưng ngữ pháp tiếng Anh luôn chia SỐ ÍT ("Everyone is ready").',
    keyVocab: [
      { word: 'required', partOfSpeech: 'adj', meaningVi: 'bắt buộc, được yêu cầu' },
      { word: 'available', partOfSpeech: 'adj', meaningVi: 'có sẵn' },
    ],
    svoBreakdown: {
      sentence: 'The list of required documents is available on our website.',
      translation: 'Danh sách các tài liệu bắt buộc có sẵn trên trang web của chúng tôi.',
      tokens: [
        { text: 'The list', role: 'S', note: 'Chủ ngữ gốc (số ít)' },
        { text: 'of required documents', role: 'M', note: 'Cụm giới từ phụ (che đi khi chia V)' },
        { text: 'is', role: 'V', note: 'Động từ chia số ít theo "The list"' },
        { text: 'available', role: 'C', note: 'Tính từ bổ ngữ' },
        { text: 'on our website.', role: 'M', note: 'Cụm giới từ nơi chốn' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-6-1',
        question: 'Everyone in the two classes ____ invited to the school festival.',
        options: ['are', 'were', 'is', 'have been'],
        correctIndex: 2,
        explanation: 'Đại từ bất định "Everyone" luôn chia động từ số ít → chọn "is".',
      },
      {
        id: 'mq-6-2',
        question: 'The number of online learners ____ growing rapidly every year.',
        options: ['are', 'is', 'were', 'have'],
        correctIndex: 1,
        explanation: '"The number of + N số nhiều" nhấn mạnh vào "con số" → chia động từ số ít ("is").',
      },
    ],
  },

  // ==================== CHẶNG 5: ĐỘNG TỪ NÂNG CAO & CÂU PHỨC ====================
  {
    id: 'g-7',
    stage: 5,
    title: '17. Câu bị động (Passive Voice) trong thực tế',
    level: 'Trung cấp',
    summary:
      'Dùng khi chủ ngữ KHÔNG tự làm hành động mà ĐƯỢC / BỊ tác động bởi ai đó hoặc cái gì đó.',
    formula: 'S + be (chia đúng thì) + V3 / V-ed + (by + tác nhân)',
    formulaDetails: {
      affirmative: 'S + am/is/are / was/were / will be / has been + V3/ed',
      negative: 'S + be + not + V3/ed',
      question: 'Be + S + V3/ed?   (Modal: Must/Can + S + be + V3/ed?)',
    },
    memoryTrick: {
      title: 'Thần chú "BỊ ĐỘNG = BE + V3/ED"',
      rule: 'Muốn đổi sang bị động, cứ chia động từ TO BE theo đúng thì của câu, rồi nhét V3/ed ra sau. Mẹo soi nhanh: chủ ngữ là VẬT và sau chỗ trống KHÔNG có tân ngữ (O) → 90% là Bị động!',
      example: 'The cake was eaten by the cat. (Cái bánh không tự ăn được → bị ăn!).',
    },
    signalWords: ['Chủ ngữ chỉ vật + ngoại động từ', 'Có "by + người/vật", hoặc sau chỗ trống là giới từ / dấu chấm'],
    usageTip:
      'Với động từ khuyết thiếu (can, must, should, will), chỉ cần giữ nguyên công thức: modal + be + V3/ed ("must be shipped").',
    keyVocab: [
      { word: 'expense', partOfSpeech: 'noun', meaningVi: 'chi phí, khoản chi tiêu' },
      { word: 'reimburse', partOfSpeech: 'verb', meaningVi: 'hoàn trả lại chi phí' },
    ],
    svoBreakdown: {
      sentence: 'All travel expenses will be reimbursed within ten business days.',
      translation: 'Mọi chi phí công tác sẽ được hoàn trả trong vòng mười ngày làm việc.',
      tokens: [
        { text: 'All travel expenses', role: 'S', note: 'Chủ ngữ chỉ vật' },
        { text: 'will be reimbursed', role: 'V', note: 'Động từ bị động (will be + V3)' },
        { text: 'within ten business days.', role: 'M', note: 'Cụm giới từ chỉ thời hạn' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-7-1',
        question: 'The broken bicycle ____ by my dad yesterday afternoon.',
        options: ['repaired', 'was repaired', 'is repairing', 'has repaired'],
        correctIndex: 1,
        explanation: 'Chủ ngữ chỉ vật (chiếc xe đạp) + "by my dad" + "yesterday" → bị động quá khứ đơn ("was repaired").',
      },
      {
        id: 'mq-7-2',
        question: 'All packages must ____ before 4:00 PM for same-day delivery.',
        options: ['ship', 'be shipped', 'shipping', 'shipped'],
        correctIndex: 1,
        explanation: 'Bị động với động từ khuyết thiếu: must + be + V3/ed ("be shipped").',
      },
    ],
  },
  {
    id: 'g-8',
    stage: 5,
    title: '18. Danh động từ (V-ing) vs Nguyên mẫu (To-V)',
    level: 'Trung cấp',
    summary:
      'Khi 2 động từ đi liền nhau, động từ thứ 2 phải chia dạng V-ing hoặc To-V tùy theo động từ đứng trước. Ngoài ra, sau MỌI giới từ (in, on, at, for, about, without...) luôn dùng V-ing.',
    formula: 'V + V-ing (enjoy, avoid, finish, postpone, suggest)  |  V + To-V (decide, plan, agree, hope)  |  Giới từ + V-ing',
    memoryTrick: {
      title: 'Mẹo "Sau GIỚI TỪ là ING" & bẫy chữ TO giả dạng',
      rule: 'Thấy in, on, at, for, of, about, without → điền ngay V-ing! Coi chừng cụm "look forward to", "be used to": chữ TO ở đây là giới từ nên sau nó vẫn là V-ing!',
      example: 'Thank you for helping me.  |  I look forward to seeing you.',
    },
    signalWords: [
      'Cụm đi với V-ing: look forward to + V-ing, be used to + V-ing, be interested in + V-ing',
    ],
    usageTip:
      'Một mẹo tư duy: hành động ĐÃ/ĐANG diễn ra hoặc sở thích thường nghiêng về V-ing (enjoy swimming, finish eating); mục tiêu HƯỚNG TỚI TƯƠNG LAI thường dùng To-V (decide to go, plan to buy).',
    keyVocab: [
      { word: 'look forward to', partOfSpeech: 'phrase', meaningVi: 'mong chờ, mong đợi' },
      { word: 'workshop', partOfSpeech: 'noun', meaningVi: 'buổi hội thảo thực hành' },
    ],
    svoBreakdown: {
      sentence: 'We look forward to meeting you at the workshop next week.',
      translation: 'Chúng tôi rất mong được gặp bạn tại buổi hội thảo vào tuần tới.',
      tokens: [
        { text: 'We', role: 'S', note: 'Chủ ngữ' },
        { text: 'look forward to', role: 'V', note: 'Cụm động từ cố định (to là giới từ)' },
        { text: 'meeting you', role: 'O', note: 'Danh động từ (V-ing) đứng sau giới từ to' },
        { text: 'at the workshop next week.', role: 'M', note: 'Trạng ngữ nơi chốn & thời gian' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-8-1',
        question: 'They decided to postpone ____ the new store until autumn.',
        options: ['open', 'to open', 'opening', 'opened'],
        correctIndex: 2,
        explanation: 'Động từ "postpone" luôn đi với V-ing ("postpone opening").',
      },
      {
        id: 'mq-8-2',
        question: 'Thank you for ____ me with my English homework.',
        options: ['help', 'to help', 'helping', 'helped'],
        correctIndex: 2,
        explanation: 'Sau giới từ "for" bắt buộc dùng V-ing → "helping".',
      },
    ],
  },
  {
    id: 'g-9',
    stage: 5,
    title: '19. Mệnh đề quan hệ & Rút gọn (V-ing / V3-ed)',
    level: 'Nâng cao',
    summary:
      'Dùng who (người), which (vật), that (cả hai), whose (sở hữu) để bổ nghĩa cho danh từ. Khi rút gọn mệnh đề quan hệ, ta bỏ who/which và đưa động từ về V-ing (chủ động) hoặc V3/ed (bị động).',
    formula: 'S + [who/which + V] + V chính   →   Rút gọn: S + [V-ing / V3-ed] + V chính',
    memoryTrick: {
      title: 'Quy tắc "1 câu đơn = 1 V chính" & Chủ động ING / Bị động ED',
      rule: 'Thấy câu đã có đủ S và động từ chính ở phía sau → động từ kẹp giữa phải rút gọn: tự làm (chủ động) = V-ing, được làm (bị động) = V3/ed.',
      example: 'The boy sitting (tự ngồi) there is Minh.  |  The cake made (được làm) by mom is yummy.',
    },
    usageTip:
      'WHO thay cho người (trước V), WHICH thay cho vật, WHOSE + Danh từ để chỉ sự sở hữu ("the girl whose dog is cute").',
    keyVocab: [
      { word: 'submit', partOfSpeech: 'verb', meaningVi: 'nộp, đệ trình' },
      { word: 'vital', partOfSpeech: 'adj', meaningVi: 'thiết yếu, cực kỳ quan trọng' },
    ],
    svoBreakdown: {
      sentence: 'The report submitted by the analyst contains vital figures.',
      translation: 'Bản báo cáo được nộp bởi chuyên viên phân tích chứa các số liệu quan trọng.',
      tokens: [
        { text: 'The report', role: 'S', note: 'Chủ ngữ gốc (số ít)' },
        { text: 'submitted by the analyst', role: 'M', note: 'Rút gọn bị động (which was submitted)' },
        { text: 'contains', role: 'V', note: 'Động từ chính chia số ít theo "The report"' },
        { text: 'vital figures.', role: 'O', note: 'Tân ngữ trực tiếp' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-9-1',
        question: 'The woman ____ next to the window is our English teacher.',
        options: ['sits', 'sitting', 'sat', 'is sitting'],
        correctIndex: 1,
        explanation: 'Câu đã có động từ chính "is" ở sau → rút gọn chủ động (who is sitting) thành "sitting".',
      },
      {
        id: 'mq-9-2',
        question: 'Anyone ____ wants to join the club should sign up today.',
        options: ['which', 'whose', 'who', 'whom'],
        correctIndex: 2,
        explanation: 'Thay cho chủ ngữ chỉ người ("Anyone") đứng trước động từ "wants" → dùng "who".',
      },
    ],
  },
  {
    id: 'g-10',
    stage: 5,
    title: '20. Liên từ vs Giới từ nối ý (Although / Despite)',
    level: 'Nâng cao',
    summary:
      'Cùng một nghĩa nhưng khác cấu trúc đi sau: Liên từ (Although, Because, While) cộng với MỆNH ĐỀ (S + V); còn Giới từ (Despite, In spite of, Because of, During) chỉ cộng với CỤM DANH TỪ hoặc V-ing.',
    formula: 'Although / Because + S + V   |   Despite / Because of / Due to + Cụm Danh từ / V-ing',
    memoryTrick: {
      title: 'Mẹo 2 giây: Soi xem phía sau có ĐỘNG TỪ chia thì không!',
      rule: 'Nhìn sau chỗ trống: thấy có S + V đầy đủ → chọn Liên từ (Although / Because). Chỉ thấy Cụm danh từ (không có V chia thì) → chọn Giới từ (Despite / Because of).',
      example: 'Although it rained (có S+V)  =  Despite the rain (chỉ có N).',
    },
    signalWords: [
      'Liên từ (+ S + V): although, even though, because, since, while',
      'Giới từ (+ N / V-ing): despite, in spite of, because of, due to, during',
    ],
    usageTip:
      'Không bao giờ dùng "Despite of" nhé! Chỉ có **Despite** (đứng một mình) hoặc **In spite of** (có of).',
    keyVocab: [
      { word: 'despite', partOfSpeech: 'phrase', meaningVi: 'mặc dù (+ danh từ/V-ing)' },
      { word: 'impressive', partOfSpeech: 'adj', meaningVi: 'ấn tượng' },
    ],
    svoBreakdown: {
      sentence: 'Despite the tight budget, the team delivered an impressive product.',
      translation: 'Mặc dù ngân sách eo hẹp, cả nhóm vẫn hoàn thành một sản phẩm ấn tượng.',
      tokens: [
        { text: 'Despite the tight budget,', role: 'M', note: 'Giới từ Despite + Cụm danh từ (không có V)' },
        { text: 'the team', role: 'S', note: 'Chủ ngữ chính' },
        { text: 'delivered', role: 'V', note: 'Động từ chính' },
        { text: 'an impressive product.', role: 'O', note: 'Tân ngữ trực tiếp' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-10-1',
        question: '____ the heavy rain, hundreds of people attended the outdoor concert.',
        options: ['Although', 'Even though', 'Despite', 'Because'],
        correctIndex: 2,
        explanation: 'Phía sau là cụm danh từ "the heavy rain" (không có S + V) và mang nghĩa tương phản → dùng "Despite".',
      },
      {
        id: 'mq-10-2',
        question: 'We stayed indoors ____ it was snowing heavily.',
        options: ['because of', 'due to', 'because', 'despite'],
        correctIndex: 2,
        explanation: 'Phía sau là một mệnh đề đầy đủ "it was snowing heavily" (S + V) → dùng liên từ "because".',
      },
    ],
  },
  {
    id: 'g-11',
    stage: 5,
    title: '21. Câu điều kiện (Loại 1, 2, 3) & Đảo ngữ lịch sự',
    level: 'Nâng cao',
    summary:
      'Loại 1 cho tình huống có thật ở hiện tại/tương lai; Loại 2 giả định trái với hiện tại; Loại 3 giả định trái với quá khứ. Văn phong trang trọng có thể bỏ "If" và đảo Should / Were / Had lên đầu câu.',
    formula: 'Loại 1: If + HTĐ, will + V  |  Loại 2: If + QKĐ, would + V  |  Loại 3: If + had V3, would have V3',
    memoryTrick: {
      title: 'Bậc thang "LÙI 1 THÌ" cho 3 loại Điều kiện',
      rule: 'Loại 1 (có thật): Hiện tại → will. Loại 2 (ảo ở hiện tại): lùi về Quá khứ → would. Loại 3 (tiếc nuối quá khứ): lùi về Had V3 → would have V3. Bỏ IF thì đảo: Loại 1 = Should, Loại 2 = Were, Loại 3 = Had.',
      example: 'If I were a bird, I would fly. (Loại 2 dùng WERE cho mọi chủ ngữ!).',
    },
    signalWords: ['Đảo ngữ bỏ If: Should you need... (Loại 1), Were I you... (Loại 2), Had we known... (Loại 3)'],
    usageTip:
      'Cụm "Should you have any questions, please contact us" dùng cực hay và chuyên nghiệp khi kết thúc email tiếng Anh!',
    keyVocab: [
      { word: 'further', partOfSpeech: 'adj', meaningVi: 'thêm nữa, sâu hơn' },
      { word: 'assistance', partOfSpeech: 'noun', meaningVi: 'sự hỗ trợ, giúp đỡ' },
    ],
    svoBreakdown: {
      sentence: 'Should you need further assistance, please contact our support desk.',
      translation: 'Nếu bạn cần hỗ trợ thêm, vui lòng liên hệ bàn chăm sóc khách hàng của chúng tôi.',
      tokens: [
        { text: 'Should you need further assistance,', role: 'M', note: 'Đảo ngữ điều kiện loại 1 (thay cho If you need...)' },
        { text: 'please contact', role: 'V', note: 'Câu mệnh lệnh lịch sự' },
        { text: 'our support desk.', role: 'O', note: 'Tân ngữ trực tiếp' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-11-1',
        question: 'If I ____ more free time, I would learn to play the piano.',
        options: ['have', 'had', 'will have', 'would have'],
        correctIndex: 1,
        explanation: 'Mệnh đề chính có "would learn" → câu điều kiện loại 2 → mệnh đề If lùi về Quá khứ đơn ("had").',
      },
      {
        id: 'mq-11-2',
        question: '____ you require any changes to your booking, let us know by Friday.',
        options: ['If', 'Should', 'Were', 'Had'],
        correctIndex: 1,
        explanation: 'Đảo ngữ điều kiện loại 1 với động từ nguyên mẫu "require" → dùng "Should" đứng đầu câu.',
      },
    ],
  },
  {
    id: 'g-12',
    stage: 5,
    title: '22. So sánh (Hơn, Nhất, Kép) & Nhấn mạnh mức độ',
    level: 'Nâng cao',
    summary:
      'Dùng -er/more...than cho so sánh hơn; the -est/the most cho so sánh nhất; as...as cho so sánh bằng. Để nhấn mạnh mức độ hơn nhiều, đặt "much / far / significantly" trước dạng so sánh hơn.',
    formula: 'Hơn: Adj-er / more Adj + than  |  Nhất: the Adj-est / the most Adj  |  Kép: The + hơn, the + hơn',
    memoryTrick: {
      title: 'Ngắn thêm đuôi – Dài thêm MORE/MOST & Cấm dùng "VERY" với so sánh hơn',
      rule: 'Từ ngắn (1 âm tiết: tall, fast) → taller / the tallest. Từ dài (2+ âm tiết: expensive) → more expensive / the most expensive. Muốn nhấn mạnh "hơn nhiều" dùng MUCH / FAR (cấm nói "very faster"!).',
      example: 'much faster (đúng)  ≠  very faster (sai)  |  The earlier, the better (càng sớm càng tốt).',
    },
    signalWords: ['Nhấn mạnh so sánh hơn: much, far, a lot, even, significantly (KHÔNG dùng "very")'],
    usageTip:
      'Nhớ 3 từ bất quy tắc siêu hay gặp: good → better → the best; bad → worse → the worst; far → farther/further → the farthest.',
    keyVocab: [
      { word: 'reliable', partOfSpeech: 'adj', meaningVi: 'đáng tin cậy' },
      { word: 'previous', partOfSpeech: 'adj', meaningVi: 'trước đó' },
    ],
    svoBreakdown: {
      sentence: 'The updated model is much more reliable than the previous version.',
      translation: 'Mẫu nâng cấp đáng tin cậy hơn nhiều so với phiên bản trước.',
      tokens: [
        { text: 'The updated model', role: 'S', note: 'Chủ ngữ số ít' },
        { text: 'is', role: 'V', note: 'Động từ nối' },
        { text: 'much more reliable', role: 'C', note: 'Bổ ngữ so sánh hơn có từ nhấn mạnh "much"' },
        { text: 'than the previous version.', role: 'M', note: 'Vế đối chiếu so sánh' },
      ],
    },
    miniQuiz: [
      {
        id: 'mq-12-1',
        question: 'This new laptop is ____ faster than my old one.',
        options: ['very', 'much', 'more', 'most'],
        correctIndex: 1,
        explanation: 'Trước dạng so sánh hơn ("faster") dùng "much / far / a lot" để nhấn mạnh, không dùng "very" hay "more".',
      },
      {
        id: 'mq-12-2',
        question: 'The earlier we leave, ____ we will arrive.',
        options: ['the sooner', 'sooner', 'the soonest', 'more soon'],
        correctIndex: 0,
        explanation: 'Cấu trúc so sánh kép "càng... càng...": The + so sánh hơn, the + so sánh hơn ("the sooner").',
      },
    ],
  },
];

export const SENTENCE_BUILDER_ITEMS: SentenceBuilderItem[] = [
  {
    id: 'sb-1',
    category: 'Cấu trúc S-V-O',
    promptVi: 'Công ty sẽ hoàn trả toàn bộ chi phí đi lại cho nhân viên.',
    correctTokens: ['The company', 'will reimburse', 'employees', 'for all travel expenses.'],
    explanation:
      'Cấu trúc chuẩn: S (The company) + V (will reimburse) + O (employees) + M (for all travel expenses).',
  },
  {
    id: 'sb-2',
    category: 'Hiện tại hoàn thành',
    promptVi: 'Cô ấy đã sống ở Đà Lạt từ năm 2021.',
    correctTokens: ['She', 'has lived', 'in Da Lat', 'since 2021.'],
    explanation:
      'Có "since 2021" (mốc bắt đầu) → dùng Hiện tại hoàn thành ("has lived").',
  },
  {
    id: 'sb-3',
    category: 'Câu bị động',
    promptVi: 'Sự kiện ngoài trời đã bị hoãn lại do mưa lớn.',
    correctTokens: ['The outdoor event', 'was postponed', 'due to', 'heavy rain.'],
    explanation:
      'Chủ ngữ chỉ vật (The outdoor event) + động từ bị động (was postponed) + cụm giới từ nguyên nhân (due to + N).',
  },
  {
    id: 'sb-4',
    category: 'Động từ nối + Tính từ',
    promptVi: 'Phần mềm mới giúp quy trình xử lý đơn hàng trở nên hiệu quả hơn.',
    correctTokens: ['The new software', 'makes', 'order processing', 'more efficient.'],
    explanation:
      'Cấu trúc: make + O (order processing) + Adj (more efficient). Không dùng trạng từ "efficiently".',
  },
  {
    id: 'sb-5',
    category: 'Quá khứ tiếp diễn',
    promptVi: 'Tôi đang nấu bữa tối thì bạn tôi gõ cửa.',
    correctTokens: ['I', 'was cooking dinner', 'when my friend', 'knocked on the door.'],
    explanation:
      'Hành động dài đang diễn ra ("was cooking") bị hành động ngắn xen vào ("knocked").',
  },
];

export const ERROR_SPOTTING_ITEMS: ErrorSpottingItem[] = [
  {
    id: 'es-1',
    category: 'Hiện tại đơn',
    segments: [
      { id: 'a', text: 'My little brother' },
      { id: 'b', text: "doesn't" },
      { id: 'c', text: 'likes' },
      { id: 'd', text: 'eating green vegetables.' },
    ],
    errorSegmentId: 'c',
    correction: 'like',
    correctionChoices: ['like', 'liking', 'liked'],
    explanation:
      'Đã có trợ động từ "doesn\'t" thì động từ phía sau phải trả về nguyên mẫu ("like"), không thêm "s".',
  },
  {
    id: 'es-2',
    category: 'Phối hợp thì tương lai',
    segments: [
      { id: 'a', text: 'I will call you' },
      { id: 'b', text: 'as soon as' },
      { id: 'c', text: 'the plane will land' },
      { id: 'd', text: 'at the airport.' },
    ],
    errorSegmentId: 'c',
    correction: 'the plane lands',
    correctionChoices: ['the plane lands', 'the plane landed', 'the plane landing'],
    explanation:
      'Sau liên từ thời gian "as soon as" ở ngữ cảnh tương lai KHÔNG dùng "will", phải chia Hiện tại đơn ("the plane lands").',
  },
  {
    id: 'es-3',
    category: 'Hòa hợp Chủ - Vị',
    segments: [
      { id: 'a', text: 'The list of' },
      { id: 'b', text: 'mandatory requirements' },
      { id: 'c', text: 'were sent' },
      { id: 'd', text: 'to all applicants yesterday.' },
    ],
    errorSegmentId: 'c',
    correction: 'was sent',
    correctionChoices: ['was sent', 'have been sent', 'are sending'],
    explanation:
      'Chủ ngữ gốc là "The list" (số ít), còn "of mandatory requirements" chỉ là cụm giới từ phụ → động từ phải chia số ít "was sent".',
  },
  {
    id: 'es-4',
    category: 'Động từ nối + Tính từ',
    segments: [
      { id: 'a', text: 'Despite the tight deadline,' },
      { id: 'b', text: 'the whole team' },
      { id: 'c', text: 'remained calmly' },
      { id: 'd', text: 'and finished the project.' },
    ],
    errorSegmentId: 'c',
    correction: 'remained calm',
    correctionChoices: ['remained calm', 'remaining calm', 'remained calmness'],
    explanation:
      '"Remain" là động từ nối (Linking verb) → đi với Tính từ "calm", không dùng trạng từ "calmly".',
  },
  {
    id: 'es-5',
    category: 'Liên từ vs Giới từ',
    segments: [
      { id: 'a', text: 'Although' },
      { id: 'b', text: 'the heavy traffic,' },
      { id: 'c', text: 'we arrived' },
      { id: 'd', text: 'right on time.' },
    ],
    errorSegmentId: 'a',
    correction: 'Despite',
    correctionChoices: ['Despite', 'Because', 'Even though'],
    explanation:
      'Phía sau là cụm danh từ "the heavy traffic" (không có động từ chia thì) → phải dùng giới từ "Despite" (hoặc In spite of).',
  },
];
