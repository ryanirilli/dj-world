import { clamp, type Rect } from '../core/View';
import { C, rect, text, type G } from '../ui/pixels';
import { fitName, nameInLights } from './lettering';
import { noise } from './raster';
import { eye } from './things';

/** What the video walls show: patterns made of blocks, like the screens themselves. */

const TAU = Math.PI * 2;
const frac = (v: number): number => ((v % 1) + 1) % 1;
/** 1 on the beat, falling to 0 before the next. */
const pulse = (beat: number): number => (1 - frac(beat)) ** 2;

/** From 0 to 1 and back: gathers just before the beat, is widest on it, then lets go. */
const throb = (beat: number): number => {
  const f = frac(beat);
  return f < 0.5 ? (1 - f / 0.5) ** 1.5 : f > 0.75 ? ((f - 0.75) / 0.25) ** 2 : 0;
};

/** Colours from the middle of the glow outwards into the dark. */
export const GLOWS = {
  fire: ['#fff0c0', '#ffc46a', '#ff8a4a', '#f0525e', '#c4377c', '#7c2f9a', '#472a94', '#2a2170', '#1a164c'],
  acid: ['#f4ffd0', '#c8f07a', '#5fd88a', '#2fb0a0', '#2a7cb0', '#3a4cb4', '#352f92', '#241f66', '#171444'],
  candy: ['#fff0f6', '#ffb8d4', '#ff77a8', '#e04aa8', '#a83cc0', '#6a34c0', '#442a9c', '#2a206c', '#181446'],
  ice: ['#f0fff8', '#a8f4e4', '#4ad8d8', '#3a9ce0', '#4a68e0', '#5a40c4', '#402c94', '#271f66', '#161342'],
  heat: ['#fffbe0', '#ffe27a', '#ffb03c', '#ff7a2f', '#e8364f', '#a82c5c', '#6a2460', '#3a1c50', '#1c143c'],
} as const;
export type Glow = readonly string[];

/** Fills a screen with square cells. `at` says which colour each cell is, given its middle from the centre. */
function mosaic(g: G, r: Rect, cell: number, at: (dx: number, dy: number, x: number, y: number) => string): void {
  const cols = Math.ceil(r.w / cell);
  const rows = Math.ceil(r.h / cell);
  const cx = r.w / 2;
  for (let j = 0; j < rows; j++) {
    // Neighbours of one colour are drawn in one go.
    let from = 0;
    let last = '';
    for (let i = 0; i <= cols; i++) {
      const c = i < cols ? at((i + 0.5) * cell - cx, (j + 0.5) * cell - r.h / 2, i, j) : '';
      if (c === last) continue;
      if (last) rect(g, r.x + from * cell, r.y + j * cell, (i - from) * cell, cell, last);
      from = i;
      last = c;
    }
  }
}
const cellOf = (r: Rect): number => Math.max(2, Math.round(Math.sqrt(r.w * r.h) / 44));
const pick = (glow: Glow, v: number): string => glow[Math.max(0, Math.min(glow.length - 1, Math.floor(v)))]!;

/** A great eye that watches the room, its glow pouring outwards in steps. `cy` is where it sits, 0 to 1, and `most` limits its size. */
export function eyeScreen(g: G, r: Rect, beat: number, power: number, glow: Glow = GLOWS.fire, cy = 0.5, blink = 0, gaze?: { x: number; y: number }, most = 46): void {
  // With somewhere to look, the eye also keeps the beat.
  const onBeat = gaze !== undefined;
  const swell = onBeat ? throb(beat) : 0;
  const still = Math.min(r.w * 0.27, r.h * 0.34, most) * (onBeat ? 1.12 : 1);
  const size = still * (1 + swell * 0.14);
  const a = still * 1.4;
  const t = beat * (0.5 + power * 0.5);
  const off = (cy - 0.5) * r.h;
  mosaic(g, r, cellOf(r), (dx, dy, x, y) => {
    dy -= off;
    // Lens shaped near the eye, rounder further out, and pushed in and out by spokes.
    const ang = Math.atan2(dy, dx);
    const d = Math.hypot(dx / a, dy / (a * 0.72));
    const spoke = Math.sin(ang * 14 + Math.floor(beat) * 0.8) * 0.07 * d;
    const v = (d + spoke) * 5.2 - 2.3 - pulse(beat) * 0.8 * power;
    // Rings of light run outwards and die away.
    const ring = frac(d * 1.15 - (onBeat ? beat : t * 0.25)) < 0.24 ? -1.7 : 0;
    const c = pick(glow, v + ring);
    // A grid of thin light behind it all, out where it is dark.
    return v > 6.4 && !ring && (x % 7 === 0 || y % 7 === 0) ? glow[6]! : c;
  });
  const cx = r.x + r.w / 2;
  const ey = r.y + r.h * cy;
  eye(g, cx, ey, size, blink, gaze ? gaze.x * 1.3 : Math.sin(Math.floor(beat / 2) * 1.9) * 0.6, [glow[0]!, glow[2]!, glow[3]!, glow[5]!], swell, (gaze?.y ?? 0) * 0.75);
}

