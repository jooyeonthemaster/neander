/* ─────────────────────────────────────────────────────────
   NEANDERco.  |  계절 행사 랜딩 (insights 의 kind: 'landing', 2026-12-30)
   봄 시즌 행사 담당자가 찾는 말마다 한 페이지 — 1~2월 졸업식, 새 학기 OT·입학식, 진로체험·진로박람회·진로캠프,
   4월 과학의 날·과학축제, 5월 대학 축제(대동제), 어린이날·가정의 달 가족 행사.
   계절 글은 시즌 6~8주 전에 올린다.
   금액은 모두 온라인 견적 카탈로그(src/lib/quote/catalog.ts)에서 계산하고(insights-questions.ts 의 boothCost 등과 같은 셈),
   사례는 공개 포트폴리오(portfolio-catalog.json)에 있는 것, 숫자는 그 사례 문구에 있는 것만 쓴다.
   처리 인원은 PERFUME.guestsPerTeamHour 만 (포토부스 시간당 인원은 공개하지 않는다 — 2026-12-30 사용자), 「1분 안팎」은 퍼스널 컬러 키오스크 글과 같은 기준.
   전자세금계산서 · 결제 방식은 사이트 어디에도 적혀 있지 않아 넣지 않았다 — 서류는 학교 글(school-library-ai-experience)에 있는 문장만 쓴다.
   기기 전력·자리·설치 시간은 DEVICE (2026-12-30 사용자 확인값)만 쓴다.
   견적 버튼 프리셋: campus-orientation · university-festival · childrens-day-family · graduation-ceremony · career-experience · science-day (src/lib/quote/presets.ts)
   ───────────────────────────────────────────────────────── */

import type { Insight, InsightImage } from './insights';
import { COMMON, CUSTOM_DEV, KIOSK, PERFUME, PHOTO_BOOTH, perfumeTierFor } from '@/lib/quote/catalog';
import { perfumeGuestCost } from '@/lib/quote/engine';
import { corePrices } from './insight-visuals';
import { boothCost, kioskCost, staffCost } from './insights-questions';
import { SETUP_NOTE, setups } from './setups';

const man = (n: number) => `${(n / 10_000).toLocaleString('ko-KR')}만원`;
const krw = (n: number) => `KRW ${n.toLocaleString('en-US')}`;

const travelRowsKo = (t: Record<string, number>) => [
  ['서울', t.seoul ? man(t.seoul) : '추가 없음'],
  ['경기·인천', `+${man(t.gyeongin)}`],
  ['충청·강원 영서 (대전·세종·청주·춘천 등)', `+${man(t.central)}`],
  ['강원 영동 (강릉·속초 등)', `+${man(t.eastGangwon)}`],
  ['전라 (광주·전주 등)', `+${man(t.jeolla)}`],
  ['경상 (부산·대구·울산·창원 등)', `+${man(t.gyeongsang)}`],
];

const STAFF_KO = `현장 운영 인력은 1인 1일 ${man(COMMON.staffPerDay)}이고, 1일 기본 운영은 ${COMMON.baseHours}시간입니다 (초과 시 기기 1대·인력 1명마다 시간당 ${man(COMMON.extraHourPerDay)}). 전날 사전 설치는 ${man(COMMON.setupDayBefore)}입니다.`;
const POWER_KO = '220V 콘센트와 인터넷이 필요합니다. 클라우드 AI로 분석·생성하기 때문입니다. 현장 인터넷 사정을 미리 알려 주시면 대응 방안을 함께 정합니다.';
const POWER_EN = 'A 220V outlet and an internet connection are required, because the analysis and generation run on cloud AI.';
const NO_ISLANDS_KO = '제주 및 도서 지역은 운영하지 않습니다.';
const NO_ISLANDS_EN = 'We do not operate on Jeju or other islands.';
const PHOTO_PRIVACY_KO = '촬영한 얼굴 사진은 결과를 만드는 데만 쓰고 얼굴 인식이나 AI 학습에 쓰지 않습니다.';
// 학교·공공기관 서류 — school-library-ai-experience 의 문장 그대로 (사이트에 적힌 범위만)
const PAPERS_KO = '견적서·사업자등록증·통장 사본 등 수의계약 서류를 바로 드립니다. 온라인 견적에서 금액은 연락처 없이 바로 보고, 내부 결재용 가견적서 PDF는 이메일만 남기면 받을 수 있습니다.';
const EQUIPMENT_KO = `보유 장비가 포토부스 ${PHOTO_BOOTH.maxBooths}대, 키오스크 ${KIOSK.maxKiosks}대라 같은 날 행사가 겹치면 장비가 먼저 마감될 수 있습니다.`;

// 기기 전력 · 자리 · 설치 시간 (2026-12-30 사용자 확인)
const DEVICE = { boothWatts: 500, kioskWatts: 250, fitM2: 6.6, fitPyeong: 2, roomyM2: 13, roomyPyeong: 4, setupHours: 1 };
const DEVICE_POWER_KO = `전력은 AI 포토부스 약 ${DEVICE.boothWatts}W, AI 키오스크 약 ${DEVICE.kioskWatts}W입니다. ${POWER_KO}`;
const DEVICE_SPACE_KO = `기기 1대가 놓일 자리는 포토부스·키오스크 모두 약 ${DEVICE.fitM2}㎡(${DEVICE.fitPyeong}평)면 되고, 약 ${DEVICE.roomyM2}㎡(${DEVICE.roomyPyeong}평)면 여유가 있습니다.`;
const DEVICE_SETUP_KO = `설치는 기기 1대당 약 ${DEVICE.setupHours}시간입니다(설치와 현장 기기 테스트 포함).`;
const DEVICE_EN = `Power: about ${DEVICE.boothWatts} W per AI photo booth and ${DEVICE.kioskWatts} W per AI kiosk. Each device fits in about ${DEVICE.fitM2} m² (${DEVICE.roomyM2} m² is comfortable) and takes about ${DEVICE.setupHours} hour to set up and test on site.`;

/* 사진 — 실제 운영 사진은 공개 포트폴리오에 올라간 것만, 연출 이미지는 staged 로 둔다 (insights-landings.ts 와 같은 규칙) */
type Pic = { ko: InsightImage; en: InsightImage };
const pic = (src: string, ko: string, en: string, staged = false): Pic => ({
  ko: { src, alt: ko, caption: ko, staged },
  en: { src, alt: en, caption: en, staged },
});
const coverOf = (p: Pic) => ({ src: p.ko.src, staged: p.ko.staged, caption: { ko: p.ko.caption ?? '', en: p.en.caption ?? '' } });
const AR = '/images/portfolio/archive/';
const EX = '/images/services/experiences/';
const PIC = {
  jemulpoLine: pic(`${AR}jemulpo-popup-campus-personal-color-2026-05.webp`, '「재능대학교 AI 뷰티 포토부스」 앞에 줄 선 관람객 — 2026 제물포 팝업 캠퍼스', 'Visitors lining up at the JEI University AI Beauty Photo Booth — 2026 Jemulpo Pop-up Campus'),
  jemulpoUse: pic(`${AR}jemulpo-popup-campus-personal-color-2026-03.webp`, '포토부스를 체험하는 관람객 — 2026 제물포 팝업 캠퍼스', 'Visitors using the photo booth — 2026 Jemulpo Pop-up Campus'),
  jemulpoKid: pic(`${AR}jemulpo-popup-campus-personal-color-2026-04.webp`, '포토부스 앞의 어린이 관람객 — 2026 제물포 팝업 캠퍼스', 'A young visitor at the photo booth — 2026 Jemulpo Pop-up Campus'),
  ggBooths: pic(`${AR}gwanggyo-1999-ai-personal-color-2026-01.webp`, 'AI 퍼스널컬러 포토부스 2대 운영 — 「19.99」 (수원 광교)', 'Two AI personal color booths — "19.99" (Gwanggyo, Suwon)'),
  ggCard: pic(`${AR}gwanggyo-1999-ai-personal-color-2026-07.webp`, '인화한 퍼스널컬러 결과 카드 — 「19.99」 (수원 광교)', 'A printed personal color result card — "19.99" (Gwanggyo, Suwon)'),
  ggLine: pic(`${AR}gwanggyo-1999-ai-personal-color-2026-08.webp`, '포토부스 대기 줄 — 「19.99」 (수원 광교)', 'Visitors lining up for the booth — "19.99" (Gwanggyo, Suwon)'),
  jbnuRow: pic(`${AR}jbnu-major-fair-2026-03.webp`, '여러 화면으로 동시에 운영한 체험존 — 전북대 전공탐색 박람회', 'Several screens running at once — Jeonbuk National University major fair'),
  ansanFamily: pic(`${AR}ansan-science-festival-2026-01.webp`, 'AI 포토존 부스에서 체험하는 가족 — 2026 안산사이언스밸리 과학축제', 'Families at the AI photo zone booth — Ansan Science Valley Science Festival 2026'),
  ansanTent: pic(`${AR}ansan-science-festival-2026-02.webp`, '텐트 부스에서 운영한 AI 포토존 — 2026 안산사이언스밸리 과학축제', 'The AI photo zone run in a tent booth — Ansan Science Valley Science Festival 2026'),
  housingFamily: pic(`${AR}korea-housing-welfare-festa-2026-05.webp`, '「미래가족 상상하기」 AI 포토부스 — 2026 대한민국 주거복지 FESTA', '"Imagine Your Future Family" AI photo booth — Korea Housing Welfare Festa 2026'),
  epFamily: pic(`${AR}eunpyeong-ai-festival-2026-01.webp`, 'AI 조향사 부스를 찾은 가족 방문객 — 은평 AI 페스티벌 2026', 'Families at the AI perfumer booth — Eunpyeong AI Festival 2026'),
  epKids: pic(`${AR}eunpyeong-ai-festival-2026-06.webp`, '키오스크 앞에 모인 방문객 — 은평 AI 페스티벌 2026', 'Visitors gathered at a kiosk — Eunpyeong AI Festival 2026'),
  swLine: pic(`${AR}sowon-festa-saju-photobooth-2026-05.webp`, '저녁 시간 부스를 찾은 방문객 — 2026 소원성취페스타', 'Evening visitors at the booth — 2026 Sowon Festa'),
  // 대학 축제 실제 사진이 없어 견적 화면의 대학 축제 연출 이미지를 쓴다 (public/images/quote, AI 생성)
  campusStaged: pic('/images/quote/campus-festival-generated.webp', '대학 축제의 AI 포토부스 — 연출 예시', 'An AI photo booth at a campus festival — illustration', true),
  exIdol: pic(`${EX}ai-idol-makeup-booth.webp`, 'AI 아이돌 메이크업 포토부스', 'AI idol makeup photo booth'),
  exColor: pic(`${EX}ai-personal-color.webp`, 'AI 퍼스널 컬러 진단 부스', 'AI personal color booth'),
  exCeleb: pic(`${EX}ai-celeb-lookalike.webp`, 'AI 연예인 닮은꼴 부스', 'AI celebrity lookalike booth'),
  exScent: pic(`${EX}ai-scent-soulmate.webp`, 'AI 향수 만들기 — 조향 테이블', 'AI perfume making — the blending table'),
  exFortune: pic(`${EX}ai-fortune-robot.webp`, 'AI 사주 포토부스', 'AI saju photo booth'),
  exFamily: pic(`${EX}ai-future-family.webp`, 'AI 미래 가족 상상 포토부스 앞의 가족 방문객', 'Families at the AI Future Family photo booth'),
  exCareer: pic(`${EX}ai-future-career.webp`, 'AI 미래직업 탐색 등 AI 체험 3종 화면 — 전북대학교 전공탐색 박람회', 'Three AI experiences including Future Career — Jeonbuk National University major fair'),
  exCapsule: pic(`${EX}ai-timecapsule-photo.webp`, 'AI 타임캡슐 포토부스 — 2026 안산사이언스밸리 과학축제', 'AI time-capsule photo booth — Ansan Science Valley Science Festival 2026'),
  ansanSetup: pic(`${AR}ansan-science-festival-2026-03.webp`, '텐트 부스 안의 AI 포토부스와 조명 — 2026 안산사이언스밸리 과학축제', 'The AI photo booth and lights inside the tent — Ansan Science Valley Science Festival 2026'),
  epColor: pic(`${AR}eunpyeong-ai-festival-2026-04.webp`, 'AI 퍼스널컬러 진단 부스 — 은평구진로직업체험지원센터 AI 페스티벌 2026', 'AI personal color booth — Eunpyeong Career Experience Center AI Festival 2026'),
  epHall: pic(`${AR}eunpyeong-ai-festival-2026-07.webp`, 'AI 페스티벌 부스 전경 — 은평구진로직업체험지원센터 AI 페스티벌 2026', 'The AI Festival booths — Eunpyeong Career Experience Center AI Festival 2026'),
  jbnuBooth: pic(`${AR}jbnu-major-fair-2026-02.webp`, '박람회 부스에 설치된 체험 화면 — 전북대학교 전공탐색 박람회', 'Experience screens at the fair booth — Jeonbuk National University major fair'),
  // 프로그램 화면 (사람이 없는 화면은 그대로, 예시 인물이 든 화면·결과물은 staged)
  careerPick: pic('/images/services/onsite/ai-future-career/action.webp', 'AI 미래직업 탐색 화면 — 마음이 가는 활동 고르기 (8문항 중 첫 문항)', 'AI future career screen — pick the activities you enjoy (question 1 of 8)'),
  careerResult: pic('/images/services/onsite/ai-future-career/result.webp', 'AI 미래직업 탐색 결과 — 탐색해 볼 직업 세 가지와 작은 첫 도전', 'AI future career result — three careers to explore and a small first step'),
  drawResult: pic('/images/services/onsite/ai-caricature-artist/result.webp', 'AI 캐리커처 결과 화면 — 화풍을 바꿔 보고 출력하거나 휴대폰에 저장 (예시 사진)', 'AI caricature result — try another style, print or save to a phone (sample photo)', true),
  capsulePrint: pic('/images/services/onsite/ai-timecapsule-photo/print-0.webp', 'AI 타임캡슐 포토 결과 — 지금의 나와 10년 뒤의 나 (예시 사진)', 'AI time-capsule result — me now and in 10 years (sample photo)', true),
  // 졸업식 실제 운영 사진이 없어 서비스 콘셉트 이미지 · 프로그램 화면을 쓴다 (AI 생성 · 예시 인물)
  gradBooth: pic('/images/services/documentary/ai-graduation-booth.webp', '학교 복도에 둔 AI 졸업 포토부스 — 연출 예시', 'An AI graduation photo booth in a school corridor — illustration', true),
  gradStart: pic('/images/services/preview/ai-graduation-booth.webp', 'AI 졸업 포토부스 시작 화면 — 화면 속 길잡이가 촬영을 안내합니다', 'AI graduation booth start screen — an on-screen guide leads the shoot (sample screen)', true),
  gradPick: pic('/images/services/onsite/ai-graduation-booth/result.webp', 'AI 졸업 포토부스 화면 — 가운·배경·프레임을 고르고 인화 (예시 사진)', 'AI graduation booth screen — choose gown, backdrop and frame, then print (sample photo)', true),
  gradPrint: pic('/images/services/onsite/ai-graduation-booth/print-0.webp', '학위복과 캠퍼스 배경으로 만든 4×6 졸업 사진 — 예시', 'A 4×6 graduation print with gown and campus backdrop — sample', true),
};

