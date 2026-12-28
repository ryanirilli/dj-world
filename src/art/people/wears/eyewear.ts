import type { EYEWEAR } from '../../../core/dj';
import { box, type G, paint, rect, sprite } from '../../../ui/pixels';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { pixels, pts } from '../../raster';
import type { Icon } from './Icon';

/** Something over the eyes, so that they are not drawn on a sprite. */
interface Eyewear {
  icon: Icon;
  /** On the sprite. (x, y) is the top left of the head. */
  small(g: G, x: number, y: number, t: Tone): void;
  close(p: Pen, t: Tone): void;
}

/** Round shades with the sunset in them. */
export function shades(p: Pen, glass: string, glow: string): void {
  for (const s of [-1, 1]) {
    p.dot(s * 4.9 + 0.5, -1.2, 4.2, INK);
    p.dot(s * 4.9 + 0.5, -1.2, 3.4, glass);
    p.within([[s * 4.9 - 3, -1], [s * 4.9 + 0.5, -4.6], [s * 4.9 + 4, -1], [s * 4.9 + 0.5, 2.2]], () => p.rect(s * 4.9 - 3.4, -4.6, 8, 2.8, glow));
    p.stroke([[s * 4.9 - 1.6, -2.2], [s * 4.9 + 0.2, -3.8]], 0.8, '#fff4dc');
    p.stroke([[s * 9 + 0.4, -1.8], [s * 11, -2.2]], 0.8, INK);
  }
  p.stroke([[-0.8, -1.8], [1.6, -1.8]], 0.8, INK);
}

/** The bar from the ear over the nose on a sprite, and where the two glasses go. */
const bar = (g: G, x: number, y: number): void => rect(g, x + 1, y + 5, 12, 1, INK);
const GLASSES = [3, 8] as const;

export const GLASS: Record<(typeof EYEWEAR)[number], Eyewear> = {
  shades: {
    icon: { wide: 21, middle: -1 },
    small(g, x, y, [light, base]) {
      bar(g, x, y);
      for (const gx of GLASSES) {
        box(g, x + gx, y + 4, 5, 5, base, INK);
        rect(g, x + gx + 1, y + 5, 2, 1, light);
      }
    },
    close: (p, t) => shades(p, t[1], t[0]),
  },
  hearts: {
    icon: { wide: 22, middle: -1 },
    small(g, x, y, [light, base]) {
      bar(g, x, y);
      const heart = sprite(7, 6, (s) =>
        paint(s, pixels`
        BB.BB
        BLBBB
        .BBB.
        ..B..
      `, 1, 1, { B: base, L: light }), INK);
      for (const gx of GLASSES) g.drawImage(heart, x + gx - 1, y + 3);
    },
    close(p, t) {
      for (const s of [-1, 1]) {
        const x = s * 5 + 0.5;
        p.shape([[x, 4], [x - 4.6, -1], [x - 4, -4.4], [x - 1.8, -4.8], [x, -3], [x + 1.8, -4.8], [x + 4, -4.4], [x + 4.6, -1]], t[1], 'sharp');
        p.stroke([[x - 2.8, -1.4], [x - 2.4, -3.2]], 1, t[0]);
        p.stroke([[s * 9.4 + 0.5, -2.4], [s * 11, -2.6]], 0.8, INK);
      }
      p.stroke([[-0.4, -2.2], [1.4, -2.2]], 0.9, INK);
    },
  },
  /** One piece of glass from ear to ear. */
  visor: {
    icon: { wide: 26, middle: -2 },
    small(g, x, y, [light, base, dark]) {
      bar(g, x, y);
      box(g, x + 2, y + 4, 12, 5, base, INK);
      rect(g, x + 3, y + 5, 10, 1, light);
      rect(g, x + 3, y + 7, 10, 1, dark);
      rect(g, x + 5, y + 5, 1, 3, '#ffffff');
    },
    close(p, t) {
      const glass = pts`
        -11.6,-5 -5,-5.8 0.5,-6 6,-5.8 12,-5 11.6,-0.6 7,2.4 2.6,1.4 0.5,-0.2 -1.6,1.4 -6,2.4 -11.2,-0.6
      `;
      p.shape(glass, t[1]);
      p.within(glass, () => {
        p.rect(-13, -7, 26, 2.6, t[0]);
        p.rect(-13, 0, 26, 3, t[2]);
        p.stroke([[-8, 2], [-4.6, -6]], 1.2, '#ffffff');
        p.stroke([[-5.4, 2], [-2.4, -5]], 0.7, '#ffffff');
      });
    },
  },
};
