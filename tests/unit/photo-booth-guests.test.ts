import assert from 'node:assert/strict';
import test from 'node:test';
import { COMMON } from '../../src/lib/quote/catalog';
import { calculateQuote, defaultOptions, type PhotoBoothOptions, type QuoteInput } from '../../src/lib/quote/engine';

/* 2026-12-31: 인원을 바꿔 넣어도 포토부스 처리량이 드러나지 않는다 · 충청 운송비 20만 */
const input = (attendees: number, options: Partial<PhotoBoothOptions> = {}, extra: Partial<QuoteInput> = {}): QuoteInput => ({
  eventType: 'popup', eventDate: '', days: 1, hoursPerDay: 6, attendees, region: 'seoul', extraStaff: 0,
  items: [{ key: 'photoBooth', options: { ...(defaultOptions('photoBooth').options as PhotoBoothOptions), ...options } }], ...extra,
});

for (const lang of ['ko', 'en'] as const) {
  test(`booth messages are the same for any guest count within the included prints (${lang})`, () => {
    for (const templateSlugs of [['ai-hanbok-booth'], ['ai-fortune-robot'], ['ai-palm-reading', 'ai-face-reading']]) {
      const seen = new Set<string>();
      for (const booths of [1, 2, 3]) for (let n = 10; n <= 700; n += 10) {
        const { warnings, notes } = calculateQuote(input(n, { booths, templateSlugs }), lang);
        seen.add(JSON.stringify([warnings, notes]));
      }
      assert.equal(seen.size, 1);
    }
  });
}

test('running out of included prints still warns', () => {
  assert.match(calculateQuote(input(701), 'ko').warnings.join(), /인화 추가/);
});

test('Chungcheong / West Gangwon transport is KRW 200,000', () => {
  assert.equal(COMMON.travel.central, 200_000);
  assert.ok(calculateQuote(input(50, {}, { region: 'central' }), 'ko').lines.some((l) => l.amount === 200_000));
});
