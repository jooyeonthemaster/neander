/**
 * 온라인 견적 가격표 (2026-09 확정 권장가)
 *
 * 화면(/quote), 가견적서 PDF(/api/quote-pdf), 서비스 페이지의 시작가가 모두 이 파일을 쓴다.
 * 금액은 모두 원(KRW), VAT 별도, 서울 기준. 가격을 바꿀 때는 이 파일만 고친다.
 */

export type Lang = 'ko' | 'en';
export type ServiceKey = 'acscent' | 'photoBooth' | 'rental' | 'mediaArt' | 'spatialDesign' | 'custom';
export type RegionKey = 'seoul' | 'gyeongin' | 'central' | 'eastGangwon' | 'jeolla' | 'gyeongsang';

type Text = Record<Lang, string>;

export const SERVICE_ORDER: ServiceKey[] = ['acscent', 'photoBooth', 'rental', 'spatialDesign', 'mediaArt', 'custom'];

/** These services need an individual brief and are excluded from online totals. */
export const CONSULTATION_SERVICES = ['spatialDesign', 'mediaArt', 'custom'] as const satisfies readonly ServiceKey[];
export function isConsultationService(key: ServiceKey): boolean {
  return CONSULTATION_SERVICES.some((service) => service === key);
}

export const SERVICE_TEXT: Record<ServiceKey, { name: Text; summary: Text }> = {
  acscent: {
    name: { ko: 'AI 조향사', en: 'AI Perfume Experience' },
    summary: {
      ko: "AI가 취향·이미지를 분석해 향을 추천하고 조향사가 현장에서 향수를 만들어 건넵니다 (AC'SCENT). 분석은 QR 웹 분석이 기본이며 분석용 키오스크를 더할 수 있습니다.",
      en: "AI recommends a scent from each guest's taste and image; a perfumer blends it on site (AC'SCENT). Analysis runs on guests' phones via QR by default; analysis kiosks are optional.",
    },
  },
  photoBooth: {
    name: { ko: 'AI 포토부스', en: 'AI Photo Booth' },
    summary: {
      ko: 'AI가 방문객 사진을 원하는 스타일로 바꿔 즉석 인화·QR로 건넵니다. 현장 운영 인력은 별도입니다.',
      en: 'AI restyles guest photos, delivered as instant prints and QR downloads. On-site staff is extra.',
    },
  },
  rental: {
    name: { ko: 'AI 키오스크', en: 'AI Kiosk' },
    summary: {
      ko: '퍼스널컬러·운세·진로 등 AI 체험 중 하나를 그대로 키오스크로 운영합니다. 결과는 키오스크에 내장된 영수증형 프린터로 바로 출력합니다. 현장 운영 인력은 별도입니다.',
      en: 'Run an AI experience such as personal color, fortune or career as-is on a kiosk. Results print on the spot from the built-in receipt printer. On-site staff is extra.',
    },
  },
  spatialDesign: {
    name: { ko: '공간 디자인', en: 'Space Design' },
    summary: {
      ko: '체험이 들어갈 부스·팝업 공간의 디자인과 시공·철수입니다.',
      en: 'Design, build and teardown of the booth or pop-up space.',
    },
  },
  mediaArt: {
    name: { ko: '인터랙티브 미디어 아트', en: 'Interactive Media Art' },
    summary: {
      ko: '움직임·소리·터치에 반응하는 미디어 아트. 콘텐츠 제작비와 운영비를 나눠 계산합니다.',
      en: 'Media art that reacts to movement, sound and touch. Production and operation are priced separately.',
    },
  },
  custom: {
    name: { ko: '커스텀 AI 콘텐츠', en: 'Custom AI Content' },
    summary: {
      ko: '특정 행사의 목적과 참여자에 맞는 커스텀 AI 콘텐츠를 기획·개발합니다 (1회 개발비).',
      en: 'Custom AI content developed for your event’s goals and participants (one-time development).',
    },
  },
};

export const REGIONS: { key: RegionKey; label: Text }[] = [
  { key: 'seoul', label: { ko: '서울', en: 'Seoul' } },
  { key: 'gyeongin', label: { ko: '경기·인천', en: 'Gyeonggi / Incheon' } },
  { key: 'central', label: { ko: '충청·강원 영서', en: 'Chungcheong / West Gangwon' } },
  { key: 'eastGangwon', label: { ko: '강원 영동', en: 'East Gangwon' } },
  { key: 'jeolla', label: { ko: '전라', en: 'Jeolla' } },
  { key: 'gyeongsang', label: { ko: '경상', en: 'Gyeongsang' } },
];

