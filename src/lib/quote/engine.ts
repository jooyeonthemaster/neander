import {
  COMMON, CUSTOM_DEV, CUSTOM_DEV_TEXT, CUSTOM_TERMS, KIOSK, LONG_RUN, PERFUME, PHOTO_BOOTH, SERVICE_TEXT, SPACE, isConsultationService,
  type BoothBuild, type BoothCustom, type KioskCustom, type Lang, normalizeRegion, type RegionKey, type ServiceKey,
} from './catalog';
import { getPhotoBoothTemplates, normalizePhotoBoothTemplateSlugs } from './photo-booth-templates';
import { formatKioskNumbers, getKioskAssignments, getKioskExperience, groupKioskAssignments, normalizeKioskExperienceSlugs } from './kiosk-experiences';
import { normalizePyeong, type AreaUnit } from './space-area';

/* ─────────────────────────────────────────────────────────
   견적 계산 엔진 — 화면과 PDF가 같은 결과를 내도록 순수 함수로 둔다.
   ───────────────────────────────────────────────────────── */

export interface PerfumeOptions { guests: number; /** 담은 직후 — 향수 인원을 아직 직접 적지 않았다 (2026-11-23: 행사 인원을 그대로 쓰지 않고 고객이 적게 한다) */ guestsPending?: boolean; volume: '10ml' | '50ml'; extraTeams: number; /** 자동 증원 전 고객이 선택한 추가 팀 수. 자동 증원이 필요할 때만 저장한다. */ requestedExtraTeams?: number; customScent: boolean; premiumPackaging: boolean; /** 전용 디자인 단박스 (300명 이상) — premiumPackaging 대신 */ customBox?: boolean; /** 분석용 AI 키오스크 대수 (0 = QR 웹 분석) */ analysisKiosks?: number }
export interface PhotoBoothOptions { booths: number; extraStyles: number; extraPrintRolls: number; photocard: boolean; wrapping: boolean; customStyles?: number; custom?: BoothCustom; /** Chosen existing demo templates; omitted for legacy quantity-only estimates. */ templateSlugs?: string[]; /** 오래 운영해 상시 운영(월 단위) 요금으로 바뀐 경우에만 저장한다 — 고객이 고르지 않고 운영일로 정해진다 (applyLongRunPricing) */ mode?: 'monthly'; months?: number; autoMonthly?: true }
export interface KioskOptions { mode: 'event' | 'monthly'; kiosks: number; months: number; /** 쓰지 않음 — 영수증형 프린터는 키오스크에 내장돼 선택·비용이 없다. 예전 저장값 호환용으로 늘 false */ printer: boolean; extraContents: number; custom?: KioskCustom; experienceSlug?: string; /** One experience per kiosk, in kiosk-number order. Empty slots are undecided. */ experienceSlugs?: string[]; /** 운영일이 길어 자동으로 상시 운영이 된 경우 (applyLongRunPricing) — 운영일을 줄이면 행사 대여로 돌아간다 */ autoMonthly?: true }
export interface MediaArtOptions { grade: 'standard' | 'premium' | 'fullCustom'; extraSensors: number; sensorType?: 'image' | 'depth' }
export interface SpaceOptions {
  size: 'booth3x3' | 'booth6x3' | 'large'; pyeong: number; areaUnit?: AreaUnit; photoZone: boolean; lighting: boolean;
  /** 부스 구조. 비우면 조립식 천 부스 — 나무 가벽을 고를 때만 저장해 예전 견적과 모양이 같다 */
  build?: BoothBuild;
}

/** 부스(3×3·6×3) 금액 — 구조에 따라 */
export function boothPrice(size: 'booth3x3' | 'booth6x3', build: BoothBuild = 'fabric'): number {
  return build === 'wood' ? SPACE.woodBooth[size] : SPACE[size];
}
export interface CustomOptions { scope: 'standard' | 'large'; consulting: boolean; maintenanceMonths: number; pgIntegration?: boolean }

export type QuoteItem =
  | { key: 'acscent'; options: PerfumeOptions }
  | { key: 'photoBooth'; options: PhotoBoothOptions }
  | { key: 'rental'; options: KioskOptions }
  | { key: 'mediaArt'; options: MediaArtOptions }
  | { key: 'spatialDesign'; options: SpaceOptions }
  | { key: 'custom'; options: CustomOptions };

export interface QuoteInput {
  eventType: string;
  /** Customer-entered event name; optional for older saved estimates. */
  eventName?: string;
  eventDate: string;
  days: number;
  hoursPerDay: number;
  attendees: number;
  region: RegionKey;
  extraStaff: number;
  /** 전날 사전 설치 */
  setupDayBefore?: boolean;
  items: QuoteItem[];
}

export interface QuoteLine {
  service: ServiceKey | 'common';
  label: string;
  detail: string;
  amount: number;
  /** 금액이 확정되지 않아 합계에서 빼고 "상담 후 산정"으로 보여 주는 줄 */
  tbd?: boolean;
}

export interface QuoteResult {
  lines: QuoteLine[];
  supply: number;
  vat: number;
  total: number;
  warnings: string[];
  /** 조건 안내 (커스텀 개발 조건 등) — 화면과 가견적서 유의사항에 표시 */
  notes: string[];
}

