import assert from 'node:assert/strict';
import test from 'node:test';
import { galleryRows } from '../../src/lib/gallery-rows';
import catalog from '../../src/data/portfolio-catalog.json';
import ratios from '../../src/data/portfolio-image-ratios.json';

test('gallery rows keep every photo in order', () => {
  for (const list of [[], [1.5], [0.75, 0.75, 0.75, 0.75], [1.78, 1.33, 1.33, 1.33, 1.33, 0.67, 1.33], Array(12).fill(0.46)]) {
    const rows = galleryRows(list);
    assert.deepEqual(rows.flatMap((r) => list.slice(r.start, r.end)), list);
  }
});

test('a portrait photo shares its row with landscape photos', () => {
  const rows = galleryRows([1.78, 1.33, 1.33, 1.33, 1.33, 0.67, 1.33]);
  const row = rows.find((r) => r.start <= 5 && r.end > 5)!;
  assert.ok(row.end - row.start > 1 && row.sum > 2);
});

test('every local portfolio photo has a stored ratio', () => {
  const known = ratios as Record<string, number>;
  const missing = catalog.flatMap((item) => item.images ?? []).filter((src) => src.startsWith('/') && !known[src]);
  assert.deepEqual(missing, [], 'run: node scripts/portfolio-image-ratios.mjs');
});
