import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Mic,
  MicOff,
  CheckCircle2,
  BookmarkPlus,
  BookmarkCheck,
  BookOpen,
  Headphones,
  ArrowLeftRight,
  AlertTriangle,
  Lightbulb,
  Sparkles,
  RotateCcw,
  Award,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  IPA_SOUNDS,
  IPA_STORAGE_KEY,
  MINIMAL_PAIRS,
  PRONUNCIATION_RULES,
  type IpaSound,
} from '../data/ipaData';
import { speakEnglish, stopAllAudio } from '../utils/audio';
import { MouthDiagramSvg } from './MouthDiagramSvg';

type IpaSubTab = 'chart' | 'pairs' | 'rules';
type PairMode = 'compare' | 'quiz';

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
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

interface IpaSavedState {
  masteredIds: string[];
}

// Nhóm các từ đồng âm & dạng số mà Web Speech API hay trả về thay cho chữ
const EQUIVALENT_WORD_GROUPS: string[][] = [
  ['zero', '0'],
  ['one', 'won', '1'],
  ['two', 'to', 'too', '2'],
  ['three', '3'],
  ['four', 'for', 'fore', '4'],
  ['five', '5'],
  ['six', '6'],
  ['seven', '7'],
  ['eight', 'ate', '8'],
  ['nine', '9'],
  ['ten', '10'],
  ['first', '1st'],
  ['see', 'sea'],
  ['red', 'read'],
  ['right', 'write', 'rite'],
  ['blue', 'blew'],
  ['where', 'wear'],
  ['bear', 'bare'],
  ['hear', 'here'],
  ['sun', 'son'],
  ['hour', 'our'],
  ['know', 'no'],
  ['night', 'knight'],
  ['week', 'weak'],
  ['new', 'knew'],
  ['buy', 'by', 'bye'],
  ['tea', 'tee'],
  ['eye', 'i'],
  ['dear', 'deer'],
  ['meat', 'meet'],
  ['piece', 'peace'],
  ['pair', 'pear'],
  ['plain', 'plane'],
  ['mail', 'male'],
  ['wait', 'weight'],
  ['break', 'brake'],
  ['whole', 'hole'],
  ['flower', 'flour'],
];

const EQUIVALENT_MAP: Map<string, Set<string>> = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of EQUIVALENT_WORD_GROUPS) {
    const set = new Set(group);
    for (const token of group) {
      map.set(token, set);
    }
  }
  return map;
})();

function loadIpaState(): IpaSavedState {
  try {
    const raw = localStorage.getItem(IPA_STORAGE_KEY);
    if (!raw) return { masteredIds: [] };
    const parsed = JSON.parse(raw) as Partial<IpaSavedState>;
    return {
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
    };
  } catch {
    return { masteredIds: [] };
  }
}

