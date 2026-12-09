'use client';

import { useState } from 'react';
import { ROBOT_FLOWS } from '@/data/program-previews';
import { cn } from '@/lib/utils';
import { DeviceFlow } from './DeviceFlow';

/* ─────────────────────────────────────────────────────────
   사주 로봇 페이지 「체험 순서」 — 로봇판 3종(사주 · 관상 · 손금)을 탭으로 바꿔 본다 (2026-12-09 사용자).
   영상에는 로봇 목소리 · 배경음악이 들어 있어 「소리 켜기」를 두고, 켠 상태는 탭을 바꿔도 이어진다.
   ───────────────────────────────────────────────────────── */

export function RobotFlows({ lang }: { lang: 'ko' | 'en' }) {
  const ko = lang === 'ko';
  const [key, setKey] = useState<(typeof ROBOT_FLOWS)[number]['key']>('saju');
  const [soundOn, setSoundOn] = useState(false);
  const current = ROBOT_FLOWS.find((r) => r.key === key) ?? ROBOT_FLOWS[0];

  return (
    <div>
      <div role="tablist" aria-label={ko ? '로봇판 프로그램' : 'Robot programs'} className="flex flex-wrap gap-2.5">
        {ROBOT_FLOWS.map((r) => {
          const on = r.key === key;
          return (
            <button
              key={r.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setKey(r.key)}
              className={cn(
                'inline-flex min-h-11 items-baseline gap-2 rounded-full border px-5 py-2 transition-colors duration-300',
                on ? 'border-paper bg-paper text-ink' : 'border-paper/25 text-paper/75 hover:border-paper hover:text-paper',
              )}
            >
              <span className="font-display text-[1.05rem] font-extrabold tracking-[-0.01em]">{r.word}</span>
              <span className="text-[0.95rem] font-semibold">{ko ? r.ko : r.en}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel">
        <DeviceFlow key={current.key} flow={current.flow} lang={lang} frame="robot" sound={{ on: soundOn, toggle: () => setSoundOn((v) => !v) }} />
      </div>
    </div>
  );
}
