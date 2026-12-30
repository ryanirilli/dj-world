import { keycap, screw } from '../../art/gear';
import { heat } from '../../art/palette';
import { drawFriend } from '../../art/people';
import { blend, pixels } from '../../art/raster';
import type { Mood } from '../../audio/energy';
import { clamp } from '../../core/math';
import type { Rect } from '../../core/View';
import { box, C, clipped, dither, type G, paint, rect, text, textWidth, wrap } from '../../ui/pixels';
import { MOODS, ROOM, xOf } from './layout';
import type { Vocal } from './line';

/** The console under the stage: the timeline, the voices, the moods, the words and the play button. */

export const MOOD_COLORS: Record<Mood, string> = { chill: C.b, pumped: C.gold, hyped: C.red };
/** Dark glass, for whatever is shown rather than pressed. */
export const GLASS = '#13102e';
export const FRAME = '#6d68a4';
/** A button that is off. */
export const OFF = '#3a3570';

/** Brushed panels, a lit edge and screws. */
export function drawConsole(g: G, w: number, h: number, y: number): void {
  rect(g, 0, y, w, h - y, '#2e2a5c');
  for (let d = 5; d < h - y; d += 3) rect(g, 0, y + d, w, 1, d % 2 ? '#322e64' : '#2a2654');
  rect(g, 0, y - 1, w, 1, C.black);
  rect(g, 0, y, w, 1, '#a49dd0');
  rect(g, 0, y + 1, w, 2, '#544f8a');
  rect(g, 0, y + 3, w, 1, '#1b1840');
  for (const x of [2, w - 5]) for (const sy of [y + 6, h - 6]) screw(g, x, sy);
}

// ---- The timeline ----

interface Timeline {
  /** Beats of crescendo, and of the gap after it. */
  build: number;
  gap: number;
  vocal: Vocal | null;
  /** From 0 to 1, how far the voices are with a new vocal, or null when there is none on its way. */
  loading: number | null;
  /** The beat that is playing, or null while the crescendo can be changed. */
  beat: number | null;
  /** A finger is on the handle. */
  held: boolean;
  /** Pixels the handle is off its place, to be noticed. */
  nudge: number;
  /** Lights that are on every other time. */
  blink: boolean;
}

export function drawTimeline(g: G, r: Rect, t: Timeline): void {
  const cut = xOf(r, t.build);
  const drop = xOf(r, t.build + t.gap);
  box(g, r.x - 3, r.y - 3, r.w + 6, r.h + 6, FRAME, C.black);
  box(g, r.x - 2, r.y - 2, r.w + 4, r.h + 4, GLASS, C.black);
  for (let b = 4; b < ROOM; b += 4) rect(g, xOf(r, b), r.y, 1, r.h, OFF);
  for (let d = 1; d < 4; d++) rect(g, r.x, r.y + (r.h * d) / 4, r.w, 1, '#231f4c');
  drawCrescendo(g, r, cut);
  drawVocal(g, { x: cut + 2, y: r.y + 1, w: drop - cut - 3, h: r.h - 2 }, t);
  for (let b = t.build + t.gap; b < ROOM; b++) drawKick(g, r, xOf(r, b));
  if (t.beat === null) drawHandle(g, r, cut + t.nudge, t.held);
  else {
    const x = clamp(xOf(r, t.beat), r.x, r.x + r.w - 1);
    rect(g, x - 1, r.y - 3, 3, r.h + 6, C.black);
    rect(g, x, r.y - 3, 1, r.h + 6, C.white);
  }
}

/** Bars that grow and heat up until the cut. */
function drawCrescendo(g: G, r: Rect, cut: number): void {
  for (let px = r.x; px < cut - 2; px += 3) {
    const t = (px - r.x) / Math.max(1, cut - r.x);
    const h = Math.max(2, Math.round((r.h - 4) * (0.08 + 0.92 * t ** 1.4)));
    rect(g, px, r.y + r.h - 2 - h, 2, h, heat(t));
    rect(g, px, r.y + r.h - 2 - h, 2, 1, C.white);
    rect(g, px + 1, r.y + r.h - 1 - h, 1, h - 1, blend(heat(t), '#2a1a50', 0.3));
  }
}

