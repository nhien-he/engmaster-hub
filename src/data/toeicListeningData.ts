import type { ToeicPart2Item, ToeicPart34Set } from './toeicTypes';

export const TOEIC_PART2_SAMPLE: ToeicPart2Item[] = [
  {
    id: 'p2-sample-1',
    promptAudioText: 'When is the quarterly budget report due?',
    options: [
      'In the conference room on the third floor.',
      'By five o’clock this Thursday.',
      'Yes, I already ordered new supplies.',
    ],
    correctIndex: 1,
    translationVi:
      'Hỏi: Báo cáo ngân sách quý khi nào đến hạn?\n(A) Ở phòng hội nghị tầng ba.\n(B) Trước 5 giờ chiều thứ Năm tuần này.\n(C) Vâng, tôi đã đặt văn phòng phẩm mới rồi.',
    explanation:
      'Câu hỏi "When" (khi nào) → đáp án phải chỉ thời gian: (B) "By five o’clock this Thursday." Loại (A) chỉ địa điểm (Where) và (C) trả lời Yes/No.',
  },
  {
    id: 'p2-sample-2',
    promptAudioText: 'Who is leading the client presentation tomorrow morning?',
    options: [
      'Ms. Carter from the Tokyo branch.',
      'About forty-five minutes.',
      'No, the projector is working fine.',
    ],
    correctIndex: 0,
    translationVi:
      'Hỏi: Ai sẽ chủ trì buổi thuyết trình với khách hàng sáng mai?\n(A) Cô Carter từ chi nhánh Tokyo.\n(B) Khoảng 45 phút.\n(C) Không, máy chiếu vẫn hoạt động tốt.',
    explanation:
      'Câu hỏi "Who" (ai) → chọn tên người/chức danh: (A) "Ms. Carter from the Tokyo branch."',
  },
  {
    id: 'p2-sample-3',
    promptAudioText: 'Could you review the shipping contract before lunch?',
    options: [
      'The ship arrives at the harbor tonight.',
      'I’m actually in a meeting until one.',
      'A sandwich and a cup of tea, please.',
    ],
    correctIndex: 1,
    translationVi:
      'Hỏi: Bạn có thể xem lại hợp đồng vận chuyển trước bữa trưa được không?\n(A) Con tàu đến cảng tối nay.\n(B) Thật ra tôi đang họp đến tận 1 giờ.\n(C) Cho tôi một cái bánh mì kẹp và một tách trà.',
    explanation:
      'Dạng từ chối gián tiếp rất hay gặp ở TOEIC Part 2: (B) đưa ra lý do bận họp. Bẫy từ đồng âm/lặp từ ở (A) "shipping/ship" và (C) "lunch/sandwich".',
  },
  {
    id: 'p2-sample-4',
    promptAudioText: 'Where should we store the extra promotional brochures?',
    options: [
      'Let’s ask Kevin—he manages the supply closet.',
      'They were printed in full color.',
      'At the annual trade show last month.',
    ],
    correctIndex: 0,
    translationVi:
      'Hỏi: Chúng ta nên cất các tờ rơi quảng cáo dư ở đâu?\n(A) Hãy hỏi Kevin—anh ấy quản lý tủ đồ dùng.\n(B) Chúng được in màu toàn bộ.\n(C) Tại triển lãm thương mại thường niên tháng trước.',
    explanation:
      'Đáp án gián tiếp chuẩn ETS: không trả lời thẳng địa điểm mà chuyển hướng sang người phụ trách (A). Loại (C) vì chia quá khứ ("last month") không khớp câu hỏi hiện tại/tương lai.',
  },
  {
    id: 'p2-sample-5',
    promptAudioText: 'Didn’t the technician already replace the office router?',
    options: [
      'He’s scheduled to come this afternoon instead.',
      'The route takes twenty minutes by train.',
      'Sure, you can place it on my desk.',
    ],
    correctIndex: 0,
    translationVi:
      'Hỏi: Kỹ thuật viên vẫn chưa thay bộ phát Wi-Fi văn phòng rồi sao?\n(A) Anh ấy được xếp lịch đến vào chiều nay thay vì trước đó.\n(B) Tuyến đường mất 20 phút đi tàu.\n(C) Chắc chắn rồi, bạn có thể đặt nó trên bàn tôi.',
    explanation:
      'Câu hỏi phủ định (Negative Question) → (A) giải thích kỹ thuật viên sẽ đến chiều nay. Loại bẫy đồng âm (B) "router / route" và (C) "replace / place".',
  },
];

