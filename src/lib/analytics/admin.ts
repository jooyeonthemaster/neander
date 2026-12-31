// ============================================================
// 유입 분석 - 관리자 화면용 Firestore 조회
// 지난 날짜는 analytics_daily/{YYYY-MM-DD} 요약을 쓰고, 없거나 오래된 날짜만
// 원본 이벤트로 계산해 요약을 저장해 둔다 (다음 조회부터는 요약만 읽는다).
// ============================================================

import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { db } from '@/lib/firebase/config'
import {
  DAILY_COLLECTION,
  EVENTS_COLLECTION,
  SUMMARY_VERSION,
  compactSummary,
  emptySummary,
  splitInternal,
  summarize,
  type AnalyticsEvent,
  type Summary,
} from './aggregate'

/** 하루치 요약 - 외부(실제 방문자)와 내부(팀) 기록을 따로 보관한다 */
export interface DaySummaries {
  external: Summary
  internal: Summary
  /** 부스 QR 방문을 뺀 요약. 부스 QR 이 없던 날은 위 요약과 같은 객체다 */
  externalNoBooth: Summary
  internalNoBooth: Summary
}

export function emptyDaySummaries(): DaySummaries {
  const external = emptySummary()
  const internal = emptySummary()
  return { external, internal, externalNoBooth: external, internalNoBooth: internal }
}

/** 원본 이벤트를 외부·내부로 나눠 요약한다 */
export function summarizeDay(events: AnalyticsEvent[]): DaySummaries {
  const { external, internal } = splitInternal(events)
  const both = (list: AnalyticsEvent[]) => {
    const all = summarize(list)
    const rest = list.filter((e) => e.channel !== 'booth')
    return { all, noBooth: rest.length === list.length ? all : summarize(rest) }
  }
  const ext = both(external)
  const int = both(internal)
  return { external: ext.all, internal: int.all, externalNoBooth: ext.noBooth, internalNoBooth: int.noBooth }
}
import { dayEnd, dayKeyOf, dayStart, daysBetween, todayKey } from './period'
import { normalizeStoredOrigin, type Channel } from './sources'

/** 하루가 끝난 뒤에도 체류시간 갱신이 늦게 도착할 수 있어 이만큼 지난 뒤 요약을 확정한다 */
const FINALIZE_GRACE_MS = 60 * 60 * 1000
/** 한 번에 원본을 읽을 최대 날짜 수 */
const MAX_RUN_DAYS = 31

/**
 * 「내부 기기」로 표시하지 않은 채 쓰는 팀 PC 브라우저 (방문자 ID).
 * 사무실 PC 2대가 2026-09부터 기록돼 실제 방문자 수를 부풀려서, 내부 방문으로 돌린다.
 * 다른 팀 기기는 관리자 화면 아래 「이 브라우저를 내부 기기로 표시」로 표시한다.
 */
const TEAM_VISITOR_IDS = new Set(['wTfORm98OOP30JCu', 'R4wbBF0nwSyXkugi'])

function toEvent(snapshot: QueryDocumentSnapshot<DocumentData>): AnalyticsEvent {
  const data = snapshot.data()
  return eventFromData(snapshot.id, data, data.ts instanceof Timestamp ? data.ts.toDate() : new Date())
}

/** 문서 내용 → 이벤트. 소급 스크립트(scripts/analytics-booth-backfill.ts)도 같은 규칙으로 요약하려고 따로 둔다 */
export function eventFromData(id: string, data: DocumentData, ts: Date): AnalyticsEvent {
  const origin = normalizeStoredOrigin((data.channel ?? 'direct') as Channel, data.source ?? 'direct')
  return {
    id,
    type: data.type === 'event' ? 'event' : 'pageview',
    name: data.name ?? null,
    label: data.label ?? null,
    path: data.path ?? '/',
    locale: data.locale ?? null,
    vid: data.vid ?? id,
    sid: data.sid ?? id,
    new_visitor: data.new_visitor === true,
    entry: data.entry === true,
    internal: data.internal === true || TEAM_VISITOR_IDS.has(data.vid),
    channel: origin.channel,
    source: origin.source,
    medium: data.medium ?? null,
    campaign: data.campaign ?? null,
    keyword: data.keyword ?? null,
    referrer: data.referrer ?? null,
    landing: data.landing ?? null,
    first_channel: data.first_channel ?? null,
    first_source: data.first_source ?? null,
    first_keyword: data.first_keyword ?? null,
    first_landing: data.first_landing ?? null,
    device: data.device ?? 'desktop',
    browser: data.browser ?? '기타',
    os: data.os ?? '기타',
    inapp: data.inapp ?? null,
    country: data.country ?? null,
    region: data.region ?? null,
    city: data.city ?? null,
    lang: data.lang ?? null,
    dur: typeof data.dur === 'number' ? data.dur : null,
    scroll: typeof data.scroll === 'number' ? data.scroll : null,
    ts,
  }
}

function eventsQuery(start: Date, end: Date) {
  return query(
    collection(db, EVENTS_COLLECTION),
    where('ts', '>=', Timestamp.fromDate(start)),
    where('ts', '<', Timestamp.fromDate(end)),
    orderBy('ts', 'asc')
  )
}

export async function fetchEvents(start: Date, end: Date): Promise<AnalyticsEvent[]> {
  const snapshot = await getDocs(eventsQuery(start, end))
  return snapshot.docs.map(toEvent)
}

/** 구간의 원본 이벤트를 실시간으로 구독한다 (오늘을 보고 있을 때) */
export function subscribeEvents(
  start: Date,
  end: Date,
  onChange: (events: AnalyticsEvent[]) => void,
  onError: (error: Error) => void
): () => void {
  return onSnapshot(
    eventsQuery(start, end),
    (snapshot) => onChange(snapshot.docs.map(toEvent)),
    onError
  )
}

