import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Puzzle,
  SearchCheck,
  Volume2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Sparkles,
  Wand2,
  Loader2,
  Plus,
  Check,
  Target,
  Trophy,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Flag,
  Flame,
  Trash2,

  List,
  Layers,
  Lightbulb,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ERROR_SPOTTING_ITEMS,
  GRAMMAR_LESSONS,
  GRAMMAR_STAGES,
  SENTENCE_BUILDER_ITEMS,
  SVO_ROLE_META,
  type ErrorSpottingItem,
  type GrammarStageId,
  type LessonKeyVocab,
  type LessonMiniQuiz,
  type SentenceBuilderItem,
  type SvoRole,
  type SvoToken,
} from '../data/grammarData';
import {
  analyzeSentenceSvoWithAi,
  generateBuilderItemsWithAi,
  generateErrorSpottingWithAi,
  generateLessonQuizWithAi,
  generateSvoExampleWithAi,
  type AiSvoResult,
  type GeneratedSvoExample,
  type PracticeDifficulty,
} from '../utils/grammarAi';
import { getLastGeminiError } from '../utils/geminiClient';
import { speakEnglish } from '../utils/audio';

type GrammarSubTab = 'library' | 'analyzer' | 'builder' | 'spotting';
type QuizViewMode = 'focus' | 'list';
type QuizFilter = 'all' | 'unanswered' | 'wrong' | 'ai';
type NullableNumber = number | null;
type NullableString = string | null;
type NullableAiSvo = AiSvoResult | null;
type BuilderStatus = 'idle' | 'correct' | 'wrong';

const MASTERED_STORAGE_KEY = 'engmaster_grammar_mastered_v1';
const GRAMMAR_PERSIST_KEY = 'engmaster_grammar_saved_data_v1';
const ALL_ROLES: SvoRole[] = ['S', 'V', 'O', 'C', 'M'];
const MASTERY_STREAK_TARGET = 5;

const DIFFICULTY_META: { id: PracticeDifficulty; label: string }[] = [
  { id: 'beginner', label: 'Mới học / Trẻ em' },
  { id: 'standard', label: 'Tiêu chuẩn' },
  { id: 'advanced', label: 'Nâng cao' },
];

