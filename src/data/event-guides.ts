/* ─────────────────────────────────────────────────────────
   행사별 안내 — 인사이트의 서비스 안내 페이지(kind: 'landing')를
   체험서비스 소개(/services)와 서비스 상세에서 보여 주기 위한 묶음.
   주소는 검색엔진에 제출한 /insights/<slug> 그대로 둔다 (2026-11-21 사용자 결정: 슬러그 유지).
   ───────────────────────────────────────────────────────── */

import { serviceForExperience } from '@/lib/quote/engine';

export interface GuideGroup {
  id: string;
  title: { ko: string; en: string };
  slugs: string[];
}

export const GUIDE_GROUPS: GuideGroup[] = [
  {
    id: 'perfume',
    title: { ko: 'AI 조향사', en: 'AI perfume' },
    slugs: ['event-ai-perfume-experience', 'event-perfume-gift', 'brand-scent-kiosk'],
  },
  {
    id: 'booth-kiosk',
    title: { ko: '포토부스 · 키오스크', en: 'Photo booths & kiosks' },
    slugs: ['ai-photo-booth-rental', 'ai-fortune-kiosk-rental', 'ai-personal-color-booth'],
  },
  {
    id: 'by-event',
    title: { ko: '행사 종류별', en: 'By event type' },
    // 2026-12-30: 봄 시즌 안내를 행사 달 순서로 앞에 (졸업식 1~2월 → OT 2~3월 → 진로체험 3~4월 → 과학의 날 4월 → 대학 축제 · 어린이날 5월)
    //   — 시즌 글은 행사 6~8주 전에 노출돼야 한다
    slugs: [
      'graduation-ai-photo-booth', 'campus-orientation-ai-booth', 'career-experience-ai-booth', 'science-day-ai-experience-booth',
      'university-festival-ai-booth', 'childrens-day-family-ai-experience', 'festival-experience-booth', 'school-library-ai-experience', 'corporate-year-end-event-ai-booth',
    ],
  },
  {
    // 질문형 안내 (2026-11-27) — 예산에서 출발하거나 두 상품을 견주는 방문자용
    id: 'choose',
    title: { ko: '예산 · 고르기', en: 'Budget & choosing' },
    slugs: ['event-ai-experience-by-budget', 'ai-photo-booth-vs-kiosk'],
  },
];

/** 서비스 상세 아래에 붙일 안내 3개 — 체험이 속한 견적 서비스와 묶음으로 고른다
 *  2026-12-30: 연말 안내(시즌이 끝남) 자리를 봄 시즌 안내로 바꿨다. 11월이 되면 연말 안내를 다시 넣는다 */
export function guidesForExperience(slug: string, pillar: string): string[] {
  const service = serviceForExperience(slug, pillar);
  if (service === 'acscent') return ['event-ai-perfume-experience', 'event-perfume-gift', 'brand-scent-kiosk'];
  if (slug === 'ai-graduation-booth') return ['graduation-ai-photo-booth', 'ai-photo-booth-rental', 'campus-orientation-ai-booth'];
  if (slug === 'ai-future-career') return ['career-experience-ai-booth', 'school-library-ai-experience', 'science-day-ai-experience-booth'];
  if (slug === 'ai-personal-color-photobooth') return ['ai-personal-color-booth', 'ai-photo-booth-rental', 'campus-orientation-ai-booth'];
  if (service === 'photoBooth') return ['ai-photo-booth-rental', 'university-festival-ai-booth', 'campus-orientation-ai-booth'];
  if (slug === 'ai-personal-color') return ['ai-personal-color-booth', 'campus-orientation-ai-booth', 'school-library-ai-experience'];
  if (pillar === 'ai-fortune') return ['ai-fortune-kiosk-rental', 'university-festival-ai-booth', 'festival-experience-booth'];
  return ['school-library-ai-experience', 'childrens-day-family-ai-experience', 'festival-experience-booth'];
}

/** 제목 「 — 」 앞을 큰 제목, 뒤를 부제로 */
export function splitGuideTitle(title: string): [string, string | null] {
  const i = title.indexOf(' — ');
  return i < 0 ? [title, null] : [title.slice(0, i), title.slice(i + 3)];
}