const clampInt = (value: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Perfume participants are the total across all operating days, not per day.
 * Keep the customer's team preference separate from automatic capacity increases,
 * so reducing guests or extending the schedule can release automatic teams. */
export function getPerfumeStaffing(options: Pick<PerfumeOptions, 'guests' | 'extraTeams' | 'requestedExtraTeams'>, schedule: Pick<QuoteInput, 'days' | 'hoursPerDay'>) {
  const guests = clampInt(options.guests, PERFUME.minGuests, 5000, 100);
  const days = clampInt(schedule.days, 1, 60, 1);
  const hoursPerDay = clampInt(schedule.hoursPerDay, 1, 14, COMMON.baseHours);
  const capacityPerTeam = PERFUME.guestsPerTeamHour * hoursPerDay * days;
  const requiredTeams = Math.ceil(guests / capacityPerTeam);
  const minimumTeams = Math.max(PERFUME.includedTeams, requiredTeams);
  const requestedExtraTeams = clampInt(options.requestedExtraTeams ?? options.extraTeams, 0, Number.MAX_SAFE_INTEGER - PERFUME.includedTeams, 0);
  const teams = Math.max(minimumTeams, PERFUME.includedTeams + requestedExtraTeams);
  return {
    days, hoursPerDay, capacityPerTeam, minimumTeams, teams, requestedExtraTeams,
    automaticTeams: teams - PERFUME.includedTeams - requestedExtraTeams,
    capacity: teams * capacityPerTeam,
    requiresConsultation: teams > PERFUME.standardTeams,
  };
}

/** 키오스크는 보유 대수(KIOSK.maxKiosks)를 AI 키오스크와 AI 향수 분석용 키오스크가 나눠 쓴다.
 *  `key` 항목이 쓸 수 있는 대수 = 보유 대수 − 다른 항목이 쓰는 대수 (2026-11-22: 4대를 넘겨 고를 수 없게) */
export function kioskRoom(input: Pick<QuoteInput, 'items'>, key: 'rental' | 'acscent'): number {
  const used = input.items.reduce((n, i) => n + (key !== 'rental' && i.key === 'rental' ? i.options.kiosks : key !== 'acscent' && i.key === 'acscent' ? (i.options.analysisKiosks ?? 0) : 0), 0);
  return Math.max(0, KIOSK.maxKiosks - used);
}

/** Resolve teams in the stored/UI model as well as pricing, keeping SVG headcount
 * and summaries in sync. Legacy extraTeams remain the customer's preference.
 * 키오스크 합계도 보유 대수 안으로 맞춘다 — 넘치면 향수 분석용 키오스크를 줄인다(AI 키오스크는 최소 1대라서). */
export function normalizePerfumeStaffing(input: QuoteInput): QuoteInput {
  const analysisRoom = kioskRoom(input, 'acscent');
  // 운영일이 길면 키오스크·포토부스를 상시 운영 요금으로 (2026-11-27) — 견적 화면의 모든 변경이 이 함수를 지나므로 여기서 함께 맞춘다
  return applyLongRunPricing({ ...input, items: input.items.map((item) => {
    if (item.key !== 'acscent') return item;
    const staffing = getPerfumeStaffing(item.options, input);
    const options = { ...item.options, extraTeams: staffing.teams - PERFUME.includedTeams };
    if ((options.analysisKiosks ?? 0) > analysisRoom) options.analysisKiosks = analysisRoom;
    if (staffing.automaticTeams > 0) options.requestedExtraTeams = staffing.requestedExtraTeams;
    else delete options.requestedExtraTeams;
    return { ...item, options };
  }) });
}

/** AI 조향사 팀이 인원 때문에 자동으로 늘었을 때, 하루 운영 시간을 조금 늘리면 팀이 줄어 더 싸지는지 (2026-11-27)
 *  예: 경상 250명 · 하루 6시간이면 2팀(출장비 2배)인데 7시간이면 1팀 — 연장 운영비보다 출장비가 더 줄어든다.
 *  하루 2시간 안에서 가장 많이 줄어드는 시간을 고르고, 공급가(부가세 별도) 차이를 돌려준다. */
export function perfumeHoursSuggestion(input: QuoteInput): { hours: number; teams: number; saving: number } | null {
  const perfume = input.items.find((i) => i.key === 'acscent');
  if (!perfume || perfume.key !== 'acscent' || perfume.options.guestsPending) return null;
  const now = getPerfumeStaffing(perfume.options, input);
  if (now.automaticTeams <= 0) return null;
  const current = calculateQuote(input).supply;
  let best: { hours: number; teams: number; saving: number } | null = null;
  // 행사 일정을 크게 바꾸라고 권하지 않는다 — 하루 2시간 안쪽만 본다
  for (let hours = input.hoursPerDay + 1; hours <= Math.min(14, input.hoursPerDay + 2); hours++) {
    const next = normalizePerfumeStaffing({ ...input, hoursPerDay: hours });
    const nextPerfume = next.items.find((i) => i.key === 'acscent');
    if (!nextPerfume || nextPerfume.key !== 'acscent') continue;
    const teams = getPerfumeStaffing(nextPerfume.options, next).teams;
    if (teams >= now.teams) continue;
    const saving = current - calculateQuote(next).supply;
    if (saving > 0 && (!best || saving > best.saving)) best = { hours, teams, saving };
  }
  return best;
}

/* ── 오래 운영하는 행사: 상시 운영(월 단위)으로 계산 ─────────────────
   2026-11-27 사용자: 14일 · 하루 14시간 키오스크 견적이 1,033만원(일 단위 + 연장 운영)으로 나와 고객이 떠났다.
   같은 기기를 한 달 두는 상시 운영이 더 싸면, 운영일을 넣는 순간 상시 운영 요금으로 바꾸고 화면에 말풍선으로 알린다. */

type LongRunKey = 'rental' | 'photoBooth';

/** 운영일을 달로 (30일마다 1개월) */
export const longRunMonths = (days: number) => Math.max(1, Math.ceil(days / LONG_RUN.daysPerMonth));

/** 하루 단위로 빌릴 때의 기기 비용 (1일차 + 추가 운영일 + 기기 연장 운영) — 상시 운영과 견줄 몫만, 부가세 별도 */
export function eventDeviceCost(key: LongRunKey, units: number, schedule: Pick<QuoteInput, 'days' | 'hoursPerDay'>): number {
  const extraDays = Math.max(0, schedule.days - 1);
  const overtime = COMMON.extraHourPerDay * units * Math.max(0, schedule.hoursPerDay - COMMON.baseHours) * schedule.days;
  return key === 'rental'
    ? KIOSK.firstKiosk + KIOSK.extraKiosk * (units - 1) + KIOSK.extraDayPerKiosk * units * extraDays + overtime
    : PHOTO_BOOTH.firstBooth + PHOTO_BOOTH.extraBooth * (units - 1) + PHOTO_BOOTH.extraDayPerBooth * units * extraDays + overtime;
}

/** 상시 운영 요금 (대당 월 × 대수 × 개월), 부가세 별도 */
export const monthlyDeviceCost = (key: LongRunKey, units: number, months: number) =>
  (key === 'rental' ? KIOSK.monthlyPerKiosk : PHOTO_BOOTH.monthlyPerBooth) * units * months;

/** 상시 운영으로 바꿔야 하면 그 금액을, 아니면 null */
export function longRunPlan(key: LongRunKey, units: number, schedule: Pick<QuoteInput, 'days' | 'hoursPerDay'>) {
  if (schedule.days < LONG_RUN.minDays) return null;
  const months = longRunMonths(schedule.days);
  const eventCost = eventDeviceCost(key, units, schedule);
  const monthlyCost = monthlyDeviceCost(key, units, months);
  return monthlyCost < eventCost ? { months, eventCost, monthlyCost, saving: eventCost - monthlyCost } : null;
}

/** 1대 · 기본 운영 시간일 때 상시 운영 요금으로 바뀌는 첫 운영일 — 안내 글의 「N일부터」에 쓴다 */
export function monthlyFromDay(key: LongRunKey): number {
  for (let days = LONG_RUN.minDays; days <= LONG_RUN.daysPerMonth; days++) {
    if (longRunPlan(key, 1, { days, hoursPerDay: COMMON.baseHours })) return days;
  }
  return LONG_RUN.daysPerMonth;
}

/** 운영일·시간에 맞춰 키오스크·포토부스의 요금 방식을 정한다.
 *  고객이 직접 고른 상시 운영(예전 견적 화면의 '매달 계속 이용')은 건드리지 않고, 자동으로 바꾼 것만 되돌린다. */
export function applyLongRunPricing(input: QuoteInput): QuoteInput {
  let changed = false;
  const items = input.items.map((item): QuoteItem => {
    if (item.key === 'rental') {
      const o = item.options;
      if (o.mode === 'monthly' && !o.autoMonthly) return item;
      const plan = longRunPlan('rental', o.kiosks, input);
      if (plan) {
        if (o.mode === 'monthly' && o.months === plan.months && o.autoMonthly) return item;
        changed = true;
        return { key: 'rental', options: { ...o, mode: 'monthly', months: plan.months, autoMonthly: true } };
      }
      if (!o.autoMonthly) return item;
      changed = true;
      const options: KioskOptions = { ...o, mode: 'event', months: 1 };
      delete options.autoMonthly;
      return { key: 'rental', options };
    }
    if (item.key === 'photoBooth') {
      const o = item.options;
      const plan = longRunPlan('photoBooth', o.booths, input);
      if (plan) {
        if (o.mode === 'monthly' && o.months === plan.months) return item;
        changed = true;
        return { key: 'photoBooth', options: { ...o, mode: 'monthly', months: plan.months, autoMonthly: true } };
      }
      if (o.mode !== 'monthly' && o.months === undefined && o.autoMonthly === undefined) return item;
      changed = true;
      const options: PhotoBoothOptions = { ...o };
      delete options.mode; delete options.months; delete options.autoMonthly;
      return { key: 'photoBooth', options };
    }
    return item;
  });
  return changed ? { ...input, items } : input;
}

/** perfumeGuests: 향수 인원을 이미 알 때만 넘긴다 (미리 짜 둔 구성 · 테스트). 견적 화면에서 담을 때는 넘기지 않는다 */
export function defaultOptions(key: ServiceKey, perfumeGuests?: number): QuoteItem {
  switch (key) {
    case 'acscent':
      // 향수 인원은 행사 인원과 따로, 고객이 직접 적는다 (2026-11-23) — 적기 전에는 최소 인원(최소 금액)으로 두고 '미입력'으로 표시한다
      return { key, options: perfumeGuests === undefined
        ? { guests: PERFUME.minGuests, guestsPending: true, volume: '10ml', extraTeams: 0, customScent: false, premiumPackaging: false }
        : { guests: Math.max(PERFUME.minGuests, Math.min(perfumeGuests, 5000)), volume: '10ml', extraTeams: 0, customScent: false, premiumPackaging: false } };
    case 'photoBooth':
      return { key, options: { booths: 1, extraStyles: 0, extraPrintRolls: 0, photocard: false, wrapping: false } };
    case 'rental':
      return { key, options: { mode: 'event', kiosks: 1, months: 1, printer: false, extraContents: 0, custom: 'none' } };
    case 'mediaArt':
      return { key, options: { grade: 'standard', extraSensors: 0, sensorType: 'image' } };
    case 'spatialDesign':
      return { key, options: { size: 'booth3x3', pyeong: 10, photoZone: false, lighting: false } };
    case 'custom':
      return { key, options: { scope: 'standard', consulting: false, maintenanceMonths: 0, pgIntegration: false } };
  }
}

/** 외부 입력(요청 본문·저장된 값)을 안전한 범위로 정리한다 */
export function sanitizeInput(raw: unknown): QuoteInput {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const region: RegionKey = normalizeRegion(r.region);
  const items: QuoteItem[] = [];
  const seen = new Set<string>();
  for (const it of Array.isArray(r.items) ? r.items.slice(0, 6) : []) {
    const key = (it as { key?: string })?.key as ServiceKey;
    if (!key || seen.has(key) || !(key in SERVICE_TEXT)) continue;
    seen.add(key);
    const o = ((it as { options?: unknown }).options ?? {}) as Record<string, unknown>;
    const base = defaultOptions(key);
    switch (key) {
      case 'acscent':
        items.push({ key, options: {
          guests: clampInt(o.guests, PERFUME.minGuests, 5000, 100),
          ...(o.guestsPending === true ? { guestsPending: true } : {}),
          volume: o.volume === '50ml' ? '50ml' : '10ml',
          extraTeams: clampInt(o.extraTeams, 0, Number.MAX_SAFE_INTEGER - PERFUME.includedTeams, 0),
          ...(o.requestedExtraTeams === undefined ? {} : { requestedExtraTeams: clampInt(o.requestedExtraTeams, 0, Number.MAX_SAFE_INTEGER - PERFUME.includedTeams, 0) }),
          customScent: o.customScent === true,
          premiumPackaging: o.premiumPackaging === true && o.customBox !== true,
          customBox: o.customBox === true && clampInt(o.guests, PERFUME.minGuests, 5000, 100) >= PERFUME.customBox.minGuests,
          analysisKiosks: clampInt(o.analysisKiosks, 0, KIOSK.maxKiosks, 0),
        } });
        break;
      case 'photoBooth': {
        const templateSlugs = o.templateSlugs === undefined ? undefined : normalizePhotoBoothTemplateSlugs(o.templateSlugs);
        items.push({ key, options: {
          booths: clampInt(o.booths, 1, PHOTO_BOOTH.maxBooths, 1),
          extraStyles: templateSlugs === undefined ? clampInt(o.extraStyles, 0, 20, 0) : Math.max(0, templateSlugs.length - PHOTO_BOOTH.includedStyles),
          extraPrintRolls: clampInt(o.extraPrintRolls, 0, 50, 0),
          photocard: false, // 포토카드 출력 옵션은 없앴다 (예전 저장본·링크 호환용 필드)
          wrapping: o.wrapping === true,
          customStyles: clampInt(o.customStyles, 0, 10, 0),
          custom: o.custom === 'flow' || o.custom === 'dedicated' ? o.custom : 'none',
          ...(templateSlugs === undefined ? {} : { templateSlugs }),
          ...(o.mode === 'monthly' && o.autoMonthly === true ? { mode: 'monthly' as const, months: clampInt(o.months, 1, 24, 1), autoMonthly: true as const } : {}),
        } });
        break;
      }
      case 'rental': {
        const kiosks = clampInt(o.kiosks, 1, KIOSK.maxKiosks, 1);
        const experienceSlugs = o.experienceSlugs === undefined ? undefined : normalizeKioskExperienceSlugs(o.experienceSlugs, kiosks);
        items.push({ key, options: {
          mode: o.mode === 'monthly' ? 'monthly' : 'event',
          kiosks,
          months: clampInt(o.months, 1, 24, 1),
          printer: false, // 프린터는 키오스크에 내장 — 예전 저장값의 printer: true 도 비용 없이 지운다
          extraContents: experienceSlugs === undefined ? clampInt(o.extraContents, 0, 10, 0) : 0,
          // 예전 저장값(branding: true)은 브랜드 적용으로 읽는다
          custom: o.custom === 'brand' || o.custom === 'content' || o.custom === 'dedicated' ? o.custom : o.branding === true ? 'brand' : 'none',
          experienceSlug: experienceSlugs === undefined ? (typeof o.experienceSlug === 'string' ? o.experienceSlug.slice(0, 60) : undefined) : experienceSlugs[0] || undefined,
          ...(experienceSlugs === undefined ? {} : { experienceSlugs }),
          ...(o.mode === 'monthly' && o.autoMonthly === true ? { autoMonthly: true as const } : {}),
        } });
        break;
      }
      case 'mediaArt':
        items.push({ key, options: {
          grade: o.grade === 'premium' || o.grade === 'fullCustom' ? o.grade : 'standard',
          extraSensors: clampInt(o.extraSensors, 0, 10, 0),
          sensorType: o.sensorType === 'depth' ? 'depth' : 'image',
        } });
        break;
      case 'spatialDesign':
        items.push({ key, options: {
          size: o.size === 'booth6x3' || o.size === 'large' ? o.size : 'booth3x3',
          pyeong: normalizePyeong(o.pyeong),
          ...(o.areaUnit === 'sqm' || o.areaUnit === 'pyeong' ? { areaUnit: o.areaUnit } : {}),
          photoZone: o.photoZone === true,
          lighting: o.lighting === true,
          ...(o.build === 'wood' ? { build: 'wood' as const } : {}),
        } });
        break;
      case 'custom':
        items.push({ key, options: {
          scope: o.scope === 'large' ? 'large' : 'standard',
          consulting: o.consulting === true,
          pgIntegration: o.pgIntegration === true,
          maintenanceMonths: clampInt(o.maintenanceMonths, 0, 36, 0),
        } });
        break;
      default:
        items.push(base);
    }
  }
  return normalizePerfumeStaffing({
    eventType: typeof r.eventType === 'string' ? r.eventType.slice(0, 40) : 'other',
    ...(typeof r.eventName === 'string' ? { eventName: r.eventName.trim().slice(0, 200) } : {}),
    eventDate: typeof r.eventDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.eventDate) ? r.eventDate : '',
    days: clampInt(r.days, 1, 60, 1),
    hoursPerDay: clampInt(r.hoursPerDay, 1, 14, COMMON.baseHours),
    attendees: clampInt(r.attendees, 1, 100_000, 100),
    region,
    extraStaff: clampInt(r.extraStaff, 0, 30, 0),
    setupDayBefore: r.setupDayBefore === true,
    items,
  });
}

