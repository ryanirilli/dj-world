import { noise } from '../core/math';
import type { Choice } from '../core/dj';
import { INK } from './people';
import { knot, locks, plait, rope, type Pen } from './portraits';
import { blend, type P } from './raster';
import type { Tone } from './wardrobe';

/** The DJ's hair up close: what hangs behind the head, and what frames the face. The pen is the middle of the head. */

type Style = Choice<'hair'>;
/** Hair that comes down over the shoulders, so it is drawn before the jacket. */
export const falls = (style: Style): boolean => ['long', 'afro', 'bob', 'dreads', 'mullet'].includes(style);
/** What is left of a style with a hat on top of it. */
const FLAT: Partial<Record<Style, Style>> = { quiff: 'buzz', spikes: 'buzz', mohawk: 'buzz', bun: 'braids', buns: 'braids' };

/** The curls of an Afro. The hair behind the head and over the brow share them, so they read as one. */
function fro(p: Pen, hair: Tone): void {
  p.shape([[8, -28], [24, -16], [23, 8], [10, 10], [16, -6]], hair[2], false);
  for (let i = 0; i < 170; i++) {
    const [cx, cy] = [-22 + noise(i) * 44, -28 + noise(i + 200) * 37];
    p.dot(cx, cy, 0.9, cx + cy < -22 ? hair[0] : hair[2]);
  }
}

/** What shows of the hair behind the head and the shoulders. */
export function hairBehind(p: Pen, style: Style, hair: Tone, hat: boolean): void {
  if (style === 'long') {
    const back: P[] = [[-10, -12], [0, -17], [10, -12], [14.4, -2], [15.4, 10], [17, 22], [12, 29], [4, 26], [-4, 26], [-12, 29], [-17, 22], [-15.4, 10], [-14.4, -2]];
    p.shape(back, hair[1]);
    p.within(back, () => {
      p.shape([[9, -10], [15, 0], [19, 22], [9, 30], [10, 8]], hair[2], false);
      locks(p, [[[-13, 0], [-14, 12], [-12, 26]], [[-15, 8], [-15.4, 16], [-14, 24]], [[-11, 6], [-10, 16], [-7, 26]], [[12, 0], [13, 12], [12, 26]], [[14, 6], [15, 14], [15, 23]]], hair);
    });
  } else if (style === 'afro') {
    const ball: P[] = [[-14, 9], [-20.4, 2], [-22, -8], [-18.6, -19], [-10, -26], [0, -28], [10.4, -26], [19, -19], [22.4, -8], [20.8, 2], [14.4, 9], [0, 6]];
    p.shape(ball, hair[1]);
    p.within(ball, () => fro(p, hair));
  } else if (style === 'bob') {
    const back: P[] = [[-10, -12], [0, -17], [10, -12], [14, -3], [14.8, 7], [12.6, 13.4], [6, 11], [-6, 11], [-12.6, 13.4], [-14.8, 7], [-14, -3]];
    p.shape(back, hair[2]);
  } else if (style === 'mullet') {
    const back: P[] = [[-9, -8], [9, -8], [12, 4], [14, 14], [16.4, 22], [12, 20.6], [10.6, 25], [6, 20], [-6, 20], [-10.6, 25], [-12, 20.6], [-16.4, 22], [-14, 14], [-12, 4]];
    p.shape(back, hair[1]);
    p.within(back, () => {
      p.shape([[9, -8], [17, 8], [18, 26], [8, 26], [10, 8]], hair[2], false);
      locks(p, [[[-11, 4], [-12, 14], [-14, 21]], [[-9.6, 8], [-10, 17], [-10.6, 24]], [[-12, 6], [-13.4, 14], [-15.4, 20]], [[11, 4], [12, 14], [14, 21]], [[9.6, 8], [10, 17], [10.6, 24]]], hair);
    });
  } else if (style === 'dreads') for (const s of [-1, 1]) {
    rope(p, [[s * 7, -12], [s * 14.4, -2], [s * 15.6, 12], [s * 17, 23]], hair);
    rope(p, [[s * 7, -10], [s * 11.6, 0], [s * 12.6, 14], [s * 13, 27]], hair);
  } else if (hat) return;
  else if (style === 'bun') knot(p, 0.6, -20, hair);
  else if (style === 'buns') for (const s of [-1, 1]) knot(p, s * 9.4, -17, hair);
}

