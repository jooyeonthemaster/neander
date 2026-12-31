/** 행사 웹 데모(가상 축제: 행사 페이지 · 스탬프 투어 · 만족도 조사 · 운영 화면).
 *  본체는 별도 Vercel 프로젝트 neander-event-demo 의 한 파일짜리 페이지이고, 여기서는 그대로 가져와 neander.co.kr/event-demo 로 보여 준다.
 *  데모를 고칠 때는 그 프로젝트만 다시 올리면 된다 (CDN 캐시 5분이 지나면 바뀐다. 캐시를 겹치면 옛 판이 오래 남아 한 겹만 둔다). 미리보기 그림은 public/event-demo/og.jpg.
 *  next.config 의 rewrite 로 하지 않은 이유: 롯데시네마 행사 중(~2027-01-10) 부스 결과 페이지에 닿는 설정은 고치지 않는다. */
const EVENT_DEMO_ORIGIN = 'https://neander-event-demo.vercel.app/';

export async function GET() {
  const page = await fetch(EVENT_DEMO_ORIGIN, { cache: 'no-store' }).catch(() => null);
  if (!page?.ok) {
    return new Response('데모를 잠시 열 수 없습니다. 잠시 뒤 다시 열어 주세요.', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
  return new Response(await page.text(), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=300, stale-if-error=86400',
      'x-robots-tag': 'noindex',
    },
  });
}
