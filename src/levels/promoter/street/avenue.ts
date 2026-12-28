import { INK } from '../../../art/palette';
import { blend, fill } from '../../../art/raster';
import { clamp, noise } from '../../../core/math';
import { disc, type G, rect } from '../../../ui/pixels';
import { HAZE, type Plan, type StreetLayout } from './layout';

/** The avenue: its towers, its trees and the cars on it, all smaller and paler the further they are. */
const WALLS = ['#d9785a', '#5f9c98', '#c98a94', '#e8b070', '#6f86a8', '#b8604e', '#8fae9a', '#cf9a78'];
const DEPTHS = [1, 1.28, 1.62, 2.05, 2.65, 3.45, 4.6, 6.2, 8.6];

export function avenue(g: G, { cx, half, hy, base, tall }: Plan, l: StreetLayout): void {
  const eye = base - hy;
  const hazy = (c: string, z: number) => blend(c, HAZE, clamp(1 - 1.12 / z ** 0.62, 0, 0.9));
  // Towers so far off that they are only shapes, one behind the other.
  for (let row = 0; row < 2; row++) {
    const c = blend('#7fb8b4', HAZE, 0.72 - row * 0.3);
    for (let i = 0; i < 7; i++) {
      const tw = half * (0.15 + noise(i + row * 11) * 0.1);
      const th = tall * (0.34 + noise(i + row * 17 + 3) * 0.4) * (1 - row * 0.16);
      const x = cx + (i - 3.4) * half * 0.21 + noise(i + row) * 4;
      rect(g, x, hy - th, tw, th + 3, c);
      rect(g, x + tw * 0.25, hy - th - 3, tw * 0.5, 3, c);
    }
  }
  // The ground: road down the middle, a pavement on either side.
  for (let y = hy; y <= base; y++) {
    const z = eye / Math.max(1, y - hy);
    const a = half / z;
    rect(g, cx - a, y, a * 2, 1, hazy('#a9b2b4', z));
    rect(g, cx - a * 0.72, y, a * 1.44, 1, hazy('#5b6a7c', z));
    for (const s of [-0.7, 0.68]) rect(g, cx + a * s, y, Math.max(1, a * 0.02), 1, hazy('#e8e4d0', z));
    if (Math.floor(z * 3) % 2 === 0) rect(g, cx - 1, y, Math.max(1, a * 0.03), 1, hazy('#ffd35c', z));
  }
  for (let i = DEPTHS.length - 2; i >= 0; i--) {
    const [z1, z2] = [DEPTHS[i]!, DEPTHS[i + 1]!];
    for (const side of [-1, 1] as const) {
      const n = i * 2 + (side > 0 ? 1 : 0);
      const x = (z: number) => cx + (side * half) / z;
      const up = (v: number, z: number) => hy - v / z;
      const lit = side < 0 ? 0 : 1;
      const wall = blend(WALLS[(n * 3 + 1) % WALLS.length]!, lit ? '#ffd9a0' : '#2d5a74', lit ? 0.12 : 0.34);
      const H = tall * (0.62 + noise(n + 4) * 0.5) * (1 + i * 0.32);
      const sign = (v: number) => hazy(v > 0.5 ? '#f07c3e' : v > 0.25 ? '#2f9c98' : '#f2b53c', z1);
      // The face that looks at us, over the roof of whatever stands nearer.
      const top = up(H, z1);
      const wide = half * 0.9;
      const fx = side < 0 ? x(z1) - wide : x(z1);
      const face = hazy(blend(wall, '#ffe6b0', 0.16), z1);
      rect(g, fx, top, wide, hy - top + 2, face);
      rect(g, fx, top - 2, wide, 2, hazy(blend(wall, '#2a2050', 0.3), z1));
      const gap = Math.max(4, 11 / z1 ** 0.6);
      for (let y = top + gap * 0.5; y < hy; y += gap * 1.25)
        for (let k = gap * 0.5; k < wide - 2; k += gap)
          windowPane(g, fx + k, y, gap * 0.45, gap * 0.7, hazy(noise(k * 3 + y + n) > 0.8 ? '#ffd98a' : '#2c4a66', z1), hazy('#f2ead0', z1));
      // The face along the avenue, its floors running to the vanishing point.
      const quad = (u1: number, v1: number, u2: number, v2: number, c: string) => {
        const [a, b] = [z1 + (z2 - z1) * u1, z1 + (z2 - z1) * u2];
        fill(g, [[x(a), up(v2, a)], [x(b), up(v2, b)], [x(b), up(v1, b)], [x(a), up(v1, a)]], c);
      };
      quad(0, -eye, 1, H, hazy(wall, (z1 + z2) / 2));
      const trim = hazy(blend(wall, '#fff0c8', 0.5), z1);
      const shade = hazy(blend(wall, '#1d2f55', 0.4), z1);
      quad(0, H - 3, 1, H + 2, trim);
      quad(0, H - 5, 1, H - 3, shade);
      const floor = 21;
      const shopTop = -eye + 34;
      const cols = Math.max(2, Math.round(3.4 - i * 0.25));
      for (let v = shopTop + 8; v < H - 16; v += floor) {
        for (let k = 0; k < cols; k++) {
          const u = (k + 0.24) / cols;
          const du = 0.5 / cols;
          if (Math.abs(x(z1 + (z2 - z1) * u) - x(z1 + (z2 - z1) * (u + du))) < 2) continue;
          const on = noise(n * 7 + k * 3 + v) > 0.72;
          quad(u - 0.03, v - 1.5, u + du + 0.03, v + 13.5, trim);
          quad(u, v, u + du, v + 12, hazy(on ? '#ffd98a' : '#28445f', z1));
          quad(u, v + 8, u + du * 0.6, v + 12, hazy(on ? '#fff3c4' : '#5f95a0', z1));
        }
        if (z1 < 3) quad(0, v - 4, 1, v - 3, shade);
      }
      // Shops at the foot of it, with a blind and a sign that sticks out over the pavement.
      quad(0.05, -eye, 0.95, shopTop - 9, hazy('#22384e', z1));
      quad(0.12, -eye + 6, 0.55, shopTop - 12, hazy('#ffe0a0', z1));
      quad(0, shopTop - 8, 1, shopTop, sign(noise(n)));
      if (z1 < 5) { for (let k = 0; k < 6; k += 2) quad(k / 6, shopTop - 12, (k + 1) / 6, shopTop - 7, hazy('#fff4dc', z1)); }
      const zs = z1 + (z2 - z1) * 0.3;
      const sw = 13 / zs;
      const sh = (20 + noise(n + 8) * 24) / zs;
      const sx = side < 0 ? x(zs) : x(zs) - sw;
      const sy = up(shopTop + 34 + noise(n) * 20, zs);
      if (sw > 2 && sy > l.top + 4) {
        rect(g, sx - 1, sy - 1, sw + 2, sh + 2, hazy(INK, z1));
        rect(g, sx, sy, sw, sh, sign(noise(n + 5)));
        for (let k = 2; k < sh - 1; k += 3) rect(g, sx + sw * 0.25, sy + k, sw * 0.5, 1, hazy('#fff4dc', z1));
      }
    }
    // Trees on the pavements, and the traffic.
    const z = (z1 + z2) / 2;
    const y = hy + eye / z;
    // The nearest pavement is left to the traffic lights.
    if (i && i % 2 === 0) { for (const side of [-1, 1]) tree(g, cx + side * (half / z) * 0.83, y, 30 / z, (c) => hazy(c, z)); }
    if (i < 6) cab(g, cx + (i % 2 ? -1 : 1) * (half / z) * 0.36, y, 34 / z, i % 3 !== 1, i % 2 === 1, (c) => hazy(c, z));
  }
}

