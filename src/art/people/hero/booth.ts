import { dj, lookKey } from '../../../core/dj';
import { cycle } from '../../../core/math';
import { box, type G, sprite } from '../../../ui/pixels';
import { flip, once } from '../../cache';
import { INK, type Tone } from '../../palette';
import { blend, type P } from '../../raster';
import { sleeved, wear } from '../sprites/clothes';
import type { Mood } from '../sprites/head';
import { join, reach, tube } from '../sprites/limbs';
import { smallChain } from '../wears/jewellery';
import { heroBody } from './body';
import { heroHead } from './head';

/** The DJ as a small sprite behind the decks. */

/** Both hands on the wheels, one of them on the mixer, or both up. */
export type HeroPose = 'play' | 'left' | 'right' | 'win';

/** What the hero does on beat `beat` when nothing else decides it: a bar on the wheels, a bar on the mixer. */
export const playing = (beat: number): HeroPose => cycle(['play', 'right', 'play', 'left'] as const, Math.floor(beat / 4));

const PAPER = { w: 72, h: 72, cx: 36, headTop: 20 };
/** How far the bigger head sticks out above the place it is asked for. */
const LIFT = 7;
/** How much further out the arms of someone big are, on either side. */
const girth = (): number => (dj.build === 'big' ? 5 : 0);

/**
 * The hero, reaching for both decks. (x, y) is the middle of the top of the head. `sway`, from -1 to
 * 1, leans the whole hero to a side, raised arms the most.
 */
export function drawHero(g: G, x: number, y: number, pose: HeroPose, mood: Mood, sway = 0): void {
  const { w, h, cx, headTop } = PAPER;
  const lean = Math.round(sway * 4);
  const win = pose === 'win';
  const left = pose === 'left';
  const img = once(`hero/${lookKey(dj)}/${win}/${left}/${mood}/${lean}`, () => {
    const body = heroBody(dj);
    const out = girth();
    const head = sprite(w, h, (s) => heroHead(s, dj, cx - 7, headTop, mood), null);
    return sprite(w, h, (s) => {
      const y0 = headTop + 16;
      if (win) {
        for (const side of [1, -1])
          reach(s, body, [[cx + side * (9 + out), y0 + 3], [cx + side * (15 + out) + lean, y0 - 6], [cx + side * (13 + out) + lean * 2, y0 - 19]]);
      }
      wear(s, body, cx, y0, 18 + out * 2, 34);
      for (const side of [-1, 1]) {
        const color = body.top[side < 0 ? 1 : 2];
        if (!win) box(s, cx + side * (10 + out) - 3, y0, 7, 8, color, INK);
        // The top line of the shoulders and the fold under the arm stay.
        join(s, cx + side * (9 + out) - 3, y0 + (win ? 0 : 1), 7, win ? 5 : 6, color);
      }
      if (dj.wears.includes('chain')) smallChain(s, cx, y0 + 1);
      s.drawImage(left ? flip(head) : head, Math.round(lean / 2), 0);
    }, null);
  });
  g.drawImage(img, Math.round(x) - cx, Math.round(y) - headTop - LIFT);
}

/**
 * The hero's arms, reaching over the gear to a jog wheel on each side. Draw them after the booth, at
 * the same place as the hero. A hand that is working moves in on the mixer.
 */
export function drawHeroArms(g: G, x: number, y: number, pose: HeroPose): void {
  if (pose === 'win') return;
  const cx = 36;
  const img = once(`arms/${dj.skin}/${dj.colour}/${dj.build}/${pose}`, () =>
    sprite(cx * 2, 40, (s) => {
      const body = heroBody(dj);
      const out = girth();
      // The arm on the right is in the shade.
      const lit = (t: Tone, side: number): Tone => (side < 0 ? t : [t[1], t[2], blend(t[2], INK, 0.35)]);
      for (const side of [-1, 1]) {
        const near = pose === (side < 0 ? 'left' : 'right');
        const hand: P = near ? [cx + side * 8, 21] : [cx + side * 28, 19];
        const elbow: P = near ? [cx + side * (17 + out), 17] : [cx + side * (19 + out / 2), 14];
        const skin = lit(body.skin, side);
        const top = lit(body.top, side);
        const long = sleeved(body);
        tube(s, [[cx + side * (11 + out), 11], elbow, hand], long ? 4 : 3, long ? top : skin);
        box(s, hand[0] - 3, hand[1] - 2, 6, 5, skin[1], INK);
        join(s, cx + side * (10 + out) - 3, 9, 6, 5, top[1]);
      }
    }, null));
  g.drawImage(img, Math.round(x) - cx, Math.round(y));
}
