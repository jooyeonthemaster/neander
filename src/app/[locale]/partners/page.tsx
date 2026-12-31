import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Reveal } from '@/components/fx';
import { Title } from '@/components/site/Title';
import { Btn } from '@/components/site/ui';
import { SectionHead } from '@/components/services/detail/SectionHead';
import { ShareButton } from '@/components/site/ShareButton';
import { CONTACT, SITE_URL, phonesText } from '@/lib/constants';
import { CUSTOM_DEV, KIOSK, PHOTO_BOOTH } from '@/lib/quote/catalog';
import { startingPrice } from '@/lib/quote/engine';
import { formatPrice } from '@/lib/quote/format';
import { fetchPublishedPortfolio } from '@/lib/firebase/rest';
import { localeAlternates, localePath, ogImageFor } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';

/* ─────────────────────────────────────────────────────────
   행사 기획사 · 대행사 안내 (/partners, 2026-12-30)
   기획사 PM이 「고객사에 넘길 자료」와 「현장을 맡길 수 있는지」를 한 화면에서 확인하게 한다.
   사이트에 이미 있는 기능(가견적서 PDF · 내부 결재용 보고서 · 한 장 요약 · 브랜드 적용 단가)만 약속한다.
   다건 단가 · 회신 시간 · 기획사 이름으로 운영(화이트라벨) 조건은 넣지 않는다.
   ───────────────────────────────────────────────────────── */

interface Props {
  params: Promise<{ locale: string }>;
}

const COPY = {
  ko: {
    metaTitle: '행사 기획사·대행사 — AI 체험 부스 협업 (견적서 · 제안 자료 · 현장 운영)',
    metaDescription: `고객사 행사에 AI 조향 · AI 포토부스 · AI 키오스크를 넣는 기획사·대행사를 위한 안내. 가견적서 PDF와 내부 결재용 보고서를 바로 받고, 장비 운반·설치·운영·철수는 네안데르가 맡습니다. AI 키오스크 1일 ${formatPrice(startingPrice('rental'), 'ko')}부터(VAT 별도).`,
    eyebrow: 'FOR EVENT AGENCIES',
    title: '행사 기획사·대행사와 함께 운영합니다',
    lead: '고객사 행사에 AI 체험을 넣을 때 — 견적서와 제안 자료는 바로 넘기시고, 현장은 저희가 운영합니다.',
    quote: '견적 바로 보기',
    call: '전화로 상의하기',
  },
  en: {
    metaTitle: 'For event agencies — AI experience booths for your clients',
    metaDescription: 'For agencies adding AI perfume, AI photo booths or AI kiosks to a client event: instant estimate PDFs, proposal materials, and on-site delivery, setup and staffing by NEANDER.',
    eyebrow: 'FOR EVENT AGENCIES',
    title: 'We run AI experiences with event agencies',
    lead: 'Hand your client the estimate and proposal materials right away — we deliver, set up and run the booth on the day.',
    quote: 'See prices now',
    call: 'Call us',
  },
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const c = COPY[locale === 'en' ? 'en' : 'ko'];
  return {
    alternates: localeAlternates('/partners', locale),
    title: c.metaTitle,
    description: c.metaDescription,
    openGraph: { title: c.metaTitle, description: c.metaDescription, images: [ogImageFor('partners', c.title)] },
  };
}

