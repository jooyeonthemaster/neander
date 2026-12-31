'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { DatePicker } from '@/components/ui/DatePicker';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform, type Variants } from 'motion/react';
import { ArrowLeft, ArrowRight, Check as CheckIcon, ChevronRight, ChevronUp, FileDown, Loader2, MessageSquare, Plus, ReceiptText, Trash2, X } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { FoldChevron } from '@/components/ui/FoldChevron';
import { cn } from '@/lib/utils';
import { isValidEmail } from '@/lib/email';
import { smoothScrollIntoView, smoothScrollBy } from '@/lib/smooth-scroll';
import { trackEvent } from '@/lib/analytics/tracker';
import { sendNaverLead } from '@/lib/analytics/naver-wcs';
import { recordQuote, recordQuoteScreen, recordQuoteTotal, startQuoteJourney } from '@/lib/analytics/quote-journey';
import { createInquiry } from '@/lib/firebase/inquiries';
import { MarketingConsent } from '@/components/site/MarketingConsent';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { REFERRAL_OPTIONS } from '@/lib/inquiry-referral';
import { getExperienceBySlug } from '@/data/experiences';
import { PRODUCTS } from '@/data/products';
import {
  COMMON, ESTIMATE_DISCLAIMER, LONG_RUN, RECIPIENT_FALLBACK, REGION_NOTE, REGIONS, SERVICE_ORDER, SERVICE_TEXT, isConsultationService,
  type Lang, type RegionKey, type ServiceKey,
} from '@/lib/quote/catalog';
import {
  calculateQuote, defaultOptions, normalizePerfumeStaffing, sanitizeInput, serviceForExperience, startingPrice,
  type QuoteInput, type QuoteItem, type QuoteResult, type SpaceOptions,
} from '@/lib/quote/engine';
import { normalizePreviewInput } from '@/lib/quote-preview/flow-storage';
import { getKioskAssignments } from '@/lib/quote/kiosk-experiences';
import { getPhotoBoothTemplates } from '@/lib/quote/photo-booth-templates';
import { QUOTE_KIOSK_EXPERIENCES } from '@/data/product-lines';
import { QUOTE_PRESETS } from '@/lib/quote/presets';
import { QUOTE_COPY } from './copy';
import { formatPriceAmount, InfoButton, Bubble, Check, Field, InlineField, NumberInput, Segmented, Stepper, inputClass } from './QuoteControls';
import { RegionMap } from './RegionMap';
import { EventInfoSummary } from './EventInfoSummary';
import { TotalDelta } from './TotalDelta';
import { QuoteOptions, type QuoteOptionsSetter } from './QuoteOptions';
import { optionSummary } from './option-summary';
import { QUOTE_STORAGE_KEY, addEstimateHistory, estimateHref, loadEstimateHistory, type EstimateHistoryItem } from './history';
import { QuoteFinalTiles, type FinalForm } from '@/components/report-kit/QuoteFinalTiles';
import { RequestModal } from './RequestModal';
import { MobileStart, type QuickPreset } from './mobile/MobileStart';
import { MobileSheet } from './mobile/MobileSheet';
import { PRICE_SERVICES, PriceTable, ServicePriceDetail } from './mobile/MobilePrices';
import { ConsultationNotice } from './ConsultationNotice';
import { EventPreview } from '@/components/quote-preview/EventPreview';
import { deviceFacts } from '@/data/device-facts';
import type { CoreServiceKey } from '@/data/site';
import { QUOTE_PRESET_IMAGES } from '@/data/quote-preset-images';
import { downloadHwpx, openPrintWindow, printDoc } from '@/components/report-kit/report-actions';

// 마지막 단계 — 버튼 네 개(가견적서 · 보고서 한글 · 보고서 PDF · 상담 요청)만 두고 입력 칸은 누를 때 연다
// (2026-11-21 사용자 결정으로 실험 페이지에서 공개 견적으로 옮김)

/* ─────────────────────────────────────────────────────────
   온라인 견적 (/quote)
   왼쪽: 행사 조건 → 체험 담기 → 견적서 받기
   오른쪽: 가견적서 미리보기 (실시간, 연락처 없이 금액 공개)
   단계별 이용 기록: quote_view · quote_preset · quote_step(conditions · add_서비스 · form) · quote_pdf · quote_request
   ───────────────────────────────────────────────────────── */

const STORAGE_KEY = QUOTE_STORAGE_KEY;

const BLANK: QuoteInput = {
  eventType: 'popup', eventName: '', eventDate: '', days: 1, hoursPerDay: 6, attendees: 100, region: 'seoul', extraStaff: 0, items: [],
};

/** 체험을 담았거나 행사 정보를 바꾼 견적인지 — 비우기 버튼의 활성화 기준 */
function hasDraft(input: QuoteInput): boolean {
  return input.items.length > 0 || !!input.eventName || input.eventType !== BLANK.eventType
    || input.eventDate !== BLANK.eventDate || input.days !== BLANK.days
    || input.hoursPerDay !== BLANK.hoursPerDay || input.attendees !== BLANK.attendees
    || input.region !== BLANK.region || input.extraStaff !== BLANK.extraStaff
    || input.setupDayBefore === true;
}

function loadSaved(): QuoteInput | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeInput(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** 저장된 구성도 현재 자동 견적 대상과 화면 규칙에 맞게 정리한다 */
function startingInput(input: QuoteInput, visual: boolean): QuoteInput {
  const automaticInput = { ...input, items: input.items.filter((item) => !isConsultationService(item.key)) };
  return visual ? normalizePreviewInput(automaticInput) : normalizePerfumeStaffing(automaticInput);
}

/** 휴대폰 견적 첫 화면의 행사 타일 (mobile/MobileStart.tsx) — 나머지 구성은 「다른 행사 더 보기」 창에.
    1~3월 시즌(입학 · 졸업)을 앞에 둔다 (2026-12-30 모바일 단계 개편) */
const MOBILE_PRESET_IDS = ['campus-festival', 'fortune-booth', 'campus-orientation', 'graduation-ceremony', 'perfume-gift'] as const;
// 작은 사진에는 「AI 생성」 표시를 붙일 수 없어 실제 운영 사진만 쓴다
const MOBILE_PRESET_PHOTOS: Record<string, { src: string; position?: string }> = {
  'campus-festival': { src: '/images/portfolio/archive/jbnu-major-fair-2026-01.webp' },
  'fortune-booth': { src: '/images/portfolio/archive/sowon-festa-saju-photobooth-2026-01.webp' },
};
/** 타일 사진 — 위에 따로 정한 것, 아니면 템플릿 사진 중 실제 운영 사진(설명이 「운영 사례」로 시작)만 */
function mobilePresetPhoto(id: string): { src: string; position?: string } | undefined {
  if (MOBILE_PRESET_PHOTOS[id]) return MOBILE_PRESET_PHOTOS[id];
  const image = QUOTE_PRESET_IMAGES[id];
  return image && image.caption.ko.startsWith('운영 사례') ? { src: image.src, position: image.objectPosition } : undefined;
}

/** 휴대폰 견적 단계 이름 (1~5) — 0은 첫 화면 「어떤 행사를 준비하세요?」 */
const MOBILE_STAGE_LABELS = {
  ko: ['', '행사 기본', '날짜 · 운영', '체험 고르기', '옵션 정하기', '견적서 받기'],
  en: ['', 'Event basics', 'Date & hours', 'Experiences', 'Options', 'Your estimate'],
} as const;
const MOBILE_STAGES = 5;
type MobilePanel = { kind: 'prices' | 'detail' | 'preview' | 'confirm-clear' | 'confirm-preset'; key?: ServiceKey; presetId?: string; open: boolean };
/** 브라우저 뒤로 가기 — 지나온 단계를 방문 기록 칸(history.state)에 적어 둔다. 예: [0, 1, 2] */
const TRAIL_KEY = 'quoteTrail';
const readTrail = (state: unknown): number[] | null => {
  const trail = (state as Record<string, unknown> | null)?.[TRAIL_KEY];
  return Array.isArray(trail) && trail.length > 0 && trail.every((n) => Number.isInteger(n) && n >= 0 && n <= MOBILE_STAGES) ? trail as number[] : null;
};
const isPhoneWidth = () => !window.matchMedia('(min-width: 1024px)').matches;
const isCoreService = (key: ServiceKey): key is CoreServiceKey => key === 'acscent' || key === 'photoBooth' || key === 'rental';

const won = (n: number, lang: Lang) => (lang === 'ko' ? `${n.toLocaleString('ko-KR')}원` : `KRW ${n.toLocaleString('en-US')}`);
const manwon = (n: number, lang: Lang) => (lang === 'ko' ? `${(n / 10000).toLocaleString('ko-KR')}만원` : `KRW ${n.toLocaleString('en-US')}`);

/** 담은 체험 카드 바로 아래에 겹쳐 열리는 옵션 팝오버 (그리드 너비, 꼬리로 카드를 가리킨다) */
/** 단계가 바뀔 때의 움직임 — PC 는 위아래로 살짝, 휴대폰(direction 있음)은 가는 방향으로 */
interface StageMotion { direction: number | null; still: boolean }
const STAGE_VARIANTS: Variants = {
  enter: ({ direction, still }: StageMotion) => ({ opacity: 0, x: still || !direction ? 0 : direction * 28, y: still || direction ? 0 : 10 }),
  show: ({ still }: StageMotion) => ({ opacity: 1, x: 0, y: 0, transition: { duration: still ? 0 : 0.24, ease: softEase } }),
  leave: ({ direction, still }: StageMotion) => ({ opacity: 0, x: still || !direction ? 0 : direction * -20, y: still || direction ? 0 : -6, transition: { duration: still ? 0 : direction ? 0.14 : 0.22, ease: softEase } }),
};

function OptionsPopover({ itemKey, top, caretLeft, reducedMotion, onClose, onHeight, children }: {
  itemKey: ServiceKey; top: number; caretLeft: number; reducedMotion: boolean; onClose: () => void; onHeight: (height: number) => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => onHeight(el.offsetHeight));
    observer.observe(el);
    return () => { observer.disconnect(); onHeight(0); };
  }, [onHeight]);
  useEffect(() => {
    // 팝오버·해당 카드·드롭다운 목록·설명 말풍선 밖을 누르면 닫는다
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || ref.current?.contains(target)) return;
      if (target.closest(`[data-card-key="${itemKey}"], [data-site-select], [role="tooltip"]`)) return;
      onClose();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [itemKey, onClose]);
  useEffect(() => {
    // 열린 팝오버가 화면 아래로 잘리면 보이도록 살짝 내려 준다
    const timer = window.setTimeout(() => smoothScrollIntoView(ref.current, { block: 'nearest' }), 320);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);
  return (
    <motion.div ref={ref} id={`quote-options-${itemKey}`} data-testid={`quote-options-${itemKey}`} role="region"
      initial={{ opacity: 0, y: reducedMotion ? 0 : -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.22, ease: softEase }}
      style={{ top }}
      className="absolute inset-x-0 z-30 scroll-mb-6 rounded-[20px] border border-teal-200 bg-white p-4 shadow-2xl shadow-slate-900/20 sm:p-5">
      <span aria-hidden="true" style={{ left: caretLeft }} className="absolute -top-[7px] size-3 -translate-x-1/2 rotate-45 border-t border-l border-teal-200 bg-white" />
      {children}
    </motion.div>
  );
}

const PRODUCT_BY_KEY = Object.fromEntries(PRODUCTS.map((p) => [p.key, p])) as Record<ServiceKey, (typeof PRODUCTS)[number]>;
const softEase = [0.22, 1, 0.36, 1] as const;
const primaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400';
// 마지막 단계 본문의 「담당자에게 상담 요청」 — 가견적서 버튼 옆, 같은 크기의 테두리 버튼
const secondaryButton = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 text-sm font-semibold text-teal-800 ring-1 ring-teal-600 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:ring-slate-200';

function AnimatedAmount({ value, lang, className, testId }: { value: number; lang: Lang; className?: string; testId?: string }) {
  const reducedMotion = useReducedMotion();
  const amount = useMotionValue(value);
  const formatted = useTransform(amount, (v) => won(Math.round(v), lang));
  useEffect(() => {
    const control = animate(amount, value, { duration: reducedMotion ? 0 : 0.45, ease: softEase });
    return () => control.stop();
  }, [amount, value, reducedMotion]);
  return (
    <span className={cn('tabular-nums tracking-tight', className)} data-testid={testId} data-amount={value}>
      <span className="sr-only">{won(value, lang)}</span>
      <motion.span aria-hidden="true">{formatted}</motion.span>
    </span>
  );
}

/* ── 본체 ───────────────────────────────────────────── */

export interface QuoteExperienceEditorProps {
  input: QuoteInput;
  quote: QuoteResult;
  lang: Lang;
  activeKey: ServiceKey | null;
  onActiveKeyChange: (key: ServiceKey | null) => void;
  onToggleItem: (key: ServiceKey) => void;
  onOptionsChange: QuoteOptionsSetter;
  onPerfumeSpaceChange: (size: SpaceOptions['size'] | null) => void;
  kioskExperiences: { value: string; label: string }[];
  /** 옵션 창을 열고 닫을 때 알린다 — 열려 있는 동안 아래 고정 합계 바(모바일)를 숨긴다 */
  onOptionsOpenChange?: (open: boolean) => void;
  /** 값이 바뀌면 열려 있는 옵션 창을 닫는다 (브라우저 뒤로 가기) */
  optionsCloseSignal?: number;
  /** 오른쪽 견적의 「옵션 수정」 — 이 상품의 옵션 창을 연다. 열면 onOptionsRequestHandled 로 비운다 */
  optionsRequest?: ServiceKey | null;
  onOptionsRequestHandled?: () => void;
  /** 상담형 카드의 「이 조건으로 상담 요청」 — 상담 요청 팝업을 연다 */
  onRequestConsultation?: (key: ServiceKey) => void;
  /** 상담 요청을 보낸 상담형 서비스 — 안내 상자에 「보냈어요」를 띄운다 */
  consultationSent?: ServiceKey | null;
}

