import { useApp } from '../context/AppContext';
import type { VoiceAccent } from '../types';
import { stopAllAudio } from '../utils/audio';

const ACCENTS: { id: VoiceAccent; label: string; title: string }[] = [
  { id: 'en-US', label: 'US', title: 'Giọng Anh - Mỹ (en-US)' },
  { id: 'en-GB', label: 'UK', title: 'Giọng Anh - Anh (en-GB)' },
  { id: 'en-AU', label: 'AU', title: 'Giọng Anh - Úc (en-AU)' },
];

export function QuickAccentSwitch() {
  const { data, updateSettings } = useApp();
  const current = data.settings.voiceAccent;

  const handlePick = (accent: VoiceAccent) => {
    if (accent === current) return;
    stopAllAudio();
    updateSettings({ voiceAccent: accent });
  };

  return (
    <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg font-semibold">
      <span className="text-[11px] text-slate-500 mr-0.5">Giọng:</span>
      {ACCENTS.map((acc) => (
        <button
          key={acc.id}
          type="button"
          onClick={() => handlePick(acc.id)}
          title={acc.title}
          className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
            current === acc.id
              ? 'bg-indigo-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400'
          }`}
        >
          {acc.label}
        </button>
      ))}
    </div>
  );
}
