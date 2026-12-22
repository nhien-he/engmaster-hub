export type NumberReadMode =
  | 'standard'
  | 'time'
  | 'date'
  | 'year'
  | 'decimal'
  | 'money'
  | 'phone';

export interface NumberChunk {
  digits: string;
  labelVi: string;
  scaleEn?: string;
  words: string;
  muted?: boolean;
}

export interface NumberReadResult {
  valid: boolean;
  formatted: string;
  fullText: string;
  altText?: string;
  altLabel?: string;
  ruleNote: string;
  chunks: NumberChunk[];
}

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
];

const TEENS = [
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];

const TENS = [
  '',
  '',
  'twenty',
  'thirty',
  'forty',
  'fifty',
  'sixty',
  'seventy',
  'eighty',
  'ninety',
];

const ORDINALS_1_TO_31 = [
  '',
  'first',
  'second',
  'third',
  'fourth',
  'fifth',
  'sixth',
  'seventh',
  'eighth',
  'ninth',
  'tenth',
  'eleventh',
  'twelfth',
  'thirteenth',
  'fourteenth',
  'fifteenth',
  'sixteenth',
  'seventeenth',
  'eighteenth',
  'nineteenth',
  'twentieth',
  'twenty-first',
  'twenty-second',
  'twenty-third',
  'twenty-fourth',
  'twenty-fifth',
  'twenty-sixth',
  'twenty-seventh',
  'twenty-eighth',
  'twenty-ninth',
  'thirtieth',
  'thirty-first',
];

const MONTHS_EN = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS_IN_MONTH = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const SCALES_EN = ['', 'thousand', 'million', 'billion', 'trillion'];
const SCALES_VI = ['Đơn vị', 'Nghìn', 'Triệu', 'Tỷ', 'Nghìn tỷ'];

function getOrdinalSuffix(day: number): string {
  if (day >= 11 && day <= 13) return `${day}th`;
  const last = day % 10;
  if (last === 1) return `${day}st`;
  if (last === 2) return `${day}nd`;
  if (last === 3) return `${day}rd`;
  return `${day}th`;
}

function readTwoDigits(n: number): string {
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

function readThreeDigits(n: number, useAnd: boolean): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];

  if (h > 0) parts.push(`${ONES[h]} hundred`);
  if (rem > 0) {
    if (h > 0 && useAnd) parts.push('and');
    parts.push(readTwoDigits(rem));
  }
  return parts.join(' ');
}

function buildIntegerChunks(
  rawDigits: string,
  useAnd: boolean
): { chunks: NumberChunk[]; spokenParts: string[]; formatted: string } {
  const trimmed = rawDigits.replace(/^0+(?=\d)/, '');
  if (!trimmed || trimmed === '0') {
    return {
      chunks: [{ digits: '0', labelVi: 'Đơn vị', words: 'zero' }],
      spokenParts: ['zero'],
      formatted: '0',
    };
  }

  const groups: string[] = [];
  for (let i = trimmed.length; i > 0; i -= 3) {
    groups.unshift(trimmed.slice(Math.max(0, i - 3), i));
  }

  const chunks: NumberChunk[] = [];
  const spokenParts: string[] = [];

  groups.forEach((grp, idx) => {
    const scaleIdx = groups.length - 1 - idx;
    const scaleEn = SCALES_EN[scaleIdx] || '';
    const labelVi = SCALES_VI[scaleIdx] || '';
    const num = parseInt(grp, 10);

    if (num === 0) {
      chunks.push({
        digits: grp,
        labelVi,
        scaleEn,
        words: '(bỏ qua)',
        muted: true,
      });
      return;
    }

    const baseWords = readThreeDigits(num, useAnd);
    const fullChunkWords = scaleEn ? `${baseWords} ${scaleEn}` : baseWords;

    chunks.push({
      digits: grp,
      labelVi,
      scaleEn,
      words: baseWords,
    });
    spokenParts.push(fullChunkWords);
  });

  return {
    chunks,
    spokenParts,
    formatted: groups.join(','),
  };
}