/* ── 예시 구성 금액 (서울 · 1일 6시간 · VAT 별도) — 견적 프리셋과 같은 구성 ── */
// 새 학기 OT: 포토부스 2대 + 퍼스널 컬러 키오스크 1대 + 운영 인력 1명 (프리셋 campus-orientation)
const OT_TOTAL = boothCost(2) + kioskCost(1) + staffCost(1);
// 대학 축제: 포토부스 2대 + 키오스크 1대 + 운영 인력 1명 (2일이면 프리셋 university-festival)
const FEST = (days: number) => boothCost(2, days) + kioskCost(1, days) + staffCost(1, days);
// 밤 공연까지 9시간 운영하면 기본 6시간을 넘는 3시간 × (기기 3대 + 인력 1명)
const NIGHT_HOURS = 9;
const NIGHT_EXTRA = COMMON.extraHourPerDay * (NIGHT_HOURS - COMMON.baseHours) * (2 + 1 + 1);
// AI 향수 만들기 하루 100명 (10ml) — 인원은 운영일 전체 합계, 조향 1팀 출장비는 운영일마다
const PERFUME_FEST = (days: number) => Math.max(PERFUME.minimumCharge, perfumeGuestCost(100 * days, '10ml').amount + PERFUME.teamTravel.seoul * days);
// 어린이날: 타임캡슐 포토부스 2대 + 운영 인력 1명 (프리셋 childrens-day-family)
const FAMILY_TOTAL = boothCost(2) + staffCost(1);
// 졸업식: 졸업 포토부스 2대(졸업 사진 + 타임캡슐, 기본 포함 스타일 2종) + 운영 인력 1명 (프리셋 graduation-ceremony)
const GRAD_TOTAL = boothCost(2) + staffCost(1);
const GRAD_SMALL = boothCost(1) + staffCost(1);
// 진로체험: 미래직업 · 퍼스널컬러 · 캐리커처 키오스크 3대 + 운영 인력 1명 (프리셋 career-experience)
const CAREER = (days: number) => kioskCost(3, days) + staffCost(1, days);
// 과학축제: 타임캡슐 포토부스 2대 + 캐리커처 키오스크 1대 + 운영 인력 1명 (프리셋 science-day)
const SCIENCE = (days: number) => boothCost(2, days) + kioskCost(1, days) + staffCost(1, days);
const SCIENCE_SCHOOL = kioskCost(2) + staffCost(1);
const SCIENCE_MID = boothCost(1) + kioskCost(1) + staffCost(1);

// 1 · 2 · 3일 금액
const DAYS_KO = (cost: (days: number) => number) => [1, 2, 3].map((d): [string, string] => [`${d}일`, man(cost(d))]);
const DAYS_EN = (cost: (days: number) => number) => [1, 2, 3].map((d): [string, string] => [`${d} day${d > 1 ? 's' : ''}`, krw(cost(d))]);

