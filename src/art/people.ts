import { cycle, mod } from '../core/math';
import { dj, lookKey, type Choice, type DJ } from '../core/dj';
import { box, C, paint, rect, sprite, type G } from '../ui/pixels';
import { blend, curve, pixels, pts, stroke, type P, type Path } from './raster';
import { heroHead } from './mini';
import { COLOURS, SHIRTS, SKINS, TINTS } from './wardrobe';

/** Everyone in the game. Heads are turned three quarters, outlined in ink, with their own hair and clothes. */

export const INK = '#17122b';

type Tone = [light: string, dark: string];
type Hair =
  | 'short' | 'quiff' | 'afro' | 'buns' | 'bun' | 'bob' | 'pony' | 'mohawk' | 'beanie' | 'cap' | 'curls' | 'spikes' | 'shaved' | 'long' | 'police';
type Fit = 'tee' | 'hoodie' | 'jacket' | 'stripes' | 'tank' | 'overalls' | 'uniform';
export type Mood = 'sad' | 'calm' | 'happy';
/** Arms by the side, fists pumping at the shoulders, or straight up. */
export type Arms = 0 | 1 | 2;

export interface Look {
  skin: Tone;
  /** For hats, the hat. The hair under it is `under`. */
  hair: Tone;
  shine: string;
  style: Hair;
  under?: Tone;
  band?: string;
  eyes?: 'glasses' | 'shades' | 'lashes';
  beard?: boolean;
  build?: 'curvy' | 'big';
  /** What a jacket is made of. */
  print?: Choice<'cloth'>;
  blush?: boolean;
  lips?: string;
  ring?: string;
  fit: Fit;
  top: Tone;
  /** What shows under an open jacket, or the second colour of stripes. */
  inner: string;
  legs: Tone;
  shoes: string;
}

export const FLESH = {
  pale: ['#ffdcc2', '#e0a184'] as Tone,
  peach: ['#f6c39c', '#cc8a68'] as Tone,
  tan: ['#dc9d6c', '#aa6a48'] as Tone,
  brown: ['#a5673f', '#74412f'] as Tone,
  deep: ['#70432f', '#4a2927'] as Tone,
};
/** A short list of dyes, so that any crowd looks like it was planned. */
const DYE = {
  ink: ['#34305c', '#231f45'] as Tone,
  indigo: ['#4238a8', '#2c2578'] as Tone,
  denim: ['#4a7ba6', '#325878'] as Tone,
  pink: ['#f58fbd', '#c65f95'] as Tone,
  red: ['#e8475a', '#a92c4c'] as Tone,
  mint: ['#8fe0cf', '#56aaa4'] as Tone,
  teal: ['#2f9c98', '#1f6a72'] as Tone,
  mustard: ['#f2b53c', '#bb7d2c'] as Tone,
  cream: ['#fdf0dc', '#cdbfc0'] as Tone,
  orange: ['#f07c3e', '#b24f38'] as Tone,
  lime: ['#d5ec9c', '#9ab86a'] as Tone,
  lilac: ['#b79af0', '#8468c0'] as Tone,
};
const LOCKS = {
  black: ['#2b2342', '#1b152c'] as Tone,
  brown: ['#6e4034', '#472630'] as Tone,
  ginger: ['#e4643c', '#a53c38'] as Tone,
  blond: ['#f8d37a', '#c9944e'] as Tone,
  pink: ['#f58fbd', '#c65f95'] as Tone,
  blue: ['#4a50c8', '#2f2f88'] as Tone,
  cyan: ['#66dbe0', '#349cb4'] as Tone,
  violet: ['#b064d0', '#763c9c'] as Tone,
};

const look = (o: Partial<Look> & Pick<Look, 'skin' | 'hair' | 'style' | 'fit' | 'top'>): Look => ({
  shine: '#ffffff', inner: DYE.cream[0], legs: DYE.ink, shoes: DYE.cream[0], ...o,
});

/** What a body needs to be drawn. */
type Body = Pick<Look, 'skin' | 'fit' | 'top' | 'inner' | 'legs' | 'shoes' | 'build' | 'print'>;
/** The DJ from the neck down. mini.ts draws the head. */
function dressed(d: DJ): Body {
  const two = ([, base, dark]: readonly string[]): Tone => [base!, dark!];
  return {
    skin: two(SKINS[d.skin]), fit: 'jacket', print: d.cloth, top: two(COLOURS[d.colour]), inner: SHIRTS[d.cloth].base,
    legs: d.colour === 'ink' ? DYE.denim : DYE.ink, shoes: TINTS[d.tint][1], build: d.build === 'slim' ? undefined : d.build,
  };
}
/** How much further out the arms of someone big are, on either side. */
const girth = (l: Body): number => (l.build === 'big' ? 5 : 0);