/**
 * 저장된 값 → 권역. 2026-09 에 3권역(capital·central·south)을 6권역으로 나눴다.
 * 예전 가견적서를 다시 열어도 금액이 그대로 나오게, 옛 값은 같은 금액의 권역으로 읽는다
 * (capital → 서울, south → 전라: 둘 다 예전 금액과 같다).
 */
export function normalizeRegion(value: unknown): RegionKey {
  if (value === 'capital') return 'seoul';
  if (value === 'south') return 'jeolla';
  return REGIONS.some((r) => r.key === value) ? value as RegionKey : 'seoul';
}

/** 제주 등 도서 지역은 운영하지 않는다 (견적 화면·가견적서·가격 안내에 표시) */
/** 가견적서 안내 — 견적 화면·가견적서 페이지·PDF에 모두 넣는다 */
/** 이름을 비워 두고 가견적서를 받으면 받는 사람 칸에 쓰는 말 — 「○○회사 담당자 귀하」 (2026-12-01: 이름은 선택) */
export const RECIPIENT_FALLBACK: Text = { ko: '담당자', en: 'Event organizer' };

export const ESTIMATE_DISCLAIMER: Text = {
  ko: '가견적서는 참고용으로만 사용해 주세요. 실제 견적은 상담 후 확정됩니다.',
  en: 'This estimate is for reference only. The final quote is confirmed after consultation.',
};

export const REGION_NOTE: Text = {
  ko: '제주 및 도서 지역은 운영하지 않습니다.',
  en: 'We do not operate on Jeju or other islands.',
};

export const EVENT_TYPES: { key: string; label: Text }[] = [
  { key: 'popup', label: { ko: '브랜드 팝업', en: 'Brand pop-up' } },
  { key: 'festival', label: { ko: '축제', en: 'Festival' } },
  { key: 'exhibition', label: { ko: '전시·박람회', en: 'Exhibition / fair' } },
  { key: 'corporate', label: { ko: '기업 행사', en: 'Corporate event' } },
  { key: 'campus', label: { ko: '대학 행사', en: 'Campus event' } },
  { key: 'public', label: { ko: '공공·관광 행사', en: 'Public / tourism event' } },
  { key: 'fan', label: { ko: '팬 이벤트·공연', en: 'Fan event / concert' } },
  { key: 'other', label: { ko: '기타', en: 'Other' } },
];

/* ── 공통 ───────────────────────────────────────────── */

export const COMMON = {
  /** 1일 기본 운영 시간 */
  baseHours: 6,
  /** 기본 시간을 넘는 운영 — 기기 1대·인력 1명(조향 팀은 2명)마다, 시간당·일당 */
  extraHourPerDay: 50_000,
  /** 현장 운영 인력 1인 1일 */
  staffPerDay: 300_000,
  /** 전날 사전 설치 (2인, 행사당 1회) */
  setupDayBefore: 300_000,
  /**
   * 지역 운송비 (AI 향수 체험 외 서비스, 행사당 1회)
   * 용달 원가(설치 편도 + 철수 편도): 서울 12만(기본가에 포함) · 충청·강원 영서 20만 · 전라·강원 영동 40만 → 서울과의 차액만큼 받는다.
   * 경기·인천은 먼 곳(평택·포천 등)의 추가 이동분, 경상은 부산·경남까지의 거리(약 400km)만큼 한 계단 더 받는다.
   * 충청·강원 영서 10만 → 20만 (2026-12-09 사용자): 대전 견적(26-249) 내부 원가표에서 용달 20만 + 사람 이동(법인차량 유류·통행료·주차) 8만 = 28만이 나가는데
   *   10만만 받아 1대 견적이 회사 기준(준비물 + 인건비 40% 이내)을 넘었다. 시세 — 무피 충청·대전·세종 왕복 15만, 마이컷박스 충남·충북·대전 10만.
   */
  travel: { seoul: 0, gyeongin: 50_000, central: 200_000, eastGangwon: 300_000, jeolla: 300_000, gyeongsang: 350_000 } as Record<RegionKey, number>,
  vatRate: 0.1,
  /** 가견적서 유효기간 (일) */
  validDays: 30,
};