function normalizeToken(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function isSpokenMatch(targetWord: string, transcript: string): boolean {
  const targetClean = normalizeToken(targetWord);
  if (!targetClean) return false;

  const acceptable = EQUIVALENT_MAP.get(targetClean) || new Set([targetClean]);
  const fullClean = normalizeToken(transcript);
  if (acceptable.has(fullClean)) return true;

  const tokens = transcript
    .trim()
    .split(/\s+/)
    .map(normalizeToken)
    .filter(Boolean);

  return tokens.some((tok) => acceptable.has(tok));
}

export function IpaSection() {
  const { data, addVocab, recordExerciseDone, showToast } = useApp();

  const [subTab, setSubTab] = useState<IpaSubTab>('chart');
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [state, setState] = useState<IpaSavedState>(() => loadIpaState());

  // Tab 1: Bảng 44 âm
  const [selectedSoundId, setSelectedSoundId] = useState<string>(IPA_SOUNDS[0].id);
  const [mouthAnimTrigger, setMouthAnimTrigger] = useState<number>(0);
  const [recordingWord, setRecordingWord] = useState<string | null>(null);
  const [spokenResult, setSpokenResult] = useState<{
    target: string;
    spoken: string;
    matched: boolean;
  } | null>(null);

  // Tab 2: Cặp âm dễ nhầm & Luyện tai
  const [pairMode, setPairMode] = useState<PairMode>('compare');
  const [quizPairIdx, setQuizPairIdx] = useState<number>(0);
  const [quizTargetSide, setQuizTargetSide] = useState<'A' | 'B'>('A');
  const [quizPicked, setQuizPicked] = useState<'A' | 'B' | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(IPA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopAllAudio();
    };
  }, []);

  const existingVocabWords = useMemo(
    () => new Set(data.vocabList.map((v) => v.word.trim().toLowerCase())),
    [data.vocabList]
  );

  const monophthongs = useMemo(
    () => IPA_SOUNDS.filter((s) => s.category === 'monophthong'),
    []
  );
  const diphthongs = useMemo(
    () => IPA_SOUNDS.filter((s) => s.category === 'diphthong'),
    []
  );
  const consonants = useMemo(
    () => IPA_SOUNDS.filter((s) => s.category === 'consonant'),
    []
  );

  const selectedSound: IpaSound =
    IPA_SOUNDS.find((s) => s.id === selectedSoundId) || IPA_SOUNDS[0];
  const pairedSound = selectedSound.pairId
    ? IPA_SOUNDS.find((s) => s.id === selectedSound.pairId)
    : undefined;

  const isSelectedMastered = state.masteredIds.includes(selectedSound.id);

  const playAudio = (text: string, slow = false) => {
    speakEnglish({
      text,
      accent: data.settings.voiceAccent,
      rate: slow ? Math.max(0.68, speechRate - 0.16) : speechRate,
      forceTTS: true,
    });
  };

  const stopMic = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setRecordingWord(null);
  };

  const handleSelectSound = (sound: IpaSound) => {
    stopMic();
    setSelectedSoundId(sound.id);
    setSpokenResult(null);
    playAudio(sound.keyword);
  };

  const handleToggleMastered = (soundId: string) => {
    setState((prev) => {
      const exists = prev.masteredIds.includes(soundId);
      if (!exists) recordExerciseDone(1);
      return {
        ...prev,
        masteredIds: exists
          ? prev.masteredIds.filter((id) => id !== soundId)
          : [...prev.masteredIds, soundId],
      };
    });
  };

  const handleSaveIpaWord = (word: string, ipa: string, meaningVi: string, contextLabel: string) => {
    if (existingVocabWords.has(word.trim().toLowerCase())) {
      showToast(`"${word}" đã có sẵn trong Kho SRS rồi.`, 'info');
      return;
    }
    addVocab({
      word,
      ipa,
      partOfSpeech: 'noun',
      meaningVi,
      exampleEn: '',
      exampleVi: '',
      tags: ['Phát âm IPA'],
      sourceContext: contextLabel,
    });
  };

  const handleTestMicWord = (targetWord: string) => {
    if (recordingWord === targetWord) {
      stopMic();
      return;
    }
    stopMic();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast('Hãy mở trên Chrome hoặc Microsoft Edge để bật Micro kiểm tra phát âm.', 'info');
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = false;
    rec.interimResults = false;

    setRecordingWord(targetWord);
    setSpokenResult(null);

    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim() || '';
      const matched = isSpokenMatch(targetWord, transcript);
      setSpokenResult({ target: targetWord, spoken: transcript, matched });
      if (matched) recordExerciseDone(1);
    };

    rec.onerror = () => {
      showToast('Chưa nghe rõ hoặc chưa cấp quyền Micro. Bạn thử bấm lại nhé.', 'error');
      setRecordingWord(null);
    };

    rec.onend = () => {
      recognitionRef.current = null;
      setRecordingWord(null);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  // Tab 2 Quiz handlers
  const activeQuizPair = MINIMAL_PAIRS[quizPairIdx] || MINIMAL_PAIRS[0];

  const startNextEarQuiz = (nextIdx?: number) => {
    const idx =
      nextIdx !== undefined
        ? nextIdx
        : Math.floor(Math.random() * MINIMAL_PAIRS.length);
    const side: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
    setQuizPairIdx(idx);
    setQuizTargetSide(side);
    setQuizPicked(null);

    const pair = MINIMAL_PAIRS[idx];
    const targetWord = side === 'A' ? pair.wordA.word : pair.wordB.word;
    playAudio(targetWord);
  };

  const handlePickQuizSide = (side: 'A' | 'B') => {
    if (quizPicked !== null) return;
    setQuizPicked(side);
    const isRight = side === quizTargetSide;
    setQuizScore((prev) => ({
      correct: prev.correct + (isRight ? 1 : 0),
      total: prev.total + 1,
    }));
    if (isRight) recordExerciseDone(1);
  };

  const playPairSequence = (wordA: string, wordB: string) => {
    playAudio(`${wordA}. ${wordB}`, false);
  };

  const renderSoundTile = (sound: IpaSound) => {
    const isActive = sound.id === selectedSound.id;
    const isDone = state.masteredIds.includes(sound.id);

    return (
      <button
        key={sound.id}
        onClick={() => handleSelectSound(sound)}
        className={`relative p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
          isActive
            ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/30'
            : isDone
            ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-300 dark:border-emerald-800 hover:border-indigo-400'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
        }`}
      >
        {isDone && (
          <CheckCircle2
            className={`w-3.5 h-3.5 absolute top-1.5 right-1.5 ${
              isActive ? 'text-emerald-200' : 'text-emerald-500'
            }`}
          />
        )}
        <div className="text-lg font-extrabold font-mono leading-tight">{sound.symbol}</div>
        <div
          className={`text-[11px] font-semibold mt-0.5 truncate ${
            isActive ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {sound.keyword}
        </div>
        {sound.category === 'consonant' && (
          <span
            className={`inline-block mt-1 w-1.5 h-1.5 rounded-full ${
              sound.voiced
                ? isActive
                  ? 'bg-emerald-300'
                  : 'bg-emerald-500'
                : isActive
                ? 'bg-amber-300'
                : 'bg-amber-400'
            }`}
            title={sound.voiced ? 'Hữu thanh (rung cổ)' : 'Vô thanh (không rung)'}
          />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Phát âm IPA chuẩn (44 âm)</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Nhìn sơ đồ đặt lưỡi & môi, nghe từ khóa mẫu và đọc thử bằng Micro để nhìn phiên âm là tự đọc được.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => {
                stopMic();
                setSubTab('chart');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'chart'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              1. Bảng 44 âm
            </button>
            <button
              onClick={() => {
                stopMic();
                setSubTab('pairs');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'pairs'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              2. Cặp âm dễ nhầm
            </button>
            <button
              onClick={() => {
                stopMic();
                setSubTab('rules');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                subTab === 'rules'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              3. Mẹo đọc từ điển
            </button>
          </div>
        </div>
      </div>

      {/* Thanh tiến độ & Tốc độ */}
      <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <Award className="w-4 h-4" />
            Đã nắm: {state.masteredIds.length} / {IPA_SOUNDS.length} âm
          </span>
          <span className="text-slate-500 dark:text-slate-400 hidden sm:inline">
            Chấm <span className="inline-block w-2 h-2 rounded-full bg-amber-400 mx-0.5" /> vô thanh (bật hơi) •{' '}
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mx-0.5" /> hữu thanh (rung cổ)
          </span>
        </div>

        <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg font-semibold">
          <span className="text-[11px] text-slate-500 mr-1">Tốc độ:</span>
          {[0.75, 0.85, 1.0].map((r) => (
            <button
              key={r}
              onClick={() => setSpeechRate(r)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                speechRate === r
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {r}x
            </button>
          ))}
        </div>
      </div>

      {/* ================= TAB 1: BẢNG 44 ÂM IPA + MÔ HÌNH LƯỠI ================= */}
      {subTab === 'chart' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Cột trái: Bảng 44 âm chia 3 nhóm */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  12 Nguyên âm đơn (xếp cặp Dài – Ngắn)
                </h3>
                <span className="text-[11px] text-slate-400">Bấm ô để nghe & xem lưỡi</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {monophthongs.map(renderSoundTile)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  8 Nguyên âm đôi (lướt từ âm đầu sang âm sau)
                </h3>
              </div>
              <div className="grid grid-cols-4 gap-2">{diphthongs.map(renderSoundTile)}</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  24 Phụ âm (xếp cặp Vô thanh – Hữu thanh)
                </h3>
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {consonants.map(renderSoundTile)}
              </div>
            </div>
          </div>

          {/* Cột phải (Sticky): Mô hình đầu/lưỡi + Hướng dẫn + Micro test */}
          <div className="lg:col-span-5 lg:sticky lg:top-4 space-y-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
              {/* Tiêu đề âm đang chọn */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-3xl font-extrabold font-mono text-indigo-600 dark:text-indigo-400">
                      /{selectedSound.symbol}/
                    </span>
                    <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {selectedSound.subGroup}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Từ khóa đại diện:{' '}
                    <strong className="text-slate-800 dark:text-slate-100">
                      {selectedSound.keyword}
                    </strong>{' '}
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {selectedSound.keywordIpa}
                    </span>{' '}
                    ({selectedSound.keywordVi})
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      setMouthAnimTrigger((n) => n + 1);
                      playAudio(selectedSound.keyword, true);
                    }}
                    className="px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 cursor-pointer"
                    title="Nghe chậm"
                  >
                    Chậm
                  </button>
                  <button
                    onClick={() => {
                      setMouthAnimTrigger((n) => n + 1);
                      playAudio(selectedSound.keyword, false);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
                    title="Nghe phát âm mẫu"
                  >
                    <Volume2 className="w-4 h-4" />
                    Nghe
                  </button>
                </div>
              </div>

              {/* Nút so sánh nhanh với âm cặp */}
              {pairedSound && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    Cặp đối chiếu:{' '}
                    <strong className="font-mono text-indigo-700 dark:text-indigo-300">
                      /{selectedSound.symbol}/ ↔ /{pairedSound.symbol}/
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => playPairSequence(selectedSound.keyword, pairedSound.keyword)}
                      className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 font-bold text-[11px] text-indigo-600 dark:text-indigo-300 cursor-pointer"
                    >
                      Nghe cả 2
                    </button>
                    <button
                      onClick={() => handleSelectSound(pairedSound)}
                      className="px-2 py-1 rounded-lg bg-indigo-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Xem /{pairedSound.symbol}/
                    </button>
                  </div>
                </div>
              )}

              {/* SƠ ĐỒ MẶT CẮT ĐẦU / LƯỠI / MÔI */}
              <MouthDiagramSvg
                soundId={selectedSound.id}
                symbol={selectedSound.symbol}
                lipShape={selectedSound.lipShape}
                tonguePose={selectedSound.tonguePose}
                airflow={selectedSound.airflow}
                voiced={selectedSound.voiced}
                glideHint={selectedSound.glideHint}
                playTrigger={mouthAnimTrigger}
                onPlaySample={(slow) => playAudio(selectedSound.keyword, slow)}
              />

              {/* 3 khung hướng dẫn tiếng Việt dễ hình dung */}
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Cách đặt lưỡi & môi:
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedSound.mouthGuideVi}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 space-y-1">
                  <p className="font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5" /> Gần giống tiếng Việt:
                  </p>
                  <p className="text-emerald-900/90 dark:text-emerald-200 leading-relaxed">
                    {selectedSound.vietnameseLike}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 space-y-1">
                  <p className="font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Tránh lỗi người Việt hay gặp:
                  </p>
                  <p className="text-amber-900/90 dark:text-amber-200 leading-relaxed">
                    {selectedSound.avoidMistakeVi}
                  </p>
                </div>
              </div>

              {/* Mặt chữ hay gặp */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Mặt chữ hay gặp trong từ điển
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSound.spellingPatterns.map((pat) => (
                    <span
                      key={pat}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                    >
                      {pat}
                    </span>
                  ))}
                </div>
              </div>

              {/* 3 từ ví dụ + Micro đọc thử + Lưu SRS */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  Thực hành đọc 3 từ mẫu
                </p>
                <div className="space-y-2">
                  {selectedSound.examples.map((ex) => {
                    const isRec = recordingWord === ex.word;
                    const isSaved = existingVocabWords.has(ex.word.trim().toLowerCase());
                    return (
                      <div
                        key={ex.word}
                        className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                              {ex.word}
                            </span>
                            <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                              {ex.ipa}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{ex.vi}</p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => playAudio(ex.word, false)}
                            className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 cursor-pointer"
                            title="Nghe từ này"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              handleSaveIpaWord(
                                ex.word,
                                ex.ipa,
                                ex.vi,
                                `Phát âm IPA /${selectedSound.symbol}/`
                              )
                            }
                            className={`p-2 rounded-lg cursor-pointer ${
                              isSaved
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-indigo-600'
                            }`}
                            title={isSaved ? 'Đã có trong Kho SRS' : 'Lưu vào Kho SRS'}
                          >
                            {isSaved ? (
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            ) : (
                              <BookmarkPlus className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => handleTestMicWord(ex.word)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                              isRec
                                ? 'bg-rose-600 text-white animate-pulse'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                            title="Bấm rồi đọc to từ này để kiểm tra"
                          >
                            {isRec ? (
                              <>
                                <MicOff className="w-3 h-3" /> Đang nghe...
                              </>
                            ) : (
                              <>
                                <Mic className="w-3 h-3" /> Đọc thử
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {spokenResult && (
                  <div
                    className={`p-3 rounded-xl text-xs border ${
                      spokenResult.matched
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    Máy nghe được: <strong>"{spokenResult.spoken}"</strong> —{' '}
                    {spokenResult.matched
                      ? `Chuẩn xác từ "${spokenResult.target}"!`
                      : `Chưa khớp hẳn "${spokenResult.target}", bạn chỉnh lại lưỡi/môi theo sơ đồ rồi thử lại nhé!`}
                  </div>
                )}
              </div>

              {/* Nút đánh dấu đã nắm */}
              <button
                onClick={() => handleToggleMastered(selectedSound.id)}
                className={`w-full py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isSelectedMastered
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSelectedMastered ? 'Đã nắm âm này (bấm để bỏ)' : 'Đánh dấu đã nắm âm này'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: CẶP ÂM DỄ NHẦM + LUYỆN TAI ================= */}
      {subTab === 'pairs' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">10 cặp âm người Việt hay đọc giống nhau nhất</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Nghe so sánh hai từ đặt sát nhau hoặc chuyển sang chế độ Luyện tai để tự kiểm tra.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setPairMode('compare')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                  pairMode === 'compare'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                So sánh trực tiếp
              </button>
              <button
                onClick={() => {
                  setPairMode('quiz');
                  startNextEarQuiz(0);
                }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg cursor-pointer ${
                  pairMode === 'quiz'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                Luyện tai nhanh
              </button>
            </div>
          </div>

          {pairMode === 'compare' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MINIMAL_PAIRS.map((pair) => (
                <div
                  key={pair.id}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                      {pair.focusLabel}
                    </span>
                    <button
                      onClick={() => playPairSequence(pair.wordA.word, pair.wordB.word)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Nghe nối tiếp A → B
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {[pair.wordA, pair.wordB].map((w, idx) => {
                      const isSaved = existingVocabWords.has(w.word.trim().toLowerCase());
                      return (
                        <div
                          key={w.word}
                          onClick={() => playAudio(w.word)}
                          className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-left space-y-1 transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-base font-extrabold text-slate-900 dark:text-white">
                              {idx === 0 ? 'A. ' : 'B. '}
                              {w.word}
                            </span>
                            <Volume2 className="w-4 h-4 text-indigo-500 shrink-0" />
                          </div>
                          <p className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                            {w.ipa}
                          </p>
                          <div className="flex items-center justify-between gap-1 pt-0.5">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {w.vi}
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSaveIpaWord(
                                  w.word,
                                  w.ipa,
                                  w.vi,
                                  `Cặp dễ nhầm: ${pair.wordA.word} / ${pair.wordB.word}`
                                );
                              }}
                              className={`inline-flex items-center gap-0.5 text-[10px] font-bold shrink-0 cursor-pointer ${
                                isSaved
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-slate-400 hover:text-indigo-600'
                              }`}
                              title={isSaved ? 'Đã có trong Kho SRS' : 'Lưu vào Kho SRS'}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5" />
                              ) : (
                                <BookmarkPlus className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                    {pair.tipVi}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="max-w-xl mx-auto p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5 text-center">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                  {activeQuizPair.focusLabel}
                </span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  Đúng: {quizScore.correct} / {quizScore.total}
                </span>
              </div>

              <div className="space-y-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Bấm nghe rồi chọn đúng từ máy vừa đọc
                </p>
                <div className="flex justify-center gap-2.5">
                  <button
                    onClick={() =>
                      playAudio(
                        quizTargetSide === 'A'
                          ? activeQuizPair.wordA.word
                          : activeQuizPair.wordB.word,
                        false
                      )
                    }
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" />
                    Nghe lại
                  </button>
                  <button
                    onClick={() =>
                      playAudio(
                        quizTargetSide === 'A'
                          ? activeQuizPair.wordA.word
                          : activeQuizPair.wordB.word,
                        true
                      )
                    }
                    className="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Nghe chậm
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(['A', 'B'] as const).map((side) => {
                  const item = side === 'A' ? activeQuizPair.wordA : activeQuizPair.wordB;
                  const isCorrectSide = side === quizTargetSide;
                  let style =
                    'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 hover:border-indigo-400';
                  if (quizPicked !== null) {
                    if (isCorrectSide) {
                      style =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
                    } else if (quizPicked === side) {
                      style =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200';
                    }
                  }

                  return (
                    <button
                      key={side}
                      onClick={() => handlePickQuizSide(side)}
                      className={`p-4 rounded-xl border-2 transition-all cursor-pointer space-y-1 ${style}`}
                    >
                      <p className="text-lg font-extrabold">{item.word}</p>
                      <p className="text-xs font-mono opacity-80">{item.ipa}</p>
                      <p className="text-[11px] opacity-75">{item.vi}</p>
                    </button>
                  );
                })}
              </div>

              {quizPicked !== null && (
                <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {quizPicked === quizTargetSide ? 'Chuẩn tai luôn! ' : 'Hơi nhầm một chút — '}
                    {activeQuizPair.tipVi}
                  </p>
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() =>
                        playPairSequence(activeQuizPair.wordA.word, activeQuizPair.wordB.word)
                      }
                      className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                    >
                      Nghe đối chiếu A → B
                    </button>
                    <button
                      onClick={() => startNextEarQuiz()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Câu tiếp theo
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: MẸO ĐỌC TỪ ĐIỂN & GHÉP VẦN ================= */}
      {subTab === 'rules' && (
        <div className="space-y-4">
          {PRONUNCIATION_RULES.map((rule) => (
            <div
              key={rule.id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5"
            >
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {rule.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {rule.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {rule.points.map((pt, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5"
                  >
                    <p className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                      {pt.label}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {pt.detail}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {pt.samples.map((s) => (
                        <button
                          key={s.text}
                          onClick={() => playAudio(s.text)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-[11px] font-semibold cursor-pointer"
                          title="Bấm để nghe mẫu"
                        >
                          <Volume2 className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span>{s.text}</span>
                          {s.note && (
                            <span className="text-slate-400 font-mono text-[10px]">({s.note})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
