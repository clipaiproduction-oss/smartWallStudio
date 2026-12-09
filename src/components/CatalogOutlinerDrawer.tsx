import React, { useMemo, useState } from 'react';
import {
  Armchair,
  BookOpen,
  CircleDot,
  Eye,
  EyeOff,
  Frame,
  LampFloor,
  Layers,
  Plus,
  RectangleHorizontal,
  Square,
  Trees,
} from 'lucide-react';
import type { CatalogItemType, FurnitureSnapshot } from '../studio/types';
import { CATALOG_ITEMS } from '../studio/furnitureFactory';

interface CatalogOutlinerDrawerProps {
  items: FurnitureSnapshot[];
  selectedId: string | null;
  onSelectItem: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onShowAll: () => void;
  onSpawnCatalogItem: (type: CatalogItemType) => void;
  isMobileSheet?: boolean;
}

function getCatalogIcon(type: CatalogItemType) {
  switch (type) {
    case 'accent_chair':
      return <Armchair className="w-4 h-4 text-amber-300" />;
    case 'floor_lamp':
      return <LampFloor className="w-4 h-4 text-amber-300" />;
    case 'olive_plant':
      return <Trees className="w-4 h-4 text-emerald-400" />;
    case 'coffee_table':
    case 'side_table':
      return <Square className="w-4 h-4 text-amber-200" />;
    case 'area_rug':
      return <RectangleHorizontal className="w-4 h-4 text-stone-300" />;
    case 'art_frame':
      return <Frame className="w-4 h-4 text-amber-300" />;
    case 'bookshelf':
      return <BookOpen className="w-4 h-4 text-amber-200" />;
    case 'ottoman':
      return <CircleDot className="w-4 h-4 text-amber-200" />;
    default:
      return <Layers className="w-4 h-4 text-amber-300" />;
  }
}

export const CatalogOutlinerDrawer: React.FC<CatalogOutlinerDrawerProps> = ({
  items,
  selectedId,
  onSelectItem,
  onToggleVisibility,
  onShowAll,
  onSpawnCatalogItem,
  isMobileSheet = false,
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'outliner'>('catalog');
  const [roomFilter, setRoomFilter] = useState<string>('الكل');

  const roomFilters = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => i.room).filter(Boolean)));
    return ['الكل', ...unique];
  }, [items]);

  const effectiveFilter = roomFilters.includes(roomFilter) ? roomFilter : 'الكل';

  const filteredItems = useMemo(() => {
    if (effectiveFilter === 'الكل') return items;
    return items.filter((i) => i.room === effectiveFilter);
  }, [items, effectiveFilter]);

  const hiddenCount = items.filter((i) => !i.visible).length;

  return (
    <div
      className={`flex flex-col gap-3 text-stone-100 ${
        isMobileSheet
          ? 'w-full'
          : 'studio-glass w-72 rounded-2xl p-3.5 max-h-[calc(100vh-5.5rem)] overflow-hidden'
      }`}
    >
      {/* Segmented Tab Header */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-stone-900/80 rounded-xl border border-stone-800">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'catalog' ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          كتالوج الأثاث
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('outliner')}
          className={`py-1.5 rounded-lg text-xs font-semibold transition ${
            activeTab === 'outliner' ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-stone-100'
          }`}
        >
          عناصر المشهد ({items.length})
        </button>
      </div>

      {activeTab === 'catalog' ? (
        <div className="flex flex-col gap-1.5 overflow-y-auto studio-scroll pr-0.5 max-h-[60vh]">
          <p className="text-[11px] text-stone-400 px-1">
            اختر قطعة لإضافتها مباشرة داخل الغرفة النشطة:
          </p>
          {CATALOG_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => onSpawnCatalogItem(item.type)}
              className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-stone-900/65 hover:bg-stone-800/90 border border-stone-800/90 hover:border-amber-500/40 text-right transition group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-stone-800 flex items-center justify-center shrink-0">
                  {getCatalogIcon(item.type)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-stone-100 truncate">{item.nameAr}</div>
                  <div className="text-[10px] text-stone-400 font-mono-nums truncate" dir="ltr">
                    {item.dimsHint}
                  </div>
                </div>
              </div>
              <Plus className="w-4 h-4 text-amber-400 opacity-75 group-hover:opacity-100 shrink-0" />
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2 min-h-0 flex-1">
          {/* Room Filter */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 studio-scroll">
            {roomFilters.map((room) => (
              <button
                key={room}
                type="button"
                onClick={() => setRoomFilter(room)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition shrink-0 ${
                  effectiveFilter === room
                    ? 'bg-amber-600/30 border border-amber-400/50 text-amber-200'
                    : 'bg-stone-900/60 text-stone-400 hover:text-stone-200'
                }`}
              >
                {room}
              </button>
            ))}
          </div>

          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={onShowAll}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline text-right px-1"
            >
              إظهار العناصر المخفية ({hiddenCount})
            </button>
          )}

          <div className="flex flex-col gap-1 overflow-y-auto studio-scroll pr-0.5 max-h-[52vh]">
            {filteredItems.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectItem(item.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs cursor-pointer transition border ${
                    isSelected
                      ? 'bg-amber-600/30 border-amber-400/60 text-white'
                      : 'bg-stone-900/55 hover:bg-stone-800/80 border-stone-800/80 text-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                      style={{ backgroundColor: item.colorHex }}
                    />
                    <span className={`truncate ${item.visible ? '' : 'opacity-40 line-through'}`}>
                      {item.name}
                    </span>
                    <span className="text-[10px] text-stone-400 shrink-0">· {item.room}</span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleVisibility(item.id);
                    }}
                    className={`p-1 rounded-lg transition shrink-0 ${
                      item.visible
                        ? 'text-stone-300 hover:text-amber-300 hover:bg-stone-700/70'
                        : 'text-amber-400 bg-amber-600/20'
                    }`}
                    title={item.visible ? 'إخفاء' : 'إظهار'}
                  >
                    {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