/* ── AI 향수 체험 ───────────────────────────────────── */

export const PERFUME = {
  minGuests: 20,
  /** 기본 구성에 포함되는 조향 팀 수 (팀당 조향사 1 + 조수 1) */
  includedTeams: 1,
  /** 이 규모를 초과하면 상담으로 운영 계획을 확정한다. 선택 상한은 아니다. */
  standardTeams: 3,
  /** 인원 구간별 1인 단가.
   *  2026-12-07 사용자: 「500명 이상이면 10ml 1만원 정도」 — 100명 이상이 모두 1.5만원이라 큰 행사 금액이 지나치게 컸다.
   *  200명부터 단계적으로 낮춘다. 50ml 는 덜 내린다(사용자 12-07) — 큰 행사에서 문제가 된 것은 10ml 다.
   *  원가 · 이익 검토는 저장소 밖 내부 기록에 있다. */
  tiers: [
    { min: 20, max: 49, unit: { '10ml': 20_000, '50ml': 45_000 } },
    { min: 50, max: 99, unit: { '10ml': 18_000, '50ml': 40_000 } },
    { min: 100, max: 199, unit: { '10ml': 15_000, '50ml': 35_000 } },
    { min: 200, max: 299, unit: { '10ml': 13_000, '50ml': 33_000 } },
    { min: 300, max: 499, unit: { '10ml': 12_000, '50ml': 32_000 } },
    { min: 500, max: Infinity, unit: { '10ml': 10_000, '50ml': 30_000 } },
  ],
  /** 조향 1팀(조향사 1 + 조수 1) 출장비, 운영일마다 */
  teamTravel: { seoul: 350_000, gyeongin: 400_000, central: 450_000, eastGangwon: 550_000, jeolla: 550_000, gyeongsang: 600_000 } as Record<RegionKey, number>,
  /**
   * 최소 금액 (서울, 1인 단가 합계 + 조향 팀 출장비 기준). 다른 지역은 출장비 차이만큼 더한다.
   * 10ml 기준 32명까지는 이 금액이 적용된다.
   */
  minimumCharge: 990_000,
  /** 조향 1팀 시간당 처리 인원 */
  guestsPerTeamHour: 40,
  customScent: 890_000,
  /** 고급 선물 포장 — 기본 AC'SCENT 브랜드 패키지, 병당 (만드는 향수 수 = 체험 인원) */
  premiumPackaging: { '10ml': 3_000, '50ml': 5_000 },
  /** 전용 디자인 단박스 — 새 디자인으로 단박스 제작, 디자인비 포함 최소 금액 (수량·사양은 상담 후 확정) */
  customBox: { minGuests: 300, minimum: 1_000_000 },
  /**
   * 분석용 AI 키오스크 (선택). 고르지 않으면 방문객이 QR로 휴대폰 웹 분석을 한다.
   * 조향 팀이 함께 가져가 운영하므로 키오스크 '추가 대수' 요금으로 받는다.
   */
  analysisKiosk: 300_000,
  analysisKioskExtraDay: 200_000,
};

type PerfumeTier = (typeof PERFUME.tiers)[number];
/** 인원 구간 이름 — 「20~49명」 · 「500명 이상」 / 「20–49」 · 「500+」 */
export function perfumeTierLabel(t: PerfumeTier, lang: Lang): string {
  const n = (x: number) => x.toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US');
  if (t.max === Infinity) return lang === 'ko' ? `${n(t.min)}명 이상` : `${n(t.min)}+`;
  return lang === 'ko' ? `${n(t.min)}~${n(t.max)}명` : `${n(t.min)}–${n(t.max)}`;
}
/** 그 인원이 드는 구간 */
export function perfumeTierFor(guests: number): PerfumeTier {
  return PERFUME.tiers.find((t) => guests >= t.min && guests <= t.max) ?? PERFUME.tiers[0];
}
/** 가장 많은 인원 구간 (가장 낮은 단가) */
export const PERFUME_TOP_TIER: PerfumeTier = PERFUME.tiers[PERFUME.tiers.length - 1];
/** 「20~49명 2만원 · 50~99명 1.8만원 · …」 — 구간과 가격은 줄바꿈으로 갈라지지 않게 붙인다(휴대폰 가격표) */
export function perfumeTierList(volume: '10ml' | '50ml', lang: Lang, price: (n: number) => string, sep = ' · '): string {
  return PERFUME.tiers.map((t) => `${perfumeTierLabel(t, lang)} ${price(t.unit[volume])}`.replace(/ /g, '\u00a0')).join(sep);
}

