'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { coreService, priceFrom, type CoreServiceKey } from '@/data/site';
import { COMMON, KIOSK, PERFUME, REGIONS, REGION_NOTE, SERVICE_TEXT, type Lang, type RegionKey } from '@/lib/quote/catalog';
import { formatPrice } from '@/lib/quote/format';
import { BoothStaffSplit, rowsFor, type PriceRow } from '@/components/services/pricing-rows';
import { cn } from '@/lib/utils';

/* 휴대폰 견적의 가격 안내 (2026-12-30 모바일 단계 개편)
   예전에는 단계마다 아래에 「가격 한눈에」가 길게 깔렸다. 휴대폰에서는 필요할 때만 연다:
     · 체험 고르기의 「자세히」 → 그 체험 하나 (ServicePriceDetail)
     · 위의 「₩ 가격표」 → 체험별 탭 + 공통 · 운송 탭 (PriceTable)
   숫자는 「가격 한눈에」와 같은 곳(catalog.ts · rowsFor)에서 읽는다. */

export const PRICE_SERVICES: CoreServiceKey[] = ['photoBooth', 'rental', 'acscent'];

/** 한 줄 — 설명이 길면(조향사 인원별 단가) 눌러서 펼친다 */
function Row({ row }: { row: PriceRow }) {
  const long = (row.note?.length ?? 0) > 42;
  if (long) {
    return (
      <details className="group border-b border-slate-100 py-3">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          <span className="text-sm text-slate-700">{row.label}</span>
          <span className="flex shrink-0 items-center gap-2"><b className="text-sm font-semibold tabular-nums text-slate-900">{row.value}</b><ChevronDown className="size-4 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" /></span>
        </summary>
        <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600 [word-break:keep-all]">{row.note}</p>
      </details>
    );
  }
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-3">
      <span className="min-w-0">
        <span className="block text-sm text-slate-700">{row.label}</span>
        {row.note && <span className="mt-0.5 block text-xs text-slate-500 [word-break:keep-all]">{row.note}</span>}
      </span>
      <b className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">{row.value}</b>
    </div>
  );
}

/** 지금 고른 지역의 운송 · 출장비 한 줄 */
function travelRow(service: CoreServiceKey, region: RegionKey, lang: Lang): PriceRow {
  const ko = lang === 'ko';
  const name = REGIONS.find((r) => r.key === region)?.label[lang] ?? '';
  if (service === 'acscent') return { label: ko ? `조향 팀 출장비 · ${name}` : `Perfumer team travel · ${name}`, note: ko ? '팀 · 운영일마다' : 'per team per day', value: formatPrice(PERFUME.teamTravel[region], lang) };
  const amount = service === 'rental' ? KIOSK.travel[region] : COMMON.travel[region];
  return { label: ko ? `${name} 운송 · 설치` : `${name} transport & setup`, value: amount ? formatPrice(amount, lang) : (ko ? '포함' : 'Included') };
}

