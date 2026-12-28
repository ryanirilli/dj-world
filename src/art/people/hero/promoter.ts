import { dj, lookKey } from '../../../core/dj';
import { box, type G, rect, sprite } from '../../../ui/pixels';
import { INK } from '../../palette';
import { stroke } from '../../raster';
import { wear } from '../sprites/clothes';
import type { Mood } from '../sprites/head';
import { join, reach, stand } from '../sprites/limbs';
import { flyer, PAPER, stage } from '../sprites/street';
import { smallChain } from '../wears/jewellery';
import { heroBody } from './body';
import { heroHead } from './head';

/** Turned to somebody on the left or the right, hands up for a cop, or both arms in the air. */
export type StreetPose = 'left' | 'right' | 'caught' | 'win';

/** The hero on the street with a bag of flyers. (x, y) is where the feet touch the ground. */
export function drawPromoter(g: G, x: number, y: number, pose: StreetPose, bob: boolean, mood: Mood): void {
  const left = pose === 'left';
  stage(g, x, y, `promoter/${lookKey(dj)}/${left ? 'right' : pose}/${bob}/${mood}`, left, () =>
    sprite(PAPER.w, PAPER.h, (s) => {
      const { cx, headTop } = PAPER;
      const body = heroBody(dj);
      // How much further out the arms of someone big are.
      const out = dj.build === 'big' ? 4 : 0;
      const top = headTop + (bob ? 1 : 0);
      const y0 = top + 15;
      const up = pose === 'caught' || pose === 'win';
      const shoulder = (side: number) => body.top[side < 0 ? 1 : 2];
      stand(s, body, cx, headTop + 29);
      if (up) {
        for (const side of [1, -1]) reach(s, body, [[cx + side * (7 + out), y0 + 3], [cx + side * (13 + out), y0 - 4], [cx + side * (11 + out), y0 - 15]]);
      }
      wear(s, body, cx, y0, 16 + out * 2, 15);
      if (up) { for (const side of [-1, 1]) join(s, cx + side * (8 + out) - 3, y0, 6, 5, shoulder(side)); }
      if (dj.wears.includes('chain')) smallChain(s, cx, y0 + 1);
      bag(s, cx, y0, out);
      heroHead(s, dj, cx - 7, top, mood);
      if (up) return;
      flyer(s, cx + 17, y0 - 1);
      reach(s, body, [[cx + 7 + out, y0 + 3], [cx + 12 + out / 2, y0 + 7], [cx + 17, y0 + 5]]);
      reach(s, body, [[cx - 8 - out, y0 + 3], [cx - 11 - out, y0 + 7], [cx - 7 - out, y0 + 10]]);
      for (const side of [-1, 1]) join(s, cx + side * (7 + out) - 3, y0 + 1, 6, 4, shoulder(side));
    }, null));
}

/** Over the shoulder, full of flyers. */
function bag(g: G, cx: number, y: number, out: number): void {
  stroke(g, [[cx + 5, y], [cx - 7 - out, y + 11]], 2, '#4238a8');
  box(g, cx - 13 - out, y + 9, 11, 10, '#4238a8', INK);
  rect(g, cx - 11 - out, y + 7, 3, 3, '#fff8e8');
  rect(g, cx - 7 - out, y + 6, 3, 4, '#f0609a');
  rect(g, cx - 12 - out, y + 11, 9, 1, '#6a60d0');
}
