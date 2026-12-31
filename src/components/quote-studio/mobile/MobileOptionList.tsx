'use client';

import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Lang } from '@/lib/quote/catalog';
import { cn } from '@/lib/utils';
import type { QuoteOptionPage } from '../QuoteOptionPages';
import type { OptionTopicValue } from '../option-summary';
import { MobileSheet } from './MobileSheet';

/** 휴대폰 옵션 카드에서 어떤 주제 창이 열려 있는지 — 브라우저 뒤로 가기로 닫을 수 있게 QuoteStudio 가 들고 있다 */
export interface ListedOptions { topic: string | null; onTopic: (id: string | null) => void }

/* 휴대폰 옵션 카드의 안쪽 (2026-12-31 사용자: 토스처럼 무엇을 하면 되는지 바로 알게).
   꼭 정할 것(basic)만 바로 묻고, 나머지는 「이름 — 지금 값 ›」 한 줄로 둔다. 누르면 그 주제 하나만 아래에서 올라온다. */
export function MobileOptionList({ basic, topics, value, lang, active, listed }: {
  basic: ReactNode; topics: QuoteOptionPage[]; value: (id: string) => OptionTopicValue; lang: Lang; active: boolean; listed: ListedOptions;
}) {
  const ko = lang === 'ko';
  const close = () => listed.onTopic(null);
  // 「체험·맞춤」은 무엇을 고르는지 알기 어렵다 — 카드에서는 풀어 쓴다
  const label = (page: QuoteOptionPage) => (page.id === 'kiosk-1' ? (ko ? '어떤 체험으로 할까요?' : 'Which experience?') : page.label);
  return <>
    <div className="space-y-5 short:space-y-4">{basic}</div>
    {topics.length > 0 && <ul className="mt-4 border-t border-slate-200">
      {topics.map((page) => {
        const current = value(page.id);
        return <li key={page.id} className="border-b border-slate-200">
          <button type="button" data-testid={`option-row-${page.id}`} aria-haspopup="dialog" onClick={() => listed.onTopic(page.id)}
            className="m-ctl flex w-full items-center gap-3 text-left">
            <span className="shrink-0 text-sm text-slate-700">{label(page)}</span>
            <span key={current.text} className={cn('quote-rise min-w-0 flex-1 truncate text-right text-[13px]', current.tone === 'todo' ? 'font-semibold text-teal-700' : current.tone === 'warn' ? 'font-semibold text-amber-700' : 'text-slate-500')}>{current.text}</span>
            <ChevronRight className="-ml-1.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
          </button>
        </li>;
      })}
    </ul>}
    {topics.map((page) => <MobileSheet key={page.id} open={active && listed.topic === page.id} onClose={close} title={label(page)} testId={`option-sheet-${page.id}`} closeLabel={ko ? '닫기' : 'Close'}
      footer={<button type="button" data-testid={`option-done-${page.id}`} onClick={close} className="m-ctl w-full rounded-xl bg-teal-700 text-sm font-semibold text-white">{ko ? '확인' : 'Done'}</button>}>
      <div className={cn('quote-mobile-stage pb-2', !ko && '[&_[data-price-tag]>span]:whitespace-normal [&_[data-price-tag]]:text-center')}>{page.content}</div>
    </MobileSheet>)}
  </>;
}
