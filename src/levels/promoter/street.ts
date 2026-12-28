import { clamp, noise } from '../../core/math';
import { once } from '../../art/cache';
import { INK } from '../../art/palette';
import { blend, fill, pts } from '../../art/raster';
import { drawSky } from '../../art/sky';
import { plant } from '../../art/things';
import { type View } from '../../core/View';
import { clipped, box, C, disc, oval, rect, text, textWidth, type G } from '../../ui/pixels';

/** Where things are on the street, from the back to the front. */
export interface StreetLayout {
  /** Top of the picture, under the play screen's bar. */
  top: number;
  /** Where the pavement begins. */
  wall: number;
  /** Height of one lane. */
  pitch: number;
  /** The kerb, below the last lane. */
  kerb: number;
  /** Where the road ends, or the buttons begin. */
  bottom: number;
}

export const laneTop = (l: StreetLayout, lane: number): number => l.wall + 4 + lane * l.pitch;
/** Where feet go in a lane. */
export const laneFloor = (l: StreetLayout, lane: number): number => laneTop(l, lane) + l.pitch - 5;

const SKY = ['#8ccfcb', '#a9dccc', '#c4e6c9', '#dceec6', '#eff2c4', '#fbeeb8', '#ffe2a6'];
const HAZE = '#c9e6cc';

/** The road that crosses behind the pavement, the corner of the avenue, and the point it all runs to. */
function plan(w: number, l: StreetLayout) {
  const tall = l.wall - l.top;
  const road = Math.round(clamp(tall * 0.13, 9, 20));
  const base = l.wall - road;
  return { tall, road, base, cx: Math.round(w / 2), half: Math.round(clamp(w * 0.23, 36, 104)), hy: base - Math.round(clamp(tall * 0.17, 12, 26)) };
}

/** The street with nobody on it: an avenue running off into the haze. Drawn once per screen size. */
export function drawStreet(g: G, view: Pick<View, 'w' | 'h'>, l: StreetLayout): void {
  const { w, h } = view;
  const p = plan(w, l);
  drawSky(g, 0, 0, w, p.hy, { ramp: SKY, puff: ['#fffbe6', '#e4f0d4', '#b4dccb'], seed: 9, clouds: 0.8 });
  avenue(g, p, l);
  corners(g, w, p, l);
  crossRoad(g, w, p, l);
  pavement(g, w, h, l);
}

type Plan = ReturnType<typeof plan>;

const WALLS = ['#d9785a', '#5f9c98', '#c98a94', '#e8b070', '#6f86a8', '#b8604e', '#8fae9a', '#cf9a78'];
const DEPTHS = [1, 1.28, 1.62, 2.05, 2.65, 3.45, 4.6, 6.2, 8.6];

