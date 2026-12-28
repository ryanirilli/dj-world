import { noise } from '../../../core/math';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { pts, type P } from '../../raster';
import type { Hairstyle } from './Hairstyle';

/** The small one: a rough ball as wide as the shoulders, with the face cut out of it. */
const BALL = Array.from({ length: 25 }, (_, j) =>
  Array.from({ length: 28 }, (_, i) => {
    const d = Math.hypot((i - 13.5) / 13.4, (j - 12) / 12.4) + ((i * 7 + j * 5) % 4) * 0.015;
    // Column 6 is over the ear.
    if (d > 1 || (j > 14 && i > 9 && i < 20) || (j > 21 && i > 6 && i < 22)) return '.';
    if ((i * 5 + j * 3) % 11 === 0 && i + j < 20 && d < 0.85) return 'L';
    return i + j > 30 || (i * 3 + j * 7) % 9 === 0 || (j > 12 && i > 7 && i < 21) ? 'h' : 'H';
  }).join(''),
);

/** Its tight curls. The hair behind the head and over the brow share them, so they read as one. */
function fuzz(p: Pen, hair: Tone): void {
  p.patch(pts`8,-28 24,-16 23,8 10,10 16,-6`, hair[2]);
  for (let i = 0; i < 170; i++) {
    const [cx, cy] = [-22 + noise(i) * 44, -28 + noise(i + 200) * 37];
    p.dot(cx, cy, 0.9, cx + cy < -22 ? hair[0] : hair[2]);
  }
}

function ball(p: Pen, { hair }: { hair: Tone }): void {
  const ball = pts`-14,9 -20.4,2 -22,-8 -18.6,-19 -10,-26 0,-28 10.4,-26 19,-19 22.4,-8 20.8,2 14.4,9 0,6`;
  p.shape(ball, hair[1]);
  p.within(ball, () => fuzz(p, hair));
}

/** An Afro as wide as the shoulders. */
export const afro: Hairstyle = {
  loose: true,
  coversEars: true,
  small: { x: -6, y: -12, rows: BALL },
  behind: ball,
  front(p, { hair }) {
    // Only the hairline is inked: everywhere else this runs into the hair behind.
    const line = pts`-11.4,0 -9.8,-5.6 -6.6,-9 -2,-10.4 2.6,-10.2 7,-8.6 10,-5.2 11.6,0`;
    const front: P[] = [...line, [13, -8], [11.4, -14], [6, -19], [0, -20], [-6, -19], [-11, -14], [-12.8, -8]];
    p.patch(front, hair[1]);
    p.within(front, () => fuzz(p, hair));
    p.stroke(line, 0.9, INK);
  },
  back: ball,
};
