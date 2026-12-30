import { heat } from '../../art/palette';
import { blend } from '../../art/raster';
import { noise, pulse } from '../../core/math';
import type { Rect } from '../../core/View';
import { box, C, clipped, dither, type G, rect, text, textWidth, wrap } from '../../ui/pixels';
import { inWords, MISS, PERFECT } from '../ratings';
import type { Vocal } from './line';
import { drawWave, FRAME, GLASS } from './panel';
import { HEART, TARGET } from './rules';

/** The line the marker swings over, in the place of the timeline while there is something to tap for. */

interface Swing {
  /** Where the marker is, from -1 to 1. It stays where it was tapped. */
  marker: number;
  /** The rating of the tap, once there was one. */
  landed: number | null;
  /** The target is there. */
  open: boolean;
  /** How far up the crescendo is, from 0 to 1. */
  climbed: number;
  vocal: Vocal;
  /** How much of the vocal has been heard, from 0 to 1. */
  said: number;
  /** Beats since the tap was heard. */
  since: number;
}

export function drawSwing(g: G, r: Rect, s: Swing): void {
  const flat = s.landed === MISS;
  const cx = r.x + Math.floor(r.w / 2);
  const reach = r.w / 2 - 3;
  box(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, FRAME, C.black);
  box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, GLASS, C.black);
  // The heat closes in on the middle from both ends.
  for (let d = 0; d < reach; d += 3) {
    const t = 1 - d / reach;
    const h = Math.max(2, Math.round((r.h - 4) * (0.08 + 0.92 * t ** 1.4)));
    const lit = 1 - d / reach <= s.climbed && !flat;
    const color = lit ? blend(heat(t), GLASS, s.open ? 0.55 : 0.15) : '#2a2658';
    for (const x of [cx + d, cx - d - 2]) rect(g, x, r.y + r.h - 2 - h, 2, h, color);
  }
  if (s.open) drawTarget(g, r, cx, reach, s, flat);
  drawMarker(g, r, cx + Math.round(s.marker * reach), s);
}

/** The vocal itself, with its heart marked out. */
function drawTarget(g: G, r: Rect, cx: number, reach: number, { vocal, landed, marker, said }: Swing, flat: boolean): void {
  const half = Math.round(TARGET * reach);
  const heart = Math.max(2, Math.round(HEART * reach));
  const at = Math.abs(marker) <= TARGET;
  const hit = landed !== null && !flat;
  const edge = flat ? C.steel : hit ? C.gold : at ? C.white : C.pink;
  box(g, cx - half - 2, r.y - 2, half * 2 + 4, r.h + 4, C.black);
  box(g, cx - half - 1, r.y - 1, half * 2 + 2, r.h + 2, flat ? '#231f4c' : '#5a1a4c', edge);
  rect(g, cx - heart, r.y + 1, heart * 2, r.h - 2, flat ? '#2a2658' : landed === PERFECT ? '#c8842c' : '#a83478');
  drawWave(g, { x: cx - half, y: r.y, w: half * 2, h: r.h }, vocal, flat ? C.steel : hit ? '#ff9fca' : C.white, said, C.gold);
}

/** A bright bar with a grip at both ends, or a red X where it missed. */
function drawMarker(g: G, r: Rect, x: number, { landed, since }: Swing): void {
  const color = landed === MISS ? C.red : landed ? C.gold : C.white;
  rect(g, x - 2, r.y - 4, 5, r.h + 8, C.black);
  rect(g, x - 1, r.y - 4, 3, r.h + 8, color);
  for (const y of [r.y - 6, r.y + r.h + 1]) box(g, x - 4, y, 9, 5, color, C.black);
  if (landed === MISS) {
    const mid = Math.round(r.y + r.h / 2);
    const n = Math.min(8, Math.floor(r.h / 2) - 3);
    for (const [grow, c] of [[1, C.black], [0, C.red]] as const) {
      for (let i = -n; i <= n; i++) for (const d of [i, -i]) rect(g, x + i - 2 - grow, mid + d - 2 - grow, 4 + grow * 2, 4 + grow * 2, c);
    }
  } else if (landed && since < 1) {
    // Two rings of light run out from where it landed.
    for (const s of [-1, 1]) for (const k of [0, 9]) rect(g, x + s * (6 + k + since * 40), r.y, 2, r.h, k ? dither(g, C.gold) : C.gold);
  }
}

/** The rating, `at` beats after it was earned, as big as it fits. The beat jumps on both sides, unless it fell flat. */
export function drawRating(g: G, r: Rect, rating: number, at: number, calm: boolean): void {
  box(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, FRAME, C.black);
  box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, GLASS, C.black);
  const words = inWords(rating);
  const most = r.w * 0.8;
  const set = (size: number) => {
    const lines = wrap(words, most, { size });
    return { size, lines, w: Math.max(...lines.map((l) => textWidth(l, { size }))) };
  };
  const { size, lines, w } = [32, 24, 16].map(set).find((s) => s.w <= most && s.lines.length * (s.size + 1) <= r.h) ?? set(8);
  const cx = r.x + Math.floor(r.w / 2);
  const cy = Math.round(r.y + r.h / 2);
  const flat = rating === MISS;
  const beat = Math.floor(at);
  clipped(g, r, () => {
    for (let i = 0, d = w / 2 + 6; d < r.w / 2; i++, d += 5) {
      const h = flat ? 2 : Math.round((r.h - 6) * (0.15 + 0.75 * noise(i + beat * 7) * (calm ? 0.5 : pulse(at))));
      const color = flat ? '#2a2658' : heat(h / r.h);
      for (const x of [cx + d, cx - d - 4]) rect(g, x, r.y + r.h - 2 - h, 4, h, color);
    }
    const color = flat ? C.red : rating === PERFECT && beat % 2 && !calm ? C.white : C.gold;
    lines.forEach((l, i) => text(g, l, cx, cy + (i - (lines.length - 1) / 2) * (size + 1), color, { size, shadow: flat ? '#4a1838' : '#8c2a64' }));
  });
}
