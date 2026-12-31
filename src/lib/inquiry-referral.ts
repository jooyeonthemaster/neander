import { CHANNEL_LABELS, sourceLabel, type Channel } from '@/lib/analytics/sources'
import type { InquiryAttribution } from '@/types/inquiry'

/**
 * 문의·견적 폼의 「어떻게 알게 되셨나요?」 선택지.
 * 주소를 직접 쳤거나 메신저·PDF 링크로 들어와 유입 경로가 남지 않는 문의도 출처를 알 수 있게 한다.
 * 값은 inquiries.referral 에 저장된다 (firestore.rules 에서 길이만 검사).
 */
export const REFERRAL_OPTIONS = [
  { value: 'naver', ko: '네이버 검색', en: 'Naver search' },
  { value: 'google', ko: '구글 검색', en: 'Google search' },
  { value: 'ai', ko: 'ChatGPT 등 AI 추천', en: 'ChatGPT or another AI assistant' },
  { value: 'sns', ko: '인스타그램·블로그 등 SNS', en: 'Instagram, blogs or social media' },
  { value: 'event', ko: '행사장에서 직접 봤어요', en: 'Saw it at an event' },
  { value: 'word', ko: '지인·업체 소개', en: 'Referral from a colleague or partner' },
  { value: 'press', ko: '기사·언론 보도', en: 'News article' },
  { value: 'repeat', ko: '예전에 함께 일했어요', en: 'We worked together before' },
  { value: 'other', ko: '기타', en: 'Other' },
] as const

export type ReferralValue = (typeof REFERRAL_OPTIONS)[number]['value']

export function referralLabel(value: string | null | undefined, locale: 'ko' | 'en' = 'ko'): string | null {
  if (!value) return null
  const option = REFERRAL_OPTIONS.find((o) => o.value === value)
  return option ? option[locale] : value
}

/* ── 방문 기록에서 읽은 유입 경로를 사람이 읽는 문장으로 ───────── */


/** '네이버 검색' · '네이버 검색광고' → '네이버' (채널 이름이 앞에 따로 붙을 때) */
function shortSource(source: string): string {
  return sourceLabel(source).replace(/ (검색|검색광고|광고)$/, '')
}

/** 이번 방문: 채널과 소스를 나눠 적는다 (예: 검색 광고 · 네이버) */
function currentText(channel: string, source: string | null): string {
  const label = CHANNEL_LABELS[channel as Channel] ?? channel
  return !source || channel === 'direct' ? label : `${label} · ${shortSource(source)}`
}

/** 첫 방문: 소스 이름 하나로 줄인다 (예: 네이버 검색) */
function firstText(channel: string, source: string | null): string {
  if (!source || channel === 'direct') return CHANNEL_LABELS[channel as Channel] ?? channel
  return sourceLabel(source)
}

function kstDate(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 60 * 60 * 1000)
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`
}

/**
 * 예: 검색 광고 · 네이버 · "졸업식포토부스" · 도착 /insights/graduation-ai-photo-booth
 *     · 첫 방문: 네이버 검색 "ai 포토부스" (12/28) · 방문 3회
 */
export function describeAttribution(a: InquiryAttribution | null | undefined): string | null {
  if (!a?.channel) return null
  const parts = [currentText(a.channel, a.source)]
  if (a.keyword) parts.push(`"${a.keyword}"`)
  parts.push(`도착 ${a.landing || '/'}`)
  if (a.campaign) parts.push(`캠페인 ${a.campaign}`)
  const sameAsFirst = a.first_channel === a.channel && a.first_source === a.source && a.first_landing === a.landing
  if (a.first_at && a.first_channel && !(sameAsFirst && (a.visits ?? 1) <= 1)) {
    const keyword = a.first_keyword ? ` "${a.first_keyword}"` : ''
    parts.push(`첫 방문: ${firstText(a.first_channel, a.first_source)}${keyword} (${kstDate(a.first_at)})`)
  }
  if (a.visits && a.visits > 1) parts.push(`방문 ${a.visits}회`)
  return parts.join(' · ')
}