export const SEASON_GUIDES: Insight[] = [
  /* ── 새 학기 · OT · 입학식 · 신입생 환영회 ─────────────────── */
  {
    slug: 'campus-orientation-ai-booth',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.jemulpoLine),
    keywords: ['대학 OT 이벤트 부스', '새내기 OT 이벤트', '새터 이벤트', '신입생 환영회 이벤트', '입학식 포토부스', '신입생 OT 프로그램', '학과 신입생 환영회', '개학 행사 체험 부스', '졸업식 포토부스'],
    ko: {
      title: '새내기 OT·입학식·신입생 환영회 이벤트 부스 — AI 포토부스·키오스크 대여',
      description: `대학 새내기 OT·입학식·학과 신입생 환영회·학교 개학 행사에 AI 포토부스와 AI 키오스크를 장비와 운영 인력까지 함께 보내 드립니다. 키오스크 1대 1일 ${man(KIOSK.firstKiosk)}, 포토부스 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터(VAT 별도), 전국 출장.`,
      blocks: [
        { type: 'p', text: '새 학기 행사는 처음 만난 학생들이 한자리에 모이는 자리입니다. 사진을 찍거나 얼굴을 비추면 결과물이 바로 나오는 AI 체험은 줄을 서는 동안 친구와 결과를 비교하며 이야기할 거리가 되고, 인화 사진과 결과 카드는 첫 학기의 기념품으로 남습니다. 대학 새내기 새로배움터(OT)·입학식·학과 신입생 환영회와 초·중·고 개학·입학 행사에서 운영할 수 있습니다.' },
        { type: 'stats', items: [
          { value: man(KIOSK.firstKiosk), label: '키오스크 1대 1일부터' },
          { value: man(PHOTO_BOOTH.firstBooth), label: `포토부스 1대 1일부터 · 인화 ${PHOTO_BOOTH.printsPerRoll}장 포함` },
          { value: `최대 ${PHOTO_BOOTH.maxBooths}대`, label: '포토부스 동시 운영' },
          { value: `${CUSTOM_DEV.leadDays.brand}일 전`, label: '학교 로고·색 적용 확정 기한' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.jemulpoUse.ko, PIC.ggCard.ko] },
        { type: 'h2', text: '새 학기 행사별 추천 구성' },
        setups('ko', [
          { title: '새내기 새로배움터(OT)', parts: [['booth', 2, 'AI 포토부스 (아이돌 메이크업 등)'], ['kiosk', 1, 'AI 퍼스널 컬러 키오스크'], ['staff', 1]], text: '가져가는 것: 4×6 인화 사진 · 퍼스널 컬러 결과 카드', price: man(OT_TOTAL) },
          { title: '입학식', parts: [['booth', 1], ['staff', 1]], text: '기본 포함 프레임 1종에 학교 이름·입학 연도를 넣습니다. 가져가는 것: 입학 기념 4×6 사진 · QR', price: man(boothCost(1) + staffCost(1)) },
          { title: '학과·단과대 신입생 환영회', parts: [['kiosk', 1, 'AI 미래직업 키오스크'], ['kiosk', 1, 'AI 캐리커처 키오스크'], ['staff', 1]], text: '가져가는 것: 미래 직업 모습이 담긴 진로 카드 · 캐리커처 출력', price: man(kioskCost(2) + staffCost(1)) },
          { title: '초·중·고 개학·입학 행사', parts: [['booth', 1, 'AI 타임캡슐 포토부스'], ['staff', 1]], text: '지금 모습과 10년·20년 뒤 모습을 담습니다. 가져가는 것: 4×6 인화 사진', price: man(boothCost(1) + staffCost(1)) },
          { title: '2월 졸업식', parts: [['booth', 2, 'AI 졸업 포토부스'], ['staff', 1]], text: '학위복과 캠퍼스 정문·도서관·졸업식장 배경으로 만듭니다. 가져가는 것: 졸업 기념 4×6 사진 · QR', price: man(GRAD_TOTAL) },
        ]),
        { type: 'p', text: SETUP_NOTE.ko },
        { type: 'links', items: [
          { text: 'AI 아이돌 메이크업 포토부스', href: '/services/ai-idol-makeup-booth' },
          { text: 'AI 퍼스널 컬러 진단', href: '/services/ai-personal-color' },
          { text: 'AI 미래직업 진단', href: '/services/ai-future-career' },
          { text: 'AI 캐리커처 아티스트', href: '/services/ai-caricature-artist' },
          { text: 'AI 타임캡슐 포토', href: '/services/ai-timecapsule-photo' },
          { text: 'AI 졸업 포토부스', href: '/services/ai-photo-booth' },
        ] },
        { type: 'h2', text: '가격 (VAT 별도, 서울 기준)' },
        corePrices('ko', ['photoBooth', 'rental'], { title: '예: 새내기 OT 1일 · 300명', text: `AI 포토부스 2대 + AI 퍼스널 컬러 키오스크 1대 + 운영 인력 1명 = ${man(OT_TOTAL)}(VAT 별도). 온라인 견적에서 대수·인원·지역을 바꿔 가며 바로 계산할 수 있습니다.` }),
        { type: 'table', head: ['더할 수 있는 것', '금액'], rows: [
          ['같은 행사 키오스크 추가', `대당 ${man(KIOSK.extraKiosk)} (최대 ${KIOSK.maxKiosks}대)`],
          ['같은 행사 포토부스 추가', `대당 ${man(PHOTO_BOOTH.extraBooth)} (최대 ${PHOTO_BOOTH.maxBooths}대)`],
          [`포토부스 인화 추가 (1롤 ${PHOTO_BOOTH.printsPerRoll}장)`, `1롤 ${man(PHOTO_BOOTH.extraPrintRoll)}`],
          ['키오스크 화면에 학교 로고·색 적용', `${man(CUSTOM_DEV.kiosk.brand)} (행사 ${CUSTOM_DEV.leadDays.brand}일 전 확정)`],
          ['학교·행사 전용 AI 스타일', `1종 ${man(CUSTOM_DEV.boothStyle)} (행사 ${CUSTOM_DEV.leadDays.style}일 전 확정)`],
          ['현장 운영 인력', `1인 1일 ${man(COMMON.staffPerDay)}`],
        ] },
        { type: 'h2', text: '인원에 맞춰 대수 정하기' },
        { type: 'ul', items: [
          '예상 인원을 알려 주시면 대기 줄이 길어지지 않게 포토부스·키오스크 대수를 맞춰 드립니다. 300명 규모 OT라면 위 예시처럼 포토부스 2대를 권합니다.',
          '퍼스널 컬러 키오스크는 촬영부터 결과 카드 출력까지 1분 안팎입니다.',
          `한 행사에 포토부스는 최대 ${PHOTO_BOOTH.maxBooths}대, 키오스크는 최대 ${KIOSK.maxKiosks}대까지 운영합니다. 키오스크마다 다른 체험을 넣을 수 있습니다.`,
        ] },
        { type: 'h2', text: '운영 전 확인할 것' },
        { type: 'ul', items: [
          POWER_KO,
          '강당·체육관·리조트 연회장은 콘센트 위치가 멀 수 있어 부스 자리와 함께 미리 확인합니다.',
          '퍼스널 컬러 진단은 조명 색에 영향을 받습니다. 노란 조명이나 색 조명 바로 아래는 피합니다.',
          '프로그램 사이 쉬는 시간에 학생이 몰리기 쉽습니다. 대기 줄이 출입구나 다른 프로그램 동선을 막지 않도록 부스 자리와 줄 설 곳을 도면에서 함께 정합니다.',
          STAFF_KO,
          `기존 체험을 그대로 쓰면 일정과 장비만 맞으면 됩니다. 학교 로고·색 적용은 행사 ${CUSTOM_DEV.leadDays.brand}일 전, 전용 AI 스타일은 ${CUSTOM_DEV.leadDays.style}일 전, 질문·결과 문구를 바꾸려면 ${CUSTOM_DEV.leadDays.content}일 전까지 확정해 주세요.`,
        ] },
        { type: 'callout', title: '2~3월 행사는 1~2월에 정해 두세요', text: `2월 말~3월 초 OT·입학식은 1~2월에 예산과 업체를 정해 두기를 권합니다. ${EQUIPMENT_KO}` },
        { type: 'h2', text: '지방 리조트·수련원 OT — 지역별 운송비 (행사당 1회)' },
        { type: 'table', head: ['지역', '추가 운송비'], rows: travelRowsKo(COMMON.travel) },
        { type: 'p', text: `키오스크만 빌리면 운송비가 더 낮습니다(경상 +${man(KIOSK.travel.gyeongsang)}). 행사 당일 아침 일찍 시작하면 전날 사전 설치(${man(COMMON.setupDayBefore)})를 더할 수 있습니다. ${NO_ISLANDS_KO}` },
        { type: 'h2', text: '대학·청소년 행사 운영 사례' },
        { type: 'gallery', cols: 2, images: [PIC.ggBooths.ko, PIC.jbnuRow.ko] },
        { type: 'links', items: [
          { text: '2026 제물포 팝업 캠퍼스 (인천 상상플랫폼) — 대학 연합 행사, 재능대학교 AI 뷰티 포토부스 무인 운영 (퍼스널 컬러·피부 분석·아이돌 메이크업)', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
          { text: '전북대학교 전공탐색 박람회 — AI 퍼스널컬러·캐리커처·미래직업 웹 체험 3종', href: '/portfolio/jbnu-major-fair-2026' },
          { text: '「19.99」 행사 (수원 광교 GH) — AI 퍼스널컬러 포토부스 2대, 결과 카드 인화', href: '/portfolio/gwanggyo-1999-ai-personal-color-2026' },
          { text: '펀그라운드 별내 — 청소년 공간 상설 AI 포토부스 (퍼스널 컬러·미래 직업 등)', href: '/portfolio/funground-byeollae-photobooth-2026' },
          { text: 'AI 퍼스널 컬러 부스 — 가격·운영 안내', href: '/insights/ai-personal-color-booth' },
          { text: '학교·도서관·청소년 행사 AI 체험 — 진로·퍼스널컬러·캐리커처', href: '/insights/school-library-ai-experience' },
          { text: '5월 대학 축제(대동제) 부스 — 학생회 섭외 안내', href: '/insights/university-festival-ai-booth' },
        ] },
        { type: 'faq', items: [
          { q: 'OT 이벤트 부스 비용은 얼마인가요?', a: `AI 키오스크는 1대 1일 ${man(KIOSK.firstKiosk)}, AI 포토부스는 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터입니다(VAT 별도, 운반·설치 포함). 예를 들어 300명 OT에 포토부스 2대 + 퍼스널 컬러 키오스크 1대 + 운영 인력 1명이면 ${man(OT_TOTAL)}입니다.` },
          { q: '학교 이름이나 입학 연도를 넣을 수 있나요?', a: `포토부스 프레임 1종은 기본으로 행사에 맞춰 디자인합니다. 키오스크 화면에 학교 로고·색을 넣는 작업은 ${man(CUSTOM_DEV.kiosk.brand)}(행사 ${CUSTOM_DEV.leadDays.brand}일 전 확정), 학교 전용 AI 스타일은 1종 ${man(CUSTOM_DEV.boothStyle)}(${CUSTOM_DEV.leadDays.style}일 전 확정)입니다.` },
          { q: '지방 리조트에서 하는 OT에도 오나요?', a: `네, 전국 출장합니다. 지역별 운송비가 행사당 한 번 더해집니다(강원 영동 +${man(COMMON.travel.eastGangwon)}, 경상 +${man(COMMON.travel.gyeongsang)} 등). ${NO_ISLANDS_KO}` },
          { q: '학교·학생회 예산으로 집행하려면 어떤 서류를 받나요?', a: PAPERS_KO },
          { q: '학생 얼굴 사진은 저장되나요?', a: `${PHOTO_PRIVACY_KO} 자세한 내용은 개인정보처리방침에 있습니다.` },
        ] },
        { type: 'cta', text: '새 학기 행사 견적 바로 보기', href: '/quote?preset=campus-orientation' },
      ],
    },
    en: {
      title: 'Freshman Orientation and Welcome Event Booths — AI Photo Booth and Kiosk Rental in Korea',
      description: `AI photo booths and kiosks for university orientation, entrance ceremonies, department welcome parties and school opening events, delivered with equipment and staff. From ${krw(KIOSK.firstKiosk)} per kiosk or ${krw(PHOTO_BOOTH.firstBooth)} per booth per day (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'New students meet for the first time at orientation. An AI experience that hands back a print or result card on the spot gives them something to compare while they wait and a keepsake from their first term.' },
        { type: 'stats', items: [
          { value: krw(KIOSK.firstKiosk), label: 'Per kiosk per day, from' },
          { value: krw(PHOTO_BOOTH.firstBooth), label: `Per booth per day, ${PHOTO_BOOTH.printsPerRoll} prints included` },
          { value: `Up to ${PHOTO_BOOTH.maxBooths}`, label: 'Photo booths at once' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.jemulpoUse.en, PIC.ggCard.en] },
        { type: 'h2', text: 'Prices (excl. VAT, Seoul)' },
        corePrices('en', ['photoBooth', 'rental']),
        setups('en', [{ title: "Example: one-day orientation, 300 students", parts: [['booth', 2], ['kiosk', 1, 'AI personal color kiosk'], ['staff', 1]], text: SETUP_NOTE.en, price: krw(OT_TOTAL) }]),
        { type: 'p', text: `School logo and colors on the kiosk screen: ${krw(CUSTOM_DEV.kiosk.brand)}, confirmed ${CUSTOM_DEV.leadDays.brand} days ahead. ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'h2', text: 'Recent work' },
        { type: 'links', items: [
          { text: '2026 Jemulpo Pop-up Campus — unattended AI beauty photo booth for JEI University', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
          { text: 'Jeonbuk National University major fair — three AI web experiences', href: '/portfolio/jbnu-major-fair-2026' },
          { text: '"19.99" (Gwanggyo, Suwon) — two AI personal color booths', href: '/portfolio/gwanggyo-1999-ai-personal-color-2026' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=campus-orientation' },
      ],
    },
  },

  /* ── 대학 축제 (5월 대동제) · 총학생회 · 학생회 섭외 ──────────
     festival-experience-booth(지역축제·과학축제 전반)와 겹치지 않게, 학생회가 정할 것(기간·밤 운영·학교 이름·집행 서류)에 맞춘다. */
  {
    slug: 'university-festival-ai-booth',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.campusStaged),
    keywords: ['대학 축제 부스 업체', '대동제 부스', '대학 축제 이벤트 부스', '대학 축제 포토부스', '총학생회 축제 부스 섭외', '학생회 축제 이벤트', '대학 축제 체험 부스', '축제 기획단 부스', '대학 축제 퍼스널컬러'],
    ko: {
      title: '대학 축제(대동제) 이벤트 부스 — 총학생회·학생회 섭외용 AI 포토부스·키오스크 안내',
      description: `5월 대동제·가을 축제에 총학생회·단과대 학생회·축제기획단이 섭외하는 AI 체험 부스. 학교 이름을 넣은 AI 포토부스, 퍼스널 컬러·연예인 닮은꼴 키오스크, AI 향수 만들기를 운영 인력까지 함께 보냅니다. 축제 2일 포토부스 1대 ${man(boothCost(1, 2))}부터(VAT 별도).`,
      blocks: [
        { type: 'p', text: '대학 축제 부스는 학과 주점·푸드트럭·공연 사이에서 학생들이 잠깐 들러 즐기고 무언가를 들고 가는 자리입니다. 총학생회·단과대 학생회·축제기획단이 부스를 섭외할 때 묻는 것 — 며칠·몇 시간에 얼마인지, 학교 이름을 넣을 수 있는지, 밤 공연 시간까지 돌릴 수 있는지, 학생회 예산 집행 서류 — 을 한곳에 모았습니다. 지역축제·과학축제 전반은 「축제 체험 부스 운영」 글에 따로 정리했습니다.' },
        { type: 'stats', items: [
          { value: man(boothCost(1, 2)), label: '포토부스 1대 · 축제 2일' },
          { value: man(kioskCost(1, 2)), label: '키오스크 1대 · 축제 2일' },
          { value: `${PHOTO_BOOTH.maxBooths}대 · ${KIOSK.maxKiosks}대`, label: '포토부스 · 키오스크 최대 동시 운영' },
          { value: man(COMMON.extraHourPerDay), label: `기본 ${COMMON.baseHours}시간을 넘는 시간당 (기기·인력마다)` },
        ] },
        { type: 'h2', text: '대학 축제에서 많이 고르는 체험' },
        { type: 'programs', items: [
          { href: '/services/ai-idol-makeup-booth', name: 'AI 아이돌 메이크업', device: 'AI 포토부스', text: '사진을 찍으면 AI가 아이돌 메이크업과 무대·화보·앨범 배경으로 새로 그려 인화합니다.', takeHome: '4×6 인화 사진 · QR', image: PIC.exIdol.ko },
          { href: '/services/ai-fortune-robot', name: 'AI 사주·관상', device: 'AI 포토부스', text: '생년월일을 넣거나 얼굴을 찍으면 AI가 풀이를 만들어 사진에 담아 인화합니다.', takeHome: '풀이를 담은 4×6 사진 · QR', image: PIC.exFortune.ko },
          { href: '/services/ai-personal-color', name: 'AI 퍼스널 컬러', device: 'AI 키오스크', text: '카메라로 얼굴을 비추면 봄웜·여름쿨·가을웜·겨울쿨 중 하나로 진단합니다. 촬영부터 결과 카드까지 1분 안팎입니다.', takeHome: '퍼스널 컬러 결과 카드', image: PIC.exColor.ko },
          { href: '/services/ai-celeb-lookalike', name: 'AI 연예인 닮은꼴', device: 'AI 키오스크', text: 'AI가 얼굴을 분석해 닮은 연예인을 찾아 비교 이미지를 만듭니다.', takeHome: '영수증형 결과지 · QR', image: PIC.exCeleb.ko },
          { href: '/services/ai-scent-soulmate', name: 'AI 향수 만들기', device: '조향 테이블', text: `AI가 추천한 향으로 조향사와 함께 향수를 만듭니다. 조향 1팀이 시간당 최대 ${PERFUME.guestsPerTeamHour}명을 맡습니다.`, takeHome: '내 향수 10ml', image: PIC.exScent.ko },
        ] },
        { type: 'h2', text: '축제 기간별 예시 금액 (서울, 1일 6시간, VAT 별도)' },
        setups('ko', [
          { title: '포토부스 1대로 시작', parts: [['booth', 1], ['staff', 1]], price: DAYS_KO((d) => boothCost(1, d) + staffCost(1, d)), note: 'VAT 별도 · 서울' },
          { title: '키오스크로 두 가지 체험', parts: [['kiosk', 1, 'AI 퍼스널 컬러 키오스크'], ['kiosk', 1, 'AI 닮은꼴 키오스크'], ['staff', 1]], price: DAYS_KO((d) => kioskCost(2, d) + staffCost(1, d)), note: 'VAT 별도 · 서울' },
          { title: '방문객이 많은 축제', parts: [['booth', 2], ['kiosk', 1], ['staff', 1]], price: DAYS_KO(FEST), note: 'VAT 별도 · 서울' },
          { title: 'AI 향수 만들기 하루 100명 (10ml)', parts: [['perfume', 1]], price: DAYS_KO(PERFUME_FEST), note: 'VAT 별도 · 서울' },
        ]),
        { type: 'p', text: SETUP_NOTE.ko },
        { type: 'p', text: `운영일을 더할 때마다 포토부스는 대당 ${man(PHOTO_BOOTH.extraDayPerBooth)}, 키오스크는 대당 ${man(KIOSK.extraDayPerKiosk)}이 더해지고, AI 향수 만들기는 인원 구간별 1인 단가(하루 100명이면 10ml ${man(perfumeTierFor(100).unit['10ml'])}부터)에 조향 팀 출장비가 운영일마다 더해집니다. 온라인 견적에서 축제 기간과 인원을 넣으면 바로 계산됩니다.` },
        { type: 'h2', text: '밤 공연 시간까지 운영하려면' },
        { type: 'p', text: `1일 기본 운영은 ${COMMON.baseHours}시간이고, 넘는 시간은 기기 1대·인력 1명마다 시간당 ${man(COMMON.extraHourPerDay)}입니다. 예: 포토부스 2대 + 키오스크 1대 + 운영 인력 1명으로 낮부터 밤까지 ${NIGHT_HOURS}시간 운영하면 하루 ${man(NIGHT_EXTRA)}이 더해집니다.` },
        { type: 'figure', image: PIC.swLine.ko },
        { type: 'h2', text: '학생회가 섭외 전에 정할 것' },
        { type: 'ul', items: [
          '자리: 야외 천막 부스인지 건물 로비인지 정합니다. 비와 직사광선을 피할 수 있는 천막·실내에 설치하고, 천막과 테이블을 누가 준비할지는 상담 때 함께 정합니다.',
          POWER_KO,
          '대수: 예상 방문객 수를 알려 주시면 대기 줄이 길어지지 않게 대수를 맞춰 드립니다. 방문객이 많은 축제는 포토부스와 키오스크를 나눠 두면 한 곳에 줄이 몰리지 않습니다.',
          `인화지: 포토부스는 대당 ${PHOTO_BOOTH.printsPerRoll}장(1롤)이 기본이고 1롤씩 ${man(PHOTO_BOOTH.extraPrintRoll)}에 더할 수 있습니다.`,
          '운영 시간: 낮 시간만인지, 밤 공연까지인지 정합니다 (위 연장 운영 금액 참고).',
          `학교 이름·축제 이름: 포토부스 프레임 1종은 기본 포함입니다. 키오스크 화면 로고·색은 ${man(CUSTOM_DEV.kiosk.brand)}(${CUSTOM_DEV.leadDays.brand}일 전 확정), 축제 전용 AI 스타일은 1종 ${man(CUSTOM_DEV.boothStyle)}(${CUSTOM_DEV.leadDays.style}일 전), 촬영 흐름·화면 커스텀은 ${man(CUSTOM_DEV.booth.flow)}(${CUSTOM_DEV.leadDays.flow}일 전)입니다.`,
          `설치: 축제 첫날 오전에 바로 열어야 하면 전날 사전 설치(${man(COMMON.setupDayBefore)})를 더합니다.`,
        ] },
        { type: 'callout', title: '5월 대동제는 3~4월에 정해 두세요', text: `5월 축제는 3~4월에 예산과 업체를 정해 두기를 권합니다. ${EQUIPMENT_KO} 학교 전용 화면·스타일을 만들려면 확정 기한(위)도 함께 챙겨 주세요.` },
        { type: 'h2', text: '대학 행사 운영 사례' },
        { type: 'gallery', images: [PIC.jemulpoLine.ko, PIC.ggLine.ko, PIC.ansanTent.ko] },
        { type: 'links', items: [
          { text: '2026 제물포 팝업 캠퍼스 (인천 상상플랫폼) — 대학 연합 행사, 재능대학교 AI 뷰티 포토부스 무인 운영', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
          { text: '전북대학교 전공탐색 박람회 — AI 퍼스널컬러·캐리커처·미래직업 웹 체험 3종', href: '/portfolio/jbnu-major-fair-2026' },
          { text: '중앙대학교 성년의 날 — 향수 기념품과 단상자·포토카드·스티커 제작', href: '/portfolio/chungang-coming-of-age-perfume-2023' },
          { text: '2026 안산사이언스밸리 과학축제 (한양대 ERICA) — 텐트 부스 AI 포토부스', href: '/portfolio/ansan-science-festival-2026' },
          { text: 'K-WAVE DANCE FESTIVAL 2026 (서울 이태원) — K-POP 아이돌 컨셉 AI 포토부스·AI 조향사, 4개 언어 운영', href: '/portfolio/kwave-dance-festival-2026' },
          { text: '2026 소원성취페스타 (금천 오미생태공원) — 공원 정자에 설치한 한복 AI 사주 포토부스', href: '/portfolio/sowon-festa-saju-photobooth-2026' },
          { text: '축제 체험 부스 운영 — 지역축제·과학축제 전반 안내', href: '/insights/festival-experience-booth' },
        ] },
        { type: 'faq', items: [
          { q: '대학 축제 부스 비용은 얼마인가요?', a: `AI 키오스크는 1대 1일 ${man(KIOSK.firstKiosk)}, AI 포토부스는 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터이고 AI 향수 만들기는 ${man(PERFUME.minimumCharge)}부터입니다(VAT 별도). 2일 축제에 포토부스 2대 + 키오스크 1대 + 운영 인력 1명이면 ${man(FEST(2))}입니다.` },
          { q: '축제 2~3일 내내 운영할 수 있나요?', a: `네. 운영일을 더할 때마다 포토부스는 대당 ${man(PHOTO_BOOTH.extraDayPerBooth)}, 키오스크는 대당 ${man(KIOSK.extraDayPerKiosk)}, 운영 인력은 1인 ${man(COMMON.staffPerDay)}이 더해집니다.` },
          { q: '밤 공연 시간까지 운영할 수 있나요?', a: `네. 1일 기본 ${COMMON.baseHours}시간을 넘는 시간은 기기 1대·인력 1명마다 시간당 ${man(COMMON.extraHourPerDay)}입니다. 온라인 견적에서 하루 운영 시간을 늘리면 자동으로 계산됩니다.` },
          { q: '학생회 예산으로 집행하려면 서류가 필요해요.', a: PAPERS_KO },
          { q: '지방 캠퍼스 축제도 가나요?', a: `네, 전국 출장합니다. 운송비가 행사당 한 번 더해집니다(경상 +${man(COMMON.travel.gyeongsang)}, 키오스크만이면 +${man(KIOSK.travel.gyeongsang)}). ${NO_ISLANDS_KO}` },
        ] },
        { type: 'cta', text: '대학 축제 부스 견적 바로 보기', href: '/quote?preset=university-festival' },
      ],
    },
    en: {
      title: 'University Festival Booths in Korea — AI Photo Booths and Kiosks for Student Councils',
      description: `AI photo booths, personal color and lookalike kiosks and AI perfume making for spring and autumn campus festivals, booked by student councils and festival committees. From ${krw(boothCost(1, 2))} for one photo booth over a two-day festival (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'Campus festival booths sit between department pubs, food trucks and concerts: students drop by for a few minutes and leave with something in hand. This page answers what student councils ask before booking — cost per day, school branding, night hours and paperwork.' },
        { type: 'h2', text: 'Example prices (Seoul, 6 hours a day, excl. VAT)' },
        setups('en', [
          { title: 'Start with one photo booth', parts: [['booth', 1], ['staff', 1]], price: DAYS_EN((d) => boothCost(1, d) + staffCost(1, d)), note: 'excl. VAT · Seoul' },
          { title: 'For busier festivals', parts: [['booth', 2], ['kiosk', 1], ['staff', 1]], price: DAYS_EN(FEST), note: 'excl. VAT · Seoul' },
        ]),
        { type: 'p', text: SETUP_NOTE.en },
        { type: 'p', text: `Hours beyond ${COMMON.baseHours} a day cost ${krw(COMMON.extraHourPerDay)} per device or staff member per hour. Book May festivals in March or April: we own ${PHOTO_BOOTH.maxBooths} photo booths and ${KIOSK.maxKiosks} kiosks. ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'gallery', images: [PIC.jemulpoLine.en, PIC.ggLine.en, PIC.ansanTent.en] },
        { type: 'links', items: [
          { text: '2026 Jemulpo Pop-up Campus — unattended AI beauty photo booth for JEI University', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
          { text: 'Ansan Science Valley Science Festival 2026 (Hanyang University ERICA) — AI photo booth in a tent', href: '/portfolio/ansan-science-festival-2026' },
          { text: 'Festival experience booths — local and science festivals', href: '/insights/festival-experience-booth' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=university-festival' },
      ],
    },
  },

  /* ── 어린이날 · 가정의 달 가족 행사 ───────────────────────── */
  {
    slug: 'childrens-day-family-ai-experience',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.ansanFamily),
    keywords: ['어린이날 행사 체험 부스', '어린이날 행사 프로그램', '어린이날 이벤트', '가정의 달 행사', '가족 축제 체험 프로그램', '가족 체험 부스', '과학축제 체험 부스', '가족사진 포토부스', '지자체 어린이날 행사'],
    ko: {
      title: '어린이날·가정의 달 가족 행사 체험 부스 — AI 가족 타임캡슐 포토부스·키오스크·향수 만들기',
      description: `지자체·공공기관 어린이날 행사, 가정의 달 가족 축제, 과학축제에 가족이 함께 찍고 결과물을 가져가는 AI 체험 부스를 운영 인력까지 함께 보내 드립니다. 포토부스 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}, 키오스크 1대 1일 ${man(KIOSK.firstKiosk)}부터(VAT 별도), 전국 출장.`,
      blocks: [
        { type: 'p', text: '어린이날·가정의 달 행사에는 아이와 부모가 함께 참여하고 결과물을 함께 들고 가는 체험이 잘 맞습니다. 2026 안산사이언스밸리 과학축제에서는 가족사진 한 장으로 10년·20년·30년 뒤 모습을 만들어 네 컷으로 인화해 드렸습니다.' },
        { type: 'stats', items: [
          { value: man(PHOTO_BOOTH.firstBooth), label: `포토부스 1대 1일부터 · 인화 ${PHOTO_BOOTH.printsPerRoll}장 포함` },
          { value: man(KIOSK.firstKiosk), label: '키오스크 1대 1일부터' },
          { value: `최대 ${PHOTO_BOOTH.maxBooths}대`, label: '포토부스 동시 운영' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.ansanTent.ko, PIC.exFamily.ko] },
        { type: 'h2', text: '가족 행사에 맞는 체험' },
        { type: 'table', head: ['체험', '가족이 하는 것 → 가져가는 것', '시작가 (VAT 별도, 1일)'], rows: [
          ['AI 타임캡슐 포토', '함께 사진을 찍습니다 → 지금 모습과 10년·20년 뒤 모습을 그린 4×6 사진', `포토부스 1대 ${man(PHOTO_BOOTH.firstBooth)}`],
          ['AI 미래 가족 상상', '두 사람이 함께 찍습니다 → AI가 그린 미래 가족 사진', `포토부스 1대 ${man(PHOTO_BOOTH.firstBooth)}`],
          ['AI 캐리커처', '사진을 찍고 화풍을 고릅니다 → 캐리커처 출력', `키오스크 1대 ${man(KIOSK.firstKiosk)}`],
          ['AI 미래직업 진단', '적성 질문에 답합니다 → 미래 직업 모습이 담긴 진로 카드', `키오스크 1대 ${man(KIOSK.firstKiosk)}`],
          ['AI 향수 만들기', 'AI가 고른 향으로 조향사와 향수를 만듭니다 → 내 향수 10ml', `${man(PERFUME.minimumCharge)}부터 (${PERFUME.minGuests}명~)`],
        ] },
        { type: 'p', text: '안산 과학축제의 타임캡슐 포토부스는 가족사진 한 장으로 30년 뒤까지 네 컷 띠지로 인화하도록 행사에 맞춰 만들었습니다. 은평구 AI 페스티벌에서는 초등학생부터 청소년과 가족이 키오스크로 AI 분석을 받고 맞춤 향수를 만들어 갔습니다.' },
        { type: 'links', items: [
          { text: 'AI 타임캡슐 포토', href: '/services/ai-timecapsule-photo' },
          { text: 'AI 미래 가족 상상', href: '/services/ai-future-family' },
          { text: 'AI 캐리커처 아티스트', href: '/services/ai-caricature-artist' },
          { text: 'AI 미래직업 진단', href: '/services/ai-future-career' },
          { text: 'AI 향수 만들기 체험 — 비용·진행 안내', href: '/insights/event-ai-perfume-experience' },
        ] },
        { type: 'h2', text: '가격 (VAT 별도, 서울 기준)' },
        corePrices('ko', ['photoBooth', 'rental', 'acscent']),
        setups('ko', [{ title: '예: 어린이날 1일 · 300명', parts: [['booth', 2, 'AI 타임캡슐 포토부스'], ['staff', 1]], text: `캐리커처 키오스크 1대를 더하면 ${man(FAMILY_TOTAL + KIOSK.firstKiosk)}입니다. ${SETUP_NOTE.ko}`, price: man(FAMILY_TOTAL) }]),
        { type: 'h2', text: '하루에 몇 명까지 받을 수 있나요' },
        { type: 'ul', items: [
          '예상 방문객 수를 알려 주시면 대기 줄이 길어지지 않게 대수를 맞춰 드립니다.',
          `인화지는 포토부스 대당 ${PHOTO_BOOTH.printsPerRoll}장(1롤)이 기본이고, 1롤씩 ${man(PHOTO_BOOTH.extraPrintRoll)}에 더할 수 있습니다.`,
          `AI 향수 만들기는 조향 1팀(조향사 1명 + 보조 1명)이 시간당 최대 ${PERFUME.guestsPerTeamHour}명을 맡고, 인원에 맞춰 팀을 늘립니다.`,
          `어린이날처럼 행사가 하루에 몰리는 날은 장비가 먼저 마감될 수 있습니다. 한 행사에 포토부스는 최대 ${PHOTO_BOOTH.maxBooths}대, 키오스크는 최대 ${KIOSK.maxKiosks}대까지 운영합니다.`,
        ] },
        { type: 'h2', text: '운영 전 확인할 것' },
        { type: 'ul', items: [
          '야외 행사는 비와 직사광선을 피할 수 있는 천막·정자·실내 공간에 설치합니다. 천막과 테이블을 누가 준비할지는 상담 때 함께 정합니다.',
          POWER_KO,
          '키가 작은 어린이는 카메라 높이에 맞춰 설 수 있도록 부스 앞 공간을 함께 정합니다.',
          '대기 줄이 무대나 다른 체험 부스 동선을 막지 않도록 자리를 도면에서 함께 정합니다.',
          `${PHOTO_PRIVACY_KO} 행사 현장 부스 사진의 보관 기간과 파기 방법은 주최 측과 협의해 계약서에 명시하고, 현장에서 참가자에게 안내합니다.`,
          STAFF_KO,
          `기관 로고나 행사 이름을 넣으려면 키오스크 화면 로고·색은 행사 ${CUSTOM_DEV.leadDays.brand}일 전(${man(CUSTOM_DEV.kiosk.brand)}), 행사 전용 AI 스타일은 ${CUSTOM_DEV.leadDays.style}일 전(1종 ${man(CUSTOM_DEV.boothStyle)})까지 확정합니다. 포토부스 프레임 1종은 기본 포함입니다.`,
        ] },
        { type: 'figure', image: PIC.jemulpoKid.ko },
        { type: 'callout', title: '5월 행사는 3~4월에 정해 두세요', text: `어린이날·가정의 달 행사는 3~4월에 예산과 업체를 정해 두기를 권합니다. ${EQUIPMENT_KO}` },
        { type: 'h2', text: '전국 출장 — 지역별 운송비 (행사당 1회)' },
        { type: 'table', head: ['지역', '추가 운송비'], rows: travelRowsKo(COMMON.travel) },
        { type: 'p', text: `키오스크만 빌리면 운송비가 더 낮습니다(경상 +${man(KIOSK.travel.gyeongsang)}). AI 향수 만들기는 조향 팀 출장비가 따로 있습니다. ${NO_ISLANDS_KO}` },
        { type: 'h2', text: '가족·어린이 행사 운영 사례' },
        { type: 'gallery', images: [PIC.ansanFamily.ko, PIC.epFamily.ko, PIC.housingFamily.ko, PIC.epKids.ko] },
        { type: 'links', items: [
          { text: '2026 안산사이언스밸리 과학축제 (한양대 ERICA) — 가족 타임캡슐 AI 포토부스', href: '/portfolio/ansan-science-festival-2026' },
          { text: '은평구진로직업체험지원센터 AI 페스티벌 2026 — AI 조향사·퍼스널컬러·타로 부스 3종, 맞춤 향수 100인분', href: '/portfolio/eunpyeong-ai-festival-2026' },
          { text: '2026 대한민국 주거복지 FESTA (서울 양재 aT센터) — 가족의 미래를 그리는 AI 포토부스·AI 토정비결 로봇·AI 조향사', href: '/portfolio/korea-housing-welfare-festa-2026' },
          { text: '평택 AI 페스타 2026 (평택아트센터) — AI 포토부스·미래가족 상상 등 체험 4종', href: '/portfolio/pyeongtaek-ai-festa-2026' },
          { text: '2026 소원성취페스타 (금천 오미생태공원) — 공원 정자에 설치한 AI 사주 포토부스', href: '/portfolio/sowon-festa-saju-photobooth-2026' },
          { text: '축제 체험 부스 운영 — 지역축제·과학축제 안내', href: '/insights/festival-experience-booth' },
          { text: '학교·도서관·청소년 행사 AI 체험', href: '/insights/school-library-ai-experience' },
        ] },
        { type: 'faq', items: [
          { q: '어린이날 행사 체험 부스 비용은 얼마인가요?', a: `AI 포토부스는 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}, AI 키오스크는 1대 1일 ${man(KIOSK.firstKiosk)}부터이고 AI 향수 만들기는 ${man(PERFUME.minimumCharge)}부터입니다(VAT 별도). 예를 들어 타임캡슐 포토부스 2대 + 운영 인력 1명이면 ${man(FAMILY_TOTAL)}입니다.` },
          { q: '어린이도 할 수 있나요?', a: '네. 은평구 AI 페스티벌에서는 초등학생부터 청소년과 가족이 키오스크로 AI 분석을 받고 맞춤 향수를 만들어 갔고, 안산 과학축제에서는 가족사진으로 10년·20년·30년 뒤 모습을 만들었습니다.' },
          { q: '아이 사진은 저장되나요?', a: `${PHOTO_PRIVACY_KO} 행사 현장 부스 사진의 보관 기간과 파기 방법은 주최 측과 협의해 계약서에 명시하고, 현장에서 참가자에게 안내합니다.` },
          { q: '구청·공공기관 행사라 서류가 필요해요.', a: PAPERS_KO },
          { q: '지방 행사도 되나요?', a: `네, 전국 출장합니다. 운송비가 행사당 한 번 더해집니다(경상 +${man(COMMON.travel.gyeongsang)}, 키오스크만이면 +${man(KIOSK.travel.gyeongsang)}). ${NO_ISLANDS_KO}` },
        ] },
        { type: 'cta', text: '가족 행사 견적 바로 보기', href: '/quote?preset=childrens-day-family' },
      ],
    },
    en: {
      title: "Children's Day and Family Festival Booths in Korea — AI Family Time-Capsule Photo Booth",
      description: `AI experiences that families do together and take home, for Children's Day events, family festivals and science festivals. From ${krw(PHOTO_BOOTH.firstBooth)} per photo booth or ${krw(KIOSK.firstKiosk)} per kiosk per day (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'At the Ansan Science Valley Science Festival 2026, families turned one photo into four frames showing themselves today and 10, 20 and 30 years later.' },
        { type: 'stats', items: [
          { value: '4 frames', label: 'Printed family photo: now, +10, +20, +30 years' },
          { value: krw(PHOTO_BOOTH.firstBooth), label: 'Per photo booth per day, from' },
          { value: krw(KIOSK.firstKiosk), label: 'Per kiosk per day, from' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.ansanTent.en, PIC.exFamily.en] },
        { type: 'h2', text: 'Prices (excl. VAT, Seoul)' },
        corePrices('en', ['photoBooth', 'rental', 'acscent']),
        setups('en', [{ title: "Example: one-day Children's Day event", parts: [['booth', 2, 'AI time-capsule photo booth'], ['staff', 1]], text: SETUP_NOTE.en, price: krw(FAMILY_TOTAL) }]),
        { type: 'p', text: `Book May events in March or April: we own ${PHOTO_BOOTH.maxBooths} photo booths and ${KIOSK.maxKiosks} kiosks. Photos are used only to make the result, not for face recognition or AI training. ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'links', items: [
          { text: 'Ansan Science Valley Science Festival 2026 — family time-capsule AI photo booth', href: '/portfolio/ansan-science-festival-2026' },
          { text: 'Eunpyeong AI Festival 2026 — three AI booths, 100 custom perfumes', href: '/portfolio/eunpyeong-ai-festival-2026' },
          { text: 'Korea Housing Welfare Festa 2026 — AI future-family photo booth, AI fortune robot, AI perfumer', href: '/portfolio/korea-housing-welfare-festa-2026' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=childrens-day-family' },
      ],
    },
  },

  /* ── 졸업식 포토존 · 포토부스 (1~2월) ───────────────────────
     졸업식 실제 운영 사진이 없어 사진은 콘셉트 이미지 · 프로그램 화면(staged)과 다른 학교·대학 행사 사진만 쓴다. */
  {
    slug: 'graduation-ai-photo-booth',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.gradBooth),
    keywords: ['졸업식포토존', '졸업식 포토존', '졸업포토존', '졸업식포토존대여', '졸업식 포토존 대여', '졸업식포토월', '졸업식포토부스', '졸업식 포토부스 대여', '졸업 포토부스', 'AI 졸업사진', '학위수여식 포토부스', '유치원 졸업식 포토존'],
    ko: {
      title: '졸업식 포토존·포토부스 대여 — AI 졸업 포토부스 (대학 학위수여식·초중고·유치원 졸업식)',
      description: `졸업식 포토존으로 쓰는 AI 졸업 포토부스. 사진을 찍으면 AI가 학위복과 캠퍼스 정문·도서관·졸업식장 배경을 입힌 졸업 사진을 만들어 바로 인화합니다. 대학 학위수여식과 초·중·고·유치원 졸업식에 장비와 운영 인력까지 보내 드립니다. 포토부스 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터(VAT 별도), 전국 출장.`,
      blocks: [
        { type: 'p', text: '졸업식 날 포토존은 졸업생과 가족이 식 전후로 오래 머무는 곳입니다. AI 졸업 포토부스는 부스 앞에서 사진을 찍으면 AI가 학사모·학위복과 졸업 배경을 입혀 졸업 사진을 새로 만들고, 그 자리에서 4×6 사진으로 인화합니다. 정장이나 교복 차림 그대로 찍어도 학위복 차림의 사진이 나오고, QR로 휴대폰에도 저장합니다.' },
        { type: 'stats', items: [
          { value: man(PHOTO_BOOTH.firstBooth), label: `포토부스 1대 1일부터 · 인화 ${PHOTO_BOOTH.printsPerRoll}장 포함` },
          { value: '학위복 4종', label: '캠퍼스 정문·도서관·졸업식장 배경' },
          { value: `최대 ${PHOTO_BOOTH.maxBooths}대`, label: '포토부스 동시 운영' },
          { value: `약 ${DEVICE.setupHours}시간`, label: '기기 1대 설치 · 현장 테스트 포함' },
        ] },
        { type: 'h2', text: '촬영부터 인화까지' },
        { type: 'steps', items: [
          { title: '촬영', text: '부스 카메라 앞에 서면 화면 속 길잡이의 안내에 따라 사진을 찍습니다.', image: PIC.gradStart.ko },
          { title: '가운·배경·프레임 고르기', text: '학위복 4종과 캠퍼스 정문·도서관·졸업식장 배경, 졸업 앨범·꽃 프레임 가운데서 고릅니다.', image: PIC.gradPick.ko },
          { title: '인화 · QR', text: '졸업 사진이 4×6으로 바로 인화되고, QR로 휴대폰에도 저장합니다.', image: PIC.gradPrint.ko },
        ] },
        { type: 'h2', text: '졸업식별 추천 구성' },
        setups('ko', [
          { title: '대학 학위수여식', parts: [['booth', 2, 'AI 졸업 포토부스'], ['staff', 1]], text: '졸업생·가족 수에 맞춰 1~3대. 단과대별 학위수여식이 이어지면 여러 날 운영합니다. 가져가는 것: 학위복 졸업 사진 4×6 · QR', price: man(GRAD_TOTAL) },
          { title: '초·중·고 졸업식', parts: [['booth', 1, 'AI 졸업 + 타임캡슐 포토부스'], ['staff', 1]], text: `포토부스 1대에 AI 스타일 ${PHOTO_BOOTH.includedStyles}종이 기본 포함이라 두 체험을 함께 넣을 수 있습니다. 가져가는 것: 졸업 사진 · 지금과 10년·20년 뒤 모습 4×6`, price: man(GRAD_SMALL) },
          { title: '유치원 졸업식', parts: [['booth', 1, 'AI 졸업 포토부스'], ['staff', 1]], text: '식 전후로 아이와 가족이 찍고 바로 인화합니다. 가져가는 것: 졸업 사진 4×6 · QR', price: man(GRAD_SMALL) },
          { title: '졸업 전시·학교 축제·동문 행사', parts: [['booth', 1, 'AI 졸업 또는 타임캡슐 포토부스'], ['staff', 1]], text: '가져가는 것: 4×6 인화 사진 · QR', price: man(GRAD_SMALL) },
        ]),
        { type: 'p', text: SETUP_NOTE.ko },
        { type: 'links', items: [
          { text: 'AI 졸업 포토부스', href: '/services/ai-photo-booth' },
          { text: 'AI 타임캡슐 포토', href: '/services/ai-timecapsule-photo' },
          { text: 'AI 포토부스 대여 — 가격·운영 안내', href: '/insights/ai-photo-booth-rental' },
        ] },
        { type: 'h2', text: '포토월 포토존과 무엇이 다른가요' },
        { type: 'p', text: '현수막·풍선 포토월은 배경 앞에서 각자 휴대폰으로 찍는 방식입니다. AI 졸업 포토부스는 찍은 사진을 AI가 학위복 차림의 졸업 사진으로 새로 만들어 그 자리에서 인화해 주므로, 졸업생과 가족이 사진을 손에 들고 돌아갑니다. 학교 이름과 졸업 연도를 넣은 프레임 1종은 기본으로 행사에 맞춰 디자인합니다.' },
        { type: 'h2', text: '가격 (VAT 별도, 서울 기준)' },
        corePrices('ko', ['photoBooth'], { title: '예: 졸업식 1일 · 졸업생과 가족 300명', text: `AI 졸업 포토부스 2대 + 운영 인력 1명 = ${man(GRAD_TOTAL)}(VAT 별도). 졸업생이 적은 유치원·초등학교 졸업식은 포토부스 1대 + 운영 인력 1명 ${man(GRAD_SMALL)}부터 시작해 예상 인원에 맞춰 대수를 정합니다.` }),
        { type: 'table', head: ['더할 수 있는 것', '금액'], rows: [
          ['같은 행사 포토부스 추가', `대당 ${man(PHOTO_BOOTH.extraBooth)} (최대 ${PHOTO_BOOTH.maxBooths}대)`],
          ['학위수여식이 이틀 이상', `운영일마다 포토부스 대당 ${man(PHOTO_BOOTH.extraDayPerBooth)}`],
          [`인화 추가 (1롤 ${PHOTO_BOOTH.printsPerRoll}장)`, `1롤 ${man(PHOTO_BOOTH.extraPrintRoll)}`],
          ['학교 전용 AI 스타일 (참고 이미지 기반)', `1종 ${man(CUSTOM_DEV.boothStyle)} (행사 ${CUSTOM_DEV.leadDays.style}일 전 확정)`],
          ['촬영 흐름·화면 커스텀', `${man(CUSTOM_DEV.booth.flow)} (행사 ${CUSTOM_DEV.leadDays.flow}일 전 확정)`],
          ['현장 운영 인력', `1인 1일 ${man(COMMON.staffPerDay)}`],
          ['전날 사전 설치', man(COMMON.setupDayBefore)],
        ] },
        { type: 'h2', text: '인원에 맞춰 대수 정하기' },
        { type: 'ul', items: [
          '졸업생과 가족 수, 운영 시간을 알려 주시면 대기 줄이 길어지지 않게 포토부스 대수를 맞춰 드립니다.',
          '졸업식은 식이 끝난 직후에 사람이 한꺼번에 몰립니다. 식 전에도 찍을 수 있도록 입장 동선 가까이에 부스를 두기를 권합니다.',
          `인화지는 포토부스 대당 ${PHOTO_BOOTH.printsPerRoll}장(1롤)이 기본이고, 1롤씩 ${man(PHOTO_BOOTH.extraPrintRoll)}에 더할 수 있습니다.`,
          `한 행사에 포토부스는 최대 ${PHOTO_BOOTH.maxBooths}대까지 운영합니다.`,
        ] },
        { type: 'h2', text: '운영 전 확인할 것' },
        { type: 'ul', items: [
          DEVICE_SPACE_KO,
          DEVICE_POWER_KO,
          `${DEVICE_SETUP_KO} 졸업식 시작 전에 설치를 마치도록 도착 시간을 정하고, 이른 아침 졸업식이면 전날 사전 설치(${man(COMMON.setupDayBefore)})를 더할 수 있습니다.`,
          '체육관·강당은 콘센트 위치가 멀 수 있어 부스 자리와 함께 미리 확인합니다. 야외 교정에 둘 때는 비와 직사광선을 피할 수 있는 천막 안에 설치합니다.',
          STAFF_KO,
          `학교 이름·졸업 연도를 넣은 프레임 1종은 기본 포함입니다. 학교 전용 AI 스타일은 행사 ${CUSTOM_DEV.leadDays.style}일 전, 촬영 흐름·화면 커스텀은 ${CUSTOM_DEV.leadDays.flow}일 전까지 확정해 주세요.`,
        ] },
        { type: 'callout', title: '1~2월 졸업식은 지금 정해 두세요', text: `초·중·고 졸업식과 대학 학위수여식은 1~2월에 몰립니다. ${EQUIPMENT_KO} 학교 전용 스타일을 만들려면 확정 기한(위)도 함께 챙겨 주세요.` },
        { type: 'h2', text: '전국 출장 — 지역별 운송비 (행사당 1회)' },
        { type: 'table', head: ['지역', '추가 운송비'], rows: travelRowsKo(COMMON.travel) },
        { type: 'p', text: NO_ISLANDS_KO },
        { type: 'h2', text: '학교·대학 행사 운영 사례' },
        { type: 'gallery', cols: 2, images: [PIC.jemulpoLine.ko, PIC.ansanFamily.ko] },
        { type: 'links', items: [
          { text: '2026 제물포 팝업 캠퍼스 (인천 상상플랫폼) — 대학 연합 행사, 재능대학교 AI 뷰티 포토부스 무인 운영', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
          { text: '2026 안산사이언스밸리 과학축제 (한양대 ERICA) — AI 포토부스 〈미래로 가는 타임캡슐〉', href: '/portfolio/ansan-science-festival-2026' },
          { text: '전북대학교 전공탐색 박람회 — AI 퍼스널컬러·캐리커처·미래직업 웹 체험 3종', href: '/portfolio/jbnu-major-fair-2026' },
          { text: '새내기 OT·입학식·신입생 환영회 이벤트 부스', href: '/insights/campus-orientation-ai-booth' },
        ] },
        { type: 'faq', items: [
          { q: '졸업식 포토부스 대여 비용은 얼마인가요?', a: `AI 졸업 포토부스는 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터입니다(VAT 별도, 인화 ${PHOTO_BOOTH.printsPerRoll}장·운송·설치 포함). 예를 들어 졸업식에 포토부스 2대 + 운영 인력 1명이면 ${man(GRAD_TOTAL)}입니다.` },
          { q: '학위복이 없어도 되나요?', a: '네. 사진을 찍으면 AI가 학사모·학위복을 입힌 졸업 사진을 만듭니다. 학위복 4종과 캠퍼스 정문·도서관·졸업식장 배경 중에서 고를 수 있습니다.' },
          { q: '학교 이름이나 졸업 연도를 넣을 수 있나요?', a: `포토부스 프레임 1종은 기본으로 학교 이름·졸업 연도를 넣어 디자인합니다. 학교 건물 등 참고 이미지로 만드는 학교 전용 AI 스타일은 1종 ${man(CUSTOM_DEV.boothStyle)}(행사 ${CUSTOM_DEV.leadDays.style}일 전 확정)입니다.` },
          { q: '초·중·고나 유치원 졸업식도 되나요?', a: `네. 220V 콘센트와 인터넷이 있고 기기 1대가 놓일 약 ${DEVICE.fitM2}㎡(${DEVICE.fitPyeong}평)가 있으면 운영합니다. 예상 인원을 알려 주시면 대수를 맞춰 드립니다.` },
          { q: '학교 예산으로 집행하려면 어떤 서류를 받나요?', a: PAPERS_KO },
          { q: '찍은 사진은 저장되나요?', a: `${PHOTO_PRIVACY_KO} 자세한 내용은 개인정보처리방침에 있습니다.` },
        ] },
        { type: 'cta', text: '졸업식 포토부스 견적 바로 보기', href: '/quote?preset=graduation-ceremony' },
      ],
    },
    en: {
      title: 'Graduation Photo Booth Rental in Korea — AI Graduation Booth for University, School and Kindergarten Ceremonies',
      description: `An AI graduation photo booth for your ceremony photo zone: guests take a photo and AI dresses them in a gown and cap against a campus gate, library or ceremony-hall backdrop, then prints it on the spot. From ${krw(PHOTO_BOOTH.firstBooth)} per booth per day (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'Graduates and families take a photo in whatever they are wearing; AI adds the cap, gown and a campus backdrop and the booth prints a 4×6 photo, also saved to the phone by QR.' },
        { type: 'stats', items: [
          { value: krw(PHOTO_BOOTH.firstBooth), label: `Per booth per day, ${PHOTO_BOOTH.printsPerRoll} prints included` },
          { value: '4 gowns', label: 'Campus gate, library and ceremony-hall backdrops' },
          { value: `Up to ${PHOTO_BOOTH.maxBooths}`, label: 'Photo booths at once' },
        ] },
        { type: 'gallery', images: [PIC.gradStart.en, PIC.gradPick.en, PIC.gradPrint.en] },
        { type: 'h2', text: 'Prices (excl. VAT, Seoul)' },
        corePrices('en', ['photoBooth']),
        setups('en', [{ title: "Example: one-day graduation, 300 graduates and family", parts: [['booth', 2, 'AI graduation photo booth'], ['staff', 1]], text: SETUP_NOTE.en, price: krw(GRAD_TOTAL) }]),
        { type: 'p', text: `A frame with the school name and year is included. Book January and February ceremonies early: we own ${PHOTO_BOOTH.maxBooths} photo booths. ${DEVICE_EN} ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'links', items: [
          { text: 'AI graduation photo booth', href: '/services/ai-photo-booth' },
          { text: 'Ansan Science Valley Science Festival 2026 — AI time-capsule photo booth', href: '/portfolio/ansan-science-festival-2026' },
          { text: '2026 Jemulpo Pop-up Campus — unattended AI beauty photo booth for JEI University', href: '/portfolio/jemulpo-popup-campus-personal-color-2026' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=graduation-ceremony' },
      ],
    },
  },

  /* ── 진로체험 · 진로박람회 · 진로캠프 (3~4월 · 7월 · 9월) ──────
     school-library-ai-experience(학교 행사 전반)와 겹치지 않게, 진로 행사 담당자가 정할 것(운영 형태·여러 날 운영·문항 바꾸기)에 맞춘다. */
  {
    slug: 'career-experience-ai-booth',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.epHall),
    keywords: ['진로체험', '진로체험 프로그램', '청소년진로체험', '청소년 진로체험 프로그램', '진로체험지원센터', '진로캠프', '진로캠프 프로그램', '진로박람회', '진로박람회 부스', '진로체험 부스', 'AI 진로체험', 'AI 미래직업 체험'],
    ko: {
      title: '진로체험·진로박람회·진로캠프 AI 체험 부스 — AI 미래직업 탐색 키오스크 (진로체험지원센터·교육청·학교)',
      description: `진로체험지원센터·교육청·학교가 여는 청소년 진로체험, 진로박람회, 진로캠프에 AI 미래직업 탐색과 AI 퍼스널컬러·캐리커처 키오스크를 장비와 운영 인력까지 함께 보내 드립니다. 키오스크 1대 1일 ${man(KIOSK.firstKiosk)}부터(VAT 별도), 전국 출장.`,
      blocks: [
        { type: 'p', text: '진로체험 행사에서 학생이 가장 먼저 떠올리는 질문은 「나는 무슨 일을 하면 좋을까」입니다. AI 미래직업 탐색은 마음이 가는 활동을 고르고 질문 8개에 답하면 탐색해 볼 직업 세 가지와 바로 해 볼 수 있는 작은 첫 도전을 보여 주고, 결과를 출력하거나 휴대폰에 저장합니다. 적성 검사가 아니라 관심사에서 출발하는 가벼운 탐색이라 진로 수업이나 상담 전에 이야기를 여는 활동으로 쓸 수 있습니다.' },
        { type: 'stats', items: [
          { value: man(KIOSK.firstKiosk), label: '키오스크 1대 1일부터 · 영수증형 프린터 내장' },
          { value: `최대 ${KIOSK.maxKiosks}대`, label: '키오스크 동시 운영 · 대마다 다른 체험' },
          { value: '8문항', label: '좋아하는 활동에서 시작하는 직업 탐색' },
          { value: `약 ${DEVICE.fitM2}㎡`, label: `기기 1대가 놓일 자리 (${DEVICE.fitPyeong}평)` },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.careerPick.ko, PIC.careerResult.ko] },
        { type: 'h2', text: '진로 행사에서 운영하는 AI 체험' },
        { type: 'programs', items: [
          { href: '/services/ai-future-career', name: 'AI 미래직업 탐색', device: 'AI 키오스크', text: '마음이 가는 활동을 고르고 질문에 답하면 탐색해 볼 직업 세 가지와 작은 첫 도전을 보여 줍니다. 재미로 보는 탐색이며 적성 검사가 아닙니다.', takeHome: '직업 탐색 결과 출력 · 휴대폰 저장', image: PIC.exCareer.ko },
          { href: '/services/ai-personal-color', name: 'AI 퍼스널 컬러', device: 'AI 키오스크', text: '카메라로 얼굴을 비추면 봄웜·여름쿨·가을웜·겨울쿨 중 하나로 진단합니다. 촬영부터 결과 카드까지 1분 안팎입니다.', takeHome: '퍼스널 컬러 결과 카드', image: PIC.epColor.ko },
          { href: '/services/ai-caricature-artist', name: 'AI 캐리커처', device: 'AI 키오스크', text: '사진을 찍고 만화·수채화·팝아트 등 화풍을 고르면 AI가 캐리커처를 그립니다.', takeHome: '캐리커처 출력 · 휴대폰 저장', image: PIC.drawResult.ko },
          { href: '/services/ai-timecapsule-photo', name: 'AI 타임캡슐 포토', device: 'AI 포토부스', text: '지금 모습을 찍으면 AI가 10년·20년 뒤 내 모습을 그려 인화합니다. 「미래의 나」를 떠올리는 활동과 이어집니다.', takeHome: '4×6 인화 사진 · QR', image: PIC.exCapsule.ko },
          { href: '/services/ai-scent-soulmate', name: 'AI 향수 만들기', device: '조향 테이블', text: 'AI가 추천한 향으로 조향사와 함께 향수를 만듭니다. 은평구진로직업체험지원센터 AI 페스티벌에서 운영했습니다.', takeHome: '내 향수 10ml', image: PIC.exScent.ko },
        ] },
        { type: 'h2', text: '행사 형태별 운영 방법' },
        setups('ko', [
          { title: '진로박람회·진로의 날 부스', parts: [['kiosk', 1, 'AI 미래직업 키오스크'], ['kiosk', 1, 'AI 퍼스널컬러 키오스크'], ['kiosk', 1, 'AI 캐리커처 키오스크'], ['staff', 1]], text: '학생이 부스를 돌며 자유롭게 참여합니다. 체험마다 키오스크를 나눠 두면 한 곳에 줄이 몰리지 않습니다.', price: man(CAREER(1)) },
          { title: '학교 진로체험 (학급별 순환)', parts: [['kiosk', 2, 'AI 미래직업 키오스크'], ['staff', 1]], text: '학급별로 시간을 나눠 체험 공간을 돌아가며 씁니다. 시간표와 학생 수를 알려 주시면 대수를 맞춰 드립니다.', price: man(kioskCost(2) + staffCost(1)) },
          { title: '진로캠프 (수련원·연수원)', parts: [['kiosk', 3], ['staff', 1]], text: `키오스크 2~3대로 캠프 기간 내내 운영합니다. 운영일을 더할 때마다 키오스크는 대당 ${man(KIOSK.extraDayPerKiosk)}, 운영 인력은 1인 ${man(COMMON.staffPerDay)}이 더해집니다.`, price: man(CAREER(1)) },
          { title: '진로체험지원센터·청소년센터 상시 운영', parts: [['kiosk', 1]], text: '센터에 두고 계속 운영합니다. 콘텐츠는 월 1회 바꿀 수 있습니다.', price: `월 ${man(KIOSK.monthlyPerKiosk)}`, note: 'VAT 별도 · 대당' },
        ]),
        { type: 'p', text: SETUP_NOTE.ko },
        { type: 'h2', text: '가격 (VAT 별도, 서울 기준)' },
        corePrices('ko', ['rental', 'photoBooth'], { title: '예: 진로박람회 1일 · 학생 300명', text: `AI 미래직업 탐색 + AI 퍼스널컬러 + AI 캐리커처 키오스크 3대 + 운영 인력 1명 = ${man(CAREER(1))}(VAT 별도). 키오스크마다 다른 체험을 넣을 수 있습니다.` }),
        { type: 'table', head: ['구성', '1일', '2일', '3일'], rows: [
          ['미래직업 키오스크 1대 + 운영 인력 1명', ...[1, 2, 3].map((d) => man(kioskCost(1, d) + staffCost(1, d)))],
          ['키오스크 3대 (미래직업 · 퍼스널컬러 · 캐리커처) + 운영 인력 1명', ...[1, 2, 3].map((d) => man(CAREER(d)))],
          ['키오스크 3대 + 타임캡슐 포토부스 1대 + 운영 인력 1명', ...[1, 2, 3].map((d) => man(CAREER(d) + boothCost(1, d)))],
        ] },
        { type: 'p', text: `키오스크만 빌리면 지방 운송비가 더 낮습니다(행사당 1회, 경상 +${man(KIOSK.travel.gyeongsang)}). 포토부스를 더하면 용달 운송비(경상 +${man(COMMON.travel.gyeongsang)})로 계산합니다. ${NO_ISLANDS_KO}` },
        { type: 'h2', text: '운영 전 확인할 것' },
        { type: 'ul', items: [
          DEVICE_SPACE_KO,
          DEVICE_POWER_KO,
          `${DEVICE_SETUP_KO} 행사 시작 시간에 맞춰 도착 시간을 정하고, 이른 아침에 시작하면 전날 사전 설치(${man(COMMON.setupDayBefore)})를 더할 수 있습니다.`,
          '강당·체육관은 콘센트 위치가 멀 수 있어 부스 자리와 함께 미리 확인합니다.',
          STAFF_KO,
          `미래직업 탐색의 질문(최대 8문항)·결과 문구를 기관 진로 프로그램에 맞게 바꾸려면 콘텐츠 커스텀(${man(CUSTOM_DEV.kiosk.content)}, 행사 ${CUSTOM_DEV.leadDays.content}일 전 확정), 기관 로고·색만 넣으려면 ${man(CUSTOM_DEV.kiosk.brand)}(${CUSTOM_DEV.leadDays.brand}일 전 확정)입니다.`,
          PHOTO_PRIVACY_KO,
        ] },
        { type: 'callout', title: '3~4월 진로체험은 1~2월에 정해 두세요', text: `진로체험·진로박람회는 새 학기가 시작되는 3~4월과 7월, 9월에 많이 열립니다. ${EQUIPMENT_KO}` },
        { type: 'h2', text: '청소년·진로 행사 운영 사례' },
        { type: 'p', text: '은평구진로직업체험지원센터의 청소년 「AI 페스티벌」에서는 AI 조향사·AI 퍼스널컬러 진단·AI 타로 부스를 운영했고, AI 조향사 부스에서는 분석 결과에 맞춘 향수를 직접 만들어 가져갔습니다. 전북대학교 전공탐색 박람회에서는 AI 퍼스널컬러·AI 캐리커처·AI 미래직업 탐색 웹 프로그램을 만들어, 학생이 하나를 골라 체험하고 결과를 휴대폰에 저장했습니다.' },
        { type: 'gallery', images: [PIC.epKids.ko, PIC.jbnuBooth.ko, PIC.jbnuRow.ko] },
        { type: 'links', items: [
          { text: '은평구진로직업체험지원센터 AI 페스티벌 2026 — AI 조향사·퍼스널컬러·타로 부스 3종', href: '/portfolio/eunpyeong-ai-festival-2026' },
          { text: '전북대학교 전공탐색 박람회 — AI 퍼스널컬러·캐리커처·미래직업 웹 체험 3종', href: '/portfolio/jbnu-major-fair-2026' },
          { text: '2026 안산사이언스밸리 과학축제 (한양대 ERICA) — AI 포토부스 〈미래로 가는 타임캡슐〉', href: '/portfolio/ansan-science-festival-2026' },
          { text: '학교·도서관·청소년 행사 AI 체험 — 진로·퍼스널컬러·캐리커처', href: '/insights/school-library-ai-experience' },
          { text: '과학의 날 행사·과학축제 AI 체험부스', href: '/insights/science-day-ai-experience-booth' },
        ] },
        { type: 'faq', items: [
          { q: '진로체험 프로그램 비용은 얼마인가요?', a: `AI 키오스크는 1대 1일 ${man(KIOSK.firstKiosk)}, 같은 행사에 더하는 키오스크는 대당 ${man(KIOSK.extraKiosk)}, 현장 운영 인력은 1인 1일 ${man(COMMON.staffPerDay)}입니다(VAT 별도). 키오스크 3대 + 운영 인력 1명이면 ${man(CAREER(1))}입니다.` },
          { q: 'AI 미래직업 탐색은 적성 검사인가요?', a: '아닙니다. 좋아하는 활동과 질문에 대한 답에서 출발해 탐색해 볼 직업을 보여 주는, 재미로 보는 탐색입니다. 결과 화면에도 적성 검사가 아니라고 적혀 있습니다. 진로 수업이나 상담을 여는 활동으로 쓰기를 권합니다.' },
          { q: '진로캠프처럼 여러 날 운영할 수 있나요?', a: `네. 운영일을 더할 때마다 키오스크는 대당 ${man(KIOSK.extraDayPerKiosk)}, 포토부스는 대당 ${man(PHOTO_BOOTH.extraDayPerBooth)}, 운영 인력은 1인 ${man(COMMON.staffPerDay)}이 더해지고, 운송비는 행사당 한 번입니다.` },
          { q: '질문이나 결과 문구를 우리 프로그램에 맞게 바꿀 수 있나요?', a: `네. 질문(최대 8문항)·선택지·결과 유형·결과 문구를 바꾸는 콘텐츠 커스텀은 ${man(CUSTOM_DEV.kiosk.content)}이고 행사 ${CUSTOM_DEV.leadDays.content}일 전에 확정합니다.` },
          { q: '교육청·학교 예산으로 집행하려면 어떤 서류를 받나요?', a: PAPERS_KO },
          { q: '지방 학교나 수련원에도 오나요?', a: `네, 전국 출장합니다. 키오스크만 빌리면 운송비가 행사당 한 번 더해집니다(강원 영동 +${man(KIOSK.travel.eastGangwon)}, 경상 +${man(KIOSK.travel.gyeongsang)} 등). ${NO_ISLANDS_KO}` },
        ] },
        { type: 'cta', text: '진로체험 견적 바로 보기', href: '/quote?preset=career-experience' },
      ],
    },
    en: {
      title: 'Career Experience Days, Career Fairs and Career Camps in Korea — AI Future Career Kiosks',
      description: `AI future career exploration, personal color and caricature kiosks for youth career programs, career fairs and camps run by career experience centers, education offices and schools. From ${krw(KIOSK.firstKiosk)} per kiosk per day (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'Students pick activities they enjoy and answer eight questions; the kiosk suggests three careers to explore and a small first step, then prints the result or saves it to a phone. It is a light, interest-based exploration, not an aptitude test.' },
        { type: 'stats', items: [
          { value: krw(KIOSK.firstKiosk), label: 'Per kiosk per day, from' },
          { value: `Up to ${KIOSK.maxKiosks}`, label: 'Kiosks at once, one experience each' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.careerPick.en, PIC.careerResult.en] },
        { type: 'h2', text: 'Prices (excl. VAT, Seoul)' },
        corePrices('en', ['rental', 'photoBooth']),
        setups('en', [{ title: "Example: one-day career fair, 300 students", parts: [['kiosk', 1, 'AI future career kiosk'], ['kiosk', 1, 'AI personal color kiosk'], ['kiosk', 1, 'AI caricature kiosk'], ['staff', 1]], text: SETUP_NOTE.en, price: krw(CAREER(1)) }]),
        { type: 'p', text: `Each extra day adds ${krw(KIOSK.extraDayPerKiosk)} per kiosk. Questions and result copy can be adapted to your program for ${krw(CUSTOM_DEV.kiosk.content)}, confirmed ${CUSTOM_DEV.leadDays.content} days ahead. ${DEVICE_EN} ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'links', items: [
          { text: 'Eunpyeong Career Experience Center AI Festival 2026 — three AI booths', href: '/portfolio/eunpyeong-ai-festival-2026' },
          { text: 'Jeonbuk National University major fair — three AI web experiences', href: '/portfolio/jbnu-major-fair-2026' },
          { text: 'AI future career', href: '/services/ai-future-career' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=career-experience' },
      ],
    },
  },

  /* ── 과학의 날 · 과학축제 (4월) ───────────────────────────── */
  {
    slug: 'science-day-ai-experience-booth',
    kind: 'landing',
    date: '2026-12-30',
    cover: coverOf(PIC.ansanTent),
    keywords: ['과학의날행사', '과학의 날 행사', '과학의날 체험부스', '과학의 날 행사 프로그램', '초등학교과학의날', '초등학교 과학의 날 행사', '과학축제', '과학축제 체험부스', '과학의 달 행사', '과학 체험 부스', 'AI 체험부스', '학교 AI 체험'],
    ko: {
      title: '과학의날 행사·과학축제 AI 체험부스 — 4월 과학의 달 학교·지역 행사용 AI 포토부스·키오스크',
      description: `4월 과학의 날 학교 행사와 지역 과학축제에 AI 타임캡슐 포토부스, AI 캐리커처·미래직업 키오스크를 장비와 운영 인력까지 함께 보내 드립니다. 키오스크 1대 1일 ${man(KIOSK.firstKiosk)}, 포토부스 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터(VAT 별도), 전국 출장.`,
      blocks: [
        { type: 'p', text: '4월 21일 과학의 날을 전후해 학교에서는 과학의 날 행사가, 지역에서는 과학축제가 열립니다. AI 체험부스는 학생이 카메라 앞에 서거나 화면에서 고르면 AI가 사진을 분석하고 새 이미지를 만들어 그 자리에서 결과물을 건네므로, AI가 하는 일을 직접 보고 결과를 가져갈 수 있습니다. 2026 안산사이언스밸리 과학축제(한양대 ERICA)에서는 이틀 동안 텐트 부스에서 AI 포토부스 〈미래로 가는 타임캡슐〉을 운영해, 가족사진 한 장으로 10년·20년·30년 뒤 모습을 만들어 네 컷으로 인화했습니다.' },
        { type: 'stats', items: [
          { value: man(PHOTO_BOOTH.firstBooth), label: `포토부스 1대 1일부터 · 인화 ${PHOTO_BOOTH.printsPerRoll}장 포함` },
          { value: man(KIOSK.firstKiosk), label: '키오스크 1대 1일부터' },
          { value: `${DEVICE.boothWatts}W · ${DEVICE.kioskWatts}W`, label: '포토부스 · 키오스크 전력 (약, 220V)' },
          { value: `약 ${DEVICE.fitM2}㎡`, label: `기기 1대가 놓일 자리 (${DEVICE.fitPyeong}평)` },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.ansanFamily.ko, PIC.ansanSetup.ko] },
        { type: 'h2', text: '과학의 날 행사에 맞는 AI 체험' },
        { type: 'programs', items: [
          { href: '/services/ai-timecapsule-photo', name: 'AI 타임캡슐 포토', device: 'AI 포토부스', text: '지금 모습을 찍으면 AI가 10년·20년·30년 뒤 모습을 그려 인화합니다. 안산 과학축제에서는 가족사진 한 장으로 네 컷을 만들었습니다.', takeHome: '4×6 인화 사진 · QR', image: PIC.exCapsule.ko },
          { href: '/services/ai-caricature-artist', name: 'AI 캐리커처', device: 'AI 키오스크', text: '사진을 찍고 화풍을 고르면 AI가 같은 얼굴을 만화·수채화·팝아트 등으로 다시 그립니다. 화풍을 바꿔 가며 결과를 비교해 볼 수 있습니다.', takeHome: '캐리커처 출력 · 휴대폰 저장', image: PIC.drawResult.ko },
          { href: '/services/ai-future-career', name: 'AI 미래직업 탐색', device: 'AI 키오스크', text: '「탐구·실험하기」처럼 마음이 가는 활동을 고르고 질문에 답하면 탐색해 볼 직업 세 가지를 보여 줍니다.', takeHome: '직업 탐색 결과 출력 · 휴대폰 저장', image: PIC.exCareer.ko },
        ] },
        { type: 'h2', text: '학교 과학의 날 · 지역 과학축제 추천 구성' },
        setups('ko', [
          { title: '초·중·고 과학의 날 (교내)', parts: [['kiosk', 1, 'AI 캐리커처 키오스크'], ['kiosk', 1, 'AI 미래직업 키오스크'], ['staff', 1]], text: '과학실·강당·복도에 두고 학급별로 돌아가며 체험합니다.', price: man(SCIENCE_SCHOOL) },
          { title: '학교 과학 축제·과학 체험 한마당', parts: [['booth', 1, 'AI 타임캡슐 포토부스'], ['kiosk', 1, 'AI 캐리커처 키오스크'], ['staff', 1]], price: man(SCIENCE_MID) },
          { title: '지역 과학축제 (가족 방문객)', parts: [['booth', 2, 'AI 타임캡슐 포토부스'], ['kiosk', 1, 'AI 캐리커처 키오스크'], ['staff', 1]], price: man(SCIENCE(1)) },
        ]),
        { type: 'p', text: SETUP_NOTE.ko },
        { type: 'p', text: `축제가 이틀 이상이면 운영일마다 포토부스는 대당 ${man(PHOTO_BOOTH.extraDayPerBooth)}, 키오스크는 대당 ${man(KIOSK.extraDayPerKiosk)}, 운영 인력은 1인 ${man(COMMON.staffPerDay)}이 더해집니다. 예상 방문객 수를 알려 주시면 대기 줄이 길어지지 않게 대수를 맞춰 드립니다.` },
        { type: 'h2', text: '가격 (VAT 별도, 서울 기준)' },
        corePrices('ko', ['photoBooth', 'rental'], { title: '예: 과학축제 1일 · 300명', text: `AI 타임캡슐 포토부스 2대 + AI 캐리커처 키오스크 1대 + 운영 인력 1명 = ${man(SCIENCE(1))}(VAT 별도). 축제가 이틀이면 ${man(SCIENCE(2))}입니다.` }),
        { type: 'h2', text: '운영 전 확인할 것' },
        { type: 'ul', items: [
          '야외 과학축제는 비와 직사광선을 피할 수 있는 천막 안에 설치합니다. 안산 과학축제도 텐트 부스에서 운영했습니다. 천막과 테이블을 누가 준비할지는 상담 때 함께 정합니다.',
          DEVICE_SPACE_KO,
          `${DEVICE_POWER_KO} 야외라면 부스마다 전기를 어디서 끌어올지 미리 정합니다.`,
          `${DEVICE_SETUP_KO} 행사 당일 아침 일찍 시작하면 전날 사전 설치(${man(COMMON.setupDayBefore)})를 더할 수 있습니다.`,
          '키가 작은 초등학생도 카메라 높이에 맞춰 설 수 있도록 부스 앞 공간을 함께 정합니다.',
          STAFF_KO,
          `학교·기관 로고를 넣으려면 키오스크 화면 로고·색은 행사 ${CUSTOM_DEV.leadDays.brand}일 전(${man(CUSTOM_DEV.kiosk.brand)}), 행사 전용 AI 스타일은 ${CUSTOM_DEV.leadDays.style}일 전(1종 ${man(CUSTOM_DEV.boothStyle)})까지 확정합니다. 포토부스 프레임 1종은 기본 포함입니다.`,
          `${PHOTO_PRIVACY_KO} 행사 현장 부스 사진의 보관 기간과 파기 방법은 주최 측과 협의해 계약서에 명시하고, 현장에서 참가자에게 안내합니다.`,
        ] },
        { type: 'callout', title: '4월 행사는 2~3월에 정해 두세요', text: `과학의 달인 4월에는 학교와 지역 행사가 한 달에 몰립니다. ${EQUIPMENT_KO}` },
        { type: 'h2', text: '전국 출장 — 지역별 운송비 (행사당 1회)' },
        { type: 'table', head: ['지역', '추가 운송비'], rows: travelRowsKo(COMMON.travel) },
        { type: 'p', text: `키오스크만 빌리면 운송비가 더 낮습니다(경상 +${man(KIOSK.travel.gyeongsang)}). ${NO_ISLANDS_KO}` },
        { type: 'h2', text: '과학축제·AI 체험 행사 운영 사례' },
        { type: 'gallery', images: [PIC.epKids.ko, PIC.housingFamily.ko, PIC.capsulePrint.ko] },
        { type: 'links', items: [
          { text: '2026 안산사이언스밸리 과학축제 (한양대 ERICA) — AI 포토부스 〈미래로 가는 타임캡슐〉', href: '/portfolio/ansan-science-festival-2026' },
          { text: '은평구진로직업체험지원센터 AI 페스티벌 2026 — AI 조향사·퍼스널컬러·타로 부스 3종', href: '/portfolio/eunpyeong-ai-festival-2026' },
          { text: '평택 AI 페스타 2026 (평택아트센터) — AI 포토부스·미래가족 상상 등 체험 4종', href: '/portfolio/pyeongtaek-ai-festa-2026' },
          { text: '축제 체험 부스 운영 — 지역축제·과학축제 안내', href: '/insights/festival-experience-booth' },
          { text: '어린이날·가정의 달 가족 행사 체험 부스', href: '/insights/childrens-day-family-ai-experience' },
          { text: '진로체험·진로박람회·진로캠프 AI 체험 부스', href: '/insights/career-experience-ai-booth' },
        ] },
        { type: 'faq', items: [
          { q: '과학의 날 행사 체험부스 비용은 얼마인가요?', a: `AI 키오스크는 1대 1일 ${man(KIOSK.firstKiosk)}, AI 포토부스는 1대 1일 ${man(PHOTO_BOOTH.firstBooth)}부터입니다(VAT 별도, 운반·설치 포함). 교내 행사에 키오스크 2대 + 운영 인력 1명이면 ${man(SCIENCE_SCHOOL)}입니다.` },
          { q: '초등학생도 할 수 있나요?', a: '네. 안산 과학축제에서는 가족사진으로 10년·20년·30년 뒤 모습을 만들었고, 은평구 AI 페스티벌에서는 초등학생부터 청소년과 가족이 키오스크로 AI 분석을 받았습니다.' },
          { q: '야외 과학축제에서도 운영하나요?', a: '네. 비와 직사광선을 피할 수 있는 천막이나 실내에 설치하고, 부스마다 220V 콘센트와 인터넷이 필요합니다.' },
          { q: '학교 예산으로 집행하려면 어떤 서류를 받나요?', a: PAPERS_KO },
          { q: '지방 행사도 되나요?', a: `네, 전국 출장합니다. 운송비가 행사당 한 번 더해집니다(경상 +${man(COMMON.travel.gyeongsang)}, 키오스크만이면 +${man(KIOSK.travel.gyeongsang)}). ${NO_ISLANDS_KO}` },
        ] },
        { type: 'cta', text: '과학의 날 행사 견적 바로 보기', href: '/quote?preset=science-day' },
      ],
    },
    en: {
      title: 'Science Day Events and Science Festivals in Korea — AI Experience Booths for April',
      description: `AI time-capsule photo booths and AI caricature and career kiosks for school Science Day events (April 21) and local science festivals, delivered with equipment and staff. From ${krw(KIOSK.firstKiosk)} per kiosk or ${krw(PHOTO_BOOTH.firstBooth)} per booth per day (excl. VAT).`,
      blocks: [
        { type: 'p', text: 'At the Ansan Science Valley Science Festival 2026 we ran the AI photo booth "Time Capsule to the Future" in a tent for two days: one family photo became four frames showing today and 10, 20 and 30 years later.' },
        { type: 'stats', items: [
          { value: krw(PHOTO_BOOTH.firstBooth), label: 'Per photo booth per day, from' },
          { value: krw(KIOSK.firstKiosk), label: 'Per kiosk per day, from' },
        ] },
        { type: 'gallery', cols: 2, images: [PIC.ansanFamily.en, PIC.ansanSetup.en] },
        { type: 'h2', text: 'Prices (excl. VAT, Seoul)' },
        corePrices('en', ['photoBooth', 'rental']),
        setups('en', [{ title: "Example: one-day science festival, 300 visitors", parts: [['booth', 2, 'AI time-capsule photo booth'], ['kiosk', 1, 'AI caricature kiosk'], ['staff', 1]], text: SETUP_NOTE.en, price: krw(SCIENCE(1)) }]),
        { type: 'p', text: `Book April events in February or March: we own ${PHOTO_BOOTH.maxBooths} photo booths and ${KIOSK.maxKiosks} kiosks. ${DEVICE_EN} ${POWER_EN} ${NO_ISLANDS_EN}` },
        { type: 'links', items: [
          { text: 'Ansan Science Valley Science Festival 2026 — AI time-capsule photo booth', href: '/portfolio/ansan-science-festival-2026' },
          { text: 'Festival experience booths — local and science festivals', href: '/insights/festival-experience-booth' },
        ] },
        { type: 'cta', text: 'Get an instant estimate', href: '/quote?preset=science-day' },
      ],
    },
  },
];
