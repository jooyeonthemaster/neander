'use client';

import { forwardRef } from 'react';
import { Link } from '@/i18n/navigation';
import { SERVICE_TEXT, type Lang, type ServiceKey } from '@/lib/quote/catalog';

/* 커스텀 AI 콘텐츠 · 미디어아트 · 공간 연출 — 온라인 금액이 없어 견적에 담지 않고 이 안내를 띄운다.
   2026-12-03: 노트북(1366×768)에서 카드 아래 안내가 화면 밖에 떠 「눌러도 반응 없음」이 됐다
   (12-02 방문 2명이 2번 · 8번 누름). 이제 안내가 뜨면 화면을 안내까지 내리고,
   「이 조건으로 상담 요청」은 문의 페이지로 떠나지 않고 지금 적은 행사 조건과 함께 상담 요청 팝업으로 보낸다. */
export const ConsultationNotice = forwardRef<HTMLElement, { service: ServiceKey; lang: Lang; onRequest?: () => void; sent?: boolean }>(
  function ConsultationNotice({ service, lang, onRequest, sent }, ref) {
    const ko = lang === 'ko';
    return <section ref={ref} role="status" data-testid="quote-consultation-notice" data-service={service}
      className="scroll-mt-28 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-slate-900">{SERVICE_TEXT[service].name[lang]} · {ko ? '별도 문의 필요' : 'Separate inquiry required'}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-600 [word-break:keep-all]">{ko
        ? `행사 내용과 현장 조건을 확인한 뒤 별도로 안내해 드려요.${onRequest ? ' 지금 적은 행사 조건(일정 · 인원 · 지역)을 함께 보내면 더 빨리 안내할 수 있어요.' : ''}`
        : `We will review your event and venue and provide a separate quote.${onRequest ? ' Send it with the event details you entered for a faster reply.' : ''}`}</p>
      {sent && <p data-testid="quote-consultation-sent" className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-teal-800 ring-1 ring-teal-200">{ko ? '상담 요청을 보냈어요. 영업일 기준 1일 안에 이메일로 연락드릴게요.' : 'Request sent. We will email you within one business day.'}</p>}
      {!sent && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {onRequest && <button type="button" data-testid="quote-consultation-request" onClick={onRequest}
          className="inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600">
          {ko ? '이 조건으로 상담 요청' : 'Request with these details'}
        </button>}
        <Link href="/contact" className={onRequest
          ? 'inline-flex min-h-11 items-center text-sm font-semibold text-teal-800 underline decoration-teal-300 underline-offset-4 hover:decoration-teal-700'
          : 'inline-flex min-h-11 items-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-600'}>
          {onRequest ? (ko ? '문의 페이지로' : 'Contact page') : ko ? '문의하기' : 'Contact us'}
        </Link>
      </div>}
    </section>;
  },
);
