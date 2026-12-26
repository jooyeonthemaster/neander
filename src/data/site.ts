/* ─────────────────────────────────────────────────────────
   2026-11 디자인 개편에서 여러 화면이 함께 쓰는 값.
   순서 · 강조는 2026-09-20 ~ 11-20 국내 방문 476회 기록을 따른다
   (scratch 분석: 서비스 상세 관심 1위 AI 향수, 문의·견적 고객의 68%가 체험 서비스 목록을 봄 등).
   ───────────────────────────────────────────────────────── */
import type { Lang } from '@/lib/quote/catalog';
import { formatPrice } from '@/lib/quote/format';
import { startingPrice } from '@/lib/quote/engine';

export type CoreServiceKey = 'acscent' | 'photoBooth' | 'rental';

export interface CoreService {
  key: CoreServiceKey;
  no: string;
  /** 영어 큰 제목 (줄 단위) */
  en: string[];
  href: string;
  /** 실제 운영 사진 + 어느 행사인지 */
  image: string;
  /** 세로로 좁게 잘릴 때 보일 위치 (CSS object-position). 없으면 가운데 */
  focus?: string;
  caption: Record<Lang, string>;
  /** 방문객이 들고 가는 것 */
  takeHome: Record<Lang, string[]>;
  /** 한 줄 소개 */
  line: Record<Lang, string>;
}

/** 주력 3종 — AI 향수가 먼저 (관심도·문의 1위, 2026-11-20 사용자 결정) */
export const CORE_SERVICES: CoreService[] = [
  {
    key: 'acscent',
    no: '01',
    en: ['AI', 'PERFUMER'],
    href: '/services/ai-scent-soulmate',
    image: '/images/site/perfume-pyeongtaek.webp',
    caption: { ko: '운영 사례 · 평택 AI 페스타 2026', en: 'Pyeongtaek AI Festa 2026' },
    takeHome: { ko: ['10ml · 50ml 향수', '결과 카드'], en: ['10ml · 50ml perfume', 'Result card'] },
    line: {
      ko: 'AI가 어울리는 향을 추천하고, 조향사가 현장에서 향수로 만들어 드립니다.',
      en: 'AI recommends a scent; a perfumer blends it on site.',
    },
  },
  {
    key: 'photoBooth',
    no: '02',
    en: ['AI PHOTO', 'BOOTH'],
    href: '/services/ai-photo-booth',
    image: '/images/portfolio/archive/nh-securities-the-stars-100-2026-07.webp',
    focus: '82% 50%',
    caption: { ko: '운영 사례 · NH투자증권 THE STARS 100', en: 'NH Investment & Securities THE STARS 100' },
    takeHome: { ko: ['4×6 인화', 'QR 저장'], en: ['4×6 print', 'QR download'] },
    line: {
      ko: '찍은 사진을 AI가 행사 테마 속 모습으로 바꾸고 그 자리에서 인화합니다.',
      en: 'AI restyles each photo into your event theme and prints it on the spot.',
    },
  },
  {
    key: 'rental',
    no: '03',
    en: ['AI', 'KIOSK'],
    href: '/services/ai-kiosk',
    image: '/images/portfolio/archive/nh-securities-the-stars-100-2026-04.webp',
    focus: '28% 50%',
    caption: { ko: '운영 사례 · NH투자증권 THE STARS 100', en: 'NH Investment & Securities THE STARS 100' },
    takeHome: { ko: ['결과지', 'QR'], en: ['Printed result', 'QR'] },
    line: {
      ko: '퍼스널 컬러 · 손금 · 미래직업 같은 AI 체험을 키오스크로 운영합니다.',
      en: 'Personal color, palm reading and career tests, run on a kiosk.',
    },
  },
];

export function coreService(key: CoreServiceKey): CoreService {
  return CORE_SERVICES.find((s) => s.key === key) as CoreService;
}

