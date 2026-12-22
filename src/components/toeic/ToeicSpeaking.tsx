import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  Loader2,
  Send,
  RotateCcw,
  Award,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TOEIC_SPEAKING_SAMPLE } from '../../data/toeicSwData';
import type {
  ToeicAiGradingResult,
  ToeicSpeakingPrompt,
  ToeicSpeakingTaskType,
} from '../../data/toeicTypes';
import {
  generateSpeakingPromptWithAi,
  gradeSpeakingWithAi,
} from '../../utils/toeicSwAi';
import { getLastGeminiError } from '../../utils/geminiClient';
import { createNaturalUtterance, subscribeVoices } from '../../utils/toeicVoice';

import { ToeicTimer } from './ToeicTimer';

const SPEAKING_STORAGE_KEY = 'engmaster_toeic_speaking_v1';

interface SpeakingSavedStore {
  aiPrompts: ToeicSpeakingPrompt[];
  transcripts: Record<string, string>;
  results: Record<string, ToeicAiGradingResult>;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function loadSpeakingStore(): SpeakingSavedStore {
  try {
    const raw = localStorage.getItem(SPEAKING_STORAGE_KEY);
    if (!raw) return { aiPrompts: [], transcripts: {}, results: {} };
    const parsed = JSON.parse(raw) as Partial<SpeakingSavedStore>;
    return {
      aiPrompts: Array.isArray(parsed.aiPrompts) ? parsed.aiPrompts : [],
      transcripts: parsed.transcripts || {},
      results: parsed.results || {},
    };
  } catch {
    return { aiPrompts: [], transcripts: {}, results: {} };
  }
}

const SPEAKING_TABS: { id: ToeicSpeakingTaskType; label: string }[] = [
  { id: 'q1_2_read_aloud', label: 'Q1–2: Đọc to' },
  { id: 'q3_4_describe_picture', label: 'Q3–4: Tả tranh' },
  { id: 'q5_7_respond_questions', label: 'Q5–7: Hỏi nhanh' },
  { id: 'q8_10_info_table', label: 'Q8–10: Bảng tin' },
  { id: 'q11_opinion', label: 'Q11: Quan điểm' },
];

export function ToeicSpeaking() {
  const { data, recordExerciseDone, showToast } = useApp();

  const [store, setStore] = useState<SpeakingSavedStore>(() => loadSpeakingStore());
  const [activeTask, setActiveTask] = useState<ToeicSpeakingTaskType>('q1_2_read_aloud');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [phase, setPhase] = useState<'prep' | 'main' | 'done'>('prep');

  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [showSample, setShowSample] = useState(false);
  const [genLoading, setGenLoading] = useState(false);
  const [gradeLoading, setGradeLoading] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SPEAKING_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

useEffect(() => {
  const unsub = subscribeVoices(() => {});
  return () => {
    unsub();
    recognitionRef.current?.stop();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };
}, []);
  const allPrompts = [...TOEIC_SPEAKING_SAMPLE, ...store.aiPrompts].filter(
    (p) => p.taskType === activeTask
  );
  const currentPrompt = allPrompts[Math.min(selectedIdx, Math.max(0, allPrompts.length - 1))];
  const currentTranscript = currentPrompt ? store.transcripts[currentPrompt.id] || '' : '';
  const currentResult = currentPrompt ? store.results[currentPrompt.id] : undefined;

  const updateTranscript = (value: string) => {
    if (!currentPrompt) return;
    setStore((prev) => ({
      ...prev,
      transcripts: { ...prev.transcripts, [currentPrompt.id]: value },
    }));
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsRecording(false);
    setInterimText('');
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }
    if (!currentPrompt) return;

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast(
        'Trình duyệt chưa hỗ trợ thu âm trực tiếp (hãy dùng Chrome/Edge hoặc gõ bài nói vào khung bên dưới).',
        'info'
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalChunk += `${piece.trim()} `;
        } else {
          interimChunk += piece;
        }
      }
      setInterimText(interimChunk);
      if (finalChunk.trim()) {
        setStore((prev) => {
          const existing = prev.transcripts[currentPrompt.id] || '';
          const joined = `${existing}${existing ? ' ' : ''}${finalChunk.trim()}`;
          return {
            ...prev,
            transcripts: { ...prev.transcripts, [currentPrompt.id]: joined },
          };
        });
      }
    };

    rec.onerror = () => {
      setIsRecording(false);
      setInterimText('');
      showToast('Không thể thu âm. Hãy kiểm tra quyền Micro trên trình duyệt.', 'error');
    };

    rec.onend = () => {
      setIsRecording(false);
      setInterimText('');
    };

    recognitionRef.current = rec;
    rec.start();
    setIsRecording(true);
  };

