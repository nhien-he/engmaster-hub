import type { SRSData, SRSRating, VoiceAccent } from '../types';

export function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysStr(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isDueToday(nextReviewDate: string): boolean {
  if (!nextReviewDate) return true;
  return nextReviewDate <= getTodayStr();
}

export function calculateNextSRS(current: SRSData, rating: SRSRating): SRSData {
  const today = getTodayStr();
  const ease = Number.isFinite(current.easeFactor) ? current.easeFactor : 2.5;
  const interval = Number.isFinite(current.interval) ? current.interval : 0;
  const reps = Number.isFinite(current.repetitions) ? current.repetitions : 0;

  if (rating === 'again') {
    return {
      interval: 0,
      repetitions: 0,
      easeFactor: Math.max(1.3, Number((ease - 0.2).toFixed(2))),
      nextReviewDate: today,
      status: 'forgotten',
      lastReviewed: today,
    };
  }

  if (rating === 'hard') {
    return {
      interval: 1,
      repetitions: Math.max(1, reps),
      easeFactor: Math.max(1.3, Number((ease - 0.15).toFixed(2))),
      nextReviewDate: addDaysStr(1),
      status: 'learning',
      lastReviewed: today,
    };
  }

  if (rating === 'good') {
    const nextInterval = reps === 0 ? 3 : Math.max(3, Math.round(Math.max(1, interval) * ease));
    return {
      interval: nextInterval,
      repetitions: reps + 1,
      easeFactor: ease,
      nextReviewDate: addDaysStr(nextInterval),
      status: nextInterval >= 14 ? 'mastered' : 'learning',
      lastReviewed: today,
    };
  }

  // easy
  const nextInterval = reps === 0 ? 7 : Math.max(7, Math.round(Math.max(2, interval) * ease * 1.3));
  return {
    interval: nextInterval,
    repetitions: reps + 1,
    easeFactor: Math.min(3.0, Number((ease + 0.15).toFixed(2))),
    nextReviewDate: addDaysStr(nextInterval),
    status: 'mastered',
    lastReviewed: today,
  };
}

let currentAudioEl: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let speakSessionId = 0;
let lastSpeakKey = '';
let lastSpeakTimestamp = 0;

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function normalizeLang(lang: string): string {
  return lang.replace('_', '-').toLowerCase();
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  accent: VoiceAccent
): SpeechSynthesisVoice | undefined {
  const target = normalizeLang(accent);
  const exactVoices = voices.filter((v) => normalizeLang(v.lang) === target);

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    let score = 0;
    if (name.includes('natural') || name.includes('neural')) score += 4;
    if (name.includes('google')) score += 3;
    if (name.includes('online')) score += 2;
    if (!v.localService) score += 1;
    return score;
  };

  if (exactVoices.length > 0) {
    return [...exactVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  const englishVoices = voices.filter((v) => normalizeLang(v.lang).startsWith('en'));
  if (englishVoices.length > 0) {
    return [...englishVoices].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
  }

  return undefined;
}

export function stopAllAudio(): void {
  speakSessionId += 1;

  if (currentAudioEl) {
    currentAudioEl.onended = null;
    currentAudioEl.onerror = null;
    try {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
      currentAudioEl.src = '';
    } catch {
      // Ignore cleanup errors
    }
    currentAudioEl = null;
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }
}

export interface SpeakOptions {
  text: string;
  audioUrl?: string;
  accent?: VoiceAccent;
  rate?: number;
  forceTTS?: boolean;
}

export function speakEnglish({
  text,
  audioUrl,
  accent = 'en-US',
  rate = 1,
  forceTTS = false,
}: SpeakOptions): void {
  const cleanText = text.trim();
  if (!cleanText) return;

  const now = Date.now();
  const dedupeKey = `${cleanText.toLowerCase()}|${accent}|${rate.toFixed(2)}|${audioUrl || ''}|${Boolean(forceTTS)}`;
  // Chặn gọi lặp trong 350ms (khắc phục React StrictMode & double-click)
  if (dedupeKey === lastSpeakKey && now - lastSpeakTimestamp < 350) {
    return;
  }
  lastSpeakKey = dedupeKey;
  lastSpeakTimestamp = now;

  stopAllAudio();
  const mySession = speakSessionId;

  const playTTS = () => {
    if (mySession !== speakSessionId) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = accent;
    utterance.rate = rate;

    const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
    const best = pickBestVoice(voices, accent);
    if (best) utterance.voice = best;

    window.speechSynthesis.speak(utterance);
  };

  if (audioUrl && !forceTTS && rate === 1) {
    let fallbackTriggered = false;
    const triggerFallbackOnce = () => {
      if (fallbackTriggered || mySession !== speakSessionId) return;
      fallbackTriggered = true;
      currentAudioEl = null;
      playTTS();
    };

    try {
      const audio = new Audio(audioUrl);
      currentAudioEl = audio;
      audio.onended = () => {
        if (mySession === speakSessionId) currentAudioEl = null;
      };
      audio.onerror = triggerFallbackOnce;
      audio.play().catch(triggerFallbackOnce);
      return;
    } catch {
      triggerFallbackOnce();
      return;
    }
  }

  playTTS();
}

export interface DictionaryResult {
  ipa: string;
  partOfSpeech: string;
  exampleEn: string;
  audioUrl?: string;
}

interface ApiPhonetic {
  text?: string;
  audio?: string;
}

interface ApiDefinition {
  definition?: string;
  example?: string;
}

interface ApiMeaning {
  partOfSpeech?: string;
  definitions?: ApiDefinition[];
}

interface ApiEntry {
  phonetic?: string;
  phonetics?: ApiPhonetic[];
  meanings?: ApiMeaning[];
}

export async function lookupDictionary(word: string): Promise<DictionaryResult | null> {
  const cleanWord = word.trim().toLowerCase();
  if (!cleanWord) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`,
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as ApiEntry[];
    const first = data?.[0];
    if (!first) return null;

    const ipa =
      first.phonetic ||
      first.phonetics?.find((p) => p.text && p.text.trim().length > 0)?.text ||
      '';

    const audioUrl = first.phonetics?.find((p) => p.audio && p.audio.trim().length > 0)?.audio;

    const firstMeaning = first.meanings?.[0];
    const partOfSpeech = firstMeaning?.partOfSpeech || 'noun';

    let exampleEn = '';
    for (const meaning of first.meanings || []) {
      const found = meaning.definitions?.find((d) => d.example);
      if (found?.example) {
        exampleEn = found.example;
        break;
      }
    }

    return { ipa, partOfSpeech, exampleEn, audioUrl };
  } catch {
    clearTimeout(timeout);
    return null;
  }
}
