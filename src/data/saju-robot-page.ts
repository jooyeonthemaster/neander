/* ─────────────────────────────────────────────────────────
   AI 사주 로봇 단독 페이지 (/services/ai-saju-robot) 문구 — 2026-12-08 사용자: 문의가 많아 기기 단독 페이지
   · 로봇은 1대. 가격은 AI 포토부스와 같다 (금액은 catalog.ts 에서 읽는다)
   · 사주 말고 다른 포토부스 테마도 로봇에 올릴 수 있다
   · 기기 설명은 현장 사진에서 보이는 것만: 얼굴 화면(터치) · 머리 카메라 · 양옆 세로 조명 · 한복 의상 · 아래 사진 프린터
   · 소원 8가지(재물 · 건강 · 사랑 · 학업 · 직업 · 가족 · 사업 · 행운)는 2026 소원성취페스타 맞춤판 화면
   ───────────────────────────────────────────────────────── */
import { COMMON, CUSTOM_DEV, PHOTO_BOOTH } from '@/lib/quote/catalog';
import { formatPrice } from '@/lib/quote/format';
import { BOOTH_PROGRAMS } from './product-lines';
import { commonProductFaq } from './product-pages';

type Lang = 'ko' | 'en';

export const SAJU_ROBOT_PATH = '/services/ai-saju-robot';
/** 견적 · 문의에서 미리 골라 둘 프로그램 (AI 사주 = 포토부스 프로그램) */
export const SAJU_ROBOT_PROGRAM = 'ai-fortune-robot';
/** 현장 사진 원본: ~/B2B프로젝트/_공통_회사소개_포트폴리오/B2B 키오스크·포토부스 현장사진 베스트/01_소원성취페스타 사주 포토부스 (1107) */
export const SAJU_ROBOT_IMAGES = {
  front: '/images/services/saju-robot/robot-front.webp',
  touch: '/images/services/saju-robot/robot-touch.webp',
};
export const SAJU_ROBOT_CASE = 'sowon-festa-saju-photobooth-2026';

const AR = '/images/portfolio/archive/sowon-festa-saju-photobooth-2026-';

const weeks = (days: number) => Math.round(days / 7);

interface NumberItem { value: string; unit?: string; label: string; note?: string }

