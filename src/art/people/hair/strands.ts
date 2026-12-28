import { noise } from '../../../core/math';
import { INK, type Tone } from '../../palette';
import type { Pen } from '../../pen';
import { blend, curve, mirror, type P, type Path, pts } from '../../raster';
import { TATTOO } from '../anatomy';

/** What hairstyles are made of, for close-ups. The pen is always the middle of the head. */

type Colours = { hair: Tone; skin: Tone };

/** Hair close to the skull, down to the hairline. */
export const CAP = pts`
  -11,-2 -11.8,-9 -8,-15.4 0,-17.4 8,-15.4 12,-9 11.2,-2 9.6,-7 5.4,-10.4 0,-12 -5.4,-10.4 -9.4,-7
`;

/** The back of the head without ears or hair. */
export const SKULL = pts`-10.6,-6 -6,-14 0,-16 6,-14 10.8,-6 10,4 6,9 0,10 -6,9 -10,4`;

/** A mass of hair, with whatever `inside` draws kept within it. */
export function lit(p: Pen, hair: Tone, shape: Path, inside: () => void): void {
  p.shape(shape, hair[1]);
  p.within(shape, inside);
}

/** The same from behind, with the light on the crown and the shade on the right. */
export function mass(p: Pen, hair: Tone, shape: Path, inside: () => void): void {
  lit(p, hair, shape, () => {
    p.patch(pts`6,-16 16,-10 18,30 8,30 9.6,4`, hair[2]);
    inside();
    p.stroke(pts`-8.4,-7 -5.6,-11.4 -1,-13.4`, 1.3, hair[0]);
  });
}

/** Strands that fan out from the crown to `to`, `wide` to either side. */
export function strands(p: Pen, hair: Tone, n: number, from: number, to: number, wide: number): void {
  for (let i = 0; i < n; i++) {
    const v = (i / (n - 1)) * 2 - 1;
    p.stroke([[v * 2, -14.4], [v * wide * 0.92, from], [v * wide, to - noise(i) * 3]], 0.55, i % 3 === 1 ? hair[0] : hair[2]);
  }
}

/** Locks that follow the hair, darker and lighter by turns. */
export const locks = (p: Pen, lines: readonly Path[], t: Tone, wide = 0.6): void => lines.forEach((l, i) => p.stroke(l, wide, i % 3 === 2 ? t[0] : t[2]));

/** One big curl. */
export const curl = (p: Pen, x: number, y: number, wide: number, hair: Tone): void =>
  p.stroke([[x - 2.2, y + 0.6], [x - 0.6, y + 2.2], [x + 1.8, y + 1.4], [x + 2.2, y - 0.6]], wide, hair[2]);

/** A round bun, wound up. */
export function knot(p: Pen, x: number, y: number, hair: Tone): void {
  p.dot(x, y, 6.2, INK);
  p.dot(x, y, 5.3, hair[1]);
  p.within([[x + 1, y - 6], [x + 7, y - 6], [x + 7, y + 6], [x + 1, y + 6]], () => p.dot(x, y, 5.3, hair[2]));
  p.dot(x + 0.2, y + 0.2, 2.8, blend(hair[1], hair[2], 0.6));
  p.stroke([[x - 2.6, y + 0.4], [x, y + 2.4], [x + 2.6, y], [x + 0.4, y - 2.2], [x - 1, y]], 0.6, hair[2]);
  p.stroke([[x - 3.8, y - 1], [x - 2, y - 3.6], [x + 0.6, y - 4]], 0.9, hair[0]);
}

/** A plait hanging down from (x, y), tied at the end. */
export function plait(p: Pen, x: number, y: number, hair: Tone): void {
  p.shape([[x - 3, y], [x + 3, y], [x + 3, y + 20], [x, y + 25], [x - 3, y + 20]], hair[1]);
  for (let d = y + 2; d < y + 21; d += 3.4) {
    p.stroke([[x - 2.6, d], [x, d + 2], [x + 2.6, d]], 0.7, hair[2]);
    p.stroke([[x - 2, d + 1.4], [x - 0.6, d + 2.6]], 0.5, hair[0]);
  }
  p.stroke([[x - 2.4, y + 20], [x + 2.4, y + 20]], 1.4, '#ff77a8');
}