/** The wave of a vocal in the space `r`. The part of it that was `said`, from 0 to 1, takes the second colour. */
export function drawWave(g: G, r: Rect, vocal: Vocal, color: string, said = 0, loud = color): void {
  const mid = Math.round(r.y + r.h / 2);
  const n = Math.floor((r.w - 3) / 2);
  for (let i = 0; i < n; i++) {
    const h = Math.max(1, Math.round((vocal.peaks[Math.floor((i * vocal.peaks.length) / n)]! * (r.h - 8)) / 2));
    rect(g, r.x + 2 + i * 2, mid - h, 1, h * 2, i / n < said ? loud : color);
  }
}

/** The sound of the vocal, or a gap that fills up while the voices load. */
function drawVocal(g: G, r: Rect, { vocal, loading, blink }: Timeline): void {
  box(g, r.x, r.y, r.w, r.h, C.black, loading === null ? C.pink : C.steel);
  if (loading !== null) {
    const h = Math.round((r.h - 2) * loading);
    rect(g, r.x + 1, r.y + r.h - 1 - h, r.w - 2, h, dither(g, C.pink, blink ? 2 : 4));
  } else if (vocal) drawWave(g, r, vocal, C.pink);
}

/** One beat of the drop. */
function drawKick(g: G, r: Rect, x: number): void {
  const mid = Math.round(r.y + r.h / 2);
  const w = Math.max(1, Math.floor(r.w / ROOM) - 1);
  for (let i = 0; i < w; i++) {
    const h = Math.round((r.h - 6) * (1 - i / w) ** 1.3);
    rect(g, x + 1 + i, mid - h / 2, 1, h, i ? C.b : '#d8fff6');
    if (h > 5) rect(g, x + 1 + i, mid + h * 0.18, 1, h * 0.32, '#1f9a9a');
  }
}

/** The edge of the crescendo, to pull. Its grip hangs to the left, so it never covers the vocal. */
function drawHandle(g: G, r: Rect, x: number, held: boolean): void {
  const mid = Math.round(r.y + r.h / 2);
  rect(g, x - 1, r.y - 4, 3, r.h + 8, C.black);
  rect(g, x, r.y - 4, 1, r.h + 8, C.white);
  box(g, x - 15, mid - 8, 16, 16, held ? C.gold : C.white, C.black);
  for (let i = 0; i < 4; i++) {
    rect(g, x - 13 + i, mid - i, 1, i * 2 || 1, C.black);
    rect(g, x - 2 - i, mid - i, 1, i * 2 || 1, C.black);
  }
}

// ---- The buttons ----

/** Who in the crowd each voice belongs to, and the colour behind them. */
const SINGERS = [
  [8, '#f58fbd'],
  [3, '#7ccbc4'],
  [6, '#f2b53c'],
  [0, '#b79af0'],
  [5, '#f0876a'],
  [1, '#8fd08a'],
  [4, '#6aa8e0'],
  [7, '#f6d28a'],
] as const;

interface Voice {
  on: boolean;
  speaking: boolean;
  /** Pixels off the ground. */
  hop: number;
  /** Shows the key that picks it. */
  key: boolean;
}

/** Voice `i`: head and shoulders of whoever it belongs to. */
export function drawVoice(g: G, r: Rect, i: number, { on, speaking, hop, key }: Voice): void {
  const [who, color] = SINGERS[i]!;
  box(g, r.x, r.y + 1, r.w - 1, r.h, C.black);
  box(g, r.x, r.y, r.w - 1, r.h, on ? color : blend(color, '#2a2458', 0.62), on ? C.white : C.black);
  clipped(g, { x: r.x + 1, y: r.y + 1, w: r.w - 3, h: r.h - 2 }, () => {
    drawFriend(g, r.x + (r.w - 1) / 2, r.y + Math.max(5, r.h * 0.26) - hop, who, 0, speaking ? 'happy' : 'calm');
  });
  if (key) text(g, String(i + 1), r.x + 5, r.y + 6, C.white, { font: 'small' });
}