export function sajuRobotCopy(lang: Lang) {
  const ko = lang === 'ko';
  const p = (n: number) => formatPrice(n, lang);
  const n = BOOTH_PROGRAMS.length;
  const { region, prep } = commonProductFaq(lang);

  return {
    name: ko ? 'AI 사주 로봇' : 'AI Saju Robot',
    metaTitle: ko ? 'AI 사주 로봇 — 한복 입은 사주 포토부스 대여 · 가격' : 'AI Saju Robot — a fortune photo booth in hanbok, rental and pricing',
    metaDescription: ko
      ? `한복을 입은 로봇이 생년월일과 사진으로 사주를 풀고, 그 자리에서 사주 카드로 인화합니다. 1일 ${p(PHOTO_BOOTH.firstBooth)}부터(VAT 별도, 서울 기준), 포토부스 테마 ${n}종도 올릴 수 있어요. 2026 소원성취페스타 운영 사진을 확인하세요.`
      : `A robot dressed in hanbok reads each guest’s saju from a birth date and a photo, then prints it as a card on the spot. From ${p(PHOTO_BOOTH.firstBooth)} per day (excl. VAT, Seoul); any of our ${n} photo booth themes can run on it.`,
    lead: ko
      ? '한복을 입은 로봇이 방문객을 맞아 사주를 풀어 주고, 사진과 풀이를 담은 카드를 그 자리에서 인화합니다.'
      : 'A robot in hanbok greets guests, reads their saju and prints a card with their photo and reading on the spot.',
    caption: ko ? '운영 사례 · 2026 소원성취페스타' : 'Sowon Seongchwi Festa 2026',
    facts: ko
      ? [
          { label: '외관', value: '로봇형 · 한복 의상' },
          { label: '결과물', value: '4×6 사주 카드 인화 · QR로 휴대폰 저장' },
          { label: '대수', value: '1대 · 흰색 AI 포토부스와 함께 운영 가능' },
        ]
      : [
          { label: 'Look', value: 'Robot head · hanbok costume' },
          { label: 'Take-home', value: '4×6 saju card print · QR download' },
          { label: 'Units', value: 'One robot · can run alongside our white AI booths' },
        ],
    statement: ko
      ? '줄 선 사람도 지나가던 사람도\n먼저 로봇과 눈이 마주칩니다.\n소원을 고르고, 사진을 찍고,\n사주 카드를 손에 쥡니다.'
      : 'Guests in line and passers-by\nmeet the robot’s eyes first.\nPick a wish, take a photo,\nwalk away with a saju card.',
    numbers: (ko
      ? [
          { value: '1', unit: '대', label: '한복을 입은 사주 로봇', note: '흰색 AI 포토부스와 함께 세울 수 있어요' },
          { value: String(n), unit: '종', label: '함께 쓰는 포토부스 테마', note: '사주 · 관상 · 한복 등 그대로 올려요' },
          { value: '8', unit: '가지', label: '소원별 사주 풀이', note: '2026 소원성취페스타 맞춤판' },
        ]
      : [
          { value: '1', label: 'saju robot in hanbok', note: 'Can stand alongside our white AI booths' },
          { value: String(n), label: 'photo booth themes it can run', note: 'Saju, face reading, hanbok and more' },
          { value: '8', label: 'wishes, each with its own reading', note: 'Custom edition for Sowon Festa 2026' },
        ]) as NumberItem[],
    parts: ko
      ? [
          { k: '얼굴', v: '기다리는 동안 화면에 웃는 얼굴이 떠 있고, 화면을 누르면 체험이 시작돼요.' },
          { k: '머리', v: '머리 가운데의 카메라로 방문객 사진을 찍어요.' },
          { k: '양옆', v: '세로 조명이 얼굴을 밝혀 줘서 저녁 · 밤 행사에서도 사진이 밝게 나와요.' },
          { k: '몸', v: '한복을 입은 몸 아래에 사진 프린터가 있어, 사주 카드가 그 자리에서 나와요.' },
        ]
      : [
          { k: 'Face', v: 'A smiling face waits on screen; a tap starts the experience.' },
          { k: 'Head', v: 'The camera in the middle of the head takes each guest’s photo.' },
          { k: 'Sides', v: 'Upright lights on both sides keep faces bright, even at evening and night events.' },
          { k: 'Body', v: 'A photo printer sits beneath the hanbok, so the saju card prints right there.' },
        ],
    flowNote: ko ? '기본 프로그램: SAJU! 영상판 — 로봇 얼굴 화면에서 그대로 진행해요' : 'Default program: SAJU! video edition — runs as-is on the robot’s face screen',
    gallery: [
      { src: `${AR}02.webp`, ko: '공원 정자에 설치한 사주 로봇', en: 'The saju robot installed in a park pavilion' },
      { src: SAJU_ROBOT_IMAGES.touch, ko: '화면에서 소원을 고르는 방문객', en: 'A visitor choosing a wish on screen' },
      { src: `${AR}05.webp`, ko: '저녁 시간 로봇을 찾은 방문객', en: 'Visitors at the robot in the evening' },
      { src: `${AR}04.webp`, ko: '출력된 사주 카드', en: 'A printed saju card' },
      { src: `${AR}06.webp`, ko: '밤까지 이어진 체험 줄', en: 'Guests lining up into the night' },
      { src: `${AR}07.webp`, ko: 'QR로 휴대폰에 받은 결과', en: 'The result saved to a phone by QR' },
    ].map((g) => ({ src: g.src, alt: ko ? g.ko : g.en })),
    spec: ko
      ? [
          { label: '외관', value: '로봇형 머리 · 한복 의상' },
          { label: '기기', value: '얼굴 터치 화면 · 카메라 · 양옆 조명 · 4×6 사진 프린터' },
          { label: '기본 포함', value: `AI 스타일 ${PHOTO_BOOTH.includedStyles}종 · 인화 1롤 ${PHOTO_BOOTH.printsPerRoll}장 · 프레임 1종 · 서울 운송 · 설치` },
          { label: '결과물', value: '4×6 사주 카드 인화 · QR로 휴대폰 저장' },
          { label: '결과 보관', value: 'QR 받기 페이지 7일' },
          { label: '대수', value: '로봇 1대 · 흰색 AI 포토부스와 함께 운영 가능' },
          { label: '운영 인력', value: `별도 · 1명 1일 ${p(COMMON.staffPerDay)}` },
          { label: '운영 시간', value: `1일 기본 ${COMMON.baseHours}시간` },
        ]
      : [
          { label: 'Look', value: 'Robot head · hanbok costume' },
          { label: 'Device', value: 'Touch screen face, camera, side lights, 4×6 photo printer' },
          { label: 'Included', value: `${PHOTO_BOOTH.includedStyles} AI styles · one roll of ${PHOTO_BOOTH.printsPerRoll} prints · 1 frame · Seoul transport · setup` },
          { label: 'Take-home', value: '4×6 saju card print · QR download to phone' },
          { label: 'Result retention', value: 'QR download page for 7 days' },
          { label: 'Units', value: 'One robot · can run alongside our white AI booths' },
          { label: 'Staff', value: `Extra · ${p(COMMON.staffPerDay)} per person per day` },
          { label: 'Hours', value: `${COMMON.baseHours} hours per day as standard` },
        ],
    themesSub: ko
      ? `사주 말고도 포토부스 테마 ${n}종을 로봇에 그대로 올릴 수 있어요.`
      : `Besides saju, any of our ${n} photo booth themes runs on the robot as-is.`,
    faq: ko
      ? [
          { q: '로봇은 몇 대인가요?', a: '사주 로봇은 1대입니다. 방문객이 많은 행사라면 흰색 AI 포토부스를 함께 세워 줄을 나눌 수 있어요. 함께 세우는 부스는 포토부스 가격표를 따릅니다.' },
          { q: '가격은 AI 포토부스와 같나요?', a: `네, 같습니다. 1일 ${p(PHOTO_BOOTH.firstBooth)}부터(VAT 별도, 서울 기준)이고, AI 스타일 ${PHOTO_BOOTH.includedStyles}종과 인화 ${PHOTO_BOOTH.printsPerRoll}장, 운송 · 설치가 포함됩니다. 운영 인력은 1명 1일 ${p(COMMON.staffPerDay)}으로 별도입니다.` },
          { q: '사주 말고 다른 테마도 할 수 있나요?', a: `네. 관상 · 한복 · 아이돌 메이크업 등 포토부스 테마 ${BOOTH_PROGRAMS.length}종을 로봇에 그대로 올릴 수 있어요. 테마는 기본 ${PHOTO_BOOTH.includedStyles}종이 포함되고, 1종 추가마다 ${p(PHOTO_BOOTH.extraStyle)}입니다.` },
          { q: '행사에 맞게 화면이나 소원 항목을 바꿀 수 있나요?', a: `네. 2026 소원성취페스타에서는 축제 이름과 소원 8가지를 넣은 맞춤판으로 운영했어요. 화면과 촬영 흐름을 바꾸는 커스텀은 ${p(CUSTOM_DEV.booth.flow)}이고, 행사 ${weeks(CUSTOM_DEV.leadDays.flow)}주 전까지 내용을 확정해야 합니다.` },
          { q: '야외에서도 운영할 수 있나요?', a: '지붕이 있고 전원을 쓸 수 있는 곳이면 야외에서도 운영합니다. 2026 소원성취페스타에서는 공원 정자 아래에 설치해 밤까지 운영했어요.' },
          prep,
          region,
        ]
      : [
          { q: 'How many robots are there?', a: 'There is one saju robot. For busy events we can add our white AI photo booths alongside it to split the line; added booths follow the photo booth price list.' },
          { q: 'Is it priced like the AI photo booth?', a: `Yes. From ${p(PHOTO_BOOTH.firstBooth)} per day (excl. VAT, Seoul), including ${PHOTO_BOOTH.includedStyles} AI styles, ${PHOTO_BOOTH.printsPerRoll} prints, transport and setup. Staff are extra at ${p(COMMON.staffPerDay)} per person per day.` },
          { q: 'Can it run themes other than saju?', a: `Yes. Any of our ${BOOTH_PROGRAMS.length} photo booth themes — face reading, hanbok, idol makeup and more — runs on the robot as-is. ${PHOTO_BOOTH.includedStyles} themes are included; each extra one is ${p(PHOTO_BOOTH.extraStyle)}.` },
          { q: 'Can the screens or wishes match our event?', a: `Yes. For Sowon Festa 2026 we ran a custom edition with the festival name and eight wishes. Customizing screens and flow is ${p(CUSTOM_DEV.booth.flow)}, confirmed ${weeks(CUSTOM_DEV.leadDays.flow)} weeks before the event.` },
          { q: 'Can it run outdoors?', a: 'Yes, where there is a roof and power. At Sowon Festa 2026 it stood under a park pavilion and ran into the night.' },
          prep,
          region,
        ],
  };
}
