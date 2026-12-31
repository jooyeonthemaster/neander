import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { coreService, priceFrom, type CoreServiceKey } from '@/data/site';
import { COMMON, KIOSK, PERFUME, PHOTO_BOOTH, REGIONS, REGION_NOTE, SERVICE_TEXT } from '@/lib/quote/catalog';
import { startingPrice } from '@/lib/quote/engine';
import { formatPrice } from '@/lib/quote/format';
import { SITE_URL } from '@/lib/constants';
import { localePath } from '@/lib/seo';
import { keepNumbersTogether } from '@/lib/keep-numbers';
import { JsonLd } from '@/components/seo/JsonLd';
import { BoothStaffSplit, rowsFor, type PriceRow } from '@/components/services/ProductPricing';
import { TrackRecordStrip } from '@/components/site/TrackRecordStrip';
import { MobileFold } from './MobileFold';

/* ─────────────────────────────────────────────────────────
   온라인 견적 아래 「가격 한눈에」 — 서버에서 그린다 (2026-12-01)
   왜: 견적 계산기는 브라우저에서만 그려져, 검색·AI 로봇이 받는 /quote 에는 가격이 하나도 없었다(본문 680자).
       그런데 11-28~12-01 ChatGPT 검색 로봇(OAI-SearchBot)과 Perplexity 가 가장 많이 연 페이지가 /quote 였다(27 · 29번).
   숫자는 모두 견적 가격표(src/lib/quote/catalog.ts)와 상품 페이지 가격 줄(ProductPricing 의 rowsFor)에서 읽는다 —
   가격을 바꾸면 여기도 같이 바뀐다.
   휴대폰(2026-12-30 모바일 단계 개편): 단계 화면 아래에 길게 깔리지 않게 묶음마다 접어 둔다(MobileFold) —
   글은 그대로 서버 HTML 에 있다. 단계 안에서는 「₩ 가격표」 창으로 본다.
   ───────────────────────────────────────────────────────── */

/** 카드 순서: 조향사 · 키오스크 · 포토부스 (2026-12-01 사용자) */
const ORDER: CoreServiceKey[] = ['acscent', 'rental', 'photoBooth'];
const SERVICES = ORDER.map(coreService);

