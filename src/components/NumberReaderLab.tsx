import { useEffect, useState } from 'react';
import { Calculator, Volume2, Shuffle, Eye, EyeOff } from 'lucide-react';
import {
  analyzeNumberReading,
  generateRandomSample,
  type NumberReadMode,
} from '../utils/numberReader';
import { speakEnglish } from '../utils/audio';
import { useApp } from '../context/AppContext';

interface NumberReaderLabProps {
  defaultMode?: NumberReadMode;
  speechRate?: number;
}

const MODE_OPTIONS: {
  id: NumberReadMode;
  label: string;
  placeholder: string;
  defaultVal: string;
  presets: string[];
}[] = [
  {
    id: 'standard',
    label: 'Số thường',
    placeholder: 'VD: 1250408 hoặc 45,600',
    defaultVal: '1250408',
    presets: ['408', '45600', '1250408', '2000015'],
  },
  {
    id: 'time',
    label: 'Giờ giấc',
    placeholder: 'VD: 7:05, 7:45, 14:30 hoặc 8:15 PM',
    defaultVal: '07:45',
    presets: ['07:00', '07:05', '07:15', '07:30', '07:45', '19:20'],
  },
  {
    id: 'date',
    label: 'Ngày tháng',
    placeholder: 'Ngày/Tháng/Năm — VD: 06/10/2026 hoặc 22/12',
    defaultVal: '06/10/2026',
    presets: ['01/01/2026', '08/03', '06/10/2026', '20/11', '25/12/2026'],
  },
  {
    id: 'year',
    label: 'Số năm',
    placeholder: 'VD: 1900, 1905, 1998, 2006, 2026',
    defaultVal: '2026',
    presets: ['1900', '1905', '1998', '2006', '2026'],
  },
  {
    id: 'decimal',
    label: 'Thập phân',
    placeholder: 'VD: 3.14 hoặc 98.05',
    defaultVal: '3.14',
    presets: ['3.14', '0.75', '12.08', '105.62'],
  },
  {
    id: 'money',
    label: 'Giá tiền ($)',
    placeholder: 'VD: 12.50 hoặc 199.95',
    defaultVal: '12.50',
    presets: ['12.50', '4.99', '35.05', '1250'],
  },
  {
    id: 'phone',
    label: 'Số ĐT / Phòng',
    placeholder: 'VD: 0988123005 hoặc 305',
    defaultVal: '0988123005',
    presets: ['305', '0988123005', '0909555210'],
  },
];

function getModeMeta(mode: NumberReadMode) {
  return MODE_OPTIONS.find((m) => m.id === mode) || MODE_OPTIONS[0];
}

