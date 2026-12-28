import { noise } from '../core/math';
import { clipped, disc, type G, rect } from '../ui/pixels';
import { blend, fill, type P } from './raster';

/** The sky over the whole game, from sunset (0) through dusk to night (1), with the clouds, sea and rocks that go with it. */

const RAMPS = [
  ['#4a55a2', '#6f529f', '#a45292', '#d25c7e', '#ef7a62', '#fba55c', '#ffd07c'],
  ['#1f2262', '#33297a', '#54338c', '#823e92', '#b04f8c', '#d86c80', '#f2987a'],
  ['#0c0f36', '#121746', '#1a2059', '#252b6d', '#32367c', '#423f88', '#564b92'],
];
/** One colour going through three as night falls: at sunset, at dusk and in the dark. `night` runs from 0 to 1. */
export const turn = ([sunset, dusk, dark]: readonly [string, string, string], night: number): string =>
  night < 0.5 ? blend(sunset, dusk, night * 2) : blend(dusk, dark, night * 2 - 1);

/** The colours of the sky, top to horizon. */
const skyRamp = (night: number): string[] => RAMPS[0]!.map((c, i) => turn([c, RAMPS[1]![i]!, RAMPS[2]![i]!], night));

export interface SkyOptions {
  night?: number;
  /** Where the sun goes down, across the picture from 0 to 1, and how big it is. Leave out for no sun. */
  sun?: number;
  size?: number;
  /** How far down the sun is: 0 stands on the horizon, 1 is gone. */
  sunk?: number;
  moon?: number;
  moonY?: number;
  /** 0 for a clear sky. */
  clouds?: number;
  seed?: number;
  /** Other colours for the sky, top to horizon, and for its clouds. */
  ramp?: readonly string[];
  puff?: readonly [lit: string, body: string, deep: string];
}

/** Fills `w` by the height down to the horizon `hy`, in bands that break into streaks where they meet. */
export function drawSky(g: G, x: number, y: number, w: number, hy: number, o: SkyOptions = {}): void {
  const { night = 0, seed = 1, clouds = 1 } = o;
  const ramp = o.ramp ?? skyRamp(night);
  const tall = hy - y;
  clipped(g, { x, y, w, h: tall }, () => {
    // The warm bands are the thin ones, low down.
    const stops = [0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.91, 1];
    ramp.forEach((c, i) => rect(g, x, y + tall * stops[i]!, w, tall * (stops[i + 1]! - stops[i]!) + 2, c));
    // A small patch of sky, like the one in a window, stays plain.
    if (w > 60) {
      for (let i = 1; i < ramp.length; i++) {
        const at = y + tall * stops[i]!;
        const reach = tall * 0.055;
        for (let k = 0; k < w / 15; k++) {
          const n = seed * 31 + i * 97 + k;
          const long = 5 + noise(n) ** 2 * w * 0.3;
          const off = (noise(n + 0.3) - 0.5) * 2;
          const cy = at + Math.sign(off) * off * off * reach * 2;
          rect(g, x + noise(n + 0.6) * (w + long) - long, cy, long, noise(n + 0.8) > 0.7 && tall > 90 ? 2 : 1, off < 0 ? ramp[i]! : ramp[i - 1]!);
        }
      }
    }
    if (night > 0.35) stars(g, x, y, w, tall * 0.75, (night - 0.35) / 0.65, seed);
    if (o.sun !== undefined && (o.sunk ?? 0) < 1) drawSun(g, x + w * o.sun, hy, o.size ?? Math.min(w, tall) * 0.24, o.sunk ?? 0, ramp);
    const moonTop = o.moonY ?? y + tall * 0.3;
    if (o.moon !== undefined && night > 0.5) {
      const r = moonSize(w, tall);
      const up = Math.min(1, (night - 0.5) / 0.4);
      drawMoon(g, x + w * o.moon, hy + r + (moonTop - hy - r) * up, r, ramp);
    }
    if (clouds && w > 60) {
      const lit = o.puff?.[0] ?? turn(['#ffe3b0', '#ffb59c', '#6d6cb8'], night);
      const body = o.puff?.[1] ?? turn(['#f08f9a', '#a8568f', '#373b86'], night);
      const deep = o.puff?.[2] ?? turn(['#b0628f', '#6a3c80', '#262a68'], night);
      const count = Math.round((2 + w / 90) * clouds);
      for (let i = 0; i < count; i++) {
        const n = seed * 13 + i * 7;
        const low = noise(n + 1);
        const wide = (0.75 - low * 0.35) * Math.min(150, 46 + w * 0.22) * (0.6 + noise(n + 2) * 0.7);
        const cx = x + ((i + 0.2 + noise(n) * 0.7) / count) * w;
        const cy = y + tall * (0.14 + low * 0.62);
        // None where the moon will come up.
        const r = moonSize(w, tall) * 1.6;
        if (o.moon !== undefined && Math.abs(cx - x - w * o.moon) < wide * 0.75 + r && cy > moonTop - r && cy - wide * 0.3 < moonTop + r) continue;
        const t = low * 0.35;
        cloud(g, cx, cy, wide, n, [blend(lit, ramp[5]!, t), blend(body, ramp[4]!, t), blend(deep, ramp[3]!, t)]);
      }
    }
  });
}

