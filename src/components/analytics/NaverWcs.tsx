'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { NAVER_WCS_SRC, naverWcsAllowed, sendNaverPageview } from '@/lib/analytics/naver-wcs';

/* ─────────────────────────────────────────────────────────
   네이버 광고 전환 추적 스크립트
   보내도 되는 화면에서만 wcslog.js 를 불러오고, 페이지를 옮길 때마다 페이지뷰를 보낸다.
   ───────────────────────────────────────────────────────── */

const subscribe = () => () => {};

export default function NaverWcs() {
  const pathname = usePathname();
  // 브라우저에서만 판단할 수 있어 서버와 첫 화면에서는 끈 것으로 그린다
  const allowed = useSyncExternalStore(subscribe, () => naverWcsAllowed(pathname), () => false);

  useEffect(() => {
    sendNaverPageview();
  }, [pathname]);

  if (!allowed) return null;
  return (
    <Script
      id="naver-wcslog"
      src={NAVER_WCS_SRC}
      strategy="afterInteractive"
      onReady={sendNaverPageview}
    />
  );
}
