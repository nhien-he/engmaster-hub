import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Repeat, Gauge } from 'lucide-react';
import type { AirflowType, LipShape, TonguePose } from '../data/ipaData';

interface MouthDiagramSvgProps {
  soundId?: string;
  symbol: string;
  lipShape: LipShape;
  tonguePose: TonguePose;
  airflow: AirflowType;
  voiced: boolean;
  glideHint?: string;
  playTrigger?: number;
  onPlaySample?: (slow: boolean) => void;
}

type Pt = [number, number];

interface ArticulationPose {
  jawDrop: number; // 0 (khép sát) -> 22 (mở rộng hàm)
  lipProtrude: number; // 0 (thường) -> 12 (chu tròn mạnh)
  lipSpread: number; // 0 -> 1 (kéo ngang cười nhẹ)
  lipClose: number; // 0 -> 1 (mím kín hai môi)
  teethLip: number; // 0 -> 1 (răng trên chạm môi dưới)
  velumOpen: number; // 0 (kín mũi) -> 1 (mở đường hơi mũi)
  tongue: [Pt, Pt, Pt, Pt, Pt]; // [tip, blade, dorsum, back, root]
  focusPoint?: Pt;
  airIntensity: number; // 0 -> 1
  burst: number; // 0 -> 1 (tia bật hơi cho âm bật)
}

interface AnimationKeyframe {
  pose: ArticulationPose;
  durationMs: number;
  caption: string;
}

interface SequenceBundle {
  keyframes: AnimationKeyframe[];
  glideGuide?: {
    startTongue: [Pt, Pt, Pt, Pt, Pt];
    startPt: Pt;
    endPt: Pt;
    step1Short: string;
    step2Short: string;
  };
}

const REST_POSE: ArticulationPose = {
  jawDrop: 7,
  lipProtrude: 0,
  lipSpread: 0,
  lipClose: 0,
  teethLip: 0,
  velumOpen: 0,
  tongue: [
    [112, 144],
    [132, 134],
    [156, 130],
    [182, 136],
    [198, 162],
  ],
  airIntensity: 0,
  burst: 0,
};

const TONGUE_PRESETS: Record<TonguePose, { pts: [Pt, Pt, Pt, Pt, Pt]; focus?: Pt; label: string }> = {
  'front-high': {
    pts: [
      [110, 134],
      [126, 104],
      [152, 105],
      [182, 128],
      [198, 160],
    ],
    focus: [128, 105],
    label: 'Thân lưỡi nâng cao phía trước',
  },
  'front-mid': {
    pts: [
      [110, 143],
      [128, 120],
      [154, 120],
      [182, 134],
      [198, 162],
    ],
    focus: [131, 120],
    label: 'Thân lưỡi tầm giữa phía trước',
  },
  'front-low': {
    pts: [
      [109, 156],
      [130, 146],
      [156, 144],
      [184, 148],
      [198, 168],
    ],
    focus: [134, 146],
    label: 'Mặt lưỡi ép thấp, hạ sâu hàm',
  },
  'central-mid': {
    pts: [
      [114, 146],
      [134, 131],
      [158, 126],
      [182, 134],
      [198, 162],
    ],
    focus: [156, 126],
    label: 'Lưỡi thả lỏng ở giữa miệng',
  },
  'back-high': {
    pts: [
      [122, 148],
      [142, 134],
      [168, 110],
      [188, 101],
      [200, 152],
    ],
    focus: [184, 104],
    label: 'Cuống lưỡi nâng cao phía sau',
  },
  'back-mid': {
    pts: [
      [120, 152],
      [140, 138],
      [166, 122],
      [186, 116],
      [200, 158],
    ],
    focus: [182, 118],
    label: 'Cuống lưỡi lùi vừa về phía sau',
  },
  'back-low': {
    pts: [
      [120, 160],
      [142, 150],
      [168, 144],
      [188, 139],
      [200, 166],
    ],
    focus: [184, 141],
    label: 'Cuống lưỡi hạ thấp phía sau',
  },
  interdental: {
    pts: [
      [83, 131],
      [109, 129],
      [148, 129],
      [180, 135],
      [198, 160],
    ],
    focus: [95, 130],
    label: 'Đầu lưỡi mảnh đặt giữa hai răng cửa',
  },
  alveolar: {
    pts: [
      [105, 104],
      [125, 120],
      [154, 126],
      [182, 134],
      [198, 160],
    ],
    focus: [108, 105],
    label: 'Đầu lưỡi nhấc chạm lợi sau răng trên',
  },
  postalveolar: {
    pts: [
      [117, 110],
      [130, 100],
      [156, 114],
      [184, 130],
      [198, 160],
    ],
    focus: [126, 103],
    label: 'Đầu lưỡi cong lên phía sau lợi trên',
  },
  palatal: {
    pts: [
      [112, 142],
      [130, 108],
      [154, 94],
      [182, 122],
      [198, 158],
    ],
    focus: [152, 96],
    label: 'Giữa lưỡi nâng sát vòm miệng cứng',
  },
  velar: {
    pts: [
      [118, 150],
      [138, 138],
      [164, 114],
      [186, 89],
      [200, 150],
    ],
    focus: [184, 93],
    label: 'Cuống lưỡi chạm ngạc mềm phía sau',
  },
  relaxed: {
    pts: [
      [112, 145],
      [132, 135],
      [156, 131],
      [182, 136],
      [198, 162],
    ],
    label: 'Lưỡi thả lỏng (tập trung ở môi / họng)',
  },
};

const LIP_LABEL: Record<LipShape, string> = {
  spread: 'Môi kéo ngang (cười nhẹ)',
  neutral: 'Môi thả lỏng tự nhiên',
  open: 'Mở rộng hàm dưới',
  rounded: 'Môi chu tròn về trước',
  closed: 'Mím khép hai môi',
  'teeth-lip': 'Răng trên chạm môi dưới',
};

