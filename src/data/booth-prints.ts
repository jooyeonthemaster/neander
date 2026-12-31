/* 포토부스 사진 스타일별 인화 결과물 — 온라인 견적의 「사진 스타일」 썸네일 (2026-12-31 사용자: 화면 말고 받아 가는 인화물을 보여 준다).
   acscent 포토부스를 끝까지 진행해 받은 4×6 인화 파일이고, 작은 크기에서 알아보기 쉬운 디자인 한 가지를 골랐다. 사진 속 인물은 AI 로 만든 예시 인물.
   사주는 가로로 접는 카드라 초상이 있는 앞면만 잘라 쓴다. */
const onsite = (slug: string, design: 0 | 1 = 0) => `/images/services/onsite/${slug}/print-${design}.webp`;
const flow = (name: string, file = 'print') => `/images/services/flow/${name}/${file}.webp`;

const BOOTH_PRINTS: Record<string, string> = {
  'ai-timecapsule-photo': onsite('ai-timecapsule-photo'),
  'ai-fortune-robot': flow('saju-robot', 'print-front'),
  'ai-face-reading': flow('face-video'),
  'ai-palm-reading': flow('palm-video'),
  'ai-personal-color-photobooth': flow('tone-video', 'print-poster'),
  'ai-idol-makeup-booth': onsite('ai-idol-makeup-booth'),
  'ai-future-family': onsite('ai-future-family'),
  'ai-fashion-timemachine': onsite('ai-fashion-timemachine'),
  'ai-hanbok-booth': onsite('ai-hanbok-booth', 1),
  'ai-runway-photobooth': onsite('ai-runway-photobooth'),
  'ai-graduation-booth': onsite('ai-graduation-booth', 1),
  'ai-history-travel': onsite('ai-history-travel'),
  'ai-brand-avatar': onsite('ai-brand-avatar', 1),
  'ai-traditional-painter': onsite('ai-traditional-painter', 1),
  'ai-wedding-booth': onsite('ai-wedding-booth'),
};

export const getBoothPrint = (slug: string): string | undefined => BOOTH_PRINTS[slug];