function windowPane(g: G, x: number, y: number, w: number, h: number, glass: string, sill: string): void {
  rect(g, x, y, Math.max(1, w), Math.max(1, h), glass);
  if (w > 3) rect(g, x - 1, y + h, w + 2, 1, sill);
}

function tree(g: G, x: number, y: number, s: number, tint: (c: string) => string): void {
  if (s < 4) return;
  rect(g, x - s * 0.04, y - s * 0.6, Math.max(1, s * 0.08), s * 0.6, tint('#5a3f4c'));
  const seed = Math.round(x);
  for (const [r, c, dy] of [[0.36, '#2c6e64', 0], [0.31, '#4a9a6c', -0.06], [0.18, '#9ccb6e', -0.17]] as const) {
    for (let i = 0; i < 6; i++)
      disc(g, x + (noise(seed + i) - 0.5) * s * 0.55, y - s * (0.86 + dy * -1) + (noise(seed + i + 9) - 0.5) * s * 0.5, Math.max(1, s * r * 0.62), tint(c));
  }
}

/** A car on the avenue, seen from behind or from the front. `s` is how wide it is. */
function cab(g: G, x: number, y: number, s: number, taxi: boolean, front: boolean, tint: (c: string) => string): void {
  if (s < 3) return;
  const u = s / 30;
  const R = (dx: number, dy: number, w: number, h: number, c: string) => rect(g, x + dx * u, y + dy * u, Math.max(1, w * u), Math.max(1, h * u), tint(c));
  const [body, deep] = taxi ? ['#ffc233', '#d98a2b'] : ['#e8694e', '#a83e48'];
  R(-15, -3, 30, 3, '#2e3c50');
  R(-14, -5, 6, 6, INK);
  R(8, -5, 6, 6, INK);
  R(-16, -15, 32, 12, INK);
  R(-12, -25, 24, 11, INK);
  R(-15, -14, 30, 10, body);
  R(-11, -24, 22, 10, body);
  R(-9, -22, 18, 7, '#2c4a66');
  R(-9, -22, 9, 3, '#8fc4c4');
  R(-15, -7, 30, 3, deep);
  R(-6, -11, 12, 3, taxi ? INK : '#fff4dc');
  for (const dx of [-14, 9]) R(dx, -12, 5, 4, front ? '#fff6d0' : '#e8364f');
  if (taxi) {
    R(-5, -29, 10, 5, INK);
    R(-4, -28, 8, 3, '#fff6d0');
  }
}

// ---- The buildings on the two corners, square on to us ----