export const FRIENDS: Look[] = [
  look({ skin: FLESH.pale, hair: LOCKS.ginger, shine: '#ffab7a', style: 'bun', eyes: 'glasses', fit: 'jacket', top: DYE.teal, inner: DYE.pink[0], blush: true, legs: DYE.ink }),
  look({ skin: FLESH.deep, hair: LOCKS.black, shine: '#5a4a7c', style: 'buns', eyes: 'lashes', blush: true, lips: '#c2405c', ring: C.gold, fit: 'tank', top: DYE.red, legs: DYE.denim }),
  look({ skin: FLESH.peach, hair: DYE.red, shine: '#ff8a90', under: LOCKS.brown, style: 'cap', fit: 'hoodie', top: DYE.cream, legs: DYE.denim }),
  look({ skin: FLESH.pale, hair: LOCKS.blond, shine: '#fff1c0', style: 'bob', eyes: 'lashes', lips: '#e0506a', blush: true, fit: 'stripes', top: DYE.denim, inner: DYE.cream[0], legs: DYE.ink }),
  look({ skin: FLESH.brown, hair: LOCKS.black, shine: '#5a4a7c', style: 'short', beard: true, fit: 'hoodie', top: DYE.orange, legs: DYE.ink }),
  look({ skin: FLESH.tan, hair: LOCKS.cyan, shine: '#d0fbf6', style: 'spikes', fit: 'tee', top: DYE.pink, inner: DYE.indigo[0], ring: C.white, legs: DYE.ink }),
  look({ skin: FLESH.deep, hair: ['#5a3340', '#3c2030'], shine: '#8a5a5c', style: 'afro', eyes: 'shades', fit: 'jacket', top: DYE.indigo, inner: DYE.mustard[0], legs: DYE.denim }),
  look({ skin: FLESH.pale, hair: LOCKS.violet, shine: '#e4b0f4', style: 'long', eyes: 'lashes', blush: true, lips: '#b8385c', fit: 'overalls', top: DYE.mustard, legs: DYE.denim }),
  look({ skin: FLESH.brown, hair: DYE.mint, shine: '#dffbf0', under: LOCKS.black, style: 'beanie', eyes: 'shades', fit: 'tee', top: DYE.lime, inner: DYE.teal[0], legs: DYE.indigo }),
  look({ skin: FLESH.tan, hair: LOCKS.black, shine: '#5a4a7c', style: 'pony', band: '#f58fbd', eyes: 'lashes', blush: true, lips: '#c2405c', fit: 'jacket', top: DYE.pink, inner: DYE.lime[0], legs: DYE.ink }),
  look({ skin: FLESH.pale, hair: LOCKS.pink, shine: '#ffd6e8', style: 'mohawk', eyes: 'shades', ring: C.gold, fit: 'jacket', top: DYE.ink, inner: DYE.red[0], legs: DYE.ink, shoes: '#e8475a' }),
  look({ skin: FLESH.peach, hair: LOCKS.blue, shine: '#8a92ff', style: 'curls', fit: 'hoodie', top: DYE.lilac, legs: DYE.denim }),
  look({ skin: FLESH.pale, hair: LOCKS.brown, shine: '#a8705a', style: 'quiff', eyes: 'glasses', beard: true, fit: 'stripes', top: DYE.cream, inner: DYE.indigo[0], legs: DYE.denim }),
  look({ skin: FLESH.brown, hair: LOCKS.pink, shine: '#ffd6e8', style: 'bob', eyes: 'shades', lips: '#8c2f4a', fit: 'tank', top: DYE.ink, ring: C.gold, legs: DYE.mint }),
  look({ skin: FLESH.deep, hair: LOCKS.black, shine: '#5a4a7c', style: 'shaved', eyes: 'shades', fit: 'jacket', top: DYE.red, inner: DYE.cream[0], legs: DYE.ink }),
  look({ skin: FLESH.tan, hair: LOCKS.brown, shine: '#a8705a', style: 'long', eyes: 'lashes', blush: true, lips: '#c2405c', fit: 'tee', top: DYE.mint, inner: DYE.pink[0], legs: DYE.indigo }),
];

// ---- Heads. Fourteen pixels wide, looking right, with the ear on the left ----

const HEAD = pixels`
  ...SSSSSSSS...
  ..SSSSSSSSSS..
  .SSSSSSSSSSSS.
  .SSSSSSSSSSSS.
  .SSSSSSSSSSSS.
  .SSSSSSSSSSSS.
  SSSSSSSSSSSSS.
  SdSSSSSSSSSSS.
  SdSSSSSSSSSSS.
  .dSSSSSSSSSSS.
  .dSSSSSSSSSSS.
  .dSSSSSSSSSSS.
  ..dSSSSSSSSS..
  ...ddSSSSSS...
`;

