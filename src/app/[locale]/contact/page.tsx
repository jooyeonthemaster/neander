import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ContactTabs } from '@/components/contact/ContactTabs';
import { getExperienceBySlug } from '@/data/experiences';
import { DEFAULT_OG_IMAGE, localeAlternates } from '@/lib/seo';
import { redirect } from '@/i18n/navigation';
import { QUOTE_HREF, getServiceContactHref } from '@/lib/constants';
import { readEventDemo } from '@/lib/event-demo';
import { PageHero } from '@/components/site/PageHero';
import { Link } from '@/i18n/navigation';

interface Props {
  params: Promise<{ locale: string }>;
  /** 견적은 별도 페이지로, 개발 상담은 전용 문의 화면으로 연결한다. */
  searchParams: Promise<{ type?: string; service?: string; demo?: string; pack?: string; with?: string }>;
}

const DEVELOPMENT_CONTACT = {
  ko: {
    title: '개발·AX 상담',
    subtitle: '어떤 서비스를 만들고 싶으신가요?',
    description: '웹사이트와 플랫폼 구축부터 AI 도입·업무 자동화까지. 목표와 필요한 기능, 일정 등 생각하고 계신 내용을 편하게 남겨주세요.',
  },
  en: {
    title: 'Development & AX consultation',
    subtitle: 'What would you like to build?',
    description: 'From websites and platforms to AI integration and workflow automation. Tell us about your goals, the features you need, and your timeline.',
  },
} as const;

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { type } = await searchParams;
  const t = await getTranslations({ locale, namespace: 'contact' });
  const developmentCopy = type === 'development' ? DEVELOPMENT_CONTACT[locale === 'en' ? 'en' : 'ko'] : undefined;
  const title = developmentCopy?.title ?? t('title');
  const description = developmentCopy?.description ?? t('description');

  return {
    alternates: localeAlternates('/contact', locale),
    title,
    description,
    openGraph: {
      title,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
  };
}

export default async function ContactPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const query = await searchParams;
  const { type, service } = query;
  const developmentInquiry = type === 'development';
  const initialService = !developmentInquiry && typeof service === 'string' && getExperienceBySlug(service) ? service : undefined;
  // 예전 견적 탭 주소는 온라인 견적 페이지로 넘긴다
  if (type === 'quote') {
    redirect({ href: initialService ? getServiceContactHref(initialService) : QUOTE_HREF, locale });
  }
  setRequestLocale(locale);
  // 행사 데모에서 넘어온 문의는 고른 행사와 패키지를 미리 채워 둔다
  const eventDemo = developmentInquiry ? undefined : readEventDemo(query, locale);
  const t = await getTranslations({ locale, namespace: 'contact' });
  const developmentCopy = developmentInquiry ? DEVELOPMENT_CONTACT[locale === 'en' ? 'en' : 'ko'] : undefined;

  return (
    <main>
      {/* Hero banner */}
      <PageHero
        id="contact-hero-title"
        label="CONTACT"
        en={["LET'S TALK."]}
        ko={`${developmentCopy?.title ?? t('title')} — ${developmentCopy?.subtitle ?? t('subtitle')}`}
        lead={developmentCopy?.description ?? t('description')}
        size="h1"
      />

      {/* 간단 문의 / 견적 계산 */}
      <section className="bg-ink pb-[clamp(4rem,9vw,8rem)] pt-4" aria-labelledby="contact-form-title">
        <div className="wrap">
          <h2 id="contact-form-title" className="sr-only">
            {developmentCopy?.title ?? t('title')}
          </h2>
          <ContactTabs
            key={developmentInquiry ? 'development' : eventDemo?.message ?? 'general'}
            initialTab="inquiry"
            initialService={initialService}
            developmentInquiry={developmentInquiry}
            eventDemo={eventDemo}
          />
          {/* 기획사·대행사 안내로 가는 길 (2026-12-30 — 새 페이지가 검색 · AI 검색에 걸리도록 내부 링크) */}
          {!developmentInquiry && (
            <p className="mt-10 text-sm text-paper/60 [word-break:keep-all]">
              {locale === 'en' ? 'Planning for a client as an event agency? ' : '고객사 행사를 준비하는 기획사·대행사이신가요? '}
              <Link href="/partners" className="font-semibold text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-paper">
                {locale === 'en' ? 'Estimates and proposal materials for agencies →' : '고객사 제안용 견적서 · 자료 안내 →'}
              </Link>
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
