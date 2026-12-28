import { type DJ, dj, lookKey, type Part, type Wear } from '../../../core/dj';
import type { G } from '../../../ui/pixels';
import { COLOURS, DYES, INK, MANNEQUIN, SKINS, TINTS, type Tone } from '../../palette';
import { figure, type Pen } from '../../pen';
import { blend, mirror, type P, paths, pts } from '../../raster';
import { ears, neck, TATTOO } from '../anatomy';
import { CLOTH } from '../cloth';
import { drawFace } from '../face';
import { hairOf } from '../hair';
import { eyewearOf, headwearOf } from '../wears';
import { cigarette } from '../wears/cigarette';
import { band, cups } from '../wears/headphones';
import { chain, hoops } from '../wears/jewellery';

/** Which arm is in the air. */
export type Raised = 'left' | 'right' | 'both' | 'none';

interface Pose {
  raised: Raised;
  /** How high the raised fists are, in steps from 0 to 2. */
  pump: number;
  /** From 0 to 2, how wide the mouth is. */
  open: number;
  /** How far down the hands on the decks are. */
  reach: number;
}

/** What every part of the figure needs to know. */
interface Figure extends Pose {
  d: DJ;
  skin: Tone;
  jacket: Tone;
  shirt: { base: string; dark: string };
  /** The clothes are drawn, not only the shape of the body. */
  dressed: boolean;
  /** How much further out the shoulders of someone big are. */
  out: number;
}

/**
 * The DJ big enough to fill the screen, from the front and behind the decks. (x, y) is the chin. With
 * `only`, it is a blank figure that shows just that part.
 */
export function drawDJ(g: G, x: number, y: number, u: number, pose: Pose, d: DJ = dj, only?: Part): void {
  const { raised, pump, open, reach } = pose;
  figure(g, `dj ${only ?? ''} ${lookKey(d)} ${raised} ${pump} ${open} ${Math.round(reach)}`, x, y, u, [44, 58, 88, 110], (p) => {
    const dressed = !only || only === 'cloth';
    const skin = only && only !== 'face' ? MANNEQUIN : SKINS[d.skin];
    const f: Figure = {
      ...pose,
      d,
      skin,
      dressed,
      jacket: dressed ? COLOURS[d.colour] : skin,
      shirt: dressed ? CLOTH[d.cloth].shirt : { base: skin[1], dark: skin[2] },
      out: d.build === 'big' ? 8 : 0,
    };
    const head = p.at(0, -9);
    const hair = hairOf(d.hair, headwearOf(d)?.covers ?? false);
    const colours = { hair: DYES[d.dye], skin, tattoo: d.wears.includes('tattoo') };
    armsBehind(p, f);
    if (hair.loose) hair.behind?.(head, colours);
    shirt(p, f);
    chest(p, f);
    for (const s of [-1, 1]) jacketSide(p, f, s);
    if (d.wears.includes('chain')) chain(p);
    else if (!only) p.stroke(pts`-5,9.4 -2,14.6 0,15.6 2,14.6 5,9.4`, 0.7, '#ffe08a');
    // Clothes hang there by themselves.
    if (only === 'cloth') return;
    if (!hair.loose) hair.behind?.(head, colours);
    drawHead(head, f, only);
  });
}

// ---- Arms. `s` is -1 for the one on the left ----

const isUp = ({ raised }: Figure, s: number): boolean => raised === 'both' || raised === (s < 0 ? 'left' : 'right');
const thick = ({ d }: Figure): number => (d.build === 'big' ? 1.22 : 1);

/** A sleeve from the shoulder to the wrist, and how wide it is on the way. */
function sleeve(f: Figure, s: number): { line: [P, P, P]; wide: [number, number, number] } {
  const { out, pump, reach } = f;
  const k = thick(f);
  const big = f.d.build === 'big';
  return isUp(f, s)
    ? { line: [[s * (12.4 + out), 16.4], [s * (24 + out), 4], [s * (23.4 + out * 0.7), -12 - pump * 2]], wide: [11.6 * k, 9 * k, 7.6 * k] }
    : {
      line: [[s * (12.6 + out), 17.4], [s * (20.8 + out * 1.3), 25], [s * (22 + out * 0.3), reach - (big ? 4.6 : 7)]],
      wide: [9.6 * k, 9.4 * k, big ? 9.2 : 7.8],
    };
}