/** Twenty wide unless `x` says it starts further out. Column 3 is over the ear and the face runs from 4 to 15. `y` is the first row, down from the top of the skull. */
export const HAIR: Record<Hair, { x?: number; y: number; rows: readonly string[] }> = {
  short: { y: -2, rows: pixels`
    .......HHHHHHH......
    .....HHLLHHHHHHH....
    ....HHLHHHHHHHHHH...
    ....HHHHHHHHHHHHH...
    ....HHHHhhhhhhhhh...
    ....HHhh............
    ....HHh.............
    ....hh..............
  ` },
  quiff: { y: -5, rows: pixels`
    .........HHHHHHH....
    .......HHHLLLHHHH...
    ......HHLLHHHHHHHH..
    .....HHHHHHHHHHHHH..
    ....HHHHHHHHHHHHHh..
    ....HHHHHHHHHHHhh...
    ....HHHHhhhhhh......
    ....HHhh............
    ....HHh.............
    ....HHh.............
    ....hh..............
  ` },
  afro: { y: -6, rows: pixels`
    ......HHHHHHHH......
    ....HHHHHHHHHHHH....
    ...HHHLLHHHHHHHHH...
    ..HHLLHHHHHHHHHHHH..
    ..HHLHHHHHHHHHHHHH..
    .HHHHHHHHHHHHHHHHHH.
    .HHLHHHHHHHHHHHHHHH.
    .HHHHHHHHHHHHHHHHHh.
    .HHHHHHhhhhhhhhHHHh.
    .HHHHhh........hHHh.
    .HHHhh..........hhh.
    .HHHhh..........hh..
    ..HHh...........h...
    ..Hhh...............
    ...hh...............
  ` },
  buns: { y: -7, rows: pixels`
    ..HHHH........HHHH..
    .HHLLHH......HHLLHH.
    .HHLHHh......HHLHHh.
    .HHHHhh......HHHHhh.
    ..HHhhHHHHHHHHHHhh..
    ....HHHHLLLHHHHHH...
    ....HHHLHHHHHHHHH...
    ....HHHHHHHHHHHHH...
    ....HHHHHhhhhhHHH...
    ....HHHh.......hH...
    ....HHh.........h...
    ....Hh..............
    ....h...............
  ` },
  bun: { y: -8, rows: pixels`
    ......HHHH..........
    .....HHLLHH.........
    .....HLHHHh.........
    .....HHHHhh.........
    ......hhhhHHHH......
    .....HHHHHLLHHHH....
    ....HHHHLLHHHHHHH...
    ....HHHHHHHHHHHHH...
    ....HHHHHHHHHhhhh...
    ....HHHHhhhhh.......
    ....HHhh............
    ....HHh.............
    ....hh..............
    ....h...............
  ` },
  bob: { y: -4, rows: pixels`
    .......HHHHHHH......
    .....HHHHLLHHHHH....
    ....HHHLLHHHHHHHH...
    ...HHHLHHHHHHHHHHH..
    ...HHLHHHHHHHHHHHHh.
    ..HHHHHHHHHhhHHHHHh.
    ..HHHHHHhh....hHHHh.
    ..HHHHHh.......hHHh.
    ..HHLHh.........HHh.
    ..HHLHh.........HHh.
    ..HHLHh.........HHh.
    .HHHLHh.........HHhh
    .HHHHHh.........HHHh
    .HHHHHhh.......hHHHh
    .HHHHhhh.......hHHhh
    ..HHhhh.........hhh.
    ...hh...............
  ` },
  pony: { y: -3, rows: pixels`
    ......HHHHHHHHH.....
    ....HHHHLLLHHHHH....
    ....HHHLHHHHHHHHH...
    ...HHHHHHHHHHHHHH...
    ..BBHHHHHHhhhhHHH...
    HHBBHHHhh......hh...
    HHHhHHh.............
    HLHHhh..............
    HLHHh...............
    HLHHh...............
    HHHHh...............
    HHHHh...............
    .HHHh...............
    .HHh................
    ..h.................
  ` },
  mohawk: { y: -7, rows: pixels`
    .........HHHH.......
    .......HHLLHHH......
    .......HLLHHHHH.....
    .......HLHHHHHHH....
    .......HHHHHHHHH....
    .......HHHHHHHHh....
    .......HHHHHHHh.....
    ....h.hHHHHHhh......
    ....hh.hhhhh........
    ....h.h.............
    ....hh..............
    ....h...............
  ` },
  beanie: { y: -5, rows: pixels`
    .......HHHHHHH......
    .....HHLLHHHHHHH....
    ....HHLHHHHHHHHHH...
    ....HHLHHHHHHHHHH...
    ....HHHHHHHHHHHHH...
    ...KKKKKKKKKKKKKKK..
    ...HhHHhHHhHHhHHhH..
    ...HhHHhHHhHHhHHhH..
    ...hhhhhhhhhhhhhhh..
    ....UUu.............
    ....UUu.............
    ....uu..............
  ` },
  cap: { y: -5, rows: pixels`
    .......HHHHHHH......
    .....HHLLHHHHHHH....
    ....HHLHHHHHHHHHH...
    ....HLHHHHHHHHHHH...
    ....HHHHHHHHHHHHH...
    ....HHHHHHHHHHHHHHH.
    ....hhhhhhhKKKKKKKKK
    ....UUUUu...........
    ....UUu.............
    ....UUu.............
    ....uu..............
  ` },
  curls: { y: -6, rows: pixels`
    .....HH..HHH.HH.....
    ...HHHHHHHLHHHHHH...
    ..HHLHHHHHHHHLHHHH..
    ..HHHHHLHHHHHHHHHHh.
    .HHHHHHHHHHLHHHHHHh.
    .HHLHHHHLHHHHHHLHHh.
    ..HHHHHHHHHHHHHHHh..
    .HHHHHhHHhhHHhHHHhh.
    ..HHhh.hh..hh.hHhh..
    ..HHHh..........hh..
    ...HHh..............
    ...Hh...............
    ....h...............
  ` },
  spikes: { y: -7, rows: pixels`
    ........H....H......
    ....H..HHH..HHH..H..
    ....HH.HLHH.HLHHHH..
    ...HHHHHLHHHHLHHHh..
    ..HHLHHHLHHHHHHHHh..
    ...HHLHHHHHHHHHHHHh.
    ....HHHHHHHHHHHHHh..
    ...HHHHHHhHHhHHhHH..
    ....HHHhh.hh.hh.h...
    ....HHh.............
    ....HHh.............
    ....hh..............
  ` },
  shaved: { y: 0, rows: pixels`
    .......h.h.h.h......
    .....h.h.h.h.h.h....
    ....h.h.h.h.h.h.h...
    .....h.h.h.h.h.h....
    ....h.h.............
    .....h..............
    ....h...............
  ` },
  long: { y: -3, rows: pixels`
    ......HHHHHHHHH.....
    ....HHHHLLLHHHHHH...
    ...HHHLLHHHHHHHHHH..
    ...HHLHHHHHHHHHHHH..
    ...HHHHHHHHhhhHHHHh.
    ..HHHHHHHh....hhHHh.
    ..HHHHHhh.......HHh.
    ..HHLHHh........HHh.
    ..HHLHh.........HHh.
    ..HHLHh.........HHh.
    ..HHLHh.........HHh.
    ..HHLHh.........HHh.
    ..HHLHHh........HHh.
    ..HHLHHh.......hHHh.
    ..HHHHHhh......HHHh.
    ..HHLHHHh......HHHh.
    ..HHLHHHh......HHHh.
    ..HHHHHHh......HHhh.
    ..HHHHHhh......HHh..
    ...HHHhh........h...
  ` },
  police: { y: -5, rows: pixels`
    ......HHHHHHHHH.....
    ...HHHLLHHHHHHHHHH..
    ...HHLHHHHHGGHHHHH..
    ...HHHHHHHHGGHHHHH..
    ....hhhhhhhhhhhhh...
    ....KKKKKKKKKKKKK...
    ....hKKKKKKKKKKKKKK.
    ....UUu.............
    ....UUu.............
    ....uu..............
  ` },
};

