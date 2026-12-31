import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { classifyOrigin, sourceLabel, type SessionOrigin } from '../../src/lib/analytics/sources';
import { describeAttribution } from '../../src/lib/inquiry-referral';
import { compactSummary, mergeSummaries, NO_FIRST_TOUCH, NO_KEYWORD, summarize, type AnalyticsEvent, type Summary } from '../../src/lib/analytics/aggregate';

const load = createRequire(__filename);
const OWN = ['neander.co.kr', 'www.neander.co.kr'];
const NAVER = 'https://m.search.naver.com/search.naver?query=ai+%ED%8F%AC%ED%86%A0%EB%B6%80%EC%8A%A4';
const classify = (o: Partial<SessionOrigin>) => classifyOrigin({ ref: '', utm: {}, landing: '/', ...o }, null, OWN);

test('네이버 파워링크 클릭은 무료 검색이 아니라 검색 광고', () => {
  const r = classify({ ref: NAVER, ad: { n_media: '27758', n_query: '졸업식포토부스', n_keyword: '졸업식포토부스', n_rank: '2' } });
  assert.deepEqual([r.channel, r.source, r.keyword, r.medium, r.referrer], ['paid', 'naver_ads', '졸업식포토부스', 'cpc', 'm.search.naver.com']);
});

test('검색어는 n_keyword → n_query → utm_term → 리퍼러 순서', () => {
  const utm = { term: 'utm검색어' };
  assert.equal(classify({ ref: NAVER, utm, ad: { n_media: '1', n_keyword: 'A', n_query: 'B' } }).keyword, 'A');
  assert.equal(classify({ ref: NAVER, utm, ad: { n_media: '1', n_query: 'B' } }).keyword, 'B');
  assert.equal(classify({ ref: NAVER, utm, ad: { n_media: '1' } }).keyword, 'utm검색어');
  assert.equal(classify({ ref: NAVER, ad: { n_media: '1' } }).keyword, 'ai 포토부스');
});

test('NaPm 은 tr 이 광고일 때만 검색 광고', () => {
  const napm = (tr: string) => classify({ ref: NAVER, ad: { napm: `ct=lx1|ci=0abc|tr=${tr}|hk=ff` } });
  for (const tr of ['sa', 'sa2', 'sa2_myc', 'pla', 'brnd', 'gfa']) assert.equal(napm(tr).channel, 'paid', tr);
  // 네이버 쇼핑 무료 노출 등 광고가 아닌 값
  for (const tr of ['slsl', 'sale', 'nsa']) assert.equal(napm(tr).channel, 'search', tr);
  assert.equal(napm('sa').source, 'naver_ads');
});

test('utm_medium=cpc 는 광고, 소스는 utm_source', () => {
  const r = classify({ utm: { source: 'naver', medium: 'cpc', campaign: '졸업식' } });
  assert.deepEqual([r.channel, r.source, r.campaign], ['paid', 'naver', '졸업식']);
  for (const medium of ['PPC', 'paid', 'sa']) assert.equal(classify({ utm: { source: 'ig', medium } }).channel, 'paid', medium);
  assert.equal(classify({ utm: { source: 'ig', medium: 'paid' } }).source, 'instagram');
});

test('gclid 는 구글 광고 (utm 이 같이 붙어도)', () => {
  assert.deepEqual([classify({ ref: 'https://www.google.com/', ad: { gclid: true } })].map((r) => [r.channel, r.source])[0], ['paid', 'google_ads']);
  assert.equal(classify({ utm: { source: 'google', medium: 'cpc' }, ad: { gclid: true } }).source, 'google_ads');
});