const won = (n: number, lang: Lang) =>
  lang === 'ko' ? `${n.toLocaleString('ko-KR')}원` : `KRW ${n.toLocaleString('en-US')}`;

/** 인원 구간제: 해당 구간 단가로 계산하되, 다음 구간 최소 인원으로 계산한 금액이 더 낮으면 그 금액을 쓴다 */
export function perfumeGuestCost(guests: number, volume: '10ml' | '50ml') {
  const tier = PERFUME.tiers.find((t) => guests >= t.min && guests <= t.max) ?? PERFUME.tiers[0];
  let best = { amount: tier.unit[volume] * guests, unit: tier.unit[volume], billedGuests: guests };
  for (const next of PERFUME.tiers) {
    if (next.min <= guests) continue;
    const amount = next.unit[volume] * next.min;
    if (amount < best.amount) best = { amount, unit: next.unit[volume], billedGuests: next.min };
  }
  return best;
}

/** 포토부스가 운영 시간 동안 받을 수 있는 인원 (2026-12-09 사용자: 처리 인원 경고 · 2대 권유).
 * 예상 인원(input.attendees)은 행사 전체 기간의 체험 인원이다. 고른 테마 중 하나라도 사주 · 관상 · 손금이면 느린 속도로 센다.
 * needed: 모두 받으려면 필요한 부스 수 (최대 대수를 넘을 수 있다). */
