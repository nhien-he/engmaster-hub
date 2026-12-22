export type VoiceAccentFilter = 'all' | 'US' | 'UK' | 'AU_NZ';

export interface VoicePreference {
  femaleVoiceUri: string;
  maleVoiceUri: string;
  narratorVoiceUri: string;
  accentFilter: VoiceAccentFilter;
}

const VOICE_PREF_KEY = 'engmaster_toeic_voice_pref_v1';
const VOICE_PREF_EVENT = 'engmaster-voice-pref-changed';

const DEFAULT_PREF: VoicePreference = {
  femaleVoiceUri: '',
  maleVoiceUri: '',
  narratorVoiceUri: '',
  accentFilter: 'all',
};

// Đã bỏ giọng trẻ con "ana" khỏi danh sách tự động chọn giọng nữ
const FEMALE_REGEX =
  /(\bfemale\b|aria|jenny|ava|emma|michelle|natasha|molly|freya|sonia|libby|samantha|karen|moira|victoria|zira|hazel|susan|clara|google us english)/i;
const MALE_REGEX =
  /(\bmale\b|andrew|guy|brian|william|mitchell|christopher|eric|ryan|steffan|davis|tony|david|mark|george|alex|daniel|aaron|oliver|liam|thomas|roger)/i;

export function loadVoicePref(): VoicePreference {
  try {
    const raw = localStorage.getItem(VOICE_PREF_KEY);
    if (!raw) return DEFAULT_PREF;
    const parsed = JSON.parse(raw) as Partial<VoicePreference>;
    return { ...DEFAULT_PREF, ...parsed };
  } catch {
    return DEFAULT_PREF;
  }
}

export function saveVoicePref(pref: VoicePreference): void {
  try {
    localStorage.setItem(VOICE_PREF_KEY, JSON.stringify(pref));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(VOICE_PREF_EVENT));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeVoicePref(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VOICE_PREF_EVENT, onChange);
  return () => window.removeEventListener(VOICE_PREF_EVENT, onChange);
}

function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase().replace('_', '-');
  if (!lang.startsWith('en')) return -100;

  let score = 0;

  if (name.includes('natural')) score += 100;
  else if (name.includes('neural') || name.includes('wavenet')) score += 95;
  else if (name.startsWith('google ')) score += 80;
  else if (/(samantha|daniel|karen|moira|serena|aaron|ava|allison|nicky|evan)/i.test(name))
    score += 65;
  else if (name.includes('microsoft') && !name.includes('desktop')) score += 45;
  else if (name.includes('desktop')) score += 20;
  else score += 35;

  // Đẩy giọng trẻ con Ana xuống sau các giọng người lớn tự nhiên
  if (/\bana\b/i.test(name)) score -= 30;

  if (lang === 'en-us') score += 15;
  else if (lang === 'en-gb') score += 13;
  else if (lang === 'en-au' || lang === 'en-nz') score += 12;
  else if (lang === 'en-ca') score += 10;

  return score;
}

export function isHighQualityVoice(v: SpeechSynthesisVoice | null): boolean {
  if (!v) return false;
  const name = v.name.toLowerCase();
  return (
    name.includes('natural') ||
    name.includes('neural') ||
    name.includes('wavenet') ||
    name.startsWith('google ')
  );
}

export function getRankedEnglishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  return all
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => {
      const diff = scoreVoice(b) - scoreVoice(a);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name);
    });
}

export function filterVoicesByAccent(
  voices: SpeechSynthesisVoice[],
  accent: VoiceAccentFilter
): SpeechSynthesisVoice[] {
  if (accent === 'all') return voices;
  const filtered = voices.filter((v) => {
    const lang = v.lang.toLowerCase().replace('_', '-');
    if (accent === 'US') return lang.startsWith('en-us');
    if (accent === 'UK') return lang.startsWith('en-gb');
    if (accent === 'AU_NZ') return lang.startsWith('en-au') || lang.startsWith('en-nz');
    return true;
  });
  return filtered.length > 0 ? filtered : voices;
}

