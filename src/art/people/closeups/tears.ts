import type { G } from '../../../ui/pixels';
import { INK, SKINS, tone } from '../../palette';
import { figure, type Pen } from '../../pen';
import { mirror, type P, paths, pts } from '../../raster';
import { ears, FACE, neck } from '../anatomy';
import { locks } from '../hair/strands';
import { hoops } from '../wears/jewellery';
import { features, type Look } from './features';

/** Tears of joy. The scene draws the tears themselves, which run. */

const LILAC = tone('#b565dc', '#6e35a4', '#ecb4ff');
const GOLD = tone('#ffc53d', '#d9822f', '#ffeb9a');
const CRY: Look = { skin: SKINS.pale, brow: '#7a3a9c', lip: '#e0405e', iris: '#3aa0c8' };

/**
 * Someone overcome, from the waist up. The pen is the middle of the face, in units half as big as the
 * pair's. `open` is how wide the mouth is, and `lift` how high the hands are.
 */
export function drawTears(g: G, x: number, y: number, u: number, gasp: boolean, open: number, lift: number): void {
  figure(g, `tears ${gasp} ${open} ${lift}`, x, y, u, [42, 52, 84, 150], (p) => {
    const head = p.at(0, 0, 2.05);
    backHair(head);
    for (const s of [-1, 1]) bun(head, s * 9.6);
    shouldersAndTop(head);
    ears(head, CRY.skin);
    head.shape(FACE, CRY.skin[1]);
    head.within(FACE, () => features(head, CRY, gasp ? 'gasp' : 'joy', open, true));
    hoops(head, '#ffd63d');
    fringe(head);
    for (const s of [-1, 1]) sideLock(head, s);
    handsUp(p, lift);
  });
}

/** Down her back. */
function backHair(p: Pen): void {
  const fall = pts`-11,-12 0,-17 11,-12 14,-2 14.6,9 16,19 9,22 -9,22 -16,19 -14.6,9 -14,-2`;
  p.shape(fall, LILAC[1]);
  p.within(fall, () => {
    p.patch(pts`8,0 16,-4 18,22 6,24`, LILAC[2]);
    locks(p, paths`
      -12.6,0 -13,10 -14,19 | -11,6 -11.4,13 -11,21 | -13.6,4 -14.4,12 -15,18 | 12.4,2 12.8,12 13,20 |
      14,4 14.8,14 15,18
    `, LILAC, 0.45);
  });
}

/** Wound up tight, with its middle at `x`. */
function bun(p: Pen, x: number): void {
  const coil: P[] = [[x - 5.6, -17], [x - 4, -21.6], [x, -23.2], [x + 4, -21.6], [x + 5.6, -17], [x + 3.6, -13.4], [x - 3.6, -13.4]];
  p.shape(coil, LILAC[1]);
  p.within(coil, () => {
    p.patch([[x + 2, -23], [x + 7, -17], [x + 3, -12], [x + 2.6, -17]], LILAC[2]);
    for (const [r, c] of [[3.6, LILAC[2]], [2.9, LILAC[1]], [1.7, LILAC[2]], [1.1, LILAC[1]]] as const) p.dot(x - 0.2, -18, r, c);
    p.stroke([[x - 3.8, -19.4], [x - 1.6, -21.8], [x + 0.8, -22]], 0.7, LILAC[0]);
  });
  p.stroke([[x - 3.4, -13.8], [x, -13], [x + 3.4, -13.8]], 1.2, '#35e8c8');
}

/** Shoulders, and a top with thin straps. */
function shouldersAndTop(p: Pen): void {
  const body = pts`-17,90 -17,50 -18.6,24 -14,18.4 -6,16 6,16 14,18.4 18.8,24 17,50 17,90`;
  p.shape(body, CRY.skin[1]);
  p.within(body, () => {
    p.patch(pts`11,16 20,22 18,60 13,60 15,28`, CRY.skin[2]);
    for (const s of [-1, 1]) p.stroke(mirror(pts`9.6,20.4 5,21.4 1.6,22.8`, s), 0.5, CRY.skin[2]);
  });
  neck(p, CRY.skin);
  for (const s of [-1, 1]) p.stroke([[s * 9.6, 30], [s * 8.8, 18]], 1.6, INK);
  for (const s of [-1, 1]) p.stroke([[s * 9.6, 30], [s * 8.8, 17.8]], 0.9, GOLD[s < 0 ? 0 : 2]);
  const vest = pts`-11.6,90 -11.8,50 -12.6,32 -11,27.4 -5,29 0,30 5,29 11,27.4 12.8,32 11.8,50 11.6,90`;
  p.shape(vest, GOLD[1]);
  p.within(vest, () => {
    p.patch(pts`8,27 14,28 13,60 8.6,60 10,38`, GOLD[2]);
    for (let j = 0; j < 12; j++) for (let i = -3; i <= 3; i++) p.dot(i * 3.8 + (j % 2) * 1.9, 32 + j * 3.4, 0.8, j % 2 ? '#fff4dc' : '#ff77a8');
  });
  p.stroke(pts`-5.6,17.6 -2.4,22 0.4,23.4 3.2,22 6,17.6`, 0.45, '#ffd63d');
  p.dot(0.4, 24.2, 1.1, '#35e8c8');
  p.rect(0, 23.6, 0.5, 0.5, '#ffffff');
}

/** Cut long and swept to one side. */
function fringe(p: Pen): void {
  const shape = pts`
    -11.4,-4 -12.4,-10 -8,-16 0,-18 8.4,-16 12.6,-10 11.6,-3 10,-7.4 6.4,-10.4 1,-11.2 -3,-9.6 -7,-6.6
    -10,-5.4
  `;
  p.shape(shape, LILAC[1]);
  p.within(shape, () => {
    p.patch(pts`6,-18 14,-12 12,-2 9,-8 4,-11`, LILAC[2]);
    locks(p, paths`
      3,-16.4 -3,-13.4 -9.4,-6 | 4,-15 -1,-12.4 -5.4,-8.4 | 1,-17 -6,-14.4 -11,-7.4 | 4.4,-16.4 8.6,-13
      11,-6 | 4.6,-14.4 7.6,-12 9.6,-8.4
    `, LILAC, 0.45);
    p.stroke(pts`-9.4,-12.6 -5,-15.4 0.4,-16.4`, 0.9, LILAC[0]);
  });
}

/** The hair in front of the ear on side `s`. */
function sideLock(p: Pen, s: number): void {
  const lock = mirror(pts`10.4,-7 12.4,-5 13,4 12,12 13.4,16 10.6,13 10.8,4`, s);
  p.shape(lock, s < 0 ? LILAC[1] : LILAC[2]);
  p.stroke(mirror(pts`11.6,-4 12,4 11.4,11`, s), 0.4, s < 0 ? LILAC[0] : LILAC[1]);
}

/** By her face, arms in one piece. */
function handsUp(p: Pen, lift: number): void {
  for (const s of [-1, 1]) {
    p.limb([[s * 41, 150], [s * 38, 70], [s * 33, 30 - lift]], [14, 11.4, 8.4], CRY.skin, 'hand', s < 0 ? 1 : -1);
    for (const [i, c] of (['#ff77a8', '#35e8c8', '#ffd63d'] as const).entries())
      p.stroke([[s * 33.8 - 3.9, 37 - lift + i * 3], [s * 33.8 + 3.9, 37.4 - lift + i * 3]], 1.5, c);
  }
}
