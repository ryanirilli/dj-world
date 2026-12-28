import { cycle } from '../core/math';
import { dj } from '../core/dj';
import { box, C, oval, rect, type G } from '../ui/pixels';
import { INK } from './people';
import { handOf } from './closeup';
import { blend } from './raster';

/** The DJ's booth up close, from the crowd's side. */

const NEON = [C.pink, C.b, C.gold, C.green, C.a, C.sky];

/** A CD player seen from the crowd's side, `w` wide, with its light on the DJ's side. (x, y) is the middle of its top. */
function gear(g: G, x: number, y: number, w: number, tall: number, color: string, on: boolean): void {
  const u = w / 28;
  box(g, x - w / 2, y, w, tall, '#4a4682', INK);
  rect(g, x - w / 2 + 1, y + 1, w - 2, Math.max(1, u), '#8d88b8');
  oval(g, x, y + u, 9 * u, 2.4 * u, INK);
  oval(g, x, y + u * 0.6, 7 * u, 1.6 * u, on ? color : '#6d68a4');
  rect(g, x - w / 2 + 2, y + tall * 0.55, w - 4, Math.max(1, u * 0.8), color);
  for (let k = 0; k < 4; k++) rect(g, x - w / 2 + (4 + k * 4) * u, y + tall * 0.76, Math.max(1, 1.6 * u), Math.max(1, u), INK);
}

/**
 * The table with the players and the mixer, their backs towards us, and lights that run out along the
 * front. `desk` is the top of the table and `floor` what it stands on. `hand` is the side the DJ has a
 * hand on, or 0 for neither.
 */
export function closeBooth(g: G, x: number, desk: number, floor: number, u: number, beat: number, hand: number): void {
  const n = Math.floor(beat);
  // Nobody shows through the gaps between the players and the mixer.
  rect(g, x - 40 * u, desk - 5 * u, 80 * u, 7 * u, INK);
  for (const side of [-1, 1]) gear(g, x + side * 28 * u, desk - 8 * u, 27 * u, 11 * u, side < 0 ? C.a : C.b, beat - n < 0.4);
  box(g, x - 13 * u, desk - 6 * u, 26 * u, 9 * u, '#5b5896', INK);
  rect(g, x - 12 * u, desk - 5 * u, 24 * u, Math.max(1, u), '#a49dd0');
  for (let i = 0; i < 4; i++) rect(g, x + (i * 5 - 9) * u, desk - 2 * u, 2 * u, Math.max(1, u), i === 3 ? C.green : INK);
  if (hand) {
    // The hand on the deck goes over the gear.
    const [light, skin] = handOf(dj);
    const hx = x + hand * 22 * u;
    box(g, hx - 4 * u, desk - 12 * u, 8 * u, 6 * u, skin, INK);
    rect(g, hx - 3 * u, desk - 11 * u, 2 * u, 3 * u, light);
  }
  box(g, x - 44 * u, desk + u, 88 * u, floor - desk + 6 * u, '#1b1640', INK);
  rect(g, x - 43 * u, desk + 2 * u, 86 * u, Math.max(1, 1.4 * u), '#8d88b8');
  for (let row = 0; row < 3; row++) for (let i = 0; i < 20; i++) {
    const c = cycle(NEON, Math.floor((Math.abs(i - 9.5) + row) / 2) - n);
    rect(g, x + ((i - 9.5) * 4.2 - 1.4) * u, desk + (6 + row * 4.4) * u, 2.8 * u, 2.8 * u, blend(c, '#1b1640', 0.1 + row * 0.2));
  }
}
