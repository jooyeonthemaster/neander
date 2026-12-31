'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { getCatalogExperience, getExperienceBySlug } from '@/data/experiences';
import { DEVICE_GROUPS, PROGRAM_GROUPS, PROGRAM_TOTAL, type DeviceGroupId, type ProgramGroupId } from '@/data/product-lines';
import { smoothScrollIntoView } from '@/lib/smooth-scroll';
import { Reveal } from '@/components/fx';
import { Title } from '@/components/site/Title';
import { SectionLabel } from '@/components/site/ui';
import { cn } from '@/lib/utils';
import { ProgramCard } from './ProgramCard';

/* ─────────────────────────────────────────────────────────
   전체 체험 프로그램 — 전체 / AI 포토부스 / AI 키오스크 세 가지로만 나눈다 (2026-12-30 사용자: 분류가 복잡하다).
   두 기기 어디에도 들지 않는 것(조향 · 스탬프 투어)은 버튼 없이 「전체」 맨 아래에만 둔다.
   주소의 ?device= 값과 맞물려 있어 다른 페이지에서 걸러진 채로 들어올 수 있다.
   아무것도 고르지 않았을 때는 묶음마다 앞의 PREVIEW_COUNT 개만 보이고, 「모두 보기」로 그 기기만 펼친다.
   영어 이름은 한국어판 카드의 작은 라벨로 쓰려고 서버에서 받아 온다.
   ───────────────────────────────────────────────────────── */

const PREVIEW_COUNT = 8;

const GROUP_TEXT: Record<ProgramGroupId, { ko: string; en: string; href?: string }> = {
  booth: { ko: 'AI 포토부스', en: 'AI Photo Booth', href: '/services/ai-photo-booth' },
  kiosk: { ko: 'AI 키오스크', en: 'AI Kiosk', href: '/services/ai-kiosk' },
  special: { ko: '그 밖의 체험', en: 'More experiences' },
};

const readDevice = () => DEVICE_GROUPS.find((g) => g.id === new URLSearchParams(window.location.search).get('device'))?.id;

const subscribeToHydration = () => () => {};
const clientHydrationSnapshot = () => true;
const serverHydrationSnapshot = () => false;

