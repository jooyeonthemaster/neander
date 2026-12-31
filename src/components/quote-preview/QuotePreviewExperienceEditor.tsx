'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Check, MessageCircle, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { SERVICE_ORDER, SERVICE_TEXT, isConsultationService, type Lang, type ServiceKey } from '@/lib/quote/catalog';
import { type QuoteInput, type QuoteResult, type SpaceOptions } from '@/lib/quote/engine';
import { cn } from '@/lib/utils';
import { smoothScrollIntoView } from '@/lib/smooth-scroll';
import { QUOTE_COPY } from '@/components/quote-studio/copy';
import { QuoteOptions, type QuoteOptionsSetter } from '@/components/quote-studio/QuoteOptions';
import { ConsultationNotice } from '@/components/quote-studio/ConsultationNotice';
import { EventPreview } from './EventPreview';
import { QuoteOptionsPopover } from './QuoteOptionsPopover';
import { ExperienceIllustration } from './illustrations/ServiceIllustration';

export interface QuotePreviewExperienceEditorProps {
  input: QuoteInput;
  lang: Lang;
  activeKey: ServiceKey | null;
  onActiveKeyChange: (key: ServiceKey | null) => void;
  onToggleItem: (key: ServiceKey) => void;
  onOptionsChange: QuoteOptionsSetter;
  onPerfumeSpaceChange: (size: SpaceOptions['size'] | null) => void;
  kioskExperiences: { value: string; label: string }[];
  quote: QuoteResult;
  onOptionsOpenChange?: (open: boolean) => void;
  /** 값이 바뀌면 옵션 창을 닫는다 (브라우저 뒤로 가기) */
  optionsCloseSignal?: number;
  /** 이 상품의 옵션 창을 연다 (오른쪽 견적의 「옵션 수정」). 연 뒤 onOptionsRequestHandled 를 부른다 */
  optionsRequest?: ServiceKey | null;
  onOptionsRequestHandled?: () => void;
  /** 상담형 카드(커스텀 · 미디어아트 · 공간 연출)의 「이 조건으로 상담 요청」 — 상담 요청 팝업을 연다 */
  onRequestConsultation?: (key: ServiceKey) => void;
  consultationSent?: ServiceKey | null;
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600';
const renderExperienceIllustration = (slug: string, label: string) => <ExperienceIllustration slug={slug} label={label} />;

/** Step three only. The shared quote flow owns all selection, pricing and navigation state. */
export function QuotePreviewExperienceEditor({
  input, lang, activeKey, onActiveKeyChange, onToggleItem, onOptionsChange, kioskExperiences, quote, onOptionsOpenChange, optionsCloseSignal = 0, optionsRequest = null, onOptionsRequestHandled, onRequestConsultation, consultationSent,
}: QuotePreviewExperienceEditorProps) {
  const ko = lang === 'ko';
  const c = QUOTE_COPY[lang];
  const [optionsKey, setOptionsKey] = useState<ServiceKey | null>(null);
  const [hasOpenedOptions, setHasOpenedOptions] = useState(false);
  const [consultationKey, setConsultationKey] = useState<ServiceKey | null>(activeKey && isConsultationService(activeKey) ? activeKey : null);
  const closeOptions = useCallback(() => setOptionsKey(null), []);
  const [seenCloseSignal, setSeenCloseSignal] = useState(optionsCloseSignal);
  if (seenCloseSignal !== optionsCloseSignal) {
    setSeenCloseSignal(optionsCloseSignal);
    setOptionsKey(null);
  }
  if (optionsRequest && optionsKey !== optionsRequest) {
    setConsultationKey(null);
    setOptionsKey(optionsRequest);
    setHasOpenedOptions(true);
  }
  useEffect(() => { if (optionsRequest) onOptionsRequestHandled?.(); }, [optionsRequest, onOptionsRequestHandled]);
  // 상담형 카드를 누를 때마다 안내까지 화면을 내린다 — 같은 카드를 다시 눌러도 (2026-12-03)
  const noticeRef = useRef<HTMLElement>(null);
  const [consultationTick, setConsultationTick] = useState(0);
  useEffect(() => {
    if (!consultationTick) return;
    const id = window.setTimeout(() => smoothScrollIntoView(noticeRef.current, { block: 'nearest', offset: 24 }), 60);
    return () => window.clearTimeout(id);
  }, [consultationTick]);
  const optionsOpen = optionsKey !== null && input.items.some((item) => item.key === optionsKey);
  useEffect(() => {
    onOptionsOpenChange?.(optionsOpen);
    return () => onOptionsOpenChange?.(false);
  }, [optionsOpen, onOptionsOpenChange]);
  const openOptions = (key: ServiceKey | null) => {
    if (!key) return;
    setConsultationKey(null);
    onActiveKeyChange(key);
    setOptionsKey(key);
    setHasOpenedOptions(true);
  };
  const automaticInput = { ...input, items: input.items.filter((item) => !isConsultationService(item.key)) };
  const selected = SERVICE_ORDER.filter((key) => automaticInput.items.some((item) => item.key === key));
  const visibleKey = activeKey && selected.includes(activeKey) ? activeKey : selected[0] ?? null;


  return <>
    {/* 두 열(미리보기 | 체험 카드)은 본문 폭이 768px 이상일 때만 — 오른쪽 「지금까지 고른 견적」 칸이
        함께 있어 창이 넓어도 본문은 좁을 수 있다. 좁으면 미리보기 아래에 카드를 둔다. */}
    <div className="@container">
    <div className="grid min-w-0 items-start gap-7 @3xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @3xl:items-stretch @3xl:gap-8" data-testid="quote-preview-experience-editor">
      <div tabIndex={-1} aria-label={ko ? '고른 체험 미리보기' : 'Selected experience preview'} data-preview-column
        className="min-w-0 scroll-mt-28 space-y-4 rounded-[28px] outline-none">
        <EventPreview input={automaticInput} lang={lang} activeKey={visibleKey} compact />

      </div>

      {/* 왼쪽 「우리 행사의 모습」과 같은 틀: 머리 → 그림(체험 카드) → 설명(예상 합계).
          두 카드는 위아래 끝이 맞도록 격자 행 높이만큼 늘어난다. */}
      <div className="min-w-0">
        <section aria-labelledby="preview-service-choice-title" className="@container/cards flex h-full flex-col overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_12px_50px_-30px_rgba(15,23,42,0.18)]">
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5">
            <h2 id="preview-service-choice-title" className="flex items-center gap-2.5 text-sm font-semibold text-slate-800"><span aria-hidden="true" className="size-2 rounded-full bg-teal-500 ring-4 ring-teal-50" />{ko ? '어떤 체험을 함께할까요?' : 'What would you like to include?'}</h2>
          </div>
          {/* 데스크톱은 3단계 높이를 1·2단계와 맞추려고 카드를 낮게 — 칸이 넓으면 3열 2줄로 둔다. */}
          <div data-options-card-grid className="grid flex-1 auto-rows-fr grid-cols-2 gap-2.5 px-4 pb-4 sm:px-5 @[22rem]/cards:grid-cols-3">
            {SERVICE_ORDER.map((key) => {
              const consultation = isConsultationService(key);
              const included = selected.includes(key);
              // 카드 그림은 왼쪽 3D 배치와 같은 장면에서 서비스마다 찍은 것 (public/images/quote/service-3d) — 카드도 같은 어두운 슬레이트 면
              return <div key={key} className={cn('group relative min-w-0 rounded-2xl transition-shadow motion-reduce:transition-none', (included || consultationKey === key) && 'ring-2 ring-accent ring-offset-2 ring-offset-ink')}>
                <button type="button" id={`preview-trigger-${key}`} data-testid={`quote-${included ? 'edit' : 'add'}-${key}`}
                  aria-label={consultation ? (ko ? `${SERVICE_TEXT[key].name.ko} 별도 문의 안내` : `${SERVICE_TEXT[key].name.en} inquiry information`) : ko ? `${SERVICE_TEXT[key].name.ko} ${included ? '옵션 보기' : c.add}` : included ? `${SERVICE_TEXT[key].name.en} options` : `Add ${SERVICE_TEXT[key].name.en}`}
                  aria-pressed={consultation ? undefined : included} aria-haspopup={consultation ? undefined : 'dialog'} aria-expanded={consultation ? consultationKey === key : optionsOpen && optionsKey === key} aria-controls={consultation ? consultationKey === key ? 'quote-consultation-info' : undefined : optionsOpen && optionsKey === key ? 'preview-options-popover' : undefined}
                  onClick={() => { if (consultation) { closeOptions(); setConsultationKey(key); setConsultationTick((n) => n + 1); return; } if (optionsOpen && optionsKey === key) { closeOptions(); return; } if (!included) onToggleItem(key); openOptions(key); }}
                  className={cn('relative flex h-full w-full flex-col justify-end overflow-hidden rounded-2xl border bg-[#2c313b] text-left text-paper transition-colors motion-reduce:transition-none', included ? 'border-accent' : 'border-paper/10 hover:border-paper/40', focus)}>
                  <span className="relative block min-h-[112px] w-full flex-1 overflow-hidden sm:min-h-[128px] lg:min-h-[76px] @[22rem]/cards:lg:min-h-[88px]"><Image src={`/images/quote/service-3d/${key}-v2.webp`} alt="" fill sizes="(min-width: 1024px) 260px, 45vw" className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]" /></span>
                  <span data-options-anchor className="relative flex w-full flex-wrap items-center justify-between gap-x-1 gap-y-0.5 border-t border-paper/10 bg-[#1f232b] px-3 py-2.5 text-[12px] font-semibold leading-snug text-balance [word-break:keep-all]">{SERVICE_TEXT[key].name[lang]}{consultation ? <span className="shrink-0 text-[10px] font-medium text-accent">{ko ? '별도 문의' : 'Inquire'}</span> : <SlidersHorizontal size={12} className="shrink-0 text-accent" aria-hidden="true" />}</span>
                  {/* 카드 위쪽 표식은 모두 같은 줄(top-2 · 높이 8)에 둔다 — 왼쪽 「담았어요」, 오른쪽 + / 휴지통 */}
                  {!included && <span className="absolute top-2 right-2 flex size-8 items-center justify-center rounded-full border border-white bg-white/85 text-teal-700" aria-hidden="true">{consultation ? <MessageCircle size={15} /> : <Plus size={15} />}</span>}
                  {included && <span className="absolute top-2 left-2 flex h-8 items-center" aria-hidden="true"><span className="inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-1 text-[9px] font-bold text-white"><Check size={10} /><span className="@max-[26rem]/cards:lg:hidden">{ko ? '담았어요' : 'Added'}</span></span></span>}
                </button>
                {/* 터치 화면: 휴지통은 44px 영역으로 누르고(보이는 크기는 그대로), 그 둘레는 눌러도 카드가 열리지 않는 빈 띠로 둔다 */}
                {included && <span aria-hidden="true" data-testid={`quote-remove-guard-${key}`} className="absolute top-0 right-0 hidden size-14 rounded-tr-2xl touch:block" />}
                {included && <button type="button" data-testid={`quote-remove-${key}`} onClick={() => onToggleItem(key)}
                  aria-label={ko ? `${SERVICE_TEXT[key].name.ko} ${c.remove}` : `Remove ${SERVICE_TEXT[key].name.en}`}
                  className={cn('group/remove absolute top-2 right-2 inline-flex size-8 items-center justify-center rounded-full text-slate-500 hover:text-slate-900 touch:top-0.5 touch:right-0.5 touch:size-11', focus)}>
                  <span className="flex size-8 items-center justify-center rounded-full border border-white bg-white/90 transition-colors group-hover/remove:bg-white motion-reduce:transition-none"><Trash2 size={13} aria-hidden="true" /></span>
                </button>}
              </div>;
            })}
          </div>