function avenue(g: G, { cx, half, hy, base, tall }: Plan, l: StreetLayout): void {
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
      for (let y = top + gap * 0.5; y < hy; y += gap * 1.25) for (let k = gap * 0.5; k < wide - 2; k += gap) windowPane(g, fx + k, y, gap * 0.45, gap * 0.7, hazy(noise(k * 3 + y + n) > 0.8 ? '#ffd98a' : '#2c4a66', z1), hazy('#f2ead0', z1));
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
      if (z1 < 5) for (let k = 0; k < 6; k += 2) quad(k / 6, shopTop - 12, (k + 1) / 6, shopTop - 7, hazy('#fff4dc', z1));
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
    if (i && i % 2 === 0) for (const side of [-1, 1]) tree(g, cx + side * (half / z) * 0.83, y, 30 / z, (c) => hazy(c, z));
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
    for (let i = 0; i < 6; i++) disc(g, x + (noise(seed + i) - 0.5) * s * 0.55, y - s * (0.86 + dy * -1) + (noise(seed + i + 9) - 0.5) * s * 0.5, Math.max(1, s * r * 0.62), tint(c));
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

interface Shop {
  name: string;
  width: number;
  brick: [light: string, dark: string, trim: string];
  kind: 'club' | 'vinyl' | 'pizza' | 'cafe' | 'hotel';
}
const LEFT: Shop[] = [
  { name: 'CLUB', width: 74, brick: ['#5a4a94', '#40356f', '#f58fbd'], kind: 'club' },
  { name: 'PIZZA', width: 66, brick: ['#c4694f', '#96463f', '#fbe3b8'], kind: 'pizza' },
  { name: 'HOTEL', width: 70, brick: ['#d99a6c', '#ab6e54', '#fff0cc'], kind: 'hotel' },
];
const RIGHT: Shop[] = [
  { name: 'VINYL', width: 74, brick: ['#3f8f90', '#2b6872', '#f6e6bc'], kind: 'vinyl' },
  { name: 'CAFE', width: 64, brick: ['#e0a45e', '#b0744a', '#fff4d6'], kind: 'cafe' },
  { name: 'HOTEL', width: 70, brick: ['#c97a7e', '#96525f', '#ffe9cc'], kind: 'hotel' },
];
const SHOP_H = 44;
const FLOOR_H = 25;

function corners(g: G, w: number, { cx, half, base }: Plan, l: StreetLayout): void {
  for (const side of [-1, 1] as const) {
    let edge = cx + side * half;
    (side < 0 ? LEFT : RIGHT).concat(side < 0 ? LEFT : RIGHT).forEach((s, i) => {
      const room = side < 0 ? edge : w - edge;
      if (room <= 4) return;
      // On a narrow screen the corner shop squeezes in rather than losing half its sign.
      const sw = i === 0 ? Math.round(clamp(room, 46, s.width)) : s.width;
      const x = side < 0 ? edge - sw : edge;
      facade(g, s, x, sw, base, l.top, i, side);
      edge += side * sw;
    });
  }
}

function facade(g: G, s: Shop, x: number, w: number, base: number, sky: number, n: number, side: number): void {
  const [light, dark, trim] = s.brick;
  const y = base - SHOP_H;
  const most = Math.max(0, Math.floor((y - sky - 12) / FLOOR_H));
  const floors = Math.min(most, [3, 2, 4][n % 3]!);
  const roof = y - floors * FLOOR_H - 7;
  rect(g, x - 1, roof - 5, w + 2, base - roof + 5, INK);
  rect(g, x, roof, w, base - roof, light);
  // Courses of brick, some of them darker, some catching the sun.
  for (let by = roof + 2; by < y; by += 3) for (let i = 0; i < w / 6; i++) {
    const v = noise(by * 3 + i * 1.7 + x);
    if (v < 0.3) rect(g, x + i * 6 + ((by / 3) & 1) * 3, by, 4, 1, v < 0.16 ? dark : blend(light, trim, 0.25));
  }
  rect(g, side < 0 ? x : x + w - 3, roof, 3, base - roof, dark);
  // The cornice, on its brackets, and what stands on the roof.
  rect(g, x - 2, roof - 5, w + 4, 6, INK);
  rect(g, x - 1, roof - 4, w + 2, 2, trim);
  rect(g, x - 1, roof - 2, w + 2, 2, blend(trim, dark, 0.45));
  for (let k = 3; k < w - 3; k += 7) rect(g, x + k, roof + 1, 3, 3, blend(trim, dark, 0.3));
  if (roof - sky > 34) (n % 2 ? chimneys : tank)(g, x + w * 0.5, roof - 5);

  const count = Math.max(2, Math.floor((w - 6) / 19));
  const step = (w - 6) / count;
  for (let f = 0; f < floors; f++) {
    const wy = y - (f + 1) * FLOOR_H + 1;
    rect(g, x, wy + 20, w, 1, blend(light, dark, 0.6));
    rect(g, x, wy + 21, w, 1, blend(light, trim, 0.5));
    for (let k = 0; k < count; k++) sash(g, x + 3 + k * step + (step - 13) / 2, wy + 1, trim, dark, Math.floor(noise(n * 40 + side * 9 + f * 7 + k) * 7));
  }
  // An iron fire escape down one of them.
  if (n === 1 && floors > 1) {
    for (let f = 0; f < floors; f++) {
      const fy = y - f * FLOOR_H - 5;
      const fx = x + w * 0.42;
      rect(g, fx, fy, w * 0.52, 2, INK);
      for (let k = 0; k < w * 0.52; k += 3) rect(g, fx + k, fy - 7, 1, 7, INK);
      rect(g, fx, fy - 7, w * 0.52, 1, INK);
      if (f < floors - 1) for (let d = 0; d < FLOOR_H; d++) rect(g, fx + 4 + d * 0.7, fy - d, 2, 1, INK);
    }
  }
  shopFront(g, s, x, y, w, base, side);
}

/** A window with its frame, sill and whoever lives behind it. */
function sash(g: G, x: number, y: number, trim: string, dark: string, kind: number): void {
  x = Math.round(x);
  rect(g, x - 1, y - 2, 15, 2, trim);
  rect(g, x - 1, y - 2, 15, 1, blend(trim, '#ffffff', 0.4));
  box(g, x, y, 13, 16, INK);
  const lit = kind === 2 || kind === 5;
  const glass = lit ? '#ffd98a' : '#35627a';
  rect(g, x + 1, y + 1, 11, 14, glass);
  if (!lit) {
    // The sky in the glass.
    for (let d = 0; d < 6; d++) rect(g, x + 2 + d, y + 7 - d, 3, 1, '#8fcac8');
    rect(g, x + 7, y + 12, 4, 1, '#5a93a0');
  }
  if (kind === 1 || kind === 5) {
    const cloth = kind === 5 ? '#e8694e' : '#f6e6cc';
    rect(g, x + 1, y + 1, 3, 13, cloth);
    rect(g, x + 9, y + 1, 3, 13, cloth);
    rect(g, x + 3, y + 1, 1, 13, blend(cloth, '#4a2050', 0.4));
    rect(g, x + 9, y + 1, 1, 13, blend(cloth, '#4a2050', 0.4));
  }
  if (kind === 3) for (let d = 2; d < 8; d += 2) rect(g, x + 1, y + d, 11, 1, '#f6e6cc');
  rect(g, x + 1, y + 8, 11, 1, trim);
  if (kind % 2 === 0) rect(g, x + 6, y + 1, 1, 14, trim);
  rect(g, x - 2, y + 16, 17, 2, trim);
  rect(g, x - 2, y + 18, 17, 1, dark);
  if (kind === 4) {
    // Window box, in flower.
    rect(g, x, y + 13, 13, 3, '#a8503f');
    for (let k = 0; k < 6; k++) rect(g, x + k * 2 + 1, y + 11 + (k % 2), 2, 2, k % 3 ? '#4a9a5c' : '#ff77a8');
  }
  if (kind === 6) {
    box(g, x + 2, y + 9, 9, 7, '#d6dbd0', INK);
    for (let k = 0; k < 3; k++) rect(g, x + 4, y + 11 + k * 1.5, 5, 1, '#8b9a9c');
  }
}

function tank(g: G, x: number, y: number): void {
  for (const dx of [-7, -1, 5]) rect(g, x + dx, y - 9, 2, 9, INK);
  box(g, x - 9, y - 23, 19, 15, '#b8765a', INK);
  for (let k = -6; k < 9; k += 4) rect(g, x + k, y - 22, 1, 13, '#8a4c48');
  for (const d of [-19, -13]) rect(g, x - 8, y + d, 17, 1, '#5c3448');
  fill(g, [[x - 11, y - 22], [x + 0.5, y - 31], [x + 12, y - 22]], INK);
  fill(g, [[x - 8, y - 23], [x + 0.5, y - 29], [x + 9, y - 23]], '#7a9c9a');
}
function chimneys(g: G, x: number, y: number): void {
  for (const [dx, h] of pts`-14,11 -4,8 12,13`) {
    box(g, x + dx, y - h, 8, h + 1, '#b06050', INK);
    rect(g, x + dx - 1, y - h, 10, 2, INK);
  }
  rect(g, x + 7, y - 18, 1, 18, INK);
  for (const d of [18, 15, 12]) rect(g, x + 7 - (d - 10) / 2, y - d, d - 9, 1, INK);
}

function shopFront(g: G, s: Shop, x: number, y: number, w: number, base: number, side: number): void {
  const [light, dark, trim] = s.brick;
  const club = s.kind === 'club';
  const front = club ? '#241c50' : blend(dark, '#2a2050', 0.25);
  rect(g, x + 1, y + 13, w - 2, base - y - 13, front);
  // Pillars.
  for (const px of [x + 1, x + w - 5]) {
    rect(g, px, y + 13, 4, base - y - 13, light);
    rect(g, px, y + 13, 1, base - y - 13, blend(light, trim, 0.6));
    rect(g, px - 1, base - 4, 6, 4, dark);
  }
  // The door stands on the side away from the avenue.
  const dw = 17;
  const doorX = side < 0 ? x + 6 : x + w - dw - 6;
  box(g, doorX, y + 16, dw, base - y - 16, club ? '#7c2a78' : '#8a3f42', INK);
  box(g, doorX + 3, y + 19, dw - 6, 13, club ? '#ff77a8' : '#ffdf95', INK);
  rect(g, doorX + 4, y + 20, 4, 5, '#fff6dc');
  rect(g, side < 0 ? doorX + dw - 4 : doorX + 3, y + 35, 1, 4, C.gold);
  rect(g, doorX - 1, base - 2, dw + 2, 2, '#d8d4c4');
  // The shop window and what is in it.
  const wx = side < 0 ? doorX + dw + 2 : x + 6;
  const ww = w - dw - 14;
  const wh = 21;
  const wy = y + 17;
  box(g, wx, wy, ww, wh, club ? '#1a1440' : '#ffe6a8', INK);
  clipped(g, { x: wx + 1, y: wy + 1, w: ww - 2, h: wh - 2 }, () => {
    if (club) {
      for (let k = 0; k * 15 < ww; k++) {
        const px = wx + 2 + k * 15;
        rect(g, px, wy + 2, 13, 17, '#fff4dc');
        rect(g, px + 1, wy + 3, 11, 10, ['#f07c3e', '#2f9c98', '#e8475a'][k % 3]!);
        disc(g, px + 6, wy + 8, 4, INK);
        disc(g, px + 6, wy + 8, 1.4, '#ffd63d');
        rect(g, px + 2, wy + 14, 9, 1, INK);
        rect(g, px + 3, wy + 16, 7, 1, '#8a80a8');
      }
    } else if (s.kind === 'vinyl') {
      rect(g, wx, wy + 11, ww, 1, '#a8603c');
      for (let k = 0; k * 11 < ww; k++) for (const row of [0, 1]) {
        const c = ['#e8475a', '#4238a8', '#f58fbd', '#f2b53c', '#2f9c98'][(k * 2 + row) % 5]!;
        box(g, wx + 2 + k * 11, wy + 2 + row * 10, 9, 8, c, INK);
        disc(g, wx + 6.5 + k * 11, wy + 6 + row * 10, 2, row ? '#fff4dc' : INK);
      }
    } else if (s.kind === 'pizza') {
      rect(g, wx, wy + 14, ww, 6, '#c98058');
      for (let k = 0; k * 15 < ww; k++) {
        const px = wx + 9 + k * 15;
        oval(g, px, wy + 13, 7, 2.6, '#a8503f');
        oval(g, px, wy + 12, 6, 2, '#ffc94f');
        for (const d of [-3, 0, 3]) rect(g, px + d, wy + 11, 1, 1, '#e8364f');
      }
      for (let k = 4; k < ww; k += 9) rect(g, wx + k, wy + 2, 5, 5, '#ffb84f');
    } else {
      rect(g, wx, wy + 14, ww, 6, '#c98058');
      for (let k = 0; k * 11 < ww; k++) {
        const px = wx + 4 + k * 11;
        box(g, px, wy + 10, 6, 5, '#fff4dc', INK);
        rect(g, px + 1, wy + 7 - (k % 2), 1, 2, '#ffffff');
        rect(g, px + 5, wy + 11, 2, 2, INK);
      }
      plant(g, wx + ww - 6, wy + 20, 'fern', 16, '#e8694e');
    }
  });
  rect(g, wx - 1, wy + wh, ww + 2, 2, trim);

  if (!club) {
    const [c1, c2] = s.kind === 'pizza' ? ['#e8475a', '#fff4dc'] : s.kind === 'vinyl' ? ['#f07c3e', '#fff4dc'] : ['#2f8f7c', '#fff4dc'];
    for (let k = 0; k * 6 < w - 2; k++) {
      const c = k % 2 ? c2 : c1;
      const aw = Math.min(6, w - 2 - k * 6);
      rect(g, x + 1 + k * 6, y + 11, aw, 8, c);
      rect(g, x + 1 + k * 6, y + 17, aw, 2, blend(c, '#4a2050', 0.28));
      rect(g, x + 2 + k * 6, y + 19, aw - 2, 1, blend(c, '#4a2050', 0.28));
    }
    rect(g, x + 1, y + 20, w - 2, 1, INK);
  }
  // The name over it all.
  rect(g, x, y - 1, w, 14, INK);
  rect(g, x + 1, y, w - 2, 12, club ? '#160f3a' : blend(dark, INK, 0.45));
  rect(g, x + 1, y, w - 2, 1, club ? '#ff77a8' : trim);
  const tw = textWidth(s.name);
  if (tw < w - 4) text(g, s.name, x + w / 2 + 1, y + 7, club ? '#ff9fca' : '#ffe9b8', { shadow: club ? '#a92c8c' : '#4a2038' });
  if (club && tw < w - 18) for (const d of [4, w - 7]) rect(g, x + d, y + 5, 3, 3, C.gold);
}

/** The road between the pavement and the shops, with a crossing in line with the avenue. */
function crossRoad(g: G, w: number, { cx, half, base }: Plan, l: StreetLayout): void {
  rect(g, 0, base, w, l.wall - base, '#5b6a7c');
  rect(g, 0, base - 1, w, 1, '#3f4c60');
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0 : cx + half * 0.72;
    const ww = s < 0 ? cx - half * 0.72 : w - x;
    rect(g, x, base - 3, ww, 3, '#c3c8c0');
    rect(g, x, base, ww, 1, '#7d8890');
  }
  const bars = Math.floor((half * 0.66) / 11);
  for (let k = -bars; k <= bars; k++) rect(g, cx + k * 11 - 3, base + 3, 6, l.wall - base - 5, '#f2ecd4');
  // What stands on the corners: lights, a hydrant, a bin, a post box and a tree.
  const L = cx - half * 0.8;
  const R = cx + half * 0.8;
  signal(g, L, base);
  hydrant(g, L - (half > 60 ? 36 : 14), base);
  signal(g, R, base);
  box(g, R + 8, base - 13, 9, 13, '#3f6fb0', INK);
  rect(g, R + 9, base - 12, 7, 2, '#8fb8e0');
  rect(g, R + 10, base - 8, 5, 1, INK);
}