/** Draws the cloth on the sleeves, if it goes there. */
const printOf = (p: Pen, { d, dressed, jacket }: Figure): (() => void) | undefined => {
  const cloth = CLOTH[d.cloth];
  return dressed && !cloth.bodyOnly ? () => cloth.close(p, jacket) : undefined;
};

/** The end of a sleeve. */
function cuff(p: Pen, { jacket }: Figure, s: number, [, a, b]: readonly [P, P, P], wide: number): void {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const back = (k: 0 | 1) => b[k] - ((b[k] - a[k]) / n) * 1.6;
  p.limb([[back(0), back(1)], b], [wide, wide], s < 0 ? jacket : [jacket[1], jacket[1], jacket[2]]);
}

/** Whatever the arms look like behind the body: all of a raised one, and the ink line of one that reaches down. */
function armsBehind(p: Pen, f: Figure): void {
  const { out, pump, jacket, skin } = f;
  for (const s of [-1, 1]) {
    const { line, wide } = sleeve(f, s);
    if (!isUp(f, s)) {
      p.limb(line, wide, jacket);
      continue;
    }
    p.limb([[s * (14 + out), 15], [s * (24 + out), 4], [s * (23 + out * 0.6), -20 - pump * 2]], [8.4, 7, 5], skin, 'fist');
    p.limb(line, wide, jacket);
    p.sleeve(line, wide, jacket, 1, printOf(p, f));
    cuff(p, f, s, line, wide[2]);
  }
}

/** An arm that passes in front of the body, so only a fold from the armpit down tells the two apart. */
function armInFront(p: Pen, f: Figure, s: number): void {
  const { line, wide } = sleeve(f, s);
  const [a, b, c] = line;
  p.sleeve(line, wide, f.jacket, 1, printOf(p, f));
  p.stroke([[a[0] + s * 1.6, b[1] - 1], [b[0] - (s * wide[1]) / 2, b[1] + 1.4], [c[0] - (s * wide[2]) / 2, c[1]]], 0.7, INK);
  p.limb([[c[0], c[1] - 1], [s * 22, f.reach]], [5, 5], f.skin, 'fist');
  cuff(p, f, s, line, wide[2]);
}

// ---- The body: an open jacket over a shirt ----

function shirt(p: Pen, { d, dressed, shirt: { base, dark }, out }: Figure): void {
  const wide = 17 + out * 1.3;
  const body: P[] = [[-wide, 90], [-wide, 50], [-wide, 22], [-15 - out, 13], [-7, 9], [0, 8.4], [7, 9], [15 + out, 13], [wide, 22], [wide, 50], [wide, 90]];
  p.shape(body, base);
  p.within(body, () => {
    p.patch([[4 + out, 8], [30, 12], [30, 60], [9 + out, 60], [8 + out, 24]], dark);
    if (d.build === 'curvy') {
      // Full in the bust, with the light on top and the shade underneath.
      for (const s of [-1, 1]) {
        p.stroke(mirror(pts`14.6,25 12.4,32 7,34.4 0.8,30.4`, s), 1.9, dark);
        p.stroke([[s * 9.6 - 1, 21], [s * 6 - 1, 19.8]], 1.4, blend(base, '#ffffff', 0.4));
      }
      p.stroke(pts`0,24 0.2,29.6`, 0.9, dark);
    }
    if (d.build === 'big') {
      // The shirt is stretched over a proud belly.
      p.stroke(pts`-11,24 -4,27.6 3,27.8 11,24`, 1, dark);
      p.stroke(pts`-9,31 -10,36 -9.4,41`, 1.6, '#ffffff');
      p.dot(0.4, 38, 0.9, dark);
    }
    // The skull needs a flat shirt with nothing hanging in front of it.
    if (dressed && d.cloth === 'studs' && d.build === 'slim' && !d.wears.includes('chain') && d.beard !== 'long') skull(p);
  });
}

