import { noise } from '../core/math';
import { dj, lookKey, type Choice, type DJ, type Part, type Wear } from '../core/dj';
import type { G } from '../ui/pixels';
import { drawFace, shorn } from './face';
import { falls, hairBehind, hairInFront } from './hair';
import { INK } from './people';
import { armsUp, backOfHead, domeBack, ears, figure, hoops, JEANS, neck, Pen, shades, sleeveUp, TATTOO, type Cut } from './portraits';
import { blend, curve, type P } from './raster';
import { COLOURS, DYES, MANNEQUIN, SHIRTS, SKINS, TINTS, type Tone } from './wardrobe';

/** The DJ big enough to fill the screen, from the front and from behind. face.ts and hair.ts draw the head. */

const palette = (d: DJ) => ({ skin: SKINS[d.skin], hair: DYES[d.dye], jacket: COLOURS[d.colour], tint: TINTS[d.tint] });
/** The skin of the DJ's hands, for a hand that has to lie over the gear. */
export const handOf = (d: DJ): Tone => SKINS[d.skin];

/** Each style of hair from behind. */
const CUTS: Record<Choice<'hair'>, Cut> = {
  bald: 'bald', buzz: 'fade', quiff: 'plain', spikes: 'spikes', mohawk: 'mohawk', curls: 'curls', afro: 'afro', bun: 'bun', buns: 'buns', bob: 'bob', long: 'long', braids: 'braids', dreads: 'dreads', mullet: 'mullet',
};
const UNDER_HAT: Partial<typeof CUTS> = { quiff: 'fade', spikes: 'fade', mohawk: 'fade', bun: 'plain', buns: 'plain', curls: 'plain' };

// ---- Things to wear. The pen is the middle of the head ----

/** The band of the headphones. Under a hat only its ends show. */
function band(p: Pen, t: Tone, hat = false): void {
  const all: P[] = [[-12.6, -3], [-12, -11], [-7, -17.4], [0, -19.6], [7, -17.4], [12, -11], [12.6, -3]];
  for (const line of hat ? [all.slice(0, 2), all.slice(5)] : [all]) {
    p.stroke(line, 4.2, INK);
    p.stroke(line, 2.8, t[1]);
  }
  if (!hat) p.stroke([[-12.4, -5], [-11.4, -11.6], [-6.6, -17.6], [0, -19.6]], 1.2, t[0]);
}
function cups(p: Pen, t: Tone): void {
  for (const s of [-1, 1]) {
    p.shape([[s * 10.2, -5.6], [s * 13.8, -5.8], [s * 15.8, -1], [s * 13.8, 4.6], [s * 10.2, 4.2]], s < 0 ? t[1] : t[2]);
    p.stroke([[s * 13.4, -3.6], [s * 14.4, -0.8], [s * 13.4, 2.4]], 0.8, s < 0 ? t[0] : t[1]);
  }
}

function eyewear(p: Pen, wears: readonly Wear[], t: Tone): void {
  if (wears.includes('shades')) shades(p, t[1], t[0]);
  else if (wears.includes('hearts')) {
    for (const s of [-1, 1]) {
      const x = s * 5 + 0.5;
      p.shape([[x, 4], [x - 4.6, -1], [x - 4, -4.4], [x - 1.8, -4.8], [x, -3], [x + 1.8, -4.8], [x + 4, -4.4], [x + 4.6, -1]], t[1], true, false);
      p.stroke([[x - 2.8, -1.4], [x - 2.4, -3.2]], 1, t[0]);
      p.stroke([[s * 9.4 + 0.5, -2.4], [s * 11, -2.6]], 0.8, INK);
    }
    p.stroke([[-0.4, -2.2], [1.4, -2.2]], 0.9, INK);
  } else if (wears.includes('visor')) {
    // One piece of glass from ear to ear.
    const glass: P[] = [[-11.6, -5], [-5, -5.8], [0.5, -6], [6, -5.8], [12, -5], [11.6, -0.6], [7, 2.4], [2.6, 1.4], [0.5, -0.2], [-1.6, 1.4], [-6, 2.4], [-11.2, -0.6]];
    p.shape(glass, t[1]);
    p.within(glass, () => {
      p.rect(-13, -7, 26, 2.6, t[0]);
      p.rect(-13, 0, 26, 3, t[2]);
      p.stroke([[-8, 2], [-4.6, -6]], 1.2, '#ffffff');
      p.stroke([[-5.4, 2], [-2.4, -5]], 0.7, '#ffffff');
    });
  }
}

