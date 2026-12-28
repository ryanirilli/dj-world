import { drawCrowd } from '../../art/crowd';
import { NEON } from '../../art/palette';
import { blend } from '../../art/raster';
import { turn } from '../../art/sky';
import { frac, noise, pulse } from '../../core/math';
import { C, disc, dither, type G, rect } from '../../ui/pixels';
import { MARGIN } from './layers';
import type { Show } from './scenes/Scene';

/** Rows of dancers from edge to edge, and past them. */
export function crowd(g: G, w: number, o: Omit<Parameters<typeof drawCrowd>[1], 'width'>): void {
  g.save();
  g.translate(-MARGIN, 0);
  drawCrowd(g, { ...o, width: w + MARGIN * 2 });
  g.restore();
}

/** Lights of the stage behind us, out of focus: discs with a brighter rim, that swell with the beat. */
export function lights(s: Show, bottom: number, size: number): void {
  const { g, w, beat, night } = s;
  const back = turn(['#c8607a', '#6a3a80', '#262c66'], night);
  const n = 10;
  for (let i = 0; i < n; i++) {
    // Spread out, so that they hardly touch.
    const x = ((i + 0.2 + noise(i) * 0.6) / n) * (w + 40) - 20;
    const y = ((i % 3) + 0.1 + noise(i + 40) * 0.6) * bottom * 0.3;
    const on = pulse(beat + i * 0.25);
    const r = size * (0.4 + noise(i + 7) * 0.8) * (0.85 + on * 0.3);
    const c = NEON[i % NEON.length]!;
    const hot = on > 0.4 && s.power > 0.5 ? 0.28 : 0;
    disc(g, x, y, r + 1, blend(back, c, 0.62 + hot));
    disc(g, x, y, r - 1, blend(back, c, 0.38 + hot));
  }
}

/** Beams that sweep over the crowd from above the camera: a bright core in a cone of haze. They fan out and never cross. */
export function sweeps(s: Show, y: number, reach: number): void {
  const { g, w, beat, power } = s;
  const n = 4;
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    const a = ((i + 0.5) / n - 0.5) * 1.3 + Math.sin(beat * 0.4) * 0.12;
    const color = NEON[(i + Math.floor(beat / 4)) % NEON.length]!;
    g.fillStyle = dither(g, color, power > 0.7 ? 2 : 4);
    for (let d = 0; d < reach; d++) {
      const half = 1 + d * 0.045;
      g.fillRect(Math.round(x + Math.tan(a) * d - half), Math.round(y + d), Math.round(half * 2), 1);
    }
    g.fillStyle = color;
    for (let d = 0; d < reach; d += power > 0.7 ? 1 : 2) g.fillRect(Math.round(x + Math.tan(a) * d), Math.round(y + d), 1, 1);
  }
}

/** Confetti that never stops. Every flake wraps back to the top. */
export function snowfall(s: Show, count: number, big: number): void {
  const { g, w, h, time } = s;
  for (let i = 0; i < count; i++) {
    const near = noise(i + 300);
    const size = near > 0.75 ? big + 1 : near > 0.3 ? big : Math.max(1, big - 1);
    const y = ((noise(i) * (h + 20) + time * (22 + near * 34)) % (h + 20)) - 10;
    const x = frac(noise(i + 150) + (Math.sin(time * (0.7 + near) + i) * 7) / w + time * 0.008) * (w + 10) - 5;
    const flat = Math.floor(time * (4 + near * 5) + i) % 3;
    rect(g, x, y, flat === 1 ? Math.max(1, size - 1) : size, flat ? size : 1, NEON[i % NEON.length]!);
  }
}

/**
 * A blast of fire from a nozzle at (x, y). It fans out as it climbs and breaks into jagged tongues.
 * `t` is how hard it burns.
 */
export function blaze(s: Show, x: number, y: number, tall: number, wide: number, t: number): void {
  if (t <= 0.03) return;
  const { g, time } = s;
  const top = tall * Math.min(1, t * 1.25);
  // Only as many shapes a second as an old console would have.
  const tick = Math.floor(time * 16);
  const row = Math.max(2, Math.round(wide / 14));
  for (const [k, color] of [[1, C.red], [0.74, C.a], [0.5, C.gold], [0.24, C.white]] as const) {
    for (let i = 0; i < 5; i++) {
      // The middle tongue is the longest, and each one leaps to a new height every frame.
      const off = (i - 2) / 2;
      const height = top * (1 - Math.abs(off) * 0.38) * (0.74 + noise(i * 7 + tick) * 0.26) * (0.3 + k * 0.7);
      const barb = wide * (0.62 + noise(i + 31) * 0.3);
      const slide = tick * barb * 0.37 + i * barb * 0.4;
      for (let d = 0; d < height; d += row) {
        const v = d / height;
        const reach = d / top;
        // Teeth that point up: wide at the bottom, closing to nothing, then wide again.
        const tooth = 1 - frac((d - slide) / barb);
        const body = Math.min(1, 0.3 + reach * 3.2) * (1 - v ** 1.6);
        const r = Math.round(wide * 0.3 * k * body * (0.5 + tooth * 0.95));
        const cx = x + off * wide * 0.62 * Math.min(1, reach * 1.7) * (0.6 + k * 0.4) + (Math.floor(d / barb + tick) % 2 ? 1 : -1) * wide * 0.05 * v;
        if (r > 0) rect(g, cx - r, y - d - row, r * 2, row, color);
      }
    }
  }
  // Sparks thrown clear of it.
  for (let i = 0; i < 9; i++) {
    const life = frac(tick / 14 + noise(i));
    rect(g, x + (noise(i + 20) - 0.5) * wide * 3.4 * life, y - top * (0.45 + life * 0.7), 2, 2, i % 2 ? C.gold : C.a);
  }
}

/**
 * A bank of fog lying on `floor`, rolling sideways: thin at the top, thick at the bottom. `way` is the
 * direction and speed, `tall` how high it gets.
 */
export function fog(s: Show, floor: number, tall: number, way: number, color: string): void {
  const { g, w, time } = s;
  const gap = tall * 1.1;
  const n = Math.ceil((w + MARGIN * 2 + tall * 4) / gap);
  const span = n * gap;
  const puffs = Array.from({ length: n }, (_, i) => {
    const seed = i + (way > 0 ? 0 : 50);
    return {
      x: frac((i * gap + time * way) / span) * span - MARGIN - tall * 2,
      y: floor - tall * (0.1 + 0.22 * noise(seed) + 0.07 * Math.sin(time * 0.9 + seed * 2)),
      r: tall * (0.44 + noise(seed + 9) * 0.26),
    };
  });
  // Long and low, more like a drift than a cloud.
  const drift = (x: number, y: number, r: number, stretch: number, fill: string | CanvasPattern) => {
    for (let d = -Math.round(r); d <= r; d++) {
      const half = Math.sqrt(Math.max(0, r * r - d * d)) * stretch;
      rect(g, x - half, y + d, half * 2, 1, fill);
    }
  };
  // All the thin edges first, so no puff cuts a hole in the next.
  for (const p of puffs) drift(p.x, p.y, p.r * 1.3, 1.9, dither(g, color, 4));
  for (const p of puffs) drift(p.x, p.y + p.r * 0.35, p.r, 2.1, dither(g, color));
  for (const p of puffs) drift(p.x, p.y + p.r * 0.85, p.r * 0.55, 3, color);
}
