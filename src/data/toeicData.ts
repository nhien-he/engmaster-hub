import type {
  ToeicPart5Item,
  ToeicPart6Passage,
  ToeicPart7Passage,
} from './toeicTypes';

export const TOEIC_PART5_SAMPLE: ToeicPart5Item[] = [
  {
    id: 'p5-sample-1',
    category: 'Từ loại (Word Forms)',
    question:
      'All employees must submit their travel expense reports ____ to the accounting department by Friday.',
    options: ['direct', 'directly', 'direction', 'directed'],
    correctIndex: 1,
    translationVi:
      'Tất cả nhân viên phải nộp báo cáo chi phí công tác trực tiếp cho phòng kế toán trước thứ Sáu.',
    explanation:
      'Cần một trạng từ (adverb) để bổ nghĩa cho động từ "submit" (nộp trực tiếp). Loại (A) tính từ/động từ, (C) danh từ, (D) phân từ.',
    keyVocab: [
      { word: 'expense report', partOfSpeech: 'n', meaningVi: 'báo cáo chi phí' },
      { word: 'accounting department', partOfSpeech: 'n', meaningVi: 'phòng kế toán' },
    ],
  },
  {
    id: 'p5-sample-2',
    category: 'Liên từ / Giới từ',
    question:
      '____ the heavy rain this morning, the outdoor product launch proceeded as scheduled.',
    options: ['Although', 'Despite', 'Because', 'However'],
    correctIndex: 1,
    translationVi:
      'Mặc dù trời mưa lớn sáng nay, buổi ra mắt sản phẩm ngoài trời vẫn diễn ra đúng lịch trình.',
    explanation:
      'Sau chỗ trống là cụm danh từ "the heavy rain this morning" (không có động từ chia thì) và hai vế mang nghĩa tương phản → chọn giới từ "Despite". Loại "Although/Because" (cần mệnh đề S+V) và "However" (trạng từ nối).',
    keyVocab: [
      { word: 'proceed', partOfSpeech: 'v', meaningVi: 'tiến hành, tiếp tục' },
      { word: 'as scheduled', partOfSpeech: 'phr', meaningVi: 'đúng như lịch trình' },
    ],
  },
  {
    id: 'p5-sample-3',
    category: 'Chia thì & Thể bị động',
    question:
      'The new inventory software ____ across all regional warehouses by the end of next month.',
    options: ['installs', 'will install', 'will be installed', 'has installed'],
    correctIndex: 2,
    translationVi:
      'Phần mềm quản lý kho mới sẽ được cài đặt trên toàn bộ các nhà kho khu vực trước cuối tháng sau.',
    explanation:
      'Chủ ngữ là vật ("The new inventory software") không tự cài đặt được → cần thể bị động. Dấu hiệu thời gian tương lai "by the end of next month" → chọn "will be installed".',
    keyVocab: [
      { word: 'inventory', partOfSpeech: 'n', meaningVi: 'hàng tồn kho' },
      { word: 'warehouse', partOfSpeech: 'n', meaningVi: 'nhà kho' },
    ],
  },
  {
    id: 'p5-sample-4',
    category: 'Từ vựng công sở',
    question:
      'Ms. Patel was praised for her ability to ____ customer complaints calmly and efficiently.',
    options: ['resolve', 'appoint', 'subscribe', 'commute'],
    correctIndex: 0,
    translationVi:
      'Cô Patel được khen ngợi vì khả năng giải quyết khiếu nại của khách hàng một cách bình tĩnh và hiệu quả.',
    explanation:
      'Cụm từ cố định chuẩn TOEIC: "resolve complaints" (giải quyết khiếu nại). Loại (B) bổ nhiệm, (C) đăng ký dài hạn, (D) đi làm hàng ngày.',
    keyVocab: [
      { word: 'resolve', partOfSpeech: 'v', meaningVi: 'giải quyết' },
      { word: 'complaint', partOfSpeech: 'n', meaningVi: 'lời phàn nàn, khiếu nại' },
    ],
  },
  {
    id: 'p5-sample-5',
    category: 'Đại từ & Tính từ sở hữu',
    question:
      'Please review the revised safety guidelines and sign the form to confirm that you have read ____.',
    options: ['it', 'them', 'their', 'themselves'],
    correctIndex: 1,
    translationVi:
      'Vui lòng xem lại bản hướng dẫn an toàn đã chỉnh sửa và ký vào biểu mẫu để xác nhận bạn đã đọc chúng.',
    explanation:
      'Đại từ tân ngữ đứng sau "have read" thay thế cho danh từ số nhiều "the revised safety guidelines" → chọn "them". Loại "it" (số ít), "their" (tính từ sở hữu cần danh từ theo sau).',
    keyVocab: [
      { word: 'revised', partOfSpeech: 'adj', meaningVi: 'đã được chỉnh sửa' },
      { word: 'guideline', partOfSpeech: 'n', meaningVi: 'hướng dẫn, nguyên tắc chỉ đạo' },
    ],
  },
  {
    id: 'p5-sample-6',
    category: 'Rút gọn mệnh đề / Phân từ',
    question:
      'Any applicants ____ in the summer internship program should upload a portfolio before April 15.',
    options: ['interest', 'interesting', 'interested', 'interestingly'],
    correctIndex: 2,
    translationVi:
      'Bất kỳ ứng viên nào quan tâm đến chương trình thực tập mùa hè cần tải hồ sơ năng lực lên trước ngày 15/4.',
    explanation:
      'Rút gọn mệnh đề quan hệ dạng bị động: "who are interested in..." → "interested in...". Cấu trúc chuẩn: "be interested in + N/V-ing".',
    keyVocab: [
      { word: 'applicant', partOfSpeech: 'n', meaningVi: 'ứng viên' },
      { word: 'internship', partOfSpeech: 'n', meaningVi: 'kỳ thực tập' },
    ],
  },
];

