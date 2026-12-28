import { clamp, cycle, noise } from '../../../core/math';
import type { G } from '../../../ui/pixels';
import { INK, SKINS, type Tone, tone } from '../../palette';
import { figure, type Pen } from '../../pen';
import { blend, type Path, pts } from '../../raster';
import { armsUp, ears, sleeveUp } from '../anatomy';
import { HAIR } from '../hair';
import type { Hairstyle } from '../hair/Hairstyle';
import { HEADGEAR } from '../wears/headwear';

/** The people in front of us in the crowd, seen from behind. */

type FromBehind = Pick<Hairstyle, 'back' | 'coversEars'>;
interface Back {
  skin: Tone;
  hair: Tone;
  style: FromBehind;
  top: Tone;
  wear: 'tee' | 'stripes' | 'hoodie' | 'vest' | 'jacket';
}

/** An Afro that keeps the ears free. */
const roundAfro: FromBehind = {
  back(p, { hair }) {
    const round = pts`-12,5 -15.6,-3 -14,-12 -7.6,-18.6 0,-20.4 7.8,-18.6 14.2,-12 15.8,-3 12.2,5 6,8.6 -6,8.6`;
    p.shape(round, hair[1]);
    p.within(round, () => {
      p.patch(pts`6,-20 17,-10 16,8 5,10 11,-4`, hair[2]);
      for (let i = 0; i < 90; i++) {
        const cx = -15 + noise(i) * 30;
        const cy = -20 + noise(i + 200) * 28;
        p.dot(cx, cy, 0.8, cx + cy < -14 ? hair[0] : hair[2]);
      }
    });
  },
};
/** Short hair under a red cap. */
const cap: FromBehind = {
  back(p, colours) {
    HAIR.quiff.back(p, colours);
    HEADGEAR.cap.back?.(p, tone('#e8475a', '#a92c5a', '#ff9a94'), colours.hair);
  },
};

const BACKS: readonly Back[] = [
  { skin: SKINS.tan, hair: tone('#f4c04e', '#b06a34', '#fff0a4'), style: HAIR.long, top: tone('#e8475a'), wear: 'vest' },
  { skin: SKINS.deep, hair: tone('#38243c', '#1e1430', '#7a5468'), style: roundAfro, top: tone('#f2b53c'), wear: 'jacket' },
  { skin: SKINS.pale, hair: tone('#e8603c', '#a02c3c', '#ffac6a'), style: HAIR.bun, top: tone('#2f9c8a'), wear: 'stripes' },
  { skin: SKINS.brown, hair: tone('#3a2438', '#1e1430', '#6a4a60'), style: HAIR.braids, top: tone('#fdf0dc', '#b7a6c8'), wear: 'tee' },
  { skin: SKINS.tan, hair: tone('#4ad0dc', '#2a7ca8', '#c0fff4'), style: HAIR.spikes, top: tone('#f58fbd'), wear: 'hoodie' },
  { skin: SKINS.pale, hair: tone('#7a4a34', '#472838', '#b9804e'), style: cap, top: tone('#6a5ad0'), wear: 'tee' },
  { skin: SKINS.deep, hair: tone('#2e2238', '#17102a', '#5c4a64'), style: HAIR.buzz, top: tone('#8fd08a'), wear: 'jacket' },
  { skin: SKINS.brown, hair: tone('#ff9ac4', '#c04a94', '#ffdcec'), style: HAIR.bob, top: tone('#4a7ac8'), wear: 'stripes' },
];

const SHOULDERS = pts`-14,90 -14,40 -14,14 -15,7 -12.4,2.4 -6,-0.6 0,-1.6 6,-0.6 12.4,2.4 15,7 14,14 14,40 14,90`;

/** A back in whatever it wears, hung from between the shoulders at the pen. */
function backOf(p: Pen, { top, wear, skin }: Back): void {
  const shape: Path = wear === 'vest'
    ? pts`
    -12,90 -12,40 -12,16 -9.6,9 -9,0.4 -5.6,-0.6 -4,5 0,7 4,5 5.6,-0.6 9,0.4 9.6,9 12,16 12,40 12,90
  `
    : SHOULDERS;
  if (wear === 'vest') {
    p.shape(SHOULDERS, skin[1]);
    p.within(SHOULDERS, () => p.patch(pts`8,0 16,4 15,60 11,60 11.6,12`, skin[2]));
  }
  p.shape(shape, top[1]);
  p.within(shape, () => {
    if (wear === 'stripes') { for (let d = 4; d < 64; d += 6) p.rect(-16, d, 32, 2.8, '#fdf0dc'); }
    if (wear === 'jacket') {
      p.patch(pts`-16,-4 16,-4 15,8 0,10 -15,8`, blend(top[1], top[2], 0.45));
      p.stroke(pts`-15,8 0,10 15,8`, 0.7, top[2]);
      p.dot(0, 22, 6.4, '#fdf0dc');
      p.dot(0, 22, 5.4, '#e8475a');
      p.dot(0, 22, 2, '#fdf0dc');
      p.dot(0, 22, 0.8, INK);
    }
    p.patch(pts`8,-2 17,4 17,90 9.6,90 10.4,40 11,12`, top[2]);
    p.stroke(pts`-12.6,30 -13,10 -10.6,4`, 1.1, top[0]);
    p.stroke(pts`-4,60 -3,34 -6,18`, 0.6, top[2]);
  });
  if (wear === 'hoodie') {
    const hood = pts`-9.6,0 -6,-4 6,-4 9.8,0 8,9 0,13 -8,9`;
    p.shape(hood, top[1]);
    p.within(hood, () => {
      p.patch(pts`3,-4 11,-1 7,11 0,14 5,5`, top[2]);
      p.stroke(pts`-7.4,1 -5.6,7 -1,10`, 0.8, top[0]);
    });
  } else if (wear !== 'vest') p.stroke(pts`-6,-1 0,1.2 6,-1`, 1.4, top[2]);
}

/**
 * Someone from behind with both arms up, leaning into the sway, from -1 to 1. (x, y) is between the
 * shoulders and `u` is half the width of a hand or so. `n` picks who.
 */
export function drawBack(g: G, x: number, y: number, u: number, sway: number, n: number, up = true): void {
  const s = Math.round(clamp(sway, -1, 1) * 5) / 5;
  const who = cycle(BACKS, n);
  figure(g, `back ${n % BACKS.length} ${s} ${up}`, x, y, u, [32, 44, 64, 106], (p) => {
    const lean = s * 3;
    if (up) armsUp(p, who.skin, who.wear === 'vest' ? null : who.top, lean);
    backOf(p, who);
    if (up && who.wear !== 'vest') { for (const k of [-1, 1]) p.sleeve(...sleeveUp(k, lean, false, 0), who.top); }
    p.at(lean * 0.6, -9, 0.82).shape(pts`-4.4,6 4.4,6 5,12.4 0,14 -5,12.4`, who.skin[2]);
    const head = p.at(lean, -11, 0.82);
    if (!who.style.coversEars) ears(head, who.skin);
    who.style.back(head, { ...who, tattoo: false });
  });
}
