'use client';

import React, { useMemo } from 'react';
import type { DotShapeDefinition, Language } from '@/lib/types';
import { renderShapeThumbSvg } from '@/lib/render/dotToDotSvg';
import { formatNumber } from '@/lib/engines/prng';

interface ShapeGalleryProps {
  shapes: DotShapeDefinition[];
  selectedShapeId: string;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onSelectShape: (shapeId: string) => void;
  lang: Language;
  usePersianDigits: boolean;
  allLabel: string;
  dotsWord: string;
  heading: string;
  subtitle: string;
}

export function ShapeGallery({
  shapes,
  selectedShapeId,
  selectedCategory,
  onCategoryChange,
  onSelectShape,
  lang,
  usePersianDigits,
  allLabel,
  dotsWord,
  heading,
  subtitle,
}: ShapeGalleryProps) {
  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of shapes) {
      map.set(s.categoryEn, lang === 'fa' ? s.categoryFa : s.categoryEn);
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [shapes, lang]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'all') return shapes;
    return shapes.filter((s) => s.categoryEn === selectedCategory);
  }, [shapes, selectedCategory]);

  const thumbs = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of filtered) {
      map.set(s.id, renderShapeThumbSvg(s));
    }
    return map;
  }, [filtered]);

  return (
    <div className="flex-1 w-full overflow-y-auto px-1 pb-6">
      {/* Editorial header & hairline category tabs */}
      <div className="flex flex-col gap-3 mb-5 border-b border-[#CBD5E1]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
            {heading}
          </h2>
          <span className="text-[13px] font-medium text-[#475569] tabular-nums">
            {subtitle}
          </span>
        </div>

        <nav
          aria-label="Plate categories"
          className="flex items-center gap-5 overflow-x-auto pb-0 -mb-px"
        >
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`studio-transition pb-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 cursor-pointer ${
              selectedCategory === 'all'
                ? 'border-[#1D4ED8] text-[#0F172A]'
                : 'border-transparent text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {allLabel}
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => onCategoryChange(cat.key)}
                className={`studio-transition pb-2.5 text-[13px] font-semibold whitespace-nowrap border-b-2 cursor-pointer ${
                  active
                    ? 'border-[#1D4ED8] text-[#0F172A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Crisp hairline visual archive grid (zero decorative badges, pure typography) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filtered.map((shape) => {
          const active = shape.id === selectedShapeId;
          const title = lang === 'fa' ? shape.titleFa : shape.titleEn;
          const category = lang === 'fa' ? shape.categoryFa : shape.categoryEn;
          const dotsCount = formatNumber(shape.defaultDots, lang, usePersianDigits);
          return (
            <button
              key={shape.id}
              type="button"
              onClick={() => onSelectShape(shape.id)}
              className={`studio-transition group text-start bg-white rounded-lg p-3.5 flex flex-col gap-3 cursor-pointer border ${
                active
                  ? 'border-[#1D4ED8] shadow-[0_0_0_1px_#1D4ED8,0_10px_24px_-12px_rgba(29,78,216,0.28)]'
                  : 'border-[#DCE2EA] hover:border-[#94A3B8] hover:shadow-[0_12px_24px_-14px_rgba(15,23,42,0.18)]'
              }`}
            >
              <div
                className="aspect-square w-full bg-[#F8FAFC] rounded-md p-3 flex items-center justify-center overflow-hidden border border-[#EDF2F7]"
                dangerouslySetInnerHTML={{ __html: thumbs.get(shape.id) || '' }}
              />
              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-[14px] font-bold text-[#0F172A] truncate group-hover:text-[#1D4ED8] studio-transition">
                  {title}
                </span>
                <span className="text-[13px] text-[#475569] truncate tabular-nums">
                  {category} · {dotsCount} {dotsWord}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
