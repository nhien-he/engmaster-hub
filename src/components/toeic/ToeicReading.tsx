import { useState, type ReactNode } from 'react';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  BookOpen,
  RotateCcw,
  BookmarkPlus,
  Loader2,
  FileText,
  Send,
  Search,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  TOEIC_PART5_SAMPLE,
  TOEIC_PART6_SAMPLE,
  TOEIC_PART7_SAMPLE,
} from '../../data/toeicData';
import type {
  ToeicKeyVocab,
  ToeicMode,
  ToeicSavedState,
} from '../../data/toeicTypes';
import {
  generatePart5BatchWithAi,
  generatePart6PassageWithAi,
  generatePart7PassageWithAi,
} from '../../utils/toeicAi';
import { getLastGeminiError } from '../../utils/geminiClient';
import { ToeicTimer } from './ToeicTimer';

interface ToeicReadingProps {
  toeicState: ToeicSavedState;
  setToeicState: React.Dispatch<React.SetStateAction<ToeicSavedState>>;
}

type ReadingPart = 'part5' | 'part6' | 'part7';

const LETTERS = ['A', 'B', 'C', 'D'] as const;

const PART5_TOPICS = [
  'Hỗn hợp chuẩn đề thi ETS',
  'Từ loại (Word Forms: N / V / Adj / Adv)',
  'Chia thì & Thể bị động',
  'Liên từ & Giới từ (Although / Despite / Because)',
  'Từ vựng công sở & Collocations',
];

const PART6_DOCTYPES = ['Email', 'Memo', 'Notice', 'Article'];

const PART7_TOPICS = [
  'Thông báo nội bộ & Hội thảo',
  'Đơn hàng, Hóa đơn & Khiếu nại giao hàng',
  'Tuyển dụng & Phỏng vấn nhân sự',
  'Lịch trình công tác & Đặt phòng khách sạn',
];

function renderHighlightedText(text: string, quote: string | null): ReactNode {
  if (!quote || !quote.trim()) return text;
  const cleanQuote = quote.trim();
  const idx = text.toLowerCase().indexOf(cleanQuote.toLowerCase());
  if (idx === -1) return text;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + cleanQuote.length);
  const after = text.slice(idx + cleanQuote.length);

  return (
    <>
      {before}
      <mark className="px-1 py-0.5 rounded bg-amber-200 dark:bg-amber-500/40 text-slate-900 dark:text-amber-50 font-semibold">
        {match}
      </mark>
      {after}
    </>
  );
}

