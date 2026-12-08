import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMON, PHOTO_BOOTH } from '../../src/lib/quote/catalog';
import { calculateQuote, defaultOptions, getPhotoBoothThroughput, type PhotoBoothOptions, type QuoteInput } from '../../src/lib/quote/engine';

/* 2026-12-09 사용자: 포토부스 처리 인원을 넘으면 「부스를 늘리세요」 경고 · 충청 운송비 10만 → 20만 */

const booth = (extra: Partial<PhotoBoothOptions> = {}): PhotoBoothOptions => ({ ...(defaultOptions('photoBooth').options as PhotoBoothOptions), ...extra });
const input = (attendees: number, options: PhotoBoothOptions, extra: Partial<QuoteInput> = {}): QuoteInput => ({
  eventType: 'popup', eventDate: '', days: 1, hoursPerDay: 6, attendees, region: 'seoul', extraStaff: 0,
  items: [{ key: 'photoBooth', options }], ...extra,
});
const boothWarnings = (q: QuoteInput) => calculateQuote(q, 'ko').warnings.filter((w) => w.includes('줄이 길어집니다') || w.includes('모자라니'));

test('one booth serves 25 an hour; saju, face and palm reading 15', () => {
  const day = { attendees: 1, days: 1, hoursPerDay: 6 };
  assert.equal(getPhotoBoothThroughput(booth(), day).capacity, 150);
  for (const slug of ['ai-fortune-robot', 'ai-face-reading', 'ai-palm-reading']) {
    assert.equal(getPhotoBoothThroughput(booth({ templateSlugs: ['ai-hanbok-booth', slug] }), day).capacity, 90, slug);
  }
});

test('no warning while the booths can serve everyone', () => {
  assert.deepEqual(boothWarnings(input(150, booth())), []);
  assert.deepEqual(boothWarnings(input(90, booth({ templateSlugs: ['ai-fortune-robot'] }))), []);
  // 이틀이면 두 배를 받는다
  assert.deepEqual(boothWarnings(input(300, booth(), { days: 2 })), []);
});

test('a one-booth saju quote for 150 guests recommends two booths', () => {
  const [warning, ...rest] = boothWarnings(input(150, booth({ templateSlugs: ['ai-fortune-robot'] })));
  assert.equal(rest.length, 0);
  assert.match(warning, /약 90명/);
  assert.match(warning, /2대로 늘리면/);
  assert.match(warning, /입력과 풀이/);
});

test('beyond three booths it asks for longer hours or a consultation', () => {
  const [warning] = boothWarnings(input(600, booth({ booths: 3, templateSlugs: ['ai-fortune-robot'] })));
  assert.match(warning, new RegExp(`최대 ${PHOTO_BOOTH.maxBooths}대로도 모자라니`));
});

test('Chungcheong / West Gangwon transport is KRW 200,000', () => {
  assert.equal(COMMON.travel.central, 200_000);
  const q = calculateQuote(input(50, booth(), { region: 'central' }), 'ko');
  assert.ok(q.lines.some((l) => l.amount === 200_000), 'transport line of 200,000');
});
