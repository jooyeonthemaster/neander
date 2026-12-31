import { FileText } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { ShareButton } from '@/components/site/ShareButton';

/* 체험·상품 상세 첫 화면의 「동료에게 공유」 · 「한 장 요약」 (2026-12-30)
   담당자가 링크나 1쪽 자료를 위로 넘겨 함께 결정하는 경우가 많다 — src/components/site/ShareButton.tsx 참고 */
export function HeroShareRow({ slug, name, lang }: { slug: string; name: string; lang: 'ko' | 'en' }) {
  const ko = lang === 'ko';
  return (
    <>
      <ShareButton area="service_hero" lang={lang} title={name} text={ko ? `${name} — 네안데르` : `${name} — NEANDER`} />
      <Link href={`/brief/${slug}`} data-testid="hero-brief"
        className="inline-flex min-h-12 items-center justify-center gap-2 border border-paper/35 px-5 text-sm font-semibold text-paper transition-colors hover:bg-paper/10">
        <FileText className="size-4" aria-hidden="true" />{ko ? '한 장 요약 (PDF)' : 'One-page summary'}
      </Link>
    </>
  );
}
