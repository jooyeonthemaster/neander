'use client';

import {
  Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useRef, useState,
  type CSSProperties, type ReactElement, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from 'next-intl';
import { Check as CheckIcon, Info, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { recordQuote } from '@/lib/analytics/quote-journey';

/**
 * 마우스를 올리거나 키보드로 들어오면 옵션 설명을 띄운다.
 * 옵션 묶음(MoreOptions)이 overflow-hidden 이라 잘리지 않도록 body 에 고정 위치로 그린다.
 */
export function HoverInfo({ info, className, children }: { info?: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const tipId = useId();

  useEffect(() => {
    if (!style) return;
    const hide = () => setStyle(null);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => { window.removeEventListener('scroll', hide, true); window.removeEventListener('resize', hide); };
  }, [style]);

  if (!info) return <div className={className}>{children}</div>;

  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    recordQuote('i', info);
    const width = Math.min(300, window.innerWidth - 24);
    const left = Math.min(Math.max(12, rect.left), window.innerWidth - width - 12);
    // 위쪽 공간이 넉넉하면 위에, 아니면 아래에
    setStyle(rect.top > 150
      ? { position: 'fixed', left, width, bottom: window.innerHeight - rect.top + 8 }
      : { position: 'fixed', left, width, top: rect.bottom + 8 });
  };

  return (
    <div ref={ref} className={className} aria-describedby={style ? tipId : undefined}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') show(); }}
      onPointerLeave={() => setStyle(null)}
      // 손가락으로 입력칸을 누르면 :focus-visible 도 켜져 설명이 칸 위를 덮는다 — 마우스를 쓰는 화면에서만 띄운다
      onFocus={(event) => { if (event.target.matches(':focus-visible') && window.matchMedia('(hover: hover)').matches) show(); }}
      onBlur={() => setStyle(null)}>
      {children}
      {style && createPortal(
        <div id={tipId} role="tooltip" style={style}
          className="pointer-events-none z-[90] rounded-xl bg-slate-900 px-3.5 py-3 text-xs leading-relaxed text-white shadow-xl shadow-slate-900/20 motion-safe:animate-[quote-info-in_150ms_ease-out]">
          {info}
        </div>,
        document.body,
      )}
    </div>
  );
}

/**
 * 옵션 가격 표시 — 견적의 모든 기본·추가 옵션이 같은 모양으로 가격을 보여준다.
 * 금액이 있으면 청록 글자(+89만원 · 대당 +30만원 · 500만원 · +100만원부터), 없으면 '기본 포함'. 둘 다 바탕 없이 글자만.
 * 금액은 모두 부가세 별도.
 */
export interface Price {
  /** 금액(원). 없으면 추가 비용이 없는 선택지 */
  amount?: number;
  /** 추가 요금이면 '+' 를 붙인다 (기본 true). 고르는 순간 정해지는 기본 금액은 false */
  add?: boolean;
  /** 금액 앞 단위 (대당 · 1롤당 · 월) */
  per?: string;
  /** 금액 뒤 (부터 · /일) */
  after?: string;
  /** 추가 비용이 없을 때 글자 (기본: 기본 포함) */
  free?: string;
}

/** 말풍선 안내 — 바로 위 입력칸을 가리키는 꼬리가 달린 짙은 상자 (흐름 안에 놓여 아래 내용을 밀어낸다). 2026-11-27 */
export function Bubble({ testId, title, children, className }: { testId?: string; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div data-testid={testId} role="status" aria-live="polite"
      className={cn('relative mt-1 w-fit max-w-full rounded-lg bg-slate-900 px-3 py-2 text-white shadow-lg [word-break:keep-all]', className)}>
      <span aria-hidden="true" className="absolute -top-1.5 left-5 size-3 rotate-45 bg-slate-900" />
      <p className="relative text-[13px] font-semibold leading-snug">{title}</p>
      {children && <p className="relative mt-0.5 text-[11.5px] leading-snug text-slate-300">{children}</p>}
    </div>
  );
}

export function formatPriceAmount(amount: number, lang: string): string {
  if (lang === 'en') return `KRW ${amount.toLocaleString('en-US')}`;
  return amount >= 10_000 ? `${(amount / 10_000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}만원` : `${amount.toLocaleString('ko-KR')}원`;
}

export function PriceTag({ price, className }: { price: Price; className?: string }) {
  const lang = useLocale() === 'en' ? 'en' : 'ko';
  const free = !price.amount;
  return (
    // 금액 안내는 어디서나 바탕 없는 청록 글자다 — 검은 알약은 입력칸보다 눈에 띄어
    // 화면이 금액표처럼 보였다. 여백도 없애 제목·이름 글자와 가장자리가 맞는다.
    <span data-price-tag={free ? 'included' : 'paid'}
      className={cn('inline-flex max-w-full shrink-0 flex-wrap items-baseline justify-center gap-x-1 gap-y-0.5 text-[11px] leading-snug tabular-nums text-teal-700 [&>span]:whitespace-nowrap',
        free && 'font-semibold', className)}>
      {free ? <span>{price.free ?? (lang === 'ko' ? '기본 포함' : 'Included')}</span> : <>
        {price.per && <span className="font-medium text-teal-700/70">{price.per}</span>}
        <span className="font-bold">{price.add === false ? '' : '+'}{formatPriceAmount(price.amount!, lang)}</span>
        {price.after && <span className="font-medium text-teal-700/70">{price.after}</span>}
      </>}
    </span>
  );
}

/**
 * 누르면 설명이 뜨는 (i) 버튼 — 휴대폰 견적의 작은 설명 글은 화면에 늘어놓지 않고 여기에 넣는다 (2026-12-31 사용자: 작은 글이 많아 읽기 싫어진다).
 * 바깥을 누르거나 화면을 굴리거나 Esc 를 누르면 닫힌다. 창(MobileSheet, z 111) 안에서도 쓰므로 그보다 위에 그린다.
 */
export function InfoButton({ info, label, className, tabIndex, testId }: { info: ReactNode; label: string; className?: string; tabIndex?: number; testId?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties | null>(null);
  const tipId = useId();
  const lang = useLocale() === 'en' ? 'en' : 'ko';

  useEffect(() => {
    if (!style) return;
    const hide = () => setStyle(null);
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !tipRef.current?.contains(target)) hide();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); hide(); } };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, [style]);

  const toggle = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (style || !rect) { setStyle(null); return; }
    recordQuote('i', typeof info === 'string' ? info : label);
    const width = Math.min(280, window.innerWidth - 24);
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 12);
    setStyle(rect.bottom < window.innerHeight * 0.6
      ? { position: 'fixed', left, width, top: rect.bottom - 4 }
      : { position: 'fixed', left, width, bottom: window.innerHeight - rect.top - 4 });
  };

  return (
    <>
      <button ref={ref} type="button" tabIndex={tabIndex} data-testid={testId} aria-expanded={!!style} aria-controls={style ? tipId : undefined}
        aria-label={lang === 'ko' ? `${label} 설명 보기` : `About ${label}`}
        onClick={(event) => { event.preventDefault(); event.stopPropagation(); toggle(); }}
        className={cn('flex size-11 shrink-0 items-center justify-center rounded-full text-slate-500 focus-visible:outline-2 focus-visible:outline-teal-600', className)}>
        <Info size={16} aria-hidden="true" />
      </button>
      {style && createPortal(
        <div ref={tipRef} id={tipId} role="status" data-testid="quote-info-pop" style={style}
          className="z-[120] rounded-xl bg-slate-900 px-3.5 py-3 text-[13px] leading-relaxed text-white shadow-xl shadow-slate-900/20 [word-break:keep-all] motion-safe:animate-[quote-info-in_150ms_ease-out]">
          {info}
        </div>,
        document.body,
      )}
    </>
  );
}