export function getPhotoBoothThroughput(o: PhotoBoothOptions, input: Pick<QuoteInput, 'attendees' | 'days' | 'hoursPerDay'>): { perHour: number; capacity: number; needed: number; short: boolean } {
  const reading = (o.templateSlugs ?? []).some((slug) => PHOTO_BOOTH.readingTemplates.includes(slug));
  const perHour = reading ? PHOTO_BOOTH.guestsPerHour.reading : PHOTO_BOOTH.guestsPerHour.standard;
  const perBooth = perHour * Math.max(1, input.days) * Math.max(1, input.hoursPerDay);
  const booths = Math.max(1, o.booths);
  const capacity = perBooth * booths;
  return { perHour, capacity, needed: Math.ceil(input.attendees / perBooth), short: input.attendees > capacity };
}

/** 연장 운영비를 받는 단위 — 행사 현장의 기기 대수와 인력 수.
 * 기기: 포토부스 + 행사용 AI 키오스크 + 향수 분석용 키오스크 (상시 운영 키오스크·포토부스는 빼고 — 월 요금에 운영 시간이 들어 있다)
 * 인력: 조향 팀(팀당 조향사 1 + 조수 1 = 2명) + 추가 현장 운영 인력
 * 상담 후 견적인 상품(미디어 아트·공간 디자인·커스텀)은 금액이 없으므로 세지 않는다. */
