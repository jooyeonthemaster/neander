/* 주력 3종의 가격 줄 · 포토부스 운영 방식 두 칸 — 서버(상품 가격표 · 「가격 한눈에」)와
   브라우저(휴대폰 견적의 가격표 · 「자세히」 시트)가 같이 쓴다. 그래서 next-intl/server 를 불러오지 않는다. */
import { COMMON, CUSTOM_DEV, KIOSK, PERFUME, PHOTO_BOOTH, PERFUME_TOP_TIER, perfumeTierList } from '@/lib/quote/catalog';
import type { CoreServiceKey } from '@/data/site';
import { formatPrice } from '@/lib/quote/format';
import { cn } from '@/lib/utils';

export interface PriceRow { label: string; note?: string; value: string; /** 다른 페이지에서 빼고 보일 줄 */ id?: 'extraBooth' | 'wrapping' }
type Row = PriceRow;

/** 상품별 가격 줄 — 상품 페이지 가격표와 온라인 견적 아래 「가격 한눈에」(QuotePriceSummary)가 같이 쓴다 */
export function rowsFor(key: CoreServiceKey, lang: 'ko' | 'en'): { base: Row[]; options: Row[] } {
  const ko = lang === 'ko';
  const p = (n: number) => formatPrice(n, lang);
  // 원 단위 그대로 (15,000원) — 만원 단위로 반올림하면 1인 단가가 틀려 보인다
  const won = (n: number) => (ko ? `${n.toLocaleString('ko-KR')}원` : p(n));
  const from = (n: number, f: (n: number) => string = p) => (ko ? `${f(n)}부터` : `from ${f(n)}`);
  if (key === 'acscent') {
    return {
      base: [
        // 1인 단가는 만원 단위로 줄이지 않는다 (18,000원이 '2만원'으로 보이던 것 — 2026-11-21 온라인 견적과 대조해 고침)
        ...(['10ml', '50ml'] as const).map((v) => ({
          label: ko ? `1인 단가 · ${v}` : `Per guest · ${v}`,
          // 인원 구간 6개 (2026-12-07 사용자: 500명 이상 10ml 1만원)
          note: perfumeTierList(v, lang, won),
          value: from(PERFUME_TOP_TIER.unit[v], won),
        })),
        { label: ko ? '조향 팀 출장비' : 'Perfumer team travel', note: ko ? '조향사 1 + 조수 1 · 팀 · 운영일마다 · 서울 기준' : '1 perfumer + 1 assistant · per team per day · Seoul', value: p(PERFUME.teamTravel.seoul) },
      ],
      options: [
        { label: ko ? '분석용 AI 키오스크' : 'Analysis kiosk', note: ko ? `대당 · 추가 1일 ${p(PERFUME.analysisKioskExtraDay)} (기본은 QR 휴대폰 분석)` : `per kiosk · extra day ${p(PERFUME.analysisKioskExtraDay)} (default: QR on guests’ phones)`, value: p(PERFUME.analysisKiosk) },
        { label: ko ? '고급 선물 포장' : 'Premium gift packaging', note: ko ? `병당 · 50ml ${p(PERFUME.premiumPackaging['50ml'])}` : `per bottle · 50ml ${p(PERFUME.premiumPackaging['50ml'])}`, value: p(PERFUME.premiumPackaging['10ml']) },
        { label: ko ? '커스텀 향 디자인' : 'Custom scent design', note: ko ? '브랜드 전용 향 개발' : 'Signature scent for the brand', value: p(PERFUME.customScent) },
        { label: ko ? '전용 디자인 단박스' : 'Custom-designed box', note: ko ? `${PERFUME.customBox.minGuests}명 이상 · 디자인비 포함` : `${PERFUME.customBox.minGuests}+ guests · design included`, value: from(PERFUME.customBox.minimum) },
        { label: ko ? '연장 운영' : 'Extended hours', note: ko ? `기본 ${COMMON.baseHours}시간 초과 · 인력 1명(또는 기기 1대) 시간당 · 조향 1팀(2명)은 시간당 ${p(COMMON.extraHourPerDay * 2)}` : `beyond ${COMMON.baseHours} hours · per staff (or device) per hour · a perfumer team (2) is ${p(COMMON.extraHourPerDay * 2)}/hour`, value: p(COMMON.extraHourPerDay) },
      ],
    };
  }
  if (key === 'photoBooth') {
    return {
      base: [
        { id: 'extraBooth', label: ko ? '2 · 3번째 부스' : '2nd and 3rd booth', note: ko ? `대당 1일 · 최대 ${PHOTO_BOOTH.maxBooths}대` : `per booth per day · up to ${PHOTO_BOOTH.maxBooths}`, value: p(PHOTO_BOOTH.extraBooth) },
        { label: ko ? '대당 추가 1일' : 'Extra day per booth', value: p(PHOTO_BOOTH.extraDayPerBooth) },
        { label: ko ? '상시 운영' : 'Long-term placement', note: ko ? `대당 월 · 인화 월 ${PHOTO_BOOTH.printsPerRoll}장 포함` : `per booth per month · ${PHOTO_BOOTH.printsPerRoll} prints a month`, value: p(PHOTO_BOOTH.monthlyPerBooth) },
        { label: ko ? '현장 운영 인력' : 'On-site staff', note: ko ? '1명 1일' : 'per person per day', value: p(COMMON.staffPerDay) },
      ],
      options: [
        { label: ko ? 'AI 스타일 추가' : 'Extra AI style', note: ko ? `1종마다 · 기본 ${PHOTO_BOOTH.includedStyles}종 포함` : `each · ${PHOTO_BOOTH.includedStyles} included`, value: p(PHOTO_BOOTH.extraStyle) },
        { label: ko ? '인화 1롤 추가' : 'Extra print roll', note: ko ? `${PHOTO_BOOTH.printsPerRoll}장` : `${PHOTO_BOOTH.printsPerRoll} prints`, value: p(PHOTO_BOOTH.extraPrintRoll) },
        { id: 'wrapping', label: ko ? '부스 랩핑' : 'Booth wrapping', note: ko ? '행사 디자인으로 외관 연출' : 'Exterior in your event design', value: p(PHOTO_BOOTH.wrapping) },
        { label: ko ? '전용 AI 스타일' : 'Dedicated AI style', note: ko ? `1종 · ${CUSTOM_DEV.leadDays.style}일 전 확정` : `each · confirm ${CUSTOM_DEV.leadDays.style} days ahead`, value: p(CUSTOM_DEV.boothStyle) },
        { label: ko ? '촬영 흐름 · 화면 커스텀' : 'Flow & screen customization', note: ko ? `${CUSTOM_DEV.leadDays.flow / 7}주 전 확정` : `confirm ${CUSTOM_DEV.leadDays.flow / 7} weeks ahead`, value: p(CUSTOM_DEV.booth.flow) },
        { label: ko ? '전용 AI 기능 개발' : 'Dedicated AI feature', note: ko ? `${CUSTOM_DEV.leadDays.dedicated / 7}주 전 확정` : `confirm ${CUSTOM_DEV.leadDays.dedicated / 7} weeks ahead`, value: from(CUSTOM_DEV.booth.dedicated) },
      ],
    };
  }
  return {
    base: [
      { label: ko ? '추가 키오스크' : 'Additional kiosk', note: ko ? `2대째부터 대당 · 최대 ${KIOSK.maxKiosks}대` : `each from the 2nd · up to ${KIOSK.maxKiosks}`, value: p(KIOSK.extraKiosk) },
      { label: ko ? '대당 추가 1일' : 'Extra day per kiosk', value: p(KIOSK.extraDayPerKiosk) },
      { label: ko ? '상시 운영' : 'Long-term placement', note: ko ? '대당 월 · 콘텐츠 월 1회 교체 포함' : 'per kiosk per month · monthly content refresh', value: p(KIOSK.monthlyPerKiosk) },
    ],
    options: [
      { label: ko ? '브랜드 적용' : 'Branding', note: ko ? `로고 · 색 · 문구 · ${CUSTOM_DEV.leadDays.brand / 7}주 전 확정` : `logo, colors, copy · confirm ${CUSTOM_DEV.leadDays.brand / 7} week ahead`, value: p(CUSTOM_DEV.kiosk.brand) },
      { label: ko ? '콘텐츠 커스텀' : 'Content customization', note: ko ? `질문 · 결과 유형 · 화면 · ${CUSTOM_DEV.leadDays.content / 7}주 전 확정` : `questions, results, screens · confirm ${CUSTOM_DEV.leadDays.content / 7} weeks ahead`, value: p(CUSTOM_DEV.kiosk.content) },
      { label: ko ? '전용 체험 개발' : 'Dedicated experience', note: ko ? `새 AI 분석 · 생성 · ${CUSTOM_DEV.leadDays.dedicated / 7}주 전 확정` : `new AI logic · confirm ${CUSTOM_DEV.leadDays.dedicated / 7} weeks ahead`, value: from(CUSTOM_DEV.kiosk.dedicated) },
      { label: ko ? '현장 운영 인력' : 'On-site staff', note: ko ? '1명 1일' : 'per person per day', value: p(COMMON.staffPerDay) },
    ],
  };
}


