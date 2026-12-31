'use client';

import { useId, useState, type ChangeEventHandler } from 'react';
import { Checkbox } from '@/components/ui/Checkbox';
import { FoldChevron } from '@/components/ui/FoldChevron';
import { cn } from '@/lib/utils';

/**
 * 「제안 메일 수신 동의 (선택)」 — 가견적서 · 보고서 · 상담 요청(/quote)과 자료 받기(/portfolio#download)에서 함께 쓴다.
 * 광고성 정보 수신 동의라서 필수 동의와 칸을 나누고, 처음부터 체크해 두지 않는다. 비워도 요청은 그대로 진행된다.
 * 문구를 바꾸면 개인정보처리방침(src/data/privacy-policy.ts)의 제안 메일 항목도 함께 고친다.
 */
export const MARKETING_COPY = {
  ko: {
    label: '제안 메일 수신 동의 (선택)',
    more: '광고성 안내',
    detail: (years: number) =>
      `새 체험과 행사 제안 등 광고성 정보를 이메일로 보내 드립니다. 이름·이메일·회사명을 이 목적으로 쓰며, 수신을 거부하실 때까지 최대 ${years}년간 보관합니다. 동의하지 않아도 요청하신 자료는 그대로 받으실 수 있습니다.`,
  },
  en: {
    label: 'Receive proposals by email (optional)',
    more: 'About ads',
    detail: (years: number) =>
      `We will email you promotional information such as new experiences and event proposals. We use your name, email and company for this until you opt out, for up to ${years} year${years > 1 ? 's' : ''}. You will get what you requested either way.`,
  },
} as const;

interface MarketingConsentProps {
  lang: 'ko' | 'en';
  /** 그 폼의 보관 기간(년)과 같게 둔다 */
  years: number;
  checked?: boolean;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  className?: string;
  /** 휴대폰 견적 마지막 단계 — 한 줄만 보이고 설명은 「광고성 안내」로 펼친다 */
  compact?: boolean;
}

export function MarketingConsent({ lang, years, checked, onChange, className, compact = false }: MarketingConsentProps) {
  const c = MARKETING_COPY[lang];
  const [open, setOpen] = useState(false);
  const detailId = useId();
  if (compact) return (
    <div data-track="marketing-consent" className={className}>
      <div className="flex items-center justify-between gap-2">
        <label className="flex min-h-9 min-w-0 flex-1 items-center gap-3">
          <Checkbox name="marketing" checked={checked} onChange={onChange} aria-describedby={open ? detailId : undefined} className="size-4" />
          <span className="font-semibold leading-snug text-slate-700">{c.label}</span>
        </label>
        <button type="button" aria-expanded={open} aria-controls={detailId} onClick={() => setOpen((v) => !v)} data-testid="marketing-consent-more"
          className="inline-flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap text-slate-500">{c.more}<FoldChevron open={open} /></button>
      </div>
      <div id={detailId} className={cn('grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none', open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr] opacity-0')}>
        <div className="min-h-0 overflow-hidden"><p className="pb-2 pl-7 leading-relaxed">{c.detail(years)}</p></div>
      </div>
    </div>
  );
  return (
    <label data-track="marketing-consent" className={cn('flex items-start gap-3 leading-relaxed', className)}>
      <Checkbox name="marketing" checked={checked} onChange={onChange} className="mt-0.5 size-4" />
      <span>
        <span className="font-semibold text-slate-700">{c.label}</span>
        <span className="mt-0.5 block">{c.detail(years)}</span>
      </span>
    </label>
  );
}