/* ── AI 포토부스 ────────────────────────────────────── */

export const PHOTO_BOOTH = {
  /** 1대 1일 (AI 스타일 2종·인화 1롤 700장·프레임 1종·서울 운송·설치 포함, 운영 인력 별도) */
  firstBooth: 1_200_000,
  /** 2·3번째 부스 (보유 3대라 할인을 작게 둔다) */
  extraBooth: 1_100_000,
  /** 대당 추가 1일 */
  extraDayPerBooth: 600_000,
  includedStyles: 2,
  extraStyle: 200_000,
  /** 인화지 1롤 장수 (원가 약 12만원) */
  printsPerRoll: 700,
  /** 인화 1롤(700장) 추가 */
  extraPrintRoll: 200_000,
  /** 보유 기기 수 — 견적에서 고를 수 있는 최대 대수 */
  maxBooths: 3,
  wrapping: 500_000,
  /** 상시 운영: 대당 월 — 인화 월 1롤(700장) 포함.
   *  2026-11-27 400만 → 2026-12-01 500만 (사용자): 400만이면 6일(하루 단위 420만)보다 7일이 싸지는 역전이 있었다.
   *  시세 — 일반 부스 1개월 300만(포토네모), AI 부스는 1일 100만 + 하루 35만(치키) · 월 가격 비공개. */
  monthlyPerBooth: 5_000_000,
  /** 부스 1대가 시간당 받을 수 있는 인원 — 넘으면 견적 화면이 「부스를 늘리세요」라고 알린다 (2026-12-09 사용자).
   *  standard: 1인 약 1.5~2분(롯데 견적 26-281 「시간당 최대 약 30명」)에서 교대 여유를 뺀 값.
   *  reading: 생년월일 입력·풀이를 읽는 테마는 1인 3~5분(대전 견적 26-249 원가표 「시간당 12~20명」의 가운데). */
  guestsPerHour: { standard: 25, reading: 15 },
  /** reading 속도로 세는 테마 (photo-booth-templates.ts 의 slug) */
  readingTemplates: ['ai-fortune-robot', 'ai-face-reading', 'ai-palm-reading'] as readonly string[],
};

/** 오래 운영하는 행사 (2026-11-27 사용자): 운영일이 minDays 이상이고 하루 단위 요금이 상시 운영(월 단위)보다 비싸면
 *  키오스크·포토부스를 상시 운영 요금으로 계산한다. 30일마다 한 달로 센다. */
export const LONG_RUN = { minDays: 7, daysPerMonth: 30 } as const;

/* ── AI 키오스크 ───────────────────────────────────── */

export const KIOSK = {
  /**
   * 1대 1일 — 기존 체험 1종을 그대로 운영 (커스텀 없음), 카메라·영수증형 프린터(내장)·직접 운반·설치 포함, 운영 인력 별도.
   * 화면·질문·결과를 바꾸는 작업은 '커스텀 AI 콘텐츠' 상품으로 따로 받는다.
   */
  firstKiosk: 890_000,
  extraKiosk: 300_000,
  /** 대당 추가 1일 */
  extraDayPerKiosk: 200_000,
  /* 영수증형 즉석 프린터는 키오스크에 내장돼 있어 따로 받지 않는다 (2026-11-11 확인) */
  extraContent: 300_000,
  /** 상시 운영: 대당 월 (2026-11-27 사용자: 200만 → 300만) */
  monthlyPerKiosk: 3_000_000,
  /** 보유 기기 수 — 견적에서 고를 수 있는 최대 대수 */
  maxKiosks: 4,
  /** 키오스크만 있을 때의 지방 운송비 (직접 운반, 행사당 1회). 용달 상품이 함께 있으면 COMMON.travel 을 쓴다 */
  travel: { seoul: 0, gyeongin: 50_000, central: 100_000, eastGangwon: 200_000, jeolla: 200_000, gyeongsang: 250_000 } as Record<RegionKey, number>,
};

/* ── 인터랙티브 미디어 아트 ─────────────────────────── */

