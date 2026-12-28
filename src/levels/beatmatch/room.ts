import { INK } from '../../art/palette';
import { blend } from '../../art/raster';
import {
  beerCans,
  bong,
  bottles,
  clockRadio,
  cone,
  crate,
  cups,
  gigPoster,
  keg,
  lamp,
  lavaLamp,
  mirrorBall,
  neonSmiley,
  nightWindow,
  plank,
  rug,
} from '../../art/things';
import { dj } from '../../core/dj';
import { cycle, noise } from '../../core/math';
import type { Rect, View } from '../../core/View';
import { box, C, disc, dither, type G, rect } from '../../ui/pixels';

const WALL = '#54427e';

/** Everything in the bedroom that stands still. Drawn once per screen size. */
export function drawRoom(g: G, view: View, top: number, deskTop: number, deskEnd: number): void {
  const { w, h } = view;
  const cx = Math.round(w / 2);
  const height = deskTop - top;
  // Striped wallpaper that darkens towards the ceiling and the corners.
  rect(g, 0, 0, w, h, WALL);
  for (let x = 0; x < w; x++) {
    const edge = Math.abs(x - cx) / (w / 2);
    const stripe = x % 12 < 6 ? 0 : 0.08;
    rect(g, x, 0, 1, h, blend(WALL, '#2a2154', edge * 0.45 + stripe));
  }
  rect(g, 0, top - 12, w, 7, '#2a2154');
  // A skirting board, for the bit of wall that shows beside the desk.
  rect(g, 0, deskEnd - 9, w, 9, '#8468a8');
  rect(g, 0, deskEnd - 9, w, 1, '#b79ad0');
  rect(g, 0, deskEnd - 3, w, 1, '#5c4884');

  const y = Math.round(top + Math.max(5, Math.min(16, (height - 58) * 0.3)));
  const roomy = height > 60;
  // From the middle outwards. A phone gets the inner pair, a wide screen the whole room.
  const gap = w < 260 ? w / 2 - 27 : Math.min(118, w * 0.27);
  if (w >= 300) lamp(g, 9, deskEnd + 5, deskEnd - deskTop + 44, WALL);
  // The DJ's own night is up on the wall. Without a name it is still a dream.
  gigPoster(g, cx - gap - (w < 260 ? 21 : 28), y, 40, roomy ? 50 : 44, dj.name || 'IBIZA');
  nightWindow(g, cx + gap - 13, y + 5, 28, roomy ? 42 : 34);
  if (roomy) {
    // Two shelves over the DJ, with what is left of last night.
    plank(g, cx - 38, y + 18, 77);
    bottles(g, cx - 27, y + 18);
    cups(g, cx - 7, y + 18);
    beerCans(g, cx + 9, y + 18);
    bong(g, cx + 20, y + 18);
    lavaLamp(g, cx + 33, y + 18);
    if (height > 96) {
      plank(g, cx - 26, y + 42, 50);
      clockRadio(g, cx - 10, y + 42);
      beerCans(g, cx + 14, y + 42);
    }
  } else {
    plank(g, cx - 60, y + 14, 34);
    bottles(g, cx - 49, y + 14);
    beerCans(g, cx - 34, y + 14);
    plank(g, cx + 24, y + 14, 34);
    bong(g, cx + 30, y + 14);
    clockRadio(g, cx + 47, y + 14);
  }
  if (w < 300) return;
  // Neon and a mirror ball in the gaps beside the shelves.
  const shelf = roomy ? 38 : 60;
  const left = (gap - 13 + shelf) / 2;
  const right = (gap - 26 + shelf) / 2;
  const glow = Math.floor(Math.min(roomy ? 12 : 9, (gap - 13 - shelf) / 2 - 4));
  neonSmiley(g, Math.round(cx - left), y + glow + 1, glow, WALL);
  mirrorBall(g, Math.round(cx + right), y + 14, Math.min(9, Math.floor((gap - 26 - shelf) / 2 - 3)), top - 6);
  // The sides of the room: things that were not bought.
  crate(g, 3, deskEnd + 9, 22);
  keg(g, w - 9, deskEnd + 5);
  cone(g, w - 9, deskEnd - 29, 32);
}