/** 설명이 있는 옵션임을 알리는 작은 표시. 마우스 화면은 칸에 올리면 설명이 뜨고(HoverInfo), 터치 화면은 이 표시를 눌러 본다 */
const InfoMark = ({ info, label }: { info: string; label: string }) => <>
  <Info size={13} aria-hidden="true" className="shrink-0 text-slate-400 [@media(hover:none)]:hidden" />
  <InfoButton info={info} label={label} className="-m-3.5 hidden [@media(hover:none)]:flex" />
</>;

const FieldContext = createContext<{ label: string; labelId: string; hintId?: string } | null>(null);

export function Field({ label, hint, info, tip, price, children }: { label: string; hint?: ReactNode; info?: string;
  /** 이름 옆 (i) 를 눌러야 보이는 설명 — 휴대폰 단계 전용 */
  tip?: string; price?: Price; children: ReactNode }) {
  const id = useId();
  const labelId = `${id}-label`;
  // 칸 아래 작은 설명은 보여 주지 않는다 (2026-11-21 사용자) — hint 는 받아도 그리지 않는다
  void hint;
  const hintId = undefined;
  const controls = Children.toArray(children);
  const firstControl = controls.find((child) => isValidElement<{ id?: string }>(child) && child.props.id);
  const controlId = isValidElement<{ id?: string }>(firstControl) ? firstControl.props.id : undefined;

  return (
    <FieldContext.Provider value={{ label, labelId, hintId }}>
      <HoverInfo info={info} className="flex min-w-0 flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <label htmlFor={controlId} className="flex items-center gap-1.5 text-sm font-semibold leading-relaxed text-slate-700"><span id={labelId}>{label}</span>{info && <InfoMark info={info} label={label} />}{tip && <InfoButton info={tip} label={label} className="-m-3.5" />}</label>
          {price && <PriceTag price={price} />}
        </div>
        {Children.map(children, (child) => {
          if (isValidElement<{ id?: string }>(child) && (child.props.id || ['input', 'select', 'textarea'].includes(String(child.type)))) {
            return cloneElement(child as ReactElement<{ 'aria-labelledby'?: string; 'aria-describedby'?: string }>, {
              'aria-labelledby': labelId,
              'aria-describedby': hintId,
            });
          }
          return child;
        })}
      </HoverInfo>
    </FieldContext.Provider>
  );
}

