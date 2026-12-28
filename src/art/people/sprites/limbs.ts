import { box, rect, type G } from '../../../ui/pixels';
import { INK, type Tone } from '../../palette';
import { curve, stroke, type P, type Path } from '../../raster';
import { sleeved, sleeveOf, type Body } from './clothes';

/** Arms and legs of the small people. */

/** Shoulder, elbow and hand. */
export type Arm = readonly [shoulder: P, elbow: P, hand: P];

/** A limb on the far side, which gets no light. */
export const shaded = ([, , dark]: Tone): Tone => [dark, dark, dark];

/** A limb in one piece with its own ink line, so it reads against whatever is behind it. */
export function tube(g: G, points: Path, wide: number, [, base, dark]: Tone): void {
  const line = curve(points, false, 5);
  stroke(g, line, wide + 2, INK);
  stroke(g, line, wide, base);
  stroke(g, line.map(([x, y]) => [x + Math.ceil(wide / 2) - 1, y] as P), 1, dark);
}

/** An arm from the shoulder to the hand, with whatever sleeve goes with the clothes. */
export function reach(g: G, l: Body, [a, b, c]: Arm): void {
  if (sleeved(l)) {
    tube(g, [a, b, [c[0] + (b[0] - c[0]) * 0.2, c[1] + (b[1] - c[1]) * 0.2]], 4, l.top);
    box(g, c[0] - 3, c[1] - 2, 6, 5, l.skin[1], INK);
    return;
  }
  tube(g, [a, b, c], 3, l.skin);
  if (l.fit !== 'tank') tube(g, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], 5, sleeveOf(l));
}

/** Takes the ink out of a patch, so that a sleeve and the body it hangs from read as one garment. */
export function join(g: G, x: number, y: number, w: number, h: number, color: string): void {
  const n = parseInt(INK.slice(1), 16);
  const { data } = g.getImageData(x, y, w, h);
  for (let i = 0; i < w * h; i++) {
    if (((data[i * 4]! << 16) | (data[i * 4 + 1]! << 8) | data[i * 4 + 2]!) === n && data[i * 4 + 3]) rect(g, x + (i % w), y + Math.floor(i / w), 1, 1, color);
  }
}

/** Knee and foot of both legs, mid-stride and as they pass each other. */
const STRIDE: readonly [P, P][] = [[[-2, 6], [-6, 11]], [[3, 6], [5, 12]]];
const PASSING: readonly [P, P][] = [[[3, 6], [-1, 9]], [[0, 6], [1, 12]]];

/** Two legs from the hips at (cx, y), mid-stride or passing each other, in four steps like an old sprite sheet. */
export function legs(g: G, l: Body, cx: number, y: number, step: number): void {
  const pairs = step % 2 ? PASSING : STRIDE;
  // The two legs swap on the second half of the walk.
  const far = shaded(l.legs);
  const tones: Tone[] = step < 2 ? [far, l.legs] : [l.legs, far];
  const order = step < 2 ? [0, 1] : [1, 0];
  for (const i of order) {
    const [knee, foot] = pairs[i]!;
    const hip = i ? 1 : -1;
    tube(g, [[cx + hip, y], [cx + knee[0], y + knee[1]], [cx + foot[0], y + foot[1]]], 5, tones[i]!);
    box(g, cx + foot[0] - 4, y + foot[1] + 1, 10, 4, l.shoes, INK);
  }
}

/** Standing still, feet apart. */
export function stand(g: G, l: Body, cx: number, y: number): void {
  const [out, thick] = l.build === 'big' ? [6, 8] : [4, 5];
  for (const side of [-1, 1]) {
    tube(g, [[cx + side * out, y], [cx + side * out, y + 12]], thick, side < 0 ? l.legs : shaded(l.legs));
    box(g, cx + side * out - 4 + (side > 0 ? 1 : 0), y + 13, 10, 4, l.shoes, INK);
  }
}
