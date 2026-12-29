import { Link } from '@/i18n/navigation';

/* ─────────────────────────────────────────────────────────
   AI 포토부스 손님 결과 페이지 (2026-12-29)
   부스 인화지 · 화면의 QR 이 neander.co.kr/booth/photo/<토큰> 로 온다.
   결과(사진 · 결과지 저장)는 acscent 저장소의 같은 경로 페이지를 그대로 품고(iframe),
   위는 네안데르 머리글, 아래는 사업자 정보 바닥글 — 레이아웃([locale]/layout.tsx)이 붙인다.
   acscent 쪽은 next.config.ts 가 이 두 경로만 neander.co.kr 이 품도록 허락한다(frame-ancestors).
   ───────────────────────────────────────────────────────── */

/** 결과 페이지가 있는 곳 — 로컬 확인은 ACSCENT_ORIGIN=http://localhost:3014 처럼 */
export const ACSCENT_ORIGIN = (process.env.ACSCENT_ORIGIN || 'https://www.acscent.co.kr').replace(/\/$/, '');

/** 부스 결과 토큰 — 28 · 29자 영숫자 */
export const BOOTH_TOKEN = /^[0-9A-Za-z]{28,29}$/;

/** 받은 쿼리를 그대로 넘긴다(?plain=1 · ?v=l · ?lang=en …) */
export function passQuery(query: Record<string, string | string[] | undefined>): string {
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const v of Array.isArray(value) ? value : value === undefined ? [] : [value]) out.append(key, v);
  }
  const text = out.toString();
  return text ? `?${text}` : '';
}

export default function BoothResultFrame({ src, title }: { src: string; title: string }) {
  return (
    <section className="bg-ink">
      {/* 머리글(고정, 64 · 80px) 아래 화면 한 칸 — 결과는 이 안에서 내려 보고, 끝까지 내리면 바닥글로 이어진다 */}
      <iframe
        src={src}
        title={title}
        allow="web-share; clipboard-write; fullscreen; autoplay"
        className="block h-[calc(100svh-4rem)] w-full border-0 bg-ink lg:h-[calc(100svh-5rem)]"
      />
      <p className="px-6 py-6 text-center text-[0.8rem] leading-relaxed text-paper/45 break-keep">
        AI 포토부스 결과는 네안데르가 운영해요.{' '}
        <Link href="/" className="font-semibold text-paper/75 underline-offset-4 hover:text-paper hover:underline">
          네안데르 홈 보기 →
        </Link>
      </p>
    </section>
  );
}
