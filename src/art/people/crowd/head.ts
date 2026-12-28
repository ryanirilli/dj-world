import { box, C, type G, paint, rect } from '../../../ui/pixels';
import { INK } from '../../palette';
import { pixels } from '../../raster';
import type { Mood } from '../sprites/head';
import { CROWD_HAIR } from './hair';
import type { Look } from './looks';

/** Heads in the crowd: fourteen pixels wide, looking right, with the ear on the left. (x, y) is the top left. */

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

const BEARD = pixels`
  .UU...........
  .UU...........
  .UUU...UUUUU..
  .UUUUUUU...UU.
  .uUUUUUUUUUUU.
  ..uUUUUUUUUU..
  ...uuuuuuuu...
`;
/** Rows from the brow to the chin. B brow, K ink, d the shadow of the nose, W teeth, R mouth. */
const FACE: Record<Mood, readonly string[]> = {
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

export function headFront(g: G, l: Look, x: number, y: number, mood: Mood): void {
  const [, S, d] = l.skin;
  const [L, H, h] = l.hair;
  const [, U, u] = l.under ?? l.hair;
  const key = { S, d, H, h, U, u, L, K: INK, W: '#ffffff', R: '#d8405c', B: u, G: C.gold };
  const hair = CROWD_HAIR[l.style];
  rect(g, x + 4, y + 12, 6, 6, d);
  paint(g, HEAD, x, y, key);
  // The far side of the face catches less light.
  rect(g, x + 12, y + 4, 1, 7, d);
  if (l.blush) {
    rect(g, x + 3, y + 9, 2, 1, '#f0708c');
    rect(g, x + 11, y + 9, 1, 1, '#f0708c');
  }
  if (l.beard) paint(g, BEARD, x, y + 8, key);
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

/** The same head from behind: the outline of the hair, filled in, with a few strands. */
export function headBack(g: G, l: Look, x: number, y: number): void {
  const [, S, d] = l.skin;
  const [L, H, h] = l.hair;
  const [, U, u] = l.under ?? l.hair;
  const { x: out = -3, y: top, rows, hat, shaved } = CROWD_HAIR[l.style];
  rect(g, x + 4, y + 11, 6, 7, d);
  if (shaved) paint(g, HEAD, x, y, { S, d });
  else {
    paint(g, HEAD.slice(0, 12), x, y, { S: U, d: u });
    rect(g, x + 2, y + 12, 10, 1, u);
  }
  rect(g, x, y + 6, 1, 3, S);
  rect(g, x + 13, y + 6, 1, 3, d);
  const key: Record<string, string> = { K: h, h, B: l.band ?? h, L, U, u: U };
  rows.forEach((row, j) => {
    const from = row.search(/[HhLKB]/);
    if (from < 0) return;
    const to = row.length - 1 - [...row].reverse().join('').search(/[HhLKB]/);
    const full = /H.*H/.test(row) && !(shaved || (l.style === 'pony' && j > 4));
    for (let i = from; i <= to; i++) {
      const c = row[i]!;
      // Where the face would be there is more hair, with a strand here and there.
      const filled = full && j + top > -1 ? (hat ? U : (i * 3 + (j >> 2)) % 5 === 0 ? h : H) : null;
      const color = c === '.' ? filled : (key[c] ?? H);
      if (color) rect(g, x + out + i, y + top + j, 1, 1, color);
    }
  });
  if (l.style === 'afro' || l.style === 'curls') { for (let i = 0; i < 9; i++) rect(g, x + ((i * 5) % 13), y + ((i * 7) % 11), 1, 1, h); }
}
