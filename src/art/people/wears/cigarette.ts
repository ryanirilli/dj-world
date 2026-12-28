import { box, type G, rect } from '../../../ui/pixels';
import { INK } from '../../palette';
import type { Pen } from '../../pen';
import { pts } from '../../raster';

/** Hanging from the corner of the mouth, with a curl of smoke. */
export function cigarette(p: Pen): void {
  p.stroke([[4.6, 7.6], [14.6, 10]], 3.2, INK);
  p.stroke([[5, 7.7], [8, 8.4]], 1.8, '#f0a04c');
  p.stroke([[8, 8.4], [13.4, 9.7]], 1.8, '#fff8ec');
  p.dot(14.4, 9.9, 1.2, '#ff5a3c');
  p.dot(14.2, 9.6, 0.5, '#ffd63d');
  p.stroke(pts`15.4,7.4 17.4,4 15.6,0.6 18,-3 17,-6.4`, 1.3, '#a49dd0');
  p.stroke(pts`15.4,7.4 17.4,4 15.6,0.6 17.4,-2`, 0.7, '#e4def4');
}

/** The same on a sprite. (x, y) is the top left of the head. */
export function smallCigarette(g: G, x: number, y: number): void {
  const cy = y + 12;
  box(g, x + 9, cy - 1, 9, 4, INK);
  rect(g, x + 10, cy, 2, 2, '#f0a04c');
  rect(g, x + 12, cy, 4, 2, '#fff8ec');
  rect(g, x + 16, cy, 1, 2, '#ff5a3c');
  for (const [dx, dy] of pts`17,-3 18,-5 17,-7 18,-9 19,-11`) rect(g, x + dx, cy + dy, 1, 2, '#c9c2ec');
}
