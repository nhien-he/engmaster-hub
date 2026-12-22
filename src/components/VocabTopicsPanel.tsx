import { useEffect, useState } from 'react';
import {
  Volume2,
  Sparkles,
  Loader2,
  CheckCircle2,
  BookmarkPlus,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  X,
  Lightbulb,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COMM_STORAGE_KEY,
  type TopicVocabWord,
  type VocabTopicPack,
} from '../data/commData';
import {
  BUILT_IN_VOCAB_TOPICS,
  type RichVocabTopicPack,
  type RichVocabWord,
} from '../data/vocabTopicsData';
import {
  generateMoreTopicVocabWithAi,
  generateNewVocabTopicWithAi,
} from '../utils/commAi';
import { getLastGeminiError } from '../utils/geminiClient';
import { speakEnglish } from '../utils/audio';
import type { NumberReadMode } from '../utils/numberReader';
import { NumberReaderLab } from './NumberReaderLab';
import { QuickAccentSwitch } from './QuickAccentSwitch';

const VOCAB_TOPICS_STORAGE_KEY = 'engmaster_vocab_topics_v1';

const TOPIC_EN_LABELS: Record<string, string> = {
  'vt-numbers': 'Numbers & Ordinals',
  'vt-time': 'Time',
  'vt-days': 'Days of the Week',
  'vt-dates': 'Dates',
  'vt-months': 'Months & Seasons',
  'vt-years': 'Years',
  'vt-colors': 'Colors',
  'vt-daily-verbs': 'Daily Verbs',
  'vt-body': 'Body & Health',
  'vt-clothes': 'Clothes & Accessories',
  'vt-home': 'Home & Study',
  'vt-places': 'Places & Transport',
  'vt-family': 'Family & People',
  'vt-food': 'Food & Drinks',
  'vt-weather': 'Weather & Feelings',
  'vt-animals': 'Animals',
  'vt-it-tech': 'IT & Tech',
};

const TOPIC_LAB_MODE: Partial<Record<string, NumberReadMode>> = {
  'vt-numbers': 'standard',
  'vt-time': 'time',
  'vt-dates': 'date',
  'vt-years': 'year',
};

interface VocabTopicsSavedState {
  customVocabTopics: VocabTopicPack[];
  extraWordsByTopicId: Record<string, TopicVocabWord[]>;
  learnedTopicWordIds: string[];
}

const DEFAULT_TOPICS_STATE: VocabTopicsSavedState = {
  customVocabTopics: [],
  extraWordsByTopicId: {},
  learnedTopicWordIds: [],
};

