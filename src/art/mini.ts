import type { Choice, DJ, Wear } from '../core/dj';
import { box, C, paint, rect, sprite, type G } from '../ui/pixels';
import { HAIR, INK, put, type Mood } from './people';
import { blend, curve, pixels, pts, stroke, type Path } from './raster';
import { DYES, IRISES, lipOf, SKINS, TINTS, type Tone } from './wardrobe';

/** The head of the DJ as a small sprite, put together from the parts in core/dj.ts. Fourteen pixels wide, looking right. */

type Rows = { x?: number; y: number; rows: readonly string[] };

/** The skull down to the cheeks. The chins below give each face its shape. */
const SKULL = pixels`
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
`;
/** From where to where every row goes, starting at row ten. */
const CHINS: Record<Choice<'face'>, Path> = {
  oval: pts`1,12 1,12 2,11 3,10`,
  round: pts`1,12 1,12 1,12 3,10`,
  heart: pts`1,12 2,11 3,10 5,9`,
  diamond: pts`1,12 2,11 3,10 5,9 6,8`,
  square: pts`1,12 1,12 1,12 2,11`,
  long: pts`1,12 1,12 2,11 2,11 4,9`,
  chiseled: pts`1,12 1,12 1,12 2,11 4,9`,
  full: pts`0,13 0,13 0,13 1,12 3,10`,
};
const HEAVY: readonly Choice<'face'>[] = ['square', 'long', 'chiseled', 'full'];

/** An Afro as wide as the shoulders: a rough ball with the face cut out of it. */
const FRO = Array.from({ length: 25 }, (_, j) =>
  Array.from({ length: 28 }, (_, i) => {
    const d = Math.hypot((i - 13.5) / 13.4, (j - 12) / 12.4) + ((i * 7 + j * 5) % 4) * 0.015;
    // Column 6 is over the ear.
    if (d > 1 || (j > 14 && i > 9 && i < 20) || (j > 21 && i > 6 && i < 22)) return '.';
    if ((i * 5 + j * 3) % 11 === 0 && i + j < 20 && d < 0.85) return 'L';
    return i + j > 30 || (i * 3 + j * 7) % 9 === 0 || (j > 12 && i > 7 && i < 21) ? 'h' : 'H';
  }).join(''),
);

/** Hair that nobody in the crowd has. The rows work like those in people.ts. */
const OWN = {
  afro: { x: -6, y: -12, rows: FRO },
  mohawk: { y: -11, rows: pixels`
    .........H....H.....
    .....H...HH..HH..H..
    .....HH.HLHH.HLH.HH.
    .....HHHHLHHHHLHHHH.
    ......HHLHHHLHHHHHh.
    ......HHLHHHLHHHHh..
    .......HHLHHHLHHHh..
    .......HHLHHHHHHh...
    .......HHHHHHHHh....
    .......HHHHHHHh.....
    .....u.HHHHHHhu.u...
    ....u.u.HhHhhu.u....
    .....u.u.hh.u.......
    ....u.u.............
    ....uu..............
    ....u...............
  ` },
  bald: { y: 1, rows: pixels`
    .......LLL..........
    ......LL............
    ......L.............
  ` },
  braids: { y: -3, rows: pixels`
    .......HHHhHHH......
    .....HHLLHhHHHHH....
    ....HHLLHHhHHHHHH...
    ....HHLHHHhHHHHHH...
    ....HHHHHhShHHHHH...
    ....HHHhh...hhHHH...
    ....HHh.......hHh...
    ....HHh........hh...
    ....Hh.........hh...
    ...HHh.........hHH..
    ..HHLh........HHLHh.
    ..HLHh........HLHHh.
    ...Hh..........hhh..
    ..HHLh........HHLHh.
    ..HLHh........HLHHh.
    ...Hh..........hhh..
    ..HHLh........HHLHh.
    ..HLHh........HLHHh.
    ...Hh..........hhh..
    ..HHLh........HHLHh.
    ..HLHh........HLHHh.
    ...Hh..........hhh..
    ..PPPP........PPPP..
    ...Hh..........Hh...
  ` },
  dreads: { y: -4, rows: pixels`
    ......H..HH..HH.....
    ....HHLhHLhHLhHH....
    ...HLhHLhHLhHLhHh...
    ..HLhHLhHHhHLhHLhH..
    ..HhHLhHLhHHhHLhHh..
    ..HLhHhHLh.HhHhHLh..
    ..HhHLhHh...hh.HhH..
    ..HLhHh.........Lh..
    ..HhHLh........HhH..
    ..HLhHh........HLh..
    ..HhHLh........HhH..
    ..HLhHh........HLh..
    ..HhHLh........HhH..
    ..HLhHh........HLh..
    ..HhHLh........HhH..
    ..HLhHh........HLh..
    ..HhHLh........HhH..
    ..HLh.h........HLh..
    ..HhH..........HhH..
    ..h.h...........h...
  ` },
  mullet: { y: -4, rows: pixels`
    .......HHHHHHHH.....
    .....HHLLHHHHHHH....
    ....HHLLHHHHHHHHH...
    ....HLHHHHHHHHHHH...
    ....HHHHHHHHHHHHH...
    ....HHHHhHHhHHhHH...
    ....HHHh.Hh.Hh.hH...
    ....HHh.........h...
    ...HHHh.............
    ...HHh..............
    ...HHh..............
    ..HHHh..............
    ..HLHh..............
    ..HLHh..............
    ..HLHhh........hh...
    .HHLHHh........hHh..
    .HLHHHh........hHh..
    .HLHHhh........hHHh.
    .HHhHh..........hHh.
    ..H.h............h..
  ` },
} satisfies Partial<Record<Choice<'hair'>, Rows>>;
/** Hair that has to stay flat under a hat. */
const FLAT: readonly Choice<'hair'>[] = ['quiff', 'spikes', 'mohawk', 'bun', 'buns'];

