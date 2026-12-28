import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, type P, pts } from '../../raster';

/** The faces of the people in the crowd, full of feeling. The DJ has their own in ../face. */

export interface Look {
  skin: Tone;
  brow: string;
  lip: string;
  iris: string;
  /** A square jaw, heavy brows and no make-up. */
  man?: boolean;
  /** Wears a beard, so no stubble or shade is drawn where it goes. */
  bearded?: boolean;
}
export type Feeling = 'joy' | 'gasp';

/** Eyes, nose, mouth and blush on a head whose middle is at the pen. `open` from 0 to 2 is how wide the mouth is. */
export function features(p: Pen, o: Look, feeling: Feeling, open: number, wet = false): void {
  const { skin, man } = o;
  if (o.bearded) p.patch(pts`13,-6 13,2 8,3 8,-9`, skin[2]);
  else if (man) {
    // A trace of stubble, then the shade down one side.
    p.patch(pts`-13,3 -8.4,5.4 -5.6,8.6 -4.4,5 0.8,4 6,5 7,8.6 9,5.4 14,3 14,18 -13,18`, blend(skin[1], '#3a3058', 0.1));
    p.patch(pts`13,-6 13,17 2,17 5.6,13.4 7.6,9 8,3 8,-9`, skin[2]);
  } else p.patch(pts`10.5,-5 9.9,3.6 6.8,9.6 1.2,13 -3,11.8 2.6,10 6.4,5 7.6,-2 8,-9`, skin[2]);
  p.patch(pts`-9.4,-5 -8.6,-9 -7,-8 -8,-3 -8.4,2`, skin[0]);
  if (!man) {
    for (const s of [-1, 1]) {
      p.oval(s * 6.4 + 0.5, 4.2, 2.5, 1.4, blend(skin[1], '#f0506a', 0.4));
      p.rect(s * 6.4 - 0.5, 3.6, 0.7, 0.5, blend(skin[1], '#ffd0c8', 0.6));
    }
  }
  nose(p, skin, man);
  for (const s of [-1, 1]) eye(p, o, s, feeling === 'gasp', wet);
  mouth(p, o, feeling, open);
}

/** A lit ridge, its shade and the tip. */
function nose(p: Pen, skin: Tone, man = false): void {
  p.stroke(pts`1.6,-2.4 2.6,1.4 2.9,3`, 0.9, skin[2]);
  p.stroke(pts`2.8,3.4 1.4,4 -0.2,3.3`, 0.8, blend(skin[2], '#4a1530', 0.35));
  if (man) { for (const x of [-1.2, 3.6]) p.dot(x, 3.2, 0.8, skin[2]); }
  p.stroke([[0.6, -2], [1, 1.4]], 0.7, skin[0]);
}

/** The eye and the brow on side `s`: -1 is the left. */
function eye(p: Pen, { skin, brow, lip, iris, man }: Look, s: number, wide: boolean, wet: boolean): void {
  const ex = s * 4.9 + 0.5;
  const ey = -1.2;
  // Brows: up in the middle when it is almost too much.
  if (wet || wide) p.stroke([[ex + s * 2.8, ey - 3.6], [ex + s * 0.4, ey - 5], [ex - s * 2.2, ey - 6]], 1.1, brow);
  // A man's are thick, straight and low.
  else if (man) p.stroke([[ex - s * 3, ey - 3.5], [ex + s * 0.8, ey - 4.7], [ex + s * 3.4, ey - 3.5]], 1.6, brow);
  else p.stroke([[ex - s * 2.4, ey - 4], [ex + s * 0.4, ey - 5.3], [ex + s * 3, ey - 3.6]], 1.1, brow);
  if (wide) {
    p.shape([[ex - 2.9, ey + 0.2], [ex - 1.4, ey - 2.2], [ex + 1.4, ey - 2.2], [ex + 2.9, ey + 0.2], [ex + 1.2, ey + 2.1], [ex - 1.4, ey + 2]], '#fffaf2');
    p.dot(ex + 0.2, ey - 0.1, 1.8, INK);
    p.dot(ex + 0.2, ey, 1.4, iris);
    p.dot(ex + 0.2, ey, 0.75, INK);
    p.rect(ex - 0.9, ey - 1.4, 1, 1, '#ffffff');
    p.rect(ex + 0.8, ey + 0.6, 0.6, 0.6, '#ffffff');
    p.stroke([[ex - s * 2.6, ey - 0.6], [ex, ey - 2.6], [ex + s * 3.2, ey - 0.6]], 1.1, INK);
  } else {
    if (!man) p.stroke([[ex - s * 2.8, ey - 1.6], [ex, ey - 2.9], [ex + s * 3, ey - 1.2]], 0.7, blend(skin[2], lip, 0.35));
    p.stroke([[ex - 2.8, ey + 1], [ex - 1.4, ey - 1], [ex, ey - 1.5], [ex + 1.4, ey - 1], [ex + 2.8, ey + 1]], 1.15, INK);
    p.stroke([[ex - 1.6, ey + 1.4], [ex, ey + 0.8], [ex + 1.6, ey + 1.4]], 0.5, skin[2]);
  }
  // Lashes.
  if (!man) {
    for (const [a, b] of [[2.7, 0.9], [1.7, 1.5]] as const)
      p.stroke([[ex + s * a, ey - (wide ? 1.2 : 0.2) - (a < 2 ? 0.8 : 0)], [ex + s * (a + 0.9), ey - (wide ? 1.2 : 0.2) - b - (a < 2 ? 0.8 : 0)]], 0.55, INK);
  }
}

function mouth(p: Pen, o: Look, feeling: Feeling, open: number): void {
  const drop = open * 0.9;
  if (feeling === 'gasp') {
    // Both lips pulled together, too full to speak.
    const m: P[] = [[-1.8, 6.4], [0.8, 5.7], [3.4, 6.4], [3.9, 8.2], [2.6, 9.7 + drop * 0.4], [0.8, 10.2 + drop * 0.4], [-1.2, 9.7 + drop * 0.4], [-2.3, 8.2]];
    p.patch(m, '#5a1436');
    p.within(m, () => {
      p.rect(-3, 5, 8, 1.9, '#fffaf2');
      p.oval(0.8, 10.4 + drop * 0.4, 2, 1.4, '#f0607a');
    });
    p.stroke([...m, m[0]!], 0.8, o.lip);
    return;
  }
  const m: P[] = [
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
  p.patch(m, '#5a1436');
  p.within(m, () => {
    p.oval(1, 10.6 + drop, 3.2, 2.1, '#f0607a');
    p.oval(0.6, 10 + drop, 1.6, 0.8, '#ff96a4');
  });
  p.stroke([...m, m[0]!], 0.8, o.lip);
  // The teeth go on last as one clean row, so the lip never chips them, however small the face is.
  p.rect(-3.2, 6.6, 8.2, 1.5, '#fffaf2');
  if (p.u > 1.8) p.rect(-3.2, 7.7, 8.2, 0.4, '#d9c8d8');
}
