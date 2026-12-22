export type TabId = 'dashboard' | 'vocab' | 'grammar' | 'toeic' | 'speaking' | 'settings'
  | 'dashboard'
  | 'vocab'
  | 'ipa'
  | 'grammar'
  | 'toeic'
  | 'speaking'
  | 'settings';

export type SRSStatus = 'new' | 'learning' | 'forgotten' | 'mastered';
export type SRSRating = 'again' | 'hard' | 'good' | 'easy';
export type VoiceAccent = 'en-US' | 'en-GB' | 'en-AU';
export type MistakeSource = 'vocab' | 'grammar' | 'toeic' | 'speaking';
export type AccentTheme = 'emerald' | 'sage' | 'cyan' | 'amber' | 'rose' | 'violet' | 'custom';

export interface SRSData {
  interval: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
  status: SRSStatus;
  lastReviewed?: string;
}

export interface UserSentence {
  id: string;
  text: string;
  aiFeedback?: string;
  createdAt: string;
}

export interface VocabItem {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  audioUrl?: string;
  wordFamily: string[];
  collocations: string[];
  confusingNotes?: string;
  tags: string[];
  sourceContext?: string;
  userSentences: UserSentence[];
  srs: SRSData;
  createdAt: string;
}

export interface MistakeItem {
  id: string;
  source: MistakeSource;
  category: string;
  question: string;
  userAnswer?: string;
  correctAnswer: string;
  explanation: string;
  vocabId?: string;
  resolved: boolean;
  createdAt: string;
}

export interface StudyLog {
  date: string; // YYYY-MM-DD
  vocabReviewed: number;
  exercisesDone: number;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  accentTheme: AccentTheme;
  accentHue: number; // 0 - 360
  accentBlendHue: number; // 0 - 360
  accentSaturation: number; // 40 - 90
  voiceAccent: VoiceAccent;
  speechRate: number;
  autoPlayAudio: boolean;
  geminiApiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  syncProfileId: string;
}

export interface AppData {
  vocabList: VocabItem[];
  mistakes: MistakeItem[];
  studyLogs: StudyLog[];
  settings: UserSettings;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
