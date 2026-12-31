import {
  NO_FIRST_TOUCH,
  splitSourceKey,
  type FunnelDimension,
  type FunnelTouch,
} from '@/lib/analytics/aggregate'
import { CHANNEL_LABELS, sourceLabel, type Channel } from '@/lib/analytics/sources'

export const FUNNEL_DIMENSION_LABELS: Record<FunnelDimension, string> = {
  keyword: '검색어',
  landing: '도착 페이지',
  channel: '채널',
  source: '소스',
}

export const FUNNEL_TOUCH_LABELS: Record<FunnelTouch, string> = {
  last: '마지막 방문 기준',
  first: '첫 방문 기준',
}

/** 저장된 키를 화면·CSV에 보여줄 이름으로 바꾼다 */
export function funnelLabel(dimension: FunnelDimension, key: string): { label: string; meta?: string } {
  if (key === NO_FIRST_TOUCH) return { label: key }
  if (dimension === 'channel') return { label: CHANNEL_LABELS[key as Channel] ?? key }
  if (dimension === 'source') {
    const { channel, source } = splitSourceKey(key)
    return { label: sourceLabel(source), meta: CHANNEL_LABELS[channel] ?? channel }
  }
  return { label: key }
}
