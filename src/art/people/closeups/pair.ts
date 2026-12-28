import { noise } from '../../../core/math';
import type { G } from '../../../ui/pixels';
import { INK, JEANS, SKINS, tone } from '../../palette';
import { figure, type Pen } from '../../pen';
import { blend, mirror, type P, paths, pts } from '../../raster';
import { ears, FACE, JAW, neck } from '../anatomy';
import { locks } from '../hair/strands';
import { shades } from '../wears/eyewear';
import { hoops } from '../wears/jewellery';
import { features, type Look } from './features';

/** The two on the festival field: a girl on the shoulders of a friend. */

const AUBURN = tone('#9a4638', '#5e2438', '#e08a5a');
const BLUSH = tone('#ff7fae', '#c44a8a', '#ffc0d4');
const TEAL = tone('#2fae9e', '#1b6f7a', '#7ce0c4');
const GIRL: Look = { skin: SKINS.tan, brow: AUBURN[2], lip: '#d83a5a', iris: '#5a9a5c' };
const CROP = tone('#38243c', '#1e1430', '#6a4a5c');
const PAL: Look = { skin: SKINS.brown, brow: CROP[2], lip: '#9a3a44', iris: '#6a4030', man: true, bearded: true };

/** She has both arms up. The pen is where she sits; `lean` goes from -4 to 4, and `open` from 0 to 2 is how wide they laugh. */
export function drawPair(g: G, x: number, y: number, u: number, lean: number, open: number): void {
  figure(g, `pair ${lean} ${open}`, x, y, u, [42, 92, 84, 150], (p) => {
    const head = p.at(lean * 0.9, -49);
    flyingHair(head, lean);
    armsInTheAir(p, lean);
    waistAndTop(p, lean);
    girlsHead(head, open);
    // His shoulders sit well under his chin, so there is a neck between the two. Her legs go over them,
    // and his head is in front of her.
    const low = p.at(0, 11);
    shoulders(low);
    for (const s of [-1, 1]) leg(low, s);
    hips(low);
    palsHead(p, Math.max(0, open - 1));
  });
}

/** Her hair flies out behind her. */
function flyingHair(p: Pen, lean: number): void {
  const back: P[] = [
    [-10, -12],
    [0, -17],
    [10, -12],
    [14, -2],
    [15, 9],
    [17 - lean, 21],
    [11 - lean, 27],
    [4, 24],
    [-4, 24],
    [-11 - lean, 27],
    [-17 - lean, 20],
    [-15, 8],
    [-14, -2],
  ];
  p.shape(back, AUBURN[1]);
  p.within(back, () => {
    p.patch(pts`9,-10 15,0 18,22 9,28 10,8`, AUBURN[2]);
    locks(p, [
      [[-13, 0], [-14, 12], [-11 - lean, 24]],
      pts`-11,4 -10,14 -6,24`,
      [[-14, 6], [-15.5, 14], [-14 - lean, 22]],
      [[12, 0], [13, 12], [11 - lean, 24]],
      [[14, 6], [15, 14], [15 - lean, 22]],
    ], AUBURN);
  });
}

/** Each one piece from the shoulder to the hand, with bracelets from every summer. */
function armsInTheAir(p: Pen, lean: number): void {
  p.limb([[-8, -27], [-15, -39], [-21 + lean * 1.6, -66]], [7.6, 6.4, 4.6], GIRL.skin, 'hand', 1);
  p.limb([[9, -27], [16, -39], [22 + lean * 1.6, -68]], [7.6, 6.4, 4.6], GIRL.skin, 'hand', -1);
  for (const s of [-1, 1])
    for (const [k, c] of [[0, '#ffd63d'], [1, '#35e8c8'], [2, '#ff77a8']] as const) {
      const bx = s * 20.2 + lean * 1.45 - s * k * 0.35;
      p.stroke([[bx - 2.1, -62 + k * 1.7], [bx + 2.1, -62 + k * 1.7 + s * -0.6]], 1, c);
    }
}