const hairOf = (d: DJ, hat: boolean): Rows | null =>
  d.hair === 'buzz' || (hat && FLAT.includes(d.hair)) ? null : d.hair in OWN ? OWN[d.hair as keyof typeof OWN] : HAIR[d.hair as Exclude<Choice<'hair'>, keyof typeof OWN | 'buzz'>];

/** Eyes, three rows high and three wide. K ink, W white, I iris, D the lid. The left one, then the right one if it differs. */
const EYES: Record<Choice<'eyes'>, [readonly string[], (readonly string[])?]> = {
  open: [['KKK', 'WIK', 'WIK']],
  lashes: [['KKK', 'WIK', 'WIK'], ['KKKK', 'WIK', 'WIK']],
  sleepy: [['DDD', 'KKK', 'WIK']],
  fierce: [pixels`
    K..
    KKK
    WIK
  `, pixels`
    ..K
    KKK
    WIK
  `],
  happy: [['.K.', 'K.K']],
  wink: [['KKK', 'WIK', 'WIK'], ['.K.', 'K.K']],
  stoned: [['KKK', 'RIR', 'PPP']],
  stars: [pixels`
    .Y.
    YYY
    .Y.
  `],
  hearts: [pixels`
    H.H
    HHH
    .H.
  `],
  crosses: [pixels`
    K.K
    .K.
    K.K
  `],
};
/** Mouths, from the row under the nose. O is the line round it, W teeth, R the inside, T the tongue. */
const MOUTHS: Record<Choice<'mouth'>, readonly string[]> = {
  grin: pixels`
    OOOOOO
    OWWWWO
    .ORRO.
  `,
  smile: ['O....O', '.OOOO.'],
  smirk: ['.....O', '.OOOO.'],
  teeth: ['OOOOOO', 'OWWWWO', 'OOOOOO'],
  pout: pixels`
    ..LL..
    .OOOO.
    ..LL..
  `,
  flat: ['......', '.OOOO.'],
  tongue: pixels`
    OOOOOO
    OWWWWO
    .OTTO.
    ..TT..
  `,
  fangs: pixels`
    OOOOOO
    OWRRWO
    .ORRO.
  `,
  gap: pixels`
    OOOOOO
    OWRWWO
    .ORRO.
  `,
  whistle: ['..OO..', '..OO..'],
};
const SULK = ['.OOOO.', 'O....O'];
/** Beards from the row of the cheekbones. `U` is hair and `u` its shade. */
const BEARDS: Partial<Record<Choice<'beard'>, readonly string[]>> = {
  tache: pixels`
    .
    .
    ....UUUUUUU...
    ....U.....U...
  `,
  handlebar: pixels`
    .
    ...U.......U..
    ...UUUUUUUUU..
    ....U.....U...
  `,
  goatee: pixels`
    .
    .
    ....UUUUUUU...
    ....U.....U...
    ....UU...UU...
    ....uUUUUUu...
    .....uUUUu....
    ......uuu.....
  `,
  strap: pixels`
    .UU........U..
    .UU........U..
    .UU........U..
    .uUU......UU..
    .uUUUUUUUUUU..
    ..uuUUUUUUu...
  `,
  full: pixels`
    .UU........U..
    .UU........U..
    .UUUUUUUUUUU..
    .UUUU.....UU..
    .uUUUU...UUU..
    ..uUUUUUUUU...
    ...uuuuuuu....
  `,
  long: pixels`
    .UU........U..
    .UU........U..
    .UUUUUUUUUUUU.
    .UUUU.....UUU.
    .uUUUU...UUUU.
    .uUUUUUUUUUUU.
    .uULUUUUUUUUu.
    ..uULUUUUUUu..
    ...uUUUUUuu...
    ....uuUUu.....
  `,
};

