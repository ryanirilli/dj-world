import { beam, lamps, SHOT, type Shot } from '../../art/lasers';
import { INK, NEON } from '../../art/palette';
import { anyScreen, GLOWS, gridScreen, nameOver, rayScreen, tiles } from '../../art/screens';
import { drawPalm } from '../../art/sky';
import { array, spot, tower, truss } from '../../art/stage';
import { dj } from '../../core/dj';
import { cycle, frac, mod } from '../../core/math';
import type { Rect } from '../../core/View';
import { box, C, clipped, type G, rect, text, textWidth } from '../../ui/pixels';
import { MARGIN } from './layers';

/** Letters in light bulbs, on a board of their own. */
export function marquee(g: G, cx: number, y: number, size: number, beat: number): void {
  const word = 'IBIZA';
  const w = textWidth(word, { size }) + 14;
  const h = size + 12;
  const left = Math.round(cx - w / 2);
  for (const x of [left + 8, left + w - 10]) rect(g, x, y + h / 2, 3, 12, INK);
  box(g, left - 2, y - h / 2 - 2, w + 4, h + 4, INK);
  box(g, left - 1, y - h / 2 - 1, w + 2, h + 2, '#e8475a', INK);
  box(g, left + 3, y - h / 2 + 3, w - 6, h - 6, '#2a1450', INK);
  const n = Math.floor(beat * 2);
  let i = 0;
  const bulb = (x: number, by: number) => rect(g, x, by, 2, 2, i++ % 3 === mod(n, 3) ? '#ffffff' : '#ffb03c');
  for (let x = left + 1; x < left + w - 2; x += 6) bulb(x, y - h / 2 + 1);
  for (let by = y - h / 2 + 6; by < y + h / 2 - 4; by += 6) bulb(left + w - 2, by);
  for (let x = left + w - 5; x > left; x -= 6) bulb(x, y + h / 2 - 2);
  for (let by = y + h / 2 - 6; by > y - h / 2 + 4; by -= 6) bulb(left, by);
  text(g, word, cx + size / 16, y, Math.floor(beat) % 2 ? '#fff4dc' : '#ffd63d', { size, shadow: '#e0409a' });
}

/** The pictures in a drop, a new one every two bars. A DJ with a name sees it up there again and again. */
const PICTURES = [0, 1, 4, 3, 5] as const;
const NAMED = ['name', 0, 'name', 4, 5] as const;

/**
 * What the video wall shows. Every shot of the stage asks here, so a cut never changes the picture. The
 * DJ stands in front of the lower part and leaves `room` clear at the top.
 */
export function wall(g: G, r: Rect, beat: number, power: number, cy: number, room: number, half = 26, split?: boolean): void {
  const paint = Math.floor(beat / 8);
  const quiet = power <= 0.55;
  const picture = cycle<'name' | number>(dj.name ? NAMED : PICTURES, paint);
  clipped(g, r, () => {
    // The sun goes down on the screens too, while the song catches its breath.
    if (quiet) gridScreen(g, r, beat, GLOWS.fire, 0.6);
    else if (picture === 'name') rayScreen(g, r, beat, power, room, paint);
    else anyScreen(g, r, picture, beat, 1, cy, split);
    tiles(g, r);
    if (quiet || picture === 'name') nameOver(g, r, dj.name, beat, room, quiet ? 1 : paint, half);
  });
}

/** The lasers at this moment: one pattern a bar in the quiet parts. In a drop two at a time, twice a beat. */
export function shotsAt(beat: number, power: number): Shot[] {
  const speed = power > 0.8 ? 2 : 1;
  const step = Math.floor(beat * speed);
  const age = frac(beat * speed) * SHOT * 0.98;
  const first = Math.floor(beat / 4) % 4;
  const shots = [{ laser: first, step, age }];
  if (power > 0.55) shots.push({ laser: (first + (Math.floor(beat / 2) % 3) + 1) % 4, step, age });
  return shots;
}

/**
 * The lasers of the big stage, in every shot of it. They stand on its roof and behind it, from `left` to `right`
 * at the height `top`, and shoot into the sky, so they never cross the DJ, the name or the picture.
 */
export function skyBeams(g: G, shots: Shot[], left: number, right: number, top: number, w: number): void {
  // Up close there is hardly any sky to see.
  if (top < 20) return;
  const area = { x: -MARGIN, y: 0, w: w + MARGIN * 2, h: top };
  const mid = (left + right) / 2;
  const far = w + top;
  const ray = (x: number, a: number, s: Shot) => beam(g, x, top - 1, x + Math.sin(a) * far, top - 1 - Math.cos(a) * far, s.laser, s.age, area);
  for (const s of shots) {
    const lean = ((s.step * 3) % 5) - 2;
    // A fan along the roof.
    if (s.laser === 0) { for (let i = -4; i <= 4; i++) ray(mid + (i * (right - left)) / 9, i * 0.2 + lean * 0.05, s); }
    for (const side of [-1, 1]) {
      const x = side < 0 ? left + 4 : right - 4;
      // Out over the crowd from both towers, or in towards each other.
      if (s.laser === 1) { for (let i = 0; i < 4; i++) ray(x, side * (0.35 + i * 0.32 + lean * 0.04), s); }
      else if (s.laser === 2) { for (let i = 0; i < 3; i++) ray(x, -side * (0.2 + i * 0.26 + lean * 0.04), s); }
    }
    // Straight up, all along the roof.
    if (s.laser === 3) { for (let i = 0; i < 9; i++) if ((i + s.step) % 2 === 0) ray(left + 6 + ((right - left - 12) * i) / 8, 0, s); }
  }
}

/**
 * What the video wall `r` hangs in: a truss at the height `top` on two towers, with speakers and a palm on either
 * side. On a phone the stage fills the view, so there the sides are left out.
 */
export function rig(g: G, r: Rect, top: number, foot: number, speakers: number, palm: (side: number) => { x: number; y: number; tall: number }): void {
  for (const side of [-1, 1]) {
    const x = side < 0 ? r.x - 14 : r.x + r.w + 5;
    tower(g, x, top - 4, foot - top + 4);
    if (r.x < 45) continue;
    const p = palm(side);
    drawPalm(g, p.x, p.y, Math.round(p.tall), { flip: side < 0, seed: 2 + side });
    array(g, side < 0 ? x - 25 : x + 13, top + 16, speakers, side);
    rect(g, side < 0 ? x - 26 : x, top + 1, 35, 3, INK);
  }
  truss(g, r.x - 14, top, r.w + 28);
  box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
  box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
}

/** The lamps on that truss. They nod to the beat, and every other one is lit. */
export function lampRow(g: G, r: Rect, top: number, beat: number): void {
  const n = Math.floor(beat);
  for (const [i, x] of lamps({ ...r, x: r.x - 8, w: r.w + 16 }).entries())
    spot(g, x, top + 3, Math.sin(n * 0.7 + i) * 0.4, (i + n) % 2 ? null : cycle(NEON, i + n), 0);
}
