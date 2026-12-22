import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Square,
  Play,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Send,
  Headphones,
  Users,
  Radio,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  TOEIC_PART2_SAMPLE,
  TOEIC_PART34_SAMPLE,
} from '../../data/toeicListeningData';
import type {
  ToeicDialogueLine,
  ToeicMode,
  ToeicPart2Item,
  ToeicSavedState,
} from '../../data/toeicTypes';
import {
  generatePart2BatchWithAi,
  generatePart34SetWithAi,
} from '../../utils/toeicListeningAi';
import { getLastGeminiError } from '../../utils/geminiClient';
import {
  createNaturalUtterance,
  formatVoiceLabel,
  getRankedEnglishVoices,
  isLowQualityDesktopOnly,
  loadVoicePref,
  previewVoice,
  resolveSpeakerVoice,
  saveVoicePref,
  subscribeVoices,
  type VoicePreference,
} from '../../utils/toeicVoice';
import { ToeicTimer } from './ToeicTimer';

interface ToeicListeningProps {
  toeicState: ToeicSavedState;
  setToeicState: React.Dispatch<React.SetStateAction<ToeicSavedState>>;
}

type ListeningPart = 'part2' | 'part3' | 'part4';

const LETTERS_3 = ['A', 'B', 'C'] as const;
const LETTERS_4 = ['A', 'B', 'C', 'D'] as const;
const SPEEDS = [0.85, 0.95, 1.0, 1.1] as const;

const PART2_TOPICS = [
  'Hỗn hợp chuẩn ETS (Wh / Yes-No / Gián tiếp)',
  'Câu hỏi Wh- (Who / When / Where / Why)',
  'Câu trả lời gián tiếp & Bẫy từ đồng âm',
  'Câu hỏi đuôi & Câu hỏi phủ định',
];

const PART34_TOPICS = [
  'Văn phòng, Cuộc họp & Dự án',
  'Đặt phòng khách sạn, Chuyến bay & Công tác',
  'Mua sắm, Giao hàng & Chăm sóc khách hàng',
  'Thông báo nội bộ, Sự kiện & Tin nhắn thoại',
];