const FACE: Record<Mood, readonly string[]> = {
  // Rows from the brow to the chin. B brow, K ink, d the shadow of the nose, W teeth, R mouth.
  calm: pixels`
    ....BBB.BBB...
    ..............
    .....K...K....
    .....K...K....
    .......d......
    .......dd.....
    ..............
    ......KKKK....
    ..............
  `,
  happy: pixels`
    ....BBB.BBB...
    ..............
    .....K...K....
    ....K.K.K.K...
    .......d......
    .......dd.....
    .....KKKKKK...
    .....KWWWWK...
    ......KRRK....
  `,
  sad: pixels`
    .....BB.BB....
    ....B.....B...
    .....K...K....
    .....K...K....
    .......d......
    .......dd.....
    ..............
    ......KKK.....
    .....K...K....
  `,
};

function front(g: G, l: Look, x: number, y: number, mood: Mood): void {
  const [S, d] = l.skin;
  const [H, h] = l.hair;
  const [U, u] = l.under ?? l.hair;
  const key = { S, d, H, h, U, u, L: l.shine, K: INK, W: '#ffffff', R: '#d8405c', B: u, G: C.gold };
  const hair = HAIR[l.style];
  rect(g, x + 4, y + 12, 6, 6, d);
  paint(g, HEAD, x, y, key);
  // The far side of the face catches less light.
  rect(g, x + 12, y + 4, 1, 7, d);
  if (l.blush) {
    rect(g, x + 3, y + 9, 2, 1, '#f0708c');
    rect(g, x + 11, y + 9, 1, 1, '#f0708c');
  }
  if (l.beard) {
    paint(g, pixels`
      .UU...........
      .UU...........
      .UUU...UUUUU..
      .UUUUUUU...UU.
      .uUUUUUUUUUUU.
      ..uUUUUUUUUU..
      ...uuuuuuuu...
    `, x, y + 8, key);
  }
  if (l.eyes === 'shades') {
    rect(g, x + 1, y + 5, 12, 1, INK);
    rect(g, x + 4, y + 5, 4, 3, INK);
    rect(g, x + 9, y + 5, 4, 3, INK);
    rect(g, x + 5, y + 6, 1, 1, '#ffffff');
    rect(g, x + 10, y + 6, 1, 1, '#ffffff');
    paint(g, FACE[mood].slice(4), x, y + 8, key);
  } else {
    paint(g, FACE[mood], x, y + 4, key);
    if (l.eyes === 'glasses') {
      rect(g, x + 1, y + 6, 3, 1, INK);
      for (const gx of [3, 8]) {
        box(g, x + gx, y + 5, 5, 4, INK);
        rect(g, x + gx + 1, y + 6, 3, 2, '#ffffff');
        rect(g, x + gx + 2, y + 6, 1, mood === 'happy' ? 1 : 2, INK);
      }
    }
    if (l.eyes === 'lashes' && mood !== 'happy') {
      rect(g, x + 4, y + 6, 2, 1, INK);
      rect(g, x + 9, y + 6, 2, 1, INK);
    }
  }
  if (l.lips && mood !== 'happy') rect(g, x + 6, y + 11, 4, 1, l.lips);
  paint(g, hair.rows, x + (hair.x ?? -3), y + hair.y, { ...key, B: l.band ?? h });
  if (l.ring) rect(g, x, y + 9, 1, 2, l.ring);
}

/** A finished head with its ink line, ready to put on a body with its top left corner at (x, y). */
export function put(g: G, x: number, y: number, draw: (g: G) => void): void {
  g.drawImage(sprite(34, 44, draw, INK), x - 10, y - 12);
}

/** The same head from behind: the outline of the hair, filled in, with a few strands. */
function behind(g: G, l: Look, x: number, y: number): void {
  const [S, d] = l.skin;
  const [H, h] = l.hair;
  const hat = l.style === 'cap' || l.style === 'beanie' || l.style === 'police';
  const [U, u] = l.under ?? l.hair;
  const { x: out = -3, y: top, rows } = HAIR[l.style];
  rect(g, x + 4, y + 11, 6, 7, d);
  if (l.style === 'shaved' || l.style === 'mohawk') paint(g, HEAD, x, y, { S, d });
  else {
    paint(g, HEAD.slice(0, 12), x, y, { S: U, d: u });
    rect(g, x + 2, y + 12, 10, 1, u);
  }
  rect(g, x, y + 6, 1, 3, S);
  rect(g, x + 13, y + 6, 1, 3, d);
  rows.forEach((row, j) => {
    const from = row.search(/[HhLKB]/);
    if (from < 0) return;
    const to = row.length - 1 - [...row].reverse().join('').search(/[HhLKB]/);
    const full = /H.*H/.test(row) && !(l.style === 'mohawk' || l.style === 'shaved' || (l.style === 'pony' && j > 4));
    for (let i = from; i <= to; i++) {
      const c = row[i]!;
      const color = c === '.' ? (full && j + top > -1 ? (hat ? U : (i * 3 + (j >> 2)) % 5 === 0 ? h : H) : null) : c === 'K' ? h : c === 'B' ? (l.band ?? h) : c === 'L' ? l.shine : c === 'h' ? h : 'Uu'.includes(c) ? U : H;
      if (color) rect(g, x + out + i, y + top + j, 1, 1, color);
    }
  });
  if (l.style === 'afro' || l.style === 'curls') for (let i = 0; i < 9; i++) rect(g, x + ((i * 5) % 13), y + ((i * 7) % 11), 1, 1, h);
}