const moonSize = (w: number, tall: number): number => Math.max(6, Math.min(w, tall) * 0.055);

function stars(g: G, x: number, y: number, w: number, tall: number, t: number, seed: number): void {
  const n = Math.round(((w * tall) / 420) * t);
  for (let i = 0; i < n; i++) {
    const sx = x + noise(i + seed) * w;
    const sy = y + noise(i + seed + 0.5) ** 1.4 * tall;
    const c = i % 5 === 0 ? '#fff4e0' : i % 3 ? '#7f86cc' : '#c0b8f0';
    rect(g, sx, sy, 1, 1, c);
    if (i % 23 === 0) {
      rect(g, sx - 1, sy, 3, 1, '#c0b8f0');
      rect(g, sx, sy - 1, 1, 3, '#c0b8f0');
      rect(g, sx, sy, 1, 1, '#ffffff');
    }
  }
}

/** A sun in layers inside two rings of haze, whose foot dissolves in lines. */
function drawSun(g: G, x: number, hy: number, r: number, sunk: number, ramp: readonly string[]): void {
  const y = hy - r * 0.62 + sunk * r * 1.75;
  const hot = Math.max(0, 1 - sunk);
  const rings: [number, string][] = [
    [1.5, blend(ramp[5]!, '#ffb45c', 0.35 * hot)],
    [1.24, blend(ramp[6]!, '#ffd98a', 0.5 * hot)],
    [1, blend('#ff9a6a', '#ffeaa0', hot)],
    [0.8, blend('#ffb47a', '#fff6cc', hot)],
    [0.55, blend('#ffc88a', '#fffdf0', hot)],
  ];
  rings.forEach(([k, c]) => {
    const R = r * k;
    for (let d = -Math.round(R); d <= R; d++) {
      const half = Math.sqrt(Math.max(0, R * R - d * d));
      rect(g, x - half, y + d, half * 2, 1, c);
    }
  });
  // Bands of sky cut through the lower half, thicker towards the horizon.
  for (let i = 0; i < 6; i++) {
    const ly = y + r * (0.12 + i * 0.13);
    rect(g, x - r * 1.05, ly, r * 2.1, Math.max(1, Math.round(i * 0.5 * Math.min(1, r / 34))), ramp[Math.min(6, 4 + (i >> 1))]!);
  }
}

