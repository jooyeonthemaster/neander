export interface GalleryRow {
  start: number;
  end: number;
  /** Sum of the width/height ratios in the row. */
  sum: number;
}

/** A row this many times wider than tall looks right on a desktop page. */
const TARGET = 2.9;
const MAX_PER_ROW = 6;

/**
 * Split photos, in order, into rows whose photos share one height.
 * Nothing is cropped: each photo's width follows its own ratio.
 */
export function galleryRows(ratios: number[]): GalleryRow[] {
  const best: { cost: number; from: number }[] = [{ cost: 0, from: 0 }];
  for (let end = 1; end <= ratios.length; end++) {
    let sum = 0;
    let pick = { cost: Infinity, from: end - 1 };
    for (let start = end - 1; start >= 0 && end - start <= MAX_PER_ROW; start--) {
      sum += ratios[start];
      // Compare on a log scale so too-tall rows cost as much as too-short ones.
      const cost = best[start].cost + Math.log(sum / TARGET) ** 2;
      if (cost < pick.cost) pick = { cost, from: start };
    }
    best.push(pick);
  }

  const rows: GalleryRow[] = [];
  for (let end = ratios.length; end > 0; end = best[end].from) {
    const start = best[end].from;
    rows.unshift({ start, end, sum: ratios.slice(start, end).reduce((a, b) => a + b, 0) });
  }
  return rows;
}
