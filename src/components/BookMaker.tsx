'use client';

import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, RefreshCw } from 'lucide-react';
import type { ExportPdfRequest, Language } from '@/lib/types';
import {
  BOOK_INTERESTS,
  BOOK_PAGE_COUNT,
  MAX_BOOK_AGE,
  MAX_DEDICATION_LENGTH,
  MAX_INTERESTS,
  MAX_NAME_LENGTH,
  MIN_BOOK_AGE,
  buildPersonalBook,
  cleanEnglishName,
  missingNames,
  normalizeBookRequest,
  type BookInterestId,
  type BookLanguage,
  type PersonalBookRequest,
} from '@/lib/engines/personalBook';
import { formatNumber, randomSeed } from '@/lib/engines/prng';
import { getDotShapeById } from '@/lib/data/registry';
import { renderPersonalBookSheets } from '@/lib/render/personalBookHtml';
import { renderShapeThumbSvg } from '@/lib/render/dotToDotSvg';
import { LetterPreview } from '@/components/LetterPreview';
import { SegmentedControl } from '@/components/SegmentedControl';

const STORAGE_KEY = 'inkpress.personalBook.v1';

const DEFAULT_FORM: PersonalBookRequest = {
  nameEn: '', nameFa: '', age: 5, language: 'both', interests: ['dinosaurs'], dedication: '', includeAnswers: true, seed: 202612,
};

const TEXT = {
  en: {
    heading: 'Make a book for one child',
    intro: '24 pages with their name in the story, the puzzles and on the cover.',
    language: 'Book language', langEn: 'English', langFa: 'Persian', langBoth: 'Both',
    nameEn: 'Name in English', nameFa: 'Name in Persian', age: 'Age',
    interests: `What do they love? Pick up to ${MAX_INTERESTS}`,
    interestsHint: 'The first one you pick becomes the friend who hosts the party.',
    dedication: 'Dedication (optional)', dedicationHint: 'For Sara, with love from Grandma',
    shuffle: 'New puzzles', download: 'Download the book', making: 'Making the book…',
    sample: 'Sample book. Type a name to make yours.',
    needEn: 'Type the name in English letters to download.',
    needFa: 'Type the name in Persian letters to download.',
    page: (a: string, b: string) => `Page ${a} of ${b}`, prev: 'Previous page', next: 'Next page',
    print: 'US Letter, 24 pages. Print one-sided if your child uses markers.',
    host: 'Host',
    answers: 'Include an answers page',
    answersOff: 'A thank-you card to draw takes its place.',
  },
  fa: {
    heading: 'یک کتاب برای یک کودک',
    intro: '۲۴ صفحه که اسم او در داستان، پازل‌ها و روی جلد آن است.',
    language: 'زبان کتاب', langEn: 'انگلیسی', langFa: 'فارسی', langBoth: 'هر دو',
    nameEn: 'اسم به انگلیسی', nameFa: 'اسم به فارسی', age: 'سن',
    interests: 'چه چیزهایی دوست دارد؟ تا ۳ مورد',
    interestsHint: 'اولین انتخاب، دوستی می‌شود که مهمانی را می‌گیرد.',
    dedication: 'تقدیم‌نامه (اختیاری)', dedicationHint: 'برای سارای عزیزم، با عشق از طرف مادربزرگ',
    shuffle: 'پازل‌های تازه', download: 'دانلود کتاب', making: 'در حال ساخت کتاب…',
    sample: 'این یک نمونه است. اسم را بنویس تا کتاب خودت ساخته شود.',
    needEn: 'برای دانلود، اسم را با حروف انگلیسی بنویس.',
    needFa: 'برای دانلود، اسم را با حروف فارسی بنویس.',
    page: (a: string, b: string) => `صفحه‌ی ${a} از ${b}`, prev: 'صفحه‌ی قبل', next: 'صفحه‌ی بعد',
    print: 'کاغذ Letter، ۲۴ صفحه. اگر کودک با ماژیک رنگ می‌کند، یک‌رو چاپ کنید.',
    host: 'میزبان',
    answers: 'همراه با صفحه‌ی پاسخ‌ها',
    answersOff: 'به جای آن یک کارت تشکر برای نقاشی می‌آید.',
  },
} as const;

interface BookMakerProps {
  lang: Language;
  isExporting: boolean;
  errorMsg: string | null;
  onExport: (payload: ExportPdfRequest) => void;
}

const FIELD =
  'w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-[15px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/20';