// ---- Bodies ----

/** A limb in one piece with its own ink line, so it reads against whatever is behind it. */
function tube(g: G, points: Path, wide: number, [light, dark]: Tone): void {
  const line = curve(points, false, 5);
  stroke(g, line, wide + 2, INK);
  stroke(g, line, wide, light);
  stroke(g, line.map(([x, y]) => [x + Math.ceil(wide / 2) - 1, y] as P), 1, dark);
}

const sleeved = (l: Body): boolean => l.fit === 'hoodie' || l.fit === 'jacket' || l.fit === 'uniform';

/** An arm from the shoulder to the hand, with whatever sleeve goes with the clothes. */
function reach(g: G, l: Body, points: readonly [P, P, P]): void {
  const [a, b, c] = points;
  if (sleeved(l)) {
    tube(g, [a, b, [c[0] + (b[0] - c[0]) * 0.2, c[1] + (b[1] - c[1]) * 0.2]], 4, l.top);
    box(g, c[0] - 3, c[1] - 2, 6, 5, l.skin[0], INK);
    return;
  }
  tube(g, points, 3, l.skin);
  if (l.fit !== 'tank') tube(g, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], 5, l.fit === 'overalls' ? DYE.cream : l.top);
}

/** Takes the ink out of a patch, so that a sleeve and the body it hangs from read as one garment. */
function join(g: G, x: number, y: number, w: number, h: number, color: string): void {
  const n = parseInt(INK.slice(1), 16);
  const { data } = g.getImageData(x, y, w, h);
  for (let i = 0; i < w * h; i++) {
    if (((data[i * 4]! << 16) | (data[i * 4 + 1]! << 8) | data[i * 4 + 2]!) === n && data[i * 4 + 3]) rect(g, x + (i % w), y + Math.floor(i / w), 1, 1, color);
  }
}

/** What a jacket is made of, on either side of the shirt. */
function fabric(g: G, l: Body, x: number, y: number, w: number, h: number): void {
  const [light, dark] = l.top;
  // Flames burn where a booth doesn't hide them.
  const low = Math.min(h, 17);
  for (let j = 1; j < h; j++) for (let i = 0; i < w; i++) {
    if (Math.abs(i - w / 2) < 4) continue;
    const c =
      l.print === 'leopard' ? ((i * 5 + j * 3) % 7 === 0 ? '#5c2b3c' : null)
      : l.print === 'plaid' ? (i % 4 === 1 && j % 4 === 1 ? '#fdf0dc' : i % 4 === 1 || j % 4 === 1 ? '#5c1f3c' : null)
      : l.print === 'quilt' ? (j % 5 === 4 ? dark : j % 5 === 0 && i < w / 2 ? blend(light, '#ffffff', 0.4) : null)
      : l.print === 'studs' ? (j < 6 && j % 2 && i % 2 ? '#e4def4' : null)
      : l.print === 'zips' ? (i === (j >> 1) + 1 && j < 8 ? '#e4def4' : null)
      : l.print === 'track' ? (i === 1 || i === 3 || i === w - 2 || i === w - 4 ? '#ffffff' : null)
      : l.print === 'flames' ? (j > low - 4 - ((i * 7) % 5) ? (j > low - 2 - ((i * 7) % 5) ? C.gold : '#f07c3e') : null)
      : null;
    if (c) rect(g, x + i, y + j, 1, 1, c);
  }
}

