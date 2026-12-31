'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronRight, Phone } from 'lucide-react';
import { CONTACT } from '@/lib/constants';
import { trackEvent } from '@/lib/analytics/tracker';
import type { Lang } from '@/lib/quote/catalog';
import { cn } from '@/lib/utils';
import { MobileSheet } from './MobileSheet';

/* ─────────────────────────────────────────────────────────
   휴대폰 견적 첫 화면 — 「어떤 행사를 준비하세요?」 (2026-12-30 모바일 단계 개편)
   행사 종류 타일을 누르면 그 구성(체험 · 인원 · 일수)이 담기고 1단계로 넘어간다. 나머지 구성은 「다른 행사 더 보기」 창에.
   「직접 하나씩 고르기」는 빈 견적으로 1단계부터. 전화 상담(직통)은 예전 첫 화면처럼 남긴다 —
   견적 화면에서는 휴대폰 하단 연락 바가 숨겨져 있다.
   타일 사진은 실제 운영 사진만 쓴다 — 작은 사진에는 「AI 생성」 표시를 붙일 수 없다.
   기록: quote_preset mobile_start:<id> · click_cta quote_mobile:tel · quote_mobile:more
   ───────────────────────────────────────────────────────── */

export interface QuickPreset {
  id: string;
  title: string;
  caption: string;
  total: number;
  image?: { src: string; position?: string };
}

const won = (n: number, lang: Lang) => (lang === 'ko' ? `${Math.round(n / 10_000).toLocaleString('ko-KR')}만원` : `KRW ${n.toLocaleString('en-US')}`);

function Tile({ preset, lang, onPick }: { preset: QuickPreset; lang: Lang; onPick: (id: string) => void }) {
  const ko = lang === 'ko';
  return (
    <button type="button" data-testid={`quote-mobile-preset-${preset.id}`} onClick={() => onPick(preset.id)}
      className="relative flex h-[7.25rem] short:h-[6.25rem] min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 text-left short:p-2.5 active:scale-[0.99] motion-reduce:transform-none">
      {preset.image && <>
        <Image src={preset.image.src} alt="" fill sizes="45vw" className="object-cover opacity-45" style={preset.image.position ? { objectPosition: preset.image.position } : undefined} />
        <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,9,11,0.92)_0%,rgba(8,9,11,0.72)_58%,rgba(8,9,11,0.3)_100%)]" />
      </>}
      <span className="relative block text-[15px] font-bold leading-snug text-slate-900 [word-break:keep-all]">{preset.title}</span>
      <span className={cn('relative mt-1 text-[11.5px] short:line-clamp-1', ko ? 'line-clamp-2' : 'line-clamp-1', 'shrink-0 leading-snug text-slate-500 [word-break:keep-all]')}>{preset.caption}</span>
      <span className="relative mt-auto text-xs font-semibold tabular-nums text-teal-700">{ko ? `약 ${won(preset.total, lang)}` : won(preset.total, lang)}</span>
    </button>
  );
}

export function MobileStart({ lang, presets, more, onPick, onBlank, recent }: {
  lang: Lang;
  /** 타일로 보일 구성 (5개) */
  presets: QuickPreset[];
  /** 「다른 행사 더 보기」 창의 구성 */
  more: QuickPreset[];
  onPick: (id: string) => void;
  onBlank: () => void;
  /** 이 브라우저에서 최근 발급한 가견적서 — 있으면 한 줄로 */
  recent?: { no: string; href: string; total: number } | null;
}) {
  const ko = lang === 'ko';
  const [moreOpen, setMoreOpen] = useState(false);
  const pick = (id: string) => { setMoreOpen(false); onPick(id); };

  return (
    <div data-testid="quote-mobile-quick">
      <div className="grid grid-cols-2 gap-2.5 short:gap-2">
        {presets.map((preset) => <Tile key={preset.id} preset={preset} lang={lang} onPick={pick} />)}
        {more.length > 0 && (
          <button type="button" data-testid="quote-mobile-more" onClick={() => { trackEvent('click_cta', 'quote_mobile:more'); setMoreOpen(true); }}
            className="flex h-[7.25rem] short:h-[6.25rem] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-white px-3 text-center">
            <span className="text-sm font-bold text-slate-900">{ko ? '다른 행사 더 보기' : 'More event types'}</span>
            <span className="text-[11.5px] text-slate-500">{ko ? `기업 · 팝업 · 공공 등 ${more.length}개` : `${more.length} more`} <span aria-hidden="true">›</span></span>
          </button>
        )}
      </div>
      <button type="button" data-testid="quote-mobile-blank" onClick={onBlank}
        className="mt-3 inline-flex min-h-12 w-full short:mt-2 short:min-h-11 items-center justify-center rounded-2xl border border-slate-300 text-[15px] font-semibold text-slate-900 active:bg-slate-50">
        {ko ? '직접 하나씩 고르기' : 'Build it myself'}
      </button>
      <div className="mt-2 flex items-center justify-between gap-3 short:mt-0">
        <a href={`tel:${CONTACT.mobile.replace(/[^0-9+]/g, '')}`} onClick={() => trackEvent('click_cta', 'quote_mobile:tel')}
          className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-4">
          <Phone className="size-3.5" aria-hidden="true" />{ko ? `전화로 물어보기 ${CONTACT.mobile}` : 'Call us'}
        </a>
        {recent && (
          <a href={recent.href} className="inline-flex min-h-11 items-center gap-0.5 text-[13px] font-medium text-teal-700">
            {ko ? '최근 가견적서' : 'Last estimate'}<ChevronRight className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>

      <MobileSheet open={moreOpen} onClose={() => setMoreOpen(false)} testId="quote-mobile-more-sheet" closeLabel={ko ? '닫기' : 'Close'}
        title={ko ? '어떤 행사를 준비하세요?' : 'What are you planning?'} subtitle={ko ? '고르면 체험을 미리 담아 드려요. 담긴 뒤에도 바꿀 수 있어요.' : 'Pick one to fill in the experiences. You can change everything later.'}>
        <ul className="divide-y divide-slate-100">
          {more.map((preset) => (
            <li key={preset.id}>
              <button type="button" data-testid={`quote-mobile-preset-${preset.id}`} onClick={() => pick(preset.id)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-slate-900 [word-break:keep-all]">{preset.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-slate-500 [word-break:keep-all]">{preset.caption}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-teal-700">{ko ? `약 ${won(preset.total, lang)}` : won(preset.total, lang)}</span>
                <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </MobileSheet>
    </div>
  );
}
