import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  Search,
  Plus,
  Sparkles,
  Trash2,
  RotateCw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BookOpen,
  LayoutGrid,
  Layers,
  Headphones,
  FileText,
  ListChecks,
  Loader2,
  X,
  ArrowRight,
  Wand2,
  CheckSquare,
  Square,
  Zap,
  Play,
  Shuffle,
  Filter,
} from 'lucide-react';
import { useApp, type NewVocabInput } from '../context/AppContext';
import type { SRSRating, SRSStatus, VocabItem } from '../types';
import { isDueToday, speakEnglish, stopAllAudio } from '../utils/audio';
import {
  enrichSingleWord,
  enrichVocabBatch,
  parseSmartVocabLines,
  type SmartDraftItem,
} from '../utils/smartEnrich';
import { VocabTopicsPanel } from './VocabTopicsPanel';

type VocabSubTab = 'library' | 'topics' | 'review' | 'add' | 'bulk';
type ReviewMode = 'flashcard' | 'quiz' | 'dictation' | 'context';
type ReviewScope = 'due' | SRSStatus | 'all';
type QuizDirection = 'en-vi' | 'vi-en';
type CheckResult = 'idle' | 'correct' | 'wrong';
type NullableVocab = VocabItem | null;
type NullableString = string | null;

interface VocabSectionProps {
  initialSubTab?: VocabSubTab;
  onSubTabConsumed?: () => void;
}

