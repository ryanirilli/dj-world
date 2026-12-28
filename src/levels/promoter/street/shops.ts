import { INK } from '../../../art/palette';
import { blend, fill, pts } from '../../../art/raster';
import { plant } from '../../../art/things';
import { clamp, noise } from '../../../core/math';
import { box, C, clipped, disc, type G, oval, rect, text, textWidth } from '../../../ui/pixels';
import type { Plan, StreetLayout } from './layout';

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

export function corners(g: G, w: number, { cx, half, base }: Plan, l: StreetLayout): void {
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
  for (let by = roof + 2; by < y; by += 3)
    for (let i = 0; i < w / 6; i++) {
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
      if (f < floors - 1) { for (let d = 0; d < FLOOR_H; d++) rect(g, fx + 4 + d * 0.7, fy - d, 2, 1, INK); }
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
  if (kind === 3) { for (let d = 2; d < 8; d += 2) rect(g, x + 1, y + d, 11, 1, '#f6e6cc'); }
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
      for (let k = 0; k * 11 < ww; k++)
        for (const row of [0, 1]) {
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
  if (club && tw < w - 18) { for (const d of [4, w - 7]) rect(g, x + d, y + 5, 3, 3, C.gold); }
}
