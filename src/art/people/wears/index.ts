import { type DJ, EYEWEAR, HEADWEAR, type Wear } from '../../../core/dj';
import type { G } from '../../../ui/pixels';
import type { Tone } from '../../palette';
import { Pen } from '../../pen';
import { pts } from '../../raster';
import { cigarette } from './cigarette';
import { GLASS } from './eyewear';
import { band, cups } from './headphones';
import { HEADGEAR } from './headwear';
import type { Icon } from './Icon';
import { chain, grill, loop } from './jewellery';

/** What this DJ has on their head and over their eyes, if anything. */
export function headwearOf(d: DJ): (typeof HEADGEAR)[keyof typeof HEADGEAR] | undefined {
  const w = HEADWEAR.find((w) => d.wears.includes(w));
  return w && HEADGEAR[w];
}
export function eyewearOf(d: DJ): (typeof GLASS)[keyof typeof GLASS] | undefined {
  const w = EYEWEAR.find((w) => d.wears.includes(w));
  return w && GLASS[w];
}

/** Each thing by itself, for the buttons in the editor. The pen is the middle of the head it would be on. */
const ICONS: Record<Wear, Icon & { draw(p: Pen, t: Tone): void }> = {
  phones: {
    wide: 34,
    middle: -6,
    draw(p, t) {
      band(p, t);
      cups(p, t);
    },
  },
  hat: { ...HEADGEAR.hat.icon, draw: HEADGEAR.hat.close },
  cap: { ...HEADGEAR.cap.icon, draw: HEADGEAR.cap.close },
  horns: { ...HEADGEAR.horns.icon, draw: HEADGEAR.horns.close },
  crown: { ...HEADGEAR.crown.icon, draw: HEADGEAR.crown.close },
  shades: { ...GLASS.shades.icon, draw: GLASS.shades.close },
  hearts: { ...GLASS.hearts.icon, draw: GLASS.hearts.close },
  visor: { ...GLASS.visor.icon, draw: GLASS.visor.close },
  cig: { wide: 18, middle: 6, draw: (p) => cigarette(p.at(-13, 0)) },
  grill: { wide: 14, middle: 8, draw: grill },
  hoops: {
    wide: 18,
    middle: 0,
    draw(p) {
      for (const s of [-1, 1]) loop(p, s * 5, 0, 3.6);
    },
  },
  ring: { wide: 14, middle: 0, draw: (p) => loop(p, 0, 0, 5) },
  tattoo: { wide: 14, middle: -9, draw: (p) => p.shape(pts`2.4,-16 -5,-8 -1,-8 -2.6,-2 5,-11 1,-11`, '#8fa0ff', 'sharp') },
  chain: { wide: 22, middle: 22, draw: chain },
};

/** One thing to wear by itself. (x, y) is its middle and `size` how wide it may be. */
export function drawWear(g: G, x: number, y: number, size: number, w: Wear, t: Tone): void {
  const { wide, middle, draw } = ICONS[w];
  const u = size / wide;
  draw(new Pen(g, x, y - middle * u, u), t);
}
