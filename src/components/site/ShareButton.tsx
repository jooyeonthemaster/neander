'use client';

import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/tracker';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────────────────
   공유하기 (2026-12-30)
   기관·기획사 고객은 담당자가 링크를 상사·동료에게 보내 함께 결정한다.
   휴대폰에서는 공유 시트(카카오톡 포함)를, PC에서는 링크 복사를 연다.
   기록: click_cta <area>:share (공유 시트) · <area>:copy (링크 복사)
   ───────────────────────────────────────────────────────── */

export function ShareButton({ area, title, text, url, lang, className, tone = 'dark' }: {
  /** 기록에 남길 위치 이름 (service_hero · brief · partners …) */
  area: string;
  title: string;
  text?: string;
  /** 비우면 지금 주소 */
  url?: string;
  lang: 'ko' | 'en';
  className?: string;
  /** 어두운 바탕(dark) · 밝은 바탕(light) */
  tone?: 'dark' | 'light';
}) {
  const [copied, setCopied] = useState(false);
  const ko = lang === 'ko';

  const onClick = async () => {
    const link = url ?? window.location.href;
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      trackEvent('click_cta', `${area}:share`);
      try { await navigator.share({ title, text, url: link }); } catch { /* 닫음 */ }
      return;
    }
    trackEvent('click_cta', `${area}:copy`);
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt(ko ? '이 주소를 복사해 보내 주세요' : 'Copy this link', link);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  return (
    <button type="button" onClick={onClick} data-testid={`share-${area}`} aria-live="polite"
      className={cn('inline-flex min-h-12 items-center justify-center gap-2 px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
        tone === 'dark' ? 'border border-paper/35 text-paper hover:bg-paper/10' : 'rounded-2xl bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50',
        className)}>
      {copied ? <Check className="size-4" aria-hidden="true" /> : <Share2 className="size-4" aria-hidden="true" />}
      {copied ? (ko ? '링크를 복사했어요' : 'Link copied') : (ko ? '동료에게 공유' : 'Share')}
    </button>
  );
}