function drawMoon(g: G, x: number, y: number, r: number, ramp: readonly string[]): void {
  disc(g, x, y, r * 1.45, blend(ramp[2]!, '#8f8ad8', 0.28));
  disc(g, x, y, r, '#fff6df');
  disc(g, x + r * 0.16, y + r * 0.16, r * 0.84, '#efe0cf');
  disc(g, x - r * 0.06, y - r * 0.06, r * 0.8, '#fff6df');
  for (const [dx, dy, k] of [[-0.35, -0.2, 0.2], [0.25, 0.3, 0.26], [0.3, -0.35, 0.13], [-0.2, 0.42, 0.12]] as const) {
    disc(g, x + dx * r, y + dy * r, Math.max(1, r * k), '#e2cdc4');
  }
}

/** A heap of cloud on a flat base, lit along the top, with a wisp trailing off each end. */
export function cloud(g: G, x: number, y: number, wide: number, seed: number, [lit, body, deep]: readonly [string, string, string]): void {
  const heaps = Math.max(3, Math.round(wide / 13));
  const puffs = Array.from({ length: heaps }, (_, i) => {
    const t = (i + 0.5) / heaps;
    const arch = Math.sin(t * Math.PI);
    return {
      x: x + (t - 0.5) * wide * 0.8,
      r: Math.max(3, wide * (0.07 + arch * 0.1) * (0.7 + noise(seed + i) * 0.7)),
      y: y - arch * wide * 0.05 * noise(seed + i + 9),
    };
  });
  const step = Math.max(1, Math.round(wide / 45));
  clipped(g, { x: x - wide, y: y - wide, w: wide * 2, h: wide + 1 }, () => {
    const heap = (dx: number, dy: number, k: number, c: string) => puffs.forEach((p) => disc(g, p.x + dx, p.y + dy, p.r * k, c));
    heap(0, 0, 1, lit);
    heap(step, step * 2, 0.98, body);
    heap(step * 2, step * 6, 0.94, deep);
  });
  // Its flat foot, and the wisps.
  rect(g, x - wide * 0.52, y, wide * 1.04, step, body);
  rect(g, x - wide * 0.4, y + step, wide * 0.9, step, deep);
  for (let i = 0; i < 2; i++) {
    const side = i % 2 ? 1 : -1;
    const long = wide * (0.14 + noise(seed + i * 3) * 0.3);
    const wx = x + side * wide * (0.4 + noise(seed + i * 5) * 0.28);
    rect(g, wx - long / 2, y + (i ? 2 : -1) * step, long, step, body);
  }
}

/** The sea below the horizon, with the light of whatever stands over it. `glow` is where, from 0 to 1. */
export function drawSea(g: G, x: number, hy: number, w: number, h: number, o: { night?: number; glow?: number; size?: number; seed?: number } = {}): void {
  const { night = 0, glow, seed = 3 } = o;
  const ramp = skyRamp(night);
  const far = turn(['#b0628c', '#5a3f86', '#232a68'], night);
  const near = turn(['#34397f', '#1f2560', '#0c1238'], night);
  const bands = 7;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const top = hy + h * t ** 1.7 * 0.8;
    rect(g, x, top, w, h - (top - hy), blend(far, near, t));
  }
  rect(g, x, hy, w, 1, ramp[6]!);
  const n = (w * Math.min(h, 90)) / 70;
  for (let i = 0; i < n; i++) {
    const t = noise(i + seed) ** 1.5;
    const long = 2 + t * 13;
    rect(g, x + noise(i + seed + 0.4) * w - long / 2, hy + 2 + t * Math.min(h, 110), long, 1,
      i % 3 ? blend(far, ramp[5]!, 0.35 * (1 - t)) : blend(near, far, 0.7));
  }
  if (glow === undefined) return;
  const size = o.size ?? w * 0.12;
  const light = turn(['#ffe6a6', '#ffb088', '#d8d0f4'], night);
  for (let d = 1; d < Math.min(h, size * 3.2); d += d > 24 ? 3 : 2) {
    const t = d / (size * 3.2);
    const half = size * (0.95 - t * 0.55) * (0.55 + noise(d + seed) * 0.6);
    const off = (noise(d + seed + 7) - 0.5) * size * 0.35;
    rect(g, x + w * glow - half + off, hy + d, half * 2, d > 24 ? 2 : 1, t < 0.35 ? light : blend(light, ramp[4]!, 0.5));
  }
}

