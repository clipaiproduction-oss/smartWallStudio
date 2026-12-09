import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Layers,
  Moon,
  PlusCircle,
  ScanEye,
  Settings,
  SlidersHorizontal,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { StudioEngine, type StudioStateSnapshot } from './studio/StudioEngine';
import { TEMPLATES } from './studio/templates';
import { FINISH_LABELS } from './studio/materials';
import type {
  CameraPreset,
  LightingMood,
  ProviderPreferences,
  ReconstructedRoomBlueprint,
  StudioSection,
} from './studio/types';
import { TopToolbar } from './components/TopToolbar';
import { InspectorSidebar } from './components/InspectorSidebar';
import { CatalogOutlinerDrawer } from './components/CatalogOutlinerDrawer';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import { ExportModal } from './components/ExportModal';
import { PhotoTo3DSection } from './components/PhotoTo3DSection';
import { SettingsModal } from './components/SettingsModal';

const PREFS_STORAGE_KEY = 'interior_studio_provider_prefs_v1';

const DEFAULT_PROVIDER_PREFS: ProviderPreferences = {
  activeProvider: 'gemini',
  geminiModel: 'gemini-4-hydrogen',
  openrouterModel: 'openrouter/free',
  customPrompt: '',
};

function loadInitialProviderPrefs(): ProviderPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PROVIDER_PREFS;
    const parsed = JSON.parse(raw) as Partial<ProviderPreferences>;
    return {
      activeProvider: parsed.activeProvider === 'openrouter' ? 'openrouter' : 'gemini',
      geminiModel: typeof parsed.geminiModel === 'string' && parsed.geminiModel ? parsed.geminiModel : 'gemini-4-hydrogen',
      openrouterModel:
        typeof parsed.openrouterModel === 'string' && parsed.openrouterModel
          ? parsed.openrouterModel
          : 'openrouter/free',
      customPrompt: typeof parsed.customPrompt === 'string' ? parsed.customPrompt : '',
    };
  } catch {
    return DEFAULT_PROVIDER_PREFS;
  }
}

