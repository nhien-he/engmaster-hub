import { useMemo, useState } from 'react';
import {
  Flame,
  BookOpen,
  CheckCircle2,
  Clock,
  Play,
  PlusCircle,
  AlertTriangle,
  Trash2,
  Check,
  RotateCcw,
  Volume2,
  Blocks,
  Mic,
  GraduationCap,
  ArrowRight,
  Compass,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { addDaysStr, isDueToday } from '../utils/audio';
import { IPA_SOUNDS, IPA_STORAGE_KEY } from '../data/ipaData';
import { BUILT_IN_VOCAB_TOPICS } from '../data/vocabTopicsData';
import type { MistakeSource, TabId } from '../types';

const VOCAB_TOPICS_STORAGE_KEY = 'engmaster_vocab_topics_v1';

interface DashboardProps {
  onQuickReview: () => void;
  onQuickAddVocab: () => void;
}

function readFoundationProgress() {
  let ipaMastered = 0;
  let topicLearned = 0;
  let topicTotal = BUILT_IN_VOCAB_TOPICS.reduce((sum, t) => sum + t.words.length, 0);

  try {
    const ipaRaw = localStorage.getItem(IPA_STORAGE_KEY);
    if (ipaRaw) {
      const parsed = JSON.parse(ipaRaw) as { masteredIds?: string[] };
      if (Array.isArray(parsed.masteredIds)) {
        ipaMastered = parsed.masteredIds.length;
      }
    }
  } catch {
    // Ignore read errors
  }

  try {
    const topicsRaw = localStorage.getItem(VOCAB_TOPICS_STORAGE_KEY);
    if (topicsRaw) {
      const parsed = JSON.parse(topicsRaw) as {
        learnedTopicWordIds?: string[];
        customVocabTopics?: { words?: unknown[] }[];
        extraWordsByTopicId?: Record<string, unknown[]>;
      };
      if (Array.isArray(parsed.learnedTopicWordIds)) {
        topicLearned = parsed.learnedTopicWordIds.length;
      }
      if (Array.isArray(parsed.customVocabTopics)) {
        for (const t of parsed.customVocabTopics) {
          if (Array.isArray(t.words)) topicTotal += t.words.length;
        }
      }
      if (parsed.extraWordsByTopicId && typeof parsed.extraWordsByTopicId === 'object') {
        for (const list of Object.values(parsed.extraWordsByTopicId)) {
          if (Array.isArray(list)) topicTotal += list.length;
        }
      }
    }
  } catch {
    // Ignore read errors
  }

  return {
    ipaMastered,
    ipaTotal: IPA_SOUNDS.length,
    topicLearned,
    topicTotal,
  };
}

export function Dashboard({ onQuickReview, onQuickAddVocab }: DashboardProps) {
  const { data, streak, setActiveTab, toggleResolveMistake, deleteMistake } = useApp();
  const [mistakeFilter, setMistakeFilter] = useState<'all' | MistakeSource>('all');
  const [showResolved, setShowResolved] = useState(false);

  const stats = useMemo(() => {
    const total = data.vocabList.length;
    const mastered = data.vocabList.filter((v) => v.srs.status === 'mastered').length;
    const due = data.vocabList.filter(
      (v) => v.srs.status === 'forgotten' || isDueToday(v.srs.nextReviewDate)
    ).length;
    const forgotten = data.vocabList.filter((v) => v.srs.status === 'forgotten').length;
    return { total, mastered, due, forgotten };
  }, [data.vocabList]);

  const foundation = useMemo(() => readFoundationProgress(), [data.studyLogs]);

  const ipaPct =
    foundation.ipaTotal > 0 ? Math.round((foundation.ipaMastered / foundation.ipaTotal) * 100) : 0;
  const topicPct =
    foundation.topicTotal > 0
      ? Math.round((foundation.topicLearned / foundation.topicTotal) * 100)
      : 0;

  const chartData = useMemo(() => {
    const logMap = new Map(data.studyLogs.map((l) => [l.date, l]));
    const days = [];
    for (let i = -6; i <= 0; i++) {
      const dateStr = addDaysStr(i);
      const log = logMap.get(dateStr);
      const shortLabel = dateStr.slice(5).split('-').reverse().join('/');
      days.push({
        name: i === 0 ? 'Hôm nay' : shortLabel,
        'Từ đã ôn': log?.vocabReviewed || 0,
        'Bài tập': log?.exercisesDone || 0,
      });
    }
    return days;
  }, [data.studyLogs]);

  const weaknessMap = useMemo(() => {
    const active = data.mistakes.filter((m) => !m.resolved);
    const counts = new Map<string, number>();
    for (const m of active) {
      counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);
  }, [data.mistakes]);

  const filteredMistakes = useMemo(() => {
    return data.mistakes.filter((m) => {
      if (!showResolved && m.resolved) return false;
      if (mistakeFilter !== 'all' && m.source !== mistakeFilter) return false;
      return true;
    });
  }, [data.mistakes, mistakeFilter, showResolved]);

  const sourceLabels: Record<MistakeSource, string> = {
    vocab: 'Từ vựng',
    grammar: 'Ngữ pháp',
    toeic: 'TOEIC',
    speaking: 'Giao tiếp',
  };

  const quickRoadmap: {
    step: string;
    title: string;
    desc: string;
    tab: TabId;
    icon: typeof Volume2;
    badge: string;
  }[] = [
    {
      step: 'Bước 1',
      title: 'Phát âm IPA chuẩn',
      desc: 'Xem mô hình lưỡi 44 âm, tập cặp dễ nhầm & mẹo ghép vần.',
      tab: 'ipa',
      icon: Volume2,
      badge: `${foundation.ipaMastered}/${foundation.ipaTotal} âm`,
    },
    {
      step: 'Bước 2',
      title: 'Từ vựng & Số–Giờ–Ngày',
      desc: '17 chủ đề nền tảng, máy tách đọc số và ôn thẻ chống quên SRS.',
      tab: 'vocab',
      icon: BookOpen,
      badge: `${foundation.topicLearned} từ chủ đề`,
    },
    {
      step: 'Bước 3',
      title: 'Ngữ pháp S-V-O',
      desc: 'Nắm khung câu cốt lõi và làm bài tập vận dụng nhanh.',
      tab: 'grammar',
      icon: Blocks,
      badge: 'Cấu trúc câu',
    },
    {
      step: 'Bước 4',
      title: 'Giao tiếp & TOEIC',
      desc: 'Luyện phản xạ nói theo tình huống và làm đề TOEIC 4 kỹ năng.',
      tab: 'speaking',
      icon: Mic,
      badge: 'Thực chiến',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Tổng quan học tập</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Duy trì nhịp độ mỗi ngày — ôn đúng từ sắp quên để nhớ lâu gấp 3 lần.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={onQuickReview}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Ôn ngay {Math.min(10, Math.max(1, stats.due))} từ sắp quên
          </button>
          <button
            onClick={onQuickAddVocab}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Nạp từ mới
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Chuỗi Streak
            </span>
            <Flame className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{streak} ngày</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Giữ lửa đều mỗi ngày</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Tổng kho từ
            </span>
            <BookOpen className="w-5 h-5 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.total}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {stats.forgotten} từ đang cần ưu tiên
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Đã thuộc vững
            </span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.mastered}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0}% kho từ vựng
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
              Cần ôn hôm nay
            </span>
            <Clock className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-rose-700 dark:text-rose-300">
            {stats.due} từ
          </p>
          <p className="text-xs text-rose-600/80 dark:text-rose-400 mt-1">
            Theo lịch chống quên SRS
          </p>
        </div>
      </div>

      {/* Tiến độ Nền tảng (IPA + Từ vựng chủ đề) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-indigo-500" />
              <span className="text-sm font-bold">Tiến độ Phát âm IPA</span>
            </div>
            <button
              onClick={() => setActiveTab('ipa')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Luyện ngay <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Đã nắm {foundation.ipaMastered} / {foundation.ipaTotal} âm chuẩn
            </span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
              {ipaPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-sky-500 transition-all"
              style={{ width: `${ipaPct}%` }}
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-bold">Từ vựng nền tảng theo chủ đề</span>
            </div>
            <button
              onClick={() => setActiveTab('vocab')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Mở chủ đề <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              Đã thuộc {foundation.topicLearned} / {foundation.topicTotal} từ
            </span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {topicPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
              style={{ width: `${topicPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Lộ trình gợi ý 4 bước cho người mới bắt đầu */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-indigo-500" />
            <h3 className="font-bold text-base">Lộ trình học gợi ý (từ gốc đến thi TOEIC)</h3>
          </div>
          <button
            onClick={() => setActiveTab('toeic')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Vào thẳng Luyện thi TOEIC
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {quickRoadmap.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.step}
                onClick={() => setActiveTab(item.tab)}
                className="group p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-left space-y-2 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
                    {item.step}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">{item.badge}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-indigo-500 shrink-0" />
                  <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    {item.title}
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart + Weakness Map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base">Hoạt động 7 ngày gần nhất</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Từ đã ôn & Bài tập</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: 'none',
                    backgroundColor: '#1e293b',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="Từ đã ôn" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Bài tập" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <h3 className="font-bold text-base">Bản đồ điểm yếu</h3>
          </div>
          {weaknessMap.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-slate-400">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mb-2" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Tuyệt vời! Chưa có lỗi sai tồn đọng.
              </p>
            </div>
          ) : (
            <div className="space-y-3 flex-1">
              {weaknessMap.map((item) => {
                const max = weaknessMap[0].count || 1;
                const pct = Math.round((item.count / max) * 100);
                return (
                  <div key={item.category}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span>{item.category}</span>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">
                        {item.count} lỗi
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Mistake Notebook */}
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base">Sổ tay lỗi sai (Mistake Notebook)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tự động gom các từ hay quên và câu làm sai để bạn xử lý dứt điểm.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'vocab', 'grammar', 'toeic', 'speaking'] as const).map((src) => (
              <button
                key={src}
                onClick={() => setMistakeFilter(src)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  mistakeFilter === src
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {src === 'all' ? 'Tất cả' : sourceLabels[src]}
              </button>
            ))}
            <button
              onClick={() => setShowResolved((v) => !v)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              {showResolved ? 'Ẩn đã khắc phục' : 'Hiện đã khắc phục'}
            </button>
          </div>
        </div>

        {filteredMistakes.length === 0 ? (
          <div className="text-center py-10 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Không có lỗi sai nào trong mục này. Giữ phong độ nhé!
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMistakes.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-xl border transition-colors ${
                  m.resolved
                    ? 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-70'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300">
                      {sourceLabels[m.source]}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      {m.category}
                    </span>
                    <span className="text-[11px] text-slate-400">{m.createdAt}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleResolveMistake(m.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        m.resolved
                          ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200'
                      }`}
                    >
                      {m.resolved ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" /> Mở lại
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5" /> Đã hiểu
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => deleteMistake(m.id)}
                      title="Xóa"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="font-medium text-sm mt-2">{m.question}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {m.userAnswer && (
                    <span className="text-rose-600 dark:text-rose-400">
                      Bạn chọn: <strong className="line-through">{m.userAnswer}</strong>
                    </span>
                  )}
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Đáp án đúng: <strong>{m.correctAnswer}</strong>
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg">
                  {m.explanation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
