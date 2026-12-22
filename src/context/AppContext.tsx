import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AppData,
  MistakeItem,
  SRSRating,
  StudyLog,
  TabId,
  ToastMessage,
  UserSettings,
  VocabItem,
} from '../types';
import {
  createSeedMistakes,
  createSeedStudyLogs,
  createSeedVocab,
  DEFAULT_SETTINGS,
} from '../data/seedData';
import { TOEIC_STORAGE_KEY } from '../data/toeicTypes';
import { addDaysStr, calculateNextSRS, getTodayStr } from '../utils/audio';

const STORAGE_KEY = 'engmaster_hub_pro_v1';

const KNOWN_EXTRA_KEYS = [
  TOEIC_STORAGE_KEY,
  'engmaster_toeic_writing_v1',
  'engmaster_toeic_speaking_v1',
  'engmaster_toeic_voice_pref_v1',
];

type BackupBundle = Partial<AppData> & {
  extraModules?: Record<string, unknown>;
};

function collectExtraStorage(): Record<string, unknown> {
  const extras: Record<string, unknown> = {};
  try {
    const keys = new Set<string>(KNOWN_EXTRA_KEYS);
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('engmaster_') && k !== STORAGE_KEY) {
        keys.add(k);
      }
    }
    keys.forEach((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      try {
        extras[key] = JSON.parse(raw);
      } catch {
        extras[key] = raw;
      }
    });
  } catch {
    // Ignore storage read errors
  }
  return extras;
}

function restoreExtraStorage(extras: unknown): number {
  if (!extras || typeof extras !== 'object' || Array.isArray(extras)) return 0;
  let count = 0;
  Object.entries(extras as Record<string, unknown>).forEach(([key, value]) => {
    if (!key || key === STORAGE_KEY || value === undefined || value === null) return;
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      count += 1;
    } catch {
      // Ignore storage quota errors
    }
  });
  return count;
}

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppData>;
      if (Array.isArray(parsed.vocabList)) {
        return {
          vocabList: parsed.vocabList,
          mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
          studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fallback to seed data if storage is corrupted
  }
  return {
    vocabList: createSeedVocab(),
    mistakes: createSeedMistakes(),
    studyLogs: createSeedStudyLogs(),
    settings: DEFAULT_SETTINGS,
    updatedAt: new Date().toISOString(),
  };
}

function computeStreak(logs: StudyLog[]): number {
  const activeDates = new Set(
    logs.filter((l) => l.vocabReviewed > 0 || l.exercisesDone > 0).map((l) => l.date)
  );
  let streak = 0;
  let offset = activeDates.has(getTodayStr()) ? 0 : -1;
  while (activeDates.has(addDaysStr(offset))) {
    streak += 1;
    offset -= 1;
  }
  return streak;
}

function applyDynamicAccent(hue: number, blendHue: number, saturation: number) {
  const root = document.documentElement;
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const h2 = ((Math.round(blendHue) % 360) + 360) % 360;
  const s = Math.min(90, Math.max(40, Math.round(saturation)));
  const sSoft = Math.max(35, s - 8);
  const sDeep = Math.max(30, s - 14);

  // Tự tinh chỉnh độ sáng tối ưu cho vùng màu vàng/xanh nõn chuối để chữ trắng luôn sắc nét
  const isBrightHue = h >= 42 && h <= 105;
  const l600 = isBrightHue ? 34 : 39;
  const l500 = isBrightHue ? 43 : 48;

  const vars: Record<string, string> = {
    '--accent-grad-from': `hsla(${h}, ${s}%, 62%, 0.22)`,
    '--accent-grad-to': `hsla(${h2}, ${s}%, 56%, 0.14)`,
    '--accent-border': `hsla(${h}, ${s}%, 68%, 0.44)`,
    '--accent-glow': `hsla(${h}, ${s}%, 58%, 0.28)`,
    '--accent-text-dark': `hsl(${h}, ${Math.min(92, s + 10)}%, 84%)`,
    '--accent-text-light': `hsl(${h}, ${s}%, 26%)`,
    '--logo-grad-from': `hsl(${h}, ${s}%, 54%)`,
    '--logo-grad-to': `hsl(${h2}, ${s}%, 42%)`,

    '--color-indigo-50': `hsl(${h}, ${sSoft}%, 96%)`,
    '--color-indigo-100': `hsl(${h}, ${sSoft}%, 91%)`,
    '--color-indigo-200': `hsl(${h}, ${sSoft}%, 82%)`,
    '--color-indigo-300': `hsl(${h}, ${s}%, 71%)`,
    '--color-indigo-400': `hsl(${h}, ${s}%, 59%)`,
    '--color-indigo-500': `hsl(${h}, ${s}%, ${l500}%)`,
    '--color-indigo-600': `hsl(${h}, ${s}%, ${l600}%)`,
    '--color-indigo-700': `hsl(${h}, ${s}%, 31%)`,
    '--color-indigo-800': `hsl(${h}, ${sSoft}%, 25%)`,
    '--color-indigo-900': `hsl(${h}, ${sDeep}%, 19%)`,
    '--color-indigo-950': `hsl(${h}, ${sDeep}%, 11%)`,
  };

  Object.entries(vars).forEach(([key, value]) => {
    root.style.setProperty(key, value);
  });
}