/** One thing to wear by itself, for a button. (x, y) is its middle and `size` how wide it may be. */
export function drawWear(g: G, x: number, y: number, size: number, w: Wear, t: Tone): void {
  // How far each thing is across, and where its middle is on a head.
  const [wide, my] = ({ phones: [34, -6], hat: [38, -14], cap: [28, -13], horns: [26, -18], crown: [24, -18], shades: [21, -1], hearts: [22, -1], visor: [26, -2], cig: [18, 6], grill: [14, 8], hoops: [18, 0], ring: [14, 0], tattoo: [14, -9], chain: [22, 22] } as const)[w];
  const u = size / wide;
  const p = new Pen(g, x, y - my * u, u);
  if (w === 'phones') { band(p, t); cups(p, t); }
  else if (w === 'hat') cowboyHat(p, t);
  else if (w === 'cap') cap(p, t);
  else if (w === 'horns') horns(p);
  else if (w === 'crown') crown(p);
  else if (w === 'shades' || w === 'hearts' || w === 'visor') eyewear(p, [w], t);
  else if (w === 'chain') chainOn(p);
  else if (w === 'cig') cigarette(new Pen(g, x - 13 * u, y - my * u, u));
  else if (w === 'grill') {
    const m: P[] = [[-6.6, 4], [0, 4.8], [6.6, 4], [5.4, 10], [0, 12], [-5.4, 10]];
    p.shape(m, '#ffc53d');
    p.within(m, () => {
      p.rect(-7, 4, 14, 1.6, '#fff4c0');
      for (let i = -1; i < 2; i++) p.rect(i * 3.2 - 0.3, 4, 0.7, 9, '#a8582f');
      p.rect(-7, 7.6, 14, 0.8, '#a8582f');
    });
  } else if (w === 'hoops') for (const s of [-1, 1]) loop(p, s * 5, 0, 3.6);
  else if (w === 'ring') loop(p, 0, 0, 5);
  else p.shape([[2.4, -16], [-5, -8], [-1, -8], [-2.6, -2], [5, -11], [1, -11]], '#8fa0ff', true, false);
}
function loop(p: Pen, x: number, y: number, r: number): void {
  const ring = Array.from({ length: 13 }, (_, i): P => [x + Math.sin((i * Math.PI) / 6) * r, y - Math.cos((i * Math.PI) / 6) * r]);
  p.stroke(ring, r * 0.8, INK);
  p.stroke(ring, r * 0.36, '#ffd63d');
  p.stroke(ring.slice(8, 12), r * 0.3, '#fff4c0');
}

/** A cowboy hat pulled down to the brows. It looks much the same from behind. */
function cowboyHat(p: Pen, hat: Tone): void {
  const crown: P[] = [[-11, -9], [-10.8, -17], [-8.6, -25], [-4.4, -26.4], [0, -23.4], [4.6, -26.4], [9, -25], [11.4, -17], [11.6, -9]];
  p.shape(crown, hat[1]);
  p.within(crown, () => {
    p.shape([[6.4, -27], [13, -20], [13, -8], [7, -8], [8, -17]], hat[2], false);
    p.stroke([[0, -24], [0.4, -20], [-0.4, -17]], 1.4, hat[2]);
    p.stroke([[-8.8, -14], [-7.8, -21], [-5.4, -24.4]], 1.2, hat[0]);
    p.stroke([[-12, -13.4], [0, -12.4], [12, -13.4]], 2.8, INK);
    for (let i = -4; i <= 4; i++) p.dot(i * 2.5 + 0.2, -12.6 - Math.abs(i) * 0.2, 0.7, '#ffd63d');
  });
  const brim: P[] = [[-23, -16.4], [-20.4, -11], [-12, -7.6], [0, -6.8], [12, -7.6], [20.8, -11], [23.6, -16.4], [18, -13.2], [10, -11.2], [0, -10.6], [-10, -11.2], [-18, -13.2]];
  p.shape(brim, hat[1]);
  p.within(brim, () => {
    p.shape([[8, -7], [22, -10], [24, -17], [18, -13], [8, -10]], hat[2], false);
    p.stroke([[-21.6, -14.6], [-17, -11.8], [-9, -10], [0, -9.4]], 0.9, hat[0]);
  });
}