/** One, two or three bars on a meter, getting hotter. */
export function drawMood(g: G, r: Rect, mood: Mood, on: boolean, down: boolean): void {
  keycap(g, r, on ? MOOD_COLORS[mood] : OFF, down, on ? C.white : C.black);
  const ink = on ? (mood === 'hyped' ? C.white : C.black) : '#c9c2ec';
  const o = { font: 'small' as const, align: 'left' as const };
  const label = mood.toUpperCase();
  const wide = textWidth(label, o);
  const bars = MOODS.indexOf(mood) + 1;
  // All three have a meter, or none.
  const meter = r.w > textWidth('PUMPED', o) + 20;
  const left = Math.round(r.x + (r.w - wide - (meter ? 15 : 0)) / 2);
  const mid = Math.round(r.y + (down ? 1 : 0) + r.h / 2) - 2;
  if (meter) {
    for (let i = 0; i < 3; i++) {
      const h = 3 + i * 3;
      rect(g, left + i * 4, mid + 4 - h, 3, h, i < bars ? (on ? ink : MOOD_COLORS[mood]) : on ? dither(g, ink) : '#231f4c');
    }
  }
  text(g, label, left + (meter ? 15 : 0), mid, ink, o);
}

const PENCIL = pixels`
  ......WW.
  .....WKWW
  ....WWWKW
  ...WWWWW.
  ..WWWWW..
  .WWWWW...
  WKWWW....
  WKKW.....
  WWW......
`;

/** The words to say, with a pencil if they can be changed. */
export function drawWords(g: G, r: Rect, words: string, live: boolean, down: boolean): void {
  const y = r.y + (down ? 1 : 0);
  const mid = Math.round(y + r.h / 2);
  box(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, FRAME, C.black);
  box(g, r.x, y, r.w, r.h - 1, GLASS, live ? C.pink : C.steel);
  if (live) paint(g, PENCIL, r.x + r.w - 14, mid - 5, { W: C.pink, K: C.night });
  const max = r.w - (live ? 24 : 10);
  const size = { font: 'small' as const };
  const lines = wrap(words.toUpperCase(), max, size).slice(0, 2);
  const top = Math.round(y + r.h / 2 - (lines.length - 1) * 5);
  lines.forEach((l, i) => text(g, fit(l, max, size), r.x + 6, top + i * 10, live ? C.white : C.grey, { ...size, align: 'left' }));
}

/** Cuts off what doesn't fit, for one very long word. */
function fit(s: string, max: number, o: { font: 'small' }): string {
  while (s.length > 1 && textWidth(s, o) > max) s = s.slice(0, -1);
  return s;
}

interface PlayButton {
  /** False while there is nothing to play. */
  usable: boolean;
  /** Its edge lights up. */
  lit: boolean;
  down: boolean;
}

/** Half the size of the sign on a button: as big as suits it, up to 16 pixels tall. */
const signOf = (r: Rect): number => Math.min(8, Math.floor((r.h - 3) / 2) - 3);

export function drawPlay(g: G, r: Rect, { usable, lit, down }: PlayButton): void {
  const [x, y] = keycap(g, r, usable ? C.green : OFF, down, lit ? C.white : C.black);
  const half = signOf(r);
  for (let i = 0; i < half * 1.25; i++) {
    const inset = Math.round(i * 0.8);
    rect(g, x - half / 2 + i, y - half + inset, 1, (half - inset) * 2, usable ? C.white : C.steel);
  }
}

export function drawStop(g: G, r: Rect, down: boolean): void {
  const [x, y] = keycap(g, r, C.red, down, C.black);
  const half = signOf(r) - 2;
  box(g, x - half, y - half, half * 2, half * 2, C.white);
}

/** Takes the place of play while the crescendo waits for the vocal. It wears the same sound wave as the target. */
export function drawTap(g: G, r: Rect, live: boolean, down: boolean): void {
  const [x, y] = keycap(g, r, live || down ? C.pink : OFF, down, live ? C.white : C.black);
  const half = signOf(r);
  [0.4, 0.8, 0.5, 1, 0.6, 0.9, 0.4].forEach((tall, i) => {
    const h = Math.max(1, Math.round(half * tall));
    rect(g, x - 10 + i * 3, y - h, 2, h * 2, live || down ? C.white : C.steel);
  });
}

/** A line of news over the crowd, `width` wide at most and standing on `floor`. */
export function drawNotice(g: G, notice: string, cx: number, floor: number, width: number): void {
  const lines = wrap(notice, width - 12);
  const h = lines.length * 12 + 8;
  const y = floor - h - 6;
  box(g, cx - width / 2 - 1, y - 1, width + 2, h + 2, C.black);
  box(g, cx - width / 2, y, width, h, C.night, C.white);
  lines.forEach((l, i) => text(g, l, cx, y + 10 + i * 12, C.white));
}