export default async function PartnersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const ko = locale !== 'en';
  const lang = ko ? 'ko' : 'en';
  const c = COPY[lang];
  const p = (n: number) => formatPrice(n, locale);

  const offers = ko
    ? [
        { no: '01', title: '고객사에 바로 넘기는 견적서', body: '온라인 견적에서 구성을 고르면 금액이 바로 나오고, 이메일만 적으면 가견적서 PDF를 받습니다. 받는 곳(수신)에 고객사 이름을 적을 수 있고, 내부 결재용 보고서(한글 파일 · PDF)도 같은 화면에서 받습니다.', link: { href: '/quote', label: '온라인 견적' } },
        { no: '02', title: '제안서에 넣을 자료', body: '체험마다 사진 · 시작가 · 예시 견적 · 운영 사례를 담은 한 장 요약이 있고, 회사소개서와 체험 포트폴리오 PDF도 바로 받을 수 있습니다. 실제 운영 사진은 포트폴리오에서 고를 수 있습니다.', link: { href: '/brief/ai-photo-booth', label: '한 장 요약 예시' } },
        { no: '03', title: '고객사 브랜드에 맞춘 화면', body: `키오스크 화면에 고객사 로고·컬러를 넣는 작업은 ${p(CUSTOM_DEV.kiosk.brand)}(행사 ${CUSTOM_DEV.leadDays.brand}일 전 확정), 결과에 고객사 제품을 연결하고 문구를 바꾸는 작업은 ${p(CUSTOM_DEV.kiosk.content)}(행사 ${CUSTOM_DEV.leadDays.content}일 전 확정)입니다. 포토부스는 행사 전용 테마를 따로 만들 수 있습니다.`, link: { href: '/services/ai-kiosk', label: 'AI 키오스크' } },
        { no: '04', title: '현장은 처음부터 끝까지', body: `장비 운반 · 설치 · 운영 인력 · 철수까지 맡고, 전국으로 출장합니다(제주 및 도서 지역 제외). 키오스크는 같은 행사에 대당 ${p(KIOSK.extraKiosk)}으로 늘리고, 포토부스는 최대 ${PHOTO_BOOTH.maxBooths}대까지 동시에 운영합니다.`, link: { href: '/portfolio', label: '운영 사례' } },
      ]
    : [
        { no: '01', title: 'Estimates you can forward', body: 'Build the setup online, see the price instantly and download an estimate PDF with your client as the recipient.', link: { href: '/quote', label: 'Online estimate' } },
        { no: '02', title: 'Proposal materials', body: 'One-page summaries for each experience (photo, starting price, example estimate, past events) plus our company and portfolio PDFs.', link: { href: '/brief/ai-photo-booth', label: 'Example summary' } },
        { no: '03', title: 'Branded for your client', body: `Client logo and colors on the kiosk screens: ${p(CUSTOM_DEV.kiosk.brand)} (confirm ${CUSTOM_DEV.leadDays.brand} days ahead). Product matching and custom results: ${p(CUSTOM_DEV.kiosk.content)} (${CUSTOM_DEV.leadDays.content} days ahead).`, link: { href: '/services/ai-kiosk', label: 'AI kiosk' } },
        { no: '04', title: 'We run the floor', body: `Delivery, setup, staff and pack-down, anywhere on the Korean mainland. Up to ${PHOTO_BOOTH.maxBooths} photo booths at once.`, link: { href: '/portfolio', label: 'Recent work' } },
      ];

  const steps = ko
    ? [
        ['온라인 견적에서 구성과 금액 확인', '가견적서 PDF를 받아 고객사 제안에 바로 씁니다.'],
        ['고객사 확정 후 상담 요청', '견적 마지막 단계의 「상담 요청」이나 전화로 날짜·장소를 알려 주세요.'],
        ['견적서 · 일정 확정', '준비된 프로그램은 보통 행사 2주 전 확정이면 충분합니다. 브랜드 적용은 위 기한까지 정합니다.'],
        ['현장 운영', '운반 · 설치 · 운영 · 철수까지 저희 운영 인력이 맡습니다.'],
      ]
    : [
        ['Check the setup and price online', 'Download the estimate PDF for your client proposal.'],
        ['Request a consultation once your client confirms', 'Use “Request a consultation” at the last step, or call us.'],
        ['Confirm the quote and schedule', 'Two weeks’ notice is usually enough for ready-made programs.'],
        ['On the day', 'Our staff deliver, set up, run and pack down.'],
      ];

  const products = [
    { key: 'acscent', name: ko ? 'AI 조향사' : 'AI Perfumer', href: '/services/ai-scent-soulmate', from: startingPrice('acscent'), unit: ko ? '1일 최소 금액 · 10ml 32명까지' : 'Minimum for one day · up to 32 guests (10ml)' },
    { key: 'photoBooth', name: ko ? 'AI 포토부스' : 'AI Photo Booth', href: '/services/ai-photo-booth', from: startingPrice('photoBooth'), unit: ko ? '1대 1일' : 'per booth/day' },
    { key: 'rental', name: ko ? 'AI 키오스크' : 'AI Kiosk', href: '/services/ai-kiosk', from: startingPrice('rental'), unit: ko ? '1대 1일' : 'per kiosk/day' },
  ] as const;

  /* 자주 묻는 질문 — 화면에 보이는 글과 구조화 데이터(FAQPage)가 같은 내용 (2026-12-30 검색 · AI 검색 노출).
     이 페이지의 다른 절에 이미 적은 사실만 쓴다. 다건 단가 · 회신 시간 · 화이트라벨 조건은 쓰지 않는다. */
  const faqs = ko
    ? [
        { q: '고객사에 넘길 견적서는 어떻게 받나요?', a: '온라인 견적에서 체험과 행사 조건을 고르면 금액이 바로 나오고, 이메일을 적으면 가견적서 PDF를 받습니다. 받는 곳(수신)에 고객사 이름을 적을 수 있고, 내부 결재용 보고서(한글 파일 · PDF)도 같은 화면에서 받습니다. 모든 금액은 VAT 별도입니다.' },
        { q: '제안서에 넣을 사진과 자료가 있나요?', a: '체험마다 사진 · 시작가 · 예시 견적 · 운영 사례를 담은 한 장 요약(PDF로 저장 가능)이 있고, 회사소개서와 포트폴리오에서 실제 운영 사진을 고를 수 있습니다.' },
        { q: '키오스크 화면에 고객사 로고와 컬러를 넣을 수 있나요?', a: `네. 로고 · 컬러 적용은 ${p(CUSTOM_DEV.kiosk.brand)}(행사 ${CUSTOM_DEV.leadDays.brand}일 전 확정), 결과에 고객사 제품을 연결하고 문구를 바꾸는 작업은 ${p(CUSTOM_DEV.kiosk.content)}(행사 ${CUSTOM_DEV.leadDays.content}일 전 확정)입니다. 포토부스는 행사 전용 테마를 따로 만들 수 있습니다.` },
        { q: '행사 얼마 전까지 확정하면 되나요?', a: `준비된 프로그램은 보통 행사 2주 전 확정이면 충분합니다. 브랜드 적용은 ${CUSTOM_DEV.leadDays.brand}일 전, 콘텐츠 변경은 ${CUSTOM_DEV.leadDays.content}일 전까지 정해 주세요.` },
        { q: '지방 행사나 여러 대 운영도 되나요?', a: `전국으로 출장해 장비 운반 · 설치 · 운영 인력 · 철수까지 맡습니다(제주 및 도서 지역 제외, 서울 밖은 지역별 운송비 추가). 키오스크는 같은 행사에 대당 ${p(KIOSK.extraKiosk)}으로 늘리고, 포토부스는 최대 ${PHOTO_BOOTH.maxBooths}대까지 동시에 운영합니다.` },
      ]
    : [
        { q: 'How do I get an estimate to forward to my client?', a: 'Pick the experience and event conditions in the online estimator to see the price instantly, then enter your email to download an estimate PDF with your client as the recipient. All prices exclude VAT.' },
        { q: 'Do you have photos and materials for proposals?', a: 'Each experience has a one-page summary (photo, starting price, example estimate, past events) you can save as PDF, and our portfolio has real event photos.' },
        { q: 'Can the kiosk screens carry my client’s logo and colors?', a: `Yes. Logo and colors cost ${p(CUSTOM_DEV.kiosk.brand)} (confirm ${CUSTOM_DEV.leadDays.brand} days ahead); product matching and custom results cost ${p(CUSTOM_DEV.kiosk.content)} (${CUSTOM_DEV.leadDays.content} days ahead).` },
        { q: 'How far ahead do we need to confirm?', a: 'Two weeks’ notice is usually enough for ready-made programs; branding needs the lead times above.' },
        { q: 'Do you travel, and can you run several units?', a: `We deliver, set up, staff and pack down anywhere on the Korean mainland (no Jeju or islands; regional transport fees apply outside Seoul). Up to ${PHOTO_BOOTH.maxBooths} photo booths at once; extra kiosks are ${p(KIOSK.extraKiosk)} each.` },
      ];

  const url = `${SITE_URL}${localePath('/partners', locale)}`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: ko ? '행사 기획사·대행사용 AI 체험 부스 운영' : 'AI experience booths for event agencies',
      serviceType: ko ? 'AI 체험 부스 대여 · 현장 운영' : 'AI experience booth rental and on-site operation',
      description: c.metaDescription,
      url,
      audience: { '@type': 'BusinessAudience', audienceType: ko ? '행사 기획사 · 이벤트 대행사' : 'Event agencies' },
      provider: { '@type': 'Organization', name: ko ? '네안데르' : 'NEANDER', url: SITE_URL },
      areaServed: { '@type': 'Country', name: ko ? '대한민국' : 'South Korea' },
      offers: products.map((item) => ({
        '@type': 'Offer',
        name: item.name,
        url: `${SITE_URL}${localePath(item.href, locale)}`,
        priceCurrency: 'KRW',
        priceSpecification: { '@type': 'PriceSpecification', minPrice: item.from, priceCurrency: 'KRW', valueAddedTaxIncluded: false },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: ko ? '네안데르' : 'NEANDER', item: `${SITE_URL}${localePath('/', locale)}` },
        { '@type': 'ListItem', position: 2, name: ko ? '기획사·대행사 안내' : 'For event agencies', item: url },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ];

  const portfolio = await fetchPublishedPortfolio();
  const cases = portfolio.filter((item) => item.category === 'offline' && item.thumbnail).slice(0, 6);

  return (
    <div className="bg-ink">
      <JsonLd data={jsonLd} />
      <section className="under-header relative isolate overflow-hidden" aria-labelledby="partners-title">
        <div className="absolute inset-0 -z-10">
          <Image src="/images/portfolio/archive/pyeongtaek-ai-festa-2026-01.webp" alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/60 to-ink" />
        </div>
        <div className="wrap pb-16 pt-32 lg:pb-24 lg:pt-44">
          <p className="t-label rise text-accent">{c.eyebrow}</p>
          <Title as="h1" id="partners-title" en={['FOR EVENT', 'AGENCIES.']} ko={ko ? c.title : undefined} immediate delay={80} className="mt-5" koClassName="text-paper/85" />
          <p className="rise mt-6 max-w-2xl text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed text-paper/75 [word-break:keep-all]" style={{ '--i': 4 } as React.CSSProperties}>{ko ? c.lead : c.lead}</p>
          <div className="rise mt-8 flex flex-wrap gap-3" data-cta-area="partners_hero" style={{ '--i': 5 } as React.CSSProperties}>
            <Btn href="/quote" variant="fill" arrow>{c.quote}</Btn>
            <Btn href={`tel:${CONTACT.mobile.replace(/[^0-9+]/g, '')}`} external>{c.call}</Btn>
            <ShareButton area="partners" lang={lang} title={c.title} />
          </div>
        </div>
      </section>

      <section className="wrap section-y">
        <SectionHead no="01" label="WHAT YOU GET" en={['WHAT WE', 'HAND OVER.']} ko={ko ? '기획사에 드리는 것' : undefined} />
        <ol className="mt-14 grid gap-px overflow-hidden border border-paper/12 bg-paper/12 md:grid-cols-2">
          {offers.map((o, i) => (
            <Reveal key={o.no} as="li" delay={i * 60} className="flex flex-col bg-ink p-8 lg:p-10">
              <p className="font-display text-sm font-bold text-accent">{o.no}</p>
              <h2 className="mt-4 text-[1.45rem] font-bold leading-snug tracking-[-0.03em] text-paper [word-break:keep-all]">{o.title}</h2>
              <p className="mt-3 flex-1 text-[0.98rem] leading-relaxed text-paper/65 [word-break:keep-all]">{o.body}</p>
              <Link href={o.link.href} className="mt-6 text-sm font-semibold text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-paper">{o.link.label} →</Link>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="wrap section-y border-t border-paper/10">
        <SectionHead no="02" label="PRICES" en={['STARTING', 'PRICES.']} ko={ko ? '시작가 (VAT 별도)' : undefined}
          aside={ko ? '모든 금액은 온라인 견적과 같은 계산 기준입니다. 인원·기간·지역을 넣으면 바로 다시 계산됩니다.' : 'Same rules as the online estimator — enter guests, days and region to recalculate.'} />
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {products.map((item) => (
            <li key={item.key}>
              <Link href={item.href} className="group block border border-paper/15 p-7 transition-colors hover:border-paper/40">
                <p className="text-sm font-semibold text-paper/60">{item.name}</p>
                <p className="mt-3 font-display text-[2rem] font-extrabold tracking-[-0.02em] text-paper">{p(item.from)}<span className="ml-1 text-base font-semibold text-paper/60">{ko ? '부터' : '+'}</span></p>
                <p className="mt-1 text-sm text-paper/50">{item.unit}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="wrap section-y border-t border-paper/10">
        <SectionHead no="03" label="HOW IT WORKS" en={['FROM PROPOSAL', 'TO EVENT DAY.']} ko={ko ? '진행 순서' : undefined} />
        <ol className="mt-12 grid gap-8 md:grid-cols-4">
          {steps.map(([title, body], i) => (
            <Reveal key={title} as="li" delay={i * 60}>
              <p className="font-display text-sm font-bold text-accent">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-3 text-lg font-bold leading-snug text-paper [word-break:keep-all]">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-paper/60 [word-break:keep-all]">{body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {cases.length > 0 && (
        <section className="wrap section-y border-t border-paper/10">
          <SectionHead no="04" label="RECENT WORK" en={['RECENT', 'EVENTS.']} ko={ko ? '최근 운영 사례' : undefined}
            aside={<Link href="/portfolio" className="underline underline-offset-4">{ko ? '전체 포트폴리오 보기 →' : 'All work →'}</Link>} />
          <ul className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3">
            {cases.map((item) => (
              <li key={item.slug}>
                <Link href={`/portfolio/${item.slug}`} className="group block">
                  <div className="relative aspect-[4/3] overflow-hidden bg-paper/5">
                    <Image src={item.thumbnail} alt="" fill sizes="(max-width: 768px) 50vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                  </div>
                  <p className="mt-3 text-sm font-semibold leading-snug text-paper [word-break:keep-all]">{ko ? item.title_ko : item.title_en || item.title_ko}</p>
                  <p className="mt-1 text-xs text-paper/50">{[item.year, ko ? item.client_ko ?? item.client : item.client_en ?? item.client].filter(Boolean).join(' · ')}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="wrap section-y border-t border-paper/10">
        <SectionHead no={cases.length > 0 ? '05' : '04'} label="FAQ" en={['QUESTIONS', 'WE GET.']} ko={ko ? '기획사가 자주 묻는 질문' : undefined} />
        <dl className="mt-12 divide-y divide-paper/10 border-y border-paper/10">
          {faqs.map((f) => (
            <div key={f.q} className="grid gap-3 py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10">
              <dt className="text-lg font-bold leading-snug text-paper [word-break:keep-all]">{f.q}</dt>
              <dd className="text-[0.98rem] leading-relaxed text-paper/65 [word-break:keep-all]">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="wrap section-y border-t border-paper/10">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="t-label text-paper/50">CONTACT</p>
            <p className="mt-4 text-[clamp(1.4rem,2.6vw,2.2rem)] font-bold leading-snug tracking-[-0.03em] text-paper [word-break:keep-all]">
              {ko ? '고객사 행사 일정이 잡히면 먼저 전화 주세요.' : 'Call us as soon as your client’s date is set.'}
            </p>
            <p className="mt-3 text-paper/60">{phonesText(lang)} · {CONTACT.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn href="/quote" variant="fill" arrow>{c.quote}</Btn>
            <Btn href="/contact">{ko ? '문의 남기기' : 'Send a message'}</Btn>
          </div>
        </div>
      </section>
    </div>
  );
}