let firstDayPromise: Promise<string | null> | null = null

/** 기록이 시작된 날짜. 그 이전 날짜는 조회하지 않는다 */
export function getFirstEventDay(): Promise<string | null> {
  firstDayPromise ??= getDocs(
    query(collection(db, EVENTS_COLLECTION), orderBy('ts', 'asc'), limit(1))
  )
    .then((snapshot) => (snapshot.empty ? null : dayKeyOf(toEvent(snapshot.docs[0]).ts)))
    .catch((error) => {
      firstDayPromise = null
      throw error
    })
  return firstDayPromise
}

interface DailyDoc {
  date: string
  v: number
  final: boolean
  /** 외부 방문자 요약 (JSON) */
  data: string
  /** 내부(팀) 방문 요약 (JSON) */
  internalData?: string
  /** 부스 QR 을 뺀 요약 (JSON). 부스 QR 이 없던 날은 넣지 않는다 */
  noBoothData?: string
  internalNoBoothData?: string
}

/** 하루치 요약을 저장할 문서로 만든다 */
export function dailyDocOf(day: string, summaries: DaySummaries, events: number, now: number) {
  const { external, internal, externalNoBooth, internalNoBooth } = summaries
  return {
    date: day,
    v: SUMMARY_VERSION,
    final: isFinal(day, now),
    events,
    computed_at: new Date(now).toISOString(),
    data: JSON.stringify(external),
    internalData: JSON.stringify(internal),
    ...(externalNoBooth !== external ? { noBoothData: JSON.stringify(externalNoBooth) } : {}),
    ...(internalNoBooth !== internal ? { internalNoBoothData: JSON.stringify(internalNoBooth) } : {}),
  }
}

/** 저장할 크기로 줄인다. 부스 QR 이 없던 날은 두 요약이 같은 객체인 것을 유지한다 */
export function compactDay(day: DaySummaries): DaySummaries {
  const external = compactSummary(day.external)
  const internal = compactSummary(day.internal)
  return {
    external,
    internal,
    externalNoBooth: day.externalNoBooth === day.external ? external : compactSummary(day.externalNoBooth),
    internalNoBooth: day.internalNoBooth === day.internal ? internal : compactSummary(day.internalNoBooth),
  }
}

function isFinal(day: string, now: number): boolean {
  return now >= dayEnd(day).getTime() + FINALIZE_GRACE_MS
}

/** 연속된 날짜끼리 묶는다 (원본 조회 횟수를 줄이기 위해) */
function contiguousRuns(days: string[]): string[][] {
  const runs: string[][] = []
  for (const day of days) {
    const run = runs[runs.length - 1]
    const prev = run?.[run.length - 1]
    if (run && prev && dayKeyOf(dayEnd(prev)) === day && run.length < MAX_RUN_DAYS) run.push(day)
    else runs.push([day])
  }
  return runs
}

/**
 * 지난 날짜들의 일별 요약을 돌려준다. 오늘 이후 날짜는 넣지 않는다.
 * 저장된 요약이 없거나 확정 전이면 원본으로 다시 계산하고 저장한다.
 */
export async function loadDailySummaries(
  startKey: string,
  endKey: string,
  onProgress?: (done: number, total: number) => void
): Promise<Map<string, DaySummaries>> {
  const result = new Map<string, DaySummaries>()
  const today = todayKey()
  const lastPast = endKey < today ? endKey : dayKeyOf(new Date(dayStart(today).getTime() - 1))
  const firstDay = await getFirstEventDay()
  if (!firstDay) return result
  const from = startKey > firstDay ? startKey : firstDay
  if (from > lastPast) return result

  const saved = await getDocs(
    query(collection(db, DAILY_COLLECTION), where('date', '>=', from), where('date', '<=', lastPast))
  )
  for (const snapshot of saved.docs) {
    const data = snapshot.data() as DailyDoc
    if (data.v !== SUMMARY_VERSION || !data.final) continue
    try {
      const external = JSON.parse(data.data) as Summary
      const internal = data.internalData ? (JSON.parse(data.internalData) as Summary) : emptySummary()
      result.set(data.date, {
        external,
        internal,
        externalNoBooth: data.noBoothData ? (JSON.parse(data.noBoothData) as Summary) : external,
        internalNoBooth: data.internalNoBoothData ? (JSON.parse(data.internalNoBoothData) as Summary) : internal,
      })
    } catch {
      // 손상된 요약은 다시 계산한다
    }
  }

  const missing = daysBetween(from, lastPast).filter((day) => !result.has(day))
  const runs = contiguousRuns(missing)
  let done = 0
  const now = Date.now()

  for (const run of runs) {
    const events = await fetchEvents(dayStart(run[0]), dayEnd(run[run.length - 1]))
    const byDay = new Map<string, AnalyticsEvent[]>()
    for (const event of events) {
      const key = dayKeyOf(event.ts)
      const list = byDay.get(key)
      if (list) list.push(event)
      else byDay.set(key, [event])
    }

    const batch = writeBatch(db)
    for (const day of run) {
      const dayEvents = byDay.get(day) ?? []
      const summaries = compactDay(dayEvents.length ? summarizeDay(dayEvents) : emptyDaySummaries())
      result.set(day, summaries)
      batch.set(doc(db, DAILY_COLLECTION, day), dailyDocOf(day, summaries, dayEvents.length, now))
    }
    try {
      await batch.commit()
    } catch (error) {
      // 요약 저장에 실패해도 화면에는 계산 결과를 보여준다
      console.error('[analytics] 일별 요약 저장 실패:', error)
    }
    done += run.length
    onProgress?.(done, missing.length)
  }

  return result
}
