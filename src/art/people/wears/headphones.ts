import { box, type G, rect } from '../../../ui/pixels';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { curve, mirror, pts, stroke } from '../../raster';

/** Headphones: a band that some hair stands up through, and cups that go over everything. */

/** The band of the headphones. Under a hat only its ends show. */
export function band(p: Pen, t: Tone, hat = false): void {
  const all = pts`-12.6,-3 -12,-11 -7,-17.4 0,-19.6 7,-17.4 12,-11 12.6,-3`;
  for (const line of hat ? [all.slice(0, 2), all.slice(5)] : [all]) {
    p.stroke(line, 4.2, INK);
    p.stroke(line, 2.8, t[1]);
  }
  if (!hat) p.stroke(pts`-12.4,-5 -11.4,-11.6 -6.6,-17.6 0,-19.6`, 1.2, t[0]);
}

export function cups(p: Pen, t: Tone): void {
  for (const s of [-1, 1]) {
    p.shape(mirror(pts`10.2,-5.6 13.8,-5.8 15.8,-1 13.8,4.6 10.2,4.2`, s), s < 0 ? t[1] : t[2]);
    p.stroke(mirror(pts`13.4,-3.6 14.4,-0.8 13.4,2.4`, s), 0.8, s < 0 ? t[0] : t[1]);
  }
}

// ---- On the sprite. (x, y) is the top left of the head ----

export function smallBand(g: G, x: number, y: number, t: Tone): void {
  const band = curve([[x, y + 5], [x - 1, y - 3], [x + 5, y - 7], [x + 12, y - 5], [x + 14, y + 3]], false, 6);
  stroke(g, band, 4, INK);
  stroke(g, band, 2, t[1]);
  stroke(g, band.slice(18), 2, t[2]);
}

export function smallCups(g: G, x: number, y: number, t: Tone): void {
  box(g, x + 12, y + 3, 5, 9, t[2], INK);
  box(g, x - 4, y + 2, 8, 11, t[1], INK);
  rect(g, x - 2, y + 4, 3, 7, t[0]);
  rect(g, x - 1, y + 6, 2, 3, '#fdf0dc');
}
