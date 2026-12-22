import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  Loader2,
  Send,
  RotateCcw,
  CheckCircle2,
  BookmarkPlus,
  Eye,
  EyeOff,
  Award,
  GraduationCap,
  Lightbulb,
  MessageSquare,
  Headphones,
  TrendingUp,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  COMM_LEVELS,
  COMM_STORAGE_KEY,
  ROLEPLAY_SCENARIOS_SAMPLE,
  SHADOWING_PACKS_SAMPLE,
  type CommLevel,
  type CommSavedState,
  type RoleplayMessage,
  type RoleplayScenario,
} from '../../data/commData';
import {
  generateMoreShadowingPhrasesWithAi,
  generateRoleplayScenarioWithAi,
  generateShadowingPackWithAi,
  sendRoleplayTurnWithAi,
} from '../../utils/commAi';
import { getLastGeminiError } from '../../utils/geminiClient';
import { createNaturalUtterance, subscribeVoices } from '../../utils/toeicVoice';
import { VoicePickerButton } from '../VoicePickerButton';

type LabTab = 'shadowing' | 'roleplay';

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

const DEFAULT_COMM_STATE: CommSavedState = {
  selectedLevel: 'A0',
  customVocabTopics: [],
  extraWordsByTopicId: {},
  learnedTopicWordIds: [],
  aiShadowingPacks: [],
  extraPhrasesByPackId: {},
  aiRoleplayScenarios: [],
  masteredPhraseIds: [],
  phraseBestScores: {},
  roleplayHistories: {},
  completedTurns: 0,
};

function loadCommState(): CommSavedState {
  try {
    const raw = localStorage.getItem(COMM_STORAGE_KEY);
    if (!raw) return DEFAULT_COMM_STATE;
    const parsed = JSON.parse(raw) as Partial<CommSavedState>;
    return {
      ...DEFAULT_COMM_STATE,
      ...parsed,
      customVocabTopics: Array.isArray(parsed.customVocabTopics) ? parsed.customVocabTopics : [],
      extraWordsByTopicId: parsed.extraWordsByTopicId || {},
      learnedTopicWordIds: Array.isArray(parsed.learnedTopicWordIds)
        ? parsed.learnedTopicWordIds
        : [],
      aiShadowingPacks: Array.isArray(parsed.aiShadowingPacks) ? parsed.aiShadowingPacks : [],
      extraPhrasesByPackId: parsed.extraPhrasesByPackId || {},
      aiRoleplayScenarios: Array.isArray(parsed.aiRoleplayScenarios)
        ? parsed.aiRoleplayScenarios
        : [],
      masteredPhraseIds: Array.isArray(parsed.masteredPhraseIds) ? parsed.masteredPhraseIds : [],
      phraseBestScores: parsed.phraseBestScores || {},
      roleplayHistories: parsed.roleplayHistories || {},
    };
  } catch {
    return DEFAULT_COMM_STATE;
  }
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9']/g, '');
}

function evaluateShadowing(target: string, spoken: string): {
  score: number;
  wordResults: { word: string; matched: boolean }[];
} {
  const targetWords = target.trim().split(/\s+/).filter(Boolean);
  const spokenSet = new Set(
    spoken
      .trim()
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean)
  );

  const wordResults = targetWords.map((w) => {
    const clean = normalizeWord(w);
    const matched = Boolean(clean) && spokenSet.has(clean);
    return { word: w, matched };
  });

  const matchedCount = wordResults.filter((r) => r.matched).length;
  const score = targetWords.length > 0 ? Math.round((matchedCount / targetWords.length) * 100) : 0;
  return { score, wordResults };
}

function buildInitialHistory(scenario: RoleplayScenario): RoleplayMessage[] {
  return [
    {
      id: `${scenario.id}-open`,
      sender: 'ai',
      textEn: scenario.openingEn,
      textVi: scenario.openingVi,
      suggestions: scenario.starterSuggestions,
    },
  ];
}

