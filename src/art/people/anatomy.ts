import { INK, type Tone } from '../palette';
import type { Pen } from '../pen';
import { blend, mirror, type P, pts } from '../raster';

/** The parts that everyone has in a close-up. For a head, the pen is its middle. */

export const FACE = pts`-10.4,-4 -9.4,-11 0,-15 9.4,-11 10.5,-3.5 9.9,3.6 6.8,9.6 1.2,13 -5.4,10.6 -9.5,4`;

/** The same face with a fuller jaw and a broader chin. */
export const JAW = pts`
  -10.4,-4 -9.6,-11 0,-15 9.6,-11 10.6,-3.5 10.3,3.8 8.6,9.2 4.6,13 0.8,13.8 -3.4,13 -7.6,9.4 -9.9,3.8
`;

export const TATTOO = '#34407c';

export const ears = (p: Pen, skin: Tone): void => {
  for (const s of [-1, 1]) {
    p.shape(mirror(pts`9.6,-3.6 11.6,-4 12.4,-1.4 11.4,2 9.4,2.6`, s), s < 0 ? skin[1] : skin[2]);
    p.stroke(mirror(pts`10.6,-2.4 11.2,-0.8 10.4,0.6`, s), 0.6, s < 0 ? skin[2] : blend(skin[2], INK, 0.4));
  }
};

const NECK = pts`-4.6,7 4.8,7 5,16 8,19 -8,19 -4.8,16`;
export const neck = (p: Pen, skin: Tone): void => {
  p.patch(NECK, skin[1]);
  p.stroke(pts`-4.9,8 -5.1,15.4 -7.6,18`, 0.62, INK);
  p.stroke(pts`5.1,8 5.3,15.4 7.8,18`, 0.62, INK);
  p.within(NECK, () => p.patch(pts`-6,8 6,8 6,15 2,17 -5,13`, skin[2]));
};

// ---- Arms in the air. The pen is between the shoulders ----

const armUp = (s: number, lean: number, out: number): P[] => [[s * (11 + out), 8], [s * (14.6 + out) + lean * 0.6, -6], [s * (13.4 + out) + lean * 3.6, -28]];
/** The sleeve on such an arm: down to the wrist, or a short one. */
export const sleeveUp = (s: number, lean: number, long: boolean, out: number): [P[], number[]] => {
  const [a, b] = armUp(s, lean, out) as [P, P, P];
  return long ? [[a, b, [s * (13.6 + out) + lean * 2.9, -22]], [8.4, 7.2, 6]] : [[a, [s * 13.4 + lean * 0.3, 1], [s * 14.4 + lean * 0.6, -4]], [8, 7.8, 7.4]];
};

/** Both arms in the air, seen from behind. Without a `sleeve` they are bare. */
export function armsUp(p: Pen, skin: Tone, sleeve: Tone | null, lean: number, long = false, out = 0): void {
  for (const s of [-1, 1]) {
    const arm = armUp(s, lean, out);
    p.limb(arm, [6.8, 5.8, 4.2], skin, 'hand', s < 0 ? 1 : -1);
    if (sleeve) p.limb(...sleeveUp(s, lean, long, out), sleeve);
  }
}
