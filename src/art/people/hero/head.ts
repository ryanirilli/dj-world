import type { DJ } from '../../../core/dj';
import { box, C, paint, rect, type G } from '../../../ui/pixels';
import { DYES, INK, IRISES, lipOf, SKINS, TINTS, type Tone } from '../../palette';
import { blend, pixels } from '../../raster';
import { BEARDS } from '../face/beards';
import { CHINS } from '../face/chins';
import { EYES } from '../face/eyes';
import { mouthOf } from '../face/mouths';
import { hairOf } from '../hair';
import { inkHead, type Mood } from '../sprites/head';
import { eyewearOf, headwearOf } from '../wears';
import { smallCigarette } from '../wears/cigarette';
import { smallBand, smallCups } from '../wears/headphones';

/**
 * The head of the DJ as a small sprite, put together from the parts in core/dj.ts: fourteen pixels wide and
 * looking right. (x, y) is always the top left of the head. The letters in the sprites of the parts are:
 *
 * - Hair: `H` hair, `h` its shade, `L` its light, `u` stubble, `S` the parting, `G` a gleam on bare skin, `P` a hairband.
 * - Eyes: `K` ink, `W` white, `R` bloodshot, `I` iris, `D` lid, `P` bags, `Y` gold, `H` red.
 * - Mouths: `O` the line round it, `L` lips, `W` teeth, `R` the inside, `T` the tongue.
 */

/** The skull down to the cheeks. The chin below gives each face its shape. */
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
const TATTOO = '#3a4a8c';
const SULK = ['.OOOO.', 'O....O'];

/** The whole head with all that is worn on it. */
export function heroHead(g: G, d: DJ, x: number, y: number, mood: Mood): void {
  const tint = TINTS[d.tint];
  const hat = headwearOf(d);
  const covered = hat?.covers ?? false;
  const phones = d.wears.includes('phones');
  // Tall hair stands up through the band, all other hair goes under it. A hat hides it.
  const { tall = false, bandDrop = 0 } = hairOf(d.hair, false);
  if (phones && !covered && tall) smallBand(g, x, y, tint);
  inkHead(g, x, y, (t, hx, hy) => {
    face(t, d, hx, hy, mood);
    hair(t, d, hx, hy, covered);
    if (covered) t.clearRect(0, 0, 34, 11);
    hat?.small(t, hx, hy, tint);
  });
  if (phones) {
    if (!covered && !tall) smallBand(g, x, y + bandDrop, tint);
    smallCups(g, x, y, tint);
  }
  if (d.wears.includes('cig')) smallCigarette(g, x, y);
}

function face(g: G, d: DJ, x: number, y: number, mood: Mood): void {
  const skin = SKINS[d.skin];
  const [, S, dark] = skin;
  const dye = DYES[d.dye];
  const { small: chin, heavy = false } = CHINS[d.face];
  const beard = BEARDS[d.beard];
  rect(g, x + 4, y + 12, 6, 6, dark);
  paint(g, SKULL, x, y, { S, d: dark });
  chin.forEach(([a, b], j) => {
    rect(g, x + a, y + 10 + j, b - a + 1, 1, S);
    rect(g, x + a, y + 10 + j, 1, 1, dark);
    rect(g, x + b, y + 10 + j, 1, 1, dark);
  });
  // The far side of the face catches less light.
  rect(g, x + 12, y + 4, 1, 7, dark);
  if (!heavy && d.beard === 'none') {
    const blush = blend(S, '#f0506a', 0.5);
    rect(g, x + 3, y + 9, 2, 1, blush);
    rect(g, x + 11, y + 9, 1, 1, blush);
  }
  if (d.wears.includes('tattoo')) {
    // A bolt on the temple and two tears.
    paint(g, pixels`
      ..T
      .T.
      TTT
      .T.
      T..
    `, x + 2, y + 1, { T: TATTOO });
    rect(g, x + 11, y + 9, 1, 2, TATTOO);
  }
  if (beard.shadow) chin.forEach(([a, b], j) => rect(g, x + a + 1, y + 10 + j, b - a - 1, 1, blend(S, dye[2], 0.26)));
  if (beard.small) paint(g, beard.small, x, y + 8, { U: dye[1], u: dye[2], L: dye[0] });
  const nose = blend(dark, INK, 0.12);
  rect(g, x + 7, y + 8, 1, 1, nose);
  rect(g, x + 7, y + 9, 2, 1, nose);

  const glass = eyewearOf(d);
  if (glass) glass.small(g, x, y, TINTS[d.tint]);
  else eyes(g, d, x, y, dark, blend(dye[2], INK, 0.25), heavy);
  mouth(g, d, x + 5, y + 10, skin, mood);
}

