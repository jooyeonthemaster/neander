import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { BOOTH_PROGRAMS } from '@/data/product-lines';
import { ROBOT_FLOWS } from '@/data/program-previews';
import { SAJU_ROBOT_CASE, SAJU_ROBOT_CASE_2, SAJU_ROBOT_IMAGES, SAJU_ROBOT_PATH, SAJU_ROBOT_PROGRAM, sajuRobotCopy } from '@/data/saju-robot-page';
import { priceFrom } from '@/data/site';
import { SITE_URL } from '@/lib/constants';
import { startingPrice } from '@/lib/quote/engine';
import { localePath } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { Reveal, ScrollWords, Tilt } from '@/components/fx';
import { Faq } from '@/components/site/Faq';
import { ArrowLink } from '@/components/site/ui';
import { RobotFlows } from './RobotFlows';
import { ProductPricing } from './ProductPricing';
import { PortfolioBand } from './PortfolioDownload';
import { SectionHead } from './detail/SectionHead';
import { ServiceHero } from './detail/ServiceHero';

/* ─────────────────────────────────────────────────────────
   AI 사주 로봇 단독 페이지 (2026-12-08) — 한복을 입은 로봇 모양 포토부스.
   AI 포토부스 상품 페이지(ProductPage)와 같은 구역 모양을 쓰고, 사진은 모두 2026 소원성취페스타 실제 현장.
   문구는 src/data/saju-robot-page.ts, 금액은 포토부스 가격표(catalog.ts)에서 온다.
   ───────────────────────────────────────────────────────── */