export function ServicePriceDetail({ service, lang, region }: { service: CoreServiceKey; lang: Lang; region: RegionKey }) {
  const ko = lang === 'ko';
  const t = useTranslations('pricingGuide');
  const rows = rowsFor(service, lang).base.filter((row) => !(service === 'acscent' && row.label.startsWith(ko ? '조향 팀 출장비' : 'Perfumer team travel')));
  return (
    <div data-testid={`price-detail-${service}`}>
      <p className="font-display font-extrabold leading-none tracking-[-0.03em] text-slate-900" style={{ fontSize: ko ? '1.9rem' : '1.35rem' }}>{priceFrom(service, lang)}</p>
      <p className="mt-2 text-xs leading-relaxed text-slate-500 [word-break:keep-all]">{t(`basis.${service}`)}</p>
      {service === 'photoBooth' && <BoothStaffSplit lang={lang} className="mt-3 rounded-xl" />}
      <div className="mt-2">
        {rows.map((row) => <Row key={row.label} row={row} />)}
        <Row row={travelRow(service, region, lang)} />
      </div>
      <Link href={coreService(service).href} className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-slate-800 underline decoration-slate-300 underline-offset-4">
        {ko ? `${SERVICE_TEXT[service].name.ko} 옵션 · 운영 사례 보기` : `${SERVICE_TEXT[service].name.en} options & cases`} <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}

function CommonPrices({ lang }: { lang: Lang }) {
  const ko = lang === 'ko';
  const p = (n: number) => formatPrice(n, lang);
  const included = ko ? '포함' : 'Included';
  const common: PriceRow[] = [
    { label: ko ? '현장 운영 인력' : 'On-site staff', note: ko ? '1명 1일' : 'per person per day', value: p(COMMON.staffPerDay) },
    { label: ko ? '연장 운영' : 'Extended hours', note: ko ? `기본 ${COMMON.baseHours}시간 초과 · 기기 1대 또는 인력 1명마다 시간당` : `beyond ${COMMON.baseHours} hours · per device or person, per hour`, value: p(COMMON.extraHourPerDay) },
    { label: ko ? '전날 미리 설치' : 'Set up the day before', note: ko ? '2명 · 행사당 1회' : '2 people · once per event', value: p(COMMON.setupDayBefore) },
  ];
  return (
    <div data-testid="price-detail-common">
      {common.map((row) => <Row key={row.label} row={row} />)}
      <h3 className="mt-5 text-sm font-bold text-slate-900">{ko ? '지역별 운송 · 출장비' : 'Regional transport & travel'}</h3>
      <table className="mt-2 w-full text-left text-xs text-slate-600">
        <thead>
          <tr className="text-slate-500">
            <th scope="col" className="py-2 pr-2 font-medium">{ko ? '지역' : 'Region'}</th>
            <th scope="col" className="py-2 pr-2 text-right font-medium">{ko ? '부스 등' : 'Booth etc.'}</th>
            <th scope="col" className="py-2 pr-2 text-right font-medium">{ko ? '키오스크만' : 'Kiosk only'}</th>
            <th scope="col" className="py-2 text-right font-medium">{ko ? '조향 1팀' : 'Perfumers'}</th>
          </tr>
        </thead>
        <tbody>
          {REGIONS.map((r) => (
            <tr key={r.key} className="border-t border-slate-100">
              <th scope="row" className="py-2 pr-2 font-semibold text-slate-800 [word-break:keep-all]">{r.label[lang]}</th>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{COMMON.travel[r.key] ? p(COMMON.travel[r.key]) : included}</td>
              <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{KIOSK.travel[r.key] ? p(KIOSK.travel[r.key]) : included}</td>
              <td className="whitespace-nowrap py-2 text-right tabular-nums">{p(PERFUME.teamTravel[r.key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">{ko ? '운송비는 행사당 한 번, 조향 팀 출장비는 운영일마다 받아요. ' : 'Transport once per event; perfumer travel per operating day. '}{REGION_NOTE[lang]}</p>
    </div>
  );
}

type Tab = CoreServiceKey | 'common';

/** 「₩ 가격표」 창 안쪽 — 체험별 탭과 공통 · 운송 탭 */
export function PriceTable({ lang, region, initial }: { lang: Lang; region: RegionKey; initial?: CoreServiceKey }) {
  const ko = lang === 'ko';
  const [tab, setTab] = useState<Tab>(initial ?? 'photoBooth');
  const tabs: { value: Tab; label: string }[] = [
    { value: 'photoBooth', label: ko ? '포토부스' : 'Photo booth' },
    { value: 'rental', label: ko ? '키오스크' : 'Kiosk' },
    { value: 'acscent', label: ko ? '조향사' : 'Perfumer' },
    { value: 'common', label: ko ? '공통 · 운송' : 'Common' },
  ];
  return (
    <div>
      {/* 창 위쪽 여백까지 바탕을 깔아, 내릴 때 글이 탭 위로 비치지 않게 */}
      <div className="sticky -top-3 z-10 -mx-5 -mt-3 bg-white px-4 pb-1 pt-3">
      <div role="tablist" aria-label={ko ? '가격표 종류' : 'Price list'} className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
        {tabs.map((item) => (
          <button key={item.value} type="button" role="tab" aria-selected={tab === item.value} data-testid={`price-tab-${item.value}`} onClick={() => setTab(item.value)}
            className={cn('min-h-10 rounded-lg px-1 text-[13px] font-medium transition-colors [word-break:keep-all] motion-reduce:transition-none', tab === item.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
            {item.label}
          </button>
        ))}
      </div>
      </div>
      <div role="tabpanel" className="mt-3">
        {tab === 'common' ? <CommonPrices lang={lang} /> : <ServicePriceDetail service={tab} lang={lang} region={region} />}
      </div>
    </div>
  );
}
