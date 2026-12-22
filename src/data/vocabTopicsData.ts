import type { TopicVocabWord, VocabTopicPack } from './commData';

export type VocabTopicCategory = 'foundation' | 'daily' | 'it' | 'custom';

export interface RichVocabWord extends TopicVocabWord {
  speakText?: string;
}

export interface TopicReadingTip {
  title: string;
  detail: string;
  example?: string;
  speakSample?: string;
}

export interface RichVocabTopicPack extends Omit<VocabTopicPack, 'words'> {
  category: VocabTopicCategory;
  isComplete?: boolean;
  readingTips?: TopicReadingTip[];
  words: RichVocabWord[];
}

export const BUILT_IN_VOCAB_TOPICS: RichVocabTopicPack[] = [
  // ==================== NHÓM 1: CƠ BẢN ĐẦY ĐỦ (CÓ MẸO ĐỌC) ====================
  {
    id: 'vt-numbers',
    category: 'foundation',
    isComplete: true,
    title: 'Số đếm & Số thứ tự',
    description: 'Đầy đủ viên gạch 0–20, hàng chục, trăm/nghìn/triệu/tỷ và số thứ tự để ghép mọi con số.',
    readingTips: [
      {
        title: 'Phân biệt -teen (13–19) và -ty (30–90)',
        detail:
          'Số đuôi -teen kéo dài âm /iː/ và nhấn âm 2 (thir-TEEN); số đuôi -ty đọc ngắn và nhấn âm 1 (THIR-ty). Lưu ý: 40 viết là forty (không có chữ u).',
        example: '13 thirteen vs 30 thirty • 14 fourteen vs 40 forty',
        speakSample: 'thirteen, thirty. fourteen, forty. fifteen, fifty.',
      },
      {
        title: 'Ghép số lớn 21–99 & hàng trăm/nghìn',
        detail:
          'Ghép [Hàng chục]-[Đơn vị]. Khi đứng sau số cụ thể, hundred / thousand / million KHÔNG thêm "s" (two hundred, không nói two hundreds).',
        example: '25 = twenty-five • 148 = one hundred forty-eight • 2,500 = two thousand five hundred',
        speakSample: 'twenty-five. one hundred forty-eight. two thousand five hundred.',
      },
      {
        title: 'Đọc số điện thoại & số phòng',
        detail:
          'Đọc từng chữ số; số 0 đọc là "oh" (/oʊ/); 2 số giống nhau đứng cạnh đọc "double".',
        example: '0988 = oh nine double eight • Room 305 = room three oh five',
        speakSample: 'oh nine double eight. room three oh five.',
      },
      {
        title: 'Quy tắc Số thứ tự (tầng lầu, xếp hạng)',
        detail:
          'Chỉ 3 số đầu bất quy tắc: 1st (first), 2nd (second), 3rd (third). Còn lại chủ yếu thêm -th (4th fourth, 5th fifth).',
        example: '1st floor • 2nd place • 3rd year student',
        speakSample: 'first floor, second place, third year student.',
      },
    ],
    words: [
      { id: 'vt-n0', word: 'zero', ipa: '/ˈzɪroʊ/', partOfSpeech: 'number', meaningVi: 'Số 0 (số ĐT đọc "oh")', exampleEn: 'The temperature dropped to zero degrees.', exampleVi: 'Nhiệt độ đã giảm xuống 0 độ.' },
      { id: 'vt-n1', word: 'one', ipa: '/wʌn/', partOfSpeech: 'number', meaningVi: 'Số 1', exampleEn: 'I would like one cup of tea.', exampleVi: 'Tôi muốn một tách trà.' },
      { id: 'vt-n2', word: 'two', ipa: '/tuː/', partOfSpeech: 'number', meaningVi: 'Số 2', exampleEn: 'Please give me two tickets.', exampleVi: 'Vui lòng cho tôi hai vé.' },
      { id: 'vt-n3', word: 'three', ipa: '/θriː/', partOfSpeech: 'number', meaningVi: 'Số 3', exampleEn: 'There are three books on the desk.', exampleVi: 'Có ba quyển sách trên bàn.' },
      { id: 'vt-n4', word: 'four', ipa: '/fɔːr/', partOfSpeech: 'number', meaningVi: 'Số 4', exampleEn: 'My family has four people.', exampleVi: 'Gia đình tôi có bốn người.' },
      { id: 'vt-n5', word: 'five', ipa: '/faɪv/', partOfSpeech: 'number', meaningVi: 'Số 5', exampleEn: 'Wait for me five minutes.', exampleVi: 'Đợi tôi năm phút nhé.' },
      { id: 'vt-n6', word: 'six', ipa: '/sɪks/', partOfSpeech: 'number', meaningVi: 'Số 6', exampleEn: 'I usually wake up at six.', exampleVi: 'Tôi thường thức dậy lúc sáu giờ.' },
      { id: 'vt-n7', word: 'seven', ipa: '/ˈsevn/', partOfSpeech: 'number', meaningVi: 'Số 7', exampleEn: 'There are seven days in a week.', exampleVi: 'Có bảy ngày trong một tuần.' },
      { id: 'vt-n8', word: 'eight', ipa: '/eɪt/', partOfSpeech: 'number', meaningVi: 'Số 8', exampleEn: 'The shop opens at eight A.M.', exampleVi: 'Cửa hàng mở cửa lúc tám giờ sáng.' },
      { id: 'vt-n9', word: 'nine', ipa: '/naɪn/', partOfSpeech: 'number', meaningVi: 'Số 9', exampleEn: 'Our class ends at nine P.M.', exampleVi: 'Lớp học kết thúc lúc chín giờ tối.' },
      { id: 'vt-n10', word: 'ten', ipa: '/ten/', partOfSpeech: 'number', meaningVi: 'Số 10', exampleEn: 'This coffee costs ten dollars.', exampleVi: 'Ly cà phê này giá mười đô la.' },
      { id: 'vt-n11', word: 'eleven', ipa: '/ɪˈlevn/', partOfSpeech: 'number', meaningVi: 'Số 11', exampleEn: 'The meeting starts at eleven.', exampleVi: 'Cuộc họp bắt đầu lúc mười một giờ.' },
      { id: 'vt-n12', word: 'twelve', ipa: '/twelv/', partOfSpeech: 'number', meaningVi: 'Số 12', exampleEn: 'There are twelve months in a year.', exampleVi: 'Có mười hai tháng trong một năm.' },
      { id: 'vt-n13', word: 'thirteen', ipa: '/ˌθɜːrˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 13', exampleEn: 'She lives at number thirteen.', exampleVi: 'Cô ấy sống ở số nhà mười ba.' },
      { id: 'vt-n14', word: 'fourteen', ipa: '/ˌfɔːrˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 14', exampleEn: 'The package arrives in fourteen days.', exampleVi: 'Gói hàng sẽ đến sau mười bốn ngày.' },
      { id: 'vt-n15', word: 'fifteen', ipa: '/ˌfɪfˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 15', exampleEn: 'Let’s take a fifteen-minute break.', exampleVi: 'Hãy nghỉ giải lao mười lăm phút nhé.' },
      { id: 'vt-n16', word: 'sixteen', ipa: '/ˌsɪksˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 16', exampleEn: 'My laptop has sixteen gigabytes of RAM.', exampleVi: 'Laptop của tôi có mười sáu GB RAM.' },
      { id: 'vt-n17', word: 'seventeen', ipa: '/ˌsevnˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 17', exampleEn: 'Turn to page seventeen in your book.', exampleVi: 'Mở trang mười bảy trong sách của bạn.' },
      { id: 'vt-n18', word: 'eighteen', ipa: '/ˌeɪˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 18', exampleEn: 'Students usually enter university at eighteen.', exampleVi: 'Học sinh thường vào đại học năm mười tám tuổi.' },
      { id: 'vt-n19', word: 'nineteen', ipa: '/ˌnaɪnˈtiːn/', partOfSpeech: 'number', meaningVi: 'Số 19', exampleEn: 'There are nineteen seats left.', exampleVi: 'Còn lại mười chín chỗ ngồi.' },
      { id: 'vt-n20', word: 'twenty', ipa: '/ˈtwenti/', partOfSpeech: 'number', meaningVi: 'Số 20', exampleEn: 'I try to learn twenty words a week.', exampleVi: 'Tôi cố gắng học hai mươi từ mỗi tuần.' },
      { id: 'vt-n30', word: 'thirty', ipa: '/ˈθɜːrti/', partOfSpeech: 'number', meaningVi: 'Số 30', exampleEn: 'April has thirty days.', exampleVi: 'Tháng Tư có ba mươi ngày.' },
      { id: 'vt-n40', word: 'forty', ipa: '/ˈfɔːrti/', partOfSpeech: 'number', meaningVi: 'Số 40 (không có chữ u)', exampleEn: 'The bus takes forty minutes.', exampleVi: 'Xe buýt mất bốn mươi phút.' },
      { id: 'vt-n50', word: 'fifty', ipa: '/ˈfɪfti/', partOfSpeech: 'number', meaningVi: 'Số 50', exampleEn: 'This shirt is fifty percent off.', exampleVi: 'Chiếc áo này đang giảm giá năm mươi phần trăm.' },
      { id: 'vt-n60', word: 'sixty', ipa: '/ˈsɪksti/', partOfSpeech: 'number', meaningVi: 'Số 60', exampleEn: 'There are sixty seconds in a minute.', exampleVi: 'Có sáu mươi giây trong một phút.' },
      { id: 'vt-n70', word: 'seventy', ipa: '/ˈsevnti/', partOfSpeech: 'number', meaningVi: 'Số 70', exampleEn: 'My grandmother is seventy years old.', exampleVi: 'Bà tôi bảy mươi tuổi.' },
      { id: 'vt-n80', word: 'eighty', ipa: '/ˈeɪti/', partOfSpeech: 'number', meaningVi: 'Số 80', exampleEn: 'He scored over eighty percent.', exampleVi: 'Anh ấy đạt trên tám mươi phần trăm.' },
      { id: 'vt-n90', word: 'ninety', ipa: '/ˈnaɪnti/', partOfSpeech: 'number', meaningVi: 'Số 90', exampleEn: 'The exam lasts ninety minutes.', exampleVi: 'Kỳ thi kéo dài chín mươi phút.' },
      { id: 'vt-n100', word: 'hundred', ipa: '/ˈhʌndrəd/', partOfSpeech: 'number', meaningVi: 'Trăm (100)', exampleEn: 'There are two hundred questions in a TOEIC test.', exampleVi: 'Có hai trăm câu hỏi trong một bài thi TOEIC.' },
      { id: 'vt-n1k', word: 'thousand', ipa: '/ˈθaʊznd/', partOfSpeech: 'number', meaningVi: 'Nghìn (1.000)', exampleEn: 'A cup of coffee costs thirty thousand dong.', exampleVi: 'Một ly cà phê giá ba mươi nghìn đồng.' },
      { id: 'vt-n1m', word: 'million', ipa: '/ˈmɪljən/', partOfSpeech: 'number', meaningVi: 'Triệu (1.000.000)', exampleEn: 'The video reached one million views.', exampleVi: 'Video đã đạt một triệu lượt xem.' },
      { id: 'vt-n1b', word: 'billion', ipa: '/ˈbɪljən/', partOfSpeech: 'number', meaningVi: 'Tỷ (1.000.000.000)', exampleEn: 'Over eight billion people live on Earth.', exampleVi: 'Hơn tám tỷ người đang sống trên Trái Đất.' },
      { id: 'vt-ord1', word: 'first (1st)', speakText: 'first', ipa: '/fɜːrst/', partOfSpeech: 'ordinal', meaningVi: 'Thứ nhất', exampleEn: 'This is my first time visiting Da Lat.', exampleVi: 'Đây là lần đầu tiên tôi đến thăm Đà Lạt.' },
      { id: 'vt-ord2', word: 'second (2nd)', speakText: 'second', ipa: '/ˈsekənd/', partOfSpeech: 'ordinal', meaningVi: 'Thứ hai', exampleEn: 'Our classroom is on the second floor.', exampleVi: 'Phòng học của chúng tôi ở tầng hai.' },
      { id: 'vt-ord3', word: 'third (3rd)', speakText: 'third', ipa: '/θɜːrd/', partOfSpeech: 'ordinal', meaningVi: 'Thứ ba', exampleEn: 'I am a third-year IT student.', exampleVi: 'Tôi là sinh viên năm ba ngành CNTT.' },
      { id: 'vt-ord4', word: 'fourth (4th)', speakText: 'fourth', ipa: '/fɔːrθ/', partOfSpeech: 'ordinal', meaningVi: 'Thứ tư', exampleEn: 'Turn right at the fourth street.', exampleVi: 'Rẽ phải ở con đường thứ tư.' },
      { id: 'vt-ord5', word: 'fifth (5th)', speakText: 'fifth', ipa: '/fɪfθ/', partOfSpeech: 'ordinal', meaningVi: 'Thứ năm', exampleEn: 'Her birthday is on the fifth of May.', exampleVi: 'Sinh nhật cô ấy vào ngày mùng năm tháng Năm.' },
    ],
  },
  {
    id: 'vt-time',
    category: 'foundation',
    isComplete: true,
    title: 'Giờ giấc & Buổi trong ngày',
    description: 'Cách đọc giờ chuẩn, giờ hơn/kém, các buổi và đơn vị thời gian.',
    readingTips: [
      {
        title: 'Cách 1 — Đọc thẳng siêu dễ (giao tiếp hằng ngày)',
        detail:
          'Đọc [Giờ] + [Phút]. Phút 01–09 đọc số 0 là "oh". VD: 7:05 = seven oh five; 8:15 = eight fifteen; 9:45 = nine forty-five.',
        example: '7:05 = seven oh five • 9:45 = nine forty-five',
        speakSample: 'seven oh five. eight fifteen. nine forty-five.',
      },
      {
        title: 'Cách 2 — Giờ hơn (past) & Giờ kém (to) (hay gặp thi nghe)',
        detail:
          'Phút 01–30 dùng past: [Phút] past [Giờ]. Phút 31–59 dùng to: [60 - Phút] to [Giờ kế tiếp]. Nhớ: 15 phút = a quarter, 30 phút = half past.',
        example: '7:15 = a quarter past seven • 7:30 = half past seven • 7:45 = a quarter to eight',
        speakSample: 'a quarter past seven. half past seven. a quarter to eight.',
      },
      {
        title: 'Phân biệt A.M. / P.M. & o’clock',
        detail:
          'A.M. từ 00:00 đêm đến 11:59 trưa; P.M. từ 12:00 trưa đến 23:59 đêm. Chỉ dùng o’clock cho giờ chẵn và KHÔNG ghép o’clock chung với A.M./P.M.',
        example: 'Đúng: 7 o’clock / 7 A.M. • Sai: 7 o’clock A.M.',
        speakSample: 'seven o clock in the morning. seven A.M.',
      },
      {
        title: 'Mẹo giới từ thời gian (at / in)',
        detail:
          'Dùng "at" với giờ cụ thể & mốc ngắn (at 7:30, at noon, at midnight, at night). Dùng "in" với buổi trong ngày (in the morning / afternoon / evening).',
        example: 'at 8 P.M. • at noon • in the morning',
        speakSample: 'at eight P.M., at noon, in the morning.',
      },
    ],
    words: [
      { id: 'vt-tm1', word: "o'clock", ipa: '/əˈklɒk/', partOfSpeech: 'adverb', meaningVi: 'Giờ đúng (chỉ dùng cho giờ chẵn)', exampleEn: 'The class starts at eight o’clock.', exampleVi: 'Lớp học bắt đầu lúc tám giờ đúng.' },
      { id: 'vt-tm2', word: 'A.M.', ipa: '/ˌeɪ ˈem/', partOfSpeech: 'abbr', meaningVi: 'Giờ sáng (00:00 – 11:59)', exampleEn: 'My flight leaves at 6:30 A.M.', exampleVi: 'Chuyến bay của tôi khởi hành lúc 6:30 sáng.' },
      { id: 'vt-tm3', word: 'P.M.', ipa: '/ˌpiː ˈem/', partOfSpeech: 'abbr', meaningVi: 'Giờ chiều / tối (12:00 – 23:59)', exampleEn: 'Let’s have dinner at 7 P.M.', exampleVi: 'Chúng ta ăn tối lúc 7 giờ tối nhé.' },
      { id: 'vt-tm4', word: 'half past', ipa: '/hæf pæst/', partOfSpeech: 'phrase', meaningVi: 'Giờ rưỡi (hơn 30 phút)', exampleEn: 'It is half past seven now.', exampleVi: 'Bây giờ là bảy giờ rưỡi.' },
      { id: 'vt-tm5', word: 'quarter past', ipa: '/ˈkwɔːrtər pæst/', partOfSpeech: 'phrase', meaningVi: 'Giờ hơn 15 phút', exampleEn: 'The train arrives at a quarter past nine.', exampleVi: 'Chuyến tàu đến lúc 9 giờ 15 phút.' },
      { id: 'vt-tm6', word: 'quarter to', ipa: '/ˈkwɔːrtər tuː/', partOfSpeech: 'phrase', meaningVi: 'Giờ kém 15 phút', exampleEn: 'It is a quarter to ten, hurry up!', exampleVi: '10 giờ kém 15 rồi, nhanh lên!' },
      { id: 'vt-tm7', word: 'noon', ipa: '/nuːn/', partOfSpeech: 'noun', meaningVi: '12 giờ trưa', exampleEn: 'We usually eat lunch at noon.', exampleVi: 'Chúng tôi thường ăn trưa lúc 12 giờ trưa.' },
      { id: 'vt-tm8', word: 'midnight', ipa: '/ˈmɪdnaɪt/', partOfSpeech: 'noun', meaningVi: '12 giờ đêm (nửa đêm)', exampleEn: 'Try to go to bed before midnight.', exampleVi: 'Cố gắng đi ngủ trước nửa đêm nhé.' },
      { id: 'vt-t1', word: 'morning', ipa: '/ˈmɔːrnɪŋ/', partOfSpeech: 'noun', meaningVi: 'Buổi sáng', exampleEn: 'Good morning! Did you sleep well?', exampleVi: 'Chào buổi sáng! Bạn ngủ có ngon không?' },
      { id: 'vt-t2', word: 'afternoon', ipa: '/ˌæftərˈnuːn/', partOfSpeech: 'noun', meaningVi: 'Buổi chiều', exampleEn: 'I study English every afternoon.', exampleVi: 'Tôi học tiếng Anh mỗi buổi chiều.' },
      { id: 'vt-t3', word: 'evening', ipa: '/ˈiːvnɪŋ/', partOfSpeech: 'noun', meaningVi: 'Buổi tối', exampleEn: 'We walk in the park in the evening.', exampleVi: 'Chúng tôi đi dạo công viên vào buổi tối.' },
      { id: 'vt-t4', word: 'night', ipa: '/naɪt/', partOfSpeech: 'noun', meaningVi: 'Ban đêm', exampleEn: 'Good night and sweet dreams!', exampleVi: 'Chúc ngủ ngon và mơ đẹp!' },
      { id: 'vt-t5', word: 'today', ipa: '/təˈdeɪ/', partOfSpeech: 'adverb', meaningVi: 'Hôm nay', exampleEn: 'What are your plans for today?', exampleVi: 'Kế hoạch hôm nay của bạn là gì?' },
      { id: 'vt-t6', word: 'tomorrow', ipa: '/təˈmɒroʊ/', partOfSpeech: 'adverb', meaningVi: 'Ngày mai', exampleEn: 'See you tomorrow morning!', exampleVi: 'Hẹn gặp lại bạn sáng mai!' },
      { id: 'vt-t7', word: 'yesterday', ipa: '/ˈjestərdeɪ/', partOfSpeech: 'adverb', meaningVi: 'Hôm qua', exampleEn: 'It rained a lot yesterday.', exampleVi: 'Hôm qua trời mưa rất nhiều.' },
      { id: 'vt-tm9', word: 'second', ipa: '/ˈsekənd/', partOfSpeech: 'noun', meaningVi: 'Giây', exampleEn: 'Hold on just a second, please.', exampleVi: 'Vui lòng chờ một giây nhé.' },
      { id: 'vt-t8', word: 'minute', ipa: '/ˈmɪnɪt/', partOfSpeech: 'noun', meaningVi: 'Phút', exampleEn: 'Just a minute, please.', exampleVi: 'Vui lòng chờ một phút nhé.' },
      { id: 'vt-t9', word: 'hour', ipa: '/ˈaʊər/', partOfSpeech: 'noun', meaningVi: 'Giờ / Tiếng (âm h câm)', exampleEn: 'The movie lasts two hours.', exampleVi: 'Bộ phim kéo dài hai tiếng.' },
      { id: 'vt-tm10', word: 'week', ipa: '/wiːk/', partOfSpeech: 'noun', meaningVi: 'Tuần lễ', exampleEn: 'I practice speaking three times a week.', exampleVi: 'Tôi luyện nói ba lần mỗi tuần.' },
      { id: 'vt-tm11', word: 'month', ipa: '/mʌnθ/', partOfSpeech: 'noun', meaningVi: 'Tháng', exampleEn: 'Next month I have my final exams.', exampleVi: 'Tháng tới tôi có kỳ thi cuối kỳ.' },
      { id: 'vt-t10', word: 'year', ipa: '/jɪr/', partOfSpeech: 'noun', meaningVi: 'Năm', exampleEn: 'Happy New Year to your family!', exampleVi: 'Chúc mừng năm mới gia đình bạn!' },
    ],
  },
  {
    id: 'vt-days',
    category: 'foundation',
    isComplete: true,
    title: 'Thứ trong tuần',
    description: 'Đầy đủ 7 ngày trong tuần cùng ngày thường và cuối tuần.',
    readingTips: [
      {
        title: 'Phát âm hay sai: Wednesday & Tuesday / Thursday',
        detail:
          'Wednesday đọc gọn 2 âm tiết /ˈwenzdeɪ/ (câm chữ "d" đầu). Tuesday (Thứ 3) đọc /ˈtuːzdeɪ/, còn Thursday (Thứ 5) đọc /ˈθɜːrzdeɪ/ (lưỡi đặt giữa hai răng).',
        example: 'Tuesday • Wednesday • Thursday',
        speakSample: 'Tuesday, Wednesday, Thursday',
      },
      {
        title: 'Quy tắc viết hoa & giới từ "on"',
        detail:
          'Tên các thứ LUÔN viết hoa chữ cái đầu và đi với giới từ "on" (on Monday). Thêm "s" để chỉ thói quen lặp lại (on Sundays = mỗi Chủ Nhật).',
        example: 'on Monday • on Friday night • on weekends',
        speakSample: 'on Monday, on Friday night, on weekends',
      },
    ],
    words: [
      { id: 'vt-d1', word: 'Monday', ipa: '/ˈmʌndeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Hai', exampleEn: 'I have an English class on Monday.', exampleVi: 'Tôi có tiết tiếng Anh vào thứ Hai.' },
      { id: 'vt-d2', word: 'Tuesday', ipa: '/ˈtuːzdeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Ba', exampleEn: 'Let’s meet on Tuesday afternoon.', exampleVi: 'Hẹn gặp nhau vào chiều thứ Ba nhé.' },
      { id: 'vt-d3', word: 'Wednesday', ipa: '/ˈwenzdeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Tư', exampleEn: 'Wednesday is the middle of the week.', exampleVi: 'Thứ Tư là giữa tuần.' },
      { id: 'vt-d4', word: 'Thursday', ipa: '/ˈθɜːrzdeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Năm', exampleEn: 'The meeting is on Thursday morning.', exampleVi: 'Cuộc họp diễn ra vào sáng thứ Năm.' },
      { id: 'vt-d5', word: 'Friday', ipa: '/ˈfraɪdeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Sáu', exampleEn: 'Everyone feels happy on Friday.', exampleVi: 'Ai cũng thấy vui vào thứ Sáu.' },
      { id: 'vt-d6', word: 'Saturday', ipa: '/ˈsætərdeɪ/', partOfSpeech: 'noun', meaningVi: 'Thứ Bảy', exampleEn: 'I usually drink coffee with friends on Saturday.', exampleVi: 'Tôi thường đi uống cà phê với bạn vào thứ Bảy.' },
      { id: 'vt-d7', word: 'Sunday', ipa: '/ˈsʌndeɪ/', partOfSpeech: 'noun', meaningVi: 'Chủ Nhật', exampleEn: 'Sunday is a great day to rest.', exampleVi: 'Chủ Nhật là ngày tuyệt vời để nghỉ ngơi.' },
      { id: 'vt-d8', word: 'weekday', ipa: '/ˈwiːkdeɪ/', partOfSpeech: 'noun', meaningVi: 'Ngày trong tuần (T2–T6)', exampleEn: 'I wake up early on weekdays.', exampleVi: 'Tôi dậy sớm vào các ngày trong tuần.' },
      { id: 'vt-d9', word: 'weekend', ipa: '/ˌwiːkˈend/', partOfSpeech: 'noun', meaningVi: 'Cuối tuần (T7–CN)', exampleEn: 'Have a nice weekend!', exampleVi: 'Chúc bạn cuối tuần vui vẻ!' },
    ],
  },
  {
    id: 'vt-dates',
    category: 'foundation',
    isComplete: true,
    title: 'Ngày trong tháng (1–31)',
    description: 'Đầy đủ 31 ngày trong tháng đọc theo số thứ tự để nói sinh nhật, hạn chót và lịch hẹn.',
    readingTips: [
      {
        title: 'Luôn đọc ngày bằng SỐ THỨ TỰ (không dùng số đếm)',
        detail:
          'Ngày 1–31 dùng đuôi -st (1st, 21st, 31st), -nd (2nd, 22nd), -rd (3rd, 23rd), còn lại đều là -th (kể cả 11th, 12th, 13th!).',
        example: '1st (first) • 11th (eleventh) • 21st (twenty-first) • 31st (thirty-first)',
        speakSample: 'first, eleventh, twenty-first, thirty-first.',
      },
      {
        title: '5 ngày hay viết sai chính tả nhất',
        detail:
          '5th = fifth (đổi ve → f) • 8th = eighth (chỉ 1 chữ t) • 9th = ninth (bỏ chữ e) • 12th = twelfth (đổi ve → f) • 20th/30th = twentieth/thirtieth (y → ie).',
        example: 'fifth, eighth, ninth, twelfth, twentieth',
        speakSample: 'fifth, eighth, ninth, twelfth, twentieth.',
      },
      {
        title: 'Cách đọc Ngày + Tháng (Anh-Mỹ vs Anh-Anh)',
        detail:
          'Mỹ đọc [Tháng] + [Ngày]: "October sixth". Anh đọc the [Ngày] of [Tháng]: "the sixth of October". Luôn dùng giới từ "on" trước ngày cụ thể.',
        example: 'on October 6th • on the twenty-second of December',
        speakSample: 'on October sixth. on the twenty-second of December.',
      },
    ],
    words: [
      { id: 'vt-dt1', word: '1st • first', speakText: 'first', ipa: '/fɜːrst/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 1', exampleEn: 'New Year’s Day is on January 1st.', exampleVi: 'Ngày Tết Dương lịch là mùng 1 tháng 1.' },
      { id: 'vt-dt2', word: '2nd • second', speakText: 'second', ipa: '/ˈsekənd/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 2', exampleEn: 'National Day is on September 2nd.', exampleVi: 'Ngày Quốc khánh là mùng 2 tháng 9.' },
      { id: 'vt-dt3', word: '3rd • third', speakText: 'third', ipa: '/θɜːrd/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 3', exampleEn: 'The new course opens on March 3rd.', exampleVi: 'Khóa học mới mở vào ngày 3 tháng 3.' },
      { id: 'vt-dt4', word: '4th • fourth', speakText: 'fourth', ipa: '/fɔːrθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 4', exampleEn: 'Let’s meet on the 4th of this month.', exampleVi: 'Hẹn gặp nhau vào ngày mùng 4 tháng này nhé.' },
      { id: 'vt-dt5', word: '5th • fifth', speakText: 'fifth', ipa: '/fɪfθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 5 (nhớ fifth)', exampleEn: 'The report is due on May 5th.', exampleVi: 'Hạn nộp báo cáo là ngày 5 tháng 5.' },
      { id: 'vt-dt6', word: '6th • sixth', speakText: 'sixth', ipa: '/sɪksθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 6', exampleEn: 'My birthday is on October 6th.', exampleVi: 'Sinh nhật tôi vào ngày 6 tháng 10.' },
      { id: 'vt-dt7', word: '7th • seventh', speakText: 'seventh', ipa: '/ˈsevnθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 7', exampleEn: 'We have a test on June 7th.', exampleVi: 'Chúng tôi có bài kiểm tra vào ngày 7 tháng 6.' },
      { id: 'vt-dt8', word: '8th • eighth', speakText: 'eighth', ipa: '/eɪtθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 8 (chỉ 1 chữ t)', exampleEn: 'Women’s Day is on March 8th.', exampleVi: 'Ngày Quốc tế Phụ nữ là ngày 8 tháng 3.' },
      { id: 'vt-dt9', word: '9th • ninth', speakText: 'ninth', ipa: '/naɪnθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 9 (bỏ chữ e)', exampleEn: 'The event starts on April 9th.', exampleVi: 'Sự kiện bắt đầu vào ngày 9 tháng 4.' },
      { id: 'vt-dt10', word: '10th • tenth', speakText: 'tenth', ipa: '/tenθ/', partOfSpeech: 'date', meaningVi: 'Ngày mùng 10', exampleEn: 'Rent is paid on the 10th every month.', exampleVi: 'Tiền phòng đóng vào ngày 10 hằng tháng.' },
      { id: 'vt-dt11', word: '11th • eleventh', speakText: 'eleventh', ipa: '/ɪˈlevnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 11 (đuôi -th)', exampleEn: 'Sales peak on November 11th.', exampleVi: 'Đợt khuyến mãi cao điểm vào ngày 11 tháng 11.' },
      { id: 'vt-dt12', word: '12th • twelfth', speakText: 'twelfth', ipa: '/twelfθ/', partOfSpeech: 'date', meaningVi: 'Ngày 12 (nhớ twelfth)', exampleEn: 'Our trip begins on July 12th.', exampleVi: 'Chuyến đi của chúng tôi bắt đầu ngày 12 tháng 7.' },
      { id: 'vt-dt13', word: '13th • thirteenth', speakText: 'thirteenth', ipa: '/ˌθɜːrˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 13', exampleEn: 'Friday the 13th sounds spooky.', exampleVi: 'Thứ Sáu ngày 13 nghe có vẻ hơi rùng rợn.' },
      { id: 'vt-dt14', word: '14th • fourteenth', speakText: 'fourteenth', ipa: '/ˌfɔːrˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 14', exampleEn: 'Valentine’s Day is on February 14th.', exampleVi: 'Ngày Lễ Tình nhân là ngày 14 tháng 2.' },
      { id: 'vt-dt15', word: '15th • fifteenth', speakText: 'fifteenth', ipa: '/ˌfɪfˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 15 (giữa tháng)', exampleEn: 'Please submit your form by the 15th.', exampleVi: 'Vui lòng nộp đơn trước ngày 15.' },
      { id: 'vt-dt16', word: '16th • sixteenth', speakText: 'sixteenth', ipa: '/ˌsɪksˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 16', exampleEn: 'The workshop is scheduled for August 16th.', exampleVi: 'Buổi hội thảo được xếp lịch vào ngày 16 tháng 8.' },
      { id: 'vt-dt17', word: '17th • seventeenth', speakText: 'seventeenth', ipa: '/ˌsevnˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 17', exampleEn: 'She arrived in Da Lat on May 17th.', exampleVi: 'Cô ấy đến Đà Lạt vào ngày 17 tháng 5.' },
      { id: 'vt-dt18', word: '18th • eighteenth', speakText: 'eighteenth', ipa: '/ˌeɪˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 18', exampleEn: 'The deadline was moved to the 18th.', exampleVi: 'Hạn chót đã được dời sang ngày 18.' },
      { id: 'vt-dt19', word: '19th • nineteenth', speakText: 'nineteenth', ipa: '/ˌnaɪnˈtiːnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 19', exampleEn: 'They signed the contract on June 19th.', exampleVi: 'Họ ký hợp đồng vào ngày 19 tháng 6.' },
      { id: 'vt-dt20', word: '20th • twentieth', speakText: 'twentieth', ipa: '/ˈtwentiəθ/', partOfSpeech: 'date', meaningVi: 'Ngày 20 (đổi y → ieth)', exampleEn: 'Teachers’ Day in Vietnam is November 20th.', exampleVi: 'Ngày Nhà giáo Việt Nam là 20 tháng 11.' },
      { id: 'vt-dt21', word: '21st • twenty-first', speakText: 'twenty-first', ipa: '/ˌtwenti ˈfɜːrst/', partOfSpeech: 'date', meaningVi: 'Ngày 21', exampleEn: 'The conference runs from the 21st to the 23rd.', exampleVi: 'Hội nghị diễn ra từ ngày 21 đến ngày 23.' },
      { id: 'vt-dt22', word: '22nd • twenty-second', speakText: 'twenty-second', ipa: '/ˌtwenti ˈsekənd/', partOfSpeech: 'date', meaningVi: 'Ngày 22', exampleEn: 'Today is December 22nd.', exampleVi: 'Hôm nay là ngày 22 tháng 12.' },
      { id: 'vt-dt23', word: '23rd • twenty-third', speakText: 'twenty-third', ipa: '/ˌtwenti ˈθɜːrd/', partOfSpeech: 'date', meaningVi: 'Ngày 23', exampleEn: 'Our team meets again on the 23rd.', exampleVi: 'Nhóm chúng tôi họp lại vào ngày 23.' },
      { id: 'vt-dt24', word: '24th • twenty-fourth', speakText: 'twenty-fourth', ipa: '/ˌtwenti ˈfɔːrθ/', partOfSpeech: 'date', meaningVi: 'Ngày 24', exampleEn: 'Christmas Eve is on December 24th.', exampleVi: 'Đêm Giáng sinh là ngày 24 tháng 12.' },
      { id: 'vt-dt25', word: '25th • twenty-fifth', speakText: 'twenty-fifth', ipa: '/ˌtwenti ˈfɪfθ/', partOfSpeech: 'date', meaningVi: 'Ngày 25', exampleEn: 'Christmas Day is on December 25th.', exampleVi: 'Ngày Giáng sinh là 25 tháng 12.' },
      { id: 'vt-dt26', word: '26th • twenty-sixth', speakText: 'twenty-sixth', ipa: '/ˌtwenti ˈsɪksθ/', partOfSpeech: 'date', meaningVi: 'Ngày 26', exampleEn: 'The discount ends on the 26th.', exampleVi: 'Chương trình giảm giá kết thúc vào ngày 26.' },
      { id: 'vt-dt27', word: '27th • twenty-seventh', speakText: 'twenty-seventh', ipa: '/ˌtwenti ˈsevnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 27', exampleEn: 'We booked train tickets for the 27th.', exampleVi: 'Chúng tôi đã đặt vé tàu cho ngày 27.' },
      { id: 'vt-dt28', word: '28th • twenty-eighth', speakText: 'twenty-eighth', ipa: '/ˌtwenti ˈeɪtθ/', partOfSpeech: 'date', meaningVi: 'Ngày 28', exampleEn: 'February usually ends on the 28th.', exampleVi: 'Tháng Hai thường kết thúc vào ngày 28.' },
      { id: 'vt-dt29', word: '29th • twenty-ninth', speakText: 'twenty-ninth', ipa: '/ˌtwenti ˈnaɪnθ/', partOfSpeech: 'date', meaningVi: 'Ngày 29', exampleEn: 'February 29th only comes in a leap year.', exampleVi: 'Ngày 29 tháng 2 chỉ có trong năm nhuận.' },
      { id: 'vt-dt30', word: '30th • thirtieth', speakText: 'thirtieth', ipa: '/ˈθɜːrtiəθ/', partOfSpeech: 'date', meaningVi: 'Ngày 30 (đổi y → ieth)', exampleEn: 'Reunification Day is on April 30th.', exampleVi: 'Ngày Thống nhất là 30 tháng 4.' },
      { id: 'vt-dt31', word: '31st • thirty-first', speakText: 'thirty-first', ipa: '/ˌθɜːrti ˈfɜːrst/', partOfSpeech: 'date', meaningVi: 'Ngày 31', exampleEn: 'New Year’s Eve is on December 31st.', exampleVi: 'Đêm Giao thừa Dương lịch là 31 tháng 12.' },
    ],
  },
  {
    id: 'vt-months',
    category: 'foundation',
    isComplete: true,
    title: '12 Tháng & 4 Mùa',
    description: 'Trọn bộ 12 tháng và 4 mùa trong năm để nói sinh nhật, lịch thi và kế hoạch.',
    readingTips: [
      {
        title: 'Giới từ "in" vs "on"',
        detail:
          'Chỉ có tháng hoặc mùa dùng "in" (in October, in winter). Nhưng hễ kèm ngày cụ thể phải đổi sang "on" (on October 6th). Các tháng luôn viết hoa, còn 4 mùa không viết hoa.',
        example: 'in October • in spring • on October 6th',
        speakSample: 'in October, in spring, on October sixth.',
      },
      {
        title: 'Trọng âm các tháng cuối năm',
        detail:
          '4 tháng cuối năm đều nhấn âm tiết thứ 2: Sep-TEM-ber, Oc-TO-ber, No-VEM-ber, De-CEM-ber. Còn August nhấn âm 1 (/ˈɔːɡəst/).',
        example: 'August, September, October, November, December',
        speakSample: 'August, September, October, November, December.',
      },
    ],
    words: [
      { id: 'vt-m1', word: 'January', ipa: '/ˈdʒænjueri/', partOfSpeech: 'noun', meaningVi: 'Tháng Một', exampleEn: 'January is the first month of the year.', exampleVi: 'Tháng Một là tháng đầu tiên trong năm.' },
      { id: 'vt-m2', word: 'February', ipa: '/ˈfebrueri/', partOfSpeech: 'noun', meaningVi: 'Tháng Hai', exampleEn: 'February is the shortest month.', exampleVi: 'Tháng Hai là tháng ngắn nhất.' },
      { id: 'vt-m3', word: 'March', ipa: '/mɑːrtʃ/', partOfSpeech: 'noun', meaningVi: 'Tháng Ba', exampleEn: 'Spring flowers bloom in March.', exampleVi: 'Hoa mùa xuân nở vào tháng Ba.' },
      { id: 'vt-m4', word: 'April', ipa: '/ˈeɪprəl/', partOfSpeech: 'noun', meaningVi: 'Tháng Tư', exampleEn: 'We plan to travel in April.', exampleVi: 'Chúng tôi dự định đi du lịch vào tháng Tư.' },
      { id: 'vt-m5', word: 'May', ipa: '/meɪ/', partOfSpeech: 'noun', meaningVi: 'Tháng Năm', exampleEn: 'The weather gets warm in May.', exampleVi: 'Thời tiết ấm dần lên vào tháng Năm.' },
      { id: 'vt-m6', word: 'June', ipa: '/dʒuːn/', partOfSpeech: 'noun', meaningVi: 'Tháng Sáu', exampleEn: 'Summer vacation starts in June.', exampleVi: 'Kỳ nghỉ hè bắt đầu vào tháng Sáu.' },
      { id: 'vt-m7', word: 'July', ipa: '/dʒuˈlaɪ/', partOfSpeech: 'noun', meaningVi: 'Tháng Bảy', exampleEn: 'It often rains in July.', exampleVi: 'Tháng Bảy thường hay mưa.' },
      { id: 'vt-m8', word: 'August', ipa: '/ˈɔːɡəst/', partOfSpeech: 'noun', meaningVi: 'Tháng Tám', exampleEn: 'A new semester begins in August.', exampleVi: 'Học kỳ mới bắt đầu vào tháng Tám.' },
      { id: 'vt-m9', word: 'September', ipa: '/sepˈtembər/', partOfSpeech: 'noun', meaningVi: 'Tháng Chín', exampleEn: 'Students go back to school in September.', exampleVi: 'Học sinh quay lại trường vào tháng Chín.' },
      { id: 'vt-m10', word: 'October', ipa: '/ɒkˈtoʊbər/', partOfSpeech: 'noun', meaningVi: 'Tháng Mười', exampleEn: 'My birthday is in October.', exampleVi: 'Sinh nhật của tôi vào tháng Mười.' },
      { id: 'vt-m11', word: 'November', ipa: '/noʊˈvembər/', partOfSpeech: 'noun', meaningVi: 'Tháng Mười Một', exampleEn: 'The evenings feel cool in November.', exampleVi: 'Buổi tối trở nên mát lạnh vào tháng Mười Một.' },
      { id: 'vt-m12', word: 'December', ipa: '/dɪˈsembər/', partOfSpeech: 'noun', meaningVi: 'Tháng Mười Hai', exampleEn: 'December is full of festive lights.', exampleVi: 'Tháng Mười Hai ngập tràn ánh đèn lễ hội.' },
      { id: 'vt-s1', word: 'spring', ipa: '/sprɪŋ/', partOfSpeech: 'noun', meaningVi: 'Mùa xuân', exampleEn: 'Flowers look lovely in spring.', exampleVi: 'Hoa nở rất đẹp vào mùa xuân.' },
      { id: 'vt-s2', word: 'summer', ipa: '/ˈsʌmər/', partOfSpeech: 'noun', meaningVi: 'Mùa hè', exampleEn: 'Many tourists visit the beach in summer.', exampleVi: 'Nhiều du khách đi biển vào mùa hè.' },
      { id: 'vt-s3', word: 'autumn / fall', speakText: 'autumn', ipa: '/ˈɔːtəm/ • /fɔːl/', partOfSpeech: 'noun', meaningVi: 'Mùa thu (Anh: autumn, Mỹ: fall)', exampleEn: 'Leaves turn yellow in autumn.', exampleVi: 'Lá chuyển sang màu vàng vào mùa thu.' },
      { id: 'vt-s4', word: 'winter', ipa: '/ˈwɪntər/', partOfSpeech: 'noun', meaningVi: 'Mùa đông', exampleEn: 'Wear a warm coat in winter.', exampleVi: 'Hãy mặc áo khoác ấm vào mùa đông.' },
    ],
  },
  {
    id: 'vt-years',
    category: 'foundation',
    isComplete: true,
    title: 'Năm & Cách đọc năm',
    description: 'Đầy đủ quy tắc đọc mọi con năm (1900s, 2000–2009, 2010+) và từ vựng mốc năm.',
    readingTips: [
      {
        title: 'Trước năm 2000 → Tách làm 2 cặp số',
        detail:
          '1998 = nineteen ninety-eight. Nếu cặp sau là 01–09 thì đọc số 0 là "oh" (1905 = nineteen oh-five). Nếu kết thúc 00 thì đọc "hundred" (1900 = nineteen hundred).',
        example: '1900 • 1905 • 1998',
        speakSample: 'nineteen hundred. nineteen oh five. nineteen ninety-eight.',
      },
      {
        title: 'Từ năm 2000 đến 2009 → Dùng "two thousand..."',
        detail:
          '2000 = two thousand. Từ 2001–2009 đọc "two thousand [số lẻ]" (Anh-Anh thường thêm "and": two thousand and six). Không đọc twenty oh-six khi mới học cho đỡ rối.',
        example: '2000 = two thousand • 2006 = two thousand six',
        speakSample: 'two thousand. two thousand six. two thousand and six.',
      },
      {
        title: 'Từ năm 2010 trở đi → Tách 2 cặp số (phổ biến nhất)',
        detail:
          '2026 đọc gọn là "twenty twenty-six" (cũng có thể đọc "two thousand twenty-six", nhưng người bản xứ dùng "twenty..." nhiều hơn hẳn).',
        example: '2020 = twenty twenty • 2026 = twenty twenty-six',
        speakSample: 'twenty twenty. twenty twenty-six.',
      },
      {
        title: 'Giới từ "in" & Không dùng giới từ trước this/last/next',
        detail:
          'Trước số năm luôn dùng "in" (in 2006, in 2026). Nhưng trước this year / last year / next year KHÔNG thêm in/on/at.',
        example: 'Đúng: in 2026, next year • Sai: in next year',
        speakSample: 'I was born in two thousand six. I will graduate next year.',
      },
    ],
    words: [
      { id: 'vt-y1', word: '1900 • nineteen hundred', speakText: 'nineteen hundred', ipa: '/ˌnaɪnˈtiːn ˈhʌndrəd/', partOfSpeech: 'year', meaningVi: 'Năm 1900 (năm tròn trăm)', exampleEn: 'The old bridge was built in 1900.', exampleVi: 'Cây cầu cũ được xây vào năm 1900.' },
      { id: 'vt-y2', word: '1905 • nineteen oh-five', speakText: 'nineteen oh five', ipa: '/ˌnaɪnˈtiːn oʊ faɪv/', partOfSpeech: 'year', meaningVi: 'Năm 1905 (0 đọc là "oh")', exampleEn: 'Einstein published famous papers in 1905.', exampleVi: 'Einstein công bố các công trình nổi tiếng năm 1905.' },
      { id: 'vt-y3', word: '1998 • nineteen ninety-eight', speakText: 'nineteen ninety-eight', ipa: '/ˌnaɪnˈtiːn ˌnaɪnti eɪt/', partOfSpeech: 'year', meaningVi: 'Năm 1998 (tách 2 cặp số)', exampleEn: 'Google was founded in 1998.', exampleVi: 'Google được thành lập vào năm 1998.' },
      { id: 'vt-y4', word: '2000 • two thousand', speakText: 'two thousand', ipa: '/tuː ˈθaʊznd/', partOfSpeech: 'year', meaningVi: 'Năm 2000 (tròn nghìn)', exampleEn: 'A new millennium started in 2000.', exampleVi: 'Một thiên niên kỷ mới bắt đầu vào năm 2000.' },
      { id: 'vt-y5', word: '2006 • two thousand six', speakText: 'two thousand six', ipa: '/tuː ˈθaʊznd sɪks/', partOfSpeech: 'year', meaningVi: 'Năm 2006 (2001–2009)', exampleEn: 'I was born in 2006.', exampleVi: 'Tôi sinh năm 2006.' },
      { id: 'vt-y6', word: '2026 • twenty twenty-six', speakText: 'twenty twenty-six', ipa: '/ˈtwenti ˌtwenti sɪks/', partOfSpeech: 'year', meaningVi: 'Năm 2026 (từ 2010 trở đi)', exampleEn: 'I am studying for TOEIC in 2026.', exampleVi: 'Tôi đang ôn thi TOEIC trong năm 2026.' },
      { id: 'vt-y7', word: 'this year', ipa: '/ðɪs jɪr/', partOfSpeech: 'phrase', meaningVi: 'Năm nay', exampleEn: 'I want to speak English confidently this year.', exampleVi: 'Năm nay tôi muốn nói tiếng Anh thật tự tin.' },
      { id: 'vt-y8', word: 'last year', ipa: '/læst jɪr/', partOfSpeech: 'phrase', meaningVi: 'Năm ngoái', exampleEn: 'We started learning web programming last year.', exampleVi: 'Chúng tôi bắt đầu học lập trình web từ năm ngoái.' },
      { id: 'vt-y9', word: 'next year', ipa: '/nekst jɪr/', partOfSpeech: 'phrase', meaningVi: 'Năm sau', exampleEn: 'I plan to apply for an internship next year.', exampleVi: 'Tôi dự định ứng tuyển thực tập vào năm sau.' },
      { id: 'vt-y10', word: 'leap year', ipa: '/liːp jɪr/', partOfSpeech: 'noun', meaningVi: 'Năm nhuận (366 ngày)', exampleEn: '2028 will be the next leap year.', exampleVi: 'Năm 2028 sẽ là năm nhuận tiếp theo.' },
      { id: 'vt-y11', word: 'decade', ipa: '/ˈdekeɪd/', partOfSpeech: 'noun', meaningVi: 'Thập kỷ (10 năm)', exampleEn: 'Technology has changed fast over the past decade.', exampleVi: 'Công nghệ đã thay đổi rất nhanh trong thập kỷ qua.' },
      { id: 'vt-y12', word: 'century', ipa: '/ˈsentʃəri/', partOfSpeech: 'noun', meaningVi: 'Thế kỷ (100 năm)', exampleEn: 'We are living in the twenty-first century.', exampleVi: 'Chúng ta đang sống trong thế kỷ 21.' },
      { id: 'vt-y13', word: 'birthday', ipa: '/ˈbɜːrθdeɪ/', partOfSpeech: 'noun', meaningVi: 'Ngày sinh nhật', exampleEn: 'When is your birthday?', exampleVi: 'Sinh nhật của bạn là ngày nào?' },
      { id: 'vt-y14', word: 'anniversary', ipa: '/ˌænɪˈvɜːrsəri/', partOfSpeech: 'noun', meaningVi: 'Ngày kỷ niệm hằng năm', exampleEn: 'My parents celebrated their twentieth anniversary.', exampleVi: 'Bố mẹ tôi vừa kỷ niệm 20 năm ngày cưới.' },
    ],
  },
  {
    id: 'vt-colors',
    category: 'foundation',
    isComplete: true,
    title: 'Màu sắc',
    description: 'Đầy đủ 16 gam màu thông dụng khi mua sắm, phối đồ và tả đồ vật.',
    readingTips: [
      {
        title: 'Ghép sắc độ nhạt / đậm / tươi',
        detail:
          'Đặt light (nhạt), dark (đậm) hoặc bright (tươi) ngay trước tên màu để tả mọi sắc độ.',
        example: 'light blue • dark brown • bright red',
        speakSample: 'light blue, dark brown, bright red.',
      },
      {
        title: 'Vị trí đứng trước danh từ & gray / grey',
        detail:
          'Màu sắc luôn đứng TRƯỚC danh từ (a black belt). Mỹ viết gray, Anh viết grey — đều đọc /ɡreɪ/.',
        example: 'a black belt with a silver buckle',
        speakSample: 'a black belt with a silver buckle.',
      },
    ],
    words: [
      { id: 'vt-c1', word: 'red', ipa: '/red/', partOfSpeech: 'adjective', meaningVi: 'Màu đỏ', exampleEn: 'She is wearing a red jacket.', exampleVi: 'Cô ấy đang mặc một chiếc áo khoác màu đỏ.' },
      { id: 'vt-c8', word: 'orange', ipa: '/ˈɒrɪndʒ/', partOfSpeech: 'adjective', meaningVi: 'Màu cam', exampleEn: 'The sunset turned bright orange.', exampleVi: 'Hoàng hôn chuyển sang màu cam rực.' },
      { id: 'vt-c4', word: 'yellow', ipa: '/ˈjeloʊ/', partOfSpeech: 'adjective', meaningVi: 'Màu vàng', exampleEn: 'Yellow flowers look so bright.', exampleVi: 'Những bông hoa màu vàng trông thật rực rỡ.' },
      { id: 'vt-c3', word: 'green', ipa: '/ɡriːn/', partOfSpeech: 'adjective', meaningVi: 'Màu xanh lá', exampleEn: 'I love drinking iced green tea.', exampleVi: 'Tôi thích uống trà xanh đá.' },
      { id: 'vt-c2', word: 'blue', ipa: '/bluː/', partOfSpeech: 'adjective', meaningVi: 'Màu xanh dương', exampleEn: 'The sky is clear and blue today.', exampleVi: 'Bầu trời hôm nay trong xanh.' },
      { id: 'vt-c12', word: 'navy', ipa: '/ˈneɪvi/', partOfSpeech: 'adjective', meaningVi: 'Xanh navy (xanh tím than)', exampleEn: 'He wore a navy suit to the interview.', exampleVi: 'Anh ấy mặc bộ vest xanh navy đi phỏng vấn.' },
      { id: 'vt-c13', word: 'teal', ipa: '/tiːl/', partOfSpeech: 'adjective', meaningVi: 'Xanh mòng két (xanh ngọc đậm)', exampleEn: 'The app uses a clean teal accent.', exampleVi: 'Ứng dụng dùng điểm nhấn màu xanh ngọc rất gọn.' },
      { id: 'vt-c9', word: 'purple', ipa: '/ˈpɜːrpl/', partOfSpeech: 'adjective', meaningVi: 'Màu tím', exampleEn: 'He bought a purple notebook.', exampleVi: 'Anh ấy mua một cuốn sổ màu tím.' },
      { id: 'vt-c7', word: 'pink', ipa: '/pɪŋk/', partOfSpeech: 'adjective', meaningVi: 'Màu hồng', exampleEn: 'Her phone case is light pink.', exampleVi: 'Ốp điện thoại của cô ấy màu hồng nhạt.' },
      { id: 'vt-c10', word: 'brown', ipa: '/braʊn/', partOfSpeech: 'adjective', meaningVi: 'Màu nâu', exampleEn: 'The wooden table is dark brown.', exampleVi: 'Chiếc bàn gỗ có màu nâu đậm.' },
      { id: 'vt-c14', word: 'beige', ipa: '/beɪʒ/', partOfSpeech: 'adjective', meaningVi: 'Màu be (kem nhạt)', exampleEn: 'Beige coats match almost any outfit.', exampleVi: 'Áo khoác màu be hợp với hầu hết mọi trang phục.' },
      { id: 'vt-c5', word: 'black', ipa: '/blæk/', partOfSpeech: 'adjective', meaningVi: 'Màu đen', exampleEn: 'I prefer a black belt with jeans.', exampleVi: 'Tôi thích thắt lưng màu đen đi với quần jeans.' },
      { id: 'vt-c6', word: 'white', ipa: '/waɪt/', partOfSpeech: 'adjective', meaningVi: 'Màu trắng', exampleEn: 'This white shirt is very clean.', exampleVi: 'Chiếc áo sơ mi trắng này rất sạch sẽ.' },
      { id: 'vt-c11', word: 'gray', ipa: '/ɡreɪ/', partOfSpeech: 'adjective', meaningVi: 'Màu xám', exampleEn: 'Gray clouds mean it might rain soon.', exampleVi: 'Mây xám báo hiệu trời có thể sắp mưa.' },
      { id: 'vt-c15', word: 'silver', ipa: '/ˈsɪlvər/', partOfSpeech: 'adjective', meaningVi: 'Màu bạc', exampleEn: 'This belt has a shiny silver buckle.', exampleVi: 'Chiếc thắt lưng này có khóa màu bạc sáng bóng.' },
      { id: 'vt-c16', word: 'gold', ipa: '/ɡoʊld/', partOfSpeech: 'adjective', meaningVi: 'Màu vàng ánh kim', exampleEn: 'She chose a watch with a gold frame.', exampleVi: 'Cô ấy chọn chiếc đồng hồ viền vàng ánh kim.' },
    ],
  },

  // ==================== NHÓM 2: ĐỜI SỐNG THIẾT YẾU HẰNG NGÀY ====================
  {
    id: 'vt-daily-verbs',
    category: 'daily',
    isComplete: false,
    title: 'Động từ sinh hoạt hằng ngày',
    description: 'Những hành động cốt lõi lặp lại từ sáng đến tối — học để tự đặt câu ngay.',
    readingTips: [
      {
        title: 'Cách nói thói quen hằng ngày cực dễ',
        detail:
          'Dùng mẫu: I + [động từ] + [thời gian]. VD: I wake up at 7 A.M. • I study English every evening.',
        example: 'I wake up early and brush my teeth.',
        speakSample: 'I wake up early and brush my teeth.',
      },
    ],
    words: [
      { id: 'vt-dv1', word: 'wake up', ipa: '/weɪk ʌp/', partOfSpeech: 'phrase', meaningVi: 'Thức dậy', exampleEn: 'I usually wake up at six thirty.', exampleVi: 'Tôi thường thức dậy lúc sáu giờ rưỡi.' },
      { id: 'vt-dv2', word: 'brush teeth', ipa: '/brʌʃ tiːθ/', partOfSpeech: 'phrase', meaningVi: 'Đánh răng', exampleEn: 'Don’t forget to brush your teeth before bed.', exampleVi: 'Đừng quên đánh răng trước khi đi ngủ nhé.' },
      { id: 'vt-dv3', word: 'take a shower', ipa: '/teɪk ə ˈʃaʊər/', partOfSpeech: 'phrase', meaningVi: 'Tắm vòi sen', exampleEn: 'I like to take a warm shower in the evening.', exampleVi: 'Tôi thích tắm nước ấm vào buổi tối.' },
      { id: 'vt-dv4', word: 'eat', ipa: '/iːt/', partOfSpeech: 'verb', meaningVi: 'Ăn', exampleEn: 'What do you want to eat for lunch?', exampleVi: 'Trưa nay bạn muốn ăn gì?' },
      { id: 'vt-dv5', word: 'drink', ipa: '/drɪŋk/', partOfSpeech: 'verb', meaningVi: 'Uống', exampleEn: 'Remember to drink enough water every day.', exampleVi: 'Nhớ uống đủ nước mỗi ngày nhé.' },
      { id: 'vt-dv6', word: 'cook', ipa: '/kʊk/', partOfSpeech: 'verb', meaningVi: 'Nấu ăn', exampleEn: 'I sometimes cook dinner at home.', exampleVi: 'Thỉnh thoảng tôi tự nấu bữa tối ở nhà.' },
      { id: 'vt-dv7', word: 'study', ipa: '/ˈstʌdi/', partOfSpeech: 'verb', meaningVi: 'Học tập', exampleEn: 'She studies English for thirty minutes a day.', exampleVi: 'Cô ấy học tiếng Anh 30 phút mỗi ngày.' },
      { id: 'vt-dv8', word: 'work', ipa: '/wɜːrk/', partOfSpeech: 'verb', meaningVi: 'Làm việc', exampleEn: 'He works part-time as a tutor.', exampleVi: 'Anh ấy làm gia sư bán thời gian.' },
      { id: 'vt-dv9', word: 'buy', ipa: '/baɪ/', partOfSpeech: 'verb', meaningVi: 'Mua', exampleEn: 'I need to buy a new notebook.', exampleVi: 'Tôi cần mua một cuốn vở mới.' },
      { id: 'vt-dv10', word: 'pay', ipa: '/peɪ/', partOfSpeech: 'verb', meaningVi: 'Thanh toán / Trả tiền', exampleEn: 'Can I pay by bank transfer?', exampleVi: 'Tôi có thể chuyển khoản được không?' },
      { id: 'vt-dv11', word: 'call', ipa: '/kɔːl/', partOfSpeech: 'verb', meaningVi: 'Gọi điện', exampleEn: 'I will call you when I get home.', exampleVi: 'Tôi sẽ gọi cho bạn khi về tới nhà.' },
      { id: 'vt-dv12', word: 'wait', ipa: '/weɪt/', partOfSpeech: 'verb', meaningVi: 'Chờ đợi', exampleEn: 'Please wait here for five minutes.', exampleVi: 'Vui lòng chờ ở đây năm phút nhé.' },
      { id: 'vt-dv13', word: 'help', ipa: '/help/', partOfSpeech: 'verb', meaningVi: 'Giúp đỡ', exampleEn: 'Could you help me carry this bag?', exampleVi: 'Bạn giúp tôi xách chiếc túi này được không?' },
      { id: 'vt-dv14', word: 'sleep', ipa: '/sliːp/', partOfSpeech: 'verb', meaningVi: 'Ngủ', exampleEn: 'Getting enough sleep helps you remember words better.', exampleVi: 'Ngủ đủ giấc giúp bạn nhớ từ vựng tốt hơn.' },
    ],
  },
  {
    id: 'vt-body',
    category: 'daily',
    isComplete: false,
    title: 'Cơ thể & Sức khỏe',
    description: 'Các bộ phận cơ thể và cách mô tả triệu chứng thường gặp khi đi khám hoặc mua thuốc.',
    readingTips: [
      {
        title: 'Cách nói bị đau ở đâu',
        detail:
          'Mẫu dễ nhất: "My [bộ phận] hurts" (chân/lưng tôi đau) hoặc "I have a [bộ phận]ache" (headache = đau đầu, stomachache = đau bụng, toothache = đau răng).',
        example: 'I have a headache • My back hurts',
        speakSample: 'I have a headache. My back hurts.',
      },
    ],
    words: [
      { id: 'vt-bd1', word: 'head', ipa: '/hed/', partOfSpeech: 'noun', meaningVi: 'Cái đầu', exampleEn: 'Put on a helmet to protect your head.', exampleVi: 'Đội mũ bảo hiểm để bảo vệ đầu của bạn.' },
      { id: 'vt-bd2', word: 'eye', ipa: '/aɪ/', partOfSpeech: 'noun', meaningVi: 'Mắt', exampleEn: 'Rest your eyes after using the laptop for an hour.', exampleVi: 'Cho mắt nghỉ ngơi sau khi dùng laptop một tiếng.' },
      { id: 'vt-bd3', word: 'ear', ipa: '/ɪr/', partOfSpeech: 'noun', meaningVi: 'Tai', exampleEn: 'Listening with headphones helps train your ears.', exampleVi: 'Nghe bằng tai nghe giúp luyện đôi tai tốt hơn.' },
      { id: 'vt-bd4', word: 'nose', ipa: '/noʊz/', partOfSpeech: 'noun', meaningVi: 'Mũi', exampleEn: 'I have a runny nose because of the cold weather.', exampleVi: 'Tôi bị sổ mũi vì trời lạnh.' },
      { id: 'vt-bd5', word: 'mouth', ipa: '/maʊθ/', partOfSpeech: 'noun', meaningVi: 'Miệng', exampleEn: 'Open your mouth wide when practicing vowel sounds.', exampleVi: 'Mở khẩu hình miệng rõ khi luyện nguyên âm.' },
      { id: 'vt-bd6', word: 'hand', ipa: '/hænd/', partOfSpeech: 'noun', meaningVi: 'Bàn tay', exampleEn: 'Wash your hands before eating.', exampleVi: 'Rửa tay trước khi ăn nhé.' },
      { id: 'vt-bd7', word: 'leg', ipa: '/leɡ/', partOfSpeech: 'noun', meaningVi: 'Chân (cẳng chân)', exampleEn: 'My legs feel sore after walking up the hill.', exampleVi: 'Chân tôi thấy mỏi sau khi đi bộ lên dốc.' },
      { id: 'vt-bd8', word: 'stomach', ipa: '/ˈstʌmək/', partOfSpeech: 'noun', meaningVi: 'Bụng / Dạ dày (ch đọc /k/)', exampleEn: 'Don’t drink strong coffee on an empty stomach.', exampleVi: 'Đừng uống cà phê đậm khi bụng đói.' },
      { id: 'vt-bd9', word: 'back', ipa: '/bæk/', partOfSpeech: 'noun', meaningVi: 'Lưng', exampleEn: 'Sit up straight so your back doesn’t hurt.', exampleVi: 'Ngồi thẳng lưng để khỏi bị đau lưng.' },
      { id: 'vt-bd10', word: 'headache', ipa: '/ˈhedeɪk/', partOfSpeech: 'noun', meaningVi: 'Cơn đau đầu', exampleEn: 'I had a slight headache this afternoon.', exampleVi: 'Chiều nay tôi bị hơi đau đầu.' },
      { id: 'vt-bd11', word: 'fever', ipa: '/ˈfiːvər/', partOfSpeech: 'noun', meaningVi: 'Cơn sốt', exampleEn: 'He stayed home because he had a fever.', exampleVi: 'Anh ấy ở nhà vì bị sốt.' },
      { id: 'vt-bd12', word: 'cough', ipa: '/kɒf/', partOfSpeech: 'noun', meaningVi: 'Ho (gh đọc là /f/)', exampleEn: 'Drink warm honey tea for a dry cough.', exampleVi: 'Uống trà mật ong ấm khi bị ho khan.' },
      { id: 'vt-bd13', word: 'medicine', ipa: '/ˈmedɪsn/', partOfSpeech: 'noun', meaningVi: 'Thuốc uống', exampleEn: 'Take this medicine twice a day after meals.', exampleVi: 'Uống thuốc này hai lần một ngày sau bữa ăn.' },
      { id: 'vt-bd14', word: 'healthy', ipa: '/ˈhelθi/', partOfSpeech: 'adjective', meaningVi: 'Khỏe mạnh / Lành mạnh', exampleEn: 'Eating vegetables keeps you healthy.', exampleVi: 'Ăn rau củ giúp bạn khỏe mạnh.' },
    ],
  },
  {
    id: 'vt-clothes',
    category: 'daily',
    isComplete: false,
    title: 'Quần áo & Phụ kiện',
    description: 'Trang phục hằng ngày và từ khóa khi đi thử đồ, mua sắm.',
    readingTips: [
      {
        title: 'Những món đồ luôn ở dạng số nhiều',
        detail:
          'jeans, pants (quần dài), shoes (giày), socks (tất), glasses (kính) luôn có đuôi -s và đi với "a pair of..." (a pair of jeans = một chiếc quần jeans).',
        example: 'a pair of jeans • a pair of white shoes',
        speakSample: 'a pair of jeans, a pair of white shoes.',
      },
    ],
    words: [
      { id: 'vt-cl1', word: 'shirt', ipa: '/ʃɜːrt/', partOfSpeech: 'noun', meaningVi: 'Áo sơ mi', exampleEn: 'He ironed his white shirt for the meeting.', exampleVi: 'Anh ấy ủi chiếc áo sơ mi trắng cho buổi họp.' },
      { id: 'vt-cl2', word: 'T-shirt', ipa: '/ˈtiːʃɜːrt/', partOfSpeech: 'noun', meaningVi: 'Áo thun', exampleEn: 'A cotton T-shirt is very comfortable.', exampleVi: 'Áo thun cotton mặc rất thoải mái.' },
      { id: 'vt-cl3', word: 'jacket', ipa: '/ˈdʒækɪt/', partOfSpeech: 'noun', meaningVi: 'Áo khoác', exampleEn: 'Bring a warm jacket when going out at night.', exampleVi: 'Mang theo áo khoác ấm khi ra ngoài buổi tối nhé.' },
      { id: 'vt-cl4', word: 'jeans', ipa: '/dʒiːnz/', partOfSpeech: 'noun', meaningVi: 'Quần jeans', exampleEn: 'Blue jeans match almost every top.', exampleVi: 'Quần jeans xanh hợp với hầu hết mọi kiểu áo.' },
      { id: 'vt-cl5', word: 'dress', ipa: '/dres/', partOfSpeech: 'noun', meaningVi: 'Váy liền thân / Đầm', exampleEn: 'She wore a lovely dress to the party.', exampleVi: 'Cô ấy mặc một chiếc đầm rất xinh đi tiệc.' },
      { id: 'vt-cl6', word: 'shoes', ipa: '/ʃuːz/', partOfSpeech: 'noun', meaningVi: 'Đôi giày', exampleEn: 'These running shoes feel really light.', exampleVi: 'Đôi giày chạy bộ này đi rất nhẹ.' },
      { id: 'vt-cl7', word: 'socks', ipa: '/sɒks/', partOfSpeech: 'noun', meaningVi: 'Đôi tất / Vớ', exampleEn: 'Wear thick socks when it is cold.', exampleVi: 'Đi tất dày vào lúc trời lạnh nhé.' },
      { id: 'vt-cl8', word: 'belt', ipa: '/belt/', partOfSpeech: 'noun', meaningVi: 'Thắt lưng / Dây nịt', exampleEn: 'I like a black belt with a silver buckle.', exampleVi: 'Tôi thích thắt lưng đen có khóa bạc.' },
      { id: 'vt-cl9', word: 'hat', ipa: '/hæt/', partOfSpeech: 'noun', meaningVi: 'Mũ / Nón', exampleEn: 'Wear a hat on sunny days.', exampleVi: 'Đội mũ vào những ngày nắng nhé.' },
      { id: 'vt-cl10', word: 'bag', ipa: '/bæɡ/', partOfSpeech: 'noun', meaningVi: 'Túi xách / Ba lô', exampleEn: 'My laptop fits neatly inside this bag.', exampleVi: 'Laptop của tôi để vừa gọn trong chiếc túi này.' },
      { id: 'vt-cl11', word: 'glasses', ipa: '/ˈɡlæsɪz/', partOfSpeech: 'noun', meaningVi: 'Mắt kính', exampleEn: 'Where did I put my glasses?', exampleVi: 'Tôi để kính ở đâu rồi nhỉ?' },
      { id: 'vt-cl12', word: 'size', ipa: '/saɪz/', partOfSpeech: 'noun', meaningVi: 'Kích cỡ', exampleEn: 'Do you have this jacket in size M?', exampleVi: 'Bạn có chiếc áo khoác này cỡ M không?' },
    ],
  },
  {
    id: 'vt-home',
    category: 'daily',
    isComplete: false,
    title: 'Đồ dùng trong nhà',
    description: 'Các phòng và vật dụng quen thuộc xung quanh nhà ở và góc học tập.',
    words: [
      { id: 'vt-hm1', word: 'bedroom', ipa: '/ˈbedruːm/', partOfSpeech: 'noun', meaningVi: 'Phòng ngủ', exampleEn: 'My desk is next to the bedroom window.', exampleVi: 'Bàn học của tôi đặt cạnh cửa sổ phòng ngủ.' },
      { id: 'vt-hm2', word: 'kitchen', ipa: '/ˈkɪtʃɪn/', partOfSpeech: 'noun', meaningVi: 'Nhà bếp', exampleEn: 'Something smells delicious in the kitchen.', exampleVi: 'Trong bếp có mùi gì đó thơm quá.' },
      { id: 'vt-hm3', word: 'bathroom', ipa: '/ˈbæθruːm/', partOfSpeech: 'noun', meaningVi: 'Phòng tắm / Nhà vệ sinh', exampleEn: 'Excuse me, where is the bathroom?', exampleVi: 'Xin lỗi, nhà vệ sinh ở đâu ạ?' },
      { id: 'vt-hm4', word: 'bed', ipa: '/bed/', partOfSpeech: 'noun', meaningVi: 'Cái giường', exampleEn: 'I usually go to bed around eleven.', exampleVi: 'Tôi thường đi ngủ khoảng 11 giờ.' },
      { id: 'vt-hm5', word: 'desk', ipa: '/desk/', partOfSpeech: 'noun', meaningVi: 'Bàn học / Bàn làm việc', exampleEn: 'Keep your study desk clean and tidy.', exampleVi: 'Giữ bàn học của bạn sạch sẽ và gọn gàng.' },
      { id: 'vt-hm6', word: 'chair', ipa: '/tʃer/', partOfSpeech: 'noun', meaningVi: 'Cái ghế', exampleEn: 'Please pull up a chair and sit down.', exampleVi: 'Vui lòng kéo ghế lại và ngồi xuống đi.' },
      { id: 'vt-hm7', word: 'door', ipa: '/dɔːr/', partOfSpeech: 'noun', meaningVi: 'Cửa ra vào', exampleEn: 'Please close the door softly.', exampleVi: 'Vui lòng đóng cửa nhẹ tay nhé.' },
      { id: 'vt-hm8', word: 'window', ipa: '/ˈwɪndoʊ/', partOfSpeech: 'noun', meaningVi: 'Cửa sổ', exampleEn: 'Open the window to let fresh air in.', exampleVi: 'Mở cửa sổ cho không khí trong lành vào phòng.' },
      { id: 'vt-hm9', word: 'key', ipa: '/kiː/', partOfSpeech: 'noun', meaningVi: 'Chìa khóa', exampleEn: 'Don’t forget your house keys before leaving.', exampleVi: 'Đừng quên chìa khóa nhà trước khi ra ngoài.' },
      { id: 'vt-hm10', word: 'phone', ipa: '/foʊn/', partOfSpeech: 'noun', meaningVi: 'Điện thoại', exampleEn: 'My phone battery is almost full.', exampleVi: 'Pin điện thoại của tôi gần đầy rồi.' },
      { id: 'vt-hm11', word: 'charger', ipa: '/ˈtʃɑːrdʒər/', partOfSpeech: 'noun', meaningVi: 'Cục sạc', exampleEn: 'Can I borrow your phone charger?', exampleVi: 'Cho tôi mượn cục sạc điện thoại được không?' },
      { id: 'vt-hm12', word: 'lamp', ipa: '/læmp/', partOfSpeech: 'noun', meaningVi: 'Đèn bàn / Đèn ngủ', exampleEn: 'Turn on the desk lamp when reading at night.', exampleVi: 'Bật đèn bàn lên khi đọc sách buổi tối nhé.' },
      { id: 'vt-hm13', word: 'mirror', ipa: '/ˈmɪrər/', partOfSpeech: 'noun', meaningVi: 'Cái gương', exampleEn: 'Practice speaking English in front of a mirror.', exampleVi: 'Tập nói tiếng Anh trước gương rất hiệu quả.' },
      { id: 'vt-hm14', word: 'umbrella', ipa: '/ʌmˈbrelə/', partOfSpeech: 'noun', meaningVi: 'Cái ô / Dù', exampleEn: 'Always keep a small umbrella in your bag.', exampleVi: 'Luôn để sẵn một chiếc ô nhỏ trong túi nhé.' },
    ],
  },
  {
    id: 'vt-places',
    category: 'daily',
    isComplete: false,
    title: 'Địa điểm & Phương tiện',
    description: 'Nơi chốn hay lui tới hằng ngày, phương tiện đi lại và hướng dẫn đường.',
    readingTips: [
      {
        title: 'Cách nói đi bằng phương tiện gì',
        detail:
          'Dùng "by + phương tiện" (KHÔNG có a/the): by bus, by motorbike, by car, by plane. Riêng đi bộ nói là "on foot".',
        example: 'go to school by motorbike • walk on foot',
        speakSample: 'go to school by motorbike. go by bus. go on foot.',
      },
    ],
    words: [
      { id: 'vt-pl1', word: 'home', ipa: '/hoʊm/', partOfSpeech: 'noun', meaningVi: 'Nhà (go home không cần "to")', exampleEn: 'I usually get home at five thirty.', exampleVi: 'Tôi thường về tới nhà lúc năm giờ rưỡi.' },
      { id: 'vt-pl2', word: 'school', ipa: '/skuːl/', partOfSpeech: 'noun', meaningVi: 'Trường học', exampleEn: 'The library is inside our school.', exampleVi: 'Thư viện nằm ngay trong trường chúng tôi.' },
      { id: 'vt-pl3', word: 'university', ipa: '/ˌjuːnɪˈvɜːrsəti/', partOfSpeech: 'noun', meaningVi: 'Trường đại học', exampleEn: 'I study IT at Da Lat University.', exampleVi: 'Tôi học ngành CNTT tại Trường Đại học Đà Lạt.' },
      { id: 'vt-pl4', word: 'supermarket', ipa: '/ˈsuːpərmɑːrkɪt/', partOfSpeech: 'noun', meaningVi: 'Siêu thị', exampleEn: 'Let’s stop by the supermarket to buy fruit.', exampleVi: 'Ghé siêu thị mua ít trái cây nhé.' },
      { id: 'vt-pl5', word: 'hospital', ipa: '/ˈhɒspɪtl/', partOfSpeech: 'noun', meaningVi: 'Bệnh viện', exampleEn: 'The city hospital is ten minutes away.', exampleVi: 'Bệnh viện thành phố cách đây mười phút.' },
      { id: 'vt-pl6', word: 'pharmacy', ipa: '/ˈfɑːrməsi/', partOfSpeech: 'noun', meaningVi: 'Hiệu thuốc', exampleEn: 'Is there a pharmacy near here?', exampleVi: 'Gần đây có hiệu thuốc nào không?' },
      { id: 'vt-pl7', word: 'bank', ipa: '/bæŋk/', partOfSpeech: 'noun', meaningVi: 'Ngân hàng', exampleEn: 'The bank closes at four thirty P.M.', exampleVi: 'Ngân hàng đóng cửa lúc bốn giờ rưỡi chiều.' },
      { id: 'vt-pl8', word: 'airport', ipa: '/ˈerpɔːrt/', partOfSpeech: 'noun', meaningVi: 'Sân bay', exampleEn: 'We need to arrive at the airport two hours early.', exampleVi: 'Chúng ta cần đến sân bay sớm hai tiếng.' },
      { id: 'vt-pl9', word: 'motorbike', ipa: '/ˈmoʊtərbaɪk/', partOfSpeech: 'noun', meaningVi: 'Xe máy', exampleEn: 'Most students travel around town by motorbike.', exampleVi: 'Đa số sinh viên đi lại trong phố bằng xe máy.' },
      { id: 'vt-pl10', word: 'bus', ipa: '/bʌs/', partOfSpeech: 'noun', meaningVi: 'Xe buýt', exampleEn: 'The bus comes every fifteen minutes.', exampleVi: 'Cứ 15 phút lại có một chuyến xe buýt.' },
      { id: 'vt-pl11', word: 'car', ipa: '/kɑːr/', partOfSpeech: 'noun', meaningVi: 'Ô tô', exampleEn: 'We booked a car to go to the airport.', exampleVi: 'Chúng tôi đặt một chiếc ô tô đi ra sân bay.' },
      { id: 'vt-pl12', word: 'left', ipa: '/left/', partOfSpeech: 'adverb', meaningVi: 'Bên trái', exampleEn: 'Turn left at the traffic light.', exampleVi: 'Rẽ trái ở cột đèn giao thông.' },
      { id: 'vt-pl13', word: 'right', ipa: '/raɪt/', partOfSpeech: 'adverb', meaningVi: 'Bên phải', exampleEn: 'The cafe is on your right.', exampleVi: 'Quán cà phê nằm ở bên tay phải bạn.' },
      { id: 'vt-pl14', word: 'straight', ipa: '/streɪt/', partOfSpeech: 'adverb', meaningVi: 'Đi thẳng (gh câm)', exampleEn: 'Go straight for two hundred meters.', exampleVi: 'Đi thẳng khoảng hai trăm mét.' },
    ],
  },
  {
    id: 'vt-family',
    category: 'daily',
    isComplete: false,
    title: 'Gia đình & Người quen',
    description: 'Các thành viên trong nhà và những mối quan hệ gần gũi.',
    readingTips: [
      {
        title: 'Phân biệt anh/em trai và chị/em gái',
        detail:
          'Ghép older (lớn hơn) hoặc younger (nhỏ hơn) phía trước: older brother (anh trai), younger sister (em gái).',
        example: 'older sister • younger brother',
        speakSample: 'older sister, younger brother.',
      },
    ],
    words: [
      { id: 'vt-f1', word: 'mother', ipa: '/ˈmʌðər/', partOfSpeech: 'noun', meaningVi: 'Mẹ (thân mật: mom)', exampleEn: 'My mother cooks delicious meals.', exampleVi: 'Mẹ tôi nấu những bữa ăn rất ngon.' },
      { id: 'vt-f2', word: 'father', ipa: '/ˈfɑːðər/', partOfSpeech: 'noun', meaningVi: 'Bố / Cha (thân mật: dad)', exampleEn: 'My father enjoys drinking morning tea.', exampleVi: 'Bố tôi thích uống trà sáng.' },
      { id: 'vt-f3', word: 'parents', ipa: '/ˈperənts/', partOfSpeech: 'noun', meaningVi: 'Bố mẹ', exampleEn: 'I call my parents every week.', exampleVi: 'Tôi gọi điện cho bố mẹ mỗi tuần.' },
      { id: 'vt-f4', word: 'brother', ipa: '/ˈbrʌðər/', partOfSpeech: 'noun', meaningVi: 'Anh / Em trai', exampleEn: 'My younger brother loves playing football.', exampleVi: 'Em trai tôi thích chơi bóng đá.' },
      { id: 'vt-f5', word: 'sister', ipa: '/ˈsɪstər/', partOfSpeech: 'noun', meaningVi: 'Chị / Em gái', exampleEn: 'My older sister lives in another city.', exampleVi: 'Chị gái tôi sống ở thành phố khác.' },
      { id: 'vt-f6', word: 'grandparents', ipa: '/ˈɡrænperənts/', partOfSpeech: 'noun', meaningVi: 'Ông bà', exampleEn: 'We visit our grandparents during holidays.', exampleVi: 'Chúng tôi thăm ông bà vào các dịp lễ.' },
      { id: 'vt-f10', word: 'cousin', ipa: '/ˈkʌzn/', partOfSpeech: 'noun', meaningVi: 'Anh/chị/em họ', exampleEn: 'My cousin is studying in Da Lat too.', exampleVi: 'Em họ tôi cũng đang học ở Đà Lạt.' },
      { id: 'vt-f7', word: 'friend', ipa: '/frend/', partOfSpeech: 'noun', meaningVi: 'Bạn bè', exampleEn: 'She has been my best friend for years.', exampleVi: 'Cô ấy là bạn thân của tôi nhiều năm rồi.' },
      { id: 'vt-f8', word: 'teacher', ipa: '/ˈtiːtʃər/', partOfSpeech: 'noun', meaningVi: 'Giáo viên', exampleEn: 'Our teacher explains lessons very clearly.', exampleVi: 'Giáo viên của chúng tôi giảng bài rất dễ hiểu.' },
      { id: 'vt-f9', word: 'student', ipa: '/ˈstjuːdənt/', partOfSpeech: 'noun', meaningVi: 'Học sinh / Sinh viên', exampleEn: 'I am a university student.', exampleVi: 'Tôi là sinh viên đại học.' },
    ],
  },
  {
    id: 'vt-food',
    category: 'daily',
    isComplete: false,
    title: 'Đồ ăn & Thức uống',
    description: 'Những món ăn và đồ uống cơ bản dùng khi đi ăn hoặc gọi món.',
    readingTips: [
      {
        title: 'Danh từ không đếm được (không thêm "s")',
        detail:
          'water, coffee, tea, milk, rice, bread không thêm "s". Hãy ghép đơn vị: a cup of coffee (1 tách cà phê), a glass of water (1 ly nước), a bowl of noodles (1 tô mì).',
        example: 'a cup of coffee • a glass of water • a bowl of noodles',
        speakSample: 'a cup of coffee, a glass of water, a bowl of noodles.',
      },
    ],
    words: [
      { id: 'vt-fd1', word: 'water', ipa: '/ˈwɔːtər/', partOfSpeech: 'noun', meaningVi: 'Nước lọc', exampleEn: 'Can I have a glass of water, please?', exampleVi: 'Cho tôi một ly nước lọc nhé?' },
      { id: 'vt-fd2', word: 'coffee', ipa: '/ˈkɒfi/', partOfSpeech: 'noun', meaningVi: 'Cà phê', exampleEn: 'I drink a cup of coffee every morning.', exampleVi: 'Tôi uống một ly cà phê mỗi sáng.' },
      { id: 'vt-fd3', word: 'tea', ipa: '/tiː/', partOfSpeech: 'noun', meaningVi: 'Trà', exampleEn: 'Would you like hot tea or iced tea?', exampleVi: 'Bạn muốn trà nóng hay trà đá?' },
      { id: 'vt-fd4', word: 'milk', ipa: '/mɪlk/', partOfSpeech: 'noun', meaningVi: 'Sữa', exampleEn: 'Add a little milk to your coffee.', exampleVi: 'Thêm một chút sữa vào cà phê của bạn đi.' },
      { id: 'vt-fd5', word: 'rice', ipa: '/raɪs/', partOfSpeech: 'noun', meaningVi: 'Cơm / Gạo', exampleEn: 'Vietnamese people eat rice almost every day.', exampleVi: 'Người Việt ăn cơm gần như mỗi ngày.' },
      { id: 'vt-fd6', word: 'bread', ipa: '/bred/', partOfSpeech: 'noun', meaningVi: 'Bánh mì', exampleEn: 'I had bread and eggs for breakfast.', exampleVi: 'Tôi ăn bánh mì với trứng cho bữa sáng.' },
      { id: 'vt-fd7', word: 'noodles', ipa: '/ˈnuːdlz/', partOfSpeech: 'noun', meaningVi: 'Mì / Phở / Bún', exampleEn: 'Hot noodles taste great on a rainy day.', exampleVi: 'Mì nóng ăn rất ngon vào ngày mưa.' },
      { id: 'vt-fd10', word: 'egg', ipa: '/eɡ/', partOfSpeech: 'noun', meaningVi: 'Quả trứng', exampleEn: 'Do you prefer boiled eggs or fried eggs?', exampleVi: 'Bạn thích trứng luộc hay trứng chiên?' },
      { id: 'vt-fd11', word: 'vegetable', ipa: '/ˈvedʒtəbl/', partOfSpeech: 'noun', meaningVi: 'Rau củ (đọc gọn 3 âm tiết)', exampleEn: 'Da Lat is famous for fresh vegetables.', exampleVi: 'Đà Lạt nổi tiếng với rau củ tươi ngon.' },
      { id: 'vt-fd8', word: 'fruit', ipa: '/fruːt/', partOfSpeech: 'noun', meaningVi: 'Trái cây / Hoa quả', exampleEn: 'Fresh fruit is good for your health.', exampleVi: 'Trái cây tươi rất tốt cho sức khỏe.' },
      { id: 'vt-fd9', word: 'cake', ipa: '/keɪk/', partOfSpeech: 'noun', meaningVi: 'Bánh ngọt', exampleEn: 'We bought a chocolate cake for her birthday.', exampleVi: 'Chúng tôi mua bánh sô-cô-la cho sinh nhật cô ấy.' },
      { id: 'vt-fd12', word: 'soup', ipa: '/suːp/', partOfSpeech: 'noun', meaningVi: 'Món súp / Canh', exampleEn: 'Warm soup feels comforting on a cold night.', exampleVi: 'Bát canh nóng rất dễ chịu vào buổi tối lạnh.' },
    ],
  },
  {
    id: 'vt-weather',
    category: 'daily',
    isComplete: false,
    title: 'Thời tiết & Cảm xúc',
    description: 'Cách nói trời nắng mưa và diễn đạt tâm trạng thường ngày.',
    readingTips: [
      {
        title: 'Mẫu câu hỏi & trả lời thời tiết',
        detail:
          'Hỏi: "What’s the weather like today?" → Trả lời bằng chủ ngữ giả "It is + tính từ" (It is cool and foggy today).',
        example: 'What is the weather like today? — It is sunny and cool.',
        speakSample: 'What is the weather like today? It is sunny and cool.',
      },
    ],
    words: [
      { id: 'vt-w1', word: 'sunny', ipa: '/ˈsʌni/', partOfSpeech: 'adjective', meaningVi: 'Có nắng', exampleEn: 'It is warm and sunny outside.', exampleVi: 'Bên ngoài trời ấm và có nắng.' },
      { id: 'vt-w2', word: 'rainy', ipa: '/ˈreɪni/', partOfSpeech: 'adjective', meaningVi: 'Có mưa', exampleEn: 'Don’t forget your umbrella on a rainy day.', exampleVi: 'Đừng quên mang ô vào ngày mưa nhé.' },
      { id: 'vt-w3', word: 'cloudy', ipa: '/ˈklaʊdi/', partOfSpeech: 'adjective', meaningVi: 'Nhiều mây', exampleEn: 'The sky looks cloudy this afternoon.', exampleVi: 'Bầu trời chiều nay trông nhiều mây.' },
      { id: 'vt-w10', word: 'foggy', ipa: '/ˈfɒɡi/', partOfSpeech: 'adjective', meaningVi: 'Có sương mù', exampleEn: 'Early mornings are often foggy in the mountains.', exampleVi: 'Sáng sớm trên núi thường có sương mù.' },
      { id: 'vt-w11', word: 'cool', ipa: '/kuːl/', partOfSpeech: 'adjective', meaningVi: 'Mát mẻ / Se lạnh', exampleEn: 'The air feels fresh and cool tonight.', exampleVi: 'Không khí tối nay thật trong lành và mát mẻ.' },
      { id: 'vt-w4', word: 'cold', ipa: '/koʊld/', partOfSpeech: 'adjective', meaningVi: 'Lạnh', exampleEn: 'It gets quite cold at night in Da Lat.', exampleVi: 'Ở Đà Lạt ban đêm trời khá lạnh.' },
      { id: 'vt-w5', word: 'hot', ipa: '/hɒt/', partOfSpeech: 'adjective', meaningVi: 'Nóng', exampleEn: 'Be careful, the soup is very hot.', exampleVi: 'Cẩn thận nhé, món súp rất nóng.' },
      { id: 'vt-w6', word: 'happy', ipa: '/ˈhæpi/', partOfSpeech: 'adjective', meaningVi: 'Vui vẻ / Hạnh phúc', exampleEn: 'I feel happy when I learn something new.', exampleVi: 'Tôi thấy vui khi học được điều gì đó mới.' },
      { id: 'vt-w7', word: 'tired', ipa: '/ˈtaɪərd/', partOfSpeech: 'adjective', meaningVi: 'Mệt mỏi', exampleEn: 'I am a bit tired after a long day.', exampleVi: 'Tôi hơi mệt sau một ngày dài.' },
      { id: 'vt-w8', word: 'hungry', ipa: '/ˈhʌŋɡri/', partOfSpeech: 'adjective', meaningVi: 'Đói bụng', exampleEn: 'Are you hungry? Let’s get some lunch.', exampleVi: 'Bạn đói chưa? Đi ăn trưa thôi.' },
      { id: 'vt-w9', word: 'excited', ipa: '/ɪkˈsaɪtɪd/', partOfSpeech: 'adjective', meaningVi: 'Hào hứng / Phấn khích', exampleEn: 'I am excited about the upcoming trip.', exampleVi: 'Tôi rất hào hứng về chuyến đi sắp tới.' },
      { id: 'vt-w12', word: 'relaxed', ipa: '/rɪˈlækst/', partOfSpeech: 'adjective', meaningVi: 'Thư giãn / Thoải mái', exampleEn: 'Listening to music makes me feel relaxed.', exampleVi: 'Nghe nhạc giúp tôi cảm thấy thư giãn.' },
    ],
  },
  {
    id: 'vt-animals',
    category: 'daily',
    isComplete: false,
    title: 'Con vật',
    description: 'Tên các loài vật gần gũi trong đời sống và thiên nhiên.',
    words: [
      { id: 'vt-a1', word: 'dog', ipa: '/dɒɡ/', partOfSpeech: 'noun', meaningVi: 'Con chó', exampleEn: 'My neighbor has a friendly dog.', exampleVi: 'Hàng xóm tôi có một chú chó rất thân thiện.' },
      { id: 'vt-a2', word: 'cat', ipa: '/kæt/', partOfSpeech: 'noun', meaningVi: 'Con mèo', exampleEn: 'The cat is sleeping on the sofa.', exampleVi: 'Con mèo đang ngủ trên ghế sofa.' },
      { id: 'vt-a3', word: 'bird', ipa: '/bɜːrd/', partOfSpeech: 'noun', meaningVi: 'Con chim', exampleEn: 'Birds sing early in the morning.', exampleVi: 'Chim hót vào sáng sớm.' },
      { id: 'vt-a4', word: 'fish', ipa: '/fɪʃ/', partOfSpeech: 'noun', meaningVi: 'Con cá (số nhiều vẫn là fish)', exampleEn: 'There are colorful fish in the pond.', exampleVi: 'Có nhiều con cá đầy màu sắc trong ao.' },
      { id: 'vt-a5', word: 'rabbit', ipa: '/ˈræbɪt/', partOfSpeech: 'noun', meaningVi: 'Con thỏ', exampleEn: 'A white rabbit loves eating carrots.', exampleVi: 'Chú thỏ trắng thích ăn cà rốt.' },
      { id: 'vt-a6', word: 'duck', ipa: '/dʌk/', partOfSpeech: 'noun', meaningVi: 'Con vịt', exampleEn: 'Three ducks are swimming in the lake.', exampleVi: 'Ba con vịt đang bơi dưới hồ.' },
      { id: 'vt-a7', word: 'chicken', ipa: '/ˈtʃɪkɪn/', partOfSpeech: 'noun', meaningVi: 'Con gà', exampleEn: 'My grandparents raise chickens in the garden.', exampleVi: 'Ông bà tôi nuôi gà trong vườn.' },
      { id: 'vt-a8', word: 'elephant', ipa: '/ˈelɪfənt/', partOfSpeech: 'noun', meaningVi: 'Con voi', exampleEn: 'An elephant has very big ears.', exampleVi: 'Con voi có đôi tai rất to.' },
      { id: 'vt-a9', word: 'tiger', ipa: '/ˈtaɪɡər/', partOfSpeech: 'noun', meaningVi: 'Con hổ', exampleEn: 'The tiger runs extremely fast.', exampleVi: 'Con hổ chạy cực kỳ nhanh.' },
      { id: 'vt-a10', word: 'bear', ipa: '/ber/', partOfSpeech: 'noun', meaningVi: 'Con gấu', exampleEn: 'Bears sleep a lot in winter.', exampleVi: 'Gấu ngủ rất nhiều vào mùa đông.' },
      { id: 'vt-a11', word: 'horse', ipa: '/hɔːrs/', partOfSpeech: 'noun', meaningVi: 'Con ngựa', exampleEn: 'The horse is running across the green field.', exampleVi: 'Con ngựa đang chạy qua cánh đồng xanh.' },
      { id: 'vt-a12', word: 'butterfly', ipa: '/ˈbʌtərflaɪ/', partOfSpeech: 'noun', meaningVi: 'Con bướm', exampleEn: 'A blue butterfly landed on the flower.', exampleVi: 'Một con bướm xanh đậu trên bông hoa.' },
    ],
  },

  // ==================== NHÓM 3: CHUYÊN NGÀNH IT ====================
  {
    id: 'vt-it-tech',
    category: 'it',
    isComplete: false,
    title: 'Công nghệ thông tin (IT)',
    description: 'Từ vựng cốt lõi ngành IT dùng khi đọc tài liệu kỹ thuật, làm đồ án và phỏng vấn.',
    readingTips: [
      {
        title: 'Các từ IT hay phát âm nhầm nhất',
        detail:
          'cache đọc là /kæʃ/ (giống "cash", không đọc "kếch"); queue đọc là /kjuː/ (như chữ cái Q); archive đọc là /ˈɑːrkaɪv/.',
        example: 'clear the cache • message queue • project archive',
        speakSample: 'clear the cache, message queue, project archive.',
      },
      {
        title: 'Mẹo nhấn trọng âm',
        detail:
          'Danh từ dài thường nhấn âm 1 (DA-tabase, AL-gorithm, IN-terface); động từ kỹ thuật 2 âm tiết thường nhấn âm 2 (de-BUG, de-PLOY, en-CRYPT).',
        example: 'database, algorithm, deploy, encrypt',
        speakSample: 'database, algorithm, deploy, encrypt.',
      },
      {
        title: 'Đọc từ viết tắt quen thuộc',
        detail:
          'API, URL, UI/UX đọc từng chữ cái; JSON đọc là "Jay-son" (/ˈdʒeɪsən/); SQL có thể đọc từng chữ hoặc "sequel" (/ˈsiːkwəl/).',
        example: 'JSON file, REST API, SQL database',
        speakSample: 'JSON file, REST API, SQL database.',
      },
    ],
    words: [
      { id: 'vt-it-1', word: 'software', ipa: '/ˈsɒftwer/', partOfSpeech: 'noun', meaningVi: 'Phần mềm', exampleEn: 'Our team is developing web software for students.', exampleVi: 'Nhóm chúng tôi đang phát triển phần mềm web cho sinh viên.' },
      { id: 'vt-it-2', word: 'hardware', ipa: '/ˈhɑːrdwer/', partOfSpeech: 'noun', meaningVi: 'Phần cứng', exampleEn: 'Upgrading the hardware makes the laptop run faster.', exampleVi: 'Nâng cấp phần cứng giúp laptop chạy nhanh hơn.' },
      { id: 'vt-it-3', word: 'database', ipa: '/ˈdeɪtəbeɪs/', partOfSpeech: 'noun', meaningVi: 'Cơ sở dữ liệu', exampleEn: 'All user accounts are stored securely in the database.', exampleVi: 'Mọi tài khoản người dùng được lưu trữ an toàn trong cơ sở dữ liệu.' },
      { id: 'vt-it-4', word: 'algorithm', ipa: '/ˈælɡərɪðəm/', partOfSpeech: 'noun', meaningVi: 'Thuật toán', exampleEn: 'This search algorithm finds matching results in milliseconds.', exampleVi: 'Thuật toán tìm kiếm này tìm ra kết quả khớp chỉ trong vài mili giây.' },
      { id: 'vt-it-5', word: 'interface', ipa: '/ˈɪntərfeɪs/', partOfSpeech: 'noun', meaningVi: 'Giao diện', exampleEn: 'Users prefer a clean and easy-to-use interface.', exampleVi: 'Người dùng thích một giao diện gọn gàng và dễ sử dụng.' },
      { id: 'vt-it-6', word: 'server', ipa: '/ˈsɜːrvər/', partOfSpeech: 'noun', meaningVi: 'Máy chủ', exampleEn: 'The client sends a request to the server over HTTPS.', exampleVi: 'Máy khách gửi yêu cầu tới máy chủ qua giao thức HTTPS.' },
      { id: 'vt-it-7', word: 'client', ipa: '/ˈklaɪənt/', partOfSpeech: 'noun', meaningVi: 'Máy khách / Ứng dụng phía người dùng', exampleEn: 'The chat client connects to multiple rooms at once.', exampleVi: 'Ứng dụng chat máy khách kết nối tới nhiều phòng cùng lúc.' },
      { id: 'vt-it-8', word: 'bug', ipa: '/bʌɡ/', partOfSpeech: 'noun', meaningVi: 'Lỗi phần mềm / Lỗi code', exampleEn: 'We found a small bug in the login form.', exampleVi: 'Chúng tôi phát hiện một lỗi nhỏ ở biểu mẫu đăng nhập.' },
      { id: 'vt-it-9', word: 'debug', ipa: '/ˌdiːˈbʌɡ/', partOfSpeech: 'verb', meaningVi: 'Gỡ lỗi / Tìm và sửa lỗi code', exampleEn: 'It took me twenty minutes to debug that function.', exampleVi: 'Tôi mất hai mươi phút để gỡ lỗi hàm đó.' },
      { id: 'vt-it-10', word: 'deploy', ipa: '/dɪˈplɔɪ/', partOfSpeech: 'verb', meaningVi: 'Triển khai (đưa lên chạy thật)', exampleEn: 'We plan to deploy the new version this Friday.', exampleVi: 'Chúng tôi dự định triển khai phiên bản mới vào thứ Sáu này.' },
      { id: 'vt-it-11', word: 'encrypt', ipa: '/ɪnˈkrɪpt/', partOfSpeech: 'verb', meaningVi: 'Mã hóa (dữ liệu)', exampleEn: 'Always encrypt sensitive messages before sending them.', exampleVi: 'Luôn mã hóa các tin nhắn nhạy cảm trước khi gửi đi.' },
      { id: 'vt-it-12', word: 'framework', ipa: '/ˈfreɪmwɜːrk/', partOfSpeech: 'noun', meaningVi: 'Khung phát triển phần mềm', exampleEn: 'React is a popular framework for building web apps.', exampleVi: 'React là một bộ khung phổ biến để xây dựng ứng dụng web.' },
      { id: 'vt-it-13', word: 'cache', ipa: '/kæʃ/', partOfSpeech: 'noun', meaningVi: 'Bộ nhớ đệm', exampleEn: 'Try clearing your browser cache if the page looks old.', exampleVi: 'Hãy thử xóa bộ nhớ đệm trình duyệt nếu trang vẫn hiện bản cũ.' },
      { id: 'vt-it-14', word: 'queue', ipa: '/kjuː/', partOfSpeech: 'noun', meaningVi: 'Hàng đợi (xử lý tác vụ)', exampleEn: 'Incoming requests wait in a queue before processing.', exampleVi: 'Các yêu cầu gửi đến chờ trong hàng đợi trước khi được xử lý.' },
    ],
  },
];