export const TOEIC_PART6_SAMPLE: ToeicPart6Passage[] = [
  {
    id: 'p6-sample-1',
    docType: 'Email',
    title: 'Subject: Office Relocation Update — Building B',
    content: `Dear Team,

We are pleased to announce that our move to the newly renovated Building B is nearly complete. Starting next Monday, all marketing and design staff will work from the fourth floor. Please make sure your personal items are packed in labeled boxes [1] ____ Friday at 4:00 P.M.

Our IT specialists will disconnect desktop computers on Friday evening and reinstall them over the weekend. [2] ____. If you need to work remotely during the transition, please notify your department manager in advance.

Additionally, new security badges will be [3] ____ at the reception desk on Monday morning. We appreciate your patience and [4] ____ throughout this process.

Best regards,
Hannah Lin
Operations Manager`,
    translationVi: `Thân gửi cả nhóm,

Chúng tôi vui mừng thông báo việc chuyển sang Tòa nhà B mới cải tạo gần như đã hoàn tất. Bắt đầu từ thứ Hai tới, toàn bộ nhân sự marketing và thiết kế sẽ làm việc tại tầng bốn. Vui lòng đảm bảo đồ đạc cá nhân của bạn được đóng gói vào thùng có dán nhãn trước 4:00 chiều thứ Sáu.

Các chuyên viên IT sẽ ngắt kết nối máy tính để bàn vào tối thứ Sáu và lắp đặt lại trong cuối tuần. Do đó, tất cả các trạm làm việc sẽ sẵn sàng sử dụng vào 8:30 sáng thứ Hai. Nếu bạn cần làm việc từ xa trong giai đoạn chuyển đổi, vui lòng báo trước cho trưởng bộ phận.

Ngoài ra, thẻ an ninh mới sẽ được phát tại quầy lễ tân vào sáng thứ Hai. Chúng tôi trân trọng sự kiên nhẫn và hợp tác của các bạn trong suốt quá trình này.

Trân trọng,
Hannah Lin
Quản lý Vận hành`,
    questions: [
      {
        id: 'p6-s1-q1',
        blankNumber: 1,
        options: ['by', 'during', 'among', 'between'],
        correctIndex: 0,
        explanation:
          'Chỉ hạn chót (deadline) cho hành động hoàn tất trước một mốc thời gian ("Friday at 4:00 P.M.") → dùng giới từ "by".',
      },
      {
        id: 'p6-s1-q2',
        blankNumber: 2,
        isSentenceInsertion: true,
        options: [
          'The cafeteria menu will also change next quarter.',
          'Therefore, all workstations will be ready for use by 8:30 A.M. on Monday.',
          'Please remember to turn off the lights before leaving the conference room.',
          'Building B was originally constructed in 1998.',
        ],
        correctIndex: 1,
        explanation:
          'Câu trước nói IT sẽ lắp đặt lại máy tính trong cuối tuần → câu nối mạch hợp lý nhất là kết quả "Therefore, all workstations will be ready for use by 8:30 A.M. on Monday."',
      },
      {
        id: 'p6-s1-q3',
        blankNumber: 3,
        options: ['distribute', 'distributing', 'distributed', 'distribution'],
        correctIndex: 2,
        explanation:
          'Cấu trúc bị động thì tương lai đơn: "will be + V3/ed" (thẻ an ninh mới sẽ được phát) → chọn "distributed".',
      },
      {
        id: 'p6-s1-q4',
        blankNumber: 4,
        options: ['cooperate', 'cooperative', 'cooperatively', 'cooperation'],
        correctIndex: 3,
        explanation:
          'Cấu trúc song song với "and": phía trước là danh từ "patience" → phía sau cũng cần danh từ "cooperation" (sự hợp tác).',
      },
    ],
    keyVocab: [
      { word: 'relocation', partOfSpeech: 'n', meaningVi: 'việc di dời địa điểm' },
      { word: 'renovated', partOfSpeech: 'adj', meaningVi: 'được cải tạo, nâng cấp' },
      { word: 'in advance', partOfSpeech: 'phr', meaningVi: 'trước (thời hạn)' },
    ],
  },
  {
    id: 'p6-sample-2',
    docType: 'Notice',
    title: 'NOTICE: Temporary Closure of North Parking Garage',
    content: `Attention All Visitors and Tenants,

To ensure structural safety, the North Parking Garage will undergo routine maintenance from July 10 to July 14. During this period, vehicle access to Levels 2 and 3 will be [1] ____ restricted.

Drivers are encouraged to use the South Lot, which is located directly across from the main entrance. [2] ____. Shuttle buses will operate every ten minutes between the South Lot and the lobby.

Monthly parking pass holders will receive a partial [3] ____ automatically on their August billing statement. We apologize for any inconvenience this [4] ____ project may cause.

Management Office`,
    translationVi: `Thông báo tới toàn thể khách tham quan và người thuê văn phòng,

Để đảm bảo an toàn kết cấu, Nhà xe phía Bắc sẽ tiến hành bảo trì định kỳ từ ngày 10 đến ngày 14 tháng 7. Trong thời gian này, xe cộ ra vào Tầng 2 và Tầng 3 sẽ bị hạn chế nghiêm ngặt.

Các tài xế được khuyến khích sử dụng Bãi đỗ phía Nam, nằm ngay đối diện lối vào chính. Các biển báo chỉ đường sẽ được đặt dọc theo đại lộ chính để hướng dẫn xe lưu thông. Xe buýt trung chuyển sẽ chạy mỗi 10 phút giữa Bãi đỗ phía Nam và sảnh chính.

Người sở hữu thẻ gửi xe tháng sẽ tự động nhận được khoản hoàn tiền một phần trên hóa đơn tháng 8. Chúng tôi xin lỗi vì bất kỳ sự bất tiện nào mà dự án cần thiết này có thể gây ra.

Ban Quản lý`,
    questions: [
      {
        id: 'p6-s2-q1',
        blankNumber: 1,
        options: ['strict', 'strictly', 'strictness', 'stricter'],
        correctIndex: 1,
        explanation:
          'Cần trạng từ bổ nghĩa cho phân từ/tính từ "restricted" (bị hạn chế nghiêm ngặt) → chọn "strictly".',
      },
      {
        id: 'p6-s2-q2',
        blankNumber: 2,
        isSentenceInsertion: true,
        options: [
          'Directional signs will be posted along the main avenue to guide traffic.',
          'The elevator in the West Wing was repaired last Tuesday.',
          'All tenants must renew their office leases before December.',
          'Free coffee is available in the break room on the second floor.',
        ],
        correctIndex: 0,
        explanation:
          'Đoạn văn đang hướng dẫn tài xế đi sang Bãi đỗ phía Nam và đi xe trung chuyển → câu hợp mạch nhất là (A) đặt biển báo chỉ đường dẫn luồng giao thông.',
      },
      {
        id: 'p6-s2-q3',
        blankNumber: 3,
        options: ['refund', 'receipt', 'budget', 'deposit'],
        correctIndex: 0,
        explanation:
          'Vì nhà xe đóng cửa bảo trì nên người mua thẻ tháng được nhận khoản "hoàn tiền một phần" (partial refund) trên hóa đơn tháng 8.',
      },
      {
        id: 'p6-s2-q4',
        blankNumber: 4,
        options: ['necessarily', 'necessity', 'necessary', 'necessitate'],
        correctIndex: 2,
        explanation:
          'Đứng trước danh từ "project" để bổ nghĩa → cần tính từ "necessary" (dự án cần thiết).',
      },
    ],
    keyVocab: [
      { word: 'routine maintenance', partOfSpeech: 'n', meaningVi: 'bảo trì định kỳ' },
      { word: 'partial refund', partOfSpeech: 'n', meaningVi: 'khoản hoàn tiền một phần' },
      { word: 'inconvenience', partOfSpeech: 'n', meaningVi: 'sự bất tiện' },
    ],
  },
];