export async function SajuRobotPage({ locale }: { locale: string }) {
  const ko = locale !== 'en';
  const lang = ko ? 'ko' : 'en';
  const t = await getTranslations({ locale, namespace: 'services' });
  const copy = sajuRobotCopy(lang);
  const quoteHref = { pathname: '/quote' as const, query: { service: SAJU_ROBOT_PROGRAM } };
  const contactHref = { pathname: '/contact' as const, query: { service: SAJU_ROBOT_PROGRAM } };

  const url = `${SITE_URL}${localePath(SAJU_ROBOT_PATH, locale)}`;
  const boothName = ko ? 'AI 포토부스' : 'AI Photo Booth';
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: copy.name,
      description: copy.metaDescription,
      url,
      image: `${SITE_URL}${SAJU_ROBOT_IMAGES.front}`,
      provider: { '@type': 'Organization', name: ko ? '네안데르' : 'NEANDER', url: SITE_URL },
      areaServed: { '@type': 'Country', name: ko ? '대한민국' : 'South Korea' },
      offers: {
        '@type': 'Offer',
        url: `${SITE_URL}${localePath('/quote', locale)}`,
        priceCurrency: 'KRW',
        priceSpecification: { '@type': 'PriceSpecification', minPrice: startingPrice('photoBooth'), priceCurrency: 'KRW', valueAddedTaxIncluded: false },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t('title'), item: `${SITE_URL}${localePath('/services', locale)}` },
        { '@type': 'ListItem', position: 2, name: boothName, item: `${SITE_URL}${localePath('/services/ai-photo-booth', locale)}` },
        { '@type': 'ListItem', position: 3, name: copy.name, item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: copy.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  let no = 0;
  const next = () => String(++no).padStart(2, '0');

  return (
    <>
      <JsonLd data={jsonLd} />

      <ServiceHero
        eyebrow="AI PHOTO BOOTH · ROBOT"
        nameEn="AI SAJU ROBOT"
        nameKo={ko ? copy.name : undefined}
        lead={copy.lead}
        image={SAJU_ROBOT_IMAGES.front}
        imageAlt={ko ? '정자 아래에서 웃는 얼굴을 띄운, 한복 입은 AI 사주 로봇' : 'The AI saju robot in hanbok, smiling on screen under a pavilion'}
        imagePosition="center 30%"
        caption={copy.caption}
        crumbs={[{ label: 'SERVICES', href: '/services' }, { label: 'AI PHOTO BOOTH', href: '/services/ai-photo-booth' }, { label: 'AI SAJU ROBOT' }]}
        primary={{ label: ko ? '견적 계산' : 'Get an estimate', href: quoteHref }}
        secondary={{ label: t('inquire'), href: contactHref }}
        facts={[{ label: 'STARTING AT', value: priceFrom('photoBooth', lang), strong: true }, ...copy.facts]}
      />

      {/* ── OVERVIEW ───────────────────────────────────── */}
      <section className="bg-ink">
        <div className="wrap section-y">
          <SectionHead no={next()} label="OVERVIEW" en={['MEET THE ROBOT.']} ko={ko ? '어떤 기기인가요' : undefined} />
          <ScrollWords className="mt-12 max-w-5xl text-[clamp(1.5rem,3.1vw,2.9rem)] font-bold leading-[1.4] tracking-[-0.035em] text-paper" text={copy.statement} />
          <dl className="mt-14 grid border-t border-paper/15 sm:grid-cols-3 lg:mt-20">
            {copy.numbers.map((nItem, i) => (
              <Reveal key={nItem.label} delay={i * 90} className="border-b border-paper/15 py-7 sm:border-b-0 sm:border-r sm:px-8 sm:first:pl-0 sm:last:border-r-0">
                <dd className="font-display text-[clamp(3rem,6vw,5.5rem)] font-extrabold leading-none tracking-[-0.03em] text-paper">
                  {nItem.value}
                  {nItem.unit && <span className="ml-1.5 font-body text-[0.34em] font-bold tracking-[-0.02em] text-accent">{nItem.unit}</span>}
                </dd>
                <dt className="mt-4">
                  <span className="block text-[1.05rem] font-semibold tracking-[-0.02em] text-paper/90">{nItem.label}</span>
                  {nItem.note && <span className="mt-1 block text-[13px] text-paper/45">{nItem.note}</span>}
                </dt>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      {/* ── THE ROBOT ──────────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y grid gap-x-[clamp(2.5rem,6vw,7rem)] gap-y-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center">
          <Reveal variant="clip" className="relative aspect-[3/2] overflow-hidden bg-ink-2">
            <Image src={SAJU_ROBOT_IMAGES.touch} alt={ko ? '로봇 얼굴 화면에서 소원을 고르는 방문객' : 'A visitor choosing a wish on the robot’s face screen'} fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
          </Reveal>
          <div>
            <SectionHead no={next()} label="THE ROBOT" en={['FACE, CAMERA,', 'HANBOK.']} ko={ko ? '로봇 생김새' : undefined} />
            <dl className="mt-10 border-t border-paper/15">
              {copy.parts.map((part, i) => (
                <Reveal key={part.k} delay={i * 80} className="grid grid-cols-[4.5rem_1fr] gap-4 border-b border-paper/15 py-5">
                  <dt className="text-[1.02rem] font-semibold text-accent">{part.k}</dt>
                  <dd className="text-[1.08rem] leading-relaxed text-paper/85">{part.v}</dd>
                </Reveal>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ───────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap pt-[clamp(4.5rem,10vw,9.5rem)]">
          <SectionHead no={next()} label="HOW IT WORKS" en={['THREE', 'ROBOT PROGRAMS.']} ko={ko ? '로봇판 3종 · 체험 순서' : undefined} aside={copy.flowNote} />
        </div>
        <div className="wrap pb-[clamp(2rem,5vw,4rem)] pt-10 lg:pt-12">
          <RobotFlows lang={lang} />
        </div>
      </section>

      {/* ── TAKE HOME ──────────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y">
          <SectionHead no={next()} label="TAKE HOME" en={['PRINTED', 'ON THE SPOT.']} ko={ko ? '손님이 받아 가는 것' : undefined} aside={copy.takeHomeSub} />
          <ul className="mt-12 grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
            {ROBOT_FLOWS.map((r, i) => {
              const land = r.key === 'saju';
              const item = copy.prints[r.key];
              return (
                <li key={r.key} className={land ? 'sm:col-span-2 lg:col-span-1' : undefined}>
                  <Reveal delay={i * 90}>
                    <Tilt max={7} className={land ? 'w-[min(86vw,30rem)] -rotate-1' : `w-[min(40vw,14rem)] ${i === 1 ? 'rotate-1' : '-rotate-1'}`}>
                      <Image src={r.flow.prints![0]} alt={item.alt} width={land ? 900 : 600} height={land ? 600 : 900} sizes={land ? '(min-width: 1024px) 480px, 86vw' : '(min-width: 1024px) 224px, 40vw'} className="os-paper" />
                    </Tilt>
                    <p className="mt-6 text-lg font-bold tracking-[-0.02em] text-paper"><span className="mr-2 font-display text-accent">{r.word}</span>{item.name}</p>
                    <p className="mt-1 text-sm text-paper/55">{item.sub}</p>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── ON SITE ────────────────────────────────────── */}
      <section data-cta-area="service_cases" className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y">
          <SectionHead
            no={next()}
            label="ON SITE"
            en={['FROM', 'THE FIELD.']}
            ko={ko ? '2026 소원성취페스타 현장' : undefined}
            aside={<ArrowLink href={`/portfolio/${SAJU_ROBOT_CASE}`}>{ko ? '운영 사례 자세히' : 'SEE THE PROJECT'}</ArrowLink>}
          />
          <ul className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {copy.gallery.map((g, i) => (
              <li key={g.src}>
                <Reveal variant="clip" delay={(i % 3) * 90}>
                  <figure>
                    <div className="relative aspect-[4/3] overflow-hidden bg-ink-2">
                      <Image src={g.src} alt={g.alt} fill sizes="(min-width: 1024px) 31vw, 48vw" className="object-cover" />
                    </div>
                    <figcaption className="mt-2.5 text-[13px] text-paper/55 sm:text-[0.92rem]">{g.alt}</figcaption>
                  </figure>
                </Reveal>
              </li>
            ))}
          </ul>
          <div className="mt-14 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h3 className="t-kr-title text-[1.35rem] text-paper">{ko ? '2026 대한민국 주거복지 FESTA 현장' : '2026 Korea Housing Welfare FESTA'}</h3>
            <ArrowLink href={`/portfolio/${SAJU_ROBOT_CASE_2}`}>{ko ? '운영 사례 자세히' : 'SEE THE PROJECT'}</ArrowLink>
          </div>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4">
            {copy.gallery2.map((g, i) => (
              <li key={g.src}>
                <Reveal variant="clip" delay={i * 90}>
                  <figure>
                    <div className="relative aspect-[4/3] overflow-hidden bg-ink-2">
                      <Image src={g.src} alt={g.alt} fill sizes="48vw" className="object-cover" />
                    </div>
                    <figcaption className="mt-2.5 text-[13px] text-paper/55 sm:text-[0.92rem]">{g.alt}</figcaption>
                  </figure>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── SPEC ───────────────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <SectionHead no={next()} label="SPEC" en={['WHAT', 'COMES WITH IT.']} ko={ko ? '현장 구성' : undefined} className="self-start" />
          <div>
            <Reveal as="dl" delay={120} className="border-t border-paper/15">
              {copy.spec.map((row) => (
                <div key={row.label} className="grid grid-cols-[7rem_1fr] gap-4 border-b border-paper/15 py-5 sm:grid-cols-[7.5rem_1fr]">
                  <dt className="text-[1.02rem] text-paper/55">{row.label}</dt>
                  <dd className="text-[1.12rem] font-semibold leading-snug tracking-[-0.015em] text-paper lg:text-[1.2rem]">{row.value}</dd>
                </div>
              ))}
            </Reveal>
            <p className="mt-6 text-[1.05rem] leading-relaxed text-paper/60">{ko ? '기본 구성 기준이며, 현장 조건과 행사 규모에 맞춰 조정합니다.' : 'Standard setup; adjusted to the venue and the size of your event.'}</p>
          </div>
        </div>
      </section>

      {/* ── THEMES ─────────────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y">
          <SectionHead
            no={next()}
            label="THEMES"
            en={['MORE THAN', 'SAJU.']}
            ko={ko ? `로봇에 올리는 AI 테마 ${BOOTH_PROGRAMS.length}종` : undefined}
            aside={copy.themesSub}
          />
          <ul className="mt-12 flex flex-wrap gap-2.5">
            {BOOTH_PROGRAMS.map((prog) => {
              const label = prog.name[lang];
              const cls = 'inline-flex min-h-11 items-center rounded-full border px-4 text-[0.98rem] font-semibold transition-colors duration-300';
              const on = prog.slug === SAJU_ROBOT_PROGRAM;
              return (
                <li key={prog.slug}>
                  {prog.href ? (
                    <Link href={prog.href} className={`${cls} ${on ? 'border-accent text-accent' : 'border-paper/25 text-paper/80 hover:border-paper hover:text-paper'}`}>{label}</Link>
                  ) : (
                    <span className={`${cls} border-paper/15 text-paper/60`}>{label}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-8"><ArrowLink href="/services/ai-photo-booth#lineup">{ko ? '테마 화면 모두 보기' : 'SEE EVERY THEME'}</ArrowLink></div>
        </div>
      </section>

      <PortfolioBand doc="photoBooth" lang={lang} />

      {/* ── PRICE ──────────────────────────────────────── */}
      <section id="pricing" className="scroll-mt-20 border-t border-paper/10 bg-ink">
        <div className="wrap section-y">
          <SectionHead no={next()} label="PRICE" en={['SAME AS', 'THE BOOTH.']} ko={ko ? '가격 안내 — AI 포토부스와 같아요' : undefined} />
          <div className="mt-12">
            <ProductPricing service="photoBooth" locale={locale} variant={{ name: copy.name, quoteHref, contactHref, omit: ['extraBooth', 'wrapping'] }} />
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────── */}
      <section className="border-t border-paper/10 bg-ink">
        <div className="wrap section-y">
          <SectionHead no={next()} label="FAQ" en={['QUESTIONS.']} ko={ko ? '자주 묻는 질문' : undefined} />
          <Faq items={copy.faq} className="mt-12" />
        </div>
      </section>
    </>
  );
}
