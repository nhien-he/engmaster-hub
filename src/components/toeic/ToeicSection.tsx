import { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Headphones,
  PenTool,
  Mic,
  CheckCircle2,
  Clock,
  Award,
} from 'lucide-react';
import {
  TOEIC_SKILL_BLUEPRINT,
  TOEIC_STORAGE_KEY,
  type ToeicSavedState,
  type ToeicSkill,
} from '../../data/toeicTypes';
import { ToeicReading } from './ToeicReading';
import { ToeicListening } from './ToeicListening';
import { ToeicWriting } from './ToeicWriting';
import { ToeicSpeaking } from './ToeicSpeaking';

const DEFAULT_TOEIC_STATE: ToeicSavedState = {
  activeSkill: 'reading',
  part5AiItems: [],
  part6AiPassages: [],
  part7AiPassages: [],
  part2AiItems: [],
  part34AiSets: [],
  answers: {},
  completedCount: 0,
  correctCount: 0,
};

function loadToeicState(): ToeicSavedState {
  try {
    const raw = localStorage.getItem(TOEIC_STORAGE_KEY);
    if (!raw) return DEFAULT_TOEIC_STATE;
    const parsed = JSON.parse(raw) as Partial<ToeicSavedState>;
    return { ...DEFAULT_TOEIC_STATE, ...parsed };
  } catch {
    return DEFAULT_TOEIC_STATE;
  }
}

const SKILL_TABS: { id: ToeicSkill; label: string; icon: typeof BookOpenCheck }[] = [
  { id: 'reading', label: 'Reading (P5–7)', icon: BookOpenCheck },
  { id: 'listening', label: 'Listening (P1–4)', icon: Headphones },
  { id: 'writing', label: 'Writing (Q1–8)', icon: PenTool },
  { id: 'speaking', label: 'Speaking (Q1–11)', icon: Mic },
];

export function ToeicSection() {
  const [toeicState, setToeicState] = useState<ToeicSavedState>(() => loadToeicState());

  useEffect(() => {
    try {
      localStorage.setItem(TOEIC_STORAGE_KEY, JSON.stringify(toeicState));
    } catch {
      // Ignore storage quota errors
    }
  }, [toeicState]);

  const activeSkill = toeicState.activeSkill;
  const blueprint = TOEIC_SKILL_BLUEPRINT[activeSkill];
  const accuracy =
    toeicState.completedCount > 0
      ? Math.round((toeicState.correctCount / toeicState.completedCount) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header + 4-Skill Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Luyện thi TOEIC 4 Kỹ năng</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bám sát cấu trúc đề thi chuẩn ETS (Listening & Reading 990đ + Speaking & Writing 400đ).
          </p>
        </div>

        <div className="inline-flex flex-nowrap items-center gap-1.5 bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl shrink-0 overflow-x-auto max-w-full w-fit">
          {SKILL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSkill === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setToeicState((prev) => ({ ...prev, activeSkill: tab.id }))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Thanh tổng quan cấu trúc ETS của kỹ năng đang chọn */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
              {blueprint.badge}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Thời lượng chuẩn: {blueprint.totalTime}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Đã luyện: {toeicState.completedCount} câu
            </span>
            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              Độ chính xác: {accuracy}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {blueprint.parts.map((part) => (
            <div
              key={part.code}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                  {part.code}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">{part.count}</span>
              </div>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-1">
                {part.name}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Khu vực nội dung đủ 4 kỹ năng TOEIC */}
      {activeSkill === 'reading' && (
        <ToeicReading toeicState={toeicState} setToeicState={setToeicState} />
      )}
      {activeSkill === 'listening' && (
        <ToeicListening toeicState={toeicState} setToeicState={setToeicState} />
      )}
      {activeSkill === 'writing' && <ToeicWriting />}
      {activeSkill === 'speaking' && <ToeicSpeaking />}
    </div>
  );
}
