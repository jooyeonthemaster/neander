import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyOrigin, parseUserAgent, sourceLabel, CHANNEL_LABELS } from '../../src/lib/analytics/sources';
import { summarize, type AnalyticsEvent } from '../../src/lib/analytics/aggregate';

const OWN = ['neander.co.kr', 'www.neander.co.kr'];
const KAKAO = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 KAKAOTALK 11.0.0';
const NAVER = 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36 NAVER(inapp; search; 2000; 12.8.1)';
const pick = (landing: string, ua = '', ref = '', utm = {}) => {
  const { channel, source } = classifyOrigin({ ref, utm, landing }, ua ? parseUserAgent(ua, 5).inApp : null, OWN);
  return [channel, source];
};

test('부스 결과 페이지로 시작하면 리퍼러가 없어도 부스 QR', () => {
  assert.deepEqual(pick('/booth/photo/xxx'), ['booth', 'booth-photo']);
  assert.equal(CHANNEL_LABELS.booth, '부스 QR');
  assert.equal(sourceLabel('booth-video'), '부스 영상 QR');
});

test('카카오톡 · 네이버 앱으로 열어도, 리퍼러 · utm 이 있어도 부스 QR 이 먼저다', () => {
  assert.deepEqual(pick('/booth/photo/xxx', KAKAO), ['booth', 'booth-photo']);
  assert.deepEqual(pick('/booth/photo/xxx', NAVER), ['booth', 'booth-photo']);
  assert.deepEqual(pick('/booth/video/xxx', '', 'https://m.search.naver.com/search.naver?query=x'), ['booth', 'booth-video']);
  assert.deepEqual(pick('/booth/photo/xxx', '', '', { source: 'instagram', medium: 'social' }), ['booth', 'booth-photo']);
});

test('부스 QR 은 광고 표시가 붙어 있어도 광고보다 먼저, 다른 페이지의 광고 클릭은 유료 광고', () => {
  const ad = { n_media: '27758', n_keyword: '포토부스 대여' };
  const at = (landing: string) => classifyOrigin({ ref: '', utm: {}, ad, landing }, null, OWN).channel;
  assert.equal(at('/booth/photo/xxx'), 'booth');
  assert.equal(at('/quote'), 'paid');
});

test('영어 주소(/en/booth/video/…)도 부스 영상 QR', () => {
  assert.deepEqual(pick('/en/booth/video/xxx'), ['booth', 'booth-video']);
});

test('비슷한 경로와 다른 첫 페이지는 원래 채널 그대로', () => {
  assert.deepEqual(pick('/'), ['direct', 'direct']);
  assert.deepEqual(pick('/', KAKAO), ['social', 'kakaotalk']);
  assert.deepEqual(pick('/services/booth/photo'), ['direct', 'direct']);
  assert.deepEqual(pick('/booths'), ['direct', 'direct']);
});

/* ── 브라우저 흉내: 실제 기록기가 보내는 내용으로 확인 ─────────────── */

function browser(pathname: string, userAgent = 'Mozilla/5.0 (iPhone) Safari/604.1') {
  const store = new Map<string, string>();
  const sent: string[] = [];
  const g = globalThis as unknown as Record<string, unknown>;
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  g.window = { location: { search: '', pathname, host: 'neander.co.kr', hostname: 'neander.co.kr' }, localStorage: storage, scrollY: 0, innerHeight: 800 };
  g.document = { referrer: '', visibilityState: 'visible', documentElement: { scrollHeight: 1000 } };
  g.Blob = class { text: string; constructor(parts: string[]) { this.text = parts.join(''); } };
  Object.defineProperty(globalThis, 'navigator', {
    value: { userAgent, maxTouchPoints: 5, language: 'ko-KR', webdriver: false, sendBeacon: (_: string, b: { text: string }) => { sent.push(b.text); return true; } },
    configurable: true,
  });
  return { store, payloads: () => sent.map((s) => JSON.parse(s)).filter((p) => p.t !== 'eng') };
}

const channelOf = (p: { s: Parameters<typeof classifyOrigin>[0] }) => classifyOrigin(p.s, null, OWN).channel;

test('세션 단위: 부스 → 홈 · 행동 · 견적 묶음은 모두 부스, 첫 유입도 부스', async () => {
  const { payloads } = browser('/booth/photo/xxx');
  const t = await import('../../src/lib/analytics/tracker');
  t.trackPageview('/booth/photo/xxx');
  t.trackPageview('/');
  t.trackEvent('click_cta', 'home:quote');
  t.sendQuoteActions('J'.repeat(20), 0, '[]');
  const list = payloads();
  assert.deepEqual(list.map((p) => p.t), ['pv', 'pv', 'ev', 'qa']);
  assert.equal(new Set(list.map((p) => p.sid)).size, 1);
  assert.deepEqual(list.map(channelOf), ['booth', 'booth', 'booth', 'booth']);
  const a = t.inquiryAttribution();
  assert.deepEqual([a?.channel, a?.source, a?.first_channel, a?.first_source], ['booth', 'booth-photo', 'booth', 'booth-photo']);
});

test('세션 단위: 홈으로 들어와 나중에 부스 페이지를 보면 원래 채널 유지', async () => {
  const { payloads, store } = browser('/');
  // 1시간 전에 끝난 부스 방문이 있어도 새 방문은 새 첫 페이지로 가른다
  store.set('neander:analytics-session', JSON.stringify({ id: 'OLDSESSION123456', last: Date.now() - 3_600_000, seq: 1, nv: true, origin: { ref: '', utm: {}, landing: '/booth/photo/xxx' } }));
  const t = await import('../../src/lib/analytics/tracker');
  t.trackPageview('/services');
  t.trackPageview('/en/booth/photo/yyy');
  const list = payloads();
  assert.equal(list[1].path, '/booth/photo/yyy');
  assert.deepEqual(list.map(channelOf), ['direct', 'direct']);
});

test('집계: 부스 밖 페이지까지 간 부스 방문만 「홈으로 넘어간 손님」', () => {
  const ev = (sid: string, path: string, channel: AnalyticsEvent['channel'], s: number): AnalyticsEvent => ({
    id: `${sid}${s}`, type: 'pageview', name: null, label: null, path, locale: 'ko', vid: `v${sid}`, sid, new_visitor: true, entry: s === 0,
    internal: false, channel, source: 'x', medium: null, campaign: null, keyword: null, referrer: null, landing: null,
    first_channel: null, first_source: null, first_keyword: null, first_landing: null, device: 'mobile',
    browser: 'Safari', os: 'iOS', inapp: null, country: 'KR', region: null, city: null, lang: 'ko', dur: 5000, scroll: 10,
    ts: new Date(Date.UTC(2026, 11, 31, 3, 0, s)),
  });
  const s = summarize([
    ev('a', '/booth/photo/1', 'booth', 0), ev('a', '/', 'booth', 1),
    ev('b', '/booth/photo/2', 'booth', 0), ev('b', '/booth/video/2', 'booth', 1),
    ev('c', '/', 'direct', 0), ev('c', '/booth/photo/3', 'direct', 1),
  ]);
  assert.equal(s.channels.booth.ss, 2);
  assert.equal(s.boothCrossed, 1);
});
