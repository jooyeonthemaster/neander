'use client';

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* 휴대폰 견적의 아래에서 올라오는 창 — 가격표 · 체험 「자세히」 · 현장 미리보기 · 다른 행사 고르기가 같이 쓴다 (2026-12-30).
   「지금까지 고른 견적」 장바구니 시트와 같은 높이(z 110 · 111)에 둔다: 머리글(z 100)보다 위라야 로고가 눌리지 않는다.
   열려 있는 동안 뒤 페이지는 굴러가지 않고, Esc · 어두운 막 · 닫기 버튼으로 닫는다.
   안쪽의 드롭다운이 Esc 를 먼저 처리했으면(preventDefault) 그것만 닫고 창은 둔다. */
const noop = () => () => {};

export function MobileSheet({ open, onClose, title, subtitle, children, footer, testId, closeLabel, className }: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  /** 창 아래에 붙는 버튼 줄 — 내용이 길어도 늘 보인다 */
  footer?: ReactNode;
  testId?: string;
  closeLabel: string;
  className?: string;
}) {
  const titleId = useId();
  const closeButton = useRef<HTMLButtonElement>(null);
  // 서버에서는 그리지 않는다 (document.body 에 붙이는 창)
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    closeButton.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented) onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      root.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  if (!mounted) return null;

  return createPortal(
    <>
      <div aria-hidden="true" onClick={onClose} data-lenis-prevent
        className={cn('fixed inset-0 z-[110] bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none', open ? 'opacity-100' : 'pointer-events-none opacity-0')} />
      <div role="dialog" aria-modal="true" data-quote-type="" aria-labelledby={titleId} data-testid={testId} data-open={open ? '' : undefined} inert={!open ? true : undefined} data-lenis-prevent
        className={cn('fixed inset-x-0 bottom-0 z-[111] flex max-h-[88svh] flex-col rounded-t-[24px] border-t border-slate-200 bg-white text-slate-900 shadow-2xl transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none',
          open ? 'visible translate-y-0' : 'invisible translate-y-full', className)}>
        <div className="shrink-0 px-5 pt-2.5">
          <span aria-hidden="true" className="mx-auto mb-3 block h-1.5 w-11 rounded-full bg-slate-200" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold leading-snug text-slate-900 [word-break:keep-all]">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-slate-500 [word-break:keep-all]">{subtitle}</p>}
            </div>
            <button ref={closeButton} type="button" onClick={onClose} aria-label={closeLabel} data-testid={testId ? `${testId}-close` : undefined}
              className="-mr-2 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 pt-3">{children}</div>
        {footer && <div className="shrink-0 border-t border-slate-100 px-5 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-3">{footer}</div>}
        {!footer && <div aria-hidden="true" className="h-[env(safe-area-inset-bottom,0px)] shrink-0" />}
      </div>
    </>,
    document.body,
  );
}
