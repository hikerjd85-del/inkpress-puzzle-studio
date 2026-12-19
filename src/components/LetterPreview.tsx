'use client';

import React, { useEffect, useRef, useState } from 'react';

const LETTER_W = 816; // 8.5in * 96dpi
const LETTER_H = 1056; // 11in * 96dpi

interface LetterPreviewProps {
  html: string;
  altLabel: string;
}

/**
 * Renders the EXACT HTML/SVG string produced by letterPageHtml.ts scaled smoothly
 * inside an authentic 8.5 × 11 in US Letter paper frame. Guarantees 100% WYSIWYG with PDF export.
 */
export function LetterPreview({ html, altLabel }: LetterPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.58);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const availW = Math.max(240, rect.width - 28);
      const availH = Math.max(300, rect.height - 20);
      const next = Math.min(availW / LETTER_W, availH / LETTER_H, 0.88);
      setScale(Math.max(0.28, next));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      dir="ltr"
      aria-label={altLabel}
      className="relative flex-1 w-full min-h-[420px] flex items-center justify-center overflow-hidden"
    >
      <div
        dir="ltr"
        className="paper-shadow bg-white relative shrink-0 overflow-hidden"
        style={{
          width: LETTER_W * scale,
          height: LETTER_H * scale,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: LETTER_W,
            height: LETTER_H,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
}
