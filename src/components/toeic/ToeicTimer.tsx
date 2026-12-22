import { useEffect, useState } from 'react';
import { Clock, Pause, Play, RotateCcw } from 'lucide-react';

interface ToeicTimerProps {
  /** Thời gian làm bài / trả lời (giây) */
  durationSeconds: number;
  /** Thời gian chuẩn bị trước khi trả lời (dùng cho Speaking, mặc định 0) */
  prepSeconds?: number;
  autoStart?: boolean;
  onPhaseChange?: (phase: 'prep' | 'main' | 'done') => void;
  onFinish?: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ToeicTimer({
  durationSeconds,
  prepSeconds = 0,
  autoStart = false,
  onPhaseChange,
  onFinish,
}: ToeicTimerProps) {
  const [phase, setPhase] = useState<'prep' | 'main' | 'done'>(prepSeconds > 0 ? 'prep' : 'main');
  const [secondsLeft, setSecondsLeft] = useState<number>(
    prepSeconds > 0 ? prepSeconds : durationSeconds
  );
  const [running, setRunning] = useState<boolean>(autoStart);

  useEffect(() => {
    const initialPhase = prepSeconds > 0 ? 'prep' : 'main';
    setPhase(initialPhase);
    setSecondsLeft(prepSeconds > 0 ? prepSeconds : durationSeconds);
    setRunning(autoStart);
  }, [durationSeconds, prepSeconds, autoStart]);

  useEffect(() => {
    if (!running || phase === 'done') return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (phase === 'prep') {
          setPhase('main');
          onPhaseChange?.('main');
          return durationSeconds;
        }

        setPhase('done');
        setRunning(false);
        onPhaseChange?.('done');
        onFinish?.();
        return 0;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [running, phase, durationSeconds, onPhaseChange, onFinish]);

  const handleReset = () => {
    const initialPhase = prepSeconds > 0 ? 'prep' : 'main';
    setPhase(initialPhase);
    setSecondsLeft(prepSeconds > 0 ? prepSeconds : durationSeconds);
    setRunning(false);
    onPhaseChange?.(initialPhase);
  };

  const totalCurrent = phase === 'prep' ? prepSeconds : durationSeconds;
  const isWarning = phase === 'main' && totalCurrent > 0 && secondsLeft <= Math.max(10, totalCurrent * 0.2);

  return (
    <div
      className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
        phase === 'done'
          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300'
          : phase === 'prep'
          ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
          : isWarning
          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
      }`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" />
      {prepSeconds > 0 && (
        <span className="uppercase text-[10px] opacity-80">
          {phase === 'prep' ? 'Chuẩn bị' : phase === 'main' ? 'Trả lời' : 'Hết giờ'}
        </span>
      )}
      <span className="font-mono text-sm tabular-nums">{formatTime(secondsLeft)}</span>

      <div className="flex items-center gap-1 pl-1 border-l border-current/20">
        <button
          onClick={() => setRunning((r) => !r)}
          disabled={phase === 'done'}
          className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer"
          title={running ? 'Tạm dừng' : 'Bắt đầu'}
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          onClick={handleReset}
          className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          title="Đặt lại đồng hồ"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
