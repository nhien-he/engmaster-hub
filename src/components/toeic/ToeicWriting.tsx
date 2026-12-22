import { useEffect, useState } from 'react';
import {
  Sparkles,
  Loader2,
  Send,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Award,
  Copy,
  Check,
  Mail,
  Image as ImageIcon,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TOEIC_WRITING_SAMPLE } from '../../data/toeicSwData';
import type {
  ToeicAiGradingResult,
  ToeicWritingPrompt,
  ToeicWritingTaskType,
} from '../../data/toeicTypes';
import {
  generateWritingPromptWithAi,
  gradeWritingWithAi,
} from '../../utils/toeicSwAi';
import { getLastGeminiError } from '../../utils/geminiClient';
import { ToeicTimer } from './ToeicTimer';

const WRITING_STORAGE_KEY = 'engmaster_toeic_writing_v1';

interface WritingSavedStore {
  aiPrompts: ToeicWritingPrompt[];
  drafts: Record<string, string>;
  results: Record<string, ToeicAiGradingResult>;
}

function loadWritingStore(): WritingSavedStore {
  try {
    const raw = localStorage.getItem(WRITING_STORAGE_KEY);
    if (!raw) return { aiPrompts: [], drafts: {}, results: {} };
    const parsed = JSON.parse(raw) as Partial<WritingSavedStore>;
    return {
      aiPrompts: Array.isArray(parsed.aiPrompts) ? parsed.aiPrompts : [],
      drafts: parsed.drafts || {},
      results: parsed.results || {},
    };
  } catch {
    return { aiPrompts: [], drafts: {}, results: {} };
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

const TASK_TABS: { id: ToeicWritingTaskType; label: string; badge: string }[] = [
  { id: 'q1_5_sentence', label: 'Q1–5: Viết câu', badge: '0–3đ' },
  { id: 'q6_7_email', label: 'Q6–7: Phản hồi Email', badge: '0–4đ' },
  { id: 'q8_essay', label: 'Q8: Bài luận', badge: '0–5đ' },
];

export function ToeicWriting() {
  const { data, addMistake, recordExerciseDone, showToast } = useApp();

  const [store, setStore] = useState<WritingSavedStore>(() => loadWritingStore());
  const [activeTask, setActiveTask] = useState<ToeicWritingTaskType>('q1_5_sentence');
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [genLoading, setGenLoading] = useState(false);
  const [gradeLoading, setGradeLoading] = useState(false);
  const [copiedSample, setCopiedSample] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(WRITING_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota errors
    }
  }, [store]);

  const allPrompts = [...TOEIC_WRITING_SAMPLE, ...store.aiPrompts].filter(
    (p) => p.taskType === activeTask
  );
  const currentPrompt = allPrompts[Math.min(selectedIdx, Math.max(0, allPrompts.length - 1))];

  const currentDraft = currentPrompt ? store.drafts[currentPrompt.id] || '' : '';
  const currentResult = currentPrompt ? store.results[currentPrompt.id] : undefined;
  const wordCount = countWords(currentDraft);

  const updateDraft = (value: string) => {
    if (!currentPrompt) return;
    setStore((prev) => ({
      ...prev,
      drafts: { ...prev.drafts, [currentPrompt.id]: value },
    }));
  };

  const handleGeneratePrompt = async () => {
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setGenLoading(true);
    try {
      const newPrompt = await generateWritingPromptWithAi(apiKey, activeTask);
      setStore((prev) => ({
        ...prev,
        aiPrompts: [...prev.aiPrompts, newPrompt],
      }));
      setSelectedIdx(allPrompts.length);
      showToast('Đã tạo 1 đề TOEIC Writing mới và tự lưu!', 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể tạo đề Writing lúc này.', 'error');
    } finally {
      setGenLoading(false);
    }
  };

  const handleGrade = async () => {
    if (!currentPrompt) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt để AI chấm bài.', 'error');
      return;
    }
    if (wordCount < 4) {
      showToast('Hãy viết bài trước khi gửi AI Giám khảo chấm nhé.', 'info');
      return;
    }

    setGradeLoading(true);
    try {
      const result = await gradeWritingWithAi(apiKey, currentPrompt, currentDraft);
      setStore((prev) => ({
        ...prev,
        results: { ...prev.results, [currentPrompt.id]: result },
      }));
      recordExerciseDone(1);

      if (result.errors.length > 0) {
        const topErr = result.errors[0];
        addMistake({
          source: 'toeic',
          category: `TOEIC Writing (${currentPrompt.title})`,
          question: topErr.original,
          userAnswer: topErr.original,
          correctAnswer: topErr.fix,
          explanation: topErr.reason,
        } as unknown as Parameters<typeof addMistake>[0]);
      }

      showToast(
        `AI Giám khảo đã chấm xong: ${result.estimatedScore}/${result.maxScore} điểm ETS!`,
        'success'
      );
    } catch {
      showToast(getLastGeminiError() || 'Không thể chấm bài lúc này. Thử lại sau vài giây.', 'error');
    } finally {
      setGradeLoading(false);
    }
  };

  const handleResetDraft = () => {
    if (!currentPrompt) return;
    setStore((prev) => {
      const nextDrafts = { ...prev.drafts };
      const nextResults = { ...prev.results };
      delete nextDrafts[currentPrompt.id];
      delete nextResults[currentPrompt.id];
      return { ...prev, drafts: nextDrafts, results: nextResults };
    });
  };

  const handleCopySample = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Thanh chọn dạng bài Writing + Đồng hồ */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          {TASK_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTask(tab.id);
                setSelectedIdx(0);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTask === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[10px] opacity-80">({tab.badge})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {currentPrompt && <ToeicTimer durationSeconds={currentPrompt.timeLimitSec} />}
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

      {/* Chọn đề trong cùng dạng bài */}
      <div className="flex flex-wrap items-center gap-1.5">
        {allPrompts.map((p, idx) => (
          <button
            key={p.id}
            onClick={() => setSelectedIdx(idx)}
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
          {/* Cột trái: Đề bài chuẩn ETS */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              {activeTask === 'q1_5_sentence' ? (
                <ImageIcon className="w-4 h-4 text-indigo-500 shrink-0" />
              ) : activeTask === 'q6_7_email' ? (
                <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
              )}
              <h3 className="text-sm font-bold">{currentPrompt.title}</h3>
            </div>

            <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-200">
              {currentPrompt.instruction}
            </p>

            {/* Q1-5: Bối cảnh tranh + 2 từ bắt buộc */}
            {currentPrompt.sceneDescription && (
              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                <span className="text-[11px] font-extrabold uppercase text-amber-700 dark:text-amber-300">
                  Bối cảnh bức tranh
                </span>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {currentPrompt.sceneDescription}
                </p>
              </div>
            )}

            {currentPrompt.requiredWords && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase">
                  2 từ gợi ý bắt buộc:
                </span>
                <div className="flex flex-wrap gap-2">
                  {currentPrompt.requiredWords.map((word) => {
                    const stem = word.toLowerCase().slice(0, Math.max(3, word.length - 1));
                    const used = currentDraft.toLowerCase().includes(stem);
                    return (
                      <span
                        key={word}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-extrabold border ${
                          used
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-slate-100 border-slate-300 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {used && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {word}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Q6-7: Email gốc */}
            {currentPrompt.sourceEmail && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm leading-6 whitespace-pre-line font-serif text-slate-800 dark:text-slate-100">
                {currentPrompt.sourceEmail}
              </div>
            )}
          </div>

          {/* Cột phải: Khung soạn bài + Kết quả AI Giám khảo */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Bài viết của bạn (Tiếng Anh)
                </span>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span
                    className={
                      currentPrompt.minWords && wordCount < currentPrompt.minWords
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }
                  >
                    Số từ: {wordCount}
                    {currentPrompt.minWords ? ` / mục tiêu ${currentPrompt.minWords}+` : ''}
                  </span>
                  <button
                    onClick={handleResetDraft}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                    title="Xóa nháp viết lại"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Viết lại
                  </button>
                </div>
              </div>

              <textarea
                value={currentDraft}
                onChange={(e) => updateDraft(e.target.value)}
                rows={activeTask === 'q1_5_sentence' ? 4 : activeTask === 'q6_7_email' ? 9 : 13}
                placeholder={
                  activeTask === 'q1_5_sentence'
                    ? 'Nhập 1 câu tiếng Anh sử dụng cả 2 từ gợi ý...'
                    : activeTask === 'q6_7_email'
                    ? 'Dear ...,\n\nThank you for your email...'
                    : 'Write your opinion essay here (Introduction -> Body 1 -> Body 2 -> Conclusion)...'
                }
                className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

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
                    ? 'AI Giám khảo đang chấm theo thang ETS...'
                    : 'Nộp bài & Chấm điểm AI'}
                </button>
              </div>
            </div>

            {/* Bảng điểm AI Giám khảo */}
            {currentResult && (
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-indigo-200 dark:border-indigo-900 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" />
                    <h4 className="text-sm font-extrabold">Kết quả chấm chuẩn ETS</h4>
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
                      Lỗi cần sửa ({currentResult.errors.length}):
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
                        Bài mẫu nâng cấp (Mức điểm tối đa):
                      </span>
                      <button
                        onClick={() => handleCopySample(currentResult.upgradedSample)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                      >
                        {copiedSample ? (
                          <>
                            <Check className="w-3 h-3" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Chép mẫu
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm leading-6 whitespace-pre-line font-serif text-slate-800 dark:text-slate-100">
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