export interface NewVocabInput {
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  exampleVi: string;
  audioUrl?: string;
  wordFamily?: string[];
  collocations?: string[];
  confusingNotes?: string;
  tags?: string[];
  sourceContext?: string;
}

interface AppContextValue {
  data: AppData;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  streak: number;
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  addVocab: (input: NewVocabInput) => boolean;
  bulkAddVocab: (items: NewVocabInput[]) => number;
  updateVocab: (id: string, updates: Partial<VocabItem>) => void;
  deleteVocab: (id: string) => void;
  reviewVocab: (id: string, rating: SRSRating) => void;
  addUserSentence: (vocabId: string, text: string, aiFeedback?: string) => void;
  addMistake: (mistake: Omit<MistakeItem, 'id' | 'resolved' | 'createdAt'>) => void;
  toggleResolveMistake: (id: string) => void;
  deleteMistake: (id: string) => void;
  recordExerciseDone: (count?: number) => void;
  updateSettings: (updates: Partial<UserSettings>) => void;
  exportDataJson: () => void;
  importDataJson: (jsonText: string) => boolean;
  resetDemoData: () => void;
  syncToSupabase: () => Promise<boolean>;
  pullFromSupabase: () => Promise<{ ok: boolean; remoteUpdatedAt?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadInitialData());
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const hue = data.settings.accentHue ?? DEFAULT_SETTINGS.accentHue;
    const blendHue = data.settings.accentBlendHue ?? DEFAULT_SETTINGS.accentBlendHue;
    const sat = data.settings.accentSaturation ?? DEFAULT_SETTINGS.accentSaturation;
    applyDynamicAccent(hue, blendHue, sat);
  }, [
    data.settings.theme,
    data.settings.accentHue,
    data.settings.accentBlendHue,
    data.settings.accentSaturation,
  ]);

  const showToast = (message: string, type: ToastMessage['type'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const bumpTodayLog = (
    logs: StudyLog[],
    field: 'vocabReviewed' | 'exercisesDone',
    amount: number
  ): StudyLog[] => {
    const today = getTodayStr();
    const existing = logs.find((l) => l.date === today);
    if (existing) {
      return logs.map((l) => (l.date === today ? { ...l, [field]: l[field] + amount } : l));
    }
    return [
      ...logs,
      {
        date: today,
        vocabReviewed: field === 'vocabReviewed' ? amount : 0,
        exercisesDone: field === 'exercisesDone' ? amount : 0,
      },
    ];
  };

  const createVocabObject = (input: NewVocabInput): VocabItem => ({
    id: `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    word: input.word.trim(),
    ipa: input.ipa.trim(),
    partOfSpeech: input.partOfSpeech.trim() || 'noun',
    meaningVi: input.meaningVi.trim(),
    exampleEn: input.exampleEn.trim(),
    exampleVi: input.exampleVi.trim(),
    audioUrl: input.audioUrl,
    wordFamily: input.wordFamily || [],
    collocations: input.collocations || [],
    confusingNotes: input.confusingNotes?.trim() || '',
    tags: input.tags && input.tags.length > 0 ? input.tags : ['TOEIC'],
    sourceContext: input.sourceContext,
    userSentences: [],
    srs: {
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      nextReviewDate: getTodayStr(),
      status: 'new',
    },
    createdAt: getTodayStr(),
  });

  const addVocab = (input: NewVocabInput): boolean => {
    const normalized = input.word.trim().toLowerCase();
    if (!normalized) return false;
    const exists = data.vocabList.some((v) => v.word.toLowerCase() === normalized);
    if (exists) {
      showToast(`Từ "${input.word}" đã có sẵn trong kho!`, 'info');
      return false;
    }
    const newItem = createVocabObject(input);
    setData((prev) => ({
      ...prev,
      vocabList: [newItem, ...prev.vocabList],
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Đã thêm từ "${newItem.word}" vào kho!`);
    return true;
  };

  const bulkAddVocab = (items: NewVocabInput[]): number => {
    const existingSet = new Set(data.vocabList.map((v) => v.word.toLowerCase()));
    const toAdd: VocabItem[] = [];
    for (const item of items) {
      const key = item.word.trim().toLowerCase();
      if (key && !existingSet.has(key)) {
        existingSet.add(key);
        toAdd.push(createVocabObject(item));
      }
    }
    if (toAdd.length === 0) {
      showToast('Không có từ mới hợp lệ nào được thêm (có thể đã trùng).', 'info');
      return 0;
    }
    setData((prev) => ({
      ...prev,
      vocabList: [...toAdd, ...prev.vocabList],
      updatedAt: new Date().toISOString(),
    }));
    showToast(`Đã nạp thành công ${toAdd.length} từ mới!`);
    return toAdd.length;
  };

  const updateVocab = (id: string, updates: Partial<VocabItem>) => {
    setData((prev) => ({
      ...prev,
      vocabList: prev.vocabList.map((v) => (v.id === id ? { ...v, ...updates } : v)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const deleteVocab = (id: string) => {
    setData((prev) => ({
      ...prev,
      vocabList: prev.vocabList.filter((v) => v.id !== id),
      updatedAt: new Date().toISOString(),
    }));
    showToast('Đã xóa từ vựng.', 'info');
  };

  const reviewVocab = (id: string, rating: SRSRating) => {
    setData((prev) => {
      const target = prev.vocabList.find((v) => v.id === id);
      if (!target) return prev;
      const nextSrs = calculateNextSRS(target.srs, rating);

      let nextMistakes = prev.mistakes;
      if (rating === 'again') {
        const alreadyLogged = prev.mistakes.some((m) => m.vocabId === id && !m.resolved);
        if (!alreadyLogged) {
          nextMistakes = [
            {
              id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              source: 'vocab',
              category: 'Từ vựng hay quên',
              question: `Nghĩa & cách dùng của "${target.word}" ${target.ipa}`,
              correctAnswer: target.meaningVi,
              explanation: target.exampleEn
                ? `Ví dụ: ${target.exampleEn}`
                : 'Ôn lại trong chế độ Flashcard hoặc Nghe-chép.',
              vocabId: target.id,
              resolved: false,
              createdAt: getTodayStr(),
            },
            ...prev.mistakes,
          ];
        }
      }

      return {
        ...prev,
        vocabList: prev.vocabList.map((v) => (v.id === id ? { ...v, srs: nextSrs } : v)),
        mistakes: nextMistakes,
        studyLogs: bumpTodayLog(prev.studyLogs, 'vocabReviewed', 1),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const addUserSentence = (vocabId: string, text: string, aiFeedback?: string) => {
    if (!text.trim()) return;
    setData((prev) => ({
      ...prev,
      vocabList: prev.vocabList.map((v) =>
        v.id === vocabId
          ? {
              ...v,
              userSentences: [
                {
                  id: `us-${Date.now()}`,
                  text: text.trim(),
                  aiFeedback,
                  createdAt: getTodayStr(),
                },
                ...v.userSentences,
              ],
            }
          : v
      ),
      studyLogs: bumpTodayLog(prev.studyLogs, 'exercisesDone', 1),
      updatedAt: new Date().toISOString(),
    }));
  };

  const addMistake = (mistake: Omit<MistakeItem, 'id' | 'resolved' | 'createdAt'>) => {
    const newMistake: MistakeItem = {
      ...mistake,
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      resolved: false,
      createdAt: getTodayStr(),
    };
    setData((prev) => ({
      ...prev,
      mistakes: [newMistake, ...prev.mistakes],
      updatedAt: new Date().toISOString(),
    }));
  };

  const toggleResolveMistake = (id: string) => {
    setData((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, resolved: !m.resolved } : m)),
      updatedAt: new Date().toISOString(),
    }));
  };

  const deleteMistake = (id: string) => {
    setData((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
      updatedAt: new Date().toISOString(),
    }));
  };

  const recordExerciseDone = (count = 1) => {
    setData((prev) => ({
      ...prev,
      studyLogs: bumpTodayLog(prev.studyLogs, 'exercisesDone', count),
      updatedAt: new Date().toISOString(),
    }));
  };

  const updateSettings = (updates: Partial<UserSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
      updatedAt: new Date().toISOString(),
    }));
  };

  const exportDataJson = () => {
    const bundle: BackupBundle = {
      ...data,
      extraModules: collectExtraStorage(),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engmaster-backup-${getTodayStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file sao lưu JSON (gồm Từ vựng & trọn bộ TOEIC)!');
  };

  const importDataJson = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as BackupBundle;
      if (!Array.isArray(parsed.vocabList)) {
        showToast('File JSON không đúng định dạng EngMaster Hub.', 'error');
        return false;
      }
      const restoredExtras = restoreExtraStorage(parsed.extraModules);
      setData({
        vocabList: parsed.vocabList,
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        updatedAt: new Date().toISOString(),
      });
      showToast(
        restoredExtras > 0
          ? `Khôi phục thành công ${parsed.vocabList.length} từ vựng và ${restoredExtras} kho dữ liệu TOEIC/mô-đun!`
          : `Khôi phục thành công ${parsed.vocabList.length} từ vựng!`
      );
      return true;
    } catch {
      showToast('Không thể đọc file JSON. Vui lòng kiểm tra lại.', 'error');
      return false;
    }
  };

  const resetDemoData = () => {
    setData({
      vocabList: createSeedVocab(),
      mistakes: createSeedMistakes(),
      studyLogs: createSeedStudyLogs(),
      settings: data.settings,
      updatedAt: new Date().toISOString(),
    });
    showToast('Đã khôi phục 20 từ vựng và dữ liệu mẫu ban đầu.', 'info');
  };

  const syncToSupabase = async (): Promise<boolean> => {
    const { supabaseUrl, supabaseAnonKey, syncProfileId } = data.settings;
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      showToast('Vui lòng nhập Supabase URL và Anon Key trước.', 'error');
      return false;
    }
    try {
      const cleanUrl = supabaseUrl.trim().replace(/\/$/, '');
      const fullPayload: BackupBundle = {
        ...data,
        extraModules: collectExtraStorage(),
      };
      const res = await fetch(`${cleanUrl}/rest/v1/user_sync_data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey.trim(),
          Authorization: `Bearer ${supabaseAnonKey.trim()}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: syncProfileId.trim() || 'my-engmaster-profile',
          payload: fullPayload,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        showToast(`Lỗi đẩy lên Supabase (Mã ${res.status}). Hãy kiểm tra bảng SQL.`, 'error');
        return false;
      }
      showToast('Đã đồng bộ trọn bộ dữ liệu (gồm TOEIC) lên Supabase thành công!');
      return true;
    } catch {
      showToast('Không kết nối được tới Supabase. Kiểm tra lại URL hoặc mạng.', 'error');
      return false;
    }
  };

  const pullFromSupabase = async (): Promise<{ ok: boolean; remoteUpdatedAt?: string }> => {
    const { supabaseUrl, supabaseAnonKey, syncProfileId } = data.settings;
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      showToast('Vui lòng nhập Supabase URL và Anon Key trước.', 'error');
      return { ok: false };
    }
    try {
      const cleanUrl = supabaseUrl.trim().replace(/\/$/, '');
      const profile = encodeURIComponent(syncProfileId.trim() || 'my-engmaster-profile');
      const res = await fetch(`${cleanUrl}/rest/v1/user_sync_data?id=eq.${profile}&select=*`, {
        headers: {
          apikey: supabaseAnonKey.trim(),
          Authorization: `Bearer ${supabaseAnonKey.trim()}`,
        },
      });
      if (!res.ok) {
        showToast(`Lỗi tải dữ liệu từ Supabase (Mã ${res.status}).`, 'error');
        return { ok: false };
      }
      const rows = (await res.json()) as {
        payload?: AppData & { extraModules?: Record<string, unknown> };
        updated_at?: string;
      }[];
      const remote = rows?.[0];
      if (!remote?.payload) {
        showToast('Chưa có bản sao lưu nào trên đám mây cho Profile ID này.', 'info');
        return { ok: false };
      }
      const { extraModules, ...corePayload } = remote.payload;
      restoreExtraStorage(extraModules);

      setData((prev) => ({
        ...corePayload,
        settings: {
          ...prev.settings,
          ...(corePayload.settings || {}),
          supabaseUrl: prev.settings.supabaseUrl,
          supabaseAnonKey: prev.settings.supabaseAnonKey,
          syncProfileId: prev.settings.syncProfileId,
        },
      }));
      showToast('Đã tải và đồng bộ trọn bộ dữ liệu từ Supabase về máy!');
      return { ok: true, remoteUpdatedAt: remote.updated_at };
    } catch {
      showToast('Không thể kết nối Supabase để kéo dữ liệu.', 'error');
      return { ok: false };
    }
  };

  const streak = useMemo(() => computeStreak(data.studyLogs), [data.studyLogs]);

  return (
    <AppContext.Provider
      value={{
        data,
        activeTab,
        setActiveTab,
        streak,
        toasts,
        showToast,
        addVocab,
        bulkAddVocab,
        updateVocab,
        deleteVocab,
        reviewVocab,
        addUserSentence,
        addMistake,
        toggleResolveMistake,
        deleteMistake,
        recordExerciseDone,
        updateSettings,
        exportDataJson,
        importDataJson,
        resetDemoData,
        syncToSupabase,
        pullFromSupabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
