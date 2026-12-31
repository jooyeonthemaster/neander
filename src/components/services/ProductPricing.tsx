import type { ComponentProps } from 'react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { quoteHrefFor } from '@/data/products';
import type { CoreServiceKey } from '@/data/site';
import { SERVICE_TEXT } from '@/lib/quote/catalog';
import { startingPrice } from '@/lib/quote/engine';
import { formatPrice } from '@/lib/quote/format';
import { Reveal } from '@/components/fx';
import { cn } from '@/lib/utils';
import { keepNumbersTogether } from '@/lib/keep-numbers';
import { TrackRecordStrip } from '@/components/site/TrackRecordStrip';

/* ─────────────────────────────────────────────────────────
   주력 3종의 가격표 — 숫자는 모두 온라인 견적 가격표(src/lib/quote/catalog.ts)에서 읽는다.
   가격을 바꿀 때는 catalog.ts 만 고치면 여기도 함께 바뀐다.
   ───────────────────────────────────────────────────────── */

import { BoothStaffSplit, rowsFor, type PriceRow } from './pricing-rows';

export { rowsFor, BoothStaffSplit, type PriceRow } from './pricing-rows';
type Row = PriceRow;

/** 같은 가격표를 다른 이름 · 다른 견적 주소로 보일 때 (AI 사주 로봇 = 포토부스 가격, 2026-12-08 사용자) */
export interface PricingVariant {
  name: string;
  quoteHref: ComponentProps<typeof Link>['href'];
  contactHref: ComponentProps<typeof Link>['href'];
  omit: NonNullable<PriceRow['id']>[];
}

export async function ProductPricing({ service, locale, variant }: { service: CoreServiceKey; locale: string; variant?: PricingVariant }) {
  const lang = locale === 'en' ? 'en' : 'ko';
  const ko = lang === 'ko';
  const t = await getTranslations({ locale, namespace: 'pricingGuide' });
  const rows = rowsFor(service, lang);
  const keep = (r: Row) => !r.id || !variant?.omit.includes(r.id);
  const base = rows.base.filter(keep);
  const options = rows.options.filter(keep);
  const price = formatPrice(startingPrice(service), lang);
  const name = variant?.name ?? SERVICE_TEXT[service].name[lang];

  const table = (rows: Row[], light: boolean) => (
    <dl>
      {rows.map((r) => (
        <div key={r.label} className={light ? 'flex items-baseline justify-between gap-6 border-t border-ink/15 py-3.5' : 'flex items-baseline justify-between gap-6 border-t border-paper/12 py-3.5'}>
          <dt className="min-w-0">
            <span className="block text-[0.98rem] font-semibold tracking-[-0.01em]">{r.label}</span>
            {/* 금액만 한 줄로 묶는다 — 아이폰(WebKit)이 숫자의 쉼표 뒤에서 줄을 바꿔 「15,」/「000원」으로 갈라졌다.
                (설명 전체를 묶으면 긴 영어 설명이 휴대폰 폭을 넘는다) */}
            {r.note && <span className={light ? 'mt-0.5 block text-[13px] text-ink/55' : 'mt-0.5 block text-[13px] text-paper/45'}>{keepNumbersTogether(r.note)}</span>}
          </dt>
          <dd className="shrink-0 whitespace-nowrap text-[0.98rem] font-bold">{r.value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {/* 밝은 종이 — 시작가. 등장 효과 없이 처음부터 보인다 (스크립트가 늦게 도는 휴대폰에서도 가격·견적 버튼이 숨지 않게) */}
        <div className="bg-paper p-7 text-ink lg:p-10" data-cta-area="price_card">
          <p className="t-label text-ink/50">{name}</p>
          {/* 영어는 「from ₩890,000」처럼 길어 휴대폰 폭(카드 안쪽 약 290px)을 넘는다 — 모바일에서는 from 을 윗줄로 올리고 글씨를 줄인다 */}
          <p className={cn('mt-4 font-display font-extrabold leading-none tracking-[-0.03em]', ko ? 'text-[clamp(2.75rem,5.4vw,4.75rem)]' : 'text-[clamp(1.75rem,8.5vw,2.75rem)] sm:text-[clamp(2.75rem,5.4vw,4.75rem)]')}>
            {!ko && <span className="mb-2 block font-body text-lg font-bold tracking-normal sm:mb-0 sm:mr-2 sm:inline">{t('from')}</span>}
            {price}
            {ko && <span className="ml-1.5 font-body text-xl font-bold tracking-[-0.02em]">{t('from')}</span>}
          </p>
          <p className="mt-4 text-[0.95rem] leading-relaxed text-ink/65">{t(`basis.${service}`)}</p>
          {service === 'photoBooth' && <BoothStaffSplit lang={lang} light className="mt-5" />}
          <div className="mt-6">{table(base, true)}</div>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href={variant?.quoteHref ?? quoteHrefFor(service)} className="inline-flex min-h-12 items-center gap-2.5 bg-ink px-6 text-[0.95rem] font-semibold text-paper transition-colors duration-300 hover:bg-accent hover:text-ink">
              {ko ? '이 체험으로 견적 계산' : 'Estimate with this'} <span aria-hidden="true" className="font-display">→</span>
            </Link>
            <Link href={variant?.contactHref ?? '/contact'} className="inline-flex min-h-12 items-center border border-ink/60 px-6 text-[0.95rem] font-semibold transition-colors duration-300 hover:bg-ink hover:text-paper">
              {ko ? '문의하기' : 'Ask us'}
            </Link>
          </div>
        </div>
        <Reveal delay={90} className="border border-paper/15 p-7 lg:p-10">
          <p className="t-label mb-5 text-paper/50">OPTIONS{ko && <span className="ml-2 font-body text-[11px] font-medium normal-case tracking-normal text-paper/40">옵션</span>}</p>
          {table(options, false)}
        </Reveal>
      </div>
      <p className="mt-5 text-[13px] leading-relaxed text-paper/45">
        {t('startingNote')} {ko ? '지역별 운송비는 별도이며, 제주 및 도서 지역은 운영하지 않습니다.' : 'Regional transport is extra; we do not operate on Jeju or other islands.'}
      </p>
      <TrackRecordStrip locale={locale} className="mt-12" />
    </div>
  );
}

