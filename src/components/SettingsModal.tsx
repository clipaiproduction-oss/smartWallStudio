import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Loader2,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { ApiProvider, ProviderModelOption, ProviderPreferences } from '../studio/types';

interface ProvidersResponse {
  activeProvider: ApiProvider;
  customPrompt: string;
  providers: {
    gemini: {
      configured: boolean;
      selectedModel: string;
      models: ProviderModelOption[];
    };
    openrouter: {
      configured: boolean;
      selectedModel: string;
      models: ProviderModelOption[];
    };
  };
}

interface ProviderFeedback {
  status: 'idle' | 'testing' | 'saving' | 'success' | 'error';
  message: string;
}

interface SettingsModalProps {
  open: boolean;
  preferences: ProviderPreferences;
  onUpdatePreferences: (next: ProviderPreferences) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  preferences,
  onUpdatePreferences,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);
  const [refreshingOr, setRefreshingOr] = useState(false);

  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [openrouterConfigured, setOpenrouterConfigured] = useState(false);
  const [geminiModels, setGeminiModels] = useState<ProviderModelOption[]>([]);
  const [openrouterModels, setOpenrouterModels] = useState<ProviderModelOption[]>([]);

  const [geminiModel, setGeminiModel] = useState(preferences.geminiModel);
  const [openrouterModel, setOpenrouterModel] = useState(preferences.openrouterModel);
  const [customPrompt, setCustomPrompt] = useState(preferences.customPrompt);

  const [geminiFeedback, setGeminiFeedback] = useState<ProviderFeedback>({ status: 'idle', message: '' });
  const [openrouterFeedback, setOpenrouterFeedback] = useState<ProviderFeedback>({
    status: 'idle',
    message: '',
  });

  const loadProviders = async (refresh = false) => {
    if (refresh) setRefreshingOr(true);
    else setLoading(true);

    try {
      const resp = await fetch(`/api/settings/providers${refresh ? '?refresh=1' : ''}`);
      if (!resp.ok) return;
      const data = (await resp.json()) as ProvidersResponse;
      setGeminiConfigured(data.providers.gemini.configured);
      setOpenrouterConfigured(data.providers.openrouter.configured);
      setGeminiModels(data.providers.gemini.models);
      setOpenrouterModels(data.providers.openrouter.models);

      if (!preferences.geminiModel && data.providers.gemini.selectedModel) {
        setGeminiModel(data.providers.gemini.selectedModel);
      }
      if (!preferences.openrouterModel && data.providers.openrouter.selectedModel) {
        setOpenrouterModel(data.providers.openrouter.selectedModel);
      }
    } finally {
      setLoading(false);
      setRefreshingOr(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setGeminiModel(preferences.geminiModel);
    setOpenrouterModel(preferences.openrouterModel);
    setCustomPrompt(preferences.customPrompt);
    loadProviders(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const setFeedbackFor = (provider: ApiProvider, next: ProviderFeedback) => {
    if (provider === 'gemini') setGeminiFeedback(next);
    else setOpenrouterFeedback(next);
  };

  const handleTestProvider = async (provider: ApiProvider) => {
    const model = provider === 'gemini' ? geminiModel : openrouterModel;
    setFeedbackFor(provider, {
      status: 'testing',
      message: 'جارٍ اختبار اتصال المزود والنموذج بشكل مستقل...',
    });

    try {
      const resp = await fetch('/api/settings/test-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, model }),
      });
      const data = (await resp.json()) as { ok?: boolean; message?: string; error?: string };
      if (resp.ok && data.ok) {
        setFeedbackFor(provider, {
          status: 'success',
          message: data.message || 'تم التحقق من الاتصال بنجاح والمزود جاهز للعمل.',
        });
      } else {
        setFeedbackFor(provider, {
          status: 'error',
          message: data.error || 'تعذر التحقق من اتصال هذا المزود.',
        });
      }
    } catch {
      setFeedbackFor(provider, {
        status: 'error',
        message: 'تعذر الوصول إلى الخادم لإجراء الاختبار.',
      });
    }
  };

  const handleSaveProvider = async (provider: ApiProvider) => {
    const model = provider === 'gemini' ? geminiModel : openrouterModel;
    setFeedbackFor(provider, {
      status: 'saving',
      message: 'جارٍ حفظ الإعدادات وتفعيل المزود...',
    });

    try {
      const resp = await fetch('/api/settings/save-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, model, customPrompt }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };

      if (resp.ok && data.ok) {
        const nextPrefs: ProviderPreferences = {
          activeProvider: provider,
          geminiModel,
          openrouterModel,
          customPrompt,
        };
        onUpdatePreferences(nextPrefs);
        setFeedbackFor(provider, {
          status: 'success',
          message: data.message || 'تم الحفظ والتفعيل بنجاح.',
        });
      } else {
        setFeedbackFor(provider, {
          status: 'error',
          message: data.error || 'فشل حفظ إعدادات المزود.',
        });
      }
    } catch {
      setFeedbackFor(provider, {
        status: 'error',
        message: 'تعذر حفظ الإعدادات على الخادم.',
      });
    }
  };

  const renderFeedbackBanner = (fb: ProviderFeedback) => {
    if (fb.status === 'idle') return null;
    const isBusy = fb.status === 'testing' || fb.status === 'saving';
    const isOk = fb.status === 'success';

    return (
      <div
        className={`mt-2.5 p-2.5 rounded-xl border text-[11px] flex items-start gap-2 leading-relaxed ${
          isBusy
            ? 'bg-amber-950/50 border-amber-500/40 text-amber-200'
            : isOk
            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
            : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
        }`}
      >
        {isBusy ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5" />
        ) : isOk ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
        )}
        <span>{fb.message}</span>
      </div>
    );
  };

  return (
    <div className="no-print fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="studio-glass w-full max-w-4xl max-h-[88vh] rounded-3xl p-5 sm:p-6 flex flex-col gap-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-amber-300" />
              <h2 className="text-lg font-bold text-white">
                إعدادات مزودي الذكاء الاصطناعي (API Providers)
              </h2>
            </div>
            <p className="text-xs text-stone-400 mt-1">
              كل مزود خدمة مفصول ومستقل تماماً؛ يكفي تفعيل واختبار مزود واحد فقط (Gemini أو OpenRouter) لتشغيل تحليل الصور وبناء الغرف 3D وكتابة البرومبت بكامل الكفاءة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition shrink-0"
            title="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto studio-scroll pr-1 flex flex-col gap-4">
          {loading && geminiModels.length === 0 ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-amber-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ تحميل النماذج المتاحة...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Provider 1: Google Gemini */}
              <section
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  preferences.activeProvider === 'gemini'
                    ? 'bg-amber-950/25 border-amber-500/60'
                    : 'bg-stone-900/70 border-stone-800'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-amber-600/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">Google Gemini API</h3>
                        <span className="text-[10px] text-stone-400">
                          مفصول ومستقل · GEMINI_API_KEY
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {preferences.activeProvider === 'gemini' && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold">
                          المزود النشط
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          geminiConfigured
                            ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-stone-800 text-stone-400 border border-stone-700'
                        }`}
                      >
                        {geminiConfigured ? 'مفتاح الخادم مضاف' : 'غير مضاف في Secrets'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-stone-300 block mb-1.5">
                      قائمة نماذج Gemini لتحليل الصور وكتابة البرومبت:
                    </label>
                    <select
                      value={geminiModel}
                      onChange={(e) => setGeminiModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-stone-100 focus:border-amber-500 outline-none"
                    >
                      {geminiModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-[10px] text-stone-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span>تتم إدارة المفتاح من لوحة Settings &gt; Secrets على الخادم بأمان.</span>
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={geminiFeedback.status === 'testing'}
                      onClick={() => handleTestProvider('gemini')}
                      className="py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>اختبار Gemini</span>
                    </button>

                    <button
                      type="button"
                      disabled={geminiFeedback.status === 'saving'}
                      onClick={() => handleSaveProvider('gemini')}
                      className="py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>حفظ وتفعيل</span>
                    </button>
                  </div>

                  {renderFeedbackBanner(geminiFeedback)}
                </div>
              </section>

              {/* Provider 2: OpenRouter Free Vision */}
              <section
                className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                  preferences.activeProvider === 'openrouter'
                    ? 'bg-emerald-950/25 border-emerald-500/60'
                    : 'bg-stone-900/70 border-stone-800'
                }`}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                        <Cpu className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">OpenRouter (النماذج المجانية)</h3>
                        <span className="text-[10px] text-stone-400">
                          مفصول ومستقل · OPENROUTER_API_KEY
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {preferences.activeProvider === 'openrouter' && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                          المزود النشط
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          openrouterConfigured
                            ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-stone-800 text-stone-400 border border-stone-700'
                        }`}
                      >
                        {openrouterConfigured ? 'مفتاح الخادم مضاف' : 'غير مضاف في Secrets'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[11px] font-semibold text-stone-300">
                        النماذج المجانية لتحليل الصور وكتابة البرومبت ({openrouterModels.length}):
                      </label>
                      <button
                        type="button"
                        onClick={() => loadProviders(true)}
                        disabled={refreshingOr}
                        className="text-[10px] text-emerald-300 hover:text-emerald-200 flex items-center gap-1"
                      >
                        <RefreshCw className={`w-3 h-3 ${refreshingOr ? 'animate-spin' : ''}`} />
                        <span>تحديث القائمة</span>
                      </button>
                    </div>
                    <select
                      value={openrouterModel}
                      onChange={(e) => setOpenrouterModel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-stone-100 focus:border-emerald-500 outline-none"
                    >
                      {openrouterModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-[10px] text-stone-400 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>تتم إدارة المفتاح من لوحة Settings &gt; Secrets على الخادم ويعمل دون الحاجة لـ Gemini.</span>
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={openrouterFeedback.status === 'testing'}
                      onClick={() => handleTestProvider('openrouter')}
                      className="py-2 px-3 rounded-xl bg-stone-800 hover:bg-stone-700 disabled:opacity-50 text-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>اختبار OpenRouter</span>
                    </button>

                    <button
                      type="button"
                      disabled={openrouterFeedback.status === 'saving'}
                      onClick={() => handleSaveProvider('openrouter')}
                      className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>حفظ وتفعيل</span>
                    </button>
                  </div>

                  {renderFeedbackBanner(openrouterFeedback)}
                </div>
              </section>
            </div>
          )}

          {/* Optional Custom Prompt Instructions */}
          <div className="rounded-2xl p-4 bg-stone-900/60 border border-stone-800 flex flex-col gap-2">
            <label className="text-xs font-bold text-amber-200">
              توجيهات إضافية مخصصة للبرومبت وتحليل الصور (اختياري):
            </label>
            <textarea
              rows={2}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="مثال: ركّز على إبراز الإضاءة الدافئة واللمسات الخشبية الحديثة وتجنب الألوان الصارخة..."
              className="w-full px-3 py-2 rounded-xl bg-stone-950 border border-stone-700 text-xs text-stone-100 focus:border-amber-500 outline-none resize-none"
            />
            <div className="flex items-center justify-between text-[10px] text-stone-400">
              <span>يُطبق تلقائياً عند تحليل صور الغرف وكتابة البرومبت المعماري على المزود النشط.</span>
              <span>
                المزود النشط الآن:{' '}
                <strong className="text-amber-300">
                  {preferences.activeProvider === 'gemini'
                    ? `Gemini (${preferences.geminiModel})`
                    : `OpenRouter (${preferences.openrouterModel})`}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
