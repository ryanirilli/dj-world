import type { Choice, DJ, Part } from '../core/dj';
import { INK } from './people';
import { locks, TATTOO, type Pen } from './portraits';
import { blend, type P } from './raster';
import { IRISES, lipOf, type Tone } from './wardrobe';

/** The face of the DJ up close, put together from the parts in core/dj.ts. The pen is the middle of the head. */

/** From the right temple round the chin to the left cheek. */
const CHINS: Record<Choice<'face'>, P[]> = {
  oval: [[10.5, -3.5], [9.9, 3.6], [6.8, 9.6], [1.2, 13], [-5.4, 10.6], [-9.5, 4]],
  round: [[10.9, -3.5], [11.4, 3.4], [9, 9.2], [3.8, 12.2], [0.6, 12.4], [-2.8, 12.2], [-8.2, 9.2], [-11, 3.4]],
  heart: [[10.6, -3.5], [9.4, 3], [5.8, 8.8], [1.6, 13.4], [0, 13.4], [-4.4, 8.8], [-8.8, 3]],
  diamond: [[10.8, -3.5], [11.4, 1], [7.6, 8.4], [3, 13.6], [-0.8, 13.6], [-6, 8.4], [-10.8, 1]],
  square: [[10.6, -3.5], [10.3, 3.8], [8.6, 9.2], [4.6, 13], [0.8, 13.8], [-3.4, 13], [-7.6, 9.4], [-9.9, 3.8]],
  long: [[10.3, -3.5], [9.7, 4.4], [7.6, 11.4], [3.6, 15.4], [0.6, 16], [-2.6, 15.4], [-6.8, 11.4], [-9.3, 4.4]],
  chiseled: [[10.6, -3.5], [10.4, 4.6], [9.4, 9.8], [4.6, 14.8], [0.8, 15.4], [-3.2, 14.8], [-8.4, 9.8], [-10, 4.6]],
  full: [[10.9, -3.5], [12.6, 4], [11.6, 10], [6.6, 14.2], [0.8, 15.2], [-5.2, 14.2], [-10.4, 10], [-12, 4]],
};
/** Jaws like these come with heavy brows and no blush. */
const HEAVY: readonly Choice<'face'>[] = ['square', 'long', 'chiseled', 'full'];
/** With hardly any hair on top the skull has to be round by itself. */
export const shorn = (hair: Choice<'hair'>): boolean => hair === 'bald' || hair === 'buzz' || hair === 'mohawk';

const outline = (d: DJ): P[] => [...((shorn(d.hair) ? [[-10.4, -4], [-10.4, -10.6], [-6.4, -16], [0, -17.6], [6.6, -16], [10.6, -10.6]] : [[-10.4, -4], [-9.5, -11], [0, -15], [9.5, -11]]) as P[]), ...CHINS[d.face]];

/**
 * The face with everything that grows on it. `open`, from 0 to 2, is how wide a mouth that can open is.
 * With `only`, the face stays blank apart from that part.
 */
