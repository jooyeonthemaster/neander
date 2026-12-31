'use client';

import { useId, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

/* 휴대폰에서만 접히는 묶음 — 「가격 한눈에」 아래 내용 (2026-12-30 모바일 단계 개편).
   내용은 서버에서 그대로 그려 두고(검색 · AI 로봇이 읽는다) 휴대폰 화면에서만 CSS 로 숨긴다. 데스크톱(lg 이상)은 늘 펼쳐져 있다. */
export function MobileFold({ title, sub, children, testId }: { title: string; sub?: string; children: ReactNode; testId?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div data-testid={testId} className="max-lg:border-b max-lg:border-paper/12">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}
        className="flex min-h-14 w-full items-center justify-between gap-3 text-left lg:hidden">
        <span className="min-w-0">
          <span className="block text-[15px] font-semibold text-paper">{title}</span>
          {sub && <span className="mt-0.5 block text-xs text-paper/50">{sub}</span>}
        </span>
        <Plus className={cn('size-4 shrink-0 text-paper/60 transition-transform motion-reduce:transition-none', open && 'rotate-45')} aria-hidden="true" />
      </button>
      <div id={id} className={cn(!open && 'max-lg:hidden', 'max-lg:pb-6')}>{children}</div>
    </div>
  );
}
