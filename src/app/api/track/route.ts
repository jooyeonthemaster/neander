import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { EVENTS_COLLECTION } from '@/lib/analytics/aggregate'
import { MAX_ACTIONS_CHARS, MAX_BATCHES, QUOTE_ACTIONS_COLLECTION } from '@/lib/analytics/quote-behavior'
import { classifyOrigin, isBotAgent, parseUserAgent } from '@/lib/analytics/sources'

// 공개 사이트의 방문 기록기(src/lib/analytics/tracker.ts)가 sendBeacon으로 보내는 요청을 받아
// 유입 경로·기기·지역을 분류한 뒤 Firestore analytics_events 에 기록한다.
// 서버에 관리자 자격 증명이 없으므로 Firestore 규칙이 허용하는 형태(생성, 체류시간 갱신)로만 쓴다.

const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
const DOCUMENTS = `projects/${PROJECT_ID}/databases/(default)/documents`
// 로컬 검증 때는 Firestore 에뮬레이터로 보낸다 (운영에는 이 변수가 없다)
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com'
const COMMIT_URL = `${FIRESTORE_HOST}/v1/${DOCUMENTS}:commit`
const OWN_HOSTS = ['neander.co.kr', 'www.neander.co.kr']
// 견적 행동 묶음(qa)은 행동 목록을 담아 더 크다. 유입 정보는 이번 방문·첫 방문 두 벌이 올 수 있다
const MAX_BODY = MAX_ACTIONS_CHARS + 8192

const id = z.string().regex(/^[A-Za-z0-9]{16,24}$/)

const origin = z.object({
  ref: z.string().max(500),
  utm: z.object({
    source: z.string().max(100).optional(),
    medium: z.string().max(100).optional(),
    campaign: z.string().max(100).optional(),
    term: z.string().max(100).optional(),
    content: z.string().max(100).optional(),
  }),
  landing: z.string().max(300),
  ad: z
    .object({
      n_media: z.string().max(100).optional(),
      n_query: z.string().max(100).optional(),
      n_keyword: z.string().max(100).optional(),
      n_keyword_id: z.string().max(100).optional(),
      n_ad_group: z.string().max(100).optional(),
      n_ad: z.string().max(100).optional(),
      n_rank: z.string().max(100).optional(),
      n_campaign_type: z.string().max(100).optional(),
      napm: z.string().max(300).optional(),
      gclid: z.boolean().optional(),
    })
    .optional(),
})

const hit = {
  id,
  path: z.string().startsWith('/').max(300),
  locale: z.enum(['ko', 'en']),
  vid: id,
  sid: id,
  nv: z.boolean(),
  entry: z.boolean(),
  s: origin,
  lang: z.string().max(20),
  tp: z.number().int().min(0).max(20),
  /** 내부(팀) 기기로 표시된 브라우저인지 */
  int: z.boolean().optional(),
}

const payloadSchema = z.discriminatedUnion('t', [
  z.object({
    t: z.literal('pv'),
    ...hit,
    /** 이 브라우저의 첫 방문 유입 (2026-12-30부터) */
    f: origin.optional(),
  }),
  z.object({
    t: z.literal('ev'),
    ...hit,
    name: z.enum([
      'inquiry_submit', 'click_tel', 'click_email', 'click_outbound', 'brochure_request',
      // 온라인 견적(/quote) 단계별 이용
      'quote_view', 'quote_preset', 'quote_step', 'quote_pdf', 'quote_request',
      // 마지막 단계에서 연락처 없이 받는 보고서(한글 파일 · PDF)
      'quote_report',
      // 휴대폰 하단 연락 버튼·사례 페이지 버튼, 영문 페이지의 한국어 안내
      'click_cta', 'ko_suggest',
      // 서비스별 소개서 PDF 바로 받기 (label = perfume|photoBooth|kiosk:자리)
      'portfolio_download',
    ]),
    label: z.string().max(200).nullable(),
  }),
  z.object({
    t: z.literal('qa'),
    ...hit,
    seq: z.number().int().min(0).max(MAX_BATCHES - 1),
    /** JSON 배열 문자열 — 형식은 src/lib/analytics/quote-journey.ts 참고 */
    actions: z.string().min(2).max(MAX_ACTIONS_CHARS),
  }),
  z.object({
    t: z.literal('eng'),
    id,
    dur: z.number().int().min(0).max(30 * 60 * 1000),
    scroll: z.number().int().min(0).max(100),
  }),
])

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { stringValue: string }

function encode(value: string | number | boolean | null): FirestoreValue {
  if (value === null) return { nullValue: null }
  if (typeof value === 'boolean') return { booleanValue: value }
  if (typeof value === 'number') return { integerValue: String(Math.round(value)) }
  return { stringValue: value }
}

