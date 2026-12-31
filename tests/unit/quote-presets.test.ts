import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateQuote } from '../../src/lib/quote/engine';
import { QUOTE_PRESETS } from '../../src/lib/quote/presets';

/* 추천 구성을 고르자마자 경고가 뜨지 않게 한다 (2026-12-30 휴대폰 점검) */
for (const preset of QUOTE_PRESETS) {
  test(`preset ${preset.id} raises no warnings and its caption states the same guests`, () => {
    assert.deepEqual(calculateQuote(structuredClone(preset.input), 'ko').warnings, []);
    if (preset.id !== 'brand-popup') assert.match(preset.caption.ko, new RegExp(`${preset.input.attendees}명`));
  });
}