function signal(g: G, x: number, base: number): void {
  x = Math.round(x);
  rect(g, x, base - 40, 2, 40, '#2a3a48');
  rect(g, x - 1, base - 3, 4, 3, '#2a3a48');
  box(g, x - 3, base - 55, 8, 17, '#e0a032', INK);
  rect(g, x - 1, base - 53, 4, 3, '#e8364f');
  rect(g, x - 1, base - 49, 4, 3, '#7a5a2c');
  rect(g, x - 1, base - 45, 4, 3, '#4a6a3c');
}
function hydrant(g: G, x: number, base: number): void {
  box(g, x - 4, base - 3, 9, 3, '#c4502f', INK);
  box(g, x - 3, base - 11, 7, 9, '#f07c3e', INK);
  box(g, x - 5, base - 9, 11, 4, '#f07c3e', INK);
  box(g, x - 2, base - 14, 5, 4, '#ffa95c', INK);
  rect(g, x - 1, base - 8, 1, 5, '#ffc890');
}

/** The pavement everyone walks on, and the flower beds along our side of it. */
function pavement(g: G, w: number, h: number, l: StreetLayout): void {
  rect(g, 0, l.wall, w, h - l.wall, '#d3cdc6');
  rect(g, 0, l.wall, w, 2, '#f4eedc');
  rect(g, 0, l.wall + 2, w, 2, '#97929e');
  for (let lane = 0; lane < 3; lane++) {
    const y = laneTop(l, lane);
    rect(g, 0, y, w, l.pitch, lane % 2 ? '#cbc4c0' : '#d3cdc6');
    if (lane) {
      rect(g, 0, y, w, 1, '#8f8a94');
      rect(g, 0, y + 1, w, 1, '#e2dcd2');
    }
    for (let s = -9; s <= 9; s++) {
      const gap = 40 + lane * 7;
      const sx = w / 2 + s * gap + (lane % 2 ? gap / 2 : 0);
      rect(g, sx, y + 2, 1, l.pitch - 3, '#aea8a8');
      rect(g, sx + 1, y + 2, 1, l.pitch - 3, '#ded8ce');
      // A slab here and there is newer than the rest.
      if (noise(s + lane * 23) > 0.72) rect(g, sx + 2, y + 2, gap - 2, l.pitch - 3, noise(s + lane) > 0.5 ? '#dcd6cc' : '#c3bcba');
    }
  }
  // A manhole, off to one side.
  const my = laneTop(l, 1) + l.pitch * 0.5;
  oval(g, w * 0.82, my, 11, 4, '#8f8a94');
  oval(g, w * 0.82, my, 10, 3.4, '#aaa4a8');
  for (let k = -7; k < 8; k += 3) rect(g, w * 0.82 + k, my - 1, 1, 2, '#7d7888');
  // The beds.
  rect(g, 0, l.kerb, w, h - l.kerb, '#7a4a4c');
  rect(g, 0, l.kerb, w, 3, '#f0d8b8');
  rect(g, 0, l.kerb + 3, w, 1, '#5c3440');
  const deep = Math.max(8, l.bottom - l.kerb);
  rect(g, 0, l.kerb + 4, w, h, '#24504e');
  for (let i = 0; i < (w * (h - l.kerb)) / 34; i++) {
    const t = noise(i + 7);
    const x = noise(i + 300) * w;
    const y = l.kerb + 6 + t * (h - l.kerb);
    disc(g, x, y, 3.5, ['#2f6e5e', '#3c8763'][i % 2]!);
    if (i % 4 === 0) rect(g, x - 1, y - 3, 3, 1, '#5fae68');
  }
  for (let i = 0; i < (w * (h - l.kerb)) / 420; i++) {
    const x = noise(i + 400) * w;
    const y = l.kerb + 7 + noise(i + 500) * Math.max(deep, h - l.kerb - 8);
    const c = ['#ff77a8', '#fff4dc', '#ffb03c', '#b79af0'][i % 4]!;
    rect(g, x - 2, y, 5, 1, c);
    rect(g, x, y - 2, 1, 5, c);
    rect(g, x - 1, y - 1, 3, 3, c);
    rect(g, x, y, 1, 1, '#ffd63d');
  }
}

