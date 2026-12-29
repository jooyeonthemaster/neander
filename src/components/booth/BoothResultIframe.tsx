'use client';

import { useEffect, useRef, useState } from 'react';

/* 결과 iframe — 품은 acscent 결과 페이지가 알려 주는 내용 높이(acscent:height)로 늘린다.
   그래야 손님이 페이지 하나처럼 내려가 끝에 바닥글(사업자 정보 · 홈으로)이 보인다(2026-12-30 「QR 모바일 사이트에 왜 푸터가 없어」).
   높이를 못 받으면(예전 결과 페이지) 머리글 아래 화면 한 칸 그대로. */
export default function BoothResultIframe({ src, title, origin }: { src: string; title: string; origin: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== origin) return;
      const d = e.data as { type?: string; h?: number } | null;
      if (d?.type !== 'acscent:height' || typeof d.h !== 'number' || !Number.isFinite(d.h)) return;
      setHeight(Math.max(320, Math.min(30000, Math.ceil(d.h))));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [origin]);
  return (
    <iframe
      ref={ref}
      src={src}
      title={title}
      allow="web-share; clipboard-write; fullscreen; autoplay"
      scrolling={height ? 'no' : undefined}
      style={height ? { height } : undefined}
      className={`block w-full border-0 bg-ink ${height ? '' : 'h-[calc(100svh-4rem)] lg:h-[calc(100svh-5rem)]'}`}
    />
  );
}