const SPEAKER = { w: 28, h: 46 };
export const SPEAKER_WIDTH = SPEAKER.w;
/** Speakers in wooden cases on either side of the desk, with cones that kick on the beat. */
export function drawSpeaker(g: G, x: number, floor: number, height: number, kick: boolean): void {
  const tall = Math.min(SPEAKER.h, height);
  const y = floor - tall;
  box(g, x, y, SPEAKER.w, tall, '#a8603c', INK);
  rect(g, x + 1, y + 1, SPEAKER.w - 2, 1, '#e0986a');
  rect(g, x + SPEAKER.w - 3, y + 1, 2, tall - 2, '#74402f');
  for (let i = 0; i < 6; i++) rect(g, x + 2 + noise(i) * 16, y + 4 + (i * tall) / 6, 6 + noise(i + 3) * 5, 1, '#8c4e36');
  box(g, x + 3, y + 4, SPEAKER.w - 7, tall - 7, '#29234c', INK);
  const cx = x + SPEAKER.w / 2 - 1;
  disc(g, cx, y + 11, 4, '#5a548c');
  disc(g, cx, y + 11, 3, INK);
  disc(g, cx, y + 11, 1.4, '#f2b53c');
  const wy = y + tall - 14;
  disc(g, cx, wy, 9, '#5a548c');
  disc(g, cx, wy, 8, INK);
  disc(g, cx, wy, kick ? 7 : 6, '#f07c3e');
  disc(g, cx, wy, kick ? 5 : 4.4, '#ffb06c');
  disc(g, cx, wy, 2.4, INK);
  rect(g, cx - 1, wy - 1, 1, 1, '#ffffff');
}

const BULBS = [C.gold, C.pink, C.b, C.a];
/** A string of party lights that chase the beat. */
export function drawBulbs(g: G, view: View, top: number, beat: number): void {
  const step = 14;
  const at = (x: number) => top + Math.round(Math.abs(Math.sin((x / 56) * Math.PI)) * 6);
  for (let x = 0; x < view.w; x++) rect(g, x, at(x), 1, 1, INK);
  const tick = Math.floor(beat);
  for (let i = 0; i * step < view.w; i++) {
    const x = i * step + 6;
    const y = at(x);
    const color = BULBS[i % BULBS.length]!;
    const on = (i + tick) % 2 === 0;
    box(g, x - 1, y + 1, 5, 7, INK);
    rect(g, x, y + 2, 3, 1, '#8a86b8');
    rect(g, x, y + 3, 3, 4, on ? color : '#5a548c');
    if (on) rect(g, x, y + 3, 1, 2, C.white);
  }
}

/** Beams that swing across the room once the mix locks, dithered so the room shows through. */
export function drawBeams(g: G, area: Rect, beat: number, strength: number): void {
  if (strength < 0.15) return;
  const gap = strength > 0.6 ? 2 : 4;
  const count = area.w > 300 ? 4 : 3;
  for (let i = 0; i < count; i++) {
    const x = area.x + (area.w * (i + 0.5)) / count;
    const slope = Math.sin(Math.floor(beat * 2) * 0.4 + i * 1.7) * 0.6;
    g.fillStyle = dither(g, [C.b, C.pink, C.gold, C.a][i]!, gap);
    for (let y = 0; y < area.h; y++) {
      const half = 1 + y * 0.13;
      g.fillRect(Math.round(x + slope * y - half), Math.round(area.y + y), Math.round(half * 2), 1);
    }
  }
}

/** Floorboards and a rug in front of the desk. Spots of coloured light come up as the crowd does. */
export function drawFloor(g: G, view: View, y: number, beat: number, energy: number): void {
  const { w, h } = view;
  const tall = h - y;
  if (tall <= 0) return;
  rect(g, 0, y, w, tall, '#4a2c48');
  for (let j = 0, fy = y; fy < h; j++) {
    const step = 5 + j;
    rect(g, 0, fy, w, step - 1, j % 2 ? '#6e4050' : '#643a4e');
    rect(g, 0, fy, w, 1, '#84505a');
    for (let k = 0; k < w / 46 + 1; k++) rect(g, k * 46 + ((j * 29) % 46), fy, 1, step, '#3c2440');
    fy += step;
  }
  rug(g, w / 2, y + tall * 0.55, Math.min(w * 0.42, 150), tall * 0.42);
  const lit = Math.round(energy * 7);
  const tick = Math.floor(beat);
  for (let i = 0; i < lit; i++) {
    const n = i * 7 + tick * 3;
    disc(g, noise(n) * w, y + 6 + noise(n + 1) * tall, 9 + noise(n + 2) * 8, dither(g, cycle([C.pink, C.b, C.gold, C.a], i + tick), energy > 0.6 ? 2 : 4));
  }
}