export function ToeicReading({ toeicState, setToeicState }: ToeicReadingProps) {
  const { data, addVocab, addMistake, recordExerciseDone, showToast } = useApp();

  const [activePart, setActivePart] = useState<ReadingPart>('part5');
  const [mode, setMode] = useState<ToeicMode>('practice');
  const [examSubmitted, setExamSubmitted] = useState(false);

  // Part 5 states
  const [p5Topic, setP5Topic] = useState(PART5_TOPICS[0]);
  const [p5Loading, setP5Loading] = useState(false);

  // Part 6 states
  const [p6DocType, setP6DocType] = useState(PART6_DOCTYPES[0]);
  const [p6Index, setP6Index] = useState(0);
  const [p6Loading, setP6Loading] = useState(false);
  const [showP6Translation, setShowP6Translation] = useState(false);

  // Part 7 states
  const [p7Index, setP7Index] = useState(0);
  const [p7DocTab, setP7DocTab] = useState<number>(0);
  const [p7PassageType, setP7PassageType] = useState<'single' | 'double'>('single');
  const [p7Topic, setP7Topic] = useState(PART7_TOPICS[0]);
  const [p7Loading, setP7Loading] = useState(false);
  const [showP7Translation, setShowP7Translation] = useState(false);
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);

  const allPart5 = [...TOEIC_PART5_SAMPLE, ...toeicState.part5AiItems];
  const allPart6 = [...TOEIC_PART6_SAMPLE, ...toeicState.part6AiPassages];
  const allPart7 = [...TOEIC_PART7_SAMPLE, ...toeicState.part7AiPassages];

  const currentPassage6 = allPart6[Math.min(p6Index, allPart6.length - 1)];
  const currentPassage7 = allPart7[Math.min(p7Index, allPart7.length - 1)];

  const currentPartLabel =
    activePart === 'part5' ? 'Part 5' : activePart === 'part6' ? 'Part 6' : 'Part 7';

  const handleSaveVocab = (v: ToeicKeyVocab, exampleEn = '', exampleVi = '') => {
    addVocab({
      word: v.word,
      ipa: '',
      partOfSpeech: v.partOfSpeech || 'noun',
      meaningVi: v.meaningVi,
      exampleEn: exampleEn || `TOEIC Reading: ${v.word}`,
      exampleVi: exampleVi || v.meaningVi,
      tags: ['TOEIC', currentPartLabel],
      sourceContext: `TOEIC ${currentPartLabel}`,
    });
  };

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
          category: `TOEIC ${currentPartLabel}`,
          ...mistakePayload,
        } as unknown as Parameters<typeof addMistake>[0]);
      }
    }
  };

  const handleExamSubmit = () => {
    setExamSubmitted(true);
    if (activePart === 'part5') {
      let correct = 0;
      let answered = 0;
      allPart5.forEach((q) => {
        const picked = toeicState.answers[q.id];
        if (picked !== undefined) {
          answered++;
          if (picked === q.correctIndex) {
            correct++;
          } else {
            addMistake({
              source: 'toeic',
              category: 'TOEIC Part 5',
              question: q.question,
              userAnswer: q.options[picked],
              correctAnswer: q.options[q.correctIndex],
              explanation: q.explanation,
            } as unknown as Parameters<typeof addMistake>[0]);
          }
        }
      });
      if (answered > 0) recordExerciseDone(answered);
      showToast(`Đã nộp Part 5: Đúng ${correct}/${answered} câu đã chọn.`, 'success');
    } else if (activePart === 'part6' && currentPassage6) {
      let correct = 0;
      let answered = 0;
      currentPassage6.questions.forEach((q) => {
        const picked = toeicState.answers[q.id];
        if (picked !== undefined) {
          answered++;
          if (picked === q.correctIndex) {
            correct++;
          } else {
            addMistake({
              source: 'toeic',
              category: 'TOEIC Part 6',
              question: `${currentPassage6.title} — Chỗ trống [${q.blankNumber}]`,
              userAnswer: q.options[picked],
              correctAnswer: q.options[q.correctIndex],
              explanation: q.explanation,
            } as unknown as Parameters<typeof addMistake>[0]);
          }
        }
      });
      if (answered > 0) recordExerciseDone(answered);
      showToast(`Đã nộp Part 6: Đúng ${correct}/${currentPassage6.questions.length} câu.`, 'success');
    } else if (activePart === 'part7' && currentPassage7) {
      let correct = 0;
      let answered = 0;
      currentPassage7.questions.forEach((q) => {
        const picked = toeicState.answers[q.id];
        if (picked !== undefined) {
          answered++;
          if (picked === q.correctIndex) {
            correct++;
          } else {
            addMistake({
              source: 'toeic',
              category: 'TOEIC Part 7',
              question: q.question,
              userAnswer: q.options[picked],
              correctAnswer: q.options[q.correctIndex],
              explanation: q.explanation,
            } as unknown as Parameters<typeof addMistake>[0]);
          }
        }
      });
      if (answered > 0) recordExerciseDone(answered);
      showToast(`Đã nộp Part 7: Đúng ${correct}/${currentPassage7.questions.length} câu.`, 'success');
    }
  };

  const handleResetCurrent = () => {
    const idsToClear =
      activePart === 'part5'
        ? allPart5.map((q) => q.id)
        : activePart === 'part6'
        ? currentPassage6?.questions.map((q) => q.id) || []
        : currentPassage7?.questions.map((q) => q.id) || [];

    setToeicState((prev) => {
      const nextAnswers = { ...prev.answers };
      idsToClear.forEach((id) => delete nextAnswers[id]);
      return { ...prev, answers: nextAnswers };
    });
    setExamSubmitted(false);
    setShowP6Translation(false);
    setShowP7Translation(false);
    setActiveEvidence(null);
  };

  const handleGeneratePart5 = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setP5Loading(true);
    try {
      const newItems = await generatePart5BatchWithAi(apiKey, p5Topic);
      setToeicState((prev) => ({
        ...prev,
        part5AiItems: [...prev.part5AiItems, ...newItems],
      }));
      showToast(`Đã thêm ${newItems.length} câu Part 5 mới và tự lưu!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể sinh câu Part 5 lúc này.', 'error');
    } finally {
      setP5Loading(false);
    }
  };

  const handleGeneratePart6 = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setP6Loading(true);
    try {
      const newPassage = await generatePart6PassageWithAi(apiKey, p6DocType);
      setToeicState((prev) => ({
        ...prev,
        part6AiPassages: [...prev.part6AiPassages, newPassage],
      }));
      setP6Index(allPart6.length);
      setShowP6Translation(false);
      showToast(`Đã tạo 1 đoạn Part 6 (${newPassage.docType}) mới!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể sinh đoạn Part 6 lúc này.', 'error');
    } finally {
      setP6Loading(false);
    }
  };

  const handleGeneratePart7 = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setP7Loading(true);
    try {
      const newPassage = await generatePart7PassageWithAi(apiKey, p7PassageType, p7Topic);
      setToeicState((prev) => ({
        ...prev,
        part7AiPassages: [...prev.part7AiPassages, newPassage],
      }));
      setP7Index(allPart7.length);
      setP7DocTab(0);
      setShowP7Translation(false);
      setActiveEvidence(null);
      showToast(
        `Đã tạo bài Part 7 (${newPassage.passageType === 'double' ? 'Đoạn kép' : 'Đoạn đơn'}) mới!`,
        'success'
      );
    } catch {
      showToast(getLastGeminiError() || 'Không thể sinh bài Part 7 lúc này.', 'error');
    } finally {
      setP7Loading(false);
    }
  };

  const handleFocusEvidence = (quote?: string) => {
    if (!quote || !currentPassage7) return;
    setActiveEvidence((prev) => (prev === quote ? null : quote));

    const foundDocIdx = currentPassage7.documents.findIndex((doc) =>
      doc.body.toLowerCase().includes(quote.trim().toLowerCase())
    );
    if (foundDocIdx !== -1) {
      setP7DocTab(foundDocIdx);
    }
  };

  const revealAnswer = (qId: string) => {
    const picked = toeicState.answers[qId];
    if (mode === 'practice') return picked !== undefined;
    return examSubmitted;
  };

  const examDurationSeconds =
    activePart === 'part5'
      ? allPart5.length * 30
      : activePart === 'part6'
      ? 240
      : (currentPassage7?.questions.length || 4) * 60;

  return (
    <div className="space-y-5">
      {/* Thanh điều khiển Part 5 / 6 / 7 + Chế độ Luyện tập / Thi thử */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'part5', label: `Part 5 (${allPart5.length} câu)` },
              { id: 'part6', label: `Part 6 (${allPart6.length} đoạn)` },
              { id: 'part7', label: `Part 7 (${allPart7.length} bài)` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActivePart(tab.id);
                setExamSubmitted(false);
                setActiveEvidence(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activePart === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              Thi thử (Bấm giờ)
            </button>
          </div>

          {mode === 'exam' && (
            <ToeicTimer durationSeconds={examDurationSeconds} onFinish={handleExamSubmit} />
          )}

          <button
            onClick={handleResetCurrent}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            title="Làm lại bộ hiện tại"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Làm lại
          </button>
        </div>
      </div>

      {/* ================= PART 5 ================= */}
      {activePart === 'part5' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Chủ điểm AI:
              </span>
              <select
                value={p5Topic}
                onChange={(e) => setP5Topic(e.target.value)}
                className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {PART5_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleGeneratePart5}
              disabled={p5Loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
            >
              {p5Loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              {p5Loading ? 'Đang tạo 5 câu...' : '+ 5 câu Part 5 mới (AI)'}
            </button>
          </div>

          <div className="space-y-4">
            {allPart5.map((item, index) => {
              const picked = toeicState.answers[item.id];
              const isRevealed = revealAnswer(item.id);
              const isCorrect = picked === item.correctIndex;

              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-extrabold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        Câu {index + 101}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-100/80 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                        {item.category}
                      </span>
                      {item.isAi && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          AI
                        </span>
                      )}
                    </div>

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
                            <XCircle className="w-4 h-4" /> Đáp án đúng: {LETTERS[item.correctIndex]}
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                    {item.question}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {item.options.map((opt, optIdx) => {
                      const isPicked = picked === optIdx;
                      const isRightOpt = optIdx === item.correctIndex;

                      let btnStyle =
                        'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-950/40';
                      if (isRevealed) {
                        if (isRightOpt) {
                          btnStyle =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                        } else if (isPicked && !isRightOpt) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                        }
                      } else if (isPicked) {
                        btnStyle =
                          'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200';
                      }

                      return (
                        <button
                          key={optIdx}
                          onClick={() => {
                            if (mode === 'exam' && examSubmitted) return;
                            recordAnswerStats(item.id, optIdx, item.correctIndex, {
                              question: item.question,
                              userAnswer: opt,
                              correctAnswer: item.options[item.correctIndex],
                              explanation: item.explanation,
                            });
                          }}
                          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-left text-sm font-medium transition-all cursor-pointer ${btnStyle}`}
                        >
                          <span className="w-6 h-6 rounded-full bg-white dark:bg-slate-800 border border-current/20 flex items-center justify-center text-xs font-extrabold shrink-0">
                            {LETTERS[optIdx]}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isRevealed && (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs leading-relaxed">
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-800 dark:text-slate-100">Dịch nghĩa:</strong>{' '}
                        {item.translationVi}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          Giải thích & Mẹo loại trừ:
                        </strong>{' '}
                        {item.explanation}
                      </p>

                      {item.keyVocab && item.keyVocab.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {item.keyVocab.map((v) => (
                            <button
                              key={v.word}
                              onClick={() =>
                                handleSaveVocab(v, item.question, item.translationVi)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold cursor-pointer"
                              title="Lưu vào kho từ vựng SRS"
                            >
                              <BookmarkPlus className="w-3 h-3 text-indigo-500" />
                              <span>{v.word}</span>
                              <span className="text-slate-400">({v.partOfSpeech}):</span>
                              <span className="text-slate-600 dark:text-slate-300">
                                {v.meaningVi}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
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
                Nộp bài & Chấm điểm Part 5
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================= PART 6 (SPLIT-SCREEN) ================= */}
      {activePart === 'part6' && currentPassage6 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {allPart6.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setP6Index(idx);
                    setExamSubmitted(false);
                    setShowP6Translation(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    idx === p6Index
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Đoạn {idx + 1} • {p.docType}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={p6DocType}
                onChange={(e) => setP6DocType(e.target.value)}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {PART6_DOCTYPES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <button
                onClick={handleGeneratePart6}
                disabled={p6Loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {p6Loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {p6Loading ? 'Đang tạo đoạn...' : '+ 1 đoạn Part 6 (AI)'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 lg:sticky lg:top-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                  <h3 className="text-sm font-bold">{currentPassage6.title}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800">
                  {currentPassage6.docType}
                </span>
              </div>

              <div className="text-sm leading-7 whitespace-pre-line text-slate-800 dark:text-slate-100 font-serif">
                {currentPassage6.content}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <button
                  onClick={() => setShowP6Translation((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {showP6Translation ? 'Ẩn bản dịch tiếng Việt' : 'Xem bản dịch tiếng Việt'}
                </button>

                {showP6Translation && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 text-xs leading-6 whitespace-pre-line text-slate-600 dark:text-slate-300">
                    {currentPassage6.translationVi}
                  </div>
                )}

                {currentPassage6.keyVocab && currentPassage6.keyVocab.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {currentPassage6.keyVocab.map((v) => (
                      <button
                        key={v.word}
                        onClick={() =>
                          handleSaveVocab(v, currentPassage6.title, v.meaningVi)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold cursor-pointer"
                      >
                        <BookmarkPlus className="w-3 h-3 text-indigo-500" />
                        {v.word}: {v.meaningVi}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3.5">
              {currentPassage6.questions.map((q) => {
                const picked = toeicState.answers[q.id];
                const isRevealed = revealAnswer(q.id);

                return (
                  <div
                    key={q.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                        Chỗ trống [{q.blankNumber}]
                      </span>
                      {q.isSentenceInsertion && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                          Điền cả câu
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
                                question: `${currentPassage6.title} — Chỗ trống [${q.blankNumber}]`,
                                userAnswer: opt,
                                correctAnswer: q.options[q.correctIndex],
                                explanation: q.explanation,
                              });
                            }}
                            className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl border text-left text-xs sm:text-sm font-medium transition-all cursor-pointer ${style}`}
                          >
                            <span className="w-5 h-5 rounded-full bg-white dark:bg-slate-800 border border-current/20 flex items-center justify-center text-[11px] font-extrabold shrink-0 mt-0.5">
                              {LETTERS[optIdx]}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isRevealed && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <strong className="text-indigo-600 dark:text-indigo-400">Giải thích:</strong>{' '}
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
                  Nộp bài & Chấm điểm đoạn này
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= PART 7 (SINGLE & DOUBLE PASSAGE) ================= */}
      {activePart === 'part7' && currentPassage7 && (
        <div className="space-y-4">
          {/* Thanh chọn bài đọc + Sinh bài Part 7 AI */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60">
            <div className="flex flex-wrap items-center gap-1.5">
              {allPart7.map((p, idx) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setP7Index(idx);
                    setP7DocTab(0);
                    setExamSubmitted(false);
                    setShowP7Translation(false);
                    setActiveEvidence(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    idx === p7Index
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Bài {idx + 1} • {p.passageType === 'double' ? 'Đoạn kép' : 'Đoạn đơn'}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={p7PassageType}
                onChange={(e) => setP7PassageType(e.target.value as 'single' | 'double')}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="single">Đoạn đơn (1 tài liệu)</option>
                <option value="double">Đoạn kép (2 tài liệu)</option>
              </select>

              <select
                value={p7Topic}
                onChange={(e) => setP7Topic(e.target.value)}
                className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {PART7_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <button
                onClick={handleGeneratePart7}
                disabled={p7Loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {p7Loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                {p7Loading ? 'Đang tạo bài...' : '+ 1 bài Part 7 (AI)'}
              </button>
            </div>
          </div>

          {/* Split-screen Part 7 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Cột trái: Tài liệu đọc hiểu */}
            <div className="lg:col-span-6 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 lg:sticky lg:top-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-500 shrink-0" />
                  <h3 className="text-sm font-bold">{currentPassage7.topic}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  {currentPassage7.documents.length} tài liệu
                </span>
              </div>

              {/* Tab chuyển tài liệu nếu là đoạn kép/ba */}
              {currentPassage7.documents.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {currentPassage7.documents.map((doc, idx) => (
                    <button
                      key={idx}
                      onClick={() => setP7DocTab(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        p7DocTab === idx
                          ? 'bg-slate-900 text-white dark:bg-indigo-600'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {doc.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Nội dung tài liệu đang chọn */}
              {(() => {
                const activeDoc =
                  currentPassage7.documents[
                    Math.min(p7DocTab, currentPassage7.documents.length - 1)
                  ];
                return (
                  <div className="space-y-3">
                    <div className="px-3.5 py-2 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-200">
                      {activeDoc.title}
                    </div>
                    <div className="text-sm leading-7 whitespace-pre-line text-slate-800 dark:text-slate-100 font-serif">
                      {renderHighlightedText(activeDoc.body, activeEvidence)}
                    </div>
                  </div>
                );
              })()}

              {/* Dịch tiếng Việt + Từ vựng nổi bật */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <button
                  onClick={() => setShowP7Translation((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {showP7Translation ? 'Ẩn bản dịch tiếng Việt' : 'Xem bản dịch tiếng Việt'}
                </button>

                {showP7Translation && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 text-xs leading-6 whitespace-pre-line text-slate-600 dark:text-slate-300">
                    {currentPassage7.translationVi}
                  </div>
                )}

                {currentPassage7.keyVocab && currentPassage7.keyVocab.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {currentPassage7.keyVocab.map((v) => (
                      <button
                        key={v.word}
                        onClick={() =>
                          handleSaveVocab(v, currentPassage7.topic, v.meaningVi)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold cursor-pointer"
                      >
                        <BookmarkPlus className="w-3 h-3 text-indigo-500" />
                        {v.word}: {v.meaningVi}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Cột phải: Danh sách câu hỏi Part 7 */}
            <div className="lg:col-span-6 space-y-3.5">
              {currentPassage7.questions.map((q, qIdx) => {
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
                          {isCorrect ? 'Đúng' : `Đáp án ${LETTERS[q.correctIndex]}`}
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
                              {LETTERS[optIdx]}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {isRevealed && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        <p>
                          <strong className="text-indigo-600 dark:text-indigo-400">
                            Giải thích:
                          </strong>{' '}
                          {q.explanation}
                        </p>

                        {q.evidenceQuote && (
                          <button
                            onClick={() => handleFocusEvidence(q.evidenceQuote)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                              activeEvidence === q.evidenceQuote
                                ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-amber-400 text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            <Search className="w-3 h-3" />
                            {activeEvidence === q.evidenceQuote
                              ? 'Đang bôi vàng dẫn chứng trong bài'
                              : 'Soi câu dẫn chứng trong bài đọc'}
                          </button>
                        )}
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
                  Nộp bài & Chấm điểm bài đọc này
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
