// Writes the width/height ratio of every local portfolio photo, so the gallery
// can lay out its rows before the photos load. Run after adding photos.
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const catalog = JSON.parse(readFileSync('src/data/portfolio-catalog.json', 'utf8'));
const paths = [...new Set(catalog.flatMap((item) => item.images ?? []))].filter((src) => src.startsWith('/')).sort();
const entries = await Promise.all(paths.map(async (src) => {
  const { width, height, orientation = 1 } = await sharp(`public${src}`).metadata();
  return [src, Number((orientation >= 5 ? height / width : width / height).toFixed(4))];
}));
writeFileSync('src/data/portfolio-image-ratios.json', `${JSON.stringify(Object.fromEntries(entries), null, 2)}\n`);
console.log(`${entries.length} photos`);