function buildYearReading(
  yearNum: number,
  useBritishAnd: boolean
): { fullText: string; altText?: string; ruleNote: string; chunks: NumberChunk[] } {
  const firstTwo = Math.floor(yearNum / 100);
  const lastTwo = yearNum % 100;

  if (yearNum % 1000 === 0) {
    const thousands = yearNum / 1000;
    const words = `${ONES[thousands]} thousand`;
    return {
      fullText: words,
      ruleNote: 'Năm tròn nghìn (2000) đọc thẳng là "two thousand".',
      chunks: [{ digits: String(yearNum), labelVi: 'Tròn nghìn', words }],
    };
  }

  if (yearNum >= 2001 && yearNum <= 2009) {
    const main = useBritishAnd
      ? `two thousand and ${ONES[lastTwo]}`
      : `two thousand ${ONES[lastTwo]}`;
    return {
      fullText: main,
      altText: `twenty oh-${ONES[lastTwo]}`,
      ruleNote:
        'Các năm 2001–2009 phổ biến nhất là đọc "two thousand [số lẻ]" (Anh-Anh thường thêm "and").',
      chunks: [
        { digits: '2000', labelVi: 'Hàng nghìn', words: 'two thousand' },
        {
          digits: `0${lastTwo}`,
          labelVi: 'Số lẻ',
          words: useBritishAnd ? `and ${ONES[lastTwo]}` : ONES[lastTwo],
        },
      ],
    };
  }

  if (lastTwo === 0) {
    const firstWords = readTwoDigits(firstTwo);
    return {
      fullText: `${firstWords} hundred`,
      ruleNote: 'Năm kết thúc bằng 00 (VD: 1900) tách 2 số đầu + "hundred".',
      chunks: [
        { digits: String(firstTwo), labelVi: '2 số đầu', words: firstWords },
        { digits: '00', labelVi: 'Tròn trăm', words: 'hundred' },
      ],
    };
  }

  if (lastTwo < 10) {
    const firstWords = readTwoDigits(firstTwo);
    const secondWords = `oh-${ONES[lastTwo]}`;
    return {
      fullText: `${firstWords} ${secondWords}`,
      ruleNote: 'Khi cặp sau là 01–09 (VD: 1905), đọc số 0 là "oh" rồi đọc số cuối.',
      chunks: [
        { digits: String(firstTwo), labelVi: 'Cặp đầu', words: firstWords },
        { digits: `0${lastTwo}`, labelVi: '0 → oh', words: secondWords },
      ],
    };
  }

  const firstWords = readTwoDigits(firstTwo);
  const secondWords = readTwoDigits(lastTwo);
  const altYear =
    yearNum >= 2010 && yearNum <= 2099
      ? `two thousand ${useBritishAnd ? 'and ' : ''}${secondWords}`
      : undefined;

  return {
    fullText: `${firstWords} ${secondWords}`,
    altText: altYear,
    ruleNote:
      'Quy tắc vàng: tách năm làm 2 cặp số (1998 = nineteen ninety-eight • 2026 = twenty twenty-six).',
    chunks: [
      { digits: String(firstTwo), labelVi: 'Cặp đầu', words: firstWords },
      { digits: String(lastTwo), labelVi: 'Cặp sau', words: secondWords },
    ],
  };
}

