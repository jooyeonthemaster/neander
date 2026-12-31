/** 문의 처리 상태 */
export type InquiryStatus = 'new' | 'in_progress' | 'done'

/** 문의가 들어온 경로 */
export type InquiryKind = 'contact' | 'quote'

/** 폼에서 보내는 값 */
export interface InquiryInput {
  kind: InquiryKind
  name: string
  email: string
  phone?: string
  company?: string
  /** 문의 유형 (contact 폼의 subject) 또는 견적 요약 제목 */
  subject: string
  message: string
  locale: string
  /** 견적 폼에서 계산된 내용 (contact 폼은 없음) */
  quote?: QuoteSnapshot | null
  /** 「어떻게 알게 되셨나요?」 답 (src/lib/inquiry-referral.ts) */
  referral?: string | null
  /** 「제안 메일 수신 동의 (선택)」 — 칸이 없는 폼(문의하기)과 2026-12-30 이전 문의에는 값이 없다 */
  marketing_opt_in?: boolean
}

/** 문의를 보낼 때의 유입 경로 (방문 기록 기준, src/lib/analytics/tracker.ts) */
export interface InquiryAttribution {
  channel: string
  source: string
  landing: string
  campaign: string | null
  first_channel: string | null
  first_source: string | null
  first_landing: string | null
  first_at: string | null
  visits: number | null
  vid: string | null
  sid: string | null
  // 아래는 2026-12-30부터 (예전 문의에는 없다)
  medium?: string | null
  /** 이번 방문의 검색어 (광고 키워드 우선) */
  keyword?: string | null
  /** 첫 방문의 검색어 */
  first_keyword?: string | null
  /** 네이버 검색광고 그룹 ID · 노출 순위 */
  ad_group?: string | null
  ad_rank?: string | null
  /** 직전 사이트의 호스트 */
  referrer?: string | null
}

/** 견적 마법사에서 고른 내용의 스냅샷 */
export interface QuoteSnapshot {
  eventName?: string
  eventType?: string
  eventDate?: string
  duration?: number
  expectedAttendees?: number
  location?: string
  venueSize?: string
  services: string[]
  addOns: string[]
  estimatedTotal: number
  /** 온라인 견적 견적번호 (NQ-…) */
  estimateNo?: string
  /** 가견적서 다시 보기 토큰 — /quote/estimate?t= , /api/quote-pdf?t= */
  estimateToken?: string
  /** 온라인 견적 상세 (관리자 수신함 표시용) */
  hoursPerDay?: number
  setupDayBefore?: boolean
  extraStaff?: number
  /** 체험별로 고른 옵션 요약 */
  items?: { name: string; options: string[] }[]
  /** 견적 품목 (수량·단가 계산식 포함) */
  lines?: { label: string; detail: string; amount: number; tbd?: boolean }[]
  supply?: number
  vat?: number
}

/** Firestore에 저장된 문의 */
export interface Inquiry extends Omit<InquiryInput, 'phone' | 'company'> {
  id: string
  phone: string | null
  company: string | null
  status: InquiryStatus
  created_at: string
  updated_at?: string
  source_path?: string | null
  attribution?: InquiryAttribution | null
}