/** The hair round the face. */
export function hairInFront(p: Pen, full: Style, hair: Tone, skin: Tone, hat: boolean): void {
  const style = (hat && FLAT[full]) || full;
  const lit = (shape: P[], inside: () => void, color = hair[1]) => {
    p.shape(shape, color);
    p.within(shape, inside);
  };
  /** Hair close to the skull, down to the hairline. */
  const CAP: P[] = [[-11, -2], [-11.8, -9], [-8, -15.4], [0, -17.4], [8, -15.4], [12, -9], [11.2, -2], [9.6, -7], [5.4, -10.4], [0, -12], [-5.4, -10.4], [-9.4, -7]];
  const shade = () => p.shape([[6, -17], [13, -11], [12, 0], [9, -6], [6.6, -11]], hair[2], false);
  if (style === 'buzz' || style === 'quiff') {
    // Shaved close, so skin shows through and the hairline is soft.
    const short = blend(skin[1], hair[1], 0.62);
    p.shape(CAP, short, false);
    p.within(CAP, () => {
      p.shape([[6, -17], [13, -11], [12, 0], [9, -6], [6.6, -11]], blend(skin[2], hair[2], 0.62), false);
      for (let y = -17; y < 0; y += 1.2) for (let x = -11.4; x < 12; x += 1.2) {
        const n = noise(Math.round(x * 5) + Math.round(y * 5) * 61);
        if (n > 0.62) p.rect(x, y, 1, 1, n > 0.9 ? blend(short, hair[0], 0.5) : blend(short, hair[2], 0.45));
      }
    });
    p.stroke([[-10.4, -4], [-10.6, -10.6], [-6.6, -16.2], [0, -17.8], [6.8, -16.2], [10.8, -10.6], [10.6, -4]], 1, INK);
    if (style === 'buzz') return;
    const wave: P[] = [[-9.4, -9], [-11, -15], [-7, -21.4], [1, -24.8], [9.6, -23.4], [14, -17.6], [11.6, -11.4], [6, -10.2], [0, -11], [-5, -9.4]];
    lit(wave, () => {
      p.shape([[9, -24], [15, -18], [12, -10], [4, -9.4], [9.4, -14]], hair[2], false);
      locks(p, [[[-6, -10.4], [-4, -16], [3, -20], [11, -18]], [[-1, -11], [2, -14.6], [10, -15.4]], [[-8.6, -11], [-7.4, -17], [-1, -22], [7, -22.4]]], hair, 0.8);
    });
  } else if (style === 'spikes') {
    const all: P[] = [[-11, -2], [-14.4, -8], [-11, -10], [-13.6, -17], [-7.8, -16], [-7, -23.6], [-1.6, -18.4], [2, -25.4], [5.2, -18], [11.4, -21.8], [10.6, -14], [15.4, -11], [11.8, -7.6], [11.4, -2], [9.2, -8], [6.2, -5.6], [3.6, -9.8], [0.2, -6], [-3, -9.8], [-6, -5.8], [-8.8, -8.4]];
    p.shape(all, hair[1], true, false);
    p.shape([[5, -17], [11, -21], [10, -13.6], [14.4, -10.8], [11, -7.8], [10.8, -4], [8.6, -9.6], [6.4, -7], [5.6, -11]], hair[2], false, false);
    for (const [a, b] of [[[-12.4, -15.4], [-7.4, -10.4]], [[-6.2, -21], [-3.6, -11]], [[1.6, -22.6], [1, -11]], [[-13, -8], [-9.8, -7.6]]] as const) p.stroke([a, b], 0.8, hair[0]);
  } else if (style === 'mohawk') {
    // Shaved to stubble at the sides, with the rest standing straight up.
    for (const s of [-1, 1]) p.shape([[s * 3.6, -16.4], [s * 7.4, -14.8], [s * 10, -10], [s * 10.2, -4], [s * 8.4, -6.4], [s * 4.4, -9]], blend(skin[1], '#3a2a5c', 0.34), false);
    const comb: P[] = [[-4, -9], [-5.8, -17], [-9.6, -24.4], [-5.2, -23.4], [-4.6, -30], [-1, -25.4], [1.4, -31.4], [3.8, -25.2], [7.8, -29], [7.4, -22.6], [11, -22.8], [6.4, -16.4], [4.8, -9], [2.4, -11], [0.6, -7.2], [-1.6, -10.8]];
    p.shape(comb, hair[1], true, false);
    p.shape([[2.6, -24], [6.8, -27], [6.4, -21.6], [9.6, -21.8], [5.6, -16], [4.4, -10], [2.4, -12]], hair[2], false, false);
    for (const [a, b, c] of [[[-8.4, -23.4], [-3, -12], 0], [[-4, -28], [-1.4, -13], 0], [[1.2, -29.4], [0.6, -10], 0], [[-6, -20], [-2.6, -10.4], 2], [[-0.8, -23], [0, -12], 2], [[7, -27], [3.4, -13], 1]] as const) p.stroke([a, b], 0.8, hair[c]);
  } else if (style === 'afro') {
    // Only the hairline is inked: everywhere else this runs into the hair behind.
    const line: P[] = [[-11.4, 0], [-9.8, -5.6], [-6.6, -9], [-2, -10.4], [2.6, -10.2], [7, -8.6], [10, -5.2], [11.6, 0]];
    const front: P[] = [...line, [13, -8], [11.4, -14], [6, -19], [0, -20], [-6, -19], [-11, -14], [-12.8, -8]];
    p.shape(front, hair[1], false);
    p.within(front, () => fro(p, hair));
    p.stroke(line, 0.9, INK);
  } else if (style === 'curls') {
    lit([[-10.8, -2], [-13, -8], [-12, -15], [-5.6, -19.6], [0, -20.4], [6, -19.6], [12.4, -15], [13.4, -8], [11, -2], [9.6, -6.4], [7, -7], [5, -9.4], [2, -8.4], [-1.4, -9.8], [-4.6, -8.4], [-7, -8.8], [-9.4, -5.6]], () => {
      // A few big curls, each a curve of shade with the light on top.
      for (const [cx, cy] of [[-9, -13], [-3.4, -16], [3, -16], [9, -13], [-10, -7.4], [-5, -11], [0.4, -11.4], [5.6, -11], [10.6, -7.4]] as const) {
        p.stroke([[cx - 2.2, cy + 0.6], [cx - 0.6, cy + 2.2], [cx + 1.8, cy + 1.4], [cx + 2.2, cy - 0.6]], 0.9, hair[2]);
        if (cx < 2) p.stroke([[cx - 1.4, cy - 1], [cx + 0.6, cy - 1.8]], 0.8, hair[0]);
      }
    });
  } else if (style === 'long') {
    p.joined([[[0, -16], [-7, -15], [-12, -9], [-13, 1], [-12.4, 12], [-10.6, 13], [-10.2, 1], [-8.6, -5.4], [-4, -8.8], [0.6, -12]], [[0, -16], [7, -15], [12, -9], [13.2, 1], [12.6, 12], [10.8, 13], [10.4, 1], [8.8, -5.4], [4.6, -8.8], [0.4, -12]]], hair[1]);
    locks(p, [[[-1, -14], [-7, -11.4], [-10.8, -4]], [[2, -13.8], [8, -11], [11.2, -4]], [[-2, -14.8], [-8, -12.8], [-11.8, -5]], [[-11, -3], [-11.8, 10]], [[11.2, -3], [12, 10]]], hair);
  } else if (style === 'bob') {
    // Cut straight across, over the brows.
    lit([[-12.6, 9], [-13.6, -2], [-12, -11], [-6.4, -17], [0, -18], [6.8, -17], [12.4, -11], [13.8, -2], [13, 9], [10.4, 8.6], [10.6, -1], [10, -5.4], [5, -5.2], [0, -5.4], [-5, -5.2], [-9.6, -5.4], [-10.4, -1], [-10.2, 8.6]], () => {
      p.shape([[8, -18], [15, -10], [15, 10], [10, 10], [10.8, -4], [7, -5], [9.4, -12]], hair[2], false);
      locks(p, [[[-1, -15], [-3, -10], [-3.4, -5]], [[3, -15], [4.6, -10], [5, -5]], [[-6, -14], [-8, -10], [-8.6, -5]], [[-11.8, -4], [-12, 7]], [[12.2, -4], [12, 7]]], hair);
      p.stroke([[-9.6, -11], [-6, -14.6], [-1.6, -16]], 1.3, hair[0]);
    });
  } else if (style === 'mullet') {
    lit([[-11.4, 3], [-12.6, -6], [-10.6, -14], [-5, -18.4], [1, -18.8], [7, -18], [12, -13.4], [13, -6], [11.8, 3], [10.2, -5], [7.6, -6.6], [6.4, -9.6], [3.6, -6.8], [1.4, -10], [-1.6, -6.6], [-4, -9.8], [-6.8, -6.4], [-9.6, -6]], () => {
      p.shape([[7, -19], [14, -12], [13, 4], [10, -4], [7.6, -8]], hair[2], false);
      locks(p, [[[-2, -17], [-3, -12], [-1.8, -8]], [[3, -17], [4, -12], [3.6, -8]], [[-6.6, -16], [-8.4, -11], [-7.4, -7.4]]], hair, 0.8);
    });
  } else if (style === 'dreads') {
    lit(CAP, shade);
    for (const [x, end] of [[-9, -11.8], [-5, -7.4], [0, -3.2], [5, 4.2], [9, 11.8]] as const) rope(p, [[x * 0.5, -17], [x, -13], [end * 1.02, Math.abs(x) > 6 ? -1 : -8.6]], hair);
  } else if (style === 'braids' || style === 'buns') {
    // Parted down the middle.
    lit(CAP, () => {
      shade();
      for (const s of [-1, 1]) p.stroke([[s * 2, -16], [s * 6, -13], [s * 10, -7]], 0.6, s < 0 ? hair[0] : hair[1]);
      p.stroke([[0, -18], [0, -11]], 0.8, skin[2]);
    });
    if (full === 'braids') for (const s of [-1, 1]) plait(p, s * 12.4, 1, hair);
  } else if (style === 'bun') {
    // Combed back tight.
    lit([[-11, -2], [-11.8, -9], [-8, -15.4], [0, -17.4], [8, -15.4], [12, -9], [11.2, -2], [9.6, -7], [5.4, -10.4], [0, -12], [-5.4, -10.4], [-9.4, -7]], () => {
      p.shape([[6, -17], [13, -11], [12, 0], [9, -6], [6.6, -11]], hair[2], false);
      for (const s of [-1, 1]) for (const [a, b] of [[2, 4], [5, 8], [7.6, 10.4]] as const) p.stroke([[s * a, -16.4], [s * b, -8]], 0.5, s < 0 && a === 5 ? hair[0] : hair[2]);
      p.stroke([[-8.6, -11], [-5.6, -14.4], [-2, -15.8]], 1.1, hair[0]);
    });
  }
}