/* 포토부스 1일 가격을 「무인 운영 / 운영 인력 포함」 두 칸으로 (2026-12-09 사용자).
   왜: 무피 · 스냅컷 · 마이컷박스는 인력이 들어간 값을 내걸고, 우리는 「120만부터 · 인력 별도」라 비교할 때 계산을 고객에게 떠넘겼다.
   실제 계약은 대부분 인력 포함이고(소원성취페스타 · 올마이스), 롯데월드몰(26-281)처럼 설치 · 교육 후 무인으로 두기도 한다.
   금액은 catalog.ts 의 firstBooth · staffPerDay 에서 읽는다. 상품 가격표(밝은 카드)와 견적 「가격 한눈에」(어두운 카드)가 같이 쓴다. */
export function BoothStaffSplit({ lang, light, className }: { lang: 'ko' | 'en'; light?: boolean; className?: string }) {
  const ko = lang === 'ko';
  const p = (n: number) => formatPrice(n, lang);
  const cells = [
    { label: ko ? '무인 운영' : 'Self-run', value: p(PHOTO_BOOTH.firstBooth), note: ko ? '설치 · 사용법 안내 후 행사 측이 관리' : 'We set up and brief your team' },
    { label: ko ? '운영 인력 포함' : 'With our staff', value: p(PHOTO_BOOTH.firstBooth + COMMON.staffPerDay), note: ko ? '1명 · 이용 안내 · 인화지 교체' : '1 person · guides guests, changes paper' },
  ];
  return (
    <div className={cn('grid grid-cols-2 border', !ko && 'max-[440px]:grid-cols-1', light ? 'border-ink/15' : 'border-paper/15', className)} data-testid="booth-staff-split">
      {cells.map((c, i) => (
        <div key={c.label} className={cn('min-w-0 p-4', i === 1 && (light ? 'border-l border-ink/15 bg-ink/[0.04]' : 'border-l border-paper/15 bg-paper/[0.05]'), i === 1 && !ko && 'max-[440px]:border-l-0 max-[440px]:border-t')}>
          <p className={cn('text-[13px] font-semibold', light ? 'text-ink/60' : 'text-paper/60')}>{c.label} <span className="hidden font-normal sm:inline">{ko ? '· 1대 1일' : '· per day'}</span></p>
          <p className={cn('mt-1.5 whitespace-nowrap font-display font-extrabold leading-none tracking-[-0.02em]', ko ? 'text-[clamp(1.35rem,2.2vw,1.75rem)]' : 'text-[clamp(0.95rem,2.2vw,1.75rem)]', light ? 'text-ink' : 'text-paper')}>{c.value}</p>
          <p className={cn('mt-1.5 text-[12px] leading-snug [word-break:keep-all]', light ? 'text-ink/55' : 'text-paper/50')}>{c.note}</p>
        </div>
      ))}
    </div>
  );
}
