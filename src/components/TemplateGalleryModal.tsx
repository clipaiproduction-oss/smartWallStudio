import React from 'react';
import { Check, X } from 'lucide-react';
import type { TemplateId } from '../studio/types';
import { TEMPLATES } from '../studio/templates';

interface TemplateGalleryModalProps {
  open: boolean;
  activeTemplateId: TemplateId;
  onSelectTemplate: (id: TemplateId) => void;
  onClose: () => void;
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  open,
  activeTemplateId,
  onSelectTemplate,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/65"
      onClick={onClose}
    >
      <div
        className="studio-glass w-full max-w-5xl rounded-3xl p-4 sm:p-6 max-h-[88vh] flex flex-col gap-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-800 pb-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-amber-200">
              معرض القوالب المعمارية الجاهزة (10 طُرز عالمية)
            </h2>
            <p className="text-xs text-stone-400">
              اختر أي نمط لتوليد البيئة المعمارية وخامات PBR والإضاءة المخصصة له فوراً
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 overflow-y-auto studio-scroll pr-1">
          {TEMPLATES.map((tpl, index) => {
            const isActive = tpl.id === activeTemplateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onSelectTemplate(tpl.id);
                  onClose();
                }}
                className={`text-right p-4 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-amber-600/20 border-amber-400/65 shadow-lg'
                    : 'bg-stone-900/70 hover:bg-stone-800/85 border-stone-800 hover:border-amber-500/35'
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono-nums text-amber-400">
                      {String(index + 1).padStart(2, '0')} · {tpl.styleTag}
                    </span>
                    {isActive && (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-amber-200">
                        <Check className="w-3.5 h-3.5" />
                        <span>مُفعل</span>
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-bold text-white">{tpl.nameAr}</div>
                  <div className="text-[11px] text-stone-400 leading-relaxed">{tpl.description}</div>
                </div>

                {/* Color Palette Strip */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-800/80">
                  <span className="text-[11px] text-stone-400">{tpl.nameEn}</span>
                  <div className="flex items-center gap-1">
                    {tpl.palette.map((hex) => (
                      <span
                        key={hex}
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
