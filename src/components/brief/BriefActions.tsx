'use client';

import { Printer } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/tracker';
import { ShareButton } from '@/components/site/ShareButton';

/** 한 장 요약 위 버튼 (화면에서만 — 인쇄할 때는 숨긴다) */
export function BriefActions({ lang, title, slug }: { lang: 'ko' | 'en'; title: string; slug: string }) {
  const ko = lang === 'ko';
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button type="button" data-testid="brief-print" onClick={() => { trackEvent('click_cta', `brief:print:${slug}`); window.print(); }}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 text-sm font-semibold text-white hover:bg-teal-800">
        <Printer className="size-4" aria-hidden="true" />{ko ? 'PDF로 저장 · 인쇄' : 'Save as PDF / Print'}
      </button>
      <ShareButton area="brief" lang={lang} tone="dark" title={title} text={ko ? `${title} — 한 장 요약` : `${title} — one-page summary`} />
    </div>
  );
}