/** The clothes on a torso, `w` wide around `cx`, from the shoulders at `y` down. */
function wear(g: G, l: Body, cx: number, y: number, w: number, h: number, back: boolean): void {
  const [light, dark] = l.fit === 'overalls' ? DYE.cream : l.top;
  const x = cx - Math.floor(w / 2);
  box(g, x - 1, y - 1, w + 2, h + 2, light, INK);
  rect(g, x + w - 3, y + 1, 3, h - 1, dark);
  if (l.fit === 'tank') {
    rect(g, x, y, 3, 3, l.skin[0]);
    rect(g, x + w - 3, y, 3, 3, l.skin[1]);
    rect(g, cx - 2, y, 4, 2, l.skin[back ? 0 : 1]);
    rect(g, x, y + h - 4, w, 1, dark);
  }
  if (l.fit === 'stripes') {
    for (let r = 3; r < h; r += 4) {
      rect(g, x, y + r, w, 2, l.inner);
      rect(g, x + w - 3, y + r, 3, 2, l.top === DYE.mustard ? '#a92c4c' : dark);
    }
  }
  if (l.fit === 'overalls') {
    rect(g, x + 2, y + 5, w - 4, h - 5, l.legs[0]);
    rect(g, x + w - 5, y + 5, 3, h - 5, l.legs[1]);
    for (const sx of [x + 2, x + w - 4]) rect(g, sx, y, 2, 6, l.legs[0]);
    if (!back) rect(g, cx - 2, y + 8, 4, 3, l.legs[1]);
    rect(g, x + 2, y + 5, 2, 1, C.gold);
    rect(g, x + w - 4, y + 5, 2, 1, C.gold);
  }
  if (l.fit === 'hoodie') {
    box(g, cx - 6, y - 2, 12, 4, dark, INK);
    if (back) rect(g, cx - 4, y + 1, 8, 4, dark);
    else {
      rect(g, cx - 3, y - 1, 6, 2, l.skin[1]);
      rect(g, cx - 2, y + 2, 1, 4, '#ffffff');
      rect(g, cx + 1, y + 2, 1, 3, '#ffffff');
      rect(g, cx - 4, y + h - 5, 8, 1, INK);
    }
  }
  if (l.fit === 'jacket') {
    if (back) {
      rect(g, cx - 4, y - 1, 8, 2, dark);
      rect(g, cx - 3, y + 5, 6, 4, l.inner);
      rect(g, cx - 2, y + 6, 4, 2, dark);
    } else {
      rect(g, cx - 2, y, 5, h, l.inner);
      rect(g, cx - 3, y, 1, h, INK);
      rect(g, cx + 3, y, 1, h, INK);
      rect(g, cx - 1, y, 3, 1, l.skin[1]);
      rect(g, cx - 5, y + 1, 2, 4, dark);
      rect(g, cx + 4, y + 1, 1, 4, light);
      rect(g, x + 1, y + h - 5, 2, 1, INK);
    }
    fabric(g, l, x, y, w, h);
    if (l.build === 'curvy' && !back) {
      // The top fills the jacket, with a shadow under the bust.
      box(g, cx - 6, y + 4, 13, 7, l.inner, INK);
      rect(g, cx - 5, y + 9, 11, 1, blend(l.inner, INK, 0.45));
      rect(g, cx, y + 7, 1, 3, blend(l.inner, INK, 0.45));
      rect(g, cx - 4, y + 5, 3, 1, blend(l.inner, '#ffffff', 0.4));
      rect(g, cx - 2, y + 2, 5, 3, l.inner);
      rect(g, cx - 2, y + 10, 5, 1, l.inner);
    }
    if (l.build === 'big' && !back) {
      // The shirt stretches over the belly.
      box(g, cx - 5, y + 5, 11, h - 5, l.inner, INK);
      rect(g, cx + 3, y + 6, 2, h - 7, blend(l.inner, INK, 0.2));
      rect(g, cx, y + Math.min(h - 3, 11), 1, 1, blend(l.inner, INK, 0.4));
    }
  }
  if (l.fit === 'tee') {
    if (!back) rect(g, cx - 2, y, 5, 1, l.skin[1]);
    // A print on the chest: a record.
    box(g, cx - 3, y + 4, 6, 6, l.inner);
    rect(g, cx - 1, y + 6, 2, 2, light);
  }
  if (l.fit === 'uniform') {
    rect(g, cx, y, 1, h, dark);
    rect(g, x, y + h - 3, w, 2, INK);
    if (!back) {
      rect(g, cx + 3, y + 3, 2, 3, C.gold);
      rect(g, cx - 1, y + h - 3, 3, 2, C.gold);
      rect(g, cx - 1, y, 2, 6, INK);
      rect(g, x + 1, y + 1, 2, 4, INK);
      rect(g, x + 1, y - 1, 1, 2, INK);
    }
  }
}

const cache = new Map<string, HTMLCanvasElement>();
export const once = (key: string, make: () => HTMLCanvasElement): HTMLCanvasElement => {
  let s = cache.get(key);
  if (!s) {
    // Pictures made for one window size pile up while it is being dragged.
    if (cache.size > 900) cache.clear();
    cache.set(key, (s = make()));
  }
  return s;
};

/** Everyone is drawn looking right. This turns the picture round. */
export function flip(img: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d')!;
  g.translate(img.width, 0);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0);
  return c;
}

export const PERSON = { w: 40, h: 56, headTop: 18 };

/** Shoulder, elbow and hand for each way of holding an arm, out from the middle and down from the shoulders. */
const POSES: Record<Arms, [P, P, P]> = {
  0: [[8, 3], [10, 9], [10, 16]],
  1: [[8, 3], [13, 8], [12, 0]],
  2: [[8, 3], [12, -8], [11, -22]],
};

/** A friend. (x, y) is the middle of the top of the head. */
export function drawFriend(g: G, x: number, y: number, n: number, arms: Arms, mood: Mood | 'back', left = n % 3 === 1): void {
  const i = n % FRIENDS.length;
  const l = FRIENDS[i]!;
  const make = () =>
    sprite(PERSON.w, PERSON.h, (s) => {
      const cx = PERSON.w / 2;
      const top = PERSON.headTop;
      const back = mood === 'back';
      const arm = (side: -1 | 1) => reach(s, l, POSES[arms].map(([ax, ay]): P => [cx + ax * side, top + 16 + ay]) as unknown as [P, P, P]);
      if (arms) arm(1);
      wear(s, l, cx, top + 16, 16, 24, back);
      if (!arms) arm(1);
      if (!back || arms !== 2) arm(-1);
      put(s, cx - 7, top, (t) => (back ? behind(t, l, 10, 12) : front(t, l, 10, 12, mood)));
      if (back && arms === 2) arm(-1);
    }, null);
  const key = `${i}/${arms}/${mood}`;
  const img = left ? once(`${key}/left`, () => flip(once(key, make))) : once(key, make);
  g.drawImage(img, Math.round(x) - PERSON.w / 2, Math.round(y) - PERSON.headTop);
}

/** A gold chain on the chest, with a record on it. `y` is the top of the shoulders. */
function chain(g: G, cx: number, y: number): void {
  for (const [dx, dy] of pts`4,0 4,1 3,2 3,3 2,4`) for (const s of [-1, 1]) {
    rect(g, cx + (s < 0 ? -dx - 1 : dx), y + dy, 1, 1, (dx + dy) % 2 ? '#fff0a8' : C.gold);
  }
  box(g, cx - 3, y + 4, 6, 6, INK);
  box(g, cx - 2, y + 5, 4, 4, C.gold);
  rect(g, cx - 1, y + 6, 2, 2, '#b8702f');
}

export type HeroPose = 'play' | 'left' | 'right' | 'win';

/** What the hero does on beat `beat` when nothing else decides it: a bar on the wheels, a bar on the mixer. */
export const playing = (beat: number): HeroPose => cycle(['play', 'right', 'play', 'left'] as const, Math.floor(beat / 4));

const STAGE = { w: 72, h: 72, cx: 36, headTop: 20 };
/** How far the bigger head sticks out above the place it is asked for. */
const LIFT = 7;

