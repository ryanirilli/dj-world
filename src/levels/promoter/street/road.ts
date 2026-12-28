import { INK } from '../../../art/palette';
import { noise } from '../../../core/math';
import { box, disc, type G, oval, rect } from '../../../ui/pixels';
import { laneTop, type Plan, type StreetLayout } from './layout';

/** The road between the pavement and the shops, with a crossing in line with the avenue. */
export function crossRoad(g: G, w: number, { cx, half, base }: Plan, l: StreetLayout): void {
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
export function pavement(g: G, w: number, h: number, l: StreetLayout): void {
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
