import test from 'node:test';
import assert from 'node:assert/strict';
import { PERFUME, PERFUME_TOP_TIER, perfumeTierFor, perfumeTierList } from '../../src/lib/quote/catalog';
import { perfumeGuestCost } from '../../src/lib/quote/engine';
import { INSIGHTS } from '../../src/data/insights';

// 2026-12-07 사용자: 500명 이상이면 10ml 1인 1만원 정도
test('500 guests and more pay KRW 10,000 per 10 ml perfume', () => {
  assert.equal(perfumeTierFor(500).unit['10ml'], 10_000);
  assert.equal(perfumeTierFor(1200).unit['10ml'], 10_000);
  assert.equal(PERFUME_TOP_TIER.min, 500);
});

test('tiers cover every guest count without gaps and get cheaper as they grow', () => {
  for (let i = 1; i < PERFUME.tiers.length; i++) {
    assert.equal(PERFUME.tiers[i].min, PERFUME.tiers[i - 1].max + 1);
    for (const v of ['10ml', '50ml'] as const) assert.ok(PERFUME.tiers[i].unit[v] < PERFUME.tiers[i - 1].unit[v]);
  }
});

test('more guests never cost less in total', () => {
  for (const v of ['10ml', '50ml'] as const) {
    let prev = 0;
    for (let g = PERFUME.minGuests; g <= 1200; g++) {
      const { amount } = perfumeGuestCost(g, v);
      assert.ok(amount >= prev, `${v} ${g} guests: ${amount} < ${prev}`);
      prev = amount;
    }
  }
});

test('the written price guide lists the same per-guest prices as the quote engine', () => {
  const text = JSON.stringify(INSIGHTS);
  const man = (n: number) => `${(n / 10_000).toLocaleString('ko-KR')}만`;
  for (const t of PERFUME.tiers) assert.ok(text.includes(`${man(t.unit['10ml'])} / ${man(t.unit['50ml'])}`), `missing ${t.min}`);
  assert.match(perfumeTierList('10ml', 'ko', (n) => `${n}`), /500명\s이상\s10000$/);
});
