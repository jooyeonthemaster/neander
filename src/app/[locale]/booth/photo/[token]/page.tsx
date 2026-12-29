import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import BoothResultFrame, { ACSCENT_ORIGIN, BOOTH_TOKEN, passQuery } from '@/components/booth/BoothResultFrame';

// 부스 QR 로 여는 손님 결과 사진 — 내용은 acscent 의 /booth/photo/<토큰> (src/components/booth/BoothResultFrame.tsx)
export const metadata: Metadata = { title: '내 사진', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function BoothResultPhotoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; token: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  if (!BOOTH_TOKEN.test(token)) notFound();
  const query = passQuery(await searchParams);
  return <BoothResultFrame src={`${ACSCENT_ORIGIN}/booth/photo/${token}${query}`} title="내 사진" />;
}
