import React from 'react';
import {
  Copy,
  EyeOff,
  Maximize2,
  Move,
  Palette,
  RotateCw,
  Ruler,
  Trash2,
  X,
} from 'lucide-react';
import type {
  FloorStyle,
  FurnitureSnapshot,
  MaterialFinish,
  SnapStep,
  TransformMode,
} from '../studio/types';
import {
  DESIGNER_PALETTE,
  FINISH_LABELS,
  FLOOR_LABELS,
  WALL_PALETTE,
} from '../studio/materials';

interface InspectorSidebarProps {
  selectedItem: FurnitureSnapshot | null;
  transformMode: TransformMode;
  snapStep: SnapStep;
  floorStyle: FloorStyle;
  wallColorHex: string;
  onDeselect: () => void;
  onSetMode: (mode: TransformMode) => void;
  onSetSnap: (step: SnapStep) => void;
  onRotate45: () => void;
  onDuplicate: () => void;
  onHideSelected: () => void;
  onDeleteSelected: () => void;
  onChangeColor: (hex: string, recordUndo: boolean) => void;
  onChangeFinish: (finish: MaterialFinish) => void;
  onChangeFloor: (style: FloorStyle) => void;
  onChangeWallColor: (hex: string) => void;
  isMobileSheet?: boolean;
}

const FINISH_LIST: MaterialFinish[] = ['fabric', 'velvet', 'leather', 'wood', 'marble', 'metal'];
const FLOOR_LIST: FloorStyle[] = ['walnut', 'oak', 'marble_light', 'marble_dark', 'concrete', 'whitewash'];