const speakAloud = (text: string) => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = createNaturalUtterance(text, 'Speaker', 0.96);
  window.speechSynthesis.speak(utter);
};

  const handleGeneratePrompt = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setGenLoading(true);
    try {
      const newPrompt = await generateSpeakingPromptWithAi(apiKey, activeTask);
      setStore((prev) => ({
        ...prev,
        aiPrompts: [...prev.aiPrompts, newPrompt],
      }));
      setSelectedIdx(allPrompts.length);
      setShowSample(false);
      showToast('Đã tạo 1 đề TOEIC Speaking mới và tự lưu!', 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể tạo đề Speaking lúc này.', 'error');
    } finally {
      setGenLoading(false);
    }
  };

  const handleGrade = async () => {
    if (!currentPrompt) return;
    stopRecording();

    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt để AI chấm bài.', 'error');
      return;
    }
    if (currentTranscript.trim().length < 10) {
      showToast('Hãy bấm Micro để nói (hoặc nhập câu trả lời) trước khi chấm điểm.', 'info');
      return;
    }

    setGradeLoading(true);
    try {
      const result = await gradeSpeakingWithAi(apiKey, currentPrompt, currentTranscript);
      setStore((prev) => ({
        ...prev,
        results: { ...prev.results, [currentPrompt.id]: result },
      }));
      recordExerciseDone(1);
      showToast(
        `AI Giám khảo đã chấm bài nói: ${result.estimatedScore}/${result.maxScore} điểm ETS!`,
        'success'
      );
    } catch {
      showToast(getLastGeminiError() || 'Không thể chấm bài nói lúc này.', 'error');
    } finally {
      setGradeLoading(false);
    }
  };

  const handleReset = () => {
    stopRecording();
    if (!currentPrompt) return;
    setStore((prev) => {
      const nextTranscripts = { ...prev.transcripts };
      const nextResults = { ...prev.results };
      delete nextTranscripts[currentPrompt.id];
      delete nextResults[currentPrompt.id];
      return { ...prev, transcripts: nextTranscripts, results: nextResults };
    });
  };

  return (
    <div className="space-y-5">
      {/* Thanh chọn 5 dạng bài Speaking + Đồng hồ 2 nhịp */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {SPEAKING_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                stopRecording();
                setActiveTask(tab.id);
                setSelectedIdx(0);
                setShowSample(false);
                setPhase('prep');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTask === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentPrompt && (
            <ToeicTimer
              prepSeconds={currentPrompt.prepSeconds}
              durationSeconds={currentPrompt.responseSeconds}
              onPhaseChange={(nextPhase) => {
                setPhase(nextPhase);
                if (nextPhase === 'done' && isRecording) stopRecording();
              }}
            />
          )}

          <button
            onClick={handleGeneratePrompt}
            disabled={genLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
          >
            {genLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {genLoading ? 'Đang tạo đề...' : '+ Đề mới (AI)'}
          </button>
        </div>
      </div>

      {/* Chọn đề trong cùng dạng */}
      <div className="flex flex-wrap items-center gap-1.5">
        {allPrompts.map((p, idx) => (
          <button
            key={p.id}
            onClick={() => {
              stopRecording();
              setSelectedIdx(idx);
              setShowSample(false);
              setPhase('prep');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              idx === selectedIdx
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Đề {idx + 1} {p.isAi ? '(AI)' : ''}
            {store.results[p.id] ? ` • ${store.results[p.id].estimatedScore}/${store.results[p.id].maxScore}` : ''}
          </button>
        ))}
      </div>

      {currentPrompt && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Cột trái: Đề Speaking + Bảng thông tin / Mô tả tranh */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-bold">{currentPrompt.title}</h3>
              <button
                onClick={() => speakAloud(currentPrompt.promptText)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-xs font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer shrink-0"
                title="Nghe đọc mẫu đề bài"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Nghe đề
              </button>
            </div>

            {/* Banner trạng thái 2 nhịp Chuẩn bị -> Trả lời */}
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                phase === 'main'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                  : phase === 'done'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-800 dark:text-amber-300'
              }`}
            >
              {phase === 'prep'
                ? `Nhịp chuẩn bị (${currentPrompt.prepSeconds}s): Đọc kỹ đề & gạch ý chính trước khi bấm Micro.`
                : phase === 'main'
                ? `BẮT ĐẦU TRẢ LỜI (${currentPrompt.responseSeconds}s): Bấm nút Thu âm bên phải và nói rõ ràng!`
                : 'Hết giờ trả lời! Hãy gửi bài nói cho AI Giám khảo chấm điểm.'}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-sm leading-7 whitespace-pre-line font-serif text-slate-800 dark:text-slate-100">
              {currentPrompt.promptText}
            </div>

            {currentPrompt.referenceInfo && (
              <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 text-xs leading-6 whitespace-pre-line font-mono text-slate-800 dark:text-slate-100">
                {currentPrompt.referenceInfo}
              </div>
            )}

            {currentPrompt.sampleAnswer && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setShowSample((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    {showSample ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Ẩn bài nói mẫu
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Xem bài nói mẫu tham khảo
                      </>
                    )}
                  </button>
                  {showSample && (
                    <button
                      onClick={() => speakAloud(currentPrompt.sampleAnswer || '')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Nghe mẫu
                    </button>
                  )}
                </div>

                {showSample && (
                  <p className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 text-xs leading-6 text-slate-600 dark:text-slate-300">
                    {currentPrompt.sampleAnswer}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Cột phải: Thu âm + Transcript + AI Giám khảo */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  onClick={toggleRecording}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      Đang thu âm... (Bấm để dừng)
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      Bắt đầu nói (Thu âm tiếng Anh)
                    </>
                  )}
                </button>

                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Xóa nói lại
                </button>
              </div>

              {interimText && (
                <p className="text-xs italic text-indigo-600 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-950/30 px-3 py-2 rounded-lg">
                  Đang nhận diện: {interimText}...
                </p>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Nội dung bài nói của bạn (tự ghi từ Micro — có thể chỉnh sửa thêm nếu cần):
                </label>
                <textarea
                  value={currentTranscript}
                  onChange={(e) => updateTranscript(e.target.value)}
                  rows={7}
                  placeholder="Bấm nút 'Bắt đầu nói' ở trên để chuyển giọng nói thành chữ, hoặc nhập câu trả lời tiếng Anh của bạn tại đây..."
                  className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleGrade}
                  disabled={gradeLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  {gradeLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {gradeLoading
                    ? 'AI Giám khảo đang đánh giá...'
                    : 'Chấm điểm bài nói (AI Giám khảo)'}
                </button>
              </div>
            </div>

            {/* Kết quả chấm Speaking */}
            {currentResult && (
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-900 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" />
                    <h4 className="text-sm font-extrabold">Nhận xét TOEIC Speaking (ETS)</h4>
                  </div>
                  <span className="px-3 py-1 rounded-xl text-sm font-black bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                    {currentResult.estimatedScore} / {currentResult.maxScore} điểm
                  </span>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {currentResult.overallComment}
                </p>

                {currentResult.strengths.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                      Điểm tốt:
                    </span>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {currentResult.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {currentResult.errors.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                      Điểm cần cải thiện ({currentResult.errors.length}):
                    </span>
                    <div className="space-y-2">
                      {currentResult.errors.map((err, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/60 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="line-through text-rose-700 dark:text-rose-300">
                              {err.original}
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              → {err.fix}
                            </span>
                          </div>
                          <p className="text-slate-600 dark:text-slate-300 pl-5">{err.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentResult.upgradedSample && (
                  <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                        Bài nói mẫu chuẩn tự nhiên:
                      </span>
                      <button
                        onClick={() => speakAloud(currentResult.upgradedSample)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Nghe bài mẫu
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm leading-6 text-slate-800 dark:text-slate-100">
                      {currentResult.upgradedSample}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
