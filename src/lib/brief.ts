/* ─────────────────────────────────────────────────────────
   「한 장 요약」 데이터 (/brief/<slug>, 2026-12-30)
   담당자가 상사·동료에게 넘기는 1쪽 자료 — 사진 · 시작가 · 예시 견적 · 운영 정보 · 운영 사례 3건 · 연락처.
   금액은 온라인 견적 계산기(calculateQuote) 그대로, 사례는 공개 포트폴리오만, 운영 정보는 상세 페이지와 같은 출처(experience-specs).
   ───────────────────────────────────────────────────────── */

import { getTranslations } from 'next-intl/server';
import { getExperienceBySlug, getAllSlugs } from '@/data/experiences';
import { getExperienceImage } from '@/data/experience-images';
import { getExperienceSpec } from '@/data/experience-specs';
import { DEVICE_FACTS, deviceFacts } from '@/data/device-facts';
import { EXPERIENCE_PHOTOS, PROGRAM_CASES } from '@/data/experience-photos';
import { productPageCopy } from '@/data/product-pages';
import { coreService } from '@/data/site';
import { fetchPublishedPortfolio } from '@/lib/firebase/rest';
import { SERVICE_TEXT, type Lang, type ServiceKey } from '@/lib/quote/catalog';
import { calculateQuote, defaultOptions, normalizePerfumeStaffing, serviceForExperience, startingPrice, type QuoteInput } from '@/lib/quote/engine';
import type { PortfolioItem } from '@/types/admin';

/** 상품 화면 두 개는 체험 slug 가 아니라 따로 둔다 */
const PRODUCT_SLUGS: Record<string, 'rental' | 'photoBooth'> = { 'ai-kiosk': 'rental', 'ai-photo-booth': 'photoBooth' };

export function briefSlugs(): string[] {
  return [...Object.keys(PRODUCT_SLUGS), ...getAllSlugs()];
}

export interface Brief {
  slug: string;
  name: string;
  nameEn: string;
  lead: string;
  image: { src: string; caption: string; real: boolean };
  pagePath: string;
  quoteHref: { pathname: '/quote'; query: Record<string, string> };
  startingPrice: number;
  example: { basis: string; lines: { label: string; detail?: string; amount: number; tbd?: boolean }[]; supply: number; vat: number; total: number } | null;
  facts: { label: string; value: string }[];
  cases: { title: string; meta: string; slug: string }[];
}

/** 서울 · 1일 6시간 · 100명 — 상세 페이지 예시와 같은 기준 */
function exampleQuote(key: ServiceKey, experienceSlug: string | null, lang: Lang): Brief['example'] {
  const item = defaultOptions(key, 100);
  if (item.key === 'rental' && experienceSlug) item.options.experienceSlug = experienceSlug;
  const input: QuoteInput = normalizePerfumeStaffing({ eventType: 'popup', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 100, region: 'seoul', extraStaff: 0, items: [item] });
  const q = calculateQuote(input, lang);
  if (!q.lines.length) return null;
  return {
    basis: lang === 'ko' ? '서울 · 1일 6시간 · 체험 100명 기준' : 'Seoul · 1 day, 6 hours · 100 guests',
    lines: q.lines.map((l) => ({ label: l.label, detail: l.detail, amount: l.amount, tbd: l.tbd })),
    supply: q.supply, vat: q.vat, total: q.total,
  };
}

function caseMeta(p: PortfolioItem, lang: Lang): string {
  const client = lang === 'ko' ? p.client_ko ?? p.client : p.client_en ?? p.client;
  const location = lang === 'ko' ? p.location_ko ?? p.location : p.location_en ?? p.location;
  return [p.year, client, location].filter(Boolean).join(' · ');
}

