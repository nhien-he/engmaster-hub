import { useEffect, useState } from 'react';
import { SlidersHorizontal, Volume2, X } from 'lucide-react';
import {
  filterVoicesByAccent,
  formatVoiceLabel,
  getRankedEnglishVoices,
  isLowQualityDesktopOnly,
  loadVoicePref,
  previewVoice,
  resolveSpeakerVoice,
  saveVoicePref,
  subscribeVoicePref,
  subscribeVoices,
  type VoiceAccentFilter,
  type VoicePreference,
} from '../utils/toeicVoice';

interface VoicePickerButtonProps {
  rate?: number;
}

const ACCENT_OPTIONS: { id: VoiceAccentFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'US', label: 'Mỹ (US)' },
  { id: 'UK', label: 'Anh (UK)' },
  { id: 'AU_NZ', label: 'Úc / NZ (vibe Rosé)' },
];

export function VoicePickerButton({ rate = 0.95 }: VoicePickerButtonProps) {
  const [open, setOpen] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => getRankedEnglishVoices());
  const [pref, setPref] = useState<VoicePreference>(() => loadVoicePref());

  useEffect(() => {
    const syncVoices = () => setVoices(getRankedEnglishVoices());
    const syncPref = () => setPref(loadVoicePref());
    syncVoices();
    const unsubV = subscribeVoices(syncVoices);
    const unsubP = subscribeVoicePref(syncPref);
    return () => {
      unsubV();
      unsubP();
    };
  }, []);

  const updatePref = (patch: Partial<VoicePreference>) => {
    setPref((prev) => {
      const next = { ...prev, ...patch };
      saveVoicePref(next);
      return next;
    });
  };

  const filteredVoices = filterVoicesByAccent(voices, pref.accentFilter || 'all');
  const activeWoman = resolveSpeakerVoice('Woman', voices, pref).voice;
  const desktopOnly = isLowQualityDesktopOnly(voices);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
          open
            ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
            : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
        }`}
        title="Đổi giọng đọc dùng chung toàn app"
      >
        <SlidersHorizontal className="w-3.5 h-3.5" />
        Đổi giọng đọc
      </button>

      {open && (
        <div className="absolute right-0 mt-2 z-40 w-80 sm:w-96 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-slate-800 dark:text-slate-100">
              Giọng đọc dùng chung (TOEIC & Giao tiếp)
            </span>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Lọc nhanh theo Accent */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Chọn chất giọng (Accent):</span>
            <div className="flex flex-wrap gap-1.5">
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() =>
                    updatePref({
                      accentFilter: opt.id,
                      femaleVoiceUri: '',
                      maleVoiceUri: '',
                      narratorVoiceUri: '',
                    })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    pref.accentFilter === opt.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chọn cụ thể giọng Nữ & Nam */}
          <div className="space-y-2">
            {(
              [
                { key: 'femaleVoiceUri', label: 'Giọng chính / Nữ (Giao tiếp & AI)', speaker: 'Woman' },
                { key: 'maleVoiceUri', label: 'Giọng Nam (Gợi ý & Hội thoại)', speaker: 'Man' },
              ] as const
            ).map((item) => (
              <div
                key={item.key}
                className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    {item.label}
                  </span>
                  <button
                    onClick={() => previewVoice(item.speaker, rate, pref)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" /> Nghe thử
                  </button>
                </div>
                <select
                  value={pref[item.key]}
                  onChange={(e) => updatePref({ [item.key]: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                >
                  <option value="">Tự động chọn giọng mượt nhất</option>
                  {filteredVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {formatVoiceLabel(v)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            Đang đọc: <strong>{activeWoman?.name || 'Mặc định'}</strong>.{' '}
            {desktopOnly ? (
              <span className="text-amber-600 dark:text-amber-400 font-semibold">
                Trình duyệt hiện chỉ có giọng Desktop cũ — mở web bằng Microsoft Edge để dùng miễn phí
                giọng Natural (Natasha AU, Molly NZ, Aria US) cực mượt.
              </span>
            ) : (
              <span>Mẹo: chọn Accent Úc/NZ trên Edge sẽ có giọng Natasha / Molly rất nhẹ và êm.</span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