export function drawFace(p: Pen, d: DJ, skin: Tone, hair: Tone, open: number, only?: Part): void {
  const shape = outline(d);
  const chin = CHINS[d.face];
  const heavy = HEAVY.includes(d.face);
  const low = Math.max(...chin.map((c) => c[1]));
  p.shape(shape, skin[1]);
  p.within(shape, () => {
    // Shade down the far side, along the jaw.
    const far = chin.filter(([x]) => x > 0);
    p.shape([[14, -8], [14, 18], [far[far.length - 1]![0], 18], ...far.map(([x, y]): P => [x - 2.4, y - 1]).reverse(), [8.2, -9]], skin[2], false);
    p.shape([[-9.4, -5], [-8.6, -9], [-7, -8], [-8, -3], [-8.4, 2]], skin[0], false);
    if (!only && !heavy && d.beard === 'none') for (const s of [-1, 1]) p.oval(s * 6.4 + 0.5, 4.2, 2.5, 1.4, blend(skin[1], '#f0506a', 0.35));
    if (shorn(d.hair)) p.stroke([[-7.4, -11], [-4.6, -14], [-1.4, -15]], 1.2, skin[0]);
    if (d.wears.includes('tattoo')) {
      // A bolt at the temple and two tears.
      p.shape([[-7, -13], [-4, -13.4], [-5.4, -10.4], [-3.4, -10.6], [-7.4, -5.6], [-6.4, -9], [-8.4, -8.8]], TATTOO, false, false);
      for (const y of [3, 5]) p.dot(7.4, y, 0.8, TATTOO);
    }
    if (d.beard === 'stubble') p.shape([[-13, 2], [-8.4, 4.4], [-5.6, 6.4], [-4, 4.8], [0.8, 4.4], [6, 4.8], [7, 6.4], [9, 4.4], [14, 2], [14, 18], [-13, 18]], blend(skin[1], hair[2], 0.3), false);
    if (d.beard === 'full') p.shape([[-13, -1], [-9.2, 1], [-8.6, 4], [-6.4, 5.4], [-3.4, 4.2], [0.8, 3.8], [5, 4.2], [7.4, 5.2], [9.2, 4], [9.8, 1], [14, -1], [14, 18], [-13, 18]], hair[1], false);
    if (d.beard === 'strap') p.shape([[-14, -2], ...chin.map(([x, y]): P => [0.4 + (x - 0.4) * 0.82, y * 0.82 + (y > 6 ? 0.8 : 0)]).reverse().slice(0, -1), [9.2, -2], [14, -2], [14, 20], [-14, 20]], hair[1], false);
    if (!only) nose(p, skin, heavy);
    if (!only || only === 'eyes') eyes(p, d, skin, hair, heavy);
  });
  if (d.beard === 'goatee') {
    p.shape([[-4.4, 6.4], [-3.4, 10], [4.8, 10], [6, 6.2], [6.4, 10], [4.6, low + 0.4], [0.8, low + 3.4], [-3, low + 0.4], [-4.9, 10]], hair[1]);
    p.stroke([[-2.4, low - 1.4], [-0.6, low + 1.2]], 0.8, hair[0]);
  }
  if (d.beard === 'long') longBeard(p, hair, open * 0.7);
  if (!only || only === 'mouth') mouth(p, d, skin, open);
  if (d.beard !== 'none' && d.beard !== 'stubble' && d.beard !== 'strap') tache(p, d.beard, hair);
}

function nose(p: Pen, skin: Tone, heavy: boolean): void {
  p.stroke([[1.6, -2.4], [2.6, 1.4], [2.9, 3]], 0.9, skin[2]);
  p.stroke([[2.8, 3.4], [1.4, 4], [-0.2, 3.3]], 0.8, blend(skin[2], '#4a1530', 0.35));
  if (heavy) for (const x of [-1.2, 3.6]) p.dot(x, 3.2, 0.8, skin[2]);
  p.stroke([[0.6, -2], [1, 1.4]], 0.7, skin[0]);
}