test('광고가 아닌 유입은 그대로: 네이버 검색 · 스마트스토어 · 클립 · utm', () => {
  const organic = classify({ ref: NAVER });
  assert.deepEqual([organic.channel, organic.source, organic.keyword], ['search', 'naver', 'ai 포토부스']);
  for (const host of ['smartstore.naver.com', 'm.smartstore.naver.com', 'brand.naver.com', 'shopping.naver.com', 'msearch.shopping.naver.com']) {
    const r = classify({ ref: `https://${host}/x` });
    assert.deepEqual([r.channel, r.source], ['referral', 'naver_store'], host);
  }
  assert.equal(classify({ ref: 'https://clip.naver.com/' }).source, 'naver_clip');
  const blog = classify({ utm: { source: 'naver_blog', medium: 'blog', campaign: '졸업식' } });
  assert.deepEqual([blog.channel, blog.source, blog.medium, blog.campaign], ['campaign', 'naver_blog', 'blog', '졸업식']);
  for (const [alias, key] of [['smartstore', 'naver_store'], ['place', 'naver_place'], ['navermap', 'naver_place'], ['clip', 'naver_clip']]) {
    assert.equal(classify({ utm: { source: alias } }).source, key);
  }
  assert.equal(classify({ utm: { source: 'mail_signature', medium: 'email' } }).channel, 'email');
  assert.equal(sourceLabel('naver_ads'), '네이버 검색광고');
});

test('문의함 문장: 광고 키워드와 첫 방문 검색어', () => {
  assert.equal(
    describeAttribution({
      channel: 'paid', source: 'naver_ads', landing: '/insights/graduation-ai-photo-booth', campaign: null,
      first_channel: 'search', first_source: 'naver', first_landing: '/', first_at: '2026-12-28T03:00:00.000Z',
      visits: 3, vid: 'v', sid: 's', medium: 'cpc', keyword: '졸업식포토부스', first_keyword: 'ai 포토부스',
    }),
    '검색 광고 · 네이버 · "졸업식포토부스" · 도착 /insights/graduation-ai-photo-booth · 첫 방문: 네이버 검색 "ai 포토부스" (12/28) · 방문 3회',
  );
});

/* ── 문의로 이어진 방문 집계 ─────────────── */

let n = 0;
function ev(over: Partial<AnalyticsEvent>): AnalyticsEvent {
  n += 1;
  return {
    id: `e${n}`, type: 'pageview', name: null, label: null, path: '/', locale: 'ko', vid: 'v1', sid: 's1',
    new_visitor: false, entry: false, internal: false, channel: 'direct', source: 'direct', medium: null, campaign: null,
    keyword: null, referrer: null, landing: '/', first_channel: null, first_source: null, first_keyword: null, first_landing: null,
    device: 'desktop', browser: 'Chrome', os: 'macOS', inapp: null, country: null, region: null, city: null, lang: null,
    dur: null, scroll: null, ts: new Date(1_800_000_000_000 + n * 1000), ...over,
  };
}
const paid = { channel: 'paid', source: 'naver_ads', keyword: '졸업식포토부스' } as const;

test('검색어·도착 페이지별로 견적 시작·요청·문의를 세션 기준으로 센다', () => {
  const s = summarize([
    ev({ ...paid, path: '/insights/a', first_channel: 'search', first_source: 'naver', first_keyword: 'ai 포토부스', first_landing: '/' }),
    ev({ ...paid, type: 'event', name: 'quote_view', path: '/quote' }),
    ev({ ...paid, type: 'event', name: 'quote_view', path: '/quote' }),
    ev({ ...paid, type: 'event', name: 'quote_request', path: '/quote' }),
    ev({ ...paid, type: 'event', name: 'inquiry_submit', path: '/quote' }),
    ev({ ...paid, sid: 's2', vid: 'v2', path: '/insights/a', new_visitor: true }),
    ev({ sid: 's3', vid: 'v3', path: '/' }),
  ]);
  const { last, first } = s.funnels;
  assert.deepEqual(last.keyword['졸업식포토부스'], { ss: 2, view: 1, request: 1, inquiry: 1 });
  assert.deepEqual(last.landing['/insights/a'], { ss: 2, view: 1, request: 1, inquiry: 1 });
  assert.equal(last.keyword[NO_KEYWORD].ss, 1);
  // 첫 방문 기준: 기록이 있으면 그 값, 예전 기록의 첫 방문은 이번 유입, 예전 기록의 재방문은 따로
  assert.deepEqual(first.keyword['ai 포토부스'], { ss: 1, view: 1, request: 1, inquiry: 1 });
  assert.equal(first.keyword['졸업식포토부스'].ss, 1);
  assert.equal(first.landing[NO_FIRST_TOUCH].ss, 1);
  assert.equal(s.channels.paid.ss, 2);
});

