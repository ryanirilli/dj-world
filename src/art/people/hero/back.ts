import { type DJ, dj, lookKey } from '../../../core/dj';
import type { G } from '../../../ui/pixels';
import { COLOURS, DYES, INK, JEANS, SKINS, TINTS, type Tone } from '../../palette';
import { figure, type Pen } from '../../pen';
import { mirror, type P, pts } from '../../raster';
import { armsUp, ears, sleeveUp } from '../anatomy';
import { CLOTH } from '../cloth';
import { hairOf } from '../hair';
import { headwearOf } from '../wears';
import { band, cups } from '../wears/headphones';

/** The DJ from behind, arms up over the crowd. (x, y) is between the shoulders and `sway` goes from -1 to 1. */
export function drawDJBack(g: G, x: number, y: number, u: number, sway: number, d: DJ = dj): void {
  const s = Math.round(sway * 5) / 5;
  figure(g, `djback ${lookKey(d)} ${s}`, x, y, u, [32, 48, 64, 118], (p) => {
    const [skin, jacket] = [SKINS[d.skin], COLOURS[d.colour]];
    const cloth = CLOTH[d.cloth];
    const lean = s * 3;
    // How much further out the arms of someone big are.
    const out = d.build === 'big' ? 7 : 0;
    // Prints are made to be drawn from the chin.
    const weave = () => cloth.close(p.at(0, -9), jacket);
    armsUp(p, skin, jacket, lean, true, out);
    jeans(p, out);
    jacketBack(p, d, jacket, out, weave);
    for (const k of [-1, 1]) p.sleeve(...sleeveUp(k, lean, true, out), jacket, 1, cloth.bodyOnly ? undefined : weave);
    p.at(lean * 0.6, -9, 0.82).shape(pts`-4.4,6 4.4,6 5,12.4 0,14 -5,12.4`, skin[2]);
    // The collar.
    p.shape(pts`-7,-1.4 0,1.6 7,-1.4 6,-4 0,-2 -6,-4`, jacket[0]);
    headBack(p.at(lean, -11, 0.86), d);
  });
}

function jeans(p: Pen, out: number): void {
  p.shape([[-12.6 - out, 26], [12.6 + out, 26], [14 + out, 70], [-14 - out, 70]], JEANS[1], 'sharp');
  p.within([[-13 - out, 24], [13 + out, 24], [15 + out, 72], [-15 - out, 72]],
    () => p.patch([[7 + out, 26], [12.4 + out, 26], [12.8 + out, 70], [8 + out, 70]], JEANS[2], 'sharp'));
  // Pockets.
  for (const k of [-1, 1]) p.shape(mirror(pts`9.6,36 3,36 3,43 6.4,46 9.6,43`, k), k < 0 ? JEANS[0] : JEANS[1]);
}

function jacketBack(p: Pen, d: DJ, jacket: Tone, out: number, weave: () => void): void {
  const { frontOnly, hem = '#e8475a' } = CLOTH[d.cloth];
  const shape: P[] = [
    [-14 - out, 32],
    [-14 - out, 14],
    [-15 - out, 7],
    [-12.4 - out, 2.4],
    [-6, -0.6],
    [0, -1.6],
    [6, -0.6],
    [12.4 + out, 2.4],
    [15 + out, 7],
    [14 + out, 14],
    [14 + out, 32],
    [0, 33],
  ];
  p.shape(shape, jacket[1]);
  p.within(shape, () => {
    if (!frontOnly) p.within(pts`-30,-9 30,-9 30,51 -30,51`, weave);
    p.patch([[8 + out, -2], [17 + out, 4], [17 + out, 34], [9.6 + out, 34], [11 + out, 12]], jacket[2]);
    p.stroke([[-12.6 - out, 28], [-13 - out, 10], [-10.6 - out, 4]], 1.1, jacket[0]);
    // A sun going down across the back.
    p.dot(0, 20, 7.4, INK);
    p.dot(0, 20, 6.6, '#ff7a4a');
    p.dot(0, 20, 5, '#ffd63d');
    for (let k = 0; k < 3; k++) {
      const half = Math.sqrt(6.6 ** 2 - (0.6 + k * 2) ** 2);
      p.rect(-half, 20.6 + k * 2, half * 2, 0.7, INK);
    }
    p.rect(-14 - out, 29.6, 28 + out * 2, 3.4, hem);
    p.rect(-14 - out, 30.8, 28 + out * 2, 0.9, '#fdf0dc');
  });
}

/** The pen is the middle of the head. */
function headBack(p: Pen, d: DJ): void {
  const tint = TINTS[d.tint];
  const hair = DYES[d.dye];
  const hat = headwearOf(d);
  const covered = hat?.covers ?? false;
  const phones = d.wears.includes('phones');
  const style = hairOf(d.hair, covered);
  if (phones && covered) band(p, tint, true);
  if (!style.coversEars) ears(p, SKINS[d.skin]);
  style.back(p, { hair, skin: SKINS[d.skin], tattoo: d.wears.includes('tattoo') });
  if (phones && !covered) band(p, tint);
  if (hat) (hat.back ?? hat.close)(p, tint, hair);
  if (phones) cups(p, tint);
}