/** The band of the headphones. (x, y) is the top left of the head, here and for the cups. */
function headband(g: G, x: number, y: number, t: Tone): void {
  const band = curve([[x + 0, y + 5], [x - 1, y - 3], [x + 5, y - 7], [x + 12, y - 5], [x + 14, y + 3]], false, 6);
  stroke(g, band, 4, INK);
  stroke(g, band, 2, t[1]);
  stroke(g, band.slice(18), 2, t[2]);
}
function cups(g: G, x: number, y: number, t: Tone): void {
  box(g, x + 12, y + 3, 5, 9, t[2], INK);
  box(g, x - 4, y + 2, 8, 11, t[1], INK);
  rect(g, x - 2, y + 4, 3, 7, t[0]);
  rect(g, x - 1, y + 6, 2, 3, '#fdf0dc');
}

/** A cowboy hat, pulled down to the brows. (x, y) is the top left of the head. */
function cowboy(g: G, x: number, y: number, [lit, light, dark]: Tone): void {
  rect(g, x + 2, y - 7, 4, 2, light);
  rect(g, x + 8, y - 7, 4, 2, light);
  rect(g, x + 1, y - 6, 12, 7, light);
  rect(g, x + 10, y - 6, 3, 7, dark);
  rect(g, x + 6, y - 6, 2, 3, dark);
  rect(g, x + 2, y - 5, 1, 4, lit);
  rect(g, x + 1, y - 1, 12, 2, INK);
  for (let i = 2; i < 13; i += 3) rect(g, x + i, y - 1, 1, 1, C.gold);
  rect(g, x - 4, y + 1, 22, 2, light);
  rect(g, x - 6, y - 1, 3, 3, light);
  rect(g, x + 17, y - 1, 3, 3, dark);
  rect(g, x - 5, y - 1, 1, 1, lit);
  rect(g, x - 2, y + 1, 12, 1, lit);
  rect(g, x - 2, y + 3, 18, 1, dark);
}


