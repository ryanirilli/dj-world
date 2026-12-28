import type { Choice } from '../../../core/dj';
import type { Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, type P, type Path, pixels, pts } from '../../raster';
import { locks } from '../hair/strands';

interface Beard {
  /** On the sprite, from the row of the cheekbones. `U` is hair and `u` its shade. */
  small?: readonly string[];
  /** What grows on the cheeks and the chin, kept inside the face. `chin` is its outline. */
  onSkin?(p: Pen, hair: Tone, skin: Tone, chin: Path): void;
  /** What hangs down from the chin, which ends at `low`. `open` is how wide the mouth is. */
  below?(p: Pen, hair: Tone, low: number, open: number): void;
  /** What grows over the mouth. */
  above?(p: Pen, hair: Tone): void;
  /** Hardly there: only a shadow on the sprite. */
  shadow?: true;
}

/** A moustache in two halves. `half` is the right one, out from under the nose; a `shade` below it lets light hair show on light skin. */
const tache = (half: Path, wide: number, shade: boolean) => (p: Pen, hair: Tone): void => {
  for (const s of [-1, 1]) {
    const line = half.map(([x, y]): P => [0.8 + s * x, y]);
    if (shade) p.stroke(line.map(([x, y]): P => [x, y + 0.9]), wide, hair[2]);
    p.stroke(line, wide, s < 0 ? blend(hair[1], hair[0], 0.4) : hair[1]);
  }
};
const PLAIN = pts`0,4.4 3.2,4.4 5.6,6.2`;

export const BEARDS: Record<Choice<'beard'>, Beard> = {
  none: {},
  stubble: {
    shadow: true,
    onSkin: (p, hair, skin) => p.patch(pts`-13,2 -8.4,4.4 -5.6,6.4 -4,4.8 0.8,4.4 6,4.8 7,6.4 9,4.4 14,2 14,18 -13,18`, blend(skin[1], hair[2], 0.3)),
  },
  tache: {
    small: pixels`
      .
      .
      ....UUUUUUU...
      ....U.....U...
    `,
    above: tache(PLAIN, 2, true),
  },
  handlebar: {
    small: pixels`
      .
      ...U.......U..
      ...UUUUUUUUU..
      ....U.....U...
    `,
    above: tache(pts`0,4.6 3,4.6 5.8,6 8,4.6 7.8,2.6`, 1.3, true),
  },
  goatee: {
    small: pixels`
      .
      .
      ....UUUUUUU...
      ....U.....U...
      ....UU...UU...
      ....uUUUUUu...
      .....uUUUu....
      ......uuu.....
    `,
    below(p, hair, low) {
      p.shape([[-4.4, 6.4], [-3.4, 10], [4.8, 10], [6, 6.2], [6.4, 10], [4.6, low + 0.4], [0.8, low + 3.4], [-3, low + 0.4], [-4.9, 10]], hair[1]);
      p.stroke([[-2.4, low - 1.4], [-0.6, low + 1.2]], 0.8, hair[0]);
    },
    above: tache(PLAIN, 1.3, true),
  },
  strap: {
    small: pixels`
      .UU........U..
      .UU........U..
      .UU........U..
      .uUU......UU..
      .uUUUUUUUUUU..
      ..uuUUUUUUu...
    `,
    onSkin(p, hair, _skin, chin) {
      // A band as wide as the gap between the jaw and the same jaw a size smaller.
      const inside = chin.map(([x, y]): P => [0.4 + (x - 0.4) * 0.82, y * 0.82 + (y > 6 ? 0.8 : 0)]).reverse().slice(0, -1);
      p.patch([[-14, -2], ...inside, [9.2, -2], [14, -2], [14, 20], [-14, 20]], hair[1]);
    },
  },
  full: {
    small: pixels`
      .UU........U..
      .UU........U..
      .UUUUUUUUUUU..
      .UUUU.....UU..
      .uUUUU...UUU..
      ..uUUUUUUUU...
      ...uuuuuuu....
    `,
    onSkin: (p, hair) => p.patch(pts`-13,-1 -9.2,1 -8.6,4 -6.4,5.4 -3.4,4.2 0.8,3.8 5,4.2 7.4,5.2 9.2,4 9.8,1 14,-1 14,18 -13,18`, hair[1]),
    above: tache(PLAIN, 1.3, false),
  },
  long: {
    small: pixels`
      .UU........U..
      .UU........U..
      .UUUUUUUUUUUU.
      .UUUU.....UUU.
      .uUUUU...UUUU.
      .uUUUUUUUUUUU.
      .uULUUUUUUUUu.
      ..uULUUUUUUu..
      ...uUUUUUuu...
      ....uuUUu.....
    `,
    below(p, hair, _low, open) {
      const d = open * 0.7;
      // Down to the collar.
      const shape: P[] = [
        [-10.8, -2],
        [-11.6, 6],
        [-10.4, 13],
        [-6, 19 + d],
        [0.6, 22.4 + d],
        [7.4, 19 + d],
        [11.4, 13],
        [12, 6],
        [11, -2],
        [9.4, 2.4],
        [6.4, 3.4],
        [3.4, 2.8],
        [0.8, 3.8],
        [-2, 2.8],
        [-5.2, 3.4],
        [-8.6, 2.4],
      ];
      p.shape(shape, hair[1]);
      // No ink where the beard meets the cheeks.
      p.stroke(shape.slice(8), 1.5, hair[1]);
      p.within(shape, () => {
        p.patch(pts`7,2 13,-2 13,14 6,24 0,24 6,14`, hair[2]);
        locks(p, [
          pts`-9.6,3 -9,11 -5,18`,
          pts`-7,6 -6,13 -2.6,20`,
          pts`-10.6,0 -10.6,8 -8,15`,
          pts`8.4,5 7.4,13 4,20`,
          pts`10.6,1 10.4,9 7.4,16`,
          [[-2.6, 13 + d], [-1, 20]],
          [[3, 13 + d], [2, 20]],
        ], hair);
      });
    },
    above: tache(PLAIN, 2, false),
  },
};