const INITIAL_STATE: StudioStateSnapshot = {
  templateId: 'warm_modern',
  reconstructedBlueprint: null,
  cameraPresets: TEMPLATES[0].cameraPresets,
  lightingMood: 'golden',
  lightsOn: true,
  roofVisible: true,
  floorStyle: 'walnut',
  wallColorHex: '#45352e',
  transformMode: 'translate',
  snapStep: 0,
  selectedId: null,
  selectedItem: null,
  items: [],
  canUndo: false,
  canRedo: false,
  webglError: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StudioEngine | null>(null);

  const [studio, setStudio] = useState<StudioStateSnapshot>(INITIAL_STATE);
  const [activeSection, setActiveSection] = useState<StudioSection>('studio');
  const [photoUploaderOpen, setPhotoUploaderOpen] = useState<boolean>(false);
  const [referencePhoto, setReferencePhoto] = useState<{
    url: string;
    dims: { w: number; h: number };
  } | null>(null);
  const [refCardCollapsed, setRefCardCollapsed] = useState<boolean>(false);

  const [activeCamId, setActiveCamId] = useState<string>('overview');
  const [leftOpen, setLeftOpen] = useState<boolean>(true);
  const [rightOpen, setRightOpen] = useState<boolean>(true);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'inspector' | 'catalog'>('none');
  const [templatesOpen, setTemplatesOpen] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [providerPrefs, setProviderPrefs] = useState<ProviderPreferences>(loadInitialProviderPrefs);
  const [toastMsg, setToastMsg] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const handleUpdateProviderPrefs = useCallback((next: ProviderPreferences) => {
    setProviderPrefs(next);
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }, []);

  useEffect(() => {
    // Sync default active provider on first load if user hasn't stored one yet
    let stored = false;
    try {
      stored = Boolean(window.localStorage.getItem(PREFS_STORAGE_KEY));
    } catch {
      stored = false;
    }
    if (stored) return;

    fetch('/api/settings/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const gOk = Boolean(data.providers?.gemini?.configured);
        const orOk = Boolean(data.providers?.openrouter?.configured);
        if (!gOk && orOk) {
          handleUpdateProviderPrefs({
            ...DEFAULT_PROVIDER_PREFS,
            activeProvider: 'openrouter',
          });
        }
      })
      .catch(() => {});
  }, [handleUpdateProviderPrefs]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 2500);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new StudioEngine(
      mountRef.current,
      (snapshot) => setStudio(snapshot),
      (msg) => showToast(msg)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  const activeTemplate = useMemo(
    () => TEMPLATES.find((t) => t.id === studio.templateId) || TEMPLATES[0],
    [studio.templateId]
  );

  const activeSceneTitle = studio.reconstructedBlueprint
    ? studio.reconstructedBlueprint.roomTypeAr
    : activeTemplate.nameAr;

  const activeSceneSubtitle = studio.reconstructedBlueprint
    ? `تصميم مستخرج من صورة (${studio.reconstructedBlueprint.widthMeters.toFixed(1)}×${studio.reconstructedBlueprint.depthMeters.toFixed(1)}م)`
    : activeTemplate.nameEn;

  const currentCamId = useMemo(() => {
    const exists = studio.cameraPresets.some((p) => p.id === activeCamId);
    return exists ? activeCamId : studio.cameraPresets[0]?.id || 'overview';
  }, [studio.cameraPresets, activeCamId]);

  const handleSelectCamera = (preset: CameraPreset) => {
    setActiveCamId(preset.id);
    engineRef.current?.moveCameraTo(preset.position, preset.target, preset.showRoof);
  };

  const handleChangeSection = (section: StudioSection) => {
    if (section === 'photo3d') {
      setActiveSection('photo3d');
      setPhotoUploaderOpen(!studio.reconstructedBlueprint);
    } else {
      setPhotoUploaderOpen(false);
      if (!studio.reconstructedBlueprint) {
        setActiveSection('studio');
      }
    }
  };

  const handleReconstructSuccess = (
    blueprint: ReconstructedRoomBlueprint,
    previewUrl: string,
    naturalDims: { w: number; h: number }
  ) => {
    engineRef.current?.loadReconstructedRoom(blueprint);
    setReferencePhoto({ url: previewUrl, dims: naturalDims });
    setRefCardCollapsed(false);
    setPhotoUploaderOpen(false);
    setActiveSection('photo3d');
    setActiveCamId('overview');
  };

  const visibleItems = useMemo(() => studio.items.filter((i) => i.visible), [studio.items]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#12100e]">
      {/* Isolated 3D WebGL Viewport Mount */}
      <div
        ref={mountRef}
        className="no-print fixed inset-0 w-full h-full touch-none"
        aria-label="منفذ العرض ثلاثي الأبعاد"
      />

      {/* WebGL Error Fallback */}
      {studio.webglError && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#12100e]/95 p-6">
          <div className="studio-glass max-w-md rounded-2xl p-6 text-center flex flex-col gap-3">
            <h2 className="text-base font-bold text-amber-200">تنبيه العرض ثلاثي الأبعاد</h2>
            <p className="text-xs text-stone-300 leading-relaxed">{studio.webglError}</p>
          </div>
        </div>
      )}

      {/* Top Floating Studio Toolbar */}
      <TopToolbar
        activeSection={activeSection}
        templateNameAr={activeSceneTitle}
        cameraPresets={studio.cameraPresets}
        activeCamId={currentCamId}
        lightingMood={studio.lightingMood}
        lightsOn={studio.lightsOn}
        roofVisible={studio.roofVisible}
        canUndo={studio.canUndo}
        canRedo={studio.canRedo}
        leftOpen={leftOpen}
        rightOpen={rightOpen}
        onChangeSection={handleChangeSection}
        onSelectCamera={handleSelectCamera}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onChangeMood={(mood: LightingMood) => engineRef.current?.setLightingMood(mood)}
        onToggleLights={() => engineRef.current?.toggleLights()}
        onToggleRoof={() => engineRef.current?.toggleRoof()}
        onUndo={() => engineRef.current?.undo()}
        onRedo={() => engineRef.current?.redo()}
        onOpenExport={() => setExportOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        onToggleRight={() => setRightOpen((v) => !v)}
      />

      {/* Desktop Right Inspector Sidebar */}
      {rightOpen && !photoUploaderOpen && (
        <aside className="no-print hidden md:block fixed top-20 right-3 z-10">
          <InspectorSidebar
            selectedItem={studio.selectedItem}
            transformMode={studio.transformMode}
            snapStep={studio.snapStep}
            floorStyle={studio.floorStyle}
            wallColorHex={studio.wallColorHex}
            onDeselect={() => engineRef.current?.selectById(null)}
            onSetMode={(m) => engineRef.current?.setTransformMode(m)}
            onSetSnap={(s) => engineRef.current?.setSnapStep(s)}
            onRotate45={() => engineRef.current?.rotateSelected45()}
            onDuplicate={() => engineRef.current?.duplicateSelected()}
            onHideSelected={() =>
              studio.selectedId && engineRef.current?.toggleItemVisibility(studio.selectedId)
            }
            onDeleteSelected={() => engineRef.current?.deleteSelected()}
            onChangeColor={(hex, record) => engineRef.current?.setSelectedColor(hex, record)}
            onChangeFinish={(fin) => engineRef.current?.setSelectedFinish(fin)}
            onChangeFloor={(fl) => engineRef.current?.setRoomFloor(fl)}
            onChangeWallColor={(hex) => engineRef.current?.setRoomWallColor(hex)}
          />
        </aside>
      )}

      {/* Desktop Left Catalog & Scene Outliner Drawer */}
      {leftOpen && !photoUploaderOpen && (
        <aside className="no-print hidden md:block fixed top-20 left-3 z-10">
          <CatalogOutlinerDrawer
            items={studio.items}
            selectedId={studio.selectedId}
            onSelectItem={(id) => engineRef.current?.selectById(id)}
            onToggleVisibility={(id) => engineRef.current?.toggleItemVisibility(id)}
            onShowAll={() => engineRef.current?.showAllItems()}
            onSpawnCatalogItem={(type) => engineRef.current?.spawnCatalogFurniture(type)}
          />
        </aside>
      )}

      {/* Floating Reference Photo Comparison Card (when viewing reconstructed Photo-to-3D room) */}
      {activeSection === 'photo3d' && studio.reconstructedBlueprint && !photoUploaderOpen && (
        <div className="no-print fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-15 w-[calc(100%-1.5rem)] max-w-md">
          <div className="studio-glass rounded-2xl p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ScanEye className="w-4 h-4 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-amber-100 truncate">
                    {studio.reconstructedBlueprint.roomTypeAr}
                    <span className="text-[10px] font-mono-nums text-stone-300 mr-2" dir="ltr">
                      ({studio.reconstructedBlueprint.widthMeters.toFixed(1)} ×{' '}
                      {studio.reconstructedBlueprint.depthMeters.toFixed(1)} ×{' '}
                      {studio.reconstructedBlueprint.heightMeters.toFixed(1)}m)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPhotoUploaderOpen(true)}
                  className="px-2.5 py-1 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold flex items-center gap-1 transition"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>صورة جديدة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRefCardCollapsed((v) => !v)}
                  className="p-1.5 rounded-xl bg-stone-800/80 hover:bg-stone-700 text-stone-300 transition"
                  title={refCardCollapsed ? 'توسيع البطاقة' : 'تصغير البطاقة'}
                >
                  {refCardCollapsed ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {!refCardCollapsed && (
              <div className="flex items-center gap-3 pt-1 border-t border-stone-800/80">
                {referencePhoto?.url && (
                  <img
                    src={referencePhoto.url}
                    alt="الصورة المرجعية"
                    className="w-16 h-12 object-cover rounded-lg border border-stone-700 shrink-0"
                  />
                )}
                <p className="text-[11px] text-stone-300 leading-relaxed line-clamp-2">
                  {studio.reconstructedBlueprint.summaryAr}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile & Tablet Compact Bottom Action Bar */}
      {!photoUploaderOpen && (
        <div className="no-print md:hidden fixed bottom-3 right-3 left-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div className="studio-glass pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-2xl w-full justify-between">
            <button
              type="button"
              onClick={() => setMobileSheet((prev) => (prev === 'inspector' ? 'none' : 'inspector'))}
              className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                mobileSheet === 'inspector'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 text-amber-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>الخصائص</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileSheet((prev) => (prev === 'catalog' ? 'none' : 'catalog'))}
              className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                mobileSheet === 'catalog'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 text-amber-100'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>الكتالوج</span>
            </button>

            <button
              type="button"
              onClick={() => setPhotoUploaderOpen(true)}
              className={`py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition ${
                activeSection === 'photo3d'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-800/80 text-amber-200'
              }`}
              title="تحويل صورة إلى 3D"
            >
              <ScanEye className="w-4 h-4" />
              <span>صورة 3D</span>
            </button>

            <button
              type="button"
              onClick={() => setTemplatesOpen(true)}
              className="p-2 rounded-xl text-xs font-semibold bg-stone-800/80 text-stone-200 flex items-center justify-center"
              title="القوالب المعمارية"
            >
              <Layers className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl text-xs font-semibold bg-stone-800/80 text-amber-200 flex items-center justify-center"
              title="إعدادات مزودي API"
            >
              <Settings className="w-4 h-4" />
            </button>

            {/* Quick mobile lighting cycle */}
            <button
              type="button"
              onClick={() => {
                const order: LightingMood[] = ['daylight', 'golden', 'night'];
                const next = order[(order.indexOf(studio.lightingMood) + 1) % order.length];
                engineRef.current?.setLightingMood(next);
              }}
              className="p-2 rounded-xl bg-stone-800/80 text-amber-200"
              title="تبديل الإضاءة"
            >
              {studio.lightingMood === 'daylight' ? (
                <Sun className="w-4 h-4" />
              ) : studio.lightingMood === 'golden' ? (
                <Sunset className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Mobile Collapsible Bottom Sheet Drawer */}
      {mobileSheet !== 'none' && !photoUploaderOpen && (
        <div className="no-print md:hidden fixed inset-x-0 bottom-16 z-20 px-3">
          <div className="studio-glass rounded-2xl p-3.5 max-h-[54vh] overflow-y-auto studio-scroll flex flex-col gap-2">
            <div className="flex items-center justify-between pb-1 border-b border-stone-800">
              <span className="text-xs font-bold text-amber-200">
                {mobileSheet === 'inspector' ? 'أدوات المهندس والأسطح' : 'الكتالوج وعناصر المشهد'}
              </span>
              <button
                type="button"
                onClick={() => setMobileSheet('none')}
                className="p-1 rounded-lg bg-stone-800 text-stone-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mobileSheet === 'inspector' ? (
              <InspectorSidebar
                isMobileSheet
                selectedItem={studio.selectedItem}
                transformMode={studio.transformMode}
                snapStep={studio.snapStep}
                floorStyle={studio.floorStyle}
                wallColorHex={studio.wallColorHex}
                onDeselect={() => engineRef.current?.selectById(null)}
                onSetMode={(m) => engineRef.current?.setTransformMode(m)}
                onSetSnap={(s) => engineRef.current?.setSnapStep(s)}
                onRotate45={() => engineRef.current?.rotateSelected45()}
                onDuplicate={() => engineRef.current?.duplicateSelected()}
                onHideSelected={() =>
                  studio.selectedId && engineRef.current?.toggleItemVisibility(studio.selectedId)
                }
                onDeleteSelected={() => engineRef.current?.deleteSelected()}
                onChangeColor={(hex, record) => engineRef.current?.setSelectedColor(hex, record)}
                onChangeFinish={(fin) => engineRef.current?.setSelectedFinish(fin)}
                onChangeFloor={(fl) => engineRef.current?.setRoomFloor(fl)}
                onChangeWallColor={(hex) => engineRef.current?.setRoomWallColor(hex)}
              />
            ) : (
              <CatalogOutlinerDrawer
                isMobileSheet
                items={studio.items}
                selectedId={studio.selectedId}
                onSelectItem={(id) => {
                  engineRef.current?.selectById(id);
                  setMobileSheet('inspector');
                }}
                onToggleVisibility={(id) => engineRef.current?.toggleItemVisibility(id)}
                onShowAll={() => engineRef.current?.showAllItems()}
                onSpawnCatalogItem={(type) => {
                  engineRef.current?.spawnCatalogFurniture(type);
                  setMobileSheet('none');
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Dedicated Photo-to-3D Room Reconstruction Section */}
      {photoUploaderOpen && (
        <PhotoTo3DSection
          providerPreferences={providerPrefs}
          onOpenSettings={() => setSettingsOpen(true)}
          onReconstructSuccess={handleReconstructSuccess}
          onBackToStudio={() => {
            setPhotoUploaderOpen(false);
            if (!studio.reconstructedBlueprint) {
              setActiveSection('studio');
            }
          }}
          hasActiveReconstruction={true}
        />
      )}

      {/* Independent API Providers & Vision Models Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        preferences={providerPrefs}
        onUpdatePreferences={handleUpdateProviderPrefs}
        onClose={() => setSettingsOpen(false)}
      />

      {/* 10 Architectural Templates Modal */}
      <TemplateGalleryModal
        open={templatesOpen}
        activeTemplateId={studio.templateId}
        onSelectTemplate={(id) => {
          engineRef.current?.loadTemplate(id);
          setActiveSection('studio');
          setPhotoUploaderOpen(false);
          setActiveCamId('overview');
        }}
        onClose={() => setTemplatesOpen(false)}
      />

      {/* Export & Share Suite Modal */}
      <ExportModal
        open={exportOpen}
        templateNameAr={activeSceneTitle}
        items={studio.items}
        onExportPng={() => engineRef.current?.exportPng()}
        onExportCsv={() => engineRef.current?.exportCsv()}
        onExportJson={() => engineRef.current?.exportJson()}
        onImportJson={(data) => {
          engineRef.current?.loadProjectData(data);
          setActiveSection(data.reconstructedBlueprint ? 'photo3d' : 'studio');
          setPhotoUploaderOpen(false);
          setActiveCamId('overview');
        }}
        onClose={() => setExportOpen(false)}
        onInvalidFile={(msg) => showToast(msg)}
      />

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="no-print fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 studio-glass px-4 py-2 rounded-xl text-xs font-semibold text-amber-100 pointer-events-none whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Printable Bill of Materials Report (Visible only in Print/PDF) */}
      <div className="hidden print-only p-8 text-black bg-white" dir="rtl">
        <h1 className="text-2xl font-bold mb-1">جدول حصر الكميات والمواصفات الفنية (BOM)</h1>
        <p className="text-sm text-gray-600 mb-6">
          المشهد المعماري: {activeSceneTitle} ({activeSceneSubtitle}) · إجمالي العناصر: {visibleItems.length}
        </p>
        <table className="w-full border-collapse border border-gray-300 text-xs">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 p-2">#</th>
              <th className="border border-gray-300 p-2">اسم القطعة</th>
              <th className="border border-gray-300 p-2">الغرفة</th>
              <th className="border border-gray-300 p-2">الأبعاد (عرض × عمق × ارتفاع م)</th>
              <th className="border border-gray-300 p-2">الخامة</th>
              <th className="border border-gray-300 p-2">كود اللون HEX</th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.map((item, idx) => (
              <tr key={item.id}>
                <td className="border border-gray-300 p-2">{idx + 1}</td>
                <td className="border border-gray-300 p-2 font-semibold">{item.name}</td>
                <td className="border border-gray-300 p-2">{item.room}</td>
                <td className="border border-gray-300 p-2 font-mono" dir="ltr">
                  {item.dimensions.w.toFixed(2)} × {item.dimensions.d.toFixed(2)} ×{' '}
                  {item.dimensions.h.toFixed(2)}
                </td>
                <td className="border border-gray-300 p-2">{FINISH_LABELS[item.finish]}</td>
                <td className="border border-gray-300 p-2 font-mono" dir="ltr">
                  {item.colorHex.toUpperCase()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