function eyes(p: Pen, d: DJ, skin: Tone, hair: Tone, heavy: boolean): void {
  const kind = d.eyes;
  // Light hair still needs brows that can be seen.
  const brow = blend(hair[2], INK, 0.25);
  for (const s of [-1, 1] as const) {
    const ex = s * 4.9 + 0.5;
    const ey = -1.2;
    const wide = heavy ? 1.7 : 1.1;
    if (kind === 'fierce') p.stroke([[ex - s * 3, ey - 2.9], [ex + s * 0.4, ey - 4.4], [ex + s * 3.4, ey - 5.4]], wide + 0.2, brow);
    else if (kind === 'sleepy' || kind === 'stoned') p.stroke([[ex - s * 2.8, ey - 4.6], [ex + s * 0.4, ey - 5], [ex + s * 3.2, ey - 4]], wide, brow);
    else if (heavy) p.stroke([[ex - s * 3, ey - 4.1], [ex + s * 0.8, ey - 5.1], [ex + s * 3.4, ey - 3.9]], wide, brow);
    else p.stroke([[ex - s * 2.4, ey - 4.4], [ex + s * 0.4, ey - 5.7], [ex + s * 3.2, ey - 4]], wide, brow);

    if (kind === 'stars') {
      const star = (r: number): P[] => Array.from({ length: 10 }, (_, i) => [ex + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r), ey + 0.2 - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.48 : r)]);
      p.shape(star(3.7), '#ffd63d', true, false);
      p.dot(ex - 0.8, ey - 0.6, 0.6, '#fff8d0');
    } else if (kind === 'hearts') {
      p.shape([[ex, ey + 3.2], [ex - 3.3, ey - 0.4], [ex - 2.8, ey - 2.5], [ex - 1.2, ey - 2.6], [ex, ey - 1.3], [ex + 1.2, ey - 2.6], [ex + 2.8, ey - 2.5], [ex + 3.3, ey - 0.4]], '#ff4a78', true, false);
      p.dot(ex - 1.5, ey - 1, 0.6, '#ffd0dc');
    } else if (kind === 'crosses') for (const k of [-1, 1]) p.stroke([[ex - 2.3, ey - 2.1 * k], [ex + 2.3, ey + 2.1 * k]], 1.3, INK);
    else if (kind === 'happy' || (kind === 'wink' && s > 0)) {
      p.stroke([[ex - 2.8, ey + 1], [ex - 1.4, ey - 1], [ex, ey - 1.5], [ex + 1.4, ey - 1], [ex + 2.8, ey + 1]], 1.15, INK);
      p.stroke([[ex - 1.6, ey + 1.4], [ex, ey + 0.8], [ex + 1.6, ey + 1.4]], 0.5, skin[2]);
    } else open(p, ex, ey, s, kind, IRISES[d.iris], skin);
  }
}

/** An eye that looks at you, with its lid as low as the mood has it. */
function open(p: Pen, ex: number, ey: number, s: 1 | -1, kind: Choice<'eyes'>, iris: string, skin: Tone): void {
  const heavyLid = kind === 'sleepy' || kind === 'stoned';
  const shape: P[] = [[ex - 3, ey + 0.4], [ex - 1.5, ey - 1.9], [ex + 1.5, ey - 1.9], [ex + 3, ey + 0.4], [ex + 1.3, ey + 2], [ex - 1.3, ey + 2]];
  p.shape(shape, kind === 'stoned' ? '#ff8f8f' : '#fffaf2', false);
  p.within(shape, () => {
    p.dot(ex + 0.2, ey + 0.1, 1.95, blend(iris, INK, 0.55));
    p.dot(ex + 0.2, ey + 0.1, 1.55, iris);
    p.dot(ex + 0.2, ey + 0.1, 0.8, INK);
    if (heavyLid) p.rect(ex - 4, ey - 4, 8, kind === 'stoned' ? 3.1 : 3.8, blend(skin[1], skin[2], 0.5));
    if (kind === 'fierce') p.shape([[ex - s * 4, ey - 4], [ex + s * 4, ey - 4], [ex + s * 4, ey - 2.2], [ex - s * 4, ey + 0.2]], blend(skin[1], skin[2], 0.5), false, false);
  });
  if (!heavyLid) p.rect(ex - 0.7, ey - 1.1, 0.9, 0.9, '#ffffff');
  const lid: P[] = heavyLid ? (kind === 'stoned' ? [[ex - s * 3, ey - 1.4], [ex, ey - 1.2], [ex + s * 3.4, ey + 0.4]] : [[ex - 3, ey], [ex, ey - 0.2], [ex + 3, ey]]) : kind === 'fierce' ? [[ex - s * 3, ey + 0.1], [ex, ey - 1.3], [ex + s * 3.4, ey - 1.9]] : [[ex - 3, ey + 0.2], [ex - 1.4, ey - 1.9], [ex + 1.4, ey - 1.9], [ex + 3, ey + 0.2]];
  p.stroke(lid, 1.1, INK);
  if (kind === 'stoned') p.stroke([[ex - 2.4, ey + 2.5], [ex, ey + 3.2], [ex + 2.4, ey + 2.5]], 1, blend(skin[2], '#8a3a7a', 0.4));
  if (kind === 'lashes') {
    // A line drawn out to a point, and lashes along it.
    p.stroke([[ex + s * 1.4, ey - 1.9], [ex + s * 3, ey - 0.4], [ex + s * 4.6, ey - 2.2]], 1, INK);
    for (const k of [-1, 0.6]) p.stroke([[ex + s * k, ey - 2.1], [ex + s * (k + 0.5), ey - 3.4]], 0.55, INK);
  }
}