/**
 * The hero, reaching for both decks. (x, y) is the middle of the top of the head. `sway`, from -1 to
 * 1, leans the whole hero to a side, raised arms the most.
 */
export function drawHero(g: G, x: number, y: number, pose: HeroPose, mood: Mood, sway = 0): void {
  const lean = Math.round(sway * 4);
  const win = pose === 'win';
  const img = once(`hero/${lookKey(dj)}/${win}/${pose === 'left'}/${mood}/${lean}`, () => {
    const { w, h, cx, headTop: top } = STAGE;
    const HERO = dressed(dj);
    const out = girth(HERO);
    const face = sprite(w, h, (s) => heroHead(s, dj, cx - 7, top, mood), null);
    return sprite(w, h, (s) => {
      const y0 = top + 16;
      if (win) for (const side of [1, -1]) reach(s, HERO, [[cx + side * (9 + out), y0 + 3], [cx + side * (15 + out) + lean, y0 - 6], [cx + side * (13 + out) + lean * 2, y0 - 19]]);
      wear(s, HERO, cx, y0, 18 + out * 2, 34, false);
      for (const side of [-1, 1]) {
        const color = HERO.top[side < 0 ? 0 : 1];
        if (!win) box(s, cx + side * (10 + out) - 3, y0, 7, 8, color, INK);
        // The top line of the shoulders and the fold under the arm stay.
        join(s, cx + side * (9 + out) - 3, y0 + (win ? 0 : 1), 7, win ? 5 : 6, color);
      }
      if (dj.wears.includes('chain')) chain(s, cx, y0 + 1);
      s.drawImage(pose === 'left' ? flip(face) : face, Math.round(lean / 2), 0);
    }, null);
  });
  g.drawImage(img, Math.round(x) - STAGE.cx, Math.round(y) - STAGE.headTop - LIFT);
}

/**
 * The hero's arms, reaching over the gear to a jog wheel on each side. Draw them after the booth, at
 * the same place as the hero. A hand that is working moves in on the mixer.
 */
export function drawHeroArms(g: G, x: number, y: number, pose: HeroPose): void {
  if (pose === 'win') return;
  const img = once(`arms/${dj.skin}/${dj.colour}/${dj.build}/${pose}`, () =>
    sprite(72, 40, (s) => {
      const HERO = dressed(dj);
      const out = girth(HERO);
      const cx = 36;
      for (const side of [-1, 1] as const) {
        const near = (pose === 'left' && side < 0) || (pose === 'right' && side > 0);
        const hand: P = near ? [cx + side * 8, 21] : [cx + side * 28, 19];
        const elbow: P = near ? [cx + side * (17 + out), 17] : [cx + side * (19 + out / 2), 14];
        const tone: Tone = side < 0 ? HERO.skin : [HERO.skin[1], blend(HERO.skin[1], INK, 0.35)];
        const top: Tone = side < 0 ? HERO.top : [HERO.top[1], blend(HERO.top[1], INK, 0.35)];
        const long = sleeved(HERO);
        tube(s, [[cx + side * (11 + out), 11], elbow, hand], long ? 4 : 3, long ? top : tone);
        box(s, hand[0] - 3, hand[1] - 2, 6, 5, tone[0], INK);
        join(s, cx + side * (10 + out) - 3, 9, 6, 5, top[0]);
        if (!long) tube(s, [[cx + side * 10, 10], [cx + side * 14, 12]], 5, top);
      }
    }, null),
  );
  g.drawImage(img, Math.round(x) - 36, Math.round(y));
}

// ---- On the street ----

/** From the top of the head to the soles, for the people on the street. */
export const STANDING = 46;
const BODY = { w: 56, h: 72, cx: 28, headTop: 20 };
const COP = look({ skin: FLESH.peach, hair: ['#33478f', '#212e66'], shine: '#6a80d0', under: LOCKS.brown, style: 'police', eyes: 'shades', fit: 'uniform', top: ['#33478f', '#212e66'], legs: ['#283672', '#1a234e'], shoes: '#2a2444' });
/** Nobody on the street wears blue except the cops. */
const PASSERS = FRIENDS.filter((_, i) => ![3, 6, 11].includes(i));

export function flyer(g: G, x: number, y: number): void {
  box(g, x - 1, y - 1, 9, 11, '#fff8e8', INK);
  rect(g, x + 1, y + 1, 5, 4, '#f0609a');
  rect(g, x + 2, y + 2, 3, 2, C.gold);
  rect(g, x + 1, y + 6, 5, 1, '#34305c');
  rect(g, x + 1, y + 8, 3, 1, '#9a90b8');
}

/** Two legs from the hips at (cx, y), mid-stride or passing each other, in four steps like an old sprite sheet. */
function legs(g: G, l: Body, cx: number, y: number, step: number): void {
  const wide: [P, P][] = [[[-2, 6], [-6, 11]], [[3, 6], [5, 12]]];
  const pass: [P, P][] = [[[3, 6], [-1, 9]], [[0, 6], [1, 12]]];
  const pairs = step % 2 ? pass : wide;
  // The two legs swap on the second half of the walk.
  const tones: Tone[] = step < 2 ? [[l.legs[1], l.legs[1]], l.legs] : [l.legs, [l.legs[1], l.legs[1]]];
  const order = step < 2 ? [0, 1] : [1, 0];
  for (const i of order) {
    const [knee, foot] = pairs[i]!;
    const hip = i ? 1 : -1;
    tube(g, [[cx + hip, y], [cx + knee[0], y + knee[1]], [cx + foot[0], y + foot[1]]], 5, tones[i]!);
    box(g, cx + foot[0] - 4, y + foot[1] + 1, 10, 4, l.shoes, INK);
  }
}

