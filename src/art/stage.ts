import { cycle, noise } from '../core/math';
import type { Rect } from '../core/View';
import { box, C, disc, dither, type G, rect } from '../ui/pixels';
import { INK } from './palette';
import { blend, fill } from './raster';

/** What stages are built from, indoors and out. */

/** Where things are on a stage: beams come from the truss above, the floor below and the booth in the middle. */
export interface Stage {
  area: Rect;
  /** Where the DJ stands. */
  booth: number;
  /** Height of the lamps on the truss. */
  truss: number;
}

/** A roof truss along the top, drawn as steel tubes with light on them. */
export function truss(g: G, x: number, y: number, w: number): void {
  rect(g, x, y - 8, w, 11, INK);
  for (let i = 0; i < w; i += 9) {
    for (let d = 0; d < 8; d++) {
      rect(g, x + i + d, y - 6 + d * 0.8, 1, 1, '#6d68a4');
      rect(g, x + i + d, y + 0.5 - d * 0.8, 1, 1, '#544f8a');
    }
    rect(g, x + i, y - 7, 1, 9, '#7d78b4');
  }
  for (const [d, c] of [[-8, '#c9c2ec'], [-7, '#7d78b4'], [1, '#a49dd0'], [2, '#544f8a']] as const) rect(g, x, y + d, w, 1, c);
}

export function tower(g: G, x: number, y: number, h: number): void {
  rect(g, x, y, 9, h, INK);
  for (let d = 0; d < h; d += 7) {
    for (let k = 0; k < 7; k++) {
      rect(g, x + 1 + k, y + d + k, 1, 1, '#6d68a4');
      rect(g, x + 7 - k, y + d + k, 1, 1, '#544f8a');
    }
    rect(g, x + 1, y + d, 7, 1, '#7d78b4');
  }
  rect(g, x, y, 1, h, '#c9c2ec');
  rect(g, x + 8, y, 1, h, '#544f8a');
}

/** Speakers stacked from `floor` up to `top`, facing us. */
export function stack(g: G, x: number, floor: number, top: number, w: number, trim = '#b79af0'): void {
  const each = Math.round(w * 1.24);
  for (let y = floor - each; y >= top; y -= each) {
    box(g, x, y, w, each, '#37315f', INK);
    rect(g, x + 1, y + 1, w - 2, 1, '#6d68a4');
    rect(g, x + 1, y + 1, 1, each - 2, '#544f8a');
    // Grille cloth.
    for (let d = 3; d < each - 2; d += 2) rect(g, x + 3 + ((d >> 1) & 1), y + d, w - 6, 1, dither(g, '#2a2450'));
    const cx = x + w / 2;
    disc(g, cx, y + each * 0.25, w * 0.17, INK);
    disc(g, cx, y + each * 0.25, w * 0.1, '#8d88b8');
    const wy = y + each * 0.64;
    disc(g, cx, wy, w * 0.36, trim);
    disc(g, cx, wy, w * 0.36 - 1, INK);
    disc(g, cx, wy, w * 0.27, '#4f4884');
    disc(g, cx, wy, w * 0.19, '#37315f');
    disc(g, cx, wy, w * 0.09, trim);
    for (const sx of [2, w - 3]) for (const sy of [2, each - 3]) rect(g, x + sx, y + sy, 1, 1, '#c9c2ec');
  }
}

/** A hung array of speakers, curving in at the foot. */
export function array(g: G, x: number, y: number, n: number, side: number): void {
  rect(g, x + 9, y - 12, 2, 12, INK);
  for (let i = 0; i < n; i++) {
    const dx = Math.round(side * i * i * 0.35);
    box(g, x + dx, y + i * 10, 21, 10, '#37315f', INK);
    rect(g, x + dx + 1, y + i * 10 + 1, 19, 1, '#8d88b8');
    for (const cx of [6, 15]) {
      disc(g, x + dx + cx, y + i * 10 + 5.5, 3, INK);
      disc(g, x + dx + cx, y + i * 10 + 5.5, 1.4, '#6d68a4');
    }
  }
}