export function NumberReaderLab({
  defaultMode = 'standard',
  speechRate = 0.9,
}: NumberReaderLabProps) {
  const { data } = useApp();
  const [mode, setMode] = useState<NumberReadMode>(defaultMode);
  const [inputVal, setInputVal] = useState<string>(getModeMeta(defaultMode).defaultVal);
  const [useBritishAnd, setUseBritishAnd] = useState(false);
  const [hideAnswer, setHideAnswer] = useState(false);

  useEffect(() => {
    setMode(defaultMode);
    setInputVal(getModeMeta(defaultMode).defaultVal);
    setHideAnswer(false);
  }, [defaultMode]);

  const activeMeta = getModeMeta(mode);
  const result = analyzeNumberReading(inputVal, mode, useBritishAnd);

  const playText = (text: string, slow = false) => {
    if (!text) return;
    speakEnglish({
      text,
      accent: data.settings.voiceAccent,
      rate: slow ? Math.max(0.7, speechRate - 0.15) : speechRate,
      forceTTS: true,
    });
  };

  const handleModeChange = (nextMode: NumberReadMode) => {
    const meta = getModeMeta(nextMode);
    setMode(nextMode);
    setInputVal(meta.defaultVal);
    setHideAnswer(false);
  };

  const handleRandom = () => {
    setInputVal(generateRandomSample(mode));
    setHideAnswer(true);
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-900/60 space-y-4">
      {/* Header + Chọn chế độ */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
            Máy tách cụm & đọc Số – Giờ – Ngày – Năm
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => handleModeChange(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                mode === opt.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ô nhập + nút ngẫu nhiên */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={activeMeta.placeholder}
          className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-base font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <button
          onClick={handleRandom}
          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 cursor-pointer"
          title="Tạo mẫu ngẫu nhiên và ẩn đáp án để tự tập đọc"
        >
          <Shuffle className="w-3.5 h-3.5 text-indigo-500" />
          Thử ngẫu nhiên
        </button>

        <button
          onClick={() => setHideAnswer((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-indigo-400 cursor-pointer"
        >
          {hideAnswer ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          {hideAnswer ? 'Mở đáp án' : 'Ẩn chữ tự nhẩm'}
        </button>

        {(mode === 'standard' || mode === 'decimal' || mode === 'year' || mode === 'date') && (
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 px-2 cursor-pointer">
            <input
              type="checkbox"
              checked={useBritishAnd}
              onChange={(e) => setUseBritishAnd(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Thêm "and" (UK)
          </label>
        )}
      </div>

      {/* Các nút mẫu bấm thử nhanh */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-500 dark:text-slate-400 font-semibold">Thử nhanh:</span>
        {activeMeta.presets.map((p) => (
          <button
            key={p}
            onClick={() => {
              setInputVal(p);
              setHideAnswer(false);
            }}
            className="px-2 py-0.5 rounded-md bg-white/90 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
          >
            {mode === 'money' ? `$${p}` : p}
          </button>
        ))}
      </div>

      {/* Kết quả chia chặn trực quan */}
      {result.valid ? (
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200/80 dark:border-slate-800 space-y-3.5">
          {/* Dãy khối chia chặn */}
          <div className="flex flex-wrap items-stretch gap-2">
            {result.chunks.map((chunk, idx) => (
              <div
                key={idx}
                className={`px-3 py-2 rounded-xl border text-center min-w-[84px] flex flex-col justify-between ${
                  chunk.muted
                    ? 'bg-slate-50 dark:bg-slate-950/50 border-dashed border-slate-300 dark:border-slate-700 opacity-55'
                    : 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800'
                }`}
              >
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {chunk.labelVi}
                </span>
                <span className="text-lg font-mono font-extrabold text-slate-900 dark:text-white my-0.5">
                  {chunk.digits}
                </span>
                {!hideAnswer ? (
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {chunk.words}
                    </p>
                    {chunk.scaleEn && !chunk.muted && (
                      <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                        + {chunk.scaleEn}
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] text-slate-400">•••</span>
                )}
              </div>
            ))}
          </div>

          {/* Câu đọc hoàn chỉnh + Loa nghe */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-[220px]">
              {!hideAnswer ? (
                <>
                  <p className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                    {result.fullText}
                  </p>
                  {result.altText && (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {result.altLabel || 'Cách khác'}:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {result.altText}
                        </strong>
                      </span>
                      <button
                        onClick={() => playText(result.altText!, false)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-300 text-[11px] font-bold cursor-pointer"
                        title="Nghe cách đọc thứ 2 này"
                      >
                        <Volume2 className="w-3 h-3" /> Nghe cách này
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <button
                  onClick={() => setHideAnswer(false)}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  Đang ẩn đáp án để bạn tự đọc nhẩm — bấm vào đây hoặc "Mở đáp án" để đối chiếu
                </button>
              )}
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {result.ruleNote}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => playText(result.fullText, true)}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-950 cursor-pointer"
                title="Nghe chậm từng cụm"
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                Nghe chậm
              </button>
              <button
                onClick={() => playText(result.fullText, false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                Nghe đọc
              </button>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">{result.ruleNote}</p>
      )}
    </div>
  );
}