export function getOvertimeUnits(input: QuoteInput): { devices: number; staff: number } {
  let devices = 0;
  let staff = input.extraStaff;
  for (const item of input.items) {
    if (item.key === 'photoBooth' && item.options.mode !== 'monthly') devices += item.options.booths;
    else if (item.key === 'rental' && item.options.mode !== 'monthly') devices += item.options.kiosks;
    else if (item.key === 'acscent') {
      devices += item.options.analysisKiosks ?? 0;
      staff += getPerfumeStaffing(item.options, input).teams * 2;
    }
  }
  return { devices, staff };
}

export function calculateQuote(input: QuoteInput, lang: Lang = 'ko'): QuoteResult {
  const L = (ko: string, en: string) => (lang === 'ko' ? ko : en);
  const lines: QuoteLine[] = [];
  const warnings: string[] = [];
  const days = input.days;
  const extraDays = Math.max(0, days - 1);
  const name = (key: ServiceKey) => SERVICE_TEXT[key].name[lang];
  const notes: string[] = [];
  const longRunNote = (key: LongRunKey, units: number, months: number) => {
    const eventCost = eventDeviceCost(key, units, input);
    const what = key === 'rental' ? L('AI 키오스크', 'AI Kiosk') : L('AI 포토부스', 'AI Photo Booth');
    return L(
      `${what}: ${days}일 운영이라 하루 단위 요금(${won(eventCost, lang)})보다 낮은 상시 운영 요금(월 단위, ${won(monthlyDeviceCost(key, units, months), lang)})으로 계산했습니다. 상시 운영 요금에는 운영 시간 연장이 포함됩니다.`,
      `${what}: for ${days} days, the long-term monthly rate (${won(monthlyDeviceCost(key, units, months), lang)}) is lower than the daily rate (${won(eventCost, lang)}), so it is applied. Extended hours are included.`);
  };
  // 포토부스·키오스크 커스텀 개발비 합계와 필요한 준비 기간(일)
  let devAmount = 0;
  let lead = 0;

  for (const item of input.items) {
    switch (item.key) {
      case 'acscent': {
        const o = item.options;
        const cost = perfumeGuestCost(o.guests, o.volume);
        const billedNote = cost.billedGuests > o.guests
          ? L(` (다음 구간 ${cost.billedGuests}명 기준이 더 낮아 적용)`, ` (billed at the ${cost.billedGuests}-guest tier, which is lower)`)
          : '';
        lines.push({ service: 'acscent', label: name('acscent'), detail: L(
          `${o.volume} · ${o.guests}명 × ${won(cost.unit, lang)}${billedNote}`,
          `${o.volume} · ${o.guests} guests × ${won(cost.unit, lang)}${billedNote}`), amount: cost.amount });
        const staffing = getPerfumeStaffing(o, input);
        const teams = staffing.teams;
        const travel = PERFUME.teamTravel[input.region];
        lines.push({ service: 'acscent', label: L('조향 팀 출장비', 'Perfumer team travel'), detail: L(
          `조향사 1 + 조수 1 · ${teams}팀 × ${days}일 × ${won(travel, lang)}`,
          `1 perfumer + 1 assistant · ${teams} team(s) × ${days} day(s) × ${won(travel, lang)}`), amount: travel * teams * days });
        // 최소 금액 (서울 99만원, 다른 지역은 출장비 차이만큼 더함)
        const minimum = PERFUME.minimumCharge + (travel - PERFUME.teamTravel.seoul);
        const perfumeSubtotal = cost.amount + travel * teams * days;
        if (perfumeSubtotal < minimum) {
          lines.push({ service: 'acscent', label: L('최소 금액 보정', 'Minimum charge adjustment'), detail: L(
            `AI 조향사 최소 금액 ${won(minimum, lang)}에 맞춤`,
            `Brought up to the AI Perfume minimum of ${won(minimum, lang)}`), amount: minimum - perfumeSubtotal });
        }
        if (o.customScent) lines.push({ service: 'acscent', label: L('커스텀 향 디자인', 'Custom scent design'), detail: L('브랜드 전용 향 개발', 'Signature scent for the brand'), amount: PERFUME.customScent });
        if (o.premiumPackaging) {
          const pack = PERFUME.premiumPackaging[o.volume];
          lines.push({ service: 'acscent', label: L('고급 선물 포장', 'Premium gift packaging'), detail: L(
            `기본 AC'SCENT 브랜드 패키지 · ${o.volume} ${o.guests}병 × ${won(pack, lang)}`,
            `Standard AC'SCENT brand package · ${o.volume} ${o.guests} bottles × ${won(pack, lang)}`), amount: pack * o.guests });
        }
        if (o.customBox && o.guests >= PERFUME.customBox.minGuests) {
          lines.push({ service: 'acscent', label: L('전용 디자인 단박스', 'Custom-designed gift box'), detail: L(
            `새 디자인 단박스 제작 · 디자인비 포함 최소 금액 · ${o.guests}병 · 상담 후 확정`,
            `New box design and production · minimum incl. design · ${o.guests} bottles · confirmed after consultation`), amount: PERFUME.customBox.minimum });
          notes.push(L(
            `전용 디자인 단박스는 ${PERFUME.customBox.minGuests}명 이상 행사에서 제작할 수 있으며, 디자인비 포함 ${won(PERFUME.customBox.minimum, lang)}부터입니다. 수량·사양·일정에 따라 상담 후 금액을 확정합니다.`,
            `Custom-designed gift boxes are available for ${PERFUME.customBox.minGuests}+ guests, from ${won(PERFUME.customBox.minimum, lang)} including design. The final price depends on quantity, spec and schedule and is set after consultation.`));
        }
        // 분석 방식: 기본은 방문객 휴대폰 QR 웹 분석, 선택 시 분석용 AI 키오스크
        const ak = o.analysisKiosks ?? 0;
        if (ak > 0) {
          lines.push({ service: 'acscent', label: L('분석용 AI 키오스크', 'Analysis kiosks'), detail: L(
            `${ak}대 · 조향 팀이 함께 운반·운영`, `${ak} kiosk(s) · carried and run by the perfumer team`), amount: PERFUME.analysisKiosk * ak });
          if (extraDays) lines.push({ service: 'acscent', label: L('분석용 키오스크 추가 운영일', 'Analysis kiosk extra days'), detail: L(
            `${ak}대 × ${extraDays}일 × ${won(PERFUME.analysisKioskExtraDay, lang)}`, `${ak} × ${extraDays} day(s) × ${won(PERFUME.analysisKioskExtraDay, lang)}`),
            amount: PERFUME.analysisKioskExtraDay * ak * extraDays });
        }
        if (staffing.requiresConsultation) {
          warnings.push(L(
            `AI 조향사: 조향 ${teams}팀을 선택했습니다. 기본 운영 규모(${PERFUME.standardTeams}팀)를 초과해 상담이 필요합니다. 선택한 팀 수의 출장비를 가견적에 반영했으며, 인력 배치·운영 계획과 최종 금액은 상담 후 확정합니다.`,
            `AI Perfume: ${teams} perfumer teams selected. This exceeds our standard ${PERFUME.standardTeams}-team setup and requires consultation. Travel fees for all selected teams are included in this estimate; staffing, the operating plan and final price will be confirmed after consultation.`));
        }
        break;
      }
      case 'photoBooth': {
        const o = item.options;
        const templates = getPhotoBoothTemplates(o.templateSlugs);
        const extraStyles = o.templateSlugs === undefined ? o.extraStyles : Math.max(0, templates.length - PHOTO_BOOTH.includedStyles);
        const templateDetail = templates.length ? L(` · 선택한 기존 템플릿: ${templates.map((template) => template.name.ko).join(', ')}`, ` · Selected existing templates: ${templates.map((template) => template.name.en).join(', ')}`) : '';
        const months = o.mode === 'monthly' ? (o.months ?? 1) : 0;
        if (months) {
          // 오래 운영하는 행사 — 하루 단위보다 싼 상시 운영(월 단위) 요금 (applyLongRunPricing, 2026-11-27)
          lines.push({ service: 'photoBooth', label: L('AI 포토부스 상시 운영', 'AI Photo Booth long-term'), detail: L(
            `${o.booths}대 × ${months}개월 × ${won(PHOTO_BOOTH.monthlyPerBooth, lang)} (${days}일 운영 · AI 스타일 ${PHOTO_BOOTH.includedStyles}종·인화 월 ${PHOTO_BOOTH.printsPerRoll}장·프레임 1종·운송·설치 포함, 운영 인력 별도)`,
            `${o.booths} booth(s) × ${months} month(s) × ${won(PHOTO_BOOTH.monthlyPerBooth, lang)} (${days} days · 2 AI styles, ${PHOTO_BOOTH.printsPerRoll} prints a month, 1 frame, delivery & setup; staff not included)`) + templateDetail,
            amount: PHOTO_BOOTH.monthlyPerBooth * o.booths * months });
          notes.push(longRunNote('photoBooth', o.booths, months));
        } else {
          const first = PHOTO_BOOTH.firstBooth + PHOTO_BOOTH.extraBooth * (o.booths - 1);
          lines.push({ service: 'photoBooth', label: name('photoBooth'), detail: L(
            `${o.booths}대 · 1일차 (AI 스타일 ${PHOTO_BOOTH.includedStyles}종·인화 ${PHOTO_BOOTH.printsPerRoll}장·프레임 1종·운송·설치 포함, 운영 인력 별도)`,
            `${o.booths} booth(s) · day 1 (2 AI styles, ${PHOTO_BOOTH.printsPerRoll} prints, 1 frame, delivery & setup; staff not included)`) + templateDetail, amount: first });
          if (extraDays) lines.push({ service: 'photoBooth', label: L('포토부스 추가 운영일', 'Photo booth extra days'), detail: L(
            `${o.booths}대 × ${extraDays}일 × ${won(PHOTO_BOOTH.extraDayPerBooth, lang)}`,
            `${o.booths} booth(s) × ${extraDays} day(s) × ${won(PHOTO_BOOTH.extraDayPerBooth, lang)}`), amount: PHOTO_BOOTH.extraDayPerBooth * o.booths * extraDays });
        }
        if (extraStyles) lines.push({ service: 'photoBooth',
          label: o.templateSlugs === undefined ? L('AI 스타일 추가', 'Extra AI styles') : L('기존 AI 템플릿 추가', 'Additional existing AI templates'),
          detail: o.templateSlugs === undefined ? L(`${extraStyles}종`, `${extraStyles}`) : L(`${extraStyles}종 × ${won(PHOTO_BOOTH.extraStyle, lang)} · 기본 ${PHOTO_BOOTH.includedStyles}종 초과분`, `${extraStyles} × ${won(PHOTO_BOOTH.extraStyle, lang)} beyond the ${PHOTO_BOOTH.includedStyles} included styles`),
          amount: PHOTO_BOOTH.extraStyle * extraStyles });
        if (o.extraPrintRolls) lines.push({ service: 'photoBooth', label: L('인화 추가', 'Extra prints'), detail: L(`${o.extraPrintRolls}롤 (${o.extraPrintRolls * PHOTO_BOOTH.printsPerRoll}장)`, `${o.extraPrintRolls} roll(s) (${o.extraPrintRolls * PHOTO_BOOTH.printsPerRoll} prints)`), amount: PHOTO_BOOTH.extraPrintRoll * o.extraPrintRolls });
        if (o.wrapping) lines.push({ service: 'photoBooth', label: L('부스 랩핑', 'Booth wrapping'), detail: '', amount: PHOTO_BOOTH.wrapping * o.booths });
        if (o.customStyles) {
          const t = CUSTOM_DEV_TEXT.boothStyle;
          lines.push({ service: 'photoBooth', label: L(`포토부스 커스텀 — ${t.name.ko}`, `Photo booth custom — ${t.name.en}`), detail: `${L(`${o.customStyles}종`, `${o.customStyles}`)} · ${t.scope[lang]}`, amount: CUSTOM_DEV.boothStyle * o.customStyles });
          devAmount += CUSTOM_DEV.boothStyle * o.customStyles;
          lead = Math.max(lead, CUSTOM_DEV.leadDays.style);
        }
        if (o.custom && o.custom !== 'none') {
          const t = CUSTOM_DEV_TEXT.booth[o.custom];
          lines.push({ service: 'photoBooth', label: L(`포토부스 커스텀 — ${t.name.ko}`, `Photo booth custom — ${t.name.en}`), detail: `${t.scope[lang]} · ${L('1회 개발비', 'one-time')}`, amount: CUSTOM_DEV.booth[o.custom] });
          devAmount += CUSTOM_DEV.booth[o.custom];
          lead = Math.max(lead, CUSTOM_DEV.leadDays[o.custom]);
        }
        const expectedPrints = input.attendees;
        const includedPrints = PHOTO_BOOTH.printsPerRoll * (o.booths * Math.max(1, months) + o.extraPrintRolls);
        if (expectedPrints > includedPrints) warnings.push(L(
          `AI 포토부스: 예상 인원(${input.attendees}명)이 포함 인화 매수(${includedPrints}장)보다 많습니다. 인화 추가를 고려하세요.`,
          `AI Photo Booth: expected guests (${input.attendees}) exceed included prints (${includedPrints}). Consider extra prints.`));
        const throughput = getPhotoBoothThroughput(o, input);
        if (throughput.short) {
          const { perHour, capacity, needed } = throughput;
          const reading = perHour === PHOTO_BOOTH.guestsPerHour.reading;
          warnings.push(needed <= PHOTO_BOOTH.maxBooths
            ? L(
              `AI 포토부스: 예상 인원 ${input.attendees}명은 부스 ${o.booths}대가 운영 시간 동안 받을 수 있는 약 ${capacity}명보다 많아 줄이 길어집니다(대당 시간당 약 ${perHour}명${reading ? ' · 사주 · 관상 · 손금은 입력과 풀이 때문에 느립니다' : ''}). 부스를 ${needed}대로 늘리면 모두 체험할 수 있습니다 — 2 · 3번째 부스는 대당 ${won(PHOTO_BOOTH.extraBooth, lang)}입니다.`,
              `AI Photo Booth: ${input.attendees} expected guests exceed what ${o.booths} booth(s) can serve in the operating hours (about ${capacity}; ~${perHour} per booth per hour${reading ? ' — saju, face and palm reading take longer' : ''}). ${needed} booths would serve everyone; the 2nd and 3rd booth are ${won(PHOTO_BOOTH.extraBooth, lang)} each.`)
            : L(
              `AI 포토부스: 예상 인원 ${input.attendees}명은 부스 ${o.booths}대가 운영 시간 동안 받을 수 있는 약 ${capacity}명보다 많습니다(대당 시간당 약 ${perHour}명). 최대 ${PHOTO_BOOTH.maxBooths}대로도 모자라니 운영 시간을 늘리거나 상담으로 구성을 정하세요.`,
              `AI Photo Booth: ${input.attendees} expected guests exceed what ${o.booths} booth(s) can serve (about ${capacity}; ~${perHour} per booth per hour). Even ${PHOTO_BOOTH.maxBooths} booths are not enough — extend the hours or ask us to plan the setup.`));
        }
        break;
      }
      case 'rental': {
        const o = item.options;
        const assigned = o.experienceSlugs !== undefined;
        // 같은 체험을 운영하는 기기는 묶는다 — '1–2번 키오스크: A / 3–4번 키오스크: B'
        const assignmentDetail = assigned ? ' · ' + groupKioskAssignments(getKioskAssignments(o)).map(({ slug, kiosks }) => {
          const experience = getKioskExperience(slug);
          return L(`${formatKioskNumbers(kiosks, 'ko')} 키오스크: ${experience?.name.ko ?? '상담 후 결정'}`, `${formatKioskNumbers(kiosks, 'en')}: ${experience?.name.en ?? 'Decide later'}`);
        }).join(' / ') : '';
        if (o.mode === 'monthly') {
          lines.push({ service: 'rental', label: L('AI 키오스크 상시 운영', 'AI Kiosk ongoing operation'), detail: L(
            `${o.kiosks}대 × ${o.months}개월 × ${won(KIOSK.monthlyPerKiosk, lang)} (${o.autoMonthly ? `${days}일 운영 · ` : ''}콘텐츠 월 1회 교체 포함)`,
            `${o.kiosks} kiosk(s) × ${o.months} month(s) × ${won(KIOSK.monthlyPerKiosk, lang)} (${o.autoMonthly ? `${days} days · ` : ''}monthly content refresh)`) + assignmentDetail, amount: KIOSK.monthlyPerKiosk * o.kiosks * o.months });
          if (o.autoMonthly) notes.push(longRunNote('rental', o.kiosks, o.months));
        } else {
          lines.push({ service: 'rental', label: name('rental'), detail: L(
            `${o.kiosks}대 · 1일차 (${assigned ? '대당 ' : ''}기존 체험 1종 그대로 운영·카메라·영수증형 프린터 내장·운반·설치 포함, 운영 인력 별도)`,
            `${o.kiosks} kiosk(s) · day 1 (1 existing experience${assigned ? ' per kiosk' : ''} as-is, camera, built-in receipt printer, delivery & setup; staff not included)`) + assignmentDetail, amount: KIOSK.firstKiosk + KIOSK.extraKiosk * (o.kiosks - 1) });
          if (extraDays) lines.push({ service: 'rental', label: L('키오스크 추가 운영일', 'Kiosk extra days'), detail: L(
            `${o.kiosks}대 × ${extraDays}일 × ${won(KIOSK.extraDayPerKiosk, lang)}`,
            `${o.kiosks} kiosk(s) × ${extraDays} day(s) × ${won(KIOSK.extraDayPerKiosk, lang)}`), amount: KIOSK.extraDayPerKiosk * o.kiosks * extraDays });
        }
        if (o.custom && o.custom !== 'none') {
          const t = CUSTOM_DEV_TEXT.kiosk[o.custom];
          lines.push({ service: 'rental', label: L(`키오스크 커스텀 — ${t.name.ko}`, `Kiosk custom — ${t.name.en}`), detail: `${t.scope[lang]} · ${L('1회 개발비', 'one-time')}`, amount: CUSTOM_DEV.kiosk[o.custom] });
          devAmount += CUSTOM_DEV.kiosk[o.custom];
          lead = Math.max(lead, CUSTOM_DEV.leadDays[o.custom]);
        }
        if (!assigned && o.extraContents) lines.push({ service: 'rental', label: L('체험 콘텐츠 추가', 'Extra experiences'), detail: L(`${o.extraContents}종`, `${o.extraContents}`), amount: KIOSK.extraContent * o.extraContents });
        break;
      }
      case 'mediaArt':
      case 'spatialDesign':
      case 'custom':
        lines.push({ service: item.key, label: name(item.key),
          detail: L('별도 문의가 필요합니다. 상담 후 견적을 안내해 드립니다.', 'Please contact us for a separate quote.'),
          amount: 0, tbd: true });
        break;
    }
  }

  // 고객이 고른 매장 상시 운영(키오스크)만 현장 행사에서 뺀다 — 운영일이 길어 자동으로 바뀐 상시 운영은 여전히 행사라서 설치·인력을 받는다
  const hasOnsite = input.items.some((i) => !isConsultationService(i.key) && !(i.key === 'rental' && i.options.mode === 'monthly' && !i.options.autoMonthly));
  // 키오스크 합계는 normalizePerfumeStaffing 이 보유 대수 안으로 맞추므로 따로 경고하지 않는다 (2026-11-22)
  if (hasOnsite && input.setupDayBefore) {
    lines.push({ service: 'common', label: L('전날 사전 설치', 'Setup the day before'), detail: L('2인 · 행사 전날 설치', '2 people · day before the event'), amount: COMMON.setupDayBefore });
  }
  if (hasOnsite && input.extraStaff > 0) {
    lines.push({ service: 'common', label: L('현장 운영 인력', 'On-site staff'), detail: L(
      `${input.extraStaff}명 × ${days}일 × ${won(COMMON.staffPerDay, lang)}`,
      `${input.extraStaff} × ${days} day(s) × ${won(COMMON.staffPerDay, lang)}`), amount: COMMON.staffPerDay * input.extraStaff * days });
  }
  const extraHours = Math.max(0, input.hoursPerDay - COMMON.baseHours);
  if (hasOnsite && extraHours > 0) {
    // 연장 운영은 현장에서 돌아가는 기기 1대·인력 1명마다 받는다
    const { devices, staff } = getOvertimeUnits(input);
    const units = devices + staff;
    if (units > 0) {
      const who = [
        devices ? L(`기기 ${devices}대`, `${devices} device(s)`) : '',
        staff ? L(`인력 ${staff}명`, `${staff} staff`) : '',
      ].filter(Boolean).join(' + ');
      lines.push({ service: 'common', label: L('연장 운영', 'Extended hours'), detail: L(
        `${who} · 기본 ${COMMON.baseHours}시간 초과 ${extraHours}시간 × ${days}일 × ${won(COMMON.extraHourPerDay, lang)}`,
        `${who} · ${extraHours} h beyond ${COMMON.baseHours} h × ${days} day(s) × ${won(COMMON.extraHourPerDay, lang)}`), amount: COMMON.extraHourPerDay * units * extraHours * days });
    }
  }
  // 지역 운송비 (행사당 1회): 용달이 필요한 상품이 있으면 용달 기준, 키오스크만 있으면 직접 운반 기준
  const needsTruck = input.items.some((i) => i.key === 'photoBooth');
  const hasKiosk = input.items.some((i) => i.key === 'rental');
  const travel = needsTruck ? COMMON.travel[input.region] : hasKiosk ? KIOSK.travel[input.region] : 0;
  if (travel > 0) {
    lines.push({ service: 'common', label: L('지역 운송비', 'Regional transport'), detail: L('설치·철수 운송, 행사당 1회', 'setup & teardown transport, once per event'), amount: travel });
  }

  // 긴급 제작: 행사 일자가 필요한 준비 기간보다 가까우면 개발비의 30%
  if (devAmount > 0) {
    notes.push(CUSTOM_TERMS[lang]);
    if (input.eventDate) {
      const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
      const daysLeft = Math.round((Date.parse(input.eventDate) - Date.parse(today)) / 86400000);
      if (daysLeft < lead) {
        lines.push({ service: 'common', label: L('긴급 제작', 'Rush production'), detail: L(
          `행사까지 ${Math.max(0, daysLeft)}일 · 커스텀 준비 기간 ${lead}일 미만 · 개발비의 ${Math.round(CUSTOM_DEV.rushRate * 100)}%`,
          `${Math.max(0, daysLeft)} day(s) to the event, under the ${lead}-day lead time · ${Math.round(CUSTOM_DEV.rushRate * 100)}% of development`),
          amount: Math.round(devAmount * CUSTOM_DEV.rushRate) });
      }
    }
  }

  const supply = lines.filter((l) => !l.tbd).reduce((sum, l) => sum + l.amount, 0);
  const vat = Math.round(supply * COMMON.vatRate);
  return { lines, supply, vat, total: supply + vat, warnings, notes };
}