interface SavedGrammarState {
  selectedLessonId?: string;
  practiceDifficulty?: PracticeDifficulty;
  extraSvoByLesson?: Record<string, GeneratedSvoExample[]>;
  extraQuizzesByLesson?: Record<string, LessonMiniQuiz[]>;
  miniQuizAnswers?: Record<string, number>;
  lessonStreaks?: Record<string, number>;
  extraBuilderItems?: SentenceBuilderItem[];
  extraSpotItems?: ErrorSpottingItem[];
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function loadMasteredLessons(): string[] {
  try {
    const raw = localStorage.getItem(MASTERED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedGrammarState(): SavedGrammarState {
  try {
    const raw = localStorage.getItem(GRAMMAR_PERSIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SavedGrammarState) : {};
  } catch {
    return {};
  }
}

interface InteractiveSvoBoxProps {
  sentence: string;
  translation: string;
  tokens: SvoToken[];
  onSpeak: (text: string) => void;
  onQuizComplete: (correctCount: number, total: number) => void;
  currentIndex?: number;
  totalCount?: number;
  canDelete?: boolean;
  isGenerating?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onGenerateNew?: () => void;
  onDeleteCurrent?: () => void;
}

function InteractiveSvoBox({
  sentence,
  translation,
  tokens,
  onSpeak,
  onQuizComplete,
  currentIndex,
  totalCount,
  canDelete,
  isGenerating,
  onPrev,
  onNext,
  onGenerateNew,
  onDeleteCurrent,
}: InteractiveSvoBoxProps) {
  const [mode, setMode] = useState<'study' | 'quiz'>('study');
  const [showColors, setShowColors] = useState<boolean>(true);
  const [activeTokenIndex, setActiveTokenIndex] = useState<NullableNumber>(null);

  const [selectedRoleBrush, setSelectedRoleBrush] = useState<SvoRole>('S');
  const [userAssignments, setUserAssignments] = useState<Record<number, SvoRole>>({});
  const [quizChecked, setQuizChecked] = useState<boolean>(false);

  useEffect(() => {
    setActiveTokenIndex(null);
    setUserAssignments({});
    setQuizChecked(false);
  }, [sentence]);

  const handleAssignToken = (idx: number) => {
    if (quizChecked) return;
    setUserAssignments((prev) => ({ ...prev, [idx]: selectedRoleBrush }));
  };

  const handleCheckQuiz = () => {
    if (quizChecked) return;
    setQuizChecked(true);
    const correctCount = tokens.filter((t, idx) => userAssignments[idx] === t.role).length;
    onQuizComplete(correctCount, tokens.length);
  };

  const resetQuiz = () => {
    setUserAssignments({});
    setQuizChecked(false);
  };

  const assignedCount = Object.keys(userAssignments).length;
  const correctCount = tokens.filter((t, idx) => userAssignments[idx] === t.role).length;
  const hasDeckControls = typeof totalCount === 'number' && typeof currentIndex === 'number';

  return (
    <div className="p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => setMode('study')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              mode === 'study'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Xem phân tích
          </button>
          <button
            onClick={() => {
              setMode('quiz');
              resetQuiz();
            }}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              mode === 'quiz'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Target className="w-3.5 h-3.5" /> Tự gán nhãn S-V-O
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onSpeak(sentence)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" /> Nghe câu
          </button>
          {mode === 'study' && (
            <button
              onClick={() => setShowColors((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
            >
              {showColors ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showColors ? 'Ẩn màu' : 'Hiện màu'}
            </button>
          )}
          {onGenerateNew && (
            <button
              onClick={onGenerateNew}
              disabled={isGenerating}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
            >
              {isGenerating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              + Câu S-V-O mới
            </button>
          )}
        </div>
      </div>

      {hasDeckControls && (totalCount > 1 || canDelete) && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={onPrev}
              disabled={currentIndex <= 0}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:border-indigo-400 cursor-pointer"
              title="Câu trước"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Câu ví dụ {currentIndex + 1}/{totalCount}
              {canDelete ? ' (AI tạo • đã lưu)' : ' (Mẫu gốc)'}
            </span>
            <button
              onClick={onNext}
              disabled={currentIndex >= totalCount - 1}
              className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:border-indigo-400 cursor-pointer"
              title="Câu tiếp"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {canDelete && onDeleteCurrent && (
            <button
              onClick={onDeleteCurrent}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Xóa câu này
            </button>
          )}
        </div>
      )}

      {mode === 'study' ? (
        <>
          {showColors && (
            <div className="flex flex-wrap gap-1.5">
              {ALL_ROLES.map((role) => (
                <span
                  key={role}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${SVO_ROLE_META[role].badgeClass}`}
                >
                  {SVO_ROLE_META[role].label}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {tokens.map((tok, idx) => {
              const meta = SVO_ROLE_META[tok.role];
              const isFocused = activeTokenIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={() => setActiveTokenIndex(isFocused ? null : idx)}
                  className={`px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                    showColors
                      ? `${meta.chipClass} ${
                          isFocused
                            ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-950'
                            : ''
                        }`
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <span className="block text-base font-bold leading-snug">{tok.text}</span>
                  {showColors && (
                    <span className="block text-[10px] font-bold uppercase opacity-80 mt-0.5">
                      {tok.role}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {activeTokenIndex !== null && tokens[activeTokenIndex] && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800/60 text-xs">
              <strong className="text-indigo-600 dark:text-indigo-400">
                {SVO_ROLE_META[tokens[activeTokenIndex].role].label}:
              </strong>{' '}
              {tokens[activeTokenIndex].note}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Chọn 1 nhãn bên dưới rồi bấm vào cụm từ tương ứng để gán vai trò:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ALL_ROLES.map((role) => {
                const selected = selectedRoleBrush === role;
                return (
                  <button
                    key={role}
                    onClick={() => setSelectedRoleBrush(role)}
                    disabled={quizChecked}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      SVO_ROLE_META[role].badgeClass
                    } ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-950 scale-105'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    {SVO_ROLE_META[role].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {tokens.map((tok, idx) => {
              const picked = userAssignments[idx];
              const isRight = quizChecked && picked === tok.role;
              const isWrong = quizChecked && picked !== tok.role;

              let boxClass =
                'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-indigo-400';
              if (picked && !quizChecked) {
                boxClass = SVO_ROLE_META[picked].chipClass;
              } else if (isRight) {
                boxClass = 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300';
              } else if (isWrong) {
                boxClass = 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAssignToken(idx)}
                  disabled={quizChecked}
                  className={`px-3.5 py-2 rounded-xl border-2 text-left transition-all cursor-pointer ${boxClass}`}
                >
                  <span className="block text-base font-bold">{tok.text}</span>
                  <span className="block text-[10px] font-bold uppercase mt-0.5">
                    {!quizChecked
                      ? picked
                        ? `Bạn chọn: ${picked}`
                        : 'Chưa gán'
                      : isRight
                      ? `✓ Đúng (${tok.role})`
                      : `✗ ${picked || '?'} → Đúng: ${tok.role}`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {!quizChecked ? (
              <>
                <span className="text-xs text-slate-500">
                  Đã gán: {assignedCount}/{tokens.length} cụm
                </span>
                <button
                  onClick={handleCheckQuiz}
                  disabled={assignedCount < tokens.length}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  Chấm điểm gán nhãn
                </button>
              </>
            ) : (
              <>
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Kết quả: Đúng {correctCount}/{tokens.length} cụm!
                </span>
                <button
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Thử gán lại
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {translation && (
        <p className="text-xs text-slate-500 dark:text-slate-400 italic">Dịch: {translation}</p>
      )}
    </div>
  );
}

export function GrammarSection() {
  const { data, setActiveTab, addVocab, addMistake, recordExerciseDone, showToast } = useApp();
  const [subTab, setSubTab] = useState<GrammarSubTab>('library');

  // Nạp dữ liệu đã lưu từ localStorage một lần khi mở tab Ngữ pháp
  const [initialSaved] = useState<SavedGrammarState>(() => loadSavedGrammarState());

  // Stage accordion & lesson mastery state
  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => {
    const savedId = initialSaved.selectedLessonId;
    return savedId && GRAMMAR_LESSONS.some((l) => l.id === savedId)
      ? savedId
      : GRAMMAR_LESSONS[0].id;
  });
  const [expandedStages, setExpandedStages] = useState<GrammarStageId[]>(() => {
    const found = GRAMMAR_LESSONS.find((l) => l.id === initialSaved.selectedLessonId);
    return found ? [found.stage] : [1];
  });
  const [masteredIds, setMasteredIds] = useState<string[]>(() => loadMasteredLessons());

  // Dynamic S-V-O deck per lesson (tự lưu)
  const [extraSvoByLesson, setExtraSvoByLesson] = useState<Record<string, GeneratedSvoExample[]>>(
    () => initialSaved.extraSvoByLesson || {}
  );
  const [svoIndexByLesson, setSvoIndexByLesson] = useState<Record<string, number>>({});
  const [isGenSvo, setIsGenSvo] = useState<boolean>(false);

  // Per-lesson Practice Arena state (tự lưu)
  const [practiceDifficulty, setPracticeDifficulty] = useState<PracticeDifficulty>(
    () => initialSaved.practiceDifficulty || 'beginner'
  );
  const [extraQuizzesByLesson, setExtraQuizzesByLesson] = useState<Record<string, LessonMiniQuiz[]>>(
    () => initialSaved.extraQuizzesByLesson || {}
  );
  const [miniQuizAnswers, setMiniQuizAnswers] = useState<Record<string, number>>(
    () => initialSaved.miniQuizAnswers || {}
  );
  const [lessonStreaks, setLessonStreaks] = useState<Record<string, number>>(
    () => initialSaved.lessonStreaks || {}
  );
  const [isGenLessonQuiz, setIsGenLessonQuiz] = useState<boolean>(false);
  const [quizViewMode, setQuizViewMode] = useState<QuizViewMode>('focus');
  const [quizFilter, setQuizFilter] = useState<QuizFilter>('all');
  const [focusQuizIdx, setFocusQuizIdx] = useState<number>(0);

  // Custom AI S-V-O Analyzer state
  const [customSentence, setCustomSentence] = useState<string>(
    'The revised proposal submitted by the regional manager will be reviewed before the board meeting.'
  );
  const [aiSvoResult, setAiSvoResult] = useState<NullableAiSvo>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Sentence Builder state (tự lưu các câu AI sinh thêm)
  const [builderPool, setBuilderPool] = useState<SentenceBuilderItem[]>(() => {
    const savedExtra = Array.isArray(initialSaved.extraBuilderItems)
      ? initialSaved.extraBuilderItems
      : [];
    return [...SENTENCE_BUILDER_ITEMS, ...savedExtra];
  });
  const [builderIdx, setBuilderIdx] = useState<number>(0);
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [builderStatus, setBuilderStatus] = useState<BuilderStatus>('idle');
  const [builderScore, setBuilderScore] = useState<number>(0);
  const [builderDone, setBuilderDone] = useState<boolean>(false);
  const [isGenBuilder, setIsGenBuilder] = useState<boolean>(false);

  // Error Spotting 2-step state (tự lưu các câu AI sinh thêm)
  const [spotPool, setSpotPool] = useState<ErrorSpottingItem[]>(() => {
    const savedExtra = Array.isArray(initialSaved.extraSpotItems)
      ? initialSaved.extraSpotItems
      : [];
    return [...ERROR_SPOTTING_ITEMS, ...savedExtra];
  });
  const [spotIdx, setSpotIdx] = useState<number>(0);
  const [pickedSegmentId, setPickedSegmentId] = useState<NullableString>(null);
  const [pickedFix, setPickedFix] = useState<NullableString>(null);
  const [spotScore, setSpotScore] = useState<number>(0);
  const [spotDone, setSpotDone] = useState<boolean>(false);
  const [isGenSpot, setIsGenSpot] = useState<boolean>(false);

  // Lưu danh sách bài đã nắm vững
  useEffect(() => {
    try {
      localStorage.setItem(MASTERED_STORAGE_KEY, JSON.stringify(masteredIds));
    } catch {
      // Ignore storage errors
    }
  }, [masteredIds]);

  // Tự động lưu toàn bộ dữ liệu AI tạo thêm + tiến độ làm bài mỗi khi thay đổi
  useEffect(() => {
    try {
      const payload: SavedGrammarState = {
        selectedLessonId,
        practiceDifficulty,
        extraSvoByLesson,
        extraQuizzesByLesson,
        miniQuizAnswers,
        lessonStreaks,
        extraBuilderItems: builderPool.filter((item) => item.id.startsWith('ai-sb-')),
        extraSpotItems: spotPool.filter((item) => item.id.startsWith('ai-es-')),
      };
      localStorage.setItem(GRAMMAR_PERSIST_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    selectedLessonId,
    practiceDifficulty,
    extraSvoByLesson,
    extraQuizzesByLesson,
    miniQuizAnswers,
    lessonStreaks,
    builderPool,
    spotPool,
  ]);

  const hasGeminiKey = Boolean(data.settings.geminiApiKey.trim());
  const existingWordsLower = useMemo(
    () => new Set(data.vocabList.map((v) => v.word.toLowerCase())),
    [data.vocabList]
  );

  const currentLesson =
    GRAMMAR_LESSONS.find((l) => l.id === selectedLessonId) || GRAMMAR_LESSONS[0];
  const isLessonMastered = masteredIds.includes(currentLesson.id);

  // Current lesson S-V-O deck
  const currentSvoDeck = useMemo<GeneratedSvoExample[]>(() => {
    const base: GeneratedSvoExample = {
      id: `base-svo-${currentLesson.id}`,
      sentence: currentLesson.svoBreakdown.sentence,
      translation: currentLesson.svoBreakdown.translation,
      tokens: currentLesson.svoBreakdown.tokens,
      keyVocab: currentLesson.keyVocab,
      isAi: false,
    };
    return [base, ...(extraSvoByLesson[currentLesson.id] || [])];
  }, [currentLesson, extraSvoByLesson]);

  const activeSvoIndex = Math.min(
    svoIndexByLesson[currentLesson.id] || 0,
    currentSvoDeck.length - 1
  );
  const activeSvoItem = currentSvoDeck[activeSvoIndex] || currentSvoDeck[0];

  // Current lesson quizzes + counts + filter
  const currentAiQuizzes = useMemo(
    () => extraQuizzesByLesson[currentLesson.id] || [],
    [currentLesson.id, extraQuizzesByLesson]
  );

  const currentLessonQuizzes = useMemo(
    () => [...currentLesson.miniQuiz, ...currentAiQuizzes],
    [currentLesson.miniQuiz, currentAiQuizzes]
  );

  const quizCounts = useMemo(() => {
    let unanswered = 0;
    let wrong = 0;
    let ai = 0;
    currentLessonQuizzes.forEach((q) => {
      const ans = miniQuizAnswers[q.id];
      if (ans === undefined) unanswered += 1;
      else if (ans !== q.correctIndex) wrong += 1;
      if (q.id.startsWith('ai-mq-')) ai += 1;
    });
    return { all: currentLessonQuizzes.length, unanswered, wrong, ai };
  }, [currentLessonQuizzes, miniQuizAnswers]);

  const filteredQuizzes = useMemo(() => {
    return currentLessonQuizzes.filter((q) => {
      const ans = miniQuizAnswers[q.id];
      if (quizFilter === 'unanswered') return ans === undefined;
      if (quizFilter === 'wrong') return ans !== undefined && ans !== q.correctIndex;
      if (quizFilter === 'ai') return q.id.startsWith('ai-mq-');
      return true;
    });
  }, [currentLessonQuizzes, miniQuizAnswers, quizFilter]);

  const safeFocusIdx = Math.min(focusQuizIdx, Math.max(0, filteredQuizzes.length - 1));
  const currentFocusQuiz = filteredQuizzes[safeFocusIdx] || null;

  const currentStreak = lessonStreaks[currentLesson.id] || 0;

  const currentBuilder = builderPool[builderIdx] || builderPool[0];
  const currentSpot = spotPool[spotIdx] || spotPool[0];

  const shuffledBank = useMemo(() => {
    return shuffleArray(currentBuilder.correctTokens);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentBuilder.id, builderIdx]);

  const shuffledFixChoices = useMemo(() => {
    return shuffleArray(currentSpot.correctionChoices);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentSpot.id, spotIdx]);

  const remainingBank = useMemo(() => {
    const used = [...selectedTokens];
    return shuffledBank.filter((tok) => {
      const foundIdx = used.indexOf(tok);
      if (foundIdx !== -1) {
        used.splice(foundIdx, 1);
        return false;
      }
      return true;
    });
  }, [shuffledBank, selectedTokens]);

  const speakSentence = (text: string) => {
    speakEnglish({
      text,
      accent: data.settings.voiceAccent,
      rate: data.settings.speechRate,
      forceTTS: true,
    });
  };

  const toggleStage = (stageId: GrammarStageId) => {
    setExpandedStages((prev) =>
      prev.includes(stageId) ? prev.filter((id) => id !== stageId) : [...prev, stageId]
    );
  };

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setQuizFilter('all');
    setFocusQuizIdx(0);
  };

  // Dynamic S-V-O deck handlers
  const handlePrevSvo = () => {
    setSvoIndexByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: Math.max(0, activeSvoIndex - 1),
    }));
  };

  const handleNextSvo = () => {
    setSvoIndexByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: Math.min(currentSvoDeck.length - 1, activeSvoIndex + 1),
    }));
  };

  const handleGenerateSvoExample = async () => {
    if (!hasGeminiKey) {
      showToast('Hãy gắn Gemini API Key ở mục Cài đặt để AI tạo câu S-V-O mới!', 'info');
      return;
    }
    setIsGenSvo(true);
    const existingSentences = currentSvoDeck.map((item) => item.sentence);
    const created = await generateSvoExampleWithAi(
      currentLesson.title,
      currentLesson.formula,
      practiceDifficulty,
      existingSentences,
      data.settings.geminiApiKey
    );
    setIsGenSvo(false);

    if (!created) {
      showToast(
        getLastGeminiError() || 'Chưa tạo được câu S-V-O mới. Đợi vài giây rồi thử lại nhé.',
        'error'
      );
      return;
    }

    const nextIndex = currentSvoDeck.length;
    setExtraSvoByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: [...(prev[currentLesson.id] || []), created],
    }));
    setSvoIndexByLesson((prev) => ({ ...prev, [currentLesson.id]: nextIndex }));
    showToast('Đã tạo và tự động lưu 1 câu S-V-O mới kèm từ vựng!');
  };

  const handleDeleteCurrentSvo = () => {
    if (!activeSvoItem.isAi) return;
    const targetId = activeSvoItem.id;
    setExtraSvoByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: (prev[currentLesson.id] || []).filter((item) => item.id !== targetId),
    }));
    setSvoIndexByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: Math.max(0, activeSvoIndex - 1),
    }));
    showToast('Đã xóa câu ví dụ S-V-O này.', 'info');
  };

  // Lesson quiz handlers
  const handleAnswerMiniQuiz = (quiz: LessonMiniQuiz, optionIndex: number) => {
    if (miniQuizAnswers[quiz.id] !== undefined) return;
    setMiniQuizAnswers((prev) => ({ ...prev, [quiz.id]: optionIndex }));
    recordExerciseDone(1);

    if (optionIndex === quiz.correctIndex) {
      const nextStreak = (lessonStreaks[currentLesson.id] || 0) + 1;
      setLessonStreaks((prev) => ({ ...prev, [currentLesson.id]: nextStreak }));
      if (nextStreak >= MASTERY_STREAK_TARGET && !masteredIds.includes(currentLesson.id)) {
        setMasteredIds((prev) => [...prev, currentLesson.id]);
        showToast(`Chúc mừng! Đúng ${MASTERY_STREAK_TARGET} câu liên tiếp — đã tự mở khóa Đã nắm vững!`);
      }
    } else {
      setLessonStreaks((prev) => ({ ...prev, [currentLesson.id]: 0 }));
      addMistake({
        source: 'grammar',
        category: currentLesson.title,
        question: quiz.question,
        userAnswer: quiz.options[optionIndex],
        correctAnswer: quiz.options[quiz.correctIndex],
        explanation: quiz.explanation,
      });
      showToast('Đã lưu câu sai vào Sổ tay lỗi sai để bạn ôn lại!', 'info');
    }
  };

  const handleGenerateLessonQuiz = async (mode: 'replace' | 'append') => {
    if (!hasGeminiKey) {
      showToast('Hãy gắn Gemini API Key ở mục Cài đặt để AI tạo câu hỏi mới!', 'info');
      return;
    }
    setIsGenLessonQuiz(true);
    const existingQs = currentLessonQuizzes.map((q) => q.question);
    const fresh = await generateLessonQuizWithAi(
      currentLesson.title,
      currentLesson.formula,
      practiceDifficulty,
      existingQs,
      data.settings.geminiApiKey
    );
    setIsGenLessonQuiz(false);

    if (!fresh || fresh.length === 0) {
      showToast(
        getLastGeminiError() || 'Chưa tạo được bộ câu mới. Đợi vài giây rồi bấm lại nhé.',
        'error'
      );
      return;
    }

        if (mode === 'replace') {
      const existingAi = extraQuizzesByLesson[currentLesson.id] || [];
      const keptAi = existingAi.slice(0, Math.max(0, existingAi.length - 5));
      const removedIds = new Set(existingAi.slice(keptAi.length).map((q) => q.id));

      setMiniQuizAnswers((prev) => {
        const next = { ...prev };
        removedIds.forEach((id) => delete next[id]);
        return next;
      });
      setExtraQuizzesByLesson((prev) => ({
        ...prev,
        [currentLesson.id]: [...keptAi, ...fresh],
      }));
      setQuizFilter('all');
      setFocusQuizIdx(currentLesson.miniQuiz.length + keptAi.length);
      showToast(`Đã thay 5 câu AI gần nhất bằng ${fresh.length} câu mới!`);
    } else {
      const jumpIndex = currentLessonQuizzes.length;
      setExtraQuizzesByLesson((prev) => ({
        ...prev,
        [currentLesson.id]: [...(prev[currentLesson.id] || []), ...fresh],
      }));
      setQuizFilter('all');
      setFocusQuizIdx(jumpIndex);
      showToast(`Đã bổ sung và tự động lưu thêm ${fresh.length} câu AI mới!`);
    }
  };

  const handleDeleteSingleQuiz = (quizId: string) => {
    if (!quizId.startsWith('ai-mq-')) return;
    setExtraQuizzesByLesson((prev) => ({
      ...prev,
      [currentLesson.id]: (prev[currentLesson.id] || []).filter((q) => q.id !== quizId),
    }));
    setMiniQuizAnswers((prev) => {
      const next = { ...prev };
      delete next[quizId];
      return next;
    });
    showToast('Đã xóa câu hỏi này.', 'info');
  };



  const handleResetLessonQuizzes = () => {
    setMiniQuizAnswers((prev) => {
      const next = { ...prev };
      currentLessonQuizzes.forEach((q) => delete next[q.id]);
      return next;
    });
    setLessonStreaks((prev) => ({ ...prev, [currentLesson.id]: 0 }));
    setQuizFilter('all');
    setFocusQuizIdx(0);
  };

  const handleRetryWrongOnly = () => {
    const wrongIds = currentLessonQuizzes
      .filter((q) => miniQuizAnswers[q.id] !== undefined && miniQuizAnswers[q.id] !== q.correctIndex)
      .map((q) => q.id);
    if (wrongIds.length === 0) return;

    setMiniQuizAnswers((prev) => {
      const next = { ...prev };
      wrongIds.forEach((id) => delete next[id]);
      return next;
    });
    setQuizFilter('unanswered');
    setFocusQuizIdx(0);
    showToast(`Đã mở lại ${wrongIds.length} câu làm sai để bạn chinh phục lại!`, 'info');
  };

  const handleLessonQuizComplete = (ok: number, total: number) => {
    recordExerciseDone(1);
    if (ok === total) {
      showToast('Xuất sắc! Bạn phân tích chuẩn 100% cấu trúc câu!');
    }
  };

  const handleAiQuizComplete = (ok: number, total: number) => {
    recordExerciseDone(1);
    if (ok === total) {
      showToast('Quá đỉnh! Bạn phân tích chuẩn câu này rồi!');
    }
  };

  const toggleMastered = (lessonId: string) => {
    setMasteredIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  };

  const handleSaveLessonVocab = (item: LessonKeyVocab) => {
    addVocab({
      word: item.word,
      ipa: '',
      partOfSpeech: item.partOfSpeech,
      meaningVi: item.meaningVi,
      exampleEn: activeSvoItem.sentence,
      exampleVi: activeSvoItem.translation,
      tags: ['Ngữ pháp', 'Giao tiếp'],
    });
  };

  const handleAnalyzeCustomSentence = async () => {
    if (!customSentence.trim()) {
      showToast('Hãy nhập hoặc dán 1 câu tiếng Anh trước nhé.', 'info');
      return;
    }
    if (!hasGeminiKey) {
      showToast('Cần nhập Gemini API Key miễn phí ở mục Cài đặt để dùng AI Soi câu bất kỳ.', 'info');
      return;
    }
    setIsAnalyzing(true);
    const res = await analyzeSentenceSvoWithAi(customSentence, data.settings.geminiApiKey);
    setIsAnalyzing(false);
    if (!res) {
      showToast(
        getLastGeminiError() || 'Không phân tích được câu này. Đợi vài giây rồi thử lại nhé.',
        'error'
      );
      return;
    }
    setAiSvoResult(res);
    recordExerciseDone(1);
    showToast('Đã mổ xẻ cấu trúc S-V-O thành công!');
  };

  const handlePickToken = (token: string) => {
    if (builderStatus !== 'idle') return;
    setSelectedTokens((prev) => [...prev, token]);
  };

  const handleRemoveToken = (index: number) => {
    if (builderStatus !== 'idle') return;
    setSelectedTokens((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCheckBuilder = () => {
    if (selectedTokens.length === 0 || builderStatus !== 'idle') return;
    const userSentence = selectedTokens.join(' ');
    const targetSentence = currentBuilder.correctTokens.join(' ');
    const isCorrect = userSentence === targetSentence;

    setBuilderStatus(isCorrect ? 'correct' : 'wrong');
    recordExerciseDone(1);

    if (isCorrect) {
      setBuilderScore((s) => s + 1);
      speakSentence(targetSentence);
    } else {
      addMistake({
        source: 'grammar',
        category: currentBuilder.category,
        question: `Ghép câu: "${currentBuilder.promptVi}"`,
        userAnswer: userSentence,
        correctAnswer: targetSentence,
        explanation: currentBuilder.explanation,
      });
      showToast('Đã tự lưu câu sai vào Sổ tay lỗi sai!', 'info');
    }
  };

  const handleNextBuilder = () => {
    if (builderIdx + 1 >= builderPool.length) {
      setBuilderDone(true);
    } else {
      setBuilderIdx((i) => i + 1);
      setSelectedTokens([]);
      setBuilderStatus('idle');
    }
  };

  const handleRestartBuilder = () => {
    setBuilderIdx(0);
    setSelectedTokens([]);
    setBuilderStatus('idle');
    setBuilderScore(0);
    setBuilderDone(false);
  };

  const handleGenerateMoreBuilder = async () => {
    if (!hasGeminiKey) {
      showToast('Gắn Gemini API Key miễn phí ở mục Cài đặt để AI sinh thêm bài tập vô hạn!', 'info');
      return;
    }
    setIsGenBuilder(true);
    const more = await generateBuilderItemsWithAi(
      '12 thì tiếng Anh, Câu bị động, Điều kiện và Giao tiếp thực tế',
      data.settings.geminiApiKey
    );
    setIsGenBuilder(false);
    if (!more || more.length === 0) {
      showToast(
        getLastGeminiError() || 'Chưa tạo được câu mới. Đợi vài giây rồi thử lại nhé.',
        'error'
      );
      return;
    }
    setBuilderPool((prev) => [...prev, ...more]);
    if (builderDone) {
      setBuilderIdx(builderPool.length);
      setSelectedTokens([]);
      setBuilderStatus('idle');
      setBuilderDone(false);
    }
    showToast(`AI đã sinh và tự lưu thêm ${more.length} câu ghép mới!`);
  };

  const handlePickErrorSegment = (segId: string) => {
    if (pickedSegmentId !== null) return;
    setPickedSegmentId(segId);

    if (segId !== currentSpot.errorSegmentId) {
      recordExerciseDone(1);
      const pickedSeg = currentSpot.segments.find((s) => s.id === segId);
      const errSeg = currentSpot.segments.find((s) => s.id === currentSpot.errorSegmentId);
      addMistake({
        source: 'grammar',
        category: currentSpot.category,
        question: currentSpot.segments.map((s) => s.text).join(' '),
        userAnswer: pickedSeg?.text || '',
        correctAnswer: `${errSeg?.text || ''} → ${currentSpot.correction}`,
        explanation: currentSpot.explanation,
      });
      showToast('Đã tự lưu lỗi sai vào Sổ tay lỗi sai!', 'info');
    }
  };

  const handlePickCorrection = (choice: string) => {
    if (pickedFix !== null) return;
    setPickedFix(choice);
    recordExerciseDone(1);

    if (choice === currentSpot.correction) {
      setSpotScore((s) => s + 1);
    } else {
      const errSeg = currentSpot.segments.find((s) => s.id === currentSpot.errorSegmentId);
      addMistake({
        source: 'grammar',
        category: currentSpot.category,
        question: currentSpot.segments.map((s) => s.text).join(' '),
        userAnswer: `Sửa thành "${choice}"`,
        correctAnswer: `${errSeg?.text || ''} → ${currentSpot.correction}`,
        explanation: currentSpot.explanation,
      });
      showToast('Tìm đúng chỗ sai nhưng sửa chưa chuẩn — đã lưu vào Sổ tay!', 'info');
    }
  };

  const isSpotQuestionFinished =
    pickedSegmentId !== null &&
    (pickedSegmentId !== currentSpot.errorSegmentId || pickedFix !== null);

  const handleNextSpot = () => {
    if (spotIdx + 1 >= spotPool.length) {
      setSpotDone(true);
    } else {
      setSpotIdx((i) => i + 1);
      setPickedSegmentId(null);
      setPickedFix(null);
    }
  };

  const handleRestartSpot = () => {
    setSpotIdx(0);
    setPickedSegmentId(null);
    setPickedFix(null);
    setSpotScore(0);
    setSpotDone(false);
  };

  const handleGenerateMoreSpot = async () => {
    if (!hasGeminiKey) {
      showToast('Gắn Gemini API Key miễn phí ở mục Cài đặt để AI sinh thêm câu săn lỗi!', 'info');
      return;
    }
    setIsGenSpot(true);
    const more = await generateErrorSpottingWithAi(
      '12 thì, Hòa hợp chủ-vị, Mạo từ a/an và Liên từ tiếng Anh',
      data.settings.geminiApiKey
    );
    setIsGenSpot(false);
    if (!more || more.length === 0) {
      showToast(
        getLastGeminiError() || 'Chưa tạo được câu mới. Đợi vài giây rồi thử lại nhé.',
        'error'
      );
      return;
    }
    setSpotPool((prev) => [...prev, ...more]);
    if (spotDone) {
      setSpotIdx(spotPool.length);
      setPickedSegmentId(null);
      setPickedFix(null);
      setSpotDone(false);
    }
    showToast(`AI đã sinh và tự lưu thêm ${more.length} câu săn lỗi mới!`);
  };

  const currentLessonIndex = GRAMMAR_LESSONS.findIndex((l) => l.id === currentLesson.id);
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex + 1 < GRAMMAR_LESSONS.length
      ? GRAMMAR_LESSONS[currentLessonIndex + 1]
      : null;

  const overallProgressPct = Math.round((masteredIds.length / GRAMMAR_LESSONS.length) * 100);

  const renderQuizCard = (q: LessonMiniQuiz, displayNumber: number) => {
    const picked = miniQuizAnswers[q.id];
    const answered = picked !== undefined;
    const isAi = q.id.startsWith('ai-mq-');

    return (
      <div
        key={q.id}
        className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold leading-snug">
            <span className="text-indigo-600 dark:text-indigo-400 mr-1">Câu {displayNumber}:</span>
            {q.question}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            {isAi && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                AI
              </span>
            )}
            {isAi && (
              <button
                onClick={() => handleDeleteSingleQuiz(q.id)}
                title="Xóa câu này"
                className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {q.options.map((opt, optIdx) => {
            let cls =
              'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-indigo-400';
            if (answered) {
              if (optIdx === q.correctIndex) {
                cls =
                  'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200';
              } else if (optIdx === picked) {
                cls =
                  'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
              }
            }
            return (
              <button
                key={optIdx}
                onClick={() => handleAnswerMiniQuiz(q, optIdx)}
                disabled={answered}
                className={`px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {answered && (
          <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
            <strong>Giải thích:</strong> {q.explanation}
          </p>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + 4 Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Ngữ pháp Toàn diện & 12 Thì S-V-O</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Lộ trình 5 chặng – 22 bài dễ hiểu cho cả người mới & trẻ em: đủ 12 thì, công thức 3 thể và thần chú ghi nhớ.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
          {(
            [
              { id: 'library', label: `Lộ trình (${masteredIds.length}/${GRAMMAR_LESSONS.length})`, icon: BookOpen },
              { id: 'analyzer', label: 'AI Soi câu', icon: Wand2 },
              { id: 'builder', label: 'Ghép câu', icon: Puzzle },
              { id: 'spotting', label: 'Săn & Sửa lỗi', icon: SearchCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  subTab === tab.id
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: 5-STAGE GRAMMAR ROADMAP */}
      {subTab === 'library' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Overall Progress + 5 Stages Accordion */}
          <div className="lg:col-span-4 space-y-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Tiến độ hành trình</span>
                <span className="text-indigo-600 dark:text-indigo-400">{overallProgressPct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-300"
                  style={{ width: `${overallProgressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hoàn thành {masteredIds.length}/{GRAMMAR_LESSONS.length} bài (đủ 12 thì & cấu trúc)
              </p>
            </div>

            {GRAMMAR_STAGES.map((stage) => {
              const stageLessons = GRAMMAR_LESSONS.filter((l) => l.stage === stage.id);
              const doneInStage = stageLessons.filter((l) => masteredIds.includes(l.id)).length;
              const isOpen = expandedStages.includes(stage.id);

              return (
                <div
                  key={stage.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <button
                    onClick={() => toggleStage(stage.id)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="font-bold text-xs text-indigo-600 dark:text-indigo-400">
                        {stage.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {stage.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {doneInStage}/{stageLessons.length}
                      </span>
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-2.5 pb-2.5 space-y-1.5 border-t border-slate-100 dark:border-slate-800/80 pt-2">
                      {stageLessons.map((lesson) => {
                        const active = lesson.id === currentLesson.id;
                        const mastered = masteredIds.includes(lesson.id);
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => handleSelectLesson(lesson.id)}
                            className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'nav-pill-active'
                                : 'bg-slate-50/50 dark:bg-slate-950/40 border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-xs leading-snug">{lesson.title}</span>
                              {mastered && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right: Lesson Content + 3-Form Formula + Memory Trick + Dynamic S-V-O + Clean Practice */}
          <div className="lg:col-span-8 space-y-4">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    Chặng {currentLesson.stage} • {currentLesson.level}
                  </span>
                  <h3 className="text-xl font-bold mt-2">{currentLesson.title}</h3>
                </div>
                <button
                  onClick={() => toggleMastered(currentLesson.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    isLessonMastered
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {isLessonMastered ? 'Đã nắm vững bài này' : 'Đánh dấu đã nắm vững'}
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {currentLesson.summary}
              </p>

              {/* Công thức khung */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {currentLesson.formulaDetails ? 'Công thức 3 thể chuẩn (+ / − / ?)' : 'Công thức khung'}
                </p>

                {currentLesson.formulaDetails ? (
                  <div className="space-y-1.5 font-mono text-xs sm:text-sm">
                    <div className="flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 font-bold shrink-0">
                        (+)
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {currentLesson.formulaDetails.affirmative}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-950/80 text-rose-700 dark:text-rose-300 font-bold shrink-0">
                        (−)
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {currentLesson.formulaDetails.negative}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950/80 text-sky-700 dark:text-sky-300 font-bold shrink-0">
                        (?)
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-100 leading-relaxed">
                        {currentLesson.formulaDetails.question}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400 leading-relaxed">
                    {currentLesson.formula}
                  </p>
                )}
              </div>

              {/* Thẻ Mẹo nhớ thần tốc */}
              {currentLesson.memoryTrick && (
                <div className="p-4 rounded-2xl bg-violet-50/80 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/60 space-y-2">
                  <p className="text-xs font-extrabold uppercase tracking-wide text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-violet-500 shrink-0" />
                    Mẹo nhớ thần tốc: {currentLesson.memoryTrick.title}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {currentLesson.memoryTrick.rule}
                  </p>
                  <p className="text-xs font-semibold text-violet-800 dark:text-violet-200 bg-white/70 dark:bg-slate-900/70 px-3 py-2 rounded-xl border border-violet-200/70 dark:border-violet-800/50">
                    Ví dụ: {currentLesson.memoryTrick.example}
                  </p>
                </div>
              )}

              {currentLesson.signalWords && currentLesson.signalWords.length > 0 && (
                <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/70 dark:border-sky-800/50 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" /> Dấu hiệu nhận biết
                  </p>
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                    {currentLesson.signalWords.map((sw, idx) => (
                      <li key={idx}>• {sw}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Dynamic S-V-O Deck */}
              <InteractiveSvoBox
                sentence={activeSvoItem.sentence}
                translation={activeSvoItem.translation}
                tokens={activeSvoItem.tokens}
                onSpeak={speakSentence}
                onQuizComplete={handleLessonQuizComplete}
                currentIndex={activeSvoIndex}
                totalCount={currentSvoDeck.length}
                canDelete={activeSvoItem.isAi}
                isGenerating={isGenSvo}
                onPrev={handlePrevSvo}
                onNext={handleNextSvo}
                onGenerateNew={handleGenerateSvoExample}
                onDeleteCurrent={handleDeleteCurrentSvo}
              />

              {/* Từ vựng tự đồng bộ theo đúng câu ví dụ S-V-O đang hiển thị */}
              {activeSvoItem.keyVocab.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-[11px] font-semibold uppercase text-slate-500">
                    Từ vựng trong câu ví dụ trên (Lưu 1 chạm vào kho SRS)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {activeSvoItem.keyVocab.map((kv) => {
                      const alreadyIn = existingWordsLower.has(kv.word.toLowerCase());
                      return (
                        <div
                          key={kv.word}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <span>
                            <strong>{kv.word}</strong> ({kv.partOfSpeech}): {kv.meaningVi}
                          </span>
                          <button
                            onClick={() => handleSaveLessonVocab(kv)}
                            disabled={alreadyIn}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              alreadyIn
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {alreadyIn ? (
                              <>
                                <Check className="w-3 h-3" /> Đã có
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" /> Lưu SRS
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                  <strong>Mẹo dùng tự nhiên & tránh bẫy:</strong> {currentLesson.usageTip}
                </div>
              </div>

              {/* PHÒNG LUYỆN CHUYÊN SÂU GỌN SẠCH */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-base flex items-center gap-2">
                      <Target className="w-4 h-4 text-indigo-500" />
                      Luyện chuyên sâu bài này ({quizCounts.all} câu)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Đúng liên tiếp {MASTERY_STREAK_TARGET} câu để tự động mở khóa "Đã nắm vững". Mọi câu AI tạo đều tự lưu trên máy.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-xs font-bold text-amber-700 dark:text-amber-300">
                      <Flame className="w-4 h-4 text-amber-500" />
                      Chuỗi: {Math.min(currentStreak, MASTERY_STREAK_TARGET)}/{MASTERY_STREAK_TARGET}
                    </div>

                    <div className="flex bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-xl">
                      <button
                        onClick={() => setQuizViewMode('focus')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          quizViewMode === 'focus'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                        title="Xem từng câu một cho gọn"
                      >
                        <Layers className="w-3.5 h-3.5" /> Từng câu
                      </button>
                      <button
                        onClick={() => setQuizViewMode('list')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          quizViewMode === 'list'
                            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                        title="Xem toàn bộ danh sách"
                      >
                        <List className="w-3.5 h-3.5" /> Danh sách
                      </button>
                    </div>
                  </div>
                </div>

                {/* Thanh điều khiển Mức độ + Đổi/Thêm/Dọn câu AI */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 mr-1">Mức độ:</span>
                      {DIFFICULTY_META.map((d) => (
                        <button
                          key={d.id}
                          onClick={() => setPracticeDifficulty(d.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                            practiceDifficulty === d.id
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => handleGenerateLessonQuiz('append')}
                        disabled={isGenLessonQuiz}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs cursor-pointer"
                      >
                        {isGenLessonQuiz ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Plus className="w-3.5 h-3.5" />
                        )}
                        5 câu mới
                      </button>
                    </div>


                  </div>

                  {/* Thanh lọc thông minh */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: `Tất cả (${quizCounts.all})` },
                          { id: 'unanswered', label: `Chưa làm (${quizCounts.unanswered})` },
                          { id: 'wrong', label: `Làm sai (${quizCounts.wrong})` },
                          { id: 'ai', label: `Câu AI (${quizCounts.ai})` },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          onClick={() => {
                            setQuizFilter(f.id);
                            setFocusQuizIdx(0);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                            quizFilter === f.id
                              ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {quizCounts.wrong > 0 && (
                        <button
                          onClick={handleRetryWrongOnly}
                          className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          Làm lại câu sai
                        </button>
                      )}
                      <button
                        onClick={handleResetLessonQuizzes}
                        className="text-[11px] font-semibold text-slate-500 hover:text-indigo-500 cursor-pointer"
                      >
                        Làm lại hết
                      </button>
                    </div>
                  </div>
                </div>

                {/* Khu hiển thị câu hỏi */}
                {filteredQuizzes.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Không có câu hỏi nào trong bộ lọc này.
                    </p>
                    <p className="text-xs text-slate-500">
                      Bạn có thể chuyển sang bộ lọc "Tất cả" hoặc bấm "Đổi 5 câu AI mới" để luyện tiếp.
                    </p>
                  </div>
                ) : quizViewMode === 'focus' && currentFocusQuiz ? (
                  <div className="space-y-3">
                    {renderQuizCard(
                      currentFocusQuiz,
                      currentLessonQuizzes.findIndex((x) => x.id === currentFocusQuiz.id) + 1
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        onClick={() => setFocusQuizIdx((i) => Math.max(0, i - 1))}
                        disabled={safeFocusIdx <= 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Câu trước
                      </button>

                      <span className="text-xs font-bold text-slate-500">
                        Đang xem {safeFocusIdx + 1} / {filteredQuizzes.length}
                      </span>

                      <button
                        onClick={() =>
                          setFocusQuizIdx((i) => Math.min(filteredQuizzes.length - 1, i + 1))
                        }
                        disabled={safeFocusIdx >= filteredQuizzes.length - 1}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                      >
                        Câu tiếp <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredQuizzes.map((q) =>
                      renderQuizCard(q, currentLessonQuizzes.findIndex((x) => x.id === q.id) + 1)
                    )}
                  </div>
                )}

                {nextLesson && (
                  <div className="flex justify-end pt-2">
                    <button
                      onClick={() => {
                        handleSelectLesson(nextLesson.id);
                        if (!expandedStages.includes(nextLesson.stage)) {
                          setExpandedStages((prev) => [...prev, nextLesson.stage]);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Sang bài tiếp theo: {nextLesson.title} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: AI CUSTOM SENTENCE S-V-O ANALYZER */}
      {subTab === 'analyzer' && (
        <div className="max-w-3xl mx-auto space-y-5">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-indigo-500" />
                  AI Soi cấu trúc S-V-O cho câu bất kỳ
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gặp câu tiếng Anh dài khó hiểu? Dán vào đây để AI tách rõ Chủ ngữ gốc, Động từ chính, Tân ngữ và giải thích cấu trúc.
                </p>
              </div>
              {!hasGeminiKey && (
                <button
                  onClick={() => setActiveTab('settings')}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:underline cursor-pointer"
                >
                  Cần gắn Gemini API Key ở Cài đặt →
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={customSentence}
              onChange={(e) => setCustomSentence(e.target.value)}
              placeholder="Dán 1 câu tiếng Anh bất kỳ vào đây..."
              className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <button
              onClick={handleAnalyzeCustomSentence}
              disabled={isAnalyzing || !customSentence.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Mổ xẻ cấu trúc S-V-O ngay
            </button>
          </div>

          {aiSvoResult && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <InteractiveSvoBox
                sentence={aiSvoResult.sentence}
                translation={aiSvoResult.translation}
                tokens={aiSvoResult.tokens}
                onSpeak={speakSentence}
                onQuizComplete={handleAiQuizComplete}
              />
              {aiSvoResult.grammarTip && (
                <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200">
                  <strong>Điểm cần chú ý:</strong> {aiSvoResult.grammarTip}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: SENTENCE BUILDER */}
      {subTab === 'builder' && (
        <div className="max-w-2xl mx-auto p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          {builderDone ? (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
              <h3 className="text-2xl font-bold">Hoàn thành phiên Ghép câu!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Bạn ghép đúng <strong className="text-emerald-600">{builderScore}/{builderPool.length}</strong> câu. Các câu sai đã được tự động lưu vào Sổ tay lỗi sai.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={handleRestartBuilder}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Làm lại từ đầu
                </button>
                <button
                  onClick={handleGenerateMoreBuilder}
                  disabled={isGenBuilder}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-indigo-400 text-indigo-600 dark:text-indigo-400 text-sm font-semibold cursor-pointer"
                >
                  {isGenBuilder ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  AI sinh thêm 3 câu mới
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold">
                  {currentBuilder.category}
                </span>
                <div className="flex items-center gap-3">
                  <span>
                    Câu {builderIdx + 1}/{builderPool.length} • Đúng: <strong>{builderScore}</strong>
                  </span>
                  <button
                    onClick={handleGenerateMoreBuilder}
                    disabled={isGenBuilder}
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                  >
                    {isGenBuilder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    +3 câu AI
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Ghép các cụm từ thành câu hoàn chỉnh
                </p>
                <h3 className="text-lg font-bold mt-1">{currentBuilder.promptVi}</h3>
              </div>

              <div className="min-h-[76px] p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border-2 border-dashed border-slate-300 dark:border-slate-700 flex flex-wrap gap-2 items-center">
                {selectedTokens.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    Bấm các thẻ bên dưới theo đúng thứ tự S - V - O...
                  </span>
                ) : (
                  selectedTokens.map((tok, idx) => (
                    <button
                      key={`${tok}-${idx}`}
                      onClick={() => handleRemoveToken(idx)}
                      disabled={builderStatus !== 'idle'}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold shadow-xs hover:bg-indigo-700 cursor-pointer"
                    >
                      {tok}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {remainingBank.map((tok, idx) => (
                  <button
                    key={`${tok}-${idx}`}
                    onClick={() => handlePickToken(tok)}
                    disabled={builderStatus !== 'idle'}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 text-sm font-medium cursor-pointer transition-all"
                  >
                    {tok}
                  </button>
                ))}
              </div>

              {builderStatus === 'idle' ? (
                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={() => setSelectedTokens([])}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Xếp lại
                  </button>
                  <button
                    onClick={handleCheckBuilder}
                    disabled={remainingBank.length > 0}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
                  >
                    Kiểm tra đáp án
                  </button>
                </div>
              ) : (
                <div
                  className={`p-4 rounded-2xl space-y-2 ${
                    builderStatus === 'correct'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm inline-flex items-center gap-1.5">
                      {builderStatus === 'correct' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Chuẩn xác!
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" /> Chưa đúng thứ tự
                        </>
                      )}
                    </span>
                    <button
                      onClick={handleNextBuilder}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      {builderIdx + 1 >= builderPool.length ? 'Xem tổng kết' : 'Câu tiếp theo'}{' '}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {builderStatus === 'wrong' && (
                    <p className="text-xs font-semibold">
                      Câu đúng: {currentBuilder.correctTokens.join(' ')}
                    </p>
                  )}
                  <p className="text-xs opacity-90">{currentBuilder.explanation}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* SUB-TAB 4: ERROR SPOTTING & FIXING (2 STEPS) */}
      {subTab === 'spotting' && (
        <div className="max-w-2xl mx-auto p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
          {spotDone ? (
            <div className="text-center py-6 space-y-4">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto" />
              <h3 className="text-2xl font-bold">Hoàn thành phiên Săn & Sửa lỗi!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Bạn bắt và sửa đúng trọn vẹn <strong className="text-emerald-600">{spotScore}/{spotPool.length}</strong> câu.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  onClick={handleRestartSpot}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Luyện lại
                </button>
                <button
                  onClick={handleGenerateMoreSpot}
                  disabled={isGenSpot}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-indigo-400 text-indigo-600 dark:text-indigo-400 text-sm font-semibold cursor-pointer"
                >
                  {isGenSpot ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  AI sinh thêm 3 câu mới
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-semibold">
                  Bẫy: {currentSpot.category}
                </span>
                <div className="flex items-center gap-3">
                  <span>
                    Câu {spotIdx + 1}/{spotPool.length} • Đúng: <strong>{spotScore}</strong>
                  </span>
                  <button
                    onClick={handleGenerateMoreSpot}
                    disabled={isGenSpot}
                    className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                  >
                    {isGenSpot ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    +3 câu AI
                  </button>
                </div>
              </div>

              <p className="text-xs font-semibold uppercase text-slate-400">
                Bước 1: Bấm vào cụm từ đang bị SAI ngữ pháp
              </p>

              <div className="flex flex-wrap gap-2.5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                {currentSpot.segments.map((seg) => {
                  let style =
                    'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-indigo-400';
                  if (pickedSegmentId !== null) {
                    if (seg.id === currentSpot.errorSegmentId) {
                      style =
                        'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                    } else if (seg.id === pickedSegmentId) {
                      style =
                        'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                    }
                  }
                  return (
                    <button
                      key={seg.id}
                      onClick={() => handlePickErrorSegment(seg.id)}
                      disabled={pickedSegmentId !== null}
                      className={`px-3.5 py-2 rounded-xl border-2 text-base font-semibold transition-all cursor-pointer ${style}`}
                    >
                      {seg.text}
                    </button>
                  );
                })}
              </div>

              {pickedSegmentId === currentSpot.errorSegmentId && (
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 space-y-3">
                  <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    ✓ Chuẩn rồi! Bước 2: Chọn cách sửa đúng cho cụm sai trên:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {shuffledFixChoices.map((choice) => {
                      let btnStyle =
                        'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-indigo-400';
                      if (pickedFix !== null) {
                        if (choice === currentSpot.correction) {
                          btnStyle =
                            'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                        } else if (choice === pickedFix) {
                          btnStyle =
                            'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-200';
                        }
                      }
                      return (
                        <button
                          key={choice}
                          onClick={() => handlePickCorrection(choice)}
                          disabled={pickedFix !== null}
                          className={`px-4 py-2 rounded-xl border-2 text-sm font-semibold cursor-pointer transition-all ${btnStyle}`}
                        >
                          {choice}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {isSpotQuestionFinished && (
                <div
                  className={`p-4 rounded-2xl space-y-2 ${
                    pickedSegmentId === currentSpot.errorSegmentId &&
                    pickedFix === currentSpot.correction
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm">
                      {pickedSegmentId === currentSpot.errorSegmentId &&
                      pickedFix === currentSpot.correction
                        ? 'Tuyệt vời! Bắt lỗi và sửa chuẩn 100%!'
                        : 'Ghi nhớ lỗi này để lần sau không dính bẫy nhé!'}
                    </span>
                    <button
                      onClick={handleNextSpot}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      {spotIdx + 1 >= spotPool.length ? 'Xem tổng kết' : 'Câu tiếp theo'}{' '}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-bold">Đáp án sửa chuẩn: {currentSpot.correction}</p>
                  <p className="text-xs opacity-90">{currentSpot.explanation}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
