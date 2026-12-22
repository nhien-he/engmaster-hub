import React, { useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Download,
  Upload,
  RotateCcw,
  KeyRound,
  Eye,
  EyeOff,
  Sparkles,
  Loader2,
  Database,
  CloudUpload,
  CloudDownload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { VoiceAccent } from '../types';
import { getTodayStr, speakEnglish } from '../utils/audio';
import { testGeminiConnection } from '../utils/geminiClient';
import { COMM_STORAGE_KEY } from '../data/commData';
import { IPA_STORAGE_KEY } from '../data/ipaData';

const VOCAB_TOPICS_STORAGE_KEY = 'engmaster_vocab_topics_v1';

interface ModuleBackupExtras {
  version: number;
  vocabTopics?: unknown;
  commLab?: unknown;
  ipaProgress?: unknown;
}

function safeReadJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function SettingsSection() {
  const {
    data,
    updateSettings,
    importDataJson,
    resetDemoData,
    syncToSupabase,
    pullFromSupabase,
    showToast,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showKey, setShowKey] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ ok: boolean; detail: string } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [storageVersion, setStorageVersion] = useState(0);

  const backupSummary = useMemo(() => {
    const ipaRaw = safeReadJson(IPA_STORAGE_KEY) as { masteredIds?: string[] } | null;
    const topicsRaw = safeReadJson(VOCAB_TOPICS_STORAGE_KEY) as {
      learnedTopicWordIds?: string[];
      customVocabTopics?: unknown[];
    } | null;
    const commRaw = safeReadJson(COMM_STORAGE_KEY) as {
      customDailyTopics?: unknown[];
      customScenarios?: unknown[];
    } | null;

    return {
      vocabCount: data.vocabList.length,
      ipaCount: Array.isArray(ipaRaw?.masteredIds) ? ipaRaw.masteredIds.length : 0,
      topicLearnedCount: Array.isArray(topicsRaw?.learnedTopicWordIds)
        ? topicsRaw.learnedTopicWordIds.length
        : 0,
      customPacksCount:
        (Array.isArray(topicsRaw?.customVocabTopics) ? topicsRaw.customVocabTopics.length : 0) +
        (Array.isArray(commRaw?.customDailyTopics) ? commRaw.customDailyTopics.length : 0) +
        (Array.isArray(commRaw?.customScenarios) ? commRaw.customScenarios.length : 0),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.vocabList.length, storageVersion]);

  const handleExportFullBackup = () => {
    try {
      const extras: ModuleBackupExtras = {
        version: 1,
        vocabTopics: safeReadJson(VOCAB_TOPICS_STORAGE_KEY),
        commLab: safeReadJson(COMM_STORAGE_KEY),
        ipaProgress: safeReadJson(IPA_STORAGE_KEY),
      };

      const fullPayload = {
        ...data,
        __engmasterExtras: extras,
      };

      const blob = new Blob([JSON.stringify(fullPayload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `engmaster-hub-full-backup-${getTodayStr()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast('Đã xuất file sao lưu đầy đủ (SRS + IPA + Chủ đề + Giao tiếp)!', 'success');
    } catch {
      showToast('Không thể tạo file sao lưu lúc này.', 'error');
    }
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawText = reader.result;

      try {
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        const extras = parsed.__engmasterExtras as ModuleBackupExtras | undefined;

        if (extras && typeof extras === 'object') {
          if (extras.vocabTopics) {
            localStorage.setItem(VOCAB_TOPICS_STORAGE_KEY, JSON.stringify(extras.vocabTopics));
          }
          if (extras.commLab) {
            localStorage.setItem(COMM_STORAGE_KEY, JSON.stringify(extras.commLab));
          }
          if (extras.ipaProgress) {
            localStorage.setItem(IPA_STORAGE_KEY, JSON.stringify(extras.ipaProgress));
          }

          const coreOnly = { ...parsed };
          delete coreOnly.__engmasterExtras;
          importDataJson(JSON.stringify(coreOnly));
          setStorageVersion((v) => v + 1);
          showToast('Đã khôi phục trọn bộ dữ liệu (SRS + IPA + Chủ đề + Giao tiếp)!', 'success');
          return;
        }
      } catch {
        // File cũ hoặc lỗi định dạng -> để importDataJson xử lý thông báo chuẩn
      }

      importDataJson(rawText);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleTestAiKey = async () => {
    if (!data.settings.geminiApiKey.trim()) {
      showToast('Vui lòng dán Gemini API Key trước khi kiểm tra.', 'info');
      return;
    }
    setTestingAi(true);
    setAiStatus(null);
    const res = await testGeminiConnection(data.settings.geminiApiKey);
    setTestingAi(false);

    if (res.ok) {
      const detail = `Kết nối thành công (${res.model} • ${res.endpointType}).`;
      setAiStatus({ ok: true, detail });
      showToast(detail, 'success');
    } else {
      const codePart = res.status ? `Mã ${res.status}: ` : '';
      const detail = `${codePart}${res.errorMessage || 'API Key chưa hợp lệ hoặc bị giới hạn.'}`;
      setAiStatus({ ok: false, detail });
      showToast(detail, 'error');
    }
  };

  const handlePushCloud = async () => {
    setSyncing(true);
    await syncToSupabase();
    setSyncing(false);
  };

  const handlePullCloud = async () => {
    setSyncing(true);
    await pullFromSupabase();
    setSyncing(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Cài đặt & Kết nối</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tùy chỉnh giọng đọc, sao lưu dữ liệu, gắn Gemini API Key và đồng bộ đám mây.
        </p>
      </div>

      {/* 1. Giọng đọc & Âm thanh */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-indigo-500" />
            Giọng đọc & Tốc độ phát âm
          </h3>
          <button
            onClick={() =>
              speakEnglish({
                text: 'Welcome to EngMaster Hub Pro.',
                accent: data.settings.voiceAccent,
                rate: data.settings.speechRate,
                forceTTS: true,
              })
            }
            className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold cursor-pointer"
          >
            Nghe thử giọng
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Giọng đọc ưu tiên</label>
            <select
              value={data.settings.voiceAccent}
              onChange={(e) => updateSettings({ voiceAccent: e.target.value as VoiceAccent })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="en-US">Anh - Mỹ (en-US)</option>
              <option value="en-GB">Anh - Anh (en-GB)</option>
              <option value="en-AU">Anh - Úc (en-AU)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span>Tốc độ đọc</span>
              <span className="font-mono text-indigo-500">
                {data.settings.speechRate.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              value={data.settings.speechRate}
              onChange={(e) => updateSettings({ speechRate: Number(e.target.value) })}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={data.settings.autoPlayAudio}
            onChange={(e) => updateSettings({ autoPlayAudio: e.target.checked })}
            className="rounded border-slate-300 text-indigo-600"
          />
          <span>Tự động phát âm khi mở thẻ Flashcard mới</span>
        </label>
      </div>

      {/* 2. Sao lưu & Khôi phục cục bộ (Trọn bộ 4 kho dữ liệu) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h3 className="font-bold text-base">Sao lưu & Khôi phục toàn bộ dữ liệu</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Xuất 1 file <code>.json</code> duy nhất bao gồm Kho từ SRS, tiến độ 44 âm IPA, từ vựng
            theo chủ đề và các bài Giao tiếp Lab bạn đã tạo.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Kho từ SRS</span>
            <strong className="text-sm font-extrabold">{backupSummary.vocabCount} từ</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Phát âm IPA</span>
            <strong className="text-sm font-extrabold">{backupSummary.ipaCount} / 44 âm</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Từ chủ đề đã học</span>
            <strong className="text-sm font-extrabold">{backupSummary.topicLearnedCount} từ</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Bộ tự tạo (AI)</span>
            <strong className="text-sm font-extrabold">{backupSummary.customPacksCount} bộ</strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExportFullBackup}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Download className="w-4 h-4" /> Xuất bản sao lưu đầy đủ (.json)
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4" /> Nhập từ file (.json)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            onClick={resetDemoData}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Khôi phục dữ liệu mẫu
          </button>
        </div>
      </div>

      {/* 3. Bộ não Gia sư AI (Gemini API Key) */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div>
          <h3 className="font-bold text-base flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-amber-500" />
            Bộ não Gia sư AI (Gemini API Key - Tùy chọn)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hỗ trợ cả key Google AI Studio (<code>AIza...</code>) và key Vertex AI Express (
            <code>AQ....</code>). Key chỉ lưu cục bộ trên máy bạn.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              value={data.settings.geminiApiKey}
              onChange={(e) => {
                updateSettings({ geminiApiKey: e.target.value.trim() });
                setAiStatus(null);
              }}
              placeholder="Dán mã API Key (AIza... hoặc AQ....)"
              className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            onClick={handleTestAiKey}
            disabled={testingAi || !data.settings.geminiApiKey.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold shrink-0 cursor-pointer"
          >
            {testingAi ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Kiểm tra kết nối
          </button>
        </div>

        {aiStatus && (
          <div
            className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
              aiStatus.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
            }`}
          >
            {aiStatus.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span className="break-all">{aiStatus.detail}</span>
          </div>
        )}
      </div>

      {/* 4. Đồng bộ Đám mây Supabase */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="font-bold text-base flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-500" />
          Đồng bộ Đám mây Supabase (Tùy chọn)
        </h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Supabase Project URL</label>
            <input
              type="text"
              value={data.settings.supabaseUrl}
              onChange={(e) => updateSettings({ supabaseUrl: e.target.value })}
              placeholder="https://xxxxx.supabase.co"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Supabase Anon Key</label>
            <input
              type="password"
              value={data.settings.supabaseAnonKey}
              onChange={(e) => updateSettings({ supabaseAnonKey: e.target.value })}
              placeholder="eyJhbGciOi..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Mã hồ sơ đồng bộ (Profile ID)</label>
            <input
              type="text"
              value={data.settings.syncProfileId}
              onChange={(e) => updateSettings({ syncProfileId: e.target.value })}
              placeholder="my-engmaster-profile"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={handlePushCloud}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" /> Đẩy dữ liệu lên mây
          </button>
          <button
            onClick={handlePullCloud}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 text-xs font-semibold cursor-pointer"
          >
            <CloudDownload className="w-4 h-4" /> Kéo dữ liệu về máy
          </button>
        </div>
      </div>
    </div>
  );
}