export async function QuotePriceSummary({ locale }: { locale: string }) {
  const lang = locale === 'en' ? 'en' : 'ko';
  const ko = lang === 'ko';
  const t = await getTranslations({ locale, namespace: 'pricingGuide' });
  const p = (n: number) => formatPrice(n, lang);
  const included = ko ? '포함' : 'Included';

  const common: PriceRow[] = [
    { label: ko ? '현장 운영 인력' : 'On-site staff', note: ko ? '1명 1일' : 'per person per day', value: p(COMMON.staffPerDay) },
    { label: ko ? '연장 운영' : 'Extended hours', note: ko ? `기본 ${COMMON.baseHours}시간 초과 · 기기 1대 또는 인력 1명마다 시간당 · 1일` : `beyond ${COMMON.baseHours} hours · per device or person, per hour, per day`, value: p(COMMON.extraHourPerDay) },
    { label: ko ? '전날 미리 설치' : 'Set up the day before', note: ko ? '2명 · 행사당 1회' : '2 people · once per event', value: p(COMMON.setupDayBefore) },
  ];

  const catalogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'OfferCatalog',
    name: ko ? '네안데르 행사용 AI 체험 가격 (VAT 별도, 서울 기준)' : 'NEANDER event AI experience prices (excl. VAT, Seoul)',
    url: `${SITE_URL}${localePath('/quote', locale)}`,
    itemListElement: [
      ...SERVICES.map((s) => ({
        '@type': 'Offer',
        name: `${SERVICE_TEXT[s.key].name[lang]} — ${t(`basis.${s.key}`)}`,
        url: `${SITE_URL}${localePath(s.href, locale)}`,
        itemOffered: { '@type': 'Service', name: SERVICE_TEXT[s.key].name[lang], url: `${SITE_URL}${localePath(s.href, locale)}` },
        priceSpecification: { '@type': 'PriceSpecification', minPrice: startingPrice(s.key), priceCurrency: 'KRW', valueAddedTaxIncluded: false },
        areaServed: { '@type': 'Country', name: 'KR' },
      })),
      ...([['photoBooth', PHOTO_BOOTH.monthlyPerBooth], ['rental', KIOSK.monthlyPerKiosk]] as const).map(([key, price]) => ({
        '@type': 'Offer',
        name: ko ? `${SERVICE_TEXT[key].name.ko} 상시 운영 (대당 월)` : `${SERVICE_TEXT[key].name.en} long-term placement (per unit per month)`,
        priceSpecification: { '@type': 'UnitPriceSpecification', price, priceCurrency: 'KRW', valueAddedTaxIncluded: false, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' } },
      })),
      {
        '@type': 'Offer',
        name: ko ? '현장 운영 인력 (1명 1일)' : 'On-site staff (per person per day)',
        priceSpecification: { '@type': 'UnitPriceSpecification', price: COMMON.staffPerDay, priceCurrency: 'KRW', valueAddedTaxIncluded: false, referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'DAY' } },
      },
    ],
  };

  const rows = (list: PriceRow[]) => (
    <dl>
      {list.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-5 border-t border-paper/12 py-3">
          <dt className="min-w-0">
            <span className="block text-[0.95rem] font-semibold tracking-[-0.01em] text-paper">{r.label}</span>
            {r.note && <span className="mt-0.5 block text-[13px] text-paper/50">{keepNumbersTogether(r.note)}</span>}
          </dt>
          <dd className="shrink-0 whitespace-nowrap text-[0.95rem] font-bold text-paper">{r.value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <section className="border-t border-paper/10 pb-[clamp(4rem,9vw,8rem)] pt-[clamp(2.5rem,6vw,5rem)]" aria-labelledby="quote-prices-title" data-testid="quote-price-summary">
      <JsonLd data={catalogJsonLd} />
      <div className="wrap">
        <p className="t-label text-paper/55">PRICES AT A GLANCE</p>
        <h2 id="quote-prices-title" className="t-kr-title mt-4 text-[clamp(1.6rem,3vw,2.5rem)] text-paper">{ko ? '가격 한눈에' : 'Prices at a glance'}</h2>
        <p className="mt-3 max-w-3xl text-[0.98rem] leading-relaxed text-paper/60 [word-break:keep-all] max-lg:text-sm">
          {ko
            ? '부가세 별도 · 서울 · 1일 6시간 기준입니다. 위 견적 화면에서 일수 · 대수 · 인원 · 지역을 고르면 정확한 합계가 바로 나옵니다.'
            : 'Excluding VAT, for Seoul and 6 operating hours a day. Choose days, units, guests and region above for an exact total.'}
        </p>

        <div className="mt-6 max-lg:border-t max-lg:border-paper/12 lg:mt-0">
        <MobileFold testId="quote-prices-fold-services" title={ko ? '체험별 가격' : 'Prices by experience'} sub={ko ? 'AI 조향사 · AI 키오스크 · AI 포토부스' : 'Perfumer · kiosk · photo booth'}>
        <div className="grid gap-4 lg:mt-10 lg:grid-cols-3" data-cta-area="quote_prices">
          {SERVICES.map((s) => (
            <div key={s.key} className="flex min-w-0 flex-col border border-paper/15 p-6 lg:p-7">
              <h3 className="text-lg font-bold tracking-[-0.02em] text-paper">{SERVICE_TEXT[s.key].name[lang]}</h3>
              <p className="mt-3 font-display text-[clamp(1.7rem,2.6vw,2.2rem)] font-extrabold leading-none tracking-[-0.03em] text-paper">{priceFrom(s.key, lang)}</p>
              <p className="mt-3 text-[13px] leading-relaxed text-paper/55 [word-break:keep-all]">{t(`basis.${s.key}`)}</p>
              {s.key === 'photoBooth' && <BoothStaffSplit lang={lang} className="mt-4" />}
              <div className="mt-5 flex-1">{rows(rowsFor(s.key, lang).base)}</div>
              <Link href={s.href} className="mt-6 inline-flex min-h-11 items-center gap-2 self-start text-[0.95rem] font-semibold text-paper underline decoration-paper/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">
                {ko ? `${SERVICE_TEXT[s.key].name.ko} 옵션 · 운영 사례 보기` : `${SERVICE_TEXT[s.key].name.en} options & cases`} <span aria-hidden="true" className="font-display">→</span>
              </Link>
            </div>
          ))}
        </div>

        </MobileFold>
        <MobileFold testId="quote-prices-fold-common" title={ko ? '공통 · 지역별 운송 · 출장비' : 'Common costs & regional transport'} sub={ko ? '인력 · 연장 · 전날 설치 · 지역별 운송비' : 'Staff, extra hours, setup, transport'}>
        <div className="grid gap-4 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="min-w-0 border border-paper/15 p-6 lg:p-7">
            <h3 className="text-base font-bold text-paper">{ko ? '공통' : 'For every experience'}</h3>
            <div className="mt-4">{rows(common)}</div>
          </div>
          <div className="min-w-0 border border-paper/15 p-6 lg:p-7">
            <h3 className="text-base font-bold text-paper">{ko ? '지역별 운송 · 출장비' : 'Regional transport & travel'}</h3>
            <div className="mt-4">
              <table className="w-full text-left text-[13px] text-paper/80">
                <thead>
                  <tr className="text-paper/50">
                    <th scope="col" className="py-2 pr-2 align-bottom font-medium">{ko ? '지역' : 'Region'}</th>
                    <th scope="col" className="py-2 pr-2 text-right align-bottom font-medium leading-snug [word-break:keep-all]">{ko ? '운송 · 부스 등' : 'Transport'}</th>
                    <th scope="col" className="py-2 pr-2 text-right align-bottom font-medium leading-snug [word-break:keep-all]">{ko ? '운송 · 키오스크만' : 'Kiosk only'}</th>
                    <th scope="col" className="py-2 text-right align-bottom font-medium leading-snug [word-break:keep-all]">{ko ? '조향 1팀 출장' : 'Perfumer team'}</th>
                  </tr>
                </thead>
                <tbody>
                  {REGIONS.map((r) => (
                    <tr key={r.key} className="border-t border-paper/12">
                      <th scope="row" className="py-2.5 pr-2 font-semibold text-paper [word-break:keep-all]">{r.label[lang]}</th>
                      <td className="whitespace-nowrap py-2.5 pr-2 text-right tabular-nums">{COMMON.travel[r.key] ? p(COMMON.travel[r.key]) : included}</td>
                      <td className="whitespace-nowrap py-2.5 pr-2 text-right tabular-nums">{KIOSK.travel[r.key] ? p(KIOSK.travel[r.key]) : included}</td>
                      <td className="whitespace-nowrap py-2.5 text-right tabular-nums">{p(PERFUME.teamTravel[r.key])}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-paper/45">{ko ? '운송비는 행사당 한 번, 조향 팀 출장비는 운영일마다 받습니다. ' : 'Transport is charged once per event; perfumer team travel per operating day. '}{REGION_NOTE[lang]}</p>
          </div>
        </div>

        </MobileFold>
        <MobileFold testId="quote-prices-fold-record" title={ko ? '운영한 행사 · 실적' : 'Track record'}>
          <TrackRecordStrip locale={locale} className="lg:mt-12" />
        </MobileFold>
        <Link href="/faq" className="flex min-h-14 items-center justify-between border-b border-paper/12 text-[15px] font-semibold text-paper lg:hidden">
          {ko ? '자주 묻는 질문' : 'FAQ'}<span aria-hidden="true" className="text-paper/60">→</span>
        </Link>
        </div>
      </div>
    </section>
  );
}
