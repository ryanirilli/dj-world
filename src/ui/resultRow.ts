import { pixels } from '../art/raster';
import type { Result } from '../levels/results';
import { C, type G, paint, text, textWidth, wrap } from './pixels';

const CHECK = pixels`
  .......GG
  ......GGG
  GG...GGG.
  GGG.GGG..
  .GGGGG...
  ..GGG....
  ...G.....
`;
const small = { font: 'small' } as const;

/** One line of the career, from `left` to `right`: the level, and its best or a checkmark. */
export function drawResultRow(g: G, { name, rating, done }: Result, left: number, right: number, y: number): void {
  const check = done && !rating;
  const said = rating ?? 'NOT YET';
  // On a very small screen only the end of a long name fits, which says the most.
  const room = right - left - 6 - (check ? CHECK[0]!.length : textWidth(said, small));
  text(g, wrap(name, room, small).at(-1)!, left, y, C.white, { ...small, align: 'left' });
  if (check) paint(g, CHECK, right - CHECK[0]!.length - 1, y - 4, { G: C.green });
  else text(g, said, right, y, done ? C.gold : C.grey, { ...small, align: 'right' });
}
