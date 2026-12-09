'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { screensOf, type LineProgram } from '@/data/product-lines';
import { BoothFrame, RobotFrame } from './DeviceFrame';

/* ─────────────────────────────────────────────────────────
   AI 포토부스 상세 첫머리 「기기 2종」 — 흰색 포토부스와 AI 사주 로봇을 나란히 (2026-12-08 사용자)
   두 기기의 화면 너비가 같아 보이게 로봇을 부스의 1.39배로 그린다
   (부스 화면 = 부스 너비의 86.6%, 로봇 화면 구멍 = 로봇 그림 너비의 62.4%).
   흰색 부스는 테마 첫 화면을 차례로 넘기고, 로봇은 로봇판 첫 화면(두 눈이 깜빡이며 둘러보는 얼굴)을 튼다 (2026-12-09).
   기기 아래 설명(카드)은 서버에서 만들어 넘긴다.
   ───────────────────────────────────────────────────────── */

const CYCLE_MS = 3800;
/** 로봇판(사주) 첫 화면 — 손님을 기다리며 두 눈이 둘러보는 11초 반복 */
const ROBOT_FACE = { src: '/images/services/saju-robot/robot-face.webp', video: '/videos/preview/saju-robot-face.mp4' };

export function BoothDuo({ programs, lang, boothCard, robotCard }: { programs: LineProgram[]; lang: 'ko' | 'en'; boothCard: ReactNode; robotCard: ReactNode }) {
  const ko = lang === 'ko';
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(0);

  const screen = (p: LineProgram) => ({ src: screensOf(p).start!, video: p.clip, alt: `${p.name[lang]} — ${ko ? '첫 화면' : 'start screen'}` });
  const boothScreens = programs.map(screen);
  const robotScreens = [{ ...ROBOT_FACE, alt: ko ? 'AI 사주 로봇 얼굴 화면 — 손님을 기다리며 두 눈이 둘러본다' : 'The AI saju robot’s face screen — two eyes look around, waiting for a guest' }];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || boothScreens.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % boothScreens.length), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [inView, boothScreens.length]);

  return (
    <div ref={ref}>
      <div className="grid gap-x-[clamp(2rem,5vw,6rem)] gap-y-16 lg:grid-cols-2">
        <div>
          <div className="flex items-end justify-center lg:h-[25.5rem]">
            <BoothFrame screens={boothScreens} active={active} sizes="(min-width: 1024px) 352px, 70vw" className="!w-[min(70vw,22rem)]" />
          </div>
          {boothCard}
        </div>
        <div>
          <div className="flex items-end justify-center lg:h-[25.5rem]">
            <RobotFrame screens={robotScreens} active={0} sizes="(min-width: 1024px) 490px, 92vw" className="!w-[min(92vw,30.6rem,100%)]" />
          </div>
          {robotCard}
        </div>
      </div>
      <p className="mt-10 text-center text-[11px] leading-relaxed text-paper/40">
        {ko ? '실제 프로그램 화면 · 화면 속 인물은 예시 인물' : 'Actual program screens · sample person shown · on-screen text is in Korean'}
      </p>
    </div>
  );
}