/** One thick lock, with rings of shade round it. */
export function rope(p: Pen, line: Path, hair: Tone): void {
  p.stroke(line, 4, INK);
  p.stroke(line, 2.8, hair[1]);
  const all = curve(line, false, 7);
  for (let i = 1; i < all.length - 1; i += 2) p.stroke([[all[i]![0] - 1.1, all[i]![1] - 0.3], [all[i]![0] + 1.1, all[i]![1] + 0.5]], 0.7, hair[2]);
  p.stroke(line.slice(0, 2).map(([x, y]): P => [x - 0.8, y]), 0.6, hair[0]);
}

// ---- Whole heads of hair that more than one style starts from ----

/** Combed close to the skull. */
export const combed = (p: Pen, hair: Tone, inside?: () => void): void =>
  lit(p, hair, CAP, () => {
    p.patch(pts`6,-17 13,-11 12,0 9,-6 6.6,-11`, hair[2]);
    inside?.();
  });

/** Parted down the middle. */
export function parted(p: Pen, { hair, skin }: Colours): void {
  combed(p, hair, () => {
    for (const s of [-1, 1]) p.stroke(mirror(pts`2,-16 6,-13 10,-7`, s), 0.6, s < 0 ? hair[0] : hair[1]);
    p.stroke([[0, -18], [0, -11]], 0.8, skin[2]);
  });
}

/** Shaved close, so skin shows through and the hairline is soft. */
export function cropped(p: Pen, { hair, skin }: Colours): void {
  const short = blend(skin[1], hair[1], 0.62);
  p.patch(CAP, short);
  p.within(CAP, () => {
    p.patch(pts`6,-17 13,-11 12,0 9,-6 6.6,-11`, blend(skin[2], hair[2], 0.62));
    for (let y = -17; y < 0; y += 1.2)
      for (let x = -11.4; x < 12; x += 1.2) {
        const n = noise(Math.round(x * 5) + Math.round(y * 5) * 61);
        if (n > 0.62) p.rect(x, y, 1, 1, n > 0.9 ? blend(short, hair[0], 0.5) : blend(short, hair[2], 0.45));
      }
  });
  p.stroke(pts`-10.4,-4 -10.6,-10.6 -6.6,-16.2 0,-17.8 6.8,-16.2 10.8,-10.6 10.6,-4`, 1, INK);
}

/** Short hair from behind. */
export const plain = (p: Pen, { hair }: Colours): void => mass(p, hair, SKULL, () => strands(p, hair, 7, -2, 10, 9.6));

/** Short on top and shaved at the neck. */
export function fade(p: Pen, { hair, skin }: Colours): void {
  p.shape(SKULL, blend(skin[1], hair[1], 0.55));
  p.within(SKULL, () => {
    for (let i = 0; i < 70; i++) p.rect(-10 + noise(i) * 20, -4 + noise(i + 100) * 12, 0.5, 0.5, hair[1]);
    p.patch(pts`-13,-4 -8,-18 8,-18 13,-4 7,-3 0,-1.6 -7,-3`, hair[1]);
    for (let i = 0; i < 40; i++) p.dot(-9 + noise(i + 5) * 18, -15 + noise(i + 60) * 11, 0.7, i % 4 ? hair[2] : hair[0]);
  });
}

/** A head with no hair on the back of it. */
export function bareSkull(p: Pen, skin: Tone, tattoo: boolean, stubble = false): void {
  p.shape(SKULL, skin[1]);
  p.within(SKULL, () => {
    p.patch(pts`5,-16 13,-10 12,10 4,11 7.6,-2`, skin[2]);
    if (stubble) { for (let i = 0; i < 60; i++) p.rect(-10 + noise(i) * 20, -13 + noise(i + 100) * 17, 0.6, 0.6, blend(skin[2], INK, 0.35)); }
    if (tattoo) {
      // An eye that watches your back.
      p.stroke(pts`-5,-3 0,-6.6 5,-3 0,0 -5,-3`, 0.8, TATTOO);
      p.dot(0, -3.2, 1.6, TATTOO);
      for (const k of [-3.4, 0, 3.4]) p.stroke([[k, 1.6], [k * 1.2, 4]], 0.7, TATTOO);
    }
    p.stroke(pts`-4,7.4 0,8 4,7.4`, 0.7, blend(skin[2], INK, 0.25));
  });
}