export function ProgramExplorer({ initialDevice, namesEn, no }: { initialDevice?: DeviceGroupId; namesEn: Record<string, string>; no?: string }) {
  const t = useTranslations('services');
  const locale = useLocale();
  const ko = locale !== 'en';
  const lang = ko ? 'ko' : 'en';
  // 클라이언트 핸들러가 준비되기 전의 클릭은 받지 않는다
  const hydrated = useSyncExternalStore(subscribeToHydration, clientHydrationSnapshot, serverHydrationSnapshot);
  const [device, setDevice] = useState<DeviceGroupId | undefined>(initialDevice);
  const sectionRef = useRef<HTMLElement>(null);
  const groups = device ? PROGRAM_GROUPS.filter((g) => g.id === device) : PROGRAM_GROUPS;

  const choose = useCallback((id?: DeviceGroupId) => {
    setDevice(id);
    const url = new URL(window.location.href);
    url.searchParams.delete('pillar'); // 예전 분류 주소
    if (id) url.searchParams.set('device', id);
    else url.searchParams.delete('device');
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
  }, []);

  useEffect(() => {
    const onPopState = () => setDevice(readDevice());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // ?device= 로 들어오면 이 구역으로 내려 준다
  useEffect(() => {
    if (!initialDevice || !sectionRef.current) return;
    const timer = setTimeout(() => smoothScrollIntoView(sectionRef.current, { block: 'start' }), 400);
    return () => clearTimeout(timer);
  }, [initialDevice]);

  const showAll = (id: DeviceGroupId) => {
    choose(id);
    smoothScrollIntoView(sectionRef.current, { block: 'start' });
  };

  const pill = (key: string, label: string, count: number, on: boolean, onClick: () => void) => (
    <button
      key={key}
      type="button"
      onClick={onClick}
      disabled={!hydrated}
      aria-pressed={on}
      className={cn(
        'flex shrink-0 items-baseline gap-2 whitespace-nowrap rounded-full border px-5 py-2.5 text-[0.95rem] font-semibold transition-colors duration-300',
        on ? 'border-paper bg-paper text-ink' : 'border-paper/20 text-paper/70 hover:border-paper/60 hover:text-paper',
      )}
    >
      {label}
      <span aria-hidden="true" className={cn('font-display text-[0.7rem] font-bold', on ? 'text-ink/60' : 'text-accent')}>{count}</span>
    </button>
  );

  return (
    <section ref={sectionRef} id="experiences" className="scroll-mt-20 border-t border-paper/10 bg-ink" aria-labelledby="program-explorer-heading">
      <div className="wrap section-y">
        <Reveal><SectionLabel no={no}>ALL PROGRAMS</SectionLabel></Reveal>
        <Title id="program-explorer-heading" en={['READY-MADE', 'EXPERIENCES.']} ko={ko ? `${t('industryTitle')} ${PROGRAM_TOTAL}종` : undefined} className="mt-6" />

        <Reveal delay={100} className="-mx-[clamp(1.25rem,6vw,6.75rem)] mt-10 flex gap-2 overflow-x-auto px-[clamp(1.25rem,6vw,6.75rem)] pb-1 scrollbar-none lg:mt-12">
          {pill('all', t('allPillars'), PROGRAM_TOTAL, !device, () => choose())}
          {DEVICE_GROUPS.map((g) => pill(g.id, GROUP_TEXT[g.id][lang], g.slugs.length, device === g.id, () => choose(g.id)))}
        </Reveal>

        <div className="mt-12 min-h-[20rem] lg:mt-14" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={device ?? 'all'}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-16 lg:space-y-24"
            >
              {groups.map((g) => {
                const text = GROUP_TEXT[g.id];
                const shown = !device ? g.slugs.slice(0, PREVIEW_COUNT) : g.slugs;
                return (
                  <div key={g.id} data-program-group={g.id}>
                    <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-paper/20 pt-5">
                      <h3 className="t-kr-title text-[1.5rem] text-paper lg:text-[1.8rem]">
                        {text[lang]} <span className="ml-1 text-accent">{g.slugs.length}{ko ? '종' : ''}</span>
                      </h3>
                      {text.href && (
                        <Link href={text.href} className="text-sm font-semibold text-paper/60 transition-colors hover:text-paper">
                          {ko ? `${text.ko} 안내` : `About the ${text.en}`} →
                        </Link>
                      )}
                    </div>
                    <ul className="grid grid-cols-1 gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {shown.map((slug) => {
                        const exp = getCatalogExperience(slug);
                        if (!exp) return null;
                        return (
                          <li key={slug}>
                            <ProgramCard
                              slug={slug}
                              name={t(exp.nameKey)}
                              nameEn={namesEn[slug]}
                              oneLiner={t(exp.oneLinerKey)}
                              device={g.id === 'special' ? undefined : g.id}
                              linked={!!getExperienceBySlug(slug)}
                              headingAs="h4"
                            />
                          </li>
                        );
                      })}
                    </ul>
                    {shown.length < g.slugs.length && (
                      <button
                        type="button"
                        onClick={() => g.id !== 'special' && showAll(g.id)}
                        disabled={!hydrated}
                        className="mt-10 w-full rounded-full border border-paper/25 px-6 py-3.5 text-[0.95rem] font-semibold text-paper/80 transition-colors hover:border-paper hover:text-paper sm:w-auto"
                      >
                        {ko ? `${text.ko} ${g.slugs.length}종 모두 보기` : `See all ${g.slugs.length} ${text.en} programs`}
                      </button>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
        {/* 상품 상세의 목록(LineupGrid)과 같은 안내 — 영상판이 아직 없는 프로그램은 콘셉트 화면이다 */}
        <p className="mt-12 text-xs text-paper/40 [word-break:keep-all]">
          {ko
            ? 'AI 손금은 포토부스와 키오스크에서 모두 운영할 수 있어 전체 수에는 한 번만 셉니다 · 영상판을 만들고 있는 프로그램은 제작 예정 화면 예시입니다 · 화면 속 인물은 예시 인물입니다.'
            : 'AI palm reading runs on both devices and is counted once in the total · programs whose video version is in production show an example screen · the person shown is a sample.'}
        </p>
      </div>
    </section>
  );
}