function face(g: G, d: DJ, x: number, y: number, mood: Mood, hat: boolean): void {
  const [shine, S, dark] = SKINS[d.skin];
  const hair = DYES[d.dye];
  const on = (w: Wear) => d.wears.includes(w);
  const heavy = HEAVY.includes(d.face);
  rect(g, x + 4, y + 12, 6, 6, dark);
  paint(g, SKULL, x, y, { S, d: dark });
  CHINS[d.face].forEach(([a, b], j) => {
    rect(g, x + a, y + 10 + j, b - a + 1, 1, S);
    rect(g, x + a, y + 10 + j, 1, 1, dark);
    rect(g, x + b, y + 10 + j, 1, 1, dark);
  });
  // The far side of the face catches less light.
  rect(g, x + 12, y + 4, 1, 7, dark);
  if (!heavy && d.beard === 'none') {
    rect(g, x + 3, y + 9, 2, 1, blend(S, '#f0506a', 0.5));
    rect(g, x + 11, y + 9, 1, 1, blend(S, '#f0506a', 0.5));
  }
  if (on('tattoo')) {
    // A bolt on the temple and two tears.
    paint(g, pixels`
      ..T
      .T.
      TTT
      .T.
      T..
    `, x + 2, y + 1, { T: '#3a4a8c' });
    rect(g, x + 11, y + 9, 1, 2, '#3a4a8c');
  }
  if (d.beard === 'stubble') CHINS[d.face].forEach(([a, b], j) => rect(g, x + a + 1, y + 10 + j, b - a - 1, 1, blend(S, hair[2], 0.26)));
  paint(g, BEARDS[d.beard] ?? [], x, y + 8, { U: hair[1], u: hair[2], L: hair[0] });
  const nose = blend(dark, INK, 0.12);
  rect(g, x + 7, y + 8, 1, 1, nose);
  rect(g, x + 7, y + 9, 2, 1, nose);

  // Brows and eyes, unless there is glass over them.
  if (on('shades') || on('hearts') || on('visor')) glasses(g, d, x, y);
  else {
    const brow = blend(hair[2], INK, 0.25);
    const low = d.eyes === 'fierce';
    for (const s of [0, 1]) {
      const bx = x + (s ? 8 : 3);
      if (low) {
        rect(g, bx + (s ? 0 : 2), y + 5, 2, 1, brow);
        rect(g, bx + (s ? 2 : 0), y + 4, 2, 1, brow);
      } else {
        rect(g, bx + (heavy ? 0 : s ? 0 : 1), y + 3, heavy ? 4 : 3, 1, brow);
        if (heavy) rect(g, bx + (s ? 0 : 1), y + 4, 3, 1, brow);
      }
      const [one, two] = EYES[d.eyes];
      const key = { K: INK, W: '#ffffff', I: IRISES[d.iris], D: dark, R: '#ff9a94', P: blend(dark, '#8a3a7a', 0.4), Y: C.gold, H: '#ff4a78' };
      paint(g, s ? (two ?? one) : one, x + (s ? 8 : 4), y + 5, key);
    }
  }

  const lip = lipOf(d.lips, SKINS[d.skin]);
  const gold = on('grill');
  const kind = gold && MOUTHS[d.mouth].every((r) => !r.includes('W')) ? 'teeth' : d.mouth;
  // Bare lips are a line of ink, as on everyone else.
  const O = d.lips === 'bare' ? blend(lip, INK, 0.6) : lip;
  paint(g, mood === 'sad' ? SULK : MOUTHS[kind], x + 5, y + 10 + (mood === 'sad' ? 1 : 0), { O, L: d.lips === 'bare' ? blend(lip, '#ff8a8a', 0.2) : lip, W: gold ? C.gold : '#ffffff', R: '#8c2a4c', T: '#ff6a88' });
  if (on('ring')) rect(g, x + 8, y + 9, 1, 1, C.gold);

  const locks = hairOf(d, hat);
  if (locks) paint(g, locks.rows, x + (locks.x ?? -3), y + locks.y, { H: hair[1], h: hair[2], L: d.hair === 'bald' ? shine : hair[0], u: blend(S, hair[2], 0.6), S: dark, P: TINTS[d.tint][1] });
  else {
    // Shaved close to the skin.
    const short = blend(S, hair[1], 0.62);
    paint(g, pixels`
      ...HHHHHHHH...
      ..HHHHHHHHHH..
      .HHHHHHHHHHHh.
      .HHHhhhhhhHHh.
      .HH........Hh.
      .HH.........h.
      .Hh...........
    `, x, y, { H: short, h: blend(short, hair[2], 0.5) });
    for (let i = 0; i < 9; i++) rect(g, x + 2 + ((i * 7) % 10), y + 1 + ((i * 5) % 3), 1, 1, blend(short, hair[2], 0.3));
  }
  if (on('hoops')) {
    box(g, x - 2, y + 9, 4, 4, C.gold);
    rect(g, x - 1, y + 10, 2, 2, dark);
  }
}

