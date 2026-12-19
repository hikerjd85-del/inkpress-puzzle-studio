'use client';

import React from 'react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  options: SegmentOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
  compact?: boolean;
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  fullWidth = false,
  compact = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-lg bg-[#E9EDF2] p-0.5 border border-[#DCE2EA] ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`studio-transition inline-flex items-center justify-center gap-1.5 rounded-[6px] font-semibold whitespace-nowrap cursor-pointer ${
              fullWidth ? 'flex-1' : ''
            } ${compact ? 'px-2.5 py-1 text-[13px]' : 'px-3 py-1.5 text-[13px]'} ${
              active
                ? 'bg-white text-[#111827] shadow-[0_1px_3px_rgba(15,23,42,0.12)]'
                : 'text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && opt.count > 0 && (
              <span
                className={`tabular-nums text-[12px] font-bold px-1.5 rounded ${
                  active ? 'bg-[#EFF6FF] text-[#1D4ED8]' : 'bg-[#DDE3EB] text-[#374151]'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
