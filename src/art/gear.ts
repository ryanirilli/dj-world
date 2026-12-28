import { mod, noise } from '../core/math';
import type { Rect } from '../core/View';
import { box, C, disc, dither, type G, rect, text, textWidth } from '../ui/pixels';
import { once } from './cache';
import { INK } from './palette';
import { blend } from './raster';

/** Desks, panels, screens and buttons: everything the player's hands are on. */

/** A button that stands up and goes down when pressed. Returns the middle of its face. */
export function keycap(g: G, r: Rect, color: string, down = false, edge: string = C.black): [number, number] {
  const face = Math.round(r.h) - 3;
  const y = Math.round(r.y) + (down ? 2 : 0);
  const deep = blend(color, '#2a1a50', 0.45);
  box(g, r.x, r.y + 1, r.w, r.h, C.black);
  box(g, r.x, y + 1, r.w, face + (down ? 0 : 2), deep, C.black);
  box(g, r.x, y, r.w, face, color, edge);
  rect(g, r.x + 2, y + 1, r.w - 4, 1, blend(color, '#ffffff', 0.65));
  rect(g, r.x + 1, y + 2, 1, face - 4, blend(color, '#ffffff', 0.35));
  // The lower half falls into shade, through a dithered step.
  const shade = Math.max(2, Math.round(face * 0.24));
  rect(g, r.x + 2, y + face - shade - 3, r.w - 4, 2, dither(g, blend(color, '#2a1a50', 0.18)));
  rect(g, r.x + 1, y + face - shade - 1, r.w - 2, shade, blend(color, '#2a1a50', 0.18));
  return [Math.round(r.x + r.w / 2), Math.round(y + face / 2)];
}

export function screw(g: G, x: number, y: number): void {
  rect(g, x, y, 3, 3, '#8d88b8');
  rect(g, x, y, 1, 1, '#e4def4');
  rect(g, x, y + 1, 3, 1, '#3a3562');
}

/** The box a set of buttons is mounted in, with a strip of light round it in `color`. */
export function housing(g: G, r: Rect, color: string): void {
  box(g, r.x + 1, r.y + 3, r.w, r.h, '#3a1c30');
  box(g, r.x, r.y, r.w, r.h + 1, '#13102e', C.black);
  box(g, r.x + 1, r.y + 1, r.w - 2, r.h - 2, '#2e2a5c', color);
  rect(g, r.x + 3, r.y + 2, r.w - 6, 1, '#4a4584');
  rect(g, r.x + 2, r.y + r.h - 4, r.w - 4, 2, '#221f48');
}

/** The sunken frame of a screen. Leaves the glass dark. */
export function bezel(g: G, x: number, y: number, w: number, h: number): void {
  rect(g, x, y - 3, w, h + 6, '#2a1530');
  rect(g, x, y - 2, w, h + 4, '#4a4580');
  rect(g, x, y - 2, w, 1, '#8d88b8');
  rect(g, x, y - 1, w, h + 2, '#13102e');
  rect(g, x, y, w, h, C.black);
}

/** The DJ's desk: oiled planks with real grain, worn stickers and a coffee ring. */
export function desk(g: G, x: number, y: number, w: number, h: number): void {
  const key = `desk${w}x${h}`;
  g.drawImage(
    once(key, () => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w));
      c.height = Math.max(1, Math.round(h));
      paintDesk(c.getContext('2d')!, c.width, c.height);
      return c;
    }),
    Math.round(x),
    Math.round(y),
  );
}

function paintDesk(g: G, w: number, h: number): void {
  const plank = 12;
  for (let j = 0, y = 0; y < h; j++, y += plank) {
    const tone = blend('#a5573c', '#8c4438', noise(j + 2) * 0.8);
    rect(g, 0, y, w, plank, tone);
    const [lit, dark] = [blend(tone, '#e89a66', 0.3), blend(tone, '#4a2038', 0.3)];
    for (let i = 0; i < w / 11; i++) {
      const n = j * 50 + i;
      const long = 8 + noise(n) * 40;
      rect(g, noise(n + 0.2) * w - 10, y + 2 + noise(n + 0.4) * (plank - 4), long, 1, i % 3 ? dark : lit);
    }
    // A knot, now and then, with the grain bending round it.
    for (let i = 0; i < w / 150; i++) {
      const kx = noise(j * 9 + i + 0.7) * w;
      box(g, kx - 4, y + 3, 9, 6, dark);
      box(g, kx - 2, y + 4, 5, 4, tone);
      rect(g, kx - 1, y + 5, 3, 2, '#5c2b3c');
    }
    rect(g, 0, y, w, 1, blend(tone, '#e89a66', 0.35));
    rect(g, 0, y + plank - 1, w, 1, '#5c2b3c');
    const joint = Math.round(((j * 0.37 + 0.2) % 1) * w);
    rect(g, joint, y, 1, plank, '#5c2b3c');
    for (const s of [-3, 3]) for (const d of [3, 8]) rect(g, joint + s, y + d, 1, 1, '#4a2038');
  }
  // The front lip catches the light.
  rect(g, 0, 0, w, 1, '#ffc890');
  rect(g, 0, 1, w, 2, '#d98850');
  rect(g, 0, 3, w, 1, '#6e3440');
  rect(g, 0, h - 2, w, 2, '#4a2038');
  rect(g, 0, 0, 1, h, '#4a2038');
  rect(g, w - 1, 0, 1, h, '#4a2038');
}

/** A sticker with a name on it, its right end at `x` and its middle at `y`. Says how wide it is. */
export function nameSticker(g: G, x: number, y: number, name: string): number {
  const w = textWidth(name, { font: 'small' }) + 6;
  box(g, x - w, y - 5, w, 11, '#fff4e0');
  box(g, x - w + 1, y - 4, w - 2, 9, '#6a34c0');
  text(g, name, x - w / 2 + 1, y + 1, '#ffd63d', { font: 'small' });
  return w;
}

/** Stickers a DJ collects. `(x, y)` is the middle. */
export function sticker(g: G, x: number, y: number, kind: number): void {
  const k = mod(kind, 5);
  if (k === 0) {
    disc(g, x, y, 7, '#fff4e0');
    disc(g, x, y, 6, '#ffd63d');
    rect(g, x - 3, y - 2, 1, 2, INK);
    rect(g, x + 2, y - 2, 1, 2, INK);
    rect(g, x - 3, y + 1, 6, 1, INK);
    rect(g, x - 2, y + 2, 4, 1, INK);
  } else if (k === 1) {
    box(g, x - 16, y - 5, 33, 11, '#fff4e0');
    box(g, x - 15, y - 4, 31, 9, '#e8475a');
    text(g, 'VINYL', x + 1, y + 1, '#fff4e0', { font: 'small' });
  } else if (k === 2) {
    box(g, x - 7, y - 6, 15, 12, '#fff4e0');
    rect(g, x - 6, y - 5, 13, 10, '#2f9c98');
    for (let i = 0; i < 4; i++) rect(g, x - 4 + i * 3, y + 3 - [4, 7, 3, 5][i]!, 2, [4, 7, 3, 5][i]!, '#fdf0dc');
  } else if (k === 3) {
    disc(g, x, y, 7, '#fff4e0');
    disc(g, x, y, 6, INK);
    disc(g, x, y, 2.5, '#f58fbd');
  } else {
    box(g, x - 10, y - 5, 21, 11, '#fff4e0');
    box(g, x - 9, y - 4, 19, 9, '#4238a8');
    text(g, '4X4', x + 1, y + 1, '#ffd63d', { font: 'small' });
  }
}
