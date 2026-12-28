import type { Rect } from '../core/View';
import { PEAKS_PER_BEAT, type Track } from '../audio/Track';
import { rect } from './pixels';

/** Draws one deck's waveform growing up or down from a centre line, with the present at `playX`. */
export function drawWave(
  g: CanvasRenderingContext2D,
  r: Rect,
  o: { track: Track; beat: number; bpm: number; pxPerSecond: number; playX: number; up: boolean; color: string; dark: string; beatColor: string },
): void {
  const { track, up } = o;
  const base = up ? r.y + r.h : r.y;
  const beatPx = (o.pxPerSecond * 60) / o.bpm;
  const step = 2;
  const total = track.full.length;
  const beatsPerStep = step / beatPx;
  const slices = Math.max(1, Math.round(beatsPerStep * PEAKS_PER_BEAT));
  const peak = (a: Float32Array, beat: number): number => {
    // The loudest slice under this bar, so kicks don't flicker as they scroll.
    const from = Math.floor(beat * PEAKS_PER_BEAT);
    let m = 0;
    for (let i = 0; i < slices; i++) m = Math.max(m, a[(((from + i) % total) + total) % total]!);
    return m;
  };

  // Bars are tied to the music rather than the screen, so they glide instead of shimmering.
  const first = Math.floor((o.beat - (o.playX - r.x) / beatPx) / beatsPerStep);
  const count = Math.ceil(r.w / step) + 2;
  g.save();
  g.beginPath();
  g.rect(r.x, r.y, r.w, r.h);
  g.clip();
  const bar = (x: number, h: number, w: number, color: string) => rect(g, x, up ? base - h : base, w, h, color);
  for (let i = 0; i < count; i++) {
    const beat = (first + i) * beatsPerStep;
    const x = Math.round(o.playX + (beat - o.beat) * beatPx);
    bar(x, Math.max(1, Math.round(peak(track.full, beat) * r.h * 0.75)), step, o.dark);
    bar(x, Math.max(1, Math.round(peak(track.low, beat) ** 1.6 * r.h * 0.85)), step, o.color);
  }
  for (let b = Math.ceil(o.beat - (o.playX - r.x) / beatPx); ; b++) {
    const x = Math.round(o.playX + (b - o.beat) * beatPx);
    if (x > r.x + r.w) break;
    const len = Math.round(r.h - 3);
    bar(x, len, 1, o.beatColor);
    rect(g, x - 1, up ? base - len - 2 : base + len - 1, 3, 3, o.beatColor);
  }
  g.restore();
}