const AIRFLOW_LABEL: Record<AirflowType, string> = {
  'oral-steady': 'Hơi thoát êm qua miệng',
  plosive: 'Nén hơi rồi bật mạnh',
  fricative: 'Thổi hơi xát qua khe hẹp',
  nasal: 'Hơi thoát qua mũi',
  glide: 'Lướt chuyển khẩu hình',
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function interpolatePose(a: ArticulationPose, b: ArticulationPose, t: number): ArticulationPose {
  const e = easeInOutCubic(Math.max(0, Math.min(1, t)));
  const tongue = a.tongue.map((pt, idx) => [
    lerp(pt[0], b.tongue[idx][0], e),
    lerp(pt[1], b.tongue[idx][1], e),
  ]) as [Pt, Pt, Pt, Pt, Pt];

  const focusPoint: Pt | undefined =
    a.focusPoint && b.focusPoint
      ? [lerp(a.focusPoint[0], b.focusPoint[0], e), lerp(a.focusPoint[1], b.focusPoint[1], e)]
      : b.focusPoint || a.focusPoint;

  return {
    jawDrop: lerp(a.jawDrop, b.jawDrop, e),
    lipProtrude: lerp(a.lipProtrude, b.lipProtrude, e),
    lipSpread: lerp(a.lipSpread, b.lipSpread, e),
    lipClose: lerp(a.lipClose, b.lipClose, e),
    teethLip: lerp(a.teethLip, b.teethLip, e),
    velumOpen: lerp(a.velumOpen, b.velumOpen, e),
    tongue,
    focusPoint,
    airIntensity: lerp(a.airIntensity, b.airIntensity, e),
    burst: lerp(a.burst, b.burst, e),
  };
}

function makePose(
  lipShape: LipShape,
  tonguePose: TonguePose,
  airflow: AirflowType,
  overrides: Partial<ArticulationPose> = {}
): ArticulationPose {
  const preset = TONGUE_PRESETS[tonguePose];
  const jawByLip: Record<LipShape, number> = {
    closed: 1,
    'teeth-lip': 4,
    spread: 6,
    rounded: 8,
    neutral: 10,
    open: 20,
  };

  let jawDrop = jawByLip[lipShape];
  if (tonguePose === 'interdental') jawDrop = 10;
  if (tonguePose === 'alveolar' && airflow === 'fricative') jawDrop = 4;
  if (tonguePose === 'front-low' || tonguePose === 'back-low') jawDrop = 20;

  let tongue = preset.pts;
  // Khe hở hẹp rõ ràng cho âm xì /s, z/ (đầu lưỡi sát lợi nhưng không chạm kín)
  if (tonguePose === 'alveolar' && airflow === 'fricative') {
    tongue = [
      [106, 113],
      [125, 118],
      [154, 126],
      [182, 134],
      [198, 160],
    ];
  }

  return {
    jawDrop,
    lipProtrude: lipShape === 'rounded' ? 11 : 0,
    lipSpread: lipShape === 'spread' ? 1 : 0,
    lipClose: lipShape === 'closed' ? 1 : 0,
    teethLip: lipShape === 'teeth-lip' ? 1 : 0,
    velumOpen: airflow === 'nasal' ? 1 : 0,
    tongue,
    focusPoint: preset.focus,
    airIntensity: airflow === 'plosive' ? 0 : 1,
    burst: 0,
    ...overrides,
  };
}

function buildAnimationBundle(
  soundId: string | undefined,
  symbol: string,
  lipShape: LipShape,
  tonguePose: TonguePose,
  airflow: AirflowType,
  voiced: boolean
): SequenceBundle {
  const targetPose = makePose(lipShape, tonguePose, airflow);

  // 1. Nguyên âm đôi: lướt rõ 2 bước + hiện quỹ đạo nét đứt & mũi tên
  const diphthongConfigs: Record<
    string,
    {
      start: ArticulationPose;
      end: ArticulationPose;
      labelStart: string;
      labelEnd: string;
      step1Short: string;
      step2Short: string;
    }
  > = {
    ei: {
      start: makePose('neutral', 'front-mid', 'oral-steady', { jawDrop: 12 }),
      end: makePose('spread', 'front-high', 'oral-steady', { jawDrop: 5 }),
      labelStart: '1. Mở miệng vừa, đọc âm /e/',
      labelEnd: '2. Nâng lưỡi lên cao & kéo khóe môi sang /ɪ/',
      step1Short: 'e (giữa)',
      step2Short: 'ɪ (cao trước)',
    },
    ai: {
      start: makePose('open', 'front-low', 'oral-steady', { jawDrop: 20 }),
      end: makePose('spread', 'front-high', 'oral-steady', { jawDrop: 5 }),
      labelStart: '1. Hạ hàm mở rộng đọc âm /a/',
      labelEnd: '2. Khép hàm, nâng lưỡi lướt nhanh lên /ɪ/',
      step1Short: 'a (mở thấp)',
      step2Short: 'ɪ (cao trước)',
    },
    oi: {
      start: makePose('rounded', 'back-mid', 'oral-steady', { jawDrop: 12, lipProtrude: 11 }),
      end: makePose('spread', 'front-high', 'oral-steady', { jawDrop: 5, lipProtrude: 0 }),
      labelStart: '1. Chu tròn môi ở âm /ɔ/ phía sau',
      labelEnd: '2. Giãn môi, đưa lưỡi lướt ra trước sang /ɪ/',
      step1Short: 'ɔ (tròn sau)',
      step2Short: 'ɪ (dẹt trước)',
    },
    ou: {
      start: makePose('neutral', 'back-mid', 'oral-steady', { jawDrop: 13, lipProtrude: 3 }),
      end: makePose('rounded', 'back-high', 'oral-steady', { jawDrop: 5, lipProtrude: 12 }),
      labelStart: '1. Mở nhẹ môi ở âm /o/',
      labelEnd: '2. Thu tròn môi nhỏ dần & nâng cuống lưỡi về /ʊ/',
      step1Short: 'o (mở vừa)',
      step2Short: 'ʊ (chu tròn)',
    },
    au: {
      start: makePose('open', 'front-low', 'oral-steady', { jawDrop: 20, lipProtrude: 0 }),
      end: makePose('rounded', 'back-high', 'oral-steady', { jawDrop: 6, lipProtrude: 12 }),
      labelStart: '1. Mở rộng hàm đọc âm /a/',
      labelEnd: '2. Chu tròn môi & kéo lưỡi về sau sang /ʊ/',
      step1Short: 'a (mở rộng)',
      step2Short: 'ʊ (chu tròn)',
    },
    ia: {
      start: makePose('spread', 'front-high', 'oral-steady', {
        jawDrop: 6,
        tongue: [
          [108, 132],
          [124, 102],
          [150, 104],
          [180, 128],
          [198, 160],
        ],
        focusPoint: [126, 103],
      }),
      end: makePose('neutral', 'central-mid', 'oral-steady', {
        jawDrop: 12,
        lipProtrude: 4,
        tongue: [
          [124, 114],
          [142, 128],
          [164, 125],
          [186, 134],
          [198, 162],
        ],
        focusPoint: [148, 126],
      }),
      labelStart: '1. Đọc "i" ngắn thả lỏng (/ɪ/ — lưỡi nâng phía trước)',
      labelEnd: '2. Hạ giữa lưỡi lùi về "ơ" (/ə/) + hơi cong nhẹ đầu lưỡi (/r/)',
      step1Short: 'ɪ (như "ni")',
      step2Short: 'ə(r) (lùi + cong nhẹ)',
    },
    ea: {
      start: makePose('neutral', 'front-mid', 'oral-steady', {
        jawDrop: 13,
        tongue: [
          [109, 142],
          [127, 119],
          [153, 120],
          [181, 134],
          [198, 162],
        ],
        focusPoint: [129, 120],
      }),
      end: makePose('neutral', 'central-mid', 'oral-steady', {
        jawDrop: 12,
        lipProtrude: 4,
        tongue: [
          [125, 115],
          [143, 128],
          [165, 126],
          [186, 134],
          [198, 162],
        ],
        focusPoint: [152, 126],
      }),
      labelStart: '1. Mở miệng vừa đọc âm /e/',
      labelEnd: '2. Lướt lưỡi về giữa /ə/ + cong nhẹ đầu lưỡi (/r/)',
      step1Short: 'e (mở trước)',
      step2Short: 'ə(r) (lùi giữa)',
    },
    ua: {
      start: makePose('rounded', 'back-high', 'oral-steady', {
        jawDrop: 6,
        lipProtrude: 11,
        focusPoint: [182, 104],
      }),
      end: makePose('neutral', 'central-mid', 'oral-steady', {
        jawDrop: 12,
        lipProtrude: 3,
        tongue: [
          [125, 116],
          [143, 128],
          [165, 126],
          [186, 134],
          [198, 162],
        ],
        focusPoint: [152, 126],
      }),
      labelStart: '1. Chu nhẹ môi đọc /ʊ/ (cuống lưỡi cao sau)',
      labelEnd: '2. Thả lỏng môi, đưa lưỡi về giữa /ə/ + cong nhẹ (/r/)',
      step1Short: 'ʊ (tròn sau)',
      step2Short: 'ə(r) (về giữa)',
    },
  };

  if (soundId && diphthongConfigs[soundId]) {
    const d = diphthongConfigs[soundId];
    return {
      keyframes: [
        { pose: d.start, durationMs: 700, caption: d.labelStart },
        { pose: d.end, durationMs: 920, caption: d.labelEnd },
        { pose: d.end, durationMs: 420, caption: `Ghép liền 1 hơi mượt cho /${symbol}/` },
      ],
      glideGuide: {
        startTongue: d.start.tongue,
        startPt: d.start.focusPoint || d.start.tongue[1],
        endPt: d.end.focusPoint || d.end.tongue[2],
        step1Short: d.step1Short,
        step2Short: d.step2Short,
      },
    };
  }

  // 2. Bán nguyên âm /w/ và /j/
  if (soundId === 'w') {
    const startW = makePose('rounded', 'back-high', 'oral-steady', { jawDrop: 4, lipProtrude: 12 });
    const endW = makePose('open', 'central-mid', 'oral-steady', { jawDrop: 15, lipProtrude: 0 });
    return {
      keyframes: [
        { pose: startW, durationMs: 620, caption: '1. Chu tròn hai môi thật nhỏ (không cắn môi)' },
        { pose: endW, durationMs: 650, caption: '2. Bật mở nhanh hai môi sang nguyên âm sau' },
      ],
      glideGuide: {
        startTongue: startW.tongue,
        startPt: [182, 104],
        endPt: [154, 128],
        step1Short: 'Chu môi tròn',
        step2Short: 'Bật mở môi',
      },
    };
  }
  if (soundId === 'j') {
    const startJ = makePose('spread', 'palatal', 'oral-steady', { jawDrop: 5 });
    const endJ = makePose('neutral', 'central-mid', 'oral-steady', { jawDrop: 13 });
    return {
      keyframes: [
        { pose: startJ, durationMs: 620, caption: '1. Nâng giữa lưỡi sát vòm miệng cứng' },
        { pose: endJ, durationMs: 650, caption: '2. Lướt nhanh lưỡi xuống (như "y" trong yes)' },
      ],
      glideGuide: {
        startTongue: startJ.tongue,
        startPt: [152, 96],
        endPt: [156, 128],
        step1Short: 'Lưỡi sát vòm',
        step2Short: 'Lướt xuống',
      },
    };
  }

  // 3. Âm bật hơi (Plosives: p, b, t, d, k, g, ch, dj)
  if (airflow === 'plosive') {
    const blockPose: ArticulationPose = {
      ...targetPose,
      airIntensity: 0.15,
      burst: 0,
    };
    const releasePose: ArticulationPose = {
      ...REST_POSE,
      jawDrop: Math.max(13, targetPose.jawDrop + 8),
      lipProtrude: targetPose.lipProtrude * 0.45,
      lipClose: 0,
      airIntensity: 1,
      burst: 1,
      focusPoint: targetPose.focusPoint,
    };
    const blockCaption =
      lipShape === 'closed'
        ? '1. Mím chặt hai môi nén luồng hơi'
        : tonguePose === 'velar'
        ? '1. Nâng cuống lưỡi chạm ngạc mềm giữ hơi'
        : '1. Ép đầu lưỡi mảnh lên lợi trên chặn hơi';
    const releaseCaption = voiced
      ? '2. Bật mở nhanh kèm RUNG cổ họng!'
      : '2. Bật mạnh luồng hơi gió ra ngoài (không rung cổ)!';

    return {
      keyframes: [
        { pose: REST_POSE, durationMs: 260, caption: 'Chuẩn bị...' },
        { pose: blockPose, durationMs: 650, caption: blockCaption },
        { pose: releasePose, durationMs: 600, caption: releaseCaption },
        {
          pose: { ...releasePose, burst: 0, airIntensity: 0.25 },
          durationMs: 360,
          caption: `Hoàn tất âm bật /${symbol}/`,
        },
      ],
    };
  }

  // 4. Âm mũi (Nasals: m, n, ng)
  if (airflow === 'nasal') {
    const nasalPose: ArticulationPose = { ...targetPose, velumOpen: 1, airIntensity: 1 };
    const nasalCaption =
      lipShape === 'closed'
        ? '1. Khép kín hai môi + hạ ngạc mềm mở đường mũi'
        : tonguePose === 'velar'
        ? '1. Cuống lưỡi chặn miệng + đẩy hơi lên mũi'
        : '1. Đầu lưỡi chạm lợi trên + đẩy hơi lên mũi';

    return {
      keyframes: [
        { pose: REST_POSE, durationMs: 280, caption: 'Chuẩn bị...' },
        { pose: nasalPose, durationMs: 650, caption: nasalCaption },
        {
          pose: nasalPose,
          durationMs: 780,
          caption: '2. Rung cổ họng, để hơi thoát đều qua khoang mũi',
        },
      ],
    };
  }

  // 5. Âm xát (Fricatives: f, v, theta, eth, s, z, sh, zh, h)
  if (airflow === 'fricative') {
    const holdFric: ArticulationPose = { ...targetPose, airIntensity: 1 };
    const fricCaption =
      tonguePose === 'interdental'
        ? '1. Đưa nhẹ đầu lưỡi mảnh ra giữa hai răng cửa'
        : lipShape === 'teeth-lip'
        ? '1. Đặt nhẹ răng cửa trên lên môi dưới'
        : lipShape === 'rounded'
        ? '1. Chu tròn môi & nâng lưỡi cong gần vòm miệng'
        : '1. Chừa khe hở siêu nhỏ giữa đầu lưỡi và lợi trên';

    return {
      keyframes: [
        { pose: REST_POSE, durationMs: 260, caption: 'Chuẩn bị...' },
        { pose: holdFric, durationMs: 620, caption: fricCaption },
        {
          pose: holdFric,
          durationMs: 800,
          caption: voiced
            ? '2. Thổi hơi qua khe hẹp + RUNG cổ họng'
            : '2. Thổi luồng hơi gió đều (cổ họng không rung)',
        },
      ],
    };
  }

  // 6. Nguyên âm đơn & /l, r/
  const isLong = symbol.includes('ː');
  const pose =
    soundId === 'r'
      ? makePose('rounded', 'postalveolar', 'oral-steady', {
          jawDrop: 9,
          lipProtrude: 8,
          tongue: [
            [124, 108],
            [140, 122],
            [162, 120],
            [184, 130],
            [198, 160],
          ],
          focusPoint: [124, 108],
        })
      : targetPose;

  return {
    keyframes: [
      { pose: REST_POSE, durationMs: 260, caption: 'Chuẩn bị...' },
      {
        pose,
        durationMs: 560,
        caption: `1. Vào khẩu hình: ${TONGUE_PRESETS[tonguePose].label}`,
      },
      {
        pose,
        durationMs: isLong ? 940 : 480,
        caption: isLong
          ? `2. Giữ ổn định khẩu hình & kéo dài hơi /${symbol}/`
          : `2. Phát âm gọn, dứt khoát /${symbol}/`,
      },
    ],
  };
}

/** Tạo đường viền mặt trên lưỡi mượt (dùng cho nét sáng highlight và đường ghost nét đứt) */
function buildTongueTopCurve(pts: [Pt, Pt, Pt, Pt, Pt]): string {
  const [tip, blade, dorsum, back, root] = pts;
  const tipTop: Pt = [tip[0] + 3, tip[1]];
  const chain: Pt[] = [tipTop, blade, dorsum, back, root];

  let d = `M ${tip[0].toFixed(1)} ${(tip[1] + 2.5).toFixed(1)} Q ${tip[0].toFixed(1)} ${tip[1].toFixed(
    1
  )} ${tipTop[0].toFixed(1)} ${tipTop[1].toFixed(1)}`;

  for (let i = 1; i < chain.length - 1; i++) {
    const curr = chain[i];
    const next = chain[i + 1];
    const mx = (curr[0] + next[0]) / 2;
    const my = (curr[1] + next[1]) / 2;
    d += ` Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }

  d += ` L ${root[0].toFixed(1)} ${root[1].toFixed(1)}`;
  return d;
}

/** Tạo hình lưỡi mảnh, thuôn gọn, tách rõ khoảng trống dưới đầu lưỡi */
function buildSlenderTonguePath(pts: [Pt, Pt, Pt, Pt, Pt], jawDrop: number): string {
  const [tip, blade, dorsum, back, root] = pts;
  const floorY = 172 + jawDrop * 0.42;

  // Mặt dưới lưỡi mảnh dần về phía đầu lưỡi (~8–9px ở đầu lưỡi, ~16px ở thân trước)
  const underTip: Pt = [tip[0] + 7, Math.min(floorY - 4, tip[1] + 8.5)];
  const underBlade: Pt = [blade[0] + 4, Math.min(floorY - 2, blade[1] + 16)];
  const underMid: Pt = [
    152,
    Math.min(186 + jawDrop * 0.25, Math.max(dorsum[1] + 24, floorY - 1)),
  ];
  const underRoot: Pt = [178, 194];
  const throatBack: Pt = [201, 192];

  const topPart = buildTongueTopCurve([tip, blade, dorsum, back, root]);

  return `${topPart}
    Q 202 178 ${throatBack[0].toFixed(1)} ${throatBack[1].toFixed(1)}
    Q 190 198 ${underRoot[0].toFixed(1)} ${underRoot[1].toFixed(1)}
    Q 165 193 ${underMid[0].toFixed(1)} ${underMid[1].toFixed(1)}
    Q ${((underMid[0] + underBlade[0]) / 2).toFixed(1)} ${((underMid[1] + underBlade[1]) / 2).toFixed(1)} ${underBlade[0].toFixed(1)} ${underBlade[1].toFixed(1)}
    Q ${((underBlade[0] + underTip[0]) / 2).toFixed(1)} ${((underBlade[1] + underTip[1]) / 2 + 1).toFixed(1)} ${underTip[0].toFixed(1)} ${underTip[1].toFixed(1)}
    Q ${(tip[0] - 2.5).toFixed(1)} ${(tip[1] + 7).toFixed(1)} ${tip[0].toFixed(1)} ${(tip[1] + 2.5).toFixed(1)} Z`;
}

export function MouthDiagramSvg({
  soundId,
  symbol,
  lipShape,
  tonguePose,
  airflow,
  voiced,
  glideHint,
  playTrigger = 0,
  onPlaySample,
}: MouthDiagramSvgProps) {
  const bundle = useMemo(
    () => buildAnimationBundle(soundId, symbol, lipShape, tonguePose, airflow, voiced),
    [soundId, symbol, lipShape, tonguePose, airflow, voiced]
  );

  const sequence = bundle.keyframes;
  const steadyPose =
    sequence[Math.min(sequence.length - 1, bundle.glideGuide ? 1 : 2)]?.pose ||
    sequence[1]?.pose ||
    REST_POSE;

  const [pose, setPose] = useState<ArticulationPose>(steadyPose);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const [phaseTick, setPhaseTick] = useState(0);
  const [caption, setCaption] = useState<string>(
    sequence[0]?.caption || TONGUE_PRESETS[tonguePose].label
  );

  const rafRef = useRef<number | null>(null);
  const loopRef = useRef(isLooping);
  const slowRef = useRef(slowMotion);
  loopRef.current = isLooping;
  slowRef.current = slowMotion;

  const stopAnim = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsPlaying(false);
  };

  const runAnimation = () => {
    stopAnim();
    setIsPlaying(true);

    let stepIdx = 0;
    let stepStart = performance.now();
    let prevPose = bundle.glideGuide ? sequence[0].pose : REST_POSE;

    const frame = (now: number) => {
      const speedFactor = slowRef.current ? 1.85 : 1;
      const currentKey = sequence[stepIdx];
      const dur = currentKey.durationMs * speedFactor;
      const rawT = Math.min(1, (now - stepStart) / dur);

      setPose(interpolatePose(prevPose, currentKey.pose, rawT));
      setCaption(currentKey.caption);
      setPhaseTick((now / 28) % 1000);

      if (rawT >= 1) {
        prevPose = currentKey.pose;
        stepIdx += 1;
        stepStart = now;

        if (stepIdx >= sequence.length) {
          if (loopRef.current) {
            stepIdx = 0;
            prevPose = bundle.glideGuide ? sequence[0].pose : REST_POSE;
          } else {
            setPose(steadyPose);
            setCaption(sequence[Math.min(sequence.length - 1, 1)]?.caption || sequence[0]?.caption || '');
            setIsPlaying(false);
            rafRef.current = null;
            return;
          }
        }
      }

      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
  };

  useEffect(() => {
    runAnimation();
    return () => stopAnim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bundle, playTrigger]);

  // Tọa độ động cho hàm dưới, răng dưới, môi và ngạc mềm
  const j = pose.jawDrop;
  const prot = pose.lipProtrude;
  const closeAmt = pose.lipClose;
  const teethLipAmt = pose.teethLip;

  // Môi trên
  const upperLipTipX = 76 - prot;
  const upperLipBottomY = lerp(118, 123, closeAmt);

  // Răng dưới (gọn sắc nét, di chuyển đồng bộ với hàm dưới j)
  const lowerToothTopY = 132 + j;
  const lowerToothBotY = 146 + j;

  // Môi dưới
  let lowerLipTipX = 78 - prot;
  let lowerLipTopY = 135 + j;
  if (closeAmt > 0.01) {
    lowerLipTopY = lerp(lowerLipTopY, 123, closeAmt);
    lowerLipTipX = lerp(lowerLipTipX, upperLipTipX + 1, closeAmt);
  }
  if (teethLipAmt > 0.01) {
    lowerLipTipX = lerp(lowerLipTipX, 94, teethLipAmt);
    lowerLipTopY = lerp(lowerLipTopY, 126, teethLipAmt);
  }

  // Ngạc mềm (Velum)
  const velumTipX = lerp(221, 200, pose.velumOpen);
  const velumTipY = lerp(95, 121, pose.velumOpen);

  // Lưỡi mảnh & đường viền sáng mặt trên
  const tonguePath = buildSlenderTonguePath(pose.tongue, j);
  const tongueHighlight = buildTongueTopCurve(pose.tongue);
  const ghostStartCurve = bundle.glideGuide
    ? buildTongueTopCurve(bundle.glideGuide.startTongue)
    : null;

  const airDashOffset = -(phaseTick * 1.4);
  const vocalWaveShift = Math.sin(phaseTick * 0.55) * (isPlaying ? 3.5 : 1.5);
  const mouthMidY = (upperLipBottomY + lowerLipTopY) / 2;

  // Góc nhìn chính diện môi
  const frontLipW = 24 + pose.lipSpread * 8 - (prot / 12) * 10;
  const frontLipH =
    closeAmt > 0.7
      ? 1
      : Math.max(2.5, (j / 22) * 16 + (prot / 12) * 3 - teethLipAmt * 6);

  const handleManualPlay = () => {
    if (isPlaying) {
      stopAnim();
      setPose(steadyPose);
      return;
    }
    onPlaySample?.(slowMotion);
    runAnimation();
  };

  return (
    <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
      {/* Header nhỏ + Điều khiển chuyển động */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            Mô phỏng khẩu hình{' '}
            <span className="text-indigo-600 dark:text-indigo-400 font-mono">/{symbol}/</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded-md font-bold ${
              voiced
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
            }`}
          >
            {voiced ? 'Rung cổ' : 'Không rung'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleManualPlay}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
            title="Chạy mô phỏng lưỡi & nghe mẫu"
          >
            {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {isPlaying ? 'Dừng' : 'Chạy mẫu'}
          </button>

          <button
            onClick={() => {
              const next = !isLooping;
              setIsLooping(next);
              loopRef.current = next;
              if (next && !isPlaying) runAnimation();
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold border cursor-pointer ${
              isLooping
                ? 'bg-indigo-100 dark:bg-indigo-950/70 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Lặp lại chuyển động liên tục để tập theo"
          >
            <Repeat className="w-3 h-3" />
            Lặp
          </button>

          <button
            onClick={() => setSlowMotion((s) => !s)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-bold border cursor-pointer ${
              slowMotion
                ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-400 text-amber-800 dark:text-amber-300'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Chuyển động siêu chậm 0.5x"
          >
            <Gauge className="w-3 h-3" />
            {slowMotion ? '0.5x' : '1x'}
          </button>
        </div>
      </div>

      {/* Thanh tóm tắt 2 nhịp lướt (chỉ hiện với nguyên âm đôi & bán nguyên âm) */}
      {bundle.glideGuide && (
        <div className="flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-amber-900 dark:text-amber-200">
          <span className="px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-900 text-amber-700 dark:text-amber-300 font-bold">
            1. {bundle.glideGuide.step1Short}
          </span>
          <span className="text-amber-500 font-extrabold">→</span>
          <span className="px-1.5 py-0.5 rounded bg-white/90 dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 font-bold">
            2. {bundle.glideGuide.step2Short}
          </span>
          <span className="text-[10px] opacity-75 ml-auto hidden sm:inline">
            (Nét đứt = vị trí đầu)
          </span>
        </div>
      )}

      {/* Sơ đồ giải phẫu SVG độ tương phản cao */}
      <div className="w-full flex justify-center rounded-xl bg-slate-900/95 dark:bg-slate-950 border border-slate-800 p-2 overflow-hidden">
        <svg
          viewBox="0 0 360 245"
          className="w-full max-w-[360px] h-auto select-none"
          role="img"
          aria-label={`Mô hình chuyển động lưỡi và răng của âm ${symbol}`}
        >
          <defs>
            <linearGradient id="ipa-tongue-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#9f1239" />
            </linearGradient>
            <linearGradient id="ipa-palate-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id="ipa-head-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <marker
              id="ipa-air-tip"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
            </marker>
            <marker
              id="ipa-glide-tip"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
            </marker>
          </defs>

          {/* 1. Khối nền đầu mặt cắt */}
          <path
            d={`M 176 12 Q 254 18 266 106 Q 268 170 248 242 L 134 242 L 132 204
                Q 96 ${186 + j * 0.7} 84 ${168 + j * 0.85}
                Q 76 ${152 + j * 0.9} ${lowerLipTipX} ${lowerLipTopY}
                L 96 ${lowerLipTopY} L 96 ${upperLipBottomY}
                L ${upperLipTipX} ${upperLipBottomY}
                Q 76 102 84 96
                L 63 86 Q 58 82 64 76 L 86 58 Q 92 34 118 20 Q 146 10 176 12 Z`}
            fill="url(#ipa-head-grad)"
            stroke="#64748b"
            strokeWidth="1.6"
          />

          {/* 2. Khoang rỗng miệng + mũi + họng màu tối sâu */}
          <path
            d={`M 90 78 Q 112 48 164 46 Q 214 48 224 88 L 224 242 L 154 242
                L 150 ${192 + j * 0.42} Q 112 ${180 + j * 0.5} 98 ${156 + j}
                L 94 112 Q 108 100 144 86 Q 178 78 202 84 Q 186 72 138 72 Q 104 72 90 84 Z`}
            fill="#070d1a"
          />

          {/* 3. Khoang mũi */}
          <path
            d="M 92 78 Q 114 48 164 46 Q 210 48 220 82 Q 198 70 144 70 Q 108 70 92 82 Z"
            fill={pose.velumOpen > 0.3 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(15, 23, 42, 0.65)'}
            stroke={pose.velumOpen > 0.3 ? '#38bdf8' : '#334155'}
            strokeWidth="1.2"
          />

          {/* 4. Hàm trên: Lợi trên + Vòm miệng cứng */}
          <path
            d="M 84 96 Q 94 84 128 74 Q 162 70 184 78 L 182 88 Q 150 82 122 96 Q 109 102 103 108 L 94 109 Q 88 104 84 96 Z"
            fill="url(#ipa-palate-grad)"
            stroke="#94a3b8"
            strokeWidth="1.2"
          />

          {/* 5. Ngạc mềm / Lưỡi gà động */}
          <path
            d={`M 183 78 Q ${(183 + velumTipX) / 2 + 4} ${(78 + velumTipY) / 2 - 4} ${velumTipX} ${velumTipY}
                Q ${velumTipX - 6} ${velumTipY + 8} ${velumTipX - 10} ${velumTipY + 2}
                Q ${(182 + velumTipX) / 2 - 4} ${(88 + velumTipY) / 2 + 4} 181 88 Z`}
            fill="#fca5a5"
            stroke="#f43f5e"
            strokeWidth="1.2"
          />

          {/* 6. Phần sàn miệng & nướu hàm dưới (tách biệt hẳn khỏi lưỡi để thấy rõ khoảng trống dưới đầu lưỡi) */}
          <path
            d={`M 97 ${lowerToothBotY} L 106 ${lowerToothBotY}
                Q 118 ${(172 + j * 0.45).toFixed(1)} 152 ${(185 + j * 0.35).toFixed(1)}
                L 152 242 L 134 242 L 132 204
                Q 104 ${(182 + j * 0.65).toFixed(1)} 97 ${lowerToothBotY} Z`}
            fill="#1e293b"
            stroke="#475569"
            strokeWidth="1"
          />

          {/* 7. Đường nét đứt mờ đánh dấu vị trí bắt đầu của lưỡi (với nguyên âm đôi) */}
          {ghostStartCurve && (
            <path
              d={ghostStartCurve}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="1.8"
              strokeDasharray="4 3"
              opacity="0.48"
            />
          )}

          {/* 8. LƯỠI MẢNH ĐỘNG (thuôn gọn, uyển chuyển, có viền sáng mặt trên) */}
          <path
            d={tonguePath}
            fill="url(#ipa-tongue-grad)"
            stroke="#fb7185"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d={tongueHighlight}
            fill="none"
            stroke="#ffe4e6"
            strokeWidth="1.7"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* 9. Mũi tên vàng chỉ rõ hướng lướt lưỡi (từ vị trí 1 -> vị trí 2) */}
          {bundle.glideGuide && (
            <g>
              <circle
                cx={bundle.glideGuide.startPt[0]}
                cy={bundle.glideGuide.startPt[1]}
                r="2.8"
                fill="#fbbf24"
                opacity="0.75"
              />
              <path
                d={`M ${bundle.glideGuide.startPt[0]} ${bundle.glideGuide.startPt[1]} Q ${
                  (bundle.glideGuide.startPt[0] + bundle.glideGuide.endPt[0]) / 2
                } ${
                  Math.min(bundle.glideGuide.startPt[1], bundle.glideGuide.endPt[1]) - 8
                } ${bundle.glideGuide.endPt[0]} ${bundle.glideGuide.endPt[1]}`}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2.1"
                strokeDasharray="3 2"
                markerEnd="url(#ipa-glide-tip)"
              />
            </g>
          )}

          {/* 10. Răng cửa trên (trắng sắc nét, gắn vào lợi trên) */}
          <path
            d="M 94 108 L 102 107 L 101 124 Q 98 127 94 124 Z"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="1.2"
          />

          {/* 11. Răng cửa dưới (di chuyển đồng bộ cùng hàm dưới) */}
          <path
            d={`M 98 ${lowerToothTopY} Q 101.5 ${lowerToothTopY - 2} 105 ${lowerToothTopY}
                L 105 ${lowerToothBotY} L 98 ${lowerToothBotY} Z`}
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="1.2"
          />

          {/* 12. Môi trên & Môi dưới */}
          <path
            d={`M 84 96 Q ${upperLipTipX - 3} 108 ${upperLipTipX} ${upperLipBottomY}
                Q ${upperLipTipX + 10} ${upperLipBottomY + 2} 94 ${upperLipBottomY - 4}
                L 94 108 Z`}
            fill="#f43f5e"
            stroke="#fda4af"
            strokeWidth="1.1"
          />
          <path
            d={`M ${lowerLipTipX} ${lowerLipTopY}
                Q ${lowerLipTipX + 10} ${lowerLipTopY - 2} 97 ${lowerLipTopY + 5}
                L 97 ${lowerToothBotY + 2}
                Q 84 ${lowerToothBotY + 4} ${lowerLipTipX} ${lowerLipTopY} Z`}
            fill="#f43f5e"
            stroke="#fda4af"
            strokeWidth="1.1"
          />

          {/* 13. Chấm sáng đánh dấu điểm đặt lưỡi trọng tâm */}
          {pose.focusPoint && (
            <g>
              <circle
                cx={pose.focusPoint[0]}
                cy={pose.focusPoint[1]}
                r={isPlaying ? 7 + Math.sin(phaseTick * 0.25) * 1.8 : 6}
                fill="rgba(250, 204, 21, 0.26)"
              />
              <circle
                cx={pose.focusPoint[0]}
                cy={pose.focusPoint[1]}
                r="2.8"
                fill="#facc15"
                stroke="#ffffff"
                strokeWidth="1"
              />
            </g>
          )}

          {/* 14. Luồng hơi chuyển động */}
          {pose.airIntensity > 0.1 &&
            (pose.velumOpen > 0.4 ? (
              <path
                d="M 212 186 Q 214 134 210 92 Q 198 58 148 58 Q 106 58 76 88 L 44 96"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.2"
                strokeDasharray="6 5"
                strokeDashoffset={airDashOffset}
                markerEnd="url(#ipa-air-tip)"
                opacity={pose.airIntensity}
              />
            ) : (
              <path
                d={`M 212 186 Q 210 132 174 114 Q 134 106 86 ${mouthMidY.toFixed(1)} L 36 ${mouthMidY.toFixed(1)}`}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={airflow === 'fricative' ? 2.2 : 1.9}
                strokeDasharray={airflow === 'fricative' ? '4 4' : '8 5'}
                strokeDashoffset={airDashOffset}
                markerEnd="url(#ipa-air-tip)"
                opacity={pose.airIntensity * 0.9}
              />
            ))}

          {/* 15. Tia bật hơi cho âm bật */}
          {pose.burst > 0.15 && (
            <g stroke="#7dd3fc" strokeWidth="2.2" strokeLinecap="round" opacity={pose.burst}>
              <line x1={upperLipTipX - 8} y1={mouthMidY - 8} x2={upperLipTipX - 24} y2={mouthMidY - 18} />
              <line x1={upperLipTipX - 10} y1={mouthMidY} x2={upperLipTipX - 28} y2={mouthMidY} />
              <line x1={upperLipTipX - 8} y1={mouthMidY + 8} x2={upperLipTipX - 24} y2={mouthMidY + 18} />
            </g>
          )}

          {/* 16. Dây thanh quản */}
          <g transform="translate(206, 214)">
            {voiced ? (
              <>
                <path
                  d={`M -12 0 Q -6 ${-5 - vocalWaveShift} 0 0 T 12 0 T 24 0`}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d={`M -12 7 Q -6 ${2 + vocalWaveShift} 0 7 T 12 7 T 24 7`}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  opacity="0.8"
                />
              </>
            ) : (
              <line
                x1="-10"
                y1="3"
                x2="20"
                y2="3"
                stroke="#64748b"
                strokeWidth="2"
                strokeDasharray="3 3"
              />
            )}
          </g>

          {/* 17. Ô nhỏ Góc nhìn chính diện môi */}
          <g transform="translate(8, 8)">
            <rect
              x="0"
              y="0"
              width="66"
              height="48"
              rx="10"
              fill="#1e293b"
              stroke="#475569"
              strokeWidth="1.1"
            />
            <text
              x="33"
              y="12"
              textAnchor="middle"
              className="fill-slate-400 text-[8.5px] font-bold"
            >
              Môi chính diện
            </text>
            <ellipse
              cx="33"
              cy="30"
              rx={Math.max(4, frontLipW / 2)}
              ry={Math.max(0.8, frontLipH / 2)}
              fill="#020617"
            />
            {(frontLipH > 3 || teethLipAmt > 0.3) && (
              <rect
                x={33 - Math.min(10, frontLipW / 2 - 2)}
                y={30 - Math.max(2, frontLipH / 2)}
                width={Math.min(20, Math.max(6, frontLipW - 4))}
                height={teethLipAmt > 0.3 ? 4.5 : Math.min(4, frontLipH * 0.45)}
                rx="1.5"
                fill="#f8fafc"
              />
            )}
            <ellipse
              cx="33"
              cy="30"
              rx={Math.max(6, frontLipW / 2 + 2.5)}
              ry={Math.max(2.6, frontLipH / 2 + 2.5)}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="3.2"
            />
          </g>

          {/* 18. Nhãn giải phẫu bên phải */}
          <g className="fill-slate-300 text-[10px] font-semibold">
            <text x="274" y="60">
              Khoang mũi
            </text>
            <line x1="214" y1="60" x2="270" y2="57" stroke="#475569" strokeWidth="1" />

            <text x="274" y="88">
              Vòm miệng
            </text>
            <line x1="184" y1="84" x2="270" y2="85" stroke="#475569" strokeWidth="1" />

            <text x="274" y="114">
              Lợi & Răng
            </text>
            <line
              x1="108"
              y1="108"
              x2="270"
              y2="111"
              stroke="#475569"
              strokeWidth="1"
              strokeDasharray="2 2"
            />

            <text x="274" y="148" className="fill-rose-300 font-bold">
              Lưỡi
            </text>
            <line x1="194" y1="146" x2="270" y2="145" stroke="#fb7185" strokeWidth="1" />

            <text
              x="274"
              y="220"
              className={voiced ? 'fill-emerald-400 font-bold' : 'fill-slate-400'}
            >
              {voiced ? 'Dây thanh (Rung)' : 'Dây thanh (Tắt)'}
            </text>
            <line x1="232" y1="217" x2="270" y2="217" stroke="#475569" strokeWidth="1" />

            {glideHint && (
              <text x="10" y="232" className="fill-amber-400 font-bold">
                Lướt: {glideHint}
              </text>
            )}
          </g>
        </svg>
      </div>

      {/* Dòng mô tả nhịp chuyển động đang chạy */}
      <div className="px-3 py-2 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-900/50 text-xs font-semibold text-indigo-800 dark:text-indigo-200 flex items-center justify-between gap-2">
        <span>{caption}</span>
        {isPlaying && (
          <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 animate-ping shrink-0" />
        )}
      </div>

      {/* 3 thẻ tóm tắt khẩu hình nhanh */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
        <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 block text-[10px]">Môi</span>
          <strong className="text-slate-700 dark:text-slate-200">{LIP_LABEL[lipShape]}</strong>
        </div>
        <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 block text-[10px]">Lưỡi</span>
          <strong className="text-slate-700 dark:text-slate-200">
            {TONGUE_PRESETS[tonguePose].label}
          </strong>
        </div>
        <div className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <span className="text-slate-400 block text-[10px]">Luồng hơi</span>
          <strong className="text-slate-700 dark:text-slate-200">{AIRFLOW_LABEL[airflow]}</strong>
        </div>
      </div>
    </div>
  );
}
