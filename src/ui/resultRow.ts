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
export function drawResultRow(g: G, { name, value, unit, done }: Result, left: number, right: number, y: number): void {
  const check = done && !value;
  const said = value ? `${value}${unit && ' SEC'}` : 'NOT YET';
  // On a very small screen a long name loses its last word.
  const room = right - left - 6 - (check ? CHECK[0]!.length : textWidth(said, small));
  text(g, wrap(name, room, small)[0]!, left, y, C.white, { ...small, align: 'left' });
  if (check) paint(g, CHECK, right - CHECK[0]!.length - 1, y - 4, { G: C.green });
  else text(g, said, right, y, done ? C.gold : C.grey, { ...small, align: 'right' });
}
