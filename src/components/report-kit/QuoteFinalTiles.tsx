'use client';

import { useMemo, type ReactNode } from 'react';
import { FileText, MessageSquare } from 'lucide-react';
import { calculateQuote, type QuoteInput } from '@/lib/quote/engine';
import { cn } from '@/lib/utils';
import { EstimateFirstPage } from './EstimateFirstPage';
import { BADGE, PageThumb } from './FinalThumbs';

/* ─────────────────────────────────────────────────────────
   온라인 견적 마지막 단계 (2026-12-01 바꿈)
     왼쪽: 지금 고른 견적으로 그린 가견적서 첫 장 (적는 이름·회사가 바로 반영된다)
     오른쪽: 가견적서 받기 입력 칸 — 팝업 없이 본문에 (QuoteStudio 가 children 으로 넘긴다)
     오른쪽 입력 칸 아래: 가견적서 PDF 받기 · 담당자에게 상담 요청 (2026-12-12 — 상담 요청을 팝업 없이 바로)
     아래: 보고서 받기 · 요청사항 적어 상담 요청 — 누르면 팝업(RequestModal)
   왜: 2026-11-23 부터 썸네일 3개를 누르면 팝업이 열리게 했더니, 11-27~12-01 마지막 단계 도달 3번 · 받기 0건.
       유일하게 연 팝업은 2초 만에 닫혔다. 개편 전(입력 칸이 처음부터 보이던 때)은 2주에 9번 도달 · 4건 받음.
       (docs/behavior-baseline-2026-11-27.md 8절 · 로컬 문서)
   보고서는 한국어 양식이라 한국어 화면에서만 보인다.
   ───────────────────────────────────────────────────────── */

export type FinalForm = 'pdf' | 'report' | 'request';

export function QuoteFinalTiles({ input, lang, open, onOpen, recipient, children }: {
  input: QuoteInput;
  lang: 'ko' | 'en';
  open: FinalForm | null;
  onOpen: (form: FinalForm) => void;
  /** 입력 칸에 적은 수신자 — 가견적서 미리보기에 바로 반영 */
  recipient: { name: string; company?: string; email: string };
  /** 가견적서 받기 입력 칸 */
  children: ReactNode;
}) {
  const ko = lang === 'ko';
  const empty = input.items.length === 0;
  const quote = useMemo(() => calculateQuote(input, lang), [input, lang]);

  const secondary = [
    ...(ko ? [{ form: 'report' as const, icon: FileText, title: '보고서 받기', sub: '내부 결재용 · PDF · 한글 파일', testId: 'quote-final-report' }] : []),
    // 2026-12-12: 바로 보내는 상담 요청은 위 입력 칸 옆 버튼으로 옮겼다 — 이 타일은 요청사항 · 전화 상담을 원하는 사람용 팝업
    { form: 'request' as const, icon: MessageSquare, title: ko ? '요청사항 적어 상담 요청' : 'Request a quote with notes', sub: ko ? '행사 내용을 더 적거나 전화로 상담해요' : 'Add details about your event, or call us', testId: 'quote-final-request' },
  ];

  return (
    <div>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:gap-8">
        <div className="mx-auto w-40 sm:w-full" data-testid="quote-final-estimate">
          <PageThumb badge={BADGE.pdf} label={ko ? '가견적서' : 'Estimate'}>
            <EstimateFirstPage input={input} quote={quote} lang={lang} recipient={recipient} />
          </PageThumb>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
      <div className="mt-8 border-t border-slate-100 pt-6">
        <p className="mb-3 text-xs font-semibold text-slate-500">{ko ? '다른 방법' : 'Other options'}</p>
        <div className={cn('grid gap-3', secondary.length > 1 && 'sm:grid-cols-2')}>
          {secondary.map(({ form, icon: Icon, title, sub, testId }) => (
            <button key={form} type="button" data-testid={testId} onClick={() => onOpen(form)} disabled={empty}
              aria-haspopup="dialog" aria-expanded={open === form}
              className="flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 text-left ring-1 ring-slate-200 transition-colors hover:bg-slate-50 hover:ring-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:opacity-50">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Icon className="size-4" aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">{title}</span>
                <span className="block text-xs text-slate-500">{sub}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
