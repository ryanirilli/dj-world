import { fill } from '../../art/raster';
import { drawSea, drawSky, turn } from '../../art/sky';
import { type G, rect } from '../../ui/pixels';
import { MARGIN } from './layers';

/** What everything far away fades into. */
export const haze = (night: number): string => turn(['#7a3560', '#3a2058', '#15163c'], night);
/** The light on everything, for the whole picture to be multiplied by. */
export const lightAt = (night: number): string => turn(['#ffe0c0', '#fff4f6', '#e6e6ff'], night);

/** The sky and sea with the horizon at `hy`. The sun goes down in it, then the moon comes up. */
export function dusk(
  g: G,
  w: number,
  h: number,
  hy: number,
  night: number,
  o: { sun: number; size?: number; moon?: number; moonY?: number; seed?: number; clouds?: number },
): void {
  const wide = w + MARGIN * 2;
  const at = (v: number) => (v * w + MARGIN) / wide;
  const size = o.size ?? Math.min(w, h) * 0.16;
  drawSky(g, -MARGIN, 0, wide, hy, {
    night,
    sun: at(o.sun),
    size,
    sunk: night / 0.45,
    moon: o.moon === undefined ? undefined : at(o.moon),
    moonY: o.moonY,
    seed: o.seed ?? 2,
    clouds: o.clouds,
  });
  drawSea(g, -MARGIN, hy, wide, h - hy, { night, glow: at(night < 0.55 ? o.sun : (o.moon ?? o.sun)), size: night < 0.55 ? size : 14 });
}

/** A yacht at anchor with its lights on. */
export function yacht(g: G, x: number, y: number, s: number, night: number): void {
  const [hull, dark] = [turn(['#fff0dc', '#c8a8c8', '#8d90c8'], night), turn(['#8a4a72', '#4a3068', '#1c2150'], night)];
  fill(g, [[x - 13 * s, y - 4 * s], [x + 15 * s, y - 5 * s], [x + 11 * s, y], [x - 11 * s, y]], hull);
  rect(g, x - 11 * s, y - 1, 22 * s, 1, dark);
  rect(g, x - 9 * s, y - 7 * s, 17 * s, 3 * s, hull);
  rect(g, x - 7 * s, y - 10 * s, 11 * s, 3 * s, hull);
  for (let k = 0; k < 5; k++) rect(g, x + (k * 3 - 7) * s, y - 6 * s, 2 * s, Math.max(1, s), night > 0.3 ? '#ffd98a' : dark);
  rect(g, x - 2 * s, y - 15 * s, 1, 5 * s, dark);
}
