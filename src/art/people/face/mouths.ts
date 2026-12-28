import type { Choice } from '../../../core/dj';
import { INK } from '../../palette';
import type { Pen } from '../../pen';
import { blend, type P, type Path, pixels, pts } from '../../raster';

/** How the mouth of this DJ is made up. */
interface Lips {
  color: string;
  painted: boolean;
  /** Gold teeth. */
  gold: boolean;
  /** From 0 to 2, how wide a mouth that can open is. */
  open: number;
}
interface Mouth {
  /** On the sprite, from the row under the nose. `heroHead` says what the letters mean. */
  small: readonly string[];
  close(p: Pen, lips: Lips): void;
  /** Shows no teeth, so nobody would see a grill in it. */
  closed?: true;
}

const DARK = '#5a1436';
const enamel = (gold: boolean): string => (gold ? '#ffc53d' : '#fffaf2');

/** A row of teeth. The gold ones have a shine on top and gaps between them. */
function teeth(p: Pen, gold: boolean, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, enamel(gold));
  if (!gold) return;
  p.rect(x, y, w, h * 0.35, '#fff4c0');
  for (let i = 1; i < 5; i++) p.rect(x + (i * w) / 5, y + 0.1, 0.35, h - 0.1, '#b8702f');
}

/** Lips that stay together. */
const line = (points: Path) => (p: Pen, { color, painted }: Lips): void => p.stroke(points, painted ? 1.6 : 1, painted ? color : blend(color, INK, 0.35));

/** An open mouth: dark inside, the tongue at the bottom, a lip all round and one clean row of teeth. */
function laugh(p: Pen, { color, painted, gold, open }: Lips, tongueOut = false): void {
  const drop = open * 0.9;
  const shape: P[] = [
    [-4.4, 5.3],
    [-2, 6],
    [0.8, 6.2],
    [3.6, 6],
    [6.2, 5.1],
    [5, 8 + drop * 0.7],
    [2.8, 9.6 + drop],
    [0.4, 10 + drop],
    [-2, 9.4 + drop],
    [-4, 7.8 + drop * 0.6],
  ];
  p.patch(shape, DARK);
  p.within(shape, () => {
    p.oval(1, 10.6 + drop, 3.2, 2.1, '#f0607a');
    if (!tongueOut) p.oval(0.6, 10 + drop, 1.6, 0.8, '#ff96a4');
  });
  p.stroke([...shape, shape[0]!], painted ? 1.28 : 0.8, color);
  teeth(p, gold, -3.2, 6.5, 8.2, 1.6);
}

const MOUTHS: Record<Choice<'mouth'>, Mouth> = {
  grin: {
    small: pixels`
      OOOOOO
      OWWWWO
      .ORRO.
    `,
    close: (p, lips) => laugh(p, lips),
  },
  smile: { small: ['O....O', '.OOOO.'], closed: true, close: line(pts`-3.6,6.4 -1.4,8 0.8,8.5 3.2,8 5.4,6.2`) },
  smirk: { small: ['.....O', '.OOOO.'], closed: true, close: line(pts`-2.6,7.8 0.6,8.2 3.8,7.2 5.8,5.2`) },
  teeth: {
    small: ['OOOOOO', 'OWWWWO', 'OOOOOO'],
    close(p, { color, painted, gold }) {
      const shape = pts`-4.4,5.8 0.8,6.3 6,5.8 5.2,9 0.8,9.9 -3.6,9`;
      p.patch(shape, DARK);
      p.within(shape, () => {
        for (const y of [5.6, 8]) teeth(p, gold, -4.4, y, 10.4, 2);
        if (!gold) { for (let i = 1; i < 6; i++) p.rect(-4.2 + i * 1.7, 5.6, 0.35, 5, '#b8a8c4'); }
      });
      p.stroke([...shape, shape[0]!], painted ? 1.28 : 0.8, color);
    },
  },
  pout: {
    small: pixels`
      ..LL..
      .OOOO.
      ..LL..
    `,
    closed: true,
    close(p, { color, painted }) {
      const full = painted ? color : blend(color, '#ff8a8a', 0.25);
      p.patch(pts`-3.4,7.6 -0.8,5.6 0.9,6.4 2.6,5.6 5.2,7.6 2.8,10.2 -1,10.2`, full);
      p.stroke(pts`-3.4,7.6 0.9,8 5.2,7.6`, 0.7, blend(full, INK, 0.6));
      p.stroke(pts`-0.4,9.2 1.6,9.2`, 0.6, blend(full, '#ffffff', 0.45));
    },
  },
  flat: { small: ['......', '.OOOO.'], closed: true, close: line(pts`-2.8,7.6 4.6,7.6`) },
  tongue: {
    small: pixels`
      OOOOOO
      OWWWWO
      .OTTO.
      ..TT..
    `,
    close(p, lips) {
      laugh(p, lips, true);
      const drop = lips.open * 0.9;
      p.shape([[-1, 8.6], [3.4, 8.6], [3.7, 12.6 + drop], [1.2, 14.8 + drop], [-1.3, 12.6 + drop]], '#ff6a88');
      p.stroke([[1.2, 9.4], [1.2, 12.4 + drop]], 0.7, '#c83a64');
    },
  },
  fangs: {
    small: pixels`
      OOOOOO
      OWRRWO
      .ORRO.
    `,
    close(p, lips) {
      laugh(p, lips);
      for (const x of [-2.2, 3.8]) p.patch([[x - 0.9, 7.6], [x + 0.9, 7.6], [x, 10.6]], enamel(lips.gold), 'sharp');
    },
  },
  gap: {
    small: pixels`
      OOOOOO
      OWRWWO
      .ORRO.
    `,
    close(p, lips) {
      laugh(p, lips);
      p.rect(0.4, 6.5, 1.1, 1.7, DARK);
    },
  },
  whistle: {
    small: ['..OO..', '..OO..'],
    closed: true,
    close(p, { color }) {
      p.dot(0.9, 7.8, 2.3, color);
      p.dot(0.9, 7.8, 1.3, DARK);
    },
  },
};

/** The mouth to draw: gold teeth are for showing, so a closed one opens for them. */
export const mouthOf = (kind: Choice<'mouth'>, grill: boolean): Mouth => (grill && MOUTHS[kind].closed ? MOUTHS.teeth : MOUTHS[kind]);