/** 서비스별 시작가 (옵션 최소, 1일, 서울) — 서비스 페이지·스펙 카드용 */
export function startingPrice(key: ServiceKey): number {
  switch (key) {
    case 'acscent': return Math.max(PERFUME.minimumCharge, PERFUME.tiers[0].unit['10ml'] * PERFUME.minGuests + PERFUME.teamTravel.seoul);
    case 'photoBooth': return PHOTO_BOOTH.firstBooth;
    case 'rental': return KIOSK.firstKiosk;
    case 'mediaArt':
    case 'spatialDesign':
    case 'custom': return 0; // A separate inquiry is required; there is no online starting price.
  }
}

/** 체험(slug)에서 견적으로 넘어올 때 미리 담을 서비스 */
/** 체험서비스 포트폴리오에서 포토부스 프로그램인 것 — 분류(pillar)가 운세 · 크리에이티브여도 포토부스 가격 · 견적 (2026-11-26 사용자) */
const BOOTH_PROGRAM_SLUGS = new Set(['ai-fortune-robot', 'ai-face-reading', 'ai-palm-reading', 'ai-traditional-painter']);
/** 포토부스(영상판)로 견적하지만 AI 키오스크 체험 목록에도 남아 있는 프로그램 — 손금은 2026-12-09 포토부스 영상판이 나왔고 키오스크 기본판도 그대로 */
export const ALSO_ON_KIOSK_SLUGS: ReadonlySet<string> = new Set(['ai-palm-reading']);

export function serviceForExperience(slug: string, pillar: string | undefined): ServiceKey | null {
  if (slug === 'ai-scent-soulmate') return 'acscent';
  if (BOOTH_PROGRAM_SLUGS.has(slug)) return 'photoBooth';
  if (!pillar) return null;
  if (pillar === 'ai-photo') return 'photoBooth';
  if (pillar === 'ai-immersive') return 'mediaArt';
  return 'rental';
}

/** 금액을 한글로 (가견적서의 "일금 ○○원정") */
export function koreanAmount(n: number): string {
  if (n === 0) return '영';
  const digits = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  const small = ['', '십', '백', '천'];
  const big = ['', '만', '억', '조'];
  let out = '';
  let group = 0;
  while (n > 0) {
    const part = n % 10000;
    if (part > 0) {
      let s = '';
      let p = part;
      for (let i = 0; i < 4 && p > 0; i++) {
        const d = p % 10;
        if (d) s = digits[d] + small[i] + s;
        p = Math.floor(p / 10);
      }
      out = s + big[group] + out;
    }
    n = Math.floor(n / 10000);
    group++;
  }
  return out;
}
