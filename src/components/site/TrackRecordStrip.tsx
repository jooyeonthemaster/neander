import { Link } from '@/i18n/navigation';
import { TRACK_RECORD, TRACK_STATS } from '@/data/site';

/* ─────────────────────────────────────────────────────────
   가격 옆 실적 띠 (2026-12-09 사용자) — 상품 가격표(ProductPricing)와 견적 「가격 한눈에」(QuotePriceSummary) 아래.
   왜: 경쟁 업체(캐럿 「행사 100+」, 무피 「촬영 3,215회」)는 가격 바로 옆에 실적을 둔다. 우리 실적 숫자는 홈 아래쪽
       (휴대폰 스크롤 중앙값 20%보다 깊은 곳)에만 있어 가격을 비교하는 사람에게 보이지 않았다.
   숫자 · 행사 이름은 홈 「WHO WE ARE」와 같은 TRACK_STATS · TRACK_RECORD (src/data/site.ts) 를 쓴다.
   어두운 배경 위에 놓는다. 등장 효과 없이 처음부터 보인다.
   ───────────────────────────────────────────────────────── */

export function TrackRecordStrip({ locale, className }: { locale: string; className?: string }) {
  const lang = locale === 'en' ? 'en' : 'ko';
  const ko = lang === 'ko';
  return (
    <div className={className} data-testid="track-record-strip" data-cta-area="track_record">
      <p className="t-label text-paper/50">TRACK RECORD{ko && <span className="ml-2 font-body text-[11px] font-medium normal-case tracking-normal text-paper/40">운영 실적</span>}</p>
      <ul className="mt-4 grid gap-x-6 gap-y-4 border-t border-paper/12 pt-5 sm:grid-cols-3">
        {TRACK_STATS[lang].map((s) => (
          <li key={s.label} className="grid grid-cols-[7.25rem_minmax(0,1fr)] items-baseline gap-3 sm:block">
            <span className="whitespace-nowrap font-display text-[clamp(1.9rem,3vw,2.5rem)] font-extrabold leading-none tracking-[-0.03em] text-paper">{s.n.toLocaleString(ko ? 'ko-KR' : 'en-US')}{s.suffix}</span>
            <span className="min-w-0 sm:mt-2 sm:block">
              <span className="block text-[0.95rem] font-semibold tracking-[-0.01em] text-paper/90">{s.label}</span>
              {s.note && <span className="mt-0.5 block text-[12px] leading-snug text-paper/45 [word-break:keep-all]">{s.note}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-[13px] leading-relaxed text-paper/55 [word-break:keep-all]">
        <span className="font-semibold text-paper/70">{ko ? '운영한 행사' : 'Recent events'}</span>
        <span aria-hidden="true" className="mx-2 text-paper/25">|</span>
        {/* 행사 이름은 한 덩어리로 — 「K-WAVE」가 하이픈에서 갈렸다 */}
        {TRACK_RECORD[lang].map((name, i) => (
          <span key={name}>{i > 0 && ' · '}<span className="whitespace-nowrap">{name}</span></span>
        ))}
        <Link href="/portfolio" className="mt-2 flex w-fit items-center gap-1 whitespace-nowrap font-semibold sm:ml-3 sm:mt-0 sm:inline-flex text-paper underline decoration-paper/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">
          {ko ? '운영 사례 보기' : 'See our work'} <span aria-hidden="true" className="font-display">→</span>
        </Link>
      </p>
    </div>
  );
}