export function ToeicListening({ toeicState, setToeicState }: ToeicListeningProps) {
  const { data, addMistake, recordExerciseDone, showToast } = useApp();

  const [activePart, setActivePart] = useState<ListeningPart>('part2');
  const [mode, setMode] = useState<ToeicMode>('practice');
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(0.95);

  // Voice settings state
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getRankedEnglishVoices());
  const [voicePref, setVoicePref] = useState<VoicePreference>(() => loadVoicePref());
  const [showVoicePanel, setShowVoicePanel] = useState(false);

  // Audio state
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [activeLineIdx, setActiveLineIdx] = useState<number>(-1);
  const playSessionRef = useRef<number>(0);
  const pauseTimerRef = useRef<number | null>(null);

  // Part 2 states
  const [p2Topic, setP2Topic] = useState(PART2_TOPICS[0]);
  const [p2Loading, setP2Loading] = useState(false);
  const [revealedScripts, setRevealedScripts] = useState<Record<string, boolean>>({});

  // Part 3 & 4 states
  const [p34Topic, setP34Topic] = useState(PART34_TOPICS[0]);
  const [p34Loading, setP34Loading] = useState(false);
  const [p3Index, setP3Index] = useState(0);
  const [p4Index, setP4Index] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);

  const allPart2 = [...TOEIC_PART2_SAMPLE, ...toeicState.part2AiItems];
  const allPart34 = [...TOEIC_PART34_SAMPLE, ...toeicState.part34AiSets];
  const allPart3 = allPart34.filter((s) => s.part === 3);
  const allPart4 = allPart34.filter((s) => s.part === 4);

  const currentSet =
    activePart === 'part3'
      ? allPart3[Math.min(p3Index, Math.max(0, allPart3.length - 1))]
      : allPart4[Math.min(p4Index, Math.max(0, allPart4.length - 1))];

  useEffect(() => {
    const syncVoices = () => setVoices(getRankedEnglishVoices());
    syncVoices();
    const unsubscribe = subscribeVoices(syncVoices);
    return () => {
      unsubscribe();
      playSessionRef.current += 1;
      if (pauseTimerRef.current !== null) window.clearTimeout(pauseTimerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const updateVoicePref = (patch: Partial<VoicePreference>) => {
    setVoicePref((prev) => {
      const next = { ...prev, ...patch };
      saveVoicePref(next);
      return next;
    });
  };

  const stopAudio = () => {
    playSessionRef.current += 1;
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlayingId(null);
    setActiveLineIdx(-1);
  };

  const speakSequence = (
    id: string,
    segments: { text: string; speaker: 'Man' | 'Woman' | 'Speaker'; pauseMs?: number }[]
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Trình duyệt của bạn không hỗ trợ đọc giọng nói (Web Speech API).', 'error');
      return;
    }

    if (playingId === id) {
      stopAudio();
      return;
    }

    stopAudio();
    const sessionId = playSessionRef.current;
    setPlayingId(id);

    const runStep = (idx: number) => {
      if (playSessionRef.current !== sessionId) return;
      if (idx >= segments.length) {
        setPlayingId(null);
        setActiveLineIdx(-1);
        return;
      }

      setActiveLineIdx(idx);
      const seg = segments[idx];
      const utter = createNaturalUtterance(seg.text, seg.speaker, playbackRate, voicePref);

      utter.onend = () => {
        if (playSessionRef.current !== sessionId) return;
        const delay = seg.pauseMs ?? 380;
        pauseTimerRef.current = window.setTimeout(() => runStep(idx + 1), delay);
      };
      utter.onerror = () => {
        if (playSessionRef.current !== sessionId) return;
        setPlayingId(null);
        setActiveLineIdx(-1);
      };

      window.speechSynthesis.speak(utter);
    };

    runStep(0);
  };

  const handlePlayPart2 = (item: ToeicPart2Item) => {
    speakSequence(item.id, [
      { text: item.promptAudioText, speaker: 'Woman', pauseMs: 800 },
      { text: `A. ${item.options[0]}`, speaker: 'Man', pauseMs: 650 },
      { text: `B. ${item.options[1]}`, speaker: 'Man', pauseMs: 650 },
      { text: `C. ${item.options[2]}`, speaker: 'Man', pauseMs: 200 },
    ]);
  };

  const handlePlayDialogue = (setId: string, lines: ToeicDialogueLine[]) => {
    speakSequence(
      setId,
      lines.map((l) => ({ text: l.text, speaker: l.speaker, pauseMs: 380 }))
    );
  };

  const handlePlaySingleLine = (line: ToeicDialogueLine, key: string) => {
    speakSequence(key, [{ text: line.text, speaker: line.speaker, pauseMs: 100 }]);
  };

  const currentPartLabel =
    activePart === 'part2' ? 'Part 2' : activePart === 'part3' ? 'Part 3' : 'Part 4';

  const recordAnswerStats = (
    questionId: string,
    selectedIdx: number,
    correctIdx: number,
    mistakePayload: {
      question: string;
      userAnswer: string;
      correctAnswer: string;
      explanation: string;
    }
  ) => {
    const alreadyAnswered = toeicState.answers[questionId] !== undefined;
    const isCorrect = selectedIdx === correctIdx;

    setToeicState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: selectedIdx },
      completedCount: alreadyAnswered ? prev.completedCount : prev.completedCount + 1,
      correctCount: alreadyAnswered
        ? prev.correctCount
        : prev.correctCount + (isCorrect ? 1 : 0),
    }));

    if (mode === 'practice' && !alreadyAnswered) {
      recordExerciseDone(1);
      if (!isCorrect) {
        addMistake({
          source: 'toeic',
          category: `TOEIC Listening ${currentPartLabel}`,
          ...mistakePayload,
        } as unknown as Parameters<typeof addMistake>[0]);
      }
    }
  };

  const handleExamSubmit = () => {
    stopAudio();
    setExamSubmitted(true);
    if (activePart === 'part2') {
      let correct = 0;
      let answered = 0;
      allPart2.forEach((item) => {
        const picked = toeicState.answers[item.id];
        if (picked !== undefined) {
          answered++;
          if (picked === item.correctIndex) {
            correct++;
          } else {
            addMistake({
              source: 'toeic',
              category: 'TOEIC Listening Part 2',
              question: item.promptAudioText,
              userAnswer: item.options[picked],
              correctAnswer: item.options[item.correctIndex],
              explanation: item.explanation,
            } as unknown as Parameters<typeof addMistake>[0]);
          }
        }
      });
      if (answered > 0) recordExerciseDone(answered);
      showToast(`Đã nộp Part 2: Đúng ${correct}/${answered} câu đã chọn.`, 'success');
    } else if (currentSet) {
      let correct = 0;
      let answered = 0;
      currentSet.questions.forEach((q) => {
        const picked = toeicState.answers[q.id];
        if (picked !== undefined) {
          answered++;
          if (picked === q.correctIndex) {
            correct++;
          } else {
            addMistake({
              source: 'toeic',
              category: `TOEIC Listening Part ${currentSet.part}`,
              question: q.question,
              userAnswer: q.options[picked],
              correctAnswer: q.options[q.correctIndex],
              explanation: q.explanation,
            } as unknown as Parameters<typeof addMistake>[0]);
          }
        }
      });
      if (answered > 0) recordExerciseDone(answered);
      showToast(
        `Đã nộp Part ${currentSet.part}: Đúng ${correct}/${currentSet.questions.length} câu.`,
        'success'
      );
    }
  };

  const handleResetCurrent = () => {
    stopAudio();
    const idsToClear =
      activePart === 'part2'
        ? allPart2.map((q) => q.id)
        : currentSet?.questions.map((q) => q.id) || [];

    setToeicState((prev) => {
      const nextAnswers = { ...prev.answers };
      idsToClear.forEach((id) => delete nextAnswers[id]);
      return { ...prev, answers: nextAnswers };
    });
    setExamSubmitted(false);
    setRevealedScripts({});
    setShowTranscript(false);
    setShowTranslation(false);
  };

  const handleGeneratePart2 = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setP2Loading(true);
    try {
      const newItems = await generatePart2BatchWithAi(apiKey, p2Topic);
      setToeicState((prev) => ({
        ...prev,
        part2AiItems: [...prev.part2AiItems, ...newItems],
      }));
      showToast(`Đã tạo ${newItems.length} câu nghe Part 2 mới!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể sinh câu Part 2 lúc này.', 'error');
    } finally {
      setP2Loading(false);
    }
  };

  const handleGeneratePart34 = async (part: 3 | 4) => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setP34Loading(true);
    try {
      const newSet = await generatePart34SetWithAi(apiKey, part, p34Topic);
      setToeicState((prev) => ({
        ...prev,
        part34AiSets: [...prev.part34AiSets, newSet],
      }));
      if (part === 3) setP3Index(allPart3.length);
      else setP4Index(allPart4.length);
      setShowTranscript(false);
      setShowTranslation(false);
      showToast(`Đã tạo 1 bài nghe Part ${part} mới!`, 'success');
    } catch {
      showToast(getLastGeminiError() || `Không thể sinh bài Part ${part} lúc này.`, 'error');
    } finally {
      setP34Loading(false);
    }
  };

  const revealAnswer = (qId: string) => {
    const picked = toeicState.answers[qId];
    if (mode === 'practice') return picked !== undefined;
    return examSubmitted;
  };

  const activeWoman = resolveSpeakerVoice('Woman', voices, voicePref).voice;
  const activeMan = resolveSpeakerVoice('Man', voices, voicePref).voice;
  const desktopOnlyWarning = isLowQualityDesktopOnly(voices);

  return (
    <div className="space-y-5">
      {/* Thanh điều khiển Part 2 / 3 / 4 + Tốc độ + Giọng đọc + Chế độ */}
      <div className="space-y-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'part2', label: `Part 2: Hỏi–Đáp (${allPart2.length})`, icon: Headphones },
                { id: 'part3', label: `Part 3: Hội thoại (${allPart3.length})`, icon: Users },
                { id: 'part4', label: `Part 4: Bài nói (${allPart4.length})`, icon: Radio },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    stopAudio();
                    setActivePart(tab.id);
                    setExamSubmitted(false);
                    setShowTranscript(false);
                    setShowTranslation(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activePart === tab.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Tốc độ đọc */}
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg text-xs font-semibold">
              <span className="text-[11px] text-slate-500 mr-0.5">Tốc độ:</span>
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  onClick={() => setPlaybackRate(spd)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                    playbackRate === spd
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {/* Nút mở bảng chọn giọng đọc */}
            <button
              onClick={() => setShowVoicePanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                showVoicePanel
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Chọn giọng đọc AI mượt nhất"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Giọng đọc
            </button>

            {/* Chế độ Luyện tập / Thi thử */}
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs font-semibold">
              <button
                onClick={() => {
                  setMode('practice');
                  setExamSubmitted(false);
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  mode === 'practice'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Luyện tập
              </button>
              <button
                onClick={() => {
                  setMode('exam');
                  setExamSubmitted(false);
                }}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  mode === 'exam'
                    ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs'
                    : 'text-slate-500'
                }`}
              >
                Thi thử
              </button>
            </div>

            {mode === 'exam' && (
              <ToeicTimer
                durationSeconds={activePart === 'part2' ? allPart2.length * 25 : 150}
                onFinish={handleExamSubmit}
              />
            )}

            <button
              onClick={handleResetCurrent}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
          </div>
        </div>

        {/* Bảng tinh chỉnh giọng đọc */}
        {showVoicePanel && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                Chọn giọng đọc trên máy (các giọng có dấu ★ thường mượt hơn)
              </span>
              <button
                onClick={() =>
                  updateVoicePref({ femaleVoiceUri: '', maleVoiceUri: '', narratorVoiceUri: '' })
                }
                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Tự chọn giọng mượt nhất
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(
                [
                  { key: 'femaleVoiceUri', label: 'Giọng Nữ (Woman / Q Part 2)', speaker: 'Woman' },
                  { key: 'maleVoiceUri', label: 'Giọng Nam (Man / A-B-C)', speaker: 'Man' },
                  { key: 'narratorVoiceUri', label: 'Giọng Bài nói (Part 4 / Speaking)', speaker: 'Speaker' },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {item.label}
                    </span>
                    <button
                      onClick={() => {
                        stopAudio();
                        previewVoice(item.speaker, playbackRate, voicePref);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" /> Thử
                    </button>
                  </div>
                  <select
                    value={voicePref[item.key]}
                    onChange={(e) => updateVoicePref({ [item.key]: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                  >
                    <option value="">Tự động tối ưu</option>
                    {voices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {formatVoiceLabel(v)}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Đang dùng tự động/hiện tại: Nữ <strong>{activeWoman?.name || 'Mặc định'}</strong> • Nam{' '}
              <strong>{activeMan?.name || 'Mặc định'}</strong>.{' '}
              {desktopOnlyWarning ? (
                <span className="text-amber-600 dark:text-amber-400 font-semibold">
                  Trình duyệt này hiện chỉ thấy giọng Windows Desktop cũ (dễ bị cứng). Bạn mở
                  localhost:5173 bằng Microsoft Edge sẽ có thêm loạt giọng Online (Natural) rất mượt và miễn phí.
                </span>
              ) : (
                <span>
                  Mẹo: nếu muốn chất lượng gần giống băng ETS phòng thi nhất, mở web bằng Microsoft Edge và chọn các giọng có chữ "Online (Natural)" (như Aria, Jenny, Andrew, Guy).
                </span>
              )}
            </p>
          </div>
        )}
      </div>

      {/* ================= PART 2: QUESTION–RESPONSE ================= */}
      {activePart === 'part2' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Trọng tâm AI:
              </span>
              <select
                value={p2Topic}
                onChange={(e) => setP2Topic(e.target.value)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {PART2_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleGeneratePart2}
              disabled={p2Loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
            >
              {p2Loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {p2Loading ? 'Đang tạo 5 câu...' : '+ 5 câu Part 2 (AI)'}
            </button>
          </div>

          <div className="space-y-3.5">
            {allPart2.map((item, idx) => {
              const picked = toeicState.answers[item.id];
              const isRevealed = revealAnswer(item.id);
              const isCorrect = picked === item.correctIndex;
              const isPlaying = playingId === item.id;
              const showScriptNow = isRevealed || Boolean(revealedScripts[item.id]);

              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-extrabold bg-slate-100 dark:bg-slate-800">
                        Câu {idx + 7}
                      </span>

                      <button
                        onClick={() => handlePlayPart2(item)}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          isPlaying
                            ? 'bg-rose-600 text-white'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            Đang đọc{' '}
                            {activeLineIdx === 0
                              ? 'Câu hỏi...'
                              : activeLineIdx > 0
                              ? `Đáp án (${LETTERS_3[activeLineIdx - 1]})...`
                              : '...'}
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            Nghe câu hỏi + (A)(B)(C)
                          </>
                        )}
                      </button>

                      {item.isAi && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          AI
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {!isRevealed && (
                        <button
                          onClick={() =>
                            setRevealedScripts((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                        >
                          {showScriptNow ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" /> Ẩn chữ
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" /> Xem gợi ý chữ
                            </>
                          )}
                        </button>
                      )}

                      {isRevealed && picked !== undefined && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${
                            isCorrect ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Chính xác
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" /> Đáp án: ({LETTERS_3[item.correctIndex]})
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {showScriptNow ? (
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                      Q: {item.promptAudioText}
                    </p>
                  ) : (
                    <p className="text-xs italic text-slate-500 dark:text-slate-400">
                      (Bấm nút nghe phía trên và chọn đáp án đúng — đề thi thật không in chữ câu hỏi và đáp án)
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {item.options.map((opt, optIdx) => {
                      const isPicked = picked === optIdx;
                      const isRightOpt = optIdx === item.correctIndex;

                      let style =
                        'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-950/40';
                      if (isRevealed) {
                        if (isRightOpt) {
                          style =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                        } else if (isPicked && !isRightOpt) {
                          style =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                        }
                      } else if (isPicked) {
                        style =
                          'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          onClick={() => {
                            if (mode === 'exam' && examSubmitted) return;
                            recordAnswerStats(item.id, optIdx, item.correctIndex, {
                              question: item.promptAudioText,
                              userAnswer: opt,
                              correctAnswer: item.options[item.correctIndex],
                              explanation: item.explanation,
                            });
                          }}
                          className={`flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all cursor-pointer ${style}`}
                        >
                          <span className="w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-current/20 flex items-center justify-center text-xs font-extrabold shrink-0">
                            {LETTERS_3[optIdx]}
                          </span>
                          <span className="pt-0.5">
                            {showScriptNow ? opt : `Đáp án (${LETTERS_3[optIdx]})`}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {isRevealed && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2 text-xs leading-relaxed">
                      <p className="whitespace-pre-line text-slate-600 dark:text-slate-300">
                        {item.translationVi}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          Giải thích & Mẹo tránh bẫy:
                        </strong>{' '}
                        {item.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {mode === 'exam' && !examSubmitted && (
            <div className="flex justify-end">
              <button
                onClick={handleExamSubmit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Nộp bài & Chấm điểm Part 2
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================= PART 3 & PART 4: CONVERSATIONS & TALKS ================= */}
      {(activePart === 'part3' || activePart === 'part4') && currentSet && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {(activePart === 'part3' ? allPart3 : allPart4).map((s, idx) => {
                const isSelected = (activePart === 'part3' ? p3Index : p4Index) === idx;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      stopAudio();
                      if (activePart === 'part3') setP3Index(idx);
                      else setP4Index(idx);
                      setExamSubmitted(false);
                      setShowTranscript(false);
                      setShowTranslation(false);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Bài {idx + 1} {s.isAi ? '(AI)' : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={p34Topic}
                onChange={(e) => setP34Topic(e.target.value)}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {PART34_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <button
                onClick={() => handleGeneratePart34(activePart === 'part3' ? 3 : 4)}
                disabled={p34Loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {p34Loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {p34Loading
                  ? 'Đang tạo bài...'
                  : `+ 1 bài ${activePart === 'part3' ? 'Part 3' : 'Part 4'} (AI)`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 lg:sticky lg:top-4">
              <div className="space-y-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {activePart === 'part3' ? 'Part 3 • Conversation' : 'Part 4 • Short Talk'}
                </span>
                <h3 className="text-base font-bold">{currentSet.topic}</h3>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-3">
                <button
                  onClick={() => handlePlayDialogue(currentSet.id, currentSet.transcript)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    playingId === currentSet.id
                      ? 'bg-rose-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {playingId === currentSet.id ? (
                    <>
                      <Square className="w-4 h-4 fill-current" />
                      Dừng phát (Lượt {activeLineIdx + 1}/{currentSet.transcript.length})
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Phát toàn bộ đoạn nghe ({playbackRate}x)
                    </>
                  )}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    onClick={() => setShowTranscript((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {showTranscript ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Ẩn Transcript
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Hiện Transcript
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setShowTranslation((v) => !v)}
                    className="text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                  >
                    {showTranslation ? 'Ẩn dịch tiếng Việt' : 'Xem dịch tiếng Việt'}
                  </button>
                </div>
              </div>

              {showTranscript && (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {currentSet.transcript.map((line, lIdx) => {
                    const isCurrentLine = playingId === currentSet.id && activeLineIdx === lIdx;
                    return (
                      <button
                        key={lIdx}
                        onClick={() =>
                          handlePlaySingleLine(line, `${currentSet.id}-line-${lIdx}`)
                        }
                        className={`w-full text-left p-2.5 rounded-xl border text-xs leading-relaxed transition-all cursor-pointer ${
                          isCurrentLine
                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400'
                            : 'bg-slate-50/70 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                        }`}
                        title="Bấm để nghe lại riêng câu này"
                      >
                        <span
                          className={`font-extrabold mr-1.5 ${
                            line.speaker === 'Woman'
                              ? 'text-pink-600 dark:text-pink-400'
                              : line.speaker === 'Man'
                              ? 'text-sky-600 dark:text-sky-400'
                              : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {line.speaker}:
                        </span>
                        <span className="text-slate-700 dark:text-slate-200">{line.text}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {showTranslation && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs leading-6 whitespace-pre-line text-slate-600 dark:text-slate-300">
                  {currentSet.translationVi}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 space-y-3.5">
              {currentSet.questions.map((q, qIdx) => {
                const picked = toeicState.answers[q.id];
                const isRevealed = revealAnswer(q.id);
                const isCorrect = picked === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                        <span className="text-indigo-600 dark:text-indigo-400 mr-1.5">
                          Q{qIdx + 1}.
                        </span>
                        {q.question}
                      </p>
                      {isRevealed && picked !== undefined && (
                        <span
                          className={`text-xs font-bold shrink-0 ${
                            isCorrect ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {isCorrect ? 'Đúng' : `Đáp án ${LETTERS_4[q.correctIndex]}`}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = picked === optIdx;
                        const isRightOpt = optIdx === q.correctIndex;

                        let style =
                          'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/40 dark:bg-slate-950/40';
                        if (isRevealed) {
                          if (isRightOpt) {
                            style =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                          } else if (isPicked && !isRightOpt) {
                            style =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                          }
                        } else if (isPicked) {
                          style =
                            'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200';
                        }

                        return (
                          <button
                            key={optIdx}
                            onClick={() => {
                              if (mode === 'exam' && examSubmitted) return;
                              recordAnswerStats(q.id, optIdx, q.correctIndex, {
                                question: q.question,
                                userAnswer: opt,
                                correctAnswer: q.options[q.correctIndex],
                                explanation: q.explanation,
                              });
                            }}
                            className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all cursor-pointer ${style}`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-current/20 flex items-center justify-center text-[11px] font-extrabold shrink-0 mt-0.5">
                              {LETTERS_4[optIdx]}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isRevealed && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          Giải thích:
                        </strong>{' '}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}

              {mode === 'exam' && !examSubmitted && (
                <button
                  onClick={handleExamSubmit}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Nộp bài & Chấm điểm bài nghe này
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