/** A lamp head on the truss, turned by `a`, with a soft cone of light when it is on. */
export function spot(g: G, x: number, y: number, a: number, color: string | null, reach: number, thin = true): void {
  if (color) {
    g.fillStyle = dither(g, color, thin ? 4 : 2);
    for (let d = 5; d < reach; d++) {
      const half = 1 + d * 0.11;
      g.fillRect(Math.round(x + Math.tan(a) * d - half), y + d, Math.round(half * 2), 1);
    }
  }
  box(g, x - 4, y - 1, 8, 4, '#544f8a', INK);
  box(g, x - 3 + Math.round(a * 3), y + 2, 7, 6, '#37315f', INK);
  rect(g, x - 1 + Math.round(a * 5), y + 6, 3, 2, color ? blend(color, '#ffffff', 0.6) : '#6d68a4');
}

/** The front of the stage: a deck with an edge of light, panels and floor wedges. */
export function deckFront(g: G, x: number, y: number, w: number, h: number): void {
  rect(g, x, y, w, h, '#201b42');
  rect(g, x, y, w, 3, '#4f4884');
  rect(g, x, y, w, 1, '#a49dd0');
  rect(g, x, y + 3, w, 1, INK);
  for (let i = 0; i < w; i += 32) {
    rect(g, x + i, y + 4, 1, h, INK);
    rect(g, x + i + 1, y + 4, 1, h, '#37315f');
  }
}
export function wedge(g: G, x: number, y: number): void {
  box(g, x - 9, y - 8, 18, 8, '#37315f', INK);
  rect(g, x - 7, y - 7, 14, 1, '#6d68a4');
  for (let d = 0; d < 3; d++) rect(g, x - 7 + (d & 1), y - 5 + d, 13, 1, dither(g, '#17122b'));
}

/** The DJ's table, with a pattern of lights on its face. */
export function table(g: G, cx: number, y: number, beat: number, colors: readonly string[]): void {
  box(g, cx - 64, y, 128, 40, '#1b1640', INK);
  rect(g, cx - 63, y + 1, 126, 2, '#8d88b8');
  const n = Math.floor(beat);
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 20; i++) {
      const d = Math.abs(i - 9.5) + row * 1.5;
      const c = cycle(colors, Math.floor(d / 2.5) - n);
      rect(g, cx - 60 + i * 6, y + 6 + row * 6, 4, 4, blend(c, '#1b1640', 0.15 + row * 0.13));
    }
}

/** A mirror ball, and the light it throws about. */
export function mirrorBall(g: G, x: number, y: number, r: number, beat: number): void {
  rect(g, x, y - r - 14, 1, 14, '#8d88b8');
  disc(g, x, y, r + 1, INK);
  disc(g, x, y, r, '#7d78b4');
  for (let j = -r + 1; j < r; j += 3) {
    const half = Math.sqrt(Math.max(0, r * r - j * j));
    for (let i = -4; i <= 4; i++) {
      const u = Math.sin((i / 4) * 1.4);
      const lit = noise(i * 7 + j * 3 + Math.floor(beat * 2)) > 0.55;
      if (Math.abs(u * half) < half - 0.5) rect(g, x + u * half - 1, y + j, 2, 2, lit ? '#ffffff' : i < 0 ? '#c9c2ec' : '#544f8a');
    }
  }
}