/** Dark inside, with the tongue at the bottom, a lip all round and one clean row of teeth. */
function mouth(p: Pen, d: DJ, skin: Tone, open: number): void {
  const lip = lipOf(d.lips, skin);
  const painted = d.lips !== 'bare';
  const gold = d.wears.includes('grill');
  // Gold teeth are for showing.
  const kind = gold && ['smile', 'smirk', 'pout', 'flat', 'whistle'].includes(d.mouth) ? 'teeth' : d.mouth;
  const line = painted ? 1.6 : 1;
  const teeth = (x: number, y: number, w: number, h: number) => {
    p.rect(x, y, w, h, gold ? '#ffc53d' : '#fffaf2');
    if (!gold) return;
    p.rect(x, y, w, h * 0.35, '#fff4c0');
    for (let i = 1; i < 5; i++) p.rect(x + (i * w) / 5, y + 0.1, 0.35, h - 0.1, '#b8702f');
  };
  if (kind === 'smile') return p.stroke([[-3.6, 6.4], [-1.4, 8], [0.8, 8.5], [3.2, 8], [5.4, 6.2]], line, painted ? lip : blend(lip, INK, 0.35));
  if (kind === 'smirk') return p.stroke([[-2.6, 7.8], [0.6, 8.2], [3.8, 7.2], [5.8, 5.2]], line, painted ? lip : blend(lip, INK, 0.35));
  if (kind === 'flat') return p.stroke([[-2.8, 7.6], [4.6, 7.6]], line, painted ? lip : blend(lip, INK, 0.35));
  if (kind === 'pout') {
    const full = painted ? lip : blend(lip, '#ff8a8a', 0.25);
    p.shape([[-3.4, 7.6], [-0.8, 5.6], [0.9, 6.4], [2.6, 5.6], [5.2, 7.6], [2.8, 10.2], [-1, 10.2]], full, false);
    p.stroke([[-3.4, 7.6], [0.9, 8], [5.2, 7.6]], 0.7, blend(full, INK, 0.6));
    p.stroke([[-0.4, 9.2], [1.6, 9.2]], 0.6, blend(full, '#ffffff', 0.45));
    return;
  }
  if (kind === 'whistle') {
    p.dot(0.9, 7.8, 2.3, lip);
    p.dot(0.9, 7.8, 1.3, '#5a1436');
    return;
  }
  if (kind === 'teeth') {
    const m: P[] = [[-4.4, 5.8], [0.8, 6.3], [6, 5.8], [5.2, 9], [0.8, 9.9], [-3.6, 9]];
    p.shape(m, '#5a1436', false);
    p.within(m, () => {
      teeth(-4.4, 5.6, 10.4, 2);
      teeth(-4.4, 8, 10.4, 2);
      if (!gold) for (let i = 1; i < 6; i++) p.rect(-4.2 + i * 1.7, 5.6, 0.35, 5, '#b8a8c4');
    });
    p.stroke([...m, m[0]!], line * 0.8, lip);
    return;
  }
  const drop = open * 0.9;
  const m: P[] = [[-4.4, 5.3], [-2, 6], [0.8, 6.2], [3.6, 6], [6.2, 5.1], [5, 8 + drop * 0.7], [2.8, 9.6 + drop], [0.4, 10 + drop], [-2, 9.4 + drop], [-4, 7.8 + drop * 0.6]];
  p.shape(m, '#5a1436', false);
  p.within(m, () => {
    p.oval(1, 10.6 + drop, 3.2, 2.1, '#f0607a');
    if (kind !== 'tongue') p.oval(0.6, 10 + drop, 1.6, 0.8, '#ff96a4');
  });
  p.stroke([...m, m[0]!], line * 0.8, lip);
  teeth(-3.2, 6.5, 8.2, 1.6);
  if (kind === 'gap') p.rect(0.4, 6.5, 1.1, 1.7, '#5a1436');
  if (kind === 'fangs') for (const x of [-2.2, 3.8]) p.shape([[x - 0.9, 7.6], [x + 0.9, 7.6], [x, 10.6]], gold ? '#ffc53d' : '#fffaf2', false, false);
  if (kind === 'tongue') {
    p.shape([[-1, 8.6], [3.4, 8.6], [3.7, 12.6 + drop], [1.2, 14.8 + drop], [-1.3, 12.6 + drop]], '#ff6a88');
    p.stroke([[1.2, 9.4], [1.2, 12.4 + drop]], 0.7, '#c83a64');
  }
}

