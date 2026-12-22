import type { ToeicSpeakingPrompt, ToeicWritingPrompt } from './toeicTypes';

export const TOEIC_WRITING_SAMPLE: ToeicWritingPrompt[] = [
  {
    id: 'w-q1-sample-1',
    taskType: 'q1_5_sentence',
    title: 'Q1–5: Viết 1 câu mô tả tranh #1',
    instruction:
      'Viết ĐÚNG 1 câu hoàn chỉnh bằng tiếng Anh mô tả bối cảnh bên dưới, sử dụng cả 2 từ gợi ý (được phép chia thì, số nhiều hoặc đổi dạng từ).',
    timeLimitSec: 96,
    requiredWords: ['present', 'chart'],
    sceneDescription:
      'Trong một phòng họp hiện đại, một nữ quản lý mặc vest đang đứng trước bảng trắng và chỉ vào biểu đồ doanh thu khi 4 đồng nghiệp ngồi quanh bàn chăm chú lắng nghe.',
  },
  {
    id: 'w-q1-sample-2',
    taskType: 'q1_5_sentence',
    title: 'Q1–5: Viết 1 câu mô tả tranh #2',
    instruction:
      'Viết ĐÚNG 1 câu hoàn chỉnh bằng tiếng Anh mô tả bối cảnh bên dưới, sử dụng cả 2 từ gợi ý (được phép chia thì hoặc đổi dạng từ).',
    timeLimitSec: 96,
    requiredWords: ['deliver', 'entrance'],
    sceneDescription:
      'Một nhân viên giao hàng mặc đồng phục xanh đang đẩy xe chở nhiều thùng hàng giấy về phía lối vào chính của một tòa nhà văn phòng.',
  },
  {
    id: 'w-q6-sample-1',
    taskType: 'q6_7_email',
    title: 'Q6–7: Phản hồi Email đặt lịch bảo trì thiết bị',
    instruction:
      'Đọc email dưới đây và viết thư trả lời với tư cách là Office Manager. Trong email phản hồi, bạn cần: (1) Xác nhận thời gian phù hợp, (2) Đặt ít nhất 2 câu hỏi về quy trình bảo trì, và (3) Đề xuất 1 phương án hỗ trợ nhân viên trong lúc tạm ngưng mạng.',
    timeLimitSec: 600,
    minWords: 70,
    sourceEmail: `From: Kevin Brooks, IT Support Lead <kbrooks@techserve.com>
To: Office Manager
Subject: Scheduled Server Maintenance Next Week

Dear Office Manager,

We need to perform a three-hour server upgrade at your branch next week to improve network speed and security. During the maintenance window, internal email and cloud storage will be temporarily unavailable.

Could you let us know which afternoon next week works best for your team? Please also inform us if you have any special requirements or questions before our technicians arrive.

Best regards,
Kevin Brooks`,
  },
  {
    id: 'w-q6-sample-2',
    taskType: 'q6_7_email',
    title: 'Q6–7: Phản hồi Email khiếu nại đơn hàng của khách',
    instruction:
      'Đọc email dưới đây và viết thư trả lời với tư cách là Customer Service Representative. Trong thư, bạn cần: (1) Xin lỗi vì sự cố, (2) Đưa ra 2 thông tin cụ thể để xác minh/xử lý đơn hàng, và (3) Đề xuất 1 giải pháp đền bù hợp lý.',
    timeLimitSec: 600,
    minWords: 70,
    sourceEmail: `From: Rachel Adams <r.adams@brightstudio.com>
To: Customer Support
Subject: Damaged Items in Order #7742

Hello Support Team,

I received my order (#7742) of six desk lamps this morning, but two of the lamps arrived with cracked glass shades. We are preparing for our office opening this Friday and need replacements urgently.

Could you tell me how to return the damaged items and whether you can ship replacements before Friday?

Thank you,
Rachel Adams`,
  },
  {
    id: 'w-q8-sample-1',
    taskType: 'q8_essay',
    title: 'Q8: Bài luận quan điểm — Làm việc từ xa vs. Văn phòng',
    instruction:
      'Viết một bài luận khoảng 300 từ trình bày quan điểm rõ ràng, có luận điểm và ví dụ cụ thể cho đề bài sau:\n\n"Some companies allow employees to work from home several days a week, while others require all staff to work in the office full-time. Which policy do you think is better for a business? Give reasons and examples to support your opinion."',
    timeLimitSec: 1800,
    minWords: 280,
  },
];

