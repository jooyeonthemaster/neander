import type { InsightBlock, InsightImage } from './insights';
import { COMMON, KIOSK, PERFUME, PERFUME_TOP_TIER, PHOTO_BOOTH, SERVICE_TEXT, perfumeTierFor, perfumeTierLabel } from '@/lib/quote/catalog';

/* ─────────────────────────────────────────────────────────
   안내 글의 그림 블록 공용 재료 (2026-12-01)
   사용자: 「글 중심이라 보기 불편 — 이미지로 시각적으로」 · 「사진류는 서로 통일성이 있어야」
   · 주력 3종 카드는 한 벌(같은 장소 · 같은 빛)로 맞춘 연출 이미지 두 벌을 쓴다.
       festival — 밤 야외 축제 (사주 포토부스 · 손금 키오스크 · 조향 테이블)
       party    — 실내 송년회장 (관상 포토부스 · 커플 케미 키오스크 · 조향 테이블)
     실제 흰 포토부스 · 키오스크 설계도 · 실제 조향 부스 사진을 바탕으로 Seedream 5.5 로 만들었다
     (output/fortune-guide-2026-12-01/gen.py). 화면에 「연출」 표시는 하지 않는다(2026-11-21 사용자 결정).
   · 실제 행사 사진은 공개 포트폴리오 것만 쓴다.
   · 금액은 모두 견적 가격표(catalog.ts)에서 읽는다.
   ───────────────────────────────────────────────────────── */

type Lang = 'ko' | 'en';
type Core = 'photoBooth' | 'rental' | 'acscent';
export type Mood = 'festival' | 'party';

const man = (n: number) => `${(n / 10_000).toLocaleString('ko-KR')}만원`;
const krw = (n: number) => `KRW ${n.toLocaleString('en-US')}`;
const ST = '/images/insights/staged-';

const SET: Record<Mood, Record<Core, { src: string; ko: string; en: string }>> = {
  festival: {
    photoBooth: { src: `${ST}fortune-saju-booth.webp`, ko: '야외 축제의 AI 포토부스 — 화면 속 길잡이가 체험을 안내합니다', en: 'AI photo booth at an outdoor festival — an on-screen guide leads the way' },
    rental: { src: `${ST}fortune-palm-kiosk.webp`, ko: '야외 축제의 AI 키오스크 — 손바닥을 비추면 결과지가 나옵니다', en: 'AI kiosk at an outdoor festival — show your palm for a printed result' },
    acscent: { src: `${ST}set-perfume-festival.webp`, ko: '야외 축제의 AI 조향 테이블 — 추천 받은 향을 직접 섞습니다', en: 'AI perfume table at an outdoor festival — blending the recommended scent' },
  },
  party: {
    photoBooth: { src: `${ST}fortune-face-booth.webp`, ko: '송년회장의 AI 포토부스', en: 'AI photo booth at a year-end party' },
    rental: { src: `${ST}fortune-couple-kiosk.webp`, ko: '송년회장의 AI 키오스크 — 두 사람이 함께 결과지를 받습니다', en: 'AI kiosk at a year-end party — two guests share one printed result' },
    acscent: { src: `${ST}set-perfume-party.webp`, ko: '송년회장의 AI 조향 테이블', en: 'AI perfume table at a year-end party' },
  },
};

export function setImage(mood: Mood, key: Core, lang: Lang): InsightImage {
  const p = SET[mood][key];
  return { src: p.src, alt: p[lang], staged: true };
}

const CARD: Record<Core, { href: string; label: (lang: Lang) => string; text: Record<Lang, string>; takeHome: Record<Lang, string> }> = {
  photoBooth: {
    href: '/services/ai-photo-booth',
    label: (lang) => (lang === 'ko' ? `1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터` : `from ${krw(PHOTO_BOOTH.firstBooth)} per day`),
    text: { ko: '사진을 찍으면 AI가 행사 테마 속 모습으로 새로 그려 그 자리에서 인화합니다.', en: 'AI redraws each photo into your event theme and prints it on the spot.' },
    takeHome: { ko: '4×6 인화 사진 · QR', en: '4×6 print · QR' },
  },
  rental: {
    href: '/services/ai-kiosk',
    label: (lang) => (lang === 'ko' ? `1대 1일 ${man(KIOSK.firstKiosk)}부터` : `from ${krw(KIOSK.firstKiosk)} per day`),
    text: { ko: '얼굴·손바닥을 비추거나 질문에 답하면 AI가 분석해 결과를 출력합니다.', en: 'Guests show a face or palm, or answer questions, and get an AI result.' },
    takeHome: { ko: '영수증형 결과지 · QR', en: 'Receipt-style printout · QR' },
  },
  acscent: {
    href: '/services/ai-scent-soulmate',
    label: (lang) => (lang === 'ko' ? `${man(PERFUME.minimumCharge)}부터` : `from ${krw(PERFUME.minimumCharge)}`),
    text: { ko: 'AI가 추천한 향으로 조향사와 함께 나만의 향수를 만듭니다.', en: 'Guests blend their own perfume from an AI recommendation with a perfumer.' },
    takeHome: { ko: '내 향수 10ml · 50ml', en: 'Own perfume, 10 ml or 50 ml' },
  },
};

