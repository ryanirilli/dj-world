import { clamp, frac, noise } from '../../core/math';
import { INK } from '../../art/palette';
import { blend, fill } from '../../art/raster';
import { drawSky } from '../../art/sky';
import { array, deckFront, tower, truss, wedge, wheel } from '../../art/stage';
import { type Rect } from '../../core/View';
import { box, C, rect, text, textWidth, wrap, type G } from '../../ui/pixels';
import type { Stage } from '../visuals/lasers';

/** The colours a crescendo climbs through. */
export const HEAT = [C.blue, C.sky, C.green, C.gold, C.a, C.red];
export const heat = (t: number): string => HEAT[Math.min(HEAT.length - 1, Math.floor(t * HEAT.length))]!;

export function wall(s: Stage): Rect {
  const w = Math.min(s.area.w - 20, 230);
  const top = s.truss + 10;
  return { x: Math.round(s.area.x + (s.area.w - w) / 2), y: top, w, h: Math.max(20, s.booth - top - 6) };
}

/** Where the Ferris wheel turns behind the stage, if there is room for one. */
export function wheelAt(s: Stage): { x: number; y: number; r: number } | null {
  const r = wall(s);
  const free = r.x - 40;
  return free < 46 ? null : { x: Math.round(free * 0.5), y: Math.round(s.truss + (s.booth - s.truss) * 0.46), r: Math.round(Math.min(free * 0.4, (s.booth - s.truss) * 0.36)) };
}

/** A festival in a field after sunset. Drawn once per screen size. */
export function drawFestival(g: G, w: number, h: number, s: Stage): void {
  const { area, truss: top, booth } = s;
  drawSky(g, 0, area.y, w, booth - 4, { night: 0.52, seed: 6, clouds: 1.2 });
  // Hills, a wood on the nearer one, and the lights of the camp site.
  const hill = (base: number, tall: number, seed: number, c: string) => {
    for (let x = 0; x < w; x++) {
      const y = base - tall * (0.55 + 0.3 * Math.sin(x * 0.021 + seed) + 0.15 * Math.sin(x * 0.06 + seed * 2));
      rect(g, x, y, 1, booth - y + 4, c);
    }
  };
  hill(booth, 34, 1, '#54307c');
  hill(booth, 22, 4, '#3a2262');
  for (let i = 0; i < w / 5; i++) {
    const x = i * 5 + noise(i) * 4;
    const y = booth - 9 - 5 * Math.sin(x * 0.03 + 2);
    const t = 6 + noise(i + 9) * 7;
    fill(g, [[x - 3, y + 4], [x + 1, y - t], [x + 5, y + 4]], i % 2 ? '#28184a' : '#301d56');
  }
  for (let i = 0; i < w / 14; i++) rect(g, noise(i + 3) * w, booth - 1 - noise(i + 60) * 9, 1, 1, i % 3 ? '#ffd98a' : '#ff9fca');
  const r = wall(s);
  // Big tops with bunting, wherever there is space beside the stage.
  if (r.x > 70) {
    for (const [x, tw, c] of [[r.x * 0.2, 44, '#e8475a'], [w - r.x * 0.62, 50, '#2f9c98'], [w - r.x * 0.12, 40, '#f07c3e']] as const) tent(g, x, booth + 1, tw, c);
  }
  const wheelSpot = wheelAt(s);
  if (wheelSpot) wheel(g, wheelSpot.x, wheelSpot.y, wheelSpot.r, 0, true);
  // The stage: towers, the roof, speakers hung either side and flags on top.
  for (const side of [-1, 1]) {
    const x = side < 0 ? r.x - 13 : r.x + r.w + 4;
    tower(g, x, top, booth - top);
    array(g, side < 0 ? x - 25 : x + 13, top + 14, Math.max(2, Math.min(8, Math.floor((booth - top - 30) / 10))), side);
  }
  truss(g, 0, top, w);
  box(g, r.x - 4, r.y - 4, r.w + 8, r.h + 8, '#544f8a', INK);
  rect(g, r.x - 2, r.y - 3, r.w + 4, 1, '#c9c2ec');
  box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, C.black);
  deckFront(g, 0, booth, w, h - booth);
  for (const side of [-1, 1]) wedge(g, w / 2 + side * 84, booth + 2);
}

function tent(g: G, x: number, y: number, w: number, c: string): void {
  const h = w * 0.62;
  const wallH = h * 0.42;
  const cream = '#f4dcc8';
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (w * i) / n;
    const b = a + w / n;
    const tone = blend(i % 2 ? cream : c, '#3a1c60', 0.25 + (i / n) * 0.25);
    fill(g, [[x, y - h], [b, y - wallH], [a, y - wallH]], tone);
    rect(g, a + 1, y - wallH, w / n, wallH, blend(tone, '#3a1c60', 0.25));
    rect(g, a + 1, y - wallH, w / n - 1, 2, tone);
  }
  fill(g, [[x - 5, y], [x, y - wallH], [x + 5, y]], '#ffd98a');
  rect(g, x, y - h - 7, 1, 8, INK);
  rect(g, x + 1, y - h - 7, 6, 3, c);
}

/** Hollow boxes nested around the middle of the video wall. `shift` moves each one towards the next. */
export function tunnel(g: G, r: Rect, shift: number, color: (ring: number) => string): void {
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
export function lyrics(g: G, r: Rect, words: string, t: number, color: string = C.pink): void {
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
        fill(g, [[tx - 3.6 * k - 1, s.booth], [tx - 4.4 * k, s.booth - h * 0.36], [tx + lean, s.booth - h], [tx + 4.4 * k, s.booth - h * 0.3], [tx + 3.6 * k + 1, s.booth]], c);
      }
    }
    for (let k = 0; k < 4; k++) rect(g, x + (noise(k + tick * 5 + i) - 0.5) * 22, s.booth - tall * power * (0.6 + noise(k + tick) * 0.6), 2, 2, k % 2 ? C.gold : C.a);
    box(g, x - 5, s.booth - 3, 10, 5, '#544f8a', INK);
  }
}
