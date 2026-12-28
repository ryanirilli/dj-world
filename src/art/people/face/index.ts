import type { DJ, Part } from '../../../core/dj';
import { INK, IRISES, lipOf, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, type P, pts } from '../../raster';
import { TATTOO } from '../anatomy';
import { HAIR } from '../hair';
import { BEARDS } from './beards';
import { CHINS } from './chins';
import { EYES } from './eyes';
import { mouthOf } from './mouths';

/** The face of the DJ up close, put together from the parts in core/dj.ts. The pen is the middle of the head. */

/** From the left temple to the right one. With hardly any hair on top the skull has to be round by itself. */
const ROUND = pts`-10.4,-4 -10.4,-10.6 -6.4,-16 0,-17.6 6.6,-16 10.6,-10.6`;
const FLAT = pts`-10.4,-4 -9.5,-11 0,-15 9.5,-11`;

/**
 * The face with everything that grows on it. `open`, from 0 to 2, is how wide a mouth that can open is.
 * With `only`, the face stays blank apart from that part.
 */
export function drawFace(p: Pen, d: DJ, skin: Tone, hair: Tone, open: number, only?: Part): void {
  const { close: chin, heavy = false } = CHINS[d.face];
  const { shorn } = HAIR[d.hair];
  const beard = BEARDS[d.beard];
  const grill = d.wears.includes('grill');
  const low = Math.max(...chin.map(([, y]) => y));
  const shape: P[] = [...(shorn ? ROUND : FLAT), ...chin];
  p.shape(shape, skin[1]);
  p.within(shape, () => {
    // Shade down the far side, along the jaw.
    const far = chin.filter(([x]) => x > 0);
    p.patch([[14, -8], [14, 18], [far[far.length - 1]![0], 18], ...far.map(([x, y]): P => [x - 2.4, y - 1]).reverse(), [8.2, -9]], skin[2]);
    p.patch(pts`-9.4,-5 -8.6,-9 -7,-8 -8,-3 -8.4,2`, skin[0]);
    if (!only && !heavy && d.beard === 'none') { for (const s of [-1, 1]) p.oval(s * 6.4 + 0.5, 4.2, 2.5, 1.4, blend(skin[1], '#f0506a', 0.35)); }
    if (shorn) p.stroke(pts`-7.4,-11 -4.6,-14 -1.4,-15`, 1.2, skin[0]);
    if (d.wears.includes('tattoo')) {
      // A bolt at the temple and two tears.
      p.patch(pts`-7,-13 -4,-13.4 -5.4,-10.4 -3.4,-10.6 -7.4,-5.6 -6.4,-9 -8.4,-8.8`, TATTOO, 'sharp');
      for (const y of [3, 5]) p.dot(7.4, y, 0.8, TATTOO);
    }
    beard.onSkin?.(p, hair, skin, chin);
    if (!only) nose(p, skin, heavy);
    if (!only || only === 'eyes') eyes(p, d, skin, hair, heavy);
  });
  beard.below?.(p, hair, low, open);
  if (!only || only === 'mouth') mouthOf(d.mouth, grill).close(p, { color: lipOf(d.lips, skin), painted: d.lips !== 'bare', gold: grill, open });
  beard.above?.(p, hair);
}

function nose(p: Pen, skin: Tone, heavy: boolean): void {
  p.stroke(pts`1.6,-2.4 2.6,1.4 2.9,3`, 0.9, skin[2]);
  p.stroke(pts`2.8,3.4 1.4,4 -0.2,3.3`, 0.8, blend(skin[2], '#4a1530', 0.35));
  if (heavy) { for (const x of [-1.2, 3.6]) p.dot(x, 3.2, 0.8, skin[2]); }
  p.stroke(pts`0.6,-2 1,1.4`, 0.7, skin[0]);
}

function eyes(p: Pen, d: DJ, skin: Tone, hair: Tone, heavy: boolean): void {
  const { brow, close } = EYES[d.eyes];
  // Light hair still needs brows that can be seen.
  const color = blend(hair[2], INK, 0.25);
  const wide = heavy ? 1.7 : 1.1;
  // Brows go outwards from the nose.
  const line = brow === 'angry'
    ? pts`-3,-2.9 0.4,-4.4 3.4,-5.4`
    : brow === 'relaxed'
    ? pts`-2.8,-4.6 0.4,-5 3.2,-4`
    : heavy
    ? pts`-3,-4.1 0.8,-5.1 3.4,-3.9`
    : pts`-2.4,-4.4 0.4,-5.7 3.2,-4`;
  for (const side of [-1, 1] as const) {
    const [x, y] = [side * 4.9 + 0.5, -1.2];
    p.stroke(line.map(([bx, by]): P => [x + side * bx, y + by]), brow === 'angry' ? wide + 0.2 : wide, color);
    close(p, { x, y, side, iris: IRISES[d.iris], skin });
  }
}
