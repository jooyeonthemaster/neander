/* 포토부스 · 키오스크 설치 조건 (2026-12-30 사용자 확인 값)
   - 전력: 포토부스 약 500W, 키오스크 약 250W (둘 다 220V 콘센트)
   - 공간: 두 기기 모두 약 2평(6.6㎡)이면 들어가고 약 4평(13.2㎡)이면 여유
   - 설치: 기기 1대당 약 1시간 (설치 · 현장 기기 테스트 포함)
   AI 향수(조향 테이블)와 미디어아트는 해당하지 않는다. 시간당 처리 인원은 여기에 두지 않는다(포토부스는 공개하지 않음). */

export type DeviceKind = 'booth' | 'kiosk';

const PYEONG_M2 = 3.3058;
const m2 = (pyeong: number) => Math.round(pyeong * PYEONG_M2 * 10) / 10;

export const DEVICE_FACTS = {
  booth: { watts: 500 },
  kiosk: { watts: 250 },
  fitPyeong: 2,
  roomyPyeong: 4,
  setupHours: 1,
} as const;

export function deviceFacts(kind: DeviceKind, lang: 'ko' | 'en') {
  const watts = DEVICE_FACTS[kind].watts;
  const fit = m2(DEVICE_FACTS.fitPyeong);
  const roomy = Math.round(m2(DEVICE_FACTS.roomyPyeong));
  return lang === 'ko'
    ? {
        power: `약 ${watts}W · 220V 콘센트`,
        space: `약 ${fit}㎡(${DEVICE_FACTS.fitPyeong}평)면 들어가고, 약 ${roomy}㎡(${DEVICE_FACTS.roomyPyeong}평)면 여유`,
        setup: `1대당 약 ${DEVICE_FACTS.setupHours}시간 (설치 · 현장 기기 테스트 포함)`,
      }
    : {
        power: `About ${watts} W · 220 V outlet`,
        space: `Fits in about ${fit} m² (${DEVICE_FACTS.fitPyeong} pyeong); about ${roomy} m² (${DEVICE_FACTS.roomyPyeong} pyeong) is comfortable`,
        setup: `About ${DEVICE_FACTS.setupHours} hour per unit, including on-site device testing`,
      };
}

/** 상품 페이지 FAQ 한 줄 — 「전기 · 공간 · 설치 시간」 */
export function deviceFaq(kind: DeviceKind, lang: 'ko' | 'en') {
  const watts = DEVICE_FACTS[kind].watts;
  const fit = m2(DEVICE_FACTS.fitPyeong);
  const roomy = Math.round(m2(DEVICE_FACTS.roomyPyeong));
  const h = DEVICE_FACTS.setupHours;
  if (lang === 'ko') {
    const name = kind === 'booth' ? 'AI 포토부스' : 'AI 키오스크';
    return {
      q: '전기와 공간은 얼마나 필요하고, 설치는 얼마나 걸리나요?',
      a: `${name} 1대는 약 ${watts}W로, 220V 콘센트 하나면 됩니다. 공간은 약 ${fit}㎡(${DEVICE_FACTS.fitPyeong}평)면 들어가고 약 ${roomy}㎡(${DEVICE_FACTS.roomyPyeong}평)면 여유 있습니다. 설치와 현장 기기 테스트까지 1대당 약 ${h}시간이면 됩니다. 클라우드 AI를 쓰므로 인터넷도 필요합니다.`,
    };
  }
  const name = kind === 'booth' ? 'One AI photo booth' : 'One AI kiosk';
  return {
    q: 'How much power and space do you need, and how long does setup take?',
    a: `${name} draws about ${watts} W from a single 220 V outlet. It fits in about ${fit} m² (${DEVICE_FACTS.fitPyeong} pyeong); about ${roomy} m² (${DEVICE_FACTS.roomyPyeong} pyeong) is comfortable. Setup and on-site device testing take about ${h} hour per unit. An internet connection is also needed for the cloud AI.`,
  };
}
