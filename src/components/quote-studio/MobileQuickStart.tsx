'use client';

import Image from 'next/image';
import { ArrowRight, FileDown, Phone } from 'lucide-react';
import { CONTACT } from '@/lib/constants';
import { trackEvent } from '@/lib/analytics/tracker';
import type { Lang } from '@/lib/quote/catalog';

/* ─────────────────────────────────────────────────────────
   휴대폰 견적 첫 화면 (2026-12-30)
   휴대폰 첫 화면에서 칸을 채우기 전에 「대략 얼마인지」와 「바로 물어볼 곳」(전화)을 먼저 보여 준다. 데스크톱(lg 이상)은 그대로.
     · 담은 체험이 없으면: 많이 고르는 구성 3가지와 예상 합계 → 누르면 그 구성으로 채운다(기존 안내 글 프리셋 배너가 이어받는다)
     · 체험 상세에서 체험을 담고 왔으면: 담은 구성의 예상 합계와 「이 구성으로 가견적서 받기」
     · 둘 다 아래에 전화 상담(직통) — 견적 화면에서는 휴대폰 하단 연락 바가 숨겨져 있어 전화 버튼이 없었다
   기록: quote_preset mobile_start:<id> · click_cta quote_mobile:final · quote_mobile:tel
   ───────────────────────────────────────────────────────── */

export interface QuickPreset {
  id: string;
  title: string;
  caption: string;
  total: number;
  image?: { src: string; position?: string };
}

const won = (n: number, lang: Lang) => (lang === 'ko' ? `${n.toLocaleString('ko-KR')}원` : `KRW ${n.toLocaleString('en-US')}`);

export function MobileQuickStart({ lang, presets, picked, onPickPreset, onToFinal }: {
  lang: Lang;
  presets: QuickPreset[];
  /** 이미 담은 구성 (체험 상세에서 들어온 경우) */
  picked: { names: string[]; total: number; basis: string } | null;
  onPickPreset: (id: string) => void;
  onToFinal: () => void;
}) {
  const ko = lang === 'ko';
  const tel = (
    <a href={`tel:${CONTACT.mobile.replace(/[^0-9+]/g, '')}`} onClick={() => trackEvent('click_cta', 'quote_mobile:tel')}
      className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 active:bg-slate-50">
      <Phone className="size-4" aria-hidden="true" />{ko ? `전화 상담 ${CONTACT.mobile}` : 'Call us'}
    </a>
  );

  return (
    <div data-testid="quote-mobile-quick" className="mb-7 lg:hidden">
      {picked ? (
        <div className="rounded-2xl bg-teal-50/70 p-4 ring-1 ring-teal-100">
          <p className="text-xs font-semibold text-teal-700">{ko ? '담은 체험' : 'Your selection'}</p>
          <p className="mt-1 text-base font-bold text-slate-900 [word-break:keep-all]">{picked.names.join(' + ')}</p>
          <p className="mt-1 text-sm text-slate-600">
            {picked.basis} {ko ? '예상 합계' : '— estimated total'}{' '}
            <b className="text-lg tabular-nums text-teal-700">{won(picked.total, lang)}</b>{' '}
            <span className="text-xs text-slate-500">{ko ? '부가세 포함' : 'incl. VAT'}</span>
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" data-testid="quote-mobile-to-final" onClick={() => { trackEvent('click_cta', 'quote_mobile:final'); onToFinal(); }}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 text-sm font-semibold text-white active:bg-teal-800">
              <FileDown className="size-4" aria-hidden="true" />{ko ? '이 구성으로 가견적서 받기' : 'Get the estimate for this setup'}
            </button>
            {tel}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-500 [word-break:keep-all]">
            {ko ? '날짜·인원·지역은 아래에서 바꾸면 금액이 다시 계산돼요.' : 'Change the date, guests and region below to recalculate.'}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm font-bold text-slate-900">{ko ? '많이 고르는 구성으로 바로 보기' : 'Start from a popular setup'}</p>
          <p className="mt-1 text-xs text-slate-500 [word-break:keep-all]">{ko ? '누르면 그 구성으로 채워져요. 인원·날짜는 나중에 바꿀 수 있어요.' : 'Tap to fill it in — you can change guests and dates later.'}</p>
          <ul className="mt-3 grid gap-2">
            {presets.map((p) => (
              <li key={p.id}>
                <button type="button" data-testid={`quote-mobile-preset-${p.id}`} onClick={() => onPickPreset(p.id)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left ring-1 ring-slate-200 active:bg-slate-50">
                  {p.image && (
                    <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                      <Image src={p.image.src} alt="" fill sizes="64px" className="object-cover" style={p.image.position ? { objectPosition: p.image.position } : undefined} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-slate-900 [word-break:keep-all]">{p.title}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 [word-break:keep-all]">{p.caption}</span>
                    <span className="mt-1 block text-sm font-semibold tabular-nums text-teal-700">{won(p.total, lang)} <span className="text-[11px] font-medium text-slate-400">{ko ? '부가세 포함' : 'incl. VAT'}</span></span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex">{tel}</div>
          <p className="mt-6 border-t border-slate-100 pt-5 text-xs font-semibold text-slate-500">{ko ? '또는 행사 정보부터 적기' : 'Or enter your event details'}</p>
        </>
      )}
    </div>
  );
}