/** A baseball cap from the front. */
function cap(p: Pen, t: Tone): void {
  const dome: P[] = [[-11.6, -7], [-11.4, -13], [-7, -19], [0, -21], [7, -19], [11.8, -13], [12, -7], [0, -9]];
  p.shape(dome, t[1]);
  p.within(dome, () => {
    p.shape([[6, -21], [14, -14], [13, -5], [7, -7], [8.4, -14]], t[2], false);
    p.stroke([[-8.8, -12], [-6, -16.8], [-2, -18.8]], 1.2, t[0]);
    // A bolt on the front.
    p.shape([[2, -19], [-3, -13.4], [-0.2, -13.4], [-1.4, -9.4], [3.8, -15], [1, -15]], '#fdf0dc', false, false);
  });
  const brim: P[] = [[-12.6, -6.4], [-7, -9.8], [0.4, -10.8], [8, -9.8], [13.4, -6.4], [8, -6.2], [0.4, -7], [-7, -6.2]];
  p.shape(brim, blend(t[1], t[2], 0.5));
  p.stroke([[-9, -7.8], [-4, -9.2], [1, -9.6]], 0.8, t[0]);
}

function horns(p: Pen): void {
  for (const s of [-1, 1]) {
    p.shape([[s * 4.4, -15.4], [s * 9.6, -12.4], [s * 12.2, -17], [s * 11.4, -24.4], [s * 8.4, -19.4]], s < 0 ? '#f0384e' : '#b8204a');
    p.stroke([[s * 7, -15.4], [s * 9.8, -19]], 0.9, s < 0 ? '#ff9a94' : '#f0384e');
  }
}

function crown(p: Pen): void {
  const gold: P[] = [[-9.4, -13], [-10.6, -23], [-6, -18.4], [-3.6, -25], [0.2, -19], [4, -25], [6.4, -18.4], [11, -23], [9.8, -13], [0.2, -11.6]];
  p.shape(gold, '#ffc53d', true, false);
  p.shape([[5, -12.4], [6.6, -18], [10.4, -21.6], [9.4, -13.2]], '#c4802c', false, false);
  p.stroke([[-8.8, -14.2], [0.2, -13], [9.2, -14.2]], 1, '#fff0b0');
  for (const [x, y, c] of [[-5, -16, '#ff4a78'], [0.2, -15.6, '#4fd8f0'], [5.4, -16, '#ff4a78']] as const) p.dot(x, y, 1.1, c);
}

/** Hanging from the corner of the mouth, with a curl of smoke. */
function cigarette(p: Pen): void {
  p.stroke([[4.6, 7.6], [14.6, 10]], 3.2, INK);
  p.stroke([[5, 7.7], [8, 8.4]], 1.8, '#f0a04c');
  p.stroke([[8, 8.4], [13.4, 9.7]], 1.8, '#fff8ec');
  p.dot(14.4, 9.9, 1.2, '#ff5a3c');
  p.dot(14.2, 9.6, 0.5, '#ffd63d');
  p.stroke([[15.4, 7.4], [17.4, 4], [15.6, 0.6], [18, -3], [17, -6.4]], 1.3, '#a49dd0');
  p.stroke([[15.4, 7.4], [17.4, 4], [15.6, 0.6], [17.4, -2]], 0.7, '#e4def4');
}

// ---- Clothes ----