export const TOEIC_PART34_SAMPLE: ToeicPart34Set[] = [
  {
    id: 'p3-sample-1',
    part: 3,
    topic: 'Rescheduling a Hotel Conference Room',
    transcript: [
      {
        speaker: 'Woman',
        text: 'Good morning, Grandview Hotel Events Desk. This is Maya speaking. How may I help you?',
      },
      {
        speaker: 'Man',
        text: 'Hi Maya, my name is David Chen. My company booked the Maple Conference Room for next Tuesday, May 14, for thirty attendees.',
      },
      {
        speaker: 'Woman',
        text: 'Let me pull up your reservation. Yes, I see it here under Horizon Tech. Do you need to adjust the catering order?',
      },
      {
        speaker: 'Man',
        text: 'Actually, more regional managers signed up than expected, so we now have fifty-five guests. Will the Maple Room fit everyone comfortably?',
      },
      {
        speaker: 'Woman',
        text: 'The Maple Room only holds forty people. However, our Cedar Ballroom is available on May 14, and it seats up to eighty.',
      },
      {
        speaker: 'Man',
        text: 'That sounds perfect. Please switch our reservation to the Cedar Ballroom and email me the updated invoice.',
      },
    ],
    translationVi: `Nữ (Maya): Chào buổi sáng, Quầy Sự kiện Khách sạn Grandview. Tôi là Maya. Tôi có thể giúp gì cho anh?
Nam (David): Chào Maya, tôi là David Chen. Công ty tôi đã đặt Phòng Hội nghị Maple cho thứ Ba tới, ngày 14/5, cho 30 người tham dự.
Nữ: Để tôi tra cứu đặt phòng của anh. Vâng, tôi thấy dưới tên Horizon Tech. Anh cần điều chỉnh thực đơn tiệc nhẹ phải không?
Nam: Thực ra có nhiều quản lý khu vực đăng ký hơn dự kiến nên giờ chúng tôi có 55 khách. Phòng Maple có đủ chỗ thoải mái không?
Nữ: Phòng Maple chỉ chứa tối đa 40 người. Tuy nhiên, Sảnh tiệc Cedar còn trống vào ngày 14/5 và chứa được tới 80 chỗ.
Nam: Nghe tuyệt đấy. Vui lòng chuyển đặt phòng của chúng tôi sang Sảnh Cedar và gửi email hóa đơn cập nhật giúp tôi.`,
    questions: [
      {
        id: 'p3-s1-q1',
        question: 'Why is the man calling the hotel?',
        options: [
          'To cancel a corporate luncheon',
          'To accommodate a larger number of attendees',
          'To complain about the catering service',
          'To book overnight rooms for regional managers',
        ],
        correctIndex: 1,
        explanation:
          'Người đàn ông gọi vì số lượng khách tăng từ 30 lên 55 người ("more regional managers signed up than expected, so we now have fifty-five guests").',
      },
      {
        id: 'p3-s1-q2',
        question: 'What is the maximum capacity of the Maple Conference Room?',
        options: ['30 people', '40 people', '55 people', '80 people'],
        correctIndex: 1,
        explanation:
          'Maya nói rõ: "The Maple Room only holds forty people." (Phòng Maple chỉ chứa được 40 người).',
      },
      {
        id: 'p3-s1-q3',
        question: 'What will the woman most likely do next?',
        options: [
          'Move the booking to the Cedar Ballroom and send a revised bill',
          'Refund the deposit for Horizon Tech',
          'Call the regional managers to confirm attendance',
          'Reschedule the event for May 15',
        ],
        correctIndex: 0,
        explanation:
          'Cuối hội thoại, người đàn ông yêu cầu: "switch our reservation to the Cedar Ballroom and email me the updated invoice."',
      },
    ],
  },
  {
    id: 'p3-sample-2',
    part: 3,
    topic: 'Preparing for a Store Product Launch',
    transcript: [
      {
        speaker: 'Man',
        text: 'Elena, did the shipment of the new wireless headphones arrive from the warehouse yet?',
      },
      {
        speaker: 'Woman',
        text: 'It got here about an hour ago. I already checked the boxes, and all two hundred units are in stock.',
      },
      {
        speaker: 'Man',
        text: 'Great. Remember that our promotional display near the front entrance needs to be set up before we open at nine tomorrow.',
      },
      {
        speaker: 'Woman',
        text: 'Right, I’ll arrange the demo stands this afternoon. One quick issue though—the price banners we ordered still haven’t arrived from the print shop.',
      },
      {
        speaker: 'Man',
        text: 'Don’t worry. I’m driving past the print shop after my lunch break, so I’ll stop by and pick them up myself.',
      },
    ],
    translationVi: `Nam: Elena, lô tai nghe không dây mới từ kho đã về chưa?
Nữ: Hàng tới cách đây khoảng một tiếng rồi. Tôi đã kiểm tra các thùng và đủ cả 200 chiếc trong kho.
Nam: Tuyệt. Nhớ là quầy trưng bày quảng bá gần lối vào chính cần dựng xong trước khi mở cửa lúc 9 giờ sáng mai nhé.
Nữ: Đúng rồi, chiều nay tôi sẽ sắp xếp các kệ dùng thử. Nhưng có một vấn đề nhỏ—các biểu ngữ giá chúng ta đặt vẫn chưa được tiệm in giao tới.
Nam: Đừng lo. Sau giờ nghỉ trưa tôi sẽ lái xe ngang qua tiệm in, nên tôi sẽ ghé lấy luôn.`,
    questions: [
      {
        id: 'p3-s2-q1',
        question: 'Where do the speakers most likely work?',
        options: [
          'At a printing company',
          'At an electronics retail store',
          'At a delivery warehouse',
          'At a recording studio',
        ],
        correctIndex: 1,
        explanation:
          'Họ nói về "wireless headphones", "promotional display near the front entrance", "demo stands", "open at nine" → cửa hàng bán lẻ đồ điện tử.',
      },
      {
        id: 'p3-s2-q2',
        question: 'What problem does the woman mention?',
        options: [
          'Some headphones were damaged during shipping.',
          'The demo stands are missing power cables.',
          'The printed price banners have not been delivered.',
          'The store is opening earlier than usual tomorrow.',
        ],
        correctIndex: 2,
        explanation:
          'Elena nêu rõ vấn đề: "the price banners we ordered still haven’t arrived from the print shop."',
      },
      {
        id: 'p3-s2-q3',
        question: 'What does the man offer to do?',
        options: [
          'Set up the front entrance display',
          'Collect the banners from the print shop',
          'Count the remaining boxes in the warehouse',
          'Design new price tags on the computer',
        ],
        correctIndex: 1,
        explanation:
          'Người đàn ông nói: "I’m driving past the print shop after my lunch break, so I’ll stop by and pick them up myself."',
      },
    ],
  },
  {
    id: 'p4-sample-1',
    part: 4,
    topic: 'Voicemail Message — Dental Appointment',
    transcript: [
      {
        speaker: 'Speaker',
        text: 'Hello, Mr. Alvarez. This is Sarah calling from BrightSmile Dental Clinic.',
      },
      {
        speaker: 'Speaker',
        text: 'I’m calling to remind you about your routine cleaning scheduled with Dr. Kim this Friday, August 9, at 10:30 A.M.',
      },
      {
        speaker: 'Speaker',
        text: 'Please note that our clinic recently moved to a new suite on the fifth floor of the Oakwood Medical Plaza, just one floor above our previous office.',
      },
      {
        speaker: 'Speaker',
        text: 'Since this is your first visit this year, please arrive fifteen minutes early to update your insurance information at the front desk.',
      },
      {
        speaker: 'Speaker',
        text: 'If you need to reschedule, call us at 555-0194 at least twenty-four hours in advance to avoid a cancellation fee. Thank you!',
      },
    ],
    translationVi: `Xin chào ông Alvarez. Tôi là Sarah gọi từ Phòng khám Nha khoa BrightSmile.
Tôi gọi để nhắc ông về lịch lấy cao răng định kỳ với bác sĩ Kim vào thứ Sáu tuần này, ngày 9/8, lúc 10:30 sáng.
Xin lưu ý phòng khám vừa chuyển sang phòng mới ở tầng 5 của Tòa nhà Y tế Oakwood, ngay trên văn phòng cũ một tầng.
Vì đây là lần khám đầu tiên của ông trong năm nay, vui lòng đến sớm 15 phút để cập nhật thông tin bảo hiểm tại quầy lễ tân.
Nếu cần đổi lịch, hãy gọi cho chúng tôi theo số 555-0194 trước ít nhất 24 giờ để tránh phí hủy lịch. Cảm ơn ông!`,
    questions: [
      {
        id: 'p4-s1-q1',
        question: 'What is the main purpose of the message?',
        options: [
          'To confirm a job interview with Dr. Kim',
          'To remind a patient of an upcoming dental visit',
          'To advertise a discount on dental insurance',
          'To apologize for canceling Friday’s appointment',
        ],
        correctIndex: 1,
        explanation:
          'Người nói nêu mục đích ngay câu 2: "remind you about your routine cleaning scheduled with Dr. Kim this Friday".',
      },
      {
        id: 'p4-s1-q2',
        question: 'What change does the speaker mention about the clinic?',
        options: [
          'It has extended its Friday hours.',
          'It hired a new receptionist.',
          'It relocated to the fifth floor of the building.',
          'It no longer accepts insurance cards.',
        ],
        correctIndex: 2,
        explanation:
          'Phòng khám mới chuyển lên tầng 5 ("recently moved to a new suite on the fifth floor").',
      },
      {
        id: 'p4-s1-q3',
        question: 'Why is Mr. Alvarez asked to arrive fifteen minutes early?',
        options: [
          'To meet a new dentist',
          'To find parking at Oakwood Plaza',
          'To pay a cancellation fee',
          'To update his insurance details',
        ],
        correctIndex: 3,
        explanation:
          'Đến sớm 15 phút để cập nhật thông tin bảo hiểm tại quầy lễ tân ("to update your insurance information at the front desk").',
      },
    ],
  },
  {
    id: 'p4-sample-2',
    part: 4,
    topic: 'Airport Gate Announcement',
    transcript: [
      {
        speaker: 'Speaker',
        text: 'May I have your attention, please? This is a gate change announcement for Pacific Air Flight 412 with nonstop service to Seattle.',
      },
      {
        speaker: 'Speaker',
        text: 'Due to a brief delay in preparing the incoming aircraft, Flight 412 will now depart from Gate B18 instead of Gate B11.',
      },
      {
        speaker: 'Speaker',
        text: 'Boarding is expected to begin at 3:40 P.M., which is twenty minutes later than originally scheduled.',
      },
      {
        speaker: 'Speaker',
        text: 'As a courtesy for the inconvenience, complimentary coffee and bottled water are available at the service counter near Gate B18.',
      },
      {
        speaker: 'Speaker',
        text: 'Please keep your boarding pass and photo ID ready as you proceed to the new gate. Thank you for flying with Pacific Air.',
      },
    ],
    translationVi: `Xin quý hành khách chú ý! Đây là thông báo thay đổi cửa ra máy bay cho chuyến bay Pacific Air số hiệu 412 bay thẳng tới Seattle.
Do chậm trễ ngắn trong việc chuẩn bị máy bay đến, chuyến bay 412 sẽ khởi hành từ Cửa B18 thay vì Cửa B11.
Thời gian lên máy bay dự kiến bắt đầu lúc 15:40, muộn hơn 20 phút so với lịch trình ban đầu.
Để cáo lỗi vì sự bất tiện này, cà phê và nước đóng chai miễn phí có sẵn tại quầy dịch vụ gần Cửa B18.
Vui lòng chuẩn bị sẵn thẻ lên máy bay và giấy tờ tùy thân có ảnh khi di chuyển tới cửa mới. Cảm ơn quý khách đã đồng hành cùng Pacific Air.`,
    questions: [
      {
        id: 'p4-s2-q1',
        question: 'Where is the announcement most likely being made?',
        options: ['At a train station', 'At an airport terminal', 'On board an airplane', 'At a travel agency'],
        correctIndex: 1,
        explanation:
          'Các từ khóa "gate change", "boarding pass", "proceed to the new gate" cho thấy thông báo phát tại nhà ga sân bay.',
      },
      {
        id: 'p4-s2-q2',
        question: 'What are passengers on Flight 412 instructed to do?',
        options: [
          'Go to Gate B18 for boarding',
          'Rebook their tickets for tomorrow',
          'Check their luggage at Gate B11',
          'Wait on the aircraft for twenty minutes',
        ],
        correctIndex: 0,
        explanation:
          'Chuyến bay đổi sang Cửa B18 ("will now depart from Gate B18 instead of Gate B11") và hành khách cần di chuyển tới cửa mới.',
      },
      {
        id: 'p4-s2-q3',
        question: 'What is being offered to passengers near the new gate?',
        options: [
          'Discount vouchers for future flights',
          'Free beverages',
          'Priority seat upgrades',
          'Luggage storage lockers',
        ],
        correctIndex: 1,
        explanation:
          '"complimentary coffee and bottled water" = đồ uống miễn phí (free beverages). Đây là dạng paraphrase kinh điển của TOEIC Part 4.',
      },
    ],
  },
];