/** 휴대폰 견적 단계용 한 줄 칸 — 왼쪽 이름 · 금액, 오른쪽 조절 칸 (2026-12-30 모바일 단계 개편).
    Field 와 같은 이름표 연결(aria-labelledby · − / + 버튼 이름)을 쓴다. */
export function InlineField({ label, tip, price, children, controlClassName }: { label: string; tip?: string; price?: Price; children: ReactNode; controlClassName?: string }) {
  const id = useId();
  const labelId = `${id}-label`;
  const controls = Children.toArray(children);
  const firstControl = controls.find((child) => isValidElement<{ id?: string }>(child) && child.props.id);
  const controlId = isValidElement<{ id?: string }>(firstControl) ? firstControl.props.id : undefined;
  return (
    <FieldContext.Provider value={{ label, labelId }}>
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <label htmlFor={controlId} className="flex items-center gap-1.5 text-[15px] font-semibold leading-snug text-slate-800 [word-break:keep-all]"><span id={labelId}>{label}</span>{tip && <InfoButton info={tip} label={label} className="-m-3.5" />}</label>
          {price && <PriceTag price={price} className="mt-0.5 shrink justify-start text-left [word-break:keep-all] [&>span]:whitespace-normal" />}
        </div>
        <div className={cn('w-[9.5rem] shrink-0', controlClassName)}>{children}</div>
      </div>
    </FieldContext.Provider>
  );
}

/** Direct number entry with the phone's numeric keypad. */
export function NumberInput({ id, value, min, max, onChange, suffix }: {
  id: string; value: number; min: number; max: number; onChange: (value: number) => void; suffix?: string;
}) {
  const field = useContext(FieldContext);
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (text: string) => {
    const number = Number(text);
    onChange(Math.min(max, Math.max(min, Number.isFinite(number) ? Math.round(number) : min)));
  };
  return (
    <div className="flex h-[52px] items-center rounded-2xl border border-slate-200 bg-white px-4 transition-shadow focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/10">
      <input id={id} type="number" inputMode="numeric" min={min} max={max} step={1} value={draft ?? value}
        aria-labelledby={field?.labelId} aria-describedby={field?.hintId}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          if (/^\d+$/.test(next) && Number(next) >= min && Number(next) <= max) commit(next);
        }}
        onBlur={() => { if (draft !== null) commit(draft || String(min)); setDraft(null); }}
        onKeyDown={(event) => {
          if (['e', 'E', '+', '-', '.'].includes(event.key)) event.preventDefault();
          if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); }
        }}
        className="h-full w-full min-w-0 bg-transparent text-base tabular-nums text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
      {suffix && <span className="shrink-0 pl-2 text-sm text-slate-500">{suffix}</span>}
    </div>
  );
}