const PageThumb = React.memo(function PageThumb({ html }: { html: string }) {
  return (
    <div className="relative overflow-hidden bg-white" style={{ width: 66, height: 85 }} aria-hidden="true">
      <div
        dir="ltr"
        style={{ width: 816, height: 1056, transform: 'scale(0.0809)', transformOrigin: 'top left', position: 'absolute', left: 0, top: 0 }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
});

export function BookMaker({ lang, isExporting, errorMsg, onExport }: BookMakerProps) {
  const t = TEXT[lang];
  const [form, setForm] = useState<PersonalBookRequest>(DEFAULT_FORM);
  const [loaded, setLoaded] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);
  const num = (n: number) => formatNumber(n, lang, lang === 'fa');

  // The last book stays in this browser only, so a parent can come back to it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      const checked = normalizeBookRequest(saved);
      if (checked) setForm(checked);
    } catch {
      // Unreadable or blocked storage: start with an empty form.
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded || missingNames(form).length > 0) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Storage full or blocked: the book still works, it is just not remembered.
    }
  }, [form, loaded]);

  const set = <K extends keyof PersonalBookRequest>(key: K, value: PersonalBookRequest[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const toggleInterest = (id: BookInterestId) =>
    setForm((prev) => {
      const has = prev.interests.includes(id);
      if (has && prev.interests.length === 1) return prev;
      const interests = has
        ? prev.interests.filter((i) => i !== id)
        : [...prev.interests, id].slice(-MAX_INTERESTS);
      return { ...prev, interests };
    });

  const missing = missingNames(form);
  const isSample = missing.length > 0 && !form.nameEn.trim() && !form.nameFa.trim();
  const deferred = useDeferredValue(form);
  const sheets = useMemo(() => {
    const gaps = missingNames(deferred);
    const request = normalizeBookRequest({
      ...deferred,
      nameEn: gaps.includes('en') ? 'Sara' : deferred.nameEn,
      nameFa: gaps.includes('fa') ? 'سارا' : deferred.nameFa,
    });
    return request ? renderPersonalBookSheets(buildPersonalBook(request)) : [];
  }, [deferred]);

  const handleDownload = () => {
    const request = normalizeBookRequest(form);
    if (!request) return;
    const slug = cleanEnglishName(request.nameEn).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    onExport({ mode: 'personal', personal: request, filename: slug ? `${slug}-book` : 'my-book' });
  };

  const notice = isSample ? t.sample : missing.includes('en') ? t.needEn : missing.includes('fa') ? t.needFa : null;
  const Back = lang === 'fa' ? ChevronRight : ChevronLeft;
  const Forward = lang === 'fa' ? ChevronLeft : ChevronRight;
  const navButton =
    'h-10 w-10 rounded-lg border border-[#CBD5E1] bg-white inline-flex items-center justify-center cursor-pointer hover:border-[#1D4ED8] hover:text-[#1D4ED8] disabled:opacity-40 disabled:cursor-default';

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-0">
      <aside className="w-full lg:w-[360px] shrink-0 bg-white border-b lg:border-b-0 lg:border-e border-[#E2E8F0] p-5 flex flex-col gap-5">
        <div>
          <h1 className="text-[20px] font-extrabold leading-snug">{t.heading}</h1>
          <p className="mt-1 text-[14px] leading-relaxed text-[#475569]">{t.intro}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-[#374151]">{t.language}</span>
          <SegmentedControl<BookLanguage>
            ariaLabel={t.language}
            value={form.language}
            onChange={(v) => set('language', v)}
            fullWidth
            options={[
              { value: 'both', label: t.langBoth },
              { value: 'en', label: t.langEn },
              { value: 'fa', label: t.langFa },
            ]}
          />
        </div>

        {form.language !== 'fa' && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#374151]">{t.nameEn}</span>
            <input dir="ltr" className={FIELD} value={form.nameEn} maxLength={MAX_NAME_LENGTH} placeholder="Sara" autoComplete="off" onChange={(e) => set('nameEn', e.target.value)} />
          </label>
        )}
        {form.language !== 'en' && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-[#374151]">{t.nameFa}</span>
            <input dir="rtl" lang="fa" className={`${FIELD} font-fa`} value={form.nameFa} maxLength={MAX_NAME_LENGTH} placeholder="سارا" autoComplete="off" onChange={(e) => set('nameFa', e.target.value)} />
          </label>
        )}

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-[#374151]">{t.age}</span>
          <SegmentedControl<string>
            ariaLabel={t.age}
            value={String(form.age)}
            onChange={(v) => set('age', Number(v))}
            fullWidth
            options={Array.from({ length: MAX_BOOK_AGE - MIN_BOOK_AGE + 1 }, (_, i) => ({
              value: String(MIN_BOOK_AGE + i),
              label: num(MIN_BOOK_AGE + i),
            }))}
          />
        </div>

        <fieldset className="flex flex-col gap-2 min-w-0">
          <legend className="text-[13px] font-semibold text-[#374151] mb-2">{t.interests}</legend>
          <div className="grid grid-cols-2 gap-2">
            {BOOK_INTERESTS.map((i) => {
              const order = form.interests.indexOf(i.id);
              const on = order !== -1;
              return (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleInterest(i.id)}
                  className="studio-transition rounded-xl border-2 px-2.5 py-2 flex items-center gap-2 text-start cursor-pointer min-h-[60px]"
                  style={{ borderColor: on ? i.palette.dark : '#E2E8F0', background: on ? i.palette.tint : '#FFFFFF' }}
                >
                  <span className="w-9 h-9 shrink-0" dangerouslySetInnerHTML={{ __html: renderShapeThumbSvg(getDotShapeById('kids', i.companionShape)!) }} />
                  <span className="text-[13px] font-semibold leading-tight">
                    {lang === 'fa' ? i.labelFa : i.labelEn}
                    {order === 0 && <span className="block text-[12px] font-bold" style={{ color: i.palette.dark }}>{t.host}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[13px] leading-relaxed text-[#475569]">{t.interestsHint}</p>
        </fieldset>

        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-[#374151]">{t.dedication}</span>
          <textarea dir="auto" rows={2} className={`${FIELD} resize-y`} value={form.dedication} maxLength={MAX_DEDICATION_LENGTH} placeholder={t.dedicationHint} onChange={(e) => set('dedication', e.target.value)} />
        </label>

        <div className="flex flex-col gap-1">
          <label className="flex items-center justify-between gap-3 cursor-pointer min-h-[32px]">
            <span className="text-[14px] font-semibold text-[#374151]">{t.answers}</span>
            <input type="checkbox" checked={form.includeAnswers} onChange={(e) => set('includeAnswers', e.target.checked)} className="w-5 h-5 accent-[#1D4ED8]" />
          </label>
          {!form.includeAnswers && <p className="text-[13px] leading-relaxed text-[#475569]">{t.answersOff}</p>}
        </div>

        <div className="flex flex-col gap-2">
          {notice && <p role="status" className="text-[13.5px] font-semibold text-[#92400E]">{notice}</p>}
          {errorMsg && <p role="alert" className="text-[13.5px] font-semibold text-[#B91C1C]">{errorMsg}</p>}
          <button
            type="button"
            disabled={missing.length > 0 || isExporting}
            onClick={handleDownload}
            className="studio-transition h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[15px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? t.making : t.download}
          </button>
          <button
            type="button"
            onClick={() => set('seed', randomSeed())}
            className="studio-transition h-11 rounded-xl border border-[#CBD5E1] bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            {t.shuffle}
          </button>
          <p className="text-[13px] leading-relaxed text-[#475569]">{t.print}</p>
        </div>
      </aside>

      <section className="flex-1 min-w-0 flex flex-col p-4 gap-3 lg:sticky lg:top-[60px] lg:h-[calc(100vh-60px)]">
        <LetterPreview html={sheets[pageIdx] ?? ''} altLabel={t.page(num(pageIdx + 1), num(BOOK_PAGE_COUNT))} />
        <div className="flex items-center justify-center gap-3">
          <button type="button" aria-label={t.prev} disabled={pageIdx === 0} onClick={() => setPageIdx((p) => p - 1)} className={navButton}>
            <Back className="w-5 h-5" />
          </button>
          <span className="text-[14px] font-semibold tabular-nums min-w-[120px] text-center">
            {t.page(num(pageIdx + 1), num(BOOK_PAGE_COUNT))}
          </span>
          <button type="button" aria-label={t.next} disabled={pageIdx >= BOOK_PAGE_COUNT - 1} onClick={() => setPageIdx((p) => p + 1)} className={navButton}>
            <Forward className="w-5 h-5" />
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto p-1 shrink-0">
          {sheets.map((html, i) => (
            <button
              key={i}
              type="button"
              aria-label={t.page(num(i + 1), num(BOOK_PAGE_COUNT))}
              aria-current={i === pageIdx ? 'page' : undefined}
              onClick={() => setPageIdx(i)}
              className={`shrink-0 rounded-md overflow-hidden border-2 cursor-pointer ${i === pageIdx ? 'border-[#1D4ED8]' : 'border-[#CBD5E1] hover:border-[#64748B]'}`}
            >
              <PageThumb html={html} />
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
