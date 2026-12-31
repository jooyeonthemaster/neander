import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { BriefActions } from '@/components/brief/BriefActions';
import { CONTACT, SITE_URL, phonesText } from '@/lib/constants';
import { briefSlugs, getBrief } from '@/lib/brief';
import { formatPrice } from '@/lib/quote/format';
import { localePath, ogImageFor } from '@/lib/seo';

/* ─────────────────────────────────────────────────────────
   한 장 요약 (/brief/<slug>, 2026-12-30)
   체험 상세의 「한 장 요약」 버튼으로 연다. 담당자가 PDF로 저장하거나 링크를 그대로 넘겨 위에 보고하는 용도 —
   기관 고객은 여러 사람이 돌려 보고 결정한다.
   A4 한 쪽에 맞춘다. 검색에는 내보내지 않는다(상세 페이지와 내용이 겹친다).
   ───────────────────────────────────────────────────────── */

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

export function generateStaticParams() {
  return briefSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const brief = await getBrief(slug, locale);
  if (!brief) return { title: 'Not Found' };
  const ko = locale !== 'en';
  const title = ko ? `${brief.name} — 한 장 요약` : `${brief.name} — one-page summary`;
  const description = brief.startingPrice
    ? (ko ? `${formatPrice(brief.startingPrice, 'ko')}부터(VAT 별도) · ${brief.lead}` : `From ${formatPrice(brief.startingPrice, 'en')} (excl. VAT) · ${brief.lead}`)
    : brief.lead;
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { title, description, images: [ogImageFor(`services-${slug}`, brief.name)] },
  };
}

const won = (n: number, ko: boolean) => (ko ? `${n.toLocaleString('ko-KR')}원` : `KRW ${n.toLocaleString('en-US')}`);

