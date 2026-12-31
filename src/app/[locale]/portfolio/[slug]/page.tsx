import type { Metadata } from 'next';
import { Fragment, type ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { services } from '@/data/services';
import { fetchPublishedPortfolio } from '@/lib/firebase/rest';
import { PortfolioGallery } from '@/components/portfolio/PortfolioGallery';
import imageRatios from '@/data/portfolio-image-ratios.json';
import type { PortfolioImageMetadata, PortfolioItem } from '@/types/admin';
import caseStudyCopy from '@/data/portfolio-case-studies.json';
import Image from 'next/image';
import { Reveal } from '@/components/fx';
import { Btn } from '@/components/site/ui';
import { Link } from '@/i18n/navigation';
import { DEFAULT_OG_IMAGE, localeAlternates, localePath } from '@/lib/seo';
import { SITE_URL } from '@/lib/constants';
import { JsonLd } from '@/components/seo/JsonLd';
import { SERVICE_TEXT, type ServiceKey } from '@/lib/quote/catalog';
import { coreService, priceFrom, type CoreServiceKey } from '@/data/site';

// 사례에 쓴 서비스 → 자세한 안내 페이지 (구매 의도 검색어용 랜딩·개발 의뢰).
// 포트폴리오 상세로 바로 들어온 방문 96회 중 서비스·견적·문의로 넘어간 경우가 5회뿐이라 (2026-11 방문 분석)
// 사례 아래에 견적 · 문의 단추와 안내 글 하나를 둔다 (2026-12-26 사용자 요청: 글과 링크가 너무 많아 숨 막힘).
const SERVICE_GUIDE: Partial<Record<ServiceKey, { href: string; ko: string; en: string }>> = {
  acscent: { href: '/insights/event-ai-perfume-experience', ko: 'AI 향수 만들기 체험 — 비용·진행 안내', en: 'AI perfume-making experience — cost & process' },
  photoBooth: { href: '/insights/ai-photo-booth-rental', ko: 'AI 포토부스 대여 — 가격·진행 안내', en: 'AI photo booth rental — pricing & process' },
  custom: { href: '/development', ko: '맞춤 AI 콘텐츠 개발 의뢰 안내', en: 'Custom AI content development' },
};
// 사례 주제 → 그 말을 검색하는 담당자용 안내 (제목·태그로 고른다)
const TOPIC_GUIDE: { match: RegExp; href: string; ko: string; en: string }[] = [
  { match: /퍼스널 ?컬러|personal color/i, href: '/insights/ai-personal-color-booth', ko: 'AI 퍼스널 컬러 부스 — 가격·운영 안내', en: 'AI personal color booth — pricing & setup' },
  { match: /사주|관상|토정비결|타로|saju|face[- ]reading|fortune|tarot/i, href: '/insights/ai-fortune-kiosk-rental', ko: 'AI 사주·운세 체험 대여 — 가격·진행 안내', en: 'AI fortune experience rental — pricing & process' },
  { match: /기업 행사|시상식|송년회|corporate event/i, href: '/insights/corporate-year-end-event-ai-booth', ko: '송년회·시상식 AI 체험 부스 — 구성·비용 안내', en: 'AI booths for corporate events — setup & costs' },
];
/** "2026.12.25–12.27" → "2026-12-25/2026-12-27" (구조화 데이터용). 날짜까지 적힌 기간만 바꾼다 */
function isoPeriod(period?: string): string | undefined {
  const m = /^(\d{4})\.(\d{2})\.(\d{2})(?:\s*–\s*(?:(\d{4})\.)?(\d{2})\.(\d{2}))?$/.exec(period ?? '');
  if (!m) return undefined;
  const start = `${m[1]}-${m[2]}-${m[3]}`;
  return m[5] ? `${start}/${m[4] ?? m[1]}-${m[5]}-${m[6]}` : start;
}
const isServiceKey = (k: string): k is ServiceKey => k in SERVICE_TEXT;

/* 「한눈에 보기」의 같은 구성 시작가 — 온라인 견적 시작가(startingPrice)와 같은 값.
   ChatGPT 가 답하며 사례 상세를 자주 연다(2026-11 접속 기록: 엔플라잉 · 하현상 · 평택) — 「이런 행사는 얼마쯤」에 쓸 숫자를 사례 안에 둔다. */
const PRICED: Record<CoreServiceKey, { ko: string; en: string }> = {
  acscent: { ko: '10ml 32명까지 · 조향 팀 출장 포함', en: 'up to 32 guests with 10ml, perfumer team included' },
  photoBooth: { ko: '1대 1일 · 운영 인력 별도', en: 'per booth per day, staff extra' },
  rental: { ko: '1대 1일 · 운영 인력 별도', en: 'per kiosk per day, staff extra' },
};
const isPriced = (k: string): k is CoreServiceKey => k in PRICED;

// 관리자 페이지에서 수정한 내용이 5분 안에 반영되도록 ISR 적용
export const revalidate = 300;

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

interface CaseStudy {
  slug: string;
  title: string;
  description: string;
  date: string | null;
  category: 'online' | 'offline' | 'service' | 'ip';
  tags: string[];
  heroImage: string;
  images: string[];
  imageMetadata?: Record<string, PortfolioImageMetadata>;
  client: string;
  location: string;
  services: string[];
  result: string | null;
  /** 줄이기 전의 긴 소개 — 「자세히 보기」 안에만 둔다 */
  overview: string | null;
  story: { objective: string; execution: string; outcome: string } | null;
  period?: string;
  createdAt?: string;
  updatedAt?: string;
}

type CaseCopy = { overview_ko?: string; overview_en?: string } & Partial<Pick<PortfolioItem,
  'objective_ko' | 'objective_en' | 'execution_ko' | 'execution_en' | 'outcome_ko' | 'outcome_en'>>;

// 목적 → 실행 → 결과. 관리자 화면(Firestore)에 입력한 값이 있으면 우선하고, 없으면 저장소 문구를 쓴다.
function caseStory(item: PortfolioItem, locale: string): CaseStudy['story'] {
  const fromCms: CaseCopy = item;
  const fromRepo: CaseCopy = (caseStudyCopy as Record<string, CaseCopy>)[item.slug] ?? {};
  const pick = (field: 'objective' | 'execution' | 'outcome') => {
    const ko = fromCms[`${field}_ko`] || fromRepo[`${field}_ko`] || '';
    const en = fromCms[`${field}_en`] || fromRepo[`${field}_en`] || '';
    return locale === 'ko' ? ko : en || ko;
  };
  const story = { objective: pick('objective'), execution: pick('execution'), outcome: pick('outcome') };
  return story.objective && story.execution && story.outcome ? story : null;
}

function caseOverview(slug: string, locale: string): string | null {
  const copy = (caseStudyCopy as Record<string, CaseCopy>)[slug];
  return (locale === 'ko' ? copy?.overview_ko : copy?.overview_en || copy?.overview_ko) || null;
}

// The shared loader supplies the reviewed catalog and published CMS updates.
async function getCaseStudies(locale: string): Promise<CaseStudy[]> {
  const items = await fetchPublishedPortfolio();
  return (items ?? []).map((item) => {
    const result = locale === 'ko' ? item.result_ko : item.result_en;
    return {
      slug: item.slug,
      title: locale === 'ko' ? item.title_ko : item.title_en || item.title_ko,
      description: locale === 'ko' ? item.description_ko : item.description_en || item.description_ko,
      date: (locale === 'ko' ? item.period_ko : item.period_en) || item.period || (item.year ? String(item.year) : null),
      category: item.category,
      tags: (locale === 'ko' ? item.tags_ko : item.tags_en) ?? item.tags ?? [],
      heroImage: item.thumbnail || item.images?.[0] || '',
      images: item.images ?? [],
      imageMetadata: item.image_metadata,
      client: (locale === 'ko' ? item.client_ko : item.client_en) || item.client,
      location: (locale === 'ko' ? item.location_ko : item.location_en) || item.location || '',
      services: item.services ?? [],
      result: result || null,
      overview: caseOverview(item.slug, locale),
      story: caseStory(item, locale),
      period: item.period,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
    };
  });
}

export async function generateStaticParams() {
  const items = await fetchPublishedPortfolio();
  return (items ?? []).map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const study = (await getCaseStudies(locale)).find((s) => s.slug === slug);
  if (!study) return {};

  // 검색 결과 제목에만 쓴 체험과 「운영 사례」를 붙인다 — 화면 제목 · Firestore 값은 그대로 (2026-12-30 검색 유입 정비)
  const lang = locale === 'en' ? 'en' : 'ko';
  const used = study.services.filter(isServiceKey).filter((k) => k !== 'custom' && k !== 'spatialDesign').slice(0, 2).map((k) => SERVICE_TEXT[k].name[lang]);
  const searchTitle = study.category !== 'offline'
    ? study.title
    : lang === 'ko'
      ? `${study.title} | ${used.length ? `${used.join('·')} ` : '행사 AI 체험 '}운영 사례`
      : `${study.title} | ${used.length ? `${used.join(' & ')} ` : 'AI experience '}case study`;

  return {
    alternates: localeAlternates(`/portfolio/${slug}`, locale),
    title: searchTitle,
    description: study.description,
    openGraph: {
      title: searchTitle,
      description: study.description,
      images: study.heroImage ? [study.heroImage] : [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function PortfolioCaseStudyPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const studies = await getCaseStudies(locale);
  const currentIndex = studies.findIndex((s) => s.slug === slug);

  if (currentIndex === -1) {
    notFound();
  }

  const project = studies[currentIndex];
  const story = project.story;
  const t = await getTranslations({ locale, namespace: 'portfolio' });
  const tServices = await getTranslations({ locale, namespace: 'services' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  // 이 사례에 쓴 서비스 (견적 카탈로그에 있는 것만)
  const lang = locale === 'en' ? 'en' : 'ko';
  const usedForQuote = project.services.filter(isServiceKey);
  const firstQuoteKey = usedForQuote[0];
  // 축제·페스타·영화제 사례에서는 축제 체험 부스 안내로도 잇는다 (축제부스·체험부스 검색어용 랜딩)
  const isFestival = project.category === 'offline' && /축제|페스타|페스티벌|영화제|festival|festa/i.test(`${project.title} ${project.tags.join(' ')}`);

  const topicGuide = TOPIC_GUIDE.find((g) => g.match.test(`${project.title} ${project.tags.join(' ')}`));
  // 안내 글은 하나만: 주제 → 축제 → 쓴 서비스 순서
  const guide = topicGuide
    ?? (isFestival ? { href: '/insights/festival-experience-booth', ko: '축제 체험 부스 — 구성·비용 안내', en: 'Festival experience booths — setup and costs' } : undefined)
    ?? usedForQuote.map((k) => SERVICE_GUIDE[k]).find(Boolean);

  // Find next project for navigation
  const nextProject =
    studies.length > 1 ? studies[(currentIndex + 1) % studies.length] : null;

  // Map service IDs to their translated names
  const usedServices = project.services
    .map((sKey) => {
      const svc = services.find((s) => s.key === sKey);
      // 서비스 key는 photoBooth인데 번역 키는 photobooth라서 소문자 키도 함께 찾는다.
      const msgKey = [sKey, sKey.toLowerCase()].find((k) => tServices.has(`items.${k}.shortTitle`));
      if (!svc || !msgKey) return null;
      return {
        key: sKey,
        name: tServices(`items.${msgKey}.shortTitle`),
        icon: svc.icon,
      };
    })
    .filter(Boolean);

  const nextImage = nextProject?.heroImage;
  const meta = [
    // 대행사를 거친 행사는 클라이언트 칸이 비어 온다 (src/lib/portfolio-catalog.ts) — 그때는 칸을 뺀다
    ...(project.client ? [{ label: t('detail.client'), value: project.client }] : []),
    ...(project.date ? [{ label: t('detail.date'), value: project.date }] : []),
    ...(project.location ? [{ label: t('detail.location'), value: project.location }] : []),
    ...(usedServices.length ? [{ label: t('detail.services'), value: usedServices.map((svc) => svc?.name).filter(Boolean).join(' · ') }] : []),
  ];

  const priced = project.services.filter(isPriced);
  // 체험 이름은 상품 페이지(가격표 · 옵션 · 다른 사례)로, 「온라인 견적」은 견적 화면으로 잇는다 (2026-12-01:
  // 상품 페이지로 들어온 방문의 견적 · 연락 비율이 가장 높다). 클릭은 portfolio_glance:product|quote 로 남는다
  const linkClass = 'underline decoration-paper/30 underline-offset-4 transition-colors hover:text-paper hover:decoration-accent';
  const glance: { label: string; value: ReactNode }[] = [
    ...(priced.length && project.category === 'offline'
      ? [{
          label: lang === 'ko' ? '같은 구성 비용' : 'Same setup from',
          value: (
            <>
              {priced.map((k, i) => (
                <Fragment key={k}>
                  {i > 0 && ' · '}
                  <Link href={coreService(k).href} className={linkClass}>{SERVICE_TEXT[k].name[lang]}</Link> {priceFrom(k, lang)} ({PRICED[k][lang]})
                </Fragment>
              ))}
              {lang === 'ko'
                ? <> — VAT 별도, 서울 기준. 일수·대수·인원에 맞춘 금액은 <Link href="/quote" className={linkClass}>온라인 견적</Link>에서 바로 계산됩니다.</>
                : <> — excl. VAT, Seoul. The <Link href="/quote" className={linkClass}>online estimate</Link> prices your days, units and guests instantly.</>}
            </>
          ),
        }]
      : []),
  ];

  // 이동 경로: 포트폴리오 › 사례 (검색 결과에 경로로 보인다, 2026-11-27 서치 콘솔 점검)
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('title'), item: `${SITE_URL}${localePath('/portfolio', locale)}` },
      { '@type': 'ListItem', position: 2, name: project.title, item: `${SITE_URL}${localePath(`/portfolio/${project.slug}`, locale)}` },
    ],
  };

  // 사례 글: 무엇을 · 언제 · 어디서 했는지와 사진 설명을 검색엔진 · AI 가 읽는 형태로 준다. 화면에 있는 값만 쓴다
  const pageUrl = `${SITE_URL}${localePath(`/portfolio/${project.slug}`, locale)}`;
  const absolute = (src: string) => (src.startsWith('http') ? src : `${SITE_URL}${src}`);
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: project.title,
    description: project.description,
    inLanguage: lang,
    mainEntityOfPage: pageUrl,
    image: project.images.map((src) => {
      const meta = project.imageMetadata?.[src];
      const caption = (lang === 'ko' ? meta?.caption_ko : meta?.caption_en) || undefined;
      return { '@type': 'ImageObject', url: absolute(src), caption };
    }),
    datePublished: project.createdAt || undefined,
    dateModified: project.updatedAt || undefined,
    temporalCoverage: isoPeriod(project.period),
    contentLocation: project.location ? { '@type': 'Place', name: project.location } : undefined,
    keywords: project.tags.join(', ') || undefined,
    author: { '@type': 'Organization', name: 'NEANDER', url: SITE_URL },
    publisher: { '@type': 'Organization', name: 'NEANDER', logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon.png` } },
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={articleJsonLd} />
      {/* ── 첫 화면: 대표 사진 + 제목 + 프로젝트 정보 ── */}
      <section className="under-header relative isolate flex min-h-[min(54rem,100svh)] flex-col justify-end overflow-hidden bg-ink" aria-labelledby="case-study-title">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          {project.heroImage && <Image src={project.heroImage} alt={project.title} fill priority sizes="100vw" className="zoom-settle object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/35 to-ink" />
        </div>

        <div className="wrap pb-10 pt-36 lg:pt-44">
          <nav aria-label="Breadcrumb" className="t-label fade-in mb-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-paper/55">
            <Link href="/portfolio" className="transition-colors hover:text-paper">PORTFOLIO</Link>
            <span aria-hidden="true">/</span>
            <span className="text-accent">{t(`filterCategories.${project.category}`)}</span>
          </nav>
          <h1 id="case-study-title" className="rise t-kr-title max-w-5xl text-[clamp(2rem,4.8vw,4.4rem)] !leading-[1.2] text-paper">
            {project.title}
          </h1>
          {project.tags.length > 0 && (
            <ul className="rise mt-7 flex flex-wrap gap-2" style={{ '--i': 2 } as React.CSSProperties}>
              {project.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-paper/30 px-3.5 py-1.5 text-[13px] text-paper/85">{tag}</li>
              ))}
            </ul>
          )}
        </div>

        <dl className="fade-in grid border-t border-paper/20 sm:grid-cols-2 lg:grid-cols-4" style={{ '--i': 5 } as React.CSSProperties}>
          {meta.map((m) => (
            <div key={m.label} className="border-b border-paper/15 px-[clamp(1.25rem,3vw,3.25rem)] py-5 last:border-b-0 sm:border-r sm:[&:nth-child(2n)]:border-r-0 lg:border-b-0 lg:[&:nth-child(2n)]:border-r lg:last:border-r-0">
              <dt className="t-label !text-[0.64rem] text-paper/50">{m.label}</dt>
              <dd className="mt-2 text-[1.02rem] font-semibold leading-snug tracking-[-0.02em] text-paper">{m.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── 짧은 소개 → 사진 → 자세히 보기(접힘) ───────────── */}
      <section className="bg-ink">
        <div className="wrap section-y">
          <Reveal>
            <p className="max-w-4xl whitespace-pre-line text-[clamp(1.15rem,1.8vw,1.65rem)] font-semibold leading-[1.65] tracking-[-0.03em] text-paper">
              {project.description}
            </p>
          </Reveal>

          {project.result && (
            <Reveal delay={60}>
              <p className="mt-5 max-w-4xl text-[0.95rem] leading-relaxed text-paper/60">
                <span className="sr-only">{t('detail.result')}: </span>{project.result}
              </p>
            </Reveal>
          )}

          {/* 사진 */}
          <div className="rd-gallery">
            <PortfolioGallery
              images={project.images}
              metadata={project.imageMetadata}
              ratios={Object.fromEntries(Object.entries(imageRatios).filter(([src]) => project.images.includes(src)))}
              title={project.title}
              locale={locale}
              heading={t('detail.gallery')}
            />
          </div>

          {/* 자세히 보기 — 목적 · 실행 · 결과와 비용 조건. 접혀 있어도 HTML 에는 그대로 있다 */}
          {(project.overview || story || glance.length > 0) && (
            <details data-cta-area="portfolio_more" className="group mt-12 border-y border-paper/15 lg:mt-16">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-[1.02rem] font-semibold text-paper transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
                {lang === 'ko' ? '자세히 보기' : 'More details'}
                <span aria-hidden="true" className="text-xl font-normal transition-transform duration-300 group-open:rotate-45">+</span>
              </summary>
              <dl className="max-w-4xl space-y-6 pb-9 pt-3 text-[0.98rem] leading-[1.75]" data-testid="case-glance" data-cta-area="portfolio_glance">
                {[
                  ...(project.overview ? [{ label: lang === 'ko' ? '소개' : 'Overview', value: project.overview as ReactNode }] : []),
                  ...(story ? (['objective', 'execution', 'outcome'] as const).map((step) => ({ label: t(`detail.${step}`), value: story[step] as ReactNode })) : []),
                  ...glance,
                ].map((row) => (
                  <div key={row.label} className="grid gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr]">
                    <dt className="text-[0.9rem] text-paper/55">{row.label}</dt>
                    <dd className="text-paper/85">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
        </div>
      </section>

      {/* ── 견적 · 문의 ─────────────────────────────────
          포트폴리오 상세는 끝까지 읽는 비율이 가장 높은데(스크롤 중앙값 87%) 절반이 그대로 나간다.
          그래서 읽고 난 자리에 견적 · 문의 단추 두 개와 안내 글 하나만 둔다. */}
      {usedForQuote.length > 0 && (
        <section aria-labelledby="case-cta-title" className="border-t border-paper/10 bg-ink">
          <div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8 py-[clamp(3rem,6vw,5rem)]">
            <Reveal>
              <h2 id="case-cta-title" className="t-kr-title text-[clamp(1.4rem,2.4vw,2.1rem)] text-paper">{t('detail.ctaTitle')}</h2>
              {priced.length > 0 && project.category === 'offline' && (
                <p className="mt-3 text-[0.95rem] leading-relaxed text-paper/60">
                  {priced.map((k) => `${SERVICE_TEXT[k].name[lang]} ${priceFrom(k, lang)}`).join(' · ')}
                  {lang === 'ko' ? ' (VAT 별도)' : ' (excl. VAT)'}
                </p>
              )}
              {guide && (
                <Link href={guide.href} className="mt-3 inline-flex min-h-11 items-center text-[0.95rem] text-paper/70 underline decoration-paper/30 underline-offset-4 transition-colors hover:text-paper hover:decoration-accent">{guide[lang]}</Link>
              )}
            </Reveal>
            <div className="flex flex-wrap gap-3" data-cta-area="portfolio_detail">
              <Btn href={{ pathname: '/quote', query: { item: firstQuoteKey } }} variant="fill" arrow>{lang === 'ko' ? '견적 보기' : 'See the price'}</Btn>
              <Btn href="/contact">{lang === 'ko' ? '문의하기' : 'Contact us'}</Btn>
            </div>
          </div>
        </section>
      )}

      {/* ── 다음 프로젝트 ──────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink" data-cta-area="portfolio_next">
        {nextProject && (
          <Link href={`/portfolio/${nextProject.slug}`} data-cursor="NEXT" className="group relative isolate block overflow-hidden">
            {nextImage && (
              <div className="absolute inset-0 -z-10" aria-hidden="true">
                <Image src={nextImage} alt={nextProject.title} fill sizes="100vw" loading="lazy" className="object-cover opacity-25 transition-[opacity,transform] duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:opacity-55" />
                <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/30" />
              </div>
            )}
            <div className="wrap flex flex-wrap items-end justify-between gap-8 py-[clamp(3.5rem,8vw,7rem)]">
              <div>
                <p className="t-label text-paper/55">NEXT PROJECT{lang === 'ko' && <span className="ml-3 font-body text-[11px] font-medium normal-case tracking-normal text-paper/40">{tCommon('next')}</span>}</p>
                <p className="t-kr-title mt-5 max-w-4xl text-[clamp(1.6rem,3.6vw,3.2rem)] text-paper transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3">{nextProject.title}</p>
              </div>
              <span aria-hidden="true" className="flex h-20 w-20 items-center justify-center rounded-full border border-paper/40 font-display text-2xl text-paper transition-colors duration-500 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink lg:h-28 lg:w-28">→</span>
            </div>
          </Link>
        )}
        <div className="wrap border-t border-paper/10 py-6">
          <Link href="/portfolio" className="t-label inline-flex items-center gap-3 text-paper/60 transition-colors hover:text-paper">
            <span aria-hidden="true">←</span> {t('detail.backToList')}
          </Link>
        </div>
      </section>
    </>
  );
}