function loadTopicsState(): VocabTopicsSavedState {
  try {
    const raw = localStorage.getItem(VOCAB_TOPICS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VocabTopicsSavedState>;
      return {
        customVocabTopics: Array.isArray(parsed.customVocabTopics) ? parsed.customVocabTopics : [],
        extraWordsByTopicId: parsed.extraWordsByTopicId || {},
        learnedTopicWordIds: Array.isArray(parsed.learnedTopicWordIds)
          ? parsed.learnedTopicWordIds
          : [],
      };
    }

    const legacyRaw = localStorage.getItem(COMM_STORAGE_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Partial<VocabTopicsSavedState>;
      return {
        customVocabTopics: Array.isArray(legacy.customVocabTopics) ? legacy.customVocabTopics : [],
        extraWordsByTopicId: legacy.extraWordsByTopicId || {},
        learnedTopicWordIds: Array.isArray(legacy.learnedTopicWordIds)
          ? legacy.learnedTopicWordIds
          : [],
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_TOPICS_STATE;
}

function getCleanSpeakText(item: RichVocabWord): string {
  if (item.speakText) return item.speakText;
  return item.word.replace(/\s*\([^)]*\)/g, '').split('/')[0].trim();
}

function formatTopicOptionLabel(topic: RichVocabTopicPack): string {
  const en = TOPIC_EN_LABELS[topic.id];
  if (en) return `${topic.title} - ${en}`;
  return topic.title;
}

export function VocabTopicsPanel() {
  const { data, addVocab, bulkAddVocab, recordExerciseDone, showToast } = useApp();

  const [state, setState] = useState<VocabTopicsSavedState>(() => loadTopicsState());
  const [selectedTopicId, setSelectedTopicId] = useState<string>(BUILT_IN_VOCAB_TOPICS[0].id);
  const [speechRate, setSpeechRate] = useState<number>(0.9);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [revealedWordIds, setRevealedWordIds] = useState<Record<string, boolean>>({});
  const [showTips, setShowTips] = useState(true);
  const [showNewTopicBox, setShowNewTopicBox] = useState(false);
  const [newTopicName, setNewTopicName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(VOCAB_TOPICS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const customTopics: RichVocabTopicPack[] = state.customVocabTopics.map((t) => ({
    ...t,
    category: 'custom',
    isCustom: true,
    isComplete: false,
  }));

  const allTopics: RichVocabTopicPack[] = [...BUILT_IN_VOCAB_TOPICS, ...customTopics];
  const currentTopic = allTopics.find((t) => t.id === selectedTopicId) || allTopics[0];
  const currentWords: RichVocabWord[] = currentTopic
    ? [...currentTopic.words, ...(state.extraWordsByTopicId[currentTopic.id] || [])]
    : [];

  const learnedCount = currentWords.filter((w) => state.learnedTopicWordIds.includes(w.id)).length;

  const foundationTopics = allTopics.filter((t) => t.category === 'foundation');
  const dailyTopics = allTopics.filter((t) => t.category === 'daily');
  const itTopics = allTopics.filter((t) => t.category === 'it');

  const playWordAudio = (text: string) => {
    speakEnglish({
      text,
      accent: data.settings.voiceAccent,
      rate: speechRate,
      forceTTS: true,
    });
  };

  const handleToggleLearned = (wordId: string) => {
    setState((prev) => {
      const exists = prev.learnedTopicWordIds.includes(wordId);
      if (!exists) recordExerciseDone(1);
      return {
        ...prev,
        learnedTopicWordIds: exists
          ? prev.learnedTopicWordIds.filter((id) => id !== wordId)
          : [...prev.learnedTopicWordIds, wordId],
      };
    });
  };

  const handleAddMoreWords = async () => {
    if (!currentTopic) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setLoading(true);
    try {
      const added = await generateMoreTopicVocabWithAi(
        apiKey,
        currentTopic.title,
        currentWords.map((w) => getCleanSpeakText(w))
      );
      if (added.length === 0) {
        showToast('Chưa tìm thêm được từ mới khác với các từ đã có.', 'info');
        return;
      }
      setState((prev) => ({
        ...prev,
        extraWordsByTopicId: {
          ...prev.extraWordsByTopicId,
          [currentTopic.id]: [...(prev.extraWordsByTopicId[currentTopic.id] || []), ...added],
        },
      }));
      showToast(`Đã bổ sung ${added.length} từ mới vào chủ đề này!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể thêm từ mới lúc này.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTopic = async () => {
    const cleanName = newTopicName.trim();
    if (!cleanName) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setLoading(true);
    try {
      const created = await generateNewVocabTopicWithAi(apiKey, cleanName);
      setState((prev) => ({
        ...prev,
        customVocabTopics: [...prev.customVocabTopics, created],
      }));
      setSelectedTopicId(created.id);
      setNewTopicName('');
      setShowNewTopicBox(false);
      showToast(`Đã thêm chủ đề "${created.title}"!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể tạo chủ đề mới lúc này.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCurrentTopic = () => {
    if (!currentTopic?.isCustom) return;
    setState((prev) => ({
      ...prev,
      customVocabTopics: prev.customVocabTopics.filter((t) => t.id !== currentTopic.id),
    }));
    setSelectedTopicId(BUILT_IN_VOCAB_TOPICS[0].id);
    showToast('Đã xóa chủ đề này.', 'info');
  };

  const handleSaveAllToSRS = () => {
    if (!currentTopic || currentWords.length === 0) return;
    bulkAddVocab(
      currentWords.map((w) => ({
        word: getCleanSpeakText(w),
        ipa: w.ipa,
        partOfSpeech: w.partOfSpeech,
        meaningVi: w.meaningVi,
        exampleEn: w.exampleEn,
        exampleVi: w.exampleVi,
        tags: [currentTopic.title.split('(')[0].trim()],
        sourceContext: `Từ vựng chủ đề: ${currentTopic.title}`,
      }))
    );
  };

  if (!currentTopic) return null;

  const activeLabMode = TOPIC_LAB_MODE[currentTopic.id];

  return (
    <div className="space-y-4">
      {/* 1 khối Header duy nhất */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <select
              value={currentTopic.id}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                setRevealedWordIds({});
              }}
              aria-label="Chọn chủ đề từ vựng"
              className="flex-1 max-w-md text-sm font-extrabold px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <optgroup label="Cơ bản đầy đủ - Foundation">
                {foundationTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {formatTopicOptionLabel(t)}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Đời sống hằng ngày - Daily Life">
                {dailyTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {formatTopicOptionLabel(t)}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Chuyên ngành - Tech">
                {itTopics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {formatTopicOptionLabel(t)}
                  </option>
                ))}
              </optgroup>
              {customTopics.length > 0 && (
                <optgroup label="Chủ đề tự tạo - Custom">
                  {customTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {formatTopicOptionLabel(t)}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {currentTopic.isComplete && (
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 shrink-0">
                Bộ đầy đủ
              </span>
            )}

            {currentTopic.isCustom && (
              <button
                onClick={handleDeleteCurrentTopic}
                className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                title="Xóa chủ đề đang mở"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!currentTopic.isComplete && (
              <button
                onClick={handleAddMoreWords}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                + Thêm 6 từ
              </button>
            )}

            <button
              onClick={() => setShowNewTopicBox((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Chủ đề mới
            </button>
          </div>
        </div>

        {showNewTopicBox && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCreateTopic();
              }}
              placeholder="Nhập chủ đề muốn thêm (VD: Nghề nghiệp, Du lịch, Mạng máy tính, Thể thao, Trái cây)..."
              className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
            <button
              onClick={handleCreateTopic}
              disabled={loading || !newTopicName.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Tạo ngay'}
            </button>
            <button
              onClick={() => setShowNewTopicBox(false)}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-slate-500 dark:text-slate-400 leading-snug">
            {currentTopic.description}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-emerald-600 dark:text-emerald-400 mr-1">
              Đã thuộc: {learnedCount}/{currentWords.length}
            </span>

            <QuickAccentSwitch />

            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg font-semibold">
              <span className="text-[11px] text-slate-500 mr-0.5">Tốc độ:</span>
              {[0.75, 0.9, 1.0].map((r) => (
                <button
                  key={r}
                  onClick={() => setSpeechRate(r)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                    speechRate === r
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>

            <button
              onClick={() => {
                setHideMeaning((v) => !v);
                setRevealedWordIds({});
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold cursor-pointer"
            >
              {hideMeaning ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {hideMeaning ? 'Hiện nghĩa' : 'Ẩn nghĩa tự dò'}
            </button>

            <button
              onClick={handleSaveAllToSRS}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Lưu cả chủ đề vào Kho SRS
            </button>
          </div>
        </div>
      </div>

      {/* Máy tách cụm & đọc Số – Giờ – Ngày – Năm trực quan */}
      {activeLabMode && (
        <NumberReaderLab defaultMode={activeLabMode} speechRate={speechRate} />
      )}

      {/* Hộp Mẹo cách đọc & Quy tắc dùng nhanh */}
      {currentTopic.readingTips && currentTopic.readingTips.length > 0 && (
        <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60 overflow-hidden">
          <button
            onClick={() => setShowTips((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-amber-100/50 dark:hover:bg-amber-950/40 transition-colors"
          >
            <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
              Mẹo cách đọc & Quy tắc dùng nhanh ({currentTopic.readingTips.length} mẹo)
            </span>
            {showTips ? (
              <ChevronUp className="w-4 h-4 text-amber-700 dark:text-amber-300" />
            ) : (
              <ChevronDown className="w-4 h-4 text-amber-700 dark:text-amber-300" />
            )}
          </button>

          {showTips && (
            <div className="px-4 pb-4 grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {currentTopic.readingTips.map((tip, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-amber-200/70 dark:border-amber-900/50 space-y-1.5 text-xs"
                >
                  <p className="font-bold text-slate-900 dark:text-slate-100">{tip.title}</p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{tip.detail}</p>
                  {tip.example && (
                    <div className="pt-1 flex items-center justify-between gap-2 text-[11px] font-mono text-indigo-700 dark:text-indigo-300">
                      <span className="truncate sm:whitespace-normal">{tip.example}</span>
                      {tip.speakSample && (
                        <button
                          onClick={() => playWordAudio(tip.speakSample!)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-300 font-sans font-bold shrink-0 cursor-pointer"
                          title="Nghe đọc mẫu ví dụ này"
                        >
                          <Volume2 className="w-3 h-3" /> Nghe
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Lưới thẻ từ vựng */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {currentWords.map((item) => {
          const isLearned = state.learnedTopicWordIds.includes(item.id);
          const showMeaning = !hideMeaning || Boolean(revealedWordIds[item.id]);
          const cleanSpeakWord = getCleanSpeakText(item);

          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-2.5 transition-all ${
                isLearned
                  ? 'border-emerald-300 dark:border-emerald-800'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-extrabold text-slate-900 dark:text-white">
                      {item.word}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {item.partOfSpeech}
                    </span>
                  </div>
                  {item.ipa && (
                    <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                      {item.ipa}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => playWordAudio(cleanSpeakWord)}
                    className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 cursor-pointer"
                    title="Nghe phát âm từ này"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleToggleLearned(item.id)}
                    className={`p-2 rounded-xl cursor-pointer ${
                      isLearned
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-emerald-600'
                    }`}
                    title={isLearned ? 'Đã thuộc (bấm để bỏ)' : 'Đánh dấu đã thuộc'}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {showMeaning ? (
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  {item.meaningVi}
                </p>
              ) : (
                <button
                  onClick={() => setRevealedWordIds((prev) => ({ ...prev, [item.id]: true }))}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Bấm để xem nghĩa tiếng Việt
                </button>
              )}

              {item.exampleEn && (
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-slate-700 dark:text-slate-200">
                      {item.exampleEn}
                    </p>
                    <button
                      onClick={() => playWordAudio(item.exampleEn)}
                      className="text-indigo-500 hover:text-indigo-700 shrink-0 cursor-pointer"
                      title="Nghe câu ví dụ"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {showMeaning && item.exampleVi && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.exampleVi}
                    </p>
                  )}
                </div>
              )}

              <div className="pt-1 flex justify-end">
                <button
                  onClick={() =>
                    addVocab({
                      word: cleanSpeakWord,
                      ipa: item.ipa,
                      partOfSpeech: item.partOfSpeech,
                      meaningVi: item.meaningVi,
                      exampleEn: item.exampleEn,
                      exampleVi: item.exampleVi,
                      tags: [currentTopic.title.split('(')[0].trim()],
                      sourceContext: `Từ vựng chủ đề: ${currentTopic.title}`,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Lưu vào Kho SRS
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
