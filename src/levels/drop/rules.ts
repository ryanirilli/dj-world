import { clamp, lerp, mod } from '../../core/math';

/** Every number that decides how the level feels. Lengths are in beats. */
export const RULES = {
  /** The shortest and longest crescendo, and the size of a step between them. */
  buildMin: 4,
  buildMax: 32,
  buildStep: 4,
  buildStart: 16,
  /** The gap for the vocal grows in these steps to fit the line. */
  vocalStep: 2,
  vocalMax: 8,
  /** The level is won once the beat has been back for this long. */
  dropToWin: 1,
  /** The marker crosses the line from end to end in this time as the crescendo begins, and at its peak. */
  sweep: { slow: 4, fast: 1.5 },
  /** The target shows this long before the crescendo peaks. */
  opens: 3,
  /** The crescendo hangs at its peak for this long. Without a tap by then, it falls flat. */
  hold: 3.75,
  /** How far from the middle of the line the target reaches, and its heart, as a part of the way to the end. */
  target: 0.23,
  heart: 0.06,
  /** This close to the middle is as good as it gets. */
  bullseye: 0.02,
  /** Points for a bullseye, and for the very edge of the target. */
  points: { best: 1000, least: 100 },
  /** A tap is made this much before it arrives. */
  delay: 0.05,
  /** How long everyone stares at a drop that fell flat. */
  flop: 4,
  /** The longest line that can be typed, in letters. */
  words: 40,
};

export const fitBuild = (beats: number): number => {
  const { buildMin, buildMax, buildStep } = RULES;
  return Math.max(buildMin, Math.min(buildMax, Math.round(beats / buildStep) * buildStep));
};

/** The gap a vocal of so many beats needs, so that the drop still lands on a beat. */
export const fitVocal = (beats: number): number => {
  const { vocalStep, vocalMax } = RULES;
  return Math.max(vocalStep, Math.min(vocalMax, Math.ceil(beats / vocalStep - 0.05) * vocalStep));
};

/**
 * The drum roll of a crescendo: a hit on every beat, then two, then four, then eight, each lasting
 * half as long as the one before. `t` runs from 0 at the start of the crescendo to 1 at the end, where
 * the roll goes on for `hold` beats more.
 */
export function roll(beats: number, hold = 0): { beat: number; t: number }[] {
  const hits: { beat: number; t: number }[] = [];
  let beat = 0;
  while (beat < beats + hold - 1e-6) {
    hits.push({ beat, t: Math.min(1, beat / beats) });
    const left = (beats - beat) / beats;
    beat += left > 0.5 ? 1 : left > 0.25 ? 0.5 : left > 0.125 ? 0.25 : 0.125;
  }
  return hits;
}

/**
 * Where the marker is `beat` beats in, from -1 to 1. It speeds up steadily with the crescendo, is in the middle,
 * at 0, when that peaks, and keeps going at full speed from there.
 */
export function markerAt(beat: number, build: number): number {
  const slow = 1 / RULES.sweep.slow;
  const fast = 1 / RULES.sweep.fast;
  // Beats until the peak, or since, and how many times the marker crosses the line in them.
  const left = beat - build;
  const speed = left < 0 ? fast + ((fast - slow) * left) / (2 * build) : fast;
  const at = mod(left * speed + 0.5, 2);
  return (at < 1 ? at : 2 - at) * 2 - 1;
}

/** Whether there is something to aim at yet. */
export const isOpen = (beat: number, build: number): boolean => beat >= build - RULES.opens;

/** What a tap is worth when it lands on the marker at `marker`. */
export type Timing = 'perfect' | 'good' | 'miss';
export function judge(marker: number): Timing {
  const off = Math.abs(marker);
  return off <= RULES.heart ? 'perfect' : off <= RULES.target ? 'good' : 'miss';
}

/** Points for a hit, in tens: more the closer to the middle it was. */
export function scoreOf(marker: number): number {
  const { target, bullseye, points } = RULES;
  const off = clamp((Math.abs(marker) - bullseye) / (target - bullseye), 0, 1);
  return Math.round(lerp(points.best, points.least, off) / 10) * 10;
}

export type Part = 'build' | 'vocal' | 'drop';

/** Which part is playing `beat` beats in, and how many beats into that part it is. The vocal starts at `cut`. */
export function partAt(beat: number, cut: number, vocal: number): { part: Part; at: number } {
  if (beat < cut) return { part: 'build', at: Math.max(0, beat) };
  if (beat < cut + vocal) return { part: 'vocal', at: beat - cut };
  return { part: 'drop', at: beat - cut - vocal };
}
