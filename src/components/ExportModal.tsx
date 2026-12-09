import React, { useRef } from 'react';
import {
  Camera,
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  Printer,
  X,
} from 'lucide-react';
import type { FurnitureSnapshot, ProjectSaveData } from '../studio/types';
import { FINISH_LABELS } from '../studio/materials';

interface ExportModalProps {
  open: boolean;
  templateNameAr: string;
  items: FurnitureSnapshot[];
  onExportPng: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: (data: ProjectSaveData) => void;
  onClose: () => void;
  onInvalidFile: (msg: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  templateNameAr,
  items,
  onExportPng,
  onExportCsv,
  onExportJson,
  onImportJson,
  onClose,
  onInvalidFile,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const visibleItems = items.filter((i) => i.visible);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectSaveData;
        if (!parsed.templateId || !Array.isArray(parsed.items)) {
          onInvalidFile('ملف المشروع غير صالح أو تالف.');
          return;
        }
        onImportJson(parsed);
        onClose();
      } catch {
        onInvalidFile('تعذر قراءة ملف JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/65"
      onClick={onClose}
    >
      <div
        className="studio-glass w-full max-w-3xl rounded-3xl p-4 sm:p-6 max-h-[90vh] flex flex-col gap-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-amber-200">
              تصدير ومشاركة المشروع (Client Presentation Suite)
            </h2>
            <p className="text-xs text-stone-400">
              التقط صوراً نظيفة بدقة 4K، صدّر جدول حصر الكميات BOM، أو احفظ المشروع للعودة إليه لاحقاً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              setTimeout(onExportPng, 60);
            }}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-700/20 hover:bg-emerald-700/35 border border-emerald-500/35 text-right transition"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-600/30 flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">لقطة عالية الدقة (PNG)</div>
              <div className="text-[11px] text-stone-300">إخفاء أسهم التحكم وتصدير إطار نظيف للعميل</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-700/20 hover:bg-amber-700/35 border border-amber-500/35 text-right transition"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-600/30 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">جدول حصر الكميات (BOM - CSV)</div>
              <div className="text-[11px] text-stone-300">الأبعاد، الخامات، وأكواد الألوان HEX بصيغة Excel</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-sky-700/20 hover:bg-sky-700/35 border border-sky-500/35 text-right transition"
          >
            <div className="w-10 h-10 rounded-xl bg-sky-600/30 flex items-center justify-center shrink-0">
              <FileJson className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">حفظ ملف المشروع (.json)</div>
              <div className="text-[11px] text-stone-300">حفظ القالب، المواقع، الزوايا، الخامات والإضاءة</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-3 p-3.5 rounded-2xl bg-stone-800/80 hover:bg-stone-700/80 border border-stone-700 text-right transition"
          >
            <div className="w-10 h-10 rounded-xl bg-stone-700 flex items-center justify-center shrink-0">
              <FolderOpen className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <div className="text-xs font-bold text-white">استيراد مشروع محفوظ (.json)</div>
              <div className="text-[11px] text-stone-300">إعادة فتح تصميم محفوظ وتعديله فوراً</div>
            </div>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Live Spec Sheet Preview + Print Button */}
        <div className="flex flex-col gap-2 min-h-0 flex-1 border-t border-stone-800 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-200">
              معاينة جدول المواصفات ({visibleItems.length} عنصر ظاهر) — {templateNameAr}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs text-stone-200 flex items-center gap-1.5 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة التقرير</span>
            </button>
          </div>

          <div className="overflow-y-auto studio-scroll rounded-xl border border-stone-800 max-h-52">
            <table className="w-full text-right text-[11px]">
              <thead className="bg-stone-900/90 text-stone-300 sticky top-0">
                <tr>
                  <th className="py-2 px-2.5">العنصر</th>
                  <th className="py-2 px-2.5">الغرفة</th>
                  <th className="py-2 px-2.5">الأبعاد (م)</th>
                  <th className="py-2 px-2.5">الخامة</th>
                  <th className="py-2 px-2.5">اللون</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/70">
                {visibleItems.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-800/40">
                    <td className="py-1.5 px-2.5 font-semibold text-stone-100">{item.name}</td>
                    <td className="py-1.5 px-2.5 text-stone-400">{item.room}</td>
                    <td className="py-1.5 px-2.5 font-mono-nums text-stone-300" dir="ltr">
                      {item.dimensions.w}×{item.dimensions.d}×{item.dimensions.h}
                    </td>
                    <td className="py-1.5 px-2.5 text-stone-300">{FINISH_LABELS[item.finish]}</td>
                    <td className="py-1.5 px-2.5 font-mono-nums" dir="ltr">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>{item.colorHex.toUpperCase()}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