test('funnels 가 없는 예전 일별 요약과 합쳐도 깨지지 않는다', () => {
  const now = compactSummary(summarize([ev({ ...paid })]));
  const old = { ...summarize([ev({})]) } as Partial<Summary>;
  delete old.funnels;
  const merged = mergeSummaries([old as Summary, now, now]);
  assert.equal(merged.sessions, 3);
  assert.equal(merged.funnels.last.channel.paid.ss, 2);
});

/* ── 브라우저 흉내: 광고로 다시 들어오면 새 세션 ─────────────── */

test('기록기: 광고 클릭은 새 세션, 새로고침은 그대로 · 첫 방문 유입도 보낸다', async () => {
  const store = new Map<string, string>([['neander:analytics-debug', '1']]);
  const sent: Record<string, unknown>[] = [];
  const location = { search: '', pathname: '/', host: 'neander.co.kr', hostname: 'neander.co.kr' };
  const g = globalThis as unknown as Record<string, unknown>;
  g.window = { location, scrollY: 0, innerHeight: 800, localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } };
  g.document = { referrer: NAVER, visibilityState: 'visible', documentElement: { scrollHeight: 1000 } };
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 Chrome/130.0', maxTouchPoints: 0, language: 'ko' }, configurable: true });
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (_: unknown, init: { body: string }) => { sent.push(JSON.parse(init.body)); return new Response(null); }) as unknown as typeof fetch;
  // 전체 새로고침마다 모듈 상태(firstPageOfLoad)가 새로 시작하는 것을 흉내 낸다
  const visit = (search: string) => {
    location.search = search;
    delete load.cache[load.resolve('../../src/lib/analytics/tracker')];
    const mod = load('../../src/lib/analytics/tracker') as typeof import('../../src/lib/analytics/tracker');
    mod.trackPageview(location.pathname);
    return { mod, hit: sent.filter((h) => h.t === 'pv').at(-1) as { sid: string; s: SessionOrigin; f: SessionOrigin } };
  };
  try {
    const organic = visit('');
    const ad = visit('?n_media=27758&n_query=졸업식포토부스&n_keyword=졸업식포토부스&gclid=SECRET');
    const reload = visit('?n_media=27758&n_query=졸업식포토부스&n_keyword=졸업식포토부스&gclid=SECRET');
    const other = visit('?n_media=27758&n_keyword=축제포토부스');
    assert.notEqual(ad.hit.sid, organic.hit.sid);
    assert.equal(reload.hit.sid, ad.hit.sid);
    assert.notEqual(other.hit.sid, ad.hit.sid);
    assert.equal(ad.hit.s.ad?.gclid, true);
    assert.doesNotMatch(JSON.stringify(sent), /SECRET/);
    assert.equal(ad.hit.f.ad, undefined);
    const a = other.mod.inquiryAttribution();
    assert.deepEqual([a?.channel, a?.keyword, a?.first_channel, a?.first_keyword, a?.visits], ['paid', '축제포토부스', 'search', 'ai 포토부스', 3]);
  } finally {
    globalThis.fetch = realFetch;
    if (saved) Object.defineProperty(globalThis, 'navigator', saved);
    delete g.window;
    delete g.document;
  }
});
