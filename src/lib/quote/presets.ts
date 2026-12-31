import type { Lang } from './catalog';
import type { QuoteInput } from './engine';

/**
 * 대표 시나리오 — 처음 온 사람이 "이런 행사면 대략 얼마"를 바로 보도록 채워 둔 견적.
 * 고른 뒤 인원·기간·옵션을 자유롭게 바꿀 수 있다.
 * 추천 구성은 그 인원을 감당해야 한다 — 고르자마자 경고가 뜨지 않게 (tests/unit/quote-presets.test.ts).
 */
export interface QuotePreset {
  id: string;
  title: Record<Lang, string>;
  caption: Record<Lang, string>;
  input: QuoteInput;
}

export const QUOTE_PRESETS: QuotePreset[] = [
  {
    // 2026-11 문의가 가장 많은 AI 향수를 맨 앞에 둔다 — 참석자 답례품형 (150명 · 고급 포장)
    id: 'perfume-gift',
    title: { ko: '행사 답례품 향수', en: 'Perfume gifts for guests' },
    caption: { ko: '1일 · 150명 · AI 맞춤 향수 10ml + 고급 포장', en: '1 day · 150 guests · AI-matched 10ml perfume, gift-wrapped' },
    input: {
      eventType: 'corporate', eventDate: '', days: 1, hoursPerDay: 6, attendees: 150, region: 'seoul', extraStaff: 0,
      items: [
        { key: 'acscent', options: { guests: 150, volume: '10ml', extraTeams: 0, customScent: false, premiumPackaging: true } },
      ],
    },
  },
  {
    id: 'campus-festival',
    title: { ko: '대학 축제 부스', en: 'Campus festival booth' },
    caption: { ko: '1일 · 300명 · AI 포토부스 2대 + AI 키오스크', en: '1 day · 300 guests · 2 photo booths + kiosk' },
    input: {
      eventType: 'campus', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 0,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-personal-color' } },
      ],
    },
  },
  {
    id: 'brand-popup',
    title: { ko: '브랜드 팝업 3일', en: '3-day brand pop-up' },
    caption: { ko: '3일 · 하루 약 100명 · AI 조향사 + 포토부스', en: '3 days · ~100 guests/day · perfume + photo booth' },
    input: {
      eventType: 'popup', eventDate: '', days: 3, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 0,
      items: [
        { key: 'acscent', options: { guests: 300, volume: '10ml', extraTeams: 0, customScent: false, premiumPackaging: false } },
        { key: 'photoBooth', options: { booths: 1, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: true } },
      ],
    },
  },
  {
    id: 'corporate-workshop',
    title: { ko: '기업 행사·워크숍', en: 'Corporate event / workshop' },
    caption: { ko: '1일 · 50명 · AI 조향사 50ml', en: '1 day · 50 guests · perfume 50ml' },
    input: {
      eventType: 'corporate', eventDate: '', days: 1, hoursPerDay: 4, attendees: 50, region: 'seoul', extraStaff: 0,
      items: [
        { key: 'acscent', options: { guests: 50, volume: '50ml', extraTeams: 0, customScent: false, premiumPackaging: false } },
      ],
    },
  },
  {
    // 2026-11-27: 「AI 사주·관상·손금 체험 대여」 안내 글의 예시 구성 — 글의 견적 버튼이 연다
    id: 'fortune-booth',
    title: { ko: 'AI 사주·손금 체험', en: 'AI fortune-telling booth' },
    caption: { ko: '1일 · 80명 · AI 사주 포토부스 + AI 손금 키오스크', en: '1 day · 80 guests · saju photo booth + palm-reading kiosk' },
    input: {
      eventType: 'festival', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 80, region: 'seoul', extraStaff: 0,
      items: [
        { key: 'photoBooth', options: { booths: 1, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-fortune-robot'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-palm-reading' } },
      ],
    },
  },
  {
    // 2026-11-27: 「연말행사·송년회」 안내 글의 예시 구성 (사주 포토부스 + 손금 키오스크 + 운영 인력 1명) — 글의 견적 버튼이 연다
    id: 'year-end-party',
    title: { ko: '연말 송년회', en: 'Year-end party' },
    caption: { ko: '1일 · 80명 · AI 사주 포토부스 + AI 손금 키오스크 + 운영 인력', en: '1 day · 80 guests · saju photo booth + palm-reading kiosk + staff' },
    input: {
      eventType: 'corporate', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 80, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 1, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-fortune-robot'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-palm-reading' } },
      ],
    },
  },
  {
    id: 'public-tourism',
    title: { ko: '공공·관광 행사', en: 'Public / tourism event' },
    caption: { ko: '2일 · 500명 · AI 키오스크 2대 + 운영 인력', en: '2 days · 500 guests · 2 kiosks + staff' },
    input: {
      eventType: 'public', eventDate: '', days: 2, hoursPerDay: 6, attendees: 500, region: 'central', extraStaff: 1,
      items: [
        { key: 'rental', options: { mode: 'event', kiosks: 2, months: 1, printer: false, extraContents: 1, custom: 'brand', experienceSlug: 'ai-future-career' } },
      ],
    },
  },
  {
    // 2026-12-30: 「새내기 OT·입학식·신입생 환영회」 안내 글의 예시 구성
    id: 'campus-orientation',
    title: { ko: '새내기 OT·입학식', en: 'Freshman orientation' },
    caption: { ko: '1일 · 300명 · AI 포토부스 2대 + AI 퍼스널 컬러 키오스크 + 운영 인력', en: '1 day · 300 students · 2 photo booths + personal color kiosk + staff' },
    input: {
      eventType: 'campus', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-idol-makeup-booth'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-personal-color' } },
      ],
    },
  },
  {
    // 2026-12-30: 「대학 축제(대동제)」 안내 글의 예시 구성 — 2일 축제, 하루 약 300명
    id: 'university-festival',
    title: { ko: '대학 축제 2일', en: '2-day university festival' },
    caption: { ko: '2일 · 600명 · AI 포토부스 2대 + AI 닮은꼴 키오스크 + 운영 인력', en: '2 days · 600 guests · 2 photo booths + lookalike kiosk + staff' },
    input: {
      eventType: 'campus', eventName: '', eventDate: '', days: 2, hoursPerDay: 6, attendees: 600, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-idol-makeup-booth'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-celeb-lookalike' } },
      ],
    },
  },
  {
    // 2026-12-30: 「어린이날·가정의 달 가족 행사」 안내 글의 예시 구성 — 가족 타임캡슐 포토부스 2대 (안산 과학축제 사례)
    id: 'childrens-day-family',
    title: { ko: '어린이날 가족 행사', en: "Children's Day family event" },
    caption: { ko: '1일 · 300명 · AI 타임캡슐 포토부스 2대 + 운영 인력', en: '1 day · 300 guests · 2 time-capsule photo booths + staff' },
    input: {
      eventType: 'public', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-timecapsule-photo'] } },
      ],
    },
  },
  {
    // 2026-12-30: 「졸업식 포토존·포토부스」 안내 글의 예시 구성 — 졸업 사진 + 타임캡슐 (기본 포함 스타일 2종)
    id: 'graduation-ceremony',
    title: { ko: '졸업식 포토부스', en: 'Graduation photo booth' },
    caption: { ko: '1일 · 300명 · AI 졸업 포토부스 2대 + 운영 인력', en: '1 day · 300 guests · 2 graduation photo booths + staff' },
    input: {
      eventType: 'campus', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-graduation-booth', 'ai-timecapsule-photo'] } },
      ],
    },
  },
  {
    // 2026-12-30: 「진로체험·진로박람회·진로캠프」 안내 글의 예시 구성 — 키오스크마다 다른 체험
    id: 'career-experience',
    title: { ko: '진로체험·진로박람회', en: 'Career experience fair' },
    caption: { ko: '1일 · 300명 · AI 미래직업·퍼스널컬러·캐리커처 키오스크 3대 + 운영 인력', en: '1 day · 300 students · future career, personal color and caricature kiosks + staff' },
    input: {
      eventType: 'exhibition', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'rental', options: { mode: 'event', kiosks: 3, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-future-career', experienceSlugs: ['ai-future-career', 'ai-personal-color', 'ai-caricature-artist'] } },
      ],
    },
  },
  {
    // 2026-12-30: 「과학의 날·과학축제」 안내 글의 예시 구성 — 타임캡슐 포토부스 2대 (안산 과학축제 사례) + 캐리커처 키오스크
    id: 'science-day',
    title: { ko: '과학의 날·과학축제', en: 'Science Day / science festival' },
    caption: { ko: '1일 · 300명 · AI 타임캡슐 포토부스 2대 + AI 캐리커처 키오스크 + 운영 인력', en: '1 day · 300 guests · 2 time-capsule photo booths + caricature kiosk + staff' },
    input: {
      eventType: 'festival', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 300, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 2, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-timecapsule-photo'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-caricature-artist' } },
      ],
    },
  },
  {
    // 2026-12-30: 「축제 체험 부스」 안내 글의 예시 구성 (사주 포토부스 + 손금 키오스크 + 운영 인력 1명) — 글의 견적 버튼이 연다
    id: 'local-festival',
    title: { ko: '지역 축제 체험 부스', en: 'Local festival booth' },
    caption: { ko: '1일 · 80명 · AI 사주 포토부스 + AI 손금 키오스크 + 운영 인력', en: '1 day · 80 guests · saju photo booth + palm-reading kiosk + staff' },
    input: {
      eventType: 'festival', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 80, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'photoBooth', options: { booths: 1, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false, templateSlugs: ['ai-fortune-robot'] } },
        { key: 'rental', options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-palm-reading' } },
      ],
    },
  },
  {
    // 2026-12-30: 「학교·도서관·청소년 행사」 안내 글의 예시 구성 (미래직업 · 퍼스널컬러 키오스크 + 운영 인력 1명)
    id: 'school-library',
    title: { ko: '학교·도서관 행사', en: 'School / library event' },
    caption: { ko: '1일 · 200명 · AI 미래직업·퍼스널컬러 키오스크 2대 + 운영 인력', en: '1 day · 200 guests · future career and personal color kiosks + staff' },
    input: {
      eventType: 'campus', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 200, region: 'seoul', extraStaff: 1,
      items: [
        { key: 'rental', options: { mode: 'event', kiosks: 2, months: 1, printer: false, extraContents: 0, custom: 'none', experienceSlug: 'ai-future-career', experienceSlugs: ['ai-future-career', 'ai-personal-color'] } },
      ],
    },
  },
];