export function analyzeNumberReading(
  rawInput: string,
  mode: NumberReadMode,
  useBritishAnd = false
): NumberReadResult {
  const cleaned = rawInput.trim();
  if (!cleaned) {
    return {
      valid: false,
      formatted: '',
      fullText: '',
      ruleNote: 'Nhập giá trị bất kỳ để xem cách tách cụm và nghe đọc chuẩn.',
      chunks: [],
    };
  }

  // 1. SỐ THƯỜNG (Cắt cụm 3 chữ số)
  if (mode === 'standard') {
    const isNegative = cleaned.startsWith('-');
    const digitsOnly = cleaned.replace(/[^0-9]/g, '').slice(0, 15);
    if (!digitsOnly) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: 'Hãy nhập chữ số (VD: 1250408 hoặc 45,600).',
        chunks: [],
      };
    }

    const { chunks, spokenParts, formatted } = buildIntegerChunks(digitsOnly, useBritishAnd);
    const finalChunks = isNegative
      ? [{ digits: '-', labelVi: 'Dấu âm', words: 'minus' }, ...chunks]
      : chunks;
    const fullText = `${isNegative ? 'minus ' : ''}${spokenParts.join(', ')}`;

    return {
      valid: true,
      formatted: `${isNegative ? '-' : ''}${formatted}`,
      fullText,
      ruleNote:
        'Cắt từ phải qua trái mỗi 3 số, đọc từng cụm 3 số rồi gắn tên hàng (thousand / million / billion) phía sau. Không thêm "s" vào tên hàng.',
      chunks: finalChunks,
    };
  }

  // 2. GIỜ GIẤC (Hỗ trợ 7:45, 19:30, 7h05, 8:15 PM)
  if (mode === 'time') {
    const match = cleaned.match(/^(\d{1,2})\s*[:hH.]\s*(\d{1,2})\s*(am|pm|a\.m\.|p\.m\.)?$/i);
    if (!match) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: 'Nhập đúng định dạng Giờ:Phút (VD: 7:05, 7:45, 14:30 hoặc 8:15 PM).',
        chunks: [],
      };
    }

    const rawHour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const rawMeridiem = match[3]?.toLowerCase().replace(/\./g, '') || '';

    if (
      Number.isNaN(rawHour) ||
      Number.isNaN(minute) ||
      minute < 0 ||
      minute > 59 ||
      rawHour < 0 ||
      rawHour > 23 ||
      (rawMeridiem && (rawHour < 1 || rawHour > 12))
    ) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: 'Giờ hợp lệ từ 0–23 (hoặc 1–12 nếu có AM/PM), phút từ 00–59.',
        chunks: [],
      };
    }

    let hour24 = rawHour;
    if (rawMeridiem === 'am') {
      hour24 = rawHour === 12 ? 0 : rawHour;
    } else if (rawMeridiem === 'pm') {
      hour24 = rawHour === 12 ? 12 : rawHour + 12;
    }

    const period = hour24 < 12 ? 'A.M.' : 'P.M.';
    const periodVi = hour24 < 12 ? 'Sáng (00h–11h59)' : 'Chiều/Tối (12h–23h59)';
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const nextHour12 = hour12 === 12 ? 1 : hour12 + 1;
    const hourWords = readTwoDigits(hour12);
    const nextHourWords = readTwoDigits(nextHour12);
    const minStr = String(minute).padStart(2, '0');
    const hourDisplay = rawHour > 12 || rawHour === 0 ? `${String(hour24).padStart(2, '0')} → ${hour12}` : String(hour12);

    let fullText = '';
    let altText: string | undefined;
    let altLabel = 'Cách giờ hơn / kém';
    let ruleNote = '';
    const chunks: NumberChunk[] = [];

    if (hour24 === 0 && minute === 0) {
      fullText = 'midnight';
      altText = 'twelve A.M.';
      altLabel = 'Cách đọc số giờ';
      ruleNote = '00:00 (12 giờ đêm) đọc gọn là "midnight" hoặc "twelve A.M.". Dùng giới từ "at midnight".';
      chunks.push(
        { digits: '00:00', labelVi: 'Nửa đêm', words: 'midnight' },
        { digits: '12 A.M.', labelVi: 'Hoặc', words: 'twelve A.M.' }
      );
    } else if (hour24 === 12 && minute === 0) {
      fullText = 'noon';
      altText = 'twelve P.M.';
      altLabel = 'Cách đọc số giờ';
      ruleNote = '12:00 trưa đọc gọn là "noon" (hoặc "twelve o\'clock" / "twelve P.M."). Dùng "at noon".';
      chunks.push(
        { digits: '12:00', labelVi: 'Giữa trưa', words: 'noon' },
        { digits: '12 P.M.', labelVi: 'Hoặc', words: 'twelve P.M.' }
      );
    } else if (minute === 0) {
      fullText = `${hourWords} o'clock`;
      altText = `${hourWords} ${period}`;
      altLabel = 'Kèm A.M. / P.M.';
      ruleNote = 'Giờ chẵn dùng "o\'clock" HOẶC "A.M./P.M." — KHÔNG ghép cả hai cùng lúc (sai: 7 o\'clock A.M.).';
      chunks.push(
        { digits: hourDisplay, labelVi: 'Giờ', words: hourWords },
        { digits: ':00', labelVi: 'Giờ đúng', words: "o'clock" },
        { digits: period, labelVi: periodVi, words: period, muted: true }
      );
    } else {
      const minuteWordsDirect = minute < 10 ? `oh-${ONES[minute]}` : readTwoDigits(minute);
      fullText = `${hourWords} ${minuteWordsDirect} ${period}`;

      if (minute === 15) {
        altText = `a quarter past ${hourWords}`;
      } else if (minute === 30) {
        altText = `half past ${hourWords}`;
      } else if (minute === 45) {
        altText = `a quarter to ${nextHourWords}`;
      } else if (minute < 30) {
        altText = `${readTwoDigits(minute)} ${minute === 1 ? 'minute ' : ''}past ${hourWords}`;
      } else {
        const toMin = 60 - minute;
        altText = `${readTwoDigits(toMin)} ${toMin === 1 ? 'minute ' : ''}to ${nextHourWords}`;
      }

      ruleNote =
        minute < 10
          ? 'Phút 01–09 đọc số 0 là "oh" (7:05 = seven oh-five). Phút ≤ 30 dùng "past", phút > 30 dùng "to" với giờ kế tiếp.'
          : minute === 15 || minute === 30 || minute === 45
          ? 'Mốc đặc biệt hay gặp khi thi nghe: 15 phút = a quarter past • 30 phút = half past • 45 phút = a quarter to [giờ tiếp theo].'
          : 'Cách đọc thẳng [Giờ + Phút] siêu gọn cho giao tiếp; cách [past / to] bên dưới rất hay xuất hiện trong đề nghe TOEIC.';

      chunks.push(
        { digits: hourDisplay, labelVi: 'Giờ (12h)', words: hourWords },
        { digits: `:${minStr}`, labelVi: minute < 10 ? 'Phút (0→oh)' : 'Phút', words: minuteWordsDirect },
        { digits: period, labelVi: periodVi, words: period }
      );
    }

    return {
      valid: true,
      formatted: `${String(hour24).padStart(2, '0')}:${minStr}`,
      fullText,
      altText,
      altLabel,
      ruleNote,
      chunks,
    };
  }

  // 3. NGÀY THÁNG (Định dạng Việt Nam: DD/MM hoặc DD/MM/YYYY)
  if (mode === 'date') {
    const match = cleaned.match(/^(\d{1,2})\s*[/\-.]\s*(\d{1,2})(?:\s*[/\-.]\s*(\d{4}))?$/);
    if (!match) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: 'Nhập theo kiểu Ngày/Tháng hoặc Ngày/Tháng/Năm (VD: 06/10/2026 hoặc 22/12).',
        chunks: [],
      };
    }

    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const yearNum = match[3] ? parseInt(match[3], 10) : null;

    if (
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > DAYS_IN_MONTH[month] ||
      (yearNum !== null && (yearNum < 1000 || yearNum > 2999))
    ) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: `Ngày/tháng chưa hợp lệ (Tháng 1–12, tháng ${month || '?'} tối đa ${DAYS_IN_MONTH[month] || 31} ngày). Nhớ nhập Ngày trước, Tháng sau.`,
        chunks: [],
      };
    }

    const dayOrdinal = ORDINALS_1_TO_31[day];
    const daySuffix = getOrdinalSuffix(day);
    const monthName = MONTHS_EN[month];
    const yearInfo = yearNum !== null ? buildYearReading(yearNum, useBritishAnd) : null;

    const usText = yearInfo
      ? `${monthName} ${dayOrdinal}, ${yearInfo.fullText}`
      : `${monthName} ${dayOrdinal}`;
    const ukText = yearInfo
      ? `the ${dayOrdinal} of ${monthName}, ${yearInfo.fullText}`
      : `the ${dayOrdinal} of ${monthName}`;

    const chunks: NumberChunk[] = [
      { digits: `${String(day).padStart(2, '0')} → ${daySuffix}`, labelVi: 'Ngày (số thứ tự)', words: dayOrdinal },
      { digits: String(month).padStart(2, '0'), labelVi: 'Tháng', words: monthName },
    ];
    if (yearNum !== null && yearInfo) {
      chunks.push({ digits: String(yearNum), labelVi: 'Năm', words: yearInfo.fullText });
    }

    return {
      valid: true,
      formatted: `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}${yearNum ? `/${yearNum}` : ''}`,
      fullText: usText,
      altText: ukText,
      altLabel: 'Kiểu Anh–Anh (UK)',
      ruleNote: `Ngày LUÔN đọc theo số thứ tự (${daySuffix} = ${dayOrdinal}). Khi nói trong câu luôn dùng giới từ "on" (VD: on ${monthName} ${daySuffix}).`,
      chunks,
    };
  }

  // 4. SỐ NĂM
  if (mode === 'year') {
    const yearDigits = cleaned.replace(/[^0-9]/g, '').slice(0, 4);
    const yearNum = parseInt(yearDigits, 10);
    if (!yearDigits || yearDigits.length < 4 || Number.isNaN(yearNum)) {
      return {
        valid: false,
        formatted: '',
        fullText: '',
        ruleNote: 'Hãy nhập năm gồm 4 chữ số (VD: 1900, 1905, 1998, 2006, 2026).',
        chunks: [],
      };
    }

    const info = buildYearReading(yearNum, useBritishAnd);
    return {
      valid: true,
      formatted: String(yearNum),
      fullText: info.fullText,
      altText: info.altText,
      altLabel: 'Cách đọc khác',
      ruleNote: info.ruleNote,
      chunks: info.chunks,
    };
  }

  // 5. SỐ THẬP PHÂN
  if (mode === 'decimal') {
    const isNegative = cleaned.startsWith('-');
    let normalized = cleaned.replace(/^-/, '').replace(/\s+/g, '');
    if (!normalized.includes('.') && (normalized.match(/,/g) || []).length === 1) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }

    const [intRaw = '0', decRaw = ''] = normalized.split('.');
    const intDigits = intRaw.replace(/[^0-9]/g, '').slice(0, 12) || '0';
    const decDigits = decRaw.replace(/[^0-9]/g, '').slice(0, 8);

    const { chunks, spokenParts, formatted } = buildIntegerChunks(intDigits, useBritishAnd);
    const allChunks: NumberChunk[] = isNegative
      ? [{ digits: '-', labelVi: 'Dấu âm', words: 'minus' }, ...chunks]
      : [...chunks];

    const spokenSegments: string[] = [];
    if (isNegative) spokenSegments.push('minus');
    spokenSegments.push(spokenParts.join(' '));

    if (decDigits.length > 0) {
      allChunks.push({
        digits: '.',
        labelVi: 'Dấu thập phân',
        words: 'point',
      });
      const decWords = decDigits.split('').map((d) => ONES[Number(d)]);
      decDigits.split('').forEach((d) => {
        allChunks.push({
          digits: d,
          labelVi: 'Đọc lẻ',
          words: ONES[Number(d)],
        });
      });
      spokenSegments.push('point', decWords.join(' '));
    }

    return {
      valid: true,
      formatted: `${isNegative ? '-' : ''}${formatted}${decDigits ? `.${decDigits}` : ''}`,
      fullText: spokenSegments.join(' '),
      ruleNote:
        'Phần trước dấu chấm đọc bình thường như số nguyên → đọc "point" → từng chữ số sau dấu chấm đọc rời từng số một (3.14 = three point one four).',
      chunks: allChunks,
    };
  }

  // 6. GIÁ TIỀN ($)
  if (mode === 'money') {
    let normalized = cleaned.replace(/[^0-9.,]/g, '');
    if (!normalized.includes('.') && (normalized.match(/,/g) || []).length === 1) {
      normalized = normalized.replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }

    const [dollarRaw = '0', centRaw = ''] = normalized.split('.');
    const dollarDigits = dollarRaw.replace(/[^0-9]/g, '').slice(0, 12) || '0';
    const centClean = centRaw.replace(/[^0-9]/g, '').slice(0, 2);
    const centPadded = centClean ? centClean.padEnd(2, '0') : '';
    const dollarNum = parseInt(dollarDigits, 10) || 0;
    const centNum = centPadded ? parseInt(centPadded, 10) : 0;

    const { chunks, spokenParts, formatted } = buildIntegerChunks(dollarDigits, useBritishAnd);
    const dollarUnit = dollarNum === 1 ? 'dollar' : 'dollars';
    const formalParts = [`${spokenParts.join(' ')} ${dollarUnit}`];

    const allChunks: NumberChunk[] = [
      ...chunks.map((c, i) =>
        i === chunks.length - 1 && !c.muted
          ? { ...c, scaleEn: c.scaleEn ? `${c.scaleEn} ${dollarUnit}` : dollarUnit }
          : c
      ),
    ];

    let casualText = '';
    if (centNum > 0) {
      const centWords = readTwoDigits(centNum);
      const centUnit = centNum === 1 ? 'cent' : 'cents';
      formalParts.push(`and ${centWords} ${centUnit}`);
      allChunks.push({
        digits: `.${centPadded}`,
        labelVi: 'Xu (Cents)',
        scaleEn: centUnit,
        words: centWords,
      });

      if (dollarNum >= 1 && dollarNum <= 99) {
        const casualCent = centNum < 10 ? `oh ${ONES[centNum]}` : centWords;
        casualText = `${spokenParts.join(' ')} ${casualCent}`;
      }
    }

    return {
      valid: true,
      formatted: `$${formatted}${centPadded ? `.${centPadded}` : ''}`,
      fullText: casualText || formalParts.join(' '),
      altText: casualText ? formalParts.join(' ') : undefined,
      altLabel: 'Cách đầy đủ (trang trọng)',
      ruleNote: casualText
        ? 'Giao tiếp nhanh hay lược bỏ chữ dollars/cents (VD: $12.50 = twelve fifty). Cách đầy đủ bên dưới dùng khi cần trang trọng.'
        : 'Đọc phần tiền theo cụm 3 số rồi thêm đơn vị dollars (số nhiều) hoặc dollar (số 1).',
      chunks: allChunks,
    };
  }

  // 7. SỐ ĐIỆN THOẠI / SỐ PHÒNG
  const digitsOnly = cleaned.replace(/[^0-9]/g, '').slice(0, 15);
  if (!digitsOnly) {
    return {
      valid: false,
      formatted: '',
      fullText: '',
      ruleNote: 'Hãy nhập số điện thoại hoặc số phòng (VD: 0988123005 hoặc 305).',
      chunks: [],
    };
  }

  const chunks: NumberChunk[] = [];
  const spoken: string[] = [];
  const digitWord = (d: string) => (d === '0' ? 'oh' : ONES[Number(d)]);

  let i = 0;
  while (i < digitsOnly.length) {
    const ch = digitsOnly[i];
    let runLen = 1;
    while (i + runLen < digitsOnly.length && digitsOnly[i + runLen] === ch && runLen < 3) {
      runLen += 1;
    }

    if (runLen === 3) {
      const w = `triple ${digitWord(ch)}`;
      chunks.push({ digits: ch.repeat(3), labelVi: '3 số giống', words: w });
      spoken.push(w);
    } else if (runLen === 2) {
      const w = `double ${digitWord(ch)}`;
      chunks.push({ digits: ch.repeat(2), labelVi: '2 số giống', words: w });
      spoken.push(w);
    } else {
      const w = digitWord(ch);
      chunks.push({
        digits: ch,
        labelVi: ch === '0' ? 'Số 0 → oh' : 'Số lẻ',
        words: w,
      });
      spoken.push(w);
    }
    i += runLen;
  }

  return {
    valid: true,
    formatted: digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 '),
    fullText: spoken.join(', '),
    ruleNote:
      'Số điện thoại & số phòng đọc từng chữ số rời; số 0 đọc là "oh" (/oʊ/); 2–3 số giống nhau đứng cạnh gộp thành "double" / "triple".',
    chunks,
  };
}