/** Es Vedrà, the rock off Ibiza's coast, with the light on one face. (x, y) is its left foot. */
export function rock(g: G, x: number, y: number, w: number, tone: readonly [lit: string, body: string, deep: string]): void {
  const crest = [0, 0.07, 0.12, 0.24, 0.3, 0.52, 0.56, 0.8, 0.88, 1, 0.9, 0.72, 0.76, 0.55, 0.48, 0.3, 0.2, 0.22, 0.1, 0.05, 0];
  const tall = w * 0.52;
  const at = (i: number): P => [x + (i / (crest.length - 1)) * w, y - crest[i]! * tall];
  const line = crest.map((_, i) => at(i));
  fill(g, line, tone[1]);
  // Ridges run down from each peak: one side in the light, the other in shade.
  for (let i = 1; i < crest.length - 1; i++) {
    const [px, py] = at(i);
    if (crest[i]! < 0.1) continue;
    const [nx, ny] = at(i + 1);
    fill(g, [[px, py], [nx, ny], [nx + w * 0.03, y], [px + w * 0.02, y - (y - py) * 0.12]], i % 2 ? tone[2] : tone[1]);
    if (i % 2) fill(g, [[px, py], [px + w * 0.012 + 1, py + tall * 0.05], [px - w * 0.02, y - (y - py) * 0.4], [px - w * 0.03, py + (y - py) * 0.5]], tone[0]);
  }
  rect(g, x + w * 0.06, y - 1, w * 0.88, 1, tone[2]);
}

/** What a rock on the horizon looks like at this hour. */
export const rockTone = (night: number): [string, string, string] => [
  turn(['#f09a86', '#a85a8c', '#4a4c92'], night),
  turn(['#a8587c', '#5c3a78', '#2a2c66'], night),
  turn(['#7a4274', '#3f2b64', '#1c1d4c'], night),
];

/** A palm, its fronds lit from above. (x, y) is its foot. */
export function drawPalm(g: G, x: number, y: number, h: number, o: { flip?: boolean; dark?: string; lit?: string; seed?: number } = {}): void {
  const { flip = false, dark = '#1a1436', lit = '#3a2f66', seed = 1 } = o;
  const f = flip ? -1 : 1;
  const wide = Math.max(2, Math.round(h * 0.035));
  const bend = (i: number) => f * (i / h) ** 1.8 * h * 0.2;
  for (let i = 0; i < h; i++) {
    const w = wide + (i < h * 0.08 ? Math.round((h * 0.08 - i) * 0.35) : 0) + (i % 5 === 0 ? 1 : 0);
    rect(g, x + bend(i) - w / 2, y - i, w, 1, dark);
    if (i % 5 < 3) rect(g, x + bend(i) - w / 2 + (flip ? w - 1 : 0), y - i, 1, 1, lit);
  }
  const tx = x + bend(h);
  const ty = y - h;
  const len = h * 0.42;
  const fronds = 8;
  for (let k = 0; k < fronds; k++) {
    const a = -Math.PI * (0.06 + (0.88 * k) / (fronds - 1)) + (noise(seed + k) - 0.5) * 0.2;
    const L = len * (0.8 + noise(seed + k + 5) * 0.35);
    const n = Math.ceil(L);
    let px = tx;
    let py = ty;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      px += Math.cos(a) * (1.05 - t * 0.2);
      py += Math.sin(a) * (1 - t * 0.7) * 0.8 + t * t * 1.25;
      // One leaf, widest near the middle, with a few notches along its lower edge.
      const hang = Math.sin(Math.min(1, t * 0.94 + 0.1) * Math.PI) * h * 0.055 + 1;
      rect(g, px, py, 1, hang * (1 - (i % 4) * 0.13), dark);
      rect(g, px, py - 1, 1, 1, k > 1 && k < 7 ? lit : dark);
    }
  }
}