type Print = Choice<'cloth'>;
/** What a jacket is made of. Draw it inside the shape of the jacket. */
function fabric(p: Pen, print: Print, t: Tone): void {
  if (print === 'leopard') for (let j = -10; j < 14; j++) for (let i = -2; i < 15; i++) {
    const [x, y] = [-28 + i * 4.6 + (j & 1) * 2.3 + noise(i + j * 13), 4 + j * 3.8 + noise(i * 3 + j) * 1.4];
    p.dot(x, y, 1.4, '#5c2b3c');
    p.dot(x + 0.3, y + 0.2, 0.6, '#d8803c');
  }
  else if (print === 'plaid') {
    for (let i = -6; i <= 6; i++) p.rect(i * 6.4 + 1, -34, 2.2, 122, '#5c1f3c');
    for (let j = -6; j < 12; j++) p.rect(-42, 3 + j * 6.4, 84, 2.2, '#5c1f3c');
    for (let i = -6; i <= 6; i++) p.rect(i * 6.4 + 4.6, -34, 0.6, 122, '#ffc0a8');
    for (let j = -6; j < 12; j++) p.rect(-42, 6.8 + j * 6.4, 84, 0.6, '#ffc0a8');
  } else if (print === 'quilt') for (let j = -8; j < 12; j++) {
    p.rect(-42, 14 + j * 6, 84, 1, t[2]);
    p.rect(-42, 15.2 + j * 6, 40, 0.8, t[0]);
  }
  else if (print === 'studs') for (let j = 0; j < 2; j++) for (let i = -8; i <= 8; i++) p.dot(i * 2.8 + (j % 2) * 1.4, 11.4 + j * 2.8 + Math.abs(i) * 0.35, 0.8, i < 0 ? '#ffffff' : '#c9c2ec');
  else if (print === 'zips') for (const s of [-1, 1]) {
    p.stroke([[s * 16.6, 18], [s * 12.6, 30]], 0.9, '#e4def4');
    p.dot(s * 12.6, 31, 0.9, '#ffffff');
  }
  else if (print === 'track') for (const s of [-1, 1]) {
    p.rect(s * 15 - 0.9, -34, 1.8, 124, '#ffffff');
    p.rect(s * 19 - 0.9, -34, 1.8, 124, '#ffffff');
  } else p.rect(-32, 37, 64, 60, '#ffd63d');
  if (print === 'flames') for (let i = -8; i <= 8; i++) {
    const tall = 9 + noise(i + 20) * 9;
    p.shape([[i * 3.6 - 2.6, 38], [i * 3.6 - 1.8, 36 - tall * 0.5], [i * 3.6 + 0.8, 36 - tall], [i * 3.6 + 2, 36 - tall * 0.45], [i * 3.6 + 2.8, 38]], '#f07c3e', false);
    p.shape([[i * 3.6 - 1.4, 38], [i * 3.6 + 0.2, 37 - tall * 0.55], [i * 3.6 + 1.6, 38]], '#ffd63d', false);
  }
}

/** Thick links and a golden record. The pen is the DJ's. */
function chainOn(p: Pen): void {
  const line = curve([[-7.4, 9.6], [-6, 15], [-2.6, 19.4], [0.2, 20.6], [3, 19.4], [6.2, 15], [7.6, 9.6]], false, 6);
  p.stroke(line, 2.4, INK);
  p.stroke(line, 1.5, '#ffc53d');
  line.forEach(([x, y], i) => i % 3 === 1 && p.dot(x, y, 0.5, i % 2 ? '#fff4c0' : '#b8702f'));
  p.dot(0.2, 23.4, 4.4, INK);
  p.dot(0.2, 23.4, 3.7, '#ffc53d');
  p.stroke([[-2.4, 23], [-1, 21], [1, 20.6]], 0.7, '#fff4c0');
  p.dot(0.2, 23.4, 1.6, '#b8702f');
  p.dot(0.2, 23.4, 0.6, INK);
}

/** The DJ from the front, behind the decks. `raised` is the arm in the air: -1, 1, 0 for both, or 2 for none. The pen is the chin.
 * With `only`, it is a blank figure that shows just that part. */
