import { mod } from '../../../core/math';
import { box, type G, sprite } from '../../../ui/pixels';
import { INK } from '../../palette';
import { wear } from '../sprites/clothes';
import { inkHead } from '../sprites/head';
import { legs, reach, shaded, stand } from '../sprites/limbs';
import { flyer, PAPER, stage } from '../sprites/street';
import { headFront } from './head';
import { COP, type Look, PASSERS } from './looks';

interface Walker {
  who: number | 'cop';
  dir: 1 | -1;
  /** Counts footsteps. */
  step: number;
  /** Has got a flyer. No cop ever is. */
  happy?: boolean;
  /** Stands still, and a cop puts a hand up. */
  stop?: boolean;
}

/** Someone walking down the street. (x, y) is where their feet touch the ground. */
export function drawWalker(g: G, x: number, y: number, { who, dir, step, happy = false, stop = false }: Walker): void {
  const i = who === 'cop' ? who : who % PASSERS.length;
  const l = i === 'cop' ? COP : PASSERS[i]!;
  const foot = stop ? 1 : mod(Math.floor(step), 4);
  stage(g, x, y, `walk/${i}/${foot}/${happy}/${stop}`, dir < 0,
    () => sprite(PAPER.w, PAPER.h, (s) => (i === 'cop' && stop ? halt(s, l) : walk(s, l, foot, happy)), null));
}

function walk(s: G, l: Look, step: number, happy: boolean): void {
  const { cx, headTop } = PAPER;
  // The body drops a little in the middle of a stride.
  const top = headTop - (step % 2 ? 1 : 0);
  const y = top + 15;
  const swing = [5, 0, -5, 0][step]!;
  reach(s, { ...l, skin: shaded(l.skin), top: shaded(l.top) }, [[cx + 3, y + 3], [cx + 3 + swing * 0.8, y + 9], [cx + 4 + swing * 1.7, y + 14]]);
  legs(s, l, cx, headTop + 29, step);
  wear(s, l, cx, y, 14, 15);
  inkHead(s, cx - 6, top, (t, hx, hy) => headFront(t, l, hx, hy, happy ? 'happy' : 'calm'));
  if (happy) {
    flyer(s, cx + 11, y + 3);
    reach(s, l, [[cx - 4, y + 3], [cx + 2, y + 10], [cx + 10, y + 9]]);
  } else reach(s, l, [[cx - 4, y + 3], [cx - 5 - swing * 0.6, y + 9], [cx - 3 - swing * 1.5, y + 15]]);
}

/** Hand up: stop right there. */
function halt(s: G, l: Look): void {
  const { cx, headTop } = PAPER;
  const top = headTop - 1;
  const y = top + 15;
  stand(s, l, cx, headTop + 29);
  wear(s, l, cx, y, 14, 15);
  inkHead(s, cx - 6, top, (t, hx, hy) => headFront(t, l, hx, hy, 'calm'));
  reach(s, l, [[cx + 6, y + 3], [cx + 12, y + 5], [cx + 13, y - 5]]);
  box(s, cx + 10, y - 11, 7, 8, l.skin[1], INK);
  reach(s, l, [[cx - 7, y + 3], [cx - 10, y + 8], [cx - 6, y + 12]]);
}
