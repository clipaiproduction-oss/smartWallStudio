import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  FileText,
  ImagePlus,
  Loader2,
  Ruler,
  ScanEye,
  Settings,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { ProviderPreferences, ReconstructedRoomBlueprint } from '../studio/types';

interface PhotoTo3DSectionProps {
  providerPreferences: ProviderPreferences;
  onOpenSettings: () => void;
  onReconstructSuccess: (
    blueprint: ReconstructedRoomBlueprint,
    previewUrl: string,
    naturalDims: { w: number; h: number }
  ) => void;
  onBackToStudio: () => void;
  hasActiveReconstruction: boolean;
}

const ROOM_HINTS = ['تلقائي', 'غرفة نوم', 'غرفة معيشة', 'مطبخ وطعام', 'حمام', 'مكتب'];

async function prepareImagePayload(
  file: File
): Promise<{
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewUrl: string;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
      el.src = objectUrl;
    });

    const maxEdge = 1536;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('تعذر معالجة الصورة في المتصفح');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const dataUrl = canvas.toDataURL(outMime, 0.88);
    const base64 = dataUrl.split(',')[1] || '';

    return {
      base64,
      mimeType: outMime,
      previewUrl: dataUrl,
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const PhotoTo3DSection: React.FC<PhotoTo3DSectionProps> = ({
  providerPreferences,
  onOpenSettings,
  onReconstructSuccess,
  onBackToStudio,
  hasActiveReconstruction,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [naturalDims, setNaturalDims] = useState<{ w: number; h: number } | null>(null);

  const [roomHint, setRoomHint] = useState<string>('غرفة نوم');
  const [useCustomDims, setUseCustomDims] = useState<boolean>(false);
  const [customWidth, setCustomWidth] = useState<string>('4.8');
  const [customDepth, setCustomDepth] = useState<string>('4.2');

  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [writingPrompt, setWritingPrompt] = useState<boolean>(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const activeModel =
    providerPreferences.activeProvider === 'gemini'
      ? providerPreferences.geminiModel
      : providerPreferences.openrouterModel;

  const handleFile = async (file: File) => {
    setErrorMsg('');
    setGeneratedPrompt('');
    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).');
      return;
    }
    try {
      const prepared = await prepareImagePayload(file);
      setPreviewUrl(prepared.previewUrl);
      setImageBase64(prepared.base64);
      setMimeType(prepared.mimeType);
      setNaturalDims({ w: prepared.width, h: prepared.height });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تجهيز الصورة');
    }
  };

  const handleAnalyze = async () => {
    if (!imageBase64) {
      setErrorMsg('يرجى رفع صورة غرفة أولاً.');
      return;
    }
    setErrorMsg('');
    setAnalyzing(true);
    try {
      const wNum = parseFloat(customWidth);
      const dNum = parseFloat(customDepth);

      const response = await fetch('/api/analyze-room', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          roomHint,
          customWidth: useCustomDims && Number.isFinite(wNum) ? wNum : undefined,
          customDepth: useCustomDims && Number.isFinite(dNum) ? dNum : undefined,
          provider: providerPreferences.activeProvider,
          model: activeModel,
          customPrompt: providerPreferences.customPrompt,
        }),
      });

      const data = (await response.json()) as {
        blueprint?: ReconstructedRoomBlueprint;
        error?: string;
      };

      if (!response.ok || !data.blueprint) {
        setErrorMsg(data.error || 'تعذر تحليل الصورة. يرجى المحاولة بصورة أوضح.');
        return;
      }

      onReconstructSuccess(data.blueprint, previewUrl, naturalDims || { w: 0, h: 0 });
    } catch {
      setErrorMsg('تعذر الاتصال بخادم التحليل. تحقق من اتصالك وحاول مجدداً.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleGeneratePrompt = async () => {
    if (!imageBase64) {
      setErrorMsg('يرجى رفع صورة غرفة أولاً.');
      return;
    }
    setErrorMsg('');
    setWritingPrompt(true);
    try {
      const response = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          roomHint,
          provider: providerPreferences.activeProvider,
          model: activeModel,
          customPrompt: providerPreferences.customPrompt,
        }),
      });
      const data = (await response.json()) as { promptText?: string; error?: string };
      if (!response.ok || !data.promptText) {
        setErrorMsg(data.error || 'تعذر كتابة البرومبت من الصورة.');
        return;
      }
      setGeneratedPrompt(data.promptText);
    } catch {
      setErrorMsg('تعذر الاتصال بخادم كتابة البرومبت.');
    } finally {
      setWritingPrompt(false);
    }
  };

  const handleCopyPrompt = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div className="no-print fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 pt-20 sm:pt-24 bg-[#12100e]/92 overflow-y-auto studio-scroll">
      <div className="studio-glass w-full max-w-4xl rounded-3xl p-5 sm:p-7 flex flex-col gap-5 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-4 flex-wrap">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-amber-300">
              <ScanEye className="w-5 h-5" />
              <h2 className="text-base sm:text-xl font-bold text-white">
                قسم تحويل صور الغرف إلى تصميم ثلاثي الأبعاد تفاعلي (Photo to 3D)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-stone-400">
              ارفع صورة لأي غرفة (غرفة نوم، معيشة، مكتب، مطبخ) بأي مقاس لتحويلها إلى مشهد 3D أو كتابة برومبت معماري احترافي.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-700 text-[11px] font-semibold text-amber-200 flex items-center gap-1.5 transition"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>
                {providerPreferences.activeProvider === 'gemini' ? 'Gemini' : 'OpenRouter'}:{' '}
                <span className="font-mono-nums" dir="ltr">
                  {activeModel}
                </span>
              </span>
            </button>

            {hasActiveReconstruction && (
              <button
                type="button"
                onClick={onBackToStudio}
                className="px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-amber-200 flex items-center gap-1.5 shrink-0 transition"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة للمشهد</span>
              </button>
            )}
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Upload / Preview Zone */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) handleFile(dropped);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`relative min-h-[250px] sm:min-h-[300px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center p-4 cursor-pointer transition overflow-hidden ${
                dragOver
                  ? 'border-amber-400 bg-amber-500/10'
                  : 'border-stone-700 hover:border-amber-500/50 bg-stone-900/65'
              }`}
            >
              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="معاينة الغرفة المرفوعة"
                    className="max-h-[280px] w-auto object-contain rounded-xl"
                  />
                  <div className="mt-3 flex items-center gap-3 text-[11px] text-stone-300">
                    {naturalDims && (
                      <span className="font-mono-nums" dir="ltr">
                        {naturalDims.w} × {naturalDims.h} px
                      </span>
                    )}
                    <span className="text-amber-300 underline">اضغط لتغيير الصورة</span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center text-center gap-3 max-w-xs">
                  <div className="w-14 h-14 rounded-2xl bg-amber-600/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                    <ImagePlus className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white mb-1">
                      اسحب صورة الغرفة هنا أو اضغط للاختيار
                    </div>
                    <p className="text-xs text-stone-400">
                      يدعم جميع المقاسات والأبعاد (طولي، عرضي، مربع) بصيغ JPG و PNG و WebP
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-stone-800 text-xs font-semibold text-amber-200 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>اختيار صورة من الجهاز</span>
                  </span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>

            {generatedPrompt && (
              <div className="rounded-2xl bg-stone-950/85 border border-stone-800 p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>البرومبت المعماري المستخرج من الصورة:</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="px-2 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-[11px] text-amber-200 flex items-center gap-1 transition"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedPrompt ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                </div>
                <p className="text-[11px] text-stone-200 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto studio-scroll">
                  {generatedPrompt}
                </p>
              </div>
            )}
          </div>

          {/* Analysis Options & Launch */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4 bg-stone-900/55 border border-stone-800/90 rounded-2xl p-4">
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-bold text-amber-200 block mb-2">
                  1. نوع الغرفة في الصورة:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {ROOM_HINTS.map((hint) => (
                    <button
                      key={hint}
                      type="button"
                      onClick={() => setRoomHint(hint)}
                      className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold transition ${
                        roomHint === hint
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-800/80 hover:bg-stone-700 text-stone-300'
                      }`}
                    >
                      {hint}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5" />
                    <span>2. أبعاد الغرفة الحقيقية:</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 mb-2.5">
                  <button
                    type="button"
                    onClick={() => setUseCustomDims(false)}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold transition ${
                      !useCustomDims
                        ? 'bg-amber-600/30 border border-amber-400/50 text-amber-100'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    تقدير ذكي تلقائي
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseCustomDims(true)}
                    className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold transition ${
                      useCustomDims
                        ? 'bg-amber-600/30 border border-amber-400/50 text-amber-100'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    تحديد مقاس مخصص
                  </button>
                </div>

                {useCustomDims && (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-[11px] text-stone-300">
                      <span>العرض (متر)</span>
                      <input
                        type="number"
                        min={2.5}
                        max={16}
                        step={0.1}
                        value={customWidth}
                        onChange={(e) => setCustomWidth(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-stone-950 border border-stone-700 text-white font-mono-nums text-xs"
                        dir="ltr"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] text-stone-300">
                      <span>العمق (متر)</span>
                      <input
                        type="number"
                        min={2.5}
                        max={16}
                        step={0.1}
                        value={customDepth}
                        onChange={(e) => setCustomDepth(e.target.value)}
                        className="px-2.5 py-1.5 rounded-xl bg-stone-950 border border-stone-700 text-white font-mono-nums text-xs"
                        dir="ltr"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="text-[11px] text-stone-400 leading-relaxed bg-stone-950/60 p-3 rounded-xl border border-stone-800/80">
                يعمل التحليل عبر المزود النشط فقط (<strong>{providerPreferences.activeProvider === 'gemini' ? 'Gemini' : 'OpenRouter'}</strong>) ويمكنك تبديل المزود أو النموذج في أي وقت من قسم الإعدادات.
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 flex flex-col gap-1.5">
                  <span>{errorMsg}</span>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="self-start text-[11px] text-amber-300 underline"
                  >
                    فتح قسم الإعدادات لاختبار أو تبديل مزود API
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={analyzing || writingPrompt || !imageBase64}
                onClick={handleAnalyze}
                className="w-full py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-500 disabled:opacity-45 text-white text-sm font-bold flex items-center justify-center gap-2 transition shadow-lg"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارٍ تحليل الصورة وبناء المشهد 3D...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>تحليل الصورة وبناء الغرفة 3D</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={analyzing || writingPrompt || !imageBase64}
                onClick={handleGeneratePrompt}
                className="w-full py-2.5 px-4 rounded-2xl bg-stone-800 hover:bg-stone-700 disabled:opacity-45 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-2 transition border border-stone-700"
              >
                {writingPrompt ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>جارٍ كتابة البرومبت المعماري...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-3.5 h-3.5" />
                    <span>تحليل الصورة وكتابة برومبت تصميم</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