export const InspectorSidebar: React.FC<InspectorSidebarProps> = ({
  selectedItem,
  transformMode,
  snapStep,
  floorStyle,
  wallColorHex,
  onDeselect,
  onSetMode,
  onSetSnap,
  onRotate45,
  onDuplicate,
  onHideSelected,
  onDeleteSelected,
  onChangeColor,
  onChangeFinish,
  onChangeFloor,
  onChangeWallColor,
  isMobileSheet = false,
}) => {
  return (
    <div
      className={`flex flex-col gap-3.5 text-stone-100 ${
        isMobileSheet
          ? 'w-full'
          : 'studio-glass w-76 rounded-2xl p-4 max-h-[calc(100vh-5.5rem)] overflow-y-auto studio-scroll'
      }`}
    >
      {/* Selected Item Header & Live Dimensions */}
      <div className="flex items-center justify-between border-b border-stone-800 pb-2.5">
        <span className="text-xs font-bold text-amber-200">خصائص العنصر المحدد</span>
        {selectedItem && (
          <button
            type="button"
            onClick={onDeselect}
            className="text-[11px] text-stone-400 hover:text-white flex items-center gap-1"
          >
            <span>إلغاء</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!selectedItem ? (
        <div className="text-xs text-stone-400 bg-stone-900/60 p-3 rounded-xl text-center leading-relaxed border border-stone-800/80">
          انقر على أي قطعة أثاث داخل المشهد ثلاثي الأبعاد لتحريكها أو تدويرها أو تعديل خامتها ولونها.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {/* Item Title + Room + Live Dimensions Badge */}
          <div className="bg-stone-900/75 p-2.5 rounded-xl border border-amber-500/25 flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-white truncate">{selectedItem.name}</span>
              <span className="text-[11px] text-amber-300 shrink-0">{selectedItem.room}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-stone-300 pt-1 border-t border-stone-800">
              <span className="flex items-center gap-1 text-stone-400">
                <Ruler className="w-3 h-3 text-amber-400" />
                <span>الأبعاد:</span>
              </span>
              <span className="font-mono-nums text-amber-100" dir="ltr">
                {selectedItem.dimensions.w.toFixed(2)} × {selectedItem.dimensions.d.toFixed(2)} × {selectedItem.dimensions.h.toFixed(2)} m
              </span>
            </div>
          </div>

          {/* Transform Mode: Translate / Rotate / Scale */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onSetMode('translate')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                transformMode === 'translate'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 hover:bg-stone-700 text-stone-300'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span>نقل</span>
            </button>
            <button
              type="button"
              onClick={() => onSetMode('rotate')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                transformMode === 'rotate'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 hover:bg-stone-700 text-stone-300'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>تدوير</span>
            </button>
            <button
              type="button"
              onClick={() => onSetMode('scale')}
              className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 transition ${
                transformMode === 'scale'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 hover:bg-stone-700 text-stone-300'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>حجم</span>
            </button>
          </div>

          {/* Grid Snapping */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-stone-400">الالتقاط الشبكي:</span>
            <div className="flex items-center gap-1 bg-stone-900/80 p-0.5 rounded-lg border border-stone-800">
              {([0, 0.1, 0.25] as SnapStep[]).map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => onSetSnap(step)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono-nums transition ${
                    snapStep === step
                      ? 'bg-amber-600 text-white'
                      : 'text-stone-400 hover:text-stone-100'
                  }`}
                >
                  {step === 0 ? 'حر' : `${step}m`}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Item Actions */}
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={onRotate45}
              className="py-1.5 px-1.5 rounded-xl text-[11px] font-semibold bg-stone-800/90 hover:bg-stone-700 text-amber-100 flex items-center justify-center gap-1 transition"
              title="تدوير 45 درجة"
            >
              <span>45°</span>
            </button>
            <button
              type="button"
              onClick={onDuplicate}
              className="py-1.5 px-1.5 rounded-xl text-[11px] font-semibold bg-stone-800/90 hover:bg-stone-700 text-sky-200 flex items-center justify-center gap-1 transition"
              title="نسخ العنصر"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onHideSelected}
              className="py-1.5 px-1.5 rounded-xl text-[11px] font-semibold bg-stone-800/90 hover:bg-stone-700 text-stone-200 flex items-center justify-center gap-1 transition"
              title="إخفاء العنصر"
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              className="py-1.5 px-1.5 rounded-xl text-[11px] font-semibold bg-rose-950/70 hover:bg-rose-900 text-rose-200 flex items-center justify-center gap-1 transition"
              title="حذف العنصر"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* PBR Surface Finish Selector */}
          <div>
            <span className="text-[11px] text-stone-400 block mb-1.5">نوع الخامة (PBR Finish):</span>
            <div className="grid grid-cols-2 gap-1">
              {FINISH_LIST.map((fin) => (
                <button
                  key={fin}
                  type="button"
                  onClick={() => onChangeFinish(fin)}
                  className={`px-2 py-1 rounded-lg text-[11px] text-right truncate transition ${
                    selectedItem.finish === fin
                      ? 'bg-amber-600/30 border border-amber-400/50 text-amber-100 font-semibold'
                      : 'bg-stone-900/60 hover:bg-stone-800 text-stone-300 border border-stone-800/70'
                  }`}
                >
                  {FINISH_LABELS[fin]}
                </button>
              ))}
            </div>
          </div>

          {/* Designer Palette + HEX Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] text-stone-400 flex items-center gap-1">
                <Palette className="w-3 h-3" />
                <span>اللون:</span>
              </span>
              <span className="text-[11px] font-mono-nums text-stone-300 uppercase" dir="ltr">
                {selectedItem.colorHex}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {DESIGNER_PALETTE.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => onChangeColor(swatch.hex, true)}
                  title={swatch.name}
                  className={`w-6 h-6 rounded-full border-2 transition hover:scale-110 ${
                    selectedItem.colorHex.toLowerCase() === swatch.hex.toLowerCase()
                      ? 'border-amber-400 scale-110'
                      : 'border-white/25'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
              <label
                className="w-6 h-6 rounded-full border border-stone-500 overflow-hidden cursor-pointer flex items-center justify-center bg-stone-800"
                title="لون مخصص"
              >
                <input
                  type="color"
                  value={selectedItem.colorHex}
                  onChange={(e) => onChangeColor(e.target.value, false)}
                  onBlur={(e) => onChangeColor(e.target.value, true)}
                  className="w-8 h-8 -m-1 cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Global Room Surfaces: Flooring & Wall Paint */}
      <div className="border-t border-stone-800 pt-3 flex flex-col gap-2.5">
        <span className="text-xs font-bold text-amber-200">تشطيبات الغرفة (الأرضية والجدران)</span>

        <div>
          <span className="text-[11px] text-stone-400 block mb-1">الأرضية:</span>
          <div className="grid grid-cols-2 gap-1">
            {FLOOR_LIST.map((fl) => (
              <button
                key={fl}
                type="button"
                onClick={() => onChangeFloor(fl)}
                className={`px-2 py-1 rounded-lg text-[11px] text-right truncate transition ${
                  floorStyle === fl
                    ? 'bg-amber-600/30 border border-amber-400/50 text-amber-100 font-semibold'
                    : 'bg-stone-900/60 hover:bg-stone-800 text-stone-300 border border-stone-800/70'
                }`}
              >
                {FLOOR_LABELS[fl]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-[11px] text-stone-400 block mb-1.5">طلاء الجدران:</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {WALL_PALETTE.map((wp) => (
              <button
                key={wp.hex}
                type="button"
                onClick={() => onChangeWallColor(wp.hex)}
                title={wp.name}
                className={`w-6 h-6 rounded-full border-2 transition hover:scale-110 ${
                  wallColorHex.toLowerCase() === wp.hex.toLowerCase()
                    ? 'border-amber-400 scale-110'
                    : 'border-white/25'
                }`}
                style={{ backgroundColor: wp.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
