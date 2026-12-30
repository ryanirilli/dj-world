import { heat } from '../../art/palette';
import { anyScreen, GLOWS, gridScreen, tiles } from '../../art/screens';
import type { Stage } from '../../art/stage';
import { clamp, frac, mod } from '../../core/math';
import type { Rect } from '../../core/View';
import { C, clipped, disc, dither, type G, rect, text, textWidth, wrap } from '../../ui/pixels';

/** The video wall behind the DJ, and everything that comes on it. */

export function wallOf(s: Stage): Rect {
  const w = Math.min(s.area.w - 20, 230);
  const top = s.truss + 10;
  return { x: Math.round(s.area.x + (s.area.w - w) / 2), y: top, w, h: Math.max(20, s.booth - top - 6) };
}

/** What is on: the grid of the party, a line of words, the boxes of the crescendo, or the pictures of the drop. */
export type Programme =
  | { show: 'party'; beat: number }
  /** `said` is how much of the words has been heard, from 0 to 1. */
  | { show: 'words'; words: string; said: number; color: string; spotlight: boolean }
  | { show: 'build'; at: number; build: number }
  | { show: 'drop'; at: number }
  /** Nothing: the plug was pulled. */
  | { show: 'flop' };

export function drawWall(g: G, stage: Stage, on: Programme): void {
  const r = wallOf(stage);
  clipped(g, r, () => {
    if (on.show === 'party') gridScreen(g, r, on.beat * 0.5, GLOWS.candy, 0.4);
    else if (on.show === 'flop') rect(g, r.x, r.y, r.w, r.h, C.night);
    else if (on.show === 'words') {
      if (on.spotlight) spotlight(g, r.x + r.w / 2, stage);
      lyrics(g, r, on.words, on.said, on.color);
    } else if (on.show === 'build') {
      // Boxes close in on the DJ, faster and hotter the nearer it gets.
      const t = Math.min(1, on.at / on.build);
      const rush = on.at * 0.5 + t * t * on.build * 0.75 + Math.max(0, on.at - on.build) * 1.5;
      tunnel(g, r, -rush, (i) => (mod(i, 2) ? heat(t) : C.night));
    } // A new picture every bar, each one bigger than the last.
    else anyScreen(g, r, Math.floor(on.at / 4), on.at, 1, 0.42);
    tiles(g, r);
  });
}

function spotlight(g: G, x: number, s: Stage): void {
  const top = s.truss + 3;
  const h = s.booth - top;
  for (let y = 0; y < h; y += 2) {
    const w = Math.round(3 + (y / h) * 26);
    rect(g, x - w, top + y, w * 2, 1, dither(g, C.white));
  }
  disc(g, x, top, 4, C.white);
}

/** Hollow boxes nested around the middle of the video wall. `shift` moves each one towards the next. */
function tunnel(g: G, r: Rect, shift: number, color: (ring: number) => string): void {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const rings = 7;
  const at = frac(shift);
  for (let i = rings - 1; i >= 0; i--) {
    const size = (i + at) / rings;
    const w = Math.round((r.w * size) / 2);
    const h = Math.round((r.h * size) / 2);
    if (w < 2 || h < 2) continue;
    const c = color(i - Math.floor(shift));
    const t = 2 + Math.round(size * 3);
    rect(g, cx - w, cy - h, w * 2, t, c);
    rect(g, cx - w, cy + h - t, w * 2, t, c);
    rect(g, cx - w, cy - h, t, h * 2, c);
    rect(g, cx + w - t, cy - h, t, h * 2, c);
  }
}

const letters = (lines: string[]): number => lines.reduce((n, line) => n + line.length + 1, 0);

/** The words on the video wall, coming up one by one as they are said. `t` runs from 0 to 1. */
function lyrics(g: G, r: Rect, words: string, t: number, color: string): void {
  const max = r.w - 8;
  // A word too long for the wall is broken rather than cut off.
  const fit = (wide: number, size: number): string[] => {
    const most = Math.max(1, Math.floor(wide / textWidth('M', { size })));
    return wrap(words.toUpperCase().replace(new RegExp(`(\\S{${most}})(?=\\S)`, 'g'), '$1 '), wide, { size });
  };
  // The DJ stands in front of the lower part, so the words go above, as big as fits.
  // Pixel letters only come in whole steps.
  const head = r.y + r.h - 56;
  const size = [24, 16, 8].find((s) => fit(max, s).length * s * 1.4 < head - r.y - 4);
  const progress = clamp(t, 0.01, 1);
  let columns: { x: number; lines: string[] }[];
  let shown: number;
  if (size) {
    const lines = fit(max, size);
    columns = [{ x: r.x + r.w / 2, lines }];
    shown = Math.ceil(progress * letters(lines));
  } else {
    // No room above on a phone on its side: the words split around the DJ, and a long line comes
    // up a screenful at a time.
    const wide = (max - 48) / 2;
    const all = fit(wide, 8);
    const page = 2 * Math.max(1, Math.floor((r.h - 16) / 10));
    shown = Math.ceil(progress * letters(all));
    let start = 0;
    while (start + page < all.length && shown > letters(all.slice(start, start + page))) {
      shown -= letters(all.slice(start, start + page));
      start += page;
    }
    const lines = all.slice(start, start + page);
    const first = Math.ceil(lines.length / 2);
    columns = [
      { x: r.x + 4 + wide / 2, lines: lines.slice(0, first) },
      { x: r.x + r.w - 4 - wide / 2, lines: lines.slice(first) },
    ];
  }
  const step = size ? size * 1.4 : 10;
  const half = (Math.max(...columns.map((c) => c.lines.length)) * step) / 2;
  // Two fifths of the way down, unless that would touch the DJ or the top of the wall.
  const middle = Math.max(r.y + half + 2, Math.min(r.y + r.h * 0.42, size ? head - half : Infinity));
  let from = 0;
  for (const { x, lines } of columns) {
    lines.forEach((line, i) => {
      let part = '';
      for (const word of line.split(' ')) {
        if (from < shown) part += (part && ' ') + word;
        from += word.length + 1;
      }
      const left = x - textWidth(line, { size: size ?? 8 }) / 2;
      const y = middle + (i - (lines.length - 1) / 2) * step;
      if (part) text(g, part, left, y, color, { size: size ?? 8, align: 'left', shadow: C.night });
    });
  }
}
