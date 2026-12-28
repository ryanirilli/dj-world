import { box, C, disc, dither, oval, rect, sprite, type G } from '../ui/pixels';
import { once } from './people';
import { noise } from './raster';
import { drawSea, drawSky, type SkyOptions } from './sky';

export const DECK = { w: 44, h: 22 };
const CASE = { top: '#3f3c70', front: '#262348', slot: '#17152f' };
export interface Booth {
  /** Beats played on each deck. */
  a: number;
  b: number;
  /** The crossfader, from 0 on deck A to 1 on deck B. */
  fader?: number;
  /** How far up the mixer's meters go, from 0 to 1. */
  level?: number;
  /** From the middle to the middle of each player. */
  reach?: number;
}

/**
 * Two CD players with a mixer between them, seen from the crowd: the controls face the DJ, and the
 * back panels face us. (x, y) is the middle of the bottom edge. Draw the DJ's arms over it.
 */
export function drawBooth(g: G, x: number, y: number, { a, b, fader = 0.5, level = 0.6, reach = 37 }: Booth): void {
  x = Math.round(x);
  y = Math.round(y);
  player(g, x - reach, y, C.a, a);
  player(g, x + reach, y, C.b, b);
  mixer(g, x, y, (reach - DECK.w / 2) * 2, fader, level, a);
}

let body: HTMLCanvasElement | null = null;
/** The parts of a CD player that never change. */
const playerBody = (): HTMLCanvasElement =>
  (body ??= sprite(DECK.w, DECK.h, (s) => {
    box(s, 0, 1, 44, 21, CASE.top, C.black);
    rect(s, 1, 2, 42, 1, C.steel);
    // The jog wheel is on the DJ's side, with a metal rim.
    oval(s, 22, 8, 13, 5, C.grey);
    oval(s, 22, 8, 11, 4, CASE.slot);
    // Play and cue are by the DJ's left hand, the tempo slider by the right.
    rect(s, 38, 4, 3, 2, C.green);
    rect(s, 38, 7, 3, 2, C.gold);
    rect(s, 4, 4, 2, 8, CASE.slot);
    rect(s, 3, 7, 4, 2, C.white);
    // The back panel, with its sockets and a power light.
    rect(s, 1, 16, 42, 5, CASE.front);
    rect(s, 1, 16, 42, 1, C.steel);
    for (const x of [5, 9, 33]) rect(s, x, 18, 2, 2, C.black);
    rect(s, 38, 18, 2, 1, C.red);
  }));

function player(g: G, x: number, y: number, color: string, beat: number): void {
  const left = x - DECK.w / 2;
  const top = y - DECK.h;
  g.drawImage(playerBody(), left, top);
  // The middle of the wheel lights up, with a mark that goes round once a bar.
  const turn = (Math.floor(beat * 4) / 16) * Math.PI * 2;
  oval(g, left + 22, top + 8, 5, 2, color);
  rect(g, left + 22 + Math.cos(turn) * 8 - 1, top + 7.5 + Math.sin(turn) * 3, 2, 1, C.white);
  // The screen leans towards the DJ, so all we see is its back and its light on the wheel.
  const on = ((beat % 1) + 1) % 1 < 0.3;
  rect(g, left + 11, top + 9, 22, 2, dither(g, color, on ? 2 : 4));
  box(g, left + 8, top + 11, 28, 7, CASE.front, C.black);
  rect(g, left + 9, top + 11, 26, 1, color);
  rect(g, left + 9, top + 12, 26, 1, C.steel);
  rect(g, left + 20, top + 14, 4, 2, C.steel);
}

function mixer(g: G, x: number, y: number, w: number, fader: number, level: number, beat: number): void {
  const left = x - Math.round(w / 2);
  const top = y - 18;
  box(g, left, top, w, 18, CASE.top, C.black);
  rect(g, left + 1, top + 1, w - 2, 1, C.steel);
  // The crossfader is the control nearest the DJ.
  const run = Math.round(w * 0.5);
  rect(g, x - Math.round(run / 2), top + 4, run, 1, CASE.slot);
  rect(g, x - Math.round(run / 2) + Math.round(fader * (run - 2)), top + 3, 2, 3, C.white);
  // Meters that jump with the beat.
  const jump = 1 - (((beat % 1) + 1) % 1) * 0.5;
  const lit = Math.round(level * jump * 5);
  rect(g, x - 3, top + 7, 6, 6, CASE.slot);
  for (let i = 0; i < 5; i++) {
    const color = i >= lit ? CASE.front : i > 3 ? C.red : i > 2 ? C.gold : C.green;
    for (const side of [-2, 1]) rect(g, x + side, top + 11 - i, 1, 1, color);
  }
  // A slider for each side, and knobs behind it.
  const wide = w > 22;
  for (const side of [-1, 1]) {
    const color = side < 0 ? C.a : C.b;
    const near = side < 0 ? x - 7 : x + 5;
    rect(g, near, top + 8, 2, 2, color);
    rect(g, near, top + 11, 2, 2, C.white);
    if (!wide) continue;
    const far = side < 0 ? x - 11 : x + 10;
    rect(g, far, top + 7, 1, 6, CASE.slot);
    const open = side < 0 ? Math.min(1, 2 - fader * 2) : Math.min(1, fader * 2);
    rect(g, far - 1, top + 8 + Math.round(open * 4), 3, 1, C.white);
  }
  // The back panel.
  rect(g, left + 1, y - 5, w - 2, 4, CASE.front);
  rect(g, left + 1, y - 5, w - 2, 1, C.steel);
  for (const d of [-7, -3, 1]) rect(g, x + d, y - 3, 2, 1, C.black);
  rect(g, x + 6, y - 3, 2, 1, C.green);
}