export const MEDIA_ART = {
  production: { standard: 5_000_000, premium: 10_000_000, fullCustom: 15_000_000 },
  /** 장비·운영 1일 (프로젝터 1대·센서 1세트·운영 1인) */
  operationFirstDay: 800_000,
  operationExtraDay: 600_000,
  /** 행사당 장비 대여·연동·현장 보정. 이미지 카메라 1세트는 기본 포함. */
  depthCameraUpgrade: 500_000,
  extraSensorByType: { image: 300_000, depth: 800_000 },
};

/* ── 공간 디자인 ───────────────────────────────────── */

/** 부스 구조 — 조립식 천 부스(재사용 장비)가 기본, 나무 가벽은 행사마다 짜고 철거한다 */
export type BoothBuild = 'fabric' | 'wood';

export const SPACE = {
  /**
   * 조립식 천 부스 (기본). 알루미늄 프레임을 재사용하고 천 그래픽만 행사마다 출력한다.
   * 행사당 원가(그래픽·바닥·조명·인력·운송) 약 80~120만(3×3) / 120~170만(6×3) + 장비값 나눠 받기 약 45 / 60만.
   * 시장의 시스템 부스 + 그래픽(3×3 200~400만) 안에 둔다. 2026-09 추정 원가 기준 — 외주 견적으로 다시 맞출 것.
   */
  booth3x3: 3_000_000,
  booth6x3: 5_000_000,
  /**
   * 나무 가벽 (ㄱ자 가벽 + 바닥, 도장·시트 마감, 철거·폐기 포함).
   * 추정 원가 약 265~390만(3×3, 가벽 약 14㎡) / 390~580만(6×3, 약 22㎡). 시장 디자인 부스(500~1,500만)의 아래쪽.
   */
  woodBooth: { booth3x3: 5_500_000, booth6x3: 9_000_000 },
  /** 30㎡ 이상 팝업·공간형: 평당 시작가 (실측 후 확정) */
  perPyeong: 1_200_000,
  photoZone: 1_500_000,
  lighting: 1_000_000,
};

/* ── 커스텀 AI 콘텐츠 ──────────────────────────────── */

/* ── 포토부스·키오스크 커스텀 개발 (1회) ─────────────────── */

export type KioskCustom = 'none' | 'brand' | 'content' | 'dedicated';
export type BoothCustom = 'none' | 'flow' | 'dedicated';

export const CUSTOM_DEV = {
  kiosk: { brand: 200_000, content: 1_500_000, dedicated: 5_000_000 } as Record<Exclude<KioskCustom, 'none'>, number>,
  booth: { flow: 1_500_000, dedicated: 5_000_000 } as Record<Exclude<BoothCustom, 'none'>, number>,
  /** P1 전용 AI 스타일 1종 */
  boothStyle: 500_000,
  /** 행사까지 남은 날이 이보다 적으면 긴급 제작 */
  leadDays: { brand: 7, style: 7, content: 21, flow: 21, dedicated: 42 },
  rushRate: 0.3,
};

