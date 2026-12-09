import React from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  Lightbulb,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  ScanEye,
  Settings,
  Share2,
  Sun,
  Sunset,
  Undo2,
} from 'lucide-react';
import type { CameraPreset, LightingMood, StudioSection } from '../studio/types';

interface TopToolbarProps {
  activeSection: StudioSection;
  templateNameAr: string;
  cameraPresets: CameraPreset[];
  activeCamId: string;
  lightingMood: LightingMood;
  lightsOn: boolean;
  roofVisible: boolean;
  canUndo: boolean;
  canRedo: boolean;
  leftOpen: boolean;
  rightOpen: boolean;
  onChangeSection: (section: StudioSection) => void;
  onSelectCamera: (preset: CameraPreset) => void;
  onOpenTemplates: () => void;
  onChangeMood: (mood: LightingMood) => void;
  onToggleLights: () => void;
  onToggleRoof: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  activeSection,
  templateNameAr,
  cameraPresets,
  activeCamId,
  lightingMood,
  lightsOn,
  roofVisible,
  canUndo,
  canRedo,
  leftOpen,
  rightOpen,
  onChangeSection,
  onSelectCamera,
  onOpenTemplates,
  onChangeMood,
  onToggleLights,
  onToggleRoof,
  onUndo,
  onRedo,
  onOpenExport,
  onOpenSettings,
  onToggleLeft,
  onToggleRight,
}) => {
  return (
    <header className="no-print fixed top-3 right-3 left-3 z-20 flex flex-col gap-2 pointer-events-none">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        {/* Brand + Dedicated Section Switcher */}
        <div className="studio-glass pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-2xl">
          <button
            type="button"
            onClick={onToggleRight}
            className="hidden md:flex items-center justify-center w-8 h-8 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-amber-200 transition"
            title={rightOpen ? 'إخفاء لوحة الخصائص' : 'إظهار لوحة الخصائص'}
          >
            {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>

          <span className="text-sm font-bold text-amber-200 whitespace-nowrap hidden sm:inline">
            استوديو 3D
          </span>

          {/* Dedicated Section Switcher */}
          <div className="flex items-center bg-stone-900/85 p-0.5 rounded-xl border border-stone-800">
            <button
              type="button"
              onClick={() => {
                onChangeSection('studio');
                onOpenTemplates();
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeSection === 'studio'
                  ? 'bg-amber-600 text-white'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{templateNameAr}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('photo3d')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeSection === 'photo3d'
                  ? 'bg-amber-600 text-white'
                  : 'text-amber-200 hover:bg-stone-800'
              }`}
            >
              <ScanEye className="w-3.5 h-3.5" />
              <span>صورة ← 3D</span>
            </button>
          </div>
        </div>

        {/* Center Camera Presets (Desktop/Tablet) */}
        <nav className="studio-glass pointer-events-auto hidden xl:flex items-center gap-1 p-1.5 rounded-2xl">
          {cameraPresets.map((preset) => {
            const active = activeCamId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCamera(preset)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition whitespace-nowrap flex items-center gap-1.5 ${
                  active
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-stone-300 hover:bg-stone-800/80 hover:text-amber-100'
                }`}
              >
                <Camera className="w-3.5 h-3.5 opacity-80" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions: Lighting Mood, Undo/Redo, Export, Catalog Toggle */}
        <div className="studio-glass pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-2xl">
          {/* Lighting Mood Segmented Control */}
          <div className="hidden sm:flex items-center bg-stone-900/80 p-0.5 rounded-xl border border-stone-800">
            <button
              type="button"
              onClick={() => onChangeMood('daylight')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                lightingMood === 'daylight' ? 'bg-sky-600 text-white' : 'text-stone-400 hover:text-stone-100'
              }`}
              title="نهاري مشرق"
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">نهاري</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMood('golden')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                lightingMood === 'golden' ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-stone-100'
              }`}
              title="غروب دافئ"
            >
              <Sunset className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">غروب</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMood('night')}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition whitespace-nowrap ${
                lightingMood === 'night' ? 'bg-indigo-600 text-white' : 'text-stone-400 hover:text-stone-100'
              }`}
              title="إضاءة ليلية"
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">ليلي</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleLights}
            className={`p-2 rounded-xl text-xs font-semibold transition border ${
              lightsOn
                ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                : 'bg-stone-800/80 border-stone-700 text-stone-400'
            }`}
            title="تشغيل/إطفاء الإضاءة المخفية"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleRoof}
            className={`p-2 rounded-xl text-xs font-semibold transition border flex items-center gap-1 ${
              roofVisible
                ? 'bg-stone-800/80 border-stone-700 text-stone-200 hover:bg-stone-700'
                : 'bg-amber-600/25 border-amber-400/40 text-amber-200'
            }`}
            title={roofVisible ? 'إخفاء السقف' : 'إظهار السقف'}
          >
            {roofVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span className="hidden md:inline text-[11px]">السقف</span>
          </button>

          <div className="w-px h-5 bg-stone-700/70 mx-0.5" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-amber-200 disabled:opacity-35 transition"
            title="تراجع (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-amber-200 disabled:opacity-35 transition"
            title="إعادة (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-2.5 py-1.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 border border-stone-700 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
            title="إعدادات مزودي API"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">الإعدادات</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">تصدير ومشاركة</span>
          </button>

          <button
            type="button"
            onClick={onToggleLeft}
            className="hidden md:flex items-center justify-center w-8 h-8 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-amber-200 transition"
            title={leftOpen ? 'إخفاء الكتالوج والعناصر' : 'إظهار الكتالوج والعناصر'}
          >
            {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Compact Horizontal Room Strip on Tablet / Mobile / Medium Desktop */}
      <div className="xl:hidden flex items-center justify-between gap-2">
        <div className="studio-glass pointer-events-auto flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full studio-scroll">
          {cameraPresets.map((preset) => {
            const active = activeCamId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectCamera(preset)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition whitespace-nowrap shrink-0 ${
                  active ? 'bg-amber-600 text-white' : 'text-stone-300 hover:bg-stone-800/80'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenTemplates}
          className="sm:hidden studio-glass pointer-events-auto p-2 rounded-xl text-amber-200 shrink-0"
          title="القوالب"
        >
          <Layers className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
