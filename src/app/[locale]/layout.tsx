import { Fragment } from 'react';
import type { Metadata } from 'next';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';
import { COMPANY_NAME_EN, COMPANY_NAME_KO, CONTACT, SEARCH_VERIFICATION, SITE_URL, SOCIAL_LINKS } from '@/lib/constants';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import SmoothScrollProvider from '@/components/layout/SmoothScrollProvider';
import CustomCursor from '@/components/layout/CustomCursor';
import AnalyticsTracker from '@/components/analytics/AnalyticsTracker';
import NaverWcs from '@/components/analytics/NaverWcs';
import KoreanPageSuggestion from '@/components/layout/KoreanPageSuggestion';
import MobileContactBar from '@/components/layout/MobileContactBar';

/* ─────────────────────────────────────────────────────────
   Locale Layout
   Server component that wraps every locale-specific page.
   Provides i18n context, font variables, smooth scroll, and
   persistent layout shell (Header, Footer, Cursor).
   ───────────────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  const googleVerification = SEARCH_VERIFICATION.google || process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  const naverVerification = SEARCH_VERIFICATION.naver || process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION;

  return {
    // 상대 경로 og:image 등을 운영 도메인 기준 절대 URL로 만든다
    metadataBase: new URL(SITE_URL),
    title: {
      default: t('title'),
      template: `%s | NEANDERco.`,
    },
    description: t('description'),
    keywords: t('keywords'),
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      siteName: t('ogSiteName'),
      locale: locale === 'ko' ? 'ko_KR' : 'en_US',
      type: 'website',
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
    },
    robots: {
      index: true,
      follow: true,
    },
    // 서치어드바이저·서치 콘솔에서 받은 HTML 태그 인증값 (src/lib/constants.ts, 없으면 Vercel 환경변수)
    verification: {
      google: googleVerification || undefined,
      other: naverVerification ? { 'naver-site-verification': naverVerification } : undefined,
    },
  };
}

// 검색엔진용 회사 정보 (schema.org Organization)
function organizationJsonLd(locale: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: locale === 'en' ? 'NEANDER' : '네안데르',
    legalName: locale === 'en' ? COMPANY_NAME_EN : COMPANY_NAME_KO,
    alternateName: ['NEANDER', 'NEANDERco.', '네안데르'],
    url: SITE_URL,
    logo: `${SITE_URL}/icon.png`,
    email: CONTACT.email,
    telephone: CONTACT.phoneInternational,
    foundingDate: '2023',
    address: {
      '@type': 'PostalAddress',
      streetAddress: locale === 'en' ? '1F, 10-6, Dongmak-ro 36-gil' : '독막로36길 10-6 1층',
      addressLocality: locale === 'en' ? 'Mapo-gu, Seoul' : '서울특별시 마포구',
      addressCountry: 'KR',
    },
    sameAs: Object.values(SOCIAL_LINKS).filter(Boolean),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className=""
      // CSS 의 scroll-behavior: smooth 가 페이지 이동 때 '맨 위로'까지 미끄러지게 하지 않도록 Next 에 알린다
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body className="theme-dark min-h-screen overflow-x-hidden bg-ink font-body text-paper antialiased">
        <script
          type="application/ld+json"
          // JSON.stringify 결과의 '<'를 이스케이프해 스크립트 태그가 닫히지 않게 한다
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd(locale)).replace(/</g, '\\u003c'),
          }}
        />
        {/* 스크롤 등장 효과는 스크립트가 켜 준다 — 스크립트가 꺼진 브라우저에서는 처음부터 다 보이게 */}
        <noscript>
          <style>{'[data-reveal],[data-reveal]>.rd-clip,[data-lines] [data-line]{opacity:1!important;transform:none!important;clip-path:none!important}'}</style>
        </noscript>
        <NextIntlClientProvider messages={messages}>
          <SmoothScrollProvider>
            <CustomCursor />
            <Header />
            {/* 페이지 이동 시 Next가 새 페이지 첫 요소로 스크롤하는데, 헤더 여백(pt)만큼 내려가 멈추지 않도록
                같은 크기의 scroll-margin을 준다 */}
            <main
              id="main-content"
              className="pt-16 lg:pt-20 [&>*:first-child]:scroll-mt-16 lg:[&>*:first-child]:scroll-mt-20"
            >
              {/* key 있는 Fragment 로 한 겹 감싼다 — 페이지 내용이 늦게 도착하면 React 가 <main> 을 두 번 맞추다
                  가끔 하이드레이션 오류(#418)를 낸다. Fragment 에서 기다리면 생기지 않는다 (2026-12-31) */}
              <Fragment key="page">{children}</Fragment>
            </main>
            <Footer />
            <AnalyticsTracker />
            <NaverWcs />
            <MobileContactBar />
            {locale === 'en' && <KoreanPageSuggestion />}
          </SmoothScrollProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