export function drawDJ(g: G, x: number, y: number, u: number, raised: -1 | 0 | 1 | 2, pump: number, open: number, reach: number, d: DJ = dj, only?: Part): void {
  figure(g, `dj ${only ?? ''} ${lookKey(d)} ${raised} ${pump} ${open} ${Math.round(reach)}`, x, y, u, [44, 58, 88, 110], (p) => {
    const colours = palette(d);
    const { hair, tint } = colours;
    const { cloth: print, hair: style } = d;
    const dressed = !only || only === 'cloth';
    const skin = only && only !== 'face' ? MANNEQUIN : colours.skin;
    const jacket = dressed ? colours.jacket : skin;
    const shirt = dressed ? SHIRTS[print] : { base: skin[1], dark: skin[2] };
    const on = (w: Wear) => d.wears.includes(w);
    const hat = on('hat') || on('cap');
    const [big, curvy] = [d.build === 'big', d.build === 'curvy'];
    // Shoulders that are further out, and arms to go with them.
    const out = big ? 8 : 0;
    const thick = big ? 1.22 : 1;
    const up = (s: number): P[] => [[s * (12.4 + out), 16.4], [s * (24 + out), 4], [s * (23.4 + out * 0.7), -12 - pump * 2]];
    const down = (s: number): P[] => [[s * (12.6 + out), 17.4], [s * (20.8 + out * 1.3), 25], [s * (22 + out * 0.3), reach - (big ? 4.6 : 7)]];
    const upWide = [11.6 * thick, 9 * thick, 7.6 * thick];
    const downWide = [9.6 * thick, 9.4 * thick, big ? 9.2 : 7.8];
    // Flames and zips stay on the body of the jacket.
    const cloth = !dressed || print === 'flames' || print === 'zips' ? undefined : () => fabric(p, print, jacket);
    const cuff = (s: number, line: P[], w: number) => {
      const [[ax, ay], [bx, by]] = [line[1]!, line[2]!];
      const n = Math.hypot(bx - ax, by - ay);
      p.limb([[bx - ((bx - ax) / n) * 1.6, by - ((by - ay) / n) * 1.6], [bx, by]], [w, w], s < 0 ? jacket : [jacket[1], jacket[1], jacket[2]]);
    };
    for (const s of [-1, 1]) if (!raised || raised === s) {
      p.limb([[s * (14 + out), 15], [s * (24 + out), 4], [s * (23 + out * 0.6), -20 - pump * 2]], [8.4, 7, 5], skin, 'fist');
      p.limb(up(s), upWide, jacket);
      p.sleeve(up(s), upWide, jacket, 1, cloth);
      cuff(s, up(s), upWide[2]!);
    } else p.limb(down(s), downWide, jacket);
    const head = new Pen(p.g, p.x, p.y - 9 * u, u);
    const loose = falls(style);
    if (loose) hairBehind(head, style, hair, hat);
    // An open jacket over a shirt.
    const wide = 17 + out * 1.3;
    const body: P[] = [[-wide, 90], [-wide, 50], [-wide, 22], [-15 - out, 13], [-7, 9], [0, 8.4], [7, 9], [15 + out, 13], [wide, 22], [wide, 50], [wide, 90]];
    p.shape(body, shirt.base);
    p.within(body, () => {
      p.shape([[4 + out, 8], [30, 12], [30, 60], [9 + out, 60], [8 + out, 24]], shirt.dark, false);
      if (curvy) {
        // Full in the bust, with the light on top and the shade underneath.
        for (const s of [-1, 1]) {
          p.stroke([[s * 14.6, 25], [s * 12.4, 32], [s * 7, 34.4], [s * 0.8, 30.4]], 1.9, shirt.dark);
          p.stroke([[s * 9.6 - 1, 21], [s * 6 - 1, 19.8]], 1.4, blend(shirt.base, '#ffffff', 0.4));
        }
        p.stroke([[0, 24], [0.2, 29.6]], 0.9, shirt.dark);
      }
      if (big) {
        // The shirt is stretched over a proud belly.
        p.stroke([[-11, 24], [-4, 27.6], [3, 27.8], [11, 24]], 1, shirt.dark);
        p.stroke([[-9, 31], [-10, 36], [-9.4, 41]], 1.6, '#ffffff');
        p.dot(0.4, 38, 0.9, shirt.dark);
      }
      if (dressed && print === 'studs' && !on('chain') && !big && !curvy && d.beard !== 'long') {
        // A skull on the shirt, unless the chain hangs there.
        p.dot(0, 24, 4.4, '#fff4dc');
        p.rect(-2.4, 26, 4.8, 4, '#fff4dc');
        for (const s of [-1, 1]) p.dot(s * 1.9, 24.2, 1.2, INK);
        for (const k of [-1.2, 0.6]) p.rect(k, 28.2, 0.6, 2, INK);
      }
    });
    neck(new Pen(p.g, p.x, p.y - 7 * u, u * (big ? 1.24 : 1)), skin);
    if (on('tattoo')) for (const [a, b] of [[[-3.6, 6], [-1, 9]], [[-1, 6], [-3.6, 9]], [[1.4, 6.4], [3.8, 8.8]]] as const) p.stroke([a, b], 0.8, TATTOO);
    if (curvy && dressed) {
      p.stroke([[-5, 4.4], [0, 6], [5, 4.4]], 1.9, INK);
      p.dot(0, 6, 1, '#ffd63d');
    }
    for (const s of [-1, 1]) {
      const flap: P[] = curvy
        ? [[s * 5, 8.4], [s * 13, 11], [s * 18, 18], [s * 21, 27], [s * 16, 38], [s * 17, 50], [s * 19, 90], [s * 10, 90], [s * 10.4, 41], [s * 15.4, 30], [s * 14, 21], [s * 7, 15]]
        : [[s * 5, 8.4], [s * (14 + out), 11], [s * (19 + out * 1.3), 20], [s * (19 + out * 1.6), 40], [s * (19 + out * 1.3), 90], [s * (9 + out * 0.6), 90], [s * (9.4 + out * 0.7), 50], [s * (9.4 + out * 0.5), 34], [s * 6.4, 20]];
      p.shape(flap, jacket[1]);
      p.within(flap, () => {
        // Shade down the side away from the light.
        if (s > 0) p.shape([[wide - 5, 24], [wide + 12, 24], [wide + 12, 92], [wide - 6, 92], [wide - 6.6, 50]], jacket[2], false);
        if (dressed) fabric(p, print, jacket);
      });
      if (!raised || raised === s) p.sleeve(up(s), upWide, jacket, 0.5, cloth);
      else {
        // This arm passes in front, so only a fold from the armpit down tells it from the body.
        const [a, b, c] = down(s) as [P, P, P];
        p.sleeve([a, b, c], downWide, jacket, 1, cloth);
        const w = downWide[1]! / 2;
        p.stroke([[a[0] + s * 1.6, b[1] - 1], [b[0] - s * w, b[1] + 1.4], [c[0] - s * downWide[2]! * 0.5, c[1]]], 0.7, INK);
        p.limb([[c[0], c[1] - 1], [s * 22, reach]], [5, 5], skin, 'fist');
        cuff(s, [a, b, c], downWide[2]!);
      }
      p.shape([[s * 4.6, 7.4], [s * 9, 9], [s * 10.6, 17], [s * 7, 21]], s < 0 ? jacket[0] : jacket[1]);
    }
    if (on('chain')) chainOn(p);
    else if (!only) p.stroke([[-5, 9.4], [-2, 14.6], [0, 15.6], [2, 14.6], [5, 9.4]], 0.7, '#ffe08a');

    // Clothes hang there by themselves.
    if (only === 'cloth') return;
    if (!loose) hairBehind(head, style, hair, hat);
    // The band goes over most hair, but a mohawk or a quiff stands up through it.
    const through = style === 'mohawk' || style === 'quiff' || style === 'spikes' || shorn(style);
    if (on('phones') && (hat || through)) band(head, tint, hat);
    ears(head, skin);
    drawFace(head, d, skin, hair, open, only);
    if (on('ring')) {
      head.dot(1.4, 4.8, 1.3, '#ffd63d');
      head.dot(1.4, 4.4, 0.6, skin[2]);
    }
    eyewear(head, d.wears, tint);
    hairInFront(head, style, hair, skin, hat);
    if (on('phones') && !hat && !through) band(head, tint);
    if (on('hat')) cowboyHat(head, tint);
    if (on('cap')) cap(head, tint);
    if (on('horns')) horns(head);
    if (on('crown')) crown(head);
    if (on('phones')) cups(head, tint);
    if (on('hoops')) hoops(new Pen(p.g, head.x, head.y + (on('phones') ? 2.4 : 0) * u, u * 1.05), '#ffd63d');
    if (on('cig')) cigarette(head);
  });
}