export async function getBrief(slug: string, locale: string): Promise<Brief | null> {
  const lang: Lang = locale === 'en' ? 'en' : 'ko';
  const portfolio = await fetchPublishedPortfolio();
  const toCases = (items: (PortfolioItem | undefined)[]) => items.filter((p): p is PortfolioItem => !!p).slice(0, 3)
    .map((p) => ({ title: lang === 'ko' ? p.title_ko : p.title_en || p.title_ko, meta: caseMeta(p, lang), slug: p.slug }));

  const product = PRODUCT_SLUGS[slug];
  if (product) {
    const copy = productPageCopy(product, lang);
    const s = coreService(product);
    return {
      slug,
      name: SERVICE_TEXT[product].name[lang],
      nameEn: s.en.join(' '),
      lead: SERVICE_TEXT[product].summary[lang],
      image: { src: s.image, caption: s.caption[lang], real: true },
      pagePath: copy.path,
      quoteHref: { pathname: '/quote', query: { item: product } },
      startingPrice: startingPrice(product),
      example: exampleQuote(product, null, lang),
      facts: copy.spec.slice(1, 6).map((r) => ({ label: r.label, value: r.value })),
      cases: toCases(copy.caseSlugs.map((c) => portfolio.find((p) => p.slug === c))),
    };
  }

  const exp = getExperienceBySlug(slug);
  if (!exp) return null;
  const t = await getTranslations({ locale, namespace: 'services' });
  const tEn = lang === 'en' ? t : await getTranslations({ locale: 'en', namespace: 'services' });
  const key = serviceForExperience(slug, exp.pillar);
  const image = getExperienceImage(slug);
  const spec = getExperienceSpec(slug);
  const facts: Brief['facts'] = [];
  if (spec) {
    facts.push({ label: t('spec.output'), value: spec.text?.output?.[lang] ?? spec.output.map((k) => t(`spec.outputs.${k}`)).join(' · ') });
    if (spec.text?.minutes?.[lang] || spec.minutesPerGuest) facts.push({ label: t('spec.minutes'), value: spec.text?.minutes?.[lang] ?? t('spec.minutesValue', { n: spec.minutesPerGuest ?? 0 }) });
    if (spec.guestsPerHour) facts.push({ label: t('spec.throughput'), value: t('spec.countValue', { n: spec.guestsPerHour }) });
    if (spec.footprint) facts.push({ label: t('spec.footprint'), value: spec.footprint });
    if (spec.text?.staff?.[lang] || spec.staff) facts.push({ label: t('spec.staff'), value: spec.text?.staff?.[lang] ?? t('spec.countValue', { n: spec.staff ?? 0 }) });
  }
  // 전원 · 인터넷 — 포토부스 · 키오스크 체험은 확인된 와트와 설치 조건(src/data/device-facts.ts)까지. 조향 · 미디어아트에는 붙이지 않는다
  const device = key === 'photoBooth' ? 'booth' : key === 'rental' ? 'kiosk' : null;
  const internet = lang === 'ko' ? '인터넷 필요 (클라우드 AI)' : 'internet required (cloud AI)';
  facts.push({ label: t('spec.power'), value: `${device ? deviceFacts(device, lang).power : t('spec.powerValue')} · ${internet}` });
  if (device) {
    const fit = Math.round(DEVICE_FACTS.fitPyeong * 3.3058 * 10) / 10;
    facts.push({
      label: lang === 'ko' ? '설치' : 'Setup',
      value: lang === 'ko'
        ? `약 ${fit}㎡(${DEVICE_FACTS.fitPyeong}평)부터 · 1대당 약 ${DEVICE_FACTS.setupHours}시간(테스트 포함)`
        : `from about ${fit} m² · about ${DEVICE_FACTS.setupHours} hour per unit incl. testing`,
    });
  }

  const caseSlugs = PROGRAM_CASES[slug] ?? (EXPERIENCE_PHOTOS[slug]?.portfolioSlug ? [EXPERIENCE_PHOTOS[slug].portfolioSlug] : []);
  const picked = caseSlugs.map((c) => portfolio.find((p) => p.slug === c));
  if (key === 'acscent' || key === 'photoBooth') {
    for (const p of portfolio) {
      if (picked.filter(Boolean).length >= 3) break;
      if (p.category === 'offline' && p.services?.includes(key) && !picked.includes(p)) picked.push(p);
    }
  }

  return {
    slug,
    name: t(exp.nameKey),
    nameEn: tEn(exp.nameKey),
    lead: t(exp.oneLinerKey),
    image: image
      ? { src: image.src, caption: image.kind === 'case' ? `${t('photoCase')} · ${lang === 'ko' ? image.eventKo : image.eventEn}` : t('photoConcept'), real: image.kind === 'case' }
      : { src: '/images/services/services-hero-concept.webp', caption: t('photoConcept'), real: false },
    pagePath: `/services/${slug}`,
    quoteHref: { pathname: '/quote', query: { service: slug } },
    startingPrice: key ? startingPrice(key) : 0,
    example: key ? exampleQuote(key, slug, lang) : null,
    facts,
    cases: toCases(picked),
  };
}