export function subscribeVoices(onChange: () => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }
  const synth = window.speechSynthesis;
  const handler = () => onChange();
  synth.addEventListener('voiceschanged', handler);
  synth.getVoices();
  return () => {
    synth.removeEventListener('voiceschanged', handler);
  };
}

export function isLowQualityDesktopOnly(voices: SpeechSynthesisVoice[]): boolean {
  if (voices.length === 0) return false;
  return !voices.some((v) => isHighQualityVoice(v));
}

export function resolveSpeakerVoice(
  speaker: 'Man' | 'Woman' | 'Speaker',
  voices: SpeechSynthesisVoice[],
  pref: VoicePreference = loadVoicePref()
): { voice: SpeechSynthesisVoice | null; pitch: number } {
  if (voices.length === 0) {
    return { voice: null, pitch: 1.0 };
  }

  const manualUri =
    speaker === 'Woman'
      ? pref.femaleVoiceUri
      : speaker === 'Man'
      ? pref.maleVoiceUri
      : pref.narratorVoiceUri;

  if (manualUri) {
    const manualMatch = voices.find((v) => v.voiceURI === manualUri);
    if (manualMatch) {
      return { voice: manualMatch, pitch: 1.0 };
    }
  }

  const pool = filterVoicesByAccent(voices, pref.accentFilter || 'all');

  const bestFemale = pool.find((v) => FEMALE_REGEX.test(v.name)) || pool[0];
  const bestMale =
    pool.find((v) => MALE_REGEX.test(v.name) && v.voiceURI !== bestFemale.voiceURI) ||
    pool.find((v) => MALE_REGEX.test(v.name)) ||
    pool.find((v) => v.voiceURI !== bestFemale.voiceURI) ||
    pool[0];

  if (speaker === 'Woman') {
    return { voice: bestFemale, pitch: 1.0 };
  }
  if (speaker === 'Man') {
    const sameFallback = bestMale.voiceURI === bestFemale.voiceURI;
    const pitch = sameFallback && !isHighQualityVoice(bestMale) ? 0.94 : 1.0;
    return { voice: bestMale, pitch };
  }

  return { voice: pool[0], pitch: 1.0 };
}

export function createNaturalUtterance(
  text: string,
  speaker: 'Man' | 'Woman' | 'Speaker',
  rate: number,
  pref?: VoicePreference
): SpeechSynthesisUtterance {
  const voices = getRankedEnglishVoices();
  const { voice, pitch } = resolveSpeakerVoice(speaker, voices, pref ?? loadVoicePref());
  const utter = new SpeechSynthesisUtterance(text);

  if (voice) {
    utter.voice = voice;
    utter.lang = voice.lang;
  } else {
    utter.lang = 'en-US';
  }

  utter.rate = Math.min(1.5, Math.max(0.6, rate));
  utter.pitch = pitch;
  utter.volume = 1.0;
  return utter;
}

export function previewVoice(
  speaker: 'Man' | 'Woman' | 'Speaker',
  rate = 1.0,
  pref?: VoicePreference
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const sample =
    speaker === 'Woman'
      ? 'Hey there! Nice to meet you. Let’s practice speaking English together today.'
      : speaker === 'Man'
      ? 'Sure, that sounds awesome. Let me know whenever you are ready to start.'
      : 'Welcome to EngMaster Hub. Speak clearly and enjoy every conversation.';
  const utter = createNaturalUtterance(sample, speaker, rate, pref ?? loadVoicePref());
  window.speechSynthesis.speak(utter);
}

export function formatVoiceLabel(v: SpeechSynthesisVoice): string {
  const shortLang = v.lang.replace('_', '-');
  const tag = isHighQualityVoice(v) ? '★ ' : '';
  return `${tag}${v.name} (${shortLang})`;
}