export function CommunicationSection() {
  const { data, addVocab, recordExerciseDone, showToast } = useApp();

  const [state, setState] = useState<CommSavedState>(() => loadCommState());
  const [activeTab, setActiveTab] = useState<LabTab>('shadowing');

  const levelMeta = COMM_LEVELS.find((l) => l.id === state.selectedLevel) || COMM_LEVELS[0];
  const [speechRate, setSpeechRate] = useState<number>(levelMeta.defaultRate);

  // Tab 1: Giao tiếp hằng ngày (Shadowing)
  const [selectedPackId, setSelectedPackId] = useState<string>('');
  const [recordingPhraseId, setRecordingPhraseId] = useState<string | null>(null);
  const [spokenByPhrase, setSpokenByPhrase] = useState<Record<string, string>>({});
  const [showNewShadowBox, setShowNewShadowBox] = useState(false);
  const [newShadowTopicName, setNewShadowTopicName] = useState('');
  const [shadowLoading, setShadowLoading] = useState(false);

  // Tab 2: Hội thoại thực tế (Roleplay)
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [roleplayInput, setRoleplayInput] = useState('');
  const [isRecordingChat, setIsRecordingChat] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [showViSub, setShowViSub] = useState(true);
  const [showLifeline, setShowLifeline] = useState(true);
  const [showNewRoleplayBox, setShowNewRoleplayBox] = useState(false);
  const [newRoleplayTopicName, setNewRoleplayTopicName] = useState('');
  const [roleplayLoading, setRoleplayLoading] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(COMM_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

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

  const allShadowPacks = [...SHADOWING_PACKS_SAMPLE, ...state.aiShadowingPacks];
  const levelPacks = allShadowPacks.filter((p) => p.level === state.selectedLevel);
  const currentPack = levelPacks.find((p) => p.id === selectedPackId) || levelPacks[0];
  const currentPackPhrases = currentPack
    ? [...currentPack.phrases, ...(state.extraPhrasesByPackId[currentPack.id] || [])]
    : [];

  const allRoleplayScenarios = [...ROLEPLAY_SCENARIOS_SAMPLE, ...state.aiRoleplayScenarios];
  const levelScenarios = allRoleplayScenarios.filter((s) => s.level === state.selectedLevel);
  const currentScenario =
    levelScenarios.find((s) => s.id === selectedScenarioId) || levelScenarios[0];

  const currentHistory: RoleplayMessage[] = currentScenario
    ? state.roleplayHistories[currentScenario.id] || buildInitialHistory(currentScenario)
    : [];

  const latestAiMsg = [...currentHistory].reverse().find((m) => m.sender === 'ai');

  useEffect(() => {
    if (activeTab === 'roleplay') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentHistory.length, activeTab]);

  const stopAllMic = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setRecordingPhraseId(null);
    setIsRecordingChat(false);
  };

  const handleSelectLevel = (nextLevel: CommLevel) => {
    stopAllMic();
    const meta = COMM_LEVELS.find((l) => l.id === nextLevel) || COMM_LEVELS[0];
    setState((prev) => ({ ...prev, selectedLevel: nextLevel }));
    setSpeechRate(meta.defaultRate);
    setSelectedPackId('');
    setSelectedScenarioId('');
    setShowViSub(nextLevel === 'A0' || nextLevel === 'A1');
    setShowLifeline(nextLevel === 'A0' || nextLevel === 'A1' || nextLevel === 'A2');
  };

  const speakText = (
    text: string,
    speaker: 'Woman' | 'Man' | 'Speaker' = 'Woman',
    rate = speechRate
  ) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = createNaturalUtterance(text, speaker, rate);
    window.speechSynthesis.speak(utter);
  };

  const startVoiceCapture = (onFinal: (text: string) => void, onStop: () => void) => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Hãy mở trên Chrome hoặc Microsoft Edge để bật Micro nhận diện giọng nói.', 'info');
      onStop();
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = true;

    let finalTranscript = '';

    rec.onresult = (event) => {
      let latest = '';
      for (let i = 0; i < event.results.length; i++) {
        latest += `${event.results[i][0]?.transcript || ''} `;
      }
      finalTranscript = latest.trim();
      if (finalTranscript) onFinal(finalTranscript);
    };

    rec.onerror = () => {
      showToast('Không nghe rõ hoặc chưa cấp quyền Micro. Bạn thử bấm lại nhé.', 'error');
      onStop();
    };

    rec.onend = () => {
      recognitionRef.current = null;
      onStop();
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const handleToggleShadowMic = (phraseId: string, targetEn: string) => {
    if (recordingPhraseId === phraseId) {
      stopAllMic();
      return;
    }
    stopAllMic();
    setRecordingPhraseId(phraseId);

    startVoiceCapture(
      (spoken) => {
        setSpokenByPhrase((prev) => ({ ...prev, [phraseId]: spoken }));
        const { score } = evaluateShadowing(targetEn, spoken);
        setState((prev) => {
          const prevBest = prev.phraseBestScores[phraseId] || 0;
          const nextBest = Math.max(prevBest, score);
          const alreadyMastered = prev.masteredPhraseIds.includes(phraseId);
          const shouldMaster = nextBest >= 75 && !alreadyMastered;
          if (shouldMaster) recordExerciseDone(1);

          return {
            ...prev,
            phraseBestScores: { ...prev.phraseBestScores, [phraseId]: nextBest },
            masteredPhraseIds: shouldMaster
              ? [...prev.masteredPhraseIds, phraseId]
              : prev.masteredPhraseIds,
          };
        });
      },
      () => setRecordingPhraseId(null)
    );
  };

  const handleAddMorePhrasesToCurrentPack = async () => {
    if (!currentPack) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setShadowLoading(true);
    try {
      const added = await generateMoreShadowingPhrasesWithAi(
        apiKey,
        state.selectedLevel,
        currentPack.title,
        currentPackPhrases.map((p) => p.en)
      );
      setState((prev) => ({
        ...prev,
        extraPhrasesByPackId: {
          ...prev.extraPhrasesByPackId,
          [currentPack.id]: [...(prev.extraPhrasesByPackId[currentPack.id] || []), ...added],
        },
      }));
      showToast(`Đã bổ sung ${added.length} câu mới vào bài đang học!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể thêm câu mới lúc này.', 'error');
    } finally {
      setShadowLoading(false);
    }
  };

  const handleCreateShadowTopic = async () => {
    const cleanName = newShadowTopicName.trim();
    if (!cleanName) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setShadowLoading(true);
    try {
      const newPack = await generateShadowingPackWithAi(apiKey, state.selectedLevel, cleanName);
      setState((prev) => ({
        ...prev,
        aiShadowingPacks: [...prev.aiShadowingPacks, newPack],
      }));
      setSelectedPackId(newPack.id);
      setNewShadowTopicName('');
      setShowNewShadowBox(false);
      showToast(`Đã thêm chủ đề "${newPack.title}"!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể tạo chủ đề mới lúc này.', 'error');
    } finally {
      setShadowLoading(false);
    }
  };

  const handleDeleteCurrentShadowPack = () => {
    if (!currentPack?.isAi) return;
    stopAllMic();
    setState((prev) => ({
      ...prev,
      aiShadowingPacks: prev.aiShadowingPacks.filter((p) => p.id !== currentPack.id),
    }));
    setSelectedPackId('');
    showToast('Đã xóa chủ đề này.', 'info');
  };

  const handleToggleRoleplayMic = () => {
    if (isRecordingChat) {
      stopAllMic();
      return;
    }
    stopAllMic();
    setIsRecordingChat(true);
    startVoiceCapture(
      (spoken) => setRoleplayInput(spoken),
      () => setIsRecordingChat(false)
    );
  };

  const handleSendRoleplay = async (overrideText?: string) => {
    if (!currentScenario) return;
    stopAllMic();
    const content = (overrideText ?? roleplayInput).trim();
    if (!content) return;

    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt để trò chuyện.', 'error');
      return;
    }

    const userMsg: RoleplayMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      textEn: content,
    };

    const nextHistoryWithUser = [...currentHistory, userMsg];
    setState((prev) => ({
      ...prev,
      roleplayHistories: {
        ...prev.roleplayHistories,
        [currentScenario.id]: nextHistoryWithUser,
      },
    }));
    setRoleplayInput('');
    setChatLoading(true);

    try {
      const reply = await sendRoleplayTurnWithAi(
        apiKey,
        currentScenario,
        nextHistoryWithUser,
        content,
        state.selectedLevel
      );

      const aiMsg: RoleplayMessage = {
        id: `a-${Date.now()}`,
        sender: 'ai',
        textEn: reply.aiReplyEn,
        textVi: reply.aiReplyVi,
        gentleFeedback: reply.gentleFeedback,
        upgradedSentence: reply.upgradedSentence,
        suggestions: reply.nextSuggestions,
      };

      setState((prev) => ({
        ...prev,
        completedTurns: prev.completedTurns + 1,
        roleplayHistories: {
          ...prev.roleplayHistories,
          [currentScenario.id]: [...nextHistoryWithUser, aiMsg],
        },
      }));
      recordExerciseDone(1);
      speakText(reply.aiReplyEn, 'Woman', speechRate);
    } catch {
      showToast(getLastGeminiError() || 'Phản hồi bị gián đoạn, bạn thử gửi lại nhé.', 'error');
    } finally {
      setChatLoading(false);
    }
  };

  const handleResetRoleplay = () => {
    if (!currentScenario) return;
    stopAllMic();
    setState((prev) => ({
      ...prev,
      roleplayHistories: {
        ...prev.roleplayHistories,
        [currentScenario.id]: buildInitialHistory(currentScenario),
      },
    }));
  };

  const handleCreateRoleplayScenario = async () => {
    const cleanName = newRoleplayTopicName.trim();
    if (!cleanName) return;
    const apiKey = data.settings.geminiApiKey?.trim();
    if (!apiKey) {
      showToast('Vui lòng nhập Gemini API Key trong mục Cài đặt trước.', 'error');
      return;
    }
    setRoleplayLoading(true);
    try {
      const newScenario = await generateRoleplayScenarioWithAi(
        apiKey,
        state.selectedLevel,
        cleanName
      );
      setState((prev) => ({
        ...prev,
        aiRoleplayScenarios: [...prev.aiRoleplayScenarios, newScenario],
      }));
      setSelectedScenarioId(newScenario.id);
      setNewRoleplayTopicName('');
      setShowNewRoleplayBox(false);
      showToast(`Đã thêm tình huống "${newScenario.title}"!`, 'success');
    } catch {
      showToast(getLastGeminiError() || 'Không thể tạo tình huống mới lúc này.', 'error');
    } finally {
      setRoleplayLoading(false);
    }
  };

  const handleDeleteCurrentRoleplay = () => {
    if (!currentScenario?.isAi) return;
    stopAllMic();
    setState((prev) => {
      const nextHistories = { ...prev.roleplayHistories };
      delete nextHistories[currentScenario.id];
      return {
        ...prev,
        aiRoleplayScenarios: prev.aiRoleplayScenarios.filter((s) => s.id !== currentScenario.id),
        roleplayHistories: nextHistories,
      };
    });
    setSelectedScenarioId('');
    showToast('Đã xóa tình huống này.', 'info');
  };

  const handleSaveChunk = (
    phrase: string,
    meaningVi: string,
    exampleEn: string,
    exampleVi: string
  ) => {
    addVocab({
      word: phrase,
      ipa: '',
      partOfSpeech: 'phrase',
      meaningVi,
      exampleEn,
      exampleVi,
      tags: ['Giao tiếp', state.selectedLevel],
      sourceContext: `Giao tiếp Lab (${state.selectedLevel})`,
    });
  };

  const totalPackPhrases = currentPackPhrases.length;
  const masteredInCurrentPack = currentPackPhrases.filter((p) =>
    state.masteredPhraseIds.includes(p.id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header + 2 phòng luyện nói */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Giao tiếp Lab (Từ số 0 → Tự tin)</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Luyện nghe–nói theo 6 cấp độ: Nhại câu giao tiếp hằng ngày trước → Đóng vai hội thoại thực tế sau.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl w-fit">
          <button
            onClick={() => {
              stopAllMic();
              setActiveTab('shadowing');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'shadowing'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Headphones className="w-3.5 h-3.5" />
            1. Giao tiếp hằng ngày
          </button>
          <button
            onClick={() => {
              stopAllMic();
              setActiveTab('roleplay');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'roleplay'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            2. Hội thoại thực tế
          </button>
        </div>
      </div>

      {/* Thanh cấp độ A0 -> C1 + Tốc độ + Đổi giọng */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-500" />
            <span className="text-sm font-bold">Chọn cấp độ phù hợp hiện tại:</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <Award className="w-3.5 h-3.5" />
              Nói chuẩn: {state.masteredPhraseIds.length} câu
            </span>
            <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
              <TrendingUp className="w-3.5 h-3.5" />
              Hội thoại: {state.completedTurns} lượt
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {COMM_LEVELS.map((lv) => {
            const active = state.selectedLevel === lv.id;
            const lvCount =
              activeTab === 'shadowing'
                ? allShadowPacks.filter((p) => p.level === lv.id).length
                : allRoleplayScenarios.filter((s) => s.level === lv.id).length;

            return (
              <button
                key={lv.id}
                onClick={() => handleSelectLevel(lv.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-1 ring-indigo-500/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${lv.badgeClass}`}
                  >
                    {lv.id}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {lvCount} chủ đề • {lv.defaultRate}x
                  </span>
                </div>
                <p className="text-xs font-bold mt-1.5 text-slate-800 dark:text-slate-100">
                  {lv.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {lv.description}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <span className="text-slate-500 dark:text-slate-400">
            Mẹo cho người mới từ số 0: nghe chậm <strong>0.78x</strong>, bấm đọc theo đạt{' '}
            <strong>75%+</strong> rồi chuyển sang Hội thoại thực tế.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg font-semibold">
              <span className="text-[11px] text-slate-500 mr-1">Tốc độ:</span>
              {[0.75, 0.85, 0.95, 1.05].map((r) => (
                <button
                  key={r}
                  onClick={() => setSpeechRate(r)}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                    Math.abs(speechRate - r) < 0.04
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>
            <VoicePickerButton rate={speechRate} />
          </div>
        </div>
      </div>

      {/* ================= TAB 1: GIAO TIẾP HẰNG NGÀY (SHADOWING) ================= */}
      {activeTab === 'shadowing' && currentPack && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                  Chủ đề ({state.selectedLevel}):
                </label>
                <select
                  value={currentPack.id}
                  onChange={(e) => {
                    stopAllMic();
                    setSelectedPackId(e.target.value);
                  }}
                  className="flex-1 max-w-md text-xs sm:text-sm font-bold px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  {levelPacks.map((pack) => {
                    const count =
                      pack.phrases.length + (state.extraPhrasesByPackId[pack.id]?.length || 0);
                    return (
                      <option key={pack.id} value={pack.id}>
                        {pack.title} ({count} câu)
                      </option>
                    );
                  })}
                </select>

                {currentPack.isAi && (
                  <button
                    onClick={handleDeleteCurrentShadowPack}
                    className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                    title="Xóa chủ đề đang mở"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleAddMorePhrasesToCurrentPack}
                  disabled={shadowLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {shadowLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  + Thêm 4 câu
                </button>

                <button
                  onClick={() => setShowNewShadowBox((v) => !v)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Chủ đề mới
                </button>
              </div>
            </div>

            {showNewShadowBox && (
              <div className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-900/50 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newShadowTopicName}
                  onChange={(e) => setNewShadowTopicName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateShadowTopic();
                  }}
                  placeholder="Nhập chủ đề giao tiếp muốn thêm (VD: Đi khám bệnh, Đặt đồ ăn, Báo cáo tiến độ dự án IT)..."
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
                <button
                  onClick={handleCreateShadowTopic}
                  disabled={shadowLoading || !newShadowTopicName.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {shadowLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Tạo ngay'}
                </button>
                <button
                  onClick={() => setShowNewShadowBox(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">{currentPack.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentPack.situation}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="text-emerald-600 dark:text-emerald-400">
                Hoàn thành: {masteredInCurrentPack}/{totalPackPhrases} câu
              </span>
              {masteredInCurrentPack === totalPackPhrases && totalPackPhrases > 0 && (
                <button
                  onClick={() => setActiveTab('roleplay')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  Đạt chuẩn! Sang Hội thoại →
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3.5">
            {currentPackPhrases.map((phrase, idx) => {
              const isRecordingThis = recordingPhraseId === phrase.id;
              const spoken = spokenByPhrase[phrase.id] || '';
              const evalResult = spoken ? evaluateShadowing(phrase.en, spoken) : null;
              const bestScore = state.phraseBestScores[phrase.id];
              const isMastered = state.masteredPhraseIds.includes(phrase.id);

              return (
                <div
                  key={phrase.id}
                  className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border space-y-3.5 ${
                    isMastered
                      ? 'border-emerald-300 dark:border-emerald-800'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-extrabold bg-slate-100 dark:bg-slate-800">
                        Câu {idx + 1}
                      </span>
                      {bestScore !== undefined && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            bestScore >= 75
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {bestScore >= 75 && <CheckCircle2 className="w-3 h-3" />}
                          Cao nhất: {bestScore}%
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() =>
                          speakText(phrase.en, 'Woman', Math.max(0.7, speechRate - 0.12))
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-slate-700 dark:text-slate-200 cursor-pointer"
                        title="Nghe siêu chậm để bắt rõ từng âm"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                        Nghe chậm
                      </button>

                      <button
                        onClick={() => speakText(phrase.en, 'Woman', speechRate)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Nghe mẫu ({speechRate}x)
                      </button>

                      <button
                        onClick={() => handleToggleShadowMic(phrase.id, phrase.en)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                          isRecordingThis
                            ? 'bg-rose-600 text-white animate-pulse'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isRecordingThis ? (
                          <>
                            <MicOff className="w-3.5 h-3.5" /> Đang nghe...
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5" /> Đọc theo
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {evalResult ? (
                        <span className="flex flex-wrap gap-x-1.5 gap-y-1">
                          {evalResult.wordResults.map((w, wi) => (
                            <span
                              key={wi}
                              className={
                                w.matched
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400 underline decoration-wavy'
                              }
                            >
                              {w.word}
                            </span>
                          ))}
                        </span>
                      ) : (
                        phrase.en
                      )}
                    </p>
                    {phrase.ipaHint && (
                      <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                        {phrase.ipaHint}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 dark:text-slate-300">{phrase.vi}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <p className="inline-flex items-start gap-1.5 text-slate-500 dark:text-slate-400">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                      <span>{phrase.pronunciationTip}</span>
                    </p>

                    {phrase.keyChunk && (
                      <button
                        onClick={() =>
                          handleSaveChunk(
                            phrase.keyChunk!.phrase,
                            phrase.keyChunk!.meaningVi,
                            phrase.en,
                            phrase.vi
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        <BookmarkPlus className="w-3 h-3 text-indigo-500" />
                        Lưu cụm "{phrase.keyChunk.phrase}"
                      </button>
                    )}
                  </div>

                  {evalResult && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-600 dark:text-slate-300">
                        Máy nghe được:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          "{spoken}"
                        </strong>
                      </span>
                      <span
                        className={`font-extrabold ${
                          evalResult.score >= 75 ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      >
                        Khớp {evalResult.score}%{' '}
                        {evalResult.score >= 75
                          ? '• Rất tốt!'
                          : '• Nghe chậm rồi thử lại nhé!'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= TAB 2: HỘI THOẠI THỰC TẾ (ROLEPLAY) ================= */}
      {activeTab === 'roleplay' && currentScenario && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
                  Tình huống ({state.selectedLevel}):
                </label>
                <select
                  value={currentScenario.id}
                  onChange={(e) => {
                    stopAllMic();
                    setSelectedScenarioId(e.target.value);
                  }}
                  className="flex-1 max-w-md text-xs sm:text-sm font-bold px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  {levelScenarios.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.title}
                    </option>
                  ))}
                </select>

                {currentScenario.isAi && (
                  <button
                    onClick={handleDeleteCurrentRoleplay}
                    className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                    title="Xóa tình huống đang mở"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                onClick={() => setShowNewRoleplayBox((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tình huống mới
              </button>
            </div>

            {showNewRoleplayBox && (
              <div className="pt-2.5 border-t border-indigo-200/70 dark:border-indigo-900/50 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newRoleplayTopicName}
                  onChange={(e) => setNewRoleplayTopicName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateRoleplayScenario();
                  }}
                  placeholder="Nhập tình huống muốn đóng vai (VD: Hỏi đường ra sân bay, Đi ăn nhà hàng, Thảo luận dự án phần mềm)..."
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
                <button
                  onClick={handleCreateRoleplayScenario}
                  disabled={roleplayLoading || !newRoleplayTopicName.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 cursor-pointer"
                >
                  {roleplayLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Tạo ngay'}
                </button>
                <button
                  onClick={() => setShowNewRoleplayBox(false)}
                  className="p-2 rounded-xl text-slate-500 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold">{currentScenario.aiRole}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  <strong>Mục tiêu của bạn:</strong> {currentScenario.userGoalVi}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button
                  onClick={() => setShowViSub((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  {showViSub ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showViSub ? 'Ẩn dịch Việt' : 'Hiện dịch Việt'}
                </button>

                <button
                  onClick={() => setShowLifeline((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                  {showLifeline ? 'Ẩn gợi ý trả lời' : 'Bật gợi ý'}
                </button>

                <button
                  onClick={handleResetRoleplay}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950 font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Bắt đầu lại
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4 max-h-[460px] overflow-y-auto">
              {currentHistory.map((msg) => {
                const isAi = msg.sender === 'ai';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-1.5 ${isAi ? 'items-start' : 'items-end'}`}
                  >
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] p-3.5 rounded-2xl text-sm leading-relaxed space-y-1.5 ${
                        isAi
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-sm'
                          : 'bg-indigo-600 text-white rounded-tr-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium">{msg.textEn}</p>
                        {isAi && (
                          <button
                            onClick={() => speakText(msg.textEn, 'Woman', speechRate)}
                            className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
                            title="Nghe lại câu này"
                          >
                            <Volume2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                          </button>
                        )}
                      </div>

                      {isAi && showViSub && msg.textVi && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/80 dark:border-slate-700/80">
                          {msg.textVi}
                        </p>
                      )}
                    </div>

                    {isAi && (msg.gentleFeedback || msg.upgradedSentence) && (
                      <div className="max-w-[88%] sm:max-w-[78%] p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs space-y-1">
                        {msg.gentleFeedback && (
                          <p className="text-emerald-800 dark:text-emerald-200">
                            <strong>Góp ý nhẹ:</strong> {msg.gentleFeedback}
                          </p>
                        )}
                        {msg.upgradedSentence && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="text-slate-700 dark:text-slate-200">
                              Cách nói tự nhiên hơn:{' '}
                              <strong className="text-indigo-700 dark:text-indigo-300">
                                "{msg.upgradedSentence}"
                              </strong>
                            </span>
                            <button
                              onClick={() =>
                                speakText(msg.upgradedSentence || '', 'Woman', speechRate)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                            >
                              <Volume2 className="w-3 h-3" /> Nghe
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {chatLoading && (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Đang phản hồi...
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {showLifeline && latestAiMsg?.suggestions && latestAiMsg.suggestions.length > 0 && (
              <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-amber-50/50 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  <span>Gợi ý trả lời (bấm loa nghe trước, bấm vào câu để điền sẵn rồi tập nói):</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  {latestAiMsg.suggestions.map((sug, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 flex items-start justify-between gap-2"
                    >
                      <button
                        onClick={() => setRoleplayInput(sug.en)}
                        className="text-left space-y-0.5 cursor-pointer flex-1"
                        title="Điền câu này vào ô nhập"
                      >
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-indigo-600">
                          {sug.en}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{sug.vi}</p>
                      </button>
                      <button
                        onClick={() => speakText(sug.en, 'Man', speechRate)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 shrink-0 cursor-pointer"
                        title="Nghe đọc mẫu câu gợi ý này"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                onClick={handleToggleRoleplayMic}
                className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                  isRecordingChat
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {isRecordingChat ? (
                  <>
                    <MicOff className="w-4 h-4" /> Đang thu...
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4" /> Nói tiếng Anh
                  </>
                )}
              </button>

              <input
                type="text"
                value={roleplayInput}
                onChange={(e) => setRoleplayInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendRoleplay();
                  }
                }}
                placeholder="Bấm 'Nói tiếng Anh' hoặc gõ câu ngắn (bí quá chêm 1–2 từ tiếng Việt vẫn hiểu)..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <button
                onClick={() => handleSendRoleplay()}
                disabled={chatLoading || !roleplayInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Gửi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
