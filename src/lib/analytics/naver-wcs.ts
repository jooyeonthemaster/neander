// ============================================================
// 네이버 광고 전환 추적 (wcslog.js)
// 광고 클릭이 문의로 이어졌는지를 네이버 광고 시스템에 알려 준다.
// 문법: 네이버 광고 웹 전환 추적 Script 설치 가이드 (wcs.trans 버전)
//   https://naver.github.io/conversion-tracking/pages/01_script_guide_wcstrans/
//
// NEXT_PUBLIC_NAVER_WCS_ID(네이버공통키)가 있고 운영 도메인일 때만 동작한다.
// ============================================================

import { INTERNAL_PARAM, isAnalyticsOptedOut, isInternalBrowser, isTrackedHost, normalizePath } from './tracker'

const WCS_ID = process.env.NEXT_PUBLIC_NAVER_WCS_ID?.trim() ?? ''
export const NAVER_WCS_SRC = 'https://wcs.naver.net/wcslog.js'
/** 광고 클릭 쿠키를 심을 도메인. www 유무와 상관없이 이어지도록 루트 도메인을 쓴다 */
const COOKIE_DOMAIN = 'neander.co.kr'

/**
 * wcslog.js 는 현재 주소와 직전 주소를 통째로 보낸다.
 * 주소에 개인별 토큰이 붙는 화면(부스 결과, 가견적서 다시 보기)과 관리자 화면에서는 쓰지 않는다.
 */
const PRIVATE_PATH = /^\/(?:admin|booth|quote\/estimate)(?:\/|$)/

interface NaverWcs {
  inflow: (domain: string) => void
  trans: (conversion: { type: string }) => void
}

declare global {
  interface Window {
    wcs?: NaverWcs
    wcs_do?: () => void
    wcs_add?: Record<string, string>
  }
}

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_PATH.test(normalizePath(pathname).path)
}

function cameFromPrivatePage(): boolean {
  try {
    const ref = new URL(document.referrer)
    return ref.host === window.location.host && isPrivatePath(ref.pathname)
  } catch {
    return false
  }
}

/** 이 화면에서 네이버로 보내도 되는지 */
export function naverWcsAllowed(pathname: string): boolean {
  if (!WCS_ID || typeof window === 'undefined' || !isTrackedHost()) return false
  if (navigator.webdriver || isAnalyticsOptedOut() || isInternalBrowser()) return false
  // 내부 기기 표시 링크로 막 들어온 경우 (표시가 저장되기 전일 수 있다)
  if (new URLSearchParams(window.location.search).has(INTERNAL_PARAM)) return false
  return !isPrivatePath(pathname) && !cameFromPrivatePage()
}

let sentPath: string | null = null

/** 지금 화면의 페이지뷰를 보낸다. 스크립트가 아직 안 왔으면 불러온 뒤(onReady) 다시 부른다 */
export function sendNaverPageview() {
  const { pathname } = window.location
  if (!naverWcsAllowed(pathname)) {
    sentPath = null
    return
  }
  if (!window.wcs || !window.wcs_do || sentPath === pathname) return
  sentPath = pathname
  try {
    window.wcs_add = { ...window.wcs_add, wa: WCS_ID }
    window.wcs.inflow(COOKIE_DOMAIN)
    window.wcs_do()
  } catch {
    // 광고 추적이 실패해도 사이트는 그대로 동작한다
  }
}

/** 문의 접수·견적 요청이 성공했을 때 「신청완료(lead)」 전환을 보낸다. 접수 1건에 한 번만 부른다 */
export function sendNaverLead() {
  try {
    if (!naverWcsAllowed(window.location.pathname) || !window.wcs) return
    window.wcs_add = { ...window.wcs_add, wa: WCS_ID }
    window.wcs.trans({ type: 'lead' })
  } catch {
    // 접수는 이미 끝났으므로 폼에 오류를 띄우지 않는다
  }
}