        </section>

        {hasOpenedOptions && <QuoteOptionsPopover open={optionsOpen} service={optionsKey} lang={lang} total={quote.total} supply={quote.supply}
          onClose={closeOptions} onRemove={() => { if (optionsKey) { onToggleItem(optionsKey); closeOptions(); } }}>
          {automaticInput.items.map((item) => <div key={item.key} id={`preview-options-${item.key}`} data-testid={`quote-options-${item.key}`} hidden={optionsKey !== item.key} inert={optionsKey !== item.key} className={optionsKey === item.key ? 'flex min-h-0 flex-1 flex-col' : 'hidden'}>
            <QuoteOptions item={item} schedule={input} lang={lang} c={c} kioskExperiences={kioskExperiences} setOptions={onOptionsChange} renderExperienceIllustration={renderExperienceIllustration} enablePhotoBoothTemplates enableKioskAssignments allowKioskSubscription={false} paged flowActive={optionsOpen && optionsKey === item.key}
              />
          </div>)}
        </QuoteOptionsPopover>}

      </div>

      {/* 상담형 안내는 두 열 아래 한 줄을 다 쓴다 — 오른쪽 열 안에 두면 열 높이(미리보기에 맞춘)를 넘쳐 아래 단계 버튼과 겹쳤다 (2026-12-03) */}
      {consultationKey && <div id="quote-consultation-info" className="min-w-0 @3xl:col-span-2"><ConsultationNotice ref={noticeRef} service={consultationKey} lang={lang} onRequest={onRequestConsultation ? () => onRequestConsultation(consultationKey) : undefined} sent={consultationSent === consultationKey} /></div>}
    </div>
    </div>
  </>;
}
