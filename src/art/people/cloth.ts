import type { Choice } from '../../core/dj';
import { noise } from '../../core/math';
import { C } from '../../ui/pixels';
import type { Tone } from '../palette';
import type { Pen } from '../pen';
import { blend, type P } from '../raster';

/** Where a pixel is on the jacket of a sprite, `w` wide. `h` is how much of it a booth leaves in view. */
interface Thread {
  i: number;
  j: number;
  w: number;
  h: number;
}
interface Cloth {
  shirt: { base: string; dark: string };
  /** On the sprite: the colour of one pixel, or null where the jacket shows. */
  small(at: Thread, t: Tone): string | null;
  /** Up close, all over the shape of the jacket that is being drawn. */
  close(p: Pen, t: Tone): void;
  /** Stays off the sleeves. */
  bodyOnly?: true;
  /** The back is plain. */
  frontOnly?: true;
  /** The band round the hips, where it isn't red. */
  hem?: string;
}

const NIGHT = { base: '#3a3364', dark: '#221c48' };
const MILK = { base: '#fdf0dc', dark: '#cdb4cc' };
const STEEL = '#e4def4';
/** The columns or rows of a repeating print. */
const each = (from: number, to: number, draw: (i: number) => void): void => {
  for (let i = from; i < to; i++) draw(i);
};

/** What jackets are made of, and the shirt that goes with each. */
export const CLOTH: Record<Choice<'cloth'>, Cloth> = {
  studs: {
    shirt: { base: '#7a3cc8', dark: '#4a2090' },
    small: ({ i, j }) => (j < 6 && j % 2 && i % 2 ? STEEL : null),
    close: (p) => each(0, 2, (j) => each(-8, 9, (i) => p.dot(i * 2.8 + j * 1.4, 11.4 + j * 2.8 + Math.abs(i) * 0.35, 0.8, i < 0 ? '#ffffff' : '#c9c2ec'))),
  },
  leopard: {
    shirt: { base: '#9a3cc0', dark: '#5c2488' },
    small: ({ i, j }) => ((i * 5 + j * 3) % 7 === 0 ? '#5c2b3c' : null),
    close: (p) => each(-10, 14, (j) => each(-2, 15, (i) => {
      const [x, y] = [-28 + i * 4.6 + (j & 1) * 2.3 + noise(i + j * 13), 4 + j * 3.8 + noise(i * 3 + j) * 1.4];
      p.dot(x, y, 1.4, '#5c2b3c');
      p.dot(x + 0.3, y + 0.2, 0.6, '#d8803c');
    })),
  },
  quilt: {
    shirt: NIGHT,
    hem: NIGHT.base,
    small: ({ i, j, w }, t) => (j % 5 === 4 ? t[2] : j % 5 === 0 && i < w / 2 ? blend(t[1], '#ffffff', 0.4) : null),
    close: (p, t) => each(-8, 12, (j) => {
      p.rect(-42, 14 + j * 6, 84, 1, t[2]);
      p.rect(-42, 15.2 + j * 6, 40, 0.8, t[0]);
    }),
  },
  plaid: {
    shirt: NIGHT,
    hem: NIGHT.base,
    small: ({ i, j }) => (i % 4 === 1 && j % 4 === 1 ? '#fdf0dc' : i % 4 === 1 || j % 4 === 1 ? '#5c1f3c' : null),
    close(p) {
      each(-6, 7, (i) => p.rect(i * 6.4 + 1, -34, 2.2, 122, '#5c1f3c'));
      each(-6, 12, (j) => p.rect(-42, 3 + j * 6.4, 84, 2.2, '#5c1f3c'));
      each(-6, 7, (i) => p.rect(i * 6.4 + 4.6, -34, 0.6, 122, '#ffc0a8'));
      each(-6, 12, (j) => p.rect(-42, 6.8 + j * 6.4, 84, 0.6, '#ffc0a8'));
    },
  },
  zips: {
    shirt: { base: '#2f9c98', dark: '#1c6272' },
    bodyOnly: true,
    frontOnly: true,
    small: ({ i, j }) => (i === (j >> 1) + 1 && j < 8 ? STEEL : null),
    close(p) {
      for (const s of [-1, 1]) {
        p.stroke([[s * 16.6, 18], [s * 12.6, 30]], 0.9, STEEL);
        p.dot(s * 12.6, 31, 0.9, '#ffffff');
      }
    },
  },
  flames: {
    shirt: MILK,
    bodyOnly: true,
    small({ i, j, h }) {
      const lick = (i * 7) % 5;
      return j > h - 2 - lick ? C.gold : j > h - 4 - lick ? '#f07c3e' : null;
    },
    close(p) {
      p.rect(-32, 37, 64, 60, '#ffd63d');
      each(-8, 9, (i) => {
        const tall = 9 + noise(i + 20) * 9;
        const flame = (points: P[], color: string) => p.patch(points.map(([x, y]) => [i * 3.6 + x, y]), color);
        flame([[-2.6, 38], [-1.8, 36 - tall * 0.5], [0.8, 36 - tall], [2, 36 - tall * 0.45], [2.8, 38]], '#f07c3e');
        flame([[-1.4, 38], [0.2, 37 - tall * 0.55], [1.6, 38]], '#ffd63d');
      });
    },
  },
  track: {
    shirt: MILK,
    small: ({ i, w }) => (i === 1 || i === 3 || i === w - 2 || i === w - 4 ? '#ffffff' : null),
    close(p) {
      for (const s of [-1, 1]) for (const x of [15, 19]) p.rect(s * x - 0.9, -34, 1.8, 124, '#ffffff');
    },
  },
};