/** 「99만원부터」 / 「from ₩990,000」 */
export function priceFrom(key: CoreServiceKey, lang: Lang): string {
  const price = formatPrice(startingPrice(key), lang);
  return lang === 'ko' ? `${price}부터` : `from ${price}`;
}

/** 홈 운영 사례에 먼저 올릴 순서 — 최근 사례 4건 + 기업·기관 방문자가 많이 본 사례 2건 (2026-12-26 사용자: 최근 포트폴리오로 최신화) */
export const HOME_WORK_PRIORITY = [
  'jimff-winter-jimfflex-booth-2026',
  'nh-securities-the-stars-100-2026',
  'korea-housing-welfare-festa-2026',
  'gwanggyo-1999-ai-personal-color-2026',
  'pyeongtaek-ai-festa-2026',
  'kwave-dance-festival-2026',
];

/** 홈 카드에서만 대표 사진 대신 쓰는 사진 — 대표 사진의 간판이 카드 글자에 가려지는 사례 */
export const HOME_WORK_IMAGE: Record<string, string> = {
  'jimff-winter-jimfflex-booth-2026': '/images/portfolio/archive/jimff-winter-jimfflex-booth-2026-02.webp',
};

/** 흐르는 띠에 쓰는 운영 행사 이름 (모두 포트폴리오에 있는 실제 운영 행사) */
export const TRACK_RECORD: Record<Lang, string[]> = {
  ko: ['제천 겨울왕국 페스티벌', 'NH투자증권 THE STARS 100', '대한민국 주거복지 FESTA', '제물포 팝업 캠퍼스', '제천국제음악영화제', '평택 AI 페스타', 'K-WAVE DANCE FESTIVAL', '소원성취페스타', '안산사이언스밸리 과학축제', '은평 AI 페스티벌', '서울국제작가축제', '코리아그랜드세일'],
  en: ['JECHEON WINTER FESTIVAL', 'NH THE STARS 100', 'KOREA HOUSING WELFARE FESTA', 'JEMULPO POP-UP CAMPUS', 'JIMFF', 'PYEONGTAEK AI FESTA', 'K-WAVE DANCE FESTIVAL', 'SOWON FESTA', 'ANSAN SCIENCE FESTIVAL', 'EUNPYEONG AI FESTIVAL', 'SEOUL WRITERS’ FESTIVAL', 'KOREA GRAND SALE'],
};

/** 실적 숫자 — 홈 「WHO WE ARE」와 상품 가격표 · 견적 「가격 한눈에」 아래 실적 띠가 같이 쓴다 (2026-12-09 사용자: 가격 옆에 실적).
 *  모두 공개된 근거가 있는 값이다 (190+: 기존 홈 문구, 316팀: 안산 과학축제 2026 포트폴리오, 250명+: 한스경제 2026-09-08 보도). */
export const TRACK_STATS: Record<Lang, { n: number; suffix: string; label: string; note: string }[]> = {
  ko: [
    { n: 190, suffix: '+', label: '운영한 행사', note: '' },
    { n: 316, suffix: '', label: '팀이 이틀 동안 완성', note: '안산사이언스밸리 과학축제 2026 · AI 포토부스' },
    { n: 250, suffix: '+', label: '명이 참여, 조기 마감', note: '평택 AI 페스타 2026 · AI 조향 (한스경제 보도)' },
  ],
  en: [
    { n: 190, suffix: '+', label: 'events delivered', note: '' },
    { n: 316, suffix: '', label: 'groups in two days', note: 'Ansan Science Festival 2026 · AI photo booth' },
    { n: 250, suffix: '+', label: 'guests, closed early', note: 'Pyeongtaek AI Festa 2026 · AI perfume (press report)' },
  ],
};

/** 네이버 지도 — AC'SCENT ID */
export const STORE_MAP_URL =
  'https://map.naver.com/p/entry/place/1274492663?placePath=%252Fhome%253Fentry%253Dplt&searchType=place&lng=126.9267345&lat=37.5549328';
