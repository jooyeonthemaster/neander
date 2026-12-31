import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/constants';
import { localePath } from '@/lib/seo';
import { getAllSlugs } from '@/data/experiences';
import { fetchPublishedPortfolio } from '@/lib/firebase/rest';
import { INSIGHTS } from '@/data/insights';

// 검색엔진에 알릴 공개 페이지. 숨은 페이지(formula-lab, demo)와 아직 기사가 없는 press는 뺀다.
// lastModified: 내용을 크게 바꾼 날 — 검색엔진이 다시 읽어 가도록 적는다 (2026-12-30 기획사 안내 · 견적 장바구니)
const STATIC_PATHS: { path: string; priority: number; lastModified?: string }[] = [
  { path: '/', priority: 1 },
  { path: '/services', priority: 0.9, lastModified: '2026-12-30' },
  // 2026-11 개편에서 추가한 상품 상세 (AI 향수 상세는 /services/ai-scent-soulmate 로 아래 목록에 있다)
  { path: '/services/ai-photo-booth', priority: 0.8 },
  { path: '/services/ai-kiosk', priority: 0.8 },
  // 기기 단독 페이지 (2026-12-08 사용자: 문의가 많다)
  { path: '/services/ai-saju-robot', priority: 0.8 },
  { path: '/development', priority: 0.9 },
  { path: '/quote', priority: 0.9, lastModified: '2026-12-30' },
  { path: '/portfolio', priority: 0.9 },
  { path: '/about', priority: 0.7 },
  { path: '/contact', priority: 0.8 },
  { path: '/experience', priority: 0.6 },
  { path: '/faq', priority: 0.5 },
  { path: '/partners', priority: 0.7, lastModified: '2026-12-30' },
  { path: '/insights', priority: 0.7 },
  { path: '/privacy', priority: 0.2 },
];

function entry(path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap[number] {
  return {
    url: `${SITE_URL}${localePath(path, routing.defaultLocale)}`,
    lastModified: lastModified ? new Date(lastModified) : undefined,
    priority,
    alternates: {
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `${SITE_URL}${localePath(path, l)}`]),
      ),
    },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const portfolio = await fetchPublishedPortfolio();
  return [
    ...STATIC_PATHS.map(({ path, priority, lastModified }) => entry(path, priority, lastModified)),
    ...getAllSlugs().map((slug) => entry(`/services/${slug}`, 0.6)),
    ...INSIGHTS.map((item) => entry(`/insights/${item.slug}`, item.kind === 'landing' ? 0.8 : 0.7, item.date)),
    ...portfolio.map((item) => entry(`/portfolio/${item.slug}`, 0.6, item.updated_at || undefined)),
  ];
}