/** Standing still, feet apart. */
function stand(g: G, l: Body, cx: number, y: number): void {
  const [out, thick] = l.build === 'big' ? [6, 8] : [4, 5];
  for (const side of [-1, 1]) {
    tube(g, [[cx + side * out, y], [cx + side * out, y + 12]], thick, side < 0 ? l.legs : [l.legs[1], l.legs[1]]);
    box(g, cx + side * out - 4 + (side > 0 ? 1 : 0), y + 13, 10, 4, l.shoes, INK);
  }
}

/**
 * Someone walking down the street. (x, y) is where their feet touch the ground, and `step` counts
 * footsteps. Happy people carry a flyer.
 */
export function drawWalker(g: G, x: number, y: number, o: { who: number | 'cop'; dir: 1 | -1; step: number; happy?: boolean; stop?: boolean }): void {
  const cop = o.who === 'cop';
  const i = cop ? 0 : (o.who as number) % PASSERS.length;
  const l = cop ? COP : PASSERS[i]!;
  const step = o.stop ? 1 : mod(Math.floor(o.step), 4);
  const { w, h, cx, headTop } = BODY;
  const key = `walk/${cop ? 'cop' : i}/${step}/${!!o.happy}/${!!o.stop}`;
  const make = () =>
    sprite(w, h, (s) => {
      const top = headTop - (step % 2 ? 1 : 0);
      const y0 = top + 15;
      const swing = [5, 0, -5, 0][step]!;
      const hips = headTop + 29;
      if (!(cop && o.stop)) reach(s, { ...l, skin: [l.skin[1], l.skin[1]], top: [l.top[1], l.top[1]] }, [[cx + 3, y0 + 3], [cx + 3 + swing * 0.8, y0 + 9], [cx + 4 + swing * 1.7, y0 + 14]]);
      if (cop && o.stop) stand(s, l, cx, hips);
      else legs(s, l, cx, hips, step);
      wear(s, l, cx, y0, 14, 15, false);
      put(s, cx - 6, top, (t) => front(t, l, 10, 12, o.happy ? 'happy' : 'calm'));
      if (cop && o.stop) {
        // Hand up: stop right there.
        reach(s, l, [[cx + 6, y0 + 3], [cx + 12, y0 + 5], [cx + 13, y0 - 5]]);
        box(s, cx + 10, y0 - 11, 7, 8, l.skin[0], INK);
        reach(s, l, [[cx - 7, y0 + 3], [cx - 10, y0 + 8], [cx - 6, y0 + 12]]);
      } else if (o.happy && !cop) {
        flyer(s, cx + 11, y0 + 3);
        reach(s, l, [[cx - 4, y0 + 3], [cx + 2, y0 + 10], [cx + 10, y0 + 9]]);
      } else reach(s, l, [[cx - 4, y0 + 3], [cx - 5 - swing * 0.6, y0 + 9], [cx - 3 - swing * 1.5, y0 + 15]]);
    }, null);
  const img = o.dir < 0 ? once(`${key}/left`, () => flip(once(key, make))) : once(key, make);
  g.drawImage(img, Math.round(x) - cx, Math.round(y) - headTop - STANDING);
}

export type StreetPose = 'left' | 'right' | 'caught' | 'win';

/** The hero on the street with a bag of flyers, turned to the left or right to hand one out. (x, y) is where the feet touch the ground. */
export function drawPromoter(g: G, x: number, y: number, pose: StreetPose, bob: boolean, mood: Mood): void {
  const { w, h, cx, headTop } = BODY;
  const HERO = dressed(dj);
  const out = HERO.build === 'big' ? 4 : 0;
  const key = `promoter/${lookKey(dj)}/${pose === 'left' ? 'right' : pose}/${bob}/${mood}`;
  const make = () =>
    sprite(w, h, (s) => {
      const top = headTop + (bob ? 1 : 0);
      const y0 = top + 15;
      stand(s, HERO, cx, headTop + 29);
      const up = pose === 'caught' || pose === 'win';
      if (up) for (const side of [1, -1]) reach(s, HERO, [[cx + side * (7 + out), y0 + 3], [cx + side * (13 + out), y0 - 4], [cx + side * (11 + out), y0 - 15]]);
      wear(s, HERO, cx, y0, 16 + out * 2, 15, false);
      if (up) for (const side of [-1, 1]) join(s, cx + side * (8 + out) - 3, y0, 6, 5, HERO.top[side < 0 ? 0 : 1]);
      if (dj.wears.includes('chain')) chain(s, cx, y0 + 1);
      // A bag over the shoulder, full of flyers.
      stroke(s, [[cx + 5, y0], [cx - 7 - out, y0 + 11]], 2, '#4238a8');
      box(s, cx - 13 - out, y0 + 9, 11, 10, '#4238a8', INK);
      rect(s, cx - 11 - out, y0 + 7, 3, 3, '#fff8e8');
      rect(s, cx - 7 - out, y0 + 6, 3, 4, '#f0609a');
      rect(s, cx - 12 - out, y0 + 11, 9, 1, '#6a60d0');
      heroHead(s, dj, cx - 7, top, mood);
      if (!up) {
        flyer(s, cx + 17, y0 - 1);
        reach(s, HERO, [[cx + 7 + out, y0 + 3], [cx + 12 + out / 2, y0 + 7], [cx + 17, y0 + 5]]);
        reach(s, HERO, [[cx - 8 - out, y0 + 3], [cx - 11 - out, y0 + 7], [cx - 7 - out, y0 + 10]]);
        for (const side of [-1, 1]) join(s, cx + side * (7 + out) - 3, y0 + 1, 6, 4, HERO.top[side < 0 ? 0 : 1]);
      }
    }, null);
  const img = pose === 'left' ? once(`${key}/left`, () => flip(once(key, make))) : once(key, make);
  g.drawImage(img, Math.round(x) - cx, Math.round(y) - headTop - STANDING);
}
