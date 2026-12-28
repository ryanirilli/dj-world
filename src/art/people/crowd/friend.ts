import { type G, sprite } from '../../../ui/pixels';
import { flip, once } from '../../cache';
import type { P } from '../../raster';
import { wear } from '../sprites/clothes';
import { inkHead, type Mood } from '../sprites/head';
import { type Arm, reach } from '../sprites/limbs';
import { headBack, headFront } from './head';
import { FRIENDS } from './looks';

/** Arms by the side, fists pumping at the shoulders, or straight up. */
export type Arms = 0 | 1 | 2;

const PAPER = { w: 40, h: 56, headTop: 18 };

/** Each way of holding an arm, out from the middle and down from the shoulders. */
const POSES: Record<Arms, Arm> = {
  0: [[8, 3], [10, 9], [10, 16]],
  1: [[8, 3], [13, 8], [12, 0]],
  2: [[8, 3], [12, -8], [11, -22]],
};

/** One of the friends in the crowd. (x, y) is the middle of the top of the head. */
export function drawFriend(g: G, x: number, y: number, n: number, arms: Arms, mood: Mood | 'back', left = n % 3 === 1): void {
  const i = n % FRIENDS.length;
  const l = FRIENDS[i]!;
  const { w, h, headTop } = PAPER;
  const key = `friend/${i}/${arms}/${mood}`;
  const right = once(key, () =>
    sprite(w, h, (s) => {
      const cx = w / 2;
      const y0 = headTop + 16;
      const back = mood === 'back';
      const arm = (side: -1 | 1) => {
        const at = ([ax, ay]: P): P => [cx + ax * side, y0 + ay];
        const [shoulder, elbow, hand] = POSES[arms];
        reach(s, l, [at(shoulder), at(elbow), at(hand)]);
      };
      if (arms) arm(1);
      wear(s, l, cx, y0, 16, 24, back);
      if (!arms) arm(1);
      // From behind, an arm in the air is in front of the head.
      const over = back && arms === 2;
      if (!over) arm(-1);
      inkHead(s, cx - 7, headTop, (t, hx, hy) => (back ? headBack(t, l, hx, hy) : headFront(t, l, hx, hy, mood)));
      if (over) arm(-1);
    }, null));
  g.drawImage(left ? once(`${key}/left`, () => flip(right)) : right, Math.round(x) - w / 2, Math.round(y) - headTop);
}