/** The DJ from behind, arms up over the crowd. (x, y) is between the shoulders. */
export function drawDJBack(g: G, x: number, y: number, u: number, sway: number, d: DJ = dj): void {
  const s = Math.round(sway * 5) / 5;
  figure(g, `djback ${lookKey(d)} ${s}`, x, y, u, [32, 48, 64, 118], (p) => {
    const { skin, hair, jacket, tint } = palette(d);
    const { cloth: print, hair: style, build } = d;
    const on = (w: Wear) => d.wears.includes(w);
    const out = build === 'big' ? 7 : 0;
    const lean = s * 3;
    armsUp(p, skin, jacket, lean, true, out);
    const hips: P[] = [[-12.6 - out, 26], [12.6 + out, 26], [14 + out, 70], [-14 - out, 70]];
    p.shape(hips, JEANS[1], true, false);
    p.within([[-13 - out, 24], [13 + out, 24], [15 + out, 72], [-15 - out, 72]], () => p.shape([[7 + out, 26], [12.4 + out, 26], [12.8 + out, 70], [8 + out, 70]], JEANS[2], false, false));
    for (const k of [-1, 1]) p.shape([[k * 9.6, 36], [k * 3, 36], [k * 3, 43], [k * 6.4, 46], [k * 9.6, 43]], k < 0 ? JEANS[0] : JEANS[1]);
    const shape: P[] = [[-14 - out, 32], [-14 - out, 14], [-15 - out, 7], [-12.4 - out, 2.4], [-6, -0.6], [0, -1.6], [6, -0.6], [12.4 + out, 2.4], [15 + out, 7], [14 + out, 14], [14 + out, 32], [0, 33]];
    p.shape(shape, jacket[1]);
    p.within(shape, () => {
      if (print !== 'zips') new Pen(p.g, p.x, p.y - 9 * u, u).within([[-30, 0], [30, 0], [30, 60], [-30, 60]], () => fabric(new Pen(p.g, p.x, p.y - 9 * u, u), print, jacket));
      p.shape([[8 + out, -2], [17 + out, 4], [17 + out, 34], [9.6 + out, 34], [11 + out, 12]], jacket[2], false);
      p.stroke([[-12.6 - out, 28], [-13 - out, 10], [-10.6 - out, 4]], 1.1, jacket[0]);
      // A sun going down across the back.
      p.dot(0, 20, 7.4, INK);
      p.dot(0, 20, 6.6, '#ff7a4a');
      p.dot(0, 20, 5, '#ffd63d');
      for (let k = 0; k < 3; k++) {
        const half = Math.sqrt(6.6 ** 2 - (0.6 + k * 2) ** 2);
        p.rect(-half, 20.6 + k * 2, half * 2, 0.7, INK);
      }
      p.rect(-14 - out, 29.6, 28 + out * 2, 3.4, print === 'plaid' || print === 'quilt' ? '#3a3364' : '#e8475a');
      p.rect(-14 - out, 30.8, 28 + out * 2, 0.9, '#fdf0dc');
    });
    const weave = new Pen(p.g, p.x, p.y - 9 * u, u);
    for (const k of [-1, 1]) p.sleeve(...sleeveUp(k, lean, true, out), jacket, 1, print === 'zips' || print === 'flames' ? undefined : () => fabric(weave, print, jacket));
    const at = new Pen(p.g, p.x + lean * u, p.y - 11 * u, u * 0.86);
    new Pen(p.g, p.x + lean * 0.6 * u, p.y - 9 * u, u * 0.82).shape([[-4.4, 6], [4.4, 6], [5, 12.4], [0, 14], [-5, 12.4]], skin[2]);
    p.shape([[-7, -1.4], [0, 1.6], [7, -1.4], [6, -4], [0, -2], [-6, -4]], jacket[0]);
    const topped = on('hat') || on('cap');
    if (on('phones') && topped) band(at, tint, true);
    if (style === 'afro') hairBehind(at, style, hair, topped);
    else backOfHead(at, { skin, hair, cut: (topped && UNDER_HAT[style]) || CUTS[style], tattoo: on('tattoo') });
    if (on('phones') && !topped) band(at, tint);
    if (on('hat')) cowboyHat(at, tint);
    if (on('cap')) domeBack(at, hair, tint);
    if (on('horns')) horns(at);
    if (on('crown')) crown(at);
    if (on('phones')) cups(at, tint);
  });
}