export default async function BriefPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const brief = await getBrief(slug, locale);
  if (!brief) notFound();
  const ko = locale !== 'en';
  const lang = ko ? 'ko' : 'en';
  const pageUrl = `${SITE_URL.replace(/^https?:\/\//, '')}${localePath(brief.pagePath, locale)}`;
  const quoteUrl = `${SITE_URL.replace(/^https?:\/\//, '')}${localePath('/quote', locale)}`;
  const today = new Date().toLocaleDateString(ko ? 'ko-KR' : 'en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric' });
  const h = 'text-[11px] font-bold uppercase tracking-[0.14em] text-teal-700';

  return (
    <div className="bg-ink py-10 print:bg-white print:py-0">
      {/* 인쇄할 때는 사이트 머리글 · 바닥글 · 휴대폰 연락 바를 숨기고 종이 한 장만 남긴다 */}
      {/* 인쇄: A4 1쪽 — 영어는 글이 길어 절 사이 · 표 줄 간격을 인쇄할 때만 줄인다 */}
      <style>{'@page{size:A4;margin:10mm}@media print{html,body{background:#fff!important;min-height:0!important}body header:not(#main-content header),#main-content~*,nav[aria-label="빠른 연락"],nav[aria-label="Quick contact"]{display:none!important}#main-content{padding:0!important}[data-testid=brief-sheet]>section{margin-top:10px!important}[data-testid=brief-sheet] h1{font-size:24px!important}[data-testid=brief-sheet] td,[data-testid=brief-sheet] dl>div{padding-top:2px!important;padding-bottom:2px!important}}'}</style>
      <div className="mx-auto max-w-[820px] px-4 print:max-w-none print:px-0">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={brief.pagePath} className="text-sm font-semibold text-paper/70 underline underline-offset-4">{ko ? `← ${brief.name} 자세히 보기` : `← Back to ${brief.name}`}</Link>
          <BriefActions lang={lang} title={brief.name} slug={slug} />
        </div>

        <article data-testid="brief-sheet" className="theme-light rounded-2xl bg-white p-8 shadow-sm print:rounded-none print:p-0 print:shadow-none">
          <header className="flex items-baseline justify-between border-b-2 border-slate-900 pb-3">
            <p className="text-lg font-extrabold tracking-[0.18em]">NEANDER</p>
            <p className="text-xs text-slate-500">{ko ? `행사 담당자용 한 장 요약 · ${today}` : `One-page summary · ${today}`}</p>
          </header>

          <section className="mt-5 grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] print:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
                <Image src={brief.image.src} alt={brief.name} fill sizes="(max-width: 640px) 100vw, 400px" className="object-cover" priority />
              </div>
              <figcaption className="mt-1.5 text-[11px] text-slate-500">{brief.image.caption}</figcaption>
            </figure>
            <div>
              <p className="text-xs font-semibold text-slate-500">{brief.nameEn}</p>
              <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight">{brief.name}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 [word-break:keep-all]">{brief.lead}</p>
              {brief.startingPrice > 0 && (
                <p className="mt-4 text-sm text-slate-600">
                  {ko ? '시작가 ' : 'From '}<b className="text-2xl font-extrabold tabular-nums text-slate-900">{formatPrice(brief.startingPrice, lang)}</b>
                  {ko ? '부터' : ''} <span className="text-xs">{ko ? '(1일 · VAT 별도 · 장비 운반·설치 포함)' : '(per day, excl. VAT, incl. delivery & setup)'}</span>
                </p>
              )}
              <dl className="mt-4 divide-y divide-slate-100 border-y border-slate-100 text-[13px]">
                {brief.facts.map((f) => (
                  <div key={f.label} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 py-1.5">
                    <dt className="text-slate-500">{f.label}</dt>
                    <dd className="font-medium text-slate-800 [word-break:keep-all]">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {brief.example && (
            <section className="mt-6">
              <h2 className={h}>{ko ? '예시 견적' : 'Example estimate'} <span className="font-medium normal-case tracking-normal text-slate-500">— {brief.example.basis}</span></h2>
              <table className="mt-2 w-full text-[13px]">
                <tbody className="divide-y divide-slate-100">
                  {brief.example.lines.map((l) => (
                    <tr key={l.label}>
                      <td className="py-1.5 pr-3 font-medium text-slate-800">{l.label}{l.detail && <span className="block text-[11px] font-normal text-slate-500">{l.detail}</span>}</td>
                      <td className="py-1.5 text-right tabular-nums">{l.tbd ? (ko ? '상담 후 산정' : 'On request') : won(l.amount, ko)}</td>
                    </tr>
                  ))}
                  <tr><td className="py-1.5 text-slate-500">{ko ? '공급가 / 부가세' : 'Subtotal / VAT'}</td><td className="py-1.5 text-right tabular-nums text-slate-600">{won(brief.example.supply, ko)} / {won(brief.example.vat, ko)}</td></tr>
                  <tr className="border-t-2 border-slate-900"><td className="py-2 font-bold">{ko ? '합계 (부가세 포함)' : 'Total (incl. VAT)'}</td><td className="py-2 text-right text-base font-extrabold tabular-nums">{won(brief.example.total, ko)}</td></tr>
                </tbody>
              </table>
              <p className="mt-1.5 text-[11px] text-slate-500 [word-break:keep-all]">
                {ko ? `날짜·인원·지역·대수를 바꾼 금액은 온라인 견적(${quoteUrl})에서 바로 다시 계산되고, 가견적서 PDF도 받을 수 있습니다.` : `Change dates, guests, region or units at ${quoteUrl} to recalculate and download an estimate PDF.`}
              </p>
            </section>
          )}

          {brief.cases.length > 0 && (
            <section className="mt-6">
              <h2 className={h}>{ko ? '운영 사례' : 'Recent work'}</h2>
              <ul className="mt-2 grid gap-2 text-[13px] sm:grid-cols-3 print:grid-cols-3">
                {brief.cases.map((c) => (
                  <li key={c.slug} className="rounded-lg bg-slate-50 p-3">
                    <p className="font-semibold leading-snug text-slate-800 [word-break:keep-all]">{c.title}</p>
                    {c.meta && <p className="mt-1 text-[11px] text-slate-500">{c.meta}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-6 grid gap-4 sm:grid-cols-2 print:grid-cols-2">
            <div>
              <h2 className={h}>{ko ? '진행 방법' : 'How to book'}</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-4 text-[13px] text-slate-700 [word-break:keep-all]">
                {(ko
                  ? ['온라인 견적이나 전화로 행사 날짜·장소·인원을 알려 주세요.', '구성과 금액을 확정하면 견적서를 보내 드립니다.', '당일 장비 운반·설치·운영·철수까지 저희가 맡습니다.', '준비된 프로그램은 보통 행사 2주 전 확정이면 충분합니다.']
                  : ['Tell us the date, venue and guest count online or by phone.', 'We send a formal quote once the setup is agreed.', 'We deliver, set up, run and pack down on the day.', 'For ready-made programs, two weeks’ notice is usually enough.']
                ).map((s) => <li key={s}>{s}</li>)}
              </ol>
            </div>
            <div>
              <h2 className={h}>{ko ? '문의' : 'Contact'}</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
                {phonesText(lang)}<br />{CONTACT.email}<br />
                <span className="text-slate-500">{ko ? '자세히 보기' : 'Details'}: {pageUrl}</span>
              </p>
            </div>
          </section>
          <p className="mt-5 border-t border-slate-200 pt-2 text-[10px] text-slate-400">
            {ko ? '금액은 온라인 견적 계산 기준이며, 확정 금액은 견적서로 안내합니다. 제주 및 도서 지역은 운영하지 않습니다.' : 'Prices follow our online estimator; the formal quote is final. We do not operate on Jeju or other islands.'}
          </p>
        </article>
      </div>
    </div>
  );
}