const STATUS_META: Record<SRSStatus, { label: string; className: string }> = {
  new: { label: 'Mới học', className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300' },
  learning: { label: 'Đang ôn', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  forgotten: { label: 'Hay quên', className: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  mastered: { label: 'Đã thuộc', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
};

const REVIEW_SCOPE_OPTIONS: {
  id: ReviewScope;
  label: string;
  hint: string;
  activeBadgeClass: string;
}[] = [
  {
    id: 'due',
    label: 'Đến hạn SRS',
    hint: 'Khuyên dùng hằng ngày',
    activeBadgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  {
    id: 'new',
    label: 'Mới học',
    hint: 'Từ mới nạp chưa ôn',
    activeBadgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  {
    id: 'forgotten',
    label: 'Hay quên',
    hint: 'Dập dứt điểm từ yếu',
    activeBadgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  {
    id: 'learning',
    label: 'Đang ôn',
    hint: 'Củng cố trí nhớ',
    activeBadgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  {
    id: 'mastered',
    label: 'Đã thuộc',
    hint: 'Rà lại tránh rơi rụng',
    activeBadgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  {
    id: 'all',
    label: 'Toàn bộ kho',
    hint: 'Ôn tổng hợp mọi trạng thái',
    activeBadgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
];

const SMART_PLACEHOLDER_SAMPLE = `1. tentative
2. mitigate - giảm nhẹ, làm dịu bớt
3. proficient: thành thạo, giỏi
4. itinerary | lịch trình chuyến đi
5. consecutive, renewable`;

function normalizeAnswer(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function matchesScope(item: VocabItem, scope: ReviewScope): boolean {
  if (scope === 'all') return true;
  if (scope === 'due') {
    return item.srs.status === 'forgotten' || isDueToday(item.srs.nextReviewDate);
  }
  return item.srs.status === scope;
}

export function VocabSection({ initialSubTab, onSubTabConsumed }: VocabSectionProps) {
  const {
    data,
    setActiveTab,
    addVocab,
    bulkAddVocab,
    deleteVocab,
    reviewVocab,
    recordExerciseDone,
    showToast,
  } = useApp();

  const [subTab, setSubTab] = useState<VocabSubTab>(initialSubTab || 'library');

  // Library state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReviewScope>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [selectedWord, setSelectedWord] = useState<NullableVocab>(null);

  // Add single word state
  const [form, setForm] = useState({
    word: '',
    ipa: '',
    partOfSpeech: 'verb',
    meaningVi: '',
    exampleEn: '',
    exampleVi: '',
    audioUrl: '',
    wordFamily: '',
    collocations: '',
    confusingNotes: '',
    tags: 'TOEIC',
  });
  const [isLookingUp, setIsLookingUp] = useState(false);

  // Smart Bulk Import state
  const [bulkText, setBulkText] = useState(SMART_PLACEHOLDER_SAMPLE);
  const [smartDrafts, setSmartDrafts] = useState<SmartDraftItem[]>([]);
  const [isEnriching, setIsEnriching] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState({ done: 0, total: 0, label: '' });

  // Review setup state
  const [reviewScope, setReviewScope] = useState<ReviewScope>('due');
  const [reviewTag, setReviewTag] = useState<string>('all');
  const [reviewSearchQuery, setReviewSearchQuery] = useState<string>('');
  const [shuffleCards, setShuffleCards] = useState<boolean>(true);
  const [updateSrsOnReview, setUpdateSrsOnReview] = useState<boolean>(true);

  // Review session state
  const [reviewMode, setReviewMode] = useState<ReviewMode>('flashcard');
  const [quizDirection, setQuizDirection] = useState<QuizDirection>('en-vi');
  const [sessionQueue, setSessionQueue] = useState<VocabItem[]>([]);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionStats, setSessionStats] = useState({ correct: 0, again: 0 });
  const [sessionLabel, setSessionLabel] = useState('');

  // Mode-specific interaction states
  const [isFlipped, setIsFlipped] = useState(false);
  const [typedInput, setTypedInput] = useState('');
  const [hintCount, setHintCount] = useState(0);
  const [checkResult, setCheckResult] = useState<CheckResult>('idle');
  const [selectedChoice, setSelectedChoice] = useState<NullableString>(null);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
      if (initialSubTab === 'review') {
        setReviewScope('due');
        setReviewTag('all');
        setReviewSearchQuery('');
      }
      onSubTabConsumed?.();
    }
  }, [initialSubTab, onSubTabConsumed]);

  useEffect(() => {
    return () => stopAllAudio();
  }, []);

  const existingWordsLower = useMemo(
    () => new Set(data.vocabList.map((v) => v.word.toLowerCase())),
    [data.vocabList]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    data.vocabList.forEach((v) => v.tags.forEach((t) => set.add(t)));
    return Array.from(set);
  }, [data.vocabList]);

  const dueWords = useMemo(() => {
    return data.vocabList
      .filter((v) => matchesScope(v, 'due'))
      .sort((a, b) => {
        if (a.srs.status === 'forgotten' && b.srs.status !== 'forgotten') return -1;
        if (b.srs.status === 'forgotten' && a.srs.status !== 'forgotten') return 1;
        return a.srs.nextReviewDate.localeCompare(b.srs.nextReviewDate);
      });
  }, [data.vocabList]);

  const filteredVocab = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.vocabList.filter((v) => {
      if (!matchesScope(v, statusFilter)) return false;
      if (tagFilter !== 'all' && !v.tags.includes(tagFilter)) return false;
      if (q) {
        return (
          v.word.toLowerCase().includes(q) ||
          v.meaningVi.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [data.vocabList, search, statusFilter, tagFilter]);

  const reviewBaseByTagAndSearch = useMemo(() => {
    const q = reviewSearchQuery.trim().toLowerCase();
    return data.vocabList.filter((v) => {
      if (reviewTag !== 'all' && !v.tags.includes(reviewTag)) return false;
      if (q) {
        return (
          v.word.toLowerCase().includes(q) ||
          v.meaningVi.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [data.vocabList, reviewTag, reviewSearchQuery]);

  const reviewScopeCounts = useMemo<Record<ReviewScope, number>>(() => {
    return {
      due: reviewBaseByTagAndSearch.filter((v) => matchesScope(v, 'due')).length,
      new: reviewBaseByTagAndSearch.filter((v) => v.srs.status === 'new').length,
      forgotten: reviewBaseByTagAndSearch.filter((v) => v.srs.status === 'forgotten').length,
      learning: reviewBaseByTagAndSearch.filter((v) => v.srs.status === 'learning').length,
      mastered: reviewBaseByTagAndSearch.filter((v) => v.srs.status === 'mastered').length,
      all: reviewBaseByTagAndSearch.length,
    };
  }, [reviewBaseByTagAndSearch]);

  const reviewPool = useMemo(() => {
    return reviewBaseByTagAndSearch
      .filter((v) => matchesScope(v, reviewScope))
      .sort((a, b) => {
        if (a.srs.status === 'forgotten' && b.srs.status !== 'forgotten') return -1;
        if (b.srs.status === 'forgotten' && a.srs.status !== 'forgotten') return 1;
        return a.srs.nextReviewDate.localeCompare(b.srs.nextReviewDate);
      });
  }, [reviewBaseByTagAndSearch, reviewScope]);

  const parsedLinesCount = useMemo(() => parseSmartVocabLines(bulkText).length, [bulkText]);
  const hasGeminiKey = Boolean(data.settings.geminiApiKey.trim());

  const playWord = (item: { word: string; audioUrl?: string }, forceTTS = false) => {
    speakEnglish({
      text: item.word,
      audioUrl: item.audioUrl,
      accent: data.settings.voiceAccent,
      rate: data.settings.speechRate,
      forceTTS,
    });
  };

  const playSentence = (sentence: string) => {
    speakEnglish({
      text: sentence,
      accent: data.settings.voiceAccent,
      rate: data.settings.speechRate,
      forceTTS: true,
    });
  };

  const handleReviewCurrentLibraryFilter = () => {
    if (filteredVocab.length === 0) {
      showToast('Nhóm đang lọc chưa có từ nào để ôn.', 'info');
      return;
    }
    setReviewScope(statusFilter);
    setReviewTag(tagFilter);
    setReviewSearchQuery(search.trim());
    setSessionActive(false);
    setSubTab('review');
    showToast(`Đã nạp ${filteredVocab.length} từ đang lọc sang khu vực Ôn tập!`);
  };

  const handleAutoLookup = async () => {
    if (!form.word.trim()) {
      showToast('Hãy nhập từ tiếng Anh trước khi tra tự động.', 'info');
      return;
    }
    setIsLookingUp(true);
    const enriched = await enrichSingleWord(form.word, form.meaningVi, data.settings.geminiApiKey);
    setIsLookingUp(false);

    if (!enriched) {
      showToast('Không tìm thấy trên từ điển tự động — bạn có thể tự nhập tay nhé.', 'info');
      return;
    }
    setForm((prev) => ({
      ...prev,
      ipa: enriched.ipa || prev.ipa,
      partOfSpeech: enriched.partOfSpeech || prev.partOfSpeech,
      meaningVi: prev.meaningVi.trim() || enriched.meaningVi || prev.meaningVi,
      exampleEn: prev.exampleEn.trim() || enriched.exampleEn || prev.exampleEn,
      exampleVi: prev.exampleVi.trim() || enriched.exampleVi || prev.exampleVi,
      audioUrl: enriched.audioUrl || prev.audioUrl,
      wordFamily:
        prev.wordFamily.trim() ||
        (enriched.wordFamily.length > 0 ? enriched.wordFamily.join(', ') : ''),
      collocations:
        prev.collocations.trim() ||
        (enriched.collocations.length > 0 ? enriched.collocations.join(', ') : ''),
      confusingNotes: prev.confusingNotes.trim() || enriched.confusingNotes || '',
      tags: enriched.tags.length > 0 ? enriched.tags.join(', ') : prev.tags,
    }));

    showToast(
      enriched.enrichedBy === 'gemini'
        ? 'Gia sư AI đã điền trọn bộ nghĩa, IPA, ví dụ & họ từ!'
        : 'Đã tự điền nghĩa tiếng Việt, IPA, ví dụ và giọng đọc!'
    );
    playWord({ word: form.word, audioUrl: enriched.audioUrl });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.word.trim() || !form.meaningVi.trim()) {
      showToast('Vui lòng nhập ít nhất Từ tiếng Anh và Nghĩa tiếng Việt.', 'error');
      return;
    }
    const ok = addVocab({
      word: form.word,
      ipa: form.ipa,
      partOfSpeech: form.partOfSpeech,
      meaningVi: form.meaningVi,
      exampleEn: form.exampleEn,
      exampleVi: form.exampleVi,
      audioUrl: form.audioUrl || undefined,
      wordFamily: form.wordFamily
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      collocations: form.collocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      confusingNotes: form.confusingNotes,
      tags: form.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    if (ok) {
      setForm({
        word: '',
        ipa: '',
        partOfSpeech: 'verb',
        meaningVi: '',
        exampleEn: '',
        exampleVi: '',
        audioUrl: '',
        wordFamily: '',
        collocations: '',
        confusingNotes: '',
        tags: 'TOEIC',
      });
    }
  };

  const handleRunSmartEnrich = async () => {
    const parsed = parseSmartVocabLines(bulkText);
    if (parsed.length === 0) {
      showToast('Hãy dán ít nhất 1 từ tiếng Anh vào ô bên trên.', 'error');
      return;
    }
    if (parsed.length > 40) {
      showToast('Nên nạp tối đa 40 từ mỗi đợt để tra cứu nhanh và chính xác nhất nhé!', 'info');
    }
    const batch = parsed.slice(0, 40);
    setIsEnriching(true);
    setEnrichProgress({ done: 0, total: batch.length, label: 'Đang khởi chạy...' });

    const { drafts, usedEngine } = await enrichVocabBatch(
      batch,
      existingWordsLower,
      data.settings.geminiApiKey,
      (done, total, label) => setEnrichProgress({ done, total, label })
    );

    setSmartDrafts(drafts);
    setIsEnriching(false);
    showToast(
      usedEngine === 'gemini'
        ? `Gia sư AI đã phân tích & dịch sát ${drafts.length} từ! Kiểm tra lại rồi bấm Lưu nhé.`
        : `Đã tự điền IPA, nghĩa & âm thanh cho ${drafts.length} từ! Bạn có thể sửa lại nghĩa trước khi lưu.`
    );
  };

  const handleQuickParseNoApi = () => {
    const parsed = parseSmartVocabLines(bulkText);
    if (parsed.length === 0) {
      showToast('Chưa nhận diện được từ nào trong ô nhập.', 'error');
      return;
    }
    const drafts: SmartDraftItem[] = parsed.map((item, idx) => ({
      tempId: `manual-${Date.now()}-${idx}`,
      selected: !existingWordsLower.has(item.word.toLowerCase()),
      word: item.word,
      meaningVi: item.meaningVi,
      partOfSpeech: item.partOfSpeech || 'noun',
      ipa: item.ipa,
      exampleEn: item.exampleEn,
      exampleVi: item.exampleVi,
      wordFamily: [],
      collocations: [],
      confusingNotes: '',
      tags: ['TOEIC'],
      meaningProvidedByUser: Boolean(item.meaningVi),
      enrichedBy: 'manual',
    }));
    setSmartDrafts(drafts);
    showToast(`Đã tách nhanh ${drafts.length} từ ra bảng chỉnh sửa.`);
  };

  const updateDraft = (tempId: string, patch: Partial<SmartDraftItem>) => {
    setSmartDrafts((prev) =>
      prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d))
    );
  };

  const removeDraftRow = (tempId: string) => {
    setSmartDrafts((prev) => prev.filter((d) => d.tempId !== tempId));
  };

  const selectedValidDrafts = useMemo(
    () => smartDrafts.filter((d) => d.selected && d.word.trim() && d.meaningVi.trim()),
    [smartDrafts]
  );

  const handleSaveSmartDrafts = () => {
    if (selectedValidDrafts.length === 0) {
      showToast('Chưa có từ nào được chọn có đủ cả Từ tiếng Anh và Nghĩa tiếng Việt.', 'error');
      return;
    }
    const toImport: NewVocabInput[] = selectedValidDrafts.map((d) => ({
      word: d.word,
      meaningVi: d.meaningVi,
      partOfSpeech: d.partOfSpeech || 'noun',
      ipa: d.ipa,
      exampleEn: d.exampleEn,
      exampleVi: d.exampleVi,
      audioUrl: d.audioUrl,
      wordFamily: d.wordFamily,
      collocations: d.collocations,
      confusingNotes: d.confusingNotes,
      tags: d.tags.length > 0 ? d.tags : ['TOEIC'],
    }));
    const added = bulkAddVocab(toImport);
    if (added > 0) {
      setSmartDrafts([]);
      setBulkText('');
      setStatusFilter('new');
      setTagFilter('all');
      setSearch('');
      setSubTab('library');
    }
  };

  // Review session logic
  const currentCard = sessionQueue[sessionIndex];

  const resetCardInteraction = () => {
    setIsFlipped(false);
    setTypedInput('');
    setHintCount(0);
    setCheckResult('idle');
    setSelectedChoice(null);
  };

  const startReviewSession = (limit: number | 'all') => {
    if (reviewPool.length === 0) {
      showToast('Nhóm trạng thái/chủ đề bạn chọn hiện chưa có từ nào.', 'info');
      return;
    }
    const prepared = shuffleCards ? shuffleArray(reviewPool) : [...reviewPool];
    const queue = limit === 'all' ? prepared : prepared.slice(0, limit);
    const scopeName = REVIEW_SCOPE_OPTIONS.find((o) => o.id === reviewScope)?.label || 'Ôn tập';
    const tagPart = reviewTag !== 'all' ? ` • #${reviewTag}` : '';

    setSessionLabel(`${scopeName}${tagPart}`);
    setSessionQueue(queue);
    setSessionIndex(0);
    setSessionDone(false);
    setSessionActive(true);
    setSessionStats({ correct: 0, again: 0 });
    resetCardInteraction();
  };

  useEffect(() => {
    if (!sessionActive || sessionDone || !currentCard) return;
    if (reviewMode === 'dictation' || (reviewMode === 'flashcard' && data.settings.autoPlayAudio)) {
      playWord(currentCard);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionActive, sessionDone, sessionIndex, reviewMode]);

  const advanceOrRequeue = (rating: SRSRating) => {
    if (!currentCard) return;

    if (updateSrsOnReview) {
      reviewVocab(currentCard.id, rating);
    } else {
      recordExerciseDone(1);
    }

    if (rating === 'again') {
      setSessionStats((s) => ({ ...s, again: s.again + 1 }));
      setSessionQueue((prev) => [...prev, currentCard]);
    } else {
      setSessionStats((s) => ({ ...s, correct: s.correct + 1 }));
    }

    const nextIdx = sessionIndex + 1;
    const totalAfter = rating === 'again' ? sessionQueue.length + 1 : sessionQueue.length;
    if (nextIdx >= totalAfter) {
      setSessionDone(true);
    } else {
      setSessionIndex(nextIdx);
      resetCardInteraction();
    }
  };

  useEffect(() => {
    if (!sessionActive || sessionDone || reviewMode !== 'flashcard' || !currentCard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key.toLowerCase() === 'r') {
        playWord(currentCard);
      } else if (isFlipped) {
        if (e.key === '1') advanceOrRequeue('again');
        else if (e.key === '2') advanceOrRequeue('hard');
        else if (e.key === '3') advanceOrRequeue('good');
        else if (e.key === '4') advanceOrRequeue('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionActive, sessionDone, reviewMode, currentCard, isFlipped, sessionIndex, sessionQueue.length]);

  const quizChoices = useMemo(() => {
    if (!currentCard || reviewMode !== 'quiz') return [];
    const others = data.vocabList.filter((v) => v.id !== currentCard.id);
    const shuffledOthers = shuffleArray(others).slice(0, 3);
    const fallbackDistractors = [
      { id: 'fb-1', word: 'schedule', meaningVi: 'lịch trình, kế hoạch' },
      { id: 'fb-2', word: 'invoice', meaningVi: 'hóa đơn thanh toán' },
      { id: 'fb-3', word: 'brochure', meaningVi: 'tờ rơi quảng cáo' },
    ];
    const pool = [
      {
        id: currentCard.id,
        label: quizDirection === 'en-vi' ? currentCard.meaningVi : currentCard.word,
        isCorrect: true,
      },
      ...shuffledOthers.map((o) => ({
        id: o.id,
        label: quizDirection === 'en-vi' ? o.meaningVi : o.word,
        isCorrect: false,
      })),
    ];
    let fbIdx = 0;
    while (pool.length < 4 && fbIdx < fallbackDistractors.length) {
      const fb = fallbackDistractors[fbIdx++];
      pool.push({
        id: fb.id,
        label: quizDirection === 'en-vi' ? fb.meaningVi : fb.word,
        isCorrect: false,
      });
    }
    return shuffleArray(pool);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCard?.id, sessionIndex, reviewMode, quizDirection]);

  const handleQuizSelect = (choiceId: string, isCorrect: boolean) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(choiceId);
    setCheckResult(isCorrect ? 'correct' : 'wrong');
    if (currentCard) playWord(currentCard);
  };

  const handleCheckTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || checkResult !== 'idle') return;
    const ok = normalizeAnswer(typedInput) === normalizeAnswer(currentCard.word);
    setCheckResult(ok ? 'correct' : 'wrong');
    if (ok) playWord(currentCard);
  };

  const getContextPrompt = (item: VocabItem): { hasContext: boolean; masked: string } => {
    if (!item.exampleEn) return { hasContext: false, masked: '' };
    const regex = new RegExp(`\\b${item.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-z]*\\b`, 'i');
    if (regex.test(item.exampleEn)) {
      return { hasContext: true, masked: item.exampleEn.replace(regex, '________') };
    }
    return { hasContext: false, masked: item.exampleEn };
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Từ vựng & SRS Chống Quên</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Học theo chủ đề nền tảng & chuyên ngành IT, nạp từ hàng loạt và ôn tập chống quên chủ động.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
          {(
            [
              { id: 'library', label: 'Kho từ', icon: BookOpen },
              { id: 'topics', label: 'Theo chủ đề', icon: LayoutGrid },
              { id: 'review', label: `Ôn tập (${dueWords.length})`, icon: Layers },
              { id: 'bulk', label: 'Nạp thông minh', icon: Wand2 },
              { id: 'add', label: 'Thêm lẻ', icon: Plus },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  stopAllAudio();
                  setSubTab(tab.id);
                }}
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

      {/* SUB-TAB 1: LIBRARY (Giao diện thẻ mới sắc nét) */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm từ tiếng Anh, nghĩa tiếng Việt hoặc thẻ chủ đề..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex flex-wrap sm:flex-nowrap gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReviewScope)}
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="all">Mọi trạng thái ({data.vocabList.length})</option>
                <option value="due">Đến hạn hôm nay ({dueWords.length})</option>
                <option value="new">
                  Mới học ({data.vocabList.filter((v) => v.srs.status === 'new').length})
                </option>
                <option value="forgotten">
                  Hay quên ({data.vocabList.filter((v) => v.srs.status === 'forgotten').length})
                </option>
                <option value="learning">
                  Đang ôn ({data.vocabList.filter((v) => v.srs.status === 'learning').length})
                </option>
                <option value="mastered">
                  Đã thuộc ({data.vocabList.filter((v) => v.srs.status === 'mastered').length})
                </option>
              </select>

              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="all">Mọi chủ đề</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>

              <button
                onClick={handleReviewCurrentLibraryFilter}
                disabled={filteredVocab.length === 0}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5" />
                Ôn nhóm này ({filteredVocab.length})
              </button>
            </div>
          </div>

          {filteredVocab.length === 0 ? (
            <div className="text-center py-14 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700">
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Không tìm thấy từ vựng phù hợp với bộ lọc hiện tại.
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => setSubTab('topics')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Học từ theo chủ đề
                </button>
                <button
                  onClick={() => setSubTab('bulk')}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  + Nạp từ thông minh ngay
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredVocab.map((item) => {
                const statusInfo = STATUS_META[item.srs.status];
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedWord(item)}
                    className={`p-4 rounded-2xl bg-white dark:bg-slate-900 border hover:border-indigo-400 dark:hover:border-indigo-500 flex flex-col justify-between gap-3 transition-all cursor-pointer group ${
                      item.srs.status === 'mastered'
                        ? 'border-emerald-300/80 dark:border-emerald-800/80'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                              {item.word}
                            </h3>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                              {item.partOfSpeech}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${statusInfo.className}`}
                            >
                              {statusInfo.label}
                            </span>
                          </div>
                          {item.ipa && (
                            <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400 mt-0.5">
                              {item.ipa}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              playWord(item);
                            }}
                            title="Nghe phát âm"
                            className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteVocab(item.id);
                            }}
                            title="Xóa từ"
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        {item.meaningVi}
                      </p>

                      {item.exampleEn && (
                        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 space-y-1 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-slate-700 dark:text-slate-200 leading-snug">
                              {item.exampleEn}
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                playSentence(item.exampleEn);
                              }}
                              title="Nghe câu ví dụ"
                              className="text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {item.exampleVi && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {item.exampleVi}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
                      <div className="flex flex-wrap gap-1">
                        {item.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                      <span className="shrink-0">Ôn lại: {item.srs.nextReviewDate}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: TỪ VỰNG THEO CHỦ ĐỀ (IT & CƠ BẢN HẰNG NGÀY) */}
      {subTab === 'topics' && <VocabTopicsPanel />}

      {/* Word Detail Modal */}
      {selectedWord && (
        <div
          onClick={() => setSelectedWord(null)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h3 className="text-2xl font-bold">{selectedWord.word}</h3>
                  <span className="text-sm italic text-slate-500">({selectedWord.partOfSpeech})</span>
                </div>
                {selectedWord.ipa && (
                  <p className="font-mono text-sm text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {selectedWord.ipa}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => playWord(selectedWord)}
                  className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedWord(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40">
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase">
                Nghĩa tiếng Việt
              </p>
              <p className="text-base font-bold mt-0.5">{selectedWord.meaningVi}</p>
            </div>

            {selectedWord.exampleEn && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 uppercase">Ví dụ ngữ cảnh</p>
                  <button
                    onClick={() => playSentence(selectedWord.exampleEn)}
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-medium cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Nghe câu
                  </button>
                </div>
                <p className="text-sm font-medium">{selectedWord.exampleEn}</p>
                {selectedWord.exampleVi && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selectedWord.exampleVi}</p>
                )}
              </div>
            )}

            {selectedWord.wordFamily.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
                  Họ từ (Word Family)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedWord.wordFamily.map((wf) => (
                    <span
                      key={wf}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800"
                    >
                      {wf}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedWord.collocations.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
                  Cụm từ đi kèm (Collocations)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedWord.collocations.map((col) => (
                    <span
                      key={col}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedWord.confusingNotes && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
                <p className="text-xs font-bold text-amber-800 dark:text-amber-300 mb-0.5">
                  Lưu ý dễ nhầm / Mẹo TOEIC
                </p>
                <p className="text-xs text-amber-900 dark:text-amber-200">
                  {selectedWord.confusingNotes}
                </p>
              </div>
            )}

            {selectedWord.userSentences.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">Câu bạn đã tự đặt</p>
                <div className="space-y-2">
                  {selectedWord.userSentences.map((s) => (
                    <div key={s.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 text-xs">
                      <p className="font-medium">{s.text}</p>
                      {s.aiFeedback && (
                        <p className="text-indigo-600 dark:text-indigo-400 mt-1">{s.aiFeedback}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REVIEW HUB & 4 STUDY MODES */}
      {subTab === 'review' && (
        <div className="space-y-5">
          {!sessionActive ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
              {/* BƯỚC 1: CHỌN NGUỒN TỪ THEO TRẠNG THÁI & CHỦ ĐỀ */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-base font-bold">1. Chọn nhóm trạng thái muốn ôn</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={reviewTag}
                      onChange={(e) => setReviewTag(e.target.value)}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      <option value="all">Mọi chủ đề</option>
                      {allTags.map((t) => (
                        <option key={t} value={t}>
                          Chủ đề: #{t}
                        </option>
                      ))}
                    </select>

                    {reviewSearchQuery && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium">
                        Từ khóa: "{reviewSearchQuery}"
                        <button
                          onClick={() => setReviewSearchQuery('')}
                          title="Bỏ lọc từ khóa"
                          className="hover:text-rose-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {REVIEW_SCOPE_OPTIONS.map((opt) => {
                    const count = reviewScopeCounts[opt.id];
                    const selected = reviewScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => setReviewScope(opt.id)}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                          selected
                            ? 'nav-pill-active'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 hover:border-indigo-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-xs">{opt.label}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                              count > 0
                                ? opt.activeBadgeClass
                                : 'bg-slate-200/70 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
                            }`}
                          >
                            {count}
                          </span>
                        </div>
                        <p className="text-[10px] opacity-75 mt-1 line-clamp-1">{opt.hint}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* BƯỚC 2: CHỌN CHẾ ĐỘ DÒ TỪ */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h3 className="text-base font-bold">2. Chọn kiểu dò bài</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {(
                    [
                      { id: 'flashcard', title: 'Flashcard lật thẻ', desc: 'Lật xem nghĩa, IPA, nghe loa & chấm SRS', icon: Layers },
                      { id: 'quiz', title: 'Trắc nghiệm phản xạ', desc: 'Chọn nhanh nghĩa Anh-Việt hoặc Việt-Anh', icon: ListChecks },
                      { id: 'dictation', title: 'Nghe & Chép từ', desc: 'Nghe phát âm và gõ chuẩn chính tả', icon: Headphones },
                      { id: 'context', title: 'Điền vào ngữ cảnh', desc: 'Nhớ từ qua câu ví dụ thực tế', icon: FileText },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = reviewMode === m.id;
                    const iconClass = active
                      ? 'w-5 h-5 mb-2 text-indigo-600 dark:text-indigo-400'
                      : 'w-5 h-5 mb-2 text-slate-400';
                    return (
                      <button
                        key={m.id}
                        onClick={() => setReviewMode(m.id)}
                        className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <Icon className={iconClass} />
                        <p className="font-bold text-sm">{m.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>

                {reviewMode === 'quiz' && (
                  <div className="flex items-center gap-3 text-sm pt-1">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Chiều dò bài:</span>
                    <button
                      onClick={() => setQuizDirection('en-vi')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        quizDirection === 'en-vi'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Anh → Việt
                    </button>
                    <button
                      onClick={() => setQuizDirection('vi-en')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        quizDirection === 'vi-en'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Việt → Anh
                    </button>
                  </div>
                )}
              </div>

              {/* BƯỚC 3: TÙY CHỌN & BẮT ĐẦU PHIÊN ÔN */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    3. Bắt đầu phiên ôn ({reviewPool.length} từ khả dụng trong nhóm đang chọn)
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={shuffleCards}
                        onChange={(e) => setShuffleCards(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <Shuffle className="w-3.5 h-3.5" /> Trộn ngẫu nhiên
                    </label>
                    <label
                      title="Bỏ tick nếu bạn chỉ muốn dợt nháp tự do mà không đổi ngày ôn SRS"
                      className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={updateSrsOnReview}
                        onChange={(e) => setUpdateSrsOnReview(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      Cập nhật trạng thái & lịch SRS
                    </label>
                  </div>
                </div>

                {reviewPool.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Nhóm <strong>{REVIEW_SCOPE_OPTIONS.find((o) => o.id === reviewScope)?.label}</strong>{' '}
                      hiện đang có 0 từ. Hãy chọn trạng thái khác hoặc nạp thêm từ mới.
                    </span>
                    <button
                      onClick={() => {
                        setReviewScope('all');
                        setReviewTag('all');
                        setReviewSearchQuery('');
                      }}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline cursor-pointer"
                    >
                      Chuyển sang Toàn bộ kho
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => startReviewSession(10)}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      Gói nhẹ 5 phút ({Math.min(10, reviewPool.length)} từ)
                    </button>
                    {reviewPool.length > 10 && (
                      <button
                        onClick={() => startReviewSession(15)}
                        className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold cursor-pointer"
                      >
                        Gói chuẩn ({Math.min(15, reviewPool.length)} từ)
                      </button>
                    )}
                    <button
                      onClick={() => startReviewSession('all')}
                      className="px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Ôn hết nhóm đang chọn ({reviewPool.length} từ)
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : sessionDone ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
              <h3 className="text-2xl font-bold">Hoàn thành phiên ôn tập!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {updateSrsOnReview
                  ? 'Lịch SRS và trạng thái từng từ đã tự động cập nhật (từ Mới học đã chuyển sang Đang ôn / Đã thuộc).'
                  : 'Bạn vừa hoàn thành phiên dợt nháp (lịch SRS gốc vẫn được giữ nguyên).'}
              </p>
              <div className="flex justify-center gap-6 py-2">
                <div>
                  <p className="text-2xl font-bold text-emerald-600">{sessionStats.correct}</p>
                  <p className="text-xs text-slate-500">Lượt nhớ tốt</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-rose-500">{sessionStats.again}</p>
                  <p className="text-xs text-slate-500">Lượt quên (đã lặp lại)</p>
                </div>
              </div>
              <button
                onClick={() => setSessionActive(false)}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
              >
                Quay lại chọn nhóm ôn
              </button>
            </div>
          ) : (
            currentCard && (
              <div className="max-w-2xl mx-auto space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold">
                      {sessionLabel}
                    </span>
                    <span>
                      Câu {sessionIndex + 1} / {sessionQueue.length}
                    </span>
                    {!updateSrsOnReview && (
                      <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[11px]">
                        Dợt nháp
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => {
                      stopAllAudio();
                      setSessionActive(false);
                    }}
                    className="text-rose-500 hover:underline cursor-pointer"
                  >
                    Thoát phiên ôn
                  </button>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${Math.round(((sessionIndex + 1) / sessionQueue.length) * 100)}%` }}
                  />
                </div>

                {/* MODE 1: FLASHCARD */}
                {reviewMode === 'flashcard' && (
                  <div className="space-y-4">
                    <div
                      onClick={() => setIsFlipped((f) => !f)}
                      className="min-h-[300px] p-7 rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-indigo-400 shadow-sm flex flex-col justify-between cursor-pointer transition-all"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              STATUS_META[currentCard.srs.status].className
                            }`}
                          >
                            {STATUS_META[currentCard.srs.status].label}
                          </span>
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            {isFlipped ? 'Mặt sau' : 'Bấm lật (Space)'}
                          </span>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            playWord(currentCard);
                          }}
                          title="Nghe lại (R)"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> Nghe (R)
                        </button>
                      </div>

                      {!isFlipped ? (
                        <div className="text-center py-10">
                          <h3 className="text-4xl font-extrabold tracking-tight">{currentCard.word}</h3>
                          <p className="text-sm font-mono text-indigo-600 dark:text-indigo-400 mt-2">
                            {currentCard.ipa}{' '}
                            <span className="italic text-slate-400">({currentCard.partOfSpeech})</span>
                          </p>
                          <p className="text-xs text-slate-400 mt-6 inline-flex items-center gap-1">
                            <RotateCw className="w-3.5 h-3.5" /> Nhấn vào thẻ hoặc phím Space để xem nghĩa
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4 py-4">
                          <div className="text-center">
                            <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                              {currentCard.meaningVi}
                            </p>
                            <p className="text-sm text-slate-500 mt-1">
                              {currentCard.word} {currentCard.ipa}
                            </p>
                          </div>
                          {currentCard.exampleEn && (
                            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 text-sm space-y-1">
                              <p className="font-medium">"{currentCard.exampleEn}"</p>
                              {currentCard.exampleVi && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {currentCard.exampleVi}
                                </p>
                              )}
                            </div>
                          )}
                          {currentCard.confusingNotes && (
                            <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-lg">
                              Mẹo nhớ: {currentCard.confusingNotes}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="text-center text-[11px] text-slate-400">
                        {currentCard.wordFamily.length > 0 && isFlipped
                          ? `Họ từ: ${currentCard.wordFamily.join(' • ')}`
                          : ' '}
                      </div>
                    </div>

                    {isFlipped && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <button
                          onClick={() => advanceOrRequeue('again')}
                          className="p-3 rounded-xl bg-rose-100 hover:bg-rose-200 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-center cursor-pointer"
                        >
                          <p className="font-bold text-sm">Quên (1)</p>
                          <p className="text-[11px] opacity-80">Lặp lại ngay</p>
                        </button>
                        <button
                          onClick={() => advanceOrRequeue('hard')}
                          className="p-3 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-center cursor-pointer"
                        >
                          <p className="font-bold text-sm">Khó (2)</p>
                          <p className="text-[11px] opacity-80">1 ngày sau</p>
                        </button>
                        <button
                          onClick={() => advanceOrRequeue('good')}
                          className="p-3 rounded-xl bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-center cursor-pointer"
                        >
                          <p className="font-bold text-sm">Tốt (3)</p>
                          <p className="text-[11px] opacity-80">3+ ngày sau</p>
                        </button>
                        <button
                          onClick={() => advanceOrRequeue('easy')}
                          className="p-3 rounded-xl bg-sky-100 hover:bg-sky-200 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 text-center cursor-pointer"
                        >
                          <p className="font-bold text-sm">Dễ (4)</p>
                          <p className="text-[11px] opacity-80">7+ ngày sau</p>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* MODE 2: MULTIPLE CHOICE */}
                {reviewMode === 'quiz' && (
                  <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                    <div className="text-center space-y-2 py-2">
                      <span className="text-xs font-semibold uppercase text-slate-400">
                        {quizDirection === 'en-vi'
                          ? 'Chọn nghĩa tiếng Việt đúng'
                          : 'Chọn từ tiếng Anh tương ứng'}
                      </span>
                      <h3 className="text-3xl font-bold">
                        {quizDirection === 'en-vi' ? currentCard.word : currentCard.meaningVi}
                      </h3>
                      {quizDirection === 'en-vi' && (
                        <button
                          onClick={() => playWord(currentCard)}
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> {currentCard.ipa || 'Nghe phát âm'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {quizChoices.map((choice) => {
                        let style =
                          'border-slate-200 dark:border-slate-700 hover:border-indigo-400 bg-slate-50/50 dark:bg-slate-800/40';
                        if (selectedChoice !== null) {
                          if (choice.isCorrect) {
                            style =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200';
                          } else if (choice.id === selectedChoice) {
                            style =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200';
                          }
                        }
                        return (
                          <button
                            key={choice.id}
                            onClick={() => handleQuizSelect(choice.id, choice.isCorrect)}
                            className={`p-4 rounded-xl border-2 text-left font-medium text-sm transition-all cursor-pointer ${style}`}
                          >
                            {choice.label}
                          </button>
                        );
                      })}
                    </div>

                    {checkResult !== 'idle' && (
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                        <span
                          className={`text-sm font-bold inline-flex items-center gap-1.5 ${
                            checkResult === 'correct' ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {checkResult === 'correct' ? (
                            <>
                              <CheckCircle2 className="w-4 h-4" /> Chính xác!
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4" /> Chưa đúng — từ này sẽ được lặp lại.
                            </>
                          )}
                        </span>
                        <button
                          onClick={() => advanceOrRequeue(checkResult === 'correct' ? 'good' : 'again')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                        >
                          Tiếp theo <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* MODE 3 & 4: DICTATION & FILL IN CONTEXT */}
                {(reviewMode === 'dictation' || reviewMode === 'context') && (
                  <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
                    {reviewMode === 'dictation' ? (
                      <div className="text-center space-y-3 py-2">
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Nghe phát âm và gõ lại đúng chính tả
                        </span>
                        <div className="flex justify-center gap-3">
                          <button
                            onClick={() => playWord(currentCard)}
                            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer shadow-sm"
                          >
                            <Volume2 className="w-5 h-5" /> Nghe từ
                          </button>
                          <button
                            onClick={() =>
                              speakEnglish({
                                text: currentCard.word,
                                accent: data.settings.voiceAccent,
                                rate: 0.75,
                                forceTTS: true,
                              })
                            }
                            className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-medium cursor-pointer"
                          >
                            Nghe chậm 0.75x
                          </button>
                        </div>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          Nghĩa gợi ý:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {currentCard.meaningVi}
                          </strong>
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 py-2">
                        <span className="text-xs font-semibold uppercase text-slate-400">
                          Điền từ phù hợp vào chỗ trống
                        </span>
                        {(() => {
                          const ctx = getContextPrompt(currentCard);
                          return ctx.hasContext ? (
                            <p className="text-lg font-semibold leading-relaxed">{ctx.masked}</p>
                          ) : (
                            <p className="text-base font-semibold">
                              Từ tiếng Anh có nghĩa:{' '}
                              <span className="text-indigo-600">"{currentCard.meaningVi}"</span>
                            </p>
                          );
                        })()}
                        {currentCard.exampleVi && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Dịch: {currentCard.exampleVi}
                          </p>
                        )}
                      </div>
                    )}

                    {hintCount > 0 && checkResult === 'idle' && (
                      <p className="text-xs font-mono text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-lg">
                        Gợi ý: {currentCard.word.slice(0, hintCount)}
                        {'•'.repeat(Math.max(0, currentCard.word.length - hintCount))} (
                        {currentCard.word.length} chữ cái)
                      </p>
                    )}

                    <form onSubmit={handleCheckTyped} className="space-y-3">
                      <input
                        type="text"
                        autoFocus
                        disabled={checkResult !== 'idle'}
                        value={typedInput}
                        onChange={(e) => setTypedInput(e.target.value)}
                        placeholder="Gõ từ tiếng Anh..."
                        className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      {checkResult === 'idle' && (
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() =>
                              setHintCount((c) => Math.min(currentCard.word.length - 1, c + 1))
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600 cursor-pointer"
                          >
                            <HelpCircle className="w-4 h-4" /> Mở thêm 1 chữ cái
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold cursor-pointer"
                          >
                            Kiểm tra
                          </button>
                        </div>
                      )}
                    </form>

                    {checkResult !== 'idle' && (
                      <div
                        className={`p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          checkResult === 'correct'
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm">
                            {checkResult === 'correct'
                              ? 'Chuẩn xác!'
                              : `Đáp án đúng: ${currentCard.word}`}
                          </p>
                          <p className="text-xs opacity-85 mt-0.5">
                            {currentCard.ipa} — {currentCard.meaningVi}
                          </p>
                        </div>
                        <button
                          onClick={() => advanceOrRequeue(checkResult === 'correct' ? 'good' : 'again')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold shrink-0 cursor-pointer"
                        >
                          Tiếp theo <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          )}
        </div>
      )}

      {/* SUB-TAB 4: SMART BULK IMPORT */}
      {subTab === 'bulk' && (
        <div className="space-y-5">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-indigo-500" />
                  Nạp từ thông minh hàng loạt
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dán danh sách từ tiếng Anh trống không, dán kèm nghĩa (dùng <code>-</code>,{' '}
                  <code>:</code>, <code>|</code> hoặc copy từ Excel) đều được. Từ nào chưa có nghĩa sẽ
                  được tự dịch sát!
                </p>
              </div>

              <div className="shrink-0">
                {hasGeminiKey ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                    <Sparkles className="w-3.5 h-3.5" /> Gia sư Gemini AI đang bật
                  </span>
                ) : (
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-xs font-medium hover:underline cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5" /> Đang dùng Tự dịch miễn phí (Gắn Gemini Key để siêu chuẩn)
                  </button>
                )}
              </div>
            </div>

            <textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              disabled={isEnriching}
              placeholder="Ví dụ:
tentative
mitigate - giảm nhẹ
proficient: thành thạo
consecutive, renewable"
              className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleRunSmartEnrich}
                  disabled={isEnriching || parsedLinesCount === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer"
                >
                  {isEnriching ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Phân tích & Tự điền thông minh ({parsedLinesCount} từ)
                </button>

                <button
                  onClick={handleQuickParseNoApi}
                  disabled={isEnriching || parsedLinesCount === 0}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Tách nhanh không gọi mạng
                </button>
              </div>

              {bulkText && !isEnriching && (
                <button
                  onClick={() => {
                    setBulkText('');
                    setSmartDrafts([]);
                  }}
                  className="text-xs text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  Xóa khung nhập
                </button>
              )}
            </div>

            {isEnriching && (
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/70 dark:border-indigo-800/50 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {enrichProgress.label}
                  </span>
                  <span>
                    {enrichProgress.done}/{enrichProgress.total}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-indigo-200/60 dark:bg-indigo-950 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 transition-all duration-300"
                    style={{
                      width: `${
                        enrichProgress.total > 0
                          ? Math.max(12, Math.round((enrichProgress.done / enrichProgress.total) * 100))
                          : 20
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {smartDrafts.length > 0 && (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h4 className="font-bold text-base">
                    Duyệt & Chỉnh sửa trước khi lưu ({selectedValidDrafts.length}/{smartDrafts.length} từ
                    sẵn sàng)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bạn có thể gõ sửa trực tiếp nghĩa tiếng Việt, IPA hoặc câu ví dụ ngay tại đây.
                  </p>
                </div>
                <button
                  onClick={handleSaveSmartDrafts}
                  disabled={selectedValidDrafts.length === 0}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Lưu {selectedValidDrafts.length} từ vào kho
                </button>
              </div>

              <div className="space-y-3">
                {smartDrafts.map((draft) => {
                  const isDup = existingWordsLower.has(draft.word.trim().toLowerCase());
                  return (
                    <div
                      key={draft.tempId}
                      className={`p-4 rounded-xl border transition-all space-y-3 ${
                        draft.selected
                          ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                          : 'bg-slate-50/30 dark:bg-slate-900/40 border-slate-200/60 dark:border-slate-800 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => updateDraft(draft.tempId, { selected: !draft.selected })}
                            className="text-indigo-500 cursor-pointer"
                            title="Chọn / Bỏ chọn lưu từ này"
                          >
                            {draft.selected ? (
                              <CheckSquare className="w-5 h-5" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-400" />
                            )}
                          </button>

                          <input
                            type="text"
                            value={draft.word}
                            onChange={(e) => updateDraft(draft.tempId, { word: e.target.value })}
                            className="font-bold text-base bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none w-36 sm:w-44"
                          />

                          <select
                            value={draft.partOfSpeech}
                            onChange={(e) => updateDraft(draft.tempId, { partOfSpeech: e.target.value })}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                          >
                            <option value="noun">noun</option>
                            <option value="verb">verb</option>
                            <option value="adj">adj</option>
                            <option value="adv">adv</option>
                            <option value="phrase">phrase</option>
                          </select>

                          <input
                            type="text"
                            value={draft.ipa}
                            onChange={(e) => updateDraft(draft.tempId, { ipa: e.target.value })}
                            placeholder="/phiên âm IPA/"
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono text-indigo-600 dark:text-indigo-400 w-36"
                          />

                          {isDup && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Đã có trong kho
                            </span>
                          )}
                          {draft.meaningProvidedByUser ? (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                              Giữ nghĩa bạn nhập
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300">
                              Tự dịch
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => playWord({ word: draft.word, audioUrl: draft.audioUrl })}
                            title="Nghe phát âm"
                            className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeDraftRow(draft.tempId)}
                            title="Xóa dòng này"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Nghĩa tiếng Việt (bấm vào để chỉnh sửa nếu muốn sát ý hơn) *
                        </label>
                        <input
                          type="text"
                          value={draft.meaningVi}
                          onChange={(e) => updateDraft(draft.tempId, { meaningVi: e.target.value })}
                          placeholder="Nhập hoặc sửa nghĩa tiếng Việt..."
                          className={`w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                            !draft.meaningVi.trim()
                              ? 'border-rose-400 dark:border-rose-600'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          value={draft.exampleEn}
                          onChange={(e) => updateDraft(draft.tempId, { exampleEn: e.target.value })}
                          placeholder="Câu ví dụ tiếng Anh..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        />
                        <input
                          type="text"
                          value={draft.exampleVi}
                          onChange={(e) => updateDraft(draft.tempId, { exampleVi: e.target.value })}
                          placeholder="Dịch ví dụ tiếng Việt..."
                          className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                        />
                      </div>

                      {(draft.wordFamily.length > 0 ||
                        draft.collocations.length > 0 ||
                        draft.confusingNotes) && (
                        <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {draft.wordFamily.length > 0 && (
                            <span className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800">
                              Họ từ: {draft.wordFamily.join(', ')}
                            </span>
                          )}
                          {draft.collocations.length > 0 && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                              Cụm từ: {draft.collocations.join(', ')}
                            </span>
                          )}
                          {draft.confusingNotes && (
                            <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                              Mẹo: {draft.confusingNotes}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: ADD SINGLE WORD WITH SMART AUTO-FILL */}
      {subTab === 'add' && (
        <form
          onSubmit={handleAddSubmit}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 max-w-3xl"
        >
          <div>
            <h3 className="font-bold text-lg">Thêm từng từ lẻ (Tự tra & Tự dịch)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gõ từ tiếng Anh rồi bấm "Tra & Dịch tự động" để tự điền nghĩa tiếng Việt, IPA, loại từ, ví
              dụ và giọng đọc thật.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Từ tiếng Anh *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={form.word}
                  onChange={(e) => setForm({ ...form, word: e.target.value })}
                  placeholder="vd: negotiate"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
                <button
                  type="button"
                  onClick={handleAutoLookup}
                  disabled={isLookingUp}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-200 cursor-pointer shrink-0"
                >
                  {isLookingUp ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Tra & Dịch tự động
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Loại từ</label>
              <select
                value={form.partOfSpeech}
                onChange={(e) => setForm({ ...form, partOfSpeech: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="noun">noun (Danh từ)</option>
                <option value="verb">verb (Động từ)</option>
                <option value="adj">adj (Tính từ)</option>
                <option value="adv">adv (Trạng từ)</option>
                <option value="phrase">phrase (Cụm từ)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Nghĩa tiếng Việt *</label>
              <input
                type="text"
                required
                value={form.meaningVi}
                onChange={(e) => setForm({ ...form, meaningVi: e.target.value })}
                placeholder="Bấm Tra & Dịch tự động hoặc tự nhập..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phiên âm IPA</label>
              <input
                type="text"
                value={form.ipa}
                onChange={(e) => setForm({ ...form, ipa: e.target.value })}
                placeholder="/nəˈɡəʊ.ʃi.eɪt/"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Câu ví dụ (Tiếng Anh)</label>
              <input
                type="text"
                value={form.exampleEn}
                onChange={(e) => setForm({ ...form, exampleEn: e.target.value })}
                placeholder="We need to negotiate the contract terms."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Dịch ví dụ (Tiếng Việt)</label>
              <input
                type="text"
                value={form.exampleVi}
                onChange={(e) => setForm({ ...form, exampleVi: e.target.value })}
                placeholder="Chúng ta cần đàm phán điều khoản hợp đồng."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Họ từ (phân cách bằng dấu phẩy)</label>
              <input
                type="text"
                value={form.wordFamily}
                onChange={(e) => setForm({ ...form, wordFamily: e.target.value })}
                placeholder="negotiation (n), negotiable (adj)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Cụm từ đi kèm (Collocations)</label>
              <input
                type="text"
                value={form.collocations}
                onChange={(e) => setForm({ ...form, collocations: e.target.value })}
                placeholder="negotiate a deal, negotiate a salary"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Từ dễ nhầm / Ghi chú TOEIC</label>
              <input
                type="text"
                value={form.confusingNotes}
                onChange={(e) => setForm({ ...form, confusingNotes: e.target.value })}
                placeholder="Ghi chú bẫy dễ nhầm nếu có..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Thẻ chủ đề (phân cách bằng dấu phẩy)</label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="TOEIC, Giao tiếp, Công việc"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              Lưu vào kho từ vựng
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