function glasses(g: G, d: DJ, x: number, y: number): void {
  const [light, base, dark] = TINTS[d.tint];
  rect(g, x + 1, y + 5, 12, 1, INK);
  if (d.wears.includes('visor')) {
    box(g, x + 2, y + 4, 12, 5, base, INK);
    rect(g, x + 3, y + 5, 10, 1, light);
    rect(g, x + 3, y + 7, 10, 1, dark);
    rect(g, x + 5, y + 5, 1, 3, '#ffffff');
  } else for (const gx of [3, 8]) {
    if (d.wears.includes('hearts')) g.drawImage(sprite(7, 6, (s) => paint(s, pixels`
      BB.BB
      BLBBB
      .BBB.
      ..B..
    `, 1, 1, { B: base, L: light }), INK), x + gx - 1, y + 3);
    else {
      box(g, x + gx, y + 4, 5, 5, base, INK);
      rect(g, x + gx + 1, y + 5, 2, 1, light);
    }
  }
}

/** The whole head with all that is worn on it. (x, y) is the top left of the head. */
export function heroHead(g: G, d: DJ, x: number, y: number, mood: Mood): void {
  const on = (w: Wear) => d.wears.includes(w);
  const tint = TINTS[d.tint];
  const hat = on('hat') || on('cap');
  // These stand up through the band, all other hair goes under it.
  const over = d.hair === 'mohawk' || d.hair === 'spikes' || d.hair === 'quiff';
  if (on('phones') && !hat && over) headband(g, x, y, tint);
  put(g, x, y, (t) => {
    face(t, d, 10, 12, mood, hat);
    if (hat) t.clearRect(0, 0, 34, 11);
    if (on('hat')) cowboy(t, 10, 12, tint);
    if (on('cap')) paint(t, HAIR.cap.rows.slice(0, 7), 7, 7, { H: tint[1], h: tint[2], L: tint[0], K: tint[2] });
    // With their own ink line, or they would drown in hair of the same colour.
    if (on('horns')) t.drawImage(sprite(20, 9, (s) => {
      paint(s, pixels`
        H.....
        HH....
        LHH...
        .LHh..
        .HHHh.
        ..HHh.
      `, 1, 1, { H: '#f0384e', h: '#a81e44', L: '#ff9a94' });
      paint(s, pixels`
        .....H
        ....Hh
        ...HHh
        ..HHh.
        .HHHh.
        .HHh..
      `, 13, 1, { H: '#f0384e', h: '#a81e44' });
    }, INK), 7, 3);
    if (on('crown')) t.drawImage(sprite(14, 9, (s) => paint(s, pixels`
      Y....Y....y
      Y....Y....y
      YY..YYY..yy
      YLYYYYYYYyy
      YLPYYBYYPyy
      YYYYYYYYyyy
    `, 1, 1, { Y: '#ffc53d', y: '#c4802c', L: '#fff0b0', P: '#ff4a78', B: '#4fd8f0' }), INK), 10, 4);
  });
  if (on('phones')) {
    // It sits lower on a head with little on top.
    const low = d.hair === 'bald' || d.hair === 'buzz' ? 3 : d.hair === 'long' || d.hair === 'braids' ? 1 : 0;
    if (!hat && !over) headband(g, x, y + low, tint);
    cups(g, x, y, tint);
  }
  if (on('cig')) {
    const cy = y + 12;
    box(g, x + 9, cy - 1, 9, 4, INK);
    rect(g, x + 10, cy, 2, 2, '#f0a04c');
    rect(g, x + 12, cy, 4, 2, '#fff8ec');
    rect(g, x + 16, cy, 1, 2, '#ff5a3c');
    for (const [dx, dy] of pts`17,-3 18,-5 17,-7 18,-9 19,-11`) rect(g, x + dx, cy + dy, 1, 2, '#c9c2ec');
  }
}