export const TOEIC_PART7_SAMPLE: ToeicPart7Passage[] = [
  {
    id: 'p7-sample-1',
    passageType: 'single',
    topic: 'Company Workshop Announcement',
    documents: [
      {
        label: 'Email',
        title: 'Subject: Registration Open — Digital Security Workshop',
        body: `From: Daniel Park <dpark@veritascorp.com>
To: All Staff
Date: October 4

Dear Colleagues,

As part of our annual cybersecurity initiative, the IT Department is hosting a hands-on workshop titled "Protecting Client Data in Remote Workplaces" on Thursday, October 18, from 1:30 P.M. to 3:30 P.M. in Conference Room C.

Attendance is mandatory for all employees who regularly handle customer billing records or access our cloud database from home. Team members from other departments are also welcome to join, though seating is limited to 40 participants.

Please register through the internal staff portal no later than October 12. Participants must bring their company-issued laptops so we can update encryption tools during the final 30 minutes of the session. Light refreshments will be provided in the hallway outside the room starting at 1:15 P.M.

Best regards,
Daniel Park
Senior IT Coordinator`,
      },
    ],
    translationVi: `Từ: Daniel Park <dpark@veritascorp.com>
Đến: Toàn thể nhân viên | Ngày: 4 tháng 10

Thân gửi các đồng nghiệp,

Nằm trong sáng kiến an ninh mạng thường niên, Phòng IT sẽ tổ chức buổi hội thảo thực hành mang tên "Bảo vệ dữ liệu khách hàng khi làm việc từ xa" vào Thứ Năm, ngày 18/10, từ 13:30 đến 15:30 tại Phòng Hội nghị C.

Việc tham dự là bắt buộc đối với tất cả nhân viên thường xuyên xử lý hồ sơ thanh toán khách hàng hoặc truy cập cơ sở dữ liệu đám mây từ nhà. Nhân sự ở các phòng ban khác cũng được hoan nghênh tham gia, tuy nhiên chỗ ngồi giới hạn ở mức 40 người.

Vui lòng đăng ký qua cổng nội bộ chậm nhất là ngày 12/10. Người tham dự phải mang theo laptop do công ty cấp để chúng tôi cập nhật công cụ mã hóa trong 30 phút cuối của buổi học. Đồ ăn nhẹ sẽ được phục vụ tại hành lang ngoài phòng từ 13:15.`,
    questions: [
      {
        id: 'p7-s1-q1',
        question: 'Who is required to attend the October 18 workshop?',
        options: [
          'Newly hired interns only',
          'Staff who manage client billing data or work with cloud databases remotely',
          'All managers working in Conference Room C',
          'The first 40 employees who reply to the email',
        ],
        correctIndex: 1,
        explanation:
          'Bài viết nêu rõ việc tham dự là bắt buộc ("mandatory") với nhân viên thường xuyên xử lý hồ sơ thanh toán khách hàng hoặc truy cập cơ sở dữ liệu đám mây từ nhà.',
        evidenceQuote:
          'Attendance is mandatory for all employees who regularly handle customer billing records or access our cloud database from home.',
      },
      {
        id: 'p7-s1-q2',
        question: 'What are participants asked to bring to the session?',
        options: [
          'Printed copies of client records',
          'Their personal smartphones',
          'Laptops provided by the company',
          'A list of software passwords',
        ],
        correctIndex: 2,
        explanation:
          'Người tham gia cần mang theo laptop công ty cấp ("company-issued laptops") để cập nhật công cụ mã hóa.',
        evidenceQuote:
          'Participants must bring their company-issued laptops so we can update encryption tools during the final 30 minutes of the session.',
      },
      {
        id: 'p7-s1-q3',
        question: 'By what date must employees sign up for the event?',
        options: ['October 4', 'October 12', 'October 15', 'October 18'],
        correctIndex: 1,
        explanation:
          'Hạn chót đăng ký ("no later than") trên cổng nhân sự nội bộ là ngày 12 tháng 10.',
        evidenceQuote:
          'Please register through the internal staff portal no later than October 12.',
      },
    ],
    keyVocab: [
      { word: 'mandatory', partOfSpeech: 'adj', meaningVi: 'bắt buộc' },
      { word: 'hands-on', partOfSpeech: 'adj', meaningVi: 'thực hành trực tiếp' },
      { word: 'encryption', partOfSpeech: 'n', meaningVi: 'sự mã hóa dữ liệu' },
    ],
  },
  {
    id: 'p7-sample-2',
    passageType: 'double',
    topic: 'Office Supply Order & Shipping Issue',
    documents: [
      {
        label: 'Document 1: Order Confirmation',
        title: 'Apex Office Direct — Order #AX-4821',
        body: `Customer: Greenleaf Architecture Studio
Order Date: March 3
Shipping Method: Express Courier (2 Business Days)

Item List:
1. Ergonomic Desk Chair (Model EC-90) — Qty: 4 — $220.00 each — $880.00
2. Adjustable Monitor Stand (Model MS-12) — Qty: 4 — $45.00 each — $180.00
3. Recycled Copy Paper (Box of 5,000 sheets) — Qty: 6 — $38.00 each — $228.00

Subtotal: $1,288.00
Corporate Member Discount (10%): -$128.80
Shipping Fee: Waived (Orders over $500)
Total Charged: $1,159.20

Note: Large furniture items may ship separately from standard office supplies.`,
      },
      {
        label: 'Document 2: Customer Email',
        title: 'Subject: Missing Items from Order #AX-4821',
        body: `From: Clara Nguyen <cnguyen@greenleafarch.com>
To: support@apexofficedirect.com
Date: March 6

Hello Apex Support Team,

Our studio received a delivery from your courier yesterday afternoon, March 5. All six boxes of recycled copy paper and the four monitor stands arrived in great condition. However, the four Model EC-90 chairs were not included in the shipment, and the packing slip did not list a second tracking number.

We are onboarding four new junior architects on Monday, March 9, so we really need those chairs before the weekend. Could you confirm whether they have already been dispatched and share the tracking code? If they cannot arrive by Friday, March 6, please let me know if we can pick them up directly from your downtown warehouse.

Thank you for your quick assistance,
Clara Nguyen
Office Administrator, Greenleaf Architecture Studio`,
      },
    ],
    translationVi: `Tài liệu 1 (Xác nhận đơn hàng #AX-4821):
Khách hàng: Greenleaf Architecture Studio | Ngày đặt: 3/3 | Giao nhanh (2 ngày làm việc).
- 4 Ghế công thái học (EC-90): $880.00
- 4 Giá đỡ màn hình (MS-12): $180.00
- 6 Thùng giấy in tái chế: $228.00
Tạm tính: $1,288.00 | Giảm giá hội viên doanh nghiệp 10%: -$128.80 | Phí ship: Miễn phí (đơn trên $500) | Tổng thanh toán: $1,159.20.
Lưu ý: Nội thất cồng kềnh có thể được giao tách kiện với văn phòng phẩm thông thường.

Tài liệu 2 (Email từ Clara Nguyen — ngày 6/3):
Chiều hôm qua (5/3), studio đã nhận đủ 6 thùng giấy và 4 giá đỡ màn hình trong tình trạng tốt. Tuy nhiên, 4 chiếc ghế EC-90 không có trong kiện hàng và phiếu giao hàng cũng không ghi mã vận đơn thứ hai.
Công ty sẽ đón 4 kiến trúc sư mới vào thứ Hai 9/3 nên rất cần ghế trước cuối tuần. Nhờ kiểm tra xem ghế đã xuất kho chưa và gửi mã vận đơn; nếu không kịp giao trong thứ Sáu 6/3, vui lòng báo xem công ty có thể đến kho trung tâm lấy trực tiếp không.`,
    questions: [
      {
        id: 'p7-s2-q1',
        question: 'Why was Greenleaf Architecture Studio not charged a shipping fee?',
        options: [
          'They chose standard ground delivery.',
          'They picked up the order from the warehouse.',
          'Their order total exceeded $500.',
          'They ordered fewer than ten items.',
        ],
        correctIndex: 2,
        explanation:
          'Trong Tài liệu 1, mục "Shipping Fee" ghi rõ được miễn phí cho các đơn hàng trên $500 ("Waived (Orders over $500)").',
        evidenceQuote: 'Shipping Fee: Waived (Orders over $500)',
      },
      {
        id: 'p7-s2-q2',
        question: 'Which items from Order #AX-4821 are currently missing?',
        options: [
          'Six boxes of recycled paper',
          'Four adjustable monitor stands',
          'Four ergonomic desk chairs',
          'The corporate membership invoice',
        ],
        correctIndex: 2,
        explanation:
          'Kết hợp 2 tài liệu: Tài liệu 2 nói thiếu 4 chiếc "Model EC-90 chairs" → đối chiếu Tài liệu 1 là "Ergonomic Desk Chair (Model EC-90)".',
        evidenceQuote:
          'However, the four Model EC-90 chairs were not included in the shipment, and the packing slip did not list a second tracking number.',
      },
      {
        id: 'p7-s2-q3',
        question: 'What is a likely reason the chairs did not arrive with the other items?',
        options: [
          'The chairs were out of stock on March 3.',
          'Large furniture is sometimes shipped in a separate delivery.',
          'Ms. Nguyen canceled the chairs before shipping.',
          'The express courier lost the entire shipment.',
        ],
        correctIndex: 1,
        explanation:
          'Câu hỏi liên kết 2 tài liệu: Ghi chú cuối Tài liệu 1 giải thích đồ nội thất lớn có thể được giao tách riêng với văn phòng phẩm thông thường.',
        evidenceQuote:
          'Note: Large furniture items may ship separately from standard office supplies.',
      },
      {
        id: 'p7-s2-q4',
        question: 'What alternative does Ms. Nguyen suggest if delivery cannot be completed on March 6?',
        options: [
          'Requesting a full refund of $1,159.20',
          'Postponing the new architects’ start date',
          'Collecting the chairs in person at a local warehouse',
          'Ordering a different chair model from another vendor',
        ],
        correctIndex: 2,
        explanation:
          'Cuối Tài liệu 2, Clara hỏi liệu họ có thể đến lấy trực tiếp tại kho trung tâm ("pick them up directly from your downtown warehouse") hay không.',
        evidenceQuote:
          'If they cannot arrive by Friday, March 6, please let me know if we can pick them up directly from your downtown warehouse.',
      },
    ],
    keyVocab: [
      { word: 'waived', partOfSpeech: 'adj', meaningVi: 'được miễn (phí)' },
      { word: 'dispatched', partOfSpeech: 'v', meaningVi: 'đã gửi đi, xuất kho' },
      { word: 'onboarding', partOfSpeech: 'n/v', meaningVi: 'đón nhận và hội nhập nhân sự mới' },
    ],
  },
];