export function Stepper({ id, value, min, max, step = 1, onChange, suffix, onEmpty }: {
  id: string; value: number; min: number; max?: number; step?: number; onChange: (value: number) => void; suffix?: string;
  /** 칸을 비운 채 나가면 최소값으로 채우지 않고 이것을 부른다 — 꼭 고객이 적어야 하는 숫자(향수 인원) */
  onEmpty?: () => void;
}) {
  const field = useContext(FieldContext);
  const [draft, setDraft] = useState<string | null>(null);
  const upperBound = max ?? Number.MAX_SAFE_INTEGER;
  const set = (next: number) => onChange(Math.min(upperBound, Math.max(min, Math.round(Number.isFinite(next) ? next : min))));

  return (
    <div className="flex h-[52px] w-full items-center rounded-2xl border border-slate-200 bg-white p-1 transition-shadow focus-within:border-teal-500 focus-within:ring-4 focus-within:ring-teal-500/10">
      <button type="button" aria-label={`${field?.label ?? id} −`} onClick={() => { setDraft(null); set(value - step); }} disabled={value <= min}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-25 motion-reduce:transition-none">
        <Minus size={16} aria-hidden="true" />
      </button>
      <input id={id} type="number" inputMode="numeric" value={draft ?? value} min={min} max={max} step={1}
        aria-labelledby={field?.labelId} aria-describedby={field?.hintId}
        onFocus={() => setDraft(String(value))}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          const number = Number(next);
          if (next !== '' && Number.isFinite(number) && number >= min && number <= upperBound) set(number);
        }}
        onBlur={() => { if (draft === '' && onEmpty) onEmpty(); else if (draft !== null) set(Number(draft || min)); setDraft(null); }}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }}
        className="h-full w-full min-w-0 bg-transparent text-center text-base font-bold tabular-nums text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
      {suffix && <span className="shrink-0 pr-2 text-sm text-slate-500">{suffix}</span>}
      <button type="button" aria-label={`${field?.label ?? id} +`} onClick={() => { setDraft(null); set(value + step); }} disabled={value >= upperBound}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600 disabled:opacity-25 motion-reduce:transition-none">
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, name, compact = false, columns }: {
  value: T; options: { value: T; label: string; info?: string; price?: Price }[]; onChange: (value: T) => void; name: string; compact?: boolean;
  /** 한 줄에 놓을 개수. 비우면 compact 는 전부 한 줄, 아니면 폭에 맞춰 줄을 바꾼다 */
  columns?: number;
}) {
  const cols = columns ?? (compact ? options.length : undefined);
  const id = useId();
  const field = useContext(FieldContext);

  return (
    <div role="radiogroup" aria-label={name} aria-describedby={field?.hintId} className={cols ? cn('grid', compact ? 'gap-1.5' : 'gap-2') : 'flex flex-wrap gap-2'} style={cols ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {options.map((option) => (
        <HoverInfo key={option.value} info={option.info} className={cols ? 'flex min-w-0' : 'flex min-w-[110px] flex-1'}>
        <label className="relative w-full cursor-pointer">
          <input type="radio" name={id} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" />
          <span className={cn('flex h-full flex-col items-center justify-center gap-1.5 border text-center font-medium leading-snug text-balance transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-600 motion-reduce:transition-none', compact ? 'min-h-[60px] whitespace-pre-line rounded-xl px-2 py-2 text-[11px]' : 'min-h-[52px] whitespace-pre-line rounded-2xl px-3.5 py-3 text-sm max-lg:text-xs',
            value === option.value ? 'border-teal-500 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50')}>
            {/* 라벨의 \n 은 줄바꿈으로 그린다 */}
            <span className="whitespace-pre-line">{option.label}</span>
            {option.price && <PriceTag price={option.price} />}
          </span>
        </label>
        </HoverInfo>
      ))}
    </div>
  );
}

export function Check({ id, checked, onChange, label, info, price }: {
  id: string; checked: boolean; onChange: (value: boolean) => void; label: string; info?: string; price?: Price;
}) {
  return (
    <HoverInfo info={info}>
    <label htmlFor={id} className={cn('relative flex min-h-[52px] cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-sm leading-relaxed transition-colors motion-reduce:transition-none',
      checked ? 'border-teal-200 bg-teal-50/70 text-teal-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50')}>
      <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" />
      <span aria-hidden="true" className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal-600',
        checked ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white text-transparent')}>
        <CheckIcon size={13} strokeWidth={3} />
      </span>
      {/* 금액은 입력칸 제목 줄(Field)처럼 줄 오른쪽 끝에 둔다. 좁으면 이름 아래로
          내려간다 (이름이 한 단어씩 꺾이지 않게) */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <span>{label}</span>
        {price && <PriceTag price={price} />}
      </span>
      {info && <span className="relative z-20 flex"><InfoMark info={info} label={label} /></span>}
    </label>
    </HoverInfo>
  );
}

export const inputClass = 'h-[52px] w-full min-w-0 rounded-2xl border border-slate-200 bg-white px-4 text-base text-slate-900 outline-none transition-shadow placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10 motion-reduce:transition-none sm:text-sm';
