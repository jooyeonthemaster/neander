'use client';

import { useLocale } from 'next-intl';
import { trackEvent } from '@/lib/analytics/tracker';
import { cn } from '@/lib/utils';

/** 행사 웹 데모(가상 축제) — 별도 Vercel 프로젝트를 /event-demo 로 보여 준다 (next.config.ts) */
export const EVENT_DEMO_PATH = '/event-demo';

/** 「데모 보기」 버튼. 데모는 Next 라우트가 아니라 일반 링크로 새 탭에 연다. 누른 자리는 click_cta 에 남긴다 */
export function EventDemoLink({ area, fill = false, className, children }: { area: string; fill?: boolean; className?: string; children?: string }) {
  const ko = useLocale() !== 'en';
  return (
    <a
      href={ko ? EVENT_DEMO_PATH : `${EVENT_DEMO_PATH}?lang=en`}
      target="_blank"
      rel="noopener"
      onClick={() => trackEvent('click_cta', `${area}:event_demo`)}
      className={cn(
        'group/btn relative isolate inline-flex min-h-[3.25rem] items-center justify-center gap-3 overflow-hidden border px-7 text-[0.95rem] font-semibold leading-none transition-colors duration-500',
        'before:absolute before:inset-0 before:-z-10 before:origin-bottom before:scale-y-0 before:transition-transform before:duration-500 hover:before:scale-y-100 focus-visible:outline-2 focus-visible:outline-offset-4',
        fill ? 'border-paper bg-paper text-ink before:bg-accent hover:border-accent' : 'border-paper/70 text-paper before:bg-paper hover:border-paper hover:text-ink',
        className,
      )}
    >
      <span>{children ?? (ko ? '행사 데모 보기' : 'Try the event demo')}</span>
      <span aria-hidden="true" className="font-display transition-transform duration-500 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5">↗</span>
      <span className="sr-only">{ko ? '(새 탭)' : '(new tab)'}</span>
    </a>
  );
}