let taxi: HTMLCanvasElement | null = null;
/** Taxis that go by behind everyone, one each way. */
export function drawTraffic(g: G, view: View, l: StreetLayout, time: number): void {
  const p = plan(view.w, l);
  const car = (taxi ??= once('taxi', () => {
    const c = document.createElement('canvas');
    c.width = 62;
    c.height = 26;
    const s = c.getContext('2d')!;
    const roof = pts`14,12 20,3 41,3 49,12`;
    fill(s, pts`12,13 19,1 43,1 52,13`, INK);
    fill(s, roof, '#ffc233');
    fill(s, pts`17,11 22,5 30,5 30,11`, '#35627a');
    fill(s, pts`32,11 32,5 40,5 46,11`, '#35627a');
    rect(s, 22, 6, 5, 2, '#a9dccc');
    rect(s, 34, 6, 5, 2, '#a9dccc');
    box(s, 1, 10, 60, 13, '#ffc233', INK);
    rect(s, 3, 11, 56, 1, '#ffe48a');
    rect(s, 2, 19, 58, 3, '#d98a2b');
    for (let i = 0; i < 24; i++) rect(s, 7 + i * 2, 14 + (i % 2), 2, 1, INK);
    rect(s, 31, 11, 1, 10, '#b06a2c');
    rect(s, 57, 13, 4, 3, '#fff6d0');
    rect(s, 1, 13, 3, 3, '#e8364f');
    for (const x of [14, 47]) {
      disc(s, x, 21, 5, INK);
      disc(s, x, 21, 2.4, '#b8c0c8');
    }
    box(s, 26, 0, 11, 4, '#fff6d0', INK);
    return c;
  }));
  const span = view.w + 260;
  // The far lane first, so the car nearer to us passes in front.
  for (const [dir, speed, late, y] of [[-1, 38, 0.55, l.wall - p.road * 0.5], [1, 46, 0, l.wall - 1]] as const) {
    const x = ((time * speed + late * span) % span) - 90;
    g.save();
    g.translate(Math.round(dir > 0 ? x : view.w - x), Math.round(y) - 25);
    g.scale(dir, 1);
    g.drawImage(car, 0, 0);
    g.restore();
  }
}

export function drawShadow(g: G, x: number, y: number, wide = 9): void {
  oval(g, x, y, wide + 3, 2.5, '#9d96a4');
  oval(g, x, y, wide, 1.6, '#7f7890');
}