export const CUSTOM_DEV_TEXT: {
  kiosk: Record<Exclude<KioskCustom, 'none'>, { name: Text; scope: Text }>;
  booth: Record<Exclude<BoothCustom, 'none'>, { name: Text; scope: Text }>;
  boothStyle: { name: Text; scope: Text };
} = {
  kiosk: {
    brand: {
      name: { ko: '브랜드 적용', en: 'Branding' },
      scope: { ko: '시작·결과 화면 로고·브랜드 컬러, 문구 3줄 이내 교체 · 수정 1회 · 1주 전 확정', en: 'Logo, brand colors and up to 3 lines of copy on start and result screens · 1 revision · confirm 1 week ahead' },
    },
    content: {
      name: { ko: '콘텐츠 커스텀', en: 'Content customization' },
      scope: { ko: '기존 체험 틀 안에서 질문(최대 8문항)·선택지·결과 유형(최대 8종)·결과 문구·화면 디자인 교체, 브랜드 상품 연결(최대 20개), AI 말투 조정 · 수정 2회 · 3주 전 확정', en: 'Within an existing experience: questions (up to 8), choices, result types (up to 8) and copy, result screen design, product matching (up to 20), AI tone · 2 revisions · confirm 3 weeks ahead' },
    },
    dedicated: {
      name: { ko: '전용 체험 개발', en: 'Dedicated experience' },
      scope: { ko: '새 체험 기획, 새 AI 분석·생성 로직, 화면 8개 이내, 결과 화면, 사전 테스트 운영 · 수정 2회 · 6주 전 확정 · 범위 확정 후 금액 조정', en: 'New experience concept, new AI analysis or generation logic, up to 8 screens, result screen, test run · 2 revisions · confirm 6 weeks ahead · final price after scoping' },
    },
  },
  booth: {
    flow: {
      name: { ko: '촬영 흐름·화면 커스텀', en: 'Flow & screen customization' },
      scope: { ko: '시작·촬영·선택·결과 화면 디자인, 프레임 레이아웃 3종, 컷 수·타이머, QR 결과 페이지 브랜딩 · 수정 2회 · 3주 전 확정', en: 'Start, capture, selection and result screens, 3 frame layouts, shot count and timer, branded QR result page · 2 revisions · confirm 3 weeks ahead' },
    },
    dedicated: {
      name: { ko: '전용 AI 기능 개발', en: 'Dedicated AI feature' },
      scope: { ko: '새 AI 기능(새로운 매칭·합성·영상 생성 등), 결과 설계, 사전 테스트 운영 · 수정 2회 · 6주 전 확정 · 범위 확정 후 금액 조정', en: 'A new AI feature (matching, compositing, video generation…), result design, test run · 2 revisions · confirm 6 weeks ahead · final price after scoping' },
    },
  },
  boothStyle: {
    name: { ko: '전용 AI 스타일 제작', en: 'Dedicated AI style' },
    scope: { ko: '브랜드·IP 콘셉트 스타일 제작(참고 이미지 기반), 시안 3컷 · 수정 1회 · 1주 전 확정', en: 'Brand or IP concept style from reference images, 3 sample shots · 1 revision · confirm 1 week ahead' },
  },
};

/** 커스텀을 고르면 견적 화면·가견적서에 함께 적는 조건 */
export const CUSTOM_TERMS: Text = {
  ko: '커스텀 개발: 기획 미팅 1회·시안·오류 대응 포함, 수정 3회차부터·외부 시스템 연동·개인정보 수집 기능·다국어·소스코드 제공은 별도입니다. 개발한 프로그램의 권리는 네안데르에 있고, 고객 브랜드 자산은 고객에게 있으며 연예인·캐릭터 등 제3자 권리 확보는 고객이 맡습니다. 같은 고객이 같은 프로그램을 다시 쓰면 개발비 없이 운영비만 받습니다. 개발비는 선금 50%, 납품 후 잔금 50%입니다.',
  en: 'Custom development includes one planning meeting, drafts and bug fixes. Revisions beyond the included ones, external system integration, personal-data collection, extra languages and source code are extra. NEANDER retains rights to the program; your brand assets stay yours, and securing third-party rights (celebrities, characters) is your responsibility. Reusing the same program for you again costs only operation. Development is billed 50% upfront and 50% on delivery.',
};

export const CUSTOM = {
  /** 포토부스·키오스크와 무관한 웹·미디어·대형 콘텐츠 개발 */
  scope: { standard: 8_000_000, large: 15_000_000 },
  consulting: 3_000_000,
  pgIntegration: 1_000_000,
  maintenancePerMonth: 500_000,
};

export const OPTION_TEXT = {
  volume10: { ko: '10ml', en: '10ml' },
  volume50: { ko: '50ml', en: '50ml' },
  production: {
    standard: { ko: '스탠다드', en: 'Standard' },
    premium: { ko: '프리미엄', en: 'Premium' },
    fullCustom: { ko: '풀 커스텀', en: 'Full custom' },
  },
  boothBuild: {
    fabric: { ko: '조립식 천 부스', en: 'Modular fabric booth' },
    wood: { ko: '나무 가벽', en: 'Wooden walls' },
  },
  space: {
    booth3x3: { ko: '부스 3×3m (약 9㎡)', en: 'Booth 3×3m (~9㎡)' },
    booth6x3: { ko: '부스 6×3m (약 18㎡)', en: 'Booth 6×3m (~18㎡)' },
    large: { ko: '팝업·공간 (30㎡ 이상)', en: 'Pop-up / space (30㎡+)' },
  },
  scope: {
    standard: { ko: '웹·미디어 콘텐츠 개발', en: 'Web / media content' },
    large: { ko: '대형·복합 콘텐츠 개발', en: 'Large or multi-part content' },
  },
} as const;