function skull(p: Pen): void {
  p.dot(0, 24, 4.4, '#fff4dc');
  p.rect(-2.4, 26, 4.8, 4, '#fff4dc');
  for (const s of [-1, 1]) p.dot(s * 1.9, 24.2, 1.2, INK);
  for (const x of [-1.2, 0.6]) p.rect(x, 28.2, 0.6, 2, INK);
}

/** The neck, and what is on it. */
function chest(p: Pen, { d, dressed, skin }: Figure): void {
  neck(p.at(0, -7, d.build === 'big' ? 1.24 : 1), skin);
  if (d.wears.includes('tattoo')) { for (const [a, b] of paths`-3.6,6 -1,9 | -1,6 -3.6,9 | 1.4,6.4 3.8,8.8`) p.stroke([a!, b!], 0.8, TATTOO); }
  if (d.build === 'curvy' && dressed) {
    // A choker with a golden stud.
    p.stroke(pts`-5,4.4 0,6 5,4.4`, 1.9, INK);
    p.dot(0, 6, 1, '#ffd63d');
  }
}

/** One side of the open jacket, with the sleeve that belongs to it. */
function jacketSide(p: Pen, f: Figure, s: number): void {
  const { d, dressed, jacket, out } = f;
  const wide = 17 + out * 1.3;
  const flap: P[] = d.build === 'curvy'
    ? mirror(pts`5,8.4 13,11 18,18 21,27 16,38 17,50 19,90 10,90 10.4,41 15.4,30 14,21 7,15`, s)
    : mirror([
      [5, 8.4],
      [14 + out, 11],
      [19 + out * 1.3, 20],
      [19 + out * 1.6, 40],
      [19 + out * 1.3, 90],
      [9 + out * 0.6, 90],
      [9.4 + out * 0.7, 50],
      [9.4 + out * 0.5, 34],
      [6.4, 20],
    ], s);
  p.shape(flap, jacket[1]);
  p.within(flap, () => {
    // Shade down the side away from the light.
    if (s > 0) p.patch([[wide - 5, 24], [wide + 12, 24], [wide + 12, 92], [wide - 6, 92], [wide - 6.6, 50]], jacket[2]);
    if (dressed) CLOTH[d.cloth].close(p, jacket);
  });
  if (isUp(f, s)) {
    const { line, wide: across } = sleeve(f, s);
    p.sleeve(line, across, jacket, 0.5, printOf(p, f));
  } else armInFront(p, f, s);
  // The collar.
  p.shape(mirror(pts`4.6,7.4 9,9 10.6,17 7,21`, s), s < 0 ? jacket[0] : jacket[1]);
}

// ---- The head. The pen is its middle ----

function drawHead(p: Pen, { d, skin, open }: Figure, only?: Part): void {
  const on = (w: Wear) => d.wears.includes(w);
  const dye = DYES[d.dye];
  const tint = TINTS[d.tint];
  const hat = headwearOf(d);
  const covered = hat?.covers ?? false;
  const { tall, shorn } = hairOf(d.hair, false);
  // The band goes over most hair, but a mohawk or a quiff stands up through it.
  const through = covered || tall || shorn;
  if (on('phones') && through) band(p, tint, covered);
  ears(p, skin);
  drawFace(p, d, skin, dye, open, only);
  if (on('ring')) {
    p.dot(1.4, 4.8, 1.3, '#ffd63d');
    p.dot(1.4, 4.4, 0.6, skin[2]);
  }
  eyewearOf(d)?.close(p, tint);
  hairOf(d.hair, covered).front(p, { hair: dye, skin, tattoo: on('tattoo') });
  if (on('phones') && !through) band(p, tint);
  hat?.close(p, tint);
  if (on('phones')) cups(p, tint);
  if (on('hoops')) hoops(p.at(0, on('phones') ? 2.4 : 0, 1.05), '#ffd63d');
  if (on('cig')) cigarette(p);
}
