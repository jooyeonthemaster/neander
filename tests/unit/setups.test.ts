import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { INSIGHTS } from '../../src/data/insights';

/* 추천 구성 카드의 그림이 모두 있는지 — 없으면 npx tsx scripts/setups/make-setups.ts */
test('every recommended setup has its illustration', () => {
  const srcs = new Set(INSIGHTS.flatMap((g) => [...g.ko.blocks, ...g.en.blocks]).flatMap((b) => (b.type === 'setups' ? b.items.map((i) => i.image.src) : [])));
  assert.ok(srcs.size > 10);
  for (const src of srcs) assert.ok(existsSync(join(process.cwd(), 'public', src)), src);
});
