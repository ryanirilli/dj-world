import { heat } from '../../art/palette';
import { blend } from '../../art/raster';
import { clamp, noise, pulse } from '../../core/math';
import type { Rect } from '../../core/View';
import { box, C, clipped, dither, type G, rect, text, textWidth } from '../../ui/pixels';
import type { Vocal } from './line';
import { drawWave, FRAME, GLASS } from './panel';
import { RULES, type Timing } from './rules';

/** The line the marker swings over, in the place of the timeline while there is something to tap for. */

interface Swing {
  /** Where the marker is, from -1 to 1. It stays where it was tapped. */
  marker: number;
  /** What the tap was worth, once there was one. */
  landed: Timing | null;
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
  const flat = s.landed === 'miss';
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
  const half = Math.round(RULES.target * reach);
  const heart = Math.max(2, Math.round(RULES.heart * reach));
  const at = Math.abs(marker) <= RULES.target;
  const hit = landed !== null && !flat;
  const edge = flat ? C.steel : hit ? C.gold : at ? C.white : C.pink;
  box(g, cx - half - 2, r.y - 2, half * 2 + 4, r.h + 4, C.black);
  box(g, cx - half - 1, r.y - 1, half * 2 + 2, r.h + 2, flat ? '#231f4c' : '#5a1a4c', edge);
  rect(g, cx - heart, r.y + 1, heart * 2, r.h - 2, flat ? '#2a2658' : landed === 'perfect' ? '#c8842c' : '#a83478');
  drawWave(g, { x: cx - half, y: r.y, w: half * 2, h: r.h }, vocal, flat ? C.steel : hit ? '#ff9fca' : C.white, said, C.gold);
}

/** A bright bar with a grip at both ends, or a red X where it missed. */
function drawMarker(g: G, r: Rect, x: number, { landed, since }: Swing): void {
  const color = landed === 'miss' ? C.red : landed ? C.gold : C.white;
  rect(g, x - 2, r.y - 4, 5, r.h + 8, C.black);
  rect(g, x - 1, r.y - 4, 3, r.h + 8, color);
  for (const y of [r.y - 6, r.y + r.h + 1]) box(g, x - 4, y, 9, 5, color, C.black);
  if (landed === 'miss') {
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

/** Beats the points take to add up. */
const COUNT = 2;

/** The points, `at` beats into the drop. They add up to a new height, with the beat jumping on both sides. */
export function drawScore(g: G, r: Rect, points: number, at: number, calm: boolean): void {
  box(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, FRAME, C.black);
  box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, GLASS, C.black);
  const shown = String(calm ? points : Math.round((points * clamp(at / COUNT, 0, 1)) / 10) * 10);
  const size = [32, 24, 16, 8].find((s) => s < r.h - 6 && textWidth('1000', { size: s }) < r.w * 0.6) ?? 8;
  const cx = r.x + Math.floor(r.w / 2);
  const cy = Math.round(r.y + r.h / 2);
  const clear = textWidth('1000', { size }) / 2 + 6;
  clipped(g, r, () => {
    const beat = Math.floor(at);
    for (let i = 0, d = clear; d < r.w / 2; i++, d += 5) {
      const h = Math.round((r.h - 6) * (0.15 + 0.75 * noise(i + beat * 7) * (calm ? 0.5 : pulse(at))));
      const color = heat(h / r.h);
      for (const x of [cx + d, cx - d - 4]) rect(g, x, r.y + r.h - 2 - h, 4, h, color);
    }
    const done = at >= COUNT || calm;
    text(g, shown, cx, cy, done && beat % 2 === 0 ? C.white : C.gold, { size, shadow: '#8c2a64' });
  });
}
