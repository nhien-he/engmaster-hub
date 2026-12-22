import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Volume2,
  Blocks,
  GraduationCap,
  Mic,
  Settings,
  Sun,
  Moon,
  Flame,
  Palette,
  Shuffle,
  Pipette,
  X,
  CheckCircle2,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AccentTheme, TabId } from '../types';
import { isDueToday, stopAllAudio } from '../utils/audio';

const NAV_ITEMS: {
  id: TabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Tổng quan', shortLabel: 'Tổng quan', icon: LayoutDashboard },
  { id: 'vocab', label: 'Từ vựng & SRS', shortLabel: 'Từ vựng', icon: BookOpen },
  { id: 'ipa', label: 'Phát âm IPA', shortLabel: 'IPA', icon: Volume2 },
  { id: 'grammar', label: 'Ngữ pháp S-V-O', shortLabel: 'Ngữ pháp', icon: Blocks },
  { id: 'toeic', label: 'Luyện thi TOEIC', shortLabel: 'TOEIC', icon: GraduationCap },
  { id: 'speaking', label: 'Giao tiếp Lab', shortLabel: 'Giao tiếp', icon: Mic },
  { id: 'settings', label: 'Cài đặt', shortLabel: 'Cài đặt', icon: Settings },
];

const MOBILE_BOTTOM_ITEMS = NAV_ITEMS.filter((item) => item.id !== 'settings');

interface ColorPreset {
  id: AccentTheme;
  label: string;
  hue: number;
  blendHue: number;
  saturation: number;
}

const COLOR_PRESETS: ColorPreset[] = [
  { id: 'emerald', label: 'Ngọc lục bảo', hue: 158, blendHue: 176, saturation: 66 },
  { id: 'sage', label: 'Rêu vàng đồng', hue: 122, blendHue: 42, saturation: 54 },
  { id: 'cyan', label: 'Băng hà ngọc', hue: 192, blendHue: 168, saturation: 70 },
  { id: 'amber', label: 'Hổ phách ấm', hue: 36, blendHue: 18, saturation: 74 },
  { id: 'rose', label: 'Hồng khói đào', hue: 342, blendHue: 22, saturation: 66 },
  { id: 'violet', label: 'Oải hương dịu', hue: 266, blendHue: 215, saturation: 60 },
];

function hexToHsl(hex: string): { h: number; s: number } {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h),
    s: Math.min(90, Math.max(45, Math.round(s * 100))),
  };
}

