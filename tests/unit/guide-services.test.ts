import assert from 'node:assert/strict';
import test from 'node:test';
import { getInsight } from '../../src/data/insights';
import { guideServices } from '../../src/lib/guide-services';

/* 2026-12-01: 안내 글 끝 「이 글에 나온 체험」 — 글의 주제인 체험만, 곁들인 것은 빼고 */
test('guides link to the products they are about', () => {
  const of = (slug: string) => guideServices(getInsight(slug)!);
  assert.deepEqual(of('event-ai-perfume-experience'), ['acscent']); // 분석용 키오스크는 곁들인 것
  assert.deepEqual(of('ai-photo-booth-rental'), ['photoBooth']);
  assert.deepEqual([...of('ai-fortune-kiosk-rental')].sort(), ['photoBooth', 'rental']);
  assert.deepEqual(of('popup-experience-booth-checklist'), []);
});
