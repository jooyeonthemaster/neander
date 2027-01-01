'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { CONTACT, QUOTE_HREF, getServiceContactHref } from '@/lib/constants';
import { experiences } from '@/data/experiences';
import type { EventDemoPick } from '@/lib/event-demo';
import { Select } from '@/components/ui';
import { ContactForm } from './ContactForm';
import { ContactInfo } from './ContactInfo';

/* ─────────────────────────────────────────────────────────
   ContactTabs
   문의하기 페이지의 두 가지 문의 방법.
   - 간단 문의: 자유 형식 폼 (아이디어 상담·제휴·취재·채용 등)
   - 견적 계산: 온라인 견적 페이지(/quote)로 이동한다 (고른 체험을 함께 넘긴다)
   ───────────────────────────────────────────────────────── */

export type ContactTab = 'inquiry' | 'quote';

const TABS: ContactTab[] = ['inquiry', 'quote'];

export function ContactTabs({ initialTab, initialService, developmentInquiry = false, eventDemo }: {
  initialTab: ContactTab;
  initialService?: string;
  developmentInquiry?: boolean;
  /** 행사 데모에서 고른 행사 · 패키지. 체험 고르기와 온라인 견적은 체험 부스용이라 감춘다 */
  eventDemo?: EventDemoPick;
}) {
  const plain = developmentInquiry || !!eventDemo;
  const t = useTranslations('contact');
  const tService = useTranslations('services');
  const locale = useLocale();
  const router = useRouter();
  const [tab, setTab] = useState<ContactTab>(initialTab);
  const [serviceSlug, setServiceSlug] = useState(initialService ?? '');
  const tabRefs = useRef<Record<ContactTab, HTMLButtonElement | null>>({ inquiry: null, quote: null });

  // 이미 이 페이지에 있을 때 링크로 다른 탭 주소가 들어오면 따라간다 (예: 견적 탭에서 헤더 '문의하기')
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  useEffect(() => { setServiceSlug(initialService ?? ''); }, [initialService]);

  function select(next: ContactTab) {
    if (next === tab) return;
    if (next === 'quote') {
      router.push(serviceSlug ? getServiceContactHref(serviceSlug) : QUOTE_HREF);
      return;
    }
    setTab(next);
    router.replace(serviceSlug ? getServiceContactHref(serviceSlug, false) : '/contact', { scroll: false });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = TABS[(TABS.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length];
    select(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div>
      {!plain && (
        <>
          {/* 고르는 칸과 탭은 아래 문의 칸 · 연락처와 좌우 끝을 맞춘다 */}
          <div className="mb-6" data-service-context>
            <Select id="contact-service" label={locale === 'ko' ? '관심 있는 체험' : 'Experience of interest'} value={serviceSlug}
              options={[{ value: '', label: locale === 'ko' ? '아직 정하지 않았어요' : 'Not decided yet' }, ...experiences.map((experience) => ({ value: experience.slug, label: tService(experience.nameKey) }))]}
              onValueChange={(slug) => {
                setServiceSlug(slug);
                router.replace(slug ? getServiceContactHref(slug, tab === 'quote') : tab === 'quote' ? QUOTE_HREF : '/contact', { scroll: false });
              }} />
          </div>
          {/* Tab switcher */}
          <div
            role="tablist"
            aria-label={t('tabs.label')}
            className="mb-10 grid grid-cols-2 gap-3 sm:gap-4"
          >
            {TABS.map((id) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  ref={(el) => {
                    tabRefs.current[id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`contact-tab-${id}`}
                  aria-selected={active}
                  aria-controls={`contact-panel-${id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => select(id)}
                  onKeyDown={handleKeyDown}
                  className={cn(
                    'flex flex-col gap-1 rounded-2xl border-2 px-4 py-4 text-left transition-all duration-200 sm:px-6 sm:py-5',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 focus-visible:ring-offset-2',
                    active
                      ? 'border-teal-500 bg-teal-50 shadow-md shadow-teal-500/10'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  )}
                >
                  <span
                    className={cn(
                      'text-base font-bold sm:text-lg',
                      active ? 'text-teal-700' : 'text-slate-800'
                    )}
                  >
                    {t(`tabs.${id}`)}
                  </span>
                  <span className="text-xs leading-relaxed text-slate-500 sm:text-sm">
                    {t(`tabs.${id}Desc`)}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* 간단 문의 */}
      <div
        role={plain ? 'region' : 'tabpanel'}
        id="contact-panel-inquiry"
        aria-labelledby={plain ? 'direct-inquiry-title' : 'contact-tab-inquiry'}
        hidden={!plain && tab !== 'inquiry'}
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-5 lg:gap-16">
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h3 id={plain ? 'direct-inquiry-title' : undefined} className="mb-6 text-xl font-bold text-slate-900">
                {developmentInquiry ? t('form.subjectOptions.development') : eventDemo ? (locale === 'en' ? 'Ask about this event setup' : '데모에서 본 구성으로 문의하기') : t('subtitle')}
              </h3>
              {/* 2026-12-12: 휴대폰에서는 전화 · 이메일(ContactInfo)이 폼 아래로 밀려 있다 — 폼 위에 한 줄로 바로 연락을 둔다 (PC는 오른쪽에 그대로) */}
              <p className="-mt-3 mb-6 text-sm text-slate-500 lg:hidden" data-testid="contact-quick-reach">
                {locale === 'en' ? 'Or reach us directly: ' : '바로 연락: '}
                <a href={`tel:${CONTACT.mobileInternational}`} className="font-semibold text-slate-800 underline underline-offset-2">{locale === 'en' ? CONTACT.mobileInternational : CONTACT.mobile}</a>
                {' · '}
                <a href={`mailto:${CONTACT.email}`} className="font-semibold text-slate-800 underline underline-offset-2">{CONTACT.email}</a>
              </p>
              {eventDemo && (
                <p className="mb-6 rounded-xl bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800 [word-break:keep-all]" data-testid="contact-event-demo">
                  {eventDemo.label}
                </p>
              )}
              <ContactForm
                onRequestQuote={plain ? undefined : () => select('quote')}
                serviceSlug={plain ? undefined : serviceSlug}
                developmentInquiry={developmentInquiry}
                initialMessage={eventDemo?.message}
              />
            </div>
          </div>
          <div className="lg:col-span-2">
            <ContactInfo />
          </div>
        </div>
      </div>

    </div>
  );
}
