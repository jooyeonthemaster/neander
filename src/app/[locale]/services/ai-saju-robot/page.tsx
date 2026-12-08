import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { SajuRobotPage } from '@/components/services/SajuRobotPage';
import { SAJU_ROBOT_IMAGES, SAJU_ROBOT_PATH, sajuRobotCopy } from '@/data/saju-robot-page';
import { localeAlternates } from '@/lib/seo';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const copy = sajuRobotCopy(locale === 'en' ? 'en' : 'ko');
  return {
    alternates: localeAlternates(SAJU_ROBOT_PATH, locale),
    title: copy.metaTitle,
    description: copy.metaDescription,
    openGraph: { title: copy.metaTitle, description: copy.metaDescription, images: [{ url: SAJU_ROBOT_IMAGES.front, alt: copy.name }] },
  };
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SajuRobotPage locale={locale} />;
}