/** A record seen face on, used for the sun on the title and the sleeves on the career screen. */
export function record(g: G, x: number, y: number, r: number, color: string, turn: number, o = { vinyl: C.black, groove: '#2f2b5c' }): void {
  disc(g, x, y, r, o.vinyl);
  for (const k of [0.86, 0.7, 0.54]) {
    const R = r * k;
    if (r * 0.16 < 2) break;
    disc(g, x, y, R, o.groove);
    disc(g, x, y, R - 1, o.vinyl);
  }
  const a = (Math.floor(turn * 16) / 16) * Math.PI * 2;
  for (const side of [0, Math.PI]) {
    for (let d = r * 0.45; d < r * 0.92; d += 1) {
      const w = Math.max(1, d * 0.16);
      rect(g, x + Math.cos(a + side) * d - w / 2, y + Math.sin(a + side) * d - w / 2, w, w, o.groove);
    }
  }
  disc(g, x, y, r * 0.38, color);
  const dot = Math.max(1, Math.round(r * 0.1));
  rect(g, x + Math.cos(a) * r * 0.22 - dot / 2, y + Math.sin(a) * r * 0.22 - dot / 2, dot, dot, C.white);
  disc(g, x, y, Math.max(1, r * 0.06), o.vinyl);
}

/** The sun as a record: bands of light from cream to orange, grooves cut round it, and a label in the middle. */
export function sunRecord(g: G, x: number, y: number, r: number, turn: number): void {
  const bands = ['#fff8dc', '#fff0b8', '#ffe48c', '#ffd35c', '#ffbd48', '#ffa23e', '#ff863e'];
  const img = once(`sun${r}`, () => {
    const c = document.createElement('canvas');
    c.width = c.height = r * 2 + 2;
    const s = c.getContext('2d')!;
    for (let dy = -r; dy < r; dy++) {
      const half = Math.sqrt(r * r - (dy + 0.5) ** 2);
      const at = ((dy + r) / (2 * r)) * bands.length;
      const k = Math.floor(at);
      rect(s, r - half, r + dy, half * 2, 1, bands[k]!);
      // Each band breaks into streaks where it meets the next.
      if (k + 1 < bands.length && at - k > 0.6) for (let i = 0; i < 5; i++) {
        const long = noise(dy * 7 + i) * r * 0.5 * (at - k);
        const sx = (noise(dy * 3 + i + 50) * 2 - 1) * half;
        rect(s, r + Math.max(-half, Math.min(half - long, sx)), r + dy, long, 1, bands[k + 1]!);
      }
    }
    for (let q = r * 0.46; q < r - 2; q += Math.max(4, r * 0.075)) {
      for (let i = 0; i < q * 7; i++) {
        const a = (i / (q * 7)) * Math.PI * 2;
        const dy = Math.sin(a) * q;
        rect(s, r + Math.cos(a) * q, r + dy, 1, 1, bands[Math.min(6, Math.floor(((dy + r) / (2 * r)) * 7) + 2)]!);
      }
    }
    return c;
  });
  g.drawImage(img, Math.round(x) - r, Math.round(y) - r);
  // Light catches the grooves as it spins.
  const a = (Math.floor(turn * 24) / 24) * Math.PI * 2;
  for (const side of [0, Math.PI]) for (let q = r * 0.46; q < r - 2; q += Math.max(4, r * 0.075)) {
    for (let k = -0.1; k <= 0.1; k += 0.5 / q) rect(g, x + Math.cos(a + side + k) * q, y + Math.sin(a + side + k) * q, 1, 1, '#fffdf0');
  }
  for (const [k, c] of [[0.4, '#a92c4c'], [0.385, '#e8475a'], [0.3, '#ff7a6a'], [0.285, '#e8475a'], [0.12, '#a92c4c'], [0.1, '#ffe48c']] as const) disc(g, x, y, r * k, c);
  for (let i = 0; i < 8; i++) {
    const b = a + (i / 8) * Math.PI * 2;
    const dot = Math.max(1, Math.round(r * 0.03));
    rect(g, x + Math.cos(b) * r * 0.21 - dot / 2, y + Math.sin(b) * r * 0.21 - dot / 2, dot, dot, '#ffc0a0');
  }
}

/** A whole sunset: the sky down to the sea at `hy`, with the sun on the horizon if `sun` says where. */
export function sunset(g: G, x: number, y: number, w: number, h: number, hy: number, o: SkyOptions = {}): void {
  drawSky(g, x, y, w, hy, o);
  drawSea(g, x, hy, w, y + h - hy, { night: o.night, glow: o.sun, size: o.size });
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

export class Confetti {
  private bits: Bit[] = [];

  burst(w: number, h: number, count: number): void {
    const colors = [C.a, C.b, C.gold, C.white, C.pink, C.green];
    for (let i = 0; i < count; i++) {
      const left = i % 2 === 0;
      this.bits.push({
        x: left ? 0 : w,
        y: h * 0.75,
        vx: (left ? 1 : -1) * w * (0.1 + Math.random() * 0.75),
        vy: -h * (0.7 + Math.random() * 0.9),
        color: colors[i % colors.length]!,
        size: Math.random() < 0.6 ? 2 : 3,
      });
    }
  }

  update(dt: number, h: number): void {
    for (const b of this.bits) {
      b.vx *= Math.exp(-1.3 * dt);
      b.vy = Math.min(b.vy + h * 1.6 * dt, h * 0.28);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.bits = this.bits.filter((b) => b.y < h + 5);
  }

  draw(g: G): void {
    // Flat, then edge on, as it tumbles.
    for (const b of this.bits) rect(g, b.x, b.y, b.size, Math.floor(b.y / 5) % 2 ? 1 : b.size, b.color);
  }
}
