import type { CoreServiceKey } from '@/data/site';
import type { Insight } from '@/data/insights';

/* 안내 글에 나온 주력 체험 — 글 끝 「이 글에 나온 체험」에서 상품 페이지로 잇는다 (2026-12-01).
   한국어 본문에서 두 번 이상, 그리고 가장 많이 나온 체험의 1/4 이상 나온 것만 고른다 —
   향수 체험 글의 「분석용 키오스크」처럼 곁들인 것은 뺀다. 영문 글도 같은 목록을 쓴다. */
const PATTERNS: [CoreServiceKey, RegExp][] = [
  ['acscent', /향수|조향/g],
  ['photoBooth', /포토부스/g],
  ['rental', /키오스크/g],
];

export function guideServices(item: Pick<Insight, 'ko'>, min = 2): CoreServiceKey[] {
  const text = JSON.stringify(item.ko.blocks) + item.ko.title + item.ko.description;
  const counts = PATTERNS.map(([key, re]) => [key, (text.match(re) ?? []).length] as const);
  const top = Math.max(...counts.map(([, n]) => n));
  return counts
    .filter(([, n]) => n >= min && n * 4 >= top)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);
}