function eyes(g: G, d: DJ, x: number, y: number, dark: string, brow: string, heavy: boolean): void {
  const { small: [left, right = left], brow: temper } = EYES[d.eyes];
  if (temper === 'angry') {
    for (const [bx, by] of [[5, 5], [3, 4], [8, 5], [10, 4]] as const) rect(g, x + bx, y + by, 2, 1, brow);
  } else if (heavy) {
    for (const bx of [3, 8]) rect(g, x + bx, y + 3, 4, 1, brow);
    for (const bx of [4, 8]) rect(g, x + bx, y + 4, 3, 1, brow);
  } else for (const bx of [4, 8]) rect(g, x + bx, y + 3, 3, 1, brow);
  const key = { K: INK, W: '#ffffff', I: IRISES[d.iris], D: dark, R: '#ff9a94', P: blend(dark, '#8a3a7a', 0.4), Y: C.gold, H: '#ff4a78' };
  paint(g, left, x + 4, y + 5, key);
  paint(g, right, x + 8, y + 5, key);
}

/** (x, y) is the top left of the mouth. */
function mouth(g: G, d: DJ, x: number, y: number, skin: Tone, mood: Mood): void {
  const lip = lipOf(d.lips, skin);
  const bare = d.lips === 'bare';
  const gold = d.wears.includes('grill');
  // Bare lips are a line of ink, as on everyone else.
  const key = { O: bare ? blend(lip, INK, 0.6) : lip, L: bare ? blend(lip, '#ff8a8a', 0.2) : lip, W: gold ? C.gold : '#ffffff', R: '#8c2a4c', T: '#ff6a88' };
  if (mood === 'sad') paint(g, SULK, x, y + 1, key);
  else paint(g, mouthOf(d.mouth, gold).small, x, y, key);
  if (d.wears.includes('ring')) rect(g, x + 3, y - 1, 1, 1, C.gold);
}

/** The hair and what hangs from the ears under it. */
function hair(g: G, d: DJ, x: number, y: number, hat: boolean): void {
  const [shine, S, dark] = SKINS[d.skin];
  const [L, H, h] = DYES[d.dye];
  const { small } = hairOf(d.hair, hat);
  if (small) paint(g, small.rows, x + (small.x ?? -3), y + small.y, { H, h, L, G: shine, u: blend(S, h, 0.6), S: dark, P: TINTS[d.tint][1] });
  else {
    // Shaved close to the skin.
    const short = blend(S, H, 0.62);
    paint(g, pixels`
      ...HHHHHHHH...
      ..HHHHHHHHHH..
      .HHHHHHHHHHHh.
      .HHHhhhhhhHHh.
      .HH........Hh.
      .HH.........h.
      .Hh...........
    `, x, y, { H: short, h: blend(short, h, 0.5) });
    for (let i = 0; i < 9; i++) rect(g, x + 2 + ((i * 7) % 10), y + 1 + ((i * 5) % 3), 1, 1, blend(short, h, 0.3));
  }
  if (d.wears.includes('hoops')) {
    box(g, x - 2, y + 9, 4, 4, C.gold);
    rect(g, x - 1, y + 10, 2, 2, dark);
  }
}