export const TOEIC_SPEAKING_SAMPLE: ToeicSpeakingPrompt[] = [
  {
    id: 's-q1-sample-1',
    taskType: 'q1_2_read_aloud',
    title: 'Q1–2: Đọc to đoạn thông báo (Read a Text Aloud)',
    prepSeconds: 45,
    responseSeconds: 45,
    promptText:
      'Welcome aboard the Riverside City Tour Bus. During the next ninety minutes, we will visit the historic Old Market, the National Art Museum, and the newly renovated Harbor Park. For your safety, please remain seated while the bus is moving. Complimentary audio guides are available in six languages at the front entrance. We hope you enjoy your tour today!',
    sampleAnswer:
      'Ngắt nghỉ rõ sau dấu phẩy/chấm, nhấn mạnh các từ khóa nội dung: ninety minutes, historic Old Market, National Art Museum, newly renovated Harbor Park, remain seated, six languages.',
  },
  {
    id: 's-q3-sample-1',
    taskType: 'q3_4_describe_picture',
    title: 'Q3–4: Mô tả tranh văn phòng (Describe a Picture)',
    prepSeconds: 45,
    responseSeconds: 30,
    promptText:
      'Mô tả chi tiết khung cảnh bên dưới trong 30 giây theo bố cục chuẩn ETS: Tổng quan bối cảnh → Nhân vật/hành động chính (Hiện tại tiếp diễn) → Chi tiết xung quanh → Cảm nhận chung.',
    referenceInfo: `Bối cảnh bức tranh:
- Địa điểm: Một quán cà phê sáng sủa có cửa kính lớn nhìn ra phố.
- Tiền cảnh (bên trái): Một người phụ nữ mặc áo sơ mi trắng đang gõ laptop trên bàn gỗ, bên cạnh là một tách cà phê và cuốn sổ tay mở.
- Trung tâm: Hai đồng nghiệp nam đang trò chuyện vui vẻ và xem một tập tài liệu cùng nhau.
- Hậu cảnh: Một nhân viên pha chế (barista) đứng sau quầy, trên tường có bảng thực đơn và vài chậu cây xanh treo trang trí.`,
    sampleAnswer:
      'This picture shows a bright and modern coffee shop. In the foreground on the left, a woman wearing a white shirt is typing on her laptop at a wooden table, with a cup of coffee and an open notebook beside her. In the center, two male colleagues are talking happily while reviewing a document together. In the background, a barista is standing behind the counter near a menu board and some hanging plants. Overall, it looks like a comfortable place for both working and relaxing.',
  },
  {
    id: 's-q5-sample-1',
    taskType: 'q5_7_respond_questions',
    title: 'Q5–7: Trả lời câu hỏi nhanh về thói quen mua sắm',
    prepSeconds: 3,
    responseSeconds: 30,
    promptText:
      'Question 7: What do you consider the most important factor when choosing an online store to buy electronics—price, customer reviews, or return policy? Explain your choice.',
    sampleAnswer:
      'When buying electronics online, I think customer reviews are the most important factor. First, verified buyers often share honest feedback about product durability and hidden defects that advertisements never mention. Second, reading reviews helps me check whether the seller provides reliable delivery and responsive support. For example, last year I avoided buying a faulty keyboard after reading several detailed user reviews.',
  },
  {
    id: 's-q8-sample-1',
    taskType: 'q8_10_info_table',
    title: 'Q8–10: Trả lời dựa trên lịch trình hội thảo (Information Table)',
    prepSeconds: 45,
    responseSeconds: 30,
    promptText:
      'Question 10 (Audio caller): "Hi, I’m really interested in attending the sessions led by Dr. Marcus Reed at the Annual Tech Summit. Could you give me all the details about his sessions?"',
    referenceInfo: `ANNUAL TECH SUMMIT — OCTOBER 22 (GRAND HALL)

09:00 – 10:15 | Keynote: AI in Small Business | Speaker: Dr. Marcus Reed | Room A
10:30 – 11:45 | Cloud Security Workshop | Speaker: Linda Zhao | Room B (Full)
12:00 – 13:15 | Networking Lunch | Main Courtyard
13:30 – 14:45 | Practical Data Analytics | Speaker: Dr. Marcus Reed | Room C *(Moved from Room A)*
15:00 – 16:00 | Closing Panel | All Speakers | Main Auditorium`,
    sampleAnswer:
      'Sure, Dr. Marcus Reed is leading two sessions on October 22. First, he will give the keynote speech titled "AI in Small Business" from 9:00 to 10:15 A.M. in Room A. Second, he will host a session called "Practical Data Analytics" from 1:30 to 2:45 P.M. Please note that this afternoon session has been moved from Room A to Room C.',
  },
  {
    id: 's-q11-sample-1',
    taskType: 'q11_opinion',
    title: 'Q11: Trình bày quan điểm (Express an Opinion — 60s)',
    prepSeconds: 45,
    responseSeconds: 60,
    promptText:
      'Do you agree or disagree with the following statement? "It is better for recent university graduates to start their career at a small startup company rather than a large corporation." Use specific reasons and examples to support your opinion.',
    sampleAnswer:
      'In my opinion, starting a career at a small startup is a great choice for recent graduates. First, startups allow new employees to take on diverse responsibilities instead of doing just one repetitive task. This helps graduates learn practical skills much faster. For example, a junior developer at a small tech startup often gets to participate in product design, coding, and even client meetings. Second, the work environment is usually more flexible, making it easier to work closely with founders and receive direct mentorship. For these reasons, I believe joining a startup offers valuable early-career growth.',
  },
];