/** A flower of petals that folds into itself. */
export function petalScreen(g: G, r: Rect, beat: number, power: number, glow: Glow = GLOWS.candy, cy = 0.5): void {
  const R = Math.min(r.w, r.h * 1.5) * 0.5;
  const turn = Math.floor(beat * 4) * 0.045;
  const n = 6 + (Math.floor(beat / 8) % 2) * 2;
  mosaic(g, r, cellOf(r), (dx, dy) => {
    dy -= (cy - 0.5) * r.h;
    const d = Math.hypot(dx, dy) / R;
    const a = Math.atan2(dy, dx);
    const petal = Math.abs(Math.sin((a * n) / 2 + turn)) * 0.8 + Math.abs(Math.sin((a * n) / 2 - turn * 1.7 + d * 2.4)) * 0.5;
    return pick(glow, (d / (0.32 + petal * 0.62)) * 5 + Math.sin((d * 3 - beat * 0.5) * TAU) * (0.7 + power * 0.8));
  });
}

/** Ripples from two places that cross each other. */
export function waveScreen(g: G, r: Rect, beat: number, power: number, glow: Glow = GLOWS.ice): void {
  const s = Math.min(r.w, 240) / 12;
  mosaic(g, r, cellOf(r), (dx, dy) => {
    const a = Math.hypot(dx - r.w * 0.3 * Math.cos(beat * 0.13), dy - r.h * 0.3);
    const b = Math.hypot(dx + r.w * 0.3 * Math.cos(beat * 0.13), dy + r.h * 0.3);
    return pick(glow, 4.4 + Math.sin(a / s - beat * 0.9) * 2.1 + Math.sin(b / s - beat * 0.9) * 2.1 - pulse(beat) * power * 1.6);
  });
}

/** The sun going down on a grid that rolls towards us. */
export function gridScreen(g: G, r: Rect, beat: number, glow: Glow = GLOWS.fire, power = 0.5): void {
  const hy = Math.round(r.y + r.h * 0.6);
  const cx = r.x + r.w / 2;
  const bands = 6;
  for (let i = 0; i < bands; i++) rect(g, r.x, r.y + ((hy - r.y) * i) / bands, r.w, (hy - r.y) / bands + 1, glow[8 - Math.floor(i * 0.7)]!);
  for (let i = 0; i < 26; i++) rect(g, r.x + noise(i) * r.w, r.y + noise(i + 30) * (hy - r.y) * 0.7, 1, 1, (i + Math.floor(beat)) % 3 ? glow[4]! : '#ffffff');
  const R = Math.round(Math.min(r.w * 0.24, r.h * 0.44) + pulse(beat) * 2 * power) + 0.5;
  // Its top never peeks over a gap between two tiles by a row or so.
  const over = (Math.round(hy - R * 0.35) - Math.floor(R) - r.y) % 24;
  const y0 = Math.round(hy - R * 0.35) + (over > 19 ? 24 - over + 1 : 0);
  for (let d = -Math.round(R); d <= R && y0 + d < hy; d++) {
    const half = Math.sqrt(R * R - d * d);
    const cut = d > -R * 0.2 && frac((d - beat * 2) / 6) < 0.12 + ((d + R * 0.2) / R) * 0.45;
    if (!cut) rect(g, cx - half, y0 + d, half * 2, 1, pick(glow, 0.6 + ((d + R) / R) * 1.9));
  }
  rect(g, r.x, hy, r.w, r.y + r.h - hy, glow[8]!);
  for (let i = 0; i < 9; i++) {
    const t = ((i + frac(beat * 0.5)) / 9) ** 2.2;
    rect(g, r.x, hy + t * (r.y + r.h - hy), r.w, 1, glow[t > 0.3 ? 3 : 4]!);
  }
  const deep = r.y + r.h - hy;
  for (let k = -7; k <= 7; k++) for (let d = 0; d < deep; d++) {
    const x = cx + k * r.w * (0.07 + (d / deep) * 0.2);
    if (x >= r.x && x < r.x + r.w) rect(g, x, hy + d, 1, 1, glow[4]!);
  }
  rect(g, r.x, hy, r.w, 1, glow[1]!);
}

/**
 * The DJ's name over a picture and its tiles, in the top `room` of the wall. On a low, wide wall there is more space on
 * either side of the DJ, who takes `half` each way, so it goes there, twice and clear of the decks.
 */