export function QuoteStudio({ renderExperienceEditor, renderArtwork, renderExperienceIllustration }: {
  renderExperienceEditor?: (props: QuoteExperienceEditorProps) => ReactNode;
  renderArtwork?: (key: ServiceKey, presetId?: string) => ReactNode;
  /** 휴대폰 옵션 단계의 키오스크 체험 그림 — 데스크톱 체험 편집 화면과 같은 그림 */
  renderExperienceIllustration?: (slug: string, label: string) => ReactNode;
} = {}) {
  // visual: 체험 편집 화면(미리보기) — 키오스크를 기기별 체험으로 다루는 구성 규칙을 따른다
  const visual = !!renderExperienceEditor;
  const locale = useLocale();
  const lang: Lang = locale === 'en' ? 'en' : 'ko';
  const c = QUOTE_COPY[lang];
  const tServices = useTranslations('services');
  const searchParams = useSearchParams();

  const [input, setInput] = useState<QuoteInput>(BLANK);
  // 안내 글의 견적 버튼(?preset=)으로 들어온 구성 — 1단계 위에 「이 구성으로 가견적서 받기」를 띄운다 (2026-12-01).
  // 조건을 하나라도 바꾸거나 「조건 바꾸기」를 누르면 지운다.
  const [presetId, setPresetId] = useState<string | null>(null);
  const activePreset = presetId ? QUOTE_PRESETS.find((p) => p.id === presetId) ?? null : null;
  const [ready, setReady] = useState(false);
  const tracked = useRef(new Set<string>());
  const topRef = useRef<HTMLDivElement>(null);
  /**
   * 단계를 넘길 때 화면을 굴리는 건 새 단계의 맨 위가 화면 위(헤더 뒤)로 가려졌을 때만 —
   * 맨 위가 이미 보이면 그대로 둔다 (2026-11-21 사용자: 「다음으로 넘어갈 때 자동으로 스크롤되는 게 마음에 들지 않아」).
   * 휴대폰처럼 긴 쪽 맨 아래 '다음'을 누르면 새 단계 중간에 떨어지므로 그때만 올린다.
   */
  const revealTop = () => requestAnimationFrame(() => {
    // 휴대폰 단계는 화면 하나라 언제나 맨 위에서 시작한다
    if (isPhoneWidth()) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    const el = topRef.current;
    if (!el) return;
    const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    if (el.getBoundingClientRect().top < Math.max(0, headerBottom)) smoothScrollIntoView(el, { block: 'start' });
  });
  const [step, setStep] = useState(1);
  // 행사 정보 단계의 두 쪽: 0 = 행사명·인원·기간·지역, 1 = 날짜·운영 시간·인력·전날 설치
  const [conditionsPage, setConditionsPage] = useState<0 | 1>(0);
  const [activeOptions, setActiveOptions] = useState<ServiceKey | null>(null);
  // 체험 편집 화면의 옵션 말풍선이 열려 있는지 — 말풍선에도 합계와 '다음'이 있어, 그동안 아래 고정 바는 숨긴다
  // (휴대폰은 2026-12-30부터 말풍선 대신 옵션 단계를 쓴다. 값은 뒤로 가기가 창만 닫을 때 읽는다)
  const [optionsOpen, setOptionsOpen] = useState(false);
  // 뒤로 가기로 옵션 창만 닫을 때 하나씩 올린다 (열림 여부는 편집 화면이 갖고 있다)
  const [optionsCloseSignal, setOptionsCloseSignal] = useState(0);
  const [optionsRequest, setOptionsRequest] = useState<ServiceKey | null>(null);
  const clearOptionsRequest = useCallback(() => setOptionsRequest(null), []);
  const activeItem = input.items.find((i) => i.key === activeOptions) ?? null;
  // 옵션 팝오버: 고른 카드 바로 아래에 겹쳐 띄운다 (아래 내용을 밀지 않음)
  // 단계 전환 애니메이션 뒤에 카드 목록이 붙으므로, 붙는 순간을 알 수 있게 state 로 받는다
  const [cardGrid, setCardGrid] = useState<HTMLDivElement | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ top: number; caret: number; gridHeight: number } | null>(null);
  const [popoverHeight, setPopoverHeight] = useState(0);
  // 팝오버가 카드 목록 아래로 넘치면 그만큼만 아래(다음 버튼 등)를 띄워 가리지 않게 한다 — 카드는 밀지 않는다
  const popoverOverflow = popoverPos ? Math.max(0, popoverPos.top + popoverHeight + 16 - popoverPos.gridHeight) : 0;
  useEffect(() => {
    const grid = cardGrid;
    if (!activeOptions || !grid) { setPopoverPos(null); return; }
    const place = () => {
      const card = grid.querySelector<HTMLElement>(`[data-card-key="${activeOptions}"]`);
      if (card) setPopoverPos({ top: card.offsetTop + card.offsetHeight + 12, caret: card.offsetLeft + card.offsetWidth / 2, gridHeight: grid.offsetHeight });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [activeOptions, cardGrid, input.items.length]);
  const [furthestStep, setFurthestStep] = useState(1);
  const [contact, setContact] = useState({ name: '', email: '', company: '', phone: '', note: '', consent: false, marketing: false });
  const [emailError, setEmailError] = useState(false);
  // 빈 칸으로 보냈을 때 어느 칸이 비었는지 (칸마다 안내하고 첫 칸으로 포커스를 보낸다)
  const [missing, setMissing] = useState<{ name?: boolean; email?: boolean; consent?: boolean }>({});
  const emailRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLElement>(null);
  /* 휴대폰: 「지금까지 고른 견적」을 본문 아래에 늘어놓지 않고, 아래 고정 막대를 누르면 올라오는 시트로 연다 (2026-12-30 사용자 —
     「모바일 쇼핑사이트 장바구니처럼」). 데스크톱(lg 이상)은 오른쪽 칸 그대로. 기록: click_cta quote_mobile:cart */
  const desktop = useMediaQuery('lg');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const sheetActive = sheetOpen && !desktop;
  /* 휴대폰 단계 (2026-12-30 사용자 — 「한 화면에 너무 많은 텍스트, 스크롤 없이 넘기면서 보게」)
     0 시작 → 1 행사 기본 → 2 날짜 · 운영 → 3 체험 고르기 → 4 옵션 → 5 견적서 받기.
     안쪽 상태(step · conditionsPage)는 데스크톱과 같이 쓰고, 휴대폰에서만 0단계와 3 · 4단계 나눔을 더한다. */
  const mobile = !desktop;
  const [mobileStart, setMobileStart] = useState(false);
  const [mobileOptions, setMobileOptions] = useState(false);
  /** 옵션 카드의 한 줄을 눌러 연 창 (사진 스타일 · 포장 …) */
  const [optionTopic, setOptionTopic] = useState<string | null>(null);
  const [panel, setPanel] = useState<MobilePanel>({ kind: 'prices', open: false });
  const closePanel = useCallback(() => setPanel((previous) => ({ ...previous, open: false })), []);
  useEffect(() => { if (desktop) setSheetOpen(false); }, [desktop]);
  useEffect(() => {
    if (!sheetActive) return;
    // 시트가 열린 동안 뒤 페이지가 같이 굴러가지 않게 하고, Esc로 닫는다
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    // 시트 안의 드롭다운 · 달력이 Esc를 먼저 처리했으면(preventDefault) 그것만 닫고 시트는 둔다 — 시트까지 닫히면 포커스가 사라진다
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) setSheetOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => { root.style.overflow = previous; document.removeEventListener('keydown', onKey); };
  }, [sheetActive]);
  const focusStep = useRef<number | null>(null);
  // 단계 전환이 끝나면 열 옵션 창 (오른쪽 견적의 「옵션 수정」)
  const optionsAfterStep = useRef<ServiceKey | null>(null);
  const clearedSearch = useRef<string | null>(null);
  const reducedMotion = useReducedMotion();

  const track = useCallback((name: string, label?: string) => {
    const key = `${name}:${label ?? ''}`;
    if (tracked.current.has(key)) return;
    tracked.current.add(key);
    trackEvent(name, label);
  }, []);

  // 처음: ?preset= → ?service= → 저장된 견적 순으로 불러온다
  // 뒤로 가기는 주소가 같아도 searchParams 를 새로 만든다 — 글자로 비교해 견적을 다시 불러오지 않게 한다
  const searchKey = searchParams.toString();
  useEffect(() => {
    const params = new URLSearchParams(searchKey);
    // 비우기로 주소만 정리했을 때는 이전 저장값을 다시 불러오지 않는다.
    if (clearedSearch.current === searchKey) {
      clearedSearch.current = null;
      return;
    }
    const presetParam = params.get('preset');
    const serviceParam = params.get('service');
    const itemParam = params.get('item') as ServiceKey | null;
    const preset = QUOTE_PRESETS.find((p) => p.id === presetParam);
    let next: QuoteInput = loadSaved() ?? BLANK;
    if (preset) {
      next = structuredClone(preset.input);
      setPresetId(preset.id);
    } else if (itemParam && itemParam in SERVICE_TEXT) {
      // 홈·서비스 소개의 상품 카드에서 '견적에 담기'로 들어온 경우
      if (!next.items.some((i) => i.key === itemParam)) next = { ...next, items: [...next.items, defaultOptions(itemParam)] };
    } else if (serviceParam) {
      const exp = getExperienceBySlug(serviceParam);
      const key = serviceForExperience(serviceParam, exp?.pillar);
      if (key && !next.items.some((i) => i.key === key)) {
        const item = defaultOptions(key);
        if (item.key === 'rental') item.options.experienceSlug = serviceParam;
        // 포토부스 프로그램 상세에서 들어오면 그 테마를 고른 채로 (예: 사주 · 관상 — 2026-11-26)
        if (item.key === 'photoBooth' && getPhotoBoothTemplates([serviceParam]).length) item.options.templateSlugs = [serviceParam];
        next = { ...next, items: [...next.items, item] };
      } else if (key === 'rental') {
        // 이미 AI 키오스크가 담겨 있으면 들어온 체험으로 바꿔 준다
        next = { ...next, items: next.items.map((i) => (i.key === 'rental' ? { ...i, options: { ...i.options, experienceSlug: serviceParam,
          ...(visual ? { experienceSlugs: [serviceParam, ...getKioskAssignments(i.options).slice(1)] } : {}),
        } } : i)) };
      }
    }
    const started = startingInput(next, visual);
    setInput(started);
    // 휴대폰: 담긴 체험이 없으면 첫 화면 「어떤 행사를 준비하세요?」부터
    // 새로고침하거나 다른 쪽에 갔다 돌아왔으면 보던 단계로 (방문 기록 칸에 적어 둔 단계)
    const trail = readTrail(window.history.state);
    const phone = isPhoneWidth();
    const filled = started.items.some((item) => !isConsultationService(item.key));
    const last = trail ? trail[trail.length - 1] : null;
    // PC 는 담은 것이 없어도 행사 정보 · 체험 고르기까지는 보던 단계로 돌아간다
    const resumed = last === null || (!filled && (phone || last > 3)) ? null : last;
    const pending = started.items.some((item) => item.key === 'acscent' && item.options.guestsPending === true);
    const resumeStage = resumed === 5 && pending ? 4 : resumed;
    setMobileStart(resumeStage === null ? started.items.length === 0 : resumeStage === 0);
    setMobileOptions(resumeStage === 4);
    // 저장값이나 링크 진입도 행사 정보부터 시작한다
    const initialStep = resumeStage === null || resumeStage <= 2 ? 1 : resumeStage <= 4 ? 2 : 3;
    if (resumeStage === 2) setConditionsPage(1);
    setStep(initialStep);
    setFurthestStep(initialStep);
    setActiveOptions(next.items[0]?.key ?? null);
    setReady(true);
    track('quote_view', preset ? `preset:${preset.id}` : itemParam ? `item:${itemParam}` : serviceParam ? `service:${serviceParam}` : undefined);
  }, [searchKey, track, visual]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // 저장할 수 없는 환경이면 무시한다
    }
  }, [input, ready]);

  const quote = useMemo(() => calculateQuote(input, lang), [input, lang]);

  // 휴대폰 첫 화면의 「많이 고르는 구성」 — 금액은 견적 계산기 그대로 (mobile/MobileStart.tsx)
  const quickPresets = useMemo<QuickPreset[]>(() => MOBILE_PRESET_IDS.flatMap((id) => {
    const preset = QUOTE_PRESETS.find((p) => p.id === id);
    if (!preset) return [];
    const photo = mobilePresetPhoto(id);
    return [{ id, title: preset.title[lang], caption: preset.caption[lang], total: calculateQuote(startingInput(structuredClone(preset.input), visual), lang).total, image: photo }];
  }), [lang, visual]);
  const morePresets = useMemo<QuickPreset[]>(() => QUOTE_PRESETS.filter((preset) => !(MOBILE_PRESET_IDS as readonly string[]).includes(preset.id)).map((preset) => ({
    id: preset.id, title: preset.title[lang], caption: preset.caption[lang], total: calculateQuote(startingInput(structuredClone(preset.input), visual), lang).total,
  })), [lang, visual]);
  /** 새로 시작할 때 — 「정함」 체크 · 빨간 안내 · 뺀 체험 기억을 함께 지운다 (2026-12-31 점검) */
  const resetProgress = () => {
    setOptionsDone([]);
    setOptionsFolded(false);
    setMissing({});
    setJustRemoved(null);
    removedItems.current = {};
  };
  const pickQuickPreset = (id: string) => {
    const preset = QUOTE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    const next = startingInput(structuredClone(preset.input), visual);
    recordQuote('p', id);
    resetProgress();
    setInput(next);
    setPresetId(id);
    setActiveOptions(next.items[0]?.key ?? null);
    setStatus('idle');
    setMobileStart(false);
    setMobileOptions(false);
    setConditionsPage(0);
    setStep(1);
    focusStep.current = 1;
    track('quote_preset', `mobile_start:${id}`);
    revealTop();
  };
  // 이미 담은 것이 있으면 바꿔도 되는지 먼저 묻는다
  const requestQuickPreset = (id: string) => {
    if (input.items.length > 0) setPanel({ kind: 'confirm-preset', presetId: id, open: true });
    else pickQuickPreset(id);
  };


  const STEP_KEYS = ['scenario', 'conditions', 'experiences', 'form'] as const;
  const goTo = (next: number) => {
    const target = Math.max(1, Math.min(3, next));
    // 뒤 단계에서 돌아오면 행사 정보의 둘째 쪽으로, 앞에서 들어오면 첫째 쪽으로
    if (target === 1) setConditionsPage(step > 1 ? 1 : 0);
    focusStep.current = target;
    optionsAfterStep.current = null;
    setStep(target);
    setSheetOpen(false);
    // 휴대폰 3 · 4단계 나눔은 단계를 옮길 때마다 체험 고르기 쪽으로 — 옵션으로 바로 보낼 곳에서 다시 켠다
    setMobileOptions(false);
    setPanel((previous) => ({ ...previous, open: false }));
    // 단계를 옮기면 마지막 단계에서 연 팝업은 닫아 둔다 — 돌아왔을 때 저절로 다시 열리지 않게
    setOpenForm(null);
    setFurthestStep((previous) => Math.max(previous, target));
    if (target > 0) track('quote_step', STEP_KEYS[target]);
    // 새 단계의 맨 위가 화면 위로 가려졌을 때만 올려 준다 (revealTop)
    revealTop();
  };
  /** 오른쪽 견적의 「옵션 수정」 — 체험 고르기로 가서 그 상품의 옵션 창까지 연다.
      단계를 옮기면 새 단계 제목으로 초점이 가면서 창이 닫히므로, 전환이 끝나 초점이 간 바로 뒤에 연다
      (시간을 재서 열면 느린 기기에서 초점이 더 늦게 와 창이 닫힌다, 2026-12-31) */
  const editFromSummary = (key: ServiceKey) => {
    setActiveOptions(key);
    if (isConsultationService(key)) { goTo(2); return; }
    if (step === 2) { revealTop(); setOptionsRequest(key); return; }
    goTo(2);
    optionsAfterStep.current = key;
  };
  const update = (patch: Partial<QuoteInput>) => {
    for (const [field, value] of Object.entries(patch)) recordQuote('e', field, String(value));
    setPresetId(null);
    setInput((prev) => {
      // 행사 인원은 향수 인원에 옮기지 않는다 — 향수 인원은 AI 조향사 옵션에서 직접 적는다 (2026-11-23)
      return normalizePerfumeStaffing({ ...prev, ...patch });
    });
    setStatus('idle');
  };
  // AI 조향사를 담고 향수 인원을 아직 적지 않았으면 견적서 단계로 넘어가지 않는다 (2026-11-23)
  const perfumeGuestsPending = input.items.some((i) => i.key === 'acscent' && i.options.guestsPending === true);
  const canReachFinal = input.items.length > 0 && !perfumeGuestsPending;
  const toEstimate = () => {
    if (visual && step === 1) { moveForward(); return; }
    // 향수 인원이 비어 있으면 조향사 옵션을 열고 인원 칸으로 데려간다 — 까닭 없이 위로만 움직였다 (2026-12-31 점검)
    if (!desktop || !perfumeGuestsPending) { goTo(canReachFinal ? 3 : 2); return; }
    editFromSummary('acscent');
    const started = Date.now();
    const seek = window.setInterval(() => {
      const field = document.getElementById('p-guests');
      if (field) { field.focus({ preventScroll: true }); smoothScrollIntoView(field, { block: 'nearest', offset: 24 }); }
      if ((field && document.activeElement === field) || Date.now() - started > 2000) window.clearInterval(seek);
    }, 120);
  };
  // 뺀 체험의 옵션 — 이 화면에 있는 동안만 기억한다
  const removedItems = useRef<Partial<Record<ServiceKey, QuoteItem>>>({});
  const [justRemoved, setJustRemoved] = useState<ServiceKey | null>(null);
  const hasItem = (key: ServiceKey) => input.items.some((i) => i.key === key);
  const toggleItem = (key: ServiceKey) => {
    const current = input.items.find((item) => item.key === key);
    const removing = !!current;
    // 뺀 체험을 다시 담으면 고른 옵션이 그대로 돌아온다 (2026-12-31 점검)
    const kept = removedItems.current[key];
    if (current) removedItems.current[key] = current; else delete removedItems.current[key];
    setJustRemoved(removing && mobileStage === 4 ? key : null);
    setOptionsDone((previous) => previous.filter((entry) => entry !== key));
    recordQuote(removing ? '-' : '+', key);
    setInput((prev) => {
      const next = prev.items.some((item) => item.key === key)
        ? { ...prev, items: prev.items.filter((i) => i.key !== key) }
        : { ...prev, items: [...prev.items, kept ?? defaultOptions(key)] };
      return visual && key === 'rental' ? normalizePreviewInput(next) : normalizePerfumeStaffing(next);
    });
    setActiveOptions(removing ? null : key);
    setStatus('idle');
    if (!removing) track('quote_step', `add_${key}`);
  };
  const setOptions: QuoteOptionsSetter = (key, patch) => {
    for (const [field, value] of Object.entries(patch)) recordQuote('s', key, `${field}=${Array.isArray(value) ? value.join(',') : String(value)}`);
    setStatus('idle');
    setInput((prev) => {
      // A direct team edit changes the customer's preference. Other edits keep
      // that preference so automatically added teams can fall back when possible.
      const teamPatch = key === 'acscent' && 'extraTeams' in patch ? { ...patch, requestedExtraTeams: patch.extraTeams } : patch;
      // 향수 인원을 직접 고르면 '미입력' 표시를 지운다
      const optionsPatch = key === 'acscent' && 'guests' in patch ? { guestsPending: false, ...teamPatch } : teamPatch;
      const next = { ...prev, items: prev.items.map((i) => (i.key === key ? ({ ...i, options: { ...i.options, ...optionsPatch } } as QuoteItem) : i)) };
      return visual && key === 'rental' ? normalizePreviewInput(next) : normalizePerfumeStaffing(next);
    });
  };

  const setPerfumeSpace = (size: SpaceOptions['size'] | null) => {
    recordQuote('s', 'acscent', `space=${size ?? 'none'}`);
    setInput((previous) => {
      if (!size) return { ...previous, items: previous.items.filter((item) => item.key !== 'spatialDesign') };
      const existing = previous.items.find((item) => item.key === 'spatialDesign');
      const space = existing ?? defaultOptions('spatialDesign');
      if (space.key !== 'spatialDesign') return previous;
      const updated: QuoteItem = { key: 'spatialDesign', options: { ...space.options, size } };
      return { ...previous, items: existing ? previous.items.map((item) => item.key === 'spatialDesign' ? updated : item) : [...previous.items, updated] };
    });
    setActiveOptions('acscent');
    setStatus('idle');
  };

  // 키오스크에 넣을 수 있는 체험 전부 — 서비스 소개의 키오스크 목록 순서(영상판 먼저 · 관심 순), 나머지는 뒤에
  const kioskExperiences = useMemo(() => {
    return QUOTE_KIOSK_EXPERIENCES.map((k) => {
      const page = getExperienceBySlug(k.slug);
      return { value: k.slug, label: page ? tServices(page.nameKey) : k.name[lang] };
    });
  }, [tServices, lang]);

  /* ── 폼 ── */
  const [status, setStatus] = useState<'idle' | 'pdf' | 'report' | 'request' | 'done' | 'error'>('idle');
  // 마지막 단계에서 연 팝업 — 가견적서 · 보고서 · 상담 요청 (RequestModal)
  const [openForm, setOpenForm] = useState<FinalForm | null>(null);
  const [message, setMessage] = useState('');
  // 상담형 카드(커스텀 · 미디어아트 · 공간 연출)에서 연 상담 요청 — 체험을 담지 않아도 보낼 수 있다 (2026-12-03)
  const [consultFor, setConsultFor] = useState<ServiceKey | null>(null);
  const [consultSent, setConsultSent] = useState<ServiceKey | null>(null);
  const requestConsultation = (key: ServiceKey) => {
    setConsultFor(key);
    setOpenForm('request');
    setMissing({});
    if (status === 'error') setStatus('idle');
    track('quote_step', `consult_${key}`);
  };
  const closeForm = () => { setOpenForm(null); setConsultFor(null); };
  // 이 브라우저에서 발급한 가견적서 (다시 보기 링크)
  const [history, setHistory] = useState<EstimateHistoryItem[]>([]);
  const [doneLink, setDoneLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => { setHistory(loadEstimateHistory()); }, []);
  const canClearQuote = hasDraft(input);

  const clearQuote = () => {
    if (!canClearQuote || status === 'pdf' || status === 'report' || status === 'request') return;
    const empty = { ...BLANK, items: [] };
    resetProgress();
    setInput(empty);
    setPresetId(null);
    setActiveOptions(null);
    setConditionsPage(0);
    setFurthestStep(1);
    setStatus('idle');
    setMessage('');
    setDoneLink(null);
    setCopied(false);

    // 주소 변경보다 먼저 비운 내용을 저장해 새로고침해도 다시 담기지 않게 한다.
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // 저장이 막혀 있어도 현재 화면은 비울 수 있다.
    }
    const url = new URL(window.location.href);
    const previousSearch = url.search;
    for (const key of ['preset', 'item', 'service']) url.searchParams.delete(key);
    if (url.search !== previousSearch) {
      clearedSearch.current = url.searchParams.toString();
      // 지나온 단계 기록도 여기서 새로 시작한다 — 되돌아가면 ?preset= 주소가 비운 견적을 다시 채운다
      const trail = [isPhoneWidth() ? 0 : 1];
      trailRef.current = trail;
      window.history.replaceState({ [TRAIL_KEY]: trail }, '', `${url.pathname}${url.search}${url.hash}`);
      if (guardRef.current) { guardRef.current = false; staleSearch.current = previousSearch; }
    }
    focusStep.current = 1;
    setStep(1);
    setSheetOpen(false);
    closePanel();
    setMobileStart(true);
    setMobileOptions(false);
    scrollToTop();
  };

  async function saveInquiry(form: { name: string; email: string; company: string; phone: string; note: string; referral: string; marketing: boolean }, subject: string, estimate?: { no: string; token: string | null }, consult?: ServiceKey) {
    // 담당자가 보는 수신함은 한국어로 남긴다 (영문 화면에서 보낸 견적도)
    const ko = calculateQuote(input, 'ko');
    const expName = (slug: string) => kioskExperiences.find((e) => e.value === slug)?.label;
    const items = input.items.map((item) => ({ name: SERVICE_TEXT[item.key].name.ko, options: optionSummary(item, 'ko', expName) }));
    const lines = ko.lines.map((l) => ({ label: l.label, detail: l.detail, amount: l.amount, ...(l.tbd ? { tbd: true } : {}) }));
    const services = [...(consult ? [`${SERVICE_TEXT[consult].name.ko} (상담 후 산정)`] : []), ...ko.lines.map((l) => `${l.label} ${l.tbd ? '(상담 후 산정)' : won(l.amount, 'ko')}`)];
    const eventLabel = input.eventName?.trim() || '행사명 미정';
    const summary = [
      ...(consult ? [`상담 희망: ${SERVICE_TEXT[consult].name.ko}`, ''] : []),
      `${eventLabel} · ${input.eventDate || '일자 미정'} · ${input.days}일 × 1일 ${input.hoursPerDay}시간 · ${input.attendees}명 · ${REGIONS.find((r) => r.key === input.region)?.label.ko}`
        + `${input.setupDayBefore ? ' · 전날 설치' : ''}${input.extraStaff ? ` · 추가 인력 ${input.extraStaff}명` : ''}`,
      '',
      ...items.map((i) => `[${i.name}] ${i.options.join(' · ')}`),
      '',
      ...ko.lines.map((l) => `- ${l.label}: ${l.detail ? `${l.detail} = ` : ''}${l.tbd ? '상담 후 산정' : won(l.amount, 'ko')}`),
      ...(input.items.length ? [`공급가 ${won(ko.supply, 'ko')} / VAT ${won(ko.vat, 'ko')} / 합계 ${won(ko.total, 'ko')}`] : []),
      ...ko.warnings.map((w) => `※ ${w}`),
      form.note ? `\n요청사항: ${form.note}` : '',
    ].join('\n');
    await createInquiry({
      kind: 'quote',
      name: form.name,
      email: form.email,
      phone: form.phone || undefined,
      company: form.company || undefined,
      subject,
      message: summary.slice(0, 4900),
      locale,
      referral: form.referral || null,
      marketing_opt_in: form.marketing,
      quote: {
        eventName: eventLabel,
        eventType: input.eventType,
        eventDate: input.eventDate || undefined,
        duration: input.days,
        hoursPerDay: input.hoursPerDay,
        expectedAttendees: input.attendees,
        location: REGIONS.find((r) => r.key === input.region)?.label.ko,
        setupDayBefore: input.setupDayBefore === true,
        extraStaff: input.extraStaff,
        services: services.slice(0, 30),
        addOns: [],
        items,
        lines: lines.slice(0, 40),
        supply: ko.supply,
        vat: ko.vat,
        estimatedTotal: ko.total,
        estimateNo: estimate?.no || undefined,
        estimateToken: estimate?.token || undefined,
      },
    });
  }

  // 발급한 가견적서를 이 브라우저 목록에 남기고, 완료 화면에 다시 보기 링크를 띄운다
  const rememberEstimate = (no: string, token: string | null) => {
    if (!token) return;
    const names = input.items.map((i) => SERVICE_TEXT[i.key].name[lang]).join(' · ');
    addEstimateHistory({ no, issuedAt: new Date().toISOString(), total: quote.total, token, summary: names });
    setHistory(loadEstimateHistory());
    setDoneLink(estimateHref(token));
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = submitter?.value === 'request' ? 'request' : submitter?.value === 'report' ? 'report' : 'pdf';
    const fd = new FormData(e.currentTarget);
    const form = {
      name: String(fd.get('name') ?? '').trim(),
      email: String(fd.get('email') ?? '').trim(),
      company: String(fd.get('company') ?? '').trim(),
      phone: String(fd.get('phone') ?? '').trim(),
      note: String(fd.get('note') ?? '').trim(),
      referral: String(fd.get('referral') ?? ''),
      marketing: fd.get('marketing') === 'on',
    };
    const consulting = action === 'request' && consultFor !== null ? consultFor : null;
    if (input.items.length === 0 && !consulting) { setStatus('error'); setMessage(c.needItems); return; }
    const invalidEmail = form.email !== '' && !isValidEmail(form.email);
    // 이름은 선택이다 (2026-12-01): 개편 뒤 마지막 단계에서 받기가 0건 — 필수는 이메일과 동의만.
    // 비우면 받는 사람을 「담당자」로 적는다 (PDF · 수신함 모두 이름 칸이 필요하다)
    if (!form.name) form.name = RECIPIENT_FALLBACK[lang];
    const empty = { name: false, email: !form.email, consent: fd.get('consent') !== 'on' };
    if (invalidEmail || empty.email || empty.consent) {
      recordQuote('x', 'invalid');
      setMissing(empty);
      setEmailError(invalidEmail);
      // 위에서부터 첫 번째로 고쳐야 할 칸으로 포커스를 보낸다
      const first = empty.email || invalidEmail ? 'email' : 'consent';
      (e.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
      if (empty.email || empty.consent) { setStatus('error'); setMessage(c.required); } else setStatus('idle');
      return;
    }
    setMissing({});
    setStatus(action);
    // 보고서 PDF는 인쇄 창으로 만든다 — 창은 누른 순간 열어야 팝업 차단에 걸리지 않는다
    const reportFormat = String(fd.get('format') ?? 'hwpx') === 'pdf' ? 'pdf' : 'hwpx';
    const printWindow = action === 'report' && reportFormat === 'pdf' ? openPrintWindow() : null;
    try {
      if (action === 'report') {
        // 견적번호를 먼저 받아 보고서에 넣고, 담당자 수신함에도 같은 번호 · 다시 보기 링크를 남긴다
        const issued = await fetch('/api/quote-pdf?mode=token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input, lang, recipient: { name: form.name, email: form.email, company: form.company, phone: form.phone } }),
        }).then((r) => (r.ok ? (r.json() as Promise<{ no: string; token: string | null }>) : null)).catch(() => null);
        const no = issued?.no ?? '';
        const { buildQuoteReport } = await import('@/components/report-kit/report-quote');
        const doc = buildQuoteReport(input, calculateQuote(input, 'ko'), no || undefined);
        const ok = reportFormat === 'pdf' ? printDoc(doc, printWindow) : await downloadHwpx(doc);
        if (!ok) throw new Error('report');
        trackEvent('quote_report', no ? `${reportFormat}:${no}` : reportFormat);
        recordQuote('x', `report_${reportFormat}`);
        saveInquiry(form, no ? `보고서 발급 ${no} (${reportFormat === 'pdf' ? 'PDF' : '한글 파일'})` : '보고서 발급', issued ?? undefined)
          .then(() => trackEvent('inquiry_submit', 'quote')).catch(() => {});
        if (issued?.no) rememberEstimate(issued.no, issued.token);
        setOpenForm(null);
        setStatus('done');
        setMessage(reportFormat === 'pdf'
          ? `인쇄 창에서 「PDF로 저장」을 골라 주세요${no ? ` (견적번호 ${no})` : ''}. 담당자에게도 전달되며, 필요하면 연락드릴게요.`
          : `보고서 한글 파일을 내려받았어요${no ? ` (견적번호 ${no})` : ''}. 담당자에게도 전달되며, 필요하면 연락드릴게요.`);
      } else if (action === 'pdf') {
        const res = await fetch('/api/quote-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input, lang, recipient: { name: form.name, email: form.email, company: form.company, phone: form.phone } }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const no = res.headers.get('X-Estimate-No') ?? '';
        const token = res.headers.get('X-Estimate-Token');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `neander-estimate-${no || 'draft'}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
        trackEvent('quote_pdf', no);
        recordQuote('x', 'pdf');
        // 수신함 기록은 PDF 발급을 막지 않는다
        saveInquiry(form, `가견적서 발급 ${no}`, { no, token }).then(() => trackEvent('inquiry_submit', 'quote')).catch(() => {});
        rememberEstimate(no, token);
        setOpenForm(null);
        setStatus('done'); setMessage(c.pdfDone(no));
      } else {
        // 담당자가 수신함에서 같은 견적서를 볼 수 있게 견적번호·링크를 함께 남긴다 (실패해도 요청은 보낸다)
        // 상담형만 고른 상담 요청은 금액이 없어 견적번호를 받지 않는다
        const issued = input.items.length === 0 ? null : await fetch('/api/quote-pdf?mode=token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ input, lang, recipient: { name: form.name, email: form.email, company: form.company, phone: form.phone } }),
        }).then((r) => (r.ok ? (r.json() as Promise<{ no: string; token: string | null }>) : null)).catch(() => null);
        const subject = consulting
          ? `${SERVICE_TEXT[consulting].name.ko} 상담 요청${issued?.no ? ` ${issued.no}` : ''}`
          : issued?.no ? `확정 견적 요청 ${issued.no}` : '확정 견적 요청';
        await saveInquiry(form, subject, issued ?? undefined, consulting ?? undefined);
        if (issued?.no) rememberEstimate(issued.no, issued.token);
        trackEvent('quote_request', consulting ? `consult:${consulting}` : undefined);
        recordQuote('x', consulting ? `consult_${consulting}` : 'request');
        trackEvent('inquiry_submit', 'quote');
        sendNaverLead();
        closeForm();
        if (consulting) { setConsultSent(consulting); setStatus('idle'); setMessage(''); }
        else { setStatus('done'); setMessage(c.requestDone); }
      }
    } catch {
      printWindow?.close();
      recordQuote('x', 'error');
      setStatus('error'); setMessage(c.error);
    }
  }

  // 견적 행동 기록 — 화면이 그려진 뒤 시작해 떠날 때 끝낸다
  const [studioEl, setStudioEl] = useState<HTMLDivElement | null>(null);
  useEffect(() => (studioEl ? startQuoteJourney(studioEl) : undefined), [studioEl]);
  const mobileStage = step === 1 ? (mobileStart ? 0 : conditionsPage === 0 ? 1 : 2) : step === 2 ? (mobileOptions ? 4 : 3) : 5;
  // 온라인 금액이 있는 체험 — 휴대폰 옵션 단계의 탭 (상담형 · 조향사에 딸린 공간 연출은 빼고)
  const autoItems = SERVICE_ORDER.flatMap((key) => input.items.filter((item) => item.key === key && !isConsultationService(item.key)));
  const optionsKey = autoItems.find((item) => item.key === activeOptions)?.key ?? autoItems[0]?.key ?? null;
  // 휴대폰 단계는 앞으로 가면 오른쪽에서, 돌아가면 왼쪽에서 들어온다
  const [stageMove, setStageMove] = useState({ stage: mobileStage, direction: 1 });
  if (stageMove.stage !== mobileStage) setStageMove({ stage: mobileStage, direction: mobileStage > stageMove.stage ? 1 : -1 });
  const screen = mobile && mobileStage === 0 ? 'start' : step === 1 ? (conditionsPage === 1 ? 'cond2' : 'cond1')
    : step === 2 ? (mobile && mobileStage === 4 ? 'options' : 'experiences') : status === 'done' ? 'done' : 'form';
  useEffect(() => { if (studioEl) recordQuoteScreen(screen); }, [studioEl, screen]);
  useEffect(() => { if (studioEl) recordQuoteTotal(quote.total); }, [studioEl, quote.total]);

  const stepHeadings = ['', conditionsPage === 1 ? c.step2b : c.step2, c.step3, c.step4];
  // 1단계의 「정해지지 않았다면 괜찮아요」 같은 안내는 뺀다 (2026-11-21 사용자)
  const stepHints = ['', '', renderExperienceEditor ? (lang === 'ko' ? '체험을 담고 옵션을 바꾸며 우리 행사의 모습을 미리 살펴보세요.' : 'Choose experiences and explore how your event could look as you adjust the options.') : c.step3Hint, lang === 'ko' ? '이메일만 적으면 가견적서 PDF를 바로 받거나, 이 구성으로 담당자에게 상담을 요청할 수 있어요. 이름·회사·연락처는 적고 싶을 때만요.' : 'Enter your email to download the estimate PDF or ask our team about this setup. Name, company and phone are optional.'];
  const scrollToTop = () => revealTop();
  const moveForward = () => {
    if (step === 1 && conditionsPage === 0) {
      focusStep.current = 1;
      setConditionsPage(1);
      track('quote_step', 'conditions_detail');
      scrollToTop();
      return;
    }
    // 향수 인원을 아직 적지 않았으면 견적서 단계로 넘기지 않고, 무엇을 해야 하는지 적힌 안내로 데려간다.
    // (모바일 아래 바의 「다음」이 이 함수를 바로 불러, 본문 버튼의 disabled 를 우회하고 20명 기준 견적서가 나갔다)
    if (step === 2 && !canReachFinal) {
      smoothScrollIntoView(document.querySelector<HTMLElement>('[data-testid="quote-next-blocked"]'), { block: 'nearest', offset: 24 });
      return;
    }
    if (step < 3) goTo(step + 1);
    else {
      // 마지막 단계의 아래 막대 「견적서 받기」 — 가견적서 이메일 칸으로 데려간다
      smoothScrollIntoView(emailRef.current, { offset: 96 });
      emailRef.current?.focus({ preventScroll: true });
    }
  };
  /* 휴대폰 아래 막대의 「다음」 · 「이전」 — 단계 0~5 (위 mobileStage) */
  const [mobileBlocked, setMobileBlocked] = useState(false);
  useEffect(() => { if (canReachFinal) setMobileBlocked(false); }, [canReachFinal]);
  // 옵션 단계의 접이식 목록 — 한 번에 하나만 열린다. 열린 것을 다시 누르면 모두 접힌다 (2026-12-31 사용자)
  const [optionsFolded, setOptionsFolded] = useState(false);
  // 「다음」으로 지나온 체험 — 머리줄에 체크가 붙고, 모두 지나오면 「다음」이 5단계로 간다
  const [optionsDone, setOptionsDone] = useState<ServiceKey[]>([]);
  /* 새로 여는 카드가 화면 안에 오게 한다. 접히고 펴지는 것과 같이 움직이도록, 다 움직인 뒤의 자리를 미리 셈한다
     (다 펴진 다음에 굴리면 두 번 움직인다) */
  const showOptionsRow = (key: ServiceKey) => {
    const head = document.querySelector<HTMLElement>(`[data-testid="quote-mobile-tab-${key}"]`);
    const body = document.getElementById(`qm-options-${key}`)?.firstElementChild;
    if (!head || !body) return;
    const openIndex = optionsFolded ? -1 : autoItems.findIndex((item) => item.key === optionsKey);
    const closingAbove = openIndex >= 0 && openIndex < autoItems.findIndex((item) => item.key === key) ? document.getElementById(`qm-options-${autoItems[openIndex].key}`)?.offsetHeight ?? 0 : 0;
    const top = head.getBoundingClientRect().top - closingAbove;
    const bottom = top + head.offsetHeight + body.scrollHeight + 8;
    const topEdge = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 8;
    const bottomEdge = document.querySelector('[data-quote-bottom-bar]')?.getBoundingClientRect().top ?? window.innerHeight;
    if (top < topEdge) smoothScrollBy(top - topEdge);
    else if (bottom > bottomEdge) smoothScrollBy(Math.min(bottom - bottomEdge, top - topEdge));
  };
  const toggleMobileOptions = (key: ServiceKey) => {
    const closing = key === optionsKey && !optionsFolded;
    setOptionsFolded(closing);
    if (closing) return;
    setActiveOptions(key);
    // 위에 열려 있던 것이 접히면서 새로 연 것이 화면 밖으로 밀리지 않게 한다
    showOptionsRow(key);
  };
  const toMobileOptions = (key?: ServiceKey) => {
    setOptionsFolded(false);
    if (key) setActiveOptions(key);
    else if (!optionsKey) return;
    if (step !== 2) goTo(2);
    focusStep.current = 2;
    setMobileOptions(true);
    track('quote_step', 'mobile_options');
    revealTop();
  };
  const startBlank = () => {
    setMobileStart(false);
    recordQuote('p', 'blank');
    track('quote_step', 'mobile_blank');
    revealTop();
  };
  const mobileNext = () => {
    setJustRemoved(null);
    if (mobileStage === 0) { startBlank(); return; }
    if (mobileStage === 1) { moveForward(); return; }
    if (mobileStage === 2) { goTo(2); return; }
    if (mobileStage === 3) { if (autoItems.length) toMobileOptions(autoItems[0].key); return; } // 처음 들어가면 맨 위 체험이 열려 있다
    if (mobileStage === 4) {
      // 카드 하나씩 — 열린 체험을 마치면 아직 안 본 다음 체험을 연다. 적을 것이 남은 조향사는 넘어가지 않는다
      const open = optionsFolded ? -1 : autoItems.findIndex((item) => item.key === optionsKey);
      const current = autoItems[open];
      // 칸에서 나가지 않고 바로 「다음」을 눌러도 지금 적힌 글자로 판단한다
      const field = document.activeElement?.id === 'p-guests' ? document.activeElement as HTMLInputElement : null;
      const guestsMissing = field ? !(Number(field.value) > 0) : perfumeGuestsPending;
      field?.blur();
      const waiting = current?.key === 'acscent' && guestsMissing;
      const upcoming = open < 0 || waiting ? undefined : autoItems.slice(open + 1).find((item) => !optionsDone.includes(item.key));
      if (current && !waiting) setOptionsDone((previous) => (previous.includes(current.key) ? previous : [...previous, current.key]));
      if (upcoming) { setActiveOptions(upcoming.key); track('quote_step', 'mobile_options_next'); showOptionsRow(upcoming.key); return; }
      if (autoItems.length === 0) return;
      if (guestsMissing) {
        // 향수 인원을 아직 적지 않았다 — 조향사 탭을 열고 무엇을 해야 하는지 알린다
        setMobileBlocked(true);
        setActiveOptions('acscent'); setOptionsFolded(false); revealTop(); window.setTimeout(() => {
          const field = document.getElementById('p-guests');
          field?.focus({ preventScroll: true });
          // 어디를 적어야 하는지 칸이 한 번 좌우로 흔들린다
          if (!reducedMotion) field?.parentElement?.animate({ transform: ['translateX(0)', 'translateX(-6px)', 'translateX(5px)', 'translateX(-3px)', 'translateX(0)'] }, { duration: 320, easing: 'ease-out' });
        }, 80);
        return;
      }
      goTo(3);
      return;
    }
    // 5단계 — 막대의 「견적서 받기」가 본문의 폼을 그대로 보낸다(빈칸 안내도 같다)
    submitRef.current?.form?.requestSubmit(submitRef.current);
  };
  const mobileBack = () => {
    setJustRemoved(null);
    if (mobileStage === 1) { setMobileStart(true); revealTop(); return; }
    if (mobileStage === 2) { focusStep.current = 1; setConditionsPage(0); revealTop(); return; }
    if (mobileStage === 3) { goTo(1); return; }
    if (mobileStage === 4) { focusStep.current = 2; setMobileOptions(false); revealTop(); return; }
    if (mobileStage === 5) { if (autoItems.length) toMobileOptions(optionsKey ?? undefined); else goTo(2); }
  };
  /* 브라우저 뒤로 가기 = 이전 단계 (2026-12-30 점검 뒤 PC 도 같게). 앞으로 갈 때마다 방문 기록을 한 칸 쌓고, 화면의 「이전」도 같은 칸을 되돌린다.
     창(장바구니 · 가격표 · 옵션 · 상담 요청)이 열려 있으면 창만 닫는다. PC 단계는 1 · 2 · 3 · 5 번을 쓴다. */
  const trailRef = useRef<number[] | null>(null);
  const ignorePop = useRef(0);
  // 앞 단계가 없는 화면(첫 화면 · 바로 들어온 단계)에서 창을 열면 방문 기록을 한 칸 더 쌓아 둔다 — 뒤로 가기가 견적을 나가지 않고 창만 닫게 (2026-12-31 점검)
  const guardRef = useRef(false);
  // 링크(?preset= 등)로 들어와 창에서 비우면 그 주소가 방문 기록 아래 칸에 남는다 — 뒤로 가다 만나면 그냥 지나간다
  const staleSearch = useRef<string | null>(null);
  const overlayOpen = sheetOpen || moreOpen || panel.open || optionTopic !== null || openForm !== null || optionsOpen;
  const deskStage = step === 1 ? (conditionsPage === 0 ? 1 : 2) : step === 2 ? 3 : 5;
  useEffect(() => {
    if (!ready) return;
    const stage = isPhoneWidth() ? mobileStage : deskStage;
    const write = (trail: number[], push: boolean) => {
      trailRef.current = trail;
      const state = { ...window.history.state, [TRAIL_KEY]: trail };
      if (push) window.history.pushState(state, ''); else window.history.replaceState(state, '');
    };
    const trail = trailRef.current;
    if (!trail) {
      const saved = readTrail(window.history.state);
      write(saved && saved[saved.length - 1] === stage ? saved : [stage], false);
      return;
    }
    const last = trail[trail.length - 1];
    if (last === stage) {
      if (overlayOpen && !guardRef.current && trail.length === 1) { guardRef.current = true; write(trail, true); }
      else if (!overlayOpen && guardRef.current) { guardRef.current = false; ignorePop.current = Date.now() + 600; window.history.back(); }
      return;
    }
    // 창에서 고르고 바로 다음 단계로 가면 창 몫으로 쌓은 칸을 그 단계가 쓴다
    const guarded = guardRef.current;
    guardRef.current = false;
    if (stage > last) { write([...trail, stage], !guarded); return; }
    const index = trail.lastIndexOf(stage);
    if (index < 0) { write([...trail.slice(0, -1).filter((n) => n < stage), stage], false); return; }
    trailRef.current = trail.slice(0, index + 1);
    ignorePop.current = Date.now() + 600;
    window.history.go(index - (trail.length - 1));
  }, [ready, mobileStage, deskStage, overlayOpen]);
  const popHandler = useRef<(state: unknown) => void>(() => {});
  useEffect(() => {
    popHandler.current = (state) => {
      const trail = readTrail(state);
      if (!trail || Date.now() < ignorePop.current) return;
      if (overlayOpen) {
        const guarded = guardRef.current;
        guardRef.current = false;
        setSheetOpen(false); setMoreOpen(false); closePanel(); setOptionTopic(null); setOpenForm(null); setConsultFor(null); setOptionsCloseSignal((n) => n + 1);
        if (guarded) return;
        ignorePop.current = Date.now() + 600;
        window.history.go((trailRef.current?.length ?? trail.length) - trail.length);
        return;
      }
      setJustRemoved(null);
      trailRef.current = trail;
      const wanted = trail[trail.length - 1];
      const phone = isPhoneWidth();
      const allowed = wanted >= 4 && autoItems.length === 0 ? 3 : wanted === 5 && !canReachFinal ? 4 : wanted;
      const target = phone ? allowed : allowed === 0 ? 1 : allowed === 4 ? 3 : allowed;
      focusStep.current = target <= 2 ? 1 : target <= 4 ? 2 : 3;
      setMobileStart(target === 0);
      setMobileOptions(target === 4);
      setConditionsPage(target === 2 ? 1 : 0);
      setStep(target <= 2 ? 1 : target <= 4 ? 2 : 3);
      setFurthestStep((previous) => Math.max(previous, target <= 2 ? 1 : target <= 4 ? 2 : 3));
      if (phone) window.scrollTo({ top: 0, behavior: 'instant' }); else revealTop();
    };
  });
  useEffect(() => {
    // Next.js 의 popstate 처리보다 먼저 받는다(capture) — 뒤에 받으면 그 사이 다시 그려져 놓친다
    const onPop = (event: PopStateEvent) => {
      if (staleSearch.current !== null && window.location.search === staleSearch.current) {
        clearedSearch.current = new URLSearchParams(staleSearch.current).toString();
        staleSearch.current = null;
        window.history.back();
        return;
      }
      popHandler.current(event.state);
    };
    window.addEventListener('popstate', onPop, true);
    return () => window.removeEventListener('popstate', onPop, true);
  }, []);
  // 고른 체험 탭이 화면 밖이면 끌어온다
  const submitRef = useRef<HTMLButtonElement>(null);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  const nextLabel = step === 1
    ? (conditionsPage === 0 ? c.next : (lang === 'ko' ? '체험 고르기' : 'Choose experiences'))
    : step === 2 ? (lang === 'ko' ? '이 구성으로 견적 받기' : 'Continue with these experiences') : c.next;
  const nav = (canNext = true) => (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
      {(step > 1 || conditionsPage === 1) ? <button type="button" data-testid="quote-prev" onClick={() => { if (step === 1 && conditionsPage === 1) { focusStep.current = 1; setConditionsPage(0); scrollToTop(); } else goTo(step - 1); }} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800">
        <ArrowLeft className="size-4" aria-hidden="true" />{c.prev}
      </button> : <span />}
      <button type="button" data-testid="quote-next" disabled={!canNext} onClick={moveForward} className={primaryButton}>
        {nextLabel}<ArrowRight className="size-4" aria-hidden="true" />
      </button>
      {!canNext && <p data-testid="quote-next-blocked" className={cn('w-full text-right text-xs', perfumeGuestsPending && input.items.length > 0 ? 'font-semibold text-amber-700' : 'text-slate-500')}>
        {perfumeGuestsPending && input.items.length > 0
          ? (lang === 'ko' ? 'AI 조향사 옵션에서 향수를 만들어 갈 인원을 적어 주세요.' : 'Enter the number of perfume guests in the AI Perfumer options.')
          : c.needItemsNext}
      </p>}
    </div>
  );

  if (!ready) return <div className="h-96 animate-pulse rounded-3xl bg-white motion-reduce:animate-none" aria-busy="true" />;

  // 연락처 입력 칸 (2026-12-01 바꿈)
  //   가견적서: 마지막 단계 본문에 바로 둔다 — 팝업 뒤에 숨겼더니 5일 동안 받기 0건, 연 팝업은 2초 만에 닫혔다.
  //   보고서 · 상담 요청: 지금처럼 팝업(RequestModal). 보고서는 형식(한글 파일 · PDF), 상담 요청은 요청사항 · 알게 된 경로를 더 받는다.
  //   받는 칸: 이메일 · 동의(필수), 이름 · 회사 · 전화(선택). 이메일을 맨 앞에 둔다.
  //   본문과 팝업에 같은 칸이 함께 있을 수 있어 id 앞머리를 나눈다 (본문 q- · 팝업 qm-). 적은 값은 둘이 같이 쓴다.
  // compact: 휴대폰 마지막 단계 — 이메일 · 동의만 보이고 이름 · 회사 · 연락처는 「＋」로 펼친다 (2026-12-30)
  const renderContactForm = (mode: FinalForm, inModal: boolean, compact = false) => {
    const id = (name: string) => `${inModal ? 'qm' : 'q'}-${name}`;
    const busy = status === 'pdf' || status === 'report' || status === 'request';
          const emailField = (
          <Field label={`${c.email} *`}><input ref={inModal ? undefined : emailRef} id={id('email')} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={200} value={contact.email} aria-invalid={emailError || missing.email || undefined} aria-describedby={missing.email ? id('email-required') : undefined}
            onChange={(e) => { setContact({ ...contact, email: e.target.value }); if (emailError && isValidEmail(e.target.value)) setEmailError(false); if (missing.email && e.target.value.trim()) setMissing({ ...missing, email: false }); }}
            onBlur={(e) => setEmailError(e.target.value.trim() !== '' && !isValidEmail(e.target.value))}
            placeholder="name@company.com"
            className={cn(inputClass, (emailError || missing.email) && 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-500/10')} />
            {emailError && <p role="alert" data-testid="quote-email-error" className="absolute right-0 top-1 whitespace-nowrap text-xs font-medium text-red-600">{c.invalidEmail}</p>}
            {missing.email && !emailError && <p id={id('email-required')} data-testid="quote-email-required" className="absolute right-0 top-1 whitespace-nowrap text-xs font-medium text-red-600">{c.emailRequired}</p>}</Field>
          );
          const optionalFields = (
            <>
          <Field label={c.name}><input id={id('name')} name="name" autoComplete="name" maxLength={60} value={contact.name}
            onChange={(e) => setContact({ ...contact, name: e.target.value })} className={inputClass} /></Field>
          <Field label={c.company}><input id={id('company')} name="company" autoComplete="organization" maxLength={80} value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} className={inputClass} /></Field>
          <Field label={c.phone}><input id={id('phone')} name="phone" type="tel" autoComplete="tel" maxLength={40} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className={inputClass} /></Field>
            </>
          );
    return (
      <form onSubmit={onSubmit} noValidate className={compact ? 'space-y-2 short:space-y-1.5' : 'space-y-5'} data-testid={inModal ? undefined : 'quote-estimate-form'}>
        {mode === 'report' && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">{lang === 'ko' ? '파일 형식' : 'Format'}</legend>
            <div className="grid grid-cols-2 gap-2" data-testid="quote-report-format">
              {([['hwpx', '한글 파일', 'Hangul (HWPX)'], ['pdf', 'PDF', 'PDF']] as const).map(([value, koLabel, enLabel]) => (
                <label key={value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition-colors has-[:checked]:bg-teal-50 has-[:checked]:text-teal-800 has-[:checked]:ring-2 has-[:checked]:ring-teal-500">
                  <input type="radio" name="format" value={value} defaultChecked={value === 'hwpx'} className="size-4 accent-teal-600" />
                  {lang === 'ko' ? koLabel : enLabel}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {/* 이메일 안내는 이름표 줄 오른쪽에 겹쳐 둔다 — 나타나도 아래 버튼이 밀리지 않게 */}
        {compact ? <div className="relative">{emailField}</div> : <div className="grid gap-5 sm:grid-cols-2"><div className="relative min-w-0">{emailField}</div>{optionalFields}</div>}
        {mode === 'request' && <Field label={c.message}><textarea id={id('note')} name="note" rows={3} maxLength={1000} value={contact.note} onChange={(e) => setContact({ ...contact, note: e.target.value })} className={cn(inputClass, 'h-auto py-3')} /></Field>}
        {/* 어디서 보고 왔는지 (선택) — 유입 경로가 남지 않는 방문도 출처를 알 수 있게 */}
        {mode === 'request' && <Field label={lang === 'ko' ? '어떻게 알게 되셨나요? (선택)' : 'How did you hear about us? (optional)'}>
          <select id={id('referral')} name="referral" defaultValue="" className={inputClass}>
            <option value="">{lang === 'ko' ? '선택해 주세요' : 'Choose one'}</option>
            {REFERRAL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o[lang]}</option>)}
          </select>
        </Field>}
        <div>
          <label data-track="consent" className={cn('flex items-start gap-3 rounded-2xl bg-slate-50 text-xs leading-relaxed text-slate-500', compact ? 'px-3.5 py-3 text-[11px] leading-snug short:py-1.5' : 'p-4', missing.consent && 'bg-red-50/60 ring-1 ring-red-300')}><Checkbox name="consent" required checked={contact.consent} aria-invalid={missing.consent || undefined} aria-describedby={missing.consent ? id('consent-error') : undefined} onChange={(e) => { setContact({ ...contact, consent: e.target.checked }); if (missing.consent && e.target.checked) setMissing({ ...missing, consent: false }); }} className="mt-0.5 size-4" /><span>{c.consent} <Link href="/privacy" className="font-medium text-teal-700 underline underline-offset-2">{c.privacy}</Link></span></label>
          {missing.consent && <p id={id('consent-error')} data-testid="quote-consent-error" className="mt-1.5 text-xs font-medium text-red-600">{c.consentRequired}</p>}
          <MarketingConsent lang={lang} years={3} checked={contact.marketing} onChange={(e) => setContact({ ...contact, marketing: e.target.checked })} compact={compact} className={cn('rounded-2xl bg-slate-50 text-slate-500', compact ? 'mt-1.5 px-3.5 py-0.5 text-[11px] short:mt-1 short:py-0' : 'mt-2 p-4 text-xs')} />
        </div>
        {compact && (
          <details className="quote-fold group rounded-2xl border border-slate-200 transition-colors duration-300 open:border-teal-600 open:bg-slate-50 motion-reduce:transition-none" data-testid="quote-optional-fields">
            <summary className="m-ctl flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-3.5 text-sm font-medium text-slate-600 group-open:font-bold group-open:text-slate-900 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
              <span>{lang === 'ko' ? '이름 · 회사 · 연락처' : 'Name, company, phone'} <span className="text-xs font-normal text-slate-500">{lang === 'ko' ? '선택' : 'optional'}</span></span>
              <FoldChevron />
            </summary>
            <div className="grid gap-4 px-3.5 pb-3.5 pt-1">{optionalFields}
            </div>
          </details>
        )}
        {status === 'error' && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600" role="alert">{message}</p>}
        <div className={cn(mode === 'pdf' && !inModal && !consultFor && cn('grid gap-2 sm:grid-cols-2', compact && (lang === 'ko' ? 'grid-cols-2 [&>button]:px-3' : 'sm:grid-cols-1')))}>
          <button ref={inModal ? undefined : submitRef} type="submit" value={mode} data-testid={inModal ? undefined : 'quote-estimate-submit'} disabled={busy} className={cn(primaryButton, 'w-full', compact && 'hidden')}>
            {mode === 'request' ? (status === 'request' ? c.requestBusy : c.request)
              : mode === 'report' ? (status === 'report' ? (lang === 'ko' ? '보고서 만드는 중…' : 'Preparing report…') : (lang === 'ko' ? '보고서 받기' : 'Download report'))
              : (status === 'pdf' ? c.pdfBusy : <><FileDown className="size-4 shrink-0" aria-hidden="true" />{compact && lang === 'en' ? 'Get the PDF' : c.pdf}</>)}
          </button>
          {/* 2026-12-12: 본문에서 바로 상담 요청 — 연락처를 다 적고도 「상담 요청」 타일이 팝업을 한 번 더 열어
              그대로 떠난 사례(12-08, 마지막 단계 6명 중 4명 안 보냄). 같은 칸 · 같은 검사로 그 자리에서 접수한다.
              요청사항 · 알게 된 경로를 적고 싶은 사람은 아래 「다른 방법」 타일의 팝업을 쓴다. */}
          {mode === 'pdf' && !inModal && !consultFor && !compact && (
            <button type="submit" value="request" data-testid="quote-estimate-request" disabled={busy} className={cn(secondaryButton, 'w-full')}>
              {status === 'request' ? c.requestBusy : <><MessageSquare className="size-4" aria-hidden="true" />{c.requestInline}</>}
            </button>
          )}
          {/* 휴대폰: 「견적서 받기」는 아래 막대의 주 버튼이 한다(위 제출 버튼은 숨긴 채 Enter · 막대가 쓴다). 여기에는 같은 크기의 다른 방법 둘.
              상담 요청은 하나다 — 누르면 요청사항도 적을 수 있는 창이 뜨고, 이미 적은 이메일 · 동의는 그대로 이어진다 (2026-12-31 사용자) */}
          {compact && <button type="button" data-testid="quote-final-request" aria-haspopup="dialog" onClick={() => openFinal('request')} disabled={busy} className={cn(secondaryButton, 'm-ctl w-full')}>{lang === 'ko' ? '상담 요청' : 'Ask our team'}</button>}
          {compact && lang === 'ko' && <button type="button" data-testid="quote-final-report" aria-haspopup="dialog" onClick={() => openFinal('report')} disabled={busy} className={cn(secondaryButton, 'm-ctl w-full')}>보고서로 받기</button>}
        </div>
      </form>
    );
  };

  // 견적서를 받은 뒤 — 다시 보기 링크와 「다른 파일 받기 · 상담 요청하기」 (데스크톱 · 휴대폰 같이)
  const doneBox = status === 'done' ? (
                    <div className="rounded-2xl bg-teal-50 p-6 text-sm leading-relaxed text-teal-900" role="status">
                      <CheckIcon className="mb-3 size-7 text-teal-600" aria-hidden="true" />{message}
                      {doneLink && (
                        <div className="mt-4 space-y-2">
                          <p className="text-xs text-teal-800">{c.savedLinkHint}</p>
                          <div className="flex flex-wrap gap-2">
                            <a href={doneLink} target="_blank" rel="noopener" className="inline-flex h-10 items-center rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800">{c.viewSaved}</a>
                            <button type="button" onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}${doneLink}`).then(() => setCopied(true)).catch(() => {}); }}
                              className="inline-flex h-10 items-center rounded-xl bg-white px-4 text-sm font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-50">{copied ? c.linkCopied : c.copyLink}</button>
                          </div>
                        </div>
                      )}
                      {/* 가견적서를 받은 뒤 보고서도, 보고서를 받은 뒤 상담 요청도 할 수 있게 — 적은 연락처는 그대로 남아 있다 */}
                      <button type="button" data-testid="quote-again" onClick={() => { setStatus('idle'); setOpenForm(null); setMessage(''); setDoneLink(null); setCopied(false); }}
                        className="mt-4 inline-flex h-10 items-center rounded-xl px-1 text-sm font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-950">
                        {lang === 'ko' ? '다른 파일 받기 · 상담 요청하기' : 'Get another file or request a quote'}
                      </button>
                    </div>
  ) : null;

  /* ── 휴대폰 단계 화면 (2026-12-30 모바일 단계 개편) ──
     한 화면에 한 가지만 묻는다. 단계마다 화면 하나에 들어가게 — 긴 설명 · 가격표는 「자세히」 · 「₩ 가격표」 창으로 옮겼다. */
  const ko = lang === 'ko';
  const regionLabel = REGIONS.find((region) => region.key === input.region)?.label[lang] ?? '';
  const itemAmount = (key: ServiceKey) => quote.lines.filter((line) => line.service === key && !line.tbd).reduce((sum, line) => sum + line.amount, 0);
  const itemCount = (item: QuoteItem) => {
    if (item.key === 'photoBooth') return ko ? `${item.options.booths}대` : `×${item.options.booths}`;
    if (item.key === 'rental') return ko ? `${item.options.kiosks}대` : `×${item.options.kiosks}`;
    if (item.key === 'acscent') return item.options.guestsPending ? (ko ? '담김' : 'Added') : ko ? `${item.options.guests.toLocaleString('ko-KR')}명` : `${item.options.guests} guests`;
    return ko ? '담김' : 'Added';
  };
  const openFinal = (form: FinalForm) => { setConsultFor(null); setOpenForm(form); setMissing({}); if (status === 'error') setStatus('idle'); };
  // 휴대폰 단계의 공통 틀 (2026-12-31 사용자: 단계마다 버튼 위치 · 크기가 달라 불편하다)
  //   제목 줄: 왼쪽 제목 + (i), 오른쪽 글자 버튼 하나 — 모든 단계가 같은 높이 · 크기
  //   누르는 것: 높이는 m-ctl(48 · 짧은 화면 44) 하나, 목록 오른쪽 버튼은 폭도 같다 (globals.css)
  //   아래 막대: 이전 · 합계 · 주 버튼이 늘 같은 자리. 5단계의 「견적서 받기」도 「다음」 자리에 있다
  const mobileHeading = (text: string, info?: ReactNode, action?: ReactNode) => (
    <div className="mb-3 flex h-9 items-center justify-between gap-2 short:mb-1.5">
      <div className="flex min-w-0 items-center">
        <h2 id={`q-step${step + 1}`} tabIndex={-1} style={{ outline: 'none' }} className="whitespace-nowrap text-lg font-bold leading-snug tracking-tight text-slate-900">{text}</h2>
        {info && <InfoButton info={info} label={text} className="-ml-1.5" />}
      </div>
      {action}
    </div>
  );
  // 다른 창 · 단계로 가는 글자 버튼은 밑줄 대신 오른쪽 화살표를 붙인다 (펼치기는 FoldChevron)
  const headingAction = 'inline-flex min-h-11 shrink-0 items-center gap-0.5 whitespace-nowrap text-[13px] font-semibold text-teal-700';
  const goIcon = <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />;
  const optionsItem = autoItems.find((item) => item.key === optionsKey) ?? null;

  const renderMobileStage = () => {
    if (mobileStage === 0) return <>
      <MobileStart lang={lang} presets={quickPresets} more={morePresets} onPick={requestQuickPreset}
        moreOpen={moreOpen} setMoreOpen={setMoreOpen}
        onBlank={startBlank}
        recent={history[0] ? { no: history[0].no, href: estimateHref(history[0].token), total: history[0].total } : null} />
    </>;

    if (mobileStage === 1) return <>
      {mobileHeading(ko ? c.step2 : 'About your event', undefined, canReachFinal
        ? <button type="button" data-testid="quote-mobile-to-final" onClick={() => { trackEvent('click_cta', 'quote_mobile:final'); if (activePreset) track('quote_preset', `to_final:${activePreset.id}`); goTo(3); }}
            className={headingAction}>{ko ? '바로 견적서 받기' : 'Skip to estimate'}{goIcon}</button>
        : undefined)}
      <div className="space-y-5 short:space-y-2">
        <Field label={c.eventName}><input id="q-event-name" type="text" maxLength={200} autoComplete="off" value={input.eventName ?? ''} onChange={(event) => update({ eventName: event.target.value })} placeholder={ko ? '예: 2027 새내기 새로배움터' : 'e.g. NEANDER brand pop-up'} className={inputClass} /></Field>
        <Field label={c.region} tip={REGION_NOTE[lang]}>
          <div className={cn('[&_label>span]:px-1 [&_label>span]:leading-tight', !ko && '[&_label>span]:text-[0.8125rem]')}>
            <Segmented name={c.region} columns={3} value={input.region} onChange={(value) => update({ region: value as RegionKey })} options={REGIONS.map((region) => ({ value: region.key, label: region.label[lang] }))} />
          </div>
        </Field>
        <Field label={c.attendees}>
          <NumberInput id="q-attendees" value={input.attendees} min={1} max={100000} suffix={ko ? '명' : 'guests'} onChange={(value) => update({ attendees: value })} />
          <div className="grid grid-cols-4 gap-2" role="group" aria-label={ko ? '자주 고르는 인원' : 'Common sizes'}>
            {[100, 200, 300, 500].map((count) => (
              <button key={count} type="button" data-testid={`quote-attendees-${count}`} aria-pressed={input.attendees === count} onClick={() => update({ attendees: count })}
                className={cn('m-ctl rounded-xl border text-xs tabular-nums transition-colors motion-reduce:transition-none', input.attendees === count ? 'border-teal-500 bg-teal-50 font-semibold text-teal-800' : 'border-slate-200 bg-white text-slate-600')}>
                {count}
              </button>
            ))}
          </div>
        </Field>
      </div>
    </>;

    if (mobileStage === 2) return <>
      {mobileHeading(c.step2b)}
      <div className="space-y-4 short:space-y-3">
        <Field label={c.eventDate}><DatePicker id="q-date" min={today} locale={lang} value={input.eventDate} onChange={(value) => update({ eventDate: value })} inputClassName={inputClass} /></Field>
        <InlineField label={ko ? '운영 일수' : 'Days open'}><Stepper id="q-days" value={input.days} min={1} max={60} suffix={ko ? '일' : 'd'} onChange={(value) => update({ days: value })} /></InlineField>
        {input.days >= LONG_RUN.minDays && <Bubble testId="days-long-run-tip" title={ko ? '행사 전체 기간이 아니라 부스를 여는 날 수예요' : 'Count only the days the booth is open'}>
          {ko ? '오래 운영하면 키오스크·포토부스는 더 저렴한 월 단위 상시 운영 요금으로 계산해요.' : 'For long runs, kiosks and photo booths switch to the lower monthly rate.'}
        </Bubble>}
        <InlineField label={c.hours} tip={ko ? `하루 6시간까지 기본이에요. 6시간을 넘으면 기기·인력마다 1시간에 ${formatPriceAmount(COMMON.extraHourPerDay, lang)}씩, 운영일마다 더해져요.` : `6 hours a day are included. Beyond that, each device or person adds ${formatPriceAmount(COMMON.extraHourPerDay, lang)} per hour, per day.`}
          price={input.hoursPerDay > 6 ? { amount: COMMON.extraHourPerDay, per: ko ? '시간당' : 'per hour' } : undefined}>
          <Stepper id="q-hours" value={input.hoursPerDay} min={1} max={14} suffix={ko ? '시간' : 'h'} onChange={(value) => update({ hoursPerDay: value })} />
        </InlineField>
        <InlineField label={ko ? '현장 인력 추가' : 'Extra on-site staff'} price={{ amount: COMMON.staffPerDay, per: ko ? '1명당' : 'per person', after: ko ? '/일' : '/day' }}>
          <Stepper id="q-staff" value={input.extraStaff} min={0} max={30} suffix={ko ? '명' : ''} onChange={(value) => update({ extraStaff: value })} />
        </InlineField>
        <Check id="q-setup" checked={input.setupDayBefore === true} onChange={(value) => update({ setupDayBefore: value })} label={c.setupLabel} price={{ amount: COMMON.setupDayBefore }} />
      </div>
    </>;

    if (mobileStage === 3) return <>
      {mobileHeading(ko ? '어떤 체험을 담을까요?' : 'Which experiences?', ko ? '여러 개 담을 수 있어요. 가격은 「자세히」에서 볼 수 있어요.' : 'Add as many as you like. Tap “Details” for prices.')}
      <ul className="divide-y divide-slate-100" data-testid="quote-mobile-services">
        {SERVICE_ORDER.map((key) => {
          const consultation = isConsultationService(key);
          const item = input.items.find((entry) => entry.key === key);
          const included = !!item && !consultation;
          const name = SERVICE_TEXT[key].name[lang];
          return (
            <li key={key} className="flex items-center gap-3 py-2.5 short:py-1">
              <span className="relative size-[3.25rem] shrink-0 overflow-hidden rounded-xl bg-slate-100 short:size-10">{renderArtwork ? renderArtwork(key) : <Image src={PRODUCT_BY_KEY[key].image} alt="" fill sizes="52px" className="object-cover" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-snug text-slate-900 [word-break:keep-all]">{name}</span>
                <span className={cn('mr-2 whitespace-nowrap tabular-nums', ko ? 'text-xs' : 'text-[10px]', consultation ? 'text-slate-500' : 'font-semibold text-teal-700')}>{consultation ? c.tbd : `${manwon(startingPrice(key), lang)}${ko ? c.from : '+'}`}</span>
                {!consultation && <button type="button" data-testid={`quote-detail-${key}`} onClick={() => setPanel({ kind: 'detail', key, open: true })}
                  className={cn('-mx-2 -my-2.5 inline-flex items-center gap-0.5 px-2 py-2.5 align-middle text-slate-500', ko ? 'text-xs' : 'text-[10px]')}>{ko ? '자세히' : 'Details'}{goIcon}</button>}
              </span>
              {consultation
                ? <button type="button" data-testid={`quote-add-${key}`} onClick={() => setPanel({ kind: 'detail', key, open: true })} aria-haspopup="dialog"
                    className="m-ctl m-row-action inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-300 text-sm font-semibold text-slate-700">{ko ? '문의' : 'Ask'}</button>
                : <button type="button" data-testid={`quote-add-${key}`} aria-pressed={included} onClick={() => toggleItem(key)}
                    aria-label={included ? `${name} ${c.remove}` : `${name} ${c.add}`}
                    className={cn('m-ctl m-row-action inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border text-sm font-semibold transition-colors motion-reduce:transition-none', included ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-300 text-slate-800')}>
                    {included ? <><CheckIcon className="quote-pop size-3.5" aria-hidden="true" />{ko ? '담음' : 'Added'}</> : <><Plus className="size-3.5" aria-hidden="true" />{c.add}</>}
                  </button>}
            </li>
          );
        })}
      </ul>
    </>;

    if (mobileStage === 4) return <>
      {mobileHeading(ko ? '옵션을 정해 주세요' : 'Set the options', undefined, optionsItem
        ? <button type="button" data-testid="quote-mobile-preview" aria-haspopup="dialog" onClick={() => setPanel({ kind: 'preview', open: true })} className={headingAction}>{ko ? '현장 미리보기' : '3D preview'}{goIcon}</button>
        : undefined)}
      {justRemoved && !hasItem(justRemoved) && <div role="status" data-testid="quote-removed" className="quote-rise m-ctl mb-2.5 flex items-center justify-between gap-3 rounded-2xl bg-slate-100 px-3.5">
        <span className="min-w-0 truncate text-xs text-slate-700">{ko ? `${SERVICE_TEXT[justRemoved].name.ko} 뺐어요` : `${SERVICE_TEXT[justRemoved].name.en} removed`}</span>
        <button type="button" data-testid="quote-remove-undo" onClick={() => { toggleItem(justRemoved); setOptionsFolded(false); }} className="-mr-2 inline-flex min-h-11 shrink-0 items-center px-2 text-xs font-semibold text-teal-700">{ko ? '되돌리기' : 'Undo'}</button>
      </div>}
      {optionsItem ? <>
        {/* 체험마다 카드 한 장. 열린 카드는 머리줄과 내용이 한 테두리 안에 있고, 번호 → 체크로 어디까지 했는지 보인다.
            「다음」을 누르면 다음 카드가 열린다 (2026-12-31 사용자: 토스처럼 무엇을 하면 되는지 바로 알게) */}
        <ul data-testid="quote-mobile-options">
          <AnimatePresence initial={false}>
          {autoItems.map((item, index) => {
            const open = item.key === optionsKey && !optionsFolded;
            const done = !open && optionsDone.includes(item.key) && !(item.key === 'acscent' && perfumeGuestsPending);
            const name = SERVICE_TEXT[item.key].name[lang];
            return (
              <motion.li key={item.key} data-options-row={item.key} className="overflow-hidden pb-2.5" exit={{ height: 0, paddingBottom: 0, opacity: 0 }} transition={{ duration: 0.26, ease: softEase }}>
                <div className={cn('rounded-2xl border transition-colors duration-300 motion-reduce:transition-none', open ? 'border-teal-600 bg-slate-50' : 'border-slate-200')}>
                <button type="button" data-testid={`quote-mobile-tab-${item.key}`} data-done={done || undefined} aria-expanded={open} aria-controls={`qm-options-${item.key}`} onClick={() => toggleMobileOptions(item.key)}
                  className="m-ctl flex w-full items-center gap-2.5 rounded-2xl px-3.5 text-left focus-visible:-outline-offset-2">
                  <span aria-hidden="true" className={cn('flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors duration-300 motion-reduce:transition-none', open ? 'bg-teal-700 text-white' : done ? 'bg-teal-50 text-teal-700' : 'border border-slate-300 text-slate-500')}>{done ? <CheckIcon className="quote-pop size-3.5" /> : index + 1}</span>
                  <span className={cn('min-w-0 flex-1 truncate tracking-tight', 'text-sm', open ? 'font-bold text-slate-900' : 'font-medium text-slate-600')}>{!ko && item.key === 'acscent' ? 'AI Perfume' : name}{done && <span className="sr-only">{ko ? ' 정함' : ' done'}</span>}</span>
                  <span className={cn('shrink-0 text-xs font-semibold tabular-nums', open ? 'text-teal-700' : 'text-slate-500')}>{manwon(itemAmount(item.key), lang)}</span>
                  <FoldChevron open={open} />
                </button>
                <div id={`qm-options-${item.key}`} role="group" aria-label={name} data-testid={`quote-options-${item.key}`} inert={!open ? true : undefined}
                  className={cn('grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none', open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0')}>
                  <div className="min-h-0 overflow-hidden"><div className="px-3.5 pb-1 pt-2.5 short:pb-0.5 short:pt-1.5">
                  <QuoteOptions item={item} schedule={input} lang={lang} c={c} kioskExperiences={kioskExperiences} setOptions={setOptions} renderExperienceIllustration={renderExperienceIllustration}
                    enablePhotoBoothTemplates enableKioskAssignments allowKioskSubscription={false} paged flowActive={open} listed={{ topic: optionTopic, onTopic: setOptionTopic }} />
                  <button type="button" data-testid={`quote-remove-${item.key}`} onClick={() => { toggleItem(item.key); revealTop(); }}
                    className="mx-auto flex min-h-10 items-center gap-1.5 text-xs text-slate-500"><Trash2 className="size-3.5" aria-hidden="true" />{ko ? '이 체험 빼기' : 'Remove this'}</button>
                  </div></div>
                </div>
                </div>
              </motion.li>
            );
          })}
          </AnimatePresence>
        </ul>
      </> : <button type="button" data-testid="quote-options-repick" onClick={mobileBack} className={cn(secondaryButton, 'm-ctl w-full')}>{ko ? '체험 다시 고르기' : 'Choose experiences'}</button>}
    </>;

    return <>
      {mobileHeading(c.step4)}
      {status === 'done' ? <div className="quote-rise">{doneBox}</div> : <>
        {/* 합계는 아래 막대에 늘 있으므로 여기서는 구성만 */}
        <div data-testid="quote-mobile-final-summary" className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 short:mb-2 short:py-2">
          <div className="min-w-0">
            <p className="truncate text-[13px] leading-snug text-slate-700">{autoItems.map((item) => `${SERVICE_TEXT[item.key].name[lang]} ${itemCount(item)}`).join(' · ')}{input.extraStaff ? (ko ? ` · 인력 ${input.extraStaff}명` : ` · ${input.extraStaff} staff`) : ''}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{ko ? `${regionLabel} · ${input.days}일 × ${input.hoursPerDay}시간 · ${input.attendees.toLocaleString('ko-KR')}명` : `${regionLabel} · ${input.days} ${input.days === 1 ? 'day' : 'days'} × ${input.hoursPerDay} h · ${input.attendees} guests`}</p>
          </div>
          <button type="button" onClick={() => setSheetOpen(true)} className={cn('-my-2 -mr-1 inline-flex min-h-11 shrink-0 items-center gap-0.5 whitespace-nowrap text-xs', quote.warnings.length ? 'font-semibold text-amber-700' : 'text-slate-600')}>
            {quote.warnings.length ? (ko ? `확인할 점 ${quote.warnings.length}` : `${quote.warnings.length} to check`) : (ko ? '상세 금액' : 'Breakdown')}{goIcon}</button>
        </div>
        {renderContactForm('pdf', false, true)}
        <div className="mt-1 flex items-center justify-center gap-x-5 text-xs text-slate-600">
          <p className="flex items-center text-slate-500">{ko ? '참고용 견적' : 'For reference only'}<InfoButton info={ESTIMATE_DISCLAIMER[lang]} label={ko ? '참고용 견적' : 'this estimate'} className="-my-2 -ml-2 -mr-3" /></p>
        </div>
      </>}
    </>;
  };

  const panelKey = panel.key;
  const panelConsult = panelKey ? isConsultationService(panelKey) : false;
  const panelIncluded = panelKey ? input.items.some((item) => item.key === panelKey) : false;
  const firstCore = autoItems.map((item) => item.key).find(isCoreService);
  const mobilePanels = mobile && <>
    <MobileSheet open={panel.open && panel.kind === 'prices'} onClose={closePanel} testId="quote-price-sheet" closeLabel={ko ? '닫기' : 'Close'}
      title={ko ? '가격표' : 'Prices'} subtitle={ko ? `부가세 별도 · 1일 6시간 기준 · 운송비는 ${regionLabel} 기준` : `Excl. VAT · 6 h a day · transport for ${regionLabel}`}>
      {panel.kind === 'prices' && <PriceTable key={String(panel.open)} lang={lang} region={input.region} initial={firstCore ?? PRICE_SERVICES[0]} />}
    </MobileSheet>
    <MobileSheet open={panel.open && panel.kind === 'detail'} onClose={closePanel} testId="quote-detail-sheet" closeLabel={ko ? '닫기' : 'Close'}
      title={panelKey ? SERVICE_TEXT[panelKey].name[lang] : ''}
      footer={panelKey && !panelConsult ? (
        <div className="flex gap-2">
          {panelIncluded
            ? <>
                <button type="button" data-testid="quote-detail-remove" onClick={() => { toggleItem(panelKey); closePanel(); }} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl border border-slate-300 text-sm font-semibold text-slate-700">{c.remove}</button>
                <button type="button" data-testid="quote-detail-options" onClick={() => { closePanel(); toMobileOptions(panelKey); }} className={cn(primaryButton, 'flex-[2]')}>{ko ? '옵션 정하기' : 'Set options'}<ArrowRight className="size-4" aria-hidden="true" /></button>
              </>
            : <button type="button" data-testid="quote-detail-add" onClick={() => { toggleItem(panelKey); closePanel(); }} className={cn(primaryButton, 'w-full')}><Plus className="size-4" aria-hidden="true" />{ko ? '견적에 담기' : 'Add to estimate'}</button>}
        </div>
      ) : undefined}>
      {panelKey && (isCoreService(panelKey) && !panelConsult
        ? <ServicePriceDetail service={panelKey} lang={lang} region={input.region} />
        : <ConsultationNotice service={panelKey} lang={lang} sent={consultSent === panelKey} onRequest={() => { closePanel(); requestConsultation(panelKey); }} />)}
    </MobileSheet>
    <MobileSheet open={panel.open && (panel.kind === 'confirm-clear' || panel.kind === 'confirm-preset')} onClose={closePanel} testId="quote-confirm-sheet" closeLabel={ko ? '닫기' : 'Close'}
      title={panel.kind === 'confirm-preset' ? (ko ? '담아 둔 구성을 바꿀까요?' : 'Replace your current setup?') : (ko ? '견적을 비울까요?' : 'Clear this estimate?')}
      subtitle={panel.kind === 'confirm-preset' ? (ko ? '지금 담은 체험과 행사 정보가 새 구성으로 바뀌어요.' : 'Your experiences and event details will be replaced.') : (ko ? '담은 체험과 행사 정보가 모두 지워져요.' : 'All experiences and event details will be removed.')}
      footer={<div className="flex gap-2">
        <button type="button" onClick={closePanel} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl border border-slate-300 text-sm font-semibold text-slate-700">{ko ? '그대로 두기' : 'Keep it'}</button>
        <button type="button" data-testid="quote-confirm-yes" onClick={() => { if (panel.kind === 'confirm-preset' && panel.presetId) { closePanel(); pickQuickPreset(panel.presetId); } else clearQuote(); }} className={cn(primaryButton, 'flex-1')}>{panel.kind === 'confirm-preset' ? (ko ? '바꾸기' : 'Replace') : (ko ? '비우기' : 'Clear')}</button>
      </div>}>{null}</MobileSheet>
    <MobileSheet open={panel.open && panel.kind === 'preview'} onClose={closePanel} testId="quote-preview-sheet" closeLabel={ko ? '닫기' : 'Close'}
      title={ko ? '현장 미리보기' : 'Preview the setup'} subtitle={ko ? '손가락으로 돌려 볼 수 있어요. 최종 배치는 행사장에 맞춰 정해요.' : 'Drag to rotate. Final layout is planned for your venue.'}>
      {panel.kind === 'preview' && <EventPreview input={{ ...input, items: autoItems }} lang={lang} activeKey={optionsKey} compact />}
      {(['photoBooth', 'rental'] as const).filter((key) => autoItems.some((item) => item.key === key)).map((key) => {
        const facts = deviceFacts(key === 'photoBooth' ? 'booth' : 'kiosk', lang);
        return <p key={key} className="mt-3 text-xs leading-relaxed text-slate-500 [word-break:keep-all]"><b className="font-semibold text-slate-700">{SERVICE_TEXT[key].name[lang]}</b> · {facts.space} · {facts.power}</p>;
      })}
    </MobileSheet>
  </>;

  const stageMotion: StageMotion = { direction: mobile ? stageMove.direction : null, still: !!reducedMotion };

  return (
    <MotionConfig reducedMotion="user">
      <div ref={setStudioEl} data-testid="quote-studio" className={cn('grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-5 lg:pb-0', step > 0 && 'pb-28')}>
        <div ref={topRef} className={cn('min-w-0 scroll-mt-28 rounded-[28px] bg-white p-4 shadow-[0_4px_32px_-16px_rgba(15,23,42,0.12)] sm:p-6 xl:p-7',
          // 휴대폰 단계는 카드 없이 화면 너비 그대로 (위 단계 막대 · 아래 고정 막대 사이에 한 화면)
          mobile && 'max-lg:rounded-none max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none',
          // 1~3단계는 데스크톱에서 같은 높이(2단계 기준)로 — 단계를 오가도 카드 크기가 출렁이지 않는다.
          step < 3 && 'lg:flex lg:min-h-[var(--quote-intro-h)] lg:flex-col [--quote-intro-h:766px]')}>
          {mobile && (
            <div data-testid="quote-mobile-bar" className="-mx-4 mb-4 border-b border-slate-100 px-4 pb-3 pt-1 short:mb-2 short:pb-1.5 short:pt-0">
              <div className="flex min-h-9 items-center justify-between gap-3">
                <p className="min-w-0 truncate text-[13px] text-slate-500" aria-live="polite">
                  {mobileStage === 0
                    ? <b className="font-semibold text-teal-700">{ko ? '온라인 견적' : 'Online estimate'}</b>
                    : <><b className="mr-1.5 font-semibold tabular-nums text-teal-700">{mobileStage} / {MOBILE_STAGES}</b>{MOBILE_STAGE_LABELS[lang][mobileStage]}</>}
                </p>
                <button type="button" data-testid="quote-price-open" aria-haspopup="dialog" onClick={() => { trackEvent('click_cta', 'quote_mobile:prices'); setPanel({ kind: 'prices', open: true }); }}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-slate-300 px-3 text-[12.5px] font-medium text-slate-700">
                  <ReceiptText className="size-3.5" aria-hidden="true" />{ko ? '가격표' : 'Prices'}
                </button>
              </div>
              {mobileStage > 0 && <div aria-hidden="true" className="mt-2 flex gap-1">{Array.from({ length: MOBILE_STAGES }, (_, index) => <span key={index} className="h-[3px] flex-1 overflow-hidden rounded-full bg-slate-200"><span className={cn('block h-full origin-left bg-teal-600 transition-transform duration-500 ease-out motion-reduce:transition-none', index < mobileStage ? 'scale-x-100' : 'scale-x-0')} /></span>)}</div>}
            </div>
          )}
          {!mobile && <nav aria-label={lang === 'ko' ? '견적 만들기 단계' : 'Estimate steps'}>
            <ol className="mb-9 grid grid-cols-3 gap-2 sm:gap-4">
              {c.stepLabels.map((label, index) => {
                const targetStep = index + 1;
                const done = targetStep < step;
                const current = targetStep === step;
                const reachable = targetStep <= furthestStep && (targetStep !== 3 || canReachFinal);
                return (
                  <li key={index}>
                    <button type="button" disabled={!reachable} onClick={() => goTo(targetStep)} aria-current={current ? 'step' : undefined}
                      className="group flex w-full flex-col items-start gap-2.5 rounded-sm text-left disabled:cursor-default">
                      <span className={cn('inline-flex size-7 items-center justify-center rounded-full text-[11px] font-bold transition-colors duration-300', current ? 'bg-teal-700 text-white' : done ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-500')}>
                        {done ? <CheckIcon className="size-3.5" aria-hidden="true" /> : index + 1}
                      </span>
                      <span className={cn('text-[11px] font-semibold sm:text-xs', current ? 'text-slate-900' : done ? 'text-slate-600' : 'text-slate-500')}>{label}</span>
                      <span className="relative h-1 w-full overflow-hidden rounded-full bg-slate-100">
                        <motion.span className="absolute inset-y-0 left-0 rounded-full bg-teal-500" animate={{ width: targetStep <= step ? '100%' : '0%' }} transition={{ duration: reducedMotion ? 0 : 0.4, ease: softEase }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>}

          <AnimatePresence mode="wait" initial={false} custom={stageMotion}>
            <motion.section key={mobile ? `m${mobileStage}` : step === 1 ? `1-${conditionsPage}` : step} data-quote-page={step === 1 ? conditionsPage + 1 : undefined} data-quote-step={step} aria-labelledby={`q-step${step + 1}`}
              className={cn(step < 3 && 'lg:flex lg:flex-1 lg:flex-col')}
              custom={stageMotion} variants={STAGE_VARIANTS} initial="enter" animate="show" exit="leave"
              onAnimationComplete={(definition) => {
                if (definition === 'show' && focusStep.current === step) {
                  document.getElementById(`q-step${step + 1}`)?.focus({ preventScroll: true });
                  focusStep.current = null;
                  if (step === 2 && optionsAfterStep.current) setOptionsRequest(optionsAfterStep.current);
                  optionsAfterStep.current = null;
                }
              }}>
              {mobile ? <div className="quote-mobile-stage">{renderMobileStage()}</div> : <>
              <div className="mb-7">
                <p className="mb-2 text-xs font-semibold text-teal-600">{c.stepCount(step, 3)}</p>
                <h2 id={`q-step${step + 1}`} tabIndex={-1} style={{ outline: 'none' }} className="text-2xl font-bold leading-snug tracking-tight text-slate-900 sm:text-[28px]">{stepHeadings[step]}</h2>
                {stepHints[step] && <p className="mt-2 text-sm leading-relaxed text-slate-500 [word-break:keep-all]">{stepHints[step]}</p>}
              </div>

              {step === 1 && (
                <>
                  {history.length > 0 && (
                    <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-sm font-semibold text-slate-800">{c.recentTitle}</p>
                      <ul className="mt-2 divide-y divide-slate-100">
                        {history.slice(0, 3).map((h) => (
                          <li key={h.no} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                            <span className="min-w-0 text-slate-600"><b className="text-slate-800">{h.no}</b> · {h.issuedAt.slice(0, 10)} · {h.summary}</span>
                            <span className="flex items-center gap-3">
                              <span className="tabular-nums font-semibold text-slate-900">{won(h.total, lang)}</span>
                              <a href={estimateHref(h.token)} className="text-sm font-semibold text-teal-700 underline underline-offset-4">{c.viewSaved}</a>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {/* 안내 글의 견적 버튼으로 들어온 구성 (2026-12-01): 프리셋 9건 중 8건이 이 화면에서 금액만 보고 끝났다 —
                      받으려면 화면을 넷 넘겨야 했다. 구성과 금액을 보여 주고 마지막 단계로 바로 보낸다. 조건을 바꾸면 사라진다.
                      휴대폰은 따로 그린다(renderMobileStage) */}
                  {activePreset && canReachFinal && conditionsPage === 0 && (
                    <div data-testid="quote-preset-banner" className="mb-6 rounded-2xl bg-teal-50/70 p-4 ring-1 ring-teal-100 sm:p-5">
                      <p className="text-xs font-semibold text-teal-700">{lang === 'ko' ? '안내 글에서 고른 구성' : 'Setup from the guide'}</p>
                      <p className="mt-1 text-base font-bold text-slate-900 [word-break:keep-all]">{activePreset.title[lang]}</p>
                      <p className="mt-1 text-sm text-slate-600 [word-break:keep-all]">{activePreset.caption[lang]} · {REGIONS.find((region) => region.key === input.region)?.label[lang]}{lang === 'ko' ? ' 기준' : ''}</p>
                      <p className="mt-2 text-sm text-slate-600">{lang === 'ko' ? '예상 합계' : 'Estimated total'} <b className="text-lg tabular-nums text-teal-700">{won(quote.total, lang)}</b> <span className="text-xs text-slate-500">{lang === 'ko' ? '부가세 포함' : 'incl. VAT'}</span></p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" data-testid="quote-preset-to-final" onClick={() => { track('quote_preset', `to_final:${activePreset.id}`); goTo(3); }} className={primaryButton}>
                          <FileDown className="size-4" aria-hidden="true" />{lang === 'ko' ? '이 구성으로 가견적서 받기' : 'Get the estimate for this setup'}
                        </button>
                        <button type="button" data-testid="quote-preset-edit" onClick={() => { setPresetId(null); document.getElementById('q-event-name')?.focus(); }}
                          className="inline-flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-white">
                          {lang === 'ko' ? '조건 바꾸기' : 'Change the details'}
                        </button>
                      </div>
                    </div>
                  )}
                  {/* 페이지 번호 — 「이 구성으로 시작해요」 칩은 뺐다 (2026-11-21 사용자) */}
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <p className="text-xs font-semibold text-teal-700">{lang === 'ko' ? `행사 정보 ${conditionsPage + 1}/2` : `Event details ${conditionsPage + 1}/2`}</p>
                  </div>
                  {conditionsPage === 0 ? (
                  <div className="@container">
                  <div className="grid gap-x-5 gap-y-7 @3xl:grid-cols-2">
                    {/* 왼쪽: 행사명 · 기간 · 체험 인원을 세로로. 오른쪽: 지도에서 행사 지역을 고른다.
                        지도 옆 권역 버튼은 키보드로 고르는 길이자 지도 범례다.
                        두 열은 입력 영역이 768px 이상일 때만 — 오른쪽 요약 칸이 붙어 좁아지면
                        버튼 글자가 서너 줄로 꺾여서, 그때는 입력칸 아래로 지도를 쌓는다. */}
                    <div className="flex min-w-0 flex-col gap-y-7">
                      <Field label={c.eventName}><input id="q-event-name" type="text" maxLength={200} autoComplete="off" value={input.eventName ?? ''} onChange={(event) => update({ eventName: event.target.value })} placeholder={lang === 'ko' ? '예: 네안데르 브랜드 팝업' : 'e.g. NEANDER brand pop-up'} className={inputClass} /></Field>
                      <Field label={c.days}><NumberInput id="q-days" value={input.days} min={1} max={60} suffix={lang === 'ko' ? '일' : 'days'} onChange={(value) => update({ days: value })} />
                        {/* 오래 운영한다고 적으면 — 행사 전체 기간이 아닌지, 그리고 월 단위 요금이 적용된다는 것을 말풍선으로 (2026-11-27) */}
                        {input.days >= LONG_RUN.minDays && <Bubble testId="days-long-run-tip"
                          title={lang === 'ko' ? '행사 전체 기간이 아니라 부스를 여는 날 수예요' : 'Count only the days the booth is open'}>
                          {lang === 'ko' ? '오래 운영하면 키오스크·포토부스는 더 저렴한 월 단위 상시 운영 요금으로 계산해요.' : 'For long runs, kiosks and photo booths switch to the lower monthly rate.'}
                        </Bubble>}
                      </Field>
                      <Field label={c.attendees} hint={lang === 'ko' ? '행사 전체 기간에 체험할 인원이에요.' : 'Total participants across all event days.'}><NumberInput id="q-attendees" value={input.attendees} min={1} max={100000} suffix={lang === 'ko' ? '명' : 'guests'} onChange={(value) => update({ attendees: value })} /></Field>
                    </div>
                    <Field label={c.region} hint={REGION_NOTE[lang]}>
                      <RegionMap value={input.region} lang={lang} onChange={(value) => update({ region: value })}>
                        <Segmented name={c.region} columns={2} value={input.region} onChange={(value) => update({ region: value as RegionKey })} options={REGIONS.map((region) => ({ value: region.key, label: region.label[lang] }))} />
                      </RegionMap>
                    </Field>
                  </div>
                  </div>
                  ) : (
                  <div className="grid gap-x-5 gap-y-7 sm:grid-cols-2">
                    <Field label={c.eventDate} hint={lang === 'ko' ? '정해지지 않았다면 비워 두어도 괜찮아요.' : 'Leave blank if not decided yet.'}><DatePicker id="q-date" locale={lang} value={input.eventDate} onChange={(value) => update({ eventDate: value })} inputClassName={inputClass} /></Field>
                    <Field label={c.hours} hint={c.hoursHint} price={{ amount: COMMON.extraHourPerDay, per: lang === 'ko' ? '6시간 넘으면 기기·인력마다 시간당' : 'per device or person, per extra hour', after: lang === 'ko' ? '/일' : '/day' }}><Stepper id="q-hours" value={input.hoursPerDay} min={1} max={14} suffix={lang === 'ko' ? '시간' : 'hours'} onChange={(value) => update({ hoursPerDay: value })} /></Field>
                    <Field label={c.staff} hint={c.staffHint} price={{ amount: COMMON.staffPerDay, per: lang === 'ko' ? '1명당' : 'per person', after: lang === 'ko' ? '/일' : '/day' }}><Stepper id="q-staff" value={input.extraStaff} min={0} max={30} suffix={lang === 'ko' ? '명' : 'people'} onChange={(value) => update({ extraStaff: value })} /></Field>
                    <Field label={c.setup} hint={c.setupHint} price={{ amount: COMMON.setupDayBefore }}><Check id="q-setup" checked={input.setupDayBefore === true} onChange={(value) => update({ setupDayBefore: value })} label={c.setupLabel} /></Field>
                  </div>
                  )}
                  <div aria-hidden="true" className="hidden lg:block lg:flex-1" />
                  {nav()}
                </>
              )}

              {step === 2 && (
                <>
                  {renderExperienceEditor ? renderExperienceEditor({ input, quote, lang, activeKey: activeOptions, onActiveKeyChange: setActiveOptions, onToggleItem: toggleItem, onOptionsChange: setOptions, onPerfumeSpaceChange: setPerfumeSpace, kioskExperiences, onOptionsOpenChange: setOptionsOpen, optionsCloseSignal, optionsRequest, onOptionsRequestHandled: clearOptionsRequest, onRequestConsultation: requestConsultation, consultationSent: consultSent }) : <>
                  <div ref={setCardGrid} style={{ marginBottom: popoverOverflow }} className="relative grid grid-cols-1 gap-4 min-[480px]:grid-cols-2">
                    {SERVICE_ORDER.map((key) => {
                      const product = PRODUCT_BY_KEY[key];
                      const selected = hasItem(key);
                      const expanded = selected && activeOptions === key;
                      return (
                        <div key={key} data-card-key={key} className="relative flex">
                        <motion.button type="button" data-testid={`quote-add-${key}`} aria-pressed={selected}
                          onClick={() => toggleItem(key)} whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                          className={cn('group flex w-full overflow-hidden rounded-[20px] text-left ring-2 transition-[box-shadow,background-color] duration-200 min-[480px]:flex-col', selected ? 'bg-teal-50/50 ring-teal-500' : 'bg-slate-50/70 ring-transparent hover:ring-slate-200', expanded && 'shadow-lg shadow-teal-900/10')}>
                          <span className="relative block w-24 shrink-0 self-stretch overflow-hidden bg-slate-100 min-[480px]:aspect-[2/1] min-[480px]:w-full">
                            <Image src={product.image} alt={product.caption[lang]} fill sizes="(min-width: 1280px) 360px, (min-width: 480px) 42vw, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transform-none" />
                            <span className="absolute right-2 bottom-2 left-2 rounded-lg bg-black/60 px-2 py-1 text-[9px] text-white min-[480px]:right-auto min-[480px]:left-3 min-[480px]:rounded-full"><span className="line-clamp-2 min-[480px]:line-clamp-none">{product.caption[lang]}</span></span>
                            <span className={cn('absolute right-3 top-3 flex size-7 items-center justify-center rounded-full shadow-sm', selected ? 'bg-teal-500 text-white' : 'bg-white text-slate-500')}>
                              {selected
                                ? <><CheckIcon className="size-4 group-hover:hidden" aria-hidden="true" /><X className="hidden size-4 group-hover:block" aria-hidden="true" /></>
                                : <Plus className="size-4" aria-hidden="true" />}
                            </span>
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col p-3.5 min-[480px]:p-4">
                            <span className="text-base font-bold tracking-tight text-slate-900">{SERVICE_TEXT[key].name[lang]}</span>
                            <span className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500 min-[480px]:line-clamp-none">{SERVICE_TEXT[key].summary[lang]}</span>
                            <span className="mt-4 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-bold tabular-nums text-slate-800">{lang === 'en' && <span className="mr-1 text-xs font-normal text-slate-500">{c.from}</span>}{manwon(startingPrice(key), lang)}{lang === 'ko' && <span className="ml-1 text-xs font-normal text-slate-500">{c.from}</span>}</span>
                              {!selected && <span className="text-xs font-semibold text-slate-500">{c.add}</span>}
                            </span>
                          </span>
                        </motion.button>
                        {/* 담은 카드를 다시 누르면 빠지고, 옵션은 이 버튼으로 연다 (버튼 안에 버튼을 둘 수 없어 겹쳐 둔다) */}
                        {selected && (
                          <button type="button" data-testid={`quote-edit-${key}`} aria-expanded={expanded} aria-controls={`quote-options-${key}`}
                            onClick={() => setActiveOptions(expanded ? null : key)}
                            className="absolute right-2 bottom-2 inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-teal-700 hover:bg-teal-100/70 focus-visible:outline-2 focus-visible:outline-teal-600 min-[480px]:right-2.5 min-[480px]:bottom-2.5">
                            {expanded ? (lang === 'ko' ? '옵션 닫기' : 'Hide options') : (lang === 'ko' ? '옵션 정하기' : 'Set options')}
                            <FoldChevron open={expanded} className="text-current" />
                          </button>
                        )}
                        </div>
                      );
                    })}
                        {activeItem && popoverPos && (
                          <OptionsPopover key={`options-${activeItem.key}`} itemKey={activeItem.key}
                            top={popoverPos.top} caretLeft={popoverPos.caret} onHeight={setPopoverHeight}
                            reducedMotion={!!reducedMotion}
                            onClose={() => setActiveOptions(null)}>
                            <div className="mb-5 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900">{SERVICE_TEXT[activeItem.key].name[lang]} <span className="font-medium text-slate-500">{lang === 'ko' ? '· 수량과 추가 옵션' : '· quantities & extras'}</span></p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500">{lang === 'ko' ? '고르는 대로 견적 금액에 바로 반영돼요.' : 'Changes update your estimate right away.'}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button type="button" data-testid={`quote-remove-${activeItem.key}`} onClick={() => toggleItem(activeItem.key)}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="size-3.5" aria-hidden="true" />{c.remove}</button>
                                <button type="button" aria-label={lang === 'ko' ? '옵션 닫기' : 'Close options'} onClick={() => setActiveOptions(null)}
                                  className="flex size-9 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="size-4" aria-hidden="true" /></button>
                              </div>
                            </div>
                            <QuoteOptions item={activeItem} schedule={input} lang={lang} c={c} kioskExperiences={kioskExperiences} setOptions={setOptions} />
                          </OptionsPopover>
                        )}
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{lang === 'ko' ? '시작가는 부가세 별도예요. 담은 체험을 다시 누르면 빠지고, 옵션은 \'옵션 정하기\'에서 바꿀 수 있어요.' : 'Starting prices exclude VAT. Tap a selected experience again to remove it; use “Set options” to adjust it.'}</p>
                  </>}
                  <div aria-hidden="true" className="hidden lg:block lg:flex-1" />
                  {nav(canReachFinal)}
                </>
              )}

              {step === 3 && (
                <>
                  {status !== 'done' && (
                    <QuoteFinalTiles input={input} lang={lang} open={openForm} recipient={contact}
                      onOpen={(form) => { setConsultFor(null); setOpenForm(form); setMissing({}); if (status === 'error') setStatus('idle'); }}>
                      {renderContactForm('pdf', false)}
                    </QuoteFinalTiles>
                  )}
                  {doneBox}
                  <button type="button" data-testid="quote-prev" onClick={() => goTo(2)} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-medium text-slate-500 hover:bg-slate-50"><ArrowLeft className="size-4" aria-hidden="true" />{lang === 'ko' ? '체험 구성 다시 보기' : 'Review experiences'}</button>
                </>
              )}
              </>}
            </motion.section>
          </AnimatePresence>
          {/* 마지막 단계의 보고서 · 상담 요청, 그리고 2단계 상담형 카드의 상담 요청이 같은 팝업을 쓴다 */}
          <RequestModal mode={status !== 'done' ? openForm : null} onClose={closeForm} lang={lang}
            consultService={consultFor ? SERVICE_TEXT[consultFor].name[lang] : undefined}>{openForm && renderContactForm(openForm, true)}</RequestModal>
        </div>

        {/* 오른쪽 「지금까지 고른 견적」은 모든 단계에 둔다. 합계는 여기 한 곳에서만 보여 준다
            (3단계에서 이 칸을 숨기고 합계를 본문·아래 막대에 따로 두었더니 칸이 사라진 것처럼 보였다) */}
        {/* 휴대폰 시트 뒤 어두운 막 — 누르면 닫힌다. 머리글(z 100)보다 위라야 로고가 눌리지 않는다 */}
        <div aria-hidden="true" onClick={() => setSheetOpen(false)} data-lenis-prevent
          className={cn('fixed inset-0 z-[110] bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden motion-reduce:transition-none', sheetActive ? 'opacity-100' : 'pointer-events-none opacity-0')} />
        <aside ref={summaryRef} id="quote-summary-sheet" data-testid="quote-summary-sheet" data-open={sheetActive ? '' : undefined}
          role={desktop ? undefined : 'dialog'} aria-modal={sheetActive || undefined} inert={!desktop && !sheetOpen ? true : undefined}
          data-lenis-prevent
          className={cn('min-w-0 scroll-mt-28 lg:sticky lg:top-28',
            'max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-[111] max-lg:max-h-[88svh] max-lg:overflow-y-auto max-lg:overscroll-contain max-lg:rounded-t-[24px] max-lg:border-t max-lg:border-slate-200 max-lg:transition-transform max-lg:duration-300 max-lg:ease-out motion-reduce:transition-none',
            sheetActive ? 'max-lg:translate-y-0' : 'max-lg:translate-y-full')}
          aria-label={c.sheetTitle}>
          <div className="rounded-[28px] bg-white p-6 shadow-[0_4px_32px_-16px_rgba(15,23,42,0.12)] max-lg:rounded-b-none max-lg:rounded-t-[24px] max-lg:px-5 max-lg:pb-[calc(env(safe-area-inset-bottom,0px)+24px)] max-lg:pt-0 lg:overflow-hidden">
            {/* 휴대폰에서는 다른 창(MobileSheet)처럼 머리줄이 위에 남는다 — 길게 내려도 닫기가 보인다 */}
            <div className="max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:-mx-5 max-lg:bg-white max-lg:px-5 max-lg:pb-1 max-lg:pt-2.5">
            {/* 휴대폰 시트 손잡이 · 닫기 */}
            <div className="mb-3 flex items-center justify-between lg:hidden">
              <span aria-hidden="true" className="mx-auto h-1.5 w-11 rounded-full bg-slate-200" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-800 max-lg:text-lg max-lg:leading-snug max-lg:text-slate-900">{c.sheetTitle}</h2>
                <span className="mt-1 inline-flex items-center gap-1.5 text-[10px] font-medium text-teal-600"><span className="size-1.5 rounded-full bg-teal-500" />{lang === 'ko' ? '실시간 반영' : 'Updates live'}</span>
              </div>
              {!mobile && <button type="button" data-testid="quote-clear" onClick={() => setPanel({ kind: 'confirm-clear', open: true })} disabled={!canClearQuote || status === 'pdf' || status === 'request'}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-transparent motion-reduce:transition-none">
                <Trash2 className="size-3.5" aria-hidden="true" />{c.clearQuote}
              </button>}
              <button type="button" data-testid="quote-sheet-close" onClick={() => setSheetOpen(false)} aria-label={lang === 'ko' ? '닫기' : 'Close'}
                className="-mr-2 -mt-1 flex size-11 shrink-0 items-center justify-center self-start rounded-full text-slate-500 hover:bg-slate-100 lg:hidden">
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            </div>
            {step >= 2 && <EventInfoSummary input={input} lang={lang} c={c} update={update} onOpenDetails={() => goTo(1)} />}
            {input.items.length === 0 ? (
              <div className={cn('text-center', step >= 2 ? 'py-6' : 'py-8')}>
                <div className={cn('mb-5 flex justify-center -space-x-3', step >= 2 && 'hidden')} aria-hidden="true">{(['acscent', 'photoBooth', 'rental'] as const).map((key, index) => <div key={key} className={cn('relative size-20 overflow-hidden rounded-2xl border-4 border-white shadow-sm', index === 0 ? '-rotate-12' : index === 2 ? 'rotate-12' : 'z-10 -translate-y-2')}>{renderArtwork ? renderArtwork(key) : <Image src={PRODUCT_BY_KEY[key].image} alt="" fill sizes="80px" className="object-cover" />}</div>)}</div>
                <p className="text-sm font-semibold text-slate-700">{lang === 'ko' ? '어떤 경험을 함께 만들까요?' : 'What will you create?'}</p>
                {/* 아직 고른 체험이 없을 때도 금액 감을 준다 — 2026-12-07: 견적 첫 화면에서 바로 나가는 방문이 많았는데,
                    첫 화면 오른쪽에는 「0원」만 보였다. 주력 3종 시작가(1대 · 1일 · 서울 · 부가세 별도)를 먼저 보여 준다. */}
                <ul data-testid="quote-empty-prices" className="mx-auto mt-4 max-w-64 space-y-2 text-left">
                  {(['acscent', 'photoBooth', 'rental'] as const).map((key) => (
                    <li key={key} className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 text-xs last:border-0">
                      <span className="text-slate-600">{SERVICE_TEXT[key].name[lang]}</span>
                      <span className="font-bold tabular-nums text-slate-800">{lang === 'en' && <span className="mr-1 font-normal text-slate-500">{c.from}</span>}{manwon(startingPrice(key), lang)}{lang === 'ko' && <span className="ml-1 font-normal text-slate-500">{c.from}</span>}</span>
                    </li>
                  ))}
                </ul>
                <p className="mx-auto mt-2 max-w-60 text-[11px] leading-relaxed text-slate-500">{lang === 'ko' ? '1일 · 서울 · 부가세 별도. ' : '1 day · Seoul · excl. VAT. '}{c.sheetEmpty}</p>
              </div>
            ) : (
              <>
              <p id="quote-items-vat-note" data-testid="quote-items-vat-note" className="mt-5 text-[10px] text-slate-500">{lang === 'ko' ? '체험별 금액은 부가세 별도예요.' : 'Experience prices exclude VAT.'}</p>
              <ul className="mb-5 mt-2.5 space-y-4" aria-describedby="quote-items-vat-note">
                {input.items.map((item) => {
                  const lines = quote.lines.filter((line) => line.service === item.key);
                  const amount = lines.reduce((sum, line) => sum + (line.tbd ? 0 : line.amount), 0);
                  const tbd = lines.some((line) => line.tbd);
                  // 옵션은 앞의 두 개만 보이고 나머지는 「외 N개」로 줄인다 — 전체는 마우스를 올리면 (2026-11-22 사용자 요청: 읽기 부담)
                  const parts = optionSummary(item, lang, (slug) => kioskExperiences.find((e) => e.value === slug)?.label);
                  const more = parts.length - 2;
                  return <li key={item.key} className="flex items-start gap-3"><span className="relative size-11 shrink-0 overflow-hidden rounded-xl">{renderArtwork ? renderArtwork(item.key) : <Image src={PRODUCT_BY_KEY[item.key].image} alt="" fill sizes="44px" className="object-cover" />}</span><div className="min-w-0 flex-1"><p className="text-xs font-medium text-slate-600">{SERVICE_TEXT[item.key].name[lang]}</p><p className="mt-1 text-sm font-bold tabular-nums text-slate-800">{amount > 0 ? won(amount, lang) : c.tbd}</p><p className="mt-1 text-[11px] leading-relaxed text-slate-500 [word-break:keep-all]" title={more > 0 ? parts.join(' · ') : undefined}>{parts.slice(0, 2).join(' · ')}{more > 0 && (lang === 'ko' ? ` 외 ${more}개` : ` +${more} more`)}</p>{tbd && amount > 0 && <p className="mt-1 text-[10px] text-amber-700">+ {c.tbd}</p>}</div><button type="button" aria-label={`${SERVICE_TEXT[item.key].name[lang]} ${lang === 'ko' ? '옵션 수정' : 'edit options'}`} onClick={() => { if (mobile && !isConsultationService(item.key)) toMobileOptions(item.key); else editFromSummary(item.key); }} className="flex size-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-50 hover:text-teal-700"><ChevronRight className="size-4" aria-hidden="true" /></button></li>;
                })}
              </ul>
              </>
            )}
            <div className="rounded-2xl bg-slate-50 p-4">
              <dl className={cn('space-y-2 text-xs text-slate-500', input.items.length === 0 && 'hidden')}><div className="flex flex-wrap justify-between gap-2"><dt>{c.supply}</dt><dd className="tabular-nums">{won(quote.supply, lang)}</dd></div><div className="flex flex-wrap justify-between gap-2"><dt>{c.vat}</dt><dd className="tabular-nums">{won(quote.vat, lang)}</dd></div></dl>
              <div className={cn(input.items.length > 0 && 'mt-4 border-t border-slate-200/60 pt-4')}><p className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-600">{c.mobileTotal}<TotalDelta value={quote.total} lang={lang} /></p><p className="mt-1.5 break-words text-[26px] font-bold leading-tight text-teal-700"><AnimatedAmount value={quote.total} lang={lang} testId="quote-total" /></p><p className="mt-2 text-[10px] text-slate-500">{lang === 'ko' ? '부가세 포함 · 선택한 옵션 기준' : 'Including VAT · based on your selections'}</p><p data-testid="quote-disclaimer" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">{ESTIMATE_DISCLAIMER[lang]}</p></div>
            </div>
            {quote.lines.length > 0 && <details className="quote-fold group mt-4"><summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-slate-600 max-lg:min-h-12 max-lg:text-sm [&::-webkit-details-marker]:hidden">{lang === 'ko' ? '상세 금액 보기' : 'Price breakdown'}<FoldChevron /></summary>{/* 항목 이름과 금액만 — 산출 설명(line.detail)은 가견적서에 들어가므로 여기서는 뺀다 (2026-11-22 사용자 요청: 읽기 부담) */}<ul className="space-y-2.5 border-t border-slate-100 py-4">{quote.lines.map((line, index) => <li key={index} className="flex items-baseline justify-between gap-3 text-xs"><p className="min-w-0 text-slate-600 [word-break:keep-all]">{line.label}</p><span className="shrink-0 font-semibold tabular-nums text-slate-800">{line.tbd ? c.tbd : won(line.amount, lang)}</span></li>)}</ul></details>}
            {quote.warnings.length > 0 && <ul className="mt-4 space-y-2 rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800" role="status">{quote.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
            {quote.notes.length > 0 && <details className="quote-fold group mt-2"><summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 text-xs font-medium text-slate-600 max-lg:min-h-12 max-lg:text-sm [&::-webkit-details-marker]:hidden">{lang === 'ko' ? '이 구성의 안내사항' : 'Notes for this estimate'}<FoldChevron /></summary><div className="space-y-2 pb-3 text-[11px] leading-relaxed text-slate-500">{quote.notes.map((note) => <p key={note}>{note}</p>)}</div></details>}
            {/* 1~2단계에서는 '다음'(화살표), 3단계부터 '견적서 받기'(내려받기). 견적서를 받은 뒤에는 다시 누를 일이 없어 감춘다 */}
            {step !== 3 && <button type="button" data-testid="quote-summary-action" onClick={() => { setSheetOpen(false); if (mobile) mobileNext(); else toEstimate(); }} disabled={step >= 2 && input.items.length === 0} className={cn(primaryButton, 'mt-5 w-full')}>
              {mobile || (visual && step < 2) ? <>{c.next}<ArrowRight className="size-4" aria-hidden="true" /></> : <><FileDown className="size-4" aria-hidden="true" />{c.toForm}</>}
            </button>}
            <p className="mt-3 text-center text-[10px] leading-relaxed text-slate-500">{lang === 'ko' ? '선택 내용은 이 브라우저에 자동으로 저장돼요.' : 'Your selections are saved in this browser.'}</p>
            {/* 휴대폰: 행사 정보까지 모두 지우는 버튼이라 닫기(×) 옆이 아니라 시트 맨 끝에 둔다 (2026-12-31 사용자) */}
            {mobile && canClearQuote && <button type="button" data-testid="quote-clear" onClick={() => setPanel({ kind: 'confirm-clear', open: true })} disabled={status === 'pdf' || status === 'request'}
              className="m-ctl mx-auto mt-2 flex items-center justify-center gap-1.5 px-4 text-[13px] font-medium text-slate-500 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:text-slate-300">
              <Trash2 className="size-3.5" aria-hidden="true" />{ko ? '견적 모두 비우기' : 'Clear everything'}
            </button>}
          </div>

        </aside>

        {/* 휴대폰 아래 고정 막대 — 이전 · 장바구니(담은 개수 · 합계) · 다음. 데스크톱은 오른쪽 칸이 같은 일을 한다 */}
        {mobile && <div data-quote-bottom-bar className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white/95 px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3 backdrop-blur-xl">
          {mobileStage === 0 && input.items.length === 0
            ? <p className="m-ctl flex items-center justify-center text-[13px] text-slate-500">{ko ? '고르면 예상 합계가 여기에 나와요' : 'Your estimated total will appear here'}</p>
            : <div className="mx-auto flex max-w-2xl items-center justify-between gap-2.5">
            {mobileStage > 0 && <button type="button" data-testid="quote-prev" onClick={mobileBack} aria-label={c.prev}
              className="m-ctl flex aspect-square shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 active:bg-slate-50"><ArrowLeft className="size-4" aria-hidden="true" /></button>}
            {/* 막힌 이유는 어느 단계든 이 자리에 */}
            {(mobileStage === 3 || mobileStage === 4) && autoItems.length === 0
              ? <p data-testid="quote-next-blocked" className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-slate-700 [word-break:keep-all]">{c.needItemsNext}</p>
              : mobileStage === 4 && mobileBlocked && perfumeGuestsPending && optionsItem?.key === 'acscent'
              ? <p data-testid="quote-next-blocked" role="alert" className="min-w-0 flex-1 text-[13px] font-semibold leading-snug text-amber-700 [word-break:keep-all]">{ko ? '향수를 만들어 갈 인원을 적어 주세요.' : 'Enter the number of perfume guests.'}</p>
              : <>
            {/* 장바구니처럼 — 담은 개수 · 합계를 누르면 「지금까지 고른 견적」 시트가 올라온다 */}
            <button type="button" data-testid="quote-cart" aria-expanded={sheetActive} aria-controls="quote-summary-sheet"
              onClick={() => { if (!sheetOpen) trackEvent('click_cta', 'quote_mobile:cart'); setSheetOpen((open) => !open); }}
              className="m-ctl flex min-w-0 flex-1 items-center rounded-2xl px-1 text-left active:bg-slate-50" aria-label={`${c.sheetTitle} ${lang === 'ko' ? '보기' : 'view'}`}>
              <span className="min-w-0 flex-1">
                {/* 금액이 바뀌는 동안은 증감만 보인다 — 나란히 두면 「다음」 뒤로 들어간다 */}
                <span className="flex items-center gap-1 overflow-hidden whitespace-nowrap text-[10px] text-slate-500 [&:has([data-testid=quote-total-delta])>.basis]:hidden">{input.items.length > 0 && <span data-testid="quote-cart-count" className="mr-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">{input.items.length}</span>}<span className="basis">{ko ? c.mobileTotal : 'Total'}</span><span className="basis">{lang === 'ko' ? '· 부가세 포함' : '· incl. VAT'}</span><TotalDelta value={quote.total} lang={lang} className="ml-1" /></span>
                <span className="mt-0.5 flex items-center gap-1">
                  <AnimatedAmount value={quote.total} lang={lang} className={cn('block whitespace-nowrap font-bold text-teal-700', ko ? 'text-[19px]' : 'text-[13px]')} />
                  <ChevronUp className={cn('size-4 shrink-0 text-slate-400 transition-transform', sheetActive && 'rotate-180')} aria-hidden="true" />
                </span>
              </span>
            </button></>}
            {(mobileStage < 5 || status !== 'done') && <button type="button" data-testid="quote-next" onClick={mobileNext} disabled={((mobileStage === 3 || mobileStage === 4) && autoItems.length === 0) || status === 'pdf' || status === 'request'}
              className={cn(primaryButton, 'm-ctl w-[6.75rem] shrink-0 whitespace-nowrap rounded-xl px-0 text-sm')}>{mobileStage === 5 ? (status === 'pdf' ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-label={c.pdfBusy} /> : ko ? '견적서 받기' : 'Get PDF') : <>{c.next}<ArrowRight className="size-4" aria-hidden="true" /></>}</button>}
          </div>}
        </div>}
        {mobilePanels}
        {!mobile && <Modal isOpen={panel.open && panel.kind === 'confirm-clear'} onClose={closePanel} title={ko ? '견적을 비울까요?' : 'Clear this estimate?'} className="max-w-sm" overlayClassName="z-[120]">
          <div data-testid="quote-confirm-modal">
            <p className="text-sm leading-relaxed text-slate-600 [word-break:keep-all]">{ko ? '담은 체험과 행사 정보가 모두 지워져요.' : 'All experiences and event details will be removed.'}</p>
            <div className="mt-6 flex gap-2">
              <button type="button" onClick={closePanel} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl border border-slate-300 text-sm font-semibold text-slate-700">{ko ? '그대로 두기' : 'Keep it'}</button>
              <button type="button" data-testid="quote-confirm-yes" onClick={clearQuote} className={cn(primaryButton, 'flex-1')}>{ko ? '비우기' : 'Clear'}</button>
            </div>
          </div>
        </Modal>}
      </div>
    </MotionConfig>
  );
}