function encodeFields(data: Record<string, string | number | boolean | null>) {
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encode(v)]))
}

function header(request: NextRequest, name: string, max: number): string | null {
  const raw = request.headers.get(name)
  if (!raw) return null
  try {
    return decodeURIComponent(raw).slice(0, max)
  } catch {
    return raw.slice(0, max)
  }
}

async function commit(write: Record<string, unknown>) {
  const res = await fetch(COMMIT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ writes: [write] }),
    cache: 'no-store',
  })
  if (!res.ok) {
    console.error('[track] Firestore 기록 실패:', res.status, (await res.text()).slice(0, 300))
  }
}

export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 })
  if (!PROJECT_ID) return done

  const ua = request.headers.get('user-agent') ?? ''
  if (isBotAgent(ua)) return done

  const raw = await request.text()
  if (raw.length > MAX_BODY) return new NextResponse(null, { status: 413 })

  let payload: z.infer<typeof payloadSchema>
  try {
    payload = payloadSchema.parse(JSON.parse(raw))
  } catch {
    return new NextResponse(null, { status: 400 })
  }

  const name = `${DOCUMENTS}/${EVENTS_COLLECTION}/${payload.id}`

  try {
    if (payload.t === 'eng') {
      // 페이지를 떠날 때 체류시간·스크롤 깊이만 갱신한다 (규칙상 이 두 필드만 바꿀 수 있다)
      await commit({
        update: { name, fields: encodeFields({ dur: payload.dur, scroll: payload.scroll }) },
        updateMask: { fieldPaths: ['dur', 'scroll'] },
        currentDocument: { exists: true },
      })
      return done
    }

    const agent = parseUserAgent(ua, payload.tp)
    const source = classifyOrigin(payload.s, agent.inApp, OWN_HOSTS)

    if (payload.t === 'qa') {
      let count = 0
      try {
        const actions: unknown = JSON.parse(payload.actions)
        if (!Array.isArray(actions)) throw new Error('not an array')
        count = actions.length
      } catch {
        return new NextResponse(null, { status: 400 })
      }
      // 여정(jid)마다 묶음 번호(seq)를 붙여 문서 하나로 만든다 — 같은 묶음이 두 번 와도 한 번만 남는다
      await commit({
        update: {
          name: `${DOCUMENTS}/${QUOTE_ACTIONS_COLLECTION}/${payload.id}_${payload.seq}`,
          fields: encodeFields({
            jid: payload.id,
            seq: payload.seq,
            actions: payload.actions,
            count,
            path: payload.path,
            locale: payload.locale,
            vid: payload.vid,
            sid: payload.sid,
            new_visitor: payload.nv,
            internal: payload.int === true,
            channel: source.channel,
            source: source.source.slice(0, 100),
            device: agent.device,
            browser: agent.browser,
            os: agent.os,
          }),
        },
        updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }],
        currentDocument: { exists: false },
      })
      return done
    }
    const first = payload.t === 'pv' && payload.f ? classifyOrigin(payload.f, agent.inApp, OWN_HOSTS) : null
    const fields = encodeFields({
      type: payload.t === 'pv' ? 'pageview' : 'event',
      name: payload.t === 'ev' ? payload.name : null,
      label: payload.t === 'ev' ? payload.label : null,
      path: payload.path,
      locale: payload.locale,
      vid: payload.vid,
      sid: payload.sid,
      new_visitor: payload.nv,
      entry: payload.entry,
      internal: payload.int === true,
      channel: source.channel,
      source: source.source.slice(0, 100),
      medium: source.medium,
      campaign: source.campaign,
      keyword: source.keyword,
      referrer: source.referrer?.slice(0, 200) ?? null,
      landing: payload.s.landing || payload.path,
      ...(payload.t === 'pv' && payload.f && first
        ? {
            first_channel: first.channel,
            first_source: first.source.slice(0, 100),
            first_keyword: first.keyword,
            first_landing: payload.f.landing || '/',
          }
        : {}),
      device: agent.device,
      browser: agent.browser,
      os: agent.os,
      inapp: agent.inApp,
      // Vercel이 붙여주는 접속 지역 (IP 자체는 저장하지 않는다)
      country: header(request, 'x-vercel-ip-country', 5),
      region: header(request, 'x-vercel-ip-country-region', 10),
      city: header(request, 'x-vercel-ip-city', 60),
      lang: payload.lang || null,
    })

    await commit({
      update: { name, fields },
      updateTransforms: [{ fieldPath: 'ts', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false },
    })
  } catch (error) {
    console.error('[track] 요청 처리 실패:', error)
  }

  return done
}