/** 주력 체험 카드 한 벌 — 같은 분위기의 사진 · 시작가 · 한 줄 설명 · 받아 가는 것 */
export function coreCards(lang: Lang, mood: Mood, keys: Core[] = ['photoBooth', 'rental', 'acscent']): InsightBlock {
  return {
    type: 'programs',
    items: keys.map((k) => ({
      href: CARD[k].href,
      name: SERVICE_TEXT[k].name[lang],
      device: CARD[k].label(lang),
      text: CARD[k].text[lang],
      takeHome: CARD[k].takeHome[lang],
      image: setImage(mood, k, lang),
    })),
  };
}

/** 주력 체험 가격 카드 — 1대 1일(조향사는 최소 금액)과 포함 · 추가 내역 */
export function corePrices(lang: Lang, keys: Core[], example?: { title: string; text: string }): InsightBlock {
  const ko = lang === 'ko';
  const m = ko ? man : krw;
  const items = keys.map((k) => {
    if (k === 'photoBooth') return {
      name: SERVICE_TEXT.photoBooth.name[lang], price: m(PHOTO_BOOTH.firstBooth), unit: ko ? '1대 · 1일' : 'per booth per day',
      includes: ko
        ? [`AI 스타일 ${PHOTO_BOOTH.includedStyles}종`, `인화 ${PHOTO_BOOTH.printsPerRoll}장`, 'QR 저장', '운송·설치', `추가 1대 ${man(PHOTO_BOOTH.extraBooth)}`, `추가 1일 ${man(PHOTO_BOOTH.extraDayPerBooth)}`, `최대 ${PHOTO_BOOTH.maxBooths}대`]
        : [`${PHOTO_BOOTH.includedStyles} AI styles`, `${PHOTO_BOOTH.printsPerRoll} prints`, 'QR download', 'Delivery and setup', `Extra booth ${krw(PHOTO_BOOTH.extraBooth)}`, `Extra day ${krw(PHOTO_BOOTH.extraDayPerBooth)}`],
    };
    if (k === 'rental') return {
      name: SERVICE_TEXT.rental.name[lang], price: m(KIOSK.firstKiosk), unit: ko ? '1대 · 1일' : 'per kiosk per day',
      includes: ko
        ? ['체험 1종', '카메라', '영수증형 프린터 내장', '운반·설치', `추가 1대 ${man(KIOSK.extraKiosk)}`, `추가 1일 ${man(KIOSK.extraDayPerKiosk)}`, `최대 ${KIOSK.maxKiosks}대`]
        : ['One experience', 'Camera', 'Built-in receipt printer', 'Delivery and setup', `Extra kiosk ${krw(KIOSK.extraKiosk)}`, `Extra day ${krw(KIOSK.extraDayPerKiosk)}`],
    };
    return {
      name: SERVICE_TEXT.acscent.name[lang], price: m(PERFUME.minimumCharge), unit: ko ? '최소 금액 · 10ml 32명까지' : 'minimum · up to 32 guests with 10 ml',
      includes: ko
        ? ['조향 1팀(2명) 출장 포함', `10ml 1인 ${man(perfumeTierFor(100).unit['10ml'])}(100명) · ${man(PERFUME_TOP_TIER.unit['10ml'])}(${perfumeTierLabel(PERFUME_TOP_TIER, 'ko')})`, `1팀 시간당 ${PERFUME.guestsPerTeamHour}명`]
        : ['One perfumer team (2) included', `10 ml: ${krw(perfumeTierFor(100).unit['10ml'])} (100 guests) · ${krw(PERFUME_TOP_TIER.unit['10ml'])} (${perfumeTierLabel(PERFUME_TOP_TIER, 'en')})`, `${PERFUME.guestsPerTeamHour} guests per team-hour`],
    };
  });
  return { type: 'prices', items, ...(example ? { example } : {}) };
}

/** 현장 운영 인력 — 예시 문장에 쓰는 금액 */
export const STAFF = COMMON.staffPerDay;