/** Her waist and neck, and a knotted top. */
function waistAndTop(p: Pen, lean: number): void {
  p.shape(pts`-9,-6 -8.4,-16 8.6,-16 9.4,-6 9,14 -9,14`, GIRL.skin[1]);
  p.patch(pts`5,-16 8.6,-16 9.4,-6 9,3 6,3 6.6,-7`, GIRL.skin[2]);
  p.stroke([[0.4, -7], [0.6, -5.8]], 0.8, GIRL.skin[2]);
  neck(p.at(lean * 0.7, -49), GIRL.skin);
  const top = pts`
    -11,-27 -6,-32 -3.6,-27 0,-25.4 3.8,-27 6.4,-32 11.4,-27 10.2,-20 10,-14 2.4,-12.6 0,-10 -2.2,-12.6
    -9.6,-14 -9.8,-20
  `.map(([a, b]) => [a! + lean * 0.35 * (-b! / 30), b!] as P);
  p.shape(top, BLUSH[1]);
  p.within(top, () => {
    p.patch(pts`5,-32 12,-28 11,-13 4,-12 7,-20`, BLUSH[2]);
    p.stroke(pts`-9,-26 -8.4,-20 -8.4,-15`, 1.2, BLUSH[0]);
    p.stroke([[-6, -15], [-1, -18]], 0.7, BLUSH[2]);
    p.stroke([[6, -15], [1.4, -18]], 0.7, blend(BLUSH[2], INK, 0.3));
    for (const [sx, sy] of pts`-5,-23 1,-21 5,-24 -2,-17 6.5,-18`) p.dot(sx, sy, 0.8, '#fff4dc');
  });
  p.stroke(pts`-5.4,-30.6 -2,-26.6 0.6,-25.8 3,-26.8 5.8,-30.6`, 0.6, '#ffd63d');
  p.dot(0.6 + lean * 0.2, -24.8, 1.1, '#ffd63d');
}

/** Her fringe parts in the middle, under a band with flowers. */
function girlsHead(p: Pen, open: number): void {
  ears(p, GIRL.skin);
  p.shape(FACE, GIRL.skin[1]);
  p.within(FACE, () => features(p, GIRL, 'joy', open));
  hoops(p, '#ffd63d');
  const fringe = paths`
    0,-15.6 -7,-14.6 -11.6,-9 -12.4,0 -11,6 -10.2,0 -8.6,-5.4 -4,-8.8 0.6,-11.6 | 0,-15.6 7,-14.6
    11.8,-9 12.6,0 11.2,6 10.4,0 8.8,-5.4 4.6,-8.8 0.4,-11.6
  `;
  p.joined(fringe, AUBURN[1]);
  locks(p, paths`
    -1,-13.6 -7,-11 -10.6,-4 | 2,-13.4 8,-10.6 11,-4 | -2,-14.4 -8,-12.4 -11.4,-5 | -10.8,-3 -11.4,3 |
    11,-3 11.6,3
  `, AUBURN);
  blossoms(p);
}

/** A band with flowers in the hair. */
function blossoms(p: Pen): void {
  p.stroke(pts`-11.4,-9.4 -6,-13.2 0,-14.4 6,-13.2 11.6,-9.4`, 2.6, INK);
  p.stroke(pts`-11.2,-9.4 -6,-13.2 0,-14.4 6,-13.2 11.4,-9.4`, 1.6, '#ffd63d');
  for (
    const [fx, fy, c] of [[-8.6, -12.4, '#fff4dc'], [-4.4, -14.8, '#ff77a8'], [0.2, -15.6, '#fff4dc'], [4.8, -14.8, '#8fd8ff'], [9, -12.4, '#fff4dc']] as const
  ) {
    p.dot(fx, fy, 2.4, INK);
    for (let k = 0; k < 5; k++) p.dot(fx + Math.cos(k * 1.257) * 1.1, fy + Math.sin(k * 1.257) * 1.1, 0.9, c);
    p.dot(fx, fy, 0.7, '#ff9a3c');
  }
}