function hslToHex(h: number, s: number, l = 52): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { data, activeTab, setActiveTab, streak, toasts, updateSettings } = useApp();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const paletteRef = useRef<HTMLDivElement>(null);

  const currentAccent = data.settings.accentTheme || 'emerald';
  const hue = data.settings.accentHue ?? 158;
  const blendHue = data.settings.accentBlendHue ?? 176;
  const sat = data.settings.accentSaturation ?? 66;

  const dueCount = data.vocabList.filter(
    (v) => v.srs.status === 'forgotten' || isDueToday(v.srs.nextReviewDate)
  ).length;

  useEffect(() => {
    if (!paletteOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [paletteOpen]);

  const handleSelectTab = (tab: TabId) => {
    stopAllAudio();
    setActiveTab(tab);
  };

  const toggleTheme = () => {
    updateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' });
  };

  const applyPreset = (p: ColorPreset) => {
    updateSettings({
      accentTheme: p.id,
      accentHue: p.hue,
      accentBlendHue: p.blendHue,
      accentSaturation: p.saturation,
    });
  };

  const handleRandomBlend = () => {
    const nextHue = Math.floor(Math.random() * 360);
    const offset = 20 + Math.floor(Math.random() * 70);
    const nextBlend = (nextHue + offset) % 360;
    const nextSat = 54 + Math.floor(Math.random() * 24);
    updateSettings({
      accentTheme: 'custom',
      accentHue: nextHue,
      accentBlendHue: nextBlend,
      accentSaturation: nextSat,
    });
  };

  const handleNativeColorPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { h, s } = hexToHsl(e.target.value);
    updateSettings({
      accentTheme: 'custom',
      accentHue: h,
      accentBlendHue: (h + 28) % 360,
      accentSaturation: s,
    });
  };

  const currentSwatchGradient = `linear-gradient(135deg, hsl(${hue}, ${sat}%, 62%), hsl(${blendHue}, ${sat}%, 52%))`;

  const renderColorStudioPopover = (positionClass: string) => (
    <div
      className={`${positionClass} z-50 w-72 sm:w-80 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-2xl space-y-4`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="w-4 h-4 rounded-full ring-2 ring-slate-200 dark:ring-slate-700"
            style={{ background: currentSwatchGradient }}
          />
          <span className="text-xs font-bold tracking-tight">Xưởng pha màu lai dịu</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleRandomBlend}
            title="Phối ngẫu nhiên"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:text-indigo-500 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3 h-3" /> Ngẫu nhiên
          </button>
          <button
            onClick={() => setPaletteOpen(false)}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 6 Quick Presets */}
      <div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
          Gợi ý tông lai đẹp
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {COLOR_PRESETS.map((p) => {
            const active = currentAccent === p.id;
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0"
                  style={{
                    background: `linear-gradient(135deg, hsl(${p.hue}, ${p.saturation}%, 64%), hsl(${p.blendHue}, ${p.saturation}%, 54%))`,
                  }}
                />
                <span className="truncate">{p.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sliders */}
      <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Màu chính (360°)</span>
            <span className="font-mono text-slate-400">{hue}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={hue}
            onChange={(e) =>
              updateSettings({ accentTheme: 'custom', accentHue: Number(e.target.value) })
            }
            className="w-full hue-slider cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Màu lai chuyển sắc</span>
            <span className="font-mono text-slate-400">{blendHue}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={359}
            value={blendHue}
            onChange={(e) =>
              updateSettings({ accentTheme: 'custom', accentBlendHue: Number(e.target.value) })
            }
            className="w-full hue-slider cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-1">
            <span className="font-medium text-slate-600 dark:text-slate-300">Độ dịu ↔ Độ tươi</span>
            <span className="font-mono text-slate-400">{sat}%</span>
          </div>
          <input
            type="range"
            min={42}
            max={88}
            value={sat}
            onChange={(e) =>
              updateSettings({ accentTheme: 'custom', accentSaturation: Number(e.target.value) })
            }
            style={{
              background: `linear-gradient(to right, hsl(${hue}, 38%, 55%), hsl(${hue}, 88%, 55%))`,
            }}
            className="w-full soft-slider cursor-pointer"
          />
        </div>
      </div>

      {/* Native full color picker + Live Pill Preview */}
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold cursor-pointer transition-colors">
          <Pipette className="w-3.5 h-3.5 text-indigo-500" />
          <span>Bảng màu tự do</span>
          <input
            type="color"
            value={hslToHex(hue, sat)}
            onChange={handleNativeColorPick}
            className="sr-only"
          />
        </label>

        <div className="nav-pill-active px-3 py-1 rounded-lg text-[11px] font-semibold">
          Xem thử viền lai
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={paletteRef}
      className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors"
    >
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800/80 z-30">
        <div className="relative px-4 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800/80 space-y-3.5">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 flex items-center justify-center text-white font-extrabold tracking-tight shadow-sm">
              N
            </div>
            <div className="leading-tight">
              <div className="text-base font-bold text-slate-900 dark:text-white">
                EngMaster Hub
              </div>
              <div className="text-xs font-semibold text-sky-500 dark:text-sky-400">
                Built by Nhiên
              </div>
            </div>
          </div>

          {/* Nút Sáng/Tối + Nút mở Xưởng Pha Màu */}
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800">
            <button
              onClick={toggleTheme}
              title="Chuyển Sáng / Tối"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-xs text-[11px] font-medium hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors cursor-pointer"
            >
              {data.settings.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" /> Sáng
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" /> Tối
                </>
              )}
            </button>

            <button
              onClick={() => setPaletteOpen((o) => !o)}
              title="Mở bảng chọn màu lai tự do"
              className={`flex-1 inline-flex items-center justify-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                paletteOpen
                  ? 'nav-pill-active'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:text-indigo-500 shadow-xs'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full ring-1 ring-white/60 shrink-0"
                style={{ background: currentSwatchGradient }}
              />
              <span>Bảng màu</span>
              <Palette className="w-3.5 h-3.5 opacity-75" />
            </button>
          </div>

          {/* Popover trên Desktop */}
          {paletteOpen &&
            renderColorStudioPopover('hidden md:block absolute left-3 top-[calc(100%+8px)]')}
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'nav-pill-active font-semibold'
                    : 'border border-transparent text-slate-600 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.id === 'vocab' && dueCount > 0 && (
                  <span
                    className={`px-2 py-0.5 text-xs rounded-full font-semibold ${
                      isActive
                        ? 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                        : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300'
                    }`}
                  >
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/40">
            <div className="flex items-center gap-2.5">
              <Flame className="w-5 h-5 text-amber-500" />
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Chuỗi ngày học</p>
                <p className="text-sm font-bold text-amber-700 dark:text-amber-300">
                  {streak} ngày liên tiếp
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 via-indigo-500 to-purple-500 text-white flex items-center justify-center font-extrabold shadow-xs">
            N
          </div>
          <span className="font-bold text-sm">EngMaster Hub</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPaletteOpen((o) => !o)}
            title="Bảng màu"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
          >
            <span
              className="w-3.5 h-3.5 rounded-full"
              style={{ background: currentSwatchGradient }}
            />
            <Palette className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleTheme}
            title="Chuyển Sáng / Tối"
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            {data.settings.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => handleSelectTab('settings')}
            title="Cài đặt"
            className={`p-2 rounded-lg cursor-pointer transition-colors ${
              activeTab === 'settings'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Popover trên Mobile */}
      {paletteOpen && renderColorStudioPopover('md:hidden fixed top-16 right-3')}

      {/* Main Content */}
      <main className="md:pl-64 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">{children}</div>
      </main>

      {/* Mobile Bottom Navigation (6 tab học chính, gọn gàng trên màn hình nhỏ) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-1 py-1.5">
        <div className="grid grid-cols-6 gap-0.5">
          {MOBILE_BOTTOM_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleSelectTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-lg text-[10px] font-medium cursor-pointer ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/60'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-full px-0.5">{item.shortLabel}</span>
                {item.id === 'vocab' && dueCount > 0 && (
                  <span className="absolute top-0.5 right-1.5 w-2 h-2 rounded-full bg-indigo-400" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notifications */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
              toast.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800 text-white border-slate-700'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 shrink-0" />}
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