/** The bar down the side of a club: bottles on lit shelves. (x, y) is its bottom left. */
export function bar(g: G, x: number, y: number, w: number, tall: number): void {
  box(g, x, y - tall, w, tall - 14, '#2a1c4c', C.pink);
  for (let row = 0, sy = y - tall + 17; sy < y - 16; row++, sy += 16) {
    rect(g, x + 2, sy - 13, w - 4, 13, row % 2 ? '#5c2f74' : '#6e3470');
    for (let i = 0; i < (w - 8) / 6; i++) {
      const c = ['#4ad8a8', '#ffb03c', '#ff77a8', '#8fd8ff', '#f4e8c8', '#c4504c'][Math.floor(noise(i + row * 13) * 6)]!;
      const bh = 7 + Math.floor(noise(i + row * 31) * 4);
      const bx = x + 4 + i * 6;
      rect(g, bx, sy - bh + 3, 4, bh - 3, c);
      rect(g, bx + 1, sy - bh, 2, 3, blend(c, INK, 0.3));
      rect(g, bx, sy - bh + 3, 1, bh - 3, blend(c, '#ffffff', 0.55));
    }
    rect(g, x + 2, sy, w - 4, 1, '#ffb8d4');
    rect(g, x + 2, sy + 1, w - 4, 2, '#17122b');
  }
  box(g, x - 3, y - 15, w + 6, 15, '#7a3f52', INK);
  rect(g, x - 2, y - 14, w + 4, 2, '#e0986a');
  for (let i = 3; i < w; i += 9) rect(g, x + i, y - 10, 1, 9, '#5c2b3c');
}

/** A Ferris wheel in the distance, its lights running round. */
export function wheel(g: G, x: number, y: number, r: number, beat: number, still: boolean): void {
  if (still) {
    for (const s of [-1, 1]) for (let d = 0; d < r * 1.25; d++) rect(g, x + s * d * 0.42, y + d, 2, 1, '#2c2258');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (let d = 0; d < r; d += 1) rect(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 1, 1, '#40347a');
    }
    for (let i = 0; i < r * 7; i++) {
      const a = (i / (r * 7)) * Math.PI * 2;
      rect(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1, 1, '#5a4c9c');
    }
    return;
  }
  const spin = Math.floor(beat * 2) * 0.035;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + spin;
    const on = (i + Math.floor(beat * 2)) % 3;
    rect(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 2, 2, [C.gold, C.pink, C.b][on]!);
    if (i % 3 === 0) box(g, x + Math.cos(a) * r - 2, y + Math.sin(a) * r + 2, 5, 4, ['#f07c3e', '#2f9c98', '#e8475a', '#f2b53c'][(i / 3) % 4]!, INK);
  }
  disc(g, x, y, 3, '#ffe9a0');
}

/** Jets of fire along the front of the stage. `power` runs from 1 down to 0 after each beat. */
export function flames(g: G, s: Stage, power: number, tall: number): void {
  if (power <= 0.05) return;
  const n = s.area.w > 300 ? 6 : 4;
  const tick = Math.floor(power * 9);
  for (let i = 0; i < n; i++) {
    const x = Math.round(s.area.x + ((i + 0.5) * s.area.w) / n);
    if (Math.abs(x - s.area.w / 2) < 34) continue;
    // Tongues of different heights, hottest in the middle, that jump as they burn.
    for (const [k, c] of [[1, C.red], [0.76, C.a], [0.52, C.gold], [0.26, C.white]] as const) {
      for (let t = -2; t <= 2; t++) {
        const h = tall * power * k * (1 - Math.abs(t) * 0.2) * (0.72 + noise(i * 9 + t + tick * 3) * 0.32);
        const tx = x + t * 3.4 * k;
        const lean = (noise(i + t + tick) - 0.5) * 7;
        fill(g, [
          [tx - 3.6 * k - 1, s.booth],
          [tx - 4.4 * k, s.booth - h * 0.36],
          [tx + lean, s.booth - h],
          [tx + 4.4 * k, s.booth - h * 0.3],
          [tx + 3.6 * k + 1, s.booth],
        ], c);
      }
    }
    for (let k = 0; k < 4; k++)
      rect(g, x + (noise(k + tick * 5 + i) - 0.5) * 22, s.booth - tall * power * (0.6 + noise(k + tick) * 0.6), 2, 2, k % 2 ? C.gold : C.a);
    box(g, x - 5, s.booth - 3, 10, 5, '#544f8a', INK);
  }
}