/** His T-shirt has a big sunset on the front. */
function shoulders(p: Pen): void {
  const sit = pts`-31,90 -31,50 -30,24 -27,12 -18,6 -7,3 7,3 18,6 27,12 30,24 31,50 31,90`;
  p.shape(sit, TEAL[1]);
  p.within(sit, () => {
    p.patch(pts`22,6 33,14 33,90 23,90 25,30`, TEAL[2]);
    p.stroke(pts`-28.4,60 -27.6,26 -24,14`, 1.6, TEAL[0]);
    p.stroke(pts`-22,60 -22.6,38 -24,30`, 0.8, TEAL[2]);
    p.dot(0, 32, 9, '#ffd63d');
    for (let k = 0; k < 4; k++) p.rect(-10, 33 + k * 2.4, 20, 0.7 + k * 0.3, TEAL[1]);
    for (let k = 0; k < 9; k++) {
      const a = Math.PI + (k / 8) * Math.PI;
      p.stroke([[Math.cos(a) * 10.6, 32 + Math.sin(a) * 10.6], [Math.cos(a) * 13, 32 + Math.sin(a) * 13]], 0.9, '#ff9a3c');
    }
  });
}

/** Her leg on side `s`, over his shoulder and down his chest. */
function leg(p: Pen, s: number): void {
  const line = mirror(pts`4,-6 12.6,1.6 17.6,13 17,30`, s);
  // Legs hang down, so their light side is worked out by hand.
  p.limb(line, [12, 12.4, 10.6, 8.6], s < 0 ? JEANS : [JEANS[0], blend(JEANS[1], JEANS[2], 0.25), JEANS[2]]);
  p.stroke([[s * 12, 6.4], [s * 15.4, 13]], 0.6, JEANS[2]);
  p.stroke([[s * 14.6, 10.4], [s * 19.6, 11.6]], 0.6, JEANS[2]);
  p.rect(s * 17 - 4.4, 28, 8.8, 2.2, JEANS[0]);
  // Socks and trainers.
  p.shape([[s * 17 - 3.2, 30], [s * 17 + 3.2, 30], [s * 17 + 3.2, 33.6], [s * 17 - 3.2, 33.6]], '#fff4dc');
  const shoe: P[] = [[s * 17 - 4, 32.6], [s * 17 + 4, 32.6], [s * 18 + 5, 37], [s * 18 + 4.6, 40.4], [s * 18 - 4.6, 40.4], [s * 18 - 5, 37]];
  p.shape(shoe, '#fff4dc');
  p.rect(s * 18 - 4.6, 38.4, 9.4, 1.8, '#e8475a');
  for (const d of [34.4, 36]) p.rect(s * 17.6 - 1.8, d, 3.6, 0.7, '#8f82b4');
}

/** Where she sits, with a belt. */
function hips(p: Pen): void {
  p.shape(pts`-9,-8 -9,-16 9,-16 9,-8 5,-3 -5,-3`, JEANS[1]);
  p.stroke([[-8.4, -15], [8.4, -15]], 1.6, '#8c503e');
  p.dot(0, -15, 1.3, '#ffd63d');
}

/** A short beard round a big smile, shades, and tight curls on top. */
function palsHead(p: Pen, open: number): void {
  neck(p, PAL.skin);
  ears(p, PAL.skin);
  p.shape(JAW, PAL.skin[1]);
  p.within(JAW, () => {
    p.patch(pts`-11,0 -8.8,3 -6.4,5.4 -3.4,4.2 0.8,3.8 5,4.2 7.4,5 9,2.6 11,0 11,16 -11,16`, CROP[1]);
    features(p, PAL, 'joy', open);
    p.stroke(pts`-3.4,4.9 0.8,4.4 5,4.8`, 0.9, CROP[1]);
  });
  shades(p, '#ff7a4a', '#ffc24a');
  const crop = pts`-11,-4 -11.6,-10 -8,-15.6 0,-18 8,-15.6 11.8,-10 11,-4 9.4,-8.4 4,-10.4 -4,-10.4 -9.4,-8.4`;
  p.shape(crop, CROP[1]);
  p.within(crop, () => {
    for (let i = 0; i < 46; i++) p.dot(-11 + noise(i) * 22, -17.4 + noise(i + 70) * 11, 0.7, i % 3 ? CROP[2] : CROP[0]);
  });
}
