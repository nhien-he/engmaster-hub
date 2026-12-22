export type CommLevel = 'A0' | 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface CommLevelMeta {
  id: CommLevel;
  label: string;
  shortTitle: string;
  description: string;
  defaultRate: number;
  badgeClass: string;
}

export interface TopicVocabWord {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
}

export interface VocabTopicPack {
  id: string;
  title: string;
  description: string;
  words: TopicVocabWord[];
  isCustom?: boolean;
}

export interface ShadowingPhrase {
  id: string;
  en: string;
  vi: string;
  ipaHint: string;
  pronunciationTip: string;
  keyChunk?: {
    phrase: string;
    meaningVi: string;
  };
}

export interface ShadowingPack {
  id: string;
  level: CommLevel;
  title: string;
  situation: string;
  phrases: ShadowingPhrase[];
  isAi?: boolean;
}

export interface RoleplaySuggestion {
  en: string;
  vi: string;
}

export interface RoleplayMessage {
  id: string;
  sender: 'ai' | 'user';
  textEn: string;
  textVi?: string;
  gentleFeedback?: string;
  upgradedSentence?: string;
  suggestions?: RoleplaySuggestion[];
}

export interface RoleplayScenario {
  id: string;
  level: CommLevel;
  title: string;
  aiRole: string;
  userGoalVi: string;
  openingEn: string;
  openingVi: string;
  starterSuggestions: RoleplaySuggestion[];
  isAi?: boolean;
}

export interface CommSavedState {
  selectedLevel: CommLevel;
  customVocabTopics?: VocabTopicPack[];
  extraWordsByTopicId?: Record<string, TopicVocabWord[]>;
  learnedTopicWordIds?: string[];
  aiShadowingPacks: ShadowingPack[];
  extraPhrasesByPackId: Record<string, ShadowingPhrase[]>;
  aiRoleplayScenarios: RoleplayScenario[];
  masteredPhraseIds: string[];
  phraseBestScores: Record<string, number>;
  roleplayHistories: Record<string, RoleplayMessage[]>;
  completedTurns: number;
}

export const COMM_STORAGE_KEY = 'engmaster_comm_lab_v1';