/** Down to the collar. */
function longBeard(p: Pen, hair: Tone, d: number): void {
  const shape: P[] = [[-10.8, -2], [-11.6, 6], [-10.4, 13], [-6, 19 + d], [0.6, 22.4 + d], [7.4, 19 + d], [11.4, 13], [12, 6], [11, -2], [9.4, 2.4], [6.4, 3.4], [3.4, 2.8], [0.8, 3.8], [-2, 2.8], [-5.2, 3.4], [-8.6, 2.4]];
  p.shape(shape, hair[1]);
  // No ink where the beard meets the cheeks.
  p.stroke(shape.slice(8), 1.5, hair[1]);
  p.within(shape, () => {
    p.shape([[7, 2], [13, -2], [13, 14], [6, 24], [0, 24], [6, 14]], hair[2], false);
    locks(p, [[[-9.6, 3], [-9, 11], [-5, 18]], [[-7, 6], [-6, 13], [-2.6, 20]], [[-10.6, 0], [-10.6, 8], [-8, 15]], [[8.4, 5], [7.4, 13], [4, 20]], [[10.6, 1], [10.4, 9], [7.4, 16]], [[-2.6, 13 + d], [-1, 20]], [[3, 13 + d], [2, 20]]], hair);
  });
}

function tache(p: Pen, beard: Choice<'beard'>, hair: Tone): void {
  const big = beard === 'tache' || beard === 'long';
  for (const s of [-1, 1]) {
    const half: P[] = beard === 'handlebar' ? [[0.8, 4.6], [0.8 + s * 3, 4.6], [0.8 + s * 5.8, 6], [0.8 + s * 8, 4.6], [0.8 + s * 7.8, 2.6]] : [[0.8, 4.4], [0.8 + s * 3.2, 4.4], [0.8 + s * 5.6, 6.2]];
    const wide = beard === 'handlebar' ? 1.3 : big ? 2 : 1.3;
    // A shade below it, so that light hair shows on light skin.
    if (beard !== 'long' && beard !== 'full') p.stroke(half.map(([x, y]): P => [x, y + 0.9]), wide, hair[2]);
    p.stroke(half, wide, s < 0 ? blend(hair[1], hair[0], 0.4) : hair[1]);
  }
}