export function nameOver(g: G, r: Rect, name: string, beat: number, room: number, paint = 0, half = 26): void {
  if (!name) return;
  const cx = r.x + r.w / 2;
  const above = fitName(name, r.w - 6, room - 2);
  const side = r.w / 2 - half;
  const tall = Math.min(r.h - 4, room + half);
  const beside = r.w > r.h * 1.5 ? fitName(name, side, tall) : null;
  if (beside && beside.size > (above?.size ?? 0)) {
    for (const s of [-1, 1]) nameInLights(g, name, cx + s * (half + side / 2), r.y + 2 + tall / 2, side, tall, beat, paint);
  } else if (above) {
    const high = above.lines.length * above.size * 1.25 + above.size / 4;
    nameInLights(g, name, cx, r.y + 1 + Math.max(high / 2, room * 0.38), r.w - 6, room - 2, beat, paint);
  } else {
    // Too long for a wall this small: plain letters.
    const o = { font: 'small', shadow: C.black } as const;
    for (const s of [-1, 1]) name.split(' ').forEach((l, i, all) => text(g, l, cx + s * (half + side / 2), r.y + r.h * 0.34 + (i - (all.length - 1) / 2) * 9, '#fff8e8', o));
  }
}

/** Rays that burst out from behind a name, all of them deep in colour so that the letters shine. */
export function rayScreen(g: G, r: Rect, beat: number, power: number, room: number, paint = 0): void {
  const glow = [GLOWS.fire, GLOWS.ice, GLOWS.candy][((paint % 3) + 3) % 3]!;
  const mid = clamp((room * 0.38) / r.h, 0.2, 0.5);
  const hit = pulse(beat) * power;
  mosaic(g, r, cellOf(r), (dx, dy, x, y) => {
    dy -= (mid - 0.5) * r.h;
    const a = (Math.atan2(dy, dx) / TAU) * 18 + beat * 0.25;
    const d = Math.hypot(dx / r.w, dy / r.h);
    const ray = frac(a) < 0.5;
    if (!ray && (x * 7 + y * 13 + Math.floor(beat)) % 97 === 0) return glow[2]!;
    return pick(glow, (ray ? 5 : 7) + d * 2.4 - hit * 1.1 + (frac(d * 2 - beat * 0.5) < 0.12 ? -1 : 0));
  });
}

/** Bars that jump with the music, each with a cap that hangs a moment. */
export function barScreen(g: G, r: Rect, beat: number, power: number, glow: Glow = GLOWS.ice): void {
  rect(g, r.x, r.y, r.w, r.h, glow[8]!);
  for (let y = 4; y < r.h; y += 8) rect(g, r.x, r.y + y, r.w, 1, glow[7]!);
  const n = Math.floor((r.w - 3) / 7);
  const left = r.x + (r.w - n * 7) / 2;
  const most = Math.floor((r.h - 6) / 4);
  for (let i = 0; i < n; i++) {
    const wave = 0.18 + 0.16 * Math.sin(i * 1.3 + Math.floor(beat * 2) * 0.9) + 0.14 * Math.sin(i * 0.5 - Math.floor(beat * 2) * 0.6) + pulse(beat) * 0.34 * power * (0.5 + noise(i) * 0.8);
    const up = Math.max(1, Math.round(Math.min(1, wave) * most));
    for (let k = 0; k < up; k++) rect(g, left + i * 7, r.y + r.h - 5 - k * 4, 6, 3, pick(glow, 6 - (k / most) * 7));
    rect(g, left + i * 7, r.y + r.h - 7 - up * 4, 6, 1, glow[1]!);
  }
}

/** Runs through the lot, a new one every two bars. `n` moves on from one to the next. */
export function anyScreen(g: G, r: Rect, n: number, beat: number, power: number, cy = 0.5, split = r.h < 90 && r.w > r.h * 2.4): void {
  const k = ((n % 6) + 6) % 6;
  // On a low, wide wall the DJ would stand right in front of it, so it shows on either side instead.
  if (k !== 2 && k !== 3 && split) {
    const w = r.w / 2;
    for (const x of [r.x, r.x + w]) {
      g.save();
      g.beginPath();
      g.rect(x, r.y, w, r.h);
      g.clip();
      anyScreen(g, { x, y: r.y, w, h: r.h }, n, beat, power, 0.5, false);
      g.restore();
    }
    return;
  }
  if (k === 0) eyeScreen(g, r, beat, power, GLOWS.fire, cy);
  else if (k === 1) petalScreen(g, r, beat, power, GLOWS.candy, cy);
  else if (k === 2) gridScreen(g, r, beat, GLOWS.fire, power);
  else if (k === 3) waveScreen(g, r, beat, power, GLOWS.ice);
  else if (k === 4) eyeScreen(g, r, beat, power, GLOWS.acid, cy);
  else petalScreen(g, r, beat, power, GLOWS.heat, cy);
}

/** The gaps between the tiles of the wall, and its frame. Drawn over a picture. */
export function tiles(g: G, r: Rect): void {
  for (let x = 24; x < r.w; x += 24) rect(g, r.x + x, r.y, 1, r.h, C.black);
  for (let y = 24; y < r.h; y += 24) rect(g, r.x, r.y + y, r.w, 1, C.black);
}