export function generateRandomSample(mode: NumberReadMode): string {
  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  if (mode === 'standard') {
    const pick = rand(1, 4);
    if (pick === 1) return String(rand(105, 999));
    if (pick === 2) return String(rand(1200, 98500));
    if (pick === 3) return String(rand(105000, 9950000));
    return String(rand(100000000, 8500000000));
  }
  if (mode === 'time') {
    const h = rand(6, 22);
    const commonMins = [0, 5, 10, 15, 20, 25, 30, 40, 45, 50, 55];
    const m = commonMins[rand(0, commonMins.length - 1)];
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  if (mode === 'date') {
    const m = rand(1, 12);
    const d = rand(1, Math.min(28, DAYS_IN_MONTH[m]));
    const years = [1998, 2006, 2020, 2026, 2027];
    const y = years[rand(0, years.length - 1)];
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  if (mode === 'decimal') {
    return `${rand(0, 120)}.${rand(1, 9)}${rand(0, 9)}${rand(1, 9)}`;
  }
  if (mode === 'money') {
    const cents = [0, 25, 50, 75, 95, 99][rand(0, 5)];
    return cents === 0 ? String(rand(5, 250)) : `${rand(2, 95)}.${String(cents).padStart(2, '0')}`;
  }
  if (mode === 'phone') {
    return `09${rand(1, 9)}${rand(0, 9)}${rand(0, 9)}${rand(0, 9)}${rand(100, 999)}`;
  }
  const years = [1900, 1905, 1984, 1998, 2000, 2006, 2015, 2020, 2026, 2030];
  return String(years[rand(0, years.length - 1)]);
}