export const COMM_LEVELS: CommLevelMeta[] = [
  {
    id: 'A0',
    label: 'Cấp 0 • Từ số 0',
    shortTitle: 'Nhập môn (A0)',
    description: 'Câu siêu ngắn 3–6 từ, đọc chậm 0.78x, mở sẵn dịch & gợi ý nói theo.',
    defaultRate: 0.78,
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  {
    id: 'A1',
    label: 'Cấp 1 • Cơ bản',
    shortTitle: 'Đời sống (A1)',
    description: 'Giao tiếp hằng ngày quen thuộc (gọi món, mua sắm, hỏi đường), đọc 0.85x.',
    defaultRate: 0.85,
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  {
    id: 'A2',
    label: 'Cấp 2 • Phản xạ',
    shortTitle: 'Công sở (A2)',
    description: 'Tập nói câu ghép, nêu lý do ngắn và trao đổi công việc, đọc 0.95x.',
    defaultRate: 0.95,
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    id: 'B1',
    label: 'Cấp 3 • Tự tin',
    shortTitle: 'Phỏng vấn (B1)',
    description: 'Tốc độ tự nhiên 1.0x, rèn phỏng vấn và trình bày ý tưởng mạch lạc.',
    defaultRate: 1.0,
    badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  },
  {
    id: 'B2',
    label: 'Cấp 4 • Thành thạo',
    shortTitle: 'Đàm phán (B2)',
    description: 'Phản biện lịch sự, thương lượng deadline, giải quyết sự cố, đọc 1.05x.',
    defaultRate: 1.05,
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    id: 'C1',
    label: 'Cấp 5 • Chuyên sâu',
    shortTitle: 'Bản xứ (C1)',
    description: 'Thuyết trình chiến lược, dùng idioms & sắc thái tinh tế, tốc độ 1.1x.',
    defaultRate: 1.1,
    badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
];

export const SHADOWING_PACKS_SAMPLE: ShadowingPack[] = [
  {
    id: 'sh-a0-1',
    level: 'A0',
    title: 'Chào hỏi & Tự giới thiệu siêu đơn giản',
    situation: 'Gặp gỡ người mới lần đầu — dùng những mẫu câu ngắn nhất để mở lời không ngại.',
    phrases: [
      {
        id: 'sh-a0-1-p1',
        en: 'Hi, nice to meet you.',
        vi: 'Chào bạn, rất vui được gặp bạn.',
        ipaHint: '/haɪ, naɪs tuː miːt juː/',
        pronunciationTip: 'Nhấn nhẹ vào "nice" và "meet", nối nhẹ "meet you" nghe mềm hơn.',
        keyChunk: { phrase: 'nice to meet you', meaningVi: 'rất vui được gặp bạn' },
      },
      {
        id: 'sh-a0-1-p2',
        en: 'My name is Linh.',
        vi: 'Tên tôi là Linh.',
        ipaHint: '/maɪ neɪm ɪz lɪŋ/',
        pronunciationTip: 'Đọc rõ âm /m/ ở cuối chữ "name" trước khi nối sang "is".',
        keyChunk: { phrase: 'My name is', meaningVi: 'Tên tôi là' },
      },
      {
        id: 'sh-a0-1-p3',
        en: 'I am a student.',
        vi: 'Tôi là sinh viên.',
        ipaHint: '/aɪ æm ə ˈstjuːdənt/',
        pronunciationTip: 'Có thể đọc gọn "I am" thành "I’m" (/aɪm/) cho tự nhiên.',
        keyChunk: { phrase: 'I am a student', meaningVi: 'Tôi là sinh viên' },
      },
      {
        id: 'sh-a0-1-p4',
        en: 'Sorry, please speak slowly.',
        vi: 'Xin lỗi, vui lòng nói chậm lại chút nhé.',
        ipaHint: '/ˈsɒri, pliːz spiːk ˈsloʊli/',
        pronunciationTip: 'Câu "cứu cánh" quan trọng nhất cho người mới! Nhấn vào "slowly".',
        keyChunk: { phrase: 'speak slowly', meaningVi: 'nói chậm lại' },
      },
      {
        id: 'sh-a0-1-p5',
        en: 'Thank you very much.',
        vi: 'Cảm ơn bạn rất nhiều.',
        ipaHint: '/θæŋk juː ˈveri mʌtʃ/',
        pronunciationTip: 'Đặt đầu lưỡi giữa hai răng cho âm "th" ở chữ "Thank".',
        keyChunk: { phrase: 'Thank you very much', meaningVi: 'Cảm ơn rất nhiều' },
      },
    ],
  },
  {
    id: 'sh-a0-2',
    level: 'A0',
    title: 'Giao tiếp hằng ngày với bạn bè',
    situation: 'Những câu hỏi thăm, rủ rê ngắn dùng được mỗi ngày.',
    phrases: [
      {
        id: 'sh-a0-2-p1',
        en: 'How are you today?',
        vi: 'Hôm nay bạn thế nào?',
        ipaHint: '/haʊ ɑːr juː təˈdeɪ/',
        pronunciationTip: 'Nhấn nhẹ vào "How" và "today", ngữ điệu thân thiện.',
        keyChunk: { phrase: 'How are you today?', meaningVi: 'Hôm nay bạn khỏe không?' },
      },
      {
        id: 'sh-a0-2-p2',
        en: 'I am fine, thank you.',
        vi: 'Mình khỏe, cảm ơn bạn.',
        ipaHint: '/aɪ æm faɪn, θæŋk juː/',
        pronunciationTip: 'Đọc rõ âm /n/ ở cuối chữ "fine".',
        keyChunk: { phrase: 'I am fine', meaningVi: 'Tôi ổn / Tôi khỏe' },
      },
      {
        id: 'sh-a0-2-p3',
        en: 'It is sunny and cool today.',
        vi: 'Hôm nay trời có nắng và mát mẻ.',
        ipaHint: '/ɪt ɪz ˈsʌni ænd kuːl təˈdeɪ/',
        pronunciationTip: 'Nối nhẹ "It is" thành "It’s" cho tự nhiên hơn.',
        keyChunk: { phrase: 'sunny and cool', meaningVi: 'có nắng và mát mẻ' },
      },
      {
        id: 'sh-a0-2-p4',
        en: 'See you tomorrow!',
        vi: 'Hẹn gặp lại bạn ngày mai nhé!',
        ipaHint: '/siː juː təˈmɒroʊ/',
        pronunciationTip: 'Nhấn vào âm tiết thứ 2 của "to-MOR-row".',
        keyChunk: { phrase: 'See you tomorrow', meaningVi: 'Hẹn gặp ngày mai' },
      },
    ],
  },
  {
    id: 'sh-a0-3',
    level: 'A0',
    title: 'Hỏi giờ & Sinh hoạt hằng ngày',
    situation: 'Nói chuyện về giờ giấc, thứ ngày và thói quen trong ngày.',
    phrases: [
      {
        id: 'sh-a0-3-p1',
        en: 'What time is it now?',
        vi: 'Bây giờ là mấy giờ rồi?',
        ipaHint: '/wɒt taɪm ɪz ɪt naʊ/',
        pronunciationTip: 'Nối mượt "is it" thành "i-zit".',
        keyChunk: { phrase: 'What time is it?', meaningVi: 'Mấy giờ rồi?' },
      },
      {
        id: 'sh-a0-3-p2',
        en: 'I wake up at seven.',
        vi: 'Tôi thức dậy lúc bảy giờ.',
        ipaHint: '/aɪ weɪk ʌp æt ˈsevn/',
        pronunciationTip: 'Nối âm "wake up" thành "way-kup".',
        keyChunk: { phrase: 'wake up', meaningVi: 'thức dậy' },
      },
      {
        id: 'sh-a0-3-p3',
        en: 'I go to school on Monday.',
        vi: 'Tôi đi học vào thứ Hai.',
        ipaHint: '/aɪ ɡoʊ tuː skuːl ɒn ˈmʌndeɪ/',
        pronunciationTip: 'Luôn dùng giới từ "on" trước thứ trong tuần.',
        keyChunk: { phrase: 'go to school', meaningVi: 'đi học' },
      },
      {
        id: 'sh-a0-3-p4',
        en: 'Time to go home.',
        vi: 'Đến giờ về nhà rồi.',
        ipaHint: '/taɪm tuː ɡoʊ hoʊm/',
        pronunciationTip: 'Khép môi nhẹ ở âm /m/ cuối chữ "time" và "home".',
        keyChunk: { phrase: 'go home', meaningVi: 'về nhà' },
      },
    ],
  },
  {
    id: 'sh-a1-1',
    level: 'A1',
    title: 'Gọi đồ uống & Thanh toán tại quán cà phê',
    situation: 'Tình huống thực tế dễ gặp nhất khi đi du lịch hoặc quán nước nước ngoài.',
    phrases: [
      {
        id: 'sh-a1-1-p1',
        en: 'Can I have an iced coffee, please?',
        vi: 'Cho tôi một ly cà phê đá nhé?',
        ipaHint: '/kæn aɪ hæv ən aɪst ˈkɒfi, pliːz/',
        pronunciationTip: 'Cụm "Can I have..." lịch sự và tự nhiên hơn "I want...".',
        keyChunk: { phrase: 'Can I have ... please?', meaningVi: 'Cho tôi gọi ... nhé?' },
      },
      {
        id: 'sh-a1-1-p2',
        en: 'Less sugar and less ice, please.',
        vi: 'Cho ít đường và ít đá nhé.',
        ipaHint: '/les ˈʃʊɡər ænd les aɪs, pliːz/',
        pronunciationTip: 'Bật rõ âm /s/ cuối chữ "less" và "ice".',
        keyChunk: { phrase: 'less sugar', meaningVi: 'ít đường' },
      },
      {
        id: 'sh-a1-1-p3',
        en: 'How much is it in total?',
        vi: 'Tổng cộng hết bao nhiêu tiền vậy?',
        ipaHint: '/haʊ mʌtʃ ɪz ɪt ɪn ˈtoʊtl/',
        pronunciationTip: 'Nối nhẹ "is it" nghe liền mạch thành "i-zit".',
        keyChunk: { phrase: 'in total', meaningVi: 'tổng cộng' },
      },
      {
        id: 'sh-a1-1-p4',
        en: 'Can I pay by card?',
        vi: 'Tôi thanh toán bằng thẻ được không?',
        ipaHint: '/kæn aɪ peɪ baɪ kɑːrd/',
        pronunciationTip: 'Lên giọng nhẹ ở cuối câu hỏi Yes/No.',
        keyChunk: { phrase: 'pay by card', meaningVi: 'thanh toán bằng thẻ' },
      },
    ],
  },
  {
    id: 'sh-a1-2',
    level: 'A1',
    title: 'Đi mua sắm & Hỏi giá',
    situation: 'Hỏi giá tiền, chọn màu sắc và cỡ đồ khi đi cửa hàng.',
    phrases: [
      {
        id: 'sh-a1-2-p1',
        en: 'How much is this T-shirt?',
        vi: 'Chiếc áo thun này bao nhiêu tiền vậy?',
        ipaHint: '/haʊ mʌtʃ ɪz ðɪs ˈtiːʃɜːrt/',
        pronunciationTip: 'Nhấn vào "How much" và "T-shirt".',
        keyChunk: { phrase: 'How much is this?', meaningVi: 'Cái này bao nhiêu tiền?' },
      },
      {
        id: 'sh-a1-2-p2',
        en: 'Do you have this in black?',
        vi: 'Bạn có mẫu này màu đen không?',
        ipaHint: '/duː juː hæv ðɪs ɪn blæk/',
        pronunciationTip: 'Dùng "in + màu sắc" để hỏi màu khác (in blue, in white...).',
        keyChunk: { phrase: 'in black', meaningVi: 'phiên bản màu đen' },
      },
      {
        id: 'sh-a1-2-p3',
        en: 'Can I try it on?',
        vi: 'Tôi có thể mặc thử nó không?',
        ipaHint: '/kæn aɪ traɪ ɪt ɒn/',
        pronunciationTip: 'Nối mượt "try it on" nghe rất tự nhiên.',
        keyChunk: { phrase: 'try it on', meaningVi: 'mặc/mang thử' },
      },
      {
        id: 'sh-a1-2-p4',
        en: 'I will take this one, please.',
        vi: 'Tôi sẽ lấy cái này nhé.',
        ipaHint: '/aɪ wɪl teɪk ðɪs wʌn, pliːz/',
        pronunciationTip: 'Mẫu câu chốt mua ngắn gọn, lịch sự.',
        keyChunk: { phrase: 'I will take this one', meaningVi: 'Tôi lấy cái này' },
      },
    ],
  },
  {
    id: 'sh-a1-3',
    level: 'A1',
    title: 'Hỏi đường & Bắt xe di chuyển',
    situation: 'Hỏi đường tới địa điểm gần đó hoặc đi taxi/xe buýt.',
    phrases: [
      {
        id: 'sh-a1-3-p1',
        en: 'Excuse me, where is the nearest bus stop?',
        vi: 'Xin lỗi, trạm xe buýt gần nhất ở đâu ạ?',
        ipaHint: '/ɪkˈskjuːz miː, wer ɪz ðə ˈnɪrɪst bʌs stɒp/',
        pronunciationTip: 'Mở đầu bằng "Excuse me" khi muốn nhờ người lạ giúp.',
        keyChunk: { phrase: 'Excuse me', meaningVi: 'Xin lỗi cho tôi hỏi' },
      },
      {
        id: 'sh-a1-3-p2',
        en: 'Go straight ahead and turn left.',
        vi: 'Đi thẳng phía trước rồi rẽ trái.',
        ipaHint: '/ɡoʊ streɪt əˈhed ænd tɜːrn left/',
        pronunciationTip: 'Đọc rõ "straight" (/streɪt/) và âm /t/ ở cuối "left".',
        keyChunk: { phrase: 'go straight ahead', meaningVi: 'đi thẳng về phía trước' },
      },
      {
        id: 'sh-a1-3-p3',
        en: 'Is it far from here?',
        vi: 'Từ đây tới đó có xa không?',
        ipaHint: '/ɪz ɪt fɑːr frɒm hɪr/',
        pronunciationTip: 'Lên giọng ở cuối câu hỏi Yes/No.',
        keyChunk: { phrase: 'far from here', meaningVi: 'xa chỗ này' },
      },
      {
        id: 'sh-a1-3-p4',
        en: 'Please drop me off at the main gate.',
        vi: 'Vui lòng cho tôi xuống ở cổng chính nhé.',
        ipaHint: '/pliːz drɒp miː ɒf æt ðə meɪn ɡeɪt/',
        pronunciationTip: 'Cụm "drop me off" cực kỳ hữu ích khi đi xe công nghệ/taxi.',
        keyChunk: { phrase: 'drop me off', meaningVi: 'cho tôi xuống xe' },
      },
    ],
  },
  {
    id: 'sh-a2-1',
    level: 'A2',
    title: 'Trao đổi công việc & Hẹn lịch họp nhóm',
    situation: 'Mẫu câu công sở gọn gàng, dùng tốt cả trong giao tiếp lẫn TOEIC Speaking.',
    phrases: [
      {
        id: 'sh-a2-1-p1',
        en: 'Do you have a minute to talk?',
        vi: 'Bạn có rảnh một phút để trao đổi không?',
        ipaHint: '/duː juː hæv ə ˈmɪnɪt tuː tɔːk/',
        pronunciationTip: 'Đọc "minute" là /ˈmɪnɪt/ (không đọc là mai-nút).',
        keyChunk: { phrase: 'have a minute', meaningVi: 'rảnh một chút' },
      },
      {
        id: 'sh-a2-1-p2',
        en: 'I will finish the report by Friday afternoon.',
        vi: 'Tôi sẽ hoàn thành báo cáo trước chiều thứ Sáu.',
        ipaHint: '/aɪ wɪl ˈfɪnɪʃ ðə rɪˈpɔːrt baɪ ˈfraɪdeɪ ˌæftərˈnuːn/',
        pronunciationTip: 'Nhấn mạnh "finish", "report" và mốc thời gian "Friday".',
        keyChunk: { phrase: 'by Friday afternoon', meaningVi: 'trước chiều thứ Sáu' },
      },
      {
        id: 'sh-a2-1-p3',
        en: 'Could you send me the updated file?',
        vi: 'Bạn gửi cho tôi tệp đã cập nhật được không?',
        ipaHint: '/kʊd juː send miː ði ʌpˈdeɪtɪd faɪl/',
        pronunciationTip: '"Could you" nghe trang trọng và mềm mại hơn "Can you".',
        keyChunk: { phrase: 'updated file', meaningVi: 'tệp đã cập nhật' },
      },
      {
        id: 'sh-a2-1-p4',
        en: 'Let me check my schedule and get back to you.',
        vi: 'Để tôi kiểm tra lịch rồi báo lại bạn nhé.',
        ipaHint: '/let miː tʃek maɪ ˈskedʒuːl ænd ɡet bæk tuː juː/',
        pronunciationTip: 'Cụm "get back to you" (báo lại cho bạn) cực kỳ phổ biến ở văn phòng.',
        keyChunk: { phrase: 'get back to you', meaningVi: 'liên hệ/báo lại cho bạn' },
      },
    ],
  },
  {
    id: 'sh-a2-2',
    level: 'A2',
    title: 'Đặt phòng khách sạn & Nhận phòng',
    situation: 'Tình huống khi đi công tác hoặc du lịch tự túc.',
    phrases: [
      {
        id: 'sh-a2-2-p1',
        en: 'I have a reservation under the name Nhien.',
        vi: 'Tôi có đặt phòng trước dưới tên Nhiên.',
        ipaHint: '/aɪ hæv ə ˌrezərˈveɪʃn ˈʌndər ðə neɪm/',
        pronunciationTip: 'Nhấn vào âm tiết thứ 3 của "reser-VA-tion".',
        keyChunk: { phrase: 'have a reservation', meaningVi: 'có đặt chỗ trước' },
      },
      {
        id: 'sh-a2-2-p2',
        en: 'Is breakfast included in the room rate?',
        vi: 'Giá phòng đã bao gồm bữa sáng chưa ạ?',
        ipaHint: '/ɪz ˈbrekfəst ɪnˈkluːdɪd ɪn ðə ruːm reɪt/',
        pronunciationTip: 'Đọc "breakfast" là /ˈbrekfəst/ (không đọc "brếch-phát").',
        keyChunk: { phrase: 'included in', meaningVi: 'đã bao gồm trong' },
      },
      {
        id: 'sh-a2-2-p3',
        en: 'What is the Wi-Fi password, please?',
        vi: 'Cho tôi hỏi mật khẩu Wi-Fi là gì ạ?',
        ipaHint: '/wɒt ɪz ðə ˈwaɪfaɪ ˈpæswɜːrd, pliːz/',
        pronunciationTip: 'Câu cực kỳ thực tế ngay khi vừa nhận chìa khóa phòng.',
        keyChunk: { phrase: 'Wi-Fi password', meaningVi: 'mật khẩu Wi-Fi' },
      },
      {
        id: 'sh-a2-2-p4',
        en: 'Could I have a late check-out tomorrow?',
        vi: 'Ngày mai tôi có thể trả phòng muộn hơn chút không?',
        ipaHint: '/kʊd aɪ hæv ə leɪt tʃek aʊt təˈmɒroʊ/',
        pronunciationTip: 'Nối nhẹ "check out" thành "che-kout".',
        keyChunk: { phrase: 'late check-out', meaningVi: 'trả phòng muộn' },
      },
    ],
  },
  {
    id: 'sh-b1-1',
    level: 'B1',
    title: 'Phỏng vấn xin việc & Nêu quan điểm mạch lạc',
    situation: 'Cách trả lời tự tin, có cấu trúc rõ ràng khi phỏng vấn hoặc thuyết trình.',
    phrases: [
      {
        id: 'sh-b1-1-p1',
        en: 'I am passionate about building practical software solutions.',
        vi: 'Tôi rất đam mê việc xây dựng các giải pháp phần mềm thực tế.',
        ipaHint: '/aɪ æm ˈpæʃənət əˈbaʊt ˈbɪldɪŋ ˈpræktɪkl ˈsɒftwer səˈluːʃnz/',
        pronunciationTip: 'Ngắt nhịp nhẹ sau "about", nhấn vào "passionate" và "practical".',
        keyChunk: { phrase: 'be passionate about', meaningVi: 'đam mê điều gì' },
      },
      {
        id: 'sh-b1-1-p2',
        en: 'One of my key strengths is learning new tools quickly.',
        vi: 'Một trong những điểm mạnh chính của tôi là học công cụ mới rất nhanh.',
        ipaHint: '/wʌn əv maɪ kiː streŋθs ɪz ˈlɜːrnɪŋ njuː tuːlz ˈkwɪkli/',
        pronunciationTip: 'Chú ý đuôi "strengths" (/streŋθs/), bật nhẹ âm /s/ cuối.',
        keyChunk: { phrase: 'key strengths', meaningVi: 'những điểm mạnh chính' },
      },
      {
        id: 'sh-b1-1-p3',
        en: 'That is a great point, and I would also like to add one idea.',
        vi: 'Đó là một ý rất hay, và tôi cũng muốn bổ sung thêm một ý tưởng.',
        ipaHint: '/ðæt ɪz ə ɡreɪt pɔɪnt, ænd aɪ wʊd ˈɔːlsoʊ laɪk tuː æd wʌn aɪˈdɪə/',
        pronunciationTip: 'Mẫu câu chuyển ý cực lịch sự trong họp nhóm hoặc phản biện.',
        keyChunk: { phrase: 'I would like to add', meaningVi: 'Tôi muốn bổ sung thêm' },
      },
    ],
  },
  {
    id: 'sh-b2-1',
    level: 'B2',
    title: 'Đàm phán tiến độ & Phản biện chuyên nghiệp',
    situation: 'Dùng trong cuộc họp với khách hàng hoặc quản lý khi cần thương lượng khéo léo.',
    phrases: [
      {
        id: 'sh-b2-1-p1',
        en: 'I completely understand the urgency, though we need two extra days to guarantee quality.',
        vi: 'Tôi hoàn toàn hiểu tính cấp bách, tuy nhiên chúng tôi cần thêm 2 ngày để đảm bảo chất lượng.',
        ipaHint: '/aɪ kəmˈpliːtli ˌʌndərˈstænd ði ˈɜːrdʒənsi, ðoʊ wiː niːd tuː ˈekstrə deɪz tuː ˌɡærənˈtiː ˈkwɒləti/',
        pronunciationTip: 'Ngắt nghỉ rõ trước "though", hạ giọng chắc chắn ở "guarantee quality".',
        keyChunk: { phrase: 'understand the urgency', meaningVi: 'hiểu tính cấp bách' },
      },
      {
        id: 'sh-b2-1-p2',
        en: 'To find a middle ground, we could launch the core features first and add the rest next week.',
        vi: 'Để tìm điểm chung, chúng ta có thể ra mắt tính năng cốt lõi trước rồi bổ sung phần còn lại vào tuần sau.',
        ipaHint: '/tuː faɪnd ə ˈmɪdl ɡraʊnd, wiː kʊd lɔːntʃ ðə kɔːr ˈfiːtʃərz fɜːrst/',
        pronunciationTip: 'Cụm "find a middle ground" nghe rất chuyên nghiệp khi đàm phán.',
        keyChunk: { phrase: 'find a middle ground', meaningVi: 'tìm giải pháp dung hòa' },
      },
      {
        id: 'sh-b2-1-p3',
        en: 'From a technical perspective, that approach might create bottlenecks as traffic grows.',
        vi: 'Dưới góc độ kỹ thuật, cách tiếp cận đó có thể tạo ra nút thắt cổ chai khi lưu lượng tăng.',
        ipaHint: '/frɒm ə ˈteknɪkl pərˈspektɪv, ðæt əˈproʊtʃ maɪt kriˈeɪt ˈbɒtlneks/',
        pronunciationTip: 'Nhấn vào "technical perspective" và "bottlenecks" để tăng sức nặng lập luận.',
        keyChunk: { phrase: 'from a technical perspective', meaningVi: 'dưới góc độ kỹ thuật' },
      },
    ],
  },
  {
    id: 'sh-c1-1',
    level: 'C1',
    title: 'Thuyết trình chiến lược & Sắc thái bản xứ',
    situation: 'Dẫn dắt cuộc họp cấp cao, bảo vệ giải pháp và xử lý câu hỏi hóc búa tự nhiên.',
    phrases: [
      {
        id: 'sh-c1-1-p1',
        en: 'While the upfront investment looks steep, the long-term payoff far outweighs the initial risk.',
        vi: 'Mặc dù khoản đầu tư ban đầu trông khá cao, lợi ích dài hạn vượt xa rủi ro bước đầu.',
        ipaHint: '/waɪl ði ˈʌpfrʌnt ɪnˈvestmənt lʊks stiːp, ðə lɒŋ tɜːrm ˈpeɪɒf fɑːr aʊtˈweɪz ði ɪˈnɪʃl rɪsk/',
        pronunciationTip: 'Lên nhẹ ở vế "looks steep", giữ nhịp vững và nhấn mạnh vào "far outweighs".',
        keyChunk: { phrase: 'far outweigh', meaningVi: 'vượt xa (lợi ích so với rủi ro)' },
      },
      {
        id: 'sh-c1-1-p2',
        en: 'Let me play devil’s advocate for a second—what happens if user adoption stalls in quarter two?',
        vi: 'Cho phép tôi đóng vai người phản biện một chút—điều gì sẽ xảy ra nếu tỷ lệ người dùng chững lại vào quý 2?',
        ipaHint: '/let miː pleɪ ˈdevlz ˈædvəkət fɔːr ə ˈsekənd/',
        pronunciationTip: 'Thành ngữ "play devil’s advocate" dùng để phản biện giả định mà không gây mất lòng.',
        keyChunk: { phrase: "play devil's advocate", meaningVi: 'đặt câu hỏi phản biện giả định' },
      },
      {
        id: 'sh-c1-1-p3',
        en: 'To put it in a nutshell, streamlining this workflow will cut turnaround time nearly in half.',
        vi: 'Nói ngắn gọn lại, tinh gọn quy trình này sẽ cắt giảm gần một nửa thời gian xử lý.',
        ipaHint: '/tuː pʊt ɪt ɪn ə ˈnʌtʃel, ˈstriːmlaɪnɪŋ ðɪs ˈwɜːrkfloʊ wɪl kʌt ˈtɜːrnəraʊnd taɪm/',
        pronunciationTip: 'Nối mượt "put it in a" như người bản xứ, nhấn vào "streamlining" và "in half".',
        keyChunk: { phrase: 'in a nutshell', meaningVi: 'tóm gọn lại là' },
      },
    ],
  },
];

export const ROLEPLAY_SCENARIOS_SAMPLE: RoleplayScenario[] = [
  {
    id: 'rp-a0-1',
    level: 'A0',
    title: 'Làm quen người bạn mới',
    aiRole: 'Alex — Người bạn thân thiện ở câu lạc bộ tiếng Anh',
    userGoalVi: 'Chào lại, nói tên của bạn và hỏi thăm ngắn gọn (1 câu ngắn mỗi lượt là đủ!).',
    openingEn: 'Hi there! I am Alex. What is your name?',
    openingVi: 'Chào bạn! Mình là Alex. Bạn tên là gì vậy?',
    starterSuggestions: [
      { en: 'Hi Alex! My name is Nhien.', vi: 'Chào Alex! Tên mình là Nhiên.' },
      { en: 'Hello! I am Nhien. Nice to meet you.', vi: 'Xin chào! Mình là Nhiên. Rất vui được gặp bạn.' },
      { en: 'Hi! Call me Nhien. How are you?', vi: 'Chào! Cứ gọi mình là Nhiên. Bạn khỏe không?' },
    ],
  },
  {
    id: 'rp-a0-2',
    level: 'A0',
    title: 'Trò chuyện hằng ngày & Sở thích cuối tuần',
    aiRole: 'Mia — Bạn cùng lớp thân thiện',
    userGoalVi: 'Kể 1–2 việc bạn thích làm vào cuối tuần hoặc hỏi ngược lại Mia.',
    openingEn: 'Hey! Tomorrow is Saturday. What do you like to do on the weekend?',
    openingVi: 'Chào bạn! Ngày mai là thứ Bảy rồi. Cuối tuần bạn thích làm gì?',
    starterSuggestions: [
      { en: 'I like listening to music and drinking coffee.', vi: 'Mình thích nghe nhạc và uống cà phê.' },
      { en: 'I usually stay home and watch movies.', vi: 'Mình thường ở nhà và xem phim.' },
      { en: 'I like going out with friends. What about you?', vi: 'Mình thích đi chơi với bạn bè. Còn bạn thì sao?' },
    ],
  },
  {
    id: 'rp-a1-1',
    level: 'A1',
    title: 'Gọi đồ uống ở quán cà phê',
    aiRole: 'Emma — Nhân viên pha chế (Barista) thân thiện',
    userGoalVi: 'Chọn 1 món đồ uống, yêu cầu ít đường/đá hoặc cỡ ly và hỏi giá tiền.',
    openingEn: 'Good morning! Welcome to Sunny Cafe. What can I get for you today?',
    openingVi: 'Chào buổi sáng! Chào mừng bạn đến Sunny Cafe. Hôm nay bạn muốn gọi món gì ạ?',
    starterSuggestions: [
      { en: 'Can I have an iced milk coffee, please?', vi: 'Cho mình một ly cà phê sữa đá nhé?' },
      { en: 'I would like a green tea with less sugar.', vi: 'Mình muốn một ly trà xanh ít đường.' },
      { en: 'What drinks do you recommend?', vi: 'Quán có món nào ngon gợi ý giúp mình không?' },
    ],
  },
  {
    id: 'rp-a1-2',
    level: 'A1',
    title: 'Đi mua sắm quần áo & Hỏi giá',
    aiRole: 'Liam — Nhân viên cửa hàng thời trang',
    userGoalVi: 'Hỏi tìm 1 món đồ, chọn màu sắc yêu thích và hỏi giá tiền.',
    openingEn: 'Hello! Welcome to our store. Are you looking for anything special today?',
    openingVi: 'Xin chào! Chào mừng bạn đến cửa hàng. Hôm nay bạn đang tìm món đồ nào vậy?',
    starterSuggestions: [
      { en: 'I am looking for a black jacket.', vi: 'Mình đang tìm một chiếc áo khoác màu đen.' },
      { en: 'How much is this blue T-shirt?', vi: 'Chiếc áo thun màu xanh dương này giá bao nhiêu?' },
      { en: 'Do you have a smaller size?', vi: 'Bạn có cỡ nhỏ hơn không?' },
    ],
  },
  {
    id: 'rp-a2-1',
    level: 'A2',
    title: 'Hẹn lịch họp nhóm với đồng nghiệp',
    aiRole: 'David — Đồng nghiệp cùng nhóm dự án',
    userGoalVi: 'Thống nhất thời gian họp ngày mai và hỏi cần chuẩn bị tài liệu gì.',
    openingEn: 'Hey! Are you free tomorrow afternoon to review our project slides together?',
    openingVi: 'Chào bạn! Chiều mai bạn có rảnh để cùng xem lại slide dự án không?',
    starterSuggestions: [
      { en: 'Yes, I am free after 2 P.M. Does 3 o’clock work?', vi: 'Có, mình rảnh sau 2 giờ chiều. 3 giờ có tiện không?' },
      { en: 'I have a class at 2, so how about 4 P.M.?', vi: 'Mình có tiết lúc 2 giờ, vậy 4 giờ chiều được không?' },
      { en: 'Sure! What should I prepare before the meeting?', vi: 'Chắc chắn rồi! Mình cần chuẩn bị gì trước buổi họp?' },
    ],
  },
  {
    id: 'rp-a2-2',
    level: 'A2',
    title: 'Nhận phòng tại khách sạn',
    aiRole: 'Hannah — Lễ tân khách sạn Pine View',
    userGoalVi: 'Xác nhận đặt phòng, hỏi giờ ăn sáng và mật khẩu Wi-Fi.',
    openingEn: 'Good afternoon! Welcome to Pine View Hotel. How may I help you today?',
    openingVi: 'Chào buổi chiều! Chào mừng quý khách đến khách sạn Pine View. Tôi có thể giúp gì cho bạn?',
    starterSuggestions: [
      { en: 'Hi, I have a reservation under the name Nhien.', vi: 'Chào bạn, tôi có đặt phòng dưới tên Nhiên.' },
      { en: 'Is breakfast included in my booking?', vi: 'Đặt phòng của tôi có bao gồm bữa sáng không?' },
      { en: 'Could you tell me the Wi-Fi password?', vi: 'Bạn cho tôi xin mật khẩu Wi-Fi được không?' },
    ],
  },
  {
    id: 'rp-b1-1',
    level: 'B1',
    title: 'Phỏng vấn vị trí Thực tập sinh IT',
    aiRole: 'Ms. Sarah — Quản lý Tuyển dụng công ty công nghệ',
    userGoalVi: 'Giới thiệu ngắn về bản thân, chuyên ngành và một dự án bạn tự hào.',
    openingEn: 'Thanks for coming today! To start off, could you tell me a little bit about yourself and your background?',
    openingVi: 'Cảm ơn bạn đã đến hôm nay! Để bắt đầu, bạn có thể giới thiệu đôi chút về bản thân và nền tảng học tập của mình không?',
    starterSuggestions: [
      {
        en: 'Thank you for having me. I am a third-year IT student passionate about web development.',
        vi: 'Cảm ơn chị đã dành thời gian. Em là sinh viên năm 3 ngành CNTT, rất đam mê phát triển web.',
      },
      {
        en: 'I recently built a web app to help learners practice English vocabulary and TOEIC skills.',
        vi: 'Gần đây em vừa xây dựng một ứng dụng web giúp người học luyện từ vựng và kỹ năng TOEIC.',
      },
      {
        en: 'I enjoy solving practical problems with code and learning new frameworks quickly.',
        vi: 'Em thích giải quyết các vấn đề thực tế bằng lập trình và học công nghệ mới nhanh.',
      },
    ],
  },
  {
    id: 'rp-b2-1',
    level: 'B2',
    title: 'Đàm phán gia hạn deadline với khách hàng',
    aiRole: 'Mr. Daniel — Khách hàng muốn đẩy nhanh lịch bàn giao sản phẩm',
    userGoalVi: 'Giải thích lý do kỹ thuật cần thêm thời gian và đề xuất phương án bàn giao theo từng phần để đôi bên cùng yên tâm.',
    openingEn: 'Hi, we just moved our marketing launch forward by four days. Is there any chance your team can deliver the complete web portal by this Friday instead of next Tuesday?',
    openingVi: 'Chào bạn, bên mình vừa đẩy lịch ra mắt chiến dịch sớm hơn 4 ngày. Nhóm bạn có thể bàn giao trọn bộ cổng web vào thứ Sáu này thay vì thứ Ba tuần sau được không?',
    starterSuggestions: [
      {
        en: 'I understand the launch is critical, though compressing testing into two days could risk bugs in production.',
        vi: 'Mình hiểu đợt ra mắt rất quan trọng, nhưng nén khâu kiểm thử xuống 2 ngày có thể gây lỗi khi chạy thật.',
      },
      {
        en: 'As a middle ground, we can deliver the core user features by Friday and roll out the admin dashboard on Tuesday.',
        vi: 'Phương án dung hòa là bên mình bàn giao tính năng người dùng cốt lõi vào thứ Sáu, còn trang quản trị cập nhật vào thứ Ba.',
      },
      {
        en: 'Which features are absolute must-haves for your marketing demo this Friday?',
        vi: 'Những tính năng nào là bắt buộc phải có cho buổi demo marketing thứ Sáu này vậy?',
      },
    ],
  },
  {
    id: 'rp-c1-1',
    level: 'C1',
    title: 'Bảo vệ đề xuất kiến trúc phần mềm trước Ban Giám đốc',
    aiRole: 'Claire — Giám đốc Kỹ thuật (CTO) đặt câu hỏi phản biện sắc bén',
    userGoalVi: 'Thuyết phục CTO về lợi ích dài hạn, xử lý câu hỏi về chi phí và rủi ro một cách điềm tĩnh, tự nhiên.',
    openingEn: 'I reviewed your proposal to migrate our legacy backend to a modular cloud setup. Honestly, the migration cost seems steep right now—why shouldn’t we just patch the current system for another year?',
    openingVi: 'Tôi đã xem đề xuất chuyển hệ thống backend cũ sang kiến trúc đám mây dạng mô-đun của bạn. Thẳng thắn mà nói chi phí chuyển đổi lúc này khá cao—tại sao chúng ta không vá tạm hệ thống hiện tại thêm một năm nữa?',
    starterSuggestions: [
      {
        en: 'That is a fair concern. However, patching the legacy code is already eating up 40% of our engineering sprint capacity.',
        vi: 'Đó là lo ngại rất xác đáng. Tuy nhiên việc vá mã cũ hiện đã ngốn tới 40% năng lực sprint của đội kỹ thuật rồi.',
      },
      {
        en: 'To minimize upfront risk, we can migrate one non-critical service first as a proof of concept.',
        vi: 'Để giảm thiểu rủi ro ban đầu, ta có thể chuyển trước một dịch vụ ít quan trọng làm bản thử nghiệm thực tế.',
      },
      {
        en: 'In the long run, the drop in downtime and onboarding time for new developers far outweighs the migration budget.',
        vi: 'Về dài hạn, việc giảm thời gian sập hệ thống và rút ngắn thời gian làm quen cho lập trình viên mới vượt xa ngân sách chuyển đổi.',
      },
    ],
  },
];
